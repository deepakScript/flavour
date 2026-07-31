import { connectRabbitMQ, disconnectRabbitMQ, getRabbitMQChannel, publish } from "@repo/messaging";
import type { ExchangeDefinition, QueueDefinition } from "@repo/messaging";

// ─── Order Event Config ───────────────────────────────────────────────────────

export const ORDER_EXCHANGE = "order.created";

export const QUEUES = {
  NOTIFICATIONS: "order.notifications",
  RESTAURANT:    "order.restaurant",
  ANALYTICS:     "order.analytics",
  DELIVERY:      "order.delivery",
} as const;

const ORDER_EXCHANGES: ExchangeDefinition[] = [
  { name: ORDER_EXCHANGE, type: "fanout" },
];

const ORDER_QUEUES: QueueDefinition[] = Object.values(QUEUES).map((name) => ({
  name,
  exchange: ORDER_EXCHANGE,
  routingKey: "", // fanout ignores routing keys
}));

// ─── Re-exported lifecycle  ───────────────────────────────────────────────────

/** Connect RabbitMQ and declare the order fanout exchange + 4 queues. */
export async function connectOrderBroker(): Promise<void> {
  await connectRabbitMQ(ORDER_EXCHANGES, ORDER_QUEUES);
}

export { disconnectRabbitMQ, getRabbitMQChannel };

// ─── Publisher ────────────────────────────────────────────────────────────────

/**
 * Publish an order-created event to the fanout exchange.
 * All 4 bound queues (notifications, restaurant, analytics, delivery) receive a copy.
 */
export function publishOrderCreated(orderData: unknown): boolean {
  return publish(ORDER_EXCHANGE, "", orderData);
}
