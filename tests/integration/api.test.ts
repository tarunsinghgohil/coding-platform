/**
 * Integration tests for route handlers, invoked directly with NextRequest objects.
 * AI providers are mocked; no network calls are made.
 */
import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST as generate } from '@/app/api/problems/generate/route';
import { POST as validate } from '@/app/api/problems/validate/route';
import { POST as testProvider } from '@/app/api/providers/test/route';
import { GET as providers } from '@/app/api/providers/route';
import { POST as solution } from '@/app/api/solution/route';
import { POST as submit } from '@/app/api/submit/route';
import { POST as execute } from '@/app/api/execute/route';
import { POST as hint } from '@/app/api/hint/route';
import { BUILTIN_PROBLEMS } from '@/content/problems';
import { resetRateLimits } from '@/lib/security/rate-limit';

const ORIGIN = 'http://localhost:3000';
const KEY = 'sk-test-integration-key-0987654321';

function post(path: string, body: unknown, headers: Record<string, string> = {}) {
  return new NextRequest(`${ORIGIN}${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: ORIGIN, host: 'localhost:3000', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

async function json(res: Response) {
  return (await res.json()) as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
}

beforeEach(() => resetRateLimits());
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('POST /api/problems/generate (built-in)', () => {
  it('returns sealed problems without hidden tests and works with no key', async () => {
    const res = await generate(post('/api/problems/generate', { language: 'javascript', topic: 'closures', difficulty: 'easy', count: 3, sourceMode: 'builtin' }));
    expect(res.status).toBe(200);
    const body = await json(res);
    expect(body.problems).toHaveLength(3);
    expect(body.sourceModeUsed).toBe('builtin');
    expect(JSON.stringify(body)).not.toContain('hiddenTests');
    expect(body.problems[0].sealed).toMatch(/^v1\./);
  });

  it('validates input and enforces the count cap', async () => {
    const res = await generate(post('/api/problems/generate', { language: 'javascript', difficulty: 'easy', count: 50, sourceMode: 'builtin' }));
    expect(res.status).toBe(400);
    expect((await json(res)).error.code).toBe('VALIDATION_FAILED');
  });

  it('requires a provider for AI modes unless built-in fallback is enabled', async () => {
    const noProvider = await generate(post('/api/problems/generate', { language: 'javascript', difficulty: 'easy', count: 2, sourceMode: 'ai-generated' }));
    expect((await json(noProvider)).error.code).toBe('PROVIDER_NOT_CONFIGURED');
    const fallback = await generate(
      post('/api/problems/generate', { language: 'javascript', difficulty: 'easy', count: 2, sourceMode: 'ai-generated', fallbackToBuiltin: true }),
    );
    const body = await json(fallback);
    expect(body.sourceModeUsed).toBe('builtin');
    expect(body.warnings.join(' ')).toMatch(/built-in/);
  });
});

describe('POST /api/problems/generate (mock AI provider)', () => {
  const generated = {
    problems: [
      {
        title: 'Sum Shipment Weights',
        topics: ['arrays'],
        statement: 'Write `totalWeight(boxes)` returning the sum of `weight` fields. An empty list weighs 0. Weights are integers.',
        objectives: ['Use reduce'],
        constraints: ['0 <= boxes.length <= 100'],
        examples: [
          { input: 'totalWeight([{weight:2}])', output: '2' },
          { input: 'totalWeight([])', output: '0' },
        ],
        starterCode: 'function totalWeight(boxes) {\n  // TODO\n}',
        evaluation: { kind: 'function', entryPoint: 'totalWeight' },
        visibleTests: [
          { id: 'v1', description: 'one', call: 'totalWeight([{weight:2}])', expected: '2' },
          { id: 'v2', description: 'two', call: 'totalWeight([{weight:2},{weight:3}])', expected: '5' },
          { id: 'v3', description: 'empty', call: 'totalWeight([])', expected: '0' },
        ],
        hiddenTests: [1, 2, 3, 4, 5].map((n) => ({ id: `h${n}`, description: `n${n}`, call: `totalWeight(Array(${n}).fill({weight:1}))`, expected: String(n) })),
        hints: ['reduce'],
        solution: { code: 'function totalWeight(b){return b.reduce((s,x)=>s+x.weight,0)}', explanation: 'Sum.', complexity: 'O(n)' },
        commonMistakes: ['No initial value'],
        estimatedMinutes: 8,
        sourceRefs: [],
      },
    ],
  };

  it('validates model output, seals it and never echoes the key', async () => {
    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify({ status: 'completed', model: 'gpt-6-luna', output: [{ type: 'message', content: [{ type: 'output_text', text: JSON.stringify(generated) }] }] }), {
        status: 200,
      }),
    );
    vi.stubGlobal('fetch', fetchMock);
    const logs = vi.spyOn(console, 'log').mockImplementation(() => {});
    const warns = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const res = await generate(
      post('/api/problems/generate', {
        language: 'javascript',
        difficulty: 'easy',
        count: 1,
        sourceMode: 'ai-generated',
        provider: { id: 'openai', model: 'gpt-6-luna', apiKey: KEY },
      }),
    );
    const body = await json(res);
    expect(res.status).toBe(200);
    expect(body.problems).toHaveLength(1);
    expect(body.problems[0].title).toBe('Sum Shipment Weights');
    expect(body.problems[0].verification).toBe('unverified');
    expect(JSON.stringify(body)).not.toContain(KEY);
    const logged = [...logs.mock.calls, ...warns.mock.calls].flat().join('\n');
    expect(logged).not.toContain(KEY);
    const sentHeaders = (fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].headers as Record<string, string>;
    expect(sentHeaders.authorization).toBe(`Bearer ${KEY}`);
  });

  it('web-grounded research sends the curated, skill-relevant domains to the provider', async () => {
    const bodies: Array<Record<string, any>> = []; // eslint-disable-line @typescript-eslint/no-explicit-any
    vi.stubGlobal(
      'fetch',
      vi.fn(async (_url: string, init: RequestInit) => {
        const body = JSON.parse(String(init.body));
        bodies.push(body);
        const text = body.tools ? 'notes' : JSON.stringify(generated);
        return new Response(
          JSON.stringify({ status: 'completed', model: 'm', output: [{ type: 'message', content: [{ type: 'output_text', text, annotations: [] }] }] }),
          { status: 200 },
        );
      }),
    );
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    await generate(
      post('/api/problems/generate', {
        language: 'sql',
        difficulty: 'easy',
        count: 1,
        sourceMode: 'web-grounded',
        provider: { id: 'openai', model: 'gpt-6-luna', apiKey: KEY },
        preferences: { webDomains: ['docs.example.com'], excludeDomains: ['mysql.com'] },
      }),
    );
    const research = bodies.find((b) => b.tools);
    const filters = research?.tools[0].filters;
    expect(filters.allowed_domains.slice(0, 3)).toEqual(['docs.example.com', 'postgresql.org', 'sqlite.org']);
    expect(filters.allowed_domains).not.toContain('mysql.com');
    expect(filters.allowed_domains).not.toContain('react.dev');
    expect(filters.blocked_domains).toEqual(expect.arrayContaining(['mysql.com', 'leetcode.com', 'hackerrank.com']));
    expect(research?.input).toContain('Prefer these sources, in this order: docs.example.com, postgresql.org, sqlite.org');
  });

  it('returns a safe error when the provider rejects the key', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ error: { message: `Incorrect API key provided: ${KEY}` } }), { status: 401 })));
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const res = await generate(
      post('/api/problems/generate', { language: 'javascript', difficulty: 'easy', count: 1, sourceMode: 'ai-generated', provider: { id: 'openai', model: 'm', apiKey: KEY } }),
    );
    const body = await json(res);
    expect(res.status).toBe(401);
    expect(body.error.code).toBe('PROVIDER_AUTH_FAILED');
    expect(JSON.stringify(body)).not.toContain(KEY);
  });
});

describe('submit / solution flow', () => {
  async function builtinProblem() {
    const res = await generate(post('/api/problems/generate', { language: 'javascript', topic: 'closures', difficulty: 'easy', count: 1, sourceMode: 'builtin' }));
    return (await json(res)).problems[0];
  }

  it('releases hidden tests for local evaluation only on submit', async () => {
    const problem = await builtinProblem();
    const res = await submit(
      post('/api/submit', { problemId: problem.id, language: 'javascript', sourceCode: 'x', evaluation: problem.evaluation, sealed: problem.sealed }),
    );
    const body = await json(res);
    expect(body.evaluationMode).toBe('local');
    expect(body.hiddenTests.length).toBe(problem.hiddenTestCount);
  });

  it('reveals the solution only with a valid sealed token for that problem', async () => {
    const problem = await builtinProblem();
    const ok = await json(await solution(post('/api/solution', { problemId: problem.id, sealed: problem.sealed })));
    const fixture = BUILTIN_PROBLEMS.find((p) => p.id === problem.id);
    expect(ok.solution.code).toBe(fixture?.solution.code);
    const swapped = await solution(post('/api/solution', { problemId: 'another-id', sealed: problem.sealed }));
    expect(swapped.status).toBe(400);
    expect((await json(swapped)).error.code).toBe('SEALED_INVALID');
  });

  it('remote execution is unavailable without Judge0 (no server-side code execution)', async () => {
    const res = await execute(
      post('/api/execute', {
        language: 'javascript',
        mode: 'visible',
        sourceCode: 'while(true){}',
        evaluation: { kind: 'function', entryPoint: 'f' },
        testCases: [{ id: 't', description: 'd', call: 'f()', expected: '1' }],
      }),
    );
    expect(res.status).toBe(501);
    expect((await json(res)).error.code).toBe('EXECUTION_UNAVAILABLE');
  });
});

describe('request guards', () => {
  it('rejects cross-origin and sandbox (null origin) requests', async () => {
    const evil = await solution(post('/api/solution', { problemId: 'x', sealed: 'v1.a.b.c' }, { origin: 'https://evil.example' }));
    expect(evil.status).toBe(403);
    const sandbox = await solution(post('/api/solution', { problemId: 'x', sealed: 'v1.a.b.c' }, { origin: 'null' }));
    expect(sandbox.status).toBe(403);
  });

  it('rejects oversized payloads, bad JSON and wrong content types', async () => {
    const big = await testProvider(post('/api/providers/test', { provider: { id: 'openai', model: 'x', apiKey: 'a'.repeat(10_000) } }));
    expect(big.status).toBe(413);
    const bad = await testProvider(post('/api/providers/test', '{not json'));
    expect((await json(bad)).error.code).toBe('INVALID_JSON');
    const form = await testProvider(post('/api/providers/test', 'a=b', { 'content-type': 'application/x-www-form-urlencoded' }));
    expect(form.status).toBe(415);
  });

  it('rejects unknown fields (strict schemas)', async () => {
    const res = await testProvider(post('/api/providers/test', { provider: { id: 'openai', model: 'x' }, extra: true }));
    expect(res.status).toBe(400);
  });

  it('blocks private base URLs for OpenAI-compatible providers in production mode', async () => {
    vi.stubEnv('ALLOW_PRIVATE_PROVIDER_URLS', 'false');
    const { resetServerEnvCache } = await import('@/lib/server/env');
    resetServerEnvCache();
    const res = await testProvider(post('/api/providers/test', { provider: { id: 'openai-compatible', model: 'm', baseUrl: 'https://169.254.169.254/v1' } }));
    expect((await json(res)).error.code).toBe('UNSAFE_URL');
    vi.unstubAllEnvs();
    resetServerEnvCache();
  });

  it('rate limits tutor endpoints', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 500 })));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const body = {
      provider: { id: 'openai', model: 'm', apiKey: KEY },
      problem: { id: 'p', title: 'T', language: 'javascript', topics: ['x'], difficulty: 'easy', statement: 's', evaluationKind: 'function' },
      code: '',
      level: 1,
    };
    let last = 0;
    for (let i = 0; i < 61; i++) last = (await hint(post('/api/hint', body))).status;
    expect(last).toBe(429);
  });

  it('reports provider availability as booleans only', async () => {
    const res = await providers(new NextRequest(`${ORIGIN}/api/providers`));
    const body = await json(res);
    expect(body.providers.every((p: { serverKeyAvailable: unknown }) => typeof p.serverKeyAvailable === 'boolean')).toBe(true);
    expect(JSON.stringify(body)).not.toMatch(/sk-|AIza|xai-/);
  });
});

describe('POST /api/problems/validate', () => {
  it('runs schema + quality gates on an authored problem', async () => {
    const good = await json(await validate(post('/api/problems/validate', { problem: BUILTIN_PROBLEMS[0] })));
    expect(good.valid).toBe(true);
    const bad = await json(await validate(post('/api/problems/validate', { problem: { title: 'x' } })));
    expect(bad.valid).toBe(false);
  });
});
