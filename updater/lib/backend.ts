export function getBackendApiUrl(path = "") {
  const configured = process.env.BACKEND_API_URL?.trim();
  if (!configured) throw new Error("BACKEND_API_URL is not configured.");

  const url = new URL(configured);
  if (url.username || url.password || url.search || url.hash) {
    throw new Error("BACKEND_API_URL must not contain credentials or query data.");
  }
  if (!["https:", "http:"].includes(url.protocol)) {
    throw new Error("BACKEND_API_URL must use HTTP or HTTPS.");
  }
  const privateDockerApi =
    url.protocol === "http:" &&
    url.hostname === "api" &&
    url.port === "5000";
  // Compose's API is reachable only over its private bridge; hosted deployments require HTTPS.
  if (
    process.env.NODE_ENV === "production" &&
    url.protocol !== "https:" &&
    !privateDockerApi
  ) {
    throw new Error("BACKEND_API_URL must use HTTPS in production.");
  }

  const basePath = url.pathname.replace(/\/+$/, "");
  const apiPath = basePath.endsWith("/api") ? basePath : `${basePath}/api`;
  const suffix = path
    .split("/")
    .filter(Boolean)
    .map(encodeURIComponent)
    .join("/");
  return `${url.origin}${apiPath}${suffix ? `/${suffix}` : ""}`;
}
