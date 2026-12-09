import 'server-only';
import { AppError, isAppError } from '@/lib/security/errors';
import { getProviderInfo } from '../catalog';
import { providerFetch } from '../http';
import type { ProviderAdapter, ResolvedProviderConfig } from '../types';
import { chatCompletion } from './chat-completions';

const info = getProviderInfo('openai-compatible');

function base(config: ResolvedProviderConfig): URL {
  // baseUrl is validated by assertSafeBaseUrl (SSRF guard) in the registry before we get here.
  if (!config.baseUrl) throw new AppError('PROVIDER_NOT_CONFIGURED', 'Enter a base URL for the OpenAI-compatible provider.');
  return config.baseUrl;
}

const headers = (config: ResolvedProviderConfig): Record<string, string> =>
  config.apiKey ? { authorization: `Bearer ${config.apiKey}` } : {};

const common = (config: ResolvedProviderConfig) => ({
  secrets: [config.apiKey ?? ''],
  providerLabel: `${info.label} (${base(config).host})`,
  model: config.model,
});

export const openaiCompatibleAdapter: ProviderAdapter = {
  id: 'openai-compatible',
  label: info.label,
  capabilities: info.capabilities,

  complete(config, request) {
    return chatCompletion(base(config), config, request, { ...common(config), headers: headers(config) });
  },

  async testConnection(config) {
    const root = base(config);
    const modelsUrl = new URL('models', root.href.endsWith('/') ? root : new URL(`${root.href}/`));
    try {
      const body = await providerFetch<{ data?: Array<{ id?: string }> }>(modelsUrl, {
        ...common(config),
        method: 'GET',
        headers: headers(config),
        timeoutMs: 15_000,
      });
      const ids = (body.data ?? []).map((m) => m.id);
      return ids.length === 0 || ids.includes(config.model)
        ? { ok: true, model: config.model, message: 'Connected to the OpenAI-compatible endpoint.' }
        : { ok: false, model: config.model, message: `Connected, but model "${config.model}" is not listed by the server.` };
    } catch (error) {
      if (!isAppError(error) || error.code === 'PROVIDER_AUTH_FAILED') throw error;
      // Not every server implements GET /models — fall back to a tiny completion.
      await this.complete(config, { system: 'Reply with OK.', prompt: 'OK', json: false, maxOutputTokens: 5, timeoutMs: 20_000 });
      return { ok: true, model: config.model, message: 'Connected to the OpenAI-compatible endpoint.' };
    }
  },
};
