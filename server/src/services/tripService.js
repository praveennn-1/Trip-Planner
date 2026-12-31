import crypto from "node:crypto";
import { escapeRegex, haversineKm, } from "@bharatyatra/shared";
import { env } from "../config/env.js";
import { cache } from "../db/redis.js";
import { StateUtModel } from "../models/StateUt.js";
import { DistrictModel } from "../models/District.js";
import { PlaceModel } from "../models/Place.js";
import { CuratedTripModel } from "../models/CuratedTrip.js";
import { TripModel } from "../models/Trip.js";
import { GenerationLogModel } from "../models/GenerationLog.js";
import { getAIProvider } from "./ai/aiProvider.js";
import { computeRouteLeg } from "./routingService.js";
import { estimateTripCost } from "./costEngineService.js";
import { resolveIndianOrigin } from "./placeEnrichmentService.js";
import { AppError } from "../utils/errors.js";
async function buildHydratedDays(rawDays, placeMap) {
    const days = [];
    for (const d of rawDays) {
        const stops = [];
        let prevCoords = null;
        for (const pid of d.placeIds) {
            const place = placeMap.get(pid);
            if (!place)
                continue;
            const coords = place.location.coordinates;
            const transitFromPrev = prevCoords
                ? await computeRouteLeg(prevCoords, coords)
                : null;
            prevCoords = coords;
            stops.push({
                placeId: place._id.toString(),
                slug: place.slug,
                name: place.name.en,
                type: place.type,
                coordinates: coords,
                verificationTier: place.verificationTier,
                recommendedDurationMinutes: place.keyNotes.recommendedDurationMinutes.value ?? 90,
                transitFromPrev,
            });
        }
        if (stops.length > 0) {
            days.push({ dayNumber: d.dayNumber, theme: d.theme, stops });
        }
    }
    return days;
}
export async function seedCuratedTripsForAllStates() {
    const existing = await CuratedTripModel.countDocuments();
    if (existing >= 36)
        return existing;
    const states = await StateUtModel.find({ isActive: true }).lean();
    const themes = [
        "heritage",
        "pilgrimage",
        "wildlife",
        "road_trip",
        "train_journey",
        "family",
        "budget",
        "honeymoon",
        "senior",
        "solo",
        "nature",
    ];
    const buckets = [
        { bucket: "weekend", days: 2 },
        { bucket: "3_day", days: 3 },
        { bucket: "5_day", days: 5 },
        { bucket: "half_day", days: 0.5 },
        { bucket: "1_day", days: 1 },
        { bucket: "7_day", days: 7 },
        { bucket: "10_day", days: 10 },
        { bucket: "14_day", days: 14 },
        { bucket: "30_day", days: 30 },
    ];
    for (let i = 0; i < states.length; i++) {
        const st = states[i];
        const places = await PlaceModel.find({
            stateCode: st.code,
            verificationStatus: { $ne: "archived" },
        })
            .sort({ verificationTier: 1 })
            .limit(12)
            .lean();
        if (places.length === 0)
            continue;
        const bucketInfo = buckets[i % buckets.length];
        const theme = themes[i % themes.length];
        const slug = `${st.slug}-${bucketInfo.bucket.replace(/_/g, "-")}-${theme.replace(/_/g, "-")}`;
        const exists = await CuratedTripModel.exists({ slug });
        if (exists)
            continue;
        const daysCount = Math.max(1, Math.min(Math.ceil(bucketInfo.days), Math.ceil(places.length / 2)));
        const days = [];
        let idx = 0;
        for (let d = 1; d <= daysCount; d++) {
            const slice = places.slice(idx, idx + 2);
            idx += 2;
            if (slice.length === 0)
                break;
            const stops = [];
            for (let sIdx = 0; sIdx < slice.length; sIdx++) {
                const p = slice[sIdx];
                const prev = sIdx > 0 ? slice[sIdx - 1] : null;
                const transitFromPrev = prev
                    ? await computeRouteLeg(prev.location.coordinates, p.location.coordinates)
                    : null;
                stops.push({
                    placeId: p._id,
                    slug: p.slug,
                    name: p.name.en,
                    type: p.type,
                    coordinates: p.location.coordinates,
                    verificationTier: p.verificationTier,
                    transitFromPrev,
                });
            }
            days.push({
                dayNumber: d,
                theme: `${st.name.en} ${theme.replace(/_/g, " ")} — Day ${d}`,
                stops,
            });
        }
        const costEstimate = await estimateTripCost({
            cityTier: st.code === "DL" || st.code === "MH" || st.code === "TN" || st.code === "KA" ? "metro" : "tier2",
            season: "shoulder",
            travelStyle: theme === "budget" ? "budget" : "mid",
            days: bucketInfo.days,
            adults: 2,
            children: 0,
            seniors: 0,
            intercityMode: theme === "road_trip" ? "cab" : "train_3ac",
            intercityDistanceKm: 250,
            placeIds: places.slice(0, 4).map((p) => p._id.toString()),
            includeGuides: false,
            destinationLabel: st.name.en,
        });
        await CuratedTripModel.create({
            slug,
            title: `${st.name.en} ${bucketInfo.bucket.replace(/_/g, " ")} ${theme.replace(/_/g, " ")} circuit`,
            stateCode: st.code,
            stateName: st.name.en,
            durationBucket: bucketInfo.bucket,
            daysCount: bucketInfo.days,
            theme,
            summary: `DB-grounded ${bucketInfo.bucket.replace(/_/g, " ")} itinerary across ${st.name.en} featuring verified places and transparent INR estimates.`,
            days,
            costEstimate,
            isPublished: true,
        });
    }
    return CuratedTripModel.countDocuments();
}
export async function generateGroundedTrip(input, userId, draftTokenHash) {
    const started = Date.now();
    const today = new Date().toISOString().slice(0, 10);
    if (userId) {
        const userCapKey = `cap:ai:user:${userId}:${today}`;
        const count = Number((await cache.get(userCapKey)) ?? "0");
        if (count >= env.USER_DAILY_GEN_CAP) {
            throw new AppError(429, "DAILY_CAP_REACHED", "Daily AI trip generation limit reached");
        }
        await cache.set(userCapKey, String(count + 1), 86400);
    }
    const state = await StateUtModel.findOne({ code: input.stateCode.toUpperCase() }).lean();
    if (!state)
        throw new AppError(404, "STATE_NOT_FOUND", "Indian state/UT not found");
    const placeFilter = {
        stateCode: state.code,
        verificationStatus: { $ne: "archived" },
    };
    if (input.districtSlug)
        placeFilter.districtSlug = input.districtSlug.toLowerCase();
    if (input.wheelchairAccessible) {
        placeFilter["keyNotes.accessibility.wheelchairAccessible"] = true;
    }
    let candidatesDocs = await PlaceModel.find(placeFilter)
        .sort({ verificationTier: 1 })
        .limit(40)
        .lean();
    if (candidatesDocs.length === 0 && input.districtSlug) {
        candidatesDocs = await PlaceModel.find({
            stateCode: state.code,
            verificationStatus: { $ne: "archived" },
        })
            .sort({ verificationTier: 1 })
            .limit(30)
            .lean();
    }
    if (candidatesDocs.length === 0) {
        throw new AppError(404, "NO_PLACES_FOUND", `No verified places found in ${state.name.en}`);
    }
    const placeMap = new Map(candidatesDocs.map((p) => [p._id.toString(), p]));
    const candidates = candidatesDocs.map((p) => ({
        placeId: p._id.toString(),
        name: p.name.en,
        type: p.type,
        districtSlug: p.districtSlug,
        lat: p.location.coordinates[1],
        lng: p.location.coordinates[0],
        recommendedDurationMinutes: p.keyNotes.recommendedDurationMinutes.value ?? 90,
        verificationTier: p.verificationTier,
    }));
    const ai = getAIProvider();
    const aiResult = await ai.selectAndOrderItinerary({
        stateName: state.name.en,
        days: input.days,
        theme: input.theme,
        candidates,
    });
    // Strict grounding filter: drop any ID not in DB candidate set
    const validIds = new Set(candidates.map((c) => c.placeId));
    const groundedRawDays = aiResult.days.map((d) => ({
        dayNumber: d.dayNumber,
        theme: d.theme,
        placeIds: d.placeIds.filter((id) => validIds.has(id)),
    }));
    const days = await buildHydratedDays(groundedRawDays, placeMap);
    const selectedPlaceIds = days.flatMap((d) => d.stops.map((s) => s.placeId));
    // Resolve origin coordinates from Indian district/state if not provided
    let originCoords = input.originCoordinates;
    if (!originCoords) {
        const originDist = await DistrictModel.findOne({
            "name.en": { $regex: `^${escapeRegex(input.originCity.trim())}$`, $options: "i" },
        })
            .select("centroid")
            .lean();
        originCoords = originDist?.centroid.coordinates ?? [77.5946, 12.9716];
    }
    const intercityDistanceKm = Math.round(haversineKm(originCoords[1], originCoords[0], state.centroid.coordinates[1], state.centroid.coordinates[0]) * 1.2);
    const districtDoc = input.districtSlug
        ? await DistrictModel.findOne({
            stateCode: state.code,
            slug: input.districtSlug.toLowerCase(),
        })
            .select("cityTier")
            .lean()
        : null;
    const cityTier = districtDoc?.cityTier ??
        (["DL", "MH", "TN", "KA", "WB", "TS"].includes(state.code) ? "metro" : "tier2");
    const costEstimate = await estimateTripCost({
        cityTier,
        season: input.season,
        travelStyle: input.travelStyle,
        days: input.days,
        adults: input.adults,
        children: input.children,
        seniors: input.seniors,
        intercityMode: input.intercityMode,
        intercityDistanceKm,
        placeIds: selectedPlaceIds,
        includeGuides: input.travelStyle === "premium",
        originCity: input.originCity,
        destinationLabel: state.name.en,
    });
    const trip = await TripModel.create({
        ownerId: userId,
        draftTokenHash,
        title: `${state.name.en} ${input.days}-Day ${input.theme.replace(/_/g, " ")} Trip`,
        stateCode: state.code,
        status: userId ? "saved" : "draft",
        input: { ...input, cityTier, intercityDistanceKm },
        days,
        costEstimate,
        generationMeta: {
            provider: ai.name,
            tokensUsed: aiResult.tokensUsed,
            groundedCandidateCount: candidates.length,
            generatedAt: new Date(),
        },
    });
    await GenerationLogModel.create({
        userId,
        tripId: trip._id,
        stateCode: state.code,
        provider: ai.name,
        aiModel: ai.name === "gemini" ? env.GEMINI_MODEL : "mock-grounded",
        tokensUsed: aiResult.tokensUsed,
        estimatedCostUsd: Number(((aiResult.tokensUsed / 1_000_000) * 0.15).toFixed(6)),
        latencyMs: Date.now() - started,
        status: "success",
    });
    return trip;
}
export async function reorderTripStops(tripId, daysInput) {
    const trip = await TripModel.findById(tripId);
    if (!trip)
        throw new AppError(404, "TRIP_NOT_FOUND", "Trip not found");
    const allIds = daysInput.flatMap((d) => d.placeIds);
    const docs = await PlaceModel.find({ _id: { $in: allIds } }).lean();
    const placeMap = new Map(docs.map((p) => [p._id.toString(), p]));
    const hydratedDays = await buildHydratedDays(daysInput, placeMap);
    const inp = trip.input;
    const costEstimate = await estimateTripCost({
        cityTier: inp.cityTier ?? "tier2",
        season: inp.season ?? "shoulder",
        travelStyle: inp.travelStyle ?? "mid",
        days: inp.days ?? hydratedDays.length,
        adults: inp.adults ?? 2,
        children: inp.children ?? 0,
        seniors: inp.seniors ?? 0,
        intercityMode: inp.intercityMode ?? "train_3ac",
        intercityDistanceKm: inp.intercityDistanceKm ?? 200,
        placeIds: hydratedDays.flatMap((d) => d.stops.map((s) => s.placeId)),
    });
    trip.days = hydratedDays;
    trip.costEstimate = costEstimate;
    trip.markModified("days");
    trip.markModified("costEstimate");
    await trip.save();
    return trip;
}
export async function proposeAiChatEdit(tripId, instruction) {
    const trip = await TripModel.findById(tripId);
    if (!trip)
        throw new AppError(404, "TRIP_NOT_FOUND", "Trip not found");
    const candidatesDocs = await PlaceModel.find({
        stateCode: trip.stateCode,
        verificationStatus: { $ne: "archived" },
    })
        .sort({ verificationTier: 1 })
        .limit(30)
        .lean();
    const placeMap = new Map(candidatesDocs.map((p) => [p._id.toString(), p]));
    const candidates = candidatesDocs.map((p) => ({
        placeId: p._id.toString(),
        name: p.name.en,
        type: p.type,
        districtSlug: p.districtSlug,
        lat: p.location.coordinates[1],
        lng: p.location.coordinates[0],
        recommendedDurationMinutes: p.keyNotes.recommendedDurationMinutes.value ?? 90,
        verificationTier: p.verificationTier,
    }));
    const currentDays = trip.days.map((d) => ({
        dayNumber: d.dayNumber,
        theme: d.theme,
        placeIds: d.stops.map((s) => s.placeId),
    }));
    const ai = getAIProvider();
    const refined = await ai.refineItinerary({
        instruction,
        currentDays,
        candidates,
    });
    const proposedDays = await buildHydratedDays(refined.proposedDays, placeMap);
    const inp = trip.input;
    const nextStyle = instruction.toLowerCase().includes("cheaper") && inp.travelStyle !== "budget"
        ? "budget"
        : inp.travelStyle ?? "mid";
    const proposedCostEstimate = await estimateTripCost({
        cityTier: inp.cityTier ?? "tier2",
        season: inp.season ?? "shoulder",
        travelStyle: nextStyle,
        days: inp.days ?? proposedDays.length,
        adults: inp.adults ?? 2,
        children: inp.children ?? 0,
        seniors: inp.seniors ?? 0,
        intercityMode: inp.intercityMode ?? "train_3ac",
        intercityDistanceKm: inp.intercityDistanceKm ?? 200,
        placeIds: proposedDays.flatMap((d) => d.stops.map((s) => s.placeId)),
    });
    const oldIds = new Set(trip.days.flatMap((d) => d.stops.map((s) => s.placeId)));
    const newIds = new Set(proposedDays.flatMap((d) => d.stops.map((s) => s.placeId)));
    const addedPlaceNames = proposedDays
        .flatMap((d) => d.stops)
        .filter((s) => !oldIds.has(s.placeId))
        .map((s) => s.name);
    const removedPlaceNames = trip.days
        .flatMap((d) => d.stops)
        .filter((s) => !newIds.has(s.placeId))
        .map((s) => s.name);
    const proposal = {
        proposalId: crypto.randomUUID(),
        instruction,
        summary: refined.summary,
        addedPlaceNames,
        removedPlaceNames,
        costDeltaLowInr: proposedCostEstimate.totalGroup.low - trip.costEstimate.totalGroup.low,
        costDeltaHighInr: proposedCostEstimate.totalGroup.high - trip.costEstimate.totalGroup.high,
        proposedDays,
        proposedCostEstimate,
        createdAt: new Date(),
    };
    trip.pendingProposals.push(proposal);
    trip.markModified("pendingProposals");
    await trip.save();
    return proposal;
}
export async function confirmAiChatProposal(tripId, proposalId) {
    const trip = await TripModel.findById(tripId);
    if (!trip)
        throw new AppError(404, "TRIP_NOT_FOUND", "Trip not found");
    const proposal = trip.pendingProposals.find((p) => p.proposalId === proposalId);
    if (!proposal)
        throw new AppError(404, "PROPOSAL_NOT_FOUND", "Proposal not found");
    trip.days = proposal.proposedDays;
    trip.costEstimate = proposal.proposedCostEstimate;
    trip.pendingProposals = trip.pendingProposals.filter((p) => p.proposalId !== proposalId);
    trip.markModified("days");
    trip.markModified("costEstimate");
    trip.markModified("pendingProposals");
    await trip.save();
    return trip;
}
export async function getTripsFromMyCity(originCity, maxDistanceKm = 400, originLat, originLng) {
    const resolved = await resolveIndianOrigin(originCity, originLat, originLng);
    const originCoords = resolved.coords;
    const resolvedCity = resolved.name;
    const [nearbyDistricts, nearbyPlacesRaw] = await Promise.all([
        DistrictModel.find({
            status: "active",
            centroid: {
                $near: {
                    $geometry: { type: "Point", coordinates: originCoords },
                    $maxDistance: maxDistanceKm * 1000,
                },
            },
        })
            .select("stateCode slug name cityTier centroid")
            .limit(40)
            .lean(),
        PlaceModel.find({
            location: {
                $near: {
                    $geometry: { type: "Point", coordinates: originCoords },
                    $maxDistance: maxDistanceKm * 1000,
                },
            },
        })
            .select("slug name type stateCode districtSlug location photos keyNotes.entryFees keyNotes.openingHours keyNotes.bestSeason verificationTier")
            .limit(36)
            .lean(),
    ]);
    const stateCodes = Array.from(new Set(nearbyDistricts.map((d) => d.stateCode)));
    const curatedTrips = await CuratedTripModel.find({
        stateCode: { $in: stateCodes },
        isPublished: true,
    })
        .limit(24)
        .lean();
    return {
        originCity: resolvedCity,
        originMatched: resolved.matched,
        originSource: resolved.source,
        originCoordinates: originCoords,
        maxDistanceKm,
        nearbyDestinations: nearbyDistricts.map((d) => ({
            ...d,
            distanceKm: Math.round(haversineKm(originCoords[1], originCoords[0], d.centroid.coordinates[1], d.centroid.coordinates[0]) * 1.28),
        })),
        nearbyPlaces: nearbyPlacesRaw.map((p) => ({
            ...p,
            distanceKm: Math.round(haversineKm(originCoords[1], originCoords[0], p.location.coordinates[1], p.location.coordinates[0]) * 1.28),
        })),
        curatedTrips,
    };
}
