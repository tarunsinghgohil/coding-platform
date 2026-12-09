'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { cn } from '@/lib/client/cn';
import { resolveTheme, usePreferences } from '@/features/settings/store';
import { useIsClient } from '@/lib/client/use-is-client';

const NAV = [
  { href: '/dashboard', label: 'Practice', match: ['/dashboard', '/practice'] },
  { href: '/problem-sets', label: 'Problem Sets', match: ['/problem-sets'] },
  { href: '/progress', label: 'Progress', match: ['/progress'] },
  { href: '/settings/providers', label: 'Settings', match: ['/settings'] },
];

function Logo() {
  return (
    <svg width="22" height="22" viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="var(--accent)" />
      <path d="M12 10l-6 6 6 6M20 10l6 6-6 6" stroke="var(--accent-contrast)" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ThemeToggle() {
  const theme = usePreferences((s) => s.theme);
  const update = usePreferences((s) => s.update);
  const isClient = useIsClient();
  const effective = isClient ? resolveTheme(theme) : 'dark';
  const next = effective === 'dark' ? 'light' : 'dark';
  return (
    <button
      type="button"
      onClick={() => update({ theme: next })}
      className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted hover:bg-panel-hover hover:text-text"
      aria-label={`Switch to ${next} theme`}
      title={`Switch to ${next} theme`}
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
      </svg>
    </button>
  );
}

export function AppHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const isActive = (match: string[]) => match.some((m) => pathname === m || pathname.startsWith(`${m}/`));
  const focusMode = pathname.startsWith('/practice/') && pathname !== '/practice/new';

  return (
    <header className={cn('sticky top-0 z-40 border-b border-border bg-bg/90 backdrop-blur', focusMode && 'relative')}>
      <div className={cn('mx-auto flex h-12 items-center gap-4 px-4', focusMode ? 'max-w-none' : 'max-w-7xl')}>
        <Link href="/" className="flex items-center gap-2 text-[14px] font-semibold text-text" aria-label="CodeForge home">
          <Logo />
          <span>CodeForge</span>
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive(item.match) ? 'page' : undefined}
              className={cn(
                'rounded-md px-2.5 py-1.5 text-[13px] font-medium transition-colors',
                isActive(item.match) ? 'bg-panel-hover text-text' : 'text-muted hover:text-text',
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1">
          <span className="hidden items-center gap-1.5 rounded-md border border-border px-2 py-1 text-[11.5px] text-muted lg:inline-flex" title="Your practice data stays in this browser">
            <span className="h-1.5 w-1.5 rounded-full bg-success" aria-hidden="true" />
            Local-only mode
          </span>
          <ThemeToggle />
          <button
            type="button"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted hover:bg-panel-hover md:hidden"
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label="Toggle navigation"
            onClick={() => setOpen((o) => !o)}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" fill="none" aria-hidden="true">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
        </div>
      </div>
      {open ? (
        <nav id="mobile-nav" aria-label="Mobile" className="border-t border-border px-4 py-2 md:hidden">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              aria-current={isActive(item.match) ? 'page' : undefined}
              className={cn('block rounded-md px-2 py-2 text-sm', isActive(item.match) ? 'bg-panel-hover text-text' : 'text-muted')}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      ) : null}
    </header>
  );
}
