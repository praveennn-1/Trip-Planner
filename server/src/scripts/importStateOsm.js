import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { haversineKm, isPointInGeoPolygon, isWithinIndiaBounds } from "@bharatyatra/shared";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, "../data");
const IMPORTED_DIR = path.resolve(DATA_DIR, "imported");
const OVERPASS_ENDPOINTS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
];

function slugify(input) {
  return String(input || "")
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function detectDeity(tags, nameEn, nameLocal) {
  const religion = String(tags.religion || "").toLowerCase();
  if (religion && religion !== "hindu") return null;
  const cleanedName = String(nameEn || "").replace(/\s+near\s+.+$/i, "").replace(/^unnamed\b/i, "");
  const hay = `${tags.deity || ""} ${cleanedName} ${nameLocal || ""}`.toLowerCase();
  if (/\b(shiva|siva|nataraja|lingam?|mahadeva|nellaiappar|eeswarar|iswarar|ishwar)\b|சிவன்|நெல்லையப்பர்|லிங்கம்|ஈஸ்வரர்|शिव/.test(hay)) return "Shiva";
  if (/\b(vishnu|perumal|narayana|venkatesa|venkateswara|krishna|rama|ramar|raghava|ranganatha)\b|பெருமாள்|விஷ்ணு|ராமர்|கிருஷ்ணர்|विष्णु/.test(hay)) return "Vishnu";
  if (/\b(muruga|murugan|subrahmanya|subramanya|karthikeya|shanmuga|velavan|thiruchendur|arupadai)\b|முருகன்|சுப்பிரமணிய|ஆறுமுகம்|வேலவன்/.test(hay)) return "Murugan";
  if (/\b(ganesh|ganesha|vinayaka|vinayagar|pillaiyar|ganapathi|ganapati)\b|விநாயகர்|பிள்ளையார்|கணபதி|गणेश/.test(hay)) return "Ganesha";
  if (/\b(hanuman|anjaneyar|anjaneya)\b|ஆஞ்சநேயர்|அனுமான்|हनुमान/.test(hay)) return "Hanuman";
  if (/\b(amman|mariamman|kaliamman|devi|durga|bhagavathi|bhagawati|kali|meenakshi|sakthi|shakti)\b|அம்மன்|மாரி|காளி|தேவி|देवी/.test(hay)) return "Local Goddess / Amman";
  if (/\b(ayyanar|aiyanar|sudalai|sudalaimadan|karuppu|karuppasamy|muni|muniyandi|sastha|esakki|madasamy)\b|அய்யனார்|சுடலை|சாஸ்தா|கருப்பு|இசக்கி/.test(hay)) return "Guardian Deity";
  return null;
}

function mapCategory(tags) {
  const amenity = tags.amenity || "";
  const religion = (tags.religion || "").toLowerCase();
  const tourism = tags.tourism || "";
  const historic = tags.historic || "";
  const natural = tags.natural || "";
  const leisure = tags.leisure || "";
  const waterway = tags.waterway || "";
  const manMade = tags.man_made || "";

  if (amenity === "place_of_worship") {
    if (religion === "hindu") return { type: "temple_pilgrimage", subCategory: "hindu_temple" };
    if (religion === "christian") return { type: "temple_pilgrimage", subCategory: "church" };
    if (religion === "muslim") return { type: "temple_pilgrimage", subCategory: "mosque" };
    if (religion === "jain") return { type: "temple_pilgrimage", subCategory: "jain_temple" };
    if (religion === "sikh") return { type: "temple_pilgrimage", subCategory: "gurudwara" };
    if (religion === "buddhist") return { type: "temple_pilgrimage", subCategory: "monastery" };
    return { type: "temple_pilgrimage", subCategory: "shrine" };
  }
  if (historic === "fort" || historic === "castle" || historic === "palace" || tags.castle_type) {
    return { type: "fort_palace", subCategory: historic || "fort" };
  }
  if (historic) return { type: "heritage", subCategory: historic };
  if (tourism === "museum") return { type: "museum", subCategory: "museum" };
  if (tourism === "theme_park" || leisure === "water_park" || tourism === "zoo" || tourism === "aquarium") {
    return { type: "adventure", subCategory: tourism || leisure };
  }
  if (tourism === "viewpoint") return { type: "hill_station", subCategory: "viewpoint" };
  if (tourism === "attraction" || tourism === "artwork") return { type: "heritage", subCategory: tourism };
  if (waterway === "waterfall" || natural === "waterfall") return { type: "waterfall", subCategory: "waterfall" };
  if (waterway === "dam" || manMade === "dam") return { type: "nature", subCategory: "dam" };
  if (natural === "spring" || natural === "water") return { type: "nature", subCategory: natural === "spring" ? "spring" : "lake_water" };
  if (natural === "beach") return { type: "beach", subCategory: "beach" };
  if (natural === "peak" || natural === "cave_entrance") return { type: "nature", subCategory: natural };
  if (leisure === "park" || leisure === "garden") return { type: "nature", subCategory: leisure };
  if (leisure === "nature_reserve" || tags.boundary === "national_park") return { type: "wildlife", subCategory: "nature_reserve" };
  if (amenity === "marketplace") return { type: "market_food", subCategory: "market" };
  if (manMade === "lighthouse") return { type: "heritage", subCategory: "lighthouse" };
  return { type: "other", subCategory: tourism || historic || natural || amenity || "landmark" };
}

async function queryOverpass(query) {
  let lastErr = null;
  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          "User-Agent": "GOIndia-AllIndia-Importer/1.0 (student project)",
        },
        body: new URLSearchParams({ data: query }),
        signal: AbortSignal.timeout(45_000),
      });
      if (!res.ok) {
        lastErr = new Error(`${endpoint} HTTP ${res.status}`);
        continue;
      }
      return await res.json();
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error("All Overpass mirrors failed");
}

