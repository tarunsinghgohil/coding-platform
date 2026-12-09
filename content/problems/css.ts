import { defineProblems } from './define';

const TOOLBAR_FIXTURE = `<nav class="toolbar">
  <a class="brand" href="#top">Pixel Pantry</a>
  <ul class="menu">
    <li><a href="#recipes">Recipes</a></li>
    <li><a href="#pantry">Pantry</a></li>
    <li><a href="#planner">Planner</a></li>
  </ul>
</nav>`;

const TASKS_FIXTURE = `<ul class="tasks">
  <li class="task">Water the plants</li>
  <li class="task done">Reply to Maya</li>
  <li class="task">Book dentist</li>
  <li class="task urgent">Renew passport</li>
  <li class="task done">Buy coffee beans</li>
</ul>
<p class="note">See the <a href="https://example.com/guide">full guide</a> or open <a href="/settings">settings</a>.</p>`;

const GALLERY_FIXTURE = `<section class="gallery">
  <div class="tile feature">Sunrise</div>
  <div class="tile">Harbor</div>
  <div class="tile">Dunes</div>
  <div class="tile">Pines</div>
  <div class="tile">Glacier</div>
  <div class="tile">Canyon</div>
  <div class="tile">Meadow</div>
</section>`;

const THEME_FIXTURE = `<div class="app">
  <button class="btn" type="button">Save</button>
  <button class="btn btn-secondary" type="button">Cancel</button>
  <div class="card">
    <h2 class="card-title">Storage</h2>
    <p class="card-body">You have used 3 of 5 GB.</p>
  </div>
  <section class="theme-dark">
    <div class="card">
      <h2 class="card-title">Backups</h2>
      <p class="card-body">The last backup finished an hour ago.</p>
    </div>
  </section>
</div>`;

const LAYERS_FIXTURE = `<header class="site-header">Atlas Docs</header>
<div class="profile">
  <div class="avatar">SR</div>
  <span class="badge">3</span>
</div>
<main class="page" style="height: 1600px">
  <p>A long documentation page that scrolls underneath the header.</p>
</main>
<div class="modal-backdrop">
  <div class="modal" role="dialog" aria-labelledby="modal-title">
    <h2 id="modal-title" class="modal-title">Delete this page?</h2>
    <button class="modal-close" type="button">Close</button>
  </div>
</div>`;

