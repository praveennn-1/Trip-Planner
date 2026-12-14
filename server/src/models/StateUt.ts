import mongoose, { Schema, type Document, type Types } from "mongoose";
import type { CurationWave, GeoPoint, GeoPolygon } from "@bharatyatra/shared";

export interface IBoundaryProvenance {
  source: string;
  sourceUrl: string | null;
  license: string;
  fetchedAt: Date;
  legalReviewStatus: "pending_review" | "approved";
  legalReviewNote: string;
}

export interface IStateUt extends Document {
  _id: Types.ObjectId;
  code: string;
  isoCode: string;
  slug: string;
  name: { en: string; ta?: string; hi?: string };
  kind: "state" | "union_territory";
  curationWave: CurationWave;
  region:
    | "south"
    | "west"
    | "north"
    | "central"
    | "east"
    | "northeast"
    | "himalayan_ut"
    | "islands";
  capital: string;
  wikidataId: string | null;
  centroid: GeoPoint;
  bbox: [number, number, number, number];
  boundary: GeoPolygon;
  boundaryProvenance: IBoundaryProvenance;
  overview: string;
  bestMonths: number[];
  languages: string[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const BoundaryProvenanceSchema = new Schema<IBoundaryProvenance>(
  {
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
  { _id: false },
);

const StateUtSchema = new Schema<IStateUt>(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    isoCode: { type: String, required: true, unique: true, uppercase: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: {
      en: { type: String, required: true },
      ta: { type: String },
      hi: { type: String },
    },
    kind: { type: String, enum: ["state", "union_territory"], required: true, index: true },
    curationWave: { type: Number, enum: [1, 2, 3, 4, 5], required: true, index: true },
    region: {
      type: String,
      enum: [
        "south",
        "west",
        "north",
        "central",
        "east",
        "northeast",
        "himalayan_ut",
        "islands",
      ],
      required: true,
    },
    capital: { type: String, required: true },
    wikidataId: { type: String, default: null },
    centroid: {
      type: { type: String, enum: ["Point"], required: true },
      coordinates: { type: [Number], required: true },
    },
    bbox: { type: [Number], required: true },
    boundary: {
      type: { type: String, enum: ["Polygon", "MultiPolygon"], required: true },
      coordinates: { type: Schema.Types.Mixed, required: true },
    },
    boundaryProvenance: { type: BoundaryProvenanceSchema, required: true },
    overview: { type: String, default: "" },
    bestMonths: { type: [Number], default: [10, 11, 12, 1, 2, 3] },
    languages: { type: [String], default: ["English", "Hindi"] },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true },
);

StateUtSchema.index({ centroid: "2dsphere" });

export const StateUtModel = mongoose.model<IStateUt>("StateUt", StateUtSchema);
