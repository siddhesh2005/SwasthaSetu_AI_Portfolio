import mongoose, { Schema, Document } from "mongoose";

export interface IMessage extends Document {
  senderId: mongoose.Types.ObjectId;
  senderModel: "Patient" | "Doctor";
  receiverId: mongoose.Types.ObjectId;
  receiverModel: "Patient" | "Doctor";
  content: string;
  isRead: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const MessageSchema = new Schema<IMessage>(
  {
    senderId: {
      type: Schema.Types.ObjectId,
      required: true,
      refPath: 'senderModel'
    },
    senderModel: {
      type: String,
      required: true,
      enum: ['Patient', 'Doctor']
    },
    receiverId: {
      type: Schema.Types.ObjectId,
      required: true,
      refPath: 'receiverModel'
    },
    receiverModel: {
      type: String,
      required: true,
      enum: ['Patient', 'Doctor']
    },
    content: {
      type: String,
      required: true,
      trim: true
    },
    isRead: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true
  }
);

// Optimize queries for conversations
MessageSchema.index({ senderId: 1, receiverId: 1, createdAt: -1 });

export const Message = mongoose.model<IMessage>("Message", MessageSchema);
