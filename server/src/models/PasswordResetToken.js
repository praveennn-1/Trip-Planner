import mongoose, { Schema } from "mongoose";
const PasswordResetTokenSchema = new Schema({
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    tokenHash: { type: String, required: true, unique: true },
    expiresAt: { type: Date, required: true, expires: 0 },
    usedAt: { type: Date, default: null },
}, { timestamps: true });
export const PasswordResetTokenModel = mongoose.model("PasswordResetToken", PasswordResetTokenSchema);
