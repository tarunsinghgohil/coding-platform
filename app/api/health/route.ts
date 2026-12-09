import { judge0Configured } from '@/lib/execution/judge0';
import { apiRoute } from '@/lib/server/api';

export const dynamic = 'force-dynamic';

export const GET = apiRoute({ route: 'health', rateLimit: 'read' }, async () => ({
  status: 'ok',
  time: new Date().toISOString(),
  features: { builtinProblems: true, remoteExecution: judge0Configured() },
}));
