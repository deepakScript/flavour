import { Router } from "express";
import { paymentController } from "../controllers/payment.controller.js";
import { requireAuth } from "../../auth/middleware/auth.middleware.js";

const router = Router();

/**
 * @route   POST /api/v1/payments/webhook
 * @desc    Public callback webhook handler for external payment processors (e.g. Stripe)
 * @access  Public (unprotected)
 */
router.post("/webhook", paymentController.handleWebhook);

// Protect all subsequent routes with requireAuth
router.use(requireAuth);

/**
 * @route   POST /api/v1/payments/create
 * @desc    Initialize a payment transaction session/intent for an order
 * @access  Protected (Bearer Token)
 */
router.post("/create", paymentController.createPaymentSession);

/**
 * @route   POST /api/v1/payments/verify
 * @desc    Verify a completed payment token/session status
 * @access  Protected (Bearer Token)
 */
router.post("/verify", paymentController.verifyPayment);

/**
 * @route   GET /api/v1/payments/:paymentId
 * @desc    Get details of a payment transaction by ID
 * @access  Protected (Bearer Token)
 */
router.get("/:paymentId", paymentController.getPaymentDetails);

export default router;
