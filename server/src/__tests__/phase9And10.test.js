import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "@jest/globals";
import { createApp } from "../app.js";
import { connectMongo, disconnectMongo } from "../db/mongo.js";
import { PlaceModel } from "../models/Place.js";
import { UserModel } from "../models/User.js";
import { seedIndiaGeography } from "../services/geoService.js";
import { seedCostRateTables } from "../services/costEngineService.js";
import { runNationwideImport } from "../services/nationwideImportService.js";
describe("Phases 9 & 10: Wishlist, Moderated Reviews, Share/PDF/ICS, Admin CMS & Analytics", () => {
    const app = createApp();
    let userToken = "";
    let adminToken = "";
    let placeId = "";
    beforeAll(async () => {
        await connectMongo();
        await seedIndiaGeography();
        await seedCostRateTables();
        await runNationwideImport({ maxPerTier: 120 });
        const regUser = await request(app).post("/api/v1/auth/register").send({
            name: "Kavya Traveler",
            email: "kavya@bharatyatra.example",
            password: "Password123",
        });
        expect(regUser.status).toBe(201);
        userToken = regUser.body.accessToken;
        const regAdmin = await request(app).post("/api/v1/auth/register").send({
            name: "Admin Lead",
            email: "cmsadmin@bharatyatra.example",
            password: "Password123",
        });
        expect(regAdmin.status).toBe(201);
        await UserModel.updateOne({ email: "cmsadmin@bharatyatra.example" }, { $set: { role: "admin" } });
        const adminLogin = await request(app).post("/api/v1/auth/login").send({
            email: "cmsadmin@bharatyatra.example",
            password: "Password123",
        });
        adminToken = adminLogin.body.accessToken;
        const samplePlace = await PlaceModel.findOne().lean();
        placeId = samplePlace._id.toString();
    }, 60_000);
    afterAll(async () => {
        await disconnectMongo();
    });
    it("supports wishlist, moderated reviews, trip sharing, PDF & .ics export", async () => {
        // Wishlist
        const addWish = await request(app)
            .post(`/api/v1/users/me/wishlist/${placeId}`)
            .set("Authorization", `Bearer ${userToken}`);
        expect(addWish.status).toBe(201);
        const listWish = await request(app)
            .get("/api/v1/users/me/wishlist")
            .set("Authorization", `Bearer ${userToken}`);
        expect(listWish.status).toBe(200);
        expect(listWish.body.items.length).toBe(1);
        // Submit review (pending) -> admin approves -> public sees it
        const revRes = await request(app)
            .post(`/api/v1/places/${placeId}/reviews`)
            .set("Authorization", `Bearer ${userToken}`)
            .send({ rating: 5, comment: "Clean walkways and early morning entry was serene." });
        expect(revRes.status).toBe(201);
        expect(revRes.body.review.status).toBe("pending");
        const publicBefore = await request(app).get(`/api/v1/places/${placeId}/reviews`);
        expect(publicBefore.body.items.length).toBe(0);
        const modRes = await request(app)
            .patch(`/api/v1/admin/reviews/${revRes.body.review._id}`)
            .set("Authorization", `Bearer ${adminToken}`)
            .send({ status: "approved" });
        expect(modRes.status).toBe(200);
        const publicAfter = await request(app).get(`/api/v1/places/${placeId}/reviews`);
        expect(publicAfter.body.items.length).toBe(1);
        // Generate trip -> share -> PDF -> ICS
        const gen = await request(app)
            .post("/api/v1/trips/generate")
            .set("Authorization", `Bearer ${userToken}`)
            .send({
            stateCode: "TN",
            originCity: "Chennai",
            days: 2,
            adults: 2,
            travelStyle: "mid",
            season: "shoulder",
            intercityMode: "train_3ac",
            theme: "heritage",
        });
        expect(gen.status).toBe(201);
        const tripId = gen.body.trip._id;
        const share = await request(app)
            .post(`/api/v1/trips/${tripId}/share`)
            .set("Authorization", `Bearer ${userToken}`);
        expect(share.status).toBe(200);
        const shareSlug = share.body.shareSlug;
        const pubTrip = await request(app).get(`/api/v1/trips/share/${shareSlug}`);
        expect(pubTrip.status).toBe(200);
        const pdf = await request(app).get(`/api/v1/trips/${tripId}/export/pdf`);
        expect(pdf.status).toBe(200);
        expect(pdf.headers["content-type"]).toContain("application/pdf");
        const ics = await request(app).get(`/api/v1/trips/${tripId}/export/ics`);
        expect(ics.status).toBe(200);
        expect(ics.text).toContain("BEGIN:VCALENDAR");
    });
    it("supports admin analytics, AI cost monitor, curated-trip builder, and feature flags", async () => {
        const analytics = await request(app)
            .get("/api/v1/admin/analytics")
            .set("Authorization", `Bearer ${adminToken}`);
        expect(analytics.status).toBe(200);
        expect(analytics.body.placesTotal).toBeGreaterThan(20);
        const aiCosts = await request(app)
            .get("/api/v1/admin/ai-costs")
            .set("Authorization", `Bearer ${adminToken}`);
        expect(aiCosts.status).toBe(200);
        expect(aiCosts.body.summary).toBeDefined();
        const curated = await request(app)
            .post("/api/v1/admin/curated-trips")
            .set("Authorization", `Bearer ${adminToken}`)
            .send({
            title: "Tamil Nadu Heritage Weekend",
            stateCode: "TN",
            durationBucket: "weekend",
            daysCount: 2,
            theme: "heritage",
            summary: "Curated coastal temple and heritage circuit across Tamil Nadu.",
            placeIds: [placeId],
        });
        expect(curated.status).toBe(201);
        const settingsPatch = await request(app)
            .patch("/api/v1/admin/settings")
            .set("Authorization", `Bearer ${adminToken}`)
            .send({ userDailyGenCap: 15, featureFlags: { enableLiveWeather: true } });
        expect(settingsPatch.status).toBe(200);
        expect(settingsPatch.body.settings.userDailyGenCap).toBe(15);
    });
});
