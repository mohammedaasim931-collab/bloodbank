require("dotenv").config();

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`;

async function callGemini(prompt) {
  try {
    const res = await fetch(GEMINI_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.7, maxOutputTokens: 300 }
      })
    });
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    return text?.trim() || null;
  } catch (err) {
    console.error("Gemini API error:", err.message);
    return null;
  }
}

async function generateDonorMessage({ donorName, bloodGroup, city, urgency, donorDonationCount, daysSinceLastDonation, patientReason }) {
  const prompt =
    `You are an AI agent for a Smart Blood Bank system in India. Write a short, warm, urgent WhatsApp message to a blood donor asking them to donate.

Donor name: ${donorName}
Blood group needed: ${bloodGroup}
City: ${city}
Urgency level: ${urgency}
Donor's total donations: ${donorDonationCount || 0}
Days since their last donation: ${daysSinceLastDonation || "first time"}
Patient reason (if given): ${patientReason || "not specified"}

Rules:
- Keep it under 120 words
- Be human, warm, not robotic
- Mention their name
- End with asking them to reply YES to confirm or NO if unavailable
- Do NOT use markdown, asterisks for bold, or headers
- Do NOT mention any phone numbers or personal info
- Write in plain text suitable for WhatsApp`;
  return callGemini(prompt);
}

async function generateCaseSummary({ receiverName, bloodGroup, city, urgency, reason, matchingDonors, topDonor }) {
  const prompt =
    `You are an AI assistant for a Smart Blood Bank admin panel. Write a brief 2-3 sentence case summary for the admin.

Patient name: ${receiverName}
Blood group needed: ${bloodGroup}
City: ${city}
Urgency: ${urgency}
Reason: ${reason || "not specified"}
Total matching donors available: ${matchingDonors}
Top recommended donor: ${topDonor ? topDonor.fullName + " (city: " + topDonor.city + ", donations: " + topDonor.donationCount + ")" : "none"}

Rules:
- 2 to 3 sentences only
- Be factual and direct
- Mention the recommended donor if available
- Use plain text, no markdown
- Write in third person`;
  return callGemini(prompt);
}

async function generateForecastInsight({ stats }) {
  const prompt =
    `You are an AI agent for a Smart Blood Bank in India. Based on the following blood request data from the past 30 days, provide a brief 2-sentence insight and recommendation for the admin.

Data: ${JSON.stringify(stats)}

Rules:
- 2 sentences max
- Identify which blood group has highest demand
- Give one actionable recommendation (e.g. run a donor drive)
- Plain text, no markdown`;
  return callGemini(prompt);
}

async function chatWithDonor({ conversationHistory, systemPrompt }) {
  try {
    const body = {
      system_instruction: { parts: [{ text: systemPrompt }] },
      contents: conversationHistory,
      generationConfig: { temperature: 0.85, maxOutputTokens: 200 }
    };

    const res = await fetch(GEMINI_URL.replace('gemini-2.0-flash', 'gemini-1.5-flash-latest'), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });

    const data = await res.json();

    if (data.error) {
      throw new Error(data.error.message || 'Gemini API error');
    }

    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();

    if (!rawText) {
      throw new Error('No response from Gemini');
    }

    // Try to parse as JSON, fallback to plain text
    let parsed;
    try {
      const clean = rawText.replace(/```json|```/g, '').trim();
      parsed = JSON.parse(clean);
    } catch {
      parsed = { intent: 'UNCLEAR', message: rawText, time: '' };
    }

    return parsed;
  } catch (err) {
    console.error("Gemini chat error:", err.message);
    throw err;
  }
}

module.exports = { generateDonorMessage, generateCaseSummary, generateForecastInsight, chatWithDonor };
