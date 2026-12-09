'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/client/cn';

const LINKS = [
  { href: '/settings/providers', label: 'AI providers' },
  { href: '/settings/preferences', label: 'Preferences' },
];

export function SettingsNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Settings sections" className="mb-6 mt-4 flex gap-1 border-b border-border">
      {LINKS.map((l) => (
        <Link
          key={l.href}
          href={l.href}
          aria-current={pathname === l.href ? 'page' : undefined}
          className={cn(
            '-mb-px border-b-2 px-3 py-2 text-[13.5px] font-medium',
            pathname === l.href ? 'border-accent text-text' : 'border-transparent text-muted hover:text-text',
          )}
        >
          {l.label}
        </Link>
      ))}
    </nav>
  );
}
