import type { PlaceType, VerificationTier } from "@bharatyatra/shared";
import { env } from "../config/env.js";
import { isUrlAllowedByRobots } from "./robotsGuard.js";

export interface RawImportedPlace {
  nameEn: string;
  nameTa?: string;
  nameHi?: string;
  nameLocal?: string;
  type: PlaceType;
  tags: string[];
  coordinates: [number, number]; // [lng, lat]
  suggestedTier: VerificationTier;
  description?: string;
  historySignificance?: string;
  bestSeasonMonths?: number[];
  bestSeasonLabel?: string;
  openingHours?: string | null;
  closedDays?: string[];
  entryFees?: {
    indianAdultInr?: number | null;
    indianChildInr?: number | null;
    foreignAdultInr?: number | null;
    cameraFeeInr?: number | null;
    notes?: string | null;
  };
  recommendedDurationMinutes?: number | null;
  dressCodeAndEtiquette?: string | null;
  safariOpenMonths?: number[];
  safariClosureNote?: string | null;
  permits?: {
    required: boolean;
    permitType: "ILP" | "PAP" | "RAP" | "forest" | "none" | "unverified";
    notes?: string | null;
    officialUrl?: string | null;
  };
  altitudeMeters?: number | null;
  acclimatizationNotes?: string | null;
  wheelchairAccessible?: boolean | null;
  bookingLinks?: Array<{ label: string; url: string; official: boolean }>;
  photo?: {
    url: string;
    caption: string;
    attribution: string;
    license: string;
    sourceUrl: string | null;
  };
  externalIds: {
    osmType?: string;
    osmId?: string;
    wikidataId?: string;
    unescoId?: string;
    asiId?: string;
  };
  sources: Array<{
    source: string;
    sourceUrl: string | null;
    license: string;
    excerpt?: string;
  }>;
}

export interface PlacesConnector {
  readonly name: string;
  fetchByState(stateIsoCode: string, limit?: number): Promise<RawImportedPlace[]>;
}

function mapOsmTagsToType(tags: Record<string, string>): PlaceType {
  if (tags.historic === "fort" || tags.castle_type) return "fort_palace";
  if (tags.historic) return "heritage";
  if (tags.amenity === "place_of_worship") return "temple_pilgrimage";
  if (tags.leisure === "nature_reserve" || tags.boundary === "national_park") return "wildlife";
  if (tags.natural === "beach") return "beach";
  if (tags.waterway === "waterfall") return "waterfall";
  if (tags.tourism === "museum") return "museum";
  if (tags.natural === "peak" || tags.tourism === "viewpoint") return "hill_station";
  if (tags.tourism === "attraction") return "heritage";
  return "other";
}

export class OsmOverpassConnector implements PlacesConnector {
  readonly name = "osm_overpass";

  async fetchByState(stateIsoCode: string, limit = 25): Promise<RawImportedPlace[]> {
    const allowed = await isUrlAllowedByRobots(env.OVERPASS_BASE_URL);
    if (!allowed) return [];

    const query = `[out:json][timeout:25];
area["ISO3166-2"="${stateIsoCode}"]->.searchArea;
(
  node["tourism"~"attraction|museum|viewpoint"]["name"](area.searchArea);
  node["historic"~"monument|fort|archaeological_site|memorial"]["name"](area.searchArea);
  node["natural"~"beach|peak"]["name"](area.searchArea);
  node["waterway"="waterfall"]["name"](area.searchArea);
  way["boundary"="national_park"]["name"](area.searchArea);
);
out center ${limit};`;

    const res = await fetch(env.OVERPASS_BASE_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "User-Agent": env.OSM_USER_AGENT,
      },
      body: new URLSearchParams({ data: query }),
      signal: AbortSignal.timeout(25_000),
    });
    if (!res.ok) return [];

    const json = (await res.json()) as {
      elements?: Array<{
        type: string;
        id: number;
        lat?: number;
        lon?: number;
        center?: { lat: number; lon: number };
        tags?: Record<string, string>;
      }>;
    };

    const out: RawImportedPlace[] = [];
    for (const el of json.elements ?? []) {
      const tags = el.tags ?? {};
      const lat = el.lat ?? el.center?.lat;
      const lng = el.lon ?? el.center?.lon;
      if (!tags.name || lat === undefined || lng === undefined) continue;

      out.push({
        nameEn: tags["name:en"] || tags.name,
        nameTa: tags["name:ta"],
        nameHi: tags["name:hi"],
        nameLocal: tags.name,
        type: mapOsmTagsToType(tags),
        tags: Object.entries(tags)
          .filter(([k]) => ["tourism", "historic", "natural", "heritage", "religion"].includes(k))
          .map(([, v]) => v),
        coordinates: [lng, lat],
        suggestedTier: "tier3_long_tail",
        openingHours: tags.opening_hours ?? null,
        wheelchairAccessible:
          tags.wheelchair === "yes" ? true : tags.wheelchair === "no" ? false : null,
        externalIds: {
          osmType: el.type,
          osmId: `${el.type}/${el.id}`,
          wikidataId: tags.wikidata,
        },
        sources: [
          {
            source: "osm_overpass",
            sourceUrl: `https://www.openstreetmap.org/${el.type}/${el.id}`,
            license: "ODbL-1.0",
          },
        ],
      });
    }
    return out;
  }
}

export class GooglePlacesConnector implements PlacesConnector {
  readonly name = "google_places";

  async fetchByState(_stateIsoCode: string): Promise<RawImportedPlace[]> {
    if (!env.GOOGLE_PLACES_API_KEY) {
      return [];
    }
    // Pluggable interface ready for Google Places API v1 when key is configured
    return [];
  }
}
