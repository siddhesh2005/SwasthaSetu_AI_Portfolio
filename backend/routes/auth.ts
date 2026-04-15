import { Router, Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { Doctor } from "../models/Doctor.js";
import { Patient } from "../models/Patient.js";
import { requireAuth } from "../middleware/auth.js";

const JWT_SECRET = process.env.JWT_SECRET || "fallback_secret_for_development_only";


const router = Router();

// ─── Register Doctor ──────────────────────────────────────────────────────────
router.post("/register/doctor", async (req: Request, res: Response): Promise<any> => {
  try {
    const { name, email, password, gender, age, phone, hospital, specialty, location, licenseNo, stateMedicalCouncil, registrationYear, bio } = req.body;

    if (!name || !email || !password || !hospital || !licenseNo || !stateMedicalCouncil || !registrationYear) {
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
      stateMedicalCouncil,
      registrationYear: parseInt(registrationYear),
      bio: bio || undefined,
      verified: false,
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

    console.log(`Login attempt: email=${email}, role=${role}`);

    if (role === "doctor") {
      const doctor = await Doctor.findOne({ email: email.toLowerCase() }).select("+passwordHash");
      if (!doctor) return res.status(401).json({ error: "Invalid email or password." });

      const isValid = await bcrypt.compare(password, doctor.passwordHash);
      if (!isValid) return res.status(401).json({ error: "Invalid email or password." });

      const token = jwt.sign({ id: String(doctor._id), role: "doctor" }, JWT_SECRET, { expiresIn: "7d" });

      console.log(`[DEBUG] Doctor found: ${doctor.email}, verified status in DB: ${doctor.verified} (Type: ${typeof doctor.verified})`);
      return res.json({
        user: { 
          id: String(doctor._id), 
          name: doctor.name, 
          email: doctor.email, 
          role: "doctor", 
          dosha: null, 
          verified: !!doctor.verified 
        },
        token,
      });
    }

    if (role === "patient") {
      const patient = await Patient.findOne({ email: email.toLowerCase() }).select("+passwordHash");
      if (!patient) return res.status(401).json({ error: "Invalid email or password." });

      if (!patient.passwordHash) {
        // Allow login for doctor-created patients without password
        const token = jwt.sign({ id: String(patient._id), role: "patient" }, JWT_SECRET, { expiresIn: "7d" });
        return res.json({
          user: { id: String(patient._id), name: patient.name, email: patient.email, role: "patient", dosha: patient.dosha || null },
          token,
        });
      }

      const isValid = await bcrypt.compare(password, patient.passwordHash);
      if (!isValid) return res.status(401).json({ error: "Invalid email or password." });

      const token = jwt.sign({ id: String(patient._id), role: "patient" }, JWT_SECRET, { expiresIn: "7d" });

      return res.json({
        user: { id: String(patient._id), name: patient.name, email: patient.email, role: "patient", dosha: patient.dosha || null },
        token,
      });
    }

    if (role === "admin") {
      const adminEmail = process.env.ADMIN_EMAIL || "admin@swasta.com";
      const adminPass = process.env.ADMIN_PASSWORD || "admin123";

      if (email !== adminEmail || password !== adminPass) {
        return res.status(401).json({ error: "Invalid admin credentials." });
      }

      const token = jwt.sign({ id: "admin-id", role: "admin" }, JWT_SECRET, { expiresIn: "7d" });

      return res.json({
        user: { id: "admin-id", name: "System Admin", email: adminEmail, role: "admin" },
        token,
      });
    }

    return res.status(400).json({ error: "Invalid role. Must be doctor, patient, or admin." });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || "Internal server error" });
  }
});

// ─── Verify Token (Me) ────────────────────────────────────────────────────────
router.get("/me", requireAuth, async (req: Request, res: Response): Promise<any> => {
  try {
    const { id, role } = req.user as { id: string, role: string };

    if (role === "doctor") {
      const doctor = await Doctor.findById(id);
      if (!doctor) return res.status(404).json({ error: "Doctor not found" });
      console.log(`[DEBUG] Me check for doctor: ${doctor.email}, verified status in DB: ${doctor.verified} (Type: ${typeof doctor.verified})`);
      return res.json({
        user: { 
          id: String(doctor._id), 
          name: doctor.name, 
          email: doctor.email, 
          role: "doctor", 
          dosha: null, 
          verified: !!doctor.verified 
        },
      });
    }

    if (role === "patient") {
      const patient = await Patient.findById(id);
      if (!patient) return res.status(404).json({ error: "Patient not found" });
      return res.json({
        user: { id: String(patient._id), name: patient.name, email: patient.email, role: "patient", dosha: patient.dosha || null },
      });
    }

    if (role === "admin") {
      return res.json({
        user: { id: "admin-id", name: "System Admin", email: req.user?.id === "admin-id" ? "admin@swasta.com" : "", role: "admin" },
      });
    }

    return res.status(400).json({ error: "Invalid role in token" });
  } catch (err: any) {
    return res.status(500).json({ error: "Server error verifying user" });
  }
});

export default router;
