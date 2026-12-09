/**
 * Sandboxed runner. Served from /sandbox/runner.html and embedded with
 * `sandbox="allow-scripts"` (no allow-same-origin), so it runs in an opaque origin with
 * no access to the app's cookies, storage or DOM. Compute-bound languages run in
 * dedicated workers that are terminated by a watchdog; DOM/React tests run in this
 * document, and the parent destroys the whole iframe if it stops responding.
 */
import type { ParentToSandbox, SandboxJob, SandboxPreview, SandboxTest, SandboxTestResult } from '../lib/execution/sandbox-protocol';
import { toJsonValue, truncate } from '../lib/execution/compare';
import { buildJsTestBody } from '../lib/execution/harness';
import { $, $$, createFireEvent, createWaitFor, rect, screen, sleep, style } from './testing';

declare const __JS_WORKER_SRC__: string;
declare const __PY_WORKER_SRC__: string;
declare const __SQL_WORKER_SRC__: string;

interface ReactGlobals {
  React: {
    createElement: (type: unknown, props?: unknown) => unknown;
    act: (cb: () => unknown) => Promise<unknown> | unknown;
  };
  ReactDOMClient: {
    createRoot: (
      el: Element,
      options?: { onUncaughtError?: (e: unknown) => void; onCaughtError?: (e: unknown) => void },
    ) => { render(node: unknown): void; unmount(): void };
  };
}

const ASSET_BASE = new URL('/', location.href).href;
const LOAD_TIMEOUT_MS = 90_000;

function post(message: unknown) {
  window.parent.postMessage(message, '*');
}

function blobWorker(source: string): Worker {
  const url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }));
  const worker = new Worker(url);
  URL.revokeObjectURL(url);
  return worker;
}

function errorText(error: unknown): string {
  if (error instanceof Error) return `${error.name}: ${error.message}`;
  return String(error);
}

/** Send one message to a worker and wait for the next reply, with a watchdog. */
function ask<T>(worker: Worker, message: unknown, timeoutMs: number): Promise<{ timeout: true } | { timeout: false; data: T }> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      cleanup();
      resolve({ timeout: true });
    }, timeoutMs);
    const onMessage = (event: MessageEvent<T>) => {
      cleanup();
      resolve({ timeout: false, data: event.data });
    };
    const onError = (event: ErrorEvent) => {
      event.preventDefault();
      cleanup();
      resolve({ timeout: false, data: { ok: false, error: event.message || 'Worker error' } as T });
    };
    function cleanup() {
      clearTimeout(timer);
      worker.removeEventListener('message', onMessage);
      worker.removeEventListener('error', onError);
    }
    worker.addEventListener('message', onMessage);
    worker.addEventListener('error', onError);
    worker.postMessage(message);
  });
}

type WorkerReply = Omit<SandboxTestResult, 'id'>;

function timeoutResult(id: string, timeoutMs: number): SandboxTestResult {
  return { id, ok: false, timeout: true, error: `Timed out after ${timeoutMs} ms (infinite loop or very slow code?)` };
}

// ---------------------------------------------------------------- JavaScript / TypeScript

async function runJs(job: SandboxJob, report: (r: SandboxTestResult) => void) {
  for (const test of job.tests) {
    const worker = blobWorker(__JS_WORKER_SRC__);
    const reply = await ask<WorkerReply>(worker, { userCode: job.userCode, testCode: test.code ?? '' }, job.timeoutMs);
    worker.terminate();
    report(reply.timeout ? timeoutResult(test.id, job.timeoutMs) : { ...reply.data, id: test.id });
  }
}

// ---------------------------------------------------------------- Python (Pyodide)

let pyWorker: Worker | undefined;
let pyReady: Promise<void> | undefined;

