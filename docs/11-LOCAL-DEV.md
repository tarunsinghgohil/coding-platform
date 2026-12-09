# Local Development Guide

## Prerequisites

- Node.js current LTS compatible with the selected Next.js version.
- npm/pnpm/yarn.
- Git.
- Optional Docker for Judge0.

## Installation

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open:

```text
http://localhost:3000
```

## Environment variables

Server-owned configuration:

```dotenv
DATABASE_URL=
APP_BASE_URL=http://localhost:3000
```

Optional development provider keys:

```dotenv
OPENAI_API_KEY=
GOOGLE_GENERATIVE_AI_API_KEY=
XAI_API_KEY=
```

These are for developer-owned default keys only. The UI's BYOK flow should not depend on them.

Execution service:

```dotenv
JUDGE0_BASE_URL=
JUDGE0_API_KEY=
```

## Local modes

### Mode A — no API key

Use built-in questions and browser JS runner.

### Mode B — BYOK

Enter a provider key in Settings. The key is used for the session and not persisted by default.

### Mode C — developer server key

For app development, the server can use `.env.local` keys. Never commit `.env.local`.

## Development commands

Recommended scripts:

```json
{
  "dev": "next dev",
  "build": "next build",
  "start": "next start",
  "lint": "next lint",
  "typecheck": "tsc --noEmit",
  "test": "vitest run",
  "test:watch": "vitest",
  "e2e": "playwright test"
}
```

## Test strategy

Unit tests:

- provider adapters
- schema validators
- problem deduplication
- execution normalization

Integration tests:

- generate endpoint
- execute endpoint
- provider test endpoint

E2E:

- choose language
- generate built-in questions
- edit code
- run tests
- submit
- configure provider

## WebContainer local headers

When WebContainers are enabled, the app must be served with cross-origin isolation headers:

```text
Cross-Origin-Embedder-Policy: require-corp
Cross-Origin-Opener-Policy: same-origin
```

See `docs/07-CODE-EXECUTION.md`.
