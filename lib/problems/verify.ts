import 'server-only';
import { judgeTest } from '@/lib/execution/judge';
import { judge0Configured, judge0Supports, runTestsOnJudge0 } from '@/lib/execution/judge0';
import type { ParsedAuthoredProblem, TestCase, Verification } from '@/lib/schemas/problem';
import { logger } from '@/lib/security/logger';
import { checkProblemQuality, hasBlockingIssues } from './quality';

/**
 * Execution gate (docs/13-TESTING.md): the canonical solution must pass every test.
 * Runs on Judge0 when configured — never in this process. Tests the canonical solution
 * fails are dropped; the problem is rejected if too few tests remain.
 */
export type VerifyResult =
  | { ok: true; problem: ParsedAuthoredProblem; verification: Verification; droppedTests: number }
  | { ok: false; reason: string };

export async function verifyProblem(problem: ParsedAuthoredProblem): Promise<VerifyResult> {
  if (!judge0Configured() || !judge0Supports(problem.language, problem.evaluation)) {
    return { ok: true, problem, verification: 'unverified', droppedTests: 0 };
  }
  const tests = [...problem.visibleTests, ...problem.hiddenTests];
  try {
    const outcomes = await runTestsOnJudge0({ language: problem.language, code: problem.solution.code, tests, evaluation: problem.evaluation });
    const passing = new Set<string>();
    tests.forEach((t, i) => {
      if (judgeTest(t, outcomes[i] ?? { ok: false }, problem.evaluation, 'visible').passed) passing.add(t.id);
    });
    const keep = (list: TestCase[]) => list.filter((t) => passing.has(t.id));
    const verified: ParsedAuthoredProblem = { ...problem, visibleTests: keep(problem.visibleTests), hiddenTests: keep(problem.hiddenTests) };
    const dropped = tests.length - passing.size;
    if (hasBlockingIssues(checkProblemQuality(verified))) {
      return { ok: false, reason: `"${problem.title}": canonical solution failed ${dropped} of ${tests.length} tests` };
    }
    return { ok: true, problem: verified, verification: 'verified', droppedTests: dropped };
  } catch (error) {
    logger.warn('verify.judge0_failed', { problemId: problem.id, error: error instanceof Error ? error.message : 'unknown' });
    return { ok: true, problem, verification: 'unverified', droppedTests: 0 };
  }
}
