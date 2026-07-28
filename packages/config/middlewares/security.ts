import type { Router } from "express";
import { helmetMiddleware } from "./helmet.js";
import { corsMiddleware } from "./cors.js";
import { compressionMiddleware } from "./compression.js";
import { rateLimitMiddleware } from "./rate-limit.js";

// Mount security layer cleanly onto an app or router instance
export function applySecurityMiddleware(app: Router): void {
  app.use(helmetMiddleware);
  app.use(corsMiddleware);
  app.use(compressionMiddleware);
  app.use(rateLimitMiddleware);
}

// Alternatively export individual pieces if an endpoint needs granular handling
export { helmetMiddleware, corsMiddleware, compressionMiddleware, rateLimitMiddleware };
