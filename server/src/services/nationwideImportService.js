import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { haversineKm, isPointInGeoPolygon, isWithinIndiaBounds, } from "@bharatyatra/shared";
import { StateUtModel } from "../models/StateUt.js";
import { DistrictModel } from "../models/District.js";
import { PlaceModel } from "../models/Place.js";
import { ImportJobModel } from "../models/ImportJob.js";
import { indexPlacesInSearch } from "./searchService.js";
import { logger } from "../utils/logger.js";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, "../data");
function slugify(input) {
    return input
        .toLowerCase()
        .replace(/&/g, "and")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
}
export async function runNationwideImport(options) {
    const existingCount = await PlaceModel.countDocuments();
    if (existingCount >= 500) {
        return { skipped: true, existingCount };
    }
    const rawPlaces = JSON.parse(fs.readFileSync(path.join(DATA_DIR, "india-places.json"), "utf8"));
    const [states, districts] = await Promise.all([
        StateUtModel.find({ isActive: true }).lean(),
        DistrictModel.find({ status: "active" }).lean(),
    ]);
    const districtsByState = new Map();
    for (const d of districts) {
        const arr = districtsByState.get(d.stateCode) ?? [];
        arr.push(d);
        districtsByState.set(d.stateCode, arr);
    }
    const resolveInMemory = (lng, lat) => {
        if (!isWithinIndiaBounds(lng, lat))
            return null;
        let state = states.find((s) => lng >= s.bbox[0] &&
            lng <= s.bbox[2] &&
            lat >= s.bbox[1] &&
            lat <= s.bbox[3] &&
            isPointInGeoPolygon(lng, lat, s.boundary));
        if (!state) {
            // Nearest state centroid within 150km for coastal islands
            let bestDist = 150;
            for (const s of states) {
                const d = haversineKm(lat, lng, s.centroid.coordinates[1], s.centroid.coordinates[0]);
                if (d < bestDist) {
                    bestDist = d;
                    state = s;
                }
            }
        }
        if (!state)
            return null;
        const stateDistricts = districtsByState.get(state.code) ?? [];
        let district = stateDistricts.find((d) => lng >= d.bbox[0] &&
            lng <= d.bbox[2] &&
            lat >= d.bbox[1] &&
            lat <= d.bbox[3] &&
            isPointInGeoPolygon(lng, lat, d.boundary));
        if (!district && stateDistricts.length > 0) {
            let bestDist = Infinity;
            for (const d of stateDistricts) {
                const dist = haversineKm(lat, lng, d.centroid.coordinates[1], d.centroid.coordinates[0]);
                if (dist < bestDist) {
                    bestDist = dist;
                    district = d;
                }
            }
        }
        if (!district)
            return null;
        return { state, district };
    };
    const tiersOrder = [
        "tier3_long_tail",
        "tier2_standard",
        "tier1_hero",
    ];
    const usedSlugs = new Set((await PlaceModel.find().select("slug").lean()).map((p) => p.slug));
    const seenWids = new Set((await PlaceModel.find().select("externalIds.wikidataId").lean())
        .map((p) => p.externalIds?.wikidataId)
        .filter((v) => Boolean(v)));
    const summary = {};
    const now = new Date();
    for (const tier of tiersOrder) {
        let rows = rawPlaces.filter((p) => p.suggestedTier === tier);
        if (options?.maxPerTier) {
            rows = rows.slice(0, options.maxPerTier);
        }
        const job = await ImportJobModel.create({
            pipeline: "nationwide_seed",
            stateCode: null,
            status: "running",
            startedAt: new Date(),
            stats: {
                fetched: rows.length,
                inserted: 0,
                updated: 0,
                deduplicated: 0,
                rejectedPolygon: 0,
                errors: 0,
            },
            logs: [`Importing ${tier} (${rows.length} records)`],
        });
        const docsToInsert = [];
        for (const row of rows) {
            if (seenWids.has(row.wikidataId)) {
                job.stats.deduplicated += 1;
                continue;
            }
            const resolved = resolveInMemory(row.coordinates[0], row.coordinates[1]);
            if (!resolved) {
                job.stats.rejectedPolygon += 1;
                continue;
            }
            seenWids.add(row.wikidataId);
            let slug = slugify(`${row.nameEn}-${resolved.district.slug}-${resolved.state.code}`);
            if (!slug || usedSlugs.has(slug)) {
                slug = `${slug || "place"}-${row.wikidataId.toLowerCase()}`;
            }
            usedSlugs.add(slug);
            const sourceRecords = row.sources.map((s) => ({
                source: s.source,
                sourceUrl: s.sourceUrl,
                license: s.license,
                fetchedAt: now,
                lastVerified: tier === "tier1_hero" || row.verifiedMeta?.verifiedAt ? now : null,
            }));
            const primaryProv = sourceRecords[0];
            const vm = row.verifiedMeta;
            const monthNames = [
                "Jan",
                "Feb",
                "Mar",
                "Apr",
                "May",
                "Jun",
                "Jul",
                "Aug",
                "Sep",
                "Oct",
                "Nov",
                "Dec",
            ];
            const bestSeasonLabel = resolved.state.bestMonths.length > 0
                ? `Best months: ${resolved.state.bestMonths.map((m) => monthNames[m - 1] || m).join(", ")}`
                : null;
            const defaultDurationByType = {
                wildlife: 180,
                fort_palace: 120,
                heritage: 120,
                museum: 120,
                hill_station: 180,
                beach: 90,
                waterfall: 90,
                nature: 90,
                temple_pilgrimage: 90,
            };
            const recommendedMins = defaultDurationByType[row.type] ?? 90;
            const getPermitInfo = (stateCode, placeType) => {
                switch (stateCode) {
                    case "AR":
                        return {
                            required: true,
                            permitType: "ILP",
                            officialUrl: "https://www.eilp.arunachal.gov.in/",
                            notes: "Inner Line Permit (eILP) required for non-Arunachal Indian citizens; foreign nationals require PAP.",
                        };
                    case "NL":
                        return {
                            required: true,
                            permitType: "ILP",
                            officialUrl: "https://ilp.nagaland.gov.in/",
                            notes: "Inner Line Permit (ILP) required for Indian tourists outside Nagaland; foreign visitors apply via e-FRRO.",
                        };
                    case "MZ":
                        return {
                            required: true,
                            permitType: "ILP",
                            officialUrl: "https://innerlinepass.mizoram.gov.in/",
                            notes: "Temporary Inner Line Pass (ILP) required for non-resident Indian visitors.",
                        };
                    case "MN":
                        return {
                            required: true,
                            permitType: "ILP",
                            officialUrl: "https://manipurilponline.mn.gov.in/",
                            notes: "Inner Line Permit (ILP) required for non-resident Indian citizens visiting Manipur.",
                        };
                    case "LD":
                        return {
                            required: true,
                            permitType: "ILP",
                            officialUrl: "https://lak.e-permit.utl.gov.in/",
                            notes: "Lakshadweep Entry Permit mandatory for all visitors prior to arrival.",
                        };
                    case "SK":
                        return {
                            required: false,
                            permitType: "PAP",
                            officialUrl: "https://indianfrro.gov.in/",
                            notes: "Gangtok & South/West Sikkim need no domestic permit; Nathu La & North Sikkim require Restricted Area Permits.",
                        };
                    case "LA":
                        return {
                            required: false,
                            permitType: "PAP",
                            officialUrl: "https://indianfrro.gov.in/",
                            notes: "Border zones (Pangong, Nubra, Hanle) require environmental/inner-line clearance; foreign visitors require PAP.",
                        };
                    case "AN":
                        return {
                            required: false,
                            permitType: "RAP",
                            officialUrl: "https://indianfrro.gov.in/",
                            notes: "Main tourist islands are open with valid photo ID; protected tribal reserve islands require RAP.",
                        };
                    default:
                        if (placeType === "wildlife") {
                            return {
                                required: true,
                                permitType: "forest",
                                officialUrl: vm?.officialUrl ?? null,
                                notes: "State Forest Department entry gate pass or safari slot booking required.",
                            };
                        }
                        return {
                            required: false,
                            permitType: "none",
                            officialUrl: null,
                            notes: "No special government permit required for domestic Indian visitors; carry standard photo ID.",
                        };
                }
            };
            const permitInfo = getPermitInfo(resolved.state.code, row.type);
            const etiquetteByType = {
                temple_pilgrimage: "Modest clothing covering shoulders and knees; remove footwear outside the inner sanctum and follow shrine photography rules.",
                wildlife: "Follow forest guide rules strictly; no plastic, drones, or flash photography inside reserve zones.",
                heritage: "Respect conservation barriers, avoid leaning on carvings, and carry drinking water.",
                fort_palace: "Wear sturdy walking shoes for stone ramps and stairs; carry sun protection and drinking water.",
                museum: "Leave large bags at the cloakroom and confirm flash/tripod rules at the ticket desk.",
                beach: "Check tide and local lifeguard flags before entering the water.",
                waterfall: "Wear slip-resistant footwear on wet rocks and stay clear during heavy monsoon flow.",
                nature: "Pack out all litter and check local weather before uphill or forested trails.",
                hill_station: "Pack warm layers for evenings and allow buffer time for mountain road bends.",
            };
            const altMeters = vm?.altitudeMeters ?? null;
            const altitudeNote = altMeters !== null && altMeters >= 2500
                ? "High altitude (>2,500m): hydrate well and allow time to acclimatize."
                : null;
            docsToInsert.push({
                slug,
                name: {
                    en: row.nameEn,
                },
                type: row.type,
                tags: row.tags,
                stateId: resolved.state._id,
                districtId: resolved.district._id,
                stateCode: resolved.state.code,
                districtSlug: resolved.district.slug,
                location: { type: "Point", coordinates: row.coordinates },
                polygonValidated: true,
                verificationTier: tier,
                verificationStatus: tier === "tier1_hero"
                    ? "verified"
                    : vm?.verifiedAt || tier === "tier2_standard"
                        ? "auto_checked"
                        : "needs_verification",
                curationWave: resolved.state.curationWave,
                photos: row.photo ? [{ ...row.photo, fetchedAt: now }] : [],
                keyNotes: {
                    description: { value: row.description ?? null, provenance: primaryProv },
                    historySignificance: {
                        value: vm?.historySignificance ?? null,
                        provenance: primaryProv,
                    },
                    bestSeason: {
                        months: resolved.state.bestMonths,
                        label: bestSeasonLabel,
                        provenance: primaryProv,
                    },
                    bestTimeOfDay: {
                        value: ["nature", "heritage", "fort_palace", "beach", "waterfall"].includes(row.type)
                            ? "Early morning or late afternoon for softer light and smaller crowds"
                            : null,
                    },
                    openingHours: {
                        value: vm?.openingHours ?? null,
                        isUnverified: !vm?.hoursVerified,
                        provenance: primaryProv,
                    },
                    closedDays: {
                        value: vm?.closedDays ?? [],
                        isUnverified: !(vm?.closedDays?.length || vm?.hoursVerified),
                        provenance: primaryProv,
                    },
                    entryFees: {
                        indianAdultInr: vm?.entryFees?.indianAdultInr ?? null,
                        indianChildInr: vm?.entryFees?.indianChildInr ?? null,
                        foreignAdultInr: vm?.entryFees?.foreignAdultInr ?? null,
                        cameraFeeInr: null,
                        notes: vm?.entryFees?.notes ?? null,
                        isUnverified: vm?.entryFees ? vm.entryFees.isUnverified : true,
                        provenance: primaryProv,
                    },
                    recommendedDurationMinutes: { value: recommendedMins, provenance: primaryProv },
                    crowdLevelByMonth: {},
                    dressCodeAndEtiquette: {
                        value: etiquetteByType[row.type] ?? "Standard local sightseeing etiquette applies.",
                    },
                    darshanOrTicketBookingLinks: vm?.officialUrl
                        ? [
                            {
                                label: vm.isAsi ? "Official ASI Monument Info" : "Official Site / Portal",
                                url: vm.officialUrl,
                                official: true,
                            },
                        ]
                        : [],
                    safariSeasonsAndMonsoonClosures: {
                        openMonths: row.type === "wildlife" ? resolved.state.bestMonths : [],
                        closureNote: row.type === "wildlife"
                            ? "Most Indian national parks restrict core safari zones during peak monsoon (Jul–Sep); confirm current forest range dates locally."
                            : null,
                    },
                    permits: {
                        ...permitInfo,
                        provenance: primaryProv,
                    },
                    altitudeMeters: altMeters,
                    acclimatizationNotes: altitudeNote,
                    accessibility: {
                        wheelchairAccessible: vm?.wheelchairAccessible ?? null,
                        stepFree: vm?.wheelchairAccessible ?? null,
                        notes: vm?.wheelchairNotes ?? null,
                        provenance: primaryProv,
                    },
                    safetyAndAdvisories: [],
                    nearestHubs: {
                        railway: vm?.nearestRailway ?? { name: null, distanceKm: null, isUnverified: true },
                        busStand: { name: null, distanceKm: null, isUnverified: true },
                        airport: vm?.nearestAirport ?? { name: null, distanceKm: null, isUnverified: true },
                    },
                    howToReach: [],
                    nearbyPlaceIds: [],
                    nearbyFood: [],
                    facilities: [],
                    festivals: [],
                    localTips: [],
                },
                externalIds: {
                    wikidataId: row.wikidataId,
                    unescoId: row.unescoId,
                },
                sourceRecords,
                aiSummarizedFromSources: tier === "tier2_standard" && sourceRecords.length >= 2,
                lastVerified: tier === "tier1_hero" || vm?.verifiedAt ? now : null,
            });
        }
        if (docsToInsert.length > 0) {
            const inserted = await PlaceModel.insertMany(docsToInsert, { ordered: false });
            await indexPlacesInSearch(inserted);
            job.stats.inserted = inserted.length;
        }
        job.status = "completed";
        job.finishedAt = new Date();
        await job.save();
        summary[tier] = job.stats.inserted;
        logger.info({ tier, inserted: job.stats.inserted }, "Nationwide tier import complete");
    }
    return { skipped: false, summary };
}
