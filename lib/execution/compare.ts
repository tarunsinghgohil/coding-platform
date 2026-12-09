/**
 * Value normalisation and comparison shared by every runner (sandbox workers,
 * Judge0 harness post-processing and fixture verification).
 *
 * Results are reduced to JSON-compatible values so a test's `expected` field can
 * be a plain JSON string:
 *  - undefined → null, -0 → 0
 *  - NaN / ±Infinity → "NaN" / "Infinity" / "-Infinity"
 *  - bigint → decimal string
 *  - Map → array of [key, value] entries, Set → array of values
 *  - Date → ISO string, RegExp → its source string, Error → "Name: message"
 *  - functions → "[Function name]", circular references → "[Circular]"
 */
export type Json = null | boolean | number | string | Json[] | { [key: string]: Json };

export type Comparator = 'deepEqual' | 'unorderedArray';

const FLOAT_TOLERANCE = 1e-9;

export function toJsonValue(value: unknown, seen: WeakSet<object> = new WeakSet()): Json {
  if (value === undefined || value === null) return null;
  switch (typeof value) {
    case 'boolean':
    case 'string':
      return value;
    case 'number':
      if (Number.isNaN(value)) return 'NaN';
      if (value === Infinity) return 'Infinity';
      if (value === -Infinity) return '-Infinity';
      return Object.is(value, -0) ? 0 : value;
    case 'bigint':
      return value.toString();
    case 'function':
      return `[Function ${value.name || 'anonymous'}]`;
    case 'symbol':
      return value.toString();
    default:
      break;
  }
  const obj = value as object;
  if (seen.has(obj)) return '[Circular]';
  seen.add(obj);
  try {
    if (Array.isArray(obj)) return obj.map((v) => toJsonValue(v, seen));
    if (obj instanceof Map) return Array.from(obj.entries()).map(([k, v]) => [toJsonValue(k, seen), toJsonValue(v, seen)]);
    if (obj instanceof Set) return Array.from(obj.values()).map((v) => toJsonValue(v, seen));
    if (obj instanceof Date) return Number.isNaN(obj.getTime()) ? 'Invalid Date' : obj.toISOString();
    if (obj instanceof RegExp) return obj.toString();
    if (obj instanceof Error) return `${obj.name}: ${obj.message}`;
    if (ArrayBuffer.isView(obj) && !(obj instanceof DataView)) {
      return Array.from(obj as unknown as ArrayLike<number>).map((v) => toJsonValue(v, seen));
    }
    const out: Record<string, Json> = {};
    for (const key of Object.keys(obj)) {
      out[key] = toJsonValue((obj as Record<string, unknown>)[key], seen);
    }
    return out;
  } finally {
    seen.delete(obj);
  }
}

/** Deterministic JSON with sorted object keys — used for unordered comparison and display. */
export function canonicalJson(value: Json): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  const keys = Object.keys(value).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalJson(value[k] as Json)}`).join(',')}}`;
}

export function jsonEqual(a: Json, b: Json): boolean {
  if (typeof a === 'number' && typeof b === 'number') {
    if (a === b) return true;
    const scale = Math.max(1, Math.abs(a), Math.abs(b));
    return Math.abs(a - b) <= FLOAT_TOLERANCE * scale;
  }
  if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') return a === b;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((v, i) => jsonEqual(v, b[i] as Json));
  }
  const ao = a as Record<string, Json>;
  const bo = b as Record<string, Json>;
  const ak = Object.keys(ao);
  const bk = Object.keys(bo);
  if (ak.length !== bk.length) return false;
  return ak.every((k) => Object.prototype.hasOwnProperty.call(bo, k) && jsonEqual(ao[k] as Json, bo[k] as Json));
}

function sortForUnordered(value: Json): Json {
  if (!Array.isArray(value)) return value;
  return [...value].sort((x, y) => (canonicalJson(x) < canonicalJson(y) ? -1 : canonicalJson(x) > canonicalJson(y) ? 1 : 0));
}

export function compareValues(actual: Json, expected: Json, comparator: Comparator = 'deepEqual'): boolean {
  if (comparator === 'unorderedArray' && Array.isArray(actual) && Array.isArray(expected)) {
    return jsonEqual(sortForUnordered(actual), sortForUnordered(expected));
  }
  return jsonEqual(actual, expected);
}

export type ParsedExpected = { ok: true; value: Json } | { ok: false; error: string };

export function parseExpected(expected: string): ParsedExpected {
  try {
    return { ok: true, value: JSON.parse(expected) as Json };
  } catch {
    return { ok: false, error: `Test definition error: expected value is not valid JSON (${truncate(expected, 80)})` };
  }
}

export function formatJson(value: Json): string {
  return truncate(JSON.stringify(value) ?? 'null', 2_000);
}

export function truncate(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max)}… (${text.length - max} more chars)` : text;
}

/** Trailing-whitespace-insensitive comparison for stdout based tests. */
export function compareStdout(actual: string, expected: string): boolean {
  const norm = (s: string) =>
    s
      .replace(/\r\n/g, '\n')
      .split('\n')
      .map((line) => line.trimEnd())
      .join('\n')
      .trimEnd();
  return norm(actual) === norm(expected);
}
