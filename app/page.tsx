import Link from 'next/link';
import { buttonClasses } from '@/components/ui/primitives';
import { LANGUAGES } from '@/lib/languages';

const FEATURES = [
  {
    title: 'Original problems, your way',
    body: 'Start offline with the curated built-in bank, or generate fresh problems with OpenAI, Gemini, Grok or any OpenAI-compatible model.',
  },
  {
    title: 'Grounded in current docs',
    body: 'Web-grounded mode researches official documentation first and shows the real sources — never copied questions.',
  },
  {
    title: 'A real editor',
    body: 'Monaco (the editor behind VS Code) with IntelliSense, formatting, find/replace and Ctrl+Enter to run.',
  },
  {
    title: 'Safe execution',
    body: 'Your code runs in an isolated sandbox in your browser — JS, TS, Python, SQL, HTML, CSS and React — never on our server.',
  },
  {
    title: 'A tutor, not an answer key',
    body: 'Progressive hints, explanations and code review that reference your code without leaking hidden tests.',
  },
  {
    title: 'Private by default',
    body: 'No account. Progress stays in your browser, and API keys live in memory for the session only.',
  },
];

export default function LandingPage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4">
      <section className="py-16 sm:py-24">
        <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-border px-3 py-1 text-[12.5px] text-muted">
          <span className="h-1.5 w-1.5 rounded-full bg-success" aria-hidden="true" />
          Works without an API key
        </p>
        <h1 className="max-w-3xl text-[34px] font-semibold leading-[1.1] tracking-tight text-text sm:text-[48px]">
          Practice coding with problems generated for exactly what you want to learn.
        </h1>
        <p className="mt-5 max-w-2xl text-[16px] text-muted sm:text-[17px]">
          Pick a language, a topic and a difficulty. Get structured problems with examples, visible and hidden tests, hints and
          explanations — then solve them in a real editor and run the tests instantly.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/dashboard" className={buttonClasses('primary', 'lg')}>
            Start practicing
          </Link>
          <Link href="/settings/providers" className={buttonClasses('secondary', 'lg')}>
            Connect an AI provider
          </Link>
        </div>
        <p className="mt-6 text-[13px] text-faint">{LANGUAGES.map((l) => l.name).join(' · ')}</p>
      </section>

      <section aria-labelledby="features-heading" className="pb-20">
        <h2 id="features-heading" className="sr-only">
          Features
        </h2>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <li key={f.title} className="rounded-xl border border-border bg-panel p-5">
              <h3 className="text-[15px] font-semibold text-text">{f.title}</h3>
              <p className="mt-1.5 text-[14px] text-muted">{f.body}</p>
            </li>
          ))}
        </ul>
      </section>

      <footer className="border-t border-border py-6 text-[12.5px] text-faint">
        CodeForge AI Practice is an independent project and is not affiliated with LeetCode, HackerRank, OpenAI, Google or xAI.
      </footer>
    </div>
  );
}
