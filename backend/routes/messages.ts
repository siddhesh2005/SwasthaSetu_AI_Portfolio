import { Router, Request, Response } from "express";
import { Message } from "../models/Message.js";
import { requireAuth } from "../middleware/auth.js";
import { Patient } from "../models/Patient.js";
import { Doctor } from "../models/Doctor.js";
import mongoose from "mongoose";

const router = Router();

// Send a message
router.post("/", requireAuth, async (req: Request, res: Response): Promise<any> => {
  try {
    const { receiverId, receiverModel, content } = req.body;
    const senderId = req.user?.id;
    const senderModel = req.user?.role === "patient" ? "Patient" : "Doctor";

    if (!receiverId || !receiverModel || !content) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    const newMessage = await Message.create({
      senderId,
      senderModel,
      receiverId,
      receiverModel,
      content
    });

    return res.status(201).json(newMessage);
  } catch (error) {
    console.error("Failed to send message:", error);
    return res.status(500).json({ error: "Failed to send message" });
  }
});

// Get message history with another user
router.get("/history/:otherId", requireAuth, async (req: Request, res: Response): Promise<any> => {
  try {
    const currentUserId = req.user?.id;
    const otherId = req.params.otherId;

    const messages = await Message.find({
      $or: [
        { senderId: currentUserId, receiverId: otherId },
        { senderId: otherId, receiverId: currentUserId }
      ]
    }).sort({ createdAt: 1 });

    return res.status(200).json(messages);
  } catch (error) {
    console.error("Failed to fetch message history:", error);
    return res.status(500).json({ error: "Failed to fetch message history" });
  }
});

// Get all conversations for the current user
router.get("/conversations", requireAuth, async (req: Request, res: Response): Promise<any> => {
  try {
    const userId = new mongoose.Types.ObjectId(req.user?.id);

    // Group by conversation partner
    const messages = await Message.find({
      $or: [{ senderId: userId }, { receiverId: userId }]
    }).sort({ createdAt: -1 });

    const conversationsMap = new Map();

    for (const msg of messages) {
      const otherId = msg.senderId.toString() === userId.toString() 
        ? msg.receiverId.toString() 
        : msg.senderId.toString();
      
      const otherModel = msg.senderId.toString() === userId.toString()
        ? msg.receiverModel
        : msg.senderModel;

      if (!conversationsMap.has(otherId)) {
        // Fetch user details for the conversation list
        let otherUser: any = null;
        if (otherModel === "Doctor") {
          otherUser = await Doctor.findById(otherId).select("name specialty profileImage");
        } else {
          otherUser = await Patient.findById(otherId).select("name profileImage");
        }

        conversationsMap.set(otherId, {
          otherId,
          otherModel,
          otherName: otherUser?.name || "Unknown User",
          otherSpecialty: otherUser?.specialty,
          otherImage: otherUser?.profileImage,
          lastMessage: msg.content,
          lastMessageTime: msg.createdAt,
          unreadCount: 0
        });
      }

      if (!msg.isRead && msg.receiverId.toString() === userId.toString()) {
        const conv = conversationsMap.get(otherId);
        conv.unreadCount += 1;
      }
    }

    return res.status(200).json(Array.from(conversationsMap.values()));
  } catch (error) {
    console.error("Failed to fetch conversations:", error);
    return res.status(500).json({ error: "Failed to fetch conversations" });
  }
});

// Mark messages as read
router.put("/read/:otherId", requireAuth, async (req: Request, res: Response): Promise<any> => {
  try {
    const userId = req.user?.id;
    const otherId = req.params.otherId;

    await Message.updateMany(
      { senderId: otherId, receiverId: userId, isRead: false },
      { $set: { isRead: true } }
    );

    return res.status(200).json({ success: true });
  } catch (error) {
    console.error("Failed to mark messages as read:", error);
    return res.status(500).json({ error: "Failed to mark messages as read" });
  }
});

export default router;
