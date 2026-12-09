import { defineProblems } from './define';

/** Wraps a statement so a Python test can report which exception (if any) it raised. */
function raisesValueError(statement: string, setup = ''): string {
  const prefix = setup ? `${setup}\n` : '';
  return `${prefix}def __attempt():\n    try:\n        ${statement}\n        return "no error"\n    except ValueError:\n        return "ValueError"\n__attempt()`;
}

export default defineProblems([
  {
    id: 'py-lists-rolling-average',
    title: 'Sensor Rolling Average',
    language: 'python',
    topics: ['lists', 'sliding-window'],
    difficulty: 'easy',
    statement: `A temperature sensor reports one reading per minute. To smooth out noise, the dashboard shows a rolling average.

Write \`rolling_average(readings, window)\` that returns a list with the average of every run of \`window\` consecutive readings, in order.

- Round each average to **2 decimal places** with \`round\`.
- If \`window\` is larger than the number of readings, return an empty list.
- If \`window\` is less than \`1\`, raise a \`ValueError\`.
- Do not modify \`readings\`.`,
    objectives: ['Iterate over consecutive windows of a list', 'Reuse a running total instead of re-summing every window', 'Validate arguments with exceptions'],
    inputOutput: 'rolling_average(readings: list[float], window: int) -> list[float]',
    constraints: ['0 <= len(readings) <= 10^5', 'Readings are ints or floats'],
    examples: [
      { input: 'rolling_average([10, 20, 30, 40], 2)', output: '[15.0, 25.0, 35.0]' },
      { input: 'rolling_average([1, 1, 2], 3)', output: '[1.33]', explanation: '4 / 3 rounded to two decimals.' },
    ],
    starterCode: `def rolling_average(readings, window):
    # TODO
    pass
`,
    evaluation: { kind: 'function', entryPoint: 'rolling_average', comparator: 'deepEqual' },
    visibleTests: [
      { id: 'v1', description: 'window of two', call: 'rolling_average([10, 20, 30, 40], 2)', expected: '[15,25,35]' },
      { id: 'v2', description: 'window equals length', call: 'rolling_average([3, 4, 8], 3)', expected: '[5]' },
      { id: 'v3', description: 'fractional averages', call: 'rolling_average([1, 2, 2], 2)', expected: '[1.5,2]' },
    ],
    hiddenTests: [
      { id: 'h1', description: 'window larger than the data', call: 'rolling_average([1, 2], 5)', expected: '[]' },
      { id: 'h2', description: 'empty readings', call: 'rolling_average([], 1)', expected: '[]' },
      { id: 'h3', description: 'rounds to two decimals', call: 'rolling_average([1, 1, 2], 3)', expected: '[1.33]' },
      { id: 'h4', description: 'window of one returns the readings', call: 'rolling_average([7, -2, 3.5], 1)', expected: '[7,-2,3.5]' },
      { id: 'h5', description: 'window below one raises ValueError', call: raisesValueError('rolling_average([1, 2], 0)'), expected: '"ValueError"' },
      { id: 'h6', description: 'negative readings', call: 'rolling_average([-4, -2, 0, 2], 2)', expected: '[-3,-1,1]' },
      { id: 'h7', description: 'input is not modified', call: 'data = [5, 6, 7]\nresult = rolling_average(data, 2)\n[data, result]', expected: '[[5,6,7],[5.5,6.5]]' },
    ],
    hints: [
      'There are `len(readings) - window + 1` windows when the window fits.',
      'Check the invalid and too-large window cases before doing any work.',
      'Keep a running total: add the reading entering the window and subtract the one leaving it.',
    ],
    solution: {
      code: `def rolling_average(readings, window):
    if window < 1:
        raise ValueError("window must be at least 1")
    if window > len(readings):
        return []
    total = sum(readings[:window])
    averages = [round(total / window, 2)]
    for i in range(window, len(readings)):
        total += readings[i] - readings[i - window]
        averages.append(round(total / window, 2))
    return averages
`,
      explanation:
        'After validating the window, the first window is summed once. Each step then slides the window by one: the new reading is added and the reading that fell out is subtracted, so every average costs O(1) instead of O(window). Each average is rounded as it is appended.',
      complexity: 'O(n) time, O(n) space for the output',
    },
    commonMistakes: [
      'Producing one window too few (off-by-one in the range)',
      'Re-summing each window, which is O(n * window)',
      'Returning [] instead of raising when window is 0',
      'Using integer division //',
    ],
    estimatedMinutes: 10,
  },
  {
    id: 'py-strings-url-slug',
    title: 'Blog Post URL Slug',
    language: 'python',
    topics: ['strings', 'regular-expressions'],
    difficulty: 'easy',
    statement: `A blogging platform builds post URLs from titles. Write \`make_slug(title, max_length=60)\`:

- Convert to lowercase.
- Replace every run of characters that are **not** ASCII letters or digits with a single \`-\`.
- Remove any leading or trailing \`-\`.
- Cut the slug to at most \`max_length\` characters, then remove any trailing \`-\` left by the cut.

An input with no letters or digits produces an empty string.`,
    objectives: ['Normalise text with lower() and strip()', 'Collapse runs of characters with a regular expression or a loop', 'Apply slicing safely'],
    inputOutput: 'make_slug(title: str, max_length: int = 60) -> str',
    constraints: ['0 <= len(title) <= 1000', '1 <= max_length <= 200'],
    examples: [
      { input: 'make_slug("Hello, World!")', output: '"hello-world"' },
      { input: 'make_slug("C++ & Rust: a comparison")', output: '"c-rust-a-comparison"', explanation: 'The run " & " collapses to a single dash.' },
    ],
    starterCode: `def make_slug(title, max_length=60):
    # TODO
    pass
`,
    evaluation: { kind: 'function', entryPoint: 'make_slug', comparator: 'deepEqual' },
    visibleTests: [
      { id: 'v1', description: 'basic title', call: 'make_slug("Hello, World!")', expected: '"hello-world"' },
      { id: 'v2', description: 'extra spaces collapse', call: 'make_slug("  10 Tips for   Faster Builds  ")', expected: '"10-tips-for-faster-builds"' },
      { id: 'v3', description: 'symbols collapse', call: 'make_slug("C++ & Rust: a comparison")', expected: '"c-rust-a-comparison"' },
    ],
    hiddenTests: [
      { id: 'h1', description: 'empty title', call: 'make_slug("")', expected: '""' },
      { id: 'h2', description: 'only punctuation', call: 'make_slug("!!!---???")', expected: '""' },
      { id: 'h3', description: 'truncation drops a trailing dash', call: 'make_slug("Release notes for version two", 14)', expected: '"release-notes"' },
      { id: 'h4', description: 'underscores and dots are separators', call: 'make_slug("my_file.name.v2")', expected: '"my-file-name-v2"' },
      { id: 'h5', description: 'default maximum length is 60', call: 'make_slug("a" * 70)', expected: JSON.stringify('a'.repeat(60)) },
      { id: 'h6', description: 'an existing slug is unchanged', call: 'make_slug("already-a-slug")', expected: '"already-a-slug"' },
    ],
    hints: [
      'Lowercase first so you only need to keep `a-z` and `0-9`.',
      'The `re` module can replace a whole run of unwanted characters in one call: think of a negated character class followed by `+`.',
      'Strip dashes from both ends, slice, then strip dashes from the right once more.',
    ],
    solution: {
      code: `import re


def make_slug(title, max_length=60):
    slug = re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-")
    return slug[:max_length].rstrip("-")
`,
      explanation:
        'Lowercasing first means the pattern `[^a-z0-9]+` matches every run of characters that must become a separator, and `re.sub` replaces each run with a single dash. Stripping removes separators at the edges. Truncating can leave a dash at the end, so it is stripped again afterwards.',
      complexity: 'O(n) time and space',
    },
    commonMistakes: [
      'Replacing each character separately, producing "--" sequences',
      'Forgetting to strip after truncating',
      'Only replacing spaces, leaving punctuation in the URL',
    ],
    estimatedMinutes: 10,
  },
  {
    id: 'py-strings-word-wrap',
    title: 'Notification Text Wrapper',
    language: 'python',
    topics: ['strings', 'greedy'],
    difficulty: 'medium',
    statement: `A smartwatch shows notifications on a narrow screen. Write \`wrap_text(text, width)\` that splits \`text\` into lines no longer than \`width\` characters.

- Words are separated by any whitespace (spaces, tabs, newlines); runs of whitespace count as one separator.
- Fill lines **greedily**: put as many words on a line as fit, separated by single spaces.
- A word longer than \`width\` is first cut into pieces of exactly \`width\` characters (the last piece may be shorter); those pieces are then treated as ordinary words.
- Return the list of lines. Text with no words returns \`[]\`.
- If \`width\` is less than \`1\`, raise a \`ValueError\`.`,
    objectives: ['Tokenise text with str.split()', 'Build output with a greedy line-filling loop', 'Handle oversized tokens explicitly'],
    inputOutput: 'wrap_text(text: str, width: int) -> list[str]',
    constraints: ['0 <= len(text) <= 10^4', 'No line in the output may exceed width characters'],
    examples: [
      { input: 'wrap_text("the quick brown fox jumps", 10)', output: '["the quick", "brown fox", "jumps"]' },
      {
        input: 'wrap_text("abcdefg hi", 5)',
        output: '["abcde", "fg hi"]',
        explanation: '"abcdefg" becomes "abcde" and "fg"; the short piece can share a line with the next word.',
      },
    ],
    starterCode: `def wrap_text(text, width):
    # TODO
    pass
`,
    evaluation: { kind: 'function', entryPoint: 'wrap_text', comparator: 'deepEqual' },
    visibleTests: [
      { id: 'v1', description: 'greedy wrapping', call: 'wrap_text("the quick brown fox jumps", 10)', expected: '["the quick","brown fox","jumps"]' },
      { id: 'v2', description: 'short text fits on one line', call: 'wrap_text("short", 20)', expected: '["short"]' },
      { id: 'v3', description: 'single-letter words', call: 'wrap_text("a b c d", 3)', expected: '["a b","c d"]' },
    ],
    hiddenTests: [
      { id: 'h1', description: 'whitespace-only text', call: 'wrap_text("   ", 5)', expected: '[]' },
      { id: 'h2', description: 'long words are cut into pieces', call: 'wrap_text("supercalifragilistic", 6)', expected: '["superc","alifra","gilist","ic"]' },
      { id: 'h3', description: 'last piece can share a line', call: 'wrap_text("abcdefg hi", 5)', expected: '["abcde","fg hi"]' },
      { id: 'h4', description: 'tabs and newlines are separators', call: 'wrap_text("one\\ttwo\\n\\nthree   four", 9)', expected: '["one two","three","four"]' },
      { id: 'h5', description: 'exact fit', call: 'wrap_text("abc def", 7)', expected: '["abc def"]' },
      { id: 'h6', description: 'width of one', call: 'wrap_text("ab c", 1)', expected: '["a","b","c"]' },
      { id: 'h7', description: 'width below one raises ValueError', call: raisesValueError('wrap_text("hello", 0)'), expected: '"ValueError"' },
    ],
    hints: [
      '`text.split()` with no arguments already handles every kind of whitespace and drops empty strings.',
      'Before wrapping, expand each oversized word into width-sized slices.',
      'Keep a `current` line; a word joins it only if `len(current) + 1 + len(word) <= width`, otherwise flush `current` and start a new line.',
    ],
    solution: {
      code: `def wrap_text(text, width):
    if width < 1:
        raise ValueError("width must be at least 1")
    words = []
    for word in text.split():
        while len(word) > width:
            words.append(word[:width])
            word = word[width:]
        words.append(word)

    lines = []
    current = ""
    for word in words:
        if not current:
            current = word
        elif len(current) + 1 + len(word) <= width:
            current += " " + word
        else:
            lines.append(current)
            current = word
    if current:
        lines.append(current)
    return lines
`,
      explanation:
        'The text is tokenised with `split()`, and any token longer than the width is sliced into width-sized pieces. A greedy pass then appends each word to the current line when it fits (counting the joining space) and otherwise starts a new line. The final partially-filled line is flushed at the end.',
      complexity: 'O(n) time and space for n characters',
    },
    commonMistakes: [
      'Forgetting to count the space between words',
      'Dropping the last line after the loop',
      'Splitting on " " only, which leaves empty words and tabs',
      'Looping forever on a word longer than the width',
    ],
    estimatedMinutes: 20,
  },
  {
    id: 'py-dictionaries-order-summary',
    title: 'Customer Order Summary',
    language: 'python',
    topics: ['dictionaries', 'aggregation'],
    difficulty: 'medium',
    statement: `A small online shop exports its order lines as a list of dictionaries:

\`\`\`python
{"customer": "ana", "item": "pen", "qty": 3, "price": 1.5}
\`\`\`

Write \`summarize_orders(orders)\` that returns a dictionary keyed by customer name. Each value is a dictionary with:

- \`"orders"\` — number of order lines for that customer
- \`"units"\` — total quantity
- \`"total"\` — sum of \`qty * price\`, rounded to 2 decimals
- \`"top_item"\` — the item with the largest total quantity for that customer; on a tie, the alphabetically first item

Order lines with \`qty <= 0\` are ignored completely (a customer with only such lines does not appear). Customer names are case-sensitive. Do not modify the input.`,
    objectives: ['Group records by key with dict.setdefault or get', 'Build nested dictionaries', 'Choose a maximum with a tie-breaking key'],
    inputOutput: 'summarize_orders(orders: list[dict]) -> dict[str, dict]',
    constraints: ['0 <= len(orders) <= 10^5', 'price >= 0'],
    examples: [
      {
        input: 'summarize_orders([{"customer": "ana", "item": "pen", "qty": 3, "price": 1.5}, {"customer": "ana", "item": "pad", "qty": 1, "price": 4.0}])',
        output: '{"ana": {"orders": 2, "units": 4, "total": 8.5, "top_item": "pen"}}',
      },
      { input: 'summarize_orders([])', output: '{}' },
    ],
    starterCode: `def summarize_orders(orders):
    # TODO
    pass
`,
    evaluation: { kind: 'function', entryPoint: 'summarize_orders', comparator: 'deepEqual' },
    visibleTests: [
      {
        id: 'v1',
        description: 'one customer, two lines',
        call: 'summarize_orders([{"customer": "ana", "item": "pen", "qty": 3, "price": 1.5}, {"customer": "ana", "item": "pad", "qty": 1, "price": 4.0}])',
        expected: '{"ana":{"orders":2,"units":4,"total":8.5,"top_item":"pen"}}',
      },
      {
        id: 'v2',
        description: 'two customers',
        call: 'summarize_orders([{"customer": "bo", "item": "mug", "qty": 2, "price": 6.0}, {"customer": "cy", "item": "tea", "qty": 1, "price": 3.25}])',
        expected: '{"bo":{"orders":1,"units":2,"total":12,"top_item":"mug"},"cy":{"orders":1,"units":1,"total":3.25,"top_item":"tea"}}',
      },
      { id: 'v3', description: 'no orders', call: 'summarize_orders([])', expected: '{}' },
    ],
    hiddenTests: [
      {
        id: 'h1',
        description: 'top item is aggregated across lines',
        call: 'summarize_orders([{"customer": "ana", "item": "pen", "qty": 2, "price": 1.0}, {"customer": "ana", "item": "pad", "qty": 3, "price": 1.0}, {"customer": "ana", "item": "pen", "qty": 2, "price": 1.0}])',
        expected: '{"ana":{"orders":3,"units":7,"total":7,"top_item":"pen"}}',
      },
      {
        id: 'h2',
        description: 'ties pick the alphabetically first item',
        call: 'summarize_orders([{"customer": "ana", "item": "zip", "qty": 2, "price": 1.0}, {"customer": "ana", "item": "apple", "qty": 2, "price": 1.0}])',
        expected: '{"ana":{"orders":2,"units":4,"total":4,"top_item":"apple"}}',
      },
      {
        id: 'h3',
        description: 'non-positive quantities are ignored',
        call: 'summarize_orders([{"customer": "dee", "item": "x", "qty": 0, "price": 9.0}, {"customer": "eve", "item": "y", "qty": -1, "price": 2.0}, {"customer": "eve", "item": "z", "qty": 1, "price": 2.0}])',
        expected: '{"eve":{"orders":1,"units":1,"total":2,"top_item":"z"}}',
      },
      {
        id: 'h4',
        description: 'totals are rounded to 2 decimals',
        call: 'summarize_orders([{"customer": "fay", "item": "clip", "qty": 3, "price": 0.1}, {"customer": "fay", "item": "pin", "qty": 1, "price": 0.2}])["fay"]["total"]',
        expected: '0.5',
      },
      {
        id: 'h5',
        description: 'input is not modified',
        call: 'orders = [{"customer": "gus", "item": "cup", "qty": 1, "price": 2.0}]\nresult = summarize_orders(orders)\n[orders, result["gus"]["units"]]',
        expected: '[[{"customer":"gus","item":"cup","qty":1,"price":2}],1]',
      },
      {
        id: 'h6',
        description: 'customer names are case-sensitive',
        call: 'sorted(summarize_orders([{"customer": "Ana", "item": "a", "qty": 1, "price": 1.0}, {"customer": "ana", "item": "b", "qty": 1, "price": 1.0}]).keys())',
        expected: '["Ana","ana"]',
      },
    ],
    hints: [
      'Use one dictionary for the per-customer totals and another for per-customer item quantities.',
      '`dict.setdefault(key, default)` returns the existing value or inserts the default — handy for grouping.',
      'For the top item, `min` with a key like `(-quantity, item_name)` handles both "largest" and "alphabetical tie-break".',
      'Round the totals once at the end, not on every line.',
    ],
    solution: {
      code: `def summarize_orders(orders):
    summary = {}
    item_units = {}
    for order in orders:
        qty = order["qty"]
        if qty <= 0:
            continue
        name = order["customer"]
        entry = summary.setdefault(name, {"orders": 0, "units": 0, "total": 0.0})
        entry["orders"] += 1
        entry["units"] += qty
        entry["total"] += qty * order["price"]
        per_item = item_units.setdefault(name, {})
        per_item[order["item"]] = per_item.get(order["item"], 0) + qty

    for name, entry in summary.items():
        entry["total"] = round(entry["total"], 2)
        items = item_units[name]
        entry["top_item"] = min(items, key=lambda item: (-items[item], item))
    return summary
`,
      explanation:
        'A single pass groups order lines by customer with `setdefault`, accumulating counts and the unrounded total, while a second dictionary tracks quantity per item. A final pass rounds each total and picks the top item with `min` over a `(-quantity, name)` key, which prefers the largest quantity and breaks ties alphabetically.',
      complexity: 'O(n) time for n order lines, O(c + i) space for customers and distinct items',
    },
    commonMistakes: [
      'Rounding on every line, which accumulates rounding error',
      'Choosing the top item from the single largest line instead of summed quantities',
      'Creating an entry for a customer whose lines are all ignored',
      'Mutating the input dictionaries while summarising',
    ],
    estimatedMinutes: 20,
  },
  {
    id: 'py-recursion-install-order',
    title: 'Package Install Planner',
    language: 'python',
    topics: ['recursion', 'graphs', 'depth-first-search'],
    difficulty: 'hard',
    statement: `A package manager must install dependencies before the packages that need them. The registry is a dictionary mapping each package name to the list of packages it depends on:

\`\`\`python
{"app": ["web", "db"], "web": ["http"], "db": [], "http": []}
\`\`\`

Write \`install_order(packages, target)\` that returns the list of packages to install for \`target\`:

- Every package reachable from \`target\` appears **exactly once**, and every package appears **after** all of its dependencies. \`target\` is last.
- Visit dependencies **depth-first in the order they are listed**, so the result is deterministic.
- A package that is not a key in \`packages\` has no dependencies.
- Packages not reachable from \`target\` are not included.
- If the dependencies contain a cycle reachable from \`target\`, raise a \`ValueError\`.
- Do not modify \`packages\`.`,
    objectives: [
      'Write a recursive depth-first traversal with post-order output',
      'Distinguish "finished" from "in progress" nodes to detect cycles',
      'Use a nested helper function that shares state with its parent',
    ],
    inputOutput: 'install_order(packages: dict[str, list[str]], target: str) -> list[str]',
    constraints: ['At most 500 packages', 'Dependency chains are at most 200 levels deep'],
    examples: [
      {
        input: 'install_order({"app": ["web", "db"], "web": ["http"], "db": [], "http": []}, "app")',
        output: '["http", "web", "db", "app"]',
      },
      {
        input: 'install_order({"a": ["b", "c"], "b": ["d"], "c": ["d"], "d": []}, "a")',
        output: '["d", "b", "c", "a"]',
        explanation: '"d" is shared by "b" and "c" but is installed once.',
      },
    ],
    starterCode: `def install_order(packages, target):
    # TODO
    pass
`,
    evaluation: { kind: 'function', entryPoint: 'install_order', comparator: 'deepEqual' },
    visibleTests: [
      {
        id: 'v1',
        description: 'dependencies come first',
        call: 'install_order({"app": ["web", "db"], "web": ["http"], "db": [], "http": []}, "app")',
        expected: '["http","web","db","app"]',
      },
      { id: 'v2', description: 'unknown package has no dependencies', call: 'install_order({}, "solo")', expected: '["solo"]' },
      {
        id: 'v3',
        description: 'shared dependency is installed once',
        call: 'install_order({"a": ["b", "c"], "b": ["d"], "c": ["d"], "d": []}, "a")',
        expected: '["d","b","c","a"]',
      },
    ],
    hiddenTests: [
      {
        id: 'h1',
        description: 'a cycle raises ValueError',
        call: raisesValueError('install_order({"a": ["b"], "b": ["c"], "c": ["a"]}, "a")'),
        expected: '"ValueError"',
      },
      { id: 'h2', description: 'self-dependency is a cycle', call: raisesValueError('install_order({"x": ["x"]}, "x")'), expected: '"ValueError"' },
      {
        id: 'h3',
        description: 'only reachable packages are included',
        call: 'install_order({"a": ["b"], "b": [], "z": ["a"]}, "a")',
        expected: '["b","a"]',
      },
      {
        id: 'h4',
        description: 'deep dependency chain',
        call: 'pkgs = {f"p{i}": [f"p{i + 1}"] for i in range(50)}\nresult = install_order(pkgs, "p0")\n[len(result), result[0], result[-1]]',
        expected: '[51,"p50","p0"]',
      },
      {
        id: 'h5',
        description: 'diamond graph keeps listed order',
        call: 'install_order({"site": ["auth", "ui"], "auth": ["crypto", "log"], "ui": ["log", "icons"], "log": [], "crypto": ["log"]}, "site")',
        expected: '["log","crypto","auth","icons","ui","site"]',
      },
      {
        id: 'h6',
        description: 'cycle below the target raises ValueError',
        call: raisesValueError('install_order({"root": ["lib"], "lib": ["util"], "util": ["lib"]}, "root")'),
        expected: '"ValueError"',
      },
      {
        id: 'h7',
        description: 'registry is not modified',
        call: 'pkgs = {"a": ["b"], "b": []}\nresult = install_order(pkgs, "a")\n[pkgs, result]',
        expected: '[{"a":["b"],"b":[]},["b","a"]]',
      },
    ],
    hints: [
      'Write a recursive `visit(name)` that first visits every dependency, then appends `name` to the result.',
      'Keep a set of finished packages so shared dependencies are only added once.',
      'A second set of packages that are "currently being visited" lets you spot a cycle: reaching one of those again means you went in a loop.',
      'Use `packages.get(name, [])` for packages that are not in the registry.',
    ],
    solution: {
      code: `def install_order(packages, target):
    order = []
    done = set()
    visiting = set()

    def visit(name):
        if name in done:
            return
        if name in visiting:
            raise ValueError("dependency cycle involving " + name)
        visiting.add(name)
        for dep in packages.get(name, []):
            visit(dep)
        visiting.remove(name)
        done.add(name)
        order.append(name)

    visit(target)
    return order
`,
      explanation:
        'This is a depth-first, post-order traversal: a package is appended only after all of its dependencies have been appended, which guarantees a valid install order. The `done` set prevents duplicates when several packages share a dependency. The `visiting` set holds the packages on the current recursion path; meeting one of them again means the path loops back on itself, so a `ValueError` is raised.',
      complexity: 'O(V + E) time for V reachable packages and E dependency edges, O(V) space plus recursion depth',
    },
    commonMistakes: [
      'Appending a package before its dependencies (pre-order)',
      'Using a single visited set, so a shared dependency is reported as a cycle or a real cycle is missed',
      'Forgetting to remove a package from the in-progress set after visiting it',
      'Crashing with KeyError on packages missing from the registry',
    ],
    estimatedMinutes: 35,
  },
  {
    id: 'py-comprehensions-honor-roll',
    title: 'Course Honor Roll',
    language: 'python',
    topics: ['comprehensions', 'dictionaries'],
    difficulty: 'easy',
    statement: `A course tracks each student's quiz scores in a dictionary:

\`\`\`python
{"ana": [90, 80], "bo": [50, 60], "cy": [70]}
\`\`\`

Write \`honor_roll(scores, pass_mark)\` that returns a **new dictionary** mapping each qualifying student to their average score rounded to **1 decimal place**.

- A student qualifies when their **unrounded** average is at least \`pass_mark\`.
- Students with no scores are skipped.
- Do not modify \`scores\`.

Try to solve it with dictionary comprehensions.`,
    objectives: ['Build dictionaries with comprehensions', 'Filter inside a comprehension', 'Separate computing from rounding'],
    inputOutput: 'honor_roll(scores: dict[str, list[int]], pass_mark: float) -> dict[str, float]',
    constraints: ['0 <= number of students <= 10^4', 'Scores are between 0 and 100'],
    examples: [
      { input: 'honor_roll({"ana": [90, 80], "bo": [50, 60], "cy": [70]}, 70)', output: '{"ana": 85.0, "cy": 70.0}' },
      {
        input: 'honor_roll({"hal": [69, 70, 70]}, 69.7)',
        output: '{}',
        explanation: 'The average is 69.666…, which is below 69.7 even though it rounds to 69.7.',
      },
    ],
    starterCode: `def honor_roll(scores, pass_mark):
    # TODO
    pass
`,
    evaluation: { kind: 'function', entryPoint: 'honor_roll', comparator: 'deepEqual' },
    visibleTests: [
      { id: 'v1', description: 'filters by average', call: 'honor_roll({"ana": [90, 80], "bo": [50, 60], "cy": [70]}, 70)', expected: '{"ana":85,"cy":70}' },
      { id: 'v2', description: 'no students', call: 'honor_roll({}, 50)', expected: '{}' },
      { id: 'v3', description: 'three scores', call: 'honor_roll({"dee": [88, 91, 79]}, 80)', expected: '{"dee":86}' },
    ],
    hiddenTests: [
      { id: 'h1', description: 'students without scores are skipped', call: 'honor_roll({"eve": [], "fay": [100]}, 0)', expected: '{"fay":100}' },
      { id: 'h2', description: 'averages are rounded to one decimal', call: 'honor_roll({"gus": [70, 71, 71]}, 60)', expected: '{"gus":70.7}' },
      { id: 'h3', description: 'compares the unrounded average', call: 'honor_roll({"hal": [69, 70, 70]}, 69.7)', expected: '{}' },
      { id: 'h4', description: 'pass mark is inclusive', call: 'honor_roll({"ivy": [60, 80]}, 70)', expected: '{"ivy":70}' },
      { id: 'h5', description: 'input is not modified', call: 's = {"jo": [1, 2], "kim": []}\nresult = honor_roll(s, 0)\n[s, result]', expected: '[{"jo":[1,2],"kim":[]},{"jo":1.5}]' },
      { id: 'h6', description: 'nobody passes', call: 'honor_roll({"lu": [10], "mo": [20]}, 50)', expected: '{}' },
    ],
    hints: [
      'A comprehension can iterate over `scores.items()` and skip empty lists with an `if` clause.',
      'Compute averages first (unrounded), then build the result from those.',
      'Apply `round(avg, 1)` only to the value you store, not to the value you compare.',
    ],
    solution: {
      code: `def honor_roll(scores, pass_mark):
    averages = {name: sum(marks) / len(marks) for name, marks in scores.items() if marks}
    return {name: round(avg, 1) for name, avg in averages.items() if avg >= pass_mark}
`,
      explanation:
        'The first comprehension computes the unrounded average for every student who has scores (the `if marks` clause skips empty lists and avoids division by zero). The second comprehension keeps only averages that reach the pass mark and rounds them for output. Both build new dictionaries, so the input is untouched.',
      complexity: 'O(total number of scores) time, O(number of students) space',
    },
    commonMistakes: [
      'Dividing by zero for students with no scores',
      'Rounding before comparing with the pass mark',
      'Using > instead of >= for the pass mark',
    ],
    estimatedMinutes: 10,
  },
  {
    id: 'py-classes-inventory',
    title: 'Warehouse Stock Tracker',
    language: 'python',
    topics: ['classes', 'dunder-methods'],
    difficulty: 'medium',
    statement: `Implement a class \`Inventory\` that tracks stock levels for a small warehouse. Each SKU (a string) has a non-negative count.

- \`add(sku, qty)\` — add stock and return the new count. Raise \`ValueError\` if \`qty\` is not a positive number.
- \`remove(sku, qty)\` — remove stock and return the new count. Raise \`ValueError\` if \`qty\` is not positive **or** if there is not enough stock; in that case nothing changes. A SKU whose count reaches \`0\` is no longer tracked.
- \`count(sku)\` — the current count, \`0\` for unknown SKUs.
- \`low_stock(threshold)\` — an alphabetically sorted list of tracked SKUs whose count is **below** \`threshold\`.
- \`len(inventory)\` — the number of SKUs currently in stock.
- \`sku in inventory\` — \`True\` if the SKU has stock.

Each \`Inventory\` instance has its own stock.`,
    objectives: [
      'Store per-instance state in __init__',
      'Validate input and raise exceptions without partial updates',
      'Implement __len__ and __contains__ to integrate with Python syntax',
    ],
    inputOutput: `class Inventory:
    def add(self, sku: str, qty: int) -> int
    def remove(self, sku: str, qty: int) -> int
    def count(self, sku: str) -> int
    def low_stock(self, threshold: int) -> list[str]
    def __len__(self) -> int
    def __contains__(self, sku: str) -> bool`,
    constraints: ['Quantities are integers', 'At most 10^4 SKUs'],
    examples: [
      { input: 'inv = Inventory(); inv.add("bolt", 10); inv.add("bolt", 5)', output: '15' },
      {
        input: 'inv = Inventory(); inv.add("pin", 2); inv.remove("pin", 2); len(inv)',
        output: '0',
        explanation: 'A SKU at zero stock is no longer tracked.',
      },
    ],
    starterCode: `class Inventory:
    def __init__(self):
        # TODO
        pass

    def add(self, sku, qty):
        # TODO
        pass

    def remove(self, sku, qty):
        # TODO
        pass

    def count(self, sku):
        # TODO
        pass

    def low_stock(self, threshold):
        # TODO
        pass

    def __len__(self):
        # TODO
        pass

    def __contains__(self, sku):
        # TODO
        pass
`,
    evaluation: { kind: 'function', entryPoint: 'Inventory', comparator: 'deepEqual' },
    visibleTests: [
      { id: 'v1', description: 'add returns the new count', call: 'inv = Inventory()\ninv.add("bolt", 10)\ninv.add("bolt", 5)', expected: '15' },
      { id: 'v2', description: 'remove returns the new count', call: 'inv = Inventory()\ninv.add("nut", 4)\n[inv.remove("nut", 3), inv.count("nut")]', expected: '[1,1]' },
      { id: 'v3', description: 'unknown SKU counts as zero', call: 'Inventory().count("ghost")', expected: '0' },
    ],
    hiddenTests: [
      {
        id: 'h1',
        description: 'removing too much raises and changes nothing',
        call: 'inv = Inventory()\ninv.add("gear", 2)\ndef attempt():\n    try:\n        inv.remove("gear", 5)\n        return "no error"\n    except ValueError:\n        return "ValueError"\n[attempt(), inv.count("gear")]',
        expected: '["ValueError",2]',
      },
      {
        id: 'h2',
        description: 'non-positive quantities raise ValueError',
        call: 'inv = Inventory()\ndef attempt(qty):\n    try:\n        inv.add("x", qty)\n        return "no error"\n    except ValueError:\n        return "ValueError"\n[attempt(0), attempt(-3), len(inv)]',
        expected: '["ValueError","ValueError",0]',
      },
      {
        id: 'h3',
        description: 'low_stock is sorted and uses a strict threshold',
        call: 'inv = Inventory()\ninv.add("washer", 3)\ninv.add("anchor", 1)\ninv.add("rivet", 50)\ninv.add("clamp", 5)\ninv.low_stock(5)',
        expected: '["anchor","washer"]',
      },
      {
        id: 'h4',
        description: 'SKUs at zero stop being tracked',
        call: 'inv = Inventory()\ninv.add("pin", 2)\ninv.remove("pin", 2)\n[len(inv), "pin" in inv, inv.low_stock(10)]',
        expected: '[0,false,[]]',
      },
      {
        id: 'h5',
        description: 'instances do not share stock',
        call: 'a = Inventory()\nb = Inventory()\na.add("cog", 1)\n[a.count("cog"), b.count("cog")]',
        expected: '[1,0]',
      },
      {
        id: 'h6',
        description: 'len and in reflect stocked SKUs',
        call: 'inv = Inventory()\ninv.add("a", 1)\ninv.add("b", 2)\n["a" in inv, "z" in inv, len(inv)]',
        expected: '[true,false,2]',
      },
      {
        id: 'h7',
        description: 'removing an unknown SKU raises ValueError',
        call: raisesValueError('inv.remove("ghost", 1)', 'inv = Inventory()'),
        expected: '"ValueError"',
      },
    ],
    hints: [
      'Create the dictionary in `__init__` with `self._stock = {}` — a class-level dictionary would be shared by every instance.',
      'In `remove`, validate everything before changing the dictionary, then delete the key when it reaches zero.',
      '`__len__` and `__contains__` can simply delegate to the dictionary.',
    ],
    solution: {
      code: `class Inventory:
    def __init__(self):
        self._stock = {}

    def add(self, sku, qty):
        if qty <= 0:
            raise ValueError("quantity must be positive")
        self._stock[sku] = self._stock.get(sku, 0) + qty
        return self._stock[sku]

    def remove(self, sku, qty):
        if qty <= 0:
            raise ValueError("quantity must be positive")
        current = self._stock.get(sku, 0)
        if qty > current:
            raise ValueError("not enough stock for " + sku)
        remaining = current - qty
        if remaining == 0:
            del self._stock[sku]
        else:
            self._stock[sku] = remaining
        return remaining

    def count(self, sku):
        return self._stock.get(sku, 0)

    def low_stock(self, threshold):
        return sorted(sku for sku, qty in self._stock.items() if qty < threshold)

    def __len__(self):
        return len(self._stock)

    def __contains__(self, sku):
        return sku in self._stock
`,
      explanation:
        'Stock lives in a per-instance dictionary created in `__init__`. Both mutating methods validate their arguments before touching the dictionary, so a failed call leaves the inventory unchanged. Removing the key when a count reaches zero keeps the invariant "tracked means in stock", which makes `__len__`, `__contains__` and `low_stock` simple dictionary operations.',
      complexity: 'O(1) for add, remove, count, len and in; O(k log k) for low_stock with k SKUs',
    },
    commonMistakes: [
      'Defining the stock dictionary at class level so all instances share it',
      'Subtracting first and validating afterwards, leaving negative stock',
      'Keeping SKUs with zero stock, which inflates len()',
      'Returning low_stock in insertion order instead of sorted',
    ],
    estimatedMinutes: 20,
  },
]);
