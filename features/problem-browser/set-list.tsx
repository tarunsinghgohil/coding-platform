'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Badge, buttonClasses, difficultyTone, EmptyState, Select } from '@/components/ui/primitives';
import { getLanguage, LANGUAGES } from '@/lib/languages';
import { SOURCE_MODES } from '@/lib/schemas/problem';
import { usePractice } from '@/features/practice/store';
import { SOURCE_MODE_LABEL } from './labels';

export function SetList() {
  const sets = usePractice((s) => s.sets);
  const order = usePractice((s) => s.setOrder);
  const progress = usePractice((s) => s.progress);
  const [language, setLanguage] = useState('all');
  const [difficulty, setDifficulty] = useState('all');
  const [source, setSource] = useState('all');
  const [provider, setProvider] = useState('all');
  const [savedOnly, setSavedOnly] = useState(false);

  const all = useMemo(() => order.map((id) => sets[id]).filter((s): s is NonNullable<typeof s> => Boolean(s)), [order, sets]);
  const providers = Array.from(new Set(all.map((s) => s.provider?.id).filter((p): p is string => Boolean(p))));
  const filtered = all.filter(
    (s) =>
      (language === 'all' || s.language === language) &&
      (difficulty === 'all' || s.difficulty === difficulty) &&
      (source === 'all' || s.sourceModeUsed === source) &&
      (provider === 'all' || s.provider?.id === provider) &&
      (!savedOnly || s.saved),
  );

  if (all.length === 0) {
    return (
      <EmptyState
        title="No problem sets yet"
        description="Generate a set from the dashboard. Built-in problems work without an API key."
        action={
          <Link href="/practice/new" className={buttonClasses('primary')}>
            New practice set
          </Link>
        }
      />
    );
  }

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter problem sets">
        <Select aria-label="Language" value={language} onChange={(e) => setLanguage(e.target.value)} className="w-auto">
          <option value="all">All languages</option>
          {LANGUAGES.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name}
            </option>
          ))}
        </Select>
        <Select aria-label="Difficulty" value={difficulty} onChange={(e) => setDifficulty(e.target.value)} className="w-auto">
          <option value="all">All difficulties</option>
          <option value="easy">Easy</option>
          <option value="medium">Medium</option>
          <option value="hard">Hard</option>
        </Select>
        <Select aria-label="Source mode" value={source} onChange={(e) => setSource(e.target.value)} className="w-auto">
          <option value="all">All sources</option>
          {SOURCE_MODES.map((m) => (
            <option key={m} value={m}>
              {SOURCE_MODE_LABEL[m]}
            </option>
          ))}
        </Select>
        <Select aria-label="Provider" value={provider} onChange={(e) => setProvider(e.target.value)} className="w-auto">
          <option value="all">All providers</option>
          {providers.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </Select>
        <label className="inline-flex items-center gap-2 text-[13px] text-muted">
          <input type="checkbox" checked={savedOnly} onChange={(e) => setSavedOnly(e.target.checked)} className="accent-[var(--accent)]" />
          Saved only
        </label>
      </div>

      {filtered.length === 0 ? (
        <EmptyState title="No sets match these filters." />
      ) : (
        <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((set) => {
            const solved = set.problemIds.filter((id) => progress[id]?.status === 'solved').length;
            return (
              <li key={set.id}>
                <Link href={`/problem-sets/${set.id}`} className="flex h-full flex-col gap-2 rounded-xl border border-border bg-panel p-4 hover:border-border-strong hover:bg-panel-hover">
                  <span className="flex items-start justify-between gap-2">
                    <span className="text-[14px] font-semibold text-text">{set.name}</span>
                    {set.saved ? <Badge tone="accent">Saved</Badge> : null}
                  </span>
                  <span className="flex flex-wrap gap-1.5">
                    <Badge>{getLanguage(set.language)?.name ?? set.language}</Badge>
                    <Badge tone={difficultyTone(set.difficulty)}>{set.difficulty}</Badge>
                    <Badge>{SOURCE_MODE_LABEL[set.sourceModeUsed]}</Badge>
                    {set.provider ? <Badge>{set.provider.id}</Badge> : null}
                  </span>
                  <span className="mt-auto flex items-center justify-between text-[12px] text-muted">
                    <span>{new Date(set.createdAt).toLocaleDateString()}</span>
                    <span>
                      {solved}/{set.problemIds.length} solved
                    </span>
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
