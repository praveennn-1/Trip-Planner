import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const IMPORTED_FILE = path.resolve(__dirname, "../data/imported/tn-tirunelveli.json");
const UA = "GOIndia-ImageEnricher/1.0 (https://github.com/goindia; educational project)";

async function fetchJson(url) {
  const res = await fetch(url, {
    headers: { "User-Agent": UA },
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) return null;
  return res.json();
}

async function lookupWikidataImage(wikidataId) {
  if (!wikidataId) return null;
  const data = await fetchJson(
    `https://www.wikidata.org/w/api.php?action=wbgetclaims&entity=${encodeURIComponent(wikidataId)}&property=P18&format=json`,
  );
  const fileName = data?.claims?.P18?.[0]?.mainsnak?.datavalue?.value;
  if (!fileName) return null;
  return lookupCommonsFileMeta(fileName, `https://www.wikidata.org/wiki/${wikidataId}`);
}

async function lookupCommonsFileMeta(fileName, sourceUrl) {
  const normalized = String(fileName).replace(/^File:/i, "").trim();
  if (!normalized) return null;
  const info = await fetchJson(
    `https://commons.wikimedia.org/w/api.php?action=query&titles=File:${encodeURIComponent(normalized)}&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=800&format=json`,
  );
  const pages = Object.values(info?.query?.pages || {});
  const ii = pages[0]?.imageinfo?.[0];
  const url = ii?.thumburl || ii?.url;
  if (!url) return null;
  const meta = ii.extmetadata || {};
  const artist = String(meta.Artist?.value || "Wikimedia Commons contributor")
    .replace(/<[^>]+>/g, "")
    .trim()
    .slice(0, 120);
  const license = String(meta.LicenseShortName?.value || "CC-BY-SA / Wikimedia Commons")
    .replace(/<[^>]+>/g, "")
    .trim()
    .slice(0, 60);
  return {
    url,
    caption: normalized.replace(/\.[^.]+$/, "").replace(/_/g, " "),
    attribution: artist || "Wikimedia Commons contributor",
    license,
    sourceUrl: sourceUrl || ii.descriptionurl || `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(normalized)}`,
  };
}

async function lookupWikipediaImage(placeName) {
  if (!placeName || placeName.startsWith("Unnamed ")) return null;
  const data = await fetchJson(
    `https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(placeName)}&prop=pageimages|info&inprop=url&pithumbsize=800&format=json`,
  );
  const pages = Object.values(data?.query?.pages || {});
  const hit = pages.find((p) => p?.pageimage && p?.thumbnail?.source);
  if (!hit) return null;
  return lookupCommonsFileMeta(hit.pageimage, hit.fullurl);
}

async function run() {
  const rows = JSON.parse(fs.readFileSync(IMPORTED_FILE, "utf8"));
  const usedUrls = new Set(rows.map((r) => r.photo?.url).filter(Boolean));
  const candidates = rows.filter(
    (r) =>
      !r.photo?.url &&
      (r.externalIds?.wikidataId || (!r.name?.en?.startsWith("Unnamed ") && r.type !== "other")),
  );

  // Prioritize records with Wikidata IDs first, then named heritage/temples/waterfalls/museums
  candidates.sort((a, b) => {
    const score = (x) =>
      (x.externalIds?.wikidataId ? 10 : 0) +
      (["heritage", "museum", "waterfall", "wildlife", "fort_palace"].includes(x.type) ? 4 : 0) +
      (x.name?.en?.length > 8 ? 1 : 0);
    return score(b) - score(a);
  });

  const batch = candidates.slice(0, 80);
  let matched = 0;
  let skippedDup = 0;
  let wikidataHits = 0;
  let wikipediaHits = 0;

  console.log(`Checking ${batch.length} Tirunelveli records (Wikidata P18 -> Wikipedia pageimage)...`);

  for (const row of batch) {
    let photo = null;
    if (row.externalIds?.wikidataId) {
      photo = await lookupWikidataImage(row.externalIds.wikidataId).catch(() => null);
      if (photo) wikidataHits += 1;
    }
    if (!photo && row.name?.en) {
      photo = await lookupWikipediaImage(row.name.en).catch(() => null);
      if (photo) wikipediaHits += 1;
    }
    if (!photo) continue;
    if (usedUrls.has(photo.url)) {
      skippedDup += 1;
      continue;
    }
    usedUrls.add(photo.url);
    row.photo = photo;
    matched += 1;
  }

  fs.writeFileSync(IMPORTED_FILE, JSON.stringify(rows, null, 2));
  const withPhotoTotal = rows.filter((r) => Boolean(r.photo?.url)).length;
  console.log("=== TIRUNELVELI IMAGE ENRICHMENT DONE ===");
  console.log({
    checked: batch.length,
    matched,
    wikidataHits,
    wikipediaHits,
    skippedDuplicates: skippedDup,
    totalWithPhoto: withPhotoTotal,
    totalPlaces: rows.length,
    imagePercent: Math.round((withPhotoTotal / rows.length) * 100),
  });
}

run().catch((err) => {
  console.error("Image enrichment failed:", err);
  process.exit(1);
});
