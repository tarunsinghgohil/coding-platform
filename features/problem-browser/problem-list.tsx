'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Badge, difficultyTone, EmptyState, Select } from '@/components/ui/primitives';
import { cn } from '@/lib/client/cn';
import { formatTopic } from '@/lib/languages';
import type { PublicProblem } from '@/lib/schemas/problem';
import { emptyProgress, usePractice } from '@/features/practice/store';
import { PROBLEM_STATUSES, type ProblemStatus } from '@/features/practice/schema';
import { SOURCE_MODE_LABEL, STATUS_ICON, STATUS_LABEL, VERIFICATION_LABEL } from './labels';

const statusClass: Record<ProblemStatus, string> = {
  unseen: 'text-faint',
  attempted: 'text-muted',
  passed: 'text-warning',
  failed: 'text-danger',
  solved: 'text-success',
};

export function StatusMark({ status }: { status: ProblemStatus }) {
  return (
    <span className={cn('inline-flex w-5 justify-center text-[14px]', statusClass[status])} title={STATUS_LABEL[status]}>
      <span aria-hidden="true">{STATUS_ICON[status]}</span>
      <span className="sr-only">{STATUS_LABEL[status]}</span>
    </span>
  );
}

export function ProblemList({ problems, setId }: { problems: PublicProblem[]; setId?: string }) {
  const progress = usePractice((s) => s.progress);
  const [difficulty, setDifficulty] = useState('all');
  const [topic, setTopic] = useState('all');
  const [status, setStatus] = useState('all');
  const topics = useMemo(() => Array.from(new Set(problems.map((p) => p.topics[0] ?? 'general'))).sort(), [problems]);

  const filtered = problems.filter((p) => {
    const st = progress[p.id]?.status ?? 'unseen';
    return (
      (difficulty === 'all' || p.difficulty === difficulty) &&
      (topic === 'all' || p.topics[0] === topic) &&
      (status === 'all' || (status === 'bookmarked' ? progress[p.id]?.bookmarked : st === status))
    );
  });

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter problems">
        <Select aria-label="Filter by difficulty" value={difficulty} onChange={(e) => setDifficulty(e.target.value)} className="w-auto">
          <option value="all">All difficulties</option>
          <option value="easy">Easy</option>
          <option value="medium">Medium</option>
          <option value="hard">Hard</option>
        </Select>
        <Select aria-label="Filter by topic" value={topic} onChange={(e) => setTopic(e.target.value)} className="w-auto">
          <option value="all">All topics</option>
          {topics.map((t) => (
            <option key={t} value={t}>
              {formatTopic(t)}
            </option>
          ))}
        </Select>
        <Select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)} className="w-auto">
          <option value="all">Any status</option>
          {PROBLEM_STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABEL[s]}
            </option>
          ))}
          <option value="bookmarked">Bookmarked</option>
        </Select>
        <span className="ml-auto text-[12.5px] text-muted" aria-live="polite">
          {filtered.length} of {problems.length}
        </span>
      </div>

      {filtered.length === 0 ? (
        <EmptyState title="No questions found for this filter." description="Clear a filter or generate a new set." action={<Link href="/practice/new" className="text-[13px] font-medium text-accent-strong hover:underline">Generate with AI</Link>} />
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-panel">
          {filtered.map((p, index) => {
            const prog = progress[p.id] ?? emptyProgress();
            const href = `/practice/${encodeURIComponent(p.id)}${setId ? `?set=${encodeURIComponent(setId)}` : ''}`;
            return (
              <li key={p.id}>
                <Link href={href} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-1 px-4 py-3 hover:bg-panel-hover sm:grid-cols-[auto_minmax(0,1fr)_auto]">
                  <StatusMark status={prog.status} />
                  <span className="min-w-0">
                    <span className="flex items-center gap-2">
                      <span className="text-[12px] tabular-nums text-faint">{index + 1}.</span>
                      <span className="truncate text-[14px] font-medium text-text">{p.title}</span>
                      {prog.bookmarked ? (
                        <span className="text-warning" title="Bookmarked">
                          <span aria-hidden="true">★</span>
                          <span className="sr-only">Bookmarked</span>
                        </span>
                      ) : null}
                    </span>
                    <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[12px] text-muted">
                      {p.topics.slice(0, 3).map(formatTopic).join(' · ')}
                      <span aria-hidden="true">·</span>~{p.estimatedMinutes} min
                    </span>
                  </span>
                  <span className="col-start-2 flex flex-wrap items-center gap-1.5 sm:col-start-auto sm:justify-end">
                    <Badge tone={difficultyTone(p.difficulty)}>{p.difficulty[0]?.toUpperCase() + p.difficulty.slice(1)}</Badge>
                    <Badge title={VERIFICATION_LABEL[p.verification].help}>{SOURCE_MODE_LABEL[p.sourceMode]}</Badge>
                    {p.citations.length ? <Badge tone="accent">{p.citations.length} sources</Badge> : null}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
