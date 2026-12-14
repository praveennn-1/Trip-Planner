import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { env } from "../config/env.js";
import { logger } from "../utils/logger.js";

let memoryServer: MongoMemoryServer | null = null;

export async function connectMongo(): Promise<void> {
  if (mongoose.connection.readyState === 1) return;

  let uri = env.MONGODB_URI;
  if (env.USE_IN_MEMORY_DB || env.NODE_ENV === "test") {
    memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri("bharatyatra");
    logger.info({ uri }, "Connected to in-memory MongoDB");
  }

  await mongoose.connect(uri);
  logger.info("MongoDB connection established");
}

export async function disconnectMongo(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
