import { Router, Request, Response } from "express";
import mongoose from "mongoose";
import fs from "fs";
import { Patient } from "../models/Patient.js";
import { DietHistory } from "../models/DietHistory.js";
import { rescheduleForPatient, sendReminder, activeReminders } from "../whatsappReminder.js";

const router = Router();

function normalizeMealType(typeValue: unknown): "Breakfast" | "Lunch" | "Dinner" | "Snack" {
  if (!typeValue || typeof typeValue !== "string") {
    return "Breakfast";
  }

  const normalized = typeValue.trim().toLowerCase();
  if (normalized.includes("breakfast") || normalized.includes("break")) return "Breakfast";
  if (normalized.includes("lunch")) return "Lunch";
  if (normalized.includes("dinner") || normalized.includes("supper")) return "Dinner";
  if (normalized.includes("snack") || normalized.includes("tea") || normalized.includes("coffee")) return "Snack";
  return "Breakfast";
}

// Create patient profile (doctor-initiated)
router.post("/", async (req: Request, res: Response): Promise<any> => {
  try {
    const {
      name,
      email,
      gender,
      dob,
      contact,
      address,
      height,
      weight,
      allergies,
      diseases,
      ayurvedic_category,
      doctorId,
      whatsappNumber,
      enableWhatsAppReminders,
    } = req.body;

    if (!name || !email || !gender || !dob || !contact) {
      return res.status(400).json({ error: "Missing required basic fields." });
    }

    // Map ayurvedic_category to dosha if provided (basic mapping)
    const categoryToDosha: Record<string, string> = {
      Category1: "Vata",
      Category2: "Pitta",
      Category3: "Kapha",
      Category4: "Vata",
      Category5: "Pitta",
    };
    
    // Fallback to exactly mapping the category string if it happens to be valid enum
    const dosha = ayurvedic_category ? (categoryToDosha[ayurvedic_category] || (['Vata','Pitta','Kapha'].includes(ayurvedic_category) ? ayurvedic_category : undefined)) : undefined;

    const patient = await Patient.create({
      name,
      email: email.toLowerCase(),
      gender,
      dob,
      contact,
      address: address || {},
      height: height ? parseFloat(height) : undefined,
      weight: weight ? parseFloat(weight) : undefined,
      allergies: typeof allergies === 'string' ? allergies.split(',').map(s=>s.trim()).filter(Boolean) : (Array.isArray(allergies) ? allergies : []),
      diseases: typeof diseases === 'string' ? diseases.split(',').map(s=>s.trim()).filter(Boolean) : (Array.isArray(diseases) ? diseases : []),
      dosha,
      ayurvedic_category,
      addedByDoctor: doctorId || undefined,
      whatsappNumber,
      enableWhatsAppReminders: enableWhatsAppReminders || false,
    });

    return res.status(201).json({
      message: "Patient profile created successfully.",
      patient: { id: patient._id, name: patient.name, email: patient.email },
    });
  } catch (error: any) {
    if (error.code === 11000) {
       return res.status(409).json({ error: "A patient with this email already exists." });
    }
    return res.status(500).json({ error: error.message || "Internal server error" });
  }
});

// Get patient profile
router.get("/profile/:id", async (req: Request, res: Response): Promise<any> => {
  try {
    const patient = await Patient.findById(req.params.id).select("-passwordHash");
    if (!patient) {
      return res.status(404).json({ error: "Patient not found" });
    }
    return res.status(200).json({ data: patient });
  } catch (error: any) {
    return res.status(500).json({ error: error.message || "Internal server error" });
  }
});

