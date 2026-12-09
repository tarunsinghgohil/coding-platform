import type { Metadata, Viewport } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import { headers } from 'next/headers';
import { AppHeader } from '@/components/app-shell/header';
import { ClientProviders } from '@/components/app-shell/client-providers';
import './globals.css';

const inter = Inter({ variable: '--font-inter', subsets: ['latin'], display: 'swap' });
const jetbrains = JetBrains_Mono({ variable: '--font-jetbrains', subsets: ['latin'], display: 'swap' });

export const metadata: Metadata = {
  title: { default: 'CodeForge AI Practice', template: '%s · CodeForge' },
  description: 'Generate original coding problems with AI or use the built-in bank, solve them in a real editor and run tests safely in your browser.',
  applicationName: 'CodeForge AI Practice',
};

export const viewport: Viewport = {
  themeColor: '#0b0d12',
  colorScheme: 'dark light',
};

/** Applies the saved theme before first paint to avoid a flash. Static string, nonce-protected. */
const THEME_SCRIPT = `(function(){try{var s=JSON.parse(localStorage.getItem('codeforge.preferences.v1')||'{}');var t=(s.state&&s.state.theme)||'dark';if(t==='system'){t=matchMedia('(prefers-color-scheme: light)').matches?'light':'dark'}document.documentElement.dataset.theme=t}catch(e){document.documentElement.dataset.theme='dark'}})();`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Reading the request nonce makes every page dynamic, which nonce-based CSP requires.
  const nonce = (await headers()).get('x-nonce') ?? undefined;
  return (
    <html lang="en" data-theme="dark" className={`${inter.variable} ${jetbrains.variable}`} suppressHydrationWarning>
      <head>
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col">
        <a href="#main" className="sr-only z-50 rounded-md bg-accent px-3 py-2 text-accent-contrast focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
          Skip to content
        </a>
        <ClientProviders>
          <AppHeader />
          <main id="main" className="flex min-h-0 flex-1 flex-col">
            {children}
          </main>
        </ClientProviders>
      </body>
    </html>
  );
}
