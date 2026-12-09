import type { Metadata } from 'next';
import { ClientGate, PageContainer, PageTitle } from '@/components/app-shell/client-gate';
import { GeneratorForm } from '@/features/dashboard/generator-form';
import { RecentPractice, StatusPanel } from '@/features/dashboard/status-panel';
import { ProgressSummary } from '@/features/progress/progress-summary';

export const metadata: Metadata = { title: 'Dashboard' };

export default function DashboardPage() {
  return (
    <PageContainer>
      <PageTitle title="Choose what to practice" description="Pick a skill, a topic and a difficulty. Built-in problems work offline without any API key." />
      <ClientGate>
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="grid content-start gap-6">
            <GeneratorForm />
            <ProgressSummary />
          </div>
          <aside className="grid content-start gap-6" aria-label="Status">
            <StatusPanel />
            <RecentPractice />
          </aside>
        </div>
      </ClientGate>
    </PageContainer>
  );
}
