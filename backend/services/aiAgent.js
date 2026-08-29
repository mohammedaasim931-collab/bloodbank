require("dotenv").config();
const User = require("../models/User");
const BloodRequest = require("../models/BloodRequest");
const AiLog = require("../models/AiLog");
const whatsapp = require("./whatsappService");
const callSvc = require("./callService");
const gemini = require("./geminiService");

const activeTimers = {};
let autonomyEnabled = true;

function setAutonomy(val) { autonomyEnabled = !!val; }
function getAutonomy() { return autonomyEnabled; }

function rankDonors(donors, requestCity) {
  return donors
    .map(donor => {
      let score = 0;
      if (donor.city?.toLowerCase() === requestCity?.toLowerCase()) score += 3;
      if (donor.lastDonationDate) {
        const days = Math.floor((Date.now() - new Date(donor.lastDonationDate)) / 86400000);
        if (days >= 90) score += 2;
        else if (days >= 60) score += 1;
      } else {
        score += 2;
      }
      score += Math.min(donor.donationStreak || 0, 3);
      return { ...donor.toObject(), _score: score, _donor: donor };
    })
    .sort((a, b) => b._score - a._score);
}

async function log(requestId, action, message, extra = {}) {
  try {
    await AiLog.create({ requestId, action, message, ...extra });
    console.log(`[AI Agent] ${action}: ${message}`);
  } catch (e) {
    console.error("Log error:", e.message);
  }
}

function cancelTimers(requestId) {
  const rid = requestId.toString();
  if (activeTimers[rid]) {
    clearTimeout(activeTimers[rid].adminTimer);
    clearTimeout(activeTimers[rid].donorTimer);
    delete activeTimers[rid];
  }
}

async function handleNewRequest(request) {
  const rid = request._id.toString();

  await log(rid, "request_received",
    `New ${request.urgency} request for ${request.bloodGroup} in ${request.city} by ${request.receiverName}`);

  const rawDonors = await User.find({
    bloodGroup: request.bloodGroup, isAdmin: false, role: "user", isAvailable: true
  });
  const eligible = rawDonors.filter(d => d.age >= 18 && d.canDonate);
  const ranked = rankDonors(eligible, request.city);

  if (ranked.length === 0) {
    await log(rid, "request_failed", "No eligible donors found for this blood group.");
    await whatsapp.notifyAdminNewRequest({
      requestId: rid, receiverName: request.receiverName, bloodGroup: request.bloodGroup,
      city: request.city, urgency: request.urgency, waitMinutes: 0, donorCount: 0
    });
    return;
  }

  const waitMinutes = request.urgency === "emergency"
    ? parseInt(process.env.EMERGENCY_WAIT_MINUTES || 5)
    : parseInt(process.env.NORMAL_WAIT_MINUTES || 15);

  await whatsapp.notifyReceiver({
    receiverPhone: request.receiverPhone, receiverName: request.receiverName,
    bloodGroup: request.bloodGroup, status: "searching"
  });

  await whatsapp.notifyAdminNewRequest({
    requestId: rid, receiverName: request.receiverName, bloodGroup: request.bloodGroup,
    city: request.city, urgency: request.urgency, waitMinutes, donorCount: ranked.length
  });

  await log(rid, "admin_notified",
    `Admin notified. ${ranked.length} ranked donors ready. Waiting ${waitMinutes} min for reply.`,
    { urgency: request.urgency, bloodGroup: request.bloodGroup, city: request.city });

  if (request.urgency === "emergency") {
    await callSvc.callAdminEmergency({
      bloodGroup: request.bloodGroup, city: request.city, receiverName: request.receiverName
    });
    await log(rid, "call_placed", `Emergency call placed to admin`);
  }

  const donorList = ranked;

  const adminTimer = setTimeout(async () => {
    const fresh = await BloodRequest.findById(request._id);
    if (fresh?.status !== "pending") return;

    if (!autonomyEnabled) {
      await log(rid, "auto_approved", "Autonomy is OFF — skipping auto-proceed. Admin must act manually.");
      return;
    }

    await whatsapp.notifyAdminAutoProceed({
      requestId: rid, bloodGroup: request.bloodGroup, city: request.city, urgency: request.urgency
    });
    await log(rid, "auto_approved", `No admin reply in ${waitMinutes} min — auto-proceeding autonomously`);

    await contactNextDonor(request, donorList, 0);
  }, waitMinutes * 60 * 1000);

  activeTimers[rid] = { adminTimer, donorTimer: null };
}

