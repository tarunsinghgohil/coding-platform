'use client';

import { useSyncExternalStore } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { NormalizedExecutionResult } from '@/lib/execution/types';
import { idbStorage } from '@/lib/client/idb-storage';
import type { PublicProblem } from '@/lib/schemas/problem';
import type { Attempt, PracticeExport, ProblemProgress, ProblemSet } from './schema';

const MAX_SETS = 60;
const MAX_ATTEMPTS = 3_000;

export const emptyProgress = (): ProblemProgress => ({
  status: 'unseen',
  bookmarked: false,
  runs: 0,
  submissions: 0,
  hintsUsed: 0,
  solutionViewed: false,
});

interface PracticeState {
  sets: Record<string, ProblemSet>;
  setOrder: string[];
  problems: Record<string, PublicProblem>;
  code: Record<string, string>;
  progress: Record<string, ProblemProgress>;
  attempts: Attempt[];
  lastResults: Record<string, { visible?: NormalizedExecutionResult; hidden?: NormalizedExecutionResult }>;
  aiHints: Record<string, string[]>;

  addSet(set: ProblemSet, problems: PublicProblem[]): void;
  removeSet(setId: string): void;
  updateSet(setId: string, patch: Partial<Pick<ProblemSet, 'name' | 'saved'>>): void;
  replaceProblem(setId: string, oldId: string, problem: PublicProblem): void;
  setCode(problemId: string, code: string): void;
  resetCode(problemId: string): void;
  recordResult(problemId: string, result: NormalizedExecutionResult): void;
  markOpened(problemId: string): void;
  toggleBookmark(problemId: string): void;
  markSolutionViewed(problemId: string): void;
  addAiHint(problemId: string, hint: string): void;
  countHint(problemId: string): void;
  importData(data: PracticeExport, mode: 'merge' | 'replace'): void;
  exportData(): PracticeExport;
  clearAll(): void;
}

