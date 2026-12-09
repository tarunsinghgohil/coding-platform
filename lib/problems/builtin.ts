import 'server-only';
import { BUILTIN_PROBLEMS } from '@/content/problems';
import { AuthoredProblemSchema, type Difficulty, type ParsedAuthoredProblem, type PublicProblem } from '@/lib/schemas/problem';
import { toPublicProblem } from './publish';

let parsed: ParsedAuthoredProblem[] | undefined;

export function builtinProblems(): ParsedAuthoredProblem[] {
  parsed ??= BUILTIN_PROBLEMS.map((p) => AuthoredProblemSchema.parse(p));
  return parsed;
}

export function builtinProblemById(id: string): ParsedAuthoredProblem | undefined {
  return builtinProblems().find((p) => p.id === id);
}

export interface BuiltinQuery {
  language: string;
  topic?: string;
  difficulty: Difficulty;
  count: number;
  excludeIds?: string[];
}

const DIFF_ORDER: Difficulty[] = ['easy', 'medium', 'hard'];

/**
 * Pick built-in problems for a filter. Exact matches come first, then the same topic at
 * other difficulties, then other topics, so a request always returns something useful.
 * Problems the learner has already received are used last.
 */
export function selectBuiltin(query: BuiltinQuery): { problems: PublicProblem[]; exactMatches: number } {
  const exclude = new Set(query.excludeIds ?? []);
  const pool = builtinProblems().filter((p) => p.language === query.language);
  const topicMatch = (p: ParsedAuthoredProblem) => !query.topic || p.topics.includes(query.topic);
  const distance = (p: ParsedAuthoredProblem) => Math.abs(DIFF_ORDER.indexOf(p.difficulty) - DIFF_ORDER.indexOf(query.difficulty));
  const score = (p: ParsedAuthoredProblem) => (topicMatch(p) ? 0 : 10) + distance(p) * 2 + (exclude.has(p.id) ? 100 : 0);
  const ranked = [...pool].sort((a, b) => score(a) - score(b) || a.id.localeCompare(b.id));
  const chosen = ranked.slice(0, query.count);
  return {
    problems: chosen.map((p) => toPublicProblem(p, { sourceMode: 'builtin', verification: 'canonical' })),
    exactMatches: chosen.filter((p) => topicMatch(p) && p.difficulty === query.difficulty).length,
  };
}

export function builtinTopics(): Record<string, string[]> {
  const out: Record<string, Set<string>> = {};
  for (const p of builtinProblems()) {
    (out[p.language] ??= new Set()).add(p.topics[0] ?? 'general');
  }
  return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, Array.from(v).sort()]));
}
