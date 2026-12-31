import mongoose, { Schema } from "mongoose";
const UserSchema = new Schema({
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, default: null },
    name: { type: String, required: true, trim: true },
    avatarUrl: { type: String, default: null },
    authProviders: { type: [String], enum: ["local", "google"], default: ["local"] },
    googleId: { type: String, default: undefined, sparse: true, unique: true },
    role: { type: String, enum: ["user", "editor", "admin"], default: "user", index: true },
    status: { type: String, enum: ["active", "suspended"], default: "active", index: true },
    failedLoginAttempts: { type: Number, default: 0 },
    lockUntil: { type: Date, default: null },
    preferences: {
        language: { type: String, enum: ["en", "ta", "hi"], default: "en" },
        homeCity: { type: String, default: null },
        homeCoordinates: { type: [Number], default: null },
        dietary: {
            type: String,
            enum: ["none", "veg", "jain", "halal", "vegan"],
            default: "none",
        },
        wheelchairAccessible: { type: Boolean, default: false },
    },
    wishlistPlaceIds: [{ type: Schema.Types.ObjectId, ref: "Place" }],
}, { timestamps: true });
export const UserModel = mongoose.model("User", UserSchema);
