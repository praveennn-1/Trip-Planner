import mongoose, { Schema } from "mongoose";
const GenerationLogSchema = new Schema({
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
}, { timestamps: { createdAt: true, updatedAt: false } });
export const GenerationLogModel = mongoose.model("GenerationLog", GenerationLogSchema);
