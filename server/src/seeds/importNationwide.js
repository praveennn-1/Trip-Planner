import { connectMongo, disconnectMongo } from "../db/mongo.js";
import { seedIndiaGeography } from "../services/geoService.js";
import { runNationwideImport } from "../services/nationwideImportService.js";
import { getCoverageReport } from "../services/coverageService.js";
import { logger } from "../utils/logger.js";
async function run() {
    await connectMongo();
    await seedIndiaGeography();
    const importResult = await runNationwideImport();
    const coverage = await getCoverageReport();
    logger.info({ importResult, summary: coverage.summary }, "Nationwide import complete");
    console.log(JSON.stringify(coverage.summary, null, 2));
    await disconnectMongo();
}
run().catch((err) => {
    logger.error({ err }, "Nationwide import failed");
    process.exit(1);
});
