import type { Metadata } from 'next';
import { ClientGate, PageContainer } from '@/components/app-shell/client-gate';
import { SetDetail } from '@/features/problem-browser/set-detail';

export const metadata: Metadata = { title: 'Problem set' };

export default async function ProblemSetPage({ params }: { params: Promise<{ setId: string }> }) {
  const { setId } = await params;
  return (
    <PageContainer>
      <ClientGate>
        <SetDetail setId={decodeURIComponent(setId)} />
      </ClientGate>
    </PageContainer>
  );
}
