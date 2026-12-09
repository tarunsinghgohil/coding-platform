import { generateProblemSet } from '@/lib/ai/generate';
import { GenerateRequestSchema } from '@/lib/schemas/api';
import { apiRoute } from '@/lib/server/api';

export const maxDuration = 300;

export const POST = apiRoute(
  { route: 'problems.generate', rateLimit: 'generate', schema: GenerateRequestSchema, maxBodyBytes: 64_000 },
  async ({ body, addSecret }) => ({ ...(await generateProblemSet(body, addSecret)) }),
);
