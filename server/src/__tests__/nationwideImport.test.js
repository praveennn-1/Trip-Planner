import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "@jest/globals";
import { createApp } from "../app.js";
import { connectMongo, disconnectMongo } from "../db/mongo.js";
import { seedIndiaGeography } from "../services/geoService.js";
import { runNationwideImport } from "../services/nationwideImportService.js";
describe("Nationwide Import (Tier 3 -> Tier 2 -> Tier 1) & Coverage Report", () => {
    const app = createApp();
    beforeAll(async () => {
        await connectMongo();
        await seedIndiaGeography();
        await runNationwideImport();
    }, 90_000);
    afterAll(async () => {
        await disconnectMongo();
    });
    it("imports real places across all 28 states and 8 UTs and generates a live coverage report", async () => {
        const res = await request(app).get("/api/v1/geo/coverage");
        expect(res.status).toBe(200);
        expect(res.body.summary.totalStatesAndUts).toBe(36);
        expect(res.body.summary.statesAndUtsCovered).toBe(36);
        expect(res.body.summary.totalPlaces).toBeGreaterThan(2000);
        expect(res.body.summary.tier1Hero).toBeGreaterThan(100);
        expect(res.body.summary.tier2Standard).toBeGreaterThan(1000);
        expect(res.body.summary.tier3LongTail).toBeGreaterThan(500);
        const tnRes = await request(app).get("/api/v1/geo/coverage?stateCode=TN");
        expect(tnRes.status).toBe(200);
        expect(tnRes.body.districtBreakdown.length).toBeGreaterThanOrEqual(35);
    });
});
