import { NextResponse } from "next/server";
import { getStore, saveStore, generateId } from "@/lib/store";
import { BLOOD_GROUPS } from "@/lib/blood";
import {
  getPublicDemoStore,
  IS_PUBLIC_DEMO,
  publicWriteDenied,
  toPublicDonor,
} from "@/lib/publicDemo";

export async function GET() {
  try {
    const store = IS_PUBLIC_DEMO ? getPublicDemoStore() : await getStore();
    return NextResponse.json(
      {
        donors: IS_PUBLIC_DEMO ? store.donors.map(toPublicDonor) : store.donors,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("GET /api/donors error:", err);
    return NextResponse.json({ error: "Failed to load donors." }, { status: 500 });
  }
}

export async function POST(request) {
  const denied = publicWriteDenied();
  if (denied) return denied;

  try {
    const body = await request.json();
    const name = String(body.name || "").trim();
    const bloodGroup = String(body.bloodGroup || "").trim();
    const city = String(body.city || "").trim();
    const phone = String(body.phone || "").replace(/\D/g, "");

    if (!name) {
      return NextResponse.json({ error: "Donor name is required." }, { status: 400 });
    }
    if (!BLOOD_GROUPS.includes(bloodGroup)) {
      return NextResponse.json({ error: "Select a valid blood group." }, { status: 400 });
    }
    if (!city) {
      return NextResponse.json({ error: "City is required." }, { status: 400 });
    }
    if (!/^[6-9]\d{9}$/.test(phone)) {
      return NextResponse.json({ error: "Enter a valid 10-digit phone number." }, { status: 400 });
    }

    const store = await getStore();
    const newDonor = {
      id: generateId("DN", store.donors),
      name,
      bloodGroup,
      sex: String(body.sex || "male").toLowerCase() === "female" ? "female" : "male",
      city,
      area: String(body.area || "").trim() || "Central",
      distanceKm: Math.max(0.5, Math.min(200, Number(body.distanceKm) || 5)),
      phone,
      available: body.available !== undefined ? Boolean(body.available) : true,
      lastDonationDate: body.lastDonationDate ? String(body.lastDonationDate).slice(0, 10) : "",
      totalDonations: Math.max(0, parseInt(body.totalDonations, 10) || 0),
      responseRate: 85,
    };

    await saveStore({
      ...store,
      donors: [newDonor, ...store.donors],
    });

    return NextResponse.json({ donor: newDonor }, { status: 201 });
  } catch (err) {
    console.error("POST /api/donors error:", err);
    return NextResponse.json({ error: "Failed to add donor." }, { status: 500 });
  }
}
