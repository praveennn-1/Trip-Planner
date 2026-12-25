import { Router } from "express";
import { z } from "zod";
import { ObjectIdSchema } from "@bharatyatra/shared";
import { PlaceModel } from "../models/Place.js";
import { ErrorReportModel } from "../models/ErrorReport.js";
import { ReviewModel } from "../models/Review.js";
import { optionalAuth, requireAuth } from "../middleware/auth.js";
import { searchPlaces } from "../services/searchService.js";
import { getOpenMeteoForecast } from "../services/weatherService.js";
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
  limit: z.coerce.number().int().min(1).max(100).default(24),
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
  } catch (err) {
    next(err);
  }
});

placesRouter.get("/viewport", async (req, res, next) => {
  try {
    const bboxStr = typeof req.query.bbox === "string" ? req.query.bbox : "";
    const parts = bboxStr.split(",").map(Number);
    if (
      parts.length !== 4 ||
      parts.some((n) => !Number.isFinite(n)) ||
      parts[0] >= parts[2] ||
      parts[1] >= parts[3]
    ) {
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
      const score = (item: typeof a) =>
        (item.districtSlug === place.districtSlug ? 4 : 0) +
        (item.type === place.type ? 2 : 0) +
        (item.verificationTier === "tier1_hero" ? 1 : 0);
      return score(b) - score(a);
    });

    const fallbackCandidates =
      stateCandidates.length < 6
        ? await PlaceModel.find({
            slug: { $ne: place.slug },
            stateCode: { $ne: place.stateCode },
            verificationTier: "tier1_hero",
            "photos.0.url": { $exists: true, $ne: "" },
          })
            .select(
              "slug name districtSlug stateCode type photos keyNotes.description.value verificationTier",
            )
            .sort({ "name.en": 1 })
            .limit(18)
            .lean()
        : [];

    const seenUrls = new Set<string>(primaryUrl ? [primaryUrl] : []);
    const relatedVisuals: Array<{
      slug: string;
      name: { en: string; ta?: string; hi?: string };
      districtSlug: string;
      stateCode: string;
      type: string;
      description: string | null;
      photo: (typeof place.photos)[number];
    }> = [];

    for (const candidate of [...stateCandidates, ...fallbackCandidates]) {
      const photo = candidate.photos?.[0];
      if (!photo?.url || seenUrls.has(photo.url)) continue;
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
      if (relatedVisuals.length >= 3) break;
    }

    res.json({ place, relatedVisuals });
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
    const placeId = ObjectIdSchema.parse(req.params.id);
    const place = await PlaceModel.findById(placeId).select("_id");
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
    const placeId = ObjectIdSchema.parse(req.params.id);
    const items = await ReviewModel.find({
      placeId,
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
    const placeId = ObjectIdSchema.parse(req.params.id);
    const place = await PlaceModel.findById(placeId).select("_id");
    if (!place) throw new AppError(404, "PLACE_NOT_FOUND", "Place not found");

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
