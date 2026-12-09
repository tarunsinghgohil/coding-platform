import { describe, expect, it } from 'vitest';
import { GenerateRequestSchema } from '@/lib/schemas/api';
import { ALL_SOURCE_DOMAINS, selectResearchDomains, SOURCE_DOMAIN_GROUPS, TIER1_DOMAINS } from '@/lib/ai/source-domains';
import { LANGUAGES } from '@/lib/languages';
import { researchPrompt } from '@/lib/ai/prompts';

const base = { custom: [], useCurated: true, excluded: [] as string[] };

describe('curated research domains', () => {
  it('contains only valid, unique bare domains and tier-1 entries from the catalog', () => {
    const all = SOURCE_DOMAIN_GROUPS.flatMap((g) => g.domains);
    expect(new Set(all).size).toBe(all.length);
    for (const d of all) expect(d).toMatch(/^(?!-)[a-z0-9-]+(\.[a-z0-9-]+)+$/);
    for (const d of TIER1_DOMAINS) expect(ALL_SOURCE_DOMAINS).toContain(d);
    expect(ALL_SOURCE_DOMAINS.some((d) => /leetcode|hackerrank/.test(d))).toBe(false);
  });

  it('every selection passes the API schema for each skill', () => {
    for (const lang of LANGUAGES) {
      const domains = selectResearchDomains({ ...base, language: lang.id });
      expect(domains.length, lang.id).toBeGreaterThan(0);
      const parsed = GenerateRequestSchema.safeParse({
        language: lang.id,
        difficulty: 'easy',
        sourceMode: 'web-grounded',
        preferences: { webDomains: domains.slice(0, 50) },
      });
      expect(parsed.success, lang.id).toBe(true);
    }
  });

  it('picks sources relevant to the skill, tier-1 first', () => {
    const react = selectResearchDomains({ ...base, language: 'react' });
    expect(react.slice(0, 5)).toEqual(expect.arrayContaining(['react.dev', 'nextjs.org']));
    expect(react).not.toContain('docs.djangoproject.com');

    const sql = selectResearchDomains({ ...base, language: 'sql' });
    expect(sql.slice(0, 2)).toEqual(['postgresql.org', 'sqlite.org']);
    expect(sql).not.toContain('react.dev');

    const python = selectResearchDomains({ ...base, language: 'python' });
    expect(python[0]).toBe('docs.python.org');
  });

  it('adds groups from topic keywords', () => {
    expect(selectResearchDomains({ ...base, language: 'python', topic: 'security' })).toContain('owasp.org');
    expect(selectResearchDomains({ ...base, language: 'javascript', topic: 'testing' })).toContain('vitest.dev');
  });

  it('puts custom domains first, de-duplicates and honours exclusions', () => {
    const out = selectResearchDomains({ language: 'javascript', custom: ['docs.example.com', 'web.dev'], useCurated: true, excluded: ['w3.org', 'javascript.info'] });
    expect(out.slice(0, 2)).toEqual(['docs.example.com', 'web.dev']);
    expect(out.filter((d) => d === 'web.dev')).toHaveLength(1);
    expect(out).not.toContain('w3.org');
    expect(out).not.toContain('javascript.info');
  });

  it('uses only custom domains when the catalog is disabled', () => {
    expect(selectResearchDomains({ language: 'javascript', custom: [], useCurated: false, excluded: [] })).toEqual([]);
    expect(selectResearchDomains({ language: 'javascript', custom: ['a.dev'], useCurated: false, excluded: [] })).toEqual(['a.dev']);
  });

  it('falls back to tier-1 sources for skills without a mapping', () => {
    expect(selectResearchDomains({ ...base, language: 'elixir' }).slice(0, TIER1_DOMAINS.length)).toEqual([...TIER1_DOMAINS]);
  });

  it('names at most 15 preferred domains in the research prompt', () => {
    const lang = LANGUAGES.find((l) => l.id === 'react')!;
    const prompt = researchPrompt(lang, 'hooks', 'easy', selectResearchDomains({ ...base, language: 'react' }));
    const line = prompt.split('\n').find((l) => l.startsWith('Prefer these sources'))!;
    expect(line.slice(line.indexOf(':') + 1).split(',').length).toBe(15);
    expect(line).toContain('react.dev');
  });
});
