// super simple in-memory sliding window limiter suitable for an assignment demo
const buckets = new Map<string, { ts: number[] }>();
const WINDOW_MS = 30_000;
const LIMIT = 10;

export function rateLimit(key: string) {
  const now = Date.now();
  const b = buckets.get(key) ?? { ts: [] };
  b.ts = b.ts.filter(t => now - t < WINDOW_MS);
  if (b.ts.length >= LIMIT) return false;
  b.ts.push(now);
  buckets.set(key, b);
  return true;
}
