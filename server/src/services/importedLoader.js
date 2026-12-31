import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { StateUtModel } from "../models/StateUt.js";
import { DistrictModel } from "../models/District.js";
import { PlaceModel } from "../models/Place.js";
import { IngestionCheckpointModel } from "../models/IngestionCheckpoint.js";
import { logger } from "../utils/logger.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const IMPORTED_DIR = path.resolve(__dirname, "../data/imported");

/**
 * Loads all durable district OSM JSON artifacts in server/src/data/imported/*.json
 * into MongoDB idempotently (zero duplicates on re-run, never deletes existing places).
 */
export async function importSavedDistrictFiles() {
  if (!fs.existsSync(IMPORTED_DIR)) {
    return { files: 0, inserted: 0, skipped: 0 };
  }

  const files = fs
    .readdirSync(IMPORTED_DIR)
    .filter((f) => f.endsWith(".json") && !f.endsWith("-rejected.json"))
    .sort();

  if (files.length === 0) {
    return { files: 0, inserted: 0, skipped: 0 };
  }

  const [states, districts] = await Promise.all([
    StateUtModel.find({ isActive: true }).select("_id code slug name").lean(),
    DistrictModel.find({ status: "active" }).select("_id stateCode slug name lgdCode").lean(),
  ]);

  const stateByCode = new Map(states.map((s) => [s.code, s]));
  const districtByKey = new Map(districts.map((d) => [`${d.stateCode}::${d.slug}`, d]));

  let totalInserted = 0;
  let totalSkipped = 0;

  for (const file of files) {
    const raw = JSON.parse(fs.readFileSync(path.join(IMPORTED_DIR, file), "utf8"));
    if (!Array.isArray(raw) || raw.length === 0) continue;

    const existingOsmIds = new Set(
      (
        await PlaceModel.find({ "externalIds.osmId": { $in: raw.map((r) => r.externalIds?.osmId).filter(Boolean) } })
          .select("externalIds.osmId")
          .lean()
      ).map((p) => p.externalIds?.osmId),
    );
    const existingSlugs = new Set(
      (
        await PlaceModel.find({ slug: { $in: raw.map((r) => r.slug).filter(Boolean) } })
          .select("slug")
          .lean()
      ).map((p) => p.slug),
    );

    const now = new Date();
    const docs = [];

    for (const row of raw) {
      const osmId = row.externalIds?.osmId;
      if (osmId && existingOsmIds.has(osmId)) {
        totalSkipped += 1;
        continue;
      }
      if (existingSlugs.has(row.slug)) {
        totalSkipped += 1;
        continue;
      }
      const st = stateByCode.get(row.stateCode);
      const dist = districtByKey.get(`${row.stateCode}::${row.districtSlug}`);
      if (!st || !dist || !Array.isArray(row.coordinates) || row.coordinates.length !== 2) {
        totalSkipped += 1;
        continue;
      }

      const prov = {
        source: "osm_geofabrik_extract",
        sourceUrl: row.sourceUrl ?? null,
        license: row.license ?? "ODbL-1.0",
        fetchedAt: row.fetchedAt ? new Date(row.fetchedAt) : now,
        lastVerified: row.verificationStatus === "verified" ? now : null,
      };

      docs.push({
        slug: row.slug,
        name: row.name,
        names: row.names ?? {},
        searchText: row.searchText ?? row.name?.en ?? "",
        type: row.type,
        tags: row.tags ?? [],
        categories: row.categories ?? [],
        stateId: st._id,
        districtId: dist._id,
        stateCode: row.stateCode,
        districtSlug: row.districtSlug,
        location: { type: "Point", coordinates: row.coordinates },
        polygonValidated: true,
        verificationTier: row.verificationTier ?? "tier3_long_tail",
        verificationStatus: row.verificationStatus ?? "needs_verification",
        curationWave: row.curationWave ?? 1,
        photos: row.photo?.url
          ? [
              {
                url: row.photo.url,
                caption: row.photo.caption || row.name?.en || "",
                attribution: row.photo.attribution || "Wikimedia Commons contributor",
                license: row.photo.license || "CC-BY-SA / Wikimedia Commons",
                sourceUrl: row.photo.sourceUrl || null,
                fetchedAt: now,
              },
            ]
          : [],
        keyNotes: {
          description: {
            value:
              row.deity
                ? `${row.name?.en} (${row.deity} shrine) in ${dist.name?.en}, ${st.name?.en}. Imported from OpenStreetMap (ODbL-1.0).`
                : `${row.name?.en} in ${row.village || dist.name?.en}, ${st.name?.en}. Imported from OpenStreetMap (ODbL-1.0).`,
            provenance: prov,
          },
          openingHours: {
            value: row.openingHours ?? null,
            isUnverified: !row.openingHours,
            provenance: prov,
          },
          entryFees: { isUnverified: true, provenance: prov },
          closedDays: { value: [], isUnverified: true, provenance: prov },
          accessibility: {
            wheelchairAccessible: row.wheelchairAccessible ?? null,
            stepFree: row.wheelchairAccessible ?? null,
            provenance: prov,
          },
          permits: { required: false, permitType: "none", provenance: prov },
        },
        externalIds: row.externalIds ?? {},
        sourceRecords: [prov],
        lastVerified: null,
      });

      if (osmId) existingOsmIds.add(osmId);
      existingSlugs.add(row.slug);
    }

    if (docs.length > 0) {
      await PlaceModel.insertMany(docs, { ordered: false });
      totalInserted += docs.length;
    }

    // Refresh checkpoint entry for imported district(s)
    const sample = raw[0];
    if (sample?.stateCode && sample?.districtSlug) {
      const st = stateByCode.get(sample.stateCode);
      const dist = districtByKey.get(`${sample.stateCode}::${sample.districtSlug}`);
      const [placesCount, templesCount, withPhotoCount] = await Promise.all([
        PlaceModel.countDocuments({
          stateCode: sample.stateCode,
          districtSlug: sample.districtSlug,
          verificationStatus: { $ne: "archived" },
        }),
        PlaceModel.countDocuments({
          stateCode: sample.stateCode,
          districtSlug: sample.districtSlug,
          type: "temple_pilgrimage",
          verificationStatus: { $ne: "archived" },
        }),
        PlaceModel.countDocuments({
          stateCode: sample.stateCode,
          districtSlug: sample.districtSlug,
          verificationStatus: { $ne: "archived" },
          "photos.0.url": { $exists: true, $ne: "" },
        }),
      ]);
      await IngestionCheckpointModel.updateOne(
        { stateCode: sample.stateCode, districtSlug: sample.districtSlug },
        {
          $set: {
            stateCode: sample.stateCode,
            stateSlug: st?.slug ?? sample.stateCode.toLowerCase(),
            stateName: st?.name?.en ?? sample.stateCode,
            districtSlug: sample.districtSlug,
            districtName: dist?.name?.en ?? sample.districtSlug,
            lgdCode: dist?.lgdCode ?? null,
            status: placesCount > 0 ? "done" : "pending",
            placesCount,
            templesCount,
            withPhotoCount,
            imagePercent: placesCount > 0 ? Math.round((withPhotoCount / placesCount) * 100) : 0,
            sourceUsed: "osm_district_extract",
            completedAt: placesCount > 0 ? now : null,
          },
        },
        { upsert: true },
      );
    }

    logger.info({ file, inserted: docs.length, totalInFile: raw.length }, "Imported district OSM artifact");
  }

  return { files: files.length, inserted: totalInserted, skipped: totalSkipped };
}
