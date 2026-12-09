'use client';

import { useMutation } from '@tanstack/react-query';
import { useRef } from 'react';
import { apiFetch } from '@/lib/client/api';
import { GenerateResponseSchema, type GenerateRequest, type GenerateResponse } from '@/lib/schemas/api';
import { createSetId, usePractice } from '@/features/practice/store';
import { providerRequest, useProviderSettings } from '@/features/providers/store';
import { formatTopic, getLanguage } from '@/lib/languages';
import type { Difficulty, SourceMode } from '@/lib/schemas/problem';

export interface GenerateInput {
  language: string;
  topic?: string;
  difficulty: Difficulty;
  count: number;
  sourceMode: SourceMode;
}

function setName(input: GenerateInput): string {
  const lang = getLanguage(input.language)?.name ?? input.language;
  return `${lang}${input.topic ? ` · ${formatTopic(input.topic)}` : ''} · ${input.difficulty[0]?.toUpperCase()}${input.difficulty.slice(1)}`;
}

/** Calls /api/problems/generate and stores the resulting set locally. Returns the new set id. */
export function useGenerateProblems() {
  const controller = useRef<AbortController | null>(null);
  const mutation = useMutation<{ setId: string; response: GenerateResponse }, Error, GenerateInput>({
    mutationFn: async (input) => {
      controller.current?.abort();
      controller.current = new AbortController();
      const settings = useProviderSettings.getState();
      const practice = usePractice.getState();
      const recent = Object.values(practice.problems).filter((p) => p.language === input.language);
      const body: GenerateRequest = {
        ...input,
        topic: input.topic || undefined,
        provider: input.sourceMode === 'builtin' ? undefined : providerRequest(settings.generationProvider),
        fallbackProvider:
          input.sourceMode === 'builtin' || settings.fallbackProvider === settings.generationProvider
            ? undefined
            : providerRequest(settings.fallbackProvider),
        fallbackToBuiltin: settings.fallbackToBuiltin,
        preferences: {
          includeHints: true,
          useCuratedSources: settings.useCuratedSources,
          webDomains: settings.webDomains,
          excludeDomains: settings.excludeDomains,
        },
        excludeTitles: recent.slice(-80).map((p) => p.title),
        excludeIds: recent.map((p) => p.id).slice(-400),
      };
      const response = await apiFetch('/api/problems/generate', GenerateResponseSchema, { body, signal: controller.current.signal });
      const setId = createSetId();
      practice.addSet(
        {
          id: setId,
          name: setName(input),
          createdAt: new Date().toISOString(),
          language: input.language,
          topic: input.topic || undefined,
          difficulty: input.difficulty,
          sourceMode: input.sourceMode,
          sourceModeUsed: response.sourceModeUsed,
          provider: response.providerUsed,
          problemIds: response.problems.map((p) => p.id),
          warnings: response.warnings,
          research: response.research,
          saved: false,
        },
        response.problems,
      );
      return { setId, response };
    },
  });
  return { ...mutation, cancel: () => controller.current?.abort() };
}
