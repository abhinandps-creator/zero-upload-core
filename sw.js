"use strict";

const CACHE_NAME = "zeroupload-shell-v3";
const CORE_ASSETS = [
  "/", "/index.html", "/style.css", "/home.css", "/tool-ui.css", "/home.js",
  "/tool-core.js", "/tools.json", "/manifest.webmanifest", "/favicon.svg",
  "/developer-tools/", "/developer-tools/index.html", "/developer-tools.js",
  "/calculators/", "/calculators/index.html", "/calculators.js",
  "/how-it-works/", "/about/", "/privacy/", "/terms/", "/contact/"
];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE_NAME)
    .then(cache => cache.addAll(CORE_ASSETS))
    .then(() => self.skipWaiting()));
});

self.addEventListener("activate", event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // HTML and application code must revalidate so a deployment cannot leave
  // visitors running stale JavaScript from an older broken release.
  const isAppCode = /\\.(?:js|json|css)$/.test(url.pathname) ||
    request.mode === "navigate" || url.pathname.endsWith("/");

  if (isAppCode) {
    event.respondWith(fetch(request).then(response => {
      if (response.ok && response.type === "basic") {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
      }
      return response;
    }).catch(() => caches.match(request).then(cached => cached || caches.match("/404.html"))));
    return;
  }

  event.respondWith(caches.match(request).then(cached => {
    if (cached) return cached;
    return fetch(request).then(response => {
      if (response.ok && response.type === "basic") {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
      }
      return response;
    }).catch(() => caches.match("/404.html"));
  }));
});
