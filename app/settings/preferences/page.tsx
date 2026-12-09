import type { Metadata } from 'next';
import { ClientGate } from '@/components/app-shell/client-gate';
import { PreferencesForm } from '@/features/settings/preferences-form';

export const metadata: Metadata = { title: 'Preferences' };

export default function PreferencesPage() {
  return (
    <ClientGate needsPractice={false}>
      <PreferencesForm />
    </ClientGate>
  );
}
