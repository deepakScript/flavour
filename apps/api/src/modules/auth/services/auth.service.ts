import bcrypt from "bcryptjs";
import { OAuth2Client } from "google-auth-library";
import { logger } from "@repo/logger/api";
import { ApiError } from "../../../common/ApiError.js";
import { authRepository, AuthRepository } from "../repositories/auth.repository.js";
import type { RegisterUserDto, RegisterGoogleUserDto } from "../dtos/register.dto.js";
import type { LoginUserDto } from "../dtos/login.dto.js";
import type { User } from "@repo/database/schema/user.js";
import {
  generateAuthTokens,
  verifyRefreshToken,
  type AuthTokens,
  type TokenPayload,
} from "../utils/token.utils.js";

export type SanitizedUser = Omit<User, "passwordHash">;

export class AuthService {
  private googleClient: OAuth2Client;

  constructor(private readonly repository: AuthRepository = authRepository) {
    this.googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
  }

  /**
   * Helper method to strip sensitive credentials like passwordHash before returning to API response
   */
  private sanitizeUser(user: User): SanitizedUser {
    const { passwordHash, ...sanitized } = user;
    return sanitized;
  }

  /**
   * Register a new user with email and password
   */
  async registerUser(dto: RegisterUserDto): Promise<SanitizedUser> {
    logger.info("Initiating user registration", { email: dto.email, role: dto.role });

    const existingUser = await this.repository.findByEmail(dto.email);

    if (existingUser) {
      logger.warn("Registration attempt failed: Email already registered", { email: dto.email });
      throw ApiError.emailAlreadyExists();
    }

    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(dto.password, saltRounds);

    const newUser = await this.repository.create({
      email: dto.email,
      name: dto.name,
      passwordHash,
      phoneNumber: dto.phoneNumber ?? null,
      avatarUrl: dto.avatarUrl ?? null,
      role: dto.role ?? "customer",
    });

    logger.info("User registered successfully", {
      userId: newUser.id,
      email: newUser.email,
      role: newUser.role,
    });

    return this.sanitizeUser(newUser);
  }

  /**
   * Register or Authenticate a user via Google OAuth (ID Token or Google ID)
   */
  async registerWithGoogle(dto: RegisterGoogleUserDto): Promise<SanitizedUser> {
    let googleId = dto.googleId;
    let email = dto.email;
    let name = dto.name;
    let avatarUrl = dto.avatarUrl;

    logger.info("Initiating Google OAuth registration/login", { email: dto.email });

    // Optional: Verify Google ID Token if provided in request
    if (dto.idToken) {
      try {
        const ticket = await this.googleClient.verifyIdToken({
          idToken: dto.idToken,
          audience: process.env.GOOGLE_CLIENT_ID,
        });
        const payload = ticket.getPayload();

        if (payload) {
          googleId = payload.sub;
          email = payload.email || email;
          name = payload.name || name;
          avatarUrl = payload.picture || avatarUrl;
          logger.info("Google ID Token verified successfully", { googleId, email });
        }
      } catch (error) {
        logger.error("Google ID Token verification failed", { email: dto.email, error });
        // If Google token verification explicitly fails when ID token is provided
        if (!dto.googleId) {
          throw ApiError.unauthorized("Invalid Google ID Token provided");
        }
      }
    }

    if (!googleId) {
      logger.warn("Google registration failed: Missing googleId", { email: dto.email });
      throw ApiError.badRequest("Google ID is required for Google registration");
    }

    // 1. Check if user already exists with this Google ID
    let user = await this.repository.findByGoogleId(googleId);

    if (user) {
      logger.info("User authenticated via existing Google ID", { userId: user.id, email: user.email });
      return this.sanitizeUser(user);
    }

    // 2. Check if user already exists with the same email
    const existingEmailUser = await this.repository.findByEmail(email);

    if (existingEmailUser) {
      logger.info("Linking Google ID to existing user account", {
        userId: existingEmailUser.id,
        email: existingEmailUser.email,
      });

      // Account exists -> Link Google ID to existing account
      user = await this.repository.updateGoogleId(
        existingEmailUser.id,
        googleId,
        avatarUrl ?? existingEmailUser.avatarUrl ?? undefined
      );
      return this.sanitizeUser(user);
    }

    // 3. Create a brand new User via Google
    user = await this.repository.create({
      email,
      name,
      googleId,
      avatarUrl: avatarUrl ?? null,
      passwordHash: null,
      role: dto.role ?? "customer",
    });

    logger.info("Created new user profile via Google OAuth", {
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    return this.sanitizeUser(user);
  }

  // ─── Login ───────────────────────────────────────────────────────────────────

  /**
   * Authenticate a user with email and password.
   * Returns sanitized user data along with access & refresh tokens.
   */
  async loginUser(dto: LoginUserDto): Promise<{ user: SanitizedUser; tokens: AuthTokens }> {
    logger.info("Login attempt", { email: dto.email });

    const user = await this.repository.findByEmail(dto.email);

    if (!user) {
      logger.warn("Login failed: user not found", { email: dto.email });
      throw ApiError.invalidCredentials();
    }

    if (!user.passwordHash) {
      // Account was created via Google OAuth — no password set
      logger.warn("Login failed: account has no password (OAuth only)", { email: dto.email });
      throw ApiError.unauthorized("This account uses Google sign-in. Please log in with Google.");
    }

    const isPasswordValid = await bcrypt.compare(dto.password, user.passwordHash);

    if (!isPasswordValid) {
      logger.warn("Login failed: invalid password", { email: dto.email });
      throw ApiError.invalidCredentials();
    }

    const tokenPayload: TokenPayload = {
      userId: user.id,
      email: user.email,
      role: user.role,
    };

    const tokens = generateAuthTokens(tokenPayload);

    logger.info("User logged in successfully", { userId: user.id, email: user.email });

    return { user: this.sanitizeUser(user), tokens };
  }

  // ─── Refresh Token ───────────────────────────────────────────────────────────

  /**
   * Verify the incoming refresh token and issue a fresh token pair.
   * Called when the client's access token has expired.
   */
  async refreshAccessToken(incomingRefreshToken: string): Promise<{ user: SanitizedUser; tokens: AuthTokens }> {
    logger.info("Token refresh request received");

    let payload: TokenPayload;

    try {
      payload = verifyRefreshToken(incomingRefreshToken);
    } catch {
      logger.warn("Token refresh failed: invalid or expired refresh token");
      throw ApiError.invalidToken();
    }

    const user = await this.repository.findById(payload.userId);

    if (!user) {
      logger.warn("Token refresh failed: user no longer exists", { userId: payload.userId });
      throw ApiError.userNotFound();
    }

    const tokenPayload: TokenPayload = {
      userId: user.id,
      email: user.email,
      role: user.role,
    };

    const tokens = generateAuthTokens(tokenPayload);

    logger.info("Tokens refreshed successfully", { userId: user.id });

    return { user: this.sanitizeUser(user), tokens };
  }
}

export const authService = new AuthService();
