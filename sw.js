"use strict";

const CACHE_NAME = "zeroupload-shell-v20";
const CORE_ASSETS = [
  "/", "/index.html", "/style.css", "/home.css", "/tool-ui.css", "/home.js",
  "/tool-core.js", "/tools.json", "/manifest.webmanifest", "/favicon.svg",
  "/developer-tools/", "/developer-tools/index.html", "/developer-tools.js",
  "/image-cropper/", "/image-cropper/index.html", "/image-rotator/", "/image-rotator/index.html", "/image-watermark/", "/image-watermark/index.html", "/image-to-data-url/", "/image-to-data-url/index.html", "/word-counter/", "/word-counter/index.html", "/case-converter/", "/case-converter/index.html", "/remove-duplicate-lines/", "/remove-duplicate-lines/index.html", "/text-sort-lines/", "/text-sort-lines/index.html", "/character-frequency/", "/character-frequency/index.html", "/json-validator/", "/json-validator/index.html", "/html-minifier/", "/html-minifier/index.html", "/markdown-to-html/", "/markdown-to-html/index.html", "/xml-formatter/", "/xml-formatter/index.html", "/yaml-json-converter/", "/yaml-json-converter/index.html", "/percentage-change-calculator/", "/percentage-change-calculator/index.html", "/average-calculator/", "/average-calculator/index.html", "/date-add-subtract-calculator/", "/date-add-subtract-calculator/index.html", "/gpa-calculator/", "/gpa-calculator/index.html", "/loan-affordability-calculator/", "/loan-affordability-calculator/index.html", "/fuel-cost-calculator/", "/fuel-cost-calculator/index.html", "/age-in-days-calculator/", "/age-in-days-calculator/index.html", "/data-size-converter/", "/data-size-converter/index.html", "/temperature-converter/", "/temperature-converter/index.html", "/speed-converter/", "/speed-converter/index.html", "/volume-converter/", "/volume-converter/index.html", "/length-converter/", "/length-converter/index.html", "/weight-converter/", "/weight-converter/index.html",
  "/calculators/", "/calculators/index.html", "/calculators.js",
  "/image-converters/", "/image-compression/", "/image-resizing/", "/image-editing/", "/unit-converters/", "/data-converters/", "/text-utilities/", "/time-converters/",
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
  const isAppCode = /\.(?:js|json|css)$/.test(url.pathname) ||
    request.mode === "navigate" || url.pathname.endsWith("/");

  if (isAppCode) {
    event.respondWith(fetch(new Request(request, { cache: "no-store" })).then(response => {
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