async function contactNextDonor(request, rankedDonors, index) {
  const rid = request._id.toString();

  if (index >= rankedDonors.length) {
    await whatsapp.notifyAdminAllDonorsFailed({
      bloodGroup: request.bloodGroup, city: request.city, totalTried: rankedDonors.length
    });
    await whatsapp.notifyReceiver({
      receiverPhone: request.receiverPhone, receiverName: request.receiverName,
      bloodGroup: request.bloodGroup, status: "failed"
    });
    await log(rid, "request_failed", `All ${rankedDonors.length} donors contacted — none confirmed.`);

    // Leave status as pending so admin can still see/act on it manually — do NOT mark rejected automatically
    return;
  }

  const donorObj = rankedDonors[index];
  const donor = donorObj._donor || donorObj;

  const daysSince = donor.lastDonationDate
    ? Math.floor((Date.now() - new Date(donor.lastDonationDate)) / 86400000)
    : null;

  const aiMessage = await gemini.generateDonorMessage({
    donorName: donor.fullName, bloodGroup: request.bloodGroup, city: request.city,
    urgency: request.urgency, donorDonationCount: donor.donationCount,
    daysSinceLastDonation: daysSince, patientReason: request.reason
  });

  await whatsapp.contactDonor({
    donorPhone: donor.phone, donorName: donor.fullName, bloodGroup: request.bloodGroup,
    city: request.city, urgency: request.urgency, requestId: rid, geminiMessage: aiMessage
  });

  await log(rid, "donor_contacted",
    `Contacted donor #${index + 1}: ${donor.fullName} (${donor.bloodGroup}, ${donor.city}) — score: ${donorObj._score}`,
    { targetName: donor.fullName, targetPhone: donor.phone, donorIndex: index });

  if (request.urgency === "emergency") {
    setTimeout(async () => {
      await callSvc.callDonorEmergency({
        donorPhone: donor.phone, donorName: donor.fullName,
        bloodGroup: request.bloodGroup, city: request.city
      });
      await log(rid, "call_placed", `Emergency call placed to donor ${donor.fullName}`);
    }, 2 * 60 * 1000);
  }

  const donorWaitMs = parseInt(process.env.DONOR_REPLY_WAIT_MINUTES || 10) * 60 * 1000;

  const donorTimer = setTimeout(async () => {
    await log(rid, "donor_no_reply",
      `No reply from ${donor.fullName} in ${process.env.DONOR_REPLY_WAIT_MINUTES || 10} min — trying next donor`,
      { targetName: donor.fullName, donorIndex: index });
    await contactNextDonor(request, rankedDonors, index + 1);
  }, donorWaitMs);

  if (!activeTimers[rid]) activeTimers[rid] = {};
  activeTimers[rid].donorTimer = donorTimer;
  activeTimers[rid].currentDonorIndex = index;
  activeTimers[rid].rankedDonors = rankedDonors;
  activeTimers[rid].request = request;
}

async function handleAdminReply(body, requestId) {
  const reply = body.trim().toUpperCase();
  const rid = requestId?.toString();
  if (!rid) return;

  const request = await BloodRequest.findById(rid);
  if (!request || request.status !== "pending") return;

  if (reply === "YES") {
    cancelTimers(rid);
    const rawDonors = await User.find({
      bloodGroup: request.bloodGroup, isAdmin: false, role: "user", isAvailable: true
    });
    const eligible = rawDonors.filter(d => d.age >= 18 && d.canDonate);
    const ranked = rankDonors(eligible, request.city);

    await log(rid, "admin_approved", "Admin approved autonomous operation. Contacting donors now.");
    await contactNextDonor(request, ranked, 0);

  } else if (reply === "NO") {
    cancelTimers(rid);
    await log(rid, "admin_rejected", "Admin chose to handle this manually. AI agent stepping back.");
    await whatsapp.sendWhatsApp(
      process.env.ADMIN_WHATSAPP.replace("whatsapp:", ""),
      `Understood. I have stepped back for request ${rid}. Please handle it manually from the admin panel.`
    );
  }
}

