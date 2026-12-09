import { SolutionRequestSchema } from '@/lib/schemas/api';
import { unseal } from '@/lib/security/seal';
import { apiRoute } from '@/lib/server/api';

/** Reveal the canonical solution after an explicit learner action. */
export const POST = apiRoute(
  { route: 'solution', rateLimit: 'submit', schema: SolutionRequestSchema, maxBodyBytes: 512_000 },
  async ({ body }) => ({ solution: unseal(body.sealed, body.problemId).solution }),
);
