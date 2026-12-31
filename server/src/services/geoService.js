import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { isPointInGeoPolygon, isWithinIndiaBounds, } from "@bharatyatra/shared";
import { StateUtModel } from "../models/StateUt.js";
import { DistrictModel } from "../models/District.js";
import { AuditLogModel } from "../models/AuditLog.js";
import { AppError } from "../utils/errors.js";
import { logger } from "../utils/logger.js";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, "../data");
function cleanRing(ring) {
    const deduped = [];
    for (const pt of ring) {
        const prev = deduped[deduped.length - 1];
        if (!prev || prev[0] !== pt[0] || prev[1] !== pt[1]) {
            deduped.push([pt[0], pt[1]]);
        }
    }
    if (deduped.length >= 3) {
        const first = deduped[0];
        const last = deduped[deduped.length - 1];
        if (first[0] !== last[0] || first[1] !== last[1]) {
            deduped.push([first[0], first[1]]);
        }
    }
    return deduped;
}
function sanitizePolygon(geom) {
    if (geom.type === "Polygon") {
        const rings = geom.coordinates
            .map(cleanRing)
            .filter((r) => r.length >= 4);
        return { type: "Polygon", coordinates: rings };
    }
    const polys = geom.coordinates
        .map((poly) => poly.map(cleanRing).filter((r) => r.length >= 4))
        .filter((poly) => poly.length > 0);
    return { type: "MultiPolygon", coordinates: polys };
}
function makeFallbackBox(lng, lat, delta = 0.15) {
    return {
        type: "Polygon",
        coordinates: [
            [
                [Number((lng - delta).toFixed(4)), Number((lat - delta).toFixed(4))],
                [Number((lng + delta).toFixed(4)), Number((lat - delta).toFixed(4))],
                [Number((lng + delta).toFixed(4)), Number((lat + delta).toFixed(4))],
                [Number((lng - delta).toFixed(4)), Number((lat + delta).toFixed(4))],
                [Number((lng - delta).toFixed(4)), Number((lat - delta).toFixed(4))],
            ],
        ],
    };
}
export async function seedIndiaGeography() {
    const existingStates = await StateUtModel.countDocuments();
    const existingDistricts = await DistrictModel.countDocuments();
    if (existingStates >= 36 && existingDistricts >= 750) {
        return { statesCount: existingStates, districtsCount: existingDistricts };
    }
    const statesRaw = JSON.parse(fs.readFileSync(path.join(DATA_DIR, "india-states.json"), "utf8"));
    const districtsRaw = JSON.parse(fs.readFileSync(path.join(DATA_DIR, "india-districts.json"), "utf8"));
    const stateIdByCode = new Map();
    for (const s of statesRaw) {
        const centroid = s.centroid;
        const cleanBoundary = sanitizePolygon(s.boundary);
        let doc = await StateUtModel.findOne({ code: s.code });
        if (!doc) {
            try {
                doc = await StateUtModel.create({ ...s, boundary: cleanBoundary });
            }
            catch {
                // Fallback to bbox polygon if complex ADM1 ring fails Mongo 2dsphere validation
                const bbox = s.bbox;
                const fallback = {
                    type: "Polygon",
                    coordinates: [
                        [
                            [bbox[0], bbox[1]],
                            [bbox[2], bbox[1]],
                            [bbox[2], bbox[3]],
                            [bbox[0], bbox[3]],
                            [bbox[0], bbox[1]],
                        ],
                    ],
                };
                doc = await StateUtModel.create({
                    ...s,
                    boundary: fallback,
                    centroid,
                });
            }
        }
        stateIdByCode.set(doc.code, doc._id);
    }
    for (const d of districtsRaw) {
        const stateCode = String(d.stateCode);
        const stateId = stateIdByCode.get(stateCode);
        if (!stateId)
            continue;
        const exists = await DistrictModel.exists({ stateCode, slug: d.slug });
        if (exists)
            continue;
        const centroid = d.centroid;
        const cleanBoundary = sanitizePolygon(d.boundary);
        try {
            await DistrictModel.create({
                ...d,
                stateId,
                boundary: cleanBoundary,
            });
        }
        catch {
            await DistrictModel.create({
                ...d,
                stateId,
                boundary: makeFallbackBox(centroid.coordinates[0], centroid.coordinates[1]),
            });
        }
    }
    const statesCount = await StateUtModel.countDocuments();
    const districtsCount = await DistrictModel.countDocuments();
    await Promise.all([StateUtModel.init(), DistrictModel.init()]);
    logger.info({ statesCount, districtsCount }, "Seeded India geography backbone");
    return { statesCount, districtsCount };
}
export async function resolveIndiaPoint(lng, lat) {
    if (!isWithinIndiaBounds(lng, lat)) {
        return { validIndiaPoint: false, state: null, district: null };
    }
    const point = { type: "Point", coordinates: [lng, lat] };
    const candidateStates = await StateUtModel.find({
        isActive: true,
        "bbox.0": { $lte: lng },
        "bbox.2": { $gte: lng },
        "bbox.1": { $lte: lat },
        "bbox.3": { $gte: lat },
    })
        .select("_id code slug name curationWave boundary")
        .lean();
    let state = candidateStates.find((s) => isPointInGeoPolygon(lng, lat, s.boundary)) ?? null;
    const candidateDistricts = await DistrictModel.find({
        status: "active",
        ...(state ? { stateCode: state.code } : {}),
        "bbox.0": { $lte: lng },
        "bbox.2": { $gte: lng },
        "bbox.1": { $lte: lat },
        "bbox.3": { $gte: lat },
    })
        .select("_id slug name cityTier stateCode boundary")
        .lean();
    let district = candidateDistricts.find((d) => isPointInGeoPolygon(lng, lat, d.boundary)) ?? null;
    if (!state && district) {
        state = await StateUtModel.findOne({ code: district.stateCode })
            .select("_id code slug name curationWave boundary")
            .lean();
    }
    if (!district && state) {
        district = await DistrictModel.findOne({
            stateCode: state.code,
            status: "active",
            centroid: {
                $near: {
                    $geometry: point,
                    $maxDistance: 150_000,
                },
            },
        })
            .select("_id slug name cityTier stateCode boundary")
            .lean();
    }
    if (!state && !district) {
        state = await StateUtModel.findOne({
            isActive: true,
            centroid: {
                $near: {
                    $geometry: point,
                    $maxDistance: 250_000,
                },
            },
        })
            .select("_id code slug name curationWave boundary")
            .lean();
    }
    return {
        validIndiaPoint: Boolean(state || district),
        state: state
            ? {
                _id: state._id,
                code: state.code,
                slug: state.slug,
                name: state.name,
                curationWave: state.curationWave,
            }
            : null,
        district: district
            ? {
                _id: district._id,
                slug: district.slug,
                name: district.name,
                cityTier: district.cityTier,
                stateCode: district.stateCode,
            }
            : null,
    };
}
export async function createEditableDistrict(actorId, actorRole, input) {
    const state = await StateUtModel.findOne({ code: input.stateCode.toUpperCase() });
    if (!state)
        throw new AppError(404, "STATE_NOT_FOUND", "State/UT not found");
    const boundary = input.boundary
        ? sanitizePolygon(input.boundary)
        : makeFallbackBox(input.centroid[0], input.centroid[1]);
    const district = await DistrictModel.create({
        stateId: state._id,
        stateCode: state.code,
        slug: input.slug.toLowerCase(),
        name: { en: input.nameEn, ta: input.nameTa, hi: input.nameHi },
        lgdCode: input.lgdCode ?? null,
        cityTier: input.cityTier,
        headquarters: input.headquarters ?? input.nameEn,
        centroid: { type: "Point", coordinates: input.centroid },
        bbox: [
            input.centroid[0] - 0.15,
            input.centroid[1] - 0.15,
            input.centroid[0] + 0.15,
            input.centroid[1] + 0.15,
        ],
        boundary,
        boundaryProvenance: {
            source: "Editorial District Update",
            sourceUrl: null,
            license: "Editorial",
            fetchedAt: new Date(),
            legalReviewStatus: "pending_review",
            legalReviewNote: "Editor-created district boundary pending legal review.",
        },
        status: "active",
        curationWave: state.curationWave,
        source: "editor",
        license: "Editorial",
        fetchedAt: new Date(),
        lastVerified: new Date(),
    });
    await AuditLogModel.create({
        actorId,
        actorRole,
        action: "DISTRICT_CREATED",
        targetType: "District",
        targetId: district._id.toString(),
        diff: { stateCode: state.code, slug: district.slug },
    });
    return district;
}
