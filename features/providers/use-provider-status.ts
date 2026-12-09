'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/client/api';
import { ProvidersResponseSchema, type ProvidersResponse } from '@/lib/schemas/api';
import type { ProviderId } from '@/lib/ai/catalog';

/** Server-side availability (developer keys allowed? Judge0 configured?) — booleans only. */
export function useProviderStatus() {
  return useQuery<ProvidersResponse>({
    queryKey: ['providers-status'],
    queryFn: () => apiFetch('/api/providers', ProvidersResponseSchema),
    staleTime: 5 * 60_000,
  });
}

export function serverKeyAvailable(status: ProvidersResponse | undefined, id: ProviderId): boolean {
  return status?.providers.find((p) => p.id === id)?.serverKeyAvailable ?? false;
}
