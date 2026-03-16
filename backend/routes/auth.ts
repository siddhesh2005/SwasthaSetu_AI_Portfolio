import { Router, Request, Response } from "express";
import bcrypt from "bcryptjs";
import { Doctor } from "../models/Doctor.js";
import { Patient } from "../models/Patient.js";

const router = Router();

// ─── Register Doctor ──────────────────────────────────────────────────────────
router.post("/register/doctor", async (req: Request, res: Response): Promise<any> => {
  try {
    const { name, email, password, gender, age, phone, hospital, specialty, location, licenseNo, bio } = req.body;

    if (!name || !email || !password || !hospital || !licenseNo) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    const existing = await Doctor.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({ error: "An account with this email already exists." });
    }

    const existingLicense = await Doctor.findOne({ licenseNo });
    if (existingLicense) {
      return res.status(409).json({ error: "This license number is already registered." });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const doctor = await Doctor.create({
      name, email: email.toLowerCase(), passwordHash,
      gender: gender || "Other",
      age: age ? parseInt(age) : undefined,
      phone: phone || undefined,
      hospital,
      specialty: specialty || "General Practice",
      location: location || undefined,
      licenseNo,
      bio: bio || undefined,
    });

    return res.status(201).json({
      message: "Doctor registered successfully",
      doctor: { id: doctor._id, name: doctor.name, email: doctor.email },
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || "Internal server error" });
  }
});

// ─── Register Patient (self) ──────────────────────────────────────────────────
router.post("/register/patient", async (req: Request, res: Response): Promise<any> => {
  try {
    const { name, email, password, gender, dob, contact, address, height, weight, allergies, diseases, dosha, quizAnswers } = req.body;

    if (!name || !email || !password || !dob || !gender || !contact) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    const existing = await Patient.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({ error: "An account with this email already exists." });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const patient = await Patient.create({
      name, email: email.toLowerCase(), passwordHash, gender, dob, contact, address,
      height: height ? parseFloat(height) : undefined,
      weight: weight ? parseFloat(weight) : undefined,
      allergies: Array.isArray(allergies) ? allergies : [],
      diseases: Array.isArray(diseases) ? diseases : [],
      dosha: dosha || undefined,
      quizAnswers: quizAnswers || {},
    });

    return res.status(201).json({
      message: "Patient registered successfully",
      patient: { id: patient._id, name: patient.name, email: patient.email },
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || "Internal server error" });
  }
});

// ─── Login ────────────────────────────────────────────────────────────────────
router.post("/login", async (req: Request, res: Response): Promise<any> => {
  try {
    const { email, password, role } = req.body;

    if (!email || !password || !role) {
      return res.status(400).json({ error: "Email, password, and role are required" });
    }

    if (role === "doctor") {
      const doctor = await Doctor.findOne({ email: email.toLowerCase() }).select("+passwordHash");
      if (!doctor) return res.status(401).json({ error: "Invalid email or password." });

      const isValid = await bcrypt.compare(password, doctor.passwordHash);
      if (!isValid) return res.status(401).json({ error: "Invalid email or password." });

      return res.json({
        user: { id: String(doctor._id), name: doctor.name, email: doctor.email, role: "doctor", dosha: null },
      });
    }

    if (role === "patient") {
      const patient = await Patient.findOne({ email: email.toLowerCase() }).select("+passwordHash");
      if (!patient) return res.status(401).json({ error: "Invalid email or password." });

      if (!patient.passwordHash) {
        return res.status(401).json({ error: "This account was created by a doctor. Please contact your doctor for access." });
      }

      const isValid = await bcrypt.compare(password, patient.passwordHash);
      if (!isValid) return res.status(401).json({ error: "Invalid email or password." });

      return res.json({
        user: { id: String(patient._id), name: patient.name, email: patient.email, role: "patient", dosha: patient.dosha || null },
      });
    }

    return res.status(400).json({ error: "Invalid role. Must be doctor or patient." });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || "Internal server error" });
  }
});

export default router;
