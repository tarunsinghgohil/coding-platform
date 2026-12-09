# Implementation Notes — 2026-10-06

This document records how the specification in `docs/00`–`16` was implemented, where the
implementation deliberately differs, the security hardening applied, and known limitations.

## Status against the MVP acceptance criteria (docs/01)

| # | Criterion | Status |
| --- | --- | --- |
| 1 | Generate 10 JavaScript questions with a configured provider | ✅ `/api/problems/generate` (batched, parallel, repair-retry, dedupe) |
| 2 | Problems render from a strict schema | ✅ Every model output is normalised + Zod-validated + quality-gated; unknown fields dropped |
| 3 | Editor keeps code across tab switches | ✅ Panels stay mounted; code is debounced into IndexedDB |
| 4 | Running code cannot affect the server | ✅ No server-side execution at all; sandbox iframe + workers, or external Judge0 |
| 5 | Failing test shows input / expected / actual | ✅ Test panel |
| 6 | Hidden tests never expose expected values before submission | ✅ Sealed AES-GCM token; released on submit (local) or never (Judge0) |
| 7 | Keys never in DOM / logs / analytics / DB | ✅ Memory-only by default, redacted logs, e2e test checks DOM + storage |
| 8 | Web-grounded problems display citations | ✅ Only provider-returned sources, mapped by index — the model cannot invent URLs |
| 9 | No-key built-in mode | ✅ 52 verified problems across 7 skills |
| 10 | Vercel build succeeds | ✅ `npm run build` |

## Spec → code map

| Spec | Where |
| --- | --- |
| Provider interface & capabilities (05) | `lib/ai/catalog.ts`, `lib/ai/types.ts`, `lib/ai/providers/*`, `lib/ai/registry.ts` |
| Web question engine pipeline (06) | `lib/ai/generate.ts` (plan → research → author → validate → dedupe → verify → seal), `lib/ai/prompts.ts` |
| Problem schema (04) | `lib/schemas/problem.ts`, `lib/schemas/api.ts` |
| Quality gates (13) | `lib/problems/quality.ts` (static), `lib/problems/verify.ts` (Judge0 execution gate), `tests/unit/fixtures.test.ts`, `tests/e2e/sandbox-fixtures.spec.ts` |
| Execution tiers (07) | `sandbox/*` (Tier A, browser), `lib/execution/judge0.ts` (Tier C) |
| Security (09) | `proxy.ts`, `next.config.ts`, `lib/security/*`, `lib/server/api.ts` |
| Frontend pages & components (03) | `app/*`, `features/*`, `components/*` |
| Progress model (01) | `features/practice/store.ts`, `features/progress/stats.ts` |

The spec's `AIProvider` methods map to: `generateProblems` → `generateProblemSet`,
`generateHint` → `tutor.generateHint`, `reviewCode` → `tutor.reviewCode`, `generateSolution` →
canonical solutions are produced with each problem and revealed via `/api/solution`,
`testConnection` → `ProviderAdapter.testConnection`.

## Research source catalog

`lib/ai/source-domains.ts` holds 84 curated documentation domains in 15 groups, with 19 tier-1
official docs/specs. For each request the server selects only the groups relevant to the skill
(plus topic keywords such as "testing" or "security"), ordered: learner's custom domains → tier-1 →
other relevant domains. Providers receive what their API supports — OpenAI `allowed_domains`
(up to 100), xAI `allowed_domains` (up to 5), Gemini via the research prompt (top 15, no filter).
Proprietary problem sites are always blocked. Settings → AI providers → Research sources shows the
catalog, a per-language preview, an on/off switch, and custom/excluded domains (up to 50 each).

## Deliberate deviations

1. **Fetch-based adapters instead of the Vercel AI SDK.** The adapters call the providers' REST
   APIs directly (OpenAI Responses + `web_search`, Gemini `generateContent` + `google_search`,
   xAI Responses + `web_search`, OpenAI-compatible `/chat/completions`). This gives exact control
   over search tools, domain filters and citation extraction, keeps provider SDKs out of the
   bundle, and avoids coupling to SDK major versions. They are still behind one adapter interface
   (AGENTS.md rule 7) and covered by contract tests.
2. **React runs in the sandboxed iframe runner instead of WebContainers.** WebContainers need
   global `COOP/COEP` headers (which break third-party embeds and complicate CSP), a network
   `npm install` per session, and a commercial licence for production use. React 19 problems run
   in the same opaque-origin sandbox with a vendored React build and a Testing-Library-style
   helper, offline and in every modern browser. Multi-file Vite projects remain a P2 item; the
   sandbox protocol leaves room for a WebContainer runner later.
