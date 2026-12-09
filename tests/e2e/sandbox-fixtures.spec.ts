/**
 * Runs every built-in problem's canonical solution (must pass all tests) and starter code
 * (must fail at least one) through the REAL sandboxed runner in Chromium. This covers the
 * DOM, React and Python runners that the Node fixture suite cannot execute.
 */
import { expect, test, type Page } from '@playwright/test';
import { BUILTIN_PROBLEMS } from '../../content/problems';
import { judgeTest, type RawTestOutcome } from '../../lib/execution/judge';
import type { SandboxJob } from '../../lib/execution/sandbox-protocol';
import { transpileTestCall, transpileUserCode } from '../../lib/execution/transpile';
import { AuthoredProblemSchema, type ParsedAuthoredProblem } from '../../lib/schemas/problem';

const problems: ParsedAuthoredProblem[] = BUILTIN_PROBLEMS.map((p) => AuthoredProblemSchema.parse(p));

function buildJob(problem: ParsedAuthoredProblem, code: string): SandboxJob {
  const tests = [...problem.visibleTests, ...problem.hiddenTests];
  const ev = problem.evaluation;
  if (ev.kind === 'function' && problem.language === 'python') {
    return { kind: 'python', userCode: code, tests: tests.map((t) => ({ id: t.id, code: t.call ?? '' })), timeoutMs: 8_000 };
  }
  if (ev.kind === 'function') {
    return {
      kind: 'js',
      userCode: transpileUserCode(code, problem.language),
      tests: tests.map((t) => ({ id: t.id, code: transpileTestCall(t.call ?? '', problem.language) })),
      timeoutMs: 4_000,
    };
  }
  if (ev.kind === 'sql') {
    return { kind: 'sql', userCode: code, schemaSql: ev.schemaSql, tests: tests.map((t) => ({ id: t.id, setupSql: t.setupSql })), timeoutMs: 4_000 };
  }
  if (ev.kind === 'dom') {
    return {
      kind: 'dom',
      domMode: problem.language === 'css' ? 'css' : 'html',
      fixtureHtml: ev.fixtureHtml,
      userCode: code,
      tests: tests.map((t) => ({ id: t.id, code: transpileTestCall(t.call ?? '', 'javascript') })),
      timeoutMs: 4_000,
    };
  }
  if (ev.kind === 'react') {
    return {
      kind: 'react',
      userCode: transpileUserCode(code, 'react'),
      tests: tests.map((t) => ({ id: t.id, code: transpileTestCall(t.call ?? '', 'react') })),
      timeoutMs: 5_000,
    };
  }
  throw new Error(`unsupported ${ev.kind}`);
}

/** Create a fresh sandboxed runner iframe in the page and run one job through it. */
async function runInSandbox(page: Page, job: SandboxJob): Promise<Array<{ id: string } & RawTestOutcome>> {
  return page.evaluate(async (j) => {
    const iframe = document.createElement('iframe');
    iframe.setAttribute('sandbox', 'allow-scripts');
    iframe.style.cssText = 'position:fixed;left:-20000px;top:0;width:1024px;height:768px;border:0';
    iframe.src = '/sandbox/runner.html';
    const results: Array<Record<string, unknown>> = [];
    const done = new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('sandbox timeout')), 110_000);
      window.addEventListener('message', function onMessage(event) {
        if (event.source !== iframe.contentWindow) return;
        const data = event.data as { type: string; result?: Record<string, unknown>; infraError?: string };
        if (data.type === 'cf:ready') iframe.contentWindow?.postMessage({ type: 'cf:run', runId: 'r1', job: j }, '*');
        if (data.type === 'cf:test' && data.result) results.push(data.result);
        if (data.type === 'cf:done') {
          clearTimeout(timer);
          window.removeEventListener('message', onMessage);
          if (data.infraError) reject(new Error(data.infraError));
          else resolve();
        }
      });
    });
    document.body.appendChild(iframe);
    try {
      await done;
    } finally {
      iframe.remove();
    }
    return results as Array<{ id: string } & Record<string, unknown>>;
  }, job) as unknown as Promise<Array<{ id: string } & RawTestOutcome>>;
}

test.describe.configure({ mode: 'serial' });

let sandboxPage: Page;

test.beforeAll(async ({ browser }) => {
  // Keep the browser cache warm so the Pyodide CDN assets are not re-downloaded for every case.
  sandboxPage = await browser.newPage();
});

test.afterAll(async () => {
  await sandboxPage.close();
});

for (const problem of problems) {
  test(`${problem.language}/${problem.id}: solution passes, starter fails`, async () => {
    const page = sandboxPage;
    test.setTimeout(problem.language === 'python' ? 240_000 : 90_000);
    await page.goto('/');
    const tests = [...problem.visibleTests, ...problem.hiddenTests];

    const solutionRaw = await runInSandbox(page, buildJob(problem, problem.solution.code));
    const solutionFailures = tests
      .map((t) => judgeTest(t, solutionRaw.find((r) => r.id === t.id) ?? { ok: false, error: 'missing' }, problem.evaluation, 'visible'))
      .filter((r) => !r.passed)
      .map((r) => ({ id: r.id, message: r.message, expected: r.expected, actual: r.actual }));
    expect(solutionFailures, 'canonical solution should pass every test').toEqual([]);

    let starterRaw: Array<{ id: string } & RawTestOutcome> = [];
    try {
      starterRaw = await runInSandbox(page, buildJob(problem, problem.starterCode));
    } catch {
      return; // a starter that does not even compile clearly fails
    }
    const starterPasses = tests.every((t) => judgeTest(t, starterRaw.find((r) => r.id === t.id) ?? { ok: false }, problem.evaluation, 'visible').passed);
    expect(starterPasses, 'starter code must not pass every test').toBe(false);
  });
}
