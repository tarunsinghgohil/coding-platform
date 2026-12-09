'use client';

import { useState } from 'react';
import { Alert, Badge, Spinner } from '@/components/ui/primitives';
import { cn } from '@/lib/client/cn';
import type { NormalizedExecutionResult, TestResult, TestStatus } from '@/lib/execution/types';
import type { PublicProblem } from '@/lib/schemas/problem';

const STATUS_META: Record<TestStatus, { icon: string; label: string; className: string }> = {
  passed: { icon: '✓', label: 'Passed', className: 'text-success' },
  failed: { icon: '✗', label: 'Failed', className: 'text-danger' },
  error: { icon: '✗', label: 'Error', className: 'text-danger' },
  timeout: { icon: '⏱', label: 'Timeout', className: 'text-warning' },
  skipped: { icon: '–', label: 'Not run', className: 'text-faint' },
};

const RUN_LABEL: Record<NormalizedExecutionResult['status'], string> = {
  passed: 'All tests passed',
  failed: 'Some tests failed',
  compile_error: 'Compile error',
  runtime_error: 'Runtime error',
  timeout: 'Timed out',
  infra_error: 'Runner error',
};

function Detail({ label, value, mono = true }: { label: string; value?: string; mono?: boolean }) {
  if (value === undefined || value === '') return null;
  return (
    <div className="grid grid-cols-[72px_minmax(0,1fr)] gap-2 text-[12.5px]">
      <span className="text-faint">{label}</span>
      <pre className={cn('max-h-40 overflow-auto whitespace-pre-wrap break-words text-text scrollbar-thin', mono && 'font-mono text-[12px]')}>{value}</pre>
    </div>
  );
}

