import mongoose, { Schema } from "mongoose";
const AuditLogSchema = new Schema({
    actorId: { type: Schema.Types.ObjectId, ref: "User", default: null, index: true },
    actorRole: {
        type: String,
        enum: ["user", "editor", "admin", "system"],
        required: true,
    },
    action: { type: String, required: true, index: true },
    targetType: { type: String, required: true },
    targetId: { type: String, required: true },
    diff: { type: Schema.Types.Mixed, default: undefined },
}, { timestamps: { createdAt: true, updatedAt: false } });
export const AuditLogModel = mongoose.model("AuditLog", AuditLogSchema);
