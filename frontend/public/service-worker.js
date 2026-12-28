const CACHE_VERSION = "v2";
const CACHE_PREFIX = "my-professional-portfolio-";
const STATIC_CACHE = `${CACHE_PREFIX}static-${CACHE_VERSION}`;
const OFFLINE_CACHE = `${CACHE_PREFIX}offline-${CACHE_VERSION}`;
const OFFLINE_URL = "/offline.html";
const OFFLINE_ASSETS = [
  OFFLINE_URL,
  "/icon.svg",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-192.png",
  "/icons/icon-maskable-512.png",
];
const MAX_CACHED_ASSET_SIZE = 5 * 1024 * 1024;
const STATIC_ASSET_PATTERN =
  /^\/_next\/static\/.*\.(?:js|mjs|css|woff2?|ttf|otf)$/i;
const PUBLIC_ASSET_PATTERN =
  /^\/(?:assets\/images|icons)\/.*\.(?:svg|png|jpe?g|webp|avif|ico)$/i;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(OFFLINE_CACHE)
      .then((cache) => cache.addAll(OFFLINE_ASSETS)),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) =>
        Promise.all(
          cacheNames
            .filter(
              (cacheName) =>
                cacheName.startsWith(CACHE_PREFIX) &&
                cacheName !== STATIC_CACHE &&
                cacheName !== OFFLINE_CACHE,
            )
            .map((cacheName) => caches.delete(cacheName)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

async function networkFirstNavigation(request) {
  try {
    return await fetch(request);
  } catch {
    const cache = await caches.open(OFFLINE_CACHE);
    const offlinePage = await cache.match(OFFLINE_URL);
    if (offlinePage) return offlinePage;
    return Response.error();
  }
}

async function networkFirstStaticAsset(request) {
  const cache = await caches.open(STATIC_CACHE);

  try {
    const response = await fetch(request);
    const contentLength = Number(response.headers.get("content-length") || 0);
    const cacheControl = response.headers.get("cache-control") || "";
    if (
      response.ok &&
      response.type === "basic" &&
      !response.headers.has("set-cookie") &&
      !/(?:no-store|private)/i.test(cacheControl) &&
      contentLength > 0 &&
      contentLength <= MAX_CACHED_ASSET_SIZE
    ) {
      await cache.put(request, response.clone());
    }
    return response;
  } catch {
    const cachedResponse = await cache.match(request);
    if (cachedResponse) return cachedResponse;

    const offlineCache = await caches.open(OFFLINE_CACHE);
    return (await offlineCache.match(request)) || Response.error();
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(networkFirstNavigation(request));
    return;
  }

  if (
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/_next/data/") ||
    url.pathname === OFFLINE_URL
  ) {
    return;
  }

  if (
    STATIC_ASSET_PATTERN.test(url.pathname) ||
    PUBLIC_ASSET_PATTERN.test(url.pathname)
  ) {
    event.respondWith(networkFirstStaticAsset(request));
  }
});