// Update patient profile
router.put("/profile/:id", async (req: Request, res: Response): Promise<any> => {
  try {
    const {
      name,
      gender,
      dob,
      contact,
      address,
      height,
      weight,
      allergies,
      diseases,
      ayurvedic_category,
      dosha, // Allow direct dosha override
      lifestyle,
      medicalHistory,
      conditions,
      medications,
      sleepPattern,
      digestion,
      notes,
      habits,
      emergencyContact,
      whatsappNumber,
      enableWhatsAppReminders,
      breakfastTime,
      lunchTime,
      snacksTime,
      dinnerTime
    } = req.body;

    const { id: rawId } = req.params;
    const id = rawId.startsWith("P-") ? rawId.substring(2) : rawId;

    // Safety check for ObjectId format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      console.warn(`[WARN] Invalid patient ID format for update: ${id}`);
      return res.status(400).json({ error: "Invalid patient ID format" });
    }

    const updateData: any = {};
    if (name) updateData.name = name;
    if (gender) updateData.gender = gender;
    if (dob) updateData.dob = dob;
    if (contact || req.body.phone) updateData.contact = contact || req.body.phone;
    if (address) updateData.address = typeof address === 'string' ? { city: address } : address;
    if (height) {
      const parsedHeight = parseFloat(height);
      if (!isNaN(parsedHeight)) updateData.height = parsedHeight;
    }
    if (weight) {
      const parsedWeight = parseFloat(weight);
      if (!isNaN(parsedWeight)) updateData.weight = parsedWeight;
    }
    
    if (dosha) {
      // Normalize dosha to Capitalized (Vata, Pitta, Kapha)
      const normalizedDosha = dosha.charAt(0).toUpperCase() + dosha.slice(1).toLowerCase();
      if (["Vata", "Pitta", "Kapha"].includes(normalizedDosha)) {
        updateData.dosha = normalizedDosha;
      } else {
        updateData.dosha = dosha; // Fallback to raw if not one of these
      }
    }
    if (ayurvedic_category) updateData.ayurvedic_category = ayurvedic_category;
    if (whatsappNumber !== undefined) updateData.whatsappNumber = whatsappNumber;
    if (enableWhatsAppReminders !== undefined) updateData.enableWhatsAppReminders = enableWhatsAppReminders;
    if (breakfastTime) updateData.breakfastTime = breakfastTime;
    if (lunchTime) updateData.lunchTime = lunchTime;
    if (snacksTime) updateData.snacksTime = snacksTime;
    if (dinnerTime) updateData.dinnerTime = dinnerTime;
    
    // New Health Metrics
    if (lifestyle) updateData.lifestyle = lifestyle;
    if (medicalHistory) updateData.medicalHistory = medicalHistory;
    if (medications) updateData.medications = medications;
    if (habits) updateData.habits = habits;
    if (sleepPattern) updateData.sleepPattern = sleepPattern;
    if (digestion) updateData.digestion = digestion;
    if (emergencyContact) updateData.emergencyContact = emergencyContact;
    if (notes) updateData.notes = notes;

    if (req.body.allergies) {
       updateData.allergies = typeof req.body.allergies === 'string' 
         ? req.body.allergies.split(',').map((s: string)=>s.trim()).filter(Boolean) 
         : req.body.allergies;
    }
    if (req.body.conditions || req.body.diseases) {
       const cond = req.body.conditions || req.body.diseases;
       updateData.diseases = typeof cond === 'string' 
         ? cond.split(',').map((s: string)=>s.trim()).filter(Boolean) 
         : cond;
    }

    const patient = await Patient.findByIdAndUpdate(
      id,
      { $set: updateData },
      { new: true, runValidators: true }
    ).select("-passwordHash");

    if (!patient) {
      return res.status(404).json({ error: "Patient not found" });
    }

    // Reschedule WhatsApp reminders if settings changed
    try {
      await rescheduleForPatient(id);
    } catch (reminderError) {
      console.error("[ERROR] Failed to reschedule reminders:", reminderError);
      // We don't fail the whole request because the profile WAS saved successfully
    }

    return res.status(200).json({
      message: "Profile updated successfully",
      data: patient
    });
  } catch (error: any) {
    const errorLog = `[${new Date().toISOString()}] Profile update error for ID ${req.params.id}:\n${error.stack || error.message}\nPayload: ${JSON.stringify(req.body)}\n\n`;
    try {
      fs.appendFileSync('./profile_update_errors.log', errorLog);
    } catch (e) {
      console.error("[ERROR] Failed to write to log file:", e);
    }
    console.error("[CRASH] Update Profile Error:", error);
    return res.status(500).json({ error: error.message || "Internal server error" });
  }
});

// Update patient diet plan
router.put("/:id/diet", async (req, res): Promise<any> => {
  try {
    const { dietPlan, weeklyDietPlan, doctorId } = req.body;
    
    // DEBUG: Log incoming data
    console.log("[DEBUG] PUT /diet received body:", {
      dietPlan: dietPlan ? `Array length: ${dietPlan.length}` : "null",
      weeklyDietPlan: weeklyDietPlan ? `${JSON.stringify(weeklyDietPlan).substring(0, 500)}...` : "null",
      doctorId
    });
    
    const updateData: any = {};
    if (dietPlan) {
      updateData.dietPlan = dietPlan;
    }
    if (weeklyDietPlan) {
      // DEBUG: Log meals structure
      console.log("[DEBUG] weeklyDietPlan.days[0].meals sample:", JSON.stringify(weeklyDietPlan.days?.[0]?.meals?.[0], null, 2));
      
      const normalizedWeeklyDietPlan = {
        ...weeklyDietPlan,
        days: (weeklyDietPlan.days || []).map((day: any) => ({
          ...day,
          meals: (day.meals || []).map((meal: any) => ({
            ...meal,
            type: normalizeMealType(meal?.type),
          })),
        })),
        createdBy: doctorId,
        createdAt: new Date(),
      };
      
      console.log("[DEBUG] After normalization, first meal type:", normalizedWeeklyDietPlan.days?.[0]?.meals?.[0]?.type);
      
      updateData.weeklyDietPlan = normalizedWeeklyDietPlan;
    }
    
    const { id } = req.params;

    // Safety check for ObjectId format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      console.warn(`[WARN] Invalid patient ID format for diet update: ${id}`);
      return res.status(400).json({ error: "Invalid patient ID format" });
    }

    const patient = await Patient.findByIdAndUpdate(
      id,
      updateData,
      { new: true }
    );
    if (!patient) return res.status(404).json({ error: "Patient not found" });

    // Reschedule WhatsApp reminders
    await rescheduleForPatient(req.params.id);

    res.json({ message: "Diet plan assigned successfully", patient });
  } catch (error) {
    res.status(500).json({ error: "Failed to update diet plan" });
  }
});

