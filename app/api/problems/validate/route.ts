import { describeZodError } from '@/lib/ai/json';
import { checkProblemQuality } from '@/lib/problems/quality';
import { ValidateRequestSchema } from '@/lib/schemas/api';
import { AuthoredProblemSchema } from '@/lib/schemas/problem';
import { apiRoute } from '@/lib/server/api';

/** Validate an authored problem (schema + static quality gates) without storing or executing it. */
export const POST = apiRoute(
  { route: 'problems.validate', rateLimit: 'tutor', schema: ValidateRequestSchema, maxBodyBytes: 256_000 },
  async ({ body }) => {
    const parsed = AuthoredProblemSchema.safeParse(body.problem);
    if (!parsed.success) {
      return { valid: false, issues: [{ severity: 'error', message: describeZodError(parsed.error, 20) }] };
    }
    const issues = checkProblemQuality(parsed.data);
    return { valid: !issues.some((i) => i.severity === 'error'), issues };
  },
);
