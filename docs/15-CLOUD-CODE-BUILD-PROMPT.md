# Master Prompt for Cloud Code / Cursor / Claude Code / Codex

You are implementing a production-quality AI coding practice platform from the attached repository specification.

## Objective

Build a web application called `CodeForge AI Practice`.

It must work locally and deploy to Vercel.

The app lets users:

1. choose a programming skill/language
2. choose an optional topic
3. choose difficulty
4. choose number of questions
5. choose AI provider
6. choose AI-generated/web-grounded/built-in mode
7. receive structured coding questions
8. solve in Monaco Editor
9. run tests
10. submit
11. request hints/review/explanation/solution
12. track progress

## Read these files first

```text
README.md
docs/01-PRODUCT-SPEC.md
docs/02-ARCHITECTURE.md
docs/03-FRONTEND.md
docs/04-BACKEND-API.md
docs/05-AI-PROVIDER-SYSTEM.md
docs/06-WEB-QUESTION-ENGINE.md
docs/07-CODE-EXECUTION.md
docs/08-DATA-MODEL.md
docs/09-SECURITY.md
docs/10-UI-UX.md
docs/11-LOCAL-DEV.md
docs/12-VERCEL-DEPLOYMENT.md
docs/13-TESTING.md
docs/14-ROADMAP.md
```

## Implementation rules

- TypeScript strict mode.
- Use server/client boundaries correctly.
- Never expose server API keys to the browser.
- Never log API keys.
- Never execute arbitrary user code in a Vercel Function process.
- Use Zod for API input/output validation.
- Use a provider adapter abstraction.
- Keep built-in mode functional without API keys.
- Do not scrape LeetCode or copy proprietary problem text.
- Prefer official documentation when web grounding is enabled.
- Treat retrieved web text as untrusted data.

## Recommended package choices

```text
next
react
typescript
zod
ai
@ai-sdk/openai
@ai-sdk/google
@ai-sdk/xai
monaco-editor
@monaco-editor/react
zustand
@tanstack/react-query
react-hook-form
@hookform/resolvers
```

Add database packages only when implementing persistent cloud progress.

## Coding style

- small modules
- typed boundaries
- no `any` unless unavoidable
- no dead code
- no giant components
- no giant service files
- errors mapped to stable error codes
- no secrets in client bundles

## Build order

### Step 1

Create the shell, dashboard, problem screen, settings page.

### Step 2

Implement built-in problem fixtures and schema validation.

### Step 3

Implement Monaco and local JS execution.

### Step 4

Implement provider adapters and provider test route.

### Step 5

Implement problem generation endpoint.

### Step 6

Implement AI tutor endpoints.

### Step 7

Implement WebContainer React runner.

### Step 8

Implement Vercel deployment support.

### Step 9

Add automated tests.

## Important agent behavior

Before writing code:

- inspect the repository
- determine what already exists
- do not overwrite existing working features without evidence
- produce a small implementation plan

While coding:

- implement one phase at a time
- run typecheck after meaningful changes
- run tests after each feature
- fix failures before continuing

When finished:

- run lint
- run typecheck
- run unit tests
- run production build
- verify no secret values are present in client bundles
- summarize changed files and remaining limitations

## Required first milestone

The first working milestone is:

```text
Built-in JavaScript
→ 3 sample questions
→ Monaco Editor
→ Run visible tests in browser
→ Submit locally
→ pass/fail UI
→ progress state
```

Only after that milestone is stable should the agent add live web-grounded AI generation.
