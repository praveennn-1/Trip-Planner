import crypto from "node:crypto";
import { Router } from "express";
import { z } from "zod";
import { ObjectIdSchema, TripGenerateInputSchema } from "@bharatyatra/shared";
import { CuratedTripModel } from "../models/CuratedTrip.js";
import { TripModel } from "../models/Trip.js";
import { env } from "../config/env.js";
import { optionalAuth, requireAuth } from "../middleware/auth.js";
import { confirmAiChatProposal, generateGroundedTrip, getTripsFromMyCity, proposeAiChatEdit, reorderTripStops, } from "../services/tripService.js";
import { generateTripIcs, generateTripPdfBuffer } from "../services/exportService.js";
import { AppError } from "../utils/errors.js";
export const tripsRouter = Router();
const DRAFT_COOKIE_NAME = "by_draft";
function sha256Hex(raw) {
    return crypto.createHash("sha256").update(raw).digest("hex");
}
function safeHashEqual(a, b) {
    const bufA = Buffer.from(a, "utf8");
    const bufB = Buffer.from(b, "utf8");
    if (bufA.length !== bufB.length)
        return false;
    return crypto.timingSafeEqual(bufA, bufB);
}
function assertTripAccess(trip, req, options) {
    if (options?.allowPublicShare && trip.isPublicShare && !trip.isFlagged) {
        return;
    }
    if (trip.ownerId) {
        if (!req.authUser) {
            throw new AppError(401, "UNAUTHORIZED", "Authentication required to access this trip");
        }
        if (trip.ownerId.toString() !== req.authUser.userId &&
            req.authUser.role !== "admin") {
            throw new AppError(403, "FORBIDDEN", "You do not have permission to access this trip");
        }
        return;
    }
    // Unowned guest draft: verify signed draft token via httpOnly cookie or x-draft-token header
    const headerToken = typeof req.headers["x-draft-token"] === "string" ? req.headers["x-draft-token"] : null;
    const cookieToken = typeof req.cookies?.[DRAFT_COOKIE_NAME] === "string"
        ? req.cookies[DRAFT_COOKIE_NAME]
        : null;
    const candidate = headerToken || cookieToken;
    if (!candidate || !trip.draftTokenHash) {
        throw new AppError(403, "FORBIDDEN", "Missing draft session token for this trip");
    }
    if (!safeHashEqual(sha256Hex(candidate), trip.draftTokenHash)) {
        throw new AppError(403, "FORBIDDEN", "Invalid draft session token for this trip");
    }
}
tripsRouter.get("/curated", async (req, res, next) => {
    try {
        const filter = { isPublished: true };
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
    }
    catch (err) {
        next(err);
    }
});
tripsRouter.get("/curated/:slug", async (req, res, next) => {
    try {
        const trip = await CuratedTripModel.findOne({
            slug: req.params.slug.toLowerCase(),
        }).lean();
        if (!trip)
            throw new AppError(404, "CURATED_TRIP_NOT_FOUND", "Curated trip not found");
        res.json({ trip });
    }
    catch (err) {
        next(err);
    }
});
tripsRouter.get("/from-my-city", async (req, res, next) => {
    try {
        const originCity = typeof req.query.originCity === "string" && req.query.originCity.trim()
            ? req.query.originCity.trim()
            : "Bengaluru";
        const originLat = req.query.lat ? Number(req.query.lat) : undefined;
        const originLng = req.query.lng ? Number(req.query.lng) : undefined;
        const maxDistanceKm = req.query.maxDistanceKm
            ? Math.min(1500, Math.max(50, Number(req.query.maxDistanceKm)))
            : 400;
        const result = await getTripsFromMyCity(originCity, maxDistanceKm, originLat, originLng);
        res.json(result);
    }
    catch (err) {
        next(err);
    }
});
tripsRouter.post("/generate", optionalAuth, async (req, res, next) => {
    try {
        const input = TripGenerateInputSchema.parse(req.body);
        const draftToken = req.authUser ? undefined : crypto.randomBytes(24).toString("hex");
        const draftTokenHash = draftToken ? sha256Hex(draftToken) : undefined;
        const trip = await generateGroundedTrip(input, req.authUser?.userId ?? null, draftTokenHash);
        if (draftToken) {
            res.cookie(DRAFT_COOKIE_NAME, draftToken, {
                httpOnly: true,
                sameSite: "lax",
                secure: env.COOKIE_SECURE,
                path: "/api/v1/trips",
                maxAge: 7 * 24 * 60 * 60 * 1000,
            });
        }
        res.status(201).json({ trip, ...(draftToken ? { draftToken } : {}) });
    }
    catch (err) {
        next(err);
    }
});
tripsRouter.get("/", requireAuth, async (req, res, next) => {
    try {
        const status = typeof req.query.status === "string" ? req.query.status : undefined;
        const filter = { ownerId: req.authUser.userId };
        if (status && ["draft", "saved", "archived"].includes(status)) {
            filter.status = status;
        }
        const items = await TripModel.find(filter).sort({ updatedAt: -1 }).limit(50).lean();
        res.json({ count: items.length, items });
    }
    catch (err) {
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
        if (!trip)
            throw new AppError(404, "SHARE_NOT_FOUND", "Shared trip not found");
        res.json({ trip });
    }
    catch (err) {
        next(err);
    }
});
tripsRouter.get("/:id", optionalAuth, async (req, res, next) => {
    try {
        const tripId = ObjectIdSchema.parse(req.params.id);
        const trip = await TripModel.findById(tripId).select("+draftTokenHash").lean();
        if (!trip)
            throw new AppError(404, "TRIP_NOT_FOUND", "Trip not found");
        assertTripAccess(trip, req, { allowPublicShare: true });
        const safeTrip = { ...trip, draftTokenHash: undefined };
        res.json({ trip: safeTrip });
    }
    catch (err) {
        next(err);
    }
});
tripsRouter.patch("/:id", requireAuth, async (req, res, next) => {
    try {
        const tripId = ObjectIdSchema.parse(req.params.id);
        const body = z
            .object({
            title: z.string().min(2).max(140).optional(),
            status: z.enum(["draft", "saved", "archived"]).optional(),
        })
            .strict()
            .parse(req.body);
        const trip = await TripModel.findById(tripId).select("+draftTokenHash");
        if (!trip)
            throw new AppError(404, "TRIP_NOT_FOUND", "Trip not found");
        assertTripAccess(trip, req);
        if (!trip.ownerId) {
            trip.ownerId = req.authUser.userId;
            trip.draftTokenHash = undefined;
        }
        if (body.title)
            trip.title = body.title.trim();
        if (body.status)
            trip.status = body.status;
        await trip.save();
        res.json({ trip });
    }
    catch (err) {
        next(err);
    }
});
tripsRouter.delete("/:id", requireAuth, async (req, res, next) => {
    try {
        const tripId = ObjectIdSchema.parse(req.params.id);
        const trip = await TripModel.findById(tripId).select("+draftTokenHash");
        if (!trip)
            throw new AppError(404, "TRIP_NOT_FOUND", "Trip not found");
        assertTripAccess(trip, req);
        await trip.deleteOne();
        res.status(204).send();
    }
    catch (err) {
        next(err);
    }
});
tripsRouter.post("/:id/share", optionalAuth, async (req, res, next) => {
    try {
        const tripId = ObjectIdSchema.parse(req.params.id);
        const trip = await TripModel.findById(tripId).select("+draftTokenHash");
        if (!trip)
            throw new AppError(404, "TRIP_NOT_FOUND", "Trip not found");
        assertTripAccess(trip, req);
        trip.isPublicShare = true;
        if (!trip.shareSlug) {
            trip.shareSlug = crypto.randomBytes(6).toString("hex");
        }
        await trip.save();
        res.json({ shareSlug: trip.shareSlug, isPublicShare: trip.isPublicShare });
    }
    catch (err) {
        next(err);
    }
});
tripsRouter.get("/:id/export/pdf", optionalAuth, async (req, res, next) => {
    try {
        const tripId = ObjectIdSchema.parse(req.params.id);
        const trip = await TripModel.findById(tripId).select("+draftTokenHash");
        if (!trip)
            throw new AppError(404, "TRIP_NOT_FOUND", "Trip not found");
        assertTripAccess(trip, req, { allowPublicShare: true });
        const pdfBuffer = await generateTripPdfBuffer(trip);
        res.setHeader("Content-Type", "application/pdf");
        res.setHeader("Content-Disposition", `attachment; filename="goindia-ai-${trip._id}.pdf"`);
        res.send(pdfBuffer);
    }
    catch (err) {
        next(err);
    }
});
tripsRouter.get("/:id/export/ics", optionalAuth, async (req, res, next) => {
    try {
        const tripId = ObjectIdSchema.parse(req.params.id);
        const trip = await TripModel.findById(tripId).select("+draftTokenHash");
        if (!trip)
            throw new AppError(404, "TRIP_NOT_FOUND", "Trip not found");
        assertTripAccess(trip, req, { allowPublicShare: true });
        const ics = generateTripIcs(trip);
        res.setHeader("Content-Type", "text/calendar; charset=utf-8");
        res.setHeader("Content-Disposition", `attachment; filename="goindia-ai-${trip._id}.ics"`);
        res.send(ics);
    }
    catch (err) {
        next(err);
    }
});
tripsRouter.patch("/:id/reorder", optionalAuth, async (req, res, next) => {
    try {
        const tripId = ObjectIdSchema.parse(req.params.id);
        const tripDoc = await TripModel.findById(tripId).select("+draftTokenHash");
        if (!tripDoc)
            throw new AppError(404, "TRIP_NOT_FOUND", "Trip not found");
        assertTripAccess(tripDoc, req);
        const body = z
            .object({
            days: z.array(z.object({
                dayNumber: z.number().int().positive(),
                theme: z.string(),
                placeIds: z.array(z.string()),
            })),
        })
            .strict()
            .parse(req.body);
        const trip = await reorderTripStops(tripId, body.days);
        res.json({ trip });
    }
    catch (err) {
        next(err);
    }
});
tripsRouter.post("/:id/chat-edit", optionalAuth, async (req, res, next) => {
    try {
        const tripId = ObjectIdSchema.parse(req.params.id);
        const tripDoc = await TripModel.findById(tripId).select("+draftTokenHash");
        if (!tripDoc)
            throw new AppError(404, "TRIP_NOT_FOUND", "Trip not found");
        assertTripAccess(tripDoc, req);
        const { instruction } = z
            .object({ instruction: z.string().min(3).max(400) })
            .strict()
            .parse(req.body);
        const proposal = await proposeAiChatEdit(tripId, instruction);
        res.json({ proposal });
    }
    catch (err) {
        next(err);
    }
});
tripsRouter.post("/:id/chat-edit/:proposalId/confirm", optionalAuth, async (req, res, next) => {
    try {
        const tripId = ObjectIdSchema.parse(req.params.id);
        const tripDoc = await TripModel.findById(tripId).select("+draftTokenHash");
        if (!tripDoc)
            throw new AppError(404, "TRIP_NOT_FOUND", "Trip not found");
        assertTripAccess(tripDoc, req);
        const trip = await confirmAiChatProposal(tripId, req.params.proposalId);
        res.json({ trip });
    }
    catch (err) {
        next(err);
    }
});
