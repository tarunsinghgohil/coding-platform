'use client';

import { useCallback, useRef, useState } from 'react';
import { apiFetch, errorMessage } from '@/lib/client/api';
import { runProblemTests } from '@/lib/client/run-tests';
import type { ExecutionMode, NormalizedExecutionResult } from '@/lib/execution/types';
import { SubmitResponseSchema } from '@/lib/schemas/api';
import type { PublicProblem } from '@/lib/schemas/problem';
import { usePractice } from '@/features/practice/store';

function infraResult(mode: ExecutionMode, message: string): NormalizedExecutionResult {
  return { status: 'infra_error', mode, evaluator: 'browser', passed: 0, failed: 0, message, tests: [] };
}

function announce(result: NormalizedExecutionResult): string {
  const total = result.passed + result.failed;
  if (result.status === 'infra_error') return `Could not run tests: ${result.message ?? 'runner error'}`;
  if (result.status === 'compile_error') return 'Compile error. Check the test panel for details.';
  const what = result.mode === 'hidden' ? 'Submission' : 'Run';
  return result.status === 'passed' ? `${what} passed: ${result.passed} of ${total} tests.` : `${what} failed: ${result.passed} of ${total} tests passed.`;
}

/** Run visible tests (sandbox) and submit hidden tests (server → Judge0 or local reveal). */
export function useRunner(problem: PublicProblem | undefined) {
  const recordResult = usePractice((s) => s.recordResult);
  const [running, setRunning] = useState<ExecutionMode | null>(null);
  const [status, setStatus] = useState<string>();
  const [announcement, setAnnouncement] = useState('');
  const busy = useRef(false);

  const finish = useCallback(
    (result: NormalizedExecutionResult) => {
      if (!problem) return;
      if (result.status !== 'infra_error') recordResult(problem.id, result);
      else usePractice.setState((s) => ({ lastResults: { ...s.lastResults, [problem.id]: { ...s.lastResults[problem.id], [result.mode]: result } } }));
      setAnnouncement(announce(result));
    },
    [problem, recordResult],
  );

  const run = useCallback(
    async (code: string) => {
      if (!problem || busy.current) return;
      busy.current = true;
      setRunning('visible');
      setStatus(undefined);
      try {
        finish(await runProblemTests(problem, code, problem.visibleTests, 'visible', { onStatus: setStatus }));
      } catch (error) {
        finish(infraResult('visible', errorMessage(error)));
      } finally {
        busy.current = false;
        setRunning(null);
        setStatus(undefined);
      }
    },
    [problem, finish],
  );

  const submit = useCallback(
    async (code: string) => {
      if (!problem || busy.current) return;
      busy.current = true;
      setRunning('hidden');
      setStatus('Submitting…');
      try {
        const response = await apiFetch('/api/submit', SubmitResponseSchema, {
          body: { problemId: problem.id, language: problem.language, sourceCode: code, evaluation: problem.evaluation, sealed: problem.sealed },
        });
        if (response.evaluationMode === 'server') {
          finish(response.result);
        } else {
          setStatus('Running hidden tests in your browser…');
          finish(await runProblemTests(problem, code, response.hiddenTests, 'hidden', { onStatus: setStatus }));
        }
      } catch (error) {
        finish(infraResult('hidden', errorMessage(error)));
      } finally {
        busy.current = false;
        setRunning(null);
        setStatus(undefined);
      }
    },
    [problem, finish],
  );

  return { run, submit, running, status, announcement };
}
