import mongoose, { Schema } from "mongoose";
const DuplicateCandidateSchema = new Schema({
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
}, { timestamps: true });
export const DuplicateCandidateModel = mongoose.model("DuplicateCandidate", DuplicateCandidateSchema);
