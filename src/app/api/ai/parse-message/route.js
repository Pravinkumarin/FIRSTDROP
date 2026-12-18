import { NextResponse } from "next/server";
import { fallbackParseMessage, parseEmergencyMessage } from "@/lib/ai";
import { IS_PUBLIC_DEMO } from "@/lib/publicDemo";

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

    const output = IS_PUBLIC_DEMO
      ? { provider: "smart-fallback", result: fallbackParseMessage(message) }
      : await parseEmergencyMessage(message);
    return NextResponse.json(output, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    console.error("POST /api/ai/parse-message error:", err);
    return NextResponse.json(
      { error: "Failed to parse emergency message." },
      { status: 500 }
    );
  }
}
