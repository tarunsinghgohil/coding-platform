import type { Attempt, ProblemProgress } from '@/features/practice/schema';

export interface TopicStats {
  key: string;
  language: string;
  topic: string;
  attempts: number;
  passes: number;
  passRate: number;
  medianAttemptsToPass: number | null;
  solved: number;
  lastPracticed: string;
}

export interface OverallStats {
  attempts: number;
  passRate: number;
  solved: number;
  started: number;
  currentStreak: number;
  longestStreak: number;
  activeDays: number;
}

function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? (sorted[mid] as number) : ((sorted[mid - 1] as number) + (sorted[mid] as number)) / 2;
}

const dayKey = (iso: string) => iso.slice(0, 10);

function previousDay(day: string): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

/** Streaks are counted in UTC calendar days with at least one run or submission. */
export function streaks(attempts: Attempt[], today = new Date().toISOString()): { current: number; longest: number; activeDays: number } {
  const days = Array.from(new Set(attempts.map((a) => dayKey(a.createdAt)))).sort();
  let longest = 0;
  let run = 0;
  let prev: string | undefined;
  for (const day of days) {
    run = prev && previousDay(day) === prev ? run + 1 : 1;
    longest = Math.max(longest, run);
    prev = day;
  }
  const set = new Set(days);
  let cursor = dayKey(today);
  if (!set.has(cursor)) cursor = previousDay(cursor); // today not practised yet: streak still counts until tomorrow
  let current = 0;
  while (set.has(cursor)) {
    current += 1;
    cursor = previousDay(cursor);
  }
  return { current, longest, activeDays: days.length };
}

export function overallStats(attempts: Attempt[], progress: Record<string, ProblemProgress>, today?: string): OverallStats {
  const passes = attempts.filter((a) => a.status === 'passed').length;
  const values = Object.values(progress);
  const s = streaks(attempts, today);
  return {
    attempts: attempts.length,
    passRate: attempts.length ? passes / attempts.length : 0,
    solved: values.filter((p) => p.status === 'solved').length,
    started: values.filter((p) => p.status !== 'unseen').length,
    currentStreak: s.current,
    longestStreak: s.longest,
    activeDays: s.activeDays,
  };
}

/** Per-topic mastery (docs/01 "Progress model"). */
export function topicStats(attempts: Attempt[], progress: Record<string, ProblemProgress>): TopicStats[] {
  const groups = new Map<string, Attempt[]>();
  for (const a of attempts) {
    const key = `${a.language}:${a.topic}`;
    groups.set(key, [...(groups.get(key) ?? []), a]);
  }
  const out: TopicStats[] = [];
  for (const [key, list] of groups) {
    const [language = '', topic = ''] = key.split(':');
    const problemIds = new Set(list.map((a) => a.problemId));
    const solvedProgress = Array.from(problemIds)
      .map((id) => progress[id])
      .filter((p): p is ProblemProgress => p?.status === 'solved');
    const passes = list.filter((a) => a.status === 'passed').length;
    out.push({
      key,
      language,
      topic,
      attempts: list.length,
      passes,
      passRate: list.length ? passes / list.length : 0,
      medianAttemptsToPass: median(solvedProgress.map((p) => p.attemptsToSolve).filter((n): n is number => typeof n === 'number')),
      solved: solvedProgress.length,
      lastPracticed: list.reduce((latest, a) => (a.createdAt > latest ? a.createdAt : latest), ''),
    });
  }
  return out.sort((a, b) => b.lastPracticed.localeCompare(a.lastPracticed));
}
