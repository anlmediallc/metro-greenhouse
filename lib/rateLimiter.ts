type Key = string;

export interface RateLimitOptions {
  points: number; // allowed actions
  windowSeconds: number; // sliding window in seconds
}

export interface RateLimiter {
  check(key: Key, opts?: Partial<RateLimitOptions>): Promise<{ allowed: boolean; remaining: number }>;
}

// Simple in-memory implementation. Not suitable for multi-instance production.
export class MemoryRateLimiter implements RateLimiter {
  private store: Map<Key, { count: number; resetAt: number }> = new Map();

  constructor(private defaultOpts: RateLimitOptions = { points: 5, windowSeconds: 60 }) {}

  async check(key: Key, opts?: Partial<RateLimitOptions>) {
    const { points, windowSeconds } = { ...this.defaultOpts, ...opts };
    const now = Date.now();
    const existing = this.store.get(key);
    if (!existing || existing.resetAt <= now) {
      this.store.set(key, { count: 1, resetAt: now + windowSeconds * 1000 });
      return { allowed: true, remaining: points - 1 };
    }

    if (existing.count >= points) {
      return { allowed: false, remaining: 0 };
    }

    existing.count += 1;
    this.store.set(key, existing);
    return { allowed: true, remaining: points - existing.count };
  }
}

export const defaultRateLimiter = new MemoryRateLimiter();

// Test helper
if (process.env.NODE_ENV === 'test') {
  (defaultRateLimiter as unknown as { reset?: () => void }).reset = function thisReset() { (this as unknown as { store: Map<Key, unknown> }).store.clear(); };
}
