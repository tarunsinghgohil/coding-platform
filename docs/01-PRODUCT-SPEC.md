# Product Specification

## Product name

Working name: **CodeForge AI Practice**

Alternative naming is possible; avoid a name that implies affiliation with LeetCode, HackerRank, OpenAI, Gemini or xAI.

## Core user journey

```text
Open app
  ↓
Select JavaScript
  ↓
Select topic (optional)
  ↓
Set difficulty + count = 10
  ↓
Choose AI provider
  ↓
Choose Web Grounded / AI Generated / Hybrid
  ↓
Generate
  ↓
Question list appears
  ↓
Open question
  ↓
Read statement + examples + constraints
  ↓
Write code in Monaco
  ↓
Run visible tests
  ↓
Run hidden tests
  ↓
Pass → next problem / save progress
Fail → inspect test output → hint → retry
```

## Dashboard layout

Top navigation:

- Brand
- Practice
- Problem Sets
- Progress
- Settings

Dashboard center:

- `Choose what to practice` card
- Language combobox
- Topic combobox
- Difficulty segmented control
- Question count input/stepper
- Provider/model selector
- Source mode selector
- Generate button

Right/secondary panel:

- API provider status
- Current model
- Key status (never show the raw key)
- Recent practice
- Local-only mode indicator

## Problem screen

Three-column desktop layout:

```text
┌────────────────────────────┬──────────────────────────┐
│                            │                          │
│ Problem statement          │ Monaco editor            │
│                             │                          │
│ - Goal                     │ starter code             │
│ - Constraints              │                          │
│ - Examples                 │                          │
│ - Hints                    │                          │
│                            │                          │
├────────────────────────────┤                          │
│ Test cases / explanation   │                          │
│                            │                          │
└────────────────────────────┴──────────────────────────┘
             bottom bar: Run | Submit | Hint | Review | Solution
```

On mobile, stack sections vertically and keep the editor sticky when practical.

## Question actions

- Run: execute against visible tests.
- Submit: execute hidden tests.
- Hint: return a progressive hint, never the full answer.
- Explain: explain concept/approach.
- Review: critique current code without replacing it automatically.
- Optimize: suggest performance improvements.
- Solution: show canonical solution after an explicit click.
- Reset: restore starter code.

## Problem quality contract

Every generated problem must contain:

- Unique ID.
- Title.
- Language.
- Topic tags.
- Difficulty.
- Problem statement.
- Learning objectives.
- Input/output contract where applicable.
- Constraints.
- At least 2 examples.
- Starter code.
- At least 3 visible tests.
- At least 5 hidden tests for deterministic algorithmic questions.
- Expected solution semantics.
- Explanation.
- Common mistakes.
- Estimated time.
- Source citations when web-grounded.

## Question generation modes

### AI Generated

Generate an original question from the model's internal knowledge. No web search required.

### Web Grounded

Use the provider's supported web-search/grounding facility to research the requested technology/topic, then generate **original** practice questions derived from concepts, not copied text.

### Hybrid

Use web grounding for current APIs/framework behavior plus the internal problem templates for the challenge itself.

### Built-in

Use local JSON fixtures. This mode must work with no API key and is essential for demos and offline practice.

## Supported initial skills

```text
HTML
CSS
JavaScript
TypeScript
React
Python
SQL
```

The architecture must permit users/admins to add arbitrary skills without changing the main UI.

## Difficulty model

Easy:
- one primary concept
- small input sizes
- straightforward implementation

Medium:
- multiple considerations
- edge cases required
- moderate complexity reasoning

Hard:
- non-obvious design or optimization
- larger state/algorithmic complexity
- advanced framework interactions where relevant

## Progress model

Track per question:

- unseen
- attempted
- passed
- failed
- solved
- bookmarked

Track per topic:

- attempts
- pass rate
- median attempts to pass
- last practiced

## Acceptance criteria

The product passes MVP acceptance when:

1. A user can generate 10 JavaScript questions using at least one configured provider.
2. All questions render from a strict schema, not arbitrary model text.
3. The editor keeps code across tab switches.
4. Running code cannot terminate or corrupt the Next.js server.
5. A failing test shows input, expected and actual result.
6. Hidden tests never expose expected values before submission.
7. API keys are never rendered in the DOM, logs, analytics payloads or persisted DB rows.
8. Web-grounded problems display citations/source URLs.
9. A no-key built-in mode works.
10. Vercel build succeeds.
