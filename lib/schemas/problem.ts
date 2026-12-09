import { z } from 'zod';

export const DIFFICULTIES = ['easy', 'medium', 'hard'] as const;
export const DifficultySchema = z.enum(DIFFICULTIES);
export type Difficulty = z.infer<typeof DifficultySchema>;

export const SOURCE_MODES = ['builtin', 'ai-generated', 'web-grounded', 'hybrid'] as const;
export const SourceModeSchema = z.enum(SOURCE_MODES);
export type SourceMode = z.infer<typeof SourceModeSchema>;

/** Skill slugs are open-ended so new skills can be added without UI changes. */
export const SkillSlugSchema = z
  .string()
  .min(1)
  .max(40)
  .regex(/^[a-z0-9][a-z0-9+#.-]*$/, 'Use a lowercase slug such as "javascript"');

export const TopicSlugSchema = z
  .string()
  .trim()
  .min(1)
  .max(60)
  .transform((s) => s.toLowerCase().replace(/[^a-z0-9+#.]+/g, '-').replace(/^-+|-+$/g, ''))
  .pipe(z.string().min(1));

const shortText = z.string().trim().min(1).max(500);
const code = z.string().max(50_000);

/**
 * A single test case. Which fields are used depends on the problem's evaluation kind:
 *  - function / dom / react: `call` (code producing a value) + `expected` (JSON)
 *  - sql: optional `setupSql` + `expected` (JSON array of row arrays)
 *  - stdio: `stdin` + `expected` (raw stdout text)
 */
export const TestCaseSchema = z.strictObject({
  id: z.string().trim().min(1).max(60),
  description: z.string().trim().min(1).max(200),
  call: z.string().max(5_000).optional(),
  setupSql: z.string().max(20_000).optional(),
  stdin: z.string().max(20_000).optional(),
  expected: z.string().max(20_000),
});
export type TestCase = z.infer<typeof TestCaseSchema>;

export const ComparatorSchema = z.enum(['deepEqual', 'unorderedArray']);

export const EvaluationSchema = z.discriminatedUnion('kind', [
  z.strictObject({
    kind: z.literal('function'),
    /** Name of the function / class / factory the tests exercise. */
    entryPoint: z.string().trim().min(1).max(80),
    comparator: ComparatorSchema.default('deepEqual'),
  }),
  z.strictObject({
    kind: z.literal('sql'),
    /** DDL + seed data executed before every test. */
    schemaSql: z.string().min(1).max(20_000),
    orderMatters: z.boolean().default(false),
  }),
  z.strictObject({
    kind: z.literal('dom'),
    /** For CSS problems: fixed markup the learner styles. Omit for HTML problems. */
    fixtureHtml: z.string().max(20_000).optional(),
  }),
  z.strictObject({
    kind: z.literal('react'),
    /** Component name the tests render and the preview mounts. */
    component: z.string().trim().min(1).max(80),
  }),
  z.strictObject({
    kind: z.literal('stdio'),
  }),
]);
export type Evaluation = z.infer<typeof EvaluationSchema>;

export const ExampleSchema = z.strictObject({
  input: z.string().max(2_000),
  output: z.string().max(2_000),
  explanation: z.string().max(1_000).optional(),
});
export type Example = z.infer<typeof ExampleSchema>;

export const CitationSchema = z.strictObject({
  title: z.string().trim().min(1).max(300),
  url: z
    .url({ protocol: /^https?$/ })
    .max(2_000),
  domain: z.string().max(200).optional(),
});
export type Citation = z.infer<typeof CitationSchema>;

export const SolutionSchema = z.strictObject({
  code,
  explanation: z.string().min(1).max(10_000),
  complexity: z.string().min(1).max(300),
});
export type Solution = z.infer<typeof SolutionSchema>;

/** Fields shared by authored (fixture / model output) and public problems. */
const problemCore = {
  id: z.string().trim().min(1).max(100),
  title: z.string().trim().min(3).max(200),
  language: SkillSlugSchema,
  topics: z.array(z.string().trim().min(1).max(60)).min(1).max(10),
  difficulty: DifficultySchema,
  statement: z.string().min(20).max(20_000),
  objectives: z.array(shortText).min(1).max(8),
  inputOutput: z.string().max(3_000).optional(),
  constraints: z.array(shortText).max(20),
  examples: z.array(ExampleSchema).min(2).max(8),
  starterCode: code,
  evaluation: EvaluationSchema,
  visibleTests: z.array(TestCaseSchema).min(1).max(20),
  hints: z.array(z.string().trim().min(1).max(1_000)).max(5),
  commonMistakes: z.array(shortText).max(8),
  estimatedMinutes: z.number().int().min(1).max(240),
};

/** Problem with every field, including protected material. Used by fixtures and the generator. */
export const AuthoredProblemSchema = z.strictObject({
  ...problemCore,
  hiddenTests: z.array(TestCaseSchema).min(1).max(40),
  solution: SolutionSchema,
  citations: z.array(CitationSchema).max(10).default([]),
});
export type AuthoredProblem = z.input<typeof AuthoredProblemSchema>;
export type ParsedAuthoredProblem = z.output<typeof AuthoredProblemSchema>;

export const VerificationSchema = z.enum(['canonical', 'verified', 'unverified']);
export type Verification = z.infer<typeof VerificationSchema>;

/** What the browser receives. Hidden tests and the solution live only inside `sealed`. */
export const PublicProblemSchema = z.strictObject({
  ...problemCore,
  hiddenTestCount: z.number().int().min(0).max(40),
  citations: z.array(CitationSchema).max(10),
  sourceMode: SourceModeSchema,
  provider: z.strictObject({ id: z.string().max(40), model: z.string().max(120) }).optional(),
  verification: VerificationSchema,
  sealed: z.string().min(1).max(400_000),
  createdAt: z.string().max(40),
});
export type PublicProblem = z.infer<typeof PublicProblemSchema>;

/** Contents of the sealed token. */
export const ProtectedMaterialSchema = z.strictObject({
  v: z.literal(1),
  problemId: z.string(),
  hiddenTests: z.array(TestCaseSchema),
  solution: SolutionSchema,
});
export type ProtectedMaterial = z.infer<typeof ProtectedMaterialSchema>;

export function testsAreFunctionStyle(evaluation: Evaluation): boolean {
  return evaluation.kind === 'function';
}
