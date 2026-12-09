/**
 * Language / skill registry shared by client and server.
 *
 * Adding a skill here is enough for it to appear in the UI. The `runner` decides
 * where code executes:
 *  - `browser-js`     sandboxed worker (JavaScript / TypeScript)
 *  - `browser-python` sandboxed Pyodide worker
 *  - `browser-sql`    sandboxed sql.js (SQLite) worker
 *  - `browser-dom`    sandboxed iframe DOM (HTML / CSS)
 *  - `browser-react`  sandboxed iframe with React 19
 *  - `remote`         Judge0 execution service (requires JUDGE0_BASE_URL)
 */
export type RunnerKind =
  | 'browser-js'
  | 'browser-python'
  | 'browser-sql'
  | 'browser-dom'
  | 'browser-react'
  | 'remote';

export type EvaluationKind = 'function' | 'sql' | 'dom' | 'react' | 'stdio';

export interface LanguageDefinition {
  id: string;
  name: string;
  category: 'web' | 'general' | 'data';
  runner: RunnerKind;
  evaluation: EvaluationKind;
  /** Monaco language id */
  monaco: string;
  /** File extension used for the Monaco model URI */
  extension: string;
  /** Judge0 CE language id, used for protected submissions / remote runs. */
  judge0Id?: number;
  suggestedTopics: string[];
}

export const LANGUAGES: readonly LanguageDefinition[] = [
  {
    id: 'javascript',
    name: 'JavaScript',
    category: 'web',
    runner: 'browser-js',
    evaluation: 'function',
    monaco: 'javascript',
    extension: 'js',
    judge0Id: 63,
    suggestedTopics: [
      'arrays',
      'strings',
      'objects',
      'closures',
      'promises',
      'async-await',
      'higher-order-functions',
      'recursion',
      'classes',
      'iterators-generators',
      'maps-sets',
      'error-handling',
    ],
  },
  {
    id: 'typescript',
    name: 'TypeScript',
    category: 'web',
    runner: 'browser-js',
    evaluation: 'function',
    monaco: 'typescript',
    extension: 'ts',
    judge0Id: 63,
    suggestedTopics: ['generics', 'type-narrowing', 'utility-types', 'discriminated-unions', 'classes', 'arrays'],
  },
  {
    id: 'react',
    name: 'React',
    category: 'web',
    runner: 'browser-react',
    evaluation: 'react',
    monaco: 'typescript',
    extension: 'tsx',
    suggestedTopics: [
      'state',
      'effects',
      'controlled-forms',
      'lists-keys',
      'custom-hooks',
      'context',
      'memoization',
      'async-ui',
    ],
  },
  {
    id: 'html',
    name: 'HTML',
    category: 'web',
    runner: 'browser-dom',
    evaluation: 'dom',
    monaco: 'html',
    extension: 'html',
    suggestedTopics: ['semantics', 'forms', 'accessibility', 'tables', 'media'],
  },
  {
    id: 'css',
    name: 'CSS',
    category: 'web',
    runner: 'browser-dom',
    evaluation: 'dom',
    monaco: 'css',
    extension: 'css',
    suggestedTopics: ['flexbox', 'grid', 'selectors', 'custom-properties', 'responsive', 'positioning'],
  },
  {
    id: 'python',
    name: 'Python',
    category: 'general',
    runner: 'browser-python',
    evaluation: 'function',
    monaco: 'python',
    extension: 'py',
    judge0Id: 71,
    suggestedTopics: ['lists', 'strings', 'dictionaries', 'recursion', 'comprehensions', 'classes', 'sorting'],
  },
  {
    id: 'sql',
    name: 'SQL',
    category: 'data',
    runner: 'browser-sql',
    evaluation: 'sql',
    monaco: 'sql',
    extension: 'sql',
    suggestedTopics: ['select', 'joins', 'aggregation', 'subqueries', 'window-functions', 'filtering'],
  },
  {
    id: 'java',
    name: 'Java',
    category: 'general',
    runner: 'remote',
    evaluation: 'stdio',
    monaco: 'java',
    extension: 'java',
    judge0Id: 62,
    suggestedTopics: ['arrays', 'strings', 'collections', 'recursion', 'oop'],
  },
  {
    id: 'cpp',
    name: 'C++',
    category: 'general',
    runner: 'remote',
    evaluation: 'stdio',
    monaco: 'cpp',
    extension: 'cpp',
    judge0Id: 54,
    suggestedTopics: ['arrays', 'strings', 'stl', 'recursion', 'pointers'],
  },
  {
    id: 'go',
    name: 'Go',
    category: 'general',
    runner: 'remote',
    evaluation: 'stdio',
    monaco: 'go',
    extension: 'go',
    judge0Id: 60,
    suggestedTopics: ['slices', 'maps', 'strings', 'structs', 'recursion'],
  },
] as const;

export const LANGUAGE_IDS = LANGUAGES.map((l) => l.id);

export function getLanguage(id: string): LanguageDefinition | undefined {
  return LANGUAGES.find((l) => l.id === id);
}

export function isBrowserRunner(runner: RunnerKind): boolean {
  return runner !== 'remote';
}

export function formatTopic(topic: string): string {
  return topic.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}
