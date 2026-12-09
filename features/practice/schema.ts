import { z } from 'zod';
import { RUN_STATUSES } from '@/lib/execution/types';
import { ResearchSummarySchema } from '@/lib/schemas/api';
import { DifficultySchema, PublicProblemSchema, SourceModeSchema } from '@/lib/schemas/problem';

export const PROBLEM_STATUSES = ['unseen', 'attempted', 'passed', 'failed', 'solved'] as const;
export type ProblemStatus = (typeof PROBLEM_STATUSES)[number];

export const ProblemSetSchema = z.object({
  id: z.string().max(60),
  name: z.string().max(120),
  createdAt: z.string().max(40),
  language: z.string().max(40),
  topic: z.string().max(60).optional(),
  difficulty: DifficultySchema,
  sourceMode: SourceModeSchema,
  sourceModeUsed: SourceModeSchema,
  provider: z.object({ id: z.string().max(40), model: z.string().max(120) }).optional(),
  problemIds: z.array(z.string().max(100)).max(40),
  warnings: z.array(z.string().max(1_000)).max(30),
  research: ResearchSummarySchema.optional(),
  saved: z.boolean().default(false),
});
export type ProblemSet = z.infer<typeof ProblemSetSchema>;

export const ProblemProgressSchema = z.object({
  status: z.enum(PROBLEM_STATUSES),
  bookmarked: z.boolean(),
  runs: z.number().int().min(0),
  submissions: z.number().int().min(0),
  attemptsToSolve: z.number().int().min(0).optional(),
  hintsUsed: z.number().int().min(0),
  solutionViewed: z.boolean(),
  lastActivityAt: z.string().max(40).optional(),
  solvedAt: z.string().max(40).optional(),
});
export type ProblemProgress = z.infer<typeof ProblemProgressSchema>;

export const AttemptSchema = z.object({
  id: z.string().max(60),
  problemId: z.string().max(100),
  language: z.string().max(40),
  topic: z.string().max(60),
  mode: z.enum(['visible', 'hidden']),
  status: z.enum(RUN_STATUSES),
  passed: z.number().int().min(0),
  failed: z.number().int().min(0),
  durationMs: z.number().optional(),
  createdAt: z.string().max(40),
});
export type Attempt = z.infer<typeof AttemptSchema>;

export const PracticeExportSchema = z.object({
  format: z.literal('codeforge-practice'),
  version: z.literal(1),
  exportedAt: z.string(),
  sets: z.array(ProblemSetSchema).max(200),
  problems: z.array(PublicProblemSchema).max(2_000),
  code: z.record(z.string().max(100), z.string().max(100_000)),
  progress: z.record(z.string().max(100), ProblemProgressSchema),
  attempts: z.array(AttemptSchema).max(5_000),
});
export type PracticeExport = z.infer<typeof PracticeExportSchema>;
