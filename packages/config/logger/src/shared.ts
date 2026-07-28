import { createLogger, transports, format, type Logger } from "winston";
import path from "path";
import DailyRotateFile from "winston-daily-rotate-file";

const isProduction = process.env.NODE_ENV === "production";
const logDir = process.env.LOG_DIR || "./logs"; // Passed via app env validation layer
const logLevel = process.env.LOG_LEVEL || (isProduction ? "warn" : "debug");

// Shared format matching your setup
export const baseFormat = format.combine(
  format.timestamp({ format: "YYYY-MM-DD HH:mm:ss" }),
  format.errors({ stack: true }),
  format.json()
);

// Human-friendly console formatter
export const consoleLogFormat = format.printf(({ level, message, timestamp, stack }) => {
  return `${timestamp} [${level}]: ${stack || message}`;
});

export const createWinstonLogger = (serviceName: string): Logger => {
  const serviceLogDir = path.join(logDir, serviceName);

  const dailyRotateFile = new DailyRotateFile({
    level: logLevel,
    filename: `${serviceLogDir}/%DATE%-result.log`,
    datePattern: "YYYY-MM-DD",
    zippedArchive: true,
    handleExceptions: true,
    maxSize: "20m",
    maxFiles: "14d",
    format: baseFormat,
  });

  const logger = createLogger({
    format: baseFormat,
    defaultMeta: { service: serviceName }, // Auto-tags logs by app
    transports: [
      // Split Error Logs Target
      new transports.File({
        filename: path.join(serviceLogDir, "error.log"),
        level: "error",
      }),
      // Combined Normal Logs Target
      new transports.File({
        filename: path.join(serviceLogDir, "combined.log"),
      }),
      dailyRotateFile,
    ],
    exceptionHandlers: [
      new transports.File({ filename: path.join(serviceLogDir, "exceptions.log") }),
    ],
    rejectionHandlers: [
      new transports.File({ filename: path.join(serviceLogDir, "rejections.log") }),
    ],
  });

  // Attach interactive coloring output only for local developer workflows
  if (!isProduction) {
    logger.add(
      new transports.Console({
        format: format.combine(format.colorize(), format.timestamp(), consoleLogFormat),
      })
    );
  }

  return logger;
};
