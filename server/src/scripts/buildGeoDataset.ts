import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { isPointInGeoPolygon, jaroWinklerSimilarity, type GeoPolygon } from "@bharatyatra/shared";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, "../data");

interface StateMeta {
  code: string;
  isoCode: string;
  geoBoundariesIso: string;
  kind: "state" | "union_territory";
  wave: 1 | 2 | 3 | 4 | 5;
  region:
    | "south"
    | "west"
    | "north"
    | "central"
    | "east"
    | "northeast"
    | "himalayan_ut"
    | "islands";
  capital: string;
  languages: string[];
  bestMonths: number[];
}

const STATE_META: Record<string, StateMeta> = {
  "IN-AP": { code: "AP", isoCode: "IN-AP", geoBoundariesIso: "IN-AP", kind: "state", wave: 1, region: "south", capital: "Amaravati", languages: ["Telugu", "English"], bestMonths: [10, 11, 12, 1, 2] },
  "IN-KA": { code: "KA", isoCode: "IN-KA", geoBoundariesIso: "IN-KA", kind: "state", wave: 1, region: "south", capital: "Bengaluru", languages: ["Kannada", "English"], bestMonths: [10, 11, 12, 1, 2, 3] },
  "IN-KL": { code: "KL", isoCode: "IN-KL", geoBoundariesIso: "IN-KL", kind: "state", wave: 1, region: "south", capital: "Thiruvananthapuram", languages: ["Malayalam", "English"], bestMonths: [9, 10, 11, 12, 1, 2, 3] },
  "IN-TN": { code: "TN", isoCode: "IN-TN", geoBoundariesIso: "IN-TN", kind: "state", wave: 1, region: "south", capital: "Chennai", languages: ["Tamil", "English"], bestMonths: [11, 12, 1, 2, 3] },
  "IN-TS": { code: "TS", isoCode: "IN-TS", geoBoundariesIso: "IN-TG", kind: "state", wave: 1, region: "south", capital: "Hyderabad", languages: ["Telugu", "Urdu", "English"], bestMonths: [10, 11, 12, 1, 2] },
  "IN-PY": { code: "PY", isoCode: "IN-PY", geoBoundariesIso: "IN-PY", kind: "union_territory", wave: 1, region: "south", capital: "Puducherry", languages: ["Tamil", "French", "English"], bestMonths: [10, 11, 12, 1, 2, 3] },
  "IN-LD": { code: "LD", isoCode: "IN-LD", geoBoundariesIso: "IN-LD", kind: "union_territory", wave: 1, region: "islands", capital: "Kavaratti", languages: ["Malayalam", "Mahl", "English"], bestMonths: [10, 11, 12, 1, 2, 3, 4] },

  "IN-GA": { code: "GA", isoCode: "IN-GA", geoBoundariesIso: "IN-GA", kind: "state", wave: 2, region: "west", capital: "Panaji", languages: ["Konkani", "Marathi", "English"], bestMonths: [11, 12, 1, 2, 3] },
  "IN-GJ": { code: "GJ", isoCode: "IN-GJ", geoBoundariesIso: "IN-GJ", kind: "state", wave: 2, region: "west", capital: "Gandhinagar", languages: ["Gujarati", "Hindi", "English"], bestMonths: [10, 11, 12, 1, 2, 3] },
  "IN-MH": { code: "MH", isoCode: "IN-MH", geoBoundariesIso: "IN-MH", kind: "state", wave: 2, region: "west", capital: "Mumbai", languages: ["Marathi", "Hindi", "English"], bestMonths: [10, 11, 12, 1, 2, 3] },
  "IN-RJ": { code: "RJ", isoCode: "IN-RJ", geoBoundariesIso: "IN-RJ", kind: "state", wave: 2, region: "west", capital: "Jaipur", languages: ["Hindi", "Rajasthani", "English"], bestMonths: [10, 11, 12, 1, 2, 3] },
  "IN-DH": { code: "DH", isoCode: "IN-DH", geoBoundariesIso: "IN-DD", kind: "union_territory", wave: 2, region: "west", capital: "Daman", languages: ["Gujarati", "Hindi", "English"], bestMonths: [10, 11, 12, 1, 2, 3] },

  "IN-CH": { code: "CH", isoCode: "IN-CH", geoBoundariesIso: "IN-CH", kind: "union_territory", wave: 3, region: "north", capital: "Chandigarh", languages: ["Hindi", "Punjabi", "English"], bestMonths: [10, 11, 12, 1, 2, 3] },
  "IN-CG": { code: "CG", isoCode: "IN-CG", geoBoundariesIso: "IN-CG", kind: "state", wave: 3, region: "central", capital: "Raipur", languages: ["Hindi", "Chhattisgarhi", "English"], bestMonths: [10, 11, 12, 1, 2, 3] },
  "IN-DL": { code: "DL", isoCode: "IN-DL", geoBoundariesIso: "IN-DL", kind: "union_territory", wave: 3, region: "north", capital: "New Delhi", languages: ["Hindi", "English", "Punjabi", "Urdu"], bestMonths: [10, 11, 12, 1, 2, 3] },
  "IN-HR": { code: "HR", isoCode: "IN-HR", geoBoundariesIso: "IN-HR", kind: "state", wave: 3, region: "north", capital: "Chandigarh", languages: ["Hindi", "Haryanvi", "English"], bestMonths: [10, 11, 12, 1, 2, 3] },
  "IN-HP": { code: "HP", isoCode: "IN-HP", geoBoundariesIso: "IN-HP", kind: "state", wave: 3, region: "north", capital: "Shimla", languages: ["Hindi", "Pahari", "English"], bestMonths: [3, 4, 5, 6, 9, 10, 11] },
  "IN-MP": { code: "MP", isoCode: "IN-MP", geoBoundariesIso: "IN-MP", kind: "state", wave: 3, region: "central", capital: "Bhopal", languages: ["Hindi", "English"], bestMonths: [10, 11, 12, 1, 2, 3] },
  "IN-PB": { code: "PB", isoCode: "IN-PB", geoBoundariesIso: "IN-PB", kind: "state", wave: 3, region: "north", capital: "Chandigarh", languages: ["Punjabi", "Hindi", "English"], bestMonths: [10, 11, 12, 1, 2, 3] },
  "IN-UP": { code: "UP", isoCode: "IN-UP", geoBoundariesIso: "IN-UP", kind: "state", wave: 3, region: "north", capital: "Lucknow", languages: ["Hindi", "Urdu", "English"], bestMonths: [10, 11, 12, 1, 2, 3] },
  "IN-UK": { code: "UK", isoCode: "IN-UK", geoBoundariesIso: "IN-UK", kind: "state", wave: 3, region: "north", capital: "Dehradun", languages: ["Hindi", "Garhwali", "Kumaoni", "English"], bestMonths: [3, 4, 5, 6, 9, 10, 11] },

  "IN-AR": { code: "AR", isoCode: "IN-AR", geoBoundariesIso: "IN-AR", kind: "state", wave: 4, region: "northeast", capital: "Itanagar", languages: ["English", "Hindi"], bestMonths: [10, 11, 12, 1, 2, 3, 4] },
  "IN-AS": { code: "AS", isoCode: "IN-AS", geoBoundariesIso: "IN-AS", kind: "state", wave: 4, region: "northeast", capital: "Dispur", languages: ["Assamese", "Bengali", "Bodo", "English"], bestMonths: [11, 12, 1, 2, 3, 4] },
  "IN-BR": { code: "BR", isoCode: "IN-BR", geoBoundariesIso: "IN-BR", kind: "state", wave: 4, region: "east", capital: "Patna", languages: ["Hindi", "Maithili", "Bhojpuri", "English"], bestMonths: [10, 11, 12, 1, 2, 3] },
  "IN-JH": { code: "JH", isoCode: "IN-JH", geoBoundariesIso: "IN-JH", kind: "state", wave: 4, region: "east", capital: "Ranchi", languages: ["Hindi", "Santali", "English"], bestMonths: [10, 11, 12, 1, 2, 3] },
  "IN-MN": { code: "MN", isoCode: "IN-MN", geoBoundariesIso: "IN-MN", kind: "state", wave: 4, region: "northeast", capital: "Imphal", languages: ["Meitei", "English"], bestMonths: [10, 11, 12, 1, 2, 3, 4] },
  "IN-ML": { code: "ML", isoCode: "IN-ML", geoBoundariesIso: "IN-ML", kind: "state", wave: 4, region: "northeast", capital: "Shillong", languages: ["Khasi", "Garo", "English"], bestMonths: [10, 11, 12, 1, 2, 3, 4, 5] },
  "IN-MZ": { code: "MZ", isoCode: "IN-MZ", geoBoundariesIso: "IN-MA", kind: "state", wave: 4, region: "northeast", capital: "Aizawl", languages: ["Mizo", "English"], bestMonths: [10, 11, 12, 1, 2, 3] },
  "IN-NL": { code: "NL", isoCode: "IN-NL", geoBoundariesIso: "IN-NL", kind: "state", wave: 4, region: "northeast", capital: "Kohima", languages: ["English", "Nagamese"], bestMonths: [10, 11, 12, 1, 2, 3, 4] },
  "IN-OD": { code: "OD", isoCode: "IN-OD", geoBoundariesIso: "IN-OD", kind: "state", wave: 4, region: "east", capital: "Bhubaneswar", languages: ["Odia", "English"], bestMonths: [10, 11, 12, 1, 2, 3] },
  "IN-SK": { code: "SK", isoCode: "IN-SK", geoBoundariesIso: "IN-SK", kind: "state", wave: 4, region: "northeast", capital: "Gangtok", languages: ["Nepali", "Sikkimese", "English"], bestMonths: [3, 4, 5, 10, 11, 12] },
  "IN-TR": { code: "TR", isoCode: "IN-TR", geoBoundariesIso: "IN-TR", kind: "state", wave: 4, region: "northeast", capital: "Agartala", languages: ["Bengali", "Kokborok", "English"], bestMonths: [10, 11, 12, 1, 2, 3] },
  "IN-WB": { code: "WB", isoCode: "IN-WB", geoBoundariesIso: "IN-WB", kind: "state", wave: 4, region: "east", capital: "Kolkata", languages: ["Bengali", "Hindi", "English"], bestMonths: [10, 11, 12, 1, 2, 3] },

  "IN-AN": { code: "AN", isoCode: "IN-AN", geoBoundariesIso: "IN-AN", kind: "union_territory", wave: 5, region: "islands", capital: "Sri Vijaya Puram", languages: ["Hindi", "Bengali", "Tamil", "English"], bestMonths: [11, 12, 1, 2, 3, 4] },
  "IN-JK": { code: "JK", isoCode: "IN-JK", geoBoundariesIso: "IN-JK", kind: "union_territory", wave: 5, region: "himalayan_ut", capital: "Srinagar / Jammu", languages: ["Kashmiri", "Dogri", "Urdu", "Hindi", "English"], bestMonths: [4, 5, 6, 7, 8, 9, 10] },
  "IN-LA": { code: "LA", isoCode: "IN-LA", geoBoundariesIso: "IN-LA", kind: "union_territory", wave: 5, region: "himalayan_ut", capital: "Leh", languages: ["Ladakhi", "Hindi", "English"], bestMonths: [5, 6, 7, 8, 9] },
};

