import { Router, Request, Response } from "express";
import axios from "axios";
import { requireAuth } from "../middleware/auth.js";
import fs from "fs";

const router = Router();

router.post("/", requireAuth, async (req: Request, res: Response): Promise<any> => {
  try {
    const { messagesHistory } = req.body;
    let { patientId } = req.body;

    // Log for debugging
    fs.appendFileSync("/tmp/backend.log", `[${new Date().toISOString()}] Chat request: body.patientId=${patientId}, user.id=${req.user?.id}, userKeys=${JSON.stringify(Object.keys(req.user || {}))}\n`);

    // Safety net: Use the authenticated user's ID if not provided in body
    if (!patientId || patientId === "unknown") {
      patientId = req.user?.id;
    }

    if (!messagesHistory || !Array.isArray(messagesHistory)) {
      return res.status(400).json({ error: "messagesHistory array is required" });
    }

    // Forward the request to the Python AI server for tool-calling agent processing
    const baseUrl = (process.env.AI_SERVER_URL || "http://localhost:3000").replace(/\/$/, "");
    const aiServerUrl = `${baseUrl}/chat`;
    const response = await axios.post(aiServerUrl, {
      messagesHistory,
      patientId
    });

    return res.status(200).json(response.data);
  } catch (error: any) {
    console.error("AI Chat Error:", error);
    return res.status(500).json({ error: "Failed to communicate with AI chat service" });
  }
});

export default router;
