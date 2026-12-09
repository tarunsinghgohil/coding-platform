'use client';

import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Alert, Button, Field, Select, Textarea } from '@/components/ui/primitives';
import { apiFetch, errorMessage } from '@/lib/client/api';
import { RegenerateResponseSchema } from '@/lib/client/responses';
import type { Difficulty, PublicProblem } from '@/lib/schemas/problem';
import { usePractice } from '@/features/practice/store';
import { providerRequest, useProviderSettings } from '@/features/providers/store';

/** Regenerate one problem with learner feedback (docs/06 "Regeneration"). */
export function RegenerateDialog({ problem, setId, open, onClose }: { problem: PublicProblem; setId?: string; open: boolean; onClose: () => void }) {
  const router = useRouter();
  const ref = useRef<HTMLDialogElement>(null);
  const generationProvider = useProviderSettings((s) => s.generationProvider);
  const replaceProblem = usePractice((s) => s.replaceProblem);
  const [feedback, setFeedback] = useState('');
  const [difficulty, setDifficulty] = useState<Difficulty>(problem.difficulty);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const regenerate = useMutation({
    mutationFn: () => {
      const provider = providerRequest(generationProvider);
      if (!provider) throw new Error('Configure an AI provider in Settings to regenerate problems.');
      return apiFetch('/api/problems/regenerate', RegenerateResponseSchema, {
        body: {
          problem: {
            id: problem.id,
            title: problem.title,
            language: problem.language,
            topics: problem.topics,
            difficulty: problem.difficulty,
            statement: problem.statement,
            evaluationKind: problem.evaluation.kind,
          },
          feedback: feedback.trim(),
          preserve: difficulty === problem.difficulty ? ['language', 'topic', 'difficulty'] : ['language', 'topic'],
          difficulty,
          sourceMode: problem.sourceMode === 'builtin' ? 'ai-generated' : problem.sourceMode,
          provider,
        },
      });
    },
    onSuccess: (data) => {
      if (setId) replaceProblem(setId, problem.id, data.problem);
      onClose();
      router.replace(`/practice/${encodeURIComponent(data.problem.id)}${setId ? `?set=${encodeURIComponent(setId)}` : ''}`);
    },
  });

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby="regen-title"
      className="m-auto w-[min(520px,calc(100vw-2rem))] rounded-xl border border-border bg-panel p-0 text-text backdrop:bg-black/60"
    >
      <form
        method="dialog"
        className="grid gap-4 p-5"
        onSubmit={(e) => {
          e.preventDefault();
          regenerate.mutate();
        }}
      >
        <h2 id="regen-title" className="text-[16px] font-semibold">
          Regenerate this problem
        </h2>
        <p className="text-[13px] text-muted">The new problem keeps the language and topic. Your feedback steers the scenario, tests and difficulty.</p>
        {!setId ? <Alert tone="warning">Open this problem from a problem set to replace it in place.</Alert> : null}
        <Field label="What should change?" htmlFor="regen-feedback" hint="e.g. “Too easy; add an async edge case” or “Test 3 looks wrong”">
          <Textarea id="regen-feedback" value={feedback} onChange={(e) => setFeedback(e.target.value)} maxLength={1000} required minLength={3} />
        </Field>
        <Field label="Difficulty" htmlFor="regen-difficulty">
          <Select id="regen-difficulty" value={difficulty} onChange={(e) => setDifficulty(e.target.value as Difficulty)}>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </Select>
        </Field>
        {regenerate.error ? <Alert tone="danger">{errorMessage(regenerate.error)}</Alert> : null}
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" loading={regenerate.isPending} disabled={feedback.trim().length < 3 || !generationProvider}>
            Regenerate
          </Button>
        </div>
      </form>
    </dialog>
  );
}
