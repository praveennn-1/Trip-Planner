import fs from "node:fs";
import path from "node:path";

const STATE_NAME_CACHE = new Map();
let cachedDataset = null;

function resolveDataDir() {
  const candidates = [
    path.resolve(process.cwd(), "server/src/data"),
    path.resolve(process.cwd(), "../server/src/data"),
  ];
  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, "india-states.json"))) {
      return dir;
    }
  }
  return candidates[0];
}

function slugify(input) {
  return String(input || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90);
}

function pointInBbox(lng, lat, bbox) {
  if (!Array.isArray(bbox) || bbox.length !== 4) return false;
  return lng >= bbox[0] && lng <= bbox[2] && lat >= bbox[1] && lat <= bbox[3];
}

function distSq(aLng, aLat, bLng, bLat) {
  const dx = aLng - bLng;
  const dy = aLat - bLat;
  return dx * dx + dy * dy;
}

function assignStateAndDistrict(lng, lat, states, districtsByState, allDistricts) {
  // Prefer districts whose bbox contains the point, picking the closest centroid
  let bestDistrict = null;
  let bestDist = Infinity;

  for (let i = 0; i < allDistricts.length; i += 1) {
    const d = allDistricts[i];
    if (pointInBbox(lng, lat, d.bbox)) {
      const c = d.centroid?.coordinates;
      const d2 = Array.isArray(c) ? distSq(lng, lat, c[0], c[1]) : 0;
      if (d2 < bestDist) {
        bestDist = d2;
        bestDistrict = d;
      }
    }
  }

  if (bestDistrict) {
    return {
      stateCode: bestDistrict.stateCode,
      districtSlug: bestDistrict.slug,
      districtName: bestDistrict.name?.en || bestDistrict.slug,
    };
  }

  // Fallback: match state bbox, then closest district in that state
  let bestState = null;
  let bestStateDist = Infinity;
  for (const s of states) {
    if (pointInBbox(lng, lat, s.bbox)) {
      const c = s.centroid?.coordinates;
      const d2 = Array.isArray(c) ? distSq(lng, lat, c[0], c[1]) : 0;
      if (d2 < bestStateDist) {
        bestStateDist = d2;
        bestState = s;
      }
    }
  }
  if (!bestState) {
    for (const s of states) {
      const c = s.centroid?.coordinates;
      if (!Array.isArray(c)) continue;
      const d2 = distSq(lng, lat, c[0], c[1]);
      if (d2 < bestStateDist) {
        bestStateDist = d2;
        bestState = s;
      }
    }
  }

  const stateCode = bestState?.code || "IN";
  const stateDistricts = districtsByState.get(stateCode) || [];
  let nearestDist = null;
  let nearestD2 = Infinity;
  for (const d of stateDistricts) {
    const c = d.centroid?.coordinates;
    if (!Array.isArray(c)) continue;
    const d2 = distSq(lng, lat, c[0], c[1]);
    if (d2 < nearestD2) {
      nearestD2 = d2;
      nearestDist = d;
    }
  }

  return {
    stateCode,
    districtSlug: nearestDist?.slug || "",
    districtName: nearestDist?.name?.en || "",
  };
}

function normalizePhoto(rawPhoto) {
  if (!rawPhoto || !rawPhoto.url) return [];
  return [
    {
      url: rawPhoto.url,
      attribution: rawPhoto.attribution || rawPhoto.author || "Wikimedia Commons",
      license: rawPhoto.license || "CC",
      sourceUrl: rawPhoto.sourceUrl || rawPhoto.url,
    },
  ];
}

