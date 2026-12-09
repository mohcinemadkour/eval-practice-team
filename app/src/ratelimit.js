// In-memory, per-isolate sliding-window rate limit. Best effort: each Worker isolate
// keeps its own counters, which is enough to blunt casual abuse at this scale.

export const RATE_LIMIT = { max: 5, windowMs: 60_000 };

/** @type {Map<string, number[]>} key -> timestamps (ms) of recent hits */
const hits = new Map();

/**
 * Record a hit for `key` and report whether it is allowed.
 * @param {string} key
 * @param {number} [now]
 * @returns {{ allowed: boolean, retryAfter: number }}  retryAfter in seconds
 */
export function checkRateLimit(key, now = Date.now()) {
  const windowStart = now - RATE_LIMIT.windowMs;
  const recent = (hits.get(key) || []).filter((t) => t > windowStart);
  if (recent.length >= RATE_LIMIT.max) {
    hits.set(key, recent);
    const retryAfter = Math.max(1, Math.ceil((recent[0] + RATE_LIMIT.windowMs - now) / 1000));
    return { allowed: false, retryAfter };
  }
  recent.push(now);
  hits.set(key, recent);
  // Keep memory bounded: drop stale keys occasionally.
  if (hits.size > 10_000) {
    for (const [k, ts] of hits) {
      if (!ts.some((t) => t > windowStart)) hits.delete(k);
    }
  }
  return { allowed: true, retryAfter: 0 };
}

/** Clear all counters (used by tests). */
export function resetRateLimit() {
  hits.clear();
}
