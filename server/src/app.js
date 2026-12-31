import express from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import { pinoHttp } from "pino-http";
import * as Sentry from "@sentry/node";
import { env } from "./config/env.js";
import { logger } from "./utils/logger.js";
import { blockExposedFilesMiddleware, enforceHttpsInProd, requestIdMiddleware, } from "./middleware/requestContext.js";
import { recordSecurityEvent } from "./services/securityLogService.js";
import { systemRouter } from "./routes/system.js";
import { authRouter } from "./routes/auth.js";
import { usersRouter } from "./routes/users.js";
import { geoRouter } from "./routes/geo.js";
import { placesRouter } from "./routes/places.js";
import { dataPlatformRouter } from "./routes/dataPlatform.js";
import { costRouter } from "./routes/cost.js";
import { festivalsRouter } from "./routes/festivals.js";
import { tripsRouter } from "./routes/trips.js";
import { errorHandler, notFoundHandler } from "./utils/errors.js";
export function createApp() {
    if (env.SENTRY_DSN) {
        Sentry.init({
            dsn: env.SENTRY_DSN,
            environment: env.NODE_ENV,
            tracesSampleRate: 0.1,
        });
    }
    const app = express();
    app.set("trust proxy", 1);
    app.disable("x-powered-by");
    app.use(requestIdMiddleware);
    app.use(enforceHttpsInProd);
    app.use(blockExposedFilesMiddleware);
    app.use(helmet({
        crossOriginResourcePolicy: { policy: "cross-origin" },
        hsts: { maxAge: 31536000, includeSubDomains: true },
        referrerPolicy: { policy: "strict-origin-when-cross-origin" },
        contentSecurityPolicy: {
            directives: {
                defaultSrc: ["'self'"],
                scriptSrc: ["'self'"],
                imgSrc: ["'self'", "data:", "https:"],
                objectSrc: ["'none'"],
                frameAncestors: ["'none'"],
            },
        },
    }));
    app.use((_req, res, next) => {
        res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=(self)");
        next();
    });
    const allowedOrigins = env.CLIENT_ORIGIN.split(",").map((s) => s.trim());
    app.use(cors({
        origin: (origin, callback) => {
            const isDevLocalhost = env.NODE_ENV !== "production" &&
                Boolean(origin && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin));
            if (!origin || allowedOrigins.includes(origin) || isDevLocalhost) {
                callback(null, true);
            }
            else {
                recordSecurityEvent({
                    eventType: "CORS_REJECTED",
                    severity: "warn",
                    summary: `Blocked CORS request from unlisted origin ${origin}`,
                    statusCode: 403,
                });
                callback(new Error(`Origin ${origin} not allowed by CORS`));
            }
        },
        credentials: true,
        methods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
        allowedHeaders: [
            "Content-Type",
            "Authorization",
            "x-csrf-token",
            "x-draft-token",
            "x-request-id",
        ],
    }));
    app.use(cookieParser());
    app.use(express.json({ limit: "1mb" }));
    if (env.NODE_ENV !== "test") {
        app.use(pinoHttp({
            logger,
            autoLogging: { ignore: (req) => req.url === "/api/v1/health" },
        }));
    }
    const makeLimiter = (maxProd, maxTest, message) => rateLimit({
        windowMs: 60 * 1000,
        max: env.NODE_ENV === "test" ? maxTest : maxProd,
        standardHeaders: true,
        legacyHeaders: false,
        handler: (req, res) => {
            res.setHeader("Retry-After", "60");
            recordSecurityEvent({
                eventType: "RATE_LIMIT_HIT",
                severity: "warn",
                summary: `Rate limit exceeded on ${req.path}`,
                req,
                statusCode: 429,
            });
            res.status(429).json({
                error: {
                    code: "RATE_LIMIT_EXCEEDED",
                    message,
                    requestId: req.requestId,
                },
            });
        },
    });
    app.use(makeLimiter(180, 2000, "Too many requests, please retry later."));
    app.use(["/api/v1/auth/login", "/api/v1/auth/register", "/api/v1/auth/forgot-password", "/api/v1/auth/reset-password"], makeLimiter(12, 30, "Too many authentication attempts, please wait 1 minute."));
    app.use(["/api/v1/trips/generate"], makeLimiter(15, 100, "Too many AI trip generations, please wait before retrying."));
    app.use("/api/v1", systemRouter);
    app.use("/api/v1/auth", authRouter);
    app.use("/api/v1/users", usersRouter);
    app.use("/api/v1/geo", geoRouter);
    app.use("/api/v1/places", placesRouter);
    app.use("/api/v1/admin", dataPlatformRouter);
    app.use("/api/v1/cost", costRouter);
    app.use("/api/v1/festivals", festivalsRouter);
    app.use("/api/v1/trips", tripsRouter);
    app.use(notFoundHandler);
    app.use(errorHandler);
    return app;
}
