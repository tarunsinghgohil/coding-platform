import { generateHint } from '@/lib/ai/tutor';
import { HintRequestSchema } from '@/lib/schemas/api';
import { apiRoute } from '@/lib/server/api';

export const maxDuration = 90;

export const POST = apiRoute(
  { route: 'hint', rateLimit: 'tutor', schema: HintRequestSchema, maxBodyBytes: 128_000 },
  async ({ body, addSecret }) => generateHint(body, addSecret),
);
