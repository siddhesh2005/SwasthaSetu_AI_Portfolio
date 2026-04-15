import mongoose, { Schema, Document } from "mongoose";

export interface IDietHistory extends Document {
  patientId: mongoose.Types.ObjectId;
  date: Date;
  mealType: "breakfast" | "lunch" | "dinner" | "snack";
  foodName: string;
  nutrients: {
    calories: number;
    protein?: number;
    carbs?: number;
    fat?: number;
  };
  barcode?: string;
  ingredients?: string[];
  ayurvedicAnalysis?: string;
  isSafe?: boolean;
  createdAt: Date;
}

const DietHistorySchema = new Schema<IDietHistory>({
  patientId: { type: Schema.Types.ObjectId, ref: "Patient", required: true },
  date: { type: Date, default: Date.now },
  mealType: { type: String, enum: ["breakfast", "lunch", "dinner", "snack"], default: "snack" },
  foodName: { type: String, required: true },
  nutrients: {
    calories: Number,
    protein: Number,
    carbs: Number,
    fat: Number,
  },
  barcode: String,
  ingredients: [String],
  ayurvedicAnalysis: String,
  isSafe: Boolean,
  createdAt: { type: Date, default: Date.now },
});

export const DietHistory = mongoose.model<IDietHistory>("DietHistory", DietHistorySchema);
