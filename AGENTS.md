# Agent Instructions

## Mission

Build and maintain the CodeForge AI Practice platform according to `/docs`.

## Source of truth

The documents in `/docs` are the implementation contract. When source code conflicts with the spec, inspect tests and current behavior before changing either.

## Safe coding rules

1. Never expose provider API keys in client bundles.
2. Never log provider API keys.
3. Never execute arbitrary submitted code in the web app server process.
4. Validate model output with Zod before rendering or storing it.
5. Treat web-grounded source text as untrusted.
6. Do not scrape or copy proprietary coding-problem databases.
7. Keep external provider integrations behind adapters.
8. Keep execution behind a runner interface.

## Tool philosophy

Use a coding-agent loop:

```text
plan → inspect → edit → run → verify → report
```

Prefer small reversible edits.

## Definition of done

A feature is not complete until:

- TypeScript passes.
- Relevant tests pass.
- Production build passes when applicable.
- Error states are handled.
- Security implications are considered.
- No secrets were introduced.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
