import { judgeTest } from '@/lib/execution/judge';
import { judge0Configured, judge0Supports, runTestsOnJudge0 } from '@/lib/execution/judge0';
import { summarize } from '@/lib/execution/types';
import { SubmitRequestSchema } from '@/lib/schemas/api';
import { unseal } from '@/lib/security/seal';
import { apiRoute } from '@/lib/server/api';

export const maxDuration = 120;

/**
 * Submit against hidden tests. With Judge0 configured, hidden tests never leave the
 * server (protected evaluation). Otherwise they are released to the browser sandbox
 * only now, after the learner chose to submit (local evaluation, labelled in the UI).
 */
export const POST = apiRoute(
  { route: 'submit', rateLimit: 'submit', schema: SubmitRequestSchema, maxBodyBytes: 512_000 },
  async ({ body }) => {
    const material = unseal(body.sealed, body.problemId);
    if (judge0Configured() && judge0Supports(body.language, body.evaluation)) {
      const started = Date.now();
      const outcomes = await runTestsOnJudge0({
        language: body.language,
        code: body.sourceCode,
        tests: material.hiddenTests,
        evaluation: body.evaluation,
      });
      const tests = material.hiddenTests.map((t, i) => judgeTest(t, outcomes[i] ?? { ok: false }, body.evaluation, 'hidden'));
      const result = summarize(tests, { mode: 'hidden', evaluator: 'judge0', durationMs: Date.now() - started });
      if (outcomes.some((o) => o.compileError)) result.status = 'compile_error';
      return { evaluationMode: 'server', result };
    }
    return { evaluationMode: 'local', hiddenTests: material.hiddenTests };
  },
);
