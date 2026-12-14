import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { isWithinIndiaBounds, type PlaceType, type VerificationTier } from "@bharatyatra/shared";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, "../data");

interface SparqlBinding {
  [key: string]: { value: string } | undefined;
}

function parseWktPoint(wkt?: string): [number, number] | null {
  if (!wkt) return null;
  const m = wkt.match(/Point\(([-\d.]+)\s+([-\d.]+)\)/i);
  if (!m) return null;
  const lng = Number(Number(m[1]).toFixed(5));
  const lat = Number(Number(m[2]).toFixed(5));
  return isWithinIndiaBounds(lng, lat) ? [lng, lat] : null;
}

async function sparql(query: string): Promise<SparqlBinding[]> {
  const res = await fetch(
    "https://query.wikidata.org/sparql?format=json&query=" + encodeURIComponent(query),
    {
      headers: { "User-Agent": "BharatYatra/1.0 (contact@bharatyatra.example)" },
      signal: AbortSignal.timeout(45_000),
    },
  );
  if (!res.ok) {
    throw new Error(`SPARQL error ${res.status}: ${(await res.text()).slice(0, 200)}`);
  }
  const json = (await res.json()) as { results: { bindings: SparqlBinding[] } };
  return json.results.bindings;
}

function inferType(catId: string, label: string): PlaceType {
  const lower = label.toLowerCase();
  if (catId === "Q46169" || catId === "Q179049" || lower.includes("national park") || lower.includes("wildlife") || lower.includes("tiger reserve")) {
    return "wildlife";
  }
  if (catId === "Q23413" || catId === "Q16560" || lower.includes("fort") || lower.includes("palace") || lower.includes("mahal")) {
    return "fort_palace";
  }
  if (catId === "Q44539" || catId === "Q16970" || catId === "Q32815" || catId === "Q44613" || lower.includes("temple") || lower.includes("mandir") || lower.includes("monastery") || lower.includes("gurudwara") || lower.includes("mosque") || lower.includes("church")) {
    return "temple_pilgrimage";
  }
  if (catId === "Q40080" || lower.includes("beach")) return "beach";
  if (catId === "Q34038" || lower.includes("falls") || lower.includes("waterfall")) return "waterfall";
  if (catId === "Q33506" || lower.includes("museum")) return "museum";
  if (catId === "Q8502" || lower.includes("hill") || lower.includes("peak")) return "hill_station";
  if (catId === "Q23397" || catId === "Q23442" || lower.includes("lake") || lower.includes("island")) return "nature";
  return "heritage";
}

function commonsThumbUrl(rawUrl?: string): string | null {
  if (!rawUrl) return null;
  const fileName = rawUrl.split("/").pop();
  if (!fileName) return null;
  return `https://commons.wikimedia.org/wiki/Special:FilePath/${fileName}?width=800`;
}

async function fetchWikiSummary(articleUrl?: string): Promise<string | null> {
  if (!articleUrl) return null;
  const title = articleUrl.split("/wiki/").pop();
  if (!title) return null;
  try {
    const res = await fetch(
      `https://en.wikipedia.org/api/rest_v1/page/summary/${title}`,
      {
        headers: { "User-Agent": "BharatYatra/1.0 (contact@bharatyatra.example)" },
        signal: AbortSignal.timeout(6000),
      },
    );
    if (!res.ok) return null;
    const data = (await res.json()) as { extract?: string };
    return data.extract ? data.extract.slice(0, 600) : null;
  } catch {
    return null;
  }
}

interface BuiltPlace {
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
  articleUrl?: string;
}

