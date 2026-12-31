import { DistrictModel } from "../models/District.js";
import { PlaceModel } from "../models/Place.js";
import { StateUtModel } from "../models/StateUt.js";

const originGeoCache = new Map();

function escapeRegex(raw) {
  return raw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function resolveIndianOrigin(originQuery = "New Delhi", originLat, originLng) {
  if (Number.isFinite(originLat) && Number.isFinite(originLng)) {
    return {
      name: originQuery?.trim() || "Current GPS Location",
      coords: [originLng, originLat],
      matched: true,
      source: "gps",
    };
  }

  const trimmed = String(originQuery || "").trim();
  if (!trimmed) {
    return { name: INDIAN_ORIGINS[0].name, coords: INDIAN_ORIGINS[0].coords, matched: true, source: "default" };
  }

  const cacheKey = trimmed.toLowerCase();
  if (originGeoCache.has(cacheKey)) {
    return originGeoCache.get(cacheKey);
  }

  const preset = INDIAN_ORIGINS.find((c) => c.name.toLowerCase() === cacheKey);
  if (preset) {
    const res = { name: preset.name, coords: preset.coords, matched: true, source: "preset" };
    originGeoCache.set(cacheKey, res);
    return res;
  }

  const exactRx = new RegExp(`^${escapeRegex(trimmed)}$`, "i");
  const partialRx = new RegExp(escapeRegex(trimmed), "i");

  const dist =
    (await DistrictModel.findOne({ "name.en": exactRx, status: "active" }).select("name centroid").lean()) ||
    (await DistrictModel.findOne({ "name.en": partialRx, status: "active" }).select("name centroid").lean());
  if (dist?.centroid?.coordinates?.length === 2) {
    const res = { name: dist.name.en, coords: dist.centroid.coordinates, matched: true, source: "district" };
    originGeoCache.set(cacheKey, res);
    return res;
  }

  const place =
    (await PlaceModel.findOne({ "name.en": exactRx }).select("name location").lean()) ||
    (await PlaceModel.findOne({ "name.en": partialRx }).select("name location").lean());
  if (place?.location?.coordinates?.length === 2) {
    const res = { name: place.name.en, coords: place.location.coordinates, matched: true, source: "place" };
    originGeoCache.set(cacheKey, res);
    return res;
  }

  const stateDoc =
    (await StateUtModel.findOne({ $or: [{ "name.en": exactRx }, { code: trimmed.toUpperCase() }] })
      .select("name code capital centroid")
      .lean()) ||
    (await StateUtModel.findOne({ "name.en": partialRx }).select("name code capital centroid").lean());
  if (stateDoc?.centroid?.coordinates?.length === 2) {
    const label = stateDoc.capital ? `${stateDoc.capital}, ${stateDoc.name.en}` : stateDoc.name.en;
    const res = { name: label, coords: stateDoc.centroid.coordinates, matched: true, source: "state" };
    originGeoCache.set(cacheKey, res);
    return res;
  }

  // Fallback to OpenStreetMap Nominatim for any Indian native village, town, or city
  try {
    const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(`${trimmed}, India`)}&countrycodes=in&format=json&limit=1`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const resp = await fetch(url, {
      headers: { "User-Agent": "GoIndiaTravelAtlas/1.0" },
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (resp.ok) {
      const rows = await resp.json();
      if (Array.isArray(rows) && rows[0]?.lon && rows[0]?.lat) {
        const res = {
          name: rows[0].display_name?.split(",").slice(0, 2).join(", ") || trimmed,
          coords: [Number(rows[0].lon), Number(rows[0].lat)],
          matched: true,
          source: "nominatim",
        };
        originGeoCache.set(cacheKey, res);
        return res;
      }
    }
  } catch {
    // Fall through cleanly if offline
  }

  return {
    name: trimmed,
    coords: INDIAN_ORIGINS[0].coords,
    matched: false,
    source: "fallback",
  };
}

export const STATE_REGION_MAP = {
  JK: "North", LA: "North", HP: "North", UK: "North", PB: "North",
  CH: "North", HR: "North", DL: "North", UP: "North",
  RJ: "West", GJ: "West", MH: "West", GA: "West", DH: "West",
  MP: "Central", CG: "Central",
  TN: "South", KL: "South", KA: "South", AP: "South", TS: "South", PY: "South",
  WB: "East", BR: "East", JH: "East", OR: "East",
  AS: "North-East", AR: "North-East", ML: "North-East", MN: "North-East",
  MZ: "North-East", NL: "North-East", TR: "North-East", SK: "North-East",
  AN: "Islands", LD: "Islands",
};

export const INDIAN_ORIGINS = [
  { name: "New Delhi", coords: [77.209, 28.6139] },
  { name: "Mumbai", coords: [72.8777, 19.076] },
  { name: "Bengaluru", coords: [77.5946, 12.9716] },
  { name: "Chennai", coords: [80.2707, 13.0827] },
  { name: "Kolkata", coords: [88.3639, 22.5726] },
  { name: "Hyderabad", coords: [78.4867, 17.385] },
  { name: "Jaipur", coords: [75.7873, 26.9124] },
  { name: "Ahmedabad", coords: [72.5714, 23.0225] },
  { name: "Pune", coords: [73.8567, 18.5204] },
  { name: "Kochi", coords: [76.2673, 9.9312] },
  { name: "Chandigarh", coords: [76.7794, 30.7333] },
  { name: "Lucknow", coords: [80.9462, 26.8467] },
  { name: "Guwahati", coords: [91.7362, 26.1445] },
  { name: "Bhopal", coords: [77.4126, 23.2599] },
  { name: "Bhubaneswar", coords: [85.8245, 20.2961] },
  { name: "Varanasi", coords: [82.9739, 25.3176] },
];

const REGIONAL_CUISINE = {
  RJ: {
    dishes: [
      { dish: "Dal Baati Churma", avgCostInr: 220, dietary: "veg" },
      { dish: "Pyaaz Kachori & Mirchi Bada", avgCostInr: 80, dietary: "veg" },
      { dish: "Ghewar & Mawa Lassi", avgCostInr: 140, dietary: "veg" },
    ],
    market: "Johari & Bapu Heritage Bazaar",
    crafts: ["Hand-block printed textiles", "Blue pottery", "Bandhani & lac bangles", "Spices"],
  },
  KL: {
    dishes: [
      { dish: "Karimeen Pollichathu", avgCostInr: 420, dietary: "non_veg" },
      { dish: "Appam with Vegetable Stew", avgCostInr: 180, dietary: "veg" },
      { dish: "Malabar Parotta & Banana Chips", avgCostInr: 140, dietary: "veg" },
    ],
    market: "Spice & Coir Craft Market",
    crafts: ["Malabar black pepper & cardamom", "Coir weaves", "Kasavu handloom", "Brass lamps"],
  },
  TN: {
    dishes: [
      { dish: "Chettinad Banana Leaf Meals", avgCostInr: 220, dietary: "veg" },
      { dish: "Filter Coffee & Ghee Roast Dosa", avgCostInr: 110, dietary: "veg" },
      { dish: "Madurai Jigarthanda", avgCostInr: 90, dietary: "veg" },
    ],
    market: "Temple Town Handloom & Brass Market",
    crafts: ["Kanchipuram silk", "Tanjore art plates", "Bronze castings", "Filter coffee blends"],
  },
  HP: {
    dishes: [
      { dish: "Himachali Dham Platter", avgCostInr: 260, dietary: "veg" },
      { dish: "Steamed Siddu with Walnut Chutney", avgCostInr: 140, dietary: "veg" },
      { dish: "Tibetan Thukpa & Momos", avgCostInr: 150, dietary: "both" },
    ],
    market: "Mall Road Woollen & Craft Market",
    crafts: ["Kullu & Kinnauri shawls", "Chamba rumal", "Wooden carvings", "Apple preserves"],
  },
  LA: {
    dishes: [
      { dish: "Skyu & Thukpa Noodle Soup", avgCostInr: 180, dietary: "both" },
      { dish: "Apricot Jam & Butter Tea", avgCostInr: 120, dietary: "veg" },
      { dish: "Tigmo Steamed Bread & Stew", avgCostInr: 190, dietary: "both" },
    ],
    market: "Leh Main Bazaar & Tibetan Market",
    crafts: ["Pashmina woollens", "Apricot kernel oil", "Thangka scrolls", "Copper prayer bowls"],
  },
  GA: {
    dishes: [
      { dish: "Goan Fish Curry & Red Rice", avgCostInr: 340, dietary: "non_veg" },
      { dish: "Poi Bread with Ros Omelette", avgCostInr: 120, dietary: "non_veg" },
      { dish: "Bebinca & Roasted Cashews", avgCostInr: 180, dietary: "veg" },
    ],
    market: "Mapusa & Coastal Craft Market",
    crafts: ["Roasted Goa cashews", "Azulejos ceramic tiles", "Shell craft", "Kokum & spices"],
  },
  UP: {
    dishes: [
      { dish: "Kachori Sabzi & Hot Jalebi", avgCostInr: 90, dietary: "veg" },
      { dish: "Banarasi Tamatar Chaat & Malaiyo", avgCostInr: 110, dietary: "veg" },
      { dish: "Awadhi Tehri & Thandai", avgCostInr: 160, dietary: "veg" },
    ],
    market: "Old City Silk & Brass Bazaar",
    crafts: ["Banarasi silk weaves", "Marble inlay craft", "Chikankari embroidery", "Attar"],
  },
  KA: {
    dishes: [
      { dish: "Bisi Bele Bath & Mysore Pak", avgCostInr: 150, dietary: "veg" },
      { dish: "Jolada Roti & Yennegai", avgCostInr: 170, dietary: "veg" },
      { dish: "Coorg Pandi Curry / Filter Kaapi", avgCostInr: 240, dietary: "both" },
    ],
    market: "Devaraja & Heritage Craft Bazaar",
    crafts: ["Mysore silk & sandalwood soap", "Channapatna wooden toys", "Coorg Arabica coffee"],
  },
};

const DEFAULT_CUISINE = {
  dishes: [
    { dish: "Regional Heritage Thali", avgCostInr: 220, dietary: "veg" },
    { dish: "Local Street Chaat & Masala Chai", avgCostInr: 90, dietary: "veg" },
    { dish: "Traditional Sweet & Seasonal Lassi", avgCostInr: 110, dietary: "veg" },
  ],
  market: "Central Handicraft & Spice Bazaar",
  crafts: ["Handloom textiles", "Local spice packs", "Artisan pottery", "Souvenir postcards"],
};

function formatTitle(slug) {
  return (slug || "")
    .split("-")
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ""))
    .join(" ");
}

export function haversineKm(a, b) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b[1] - a[1]);
  const dLon = toRad(b[0] - a[0]);
  const lat1 = toRad(a[1]);
  const lat2 = toRad(b[1]);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function mapCategories(type, tags = []) {
  const set = new Set();
  const t = (type || "").toLowerCase();
  if (t.includes("heritage") || t.includes("fort") || t.includes("museum")) set.add("Heritage");
  if (t.includes("temple") || t.includes("pilgrimage") || t.includes("spiritual")) set.add("Spiritual/Temple");
  if (t.includes("wildlife")) set.add("Wildlife/National Park");
  if (t.includes("beach")) set.add("Beach");
  if (t.includes("hill")) set.add("Hill Station");
  if (t.includes("waterfall")) set.add("Waterfall");
  if (t.includes("nature")) set.add("Adventure");
  if (t.includes("market")) set.add("Cultural/Festival");
  for (const tag of tags) {
    const low = tag.toLowerCase();
    if (low.includes("backwater")) set.add("Backwaters");
    if (low.includes("desert")) set.add("Desert");
    if (low.includes("lake")) set.add("Lake");
    if (low.includes("offbeat")) set.add("Offbeat");
  }
  if (set.size === 0) set.add("Heritage");
  return [...set];
}

export function enrichPlaceData(place) {
  if (!place) return place;
  const stateCode = (place.stateCode || "IN").toUpperCase();
  const district = formatTitle(place.districtSlug) || stateCode;
  const placeName = place.name?.en || "Destination";
  const region = place.region || STATE_REGION_MAP[stateCode] || "India";
  const categories =
    place.categories?.length > 0 ? place.categories : mapCategories(place.type, place.tags);
  const reg = REGIONAL_CUISINE[stateCode] || DEFAULT_CUISINE;

  const isOutdoor = ["beach", "hill_station", "waterfall", "nature"].includes(place.type);
  const openTime = place.keyNotes?.openingHours?.value || (isOutdoor ? "Sunrise to Sunset (06:00 AM – 06:30 PM)" : "08:30 AM – 05:30 PM");
  const peakHours =
    place.peakHours ||
    (place.type === "temple_pilgrimage"
      ? "07:30 AM – 11:00 AM & Evening Aarti"
      : "10:00 AM – 01:30 PM");

  const hotels =
    place.hotels?.length > 0
      ? place.hotels
      : [
          {
            name: `${district} Heritage Residency`,
            tier: "luxury",
            rating: 4.6,
            distanceKm: 2.1,
            pricePerNightInr: 6800,
            amenities: ["Wi-Fi", "AC", "Parking", "Breakfast"],
            bookingUrl: `https://www.google.com/travel/hotels/${encodeURIComponent(`${placeName} ${district} India`)}`,
          },
          {
            name: `Hotel ${district} Courtyard`,
            tier: "mid_range",
            rating: 4.3,
            distanceKm: 1.4,
            pricePerNightInr: 2900,
            amenities: ["Wi-Fi", "AC", "Parking", "Breakfast"],
            bookingUrl: `https://www.google.com/travel/hotels/${encodeURIComponent(`${district} hotels India`)}`,
          },
          {
            name: `${placeName.split(" ").slice(0, 2).join(" ")} Traveller Lodge & Homestay`,
            tier: "budget_lodge",
            rating: 4.1,
            distanceKm: 0.8,
            pricePerNightInr: 1150,
            amenities: ["Wi-Fi", "Parking", "Home-cooked meals"],
            bookingUrl: `https://www.google.com/travel/hotels/${encodeURIComponent(`${district} budget stay India`)}`,
          },
        ];

  const bestFood = place.bestFood?.length > 0 ? place.bestFood : reg.dishes;

  const restaurants =
    place.restaurants?.length > 0
      ? place.restaurants
      : [
          {
            name: `${district} Spice Kitchen`,
            cuisine: `${region} Indian & Regional Thali`,
            dietary: "both",
            rating: 4.4,
            priceForTwoInr: 650,
            distanceKm: 0.7,
            hours: "08:00 AM – 10:30 PM",
            mustTryDishes: reg.dishes.slice(0, 2).map((d) => d.dish),
          },
          {
            name: `Old Town Bhojanalaya & Tiffin`,
            cuisine: "Pure Veg Home-Style Indian",
            dietary: "veg",
            rating: 4.3,
            priceForTwoInr: 340,
            distanceKm: 0.5,
            hours: "07:00 AM – 09:30 PM",
            mustTryDishes: [reg.dishes[1]?.dish || "Masala Dosa & Chai"],
          },
          {
            name: `Verandah Courtyard Cafe`,
            cuisine: "Cafe, Regional Snacks & Chai",
            dietary: "veg",
            rating: 4.2,
            priceForTwoInr: 480,
            distanceKm: 1.1,
            hours: "08:30 AM – 09:00 PM",
            mustTryDishes: [reg.dishes[2]?.dish || "Masala Chai & Pakora"],
          },
        ];

  const shops =
    place.shops?.length > 0
      ? place.shops
      : [
          {
            name: `${district} ${reg.market}`,
            marketName: reg.market,
            specialties: reg.crafts,
            timings: "10:00 AM – 08:30 PM",
            distanceKm: 1.2,
          },
          {
            name: `State Emporium & Artisan Co-op (${stateCode})`,
            marketName: `${district} Craft Lane`,
            specialties: reg.crafts.slice(0, 3),
            timings: "10:30 AM – 07:30 PM",
            distanceKm: 1.8,
          },
        ];

  return {
    ...place,
    region,
    categories,
    peakHours,
    keyNotes: {
      ...place.keyNotes,
      openingHours: {
        ...(place.keyNotes?.openingHours || {}),
        value: openTime,
      },
    },
    hotels,
    bestFood,
    restaurants,
    shops,
  };
}

