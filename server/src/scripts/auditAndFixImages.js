import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_PATH = path.resolve(__dirname, "../data/india-places.json");

const USER_AGENT = "GoIndiaAI-ImageAuditor/1.0 (contact@goindia.local)";

async function fetchJson(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": USER_AGENT },
      signal: controller.signal,
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchUniqueImageForPlace(place, usedUrls) {
  const name = place.nameEn || "";
  if (!name) return null;

  // 1. Try Wikipedia pageimages API by exact place name
  const wpTitle = encodeURIComponent(name.replace(/\s+/g, "_"));
  const wpData = await fetchJson(
    `https://en.wikipedia.org/w/api.php?action=query&titles=${wpTitle}&prop=pageimages&piprop=original|thumbnail&pithumbsize=1000&redirects=1&format=json`,
  );
  const pages = wpData?.query?.pages ? Object.values(wpData.query.pages) : [];
  for (const pg of pages) {
    const candidate = pg?.thumbnail?.source || pg?.original?.source;
    if (candidate && !usedUrls.has(candidate)) {
      return {
        url: candidate,
        caption: `${name} — Wikimedia Commons`,
        attribution: "Wikimedia Commons contributors",
        license: "CC-BY-SA",
        sourceUrl: `https://en.wikipedia.org/wiki/${wpTitle}`,
      };
    }
  }

  // 2. Try Wikimedia Commons file search by exact place name + India
  const searchQuery = encodeURIComponent(`${name} India`);
  const commonsData = await fetchJson(
    `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${searchQuery}&gsrlimit=5&prop=imageinfo&iiprop=url|mime|extmetadata&iiurlwidth=1000&format=json`,
  );
  const cPages = commonsData?.query?.pages ? Object.values(commonsData.query.pages) : [];
  for (const pg of cPages) {
    const info = pg?.imageinfo?.[0];
    if (!info) continue;
    const mime = info.mime || "";
    if (!mime.startsWith("image/jpeg") && !mime.startsWith("image/png") && !mime.startsWith("image/webp")) {
      continue;
    }
    const candidate = info.thumburl || info.url;
    if (candidate && !usedUrls.has(candidate)) {
      return {
        url: candidate,
        caption: `${name} — Wikimedia Commons`,
        attribution: "Wikimedia Commons contributors",
        license: "CC-BY-SA",
        sourceUrl: info.descriptionurl || null,
      };
    }
  }

  return null;
}

async function main() {
  const raw = fs.readFileSync(DATA_PATH, "utf8");
  const places = JSON.parse(raw);

  const seenUrls = new Set();
  const duplicateIndices = [];

  for (let i = 0; i < places.length; i++) {
    const url = places[i]?.photo?.url;
    if (!url) {
      duplicateIndices.push(i);
      continue;
    }
    if (seenUrls.has(url)) {
      duplicateIndices.push(i);
    } else {
      seenUrls.add(url);
    }
  }

  console.log(`Audited ${places.length} places.`);
  console.log(`Unique photos kept: ${seenUrls.size}`);
  console.log(`Places needing unique place-specific photo replacement: ${duplicateIndices.length}`);

  let fixed = 0;
  let cleared = 0;
  const CONCURRENCY = 12;

  for (let start = 0; start < duplicateIndices.length; start += CONCURRENCY) {
    const batch = duplicateIndices.slice(start, start + CONCURRENCY);
    await Promise.all(
      batch.map(async (idx) => {
        const place = places[idx];
        const fresh = await fetchUniqueImageForPlace(place, seenUrls);
        if (fresh && fresh.url && !seenUrls.has(fresh.url)) {
          seenUrls.add(fresh.url);
          places[idx].photo = fresh;
          fixed++;
        } else {
          // Never keep a duplicate or unrelated photo
          places[idx].photo = null;
          cleared++;
        }
      }),
    );
    if ((start / CONCURRENCY) % 10 === 0) {
      console.log(`Progress: ${Math.min(start + CONCURRENCY, duplicateIndices.length)}/${duplicateIndices.length} (fixed=${fixed}, cleared=${cleared})`);
    }
  }

  // Final duplicate check
  const finalCounts = new Map();
  let finalWithPhoto = 0;
  for (const p of places) {
    if (p.photo?.url) {
      finalWithPhoto++;
      finalCounts.set(p.photo.url, (finalCounts.get(p.photo.url) || 0) + 1);
    }
  }
  const remainingDupes = [...finalCounts.values()].filter((c) => c > 1).length;

  fs.writeFileSync(DATA_PATH, JSON.stringify(places, null, 2) + "\n", "utf8");
  console.log("AUDIT COMPLETE:");
  console.log(`  Total places: ${places.length}`);
  console.log(`  Unique photos: ${finalWithPhoto}`);
  console.log(`  Fixed with unique Wikimedia/Wikipedia images: ${fixed}`);
  console.log(`  Cleared unresolvable duplicates: ${cleared}`);
  console.log(`  Remaining duplicate URLs: ${remainingDupes}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
