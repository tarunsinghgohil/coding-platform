# CodeForge AI Practice

An AI-powered coding-practice platform. Pick a language, topic, difficulty and number of
questions; get **original**, structured problems (built-in, AI-generated or web-grounded with
citations); solve them in the Monaco editor; run visible tests and submit against hidden tests
in a sandbox; and get progressive hints, explanations and code reviews from your own AI provider.

> The full product/engineering specification lives in [`docs/`](docs/) — start with
> [`docs/00-MASTER-SPEC.md`](docs/00-MASTER-SPEC.md). Implementation decisions, deviations from
> the spec and the security hardening list are in
> [`docs/17-IMPLEMENTATION-NOTES.md`](docs/17-IMPLEMENTATION-NOTES.md).

## Highlights

- **Works with no API key** — 52 curated, original built-in problems (JavaScript, TypeScript,
  React, HTML, CSS, Python, SQL), each verified: the canonical solution passes every test and the
  starter code does not.
- **Bring your own key** — OpenAI (Responses API + `web_search`), Google Gemini (Google Search
  grounding), xAI Grok (`web_search`) and any OpenAI-compatible endpoint. Keys live in memory for
  the session only.
- **Four source modes** — Built-in, AI Generated, Web Grounded (real provider-returned citations,
  never model-invented URLs) and Hybrid. Optional fallback provider and built-in fallback.
- **Safe execution** — learner code never runs on the server. It runs in a sandboxed iframe
  (opaque origin) inside Web Workers with watchdog timeouts:
  JS/TS (Sucrase), Python (Pyodide), SQL (SQLite/sql.js), HTML/CSS (DOM tests) and React 19
  (behavioural tests with a Testing-Library-style API). Judge0 is optional for protected
  submissions and Java/C++/Go.
- **Hidden tests stay hidden** — hidden tests and solutions travel only inside an AES-256-GCM
  sealed token and are opened on submit / explicit "Show solution".
- **AI tutor** — Hint (3 progressive levels, code blocks stripped), Explain, Review, Optimize and
  Ask AI. The tutor never sees hidden tests.
- **Progress** — per-problem status, bookmarks, streaks, per-topic pass rate and median attempts
  to pass; import/export JSON. Stored locally in IndexedDB.
- **Hardened** — nonce-based CSP, same-origin checks, rate limits, body-size limits, strict Zod
  validation of every request and every model output, SSRF guard, key redaction in logs/errors.

## Quick start

Requirements: Node.js 20.9+ (tested with Node 24) and npm.

```bash
npm install          # also builds the sandbox runner and copies Monaco / sql.js into public/
cp .env.example .env.local
npm run dev
```

Open <http://localhost:3000>, choose **Practice → Built-in → Generate**, open a problem, write
code and press **Ctrl/⌘ + Enter** to run or **Ctrl/⌘ + Shift + Enter** to submit.

To use AI generation, go to **Settings → AI providers**, paste a key, press **Save**, then
**Use for generation** (and optionally **Use for hints**). **Test connection** checks the key and
model.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server (rebuilds sandbox assets first) |
| `npm run build` / `npm start` | Production build / serve |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Unit + integration tests (Vitest) — includes running every built-in JS/TS/Python/SQL solution |
| `npm run e2e` | Playwright: golden path, security headers, and every built-in problem through the real browser sandbox (needs `npx playwright install chromium` and a prior `npm run build`) |
| `npm run check:bundle` | Fails if secrets, server env names or built-in fixtures appear in the client bundle |
| `npm run verify` | lint → typecheck → test → build → bundle check |

## Environment variables

All optional for local use — see [`.env.example`](.env.example). For production set at least
`APP_SECRET` (≥ 32 random characters). Developer-owned provider keys are ignored unless
`ALLOW_SERVER_PROVIDER_KEYS=true`.

## Project structure

```text
app/                    Next.js App Router pages + API route handlers (app/api/*)
components/             App shell and UI primitives (buttons, tabs, safe Markdown renderer…)
features/               Feature modules: dashboard, problem-browser, problem-solver, editor,
                        execution, ai-chat, providers, practice (local store), progress, settings
lib/ai/                 Provider catalog, fetch-based adapters, prompts, generation pipeline, tutor
lib/execution/          Shared harness, comparison, judging, Judge0 adapter, sandbox protocol
lib/problems/           Built-in bank access, normalisation, quality gates, dedupe, sealing
lib/security/           Errors, redaction, logger, rate limiting, SSRF guard, AES-GCM sealing
lib/schemas/            Zod contracts for problems and the API
lib/client/             Browser-side API client, sandbox client, IndexedDB storage
sandbox/                Sandboxed runner + workers (bundled to public/sandbox at install/build)
content/problems/       Built-in problem bank (server-only) + AUTHORING.md
tests/                  unit/, integration/ (Vitest) and e2e/ (Playwright)
scripts/                build-assets.mjs, check-client-bundle.mjs
proxy.ts                Per-request nonce Content-Security-Policy
docs/                   Specification + implementation notes
```

## Deploying to Vercel

1. Import the repository; the default build command (`npm run build`) works as-is.
2. Set `APP_SECRET` (Production + Preview). Optionally `JUDGE0_*` and `NEXT_PUBLIC_SANDBOX_ORIGIN`.
3. Do **not** set `ALLOW_SERVER_PROVIDER_KEYS=true` on a public deployment.

Generation can take up to a few minutes for 10+ problems; the route sets `maxDuration = 300`.
Rate limits are in-memory per instance — move them to Redis/Upstash when you scale out.

## Adding problems or languages

- Problems: add to `content/problems/<language>.ts` following
  [`content/problems/AUTHORING.md`](content/problems/AUTHORING.md), then run `npm test` and
  `npm run e2e`.
- Languages: add an entry to `lib/languages.ts` (runner + evaluation kind). Judge0 languages only
  need a `judge0Id`.

## Licence and content

All built-in problems are original. The platform does not scrape or copy proprietary problem
databases, and web-grounded generation excludes such sites. CodeForge is not affiliated with
LeetCode, HackerRank, OpenAI, Google or xAI.
