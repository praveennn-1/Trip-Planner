import mongoose, { Schema, type Document, type Types } from "mongoose";
import type { UserRole } from "@bharatyatra/shared";

export interface IAuditLog extends Document {
  actorId: Types.ObjectId | null;
  actorRole: UserRole | "system";
  action: string;
  targetType: string;
  targetId: string;
  diff?: Record<string, unknown>;
  createdAt: Date;
}

const AuditLogSchema = new Schema<IAuditLog>(
  {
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
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

export const AuditLogModel = mongoose.model<IAuditLog>("AuditLog", AuditLogSchema);
