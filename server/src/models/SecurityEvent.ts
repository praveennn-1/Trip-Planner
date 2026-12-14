import mongoose, { Schema, type Document, type Types } from "mongoose";

export type SecurityEventType =
  | "LOGIN_FAILED"
  | "ACCOUNT_LOCKED"
  | "PASSWORD_RESET_REQUESTED"
  | "PASSWORD_RESET_COMPLETED"
  | "ACCESS_DENIED"
  | "RATE_LIMIT_HIT"
  | "CORS_REJECTED"
  | "CSRF_BLOCKED"
  | "VALIDATION_FAILURE"
  | "ADMIN_ACTION";

export interface ISecurityEvent extends Document {
  _id: Types.ObjectId;
  eventType: SecurityEventType;
  severity: "info" | "warn" | "critical";
  requestId?: string;
  ip?: string;
  userId?: string | null;
  emailMasked?: string | null;
  method?: string;
  path?: string;
  statusCode?: number;
  summary: string;
  createdAt: Date;
}

const SecurityEventSchema = new Schema<ISecurityEvent>(
  {
    eventType: {
      type: String,
      enum: [
        "LOGIN_FAILED",
        "ACCOUNT_LOCKED",
        "PASSWORD_RESET_REQUESTED",
        "PASSWORD_RESET_COMPLETED",
        "ACCESS_DENIED",
        "RATE_LIMIT_HIT",
        "CORS_REJECTED",
        "CSRF_BLOCKED",
        "VALIDATION_FAILURE",
        "ADMIN_ACTION",
      ],
      required: true,
      index: true,
    },
    severity: {
      type: String,
      enum: ["info", "warn", "critical"],
      default: "warn",
      index: true,
    },
    requestId: { type: String },
    ip: { type: String },
    userId: { type: String, default: null, index: true },
    emailMasked: { type: String, default: null },
    method: { type: String },
    path: { type: String },
    statusCode: { type: Number },
    summary: { type: String, required: true },
    createdAt: { type: Date, default: Date.now, expires: 90 * 24 * 60 * 60 },
  },
  { versionKey: false },
);

SecurityEventSchema.index({ createdAt: -1 });

export const SecurityEventModel = mongoose.model<ISecurityEvent>(
  "SecurityEvent",
  SecurityEventSchema,
);
