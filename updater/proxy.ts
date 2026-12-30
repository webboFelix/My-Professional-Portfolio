import { NextRequest, NextResponse } from "next/server";
import { getBackendApiUrl } from "@/lib/backend";
import { getSecret } from "@/lib/secrets";
import { openBackendSession } from "@/lib/bffSession.mjs";

const cookieName = "admin_session";

function getErrorCauseCode(error: unknown) {
  if (!(error instanceof Error) || typeof error.cause !== "object" || !error.cause) {
    return undefined;
  }
  if (!("code" in error.cause) || typeof error.cause.code !== "string") {
    return undefined;
  }
  return error.cause.code;
}

export async function proxy(request: NextRequest) {
  if (
    request.nextUrl.pathname === "/login" ||
    request.nextUrl.pathname === "/health"
  ) {
    return NextResponse.next();
  }

  const secret = getSecret("BFF_COOKIE_SECRET");
  const session = secret
    ? openBackendSession(
        request.cookies.get(cookieName)?.value,
        secret,
      )
    : null;
  if (!session) {
    const response = NextResponse.redirect(new URL("/login", request.url));
    response.cookies.delete(cookieName);
    response.headers.set("Cache-Control", "no-store");
    return response;
  }

  try {
    const upstream = await fetch(getBackendApiUrl("auth/me"), {
      headers: { Authorization: `Bearer ${session.token}` },
      cache: "no-store",
      signal: AbortSignal.timeout(8_000),
    });
    if (upstream.status === 401 || upstream.status === 403) {
      const response = NextResponse.redirect(new URL("/login", request.url));
      response.cookies.delete(cookieName);
      response.headers.set("Cache-Control", "no-store");
      return response;
    }
    if (!upstream.ok) {
      return new NextResponse("Administrator authentication is unavailable.", {
        status: 503,
        headers: { "Cache-Control": "no-store" },
      });
    }
  } catch (error) {
    const causeCode = getErrorCauseCode(error);
    console.error(
      `Protected updater page authentication failed (${error instanceof Error ? error.name : "unknown error"}${causeCode ? `, ${causeCode}` : ""}).`,
    );
    return new NextResponse("Administrator authentication is unavailable.", {
      status: 503,
      headers: { "Cache-Control": "no-store" },
    });
  }

  const response = NextResponse.next();
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|icon.svg|icons/|manifest.webmanifest|service-worker.js|api/).*)",
  ],
};
