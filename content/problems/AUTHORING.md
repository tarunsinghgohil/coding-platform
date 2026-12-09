# Authoring built-in problems

Built-in problems live in `content/problems/<language>.ts` and are validated by
`AuthoredProblemSchema` (`lib/schemas/problem.ts`). They are **server-only**: hidden
tests and solutions are sealed before they reach the browser.

All content must be **original**. Do not copy or paraphrase problems, titles, examples
or editorials from LeetCode, HackerRank or any other proprietary problem database.

Run `npx vitest run tests/unit/fixtures.test.ts` to check every fixture. The suite
verifies the schema, the static quality gates, that the canonical solution passes every
visible + hidden test, and that the starter code does not.

## Required fields

| Field | Notes |
| --- | --- |
| `id` | Globally unique slug, e.g. `js-closures-private-counter`. |
| `title` | Original title (no famous named problems). |
| `language` | Registry id: `javascript`, `typescript`, `react`, `html`, `css`, `python`, `sql`. |
| `topics` | 1–10 slugs, first one is the primary topic (e.g. `closures`). |
| `difficulty` | `easy` / `medium` / `hard`. |
| `statement` | Markdown-lite: paragraphs, `inline code`, fenced code blocks, `- lists`, `**bold**`. |
| `objectives` | 1–8 learning objectives. |
| `inputOutput` | Optional description of the function signature / I/O contract. |
| `constraints` | Up to 20 bullet strings. |
| `examples` | 2–8 `{ input, output, explanation? }` (display only). |
| `starterCode` | Compiles/parses, mentions the entry point, does **not** pass the tests. |
| `evaluation` | See below. |
| `visibleTests` | ≥ 3 tests. |
| `hiddenTests` | ≥ 5 for `function` problems, ≥ 2 otherwise. Include edge cases. |
| `hints` | Up to 5, progressive, never the full answer. |
| `solution` | `{ code, explanation, complexity }`. |
| `commonMistakes` | Up to 8 short strings. |
| `estimatedMinutes` | Integer. |

Test ids must be unique within a problem and tests must not be duplicates.

## Evaluation kinds and test semantics

### `function` — JavaScript, TypeScript, Python

```ts
evaluation: { kind: 'function', entryPoint: 'createCounter', comparator: 'deepEqual' }
```

`comparator` may be `unorderedArray` when the order of a returned array does not matter.

Each test has `call` and `expected`:

- JS/TS `call` is either one expression (`sumBy([1, 2], (x) => x * 2)`) or a function
  body containing `return` (`const c = createCounter(); c.inc(); return c.value();`).
  Promises are awaited, so async problems simply return a promise. `await` is allowed.
  The learner's top-level declarations are in scope (exports are not needed).
- Python `call` is one or more lines; all but the last are executed, the last line must be
  an expression whose value is the result.
- `expected` is a **JSON string** compared with deep equality (floats within 1e-9).

Values are normalised before comparison: `undefined` → `null`, `NaN` → `"NaN"`,
`Infinity` → `"Infinity"`, `Map` → array of `[key, value]` pairs, `Set` → array, `Date` →
ISO string, `Error` → `"Name: message"`, functions → `"[Function name]"`. Python tuples →
lists, sets → sorted lists, dict keys → strings.

To test that something throws, catch inside the call:
`try { parse('x'); return 'no error'; } catch (e) { return e instanceof RangeError; }`

Each test re-evaluates the learner's code, so state never leaks between tests.

### `sql` — SQLite

```ts
evaluation: { kind: 'sql', schemaSql: 'CREATE TABLE ...; INSERT INTO ...;', orderMatters: false }
```

For each test: `schemaSql` runs, then the test's optional `setupSql` (extra rows), then the
learner's query. The result rows of the **last** statement are compared with `expected`,
a JSON array of row arrays, e.g. `[["Ana", 3], ["Bo", 1]]`. If `orderMatters` is false,
row order is ignored. Use `orderMatters: true` only when the problem requires `ORDER BY`.
SQLite returns integers as numbers, `NULL` as `null`, and `AVG`/division results as floats.
`call` is not used for SQL tests.

### `dom` — HTML and CSS

```ts
evaluation: { kind: 'dom' }                                   // HTML: learner writes body markup
evaluation: { kind: 'dom', fixtureHtml: '<div class="card">…' } // CSS: learner writes CSS only
```

The page is rendered in a 1024×768 sandboxed viewport. For HTML problems the learner's
markup becomes the document body (scripts in it do not run); `<style>` elements are kept.
For CSS problems `fixtureHtml` is the body and the learner's CSS is applied as a stylesheet.

Test `call` is JavaScript evaluated against that document. Available helpers:

- `document`, `window`
- `$(selector)` → first element or `null`; `$$(selector)` → array of elements
- `style(selector, property)` → computed value string, e.g. `style('.row', 'display')` → `"flex"`
- `rect(selector)` → `{ x, y, width, height }` rounded to integers, or `null`
- `screen` queries (same as React below) for accessibility checks

Computed values follow browser formats: colours are `"rgb(255, 0, 0)"` / `"rgba(0, 0, 0, 0.5)"`,
lengths are in px (`"16px"`), `font-weight` is numeric (`"700"`). Prefer robust checks
(e.g. `style('.grid', 'grid-template-columns').split(' ').length`).

### `react` — React 19

```ts
evaluation: { kind: 'react', component: 'Counter' }
```

The learner writes TSX, e.g. `import { useState } from 'react'; export default function Counter() {…}`.
Imports from `'react'` work; other modules are unavailable. JSX is compiled with the classic
runtime, `React` is a global. Tests reference the component by name and may use JSX.

Helpers available in React test `call` bodies (and DOM tests):

- `render(element)` → `{ container }`; unmounts the previous render first. Wrapped in `act`.
- `screen.getByText(text)`, `screen.queryByText(text)`, `screen.getAllByText(text)` — `text`
  is an exact string (whitespace-normalised textContent) or a `RegExp`.
- `screen.getByRole(role, { name })`, `queryByRole`, `getAllByRole` — implicit roles for
  `button`, `link`, `textbox`, `checkbox`, `radio`, `combobox` (select), `heading`, `list`,
  `listitem`, `img`, `navigation`, `main`, `banner`, `contentinfo`, `form`, `table`, `row`,
  `cell`, `columnheader`, `region`, plus explicit `role` attributes. `name` matches the
  accessible name (aria-label, aria-labelledby, associated `<label>`, alt, or text content).
- `screen.getByLabelText(text)`, `screen.getByPlaceholderText(text)`,
  `screen.getByTestId(id)`, `screen.queryByTestId(id)`
- `fireEvent.click(el)`, `fireEvent.change(el, value)` (text inputs, textareas, selects),
  `fireEvent.submit(form)`, `fireEvent.keyDown(el, key)`, `fireEvent.focus(el)`,
  `fireEvent.blur(el)` — all wrapped in `act`.
- `await waitFor(() => valueOrThrow, { timeout: 1000 })` — retries until the callback stops throwing.
- `await sleep(ms)`, `act(fn)`.

`getBy*` throws when there is no match or more than one; `queryBy*` returns `null` when
there is no match. A typical test:

```ts
call: `render(<Counter initial={2} />);
fireEvent.click(screen.getByRole('button', { name: 'Increment' }));
return screen.getByTestId('count').textContent;`,
expected: '"3"',
```

Every test should return a JSON-serialisable value (strings, numbers, booleans, arrays).
