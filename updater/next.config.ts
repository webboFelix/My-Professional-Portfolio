import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  {
    key: "Content-Security-Policy",
    value:
      "default-src 'self'; " +
      "script-src 'self' 'unsafe-eval' 'unsafe-inline'; " +
      "style-src 'self' 'unsafe-inline'; " +
      "img-src 'self' data: https: blob:; " +
      "font-src 'self' data:; " +
      "connect-src 'self' https:; " +
      "frame-src 'self' https://res.cloudinary.com; " +
      "object-src 'none'; " +
      "base-uri 'self'; " +
      "frame-ancestors 'none'; " +
      "form-action 'self'; " +
      "upgrade-insecure-requests",
  },
];

const configuredApiUrl = (
  process.env.BACKEND_API_URL || process.env.NEXT_PUBLIC_API_URL
)?.replace(/\/+$/, "");
const backendApiUrl = configuredApiUrl
  ? configuredApiUrl.endsWith("/api")
    ? configuredApiUrl
    : `${configuredApiUrl}/api`
  : "";
const backendRootUrl = backendApiUrl.replace(/\/api$/, "");

const nextConfig: NextConfig = {
  // Standalone mode keeps the admin deployment independent of the source tree.
  output: "standalone",
  turbopack: {
    root: process.cwd(),
  },
  allowedDevOrigins: ["172.20.0.1", "localhost"],
  async rewrites() {
    if (!backendApiUrl) return [];
    return [
      {
        source: "/health",
        destination: `${backendRootUrl}/health`,
      },
      {
        source: "/api/:path*",
        destination: `${backendApiUrl}/:path*`,
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
