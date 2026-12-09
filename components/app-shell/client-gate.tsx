'use client';

import type { ReactNode } from 'react';
import { Skeleton } from '@/components/ui/primitives';
import { usePracticeHydrated } from '@/features/practice/store';
import { useIsClient } from '@/lib/client/use-is-client';

/**
 * Renders children only on the client once locally persisted state (preferences in
 * localStorage, practice data in IndexedDB) is available, avoiding hydration mismatches.
 */
export function ClientGate({ children, fallback, needsPractice = true }: { children: ReactNode; fallback?: ReactNode; needsPractice?: boolean }) {
  const isClient = useIsClient();
  const hydrated = usePracticeHydrated();
  if (!isClient || (needsPractice && !hydrated)) {
    return (
      fallback ?? (
        <div className="grid gap-3" aria-busy="true" aria-label="Loading">
          <Skeleton className="h-10 w-1/3" />
          <Skeleton className="h-48 w-full" />
        </div>
      )
    );
  }
  return <>{children}</>;
}

export function PageContainer({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-7xl px-4 py-6 sm:py-8 ${className}`}>{children}</div>;
}

export function PageTitle({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-[22px] font-semibold tracking-tight text-text sm:text-[24px]">{title}</h1>
        {description ? <p className="mt-1 text-[14px] text-muted">{description}</p> : null}
      </div>
      {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
    </div>
  );
}
