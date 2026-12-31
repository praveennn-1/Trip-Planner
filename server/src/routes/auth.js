import crypto from "node:crypto";
import { Router } from "express";
import { z } from "zod";
import { LoginInputSchema, RegisterInputSchema } from "@bharatyatra/shared";
import { env } from "../config/env.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { CSRF_COOKIE_NAME, issueCsrfCookie, requireCsrf } from "../middleware/csrf.js";
import { REFRESH_COOKIE_NAME, authenticateLocalUser, issueSessionTokens, registerLocalUser, requestPasswordReset, resetPasswordWithToken, revokeRefreshToken, rotateRefreshToken, sanitizeUser, upsertGoogleUser, } from "../services/authService.js";
import { UserModel } from "../models/User.js";
import { AppError } from "../utils/errors.js";
export const authRouter = Router();
authRouter.get("/csrf", (req, res) => {
    const existing = req.cookies?.[CSRF_COOKIE_NAME];
    const csrfToken = typeof existing === "string" && existing.length >= 16
        ? existing
        : issueCsrfCookie(res);
    res.json({ csrfToken });
});
authRouter.post("/register", async (req, res, next) => {
    try {
        const input = RegisterInputSchema.parse(req.body);
        const user = await registerLocalUser(input);
        const { accessToken, csrfToken } = await issueSessionTokens(user, res, req.get("user-agent") ?? "unknown");
        res.status(201).json({
            user: sanitizeUser(user),
            accessToken,
            csrfToken,
        });
    }
    catch (err) {
        next(err);
    }
});
authRouter.post("/login", async (req, res, next) => {
    try {
        const input = LoginInputSchema.parse(req.body);
        const user = await authenticateLocalUser(input.email, input.password);
        const { accessToken, csrfToken } = await issueSessionTokens(user, res, req.get("user-agent") ?? "unknown");
        res.json({
            user: sanitizeUser(user),
            accessToken,
            csrfToken,
        });
    }
    catch (err) {
        next(err);
    }
});
authRouter.post("/refresh", requireCsrf, async (req, res, next) => {
    try {
        const rawRefresh = req.cookies?.[REFRESH_COOKIE_NAME];
        if (typeof rawRefresh !== "string" || !rawRefresh) {
            throw new AppError(401, "MISSING_REFRESH", "Refresh cookie missing");
        }
        const { user, accessToken, csrfToken } = await rotateRefreshToken(rawRefresh, res, req.get("user-agent") ?? "unknown");
        res.json({
            user: sanitizeUser(user),
            accessToken,
            csrfToken,
        });
    }
    catch (err) {
        next(err);
    }
});
authRouter.post("/logout", requireCsrf, async (req, res, next) => {
    try {
        const rawRefresh = req.cookies?.[REFRESH_COOKIE_NAME];
        await revokeRefreshToken(typeof rawRefresh === "string" ? rawRefresh : undefined, res);
        res.json({ ok: true });
    }
    catch (err) {
        next(err);
    }
});
authRouter.get("/me", requireAuth, async (req, res, next) => {
    try {
        const user = await UserModel.findById(req.authUser.userId);
        if (!user)
            throw new AppError(404, "USER_NOT_FOUND", "User not found");
        res.json({ user: sanitizeUser(user) });
    }
    catch (err) {
        next(err);
    }
});
authRouter.get("/rbac/editor-check", requireAuth, requireRole("editor", "admin"), (req, res) => {
    res.json({ ok: true, role: req.authUser.role });
});
authRouter.get("/rbac/admin-check", requireAuth, requireRole("admin"), (req, res) => {
    res.json({ ok: true, role: req.authUser.role });
});
const PasswordResetRequestSchema = z
    .object({
    email: z.string().trim().email().toLowerCase(),
})
    .strict();
const PasswordResetConfirmSchema = z
    .object({
    token: z.string().min(32).max(128),
    newPassword: z
        .string()
        .min(8)
        .max(128)
        .regex(/[A-Z]/, "Must include an uppercase letter")
        .regex(/[a-z]/, "Must include a lowercase letter")
        .regex(/[0-9]/, "Must include a number"),
})
    .strict();