function startPython(onStatus: (m: string) => void): Promise<void> {
  if (pyWorker && pyReady) return pyReady;
  onStatus('Loading Python runtime (first run can take a few seconds)…');
  const worker = blobWorker(__PY_WORKER_SRC__);
  pyWorker = worker;
  pyReady = new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Python runtime did not load in time')), LOAD_TIMEOUT_MS);
    worker.addEventListener('message', function onReady(event: MessageEvent<{ type: string; error?: string }>) {
      if (event.data.type === 'ready') {
        clearTimeout(timer);
        worker.removeEventListener('message', onReady);
        resolve();
      } else if (event.data.type === 'load-error') {
        clearTimeout(timer);
        reject(new Error(`Python runtime failed to load: ${event.data.error ?? 'unknown error'}`));
      }
    });
  });
  pyReady.catch(() => resetPython());
  return pyReady;
}

function resetPython() {
  pyWorker?.terminate();
  pyWorker = undefined;
  pyReady = undefined;
}

async function runPython(job: SandboxJob, report: (r: SandboxTestResult) => void, onStatus: (m: string) => void) {
  for (const test of job.tests) {
    await startPython(onStatus);
    const worker = pyWorker as Worker;
    const reply = await ask<WorkerReply & { type: string }>(worker, { userCode: job.userCode, call: test.code ?? '' }, job.timeoutMs);
    if (reply.timeout) {
      resetPython();
      report(timeoutResult(test.id, job.timeoutMs));
    } else {
      const { type: _type, ...rest } = reply.data;
      void _type;
      report({ ...rest, id: test.id });
    }
  }
}

// ---------------------------------------------------------------- SQL (sql.js)

let sqlWorker: Worker | undefined;

async function runSql(job: SandboxJob, report: (r: SandboxTestResult) => void) {
  for (const test of job.tests) {
    sqlWorker ??= blobWorker(__SQL_WORKER_SRC__);
    const reply = await ask<WorkerReply>(
      sqlWorker,
      { base: `${ASSET_BASE}vendor/sql/`, schemaSql: job.schemaSql ?? '', setupSql: test.setupSql, query: job.userCode },
      // The first test also loads the wasm binary.
      test === job.tests[0] ? job.timeoutMs + 10_000 : job.timeoutMs,
    );
    if (reply.timeout) {
      sqlWorker.terminate();
      sqlWorker = undefined;
      report(timeoutResult(test.id, job.timeoutMs));
    } else {
      report({ ...reply.data, id: test.id });
    }
  }
}

// ---------------------------------------------------------------- DOM + React

let reactLoaded: Promise<ReactGlobals> | undefined;

function loadReact(): Promise<ReactGlobals> {
  reactLoaded ??= new Promise<ReactGlobals>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = `${ASSET_BASE}vendor/react-runtime.js`;
    script.onload = () => {
      (globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
      resolve(globalThis as unknown as ReactGlobals);
    };
    script.onerror = () => reject(new Error('Could not load the React runtime'));
    document.head.appendChild(script);
  });
  return reactLoaded;
}

function setUserStyle(css: string) {
  let el = document.getElementById('cf-user-style');
  if (!el) {
    el = document.createElement('style');
    el.id = 'cf-user-style';
    document.head.appendChild(el);
  }
  el.textContent = css;
}

function renderMarkup(markup: string) {
  const parsed = new DOMParser().parseFromString(markup, 'text/html');
  parsed.querySelectorAll('script').forEach((s) => s.remove());
  const styles = Array.from(parsed.querySelectorAll('style'))
    .map((s) => s.textContent ?? '')
    .join('\n');
  parsed.querySelectorAll('style').forEach((s) => s.remove());
  setUserStyle(styles);
  document.body.replaceChildren(...Array.from(parsed.body.childNodes).map((n) => document.importNode(n, true)));
}

function prepareDom(job: { domMode?: 'html' | 'css'; userCode: string; fixtureHtml?: string }) {
  if (job.domMode === 'css') {
    setUserStyle(job.userCode);
    renderMarkup(job.fixtureHtml ?? '');
    setUserStyle(job.userCode);
  } else {
    renderMarkup(job.userCode);
  }
}

