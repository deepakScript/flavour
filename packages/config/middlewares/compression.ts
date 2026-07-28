import compression from "compression";
import type { Request, Response } from "express";

export const compressionMiddleware = compression({
  // Compress responses only if the payload body size exceeds 1KB
  threshold: 1024,
  filter: (req: Request, res: Response) => {
    if (req.headers["x-no-compression"]) {
      return false; // Skip compression if client requests it explicitly
    }
    return compression.filter(req, res);
  },
});
