import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { haversineKm, isPointInGeoPolygon, isWithinIndiaBounds } from "@bharatyatra/shared";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, "../data");
const IMPORTED_DIR = path.resolve(DATA_DIR, "imported");
const OUTPUT_FILE = path.join(IMPORTED_DIR, "tn-tirunelveli.json");
const REJECTED_FILE = path.join(IMPORTED_DIR, "tn-tirunelveli-rejected.json");

function slugify(input) {
  return String(input || "")
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function detectDeity(tags, nameEn, nameTa) {
  const religion = String(tags.religion || "").toLowerCase();
  if (religion && religion !== "hindu") return null;
  const cleanedName = String(nameEn || "").replace(/\s+near\s+.+$/i, "").replace(/^unnamed\b/i, "");
  const hay = `${tags.deity || ""} ${cleanedName} ${nameTa || ""}`.toLowerCase();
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
  if (historic) {
    return { type: "heritage", subCategory: historic };
  }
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
  if (tags.place === "village" && tags.tourism) return { type: "heritage", subCategory: "village" };
  return { type: "other", subCategory: tourism || historic || natural || amenity || "landmark" };
}

async function run() {
  fs.mkdirSync(IMPORTED_DIR, { recursive: true });

  const districts = JSON.parse(fs.readFileSync(path.join(DATA_DIR, "india-districts.json"), "utf8"));
  const tirunelveli = districts.find((d) => d.stateCode === "TN" && d.slug === "tirunelveli");
  if (!tirunelveli) throw new Error("Tirunelveli district polygon not found in india-districts.json");

  const [west, south, east, north] = tirunelveli.bbox;
  const bboxStr = `${south},${west},${north},${east}`;
  console.log("Fetching real OpenStreetMap POIs for Tirunelveli bbox:", bboxStr);

  // One scoped Overpass query covering ALL requested categories (including unnamed shrines/POIs)
  const query = `[out:json][timeout:60];
(
  node["amenity"="place_of_worship"](${bboxStr});
  way["amenity"="place_of_worship"](${bboxStr});
  node["tourism"~"attraction|museum|viewpoint|theme_park|zoo|aquarium|artwork"](${bboxStr});
  way["tourism"~"attraction|museum|viewpoint|theme_park|zoo|aquarium"](${bboxStr});
  node["historic"~"monument|fort|palace|archaeological_site|memorial|ruins|temple|wayside_shrine"](${bboxStr});
  way["historic"~"monument|fort|palace|archaeological_site|memorial|ruins|temple"](${bboxStr});
  node["natural"~"waterfall|beach|peak|cave_entrance|spring"](${bboxStr});
  node["waterway"~"waterfall|dam"](${bboxStr});
  way["waterway"="dam"](${bboxStr});
  way["natural"="water"]["name"](${bboxStr});
  node["leisure"~"park|garden|water_park|nature_reserve"](${bboxStr});
  way["leisure"~"park|garden|water_park|nature_reserve"](${bboxStr});
  node["amenity"="marketplace"](${bboxStr});
  node["man_made"="lighthouse"](${bboxStr});
);
out center tags 1200;`;

  const res = await fetch("https://overpass-api.de/api/interpreter", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "User-Agent": "GOIndia-AllIndia-Importer/1.0 (student project)",
    },
    body: new URLSearchParams({ data: query }),
    signal: AbortSignal.timeout(70_000),
  });

  if (!res.ok) {
    throw new Error(`Overpass API returned HTTP ${res.status}`);
  }
  const json = await res.json();
  const elements = Array.isArray(json.elements) ? json.elements : [];
  console.log("Raw OSM elements fetched:", elements.length);

  const accepted = [];
  const rejected = [];
  const seenOsmIds = new Set();
  const seenSlugs = new Set();
  const seenNameLoc = [];
  const categoryCounts = {};

  for (const el of elements) {
    const tags = el.tags || {};
    const lat = el.lat ?? el.center?.lat;
    const lng = el.lon ?? el.center?.lon;
    const osmId = `${el.type}/${el.id}`;

    if (seenOsmIds.has(osmId)) continue;
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || !isWithinIndiaBounds(lng, lat)) {
      rejected.push({ osmId, name: tags.name || null, coordinates: [lng, lat], reason: "invalid_or_out_of_india_coords" });
      continue;
    }

    const insideDistrict = isPointInGeoPolygon(lng, lat, tirunelveli.boundary);
    if (!insideDistrict) {
      rejected.push({ osmId, name: tags.name || null, coordinates: [lng, lat], reason: "outside_tirunelveli_polygon" });
      continue;
    }

    seenOsmIds.add(osmId);
    const { type, subCategory } = mapCategory(tags);
    const village = tags["addr:suburb"] || tags["addr:village"] || tags["addr:town"] || tags["addr:city"] || "";

    const rawNameEn = (tags["name:en"] || tags.name || "").trim();
    const rawNameTa = (tags["name:ta"] || "").trim();
    const rawNameHi = (tags["name:hi"] || "").trim();
    const rawNameLocal = (tags.name || rawNameTa || rawNameEn).trim();

    const displayNameEn = rawNameEn || `Unnamed ${subCategory.replace(/_/g, " ")} near ${village || "Tirunelveli"}`;
    const deity = type === "temple_pilgrimage" ? detectDeity(tags, displayNameEn, rawNameTa) : null;

    // Strict dedup: only merge if normalized name + location (<100m) BOTH match (never drop distinct unnamed places)
    if (rawNameEn) {
      const norm = rawNameEn.toLowerCase().replace(/[^a-z0-9]/g, "");
      const dup = seenNameLoc.find(
        (x) => x.norm === norm && haversineKm(lat, lng, x.lat, x.lng) < 0.1,
      );
      if (dup) {
        rejected.push({ osmId, name: displayNameEn, coordinates: [lng, lat], reason: `duplicate_of_${dup.osmId}` });
        continue;
      }
      seenNameLoc.push({ norm, lat, lng, osmId });
    }

    const namesMap = {};
    for (const [k, v] of Object.entries(tags)) {
      if (k.startsWith("name:") && v) {
        namesMap[k.slice(5)] = String(v).trim();
      }
    }
    if (displayNameEn && !namesMap.en) namesMap.en = displayNameEn;
    if (rawNameTa && !namesMap.ta) namesMap.ta = rawNameTa;
    if (rawNameHi && !namesMap.hi) namesMap.hi = rawNameHi;

    let slug = slugify(`${displayNameEn}-tirunelveli-tn`);
    if (!slug || seenSlugs.has(slug)) {
      slug = `${slug || "place"}-${el.type}-${el.id}`;
    }
    seenSlugs.add(slug);

    const searchText = [
      displayNameEn,
      rawNameTa,
      rawNameHi,
      rawNameLocal,
      ...Object.values(namesMap),
      village,
      deity || "",
      subCategory.replace(/_/g, " "),
      "tirunelveli",
      "tamil nadu",
    ]
      .filter(Boolean)
      .join(" ");

    categoryCounts[subCategory] = (categoryCounts[subCategory] || 0) + 1;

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
      tags: Array.from(
        new Set(
          [
            subCategory,
            tags.religion,
            tags.denomination,
            tags.historic,
            tags.tourism,
            tags.natural,
            tags.leisure,
            deity ? `deity:${deity.toLowerCase()}` : null,
            village ? `village:${village.toLowerCase()}` : null,
            "osm_import",
            "tirunelveli",
          ].filter(Boolean),
        ),
      ),
      categories: [subCategory.replace(/_/g, " "), deity ? `${deity} Temple` : null].filter(Boolean),
      stateCode: "TN",
      districtSlug: "tirunelveli",
      village: village || null,
      deity: deity || null,
      coordinates: [lng, lat],
      verificationTier: tags.wikidata ? "tier2_standard" : "tier3_long_tail",
      verificationStatus: tags.wikidata ? "auto_checked" : "needs_verification",
      curationWave: 1,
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

  fs.writeFileSync(OUTPUT_FILE, JSON.stringify(accepted, null, 2));
  fs.writeFileSync(REJECTED_FILE, JSON.stringify(rejected, null, 2));

  console.log("=== TIRUNELVELI IMPORT ARTIFACT WRITTEN ===");
  console.log("Accepted:", accepted.length);
  console.log("Rejected:", rejected.length);
  console.log("By subCategory:", categoryCounts);
  console.log("Saved:", OUTPUT_FILE);
  console.log("Rejected log:", REJECTED_FILE);
}

run().catch((err) => {
  console.error("Tirunelveli OSM import failed:", err);
  process.exit(1);
});
