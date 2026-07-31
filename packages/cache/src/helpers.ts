import { getRedisClient } from "./client.js";

// ─── Primitive Helpers ────────────────────────────────────────────────────────

/**
 * Get a cached JSON value by key.
 * Returns `null` on a cache miss or parse failure.
 */
export async function cacheGet<T>(key: string): Promise<T | null> {
  try {
    const raw = await getRedisClient().get(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    // Treat any Redis / parse error as a cache miss — never break the app
    return null;
  }
}

/**
 * Store a JSON-serializable value in the cache with a TTL (in seconds).
 * Silently ignores failures to avoid blocking the main request.
 */
export async function cacheSet(
  key: string,
  value: unknown,
  ttlSeconds: number
): Promise<void> {
  try {
    await getRedisClient().set(key, JSON.stringify(value), { EX: ttlSeconds });
  } catch {
    // Non-fatal — log in production, silently skip here
  }
}

/**
 * Delete a cached key (e.g. on mutation / cache invalidation).
 */
export async function cacheDel(key: string): Promise<void> {
  try {
    await getRedisClient().del(key);
  } catch {
    // Non-fatal
  }
}

/**
 * Delete multiple keys matching a glob pattern (e.g. "restaurants:*").
 */
export async function cacheDelPattern(pattern: string): Promise<void> {
  try {
    const client = getRedisClient();
    const keys = await client.keys(pattern);
    if (keys.length > 0) {
      await client.del(keys);
    }
  } catch {
    // Non-fatal
  }
}

// ─── Primary Pattern ──────────────────────────────────────────────────────────

/**
 * Cache-aside (lazy-loading) helper.
 *
 * Try to get `key` from cache. On a miss, call `fetcher()`, store the result
 * with `ttlSeconds`, and return it. This is the standard read-through pattern.
 *
 * @example
 * const data = await cacheGetOrSet(
 *   "restaurants:all",
 *   () => restaurantRepository.findAll(),
 *   60
 * );
 */
export async function cacheGetOrSet<T>(
  key: string,
  fetcher: () => Promise<T>,
  ttlSeconds: number
): Promise<T> {
  // 1. Try cache first
  const cached = await cacheGet<T>(key);
  if (cached !== null) return cached;

  // 2. Cache miss — fetch from DB
  const fresh = await fetcher();

  // 3. Store in cache (fire-and-forget, non-blocking)
  cacheSet(key, fresh, ttlSeconds).catch(() => {});

  return fresh;
}
