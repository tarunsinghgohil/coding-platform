'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { Alert, Button, Card, CardHeader, Field, Input, Select } from '@/components/ui/primitives';
import { SegmentedControl, Stepper } from '@/components/ui/controls';
import { getProviderInfo } from '@/lib/ai/catalog';
import { errorMessage, ApiError } from '@/lib/client/api';
import { formatTopic, getLanguage, LANGUAGES } from '@/lib/languages';
import { DifficultySchema, SourceModeSchema } from '@/lib/schemas/problem';
import { usePreferences } from '@/features/settings/store';
import { useKeyConfigured, useProviderSettings } from '@/features/providers/store';
import { serverKeyAvailable, useProviderStatus } from '@/features/providers/use-provider-status';
import { useGenerateProblems } from './use-generate';

const FormSchema = z.object({
  language: z.string().min(1),
  topic: z
    .string()
    .trim()
    .max(60)
    .regex(/^[a-zA-Z0-9 +#.-]*$/, 'Letters, numbers, spaces and - only'),
  difficulty: DifficultySchema,
  count: z.number().int().min(1).max(20),
  sourceMode: SourceModeSchema,
});
type FormValues = z.infer<typeof FormSchema>;

const SOURCE_LABELS: Record<FormValues['sourceMode'], { label: string; help: string }> = {
  builtin: { label: 'Built-in', help: 'Curated offline problems. No API key needed.' },
  'ai-generated': { label: 'AI Generated', help: 'Original problems from the model’s own knowledge.' },
  'web-grounded': { label: 'Web Grounded', help: 'Researches current docs on the web first, with citations.' },
  hybrid: { label: 'Hybrid', help: 'Web research for current APIs plus the model’s problem templates.' },
};

const STAGES_WEB = ['Researching concepts…', 'Drafting problems…', 'Generating tests…', 'Validating problems…'];
const STAGES_AI = ['Drafting problems…', 'Generating tests…', 'Validating problems…'];

function useStage(active: boolean, web: boolean): string {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (!active) return;
    const stages = web ? STAGES_WEB : STAGES_AI;
    // Stage labels only — exact model progress is unknown, so no percentages.
    const timers = stages.slice(1).map((_, i) => setTimeout(() => setIndex(i + 1), (i + 1) * (web ? 18_000 : 22_000)));
    return () => {
      timers.forEach(clearTimeout);
      setIndex(0);
    };
  }, [active, web]);
  return (web ? STAGES_WEB : STAGES_AI)[index] ?? '';
}

