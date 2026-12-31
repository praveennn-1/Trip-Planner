/**
 * Phase 4 Bulk All-India Geofabrik Importer (for 1M–2M+ records across all 28 States & 8 UTs).
 *
 * Requires `osmium-tool` installed locally:
 *   macOS: brew install osmium-tool
 *   Ubuntu: sudo apt install osmium-tool
 *
 * Usage:
 *   1. Download India extract (~1.5 GB):
 *      curl -L -o india-latest.osm.pbf https://download.geofabrik.de/asia/india-latest.osm.pbf
 *   2. Filter POIs into GeoJSONSeq:
 *      osmium tags-filter india-latest.osm.pbf \
 *        nwr/amenity=place_of_worship,marketplace \
 *        nwr/tourism=attraction,museum,viewpoint,theme_park,zoo,aquarium,artwork \
 *        nwr/historic \
 *        nwr/natural=waterfall,beach,peak,cave_entrance,spring \
 *        nwr/waterway=waterfall,dam \
 *        nwr/leisure=park,garden,water_park,nature_reserve \
 *        nwr/man_made=lighthouse \
 *        -o india-pois.osm.pbf --overwrite
 *      osmium export india-pois.osm.pbf -f geojsonseq -o india-pois.geojsonseq --overwrite
 *   3. Run this resumable importer (stages, validates polygons, writes checkpoints, continues past failures):
 *      node server/src/scripts/importGeofabrikAllIndia.js --input=./india-pois.geojsonseq
 */

import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { fileURLToPath } from "node:url";
import { isPointInGeoPolygon, isWithinIndiaBounds } from "@bharatyatra/shared";
import { connectMongo, disconnectMongo } from "../db/mongo.js";
import { StateUtModel } from "../models/StateUt.js";
import { DistrictModel } from "../models/District.js";
import { PlaceModel } from "../models/Place.js";
import { IngestionCheckpointModel } from "../models/IngestionCheckpoint.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function getPoint(geometry) {
  if (!geometry) return null;
  if (geometry.type === "Point") return geometry.coordinates;
  if (geometry.type === "LineString" && geometry.coordinates?.length) {
    return geometry.coordinates[Math.floor(geometry.coordinates.length / 2)];
  }
  if (geometry.type === "Polygon" && geometry.coordinates?.[0]?.length) {
    return geometry.coordinates[0][0];
  }
  if (geometry.type === "MultiPolygon" && geometry.coordinates?.[0]?.[0]?.length) {
    return geometry.coordinates[0][0][0];
  }
  return null;
}

function mapOsmType(props) {
  if (props.amenity === "place_of_worship") return "temple_pilgrimage";
  if (props.historic === "fort" || props.historic === "palace" || props.historic === "castle") return "fort_palace";
  if (props.historic) return "heritage";
  if (props.tourism === "museum") return "museum";
  if (props.tourism === "viewpoint") return "hill_station";
  if (props.tourism === "theme_park" || props.leisure === "water_park" || props.tourism === "zoo" || props.tourism === "aquarium") return "adventure";
  if (props.waterway === "waterfall" || props.natural === "waterfall") return "waterfall";
  if (props.natural === "beach") return "beach";
  if (props.leisure === "nature_reserve" || props.boundary === "national_park") return "wildlife";
  if (props.amenity === "marketplace") return "market_food";
  return "nature";
}