/** Capture console output and uncaught errors while a DOM/React test runs. */
function captureEnvironment() {
  const logs: string[] = [];
  const errors: unknown[] = [];
  const original = { log: console.log, info: console.info, warn: console.warn, error: console.error };
  const push = (prefix: string) => (...args: unknown[]) => {
    if (logs.join('\n').length < 10_000) {
      logs.push(prefix + args.map((a) => (typeof a === 'string' ? a : JSON.stringify(toJsonValue(a)))).join(' '));
    }
  };
  console.log = push('');
  console.info = push('');
  console.warn = push('[warn] ');
  console.error = push('[error] ');
  const onError = (event: ErrorEvent) => {
    event.preventDefault();
    errors.push(event.error ?? event.message);
  };
  const onRejection = (event: PromiseRejectionEvent) => {
    event.preventDefault();
    errors.push(event.reason);
  };
  window.addEventListener('error', onError);
  window.addEventListener('unhandledrejection', onRejection);
  return {
    logs,
    errors,
    restore() {
      Object.assign(console, original);
      window.removeEventListener('error', onError);
      window.removeEventListener('unhandledrejection', onRejection);
    },
  };
}

type AsyncFn = (...args: unknown[]) => Promise<unknown>;
const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor as new (...args: string[]) => AsyncFn;

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T | typeof TIMEOUT> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<typeof TIMEOUT>((resolve) => {
    timer = setTimeout(() => resolve(TIMEOUT), ms);
  });
  try {
    return await Promise.race([promise, timeout]);
  } finally {
    clearTimeout(timer);
  }
}
const TIMEOUT = Symbol('timeout');

interface DomEnv {
  params: string[];
  args: unknown[];
  cleanup: () => void;
}

async function reactEnv(errors: unknown[]): Promise<DomEnv> {
  const { React, ReactDOMClient } = await loadReact();
  let root: { render(node: unknown): void; unmount(): void } | undefined;
  const syncAct = (cb: () => void) => {
    void React.act(cb);
    if (errors.length) throw errors.shift();
  };
  const asyncAct = async (cb: () => Promise<void>) => {
    await React.act(cb);
    if (errors.length) throw errors.shift();
  };
  const render = (element: unknown) => {
    if (root) syncAct(() => root?.unmount());
    document.body.replaceChildren();
    const container = document.createElement('div');
    document.body.appendChild(container);
    root = ReactDOMClient.createRoot(container, {
      onUncaughtError: (e) => errors.push(e),
      onCaughtError: (e) => errors.push(e),
    });
    syncAct(() => root?.render(element));
    return { container };
  };
  const requireShim = (name: string) => {
    if (name === 'react') return React;
    throw new Error(`Cannot import "${name}": only 'react' is available in this runner`);
  };
  const actForUser = (cb: () => unknown) => React.act(cb);
  return {
    params: ['React', 'render', 'screen', 'fireEvent', 'waitFor', 'sleep', 'act', '$', '$$', 'style', 'rect', 'document', 'window', '__require'],
    args: [React, render, screen, createFireEvent(syncAct), createWaitFor(asyncAct), sleep, actForUser, $, $$, style, rect, document, window, requireShim],
    cleanup: () => {
      try {
        if (root) void React.act(() => root?.unmount());
      } catch {
        // ignore unmount errors from broken components
      }
      root = undefined;
    },
  };
}

function plainDomEnv(): DomEnv {
  const syncAct = (cb: () => void) => cb();
  const asyncAct = async (cb: () => Promise<void>) => cb();
  return {
    params: ['screen', 'fireEvent', 'waitFor', 'sleep', '$', '$$', 'style', 'rect', 'document', 'window', '__require'],
    args: [screen, createFireEvent(syncAct), createWaitFor(asyncAct), sleep, $, $$, style, rect, document, window, () => {
      throw new Error('Modules are not available in DOM tests');
    }],
    cleanup: () => undefined,
  };
}

async function runDomLike(job: SandboxJob, report: (r: SandboxTestResult) => void) {
  for (const test of job.tests) {
    report(await runDomTest(job, test));
  }
}

