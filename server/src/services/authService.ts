import crypto from "node:crypto";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import type { Response } from "express";
import { env } from "../config/env.js";
import { UserModel, type IUser } from "../models/User.js";
import { RefreshTokenModel } from "../models/RefreshToken.js";
import { AuditLogModel } from "../models/AuditLog.js";
import { AppError } from "../utils/errors.js";
import { issueCsrfCookie } from "../middleware/csrf.js";

export const REFRESH_COOKIE_NAME = "by_refresh";

function hashToken(raw: string): string {
  return crypto.createHash("sha256").update(raw).digest("hex");
}

export function signAccessToken(user: Pick<IUser, "_id" | "email" | "role">): string {
  return jwt.sign(
    {
      sub: user._id.toString(),
      email: user.email,
      role: user.role,
    },
    env.JWT_ACCESS_SECRET,
    { expiresIn: env.JWT_ACCESS_EXPIRES_IN as jwt.SignOptions["expiresIn"] },
  );
}

export function sanitizeUser(user: IUser) {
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

export async function issueSessionTokens(
  user: IUser,
  res: Response,
  userAgent: string,
  existingFamilyId?: string,
) {
  const accessToken = signAccessToken(user);
  const rawRefresh = crypto.randomBytes(48).toString("hex");
  const familyId = existingFamilyId ?? crypto.randomUUID();
  const expiresAt = new Date(
    Date.now() + env.JWT_REFRESH_EXPIRES_DAYS * 24 * 60 * 60 * 1000,
  );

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

export async function registerLocalUser(input: {
  name: string;
  email: string;
  password: string;
  language?: "en" | "ta" | "hi";
  homeCity?: string;
}) {
  const existing = await UserModel.findOne({ email: input.email.toLowerCase() });
  if (existing) {
    throw new AppError(409, "EMAIL_EXISTS", "An account with this email already exists");
  }

  const rounds = env.NODE_ENV === "test" ? 4 : 10;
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

export async function authenticateLocalUser(email: string, password: string) {
  const user = await UserModel.findOne({ email: email.toLowerCase() });
  if (!user || !user.passwordHash) {
    throw new AppError(401, "INVALID_CREDENTIALS", "Invalid email or password");
  }
  if (user.status !== "active") {
    throw new AppError(403, "ACCOUNT_SUSPENDED", "Account is suspended");
  }
  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    throw new AppError(401, "INVALID_CREDENTIALS", "Invalid email or password");
  }
  return user;
}

export async function rotateRefreshToken(
  rawRefresh: string,
  res: Response,
  userAgent: string,
) {
  const tokenHash = hashToken(rawRefresh);
  const record = await RefreshTokenModel.findOne({ tokenHash });
  if (!record) {
    throw new AppError(401, "INVALID_REFRESH", "Refresh token not recognized");
  }

  if (record.revokedAt) {
    // Reuse detected: revoke entire token family
    await RefreshTokenModel.updateMany(
      { familyId: record.familyId, revokedAt: null },
      { $set: { revokedAt: new Date() } },
    );
    throw new AppError(
      401,
      "REFRESH_REUSE_DETECTED",
      "Refresh token reuse detected; session family revoked",
    );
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

export async function revokeRefreshToken(rawRefresh: string | undefined, res: Response) {
  if (rawRefresh) {
    await RefreshTokenModel.updateOne(
      { tokenHash: hashToken(rawRefresh), revokedAt: null },
      { $set: { revokedAt: new Date() } },
    );
  }
  res.clearCookie(REFRESH_COOKIE_NAME, { path: "/api/v1/auth" });
}

export async function upsertGoogleUser(profile: {
  googleId: string;
  email: string;
  name: string;
  avatarUrl?: string | null;
}) {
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
  } else {
    if (!user.googleId) user.googleId = profile.googleId;
    if (!user.authProviders.includes("google")) user.authProviders.push("google");
    if (!user.avatarUrl && profile.avatarUrl) user.avatarUrl = profile.avatarUrl;
    await user.save();
  }

  if (user.status !== "active") {
    throw new AppError(403, "ACCOUNT_SUSPENDED", "Account is suspended");
  }
  return user;
}
