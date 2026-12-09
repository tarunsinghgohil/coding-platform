import { describe, expect, it } from 'vitest';
import type { Attempt, ProblemProgress } from '@/features/practice/schema';
import { overallStats, streaks, topicStats } from '@/features/progress/stats';

const attempt = (day: string, topic: string, status: Attempt['status'], problemId = 'p1'): Attempt => ({
  id: `${day}-${topic}-${Math.random()}`,
  problemId,
  language: 'javascript',
  topic,
  mode: 'visible',
  status,
  passed: status === 'passed' ? 3 : 1,
  failed: status === 'passed' ? 0 : 2,
  createdAt: `${day}T10:00:00.000Z`,
});

const progress = (p: Partial<ProblemProgress>): ProblemProgress => ({
  status: 'attempted',
  bookmarked: false,
  runs: 0,
  submissions: 0,
  hintsUsed: 0,
  solutionViewed: false,
  ...p,
});

describe('progress stats', () => {
  it('computes current and longest streaks', () => {
    const list = ['2026-10-01', '2026-10-02', '2026-10-04', '2026-10-05', '2026-10-06'].map((d) => attempt(d, 'arrays', 'failed'));
    expect(streaks(list, '2026-10-06T20:00:00Z')).toEqual({ current: 3, longest: 3, activeDays: 5 });
    expect(streaks(list, '2026-10-07T08:00:00Z').current).toBe(3);
    expect(streaks(list, '2026-10-09T08:00:00Z').current).toBe(0);
  });

  it('computes per-topic pass rate and median attempts to pass', () => {
    const list = [
      attempt('2026-10-01', 'arrays', 'failed', 'a'),
      attempt('2026-10-01', 'arrays', 'passed', 'a'),
      attempt('2026-10-02', 'arrays', 'passed', 'b'),
      attempt('2026-10-02', 'closures', 'failed', 'c'),
    ];
    const prog = { a: progress({ status: 'solved', attemptsToSolve: 2 }), b: progress({ status: 'solved', attemptsToSolve: 4 }), c: progress({}) };
    const topics = topicStats(list, prog);
    const arrays = topics.find((t) => t.topic === 'arrays');
    expect(arrays).toMatchObject({ attempts: 3, passes: 2, solved: 2, medianAttemptsToPass: 3 });
    expect(arrays?.passRate).toBeCloseTo(2 / 3);
    expect(overallStats(list, prog, '2026-10-02T12:00:00Z')).toMatchObject({ attempts: 4, solved: 2, started: 3, currentStreak: 2 });
  });
});
