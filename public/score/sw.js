/*
 * Offline shell for /score. Plain JavaScript on purpose: it runs outside the
 * Next.js bundle. The constants below mirror `src/lib/score.ts`; the test
 * `test/scorer/service-worker.test.ts` parses both and fails on drift.
 */
const CACHE_VERSION = "v5";
const CACHE_NAME = `olb-score-shell-${CACHE_VERSION}`;
const OFFLINE_SHELL = "/score";
const OFFLINE_SHELL_MARKER = "/score/__offline-shell";
const OFFLINE_SHELL_MESSAGE = "olb-score-offline-shell";

const SKIP_WAITING = "SKIP_WAITING";
const CACHE_GAME = "CACHE_GAME";

const PRECACHE = [
  "/score",
  "/score/new",
  "/score/manifest.webmanifest",
  "/score/icon.svg",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    Promise.all(
      PRECACHE.map((path) =>
        caches
          .open(CACHE_NAME)
          .then((cache) => cache.add(path))
          .catch(() => undefined),
      ),
    ),
  );
  // No skipWaiting: the page shows an update prompt and the user decides when
  // a new scorer build takes over an in-progress game.
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter(
            (key) => key.startsWith("olb-score-shell-") && key !== CACHE_NAME,
          )
          .map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("message", (event) => {
  const data = event.data || {};
  if (data.type === SKIP_WAITING) {
    event.waitUntil(self.skipWaiting());
    return;
  }
  if (data.type === CACHE_GAME && Array.isArray(data.paths)) {
    const paths = data.paths.filter(
      (path) =>
        typeof path === "string" &&
        (path === "/score" || path.startsWith("/score/")),
    );
    event.waitUntil(
      caches.open(CACHE_NAME).then((cache) =>
        Promise.all(
          paths.map((path) => cache.add(path).catch(() => undefined)),
        ),
      ),
    );
  }
});

function isStatic(pathname) {
  return (
    pathname.startsWith("/_next/static/") ||
    pathname.startsWith("/score/icons/") ||
    pathname === "/score/icon.svg" ||
    pathname === "/score/manifest.webmanifest"
  );
}

function isGameRoute(pathname) {
  return /^\/score\/[^/]+(?:\/score)?$/.test(pathname);
}

async function notifyOfflineShell(clientId) {
  if (!clientId) return;
  try {
    const client = await self.clients.get(clientId);
    client?.postMessage({ type: OFFLINE_SHELL_MESSAGE });
  } catch {
    // The page is gone; the cache marker still records the offline fallback.
  }
}

async function offlineNavigation(request, clientId) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request, { ignoreSearch: true });
  if (cached) {
    // The requested game was opened online before: serve it with no shell
    // warning. Only the `/score` fallback below means "this game was never
    // precached on this device".
    return cached;
  }

  const shell = await cache.match(OFFLINE_SHELL);
  if (!shell) return Response.error();
  await cache.put(OFFLINE_SHELL_MARKER, new Response("1")).catch(() => undefined);
  await notifyOfflineShell(clientId);
  const body = await shell.text();
  return new Response(body, {
    status: 200,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname === "/score/sw.js") return;

  if (request.mode === "navigate") {
    if (url.pathname !== OFFLINE_SHELL && !url.pathname.startsWith("/score/")) {
      return;
    }
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(request);
          if (response.ok && isGameRoute(url.pathname)) {
            // A visited setup or scoring route reopens offline. A response
            // that cannot be stored must still reach the page.
            try {
              const cache = await caches.open(CACHE_NAME);
              await cache.put(request, response.clone());
            } catch {
              // Opaque or Vary:* responses are not cacheable.
            }
          }
          return response;
        } catch {
          return offlineNavigation(request, event.clientId);
        }
      })(),
    );
    return;
  }

  if (isStatic(url.pathname)) {
    event.respondWith(
      (async () => {
        const cached = await caches.match(request);
        if (cached) return cached;
        const response = await fetch(request);
        if (response.ok) {
          try {
            const cache = await caches.open(CACHE_NAME);
            await cache.put(request, response.clone());
          } catch {
            // Not cacheable; the network response still wins.
          }
        }
        return response;
      })(),
    );
    return;
  }

  if (url.pathname.startsWith("/score/")) {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(request);
          if (response.ok) {
            try {
              const cache = await caches.open(CACHE_NAME);
              await cache.put(request, response.clone());
            } catch {
              // Not cacheable; keep the fresh response.
            }
          }
          return response;
        } catch {
          const cached = await caches.match(request);
          if (cached) return cached;
          return new Response("Sin conexión con el anotador.", {
            status: 503,
            headers: { "content-type": "text/plain; charset=utf-8" },
          });
        }
      })(),
    );
  }
});

// Background Sync is intentionally not used: the outbox needs the bearer
// token and the IndexedDB fold, and a sync event has no page to provide them.
// The page drains the outbox on load, on focus and on a timer instead.
