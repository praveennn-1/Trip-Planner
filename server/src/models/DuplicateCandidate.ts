import mongoose, { Schema, type Document, type Types } from "mongoose";

export interface IDuplicateCandidate extends Document {
  primaryPlaceId: Types.ObjectId;
  duplicatePlaceId: Types.ObjectId;
  similarityScore: number;
  distanceMeters: number;
  status: "pending" | "merged" | "dismissed";
  resolvedBy: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const DuplicateCandidateSchema = new Schema<IDuplicateCandidate>(
  {
    primaryPlaceId: { type: Schema.Types.ObjectId, ref: "Place", required: true, index: true },
    duplicatePlaceId: { type: Schema.Types.ObjectId, ref: "Place", required: true, index: true },
    similarityScore: { type: Number, required: true },
    distanceMeters: { type: Number, required: true },
    status: {
      type: String,
      enum: ["pending", "merged", "dismissed"],
      default: "pending",
      index: true,
    },
    resolvedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true },
);

export const DuplicateCandidateModel = mongoose.model<IDuplicateCandidate>(
  "DuplicateCandidate",
  DuplicateCandidateSchema,
);
