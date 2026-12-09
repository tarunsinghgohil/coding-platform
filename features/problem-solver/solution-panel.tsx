'use client';

import { useMutation } from '@tanstack/react-query';
import { Alert, Button, Card } from '@/components/ui/primitives';
import { Markdown } from '@/components/ui/markdown';
import { apiFetch, errorMessage } from '@/lib/client/api';
import { SolutionResponseSchema } from '@/lib/schemas/api';
import type { PublicProblem } from '@/lib/schemas/problem';
import { usePractice } from '@/features/practice/store';

/** The canonical solution is only fetched (unsealed) after an explicit click. */
export function SolutionPanel({ problem }: { problem: PublicProblem }) {
  const markViewed = usePractice((s) => s.markSolutionViewed);
  const solved = usePractice((s) => s.progress[problem.id]?.status === 'solved');
  const reveal = useMutation({
    mutationFn: () => apiFetch('/api/solution', SolutionResponseSchema, { body: { problemId: problem.id, sealed: problem.sealed } }),
    onSuccess: () => markViewed(problem.id),
  });

  if (!reveal.data) {
    return (
      <div className="grid gap-3 px-5 py-5">
        <p className="text-[14px] text-muted">
          {solved
            ? 'You solved this problem — compare your approach with the reference solution.'
            : 'Try the hints and a review first. Viewing the solution is recorded in your progress.'}
        </p>
        <div>
          <Button variant={solved ? 'primary' : 'secondary'} loading={reveal.isPending} onClick={() => reveal.mutate()}>
            Show solution
          </Button>
        </div>
        {reveal.error ? <Alert tone="danger">{errorMessage(reveal.error)}</Alert> : null}
      </div>
    );
  }
  const { solution } = reveal.data;
  return (
    <div className="grid gap-4 px-5 py-5">
      <Card className="overflow-hidden">
        <pre className="max-h-[420px] overflow-auto p-4 font-mono text-[12.5px] leading-relaxed scrollbar-thin">
          <code>{solution.code}</code>
        </pre>
      </Card>
      <div>
        <h3 className="mb-1 text-[13px] font-semibold uppercase tracking-wide text-muted">Explanation</h3>
        <Markdown source={solution.explanation} />
      </div>
      <p className="text-[13px] text-muted">
        <span className="font-semibold text-text">Complexity:</span> {solution.complexity}
      </p>
    </div>
  );
}
