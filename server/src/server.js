import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { connectMongo, disconnectMongo } from "./db/mongo.js";
import { disconnectRedis } from "./db/redis.js";
import { initQueues } from "./services/queueService.js";
import { bootstrapAllData } from "./seeds/bootstrapDev.js";
import { logger } from "./utils/logger.js";
async function start() {
    await connectMongo();
    if (env.USE_IN_MEMORY_DB && env.NODE_ENV !== "production") {
        await bootstrapAllData();
    }
    initQueues();
    const app = createApp();
    const server = app.listen(env.PORT, () => {
        logger.info({ port: env.PORT, app: env.APP_NAME }, "BharatYatra API listening");
    });
    const shutdown = async () => {
        logger.info("Shutting down BharatYatra API...");
        server.close(async () => {
            await disconnectRedis();
            await disconnectMongo();
            process.exit(0);
        });
    };
    process.on("SIGINT", shutdown);
    process.on("SIGTERM", shutdown);
}
start().catch((err) => {
    logger.error({ err }, "Failed to start BharatYatra API");
    process.exit(1);
});
