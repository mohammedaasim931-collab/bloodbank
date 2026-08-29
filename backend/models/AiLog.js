const mongoose = require("mongoose");

const aiLogSchema = new mongoose.Schema({
  requestId: { type: mongoose.Schema.Types.ObjectId, ref: "BloodRequest" },
  action: {
    type: String,
    enum: [
      "request_received",
      "admin_notified",
      "admin_approved",
      "admin_rejected",
      "auto_approved",
      "donor_contacted",
      "donor_confirmed",
      "donor_declined",
      "donor_no_reply",
      "call_placed",
      "request_fulfilled",
      "request_failed",
      "sos_broadcast",
      "reminder_sent",
      "voice_call_outcome"
    ]
  },
  message: String,
  targetName: String,
  targetPhone: String,
  bloodGroup: String,
  city: String,
  urgency: String,
  donorIndex: { type: Number, default: 0 },
  success: { type: Boolean, default: true },
  meta: { type: Object }
}, { timestamps: true });

module.exports = mongoose.model("AiLog", aiLogSchema);
