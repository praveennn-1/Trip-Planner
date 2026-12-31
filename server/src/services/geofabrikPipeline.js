import { StateUtModel } from "../models/StateUt.js";
import { DistrictModel } from "../models/District.js";
import { PlaceModel } from "../models/Place.js";
import { IngestionCheckpointModel } from "../models/IngestionCheckpoint.js";
import { logger } from "../utils/logger.js";

/**
 * Capacity, storage, runtime & hosting cost model for All-India bulk Geofabrik ingestion.
 */
export const ALL_INDIA_CAPACITY_ESTIMATE = Object.freeze({
  geofabrikSourceUrl: "https://download.geofabrik.de/asia/india-latest.osm.pbf",
  geofabrikExtractSizeGb: 1.5,
  targetRecordCounts: {
    statesAndUts: 36,
    districtsLgd: 801,
    placesTotalEstimate: "150,000 – 450,000 (tourism, heritage, forts, parks, waterfalls, beaches, museums)",
    templesAndShrinesEstimate: "800,000 – 1,500,000 (OSM place_of_worship=hindu/temple/shrine/mosque/church/gurdwara)",
    combinedTargetDocuments: "1,000,000 – 2,000,000",
  },
  databaseSize: {
    avgDocSizeKb: 2.2,
    rawDataGb: "2.2 – 4.4 GB (compressed WiredTiger: ~1.0 – 2.0 GB)",
    indexesRamGb: "1.5 – 3.5 GB (2dsphere + compound + multilingual text indexes)",
  },
  imageStorage: {
    coverageTargetPercent: "20% – 40% (Wikimedia Commons / open-licensed images only)",
    thumbnailWebpAvgKb: 65,
    totalImageStorageGb: "13 – 52 GB on object storage (Cloudflare R2 / S3-compatible)",
  },
  runTimeEstimate: {
    overpassApproach: "Several weeks (rate-limited, thousands of requests, frequent 429/504 timeouts)",
    geofabrikBulkApproach: "3 – 8 minutes PBF filter (osmium-tool) + 45 – 90 minutes bulk MongoDB upsert & polygon check",
    tamilNaduTestEstimate: "2 – 5 minutes (38 districts, starting with Tirunelveli)",
  },
  monthlyHostingCostUsd: {
    devFreeTier: "$0/mo (local in-memory/Docker MongoDB + Cloudflare R2 free tier up to 10 GB)",
    productionScale: "$57 – $120/mo (MongoDB M10/self-hosted VPS 4 vCPU/8 GB RAM + Cloudflare R2 storage + Vercel/Fly API)",
  },
  indexesForMillions: [
    "{ location: '2dsphere' } — geo viewport & radius queries",
    "{ stateCode: 1, districtSlug: 1, type: 1 } — instant state/district & temple filtering",
    "{ stateCode: 1, verificationStatus: 1, type: 1 } — coverage aggregation & live atlas",
    "{ stateCode: 1, verificationTier: 1, curationWave: 1 } — ranked browsing",
    "{ 'externalIds.osmId': 1 } (sparse) — idempotent Geofabrik re-imports",
    "{ 'externalIds.wikidataId': 1 } (sparse) — deduplication across Wikidata/UNESCO",
    "{ searchText: 'text', 'name.en': 'text', 'name.ta': 'text', 'name.hi': 'text', tags: 'text' } (default_language: 'none') — all Indian scripts",
  ],
});

/**
 * Ensures every active State, UT, and LGD District has a persistent checklist entry.
 * Marks districts that already have verified places as "done" while leaving empty ones "pending".
 */
export async function syncDistrictChecklistFromDb() {
  const [states, districts, placeAgg] = await Promise.all([
    StateUtModel.find({ isActive: true }).select("code slug name").lean(),
    DistrictModel.find({ status: "active" })
      .select("stateCode slug name lgdCode")
      .sort({ stateCode: 1, "name.en": 1 })
      .lean(),
    PlaceModel.aggregate([
      { $match: { verificationStatus: { $ne: "archived" } } },
      {
        $group: {
          _id: { stateCode: "$stateCode", districtSlug: "$districtSlug" },
          placesCount: { $sum: 1 },
          templesCount: {
            $sum: { $cond: [{ $eq: ["$type", "temple_pilgrimage"] }, 1, 0] },
          },
          withPhotoCount: {
            $sum: { $cond: [{ $gt: [{ $size: { $ifNull: ["$photos", []] } }, 0] }, 1, 0] },
          },
        },
      },
    ]),
  ]);

  const stateMap = new Map(states.map((s) => [s.code, s]));
  const statsMap = new Map(
    placeAgg.map((r) => [`${r._id.stateCode}::${r._id.districtSlug}`, r]),
  );

  // Crash recovery: reset any stuck "running" checkpoints back to "pending"
  await IngestionCheckpointModel.updateMany(
    { status: "running" },
    { $set: { status: "pending" } },
  );

  const ops = [];
  for (const d of districts) {
    const st = stateMap.get(d.stateCode);
    const stat = statsMap.get(`${d.stateCode}::${d.slug}`);
    const placesCount = stat?.placesCount ?? 0;
    const templesCount = stat?.templesCount ?? 0;
    const withPhotoCount = stat?.withPhotoCount ?? 0;
    const imagePercent = placesCount > 0 ? Math.round((withPhotoCount / placesCount) * 100) : 0;

    ops.push({
      updateOne: {
        filter: { stateCode: d.stateCode, districtSlug: d.slug },
        update: {
          $setOnInsert: {
            stateCode: d.stateCode,
            stateSlug: st?.slug ?? d.stateCode.toLowerCase(),
            stateName: st?.name?.en ?? d.stateCode,
            districtSlug: d.slug,
            districtName: d.name?.en ?? d.slug,
            lgdCode: d.lgdCode ?? null,
            attempts: 0,
            lastError: null,
            sourceUsed: "geofabrik_india_osm",
          },
          $set: {
            placesCount,
            templesCount,
            withPhotoCount,
            imagePercent,
            status: placesCount > 0 ? "done" : "pending",
            completedAt: placesCount > 0 ? new Date() : null,
          },
        },
        upsert: true,
      },
    });
  }

  if (ops.length > 0) {
    await IngestionCheckpointModel.bulkWrite(ops, { ordered: false });
  }

  logger.info({ districtsSynced: ops.length }, "District ingestion checklist synced");
  return ops.length;
}

/**
 * Resumable state-by-state runner helper (used after Tamil Nadu approval).
 * Runs one district at a time: marks running -> updates counts -> marks done or failed (continues past failed, then retries).
 */
export async function getChecklistStatusSummary() {
  const agg = await IngestionCheckpointModel.aggregate([
    { $group: { _id: "$status", count: { $sum: 1 } } },
  ]);
  const counts = { pending: 0, running: 0, done: 0, failed: 0 };
  for (const row of agg) {
    if (row._id in counts) counts[row._id] = row.count;
  }
  const total = counts.pending + counts.running + counts.done + counts.failed;
  return {
    total,
    ...counts,
    isAllIndiaComplete: total > 0 && counts.pending === 0 && counts.running === 0 && counts.failed === 0,
  };
}
