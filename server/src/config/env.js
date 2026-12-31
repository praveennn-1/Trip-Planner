import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../../../.env") });
dotenv.config();
const EnvSchema = z.object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().int().positive().default(4000),
    APP_NAME: z.string().default("BharatYatra"),
    APP_TAGLINE: z
        .string()
        .default("Explore all 28 states and 8 union territories of India"),
    APP_SUPPORT_EMAIL: z.string().email().default("support@bharatyatra.example"),
    CLIENT_ORIGIN: z.string().default("http://localhost:3000"),
    API_PUBLIC_URL: z.string().default("http://localhost:4000"),
    LOG_LEVEL: z.string().default("info"),
    MONGODB_URI: z.string().default("mongodb://localhost:27017/bharatyatra"),
    USE_IN_MEMORY_DB: z
        .string()
        .optional()
        .transform((v) => v === "true"),
    REDIS_URL: z.string().default("redis://localhost:6379"),
    SEARCH_PROVIDER: z.enum(["meilisearch", "atlas"]).default("meilisearch"),
    MEILISEARCH_HOST: z.string().default("http://localhost:7700"),
    MEILISEARCH_API_KEY: z.string().default("bharatyatra-dev-master-key"),
    JWT_ACCESS_SECRET: z
        .string()
        .min(16)
        .default("dev-only-access-secret-change-in-production-32chars"),
    JWT_REFRESH_SECRET: z
        .string()
        .min(16)
        .default("dev-only-refresh-secret-change-in-production-32chars"),
    JWT_ACCESS_EXPIRES_IN: z.string().default("15m"),
    JWT_REFRESH_EXPIRES_DAYS: z.coerce.number().int().positive().default(7),
    COOKIE_SECURE: z
        .string()
        .optional()
        .transform((v) => v === "true"),
    GOOGLE_CLIENT_ID: z.string().default(""),
    GOOGLE_CLIENT_SECRET: z.string().default(""),
    GOOGLE_CALLBACK_URL: z
        .string()
        .default("http://localhost:4000/api/v1/auth/google/callback"),
    AI_PROVIDER: z.enum(["gemini", "mock"]).default("mock"),
    GEMINI_API_KEY: z.string().default(""),
    GEMINI_MODEL: z.string().default("gemini-2.0-flash"),
    USER_DAILY_GEN_CAP: z.coerce.number().int().positive().default(10),
    GLOBAL_DAILY_COST_USD: z.coerce.number().positive().default(25),
    ROUTING_PROVIDER: z.enum(["osrm", "openrouteservice", "haversine"]).default("osrm"),
    OSRM_BASE_URL: z.string().default("https://router.project-osrm.org"),
    OPENROUTESERVICE_API_KEY: z.string().default(""),
    OSM_USER_AGENT: z
        .string()
        .default("BharatYatra/1.0 (contact@bharatyatra.example)"),
    OVERPASS_BASE_URL: z
        .string()
        .default("https://overpass-api.de/api/interpreter"),
    NOMINATIM_BASE_URL: z.string().default("https://nominatim.openstreetmap.org"),
    GOOGLE_PLACES_API_KEY: z.string().default(""),
    OPEN_METEO_BASE_URL: z.string().default("https://api.open-meteo.com/v1"),
    PUPPETEER_EXECUTABLE_PATH: z.string().default(""),
    SENTRY_DSN: z.string().default(""),
}).superRefine((val, ctx) => {
    if (val.NODE_ENV === "production") {
        if (val.USE_IN_MEMORY_DB) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ["USE_IN_MEMORY_DB"],
                message: "USE_IN_MEMORY_DB must not be enabled in production",
            });
        }
        if (val.JWT_ACCESS_SECRET.length < 32 ||
            val.JWT_ACCESS_SECRET.startsWith("dev-only")) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ["JWT_ACCESS_SECRET"],
                message: "Production JWT_ACCESS_SECRET must be at least 32 characters and non-default",
            });
        }
        if (val.JWT_REFRESH_SECRET.length < 32 ||
            val.JWT_REFRESH_SECRET.startsWith("dev-only") ||
            val.JWT_REFRESH_SECRET === val.JWT_ACCESS_SECRET) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ["JWT_REFRESH_SECRET"],
                message: "Production JWT_REFRESH_SECRET must be unique, at least 32 characters, and non-default",
            });
        }
    }
});
export const env = EnvSchema.parse(process.env);
