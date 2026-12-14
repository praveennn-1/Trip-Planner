import mongoose, { Schema, type Document, type Types } from "mongoose";

export interface IErrorReport extends Document {
  placeId: Types.ObjectId;
  userId: Types.ObjectId | null;
  reporterEmail: string | null;
  field: string;
  currentValue: string | null;
  suggestedValue: string;
  note: string;
  sourceUrl: string | null;
  status: "open" | "in_review" | "resolved" | "rejected";
  resolvedBy: Types.ObjectId | null;
  resolutionNote: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const ErrorReportSchema = new Schema<IErrorReport>(
  {
    placeId: { type: Schema.Types.ObjectId, ref: "Place", required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", default: null },
    reporterEmail: { type: String, default: null },
    field: { type: String, required: true, trim: true },
    currentValue: { type: String, default: null },
    suggestedValue: { type: String, required: true, trim: true },
    note: { type: String, default: "", trim: true },
    sourceUrl: { type: String, default: null },
    status: {
      type: String,
      enum: ["open", "in_review", "resolved", "rejected"],
      default: "open",
      index: true,
    },
    resolvedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    resolutionNote: { type: String, default: null },
  },
  { timestamps: true },
);

export const ErrorReportModel = mongoose.model<IErrorReport>(
  "ErrorReport",
  ErrorReportSchema,
);
