import mongoose, { Schema, type Types } from "mongoose";

export interface IReview {
  placeId: Types.ObjectId;
  userId: Types.ObjectId;
  userName: string;
  rating: number;
  comment: string;
  photoUrl: string | null;
  photoAttribution: string | null;
  status: "pending" | "approved" | "rejected";
  moderatedBy: Types.ObjectId | null;
  moderationNote: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const ReviewSchema = new Schema<IReview>(
  {
    placeId: { type: Schema.Types.ObjectId, ref: "Place", required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    userName: { type: String, required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, required: true, trim: true, maxlength: 1500 },
    photoUrl: { type: String, default: null },
    photoAttribution: { type: String, default: null },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
      index: true,
    },
    moderatedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    moderationNote: { type: String, default: null },
  },
  { timestamps: true },
);

export const ReviewModel = mongoose.model<IReview>("Review", ReviewSchema);
