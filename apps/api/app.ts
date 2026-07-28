import express from "express";
import { applySecurityMiddleware } from "@repo/middlewares/security.ts";
import { logger } from "@repo/logger/api";

const app = express();

// Parse raw bodies before checking middleware contexts
app.use(express.json());

// Apply your entire type-safe security stack in a single line
applySecurityMiddleware(app);

app.get("/api/health", (req, res) => {
  res.json({ status: "healthy" });
});

app.listen(5000, () => {
  logger.info("Secure API infrastructure listening on port 5000");
});
