import { Router, Request, Response } from "express";
import mongoose from "mongoose";
import { WaterHistory } from "../models/WaterHistory.js";

const router = Router();

// Get water history for a specific patient
router.get("/:patientId", async (req: Request, res: Response): Promise<any> => {
  try {
    const { patientId } = req.params;
    
    // Safety check for ObjectId format
    if (!mongoose.Types.ObjectId.isValid(patientId)) {
      console.warn(`[WARN] Invalid patientId format received: ${patientId}. Expected ObjectId.`);
      return res.json([]); // Return empty history instead of 500 for bad IDs
    }

    const history = await WaterHistory.find({ patientId }).sort({ date: 1 });
    res.json(history);
  } catch (error: any) {
    console.error(`[ERROR] Failed to fetch water history for ${req.params.patientId}:`, error);
    res.status(500).json({ error: "Failed to fetch water history", details: error.message });
  }
});

// Add a new entry to water history
router.post("/", async (req: Request, res: Response): Promise<any> => {
  try {
    const { patientId, amountMl, date } = req.body;

    // Safety check for ObjectId format
    if (!mongoose.Types.ObjectId.isValid(patientId)) {
      console.warn(`[WARN] Invalid patientId format in POST: ${patientId}. Skipping save.`);
      return res.status(400).json({ error: "Invalid patientId format" });
    }

    const newEntry = new WaterHistory({
      patientId,
      amountMl,
      date: date ? new Date(date) : new Date()
    });
    await newEntry.save();
    res.status(201).json(newEntry);
  } catch (error: any) {
    res.status(500).json({ error: "Failed to save water history", details: error.message });
  }
});

export default router;
