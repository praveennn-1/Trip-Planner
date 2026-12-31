import { connectMongo, disconnectMongo } from "../db/mongo.js";
import { seedCostRateTables } from "../services/costEngineService.js";
import { logger } from "../utils/logger.js";
async function run() {
    await connectMongo();
    const count = await seedCostRateTables();
    logger.info({ count }, "Seeded INR cost rate tables");
    await disconnectMongo();
}
run().catch((err) => {
    logger.error({ err }, "Cost rate seed failed");
    process.exit(1);
});