export function GeneratorForm({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const prefs = usePreferences();
  const generationProvider = useProviderSettings((s) => s.generationProvider);
  const fallbackToBuiltin = useProviderSettings((s) => s.fallbackToBuiltin);
  const { data: status } = useProviderStatus();
  const keyConfigured = useKeyConfigured(generationProvider ?? 'openai', serverKeyAvailable(status, generationProvider ?? 'openai'));
  const providerReady = Boolean(generationProvider) && keyConfigured;
  const generate = useGenerateProblems();

  const form = useForm<FormValues>({
    resolver: zodResolver(FormSchema),
    defaultValues: {
      language: prefs.defaultLanguage,
      topic: '',
      difficulty: prefs.defaultDifficulty,
      count: prefs.defaultCount,
      sourceMode: prefs.defaultSourceMode,
    },
  });
  const [language, sourceMode, count] = useWatch({ control: form.control, name: ['language', 'sourceMode', 'count'] });
  const langDef = getLanguage(language);
  const usesAi = sourceMode !== 'builtin';
  const blocked = usesAi && !providerReady && !fallbackToBuiltin;
  const stage = useStage(generate.isPending && usesAi, sourceMode === 'web-grounded' || sourceMode === 'hybrid');
  const topics = useMemo(() => langDef?.suggestedTopics ?? [], [langDef]);

  const onSubmit = form.handleSubmit((values) => {
    const topic = values.topic.trim().toLowerCase().replace(/\s+/g, '-');
    const sourceMode = values.sourceMode !== 'builtin' && !providerReady ? 'builtin' : values.sourceMode;
    generate.mutate(
      { ...values, topic: topic || undefined, sourceMode },
      { onSuccess: ({ setId }) => router.push(`/problem-sets/${setId}`) },
    );
  });

  const err = generate.error;
  const aborted = err instanceof DOMException && err.name === 'AbortError';

  return (
    <Card>
      <CardHeader
        title={`Practice ${langDef?.name ?? 'coding'}`}
        description={topics.slice(0, 4).map(formatTopic).join(' • ')}
      />
      <form onSubmit={onSubmit} className="grid gap-4 px-5 py-5" noValidate aria-describedby="generator-status">
        <div className={compact ? 'grid gap-4' : 'grid gap-4 sm:grid-cols-2'}>
          <Field label="Language" htmlFor="gen-language">
            <Select id="gen-language" {...form.register('language')}>
              {LANGUAGES.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                  {l.runner === 'remote' && !status?.execution.judge0 ? ' (run needs Judge0)' : ''}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Topic" htmlFor="gen-topic" hint="Optional — leave empty for a mix" error={form.formState.errors.topic?.message}>
            <Input id="gen-topic" list="gen-topic-options" placeholder="e.g. closures" autoComplete="off" {...form.register('topic')} />
            <datalist id="gen-topic-options">
              {topics.map((t) => (
                <option key={t} value={t}>
                  {formatTopic(t)}
                </option>
              ))}
            </datalist>
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
          <Field label="Difficulty">
            <Controller
              control={form.control}
              name="difficulty"
              render={({ field }) => (
                <SegmentedControl
                  label="Difficulty"
                  value={field.value}
                  onChange={field.onChange}
                  options={[
                    { value: 'easy', label: 'Easy' },
                    { value: 'medium', label: 'Medium' },
                    { value: 'hard', label: 'Hard' },
                  ]}
                  className="w-full"
                />
              )}
            />
          </Field>
          <Field label="Questions" htmlFor="gen-count">
            <Controller
              control={form.control}
              name="count"
              render={({ field }) => <Stepper id="gen-count" label="question count" value={field.value} min={1} max={20} onChange={field.onChange} />}
            />
          </Field>
        </div>

        <div className={compact ? 'grid gap-4' : 'grid gap-4 sm:grid-cols-2'}>
          <Field label="Source" htmlFor="gen-source" hint={SOURCE_LABELS[sourceMode].help}>
            <Select id="gen-source" {...form.register('sourceMode')}>
              {(Object.keys(SOURCE_LABELS) as FormValues['sourceMode'][]).map((mode) => (
                <option key={mode} value={mode}>
                  {SOURCE_LABELS[mode].label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="AI provider">
            <div className="flex h-9 items-center justify-between gap-2 rounded-md border border-border bg-bg px-3 text-sm">
              <span className={usesAi ? 'text-text' : 'text-faint'}>
                {generationProvider ? getProviderInfo(generationProvider).label : 'None configured'}
              </span>
              <Link href="/settings/providers" className="text-[12.5px] text-accent-strong hover:underline">
                {generationProvider ? 'Change' : 'Configure'}
              </Link>
            </div>
          </Field>
        </div>

        {usesAi && !providerReady ? (
          <Alert tone="warning" title="No AI provider configured.">
            Built-in practice works without a key.{' '}
            {fallbackToBuiltin ? 'Generating now will use the built-in bank. ' : ''}
            <Link href="/settings/providers" className="font-medium text-accent-strong underline">
              Configure provider
            </Link>
          </Alert>
        ) : null}

        {err && !aborted ? (
          <Alert tone="danger" title="Generation failed">
            {errorMessage(err)}
            {err instanceof ApiError && err.reasons?.length ? (
              <ul className="mt-1 list-disc pl-4 text-[12px]">
                {err.reasons.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            ) : null}
            {err instanceof ApiError && err.requestId ? <p className="mt-1 text-[11.5px] text-faint">Request {err.requestId}</p> : null}
          </Alert>
        ) : null}

        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" variant="primary" size="lg" loading={generate.isPending} disabled={blocked}>
            {generate.isPending ? 'Generating…' : `Generate ${count} Question${count === 1 ? '' : 's'}`}
          </Button>
          {generate.isPending && usesAi ? (
            <Button variant="ghost" onClick={generate.cancel}>
              Cancel
            </Button>
          ) : null}
          <p id="generator-status" role="status" aria-live="polite" className="text-[13px] text-muted">
            {generate.isPending ? (usesAi ? stage : 'Loading built-in problems…') : ''}
          </p>
        </div>
      </form>
    </Card>
  );
}
