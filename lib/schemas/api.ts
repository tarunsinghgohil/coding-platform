import { z } from 'zod';
import { PROVIDER_IDS } from '@/lib/ai/catalog';
import {
  CitationSchema,
  DifficultySchema,
  EvaluationSchema,
  PublicProblemSchema,
  SkillSlugSchema,
  SolutionSchema,
  SourceModeSchema,
  TestCaseSchema,
  TopicSlugSchema,
} from './problem';
import { NormalizedExecutionResultSchema } from '@/lib/execution/types';

const DomainSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^(?!-)[a-z0-9-]+(\.[a-z0-9-]+)+$/, 'Use a bare domain such as developer.mozilla.org');

export const ModelIdSchema = z
  .string()
  .trim()
  .min(1, 'Model is required')
  .max(120)
  .regex(/^[A-Za-z0-9._:/@-]+$/, 'Model id contains unsupported characters');

/** Provider settings sent with a single request. The key is used in memory only and never stored. */
export const ProviderRequestSchema = z.strictObject({
  id: z.enum(PROVIDER_IDS),
  model: ModelIdSchema,
  apiKey: z.string().trim().max(400).optional(),
  baseUrl: z.string().trim().max(500).optional(),
});
export type ProviderRequest = z.infer<typeof ProviderRequestSchema>;

export const GenerateRequestSchema = z.strictObject({
  language: SkillSlugSchema,
  topic: TopicSlugSchema.optional(),
  difficulty: DifficultySchema,
  count: z.number().int().min(1).max(20).default(10),
  sourceMode: SourceModeSchema,
  provider: ProviderRequestSchema.optional(),
  fallbackProvider: ProviderRequestSchema.optional(),
  fallbackToBuiltin: z.boolean().default(false),
  preferences: z
    .strictObject({
      includeHints: z.boolean().default(true),
      /** Research the curated documentation catalog (lib/ai/source-domains.ts) for this skill. */
      useCuratedSources: z.boolean().default(true),
      /** Extra learner-chosen domains, searched before the curated ones. */
      webDomains: z.array(DomainSchema).max(50).default([]),
      excludeDomains: z.array(DomainSchema).max(50).default([]),
    })
    .default({ includeHints: true, useCuratedSources: true, webDomains: [], excludeDomains: [] }),
  excludeTitles: z.array(z.string().max(200)).max(100).default([]),
  excludeIds: z.array(z.string().max(100)).max(500).default([]),
});
export type GenerateRequest = z.input<typeof GenerateRequestSchema>;
export type ParsedGenerateRequest = z.output<typeof GenerateRequestSchema>;

export const ResearchSummarySchema = z.strictObject({
  queries: z.array(z.string().max(300)).max(20),
  sources: z.array(CitationSchema).max(30),
  searchSuggestionsHtml: z.string().max(30_000).optional(),
});
export type ResearchSummary = z.infer<typeof ResearchSummarySchema>;

export const GenerateResponseSchema = z.object({
  requestId: z.string(),
  problems: z.array(PublicProblemSchema),
  sourceModeUsed: SourceModeSchema,
  providerUsed: z.object({ id: z.string(), model: z.string() }).optional(),
  warnings: z.array(z.string()),
  research: ResearchSummarySchema.optional(),
});
export type GenerateResponse = z.infer<typeof GenerateResponseSchema>;

/** Public problem context sent to tutor / regenerate endpoints (never hidden tests). */
export const ProblemContextSchema = z.strictObject({
  id: z.string().max(100),
  title: z.string().max(200),
  language: SkillSlugSchema,
  topics: z.array(z.string().max(60)).max(10),
  difficulty: DifficultySchema,
  statement: z.string().max(20_000),
  starterCode: z.string().max(50_000).optional(),
  evaluationKind: z.enum(['function', 'sql', 'dom', 'react', 'stdio']),
});
export type ProblemContext = z.infer<typeof ProblemContextSchema>;

export const RegenerateRequestSchema = z.strictObject({
  problem: ProblemContextSchema,
  feedback: z.string().trim().min(3).max(1_000),
  preserve: z.array(z.enum(['language', 'topic', 'difficulty'])).max(3).default(['language', 'topic']),
  difficulty: DifficultySchema.optional(),
  sourceMode: SourceModeSchema.exclude(['builtin']),
  provider: ProviderRequestSchema,
});
export type RegenerateRequest = z.input<typeof RegenerateRequestSchema>;

export const ValidateRequestSchema = z.strictObject({ problem: z.unknown() });

