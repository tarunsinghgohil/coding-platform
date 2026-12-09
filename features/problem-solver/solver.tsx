'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { Button, buttonClasses, EmptyState, Kbd, Spinner } from '@/components/ui/primitives';
import { Tabs } from '@/components/ui/controls';
import { cn } from '@/lib/client/cn';
import type { CodeEditorHandle } from '@/features/editor/code-editor';
import { AiPanel } from '@/features/ai-chat/ai-panel';
import { PreviewFrame } from '@/features/execution/preview-frame';
import { TestPanel } from '@/features/execution/test-panel';
import { useRunner } from '@/features/execution/use-runner';
import { usePractice } from '@/features/practice/store';
import { ProblemStatement } from './problem-statement';
import { RegenerateDialog } from './regenerate-dialog';
import { SolutionPanel } from './solution-panel';

const CodeEditor = dynamic(() => import('@/features/editor/code-editor').then((m) => m.CodeEditor), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center gap-2 text-[13px] text-muted">
      <Spinner /> Loading editor…
    </div>
  ),
});

type LeftTab = 'description' | 'ai' | 'solution';
type MobileTab = 'problem' | 'code' | 'tests' | 'ai';
type BottomTab = 'tests' | 'preview';

const SAVE_DEBOUNCE_MS = 400;

function useDebouncedSave(problemId: string) {
  const setCode = usePractice((s) => s.setCode);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const latest = useRef<string | null>(null);
  const flush = useCallback(() => {
    clearTimeout(timer.current);
    if (latest.current !== null) setCode(problemId, latest.current);
    latest.current = null;
  }, [problemId, setCode]);
  const schedule = useCallback(
    (code: string) => {
      latest.current = code;
      clearTimeout(timer.current);
      timer.current = setTimeout(flush, SAVE_DEBOUNCE_MS);
    },
    [flush],
  );
  useEffect(() => flush, [flush]);
  return schedule;
}