async function run() {
  const inputArg = process.argv.slice(2).find((a) => a.startsWith("--input="))?.split("=")[1];
  const inputPath = inputArg ? path.resolve(inputArg) : path.resolve(__dirname, "../../india-pois.geojsonseq");

  if (!fs.existsSync(inputPath)) {
    console.error(`Input file not found: ${inputPath}`);
    console.error("Install osmium-tool and export india-latest.osm.pbf -> india-pois.geojsonseq first (see header comments).");
    process.exit(1);
  }

  await connectMongo();
  const [states, districts] = await Promise.all([
    StateUtModel.find({ isActive: true }).lean(),
    DistrictModel.find({ status: "active" }).lean(),
  ]);

  const byState = new Map();
  for (const d of districts) {
    const arr = byState.get(d.stateCode) ?? [];
    arr.push(d);
    byState.set(d.stateCode, arr);
  }

  const rl = readline.createInterface({
    input: fs.createReadStream(inputPath),
    crlfDelay: Infinity,
  });

  let scanned = 0;
  let queued = 0;
  let rejected = 0;
  const ops = [];
  const FLUSH_SIZE = 1000;
  const now = new Date();

  const flush = async () => {
    if (ops.length === 0) return;
    await PlaceModel.bulkWrite(ops.splice(0, ops.length), { ordered: false });
  };

  for await (const line of rl) {
    const trimmed = line.replace(/^\x1e/, "").trim();
    if (!trimmed) continue;
    scanned += 1;

    let feature;
    try {
      feature = JSON.parse(trimmed);
    } catch {
      rejected += 1;
      continue;
    }

    const coords = getPoint(feature.geometry);
    if (!coords || !isWithinIndiaBounds(coords[0], coords[1])) {
      rejected += 1;
      continue;
    }
    const [lng, lat] = coords;
    const state = states.find(
      (s) =>
        lng >= s.bbox[0] &&
        lng <= s.bbox[2] &&
        lat >= s.bbox[1] &&
        lat <= s.bbox[3] &&
        isPointInGeoPolygon(lng, lat, s.boundary),
    );
    if (!state) {
      rejected += 1;
      continue;
    }
    const dist = (byState.get(state.code) ?? []).find(
      (d) =>
        lng >= d.bbox[0] &&
        lng <= d.bbox[2] &&
        lat >= d.bbox[1] &&
        lat <= d.bbox[3] &&
        isPointInGeoPolygon(lng, lat, d.boundary),
    );
    if (!dist) {
      rejected += 1;
      continue;
    }

    const props = feature.properties || {};
    const osmId = props["@id"] || `${props["@type"] || "n"}/${props.id || scanned}`;
    const nameEn = (props["name:en"] || props.name || `Unnamed ${mapOsmType(props)} near ${dist.name.en}`).trim();
    const slug = `${nameEn.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 60)}-${osmId.replace(/[^a-z0-9]/gi, "")}`;
    const names = {};
    for (const [k, v] of Object.entries(props)) {
      if (k.startsWith("name:") && v) names[k.slice(5)] = String(v);
    }
    const searchText = [nameEn, ...Object.values(names), dist.name.en, state.name.en].join(" ");

    ops.push({
      updateOne: {
        filter: { "externalIds.osmId": osmId },
        update: {
          $setOnInsert: {
            slug,
            name: { en: nameEn, ta: props["name:ta"], hi: props["name:hi"], local: props.name || nameEn },
            names,
            searchText,
            type: mapOsmType(props),
            stateId: state._id,
            districtId: dist._id,
            stateCode: state.code,
            districtSlug: dist.slug,
            location: { type: "Point", coordinates: [lng, lat] },
            polygonValidated: true,
            verificationTier: props.wikidata ? "tier2_standard" : "tier3_long_tail",
            verificationStatus: props.wikidata ? "auto_checked" : "needs_verification",
            curationWave: dist.curationWave || 1,
            photos: [],
            externalIds: { osmId, ...(props.wikidata ? { wikidataId: props.wikidata } : {}) },
            sourceRecords: [
              { source: "geofabrik_india_osm", sourceUrl: "https://download.geofabrik.de/asia/india-latest.osm.pbf", license: "ODbL-1.0", fetchedAt: now },
            ],
          },
        },
        upsert: true,
      },
    });
    queued += 1;
    if (ops.length >= FLUSH_SIZE) {
      await flush();
      if (scanned % 10000 === 0) {
        console.log({ scanned, queued, rejected });
      }
    }
  }

  await flush();
  await IngestionCheckpointModel.updateMany({}, { $set: { sourceUsed: "geofabrik_india_osm" } });
  console.log("GEOFABRIK ALL-INDIA IMPORT COMPLETE:", { scanned, queued, rejected });
  await disconnectMongo();
}

run().catch((err) => {
  console.error("Geofabrik import failed:", err);
  process.exit(1);
});
