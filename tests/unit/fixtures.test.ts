import { describe, expect, it } from 'vitest';
import { BUILTIN_PROBLEMS } from '@/content/problems';
import { checkProblemQuality } from '@/lib/problems/quality';
import { AuthoredProblemSchema, type ParsedAuthoredProblem } from '@/lib/schemas/problem';
import { pythonAvailable, runJsTests, runPythonTests, runSqlTests, type NodeTestOutcome } from '../helpers/node-runner';

const parsed: ParsedAuthoredProblem[] = BUILTIN_PROBLEMS.map((p) => AuthoredProblemSchema.parse(p));
const hasPython = pythonAvailable();

async function runAll(problem: ParsedAuthoredProblem, code: string): Promise<NodeTestOutcome[] | null> {
  const tests = [...problem.visibleTests, ...problem.hiddenTests];
  const ev = problem.evaluation;
  if (ev.kind === 'function' && (problem.language === 'javascript' || problem.language === 'typescript')) {
    return runJsTests(problem.language, code, tests, ev);
  }
  if (ev.kind === 'function' && problem.language === 'python') {
    return hasPython ? runPythonTests(code, tests, ev) : null;
  }
  if (ev.kind === 'sql') return runSqlTests(code, tests, ev);
  return null; // DOM / React fixtures are verified in the browser e2e suite.
}

describe('built-in problem bank', () => {
  it('has unique ids', () => {
    const ids = parsed.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  for (const problem of parsed) {
    describe(`${problem.language}/${problem.id}`, () => {
      it('passes static quality gates', () => {
        const blocking = checkProblemQuality(problem).filter((i) => i.severity === 'error');
        expect(blocking).toEqual([]);
      });

      it('canonical solution passes every test', async () => {
        const outcomes = await runAll(problem, problem.solution.code);
        if (!outcomes) return;
        expect(outcomes.filter((o) => !o.passed)).toEqual([]);
      });

      it('starter code does not already pass the hidden tests', async () => {
        const outcomes = await runAll(problem, problem.starterCode);
        if (!outcomes) return;
        expect(outcomes.some((o) => !o.passed)).toBe(true);
      });
    });
  }
});