export function Solver({ problemId, setId }: { problemId: string; setId?: string }) {
  const problem = usePractice((s) => s.problems[problemId]);
  const savedCode = usePractice((s) => s.code[problemId]);
  const lastResults = usePractice((s) => s.lastResults[problemId]);
  const progress = usePractice((s) => s.progress[problemId]);
  const set = usePractice((s) => (setId ? s.sets[setId] : undefined));
  const markOpened = usePractice((s) => s.markOpened);
  const toggleBookmark = usePractice((s) => s.toggleBookmark);
  const resetCode = usePractice((s) => s.resetCode);

  const initialCode = useMemo(() => savedCode ?? problem?.starterCode ?? '', [problem?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const codeRef = useRef(initialCode);
  const [previewCode, setPreviewCode] = useState(initialCode);
  const editorRef = useRef<CodeEditorHandle>(null);
  const saveCode = useDebouncedSave(problemId);
  const { run, submit, running, status, announcement } = useRunner(problem);

  const [leftTab, setLeftTab] = useState<LeftTab>('description');
  const [mobileTab, setMobileTab] = useState<MobileTab>('problem');
  const [bottomTab, setBottomTab] = useState<BottomTab>('tests');
  const [leftWidth, setLeftWidth] = useState(42);
  const [regenOpen, setRegenOpen] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const hasPreview = problem?.evaluation.kind === 'dom' || problem?.evaluation.kind === 'react';

  useEffect(() => {
    if (problem) markOpened(problem.id);
  }, [problem, markOpened]);

  const onChange = useCallback(
    (code: string) => {
      codeRef.current = code;
      saveCode(code);
      if (hasPreview) setPreviewCode(code);
    },
    [saveCode, hasPreview],
  );

  const doRun = useCallback(() => {
    setBottomTab('tests');
    setMobileTab('tests');
    void run(codeRef.current);
  }, [run]);
  const doSubmit = useCallback(() => {
    setBottomTab('tests');
    setMobileTab('tests');
    void submit(codeRef.current);
  }, [submit]);
  const doReset = useCallback(() => {
    if (!problem) return;
    if (!window.confirm('Replace your code with the starter code?')) return;
    editorRef.current?.setValue(problem.starterCode);
    codeRef.current = problem.starterCode;
    resetCode(problem.id);
  }, [problem, resetCode]);

  // Shortcuts when focus is outside the editor (Monaco handles its own).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.key !== 'Enter') return;
      if ((e.target as HTMLElement | null)?.closest('.monaco-editor')) return;
      e.preventDefault();
      if (e.shiftKey) doSubmit();
      else doRun();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [doRun, doSubmit]);

  const onDividerPointer = (e: ReactPointerEvent<HTMLDivElement>) => {
    const el = container.current;
    if (!el) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = el.getBoundingClientRect();
    const move = (ev: PointerEvent) => setLeftWidth(Math.min(70, Math.max(25, ((ev.clientX - rect.left) / rect.width) * 100)));
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };
  const onDividerKey = (e: ReactKeyboardEvent) => {
    if (e.key === 'ArrowLeft') setLeftWidth((w) => Math.max(25, w - 2));
    if (e.key === 'ArrowRight') setLeftWidth((w) => Math.min(70, w + 2));
  };

  const neighbours = useMemo(() => {
    if (!set) return { prev: undefined, next: undefined, index: -1 };
    const index = set.problemIds.indexOf(problemId);
    return { prev: set.problemIds[index - 1], next: set.problemIds[index + 1], index };
  }, [set, problemId]);

  if (!problem) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <EmptyState
          title="Problem not found"
          description="Problems are stored in the browser where they were generated. It may have been deleted with its set."
          action={
            <Link href="/problem-sets" className="text-[13px] font-medium text-accent-strong hover:underline">
              Browse problem sets
            </Link>
          }
        />
      </div>
    );
  }

  const href = (id: string) => `/practice/${encodeURIComponent(id)}${setId ? `?set=${encodeURIComponent(setId)}` : ''}`;
  const openLeft = (tab: LeftTab) => {
    setLeftTab(tab);
    setMobileTab(tab === 'ai' ? 'ai' : 'problem');
  };

  const leftTabs = [
    { id: 'description' as const, label: 'Description' },
    { id: 'ai' as const, label: 'AI tutor' },
    { id: 'solution' as const, label: 'Solution' },
  ];
  const mobileTabs = [
    { id: 'problem' as const, label: 'Problem' },
    { id: 'code' as const, label: 'Code' },
    { id: 'tests' as const, label: 'Tests' },
    { id: 'ai' as const, label: 'AI' },
  ];
  const showLeft = mobileTab === 'problem' || mobileTab === 'ai';

  return (
    <div className="flex h-[calc(100dvh-3rem)] min-h-[520px] flex-col">
      <p className="sr-only" role="status" aria-live="assertive">
        {announcement}
      </p>

      <div className="border-b border-border px-2 py-1.5 lg:hidden">
        <Tabs
          label="Solver sections"
          tabs={mobileTabs}
          value={mobileTab}
          onChange={(t) => {
            setMobileTab(t);
            if (t === 'ai') setLeftTab('ai');
            if (t === 'problem' && leftTab === 'ai') setLeftTab('description');
          }}
        />
      </div>

      <div ref={container} className="flex min-h-0 flex-1">
        <section
          aria-label="Problem"
          className={cn('min-h-0 flex-col border-border lg:flex lg:border-r', showLeft ? 'flex w-full' : 'hidden', 'lg:w-[var(--left)]')}
          style={{ ['--left' as string]: `${leftWidth}%` }}
        >
          <div className="flex items-center gap-2 border-b border-border px-3 py-1.5">
            <Tabs label="Problem panel" tabs={leftTabs} value={leftTab} onChange={(t) => openLeft(t)} size="sm" />
          </div>
          <div className={cn('min-h-0 flex-1 overflow-y-auto scrollbar-thin', leftTab === 'ai' && 'overflow-hidden')}>
            {leftTab === 'description' ? <ProblemStatement problem={problem} /> : null}
            {leftTab === 'ai' ? <AiPanel problem={problem} getCode={() => codeRef.current} /> : null}
            {leftTab === 'solution' ? <SolutionPanel problem={problem} /> : null}
          </div>
        </section>

        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize problem panel"
          aria-valuenow={Math.round(leftWidth)}
          aria-valuemin={25}
          aria-valuemax={70}
          tabIndex={0}
          onPointerDown={onDividerPointer}
          onKeyDown={onDividerKey}
          className="hidden w-1.5 shrink-0 cursor-col-resize bg-border/40 hover:bg-accent/50 focus-visible:bg-accent lg:block"
        />

        <section aria-label="Code and tests" className={cn('min-h-0 min-w-0 flex-1 flex-col lg:flex', showLeft ? 'hidden' : 'flex')}>
          <div className={cn('min-h-0 flex-col lg:flex lg:flex-[3]', mobileTab === 'code' ? 'flex flex-1' : 'hidden')}>
            <CodeEditor
              ref={editorRef}
              problemId={problem.id}
              language={problem.language}
              defaultValue={initialCode}
              onChange={onChange}
              onRun={doRun}
              onSubmit={doSubmit}
              onReset={doReset}
            />
          </div>
          <div className={cn('min-h-0 flex-col border-t border-border lg:flex lg:flex-[2]', mobileTab === 'tests' ? 'flex flex-1' : 'hidden')}>
            {hasPreview ? (
              <div className="flex items-center gap-1 border-b border-border px-2 py-1">
                <Tabs
                  label="Output"
                  size="sm"
                  tabs={[
                    { id: 'tests' as const, label: 'Tests' },
                    { id: 'preview' as const, label: 'Preview' },
                  ]}
                  value={bottomTab}
                  onChange={setBottomTab}
                />
              </div>
            ) : null}
            <div className="min-h-0 flex-1">
              {bottomTab === 'preview' && hasPreview ? (
                <PreviewFrame problem={problem} code={previewCode} />
              ) : (
                <TestPanel problem={problem} visible={lastResults?.visible} hidden={lastResults?.hidden} running={running} runStatus={status} />
              )}
            </div>
          </div>
        </section>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2 border-t border-border bg-panel px-3 py-2" role="toolbar" aria-label="Problem actions">
        {neighbours.prev ? (
          <Link href={href(neighbours.prev)} className={buttonClasses('ghost', 'sm')} aria-label="Previous problem">
            ← Prev
          </Link>
        ) : null}
        <Button variant="secondary" size="sm" onClick={doRun} loading={running === 'visible'} disabled={running !== null} title="Run visible tests (Ctrl/⌘+Enter)">
          ▶ Run
        </Button>
        <Button variant="success" size="sm" onClick={doSubmit} loading={running === 'hidden'} disabled={running !== null} title="Submit against hidden tests (Ctrl/⌘+Shift+Enter)">
          Submit
        </Button>
        <span className="mx-1 hidden h-5 w-px bg-border sm:block" aria-hidden="true" />
        <Button variant="ghost" size="sm" onClick={() => openLeft('ai')}>
          Hint
        </Button>
        <Button variant="ghost" size="sm" onClick={() => openLeft('ai')}>
          Review
        </Button>
        <Button variant="ghost" size="sm" onClick={() => openLeft('solution')}>
          Solution
        </Button>
        <Button variant="ghost" size="sm" onClick={() => setRegenOpen(true)}>
          Regenerate
        </Button>
        <Button variant="ghost" size="sm" aria-pressed={Boolean(progress?.bookmarked)} onClick={() => toggleBookmark(problem.id)}>
          {progress?.bookmarked ? '★ Bookmarked' : '☆ Bookmark'}
        </Button>
        <span className="ml-auto hidden items-center gap-1 text-[11.5px] text-faint xl:flex">
          <Kbd>Ctrl/⌘</Kbd>+<Kbd>Enter</Kbd> run · <Kbd>Shift</Kbd> to submit
        </span>
        {set ? (
          <span className="text-[12px] text-muted">
            {neighbours.index + 1}/{set.problemIds.length}
          </span>
        ) : null}
        {neighbours.next ? (
          <Link
            href={href(neighbours.next)}
            className={buttonClasses(progress?.status === 'solved' ? 'primary' : 'ghost', 'sm')}
            aria-label="Next problem"
          >
            Next →
          </Link>
        ) : setId ? (
          <Link href={`/problem-sets/${encodeURIComponent(setId)}`} className={buttonClasses('ghost', 'sm')}>
            Back to set
          </Link>
        ) : null}
      </div>

      <RegenerateDialog problem={problem} setId={setId} open={regenOpen} onClose={() => setRegenOpen(false)} />
    </div>
  );
}
