import { NextResponse } from "next/server";
import { getEligibilityInfo, maskPhone, rankDonorsDeterministic } from "./blood";
import { createSeedData } from "./seedData";

export const IS_PUBLIC_DEMO = process.env.NODE_ENV === "production";

export function getPublicDemoStore() {
  return createSeedData();
}

export function publicWriteDenied() {
  if (!IS_PUBLIC_DEMO) return null;

  return NextResponse.json(
    { error: "This public demo is read-only. Run the app locally to edit data." },
    { status: 403, headers: { "Cache-Control": "no-store" } }
  );
}

export function toPublicRequest(request) {
  return {
    ...request,
    patientName: "Sample patient",
    contactName: "Hospital blood bank desk",
    contactPhone: "",
    notes: "",
    publicDemo: true,
  };
}

export function toPublicDonor(donor) {
  const eligibility = getEligibilityInfo(donor);

  return {
    id: donor.id,
    name: `Demo donor ${String(donor.id).split("-").pop()}`,
    bloodGroup: donor.bloodGroup,
    sex: donor.sex,
    city: donor.city,
    area: "Demo area",
    distanceKm: null,
    available: Boolean(donor.available),
    phone: maskPhone(donor.phone),
    lastDonationDate: "",
    totalDonations: 0,
    responseRate: donor.responseRate,
    eligibility: {
      eligible: eligibility.eligible,
      daysRemaining: null,
      nextEligibleDate: null,
      statusLabel: eligibility.eligible ? "Eligible" : "Cooldown active",
    },
    publicDemo: true,
  };
}

export function rankPublicDonors(request, donors) {
  const matches = rankDonorsDeterministic(request, donors).map((entry) => {
    const donor = toPublicDonor(entry.donor);

    return {
      ...entry,
      donor,
      distanceKm: null,
      eligibility: donor.eligibility,
      reasons: [],
      reasonSummary: `${entry.exactMatch ? "Exact" : "Compatible"} blood group · ${
        entry.sameCity ? "Same city" : "Nearby city"
      } · Availability checked`,
    };
  });

  const localEligible = matches.filter(
    (entry) => entry.eligibility.eligible && entry.donor.available && entry.sameCity
  ).length;

  return {
    provider: "public-demo",
    strategyNote: `${localEligible} eligible compatible demo donor${
      localEligible === 1 ? "" : "s"
    } found in ${request.city}. Contact details and precise locations are hidden.`,
    outreachMessage: [
      `[${request.urgency.toUpperCase()}] ${request.unitsNeeded} unit${
        request.unitsNeeded === 1 ? "" : "s"
      } of ${request.bloodGroup} blood needed`,
      `Hospital: ${request.hospitalName}, ${request.city}`,
      `Needed by: ${request.neededBy || "As soon as possible"}`,
      "Contact the hospital blood bank directly to verify this sample request.",
      "Voluntary donation only — zero payment permitted.",
    ].join("\n"),
    matches,
  };
}
