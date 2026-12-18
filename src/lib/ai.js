import { BLOOD_GROUPS, CITIES, rankDonorsDeterministic, formatEmergencyAlert } from "./blood";

function hasGeminiKey() {
  const key = process.env.GEMINI_API_KEY || "";
  return key.length > 10 && !key.includes("your_gemini_api_key");
}

async function callGeminiJson(prompt) {
  if (!hasGeminiKey()) return null;

  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`;

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.2,
        },
      }),
    });

    if (!res.ok) {
      console.warn("Gemini API returned non-OK status:", res.status);
      return null;
    }

    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) return null;

    const cleaned = text.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
    return JSON.parse(cleaned);
  } catch (err) {
    console.warn("Gemini request failed, using fallback:", err.message);
    return null;
  }
}

export function fallbackParseMessage(rawText) {
  const text = String(rawText || "").trim();
  const lower = text.toLowerCase();

  // Extract blood group (handles "O-", "O negative", "AB+ve", "b positive", etc.)
  let bloodGroup = "";
  const bgPatterns = [
    /\b(AB|A|B|O)\s*(\+ve|-ve|\+|-|positive|negative|pos|neg)\b/i,
  ];
  for (const regex of bgPatterns) {
    const match = text.match(regex);
    if (match) {
      const base = match[1].toUpperCase();
      const signRaw = match[2].toLowerCase();
      const sign =
        signRaw.startsWith("+") || signRaw.startsWith("pos") ? "+" : "-";
      bloodGroup = `${base}${sign}`;
      break;
    }
  }

  // Extract units
  let unitsNeeded = 1;
  const unitsMatch = text.match(/\b(\d{1,2})\s*(units?|bags?|bottles?|pints?)\b/i);
  if (unitsMatch) {
    unitsNeeded = Math.max(1, Math.min(20, parseInt(unitsMatch[1], 10)));
  }

  // Extract 10-digit Indian phone number
  let contactPhone = "";
  const phoneMatch = text.match(/(?:\+?91[\s-]?)?([6-9]\d{4}[\s-]?\d{5})/);
  if (phoneMatch) {
    contactPhone = phoneMatch[1].replace(/[\s-]/g, "");
  }

  // Detect city
  let city = "";
  const cityAliases = {
    bangalore: "Bengaluru",
    bengaluru: "Bengaluru",
    mumbai: "Mumbai",
    bombay: "Mumbai",
    delhi: "Delhi NCR",
    gurgaon: "Delhi NCR",
    gurugram: "Delhi NCR",
    noida: "Delhi NCR",
    hyderabad: "Hyderabad",
    chennai: "Chennai",
    pune: "Pune",
    kolkata: "Kolkata",
    jaipur: "Jaipur",
    ahmedabad: "Ahmedabad",
    kochi: "Kochi",
  };
  for (const [alias, canonical] of Object.entries(cityAliases)) {
    if (lower.includes(alias)) {
      city = canonical;
      break;
    }
  }

  // Detect hospital name
  let hospitalName = "";
  const hospMatch = text.match(
    /(?:at|hospital[:\s-]*|admitted\s+(?:at|in)\s+)([A-Z][A-Za-z0-9'.&\s,-]{3,45}(?:Hospital|Clinic|Centre|Center|Medical|Institute|Nursing Home|AIIMS|KEM|Apollo|Fortis|Max|Manipal|MIOT))/i
  );
  if (hospMatch) {
    hospitalName = hospMatch[1].replace(/[,.]+$/, "").trim();
  } else {
    const simpleHosp = text.match(
      /([A-Za-z0-9'.&]+\s+(?:Hospital|Clinic|Trauma Centre|Medical College|Institute))/i
    );
    if (simpleHosp) hospitalName = simpleHosp[1].trim();
  }

  // Detect patient name
  let patientName = "";
  const patMatch = text.match(
    /(?:patient(?:\s+name)?|for|name)\s*[:\-]?\s*([A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,2})/
  );
  if (patMatch) {
    const candidate = patMatch[1].trim();
    const blocked = /^(Urgent|Blood|Hospital|Required|Needed|Please|Kindly|Call|Units?)$/i;
    if (!blocked.test(candidate)) {
      patientName = candidate;
    }
  }

  // Detect urgency
  let urgency = "Urgent";
  if (/\b(critical|icu|asap|immediately|life\s*saving|emergency|accident|bleeding|right now)\b/i.test(text)) {
    urgency = "Critical";
  } else if (/\b(tomorrow|next week|scheduled|planned|routine)\b/i.test(text) && !/critical|icu|urgent/i.test(text)) {
    urgency = "Standard";
  }

  // Detect timeline
  let neededBy = "";
  const timeMatch = text.match(
    /\b(within\s+\d+\s*(?:hrs?|hours?|mins?)|today(?:\s+by\s+[\d:]+\s*(?:am|pm)?)?|tomorrow(?:\s+morning|\s+evening|\s+afternoon)?|before\s+[\d:]+\s*(?:am|pm)|asap|immediately)\b/i
  );
  if (timeMatch) {
    neededBy = timeMatch[1].trim();
  }

  // Missing fields & verification red flags
  const missingFields = [];
  if (!bloodGroup) missingFields.push("Blood group");
  if (!hospitalName) missingFields.push("Hospital name");
  if (!city) missingFields.push("City");
  if (!contactPhone) missingFields.push("Valid 10-digit contact number");
  if (!neededBy) missingFields.push("Clear deadline / time needed");

  const redFlags = [];
  if (/\b(pay|paid|money|cash|rs\.?|₹|inr|compensation|reward|fee|upi|gpay|phonepe)\b/i.test(text)) {
    redFlags.push(
      "Mentions payment or money — paid blood donation is illegal in India. Remove payment language and verify with the hospital blood bank."
    );
  }
  if (!hospitalName) {
    redFlags.push("No hospital name found — unverified forwards without a named hospital are frequently outdated or false.");
  }
  if (!contactPhone) {
    redFlags.push("Missing direct contact number — donors cannot verify patient admission before traveling.");
  }
  if (/\b(forward to all|share in every group|pls fwd|forwarded many times)\b/i.test(text)) {
    redFlags.push("Chain-forward phrasing detected — confirm the request is still active before republishing.");
  }

  const filledCount = [bloodGroup, hospitalName, city, contactPhone, neededBy, patientName].filter(Boolean).length;
  const confidenceScore = Math.max(
    18,
    Math.min(96, Math.round((filledCount / 6) * 100) - redFlags.length * 10)
  );

  const summaryParts = [];
  if (bloodGroup) summaryParts.push(`${unitsNeeded} unit${unitsNeeded > 1 ? "s" : ""} of ${bloodGroup}`);
  if (patientName) summaryParts.push(`for ${patientName}`);
  if (hospitalName) summaryParts.push(`at ${hospitalName}`);
  if (city) summaryParts.push(`(${city})`);

  return {
    patientName,
    bloodGroup: BLOOD_GROUPS.includes(bloodGroup) ? bloodGroup : "",
    unitsNeeded,
    hospitalName,
    city: CITIES.includes(city) ? city : city || "",
    contactName: "",
    contactPhone,
    urgency,
    neededBy,
    missingFields,
    redFlags,
    confidenceScore,
    cleanedSummary: summaryParts.length
      ? `Needs ${summaryParts.join(" ")}${neededBy ? ` · ${neededBy}` : ""}.`
      : "Could not extract clear blood request details. Please fill the missing fields manually.",
  };
}

export async function parseEmergencyMessage(rawText) {
  const prompt = `You are a blood-bank dispatch assistant in India.
Parse the messy WhatsApp/SMS blood request below into strict JSON with these exact keys:
{
  "patientName": string (empty string if missing),
  "bloodGroup": one of ["O-","O+","A-","A+","B-","B+","AB-","AB+",""],
  "unitsNeeded": integer between 1 and 20 (default 1),
  "hospitalName": string (empty string if missing),
  "city": string (prefer one of ${JSON.stringify(CITIES)}, empty string if missing),
  "contactName": string (empty string if missing),
  "contactPhone": string (10 digits only if present, else empty),
  "urgency": one of ["Critical","Urgent","Standard"],
  "neededBy": string (empty string if missing),
  "missingFields": array of short strings describing missing details needed to verify,
  "redFlags": array of short warnings (e.g., mentions paying cash/money which is illegal for blood donation in India, missing hospital name, chain-forward wording, missing phone, no date),
  "confidenceScore": integer 0-100 reflecting completeness and verifiability,
  "cleanedSummary": one clear factual sentence summarizing the request
}

Never invent details not in the text.
Message:
"""
${String(rawText || "").slice(0, 2000)}
"""`;

  const aiResult = await callGeminiJson(prompt);
  if (aiResult && typeof aiResult === "object") {
    const safeGroup = BLOOD_GROUPS.includes(aiResult.bloodGroup)
      ? aiResult.bloodGroup
      : "";
    const safeUrgency = ["Critical", "Urgent", "Standard"].includes(aiResult.urgency)
      ? aiResult.urgency
      : "Urgent";

    return {
      provider: "gemini",
      result: {
        patientName: String(aiResult.patientName || ""),
        bloodGroup: safeGroup,
        unitsNeeded: Math.max(1, Math.min(20, parseInt(aiResult.unitsNeeded, 10) || 1)),
        hospitalName: String(aiResult.hospitalName || ""),
        city: String(aiResult.city || ""),
        contactName: String(aiResult.contactName || ""),
        contactPhone: String(aiResult.contactPhone || "").replace(/\D/g, "").slice(-10),
        urgency: safeUrgency,
        neededBy: String(aiResult.neededBy || ""),
        missingFields: Array.isArray(aiResult.missingFields) ? aiResult.missingFields.map(String) : [],
        redFlags: Array.isArray(aiResult.redFlags) ? aiResult.redFlags.map(String) : [],
        confidenceScore: Math.max(0, Math.min(100, parseInt(aiResult.confidenceScore, 10) || 50)),
        cleanedSummary: String(aiResult.cleanedSummary || ""),
      },
    };
  }

  return {
    provider: "smart-fallback",
    result: fallbackParseMessage(rawText),
  };
}

export async function rankDonorsWithAI(request, donors) {
  // Strictly compute medical ABO/Rh compatibility in deterministic code — never let an LLM decide compatibility
  const ranked = rankDonorsDeterministic(request, donors);
  const topCandidates = ranked.slice(0, 6);

  const defaultAlert = formatEmergencyAlert(request);
  const prompt = `You are a hospital blood bank coordinator writing clear, calm, zero-spam outreach.
Given this blood request and the PRE-VERIFIED medically compatible donors (do NOT alter eligibility or blood compatibility), return strict JSON:
{
  "strategyNote": "one concise sentence explaining the dispatch priority (e.g., exact match first to preserve universal O-, or expanding to nearby cities)",
  "outreachMessage": "a clean, short, trustworthy SMS/WhatsApp message under 320 chars asking eligible donors to confirm a slot — explicitly NO payment mentioned, NO panic spam phrasing",
  "donorNotes": [
    { "donorId": "exact id from list", "note": "short 6-12 word reason why this donor is prioritized" }
  ]
}

Request:
${JSON.stringify({
  id: request.id,
  bloodGroup: request.bloodGroup,
  unitsNeeded: request.unitsNeeded,
  hospitalName: request.hospitalName,
  city: request.city,
  urgency: request.urgency,
  neededBy: request.neededBy,
  contactPhone: request.contactPhone,
  verified: request.verified,
})}

Pre-verified top candidates:
${JSON.stringify(
  topCandidates.map((c) => ({
    donorId: c.donor.id,
    name: c.donor.name,
    bloodGroup: c.donor.bloodGroup,
    exactMatch: c.exactMatch,
    city: c.donor.city,
    distanceKm: c.distanceKm,
    eligible: c.eligibility.eligible,
    available: c.donor.available,
    responseRate: c.donor.responseRate,
    score: c.score,
  }))
)}`;

  const aiResult = await callGeminiJson(prompt);

  if (aiResult && typeof aiResult === "object") {
    const notesMap = new Map();
    if (Array.isArray(aiResult.donorNotes)) {
      for (const item of aiResult.donorNotes) {
        if (item?.donorId && item?.note) {
          notesMap.set(String(item.donorId), String(item.note));
        }
      }
    }

    return {
      provider: "gemini",
      strategyNote: String(aiResult.strategyNote || "Prioritizing eligible exact-match donors nearby first."),
      outreachMessage: String(aiResult.outreachMessage || defaultAlert),
      matches: ranked.map((entry) => ({
        ...entry,
        reasonSummary: notesMap.get(entry.donor.id) || entry.reasonSummary,
      })),
    };
  }

  const eligibleSameCity = ranked.filter((m) => m.eligibility.eligible && m.donor.available && m.sameCity).length;
  const strategyNote =
    eligibleSameCity >= request.unitsNeeded
      ? `${eligibleSameCity} eligible compatible donor${eligibleSameCity === 1 ? "" : "s"} found in ${request.city}. Exact matches are ranked ahead of universal O- to keep rare stock available.`
      : `Only ${eligibleSameCity} eligible local donor${eligibleSameCity === 1 ? "" : "s"} in ${request.city} — expanding to compatible donors and nearby cities immediately.`;

  return {
    provider: "smart-fallback",
    strategyNote,
    outreachMessage: defaultAlert,
    matches: ranked,
  };
}
