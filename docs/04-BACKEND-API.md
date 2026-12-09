# Backend and API Contract

## Framework

Use Next.js Route Handlers under `app/api/*` and Vercel Functions for deployed server execution.

## Endpoint list

```text
GET    /api/health
GET    /api/providers
POST   /api/providers/test
POST   /api/problems/generate
POST   /api/problems/validate
POST   /api/problems/regenerate
POST   /api/execute
POST   /api/submit
POST   /api/hint
POST   /api/review
POST   /api/explain
GET    /api/progress
POST   /api/progress/events
```

## Request: generate

```json
{
  "language": "javascript",
  "topic": "closures",
  "difficulty": "medium",
  "count": 10,
  "sourceMode": "hybrid",
  "provider": {
    "id": "openai",
    "model": "<configured-model>"
  },
  "preferences": {
    "includeSolutions": true,
    "includeHints": true,
    "webDomains": ["developer.mozilla.org", "javascript.info"],
    "excludeDomains": ["leetcode.com"]
  }
}
```

## Response: generate

```json
{
  "requestId": "req_123",
  "problems": [
    {
      "id": "js-closures-medium-001",
      "title": "Private Counter Factory",
      "language": "javascript",
      "topics": ["closures", "functions"],
      "difficulty": "medium",
      "statement": "...",
      "objectives": ["Use closures to preserve private state"],
      "constraints": ["..."],
      "examples": [
        {"input": "...", "output": "...", "explanation": "..."}
      ],
      "starterCode": "...",
      "visibleTests": [],
      "hiddenTests": [],
      "hints": ["...", "..."],
      "solution": {
        "code": "...",
        "explanation": "...",
        "complexity": "O(1)"
      },
      "citations": [
        {"title": "Closures", "url": "https://developer.mozilla.org/..."}
      ]
    }
  ]
}
```

## Zod schema

Create strict schemas and reject unknown dangerous fields when they are not needed.

Example shape:

```ts
const ProblemSchema = z.object({
  id: z.string().min(1).max(100),
  title: z.string().min(3).max(200),
  language: z.string().min(1).max(50),
  topics: z.array(z.string()).max(10),
  difficulty: z.enum(['easy', 'medium', 'hard']),
  statement: z.string().min(20),
  objectives: z.array(z.string()).min(1).max(8),
  constraints: z.array(z.string()).max(20),
  examples: z.array(z.object({
    input: z.string(),
    output: z.string(),
    explanation: z.string().optional(),
  })).min(2).max(8),
  starterCode: z.string().max(50_000),
  visibleTests: z.array(TestCaseSchema).min(1),
  hiddenTests: z.array(TestCaseSchema).min(1),
  hints: z.array(z.string()).max(5),
  solution: z.object({
    code: z.string().max(50_000),
    explanation: z.string(),
    complexity: z.string(),
  }),
  citations: z.array(CitationSchema).max(10),
});
```

## Execute API

Request:

```json
{
  "language": "javascript",
  "mode": "visible",
  "sourceCode": "function solve(input) { ... }",
  "testCases": [
    {"id": "t1", "input": "..."}
  ],
  "limits": {
    "timeoutMs": 2000,
    "memoryMb": 128
  }
}
```

Response:

```json
{
  "status": "completed",
  "passed": 2,
  "failed": 1,
  "results": [
    {
      "testId": "t1",
      "status": "failed",
      "stdout": "...",
      "stderr": "...",
      "expected": "...",
      "actual": "...",
      "durationMs": 12
    }
  ]
}
```

## API error contract

```json
{
  "error": {
    "code": "PROVIDER_AUTH_FAILED",
    "message": "The selected provider rejected the API key.",
    "requestId": "req_123"
  }
}
```

Never return upstream raw error bodies if they may contain secrets.

## Rate limiting

MVP:

- per IP for unauthenticated routes
- per temporary session ID
- hard cap on generation count
- payload size limits

Authenticated version:

- per user
- per provider
- per endpoint

## Caching

Safe candidates:

- built-in problem fixtures
- normalized topic metadata
- public source metadata
- identical generated problem requests when privacy policy permits

Do not cache raw user API keys or private prompts containing secrets.
