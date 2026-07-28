import { createWinstonLogger } from "./shared.js";

export const logger = createWinstonLogger("api-service");

// Re-export Winston types so consumer packages remain clean
export type { Logger } from "winston";
