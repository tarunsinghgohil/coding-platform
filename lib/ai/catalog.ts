/**
 * Client-safe provider catalog (no secrets, no SDKs). Default model ids reflect the
 * providers' documentation as of 2026-10; users can enter any model id in Settings.
 */
export const PROVIDER_IDS = ['openai', 'google', 'xai', 'openai-compatible'] as const;
export type ProviderId = (typeof PROVIDER_IDS)[number];

export interface ProviderCapabilities {
  textGeneration: boolean;
  structuredOutput: boolean;
  webSearch: boolean;
  streaming: boolean;
}

export interface ProviderInfo {
  id: ProviderId;
  label: string;
  defaultModel: string;
  suggestedModels: string[];
  capabilities: ProviderCapabilities;
  keyPlaceholder: string;
  keyHelpUrl?: string;
  requiresBaseUrl: boolean;
  webSearchNote: string;
}

export const PROVIDERS: readonly ProviderInfo[] = [
  {
    id: 'openai',
    label: 'OpenAI',
    defaultModel: 'gpt-6-luna',
    suggestedModels: ['gpt-6-luna', 'gpt-6.1-sol', 'gpt-6-astra', 'gpt-5.5'],
    capabilities: { textGeneration: true, structuredOutput: true, webSearch: true, streaming: true },
    keyPlaceholder: 'sk-…',
    keyHelpUrl: 'https://platform.openai.com/api-keys',
    requiresBaseUrl: false,
    webSearchNote: 'Responses API with the hosted web_search tool.',
  },
  {
    id: 'google',
    label: 'Google Gemini',
    defaultModel: 'gemini-3.8-flash',
    suggestedModels: ['gemini-3.8-flash', 'gemini-3.5-flash-lite', 'gemini-3.1-pro-preview'],
    capabilities: { textGeneration: true, structuredOutput: true, webSearch: true, streaming: true },
    keyPlaceholder: 'AIza…',
    keyHelpUrl: 'https://aistudio.google.com/apikey',
    requiresBaseUrl: false,
    webSearchNote: 'Grounding with Google Search.',
  },
  {
    id: 'xai',
    label: 'xAI Grok',
    defaultModel: 'grok-4.3',
    suggestedModels: ['grok-4.3', 'grok-4.7', 'grok-4.6'],
    capabilities: { textGeneration: true, structuredOutput: true, webSearch: true, streaming: true },
    keyPlaceholder: 'xai-…',
    keyHelpUrl: 'https://console.x.ai',
    requiresBaseUrl: false,
    webSearchNote: 'Responses API with the web_search tool (use grok-4.7 if your model lacks server-side tools).',
  },
  {
    id: 'openai-compatible',
    label: 'OpenAI-compatible',
    defaultModel: '',
    suggestedModels: [],
    capabilities: { textGeneration: true, structuredOutput: true, webSearch: false, streaming: true },
    keyPlaceholder: 'API key (optional for local servers)',
    requiresBaseUrl: true,
    webSearchNote: 'No web search; web-grounded requests are labelled as AI-generated.',
  },
];

export function getProviderInfo(id: ProviderId): ProviderInfo {
  const info = PROVIDERS.find((p) => p.id === id);
  if (!info) throw new Error(`Unknown provider ${id}`);
  return info;
}
