const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth");
const AiLog = require("../models/AiLog");
const BloodRequest = require("../models/BloodRequest");
const User = require("../models/User");
const Donation = require("../models/Donation");
const aiAgent = require("../services/aiAgent");
const gemini = require("../services/geminiService");

// ─── Twilio Webhook: Receives WhatsApp replies ─────────────────────────────
router.post("/webhook", async (req, res) => {
  try {
    const body = req.body.Body || "";
    const from = req.body.From || "";
    const phone = from.replace("whatsapp:", "");

    console.log(`📩 WhatsApp reply from ${phone}: "${body}"`);

    const refMatch = body.match(/[0-9a-f]{24}/i);
    const requestId = refMatch ? refMatch[0] : null;
    const adminPhone = process.env.ADMIN_WHATSAPP?.replace("whatsapp:", "");

    if (phone === adminPhone) {
      await aiAgent.handleAdminReply(body, requestId);
    } else {
      await aiAgent.handleDonorReply(phone, body, requestId);
    }

    res.set("Content-Type", "text/xml");
    res.send("<Response></Response>");
  } catch (err) {
    console.error("Webhook error:", err.message);
    res.set("Content-Type", "text/xml");
    res.send("<Response></Response>");
  }
});

// ─── GET AI activity log (admin only) ────────────────────────────────────────
router.get("/logs", auth, async (req, res) => {
  try {
    if (!req.user.isAdmin) return res.status(403).json({ message: "Admin only" });
    const logs = await AiLog.find()
      .populate("requestId", "bloodGroup city urgency receiverName")
      .sort({ createdAt: -1 })
      .limit(100);
    res.json(logs);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.get("/logs/:requestId", auth, async (req, res) => {
  try {
    if (!req.user.isAdmin) return res.status(403).json({ message: "Admin only" });
    const logs = await AiLog.find({ requestId: req.params.requestId }).sort({ createdAt: 1 });
    res.json(logs);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// ─── Toggle AI autonomy ───────────────────────────────────────────────────────
router.post("/autonomy", auth, async (req, res) => {
  try {
    if (!req.user.isAdmin) return res.status(403).json({ message: "Admin only" });
    const { enabled } = req.body;
    aiAgent.setAutonomy(enabled);
    res.json({ autonomyEnabled: aiAgent.getAutonomy(), message: `AI autonomy ${enabled ? "enabled" : "disabled"}` });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.get("/autonomy", auth, async (req, res) => {
  res.json({ autonomyEnabled: aiAgent.getAutonomy() });
});

// ─── Manual trigger: Admin approves AI to act on a request ──────────────────
router.post("/approve/:requestId", auth, async (req, res) => {
  try {
    if (!req.user.isAdmin) return res.status(403).json({ message: "Admin only" });
    await aiAgent.handleAdminReply("YES", req.params.requestId);
    res.json({ message: "AI agent activated for this request" });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// ─── SOS Broadcast ───────────────────────────────────────────────────────────
router.post("/sos/:requestId", auth, async (req, res) => {
  try {
    if (!req.user.isAdmin) return res.status(403).json({ message: "Admin only" });
    const result = await aiAgent.broadcastSOS(req.params.requestId);
    res.json(result);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// ─── GET case summary for a request (Gemini) ─────────────────────────────────
router.get("/summary/:requestId", auth, async (req, res) => {
  try {
    if (!req.user.isAdmin) return res.status(403).json({ message: "Admin only" });

    const request = await BloodRequest.findById(req.params.requestId);
    if (!request) return res.status(404).json({ message: "Request not found" });

    const rawDonors = await User.find({
      bloodGroup: request.bloodGroup, isAdmin: false, role: "user", isAvailable: true
    });
    const eligible = rawDonors.filter(d => d.age >= 18 && d.canDonate);
    const topDonor = eligible.find(d => d.city?.toLowerCase() === request.city?.toLowerCase()) || eligible[0];

    const summary = await gemini.generateCaseSummary({
      receiverName: request.receiverName, bloodGroup: request.bloodGroup, city: request.city,
      urgency: request.urgency, reason: request.reason, matchingDonors: eligible.length, topDonor
    });

    res.json({ summary: summary || "No summary available at this time." });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// ─── GET analytics / demand stats ────────────────────────────────────────────
router.get("/analytics", auth, async (req, res) => {
  try {
    if (!req.user.isAdmin) return res.status(403).json({ message: "Admin only" });

    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    const [requests, donations, users] = await Promise.all([
      BloodRequest.find({ createdAt: { $gte: thirtyDaysAgo } }),
      Donation.find({ createdAt: { $gte: thirtyDaysAgo } }),
      User.find({ isAdmin: false, role: "user" })
    ]);

    const bloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
    const demandByGroup = bloodGroups.map(bg => ({
      bloodGroup: bg,
      requests: requests.filter(r => r.bloodGroup === bg).length,
      donations: donations.filter(d => d.bloodGroup === bg).length
    }));

    const fulfilled = requests.filter(r => r.status === "approved").length;
    const pending = requests.filter(r => r.status === "pending").length;
    const rejected = requests.filter(r => r.status === "rejected").length;
    const emergencyCount = requests.filter(r => r.urgency === "emergency").length;
    const urgentCount = requests.filter(r => r.urgency === "urgent").length;

    const totalDonors = users.filter(u => u.age >= 18).length;
    const availableDonors = users.filter(u => u.age >= 18 && u.canDonate && u.isAvailable).length;

    const stats = { demandByGroup, fulfilled, pending, rejected, emergencyCount, urgentCount, totalDonors, availableDonors };
    const forecast = await gemini.generateForecastInsight({ stats });

    res.json({ ...stats, aiForecast: forecast });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// ─── Manual send eligibility reminders ───────────────────────────────────────
router.post("/reminders", auth, async (req, res) => {
  try {
    if (!req.user.isAdmin) return res.status(403).json({ message: "Admin only" });
    const count = await aiAgent.sendEligibilityReminders();
    res.json({ message: `Reminders sent to ${count} eligible donors` });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// ─── Voice call outcome (from the in-panel browser AI voice call feature) ───
router.post("/voice-outcome", auth, async (req, res) => {
  try {
    if (!req.user.isAdmin) return res.status(403).json({ message: "Admin only" });
    const { requestId, donorId, donorName, outcome, availableAt } = req.body;
    await aiAgent.handleVoiceCallOutcome({ requestId, donorId, donorName, outcome, availableAt });
    res.json({ message: "Outcome logged" });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// ─── Donor list for the voice-call picker ────────────────────────────────────
router.get("/voice-donors/:requestId", auth, async (req, res) => {
  try {
    if (!req.user.isAdmin) return res.status(403).json({ message: "Admin only" });
    const request = await BloodRequest.findById(req.params.requestId);
    if (!request) return res.status(404).json({ message: "Request not found" });

    const rawDonors = await User.find({
      bloodGroup: request.bloodGroup, isAdmin: false, role: "user", isAvailable: true
    });
    const eligible = rawDonors.filter(d => d.age >= 18 && d.canDonate);
    res.json(eligible.map(d => ({
      id: d._id, name: d.fullName, bloodType: d.bloodGroup, location: d.city,
      lastDonated: d.lastDonationDate ? Math.floor((Date.now() - new Date(d.lastDonationDate)) / 86400000) + " days ago" : "Never donated",
      phone: d.phone
    })));
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;
