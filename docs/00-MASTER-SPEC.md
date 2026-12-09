# AI Code Practice Platform — Master Specification

## 1. Product idea

Build a free-to-start, AI-powered coding-practice platform inspired by the workflow of LeetCode, HackerRank, GreatFrontEnd and modern coding agents, but **do not copy their proprietary questions or UI**.

A user selects:

- Skill/language: JavaScript, TypeScript, React, HTML, CSS, Python, SQL, etc.
- Topic: optional (closures, promises, hooks, arrays, DOM, forms, etc.).
- Difficulty: Easy / Medium / Hard.
- Question count: 1–20 (default 10).
- Question source mode: `AI Generate`, `Web Grounded`, `Built-in`, or `Hybrid`.
- AI provider: OpenAI, Gemini, xAI/Grok, or another supported provider.

The platform returns structured practice problems. Each problem has a statement, objectives, constraints, examples, starter code, visible tests, hidden tests, hints, solution explanation, complexity expectations, source citations (for web-grounded generation), and metadata.

The user solves the problem in a Monaco Editor, presses **Run**, sees tests/output, and can request an AI hint, review, explanation, optimization suggestion, or solution only after choosing the appropriate action.

## 2. Recommended architecture

**Primary recommendation:** Next.js + TypeScript + Tailwind + shadcn/Radix UI + Monaco Editor + Vercel Functions + Vercel AI SDK + Drizzle ORM + PostgreSQL (optional for MVP) + browser execution for web languages + Judge0 for general-purpose languages.

### Why this architecture

- Next.js gives one deployable application with UI and server endpoints; current Next.js docs support Node.js, Docker, static export and adapters, while Vercel is a natural deployment target.
- Vercel AI SDK provides a provider abstraction and first-party integrations for OpenAI, Google and xAI, reducing provider lock-in.
- OpenAI Responses API has a hosted `web_search` tool. Gemini has Google Search grounding. xAI exposes a `web_search` tool. These are ideal for a provider-adapter design.
- Monaco is the editor used by VS Code and provides browser IntelliSense/validation for supported languages.
- WebContainers can run Node.js toolchains such as Vite entirely in the browser, which is particularly useful for React/JS/TS practice without server compute.
- Judge0 is a self-hostable sandboxed execution system supporting many languages and resource limits.

## 3. Important product decision

There are **two separate problems** and they must not be confused:

1. **AI problem generation/search** — handled by provider adapters and web-grounding.
2. **Untrusted code execution** — handled by browser sandboxes for selected web stacks and a dedicated code-execution service such as Judge0 for general languages.

Never execute arbitrary submitted code directly inside the Next.js/Vercel server process.

## 4. MVP scope

### P0

- Landing page and dashboard.
- Language/topic/difficulty/count filters.
- BYOK provider settings.
- OpenAI + Gemini + xAI adapters.
- Web-grounded question generation.
- Structured JSON problem schema.
- Monaco Editor.
- JavaScript/TypeScript execution in browser.
- HTML/CSS preview in sandboxed iframe.
- Test runner for JS/TS.
- AI hint and explanation.
- Submission result/history in browser.
- Responsive dark-first coding UI.
- Local run without account.
- Vercel deployment.

### P1

- React project runner using WebContainers.
- Judge0 integration for Python/Java/C++/Go/etc.
- Persistent account and progress.
- Streaks, dashboard analytics and topic mastery.
- Saved custom question sets.
- Question regeneration.
- Import/export practice data.

### P2

- Multi-file React challenges.
- AI code review agent.
- AI test-generator agent.
- Agentic debugging loop.
- Team/shared question sets.
- Public profiles and leaderboards.
- Admin moderation.

## 5. Non-goals for first version

- No attempt to clone LeetCode's proprietary question database.
- No central shared OpenAI key hidden in the browser.
- No arbitrary code execution on Vercel Functions.
- No automatic copying/scraping of sites that prohibit crawling.
- No autonomous coding agent that can modify server files in production.

## 6. Repository map

```text
ai-code-practice-platform/
├── app/
├── components/
├── features/
├── lib/
├── public/
├── tests/
├── docs/
├── agent-prompts/
├── drizzle/
├── AGENTS.md
├── .env.example
├── middleware.ts
├── next.config.ts
├── package.json
└── README.md
```

See the other Markdown files in this package for the implementation contract.

## 7. Definition of done

A fresh clone must be able to run locally, configure one user-owned provider key, generate 10 JavaScript problems, open a problem, edit code in Monaco, run tests locally, and receive a deterministic pass/fail result. A deployed Vercel build must work without exposing any server-owned secrets to the browser.

---

## Sources used for this specification

- OpenAI Web Search: https://developers.openai.com/api/docs/guides/tools-web-search
- OpenAI production/security guidance: https://developers.openai.com/api/docs/guides/production-best-practices
- OpenAI Agents SDK: https://developers.openai.com/api/docs/guides/agents/sdk
- Google Gemini Search grounding: https://ai.google.dev/gemini-api/docs/google-search/
- xAI Web Search: https://docs.x.ai/developers/tools/web-search
- Vercel AI SDK providers: https://ai-sdk.dev/docs/foundations/providers-and-models
- Next.js deployment: https://nextjs.org/docs/app/getting-started/deploying
- Vercel Functions: https://vercel.com/docs/functions
- Vercel environment variables: https://vercel.com/docs/environment-variables
- Monaco Editor: https://microsoft.github.io/monaco-editor/
- WebContainers intro: https://webcontainers.io/guides/introduction
- WebContainers quickstart: https://webcontainers.io/guides/quickstart
- Judge0: https://github.com/judge0/judge0
- MDN iframe sandbox security: https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content/General_embedding_technologies
- OWASP storage guidance: https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html
- LeetCode Terms of Service: https://leetcode.com/terms/
