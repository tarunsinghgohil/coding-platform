import type { Metadata } from 'next';
import { ClientGate } from '@/components/app-shell/client-gate';
import { ProviderSettings } from '@/features/settings/provider-settings';

export const metadata: Metadata = { title: 'AI providers' };

export default function ProvidersSettingsPage() {
  return (
    <>
      <p className="mb-6 text-[14px] text-muted">
        Bring your own key. Keys stay in this browser tab&apos;s memory and are sent only with your requests — they are never persisted, logged or shown again after you save them.
      </p>
      <ClientGate needsPractice={false}>
        <ProviderSettings />
      </ClientGate>
    </>
  );
}
