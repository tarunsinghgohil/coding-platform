/**
 * Test-suite-only runner used to verify repository fixtures (canonical solutions must
 * pass every test). This executes trusted, repository-authored code inside the test
 * process; the application itself never does this — see docs/07-CODE-EXECUTION.md.
 */
import { spawnSync } from 'node:child_process';
import initSqlJs, { type SqlJsStatic } from 'sql.js';
import { compareStdout, compareValues, parseExpected, toJsonValue, type Json } from '@/lib/execution/compare';
import { buildJsTestBody, PYTHON_HARNESS } from '@/lib/execution/harness';
import { transpileTestCall, transpileUserCode } from '@/lib/execution/transpile';
import type { Evaluation, TestCase } from '@/lib/schemas/problem';

export interface NodeTestOutcome {
  id: string;
  passed: boolean;
  actual?: string;
  error?: string;
}

type AsyncFn = (...args: unknown[]) => Promise<unknown>;
const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor as new (...args: string[]) => AsyncFn;

function judge(test: TestCase, value: Json, evaluation: Evaluation): NodeTestOutcome {
  const expected = parseExpected(test.expected);
  if (!expected.ok) return { id: test.id, passed: false, error: expected.error };
  const comparator =
    evaluation.kind === 'function'
      ? evaluation.comparator
      : evaluation.kind === 'sql' && !evaluation.orderMatters
        ? 'unorderedArray'
        : 'deepEqual';
  return { id: test.id, passed: compareValues(value, expected.value, comparator), actual: JSON.stringify(value) };
}

export async function runJsTests(language: string, code: string, tests: TestCase[], evaluation: Evaluation): Promise<NodeTestOutcome[]> {
  const user = transpileUserCode(code, language);
  const out: NodeTestOutcome[] = [];
  for (const test of tests) {
    try {
      const body = buildJsTestBody(user, transpileTestCall(test.call ?? '', language));
      const fn = new AsyncFunction('console', 'module', 'exports', 'require', body);
      const mod = { exports: {} };
      const silent = { log() {}, info() {}, warn() {}, error() {}, debug() {} };
      const value = await Promise.race([
        fn(silent, mod, mod.exports, () => {
          throw new Error('require is not available');
        }),
        new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 5_000)),
      ]);
      out.push(judge(test, toJsonValue(value), evaluation));
    } catch (error) {
      out.push({ id: test.id, passed: false, error: error instanceof Error ? `${error.name}: ${error.message}` : String(error) });
    }
  }
  return out;
}

let sqlPromise: Promise<SqlJsStatic> | undefined;

export async function runSqlTests(query: string, tests: TestCase[], evaluation: Extract<Evaluation, { kind: 'sql' }>): Promise<NodeTestOutcome[]> {
  sqlPromise ??= initSqlJs();
  const SQL = await sqlPromise;
  return tests.map((test) => {
    const db = new SQL.Database();
    try {
      db.exec(evaluation.schemaSql);
      if (test.setupSql) db.exec(test.setupSql);
      const results = db.exec(query);
      const last = results.at(-1);
      return judge(test, toJsonValue(last ? last.values : []), evaluation);
    } catch (error) {
      return { id: test.id, passed: false, error: error instanceof Error ? error.message : String(error) };
    } finally {
      db.close();
    }
  });
}

const PYTHON_BIN = process.env.PYTHON ?? (process.platform === 'win32' ? 'python' : 'python3');

export function pythonAvailable(): boolean {
  const res = spawnSync(PYTHON_BIN, ['--version'], { encoding: 'utf8' });
  return res.status === 0;
}

export function runPythonTests(code: string, tests: TestCase[], evaluation: Evaluation): NodeTestOutcome[] {
  const program = `${PYTHON_HARNESS}
import json as __json, sys as __sys
__payload = __json.loads(__sys.stdin.read())
for __t in __payload["tests"]:
    __sys.__stdout__.write(__cf_run(__payload["code"], __t["call"]) + "\\n")
`;
  const res = spawnSync(PYTHON_BIN, ['-c', program], {
    input: JSON.stringify({ code, tests: tests.map((t) => ({ call: t.call ?? '' })) }),
    encoding: 'utf8',
    timeout: 30_000,
  });
  if (res.status !== 0) {
    return tests.map((t) => ({ id: t.id, passed: false, error: res.stderr || 'python failed' }));
  }
  const lines = res.stdout.trim().split(/\r?\n/);
  return tests.map((test, i) => {
    const raw = lines[i];
    if (!raw) return { id: test.id, passed: false, error: 'no output' };
    const parsed = JSON.parse(raw) as { ok: boolean; value?: Json; error?: string };
    if (!parsed.ok) return { id: test.id, passed: false, error: parsed.error };
    return judge(test, parsed.value ?? null, evaluation);
  });
}

export { compareStdout };
