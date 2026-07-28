import { createLogger, transports, format } from "winston";
import { baseFormat, consoleLogFormat } from "./shared.js";

// Safe console-only runtime for web browsers/dashboards
export const logger = createLogger({
  format: baseFormat,
  defaultMeta: { service: "web-client" },
  transports: [
    new transports.Console({
      format: format.combine(format.colorize(), format.timestamp(), consoleLogFormat),
    }),
  ],
});
