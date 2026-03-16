import { Router, Request, Response } from "express";
import axios from "axios";

const router = Router();

router.post("/", async (req: Request, res: Response): Promise<any> => {
  try {
    const { messagesHistory } = req.body; // Expecting an array of { role: 'user' | 'assistant', content: string }

    if (!messagesHistory || !Array.isArray(messagesHistory)) {
      return res.status(400).json({ error: "messagesHistory array is required" });
    }

    // Forward the request to the Python AI server
    const response = await axios.post("http://localhost:8001/chat", {
      messagesHistory
    });

    return res.status(200).json(response.data);
  } catch (error: any) {
    console.error("AI Chat Error:", error);
    return res.status(500).json({ error: "Failed to communicate with AI chat service" });
  }
});

export default router;