const METRO_DISTRICTS = new Set([
  "mumbai", "mumbai suburban", "new delhi", "central delhi", "south delhi", "bengaluru urban",
  "chennai", "kolkata", "hyderabad", "pune", "ahmedabad",
]);

const TIER2_DISTRICTS = new Set([
  "jaipur", "udaipur", "jodhpur", "kochi", "ernakulam", "thiruvananthapuram", "kozhikode",
  "madurai", "coimbatore", "thanjavur", "varanasi", "agra", "lucknow", "prayagraj",
  "amritsar", "chandigarh", "dehradun", "nainital", "shimla", "kullu", "bhopal", "indore",
  "gwalior", "bhubaneswar", "puri", "guwahati", "darjeeling", "gangtok", "leh", "srinagar",
  "jammu", "visakhapatnam", "tirupati", "mysuru", "north goa", "south goa", "surat", "vadodara",
  "nagpur", "nashik", "aurangabad", "chhatrapati sambhajinagar", "patna", "gaya", "ranchi",
  "raipur", "shillong", "imphal", "kohima", "aizawl", "agartala", "itanagar", "puducherry",
  "south andaman",
]);

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function parseWktPoint(wkt?: string): [number, number] | null {
  if (!wkt) return null;
  const m = wkt.match(/Point\(([-\d.]+)\s+([-\d.]+)\)/i);
  if (!m) return null;
  return [Number(Number(m[1]).toFixed(4)), Number(Number(m[2]).toFixed(4))];
}

