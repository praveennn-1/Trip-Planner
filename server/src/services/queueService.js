import { Queue, Worker } from "bullmq";
import { getRedisConnection } from "../db/redis.js";
import { OsmOverpassConnector } from "./importConnectors.js";
import { ingestPlacesBatch } from "./ingestionService.js";
import { logger } from "../utils/logger.js";
let importQueue = null;
let importWorker = null;
async function executeImportPayload(payload) {
    const connector = new OsmOverpassConnector();
    const records = await connector.fetchByState(payload.stateIsoCode, payload.limit ?? 25);
    return ingestPlacesBatch(payload.pipeline, records, {
        stateCode: payload.stateCode,
        triggeredBy: payload.triggeredBy ?? null,
    });
}
export function initQueues() {
    const connection = getRedisConnection();
    if (!connection)
        return;
    if (!importQueue) {
        importQueue = new Queue("import-pipeline", { connection });
    }
    if (!importWorker) {
        importWorker = new Worker("import-pipeline", async (job) => executeImportPayload(job.data), { connection });
        importWorker.on("failed", (job, err) => {
            logger.error({ jobId: job?.id, err }, "BullMQ import job failed");
        });
    }
}
export async function enqueueImportJob(payload) {
    const connection = getRedisConnection();
    if (connection && importQueue) {
        const job = await importQueue.add("state-import", payload);
        return { mode: "bullmq", jobId: job.id };
    }
    const result = await executeImportPayload(payload);
    return { mode: "inline_fallback", jobId: result._id.toString(), result };
}
