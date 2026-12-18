import { NextResponse } from "next/server";
import { getStore, saveStore } from "@/lib/store";
import { BLOOD_GROUPS } from "@/lib/blood";
import {
  getPublicDemoStore,
  IS_PUBLIC_DEMO,
  publicWriteDenied,
  toPublicRequest,
} from "@/lib/publicDemo";

export async function GET(_request, context) {
  try {
    const { id } = await context.params;
    const store = IS_PUBLIC_DEMO ? getPublicDemoStore() : await getStore();
    const item = store.requests.find((r) => r.id === id);
    if (!item) {
      return NextResponse.json({ error: "Request not found." }, { status: 404 });
    }
    return NextResponse.json(
      { request: IS_PUBLIC_DEMO ? toPublicRequest(item) : item },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("GET /api/requests/[id] error:", err);
    return NextResponse.json({ error: "Failed to load request." }, { status: 500 });
  }
}

export async function PATCH(request, context) {
  const denied = publicWriteDenied();
  if (denied) return denied;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const store = await getStore();
    const index = store.requests.findIndex((r) => r.id === id);

    if (index === -1) {
      return NextResponse.json({ error: "Request not found." }, { status: 404 });
    }

    const existing = store.requests[index];
    const allowedStatuses = ["Open", "Matched", "Fulfilled", "Closed"];
    const allowedUrgencies = ["Critical", "Urgent", "Standard"];

    const nextUnitsNeeded =
      body.unitsNeeded !== undefined
        ? Math.max(1, Math.min(20, parseInt(body.unitsNeeded, 10) || existing.unitsNeeded))
        : existing.unitsNeeded;

    const nextUnitsFulfilled =
      body.unitsFulfilled !== undefined
        ? Math.max(0, Math.min(nextUnitsNeeded, parseInt(body.unitsFulfilled, 10) || 0))
        : Math.min(existing.unitsFulfilled, nextUnitsNeeded);

    const updated = {
      ...existing,
      patientName: body.patientName !== undefined ? String(body.patientName).trim() || existing.patientName : existing.patientName,
      bloodGroup:
        body.bloodGroup && BLOOD_GROUPS.includes(body.bloodGroup)
          ? body.bloodGroup
          : existing.bloodGroup,
      unitsNeeded: nextUnitsNeeded,
      unitsFulfilled: nextUnitsFulfilled,
      hospitalName: body.hospitalName !== undefined ? String(body.hospitalName).trim() || existing.hospitalName : existing.hospitalName,
      city: body.city !== undefined ? String(body.city).trim() || existing.city : existing.city,
      contactName: body.contactName !== undefined ? String(body.contactName).trim() : existing.contactName,
      contactPhone:
        body.contactPhone !== undefined
          ? String(body.contactPhone).replace(/\D/g, "") || existing.contactPhone
          : existing.contactPhone,
      urgency: allowedUrgencies.includes(body.urgency) ? body.urgency : existing.urgency,
      status: allowedStatuses.includes(body.status) ? body.status : existing.status,
      verified: body.verified !== undefined ? Boolean(body.verified) : existing.verified,
      neededBy: body.neededBy !== undefined ? String(body.neededBy).trim() : existing.neededBy,
      notes: body.notes !== undefined ? String(body.notes).trim() : existing.notes,
    };

    if (updated.status === "Fulfilled") {
      updated.unitsFulfilled = updated.unitsNeeded;
    }

    const requests = [...store.requests];
    requests[index] = updated;
    await saveStore({ ...store, requests });

    return NextResponse.json({ request: updated });
  } catch (err) {
    console.error("PATCH /api/requests/[id] error:", err);
    return NextResponse.json({ error: "Failed to update request." }, { status: 500 });
  }
}

export async function DELETE(_request, context) {
  const denied = publicWriteDenied();
  if (denied) return denied;

  try {
    const { id } = await context.params;
    const store = await getStore();
    const exists = store.requests.some((r) => r.id === id);
    if (!exists) {
      return NextResponse.json({ error: "Request not found." }, { status: 404 });
    }
    const requests = store.requests.filter((r) => r.id !== id);
    await saveStore({ ...store, requests });
    return NextResponse.json({ deleted: true, id });
  } catch (err) {
    console.error("DELETE /api/requests/[id] error:", err);
    return NextResponse.json({ error: "Failed to delete request." }, { status: 500 });
  }
}
