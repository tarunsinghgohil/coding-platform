'use client';

import { Button } from '@/components/ui/primitives';

/** Route-level error boundary. Shows a generic message — never raw error details that could contain secrets. */
export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-24 text-center" role="alert">
      <h1 className="text-[22px] font-semibold">Something went wrong</h1>
      <p className="mt-2 text-[14px] text-muted">An unexpected error occurred while rendering this page. Your local practice data is safe.</p>
      <Button variant="primary" className="mt-6" onClick={reset}>
        Try again
      </Button>
    </div>
  );
}
