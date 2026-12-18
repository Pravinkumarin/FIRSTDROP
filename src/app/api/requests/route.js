import { NextResponse } from "next/server";
import { getStore, saveStore, generateId } from "@/lib/store";
import { BLOOD_GROUPS } from "@/lib/blood";
import {
  getPublicDemoStore,
  IS_PUBLIC_DEMO,
  publicWriteDenied,
  toPublicRequest,
} from "@/lib/publicDemo";

export async function GET(request) {
  try {
    const store = IS_PUBLIC_DEMO ? getPublicDemoStore() : await getStore();
    const { searchParams } = new URL(request.url);
    const bloodGroup = searchParams.get("bloodGroup");
    const status = searchParams.get("status");
    const city = searchParams.get("city");

    let items = [...store.requests];
    if (bloodGroup && bloodGroup !== "All") {
      items = items.filter((r) => r.bloodGroup === bloodGroup);
    }
    if (status && status !== "All") {
      items = items.filter((r) => r.status === status);
    }
    if (city && city !== "All") {
      items = items.filter((r) => r.city.toLowerCase() === city.toLowerCase());
    }

    return NextResponse.json(
      {
        requests: IS_PUBLIC_DEMO ? items.map(toPublicRequest) : items,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("GET /api/requests error:", err);
    return NextResponse.json(
      { error: "Failed to load blood requests." },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  const denied = publicWriteDenied();
  if (denied) return denied;

  try {
    const body = await request.json();
    const patientName = String(body.patientName || "").trim();
    const bloodGroup = String(body.bloodGroup || "").trim();
    const hospitalName = String(body.hospitalName || "").trim();
    const city = String(body.city || "").trim();
    const contactPhone = String(body.contactPhone || "").replace(/\D/g, "");
    const unitsNeeded = parseInt(body.unitsNeeded, 10);

    if (!patientName) {
      return NextResponse.json({ error: "Patient name is required." }, { status: 400 });
    }
    if (!BLOOD_GROUPS.includes(bloodGroup)) {
      return NextResponse.json({ error: "Select a valid blood group." }, { status: 400 });
    }
    if (!hospitalName || !city) {
      return NextResponse.json({ error: "Hospital name and city are required." }, { status: 400 });
    }
    if (!/^[6-9]\d{9}$/.test(contactPhone)) {
      return NextResponse.json({ error: "Enter a valid 10-digit Indian phone number." }, { status: 400 });
    }
    if (!Number.isFinite(unitsNeeded) || unitsNeeded < 1 || unitsNeeded > 20) {
      return NextResponse.json({ error: "Units needed must be between 1 and 20." }, { status: 400 });
    }

    const store = await getStore();
    const newRequest = {
      id: generateId("FD", store.requests),
      patientName,
      bloodGroup,
      unitsNeeded,
      unitsFulfilled: 0,
      hospitalName,
      city,
      contactName: String(body.contactName || "").trim() || "Hospital Desk",
      contactPhone,
      urgency: ["Critical", "Urgent", "Standard"].includes(body.urgency)
        ? body.urgency
        : "Urgent",
      status: "Open",
      verified: Boolean(body.verified),
      neededBy: String(body.neededBy || "").trim() || "As soon as possible",
      notes: String(body.notes || "").trim(),
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 16),
    };

    const nextStore = {
      ...store,
      requests: [newRequest, ...store.requests],
    };
    await saveStore(nextStore);

    return NextResponse.json({ request: newRequest }, { status: 201 });
  } catch (err) {
    console.error("POST /api/requests error:", err);
    return NextResponse.json(
      { error: "Failed to create blood request." },
      { status: 500 }
    );
  }
}
