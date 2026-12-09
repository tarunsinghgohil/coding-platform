import { resolveProvider } from '@/lib/ai/registry';
import { ProviderTestRequestSchema } from '@/lib/schemas/api';
import { apiRoute } from '@/lib/server/api';

export const POST = apiRoute(
  { route: 'providers.test', rateLimit: 'providerTest', schema: ProviderTestRequestSchema, maxBodyBytes: 4_000 },
  async ({ body, addSecret }) => {
    const { adapter, config } = await resolveProvider(body.provider, addSecret);
    return adapter.testConnection(config);
  },
);
