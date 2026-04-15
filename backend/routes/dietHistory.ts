import { Router, Request, Response } from "express";
import mongoose from "mongoose";
import { DietHistory } from "../models/DietHistory.js";

const router = Router();

// Get history for a specific patient
router.get("/:patientId", async (req: Request, res: Response): Promise<any> => {
  try {
    const { patientId } = req.params;

    // Safety check for ObjectId format
    if (!mongoose.Types.ObjectId.isValid(patientId)) {
      console.warn(`[WARN] Invalid patientId format for diet-history: ${patientId}. Returning empty array.`);
      return res.json([]);
    }

    const history = await DietHistory.find({ patientId }).sort({ date: -1 });
    res.json(history);
  } catch (error: any) {
    console.error(`[ERROR] Failed to fetch diet history for ${req.params.patientId}:`, error);
    res.status(500).json({ error: "Failed to fetch diet history", details: error.message });
  }
});

// Add a new entry to diet history
router.post("/", async (req: Request, res: Response): Promise<any> => {
  try {
    const newEntry = new DietHistory(req.body);
    await newEntry.save();
    res.status(201).json(newEntry);
  } catch (error: any) {
    if (error.name === "CastError") {
      return res.status(400).json({ error: "Invalid data format. Likely patientId is not a valid ObjectId.", details: error.message });
    }
    res.status(500).json({ error: "Failed to save diet history", details: error.message });
  }
});

export default router;
