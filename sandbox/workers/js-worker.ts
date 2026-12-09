/**
 * Dedicated worker that evaluates one JavaScript test. It is created from a blob URL
 * inside the sandboxed (opaque-origin) runner iframe, so learner code has no access to
 * the application origin, its storage or its cookies. The runner terminates the worker
 * when the watchdog fires.
 */
import { toJsonValue, truncate } from '../../lib/execution/compare';
import { buildJsTestBody } from '../../lib/execution/harness';

interface WorkerScope {
  postMessage(message: unknown): void;
  onmessage: ((event: MessageEvent<{ userCode: string; testCode: string }>) => void) | null;
}
const scope = self as unknown as WorkerScope;

const MAX_LOG = 10_000;

function format(value: unknown): string {
  if (typeof value === 'string') return value;
  try {
    return JSON.stringify(toJsonValue(value));
  } catch {
    return String(value);
  }
}

function describeError(error: unknown): string {
  if (error instanceof Error) {
    const stackLine = error.stack?.split('\n').find((l) => /<anonymous>:\d+/.test(l));
    const where = stackLine?.match(/<anonymous>:(\d+):(\d+)/);
    return `${error.name}: ${error.message}${where ? ` (line ${Number(where[1]) - 2})` : ''}`;
  }
  return `Thrown value: ${format(error)}`;
}

type AsyncFn = (...args: unknown[]) => Promise<unknown>;
const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor as new (...args: string[]) => AsyncFn;

scope.onmessage = async (event) => {
  const { userCode, testCode } = event.data;
  const logs: string[] = [];
  const push = (prefix: string) => (...args: unknown[]) => {
    if (logs.join('\n').length < MAX_LOG) logs.push(prefix + args.map(format).join(' '));
  };
  const consoleShim = {
    log: push(''),
    info: push(''),
    debug: push(''),
    warn: push('[warn] '),
    error: push('[error] '),
    table: push(''),
  };
  const started = performance.now();
  const stdout = () => truncate(logs.join('\n'), MAX_LOG);
  try {
    const fn = new AsyncFunction('console', 'module', 'exports', 'require', buildJsTestBody(userCode, testCode));
    const mod = { exports: {} };
    const value = await fn(consoleShim, mod, mod.exports, (name: string) => {
      throw new Error(`Cannot import "${name}": modules are not available in this runner`);
    });
    scope.postMessage({ ok: true, value: toJsonValue(value), stdout: stdout(), durationMs: performance.now() - started });
  } catch (error) {
    scope.postMessage({ ok: false, error: describeError(error), stdout: stdout(), durationMs: performance.now() - started });
  }
};
