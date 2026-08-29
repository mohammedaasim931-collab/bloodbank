require("dotenv").config();
const twilio = require("twilio");

const client = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);

const FROM = process.env.TWILIO_WHATSAPP_FROM;

async function sendWhatsApp(to, body) {
  try {
    let cleaned = to.replace("whatsapp:", "").trim();
if (!cleaned.startsWith("+")) {
  cleaned = `+91${cleaned}`;
}
const toFormatted = `whatsapp:${cleaned}`;
    const msg = await client.messages.create({ from: FROM, to: toFormatted, body });
    console.log(`✅ WhatsApp sent to ${to} | SID: ${msg.sid}`);
    return { success: true, sid: msg.sid };
  } catch (err) {
    console.error(`❌ WhatsApp failed to ${to}:`, err.message);
    return { success: false, error: err.message };
  }
}

async function notifyAdminNewRequest({ requestId, receiverName, bloodGroup, city, urgency, waitMinutes, donorCount }) {
  const urgencyEmoji = urgency === "emergency" ? "🚨 EMERGENCY" : urgency === "urgent" ? "⚠️ URGENT" : "🩸 Normal";
  const body =
    `${urgencyEmoji} — New Blood Request\n\n` +
    `Patient: ${receiverName}\n` +
    `Blood Group: ${bloodGroup}\n` +
    `City: ${city}\n` +
    `Matching donors found: ${donorCount}\n\n` +
    `Should I contact donors autonomously?\n` +
    `Reply *YES* to let me handle it now\n` +
    `Reply *NO* to handle it yourself\n\n` +
    `⏳ Auto-proceeds in ${waitMinutes} min if no reply\n` +
    `Request ID: ${requestId}`;
  return sendWhatsApp(process.env.ADMIN_WHATSAPP.replace("whatsapp:", ""), body);
}

async function notifyAdminAutoProceed({ requestId, bloodGroup, city, urgency }) {
  const body =
    `⚡ Auto-proceeding\n\n` +
    `No reply received. I am now autonomously contacting donors for the ${bloodGroup} request in ${city}.\n` +
    `Urgency: ${urgency}\n` +
    `Request ID: ${requestId}\n\nI will keep you updated.`;
  return sendWhatsApp(process.env.ADMIN_WHATSAPP.replace("whatsapp:", ""), body);
}

async function contactDonor({ donorPhone, donorName, bloodGroup, city, urgency, requestId, geminiMessage }) {
  const fallback =
    `Hi ${donorName}! 🩸\n\nSomeone in ${city} urgently needs ${bloodGroup} blood.\n` +
    `Urgency: ${urgency.toUpperCase()}\n\nCan you come forward and donate?\n` +
    `Reply *YES* to confirm or *NO* if you can't make it.\n\n` +
    `Your donation can save a life today. Thank you! 🙏\nRef: ${requestId}`;
  const body = geminiMessage || fallback;
  return sendWhatsApp(donorPhone, body);
}

async function notifyAdminDonorConfirmed({ donorName, donorPhone, bloodGroup, city, receiverName }) {
  const body =
    `✅ Donor Confirmed!\n\n${donorName} has agreed to donate ${bloodGroup} blood in ${city}.\n` +
    `Patient: ${receiverName}\n\nPlease coordinate the handover. The donor's number is: ${donorPhone}`;
  return sendWhatsApp(process.env.ADMIN_WHATSAPP.replace("whatsapp:", ""), body);
}

async function notifyAdminAllDonorsFailed({ bloodGroup, city, totalTried }) {
  const body =
    `❌ No Donors Available\n\nContacted ${totalTried} matching donor(s) for ${bloodGroup} blood in ${city}.\n` +
    `None confirmed. Please intervene manually.\n\nConsider posting to a local blood bank or hospital network.`;
  return sendWhatsApp(process.env.ADMIN_WHATSAPP.replace("whatsapp:", ""), body);
}

async function notifyReceiver({ receiverPhone, receiverName, bloodGroup, status }) {
  let body;
  if (status === "searching") {
    body = `Hi ${receiverName}, we received your ${bloodGroup} blood request and our AI agent is now contacting matching donors. We will update you shortly. 🩸`;
  } else if (status === "found") {
    body = `Great news ${receiverName}! A donor has been confirmed for your ${bloodGroup} request. Admin will coordinate the details. Please stay available on this number.`;
  } else if (status === "failed") {
    body = `${receiverName}, we were unable to find an available donor for your ${bloodGroup} request right now. Our admin will contact you to explore alternatives.`;
  }
  return sendWhatsApp(receiverPhone, body);
}

async function sendDonationReminder({ donorPhone, donorName, bloodGroup }) {
  const body =
    `Hi ${donorName}! 🌟\n\nYou are now eligible to donate ${bloodGroup} blood again — it's been 60 days since your last donation.\n\n` +
    `Your donation can save up to 3 lives. The Smart Blood Bank is always looking for heroes like you! 💪\n\n` +
    `Reply *DONATE* if you'd like to volunteer or visit the portal to update your availability.`;
  return sendWhatsApp(donorPhone, body);
}

async function broadcastSOS({ donors, bloodGroup, city, receiverName, requestId }) {
  const results = [];
  for (const donor of donors) {
    const body =
      `🚨 SOS — EMERGENCY BROADCAST 🚨\n\n${bloodGroup} blood needed IMMEDIATELY in ${city} for ${receiverName}.\n\n` +
      `If you can donate RIGHT NOW, reply *YES* to this message.\nEvery minute counts. 🙏\nRef: ${requestId}`;
    const result = await sendWhatsApp(donor.phone, body);
    results.push({ donor: donor.fullName, ...result });
    await new Promise(r => setTimeout(r, 300));
  }
  return results;
}

module.exports = {
  sendWhatsApp, notifyAdminNewRequest, notifyAdminAutoProceed, contactDonor,
  notifyAdminDonorConfirmed, notifyAdminAllDonorsFailed, notifyReceiver,
  sendDonationReminder, broadcastSOS
};
