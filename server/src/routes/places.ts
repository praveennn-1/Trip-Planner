import { Router } from "express";
import { z } from "zod";
import { PlaceModel } from "../models/Place.js";
import { ErrorReportModel } from "../models/ErrorReport.js";
import { ReviewModel } from "../models/Review.js";
import { optionalAuth, requireAuth } from "../middleware/auth.js";
import { searchPlaces } from "../services/searchService.js";
import { getOpenMeteoForecast } from "../services/weatherService.js";
import { AppError } from "../utils/errors.js";

export const placesRouter = Router();

placesRouter.get("/", async (req, res, next) => {
  try {
    const result = await searchPlaces({
      q: typeof req.query.q === "string" ? req.query.q : undefined,
      stateCode: typeof req.query.stateCode === "string" ? req.query.stateCode : undefined,
      districtSlug:
        typeof req.query.districtSlug === "string" ? req.query.districtSlug : undefined,
      type: typeof req.query.type === "string" ? req.query.type : undefined,
      tier: typeof req.query.tier === "string" ? req.query.tier : undefined,
      wave: req.query.wave ? Number(req.query.wave) : undefined,
      seasonMonth: req.query.seasonMonth ? Number(req.query.seasonMonth) : undefined,
      wheelchairAccessible: req.query.wheelchairAccessible === "true",
      limit: req.query.limit ? Number(req.query.limit) : 24,
      page: req.query.page ? Number(req.query.page) : 1,
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

placesRouter.get("/viewport", async (req, res, next) => {
  try {
    const bboxStr = typeof req.query.bbox === "string" ? req.query.bbox : "";
    const parts = bboxStr.split(",").map(Number);
    if (parts.length !== 4 || parts.some((n) => !Number.isFinite(n))) {
      throw new AppError(400, "INVALID_BBOX", "bbox must be minLng,minLat,maxLng,maxLat");
    }
    const [minLng, minLat, maxLng, maxLat] = parts;
    const filter: Record<string, unknown> = {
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
  } catch (err) {
    next(err);
  }
});

placesRouter.get("/compare", async (req, res, next) => {
  try {
    const slugs =
      typeof req.query.slugs === "string"
        ? req.query.slugs
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
            .slice(0, 4)
        : [];
    const items = await PlaceModel.find({ slug: { $in: slugs } }).lean();
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

placesRouter.get("/:slug", async (req, res, next) => {
  try {
    const place = await PlaceModel.findOne({ slug: req.params.slug.toLowerCase() }).lean();
    if (!place) throw new AppError(404, "PLACE_NOT_FOUND", "Place not found");
    res.json({ place });
  } catch (err) {
    next(err);
  }
});

placesRouter.get("/:slug/weather", async (req, res, next) => {
  try {
    const place = await PlaceModel.findOne({ slug: req.params.slug.toLowerCase() })
      .select("location name")
      .lean();
    if (!place) throw new AppError(404, "PLACE_NOT_FOUND", "Place not found");
    const [lng, lat] = place.location.coordinates;
    const weather = await getOpenMeteoForecast(lat, lng);
    res.json(weather);
  } catch (err) {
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
    const place = await PlaceModel.findById(req.params.id).select("_id");
    if (!place) throw new AppError(404, "PLACE_NOT_FOUND", "Place not found");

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
  } catch (err) {
    next(err);
  }
});

placesRouter.get("/:id/reviews", async (req, res, next) => {
  try {
    const items = await ReviewModel.find({
      placeId: req.params.id,
      status: "approved",
    })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();
    res.json({ count: items.length, items });
  } catch (err) {
    next(err);
  }
});

placesRouter.post("/:id/reviews", requireAuth, async (req, res, next) => {
  try {
    const place = await PlaceModel.findById(req.params.id).select("_id");
    if (!place) throw new AppError(404, "PLACE_NOT_FOUND", "Place not found");

    const body = z
      .object({
        rating: z.number().int().min(1).max(5),
        comment: z.string().trim().min(5).max(1500),
        photoUrl: z.string().url().nullable().optional(),
        photoAttribution: z.string().max(200).nullable().optional(),
      })
      .parse(req.body);

    const review = await ReviewModel.create({
      placeId: place._id,
      userId: req.authUser!.userId,
      userName: req.authUser!.email.split("@")[0],
      rating: body.rating,
      comment: body.comment,
      photoUrl: body.photoUrl ?? null,
      photoAttribution: body.photoAttribution ?? null,
      status: "pending",
    });

    res.status(201).json({ review });
  } catch (err) {
    next(err);
  }
});