function TestRow({ test, index, defaultOpen }: { test: TestResult; index: number; defaultOpen: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  const meta = STATUS_META[test.status];
  const hasDetails = Boolean(test.input || test.expected || test.actual || test.message || test.stdout);
  return (
    <li className="border-b border-border last:border-b-0">
      <button
        type="button"
        className="flex w-full items-center gap-2 px-3 py-2 text-left hover:bg-panel-hover disabled:cursor-default"
        aria-expanded={hasDetails ? open : undefined}
        onClick={() => setOpen((o) => !o)}
        disabled={!hasDetails}
      >
        <span className={cn('w-4 text-center text-[13px] font-bold', meta.className)} aria-hidden="true">
          {meta.icon}
        </span>
        <span className="text-[13px] font-medium text-text">Test {index + 1}</span>
        <span className={cn('text-[12px]', meta.className)}>{meta.label}</span>
        <span className="min-w-0 flex-1 truncate text-[12.5px] text-muted">{test.description}</span>
        {test.durationMs !== undefined ? <span className="shrink-0 text-[11.5px] tabular-nums text-faint">{test.durationMs} ms</span> : null}
      </button>
      {open && hasDetails ? (
        <div className="grid gap-1.5 px-3 pb-3 pl-9">
          <Detail label="input" value={test.input} />
          <Detail label="expected" value={test.expected} />
          <Detail label="actual" value={test.actual} />
          <Detail label="message" value={test.message} />
          <Detail label="console" value={test.stdout} />
        </div>
      ) : null}
    </li>
  );
}

export function ResultSummary({ result }: { result: NormalizedExecutionResult }) {
  const ok = result.status === 'passed';
  return (
    <div className="flex flex-wrap items-center gap-2 px-3 py-2">
      <span className={cn('text-[14px] font-semibold', ok ? 'text-success' : 'text-danger')}>
        <span aria-hidden="true">{ok ? '✓ ' : '✗ '}</span>
        {result.mode === 'hidden' ? (ok ? 'Accepted — all hidden tests passed' : `Submission: ${RUN_LABEL[result.status].toLowerCase()}`) : RUN_LABEL[result.status]}
      </span>
      <Badge tone={ok ? 'success' : 'danger'}>
        {result.passed}/{result.passed + result.failed} passed
      </Badge>
      {result.durationMs !== undefined ? <span className="text-[12px] text-faint">{result.durationMs} ms</span> : null}
      <Badge title={result.evaluator === 'judge0' ? 'Evaluated on the remote execution service' : 'Evaluated in a sandbox in your browser'}>
        {result.evaluator === 'judge0' ? 'Server evaluation' : 'Browser sandbox'}
      </Badge>
    </div>
  );
}

export function TestPanel({
  problem,
  visible,
  hidden,
  running,
  runStatus,
}: {
  problem: PublicProblem;
  visible?: NormalizedExecutionResult;
  hidden?: NormalizedExecutionResult;
  running: 'visible' | 'hidden' | null;
  runStatus?: string;
}) {
  const [tab, setTab] = useState<'visible' | 'hidden'>('visible');
  // Follow the latest run: switching to Submission when the learner submits.
  const [lastRunning, setLastRunning] = useState(running);
  if (running !== lastRunning) {
    setLastRunning(running);
    if (running) setTab(running);
  }
  const shown = tab === 'hidden' ? hidden : visible;
  const activeTab = running ?? tab;

  return (
    <section aria-label="Test results" className="flex h-full min-h-0 flex-col">
      <div className="flex h-10 shrink-0 items-center gap-1 border-b border-border px-2">
        {(['visible', 'hidden'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            aria-pressed={activeTab === t}
            className={cn('h-7 rounded-md px-2.5 text-[12.5px] font-medium', activeTab === t ? 'bg-panel-hover text-text' : 'text-muted hover:text-text')}
          >
            {t === 'visible' ? `Tests (${problem.visibleTests.length})` : `Submission (${problem.hiddenTestCount} hidden)`}
          </button>
        ))}
        {running ? (
          <span className="ml-auto flex items-center gap-2 text-[12px] text-muted">
            <Spinner className="h-3 w-3" /> {runStatus ?? (running === 'hidden' ? 'Submitting…' : 'Running…')}
          </span>
        ) : null}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto scrollbar-thin">
        {shown ? (
          <>
            <ResultSummary result={shown} />
            {shown.message && shown.status !== 'passed' ? (
              <div className="px-3 pb-2">
                <Alert tone="danger">
                  <pre className="whitespace-pre-wrap font-mono text-[12px]">{shown.message}</pre>
                </Alert>
              </div>
            ) : null}
            {shown.mode === 'hidden' && shown.evaluator === 'browser' ? (
              <p className="px-3 pb-2 text-[11.5px] text-faint">
                Local evaluation: hidden tests were sent to your browser only when you submitted, so they are inspectable. Configure Judge0 for protected server-side evaluation.
              </p>
            ) : null}
            <ul>
              {shown.tests.map((t, i) => (
                <TestRow key={`${shown.mode}-${t.id}`} test={t} index={i} defaultOpen={!t.passed && i === shown.tests.findIndex((x) => !x.passed)} />
              ))}
            </ul>
          </>
        ) : tab === 'visible' ? (
          <ul aria-label="Visible test cases">
            {problem.visibleTests.map((t, i) => (
              <li key={t.id} className="border-b border-border px-3 py-2 last:border-b-0">
                <p className="text-[13px] font-medium text-text">
                  Test {i + 1} <span className="font-normal text-muted">— {t.description}</span>
                </p>
                <div className="mt-1 grid gap-1">
                  <Detail label="input" value={t.call ?? t.stdin ?? t.setupSql ?? '(base data)'} />
                  <Detail label="expected" value={t.expected} />
                </div>
              </li>
            ))}
            <li className="px-3 py-2 text-[12px] text-faint">
              Press <span className="font-mono">Ctrl/⌘ + Enter</span> to run these tests.
            </li>
          </ul>
        ) : (
          <p className="px-3 py-4 text-[13px] text-muted">
            {problem.hiddenTestCount} hidden tests run when you submit (<span className="font-mono">Ctrl/⌘ + Shift + Enter</span>). Their expected values stay hidden until then.
          </p>
        )}
      </div>
    </section>
  );
}
