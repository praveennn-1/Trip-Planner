import mongoose, { Schema } from "mongoose";
const ImportJobSchema = new Schema({
    pipeline: {
        type: String,
        enum: [
            "osm_overpass",
            "wikidata_wikipedia",
            "unesco_asi",
            "protected_areas",
            "data_gov_in",
            "nationwide_seed",
        ],
        required: true,
        index: true,
    },
    stateCode: { type: String, default: null, uppercase: true },
    status: {
        type: String,
        enum: ["queued", "running", "completed", "failed"],
        default: "queued",
        index: true,
    },
    stats: {
        fetched: { type: Number, default: 0 },
        inserted: { type: Number, default: 0 },
        updated: { type: Number, default: 0 },
        deduplicated: { type: Number, default: 0 },
        rejectedPolygon: { type: Number, default: 0 },
        errors: { type: Number, default: 0 },
    },
    logs: { type: [String], default: [] },
    quarantinedRecords: {
        type: [
            {
                name: String,
                coordinates: [Number],
                reason: String,
            },
        ],
        default: [],
    },
    triggeredBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    startedAt: { type: Date, default: null },
    finishedAt: { type: Date, default: null },
}, { timestamps: { createdAt: true, updatedAt: false } });
export const ImportJobModel = mongoose.model("ImportJob", ImportJobSchema);
