import mongoose, { Schema, Document } from "mongoose";

export interface IDoctor extends Document {
  name: string;
  email: string;
  passwordHash: string;
  gender?: string;
  age?: number;
  phone?: string;
  hospital: string;
  specialty?: string;
  location?: string;
  licenseNo: string;
  bio?: string;
  role: string;
  createdAt: Date;
}

const DoctorSchema = new Schema<IDoctor>({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  gender: { type: String, enum: ["Male", "Female", "Other"] },
  age: { type: Number },
  phone: { type: String },
  hospital: { type: String, required: true },
  specialty: { type: String },
  location: { type: String },
  licenseNo: { type: String, required: true, unique: true },
  bio: { type: String },
  role: { type: String, default: "doctor" },
  createdAt: { type: Date, default: Date.now },
});

DoctorSchema.set("toJSON", {
  transform: (_doc, ret) => {
    delete (ret as Record<string, unknown>).passwordHash;
    return ret;
  },
});

export const Doctor = mongoose.model<IDoctor>("Doctor", DoctorSchema);
