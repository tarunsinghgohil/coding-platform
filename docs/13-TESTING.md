# Testing and Quality Strategy

## Quality gates

Every generated problem passes four gates:

```text
Schema Gate
   ↓
Content Gate
   ↓
Test Gate
   ↓
Execution Gate
```

## Schema gate

- all required fields present
- correct types
- limits respected
- citation URL format valid

## Content gate

Check:

- problem is understandable
- no contradictory constraints
- examples match problem statement
- no unsafe or prohibited content
- originality warning score below threshold

## Test gate

The canonical solution must pass all visible + hidden tests.

Mutation checks:

- mutate common operators
- remove edge-case handling
- alter boundary conditions

At least some mutants should be detected by the hidden test set for algorithmic problems.

## Execution gate

Measure:

- timeout
- runtime error
- compile error
- output limit
- memory limit where applicable

## Provider tests

Create a contract test suite:

```text
OpenAIAdapterTest
GeminiAdapterTest
XAIAdapterTest
OpenAICompatibleAdapterTest
```

Each adapter must return the same normalized internal type.

## E2E golden path

```text
Open app
→ built-in JS
→ select closures
→ 3 questions
→ open first
→ write solution
→ Run
→ pass
→ Hint
→ Submit
→ save progress
```

## Web-grounding E2E

Use a mock provider in CI. Do not spend money on live search in every test.

Have one scheduled/manual live smoke test for each configured provider.

## Security tests

- XSS in markdown/problem statement
- prompt injection inside source snippet
- API key leakage in logs
- oversized source code
- SSRF attempts if URL fetch exists
- arbitrary code execution escape attempts
- malicious npm package behavior in WebContainer test fixture

## Observability

Capture:

- request ID
- endpoint
- provider
- model
- latency
- success/failure
- execution duration

Avoid storing raw user source code unless explicitly required.
