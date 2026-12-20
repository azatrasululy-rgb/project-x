const CACHE = "project-x-offline-v1";

const FILES = [
  "./",
  "./index.html"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(FILES))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys
          .filter(key =>
            key.startsWith("project-x-offline-") &&
            key !== CACHE
          )
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);

  if (request.method !== "GET") return;

  if (!url.href.startsWith(self.registration.scope)) {
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);

    try {
      const response = await fetch(request);

      if (response.ok) {
        try {
          await cache.put(request, response.clone());

          if (request.mode === "navigate") {
            await cache.put(
              "./index.html",
              response.clone()
            );
          }
        } catch {}

        return response;
      }

      if (request.mode === "navigate") {
        return await cache.match("./index.html")
          || response;
      }

      return response;

    } catch {
      if (request.mode === "navigate") {
        return await cache.match("./index.html")
          || await cache.match("./")
          || Response.error();
      }

      return await cache.match(request)
        || Response.error();
    }
  })());
});
