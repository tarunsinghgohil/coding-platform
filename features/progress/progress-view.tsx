'use client';

import { useMemo, useRef, useState } from 'react';
import { Alert, Button, Card, CardHeader, EmptyState } from '@/components/ui/primitives';
import { formatTopic, getLanguage } from '@/lib/languages';
import { usePractice } from '@/features/practice/store';
import { PracticeExportSchema } from '@/features/practice/schema';
import { overallStats, topicStats } from './stats';
import { percent, StatTile } from './progress-summary';

const MAX_IMPORT_BYTES = 20 * 1024 * 1024;

function formatDate(iso: string): string {
  return iso ? new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '—';
}

function ImportExport() {
  const exportData = usePractice((s) => s.exportData);
  const importData = usePractice((s) => s.importData);
  const clearAll = usePractice((s) => s.clearAll);
  const fileRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null);
  const [mode, setMode] = useState<'merge' | 'replace'>('merge');

  const download = () => {
    const blob = new Blob([JSON.stringify(exportData(), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `codeforge-practice-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    setMessage(null);
    if (file.size > MAX_IMPORT_BYTES) {
      setMessage({ tone: 'danger', text: 'That file is too large to import (20 MB max).' });
      return;
    }
    try {
      const parsed = PracticeExportSchema.safeParse(JSON.parse(await file.text()));
      if (!parsed.success) {
        setMessage({ tone: 'danger', text: 'This file is not a valid CodeForge export.' });
        return;
      }
      importData(parsed.data, mode);
      setMessage({ tone: 'success', text: `Imported ${parsed.data.sets.length} sets and ${parsed.data.attempts.length} attempts.` });
    } catch {
      setMessage({ tone: 'danger', text: 'Could not read the file. Is it valid JSON?' });
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <Card>
      <CardHeader title="Your data" description="Everything is stored in this browser (IndexedDB). API keys are never included in exports." />
      <div className="grid gap-4 px-5 py-4">
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={download}>Export JSON</Button>
          <label className="inline-flex items-center gap-2 text-[13px] text-muted">
            <span className="sr-only">Import mode</span>
            <select value={mode} onChange={(e) => setMode(e.target.value as 'merge' | 'replace')} className="h-9 rounded-md border border-border bg-bg px-2 text-[13px] text-text">
              <option value="merge">Merge on import</option>
              <option value="replace">Replace on import</option>
            </select>
          </label>
          <Button onClick={() => fileRef.current?.click()}>Import JSON…</Button>
          <input ref={fileRef} type="file" accept="application/json,.json" className="sr-only" aria-label="Import practice data" onChange={(e) => void onFile(e.target.files?.[0])} />
          <Button
            variant="danger"
            className="ml-auto"
            onClick={() => {
              if (window.confirm('Delete all problem sets, code and progress from this browser? This cannot be undone.')) {
                clearAll();
                setMessage({ tone: 'success', text: 'All local practice data was deleted.' });
              }
            }}
          >
            Delete all data
          </Button>
        </div>
        {message ? <Alert tone={message.tone}>{message.text}</Alert> : null}
      </div>
    </Card>
  );
}

export function ProgressView() {
  const attempts = usePractice((s) => s.attempts);
  const progress = usePractice((s) => s.progress);
  const overall = useMemo(() => overallStats(attempts, progress), [attempts, progress]);
  const topics = useMemo(() => topicStats(attempts, progress), [attempts, progress]);
  const bookmarks = Object.values(progress).filter((p) => p.bookmarked).length;

  return (
    <div className="grid gap-6">
      <dl className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-6">
        <StatTile label="Solved" value={String(overall.solved)} context={`${overall.started} started`} />
        <StatTile label="Runs & submits" value={String(overall.attempts)} />
        <StatTile label="Pass rate" value={overall.attempts ? percent(overall.passRate) : '—'} />
        <StatTile label="Current streak" value={`${overall.currentStreak}d`} />
        <StatTile label="Longest streak" value={`${overall.longestStreak}d`} context={`${overall.activeDays} active days`} />
        <StatTile label="Bookmarked" value={String(bookmarks)} />
      </dl>

      <Card>
        <CardHeader title="Topic mastery" description="Pass rate counts every run and submission; median attempts counts runs + submits until the first full solve." />
        {topics.length === 0 ? (
          <div className="p-5">
            <EmptyState title="No attempts yet" description="Run or submit a solution and your topic stats will appear here." />
          </div>
        ) : (
          <div className="overflow-x-auto scrollbar-thin">
            <table className="w-full min-w-[640px] text-left text-[13px]">
              <caption className="sr-only">Practice statistics by topic</caption>
              <thead className="border-b border-border text-[12px] text-muted">
                <tr>
                  <th scope="col" className="px-5 py-2 font-medium">Topic</th>
                  <th scope="col" className="px-3 py-2 font-medium">Language</th>
                  <th scope="col" className="px-3 py-2 text-right font-medium">Attempts</th>
                  <th scope="col" className="px-3 py-2 text-right font-medium">Pass rate</th>
                  <th scope="col" className="px-3 py-2 text-right font-medium">Solved</th>
                  <th scope="col" className="px-3 py-2 text-right font-medium">Median attempts to pass</th>
                  <th scope="col" className="px-5 py-2 text-right font-medium">Last practiced</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {topics.map((t) => (
                  <tr key={t.key}>
                    <th scope="row" className="px-5 py-2.5 font-medium text-text">{formatTopic(t.topic)}</th>
                    <td className="px-3 py-2.5 text-muted">{getLanguage(t.language)?.name ?? t.language}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{t.attempts}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{percent(t.passRate)}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{t.solved}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{t.medianAttemptsToPass ?? '—'}</td>
                    <td className="px-5 py-2.5 text-right text-muted">{formatDate(t.lastPracticed)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <ImportExport />
    </div>
  );
}
