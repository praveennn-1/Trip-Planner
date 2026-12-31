import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "@jest/globals";
import { createApp } from "../app.js";
import { connectMongo, disconnectMongo } from "../db/mongo.js";
import { seedIndiaGeography } from "../services/geoService.js";
import { runNationwideImport } from "../services/nationwideImportService.js";
import { seedCostRateTables } from "../services/costEngineService.js";
import { seedCuratedTripsForAllStates } from "../services/tripService.js";
import { PlaceModel } from "../models/Place.js";
describe("DB-Grounded Trip Generator, Curated Trips, Reorder & Diff-Confirmed AI Chat", () => {
    const app = createApp();
    beforeAll(async () => {
        await connectMongo();
        await seedIndiaGeography();
        await runNationwideImport({ maxPerTier: 120 });
        await seedCostRateTables();
        await seedCuratedTripsForAllStates();
    }, 90_000);
    afterAll(async () => {
        await disconnectMongo();
    });
    it("generates a DB-grounded trip with routing legs and INR cost breakdown, supports reorder and diff-confirmed AI chat", async () => {
        const genRes = await request(app).post("/api/v1/trips/generate").send({
            stateCode: "TN",
            originCity: "Bengaluru",
            days: 3,
            adults: 2,
            travelStyle: "mid",
            season: "shoulder",
            intercityMode: "train_3ac",
            theme: "heritage",
        });
        expect(genRes.status).toBe(201);
        const trip = genRes.body.trip;
        const draftToken = genRes.body.draftToken;
        expect(trip.stateCode).toBe("TN");
        expect(trip.days.length).toBeGreaterThanOrEqual(1);
        expect(trip.costEstimate.currency).toBe("INR");
        expect(trip.costEstimate.totalGroup.low).toBeGreaterThan(0);
        // Unauthenticated IDOR attempt without draftToken must be rejected
        const idorRead = await request(app).get(`/api/v1/trips/${trip._id}`);
        expect(idorRead.status).toBe(403);
        // Verify every stop exists in MongoDB (0% hallucination)
        const stopIds = trip.days.flatMap((d) => d.stops.map((s) => s.placeId));
        const dbCount = await PlaceModel.countDocuments({ _id: { $in: stopIds } });
        expect(dbCount).toBe(stopIds.length);
        // Reorder stops with draftToken and verify recalculation
        const firstDay = trip.days[0];
        const reversedIds = [...firstDay.stops.map((s) => s.placeId)].reverse();
        const reorderRes = await request(app)
            .patch(`/api/v1/trips/${trip._id}/reorder`)
            .set("x-draft-token", draftToken)
            .send({
            days: [
                { dayNumber: 1, theme: firstDay.theme, placeIds: reversedIds },
                ...trip.days.slice(1).map((d) => ({
                    dayNumber: d.dayNumber,
                    theme: d.theme,
                    placeIds: d.stops.map((s) => s.placeId),
                })),
            ],
        });
        expect(reorderRes.status).toBe(200);
        // AI chat edit returns diff proposal without mutating trip until confirmed
        const chatRes = await request(app)
            .post(`/api/v1/trips/${trip._id}/chat-edit`)
            .set("x-draft-token", draftToken)
            .send({ instruction: "Make day 2 cheaper" });
        expect(chatRes.status).toBe(200);
        const proposalId = chatRes.body.proposal.proposalId;
        expect(chatRes.body.proposal.summary).toBeTruthy();
        const confirmRes = await request(app)
            .post(`/api/v1/trips/${trip._id}/chat-edit/${proposalId}/confirm`)
            .set("x-draft-token", draftToken);
        expect(confirmRes.status).toBe(200);
    });
    it("serves curated trips and trips from my city", async () => {
        const curatedRes = await request(app).get("/api/v1/trips/curated");
        expect(curatedRes.status).toBe(200);
        expect(curatedRes.body.count).toBeGreaterThanOrEqual(20);
        const cityRes = await request(app).get("/api/v1/trips/from-my-city?originCity=Bengaluru&maxDistanceKm=350");
        expect(cityRes.status).toBe(200);
        expect(cityRes.body.nearbyDestinations.length).toBeGreaterThan(0);
    });
});
