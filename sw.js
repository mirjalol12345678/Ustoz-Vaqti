"use strict";

const CACHE_NAME = "ustoz-vaqti-pwa-v2026-02-24-1";
const APP_SHELL = [
  "./",
  "./index.html",
  "./style.css",
  "./script.js",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/apple-touch-icon.png"
];
const NETWORK_FIRST_EXTENSIONS = [".html", ".js", ".css", ".webmanifest"];
const CACHE_FIRST_EXTENSIONS = [".png", ".jpg", ".jpeg", ".svg", ".webp", ".ico"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.map((key) => {
            if (key !== CACHE_NAME) {
              return caches.delete(key);
            }
            return Promise.resolve();
          })
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (!shouldHandleRequest(request)) return;

  if (isNavigationRequest(request) || hasExtension(request.url, NETWORK_FIRST_EXTENSIONS)) {
    event.respondWith(networkFirst(request));
    return;
  }

  if (hasExtension(request.url, CACHE_FIRST_EXTENSIONS)) {
    event.respondWith(cacheFirst(request));
    return;
  }

  event.respondWith(networkFirst(request));
});

function shouldHandleRequest(request) {
  if (!request || request.method !== "GET") return false;
  try {
    const url = new URL(request.url);
    return url.origin === self.location.origin;
  } catch (error) {
    return false;
  }
}

function isNavigationRequest(request) {
  return request && request.mode === "navigate";
}

function hasExtension(urlString, extensions) {
  try {
    const pathname = new URL(urlString).pathname || "";
    return extensions.some((ext) => pathname.endsWith(ext));
  } catch (error) {
    return false;
  }
}

async function networkFirst(request) {
  try {
    const response = await fetch(request);
    cacheResponse(request, response);
    return response;
  } catch (error) {
    const cached = await caches.match(request);
    if (cached) return cached;
    if (isNavigationRequest(request)) {
      const appShell = await caches.match("./index.html");
      if (appShell) return appShell;
    }
    throw error;
  }
}

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  cacheResponse(request, response);
  return response;
}

function cacheResponse(request, response) {
  if (!response || response.status !== 200 || response.type === "opaque") return;
  const cloned = response.clone();
  caches
    .open(CACHE_NAME)
    .then((cache) => cache.put(request, cloned))
    .catch(() => {});
}
