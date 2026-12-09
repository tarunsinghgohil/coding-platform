import 'server-only';
import { randomUUID } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { AppError, isAppError } from '@/lib/security/errors';
import { logger } from '@/lib/security/logger';
import { checkRateLimit, RATE_LIMITS, type RateLimitGroup } from '@/lib/security/rate-limit';
import { redactString } from '@/lib/security/redact';

/**
 * Route-handler wrapper: request id, origin check, rate limit, body size limit,
 * JSON + Zod validation, and the stable error contract
 * `{ error: { code, message, requestId } }`.
 */
export interface ApiContext<T> {
  body: T;
  requestId: string;
  request: NextRequest;
  /** Secrets supplied with this request (e.g. BYOK key) — redacted from any error text. */
  addSecret(secret: string | undefined): void;
}

interface Options<S extends z.ZodType> {
  route: string;
  rateLimit: RateLimitGroup;
  schema?: S;
  maxBodyBytes?: number;
}

export function clientKey(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  return forwarded || request.headers.get('x-real-ip') || 'local';
}

/** Reject cross-site browser requests (including the sandbox's opaque "null" origin). */
export function assertSameOrigin(request: NextRequest) {
  const origin = request.headers.get('origin');
  if (origin === null) {
    const site = request.headers.get('sec-fetch-site');
    if (site && site !== 'same-origin' && site !== 'none') throw new AppError('FORBIDDEN_ORIGIN', 'Cross-site requests are not allowed.');
    return;
  }
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  let originHost: string | undefined;
  try {
    originHost = new URL(origin).host;
  } catch {
    originHost = undefined;
  }
  if (!host || originHost !== host) throw new AppError('FORBIDDEN_ORIGIN', 'Cross-origin requests are not allowed.');
}

async function readBody(request: NextRequest, maxBytes: number): Promise<unknown> {
  const contentType = request.headers.get('content-type') ?? '';
  if (!contentType.toLowerCase().startsWith('application/json')) {
    throw new AppError('UNSUPPORTED_MEDIA_TYPE', 'Content-Type must be application/json.');
  }
  const declared = Number(request.headers.get('content-length') ?? '0');
  if (declared > maxBytes) throw new AppError('PAYLOAD_TOO_LARGE', `Request body exceeds ${maxBytes} bytes.`);
  const reader = request.body?.getReader();
  if (!reader) throw new AppError('INVALID_JSON', 'Request body is empty.');
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel();
      throw new AppError('PAYLOAD_TOO_LARGE', `Request body exceeds ${maxBytes} bytes.`);
    }
    chunks.push(value);
  }
  const text = Buffer.concat(chunks).toString('utf8');
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new AppError('INVALID_JSON', 'Request body is not valid JSON.');
  }
}

export function errorResponse(error: unknown, requestId: string, secrets: string[] = []): NextResponse {
  const appError = isAppError(error) ? error : new AppError('INTERNAL', 'Something went wrong. Please try again.');
  const headers: Record<string, string> = { 'cache-control': 'no-store' };
  const retryAfter = appError.details?.retryAfterSeconds;
  if (typeof retryAfter === 'number') headers['retry-after'] = String(retryAfter);
  return NextResponse.json(
    {
      error: {
        code: appError.code,
        message: redactString(appError.message, secrets),
        requestId,
        ...(appError.details ? { details: appError.details } : {}),
      },
    },
    { status: appError.status, headers },
  );
}

function formatZodError(error: z.ZodError): string {
  return error.issues
    .slice(0, 5)
    .map((i) => `${i.path.join('.') || 'body'}: ${i.message}`)
    .join('; ');
}

export function apiRoute<S extends z.ZodType>(options: Options<S>, handler: (ctx: ApiContext<z.output<S>>) => Promise<unknown>) {
  return async (request: NextRequest): Promise<NextResponse> => {
    const requestId = `req_${randomUUID().replace(/-/g, '').slice(0, 16)}`;
    const started = Date.now();
    const secrets: string[] = [];
    try {
      const isRead = request.method === 'GET' || request.method === 'HEAD';
      if (!isRead) assertSameOrigin(request);

      const limit = checkRateLimit(`${options.rateLimit}:${clientKey(request)}`, RATE_LIMITS[options.rateLimit]);
      if (!limit.allowed) {
        throw new AppError('RATE_LIMITED', `Too many requests. Try again in ${limit.retryAfterSeconds}s.`, {
          details: { retryAfterSeconds: limit.retryAfterSeconds },
        });
      }

      let body: unknown = undefined;
      if (!isRead) body = await readBody(request, options.maxBodyBytes ?? 64_000);
      if (options.schema) {
        const parsed = options.schema.safeParse(body);
        if (!parsed.success) throw new AppError('VALIDATION_FAILED', formatZodError(parsed.error));
        body = parsed.data;
      }

      const result = await handler({
        body: body as z.output<S>,
        requestId,
        request,
        addSecret: (s) => {
          if (s) secrets.push(s);
        },
      });
      logger.info('api.request', { requestId, route: options.route, status: 200, latencyMs: Date.now() - started });
      return NextResponse.json(
        result && typeof result === 'object' && !Array.isArray(result) ? { requestId, ...result } : { requestId, data: result },
        { headers: { 'cache-control': 'no-store' } },
      );
    } catch (error) {
      const status = isAppError(error) ? error.status : 500;
      const fields = {
        requestId,
        route: options.route,
        status,
        errorCode: isAppError(error) ? error.code : 'INTERNAL',
        latencyMs: Date.now() - started,
        ...(isAppError(error) ? {} : { error: error instanceof Error ? redactString(`${error.name}: ${error.message}`, secrets) : 'unknown' }),
      };
      if (status >= 500) logger.error('api.error', fields);
      else logger.warn('api.rejected', fields);
      return errorResponse(error, requestId, secrets);
    }
  };
}
