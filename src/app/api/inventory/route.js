import { NextResponse } from "next/server";
import { getStore, saveStore } from "@/lib/store";
import { BLOOD_GROUPS } from "@/lib/blood";
import { getPublicDemoStore, IS_PUBLIC_DEMO, publicWriteDenied } from "@/lib/publicDemo";

export async function GET() {
  try {
    const store = IS_PUBLIC_DEMO ? getPublicDemoStore() : await getStore();
    return NextResponse.json(
      { inventory: store.inventory },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("GET /api/inventory error:", err);
    return NextResponse.json({ error: "Failed to load inventory." }, { status: 500 });
  }
}

export async function PATCH(request) {
  const denied = publicWriteDenied();
  if (denied) return denied;

  try {
    const body = await request.json();
    const bloodGroup = String(body.bloodGroup || "").trim();
    if (!BLOOD_GROUPS.includes(bloodGroup)) {
      return NextResponse.json({ error: "Invalid blood group." }, { status: 400 });
    }

    const store = await getStore();
    const index = store.inventory.findIndex((i) => i.bloodGroup === bloodGroup);
    if (index === -1) {
      return NextResponse.json({ error: "Blood group entry not found." }, { status: 404 });
    }

    const existing = store.inventory[index];
    const units =
      body.units !== undefined
        ? Math.max(0, Math.min(200, parseInt(body.units, 10) || 0))
        : existing.units;
    const minThreshold =
      body.minThreshold !== undefined
        ? Math.max(1, Math.min(50, parseInt(body.minThreshold, 10) || existing.minThreshold))
        : existing.minThreshold;
    const expiringSoon =
      body.expiringSoon !== undefined
        ? Math.max(0, Math.min(units, parseInt(body.expiringSoon, 10) || 0))
        : Math.min(existing.expiringSoon, units);

    const updated = {
      ...existing,
      units,
      minThreshold,
      expiringSoon,
      hospital: body.hospital ? String(body.hospital).trim() : existing.hospital,
    };

    const inventory = [...store.inventory];
    inventory[index] = updated;
    await saveStore({ ...store, inventory });

    return NextResponse.json({ item: updated, inventory });
  } catch (err) {
    console.error("PATCH /api/inventory error:", err);
    return NextResponse.json({ error: "Failed to update inventory." }, { status: 500 });
  }
}
