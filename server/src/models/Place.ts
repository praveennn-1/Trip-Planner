import mongoose, { Schema, type Document, type Types } from "mongoose";
import type {
  CurationWave,
  GeoPoint,
  PlaceType,
  VerificationStatus,
  VerificationTier,
} from "@bharatyatra/shared";

export interface IProvenance {
  source: string;
  sourceUrl: string | null;
  license: string;
  fetchedAt: Date;
  lastVerified: Date | null;
}

export interface IPlace extends Document {
  _id: Types.ObjectId;
  slug: string;
  name: { en: string; ta?: string; hi?: string; local?: string };
  type: PlaceType;
  tags: string[];
  stateId: Types.ObjectId;
  districtId: Types.ObjectId;
  stateCode: string;
  districtSlug: string;
  location: GeoPoint;
  polygonValidated: boolean;
  verificationTier: VerificationTier;
  verificationStatus: VerificationStatus;
  curationWave: CurationWave;
  photos: Array<{
    url: string;
    caption: string;
    attribution: string;
    license: string;
    sourceUrl: string | null;
    fetchedAt: Date;
  }>;
  keyNotes: {
    description: { value: string | null; provenance?: IProvenance };
    historySignificance: { value: string | null; provenance?: IProvenance };
    bestSeason: { months: number[]; label: string | null; provenance?: IProvenance };
    bestTimeOfDay: { value: string | null; provenance?: IProvenance };
    openingHours: { value: string | null; isUnverified: boolean; provenance?: IProvenance };
    closedDays: { value: string[]; isUnverified: boolean; provenance?: IProvenance };
    entryFees: {
      indianAdultInr: number | null;
      indianChildInr: number | null;
      foreignAdultInr: number | null;
      cameraFeeInr: number | null;
      notes: string | null;
      isUnverified: boolean;
      provenance?: IProvenance;
    };
    recommendedDurationMinutes: { value: number | null; provenance?: IProvenance };
    crowdLevelByMonth: Record<string, "low" | "moderate" | "high" | "peak">;
    dressCodeAndEtiquette: { value: string | null; provenance?: IProvenance };
    darshanOrTicketBookingLinks: Array<{ label: string; url: string; official: boolean }>;
    safariSeasonsAndMonsoonClosures: {
      openMonths: number[];
      closureNote: string | null;
      provenance?: IProvenance;
    };
    permits: {
      required: boolean;
      permitType: "ILP" | "PAP" | "RAP" | "forest" | "none" | "unverified";
      notes: string | null;
      officialUrl: string | null;
      provenance?: IProvenance;
    };
    altitudeMeters: number | null;
    acclimatizationNotes: string | null;
    accessibility: {
      wheelchairAccessible: boolean | null;
      stepFree: boolean | null;
      notes: string | null;
      provenance?: IProvenance;
    };
    safetyAndAdvisories: Array<{
      text: string;
      source: string;
      sourceUrl: string | null;
      date: string;
    }>;
    nearestHubs: {
      railway: { name: string | null; distanceKm: number | null; isUnverified: boolean };
      busStand: { name: string | null; distanceKm: number | null; isUnverified: boolean };
      airport: { name: string | null; distanceKm: number | null; isUnverified: boolean };
    };
    howToReach: Array<{
      mode: string;
      summary: string;
      approxDurationMinutes: number | null;
      approxCostInr: number | null;
      isUnverified: boolean;
    }>;
    nearbyPlaceIds: Types.ObjectId[];
    nearbyFood: Array<{
      name: string;
      cuisine: string;
      dietaryTags: ("veg" | "jain" | "halal" | "vegan")[];
      approxCostForTwoInr: number | null;
      isUnverified: boolean;
    }>;
    facilities: string[];
    festivals: Array<{ name: string; month: number; notes: string }>;
    localTips: string[];
  };
  externalIds: {
    osmType?: string;
    osmId?: string;
    wikidataId?: string;
    unescoId?: string;
    asiId?: string;
  };
  sourceRecords: IProvenance[];
  aiSummarizedFromSources: boolean;
  lastVerified: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const ProvenanceSchema = new Schema<IProvenance>(
  {
    source: { type: String, required: true },
    sourceUrl: { type: String, default: null },
    license: { type: String, required: true },
    fetchedAt: { type: Date, required: true },
    lastVerified: { type: Date, default: null },
  },
  { _id: false },
);

const PlaceSchema = new Schema<IPlace>(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: {
      en: { type: String, required: true, trim: true },
      ta: { type: String },
      hi: { type: String },
      local: { type: String },
    },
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
  },
  { timestamps: true },
);

PlaceSchema.index({ location: "2dsphere" });
PlaceSchema.index({ "externalIds.osmId": 1 }, { sparse: true });
PlaceSchema.index({ "externalIds.wikidataId": 1 }, { sparse: true });
PlaceSchema.index({ "externalIds.unescoId": 1 }, { sparse: true });
PlaceSchema.index({ "externalIds.asiId": 1 }, { sparse: true });
PlaceSchema.index({ stateCode: 1, verificationTier: 1, curationWave: 1 });

export const PlaceModel = mongoose.model<IPlace>("Place", PlaceSchema);