async function runDomTest(job: SandboxJob, test: SandboxTest): Promise<SandboxTestResult> {
  const capture = captureEnvironment();
  const started = performance.now();
  let env: DomEnv | undefined;
  try {
    if (job.kind === 'dom') prepareDom(job);
    env = job.kind === 'react' ? await reactEnv(capture.errors) : plainDomEnv();
    const body =
      job.kind === 'react'
        ? buildJsTestBody(job.userCode, test.code ?? '')
        : `${test.code ?? ''}\nreturn await __cf_test();`;
    const fn = new AsyncFunction('console', 'module', 'exports', 'require', ...env.params, body);
    const mod = { exports: {} };
    const requireFn = env.args[env.args.length - 1];
    const result = await withTimeout(fn(console, mod, mod.exports, requireFn, ...env.args), job.timeoutMs);
    if (result === TIMEOUT) return { ...timeoutResult(test.id, job.timeoutMs), stdout: capture.logs.join('\n') };
    if (capture.errors.length) throw capture.errors[0];
    return { id: test.id, ok: true, value: toJsonValue(result), stdout: truncate(capture.logs.join('\n'), 10_000), durationMs: performance.now() - started };
  } catch (error) {
    return { id: test.id, ok: false, error: errorText(error), stdout: truncate(capture.logs.join('\n'), 10_000), durationMs: performance.now() - started };
  } finally {
    env?.cleanup();
    capture.restore();
  }
}

// ---------------------------------------------------------------- Preview

let previewRoot: { render(node: unknown): void; unmount(): void } | undefined;

async function showPreview(preview: SandboxPreview) {
  try {
    previewRoot?.unmount();
  } catch {
    // ignore errors from a previously broken component
  }
  previewRoot = undefined;
  try {
    if (preview.kind === 'html') return renderMarkup(preview.userCode);
    if (preview.kind === 'css') return prepareDom({ domMode: 'css', userCode: preview.userCode, fixtureHtml: preview.fixtureHtml });
    const { React, ReactDOMClient } = await loadReact();
    (globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = false;
    const name = preview.component ?? 'App';
    const body = `${preview.userCode}\n;return typeof ${name} !== 'undefined' ? ${name} : (module.exports.default || module.exports.${name});`;
    const factory = new Function('module', 'exports', 'require', 'React', body) as (...args: unknown[]) => unknown;
    const mod = { exports: {} as Record<string, unknown> };
    const Component = factory(mod, mod.exports, (n: string) => (n === 'react' ? React : undefined), React);
    if (typeof Component !== 'function') throw new Error(`Component "${name}" was not found`);
    document.body.replaceChildren();
    setUserStyle('body{font-family:system-ui,sans-serif;margin:16px}');
    const container = document.createElement('div');
    document.body.appendChild(container);
    previewRoot = ReactDOMClient.createRoot(container, {
      onUncaughtError: (e) => post({ type: 'cf:preview-error', message: errorText(e) }),
    });
    previewRoot.render(React.createElement(Component));
  } catch (error) {
    post({ type: 'cf:preview-error', message: errorText(error) });
  }
}

// ---------------------------------------------------------------- Message loop

// Keep links from navigating the runner away.
window.addEventListener('click', (event) => {
  const anchor = (event.target as Element | null)?.closest?.('a[href]');
  if (anchor && !anchor.getAttribute('href')?.startsWith('#')) event.preventDefault();
});

let busy = Promise.resolve();

window.addEventListener('message', (event: MessageEvent<ParentToSandbox>) => {
  if (event.source !== window.parent) return;
  const data = event.data;
  if (!data || typeof data !== 'object') return;
  if (data.type === 'cf:preview') {
    void showPreview(data.preview);
    return;
  }
  if (data.type !== 'cf:run') return;
  const { runId, job } = data;
  busy = busy.then(async () => {
    const report = (result: SandboxTestResult) => post({ type: 'cf:test', runId, result });
    const status = (message: string) => post({ type: 'cf:status', runId, message });
    try {
      if (job.kind === 'js') await runJs(job, report);
      else if (job.kind === 'python') await runPython(job, report, status);
      else if (job.kind === 'sql') await runSql(job, report);
      else await runDomLike(job, report);
      post({ type: 'cf:done', runId });
    } catch (error) {
      post({ type: 'cf:done', runId, infraError: errorText(error) });
    }
  });
});

post({ type: 'cf:ready' });
