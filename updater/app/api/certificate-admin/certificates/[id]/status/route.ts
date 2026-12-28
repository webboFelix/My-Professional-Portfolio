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

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  if (!isCertificateAdminSessionValid(request)) {
    return NextResponse.json(
      { error: "Certificate admin session is missing or expired." },
      { status: 401 },
    );
  }

  const { id } = await context.params;
  if (!id || id.length > 128) {
    return NextResponse.json({ error: "Certificate ID is invalid." }, { status: 400 });
  }

  const token = getCertificateAdminToken();
  const apiUrl = certificateApiUrl();
  if (!token || !apiUrl) {
    return NextResponse.json(
      { error: "Certificate management is not configured on the server." },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  let upstream: Response;
  try {
    upstream = await fetch(
      `${apiUrl}/certificates/admin/${encodeURIComponent(id)}/status`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "X-Certificate-Admin-Token": token,
        },
        body: JSON.stringify(body),
        cache: "no-store",
        signal: AbortSignal.timeout(15_000),
      },
    );
  } catch (error) {
    console.error(
      `Certificate status request failed (${error instanceof Error ? error.name : "unknown error"}).`,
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
