import type { Express, Request, Response } from "express";
import express from "express";
import cookieParser from "cookie-parser";
import { applySecurityMiddleware } from "@repo/middlewares/security";
import { db } from "@repo/database";
import { users } from "@repo/database/schema/user.js";
import { logger } from "@repo/logger/api";
import { notFound } from "./middlware/notFound";
import { errorHandler } from "./middlware/errorHandler";
import { authRoutes } from "./modules/auth/index.js";
import { restaurantRoutes } from "./modules/restaurant/index.js";
import { cartRoutes } from "./modules/cart/index";
import { orderRoutes } from "./modules/order/index.js";
import { paymentRoutes } from "./modules/payment/index.js";
import morgan from "morgan";

const app: Express = express();

// 1. Core Request Payload Parsers
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser()); // Parses HTTP-only cookies (e.g. refresh token)
app.use(morgan("dev"));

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

// 6. Restaurant Module Routes
app.use("/api/v1/menu", restaurantRoutes);

// 7. Cart Module Routes
app.use("/api/v1/cart", cartRoutes);

// 8. Order Module Routes
app.use("/api/v1/orders", orderRoutes);

// 9. Payment Module Routes
app.use("/api/v1/payments", paymentRoutes);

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
