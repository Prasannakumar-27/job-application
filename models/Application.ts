import mongoose, { Schema, InferSchemaType, models, model } from "mongoose";

const ApplicationSchema = new Schema(
  {
    reference: { type: String, required: true, unique: true, index: true },
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, default: "" },
    city: { type: String, required: true, trim: true },
    portfolio: { type: String, default: "" },
    role: { type: String, required: true },
    experience: { type: Number, required: true, min: 0, max: 40 },
    noticePeriod: { type: String, required: true },
    salary: { type: String, default: "" },
    motivation: { type: String, required: true },
    startDate: { type: String, required: true },
    referral: { type: String, required: true },
    privacy: { type: Boolean, required: true },
    submittedAt: { type: Date, required: true, default: Date.now },
  },
  { timestamps: true, collection: "applications" }
);

export type ApplicationRecord = InferSchemaType<typeof ApplicationSchema>;

export const ApplicationModel =
  models.Application || model<ApplicationRecord>("Application", ApplicationSchema);
