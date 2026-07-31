import type { Request, Response } from "express";
import { logger } from "@repo/logger/api";
import { asyncHandler } from "../../../middlware/asyncHandler.js";
import { authService, AuthService } from "../services/auth.service.js";
import {
  refreshTokenCookieOptions,
  clearRefreshTokenCookieOptions,
} from "../utils/token.utils.js";

const REFRESH_TOKEN_COOKIE_NAME = "refreshToken";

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

  /**
   * Controller for Email & Password login
   * POST /api/v1/auth/login
   *
   * Security model:
   *  - accessToken  → returned in JSON body (client stores in RAM, NOT localStorage)
   *  - refreshToken → set in HTTP-only cookie (inaccessible to JavaScript)
   */
  login = asyncHandler(async (req: Request, res: Response) => {
    logger.info("HTTP POST /api/v1/auth/login received", { email: req.body?.email });

    const { user, tokens } = await this.service.loginUser(req.body);

    // Set refresh token in a secure HTTP-only cookie
    res.cookie(REFRESH_TOKEN_COOKIE_NAME, tokens.refreshToken, refreshTokenCookieOptions);

    // Return access token in JSON body — client must keep this in memory (RAM) only
    res.status(200).json({
      success: true,
      message: "Login successful",
      data: {
        user,
        accessToken: tokens.accessToken,
      },
    });
  });

  /**
   * Controller for refreshing an expired access token
   * POST /api/v1/auth/refresh
   *
   * Reads the refresh token from the HTTP-only cookie, verifies it,
   * and issues a new access token + rotated refresh token.
   */
  refreshToken = asyncHandler(async (req: Request, res: Response) => {
    logger.info("HTTP POST /api/v1/auth/refresh received");

    const incomingRefreshToken = req.cookies?.[REFRESH_TOKEN_COOKIE_NAME] as string | undefined;

    if (!incomingRefreshToken) {
      res.status(401).json({
        success: false,
        error: {
          code: "UNAUTHORIZED",
          message: "Refresh token not found. Please log in again.",
        },
      });
      return;
    }

    const { user, tokens } = await this.service.refreshAccessToken(incomingRefreshToken);

    // Rotate: set new refresh token in HTTP-only cookie
    res.cookie(REFRESH_TOKEN_COOKIE_NAME, tokens.refreshToken, refreshTokenCookieOptions);

    // Return new access token in JSON body
    res.status(200).json({
      success: true,
      message: "Token refreshed successfully",
      data: {
        user,
        accessToken: tokens.accessToken,
      },
    });
  });

  /**
   * Controller for logging out a user
   * POST /api/v1/auth/logout
   *
   * Clears the HTTP-only refresh token cookie.
   * The client is responsible for discarding the access token from memory.
   */
  logout = asyncHandler(async (_req: Request, res: Response) => {
    logger.info("HTTP POST /api/v1/auth/logout received");

    res.clearCookie(REFRESH_TOKEN_COOKIE_NAME, clearRefreshTokenCookieOptions);

    res.status(200).json({
      success: true,
      message: "Logged out successfully",
    });
  });
}

export const authController = new AuthController();