export default defineProblems([
  {
    id: 'css-flexbox-pantry-toolbar',
    title: 'Pixel Pantry Toolbar',
    language: 'css',
    topics: ['flexbox', 'layout'],
    difficulty: 'easy',
    statement: `The Pixel Pantry navigation bar currently renders as a stacked bulleted list. Use **flexbox** to turn it into a single-row toolbar. You may only write CSS; the markup is fixed:

\`\`\`html
${TOOLBAR_FIXTURE}
\`\`\`

Requirements:

- \`.toolbar\` is a flex container with \`justify-content: space-between\` and \`align-items: center\`, so the brand sits on the left and the menu on the right.
- \`.toolbar\` has \`padding: 12px 24px\`.
- \`.menu\` is also a flex container that lays its items out in a row with a \`16px\` gap.
- Remove the default list styling from \`.menu\`: no bullets, \`margin: 0\` and \`padding: 0\`.`,
    objectives: [
      'Create a flex container and distribute space with justify-content',
      'Align items on the cross axis',
      'Space flex items with gap instead of margins',
    ],
    inputOutput: 'Write CSS only. It is applied to the fixed markup shown in the statement.',
    constraints: ['Do not change the HTML', 'Use flexbox (not floats or absolute positioning)', 'Use gap for spacing between menu items'],
    examples: [
      {
        input: '.toolbar with display: flex and justify-content: space-between',
        output: '"Pixel Pantry" is flush left and the menu is flush right, 24px from each edge.',
      },
      {
        input: '.menu with display: flex and gap: 16px',
        output: 'Recipes, Pantry and Planner appear side by side with 16px between them.',
        explanation: 'gap only adds space between items, never before the first or after the last.',
      },
    ],
    starterCode: `.toolbar {
}

.menu {
}

.menu a {
}
`,
    evaluation: { kind: 'dom', fixtureHtml: TOOLBAR_FIXTURE },
    visibleTests: [
      {
        id: 'v1',
        description: 'toolbar is a flex container',
        call: `style('.toolbar', 'display')`,
        expected: '"flex"',
      },
      {
        id: 'v2',
        description: 'toolbar pushes brand and menu apart',
        call: `style('.toolbar', 'justify-content')`,
        expected: '"space-between"',
      },
      {
        id: 'v3',
        description: 'menu is a flex row with a 16px gap',
        call: `[style('.menu', 'display'), style('.menu', 'column-gap')]`,
        expected: '["flex","16px"]',
      },
    ],
    hiddenTests: [
      {
        id: 'h1',
        description: 'menu items sit on one row, left to right',
        call: `const r = $$('.menu li').map((li) => li.getBoundingClientRect()); return r.length === 3 && Math.round(r[0].top) === Math.round(r[2].top) && r[0].left < r[1].left && r[1].left < r[2].left;`,
        expected: 'true',
      },
      {
        id: 'h2',
        description: 'brand and menu are 24px from the toolbar edges',
        call: `const t = $('.toolbar').getBoundingClientRect(); const b = $('.brand').getBoundingClientRect(); const m = $('.menu').getBoundingClientRect(); return [Math.round(b.left - t.left), Math.round(t.right - m.right)];`,
        expected: '[24,24]',
      },
      {
        id: 'h3',
        description: 'list styling is removed',
        call: `[style('.menu', 'list-style-type'), style('.menu', 'padding-left'), style('.menu', 'margin-top')]`,
        expected: '["none","0px","0px"]',
      },
      {
        id: 'h4',
        description: 'items are centred on the cross axis',
        call: `[style('.toolbar', 'align-items'), style('.toolbar', 'padding-top')]`,
        expected: '["center","12px"]',
      },
      {
        id: 'h5',
        description: 'rendered space between menu items is 16px',
        call: `const r = $$('.menu li').map((li) => li.getBoundingClientRect()); return [Math.round(r[1].left - r[0].right), Math.round(r[2].left - r[1].right)];`,
        expected: '[16,16]',
      },
    ],
    hints: [
      '`display: flex` on a parent puts its children in a row by default.',
      '`justify-content` distributes free space along the main axis; `align-items` aligns on the cross axis.',
      'A `<ul>` has default margins, left padding and bullets — reset all three.',
    ],
    solution: {
      code: `.toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 24px;
}

.menu {
  display: flex;
  gap: 16px;
  list-style: none;
  margin: 0;
  padding: 0;
}

.menu a {
  text-decoration: none;
}
`,
      explanation:
        'Making `.toolbar` a flex container places the brand and the menu side by side; `justify-content: space-between` pushes them to opposite ends and `align-items: center` centres them vertically. The padding insets both from the edges. `.menu` is a nested flex container whose `gap` adds 16px between the list items only. Resetting `list-style`, `margin` and `padding` removes the browser defaults for lists.',
      complexity: 'O(1) — a handful of declarations',
    },
    commonMistakes: [
      'Putting display: flex on the <li> elements instead of their parent',
      'Using margin-right on every item, which also adds space after the last one',
      'Forgetting the default padding-left on <ul>, which shifts the menu',
      'Confusing justify-content (main axis) with align-items (cross axis)',
    ],
    estimatedMinutes: 10,
  },
  {
    id: 'css-selectors-task-list',
    title: 'Task List Selector Workout',
    language: 'css',
    topics: ['selectors', 'specificity', 'pseudo-classes'],
    difficulty: 'easy',
    statement: `Style a to-do list using only selectors — you cannot add classes or change the markup:

\`\`\`html
${TASKS_FIXTURE}
\`\`\`

Requirements:

- Every \`.task\` has text colour \`#333333\`.
- Completed tasks (\`.task.done\`) have colour \`#999999\` and a line through the text (\`text-decoration: line-through\`).
- Urgent tasks (\`.task.urgent\`) have colour \`#c62828\` and \`font-weight: 700\`.
- Even-numbered items in \`.tasks\` (the 2nd and 4th) get \`background-color: #f5f5f5\`. Odd-numbered items keep **no** background.
- Links whose \`href\` **starts with** \`https://\` have colour \`#1565c0\`. Any other link keeps the browser default colour.`,
    objectives: [
      'Combine class selectors to target elements with several classes',
      'Use structural pseudo-classes such as :nth-child',
      'Use attribute selectors with prefix matching',
      'Reason about specificity when rules overlap',
    ],
    inputOutput: 'Write CSS only. It is applied to the fixed markup shown in the statement.',
    constraints: ['Do not change the HTML or add classes', 'Do not use !important', 'Do not use inline styles'],
    examples: [
      {
        input: '.task.done { … }',
        output: 'Matches "Reply to Maya" and "Buy coffee beans" but not plain tasks.',
        explanation: 'Two class selectors written together require both classes on the same element.',
      },
      {
        input: 'a[href^="https://"] { … }',
        output: 'Matches the "full guide" link but not the relative "/settings" link.',
      },
    ],
    starterCode: `.task {
}

.task.done {
}

/* Add the remaining selectors: urgent tasks, even rows, secure links. */
`,
    evaluation: { kind: 'dom', fixtureHtml: TASKS_FIXTURE },
    visibleTests: [
      {
        id: 'v1',
        description: 'plain tasks are #333333',
        call: `style('.task:nth-child(3)', 'color')`,
        expected: '"rgb(51, 51, 51)"',
      },
      {
        id: 'v2',
        description: 'done tasks are grey and struck through',
        call: `[style('.task.done', 'text-decoration-line'), style('.task.done', 'color')]`,
        expected: '["line-through","rgb(153, 153, 153)"]',
      },
      {
        id: 'v3',
        description: 'urgent task is bold and red',
        call: `[style('.task.urgent', 'font-weight'), style('.task.urgent', 'color')]`,
        expected: '["700","rgb(198, 40, 40)"]',
      },
    ],
    hiddenTests: [
      {
        id: 'h1',
        description: 'only even items get a background',
        call: `$$('.tasks li').map((li) => getComputedStyle(li).backgroundColor)`,
        expected: '["rgba(0, 0, 0, 0)","rgb(245, 245, 245)","rgba(0, 0, 0, 0)","rgb(245, 245, 245)","rgba(0, 0, 0, 0)"]',
      },
      {
        id: 'h2',
        description: 'the second done task is styled too',
        call: `const li = $$('.task.done')[1]; const cs = getComputedStyle(li); return [cs.color, cs.textDecorationLine];`,
        expected: '["rgb(153, 153, 153)","line-through"]',
      },
      {
        id: 'h3',
        description: 'only https links are recoloured',
        call: `[style('a[href^="https://"]', 'color'), style('a[href="/settings"]', 'color')]`,
        expected: '["rgb(21, 101, 192)","rgb(0, 0, 238)"]',
      },
      {
        id: 'h4',
        description: 'tasks that are not done are not struck through',
        call: `[style('.task.urgent', 'text-decoration-line'), style('.task:first-child', 'text-decoration-line')]`,
        expected: '["none","none"]',
      },
    ],
    hints: [
      'Chain classes with no space (`.task.done`) to require both on the same element.',
      '`:nth-child(even)` matches the 2nd, 4th, 6th… child of its parent.',
      'Attribute selectors support prefix matching with `^=`.',
      '`.task.done` is more specific than `.task`, so it wins regardless of order.',
    ],
    solution: {
      code: `.task {
  color: #333333;
}

.task.done {
  color: #999999;
  text-decoration: line-through;
}

.task.urgent {
  color: #c62828;
  font-weight: 700;
}

.tasks li:nth-child(even) {
  background-color: #f5f5f5;
}

a[href^="https://"] {
  color: #1565c0;
}
`,
      explanation:
        'A plain `.task` rule sets the base colour. `.task.done` and `.task.urgent` each contain two classes, so their specificity (0,2,0) beats `.task` (0,1,0) and their colours win. `:nth-child(even)` selects the 2nd and 4th list items without extra classes, and `a[href^="https://"]` matches only links whose `href` attribute begins with that prefix, leaving the relative link untouched.',
      complexity: 'O(1) — five rules',
    },
    commonMistakes: [
      'Writing .task .done (with a space), which looks for a descendant',
      'Using :nth-child(odd) or counting from zero',
      'Styling every link with a plain a selector',
      'Reaching for !important instead of a more specific selector',
    ],
    estimatedMinutes: 10,
  },
  {
    id: 'css-grid-photo-gallery',
    title: 'Featured Photo Gallery Grid',
    language: 'css',
    topics: ['grid', 'layout'],
    difficulty: 'medium',
    statement: `Lay out a landscape photo gallery with **CSS Grid**. The markup is fixed:

\`\`\`html
${GALLERY_FIXTURE}
\`\`\`

Requirements:

- \`.gallery\` is a grid with **four equal-width columns** that fill the available width.
- Every row is exactly \`120px\` tall. Use implicit rows (\`grid-auto-rows\`) so the gallery works with any number of tiles.
- There is a \`12px\` gap between rows and between columns.
- The \`.feature\` tile spans **2 columns and 2 rows**, starting in the top-left cell. The remaining tiles flow automatically into the free cells.
- Do not add margins or borders to the gallery or tiles (backgrounds and padding are fine).

The page is rendered in a 1024px-wide viewport with the default 8px body margin, so the gallery is 1008px wide.`,
    objectives: [
      'Define equal tracks with repeat() and the fr unit',
      'Size implicit rows with grid-auto-rows',
      'Make items span multiple tracks',
      'Predict auto-placement around a spanning item',
    ],
    inputOutput: 'Write CSS only. It is applied to the fixed markup shown in the statement.',
    constraints: ['Do not change the HTML', 'Do not place each tile manually; only .feature needs explicit spans', 'No margins or borders on .gallery or .tile'],
    examples: [
      {
        input: 'grid-template-columns: repeat(4, 1fr) with a 12px gap in a 1008px container',
        output: 'Each column is (1008 - 3 × 12) / 4 = 243px wide.',
      },
      {
        input: '.feature spanning 2 columns and 2 rows',
        output: 'The feature tile is 243 × 2 + 12 = 498px wide and 120 × 2 + 12 = 252px tall.',
        explanation: 'A spanning item also covers the gap between the tracks it spans.',
      },
    ],
    starterCode: `.gallery {
}

.tile {
}

.feature {
}
`,
    evaluation: { kind: 'dom', fixtureHtml: GALLERY_FIXTURE },
    visibleTests: [
      {
        id: 'v1',
        description: 'gallery is a grid container',
        call: `style('.gallery', 'display')`,
        expected: '"grid"',
      },
      {
        id: 'v2',
        description: 'gallery has four column tracks',
        call: `style('.gallery', 'grid-template-columns').split(' ').length`,
        expected: '4',
      },
      {
        id: 'v3',
        description: 'feature tile spans two columns and two rows',
        call: `const r = rect('.feature'); return r ? [r.width, r.height] : null;`,
        expected: '[498,252]',
      },
    ],
    hiddenTests: [
      {
        id: 'h1',
        description: '12px row and column gaps',
        call: `[style('.gallery', 'row-gap'), style('.gallery', 'column-gap')]`,
        expected: '["12px","12px"]',
      },
      {
        id: 'h2',
        description: 'every ordinary tile is 243 × 120',
        call: `return $$('.tile:not(.feature)').map((t) => { const r = t.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; })`,
        expected: '[[243,120],[243,120],[243,120],[243,120],[243,120],[243,120]]',
      },
      {
        id: 'h3',
        description: 'second tile flows into column 3 of row 1',
        call: `const g = rect('.gallery'); const t = rect('.tile:nth-child(2)'); return [t.x - g.x, t.y - g.y];`,
        expected: '[510,0]',
      },
      {
        id: 'h4',
        description: 'last two tiles wrap below the feature tile',
        call: `const g = rect('.gallery'); return [6, 7].map((n) => { const t = rect('.tile:nth-child(' + n + ')'); return [t.x - g.x, t.y - g.y]; });`,
        expected: '[[0,264],[255,264]]',
      },
      {
        id: 'h5',
        description: 'gallery is exactly three rows tall',
        call: `rect('.gallery').height`,
        expected: '384',
      },
    ],
    hints: [
      '`repeat(4, 1fr)` creates four columns that share the free space equally.',
      '`grid-auto-rows` sizes every row the browser creates automatically.',
      'Use `grid-column: span 2` and `grid-row: span 2` on the feature tile.',
    ],
    solution: {
      code: `.gallery {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  grid-auto-rows: 120px;
  gap: 12px;
}

.tile {
  background: #dfe7ef;
  padding: 8px;
  border-radius: 6px;
}

.feature {
  grid-column: span 2;
  grid-row: span 2;
  background: #b9cfe4;
}
`,
      explanation:
        'Four `1fr` columns split the 1008px width minus three 12px gaps, giving 243px tracks. `grid-auto-rows: 120px` sizes every implicit row. The feature tile is first in source order, so auto-placement puts it in the top-left corner and `span 2` in both directions makes it cover a 2×2 area (498×252 including the gaps). The next four tiles fill columns 3–4 of rows 1 and 2, and the last two start row 3.',
      complexity: 'O(1) — four rules',
    },
    commonMistakes: [
      'Using grid-template-columns: 1fr 1fr with a 4-column assumption elsewhere',
      'Writing grid-column: 2 (which means "start at line 2") instead of span 2',
      'Hard-coding pixel column widths that ignore the gaps',
      'Using grid-template-rows for a fixed number of rows, so extra tiles get auto-sized rows',
    ],
    estimatedMinutes: 15,
  },
  {
    id: 'css-custom-properties-theme-tokens',
    title: 'Theme Tokens with Custom Properties',
    language: 'css',
    topics: ['custom-properties', 'theming', 'cascade'],
    difficulty: 'medium',
    statement: `Build a tiny design-token system with CSS custom properties. The markup is fixed:

\`\`\`html
${THEME_FIXTURE}
\`\`\`

Requirements:

- On \`:root\`, define these tokens: \`--color-primary: #2e7d32\`, \`--color-surface: #ffffff\`, \`--color-text: #1b1b1b\`, \`--radius: 8px\` and \`--space: 16px\`.
- \`.btn\` uses \`var(--color-primary)\` for its background, \`var(--color-surface)\` for its text colour and \`var(--radius)\` for its border radius.
- \`.btn-secondary\` must **not** set \`background-color\` itself. Instead it overrides \`--color-primary\` locally with \`#546e7a\`.
- \`.card\` uses \`var(--color-surface)\` for its background, \`var(--color-text)\` for its text colour, \`var(--space)\` for its padding and \`var(--radius)\` for its border radius.
- \`.card-title\` has \`margin: 0 0 calc(var(--space) / 2)\`.
- Inside \`.theme-dark\`, override only the tokens: \`--color-surface: #121212\` and \`--color-text: #eeeeee\`. Do not write a separate \`.theme-dark .card\` rule — the card must pick up the new values through inheritance.

Every colour, radius and spacing value above must come from a token, so changing a token on \`:root\` updates the whole page.`,
    objectives: [
      'Declare custom properties on :root and consume them with var()',
      'Override tokens locally on a component or section',
      'Combine custom properties with calc()',
      'Understand that custom properties inherit',
    ],
    inputOutput: 'Write CSS only. It is applied to the fixed markup shown in the statement.',
    constraints: [
      'Do not change the HTML',
      'Use the exact token names and values given',
      'No hard-coded colours, radii or spacing inside .btn, .card or .card-title',
    ],
    examples: [
      {
        input: '.btn-secondary { --color-primary: #546e7a; }',
        output: 'The Cancel button turns blue-grey while Save stays green.',
        explanation: 'The .btn rule reads var(--color-primary) on each element, and Cancel now has its own value.',
      },
      {
        input: '.theme-dark { --color-surface: #121212; --color-text: #eeeeee; }',
        output: 'The Backups card renders light text on a near-black surface.',
      },
    ],
    starterCode: `:root {
}

.btn {
}

.btn-secondary {
}

.card {
}

.card-title {
}

.theme-dark {
}
`,
    evaluation: { kind: 'dom', fixtureHtml: THEME_FIXTURE },
    visibleTests: [
      {
        id: 'v1',
        description: 'primary token is defined on :root',
        call: `getComputedStyle(document.documentElement).getPropertyValue('--color-primary').trim().toLowerCase()`,
        expected: '"#2e7d32"',
      },
      {
        id: 'v2',
        description: 'primary button uses the tokens',
        call: `[style('.btn', 'background-color'), style('.btn', 'color')]`,
        expected: '["rgb(46, 125, 50)","rgb(255, 255, 255)"]',
      },
      {
        id: 'v3',
        description: 'light card uses surface, text and space tokens',
        call: `[style('.app > .card', 'background-color'), style('.app > .card', 'color'), style('.app > .card', 'padding-top')]`,
        expected: '["rgb(255, 255, 255)","rgb(27, 27, 27)","16px"]',
      },
    ],
    hiddenTests: [
      {
        id: 'h1',
        description: 'dark section card inherits the overridden tokens',
        call: `[style('.theme-dark .card', 'background-color'), style('.theme-dark .card', 'color')]`,
        expected: '["rgb(18, 18, 18)","rgb(238, 238, 238)"]',
      },
      {
        id: 'h2',
        description: 'secondary button overrides the token locally',
        call: `[style('.btn-secondary', 'background-color'), getComputedStyle($('.btn-secondary')).getPropertyValue('--color-primary').trim().toLowerCase()]`,
        expected: '["rgb(84, 110, 122)","#546e7a"]',
      },
      {
        id: 'h3',
        description: 'radius token is applied to buttons and cards',
        call: `[style('.btn', 'border-top-left-radius'), style('.app > .card', 'border-bottom-right-radius')]`,
        expected: '["8px","8px"]',
      },
      {
        id: 'h4',
        description: 'card title margin is half the space token',
        call: `[style('.card-title', 'margin-top'), style('.card-title', 'margin-bottom')]`,
        expected: '["0px","8px"]',
      },
      {
        id: 'h5',
        description: 'changing tokens on :root restyles the page',
        call: `const root = document.documentElement; root.style.setProperty('--color-primary', '#000000'); root.style.setProperty('--space', '20px'); try { return [style('.btn', 'background-color'), style('.app > .card', 'padding-top'), style('.btn-secondary', 'background-color')]; } finally { root.style.removeProperty('--color-primary'); root.style.removeProperty('--space'); }`,
        expected: '["rgb(0, 0, 0)","20px","rgb(84, 110, 122)"]',
      },
    ],
    hints: [
      'Custom properties are declared like any property: `--name: value;` and read with `var(--name)`.',
      'A custom property set on an element applies to that element and everything inside it.',
      '`calc()` can do arithmetic on a `var()`: `calc(var(--space) / 2)`.',
    ],
    solution: {
      code: `:root {
  --color-primary: #2e7d32;
  --color-surface: #ffffff;
  --color-text: #1b1b1b;
  --radius: 8px;
  --space: 16px;
}

.btn {
  background-color: var(--color-primary);
  color: var(--color-surface);
  border: none;
  border-radius: var(--radius);
  padding: calc(var(--space) / 2) var(--space);
}

.btn-secondary {
  --color-primary: #546e7a;
}

.card {
  background-color: var(--color-surface);
  color: var(--color-text);
  padding: var(--space);
  border-radius: var(--radius);
  margin-top: var(--space);
}

.card-title {
  margin: 0 0 calc(var(--space) / 2);
}

.theme-dark {
  --color-surface: #121212;
  --color-text: #eeeeee;
}
`,
      explanation:
        'Tokens live on `:root`, so every element inherits them. Components only reference tokens, never raw values. `var()` is resolved on each element, so `.btn-secondary` changes its own background simply by redefining `--color-primary`, and the `.theme-dark` section redefines the surface and text tokens for every card inside it without any extra card rule. Because nothing is hard-coded, changing a token on `:root` re-themes the page instantly.',
      complexity: 'O(1) — six rules',
    },
    commonMistakes: [
      'Forgetting the leading double dash in the property name',
      'Setting background-color on .btn-secondary instead of overriding the token',
      'Writing a .theme-dark .card rule with hard-coded colours',
      'Using var(space) or var(-space) instead of var(--space)',
    ],
    estimatedMinutes: 15,
  },
  {
    id: 'css-positioning-layered-docs',
    title: 'Sticky Header, Badge and Modal Layers',
    language: 'css',
    topics: ['positioning', 'z-index', 'stacking-context'],
    difficulty: 'hard',
    statement: `A documentation page needs three positioned layers. The markup is fixed (note the long \`.page\` element, which makes the document scroll):

\`\`\`html
${LAYERS_FIXTURE}
\`\`\`

Requirements:

- **Sticky header:** \`.site-header\` is \`56px\` tall, has a white background, sticks to the top of the viewport while scrolling (\`top: 0\`) and has \`z-index: 10\`.
- **Notification badge:** \`.profile\` is a \`48px × 48px\` positioning context. \`.badge\` is \`20px × 20px\` and overlaps the profile's top-right corner: its top edge is \`6px\` above the profile and its right edge \`6px\` past it.
- **Backdrop:** \`.modal-backdrop\` covers the whole viewport, stays in place while scrolling, uses \`background-color: rgba(0, 0, 0, 0.5)\` and must appear **above** the sticky header.
- **Modal:** \`.modal\` is exactly \`400px × 240px\` (outer size) and centred horizontally and vertically in the viewport. Any centring technique is fine. Do not give it a border.
- **Close button:** \`.modal-close\` sits \`8px\` from the top and \`8px\` from the right of the modal.

The viewport is 1024 × 768 and the body keeps its default 8px margin.`,
    objectives: [
      'Choose between relative, absolute, fixed and sticky positioning',
      'Use a positioned ancestor as a containing block',
      'Centre an element of known size inside the viewport',
      'Control paint order with z-index and stacking contexts',
    ],
    inputOutput: 'Write CSS only. It is applied to the fixed markup shown in the statement.',
    constraints: [
      'Do not change the HTML',
      'Do not use JavaScript-dependent techniques',
      'No border on .modal (use box-shadow if you want an outline)',
      'If you add padding to .badge or .modal, keep their outer size with box-sizing: border-box',
    ],
    examples: [
      {
        input: '.badge { position: absolute; top: -6px; right: -6px; } inside a position: relative .profile',
        output: 'The badge straddles the avatar corner instead of jumping to the page corner.',
        explanation: 'Absolute elements are placed relative to their nearest positioned ancestor.',
      },
      {
        input: 'Header with z-index: 10, backdrop with no z-index',
        output: 'The header paints over the dimmed backdrop.',
        explanation: 'Give the backdrop a higher z-index so it covers everything beneath it.',
      },
    ],
    starterCode: `.site-header {
}

.profile {
}

.badge {
}

.modal-backdrop {
}

.modal {
}

.modal-close {
}
`,
    evaluation: { kind: 'dom', fixtureHtml: LAYERS_FIXTURE },
    visibleTests: [
      {
        id: 'v1',
        description: 'header is sticky at the top with z-index 10',
        call: `[style('.site-header', 'position'), style('.site-header', 'top'), style('.site-header', 'z-index'), style('.site-header', 'height')]`,
        expected: '["sticky","0px","10","56px"]',
      },
      {
        id: 'v2',
        description: 'badge overlaps the top-right corner of the profile',
        call: `const p = $('.profile').getBoundingClientRect(); const b = $('.badge').getBoundingClientRect(); return [Math.round(b.right - p.right), Math.round(b.top - p.top), Math.round(b.width), Math.round(b.height)];`,
        expected: '[6,-6,20,20]',
      },
      {
        id: 'v3',
        description: 'backdrop is fixed and covers the viewport',
        call: `const b = $('.modal-backdrop').getBoundingClientRect(); return [style('.modal-backdrop', 'position'), Math.round(b.left), Math.round(b.top), Math.round(b.bottom) === window.innerHeight, window.innerWidth - b.right < 20, style('.modal-backdrop', 'background-color')];`,
        expected: '["fixed",0,0,true,true,"rgba(0, 0, 0, 0.5)"]',
      },
    ],
    hiddenTests: [
      {
        id: 'h1',
        description: 'modal is 400 × 240 and centred in the viewport',
        call: `const m = $('.modal').getBoundingClientRect(); const v = $('.modal-backdrop').getBoundingClientRect(); return [Math.round(m.width), Math.round(m.height), Math.abs((m.left + m.right) / 2 - (v.left + v.right) / 2) < 1, Math.abs((m.top + m.bottom) / 2 - (v.top + v.bottom) / 2) < 1];`,
        expected: '[400,240,true,true]',
      },
      {
        id: 'h2',
        description: 'close button is 8px from the modal top-right corner',
        call: `const m = $('.modal').getBoundingClientRect(); const c = $('.modal-close').getBoundingClientRect(); return [style('.modal-close', 'position'), Math.round(m.right - c.right), Math.round(c.top - m.top)];`,
        expected: '["absolute",8,8]',
      },
      {
        id: 'h3',
        description: 'backdrop paints above the sticky header',
        call: `const el = document.elementFromPoint(20, 20); return el ? el.className : null;`,
        expected: '"modal-backdrop"',
      },
      {
        id: 'h4',
        description: 'header stays pinned to the top after scrolling',
        call: `window.scrollTo(0, 300); try { return Math.round($('.site-header').getBoundingClientRect().top); } finally { window.scrollTo(0, 0); }`,
        expected: '0',
      },
      {
        id: 'h5',
        description: 'modal paints above the backdrop',
        call: `const m = $('.modal').getBoundingClientRect(); const el = document.elementFromPoint((m.left + m.right) / 2, m.bottom - 10); return el ? el.className : null;`,
        expected: '"modal"',
      },
    ],
    hints: [
      '`position: sticky` needs an offset such as `top: 0` before it does anything.',
      'An absolutely positioned child is placed against its nearest ancestor that is not `position: static`.',
      '`position: fixed; inset: 0;` stretches an element over the viewport.',
      'To centre a fixed-size box: `top: 50%; left: 50%; transform: translate(-50%, -50%)`, or make the backdrop a flex container that centres its child.',
      'z-index only compares positioned elements; the backdrop needs a value larger than the header\'s.',
    ],
    solution: {
      code: `.site-header {
  position: sticky;
  top: 0;
  z-index: 10;
  height: 56px;
  display: flex;
  align-items: center;
  padding: 0 16px;
  background: #ffffff;
  box-shadow: 0 1px 0 rgba(0, 0, 0, 0.1);
}

.profile {
  position: relative;
  width: 48px;
  height: 48px;
  margin-top: 8px;
}

.avatar {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  background: #cfd8dc;
  display: grid;
  place-items: center;
}

.badge {
  position: absolute;
  top: -6px;
  right: -6px;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: #d32f2f;
  color: #ffffff;
  font-size: 12px;
  line-height: 20px;
  text-align: center;
}

.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 100;
  background-color: rgba(0, 0, 0, 0.5);
}

.modal {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  box-sizing: border-box;
  width: 400px;
  height: 240px;
  padding: 24px;
  background: #ffffff;
  border-radius: 8px;
}

.modal-title {
  margin: 0;
}

.modal-close {
  position: absolute;
  top: 8px;
  right: 8px;
}
`,
      explanation:
        'The header uses `position: sticky; top: 0`, so it scrolls normally until it reaches the top edge and then stays there; `z-index: 10` lifts it over page content. `.profile` gets `position: relative` purely to become the containing block for the absolutely positioned badge, whose negative offsets push it 6px past the corner. The backdrop is `position: fixed` with `inset: 0`, so it covers the viewport regardless of scrolling, and `z-index: 100` puts it above the header. The modal is absolutely positioned at 50%/50% of the backdrop and pulled back by half its own size with `transform`; `box-sizing: border-box` keeps its outer size at 400×240 despite the padding. The close button is absolutely positioned against the modal, which is itself positioned.',
      complexity: 'O(1) — a handful of rules',
    },
    commonMistakes: [
      'Using position: sticky without top, so the header never sticks',
      'Forgetting position: relative on .profile, so the badge is placed against the page',
      'Leaving the backdrop without z-index, so the sticky header paints over it',
      'Centring with top/left 50% but no transform, which offsets the modal by half its size',
      'Adding padding to a fixed-size box without box-sizing: border-box',
    ],
    estimatedMinutes: 25,
  },
]);
