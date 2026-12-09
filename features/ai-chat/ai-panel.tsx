'use client';

import { useMutation } from '@tanstack/react-query';
import Link from 'next/link';
import { useState } from 'react';
import { Alert, Badge, Button, EmptyState, Textarea } from '@/components/ui/primitives';
import { Tabs } from '@/components/ui/controls';
import { Markdown } from '@/components/ui/markdown';
import { getProviderInfo } from '@/lib/ai/catalog';
import { apiFetch, errorMessage } from '@/lib/client/api';
import {
  ExplainResponseSchema,
  HintResponseSchema,
  ReviewResponseSchema,
  type ProblemContext,
  type ReviewResult,
} from '@/lib/schemas/api';
import type { PublicProblem } from '@/lib/schemas/problem';
import { usePractice } from '@/features/practice/store';
import { providerRequest, useProviderSettings } from '@/features/providers/store';

type AiTab = 'hint' | 'explain' | 'review' | 'optimize' | 'ask';

function context(problem: PublicProblem): ProblemContext {
  return {
    id: problem.id,
    title: problem.title,
    language: problem.language,
    topics: problem.topics,
    difficulty: problem.difficulty,
    statement: problem.statement,
    starterCode: problem.starterCode,
    evaluationKind: problem.evaluation.kind,
  };
}

const SEVERITY = {
  error: { icon: '✗', label: 'Problem', className: 'text-danger' },
  warning: { icon: '!', label: 'Warning', className: 'text-warning' },
  info: { icon: 'i', label: 'Note', className: 'text-accent-strong' },
} as const;