// Test send reminder
router.post("/:id/test-reminder", async (req, res): Promise<any> => {
  try {
    const { id } = req.params;

    // Safety check for ObjectId format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      console.warn(`[WARN] Invalid patient ID format for reminder test: ${id}`);
      return res.status(400).json({ error: "Invalid patient ID format" });
    }

    const patient = await Patient.findById(id);
    if (!patient || !patient.enableWhatsAppReminders || !patient.whatsappNumber) {
      return res.status(400).json({ error: "Patient not set up for WhatsApp reminders" });
    }

    const { mealIndex = 0 } = req.body;
    const meal = patient.dietPlan?.[mealIndex];
    if (!meal) {
      return res.status(400).json({ error: "Invalid meal index" });
    }

    const chatId = `${patient.whatsappNumber}@c.us`;

    // Set up the reminder state for testing
    const key = `${patient._id}-${mealIndex}`;
    if (!activeReminders.has(key)) {
      activeReminders.set(key, {
        patientId: patient._id.toString(),
        mealIndex: mealIndex,
        status: 'initial_reminder'
      });
      console.log(`🧪 Set up test reminder state for ${patient.name}: ${key}`);
    }

    await sendReminder(chatId, meal.name, patient.name);

    res.json({ message: "Test reminder sent" });
  } catch (error) {
    res.status(500).json({ error: "Failed to send test reminder" });
  }
});

// Get patient's diet plan
router.get("/:id/diet-plan", async (req: Request, res: Response): Promise<any> => {
  try {
    const { id } = req.params;

    // Safety check for ObjectId format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      console.warn(`[WARN] Invalid patient ID format for diet-plan: ${id}`);
      return res.status(400).json({ error: "Invalid patient ID format" });
    }

    const patient = await Patient.findById(id);
    if (!patient) {
      return res.status(404).json({ error: "Patient not found" });
    }

    // DEBUG: Log what's being returned
    console.log("[DEBUG] GET /diet-plan returning weeklyDietPlan:", {
      exists: !!patient.weeklyDietPlan,
      daysCount: patient.weeklyDietPlan?.days?.length,
      firstMealSample: patient.weeklyDietPlan?.days?.[0]?.meals?.[0] ? JSON.stringify(patient.weeklyDietPlan.days[0].meals[0], null, 2) : "N/A"
    });

    // Ensure weeklyDietPlan has proper structure if it exists
    let weeklyPlan = patient.weeklyDietPlan;
    if (weeklyPlan && weeklyPlan.days) {
      weeklyPlan.days = weeklyPlan.days.map((day: any) => ({
        ...day,
        meals: (day.meals || []).map((meal: any) => ({
          ...meal,
          type: meal.type || "Breakfast", // Ensure type is always set
        })),
      }));
    }

    console.log("[DEBUG] After transformation, first meal type:", weeklyPlan?.days?.[0]?.meals?.[0]?.type);

    return res.status(200).json({
      patientId: patient._id,
      name: patient.name,
      dietPlan: patient.dietPlan || [],
      weeklyDietPlan: weeklyPlan || null,
      message: (patient.dietPlan && patient.dietPlan.length > 0) || weeklyPlan
        ? "Diet plan retrieved successfully" 
        : "No diet plan assigned yet"
    });
  } catch (error: any) {
    return res.status(500).json({ error: error.message || "Internal server error" });
  }
});

// Get patient's last 3 meals from diet history
router.get("/:id/recent-meals", async (req: Request, res: Response): Promise<any> => {
  try {
    const { id } = req.params;

    // Safety check for ObjectId format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      console.warn(`[WARN] Invalid patient ID format for recent-meals: ${id}`);
      return res.status(400).json({ error: "Invalid patient ID format" });
    }

    const patient = await Patient.findById(id);
    if (!patient) {
      return res.status(404).json({ error: "Patient not found" });
    }

    const recentMeals = await DietHistory.find({ patientId: id })
      .sort({ date: -1 })
      .limit(3);

    return res.status(200).json({
      patientId: patient._id,
      name: patient.name,
      recentMeals: recentMeals,
      totalLogged: recentMeals.length,
      message: recentMeals.length > 0 
        ? `Last ${recentMeals.length} meals retrieved successfully` 
        : "No meals logged yet"
    });
  } catch (error: any) {
    return res.status(500).json({ error: error.message || "Internal server error" });
  }
});

export default router;
