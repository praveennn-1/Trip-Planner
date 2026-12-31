import { Router } from "express";
import { z } from "zod";
import { CityTierSchema, IndiaCoordinatesSchema, escapeRegex } from "@bharatyatra/shared";
import { StateUtModel } from "../models/StateUt.js";
import { DistrictModel } from "../models/District.js";
import { AuditLogModel } from "../models/AuditLog.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { createEditableDistrict, resolveIndiaPoint } from "../services/geoService.js";
import { getCoverageReport } from "../services/coverageService.js";
import { AppError } from "../utils/errors.js";
export const geoRouter = Router();
geoRouter.get("/coverage", async (req, res, next) => {
    try {
        const stateCode = typeof req.query.stateCode === "string" ? req.query.stateCode : undefined;
        const report = await getCoverageReport(stateCode);
        res.json(report);
    }
    catch (err) {
        next(err);
    }
});
geoRouter.get("/states", async (req, res, next) => {
    try {
        const wave = req.query.wave ? Number(req.query.wave) : undefined;
        const kind = typeof req.query.kind === "string" ? req.query.kind : undefined;
        const filter = { isActive: true };
        if (wave && wave >= 1 && wave <= 5)
            filter.curationWave = wave;
        if (kind === "state" || kind === "union_territory")
            filter.kind = kind;
        const [states, districtCounts] = await Promise.all([
            StateUtModel.find(filter)
                .select("-boundary")
                .sort({ curationWave: 1, "name.en": 1 })
                .lean(),
            DistrictModel.aggregate([
                { $match: { status: "active" } },
                { $group: { _id: "$stateCode", count: { $sum: 1 } } },
            ]),
        ]);
        const countMap = new Map(districtCounts.map((d) => [d._id, d.count]));
        const items = states.map((s) => ({
            ...s,
            districtCount: countMap.get(s.code) ?? 0,
        }));
        res.json({
            totalStatesAndUts: items.length,
            totalActiveDistricts: items.reduce((acc, s) => acc + s.districtCount, 0),
            items,
        });
    }
    catch (err) {
        next(err);
    }
});
geoRouter.get("/states/:slug", async (req, res, next) => {
    try {
        const state = await StateUtModel.findOne({
            $or: [{ slug: req.params.slug.toLowerCase() }, { code: req.params.slug.toUpperCase() }],
        }).lean();
        if (!state)
            throw new AppError(404, "STATE_NOT_FOUND", "State or UT not found");
        const districts = await DistrictModel.find({
            stateCode: state.code,
            status: "active",
        })
            .select("-boundary")
            .sort({ "name.en": 1 })
            .lean();
        res.json({
            state,
            districtCount: districts.length,
            districts,
        });
    }
    catch (err) {
        next(err);
    }
});
geoRouter.get("/districts", async (req, res, next) => {
    try {
        const stateCode = typeof req.query.stateCode === "string" ? req.query.stateCode.toUpperCase() : undefined;
        const cityTier = typeof req.query.cityTier === "string" ? req.query.cityTier : undefined;
        const status = typeof req.query.status === "string" ? req.query.status : "active";
        const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
        const filter = { status };
        if (stateCode)
            filter.stateCode = stateCode;
        if (cityTier)
            filter.cityTier = cityTier;
        if (q) {
            const safeQ = escapeRegex(q);
            filter.$or = [
                { "name.en": { $regex: safeQ, $options: "i" } },
                { "name.ta": { $regex: safeQ, $options: "i" } },
                { "name.hi": { $regex: safeQ, $options: "i" } },
            ];
        }
        const items = await DistrictModel.find(filter)
            .select("-boundary")
            .sort({ stateCode: 1, "name.en": 1 })
            .limit(1000)
            .lean();
        res.json({ count: items.length, items });
    }
    catch (err) {
        next(err);
    }
});
geoRouter.get("/districts/:stateCode/:slug", async (req, res, next) => {
    try {
        const district = await DistrictModel.findOne({
            stateCode: req.params.stateCode.toUpperCase(),
            slug: req.params.slug.toLowerCase(),
        }).lean();
        if (!district)
            throw new AppError(404, "DISTRICT_NOT_FOUND", "District not found");
        res.json({ district });
    }
    catch (err) {
        next(err);
    }
});
geoRouter.post("/validate-point", async (req, res, next) => {
    try {
        const { lng, lat } = z
            .object({ lng: z.number(), lat: z.number() })
            .parse(req.body);
        const result = await resolveIndiaPoint(lng, lat);
        res.json(result);
    }
    catch (err) {
        next(err);
    }
});
const CreateDistrictSchema = z.object({
    stateCode: z.string().min(2).max(4),
    nameEn: z.string().min(2).max(100),
    nameTa: z.string().optional(),
    nameHi: z.string().optional(),
    slug: z.string().min(2).max(100),
    cityTier: CityTierSchema.default("tier3"),
    headquarters: z.string().optional(),
    lgdCode: z.string().optional(),
    centroid: IndiaCoordinatesSchema,
});
geoRouter.post("/districts", requireAuth, requireRole("editor", "admin"), async (req, res, next) => {
    try {
        const input = CreateDistrictSchema.parse(req.body);
        const district = await createEditableDistrict(req.authUser.userId, req.authUser.role, input);
        res.status(201).json({ district });
    }
    catch (err) {
        next(err);
    }
});
const UpdateDistrictSchema = z.object({
    name: z
        .object({
        en: z.string().min(2).optional(),
        ta: z.string().optional(),
        hi: z.string().optional(),
    })
        .optional(),
    cityTier: CityTierSchema.optional(),
    status: z.enum(["active", "merged", "split_archived"]).optional(),
    lgdCode: z.string().nullable().optional(),
    headquarters: z.string().nullable().optional(),
});
geoRouter.patch("/districts/:id", requireAuth, requireRole("editor", "admin"), async (req, res, next) => {
    try {
        const input = UpdateDistrictSchema.parse(req.body);
        const district = await DistrictModel.findById(req.params.id);
        if (!district)
            throw new AppError(404, "DISTRICT_NOT_FOUND", "District not found");
        if (input.name) {
            district.name = { ...district.name, ...input.name };
        }
        if (input.cityTier)
            district.cityTier = input.cityTier;
        if (input.status)
            district.status = input.status;
        if (input.lgdCode !== undefined)
            district.lgdCode = input.lgdCode;
        if (input.headquarters !== undefined)
            district.headquarters = input.headquarters;
        district.lastVerified = new Date();
        await district.save();
        await AuditLogModel.create({
            actorId: req.authUser.userId,
            actorRole: req.authUser.role,
            action: "DISTRICT_UPDATED",
            targetType: "District",
            targetId: district._id.toString(),
            diff: input,
        });
        res.json({ district });
    }
    catch (err) {
        next(err);
    }
});
geoRouter.patch("/states/:code/boundary-review", requireAuth, requireRole("admin"), async (req, res, next) => {
    try {
        const body = z
            .object({
            legalReviewStatus: z.enum(["pending_review", "approved"]),
            legalReviewNote: z.string().min(5),
        })
            .parse(req.body);
        const state = await StateUtModel.findOneAndUpdate({ code: req.params.code.toUpperCase() }, {
            $set: {
                "boundaryProvenance.legalReviewStatus": body.legalReviewStatus,
                "boundaryProvenance.legalReviewNote": body.legalReviewNote,
            },
        }, { new: true }).select("-boundary");
        if (!state)
            throw new AppError(404, "STATE_NOT_FOUND", "State/UT not found");
        res.json({ state });
    }
    catch (err) {
        next(err);
    }
});
