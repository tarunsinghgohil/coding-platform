'use client';

import { getLanguage } from '@/lib/languages';
import { judgeTest, type RawTestOutcome } from '@/lib/execution/judge';
import type { SandboxJob, SandboxTest } from '@/lib/execution/sandbox-protocol';
import { summarize, type ExecutionMode, type NormalizedExecutionResult, type TestResult } from '@/lib/execution/types';
import { ExecuteResponseSchema } from '@/lib/client/responses';
import type { PublicProblem, TestCase } from '@/lib/schemas/problem';
import { apiFetch } from './api';
import { SandboxRunner, sharedRunner, type RunHooks } from './sandbox';

const TIMEOUTS: Record<SandboxJob['kind'], number> = { js: 3_000, python: 6_000, sql: 3_000, dom: 3_000, react: 4_000 };

export interface RunOptions extends RunHooks {
  onTest?: (result: TestResult) => void;
}

function compileErrorResult(tests: TestCase[], mode: ExecutionMode, message: string): NormalizedExecutionResult {
  return {
    status: 'compile_error',
    mode,
    evaluator: 'browser',
    passed: 0,
    failed: tests.length,
    message,
    tests: tests.map((t) => ({ id: t.id, description: t.description, status: 'error', passed: false, message })),
  };
}

async function buildJob(problem: PublicProblem, code: string, tests: TestCase[]): Promise<SandboxJob> {
  const { transpileTestCall, transpileUserCode } = await import('@/lib/execution/transpile');
  const ev = problem.evaluation;
  const lang = problem.language;
  if (ev.kind === 'function' && lang === 'python') {
    return { kind: 'python', userCode: code, tests: tests.map((t) => ({ id: t.id, code: t.call ?? '' })), timeoutMs: TIMEOUTS.python };
  }
  if (ev.kind === 'function') {
    return {
      kind: 'js',
      userCode: transpileUserCode(code, lang),
      tests: tests.map((t): SandboxTest => ({ id: t.id, code: transpileTestCall(t.call ?? '', lang) })),
      timeoutMs: TIMEOUTS.js,
    };
  }
  if (ev.kind === 'sql') {
    return {
      kind: 'sql',
      userCode: code,
      schemaSql: ev.schemaSql,
      tests: tests.map((t) => ({ id: t.id, setupSql: t.setupSql })),
      timeoutMs: TIMEOUTS.sql,
    };
  }
  if (ev.kind === 'dom') {
    return {
      kind: 'dom',
      domMode: lang === 'css' ? 'css' : 'html',
      fixtureHtml: ev.fixtureHtml,
      userCode: code,
      tests: tests.map((t) => ({ id: t.id, code: transpileTestCall(t.call ?? '', 'javascript') })),
      timeoutMs: TIMEOUTS.dom,
    };
  }
  if (ev.kind === 'react') {
    return {
      kind: 'react',
      userCode: transpileUserCode(code, 'react'),
      tests: tests.map((t) => ({ id: t.id, code: transpileTestCall(t.call ?? '', 'react') })),
      timeoutMs: TIMEOUTS.react,
    };
  }
  throw new Error('This problem type cannot run in the browser.');
}

async function runRemote(problem: PublicProblem, code: string, tests: TestCase[]): Promise<NormalizedExecutionResult> {
  const response = await apiFetch('/api/execute', ExecuteResponseSchema, {
    body: { language: problem.language, mode: 'visible', sourceCode: code, evaluation: problem.evaluation, testCases: tests },
  });
  return response.result;
}

/**
 * Run tests for a problem. Browser languages execute in the sandboxed runner; others go
 * to /api/execute (Judge0). Comparison against expected values happens here, outside
 * the sandbox.
 */
export async function runProblemTests(
  problem: PublicProblem,
  code: string,
  tests: TestCase[],
  mode: ExecutionMode,
  options: RunOptions = {},
): Promise<NormalizedExecutionResult> {
  const language = getLanguage(problem.language);
  if (!language || language.runner === 'remote') {
    if (mode === 'hidden') throw new Error('Hidden tests for this language are evaluated on the server.');
    return runRemote(problem, code, tests);
  }
  const started = performance.now();
  let job: SandboxJob;
  try {
    job = await buildJob(problem, code, tests);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return compileErrorResult(tests, mode, `Compile error: ${message}`);
  }

  // DOM/React tests run in the runner document itself, so use a disposable iframe that can be killed.
  const disposable = job.kind === 'dom' || job.kind === 'react';
  const runner = disposable ? new SandboxRunner() : sharedRunner();
  const loadAllowance = job.kind === 'python' ? 90_000 : job.kind === 'sql' ? 15_000 : 8_000;
  const byId = new Map(tests.map((t) => [t.id, t]));
  try {
    const { results, infraError } = await runner.run(
      job,
      {
        onStatus: options.onStatus,
        onResult: (raw) => {
          const test = byId.get(raw.id);
          if (test) options.onTest?.(judgeTest(test, raw as RawTestOutcome, problem.evaluation, mode));
        },
      },
      loadAllowance,
    );
    const resultById = new Map(results.map((r) => [r.id, r]));
    const judged = tests.map((t) =>
      judgeTest(t, (resultById.get(t.id) as RawTestOutcome | undefined) ?? { ok: false, skipped: true, error: infraError ?? 'Not run' }, problem.evaluation, mode),
    );
    const result = summarize(judged, { mode, evaluator: 'browser', durationMs: Math.round(performance.now() - started) });
    if (infraError && results.length === 0) return { ...result, status: 'infra_error', message: infraError };
    if (judged.length > 0 && judged.every((t) => t.status === 'error' && /^SyntaxError/.test(t.message ?? ''))) {
      return { ...result, status: 'compile_error', message: judged[0]?.message };
    }
    return result;
  } finally {
    if (disposable) runner.destroy();
  }
}
