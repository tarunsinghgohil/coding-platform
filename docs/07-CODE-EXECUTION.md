# Code Execution Architecture

## Core rule

**Never run untrusted user code inside the Next.js/Vercel application process.**

## Execution tiers

### Tier A — browser-native

Use for:

- JavaScript
- TypeScript transpiled in the browser
- HTML
- CSS

Implementation options:

- Web Worker + controlled globals for simple JS.
- Sandboxed iframe for DOM/HTML/CSS.
- esbuild-wasm or TypeScript transpilation for TS.

### Tier B — WebContainers

Use for:

- React
- Vite projects
- multi-file JS/TS
- Node.js development tooling

WebContainers run Node.js and OS commands in the browser and are designed for interactive coding environments. They require cross-origin isolation headers in normal deployments.

Required headers:

```text
Cross-Origin-Embedder-Policy: require-corp
Cross-Origin-Opener-Policy: same-origin
```

Plan a graceful fallback for browsers where WebContainers are unavailable.

### Tier C — Judge0

Use for:

- Python
- Java
- C/C++
- Go
- Rust
- PHP
- etc.

Judge0 provides sandboxed compilation/execution, multiple languages and configurable execution limits. It can be self-hosted or consumed through managed offerings.

## Recommended MVP runner

Start with:

```text
JS problem → Browser JS runner
HTML/CSS → sandboxed iframe
React → WebContainers (P1)
Python/etc. → Judge0 adapter (P1)
```

## JS runner design

```ts
interface JSExecutionRequest {
  sourceCode: string;
  testHarness: string;
  timeoutMs: number;
}

interface ExecutionResult {
  status: 'passed' | 'failed' | 'timeout' | 'runtime_error';
  stdout: string;
  stderr: string;
  tests: TestResult[];
}
```

Use a Web Worker for compute-heavy JS to avoid freezing the UI.

## Timeout

Browser runner:

- worker watchdog
- terminate worker after threshold

WebContainer:

- process timeout
- kill process
- cap output size

Judge0:

- use execution time limit
- memory limit
- output limit
- process/thread limits supported by the service

## Hidden tests

Hidden tests should never be placed in the client bundle if the purpose is to protect the official evaluator.

For local-only challenges where all evaluation is intentionally client-side, explain that hidden tests are inspectable.

For protected evaluation:

```text
Client → /api/submit → execution service → test result
```

The hidden test definitions stay server-side.

## React evaluator

For React component challenges, create a generated test project:

```text
/package.json
/src/App.tsx
/src/test.spec.tsx
/src/main.tsx
```

Run tests inside a WebContainer using a known test stack such as Vitest + Testing Library.

## Sandboxed iframe security

For HTML/JS preview, use an iframe with the minimum permissions required. Do not add `allow-same-origin` unnecessarily, and do not expose parent-window capabilities to untrusted preview code.

For stronger isolation, serve user preview content from a separate origin/subdomain.

## Execution result normalization

All runners must map to the same result type:

```ts
interface NormalizedExecutionResult {
  status: 'passed' | 'failed' | 'compile_error' | 'runtime_error' | 'timeout' | 'infra_error';
  durationMs?: number;
  stdout?: string;
  stderr?: string;
  tests: Array<{
    id: string;
    passed: boolean;
    expected?: string;
    actual?: string;
    message?: string;
  }>;
}
```

## Do not use

- `eval` on untrusted code in the main React thread.
- `new Function` with user input in the app origin when avoidable.
- child_process directly from a web request.
- Docker socket access from the public application.
- a shared privileged shell worker.
