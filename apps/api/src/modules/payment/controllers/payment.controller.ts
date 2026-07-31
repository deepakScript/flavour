import type { Request, Response } from "express";
import { asyncHandler } from "../../../middlware/asyncHandler.js";
import { paymentService, PaymentService } from "../services/payment.service.js";
import type { AuthenticatedRequest } from "../../auth/middleware/auth.middleware.js";
import { logger } from "@repo/logger/api";

export class PaymentController {
  constructor(private readonly service: PaymentService = paymentService) {}

  /**
   * POST /api/v1/payments/create
   */
  createPaymentSession = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.userId;
    const { orderId, provider } = req.body;
    logger.info("HTTP POST /api/v1/payments/create received", { userId, orderId, provider });

    const session = await this.service.createPaymentSession(userId, orderId, provider);

    res.status(200).json({
      success: true,
      data: session,
    });
  });

  /**
   * POST /api/v1/payments/verify
   */
  verifyPayment = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.userId;
    const { paymentId, transactionId } = req.body;
    logger.info("HTTP POST /api/v1/payments/verify received", { userId, paymentId, transactionId });

    const payment = await this.service.verifyPayment(userId, paymentId, transactionId);

    res.status(200).json({
      success: true,
      message: "Payment verified successfully.",
      data: payment,
    });
  });

  /**
   * GET /api/v1/payments/:paymentId
   */
  getPaymentDetails = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.userId;
    const paymentId = req.params.paymentId as string;
    logger.info("HTTP GET /api/v1/payments/:paymentId received", { userId, paymentId });

    const payment = await this.service.getPaymentDetails(userId, paymentId);

    res.status(200).json({
      success: true,
      data: payment,
    });
  });

  /**
   * POST /api/v1/payments/webhook
   *
   * Public endpoint. Invoked by external payment processor callbacks.
   */
  handleWebhook = asyncHandler(async (req: Request, res: Response) => {
    logger.info("HTTP POST /api/v1/payments/webhook callback received");

    const result = await this.service.handleWebhook(req.body);

    res.status(200).json(result);
  });
}

export const paymentController = new PaymentController();
