import 'server-only';
import { AppError } from '@/lib/security/errors';
import { getProviderInfo } from '../catalog';
import { collectCitations, domainMatches } from '../citations';
import { providerFetch } from '../http';
import type { ProviderAdapter, ResolvedProviderConfig } from '../types';

const BASE = 'https://generativelanguage.googleapis.com/v1beta';
const info = getProviderInfo('google');

interface GenerateContentBody {
  modelVersion?: string;
  promptFeedback?: { blockReason?: string };
  candidates?: Array<{
    finishReason?: string;
    content?: { parts?: Array<{ text?: string; thought?: boolean }> };
    groundingMetadata?: {
      webSearchQueries?: string[];
      searchEntryPoint?: { renderedContent?: string };
      groundingChunks?: Array<{ web?: { uri?: string; title?: string; domain?: string } }>;
    };
  }>;
}

function modelPath(model: string): string {
  const name = model.replace(/^models\//, '');
  return `models/${encodeURIComponent(name)}`;
}

function auth(config: ResolvedProviderConfig) {
  // Header auth keeps the key out of URLs (and therefore out of access logs).
  if (!config.apiKey) throw new AppError('PROVIDER_NOT_CONFIGURED', 'Add a Gemini API key in Settings.');
  return { 'x-goog-api-key': config.apiKey };
}

const common = (config: ResolvedProviderConfig) => ({
  secrets: [config.apiKey ?? ''],
  providerLabel: info.label,
  model: config.model,
});

function textOf(body: GenerateContentBody): { text: string; truncated: boolean } {
  if (body.promptFeedback?.blockReason) {
    throw new AppError('PROVIDER_BAD_OUTPUT', `Gemini blocked the request (${body.promptFeedback.blockReason}).`);
  }
  const candidate = body.candidates?.[0];
  const text = (candidate?.content?.parts ?? [])
    .filter((p) => !p.thought)
    .map((p) => p.text ?? '')
    .join('');
  return { text, truncated: candidate?.finishReason === 'MAX_TOKENS' };
}

export const googleAdapter: ProviderAdapter = {
  id: 'google',
  label: info.label,
  capabilities: info.capabilities,

  async complete(config, request) {
    const body = await providerFetch<GenerateContentBody>(`${BASE}/${modelPath(config.model)}:generateContent`, {
      ...common(config),
      headers: auth(config),
      timeoutMs: request.timeoutMs,
      body: {
        systemInstruction: { parts: [{ text: request.system }] },
        contents: [{ role: 'user', parts: [{ text: request.prompt }] }],
        generationConfig: {
          maxOutputTokens: request.maxOutputTokens,
          ...(request.json ? { responseMimeType: 'application/json' } : {}),
        },
      },
    });
    const { text, truncated } = textOf(body);
    return { text, model: body.modelVersion ?? config.model, truncated };
  },

  async research(config, request) {
    const body = await providerFetch<GenerateContentBody>(`${BASE}/${modelPath(config.model)}:generateContent`, {
      ...common(config),
      headers: auth(config),
      timeoutMs: request.timeoutMs,
      body: {
        systemInstruction: { parts: [{ text: request.system }] },
        // Gemini has no domain filter: preferred sources are already named in the research prompt.
        contents: [{ role: 'user', parts: [{ text: request.prompt }] }],
        tools: [{ google_search: {} }],
        generationConfig: { maxOutputTokens: request.maxOutputTokens },
      },
    });
    const { text } = textOf(body);
    const meta = body.candidates?.[0]?.groundingMetadata;
    const chunks = (meta?.groundingChunks ?? [])
      .map((c) => ({ url: c.web?.uri, title: c.web?.title, domain: c.web?.domain ?? c.web?.title }))
      .filter((c) => !c.domain || !domainMatches(c.domain, request.blockedDomains));
    return {
      notes: text,
      sources: collectCitations(chunks, request.blockedDomains),
      queries: (meta?.webSearchQueries ?? []).slice(0, 20),
      searchSuggestionsHtml: meta?.searchEntryPoint?.renderedContent?.slice(0, 30_000),
    };
  },

  async testConnection(config) {
    const body = await providerFetch<{ name?: string; displayName?: string }>(`${BASE}/${modelPath(config.model)}`, {
      ...common(config),
      method: 'GET',
      headers: auth(config),
      timeoutMs: 15_000,
    });
    return { ok: true, model: config.model, message: `Connected. Model "${body.displayName ?? config.model}" is available.` };
  },
};
