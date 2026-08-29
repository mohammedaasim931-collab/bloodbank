const express = require("express");
const cors = require("cors");
require("dotenv").config();
const connectDB = require('./config/db');

const authRoutes = require("./routes/authRoutes");
const donorRoutes = require("./routes/donorRoutes");
const requestRoutes = require("./routes/requestRoutes");
const eventRoutes = require("./routes/eventRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const aiRoutes = require("./routes/aiRoutes");
const voiceRoutes = require("./routes/voiceRoutes");

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: false })); // needed for Twilio webhooks

// MongoDB Connection (single source of truth: config/db.js)
connectDB()
  .then(async () => {
    await createAdminAccount();
    startCronJobs();
  })
  .catch(err => console.log("❌ Post-connect setup error:", err));

// Create hardcoded admin account
async function createAdminAccount() {
  const User = require("./models/User");
  const bcrypt = require("bcryptjs");
  const existing = await User.findOne({ username: "admin" });
  if (!existing) {
    const hashed = await bcrypt.hash("123456789", 10);
    await User.create({
      username: "admin",
      password: hashed,
      fullName: "Administrator",
      role: "admin",
      phone: process.env.ADMIN_WHATSAPP ? process.env.ADMIN_WHATSAPP.replace("whatsapp:", "") : "0000000000",
      city: "HQ",
      bloodGroup: "O+",
      dob: new Date("1990-01-01"),
      weight: 70,
      isAdmin: true
    });
    console.log("✅ Admin account created");
  }
}

// Daily cron: send eligibility reminders at 9 AM
function startCronJobs() {
  const aiAgent = require("./services/aiAgent");
  function scheduleDailyReminder() {
    const now = new Date();
    const next9am = new Date();
    next9am.setHours(9, 0, 0, 0);
    if (now >= next9am) next9am.setDate(next9am.getDate() + 1);
    const msUntil9am = next9am - now;
    setTimeout(async () => {
      console.log("⏰ Running daily eligibility reminders...");
      const count = await aiAgent.sendEligibilityReminders();
      console.log(`✅ Reminders sent to ${count} donors`);
      scheduleDailyReminder();
    }, msUntil9am);
    console.log(`⏰ Next reminder run in ${Math.round(msUntil9am / 60000)} minutes`);
  }
  scheduleDailyReminder();
}

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/donors", donorRoutes);
app.use("/api/requests", requestRoutes);
app.use("/api/events", eventRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/voice", voiceRoutes);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});
