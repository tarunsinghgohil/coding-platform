'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Alert, Badge, Button, Card, Field, Input } from '@/components/ui/primitives';
import { getProviderInfo, type ProviderId } from '@/lib/ai/catalog';
import { apiFetch, errorMessage } from '@/lib/client/api';
import { ModelIdSchema, ProviderTestResponseSchema } from '@/lib/schemas/api';
import { providerRequest, useKeyConfigured, useProviderKeys, useProviderSettings } from '@/features/providers/store';

const FormSchema = z.object({
  model: ModelIdSchema,
  apiKey: z.string().trim().max(400).optional(),
  baseUrl: z
    .string()
    .trim()
    .max(500)
    .refine((v) => v === '' || /^https?:\/\/[^\s]+$/.test(v), 'Enter an http(s) URL such as https://gateway.example.com/v1')
    .optional(),
});
type FormValues = z.infer<typeof FormSchema>;

export function ProviderCard({ id, serverKey }: { id: ProviderId; serverKey: boolean }) {
  const info = getProviderInfo(id);
  const meta = useProviderSettings((s) => s.meta[id]);
  const setMeta = useProviderSettings((s) => s.setMeta);
  const generationProvider = useProviderSettings((s) => s.generationProvider);
  const tutorProvider = useProviderSettings((s) => s.tutorProvider);
  const setRoles = useProviderSettings((s) => s.setRoles);
  const hasKey = useProviderKeys((s) => Boolean(s.keys[id]));
  const setKey = useProviderKeys((s) => s.setKey);
  const removeKey = useProviderKeys((s) => s.removeKey);
  const configured = useKeyConfigured(id, serverKey);
  const [showKey, setShowKey] = useState(false);
  const [saved, setSaved] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(FormSchema),
    defaultValues: { model: meta.model || info.defaultModel, apiKey: '', baseUrl: meta.baseUrl ?? '' },
  });

  const test = useMutation({
    mutationFn: () => {
      const request = providerRequest(id);
      if (!request) throw new Error('Provider not configured');
      return apiFetch('/api/providers/test', ProviderTestResponseSchema, { body: { provider: request } });
    },
  });

  const onSave = form.handleSubmit((values) => {
    setMeta(id, { model: values.model, ...(info.requiresBaseUrl ? { baseUrl: values.baseUrl || undefined } : {}) });
    if (values.apiKey) setKey(id, values.apiKey);
    // Never keep the key in form state or show it again after saving.
    form.reset({ ...values, apiKey: '' });
    setShowKey(false);
    setSaved(true);
    test.reset();
    setTimeout(() => setSaved(false), 2_000);
  });

  const keyId = `key-${id}`;
  const modelId = `model-${id}`;
  const baseId = `base-${id}`;

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border px-5 py-4">
        <div>
          <h2 className="text-[15px] font-semibold">{info.label}</h2>
          <p className="mt-0.5 text-[12.5px] text-muted">{info.webSearchNote}</p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {info.capabilities.webSearch ? <Badge tone="accent">Web search</Badge> : <Badge>No web search</Badge>}
          {configured ? <Badge tone="success">✓ Configured</Badge> : <Badge tone="warning">Not configured</Badge>}
        </div>
      </div>
      <form onSubmit={onSave} className="grid gap-4 px-5 py-4" noValidate>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Model" htmlFor={modelId} error={form.formState.errors.model?.message} hint={info.suggestedModels.length ? `e.g. ${info.suggestedModels.slice(0, 3).join(', ')}` : 'Model id served by your endpoint'}>
            <Input id={modelId} list={`${modelId}-list`} autoComplete="off" spellCheck={false} {...form.register('model')} />
            <datalist id={`${modelId}-list`}>
              {info.suggestedModels.map((m) => (
                <option key={m} value={m} />
              ))}
            </datalist>
          </Field>
          <Field
            label="API key"
            htmlFor={keyId}
            hint={
              hasKey
                ? 'A key is set for this session. Enter a new one to replace it.'
                : serverKey
                  ? 'Optional: a developer key is configured on the server.'
                  : 'Kept in memory for this session only — never stored on the server.'
            }
          >
            <div className="flex gap-2">
              <Input
                id={keyId}
                type={showKey ? 'text' : 'password'}
                placeholder={hasKey ? '•••••••••••• (set)' : info.keyPlaceholder}
                autoComplete="off"
                spellCheck={false}
                {...form.register('apiKey')}
              />
              <Button size="md" variant="ghost" onClick={() => setShowKey((s) => !s)} aria-pressed={showKey} aria-controls={keyId}>
                {showKey ? 'Hide' : 'Show'}
              </Button>
            </div>
          </Field>
          {info.requiresBaseUrl ? (
            <Field label="Base URL" htmlFor={baseId} error={form.formState.errors.baseUrl?.message} hint="OpenAI-compatible endpoint, e.g. https://gateway.example.com/v1. Private addresses are blocked in production.">
              <Input id={baseId} type="url" placeholder="https://…/v1" autoComplete="off" spellCheck={false} {...form.register('baseUrl')} />
            </Field>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button type="submit" variant="primary">
            {saved ? 'Saved ✓' : 'Save'}
          </Button>
          <Button onClick={() => test.mutate()} loading={test.isPending} disabled={!configured}>
            Test connection
          </Button>
          <Button
            variant={generationProvider === id ? 'primary' : 'secondary'}
            aria-pressed={generationProvider === id}
            onClick={() => setRoles({ generationProvider: generationProvider === id ? null : id })}
          >
            {generationProvider === id ? '✓ Used for generation' : 'Use for generation'}
          </Button>
          <Button
            variant={tutorProvider === id ? 'primary' : 'secondary'}
            aria-pressed={tutorProvider === id}
            onClick={() => setRoles({ tutorProvider: tutorProvider === id ? null : id })}
          >
            {tutorProvider === id ? '✓ Used for hints' : 'Use for hints'}
          </Button>
          {hasKey ? (
            <Button variant="danger" className="ml-auto" onClick={() => removeKey(id)}>
              Remove key
            </Button>
          ) : null}
          {info.keyHelpUrl ? (
            <a href={info.keyHelpUrl} target="_blank" rel="noopener noreferrer" className={`text-[12.5px] text-accent-strong hover:underline ${hasKey ? '' : 'ml-auto'}`}>
              Get a key ↗
            </a>
          ) : null}
        </div>

        <div aria-live="polite">
          {test.data ? (
            <Alert tone={test.data.ok ? 'success' : 'warning'}>{test.data.message}</Alert>
          ) : test.error ? (
            <Alert tone="danger">{errorMessage(test.error)}</Alert>
          ) : null}
        </div>
      </form>
    </Card>
  );
}
