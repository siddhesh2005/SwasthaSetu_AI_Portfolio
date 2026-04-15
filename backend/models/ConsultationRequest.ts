import mongoose, { Schema, Document } from "mongoose";

export interface IConsultationRequest extends Document {
  patientId: mongoose.Types.ObjectId;
  doctorId: mongoose.Types.ObjectId;
  status: "pending" | "accepted" | "rejected" | "completed";
  message?: string;
  requestedAt: Date;
  acceptedAt?: Date;
  rejectedAt?: Date;
  completedAt?: Date;
  notes?: string;
  doctorNotes?: string;
}

const ConsultationRequestSchema = new Schema<IConsultationRequest>({
  patientId: {
    type: Schema.Types.ObjectId,
    ref: "Patient",
    required: true,
  },
  doctorId: {
    type: Schema.Types.ObjectId,
    ref: "Doctor",
    required: true,
  },
  status: {
    type: String,
    enum: ["pending", "accepted", "rejected", "completed"],
    default: "pending",
  },
  message: {
    type: String,
    maxlength: 1000,
  },
  requestedAt: {
    type: Date,
    default: Date.now,
  },
  acceptedAt: Date,
  rejectedAt: Date,
  completedAt: Date,
  notes: String,
  doctorNotes: String,
});

// Indexes for faster queries
ConsultationRequestSchema.index({ doctorId: 1, status: 1 });
ConsultationRequestSchema.index({ patientId: 1, status: 1 });
ConsultationRequestSchema.index({ requestedAt: -1 });

export const ConsultationRequest = mongoose.model<IConsultationRequest>(
  "ConsultationRequest",
  ConsultationRequestSchema
);
