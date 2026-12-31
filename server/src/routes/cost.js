import { Router } from "express";
import { z } from "zod";
import { CostEstimateInputSchema } from "@bharatyatra/shared";
import { CostRateTableModel } from "../models/CostRateTable.js";
import { AuditLogModel } from "../models/AuditLog.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { estimateTripCost, optimizeForBudget } from "../services/costEngineService.js";
import { AppError } from "../utils/errors.js";
export const costRouter = Router();
costRouter.post("/estimate", async (req, res, next) => {
    try {
        const input = CostEstimateInputSchema.parse(req.body);
        const estimate = await estimateTripCost(input);
        res.json({ estimate });
    }
    catch (err) {
        next(err);
    }
});
costRouter.post("/optimize", async (req, res, next) => {
    try {
        const input = CostEstimateInputSchema.extend({
            targetBudgetInr: z.number().positive(),
        }).parse(req.body);
        const result = await optimizeForBudget(input);
        res.json(result);
    }
    catch (err) {
        next(err);
    }
});
costRouter.get("/rates", async (req, res, next) => {
    try {
        const filter = {};
        if (typeof req.query.cityTier === "string")
            filter.cityTier = req.query.cityTier;
        if (typeof req.query.season === "string")
            filter.season = req.query.season;
        if (typeof req.query.travelStyle === "string")
            filter.travelStyle = req.query.travelStyle;
        const items = await CostRateTableModel.find(filter)
            .sort({ cityTier: 1, season: 1, travelStyle: 1 })
            .lean();
        res.json({ count: items.length, items });
    }
    catch (err) {
        next(err);
    }
});
const UpdateRateSchema = z.object({
    stayPerNightInr: z.object({ low: z.number().min(0), high: z.number().min(0) }).optional(),
    foodPerDayInr: z.object({ low: z.number().min(0), high: z.number().min(0) }).optional(),
    localTransportPerDayInr: z
        .object({ low: z.number().min(0), high: z.number().min(0) })
        .optional(),
    activitiesGuidesPerDayInr: z
        .object({ low: z.number().min(0), high: z.number().min(0) })
        .optional(),
    source: z.string().min(3).optional(),
});
costRouter.patch("/rates/:id", requireAuth, requireRole("admin"), async (req, res, next) => {
    try {
        const body = UpdateRateSchema.parse(req.body);
        const rate = await CostRateTableModel.findByIdAndUpdate(req.params.id, {
            $set: {
                ...body,
                lastUpdated: new Date(),
                updatedBy: req.authUser.userId,
            },
        }, { new: true });
        if (!rate)
            throw new AppError(404, "RATE_NOT_FOUND", "Rate table row not found");
        await AuditLogModel.create({
            actorId: req.authUser.userId,
            actorRole: req.authUser.role,
            action: "COST_RATE_UPDATED",
            targetType: "CostRateTable",
            targetId: rate._id.toString(),
            diff: body,
        });
        res.json({ rate });
    }
    catch (err) {
        next(err);
    }
});
