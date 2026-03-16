import mongoose, { Schema, Document } from "mongoose";

export interface IPatient extends Document {
  name: string;
  email: string;
  passwordHash?: string;
  gender: string;
  dob: string;
  contact: string;
  address?: { city?: string; state?: string; country?: string };
  height?: number;
  weight?: number;
  allergies?: string[];
  diseases?: string[];
  dosha?: string;
  ayurvedic_category?: string;
  quizAnswers?: Record<string, number>;
  role: string;
  addedByDoctor?: mongoose.Types.ObjectId;
  dietPlan?: Array<{
    time: string;
    name: string;
    calories: number;
    waterMl?: number;
  }>;
  createdAt: Date;
}

const PatientSchema = new Schema<IPatient>({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, select: false },
  gender: { type: String, required: true },
  dob: { type: String, required: true },
  contact: { type: String, required: true },
  address: {
    city: String,
    state: String,
    country: String,
  },
  height: Number,
  weight: Number,
  allergies: [String],
  diseases: [String],
  dosha: { type: String, enum: ["Vata", "Pitta", "Kapha"] },
  ayurvedic_category: String,
  quizAnswers: { type: Map, of: Number },
  role: { type: String, default: "patient" },
  addedByDoctor: { type: Schema.Types.ObjectId, ref: "Doctor" },
  dietPlan: [{
    time: String,
    name: String,
    calories: Number,
    waterMl: Number,
  }],
  createdAt: { type: Date, default: Date.now },
});

PatientSchema.set("toJSON", {
  transform: (_doc, ret) => {
    delete (ret as any).passwordHash;
    return ret;
  },
});

export const Patient = mongoose.model<IPatient>("Patient", PatientSchema);
