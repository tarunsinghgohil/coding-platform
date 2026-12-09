import { defineProblems } from './define';

export default defineProblems([
  {
    id: 'html-semantics-trail-blog',
    title: 'Trail Notes Blog Landmarks',
    language: 'html',
    topics: ['semantics', 'landmarks'],
    difficulty: 'easy',
    statement: `A small hiking blog was built entirely out of \`<div>\` elements. Screen readers cannot find the page header, the navigation or the main content, and search engines see one undifferentiated blob.

Rewrite the page body using semantic elements:

- A \`<header>\` containing an \`<h1>\` with the text \`Trail Notes\`.
- Inside that header, a \`<nav>\` containing a \`<ul>\` with three list items. Each list item holds one link (\`<a>\` with an \`href\`): **Home**, **Routes** and **Gear**.
- A single \`<main>\` element containing one \`<article>\`.
- The article starts with an \`<h2>\` reading \`Packing for a Two-Day Hike\` followed by at least two \`<p>\` paragraphs.
- A \`<footer>\` placed **after** \`<main>\` (not inside it) with a short copyright line such as \`© 2026 Trail Notes\`.

Use exactly one \`<header>\` and one \`<footer>\` on the page.`,
    objectives: [
      'Choose landmark elements (header, nav, main, footer) instead of generic divs',
      'Structure standalone content with article and a heading hierarchy',
      'Group navigation links in a list',
    ],
    inputOutput: 'Write the markup that goes inside <body>. Tests inspect the resulting DOM.',
    constraints: [
      'Exactly one <header>, one <main> and one <footer>',
      'The <nav> must be inside the <header>',
      'The <footer> must not be inside <main>',
    ],
    examples: [
      {
        input: '<div class="header"><div class="title">Trail Notes</div>…</div>',
        output: '<header><h1>Trail Notes</h1><nav>…</nav></header>',
        explanation: 'The page header becomes a banner landmark and the site name becomes the top-level heading.',
      },
      {
        input: '<div class="links"><a href="/">Home</a> | <a href="/routes">Routes</a> …</div>',
        output: '<nav><ul><li><a href="/">Home</a></li>…</ul></nav>',
        explanation: 'Assistive technology announces a navigation landmark with a list of three items.',
      },
    ],
    starterCode: `<!-- Replace this div soup with semantic elements. -->
<div class="header">
  <div class="title">Trail Notes</div>
  <div class="links">
    <a href="/">Home</a> | <a href="/routes">Routes</a> | <a href="/gear">Gear</a>
  </div>
</div>
<div class="content">
  <div class="post">
    <div class="post-title">Packing for a Two-Day Hike</div>
    <div>Start with the big three: shelter, sleep system and pack.</div>
    <div>Then add water treatment, layers and a simple stove.</div>
  </div>
</div>
<div class="bottom">© 2026 Trail Notes</div>
`,
    evaluation: { kind: 'dom' },
    visibleTests: [
      {
        id: 'v1',
        description: 'one header containing the h1 site title',
        call: `const h1 = $('header h1'); return [$$('header').length, h1 ? h1.textContent.trim() : null];`,
        expected: '[1,"Trail Notes"]',
      },
      {
        id: 'v2',
        description: 'nav inside the header holds three links',
        call: `$$('header nav a[href]').length`,
        expected: '3',
      },
      {
        id: 'v3',
        description: 'one main element containing one article',
        call: `[$$('main').length, $$('main article').length]`,
        expected: '[1,1]',
      },
    ],
    hiddenTests: [
      {
        id: 'h1',
        description: 'article has an h2 title and at least two paragraphs',
        call: `const h2 = $('main article h2'); return [h2 ? h2.textContent.trim() : null, $$('main article p').length >= 2];`,
        expected: '["Packing for a Two-Day Hike",true]',
      },
      {
        id: 'h2',
        description: 'nav links are list items',
        call: `$$('nav ul > li > a').map((a) => a.textContent.trim())`,
        expected: '["Home","Routes","Gear"]',
      },
      {
        id: 'h3',
        description: 'exactly one footer, outside main and after it',
        call: `const f = $$('footer'); const m = $('main'); if (f.length !== 1 || !m) return false; return !f[0].closest('main') && (m.compareDocumentPosition(f[0]) & Node.DOCUMENT_POSITION_FOLLOWING) > 0;`,
        expected: 'true',
      },
      {
        id: 'h4',
        description: 'landmark roles are exposed to assistive technology',
        call: `const count = (role) => { try { return screen.getAllByRole(role).length; } catch { return 0; } }; return ['banner', 'navigation', 'main', 'contentinfo'].map(count);`,
        expected: '[1,1,1,1]',
      },
    ],
    hints: [
      'Each `<div>` in the starter maps to one semantic element: header, nav, main, article, footer.',
      'The site title is the most important heading on the page, so it should be an `<h1>`; the post title one level below.',
      'Navigation menus are lists of links: `<nav><ul><li><a …>`.',
    ],
    solution: {
      code: `<header>
  <h1>Trail Notes</h1>
  <nav>
    <ul>
      <li><a href="/">Home</a></li>
      <li><a href="/routes">Routes</a></li>
      <li><a href="/gear">Gear</a></li>
    </ul>
  </nav>
</header>
<main>
  <article>
    <h2>Packing for a Two-Day Hike</h2>
    <p>Start with the big three: shelter, sleep system and pack.</p>
    <p>Then add water treatment, layers and a simple stove.</p>
  </article>
</main>
<footer>
  <p>© 2026 Trail Notes</p>
</footer>
`,
      explanation:
        'Landmark elements describe the role of each region: `<header>` becomes the banner, `<nav>` the navigation landmark, `<main>` the primary content and the top-level `<footer>` the content-info landmark. The post is self-contained, so it lives in an `<article>` with its own `<h2>`. Wrapping the links in a list lets screen readers announce "list, 3 items".',
      complexity: 'O(n) markup; no runtime cost',
    },
    commonMistakes: [
      'Putting the footer inside <main>, which removes its contentinfo role',
      'Using <section> or <div> for navigation instead of <nav>',
      'Skipping heading levels or using bold text instead of headings',
      'Adding a second <header> inside the article, creating two banner-like regions',
    ],
    estimatedMinutes: 10,
  },
  {
    id: 'html-forms-picnic-rsvp',
    title: 'Riverside Picnic RSVP Form',
    language: 'html',
    topics: ['forms', 'labels', 'validation'],
    difficulty: 'easy',
    statement: `The RSVP widget for a community picnic is a stack of unlabeled inputs and a fake button made from a \`<div>\`. It cannot be submitted and placeholders vanish as soon as people type.

Build a real form:

- A \`<form>\` with \`action="/rsvp"\` and \`method="post"\`.
- A required text input named \`fullName\` with a visible \`<label>\` reading \`Full name\`.
- A required email input (\`type="email"\`) named \`email\` labelled \`Email\`.
- A number input named \`guests\` labelled \`Number of guests\`, accepting values from \`1\` to \`4\`.
- A submit button with the text \`Send RSVP\`.

Every label must be programmatically associated with its input (for example \`<label for="…">\` + a matching \`id\`). The form must contain exactly these three \`<input>\` elements.`,
    objectives: [
      'Wrap controls in a form with action and method',
      'Associate labels with inputs',
      'Use input types and built-in validation attributes',
    ],
    inputOutput: 'Write the markup that goes inside <body>. Tests inspect the resulting DOM.',
    constraints: [
      'Exactly three <input> elements, all inside the form',
      'Labels must use the exact texts given',
      'Use a <button>, not a clickable <div>',
    ],
    examples: [
      {
        input: '<input placeholder="Email">',
        output: '<label for="email">Email</label> <input type="email" id="email" name="email" required>',
        explanation: 'The label stays visible, is read by screen readers and the browser validates the address.',
      },
      {
        input: '<div class="button">Send RSVP</div>',
        output: '<button type="submit">Send RSVP</button>',
        explanation: 'A real button is focusable, works with Enter/Space and submits the form.',
      },
    ],
    starterCode: `<!-- Turn this into a real, accessible form. -->
<div class="rsvp">
  <h2>RSVP for the Riverside Picnic</h2>
  <input placeholder="Full name">
  <input placeholder="Email">
  <input placeholder="Number of guests">
  <div class="button">Send RSVP</div>
</div>
`,
    evaluation: { kind: 'dom' },
    visibleTests: [
      {
        id: 'v1',
        description: 'form posts to /rsvp',
        call: `const f = $('form'); return f ? [f.getAttribute('action'), f.method] : null;`,
        expected: '["/rsvp","post"]',
      },
      {
        id: 'v2',
        description: 'Email label points to a required email input',
        call: `try { const el = screen.getByLabelText('Email'); return [el.tagName, el.type, el.required]; } catch { return null; }`,
        expected: '["INPUT","email",true]',
      },
      {
        id: 'v3',
        description: 'submit button named "Send RSVP"',
        call: `try { return screen.getByRole('button', { name: 'Send RSVP' }).type; } catch { return null; }`,
        expected: '"submit"',
      },
    ],
    hiddenTests: [
      {
        id: 'h1',
        description: 'Full name is a required text input named fullName',
        call: `try { const el = screen.getByLabelText('Full name'); return [el.name, el.type, el.required]; } catch { return null; }`,
        expected: '["fullName","text",true]',
      },
      {
        id: 'h2',
        description: 'guests is a number input limited to 1–4',
        call: `const el = $('input[name="guests"]'); return el ? [el.type, el.min, el.max] : null;`,
        expected: '["number","1","4"]',
      },
      {
        id: 'h3',
        description: 'guests input is labelled',
        call: `try { return screen.getByLabelText('Number of guests').name; } catch { return null; }`,
        expected: '"guests"',
      },
      {
        id: 'h4',
        description: 'exactly three inputs, all owned by the form',
        call: `const f = $('form'); const inputs = $$('input'); return [inputs.length, !!f && inputs.every((i) => i.form === f)];`,
        expected: '[3,true]',
      },
      {
        id: 'h5',
        description: 'email input is named email',
        call: `const el = $('input[type="email"]'); return el ? el.name : null;`,
        expected: '"email"',
      },
    ],
    hints: [
      'Start with `<form action="/rsvp" method="post">` and move the inputs inside it.',
      'Give each input an `id` and point a `<label for="…">` at it.',
      'Input types such as `email` and `number`, plus `required`, `min` and `max`, give you validation for free.',
    ],
    solution: {
      code: `<form action="/rsvp" method="post">
  <h2>RSVP for the Riverside Picnic</h2>
  <p>
    <label for="full-name">Full name</label>
    <input type="text" id="full-name" name="fullName" autocomplete="name" required>
  </p>
  <p>
    <label for="email">Email</label>
    <input type="email" id="email" name="email" autocomplete="email" required>
  </p>
  <p>
    <label for="guests">Number of guests</label>
    <input type="number" id="guests" name="guests" min="1" max="4" value="1">
  </p>
  <button type="submit">Send RSVP</button>
</form>
`,
      explanation:
        'A `<form>` with `action` and `method` tells the browser where to send the data. Each `<label for>` matches an input `id`, so clicking the label focuses the field and screen readers announce the label. `type="email"`, `type="number"`, `required`, `min` and `max` enable native validation, and the `name` attributes become the keys of the submitted data. A `<button type="submit">` replaces the fake div button.',
      complexity: 'O(n) markup; no runtime cost',
    },
    commonMistakes: [
      'Relying on placeholder text instead of a visible label',
      'Mismatching the label for attribute and the input id',
      'Forgetting name attributes, so the fields are not submitted',
      'Using type="text" for email and numbers and losing native validation',
    ],
    estimatedMinutes: 10,
  },
  {
    id: 'html-semantics-recipe-card',
    title: 'Lemon Herb Recipe Card',
    language: 'html',
    topics: ['semantics', 'lists', 'media'],
    difficulty: 'medium',
    statement: `Mark up a recipe card so that each piece of information uses the element that best describes it.

Requirements:

- Wrap the whole card in an \`<article>\` whose title is an \`<h2>\` reading \`Lemon Herb Couscous\`.
- Show the photo \`couscous.jpg\` inside a \`<figure>\` with a \`<figcaption>\`. The \`<img>\` needs a meaningful, non-empty \`alt\`.
- Write the prep time as \`<time datetime="PT15M">15 minutes</time>\` so machines can read the duration.
- Add three \`<h3>\` sub-headings in this order: \`Ingredients\`, \`Method\`, \`Nutrition per serving\`.
- Under **Ingredients**, an unordered list with exactly 4 items: couscous, lemon, parsley, olive oil.
- Under **Method**, an ordered list with exactly 3 steps.
- Under **Nutrition per serving**, a description list (\`<dl>\`) with 3 term/value pairs. The terms are \`Calories\`, \`Protein\` and \`Fibre\` (in that order).`,
    objectives: [
      'Choose between ul, ol and dl based on meaning',
      'Use figure/figcaption and descriptive alt text',
      'Make dates and durations machine-readable with <time>',
    ],
    inputOutput: 'Write the markup that goes inside <body>. Tests inspect the resulting DOM.',
    constraints: [
      'Everything lives inside a single <article>',
      'Use exactly one <ul>, one <ol> and one <dl> inside the article',
      'Heading texts must match exactly',
    ],
    examples: [
      {
        input: '<div>Prep: 15 minutes</div>',
        output: '<p>Prep time: <time datetime="PT15M">15 minutes</time></p>',
        explanation: 'PT15M is the ISO 8601 duration for fifteen minutes.',
      },
      {
        input: 'Calories: 320<br>Protein: 9 g',
        output: '<dl><dt>Calories</dt><dd>320</dd><dt>Protein</dt><dd>9 g</dd>…</dl>',
        explanation: 'Name/value pairs belong in a description list.',
      },
    ],
    starterCode: `<!-- Rebuild this card with meaningful elements. -->
<div class="card">
  <div class="card-title">Lemon Herb Couscous</div>
  <img src="couscous.jpg">
  <div class="caption">Fluffy couscous with lemon zest and parsley.</div>
  <div>Prep: 15 minutes</div>
  <b>Ingredients</b><br>
  - 200 g couscous<br>- 1 lemon<br>- a handful of parsley<br>- 2 tbsp olive oil<br>
  <b>Method</b><br>
  1. Pour boiling water over the couscous.<br>2. Cover for 5 minutes.<br>3. Fluff and stir in the rest.<br>
  <b>Nutrition per serving</b><br>
  Calories: 320<br>Protein: 9 g<br>Fibre: 4 g
</div>
`,
    evaluation: { kind: 'dom' },
    visibleTests: [
      {
        id: 'v1',
        description: 'photo is in a figure with a caption',
        call: `const fig = $('article figure'); return fig ? [!!fig.querySelector('img'), !!fig.querySelector('figcaption')] : null;`,
        expected: '[true,true]',
      },
      {
        id: 'v2',
        description: 'prep time is machine-readable',
        call: `const t = $('article time'); return t ? t.getAttribute('datetime') : null;`,
        expected: '"PT15M"',
      },
      {
        id: 'v3',
        description: '4 ingredients in a ul and 3 steps in an ol',
        call: `[$$('article ul > li').length, $$('article ol > li').length]`,
        expected: '[4,3]',
      },
    ],
    hiddenTests: [
      {
        id: 'h1',
        description: 'image has non-empty alt text',
        call: `const img = $('figure img'); return !!img && (img.getAttribute('alt') || '').trim().length > 0;`,
        expected: 'true',
      },
      {
        id: 'h2',
        description: 'nutrition is a description list with three pairs',
        call: `const dl = $('article dl'); return dl ? [dl.querySelectorAll('dt').length, dl.querySelectorAll('dd').length, dl.querySelector('dt') ? dl.querySelector('dt').textContent.trim() : null] : null;`,
        expected: '[3,3,"Calories"]',
      },
      {
        id: 'h3',
        description: 'recipe title is an h2 heading',
        call: `try { return screen.getByRole('heading', { name: 'Lemon Herb Couscous' }).tagName; } catch { return null; }`,
        expected: '"H2"',
      },
      {
        id: 'h4',
        description: 'sub-headings are h3 in the required order',
        call: `$$('article h3').map((h) => h.textContent.trim())`,
        expected: '["Ingredients","Method","Nutrition per serving"]',
      },
      {
        id: 'h5',
        description: 'description terms in order',
        call: `$$('article dl dt').map((d) => d.textContent.trim())`,
        expected: '["Calories","Protein","Fibre"]',
      },
    ],
    hints: [
      'Ask "does order matter?" — steps do (`<ol>`), ingredients do not (`<ul>`).',
      'A caption that belongs to an image goes in `<figcaption>` inside the same `<figure>`.',
      'A `<dl>` alternates `<dt>` (the term) and `<dd>` (its value).',
    ],
    solution: {
      code: `<article>
  <h2>Lemon Herb Couscous</h2>
  <figure>
    <img src="couscous.jpg" alt="A bowl of couscous flecked with parsley and lemon zest" width="320" height="200">
    <figcaption>Fluffy couscous with lemon zest and parsley.</figcaption>
  </figure>
  <p>Prep time: <time datetime="PT15M">15 minutes</time></p>

  <h3>Ingredients</h3>
  <ul>
    <li>200 g couscous</li>
    <li>1 lemon</li>
    <li>A handful of parsley</li>
    <li>2 tbsp olive oil</li>
  </ul>

  <h3>Method</h3>
  <ol>
    <li>Pour boiling water over the couscous.</li>
    <li>Cover and leave for 5 minutes.</li>
    <li>Fluff with a fork and stir in the lemon, parsley and oil.</li>
  </ol>

  <h3>Nutrition per serving</h3>
  <dl>
    <dt>Calories</dt>
    <dd>320</dd>
    <dt>Protein</dt>
    <dd>9 g</dd>
    <dt>Fibre</dt>
    <dd>4 g</dd>
  </dl>
</article>
`,
      explanation:
        'The card is self-contained content, so it is an `<article>` with an `<h2>` title and `<h3>` sections. The photo and its caption are tied together by `<figure>`/`<figcaption>`, and the `alt` text describes the dish for people who cannot see it. `<time datetime="PT15M">` keeps a human-friendly label while exposing an ISO 8601 duration. Ingredients are unordered, steps are ordered and nutrition facts are name/value pairs, so they use `<ul>`, `<ol>` and `<dl>` respectively.',
      complexity: 'O(n) markup; no runtime cost',
    },
    commonMistakes: [
      'Using <ul> for steps where the order matters',
      'Leaving the image without alt text or using alt="image"',
      'Writing datetime="15 minutes" instead of an ISO 8601 duration',
      'Nesting <dd> inside <dt> or forgetting the <dd> values',
    ],
    estimatedMinutes: 15,
  },
  {
    id: 'html-tables-rainfall-report',
    title: 'Quarterly Rainfall Report Table',
    language: 'html',
    topics: ['tables', 'semantics', 'accessibility'],
    difficulty: 'medium',
    statement: `Publish the rainfall data below as an accessible data table with grouped column headers.

\`\`\`
City        Q1   Q2   Q3   Q4
Harbourton  210  150   90  180
Millbrook   120   90   60  120
Ridgeview   300  210  150  270
\`\`\`

Requirements:

- A \`<table>\` with the \`<caption>\` \`Rainfall by quarter (mm)\`.
- A \`<thead>\` with **two** rows.
- Header row 1: \`City\` (spanning both header rows with \`rowspan="2"\`), then \`First half\` and \`Second half\`, each spanning two columns.
- Header row 2: \`Q1\`, \`Q2\`, \`Q3\`, \`Q4\`.
- Every header cell in the \`<thead>\` is a \`<th>\`. Use \`scope="colgroup"\` on the two group headers and \`scope="col"\` on the others.
- A \`<tbody>\` with one row per city, in the order above. Each row starts with \`<th scope="row">\` holding the city name, followed by four \`<td>\` cells containing only the number.
- A \`<tfoot>\` with one row: \`<th scope="row">Average</th>\` followed by the average of each quarter (whole numbers).`,
    objectives: [
      'Split a table into caption, thead, tbody and tfoot',
      'Use rowspan and colspan for multi-level headers',
      'Associate header cells with data using scope',
    ],
    inputOutput: 'Write the markup that goes inside <body>. Tests inspect the resulting DOM.',
    constraints: [
      'Use a single <table>',
      'Numbers in <td> cells contain digits only (no units)',
      'Do not use <td> for header cells',
    ],
    examples: [
      {
        input: 'A header that covers the Q1 and Q2 columns',
        output: '<th scope="colgroup" colspan="2">First half</th>',
        explanation: 'colspan widens the cell; scope="colgroup" tells assistive technology which columns it labels.',
      },
      {
        input: 'Quarter 3 values 90, 60 and 150',
        output: '<td>100</td> in the Average row',
        explanation: '(90 + 60 + 150) / 3 = 100.',
      },
    ],
    starterCode: `<!-- This "table" is built from divs. Replace it with a real data table. -->
<div class="title">Rainfall by quarter (mm)</div>
<div class="row"><span>City</span><span>Q1</span><span>Q2</span><span>Q3</span><span>Q4</span></div>
<div class="row"><span>Harbourton</span><span>210</span><span>150</span><span>90</span><span>180</span></div>
<div class="row"><span>Millbrook</span><span>120</span><span>90</span><span>60</span><span>120</span></div>
<div class="row"><span>Ridgeview</span><span>300</span><span>210</span><span>150</span><span>270</span></div>
`,
    evaluation: { kind: 'dom' },
    visibleTests: [
      {
        id: 'v1',
        description: 'table has the required caption',
        call: `const c = $('table caption'); return c ? c.textContent.trim() : null;`,
        expected: '"Rainfall by quarter (mm)"',
      },
      {
        id: 'v2',
        description: 'two header rows, three body rows, one footer row',
        call: `[$$('table thead tr').length, $$('table tbody tr').length, $$('table tfoot tr').length]`,
        expected: '[2,3,1]',
      },
      {
        id: 'v3',
        description: 'header cells use the correct scopes',
        call: `$$('thead th').map((th) => th.getAttribute('scope'))`,
        expected: '["col","colgroup","colgroup","col","col","col","col"]',
      },
    ],
    hiddenTests: [
      {
        id: 'h1',
        description: 'each body row starts with a row header',
        call: `return $$('tbody tr').map((r) => { const c = r.firstElementChild; return c ? c.tagName + ':' + c.getAttribute('scope') + ':' + c.textContent.trim() : null; })`,
        expected: '["TH:row:Harbourton","TH:row:Millbrook","TH:row:Ridgeview"]',
      },
      {
        id: 'h2',
        description: 'first header row uses rowspan/colspan',
        call: `const r = $$('thead tr')[0]; return r ? Array.from(r.children).map((c) => [c.rowSpan, c.colSpan]) : null;`,
        expected: '[[2,1],[1,2],[1,2]]',
      },
      {
        id: 'h3',
        description: 'body and footer rows each have five cells',
        call: `$$('tbody tr, tfoot tr').map((r) => r.children.length)`,
        expected: '[5,5,5,5]',
      },
      {
        id: 'h4',
        description: 'footer holds the correct averages',
        call: `const th = $('tfoot th'); return [th ? th.textContent.trim() : null, ...$$('tfoot td').map((td) => td.textContent.trim())];`,
        expected: '["Average","210","150","100","190"]',
      },
      {
        id: 'h5',
        description: 'body data cells contain digits only',
        call: `const tds = $$('tbody td'); return [tds.length, tds.every((td) => /^\\d+$/.test(td.textContent.trim()))];`,
        expected: '[12,true]',
      },
    ],
    hints: [
      'Start with `<table>`, put `<caption>` first, then `<thead>`, `<tbody>` and `<tfoot>`.',
      'In the first header row, "City" takes two rows, so the second header row only needs Q1–Q4.',
      'Average each column: add the three city values and divide by 3.',
    ],
    solution: {
      code: `<table>
  <caption>Rainfall by quarter (mm)</caption>
  <thead>
    <tr>
      <th scope="col" rowspan="2">City</th>
      <th scope="colgroup" colspan="2">First half</th>
      <th scope="colgroup" colspan="2">Second half</th>
    </tr>
    <tr>
      <th scope="col">Q1</th>
      <th scope="col">Q2</th>
      <th scope="col">Q3</th>
      <th scope="col">Q4</th>
    </tr>
  </thead>
  <tbody>
    <tr><th scope="row">Harbourton</th><td>210</td><td>150</td><td>90</td><td>180</td></tr>
    <tr><th scope="row">Millbrook</th><td>120</td><td>90</td><td>60</td><td>120</td></tr>
    <tr><th scope="row">Ridgeview</th><td>300</td><td>210</td><td>150</td><td>270</td></tr>
  </tbody>
  <tfoot>
    <tr><th scope="row">Average</th><td>210</td><td>150</td><td>100</td><td>190</td></tr>
  </tfoot>
</table>
`,
      explanation:
        'The `<caption>` names the table for everyone, including screen reader users who jump between tables. The two-row `<thead>` uses `rowspan="2"` so "City" sits beside both header rows, and `colspan="2"` with `scope="colgroup"` lets "First half" and "Second half" label their pairs of quarters. Row headers (`<th scope="row">`) give every number a city context, and the summary row lives in `<tfoot>`. Averages: Q1 630/3 = 210, Q2 450/3 = 150, Q3 300/3 = 100, Q4 570/3 = 190.',
      complexity: 'O(rows × columns) markup',
    },
    commonMistakes: [
      'Forgetting rowspan on "City", which shifts the second header row',
      'Using <td> with bold text for headers',
      'Putting the Average row in <tbody>',
      'Adding units such as "mm" to every cell instead of the caption',
    ],
    estimatedMinutes: 15,
  },
  {
    id: 'html-a11y-account-panel',
    title: 'Repair the Account Settings Panel',
    language: 'html',
    topics: ['accessibility', 'aria', 'forms'],
    difficulty: 'hard',
    statement: `An account settings panel works with a mouse but is nearly unusable with a keyboard or screen reader. Rebuild it so every control is reachable and correctly announced. Scripts do not run in this exercise — focus on the markup.

Requirements:

- The **first link** on the page is a skip link \`<a href="#content">Skip to content</a>\`, and the panel lives inside \`<main id="content">\`.
- The panel title \`Account settings\` is an \`<h1>\`.
- The icon-only close control is a \`<button type="button">\` whose accessible name is \`Close panel\` (keep the visible \`×\` but hide it from assistive technology).
- The avatar \`<img src="avatar.png">\` has \`alt="Profile photo of Sam Rivera"\`. The purely decorative \`<img src="divider.png">\` has an **empty** \`alt\`.
- The three notification radios are grouped in a \`<fieldset>\` whose \`<legend>\` is \`Notification frequency\`. They share \`name="frequency"\`, have values \`daily\`, \`weekly\`, \`never\`, and are labelled \`Daily\`, \`Weekly\`, \`Never\`.
- The password field (\`type="password"\`) is labelled \`New password\` and uses \`aria-describedby\` to reference the hint element whose text is exactly \`Use at least 12 characters.\`
- The \`Advanced options\` toggle is a \`<button type="button">\` with \`aria-expanded="false"\` and \`aria-controls\` pointing at the advanced section, which starts \`hidden\`.
- Add exactly one live region with \`role="status"\` for save messages (it may be empty).
- No element may rely on an \`onclick\` attribute; the save control is a real submit button.`,
    objectives: [
      'Give icon-only controls an accessible name',
      'Distinguish informative and decorative images',
      'Group related controls with fieldset/legend',
      'Wire up aria-describedby, aria-expanded and aria-controls',
      'Provide a skip link and a status live region',
    ],
    inputOutput: 'Write the markup that goes inside <body>. Tests inspect the resulting DOM and accessible names.',
    constraints: [
      'Use native elements before ARIA roles',
      'The only element with role="status" is the save message region',
      'No onclick attributes anywhere',
    ],
    examples: [
      {
        input: '<div class="close" onclick="closePanel()">×</div>',
        output: '<button type="button" aria-label="Close panel"><span aria-hidden="true">×</span></button>',
        explanation: 'Screen readers announce "Close panel, button" instead of "times".',
      },
      {
        input: '<img src="divider.png">',
        output: '<img src="divider.png" alt="">',
        explanation: 'An empty alt tells assistive technology to skip a decorative image; a missing alt makes some readers announce the file name.',
      },
      {
        input: '<input type="password" placeholder="New password"> <div class="hint">Use at least 12 characters.</div>',
        output: '<label for="new-password">New password</label> <input … id="new-password" aria-describedby="password-hint"> <p id="password-hint">…</p>',
        explanation: 'The hint is read after the label when the field receives focus.',
      },
    ],
    starterCode: `<!-- Make this panel keyboard and screen reader friendly. -->
<div class="panel">
  <div class="title">Account settings</div>
  <div class="close" onclick="closePanel()">×</div>
  <img src="avatar.png">
  <img src="divider.png">

  <div class="label">Notification frequency</div>
  <input type="radio" name="frequency" value="daily"> Daily
  <input type="radio" name="frequency" value="weekly"> Weekly
  <input type="radio" name="frequency" value="never"> Never

  <input type="password" placeholder="New password">
  <div class="hint">Use at least 12 characters.</div>

  <div class="toggle" onclick="toggleAdvanced()">Advanced options</div>
  <div class="advanced" style="display: none">
    <input type="checkbox"> Try beta features
  </div>

  <div class="save" onclick="save()">Save changes</div>
</div>
`,
    evaluation: { kind: 'dom' },
    visibleTests: [
      {
        id: 'v1',
        description: 'close control is a button named "Close panel"',
        call: `try { return screen.getByRole('button', { name: 'Close panel' }).tagName; } catch { return null; }`,
        expected: '"BUTTON"',
      },
      {
        id: 'v2',
        description: 'radios grouped in a fieldset with a legend',
        call: `const fs = $('fieldset'); if (!fs) return null; const lg = fs.querySelector('legend'); return [lg ? lg.textContent.trim() : null, fs.querySelectorAll('input[type="radio"][name="frequency"]').length];`,
        expected: '["Notification frequency",3]',
      },
      {
        id: 'v3',
        description: 'informative image has alt text, decorative image has empty alt',
        call: `const a = $('img[src="avatar.png"]'); const d = $('img[src="divider.png"]'); return [a ? a.getAttribute('alt') : null, d ? d.getAttribute('alt') : null];`,
        expected: '["Profile photo of Sam Rivera",""]',
      },
    ],
    hiddenTests: [
      {
        id: 'h1',
        description: 'password field is labelled and described by the hint',
        call: `try { const el = screen.getByLabelText('New password'); const ids = (el.getAttribute('aria-describedby') || '').split(/\\s+/).filter(Boolean); return [el.type, ids.map((id) => { const n = document.getElementById(id); return n ? n.textContent.trim() : null; })]; } catch { return null; }`,
        expected: '["password",["Use at least 12 characters."]]',
      },
      {
        id: 'h2',
        description: 'advanced toggle exposes collapsed state and controls a hidden section',
        call: `try { const b = screen.getByRole('button', { name: 'Advanced options' }); const id = b.getAttribute('aria-controls'); const panel = id ? document.getElementById(id) : null; return [b.type, b.getAttribute('aria-expanded'), !!panel && panel.hidden]; } catch { return null; }`,
        expected: '["button","false",true]',
      },
      {
        id: 'h3',
        description: 'first link is a skip link to main',
        call: `const a = $('a'); if (!a) return null; const href = a.getAttribute('href') || ''; const target = href.startsWith('#') ? document.getElementById(href.slice(1)) : null; return [a.textContent.trim(), target ? target.tagName : null];`,
        expected: '["Skip to content","MAIN"]',
      },
      {
        id: 'h4',
        description: 'radios are labelled with the right values',
        call: `return ['Daily', 'Weekly', 'Never'].map((n) => { try { return screen.getByRole('radio', { name: n }).value; } catch { return null; } })`,
        expected: '["daily","weekly","never"]',
      },
      {
        id: 'h5',
        description: 'one status region, no onclick handlers, a real submit button',
        call: `const submit = $$('button').filter((b) => b.type === 'submit'); return [$$('[role="status"]').length, $$('[onclick]').length, submit.length >= 1];`,
        expected: '[1,0,true]',
      },
      {
        id: 'h6',
        description: 'panel title is an h1',
        call: `try { return screen.getByRole('heading', { name: 'Account settings' }).tagName; } catch { return null; }`,
        expected: '"H1"',
      },
    ],
    hints: [
      'Every clickable `<div>` in the starter should become a `<button>` — pick `type="button"` or `type="submit"` deliberately.',
      'Buttons that only show an icon need `aria-label`; hide the icon itself with `aria-hidden="true"`.',
      'Radios that answer one question belong in a `<fieldset>` with a `<legend>`; each radio still needs its own `<label>`.',
      '`aria-describedby` and `aria-controls` take element ids, not text.',
    ],
    solution: {
      code: `<a class="skip-link" href="#content">Skip to content</a>
<main id="content">
  <section class="panel" aria-labelledby="panel-title">
    <h1 id="panel-title">Account settings</h1>
    <button type="button" class="close" aria-label="Close panel"><span aria-hidden="true">×</span></button>
    <img src="avatar.png" alt="Profile photo of Sam Rivera" width="64" height="64">
    <img src="divider.png" alt="">

    <form action="/settings" method="post">
      <fieldset>
        <legend>Notification frequency</legend>
        <input type="radio" id="freq-daily" name="frequency" value="daily">
        <label for="freq-daily">Daily</label>
        <input type="radio" id="freq-weekly" name="frequency" value="weekly">
        <label for="freq-weekly">Weekly</label>
        <input type="radio" id="freq-never" name="frequency" value="never">
        <label for="freq-never">Never</label>
      </fieldset>

      <label for="new-password">New password</label>
      <input type="password" id="new-password" name="password" autocomplete="new-password" aria-describedby="password-hint">
      <p id="password-hint">Use at least 12 characters.</p>

      <button type="button" aria-expanded="false" aria-controls="advanced">Advanced options</button>
      <div id="advanced" hidden>
        <input type="checkbox" id="beta" name="beta">
        <label for="beta">Try beta features</label>
      </div>

      <button type="submit">Save changes</button>
      <p role="status"></p>
    </form>
  </section>
</main>
`,
      explanation:
        'Native elements do most of the work: `<button>` is focusable and keyboard-operable, `<fieldset>`/`<legend>` announce the radio group question, and `<label for>` names each control. ARIA fills the remaining gaps: `aria-label` names the icon-only close button while `aria-hidden` hides the glyph, `aria-describedby` attaches the password rule, and `aria-expanded`/`aria-controls` describe the disclosure state (a script would flip them at runtime). The skip link lets keyboard users jump past repeated content to `<main id="content">`, and `role="status"` creates a polite live region for save confirmations. Decorative images get `alt=""` so they are skipped entirely.',
      complexity: 'O(n) markup; no runtime cost',
    },
    commonMistakes: [
      'Adding role="button" to a div but leaving it unfocusable',
      'Giving decorative images alt text, or omitting alt entirely',
      'Pointing aria-describedby at text instead of an element id',
      'Forgetting type="button", so the toggle submits the form',
      'Using aria-label on the radios instead of visible labels',
    ],
    estimatedMinutes: 25,
  },
]);
