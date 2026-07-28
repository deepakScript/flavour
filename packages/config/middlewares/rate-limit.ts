import { rateLimit } from "express-rate-limit";

export const rateLimitMiddleware = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minute monitoring window
  limit: isNaN(Number(process.env.RATE_LIMIT_MAX)) ? 100 : Number(process.env.RATE_LIMIT_MAX), // Default: max 100 requests per window
  standardHeaders: "draft-7", // Return standard rate limit info headers
  legacyHeaders: false, // Disable the old X-RateLimit-* headers
  message: {
    status: 429,
    error: "Too many requests requested from this IP tracking endpoint. Please retry later.",
  },
  skip: () => process.env.NODE_ENV === "test", // Bypass rate limiting during test integrations
});
