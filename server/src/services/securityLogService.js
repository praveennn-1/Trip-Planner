import * as Sentry from "@sentry/node";
import { env } from "../config/env.js";
import { SecurityEventModel } from "../models/SecurityEvent.js";
import { logger } from "../utils/logger.js";
export function maskEmail(email) {
    if (!email)
        return null;
    const [local, domain] = email.split("@");
    if (!domain)
        return `${email.slice(0, 2)}****`;
    return `${local.slice(0, 2)}****@${domain}`;
}
export function recordSecurityEvent(params) {
    const { eventType, severity = "warn", summary, req, userId, email, statusCode } = params;
    const requestId = req?.requestId;
    const ip = req?.ip;
    const method = req?.method;
    const reqPath = req?.path;
    const emailMasked = maskEmail(email);
    const logMethod = severity === "critical" ? logger.error.bind(logger) : logger.warn.bind(logger);
    logMethod({ eventType, requestId, ip, method, path: reqPath, statusCode, emailMasked }, summary);
    if (severity === "critical" && env.SENTRY_DSN) {
        Sentry.captureMessage(`[SECURITY] ${eventType}: ${summary}`, "warning");
    }
    void SecurityEventModel.create({
        eventType,
        severity,
        requestId,
        ip,
        userId: userId ?? req?.authUser?.userId ?? null,
        emailMasked,
        method,
        path: reqPath,
        statusCode,
        summary,
    }).catch(() => undefined);
}
