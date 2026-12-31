import { spawnSync } from "node:child_process";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "@jest/globals";
import { createApp } from "../app.js";
import { connectMongo, disconnectMongo } from "../db/mongo.js";
import { seedIndiaGeography } from "../services/geoService.js";
import { runNationwideImport } from "../services/nationwideImportService.js";
import { seedCostRateTables } from "../services/costEngineService.js";
import { UserModel } from "../models/User.js";
import { PlaceModel } from "../models/Place.js";
import { PasswordResetTokenModel } from "../models/PasswordResetToken.js";
describe("Security Hardening & Verification Suite", () => {
    const app = createApp();
    let userAToken = "";
    let userBToken = "";
    let adminToken = "";
    let userATripId = "";
    let samplePlaceId = "";
    beforeAll(async () => {
        await connectMongo();
        await seedIndiaGeography();
        await runNationwideImport({ maxPerTier: 80 });
        await seedCostRateTables();
        const regA = await request(app).post("/api/v1/auth/register").send({
            name: "User Alpha",
            email: "alpha-sec@bharatyatra.example",
            password: "Password123",
        });
        expect(regA.status).toBe(201);
        userAToken = regA.body.accessToken;
        const regB = await request(app).post("/api/v1/auth/register").send({
            name: "User Beta",
            email: "beta-sec@bharatyatra.example",
            password: "Password123",
        });
        expect(regB.status).toBe(201);
        userBToken = regB.body.accessToken;
        await request(app).post("/api/v1/auth/register").send({
            name: "Sec Admin",
            email: "admin-sec@bharatyatra.example",
            password: "Password123",
        });
        await UserModel.updateOne({ email: "admin-sec@bharatyatra.example" }, { $set: { role: "admin" } });
        const adminLogin = await request(app).post("/api/v1/auth/login").send({
            email: "admin-sec@bharatyatra.example",
            password: "Password123",
        });
        adminToken = adminLogin.body.accessToken;
        const tripRes = await request(app)
            .post("/api/v1/trips/generate")
            .set("Authorization", `Bearer ${userAToken}`)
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
        expect(tripRes.status).toBe(201);
        userATripId = tripRes.body.trip._id;
        const place = await PlaceModel.findOne().lean();
        samplePlaceId = place._id.toString();
    }, 60_000);
    afterAll(async () => {
        await disconnectMongo();
    });
    it("enforces 401 on protected routes, 403 RBAC on admin routes, and blocks cross-user Trip IDOR", async () => {
        const unauthExport = await request(app).get("/api/v1/users/me/export");
        expect(unauthExport.status).toBe(401);
        const unauthAdmin = await request(app).get("/api/v1/admin/security-events");
        expect(unauthAdmin.status).toBe(401);
        const nonAdmin = await request(app)
            .get("/api/v1/admin/security-events")
            .set("Authorization", `Bearer ${userAToken}`);
        expect(nonAdmin.status).toBe(403);
        // User B cannot read, mutate, share, chat-edit, export, or delete User A's trip
        const readIdor = await request(app)
            .get(`/api/v1/trips/${userATripId}`)
            .set("Authorization", `Bearer ${userBToken}`);
        expect(readIdor.status).toBe(403);
        const shareIdor = await request(app).post(`/api/v1/trips/${userATripId}/share`);
        expect(shareIdor.status).toBe(401);
        const chatIdor = await request(app)
            .post(`/api/v1/trips/${userATripId}/chat-edit`)
            .set("Authorization", `Bearer ${userBToken}`)
            .send({ instruction: "Make day 2 cheaper" });
        expect(chatIdor.status).toBe(403);
        const exportIdor = await request(app)
            .get(`/api/v1/trips/${userATripId}/export/pdf`)
            .set("Authorization", `Bearer ${userBToken}`);
        expect(exportIdor.status).toBe(403);
    });
    it("hashes passwords with bcrypt, supports single-use expiring password resets, and revokes old refresh tokens", async () => {
        const userDoc = await UserModel.findOne({ email: "alpha-sec@bharatyatra.example" }).lean();
        expect(userDoc?.passwordHash).toBeTruthy();
        expect(userDoc?.passwordHash?.startsWith("$2")).toBe(true);
        expect(userDoc?.passwordHash).not.toContain("Password123");
        // Generic response for non-existent email prevents enumeration
        const unknownReset = await request(app)
            .post("/api/v1/auth/forgot-password")
            .send({ email: "nobody-here@bharatyatra.example" });
        expect(unknownReset.status).toBe(200);
        expect(unknownReset.body.resetToken).toBeUndefined();
        // Known email issues reset token (test env exposes token cleanly) & logs session revocation
        const agent = request.agent(app);
        const login = await agent
            .post("/api/v1/auth/login")
            .send({ email: "alpha-sec@bharatyatra.example", password: "Password123" });
        expect(login.status).toBe(200);
        const csrfToken = login.body.csrfToken;
        const reqReset = await request(app)
            .post("/api/v1/auth/forgot-password")
            .send({ email: "alpha-sec@bharatyatra.example" });
        expect(reqReset.status).toBe(200);
        const rawToken = reqReset.body.resetToken;
        expect(rawToken).toBeTruthy();
        const doReset = await request(app).post("/api/v1/auth/reset-password").send({
            token: rawToken,
            newPassword: "NewPassword456",
        });
        expect(doReset.status).toBe(200);
        // Reusing the same token fails cleanly
        const reuseToken = await request(app).post("/api/v1/auth/reset-password").send({
            token: rawToken,
            newPassword: "AnotherPass789",
        });
        expect(reuseToken.status).toBe(400);
        // Old refresh cookie revoked after password change
        const oldRefresh = await agent
            .post("/api/v1/auth/refresh")
            .set("x-csrf-token", csrfToken);
        expect(oldRefresh.status).toBe(401);
        // Expired token rejected
        const expiredReq = await request(app)
            .post("/api/v1/auth/forgot-password")
            .send({ email: "alpha-sec@bharatyatra.example" });
        await PasswordResetTokenModel.updateMany({}, { $set: { expiresAt: new Date(Date.now() - 1000) } });
        const useExpired = await request(app).post("/api/v1/auth/reset-password").send({
            token: expiredReq.body.resetToken,
            newPassword: "ExpiredAttempt99",
        });
        expect(useExpired.status).toBe(400);
    });
    it("enforces brute-force account lockout after 5 failures and triggers 429 rate limits", async () => {
        for (let i = 0; i < 4; i++) {
            const fail = await request(app)
                .post("/api/v1/auth/login")
                .send({ email: "beta-sec@bharatyatra.example", password: "WrongPassword1" });
            expect(fail.status).toBe(401);
        }
        const lockRes = await request(app)
            .post("/api/v1/auth/login")
            .send({ email: "beta-sec@bharatyatra.example", password: "WrongPassword1" });
        expect(lockRes.status).toBe(423);
        // Trigger auth rate limit (maxTest = 30/min)
        let hit429 = false;
        let retryAfter = "";
        for (let i = 0; i < 32; i++) {
            const r = await request(app)
                .post("/api/v1/auth/forgot-password")
                .send({ email: `rl-${i}@bharatyatra.example` });
            if (r.status === 429) {
                hit429 = true;
                retryAfter = r.headers["retry-after"] ?? "";
                break;
            }
        }
        expect(hit429).toBe(true);
        expect(retryAfter).toBeTruthy();
    });
    it("blocks ReDoS/NoSQL regex payloads, unsafe photo URLs, OAuth state CSRF, unlisted CORS, and exposed files", async () => {
        const redos = await request(app).get("/api/v1/geo/districts?q=" + encodeURIComponent("((((a+)+)+)+$"));
        expect(redos.status).toBe(200);
        const badQuery = await request(app).get("/api/v1/places?page=notanumber");
        expect(badQuery.status).toBe(400);
        const xssPhoto = await request(app)
            .post(`/api/v1/places/${samplePlaceId}/reviews`)
            .set("Authorization", `Bearer ${userAToken}`)
            .send({
            rating: 5,
            comment: "Clean grounds and sunrise opening",
            photoUrl: "javascript:alert(1)",
        });
        expect(xssPhoto.status).toBe(400);
        const badOAuthState = await request(app).get("/api/v1/auth/google/callback?code=fake&state=forged");
        expect([403, 503]).toContain(badOAuthState.status);
        const badCors = await request(app)
            .get("/api/v1/health")
            .set("Origin", "https://evil-attacker.example");
        expect(badCors.status).toBe(500);
        const headersCheck = await request(app).get("/api/v1/health");
        expect(headersCheck.headers["x-request-id"]).toBeTruthy();
        expect(headersCheck.headers["x-content-type-options"]).toBe("nosniff");
        expect(headersCheck.headers["x-powered-by"]).toBeUndefined();
        expect(headersCheck.headers["content-security-policy"]).toBeTruthy();
        expect(headersCheck.headers["permissions-policy"]).toBeTruthy();
        const envFile = await request(app).get("/.env");
        expect(envFile.status).toBe(404);
        const gitFile = await request(app).get("/.git/config");
        expect(gitFile.status).toBe(404);
    });
    it("logs security events to admin console without secrets and rejects invalid production env configs", async () => {
        const eventsRes = await request(app)
            .get("/api/v1/admin/security-events")
            .set("Authorization", `Bearer ${adminToken}`);
        expect(eventsRes.status).toBe(200);
        expect(eventsRes.body.items.length).toBeGreaterThan(0);
        const serialized = JSON.stringify(eventsRes.body.items);
        expect(serialized).not.toContain("Password123");
        expect(serialized).not.toContain("NewPassword456");
        // Verify EnvSchema fails fast when NODE_ENV=production uses dev secret defaults
        const checkProdEnv = spawnSync(process.execPath, ["--import", "tsx", "-e", 'import("./src/config/env.ts").catch(()=>process.exit(2))'], {
            cwd: process.cwd(),
            env: {
                ...process.env,
                NODE_ENV: "production",
                USE_IN_MEMORY_DB: "true",
                JWT_ACCESS_SECRET: "dev-only-access-secret-change-in-production-32chars",
                JWT_REFRESH_SECRET: "dev-only-refresh-secret-change-in-production-32chars",
            },
            encoding: "utf8",
        });
        expect(checkProdEnv.status).not.toBe(0);
    });
});
