import mongoose, { Schema, type Document, type Types } from "mongoose";
import type { LocaleCode, UserRole } from "@bharatyatra/shared";

export interface IUser extends Document {
  _id: Types.ObjectId;
  email: string;
  passwordHash: string | null;
  name: string;
  avatarUrl: string | null;
  authProviders: ("local" | "google")[];
  googleId: string | null;
  role: UserRole;
  status: "active" | "suspended";
  failedLoginAttempts: number;
  lockUntil: Date | null;
  preferences: {
    language: LocaleCode;
    homeCity: string | null;
    homeCoordinates: [number, number] | null;
    dietary: "none" | "veg" | "jain" | "halal" | "vegan";
    wheelchairAccessible: boolean;
  };
  wishlistPlaceIds: Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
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
  },
  { timestamps: true },
);

export const UserModel = mongoose.model<IUser>("User", UserSchema);