async function handleDonorReply(donorPhone, body, requestId) {
  const reply = body.trim().toUpperCase();
  const rid = requestId?.toString();
  if (!rid) return;

  const request = await BloodRequest.findById(rid);
  if (!request || request.status !== "pending") return;

  const donor = await User.findOne({ phone: donorPhone });
  if (!donor) return;

  if (reply === "YES") {
    cancelTimers(rid);

    await log(rid, "donor_confirmed",
      `${donor.fullName} confirmed donation for ${request.bloodGroup} in ${request.city}`,
      { targetName: donor.fullName, targetPhone: donorPhone });

    await whatsapp.notifyAdminDonorConfirmed({
      donorName: donor.fullName, donorPhone: donor.phone, bloodGroup: request.bloodGroup,
      city: request.city, receiverName: request.receiverName
    });

    await whatsapp.notifyReceiver({
      receiverPhone: request.receiverPhone, receiverName: request.receiverName,
      bloodGroup: request.bloodGroup, status: "found"
    });

    request.interestedDonors.push({
      donor: donor._id, donorName: donor.fullName, donorPhone: donor.phone, donorCity: donor.city
    });
    request.status = "approved"; // mark fulfilled so analytics/admin panel reflect it
    await request.save();

    await log(rid, "request_fulfilled", `Request marked as fulfilled — donor confirmed.`);

  } else if (reply === "NO") {
    await log(rid, "donor_declined",
      `${donor.fullName} declined. Moving to next donor.`,
      { targetName: donor.fullName, donorIndex: activeTimers[rid]?.currentDonorIndex });

    if (activeTimers[rid]?.donorTimer) clearTimeout(activeTimers[rid].donorTimer);
    const nextIndex = (activeTimers[rid]?.currentDonorIndex || 0) + 1;
    const rankedDonors = activeTimers[rid]?.rankedDonors || [];
    await contactNextDonor(request, rankedDonors, nextIndex);
  }
}

// Called by the browser-based AI voice call feature (ai_donor_call ported into admin panel)
// when the donor agrees/declines live on a voice call, so it shows up in the same log + status flow.
async function handleVoiceCallOutcome({ requestId, donorId, donorName, outcome, availableAt }) {
  const rid = requestId?.toString();

  if (rid) {
    const request = await BloodRequest.findById(rid);
    if (request && request.status === "pending") {
      if (outcome === "agreed") {
        const donor = donorId ? await User.findById(donorId) : null;
        if (donor) {
          request.interestedDonors.push({
            donor: donor._id, donorName: donor.fullName, donorPhone: donor.phone, donorCity: donor.city
          });
        }
        request.status = "approved";
        await request.save();
        cancelTimers(rid);
      }
    }
  }

  await log(rid || null, "voice_call_outcome",
    `Voice call with ${donorName || "donor"} ended — outcome: ${outcome}${availableAt ? " (available at " + availableAt + ")" : ""}`,
    { targetName: donorName, success: outcome === "agreed" });
}

async function broadcastSOS(requestId) {
  const request = await BloodRequest.findById(requestId);
  if (!request) return { error: "Request not found" };

  const rawDonors = await User.find({
    bloodGroup: request.bloodGroup, isAdmin: false, role: "user", isAvailable: true
  });
  const eligible = rawDonors.filter(d => d.age >= 18 && d.canDonate);

  await log(requestId, "sos_broadcast",
    `SOS broadcast sent to ${eligible.length} donors for ${request.bloodGroup} in ${request.city}`);

  const results = await whatsapp.broadcastSOS({
    donors: eligible, bloodGroup: request.bloodGroup, city: request.city,
    receiverName: request.receiverName, requestId: requestId.toString()
  });

  return { sent: eligible.length, results };
}

async function sendEligibilityReminders() {
  const sixtyDaysAgo = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000);
  const sixtyOneDaysAgo = new Date(Date.now() - 61 * 24 * 60 * 60 * 1000);

  const donors = await User.find({
    isAdmin: false, role: "user",
    lastDonationDate: { $gte: sixtyOneDaysAgo, $lte: sixtyDaysAgo }
  });

  for (const donor of donors) {
    await whatsapp.sendDonationReminder({
      donorPhone: donor.phone, donorName: donor.fullName, bloodGroup: donor.bloodGroup
    });
    await log(null, "reminder_sent", `Donation reminder sent to ${donor.fullName}`,
      { targetName: donor.fullName, targetPhone: donor.phone });
    await new Promise(r => setTimeout(r, 500));
  }

  return donors.length;
}

module.exports = {
  handleNewRequest, handleAdminReply, handleDonorReply, handleVoiceCallOutcome,
  broadcastSOS, sendEligibilityReminders, cancelTimers, setAutonomy, getAutonomy
};
