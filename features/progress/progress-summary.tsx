'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { Card, CardHeader } from '@/components/ui/primitives';
import { usePractice } from '@/features/practice/store';
import { overallStats } from './stats';

export function StatTile({ label, value, context }: { label: string; value: string; context?: string }) {
  return (
    <div className="rounded-lg border border-border bg-bg px-4 py-3">
      <dt className="text-[12px] font-medium text-muted">{label}</dt>
      <dd className="mt-1 text-[22px] font-semibold tabular-nums text-text">{value}</dd>
      {context ? <dd className="text-[12px] text-faint">{context}</dd> : null}
    </div>
  );
}

export const percent = (n: number) => `${Math.round(n * 100)}%`;

export function ProgressSummary() {
  const attempts = usePractice((s) => s.attempts);
  const progress = usePractice((s) => s.progress);
  const stats = useMemo(() => overallStats(attempts, progress), [attempts, progress]);
  return (
    <Card>
      <CardHeader title="Your progress" actions={<Link href="/progress" className="text-[12.5px] text-accent-strong hover:underline">Details</Link>} />
      <dl className="grid grid-cols-2 gap-3 px-5 py-4 sm:grid-cols-4">
        <StatTile label="Solved" value={String(stats.solved)} context={`${stats.started} started`} />
        <StatTile label="Runs & submits" value={String(stats.attempts)} />
        <StatTile label="Pass rate" value={stats.attempts ? percent(stats.passRate) : '—'} />
        <StatTile label="Streak" value={`${stats.currentStreak}d`} context={`best ${stats.longestStreak}d`} />
      </dl>
    </Card>
  );
}
