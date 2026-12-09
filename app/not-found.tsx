import Link from 'next/link';
import { buttonClasses } from '@/components/ui/primitives';

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-24 text-center">
      <p className="text-[13px] font-medium text-muted">404</p>
      <h1 className="mt-2 text-[22px] font-semibold">Page not found</h1>
      <p className="mt-2 text-[14px] text-muted">The page you are looking for does not exist.</p>
      <Link href="/dashboard" className={`${buttonClasses('primary')} mt-6`}>
        Go to dashboard
      </Link>
    </div>
  );
}
