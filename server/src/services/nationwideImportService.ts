import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  haversineKm,
  isPointInGeoPolygon,
  isWithinIndiaBounds,
  type GeoPolygon,
  type PlaceType,
  type VerificationTier,
} from "@bharatyatra/shared";
import { StateUtModel } from "../models/StateUt.js";
import { DistrictModel } from "../models/District.js";
import { PlaceModel } from "../models/Place.js";
import { ImportJobModel } from "../models/ImportJob.js";
import { indexPlacesInSearch } from "./searchService.js";
import { logger } from "../utils/logger.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, "../data");

interface SeedPlaceRow {
  wikidataId: string;
  nameEn: string;
  nameTa?: string;
  nameHi?: string;
  type: PlaceType;
  tags: string[];
  coordinates: [number, number];
  suggestedTier: VerificationTier;
  description?: string;
  unescoId?: string;
  photo?: {
    url: string;
    caption: string;
    attribution: string;
    license: string;
    sourceUrl: string | null;
  };
  sources: Array<{
    source: string;
    sourceUrl: string | null;
    license: string;
    excerpt?: string;
  }>;
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export async function runNationwideImport(options?: { maxPerTier?: number }) {
  const existingCount = await PlaceModel.countDocuments();
  if (existingCount >= 500) {
    return { skipped: true, existingCount };
  }

  const rawPlaces = JSON.parse(
    fs.readFileSync(path.join(DATA_DIR, "india-places.json"), "utf8"),
  ) as SeedPlaceRow[];

  const [states, districts] = await Promise.all([
    StateUtModel.find({ isActive: true }).lean(),
    DistrictModel.find({ status: "active" }).lean(),
  ]);

  const districtsByState = new Map<string, typeof districts>();
  for (const d of districts) {
    const arr = districtsByState.get(d.stateCode) ?? [];
    arr.push(d);
    districtsByState.set(d.stateCode, arr);
  }

  const resolveInMemory = (lng: number, lat: number) => {
    if (!isWithinIndiaBounds(lng, lat)) return null;
    let state = states.find(
      (s) =>
        lng >= s.bbox[0] &&
        lng <= s.bbox[2] &&
        lat >= s.bbox[1] &&
        lat <= s.bbox[3] &&
        isPointInGeoPolygon(lng, lat, s.boundary as GeoPolygon),
    );
    if (!state) {
      // Nearest state centroid within 150km for coastal islands
      let bestDist = 150;
      for (const s of states) {
        const d = haversineKm(lat, lng, s.centroid.coordinates[1], s.centroid.coordinates[0]);
        if (d < bestDist) {
          bestDist = d;
          state = s;
        }
      }
    }
    if (!state) return null;

    const stateDistricts = districtsByState.get(state.code) ?? [];
    let district = stateDistricts.find(
      (d) =>
        lng >= d.bbox[0] &&
        lng <= d.bbox[2] &&
        lat >= d.bbox[1] &&
        lat <= d.bbox[3] &&
        isPointInGeoPolygon(lng, lat, d.boundary as GeoPolygon),
    );
    if (!district && stateDistricts.length > 0) {
      let bestDist = Infinity;
      for (const d of stateDistricts) {
        const dist = haversineKm(lat, lng, d.centroid.coordinates[1], d.centroid.coordinates[0]);
        if (dist < bestDist) {
          bestDist = dist;
          district = d;
        }
      }
    }
    if (!district) return null;
    return { state, district };
  };

  const tiersOrder: VerificationTier[] = [
    "tier3_long_tail",
    "tier2_standard",
    "tier1_hero",
  ];

  const usedSlugs = new Set<string>(
    (await PlaceModel.find().select("slug").lean()).map((p) => p.slug),
  );
  const seenWids = new Set<string>(
    (await PlaceModel.find().select("externalIds.wikidataId").lean())
      .map((p) => p.externalIds?.wikidataId)
      .filter((v): v is string => Boolean(v)),
  );

  const summary: Record<string, number> = {};
  const now = new Date();

  for (const tier of tiersOrder) {
    let rows = rawPlaces.filter((p) => p.suggestedTier === tier);
    if (options?.maxPerTier) {
      rows = rows.slice(0, options.maxPerTier);
    }

    const job = await ImportJobModel.create({
      pipeline: "nationwide_seed",
      stateCode: null,
      status: "running",
      startedAt: new Date(),
      stats: {
        fetched: rows.length,
        inserted: 0,
        updated: 0,
        deduplicated: 0,
        rejectedPolygon: 0,
        errors: 0,
      },
      logs: [`Importing ${tier} (${rows.length} records)`],
    });

    const docsToInsert: Array<Record<string, unknown>> = [];

    for (const row of rows) {
      if (seenWids.has(row.wikidataId)) {
        job.stats.deduplicated += 1;
        continue;
      }
      const resolved = resolveInMemory(row.coordinates[0], row.coordinates[1]);
      if (!resolved) {
        job.stats.rejectedPolygon += 1;
        continue;
      }

      seenWids.add(row.wikidataId);
      let slug = slugify(`${row.nameEn}-${resolved.district.slug}-${resolved.state.code}`);
      if (!slug || usedSlugs.has(slug)) {
        slug = `${slug || "place"}-${row.wikidataId.toLowerCase()}`;
      }
      usedSlugs.add(slug);

      const sourceRecords = row.sources.map((s) => ({
        source: s.source,
        sourceUrl: s.sourceUrl,
        license: s.license,
        fetchedAt: now,
        lastVerified: tier === "tier1_hero" ? now : null,
      }));
      const primaryProv = sourceRecords[0];

      docsToInsert.push({
        slug,
        name: {
          en: row.nameEn,
          ta: row.nameTa,
          hi: row.nameHi,
        },
        type: row.type,
        tags: row.tags,
        stateId: resolved.state._id,
        districtId: resolved.district._id,
        stateCode: resolved.state.code,
        districtSlug: resolved.district.slug,
        location: { type: "Point", coordinates: row.coordinates },
        polygonValidated: true,
        verificationTier: tier,
        verificationStatus:
          tier === "tier1_hero"
            ? "verified"
            : tier === "tier2_standard"
              ? "auto_checked"
              : "needs_verification",
        curationWave: resolved.state.curationWave,
        photos: row.photo ? [{ ...row.photo, fetchedAt: now }] : [],
        keyNotes: {
          description: { value: row.description ?? null, provenance: primaryProv },
          historySignificance: { value: null },
          bestSeason: { months: resolved.state.bestMonths, label: null, provenance: primaryProv },
          bestTimeOfDay: { value: null },
          openingHours: { value: null, isUnverified: true },
          closedDays: { value: [], isUnverified: true },
          entryFees: {
            indianAdultInr: null,
            indianChildInr: null,
            foreignAdultInr: null,
            cameraFeeInr: null,
            notes: null,
            isUnverified: true,
          },
          recommendedDurationMinutes: { value: null },
          crowdLevelByMonth: {},
          dressCodeAndEtiquette: { value: null },
          darshanOrTicketBookingLinks: [],
          safariSeasonsAndMonsoonClosures: { openMonths: [], closureNote: null },
          permits: {
            required: ["AR", "MZ", "NL", "MN", "SK", "LA", "AN", "LD"].includes(
              resolved.state.code,
            ),
            permitType: "unverified",
            notes: null,
            officialUrl: null,
          },
          altitudeMeters: null,
          acclimatizationNotes: null,
          accessibility: { wheelchairAccessible: null, stepFree: null, notes: null },
          safetyAndAdvisories: [],
          nearestHubs: {
            railway: { name: null, distanceKm: null, isUnverified: true },
            busStand: { name: null, distanceKm: null, isUnverified: true },
            airport: { name: null, distanceKm: null, isUnverified: true },
          },
          howToReach: [],
          nearbyPlaceIds: [],
          nearbyFood: [],
          facilities: [],
          festivals: [],
          localTips: [],
        },
        externalIds: {
          wikidataId: row.wikidataId,
          unescoId: row.unescoId,
        },
        sourceRecords,
        aiSummarizedFromSources: tier === "tier2_standard" && sourceRecords.length >= 2,
        lastVerified: tier === "tier1_hero" ? now : null,
      });
    }

    if (docsToInsert.length > 0) {
      const inserted = await PlaceModel.insertMany(docsToInsert, { ordered: false });
      await indexPlacesInSearch(inserted);
      job.stats.inserted = inserted.length;
    }

    job.status = "completed";
    job.finishedAt = new Date();
    await job.save();
    summary[tier] = job.stats.inserted;
    logger.info({ tier, inserted: job.stats.inserted }, "Nationwide tier import complete");
  }

  return { skipped: false, summary };
}
