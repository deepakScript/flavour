import jwt from "jsonwebtoken";
import type { CookieOptions } from "express";

// ─── Constants ────────────────────────────────────────────────────────────────

const ACCESS_SECRET = process.env.JWT_ACCESS_SECRET ?? "dev_access_secret_changeme";
const REFRESH_SECRET = process.env.JWT_REFRESH_SECRET ?? "dev_refresh_secret_changeme";

const ACCESS_TOKEN_EXPIRES_IN = "15m";
const REFRESH_TOKEN_EXPIRES_IN = "7d";
const REFRESH_TOKEN_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000; // 7 days in ms

// ─── Types ─────────────────────────────────────────────────────────────────────

export interface TokenPayload {
  userId: string;
  email: string;
  role: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

// ─── Reusable Token Generation ────────────────────────────────────────────────

/**
 * Generates a signed short-lived Access Token (15m).
 * Intended to be stored in browser RAM (in-memory) by the client.
 */
export function generateAccessToken(payload: TokenPayload): string {
  return jwt.sign(payload, ACCESS_SECRET, {
    expiresIn: ACCESS_TOKEN_EXPIRES_IN,
    issuer: "flavour-api",
  });
}

/**
 * Generates a signed long-lived Refresh Token (7d).
 * Intended to be stored in a secure HTTP-only cookie by the server.
 */
export function generateRefreshToken(payload: TokenPayload): string {
  return jwt.sign(payload, REFRESH_SECRET, {
    expiresIn: REFRESH_TOKEN_EXPIRES_IN,
    issuer: "flavour-api",
  });
}

/**
 * Generates both Access and Refresh tokens for a given user payload.
 * - accessToken  → return in JSON body (browser RAM)
 * - refreshToken → set in HTTP-only cookie
 */
export function generateAuthTokens(payload: TokenPayload): AuthTokens {
  return {
    accessToken: generateAccessToken(payload),
    refreshToken: generateRefreshToken(payload),
  };
}

/**
 * Verifies and decodes an Access Token.
 * Throws a JsonWebTokenError or TokenExpiredError on failure.
 */
export function verifyAccessToken(token: string): TokenPayload {
  return jwt.verify(token, ACCESS_SECRET, {
    issuer: "flavour-api",
  }) as TokenPayload;
}

/**
 * Verifies and decodes a Refresh Token.
 * Throws a JsonWebTokenError or TokenExpiredError on failure.
 */
export function verifyRefreshToken(token: string): TokenPayload {
  return jwt.verify(token, REFRESH_SECRET, {
    issuer: "flavour-api",
  }) as TokenPayload;
}

// ─── Cookie Configuration ─────────────────────────────────────────────────────

/**
 * Returns secure HTTP-only cookie options for the Refresh Token.
 *
 * Security properties:
 *  - httpOnly: true     → inaccessible to JavaScript (mitigates XSS)
 *  - secure: true       → HTTPS-only in production
 *  - sameSite: "strict" → mitigates CSRF
 */
export const refreshTokenCookieOptions: CookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict",
  maxAge: REFRESH_TOKEN_MAX_AGE_MS,
  path: "/",
};

/**
 * Cookie clear options — used to expire/remove the refresh token cookie on logout.
 */
export const clearRefreshTokenCookieOptions: CookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict",
  path: "/",
};
