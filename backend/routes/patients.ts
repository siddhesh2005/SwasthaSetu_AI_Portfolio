import { Router, Request, Response } from "express";
import { Patient } from "../models/Patient.js";

const router = Router();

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
      emergencyContact
    } = req.body;

    const patient = await Patient.findByIdAndUpdate(
      req.params.id,
      {
        $set: {
          name,
          gender,
          dob,
          contact,
          address: typeof address === 'string' ? { city: address } : address,
          height: height ? parseFloat(height) : undefined,
          weight: weight ? parseFloat(weight) : undefined,
          allergies: typeof allergies === 'string' ? allergies.split(',').map(s=>s.trim()).filter(Boolean) : (Array.isArray(allergies) ? allergies : undefined),
          diseases: typeof diseases === 'string' ? diseases.split(',').map(s=>s.trim()).filter(Boolean) : (Array.isArray(diseases) ? diseases : undefined),
          // Additional profile fields - mapped to the model if they exist or placed in notes/history
          ...(dosha && { dosha }),
          ...(ayurvedic_category && { ayurvedic_category }),
          // Store unstructured profile data into medical_history or an extra fields object (since they aren't directly in schema)
          medical_history: medicalHistory ? [medicalHistory] : undefined,
          // For simplicity we will let Mongoose ignore fields not in schema if strict=true, or save them if strict=false.
          // In standard Mongoose, strict is true, so we can't save non-schema fields easily unless we define them as Map or Mixed.
          // We'll trust the User schema definition for any dynamically accepted fields.
        }
      },
      { new: true, runValidators: true }
    ).select("-passwordHash");

    if (!patient) {
      return res.status(404).json({ error: "Patient not found" });
    }

    return res.status(200).json({
      message: "Profile updated successfully",
      data: patient
    });
  } catch (error: any) {
    return res.status(500).json({ error: error.message || "Internal server error" });
  }
});

// Update patient diet plan
router.put("/:id/diet", async (req, res): Promise<any> => {
  try {
    const { dietPlan } = req.body;
    const patient = await Patient.findByIdAndUpdate(
      req.params.id,
      { dietPlan },
      { new: true }
    );
    if (!patient) return res.status(404).json({ error: "Patient not found" });
    res.json({ message: "Diet plan assigned successfully", patient });
  } catch (error) {
    res.status(500).json({ error: "Failed to update diet plan" });
  }
});

export default router;
