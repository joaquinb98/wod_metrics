// Bump when caching strategy changes so clients drop old stale entries
const CACHE_NAME = "wod-metrics-static-v2";
const OFFLINE_PATHS = ["/", "/dashboard", "/exercises", "/sessions/new", "/manifest.webmanifest", "/icons/icon-192.png", "/icons/icon-512.png"];

/**
 * App Router fetches RSC / router data as GETs. Our old `cache.add` for every
 * successful 200 made those responses cache-first, so the UI showed old sessions
 * after navigation (especially on mobile) until a hard reload.
 * Never store or read those from CacheStorage — always hit the network.
 */
function isNextRscOrRouterDataRequest(request) {
  const url = new URL(request.url);
  if (url.searchParams.has("_rsc")) {
    return true;
  }
  if (url.pathname === "/_next/data") {
    return true;
  }
  if (url.pathname.startsWith("/_next/middleware")) {
    return true;
  }
  // https://github.com/vercel/next.js/blob/canary/packages/next/src/client/components/app-router-headers.js
  const h = request.headers;
  if (h.get("RSC") || h.get("rsc")) {
    return true;
  }
  if (h.get("Next-Router-Prefetch") || h.get("Next-Router-State-Tree") || h.get("Next-Router-Segment-Prefetch")) {
    return true;
  }
  if (h.get("Next-Url") || h.get("Next-Hmr-Refresh")) {
    return true;
  }
  const accept = h.get("Accept") ?? "";
  if (accept.includes("text/x-component")) {
    return true;
  }
  return false;
}

/**
 * Versioned, immutable build assets; safe to cache.
 */
function isNextStaticOrIcon(request) {
  const url = new URL(request.url);
  return url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/");
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(OFFLINE_PATHS);
    })
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
          return Promise.resolve();
        })
      );
    })
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") {
    return;
  }

  if (isNextRscOrRouterDataRequest(event.request)) {
    event.respondWith(fetch(event.request));
    return;
  }

  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request).catch(() => {
        return caches.match(event.request);
      })
    );
    return;
  }

  if (isNextStaticOrIcon(event.request) || new URL(event.request.url).pathname === "/manifest.webmanifest") {
    event.respondWith(
      caches.match(event.request).then((cached) => {
        if (cached) {
          return cached;
        }
        return fetch(event.request).then((response) => {
          if (response && response.status === 200 && response.type === "basic") {
            const cloned = response.clone();
            void caches.open(CACHE_NAME).then((cache) => cache.put(event.request, cloned));
          }
          return response;
        });
      })
    );
    return;
  }

  // Everything else (app HTML fragments, same-origin fetches, API): no SW cache
  event.respondWith(fetch(event.request));
});
