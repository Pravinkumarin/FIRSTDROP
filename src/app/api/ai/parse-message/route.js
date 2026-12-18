import { NextResponse } from "next/server";
import { parseEmergencyMessage } from "@/lib/ai";

export async function POST(request) {
  try {
    const body = await request.json();
    const message = String(body.message || "").trim();

    if (message.length < 10) {
      return NextResponse.json(
        { error: "Paste at least a short emergency message to analyze." },
        { status: 400 }
      );
    }

    const output = await parseEmergencyMessage(message);
    return NextResponse.json(output);
  } catch (err) {
    console.error("POST /api/ai/parse-message error:", err);
    return NextResponse.json(
      { error: "Failed to parse emergency message." },
      { status: 500 }
    );
  }
}
