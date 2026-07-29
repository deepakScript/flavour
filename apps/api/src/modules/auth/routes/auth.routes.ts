import { Router } from "express";
import { validate } from "../../../middlware/validate.js";
import { authController } from "../controllers/auth.controller.js";
import { registerUserSchema, registerGoogleUserSchema } from "../dtos/register.dto.js";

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

export default router;
