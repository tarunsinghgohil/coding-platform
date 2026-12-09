'use client';

import Link from 'next/link';
import { Badge, Card, CardHeader } from '@/components/ui/primitives';
import { getProviderInfo } from '@/lib/ai/catalog';
import { getLanguage } from '@/lib/languages';
import { usePractice } from '@/features/practice/store';
import { useKeyConfigured, useProviderSettings } from '@/features/providers/store';
import { serverKeyAvailable, useProviderStatus } from '@/features/providers/use-provider-status';
import { SOURCE_MODE_LABEL } from '@/features/problem-browser/labels';

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 py-1.5 text-[13px]">
      <span className="text-muted">{label}</span>
      <span className="min-w-0 truncate text-right text-text">{children}</span>
    </div>
  );
}

export function StatusPanel() {
  const { data: status } = useProviderStatus();
  const generationProvider = useProviderSettings((s) => s.generationProvider);
  const tutorProvider = useProviderSettings((s) => s.tutorProvider);
  const meta = useProviderSettings((s) => s.meta);
  const rememberKeys = useProviderSettings((s) => s.rememberKeysForTab);
  const id = generationProvider ?? 'openai';
  const configured = useKeyConfigured(id, serverKeyAvailable(status, id));

  return (
    <Card>
      <CardHeader title="AI provider" actions={<Link href="/settings/providers" className="text-[12.5px] text-accent-strong hover:underline">Settings</Link>} />
      <div className="px-5 py-3">
        {generationProvider ? (
          <>
            <Row label="Generation">{getProviderInfo(generationProvider).label}</Row>
            <Row label="Model">
              <span className="font-mono text-[12px]">{meta[generationProvider].model || '—'}</span>
            </Row>
            <Row label="Key status">
              {configured ? <Badge tone="success">✓ Configured</Badge> : <Badge tone="warning">Missing key</Badge>}
            </Row>
            <Row label="Hints & review">{tutorProvider ? getProviderInfo(tutorProvider).label : 'Same as generation'}</Row>
            <Row label="Key storage">{rememberKeys ? 'This tab (session)' : 'Memory only'}</Row>
          </>
        ) : (
          <div className="py-2 text-[13px] text-muted">
            <p className="font-medium text-text">No AI provider configured.</p>
            <p className="mt-1">Built-in practice works without a key.</p>
            <Link href="/settings/providers" className="mt-2 inline-block font-medium text-accent-strong hover:underline">
              Configure provider →
            </Link>
          </div>
        )}
        <div className="mt-2 border-t border-border pt-2">
          <Row label="Code runner">Browser sandbox{status?.execution.judge0 ? ' + Judge0' : ''}</Row>
          <Row label="Data">Local only (this browser)</Row>
        </div>
      </div>
    </Card>
  );
}

export function RecentPractice({ limit = 5 }: { limit?: number }) {
  const sets = usePractice((s) => s.sets);
  const order = usePractice((s) => s.setOrder);
  const progress = usePractice((s) => s.progress);
  const recent = order.slice(0, limit).map((id) => sets[id]).filter((s): s is NonNullable<typeof s> => Boolean(s));

  return (
    <Card>
      <CardHeader title="Recent practice" actions={<Link href="/problem-sets" className="text-[12.5px] text-accent-strong hover:underline">All sets</Link>} />
      <ul className="divide-y divide-border">
        {recent.length === 0 ? (
          <li className="px-5 py-4 text-[13px] text-muted">No practice yet — generate your first set.</li>
        ) : (
          recent.map((set) => {
            const solved = set.problemIds.filter((id) => progress[id]?.status === 'solved').length;
            return (
              <li key={set.id}>
                <Link href={`/problem-sets/${set.id}`} className="flex items-center justify-between gap-3 px-5 py-2.5 hover:bg-panel-hover">
                  <span className="min-w-0">
                    <span className="block truncate text-[13px] font-medium text-text">{set.name}</span>
                    <span className="text-[12px] text-faint">
                      {getLanguage(set.language)?.name ?? set.language} · {SOURCE_MODE_LABEL[set.sourceModeUsed]}
                    </span>
                  </span>
                  <span className="shrink-0 text-[12px] text-muted">
                    {solved}/{set.problemIds.length} solved
                  </span>
                </Link>
              </li>
            );
          })
        )}
      </ul>
    </Card>
  );
}