async function main() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const byWid = new Map<string, BuiltPlace>();

  const addBinding = (
    b: SparqlBinding,
    tier: VerificationTier,
    extraTag?: string,
    catOverride?: string,
  ) => {
    const wid = b.p?.value.split("/").pop();
    const nameEn = b.pLabel?.value;
    const coord = parseWktPoint(b.coord?.value);
    if (!wid || !nameEn || !coord || /^Q\d+$/.test(nameEn)) return;

    const catId = catOverride || b.cat?.value.split("/").pop() || "";
    const unescoId = b.unesco?.value;
    const desc = b.pDesc?.value;
    const articleUrl = b.article?.value;
    const imgUrl = commonsThumbUrl(b.img?.value);

    const existing = byWid.get(wid);
    if (existing) {
      if (tier === "tier1_hero") existing.suggestedTier = "tier1_hero";
      else if (tier === "tier2_standard" && existing.suggestedTier === "tier3_long_tail") {
        existing.suggestedTier = "tier2_standard";
      }
      if (extraTag && !existing.tags.includes(extraTag)) existing.tags.push(extraTag);
      if (unescoId) existing.unescoId = unescoId;
      return;
    }

    const sources: BuiltPlace["sources"] = [
      {
        source: "wikidata",
        sourceUrl: `https://www.wikidata.org/wiki/${wid}`,
        license: "CC0-1.0",
        excerpt: desc || undefined,
      },
    ];
    if (articleUrl) {
      sources.push({
        source: "wikipedia",
        sourceUrl: articleUrl,
        license: "CC-BY-SA-4.0",
        excerpt: desc ? `${nameEn} — ${desc}` : undefined,
      });
    }
    if (unescoId) {
      sources.push({
        source: "unesco_whc",
        sourceUrl: `https://whc.unesco.org/en/list/${unescoId}`,
        license: "UNESCO-Open-Access",
        excerpt: `UNESCO World Heritage Site #${unescoId}`,
      });
    }
    if (extraTag === "protected_area") {
      sources.push({
        source: "protected_areas_registry",
        sourceUrl: `https://www.wikidata.org/wiki/${wid}`,
        license: "CC0-1.0",
        excerpt: `Protected wildlife area in India`,
      });
    }

    byWid.set(wid, {
      wikidataId: wid,
      nameEn,
      nameTa: b.pLabelTa?.value,
      nameHi: b.pLabelHi?.value,
      type: inferType(catId, nameEn),
      tags: extraTag ? [extraTag] : [],
      coordinates: coord,
      suggestedTier: unescoId ? "tier1_hero" : tier,
      description: desc,
      unescoId,
      articleUrl,
      photo: imgUrl
        ? {
            url: imgUrl,
            caption: nameEn,
            attribution: "Wikimedia Commons contributors",
            license: "CC-BY-SA / Wikimedia Commons",
            sourceUrl: b.img?.value ?? null,
          }
        : undefined,
      sources,
    });
  };

  // 1. UNESCO World Heritage Sites in India (Tier 1 Hero)
  const unescoRows = await sparql(`SELECT DISTINCT ?p ?pLabel ?pLabelTa ?pLabelHi ?pDesc ?coord ?unesco ?img ?article WHERE {
    ?p wdt:P17 wd:Q668; wdt:P757 ?unesco; wdt:P625 ?coord.
    OPTIONAL { ?p wdt:P18 ?img. }
    OPTIONAL { ?article schema:about ?p; schema:isPartOf <https://en.wikipedia.org/>. }
    OPTIONAL { ?p rdfs:label ?pLabelTa FILTER(LANG(?pLabelTa)="ta") }
    OPTIONAL { ?p rdfs:label ?pLabelHi FILTER(LANG(?pLabelHi)="hi") }
    OPTIONAL { ?p schema:description ?pDesc FILTER(LANG(?pDesc)="en") }
    SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
  }`);
  unescoRows.forEach((b) => addBinding(b, "tier1_hero", "unesco"));

  // 2. National Parks & Wildlife Sanctuaries (Tier 1 / Tier 2)
  const parkRows = await sparql(`SELECT DISTINCT ?p ?pLabel ?pLabelTa ?pLabelHi ?pDesc ?cat ?coord ?img ?article WHERE {
    VALUES ?cat { wd:Q46169 wd:Q179049 }
    ?p wdt:P31 ?cat; wdt:P17 wd:Q668; wdt:P625 ?coord.
    OPTIONAL { ?p wdt:P18 ?img. }
    OPTIONAL { ?article schema:about ?p; schema:isPartOf <https://en.wikipedia.org/>. }
    OPTIONAL { ?p rdfs:label ?pLabelTa FILTER(LANG(?pLabelTa)="ta") }
    OPTIONAL { ?p rdfs:label ?pLabelHi FILTER(LANG(?pLabelHi)="hi") }
    OPTIONAL { ?p schema:description ?pDesc FILTER(LANG(?pDesc)="en") }
    SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
  }`);
  parkRows.forEach((b) =>
    addBinding(
      b,
      b.cat?.value.endsWith("Q46169") ? "tier1_hero" : "tier2_standard",
      "protected_area",
    ),
  );

  // 3. ASI / Heritage / Forts / Palaces / Museums / Beaches / Waterfalls / Temples (Tier 2 & Tier 3)
  const categories = [
    { qid: "wd:Q23413", tier: "tier2_standard" as const, tag: "fort_palace" },
    { qid: "wd:Q16560", tier: "tier2_standard" as const, tag: "palace" },
    { qid: "wd:Q33506", tier: "tier2_standard" as const, tag: "museum" },
    { qid: "wd:Q40080", tier: "tier2_standard" as const, tag: "beach" },
    { qid: "wd:Q34038", tier: "tier2_standard" as const, tag: "waterfall" },
    { qid: "wd:Q570116", tier: "tier2_standard" as const, tag: "tourist_attraction" },
    { qid: "wd:Q839954", tier: "tier2_standard" as const, tag: "archaeological_site" },
    { qid: "wd:Q44539", tier: "tier3_long_tail" as const, tag: "temple" },
    { qid: "wd:Q44613", tier: "tier2_standard" as const, tag: "monastery" },
    { qid: "wd:Q23397", tier: "tier3_long_tail" as const, tag: "lake" },
    { qid: "wd:Q23442", tier: "tier3_long_tail" as const, tag: "island" },
  ];

  for (const c of categories) {
    const rows = await sparql(`SELECT DISTINCT ?p ?pLabel ?pLabelTa ?pLabelHi ?pDesc ?coord ?img ?article WHERE {
      ?p wdt:P31 ${c.qid}; wdt:P17 wd:Q668; wdt:P625 ?coord.
      OPTIONAL { ?p wdt:P18 ?img. }
      OPTIONAL { ?article schema:about ?p; schema:isPartOf <https://en.wikipedia.org/>. }
      OPTIONAL { ?p rdfs:label ?pLabelTa FILTER(LANG(?pLabelTa)="ta") }
      OPTIONAL { ?p rdfs:label ?pLabelHi FILTER(LANG(?pLabelHi)="hi") }
      OPTIONAL { ?p schema:description ?pDesc FILTER(LANG(?pDesc)="en") }
      SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
    } LIMIT 350`);
    rows.forEach((b) => addBinding(b, c.tier, c.tag, c.qid.replace("wd:", "")));
  }

  // Enrich top Tier 1 Hero places with real Wikipedia REST summaries (polite concurrency)
  const allPlaces = Array.from(byWid.values());
  const heroWithWiki = allPlaces
    .filter((p) => p.suggestedTier === "tier1_hero" && p.articleUrl)
    .slice(0, 80);

  for (let i = 0; i < heroWithWiki.length; i += 8) {
    const batch = heroWithWiki.slice(i, i + 8);
    await Promise.all(
      batch.map(async (p) => {
        const summary = await fetchWikiSummary(p.articleUrl);
        if (summary) {
          p.description = summary;
          const wikiSrc = p.sources.find((s) => s.source === "wikipedia");
          if (wikiSrc) wikiSrc.excerpt = summary;
        }
      }),
    );
  }

  fs.writeFileSync(path.join(DATA_DIR, "india-places.json"), JSON.stringify(allPlaces));
  console.log(`Built ${allPlaces.length} real Indian places across tiers.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
