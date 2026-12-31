import mongoose, { Schema } from "mongoose";
const ProvenanceSchema = new Schema({
    source: { type: String, required: true },
    sourceUrl: { type: String, default: null },
    license: { type: String, required: true },
    fetchedAt: { type: Date, required: true },
    lastVerified: { type: Date, default: null },
}, { _id: false });
const PlaceSchema = new Schema({
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: {
        en: { type: String, required: true, trim: true },
        ta: { type: String },
        hi: { type: String },
        local: { type: String },
    },
    // Multilingual names map across all 22 scheduled Indian languages & scripts (ISO 639-1/2 keys)
    names: { type: Map, of: String, default: () => new Map() },
    // Normalized concatenation of all script names & aliases for fast multilingual search
    searchText: { type: String, default: "" },
    type: {
        type: String,
        enum: [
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
        ],
        required: true,
        index: true,
    },
    tags: { type: [String], default: [], index: true },
    region: { type: String, default: "", index: true },
    categories: { type: [String], default: [], index: true },
    peakHours: { type: String, default: "" },
    hotels: {
        type: [
            {
                name: String,
                tier: { type: String, enum: ["budget_lodge", "mid_range", "luxury"] },
                rating: Number,
                distanceKm: Number,
                pricePerNightInr: Number,
                amenities: [String],
                bookingUrl: String,
            },
        ],
        default: [],
    },
    bestFood: {
        type: [
            {
                dish: String,
                avgCostInr: Number,
                dietary: { type: String, enum: ["veg", "non_veg", "both"] },
            },
        ],
        default: [],
    },
    restaurants: {
        type: [
            {
                name: String,
                cuisine: String,
                dietary: { type: String, enum: ["veg", "non_veg", "both"] },
                rating: Number,
                priceForTwoInr: Number,
                distanceKm: Number,
                hours: String,
                mustTryDishes: [String],
            },
        ],
        default: [],
    },
    shops: {
        type: [
            {
                name: String,
                marketName: String,
                specialties: [String],
                timings: String,
                distanceKm: Number,
            },
        ],
        default: [],
    },
    stateId: { type: Schema.Types.ObjectId, ref: "StateUt", required: true, index: true },
    districtId: { type: Schema.Types.ObjectId, ref: "District", required: true, index: true },
    stateCode: { type: String, required: true, uppercase: true, index: true },
    districtSlug: { type: String, required: true, lowercase: true, index: true },
    location: {
        type: { type: String, enum: ["Point"], required: true },
        coordinates: { type: [Number], required: true },
    },
    polygonValidated: { type: Boolean, default: false, index: true },
    verificationTier: {
        type: String,
        enum: ["tier1_hero", "tier2_standard", "tier3_long_tail"],
        default: "tier3_long_tail",
        index: true,
    },
    verificationStatus: {
        type: String,
        enum: ["verified", "auto_checked", "needs_verification", "archived"],
        default: "needs_verification",
        index: true,
    },
    curationWave: { type: Number, enum: [1, 2, 3, 4, 5], required: true, index: true },
    photos: {
        type: [
            {
                url: { type: String, required: true },
                caption: { type: String, default: "" },
                attribution: { type: String, required: true },
                license: { type: String, required: true },
                sourceUrl: { type: String, default: null },
                fetchedAt: { type: Date, required: true },
            },
        ],
        default: [],
    },
    keyNotes: {
        description: {
            value: { type: String, default: null },
            provenance: { type: ProvenanceSchema, default: undefined },
        },
        historySignificance: {
            value: { type: String, default: null },
            provenance: { type: ProvenanceSchema, default: undefined },
        },
        bestSeason: {
            months: { type: [Number], default: [] },
            label: { type: String, default: null },
            provenance: { type: ProvenanceSchema, default: undefined },
        },
        bestTimeOfDay: {
            value: { type: String, default: null },
            provenance: { type: ProvenanceSchema, default: undefined },
        },
        openingHours: {
            value: { type: String, default: null },
            isUnverified: { type: Boolean, default: true },
            provenance: { type: ProvenanceSchema, default: undefined },
        },
        closedDays: {
            value: { type: [String], default: [] },
            isUnverified: { type: Boolean, default: true },
            provenance: { type: ProvenanceSchema, default: undefined },
        },
        entryFees: {
            indianAdultInr: { type: Number, default: null },
            indianChildInr: { type: Number, default: null },
            foreignAdultInr: { type: Number, default: null },
            cameraFeeInr: { type: Number, default: null },
            notes: { type: String, default: null },
            isUnverified: { type: Boolean, default: true },
            provenance: { type: ProvenanceSchema, default: undefined },
        },
        recommendedDurationMinutes: {
            value: { type: Number, default: null },
            provenance: { type: ProvenanceSchema, default: undefined },
        },
        crowdLevelByMonth: { type: Schema.Types.Mixed, default: {} },
        dressCodeAndEtiquette: {
            value: { type: String, default: null },
            provenance: { type: ProvenanceSchema, default: undefined },
        },
        darshanOrTicketBookingLinks: {
            type: [{ label: String, url: String, official: Boolean }],
            default: [],
        },
        safariSeasonsAndMonsoonClosures: {
            openMonths: { type: [Number], default: [] },
            closureNote: { type: String, default: null },
            provenance: { type: ProvenanceSchema, default: undefined },
        },
        permits: {
            required: { type: Boolean, default: false },
            permitType: {
                type: String,
                enum: ["ILP", "PAP", "RAP", "forest", "none", "unverified"],
                default: "unverified",
            },
            notes: { type: String, default: null },
            officialUrl: { type: String, default: null },
            provenance: { type: ProvenanceSchema, default: undefined },
        },
        altitudeMeters: { type: Number, default: null },
        acclimatizationNotes: { type: String, default: null },
        accessibility: {
            wheelchairAccessible: { type: Boolean, default: null },
            stepFree: { type: Boolean, default: null },
            notes: { type: String, default: null },
            provenance: { type: ProvenanceSchema, default: undefined },
        },
        safetyAndAdvisories: {
            type: [{ text: String, source: String, sourceUrl: String, date: String }],
            default: [],
        },
        nearestHubs: {
            railway: {
                name: { type: String, default: null },
                distanceKm: { type: Number, default: null },
                isUnverified: { type: Boolean, default: true },
            },
            busStand: {
                name: { type: String, default: null },
                distanceKm: { type: Number, default: null },
                isUnverified: { type: Boolean, default: true },
            },
            airport: {
                name: { type: String, default: null },
                distanceKm: { type: Number, default: null },
                isUnverified: { type: Boolean, default: true },
            },
        },
        howToReach: {
            type: [
                {
                    mode: String,
                    summary: String,
                    approxDurationMinutes: Number,
                    approxCostInr: Number,
                    isUnverified: Boolean,
                },
            ],
            default: [],
        },
        nearbyPlaceIds: [{ type: Schema.Types.ObjectId, ref: "Place" }],
        nearbyFood: {
            type: [
                {
                    name: String,
                    cuisine: String,
                    dietaryTags: [String],
                    approxCostForTwoInr: Number,
                    isUnverified: Boolean,
                },
            ],
            default: [],
        },
        facilities: { type: [String], default: [] },
        festivals: {
            type: [{ name: String, month: Number, notes: String }],
            default: [],
        },
        localTips: { type: [String], default: [] },
    },
    externalIds: {
        osmType: { type: String },
        osmId: { type: String },
        wikidataId: { type: String },
        unescoId: { type: String },
        asiId: { type: String },
    },
    sourceRecords: { type: [ProvenanceSchema], default: [] },
    aiSummarizedFromSources: { type: Boolean, default: false },
    lastVerified: { type: Date, default: null },
}, { timestamps: true });
PlaceSchema.index({ location: "2dsphere" });
PlaceSchema.index({ "externalIds.osmId": 1 }, { sparse: true });
PlaceSchema.index({ "externalIds.wikidataId": 1 }, { sparse: true });
PlaceSchema.index({ "externalIds.unescoId": 1 }, { sparse: true });
PlaceSchema.index({ "externalIds.asiId": 1 }, { sparse: true });
PlaceSchema.index({ stateCode: 1, verificationTier: 1, curationWave: 1 });
// Million-record scale compound indexes for coverage, district views, and multilingual search
PlaceSchema.index({ stateCode: 1, districtSlug: 1, type: 1 });
PlaceSchema.index({ stateCode: 1, verificationStatus: 1, type: 1 });
PlaceSchema.index({ searchText: "text", "name.en": "text", "name.ta": "text", "name.hi": "text", tags: "text" }, { default_language: "none", name: "place_multilingual_text" });
export const PlaceModel = mongoose.model("Place", PlaceSchema);
