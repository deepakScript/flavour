import { createClient, type RedisClientType } from "redis";

// ─── Singleton ────────────────────────────────────────────────────────────────

let client: RedisClientType | null = null;

/**
 * Returns the shared Redis client singleton.
 * Throws if called before `connectRedis()` has been invoked.
 */
export function getRedisClient(): RedisClientType {
  if (!client) {
    throw new Error(
      "Redis client is not initialized. Call connectRedis() before using the cache."
    );
  }
  return client;
}

// ─── Lifecycle ────────────────────────────────────────────────────────────────

/**
 * Create and connect the Redis singleton.
 * Call once during application startup (e.g. server.ts or app.ts).
 *
 * @param url - Redis connection URL. Defaults to REDIS_URL env var or redis://localhost:6379
 */
export async function connectRedis(url?: string): Promise<void> {
  const redisUrl = url ?? process.env.REDIS_URL ?? "redis://localhost:6379";

  client = createClient({ url: redisUrl }) as RedisClientType;

  client.on("error", (err: Error) => {
    console.error("❌ Redis client error:", err.message);
  });

  client.on("reconnecting", () => {
    console.warn("⚠️  Redis reconnecting…");
  });

  await client.connect();
  console.log(`✅ Redis connected at ${redisUrl}`);
}

/**
 * Gracefully disconnect the Redis client.
 * Call during application shutdown (SIGTERM / SIGINT).
 */
export async function disconnectRedis(): Promise<void> {
  if (client) {
    await client.disconnect();
    client = null;
    console.log("Redis disconnected.");
  }
}
