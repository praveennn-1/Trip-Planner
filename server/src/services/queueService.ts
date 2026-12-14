import { Queue, Worker } from "bullmq";
import { getRedisConnection } from "../db/redis.js";
import { OsmOverpassConnector } from "./importConnectors.js";
import { ingestPlacesBatch } from "./ingestionService.js";
import { logger } from "../utils/logger.js";

export interface ImportJobPayload {
  pipeline: "osm_overpass";
  stateIsoCode: string;
  stateCode: string;
  limit?: number;
  triggeredBy?: string;
}

let importQueue: Queue<ImportJobPayload> | null = null;
let importWorker: Worker<ImportJobPayload> | null = null;

async function executeImportPayload(payload: ImportJobPayload) {
  const connector = new OsmOverpassConnector();
  const records = await connector.fetchByState(payload.stateIsoCode, payload.limit ?? 25);
  return ingestPlacesBatch(payload.pipeline, records, {
    stateCode: payload.stateCode,
    triggeredBy: payload.triggeredBy ?? null,
  });
}

export function initQueues() {
  const connection = getRedisConnection();
  if (!connection) return;

  if (!importQueue) {
    importQueue = new Queue<ImportJobPayload>("import-pipeline", { connection });
  }
  if (!importWorker) {
    importWorker = new Worker<ImportJobPayload>(
      "import-pipeline",
      async (job) => executeImportPayload(job.data),
      { connection },
    );
    importWorker.on("failed", (job, err) => {
      logger.error({ jobId: job?.id, err }, "BullMQ import job failed");
    });
  }
}

export async function enqueueImportJob(payload: ImportJobPayload) {
  const connection = getRedisConnection();
  if (connection && importQueue) {
    const job = await importQueue.add("state-import", payload);
    return { mode: "bullmq" as const, jobId: job.id };
  }
  const result = await executeImportPayload(payload);
  return { mode: "inline_fallback" as const, jobId: result._id.toString(), result };
}