export const ExecuteRequestSchema = z.strictObject({
  language: SkillSlugSchema,
  mode: z.literal('visible'),
  sourceCode: z.string().max(100_000),
  evaluation: EvaluationSchema,
  testCases: z.array(TestCaseSchema).min(1).max(20),
  limits: z
    .strictObject({
      timeoutMs: z.number().int().min(500).max(10_000).default(3_000),
      memoryMb: z.number().int().min(32).max(512).default(128),
    })
    .default({ timeoutMs: 3_000, memoryMb: 128 }),
});
export type ExecuteRequest = z.input<typeof ExecuteRequestSchema>;

export const SubmitRequestSchema = z.strictObject({
  problemId: z.string().max(100),
  language: SkillSlugSchema,
  sourceCode: z.string().max(100_000),
  evaluation: EvaluationSchema,
  sealed: z.string().min(1).max(400_000),
});
export type SubmitRequest = z.input<typeof SubmitRequestSchema>;

export const SubmitResponseSchema = z.discriminatedUnion('evaluationMode', [
  z.object({ requestId: z.string(), evaluationMode: z.literal('server'), result: NormalizedExecutionResultSchema }),
  z.object({ requestId: z.string(), evaluationMode: z.literal('local'), hiddenTests: z.array(TestCaseSchema) }),
]);
export type SubmitResponse = z.infer<typeof SubmitResponseSchema>;

export const SolutionRequestSchema = z.strictObject({
  problemId: z.string().max(100),
  sealed: z.string().min(1).max(400_000),
});
export const SolutionResponseSchema = z.object({ requestId: z.string(), solution: SolutionSchema });

const TutorBase = {
  provider: ProviderRequestSchema,
  problem: ProblemContextSchema,
  code: z.string().max(50_000),
};

export const HintRequestSchema = z.strictObject({
  ...TutorBase,
  level: z.number().int().min(1).max(3),
  previousHints: z.array(z.string().max(2_000)).max(5).default([]),
});
export type HintRequest = z.input<typeof HintRequestSchema>;
export const HintResponseSchema = z.object({ requestId: z.string(), hint: z.string(), level: z.number() });

export const RunSummarySchema = z.strictObject({
  passed: z.number().int().min(0),
  failed: z.number().int().min(0),
  failures: z
    .array(
      z.strictObject({
        description: z.string().max(200),
        message: z.string().max(1_000).optional(),
        expected: z.string().max(1_000).optional(),
        actual: z.string().max(1_000).optional(),
      }),
    )
    .max(10),
});

export const ReviewRequestSchema = z.strictObject({
  ...TutorBase,
  focus: z.enum(['review', 'optimize']).default('review'),
  lastRun: RunSummarySchema.optional(),
});
export type ReviewRequest = z.input<typeof ReviewRequestSchema>;

export const ReviewIssueSchema = z.object({
  severity: z.enum(['info', 'warning', 'error']).catch('info'),
  line: z.number().int().positive().optional().catch(undefined),
  message: z.string().min(1).max(2_000),
  suggestion: z.string().max(2_000).optional(),
});
export const ReviewResultSchema = z.object({
  summary: z.string().min(1).max(4_000),
  strengths: z.array(z.string().max(1_000)).max(8).default([]),
  issues: z.array(ReviewIssueSchema).max(15).default([]),
  complexity: z.string().max(500).optional(),
});
export type ReviewResult = z.infer<typeof ReviewResultSchema>;
export const ReviewResponseSchema = ReviewResultSchema.extend({ requestId: z.string() });

export const ExplainRequestSchema = z.strictObject({
  ...TutorBase,
  question: z.string().trim().max(1_000).optional(),
});
export type ExplainRequest = z.input<typeof ExplainRequestSchema>;
export const ExplainResultSchema = z.object({
  explanation: z.string().min(1).max(8_000),
  keyConcepts: z.array(z.string().max(300)).max(8).default([]),
});
export const ExplainResponseSchema = ExplainResultSchema.extend({ requestId: z.string() });

export const ProviderTestRequestSchema = z.strictObject({ provider: ProviderRequestSchema });
export const ProviderTestResponseSchema = z.object({ requestId: z.string(), ok: z.boolean(), model: z.string(), message: z.string() });

export const ProvidersResponseSchema = z.object({
  requestId: z.string(),
  providers: z.array(
    z.object({
      id: z.enum(PROVIDER_IDS),
      serverKeyAvailable: z.boolean(),
    }),
  ),
  execution: z.object({ judge0: z.boolean() }),
});
export type ProvidersResponse = z.infer<typeof ProvidersResponseSchema>;

export const ApiErrorSchema = z.object({
  error: z.object({ code: z.string(), message: z.string(), requestId: z.string().optional() }),
});
