import { normalizeTitle } from './quality';

const STOP = new Set(['a', 'an', 'the', 'of', 'for', 'to', 'and', 'in', 'with', 'on', 'by', 'from']);

function tokens(title: string): Set<string> {
  return new Set(
    normalizeTitle(title)
      .split(' ')
      .filter((t) => t && !STOP.has(t)),
  );
}

/** Jaccard similarity of title word sets (0..1). A warning signal, not a legal determination. */
export function titleSimilarity(a: string, b: string): number {
  const ta = tokens(a);
  const tb = tokens(b);
  if (ta.size === 0 || tb.size === 0) return 0;
  let inter = 0;
  ta.forEach((t) => {
    if (tb.has(t)) inter += 1;
  });
  return inter / (ta.size + tb.size - inter);
}

export const DUPLICATE_THRESHOLD = 0.75;

/** Keep the first of any group of near-identical titles; also drop titles similar to `existing`. */
export function dedupeByTitle<T extends { title: string }>(items: T[], existing: string[] = []): { kept: T[]; dropped: T[] } {
  const kept: T[] = [];
  const dropped: T[] = [];
  for (const item of items) {
    const clash = [...existing, ...kept.map((k) => k.title)].some((t) => titleSimilarity(t, item.title) >= DUPLICATE_THRESHOLD);
    (clash ? dropped : kept).push(item);
  }
  return { kept, dropped };
}
