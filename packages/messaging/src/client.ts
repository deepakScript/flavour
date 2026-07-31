import amqp from "amqplib";

// ─── Types ────────────────────────────────────────────────────────────────────

type AmqpConnection = Awaited<ReturnType<typeof amqp.connect>>;

// ─── Connection State ─────────────────────────────────────────────────────────

let connection: AmqpConnection | null = null;
let channel: amqp.Channel | null = null;

// ─── Lifecycle ────────────────────────────────────────────────────────────────

/**
 * Connect to a RabbitMQ broker and return a channel.
 *
 * - Idempotent: if a channel is already open, returns immediately.
 * - Reads RABBITMQ_URL from the environment (falls back to amqp://localhost).
 *
 * @param exchanges  List of exchanges to assert on connection.
 * @param queues     List of queues to assert (and optionally bind) on connection.
 */
export interface ExchangeDefinition {
  name: string;
  type: "fanout" | "direct" | "topic" | "headers";
  options?: Parameters<amqp.Channel["assertExchange"]>[2];
}

export interface QueueDefinition {
  name: string;
  exchange?: string;   // If set, the queue is bound to this exchange
  routingKey?: string; // Routing key used when binding (empty string for fanout)
  options?: Parameters<amqp.Channel["assertQueue"]>[1];
}

export async function connectRabbitMQ(
  exchanges: ExchangeDefinition[] = [],
  queues: QueueDefinition[] = []
): Promise<void> {
  if (channel) return; // Already connected

  const url = process.env.RABBITMQ_URL ?? "amqp://localhost";

  try {
    connection = await amqp.connect(url);
    channel = await connection.createChannel();

    console.log(`[RabbitMQ] ✅ Connected to ${url}`);

    // Assert exchanges
    for (const ex of exchanges) {
      await channel.assertExchange(ex.name, ex.type, { durable: true, ...ex.options });
      console.log(`[RabbitMQ] Exchange asserted: "${ex.name}" (${ex.type})`);
    }

    // Assert queues and optionally bind them
    for (const q of queues) {
      await channel.assertQueue(q.name, { durable: true, ...q.options });
      if (q.exchange) {
        await channel.bindQueue(q.name, q.exchange, q.routingKey ?? "");
        console.log(`[RabbitMQ] Queue "${q.name}" bound ➜ exchange "${q.exchange}"`);
      } else {
        console.log(`[RabbitMQ] Queue asserted: "${q.name}"`);
      }
    }
  } catch (error) {
    console.error("[RabbitMQ] ❌ Connection failure:", error);
    throw error;
  }
}

/**
 * Cleanly close the channel and connection.
 * Safe to call even if not yet connected.
 */
export async function disconnectRabbitMQ(): Promise<void> {
  try {
    if (channel) {
      await channel.close();
      channel = null;
    }
    if (connection) {
      await (connection as { close(): Promise<void> }).close();
      connection = null;
    }
    console.log("[RabbitMQ] Disconnected successfully.");
  } catch (error) {
    console.error("[RabbitMQ] Error during disconnection:", error);
  }
}

// ─── Channel Access ───────────────────────────────────────────────────────────

/**
 * Returns the active Channel singleton.
 * Throws if {@link connectRabbitMQ} has not been called yet.
 */
export function getRabbitMQChannel(): amqp.Channel {
  if (!channel) {
    throw new Error(
      "[RabbitMQ] Channel is not open. Ensure connectRabbitMQ() is called during bootstrap."
    );
  }
  return channel;
}

// ─── Publisher Helpers ────────────────────────────────────────────────────────

/**
 * Publish a JSON-serialisable message to an exchange.
 * Messages are marked persistent so they survive broker restarts.
 */
export function publish(exchange: string, routingKey: string, data: unknown): boolean {
  const ch = getRabbitMQChannel();
  const payload = Buffer.from(JSON.stringify(data));
  return ch.publish(exchange, routingKey, payload, { persistent: true });
}

/**
 * Send a JSON-serialisable message directly to a named queue (bypasses exchange).
 */
export function sendToQueue(queue: string, data: unknown): boolean {
  const ch = getRabbitMQChannel();
  const payload = Buffer.from(JSON.stringify(data));
  return ch.sendToQueue(queue, payload, { persistent: true });
}
