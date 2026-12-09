# Implementation Roadmap

## Phase 0 — foundation

1. Create Next.js + TypeScript app.
2. Add Tailwind/shadcn.
3. Add routes and design shell.
4. Add Zustand/Query.
5. Add Zod contracts.

## Phase 1 — no-AI practice

1. Add built-in JS questions.
2. Add Monaco.
3. Add browser JS worker runner.
4. Add tests panel.
5. Add progress in IndexedDB.

This ensures the platform is useful even without external API keys.

## Phase 2 — provider abstraction

1. Create provider interface.
2. Implement OpenAI adapter.
3. Implement Gemini adapter.
4. Implement xAI adapter.
5. Add Settings UI.
6. Add provider connection test.

## Phase 3 — AI generation

1. Add `/api/problems/generate`.
2. Add structured problem schema.
3. Add web-grounded research pipeline.
4. Add test generation.
5. Add problem validation/deduplication.

## Phase 4 — AI tutor

1. Hint endpoint.
2. Explain endpoint.
3. Code review endpoint.
4. Solution endpoint.
5. Context trimming.

## Phase 5 — React playground

1. Integrate WebContainers.
2. Mount a Vite React project.
3. Run tests inside the container.
4. Display preview.
5. Support multi-file problems.

## Phase 6 — general languages

1. Add Judge0 adapter.
2. Add language registry.
3. Add execution limits.
4. Add hidden server-side tests.
5. Add remote runner health checks.

## Phase 7 — cloud progress

1. Add auth.
2. Add PostgreSQL.
3. Persist attempts.
4. Add progress dashboard.
5. Add bookmarks and saved sets.

## Phase 8 — agentic coding features

1. Add problem author agent.
2. Add test-author agent.
3. Add review agent.
4. Add debugging loop.
5. Add traces/evals.

## Phase 9 — public product

1. Privacy policy.
2. Terms.
3. Abuse/rate limiting.
4. Feedback/reporting.
5. Analytics.
6. Cost controls.
7. Monitoring.

## Do not build early

- multi-agent orchestration across microservices
- public leaderboard
- social network
- complex admin UI
- real-time collaborative editor
- dozens of code languages before the runner is safe