const now = () => new Date().toISOString();
const newId = (prefix: string) => `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

function patchProgress(state: PracticeState, problemId: string, patch: (p: ProblemProgress) => Partial<ProblemProgress>) {
  const current = state.progress[problemId] ?? emptyProgress();
  return { progress: { ...state.progress, [problemId]: { ...current, ...patch(current) } } };
}

/** Drop problems that no longer belong to any set (and their code/progress caches). */
function garbageCollect(state: Pick<PracticeState, 'sets' | 'problems' | 'lastResults' | 'aiHints'>) {
  const live = new Set(Object.values(state.sets).flatMap((s) => s.problemIds));
  const keep = <T,>(record: Record<string, T>) => Object.fromEntries(Object.entries(record).filter(([id]) => live.has(id)));
  return { problems: keep(state.problems), lastResults: keep(state.lastResults), aiHints: keep(state.aiHints) };
}

export const usePractice = create<PracticeState>()(
  persist(
    (set, get) => ({
      sets: {},
      setOrder: [],
      problems: {},
      code: {},
      progress: {},
      attempts: [],
      lastResults: {},
      aiHints: {},

      addSet: (problemSet, problems) =>
        set((state) => {
          const sets = { ...state.sets, [problemSet.id]: problemSet };
          let setOrder = [problemSet.id, ...state.setOrder.filter((id) => id !== problemSet.id)];
          // Prune the oldest unsaved sets beyond the cap.
          while (setOrder.length > MAX_SETS) {
            const victim = [...setOrder].reverse().find((id) => !sets[id]?.saved);
            if (!victim) break;
            delete sets[victim];
            setOrder = setOrder.filter((id) => id !== victim);
          }
          const allProblems = { ...state.problems };
          for (const p of problems) allProblems[p.id] = p;
          return { sets, setOrder, ...garbageCollect({ ...state, sets, problems: allProblems }) };
        }),

      removeSet: (setId) =>
        set((state) => {
          const sets = { ...state.sets };
          delete sets[setId];
          return { sets, setOrder: state.setOrder.filter((id) => id !== setId), ...garbageCollect({ ...state, sets }) };
        }),

      updateSet: (setId, patch) =>
        set((state) => (state.sets[setId] ? { sets: { ...state.sets, [setId]: { ...state.sets[setId], ...patch } } } : {})),

      replaceProblem: (setId, oldId, problem) =>
        set((state) => {
          const target = state.sets[setId];
          if (!target) return {};
          const sets = {
            ...state.sets,
            [setId]: { ...target, problemIds: target.problemIds.map((id) => (id === oldId ? problem.id : id)) },
          };
          return { sets, ...garbageCollect({ ...state, sets, problems: { ...state.problems, [problem.id]: problem } }) };
        }),

      setCode: (problemId, code) => set((state) => ({ code: { ...state.code, [problemId]: code } })),

      resetCode: (problemId) =>
        set((state) => {
          const code = { ...state.code };
          delete code[problemId];
          return { code };
        }),

      recordResult: (problemId, result) =>
        set((state) => {
          const problem = state.problems[problemId];
          const attempt: Attempt = {
            id: newId('att'),
            problemId,
            language: problem?.language ?? 'unknown',
            topic: problem?.topics[0] ?? 'general',
            mode: result.mode,
            status: result.status,
            passed: result.passed,
            failed: result.failed,
            durationMs: result.durationMs,
            createdAt: now(),
          };
          const allPassed = result.status === 'passed';
          return {
            attempts: [...state.attempts, attempt].slice(-MAX_ATTEMPTS),
            lastResults: { ...state.lastResults, [problemId]: { ...state.lastResults[problemId], [result.mode]: result } },
            ...patchProgress(state, problemId, (p) => {
              const runs = p.runs + (result.mode === 'visible' ? 1 : 0);
              const submissions = p.submissions + (result.mode === 'hidden' ? 1 : 0);
              let status = p.status;
              if (result.mode === 'hidden' && allPassed) status = 'solved';
              else if (p.status !== 'solved') status = allPassed ? 'passed' : 'failed';
              const firstSolve = status === 'solved' && p.status !== 'solved';
              return {
                runs,
                submissions,
                status,
                lastActivityAt: attempt.createdAt,
                ...(firstSolve ? { solvedAt: attempt.createdAt, attemptsToSolve: runs + submissions } : {}),
              };
            }),
          };
        }),

      markOpened: (problemId) =>
        set((state) =>
          (state.progress[problemId]?.status ?? 'unseen') === 'unseen'
            ? patchProgress(state, problemId, () => ({ status: 'attempted', lastActivityAt: now() }))
            : {},
        ),

      toggleBookmark: (problemId) => set((state) => patchProgress(state, problemId, (p) => ({ bookmarked: !p.bookmarked }))),
      markSolutionViewed: (problemId) => set((state) => patchProgress(state, problemId, () => ({ solutionViewed: true }))),
      countHint: (problemId) => set((state) => patchProgress(state, problemId, (p) => ({ hintsUsed: p.hintsUsed + 1 }))),
      addAiHint: (problemId, hint) =>
        set((state) => ({
          aiHints: { ...state.aiHints, [problemId]: [...(state.aiHints[problemId] ?? []), hint].slice(-5) },
          ...patchProgress(state, problemId, (p) => ({ hintsUsed: p.hintsUsed + 1 })),
        })),

      importData: (data, mode) =>
        set((state) => {
          const base = mode === 'replace' ? { sets: {}, setOrder: [], problems: {}, code: {}, progress: {}, attempts: [] as Attempt[] } : state;
          const sets = { ...base.sets };
          const order = [...base.setOrder];
          for (const s of data.sets) {
            sets[s.id] = s;
            if (!order.includes(s.id)) order.push(s.id);
          }
          const problems = { ...base.problems };
          for (const p of data.problems) problems[p.id] = p;
          const seen = new Set(base.attempts.map((a) => a.id));
          return {
            sets,
            setOrder: order,
            problems,
            code: { ...base.code, ...data.code },
            progress: { ...base.progress, ...data.progress },
            attempts: [...base.attempts, ...data.attempts.filter((a) => !seen.has(a.id))]
              .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
              .slice(-MAX_ATTEMPTS),
            lastResults: mode === 'replace' ? {} : state.lastResults,
            aiHints: mode === 'replace' ? {} : state.aiHints,
          };
        }),

      exportData: () => {
        const s = get();
        return {
          format: 'codeforge-practice',
          version: 1,
          exportedAt: now(),
          sets: s.setOrder.map((id) => s.sets[id]).filter((x): x is ProblemSet => Boolean(x)),
          problems: Object.values(s.problems),
          code: s.code,
          progress: s.progress,
          attempts: s.attempts,
        };
      },

      clearAll: () => set({ sets: {}, setOrder: [], problems: {}, code: {}, progress: {}, attempts: [], lastResults: {}, aiHints: {} }),
    }),
    {
      name: 'codeforge.practice.v1',
      storage: createJSONStorage(() => idbStorage),
      version: 1,
      partialize: (s) => ({
        sets: s.sets,
        setOrder: s.setOrder,
        problems: s.problems,
        code: s.code,
        progress: s.progress,
        attempts: s.attempts,
        lastResults: s.lastResults,
        aiHints: s.aiHints,
      }),
    },
  ),
);

export function createSetId(): string {
  return newId('set');
}

/** True once the persisted practice state has been loaded from IndexedDB. */
export function usePracticeHydrated(): boolean {
  return useSyncExternalStore(
    (onChange) => usePractice.persist.onFinishHydration(onChange),
    () => usePractice.persist.hasHydrated(),
    () => false,
  );
}
