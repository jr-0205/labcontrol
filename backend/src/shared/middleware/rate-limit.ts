export interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds: number;
}

interface Bucket {
  count: number;
  resetAt: number;
}

export interface RateLimiter {
  check(key: string, nowMs: number): RateLimitResult;
  reset(key?: string): void;
}

export function createRateLimiter(options?: { windowMs?: number; max?: number }): RateLimiter {
  const windowMs = options?.windowMs ?? 15 * 60_000;
  const max = options?.max ?? 10;
  const buckets = new Map<string, Bucket>();

  return {
    check(key, nowMs) {
      const current = buckets.get(key);
      if (!current || nowMs >= current.resetAt) {
        buckets.set(key, { count: 1, resetAt: nowMs + windowMs });
        return { allowed: true, retryAfterSeconds: 0 };
      }
      current.count += 1;
      if (current.count > max) {
        return {
          allowed: false,
          retryAfterSeconds: Math.max(1, Math.ceil((current.resetAt - nowMs) / 1000)),
        };
      }
      return { allowed: true, retryAfterSeconds: 0 };
    },
    reset(key) {
      if (key === undefined) {
        buckets.clear();
      } else {
        buckets.delete(key);
      }
    },
  };
}
