import mongoose, { Schema, Document } from "mongoose";

export interface IWaterHistory extends Document {
  patientId: mongoose.Types.ObjectId;
  amountMl: number;
  date: Date;
  createdAt: Date;
}

const WaterHistorySchema = new Schema<IWaterHistory>({
  patientId: { type: Schema.Types.ObjectId, ref: "Patient", required: true },
  amountMl: { type: Number, required: true },
  date: { type: Date, default: Date.now },
  createdAt: { type: Date, default: Date.now },
});

export const WaterHistory = mongoose.model<IWaterHistory>("WaterHistory", WaterHistorySchema);
