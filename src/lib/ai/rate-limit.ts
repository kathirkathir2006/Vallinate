type RateLimitOptions = {
  limit: number;
  windowMs: number;
};

const buckets = new Map<string, number[]>();

function prune(timestamps: number[], now: number, windowMs: number): number[] {
  const cutoff = now - windowMs;
  return timestamps.filter((t) => t > cutoff);
}

export function assertRateLimit(
  userId: string,
  { limit, windowMs }: RateLimitOptions,
): void {
  const now = Date.now();
  const key = userId;
  const prior = buckets.get(key) ?? [];
  const active = prune(prior, now, windowMs);

  if (active.length >= limit) {
    throw new Error(
      `Rate limit exceeded (${limit} requests per ${windowMs}ms). Try again shortly.`,
    );
  }

  active.push(now);
  buckets.set(key, active);
}