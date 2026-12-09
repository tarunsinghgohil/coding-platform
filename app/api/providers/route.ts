import { PROVIDER_IDS } from '@/lib/ai/catalog';
import { serverKeyFor } from '@/lib/ai/registry';
import { judge0Configured } from '@/lib/execution/judge0';
import { apiRoute } from '@/lib/server/api';

export const dynamic = 'force-dynamic';

/** Provider availability. Reports only booleans — never key material. */
export const GET = apiRoute({ route: 'providers', rateLimit: 'read' }, async () => ({
  providers: PROVIDER_IDS.map((id) => ({ id, serverKeyAvailable: Boolean(serverKeyFor(id)) })),
  execution: { judge0: judge0Configured() },
}));
