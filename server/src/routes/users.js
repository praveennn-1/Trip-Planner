import { Router } from "express";
import { z } from "zod";
import { IndiaCoordinatesSchema, LocaleSchema } from "@bharatyatra/shared";
import { requireAuth } from "../middleware/auth.js";
import { UserModel } from "../models/User.js";
import { PlaceModel } from "../models/Place.js";
import { RefreshTokenModel } from "../models/RefreshToken.js";
import { AuditLogModel } from "../models/AuditLog.js";
import { sanitizeUser, REFRESH_COOKIE_NAME } from "../services/authService.js";
import { AppError } from "../utils/errors.js";
export const usersRouter = Router();
const UpdatePreferencesSchema = z.object({
    name: z.string().trim().min(2).max(80).optional(),
    preferences: z
        .object({
        language: LocaleSchema.optional(),
        homeCity: z.string().trim().max(80).nullable().optional(),
        homeCoordinates: IndiaCoordinatesSchema.nullable().optional(),
        dietary: z.enum(["none", "veg", "jain", "halal", "vegan"]).optional(),
        wheelchairAccessible: z.boolean().optional(),
    })
        .optional(),
});
usersRouter.patch("/me", requireAuth, async (req, res, next) => {
    try {
        const input = UpdatePreferencesSchema.parse(req.body);
        const user = await UserModel.findById(req.authUser.userId);
        if (!user)
            throw new AppError(404, "USER_NOT_FOUND", "User not found");
        if (input.name)
            user.name = input.name;
        if (input.preferences) {
            user.preferences = {
                ...user.preferences,
                ...input.preferences,
            };
        }
        await user.save();
        res.json({ user: sanitizeUser(user) });
    }
    catch (err) {
        next(err);
    }
});
usersRouter.get("/me/export", requireAuth, async (req, res, next) => {
    try {
        const user = await UserModel.findById(req.authUser.userId);
        if (!user)
            throw new AppError(404, "USER_NOT_FOUND", "User not found");
        const auditLogs = await AuditLogModel.find({ actorId: user._id })
            .sort({ createdAt: -1 })
            .limit(200)
            .lean();
        res.json({
            exportedAt: new Date().toISOString(),
            account: sanitizeUser(user),
            auditLogs,
        });
    }
    catch (err) {
        next(err);
    }
});
usersRouter.delete("/me", requireAuth, async (req, res, next) => {
    try {
        const userId = req.authUser.userId;
        await RefreshTokenModel.deleteMany({ userId });
        await UserModel.findByIdAndDelete(userId);
        res.clearCookie(REFRESH_COOKIE_NAME, { path: "/api/v1/auth" });
        res.json({ deleted: true });
    }
    catch (err) {
        next(err);
    }
});
usersRouter.get("/me/wishlist", requireAuth, async (req, res, next) => {
    try {
        const user = await UserModel.findById(req.authUser.userId).select("wishlistPlaceIds").lean();
        if (!user)
            throw new AppError(404, "USER_NOT_FOUND", "User not found");
        const items = await PlaceModel.find({ _id: { $in: user.wishlistPlaceIds ?? [] } })
            .select("slug name type stateCode districtSlug verificationTier location keyNotes.description")
            .lean();
        res.json({ count: items.length, items });
    }
    catch (err) {
        next(err);
    }
});
usersRouter.post("/me/wishlist/:placeId", requireAuth, async (req, res, next) => {
    try {
        const place = await PlaceModel.findById(req.params.placeId).select("_id");
        if (!place)
            throw new AppError(404, "PLACE_NOT_FOUND", "Place not found");
        await UserModel.findByIdAndUpdate(req.authUser.userId, {
            $addToSet: { wishlistPlaceIds: place._id },
        });
        res.status(201).json({ added: true, placeId: place._id.toString() });
    }
    catch (err) {
        next(err);
    }
});
usersRouter.delete("/me/wishlist/:placeId", requireAuth, async (req, res, next) => {
    try {
        await UserModel.findByIdAndUpdate(req.authUser.userId, {
            $pull: { wishlistPlaceIds: req.params.placeId },
        });
        res.json({ removed: true, placeId: req.params.placeId });
    }
    catch (err) {
        next(err);
    }
});
