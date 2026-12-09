import 'server-only';
import type { ParsedAuthoredProblem, PublicProblem, SourceMode, Verification } from '@/lib/schemas/problem';
import { seal } from '@/lib/security/seal';

/** Strip protected material (hidden tests + solution) into a sealed token. */
export function toPublicProblem(
  problem: ParsedAuthoredProblem,
  meta: { sourceMode: SourceMode; verification: Verification; provider?: { id: string; model: string } },
): PublicProblem {
  const { hiddenTests, solution, ...rest } = problem;
  return {
    ...rest,
    hiddenTestCount: hiddenTests.length,
    sourceMode: meta.sourceMode,
    provider: meta.provider,
    verification: meta.verification,
    sealed: seal({ v: 1, problemId: problem.id, hiddenTests, solution }),
    createdAt: new Date().toISOString(),
  };
}
