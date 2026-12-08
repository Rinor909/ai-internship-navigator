import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    providers: {
      anthropic: Boolean(process.env.ANTHROPIC_API_KEY?.trim()),
      gemini: Boolean(process.env.GEMINI_API_KEY?.trim()),
    },
    endpoints: ["POST /api/navigate", "POST /api/tailor"],
  });
}
