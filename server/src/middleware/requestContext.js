import crypto from "node:crypto";
import { env } from "../config/env.js";
export function requestIdMiddleware(req, res, next) {
    const incoming = req.headers["x-request-id"];
    const requestId = typeof incoming === "string" && /^[a-zA-Z0-9_-]{8,64}$/.test(incoming)
        ? incoming
        : crypto.randomUUID();
    req.requestId = requestId;
    res.setHeader("X-Request-Id", requestId);
    next();
}
export function enforceHttpsInProd(req, res, next) {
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
export function blockExposedFilesMiddleware(req, res, next) {
    if (BLOCKED_EXPOSURE_PATTERNS.some((re) => re.test(req.path))) {
        return res.status(404).json({
            error: { code: "NOT_FOUND", message: "Not found" },
        });
    }
    next();
}
