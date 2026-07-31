import { Router } from "express";
import { validate } from "../../../middlware/validate.js";
import { authController } from "../controllers/auth.controller.js";
import { registerUserSchema, registerGoogleUserSchema } from "../dtos/register.dto.js";
import { loginUserSchema } from "../dtos/login.dto.js";

const router = Router();

/**
 * @route   POST /api/v1/auth/register
 * @desc    Register a new user with name, email & password
 * @access  Public
 */
router.post("/register", validate(registerUserSchema), authController.register);

/**
 * @route   POST /api/v1/auth/register/google
 * @desc    Register or sign in a user via Google OAuth (ID token / Google ID)
 * @access  Public
 */
router.post("/register/google", validate(registerGoogleUserSchema), authController.registerWithGoogle);

/**
 * @route   POST /api/v1/auth/login
 * @desc    Authenticate user with email & password
 *          Response: { accessToken } in JSON body (store in RAM)
 *          Cookie:   refreshToken in HTTP-only cookie (auto-set by server)
 * @access  Public
 */
router.post("/login", validate(loginUserSchema), authController.login);

/**
 * @route   POST /api/v1/auth/refresh
 * @desc    Exchange a valid HTTP-only refresh token cookie for a new access token
 *          Refresh token is rotated on every successful call
 * @access  Public (requires valid refreshToken cookie)
 */
router.post("/refresh", authController.refreshToken);

/**
 * @route   POST /api/v1/auth/logout
 * @desc    Clear the HTTP-only refresh token cookie
 *          Client must also discard the access token from memory
 * @access  Public
 */
router.post("/logout", authController.logout);

export default router;
