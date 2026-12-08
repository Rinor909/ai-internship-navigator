import { NextRequest, NextResponse } from "next/server";

// Locks every AI route behind a secret access code (ACCESS_CODE env var).
export function middleware(req: NextRequest) {
  const required = process.env.ACCESS_CODE?.trim();
  if (!required) return NextResponse.next(); // not configured yet -> open

  const provided = req.headers.get("x-access-code")?.trim();
  if (provided !== required) {
    return NextResponse.json(
      { error: "Unauthorized: invalid or missing access code." },
      { status: 401 }
    );
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/api/navigate", "/api/tailor", "/api/interview-eval"],
};
