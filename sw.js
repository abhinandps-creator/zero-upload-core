"use strict";

const CACHE_NAME = "zeroupload-shell-v23";
const CORE_ASSETS = [
  "/", "/index.html", "/style.css", "/home.css", "/tool-ui.css", "/home.js",
  "/tool-core.js", "/tools.json", "/manifest.webmanifest", "/favicon.svg",
  "/developer-tools/", "/developer-tools/index.html", "/developer-tools.js",
  "/image-cropper/", "/image-cropper/index.html", "/image-rotator/", "/image-rotator/index.html",
  "/image-watermark/", "/image-watermark/index.html", "/image-to-data-url/", "/image-to-data-url/index.html",
  "/word-counter/", "/word-counter/index.html", "/case-converter/", "/case-converter/index.html",
  "/remove-duplicate-lines/", "/remove-duplicate-lines/index.html", "/text-sort-lines/", "/text-sort-lines/index.html",
  "/character-frequency/", "/character-frequency/index.html", "/json-validator/", "/json-validator/index.html",
  "/html-minifier/", "/html-minifier/index.html", "/markdown-to-html/", "/markdown-to-html/index.html",
  "/xml-formatter/", "/xml-formatter/index.html", "/yaml-json-converter/", "/yaml-json-converter/index.html",
  "/percentage-change-calculator/", "/percentage-change-calculator/index.html",
  "/average-calculator/", "/average-calculator/index.html",
  "/date-add-subtract-calculator/", "/date-add-subtract-calculator/index.html",
  "/gpa-calculator/", "/gpa-calculator/index.html",
  "/loan-affordability-calculator/", "/loan-affordability-calculator/index.html",
  "/fuel-cost-calculator/", "/fuel-cost-calculator/index.html",
  "/age-in-days-calculator/", "/age-in-days-calculator/index.html",
  "/data-size-converter/", "/data-size-converter/index.html",
  "/temperature-converter/", "/temperature-converter/index.html",
  "/speed-converter/", "/speed-converter/index.html",
  "/volume-converter/", "/volume-converter/index.html",
  "/length-converter/", "/length-converter/index.html",
  "/weight-converter/", "/weight-converter/index.html",
  "/calculators/", "/calculators/index.html", "/calculators.js",
  "/image-converters/", "/image-compression/", "/image-resizing/", "/image-editing/",
  "/unit-converters/", "/data-converters/", "/text-utilities/", "/time-converters/",
  "/how-it-works/", "/about/", "/privacy/", "/terms/", "/contact/", "/404.html"
];

const APP_CODE_PATTERN = /\.(?:html?|mjs|js|json|css)$/i;

function cacheKeyFor(request) {
  const url = new URL(request.url);
  return new Request(url.origin + url.pathname, { method: "GET" });
}

async function saveResponse(cacheKey, response) {
  if (!response.ok || response.type !== "basic") return;
  const cache = await caches.open(CACHE_NAME);
  await cache.put(cacheKey, response.clone());
}

async function networkFirst(request, cacheKey) {
  try {
    const response = await fetch(new Request(request, { cache: "no-store" }));
    await saveResponse(cacheKey, response);
    return response;
  } catch {
    const cached = await caches.match(cacheKey);
    if (cached) return cached;
    if (request.mode === "navigate") {
      const offlinePage = await caches.match("/404.html");
      if (offlinePage) return offlinePage;
    }
    return Response.error();
  }
}

async function cacheFirst(request, cacheKey) {
  const cached = await caches.match(cacheKey);
  if (cached) return cached;
  try {
    const response = await fetch(request);
    await saveResponse(cacheKey, response);
    return response;
  } catch {
    return Response.error();
  }
}

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(key => key.startsWith("zeroupload-shell-") && key !== CACHE_NAME)
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  const cacheKey = cacheKeyFor(request);
  const networkFirstRequest = request.mode === "navigate" ||
    APP_CODE_PATTERN.test(url.pathname) || url.pathname.endsWith("/");

  event.respondWith(
    networkFirstRequest
      ? networkFirst(request, cacheKey)
      : cacheFirst(request, cacheKey)
  );
});
