'use client';

import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { getProviderInfo, PROVIDER_IDS, type ProviderId } from '@/lib/ai/catalog';
import { ALL_SOURCE_DOMAINS } from '@/lib/ai/source-domains';
import type { ProviderRequest } from '@/lib/schemas/api';

/**
 * Provider settings.
 *  - Non-secret metadata (model, base URL, role assignments) is persisted in localStorage.
 *  - API keys live in memory only (docs/05 "Key handling"). Users may explicitly opt in to
 *    keeping them in sessionStorage for the current tab, with a visible warning.
 */
export interface ProviderMeta {
  model: string;
  baseUrl?: string;
}

interface ProviderSettingsState {
  meta: Record<ProviderId, ProviderMeta>;
  generationProvider: ProviderId | null;
  tutorProvider: ProviderId | null;
  fallbackProvider: ProviderId | null;
  fallbackToBuiltin: boolean;
  rememberKeysForTab: boolean;
  /** Research the curated documentation catalog relevant to each skill. */
  useCuratedSources: boolean;
  /** Extra domains (beyond the curated catalog) searched first. */
  webDomains: string[];
  excludeDomains: string[];
  setMeta(id: ProviderId, meta: Partial<ProviderMeta>): void;
  setRoles(roles: Partial<Pick<ProviderSettingsState, 'generationProvider' | 'tutorProvider' | 'fallbackProvider' | 'fallbackToBuiltin'>>): void;
  setDomains(webDomains: string[], excludeDomains: string[]): void;
  setUseCuratedSources(value: boolean): void;
  setRememberKeysForTab(value: boolean): void;
}

const defaultMeta = Object.fromEntries(PROVIDER_IDS.map((id) => [id, { model: getProviderInfo(id).defaultModel }])) as Record<
  ProviderId,
  ProviderMeta
>;

export const useProviderSettings = create<ProviderSettingsState>()(
  persist(
    (set) => ({
      meta: defaultMeta,
      generationProvider: null,
      tutorProvider: null,
      fallbackProvider: null,
      fallbackToBuiltin: true,
      rememberKeysForTab: false,
      useCuratedSources: true,
      webDomains: [],
      excludeDomains: [],
      setMeta: (id, meta) => set((s) => ({ meta: { ...s.meta, [id]: { ...s.meta[id], ...meta } } })),
      setRoles: (roles) => set(roles),
      setDomains: (webDomains, excludeDomains) => set({ webDomains, excludeDomains }),
      setUseCuratedSources: (useCuratedSources) => set({ useCuratedSources }),
      setRememberKeysForTab: (value) => {
        set({ rememberKeysForTab: value });
        syncSessionKeys(value ? useProviderKeys.getState().keys : {});
      },
    }),
    {
      name: 'codeforge.providers.v1',
      storage: createJSONStorage(() => localStorage),
      version: 2,
      // v1 stored a short default domain list; those domains are now part of the curated catalog.
      migrate: (persisted, version) => {
        const state = (persisted ?? {}) as Partial<ProviderSettingsState>;
        if (version < 2) {
          const custom = (state.webDomains ?? []).filter((d) => !ALL_SOURCE_DOMAINS.includes(d));
          return { ...state, webDomains: custom, useCuratedSources: true };
        }
        return state;
      },
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<ProviderSettingsState>;
        return { ...current, ...p, meta: { ...defaultMeta, ...(p.meta ?? {}) } };
      },
    },
  ),
);

// ---------------------------------------------------------------- keys (memory only)

const SESSION_KEY = 'codeforge.session-keys';

function syncSessionKeys(keys: Partial<Record<ProviderId, string>>) {
  try {
    if (Object.keys(keys).length === 0) sessionStorage.removeItem(SESSION_KEY);
    else sessionStorage.setItem(SESSION_KEY, JSON.stringify(keys));
  } catch {
    // sessionStorage unavailable — keys simply stay in memory.
  }
}

function initialKeys(): Partial<Record<ProviderId, string>> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    const settings = JSON.parse(localStorage.getItem('codeforge.providers.v1') ?? '{}') as { state?: { rememberKeysForTab?: boolean } };
    if (!raw || !settings.state?.rememberKeysForTab) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    return Object.fromEntries(
      Object.entries(parsed).filter(([id, v]) => (PROVIDER_IDS as readonly string[]).includes(id) && typeof v === 'string'),
    ) as Partial<Record<ProviderId, string>>;
  } catch {
    return {};
  }
}

interface ProviderKeysState {
  keys: Partial<Record<ProviderId, string>>;
  setKey(id: ProviderId, key: string): void;
  removeKey(id: ProviderId): void;
}

export const useProviderKeys = create<ProviderKeysState>()((set, get) => ({
  keys: initialKeys(),
  setKey: (id, key) => {
    const keys = { ...get().keys, [id]: key.trim() };
    set({ keys });
    if (useProviderSettings.getState().rememberKeysForTab) syncSessionKeys(keys);
  },
  removeKey: (id) => {
    const keys = { ...get().keys };
    delete keys[id];
    set({ keys });
    if (useProviderSettings.getState().rememberKeysForTab) syncSessionKeys(keys);
  },
}));

/** Build the per-request provider payload. The key is attached only at call time. */
export function providerRequest(id: ProviderId | null): ProviderRequest | undefined {
  if (!id) return undefined;
  const meta = useProviderSettings.getState().meta[id];
  const key = useProviderKeys.getState().keys[id];
  return {
    id,
    model: meta.model || getProviderInfo(id).defaultModel,
    ...(key ? { apiKey: key } : {}),
    ...(id === 'openai-compatible' && meta.baseUrl ? { baseUrl: meta.baseUrl } : {}),
  };
}

export function useKeyConfigured(id: ProviderId, serverKeyAvailable = false): boolean {
  const hasKey = useProviderKeys((s) => Boolean(s.keys[id]));
  const meta = useProviderSettings((s) => s.meta[id]);
  if (id === 'openai-compatible') return Boolean(meta.baseUrl && meta.model);
  return hasKey || serverKeyAvailable;
}
