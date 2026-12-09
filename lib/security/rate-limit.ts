/**
 * In-memory sliding-window rate limiter keyed by client + route group.
 * Per-instance only; replace the store with Redis/Upstash when scaling horizontally
 * (docs/02-ARCHITECTURE.md "Growth").
 */
export interface RateLimitRule {
  limit: number;
  windowMs: number;
}

export const RATE_LIMITS = {
  generate: { limit: 12, windowMs: 10 * 60_000 },
  regenerate: { limit: 20, windowMs: 10 * 60_000 },
  tutor: { limit: 60, windowMs: 10 * 60_000 },
  providerTest: { limit: 20, windowMs: 10 * 60_000 },
  execute: { limit: 120, windowMs: 10 * 60_000 },
  submit: { limit: 120, windowMs: 10 * 60_000 },
  read: { limit: 300, windowMs: 10 * 60_000 },
} satisfies Record<string, RateLimitRule>;

export type RateLimitGroup = keyof typeof RATE_LIMITS;

const MAX_KEYS = 10_000;
const hits = new Map<string, number[]>();

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export function checkRateLimit(key: string, rule: RateLimitRule, now = Date.now()): RateLimitResult {
  const windowStart = now - rule.windowMs;
  const recent = (hits.get(key) ?? []).filter((t) => t > windowStart);
  if (recent.length >= rule.limit) {
    hits.set(key, recent);
    const oldest = recent[0] ?? now;
    return { allowed: false, remaining: 0, retryAfterSeconds: Math.max(1, Math.ceil((oldest + rule.windowMs - now) / 1000)) };
  }
  recent.push(now);
  hits.delete(key);
  hits.set(key, recent);
  if (hits.size > MAX_KEYS) {
    const oldestKey = hits.keys().next().value;
    if (oldestKey !== undefined) hits.delete(oldestKey);
  }
  return { allowed: true, remaining: rule.limit - recent.length, retryAfterSeconds: 0 };
}

export function resetRateLimits() {
  hits.clear();
}
