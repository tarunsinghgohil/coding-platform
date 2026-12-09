import 'server-only';
import { AppError } from '@/lib/security/errors';
import { redactString } from '@/lib/security/redact';

const MAX_RESPONSE_BYTES = 8 * 1024 * 1024;

export interface ProviderFetchOptions {
  method?: 'GET' | 'POST';
  headers: Record<string, string>;
  body?: unknown;
  timeoutMs: number;
  /** Secrets that must never appear in error messages. */
  secrets: string[];
  providerLabel: string;
  model?: string;
}

async function readCapped(response: Response): Promise<string> {
  const reader = response.body?.getReader();
  if (!reader) return '';
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_RESPONSE_BYTES) {
      await reader.cancel();
      throw new AppError('PROVIDER_BAD_OUTPUT', 'The provider response was too large.');
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks).toString('utf8');
}

/** Pull a short human-readable message out of the common provider error shapes. */
export function upstreamMessage(body: unknown): string | undefined {
  if (!body || typeof body !== 'object') return undefined;
  const err = (body as { error?: unknown }).error;
  if (typeof err === 'string') return err;
  if (err && typeof err === 'object') {
    const m = (err as { message?: unknown }).message;
    if (typeof m === 'string') return m;
  }
  const m = (body as { message?: unknown }).message;
  return typeof m === 'string' ? m : undefined;
}

function upstreamCode(body: unknown): string | undefined {
  const err = body && typeof body === 'object' ? (body as { error?: unknown }).error : undefined;
  if (err && typeof err === 'object') {
    const code = (err as { code?: unknown; type?: unknown; status?: unknown }).code ?? (err as { type?: unknown }).type ?? (err as { status?: unknown }).status;
    return typeof code === 'string' ? code : undefined;
  }
  return undefined;
}

export function mapProviderError(status: number, body: unknown, opts: Pick<ProviderFetchOptions, 'secrets' | 'providerLabel' | 'model'>): AppError {
  const raw = upstreamMessage(body);
  const safe = raw ? redactString(raw, opts.secrets).slice(0, 300) : undefined;
  const code = upstreamCode(body);
  const label = opts.providerLabel;
  if (status === 401 || status === 403 || (status === 400 && /api[ _-]?key/i.test(raw ?? ''))) {
    return new AppError('PROVIDER_AUTH_FAILED', `${label} rejected the API key or the key cannot use this model.`);
  }
  if (status === 404) {
    return new AppError('PROVIDER_UNAVAILABLE', `${label} could not find model "${opts.model ?? 'unknown'}". Check the model id in Settings.`);
  }
  if (status === 429) {
    const quota = /quota|credit|billing|balance/i.test(`${code ?? ''} ${raw ?? ''}`);
    return new AppError(
      'PROVIDER_RATE_LIMITED',
      quota ? `${label} reports insufficient quota or credits for this key.` : `${label} rate limit reached. Wait a moment and try again.`,
      { retryable: !quota },
    );
  }
  if (status === 408 || status >= 500) {
    return new AppError('PROVIDER_UNAVAILABLE', `${label} is temporarily unavailable (HTTP ${status}).`, { retryable: true });
  }
  return new AppError('PROVIDER_UNAVAILABLE', `${label} rejected the request${safe ? `: ${safe}` : ` (HTTP ${status})`}.`);
}

export async function providerFetch<T>(url: string | URL, options: ProviderFetchOptions): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: options.method ?? 'POST',
      headers: { accept: 'application/json', ...(options.body !== undefined ? { 'content-type': 'application/json' } : {}), ...options.headers },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      redirect: 'manual',
      signal: AbortSignal.timeout(options.timeoutMs),
      cache: 'no-store',
    });
  } catch (error) {
    if (error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError')) {
      throw new AppError('PROVIDER_TIMEOUT', `${options.providerLabel} did not respond within ${Math.round(options.timeoutMs / 1000)}s.`, {
        retryable: true,
      });
    }
    throw new AppError('PROVIDER_UNAVAILABLE', `Could not reach ${options.providerLabel}.`, { retryable: true });
  }
  if (response.status >= 300 && response.status < 400) {
    throw new AppError('UNSAFE_URL', `${options.providerLabel} responded with a redirect, which is not followed for security reasons.`);
  }
  const text = await readCapped(response);
  let body: unknown;
  try {
    body = text ? JSON.parse(text) : {};
  } catch {
    body = undefined;
  }
  if (!response.ok) throw mapProviderError(response.status, body, options);
  if (body === undefined) throw new AppError('PROVIDER_BAD_OUTPUT', `${options.providerLabel} returned a non-JSON response.`);
  return body as T;
}
