import { neon, neonConfig } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { z } from "zod";
import * as schema from "./schema/index.js";
import { config } from "dotenv";

config({
  path: '../../apps/api/.env'
});

// 1. Production Optimization: Cache queries over persistent HTTP connections
neonConfig.fetchConnectionCache = true;

// 2. Strict Runtime Schema Validation for Connection String
const envSchema = z.object({
  DATABASE_URL: z
    .string({ required_error: "DATABASE_URL environment variable is missing." })
    .url("DATABASE_URL must be a valid connection string URL.")
    .startsWith("postgres", "DATABASE_URL must be a valid PostgreSQL connection string."),
});

// Validate system memory immediately on application boot
const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  console.error("❌ CRITICAL DATABASE CONFIGURATION ERROR:");
  console.error(parsedEnv.error.format());
  process.exit(1); // Safely terminate the process before establishing broken pipelines
}

// 3. Initialize low-level serverless client
const sql = neon(parsedEnv.data.DATABASE_URL);

// 4. Export the unified, type-safe production Drizzle instance
export const db = drizzle(sql, { 
  schema,
  logger: process.env.NODE_ENV !== "production" // Logs raw SQL statements only during local development
});

// Export inferred types for app services to utilize
export type DatabaseInstance = typeof db;

// Re-export query operators for consumers of @repo/database
export { eq, and, or, sql, desc, asc } from "drizzle-orm";
