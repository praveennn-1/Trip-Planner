import { env } from "../config/env.js";
import { isUrlAllowedByRobots } from "./robotsGuard.js";
function mapOsmTagsToType(tags) {
    if (tags.historic === "fort" || tags.castle_type)
        return "fort_palace";
    if (tags.historic)
        return "heritage";
    if (tags.amenity === "place_of_worship")
        return "temple_pilgrimage";
    if (tags.leisure === "nature_reserve" || tags.boundary === "national_park")
        return "wildlife";
    if (tags.natural === "beach")
        return "beach";
    if (tags.waterway === "waterfall")
        return "waterfall";
    if (tags.tourism === "museum")
        return "museum";
    if (tags.natural === "peak" || tags.tourism === "viewpoint")
        return "hill_station";
    if (tags.tourism === "attraction")
        return "heritage";
    return "other";
}
export class OsmOverpassConnector {
    name = "osm_overpass";
    async fetchByState(stateIsoCode, limit = 25) {
        const allowed = await isUrlAllowedByRobots(env.OVERPASS_BASE_URL);
        if (!allowed)
            return [];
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
        if (!res.ok)
            return [];
        const json = (await res.json());
        const out = [];
        for (const el of json.elements ?? []) {
            const tags = el.tags ?? {};
            const lat = el.lat ?? el.center?.lat;
            const lng = el.lon ?? el.center?.lon;
            if (!tags.name || lat === undefined || lng === undefined)
                continue;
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
                wheelchairAccessible: tags.wheelchair === "yes" ? true : tags.wheelchair === "no" ? false : null,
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
export class GooglePlacesConnector {
    name = "google_places";
    async fetchByState(_stateIsoCode) {
        if (!env.GOOGLE_PLACES_API_KEY) {
            return [];
        }
        // Pluggable interface ready for Google Places API v1 when key is configured
        return [];
    }
}
