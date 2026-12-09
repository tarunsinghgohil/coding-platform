import { defineProblems } from './define';

export default defineProblems([
  {
    id: 'sql-select-bookshop-sale-prices',
    title: 'Bookshop Weekend Sale Prices',
    language: 'sql',
    topics: ['select', 'expressions', 'order-by'],
    difficulty: 'easy',
    statement: `A small independent bookshop is running a weekend sale: every book is **20% off**. The owner wants a price list to print for the shop window.

The \`books\` table looks like this:

\`\`\`
books(id INTEGER PRIMARY KEY, title TEXT, author TEXT, price REAL, pages INTEGER)
\`\`\`

Write a query that returns exactly these columns, in this order:

- \`title\`
- \`author\`
- \`sale_price\` — the price after the 20% discount, rounded to 2 decimal places

Sort the rows by \`sale_price\` ascending. When two books have the same \`sale_price\`, sort them by \`title\` ascending.`,
    objectives: [
      'Choose and alias output columns explicitly',
      'Compute a derived column with an arithmetic expression',
      'Sort by a computed column with a tie-breaker',
    ],
    inputOutput: 'Output columns: title TEXT, author TEXT, sale_price REAL — ordered by sale_price ASC, title ASC.',
    constraints: ['Every book has a non-NULL price >= 0', 'Titles are unique', 'Use ROUND(value, 2) for the sale price'],
    examples: [
      {
        input: "books: ('Quiet Engines', 'Ana Lindqvist', 8.50)",
        output: "('Quiet Engines', 'Ana Lindqvist', 6.8)",
        explanation: '8.50 * 0.8 = 6.80',
      },
      {
        input: "books: ('Paper Orbit', 10.00), ('Ink Harbor', 10.00)",
        output: "('Ink Harbor', …, 8.0), ('Paper Orbit', …, 8.0)",
        explanation: 'Equal sale prices are ordered by title.',
      },
    ],
    starterCode: `-- Return title, author and sale_price (20% off, rounded to 2 decimals),
-- ordered by sale_price, then title.
SELECT * FROM books;
`,
    evaluation: {
      kind: 'sql',
      schemaSql: `CREATE TABLE books (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  author TEXT NOT NULL,
  price REAL NOT NULL,
  pages INTEGER NOT NULL
);
INSERT INTO books (id, title, author, price, pages) VALUES
  (1, 'The Lantern Keeper', 'Mira Okafor', 12.00, 320),
  (2, 'Salt and Signal', 'Tomas Rek', 20.00, 410),
  (3, 'Quiet Engines', 'Ana Lindqvist', 8.50, 190),
  (4, 'A Map of Small Rivers', 'Jun Hale', 15.00, 275),
  (5, 'Paper Orbit', 'Lena Vos', 10.00, 150);`,
      orderMatters: true,
    },
    visibleTests: [
      {
        id: 'v1',
        description: 'lists the base catalogue cheapest first',
        expected:
          '[["Quiet Engines","Ana Lindqvist",6.8],["Paper Orbit","Lena Vos",8],["The Lantern Keeper","Mira Okafor",9.6],["A Map of Small Rivers","Jun Hale",12],["Salt and Signal","Tomas Rek",16]]',
      },
      {
        id: 'v2',
        description: 'breaks sale price ties by title',
        setupSql: "INSERT INTO books VALUES (6, 'Ink Harbor', 'Rosa Pell', 10.00, 200);",
        expected:
          '[["Quiet Engines","Ana Lindqvist",6.8],["Ink Harbor","Rosa Pell",8],["Paper Orbit","Lena Vos",8],["The Lantern Keeper","Mira Okafor",9.6],["A Map of Small Rivers","Jun Hale",12],["Salt and Signal","Tomas Rek",16]]',
      },
      {
        id: 'v3',
        description: 'rounds the sale price to 2 decimals',
        setupSql: "INSERT INTO books VALUES (6, 'Northern Static', 'Ivo Brandt', 9.99, 240);",
        expected:
          '[["Quiet Engines","Ana Lindqvist",6.8],["Northern Static","Ivo Brandt",7.99],["Paper Orbit","Lena Vos",8],["The Lantern Keeper","Mira Okafor",9.6],["A Map of Small Rivers","Jun Hale",12],["Salt and Signal","Tomas Rek",16]]',
      },
    ],
    hiddenTests: [
      {
        id: 'h1',
        description: 'returns no rows for an empty catalogue',
        setupSql: 'DELETE FROM books;',
        expected: '[]',
      },
      {
        id: 'h2',
        description: 'orders a three-way tie alphabetically',
        setupSql:
          "INSERT INTO books VALUES (6, 'Zephyr Lines', 'Odile Grant', 15.00, 300), (7, 'Brass Meridian', 'Paavo Lund', 15.00, 260);",
        expected:
          '[["Quiet Engines","Ana Lindqvist",6.8],["Paper Orbit","Lena Vos",8],["The Lantern Keeper","Mira Okafor",9.6],["A Map of Small Rivers","Jun Hale",12],["Brass Meridian","Paavo Lund",12],["Zephyr Lines","Odile Grant",12],["Salt and Signal","Tomas Rek",16]]',
      },
      {
        id: 'h3',
        description: 'handles a free book',
        setupSql: "INSERT INTO books VALUES (6, 'Open Shelf Notes', 'Kit Moreau', 0, 60);",
        expected:
          '[["Open Shelf Notes","Kit Moreau",0],["Quiet Engines","Ana Lindqvist",6.8],["Paper Orbit","Lena Vos",8],["The Lantern Keeper","Mira Okafor",9.6],["A Map of Small Rivers","Jun Hale",12],["Salt and Signal","Tomas Rek",16]]',
      },
      {
        id: 'h4',
        description: 'sorts by the discounted price after a price change',
        setupSql: "UPDATE books SET price = price + 5 WHERE author = 'Lena Vos';",
        expected:
          '[["Quiet Engines","Ana Lindqvist",6.8],["The Lantern Keeper","Mira Okafor",9.6],["A Map of Small Rivers","Jun Hale",12],["Paper Orbit","Lena Vos",12],["Salt and Signal","Tomas Rek",16]]',
      },
    ],
    hints: [
      'List the three columns you need in the SELECT clause instead of using `*`.',
      'A 20% discount means paying 80% of the price: multiply by `0.8`.',
      'Give the computed column a name with `AS sale_price`; you can then use that name in `ORDER BY`.',
      '`ORDER BY` accepts several comma-separated keys; later keys only matter when earlier ones tie.',
    ],
    solution: {
      code: `SELECT
  title,
  author,
  ROUND(price * 0.8, 2) AS sale_price
FROM books
ORDER BY sale_price ASC, title ASC;
`,
      explanation:
        'The query projects only the columns the owner asked for and computes the discounted price inline. `ROUND(price * 0.8, 2)` keeps the value tidy (floating-point multiplication can produce results such as 6.800000000000001). Naming the expression `sale_price` lets `ORDER BY` refer to it, and `title` is added as a second sort key so books with equal prices appear in a predictable order.',
      complexity: 'O(n log n) for the sort over n books',
    },
    commonMistakes: [
      'Using `SELECT *`, which returns extra columns in the wrong order',
      'Multiplying by 0.2 (the discount amount) instead of 0.8 (the price paid)',
      'Forgetting the title tie-breaker, so tied rows come back in arbitrary order',
      'Sorting by the original price name instead of the computed sale price',
    ],
    estimatedMinutes: 8,
  },
  {
    id: 'sql-filtering-gym-locker-waitlist',
    title: 'Gym Locker Waitlist',
    language: 'sql',
    topics: ['filtering', 'null-handling', 'where'],
    difficulty: 'easy',
    statement: `A climbing gym is assigning newly installed lockers. Lockers are offered to members who meet **all** of these conditions:

- the membership is active (\`active = 1\`)
- the plan is \`'premium'\` or \`'family'\` (plan values are always lowercase)
- they joined during **2025** (from \`'2025-01-01'\` to \`'2025-12-31'\` inclusive)
- they do not have a locker yet (\`locker_no\` is \`NULL\`)

\`\`\`
members(id INTEGER PRIMARY KEY, name TEXT, plan TEXT, joined_on TEXT, active INTEGER, locker_no INTEGER)
\`\`\`

\`joined_on\` is stored as a \`'YYYY-MM-DD'\` text date. Note that locker number \`0\` is a real locker.

Return exactly two columns, in this order: \`name\`, \`joined_on\`. Row order does not matter.`,
    objectives: [
      'Combine several conditions with AND / OR safely',
      'Test for missing values with IS NULL',
      'Filter text dates with inclusive bounds',
    ],
    inputOutput: 'Output columns: name TEXT, joined_on TEXT — any order.',
    constraints: ['active is always 0 or 1', 'joined_on is always a valid YYYY-MM-DD string', 'locker_no is NULL when no locker is assigned'],
    examples: [
      {
        input: "('Priya Nair', 'premium', '2025-02-14', active 1, locker NULL)",
        output: "('Priya Nair', '2025-02-14')",
        explanation: 'Meets every condition.',
      },
      {
        input: "('Hana Sato', 'family', '2025-07-20', active 1, locker 12)",
        output: '(not returned)',
        explanation: 'She already has a locker.',
      },
      {
        input: "('Diego Ruiz', 'premium', '2024-12-31', active 1, locker NULL)",
        output: '(not returned)',
        explanation: 'Joined before 2025.',
      },
    ],
    starterCode: `-- Return name and joined_on for active premium/family members
-- who joined in 2025 and have no locker yet.
SELECT * FROM members;
`,
    evaluation: {
      kind: 'sql',
      schemaSql: `CREATE TABLE members (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  plan TEXT NOT NULL,
  joined_on TEXT NOT NULL,
  active INTEGER NOT NULL,
  locker_no INTEGER
);
INSERT INTO members (id, name, plan, joined_on, active, locker_no) VALUES
  (1, 'Priya Nair', 'premium', '2025-02-14', 1, NULL),
  (2, 'Owen Blake', 'basic', '2025-03-01', 1, NULL),
  (3, 'Hana Sato', 'family', '2025-07-20', 1, 12),
  (4, 'Diego Ruiz', 'premium', '2024-12-31', 1, NULL),
  (5, 'Freya Holm', 'family', '2025-11-05', 0, NULL),
  (6, 'Kwame Asante', 'family', '2025-09-09', 1, NULL),
  (7, 'Lucia Marin', 'premium', '2026-01-02', 1, NULL),
  (8, 'Sam Ito', 'premium', '2025-05-30', 1, 4);`,
      orderMatters: false,
    },
    visibleTests: [
      {
        id: 'v1',
        description: 'finds eligible members in the base data',
        expected: '[["Priya Nair","2025-02-14"],["Kwame Asante","2025-09-09"]]',
      },
      {
        id: 'v2',
        description: 'includes a member whose locker was released',
        setupSql: 'UPDATE members SET locker_no = NULL WHERE id = 3;',
        expected: '[["Priya Nair","2025-02-14"],["Hana Sato","2025-07-20"],["Kwame Asante","2025-09-09"]]',
      },
      {
        id: 'v3',
        description: 'includes a reactivated member',
        setupSql: 'UPDATE members SET active = 1 WHERE id = 5;',
        expected: '[["Priya Nair","2025-02-14"],["Freya Holm","2025-11-05"],["Kwame Asante","2025-09-09"]]',
      },
    ],
    hiddenTests: [
      {
        id: 'h1',
        description: 'treats the first and last day of 2025 as inside the range',
        setupSql:
          "INSERT INTO members VALUES (9, 'Ada First', 'premium', '2025-01-01', 1, NULL), (10, 'Zed Last', 'family', '2025-12-31', 1, NULL);",
        expected: '[["Priya Nair","2025-02-14"],["Kwame Asante","2025-09-09"],["Ada First","2025-01-01"],["Zed Last","2025-12-31"]]',
      },
      {
        id: 'h2',
        description: 'locker number 0 counts as an assigned locker',
        setupSql: "INSERT INTO members VALUES (9, 'Nora Zero', 'premium', '2025-04-04', 1, 0);",
        expected: '[["Priya Nair","2025-02-14"],["Kwame Asante","2025-09-09"]]',
      },
      {
        id: 'h3',
        description: 'returns no rows when nobody is active',
        setupSql: 'UPDATE members SET active = 0;',
        expected: '[]',
      },
      {
        id: 'h4',
        description: 'excludes an inactive premium member',
        setupSql: "INSERT INTO members VALUES (9, 'Ivy Stone', 'premium', '2025-06-06', 0, NULL);",
        expected: '[["Priya Nair","2025-02-14"],["Kwame Asante","2025-09-09"]]',
      },
    ],
    hints: [
      'Write each rule as its own condition and join them with `AND`.',
      '`locker_no = NULL` is never true in SQL. Use `IS NULL` to check for a missing value.',
      '`AND` binds more tightly than `OR`. Put parentheses around the plan check, or use `plan IN (...)`.',
      "Because the dates are stored as 'YYYY-MM-DD' text, comparing them as strings sorts them correctly.",
    ],
    solution: {
      code: `SELECT name, joined_on
FROM members
WHERE active = 1
  AND plan IN ('premium', 'family')
  AND joined_on BETWEEN '2025-01-01' AND '2025-12-31'
  AND locker_no IS NULL;
`,
      explanation:
        "Each rule becomes one condition in the WHERE clause. `plan IN ('premium', 'family')` avoids the AND/OR precedence trap that appears when you write `plan = 'premium' OR plan = 'family'` without parentheses. ISO-formatted text dates sort the same way as the dates they represent, so `BETWEEN` with inclusive bounds selects exactly the 2025 joiners. `IS NULL` is the only correct way to test for a missing locker; locker 0 is a real value and is correctly excluded.",
      complexity: 'O(n) — a single scan of the members table',
    },
    commonMistakes: [
      'Writing `locker_no = NULL`, which never matches',
      "Mixing AND and OR without parentheses, so `plan = 'family'` bypasses the other filters",
      'Using `joined_on < \'2025-12-31\'`, which drops members who joined on 31 December',
      'Treating locker 0 as "no locker" with `NOT locker_no` or `COALESCE(locker_no, 0) = 0`',
    ],
    estimatedMinutes: 8,
  },
  {
    id: 'sql-joins-issue-tracker-people',
    title: 'Issue Board with Reporter and Assignee',
    language: 'sql',
    topics: ['joins', 'left-join', 'coalesce'],
    difficulty: 'medium',
    statement: `An issue tracker stores people and issues in separate tables. Every issue has a reporter, and may or may not have an assignee.

\`\`\`
users(id INTEGER PRIMARY KEY, name TEXT)
issues(id INTEGER PRIMARY KEY, title TEXT, reporter_id INTEGER, assignee_id INTEGER)
\`\`\`

\`reporter_id\` always refers to an existing user. \`assignee_id\` can be \`NULL\`, and it can also point to a user who has since been deleted from \`users\`.

Write a query that lists **every issue exactly once** with these columns, in this order:

- \`issue_id\`
- \`title\`
- \`reporter\` — the reporter's name
- \`assignee\` — the assignee's name, or the text \`'Unassigned'\` when there is no assignee or the assignee no longer exists

Sort the rows by \`issue_id\` ascending.`,
    objectives: [
      'Join the same table twice using different aliases',
      'Use LEFT JOIN to keep rows that have no match',
      'Replace NULL with a display value using COALESCE',
    ],
    inputOutput: 'Output columns: issue_id INTEGER, title TEXT, reporter TEXT, assignee TEXT — ordered by issue_id ASC.',
    constraints: ['Each issue must appear exactly once', 'reporter_id always matches a row in users', 'assignee_id may be NULL or reference a missing user'],
    examples: [
      {
        input: "issue 101 'Login button misaligned', reporter_id 2 (Rafael), assignee_id 1 (Mei)",
        output: "(101, 'Login button misaligned', 'Rafael', 'Mei')",
      },
      {
        input: "issue 102 'Export times out on large files', reporter_id 3 (Bianca), assignee_id NULL",
        output: "(102, 'Export times out on large files', 'Bianca', 'Unassigned')",
        explanation: 'An inner join would drop this issue.',
      },
    ],
    starterCode: `-- List every issue with issue_id, title, reporter and assignee
-- ('Unassigned' when missing), ordered by issue_id.
SELECT * FROM issues;
`,
    evaluation: {
      kind: 'sql',
      schemaSql: `CREATE TABLE users (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL
);
CREATE TABLE issues (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  reporter_id INTEGER NOT NULL,
  assignee_id INTEGER
);
INSERT INTO users (id, name) VALUES
  (1, 'Mei'),
  (2, 'Rafael'),
  (3, 'Bianca'),
  (4, 'Yusuf');
INSERT INTO issues (id, title, reporter_id, assignee_id) VALUES
  (101, 'Login button misaligned', 2, 1),
  (102, 'Export times out on large files', 3, NULL),
  (103, 'Typo in onboarding email', 1, 1),
  (104, 'Dark mode toggle resets', 4, 2);`,
      orderMatters: true,
    },
    visibleTests: [
      {
        id: 'v1',
        description: 'shows reporter and assignee names for the base board',
        expected:
          '[[101,"Login button misaligned","Rafael","Mei"],[102,"Export times out on large files","Bianca","Unassigned"],[103,"Typo in onboarding email","Mei","Mei"],[104,"Dark mode toggle resets","Yusuf","Rafael"]]',
      },
      {
        id: 'v2',
        description: 'handles a self-assigned issue',
        setupSql: "INSERT INTO issues VALUES (105, 'Search ignores accents', 3, 3);",
        expected:
          '[[101,"Login button misaligned","Rafael","Mei"],[102,"Export times out on large files","Bianca","Unassigned"],[103,"Typo in onboarding email","Mei","Mei"],[104,"Dark mode toggle resets","Yusuf","Rafael"],[105,"Search ignores accents","Bianca","Bianca"]]',
      },
      {
        id: 'v3',
        description: 'keeps every issue when nobody is assigned',
        setupSql: 'UPDATE issues SET assignee_id = NULL;',
        expected:
          '[[101,"Login button misaligned","Rafael","Unassigned"],[102,"Export times out on large files","Bianca","Unassigned"],[103,"Typo in onboarding email","Mei","Unassigned"],[104,"Dark mode toggle resets","Yusuf","Unassigned"]]',
      },
    ],
    hiddenTests: [
      {
        id: 'h1',
        description: 'assignee pointing to a deleted user shows Unassigned',
        setupSql: "INSERT INTO issues VALUES (105, 'Webhook retries forever', 2, 99);",
        expected:
          '[[101,"Login button misaligned","Rafael","Mei"],[102,"Export times out on large files","Bianca","Unassigned"],[103,"Typo in onboarding email","Mei","Mei"],[104,"Dark mode toggle resets","Yusuf","Rafael"],[105,"Webhook retries forever","Rafael","Unassigned"]]',
      },
      {
        id: 'h2',
        description: 'returns no rows when there are no issues',
        setupSql: 'DELETE FROM issues;',
        expected: '[]',
      },
      {
        id: 'h3',
        description: 'orders by issue id even for later inserts',
        setupSql: "INSERT INTO users VALUES (5, 'Leon'); INSERT INTO issues VALUES (100, 'Cache headers missing', 5, 4);",
        expected:
          '[[100,"Cache headers missing","Leon","Yusuf"],[101,"Login button misaligned","Rafael","Mei"],[102,"Export times out on large files","Bianca","Unassigned"],[103,"Typo in onboarding email","Mei","Mei"],[104,"Dark mode toggle resets","Yusuf","Rafael"]]',
      },
      {
        id: 'h4',
        description: 'issues assigned to a removed user become Unassigned',
        setupSql: 'UPDATE issues SET reporter_id = 2 WHERE id = 103; DELETE FROM users WHERE id = 1;',
        expected:
          '[[101,"Login button misaligned","Rafael","Unassigned"],[102,"Export times out on large files","Bianca","Unassigned"],[103,"Typo in onboarding email","Rafael","Unassigned"],[104,"Dark mode toggle resets","Yusuf","Rafael"]]',
      },
    ],
    hints: [
      'You need two different user names per issue, so join `users` twice with two aliases (for example `r` and `a`).',
      'The reporter always exists, but the assignee might not. Which kind of join keeps the issue when the assignee is missing?',
      '`COALESCE(x, \'Unassigned\')` returns the first non-NULL argument.',
    ],
    solution: {
      code: `SELECT
  i.id AS issue_id,
  i.title,
  r.name AS reporter,
  COALESCE(a.name, 'Unassigned') AS assignee
FROM issues AS i
JOIN users AS r ON r.id = i.reporter_id
LEFT JOIN users AS a ON a.id = i.assignee_id
ORDER BY i.id;
`,
      explanation:
        "`users` is joined twice under different aliases: `r` for the reporter and `a` for the assignee. The reporter always exists, so an inner join is safe there. The assignee join must be a LEFT JOIN, otherwise issues with a NULL or dangling `assignee_id` would disappear. When the left join finds no match, `a.name` is NULL and `COALESCE` turns it into 'Unassigned'.",
      complexity: 'O(n log m) with the primary-key index on users, plus O(n log n) for the sort',
    },
    commonMistakes: [
      'Using an inner join for the assignee, which drops unassigned issues',
      'Joining `users` only once and trying to read both names from the same row',
      'Checking `assignee_id IS NULL` only, which misses assignees who were deleted',
      'Forgetting the ORDER BY on issue_id',
    ],
    estimatedMinutes: 15,
  },
  {
    id: 'sql-joins-conference-security-track',
    title: 'Speaker Lineup for the Security Track',
    language: 'sql',
    topics: ['joins', 'left-join', 'many-to-many'],
    difficulty: 'medium',
    statement: `A developer conference links speakers to talks through a junction table, because a talk can have several speakers and a speaker can give several talks.

\`\`\`
speakers(id INTEGER PRIMARY KEY, name TEXT)
talks(id INTEGER PRIMARY KEY, title TEXT, track TEXT)
talk_speakers(talk_id INTEGER, speaker_id INTEGER)
\`\`\`

The organisers want to see how involved each speaker is in the \`'security'\` track. Return one row for every (speaker, security talk) pair the speaker presents. A speaker who presents **no** security talk must still appear **exactly once**, with \`title\` set to \`NULL\` — even if they present talks in other tracks.

Return exactly two columns, in this order: \`speaker\` (the speaker's name), \`title\`. Row order does not matter.`,
    objectives: [
      'Navigate a many-to-many relationship through a junction table',
      'Understand why a WHERE filter can turn a LEFT JOIN into an inner join',
      'Filter the joined side before the outer join is applied',
    ],
    inputOutput: 'Output columns: speaker TEXT, title TEXT (NULL when the speaker has no security talk) — any order.',
    constraints: ["Track names are lowercase, e.g. 'security'", 'Speaker names are unique', 'A (talk_id, speaker_id) pair appears at most once'],
    examples: [
      {
        input: "Amara presents 'Threat Modelling for Small Teams' (security) and 'Secrets Rotation Without Downtime' (security)",
        output: "('Amara Diallo', 'Threat Modelling for Small Teams'), ('Amara Diallo', 'Secrets Rotation Without Downtime')",
      },
      {
        input: "Kenji presents 'Threat Modelling for Small Teams' (security) and 'Shipping Faster with Feature Flags' (delivery)",
        output: "('Kenji Mori', 'Threat Modelling for Small Teams')",
        explanation: 'The delivery talk must not add an extra NULL row.',
      },
      {
        input: "Sofia presents only 'Accessible Data Tables' (frontend)",
        output: "('Sofia Petrov', NULL)",
      },
    ],
    starterCode: `-- One row per (speaker, security talk); speakers without a
-- security talk appear once with a NULL title.
SELECT * FROM speakers;
`,
    evaluation: {
      kind: 'sql',
      schemaSql: `CREATE TABLE speakers (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL
);
CREATE TABLE talks (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  track TEXT NOT NULL
);
CREATE TABLE talk_speakers (
  talk_id INTEGER NOT NULL,
  speaker_id INTEGER NOT NULL,
  PRIMARY KEY (talk_id, speaker_id)
);
INSERT INTO speakers (id, name) VALUES
  (1, 'Amara Diallo'),
  (2, 'Kenji Mori'),
  (3, 'Sofia Petrov'),
  (4, 'Liam Ochoa'),
  (5, 'Noor Haddad');
INSERT INTO talks (id, title, track) VALUES
  (10, 'Threat Modelling for Small Teams', 'security'),
  (11, 'Shipping Faster with Feature Flags', 'delivery'),
  (12, 'Secrets Rotation Without Downtime', 'security'),
  (13, 'Accessible Data Tables', 'frontend');
INSERT INTO talk_speakers (talk_id, speaker_id) VALUES
  (10, 1),
  (12, 1),
  (10, 2),
  (11, 2),
  (13, 3),
  (11, 4);`,
      orderMatters: false,
    },
    visibleTests: [
      {
        id: 'v1',
        description: 'pairs speakers with their security talks',
        expected:
          '[["Amara Diallo","Threat Modelling for Small Teams"],["Amara Diallo","Secrets Rotation Without Downtime"],["Kenji Mori","Threat Modelling for Small Teams"],["Sofia Petrov",null],["Liam Ochoa",null],["Noor Haddad",null]]',
      },
      {
        id: 'v2',
        description: 'a speaker added to a security talk gets a title',
        setupSql: 'INSERT INTO talk_speakers VALUES (12, 5);',
        expected:
          '[["Amara Diallo","Threat Modelling for Small Teams"],["Amara Diallo","Secrets Rotation Without Downtime"],["Kenji Mori","Threat Modelling for Small Teams"],["Sofia Petrov",null],["Liam Ochoa",null],["Noor Haddad","Secrets Rotation Without Downtime"]]',
      },
      {
        id: 'v3',
        description: 'moving a talk out of the track leaves its speakers with NULL',
        setupSql: "UPDATE talks SET track = 'delivery' WHERE id = 10;",
        expected:
          '[["Amara Diallo","Secrets Rotation Without Downtime"],["Kenji Mori",null],["Sofia Petrov",null],["Liam Ochoa",null],["Noor Haddad",null]]',
      },
    ],
    hiddenTests: [
      {
        id: 'h1',
        description: 'several non-security talks still produce a single NULL row',
        setupSql: 'INSERT INTO talk_speakers VALUES (13, 4);',
        expected:
          '[["Amara Diallo","Threat Modelling for Small Teams"],["Amara Diallo","Secrets Rotation Without Downtime"],["Kenji Mori","Threat Modelling for Small Teams"],["Sofia Petrov",null],["Liam Ochoa",null],["Noor Haddad",null]]',
      },
      {
        id: 'h2',
        description: 'every speaker gets NULL when the track has no talks',
        setupSql: "UPDATE talks SET track = 'general' WHERE track = 'security';",
        expected: '[["Amara Diallo",null],["Kenji Mori",null],["Sofia Petrov",null],["Liam Ochoa",null],["Noor Haddad",null]]',
      },
      {
        id: 'h3',
        description: 'returns no rows when there are no speakers',
        setupSql: 'DELETE FROM speakers;',
        expected: '[]',
      },
      {
        id: 'h4',
        description: 'a security talk without speakers is not listed',
        setupSql: "INSERT INTO talks VALUES (14, 'Phishing Drills That Work', 'security');",
        expected:
          '[["Amara Diallo","Threat Modelling for Small Teams"],["Amara Diallo","Secrets Rotation Without Downtime"],["Kenji Mori","Threat Modelling for Small Teams"],["Sofia Petrov",null],["Liam Ochoa",null],["Noor Haddad",null]]',
      },
    ],
    hints: [
      'Start from `speakers` so every speaker is guaranteed to appear, and use LEFT JOIN to reach the talks.',
      "Putting `track = 'security'` in the WHERE clause removes the NULL rows the LEFT JOIN created.",
      'If you move the track filter into the last ON clause, Kenji gets an extra NULL row for his delivery talk.',
      'Build the list of (speaker_id, title) pairs for security talks first — in a subquery — then LEFT JOIN speakers to it.',
    ],
    solution: {
      code: `SELECT s.name AS speaker, st.title
FROM speakers AS s
LEFT JOIN (
  SELECT ts.speaker_id, t.title
  FROM talk_speakers AS ts
  JOIN talks AS t ON t.id = ts.talk_id
  WHERE t.track = 'security'
) AS st ON st.speaker_id = s.id;
`,
      explanation:
        "The subquery resolves the many-to-many link and keeps only security talks, producing (speaker_id, title) pairs. Speakers are then LEFT JOINed to that result: a speaker with one or more security talks gets one row per talk, and a speaker with none gets exactly one row with a NULL title. Filtering in the outer WHERE would discard those NULL rows, and filtering in the final ON clause of a chained LEFT JOIN would leave one NULL row per non-security talk — the subquery avoids both problems.",
      complexity: 'O(s + l) with hash/index lookups, where s is the number of speakers and l the number of links',
    },
    commonMistakes: [
      "Filtering with `WHERE t.track = 'security'`, which silently turns the LEFT JOIN into an inner join",
      'Filtering in the ON clause of a chained join, which produces extra NULL rows for non-security talks',
      'Starting from `talks` instead of `speakers`, so speakers without talks are lost',
      'Using DISTINCT to hide duplicate NULL rows instead of fixing the join',
    ],
    estimatedMinutes: 20,
  },
  {
    id: 'sql-aggregation-cafe-category-revenue',
    title: 'Café Revenue by Menu Category',
    language: 'sql',
    topics: ['aggregation', 'group-by', 'having'],
    difficulty: 'medium',
    statement: `A café records each line of every order in a single table. Prices are stored in **cents** as integers.

\`\`\`
order_items(id INTEGER PRIMARY KEY, order_id INTEGER, product TEXT, category TEXT, qty INTEGER, unit_price_cents INTEGER)
\`\`\`

Some lines (such as gift cards) have a \`NULL\` category; ignore those lines entirely. The same product can appear on more than one line of the same order.

For each category, return exactly these columns, in this order:

- \`category\`
- \`orders\` — the number of **distinct** orders containing at least one line in that category
- \`units\` — the total quantity sold
- \`revenue_cents\` — the sum of \`qty * unit_price_cents\`

Only include categories with \`revenue_cents\` of at least \`1500\`. Sort by \`revenue_cents\` descending, then by \`category\` ascending.`,
    objectives: [
      'Group rows and compute several aggregates at once',
      'Count distinct values with COUNT(DISTINCT ...)',
      'Filter groups with HAVING instead of WHERE',
    ],
    inputOutput: 'Output columns: category TEXT, orders INTEGER, units INTEGER, revenue_cents INTEGER — ordered by revenue_cents DESC, category ASC.',
    constraints: ['qty >= 1', 'unit_price_cents >= 0', 'Rows with a NULL category must not appear in the output or affect any total'],
    examples: [
      {
        input: "coffee lines: order 1 (2 x 380), order 2 (1 x 300), order 2 (1 x 300), order 4 (1 x 380)",
        output: "('coffee', 3, 5, 1740)",
        explanation: 'Order 2 has two coffee lines but counts as one order.',
      },
      {
        input: "tea lines: order 3 (2 x 410), order 5 (1 x 350)",
        output: '(not returned)',
        explanation: 'Revenue is 1170, below the 1500 threshold.',
      },
    ],
    starterCode: `-- Per category: category, orders, units, revenue_cents.
-- Skip NULL categories, keep revenue_cents >= 1500,
-- order by revenue_cents DESC, category ASC.
SELECT * FROM order_items;
`,
    evaluation: {
      kind: 'sql',
      schemaSql: `CREATE TABLE order_items (
  id INTEGER PRIMARY KEY,
  order_id INTEGER NOT NULL,
  product TEXT NOT NULL,
  category TEXT,
  qty INTEGER NOT NULL,
  unit_price_cents INTEGER NOT NULL
);
INSERT INTO order_items (id, order_id, product, category, qty, unit_price_cents) VALUES
  (1, 1, 'Flat White', 'coffee', 2, 380),
  (2, 1, 'Almond Croissant', 'pastry', 1, 420),
  (3, 2, 'Espresso', 'coffee', 1, 300),
  (4, 2, 'Espresso', 'coffee', 1, 300),
  (5, 3, 'Chai Latte', 'tea', 2, 410),
  (6, 3, 'Cinnamon Bun', 'pastry', 3, 390),
  (7, 4, 'Gift Card', NULL, 1, 2500),
  (8, 4, 'Flat White', 'coffee', 1, 380),
  (9, 5, 'Sencha', 'tea', 1, 350);`,
      orderMatters: true,
    },
    visibleTests: [
      {
        id: 'v1',
        description: 'summarises the base orders',
        expected: '[["coffee",3,5,1740],["pastry",2,4,1590]]',
      },
      {
        id: 'v2',
        description: 'a large tea order pushes tea to the top',
        setupSql: "INSERT INTO order_items VALUES (10, 6, 'Matcha', 'tea', 4, 450);",
        expected: '[["tea",3,7,2970],["coffee",3,5,1740],["pastry",2,4,1590]]',
      },
      {
        id: 'v3',
        description: 'ignores lines without a category',
        setupSql: "INSERT INTO order_items VALUES (10, 6, 'Gift Card', NULL, 2, 2500);",
        expected: '[["coffee",3,5,1740],["pastry",2,4,1590]]',
      },
    ],
    hiddenTests: [
      {
        id: 'h1',
        description: 'includes a category exactly at the threshold',
        setupSql: "INSERT INTO order_items VALUES (10, 5, 'Oolong', 'tea', 1, 330);",
        expected: '[["coffee",3,5,1740],["pastry",2,4,1590],["tea",2,4,1500]]',
      },
      {
        id: 'h2',
        description: 'breaks revenue ties by category name',
        setupSql: "INSERT INTO order_items VALUES (10, 6, 'Bagel', 'pastry', 1, 150);",
        expected: '[["coffee",3,5,1740],["pastry",3,5,1740]]',
      },
      {
        id: 'h3',
        description: 'returns no rows when no category reaches the threshold',
        setupSql: 'UPDATE order_items SET qty = 1;',
        expected: '[]',
      },
      {
        id: 'h4',
        description: 'NULL-category lines never form their own group',
        setupSql: "UPDATE order_items SET category = NULL WHERE category = 'coffee';",
        expected: '[["pastry",2,4,1590]]',
      },
    ],
    hints: [
      '`GROUP BY category` produces one output row per category.',
      'Remove the NULL-category lines before grouping with a WHERE clause.',
      '`COUNT(order_id)` counts lines; `COUNT(DISTINCT order_id)` counts orders.',
      'Conditions on aggregates such as `SUM(...)` belong in HAVING, which runs after grouping.',
    ],
    solution: {
      code: `SELECT
  category,
  COUNT(DISTINCT order_id) AS orders,
  SUM(qty) AS units,
  SUM(qty * unit_price_cents) AS revenue_cents
FROM order_items
WHERE category IS NOT NULL
GROUP BY category
HAVING SUM(qty * unit_price_cents) >= 1500
ORDER BY revenue_cents DESC, category ASC;
`,
      explanation:
        'WHERE removes the uncategorised lines before any grouping happens. GROUP BY then collapses the remaining lines into one row per category, where `COUNT(DISTINCT order_id)` counts orders rather than lines, `SUM(qty)` totals units and `SUM(qty * unit_price_cents)` computes revenue line by line. HAVING filters whole groups after aggregation, and the ORDER BY uses category as a tie-breaker so equal revenues come back in a stable order. Keeping money in integer cents avoids floating-point rounding entirely.',
      complexity: 'O(n log n) for grouping and sorting n order lines',
    },
    commonMistakes: [
      'Using `COUNT(*)` or `COUNT(order_id)`, which counts lines instead of distinct orders',
      'Putting the revenue condition in WHERE, which is not allowed for aggregates',
      'Forgetting to exclude NULL categories, which creates an extra NULL group',
      'Computing `SUM(qty) * SUM(unit_price_cents)` instead of summing each line total',
      'Using `> 1500` instead of `>= 1500`',
    ],
    estimatedMinutes: 15,
  },
  {
    id: 'sql-subqueries-runs-above-personal-average',
    title: 'Runs Beating a Personal Average',
    language: 'sql',
    topics: ['subqueries', 'correlated-subqueries', 'aggregation'],
    difficulty: 'medium',
    statement: `A running club app wants to highlight "stretch runs": runs that are **strictly longer** than that runner's **own** average run distance.

\`\`\`
runners(id INTEGER PRIMARY KEY, name TEXT)
runs(id INTEGER PRIMARY KEY, runner_id INTEGER, run_on TEXT, distance_m INTEGER)
\`\`\`

Each runner's average is computed over all of **their** runs, not over the whole club. A runner with only one run, or whose runs are all the same length, has no stretch runs. A runner can log more than one run on the same day; each run is judged separately.

Return one row per stretch run with exactly these columns, in this order: \`name\`, \`run_on\`, \`distance_m\`. Row order does not matter.`,
    objectives: [
      'Write a correlated subquery that refers to the outer row',
      'Compare each row with an aggregate over a related group',
      'Recognise the difference between a global and a per-group average',
    ],
    inputOutput: 'Output columns: name TEXT, run_on TEXT, distance_m INTEGER — any order.',
    constraints: ['distance_m > 0', 'Runners with no runs produce no rows', 'Duplicate stretch runs must each appear'],
    examples: [
      {
        input: "Ines: 5000, 8000, 5000 (average 6000)",
        output: "('Ines', '2025-03-04', 8000)",
      },
      {
        input: "Tolu: a single run of 7000",
        output: '(no rows for Tolu)',
        explanation: 'A run cannot be strictly longer than an average of itself.',
      },
    ],
    starterCode: `-- Return name, run_on, distance_m for runs strictly longer than
-- the same runner's average run distance.
SELECT * FROM runs;
`,
    evaluation: {
      kind: 'sql',
      schemaSql: `CREATE TABLE runners (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL
);
CREATE TABLE runs (
  id INTEGER PRIMARY KEY,
  runner_id INTEGER NOT NULL,
  run_on TEXT NOT NULL,
  distance_m INTEGER NOT NULL
);
INSERT INTO runners (id, name) VALUES
  (1, 'Ines'),
  (2, 'Marek'),
  (3, 'Tolu'),
  (4, 'Yara');
INSERT INTO runs (id, runner_id, run_on, distance_m) VALUES
  (1, 1, '2025-03-01', 5000),
  (2, 1, '2025-03-04', 8000),
  (3, 1, '2025-03-08', 5000),
  (4, 2, '2025-03-02', 10000),
  (5, 2, '2025-03-09', 12000),
  (6, 3, '2025-03-03', 7000);`,
      orderMatters: false,
    },
    visibleTests: [
      {
        id: 'v1',
        description: 'finds stretch runs against each personal average',
        expected: '[["Ines","2025-03-04",8000],["Marek","2025-03-09",12000]]',
      },
      {
        id: 'v2',
        description: 'a second run gives a runner a stretch run',
        setupSql: "INSERT INTO runs VALUES (7, 3, '2025-03-10', 9000);",
        expected: '[["Ines","2025-03-04",8000],["Marek","2025-03-09",12000],["Tolu","2025-03-10",9000]]',
      },
      {
        id: 'v3',
        description: 'a short run lowers the average',
        setupSql: "INSERT INTO runs VALUES (7, 2, '2025-03-15', 2000);",
        expected: '[["Ines","2025-03-04",8000],["Marek","2025-03-02",10000],["Marek","2025-03-09",12000]]',
      },
    ],
    hiddenTests: [
      {
        id: 'h1',
        description: 'a run equal to the average is not a stretch run',
        setupSql: "INSERT INTO runs VALUES (7, 1, '2025-03-12', 6000);",
        expected: '[["Ines","2025-03-04",8000],["Marek","2025-03-09",12000]]',
      },
      {
        id: 'h2',
        description: 'identical runs never beat their own average',
        setupSql: 'UPDATE runs SET distance_m = 5000 WHERE runner_id = 2;',
        expected: '[["Ines","2025-03-04",8000]]',
      },
      {
        id: 'h3',
        description: 'returns no rows when no runs are logged',
        setupSql: 'DELETE FROM runs;',
        expected: '[]',
      },
      {
        id: 'h4',
        description: 'keeps duplicate stretch runs on the same day',
        setupSql: "INSERT INTO runs VALUES (7, 2, '2025-03-09', 12000);",
        expected: '[["Ines","2025-03-04",8000],["Marek","2025-03-09",12000],["Marek","2025-03-09",12000]]',
      },
    ],
    hints: [
      'First write a query that returns the average distance for one specific runner id.',
      'A subquery in the WHERE clause can reference a column of the outer query, such as `r.runner_id`.',
      'Comparing with `(SELECT AVG(distance_m) FROM runs)` uses the whole club, which is not what is asked.',
      'Join `runners` to get the name, and use `>` rather than `>=`.',
    ],
    solution: {
      code: `SELECT p.name, r.run_on, r.distance_m
FROM runs AS r
JOIN runners AS p ON p.id = r.runner_id
WHERE r.distance_m > (
  SELECT AVG(r2.distance_m)
  FROM runs AS r2
  WHERE r2.runner_id = r.runner_id
);
`,
      explanation:
        "The subquery is correlated: for each outer run `r` it recomputes the average over runs that share `r.runner_id`. Only runs strictly longer than that personal average survive the WHERE clause, and the join to `runners` supplies the name. Because the filter is evaluated per run, two identical stretch runs both appear. `AVG` returns a float in SQLite, so the comparison is exact even when the average is not a whole number. An equivalent approach is to join each run to a derived table of per-runner averages.",
      complexity: 'O(n * k) naively, where k is runs per runner; O(n log n) with an index on runs(runner_id)',
    },
    commonMistakes: [
      'Comparing with the club-wide average instead of the runner\'s own average',
      'Using `>=`, which wrongly includes runs exactly equal to the average',
      'Adding DISTINCT, which merges two genuine runs with the same date and distance',
      'Grouping by runner and returning only one row per runner',
    ],
    estimatedMinutes: 15,
  },
  {
    id: 'sql-window-functions-regional-leaderboard',
    title: 'Regional Sales Leaderboard with Shares',
    language: 'sql',
    topics: ['window-functions', 'dense-rank', 'aggregation', 'cte'],
    difficulty: 'hard',
    statement: `A sales team wants a leaderboard per region. Each row of \`sales\` is one deal; \`amount\` can be negative for a refund.

\`\`\`
sales(id INTEGER PRIMARY KEY, rep TEXT, region TEXT, sold_on TEXT, amount INTEGER)
\`\`\`

A rep can sell in more than one region; their results are ranked separately in each region.

For every (region, rep) pair compute:

- \`total\` — the sum of the rep's \`amount\` in that region
- \`region_rank\` — the rep's position within the region by \`total\`, highest first. Equal totals share a rank and the next rank is **not** skipped (totals 700, 500, 500, 300 rank 1, 2, 2, 3)
- \`share_pct\` — the rep's \`total\` as a percentage of the region's overall total, rounded to 1 decimal place

Keep only rows with \`region_rank\` of 1 or 2. Return exactly these columns, in this order: \`region\`, \`rep\`, \`total\`, \`region_rank\`, \`share_pct\`.

Sort by \`region\` ascending, then \`region_rank\` ascending, then \`rep\` ascending.`,
    objectives: [
      'Aggregate first, then apply window functions to the aggregated rows',
      'Choose between RANK, DENSE_RANK and ROW_NUMBER',
      'Use a windowed SUM to compare a row with its partition total',
      'Filter on a window function result with a CTE or subquery',
    ],
    inputOutput:
      'Output columns: region TEXT, rep TEXT, total INTEGER, region_rank INTEGER, share_pct REAL — ordered by region ASC, region_rank ASC, rep ASC.',
    constraints: [
      'Each region total is non-zero',
      'Use ROUND(value, 1) for share_pct and floating-point division (e.g. 100.0 * ...)',
      'Ties share a rank; ranks are consecutive',
    ],
    examples: [
      {
        input: 'north: Ava 400 + 300, Ben 500, Cole 500, Dina 300',
        output: "('north','Ava',700,1,35.0), ('north','Ben',500,2,25.0), ('north','Cole',500,2,25.0)",
        explanation: 'Dina has rank 3 and is excluded. The region total is 2000.',
      },
      {
        input: 'west: Hal 250',
        output: "('west','Hal',250,1,100.0)",
        explanation: 'A region with a single rep still appears.',
      },
    ],
    starterCode: `-- Per region: top-2 dense-ranked reps by total, with share_pct.
-- Columns: region, rep, total, region_rank, share_pct
SELECT * FROM sales;
`,
    evaluation: {
      kind: 'sql',
      schemaSql: `CREATE TABLE sales (
  id INTEGER PRIMARY KEY,
  rep TEXT NOT NULL,
  region TEXT NOT NULL,
  sold_on TEXT NOT NULL,
  amount INTEGER NOT NULL
);
INSERT INTO sales (id, rep, region, sold_on, amount) VALUES
  (1, 'Ava', 'north', '2025-01-05', 400),
  (2, 'Ben', 'north', '2025-01-07', 500),
  (3, 'Ava', 'north', '2025-01-15', 300),
  (4, 'Cole', 'north', '2025-01-20', 500),
  (5, 'Dina', 'north', '2025-01-22', 300),
  (6, 'Eli', 'south', '2025-01-03', 900),
  (7, 'Fay', 'south', '2025-01-09', 450),
  (8, 'Fay', 'south', '2025-01-25', 150),
  (9, 'Gus', 'south', '2025-01-28', 300),
  (10, 'Hal', 'west', '2025-01-30', 250);`,
      orderMatters: true,
    },
    visibleTests: [
      {
        id: 'v1',
        description: 'builds the base leaderboard',
        expected:
          '[["north","Ava",700,1,35],["north","Ben",500,2,25],["north","Cole",500,2,25],["south","Eli",900,1,50],["south","Fay",600,2,33.3],["west","Hal",250,1,100]]',
      },
      {
        id: 'v2',
        description: 'ranks a rep separately in each region',
        setupSql: "INSERT INTO sales VALUES (11, 'Ava', 'south', '2025-01-31', 700);",
        expected:
          '[["north","Ava",700,1,35],["north","Ben",500,2,25],["north","Cole",500,2,25],["south","Eli",900,1,36],["south","Ava",700,2,28],["west","Hal",250,1,100]]',
      },
      {
        id: 'v3',
        description: 'a tie for first does not skip rank 2',
        setupSql: "INSERT INTO sales VALUES (11, 'Dina', 'north', '2025-01-31', 400);",
        expected:
          '[["north","Ava",700,1,29.2],["north","Dina",700,1,29.2],["north","Ben",500,2,20.8],["north","Cole",500,2,20.8],["south","Eli",900,1,50],["south","Fay",600,2,33.3],["west","Hal",250,1,100]]',
      },
    ],
    hiddenTests: [
      {
        id: 'h1',
        description: 'returns no rows when there are no sales',
        setupSql: 'DELETE FROM sales;',
        expected: '[]',
      },
      {
        id: 'h2',
        description: 'refunds reduce a rep total',
        setupSql: "INSERT INTO sales VALUES (11, 'Eli', 'south', '2025-01-31', -400);",
        expected:
          '[["north","Ava",700,1,35],["north","Ben",500,2,25],["north","Cole",500,2,25],["south","Fay",600,1,42.9],["south","Eli",500,2,35.7],["west","Hal",250,1,100]]',
      },
      {
        id: 'h3',
        description: 'three reps tied for second all appear',
        setupSql: "UPDATE sales SET amount = 100 WHERE region = 'north';",
        expected:
          '[["north","Ava",200,1,40],["north","Ben",100,2,20],["north","Cole",100,2,20],["north","Dina",100,2,20],["south","Eli",900,1,50],["south","Fay",600,2,33.3],["west","Hal",250,1,100]]',
      },
      {
        id: 'h4',
        description: 'a new region sorts before the others',
        setupSql:
          "INSERT INTO sales VALUES (11, 'Ira', 'east', '2025-01-02', 120), (12, 'Jo', 'east', '2025-01-04', 360);",
        expected:
          '[["east","Jo",360,1,75],["east","Ira",120,2,25],["north","Ava",700,1,35],["north","Ben",500,2,25],["north","Cole",500,2,25],["south","Eli",900,1,50],["south","Fay",600,2,33.3],["west","Hal",250,1,100]]',
      },
    ],
    hints: [
      'Start with a query (or CTE) that groups by region and rep to get each `total`.',
      'Window functions run after GROUP BY, so you can rank the aggregated rows: `OVER (PARTITION BY region ORDER BY total DESC)`.',
      '`RANK()` skips numbers after a tie; `DENSE_RANK()` does not; `ROW_NUMBER()` never ties.',
      '`SUM(total) OVER (PARTITION BY region)` gives the region total on every row of that region.',
      'You cannot use a window function in WHERE directly. Wrap the ranked query in a CTE and filter outside it.',
    ],
    solution: {
      code: `WITH rep_totals AS (
  SELECT region, rep, SUM(amount) AS total
  FROM sales
  GROUP BY region, rep
),
ranked AS (
  SELECT
    region,
    rep,
    total,
    DENSE_RANK() OVER (PARTITION BY region ORDER BY total DESC) AS region_rank,
    ROUND(100.0 * total / SUM(total) OVER (PARTITION BY region), 1) AS share_pct
  FROM rep_totals
)
SELECT region, rep, total, region_rank, share_pct
FROM ranked
WHERE region_rank <= 2
ORDER BY region ASC, region_rank ASC, rep ASC;
`,
      explanation:
        "The first CTE collapses individual deals into one total per (region, rep), so refunds are netted out and a rep who sells in two regions gets two independent rows. The second CTE applies two window functions over each region: `DENSE_RANK()` assigns consecutive ranks with ties sharing a position, and a windowed `SUM(total)` exposes the region total on every row so the share can be computed without a self-join. Multiplying by `100.0` forces floating-point division (SQLite would otherwise truncate integer division). Window results cannot be filtered in the same SELECT's WHERE clause, so the final query filters `region_rank <= 2` and applies the fully specified sort.",
      complexity: 'O(n log n) for grouping, the per-partition window sorts and the final sort',
    },
    commonMistakes: [
      'Using RANK(), which skips rank 2 after a tie for first',
      'Using ROW_NUMBER(), which drops tied reps arbitrarily',
      'Ranking individual deals instead of per-rep totals',
      'Computing the share with integer division, giving 0 or truncated percentages',
      'Trying to filter on region_rank in the same SELECT that defines it',
      'Grouping by rep only, which merges a rep\'s results across regions',
    ],
    estimatedMinutes: 30,
  },
]);
