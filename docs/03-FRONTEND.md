# Frontend Implementation Specification

## Stack

- Next.js App Router
- TypeScript strict mode
- React
- Tailwind CSS
- shadcn/Radix UI primitives
- Monaco Editor
- Zustand for editor/session state (or Redux Toolkit if the team prefers)
- React Hook Form + Zod for settings/generation forms
- TanStack Query for API state

## Feature boundaries

```text
features/
├── dashboard/
├── problem-browser/
├── problem-solver/
├── editor/
├── execution/
├── ai-chat/
├── providers/
├── progress/
└── settings/
```

## Required pages

```text
/
/dashboard
/practice/new
/practice/[problemId]
/problem-sets
/progress
/settings/providers
/settings/preferences
```

## Core components

```text
<LanguagePicker />
<TopicPicker />
<DifficultyPicker />
<QuestionCount />
<ProviderPicker />
<SourceModePicker />
<ProblemList />
<ProblemStatement />
<ProblemMeta />
<CodeEditor />
<TestPanel />
<SubmissionResult />
<HintPanel />
<AIReviewPanel />
<SourceCitations />
<SettingsDrawer />
```

## Monaco editor contract

```ts
export interface CodeEditorValue {
  language: string;
  files: {
    path: string;
    content: string;
  }[];
}
```

Use separate Monaco models for multi-file projects. For a single-file JS/TS problem, one model is enough.

## Editor features

- Syntax highlighting.
- IntelliSense.
- Format action.
- Find/replace.
- Word wrap toggle.
- Font size control.
- Theme toggle.
- Run shortcut: Ctrl/Cmd + Enter.
- Submit shortcut: Ctrl/Cmd + Shift + Enter.
- Reset code.
- Copy code.

Monaco is the editor powering VS Code and supports IntelliSense/validation for supported languages, making it a strong fit for this product.

## Client state

```ts
interface PracticeSessionState {
  sessionId: string;
  selectedLanguage: string;
  selectedTopic?: string;
  selectedDifficulty: 'easy' | 'medium' | 'hard';
  problemIds: string[];
  currentProblemIndex: number;
  codeByProblem: Record<string, string>;
  statusByProblem: Record<string, 'unseen' | 'attempted' | 'passed' | 'failed'>;
}
```

Persist normal practice state in IndexedDB/localStorage as appropriate. Do **not** store provider API keys in normal localStorage by default.

## Provider settings UX

Provider card fields:

```text
Provider: [OpenAI ▼]
Model:    [model-id]
API Key:  [••••••••••••••••] [Show]
Base URL: [optional]
[ Test connection ]
[ Use for search ]
[ Use for hints ]
[ Remove ]
```

Default behavior:

- key lives in memory/session only
- never show full key after entry
- never include key in React error messages
- never send key through analytics

If persistent key storage is added later, display a clear security warning and make it opt-in.

## Problem list

Show:

- checkbox/status
- title
- difficulty
- topic
- estimated time
- solved state
- source indicator

Filters:

- difficulty
- topic
- status
- provider
- source mode
- language

## Coding layout interactions

Desktop:

- left pane 42%
- editor 58%
- resizable divider
- tests panel can dock below editor

Tablet:

- statement above editor
- tests below editor

Mobile:

- tabs: Problem / Code / Tests / AI
- keep run/submit controls fixed near bottom

## Accessibility

- keyboard-accessible controls
- visible focus indicators
- semantic headings
- aria labels for editor actions
- status announcements for run/submit results
- do not encode success/failure using color alone
