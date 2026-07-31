// Redis client lifecycle
export { connectRedis, disconnectRedis, getRedisClient } from "./client.js";

// Cache-aside helpers
export { cacheGet, cacheSet, cacheDel, cacheDelPattern, cacheGetOrSet } from "./helpers.js";
