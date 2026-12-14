import mongoose, { Schema, type Document, type Types } from "mongoose";

export interface IGenerationLog extends Document {
  userId: Types.ObjectId | null;
  tripId: Types.ObjectId | null;
  stateCode: string;
  provider: string;
  aiModel: string;
  tokensUsed: number;
  estimatedCostUsd: number;
  latencyMs: number;
  status: "success" | "failed" | "cap_blocked";
  createdAt: Date;
}

const GenerationLogSchema = new Schema<IGenerationLog>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", default: null, index: true },
    tripId: { type: Schema.Types.ObjectId, ref: "Trip", default: null },
    stateCode: { type: String, required: true, uppercase: true },
    provider: { type: String, required: true },
    aiModel: { type: String, required: true },
    tokensUsed: { type: Number, default: 0 },
    estimatedCostUsd: { type: Number, default: 0 },
    latencyMs: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ["success", "failed", "cap_blocked"],
      default: "success",
      index: true,
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

export const GenerationLogModel = mongoose.model<IGenerationLog>(
  "GenerationLog",
  GenerationLogSchema,
);