function ReviewView({ review }: { review: ReviewResult }) {
  return (
    <div className="grid gap-3">
      <Markdown source={review.summary} />
      {review.strengths.length ? (
        <div>
          <p className="mb-1 text-[12.5px] font-semibold text-muted">Strengths</p>
          <ul className="list-disc space-y-1 pl-5 text-[13.5px]">
            {review.strengths.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {review.issues.length ? (
        <ul className="grid gap-2">
          {review.issues.map((issue, i) => {
            const meta = SEVERITY[issue.severity];
            return (
              <li key={i} className="rounded-lg border border-border bg-panel-elevated p-3 text-[13.5px]">
                <p className="flex items-center gap-2">
                  <span className={`font-bold ${meta.className}`} aria-hidden="true">
                    {meta.icon}
                  </span>
                  <span className={`text-[12px] font-semibold ${meta.className}`}>{meta.label}</span>
                  {issue.line ? <Badge>line {issue.line}</Badge> : null}
                </p>
                <div className="mt-1">
                  <Markdown source={issue.message} />
                </div>
                {issue.suggestion ? (
                  <div className="mt-1 text-muted">
                    <Markdown source={issue.suggestion} />
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : null}
      {review.complexity ? (
        <p className="text-[13px] text-muted">
          <span className="font-semibold text-text">Complexity:</span> {review.complexity}
        </p>
      ) : null}
    </div>
  );
}

export function AiPanel({ problem, getCode }: { problem: PublicProblem; getCode: () => string }) {
  const [tab, setTab] = useState<AiTab>('hint');
  const tutorId = useProviderSettings((s) => s.tutorProvider ?? s.generationProvider);
  const aiHints = usePractice((s) => s.aiHints[problem.id]) ?? [];
  const addAiHint = usePractice((s) => s.addAiHint);
  const lastVisible = usePractice((s) => s.lastResults[problem.id]?.visible);
  const [question, setQuestion] = useState('');
  const [chat, setChat] = useState<Array<{ q: string; a: string }>>([]);

  const provider = () => {
    const req = providerRequest(tutorId);
    if (!req) throw new Error('Configure an AI provider in Settings first.');
    return req;
  };

  const hint = useMutation({
    mutationFn: () =>
      apiFetch('/api/hint', HintResponseSchema, {
        body: { provider: provider(), problem: context(problem), code: getCode(), level: Math.min(3, aiHints.length + 1), previousHints: aiHints },
      }),
    onSuccess: (data) => addAiHint(problem.id, data.hint),
  });
  const explain = useMutation({
    mutationFn: (q?: string) =>
      apiFetch('/api/explain', ExplainResponseSchema, {
        body: { provider: provider(), problem: context(problem), code: getCode(), ...(q ? { question: q } : {}) },
      }),
  });
  const ask = useMutation({
    mutationFn: (q: string) =>
      apiFetch('/api/explain', ExplainResponseSchema, { body: { provider: provider(), problem: context(problem), code: getCode(), question: q } }),
    onSuccess: (data, q) => {
      setChat((c) => [...c, { q, a: data.explanation }]);
      setQuestion('');
    },
  });
  const review = useMutation({
    mutationFn: (focus: 'review' | 'optimize') =>
      apiFetch('/api/review', ReviewResponseSchema, {
        body: {
          provider: provider(),
          problem: context(problem),
          code: getCode(),
          focus,
          ...(lastVisible && lastVisible.tests.length
            ? {
                lastRun: {
                  passed: lastVisible.passed,
                  failed: lastVisible.failed,
                  failures: lastVisible.tests
                    .filter((t) => !t.passed)
                    .slice(0, 10)
                    .map((t) => ({
                      description: t.description.slice(0, 200),
                      message: t.message?.slice(0, 1_000),
                      expected: t.expected?.slice(0, 1_000),
                      actual: t.actual?.slice(0, 1_000),
                    })),
                },
              }
            : {}),
        },
      }),
  });
  const [reviewFocus, setReviewFocus] = useState<'review' | 'optimize'>('review');

  if (!tutorId) {
    return (
      <div className="p-5">
        <EmptyState
          title="No AI provider configured."
          description="Built-in hints in the Description tab work without a key. Add a provider to get AI hints, explanations and code review."
          action={
            <Link href="/settings/providers" className="text-[13px] font-medium text-accent-strong hover:underline">
              Configure provider
            </Link>
          }
        />
      </div>
    );
  }

  const tabs: Array<{ id: AiTab; label: string }> = [
    { id: 'hint', label: 'Hint' },
    { id: 'explain', label: 'Explain' },
    { id: 'review', label: 'Review' },
    { id: 'optimize', label: 'Optimize' },
    { id: 'ask', label: 'Ask AI' },
  ];

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-2">
        <Tabs label="AI tutor" tabs={tabs} value={tab} onChange={setTab} size="sm" />
        <span className="hidden shrink-0 text-[11.5px] text-faint sm:inline">{getProviderInfo(tutorId).label}</span>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-4 scrollbar-thin" aria-live="polite">
        {tab === 'hint' ? (
          <div className="grid gap-3">
            <p className="text-[13px] text-muted">Progressive hints — each one goes a little deeper and never gives the full solution.</p>
            {aiHints.map((h, i) => (
              <div key={i} className="rounded-lg border border-border bg-panel-elevated p-3">
                <p className="mb-1 text-[12px] font-semibold text-muted">AI hint {i + 1}</p>
                <Markdown source={h} />
              </div>
            ))}
            {hint.error ? <Alert tone="danger">{errorMessage(hint.error)}</Alert> : null}
            <div>
              <Button variant="primary" loading={hint.isPending} onClick={() => hint.mutate()} disabled={aiHints.length >= 5}>
                {aiHints.length === 0 ? 'Get a hint' : aiHints.length >= 5 ? 'Hint limit reached' : `Get hint level ${Math.min(3, aiHints.length + 1)}`}
              </Button>
            </div>
          </div>
        ) : null}

        {tab === 'explain' ? (
          <div className="grid gap-3">
            <p className="text-[13px] text-muted">Explains the concept and a good approach without writing your solution.</p>
            {explain.data ? (
              <>
                <Markdown source={explain.data.explanation} />
                {explain.data.keyConcepts.length ? (
                  <div className="flex flex-wrap gap-1.5">
                    {explain.data.keyConcepts.map((c) => (
                      <Badge key={c} tone="accent">
                        {c}
                      </Badge>
                    ))}
                  </div>
                ) : null}
              </>
            ) : null}
            {explain.error ? <Alert tone="danger">{errorMessage(explain.error)}</Alert> : null}
            <div>
              <Button variant="primary" loading={explain.isPending} onClick={() => explain.mutate(undefined)}>
                {explain.data ? 'Explain again' : 'Explain this problem'}
              </Button>
            </div>
          </div>
        ) : null}

        {tab === 'review' || tab === 'optimize' ? (
          <div className="grid gap-3">
            <p className="text-[13px] text-muted">
              {tab === 'review'
                ? 'Critiques your current code for correctness, edge cases and readability. It will not replace your code.'
                : 'Suggests time/space improvements for your current approach.'}
            </p>
            {review.data && reviewFocus === tab ? <ReviewView review={review.data} /> : null}
            {review.error && reviewFocus === tab ? <Alert tone="danger">{errorMessage(review.error)}</Alert> : null}
            <div>
              <Button
                variant="primary"
                loading={review.isPending && reviewFocus === tab}
                onClick={() => {
                  setReviewFocus(tab);
                  review.mutate(tab);
                }}
              >
                {tab === 'review' ? 'Review my code' : 'Suggest optimizations'}
              </Button>
            </div>
          </div>
        ) : null}

        {tab === 'ask' ? (
          <div className="grid gap-3">
            {chat.map((m, i) => (
              <div key={i} className="grid gap-2">
                <p className="justify-self-end rounded-lg bg-accent-soft px-3 py-2 text-[13.5px] text-text">{m.q}</p>
                <div className="rounded-lg border border-border bg-panel-elevated p-3">
                  <Markdown source={m.a} />
                </div>
              </div>
            ))}
            {ask.error ? <Alert tone="danger">{errorMessage(ask.error)}</Alert> : null}
            <form
              className="grid gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                const q = question.trim();
                if (q) ask.mutate(q);
              }}
            >
              <label htmlFor="ask-ai" className="text-[13px] font-medium">
                Ask about this problem or your code
              </label>
              <Textarea id="ask-ai" value={question} maxLength={1000} onChange={(e) => setQuestion(e.target.value)} placeholder="Why does my loop skip the last element?" />
              <div>
                <Button type="submit" variant="primary" loading={ask.isPending} disabled={!question.trim()}>
                  Ask
                </Button>
              </div>
            </form>
          </div>
        ) : null}
      </div>
    </div>
  );
}
