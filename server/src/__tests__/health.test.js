import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "@jest/globals";
import { createApp } from "../app.js";
import { connectMongo, disconnectMongo } from "../db/mongo.js";
describe("System health & config endpoints", () => {
    const app = createApp();
    beforeAll(async () => {
        await connectMongo();
    });
    afterAll(async () => {
        await disconnectMongo();
    });
    it("GET /api/v1/health returns ok with dependency status", async () => {
        const res = await request(app).get("/api/v1/health");
        expect(res.status).toBe(200);
        expect(res.body.status).toBe("ok");
        expect(res.body.service).toBe("BharatYatra");
        expect(res.body.dependencies.mongo).toBe("connected");
    });
    it("GET /api/v1/config returns India-only INR configuration", async () => {
        const res = await request(app).get("/api/v1/config");
        expect(res.status).toBe(200);
        expect(res.body.countryScope).toBe("IN");
        expect(res.body.currency).toBe("INR");
        expect(res.body.supportedLocales).toEqual(["en", "ta", "hi"]);
    });
});
