/**
 * In-memory sliding-window rate limiter.
 *
 * State lives in this Node process: it is lost on restart and not shared between
 * processes. That is enough for the single Node process on Hostinger; a
 * multi-instance deployment would need a shared store instead.
 */
type Bucket = { hits: number[]; windowMs: number };

const buckets = new Map<string, Bucket>();
/** Above this many keys, expired ones are dropped so memory stays bounded. */
const SWEEP_AT = 5000;

function sweep(now: number) {
  for (const [key, { hits, windowMs }] of buckets) {
    if (hits[hits.length - 1] <= now - windowMs) buckets.delete(key);
  }
}

/** Records a call under `key` unless `limit` calls already fall inside the window. */
export function rateLimit(
  key: string,
  limit: number,
  windowMs: number,
  now: number = Date.now(),
): { allowed: boolean; retryAfterMs: number } {
  if (buckets.size >= SWEEP_AT) sweep(now);
  const hits = (buckets.get(key)?.hits ?? []).filter((t) => t > now - windowMs);
  const allowed = hits.length < limit;
  if (allowed) hits.push(now);
  buckets.set(key, { hits, windowMs });
  return { allowed, retryAfterMs: allowed ? 0 : hits[0] + windowMs - now };
}

/** For tests. */
export function resetRateLimits(): void {
  buckets.clear();
}