function parseArgs() {
  const args = process.argv.slice(2);
  const stateArg = args.find((a) => a.startsWith("--state="))?.split("=")[1]?.toUpperCase() || "TN";
  const maxArg = Number(args.find((a) => a.startsWith("--max="))?.split("=")[1] || 0);
  const perDistLimit = Number(args.find((a) => a.startsWith("--limit="))?.split("=")[1] || 300);
  return { stateCode: stateArg, maxDistricts: maxArg, perDistLimit };
}

async function run() {
  fs.mkdirSync(IMPORTED_DIR, { recursive: true });
  const { stateCode, maxDistricts, perDistLimit } = parseArgs();

  const districts = JSON.parse(fs.readFileSync(path.join(DATA_DIR, "india-districts.json"), "utf8"))
    .filter((d) => d.stateCode === stateCode && d.status === "active")
    .sort((a, b) => a.slug.localeCompare(b.slug));

  const stateCodeLower = stateCode.toLowerCase();
  const pending = [];
  for (const d of districts) {
    const outFile = path.join(IMPORTED_DIR, `${stateCodeLower}-${d.slug}.json`);
    if (fs.existsSync(outFile)) continue;
    pending.push(d);
  }

  const batch = maxDistricts > 0 ? pending.slice(0, maxDistricts) : pending;
  console.log(`State ${stateCode}: total districts=${districts.length}, already saved=${districts.length - pending.length}, running now=${batch.length}`);

  const results = { done: [], failed: [], totalInserted: 0, totalRejected: 0 };

  for (const dist of batch) {
    const [west, south, east, north] = dist.bbox;
    const bboxStr = `${south},${west},${north},${east}`;
    const query = `[out:json][timeout:35];
(
  node["amenity"="place_of_worship"](${bboxStr});
  node["tourism"~"attraction|museum|viewpoint|theme_park|zoo|aquarium"](${bboxStr});
  node["historic"~"monument|fort|palace|archaeological_site|memorial|ruins|temple|wayside_shrine"](${bboxStr});
  node["natural"~"waterfall|beach|peak|cave_entrance|spring"](${bboxStr});
  node["waterway"~"waterfall|dam"](${bboxStr});
  node["leisure"~"park|garden|water_park|nature_reserve"](${bboxStr});
  node["amenity"="marketplace"](${bboxStr});
  node["man_made"="lighthouse"](${bboxStr});
);
out center tags ${perDistLimit};`;

    try {
      const json = await queryOverpass(query);
      const elements = Array.isArray(json.elements) ? json.elements : [];
      const accepted = [];
      const rejected = [];
      const seenOsmIds = new Set();
      const seenSlugs = new Set();
      const seenNameLoc = [];

      for (const el of elements) {
        const tags = el.tags || {};
        const lat = el.lat ?? el.center?.lat;
        const lng = el.lon ?? el.center?.lon;
        const osmId = `${el.type}/${el.id}`;
        if (seenOsmIds.has(osmId)) continue;
        if (!Number.isFinite(lat) || !Number.isFinite(lng) || !isWithinIndiaBounds(lng, lat)) {
          rejected.push({ osmId, name: tags.name || null, coordinates: [lng, lat], reason: "invalid_coords" });
          continue;
        }
        if (!isPointInGeoPolygon(lng, lat, dist.boundary)) {
          rejected.push({ osmId, name: tags.name || null, coordinates: [lng, lat], reason: `outside_${dist.slug}_polygon` });
          continue;
        }
        seenOsmIds.add(osmId);
        const { type, subCategory } = mapCategory(tags);
        const village = tags["addr:suburb"] || tags["addr:village"] || tags["addr:town"] || tags["addr:city"] || "";
        const rawNameEn = (tags["name:en"] || tags.name || "").trim();
        const rawNameTa = (tags["name:ta"] || "").trim();
        const rawNameHi = (tags["name:hi"] || "").trim();
        const rawNameLocal = (tags.name || rawNameTa || rawNameHi || rawNameEn).trim();
        const displayNameEn = rawNameEn || `Unnamed ${subCategory.replace(/_/g, " ")} near ${village || dist.name.en}`;
        const deity = type === "temple_pilgrimage" ? detectDeity(tags, displayNameEn, rawNameLocal) : null;

        if (rawNameEn) {
          const norm = rawNameEn.toLowerCase().replace(/[^a-z0-9]/g, "");
          if (norm && seenNameLoc.some((x) => x.norm === norm && haversineKm(lat, lng, x.lat, x.lng) < 0.1)) {
            rejected.push({ osmId, name: displayNameEn, coordinates: [lng, lat], reason: "duplicate_100m" });
            continue;
          }
          seenNameLoc.push({ norm, lat, lng });
        }

        const namesMap = {};
        for (const [k, v] of Object.entries(tags)) {
          if (k.startsWith("name:") && v) namesMap[k.slice(5)] = String(v).trim();
        }
        if (displayNameEn && !namesMap.en) namesMap.en = displayNameEn;

        let slug = slugify(`${displayNameEn}-${dist.slug}-${stateCodeLower}`);
        if (!slug || seenSlugs.has(slug)) slug = `${slug || "place"}-${el.type}-${el.id}`;
        seenSlugs.add(slug);

        const searchText = [displayNameEn, rawNameTa, rawNameHi, rawNameLocal, ...Object.values(namesMap), village, deity || "", subCategory.replace(/_/g, " "), dist.name.en, stateCode]
          .filter(Boolean)
          .join(" ");

        accepted.push({
          slug,
          name: {
            en: displayNameEn,
            ...(rawNameTa ? { ta: rawNameTa } : {}),
            ...(rawNameHi ? { hi: rawNameHi } : {}),
            local: rawNameLocal || displayNameEn,
          },
          names: namesMap,
          searchText,
          type,
          tags: Array.from(new Set([subCategory, tags.religion, deity ? `deity:${deity.toLowerCase()}` : null, village ? `village:${village.toLowerCase()}` : null, "osm_import", dist.slug].filter(Boolean))),
          categories: [subCategory.replace(/_/g, " "), deity ? `${deity} Temple` : null].filter(Boolean),
          stateCode,
          districtSlug: dist.slug,
          village: village || null,
          deity: deity || null,
          coordinates: [lng, lat],
          verificationTier: tags.wikidata ? "tier2_standard" : "tier3_long_tail",
          verificationStatus: tags.wikidata ? "auto_checked" : "needs_verification",
          curationWave: dist.curationWave || 1,
          openingHours: tags.opening_hours || null,
          wheelchairAccessible: tags.wheelchair === "yes" ? true : tags.wheelchair === "no" ? false : null,
          externalIds: {
            osmType: el.type,
            osmId,
            ...(tags.wikidata ? { wikidataId: tags.wikidata } : {}),
          },
          sourceUrl: `https://www.openstreetmap.org/${osmId}`,
          license: "ODbL-1.0",
          fetchedAt: new Date().toISOString(),
        });
      }

      const outFile = path.join(IMPORTED_DIR, `${stateCodeLower}-${dist.slug}.json`);
      const rejFile = path.join(IMPORTED_DIR, `${stateCodeLower}-${dist.slug}-rejected.json`);
      fs.writeFileSync(outFile, JSON.stringify(accepted, null, 2));
      fs.writeFileSync(rejFile, JSON.stringify(rejected, null, 2));
      results.done.push({ district: dist.slug, accepted: accepted.length, rejected: rejected.length });
      results.totalInserted += accepted.length;
      results.totalRejected += rejected.length;
      console.log(`[DONE] ${stateCode}/${dist.slug}: accepted=${accepted.length}, rejected=${rejected.length}`);
    } catch (err) {
      results.failed.push({ district: dist.slug, error: err?.message || String(err) });
      console.log(`[FAIL] ${stateCode}/${dist.slug}: ${err?.message || err}`);
    }

    // Gentle delay between Overpass requests to respect public rate limits
    await new Promise((r) => setTimeout(r, 1200));
  }

  console.log("\n=== STATE IMPORT SUMMARY ===", JSON.stringify({
    stateCode,
    doneCount: results.done.length,
    failedCount: results.failed.length,
    totalAccepted: results.totalInserted,
    totalRejected: results.totalRejected,
    failed: results.failed,
  }, null, 2));
}

run().catch((err) => {
  console.error("State OSM import crashed:", err);
  process.exit(1);
});
