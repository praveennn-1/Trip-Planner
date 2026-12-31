import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "@jest/globals";
import { createApp } from "../app.js";
import { connectMongo, disconnectMongo } from "../db/mongo.js";
import { UserModel } from "../models/User.js";
describe("Auth, Refresh Rotation, CSRF, RBAC & GDPR", () => {
    const app = createApp();
    beforeAll(async () => {
        await connectMongo();
    });
    afterAll(async () => {
        await disconnectMongo();
    });
    it("registers, logs in, issues/reuses CSRF cookie, rotates refresh tokens, detects reuse, and enforces CSRF", async () => {
        const agent = request.agent(app);
        const csrfInit = await agent.get("/api/v1/auth/csrf");
        expect(csrfInit.status).toBe(200);
        expect(typeof csrfInit.body.csrfToken).toBe("string");
        expect(csrfInit.body.csrfToken.length).toBeGreaterThanOrEqual(16);
        const reg = await agent.post("/api/v1/auth/register").send({
            name: "Aarav Sharma",
            email: "aarav@bharatyatra.example",
            password: "Password123",
            language: "hi",
            homeCity: "Jaipur",
        });
        expect(reg.status).toBe(201);
        expect(reg.body.user.role).toBe("user");
        expect(reg.body.user.preferences.language).toBe("hi");
        expect(reg.body.accessToken).toBeTruthy();
        const csrf1 = reg.body.csrfToken;
        const cookies1 = reg.headers["set-cookie"];
        // Refresh without CSRF fails
        const noCsrf = await agent.post("/api/v1/auth/refresh");
        expect(noCsrf.status).toBe(403);
        // Refresh with CSRF succeeds and rotates token
        const refreshed = await agent
            .post("/api/v1/auth/refresh")
            .set("x-csrf-token", csrf1);
        expect(refreshed.status).toBe(200);
        expect(refreshed.body.accessToken).toBeTruthy();
        // Reusing old refresh cookie triggers family revocation
        const reuse = await request(app)
            .post("/api/v1/auth/refresh")
            .set("Cookie", cookies1)
            .set("x-csrf-token", csrf1);
        expect(reuse.status).toBe(401);
        expect(reuse.body.error.code).toBe("REFRESH_REUSE_DETECTED");
    });
    it("enforces user, editor, and admin RBAC and supports GDPR export & deletion", async () => {
        const reg = await request(app).post("/api/v1/auth/register").send({
            name: "Meera Nair",
            email: "meera@bharatyatra.example",
            password: "Password123",
        });
        const userToken = reg.body.accessToken;
        // User cannot access editor or admin routes
        const userEditorRes = await request(app)
            .get("/api/v1/auth/rbac/editor-check")
            .set("Authorization", `Bearer ${userToken}`);
        expect(userEditorRes.status).toBe(403);
        // Promote to editor
        await UserModel.updateOne({ email: "meera@bharatyatra.example" }, { $set: { role: "editor" } });
        const editorRes = await request(app)
            .get("/api/v1/auth/rbac/editor-check")
            .set("Authorization", `Bearer ${userToken}`);
        expect(editorRes.status).toBe(200);
        const editorAdminRes = await request(app)
            .get("/api/v1/auth/rbac/admin-check")
            .set("Authorization", `Bearer ${userToken}`);
        expect(editorAdminRes.status).toBe(403);
        // Update preferences & GDPR export
        const patchRes = await request(app)
            .patch("/api/v1/users/me")
            .set("Authorization", `Bearer ${userToken}`)
            .send({
            preferences: {
                language: "ta",
                homeCity: "Chennai",
                homeCoordinates: [80.2707, 13.0827],
                dietary: "veg",
            },
        });
        expect(patchRes.status).toBe(200);
        expect(patchRes.body.user.preferences.language).toBe("ta");
        const exportRes = await request(app)
            .get("/api/v1/users/me/export")
            .set("Authorization", `Bearer ${userToken}`);
        expect(exportRes.status).toBe(200);
        expect(exportRes.body.account.email).toBe("meera@bharatyatra.example");
        const delRes = await request(app)
            .delete("/api/v1/users/me")
            .set("Authorization", `Bearer ${userToken}`);
        expect(delRes.status).toBe(200);
        expect(delRes.body.deleted).toBe(true);
    });
});
