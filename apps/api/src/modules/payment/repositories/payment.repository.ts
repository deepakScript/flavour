import { db, eq } from "@repo/database";
import { payments } from "@repo/database/schema";
import type { NewPayment } from "@repo/database/schema";

export class PaymentRepository {
  /**
   * Find a payment transaction record by ID.
   */
  async findById(paymentId: string) {
    const payment = await db.query.payments.findFirst({
      where: eq(payments.id, paymentId),
      with: {
        order: true,
      },
    });
    return payment;
  }

  /**
   * Find a payment transaction record by Order ID.
   */
  async findByOrderId(orderId: string) {
    const payment = await db.query.payments.findFirst({
      where: eq(payments.orderId, orderId),
    });
    return payment;
  }

  /**
   * Find a payment transaction record by provider Transaction ID.
   */
  async findByTransactionId(transactionId: string) {
    const payment = await db.query.payments.findFirst({
      where: eq(payments.transactionId, transactionId),
      with: {
        order: true,
      },
    });
    return payment;
  }

  /**
   * Insert a new payment record.
   */
  async create(paymentData: Omit<NewPayment, "id" | "createdAt" | "updatedAt">) {
    const [newPayment] = await db
      .insert(payments)
      .values({
        orderId: paymentData.orderId,
        userId: paymentData.userId,
        amount: paymentData.amount,
        status: paymentData.status ?? "pending",
        provider: paymentData.provider,
        transactionId: paymentData.transactionId,
        rawWebhookPayload: paymentData.rawWebhookPayload,
      })
      .returning();
    return newPayment;
  }

  /**
   * Update payment state.
   */
  async updateStatus(
    paymentId: string,
    status: "pending" | "completed" | "failed",
    transactionId?: string,
    rawPayload?: unknown
  ) {
    const [updated] = await db
      .update(payments)
      .set({
        status,
        ...(transactionId ? { transactionId } : {}),
        ...(rawPayload ? { rawWebhookPayload: rawPayload } : {}),
        updatedAt: new Date(),
      })
      .where(eq(payments.id, paymentId))
      .returning();
    return updated;
  }
}

export const paymentRepository = new PaymentRepository();
