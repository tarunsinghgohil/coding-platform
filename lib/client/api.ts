'use client';

import type { z } from 'zod';
import { ApiErrorSchema } from '@/lib/schemas/api';

export class ApiError extends Error {
  readonly code: string;
  readonly requestId?: string;
  readonly status: number;
  readonly reasons?: string[];

  constructor(code: string, message: string, status: number, requestId?: string, reasons?: string[]) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.requestId = requestId;
    this.reasons = reasons;
  }
}

/**
 * Typed JSON client for the app's own API. Responses are validated with Zod before use.
 * Error messages come from the server's stable error contract and never include keys.
 */
export async function apiFetch<S extends z.ZodType>(
  path: string,
  schema: S,
  init?: { method?: 'GET' | 'POST'; body?: unknown; signal?: AbortSignal },
): Promise<z.output<S>> {
  let response: Response;
  try {
    response = await fetch(path, {
      method: init?.method ?? (init?.body === undefined ? 'GET' : 'POST'),
      headers: init?.body === undefined ? undefined : { 'content-type': 'application/json' },
      body: init?.body === undefined ? undefined : JSON.stringify(init.body),
      signal: init?.signal,
      cache: 'no-store',
      credentials: 'same-origin',
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new ApiError('NETWORK_ERROR', 'Could not reach the server. Check your connection.', 0);
  }
  let json: unknown;
  try {
    json = await response.json();
  } catch {
    throw new ApiError('BAD_RESPONSE', `The server returned an unexpected response (HTTP ${response.status}).`, response.status);
  }
  if (!response.ok) {
    const parsed = ApiErrorSchema.safeParse(json);
    if (parsed.success) {
      const details = (json as { error?: { details?: { reasons?: unknown } } }).error?.details;
      const reasons = Array.isArray(details?.reasons) ? details.reasons.filter((r): r is string => typeof r === 'string') : undefined;
      throw new ApiError(parsed.data.error.code, parsed.data.error.message, response.status, parsed.data.error.requestId, reasons);
    }
    throw new ApiError('HTTP_ERROR', `Request failed (HTTP ${response.status}).`, response.status);
  }
  const parsed = schema.safeParse(json);
  if (!parsed.success) throw new ApiError('BAD_RESPONSE', 'The server response did not match the expected format.', response.status);
  return parsed.data;
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return 'Something went wrong.';
}
