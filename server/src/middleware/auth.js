import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { UserModel } from "../models/User.js";
import { recordSecurityEvent } from "../services/securityLogService.js";
import { AppError } from "../utils/errors.js";
export function verifyAccessToken(token) {
    const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET, {
        algorithms: ["HS256"],
    });
    return {
        userId: decoded.sub,
        email: decoded.email,
        role: decoded.role,
    };
}
export async function optionalAuth(req, _res, next) {
    const header = req.headers.authorization;
    if (header?.startsWith("Bearer ")) {
        try {
            const ctx = verifyAccessToken(header.slice(7));
            const user = await UserModel.findById(ctx.userId).select("status role email").lean();
            if (user && user.status === "active") {
                req.authUser = { userId: ctx.userId, email: user.email, role: user.role };
            }
        }
        catch {
            // Invalid or expired optional token leaves req.authUser undefined
        }
    }
    next();
}
export async function requireAuth(req, _res, next) {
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
    }
    catch (err) {
        if (err instanceof AppError)
            return next(err);
        next(new AppError(401, "INVALID_TOKEN", "Invalid or expired access token"));
    }
}
export function requireRole(...roles) {
    return (req, _res, next) => {
        if (!req.authUser) {
            return next(new AppError(401, "UNAUTHORIZED", "Authentication required"));
        }
        if (!roles.includes(req.authUser.role)) {
            recordSecurityEvent({
                eventType: "ACCESS_DENIED",
                severity: "warn",
                summary: `RBAC denial for role ${req.authUser.role} requiring [${roles.join(", ")}]`,
                req,
                statusCode: 403,
            });
            return next(new AppError(403, "FORBIDDEN", `Requires one of roles: ${roles.join(", ")}`));
        }
        next();
    };
}
