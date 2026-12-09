import { defineProblems } from './define';

export default defineProblems([
  {
    id: 'js-closures-private-counter',
    title: 'Private Counter Factory',
    language: 'javascript',
    topics: ['closures', 'functions'],
    difficulty: 'easy',
    statement: `Write a function \`createCounter(start)\` that returns an object with three methods:

- \`increment()\` adds 1 to the count and returns the new count
- \`decrement()\` subtracts 1 from the count and returns the new count
- \`value()\` returns the current count

The count must be **private**: it should not be readable or writable as a property of the returned object. If \`start\` is omitted, the counter starts at \`0\`.

Each call to \`createCounter\` must create an independent counter.`,
    objectives: ['Use a closure to keep private state', 'Return an object of functions that share that state'],
    inputOutput: 'createCounter(start?: number) => { increment(): number; decrement(): number; value(): number }',
    constraints: ['-1e9 <= start <= 1e9', 'Do not store the count on the returned object'],
    examples: [
      { input: 'const c = createCounter(5); c.increment(); c.value()', output: '6' },
      {
        input: 'const a = createCounter(); const b = createCounter(); a.increment(); b.value()',
        output: '0',
        explanation: 'Counters do not share state.',
      },
    ],
    starterCode: `function createCounter(start = 0) {
  // TODO: keep the count private
  return {
    increment() {},
    decrement() {},
    value() {},
  };
}
`,
    evaluation: { kind: 'function', entryPoint: 'createCounter', comparator: 'deepEqual' },
    visibleTests: [
      {
        id: 'v1',
        description: 'increments from a start value',
        call: 'const c = createCounter(5); c.increment(); return c.value();',
        expected: '6',
      },
      {
        id: 'v2',
        description: 'defaults to zero',
        call: 'createCounter().value()',
        expected: '0',
      },
      {
        id: 'v3',
        description: 'increment and decrement return the new count',
        call: 'const c = createCounter(1); return [c.increment(), c.decrement(), c.decrement()];',
        expected: '[2,1,0]',
      },
    ],
    hiddenTests: [
      {
        id: 'h1',
        description: 'counters are independent',
        call: 'const a = createCounter(); const b = createCounter(10); a.increment(); a.increment(); b.decrement(); return [a.value(), b.value()];',
        expected: '[2,9]',
      },
      {
        id: 'h2',
        description: 'count is not exposed as a property',
        call: 'const c = createCounter(3); return Object.values(c).every((v) => typeof v === "function");',
        expected: 'true',
      },
      {
        id: 'h3',
        description: 'external writes cannot change the count',
        call: 'const c = createCounter(3); c.count = 100; c.value = c.value; return c.value();',
        expected: '3',
      },
      {
        id: 'h4',
        description: 'supports negative counts',
        call: 'const c = createCounter(0); c.decrement(); return c.decrement();',
        expected: '-2',
      },
      {
        id: 'h5',
        description: 'methods keep working when detached',
        call: 'const { increment, value } = createCounter(7); increment(); return value();',
        expected: '8',
      },
    ],
    hints: [
      'Variables declared inside `createCounter` stay alive as long as the returned functions reference them.',
      'Declare `let count = start;` before the `return` and read/write it from each method.',
      'Avoid `this` — detached methods lose their receiver, but closures do not.',
    ],
    solution: {
      code: `function createCounter(start = 0) {
  let count = start;
  return {
    increment() {
      count += 1;
      return count;
    },
    decrement() {
      count -= 1;
      return count;
    },
    value() {
      return count;
    },
  };
}
`,
      explanation:
        'The local variable `count` lives in the scope created by each call to `createCounter`. The three methods close over that scope, so they can read and update the value while code outside cannot reach it. Because the methods never use `this`, they keep working when destructured.',
      complexity: 'O(1) time per operation, O(1) space per counter',
    },
    commonMistakes: [
      'Storing the count as `this.count`, which makes it public',
      'Using `this` inside methods so destructured methods break',
      'Sharing one module-level variable between all counters',
    ],
    estimatedMinutes: 10,
  },
  {
    id: 'js-closures-memoize-rate-lookups',
    title: 'Cache Exchange-Rate Lookups',
    language: 'javascript',
    topics: ['closures', 'higher-order-functions', 'caching'],
    difficulty: 'medium',
    statement: `A pricing service calls a slow \`getRate(from, to)\` function thousands of times per request, almost always with the same arguments. Write \`memoize(fn, resolver)\` that returns a cached version of \`fn\`.

- The first call with a given key calls \`fn\` and stores the result; later calls with the same key return the stored result without calling \`fn\`.
- By default the cache key is \`JSON.stringify(args)\` of all arguments, so \`(1, 2)\` and \`(2, 1)\` are different keys, and so are \`1\` and \`"1"\`.
- If a \`resolver\` function is given, the key is \`resolver(...args)\` instead.
- Every result is cached, including \`undefined\`, \`null\`, \`0\` and \`false\`.
- The returned function has a \`clear()\` method that empties its cache.

Each memoized function has its own cache.`,
    objectives: [
      'Keep a private cache in a closure',
      'Use a Map and `has` so falsy results are cached correctly',
      'Attach a helper method to a returned function',
    ],
    inputOutput: 'memoize(fn: (...args) => any, resolver?: (...args) => any) => ((...args) => any) & { clear(): void }',
    constraints: ['Arguments passed to the default key are JSON-serialisable', '`fn` is synchronous'],
    examples: [
      {
        input: "const rate = memoize(getRate); rate('USD', 'EUR'); rate('USD', 'EUR');",
        output: '`getRate` runs once',
        explanation: 'The second call is served from the cache.',
      },
      {
        input: 'const byId = memoize(loadUser, (user) => user.id); byId({ id: 1 }); byId({ id: 1 });',
        output: '`loadUser` runs once',
        explanation: 'The resolver turns both objects into the same key, `1`.',
      },
    ],
    starterCode: `function memoize(fn, resolver) {
  // TODO: cache results by key
  return (...args) => fn(...args);
}
`,
    evaluation: { kind: 'function', entryPoint: 'memoize', comparator: 'deepEqual' },
    visibleTests: [
      {
        id: 'v1',
        description: 'repeated calls are served from the cache',
        call: "let calls = 0; const rate = memoize((from, to) => { calls++; return from + '->' + to; }); rate('USD', 'EUR'); rate('USD', 'EUR'); return [rate('USD', 'EUR'), calls];",
        expected: '["USD->EUR",1]',
      },
      {
        id: 'v2',
        description: 'different arguments are computed separately',
        call: "let calls = 0; const rate = memoize((from, to) => { calls++; return from + to; }); rate('USD', 'EUR'); rate('USD', 'GBP'); return calls;",
        expected: '2',
      },
      {
        id: 'v3',
        description: 'resolver decides the cache key',
        call: "let calls = 0; const name = memoize((user) => { calls++; return user.name.toUpperCase(); }, (user) => user.id); name({ id: 1, name: 'ana' }); return [name({ id: 1, name: 'zed' }), calls];",
        expected: '["ANA",1]',
      },
    ],
    hiddenTests: [
      {
        id: 'h1',
        description: 'caches undefined results',
        call: 'let calls = 0; const f = memoize(() => { calls++; return undefined; }); f(1); f(1); return calls;',
        expected: '1',
      },
      {
        id: 'h2',
        description: 'caches zero results',
        call: "let calls = 0; const f = memoize(() => { calls++; return 0; }); f('a'); return [f('a'), calls];",
        expected: '[0,1]',
      },
      {
        id: 'h3',
        description: 'clear() empties the cache',
        call: 'let calls = 0; const f = memoize((x) => { calls++; return x * 2; }); f(3); f.clear(); return [f(3), calls];',
        expected: '[6,2]',
      },
      {
        id: 'h4',
        description: 'argument order is part of the key',
        call: 'let calls = 0; const f = memoize((a, b) => { calls++; return a - b; }); return [f(1, 2), f(2, 1), calls];',
        expected: '[-1,1,2]',
      },
      {
        id: 'h5',
        description: 'number and string arguments are different keys',
        call: "let calls = 0; const f = memoize((x) => { calls++; return typeof x; }); return [f(1), f('1'), calls];",
        expected: '["number","string",2]',
      },
      {
        id: 'h6',
        description: 'separate memoized functions do not share a cache',
        call: 'let calls = 0; const base = (x) => { calls++; return x; }; const a = memoize(base); const b = memoize(base); a(1); b(1); return calls;',
        expected: '2',
      },
    ],
    hints: [
      'Create the cache inside `memoize`, so each returned function closes over its own cache.',
      'A `Map` lets you distinguish "not cached yet" from "cached value is undefined" via `cache.has(key)`.',
      'Functions are objects: you can assign `memoized.clear = ...` before returning it.',
    ],
    solution: {
      code: `function memoize(fn, resolver) {
  const cache = new Map();

  function memoized(...args) {
    const key = resolver ? resolver(...args) : JSON.stringify(args);
    if (cache.has(key)) return cache.get(key);
    const result = fn.apply(this, args);
    cache.set(key, result);
    return result;
  }

  memoized.clear = () => cache.clear();
  return memoized;
}
`,
      explanation:
        'Each call to `memoize` creates a new `Map` that only the returned function can reach. The key is either the resolver result or the JSON form of the argument list. Checking `cache.has(key)` instead of the truthiness of `cache.get(key)` means falsy and `undefined` results are cached too. `clear` is attached as a property of the function and closes over the same map.',
      complexity: 'O(k) per call to build the key (k = size of the serialised arguments), O(n) space for n distinct keys',
    },
    commonMistakes: [
      'Using `if (cache[key])`, which recomputes falsy results',
      'Keying only on the first argument when the default should use all of them',
      'Declaring the cache outside `memoize`, so all memoized functions share it',
    ],
    estimatedMinutes: 15,
  },
  {
    id: 'js-arrays-chunk-upload-batches',
    title: 'Split Uploads into Batches',
    language: 'javascript',
    topics: ['arrays', 'loops'],
    difficulty: 'easy',
    statement: `A photo-backup tool may only upload a limited number of files per request. Write \`chunkBatches(items, size)\` that splits an array into consecutive batches of at most \`size\` items.

- Every batch except possibly the last has exactly \`size\` items.
- Items keep their original order.
- The input array must not be modified.
- If \`size\` is not a positive integer, throw a \`RangeError\`.`,
    objectives: ['Walk an array in fixed-size steps', 'Copy slices without mutating the input', 'Validate arguments with a specific error type'],
    inputOutput: 'chunkBatches(items: any[], size: number) => any[][]',
    constraints: ['0 <= items.length <= 10^5', '`size` must be an integer >= 1'],
    examples: [
      { input: 'chunkBatches([1, 2, 3, 4, 5], 2)', output: '[[1, 2], [3, 4], [5]]' },
      { input: "chunkBatches(['a.jpg', 'b.jpg'], 10)", output: "[['a.jpg', 'b.jpg']]", explanation: 'A size larger than the array gives one batch.' },
    ],
    starterCode: `function chunkBatches(items, size) {
  // TODO: split items into batches of at most \`size\`
  return [];
}
`,
    evaluation: { kind: 'function', entryPoint: 'chunkBatches', comparator: 'deepEqual' },
    visibleTests: [
      { id: 'v1', description: 'last batch holds the remainder', call: 'chunkBatches([1, 2, 3, 4, 5], 2)', expected: '[[1,2],[3,4],[5]]' },
      { id: 'v2', description: 'divides evenly', call: 'chunkBatches([1, 2, 3, 4, 5, 6], 3)', expected: '[[1,2,3],[4,5,6]]' },
      { id: 'v3', description: 'size larger than the array', call: "chunkBatches(['a.jpg', 'b.jpg'], 10)", expected: '[["a.jpg","b.jpg"]]' },
    ],
    hiddenTests: [
      { id: 'h1', description: 'empty array gives no batches', call: 'chunkBatches([], 4)', expected: '[]' },
      { id: 'h2', description: 'size of one', call: "chunkBatches(['x', 'y', 'z'], 1)", expected: '[["x"],["y"],["z"]]' },
      {
        id: 'h3',
        description: 'does not mutate the input',
        call: 'const files = [1, 2, 3]; const out = chunkBatches(files, 2); return [files, out];',
        expected: '[[1,2,3],[[1,2],[3]]]',
      },
      {
        id: 'h4',
        description: 'zero size throws RangeError',
        call: "try { chunkBatches([1, 2], 0); return 'no error'; } catch (e) { return e instanceof RangeError; }",
        expected: 'true',
      },
      {
        id: 'h5',
        description: 'fractional size throws RangeError',
        call: "try { chunkBatches([1, 2], 1.5); return 'no error'; } catch (e) { return e instanceof RangeError; }",
        expected: 'true',
      },
      {
        id: 'h6',
        description: 'keeps object items in order',
        call: 'chunkBatches([{ id: 1 }, { id: 2 }, { id: 3 }], 2)',
        expected: '[[{"id":1},{"id":2}],[{"id":3}]]',
      },
    ],
    hints: [
      'Use a `for` loop whose index jumps by `size` each step.',
      '`Array.prototype.slice(start, end)` copies part of an array and never mutates it.',
      '`Number.isInteger` helps reject sizes like `1.5` or `NaN`.',
    ],
    solution: {
      code: `function chunkBatches(items, size) {
  if (!Number.isInteger(size) || size < 1) {
    throw new RangeError('size must be a positive integer');
  }
  const batches = [];
  for (let start = 0; start < items.length; start += size) {
    batches.push(items.slice(start, start + size));
  }
  return batches;
}
`,
      explanation:
        'After validating `size`, the loop visits indexes 0, size, 2·size, … and copies each window with `slice`. `slice` clamps the end index, so the last batch automatically holds the remainder, and the input array is never touched.',
      complexity: 'O(n) time and O(n) space',
    },
    commonMistakes: [
      'Using `splice`, which empties the caller\'s array',
      'Dropping the final partial batch',
      'Looping forever when `size` is 0',
    ],
    estimatedMinutes: 10,
  },
  {
    id: 'js-arrays-leaderboard-shared-ranks',
    title: 'Leaderboard with Shared Ranks',
    language: 'javascript',
    topics: ['arrays', 'sorting'],
    difficulty: 'medium',
    statement: `A quiz app shows a leaderboard after every round. Write \`rankScores(entries)\` that takes an array of \`{ name, score }\` objects and returns a new array of \`{ rank, name, score }\` objects.

- Sort by \`score\` from highest to lowest. Players with equal scores are ordered by \`name\` alphabetically.
- Equal scores share the same rank, and the next distinct score skips ahead. Scores \`[90, 90, 75]\` get ranks \`1, 1, 3\`.
- Do not modify the input array or its objects.`,
    objectives: ['Sort with a multi-key comparator', 'Assign ranks while scanning a sorted array', 'Avoid mutating input data'],
    inputOutput: 'rankScores(entries: { name: string; score: number }[]) => { rank: number; name: string; score: number }[]',
    constraints: ['0 <= entries.length <= 10^4', 'Names are unique lowercase strings', 'Scores are integers and may be negative'],
    examples: [
      {
        input: "rankScores([{ name: 'ana', score: 90 }, { name: 'bo', score: 75 }, { name: 'cy', score: 90 }])",
        output: "[{ rank: 1, name: 'ana', score: 90 }, { rank: 1, name: 'cy', score: 90 }, { rank: 3, name: 'bo', score: 75 }]",
        explanation: 'ana and cy tie for first, so bo is third, not second.',
      },
      { input: 'rankScores([])', output: '[]' },
    ],
    starterCode: `function rankScores(entries) {
  // TODO: sort and assign shared ranks
  return [];
}
`,
    evaluation: { kind: 'function', entryPoint: 'rankScores', comparator: 'deepEqual' },
    visibleTests: [
      {
        id: 'v1',
        description: 'ties share a rank and the next rank skips',
        call: "rankScores([{ name: 'ana', score: 90 }, { name: 'bo', score: 75 }, { name: 'cy', score: 90 }])",
        expected: '[{"rank":1,"name":"ana","score":90},{"rank":1,"name":"cy","score":90},{"rank":3,"name":"bo","score":75}]',
      },
      {
        id: 'v2',
        description: 'distinct scores rank 1..n',
        call: "rankScores([{ name: 'kai', score: 10 }, { name: 'lu', score: 30 }, { name: 'mo', score: 20 }])",
        expected: '[{"rank":1,"name":"lu","score":30},{"rank":2,"name":"mo","score":20},{"rank":3,"name":"kai","score":10}]',
      },
      { id: 'v3', description: 'empty leaderboard', call: 'rankScores([])', expected: '[]' },
    ],
    hiddenTests: [
      {
        id: 'h1',
        description: 'everyone tied',
        call: "rankScores([{ name: 'zed', score: 5 }, { name: 'amy', score: 5 }, { name: 'max', score: 5 }]).map((e) => e.rank + e.name)",
        expected: '["1amy","1max","1zed"]',
      },
      {
        id: 'h2',
        description: 'tie in the middle of the board',
        call: "rankScores([{ name: 'a', score: 100 }, { name: 'd', score: 80 }, { name: 'c', score: 80 }, { name: 'b', score: 80 }, { name: 'e', score: 50 }]).map((e) => [e.rank, e.name])",
        expected: '[[1,"a"],[2,"b"],[2,"c"],[2,"d"],[5,"e"]]',
      },
      {
        id: 'h3',
        description: 'does not mutate the input',
        call: "const input = [{ name: 'b', score: 1 }, { name: 'a', score: 2 }]; rankScores(input); return input;",
        expected: '[{"name":"b","score":1},{"name":"a","score":2}]',
      },
      {
        id: 'h4',
        description: 'single player',
        call: "rankScores([{ name: 'solo', score: 0 }])",
        expected: '[{"rank":1,"name":"solo","score":0}]',
      },
      {
        id: 'h5',
        description: 'negative scores',
        call: "rankScores([{ name: 'x', score: -5 }, { name: 'y', score: -1 }, { name: 'z', score: -5 }]).map((e) => [e.rank, e.name])",
        expected: '[[1,"y"],[2,"x"],[2,"z"]]',
      },
      {
        id: 'h6',
        description: 'two separate tie groups',
        call: "rankScores([{ name: 'p', score: 3 }, { name: 'q', score: 7 }, { name: 'r', score: 3 }, { name: 's', score: 7 }]).map((e) => e.rank)",
        expected: '[1,1,3,3]',
      },
    ],
    hints: [
      '`sort` mutates, so copy the array first with `[...entries]` or `toSorted`.',
      'In the comparator, compare scores first and only fall back to names when the scores are equal.',
      'While walking the sorted list, a player\'s rank is either the previous player\'s rank (same score) or their 1-based position.',
    ],
    solution: {
      code: `function rankScores(entries) {
  const sorted = [...entries].sort(
    (a, b) => b.score - a.score || a.name.localeCompare(b.name),
  );

  const ranked = [];
  sorted.forEach((entry, index) => {
    const previous = ranked[index - 1];
    const rank = previous && previous.score === entry.score ? previous.rank : index + 1;
    ranked.push({ rank, name: entry.name, score: entry.score });
  });
  return ranked;
}
`,
      explanation:
        'A copy of the entries is sorted by score descending, then name ascending. Walking the sorted copy, a player inherits the previous rank when the score matches; otherwise the rank is the 1-based position, which naturally skips past every tied player before it. New objects are created so the input stays untouched.',
      complexity: 'O(n log n) time for the sort, O(n) space',
    },
    commonMistakes: [
      'Sorting the input array in place',
      'Using dense ranking (1, 1, 2) instead of skipping (1, 1, 3)',
      'Forgetting the name tie-breaker, which makes the order unstable across runs',
    ],
    estimatedMinutes: 15,
  },
  {
    id: 'js-strings-blog-post-slugs',
    title: 'Slugs for Blog Post URLs',
    language: 'javascript',
    topics: ['strings', 'regex'],
    difficulty: 'easy',
    statement: `A blogging platform builds post URLs from titles. Write \`slugify(title)\` that turns a title into a URL slug:

1. Remove accents, so \`é\` becomes \`e\` and \`ü\` becomes \`u\`.
2. Convert to lowercase.
3. Delete apostrophes (\`'\` and \`’\`), so \`Don't\` becomes \`dont\`.
4. Replace every run of characters that are not \`a-z\` or \`0-9\` with a single hyphen.
5. Remove hyphens from the start and end.

A title with no letters or digits gives an empty string.`,
    objectives: ['Chain string transformations', 'Use regular expressions with character classes', 'Normalise Unicode text'],
    inputOutput: 'slugify(title: string) => string',
    constraints: ['0 <= title.length <= 500'],
    examples: [
      { input: "slugify('  10 Tips for Faster Builds!  ')", output: "'10-tips-for-faster-builds'" },
      { input: "slugify('Crème Brûlée Recipes')", output: "'creme-brulee-recipes'", explanation: 'Accents are removed before the cleanup.' },
    ],
    starterCode: `function slugify(title) {
  // TODO: build a URL-safe slug
  return title;
}
`,
    evaluation: { kind: 'function', entryPoint: 'slugify', comparator: 'deepEqual' },
    visibleTests: [
      { id: 'v1', description: 'spaces become hyphens', call: "slugify('Hello World')", expected: '"hello-world"' },
      { id: 'v2', description: 'trims punctuation and whitespace', call: "slugify('  10 Tips for Faster Builds!  ')", expected: '"10-tips-for-faster-builds"' },
      { id: 'v3', description: 'apostrophes are deleted', call: 'slugify("Don\'t Panic: A Guide")', expected: '"dont-panic-a-guide"' },
    ],
    hiddenTests: [
      { id: 'h1', description: 'removes accents', call: "slugify('Crème Brûlée Recipes')", expected: '"creme-brulee-recipes"' },
      { id: 'h2', description: 'only punctuation gives an empty slug', call: "slugify('--- !!! ---')", expected: '""' },
      { id: 'h3', description: 'empty title', call: "slugify('')", expected: '""' },
      { id: 'h4', description: 'collapses symbol runs', call: "slugify('C++ & Rust -- 2024 edition')", expected: '"c-rust-2024-edition"' },
      { id: 'h5', description: 'curly apostrophe is deleted', call: "slugify('It’s Über Fast')", expected: '"its-uber-fast"' },
      { id: 'h6', description: 'tabs and newlines are separators', call: 'slugify("Tabs\\tand\\nnewlines")', expected: '"tabs-and-newlines"' },
    ],
    hints: [
      'Do the steps in the order listed; removing apostrophes before the hyphen step matters.',
      '`str.normalize(\'NFD\')` splits `é` into `e` plus a combining accent mark, which you can then delete.',
      'A regex like `/[^a-z0-9]+/g` matches a whole run of unwanted characters at once.',
    ],
    solution: {
      code: `function slugify(title) {
  return title
    .normalize('NFD')
    .replace(/[\\u0300-\\u036f]/g, '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
`,
      explanation:
        'NFD normalisation separates letters from their accent marks, and the first replace deletes those combining marks (U+0300–U+036F). After lowercasing and deleting apostrophes, every run of other characters collapses into one hyphen, and leading or trailing hyphens are trimmed.',
      complexity: 'O(n) time and space',
    },
    commonMistakes: [
      'Replacing each bad character separately, producing `--` sequences',
      'Lowercasing after the `[^a-z0-9]` replace, which turns capitals into hyphens',
      'Turning apostrophes into hyphens (`don-t`)',
    ],
    estimatedMinutes: 10,
  },
  {
    id: 'js-objects-flatten-settings',
    title: 'Flatten Nested Settings Keys',
    language: 'javascript',
    topics: ['objects', 'recursion'],
    difficulty: 'medium',
    statement: `An admin panel stores settings as nested objects, but the key-value store it writes to only accepts flat keys. Write \`flattenSettings(settings)\` that converts nested **plain objects** into dot-separated keys.

\`\`\`js
flattenSettings({ db: { host: 'localhost', port: 5432 }, debug: true })
// { 'db.host': 'localhost', 'db.port': 5432, debug: true }
\`\`\`

- Only plain objects (created with \`{}\` or \`Object.create(null)\`) are flattened.
- Arrays, \`null\`, dates and primitives are leaf values and are copied as-is.
- An empty nested object produces no keys.
- Do not modify the input.`,
    objectives: ['Iterate over object entries', 'Recurse into nested objects while building a key path', 'Tell plain objects apart from arrays, null and class instances'],
    inputOutput: 'flattenSettings(settings: object) => Record<string, unknown>',
    constraints: ['Nesting depth <= 50', 'Keys do not contain dots'],
    examples: [
      {
        input: "flattenSettings({ db: { host: 'localhost', port: 5432 }, debug: true })",
        output: "{ 'db.host': 'localhost', 'db.port': 5432, debug: true }",
      },
      {
        input: "flattenSettings({ tags: ['a', 'b'], ui: { theme: { dark: false } } })",
        output: "{ tags: ['a', 'b'], 'ui.theme.dark': false }",
        explanation: 'Arrays are leaves; nested objects are followed to any depth.',
      },
    ],
    starterCode: `function flattenSettings(settings) {
  // TODO: turn nested objects into dot-separated keys
  return {};
}
`,
    evaluation: { kind: 'function', entryPoint: 'flattenSettings', comparator: 'deepEqual' },
    visibleTests: [
      {
        id: 'v1',
        description: 'flattens one level',
        call: "flattenSettings({ db: { host: 'localhost', port: 5432 }, debug: true })",
        expected: '{"db.host":"localhost","db.port":5432,"debug":true}',
      },
      {
        id: 'v2',
        description: 'flattens several levels',
        call: "flattenSettings({ ui: { theme: { dark: false, accent: 'teal' } } })",
        expected: '{"ui.theme.dark":false,"ui.theme.accent":"teal"}',
      },
      {
        id: 'v3',
        description: 'arrays are leaf values',
        call: "flattenSettings({ tags: ['a', 'b'], mail: { to: ['ops@example.com'] } })",
        expected: '{"tags":["a","b"],"mail.to":["ops@example.com"]}',
      },
    ],
    hiddenTests: [
      { id: 'h1', description: 'null is a leaf', call: 'flattenSettings({ cache: { ttl: null } })', expected: '{"cache.ttl":null}' },
      { id: 'h2', description: 'empty nested object produces no keys', call: 'flattenSettings({ extra: {}, retries: 3 })', expected: '{"retries":3}' },
      { id: 'h3', description: 'empty input', call: 'flattenSettings({})', expected: '{}' },
      { id: 'h4', description: 'dates are leaves', call: 'flattenSettings({ audit: { since: new Date(0) } })', expected: '{"audit.since":"1970-01-01T00:00:00.000Z"}' },
      {
        id: 'h5',
        description: 'does not mutate the input',
        call: 'const input = { a: { b: 1 } }; flattenSettings(input); return input;',
        expected: '{"a":{"b":1}}',
      },
      {
        id: 'h6',
        description: 'objects inside arrays are not flattened',
        call: 'flattenSettings({ hooks: [{ url: "/a" }] })',
        expected: '{"hooks":[{"url":"/a"}]}',
      },
      {
        id: 'h7',
        description: 'null-prototype objects are flattened',
        call: 'const inner = Object.create(null); inner.level = "warn"; return flattenSettings({ log: inner });',
        expected: '{"log.level":"warn"}',
      },
    ],
    hints: [
      '`Object.entries` gives you each key and value; build the full key as `prefix + "." + key` when there is a prefix.',
      'Recurse when the value is a plain object, and copy the value otherwise.',
      '`typeof [] === "object"` and `typeof null === "object"`, so check `Object.getPrototypeOf(value)` to detect plain objects.',
    ],
    solution: {
      code: `function isPlainObject(value) {
  if (value === null || typeof value !== 'object') return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function flattenSettings(settings, prefix = '') {
  const result = {};
  for (const [key, value] of Object.entries(settings)) {
    const path = prefix ? \`\${prefix}.\${key}\` : key;
    if (isPlainObject(value)) {
      Object.assign(result, flattenSettings(value, path));
    } else {
      result[path] = value;
    }
  }
  return result;
}
`,
      explanation:
        'Each entry is either a plain object, which is flattened recursively with the extended key path, or a leaf that is stored under the full path. Checking the prototype keeps arrays, dates and `null` as leaves. An empty nested object contributes nothing because its recursive call returns `{}`.',
      complexity: 'O(n) time where n is the total number of keys, O(d) recursion depth',
    },
    commonMistakes: [
      'Recursing into arrays and producing keys like `tags.0`',
      'Crashing on `null` because `typeof null === "object"`',
      'Starting keys with a leading dot at the top level',
    ],
    estimatedMinutes: 15,
  },
  {
    id: 'js-hof-group-invoices',
    title: 'Group Invoices by Customer',
    language: 'javascript',
    topics: ['higher-order-functions', 'arrays', 'objects'],
    difficulty: 'easy',
    statement: `A billing dashboard needs invoices grouped in different ways: by customer, by month, by status. Write a reusable \`groupBy(items, getKey, mapValue)\`.

- \`getKey(item, index)\` returns the group for each item. Keys are converted to strings.
- \`mapValue(item, index)\` is optional. When given, the group stores its return value instead of the item.
- Groups appear in the order their key is first seen, and items keep their original order within a group.
- Any string can be a key, including names like \`"toString"\`.

Write it yourself rather than calling \`Object.groupBy\`.`,
    objectives: ['Accept functions as arguments', 'Provide a sensible default for an optional callback', 'Build an object of arrays safely'],
    inputOutput: 'groupBy(items: T[], getKey: (item: T, index: number) => unknown, mapValue?: (item: T, index: number) => U) => Record<string, (T | U)[]>',
    constraints: ['0 <= items.length <= 10^5'],
    examples: [
      {
        input: "groupBy(invoices, (inv) => inv.customer, (inv) => inv.total)",
        output: "{ acme: [10, 7], globex: [5] }",
        explanation: 'Invoices are grouped by customer and only their totals are kept.',
      },
      { input: 'groupBy([1, 2, 3, 4], (n) => n % 2)', output: "{ '1': [1, 3], '0': [2, 4] }" },
    ],
    starterCode: `function groupBy(items, getKey, mapValue) {
  // TODO: group items by the key that getKey returns
  return {};
}
`,
    evaluation: { kind: 'function', entryPoint: 'groupBy', comparator: 'deepEqual' },
    visibleTests: [
      {
        id: 'v1',
        description: 'groups invoices by customer',
        call: "groupBy([{ customer: 'acme', total: 10 }, { customer: 'globex', total: 5 }, { customer: 'acme', total: 7 }], (inv) => inv.customer)",
        expected: '{"acme":[{"customer":"acme","total":10},{"customer":"acme","total":7}],"globex":[{"customer":"globex","total":5}]}',
      },
      {
        id: 'v2',
        description: 'mapValue transforms stored values',
        call: "groupBy([{ customer: 'acme', total: 10 }, { customer: 'globex', total: 5 }, { customer: 'acme', total: 7 }], (inv) => inv.customer, (inv) => inv.total)",
        expected: '{"acme":[10,7],"globex":[5]}',
      },
      { id: 'v3', description: 'empty input', call: 'groupBy([], (x) => x)', expected: '{}' },
    ],
    hiddenTests: [
      { id: 'h1', description: 'numeric keys become strings', call: 'groupBy([1, 2, 3, 4, 5], (n) => n % 2)', expected: '{"1":[1,3,5],"0":[2,4]}' },
      {
        id: 'h2',
        description: 'groups keep first-seen order',
        call: "Object.keys(groupBy(['b1', 'a1', 'b2', 'c1'], (s) => s[0]))",
        expected: '["b","a","c"]',
      },
      {
        id: 'h3',
        description: 'getKey receives the index',
        call: "groupBy(['x', 'y', 'z'], (_, i) => (i < 2 ? 'first' : 'rest'))",
        expected: '{"first":["x","y"],"rest":["z"]}',
      },
      {
        id: 'h4',
        description: 'mapValue receives the index',
        call: "groupBy(['a', 'b'], () => 'all', (s, i) => s + i)",
        expected: '{"all":["a0","b1"]}',
      },
      {
        id: 'h5',
        description: 'keys that match Object.prototype names',
        call: "groupBy(['x', 'y'], (s) => (s === 'x' ? 'toString' : 'constructor'))",
        expected: '{"toString":["x"],"constructor":["y"]}',
      },
      {
        id: 'h6',
        description: 'does not mutate the input',
        call: 'const items = [3, 1, 2]; groupBy(items, (n) => n > 1); return items;',
        expected: '[3,1,2]',
      },
    ],
    hints: [
      'Give `mapValue` a default of `(item) => item` so the rest of the code can always call it.',
      'Create the group array the first time you see a key, then `push` into it.',
      '`if (!groups[key])` is fooled by inherited properties such as `toString`; use `Object.hasOwn` or an object without a prototype.',
    ],
    solution: {
      code: `function groupBy(items, getKey, mapValue = (item) => item) {
  const groups = {};
  items.forEach((item, index) => {
    const key = String(getKey(item, index));
    if (!Object.hasOwn(groups, key)) groups[key] = [];
    groups[key].push(mapValue(item, index));
  });
  return groups;
}
`,
      explanation:
        'Both callbacks are called once per item with the item and its index. The key is stringified, and `Object.hasOwn` makes sure inherited names like `toString` or `constructor` are treated as new groups. Object string keys keep insertion order, so groups appear in first-seen order.',
      complexity: 'O(n) time and O(n) space',
    },
    commonMistakes: [
      'Checking `if (!groups[key])`, which breaks for keys like `toString`',
      'Forgetting the default for `mapValue`',
      'Sorting the groups instead of keeping first-seen order',
    ],
    estimatedMinutes: 10,
  },
  {
    id: 'js-promises-timeout-guard',
    title: 'Timeout Guard for Slow Requests',
    language: 'javascript',
    topics: ['promises', 'timers', 'error-handling'],
    difficulty: 'medium',
    statement: `A checkout page calls a payment API that occasionally hangs. Write \`withTimeout(promise, ms)\` that returns a new promise which:

- resolves or rejects exactly like \`promise\` if it settles within \`ms\` milliseconds;
- otherwise rejects with an error whose \`name\` is \`"TimeoutError"\` and whose \`message\` is \`"Operation timed out after <ms>ms"\` (for example \`"Operation timed out after 10ms"\`).

\`promise\` may also be a plain value, which is treated as an already-resolved promise. Once the result is known, clear the timer so it does not keep running.`,
    objectives: ['Race a promise against a timer', 'Create a custom error type', 'Clean up timers when a promise settles'],
    inputOutput: 'withTimeout(promise: Promise<T> | T, ms: number) => Promise<T>',
    constraints: ['0 <= ms <= 10_000'],
    examples: [
      { input: 'await withTimeout(Promise.resolve(42), 50)', output: '42' },
      {
        input: "await withTimeout(new Promise((r) => setTimeout(() => r('late'), 40)), 10)",
        output: 'rejects with TimeoutError: Operation timed out after 10ms',
      },
    ],
    starterCode: `function withTimeout(promise, ms) {
  // TODO: reject with a TimeoutError if promise takes longer than ms
  return promise;
}
`,
    evaluation: { kind: 'function', entryPoint: 'withTimeout', comparator: 'deepEqual' },
    visibleTests: [
      { id: 'v1', description: 'passes a fast result through', call: 'withTimeout(Promise.resolve(42), 50)', expected: '42' },
      {
        id: 'v2',
        description: 'rejects slow promises with a TimeoutError',
        call: "try { await withTimeout(new Promise((r) => setTimeout(() => r('late'), 40)), 10); return 'no error'; } catch (e) { return e; }",
        expected: '"TimeoutError: Operation timed out after 10ms"',
      },
      {
        id: 'v3',
        description: 'passes the original rejection through',
        call: "try { await withTimeout(Promise.reject(new TypeError('bad input')), 50); return 'no error'; } catch (e) { return e; }",
        expected: '"TypeError: bad input"',
      },
    ],
    hiddenTests: [
      {
        id: 'h1',
        description: 'slow but in time',
        call: "withTimeout(new Promise((r) => setTimeout(() => r('ok'), 5)), 40)",
        expected: '"ok"',
      },
      {
        id: 'h2',
        description: 'timeout error is an Error instance',
        call: 'try { await withTimeout(new Promise(() => {}), 5); return false; } catch (e) { return e instanceof Error && e.name === "TimeoutError"; }',
        expected: 'true',
      },
      { id: 'h3', description: 'accepts a plain value', call: "withTimeout('plain', 10)", expected: '"plain"' },
      { id: 'h4', description: 'falsy results are preserved', call: 'withTimeout(Promise.resolve(0), 10)', expected: '0' },
      {
        id: 'h5',
        description: 'a late rejection is replaced by the timeout',
        call: "try { await withTimeout(new Promise((_, reject) => setTimeout(() => reject(new Error('late fail')), 30)), 5); return 'no error'; } catch (e) { return e; }",
        expected: '"TimeoutError: Operation timed out after 5ms"',
      },
      {
        id: 'h6',
        description: 'clears the timer once settled',
        call: 'const original = globalThis.clearTimeout; let cleared = 0; globalThis.clearTimeout = (id) => { cleared++; return original(id); }; try { await withTimeout(Promise.resolve(1), 1000); return cleared > 0; } finally { globalThis.clearTimeout = original; }',
        expected: 'true',
      },
    ],
    hints: [
      'Build a second promise that rejects after `ms` milliseconds using `setTimeout`.',
      '`Promise.race` settles with whichever promise settles first.',
      'A class that extends `Error` and sets `this.name` gives you a recognisable error; `.finally()` is a good place for `clearTimeout`.',
    ],
    solution: {
      code: `class TimeoutError extends Error {
  constructor(ms) {
    super(\`Operation timed out after \${ms}ms\`);
    this.name = 'TimeoutError';
  }
}

function withTimeout(promise, ms) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new TimeoutError(ms)), ms);
  });
  return Promise.race([Promise.resolve(promise), timeout]).finally(() => clearTimeout(timer));
}
`,
      explanation:
        'The timeout promise rejects with a `TimeoutError` after `ms`. `Promise.race` adopts whichever of the two settles first, so a fast result or rejection passes straight through. `Promise.resolve` lets plain values work, and `.finally` clears the timer in every case so nothing is left running.',
      complexity: 'O(1) time and space',
    },
    commonMistakes: [
      'Forgetting to clear the timer, leaving work scheduled after the result is known',
      'Resolving with `undefined` on timeout instead of rejecting',
      'Swallowing the original rejection instead of passing it through',
    ],
    estimatedMinutes: 15,
  },
  {
    id: 'js-promises-download-pool',
    title: 'Concurrency-Limited Download Pool',
    language: 'javascript',
    topics: ['promises', 'concurrency', 'async-await'],
    difficulty: 'hard',
    statement: `A podcast app downloads many episodes, but the CDN allows only a few connections at once. Write \`runPool(tasks, limit)\`.

- \`tasks\` is an array of functions. Calling a task starts its work and returns a promise (or a plain value).
- At most \`limit\` tasks may be running at the same time. As soon as one finishes, the next unstarted task begins; do not wait for a whole "batch" to finish.
- Tasks start in array order.
- \`runPool\` returns a promise for an array of results **in the same order as \`tasks\`**, regardless of finishing order.
- If any task rejects (or throws), the returned promise rejects with that error and **no further tasks are started**.
- If \`limit\` is not a positive integer, the returned promise rejects with a \`RangeError\`.`,
    objectives: ['Coordinate several async workers that share a queue', 'Preserve result order independently of completion order', 'Stop scheduling work after a failure'],
    inputOutput: 'runPool(tasks: (() => Promise<T> | T)[], limit: number) => Promise<T[]>',
    constraints: ['0 <= tasks.length <= 10^4', '1 <= limit'],
    examples: [
      {
        input: 'await runPool([slow, fast, fast, fast], 2)',
        output: '[slowResult, fast1, fast2, fast3]',
        explanation: 'While `slow` runs, the second slot works through the fast tasks one by one.',
      },
      { input: 'await runPool([], 3)', output: '[]' },
    ],
    starterCode: `async function runPool(tasks, limit) {
  // TODO: run at most \`limit\` tasks at the same time
  return [];
}
`,
    evaluation: { kind: 'function', entryPoint: 'runPool', comparator: 'deepEqual' },
    visibleTests: [
      {
        id: 'v1',
        description: 'results follow input order',
        call: `const job = (v, ms) => () => new Promise((r) => setTimeout(() => r(v), ms));
return runPool([job('a', 20), job('b', 5), job('c', 10)], 2);`,
        expected: '["a","b","c"]',
      },
      {
        id: 'v2',
        description: 'never exceeds the limit',
        call: `let active = 0;
let peak = 0;
const job = (ms) => async () => {
  active++;
  peak = Math.max(peak, active);
  await new Promise((r) => setTimeout(r, ms));
  active--;
  return ms;
};
await runPool([job(10), job(5), job(15), job(5), job(5)], 2);
return peak;`,
        expected: '2',
      },
      { id: 'v3', description: 'empty task list', call: 'runPool([], 3)', expected: '[]' },
    ],
    hiddenTests: [
      {
        id: 'h1',
        description: 'starts the next task as soon as a slot frees up',
        call: `const log = [];
const job = (name, ms) => async () => {
  log.push('start ' + name);
  await new Promise((r) => setTimeout(r, ms));
  log.push('end ' + name);
  return name;
};
await runPool([job('a', 45), job('b', 5), job('c', 5), job('d', 5)], 2);
return log;`,
        expected: '["start a","start b","end b","start c","end c","start d","end d","end a"]',
      },
      {
        id: 'h2',
        description: 'limit larger than the task count runs everything at once',
        call: `let active = 0;
let peak = 0;
const job = async () => {
  active++;
  peak = Math.max(peak, active);
  await new Promise((r) => setTimeout(r, 5));
  active--;
};
await runPool([job, job, job], 10);
return peak;`,
        expected: '3',
      },
      {
        id: 'h3',
        description: 'rejects with the first failure',
        call: `const ok = () => new Promise((r) => setTimeout(() => r('ok'), 5));
const fail = () => new Promise((_, reject) => setTimeout(() => reject(new Error('disk full')), 2));
try {
  await runPool([ok, fail, ok], 2);
  return 'no error';
} catch (e) {
  return e;
}`,
        expected: '"Error: disk full"',
      },
      {
        id: 'h4',
        description: 'no new tasks start after a failure',
        call: `const started = [];
const job = (name, ms, fails) => () => {
  started.push(name);
  return new Promise((r, reject) => setTimeout(() => (fails ? reject(new Error(name)) : r(name)), ms));
};
try {
  await runPool([job('a', 5, true), job('b', 20), job('c', 5), job('d', 5)], 2);
} catch {}
await new Promise((r) => setTimeout(r, 40));
return started;`,
        expected: '["a","b"]',
      },
      {
        id: 'h5',
        description: 'plain values and synchronous tasks work',
        call: 'runPool([() => 1, () => Promise.resolve(2), () => 3], 1)',
        expected: '[1,2,3]',
      },
      {
        id: 'h6',
        description: 'a task that throws synchronously rejects the pool',
        call: `try {
  await runPool([() => { throw new TypeError('bad task'); }], 1);
  return 'no error';
} catch (e) {
  return e;
}`,
        expected: '"TypeError: bad task"',
      },
      {
        id: 'h7',
        description: 'invalid limit rejects with RangeError',
        call: "try { await runPool([() => 1], 0); return 'no error'; } catch (e) { return e instanceof RangeError; }",
        expected: 'true',
      },
    ],
    hints: [
      'Think of `limit` workers that each repeatedly take the next unstarted task from a shared index.',
      'Store each result at the index of its task rather than pushing, so order is preserved.',
      'A shared `failed` flag lets every worker stop picking up tasks once something has gone wrong.',
      '`Promise.all` over the workers resolves when all of them finish and rejects as soon as one throws.',
    ],
    solution: {
      code: `async function runPool(tasks, limit) {
  if (!Number.isInteger(limit) || limit < 1) {
    throw new RangeError('limit must be a positive integer');
  }

  const results = new Array(tasks.length);
  let next = 0;
  let failed = false;

  async function worker() {
    while (!failed && next < tasks.length) {
      const index = next++;
      try {
        results[index] = await tasks[index]();
      } catch (error) {
        failed = true;
        throw error;
      }
    }
  }

  const workerCount = Math.min(limit, tasks.length);
  await Promise.all(Array.from({ length: workerCount }, () => worker()));
  return results;
}
`,
      explanation:
        'Up to `limit` workers share one cursor (`next`). Each worker claims an index synchronously, so no task runs twice, awaits it, stores the result at that index and loops for the next one. This keeps exactly `limit` tasks in flight until the queue drains. When a task fails, the flag stops every worker from claiming more work, and `Promise.all` rejects with that error. Because `runPool` is `async`, a bad `limit` turns into a rejected promise.',
      complexity: 'O(n) time overhead beyond the tasks themselves, O(n) space for results',
    },
    commonMistakes: [
      'Running tasks in fixed batches with `Promise.all`, so one slow task blocks its batch',
      'Pushing results in completion order instead of storing them by index',
      'Calling every task up front (e.g. `tasks.map((t) => t())`), which starts them all at once',
      'Continuing to start tasks after one has failed',
    ],
    estimatedMinutes: 30,
  },
  {
    id: 'js-async-retry-flaky-uploads',
    title: 'Retry Flaky Uploads with Backoff',
    language: 'javascript',
    topics: ['async-await', 'promises', 'error-handling'],
    difficulty: 'medium',
    statement: `Uploads to a storage bucket sometimes fail with temporary network errors. Write \`retry(fn, options)\` that keeps calling \`fn\` until it succeeds.

Options (all optional):

- \`attempts\` — maximum number of calls, default \`3\`
- \`delayMs\` — wait before the second call, default \`10\`
- \`backoff\` — multiplier for each following wait, default \`2\` (waits are \`delayMs\`, \`delayMs * backoff\`, \`delayMs * backoff²\`, …)
- \`shouldRetry(error)\` — return \`false\` to stop retrying immediately, default: always retry

Behaviour:

- \`fn\` is called with the 1-based attempt number and may return a value or a promise. It may also throw synchronously.
- Resolve with the first successful result.
- If every attempt fails, or \`shouldRetry\` returns \`false\`, reject with the **last** error.
- Do not wait after the final failed attempt.`,
    objectives: ['Use try/catch with await inside a loop', 'Implement exponential backoff with a promise-based sleep', 'Make retry decisions configurable'],
    inputOutput: 'retry(fn: (attempt: number) => T | Promise<T>, options?: { attempts?: number; delayMs?: number; backoff?: number; shouldRetry?: (error: unknown) => boolean }) => Promise<T>',
    constraints: ['1 <= attempts <= 20', '0 <= delayMs <= 1000'],
    examples: [
      {
        input: 'await retry(uploadChunk, { attempts: 4, delayMs: 100 })',
        output: 'the upload result',
        explanation: 'If the first two calls fail, waits are 100ms then 200ms before the third call.',
      },
      {
        input: 'await retry(() => { throw new Error("offline"); }, { attempts: 2, delayMs: 1 })',
        output: 'rejects with Error: offline',
      },
    ],
    starterCode: `async function retry(fn, options = {}) {
  // TODO: retry fn with exponential backoff
  return fn(1);
}
`,
    evaluation: { kind: 'function', entryPoint: 'retry', comparator: 'deepEqual' },
    visibleTests: [
      {
        id: 'v1',
        description: 'succeeds on a later attempt',
        call: "let n = 0; return retry(async () => { n++; if (n < 3) throw new Error('flaky'); return 'saved'; }, { attempts: 3, delayMs: 1 });",
        expected: '"saved"',
      },
      {
        id: 'v2',
        description: 'rejects with the last error after all attempts fail',
        call: "try { await retry(async (attempt) => { throw new Error('fail ' + attempt); }, { attempts: 2, delayMs: 1 }); return 'no error'; } catch (e) { return e; }",
        expected: '"Error: fail 2"',
      },
      {
        id: 'v3',
        description: 'passes the attempt number',
        call: "const seen = []; await retry(async (a) => { seen.push(a); if (a < 3) throw new Error('x'); return a; }, { attempts: 5, delayMs: 1 }); return seen;",
        expected: '[1,2,3]',
      },
    ],
    hiddenTests: [
      {
        id: 'h1',
        description: 'calls once when the first attempt succeeds',
        call: "let n = 0; const value = await retry(async () => { n++; return 'first'; }, { delayMs: 1 }); return [value, n];",
        expected: '["first",1]',
      },
      {
        id: 'h2',
        description: 'shouldRetry can stop early',
        call: "let n = 0; try { await retry(async () => { n++; throw new TypeError('bad request'); }, { attempts: 5, delayMs: 1, shouldRetry: (e) => !(e instanceof TypeError) }); return 'no error'; } catch (e) { return [n, e.name]; }",
        expected: '[1,"TypeError"]',
      },
      {
        id: 'h3',
        description: 'defaults to three attempts',
        call: "let n = 0; try { await retry(() => { n++; throw new Error('down'); }, { delayMs: 1 }); } catch {} return n;",
        expected: '3',
      },
      {
        id: 'h4',
        description: 'waits grow by the backoff factor',
        call: "const times = []; try { await retry(async () => { times.push(Date.now()); throw new Error('x'); }, { attempts: 3, delayMs: 10, backoff: 2 }); } catch {} const gaps = [times[1] - times[0], times[2] - times[1]]; return gaps[0] >= 8 && gaps[1] >= 17 && gaps[1] < 500;",
        expected: 'true',
      },
      {
        id: 'h5',
        description: 'no wait after the final failure',
        call: "const start = Date.now(); try { await retry(async () => { throw new Error('x'); }, { attempts: 1, delayMs: 40 }); } catch {} return Date.now() - start < 30;",
        expected: 'true',
      },
      {
        id: 'h6',
        description: 'synchronous functions and throws are supported',
        call: "let n = 0; return retry(() => { n++; if (n < 2) throw new Error('x'); return 'ok ' + n; }, { delayMs: 1 });",
        expected: '"ok 2"',
      },
    ],
    hints: [
      'A `for` loop from 1 to `attempts` with `try { return await fn(attempt); } catch { ... }` covers most of it.',
      'Write a tiny helper that returns `new Promise((resolve) => setTimeout(resolve, ms))` and `await` it between attempts.',
      'The wait before attempt `k + 1` is `delayMs * backoff ** (k - 1)`.',
      'Remember the error in a variable outside the loop so you can throw it after the loop ends.',
    ],
    solution: {
      code: `const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function retry(fn, { attempts = 3, delayMs = 10, backoff = 2, shouldRetry = () => true } = {}) {
  let lastError;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      return await fn(attempt);
    } catch (error) {
      lastError = error;
      if (attempt === attempts || !shouldRetry(error)) break;
      await wait(delayMs * backoff ** (attempt - 1));
    }
  }
  throw lastError;
}
`,
      explanation:
        '`return await fn(attempt)` inside `try` catches both synchronous throws and rejected promises. On failure the error is remembered; the loop stops on the last attempt or when `shouldRetry` says no, otherwise it sleeps for an exponentially growing delay. After the loop the last error is rethrown, which rejects the promise returned by the async function.',
      complexity: 'O(attempts) calls; total wait is delayMs · (backoff^(attempts-1) - 1) / (backoff - 1)',
    },
    commonMistakes: [
      '`return fn(attempt)` without `await`, so rejections escape the `try` block',
      'Sleeping after the final attempt',
      'Throwing the first error instead of the last one',
      'Forgetting that `fn` may throw synchronously',
    ],
    estimatedMinutes: 20,
  },
  {
    id: 'js-recursion-outline-numbering',
    title: 'Number a Document Outline',
    language: 'javascript',
    topics: ['recursion', 'arrays', 'strings'],
    difficulty: 'medium',
    statement: `A documentation tool renders a table of contents from nested sections. Write \`numberOutline(sections)\` that returns one line per visible section, in reading order (a parent before its children).

Each section looks like \`{ title, children?, hidden? }\`.

- A line is: two spaces of indentation per nesting level, then the section number, a space, and the title.
- Section numbers are 1-based positions joined with dots: \`1\`, \`1.1\`, \`1.2\`, \`1.2.1\`, \`2\`, …
- Sections with \`hidden: true\` are skipped together with all of their children, and they do **not** use up a number.

\`\`\`js
numberOutline([
  { title: 'Intro', children: [{ title: 'Goals' }, { title: 'Scope' }] },
  { title: 'Setup' },
])
// ['1 Intro', '  1.1 Goals', '  1.2 Scope', '2 Setup']
\`\`\``,
    objectives: ['Traverse a tree depth-first with recursion', 'Pass context (the number path) down through recursive calls', 'Combine results from nested calls'],
    inputOutput: 'numberOutline(sections: { title: string; children?: Section[]; hidden?: boolean }[]) => string[]',
    constraints: ['Total sections <= 10^4', 'Nesting depth <= 50'],
    examples: [
      {
        input: "numberOutline([{ title: 'Intro', children: [{ title: 'Goals' }] }, { title: 'Setup' }])",
        output: "['1 Intro', '  1.1 Goals', '2 Setup']",
      },
      {
        input: "numberOutline([{ title: 'Draft', hidden: true }, { title: 'Final' }])",
        output: "['1 Final']",
        explanation: 'Hidden sections do not use up a number.',
      },
    ],
    starterCode: `function numberOutline(sections) {
  // TODO: number each visible section recursively
  return [];
}
`,
    evaluation: { kind: 'function', entryPoint: 'numberOutline', comparator: 'deepEqual' },
    visibleTests: [
      { id: 'v1', description: 'flat list', call: "numberOutline([{ title: 'Intro' }, { title: 'Setup' }])", expected: '["1 Intro","2 Setup"]' },
      {
        id: 'v2',
        description: 'one level of children',
        call: "numberOutline([{ title: 'Intro', children: [{ title: 'Goals' }, { title: 'Scope' }] }, { title: 'Setup' }])",
        expected: '["1 Intro","  1.1 Goals","  1.2 Scope","2 Setup"]',
      },
      { id: 'v3', description: 'empty outline', call: 'numberOutline([])', expected: '[]' },
    ],
    hiddenTests: [
      {
        id: 'h1',
        description: 'three levels deep',
        call: "numberOutline([{ title: 'API', children: [{ title: 'Auth', children: [{ title: 'Tokens' }, { title: 'Scopes' }] }, { title: 'Limits' }] }])",
        expected: '["1 API","  1.1 Auth","    1.1.1 Tokens","    1.1.2 Scopes","  1.2 Limits"]',
      },
      {
        id: 'h2',
        description: 'hidden sections do not use a number',
        call: "numberOutline([{ title: 'A' }, { title: 'Draft', hidden: true }, { title: 'B' }])",
        expected: '["1 A","2 B"]',
      },
      {
        id: 'h3',
        description: 'hidden parent hides its children',
        call: "numberOutline([{ title: 'Old', hidden: true, children: [{ title: 'Child' }] }, { title: 'New', children: [{ title: 'Kid', hidden: true }, { title: 'Kept' }] }])",
        expected: '["1 New","  1.1 Kept"]',
      },
      {
        id: 'h4',
        description: 'empty children array',
        call: "numberOutline([{ title: 'Solo', children: [] }])",
        expected: '["1 Solo"]',
      },
      {
        id: 'h5',
        description: 'numbering restarts inside each parent',
        call: "numberOutline([{ title: 'A', children: [{ title: 'a1' }] }, { title: 'B', children: [{ title: 'b1' }, { title: 'b2' }] }])",
        expected: '["1 A","  1.1 a1","2 B","  2.1 b1","  2.2 b2"]',
      },
      {
        id: 'h6',
        description: 'does not mutate the input',
        call: "const outline = [{ title: 'X', children: [{ title: 'Y' }] }]; numberOutline(outline); return outline;",
        expected: '[{"title":"X","children":[{"title":"Y"}]}]',
      },
    ],
    hints: [
      'Write a helper (or add a parameter) that also receives the number path of the parent, e.g. `[2, 1]`.',
      'Keep a separate counter for each list of siblings and only increase it for visible sections.',
      'The indentation depth equals the length of the parent path.',
    ],
    solution: {
      code: `function numberOutline(sections, parentPath = []) {
  const lines = [];
  let position = 0;
  for (const section of sections) {
    if (section.hidden) continue;
    position += 1;
    const path = [...parentPath, position];
    lines.push(\`\${'  '.repeat(parentPath.length)}\${path.join('.')} \${section.title}\`);
    if (section.children?.length) {
      lines.push(...numberOutline(section.children, path));
    }
  }
  return lines;
}
`,
      explanation:
        'Each call handles one list of siblings. It counts only visible sections, builds the full number path from the parent path plus the position, emits the line, and then recurses into the children with the new path. Skipping a hidden section with `continue` also skips its whole subtree.',
      complexity: 'O(n · d) time and space, where d is the depth (each line includes its full number path)',
    },
    commonMistakes: [
      'Using one global counter instead of one counter per sibling list',
      'Counting hidden sections when numbering',
      'Adding children after all siblings instead of directly after their parent',
    ],
    estimatedMinutes: 20,
  },
  {
    id: 'js-maps-sets-package-build-order',
    title: 'Resolve Package Build Order',
    language: 'javascript',
    topics: ['maps-sets', 'graphs', 'sorting'],
    difficulty: 'hard',
    statement: `A monorepo build tool must build each package after the packages it depends on. Write \`buildOrder(packages)\`, where \`packages\` maps each package name to an array of its dependencies.

- Return every package name exactly once, each one after all of its dependencies.
- Dependencies that are not keys of \`packages\` are external (already installed) and are ignored.
- When several packages are ready to build at the same time, choose the one that comes first in default string order (\`Array.prototype.sort\`).
- A dependency listed twice counts once.
- If some packages can never be built because of a dependency cycle, throw an \`Error\` with the message \`"Circular dependency among: <names>"\`, where \`<names>\` lists every package that could not be scheduled, sorted and joined with \`", "\`.`,
    objectives: ['Model a dependency graph with Map and Set', 'Process items in dependency order with a ready queue', 'Detect cycles from leftover work'],
    inputOutput: 'buildOrder(packages: Record<string, string[]>) => string[]',
    constraints: ['0 <= number of packages <= 2000', 'Package names are non-empty strings'],
    examples: [
      {
        input: "buildOrder({ app: ['ui', 'api'], ui: ['core'], api: ['core'], core: [] })",
        output: "['core', 'api', 'ui', 'app']",
        explanation: 'After `core`, both `api` and `ui` are ready; `api` comes first alphabetically.',
      },
      {
        input: "buildOrder({ a: ['b'], b: ['a'] })",
        output: 'throws Error: Circular dependency among: a, b',
      },
    ],
    starterCode: `function buildOrder(packages) {
  // TODO: order packages so dependencies come first
  return Object.keys(packages);
}
`,
    evaluation: { kind: 'function', entryPoint: 'buildOrder', comparator: 'deepEqual' },
    visibleTests: [
      {
        id: 'v1',
        description: 'dependencies come first',
        call: "buildOrder({ app: ['ui', 'api'], ui: ['core'], api: ['core'], core: [] })",
        expected: '["core","api","ui","app"]',
      },
      { id: 'v2', description: 'independent packages in string order', call: 'buildOrder({ zeta: [], alpha: [], mid: [] })', expected: '["alpha","mid","zeta"]' },
      {
        id: 'v3',
        description: 'external dependencies are ignored',
        call: "buildOrder({ web: ['react', 'utils'], utils: ['lodash'] })",
        expected: '["utils","web"]',
      },
    ],
    hiddenTests: [
      {
        id: 'h1',
        description: 'two-package cycle',
        call: "try { buildOrder({ a: ['b'], b: ['a'], c: [] }); return 'no error'; } catch (e) { return e; }",
        expected: '"Error: Circular dependency among: a, b"',
      },
      {
        id: 'h2',
        description: 'packages that depend on a cycle are also reported',
        call: "try { buildOrder({ a: ['b'], b: ['c'], c: ['a'], d: ['a'], e: [] }); return 'no error'; } catch (e) { return e; }",
        expected: '"Error: Circular dependency among: a, b, c, d"',
      },
      {
        id: 'h3',
        description: 'self dependency is a cycle',
        call: "try { buildOrder({ solo: ['solo'] }); return 'no error'; } catch (e) { return e; }",
        expected: '"Error: Circular dependency among: solo"',
      },
      { id: 'h4', description: 'duplicate dependencies count once', call: "buildOrder({ app: ['lib', 'lib'], lib: [] })", expected: '["lib","app"]' },
      { id: 'h5', description: 'no packages', call: 'buildOrder({})', expected: '[]' },
      {
        id: 'h6',
        description: 'newly ready packages compete with waiting ones',
        call: "buildOrder({ b: [], a: ['c'], c: [], d: ['b'] })",
        expected: '["b","c","a","d"]',
      },
      {
        id: 'h7',
        description: 'long chain',
        call: "buildOrder({ e: ['d'], d: ['c'], c: ['b'], b: ['a'], a: [] })",
        expected: '["a","b","c","d","e"]',
      },
    ],
    hints: [
      'For each package, keep a `Set` of dependencies that are not built yet, and a `Map` from each package to the packages waiting on it.',
      'Start with every package whose pending set is empty. Repeatedly take the smallest ready name, add it to the result, and remove it from its dependents\' pending sets.',
      'If the loop ends before every package is in the result, the remaining packages are stuck behind a cycle.',
    ],
    solution: {
      code: `function buildOrder(packages) {
  const names = Object.keys(packages);
  const known = new Set(names);
  const pending = new Map(); // package -> Set of unbuilt dependencies
  const dependents = new Map(); // package -> Set of packages waiting on it

  for (const name of names) {
    const deps = new Set(packages[name].filter((dep) => known.has(dep)));
    pending.set(name, deps);
    for (const dep of deps) {
      if (!dependents.has(dep)) dependents.set(dep, new Set());
      dependents.get(dep).add(name);
    }
  }

  const ready = names.filter((name) => pending.get(name).size === 0);
  const order = [];
  while (ready.length > 0) {
    ready.sort();
    const name = ready.shift();
    order.push(name);
    for (const dependent of dependents.get(name) ?? []) {
      const deps = pending.get(dependent);
      deps.delete(name);
      if (deps.size === 0) ready.push(dependent);
    }
  }

  if (order.length < names.length) {
    const built = new Set(order);
    const stuck = names.filter((name) => !built.has(name)).sort();
    throw new Error(\`Circular dependency among: \${stuck.join(', ')}\`);
  }
  return order;
}
`,
      explanation:
        'This is a topological sort (Kahn\'s algorithm). Each package has a `Set` of unbuilt internal dependencies, which also removes duplicates, and a `Map` records who is waiting on whom. Packages with nothing pending are ready; the smallest ready name is built next, which may make its dependents ready. Packages in or behind a cycle never reach zero pending dependencies, so they are left over and reported.',
      complexity: 'O(V log V · V + E) with the simple re-sort of the ready list; O(V + E) space. A min-heap would bring it to O((V + E) log V).',
    },
    commonMistakes: [
      'Treating external dependencies as missing packages and reporting a cycle',
      'Recursing depth-first without a visiting set, which loops forever on cycles',
      'Sorting only once at the start, so newly ready packages are not ordered correctly',
      'Counting duplicate dependencies twice',
    ],
    estimatedMinutes: 35,
  },
  {
    id: 'js-generators-lazy-event-pipeline',
    title: 'Lazy Event Stream Pipeline',
    language: 'javascript',
    topics: ['iterators-generators', 'higher-order-functions'],
    difficulty: 'hard',
    statement: `An analytics worker reads an endless stream of events and only needs the first few that match. Write \`lazy(iterable)\` that wraps any iterable (array, string, Set, Map, generator…) in a chainable, **lazy** pipeline with these methods:

- \`map(fn)\` — a new pipeline yielding \`fn(value)\` for each value
- \`filter(predicate)\` — a new pipeline yielding only values where \`predicate(value)\` is truthy
- \`take(n)\` — a new pipeline yielding at most the first \`n\` values
- \`toArray()\` — runs the pipeline and returns the values in an array

Every pipeline is itself iterable, so \`[...lazy(x).map(f)]\` and \`for...of\` work.

Laziness rules:

- No callback runs until the pipeline is consumed.
- Values flow through the whole chain one at a time (\`map\` then \`filter\` for the first value, then for the second, …).
- \`take(n)\` must not pull more than \`n\` values from its source, so it works on infinite generators. When it stops early, the source iterator is closed (its \`finally\` blocks run).
- A pipeline built on a re-iterable source (like an array) can be consumed more than once, and building one pipeline from another never changes the original.`,
    objectives: ['Write generator functions', 'Implement the iterable protocol', 'Compose lazy transformations that work on infinite sequences'],
    inputOutput: 'lazy(iterable: Iterable<T>) => { map, filter, take, toArray, [Symbol.iterator] }',
    constraints: ['Callbacks are synchronous', '0 <= n'],
    examples: [
      { input: 'lazy([1, 2, 3, 4]).map((x) => x * 10).filter((x) => x > 15).toArray()', output: '[20, 30, 40]' },
      {
        input: 'lazy(naturals()).filter((n) => n % 3 === 0).take(4).toArray()',
        output: '[3, 6, 9, 12]',
        explanation: '`naturals` is an infinite generator; only 12 values are ever pulled.',
      },
    ],
    starterCode: `function lazy(iterable) {
  // TODO: return a lazy, chainable, iterable pipeline
  return {
    map(fn) {},
    filter(predicate) {},
    take(n) {},
    toArray() {},
  };
}
`,
    evaluation: { kind: 'function', entryPoint: 'lazy', comparator: 'deepEqual' },
    visibleTests: [
      {
        id: 'v1',
        description: 'map then filter',
        call: 'lazy([1, 2, 3, 4]).map((x) => x * 10).filter((x) => x > 15).toArray()',
        expected: '[20,30,40]',
      },
      {
        id: 'v2',
        description: 'works on an infinite generator',
        call: `function* naturals() {
  let n = 1;
  while (true) yield n++;
}
return lazy(naturals()).filter((n) => n % 3 === 0).take(4).toArray();`,
        expected: '[3,6,9,12]',
      },
      {
        id: 'v3',
        description: 'pipelines are iterable',
        call: "[...lazy('abc').map((c) => c.toUpperCase())]",
        expected: '["A","B","C"]',
      },
    ],
    hiddenTests: [
      {
        id: 'h1',
        description: 'nothing runs before consumption',
        call: 'let calls = 0; const seq = lazy([1, 2, 3]).map((x) => { calls++; return x; }); const before = calls; seq.toArray(); return [before, calls];',
        expected: '[0,3]',
      },
      {
        id: 'h2',
        description: 'take does not over-pull',
        call: `let pulled = 0;
function* source() {
  while (true) {
    pulled++;
    yield pulled;
  }
}
lazy(source()).map((x) => x * 2).take(3).toArray();
return pulled;`,
        expected: '3',
      },
      {
        id: 'h3',
        description: 'take(0) pulls nothing',
        call: `let pulled = 0;
function* source() {
  while (true) yield ++pulled;
}
return [lazy(source()).take(0).toArray(), pulled];`,
        expected: '[[],0]',
      },
      {
        id: 'h4',
        description: 'values flow one at a time',
        call: "const log = []; lazy([1, 2]).map((x) => { log.push('map ' + x); return x; }).filter((x) => { log.push('filter ' + x); return true; }).toArray(); return log;",
        expected: '["map 1","filter 1","map 2","filter 2"]',
      },
      {
        id: 'h5',
        description: 'branches from one pipeline are independent',
        call: 'const base = lazy([1, 2, 3]); const doubled = base.map((x) => x * 2); const odd = base.filter((x) => x % 2); return [doubled.toArray(), odd.toArray(), base.toArray(), doubled.toArray()];',
        expected: '[[2,4,6],[1,3],[1,2,3],[2,4,6]]',
      },
      {
        id: 'h6',
        description: 'works with Map entries',
        call: "lazy(new Map([['a', 1], ['b', 2]])).map(([k, v]) => k + v).toArray()",
        expected: '["a1","b2"]',
      },
      {
        id: 'h7',
        description: 'closes the source when take stops early',
        call: `let closed = false;
function* source() {
  try {
    yield 1;
    yield 2;
    yield 3;
  } finally {
    closed = true;
  }
}
const first = lazy(source()).take(1).toArray();
return [first, closed];`,
        expected: '[[1],true]',
      },
    ],
    hints: [
      'Store a function that creates a fresh iterator, rather than an iterator itself, so pipelines can be re-run.',
      'Each method can return a new pipeline whose iterator is a generator function looping over the previous pipeline with `for...of`.',
      'In `take`, check the count right after yielding, and return before asking the source for another value.',
      'Leaving a `for...of` loop early (via `return` or `break`) automatically calls the source iterator\'s `return()` method.',
    ],
    solution: {
      code: `function lazy(iterable) {
  return pipeline(() => iterable[Symbol.iterator]());
}

function pipeline(makeIterator) {
  const source = { [Symbol.iterator]: makeIterator };
  return {
    [Symbol.iterator]: makeIterator,
    map(fn) {
      return pipeline(function* () {
        for (const value of source) yield fn(value);
      });
    },
    filter(predicate) {
      return pipeline(function* () {
        for (const value of source) {
          if (predicate(value)) yield value;
        }
      });
    },
    take(n) {
      return pipeline(function* () {
        if (n <= 0) return;
        let count = 0;
        for (const value of source) {
          yield value;
          count += 1;
          if (count >= n) return;
        }
      });
    },
    toArray() {
      return [...source];
    },
  };
}
`,
      explanation:
        'A pipeline is just a factory for iterators. `map`, `filter` and `take` each wrap the previous pipeline in a generator function, so nothing runs until someone iterates, and each value travels through the whole chain before the next one is requested. `take` returns right after yielding its n-th value, so it never pulls an extra value, and leaving the `for...of` early closes the source. Because every iteration calls the factory again, array-based pipelines can be consumed repeatedly and branches never interfere.',
      complexity: 'O(k) time for k values actually consumed through the chain; O(1) extra space per stage (plus the output array for toArray)',
    },
    commonMistakes: [
      'Eagerly converting to an array in `map`/`filter`, which hangs on infinite sources',
      'Checking the `take` limit before yielding, which pulls one extra value',
      'Storing a single shared iterator, so a pipeline can only be consumed once',
      'Forgetting `[Symbol.iterator]`, so spread and `for...of` fail',
    ],
    estimatedMinutes: 35,
  },
  {
    id: 'js-errors-safe-config-parse',
    title: 'Parse Config Without Crashing',
    language: 'javascript',
    topics: ['error-handling', 'json'],
    difficulty: 'easy',
    statement: `A deployment script reads a JSON config file written by hand. A typo should produce a clear message, not crash the script. Write \`parseConfig(text)\` that **never throws** and returns a result object:

- \`{ ok: true, config }\` when \`text\` is valid JSON whose top-level value is an object (not an array and not \`null\`).
- \`{ ok: false, error: 'Config is empty' }\` when \`text\` is not a string, or is empty or only whitespace.
- \`{ ok: false, error: 'Invalid JSON' }\` when \`JSON.parse\` fails.
- \`{ ok: false, error: 'Config must be an object' }\` when the JSON is valid but its top-level value is not an object.

Check the conditions in that order.`,
    objectives: ['Catch exceptions from a throwing API', 'Return a result object instead of throwing', 'Distinguish arrays and null from objects'],
    inputOutput: "parseConfig(text: unknown) => { ok: true; config: object } | { ok: false; error: string }",
    constraints: ['text.length <= 10^6'],
    examples: [
      { input: 'parseConfig(\'{"port": 8080}\')', output: '{ ok: true, config: { port: 8080 } }' },
      { input: "parseConfig('{port: 8080}')", output: "{ ok: false, error: 'Invalid JSON' }", explanation: 'JSON keys must be quoted.' },
    ],
    starterCode: `function parseConfig(text) {
  // TODO: this must never throw
  return { ok: true, config: JSON.parse(text) };
}
`,
    evaluation: { kind: 'function', entryPoint: 'parseConfig', comparator: 'deepEqual' },
    visibleTests: [
      { id: 'v1', description: 'valid object', call: 'parseConfig(\'{"port": 8080}\')', expected: '{"ok":true,"config":{"port":8080}}' },
      { id: 'v2', description: 'invalid JSON', call: "parseConfig('{port: 8080}')", expected: '{"ok":false,"error":"Invalid JSON"}' },
      { id: 'v3', description: 'empty string', call: "parseConfig('')", expected: '{"ok":false,"error":"Config is empty"}' },
    ],
    hiddenTests: [
      { id: 'h1', description: 'whitespace only', call: 'parseConfig("   \\n\\t ")', expected: '{"ok":false,"error":"Config is empty"}' },
      { id: 'h2', description: 'array is rejected', call: "parseConfig('[1, 2]')", expected: '{"ok":false,"error":"Config must be an object"}' },
      { id: 'h3', description: 'null is rejected', call: "parseConfig('null')", expected: '{"ok":false,"error":"Config must be an object"}' },
      { id: 'h4', description: 'number is rejected', call: "parseConfig('42')", expected: '{"ok":false,"error":"Config must be an object"}' },
      { id: 'h5', description: 'non-string input', call: 'parseConfig(undefined)', expected: '{"ok":false,"error":"Config is empty"}' },
      {
        id: 'h6',
        description: 'nested config',
        call: 'parseConfig(\'{"db": {"host": "localhost"}, "flags": ["a"]}\')',
        expected: '{"ok":true,"config":{"db":{"host":"localhost"},"flags":["a"]}}',
      },
      { id: 'h7', description: 'trailing garbage', call: 'parseConfig(\'{"a": 1} extra\')', expected: '{"ok":false,"error":"Invalid JSON"}' },
      {
        id: 'h8',
        description: 'never throws on broken input',
        call: "[parseConfig('{'), parseConfig('}'), parseConfig('\"unclosed')].every((r) => r.ok === false)",
        expected: 'true',
      },
    ],
    hints: [
      'Handle the empty case first with `typeof` and `trim()`.',
      'Wrap only `JSON.parse` in `try`/`catch`, and return the error result from the `catch` block.',
      '`typeof null` and `typeof []` are both `"object"`, so check for them explicitly.',
    ],
    solution: {
      code: `function parseConfig(text) {
  if (typeof text !== 'string' || text.trim() === '') {
    return { ok: false, error: 'Config is empty' };
  }

  let value;
  try {
    value = JSON.parse(text);
  } catch {
    return { ok: false, error: 'Invalid JSON' };
  }

  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return { ok: false, error: 'Config must be an object' };
  }
  return { ok: true, config: value };
}
`,
      explanation:
        'The function checks the cheap cases first, then wraps only the risky `JSON.parse` call in `try`/`catch` so other bugs are not hidden. The engine\'s own error message is replaced by a stable one. Finally it rejects `null`, arrays and primitives, which are valid JSON but not a usable config object.',
      complexity: 'O(n) time and space for parsing',
    },
    commonMistakes: [
      'Letting `JSON.parse` throw to the caller',
      'Treating `null` or arrays as valid configs',
      'Wrapping the whole function in `try` and hiding unrelated bugs',
    ],
    estimatedMinutes: 10,
  },
]);
