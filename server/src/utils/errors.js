import { ZodError } from "zod";
import { env } from "../config/env.js";
import { recordSecurityEvent } from "../services/securityLogService.js";
import { logger } from "./logger.js";
export class AppError extends Error {
    statusCode;
    code;
    details;
    constructor(statusCode, code, message, details) {
        super(message);
        this.statusCode = statusCode;
        this.code = code;
        this.details = details;
        this.name = "AppError";
    }
}
export function notFoundHandler(req, res) {
    res.status(404).json({
        error: {
            code: "NOT_FOUND",
            message: env.NODE_ENV === "production"
                ? "Resource not found"
                : `Route ${req.method} ${req.path} not found`,
        },
    });
}
export function errorHandler(err, req, res, _next) {
    if (err instanceof AppError) {
        if (err.statusCode === 401 || err.statusCode === 403) {
            recordSecurityEvent({
                eventType: "ACCESS_DENIED",
                severity: "warn",
                summary: `${err.code}: ${err.message}`,
                req,
                statusCode: err.statusCode,
            });
        }
        return res.status(err.statusCode).json({
            error: {
                code: err.code,
                message: err.message,
                ...(env.NODE_ENV === "production" ? {} : { details: err.details }),
                requestId: req.requestId,
            },
        });
    }
    if (err instanceof ZodError) {
        recordSecurityEvent({
            eventType: "VALIDATION_FAILURE",
            severity: "info",
            summary: `Zod validation rejected request on ${req.path}`,
            req,
            statusCode: 400,
        });
        return res.status(400).json({
            error: {
                code: "VALIDATION_ERROR",
                message: "Invalid request payload",
                ...(env.NODE_ENV === "production" ? {} : { details: err.flatten() }),
                requestId: req.requestId,
            },
        });
    }
    logger.error({ err, requestId: req.requestId }, "Unhandled server error");
    return res.status(500).json({
        error: {
            code: "INTERNAL_ERROR",
            message: "An unexpected error occurred",
            requestId: req.requestId,
        },
    });
}