export function computePlaceTravelEstimate({
  place,
  originCity = "New Delhi",
  originLat,
  originLng,
  resolvedOriginData,
  travelers = 2,
  days = 2,
  tier = "mid",
}) {
  const destCoords = place?.location?.coordinates || [77.209, 28.6139];
  let originCoords = resolvedOriginData?.coords || INDIAN_ORIGINS[0].coords;
  let resolvedOrigin = resolvedOriginData?.name || originCity;

  if (!resolvedOriginData) {
    if (Number.isFinite(originLat) && Number.isFinite(originLng)) {
      originCoords = [originLng, originLat];
      resolvedOrigin = originCity || "Current GPS Location";
    } else {
      const found = INDIAN_ORIGINS.find(
        (c) => c.name.toLowerCase() === originCity.trim().toLowerCase(),
      );
      if (found) {
        originCoords = found.coords;
        resolvedOrigin = found.name;
      }
    }
  }

  const straightKm = haversineKm(originCoords, destCoords);
  const roadDistanceKm = Math.max(15, Math.round(straightKm * 1.28));
  const roadHours = Number((roadDistanceKm / 48).toFixed(1));

  const perDay = {
    budget: { localTransport: 350, stay: 1150, food: 450 },
    mid: { localTransport: 900, stay: 2900, food: 950 },
    luxury: { localTransport: 2400, stay: 6800, food: 2100 },
  }[tier] || { localTransport: 900, stay: 2900, food: 950 };

  const intercityPerPerson = {
    budget: Math.round(Math.max(350, roadDistanceKm * 1.4)),
    mid: Math.round(Math.max(850, roadDistanceKm * 2.8)),
    luxury: Math.round(Math.max(2500, roadDistanceKm * 6.5)),
  }[tier] || Math.round(Math.max(850, roadDistanceKm * 2.8));

  const entryAdult = place?.keyNotes?.entryFees?.indianAdultInr ?? 0;
  const entryTotal = entryAdult * travelers;
  const stayRooms = Math.ceil(travelers / 2);
  const stayTotal = perDay.stay * stayRooms * days;
  const localTransportTotal = perDay.localTransport * days;
  const foodTotal = perDay.food * travelers * days;
  const intercityTotal = intercityPerPerson * travelers;
  const totalEstimatedInr =
    intercityTotal + localTransportTotal + stayTotal + foodTotal + entryTotal;

  const railSummary =
    place?.keyNotes?.nearestRailway?.stationName ||
    `${formatTitle(place?.districtSlug)} Junction`;
  const railDist = place?.keyNotes?.nearestRailway?.distanceKm ?? 12;
  const airSummary =
    place?.keyNotes?.nearestAirport?.airportName ||
    `${formatTitle(place?.districtSlug)} Domestic Airport`;
  const airDist = place?.keyNotes?.nearestAirport?.distanceKm ?? 48;

  return {
    originCity: resolvedOrigin,
    originMatched: resolvedOriginData ? resolvedOriginData.matched : true,
    originCoordinates: originCoords,
    destCoordinates: destCoords,
    roadDistanceKm,
    estimatedRoadHours: roadHours,
    connectivity: {
      air: `${airSummary} (~${airDist} km)`,
      rail: `${railSummary} (~${railDist} km)`,
      road: `~${roadDistanceKm} km from ${resolvedOrigin} (~${roadHours} hrs by highway/bus/cab)`,
    },
    breakdown: {
      travelers,
      days,
      tier,
      intercityTransportInr: intercityTotal,
      localTransportInr: localTransportTotal,
      stayInr: stayTotal,
      foodInr: foodTotal,
      entryFeesInr: entryTotal,
      totalEstimatedInr,
      perPersonTotalInr: Math.round(totalEstimatedInr / Math.max(1, travelers)),
    },
  };
}
