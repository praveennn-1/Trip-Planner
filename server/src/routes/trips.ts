import crypto from "node:crypto";
import { Router } from "express";
import { z } from "zod";
import { TripGenerateInputSchema } from "@bharatyatra/shared";
import { CuratedTripModel } from "../models/CuratedTrip.js";
import { TripModel } from "../models/Trip.js";
import { optionalAuth, requireAuth } from "../middleware/auth.js";
import {
  confirmAiChatProposal,
  generateGroundedTrip,
  getTripsFromMyCity,
  proposeAiChatEdit,
  reorderTripStops,
} from "../services/tripService.js";
import { generateTripIcs, generateTripPdfBuffer } from "../services/exportService.js";
import { AppError } from "../utils/errors.js";

export const tripsRouter = Router();

tripsRouter.get("/curated", async (req, res, next) => {
  try {
    const filter: Record<string, unknown> = { isPublished: true };
    if (typeof req.query.stateCode === "string" && req.query.stateCode) {
      filter.stateCode = req.query.stateCode.toUpperCase();
    }
    if (typeof req.query.durationBucket === "string" && req.query.durationBucket) {
      filter.durationBucket = req.query.durationBucket;
    }
    if (typeof req.query.theme === "string" && req.query.theme) {
      filter.theme = req.query.theme;
    }
    const items = await CuratedTripModel.find(filter).sort({ stateCode: 1 }).lean();
    res.json({ count: items.length, items });
  } catch (err) {
    next(err);
  }
});

tripsRouter.get("/curated/:slug", async (req, res, next) => {
  try {
    const trip = await CuratedTripModel.findOne({
      slug: req.params.slug.toLowerCase(),
    }).lean();
    if (!trip) throw new AppError(404, "CURATED_TRIP_NOT_FOUND", "Curated trip not found");
    res.json({ trip });
  } catch (err) {
    next(err);
  }
});

