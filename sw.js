/* English B2 trainer — Service Worker (офлайн-режим).
 * Стратегии:
 *  - навигация (index.html): network-first, без сети — кэшированный index.html;
 *  - статика приложения (свои файлы в области scope): stale-while-revalidate;
 *  - supabase-js с CDN (версия закреплена): cache-first, файл неизменяем;
 *  - *.supabase.co (Auth, REST): не кэшируется никогда, идёт только в сеть.
 * При любом изменении файлов приложения увеличь VERSION.
 */
const VERSION = "2026.12.21-2";
const CACHE = "english-b2-" + VERSION;
const BASE = new URL("./", self.location.href).href;
const INDEX_URL = new URL("index.html", BASE).href;
const SUPABASE_CDN = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.1/dist/umd/supabase.js";

const SHELL = [
  "index.html",
  "manifest.json",
  "styles.css",
  "icons/icon.svg",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "course-content.js",
  "srs-engine.js",
  "supabase-config.js",
  "supabase-store.js",
  "practice-content.js",
  "practice-engine.js",
  "daily-training.js",
  "diagnostic.js",
  "slang-content.js",
  "ai-adapter.js",
  "library-content.js",
  "library-engine.js",
  "material-generator.js",
  "reading-listening-content.js",
  "labs-content.js",
  "labs-engine.js",
  "sync-stage1.js",
  "self-test.js"
];

function offlineResponse() {
  return new Response("Офлайн: ресурс недоступен", {
    status: 503,
    headers: { "Content-Type": "text/plain; charset=utf-8" }
  });
}

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all([...SHELL, SUPABASE_CDN].map(async path => {
      const url = new URL(path, BASE).href;
      try {
        const response = await fetch(url, { cache: "reload" });
        if (response.ok) await cache.put(url, response);
      } catch (error) {
        // Отсутствующий файл не должен ломать установку: он просто не попадёт в кэш.
      }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith("english-b2-") && key !== CACHE).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request);
    if (response.ok) cache.put(INDEX_URL, response.clone());
    return response;
  } catch (error) {
    return (await cache.match(INDEX_URL, { ignoreSearch: true })) || offlineResponse();
  }
}

async function staleWhileRevalidate(event, request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request);
  const network = fetch(request)
    .then(response => {
      if (response.ok) cache.put(request, response.clone());
      return response;
    })
    .catch(() => null);
  if (cached) {
    event.waitUntil(network);
    return cached;
  }
  return (await network) || offlineResponse();
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;
  try {
    const response = await fetch(request);
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch (error) {
    return offlineResponse();
  }
}

self.addEventListener("fetch", event => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Данные и аутентификация Supabase всегда идут в сеть и никогда не кэшируются.
  if (url.hostname.endsWith(".supabase.co")) return;

  if (url.href.startsWith(BASE)) {
    if (request.mode === "navigate") {
      event.respondWith(networkFirst(request));
    } else {
      event.respondWith(staleWhileRevalidate(event, request));
    }
    return;
  }

  if (url.href === SUPABASE_CDN) {
    event.respondWith(cacheFirst(request));
  }
});

self.addEventListener("message", event => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
});