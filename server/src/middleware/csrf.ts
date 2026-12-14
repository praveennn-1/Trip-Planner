import crypto from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import { env } from "../config/env.js";
import { recordSecurityEvent } from "../services/securityLogService.js";
import { AppError } from "../utils/errors.js";

export const CSRF_COOKIE_NAME = "by_csrf";
export const CSRF_HEADER_NAME = "x-csrf-token";

export function issueCsrfCookie(res: Response): string {
  const token = crypto.randomBytes(24).toString("hex");
  res.cookie(CSRF_COOKIE_NAME, token, {
    httpOnly: false,
    sameSite: "lax",
    secure: env.COOKIE_SECURE,
    path: "/",
    maxAge: env.JWT_REFRESH_EXPIRES_DAYS * 24 * 60 * 60 * 1000,
  });
  return token;
}

export function requireCsrf(req: Request, _res: Response, next: NextFunction) {
  const cookieToken = req.cookies?.[CSRF_COOKIE_NAME];
  const headerToken = req.headers[CSRF_HEADER_NAME];
  if (
    typeof cookieToken !== "string" ||
    typeof headerToken !== "string" ||
    cookieToken.length < 16 ||
    cookieToken !== headerToken
  ) {
    recordSecurityEvent({
      eventType: "CSRF_BLOCKED",
      severity: "warn",
      summary: "Blocked request with invalid or missing CSRF token",
      req,
      statusCode: 403,
    });
    return next(new AppError(403, "CSRF_INVALID", "Invalid or missing CSRF token"));
  }
  next();
}
