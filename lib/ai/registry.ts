import 'server-only';
import type { ProviderRequest } from '@/lib/schemas/api';
import { AppError } from '@/lib/security/errors';
import { assertSafeBaseUrl } from '@/lib/security/safe-url';
import { serverEnv } from '@/lib/server/env';
import type { ProviderId } from './catalog';
import { googleAdapter } from './providers/google';
import { openaiAdapter } from './providers/openai';
import { openaiCompatibleAdapter } from './providers/openai-compatible';
import { xaiAdapter } from './providers/xai';
import type { ProviderAdapter, ResolvedProviderConfig } from './types';

const ADAPTERS: Record<ProviderId, ProviderAdapter> = {
  openai: openaiAdapter,
  google: googleAdapter,
  xai: xaiAdapter,
  'openai-compatible': openaiCompatibleAdapter,
};

export function getAdapter(id: ProviderId): ProviderAdapter {
  return ADAPTERS[id];
}

/** Developer-owned keys are only used when explicitly enabled (never by default in public deployments). */
export function serverKeyFor(id: ProviderId): string | undefined {
  const env = serverEnv();
  if (!env.ALLOW_SERVER_PROVIDER_KEYS) return undefined;
  if (id === 'openai') return env.OPENAI_API_KEY;
  if (id === 'google') return env.GOOGLE_GENERATIVE_AI_API_KEY;
  if (id === 'xai') return env.XAI_API_KEY;
  return undefined;
}

export interface ResolvedProvider {
  adapter: ProviderAdapter;
  config: ResolvedProviderConfig;
}

export async function resolveProvider(request: ProviderRequest, addSecret: (s: string | undefined) => void): Promise<ResolvedProvider> {
  const adapter = getAdapter(request.id);
  const apiKey = request.apiKey || serverKeyFor(request.id);
  addSecret(apiKey);
  if (!apiKey && request.id !== 'openai-compatible') {
    throw new AppError('PROVIDER_NOT_CONFIGURED', `No API key configured for ${adapter.label}. Add one in Settings → Providers.`);
  }
  let baseUrl: URL | undefined;
  if (request.id === 'openai-compatible') {
    if (!request.baseUrl) throw new AppError('PROVIDER_NOT_CONFIGURED', 'Enter a base URL for the OpenAI-compatible provider.');
    baseUrl = await assertSafeBaseUrl(request.baseUrl, { allowPrivate: serverEnv().ALLOW_PRIVATE_PROVIDER_URLS });
  }
  return { adapter, config: { id: request.id, model: request.model, apiKey, baseUrl } };
}
