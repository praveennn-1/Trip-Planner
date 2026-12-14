import mongoose, { Schema, type Document, type Types } from "mongoose";
import type {
  CostBreakdownOutput,
  TripDurationBucket,
  TripTheme,
} from "@bharatyatra/shared";

export interface ICuratedTrip extends Document {
  _id: Types.ObjectId;
  slug: string;
  title: string;
  stateCode: string;
  stateName: string;
  durationBucket: TripDurationBucket;
  daysCount: number;
  theme: TripTheme;
  summary: string;
  days: Array<{
    dayNumber: number;
    theme: string;
    stops: Array<{
      placeId: Types.ObjectId;
      slug: string;
      name: string;
      type: string;
      coordinates: [number, number];
      verificationTier: string;
      transitFromPrev: {
        distanceKm: number;
        durationMinutes: number;
        source: string;
      } | null;
    }>;
  }>;
  costEstimate: CostBreakdownOutput;
  isPublished: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const CuratedTripSchema = new Schema<ICuratedTrip>(
  {
    slug: { type: String, required: true, unique: true, lowercase: true },
    title: { type: String, required: true },
    stateCode: { type: String, required: true, uppercase: true, index: true },
    stateName: { type: String, required: true },
    durationBucket: {
      type: String,
      enum: [
        "half_day",
        "1_day",
        "weekend",
        "3_day",
        "5_day",
        "7_day",
        "10_day",
        "14_day",
        "30_day",
      ],
      required: true,
      index: true,
    },
    daysCount: { type: Number, required: true },
    theme: {
      type: String,
      enum: [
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
      ],
      required: true,
      index: true,
    },
    summary: { type: String, required: true },
    days: { type: Schema.Types.Mixed, required: true },
    costEstimate: { type: Schema.Types.Mixed, required: true },
    isPublished: { type: Boolean, default: true, index: true },
  },
  { timestamps: true },
);

export const CuratedTripModel = mongoose.model<ICuratedTrip>(
  "CuratedTrip",
  CuratedTripSchema,
);
