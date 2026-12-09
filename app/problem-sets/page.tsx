import type { Metadata } from 'next';
import Link from 'next/link';
import { ClientGate, PageContainer, PageTitle } from '@/components/app-shell/client-gate';
import { buttonClasses } from '@/components/ui/primitives';
import { SetList } from '@/features/problem-browser/set-list';

export const metadata: Metadata = { title: 'Problem sets' };

export default function ProblemSetsPage() {
  return (
    <PageContainer>
      <PageTitle
        title="Problem sets"
        description="Every generated set is kept in this browser. Save the ones you want to keep beyond the most recent 60."
        actions={
          <Link href="/practice/new" className={buttonClasses('primary')}>
            New set
          </Link>
        }
      />
      <ClientGate>
        <SetList />
      </ClientGate>
    </PageContainer>
  );
}
