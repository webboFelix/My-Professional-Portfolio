import { NextRequest, NextResponse } from "next/server";
import { getBackendApiUrl } from "@/lib/backend";
import { getSecret } from "@/lib/secrets";
import {
  isSameOriginMutation,
  openBackendSession,
  sealBackendSession,
} from "@/lib/bffSession.mjs";

export const dynamic = "force-dynamic";
const cookieName = "admin_session";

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

function errorResponse(message: string, status: number) {
  return NextResponse.json(
    { error: message },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

function getSession(request: NextRequest) {
  const secret = cookieSecret();
  if (!secret) return null;
  return openBackendSession(
    request.cookies.get(cookieName)?.value,
    secret,
  );
}

async function callBackend(path: string, method: string, token?: string, body?: string) {
  const headers = new Headers({ Accept: "application/json" });
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (body !== undefined) headers.set("Content-Type", "application/json");

  return fetch(getBackendApiUrl(path), {
    method,
    headers,
    body,
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ action: string }> },
) {
  const { action } = await context.params;
  if (action !== "me") return errorResponse("Not found.", 404);

  const session = getSession(request);
  if (!session) {
    return clearSessionCookie(errorResponse("Authentication required.", 401));
  }

  try {
    const upstream = await callBackend("auth/me", "GET", session.token);
    const body = await upstream.arrayBuffer();
    const response = new NextResponse(body, {
      status: upstream.status,
      headers: {
        "Cache-Control": "no-store",
        "Content-Type": upstream.headers.get("content-type") || "application/json",
      },
    });
    return upstream.status === 401 ? clearSessionCookie(response) : response;
  } catch (error) {
    console.error(
      `Administrator session lookup failed (${error instanceof Error ? error.name : "unknown error"}).`,
    );
    return errorResponse("Authentication service is unavailable.", 502);
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ action: string }> },
) {
  if (!isSameOriginMutation(request)) {
    return errorResponse("Request origin is not allowed.", 403);
  }
  const { action } = await context.params;

  if (action === "logout") {
    const session = getSession(request);
    let response: NextResponse;
    if (session) {
      try {
        const upstream = await callBackend("auth/logout", "POST", session.token);
        if (!upstream.ok && upstream.status !== 401) {
          response = errorResponse("Unable to end the administrator session.", 502);
        } else {
          response = new NextResponse(null, {
            status: 204,
            headers: { "Cache-Control": "no-store" },
          });
        }
      } catch (error) {
        console.error(
          `Administrator logout failed (${error instanceof Error ? error.name : "unknown error"}).`,
        );
        response = errorResponse("Unable to reach the authentication service.", 502);
      }
    } else {
      response = new NextResponse(null, {
        status: 204,
        headers: { "Cache-Control": "no-store" },
      });
    }
    return clearSessionCookie(response);
  }

  if (action !== "login") return errorResponse("Not found.", 404);

  const secret = cookieSecret();
  if (!secret || Buffer.byteLength(secret) < 32) {
    return errorResponse("Administrator authentication is not configured.", 503);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse("Request body must be valid JSON.", 400);
  }
  if (
    !body ||
    typeof body !== "object" ||
    !("email" in body) ||
    !("password" in body) ||
    typeof body.email !== "string" ||
    typeof body.password !== "string"
  ) {
    return errorResponse("Invalid email or password.", 401);
  }

  try {
    const upstream = await callBackend("auth/login", "POST", undefined, JSON.stringify(body));
    let upstreamBody: {
      error?: unknown;
      sessionToken?: unknown;
      expiresAt?: unknown;
      user?: { role?: unknown };
    };
    try {
      upstreamBody = await upstream.json();
    } catch {
      return errorResponse("Authentication service returned an invalid response.", 502);
    }
    if (!upstream.ok) {
      return errorResponse(
        upstream.status === 401
          ? "Invalid email or password."
          : typeof upstreamBody?.error === "string"
            ? upstreamBody.error
            : "Unable to sign in.",
        upstream.status,
      );
    }

    if (
      typeof upstreamBody?.sessionToken !== "string" ||
      !/^[A-Za-z0-9_-]{43}$/.test(upstreamBody.sessionToken) ||
      typeof upstreamBody?.expiresAt !== "string" ||
      upstreamBody?.user?.role !== "administrator"
    ) {
      console.error("Authentication service returned an invalid session response.");
      return errorResponse("Unable to sign in.", 502);
    }

    const expiresAt = new Date(upstreamBody.expiresAt);
    const maxAge = Math.floor((expiresAt.getTime() - Date.now()) / 1000);
    if (!Number.isFinite(maxAge) || maxAge <= 0) {
      return errorResponse("Unable to sign in.", 502);
    }

    const response = NextResponse.json(
      { user: upstreamBody.user },
      { headers: { "Cache-Control": "no-store" } },
    );
    response.cookies.set(
      cookieName,
      sealBackendSession(upstreamBody.sessionToken, upstreamBody.expiresAt, secret),
      {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        path: "/",
        expires: expiresAt,
        maxAge,
      },
    );
    return response;
  } catch (error) {
    console.error(
      `Administrator login forwarding failed (${error instanceof Error ? error.name : "unknown error"}).`,
    );
    return errorResponse("Authentication service is unavailable.", 502);
  }
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ action: string }> },
) {
  if (!isSameOriginMutation(request)) {
    return errorResponse("Request origin is not allowed.", 403);
  }
  const { action } = await context.params;
  if (action !== "password") return errorResponse("Not found.", 404);

  const session = getSession(request);
  if (!session) {
    return clearSessionCookie(errorResponse("Authentication required.", 401));
  }

  let body: string;
  try {
    body = JSON.stringify(await request.json());
  } catch {
    return errorResponse("Request body must be valid JSON.", 400);
  }

  try {
    const upstream = await callBackend("auth/password", "PUT", session.token, body);
    if (upstream.status === 401) {
      return clearSessionCookie(errorResponse("Authentication required.", 401));
    }
    if (upstream.status === 204) {
      return new NextResponse(null, {
        status: 204,
        headers: { "Cache-Control": "no-store" },
      });
    }
    const responseBody = await upstream.arrayBuffer();
    return new NextResponse(responseBody, {
      status: upstream.status,
      headers: {
        "Cache-Control": "no-store",
        "Content-Type": upstream.headers.get("content-type") || "application/json",
      },
    });
  } catch (error) {
    console.error(
      `Administrator password change forwarding failed (${error instanceof Error ? error.name : "unknown error"}).`,
    );
    return errorResponse("Authentication service is unavailable.", 502);
  }
}
