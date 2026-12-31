import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { StateUtModel } from "../models/StateUt.js";
import { DistrictModel } from "../models/District.js";
import { PlaceModel } from "../models/Place.js";
import { IngestionCheckpointModel } from "../models/IngestionCheckpoint.js";
import {
  ALL_INDIA_CAPACITY_ESTIMATE,
  getChecklistStatusSummary,
  syncDistrictChecklistFromDb,
} from "./geofabrikPipeline.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SOURCES_PATH = path.resolve(__dirname, "../data/india-official-sources.json");

let cachedOfficialSources = null;
export function getOfficialSourcesRegistry() {
  if (!cachedOfficialSources) {
    cachedOfficialSources = JSON.parse(fs.readFileSync(SOURCES_PATH, "utf8"));
  }
  return cachedOfficialSources;
}

export async function getCoverageReport(stateCodeFilter) {
  const totalCheckpoints = await IngestionCheckpointModel.countDocuments();
  if (totalCheckpoints < 800) {
    await syncDistrictChecklistFromDb();
  }

  const stateMatch = stateCodeFilter
    ? { isActive: true, code: stateCodeFilter.toUpperCase() }
    : { isActive: true };

  const [states, districtAgg, placeAgg, districtPlaceAgg, checkpointSummary, checkpointDocs] =
    await Promise.all([
      StateUtModel.find(stateMatch)
        .select("code slug name kind curationWave region")
        .sort({ curationWave: 1, "name.en": 1 })
        .lean(),
      DistrictModel.aggregate([
        { $match: { status: "active" } },
        { $group: { _id: "$stateCode", totalDistricts: { $sum: 1 } } },
      ]),
      PlaceModel.aggregate([
        { $match: { verificationStatus: { $ne: "archived" } } },
        {
          $group: {
            _id: "$stateCode",
            totalPlaces: { $sum: 1 },
            totalTemples: {
              $sum: { $cond: [{ $eq: ["$type", "temple_pilgrimage"] }, 1, 0] },
            },
            withPhotos: {
              $sum: { $cond: [{ $gt: [{ $size: { $ifNull: ["$photos", []] } }, 0] }, 1, 0] },
            },
            tier1: {
              $sum: { $cond: [{ $eq: ["$verificationTier", "tier1_hero"] }, 1, 0] },
            },
            tier2: {
              $sum: { $cond: [{ $eq: ["$verificationTier", "tier2_standard"] }, 1, 0] },
            },
            tier3: {
              $sum: { $cond: [{ $eq: ["$verificationTier", "tier3_long_tail"] }, 1, 0] },
            },
            unverifiedFees: {
              $sum: { $cond: ["$keyNotes.entryFees.isUnverified", 1, 0] },
            },
            unverifiedHours: {
              $sum: { $cond: ["$keyNotes.openingHours.isUnverified", 1, 0] },
            },
          },
        },
      ]),
      PlaceModel.aggregate([
        { $match: { verificationStatus: { $ne: "archived" } } },
        {
          $group: {
            _id: { stateCode: "$stateCode", districtSlug: "$districtSlug" },
            count: { $sum: 1 },
            templesCount: {
              $sum: { $cond: [{ $eq: ["$type", "temple_pilgrimage"] }, 1, 0] },
            },
            withPhotos: {
              $sum: { $cond: [{ $gt: [{ $size: { $ifNull: ["$photos", []] } }, 0] }, 1, 0] },
            },
          },
        },
      ]),
      getChecklistStatusSummary(),
      IngestionCheckpointModel.find(
        stateCodeFilter ? { stateCode: stateCodeFilter.toUpperCase() } : {},
      )
        .select("stateCode districtSlug districtName lgdCode status placesCount templesCount withPhotoCount imagePercent attempts lastError")
        .sort({ stateCode: 1, districtName: 1 })
        .lean(),
    ]);

  const sourcesRegistry = getOfficialSourcesRegistry();
  const distCountMap = new Map(districtAgg.map((d) => [d._id, d.totalDistricts]));
  const placeMap = new Map(placeAgg.map((p) => [p._id, p]));
  const coveredDistrictsByState = new Map();
  for (const row of districtPlaceAgg) {
    coveredDistrictsByState.set(
      row._id.stateCode,
      (coveredDistrictsByState.get(row._id.stateCode) ?? 0) + 1,
    );
  }

  const stateStatusMap = new Map();
  for (const cp of checkpointDocs) {
    const cur = stateStatusMap.get(cp.stateCode) ?? {
      pending: 0,
      running: 0,
      done: 0,
      failed: 0,
      lowOrZero: 0,
    };
    if (cp.status in cur) cur[cp.status] += 1;
    if ((cp.placesCount ?? 0) < 3) cur.lowOrZero += 1;
    stateStatusMap.set(cp.stateCode, cur);
  }

  const byState = states.map((s) => {
    const p = placeMap.get(s.code);
    const totalDistricts = distCountMap.get(s.code) ?? 0;
    const districtsWithPlaces = coveredDistrictsByState.get(s.code) ?? 0;
    const totalPlaces = p?.totalPlaces ?? 0;
    const withPhotos = p?.withPhotos ?? 0;
    const stChecklist = stateStatusMap.get(s.code) ?? {
      pending: 0,
      running: 0,
      done: 0,
      failed: 0,
      lowOrZero: totalDistricts,
    };
    const officialSources = sourcesRegistry.states?.[s.code] ?? null;

    return {
      code: s.code,
      slug: s.slug,
      name: s.name.en,
      kind: s.kind,
      curationWave: s.curationWave,
      totalDistricts,
      districtsWithPlaces,
      totalPlaces,
      totalTemples: p?.totalTemples ?? 0,
      withPhotos,
      imagePercentage: totalPlaces > 0 ? Math.round((withPhotos / totalPlaces) * 100) : 0,
      tier1Hero: p?.tier1 ?? 0,
      tier2Standard: p?.tier2 ?? 0,
      tier3LongTail: p?.tier3 ?? 0,
      unverifiedFees: p?.unverifiedFees ?? 0,
      unverifiedHours: p?.unverifiedHours ?? 0,
      checklist: stChecklist,
      officialSources,
    };
  });

  const zeroOrLowDistricts = checkpointDocs
    .filter((d) => (d.placesCount ?? 0) < 3)
    .map((d) => ({
      stateCode: d.stateCode,
      districtSlug: d.districtSlug,
      districtName: d.districtName,
      lgdCode: d.lgdCode,
      status: d.status,
      placesCount: d.placesCount ?? 0,
      templesCount: d.templesCount ?? 0,
    }));

  const districtBreakdown = stateCodeFilter
    ? checkpointDocs.map((d) => ({
        stateCode: d.stateCode,
        slug: d.districtSlug,
        name: d.districtName,
        lgdCode: d.lgdCode,
        status: d.status,
        placeCount: d.placesCount ?? 0,
        templesCount: d.templesCount ?? 0,
        withPhotoCount: d.withPhotoCount ?? 0,
        imagePercentage: d.imagePercent ?? 0,
        attempts: d.attempts ?? 0,
        lastError: d.lastError ?? null,
      }))
    : [];

  const totalPlacesAll = byState.reduce((a, b) => a + b.totalPlaces, 0);
  const totalPhotosAll = byState.reduce((a, b) => a + b.withPhotos, 0);

  return {
    generatedAt: new Date().toISOString(),
    summary: {
      statesAndUtsCovered: byState.filter((s) => s.totalPlaces > 0).length,
      totalStatesAndUts: byState.length,
      totalDistricts: byState.reduce((a, b) => a + b.totalDistricts, 0),
      districtsWithPlaces: byState.reduce((a, b) => a + b.districtsWithPlaces, 0),
      totalPlaces: totalPlacesAll,
      totalTemples: byState.reduce((a, b) => a + b.totalTemples, 0),
      withPhotos: totalPhotosAll,
      imagePercentage:
        totalPlacesAll > 0 ? Math.round((totalPhotosAll / totalPlacesAll) * 100) : 0,
      zeroOrLowDistrictCount: zeroOrLowDistricts.length,
      tier1Hero: byState.reduce((a, b) => a + b.tier1Hero, 0),
      tier2Standard: byState.reduce((a, b) => a + b.tier2Standard, 0),
      tier3LongTail: byState.reduce((a, b) => a + b.tier3LongTail, 0),
    },
    checklistSummary: checkpointSummary,
    capacityEstimate: ALL_INDIA_CAPACITY_ESTIMATE,
    globalSources: sourcesRegistry.globalSources,
    byState,
    districtBreakdown,
    zeroOrLowDistricts: zeroOrLowDistricts.slice(0, 120),
  };
}
