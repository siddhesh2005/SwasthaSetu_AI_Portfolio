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
    const response = await axios.post("http://localhost:8001/recipes/generate", {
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
