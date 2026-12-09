import type { Metadata } from 'next';
import { ClientGate, PageContainer, PageTitle } from '@/components/app-shell/client-gate';
import { ProgressView } from '@/features/progress/progress-view';

export const metadata: Metadata = { title: 'Progress' };

export default function ProgressPage() {
  return (
    <PageContainer>
      <PageTitle title="Progress" description="Streaks, pass rates and topic mastery — computed locally from your runs and submissions." />
      <ClientGate>
        <ProgressView />
      </ClientGate>
    </PageContainer>
  );
}
