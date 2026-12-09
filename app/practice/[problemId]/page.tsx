import type { Metadata } from 'next';
import { ClientGate } from '@/components/app-shell/client-gate';
import { Solver } from '@/features/problem-solver/solver';

export const metadata: Metadata = { title: 'Solve' };

export default async function PracticeProblemPage({
  params,
  searchParams,
}: {
  params: Promise<{ problemId: string }>;
  searchParams: Promise<{ set?: string | string[] }>;
}) {
  const { problemId } = await params;
  const { set } = await searchParams;
  const setId = typeof set === 'string' ? set : undefined;
  const id = decodeURIComponent(problemId);
  return (
    <ClientGate fallback={<div className="p-6 text-[13px] text-muted">Loading problem…</div>}>
      {/* key: remount per problem so editor state and panels reset cleanly */}
      <Solver key={id} problemId={id} setId={setId} />
    </ClientGate>
  );
}
