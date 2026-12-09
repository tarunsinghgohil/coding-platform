import { z } from 'zod';
import { AppError } from '@/lib/security/errors';

/** Parse JSON from model text, tolerating code fences and leading/trailing prose. */
export function extractJson(text: string): unknown {
  const trimmed = text.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  const candidate = fenced?.[1] ?? trimmed;
  try {
    return JSON.parse(candidate);
  } catch {
    const start = candidate.search(/[{[]/);
    const endObj = candidate.lastIndexOf('}');
    const endArr = candidate.lastIndexOf(']');
    const end = Math.max(endObj, endArr);
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(candidate.slice(start, end + 1));
      } catch {
        // fall through
      }
    }
    throw new AppError('PROVIDER_BAD_OUTPUT', 'The model did not return valid JSON.', { retryable: true });
  }
}

export function describeZodError(error: z.ZodError, limit = 8): string {
  return error.issues
    .slice(0, limit)
    .map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`)
    .join('\n');
}

export function parseModelJson<S extends z.ZodType>(text: string, schema: S): z.output<S> {
  const raw = extractJson(text);
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    throw new AppError('PROVIDER_BAD_OUTPUT', `The model output did not match the expected format.`, {
      retryable: true,
      cause: describeZodError(parsed.error),
    });
  }
  return parsed.data;
}
