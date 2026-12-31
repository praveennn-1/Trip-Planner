import mongoose, { Schema } from "mongoose";
const RefreshTokenSchema = new Schema({
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    tokenHash: { type: String, required: true, unique: true },
    familyId: { type: String, required: true, index: true },
    expiresAt: { type: Date, required: true, index: { expireAfterSeconds: 0 } },
    revokedAt: { type: Date, default: null },
    userAgent: { type: String, default: "unknown" },
}, { timestamps: { createdAt: true, updatedAt: false } });
export const RefreshTokenModel = mongoose.model("RefreshToken", RefreshTokenSchema);
