import { Router, Request, Response } from "express";
import axios from "axios";

const router = Router();

router.post("/generate", async (req: Request, res: Response): Promise<any> => {
  try {
    const { patientName, dosha, cuisine, veg, activity, restrictions, startingDate } = req.body;

    // Forward the request to the Python AI server
    const response = await axios.post("http://localhost:8001/diet/generate", {
      patientName,
      dosha,
      cuisine,
      veg,
      activity,
      restrictions,
      startingDate
    });

    return res.status(200).json({ plan: response.data });
  } catch (error: any) {
    console.error("AI Diet Plan Gen Error:", error);
    return res.status(500).json({ error: "Failed to generate AI diet plan", details: error.message });
  }
});

export default router;
