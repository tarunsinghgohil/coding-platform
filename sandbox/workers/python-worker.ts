/**
 * Pyodide worker. Loads the Python runtime once, then evaluates tests one at a time.
 * Runs inside the sandboxed runner iframe; the runner terminates and recreates it on timeout.
 */
import { PYTHON_HARNESS } from '../../lib/execution/harness';

declare const __PYODIDE_INDEX_URL__: string;

interface PyodideApi {
  runPython(code: string): unknown;
  globals: { get(name: string): (...args: unknown[]) => string };
}
interface WorkerScope {
  postMessage(message: unknown): void;
  importScripts(...urls: string[]): void;
  loadPyodide(options: { indexURL: string; stdout?: (s: string) => void; stderr?: (s: string) => void }): Promise<PyodideApi>;
  onmessage: ((event: MessageEvent<{ userCode: string; call: string }>) => void) | null;
}
const scope = self as unknown as WorkerScope;

let ready: Promise<PyodideApi> | undefined;

async function load(): Promise<PyodideApi> {
  scope.importScripts(`${__PYODIDE_INDEX_URL__}pyodide.js`);
  const py = await scope.loadPyodide({ indexURL: __PYODIDE_INDEX_URL__, stdout: () => {}, stderr: () => {} });
  py.runPython(PYTHON_HARNESS);
  return py;
}

ready = load();
ready.then(
  () => scope.postMessage({ type: 'ready' }),
  (error: unknown) => scope.postMessage({ type: 'load-error', error: error instanceof Error ? error.message : String(error) }),
);

scope.onmessage = async (event) => {
  const started = performance.now();
  try {
    const py = await (ready ??= load());
    const run = py.globals.get('__cf_run');
    const raw = run(event.data.userCode, event.data.call);
    const parsed = JSON.parse(raw) as { ok: boolean; value?: unknown; error?: string; stdout?: string };
    scope.postMessage({ type: 'result', ...parsed, durationMs: performance.now() - started });
  } catch (error) {
    scope.postMessage({
      type: 'result',
      ok: false,
      error: error instanceof Error ? error.message : String(error),
      durationMs: performance.now() - started,
    });
  }
};