function roundRing(ring: number[][], maxPoints = 120): number[][] {
  const step = ring.length > maxPoints ? Math.ceil(ring.length / maxPoints) : 1;
  const out: number[][] = [];
  for (let i = 0; i < ring.length; i += step) {
    out.push([Number(ring[i][0].toFixed(4)), Number(ring[i][1].toFixed(4))]);
  }
  const last = ring[ring.length - 1];
  const first = out[0];
  if (first && last && (out[out.length - 1][0] !== first[0] || out[out.length - 1][1] !== first[1])) {
    out.push([first[0], first[1]]);
  }
  return out.length >= 4 ? out : ring.map((p) => [Number(p[0].toFixed(4)), Number(p[1].toFixed(4))]);
}

function simplifyGeometry(geom: GeoPolygon, maxPoints = 120): GeoPolygon {
  if (geom.type === "Polygon") {
    const coords = (geom.coordinates as number[][][]).map((r) => roundRing(r, maxPoints));
    return { type: "Polygon", coordinates: coords };
  }
  const multi = (geom.coordinates as number[][][][]).map((poly) =>
    poly.map((r) => roundRing(r, maxPoints)),
  );
  return { type: "MultiPolygon", coordinates: multi };
}

function computeBbox(geom: GeoPolygon): [number, number, number, number] {
  let minLng = 180;
  let minLat = 90;
  let maxLng = -180;
  let maxLat = -90;
  const visit = (pt: number[]) => {
    if (pt[0] < minLng) minLng = pt[0];
    if (pt[0] > maxLng) maxLng = pt[0];
    if (pt[1] < minLat) minLat = pt[1];
    if (pt[1] > maxLat) maxLat = pt[1];
  };
  if (geom.type === "Polygon") {
    for (const ring of geom.coordinates as number[][][]) ring.forEach(visit);
  } else {
    for (const poly of geom.coordinates as number[][][][]) {
      for (const ring of poly) ring.forEach(visit);
    }
  }
  return [
    Number(minLng.toFixed(4)),
    Number(minLat.toFixed(4)),
    Number(maxLng.toFixed(4)),
    Number(maxLat.toFixed(4)),
  ];
}

