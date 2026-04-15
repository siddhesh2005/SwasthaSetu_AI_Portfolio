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
import dietHistoryRoutes from "./routes/dietHistory.js";
import dietaryHabitRoutes from "./routes/dietaryHabits.js";
import consultationRequestRoutes from "./routes/consultationRequests.js";
import scanRoutes from "./routes/scan.js";
import waterHistoryRoutes from "./routes/waterHistory.js";
import messagesRoutes from "./routes/messages.js";
import adminRoutes from "./routes/admin.js";
import { startWhatsAppClient } from "./whatsappReminder.js";


const app = express();
const PORT = process.env.PORT || 8000;

// Middleware
app.use(cors({ origin: ["http://localhost:8080", "http://localhost:5173", "http://localhost:5175", "http://localhost:5174", "http://127.0.0.1:8080", "http://localhost:3000"] }));
app.use(express.json());

// Request logger
app.use((req, res, next) => {
  console.log(`[API] ${new Date().toLocaleTimeString()} - ${req.method} ${req.url}`);
  next();
});

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/patients", patientRoutes);
app.use("/api/doctors", doctorRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/recipes", recipeRoutes);
app.use("/api/diet", dietRoutes);
app.use("/api/diet-history", dietHistoryRoutes);
app.use("/api/dietary-habits", dietaryHabitRoutes);
app.use("/api/consultation-requests", consultationRequestRoutes);
app.use("/api/scan", scanRoutes);
app.use("/api/water-history", waterHistoryRoutes);
app.use("/api/messages", messagesRoutes);
app.use("/api/admin", adminRoutes);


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
    // Start WhatsApp client
    startWhatsAppClient();
  } catch (err) {
    console.error("Failed to start server:", err);
    process.exit(1);
  }
};

start();
