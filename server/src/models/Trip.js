import mongoose, { Schema } from "mongoose";
const TripSchema = new Schema({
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
}, {
    timestamps: true,
    toJSON: {
        transform(_doc, ret) {
            delete ret.draftTokenHash;
            return ret;
        },
    },
});
export const TripModel = mongoose.model("Trip", TripSchema);
