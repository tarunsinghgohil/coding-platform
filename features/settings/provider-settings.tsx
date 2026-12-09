'use client';

import { Alert, Card, CardHeader, Field, Select } from '@/components/ui/primitives';
import { Switch } from '@/components/ui/controls';
import { getProviderInfo, PROVIDER_IDS, type ProviderId } from '@/lib/ai/catalog';
import { useProviderSettings } from '@/features/providers/store';
import { serverKeyAvailable, useProviderStatus } from '@/features/providers/use-provider-status';
import { ProviderCard } from './provider-card';
import { ResearchSources } from './research-sources';

function GenerationOptions() {
  const settings = useProviderSettings();

  return (
    <Card>
      <CardHeader title="Generation options" description="Fallbacks are opt-in so an unselected provider is never billed silently." />
      <div className="grid gap-5 px-5 py-4">
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Fallback provider" htmlFor="fallback-provider" hint="Tried only if the primary provider fails.">
            <Select
              id="fallback-provider"
              value={settings.fallbackProvider ?? ''}
              onChange={(e) => settings.setRoles({ fallbackProvider: (e.target.value || null) as ProviderId | null })}
            >
              <option value="">None</option>
              {PROVIDER_IDS.map((id) => (
                <option key={id} value={id}>
                  {getProviderInfo(id).label}
                </option>
              ))}
            </Select>
          </Field>
          <div className="pt-1">
            <Switch
              checked={settings.fallbackToBuiltin}
              onChange={(v) => settings.setRoles({ fallbackToBuiltin: v })}
              label="Fall back to built-in problems"
              description="If AI generation is unavailable, show problems from the offline bank instead of an error."
            />
          </div>
        </div>
      </div>
    </Card>
  );
}

function KeyStorage() {
  const remember = useProviderSettings((s) => s.rememberKeysForTab);
  const setRemember = useProviderSettings((s) => s.setRememberKeysForTab);
  return (
    <Card>
      <CardHeader title="Key storage" />
      <div className="grid gap-3 px-5 py-4">
        <Switch
          checked={remember}
          onChange={setRemember}
          label="Keep keys when this tab reloads"
          description="Off (default): keys live in memory only and are forgotten on reload. On: keys are kept in sessionStorage for this tab until it closes."
        />
        {remember ? (
          <Alert tone="warning" title="Security warning">
            sessionStorage is readable by any script running on this site. A single XSS bug could expose stored keys. Only enable this on a personal device, and prefer keys with spending limits.
          </Alert>
        ) : null}
        <p className="text-[12px] text-faint">
          Keys are sent only with your own requests to this app&apos;s server, which forwards them to the provider and never stores or logs them.
        </p>
      </div>
    </Card>
  );
}

export function ProviderSettings() {
  const { data: status } = useProviderStatus();
  return (
    <div className="grid gap-6">
      {PROVIDER_IDS.map((id) => (
        <ProviderCard key={id} id={id} serverKey={serverKeyAvailable(status, id)} />
      ))}
      <GenerationOptions />
      <ResearchSources />
      <KeyStorage />
    </div>
  );
}
