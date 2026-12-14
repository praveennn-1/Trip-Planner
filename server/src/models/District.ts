import mongoose, { Schema, type Document, type Types } from "mongoose";
import type { CityTier, CurationWave, GeoPoint, GeoPolygon } from "@bharatyatra/shared";
import type { IBoundaryProvenance } from "./StateUt.js";

export interface IDistrict extends Document {
  _id: Types.ObjectId;
  stateId: Types.ObjectId;
  stateCode: string;
  slug: string;
  name: { en: string; ta?: string; hi?: string };
  wikidataId: string | null;
  lgdCode: string | null;
  cityTier: CityTier;
  headquarters: string | null;
  centroid: GeoPoint;
  bbox: [number, number, number, number];
  boundary: GeoPolygon;
  boundaryProvenance: IBoundaryProvenance;
  status: "active" | "merged" | "split_archived";
  replacedByDistrictIds: Types.ObjectId[];
  curationWave: CurationWave;
  source: string;
  license: string;
  fetchedAt: Date;
  lastVerified: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const DistrictSchema = new Schema<IDistrict>(
  {
    stateId: { type: Schema.Types.ObjectId, ref: "StateUt", required: true, index: true },
    stateCode: { type: String, required: true, uppercase: true, index: true },
    slug: { type: String, required: true, lowercase: true, trim: true },
    name: {
      en: { type: String, required: true },
      ta: { type: String },
      hi: { type: String },
    },
    wikidataId: { type: String, default: null, sparse: true },
    lgdCode: { type: String, default: null },
    cityTier: {
      type: String,
      enum: ["metro", "tier2", "tier3", "rural"],
      default: "tier3",
      index: true,
    },
    headquarters: { type: String, default: null },
    centroid: {
      type: { type: String, enum: ["Point"], required: true },
      coordinates: { type: [Number], required: true },
    },
    bbox: { type: [Number], required: true },
    boundary: {
      type: { type: String, enum: ["Polygon", "MultiPolygon"], required: true },
      coordinates: { type: Schema.Types.Mixed, required: true },
    },
    boundaryProvenance: {
      source: { type: String, required: true },
      sourceUrl: { type: String, default: null },
      license: { type: String, required: true },
      fetchedAt: { type: Date, required: true },
      legalReviewStatus: {
        type: String,
        enum: ["pending_review", "approved"],
        default: "pending_review",
      },
      legalReviewNote: { type: String, required: true },
    },
    status: {
      type: String,
      enum: ["active", "merged", "split_archived"],
      default: "active",
      index: true,
    },
    replacedByDistrictIds: [{ type: Schema.Types.ObjectId, ref: "District" }],
    curationWave: { type: Number, enum: [1, 2, 3, 4, 5], required: true, index: true },
    source: { type: String, required: true },
    license: { type: String, required: true },
    fetchedAt: { type: Date, required: true },
    lastVerified: { type: Date, default: null },
  },
  { timestamps: true },
);

DistrictSchema.index({ stateCode: 1, slug: 1 }, { unique: true });
DistrictSchema.index({ centroid: "2dsphere" });

export const DistrictModel = mongoose.model<IDistrict>("District", DistrictSchema);
