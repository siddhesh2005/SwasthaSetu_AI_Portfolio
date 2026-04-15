import { Router, Request, Response } from "express";
import { DietaryHabit } from "../models/DietaryHabit.js";

const router = Router();

// Get habits for a specific patient
router.get("/:patientId", async (req: Request, res: Response): Promise<any> => {
  try {
    const { patientId } = req.params;
    const habits = await DietaryHabit.find({ patientId });
    res.json(habits);
  } catch (error: any) {
    res.status(500).json({ error: "Failed to fetch dietary habits", details: error.message });
  }
});

// Create or update a dietary habit log
router.post("/", async (req: Request, res: Response): Promise<any> => {
  try {
    const { patientId, habitType, description, severity, recommendation } = req.body;
    
    // Find existing habit to increment frequency
    let habit = await DietaryHabit.findOne({ patientId, habitType });
    if (habit) {
      habit.frequency += 1;
      habit.lastObserved = new Date();
      if (description) habit.description = description;
      if (severity) habit.severity = severity;
      if (recommendation) habit.recommendation = recommendation;
      await habit.save();
    } else {
      habit = new DietaryHabit(req.body);
      await habit.save();
    }
    
    res.status(201).json(habit);
  } catch (error: any) {
    res.status(500).json({ error: "Failed to save dietary habit", details: error.message });
  }
});

export default router;
