'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Alert, Badge, Button, buttonClasses, Card, CardHeader, EmptyState, Input } from '@/components/ui/primitives';
import { getLanguage } from '@/lib/languages';
import type { PublicProblem } from '@/lib/schemas/problem';
import { usePractice } from '@/features/practice/store';
import { SourceList } from '@/features/problem-solver/source-citations';
import { SOURCE_MODE_LABEL } from './labels';
import { ProblemList } from './problem-list';

/**
 * Gemini's grounding terms require showing Google's Search Suggestions. The provider's
 * HTML is rendered in a fully sandboxed iframe (no scripts, opaque origin).
 */
function SearchSuggestions({ html }: { html: string }) {
  return (
    <iframe
      title="Google Search suggestions"
      sandbox="allow-popups allow-popups-to-escape-sandbox"
      srcDoc={html}
      className="h-16 w-full rounded-md border border-border bg-white"
      referrerPolicy="no-referrer"
    />
  );
}

export function SetDetail({ setId }: { setId: string }) {
  const router = useRouter();
  const set = usePractice((s) => s.sets[setId]);
  const problems = usePractice((s) => s.problems);
  const updateSet = usePractice((s) => s.updateSet);
  const removeSet = usePractice((s) => s.removeSet);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(set?.name ?? '');

  if (!set) {
    return (
      <EmptyState
        title="Problem set not found"
        description="It may have been deleted, or it was created in another browser."
        action={<Link href="/problem-sets" className="text-[13px] font-medium text-accent-strong hover:underline">Back to problem sets</Link>}
      />
    );
  }
  const list = set.problemIds.map((id) => problems[id]).filter((p): p is PublicProblem => Boolean(p));
  const firstOpen = list[0];

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          {editing ? (
            <form
              className="flex items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                updateSet(set.id, { name: name.trim().slice(0, 120) || set.name });
                setEditing(false);
              }}
            >
              <Input aria-label="Set name" value={name} onChange={(e) => setName(e.target.value)} autoFocus className="w-72" maxLength={120} />
              <Button type="submit" size="sm" variant="primary">
                Save
              </Button>
            </form>
          ) : (
            <h1 className="text-[22px] font-semibold tracking-tight text-text">{set.name}</h1>
          )}
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <Badge>{getLanguage(set.language)?.name ?? set.language}</Badge>
            <Badge>{SOURCE_MODE_LABEL[set.sourceModeUsed]}</Badge>
            {set.provider ? (
              <Badge>
                {set.provider.id} · <span className="font-mono">{set.provider.model}</span>
              </Badge>
            ) : null}
            <span className="text-[12px] text-faint">Created {new Date(set.createdAt).toLocaleString()}</span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {firstOpen ? (
            <Link href={`/practice/${encodeURIComponent(firstOpen.id)}?set=${encodeURIComponent(set.id)}`} className={buttonClasses('primary')}>
              Start
            </Link>
          ) : null}
          <Button onClick={() => updateSet(set.id, { saved: !set.saved })} aria-pressed={set.saved}>
            {set.saved ? '★ Saved' : '☆ Save set'}
          </Button>
          <Button variant="ghost" onClick={() => setEditing((e) => !e)}>
            Rename
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              if (window.confirm('Delete this problem set and its local progress cache?')) {
                removeSet(set.id);
                router.push('/problem-sets');
              }
            }}
          >
            Delete
          </Button>
        </div>
      </div>

      {set.warnings.length ? (
        <Alert tone="warning" title="Notes from generation">
          <ul className="list-disc pl-4">
            {set.warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </Alert>
      ) : null}

      <ProblemList problems={list} setId={set.id} />

      {set.research ? (
        <Card>
          <CardHeader title="Research sources" description="Pages the provider's web search actually returned. Problems are original; sources informed concepts only." />
          <div className="grid gap-3 px-5 py-4">
            {set.research.queries.length ? (
              <p className="text-[12.5px] text-muted">
                Searches: {set.research.queries.slice(0, 8).map((q) => `“${q}”`).join(', ')}
              </p>
            ) : null}
            <SourceList citations={set.research.sources} />
            {set.research.searchSuggestionsHtml ? <SearchSuggestions html={set.research.searchSuggestionsHtml} /> : null}
          </div>
        </Card>
      ) : null}
    </div>
  );
}
