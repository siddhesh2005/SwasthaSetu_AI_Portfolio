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
  lifestyle?: string;
  medicalHistory?: string;
  medications?: string;
  habits?: string;
  sleepPattern?: string;
  digestion?: string;
  emergencyContact?: string;
  notes?: string;
  quizAnswers?: Record<string, number>;
  role: string;
  addedByDoctor?: mongoose.Types.ObjectId;
  dietPlan?: Array<{
    time: string;
    name: string;
    calories: number;
    waterMl?: number;
  }>;
  weeklyDietPlan?: {
    startDate: string; // ISO date string (YYYY-MM-DD)
    endDate: string; // ISO date string (YYYY-MM-DD)
    days: Array<{
      day: string;
      date: number;
      month: string;
      meals: Array<{
        type: "Breakfast" | "Lunch" | "Dinner" | "Snack";
        name: string;
        calories: number;
        protein?: number;
        carbs?: number;
        fat?: number;
        vitamins?: string[];
        ayur?: {
          dosha?: string;
          rasa: string;
          properties: string[];
        };
        properties?: string[];
      }>;
    }>;
    createdBy?: mongoose.Types.ObjectId; // Doctor ID
    createdAt?: Date;
  };
  whatsappNumber?: string;
  enableWhatsAppReminders?: boolean;
  breakfastTime?: string;
  lunchTime?: string;
  snacksTime?: string;
  dinnerTime?: string;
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
  lifestyle: String,
  medicalHistory: String,
  medications: String,
  habits: String,
  sleepPattern: String,
  digestion: String,
  emergencyContact: String,
  notes: String,
  quizAnswers: { type: Map, of: Number },
  role: { type: String, default: "patient" },
  addedByDoctor: { type: Schema.Types.ObjectId, ref: "Doctor" },
  dietPlan: [{
    time: String,
    name: String,
    calories: Number,
    waterMl: Number,
  }],
  weeklyDietPlan: {
    startDate: String, // ISO date string (YYYY-MM-DD)
    endDate: String, // ISO date string (YYYY-MM-DD)
    days: [{
      day: String,
      date: Number,
      month: String,
      meals: [{
        type: { type: String, enum: ["Breakfast", "Lunch", "Dinner", "Snack"] },
        name: String,
        calories: Number,
        protein: Number,
        carbs: Number,
        fat: Number,
        vitamins: [String],
        ayur: {
          dosha: String,
          rasa: String,
          properties: [String],
        },
        properties: [String],
      }],
    }],
    createdBy: { type: Schema.Types.ObjectId, ref: "Doctor" },
    createdAt: { type: Date, default: Date.now },
  },
  whatsappNumber: String,
  enableWhatsAppReminders: { type: Boolean, default: false },
  breakfastTime: { type: String, default: "08:00" },
  lunchTime: { type: String, default: "13:00" },
  snacksTime: { type: String, default: "17:00" },
  dinnerTime: { type: String, default: "20:00" },
  createdAt: { type: Date, default: Date.now },
});

PatientSchema.set("toJSON", {
  transform: (_doc, ret) => {
    delete (ret as any).passwordHash;
    return ret;
  },
});

export const Patient = mongoose.model<IPatient>("Patient", PatientSchema);
