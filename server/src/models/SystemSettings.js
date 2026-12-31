import mongoose, { Schema } from "mongoose";
const SystemSettingsSchema = new Schema({
    _id: { type: String, default: "global" },
    aiProvider: { type: String, enum: ["gemini", "mock"], default: "gemini" },
    aiModel: { type: String, default: "gemini-2.0-flash" },
    userDailyGenCap: { type: Number, default: 10 },
    globalDailyCostUsd: { type: Number, default: 25 },
    featureFlags: {
        enableLiveWeather: { type: Boolean, default: true },
        enableOsmImports: { type: Boolean, default: true },
        enableCuratedTrips: { type: Boolean, default: true },
        enableAiPlanner: { type: Boolean, default: true },
        enableModeratedReviews: { type: Boolean, default: true },
        maintenanceMode: { type: Boolean, default: false },
    },
    updatedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
}, { timestamps: { createdAt: false, updatedAt: true } });
export const SystemSettingsModel = mongoose.model("SystemSettings", SystemSettingsSchema);
