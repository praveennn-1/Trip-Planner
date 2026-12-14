import mongoose, { Schema, type Document, type Types } from "mongoose";
import type { CostBreakdownOutput } from "@bharatyatra/shared";

export interface ITripStop {
  placeId: string;
  slug: string;
  name: string;
  type: string;
  coordinates: [number, number];
  verificationTier: string;
  recommendedDurationMinutes: number;
  transitFromPrev: {
    distanceKm: number;
    durationMinutes: number;
    source: string;
  } | null;
}

export interface ITripDay {
  dayNumber: number;
  theme: string;
  stops: ITripStop[];
}

export interface ITrip extends Document {
  _id: Types.ObjectId;
  ownerId: Types.ObjectId | null;
  draftTokenHash?: string;
  title: string;
  stateCode: string;
  shareSlug?: string;
  isPublicShare: boolean;
  isFlagged: boolean;
  flagReason: string | null;
  status: "draft" | "saved" | "archived";
  input: Record<string, unknown>;
  days: ITripDay[];
  costEstimate: CostBreakdownOutput;
  pendingProposals: Array<{
    proposalId: string;
    instruction: string;
    summary: string;
    addedPlaceNames: string[];
    removedPlaceNames: string[];
    costDeltaLowInr: number;
    costDeltaHighInr: number;
    proposedDays: ITripDay[];
    proposedCostEstimate: CostBreakdownOutput;
    createdAt: Date;
  }>;
  generationMeta: {
    provider: string;
    tokensUsed: number;
    groundedCandidateCount: number;
    generatedAt: Date;
  };
  createdAt: Date;
  updatedAt: Date;
}

const TripSchema = new Schema<ITrip>(
  {
    ownerId: { type: Schema.Types.ObjectId, ref: "User", default: null, index: true },
    draftTokenHash: { type: String, default: undefined, select: false },
    title: { type: String, required: true },
    stateCode: { type: String, required: true, uppercase: true, index: true },
    shareSlug: { type: String, default: undefined, sparse: true, unique: true },
    isPublicShare: { type: Boolean, default: false },
    isFlagged: { type: Boolean, default: false, index: true },
    flagReason: { type: String, default: null },
    status: {
      type: String,
      enum: ["draft", "saved", "archived"],
      default: "draft",
      index: true,
    },
    input: { type: Schema.Types.Mixed, required: true },
    days: { type: Schema.Types.Mixed, required: true },
    costEstimate: { type: Schema.Types.Mixed, required: true },
    pendingProposals: { type: Schema.Types.Mixed, default: [] },
    generationMeta: { type: Schema.Types.Mixed, required: true },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret: Record<string, unknown>) {
        delete ret.draftTokenHash;
        return ret;
      },
    },
  },
);

export const TripModel = mongoose.model<ITrip>("Trip", TripSchema);
