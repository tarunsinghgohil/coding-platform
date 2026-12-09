import type { AuthoredProblem } from '@/lib/schemas/problem';

/** Identity helper that gives fixture files full type checking. */
export function defineProblems(problems: AuthoredProblem[]): AuthoredProblem[] {
  return problems;
}
