import mongoose, { Schema, Document } from "mongoose";

export interface IDietaryHabit extends Document {
  patientId: mongoose.Types.ObjectId;
  habitType: string;
  description: string;
  frequency: number;
  lastObserved: Date;
  severity: "low" | "medium" | "high";
  recommendation?: string;
}

const DietaryHabitSchema = new Schema<IDietaryHabit>({
  patientId: { type: Schema.Types.ObjectId, ref: "Patient", required: true },
  habitType: { type: String, required: true },
  description: String,
  frequency: { type: Number, default: 1 },
  lastObserved: { type: Date, default: Date.now },
  severity: { type: String, enum: ["low", "medium", "high"], default: "low" },
  recommendation: String,
});

export const DietaryHabit = mongoose.model<IDietaryHabit>("DietaryHabit", DietaryHabitSchema);
