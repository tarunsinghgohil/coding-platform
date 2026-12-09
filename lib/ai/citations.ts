import { CitationSchema, type Citation } from '@/lib/schemas/problem';

const MAX_SOURCES = 15;

function hostOf(url: string): string | undefined {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return undefined;
  }
}

export function domainMatches(domain: string, list: string[]): boolean {
  const d = domain.toLowerCase();
  return list.some((entry) => d === entry || d.endsWith(`.${entry}`));
}

/** Normalise, validate and de-duplicate provider-returned sources. */
export function collectCitations(
  raw: Array<{ url?: unknown; title?: unknown; domain?: unknown }>,
  blockedDomains: string[] = [],
): Citation[] {
  const seen = new Set<string>();
  const out: Citation[] = [];
  for (const item of raw) {
    if (typeof item.url !== 'string') continue;
    const host = hostOf(item.url);
    if (!host) continue;
    const declaredDomain = typeof item.domain === 'string' && item.domain.trim() ? item.domain.trim().toLowerCase() : undefined;
    const domain = declaredDomain ?? host;
    if (domainMatches(domain, blockedDomains) || domainMatches(host, blockedDomains)) continue;
    const key = item.url.split('#')[0] ?? item.url;
    if (seen.has(key)) continue;
    const title = typeof item.title === 'string' && item.title.trim() && !/^\d+$/.test(item.title.trim()) ? item.title.trim() : domain;
    const parsed = CitationSchema.safeParse({ url: item.url, title: title.slice(0, 300), domain });
    if (!parsed.success) continue;
    seen.add(key);
    out.push(parsed.data);
    if (out.length >= MAX_SOURCES) break;
  }
  return out;
}
