import { haversineKm, jaroWinklerSimilarity, normalizePlaceName, } from "@bharatyatra/shared";
import { PlaceModel } from "../models/Place.js";
import { ImportJobModel } from "../models/ImportJob.js";
import { DuplicateCandidateModel } from "../models/DuplicateCandidate.js";
import { AuditLogModel } from "../models/AuditLog.js";
import { resolveIndiaPoint } from "./geoService.js";
import { getAIProvider } from "./ai/aiProvider.js";
import { indexPlacesInSearch } from "./searchService.js";
import { AppError } from "../utils/errors.js";
function slugify(input) {
    return input
        .toLowerCase()
        .replace(/&/g, "and")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
}
function tierRank(tier) {
    if (tier === "tier1_hero")
        return 1;
    if (tier === "tier2_standard")
        return 2;
    return 3;
}
function statusForTier(tier) {
    if (tier === "tier1_hero")
        return "verified";
    if (tier === "tier2_standard")
        return "auto_checked";
    return "needs_verification";
}
export async function ingestPlacesBatch(pipeline, records, options) {
    const job = await ImportJobModel.create({
        pipeline,
        stateCode: options?.stateCode ?? null,
        status: "running",
        startedAt: new Date(),
        triggeredBy: options?.triggeredBy ?? null,
        stats: {
            fetched: records.length,
            inserted: 0,
            updated: 0,
            deduplicated: 0,
            rejectedPolygon: 0,
            errors: 0,
        },
        logs: [`Started ${pipeline} ingestion with ${records.length} records`],
    });
    await PlaceModel.init();
    const ai = getAIProvider();
    const touchedPlaces = [];
    for (const raw of records) {
        try {
            const [lng, lat] = raw.coordinates;
            const resolved = await resolveIndiaPoint(lng, lat);
            if (!resolved.validIndiaPoint || !resolved.state || !resolved.district) {
                job.stats.rejectedPolygon += 1;
                job.quarantinedRecords.push({
                    name: raw.nameEn,
                    coordinates: [lng, lat],
                    reason: "Coordinates outside India or failed state/district polygon validation",
                });
                continue;
            }
            const now = new Date();
            const sourceRecords = raw.sources.map((s) => ({
                source: s.source,
                sourceUrl: s.sourceUrl,
                license: s.license,
                fetchedAt: now,
                lastVerified: raw.suggestedTier === "tier1_hero" ? now : null,
            }));
            // 1. Exact external ID match
            const extOr = [];
            if (raw.externalIds.osmId)
                extOr.push({ "externalIds.osmId": raw.externalIds.osmId });
            if (raw.externalIds.wikidataId) {
                extOr.push({ "externalIds.wikidataId": raw.externalIds.wikidataId });
            }
            if (raw.externalIds.unescoId) {
                extOr.push({ "externalIds.unescoId": raw.externalIds.unescoId });
            }
            if (raw.externalIds.asiId)
                extOr.push({ "externalIds.asiId": raw.externalIds.asiId });
            let existing = extOr.length > 0 ? await PlaceModel.findOne({ $or: extOr }) : null;
            // 2. Fuzzy name + geo-distance dedupe
            if (!existing) {
                const maxKm = raw.type === "wildlife" || raw.type === "beach" ? 2.0 : 0.5;
                const nearby = await PlaceModel.find({
                    stateCode: resolved.state.code,
                    location: {
                        $near: {
                            $geometry: { type: "Point", coordinates: [lng, lat] },
                            $maxDistance: maxKm * 1000,
                        },
                    },
                }).limit(10);
                const normNew = normalizePlaceName(raw.nameEn);
                for (const cand of nearby) {
                    const sim = jaroWinklerSimilarity(normNew, normalizePlaceName(cand.name.en));
                    if (sim >= 0.82) {
                        existing = cand;
                        const distMeters = Math.round(haversineKm(lat, lng, cand.location.coordinates[1], cand.location.coordinates[0]) * 1000);
                        await DuplicateCandidateModel.create({
                            primaryPlaceId: cand._id,
                            duplicatePlaceId: cand._id,
                            similarityScore: Number(sim.toFixed(3)),
                            distanceMeters: distMeters,
                            status: "merged",
                        });
                        break;
                    }
                }
            }
            // Tier 2 AI summarization strictly from 2+ sources
            let descriptionVal = raw.description ?? null;
            let aiSummarized = false;
            const excerpts = raw.sources
                .filter((s) => Boolean(s.excerpt))
                .map((s) => ({
                source: s.source,
                license: s.license,
                excerpt: s.excerpt,
            }));
            if (!descriptionVal && excerpts.length >= 2) {
                const sum = await ai.summarizeFromSources(raw.nameEn, excerpts);
                descriptionVal = sum.summary;
                aiSummarized = true;
            }
            if (existing) {
                const existingSources = new Set(existing.sourceRecords.map((s) => s.source));
                for (const sr of sourceRecords) {
                    if (!existingSources.has(sr.source)) {
                        existing.sourceRecords.push(sr);
                    }
                }
                if (tierRank(raw.suggestedTier) < tierRank(existing.verificationTier)) {
                    existing.verificationTier = raw.suggestedTier;
                    existing.verificationStatus = statusForTier(raw.suggestedTier);
                }
                if (!existing.keyNotes.description.value && descriptionVal) {
                    existing.keyNotes.description = {
                        value: descriptionVal,
                        provenance: sourceRecords[0],
                    };
                }
                if (raw.nameTa && !existing.name.ta)
                    existing.name.ta = raw.nameTa;
                if (raw.nameHi && !existing.name.hi)
                    existing.name.hi = raw.nameHi;
                existing.externalIds = { ...existing.externalIds, ...raw.externalIds };
                if (aiSummarized)
                    existing.aiSummarizedFromSources = true;
                await existing.save();
                touchedPlaces.push(existing);
                job.stats.deduplicated += 1;
                job.stats.updated += 1;
                continue;
            }
            const baseSlug = slugify(`${raw.nameEn}-${resolved.district.slug}-${resolved.state.code}`);
            const slugExists = await PlaceModel.exists({ slug: baseSlug });
            const slug = slugExists ? `${baseSlug}-${Date.now().toString(36)}` : baseSlug;
            const primaryProv = sourceRecords[0];
            const hasVerifiedFees = raw.entryFees?.indianAdultInr !== undefined && raw.entryFees?.indianAdultInr !== null;
            const hasVerifiedHours = Boolean(raw.openingHours);
            const created = await PlaceModel.create({
                slug,
                name: {
                    en: raw.nameEn,
                    ta: raw.nameTa,
                    hi: raw.nameHi,
                    local: raw.nameLocal,
                },
                type: raw.type,
                tags: raw.tags,
                stateId: resolved.state._id,
                districtId: resolved.district._id,
                stateCode: resolved.state.code,
                districtSlug: resolved.district.slug,
                location: { type: "Point", coordinates: [lng, lat] },
                polygonValidated: true,
                verificationTier: raw.suggestedTier,
                verificationStatus: statusForTier(raw.suggestedTier),
                curationWave: resolved.state.curationWave,
                photos: raw.photo
                    ? [
                        {
                            ...raw.photo,
                            fetchedAt: now,
                        },
                    ]
                    : [],
                keyNotes: {
                    description: { value: descriptionVal, provenance: primaryProv },
                    historySignificance: {
                        value: raw.historySignificance ?? null,
                        provenance: raw.historySignificance ? primaryProv : undefined,
                    },
                    bestSeason: {
                        months: raw.bestSeasonMonths ?? [],
                        label: raw.bestSeasonLabel ?? null,
                        provenance: primaryProv,
                    },
                    bestTimeOfDay: { value: null },
                    openingHours: {
                        value: raw.openingHours ?? null,
                        isUnverified: !hasVerifiedHours,
                        provenance: hasVerifiedHours ? primaryProv : undefined,
                    },
                    closedDays: {
                        value: raw.closedDays ?? [],
                        isUnverified: !(raw.closedDays && raw.closedDays.length > 0),
                    },
                    entryFees: {
                        indianAdultInr: raw.entryFees?.indianAdultInr ?? null,
                        indianChildInr: raw.entryFees?.indianChildInr ?? null,
                        foreignAdultInr: raw.entryFees?.foreignAdultInr ?? null,
                        cameraFeeInr: raw.entryFees?.cameraFeeInr ?? null,
                        notes: raw.entryFees?.notes ?? null,
                        isUnverified: !hasVerifiedFees,
                        provenance: hasVerifiedFees ? primaryProv : undefined,
                    },
                    recommendedDurationMinutes: {
                        value: raw.recommendedDurationMinutes ?? null,
                    },
                    crowdLevelByMonth: {},
                    dressCodeAndEtiquette: { value: raw.dressCodeAndEtiquette ?? null },
                    darshanOrTicketBookingLinks: raw.bookingLinks ?? [],
                    safariSeasonsAndMonsoonClosures: {
                        openMonths: raw.safariOpenMonths ?? [],
                        closureNote: raw.safariClosureNote ?? null,
                    },
                    permits: {
                        required: raw.permits?.required ?? false,
                        permitType: raw.permits?.permitType ?? "unverified",
                        notes: raw.permits?.notes ?? null,
                        officialUrl: raw.permits?.officialUrl ?? null,
                    },
                    altitudeMeters: raw.altitudeMeters ?? null,
                    acclimatizationNotes: raw.acclimatizationNotes ?? null,
                    accessibility: {
                        wheelchairAccessible: raw.wheelchairAccessible ?? null,
                        stepFree: null,
                        notes: null,
                    },
                    safetyAndAdvisories: [],
                    nearestHubs: {
                        railway: { name: null, distanceKm: null, isUnverified: true },
                        busStand: { name: null, distanceKm: null, isUnverified: true },
                        airport: { name: null, distanceKm: null, isUnverified: true },
                    },
                    howToReach: [],
                    nearbyPlaceIds: [],
                    nearbyFood: [],
                    facilities: [],
                    festivals: [],
                    localTips: [],
                },
                externalIds: raw.externalIds,
                sourceRecords,
                aiSummarizedFromSources: aiSummarized,
                lastVerified: raw.suggestedTier === "tier1_hero" ? now : null,
            });
            touchedPlaces.push(created);
            job.stats.inserted += 1;
        }
        catch (err) {
            job.stats.errors += 1;
            job.logs.push(`Error on ${raw.nameEn}: ${err.message}`);
        }
    }
    await indexPlacesInSearch(touchedPlaces);
    job.status = "completed";
    job.finishedAt = new Date();
    job.logs.push(`Completed: inserted=${job.stats.inserted}, updated=${job.stats.updated}, rejectedPolygon=${job.stats.rejectedPolygon}`);
    await job.save();
    return job;
}
export async function mergeDuplicatePlaces(candidateId, actorId, actorRole) {
    const candidate = await DuplicateCandidateModel.findById(candidateId);
    if (!candidate)
        throw new AppError(404, "DUPLICATE_NOT_FOUND", "Duplicate candidate not found");
    const primary = await PlaceModel.findById(candidate.primaryPlaceId);
    const dup = await PlaceModel.findById(candidate.duplicatePlaceId);
    if (!primary || !dup) {
        throw new AppError(404, "PLACE_NOT_FOUND", "Referenced place not found");
    }
    if (primary._id.toString() !== dup._id.toString()) {
        const existingSources = new Set(primary.sourceRecords.map((s) => s.source));
        for (const sr of dup.sourceRecords) {
            if (!existingSources.has(sr.source))
                primary.sourceRecords.push(sr);
        }
        primary.externalIds = { ...dup.externalIds, ...primary.externalIds };
        if (!primary.name.ta && dup.name.ta)
            primary.name.ta = dup.name.ta;
        if (!primary.name.hi && dup.name.hi)
            primary.name.hi = dup.name.hi;
        await primary.save();
        dup.verificationStatus = "archived";
        await dup.save();
    }
    candidate.status = "merged";
    candidate.resolvedBy = primary._id;
    await candidate.save();
    await AuditLogModel.create({
        actorId,
        actorRole,
        action: "DUPLICATE_MERGED",
        targetType: "Place",
        targetId: primary._id.toString(),
        diff: { archivedPlaceId: dup._id.toString() },
    });
    return primary;
}
