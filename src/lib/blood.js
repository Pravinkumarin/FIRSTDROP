export const BLOOD_GROUPS = ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"];

export const CITIES = [
  "Bengaluru",
  "Mumbai",
  "Delhi NCR",
  "Hyderabad",
  "Chennai",
  "Pune",
  "Kolkata",
  "Jaipur",
  "Ahmedabad",
  "Kochi",
];

// Red blood cell compatibility: recipientGroup -> allowed donor groups
export const COMPATIBLE_DONORS_FOR = {
  "O-": ["O-"],
  "O+": ["O-", "O+"],
  "A-": ["O-", "A-"],
  "A+": ["O-", "O+", "A-", "A+"],
  "B-": ["O-", "B-"],
  "B+": ["O-", "O+", "B-", "B+"],
  "AB-": ["O-", "A-", "B-", "AB-"],
  "AB+": ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"],
};

export function canDonateTo(donorGroup, recipientGroup) {
  const allowed = COMPATIBLE_DONORS_FOR[recipientGroup] || [];
  return allowed.includes(donorGroup);
}

export function getCooldownDays(sex = "male") {
  return String(sex).toLowerCase() === "female" ? 120 : 90;
}

export function getEligibilityInfo(donor) {
  if (donor?.eligibility) {
    return donor.eligibility;
  }

  if (!donor?.lastDonationDate) {
    return {
      eligible: true,
      daysRemaining: 0,
      nextEligibleDate: null,
      statusLabel: "Eligible now",
    };
  }

  const last = new Date(donor.lastDonationDate);
  if (Number.isNaN(last.getTime())) {
    return {
      eligible: true,
      daysRemaining: 0,
      nextEligibleDate: null,
      statusLabel: "Eligible now",
    };
  }

  const cooldown = getCooldownDays(donor.sex);
  const next = new Date(last.getTime());
  next.setDate(next.getDate() + cooldown);

  const now = new Date();
  now.setHours(0, 0, 0, 0);
  next.setHours(0, 0, 0, 0);

  const diffMs = next.getTime() - now.getTime();
  const daysRemaining = Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));

  return {
    eligible: daysRemaining === 0,
    daysRemaining,
    nextEligibleDate: next.toISOString().slice(0, 10),
    statusLabel:
      daysRemaining === 0
        ? "Eligible now"
        : `Cooldown · ${daysRemaining}d left`,
  };
}

export function rankDonorsDeterministic(request, donors) {
  const targetGroup = request.bloodGroup;
  const targetCity = (request.city || "").toLowerCase().trim();

  const evaluated = donors
    .filter((donor) => canDonateTo(donor.bloodGroup, targetGroup))
    .map((donor) => {
      const eligibility = getEligibilityInfo(donor);
      const exactMatch = donor.bloodGroup === targetGroup;
      const sameCity =
        (donor.city || "").toLowerCase().trim() === targetCity &&
        targetCity.length > 0;
      const distanceKm = Number.isFinite(Number(donor.distanceKm))
        ? Number(donor.distanceKm)
        : sameCity
          ? 8
          : 120;
      const responseRate = Number.isFinite(Number(donor.responseRate))
        ? Number(donor.responseRate)
        : 75;

      let score = 0;
      const reasons = [];

      if (eligibility.eligible) {
        score += 35;
        reasons.push("Cooldown complete");
      } else {
        score -= 40;
        reasons.push(`Still in cooldown (${eligibility.daysRemaining}d left)`);
      }

      if (donor.available) {
        score += 20;
        reasons.push("Marked available");
      } else {
        score -= 25;
        reasons.push("Currently paused");
      }

      if (sameCity) {
        score += 20;
        if (distanceKm <= 5) {
          score += 10;
          reasons.push(`Very close (${distanceKm} km)`);
        } else {
          reasons.push(`Same city (${distanceKm} km)`);
        }
      } else {
        reasons.push(`Outside city (${donor.city})`);
      }

      // Preserve rare universal O- donors when an exact match exists
      if (exactMatch) {
        score += 14;
        reasons.push(`Exact ${targetGroup} match`);
      } else if (donor.bloodGroup === "O-") {
        score += 2;
        reasons.push("Universal O- backup (save for O- if possible)");
      } else {
        score += 7;
        reasons.push(`Compatible ${donor.bloodGroup} donor`);
      }

      if (responseRate >= 85) {
        score += 8;
        reasons.push(`Reliable responder (${responseRate}%)`);
      }

      const normalizedScore = Math.max(0, Math.min(100, Math.round(score)));

      return {
        donor,
        exactMatch,
        sameCity,
        distanceKm,
        eligibility,
        score: normalizedScore,
        reasons,
        reasonSummary: reasons.slice(0, 3).join(" · "),
      };
    });

  return evaluated.sort((a, b) => {
    if (a.eligibility.eligible !== b.eligibility.eligible) {
      return a.eligibility.eligible ? -1 : 1;
    }
    if (a.donor.available !== b.donor.available) {
      return a.donor.available ? -1 : 1;
    }
    return b.score - a.score;
  });
}

export function formatEmergencyAlert(request) {
  const verifiedLine = request.verified
    ? `Verified Hospital Request · ID ${request.id}`
    : `Unverified Request · Confirm directly with hospital`;

  return [
    `[${request.urgency.toUpperCase()}] ${request.bloodGroup} Blood Needed (${request.unitsNeeded} unit${request.unitsNeeded > 1 ? "s" : ""})`,
    `Patient: ${request.patientName}`,
    `Hospital: ${request.hospitalName}, ${request.city}`,
    `Needed by: ${request.neededBy || "As soon as possible"}`,
    `Contact: ${
      request.contactPhone || "Contact the hospital blood bank directly"
    }`,
    verifiedLine,
    `Voluntary donation only — zero payment permitted. Share via FirstDrop.`,
  ].join("\n");
}

export function maskPhone(phone) {
  const digits = String(phone || "").replace(/\D/g, "");
  if (digits.length < 4) return "••••";
  return `+91 ••••• •${digits.slice(-4)}`;
}

export function formatRelativeDate(dateStr) {
  if (!dateStr) return "Never";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function urgencyBadgeStyle(urgency) {
  switch (urgency) {
    case "Critical":
      return "bg-red-50 text-red-700 border-red-200";
    case "Urgent":
      return "bg-amber-50 text-amber-800 border-amber-200";
    default:
      return "bg-slate-100 text-slate-700 border-slate-200";
  }
}

export function statusBadgeStyle(status) {
  switch (status) {
    case "Open":
      return "bg-red-50 text-red-700 border-red-200";
    case "Matched":
      return "bg-blue-50 text-blue-700 border-blue-200";
    case "Fulfilled":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "Closed":
      return "bg-slate-100 text-slate-600 border-slate-200";
    default:
      return "bg-slate-100 text-slate-700 border-slate-200";
  }
}
