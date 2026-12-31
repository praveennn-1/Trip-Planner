import { getMeiliClient } from "../db/meilisearch.js";
import { PlaceModel } from "../models/Place.js";
import { normalizeStateCode } from "@bharatyatra/shared";
import { logger } from "../utils/logger.js";
const INDEX_NAME = "places_v1";
function tierRank(tier) {
    if (tier === "tier1_hero")
        return 1;
    if (tier === "tier2_standard")
        return 2;
    return 3;
}
export function toSearchDoc(place) {
    return {
        id: place._id.toString(),
        slug: place.slug,
        name_en: place.name.en,
        name_ta: place.name.ta,
        name_hi: place.name.hi,
        name_local: place.name.local,
        stateCode: place.stateCode,
        districtSlug: place.districtSlug,
        type: place.type,
        tags: place.tags,
        description: place.keyNotes.description.value ?? "",
        verificationTier: place.verificationTier,
        verificationTierRank: tierRank(place.verificationTier),
        verificationStatus: place.verificationStatus,
        curationWave: place.curationWave,
        bestSeasonMonths: place.keyNotes.bestSeason.months ?? [],
        wheelchairAccessible: Boolean(place.keyNotes.accessibility.wheelchairAccessible),
        permitRequired: Boolean(place.keyNotes.permits.required),
        _geo: {
            lat: place.location.coordinates[1],
            lng: place.location.coordinates[0],
        },
    };
}
export async function ensureMeiliIndex() {
    const client = getMeiliClient();
    if (!client)
        return;
    try {
        const index = client.index(INDEX_NAME);
        await index.updateSettings({
            searchableAttributes: [
                "name_en",
                "name_ta",
                "name_hi",
                "name_local",
                "districtSlug",
                "stateCode",
                "tags",
                "description",
            ],
            filterableAttributes: [
                "stateCode",
                "districtSlug",
                "type",
                "verificationTier",
                "verificationStatus",
                "curationWave",
                "bestSeasonMonths",
                "wheelchairAccessible",
                "permitRequired",
                "_geo",
            ],
            sortableAttributes: ["verificationTierRank", "_geo"],
        });
    }
    catch (err) {
        logger.debug({ err }, "Meilisearch index setup skipped");
    }
}
export async function indexPlacesInSearch(places) {
    const client = getMeiliClient();
    if (!client || places.length === 0)
        return;
    try {
        await ensureMeiliIndex();
        await client.index(INDEX_NAME).addDocuments(places.map(toSearchDoc));
    }
    catch (err) {
        logger.debug({ err }, "Meilisearch indexing skipped");
    }
}
export async function searchPlaces(params) {
    const limit = Math.min(params.limit ?? 24, 300);
    const page = Math.max(params.page ?? 1, 1);
    const normalizedStateCode = params.stateCode ? normalizeStateCode(params.stateCode) || params.stateCode.trim().toUpperCase() : "";
    const client = getMeiliClient();
    if (client) {
        try {
            const filters = ['verificationStatus != "archived"'];
            if (normalizedStateCode)
                filters.push(`stateCode = "${normalizedStateCode}"`);
            if (params.districtSlug)
                filters.push(`districtSlug = "${params.districtSlug.toLowerCase()}"`);
            if (params.type)
                filters.push(`type = "${params.type}"`);
            if (params.tier)
                filters.push(`verificationTier = "${params.tier}"`);
            if (params.wave)
                filters.push(`curationWave = ${params.wave}`);
            if (params.seasonMonth)
                filters.push(`bestSeasonMonths = ${params.seasonMonth}`);
            if (params.wheelchairAccessible)
                filters.push("wheelchairAccessible = true");
            const res = await client.index(INDEX_NAME).search(params.q ?? "", {
                filter: filters.join(" AND "),
                sort: ["verificationTierRank:asc"],
                limit,
                offset: (page - 1) * limit,
            });
            const ids = res.hits.map((h) => String(h.id));
            const docs = await PlaceModel.find({ _id: { $in: ids } }).lean();
            const byId = new Map(docs.map((d) => [d._id.toString(), d]));
            return {
                engine: "meilisearch",
                total: res.estimatedTotalHits ?? docs.length,
                items: ids.map((id) => byId.get(id)).filter(Boolean),
            };
        }
        catch {
            // Fall back to MongoDB query
        }
    }
    const mongoFilter = {
        verificationStatus: { $ne: "archived" },
    };
    if (normalizedStateCode)
        mongoFilter.stateCode = normalizedStateCode;
    if (params.districtSlug)
        mongoFilter.districtSlug = params.districtSlug.toLowerCase();
    if (params.type)
        mongoFilter.type = params.type;
    if (params.tier)
        mongoFilter.verificationTier = params.tier;
    if (params.wave)
        mongoFilter.curationWave = params.wave;
    if (params.seasonMonth)
        mongoFilter["keyNotes.bestSeason.months"] = params.seasonMonth;
    if (params.wheelchairAccessible) {
        mongoFilter["keyNotes.accessibility.wheelchairAccessible"] = true;
    }
    if (params.q?.trim()) {
        const regex = new RegExp(params.q.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
        mongoFilter.$or = [
            { "name.en": regex },
            { "name.ta": regex },
            { "name.hi": regex },
            { "name.local": regex },
            { searchText: regex },
            { tags: regex },
            { districtSlug: regex },
            { stateCode: regex },
            { "keyNotes.description.value": regex },
        ];
    }
    const [total, items] = await Promise.all([
        PlaceModel.countDocuments(mongoFilter),
        PlaceModel.find(mongoFilter)
            .sort({ verificationTier: 1, "name.en": 1 })
            .skip((page - 1) * limit)
            .limit(limit)
            .lean(),
    ]);
    return { engine: "mongodb_fallback", total, items };
}
