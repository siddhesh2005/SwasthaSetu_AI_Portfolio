import { Router, Request, Response } from "express";
import axios from "axios";

const router = Router();

router.post("/generate", async (req: Request, res: Response): Promise<any> => {
  try {
    const { meal, dosha } = req.body;

    if (!meal) {
      return res.status(400).json({ error: "meal name is required to generate a recipe" });
    }

    // Forward the request to the Python AI server
    const baseUrl = (process.env.AI_SERVER_URL || "http://localhost:3000").replace(/\/$/, "");
    const aiServerUrl = `${baseUrl}/recipes/generate`;
    const response = await axios.post(aiServerUrl, {
      meal,
      dosha
    });

    return res.status(200).json({ recipe: response.data });
  } catch (error: any) {
    console.error("AI Recipe Gen Error:", error);
    return res.status(500).json({ error: "Failed to generate AI recipe", details: error.message });
  }
});

export default router;
