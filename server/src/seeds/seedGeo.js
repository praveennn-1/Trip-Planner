import { connectMongo, disconnectMongo } from "../db/mongo.js";
import { seedIndiaGeography } from "../services/geoService.js";
import { logger } from "../utils/logger.js";
async function run() {
    await connectMongo();
    const result = await seedIndiaGeography();
    logger.info(result, "Geography seed complete");
    await disconnectMongo();
}
run().catch((err) => {
    logger.error({ err }, "Geography seed failed");
    process.exit(1);
});
