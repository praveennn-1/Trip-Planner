import express from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import { pinoHttp } from "pino-http";
import * as Sentry from "@sentry/node";
import { env } from "./config/env.js";
import { logger } from "./utils/logger.js";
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

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: "cross-origin" },
    }),
  );

  const allowedOrigins = env.CLIENT_ORIGIN.split(",").map((s) => s.trim());
  app.use(
    cors({
      origin: (origin, callback) => {
        const isDevLocalhost =
          env.NODE_ENV !== "production" &&
          Boolean(origin && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin));
        if (!origin || allowedOrigins.includes(origin) || isDevLocalhost) {
          callback(null, true);
        } else {
          callback(new Error(`Origin ${origin} not allowed by CORS`));
        }
      },
      credentials: true,
    }),
  );

  app.use(cookieParser());
  app.use(express.json({ limit: "2mb" }));

  if (env.NODE_ENV !== "test") {
    app.use(
      pinoHttp({
        logger,
        autoLogging: { ignore: (req) => req.url === "/api/v1/health" },
      }),
    );
  }

  app.use(
    rateLimit({
      windowMs: 60 * 1000,
      max: env.NODE_ENV === "test" ? 2000 : 180,
      standardHeaders: true,
      legacyHeaders: false,
    }),
  );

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
