import { Router, Request, Response } from "express";
import { Doctor } from "../models/Doctor.js";

const router = Router();

// Get all doctors with optional filters and search
router.get("/", async (req: Request, res: Response): Promise<any> => {
  try {
    const { search, specialty, sortBy = "rating", limit = 20 } = req.query;

    const filter: any = {};

    // Add search filter
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: "i" } },
        { specialty: { $regex: search, $options: "i" } },
        { hospital: { $regex: search, $options: "i" } },
      ];
    }

    // Add specialty filter
    if (specialty) {
      filter.specialty = { $regex: specialty, $options: "i" };
    }

    // Determine sort order
    let sortOrder: any = { rating: -1 };
    if (sortBy === "experience") {
      sortOrder = { experience: -1 };
    } else if (sortBy === "recent") {
      sortOrder = { createdAt: -1 };
    } else if (sortBy === "name") {
      sortOrder = { name: 1 };
    }

    const doctors = await Doctor.find(filter)
      .select("-passwordHash")
      .sort(sortOrder)
      .limit(parseInt(limit as string, 10));

    return res.status(200).json({
      data: doctors,
      count: doctors.length,
    });
  } catch (error: any) {
    return res
      .status(500)
      .json({ error: error.message || "Internal server error" });
  }
});

// Get top-rated doctors
router.get("/top-rated", async (req: Request, res: Response): Promise<any> => {
  try {
    const { limit = 10 } = req.query;

    const doctors = await Doctor.find()
      .select("-passwordHash")
      .sort({ rating: -1, totalRatings: -1 })
      .limit(parseInt(limit as string, 10));

    return res.status(200).json({
      data: doctors,
      count: doctors.length,
    });
  } catch (error: any) {
    return res
      .status(500)
      .json({ error: error.message || "Internal server error" });
  }
});

// Search doctors by name or ID
router.get("/search/:query", async (req: Request, res: Response): Promise<any> => {
  try {
    const { query } = req.params;

    const doctors = await Doctor.find({
      $or: [
        { name: { $regex: query, $options: "i" } },
        { specialty: { $regex: query, $options: "i" } },
        { _id: query },
      ],
    })
      .select("-passwordHash")
      .sort({ rating: -1 })
      .limit(20);

    return res.status(200).json({
      data: doctors,
      count: doctors.length,
    });
  } catch (error: any) {
    return res
      .status(500)
      .json({ error: error.message || "Internal server error" });
  }
});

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
