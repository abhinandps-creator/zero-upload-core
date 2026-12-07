"use strict";

const CACHE_NAME = "zeroupload-shell-v2";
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