import { paymentRepository, PaymentRepository } from "../repositories/payment.repository.js";
import { orderRepository } from "../../order/repositories/order.repository.js";
import { ApiError } from "../../../common/ApiError.js";
import { logger } from "@repo/logger/api";

export class PaymentService {
  constructor(private readonly repository: PaymentRepository = paymentRepository) {}

  /**
   * Initialize a payment intent/session for an order.
   */
  async createPaymentSession(userId: string, orderId: string, provider = "stripe") {
    // 1. Fetch order details
    const order = await orderRepository.findById(orderId);
    if (!order) {
      throw ApiError.notFound("Order");
    }

    if (order.userId !== userId) {
      throw ApiError.forbidden("You do not have permission to pay for this order.");
    }

    if (order.paymentStatus === "paid") {
      throw ApiError.badRequest("This order has already been paid for.");
    }

    if (order.status === "cancelled") {
      throw ApiError.badRequest("Cannot initiate payment for a cancelled order.");
    }

    // Check if a payment record already exists for this order
    const existingPayment = await this.repository.findByOrderId(orderId);
    if (existingPayment && existingPayment.status === "completed") {
      throw ApiError.badRequest("This order has already been paid for.");
    }

    // 2. Generate a fresh payment record
    const payment = await this.repository.create({
      orderId,
      userId,
      amount: order.totalAmount,
      status: "pending",
      provider,
      transactionId: `pi_mock_${Math.random().toString(36).substring(2, 15)}`, // Simulated ID
    });

    logger.info("Created payment session", { paymentId: payment.id, orderId });

    // 3. Return mock transaction details
    return {
      paymentId: payment.id,
      orderId: payment.orderId,
      amount: payment.amount,
      provider: payment.provider,
      transactionId: payment.transactionId,
      checkoutUrl: `https://checkout.flavour.dev/pay/${payment.id}`,
    };
  }

  /**
   * Verify a completed transaction session.
   */
  async verifyPayment(userId: string, paymentId: string, transactionId: string) {
    const payment = await this.repository.findById(paymentId);
    if (!payment) {
      throw ApiError.notFound("Payment");
    }

    if (payment.userId !== userId) {
      throw ApiError.forbidden("Access denied.");
    }

    if (payment.status === "completed") {
      return payment;
    }

    // Update payment record to completed
    const updatedPayment = await this.repository.updateStatus(paymentId, "completed", transactionId);

    // Update order status to paid and confirm order state
    await orderRepository.updatePaymentStatus(payment.orderId, "paid");
    await orderRepository.updateStatus(payment.orderId, "confirmed");

    logger.info("Payment verified successfully", { paymentId, orderId: payment.orderId });

    return updatedPayment;
  }

  /**
   * Get payment history detail.
   */
  async getPaymentDetails(userId: string, paymentId: string) {
    const payment = await this.repository.findById(paymentId);
    if (!payment) {
      throw ApiError.notFound("Payment");
    }

    if (payment.userId !== userId) {
      throw ApiError.forbidden("Access denied.");
    }

    return payment;
  }

  /**
   * Handle incoming Webhooks from Payment Processors.
   * Expects payload: { transactionId: string, status: "completed" | "failed", rawPayload?: any }
   */
  async handleWebhook(payload: { transactionId: string; status: "completed" | "failed"; rawPayload?: unknown }) {
    const { transactionId, status, rawPayload } = payload;
    
    if (!transactionId) {
      throw ApiError.badRequest("Webhook payload must include transactionId.");
    }

    logger.info("Received payment processor webhook callback", { transactionId, status });

    const payment = await this.repository.findByTransactionId(transactionId);
    if (!payment) {
      logger.warn("Webhook transactionId not found in local records", { transactionId });
      throw ApiError.notFound("Payment transaction reference");
    }

    if (payment.status !== "pending") {
      logger.info("Payment transaction already settled", { paymentId: payment.id, status: payment.status });
      return { success: true, message: "Transaction already processed." };
    }

    if (status === "completed") {
      await this.repository.updateStatus(payment.id, "completed", transactionId, rawPayload);
      await orderRepository.updatePaymentStatus(payment.orderId, "paid");
      await orderRepository.updateStatus(payment.orderId, "confirmed");
      logger.info("Payment completed via webhook sync", { paymentId: payment.id, orderId: payment.orderId });
    } else {
      await this.repository.updateStatus(payment.id, "failed", transactionId, rawPayload);
      await orderRepository.updatePaymentStatus(payment.orderId, "failed");
      logger.warn("Payment failed via webhook sync", { paymentId: payment.id, orderId: payment.orderId });
    }

    return { success: true };
  }
}

export const paymentService = new PaymentService();
