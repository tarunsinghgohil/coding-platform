import { randomBytes } from 'node:crypto';
import type { LanguageDefinition } from '@/lib/languages';
import { describeZodError } from '@/lib/ai/json';
import { AuthoredProblemSchema, type Citation, type Difficulty, type ParsedAuthoredProblem } from '@/lib/schemas/problem';
import { checkProblemQuality, hasBlockingIssues } from './quality';

/**
 * Turn one raw model-authored problem into a validated `ParsedAuthoredProblem`.
 * Only whitelisted fields are copied; everything else the model returned is dropped.
 */
type Raw = Record<string, unknown>;

const asRecord = (v: unknown): Raw => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Raw) : {});
const asArray = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const asString = (v: unknown): string | undefined => (typeof v === 'string' ? v : typeof v === 'number' ? String(v) : undefined);
const strings = (v: unknown, max: number) => asArray(v).map(asString).filter((s): s is string => Boolean(s && s.trim())).slice(0, max);

export function slugify(text: string, max = 48): string {
  return (
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, max)
      .replace(/-+$/g, '') || 'problem'
  );
}

function normalizeTests(raw: unknown, prefix: 'v' | 'h', max: number) {
  return asArray(raw)
    .slice(0, max)
    .map((t, i) => {
      const r = asRecord(t);
      const expected = r.expected;
      return {
        id: `${prefix}${i + 1}`,
        description: (asString(r.description) ?? `${prefix === 'v' ? 'Visible' : 'Hidden'} test ${i + 1}`).slice(0, 200),
        ...(asString(r.call) !== undefined ? { call: asString(r.call) } : {}),
        ...(asString(r.setupSql) !== undefined ? { setupSql: asString(r.setupSql) } : {}),
        ...(asString(r.stdin) !== undefined ? { stdin: asString(r.stdin) } : {}),
        expected: typeof expected === 'string' ? expected : JSON.stringify(expected ?? null),
      };
    });
}

function normalizeEvaluation(raw: unknown, language: LanguageDefinition) {
  const r = asRecord(raw);
  switch (language.evaluation) {
    case 'function':
      return {
        kind: 'function' as const,
        entryPoint: asString(r.entryPoint) ?? '',
        comparator: r.comparator === 'unorderedArray' ? ('unorderedArray' as const) : ('deepEqual' as const),
      };
    case 'sql':
      return { kind: 'sql' as const, schemaSql: asString(r.schemaSql) ?? '', orderMatters: r.orderMatters === true };
    case 'dom':
      return { kind: 'dom' as const, ...(asString(r.fixtureHtml) ? { fixtureHtml: asString(r.fixtureHtml) } : {}) };
    case 'react':
      return { kind: 'react' as const, component: asString(r.component) ?? '' };
    case 'stdio':
      return { kind: 'stdio' as const };
  }
}

export type NormalizeResult = { ok: true; problem: ParsedAuthoredProblem; warnings: string[] } | { ok: false; reason: string };

export function normalizeGeneratedProblem(
  raw: unknown,
  ctx: { language: LanguageDefinition; difficulty: Difficulty; topic?: string; sources: Citation[] },
): NormalizeResult {
  const r = asRecord(raw);
  const title = (asString(r.title) ?? '').trim();
  const sourceRefs = asArray(r.sourceRefs).filter((n): n is number => typeof n === 'number' && Number.isInteger(n));
  const citations = Array.from(new Set(sourceRefs))
    .map((n) => ctx.sources[n - 1])
    .filter((c): c is Citation => Boolean(c))
    .slice(0, 10);
  const topics = strings(r.topics, 10).map((t) => slugify(t, 60));
  if (ctx.topic && !topics.includes(ctx.topic)) topics.unshift(ctx.topic);

  const solution = asRecord(r.solution);
  const candidate = {
    id: `${ctx.language.id}-${slugify(title)}-${randomBytes(3).toString('hex')}`,
    title,
    language: ctx.language.id,
    topics: topics.length ? topics.slice(0, 10) : ['general'],
    difficulty: ctx.difficulty,
    statement: asString(r.statement) ?? '',
    objectives: strings(r.objectives, 8),
    ...(asString(r.inputOutput) ? { inputOutput: asString(r.inputOutput)?.slice(0, 3_000) } : {}),
    constraints: strings(r.constraints, 20).map((c) => c.slice(0, 500)),
    examples: asArray(r.examples)
      .slice(0, 8)
      .map((e) => {
        const x = asRecord(e);
        return {
          input: (asString(x.input) ?? '').slice(0, 2_000),
          output: (asString(x.output) ?? '').slice(0, 2_000),
          ...(asString(x.explanation) ? { explanation: asString(x.explanation)?.slice(0, 1_000) } : {}),
        };
      }),
    starterCode: asString(r.starterCode) ?? '',
    evaluation: normalizeEvaluation(r.evaluation, ctx.language),
    visibleTests: normalizeTests(r.visibleTests, 'v', 20),
    hiddenTests: normalizeTests(r.hiddenTests, 'h', 40),
    hints: strings(r.hints, 5).map((h) => h.slice(0, 1_000)),
    solution: {
      code: asString(solution.code) ?? '',
      explanation: asString(solution.explanation) ?? 'See the canonical solution.',
      complexity: asString(solution.complexity) ?? 'Not specified',
    },
    commonMistakes: strings(r.commonMistakes, 8).map((m) => m.slice(0, 500)),
    estimatedMinutes: Math.min(240, Math.max(1, Math.round(Number(r.estimatedMinutes) || 15))),
    citations,
  };

  const parsed = AuthoredProblemSchema.safeParse(candidate);
  if (!parsed.success) return { ok: false, reason: `"${title || 'untitled'}": ${describeZodError(parsed.error, 4)}` };
  const issues = checkProblemQuality(parsed.data);
  if (hasBlockingIssues(issues)) {
    return {
      ok: false,
      reason: `"${title}": ${issues
        .filter((i) => i.severity === 'error')
        .map((i) => i.message)
        .join('; ')}`,
    };
  }
  return { ok: true, problem: parsed.data, warnings: issues.map((i) => `"${title}": ${i.message}`) };
}
