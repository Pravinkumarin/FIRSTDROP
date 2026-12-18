import { NextResponse } from "next/server";
import { getStore, saveStore } from "@/lib/store";
import { BLOOD_GROUPS } from "@/lib/blood";
import {
  getPublicDemoStore,
  IS_PUBLIC_DEMO,
  publicWriteDenied,
  toPublicDonor,
} from "@/lib/publicDemo";

export async function GET(_request, context) {
  try {
    const { id } = await context.params;
    const store = IS_PUBLIC_DEMO ? getPublicDemoStore() : await getStore();
    const donor = store.donors.find((d) => d.id === id);
    if (!donor) {
      return NextResponse.json({ error: "Donor not found." }, { status: 404 });
    }
    return NextResponse.json(
      { donor: IS_PUBLIC_DEMO ? toPublicDonor(donor) : donor },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("GET /api/donors/[id] error:", err);
    return NextResponse.json({ error: "Failed to load donor." }, { status: 500 });
  }
}

export async function PATCH(request, context) {
  const denied = publicWriteDenied();
  if (denied) return denied;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const store = await getStore();
    const index = store.donors.findIndex((d) => d.id === id);

    if (index === -1) {
      return NextResponse.json({ error: "Donor not found." }, { status: 404 });
    }

    const existing = store.donors[index];
    const updated = {
      ...existing,
      name: body.name !== undefined ? String(body.name).trim() || existing.name : existing.name,
      bloodGroup:
        body.bloodGroup && BLOOD_GROUPS.includes(body.bloodGroup)
          ? body.bloodGroup
          : existing.bloodGroup,
      sex:
        body.sex !== undefined
          ? String(body.sex).toLowerCase() === "female"
            ? "female"
            : "male"
          : existing.sex,
      city: body.city !== undefined ? String(body.city).trim() || existing.city : existing.city,
      area: body.area !== undefined ? String(body.area).trim() : existing.area,
      distanceKm:
        body.distanceKm !== undefined
          ? Math.max(0.5, Math.min(200, Number(body.distanceKm) || existing.distanceKm))
          : existing.distanceKm,
      phone:
        body.phone !== undefined
          ? String(body.phone).replace(/\D/g, "") || existing.phone
          : existing.phone,
      available: body.available !== undefined ? Boolean(body.available) : existing.available,
      lastDonationDate:
        body.lastDonationDate !== undefined
          ? String(body.lastDonationDate).slice(0, 10)
          : existing.lastDonationDate,
      totalDonations:
        body.totalDonations !== undefined
          ? Math.max(0, parseInt(body.totalDonations, 10) || 0)
          : existing.totalDonations,
    };

    const donors = [...store.donors];
    donors[index] = updated;
    await saveStore({ ...store, donors });

    return NextResponse.json({ donor: updated });
  } catch (err) {
    console.error("PATCH /api/donors/[id] error:", err);
    return NextResponse.json({ error: "Failed to update donor." }, { status: 500 });
  }
}

export async function DELETE(_request, context) {
  const denied = publicWriteDenied();
  if (denied) return denied;

  try {
    const { id } = await context.params;
    const store = await getStore();
    if (!store.donors.some((d) => d.id === id)) {
      return NextResponse.json({ error: "Donor not found." }, { status: 404 });
    }
    const donors = store.donors.filter((d) => d.id !== id);
    await saveStore({ ...store, donors });
    return NextResponse.json({ deleted: true, id });
  } catch (err) {
    console.error("DELETE /api/donors/[id] error:", err);
    return NextResponse.json({ error: "Failed to delete donor." }, { status: 500 });
  }
}
