'use client';

import { useState } from 'react';
import { Badge, Button, Card, CardHeader, Field, Select, Textarea } from '@/components/ui/primitives';
import { Switch } from '@/components/ui/controls';
import { ALL_SOURCE_DOMAINS, selectResearchDomains, SOURCE_DOMAIN_GROUPS, TIER1_DOMAINS } from '@/lib/ai/source-domains';
import { LANGUAGES } from '@/lib/languages';
import { useProviderSettings } from '@/features/providers/store';

const DOMAIN_RE = /^(?!-)[a-z0-9-]+(\.[a-z0-9-]+)+$/;
const MAX_CUSTOM = 50;
/** Per-provider domain-filter limits (OpenAI 100 allowed domains, xAI 5; Gemini uses the prompt). */
const PROVIDER_LIMITS = [
  { label: 'OpenAI', limit: 100 },
  { label: 'xAI', limit: 5 },
  { label: 'Gemini (prompt)', limit: 15 },
];

function parseDomains(text: string): { domains: string[]; invalid: string[] } {
  const items = text
    .split(/[\s,]+/)
    .map((d) => d.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, ''))
    .filter(Boolean);
  return {
    domains: Array.from(new Set(items.filter((d) => DOMAIN_RE.test(d)))).slice(0, MAX_CUSTOM),
    invalid: items.filter((d) => !DOMAIN_RE.test(d)),
  };
}

function Catalog() {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {SOURCE_DOMAIN_GROUPS.map((group) => (
        <div key={group.id} className="rounded-lg border border-border bg-bg p-3">
          <p className="mb-2 text-[12.5px] font-semibold text-text">{group.label}</p>
          <ul className="flex flex-wrap gap-1.5">
            {group.domains.map((d) => (
              <li key={d}>
                <Badge tone={TIER1_DOMAINS.includes(d) ? 'accent' : 'neutral'} title={TIER1_DOMAINS.includes(d) ? 'Tier 1 — searched first' : undefined}>
                  {TIER1_DOMAINS.includes(d) ? '★ ' : ''}
                  {d}
                </Badge>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

function Preview({ custom, excluded, useCurated }: { custom: string[]; excluded: string[]; useCurated: boolean }) {
  const [language, setLanguage] = useState('javascript');
  const domains = selectResearchDomains({ language, custom, useCurated, excluded });
  return (
    <div className="grid gap-2 rounded-lg border border-border bg-bg p-3">
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="source-preview-language" className="text-[12.5px] font-semibold text-text">
          Preview for
        </label>
        <Select id="source-preview-language" value={language} onChange={(e) => setLanguage(e.target.value)} className="h-8 w-auto">
          {LANGUAGES.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name}
            </option>
          ))}
        </Select>
        <span className="text-[12px] text-muted">{domains.length} domains, in search priority order</span>
      </div>
      {domains.length ? (
        <ol className="flex flex-wrap gap-1.5">
          {domains.map((d, i) => (
            <li key={d}>
              <Badge tone={TIER1_DOMAINS.includes(d) ? 'accent' : 'neutral'}>
                <span className="tabular-nums text-faint">{i + 1}.</span> {d}
              </Badge>
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-[12.5px] text-muted">No domain filter — the provider searches the open web (proprietary problem sites stay blocked).</p>
      )}
      <p className="text-[11.5px] text-faint">
        Sent per provider: {PROVIDER_LIMITS.map((p) => `${p.label} first ${Math.min(p.limit, domains.length)}`).join(' · ')}.
      </p>
    </div>
  );
}

export function ResearchSources() {
  const settings = useProviderSettings();
  const [web, setWeb] = useState(settings.webDomains.join('\n'));
  const [exclude, setExclude] = useState(settings.excludeDomains.join('\n'));
  const [message, setMessage] = useState<string | null>(null);
  const [showCatalog, setShowCatalog] = useState(false);

  const saveDomains = () => {
    const a = parseDomains(web);
    const b = parseDomains(exclude);
    settings.setDomains(a.domains, b.domains);
    setWeb(a.domains.join('\n'));
    setExclude(b.domains.join('\n'));
    const invalid = [...a.invalid, ...b.invalid];
    setMessage(invalid.length ? `Ignored invalid entries: ${invalid.join(', ')}` : 'Research sources saved.');
  };

  return (
    <Card>
      <CardHeader
        title="Research sources"
        description="Domains searched in Web Grounded and Hybrid modes. Only sources relevant to the chosen skill are used, official docs (★ tier 1) first."
      />
      <div className="grid gap-5 px-5 py-4">
        <Switch
          checked={settings.useCuratedSources}
          onChange={settings.setUseCuratedSources}
          label={`Use the curated documentation catalog (${ALL_SOURCE_DOMAINS.length} domains)`}
          description="Recommended. Turn off to search only your own domains below (or the open web if the list is empty)."
        />
        <div>
          <Button size="sm" variant="ghost" aria-expanded={showCatalog} onClick={() => setShowCatalog((s) => !s)}>
            {showCatalog ? 'Hide catalog' : 'Show catalog'}
          </Button>
          {showCatalog ? (
            <div className="mt-3">
              <Catalog />
            </div>
          ) : null}
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Additional preferred sources" htmlFor="web-domains" hint={`Searched before the catalog. One domain per line, up to ${MAX_CUSTOM}.`}>
            <Textarea id="web-domains" value={web} onChange={(e) => setWeb(e.target.value)} rows={5} spellCheck={false} placeholder="docs.example.com" />
          </Field>
          <Field label="Excluded domains" htmlFor="exclude-domains" hint="Proprietary problem sites (leetcode.com, hackerrank.com) are always excluded.">
            <Textarea id="exclude-domains" value={exclude} onChange={(e) => setExclude(e.target.value)} rows={5} spellCheck={false} />
          </Field>
        </div>
        <div className="flex items-center gap-3">
          <Button onClick={saveDomains}>Save sources</Button>
          {message ? (
            <span className="text-[12.5px] text-muted" role="status">
              {message}
            </span>
          ) : null}
        </div>
        <Preview custom={settings.webDomains} excluded={settings.excludeDomains} useCurated={settings.useCuratedSources} />
      </div>
    </Card>
  );
}
