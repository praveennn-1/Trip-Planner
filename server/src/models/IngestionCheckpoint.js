import mongoose, { Schema } from "mongoose";

/**
 * Persistent LGD district-level ingestion checklist & crash-recovery checkpoint.
 * Tracks every district across all 28 States & 8 UTs as pending | running | done | failed.
 */
const IngestionCheckpointSchema = new Schema(
  {
    stateCode: { type: String, required: true, uppercase: true, index: true },
    stateSlug: { type: String, required: true, lowercase: true },
    stateName: { type: String, required: true },
    districtSlug: { type: String, required: true, lowercase: true },
    districtName: { type: String, required: true },
    lgdCode: { type: String, default: null },
    status: {
      type: String,
      enum: ["pending", "running", "done", "failed"],
      default: "pending",
      index: true,
    },
    attempts: { type: Number, default: 0 },
    lastError: { type: String, default: null },
    placesCount: { type: Number, default: 0 },
    templesCount: { type: Number, default: 0 },
    withPhotoCount: { type: Number, default: 0 },
    imagePercent: { type: Number, default: 0 },
    sourceUsed: { type: String, default: "geofabrik_india_osm" },
    startedAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

IngestionCheckpointSchema.index({ stateCode: 1, districtSlug: 1 }, { unique: true });
IngestionCheckpointSchema.index({ status: 1, stateCode: 1, attempts: 1 });

export const IngestionCheckpointModel = mongoose.model(
  "IngestionCheckpoint",
  IngestionCheckpointSchema,
);
