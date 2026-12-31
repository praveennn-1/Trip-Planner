import crypto from "node:crypto";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { UserModel } from "../models/User.js";
import { RefreshTokenModel } from "../models/RefreshToken.js";
import { PasswordResetTokenModel } from "../models/PasswordResetToken.js";
import { AuditLogModel } from "../models/AuditLog.js";
import { recordSecurityEvent } from "./securityLogService.js";
import { AppError } from "../utils/errors.js";
import { issueCsrfCookie } from "../middleware/csrf.js";
export const REFRESH_COOKIE_NAME = "by_refresh";
const MAX_FAILED_LOGINS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000;
const DUMMY_BCRYPT_HASH = "$2b$10$CwTycUXWue0Thq9StjUM0uJ8u5n3Q4K7y2X1V3uE7u8K6Y9E0r8nK";
function hashToken(raw) {
    return crypto.createHash("sha256").update(raw).digest("hex");
}
export function signAccessToken(user) {
    return jwt.sign({
        sub: user._id.toString(),
        email: user.email,
        role: user.role,
    }, env.JWT_ACCESS_SECRET, {
        algorithm: "HS256",
        expiresIn: env.JWT_ACCESS_EXPIRES_IN,
    });
}
export function sanitizeUser(user) {
    return {
        id: user._id.toString(),
        email: user.email,
        name: user.name,
        avatarUrl: user.avatarUrl,
        role: user.role,
        status: user.status,
        authProviders: user.authProviders,
        preferences: user.preferences,
        wishlistPlaceIds: user.wishlistPlaceIds.map((id) => id.toString()),
        createdAt: user.createdAt,
    };
}
export async function issueSessionTokens(user, res, userAgent, existingFamilyId) {
    const accessToken = signAccessToken(user);
    const rawRefresh = crypto.randomBytes(48).toString("hex");
    const familyId = existingFamilyId ?? crypto.randomUUID();
    const expiresAt = new Date(Date.now() + env.JWT_REFRESH_EXPIRES_DAYS * 24 * 60 * 60 * 1000);
    await RefreshTokenModel.create({
        userId: user._id,
        tokenHash: hashToken(rawRefresh),
        familyId,
        expiresAt,
        userAgent,
    });
    res.cookie(REFRESH_COOKIE_NAME, rawRefresh, {
        httpOnly: true,
        sameSite: "lax",
        secure: env.COOKIE_SECURE,
        path: "/api/v1/auth",
        maxAge: env.JWT_REFRESH_EXPIRES_DAYS * 24 * 60 * 60 * 1000,
    });
    const csrfToken = issueCsrfCookie(res);
    return { accessToken, csrfToken };
}
export async function registerLocalUser(input) {
    const existing = await UserModel.findOne({ email: input.email.toLowerCase() });
    if (existing) {
        throw new AppError(400, "REGISTRATION_UNAVAILABLE", "Unable to complete registration with the provided details");
    }
    const rounds = env.NODE_ENV === "test" ? 4 : 12;
    const passwordHash = await bcrypt.hash(input.password, rounds);
    const user = await UserModel.create({
        name: input.name,
        email: input.email.toLowerCase(),
        passwordHash,
        authProviders: ["local"],
        role: "user",
        preferences: {
            language: input.language ?? "en",
            homeCity: input.homeCity ?? null,
            homeCoordinates: null,
            dietary: "none",
            wheelchairAccessible: false,
        },
    });
    await AuditLogModel.create({
        actorId: user._id,
        actorRole: user.role,
        action: "USER_REGISTERED",
        targetType: "User",
        targetId: user._id.toString(),
    });
    return user;
}
export async function authenticateLocalUser(email, password) {
    const user = await UserModel.findOne({ email: email.toLowerCase() });
    if (!user || !user.passwordHash) {
        // Perform constant-time dummy compare to mitigate user-enumeration timing side-channels
        await bcrypt.compare(password, DUMMY_BCRYPT_HASH);
        recordSecurityEvent({
            eventType: "LOGIN_FAILED",
            severity: "warn",
            email,
            summary: "Failed login attempt for unknown or non-local account",
            statusCode: 401,
        });
        throw new AppError(401, "INVALID_CREDENTIALS", "Invalid email or password");
    }
    if (user.lockUntil && user.lockUntil.getTime() > Date.now()) {
        recordSecurityEvent({
            eventType: "ACCOUNT_LOCKED",
            severity: "warn",
            userId: user._id.toString(),
            email: user.email,
            summary: "Blocked login attempt on temporarily locked account",
            statusCode: 423,
        });
        throw new AppError(423, "ACCOUNT_LOCKED", "Account temporarily locked due to repeated failed attempts");
    }
    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
        user.failedLoginAttempts = (user.failedLoginAttempts ?? 0) + 1;
        if (user.failedLoginAttempts >= MAX_FAILED_LOGINS) {
            user.lockUntil = new Date(Date.now() + LOCK_DURATION_MS);
            recordSecurityEvent({
                eventType: "ACCOUNT_LOCKED",
                severity: "critical",
                userId: user._id.toString(),
                email: user.email,
                summary: `Account locked for 15m after ${user.failedLoginAttempts} consecutive failed logins`,
                statusCode: 423,
            });
        }
        else {
            recordSecurityEvent({
                eventType: "LOGIN_FAILED",
                severity: "warn",
                userId: user._id.toString(),
                email: user.email,
                summary: `Invalid password (${user.failedLoginAttempts}/${MAX_FAILED_LOGINS})`,
                statusCode: 401,
            });
        }
        await user.save();
        if (user.lockUntil && user.lockUntil.getTime() > Date.now()) {
            throw new AppError(423, "ACCOUNT_LOCKED", "Account temporarily locked due to repeated failed attempts");
        }
        throw new AppError(401, "INVALID_CREDENTIALS", "Invalid email or password");
    }
    if (user.status !== "active") {
        throw new AppError(401, "INVALID_CREDENTIALS", "Invalid email or password");
    }
    if (user.failedLoginAttempts > 0 || user.lockUntil) {
        user.failedLoginAttempts = 0;
        user.lockUntil = null;
        await user.save();
    }
    return user;
}
export async function requestPasswordReset(email) {
    const user = await UserModel.findOne({ email: email.toLowerCase(), status: "active" });
    recordSecurityEvent({
        eventType: "PASSWORD_RESET_REQUESTED",
        severity: "info",
        userId: user?._id.toString() ?? null,
        email,
        summary: "Password reset requested",
        statusCode: 200,
    });
    if (!user)
        return null;
    await PasswordResetTokenModel.updateMany({ userId: user._id, usedAt: null }, { $set: { usedAt: new Date() } });
    const rawToken = crypto.randomBytes(32).toString("hex");
    await PasswordResetTokenModel.create({
        userId: user._id,
        tokenHash: hashToken(rawToken),
        expiresAt: new Date(Date.now() + 20 * 60 * 1000),
    });
    return rawToken;
}
export async function resetPasswordWithToken(rawToken, newPassword) {
    const tokenHash = hashToken(rawToken);
    const record = await PasswordResetTokenModel.findOne({ tokenHash });
    if (!record || record.usedAt || record.expiresAt.getTime() < Date.now()) {
        throw new AppError(400, "INVALID_RESET_TOKEN", "Password reset token is invalid or expired");
    }
    const user = await UserModel.findById(record.userId);
    if (!user || user.status !== "active") {
        throw new AppError(400, "INVALID_RESET_TOKEN", "Password reset token is invalid or expired");
    }
    const rounds = env.NODE_ENV === "test" ? 4 : 12;
    user.passwordHash = await bcrypt.hash(newPassword, rounds);
    user.failedLoginAttempts = 0;
    user.lockUntil = null;
    if (!user.authProviders.includes("local"))
        user.authProviders.push("local");
    await user.save();
    record.usedAt = new Date();
    await record.save();
    // Invalidate all active refresh tokens upon password change
    await RefreshTokenModel.updateMany({ userId: user._id, revokedAt: null }, { $set: { revokedAt: new Date() } });
    recordSecurityEvent({
        eventType: "PASSWORD_RESET_COMPLETED",
        severity: "info",
        userId: user._id.toString(),
        email: user.email,
        summary: "Password reset completed and active sessions revoked",
        statusCode: 200,
    });
}
export async function rotateRefreshToken(rawRefresh, res, userAgent) {
    const tokenHash = hashToken(rawRefresh);
    const record = await RefreshTokenModel.findOne({ tokenHash });
    if (!record) {
        throw new AppError(401, "INVALID_REFRESH", "Refresh token not recognized");
    }
    if (record.revokedAt) {
        // Reuse detected: revoke entire token family
        await RefreshTokenModel.updateMany({ familyId: record.familyId, revokedAt: null }, { $set: { revokedAt: new Date() } });
        throw new AppError(401, "REFRESH_REUSE_DETECTED", "Refresh token reuse detected; session family revoked");
    }
    if (record.expiresAt.getTime() < Date.now()) {
        throw new AppError(401, "REFRESH_EXPIRED", "Refresh token expired");
    }
    const user = await UserModel.findById(record.userId);
    if (!user || user.status !== "active") {
        throw new AppError(401, "ACCOUNT_INACTIVE", "Account is inactive");
    }
    record.revokedAt = new Date();
    await record.save();
    const tokens = await issueSessionTokens(user, res, userAgent, record.familyId);
    return { user, ...tokens };
}
export async function revokeRefreshToken(rawRefresh, res) {
    if (rawRefresh) {
        await RefreshTokenModel.updateOne({ tokenHash: hashToken(rawRefresh), revokedAt: null }, { $set: { revokedAt: new Date() } });
    }
    res.clearCookie(REFRESH_COOKIE_NAME, { path: "/api/v1/auth" });
}
export async function upsertGoogleUser(profile) {
    let user = await UserModel.findOne({
        $or: [{ googleId: profile.googleId }, { email: profile.email.toLowerCase() }],
    });
    if (!user) {
        user = await UserModel.create({
            email: profile.email.toLowerCase(),
            name: profile.name,
            avatarUrl: profile.avatarUrl ?? null,
            googleId: profile.googleId,
            authProviders: ["google"],
            role: "user",
        });
    }
    else {
        if (!user.googleId)
            user.googleId = profile.googleId;
        if (!user.authProviders.includes("google"))
            user.authProviders.push("google");
        if (!user.avatarUrl && profile.avatarUrl)
            user.avatarUrl = profile.avatarUrl;
        await user.save();
    }
    if (user.status !== "active") {
        throw new AppError(403, "ACCOUNT_SUSPENDED", "Account is suspended");
    }
    return user;
}
