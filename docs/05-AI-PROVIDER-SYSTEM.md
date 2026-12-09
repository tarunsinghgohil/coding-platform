# AI Provider and BYOK System

## Goal

Make the AI layer provider-neutral so the product can support OpenAI, Gemini, xAI/Grok and future providers without rewriting the practice UI.

Vercel AI SDK already standardizes interaction with many providers, including OpenAI, Google Generative AI and xAI, and also supports OpenAI-compatible providers.

## Provider interface

```ts
export type ProviderId =
  | 'openai'
  | 'google'
  | 'xai'
  | 'openai-compatible';

export interface ProviderConfig {
  id: ProviderId;
  apiKey: string;
  model: string;
  baseUrl?: string;
}

export interface GenerateProblemInput {
  request: PracticeGenerationRequest;
}

export interface AIProvider {
  id: ProviderId;
  generateProblems(input: GenerateProblemInput): Promise<GeneratedProblemSet>;
  generateHint(input: HintRequest): Promise<HintResponse>;
  reviewCode(input: CodeReviewRequest): Promise<CodeReviewResponse>;
  generateSolution(input: SolutionRequest): Promise<SolutionResponse>;
  testConnection(): Promise<{ ok: boolean; model?: string }>;
}
```

## Provider capability registry

```ts
interface ProviderCapabilities {
  textGeneration: boolean;
  structuredOutput: boolean;
  webSearch: boolean;
  streaming: boolean;
}
```

Do not assume every provider supports the same tool set.

## OpenAI adapter

Preferred API for new web-grounded implementations: OpenAI Responses API with hosted `web_search`.

Conceptual request:

```ts
responses.create({
  model,
  tools: [{ type: 'web_search' }],
  input: prompt,
});
```

The Responses API web-search docs describe controls including domain filters and source handling. The older preview search path is not the recommended new integration.

## Gemini adapter

Use Gemini API grounding with Google Search when `sourceMode` is `web-grounded` or `hybrid`.

Conceptual request:

```ts
interactions.create({
  model,
  input: prompt,
  tools: [{ type: 'google_search' }],
});
```

Capture returned citations/annotations into the normalized `Citation[]` model.

## xAI adapter

xAI supports a `web_search` tool. Normalize its search/citation output into the same internal citation model used by OpenAI/Gemini.

## OpenAI-compatible adapter

Support user-entered:

- base URL
- model ID
- API key

This permits compatible gateways and self-hosted endpoints.

## Web-grounded prompt contract

The model must be told:

```text
You are a coding-practice problem author.

Use web search only to research concepts and current API/framework behavior.
Do not copy problem statements, examples, editorial prose, or solutions from third-party coding sites.
Create original questions.
Return citations for factual claims and framework-specific behavior.
Return JSON matching the supplied schema.
If sources are insufficient, say so rather than inventing citations.
```

## Search strategy

For a request such as:

```text
JavaScript + closures + medium + 10 problems
```

Generate research queries such as:

```text
JavaScript closures lexical environment MDN
JavaScript closures practical patterns MDN
JavaScript closure common mistakes javascript.info
```

Then ask the model to produce original problems informed by the research.

## Avoid direct question scraping

Do not build an engine that crawls LeetCode pages and stores their question text. LeetCode's terms prohibit crawling/scraping of its service and assert ownership/licensing controls around its content.

Use public documentation, open educational resources, your own authored bank, and provider web grounding to discover concepts instead.

## Model fallback strategy

```text
Primary provider
   ↓ failure
Configured secondary provider
   ↓ failure
Built-in question bank
```

Fallback must never silently bill an unselected provider. The user should explicitly opt into a fallback provider.

## Key handling

### Local mode

Best option: keep the user's key only in memory for the active session.

### Deployed BYOK mode

Send the key in an ephemeral server request and:

- never persist it
- never log it
- never include it in traces
- never echo it back
- redact Authorization/API-Key headers
- never include it in client analytics

### Persistent storage

Do not put API credentials in ordinary localStorage as the default. OWASP warns that localStorage is readable by JavaScript executing in the origin and a single XSS bug can expose stored tokens/credentials.

## Settings metadata

Safe-to-persist:

```json
{
  "provider": "openai",
  "model": "<model-id>",
  "sourceMode": "hybrid",
  "keyConfigured": true
}
```

Never persist:

```json
{"apiKey": "sk-..."}
```
