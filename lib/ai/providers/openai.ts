import 'server-only';
import { AppError } from '@/lib/security/errors';
import { getProviderInfo } from '../catalog';
import { collectCitations } from '../citations';
import { providerFetch } from '../http';
import type { ProviderAdapter, ResolvedProviderConfig } from '../types';
import { isTruncated, responsesQueries, responsesSources, responsesText, type ResponsesBody } from './responses-api';

const BASE = 'https://api.openai.com/v1';
const info = getProviderInfo('openai');

function auth(config: ResolvedProviderConfig) {
  if (!config.apiKey) throw new AppError('PROVIDER_NOT_CONFIGURED', 'Add an OpenAI API key in Settings.');
  return { authorization: `Bearer ${config.apiKey}` };
}

/** Reasoning models accept `reasoning.effort`; older chat models reject it. */
function reasoningParams(model: string) {
  return /^(gpt-5|gpt-6|o\d)/.test(model) ? { reasoning: { effort: 'low' } } : {};
}

const common = (config: ResolvedProviderConfig, model?: string) => ({
  secrets: [config.apiKey ?? ''],
  providerLabel: info.label,
  model: model ?? config.model,
});

export const openaiAdapter: ProviderAdapter = {
  id: 'openai',
  label: info.label,
  capabilities: info.capabilities,

  async complete(config, request) {
    const body = await providerFetch<ResponsesBody>(`${BASE}/responses`, {
      ...common(config),
      headers: auth(config),
      timeoutMs: request.timeoutMs,
      body: {
        model: config.model,
        instructions: request.system,
        input: request.prompt,
        max_output_tokens: request.maxOutputTokens,
        store: false,
        ...reasoningParams(config.model),
        ...(request.json ? { text: { format: { type: 'json_object' } } } : {}),
      },
    });
    const { text, refusal } = responsesText(body);
    if (!text && refusal) throw new AppError('PROVIDER_BAD_OUTPUT', 'The model declined to answer this request.');
    return { text, model: body.model ?? config.model, truncated: isTruncated(body) };
  },

  async research(config, request) {
    const filters =
      request.allowedDomains.length || request.blockedDomains.length
        ? {
            filters: {
              ...(request.allowedDomains.length ? { allowed_domains: request.allowedDomains.slice(0, 100) } : {}),
              ...(request.blockedDomains.length ? { blocked_domains: request.blockedDomains.slice(0, 100) } : {}),
            },
          }
        : {};
    const body = await providerFetch<ResponsesBody>(`${BASE}/responses`, {
      ...common(config),
      headers: auth(config),
      timeoutMs: request.timeoutMs,
      body: {
        model: config.model,
        instructions: request.system,
        input: request.prompt,
        tools: [{ type: 'web_search', ...filters }],
        include: ['web_search_call.action.sources'],
        max_output_tokens: request.maxOutputTokens,
        store: false,
        ...reasoningParams(config.model),
      },
    });
    return {
      notes: responsesText(body).text,
      sources: collectCitations(responsesSources(body), request.blockedDomains),
      queries: responsesQueries(body),
    };
  },

  async testConnection(config) {
    const body = await providerFetch<{ id?: string }>(`${BASE}/models/${encodeURIComponent(config.model)}`, {
      ...common(config),
      method: 'GET',
      headers: auth(config),
      timeoutMs: 15_000,
    });
    return { ok: true, model: body.id ?? config.model, message: `Connected. Model "${body.id ?? config.model}" is available.` };
  },
};
