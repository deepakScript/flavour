import mongoose from "mongoose";

// ─── Connection State tracking ───────────────────────────────────────────────

let isConnected = false;

// ─── Lifecycle Operations ─────────────────────────────────────────────────────

/**
 * Establish a production-ready connection to MongoDB using Mongoose.
 * Safe to call multiple times (idempotent); subsequent calls resolve immediately.
 *
 * @param customUri - Optional connection URI (defaults to MONGODB_URI env var)
 */
export async function connectMongo(customUri?: string): Promise<void> {
  if (isConnected || mongoose.connection.readyState === 1) {
    return;
  }

  const uri = customUri ?? process.env.MONGODB_URI ?? "mongodb://localhost:27017/flavour";

  // Register connection lifecycle listeners
  mongoose.connection.on("connected", () => {
    // Strip credentials for secure logging
    const safeUri = uri.replace(/\/\/.*@/, "//<credentials>@");
    console.log(`[MongoDB] Successfully connected to ${safeUri}`);
    isConnected = true;
  });

  mongoose.connection.on("error", (err: Error) => {
    console.error("[MongoDB] Connection error occurred:", err.message);
  });

  mongoose.connection.on("disconnected", () => {
    console.warn("[MongoDB] Connection disconnected.");
    isConnected = false;
  });

  try {
    await mongoose.connect(uri, {
      maxPoolSize: 10,                 // Keeps up to 10 socket connections open
      minPoolSize: 2,                  // Maintains at least 2 connections active
      serverSelectionTimeoutMS: 5000,  // Timeout after 5s if replica set is down
      socketTimeoutMS: 45000,          // Close inactive sockets after 45s
    });
  } catch (error) {
    console.error("[MongoDB] Initial connection attempt failed:", error);
    throw error;
  }
}

/**
 * Cleanly disconnect from MongoDB.
 * Recommended for invocation during application shutdown/teardown processes.
 */
export async function disconnectMongo(): Promise<void> {
  if (!isConnected && mongoose.connection.readyState === 0) {
    return;
  }

  try {
    await mongoose.disconnect();
    isConnected = false;
    console.log("[MongoDB] Disconnected successfully.");
  } catch (error) {
    console.error("[MongoDB] Error during disconnection:", error);
    throw error;
  }
}
