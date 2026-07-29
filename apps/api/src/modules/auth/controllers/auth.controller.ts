import type { Request, Response } from "express";
import { logger } from "@repo/logger/api";
import { asyncHandler } from "../../../middlware/asyncHandler.js";
import { authService, AuthService } from "../services/auth.service.js";

export class AuthController {
  constructor(private readonly service: AuthService = authService) {}

  /**
   * Controller for standard Email & Password registration
   * POST /api/v1/auth/register
   */
  register = asyncHandler(async (req: Request, res: Response) => {
    logger.info("HTTP POST /api/v1/auth/register received", { email: req.body?.email });
    const user = await this.service.registerUser(req.body);

    res.status(201).json({
      success: true,
      message: "User registered successfully",
      data: user,
    });
  });

  /**
   * Controller for Google OAuth registration and authentication
   * POST /api/v1/auth/register/google
   */
  registerWithGoogle = asyncHandler(async (req: Request, res: Response) => {
    logger.info("HTTP POST /api/v1/auth/register/google received", { email: req.body?.email });
    const user = await this.service.registerWithGoogle(req.body);

    res.status(200).json({
      success: true,
      message: "Google authentication successful",
      data: user,
    });
  });
}

export const authController = new AuthController();
