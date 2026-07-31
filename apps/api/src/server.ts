import app from "./app.js";
import { logger } from "@repo/logger/api";
import { connectRedis, disconnectRedis } from "@repo/cache";
import { connectMongo, disconnectMongo } from "@repo/database/mongo";
import { connectOrderBroker, disconnectRabbitMQ } from "./modules/order/rabbitmq/rabbitmq.js";
import { startOrderConsumers } from "./modules/order/rabbitmq/order.consumer.js";

const PORT = process.env.PORT || 5000;

async function bootstrap() {
  try {
    // 1. Establish persistent database connections
    logger.info("Bootstrapping application services…");
    await connectMongo();
    await connectRedis();

    // 2. Connect to RabbitMQ and start the 4 order fanout consumers
    await connectOrderBroker();
    await startOrderConsumers();

    // 3. Fire up the HTTP Listener Engine
    const server = app.listen(PORT, () => {
      logger.info(`🚀 API Production Engine listening on port ${PORT}`);
    });

    // 4. Graceful Shutdown Handler
    const handleShutdown = async (signal: string) => {
      logger.warn(`Interception signal ${signal} received. Closing operational pipelines.`);
      server.close(async () => {
        try {
          await disconnectRabbitMQ();
          await disconnectMongo();
          await disconnectRedis();
          logger.info("Graceful shutdown completed successfully.");
          process.exit(0);
        } catch (err) {
          logger.error("Error during graceful shutdown cleanup", { error: err });
          process.exit(1);
        }
      });
    };

    process.on("SIGTERM", () => handleShutdown("SIGTERM"));
    process.on("SIGINT", () => handleShutdown("SIGINT"));
  } catch (error) {
    logger.error("❌ Failed to bootstrap application engine:", { error });
    process.exit(1);
  }
}

bootstrap();
