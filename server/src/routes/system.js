import { Router } from "express";
import mongoose from "mongoose";
import { env } from "../config/env.js";
import { cache } from "../db/redis.js";
import { checkMeiliHealth } from "../db/meilisearch.js";
import { SystemSettingsModel } from "../models/SystemSettings.js";
export const systemRouter = Router();
systemRouter.get("/health", async (_req, res) => {
    const mongoConnected = mongoose.connection.readyState === 1;
    const redisConnected = cache.isRedisConnected();
    const meiliConnected = await checkMeiliHealth();
    res.json({
        status: mongoConnected ? "ok" : "degraded",
        service: env.APP_NAME,
        timestamp: new Date().toISOString(),
        dependencies: {
            mongo: mongoConnected ? "connected" : "disconnected",
            redis: redisConnected ? "connected" : "in_memory_fallback",
            meilisearch: meiliConnected ? "connected" : "mongo_fallback",
        },
    });
});
systemRouter.get("/config", async (_req, res) => {
    const settings = await SystemSettingsModel.findById("global").lean().catch(() => null);
    res.json({
        appName: env.APP_NAME,
        tagline: env.APP_TAGLINE,
        supportEmail: env.APP_SUPPORT_EMAIL,
        countryScope: "IN",
        supportedLocales: ["en", "ta", "hi"],
        currency: "INR",
        searchProvider: env.SEARCH_PROVIDER,
        routingProvider: env.ROUTING_PROVIDER,
        aiProvider: settings?.aiProvider ?? env.AI_PROVIDER,
        featureFlags: settings?.featureFlags ?? {
            enableLiveWeather: true,
            enableOsmImports: true,
            enableCuratedTrips: true,
            enableAiPlanner: true,
            enableModeratedReviews: true,
            maintenanceMode: false,
        },
    });
});
