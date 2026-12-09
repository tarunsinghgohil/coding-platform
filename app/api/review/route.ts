import { reviewCode } from '@/lib/ai/tutor';
import { ReviewRequestSchema } from '@/lib/schemas/api';
import { apiRoute } from '@/lib/server/api';

export const maxDuration = 90;

export const POST = apiRoute(
  { route: 'review', rateLimit: 'tutor', schema: ReviewRequestSchema, maxBodyBytes: 128_000 },
  async ({ body, addSecret }) => reviewCode(body, addSecret),
);