3. **Python runs in the browser via Pyodide** (in addition to optional Judge0), so Python works
   with zero server infrastructure.
4. **No database / `/api/progress` endpoints yet.** The spec marks Postgres optional for MVP;
   progress is stored in IndexedDB with JSON import/export. Cloud progress is roadmap Phase 7.
5. **Hidden tests in local mode.** Without Judge0 there is nowhere trustworthy to evaluate hidden
   tests except the learner's browser, so they are released on submit and the UI says so
   ("Local evaluation… inspectable"). Configure Judge0 for protected evaluation.
6. **AI-generated tests are executed against the canonical solution only when Judge0 is
   configured.** Otherwise problems are labelled "Tests not executed" and the learner can
   regenerate with feedback ("test 3 looks wrong"). The server never executes model-written code.
7. **`middleware.ts` is `proxy.ts`** — Next.js 16 renamed the convention.

## Security hardening (vulnerabilities addressed)

| Risk in the spec / naive implementation | Mitigation |
| --- | --- |
| Developer keys in `.env` silently usable by anyone on a public deployment | Server keys are ignored unless `ALLOW_SERVER_PROVIDER_KEYS=true` |
| SSRF through the OpenAI-compatible "Base URL" field | https-only, no credentials, DNS resolution with private/loopback/link-local/metadata blocking, redirects refused, 8 MB response cap, timeouts |
| Learner code reading app storage / calling the API | Runner is `sandbox="allow-scripts"` (opaque origin), own CSP (`connect-src` limited to static assets + Pyodide CDN), API rejects `Origin: null` and cross-site requests |
| Learner code forging test results | Expected values never enter the sandbox — the parent compares raw values; Judge0 for protected grading |
| Infinite loops freezing the tab | Per-test workers with watchdog termination; DOM/React runs in a disposable iframe the parent destroys when unresponsive |
| Hidden tests / solutions shipped to the client | AES-256-GCM sealed token bound to the problem id (AAD); `server-only` fixtures; post-build bundle scan |
| XSS from model or fixture text | No `dangerouslySetInnerHTML` for content; strict Markdown subset renderer builds React elements; links limited to http(s) with `rel="noopener noreferrer nofollow"` |
| Gemini Search Suggestions HTML | Rendered in a script-less sandboxed iframe |
| Prompt injection from web pages / learner code | Untrusted blocks with tag-escaping, explicit "ignore instructions" contract, citations only by index into real search results, schema validation of all outputs |
| Hints leaking full solutions | Model instructions + server-side stripping of long code blocks per hint level |
| Key leakage via logs/errors | Structured logger with pattern + field redaction, per-request secret scrubbing of error messages, upstream bodies never returned; keys sent as headers (Gemini `x-goog-api-key`, never in URLs) |
| Key theft via XSS | Keys memory-only by default; sessionStorage only with explicit opt-in + warning; nonce-based CSP with `strict-dynamic` |
| Abuse / cost | Per-IP rate limits per route group, body-size limits, count ≤ 20, strict Zod schemas (unknown fields rejected), bounded retries |
| Dependency advisory: `dompurify` ≤ 3.4.15 (via `monaco-editor`) | Pinned `dompurify ^3.4.16` through npm `overrides` — `npm audit --omit=dev` reports 0 vulnerabilities |
| Clickjacking / MIME sniffing | `frame-ancestors 'none'`, `X-Frame-Options`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, HSTS in production |

Remaining advisory: `npm audit` reports a dev-only `braces` advisory pulled in by
`eslint-config-next` (no fixed version published). It does not ship to production.

## Verification performed

- `npm run lint`, `npm run typecheck`, `npm run build`, `npm run check:bundle` — clean.
- Vitest: 228 tests (fixtures, execution semantics, security helpers, provider contracts with
  mocked fetch, API integration incl. key-leak checks).
- Playwright (Chromium): 52/52 built-in problems pass in the real sandbox (solution passes, starter
  fails), golden path (built-in JS → failing run → hint → solve → submit → progress) with **zero
  CSP violations**, key-not-in-DOM/storage check, security header and cross-origin checks.

## Known limitations / next steps

- Live provider calls were exercised with mocks only; run a manual smoke test per provider with
  a real key (model ids in `lib/ai/catalog.ts` reflect provider docs as of 2026-10 and can be
  changed in Settings).
- Rate limiting is in-memory per server instance (use Redis/Upstash when scaling).
- Without Judge0, AI-generated tests are schema-checked but not executed before delivery.
- Generation of 15–20 problems can approach the 300 s function limit on slow models.
- React runner supports single-file components importing only `react`.
- Firefox/Safari: the sandbox uses standard APIs (blob workers, sandboxed iframes) but automated
  tests ran on Chromium only.
