import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { env } from "../config/env.js";
import { logger } from "../utils/logger.js";
let memoryServer = null;
export async function connectMongo() {
    if (mongoose.connection.readyState === 1)
        return;
    let uri = env.MONGODB_URI;
    if (env.USE_IN_MEMORY_DB || env.NODE_ENV === "test") {
        memoryServer = await MongoMemoryServer.create();
        uri = memoryServer.getUri("bharatyatra");
        logger.info({ uri }, "Connected to in-memory MongoDB");
    }
    await mongoose.connect(uri);
    logger.info("MongoDB connection established");
}
export async function disconnectMongo() {
    if (mongoose.connection.readyState !== 0) {
        await mongoose.disconnect();
    }
    if (memoryServer) {
        await memoryServer.stop();
        memoryServer = null;
    }
}
