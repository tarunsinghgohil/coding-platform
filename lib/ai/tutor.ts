import 'server-only';
import { z } from 'zod';
import type { ExplainRequestSchema, HintRequestSchema, ReviewRequestSchema } from '@/lib/schemas/api';
import { ExplainResultSchema, ReviewResultSchema } from '@/lib/schemas/api';
import { isAppError } from '@/lib/security/errors';
import { parseModelJson } from './json';
import { explainPrompt, hintPrompt, reviewPrompt, TUTOR_SYSTEM } from './prompts';
import { resolveProvider } from './registry';

type AddSecret = (s: string | undefined) => void;
const TUTOR_TIMEOUT_MS = 60_000;

async function ask<S extends z.ZodType>(
  providerReq: z.output<typeof HintRequestSchema>['provider'],
  prompt: string,
  schema: S,
  addSecret: AddSecret,
  maxOutputTokens: number,
): Promise<z.output<S>> {
  const { adapter, config } = await resolveProvider(providerReq, addSecret);
  const call = () => adapter.complete(config, { system: TUTOR_SYSTEM, prompt, json: true, maxOutputTokens, timeoutMs: TUTOR_TIMEOUT_MS });
  try {
    return parseModelJson((await call()).text, schema);
  } catch (error) {
    if (isAppError(error) && error.retryable) return parseModelJson((await call()).text, schema);
    throw error;
  }
}

/** Remove long code blocks so a hint can never become a full solution. */
export function enforceHintPolicy(hint: string, level: number): string {
  const maxLines = level >= 3 ? 6 : level === 2 ? 2 : 0;
  return hint.replace(/```[\w-]*\n([\s\S]*?)```/g, (block, body: string) => {
    const lines = body.split('\n').filter((l) => l.trim()).length;
    if (lines <= maxLines) return block;
    return '_(code omitted — try writing this part yourself)_';
  });
}

const HintResultSchema = z.object({ hint: z.string().min(1).max(4_000) });

export async function generateHint(input: z.output<typeof HintRequestSchema>, addSecret: AddSecret) {
  const result = await ask(input.provider, hintPrompt(input.problem, input.code, input.level, input.previousHints), HintResultSchema, addSecret, 2_500);
  return { hint: enforceHintPolicy(result.hint, input.level), level: input.level };
}

export function reviewCode(input: z.output<typeof ReviewRequestSchema>, addSecret: AddSecret) {
  return ask(input.provider, reviewPrompt(input.problem, input.code, input.focus, input.lastRun), ReviewResultSchema, addSecret, 4_000);
}

export function explainProblem(input: z.output<typeof ExplainRequestSchema>, addSecret: AddSecret) {
  return ask(input.provider, explainPrompt(input.problem, input.code, input.question), ExplainResultSchema, addSecret, 4_000);
}
