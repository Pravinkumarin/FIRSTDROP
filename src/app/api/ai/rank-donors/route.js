import { NextResponse } from "next/server";
import { getStore } from "@/lib/store";
import { rankDonorsWithAI } from "@/lib/ai";
import {
  getPublicDemoStore,
  IS_PUBLIC_DEMO,
  rankPublicDonors,
} from "@/lib/publicDemo";

export async function POST(request) {
  try {
    const body = await request.json();
    const requestId = String(body.requestId || "").trim();
    const store = IS_PUBLIC_DEMO ? getPublicDemoStore() : await getStore();

    const bloodRequest = store.requests.find((r) => r.id === requestId);
    if (!bloodRequest) {
      return NextResponse.json({ error: "Blood request not found." }, { status: 404 });
    }

    const output = IS_PUBLIC_DEMO
      ? rankPublicDonors(bloodRequest, store.donors)
      : await rankDonorsWithAI(bloodRequest, store.donors);
    return NextResponse.json(output, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    console.error("POST /api/ai/rank-donors error:", err);
    return NextResponse.json(
      { error: "Failed to rank compatible donors." },
      { status: 500 }
    );
  }
}
