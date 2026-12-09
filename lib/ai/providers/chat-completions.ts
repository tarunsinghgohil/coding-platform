import 'server-only';
import { AppError, isAppError } from '@/lib/security/errors';
import { providerFetch, type ProviderFetchOptions } from '../http';
import type { CompletionRequest, CompletionResult, ResolvedProviderConfig } from '../types';

interface ChatBody {
  model?: string;
  choices?: Array<{ finish_reason?: string; message?: { content?: string | null; refusal?: string | null } }>;
}

/** OpenAI-compatible /chat/completions call shared by xAI and generic gateways. */
export async function chatCompletion(
  base: URL,
  config: ResolvedProviderConfig,
  request: CompletionRequest,
  fetchOptions: Omit<ProviderFetchOptions, 'timeoutMs' | 'body'>,
): Promise<CompletionResult> {
  const url = new URL('chat/completions', base.href.endsWith('/') ? base : new URL(`${base.href}/`));
  const payload = (withFormat: boolean) => ({
    model: config.model,
    messages: [
      { role: 'system', content: request.system },
      { role: 'user', content: request.prompt },
    ],
    max_tokens: request.maxOutputTokens,
    ...(withFormat && request.json ? { response_format: { type: 'json_object' } } : {}),
  });
  let body: ChatBody;
  try {
    body = await providerFetch<ChatBody>(url, { ...fetchOptions, timeoutMs: request.timeoutMs, body: payload(true) });
  } catch (error) {
    // Some compatible servers do not implement response_format; retry once without it.
    if (request.json && isAppError(error) && error.code === 'PROVIDER_UNAVAILABLE' && /response_format|json/i.test(error.message)) {
      body = await providerFetch<ChatBody>(url, { ...fetchOptions, timeoutMs: request.timeoutMs, body: payload(false) });
    } else {
      throw error;
    }
  }
  const choice = body.choices?.[0];
  const text = choice?.message?.content ?? '';
  if (!text && choice?.message?.refusal) throw new AppError('PROVIDER_BAD_OUTPUT', 'The model declined to answer this request.');
  return { text, model: body.model ?? config.model, truncated: choice?.finish_reason === 'length' };
}
