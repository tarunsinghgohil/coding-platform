import { defineProblems } from './define';

export default defineProblems([
  {
    id: 'ts-generics-latest-by',
    title: 'Most Recent Entry Picker',
    language: 'typescript',
    topics: ['generics', 'functions'],
    difficulty: 'easy',
    statement: `An activity feed stores many kinds of records: comments, deployments, log lines. You need one reusable helper that finds the most recent record, whatever its shape.

Write a generic function \`latestBy<T>(items, getTime)\` that returns the item for which \`getTime(item)\` is the **largest** number.

- If \`items\` is empty, return \`undefined\`.
- If several items share the largest time, return the **first** of them.
- Call \`getTime\` exactly once per item.
- Do not modify \`items\`.

The return type must be \`T | undefined\`, so callers keep their precise item type.`,
    objectives: [
      'Declare a generic type parameter and use it in parameters and return type',
      'Accept a callback typed in terms of the generic parameter',
      'Handle empty input without inventing a fake value',
    ],
    inputOutput: 'latestBy<T>(items: readonly T[], getTime: (item: T) => number): T | undefined',
    constraints: ['0 <= items.length <= 10^5', 'getTime always returns a finite number', 'Items may be falsy values such as 0 or ""'],
    examples: [
      {
        input: "latestBy([{ id: 'a', at: 5 }, { id: 'b', at: 9 }], (e) => e.at)",
        output: "{ id: 'b', at: 9 }",
      },
      {
        input: "latestBy(['hi', 'hello', 'hey'], (s) => s.length)",
        output: "'hello'",
        explanation: 'Any numeric key works; here the longest string wins.',
      },
      { input: 'latestBy([], (n: number) => n)', output: 'undefined' },
    ],
    starterCode: `function latestBy<T>(items: readonly T[], getTime: (item: T) => number): T | undefined {
  // TODO: return the item with the largest getTime(item)
  return undefined;
}
`,
    evaluation: { kind: 'function', entryPoint: 'latestBy', comparator: 'deepEqual' },
    visibleTests: [
      {
        id: 'v1',
        description: 'picks the object with the largest timestamp',
        call: "latestBy([{ id: 'a', at: 5 }, { id: 'b', at: 9 }, { id: 'c', at: 2 }], (e) => e.at)",
        expected: '{"id":"b","at":9}',
      },
      {
        id: 'v2',
        description: 'returns undefined for an empty list',
        call: 'latestBy([], (x: number) => x)',
        expected: 'null',
      },
      {
        id: 'v3',
        description: 'works with any item type',
        call: "latestBy(['hi', 'hello', 'hey'], (s) => s.length)",
        expected: '"hello"',
      },
    ],
    hiddenTests: [
      {
        id: 'h1',
        description: 'ties keep the first item',
        call: "latestBy([{ id: 'x', at: 3 }, { id: 'y', at: 3 }], (e) => e.at)!.id",
        expected: '"x"',
      },
      {
        id: 'h2',
        description: 'handles negative times',
        call: 'latestBy([-5, -1, -9], (n) => n)',
        expected: '-1',
      },
      {
        id: 'h3',
        description: 'falsy items are valid results',
        call: 'latestBy([0, -3], (n) => n)',
        expected: '0',
      },
      {
        id: 'h4',
        description: 'works with parsed dates',
        call: "latestBy(['2024-03-01', '2024-11-15', '2023-12-31'], (d) => Date.parse(d))",
        expected: '"2024-11-15"',
      },
      {
        id: 'h5',
        description: 'calls getTime once per item',
        call: 'let calls = 0; latestBy([1, 2, 3, 4], (n) => { calls++; return n; }); return calls;',
        expected: '4',
      },
      {
        id: 'h6',
        description: 'single item is returned',
        call: 'latestBy([{ v: 1 }], () => 0)',
        expected: '{"v":1}',
      },
      {
        id: 'h7',
        description: 'does not reorder the input',
        call: 'const xs = [3, 1, 2]; const top = latestBy(xs, (n) => n); return [top, xs];',
        expected: '[3,[3,1,2]]',
      },
    ],
    hints: [
      'Walk the array once, remembering the best item seen so far and its time.',
      'Only replace the current best when the new time is strictly greater — that keeps the first item on ties.',
      'Do not test "is there a best yet?" with a truthiness check: `0` and `""` are valid items. Track a separate flag or index instead.',
    ],
    solution: {
      code: `function latestBy<T>(items: readonly T[], getTime: (item: T) => number): T | undefined {
  let bestIndex = -1;
  let bestTime = -Infinity;
  for (let i = 0; i < items.length; i++) {
    const time = getTime(items[i]);
    if (bestIndex === -1 || time > bestTime) {
      bestIndex = i;
      bestTime = time;
    }
  }
  return bestIndex === -1 ? undefined : items[bestIndex];
}
`,
      explanation:
        'The type parameter `T` links the array element type, the callback parameter and the return type, so callers get back exactly the type they passed in. A single pass tracks the index of the best item; using an index (rather than the item itself) avoids confusing falsy items with "nothing found yet". The strict `>` keeps the earliest item when times tie.',
      complexity: 'O(n) time, O(1) extra space',
    },
    commonMistakes: [
      'Returning `any` or `unknown` instead of `T | undefined`',
      'Using `if (!best)` so items like `0` are skipped',
      'Using `>=`, which returns the last tied item',
      'Sorting the input array in place',
    ],
    estimatedMinutes: 10,
  },
  {
    id: 'ts-generics-selective-store',
    title: 'Selective Subscription Store',
    language: 'typescript',
    topics: ['generics', 'closures', 'state-management'],
    difficulty: 'hard',
    statement: `Build a tiny state container whose subscribers are only notified when the slice of state they care about changes.

Write \`createStore<S extends object>(initial: S)\` that returns an object with:

- \`getState(): S\` — the current state.
- \`setState(update)\` — \`update\` is either a partial object or a function \`(current: S) => Partial<S>\`. The result is **shallow-merged** into a **new** state object; the previous state object must never be mutated.
- \`subscribe<V>(selector, listener)\` — \`selector: (state: S) => V\` picks a slice, \`listener: (next: V, prev: V) => void\` is called after a \`setState\` **only if** the selected value changed according to \`Object.is\`. Returns an \`unsubscribe\` function.

Details:

- Each subscription remembers the value it last saw, starting with the value selected at subscribe time. \`prev\` is that remembered value.
- Listeners run in subscription order.
- If a listener unsubscribes another subscription during a notification, the removed subscription must **not** be called afterwards, not even in the same notification pass.`,
    objectives: [
      'Use a generic type parameter for the store state and a per-method generic for selectors',
      'Accept a union of a value or an updater function',
      'Implement change detection with Object.is',
      'Keep subscriptions safe while the listener list changes mid-iteration',
    ],
    inputOutput: `createStore<S extends object>(initial: S) => {
  getState(): S;
  setState(update: Partial<S> | ((current: S) => Partial<S>)): void;
  subscribe<V>(selector: (state: S) => V, listener: (next: V, prev: V) => void): () => void;
}`,
    constraints: ['Shallow merge only — nested objects are replaced, not merged', 'Never mutate a state object after it has been returned by getState'],
    examples: [
      {
        input: "const s = createStore({ count: 0, user: 'ana' }); s.setState({ count: 1 }); s.getState()",
        output: "{ count: 1, user: 'ana' }",
      },
      {
        input: 'const s = createStore({ count: 0 }); s.subscribe((st) => st.count, (n, p) => log(n, p)); s.setState({ count: 3 });',
        output: 'log is called once with (3, 0)',
        explanation: 'Updates that leave the selected value unchanged do not call the listener.',
      },
    ],
    starterCode: `function createStore<S extends object>(initial: S) {
  // TODO: hold the state, merge updates and notify subscribers
  return {
    getState(): S {
      return initial;
    },
    setState(update: Partial<S> | ((current: S) => Partial<S>)): void {},
    subscribe<V>(selector: (state: S) => V, listener: (next: V, prev: V) => void): () => void {
      return () => {};
    },
  };
}
`,
    evaluation: { kind: 'function', entryPoint: 'createStore', comparator: 'deepEqual' },
    visibleTests: [
      {
        id: 'v1',
        description: 'setState shallow-merges a partial object',
        call: "const s = createStore({ count: 0, user: 'ana' }); s.setState({ count: 1 }); return s.getState();",
        expected: '{"count":1,"user":"ana"}',
      },
      {
        id: 'v2',
        description: 'setState accepts an updater function',
        call: 'const s = createStore({ count: 2 }); s.setState((st) => ({ count: st.count * 5 })); return s.getState().count;',
        expected: '10',
      },
      {
        id: 'v3',
        description: 'listener receives next and prev selected values',
        call: "const s = createStore({ count: 0, label: 'x' }); const seen: number[][] = []; s.subscribe((st) => st.count, (n, p) => { seen.push([n, p]); }); s.setState({ count: 3 }); return seen;",
        expected: '[[3,0]]',
      },
    ],
    hiddenTests: [
      {
        id: 'h1',
        description: 'listener is skipped when its slice is unchanged',
        call: "let calls = 0; const s = createStore({ count: 0, label: 'x' }); s.subscribe((st) => st.count, () => { calls++; }); s.setState({ label: 'y' }); s.setState({ count: 0 }); return calls;",
        expected: '0',
      },
      {
        id: 'h2',
        description: 'unsubscribe stops notifications',
        call: 'let calls = 0; const s = createStore({ n: 0 }); const off = s.subscribe((st) => st.n, () => { calls++; }); s.setState({ n: 1 }); off(); s.setState({ n: 2 }); return calls;',
        expected: '1',
      },
      {
        id: 'h3',
        description: 'previous state objects are never mutated',
        call: 'const s = createStore({ a: 1, b: 2 }); const before = s.getState(); s.setState({ a: 9 }); return [before, s.getState(), before !== s.getState()];',
        expected: '[{"a":1,"b":2},{"a":9,"b":2},true]',
      },
      {
        id: 'h4',
        description: 'each subscriber tracks its own slice, in subscription order',
        call: "const s = createStore({ a: 1, b: 1 }); const log: string[] = []; s.subscribe((st) => st.a, (n) => { log.push('a' + n); }); s.subscribe((st) => st.b, (n) => { log.push('b' + n); }); s.setState({ b: 2 }); s.setState({ a: 5, b: 3 }); return log;",
        expected: '["b2","a5","b3"]',
      },
      {
        id: 'h5',
        description: 'prev is the last value the subscriber saw',
        call: "const s = createStore({ v: 'x' }); const seen: string[] = []; s.subscribe((st) => st.v, (n, p) => { seen.push(p + '>' + n); }); s.setState({ v: 'y' }); s.setState({ v: 'y' }); s.setState({ v: 'z' }); return seen;",
        expected: '["x>y","y>z"]',
      },
      {
        id: 'h6',
        description: 'a subscription removed mid-notification is not called',
        call: "const s = createStore({ n: 0 }); const log: string[] = []; let offB = () => {}; s.subscribe((st) => st.n, () => { log.push('A'); offB(); }); offB = s.subscribe((st) => st.n, () => { log.push('B'); }); s.setState({ n: 1 }); s.setState({ n: 2 }); return log;",
        expected: '["A","A"]',
      },
      {
        id: 'h7',
        description: 'change detection uses Object.is (NaN equals NaN)',
        call: 'const s = createStore({ ratio: NaN }); let calls = 0; s.subscribe((st) => st.ratio, () => { calls++; }); s.setState({ ratio: NaN }); s.setState({ ratio: 0.5 }); return calls;',
        expected: '1',
      },
      {
        id: 'h8',
        description: 'updater functions see the latest state',
        call: 'const s = createStore({ n: 1 }); s.setState((st) => ({ n: st.n + 1 })); s.setState((st) => ({ n: st.n * 10 })); return s.getState().n;',
        expected: '20',
      },
    ],
    hints: [
      'Keep `state` in a `let` inside `createStore`; `setState` replaces it with `{ ...state, ...patch }`.',
      'Use `typeof update === "function"` to tell an updater apart from a partial object.',
      'Store each subscription as a record holding its selector, listener and last selected value.',
      'Iterate over a copy of the subscription list, and give each record an `active` flag that unsubscribe clears — check it before calling the listener.',
    ],
    solution: {
      code: `interface Subscription<S> {
  select: (state: S) => unknown;
  listener: (next: any, prev: any) => void;
  last: unknown;
  active: boolean;
}

function createStore<S extends object>(initial: S) {
  let state: S = { ...initial };
  let subscriptions: Subscription<S>[] = [];

  return {
    getState(): S {
      return state;
    },
    setState(update: Partial<S> | ((current: S) => Partial<S>)): void {
      const patch = typeof update === 'function' ? (update as (current: S) => Partial<S>)(state) : update;
      state = { ...state, ...patch };
      for (const sub of [...subscriptions]) {
        if (!sub.active) continue;
        const next = sub.select(state);
        if (Object.is(next, sub.last)) continue;
        const prev = sub.last;
        sub.last = next;
        sub.listener(next, prev);
      }
    },
    subscribe<V>(selector: (state: S) => V, listener: (next: V, prev: V) => void): () => void {
      const sub: Subscription<S> = { select: selector, listener, last: selector(state), active: true };
      subscriptions.push(sub);
      return () => {
        sub.active = false;
        subscriptions = subscriptions.filter((s) => s !== sub);
      };
    },
  };
}
`,
      explanation:
        'State lives in a closure and is replaced, never mutated, by a shallow merge. Each subscription caches the last value its selector produced; after every update the selector runs again and the listener fires only when `Object.is` reports a change. Notification iterates over a snapshot of the list, and the `active` flag makes an unsubscribe take effect immediately even within the current pass. The generic `S` flows through every method, while `subscribe<V>` introduces its own type parameter so each listener is typed by its selector.',
      complexity: 'setState is O(k) for k subscriptions (plus selector cost); subscribe is O(1); unsubscribe is O(k)',
    },
    commonMistakes: [
      'Mutating the existing state with Object.assign(state, patch)',
      'Comparing with === so NaN slices fire on every update',
      'Comparing against the whole previous state instead of each subscriber\'s last value',
      'Iterating the live array, so removals mid-loop skip or still call listeners',
    ],
    estimatedMinutes: 35,
  },
  {
    id: 'ts-narrowing-cell-formatter',
    title: 'Spreadsheet Cell Formatter',
    language: 'typescript',
    topics: ['type-narrowing', 'union-types'],
    difficulty: 'medium',
    statement: `A reporting tool exports cells that can hold several kinds of values:

\`\`\`ts
type CellValue = string | number | boolean | Date | string[] | null | undefined;
\`\`\`

Write \`formatCell(value: CellValue): string\` that turns any cell into display text:

- \`null\` or \`undefined\` → \`"(empty)"\`
- **string** → the string trimmed; if nothing is left, \`"(empty)"\`
- **number** → \`"invalid number"\` for \`NaN\` or ±\`Infinity\`; integers as-is (\`"42"\`); other numbers with exactly two decimals (\`"3.14"\`)
- **boolean** → \`"yes"\` or \`"no"\`
- **Date** → the UTC date as \`"YYYY-MM-DD"\`; an invalid date → \`"invalid date"\`
- **string[]** → entries trimmed, empty entries dropped, joined with \`", "\`; if nothing is left, \`"(empty)"\`

Use TypeScript narrowing (\`typeof\`, \`instanceof\`, equality checks) so each branch is type-safe without casts.`,
    objectives: [
      'Narrow a union with typeof, instanceof and equality checks',
      'Recognise that falsy values like 0 and false are real data',
      'Let the compiler infer the remaining member after earlier branches return',
    ],
    inputOutput: 'formatCell(value: CellValue): string',
    constraints: ['Do not use type assertions (`as`) to pick a branch', 'Dates are formatted in UTC'],
    examples: [
      { input: "formatCell('  Berlin ')", output: "'Berlin'" },
      { input: 'formatCell(3.14159)', output: "'3.14'" },
      { input: "formatCell([' red ', '', 'blue'])", output: "'red, blue'" },
    ],
    starterCode: `type CellValue = string | number | boolean | Date | string[] | null | undefined;

function formatCell(value: CellValue): string {
  // TODO: narrow the union and format each kind of value
  return '';
}
`,
    evaluation: { kind: 'function', entryPoint: 'formatCell', comparator: 'deepEqual' },
    visibleTests: [
      { id: 'v1', description: 'trims strings', call: "formatCell('  Berlin ')", expected: '"Berlin"' },
      { id: 'v2', description: 'fractional numbers get two decimals', call: 'formatCell(3.14159)', expected: '"3.14"' },
      {
        id: 'v3',
        description: 'booleans and null',
        call: '[formatCell(true), formatCell(false), formatCell(null)]',
        expected: '["yes","no","(empty)"]',
      },
    ],
    hiddenTests: [
      {
        id: 'h1',
        description: 'formats dates in UTC',
        call: "formatCell(new Date('2024-02-29T23:30:00Z'))",
        expected: '"2024-02-29"',
      },
      { id: 'h2', description: 'invalid dates', call: "formatCell(new Date('not a date'))", expected: '"invalid date"' },
      {
        id: 'h3',
        description: 'non-finite numbers and integers',
        call: '[formatCell(NaN), formatCell(Infinity), formatCell(42), formatCell(-0.5)]',
        expected: '["invalid number","invalid number","42","-0.50"]',
      },
      {
        id: 'h4',
        description: 'string arrays drop blank entries',
        call: "formatCell([' red ', '', 'blue', '   '])",
        expected: '"red, blue"',
      },
      {
        id: 'h5',
        description: 'empty variants all show (empty)',
        call: "[formatCell([]), formatCell('   '), formatCell(undefined), formatCell(['  '])]",
        expected: '["(empty)","(empty)","(empty)","(empty)"]',
      },
      { id: 'h6', description: 'zero is a real value', call: 'formatCell(0)', expected: '"0"' },
      { id: 'h7', description: 'single-entry array', call: "formatCell(['solo'])", expected: '"solo"' },
    ],
    hints: [
      'Handle `null` and `undefined` first so later branches never see them.',
      'Use `typeof` for string, number and boolean, and `instanceof Date` for dates. What is left must be the array.',
      '`Number.isFinite` rejects both NaN and Infinity; `Number.isInteger` decides between plain and two-decimal output.',
      'An invalid Date has a `getTime()` of NaN.',
    ],
    solution: {
      code: `type CellValue = string | number | boolean | Date | string[] | null | undefined;

function formatCell(value: CellValue): string {
  if (value === null || value === undefined) return '(empty)';
  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed === '' ? '(empty)' : trimmed;
  }
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return 'invalid number';
    return Number.isInteger(value) ? String(value) : value.toFixed(2);
  }
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? 'invalid date' : value.toISOString().slice(0, 10);
  }
  const parts = value.map((part) => part.trim()).filter((part) => part !== '');
  return parts.length === 0 ? '(empty)' : parts.join(', ');
}
`,
      explanation:
        'Each early `return` removes a member from the union, so by the final line TypeScript knows `value` is `string[]` without any cast. Explicit equality checks are used for null/undefined instead of truthiness so that `0`, `false` and `""` reach their own branches. `toISOString` always reports UTC, so slicing its first ten characters yields the calendar date.',
      complexity: 'O(1) for scalars, O(n) for an array of n strings',
    },
    commonMistakes: [
      'Writing `if (!value)` which turns 0 and false into "(empty)"',
      'Using toFixed(2) for integers, producing "42.00"',
      'Calling toISOString on an invalid Date, which throws a RangeError',
      'Using local-time getters so the date shifts by time zone',
    ],
    estimatedMinutes: 15,
  },
  {
    id: 'ts-utility-types-safe-patch',
    title: 'Locked-Field Profile Patch',
    language: 'typescript',
    topics: ['utility-types', 'generics', 'immutability'],
    difficulty: 'medium',
    statement: `A settings page sends partial updates for a user profile. Some fields (like \`id\`) must never change, and form libraries often send \`undefined\` for untouched inputs.

Write \`applyPatch(record, patch, locked)\`:

- \`record: T\` is the current object, \`patch: Partial<T>\` holds the changes, \`locked\` is a list of keys of \`T\` that must not change (default: none).
- Return a **new** object with the patch applied, typed as \`Readonly<T>\` and actually frozen with \`Object.freeze\`.
- Skip patch values that are \`undefined\`. Other values — including \`null\`, \`0\`, \`false\` and \`""\` — are applied.
- Skip keys listed in \`locked\`.
- Skip keys that are not own properties of \`record\`.
- Never mutate \`record\` or \`patch\`.`,
    objectives: [
      'Use Partial<T>, Readonly<T> and keyof T together',
      'Iterate over object keys while keeping them typed',
      'Produce updated copies instead of mutating inputs',
    ],
    inputOutput: 'applyPatch<T extends object>(record: T, patch: Partial<T>, locked?: ReadonlyArray<keyof T>): Readonly<T>',
    constraints: ['Objects are flat (no nested merging required)', 'At most 100 keys'],
    examples: [
      {
        input: "applyPatch({ id: 7, name: 'Bo' }, { id: 99, name: 'Bob' }, ['id'])",
        output: "{ id: 7, name: 'Bob' }",
        explanation: '`id` is locked, so only `name` changes.',
      },
      {
        input: "applyPatch({ city: 'Lima', zip: '150' }, { city: undefined, zip: '151' })",
        output: "{ city: 'Lima', zip: '151' }",
      },
    ],
    starterCode: `function applyPatch<T extends object>(
  record: T,
  patch: Partial<T>,
  locked: ReadonlyArray<keyof T> = [],
): Readonly<T> {
  // TODO: copy record, apply allowed patch values, freeze the result
  return record;
}
`,
    evaluation: { kind: 'function', entryPoint: 'applyPatch', comparator: 'deepEqual' },
    visibleTests: [
      {
        id: 'v1',
        description: 'applies a simple patch',
        call: "applyPatch({ name: 'Ana', email: 'a@x.io', role: 'user' }, { email: 'ana@x.io' })",
        expected: '{"name":"Ana","email":"ana@x.io","role":"user"}',
      },
      {
        id: 'v2',
        description: 'locked keys are not changed',
        call: "applyPatch({ id: 7, name: 'Bo' }, { id: 99, name: 'Bob' }, ['id'])",
        expected: '{"id":7,"name":"Bob"}',
      },
      {
        id: 'v3',
        description: 'undefined values are ignored',
        call: "applyPatch({ city: 'Lima', zip: '150' }, { city: undefined, zip: '151' })",
        expected: '{"city":"Lima","zip":"151"}',
      },
    ],
    hiddenTests: [
      {
        id: 'h1',
        description: 'inputs are not mutated',
        call: 'const original = { a: 1, b: 2 }; const patch = { a: 5 }; const out = applyPatch(original, patch); return [original, patch, out];',
        expected: '[{"a":1,"b":2},{"a":5},{"a":5,"b":2}]',
      },
      {
        id: 'h2',
        description: 'result is frozen',
        call: 'Object.isFrozen(applyPatch({ a: 1 }, { a: 2 }))',
        expected: 'true',
      },
      {
        id: 'h3',
        description: 'unknown keys are ignored',
        call: 'applyPatch({ a: 1 }, { a: 2, admin: true } as any)',
        expected: '{"a":2}',
      },
      {
        id: 'h4',
        description: 'null is applied as a real value',
        call: "applyPatch({ nickname: 'Z' as string | null }, { nickname: null })",
        expected: '{"nickname":null}',
      },
      {
        id: 'h5',
        description: 'falsy values are applied',
        call: "applyPatch({ count: 5, active: true, note: 'x' }, { count: 0, active: false, note: '' })",
        expected: '{"count":0,"active":false,"note":""}',
      },
      {
        id: 'h6',
        description: 'empty patch still returns a new frozen object',
        call: 'const r = { a: 1 }; const out = applyPatch(r, {}); return [out !== r, Object.isFrozen(out), Object.isFrozen(r), out];',
        expected: '[true,true,false,{"a":1}]',
      },
      {
        id: 'h7',
        description: 'several locked keys',
        call: "applyPatch({ id: 1, owner: 'u1', title: 't' }, { id: 2, owner: 'u2', title: 'T' }, ['id', 'owner'])",
        expected: '{"id":1,"owner":"u1","title":"T"}',
      },
    ],
    hints: [
      'Start from a shallow copy: `{ ...record }` has type `T`.',
      '`Object.keys` returns `string[]`; cast it once to `Array<keyof T>` so indexing stays typed.',
      'Check three things before assigning a key: it is an own property of `record`, it is not locked, and its patch value is not `undefined`.',
      'Freeze the copy, never the input.',
    ],
    solution: {
      code: `function applyPatch<T extends object>(
  record: T,
  patch: Partial<T>,
  locked: ReadonlyArray<keyof T> = [],
): Readonly<T> {
  const next: T = { ...record };
  for (const key of Object.keys(patch) as Array<keyof T>) {
    if (!Object.prototype.hasOwnProperty.call(record, key)) continue;
    if (locked.includes(key)) continue;
    const value = patch[key];
    if (value === undefined) continue;
    next[key] = value as T[keyof T];
  }
  return Object.freeze(next);
}
`,
      explanation:
        '`Partial<T>` lets callers send any subset of fields, `keyof T` restricts `locked` to real field names, and `Readonly<T>` documents that the result must not be changed — `Object.freeze` enforces it at runtime. The function copies the record, then applies only the patch entries that pass the own-property, lock and undefined checks. A strict `=== undefined` test keeps `null`, `0`, `false` and `""` as legitimate updates.',
      complexity: 'O(k + n) time for k patch keys and n record keys (copy), O(n) space',
    },
    commonMistakes: [
      'Using Object.assign(record, patch), which mutates the input',
      'Skipping falsy values with `if (!value)` instead of checking for undefined',
      'Freezing the original record instead of the copy',
      'Letting extra keys from the patch leak into the result',
    ],
    estimatedMinutes: 15,
  },
  {
    id: 'ts-discriminated-unions-cart-reducer',
    title: 'Shopping Cart Reducer',
    language: 'typescript',
    topics: ['discriminated-unions', 'immutability', 'state-management'],
    difficulty: 'medium',
    statement: `A checkout page keeps the cart as an array of items and updates it through actions. The action type is a discriminated union:

\`\`\`ts
interface CartItem { sku: string; qty: number; price: number }

type CartAction =
  | { type: 'add'; sku: string; price: number; qty?: number }
  | { type: 'remove'; sku: string }
  | { type: 'setQuantity'; sku: string; qty: number }
  | { type: 'clear' };
\`\`\`

Write \`cartReducer(items, action)\` that returns the next cart:

- **add** — \`qty\` defaults to \`1\`. If the SKU is already in the cart, increase its quantity (keep the original price). Otherwise append a new item. If \`qty <= 0\`, the cart is unchanged.
- **remove** — remove the SKU. Unknown SKUs leave the cart unchanged.
- **setQuantity** — set the quantity; a quantity \`<= 0\` removes the item. Unknown SKUs leave the cart unchanged.
- **clear** — empty cart.
- Any unrecognised action (e.g. from an old client) leaves the cart unchanged.

Always return a **new array** and never mutate \`items\` or the item objects inside it. Item order is preserved.`,
    objectives: [
      'Switch on a discriminant property to narrow a union',
      'Add an exhaustiveness check with the never type',
      'Write reducers that return new arrays and objects',
    ],
    inputOutput: 'cartReducer(items: readonly CartItem[], action: CartAction): CartItem[]',
    constraints: ['SKUs are unique within the cart', '0 <= items.length <= 1000'],
    examples: [
      {
        input: "cartReducer([], { type: 'add', sku: 'MUG', price: 12 })",
        output: "[{ sku: 'MUG', qty: 1, price: 12 }]",
      },
      {
        input: "cartReducer([{ sku: 'A', qty: 1, price: 5 }], { type: 'setQuantity', sku: 'A', qty: 0 })",
        output: '[]',
        explanation: 'Setting the quantity to zero removes the item.',
      },
    ],
    starterCode: `interface CartItem {
  sku: string;
  qty: number;
  price: number;
}

type CartAction =
  | { type: 'add'; sku: string; price: number; qty?: number }
  | { type: 'remove'; sku: string }
  | { type: 'setQuantity'; sku: string; qty: number }
  | { type: 'clear' };

function cartReducer(items: readonly CartItem[], action: CartAction): CartItem[] {
  // TODO: switch on action.type
  return [...items];
}
`,
    evaluation: { kind: 'function', entryPoint: 'cartReducer', comparator: 'deepEqual' },
    visibleTests: [
      {
        id: 'v1',
        description: 'adds a new item with quantity 1',
        call: "cartReducer([], { type: 'add', sku: 'MUG', price: 12 })",
        expected: '[{"sku":"MUG","qty":1,"price":12}]',
      },
      {
        id: 'v2',
        description: 'adding an existing SKU merges quantities and keeps the price',
        call: "const a = cartReducer([], { type: 'add', sku: 'MUG', price: 12, qty: 2 }); return cartReducer(a, { type: 'add', sku: 'MUG', price: 15 });",
        expected: '[{"sku":"MUG","qty":3,"price":12}]',
      },
      {
        id: 'v3',
        description: 'removes an item',
        call: "cartReducer([{ sku: 'A', qty: 1, price: 5 }, { sku: 'B', qty: 2, price: 3 }], { type: 'remove', sku: 'A' })",
        expected: '[{"sku":"B","qty":2,"price":3}]',
      },
    ],
    hiddenTests: [
      {
        id: 'h1',
        description: 'setQuantity updates the quantity',
        call: "cartReducer([{ sku: 'A', qty: 1, price: 5 }], { type: 'setQuantity', sku: 'A', qty: 4 })",
        expected: '[{"sku":"A","qty":4,"price":5}]',
      },
      {
        id: 'h2',
        description: 'setQuantity to zero removes the item',
        call: "cartReducer([{ sku: 'A', qty: 1, price: 5 }, { sku: 'B', qty: 1, price: 1 }], { type: 'setQuantity', sku: 'A', qty: 0 })",
        expected: '[{"sku":"B","qty":1,"price":1}]',
      },
      {
        id: 'h3',
        description: 'clear empties the cart',
        call: "cartReducer([{ sku: 'A', qty: 1, price: 5 }], { type: 'clear' })",
        expected: '[]',
      },
      {
        id: 'h4',
        description: 'does not mutate the input array or items',
        call: "const items = [{ sku: 'A', qty: 1, price: 5 }]; const next = cartReducer(items, { type: 'add', sku: 'A', price: 5 }); return [items[0].qty, next[0].qty, next !== items, items.length];",
        expected: '[1,2,true,1]',
      },
      {
        id: 'h5',
        description: 'unknown SKUs are no-ops for remove and setQuantity',
        call: "const items = [{ sku: 'A', qty: 2, price: 5 }]; return [cartReducer(items, { type: 'remove', sku: 'Z' }), cartReducer(items, { type: 'setQuantity', sku: 'Z', qty: 3 })];",
        expected: '[[{"sku":"A","qty":2,"price":5}],[{"sku":"A","qty":2,"price":5}]]',
      },
      {
        id: 'h6',
        description: 'unrecognised actions return an unchanged copy',
        call: "const items = [{ sku: 'A', qty: 2, price: 5 }]; const next = cartReducer(items, { type: 'teleport' } as any); return [next, next !== items];",
        expected: '[[{"sku":"A","qty":2,"price":5}],true]',
      },
      {
        id: 'h7',
        description: 'add with a non-positive quantity is ignored',
        call: "cartReducer([{ sku: 'X', qty: 1, price: 1 }], { type: 'add', sku: 'X', price: 1, qty: -2 })",
        expected: '[{"sku":"X","qty":1,"price":1}]',
      },
      {
        id: 'h8',
        description: 'a sequence of actions preserves item order',
        call: "const actions: CartAction[] = [{ type: 'add', sku: 'A', price: 2 }, { type: 'add', sku: 'B', price: 3, qty: 2 }, { type: 'add', sku: 'A', price: 2 }, { type: 'setQuantity', sku: 'B', qty: 5 }]; return actions.reduce((cart: CartItem[], a) => cartReducer(cart, a), []);",
        expected: '[{"sku":"A","qty":2,"price":2},{"sku":"B","qty":5,"price":3}]',
      },
    ],
    hints: [
      'A `switch (action.type)` narrows `action` inside each `case`, so `action.qty` is only available where it exists.',
      'Use `map` to update one item (spreading it into a new object) and `filter` to remove one.',
      'In the `default` branch, assign `action` to a variable of type `never` — the compiler then tells you if a case is missing — and return a copy of the cart.',
    ],
    solution: {
      code: `interface CartItem {
  sku: string;
  qty: number;
  price: number;
}

type CartAction =
  | { type: 'add'; sku: string; price: number; qty?: number }
  | { type: 'remove'; sku: string }
  | { type: 'setQuantity'; sku: string; qty: number }
  | { type: 'clear' };

function cartReducer(items: readonly CartItem[], action: CartAction): CartItem[] {
  switch (action.type) {
    case 'add': {
      const qty = action.qty ?? 1;
      if (qty <= 0) return [...items];
      if (items.some((item) => item.sku === action.sku)) {
        return items.map((item) => (item.sku === action.sku ? { ...item, qty: item.qty + qty } : item));
      }
      return [...items, { sku: action.sku, qty, price: action.price }];
    }
    case 'remove':
      return items.filter((item) => item.sku !== action.sku);
    case 'setQuantity':
      if (action.qty <= 0) return items.filter((item) => item.sku !== action.sku);
      return items.map((item) => (item.sku === action.sku ? { ...item, qty: action.qty } : item));
    case 'clear':
      return [];
    default: {
      const unhandled: never = action;
      void unhandled;
      return [...items];
    }
  }
}
`,
      explanation:
        'The `type` field is the discriminant: inside each `case` TypeScript narrows `action` to one member of the union, which is why `action.price` is only reachable in the `add` branch. Updates use `map` with an object spread, and removals use `filter`, so both the array and the touched item are new while untouched items are shared safely. The `never` assignment in `default` turns a forgotten case into a compile error, and at runtime the branch still returns a copy for actions from older clients.',
      complexity: 'O(n) time and space per action for a cart of n items',
    },
    commonMistakes: [
      'Calling push or splice on the input array',
      'Incrementing item.qty in place, which mutates the previous state',
      'Overwriting the price when an existing SKU is added again',
      'Throwing or returning undefined for unknown action types',
    ],
    estimatedMinutes: 20,
  },
  {
    id: 'ts-classes-token-bucket',
    title: 'API Token Bucket',
    language: 'typescript',
    topics: ['classes', 'encapsulation'],
    difficulty: 'medium',
    statement: `An API gateway throttles each client with a *token bucket*: the bucket holds up to \`capacity\` tokens, refills continuously at \`refillPerSecond\` tokens per second, and each request spends tokens.

Implement \`class TokenBucket\`:

- \`constructor(capacity: number, refillPerSecond: number, startTime = 0)\` — the bucket starts **full** at time \`startTime\` (milliseconds). Throw a \`RangeError\` if \`capacity <= 0\` or \`refillPerSecond < 0\`.
- \`available(now: number): number\` — refill up to \`now\`, then return the number of **whole** tokens available.
- \`tryTake(now: number, count = 1): boolean\` — refill up to \`now\`; if at least \`count\` tokens are available, spend them and return \`true\`, otherwise spend nothing and return \`false\`. Throw a \`RangeError\` if \`count < 1\`.

Refill rules:

- Refill is fractional: after 250 ms at 2 tokens/second the bucket gains 0.5 tokens.
- The bucket never exceeds \`capacity\`.
- Times are passed in explicitly (no clock). If \`now\` is earlier than the last time seen, nothing is refilled and the last time is **not** moved backwards.

Keep internal state \`private\`.`,
    objectives: [
      'Model state and behaviour with a TypeScript class',
      'Use private fields and validate constructor input',
      'Inject time instead of reading a global clock so behaviour is testable',
    ],
    inputOutput: `class TokenBucket {
  constructor(capacity: number, refillPerSecond: number, startTime?: number);
  available(now: number): number;
  tryTake(now: number, count?: number): boolean;
}`,
    constraints: ['Times are non-negative integers in milliseconds', '1 <= capacity <= 10^6'],
    examples: [
      {
        input: 'const b = new TokenBucket(3, 1); [b.tryTake(0), b.tryTake(0), b.tryTake(0), b.tryTake(0)]',
        output: '[true, true, true, false]',
      },
      {
        input: 'const b = new TokenBucket(2, 1); b.tryTake(0, 2); [b.available(500), b.available(1000)]',
        output: '[0, 1]',
        explanation: 'Half a token is not enough to report; after one second a whole token is back.',
      },
    ],
    starterCode: `class TokenBucket {
  constructor(capacity: number, refillPerSecond: number, startTime = 0) {
    // TODO: validate and store the configuration
  }

  available(now: number): number {
    // TODO
    return 0;
  }

  tryTake(now: number, count = 1): boolean {
    // TODO
    return false;
  }
}
`,
    evaluation: { kind: 'function', entryPoint: 'TokenBucket', comparator: 'deepEqual' },
    visibleTests: [
      {
        id: 'v1',
        description: 'starts full and runs out',
        call: 'const b = new TokenBucket(3, 1); return [b.tryTake(0), b.tryTake(0), b.tryTake(0), b.tryTake(0)];',
        expected: '[true,true,true,false]',
      },
      {
        id: 'v2',
        description: 'refills over time up to capacity',
        call: 'const b = new TokenBucket(2, 1); b.tryTake(0, 2); return [b.available(500), b.available(1000), b.available(5000)];',
        expected: '[0,1,2]',
      },
      { id: 'v3', description: 'new bucket reports full capacity', call: 'new TokenBucket(5, 2).available(0)', expected: '5' },
    ],
    hiddenTests: [
      {
        id: 'h1',
        description: 'a failed take spends nothing',
        call: 'const b = new TokenBucket(4, 1); return [b.tryTake(0, 5), b.available(0), b.tryTake(0, 4), b.available(0)];',
        expected: '[false,4,true,0]',
      },
      {
        id: 'h2',
        description: 'fractional refill accumulates',
        call: 'const b = new TokenBucket(10, 2); b.tryTake(0, 10); return [b.tryTake(250), b.tryTake(500), b.available(500)];',
        expected: '[false,true,0]',
      },
      {
        id: 'h3',
        description: 'time going backwards does not refill or rewind',
        call: 'const b = new TokenBucket(2, 1); b.tryTake(5000, 2); return [b.available(1000), b.available(6000)];',
        expected: '[0,1]',
      },
      {
        id: 'h4',
        description: 'invalid capacity throws RangeError',
        call: "try { new TokenBucket(0, 1); return 'no error'; } catch (e) { return e instanceof RangeError; }",
        expected: 'true',
      },
      {
        id: 'h5',
        description: 'invalid count throws RangeError',
        call: "const b = new TokenBucket(3, 1); try { b.tryTake(0, 0); return 'no error'; } catch (e) { return e instanceof RangeError; }",
        expected: 'true',
      },
      {
        id: 'h6',
        description: 'instances are independent',
        call: 'const a = new TokenBucket(1, 1); const b = new TokenBucket(1, 1); a.tryTake(0); return [a.available(0), b.available(0)];',
        expected: '[0,1]',
      },
      {
        id: 'h7',
        description: 'zero refill rate never refills',
        call: 'const b = new TokenBucket(2, 0); b.tryTake(0, 2); return b.available(1000000);',
        expected: '0',
      },
      {
        id: 'h8',
        description: 'respects a custom start time',
        call: 'const b = new TokenBucket(2, 1, 10000); b.tryTake(10000, 2); return [b.available(10500), b.available(11000)];',
        expected: '[0,1]',
      },
    ],
    hints: [
      'Store the current (possibly fractional) token count and the last time you refilled.',
      'Write one private `refill(now)` method and call it at the start of both public methods.',
      'Refill adds `(now - last) / 1000 * refillPerSecond`, capped with `Math.min` — but only when `now > last`.',
      '`available` reports `Math.floor` of the stored count; `tryTake` compares against the unfloored value.',
    ],
    solution: {
      code: `class TokenBucket {
  private readonly capacity: number;
  private readonly refillPerSecond: number;
  private tokens: number;
  private lastRefill: number;

  constructor(capacity: number, refillPerSecond: number, startTime = 0) {
    if (!(capacity > 0)) throw new RangeError('capacity must be positive');
    if (!(refillPerSecond >= 0)) throw new RangeError('refillPerSecond must not be negative');
    this.capacity = capacity;
    this.refillPerSecond = refillPerSecond;
    this.tokens = capacity;
    this.lastRefill = startTime;
  }

  private refill(now: number): void {
    if (now <= this.lastRefill) return;
    const gained = ((now - this.lastRefill) / 1000) * this.refillPerSecond;
    this.tokens = Math.min(this.capacity, this.tokens + gained);
    this.lastRefill = now;
  }

  available(now: number): number {
    this.refill(now);
    return Math.floor(this.tokens);
  }

  tryTake(now: number, count = 1): boolean {
    if (!(count >= 1)) throw new RangeError('count must be at least 1');
    this.refill(now);
    if (this.tokens < count) return false;
    this.tokens -= count;
    return true;
  }
}
`,
      explanation:
        'The class keeps two pieces of private state: the fractional token count and the time of the last refill. Every public method first brings the bucket up to date through a single private `refill`, which ignores times in the past so the clock never moves backwards. `tryTake` checks before spending, so a failed request costs nothing. Passing time in as an argument keeps the class deterministic and easy to test.',
      complexity: 'O(1) time and space per call',
    },
    commonMistakes: [
      'Refilling in whole tokens only, losing partial progress',
      'Forgetting to cap the bucket at capacity',
      'Moving the last-refill time backwards when an older timestamp arrives',
      'Spending tokens before checking whether there are enough',
    ],
    estimatedMinutes: 20,
  },
  {
    id: 'ts-arrays-paginate',
    title: 'Paginated Result Builder',
    language: 'typescript',
    topics: ['arrays', 'generics'],
    difficulty: 'easy',
    statement: `A search page shows results a few at a time. Write \`paginate(items, page, pageSize)\` that returns one page of results plus navigation info:

\`\`\`ts
interface Page<T> {
  items: T[];
  page: number;
  totalPages: number;
  hasNext: boolean;
}
\`\`\`

- \`page\` is **1-based** and is echoed back unchanged.
- \`totalPages\` is the number of pages needed for all items (\`0\` for an empty list).
- \`items\` holds the items on that page; if \`page\` is outside \`1..totalPages\`, it is an empty array.
- \`hasNext\` is \`true\` only when \`page\` is a valid page and a later page exists.
- Throw a \`RangeError\` if \`pageSize\` is not a positive integer.
- The returned \`items\` must be a new array: changing it must not affect the input.`,
    objectives: ['Slice arrays by computed offsets', 'Handle out-of-range input gracefully', 'Return typed result objects'],
    inputOutput: 'paginate<T>(items: readonly T[], page: number, pageSize: number): Page<T>',
    constraints: ['0 <= items.length <= 10^5', 'page is an integer (may be 0, negative or too large)'],
    examples: [
      {
        input: "paginate(['a', 'b', 'c', 'd', 'e'], 1, 2)",
        output: "{ items: ['a', 'b'], page: 1, totalPages: 3, hasNext: true }",
      },
      {
        input: "paginate(['a', 'b', 'c', 'd', 'e'], 3, 2)",
        output: "{ items: ['e'], page: 3, totalPages: 3, hasNext: false }",
        explanation: 'The last page may be shorter than pageSize.',
      },
    ],
    starterCode: `interface Page<T> {
  items: T[];
  page: number;
  totalPages: number;
  hasNext: boolean;
}

function paginate<T>(items: readonly T[], page: number, pageSize: number): Page<T> {
  // TODO: compute totalPages and slice out the requested page
  return { items: [], page, totalPages: 0, hasNext: false };
}
`,
    evaluation: { kind: 'function', entryPoint: 'paginate', comparator: 'deepEqual' },
    visibleTests: [
      {
        id: 'v1',
        description: 'first page',
        call: "paginate(['a', 'b', 'c', 'd', 'e'], 1, 2)",
        expected: '{"items":["a","b"],"page":1,"totalPages":3,"hasNext":true}',
      },
      {
        id: 'v2',
        description: 'last page may be partial',
        call: "paginate(['a', 'b', 'c', 'd', 'e'], 3, 2)",
        expected: '{"items":["e"],"page":3,"totalPages":3,"hasNext":false}',
      },
      {
        id: 'v3',
        description: 'everything fits on one page',
        call: 'paginate([10, 20, 30], 1, 10)',
        expected: '{"items":[10,20,30],"page":1,"totalPages":1,"hasNext":false}',
      },
    ],
    hiddenTests: [
      {
        id: 'h1',
        description: 'empty list has zero pages',
        call: 'paginate([], 1, 5)',
        expected: '{"items":[],"page":1,"totalPages":0,"hasNext":false}',
      },
      {
        id: 'h2',
        description: 'page past the end',
        call: 'paginate([1, 2, 3], 4, 1)',
        expected: '{"items":[],"page":4,"totalPages":3,"hasNext":false}',
      },
      {
        id: 'h3',
        description: 'page zero is out of range',
        call: 'paginate([1, 2, 3], 0, 2)',
        expected: '{"items":[],"page":0,"totalPages":2,"hasNext":false}',
      },
      {
        id: 'h4',
        description: 'zero page size throws RangeError',
        call: "try { paginate([1], 1, 0); return 'no error'; } catch (e) { return e instanceof RangeError; }",
        expected: 'true',
      },
      {
        id: 'h5',
        description: 'fractional page size throws RangeError',
        call: "try { paginate([1], 1, 1.5); return 'no error'; } catch (e) { return e instanceof RangeError; }",
        expected: 'true',
      },
      {
        id: 'h6',
        description: 'returned items are a copy',
        call: 'const src = [1, 2, 3, 4]; const p = paginate(src, 1, 4); p.items.push(99); return [src, p.totalPages];',
        expected: '[[1,2,3,4],1]',
      },
      {
        id: 'h7',
        description: 'item count divisible by page size',
        call: 'paginate([1, 2, 3, 4], 2, 2)',
        expected: '{"items":[3,4],"page":2,"totalPages":2,"hasNext":false}',
      },
      {
        id: 'h8',
        description: 'middle page has a next page',
        call: 'paginate([1, 2, 3, 4, 5, 6, 7], 2, 3)',
        expected: '{"items":[4,5,6],"page":2,"totalPages":3,"hasNext":true}',
      },
    ],
    hints: [
      'Validate `pageSize` first with `Number.isInteger`.',
      '`totalPages` is `Math.ceil(items.length / pageSize)`.',
      'Page `p` starts at index `(p - 1) * pageSize`; `slice` already copies and stops at the end of the array.',
    ],
    solution: {
      code: `interface Page<T> {
  items: T[];
  page: number;
  totalPages: number;
  hasNext: boolean;
}

function paginate<T>(items: readonly T[], page: number, pageSize: number): Page<T> {
  if (!Number.isInteger(pageSize) || pageSize < 1) {
    throw new RangeError('pageSize must be a positive integer');
  }
  const totalPages = Math.ceil(items.length / pageSize);
  const inRange = page >= 1 && page <= totalPages;
  const start = (page - 1) * pageSize;
  return {
    items: inRange ? items.slice(start, start + pageSize) : [],
    page,
    totalPages,
    hasNext: inRange && page < totalPages,
  };
}
`,
      explanation:
        'After validating the page size, the number of pages is a ceiling division. A page is valid when it lies between 1 and `totalPages`; only then is a slice taken, starting at `(page - 1) * pageSize`. `slice` returns a new array and clamps at the end, which handles the short last page for free.',
      complexity: 'O(pageSize) time and space',
    },
    commonMistakes: [
      'Treating page as 0-based',
      'Using Math.floor so a partial last page is lost',
      'Reporting hasNext for page 0 or negative pages',
      'Returning the input array itself when everything fits on one page',
    ],
    estimatedMinutes: 10,
  },
]);
