import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  clearCertificateAdminSession,
  getCertificateAdminToken,
  isCertificateAdminSessionValid,
  setCertificateAdminSession,
} from "@/lib/certificateAdminSession";

export const dynamic = "force-dynamic";

function tokenMatches(provided: unknown, expected: string) {
  if (typeof provided !== "string") return false;
  const providedBuffer = Buffer.from(provided);
  const expectedBuffer = Buffer.from(expected);
  return (
    providedBuffer.length === expectedBuffer.length &&
    timingSafeEqual(providedBuffer, expectedBuffer)
  );
}

export async function POST(request: NextRequest) {
  const expectedToken = getCertificateAdminToken();
  if (!expectedToken) {
    return NextResponse.json(
      { error: "Certificate admin access is not configured on the server." },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  const token =
    body && typeof body === "object" && "token" in body
      ? body.token
      : undefined;
  if (!tokenMatches(token, expectedToken)) {
    return NextResponse.json({ error: "Invalid certificate admin token." }, { status: 401 });
  }

  const response = NextResponse.json({ authenticated: true });
  setCertificateAdminSession(response, expectedToken);
  return response;
}

export async function DELETE() {
  const response = NextResponse.json({ authenticated: false });
  clearCertificateAdminSession(response);
  return response;
}

export async function GET(request: NextRequest) {
  const response = NextResponse.json({
    authenticated: isCertificateAdminSessionValid(request),
  });
  response.headers.set("Cache-Control", "no-store");
  return response;
}
