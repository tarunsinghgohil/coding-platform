'use client';

import Link from 'next/link';
import { Card, CardHeader, Field, Select } from '@/components/ui/primitives';
import { SegmentedControl, Stepper, Switch } from '@/components/ui/controls';
import { LANGUAGES } from '@/lib/languages';
import type { Difficulty, SourceMode } from '@/lib/schemas/problem';
import { usePreferences, type ThemePreference } from './store';

export function PreferencesForm() {
  const prefs = usePreferences();
  return (
    <div className="grid gap-6">
      <Card>
        <CardHeader title="Appearance & editor" />
        <div className="grid gap-5 px-5 py-4">
          <Field label="Theme">
            <SegmentedControl<ThemePreference>
              label="Theme"
              value={prefs.theme}
              onChange={(theme) => prefs.update({ theme })}
              options={[
                { value: 'dark', label: 'Dark' },
                { value: 'light', label: 'Light' },
                { value: 'system', label: 'System' },
              ]}
            />
          </Field>
          <Field label="Editor font size" htmlFor="font-size">
            <Stepper id="font-size" label="editor font size" value={prefs.editorFontSize} min={11} max={24} onChange={(editorFontSize) => prefs.update({ editorFontSize })} />
          </Field>
          <Switch checked={prefs.wordWrap} onChange={(wordWrap) => prefs.update({ wordWrap })} label="Word wrap" description="Wrap long lines in the editor." />
          <Switch checked={prefs.minimap} onChange={(minimap) => prefs.update({ minimap })} label="Minimap" description="Show the code overview on the right of the editor." />
        </div>
      </Card>

      <Card>
        <CardHeader title="Practice defaults" description="Pre-filled on the dashboard." />
        <div className="grid gap-5 px-5 py-4 md:grid-cols-2">
          <Field label="Language" htmlFor="default-language">
            <Select id="default-language" value={prefs.defaultLanguage} onChange={(e) => prefs.update({ defaultLanguage: e.target.value })}>
              {LANGUAGES.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Source" htmlFor="default-source">
            <Select id="default-source" value={prefs.defaultSourceMode} onChange={(e) => prefs.update({ defaultSourceMode: e.target.value as SourceMode })}>
              <option value="builtin">Built-in</option>
              <option value="ai-generated">AI Generated</option>
              <option value="web-grounded">Web Grounded</option>
              <option value="hybrid">Hybrid</option>
            </Select>
          </Field>
          <Field label="Difficulty">
            <SegmentedControl<Difficulty>
              label="Default difficulty"
              value={prefs.defaultDifficulty}
              onChange={(defaultDifficulty) => prefs.update({ defaultDifficulty })}
              options={[
                { value: 'easy', label: 'Easy' },
                { value: 'medium', label: 'Medium' },
                { value: 'hard', label: 'Hard' },
              ]}
            />
          </Field>
          <Field label="Questions per set" htmlFor="default-count">
            <Stepper id="default-count" label="default question count" value={prefs.defaultCount} min={1} max={20} onChange={(defaultCount) => prefs.update({ defaultCount })} />
          </Field>
        </div>
      </Card>

      <p className="text-[13px] text-muted">
        Export, import or delete your practice data on the{' '}
        <Link href="/progress" className="text-accent-strong hover:underline">
          Progress
        </Link>{' '}
        page.
      </p>
    </div>
  );
}
