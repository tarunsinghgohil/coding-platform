import { regenerateProblem } from '@/lib/ai/generate';
import { RegenerateRequestSchema } from '@/lib/schemas/api';
import { apiRoute } from '@/lib/server/api';

export const maxDuration = 300;

export const POST = apiRoute(
  { route: 'problems.regenerate', rateLimit: 'regenerate', schema: RegenerateRequestSchema, maxBodyBytes: 64_000 },
  async ({ body, addSecret }) => regenerateProblem(body, addSecret),
);
