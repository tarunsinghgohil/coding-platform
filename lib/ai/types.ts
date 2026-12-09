import type { Citation } from '@/lib/schemas/problem';
import type { ProviderCapabilities, ProviderId } from './catalog';

/** A provider config resolved on the server (key from the request or, if allowed, env). */
export interface ResolvedProviderConfig {
  id: ProviderId;
  model: string;
  apiKey?: string;
  baseUrl?: URL;
}

export interface CompletionRequest {
  system: string;
  prompt: string;
  json: boolean;
  maxOutputTokens: number;
  timeoutMs: number;
}

export interface CompletionResult {
  text: string;
  model: string;
  truncated: boolean;
}

export interface ResearchRequest {
  system: string;
  prompt: string;
  allowedDomains: string[];
  blockedDomains: string[];
  maxOutputTokens: number;
  timeoutMs: number;
}

export interface ResearchResult {
  notes: string;
  /** Only sources actually returned by the provider's search tool — never model-invented URLs. */
  sources: Citation[];
  queries: string[];
  searchSuggestionsHtml?: string;
}

/** Low-level adapter: one per provider, all returning the same normalised types. */
export interface ProviderAdapter {
  id: ProviderId;
  label: string;
  capabilities: ProviderCapabilities;
  complete(config: ResolvedProviderConfig, request: CompletionRequest): Promise<CompletionResult>;
  research?(config: ResolvedProviderConfig, request: ResearchRequest): Promise<ResearchResult>;
  testConnection(config: ResolvedProviderConfig): Promise<{ ok: boolean; model: string; message: string }>;
}
