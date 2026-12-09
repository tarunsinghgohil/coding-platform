import { explainProblem } from '@/lib/ai/tutor';
import { ExplainRequestSchema } from '@/lib/schemas/api';
import { apiRoute } from '@/lib/server/api';

export const maxDuration = 90;

export const POST = apiRoute(
  { route: 'explain', rateLimit: 'tutor', schema: ExplainRequestSchema, maxBodyBytes: 128_000 },
  async ({ body, addSecret }) => explainProblem(body, addSecret),
);
