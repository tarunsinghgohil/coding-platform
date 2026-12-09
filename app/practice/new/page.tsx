import type { Metadata } from 'next';
import { ClientGate, PageContainer, PageTitle } from '@/components/app-shell/client-gate';
import { GeneratorForm } from '@/features/dashboard/generator-form';
import { StatusPanel } from '@/features/dashboard/status-panel';

export const metadata: Metadata = { title: 'New practice set' };

export default function NewPracticePage() {
  return (
    <PageContainer className="max-w-5xl">
      <PageTitle title="New practice set" description="Generated sets are saved in this browser under Problem Sets." />
      <ClientGate>
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
          <GeneratorForm />
          <StatusPanel />
        </div>
      </ClientGate>
    </PageContainer>
  );
}
