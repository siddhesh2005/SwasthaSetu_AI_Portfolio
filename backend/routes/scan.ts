import { Router, Request, Response } from "express";
import axios from "axios";

const router = Router();

// Scan barcode
router.post("/barcode", async (req: Request, res: Response): Promise<any> => {
  try {
    const { barcode, patientId } = req.body;

    if (!barcode) {
      return res.status(400).json({ error: "Barcode is required" });
    }

    // Forward to Python AI server
    const aiServerUrl = process.env.AI_SERVER_URL || "http://localhost:3000";
    const response = await axios.post(`${aiServerUrl}/scan/barcode`, {
      barcode,
      patientId
    }, {
      validateStatus: (status) => status < 500 || status === 402 // Accept 402 and all status codes below 500
    });

    // Handle 402 (payment required) as a special case
    if (response.status === 402) {
      return res.status(200).json({
        success: false,
        error: "AI Service Unavailable",
        message: "The AI analysis service is temporarily unavailable due to insufficient credits. You can still log meals manually.",
        foodData: {
          foodName: "Unknown Food Item",
          quantity: "100g",
          nutrients: { calories: 0 },
          ingredients: [],
          ayurvedicAnalysis: "AI analysis unavailable. Please enter food details manually.",
          isSafe: null,
          tags: []
        }
      });
    }

    return res.status(200).json(response.data);
  } catch (error: any) {
    console.error("Barcode scan error:", error);

    // Handle specific error codes
    if (error.response?.status === 402) {
      return res.status(200).json({
        success: false,
        error: "AI Service Unavailable",
        message: "The AI analysis service is temporarily unavailable due to insufficient credits. You can still log meals manually.",
        foodData: {
          foodName: "Unknown Food Item",
          quantity: "100g",
          nutrients: { calories: 0 },
          ingredients: [],
          ayurvedicAnalysis: "AI analysis unavailable. Please enter food details manually.",
          isSafe: null,
          tags: []
        }
      });
    }

    return res.status(500).json({
      error: "Failed to scan barcode",
      details: error.response?.data || error.message
    });
  }
});

// Scan image
router.post("/image", async (req: Request, res: Response): Promise<any> => {
  try {
    const { imageData, patientId } = req.body;

    if (!imageData) {
      return res.status(400).json({ error: "Image data is required" });
    }

    // Forward to Python AI server
    const aiServerUrl = process.env.AI_SERVER_URL || "http://localhost:3000";
    const response = await axios.post(`${aiServerUrl}/scan/image`, {
      imageData,
      patientId
    }, {
      validateStatus: (status) => status < 500 || status === 402 // Accept 402 and all status codes below 500
    });

    // Handle 402 (payment required) as a special case
    if (response.status === 402) {
      return res.status(200).json({
        success: false,
        error: "AI Service Unavailable",
        message: "The AI analysis service is temporarily unavailable due to insufficient credits. You can still log meals manually.",
        foodData: {
          foodName: "Unknown Food Item",
          quantity: "100g",
          nutrients: { calories: 0 },
          ingredients: [],
          ayurvedicAnalysis: "AI analysis unavailable. Please enter food details manually.",
          isSafe: null,
          tags: []
        }
      });
    }

    return res.status(200).json(response.data);
  } catch (error: any) {
    console.error("Image scan error:", error);

    // Handle specific error codes
    if (error.response?.status === 402) {
      return res.status(200).json({
        success: false,
        error: "AI Service Unavailable",
        message: "The AI analysis service is temporarily unavailable due to insufficient credits. You can still log meals manually.",
        foodData: {
          foodName: "Unknown Food Item",
          quantity: "100g",
          nutrients: { calories: 0 },
          ingredients: [],
          ayurvedicAnalysis: "AI analysis unavailable. Please enter food details manually.",
          isSafe: null,
          tags: []
        }
      });
    }

    return res.status(500).json({
      error: "Failed to scan image",
      details: error.response?.data || error.message
    });
  }
});

export default router;