import { z } from 'zod';
import { NormalizedExecutionResultSchema } from '@/lib/execution/types';
import { PublicProblemSchema } from '@/lib/schemas/problem';

/** Response schemas used only by the client (server routes share the request schemas). */
export const ExecuteResponseSchema = z.object({ requestId: z.string(), result: NormalizedExecutionResultSchema });

export const RegenerateResponseSchema = z.object({
  requestId: z.string(),
  problem: PublicProblemSchema,
  warnings: z.array(z.string()),
});

export const HealthResponseSchema = z.object({
  requestId: z.string(),
  status: z.string(),
  features: z.object({ builtinProblems: z.boolean(), remoteExecution: z.boolean() }),
});
