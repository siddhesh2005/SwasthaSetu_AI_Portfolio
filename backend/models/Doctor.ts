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
  stateMedicalCouncil: string;
  registrationYear: number;
  bio?: string;
  role: string;
  rating?: number;
  totalRatings?: number;
  reviews?: Array<{
    patientId: string;
    rating: number;
    comment?: string;
    createdAt: Date;
  }>;
  availability?: {
    days?: string[];
    startTime?: string;
    endTime?: string;
  };
  experience?: number;
  profileImage?: string;
  verified?: boolean;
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
  stateMedicalCouncil: { type: String, required: true },
  registrationYear: { type: Number, required: true },
  bio: { type: String },
  role: { type: String, default: "doctor" },
  verified: { type: Boolean, default: false },
  rating: { type: Number, default: 4.5, min: 0, max: 5 },
  totalRatings: { type: Number, default: 0 },
  reviews: [
    {
      patientId: String,
      rating: { type: Number, min: 1, max: 5 },
      comment: String,
      createdAt: { type: Date, default: Date.now },
    },
  ],
  availability: {
    days: [String],
    startTime: String,
    endTime: String,
  },
  experience: { type: Number, default: 0 },
  profileImage: String,
  createdAt: { type: Date, default: Date.now },
});

DoctorSchema.set("toJSON", {
  transform: (_doc, ret) => {
    delete (ret as unknown as Record<string, unknown>).passwordHash;
    return ret;
  },
});

export const Doctor = mongoose.model<IDoctor>("Doctor", DoctorSchema);
