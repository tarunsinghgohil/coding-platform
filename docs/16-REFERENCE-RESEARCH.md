# Reference Research — 2026-10-06

This file records why specific technologies and patterns were selected.

## Coding-agent patterns

### Cursor

Cursor's current Agent model is useful as a product-pattern reference: its agent combines instructions, tools and a model; available tools include codebase search, file reading, editing, terminal execution, web access and MCP. Cursor also supports distinct modes for autonomous changes vs read-only exploration.

Design takeaway: our AI system should also separate instructions, model/provider and tools, and should make tool capabilities explicit rather than giving an agent unrestricted access.

### OpenAI Agents SDK

OpenAI's current Agents SDK documentation describes agents as models equipped with instructions and tools, with optional guardrails, handoffs and structured outputs. Its runtime/observability documentation also highlights traces around model calls and tool calls.

Design takeaway: implement a lightweight internal agent loop first; add specialized agents and tracing later.

## AI web search

### OpenAI

The Responses API provides a hosted `web_search` tool. Current docs recommend the Responses `web_search` path for new integrations rather than legacy preview search. Domain filtering and source controls are available.

### Gemini

Gemini API supports Grounding with Google Search. The model can perform searches, process results, synthesize an answer and return citation annotations.

### xAI

xAI documents a `web_search` tool that can search the web and browse pages; it is available through xAI's SDK and Responses-compatible integrations.

Design takeaway: normalize each provider's search results into a common `Citation` object.

## Code editor

Monaco Editor is the browser editor that powers VS Code. It provides syntax highlighting plus IntelliSense/validation capabilities for supported languages.

Design takeaway: Monaco is the default editor for this platform.

## Browser execution

WebContainers provide a browser-based Node.js runtime capable of running Node.js toolchains such as Vite. They are a strong fit for React/Node/TypeScript project exercises and reduce server compute. WebContainers normally require cross-origin isolation (COOP/COEP) because they depend on SharedArrayBuffer.

Design takeaway: use WebContainers for React multi-file tasks in a later phase.

## General-purpose execution

Judge0 is an open-source execution system designed for competitive-programming and online-code-editor workloads. Its documentation describes sandboxed compilation/execution, many languages, execution limits and self-hosting.

Design takeaway: use Judge0 as an external execution service for Python/Java/C++/etc., not Vercel Functions.

## Security

OpenAI's production guidance recommends keeping API keys out of source/public repositories and storing them in environment variables or secret-management infrastructure. Vercel has secret environment-variable support for server execution.

OWASP warns against using localStorage/sessionStorage for credentials because JavaScript in the same origin can access those values and XSS can expose them.

MDN recommends iframe sandboxing for untrusted embedded content and cautions against combining `allow-scripts` and `allow-same-origin` for same-origin frames.

Design takeaway: session-only BYOK by default, sandboxed preview, strict output validation, and separate code-execution boundaries.

## Competitive-product research

The user experience should borrow generic patterns found across coding platforms: searchable problem lists, difficulty filters, progress indicators, an editor next to a problem statement, test output, and guided tracks.

Do not reproduce proprietary branding, copyrighted question banks, or protected site behavior.

LeetCode's current Terms of Service expressly prohibit crawling/scraping of its service and contain restrictions around its content. Therefore, this project uses web-grounded research to learn concepts rather than copying LeetCode problems.

## URLs

- Cursor Agent overview: https://cursor.com/docs/agent/overview
- Cursor Agent tools: https://docs.cursor.com/en/agent/tools
- OpenAI Agents SDK: https://developers.openai.com/api/docs/guides/agents/sdk
- OpenAI agent definitions: https://developers.openai.com/api/docs/guides/agents/define-agents
- OpenAI web search: https://developers.openai.com/api/docs/guides/tools-web-search
- OpenAI production best practices: https://developers.openai.com/api/docs/guides/production-best-practices
- Gemini Search grounding: https://ai.google.dev/gemini-api/docs/google-search/
- xAI web search: https://docs.x.ai/developers/tools/web-search
- AI SDK providers: https://ai-sdk.dev/docs/foundations/providers-and-models
- Monaco: https://microsoft.github.io/monaco-editor/
- WebContainers intro: https://webcontainers.io/guides/introduction
- WebContainers quickstart: https://webcontainers.io/guides/quickstart
- Judge0: https://github.com/judge0/judge0
- Next.js deployment: https://nextjs.org/docs/app/getting-started/deploying
- Vercel Functions: https://vercel.com/docs/functions
- Vercel environment variables: https://vercel.com/docs/environment-variables
- OWASP session storage: https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html
- MDN iframe embedding/security: https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content/General_embedding_technologies
- LeetCode Terms: https://leetcode.com/terms/
