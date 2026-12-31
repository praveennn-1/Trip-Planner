import mongoose, { Schema } from "mongoose";
const ErrorReportSchema = new Schema({
    placeId: { type: Schema.Types.ObjectId, ref: "Place", required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", default: null },
    reporterEmail: { type: String, default: null },
    field: { type: String, required: true, trim: true },
    currentValue: { type: String, default: null },
    suggestedValue: { type: String, required: true, trim: true },
    note: { type: String, default: "", trim: true },
    sourceUrl: { type: String, default: null },
    status: {
        type: String,
        enum: ["open", "in_review", "resolved", "rejected"],
        default: "open",
        index: true,
    },
    resolvedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    resolutionNote: { type: String, default: null },
}, { timestamps: true });
export const ErrorReportModel = mongoose.model("ErrorReport", ErrorReportSchema);
