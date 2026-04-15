import { Router, Request, Response } from "express";
import { ConsultationRequest } from "../models/ConsultationRequest.js";
import { Doctor } from "../models/Doctor.js";
import { Patient } from "../models/Patient.js";

const router = Router();

// Create a consultation request
router.post("/", async (req: Request, res: Response): Promise<any> => {
  try {
    const { patientId, doctorId, message } = req.body;

    if (!patientId || !doctorId) {
      return res
        .status(400)
        .json({ error: "Patient ID and Doctor ID are required" });
    }

    // Check if patient and doctor exist
    const patient = await Patient.findById(patientId);
    const doctor = await Doctor.findById(doctorId);

    if (!patient) {
      return res.status(404).json({ error: "Patient not found" });
    }

    if (!doctor) {
      return res.status(404).json({ error: "Doctor not found" });
    }

    // Check if request already exists
    const existingRequest = await ConsultationRequest.findOne({
      patientId,
      doctorId,
      status: { $in: ["pending", "accepted"] },
    });

    if (existingRequest) {
      return res.status(400).json({
        error: "An active consultation request with this doctor already exists",
      });
    }

    const consultationRequest = new ConsultationRequest({
      patientId,
      doctorId,
      message,
      requestedAt: new Date(),
    });

    await consultationRequest.save();

    // Populate for response
    await consultationRequest.populate("patientId", "name email dosha");
    await consultationRequest.populate("doctorId", "name specialty hospital");

    return res.status(201).json({
      message: "Consultation request created successfully",
      data: consultationRequest,
    });
  } catch (error: any) {
    return res.status(500).json({
      error: error.message || "Internal server error",
    });
  }
});

// Get all consultation requests for a doctor
router.get("/doctor/:doctorId", async (req: Request, res: Response): Promise<any> => {
  try {
    const { doctorId } = req.params;
    const { status } = req.query;

    const filter: any = { doctorId };
    if (status && status !== "all") {
      filter.status = status;
    }

    const requests = await ConsultationRequest.find(filter)
      .populate("patientId", "name email dosha gender age contact height weight")
      .sort({ requestedAt: -1 });

    return res.status(200).json({
      data: requests,
      count: requests.length,
    });
  } catch (error: any) {
    return res.status(500).json({
      error: error.message || "Internal server error",
    });
  }
});

// Get all consultation requests for a patient
router.get("/patient/:patientId", async (req: Request, res: Response): Promise<any> => {
  try {
    const { patientId } = req.params;
    const { status } = req.query;

    const filter: any = { patientId };
    if (status && status !== "all") {
      filter.status = status;
    }

    const requests = await ConsultationRequest.find(filter)
      .populate("doctorId", "name specialty hospital rating bio phone")
      .sort({ requestedAt: -1 });

    return res.status(200).json({
      data: requests,
      count: requests.length,
    });
  } catch (error: any) {
    return res.status(500).json({
      error: error.message || "Internal server error",
    });
  }
});

// Accept a consultation request
router.put(
  "/:id/accept",
  async (req: Request, res: Response): Promise<any> => {
    try {
      const { id } = req.params;

      const consultationRequest = await ConsultationRequest.findByIdAndUpdate(
        id,
        {
          $set: {
            status: "accepted",
            acceptedAt: new Date(),
          },
        },
        { new: true, runValidators: true }
      )
        .populate("patientId", "name email dosha")
        .populate("doctorId", "name specialty hospital");

      if (!consultationRequest) {
        return res.status(404).json({ error: "Consultation request not found" });
      }

      return res.status(200).json({
        message: "Consultation request accepted",
        data: consultationRequest,
      });
    } catch (error: any) {
      return res.status(500).json({
        error: error.message || "Internal server error",
      });
    }
  }
);

// Reject a consultation request
router.put(
  "/:id/reject",
  async (req: Request, res: Response): Promise<any> => {
    try {
      const { id } = req.params;
      const { reason } = req.body;

      const consultationRequest = await ConsultationRequest.findByIdAndUpdate(
        id,
        {
          $set: {
            status: "rejected",
            rejectedAt: new Date(),
            doctorNotes: reason,
          },
        },
        { new: true, runValidators: true }
      )
        .populate("patientId", "name email dosha")
        .populate("doctorId", "name specialty hospital");

      if (!consultationRequest) {
        return res.status(404).json({ error: "Consultation request not found" });
      }

      return res.status(200).json({
        message: "Consultation request rejected",
        data: consultationRequest,
      });
    } catch (error: any) {
      return res.status(500).json({
        error: error.message || "Internal server error",
      });
    }
  }
);

// Get consultation request by ID
router.get("/:id", async (req: Request, res: Response): Promise<any> => {
  try {
    const { id } = req.params;

    const consultationRequest = await ConsultationRequest.findById(id)
      .populate("patientId")
      .populate("doctorId");

    if (!consultationRequest) {
      return res.status(404).json({ error: "Consultation request not found" });
    }

    return res.status(200).json({
      data: consultationRequest,
    });
  } catch (error: any) {
    return res.status(500).json({
      error: error.message || "Internal server error",
    });
  }
});

export default router;