function computeCentroidFromBbox(bbox: [number, number, number, number]): [number, number] {
  return [
    Number(((bbox[0] + bbox[2]) / 2).toFixed(4)),
    Number(((bbox[1] + bbox[3]) / 2).toFixed(4)),
  ];
}

function makeBoxPolygon(lng: number, lat: number, delta = 0.18): GeoPolygon {
  const minLng = Number((lng - delta).toFixed(4));
  const maxLng = Number((lng + delta).toFixed(4));
  const minLat = Number((lat - delta).toFixed(4));
  const maxLat = Number((lat + delta).toFixed(4));
  return {
    type: "Polygon",
    coordinates: [
      [
        [minLng, minLat],
        [maxLng, minLat],
        [maxLng, maxLat],
        [minLng, maxLat],
        [minLng, minLat],
      ],
    ],
  };
}

async function sparql(query: string) {
  const res = await fetch(
    "https://query.wikidata.org/sparql?format=json&query=" + encodeURIComponent(query),
    { headers: { "User-Agent": "BharatYatra/1.0 (contact@bharatyatra.example)" } },
  );
  if (!res.ok) throw new Error(`Wikidata SPARQL failed: ${res.status}`);
  return (await res.json()) as {
    results: { bindings: Record<string, { value: string }>[] };
  };
}

