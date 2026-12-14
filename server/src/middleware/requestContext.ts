import crypto from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import { env } from "../config/env.js";

declare module "express-serve-static-core" {
  interface Request {
    requestId?: string;
  }
}

export function requestIdMiddleware(req: Request, res: Response, next: NextFunction) {
  const incoming = req.headers["x-request-id"];
  const requestId =
    typeof incoming === "string" && /^[a-zA-Z0-9_-]{8,64}$/.test(incoming)
      ? incoming
      : crypto.randomUUID();
  req.requestId = requestId;
  res.setHeader("X-Request-Id", requestId);
  next();
}

export function enforceHttpsInProd(req: Request, res: Response, next: NextFunction) {
  if (env.NODE_ENV === "production") {
    const proto = req.get("x-forwarded-proto");
    if (proto && proto !== "https") {
      const host = req.get("host");
      if (host) {
        return res.redirect(301, `https://${host}${req.originalUrl}`);
      }
    }
  }
  next();
}

const BLOCKED_EXPOSURE_PATTERNS = [
  /^\/\.env/i,
  /^\/\.git/i,
  /\.map$/i,
  /\/(backups?|dump|db\.sqlite|logs?)\b/i,
];

export function blockExposedFilesMiddleware(req: Request, res: Response, next: NextFunction) {
  if (BLOCKED_EXPOSURE_PATTERNS.some((re) => re.test(req.path))) {
    return res.status(404).json({
      error: { code: "NOT_FOUND", message: "Not found" },
    });
  }
  next();
}
