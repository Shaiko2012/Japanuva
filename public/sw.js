/* Japanuva service worker: app shell, viewed pages, viewed photos and map tiles (capped); APIs network-only */
const CACHE_VERSION = "japanuva-v17";
const SHELL_CACHE = `${CACHE_VERSION}-shell`;
/** Photos the family has looked at (Next image optimizer output). */
const IMAGE_CACHE = `${CACHE_VERSION}-images`;
/** Map tiles, styles and fonts for areas already viewed. Nothing is prefetched in bulk. */
const TILE_CACHE = "japanuva-tiles-v2";
const IMAGE_LIMIT = 120;
const TILE_LIMIT = 400;
/** OpenFreeMap vector tiles (main map) and OpenStreetMap raster tiles (fallback without WebGL). */
const TILE_HOSTS = ["tiles.openfreemap.org", "tile.openstreetmap.org"];
const PRECACHE_URLS = ["/", "/manifest.webmanifest", "/icon-192.png", "/icon-512.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter(
              (key) =>
                key.startsWith("japanuva-") && key !== SHELL_CACHE && key !== IMAGE_CACHE && key !== TILE_CACHE,
            )
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

function isApiRequest(url) {
  return url.pathname.startsWith("/api/");
}

function isNavigationRequest(request) {
  return request.mode === "navigate";
}

function isStaticAsset(url) {
  return (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/icon-") ||
    url.pathname === "/apple-touch-icon.png" ||
    url.pathname === "/favicon-32.png" ||
    url.pathname.endsWith(".svg") ||
    url.pathname.endsWith(".png") ||
    url.pathname.endsWith(".ico") ||
    url.pathname.endsWith(".webp")
  );
}

/** Drop the oldest entries once a cache grows past its limit. */
async function trimCache(name, limit) {
  const cache = await caches.open(name);
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - limit; i++) await cache.delete(keys[i]);
}

/** Cache-first with a size cap, for photos and map tiles that do not change. */
async function cacheFirstCapped(request, cacheName, limit) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) return cached;
  try {
    const response = await fetch(request);
    if (response && response.ok) {
      await cache.put(request, response.clone());
      trimCache(cacheName, limit);
    }
    return response;
  } catch (error) {
    // Offline: an optimized photo cached at another width is better than nothing.
    const url = new URL(request.url);
    const source = url.searchParams.get("url");
    if (url.pathname === "/_next/image" && source) {
      for (const key of await cache.keys()) {
        if (new URL(key.url).searchParams.get("url") === source) return cache.match(key);
      }
    }
    throw error;
  }
}

async function networkFirstIn(request, cacheName) {
  const cache = await caches.open(cacheName);
  try {
    const response = await fetch(request);
    if (response && response.ok) cache.put(request, response.clone());
    return response;
  } catch (error) {
    const cached = await cache.match(request);
    if (cached) return cached;
    throw error;
  }
}

async function networkFirst(request) {
  const cache = await caches.open(SHELL_CACHE);
  try {
    const response = await fetch(request);
    if (response && response.ok && request.method === "GET") {
      cache.put(request, response.clone());
    }
    return response;
  } catch (error) {
    const cached = await cache.match(request);
    if (cached) return cached;
    throw error;
  }
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(SHELL_CACHE);
  const cached = await cache.match(request);
  const networkPromise = fetch(request)
    .then((response) => {
      if (response && response.ok && request.method === "GET") {
        cache.put(request, response.clone());
      }
      return response;
    })
    .catch(() => cached);

  return cached || networkPromise;
}

async function navigationHandler(request) {
  try {
    const response = await fetch(request);
    const cache = await caches.open(SHELL_CACHE);
    if (response && response.ok) {
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    const cache = await caches.open(SHELL_CACHE);
    return (
      (await cache.match(request)) ||
      (await cache.match("/")) ||
      new Response("Offline", {
        status: 503,
        statusText: "Offline",
        headers: { "Content-Type": "text/plain; charset=utf-8" },
      })
    );
  }
}

/** The page lists static files it loaded before this worker took control, so they work offline too. */
self.addEventListener("message", (event) => {
  const data = event.data;
  if (!data || data.type !== "cache-assets" || !Array.isArray(data.urls)) return;
  const urls = data.urls
    .filter((u) => typeof u === "string")
    .map((u) => new URL(u, self.location.origin))
    .filter((u) => u.origin === self.location.origin && u.pathname.startsWith("/_next/static/"))
    .slice(0, 300);
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) =>
      Promise.all(
        urls.map(async (u) => {
          if (await cache.match(u.href)) return;
          try {
            const res = await fetch(u.href);
            if (res.ok) await cache.put(u.href, res);
          } catch {
            /* offline or gone: skip */
          }
        }),
      ),
    ),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (TILE_HOSTS.includes(url.hostname)) {
    // Tiles, fonts and icons never change at a given address: cache first. Styles and the tile
    // index change when OpenFreeMap publishes new data: network first, cached copy offline.
    const fixed = /\.(pbf|png|json)$/.test(url.pathname) || url.pathname.includes("/fonts/");
    event.respondWith(
      fixed ? cacheFirstCapped(request, TILE_CACHE, TILE_LIMIT) : networkFirstIn(request, TILE_CACHE),
    );
    return;
  }
  if (url.origin !== self.location.origin) return;

  if (url.pathname === "/_next/image" || url.pathname.startsWith("/api/place-photo/")) {
    event.respondWith(cacheFirstCapped(request, IMAGE_CACHE, IMAGE_LIMIT));
    return;
  }

  // Never cache API routes aggressively always prefer network.
  if (isApiRequest(url)) {
    event.respondWith(
      fetch(request).catch(
        () =>
          new Response(JSON.stringify({ error: "offline" }), {
            status: 503,
            headers: { "Content-Type": "application/json" },
          }),
      ),
    );
    return;
  }

  if (isNavigationRequest(request)) {
    event.respondWith(navigationHandler(request));
    return;
  }

  if (isStaticAsset(url)) {
    event.respondWith(staleWhileRevalidate(request));
    return;
  }

  event.respondWith(networkFirst(request));
});
