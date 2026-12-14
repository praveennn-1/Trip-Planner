import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import type { UserRole } from "@bharatyatra/shared";
import { env } from "../config/env.js";
import { UserModel } from "../models/User.js";
import { AppError } from "../utils/errors.js";

export interface AuthUserContext {
  userId: string;
  email: string;
  role: UserRole;
}

declare module "express-serve-static-core" {
  interface Request {
    authUser?: AuthUserContext;
  }
}

export function verifyAccessToken(token: string): AuthUserContext {
  const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET) as {
    sub: string;
    email: string;
    role: UserRole;
  };
  return {
    userId: decoded.sub,
    email: decoded.email,
    role: decoded.role,
  };
}

export async function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (header?.startsWith("Bearer ")) {
    try {
      req.authUser = verifyAccessToken(header.slice(7));
    } catch {
      // Ignore invalid optional token
    }
  }
  next();
}

export async function requireAuth(req: Request, _res: Response, next: NextFunction) {
  try {
    const header = req.headers.authorization;
    if (!header?.startsWith("Bearer ")) {
      throw new AppError(401, "UNAUTHORIZED", "Authentication required");
    }
    const ctx = verifyAccessToken(header.slice(7));
    const user = await UserModel.findById(ctx.userId).select("status role email").lean();
    if (!user || user.status !== "active") {
      throw new AppError(401, "ACCOUNT_INACTIVE", "Account is inactive or missing");
    }
    req.authUser = {
      userId: ctx.userId,
      email: user.email,
      role: user.role,
    };
    next();
  } catch (err) {
    if (err instanceof AppError) return next(err);
    next(new AppError(401, "INVALID_TOKEN", "Invalid or expired access token"));
  }
}

export function requireRole(...roles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.authUser) {
      return next(new AppError(401, "UNAUTHORIZED", "Authentication required"));
    }
    if (!roles.includes(req.authUser.role)) {
      return next(
        new AppError(
          403,
          "FORBIDDEN",
          `Requires one of roles: ${roles.join(", ")}`,
        ),
      );
    }
    next();
  };
}
