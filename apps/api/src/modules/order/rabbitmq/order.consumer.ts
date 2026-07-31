import { getRabbitMQChannel, QUEUES } from "./rabbitmq.js";
import { logger } from "@repo/logger/api";

// ─── Interfaces ───────────────────────────────────────────────────────────────

interface OrderCreatedMessagePayload {
  orderId: string;
  userId: string;
  restaurantId: string;
  totalAmount: string;
  deliveryAddress: string;
  items: Array<{
    menuItemId: string;
    name: string;
    price: string;
    quantity: number;
  }>;
}

// ─── Consumer Initialization ──────────────────────────────────────────────────

/**
 * Register background consumers for all 4 queues.
 * Call this function on server boot.
 */
export async function startOrderConsumers(): Promise<void> {
  const channel = getRabbitMQChannel();

  // 1. Notification Consumer
  await channel.consume(QUEUES.NOTIFICATIONS, (msg) => {
    if (!msg) return;
    try {
      const payload: OrderCreatedMessagePayload = JSON.parse(msg.content.toString());
      logger.info("📢 [Consumer: Notification] Sending order confirmation email/SMS", {
        orderId: payload.orderId,
        userId: payload.userId,
      });
      console.log(`[Notification Worker] 📧 Confirmation email sent for Order: ${payload.orderId} to User: ${payload.userId}`);
      channel.ack(msg); // Acknowledge message delivery
    } catch (err) {
      logger.error("[Notification Worker] Processing failure", { error: err });
      // Requeue the message in case of temporary issues
      channel.nack(msg, false, true);
    }
  });

  // 2. Restaurant Consumer
  await channel.consume(QUEUES.RESTAURANT, (msg) => {
    if (!msg) return;
    try {
      const payload: OrderCreatedMessagePayload = JSON.parse(msg.content.toString());
      logger.info("🏪 [Consumer: Restaurant] Notifying restaurant about new incoming order", {
        orderId: payload.orderId,
        restaurantId: payload.restaurantId,
      });
      console.log(`[Restaurant Worker] 🏪 Restaurant ${payload.restaurantId} notified to prepare Order: ${payload.orderId}`);
      channel.ack(msg);
    } catch (err) {
      logger.error("[Restaurant Worker] Processing failure", { error: err });
      channel.nack(msg, false, true);
    }
  });

  // 3. Analytics Consumer
  await channel.consume(QUEUES.ANALYTICS, (msg) => {
    if (!msg) return;
    try {
      const payload: OrderCreatedMessagePayload = JSON.parse(msg.content.toString());
      logger.info("📊 [Consumer: Analytics] Recording order metrics in reporting warehouse", {
        orderId: payload.orderId,
        totalAmount: payload.totalAmount,
        itemCount: payload.items.length,
      });
      console.log(`[Analytics Worker] 📊 Order: ${payload.orderId} tracked. Amount: $${payload.totalAmount}`);
      channel.ack(msg);
    } catch (err) {
      logger.error("[Analytics Worker] Processing failure", { error: err });
      channel.nack(msg, false, true);
    }
  });

  // 4. Delivery Consumer
  await channel.consume(QUEUES.DELIVERY, (msg) => {
    if (!msg) return;
    try {
      const payload: OrderCreatedMessagePayload = JSON.parse(msg.content.toString());
      logger.info("🚴 [Consumer: Delivery] Initializing logistics and allocating driver route", {
        orderId: payload.orderId,
        destination: payload.deliveryAddress,
      });
      console.log(`[Delivery Worker] 🚴 Delivery route dispatch initialized to address: "${payload.deliveryAddress}" for Order: ${payload.orderId}`);
      channel.ack(msg);
    } catch (err) {
      logger.error("[Delivery Worker] Processing failure", { error: err });
      channel.nack(msg, false, true);
    }
  });

  logger.info("🚀 All 4 RabbitMQ Order Consumers have started listening.");
}
