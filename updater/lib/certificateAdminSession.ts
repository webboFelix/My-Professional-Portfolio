import { createHmac, timingSafeEqual } from "node:crypto";
import type { NextRequest, NextResponse } from "next/server";
import { getSecret } from "./secrets";

export const certificateAdminCookieName = "certificate_admin_session";
const sessionDurationSeconds = 8 * 60 * 60;

export function getCertificateAdminToken() {
  const token = getSecret("certificate_admin_token");
  return token && Buffer.byteLength(token) >= 32 ? token : null;
}

function signature(token: string, expiresAt: string) {
  return createHmac("sha256", token)
    .update(`certificate-admin:${expiresAt}`)
    .digest("base64url");
}

function constantTimeEqual(left: string, right: string) {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  return (
    leftBuffer.length === rightBuffer.length &&
    timingSafeEqual(leftBuffer, rightBuffer)
  );
}

export function isCertificateAdminSessionValid(request: NextRequest) {
  const token = getCertificateAdminToken();
  const value = request.cookies.get(certificateAdminCookieName)?.value;
  if (!token || !value) return false;

  const [expiresAt, providedSignature, ...extra] = value.split(".");
  if (
    extra.length ||
    !/^\d{10}$/.test(expiresAt || "") ||
    Number(expiresAt) <= Math.floor(Date.now() / 1000) ||
    !providedSignature
  ) {
    return false;
  }

  return constantTimeEqual(providedSignature, signature(token, expiresAt));
}

export function setCertificateAdminSession(
  response: NextResponse,
  token: string,
) {
  const expiresAt = String(
    Math.floor(Date.now() / 1000) + sessionDurationSeconds,
  );
  response.cookies.set(
    certificateAdminCookieName,
    `${expiresAt}.${signature(token, expiresAt)}`,
    {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
      maxAge: sessionDurationSeconds,
    },
  );
}

export function clearCertificateAdminSession(response: NextResponse) {
  response.cookies.set(certificateAdminCookieName, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 0,
  });
}
