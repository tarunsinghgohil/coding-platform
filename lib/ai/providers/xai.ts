import 'server-only';
import { AppError } from '@/lib/security/errors';
import { getProviderInfo } from '../catalog';
import { collectCitations } from '../citations';
import { providerFetch } from '../http';
import type { ProviderAdapter, ResolvedProviderConfig } from '../types';
import { chatCompletion } from './chat-completions';
import { responsesQueries, responsesSources, responsesText, type ResponsesBody } from './responses-api';

const BASE = 'https://api.x.ai/v1';
const info = getProviderInfo('xai');
/** xAI accepts at most 5 domains per filter list, and not both lists at once. */
const MAX_FILTER_DOMAINS = 5;

function auth(config: ResolvedProviderConfig) {
  if (!config.apiKey) throw new AppError('PROVIDER_NOT_CONFIGURED', 'Add an xAI API key in Settings.');
  return { authorization: `Bearer ${config.apiKey}` };
}

const common = (config: ResolvedProviderConfig) => ({
  secrets: [config.apiKey ?? ''],
  providerLabel: info.label,
  model: config.model,
});

export const xaiAdapter: ProviderAdapter = {
  id: 'xai',
  label: info.label,
  capabilities: info.capabilities,

  complete(config, request) {
    return chatCompletion(new URL(`${BASE}/`), config, request, { ...common(config), headers: auth(config) });
  },

  async research(config, request) {
    const filters = request.allowedDomains.length
      ? { filters: { allowed_domains: request.allowedDomains.slice(0, MAX_FILTER_DOMAINS) } }
      : request.blockedDomains.length
        ? { filters: { excluded_domains: request.blockedDomains.slice(0, MAX_FILTER_DOMAINS) } }
        : {};
    const body = await providerFetch<ResponsesBody>(`${BASE}/responses`, {
      ...common(config),
      headers: auth(config),
      timeoutMs: request.timeoutMs,
      body: {
        model: config.model,
        instructions: request.system,
        input: [{ role: 'user', content: request.prompt }],
        tools: [{ type: 'web_search', ...filters }],
        max_output_tokens: request.maxOutputTokens,
        store: false,
      },
    });
    return {
      // Strip inline markdown citations like [[1]](https://…); sources are tracked separately.
      notes: responsesText(body).text.replace(/\[\[\d+\]\]\([^)]+\)/g, ''),
      sources: collectCitations(responsesSources(body), request.blockedDomains),
      queries: responsesQueries(body),
    };
  },

  async testConnection(config) {
    const body = await providerFetch<{ data?: Array<{ id?: string; aliases?: string[] }> }>(`${BASE}/models`, {
      ...common(config),
      method: 'GET',
      headers: auth(config),
      timeoutMs: 15_000,
    });
    const found = (body.data ?? []).some((m) => m.id === config.model || m.aliases?.includes(config.model));
    return found
      ? { ok: true, model: config.model, message: `Connected. Model "${config.model}" is available.` }
      : { ok: false, model: config.model, message: `The key works, but model "${config.model}" was not found for it.` };
  },
};
