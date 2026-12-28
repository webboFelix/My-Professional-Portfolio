import { NextRequest, NextResponse } from "next/server";
import {
  getCertificateAdminToken,
  isCertificateAdminSessionValid,
} from "@/lib/certificateAdminSession";

export const dynamic = "force-dynamic";

function certificateApiUrl() {
  const configured =
    process.env.BACKEND_API_URL || process.env.NEXT_PUBLIC_API_URL;
  if (!configured) return null;
  const root = configured.trim().replace(/\/+$/, "");
  return root.endsWith("/api") ? root : `${root}/api`;
}

async function forward(request: NextRequest, method: "GET" | "POST") {
  if (!isCertificateAdminSessionValid(request)) {
    return NextResponse.json(
      { error: "Certificate admin session is missing or expired." },
      { status: 401 },
    );
  }

  const token = getCertificateAdminToken();
  const apiUrl = certificateApiUrl();
  if (!token || !apiUrl) {
    return NextResponse.json(
      { error: "Certificate management is not configured on the server." },
      { status: 503 },
    );
  }

  let body: FormData | undefined;
  if (method === "POST") {
    try {
      body = await request.formData();
    } catch {
      return NextResponse.json(
        { error: "Unable to read the certificate upload form." },
        { status: 400 },
      );
    }
  }

  let upstream: Response;
  try {
    upstream = await fetch(`${apiUrl}/certificates/admin`, {
      method,
      headers: { "X-Certificate-Admin-Token": token },
      body,
      cache: "no-store",
      signal: AbortSignal.timeout(120_000),
    });
  } catch (error) {
    console.error(
      `Certificate admin API request failed (${error instanceof Error ? error.name : "unknown error"}).`,
    );
    return NextResponse.json(
      { error: "Certificate API is unavailable." },
      { status: 502 },
    );
  }

  const headers = new Headers({
    "Cache-Control": "no-store",
    "Content-Type": upstream.headers.get("content-type") || "application/json",
  });
  return new NextResponse(await upstream.arrayBuffer(), {
    status: upstream.status,
    headers,
  });
}

export function GET(request: NextRequest) {
  return forward(request, "GET");
}

export function POST(request: NextRequest) {
  return forward(request, "POST");
}
