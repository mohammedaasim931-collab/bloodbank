const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth");
const gemini = require("../services/geminiService");

// ─── Voice call endpoint - proxies Gemini API calls from frontend ───────────
router.post("/voice-chat", auth, async (req, res) => {
  try {
    if (!req.user.isAdmin) return res.status(403).json({ message: "Admin only" });

    const { conversationHistory, systemPrompt } = req.body;

    if (!conversationHistory || !systemPrompt) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    // Call Gemini API server-side using the stored API key
    const response = await gemini.chatWithDonor({
      conversationHistory,
      systemPrompt
    });

    res.json(response);
  } catch (err) {
    console.error("Voice chat error:", err);
    res.status(500).json({ message: "AI chat failed", error: err.message });
  }
});

module.exports = router;
