import { afterEach, describe, expect, it, vi } from 'vitest';
import { checkRateLimit, resetRateLimits } from '@/lib/security/rate-limit';
import { redact, redactString } from '@/lib/security/redact';
import { assertSafeBaseUrl, isPrivateAddress } from '@/lib/security/safe-url';
import { seal, unseal } from '@/lib/security/seal';
import { resetServerEnvCache } from '@/lib/server/env';

describe('redaction', () => {
  it('scrubs provider keys and auth headers from strings', () => {
    const text = 'key sk-abcdefghijklmnop1234 and AIzaSyA1234567890123456789012 and xai-abcdefghijk123 Bearer abc.def.ghi123';
    const out = redactString(text);
    expect(out).not.toMatch(/sk-abc|AIza|xai-abc|abc\.def/);
    expect(out).toContain('[REDACTED]');
  });
  it('scrubs explicit secrets and query keys', () => {
    expect(redactString('custom-secret-value here', ['custom-secret-value'])).toBe('[REDACTED] here');
    expect(redactString('https://x.test/?key=abc123&b=1')).toBe('https://x.test/?key=[REDACTED]&b=1');
  });
  it('redacts sensitive object fields recursively', () => {
    expect(redact({ apiKey: 'x', nested: { Authorization: 'y', ok: 'fine' }, sourceCode: 'secret code' })).toEqual({
      apiKey: '[REDACTED]',
      nested: { Authorization: '[REDACTED]', ok: 'fine' },
      sourceCode: '[REDACTED]',
    });
  });
});

describe('rate limiting', () => {
  afterEach(() => resetRateLimits());
  it('blocks after the limit within the window and recovers later', () => {
    const rule = { limit: 2, windowMs: 1_000 };
    expect(checkRateLimit('k', rule, 0).allowed).toBe(true);
    expect(checkRateLimit('k', rule, 10).allowed).toBe(true);
    const blocked = checkRateLimit('k', rule, 20);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
    expect(checkRateLimit('k', rule, 1_500).allowed).toBe(true);
  });
});

describe('SSRF guard', () => {
  it('detects private addresses', () => {
    for (const ip of ['127.0.0.1', '10.1.2.3', '172.16.0.1', '192.168.1.1', '169.254.169.254', '::1', 'fd00::1', '::ffff:127.0.0.1', '100.64.0.1']) {
      expect(isPrivateAddress(ip), ip).toBe(true);
    }
    for (const ip of ['8.8.8.8', '1.1.1.1', '2606:4700:4700::1111']) expect(isPrivateAddress(ip), ip).toBe(false);
  });

  it('rejects unsafe base URLs when private hosts are not allowed', async () => {
    const opts = { allowPrivate: false };
    await expect(assertSafeBaseUrl('http://example.com/v1', opts)).rejects.toThrow(/https/);
    await expect(assertSafeBaseUrl('https://127.0.0.1/v1', opts)).rejects.toThrow(/Private/);
    await expect(assertSafeBaseUrl('https://169.254.169.254/latest', opts)).rejects.toThrow(/Private/);
    await expect(assertSafeBaseUrl('https://localhost:8080/v1', opts)).rejects.toThrow(/Private/);
    await expect(assertSafeBaseUrl('https://user:pw@example.com/v1', opts)).rejects.toThrow(/credentials/);
    await expect(assertSafeBaseUrl('file:///etc/passwd', opts)).rejects.toThrow();
  });

  it('allows local http endpoints only in permissive (development) mode', async () => {
    await expect(assertSafeBaseUrl('http://localhost:11434/v1', { allowPrivate: true })).resolves.toBeInstanceOf(URL);
  });
});

describe('sealed hidden tests', () => {
  const material = {
    v: 1 as const,
    problemId: 'p1',
    hiddenTests: [{ id: 'h1', description: 'd', call: 'f()', expected: '1' }],
    solution: { code: 'function f(){return 1}', explanation: 'x', complexity: 'O(1)' },
  };

  it('round-trips and hides content', () => {
    const token = seal(material);
    expect(token).not.toContain('function f');
    expect(token).not.toContain('h1');
    expect(unseal(token, 'p1')).toEqual(material);
  });

  it('rejects tampering and problem-id swaps', () => {
    const token = seal(material);
    expect(() => unseal(token, 'other')).toThrow(/can no longer be opened/);
    const parts = token.split('.');
    parts[3] = `${parts[3]?.slice(0, -2)}AA`;
    expect(() => unseal(parts.join('.'), 'p1')).toThrow();
    expect(() => unseal('garbage', 'p1')).toThrow(/malformed/);
  });

  it('uses APP_SECRET when configured', () => {
    vi.stubEnv('APP_SECRET', 'x'.repeat(40));
    resetServerEnvCache();
    const token = seal(material);
    vi.stubEnv('APP_SECRET', 'y'.repeat(40));
    resetServerEnvCache();
    expect(() => unseal(token, 'p1')).toThrow();
    vi.unstubAllEnvs();
    resetServerEnvCache();
  });
});