export function loadStaticDataset() {
  if (cachedDataset) return cachedDataset;

  const dataDir = resolveDataDir();
  const statesRaw = JSON.parse(fs.readFileSync(path.join(dataDir, "india-states.json"), "utf8"));
  const districtsRaw = JSON.parse(fs.readFileSync(path.join(dataDir, "india-districts.json"), "utf8"));
  const placesRaw = JSON.parse(fs.readFileSync(path.join(dataDir, "india-places.json"), "utf8"));

  const states = statesRaw
    .filter((s) => s && s.isActive !== false)
    .map((s) => {
      STATE_NAME_CACHE.set(s.code, s.name?.en || s.code);
      return {
        ...s,
        _id: s.code,
      };
    });

  const districtsByState = new Map();
  const districtCounts = new Map();
  const districts = districtsRaw.filter((d) => d && d.status !== "archived").map((d) => ({
    ...d,
    _id: `${d.stateCode}::${d.slug}`,
  }));

  for (const d of districts) {
    const list = districtsByState.get(d.stateCode) || [];
    list.push(d);
    districtsByState.set(d.stateCode, list);
    districtCounts.set(d.stateCode, (districtCounts.get(d.stateCode) || 0) + 1);
  }

  const statesWithCounts = states
    .map((s) => ({
      code: s.code,
      isoCode: s.isoCode,
      slug: s.slug,
      name: s.name,
      kind: s.kind,
      curationWave: s.curationWave,
      region: s.region,
      capital: s.capital,
      wikidataId: s.wikidataId,
      centroid: s.centroid,
      bbox: s.bbox,
      overview: s.overview,
      bestMonths: s.bestMonths,
      languages: s.languages,
      isActive: s.isActive !== false,
      districtCount: districtCounts.get(s.code) || 0,
      _id: s.code,
    }))
    .sort((a, b) => (a.curationWave - b.curationWave) || String(a.name?.en || "").localeCompare(String(b.name?.en || "")));

  const stateByCode = new Map(statesWithCounts.map((s) => [s.code, s]));
  const usedSlugs = new Set();

  const places = placesRaw
    .filter((p) => p && p.nameEn && Array.isArray(p.coordinates) && p.coordinates.length === 2)
    .map((p) => {
      const [lng, lat] = p.coordinates;
      const geo = assignStateAndDistrict(lng, lat, states, districtsByState, districts);
      const st = stateByCode.get(geo.stateCode);

      let baseSlug = slugify(`${p.nameEn}-${geo.stateCode}`);
      if (!baseSlug) baseSlug = slugify(p.wikidataId || "place");
      let slug = baseSlug;
      let suffix = 2;
      while (usedSlugs.has(slug)) {
        slug = `${baseSlug}-${suffix}`;
        suffix += 1;
      }
      usedSlugs.add(slug);

      const photos = normalizePhoto(p.photo);
      const searchText = [
        p.nameEn,
        p.nameTa,
        p.nameHi,
        geo.districtName,
        geo.districtSlug,
        st?.name?.en,
        geo.stateCode,
        p.type,
        ...(Array.isArray(p.tags) ? p.tags : []),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return {
        _id: p.wikidataId || slug,
        slug,
        wikidataId: p.wikidataId || null,
        name: {
          en: p.nameEn,
          ta: p.nameTa || "",
          hi: p.nameHi || "",
          local: p.nameTa || p.nameHi || p.nameEn,
        },
        description: p.description || "",
        type: p.type || "heritage",
        tags: Array.isArray(p.tags) ? p.tags : [],
        stateCode: geo.stateCode,
        districtSlug: geo.districtSlug,
        location: {
          type: "Point",
          coordinates: [lng, lat],
        },
        photos,
        verificationTier: p.suggestedTier || "tier2_verified",
        verificationStatus: "verified",
        curationWave: st?.curationWave || 2,
        unescoId: p.unescoId || null,
        sources: Array.isArray(p.sources) ? p.sources : [],
        verifiedMeta: p.verifiedMeta || {},
        articleUrl: p.articleUrl || null,
        wheelchairAccessible: false,
        bestMonths: st?.bestMonths || [],
        searchText,
      };
    });

  // Sort once: places with photos first, then tier1_hero first, then alphabetical
  places.sort((a, b) => {
    const photoDiff = Number(b.photos.length > 0) - Number(a.photos.length > 0);
    if (photoDiff !== 0) return photoDiff;
    const tierDiff =
      Number(b.verificationTier === "tier1_hero") - Number(a.verificationTier === "tier1_hero");
    if (tierDiff !== 0) return tierDiff;
    return String(a.name.en).localeCompare(String(b.name.en));
  });

  const placeBySlug = new Map(places.map((p) => [p.slug, p]));
  const stateBySlugOrCode = new Map();
  for (const s of statesWithCounts) {
    stateBySlugOrCode.set(s.slug.toLowerCase(), s);
    stateBySlugOrCode.set(s.code.toLowerCase(), s);
  }

  cachedDataset = {
    states: statesWithCounts,
    statesFull: states,
    districts,
    districtsByState,
    places,
    placeBySlug,
    stateByCode,
    stateBySlugOrCode,
  };
  return cachedDataset;
}

export function getStatesResponse({ wave, kind } = {}) {
  const { states } = loadStaticDataset();
  let items = states;
  if (wave && wave >= 1 && wave <= 5) {
    items = items.filter((s) => s.curationWave === wave);
  }
  if (kind === "state" || kind === "union_territory") {
    items = items.filter((s) => s.kind === kind);
  }
  return {
    totalStatesAndUts: items.length,
    totalActiveDistricts: items.reduce((acc, s) => acc + (s.districtCount || 0), 0),
    items,
  };
}

export function getStateDetailResponse(slugOrCode) {
  const { stateBySlugOrCode, districtsByState, statesFull } = loadStaticDataset();
  const key = String(slugOrCode || "").toLowerCase();
  const summary = stateBySlugOrCode.get(key);
  if (!summary) return null;
  const full = statesFull.find((s) => s.code === summary.code) || summary;
  const districts = (districtsByState.get(summary.code) || [])
    .map(({ boundary: _boundary, ...rest }) => rest)
    .sort((a, b) => String(a.name?.en || "").localeCompare(String(b.name?.en || "")));
  return {
    state: full,
    districtCount: districts.length,
    districts,
  };
}

export function getDistrictDetailResponse(stateCode, slug) {
  const { districtsByState } = loadStaticDataset();
  const list = districtsByState.get(String(stateCode || "").toUpperCase()) || [];
  const district = list.find((d) => d.slug.toLowerCase() === String(slug || "").toLowerCase());
  return district || null;
}

export function searchPlacesStatic(params = {}) {
  const { places } = loadStaticDataset();
  const q = String(params.q || "").trim().toLowerCase();
  const stateCode = String(params.stateCode || "").trim().toUpperCase();
  const districtSlug = String(params.districtSlug || "").trim().toLowerCase();
  const type = String(params.type || "").trim().toLowerCase();
  const tier = String(params.tier || "").trim();
  const wave = params.wave ? Number(params.wave) : 0;
  const seasonMonth = params.seasonMonth ? Number(params.seasonMonth) : 0;
  const wheelchairAccessible = params.wheelchairAccessible === true || params.wheelchairAccessible === "true";
  const limit = Math.min(300, Math.max(1, Number(params.limit) || 24));
  const page = Math.min(200, Math.max(1, Number(params.page) || 1));

  const tokens = q ? q.split(/\s+/).filter(Boolean) : [];

  const filtered = places.filter((p) => {
    if (stateCode && p.stateCode !== stateCode) return false;
    if (districtSlug && p.districtSlug !== districtSlug) return false;
    if (type && String(p.type || "").toLowerCase() !== type) return false;
    if (tier && p.verificationTier !== tier) return false;
    if (wave && p.curationWave !== wave) return false;
    if (wheelchairAccessible && !p.wheelchairAccessible) return false;
    if (seasonMonth && Array.isArray(p.bestMonths) && p.bestMonths.length > 0 && !p.bestMonths.includes(seasonMonth)) {
      return false;
    }
    if (tokens.length > 0) {
      for (const t of tokens) {
        if (!p.searchText.includes(t)) return false;
      }
    }
    return true;
  });

  const start = (page - 1) * limit;
  const items = filtered.slice(start, start + limit).map(({ searchText: _st, ...rest }) => rest);

  return {
    engine: "static-json",
    total: filtered.length,
    page,
    limit,
    items,
  };
}

export function suggestPlacesStatic(qRaw, limitRaw = 10) {
  const { places } = loadStaticDataset();
  const q = String(qRaw || "").trim().toLowerCase();
  const limit = Math.min(20, Math.max(1, Number(limitRaw) || 10));
  if (!q) return { query: "", total: 0, items: [] };

  const matches = [];
  for (const p of places) {
    if (!p.searchText.includes(q)) continue;
    const en = String(p.name?.en || "").toLowerCase();
    let score = 1;
    if (en === q) score = 100;
    else if (en.startsWith(q)) score = 60;
    else if (en.includes(q)) score = 30;
    else if (p.stateCode.toLowerCase() === q) score = 20;
    if (p.photos.length > 0) score += 5;
    matches.push({ p, score });
  }
  matches.sort((a, b) => b.score - a.score);

  return {
    query: qRaw,
    total: matches.length,
    items: matches.slice(0, limit).map(({ p }) => ({
      slug: p.slug,
      name: p.name,
      type: p.type,
      stateCode: p.stateCode,
      districtSlug: p.districtSlug,
      location: p.location,
      verificationStatus: p.verificationStatus,
      tags: p.tags,
    })),
  };
}

export function getViewportPlacesStatic(bboxStr, { type, tier } = {}) {
  const parts = String(bboxStr || "").split(",").map(Number);
  if (
    parts.length !== 4 ||
    parts.some((n) => !Number.isFinite(n)) ||
    parts[0] >= parts[2] ||
    parts[1] >= parts[3]
  ) {
    return null;
  }
  const [minLng, minLat, maxLng, maxLat] = parts;
  const { places } = loadStaticDataset();
  const items = [];
  for (const p of places) {
    const [lng, lat] = p.location.coordinates;
    if (lng < minLng || lng > maxLng || lat < minLat || lat > maxLat) continue;
    if (type && p.type !== type) continue;
    if (tier && p.verificationTier !== tier) continue;
    items.push({
      slug: p.slug,
      name: p.name,
      type: p.type,
      stateCode: p.stateCode,
      districtSlug: p.districtSlug,
      location: p.location,
      verificationTier: p.verificationTier,
      verificationStatus: p.verificationStatus,
    });
    if (items.length >= 300) break;
  }
  return { count: items.length, items };
}

export function getCoverageResponse(stateCodeFilter) {
  const { states, places } = loadStaticDataset();
  const placeCountByState = new Map();
  for (const p of places) {
    placeCountByState.set(p.stateCode, (placeCountByState.get(p.stateCode) || 0) + 1);
  }
  const rows = states
    .filter((s) => !stateCodeFilter || s.code === stateCodeFilter.toUpperCase())
    .map((s) => ({
      stateCode: s.code,
      stateName: s.name?.en || s.code,
      slug: s.slug,
      kind: s.kind,
      curationWave: s.curationWave,
      districtCount: s.districtCount || 0,
      placeCount: placeCountByState.get(s.code) || 0,
    }));
  return {
    totalStatesAndUts: rows.length,
    totalDistricts: rows.reduce((a, r) => a + r.districtCount, 0),
    totalPlaces: rows.reduce((a, r) => a + r.placeCount, 0),
    states: rows,
  };
}