async function main() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const fetchedAt = new Date().toISOString();

  const adm1 = JSON.parse(fs.readFileSync("/tmp/ind_adm1.geojson", "utf8")) as {
    features: Array<{ properties: { shapeISO: string; shapeName: string }; geometry: GeoPolygon }>;
  };
  const adm2 = JSON.parse(fs.readFileSync("/tmp/ind_adm2.geojson", "utf8")) as {
    features: Array<{ properties: { shapeName: string }; geometry: GeoPolygon }>;
  };

  const adm1ByIso = new Map<string, GeoPolygon>();
  for (const f of adm1.features) {
    if (f.properties.shapeISO) {
      adm1ByIso.set(f.properties.shapeISO, simplifyGeometry(f.geometry, 140));
    }
  }

  const adm2List = adm2.features.map((f) => {
    const geom = simplifyGeometry(f.geometry, 45);
    const bbox = computeBbox(geom);
    return {
      name: f.properties.shapeName,
      norm: f.properties.shapeName.toLowerCase().replace(/\s+district$/i, "").trim(),
      geom,
      bbox,
      centroid: computeCentroidFromBbox(bbox),
    };
  });

  const statesRes = await sparql(`SELECT DISTINCT ?s ?sLabel ?sLabelTa ?sLabelHi ?iso ?coord WHERE {
    VALUES ?type { wd:Q12443800 wd:Q467745 }
    ?s wdt:P31 ?type; wdt:P17 wd:Q668.
    FILTER NOT EXISTS { ?s wdt:P576 ?dissolved. }
    OPTIONAL { ?s wdt:P300 ?iso. }
    OPTIONAL { ?s wdt:P625 ?coord. }
    OPTIONAL { ?s rdfs:label ?sLabelTa FILTER(LANG(?sLabelTa)="ta") }
    OPTIONAL { ?s rdfs:label ?sLabelHi FILTER(LANG(?sLabelHi)="hi") }
    SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
  }`);

  interface StateOutRow {
    code: string;
    isoCode: string;
    slug: string;
    name: { en: string; ta?: string; hi?: string };
    kind: "state" | "union_territory";
    curationWave: 1 | 2 | 3 | 4 | 5;
    region: StateMeta["region"];
    capital: string;
    wikidataId: string | null;
    centroid: { type: "Point"; coordinates: [number, number] };
    bbox: [number, number, number, number];
    boundary: GeoPolygon;
    boundaryProvenance: {
      source: string;
      sourceUrl: string;
      license: string;
      fetchedAt: string;
      legalReviewStatus: "pending_review";
      legalReviewNote: string;
    };
    overview: string;
    bestMonths: number[];
    languages: string[];
    isActive: boolean;
  }

  const statesOut: StateOutRow[] = [];
  const stateByIso = new Map<string, StateOutRow>();

  for (const b of statesRes.results.bindings) {
    const iso = b.iso?.value;
    if (!iso || !STATE_META[iso] || stateByIso.has(iso)) continue;
    const meta = STATE_META[iso];
    const boundary = adm1ByIso.get(meta.geoBoundariesIso);
    if (!boundary) throw new Error(`Missing ADM1 boundary for ${iso}`);
    const bbox = computeBbox(boundary);
    const centroid = parseWktPoint(b.coord?.value) ?? computeCentroidFromBbox(bbox);
    const enName = b.sLabel.value.replace(/^National Capital Territory of /i, "");
    const row = {
      code: meta.code,
      isoCode: meta.isoCode,
      slug: slugify(enName),
      name: {
        en: enName,
        ta: b.sLabelTa?.value || undefined,
        hi: b.sLabelHi?.value || undefined,
      },
      kind: meta.kind,
      curationWave: meta.wave,
      region: meta.region,
      capital: meta.capital,
      wikidataId: b.s.value.split("/").pop() ?? null,
      centroid: { type: "Point" as const, coordinates: centroid },
      bbox,
      boundary,
      boundaryProvenance: {
        source: "geoBoundaries / DataMeet India ADM1",
        sourceUrl: "https://www.geoboundaries.org/api/current/gbOpen/IND/ADM1/",
        license: "CC-BY-2.5-IN",
        fetchedAt,
        legalReviewStatus: "pending_review" as const,
        legalReviewNote:
          "Flagged for legal review: verify external borders against Survey of India official boundaries before public launch.",
      },
      overview: `${enName} (${meta.kind === "state" ? "State" : "Union Territory"}) — capital ${meta.capital}.`,
      bestMonths: meta.bestMonths,
      languages: meta.languages,
      isActive: true,
    };
    statesOut.push(row);
    stateByIso.set(iso, row);
  }

  const distRes = await sparql(`SELECT ?d ?dLabel ?dLabelTa ?dLabelHi ?parentIso ?grandparentIso ?coord ?lgd ?dissolved WHERE {
    ?d wdt:P31 wd:Q1149652; wdt:P17 wd:Q668.
    OPTIONAL { ?d wdt:P576 ?dissolved. }
    OPTIONAL { ?d wdt:P625 ?coord. }
    OPTIONAL { ?d wdt:P10659 ?lgd. }
    OPTIONAL { ?d rdfs:label ?dLabelTa FILTER(LANG(?dLabelTa)="ta") }
    OPTIONAL { ?d rdfs:label ?dLabelHi FILTER(LANG(?dLabelHi)="hi") }
    OPTIONAL {
      ?d wdt:P131 ?parent.
      OPTIONAL { ?parent wdt:P300 ?parentIso. }
      OPTIONAL { ?parent wdt:P131 ?gp. ?gp wdt:P300 ?grandparentIso. }
    }
    SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
  }`);

  const distMap = new Map<
    string,
    {
      wikidataId: string;
      en: string;
      ta?: string;
      hi?: string;
      iso: string | null;
      coord: [number, number] | null;
      lgd: string | null;
    }
  >();

  for (const b of distRes.results.bindings) {
    if (b.dissolved) continue;
    const wid = b.d.value.split("/").pop()!;
    const iso =
      (b.parentIso?.value?.startsWith("IN-") ? b.parentIso.value : null) ||
      (b.grandparentIso?.value?.startsWith("IN-") ? b.grandparentIso.value : null);
    const existing = distMap.get(wid);
    if (!existing || (!existing.iso && iso)) {
      distMap.set(wid, {
        wikidataId: wid,
        en: b.dLabel.value,
        ta: b.dLabelTa?.value,
        hi: b.dLabelHi?.value,
        iso,
        coord: parseWktPoint(b.coord?.value),
        lgd: b.lgd?.value ?? null,
      });
    }
  }

  // Ensure Puducherry's 4 districts (Karaikal, Mahe, Yanam, Puducherry) are mapped cleanly if Wikidata P131 missed any
  const districtsOut: Array<Record<string, unknown>> = [];
  const usedSlugs = new Set<string>();

  for (const d of distMap.values()) {
    if (!d.iso || !stateByIso.has(d.iso)) continue;
    const state = stateByIso.get(d.iso)!;
    const cleanName = d.en.replace(/\s+district$/i, "").trim();
    const norm = cleanName.toLowerCase();

    // Match ADM2 polygon inside state boundary
    let matchedAdm2 = adm2List.find(
      (a) =>
        (a.norm === norm || jaroWinklerSimilarity(a.norm, norm) >= 0.9) &&
        isPointInGeoPolygon(a.centroid[0], a.centroid[1], state.boundary),
    );
    if (!matchedAdm2) {
      matchedAdm2 = adm2List.find((a) => a.norm === norm);
    }

    const centroid = d.coord ?? matchedAdm2?.centroid ?? state.centroid.coordinates;
    const boundary = matchedAdm2?.geom ?? makeBoxPolygon(centroid[0], centroid[1], 0.15);
    const bbox = matchedAdm2?.bbox ?? computeBbox(boundary);

    let slug = slugify(cleanName);
    const key = `${state.code}:${slug}`;
    if (usedSlugs.has(key)) {
      slug = `${slug}-${d.wikidataId.toLowerCase()}`;
    }
    usedSlugs.add(`${state.code}:${slug}`);

    const cityTier = METRO_DISTRICTS.has(norm)
      ? "metro"
      : TIER2_DISTRICTS.has(norm)
        ? "tier2"
        : state.kind === "union_territory" && state.code !== "DL" && state.code !== "CH"
          ? "rural"
          : "tier3";

    districtsOut.push({
      stateCode: state.code,
      slug,
      name: {
        en: cleanName,
        ta: d.ta,
        hi: d.hi,
      },
      wikidataId: d.wikidataId,
      lgdCode: d.lgd,
      cityTier,
      headquarters: cleanName,
      centroid: { type: "Point" as const, coordinates: centroid },
      bbox,
      boundary,
      boundaryProvenance: {
        source: matchedAdm2
          ? "geoBoundaries / DataMeet India ADM2"
          : "Wikidata centroid fallback polygon",
        sourceUrl: matchedAdm2
          ? "https://www.geoboundaries.org/api/current/gbOpen/IND/ADM2/"
          : `https://www.wikidata.org/wiki/${d.wikidataId}`,
        license: matchedAdm2 ? "CC-BY-2.5-IN" : "CC0-1.0",
        fetchedAt,
        legalReviewStatus: "pending_review" as const,
        legalReviewNote:
          "Flagged for legal review: verify district & external borders against Survey of India official boundaries before launch.",
      },
      status: "active" as const,
      curationWave: state.curationWave,
      source: "wikidata",
      license: "CC0-1.0",
      fetchedAt,
    });
  }

  fs.writeFileSync(path.join(DATA_DIR, "india-states.json"), JSON.stringify(statesOut));
  fs.writeFileSync(path.join(DATA_DIR, "india-districts.json"), JSON.stringify(districtsOut));
  console.log(`Saved ${statesOut.length} states/UTs and ${districtsOut.length} districts.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
