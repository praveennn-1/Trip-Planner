import mongoose, { Schema, type Types } from "mongoose";

export interface ISystemSettings {
  _id: string;
  aiProvider: "gemini" | "mock";
  aiModel: string;
  userDailyGenCap: number;
  globalDailyCostUsd: number;
  featureFlags: {
    enableLiveWeather: boolean;
    enableOsmImports: boolean;
    enableCuratedTrips: boolean;
    enableAiPlanner: boolean;
    enableModeratedReviews: boolean;
    maintenanceMode: boolean;
  };
  updatedBy: Types.ObjectId | null;
  updatedAt: Date;
}

const SystemSettingsSchema = new Schema<ISystemSettings>(
  {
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
  },
  { timestamps: { createdAt: false, updatedAt: true } },
);

export const SystemSettingsModel = mongoose.model<ISystemSettings>(
  "SystemSettings",
  SystemSettingsSchema,
);
