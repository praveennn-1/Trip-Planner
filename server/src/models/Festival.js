import mongoose, { Schema } from "mongoose";
const FestivalSchema = new Schema({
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
    category: {
        type: String,
        enum: ["Religion", "Culture", "Tradition", "Harvest", "Tribal & Fair"],
        default: "Culture",
        index: true,
    },
    tradition: { type: String, default: "" },
    highlight: { type: String, default: "" },
    notes: { type: String, required: true },
}, { timestamps: true });
export const FestivalModel = mongoose.model("Festival", FestivalSchema);
