import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "@jest/globals";
import { createApp } from "../app.js";
import { connectMongo, disconnectMongo } from "../db/mongo.js";
import { seedIndiaGeography } from "../services/geoService.js";
import { UserModel } from "../models/User.js";
describe("India Geography Backbone (28 States, 8 UTs, ~800 Editable Districts)", () => {
    const app = createApp();
    beforeAll(async () => {
        await connectMongo();
        await seedIndiaGeography();
    }, 60_000);
    afterAll(async () => {
        await disconnectMongo();
    });
    it("serves all 28 states and 8 UTs with dynamic district counts and legal review flag", async () => {
        const res = await request(app).get("/api/v1/geo/states");
        expect(res.status).toBe(200);
        expect(res.body.totalStatesAndUts).toBe(36);
        expect(res.body.totalActiveDistricts).toBeGreaterThanOrEqual(780);
        const states = res.body.items.filter((s) => s.kind === "state");
        const uts = res.body.items.filter((s) => s.kind === "union_territory");
        expect(states.length).toBe(28);
        expect(uts.length).toBe(8);
        expect(res.body.items[0].boundaryProvenance.legalReviewStatus).toBe("pending_review");
    });
    it("validates Indian coordinates via 2dsphere polygon intersection and rejects foreign points", async () => {
        const chennai = await request(app)
            .post("/api/v1/geo/validate-point")
            .send({ lng: 80.2707, lat: 13.0827 });
        expect(chennai.status).toBe(200);
        expect(chennai.body.validIndiaPoint).toBe(true);
        expect(chennai.body.state.code).toBe("TN");
        const kyoto = await request(app)
            .post("/api/v1/geo/validate-point")
            .send({ lng: 135.7681, lat: 35.0116 });
        expect(kyoto.status).toBe(200);
        expect(kyoto.body.validIndiaPoint).toBe(false);
        expect(kyoto.body.state).toBeNull();
    });
    it("models districts as editable data for editors/admins", async () => {
        const reg = await request(app).post("/api/v1/auth/register").send({
            name: "Geo Editor",
            email: "geoeditor@bharatyatra.example",
            password: "Password123",
        });
        await UserModel.updateOne({ email: "geoeditor@bharatyatra.example" }, { $set: { role: "editor" } });
        const token = reg.body.accessToken;
        const created = await request(app)
            .post("/api/v1/geo/districts")
            .set("Authorization", `Bearer ${token}`)
            .send({
            stateCode: "TN",
            nameEn: "Mayiladuthurai Test Split",
            slug: "mayiladuthurai-test-split",
            cityTier: "tier3",
            centroid: [79.652, 11.103],
        });
        expect(created.status).toBe(201);
        expect(created.body.district.stateCode).toBe("TN");
        const updated = await request(app)
            .patch(`/api/v1/geo/districts/${created.body.district._id}`)
            .set("Authorization", `Bearer ${token}`)
            .send({ cityTier: "tier2", status: "split_archived" });
        expect(updated.status).toBe(200);
        expect(updated.body.district.status).toBe("split_archived");
    });
});
