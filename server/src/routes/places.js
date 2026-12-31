import { Router } from "express";
import { z } from "zod";
import { ObjectIdSchema } from "@bharatyatra/shared";
import { PlaceModel } from "../models/Place.js";
import { ErrorReportModel } from "../models/ErrorReport.js";
import { ReviewModel } from "../models/Review.js";
import { optionalAuth, requireAuth } from "../middleware/auth.js";
import { searchPlaces } from "../services/searchService.js";
import { getOpenMeteoForecast } from "../services/weatherService.js";
import { computePlaceTravelEstimate, enrichPlaceData, INDIAN_ORIGINS, resolveIndianOrigin } from "../services/placeEnrichmentService.js";
import { PlaceTypeSchema, escapeRegex, normalizeStateCode } from "@bharatyatra/shared";
import { AppError } from "../utils/errors.js";
export const placesRouter = Router();
const PlacesSearchQuerySchema = z.object({
    q: z.string().max(120).optional(),
    stateCode: z.string().min(2).max(4).optional(),
    districtSlug: z.string().max(100).optional(),
    type: z.string().max(40).optional(),
    tier: z.string().max(30).optional(),
    wave: z.coerce.number().int().min(1).max(5).optional(),
    seasonMonth: z.coerce.number().int().min(1).max(12).optional(),
    wheelchairAccessible: z.enum(["true", "false"]).optional(),
    limit: z.coerce.number().int().min(1).max(300).default(24),
    page: z.coerce.number().int().min(1).max(200).default(1),
});
placesRouter.get("/", async (req, res, next) => {
    try {
        const query = PlacesSearchQuerySchema.parse(req.query);
        const result = await searchPlaces({
            q: query.q,
            stateCode: query.stateCode,
            districtSlug: query.districtSlug,
            type: query.type,
            tier: query.tier,
            wave: query.wave,
            seasonMonth: query.seasonMonth,
            wheelchairAccessible: query.wheelchairAccessible === "true",
            limit: query.limit,
            page: query.page,
        });
        res.json(result);
    }
    catch (err) {
        next(err);
    }
});
placesRouter.get("/viewport", async (req, res, next) => {
    try {
        const bboxStr = typeof req.query.bbox === "string" ? req.query.bbox : "";
        const parts = bboxStr.split(",").map(Number);
        if (parts.length !== 4 ||
            parts.some((n) => !Number.isFinite(n)) ||
            parts[0] >= parts[2] ||
            parts[1] >= parts[3]) {
            throw new AppError(400, "INVALID_BBOX", "bbox must be minLng,minLat,maxLng,maxLat");
        }
        const [minLng, minLat, maxLng, maxLat] = parts;
        const filter = {
            verificationStatus: { $ne: "archived" },
            location: {
                $geoWithin: {
                    $box: [
                        [minLng, minLat],
                        [maxLng, maxLat],
                    ],
                },
            },
        };
        if (typeof req.query.type === "string" && req.query.type) {
            filter.type = req.query.type;
        }
        if (typeof req.query.tier === "string" && req.query.tier) {
            filter.verificationTier = req.query.tier;
        }
        const items = await PlaceModel.find(filter)
            .select("slug name type stateCode districtSlug location verificationTier verificationStatus")
            .limit(300)
            .lean();
        res.json({ count: items.length, items });
    }
    catch (err) {
        next(err);
    }
});
placesRouter.get("/suggest", async (req, res, next) => {
    try {
        const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
        const limit = Math.min(20, Math.max(1, Number(req.query.limit) || 10));
        if (!q) {
            return res.json({ query: "", total: 0, items: [] });
        }
        const safe = escapeRegex(q);
        const rxExact = new RegExp(`^${safe}$`, "i");
        const rxStarts = new RegExp(`^${safe}`, "i");
        const rxContains = new RegExp(safe, "i");

        const suggestFilter = {
            verificationStatus: { $ne: "archived" },
            $or: [
                { "name.en": rxContains },
                { "name.ta": rxContains },
                { "name.hi": rxContains },
                { "name.local": rxContains },
                { searchText: rxContains },
                { districtSlug: rxContains },
                { stateCode: rxExact },
                { tags: rxContains },
            ],
        };
        const [totalCount, candidates] = await Promise.all([
            PlaceModel.countDocuments(suggestFilter),
            PlaceModel.find(suggestFilter)
                .select("slug name type stateCode districtSlug location verificationStatus tags")
                .limit(80)
                .lean(),
        ]);

        const scored = candidates.map((p) => {
            const en = p.name?.en || "";
            const ta = p.name?.ta || "";
            const hi = p.name?.hi || "";
            const local = p.name?.local || "";
            let rank = 3;
            if (rxExact.test(en) || rxExact.test(ta) || rxExact.test(hi) || rxExact.test(local)) rank = 0;
            else if (rxStarts.test(en) || rxStarts.test(ta) || rxStarts.test(hi) || rxStarts.test(local)) rank = 1;
            else if (rxContains.test(en) || rxContains.test(ta) || rxContains.test(hi) || rxContains.test(local)) rank = 2;
            return {
                rank,
                slug: p.slug,
                name: p.name?.en || p.slug,
                localName: p.name?.ta || p.name?.hi || (p.name?.local !== p.name?.en ? p.name?.local : null) || null,
                type: p.type,
                stateCode: p.stateCode,
                districtSlug: p.districtSlug,
                coordinates: p.location?.coordinates ?? null,
                status: p.verificationStatus === "verified" ? "Verified" : "Community listed",
            };
        });

        scored.sort((a, b) => a.rank - b.rank || a.name.localeCompare(b.name));
        res.json({
            query: q,
            total: totalCount,
            items: scored.slice(0, limit).map(({ rank: _rank, ...rest }) => rest),
        });
    }
    catch (err) {
        next(err);
    }
});
placesRouter.get("/compare", async (req, res, next) => {
    try {
        const slugs = typeof req.query.slugs === "string"
            ? req.query.slugs
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean)
                .slice(0, 4)
            : [];
        const items = await PlaceModel.find({ slug: { $in: slugs } }).lean();
        res.json({ items });
    }
    catch (err) {
        next(err);
    }
});
placesRouter.get("/origins", (_req, res) => {
    res.json({ items: INDIAN_ORIGINS });
});
placesRouter.get("/:slug/travel-estimate", async (req, res, next) => {
    try {
        const place = await PlaceModel.findOne({ slug: req.params.slug.toLowerCase() }).lean();
        if (!place)
            throw new AppError(404, "PLACE_NOT_FOUND", "Place not found");
        const originCity = typeof req.query.originCity === "string" ? req.query.originCity : "New Delhi";
        const originLat = req.query.lat ? Number(req.query.lat) : undefined;
        const originLng = req.query.lng ? Number(req.query.lng) : undefined;
        const travelers = Math.min(20, Math.max(1, Number(req.query.travelers) || 2));
        const days = Math.min(30, Math.max(1, Number(req.query.days) || 2));
        const tier = ["budget", "mid", "luxury"].includes(String(req.query.tier))
            ? String(req.query.tier)
            : "mid";
        const resolvedOriginData = await resolveIndianOrigin(originCity, originLat, originLng);
        const estimate = computePlaceTravelEstimate({
            place,
            originCity,
            originLat,
            originLng,
            resolvedOriginData,
            travelers,
            days,
            tier,
        });
        res.json(estimate);
    }
    catch (err) {
        next(err);
    }
});
placesRouter.get("/:slug", async (req, res, next) => {
    try {
        const rawPlace = await PlaceModel.findOne({ slug: req.params.slug.toLowerCase() }).lean();
        if (!rawPlace)
            throw new AppError(404, "PLACE_NOT_FOUND", "Place not found");
        const place = enrichPlaceData(rawPlace);
        const primaryUrl = place.photos?.[0]?.url ?? "";
        const stateCandidates = await PlaceModel.find({
            slug: { $ne: place.slug },
            stateCode: place.stateCode,
            "photos.0.url": { $exists: true, $ne: "" },
        })
            .select("slug name districtSlug stateCode type photos keyNotes.description.value verificationTier")
            .sort({ verificationTier: 1, "name.en": 1 })
            .limit(36)
            .lean();
        stateCandidates.sort((a, b) => {
            const score = (item) => (item.districtSlug === place.districtSlug ? 4 : 0) +
                (item.type === place.type ? 2 : 0) +
                (item.verificationTier === "tier1_hero" ? 1 : 0);
            return score(b) - score(a);
        });
        const fallbackCandidates = stateCandidates.length < 6
            ? await PlaceModel.find({
                slug: { $ne: place.slug },
                stateCode: { $ne: place.stateCode },
                verificationTier: "tier1_hero",
                "photos.0.url": { $exists: true, $ne: "" },
            })
                .select("slug name districtSlug stateCode type photos keyNotes.description.value verificationTier")
                .sort({ "name.en": 1 })
                .limit(18)
                .lean()
            : [];
        const seenUrls = new Set(primaryUrl ? [primaryUrl] : []);
        const relatedVisuals = [];
        for (const candidate of [...stateCandidates, ...fallbackCandidates]) {
            const photo = candidate.photos?.[0];
            if (!photo?.url || seenUrls.has(photo.url))
                continue;
            seenUrls.add(photo.url);
            relatedVisuals.push({
                slug: candidate.slug,
                name: candidate.name,
                districtSlug: candidate.districtSlug,
                stateCode: candidate.stateCode,
                type: candidate.type,
                description: candidate.keyNotes?.description?.value ?? null,
                photo,
            });
            if (relatedVisuals.length >= 3)
                break;
        }
        res.json({ place, relatedVisuals });
    }
    catch (err) {
        next(err);
    }
});
placesRouter.get("/:slug/weather", async (req, res, next) => {
    try {
        const place = await PlaceModel.findOne({ slug: req.params.slug.toLowerCase() })
            .select("location name")
            .lean();
        if (!place)
            throw new AppError(404, "PLACE_NOT_FOUND", "Place not found");
        const [lng, lat] = place.location.coordinates;
        const weather = await getOpenMeteoForecast(lat, lng);
        res.json(weather);
    }
    catch (err) {
        next(err);
    }
});
const ReportErrorSchema = z.object({
    field: z.string().min(2).max(80),
    currentValue: z.string().max(500).nullable().optional(),
    suggestedValue: z.string().min(1).max(1000),
    note: z.string().max(1000).optional().default(""),
    sourceUrl: z.string().url().nullable().optional(),
    reporterEmail: z.string().email().nullable().optional(),
});
placesRouter.post("/:id/report-error", optionalAuth, async (req, res, next) => {
    try {
        const placeId = ObjectIdSchema.parse(req.params.id);
        const place = await PlaceModel.findById(placeId).select("_id");
        if (!place)
            throw new AppError(404, "PLACE_NOT_FOUND", "Place not found");
        const input = ReportErrorSchema.parse(req.body);
        const report = await ErrorReportModel.create({
            placeId: place._id,
            userId: req.authUser?.userId ?? null,
            reporterEmail: input.reporterEmail ?? req.authUser?.email ?? null,
            field: input.field,
            currentValue: input.currentValue ?? null,
            suggestedValue: input.suggestedValue,
            note: input.note,
            sourceUrl: input.sourceUrl ?? null,
            status: "open",
        });
        res.status(201).json({ report });
    }
    catch (err) {
        next(err);
    }
});
placesRouter.get("/:id/reviews", async (req, res, next) => {
    try {
        const placeId = ObjectIdSchema.parse(req.params.id);
        const items = await ReviewModel.find({
            placeId,
            status: "approved",
        })
            .sort({ createdAt: -1 })
            .limit(50)
            .lean();
        res.json({ count: items.length, items });
    }
    catch (err) {
        next(err);
    }
});
const SubmissionSchema = z.object({
    nameEn: z.string().trim().min(2).max(160),
    nameLocal: z.string().trim().max(160).optional(),
    type: PlaceTypeSchema,
    stateCode: z.string().trim().min(2).max(6),
    districtSlug: z.string().trim().min(2).max(100),
    village: z.string().trim().max(120).optional(),
    deity: z.string().trim().max(80).optional(),
    lat: z.number().min(6.5).max(37.5).optional(),
    lng: z.number().min(68.0).max(97.5).optional(),
    photoUrl: z
        .string()
        .url()
        .refine((u) => u.startsWith("https://"), "Photo URL must use https://")
        .optional(),
    description: z.string().trim().max(1000).optional(),
});
placesRouter.post("/submissions", optionalAuth, async (req, res, next) => {
    try {
        const input = SubmissionSchema.parse(req.body);
        const stateCode = normalizeStateCode(input.stateCode) || input.stateCode.toUpperCase();
        const safeName = escapeRegex(input.nameEn);
        const dup = await PlaceModel.findOne({
            stateCode,
            "name.en": { $regex: `^${safeName}$`, $options: "i" },
        })
            .select("slug name stateCode districtSlug")
            .lean();
        const fallbackPlace = dup || (await PlaceModel.findOne({ stateCode }).select("_id").lean());
        const report = await ErrorReportModel.create({
            placeId: fallbackPlace?._id ?? null,
            userId: req.authUser?.userId ?? null,
            reporterEmail: req.authUser?.email ?? null,
            field: "new_place_submission",
            currentValue: dup ? `Possible duplicate: ${dup.slug}` : null,
            suggestedValue: JSON.stringify({
                nameEn: input.nameEn,
                nameLocal: input.nameLocal ?? null,
                type: input.type,
                stateCode,
                districtSlug: input.districtSlug,
                village: input.village ?? null,
                deity: input.deity ?? null,
                coordinates: input.lat != null && input.lng != null ? [input.lng, input.lat] : null,
                photoUrl: input.photoUrl ?? null,
                description: input.description ?? null,
            }),
            note: dup
                ? "Duplicate warning triggered on community place submission"
                : "New community place submission awaiting admin review",
            status: "open",
        });
        res.status(201).json({
            submissionId: report._id.toString(),
            status: "pending_admin_review",
            duplicateWarning: Boolean(dup),
            duplicateMatch: dup
                ? { slug: dup.slug, name: dup.name?.en, stateCode: dup.stateCode }
                : null,
        });
    }
    catch (err) {
        next(err);
    }
});
placesRouter.post("/:id/reviews", requireAuth, async (req, res, next) => {
    try {
        const placeId = ObjectIdSchema.parse(req.params.id);
        const place = await PlaceModel.findById(placeId).select("_id");
        if (!place)
            throw new AppError(404, "PLACE_NOT_FOUND", "Place not found");
        const body = z
            .object({
            rating: z.number().int().min(1).max(5),
            comment: z.string().trim().min(5).max(1500),
            photoUrl: z
                .string()
                .url()
                .refine((u) => u.startsWith("https://"), "Photo URL must use https://")
                .nullable()
                .optional(),
            photoAttribution: z.string().max(200).nullable().optional(),
        })
            .strict()
            .parse(req.body);
        const review = await ReviewModel.create({
            placeId: place._id,
            userId: req.authUser.userId,
            userName: req.authUser.email.split("@")[0],
            rating: body.rating,
            comment: body.comment,
            photoUrl: body.photoUrl ?? null,
            photoAttribution: body.photoAttribution ?? null,
            status: "pending",
        });
        res.status(201).json({ review });
    }
    catch (err) {
        next(err);
    }
});
