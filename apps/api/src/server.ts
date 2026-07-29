import app from "./app";
import { logger } from "@repo/logger/api";

const PORT = process.env.PORT || 5000;

// Graceful Shutdown Handler to clean up server processes when closing containers
const handleShutdown = (signal: string) => {
  logger.warn(`Interception signal ${signal} received. Closing operational pipelines.`);
  process.exit(0);
};

process.on("SIGTERM", () => handleShutdown("SIGTERM"));
process.on("SIGINT", () => handleShutdown("SIGINT"));

// Fire up the HTTP Listener Engine
app.listen(PORT, () => {
  logger.info(`🚀 API Production Engine listening explicitly over port ${PORT}`);
});
