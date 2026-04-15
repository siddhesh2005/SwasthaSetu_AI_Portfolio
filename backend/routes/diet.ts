import { Router, Request, Response } from "express";
import axios from "axios";

const router = Router();

router.post("/generate", async (req: Request, res: Response): Promise<any> => {
  try {
    const { patientName, dosha, cuisine, veg, activity, restrictions, startingDate } = req.body;

    // Diagnostic Log
    const baseUrl = (process.env.AI_SERVER_URL || "http://localhost:3000").replace(/\/$/, "");
    const aiServerUrl = `${baseUrl}/diet/generate`;
    console.log(`AI Server URL: ${aiServerUrl}`);
    console.log(`Request Body:`, { patientName, dosha, cuisine, veg, activity, restrictions, startingDate });

    // Forward the request to the Python AI server
    const response = await axios.post(aiServerUrl, {
      patientName,
      dosha,
      cuisine,
      veg,
      activity,
      restrictions,
      startingDate
    });

    console.log("AI Server response received successfully");
    return res.status(200).json({ plan: response.data });
  } catch (error: any) {
    console.error("AI Diet Plan Gen Error Details:");
    if (error.response) {
      console.error(`Status: ${error.response.status}`);
      console.error(`Data:`, error.response.data);
    } else {
      console.error(`Message: ${error.message}`);
    }
    return res.status(500).json({ error: "Failed to generate AI diet plan", details: error.message });
  }
});

export default router;
