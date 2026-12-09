import type { Evaluation, TestCase } from '@/lib/schemas/problem';
import { compareStdout, compareValues, formatJson, parseExpected, truncate, type Comparator, type Json } from './compare';
import type { ExecutionMode, TestResult } from './types';

/** Raw outcome of one test from any runner, before comparison. */
export interface RawTestOutcome {
  ok: boolean;
  /** JSON-normalised value (function / dom / react / sql). */
  value?: unknown;
  /** Program stdout used as the answer for stdio problems. */
  output?: string;
  error?: string;
  stdout?: string;
  durationMs?: number;
  timeout?: boolean;
  skipped?: boolean;
  compileError?: boolean;
}

export function comparatorFor(evaluation: Evaluation): Comparator {
  if (evaluation.kind === 'function') return evaluation.comparator;
  if (evaluation.kind === 'sql') return evaluation.orderMatters ? 'deepEqual' : 'unorderedArray';
  return 'deepEqual';
}

export function testInputLabel(test: TestCase): string {
  return truncate(test.call ?? test.stdin ?? test.setupSql ?? '(base data)', 1_000);
}

/**
 * Compare a raw outcome with the test's expectation. For hidden tests, details are only
 * included when the test fails (and only after the learner submitted).
 */
export function judgeTest(test: TestCase, raw: RawTestOutcome, evaluation: Evaluation, mode: ExecutionMode): TestResult {
  const base = {
    id: test.id,
    description: test.description,
    durationMs: raw.durationMs === undefined ? undefined : Math.round(raw.durationMs),
    stdout: raw.stdout ? truncate(raw.stdout, 4_000) : undefined,
  };
  const details = { input: testInputLabel(test), expected: truncate(test.expected, 1_000) };

  if (raw.skipped) return { ...base, status: 'skipped', passed: false, message: raw.error ?? 'Skipped' };
  if (raw.timeout) return { ...base, ...details, status: 'timeout', passed: false, message: raw.error ?? 'Timed out' };
  if (!raw.ok) return { ...base, ...details, status: 'error', passed: false, message: truncate(raw.error ?? 'Runtime error', 4_000) };

  let passed: boolean;
  let actual: string;
  if (evaluation.kind === 'stdio') {
    actual = truncate(raw.output ?? '', 2_000);
    passed = compareStdout(raw.output ?? '', test.expected);
  } else {
    const expected = parseExpected(test.expected);
    if (!expected.ok) return { ...base, ...details, status: 'error', passed: false, message: expected.error };
    const value = (raw.value ?? null) as Json;
    actual = formatJson(value);
    passed = compareValues(value, expected.value, comparatorFor(evaluation));
  }

  if (passed) {
    return mode === 'hidden' ? { ...base, status: 'passed', passed: true } : { ...base, ...details, actual, status: 'passed', passed: true };
  }
  return { ...base, ...details, actual, status: 'failed', passed: false, message: 'Output did not match the expected value' };
}
