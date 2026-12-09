# UI/UX Design System

## Design direction

Modern developer-tool UI. Dark-first, high information density, minimal visual noise.

Do not clone any one competitor's visual identity.

## Color semantics

Use theme tokens rather than hard-coded page-level colors.

```text
--bg
--panel
--panel-elevated
--border
--text
--text-muted
--success
--warning
--danger
--accent
```

## Typography

- UI: Inter/system sans.
- Code: JetBrains Mono or system monospace.
- Problem heading: 20–28 px desktop.
- Body: 14–16 px.

## Dashboard cards

Primary card:

```text
Practice JavaScript
Closures • Promises • Arrays • DOM

Language     [ JavaScript ]
Topic        [ Closures ▼ ]
Difficulty   [Easy] [Medium] [Hard]
Questions    [- 10 +]
Source       [Hybrid ▼]
Provider     [OpenAI ▼]

             [ Generate 10 Questions ]
```

## Problem header

```text
# Private Counter Factory
Medium · JavaScript · Closures

[Run] [Submit] [Hint] [Review] [Solution]
```

## Test output

Each test row:

```text
✓ Test 1    18 ms
  input: ...
  expected: ...
  actual: ...
```

Failed:

```text
✗ Test 3    Runtime Error
  TypeError: ...
```

## AI panel

Use a compact side panel with tabs:

- Hint
- Explain
- Review
- Optimize
- Ask AI

AI should reference the current problem and current code, but not leak hidden tests.

## Empty states

Before API key:

```text
No AI provider configured.
Built-in practice works without a key.
[Configure provider]
```

No problems:

```text
No questions found for this filter.
[Generate with AI]
```

## Loading states

Generation:

```text
Researching concepts…
Drafting problems…
Generating tests…
Validating problems…
```

Do not fake progress percentages. Use stage labels because exact model progress is unknown.

## UX quality bar

A user should be able to go from page load to their first successful test within 60 seconds without reading documentation.
