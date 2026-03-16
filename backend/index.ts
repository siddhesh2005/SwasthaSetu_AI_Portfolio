import "dotenv/config";
import express from "express";
import cors from "cors";
import { connectDB } from "./db.js";
import authRoutes from "./routes/auth.js";
import patientRoutes from "./routes/patients.js";
import doctorRoutes from "./routes/doctors.js";
import chatRoutes from "./routes/chat.js";
import recipeRoutes from "./routes/recipes.js";
import dietRoutes from "./routes/diet.js";

const app = express();
const PORT = process.env.PORT || 8000;

// Middleware
app.use(cors({ origin: ["http://localhost:8080", "http://localhost:5173", "http://localhost:5175", "http://localhost:5174", "http://127.0.0.1:8080"] }));
app.use(express.json());

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/patients", patientRoutes);
app.use("/api/doctors", doctorRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/recipes", recipeRoutes);
app.use("/api/diet", dietRoutes);

app.get("/api/ping", (req, res) => {
  res.json({ message: "pong", timestamp: new Date().toISOString() });
});

// Start Server
const start = async () => {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`🚀 API Server running on port ${PORT}`);
    });
  } catch (err) {
    console.error("Failed to start server:", err);
    process.exit(1);
  }
};

start();
