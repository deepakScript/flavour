import type { Express, Request, Response } from "express";
import express from "express";
import { applySecurityMiddleware } from "@repo/middlewares/security";
import { db } from "@repo/database";
import { users } from "@repo/database/schema/user.js";
import { logger } from "@repo/logger/api";
import { notFound } from "./middlware/notFound";
import { errorHandler } from "./middlware/errorHandler";
import { authRoutes } from "./modules/auth/index.js";

const app: Express = express();

// 1. Core Request Payload Parsers
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 2. Trust Reverse Proxies (Crucial for correct rate-limiting IPs behind AWS/Cloudflare)
app.set("trust proxy", 1);

// 3. Mount Production Security Guards from Packages
applySecurityMiddleware(app);

// 4. Base Health Verification Route
app.get("/health", (_req: Request, res: Response) => {
  res.status(200).json({ status: "healthy", timestamp: new Date().toISOString() });
});

// 5. Auth Module Routes
app.use("/api/v1/auth", authRoutes);

// 5. Sample Production Endpoint interacting with Neon Postgres via Drizzle
app.get("/api/v1/users", async (_req: Request, res: Response) => {
  try {
    const data = await db.select().from(users);
    logger.info("Successfully fetched users from Neon PostgreSQL");
    res.json({ success: true, data });
  } catch (error) {
    logger.error("Failed to query user telemetry table from database", { error });
    res.status(500).json({ success: false, error: "Internal Database Exception" });
  }
});

app.use(notFound);

app.use(errorHandler);

export default app;
