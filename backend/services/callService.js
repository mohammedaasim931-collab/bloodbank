require("dotenv").config();
const twilio = require("twilio");

const client = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);

async function placeCall(to, message) {
  try {
    const twiml = `
      <Response>
        <Say voice="alice" language="en-IN">${message}</Say>
        <Pause length="1"/>
        <Say voice="alice" language="en-IN">Please check your WhatsApp for more details. Thank you.</Say>
      </Response>
    `;
    const call = await client.calls.create({
      twiml, to,
      from: process.env.TWILIO_PHONE_NUMBER || process.env.TWILIO_WHATSAPP_FROM.replace("whatsapp:", "")
    });
    console.log(`📞 Call placed to ${to} | SID: ${call.sid}`);
    return { success: true, sid: call.sid };
  } catch (err) {
    console.error(`❌ Call failed to ${to}:`, err.message);
    return { success: false, error: err.message };
  }
}

async function callDonorEmergency({ donorPhone, donorName, bloodGroup, city }) {
  const message =
    `Hello ${donorName}. This is an emergency alert from Smart Blood Bank. ` +
    `A patient in ${city} urgently needs ${bloodGroup} blood right now. ` +
    `Please check your WhatsApp immediately and reply YES if you can donate. Your response can save a life. Thank you.`;
  return placeCall(donorPhone, message);
}

async function callAdminEmergency({ bloodGroup, city, receiverName }) {
  const adminPhone = process.env.ADMIN_WHATSAPP.replace("whatsapp:", "");
  const message =
    `Admin alert. There is an emergency blood request for ${bloodGroup} blood in ${city} for patient ${receiverName}. ` +
    `The AI agent is actively contacting donors. Please check your WhatsApp for full details and updates.`;
  return placeCall(adminPhone, message);
}

module.exports = { placeCall, callDonorEmergency, callAdminEmergency };
