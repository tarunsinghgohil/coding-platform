# System Architecture

## High-level architecture

```mermaid
flowchart LR
  U[User Browser]
  UI[Next.js App Router UI]
  ED[Monaco Editor]
  BR[Browser Runtimes<br/>JS/TS/HTML/CSS]
  WC[WebContainers<br/>React/Node/TS multi-file]
  API[Next.js Route Handlers / Vercel Functions]
  AI[Provider Adapter Layer]
  OAI[OpenAI Responses + web_search]
  GEM[Gemini + Google Search grounding]
  XAI[xAI + web_search]
  DB[(Postgres optional)]
  J[Judge0 service]
  OBS[Telemetry / Error Tracking]

  U --> UI
  UI --> ED
  UI --> API
  ED --> BR
  ED --> WC
  UI --> API
  API --> AI
  AI --> OAI
  AI --> GEM
  AI --> XAI
  API --> DB
  API --> J
  API --> OBS
```

## Principle: modular monolith first

Do **not** start with microservices.

Use one Next.js repository with clear modules:

```text
app/api/*
lib/ai/*
lib/search/*
lib/problems/*
lib/execution/*
lib/security/*
lib/db/*
```

Move code execution to a separate service only when needed.

## Runtime boundaries

### Browser

Owns:

- Rendering.
- Monaco.
- Local state.
- Local test execution.
- WebContainers.
- Optional temporary BYOK key session.

### Server / Vercel Functions

Owns:

- Provider orchestration.
- Web-grounded AI calls.
- Validation.
- Rate limiting.
- Structured output validation.
- Database persistence.
- Judge0 API proxy.

### Code execution service

Owns:

- Running untrusted code.
- Compiler/interpreter process isolation.
- CPU/time/memory controls.
- stdout/stderr/result collection.

Never combine arbitrary code execution with the web application process.

## Request lifecycle: Generate 10 questions

```text
POST /api/problems/generate
       ↓
Validate request with Zod
       ↓
Resolve provider adapter
       ↓
Build research query plan
       ↓
Call provider + web grounding (when enabled)
       ↓
Return structured problem JSON
       ↓
Zod validate full response
       ↓
Normalize IDs/tags/defaults
       ↓
Deduplicate titles/semantics
       ↓
Run generated-test sanity checks
       ↓
Return 10 problems
```

## Request lifecycle: Submit code

```text
POST /api/execute
       ↓
Validate language + code size
       ↓
Check execution policy
       ↓
Browser mode? → local runner
Remote mode? → Judge0
       ↓
Run visible/hidden tests
       ↓
Normalize result
       ↓
Return per-test outcome
```

## Agent-inspired orchestration

Modern coding agents emphasize a loop of instructions + model + tools, with controlled tool execution and observability. Use that pattern, but keep the agent's tool surface intentionally small.

Suggested internal agent roles:

```text
ResearchAgent       → discovers concepts/sources
ProblemAuthorAgent  → creates original challenge
TestAuthorAgent     → creates adversarial tests
ReviewerAgent       → validates clarity and solvability
HintAgent           → progressive hints
CodeReviewAgent     → reviews user solution
```

For MVP, implement these as functions in one server module. Do not create five network services.

## Agent loop contract

```text
Observe request
  ↓
Plan
  ↓
Call allowed tool(s)
  ↓
Validate tool result
  ↓
Generate structured output
  ↓
Run validator
  ↓
Retry at most N times
  ↓
Return final result
```

Do not give the model arbitrary SQL, shell or filesystem access in production.

## Failure strategy

Provider unavailable:

- retry once for transient error
- try configured fallback provider if user enabled one
- otherwise return a clear provider error

Malformed model JSON:

- parse
- schema validation
- repair/retry once
- fail with a safe error

Search returns weak evidence:

- ask for more searches
- drop irrelevant sources
- if still weak, label result as AI-generated rather than falsely claiming web grounding

Execution timeout:

- mark test as timeout
- never retry blindly more than once

## Scalability path

MVP:
- Next.js + Vercel
- Postgres optional
- browser execution

Growth:
- Redis rate limits/cache
- queue for bulk generation
- dedicated execution workers
- object storage for large artifacts
- analytics warehouse if needed