authRouter.post("/forgot-password", async (req, res, next) => {
    try {
        const { email } = PasswordResetRequestSchema.parse(req.body);
        const rawToken = await requestPasswordReset(email);
        res.json({
            ok: true,
            message: "If an account exists, password reset instructions have been sent.",
            ...(env.NODE_ENV === "test" && rawToken ? { resetToken: rawToken } : {}),
        });
    }
    catch (err) {
        next(err);
    }
});
authRouter.post("/reset-password", async (req, res, next) => {
    try {
        const { token, newPassword } = PasswordResetConfirmSchema.parse(req.body);
        await resetPasswordWithToken(token, newPassword);
        res.json({ ok: true, message: "Password updated successfully. Please sign in again." });
    }
    catch (err) {
        next(err);
    }
});
const OAUTH_STATE_COOKIE = "by_oauth_state";
authRouter.get("/google", (_req, res, next) => {
    if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) {
        return next(new AppError(503, "GOOGLE_OAUTH_UNCONFIGURED", "Google OAuth is not configured in this environment"));
    }
    const state = crypto.randomBytes(24).toString("hex");
    res.cookie(OAUTH_STATE_COOKIE, state, {
        httpOnly: true,
        sameSite: "lax",
        secure: env.COOKIE_SECURE,
        path: "/api/v1/auth/google",
        maxAge: 10 * 60 * 1000,
    });
    const params = new URLSearchParams({
        client_id: env.GOOGLE_CLIENT_ID,
        redirect_uri: env.GOOGLE_CALLBACK_URL,
        response_type: "code",
        scope: "openid email profile",
        access_type: "offline",
        prompt: "consent",
        state,
    });
    res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
});
authRouter.get("/google/callback", async (req, res, next) => {
    try {
        if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) {
            throw new AppError(503, "GOOGLE_OAUTH_UNCONFIGURED", "Google OAuth not configured");
        }
        const code = typeof req.query.code === "string" ? req.query.code : "";
        if (!code)
            throw new AppError(400, "MISSING_CODE", "Missing OAuth authorization code");
        const stateParam = typeof req.query.state === "string" ? req.query.state : "";
        const stateCookie = typeof req.cookies?.[OAUTH_STATE_COOKIE] === "string"
            ? req.cookies[OAUTH_STATE_COOKIE]
            : "";
        res.clearCookie(OAUTH_STATE_COOKIE, { path: "/api/v1/auth/google" });
        if (!stateParam ||
            !stateCookie ||
            stateParam.length !== stateCookie.length ||
            !crypto.timingSafeEqual(Buffer.from(stateParam), Buffer.from(stateCookie))) {
            throw new AppError(403, "OAUTH_STATE_INVALID", "Invalid or expired OAuth state parameter");
        }
        const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({
                code,
                client_id: env.GOOGLE_CLIENT_ID,
                client_secret: env.GOOGLE_CLIENT_SECRET,
                redirect_uri: env.GOOGLE_CALLBACK_URL,
                grant_type: "authorization_code",
            }),
        });
        if (!tokenRes.ok) {
            throw new AppError(401, "GOOGLE_TOKEN_FAILED", "Failed to exchange Google OAuth code");
        }
        const tokenJson = (await tokenRes.json());
        if (!tokenJson.access_token) {
            throw new AppError(401, "GOOGLE_TOKEN_MISSING", "Google access token missing");
        }
        const profileRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
            headers: { Authorization: `Bearer ${tokenJson.access_token}` },
        });
        if (!profileRes.ok) {
            throw new AppError(401, "GOOGLE_PROFILE_FAILED", "Failed to fetch Google profile");
        }
        const profile = (await profileRes.json());
        const user = await upsertGoogleUser({
            googleId: profile.sub,
            email: profile.email,
            name: profile.name ?? profile.email.split("@")[0],
            avatarUrl: profile.picture ?? null,
        });
        await issueSessionTokens(user, res, req.get("user-agent") ?? "unknown");
        const origin = env.CLIENT_ORIGIN.split(",")[0].trim();
        res.redirect(`${origin}/account?oauth=success`);
    }
    catch (err) {
        next(err);
    }
});
