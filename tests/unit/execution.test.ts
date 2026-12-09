import { describe, expect, it } from 'vitest';
import { canonicalJson, compareStdout, compareValues, toJsonValue } from '@/lib/execution/compare';
import { judgeTest } from '@/lib/execution/judge';
import { transpileTestCall, transpileUserCode, TranspileError } from '@/lib/execution/transpile';
import { summarize } from '@/lib/execution/types';
import { runJsTests } from '../helpers/node-runner';

describe('toJsonValue', () => {
  it('normalises special values', () => {
    expect(toJsonValue(undefined)).toBeNull();
    expect(toJsonValue(NaN)).toBe('NaN');
    expect(toJsonValue(-0)).toBe(0);
    expect(toJsonValue(BigInt(10))).toBe('10');
    expect(toJsonValue(new Map([['a', 1]]))).toEqual([['a', 1]]);
    expect(toJsonValue(new Set([1, 2]))).toEqual([1, 2]);
    expect(toJsonValue(new Date('2026-01-01T00:00:00Z'))).toBe('2026-01-01T00:00:00.000Z');
    expect(toJsonValue(new RangeError('bad'))).toBe('RangeError: bad');
    expect(toJsonValue(function named() {})).toBe('[Function named]');
  });

  it('handles circular structures', () => {
    const a: Record<string, unknown> = { x: 1 };
    a.self = a;
    expect(toJsonValue(a)).toEqual({ x: 1, self: '[Circular]' });
  });
});

describe('compareValues', () => {
  it('deep-compares with float tolerance', () => {
    expect(compareValues({ a: [1, 0.1 + 0.2] }, { a: [1, 0.3] })).toBe(true);
    expect(compareValues([1, 2], [2, 1])).toBe(false);
  });
  it('supports unordered arrays', () => {
    expect(compareValues([[2], [1]], [[1], [2]], 'unorderedArray')).toBe(true);
  });
  it('canonicalJson sorts keys', () => {
    expect(canonicalJson({ b: 1, a: 2 })).toBe('{"a":2,"b":1}');
  });
  it('compares stdout ignoring trailing whitespace', () => {
    expect(compareStdout('1 2 \r\n3\n\n', '1 2\n3')).toBe(true);
    expect(compareStdout('1 2', '1  2')).toBe(false);
  });
});

describe('test call semantics', () => {
  const ev = { kind: 'function' as const, entryPoint: 'f', comparator: 'deepEqual' as const };
  const code = 'function f(xs) { return xs.map((x) => x * 2); }';

  it('treats a single expression as the value, even with nested returns', async () => {
    const out = await runJsTests('javascript', code, [
      { id: 't1', description: 'expr', call: 'f([1, 2])', expected: '[2,4]' },
      { id: 't2', description: 'nested return', call: '[1, 2].map((x) => { return f([x])[0]; })', expected: '[2,4]' },
    ], ev);
    expect(out.every((o) => o.passed)).toBe(true);
  });

  it('treats statements as a function body (including try/catch)', async () => {
    const out = await runJsTests('javascript', code, [
      { id: 't1', description: 'body', call: 'const r = f([3]); return r[0];', expected: '6' },
      { id: 't2', description: 'try', call: 'try { null.x; } catch (e) { return e instanceof TypeError; }', expected: 'true' },
      { id: 't3', description: 'await', call: 'await Promise.resolve(f([1]))', expected: '[2]' },
    ], ev);
    expect(out).toEqual(expect.arrayContaining([expect.objectContaining({ passed: true })]));
    expect(out.every((o) => o.passed)).toBe(true);
  });

  it('isolates state between tests', async () => {
    const counter = 'let n = 0; function f() { n += 1; return n; }';
    const out = await runJsTests('javascript', counter, [
      { id: 'a', description: 'first', call: 'f()', expected: '1' },
      { id: 'b', description: 'second', call: 'f()', expected: '1' },
    ], ev);
    expect(out.every((o) => o.passed)).toBe(true);
  });

  it('transpiles TypeScript and reports syntax errors as TranspileError', () => {
    expect(transpileUserCode('const x: number = 1; export function f(): number { return x }', 'typescript')).toContain('exports.f');
    expect(() => transpileUserCode('function (', 'javascript')).toThrow(TranspileError);
    expect(transpileTestCall('render(<A />)', 'react')).toContain('React.createElement');
  });
});

describe('judgeTest', () => {
  const ev = { kind: 'function' as const, entryPoint: 'f', comparator: 'deepEqual' as const };
  const test = { id: 'h1', description: 'hidden', call: 'f()', expected: '42' };

  it('hides details of passing hidden tests', () => {
    const r = judgeTest(test, { ok: true, value: 42 }, ev, 'hidden');
    expect(r.passed).toBe(true);
    expect(r.expected).toBeUndefined();
    expect(r.input).toBeUndefined();
  });

  it('reports input, expected and actual for failures', () => {
    const r = judgeTest(test, { ok: true, value: 41 }, ev, 'visible');
    expect(r).toMatchObject({ status: 'failed', input: 'f()', expected: '42', actual: '41' });
  });

  it('maps timeouts and runtime errors', () => {
    expect(judgeTest(test, { ok: false, timeout: true }, ev, 'visible').status).toBe('timeout');
    expect(judgeTest(test, { ok: false, error: 'TypeError: x' }, ev, 'visible').status).toBe('error');
  });

  it('summarize derives the overall status', () => {
    const passed = judgeTest(test, { ok: true, value: 42 }, ev, 'visible');
    const failed = judgeTest(test, { ok: true, value: 1 }, ev, 'visible');
    expect(summarize([passed, passed], { mode: 'visible', evaluator: 'browser' }).status).toBe('passed');
    expect(summarize([passed, failed], { mode: 'visible', evaluator: 'browser' }).status).toBe('failed');
  });
});
