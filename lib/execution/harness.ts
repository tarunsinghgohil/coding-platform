/**
 * Test-harness source builders. These produce source text only — they never execute
 * anything. Execution happens in the sandboxed browser runner, in Judge0, or (for
 * repository fixtures) inside the test suite.
 *
 * Test `call` semantics (JavaScript / TypeScript / React / DOM):
 *  - A single expression, e.g. `sum([1, 2, 3])`, or
 *  - A function body (anything that does not parse as one expression), e.g.
 *      const c = createCounter(); c.increment(); return c.value();
 *  The value may be a Promise; it is awaited.
 *
 * Test `call` semantics (Python):
 *  - One or more lines; every line except the last is executed, the last line must be
 *    an expression whose value is the result.
 */

/**
 * Body for `new AsyncFunction(...JS_HARNESS_PARAMS, body)`. User code is evaluated
 * fresh for every test so state never leaks between tests. `transpiledTest` is the
 * output of `transpileTestCall`, which declares `__cf_test`.
 */
export function buildJsTestBody(transpiledUserCode: string, transpiledTest: string): string {
  return `${transpiledUserCode}\n;\n${transpiledTest}\nreturn await __cf_test();`;
}

export const JS_HARNESS_PARAMS = ['console', 'module', 'exports', 'require'] as const;

/** Python harness. Defines `__cf_run(user_code, call)` which returns a JSON string. */
export const PYTHON_HARNESS = String.raw`
import json, sys, io, math, traceback

def __cf_norm(v, depth=0):
    if depth > 50:
        return "[MaxDepth]"
    if v is None or isinstance(v, (bool, str)):
        return v
    if isinstance(v, int):
        return v if abs(v) < 2**53 else str(v)
    if isinstance(v, float):
        if math.isnan(v): return "NaN"
        if math.isinf(v): return "Infinity" if v > 0 else "-Infinity"
        return v
    if isinstance(v, (list, tuple)):
        return [__cf_norm(x, depth + 1) for x in v]
    if isinstance(v, (set, frozenset)):
        items = [__cf_norm(x, depth + 1) for x in v]
        try:
            return sorted(items, key=lambda x: json.dumps(x, sort_keys=True))
        except Exception:
            return items
    if isinstance(v, dict):
        return {str(k): __cf_norm(x, depth + 1) for k, x in v.items()}
    return repr(v)

def __cf_run(user_code, call):
    out = io.StringIO()
    old = sys.stdout
    sys.stdout = out
    try:
        ns = {"__name__": "__cf_solution__"}
        exec(compile(user_code, "solution.py", "exec"), ns)
        lines = call.strip().split("\n")
        if len(lines) > 1:
            exec(compile("\n".join(lines[:-1]), "test.py", "exec"), ns)
        value = eval(compile(lines[-1].strip(), "test.py", "eval"), ns)
        return json.dumps({"ok": True, "value": __cf_norm(value), "stdout": out.getvalue()[:10000]})
    except BaseException as e:
        tb = traceback.format_exception_only(type(e), e)
        return json.dumps({"ok": False, "error": "".join(tb).strip()[:4000], "stdout": out.getvalue()[:10000]})
    finally:
        sys.stdout = old
`;

export const RESULT_MARKER = '__CF_RESULT__';

/** Standalone Python program for remote (Judge0) execution of a single test. */
export function buildPythonProgram(userCode: string, call: string): string {
  return `${PYTHON_HARNESS}\nprint(${JSON.stringify(RESULT_MARKER)} + __cf_run(${JSON.stringify(userCode)}, ${JSON.stringify(call)}))\n`;
}

/**
 * Standalone Node.js program for remote (Judge0) execution of a single test.
 * `toJsonValueSource` is the source of a self-contained `toJsonValue` function.
 */
export function buildNodeProgram(transpiledUserCode: string, transpiledTest: string, toJsonValueSource: string): string {
  const body = buildJsTestBody(transpiledUserCode, transpiledTest);
  return `'use strict';
const toJsonValue = (${toJsonValueSource});
const __logs = [];
const __push = (...a) => __logs.push(a.map(String).join(' '));
const __console = { log: __push, info: __push, warn: __push, error: __push, debug: () => {} };
const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
(async () => {
  let payload;
  try {
    const fn = new AsyncFunction('console', 'module', 'exports', 'require', ${JSON.stringify(body)});
    const mod = { exports: {} };
    const value = await fn(__console, mod, mod.exports, () => { throw new Error('require is not available in this runner'); });
    payload = { ok: true, value: toJsonValue(value), stdout: __logs.join('\\n').slice(0, 10000) };
  } catch (e) {
    payload = { ok: false, error: String(e && e.name ? e.name + ': ' + e.message : e).slice(0, 4000), stdout: __logs.join('\\n').slice(0, 10000) };
  }
  process.stdout.write(${JSON.stringify(RESULT_MARKER)} + JSON.stringify(payload) + '\\n');
})();
`;
}
