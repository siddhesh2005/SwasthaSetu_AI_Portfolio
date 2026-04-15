import { Router, Request, Response } from "express";
import { Doctor } from "../models/Doctor.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

// Middleware to ensure user is admin
const requireAdmin = (req: Request, res: Response, next: any) => {
  if (!req.user || req.user.role !== "admin") {
    return res.status(403).json({ error: "Access denied. Admin only." });
  }
  next();
};

// GET /api/admin/all-doctors
router.get("/all-doctors", requireAuth, requireAdmin, async (req: Request, res: Response): Promise<any> => {
  try {
    const doctors = await Doctor.find().sort({ createdAt: -1 });
    console.log(`[DEBUG ADMIN] Fetching all doctors. Count: ${doctors.length}`);
    return res.json({ doctors });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || "Failed to fetch doctors" });
  }
});

// GET /api/admin/pending-doctors

// POST /api/admin/verify-doctor/:id
router.post("/verify-doctor/:id", requireAuth, requireAdmin, async (req: Request, res: Response): Promise<any> => {
  try {
    const { id } = req.params;
    
    const doctor = await Doctor.findByIdAndUpdate(
      id,
      { verified: true },
      { new: true }
    );

    if (!doctor) {
      console.log(`[DEBUG ADMIN] Failed to verify: Doctor ${id} not found`);
      return res.status(404).json({ error: "Doctor not found" });
    }

    console.log(`[DEBUG ADMIN] Successfully verified doctor: ${doctor.email}. Status now: ${doctor.verified}`);
    return res.json({ message: "Doctor verified successfully", doctor });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || "Failed to verify doctor" });
  }
});

export default router;
