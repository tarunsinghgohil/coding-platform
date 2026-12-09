import { z } from 'zod';

export const TEST_STATUSES = ['passed', 'failed', 'error', 'timeout', 'skipped'] as const;
export type TestStatus = (typeof TEST_STATUSES)[number];

export const RUN_STATUSES = ['passed', 'failed', 'compile_error', 'runtime_error', 'timeout', 'infra_error'] as const;
export type RunStatus = (typeof RUN_STATUSES)[number];

export const TestResultSchema = z.strictObject({
  id: z.string(),
  description: z.string(),
  status: z.enum(TEST_STATUSES),
  passed: z.boolean(),
  /** Display string of the call / stdin / setup used by the test. Omitted for hidden tests that passed. */
  input: z.string().optional(),
  expected: z.string().optional(),
  actual: z.string().optional(),
  message: z.string().optional(),
  stdout: z.string().optional(),
  durationMs: z.number().optional(),
});
export type TestResult = z.infer<typeof TestResultSchema>;

export const ExecutionModeSchema = z.enum(['visible', 'hidden']);
export type ExecutionMode = z.infer<typeof ExecutionModeSchema>;

export const NormalizedExecutionResultSchema = z.strictObject({
  status: z.enum(RUN_STATUSES),
  mode: ExecutionModeSchema,
  evaluator: z.enum(['browser', 'judge0']),
  passed: z.number().int(),
  failed: z.number().int(),
  durationMs: z.number().optional(),
  message: z.string().optional(),
  tests: z.array(TestResultSchema),
});
export type NormalizedExecutionResult = z.infer<typeof NormalizedExecutionResultSchema>;

/** Derive the overall run status from per-test results. */
export function summarize(
  tests: TestResult[],
  base: Pick<NormalizedExecutionResult, 'mode' | 'evaluator'> & { durationMs?: number; message?: string },
): NormalizedExecutionResult {
  const passed = tests.filter((t) => t.passed).length;
  const failed = tests.length - passed;
  let status: RunStatus = failed === 0 && tests.length > 0 ? 'passed' : 'failed';
  if (failed > 0 && tests.every((t) => t.passed || t.status === 'timeout' || t.status === 'skipped')) {
    status = tests.some((t) => t.status === 'timeout') ? 'timeout' : status;
  }
  if (failed > 0 && tests.every((t) => t.passed || t.status === 'error')) status = 'runtime_error';
  return { status, passed, failed, tests, ...base };
}
