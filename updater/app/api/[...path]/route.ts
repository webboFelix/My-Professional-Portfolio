import { NextRequest, NextResponse } from "next/server";
import { getBackendApiUrl } from "@/lib/backend";
import { getSecret } from "@/lib/secrets";
import { isSameOriginMutation, openBackendSession } from "@/lib/bffSession.mjs";

export const dynamic = "force-dynamic";
const cookieName = "admin_session";

type RouteContext = { params: Promise<{ path: string[] }> };

function cookieSecret() {
  return getSecret("BFF_COOKIE_SECRET");
}

function clearSessionCookie(response: NextResponse) {
  response.cookies.set(cookieName, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 0,
  });
  return response;
}

async function forward(request: NextRequest, context: RouteContext) {
  if (!["GET", "POST", "PUT", "PATCH", "DELETE"].includes(request.method)) {
    return NextResponse.json(
      { error: "Method not allowed." },
      { status: 405, headers: { "Cache-Control": "no-store" } },
    );
  }
  if (
    !["GET"].includes(request.method) &&
    !isSameOriginMutation(request)
  ) {
    return NextResponse.json(
      { error: "Request origin is not allowed." },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }

  const { path } = await context.params;
  const backendPath = path.map((segment) => encodeURIComponent(segment)).join("/");
  let token: string | undefined;
  const cookie = request.cookies.get(cookieName)?.value;
  const secret = cookieSecret();
  if (cookie && secret) {
    token =
      openBackendSession(cookie, secret)?.token;
  }

  const headers = new Headers();
  const contentType = request.headers.get("content-type");
  if (contentType) headers.set("Content-Type", contentType);
  const accept = request.headers.get("accept");
  if (accept) headers.set("Accept", accept);
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const init: RequestInit & { duplex?: "half" } = {
    method: request.method,
    headers,
    cache: "no-store",
    redirect: "manual",
    signal: AbortSignal.timeout(
      request.method === "POST" &&
        request.nextUrl.pathname === "/api/cheatsheets/admin/sync"
        ? 150_000
        : 120_000,
    ),
  };
  if (request.method !== "GET" && request.body) {
    init.body = request.body;
    init.duplex = "half";
  }

  try {
    const upstream = await fetch(
      `${getBackendApiUrl(backendPath)}${request.nextUrl.search}`,
      init,
    );
    const responseHeaders = new Headers({
      "Cache-Control": "private, no-store",
    });
    for (const headerName of [
      "content-type",
      "content-disposition",
      "location",
      "referrer-policy",
    ]) {
      const value = upstream.headers.get(headerName);
      if (value) responseHeaders.set(headerName, value);
    }

    const response = new NextResponse(upstream.body, {
      status: upstream.status,
      headers: responseHeaders,
    });
    return upstream.status === 401 ? clearSessionCookie(response) : response;
  } catch (error) {
    console.error(
      `Backend request forwarding failed (${error instanceof Error ? error.name : "unknown error"}).`,
    );
    return NextResponse.json(
      { error: "Backend API is unavailable." },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}

export const GET = forward;
export const POST = forward;
export const PUT = forward;
export const PATCH = forward;
export const DELETE = forward;
