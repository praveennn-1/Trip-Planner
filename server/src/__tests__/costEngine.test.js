import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "@jest/globals";
import { createApp } from "../app.js";
import { connectMongo, disconnectMongo } from "../db/mongo.js";
import { seedCostRateTables, estimateTripCost } from "../services/costEngineService.js";
import { seedIndiaGeography } from "../services/geoService.js";
import { ingestPlacesBatch } from "../services/ingestionService.js";
import { PlaceModel } from "../models/Place.js";
import { UserModel } from "../models/User.js";
describe("INR Cost Engine & Admin Rate-Table Editor", () => {
    const app = createApp();
    beforeAll(async () => {
        await connectMongo();
        await seedIndiaGeography();
        const count = await seedCostRateTables();
        expect(count).toBe(60);
    }, 60_000);
    afterAll(async () => {
        await disconnectMongo();
    });
    it("computes itemized LOW-HIGH INR range with 10% buffer, group sharing, and assumptions", async () => {
        await ingestPlacesBatch("unesco_asi", [
            {
                nameEn: "Taj Mahal",
                type: "heritage",
                tags: ["unesco"],
                coordinates: [78.0421, 27.1751],
                suggestedTier: "tier1_hero",
                entryFees: { indianAdultInr: 50, indianChildInr: 0, cameraFeeInr: 0 },
                externalIds: { unescoId: "252" },
                sources: [{ source: "asi", sourceUrl: "https://asi.nic.in", license: "GODL-India" }],
            },
            {
                nameEn: "Mehtab Bagh",
                type: "heritage",
                tags: ["garden"],
                coordinates: [78.0422, 27.18],
                suggestedTier: "tier3_long_tail",
                externalIds: {},
                sources: [{ source: "osm_overpass", sourceUrl: null, license: "ODbL-1.0" }],
            },
        ]);
        const places = await PlaceModel.find({ stateCode: "UP" }).select("_id").lean();
        const est = await estimateTripCost({
            cityTier: "tier2",
            season: "peak",
            travelStyle: "mid",
            days: 3,
            adults: 2,
            children: 1,
            seniors: 0,
            intercityMode: "train_3ac",
            intercityDistanceKm: 230,
            placeIds: places.map((p) => p._id.toString()),
            includeGuides: true,
            destinationLabel: "Agra",
        });
        expect(est.currency).toBe("INR");
        expect(est.totalGroup.low).toBeLessThan(est.totalGroup.high);
        const subtotalLow = est.stay.low +
            est.food.low +
            est.intercityTransport.low +
            est.localTransport.low +
            est.entryFees.low +
            est.activitiesGuides.low;
        expect(est.buffer10Pct.low).toBe(Math.round(subtotalLow * 0.1));
        expect(est.totalGroup.low).toBe(subtotalLow + est.buffer10Pct.low);
        expect(est.assumptions.some((a) => a.includes("unverified entry fees"))).toBe(true);
        expect(est.bookingDeepLinks.trainsUrl).toContain("irctc");
    });
    it("optimizes trip parameters to fit a target INR budget", async () => {
        const res = await request(app).post("/api/v1/cost/optimize").send({
            cityTier: "metro",
            season: "peak",
            travelStyle: "premium",
            days: 4,
            adults: 2,
            children: 0,
            seniors: 0,
            intercityMode: "flight_indicative",
            intercityDistanceKm: 1200,
            includeGuides: true,
            targetBudgetInr: 28000,
        });
        expect(res.status).toBe(200);
        expect(res.body.changesApplied.length).toBeGreaterThan(0);
        expect(res.body.optimizedParams.travelStyle).not.toBe("premium");
    });
    it("allows admin to edit DB rate tables and reflects changes immediately", async () => {
        const ratesRes = await request(app).get("/api/v1/cost/rates?cityTier=rural&season=off&travelStyle=budget");
        expect(ratesRes.status).toBe(200);
        const rateId = ratesRes.body.items[0]._id;
        const reg = await request(app).post("/api/v1/auth/register").send({
            name: "Cost Admin",
            email: "costadmin@bharatyatra.example",
            password: "Password123",
        });
        await UserModel.updateOne({ email: "costadmin@bharatyatra.example" }, { $set: { role: "admin" } });
        const patchRes = await request(app)
            .patch(`/api/v1/cost/rates/${rateId}`)
            .set("Authorization", `Bearer ${reg.body.accessToken}`)
            .send({
            stayPerNightInr: { low: 999, high: 1499 },
            source: "Admin Verified Field Survey",
        });
        expect(patchRes.status).toBe(200);
        expect(patchRes.body.rate.stayPerNightInr.low).toBe(999);
        const estRes = await request(app).post("/api/v1/cost/estimate").send({
            cityTier: "rural",
            season: "off",
            travelStyle: "budget",
            days: 2,
            adults: 2,
            intercityMode: "bus_state",
            intercityDistanceKm: 100,
        });
        expect(estRes.status).toBe(200);
        expect(estRes.body.estimate.stay.low).toBe(999);
    });
});
