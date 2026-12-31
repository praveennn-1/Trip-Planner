import { Router } from "express";
import { FestivalModel } from "../models/Festival.js";
export const festivalsRouter = Router();
festivalsRouter.get("/", async (req, res, next) => {
    try {
        const filter = {};
        if (typeof req.query.stateCode === "string" && req.query.stateCode) {
            filter.stateCodes = req.query.stateCode.toUpperCase();
        }
        if (req.query.month) {
            filter.month = Number(req.query.month);
        }
        if (req.query.longWeekend === "true") {
            filter.isLongWeekend = true;
        }
        const items = await FestivalModel.find(filter).sort({ startDate: 1 }).lean();
        res.json({ count: items.length, items });
    }
    catch (err) {
        next(err);
    }
});
