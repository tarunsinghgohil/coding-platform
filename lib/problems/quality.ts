import { getLanguage } from '@/lib/languages';
import type { ParsedAuthoredProblem, TestCase } from '@/lib/schemas/problem';

/**
 * Static (non-executing) quality gates from docs/13-TESTING.md.
 * Dynamic gates (canonical solution passes all tests) run where execution is allowed:
 * Judge0 on the server, the sandboxed runner in the browser, and the repository test suite.
 */
export interface QualityIssue {
  severity: 'error' | 'warning';
  message: string;
}

const MIN_VISIBLE_TESTS = 3;
const MIN_HIDDEN_TESTS_FUNCTION = 5;
const MIN_HIDDEN_TESTS_OTHER = 2;

/** Names of well-known proprietary/named interview problems. Used as an originality warning signal. */
const KNOWN_NAMED_PROBLEMS = [
  'two sum',
  'three sum',
  '3sum',
  'add two numbers',
  'longest substring without repeating characters',
  'median of two sorted arrays',
  'longest palindromic substring',
  'zigzag conversion',
  'container with most water',
  'trapping rain water',
  'merge k sorted lists',
  'valid parentheses',
  'climbing stairs',
  'best time to buy and sell stock',
  'lru cache',
  'word ladder',
  'n-queens',
  'regular expression matching',
  'house robber',
  'coin change',
  'number of islands',
  'course schedule',
  'reverse linked list',
  'invert binary tree',
  'fizzbuzz',
];

export function normalizeTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function looksLikeNamedProblem(title: string): boolean {
  const norm = normalizeTitle(title);
  return KNOWN_NAMED_PROBLEMS.some((known) => norm === known || norm.startsWith(`${known} `));
}

function testFieldIssues(problem: ParsedAuthoredProblem, test: TestCase, label: string): string[] {
  const issues: string[] = [];
  const kind = problem.evaluation.kind;
  if ((kind === 'function' || kind === 'dom' || kind === 'react') && !test.call?.trim()) {
    issues.push(`${label} "${test.id}" is missing "call"`);
  }
  if (kind === 'stdio' && test.stdin === undefined) {
    issues.push(`${label} "${test.id}" is missing "stdin"`);
  }
  if (kind !== 'stdio') {
    try {
      const parsed: unknown = JSON.parse(test.expected);
      if (kind === 'sql' && !(Array.isArray(parsed) && parsed.every(Array.isArray))) {
        issues.push(`${label} "${test.id}" expected must be a JSON array of row arrays`);
      }
    } catch {
      issues.push(`${label} "${test.id}" expected is not valid JSON`);
    }
  }
  return issues;
}

export function checkProblemQuality(problem: ParsedAuthoredProblem): QualityIssue[] {
  const issues: QualityIssue[] = [];
  const error = (message: string) => issues.push({ severity: 'error', message });
  const warn = (message: string) => issues.push({ severity: 'warning', message });

  const language = getLanguage(problem.language);
  if (!language) {
    warn(`Unknown language "${problem.language}"; execution may be unavailable`);
  } else if (language.evaluation !== problem.evaluation.kind) {
    error(`Evaluation kind "${problem.evaluation.kind}" does not match ${language.name} (expected "${language.evaluation}")`);
  }

  if (problem.visibleTests.length < MIN_VISIBLE_TESTS) {
    error(`Needs at least ${MIN_VISIBLE_TESTS} visible tests (has ${problem.visibleTests.length})`);
  }
  const minHidden = problem.evaluation.kind === 'function' ? MIN_HIDDEN_TESTS_FUNCTION : MIN_HIDDEN_TESTS_OTHER;
  if (problem.hiddenTests.length < minHidden) {
    error(`Needs at least ${minHidden} hidden tests (has ${problem.hiddenTests.length})`);
  }

  const allTests = [...problem.visibleTests, ...problem.hiddenTests];
  const ids = new Set<string>();
  const signatures = new Set<string>();
  for (const [index, test] of allTests.entries()) {
    const label = index < problem.visibleTests.length ? 'Visible test' : 'Hidden test';
    if (ids.has(test.id)) error(`Duplicate test id "${test.id}"`);
    ids.add(test.id);
    const signature = JSON.stringify([test.call?.trim(), test.setupSql?.trim(), test.stdin, test.expected.trim()]);
    if (signatures.has(signature)) error(`Duplicate test "${test.id}"`);
    signatures.add(signature);
    for (const message of testFieldIssues(problem, test, label)) error(message);
  }

  if (problem.evaluation.kind === 'function') {
    const entry = problem.evaluation.entryPoint;
    if (!problem.starterCode.includes(entry)) warn(`Starter code does not mention entry point "${entry}"`);
    if (!problem.solution.code.includes(entry)) error(`Solution does not define entry point "${entry}"`);
  }
  if (problem.evaluation.kind === 'react' && !problem.solution.code.includes(problem.evaluation.component)) {
    error(`Solution does not define component "${problem.evaluation.component}"`);
  }

  if (problem.solution.code.trim() === problem.starterCode.trim()) {
    error('Starter code is identical to the solution');
  }
  if (looksLikeNamedProblem(problem.title)) {
    warn(`Title "${problem.title}" resembles a well-known named problem; write an original scenario`);
  }
  const lowerHints = problem.hints.map((h) => h.toLowerCase());
  if (lowerHints.some((h) => h.length > 0 && problem.solution.code.length > 40 && h.includes(problem.solution.code.trim().slice(0, 40).toLowerCase()))) {
    warn('A hint appears to contain the solution code');
  }
  return issues;
}

export function hasBlockingIssues(issues: QualityIssue[]): boolean {
  return issues.some((i) => i.severity === 'error');
}
