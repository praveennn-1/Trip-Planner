import { Router } from "express";
import { z } from "zod";
import { IndiaCoordinatesSchema, ObjectIdSchema, PlaceTypeSchema, VerificationStatusSchema, VerificationTierSchema, escapeRegex, } from "@bharatyatra/shared";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { PlaceModel } from "../models/Place.js";
import { ImportJobModel } from "../models/ImportJob.js";
import { DuplicateCandidateModel } from "../models/DuplicateCandidate.js";
import { SecurityEventModel } from "../models/SecurityEvent.js";
import { ErrorReportModel } from "../models/ErrorReport.js";
import { AuditLogModel } from "../models/AuditLog.js";
import { CuratedTripModel } from "../models/CuratedTrip.js";
import { GenerationLogModel } from "../models/GenerationLog.js";
import { ReviewModel } from "../models/Review.js";
import { StateUtModel } from "../models/StateUt.js";
import { SystemSettingsModel } from "../models/SystemSettings.js";
import { TripModel } from "../models/Trip.js";
import { UserModel } from "../models/User.js";
import { estimateTripCost } from "../services/costEngineService.js";
import { resolveIndiaPoint } from "../services/geoService.js";
import { ingestPlacesBatch, mergeDuplicatePlaces } from "../services/ingestionService.js";
import { enqueueImportJob } from "../services/queueService.js";
import { indexPlacesInSearch } from "../services/searchService.js";
import { AppError } from "../utils/errors.js";
export const dataPlatformRouter = Router();
dataPlatformRouter.use(requireAuth, requireRole("editor", "admin"));
const CreatePlaceSchema = z.object({
    nameEn: z.string().min(2).max(160),
    nameTa: z.string().optional(),
    nameHi: z.string().optional(),
    type: PlaceTypeSchema,
    tags: z.array(z.string()).default([]),
    coordinates: IndiaCoordinatesSchema,
    verificationTier: VerificationTierSchema.default("tier1_hero"),
    description: z.string().optional(),
    openingHours: z.string().nullable().optional(),
    indianAdultInr: z.number().min(0).nullable().optional(),
    sourceUrl: z.string().url().nullable().optional(),
});
dataPlatformRouter.post("/places", async (req, res, next) => {
    try {
        const input = CreatePlaceSchema.parse(req.body);
        const job = await ingestPlacesBatch("nationwide_seed", [
            {
                nameEn: input.nameEn,
                nameTa: input.nameTa,
                nameHi: input.nameHi,
                type: input.type,
                tags: input.tags,
                coordinates: input.coordinates,
                suggestedTier: input.verificationTier,
                description: input.description,
                openingHours: input.openingHours ?? null,
                entryFees: input.indianAdultInr !== undefined
                    ? { indianAdultInr: input.indianAdultInr }
                    : undefined,
                externalIds: {},
                sources: [
                    {
                        source: "editor",
                        sourceUrl: input.sourceUrl ?? null,
                        license: "Editorial",
                    },
                ],
            },
        ], { triggeredBy: req.authUser.userId });
        if (job.stats.rejectedPolygon > 0) {
            throw new AppError(400, "OUTSIDE_INDIA_POLYGON", "Coordinates failed India state/district polygon validation");
        }
        const place = await PlaceModel.findOne({ "name.en": input.nameEn }).sort({ createdAt: -1 });
        res.status(201).json({ place, importJobId: job._id });
    }
    catch (err) {
        next(err);
    }
});
dataPlatformRouter.patch("/places/:id", async (req, res, next) => {
    try {
        const body = z
            .object({
            verificationTier: VerificationTierSchema.optional(),
            verificationStatus: VerificationStatusSchema.optional(),
            description: z.string().optional(),
            openingHours: z.string().nullable().optional(),
            indianAdultInr: z.number().min(0).nullable().optional(),
            coordinates: IndiaCoordinatesSchema.optional(),
        })
            .parse(req.body);
        const place = await PlaceModel.findById(req.params.id);
        if (!place)
            throw new AppError(404, "PLACE_NOT_FOUND", "Place not found");
        if (body.coordinates) {
            const resolved = await resolveIndiaPoint(body.coordinates[0], body.coordinates[1]);
            if (!resolved.validIndiaPoint || !resolved.state || !resolved.district) {
                throw new AppError(400, "OUTSIDE_INDIA_POLYGON", "Invalid India coordinates");
            }
            place.location = { type: "Point", coordinates: body.coordinates };
            place.stateId = resolved.state._id;
            place.districtId = resolved.district._id;
            place.stateCode = resolved.state.code;
            place.districtSlug = resolved.district.slug;
            place.polygonValidated = true;
        }
        const now = new Date();
        if (body.verificationTier)
            place.verificationTier = body.verificationTier;
        if (body.verificationStatus)
            place.verificationStatus = body.verificationStatus;
        if (body.description !== undefined) {
            place.keyNotes.description = {
                value: body.description,
                provenance: {
                    source: "editor",
                    sourceUrl: null,
                    license: "Editorial",
                    fetchedAt: now,
                    lastVerified: now,
                },
            };
        }
        if (body.openingHours !== undefined) {
            place.keyNotes.openingHours = {
                value: body.openingHours,
                isUnverified: body.openingHours === null,
                provenance: {
                    source: "editor",
                    sourceUrl: null,
                    license: "Editorial",
                    fetchedAt: now,
                    lastVerified: now,
                },
            };
        }
        if (body.indianAdultInr !== undefined) {
            place.keyNotes.entryFees.indianAdultInr = body.indianAdultInr;
            place.keyNotes.entryFees.isUnverified = body.indianAdultInr === null;
            place.keyNotes.entryFees.provenance = {
                source: "editor",
                sourceUrl: null,
                license: "Editorial",
                fetchedAt: now,
                lastVerified: now,
            };
        }
        place.lastVerified = now;
        await place.save();
        await indexPlacesInSearch([place]);
        await AuditLogModel.create({
            actorId: req.authUser.userId,
            actorRole: req.authUser.role,
            action: "PLACE_UPDATED",
            targetType: "Place",
            targetId: place._id.toString(),
            diff: body,
        });
        res.json({ place });
    }
    catch (err) {
        next(err);
    }
});
dataPlatformRouter.get("/places", async (req, res, next) => {
    try {
        const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
        const stateCode = typeof req.query.stateCode === "string" ? req.query.stateCode.toUpperCase() : "";
        const filter = {};
        if (q)
            filter["name.en"] = { $regex: escapeRegex(q), $options: "i" };
        if (stateCode)
            filter.stateCode = stateCode;
        const items = await PlaceModel.find(filter)
            .select("slug name type stateCode districtSlug verificationTier verificationStatus curationWave location lastVerified")
            .sort({ updatedAt: -1 })
            .limit(80)
            .lean();
        res.json({ count: items.length, items });
    }
    catch (err) {
        next(err);
    }
});
dataPlatformRouter.delete("/places/:id", async (req, res, next) => {
    try {
        const id = ObjectIdSchema.parse(req.params.id);
        const place = await PlaceModel.findByIdAndUpdate(id, { $set: { verificationStatus: "archived" } }, { new: true });
        if (!place)
            throw new AppError(404, "PLACE_NOT_FOUND", "Place not found");
        res.json({ archived: true, placeId: place._id.toString() });
    }
    catch (err) {
        next(err);
    }
});
dataPlatformRouter.post("/curated-trips", async (req, res, next) => {
    try {
        const body = z
            .object({
            title: z.string().min(4).max(150),
            stateCode: z.string().min(2).max(4),
            durationBucket: z.enum([
                "half_day",
                "1_day",
                "weekend",
                "3_day",
                "5_day",
                "7_day",
                "10_day",
                "14_day",
                "30_day",
            ]),
            daysCount: z.number().min(0.5).max(30),
            theme: z.enum([
                "heritage",
                "pilgrimage",
                "road_trip",
                "train_journey",
                "wildlife",
                "honeymoon",
                "budget",
                "family",
                "senior",
                "solo",
                "nature",
            ]),
            summary: z.string().min(10).max(500),
            placeIds: z.array(z.string()).min(1).max(20),
        })
            .parse(req.body);
        const state = await StateUtModel.findOne({ code: body.stateCode.toUpperCase() }).lean();
        if (!state)
            throw new AppError(404, "STATE_NOT_FOUND", "State not found");
        const places = await PlaceModel.find({ _id: { $in: body.placeIds } }).lean();
        if (places.length === 0)
            throw new AppError(400, "NO_PLACES", "No matching places found");
        const slug = `${body.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now().toString(36)}`;
        const costEstimate = await estimateTripCost({
            cityTier: "tier2",
            season: "shoulder",
            travelStyle: "mid",
            days: body.daysCount,
            adults: 2,
            children: 0,
            seniors: 0,
            intercityMode: "train_3ac",
            intercityDistanceKm: 200,
            placeIds: places.map((p) => p._id.toString()),
            includeGuides: false,
            destinationLabel: state.name.en,
        });
        const trip = await CuratedTripModel.create({
            slug,
            title: body.title,
            stateCode: state.code,
            stateName: state.name.en,
            durationBucket: body.durationBucket,
            daysCount: body.daysCount,
            theme: body.theme,
            summary: body.summary,
            days: [
                {
                    dayNumber: 1,
                    theme: `${state.name.en} ${body.theme.replace(/_/g, " ")}`,
                    stops: places.map((p) => ({
                        placeId: p._id,
                        slug: p.slug,
                        name: p.name.en,
                        type: p.type,
                        coordinates: p.location.coordinates,
                        verificationTier: p.verificationTier,
                        transitFromPrev: null,
                    })),
                },
            ],
            costEstimate,
            isPublished: true,
        });
        res.status(201).json({ trip });
    }
    catch (err) {
        next(err);
    }
});
dataPlatformRouter.get("/reviews", async (req, res, next) => {
    try {
        const status = typeof req.query.status === "string" ? req.query.status : "pending";
        const items = await ReviewModel.find({ status })
            .populate("placeId", "name slug stateCode")
            .sort({ createdAt: -1 })
            .limit(100)
            .lean();
        res.json({ items });
    }
    catch (err) {
        next(err);
    }
});
dataPlatformRouter.patch("/reviews/:id", async (req, res, next) => {
    try {
        const body = z
            .object({
            status: z.enum(["approved", "rejected"]),
            moderationNote: z.string().max(400).optional(),
        })
            .parse(req.body);
        const review = await ReviewModel.findByIdAndUpdate(req.params.id, {
            $set: {
                status: body.status,
                moderationNote: body.moderationNote ?? null,
                moderatedBy: req.authUser.userId,
            },
        }, { new: true });
        if (!review)
            throw new AppError(404, "REVIEW_NOT_FOUND", "Review not found");
        res.json({ review });
    }
    catch (err) {
        next(err);
    }
});
dataPlatformRouter.get("/trips", async (_req, res, next) => {
    try {
        const items = await TripModel.find()
            .select("title stateCode status isFlagged flagReason isPublicShare createdAt")
            .sort({ isFlagged: -1, createdAt: -1 })
            .limit(60)
            .lean();
        res.json({ items });
    }
    catch (err) {
        next(err);
    }
});
dataPlatformRouter.patch("/trips/:id/moderate", async (req, res, next) => {
    try {
        const body = z
            .object({
            isFlagged: z.boolean().optional(),
            flagReason: z.string().nullable().optional(),
        })
            .parse(req.body);
        const trip = await TripModel.findByIdAndUpdate(req.params.id, { $set: body }, { new: true });
        if (!trip)
            throw new AppError(404, "TRIP_NOT_FOUND", "Trip not found");
        res.json({ trip });
    }
    catch (err) {
        next(err);
    }
});
dataPlatformRouter.get("/analytics", async (_req, res, next) => {
    try {
        const [usersTotal, tripsTotal, placesTotal, openReports, pendingReviews, tierAgg, waveAgg] = await Promise.all([
            UserModel.countDocuments(),
            TripModel.countDocuments(),
            PlaceModel.countDocuments({ verificationStatus: { $ne: "archived" } }),
            ErrorReportModel.countDocuments({ status: "open" }),
            ReviewModel.countDocuments({ status: "pending" }),
            PlaceModel.aggregate([
                { $group: { _id: "$verificationTier", count: { $sum: 1 } } },
            ]),
            PlaceModel.aggregate([
                { $group: { _id: "$curationWave", count: { $sum: 1 } } },
                { $sort: { _id: 1 } },
            ]),
        ]);
        res.json({
            usersTotal,
            tripsTotal,
            placesTotal,
            openReports,
            pendingReviews,
            byTier: tierAgg,
            byWave: waveAgg,
        });
    }
    catch (err) {
        next(err);
    }
});
dataPlatformRouter.get("/ai-costs", async (_req, res, next) => {
    try {
        const [summary, recentLogs] = await Promise.all([
            GenerationLogModel.aggregate([
                {
                    $group: {
                        _id: null,
                        generations: { $sum: 1 },
                        totalTokens: { $sum: "$tokensUsed" },
                        totalCostUsd: { $sum: "$estimatedCostUsd" },
                        avgLatencyMs: { $avg: "$latencyMs" },
                    },
                },
            ]),
            GenerationLogModel.find().sort({ createdAt: -1 }).limit(20).lean(),
        ]);
        res.json({
            summary: summary[0] ?? { generations: 0, totalTokens: 0, totalCostUsd: 0, avgLatencyMs: 0 },
            recentLogs,
        });
    }
    catch (err) {
        next(err);
    }
});
dataPlatformRouter.get("/settings", async (_req, res, next) => {
    try {
        let settings = await SystemSettingsModel.findById("global");
        if (!settings)
            settings = await SystemSettingsModel.create({ _id: "global" });
        res.json({ settings });
    }
    catch (err) {
        next(err);
    }
});
dataPlatformRouter.patch("/settings", requireRole("admin"), async (req, res, next) => {
    try {
        const body = z
            .object({
            aiProvider: z.enum(["gemini", "mock"]).optional(),
            userDailyGenCap: z.number().int().min(1).max(200).optional(),
            globalDailyCostUsd: z.number().min(1).max(10000).optional(),
            featureFlags: z
                .object({
                enableLiveWeather: z.boolean().optional(),
                enableOsmImports: z.boolean().optional(),
                enableCuratedTrips: z.boolean().optional(),
                enableAiPlanner: z.boolean().optional(),
                enableModeratedReviews: z.boolean().optional(),
                maintenanceMode: z.boolean().optional(),
            })
                .optional(),
        })
            .parse(req.body);
        const settings = (await SystemSettingsModel.findById("global")) ??
            (await SystemSettingsModel.create({ _id: "global" }));
        if (body.aiProvider)
            settings.aiProvider = body.aiProvider;
        if (body.userDailyGenCap)
            settings.userDailyGenCap = body.userDailyGenCap;
        if (body.globalDailyCostUsd)
            settings.globalDailyCostUsd = body.globalDailyCostUsd;
        if (body.featureFlags) {
            settings.featureFlags = { ...settings.featureFlags, ...body.featureFlags };
        }
        settings.updatedBy = req.authUser.userId;
        await settings.save();
        res.json({ settings });
    }
    catch (err) {
        next(err);
    }
});
dataPlatformRouter.get("/imports", async (_req, res, next) => {
    try {
        const jobs = await ImportJobModel.find().sort({ createdAt: -1 }).limit(50).lean();
        res.json({ items: jobs });
    }
    catch (err) {
        next(err);
    }
});
dataPlatformRouter.post("/imports/run", async (req, res, next) => {
    try {
        const body = z
            .object({
            stateIsoCode: z.string().regex(/^IN-[A-Z]{2}$/),
            stateCode: z.string().min(2).max(4),
            limit: z.number().int().min(1).max(100).default(20),
        })
            .parse(req.body);
        const queued = await enqueueImportJob({
            pipeline: "osm_overpass",
            stateIsoCode: body.stateIsoCode,
            stateCode: body.stateCode.toUpperCase(),
            limit: body.limit,
            triggeredBy: req.authUser.userId,
        });
        res.status(202).json(queued);
    }
    catch (err) {
        next(err);
    }
});
dataPlatformRouter.get("/duplicates", async (_req, res, next) => {
    try {
        const items = await DuplicateCandidateModel.find({ status: "pending" })
            .populate("primaryPlaceId", "name slug stateCode districtSlug verificationTier")
            .populate("duplicatePlaceId", "name slug stateCode districtSlug verificationTier")
            .sort({ similarityScore: -1 })
            .limit(100)
            .lean();
        res.json({ items });
    }
    catch (err) {
        next(err);
    }
});
dataPlatformRouter.post("/duplicates/:id/merge", async (req, res, next) => {
    try {
        const merged = await mergeDuplicatePlaces(req.params.id, req.authUser.userId, req.authUser.role);
        res.json({ merged });
    }
    catch (err) {
        next(err);
    }
});
dataPlatformRouter.get("/error-reports", async (req, res, next) => {
    try {
        const status = typeof req.query.status === "string" ? req.query.status : "open";
        const items = await ErrorReportModel.find({ status })
            .populate("placeId", "name slug stateCode districtSlug")
            .sort({ createdAt: -1 })
            .limit(100)
            .lean();
        res.json({ items });
    }
    catch (err) {
        next(err);
    }
});
dataPlatformRouter.patch("/error-reports/:id", async (req, res, next) => {
    try {
        const body = z
            .object({
            status: z.enum(["in_review", "resolved", "rejected"]),
            resolutionNote: z.string().min(2).max(500),
        })
            .parse(req.body);
        const report = await ErrorReportModel.findByIdAndUpdate(req.params.id, {
            $set: {
                status: body.status,
                resolutionNote: body.resolutionNote,
                resolvedBy: req.authUser.userId,
            },
        }, { new: true });
        if (!report)
            throw new AppError(404, "REPORT_NOT_FOUND", "Error report not found");
        res.json({ report });
    }
    catch (err) {
        next(err);
    }
});
dataPlatformRouter.get("/tier-promotions", async (req, res, next) => {
    try {
        const wave = req.query.wave ? Number(req.query.wave) : undefined;
        const filter = {
            verificationTier: { $in: ["tier3_long_tail", "tier2_standard"] },
            verificationStatus: { $ne: "archived" },
        };
        if (wave && wave >= 1 && wave <= 5)
            filter.curationWave = wave;
        const items = await PlaceModel.find(filter)
            .select("slug name type stateCode districtSlug verificationTier verificationStatus curationWave sourceRecords lastVerified")
            .sort({ curationWave: 1, verificationTier: 1 })
            .limit(100)
            .lean();
        res.json({ items });
    }
    catch (err) {
        next(err);
    }
});
dataPlatformRouter.post("/tier-promotions/:placeId/promote", async (req, res, next) => {
    try {
        const body = z
            .object({
            targetTier: VerificationTierSchema,
        })
            .parse(req.body);
        const place = await PlaceModel.findById(req.params.placeId);
        if (!place)
            throw new AppError(404, "PLACE_NOT_FOUND", "Place not found");
        place.verificationTier = body.targetTier;
        place.verificationStatus =
            body.targetTier === "tier1_hero" ? "verified" : "auto_checked";
        place.lastVerified = new Date();
        await place.save();
        await indexPlacesInSearch([place]);
        await AuditLogModel.create({
            actorId: req.authUser.userId,
            actorRole: req.authUser.role,
            action: "PLACE_TIER_PROMOTED",
            targetType: "Place",
            targetId: place._id.toString(),
            diff: { targetTier: body.targetTier },
        });
        res.json({ place });
    }
    catch (err) {
        next(err);
    }
});
dataPlatformRouter.get("/security-events", requireRole("admin"), async (req, res, next) => {
    try {
        const eventType = typeof req.query.eventType === "string" ? req.query.eventType : undefined;
        const filter = eventType ? { eventType } : {};
        const [events, summary] = await Promise.all([
            SecurityEventModel.find(filter).sort({ createdAt: -1 }).limit(100).lean(),
            SecurityEventModel.aggregate([
                { $group: { _id: "$eventType", count: { $sum: 1 } } },
                { $sort: { count: -1 } },
            ]),
        ]);
        res.json({ items: events, summary });
    }
    catch (err) {
        next(err);
    }
});
