import { NextResponse } from "next/server";
import { getStore } from "@/lib/store";
import { rankDonorsWithAI } from "@/lib/ai";

export async function POST(request) {
  try {
    const body = await request.json();
    const requestId = String(body.requestId || "").trim();
    const store = await getStore();

    const bloodRequest = store.requests.find((r) => r.id === requestId);
    if (!bloodRequest) {
      return NextResponse.json({ error: "Blood request not found." }, { status: 404 });
    }

    const output = await rankDonorsWithAI(bloodRequest, store.donors);
    return NextResponse.json(output);
  } catch (err) {
    console.error("POST /api/ai/rank-donors error:", err);
    return NextResponse.json(
      { error: "Failed to rank compatible donors." },
      { status: 500 }
    );
  }
}
