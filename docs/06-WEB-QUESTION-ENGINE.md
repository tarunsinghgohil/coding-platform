# Web-Grounded Question Engine

## Objective

When the user asks for 10 questions, the system should be able to research the selected technology on the web and turn that research into **original practice tasks**.

This is a research-and-authoring workflow, not a scraping workflow.

## Pipeline

```text
User filters
  ↓
Query planner
  ↓
Provider web search / grounding
  ↓
Source collector
  ↓
Source ranker
  ↓
Topic/concept extractor
  ↓
Problem author
  ↓
Test author
  ↓
Reviewer
  ↓
Deduper
  ↓
Structured output
```

## Source policy

Preferred sources for technical questions:

1. Official language/framework documentation.
2. MDN / standards documentation.
3. Official GitHub repositories/docs.
4. High-quality educational sources.
5. Community sources only as secondary context.

Exclude or down-rank:

- SEO content farms.
- Pages with obvious copy/paste content.
- Unlicensed proprietary coding-question databases.
- Sites that prohibit automated access when direct crawling would be involved.

## Research object

```ts
interface ResearchSource {
  url: string;
  title: string;
  domain: string;
  snippet?: string;
  relevanceScore: number;
  concepts: string[];
}
```

## Concept object

```ts
interface LearningConcept {
  id: string;
  title: string;
  summary: string;
  prerequisites: string[];
  sourceIds: string[];
}
```

## Problem diversification

For 10 questions, avoid returning ten variations of the same exercise.

Use a mix like:

```text
2 fundamentals
2 practical implementation
2 edge-case/debugging
2 interview-style
1 performance
1 mixed-concept
```

For React, for example:

```text
state updates
useEffect dependencies
controlled forms
list rendering keys
memoization
context vs props
custom hooks
async UI/loading states
performance debugging
component architecture
```

## Difficulty calibration

The generator must separate:

- conceptual complexity
- implementation complexity
- code volume

A large prompt is not automatically Hard.

## Originality checks

After generation:

- compare titles with recent generated set
- detect suspiciously identical wording across sources
- compare against locally known question patterns
- reject if the question looks like a copied named problem

Use semantic similarity as a warning signal, not a legal determination.

## Test generation

For each algorithmic/function-style problem:

1. Generate canonical solution.
2. Generate visible tests.
3. Generate hidden tests.
4. Run canonical solution against all tests.
5. Require every hidden test to pass canonical solution.
6. Ensure at least one edge case.
7. Reject duplicate tests.

For UI/React challenges:

Use behavior-oriented tests:

- render
- interaction
- accessibility role/name
- state transition
- async behavior
- error state

## Grounding truthfulness

A citation should only be attached to a statement supported by the source. Never create a fake citation URL or cite a page that was not actually used.

## Regeneration

`Regenerate` should accept feedback:

```json
{
  "problemId": "...",
  "feedback": "Too easy; add an async edge case",
  "preserve": ["language", "topic"]
}
```

The regenerated problem keeps the user's selected language/topic but can alter scenario, tests and difficulty.
