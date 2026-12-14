import mongoose, { Schema, type Document } from "mongoose";

export interface IFestival extends Document {
  slug: string;
  name: string;
  stateCodes: string[];
  month: number;
  startDate: string;
  endDate: string;
  isLongWeekend: boolean;
  crowdImpact: "moderate" | "high" | "peak";
  recommendedSeason: "peak" | "festival_surge" | "shoulder";
  notes: string;
}

const FestivalSchema = new Schema<IFestival>(
  {
    slug: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    stateCodes: { type: [String], required: true, index: true },
    month: { type: Number, required: true, min: 1, max: 12, index: true },
    startDate: { type: String, required: true },
    endDate: { type: String, required: true },
    isLongWeekend: { type: Boolean, default: false, index: true },
    crowdImpact: {
      type: String,
      enum: ["moderate", "high", "peak"],
      default: "high",
    },
    recommendedSeason: {
      type: String,
      enum: ["peak", "festival_surge", "shoulder"],
      default: "festival_surge",
    },
    notes: { type: String, required: true },
  },
  { timestamps: true },
);

export const FestivalModel = mongoose.model<IFestival>("Festival", FestivalSchema);
