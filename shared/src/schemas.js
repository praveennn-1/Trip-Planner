import { z } from "zod";
export const ObjectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, "Invalid resource identifier");
export const LocaleSchema = z.enum(["en", "ta", "hi"]);
export const UserRoleSchema = z.enum(["user", "editor", "admin"]);
export const CurationWaveSchema = z.union([
    z.literal(1),
    z.literal(2),
    z.literal(3),
    z.literal(4),
    z.literal(5),
]);
export const VerificationTierSchema = z.enum([
    "tier1_hero",
    "tier2_standard",
    "tier3_long_tail",
]);
export const VerificationStatusSchema = z.enum([
    "verified",
    "auto_checked",
    "needs_verification",
    "archived",
]);
export const CityTierSchema = z.enum(["metro", "tier2", "tier3", "rural"]);
export const SeasonTypeSchema = z.enum([
    "peak",
    "shoulder",
    "off",
    "festival_surge",
    "monsoon",
]);
export const TravelStyleSchema = z.enum(["budget", "mid", "premium"]);
export const IntercityModeSchema = z.enum([
    "train_sleeper",
    "train_3ac",
    "train_2ac",
    "bus_state",
    "bus_private",
    "flight_indicative",
    "cab",
    "self_drive",
]);
export const PlaceTypeSchema = z.enum([
    "heritage",
    "temple_pilgrimage",
    "wildlife",
    "beach",
    "hill_station",
    "waterfall",
    "museum",
    "fort_palace",
    "nature",
    "market_food",
    "adventure",
    "other",
]);
export const FieldProvenanceSchema = z.object({
    source: z.string().min(1),
    sourceUrl: z.string().url().nullable().optional().default(null),
    license: z.string().min(1),
    fetchedAt: z.string().min(1),
    lastVerified: z.string().nullable().optional().default(null),
});
export const IndiaCoordinatesSchema = z.tuple([
    z.number().min(68.0).max(97.5), // India longitude bounds
    z.number().min(6.5).max(37.5), // India latitude bounds
]);
export const RegisterInputSchema = z.object({
    name: z.string().trim().min(2).max(80),
    email: z.string().trim().email().toLowerCase(),
    password: z
        .string()
        .min(8)
        .max(128)
        .regex(/[A-Z]/, "Must include an uppercase letter")
        .regex(/[a-z]/, "Must include a lowercase letter")
        .regex(/[0-9]/, "Must include a number"),
    language: LocaleSchema.optional().default("en"),
    homeCity: z.string().trim().max(80).optional(),
});
export const LoginInputSchema = z.object({
    email: z.string().trim().email().toLowerCase(),
    password: z.string().min(1),
});
export const CostEstimateInputSchema = z.object({
    cityTier: CityTierSchema,
    season: SeasonTypeSchema,
    travelStyle: TravelStyleSchema,
    days: z.number().min(0.5).max(30),
    adults: z.number().int().min(1).max(20),
    children: z.number().int().min(0).max(20).default(0),
    seniors: z.number().int().min(0).max(20).default(0),
    intercityMode: IntercityModeSchema.default("train_3ac"),
    intercityDistanceKm: z.number().min(0).max(5000).default(0),
    placeIds: z.array(z.string()).default([]),
    includeGuides: z.boolean().default(false),
    targetBudgetInr: z.number().positive().optional(),
});
export const TripGenerateInputSchema = z.object({
    stateCode: z.string().trim().min(2).max(4),
    districtSlug: z.string().trim().optional(),
    originCity: z.string().trim().min(2).max(80).default("Bengaluru"),
    originCoordinates: IndiaCoordinatesSchema.optional(),
    days: z.number().min(0.5).max(30),
    adults: z.number().int().min(1).max(20).default(2),
    children: z.number().int().min(0).max(20).default(0),
    seniors: z.number().int().min(0).max(20).default(0),
    travelStyle: TravelStyleSchema.default("mid"),
    season: SeasonTypeSchema.default("shoulder"),
    intercityMode: IntercityModeSchema.default("train_3ac"),
    theme: z
        .enum([
        "pilgrimage",
        "road_trip",
        "train_journey",
        "wildlife",
        "honeymoon",
        "budget",
        "family",
        "senior",
        "solo",
        "heritage",
        "nature",
    ])
        .default("heritage"),
    dietary: z.enum(["none", "veg", "jain", "halal", "vegan"]).default("none"),
    wheelchairAccessible: z.boolean().default(false),
    targetBudgetInr: z.number().positive().optional(),
    mustIncludePlaceIds: z.array(z.string()).default([]),
});
