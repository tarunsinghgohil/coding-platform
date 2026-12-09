import type { Citation } from '@/lib/schemas/problem';

/** Web sources returned by the provider's search tool. Links open in a new tab without referrer. */
export function SourceList({ citations }: { citations: Citation[] }) {
  if (citations.length === 0) return null;
  return (
    <ol className="grid gap-1.5">
      {citations.map((c, i) => (
        <li key={`${c.url}-${i}`} className="flex gap-2 text-[13px]">
          <span className="w-5 shrink-0 text-right tabular-nums text-faint">{i + 1}.</span>
          <span className="min-w-0">
            <a href={c.url} target="_blank" rel="noopener noreferrer nofollow" referrerPolicy="no-referrer" className="text-accent-strong hover:underline">
              {c.title}
            </a>
            <span className="ml-1.5 text-[12px] text-faint">{c.domain ?? new URL(c.url).hostname}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

export function SourceCitations({ citations }: { citations: Citation[] }) {
  if (citations.length === 0) return null;
  return (
    <section aria-labelledby="sources-heading" className="mt-6">
      <h3 id="sources-heading" className="mb-2 text-[13px] font-semibold uppercase tracking-wide text-muted">
        Sources
      </h3>
      <SourceList citations={citations} />
      <p className="mt-2 text-[11.5px] text-faint">Sources informed the concepts; the problem itself is original.</p>
    </section>
  );
}
