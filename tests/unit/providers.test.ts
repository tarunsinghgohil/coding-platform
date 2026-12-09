/**
 * Provider adapter contract tests (docs/13-TESTING.md): every adapter must return the
 * same normalised types. Uses a mocked fetch — no live provider calls in CI.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { googleAdapter } from '@/lib/ai/providers/google';
import { openaiAdapter } from '@/lib/ai/providers/openai';
import { openaiCompatibleAdapter } from '@/lib/ai/providers/openai-compatible';
import { xaiAdapter } from '@/lib/ai/providers/xai';
import type { ProviderAdapter, ResolvedProviderConfig } from '@/lib/ai/types';
import { isAppError } from '@/lib/security/errors';

const KEY = 'sk-test-secret-key-1234567890';

function mockFetch(handler: (url: string, init: RequestInit) => { status?: number; body: unknown }) {
  const calls: Array<{ url: string; init: RequestInit }> = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string | URL, init: RequestInit) => {
      calls.push({ url: String(url), init });
      const { status = 200, body } = handler(String(url), init);
      return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
    }),
  );
  return calls;
}

afterEach(() => vi.unstubAllGlobals());

const research = { system: 's', prompt: 'p', allowedDomains: ['developer.mozilla.org'], blockedDomains: ['leetcode.com'], maxOutputTokens: 100, timeoutMs: 5_000 };
const completion = { system: 's', prompt: 'Return JSON', json: true, maxOutputTokens: 100, timeoutMs: 5_000 };

const responsesBody = {
  status: 'completed',
  model: 'm',
  output: [
    { type: 'web_search_call', action: { type: 'search', query: 'js closures', sources: [{ type: 'url', url: 'https://javascript.info/closure' }] } },
    {
      type: 'message',
      content: [
        {
          type: 'output_text',
          text: '{"ok":true}',
          annotations: [
            { type: 'url_citation', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Closures', title: 'Closures - MDN' },
            { type: 'url_citation', url: 'https://leetcode.com/problems/x', title: 'blocked' },
          ],
        },
      ],
    },
  ],
};

const cases: Array<{ adapter: ProviderAdapter; config: ResolvedProviderConfig; respond: (url: string) => unknown }> = [
  {
    adapter: openaiAdapter,
    config: { id: 'openai', model: 'gpt-6-luna', apiKey: KEY },
    respond: () => responsesBody,
  },
  {
    adapter: xaiAdapter,
    config: { id: 'xai', model: 'grok-4.3', apiKey: KEY },
    respond: (url) =>
      url.endsWith('/chat/completions')
        ? { model: 'grok-4.3', choices: [{ finish_reason: 'stop', message: { content: '{"ok":true}' } }] }
        : { ...responsesBody, citations: ['https://developer.mozilla.org/en-US/docs/Web/JavaScript/Closures'] },
  },
  {
    adapter: googleAdapter,
    config: { id: 'google', model: 'gemini-3.8-flash', apiKey: KEY },
    respond: () => ({
      modelVersion: 'gemini-3.8-flash',
      candidates: [
        {
          finishReason: 'STOP',
          content: { parts: [{ text: '{"ok":' }, { text: 'true}' }] },
          groundingMetadata: {
            webSearchQueries: ['js closures'],
            searchEntryPoint: { renderedContent: '<div>chips</div>' },
            groundingChunks: [
              { web: { uri: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/abc', title: 'developer.mozilla.org' } },
              { web: { uri: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/def', title: 'leetcode.com' } },
            ],
          },
        },
      ],
    }),
  },
  {
    adapter: openaiCompatibleAdapter,
    config: { id: 'openai-compatible', model: 'llama', apiKey: KEY, baseUrl: new URL('https://gateway.example.com/v1') },
    respond: () => ({ model: 'llama', choices: [{ finish_reason: 'stop', message: { content: '{"ok":true}' } }] }),
  },
];

describe.each(cases)('$adapter.id adapter contract', ({ adapter, config, respond }) => {
  it('complete() returns normalised text and never puts the key in the URL', async () => {
    const calls = mockFetch((url) => ({ body: respond(url) }));
    const result = await adapter.complete(config, completion);
    expect(result).toMatchObject({ text: '{"ok":true}', truncated: false });
    expect(typeof result.model).toBe('string');
    expect(calls[0]?.url).not.toContain(KEY);
    expect(calls[0]?.init.redirect).toBe('manual');
  });

  if (adapter.research) {
    it('research() returns only provider-returned sources, minus blocked domains', async () => {
      mockFetch((url) => ({ body: respond(url) }));
      const result = await adapter.research!(config, research);
      expect(result.sources.length).toBeGreaterThan(0);
      expect(result.sources.every((s) => !s.url.includes('leetcode.com') && s.domain !== 'leetcode.com')).toBe(true);
      expect(result.queries).toContain('js closures');
    });
  }

  it('maps 401 to PROVIDER_AUTH_FAILED without leaking the key', async () => {
    mockFetch(() => ({ status: 401, body: { error: { message: `Incorrect API key provided: ${KEY}` } } }));
    const error = await adapter.complete(config, completion).catch((e: unknown) => e);
    expect(isAppError(error) && error.code).toBe('PROVIDER_AUTH_FAILED');
    expect(String((error as Error).message)).not.toContain(KEY);
  });

  it('maps 429 quota errors and 5xx errors', async () => {
    mockFetch(() => ({ status: 429, body: { error: { message: 'You exceeded your current quota', code: 'insufficient_quota' } } }));
    const quota = await adapter.complete(config, completion).catch((e: unknown) => e);
    expect(isAppError(quota) && quota.code).toBe('PROVIDER_RATE_LIMITED');
    mockFetch(() => ({ status: 503, body: { error: { message: 'overloaded' } } }));
    const down = await adapter.complete(config, completion).catch((e: unknown) => e);
    expect(isAppError(down) && down.code).toBe('PROVIDER_UNAVAILABLE');
    expect(isAppError(down) && down.retryable).toBe(true);
  });
});

describe('provider requests', () => {
  it('Gemini sends the key as a header, not a query parameter', async () => {
    const calls = mockFetch(() => ({ body: { candidates: [{ content: { parts: [{ text: 'x' }] } }] } }));
    await googleAdapter.complete({ id: 'google', model: 'gemini-3.8-flash', apiKey: KEY }, completion);
    const headers = calls[0]?.init.headers as Record<string, string>;
    expect(headers['x-goog-api-key']).toBe(KEY);
    expect(calls[0]?.url).toBe('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent');
  });

  it('OpenAI research uses the hosted web_search tool with domain filters', async () => {
    const calls = mockFetch(() => ({ body: responsesBody }));
    await openaiAdapter.research!({ id: 'openai', model: 'gpt-6-luna', apiKey: KEY }, research);
    const body = JSON.parse(String(calls[0]?.init.body)) as { tools: Array<{ type: string; filters: { allowed_domains: string[] } }> };
    expect(body.tools[0]?.type).toBe('web_search');
    expect(body.tools[0]?.filters.allowed_domains).toEqual(['developer.mozilla.org']);
  });

  it('refuses redirects from providers', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(null, { status: 302, headers: { location: 'http://169.254.169.254/' } })));
    const error = await openaiCompatibleAdapter
      .complete({ id: 'openai-compatible', model: 'm', baseUrl: new URL('https://gw.example.com/v1') }, completion)
      .catch((e: unknown) => e);
    expect(isAppError(error) && error.code).toBe('UNSAFE_URL');
  });
});