tripsRouter.get("/from-my-city", async (req, res, next) => {
  try {
    const originCity =
      typeof req.query.originCity === "string" && req.query.originCity.trim()
        ? req.query.originCity.trim()
        : "Bengaluru";
    const maxDistanceKm = req.query.maxDistanceKm
      ? Math.min(1500, Math.max(50, Number(req.query.maxDistanceKm)))
      : 400;
    const result = await getTripsFromMyCity(originCity, maxDistanceKm);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

tripsRouter.post("/generate", optionalAuth, async (req, res, next) => {
  try {
    const input = TripGenerateInputSchema.parse(req.body);
    const trip = await generateGroundedTrip(input, req.authUser?.userId ?? null);
    res.status(201).json({ trip });
  } catch (err) {
    next(err);
  }
});

tripsRouter.get("/", requireAuth, async (req, res, next) => {
  try {
    const status = typeof req.query.status === "string" ? req.query.status : undefined;
    const filter: Record<string, unknown> = { ownerId: req.authUser!.userId };
    if (status && ["draft", "saved", "archived"].includes(status)) {
      filter.status = status;
    }
    const items = await TripModel.find(filter).sort({ updatedAt: -1 }).limit(50).lean();
    res.json({ count: items.length, items });
  } catch (err) {
    next(err);
  }
});

tripsRouter.get("/share/:slug", async (req, res, next) => {
  try {
    const trip = await TripModel.findOne({
      shareSlug: req.params.slug,
      isPublicShare: true,
      isFlagged: { $ne: true },
    }).lean();
    if (!trip) throw new AppError(404, "SHARE_NOT_FOUND", "Shared trip not found");
    res.json({ trip });
  } catch (err) {
    next(err);
  }
});

tripsRouter.get("/:id", async (req, res, next) => {
  try {
    const trip = await TripModel.findById(req.params.id).lean();
    if (!trip) throw new AppError(404, "TRIP_NOT_FOUND", "Trip not found");
    res.json({ trip });
  } catch (err) {
    next(err);
  }
});

tripsRouter.patch("/:id", requireAuth, async (req, res, next) => {
  try {
    const body = z
      .object({
        title: z.string().min(2).max(140).optional(),
        status: z.enum(["draft", "saved", "archived"]).optional(),
      })
      .parse(req.body);
    const trip = await TripModel.findById(req.params.id);
    if (!trip) throw new AppError(404, "TRIP_NOT_FOUND", "Trip not found");
    if (trip.ownerId && trip.ownerId.toString() !== req.authUser!.userId) {
      throw new AppError(403, "FORBIDDEN", "Not owner of this trip");
    }
    if (!trip.ownerId) trip.ownerId = req.authUser!.userId as unknown as typeof trip.ownerId;
    if (body.title) trip.title = body.title.trim();
    if (body.status) trip.status = body.status;
    await trip.save();
    res.json({ trip });
  } catch (err) {
    next(err);
  }
});

tripsRouter.delete("/:id", requireAuth, async (req, res, next) => {
  try {
    const trip = await TripModel.findById(req.params.id);
    if (!trip) throw new AppError(404, "TRIP_NOT_FOUND", "Trip not found");
    if (trip.ownerId && trip.ownerId.toString() !== req.authUser!.userId) {
      throw new AppError(403, "FORBIDDEN", "Not owner of this trip");
    }
    await trip.deleteOne();
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

tripsRouter.post("/:id/share", optionalAuth, async (req, res, next) => {
  try {
    const trip = await TripModel.findById(req.params.id);
    if (!trip) throw new AppError(404, "TRIP_NOT_FOUND", "Trip not found");
    if (trip.ownerId && req.authUser && trip.ownerId.toString() !== req.authUser.userId) {
      throw new AppError(403, "FORBIDDEN", "Not owner of this trip");
    }
    trip.isPublicShare = true;
    if (!trip.shareSlug) {
      trip.shareSlug = crypto.randomBytes(6).toString("hex");
    }
    await trip.save();
    res.json({ shareSlug: trip.shareSlug, isPublicShare: trip.isPublicShare });
  } catch (err) {
    next(err);
  }
});

tripsRouter.get("/:id/export/pdf", async (req, res, next) => {
  try {
    const trip = await TripModel.findById(req.params.id);
    if (!trip) throw new AppError(404, "TRIP_NOT_FOUND", "Trip not found");
    const pdfBuffer = await generateTripPdfBuffer(trip);
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="bharatyatra-${trip._id}.pdf"`);
    res.send(pdfBuffer);
  } catch (err) {
    next(err);
  }
});

tripsRouter.get("/:id/export/ics", async (req, res, next) => {
  try {
    const trip = await TripModel.findById(req.params.id);
    if (!trip) throw new AppError(404, "TRIP_NOT_FOUND", "Trip not found");
    const ics = generateTripIcs(trip);
    res.setHeader("Content-Type", "text/calendar; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="bharatyatra-${trip._id}.ics"`);
    res.send(ics);
  } catch (err) {
    next(err);
  }
});

tripsRouter.patch("/:id/reorder", async (req, res, next) => {
  try {
    const body = z
      .object({
        days: z.array(
          z.object({
            dayNumber: z.number().int().positive(),
            theme: z.string(),
            placeIds: z.array(z.string()),
          }),
        ),
      })
      .parse(req.body);
    const trip = await reorderTripStops(req.params.id, body.days);
    res.json({ trip });
  } catch (err) {
    next(err);
  }
});

tripsRouter.post("/:id/chat-edit", async (req, res, next) => {
  try {
    const { instruction } = z
      .object({ instruction: z.string().min(3).max(400) })
      .parse(req.body);
    const proposal = await proposeAiChatEdit(req.params.id, instruction);
    res.json({ proposal });
  } catch (err) {
    next(err);
  }
});

tripsRouter.post("/:id/chat-edit/:proposalId/confirm", async (req, res, next) => {
  try {
    const trip = await confirmAiChatProposal(req.params.id, req.params.proposalId);
    res.json({ trip });
  } catch (err) {
    next(err);
  }
});
