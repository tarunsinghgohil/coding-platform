'use client';

import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { Difficulty, SourceMode } from '@/lib/schemas/problem';

export type ThemePreference = 'dark' | 'light' | 'system';

interface PreferencesState {
  theme: ThemePreference;
  editorFontSize: number;
  wordWrap: boolean;
  minimap: boolean;
  defaultLanguage: string;
  defaultDifficulty: Difficulty;
  defaultCount: number;
  defaultSourceMode: SourceMode;
  update(patch: Partial<Omit<PreferencesState, 'update'>>): void;
}

export const usePreferences = create<PreferencesState>()(
  persist(
    (set) => ({
      theme: 'dark',
      editorFontSize: 14,
      wordWrap: false,
      minimap: false,
      defaultLanguage: 'javascript',
      defaultDifficulty: 'easy',
      defaultCount: 10,
      defaultSourceMode: 'builtin',
      update: (patch) => set(patch),
    }),
    { name: 'codeforge.preferences.v1', storage: createJSONStorage(() => localStorage), version: 1 },
  ),
);

export function resolveTheme(theme: ThemePreference): 'dark' | 'light' {
  if (theme !== 'system') return theme;
  return typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}
