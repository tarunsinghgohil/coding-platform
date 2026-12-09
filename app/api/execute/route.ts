import { judgeTest } from '@/lib/execution/judge';
import { judge0Configured, judge0Supports, runTestsOnJudge0 } from '@/lib/execution/judge0';
import { summarize } from '@/lib/execution/types';
import { ExecuteRequestSchema } from '@/lib/schemas/api';
import { AppError } from '@/lib/security/errors';
import { apiRoute } from '@/lib/server/api';

export const maxDuration = 120;

/**
 * Remote execution of visible tests via Judge0. Browser-runnable languages execute in
 * the client sandbox instead; this endpoint never runs code in the server process.
 */
export const POST = apiRoute(
  { route: 'execute', rateLimit: 'execute', schema: ExecuteRequestSchema, maxBodyBytes: 256_000 },
  async ({ body }) => {
    if (!judge0Configured() || !judge0Supports(body.language, body.evaluation)) {
      throw new AppError('EXECUTION_UNAVAILABLE', `Remote execution is not available for ${body.language} on this server.`);
    }
    const started = Date.now();
    const outcomes = await runTestsOnJudge0({
      language: body.language,
      code: body.sourceCode,
      tests: body.testCases,
      evaluation: body.evaluation,
      timeoutMs: body.limits.timeoutMs,
      memoryMb: body.limits.memoryMb,
    });
    const tests = body.testCases.map((t, i) => judgeTest(t, outcomes[i] ?? { ok: false }, body.evaluation, 'visible'));
    const result = summarize(tests, { mode: 'visible', evaluator: 'judge0', durationMs: Date.now() - started });
    if (outcomes.some((o) => o.compileError)) result.status = 'compile_error';
    return { result };
  },
);
