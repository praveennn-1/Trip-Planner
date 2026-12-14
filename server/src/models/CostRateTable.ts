import mongoose, { Schema, type Document, type Types } from "mongoose";
import type { CityTier, SeasonType, TravelStyle } from "@bharatyatra/shared";

export interface ICostRateTable extends Document {
  _id: Types.ObjectId;
  cityTier: CityTier;
  season: SeasonType;
  travelStyle: TravelStyle;
  stayPerNightInr: { low: number; high: number };
  foodPerDayInr: { low: number; high: number };
  localTransportPerDayInr: { low: number; high: number };
  activitiesGuidesPerDayInr: { low: number; high: number };
  unverifiedEntryFallbackInr: { low: number; high: number };
  intercityRates: {
    trainSleeperPerKm: number;
    train3ACPerKm: number;
    train2ACPerKm: number;
    stateBusPerKm: number;
    privateBusPerKm: number;
    cabPerKm: number;
    selfDriveFuelPerKm: number;
    tollPer100Km: number;
    flightBaseInr: number;
    flightPerKmInr: number;
  };
  groupSharingRules: {
    maxAdultsPerRoom: number;
    maxPaxPerCab: number;
    childStayFactor: number;
    childFoodFactor: number;
    seniorDiscountFactor: number;
  };
  source: string;
  lastUpdated: Date;
  updatedBy: Types.ObjectId | null;
}

const RangeSchema = new Schema(
  {
    low: { type: Number, required: true, min: 0 },
    high: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

const CostRateTableSchema = new Schema<ICostRateTable>(
  {
    cityTier: {
      type: String,
      enum: ["metro", "tier2", "tier3", "rural"],
      required: true,
    },
    season: {
      type: String,
      enum: ["peak", "shoulder", "off", "festival_surge", "monsoon"],
      required: true,
    },
    travelStyle: {
      type: String,
      enum: ["budget", "mid", "premium"],
      required: true,
    },
    stayPerNightInr: { type: RangeSchema, required: true },
    foodPerDayInr: { type: RangeSchema, required: true },
    localTransportPerDayInr: { type: RangeSchema, required: true },
    activitiesGuidesPerDayInr: { type: RangeSchema, required: true },
    unverifiedEntryFallbackInr: { type: RangeSchema, required: true },
    intercityRates: {
      trainSleeperPerKm: { type: Number, required: true },
      train3ACPerKm: { type: Number, required: true },
      train2ACPerKm: { type: Number, required: true },
      stateBusPerKm: { type: Number, required: true },
      privateBusPerKm: { type: Number, required: true },
      cabPerKm: { type: Number, required: true },
      selfDriveFuelPerKm: { type: Number, required: true },
      tollPer100Km: { type: Number, required: true },
      flightBaseInr: { type: Number, required: true },
      flightPerKmInr: { type: Number, required: true },
    },
    groupSharingRules: {
      maxAdultsPerRoom: { type: Number, default: 2 },
      maxPaxPerCab: { type: Number, default: 4 },
      childStayFactor: { type: Number, default: 0.5 },
      childFoodFactor: { type: Number, default: 0.6 },
      seniorDiscountFactor: { type: Number, default: 0.9 },
    },
    source: { type: String, required: true },
    lastUpdated: { type: Date, required: true },
    updatedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true },
);

CostRateTableSchema.index(
  { cityTier: 1, season: 1, travelStyle: 1 },
  { unique: true },
);

export const CostRateTableModel = mongoose.model<ICostRateTable>(
  "CostRateTable",
  CostRateTableSchema,
);
