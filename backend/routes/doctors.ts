import { Router, Request, Response } from "express";
import { Doctor } from "../models/Doctor.js";

const router = Router();

// Get doctor profile
router.get("/profile/:id", async (req: Request, res: Response): Promise<any> => {
  try {
    const doctor = await Doctor.findById(req.params.id).select("-passwordHash");
    if (!doctor) {
      return res.status(404).json({ error: "Doctor not found" });
    }
    return res.status(200).json({ data: doctor });
  } catch (error: any) {
    return res.status(500).json({ error: error.message || "Internal server error" });
  }
});

// Update doctor profile
router.put("/profile/:id", async (req: Request, res: Response): Promise<any> => {
  try {
    const {
      name,
      gender,
      age,
      phone,
      hospital,
      specialty,
      location,
      licenseNo,
      address,
      bio
    } = req.body;

    const doctor = await Doctor.findByIdAndUpdate(
      req.params.id,
      {
        $set: {
          name,
          gender,
          age,
          phone,
          hospital,
          specialty,
          location,
          licenseNo,
          address,
          bio
        }
      },
      { new: true, runValidators: true }
    ).select("-passwordHash");

    if (!doctor) {
      return res.status(404).json({ error: "Doctor not found" });
    }

    return res.status(200).json({
      message: "Profile updated successfully",
      data: doctor
    });
  } catch (error: any) {
    return res.status(500).json({ error: error.message || "Internal server error" });
  }
});

export default router;
