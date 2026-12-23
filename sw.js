/* English B2 trainer — Service Worker (офлайн-режим).
 * Стратегии:
 *  - index.html и статика: cache-first из кэша своей версии;
 *  - supabase-js с CDN (версия закреплена): cache-first, файл неизменяем;
 *  - *.supabase.co (Auth, REST): не кэшируется никогда, идёт только в сеть.
 * При любом изменении файлов приложения увеличь VERSION.
 */
const VERSION = "2026.12.23-7";
const CACHE = "english-b2-" + VERSION;
const BASE = new URL("./", self.location.href).href;
const INDEX_URL = new URL("index.html", BASE).href;
const SUPABASE_CDN = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.1/dist/umd/supabase.js";

const SHELL = [
  "index.html",
  "manifest.json",
  "styles.css",
  "lang.js",
  "profile.js",
  "sr-content.js",
  "nav.js",
  "social.js",
  "onboarding.js",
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

// Только иконки и manifest могут отсутствовать. Сбой кода отменяет установку, старая версия остаётся.
const OPTIONAL = /^(manifest\.json|icons\/)/;

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all([...SHELL, SUPABASE_CDN].map(async path => {
      const url = new URL(path, BASE).href;
      try {
        const response = await fetch(url, { cache: "reload" });
        if (!response.ok) throw new Error(path + ": HTTP " + response.status);
        await cache.put(url, response);
      } catch (error) {
        if (!OPTIONAL.test(path)) throw error;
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

// Вся оболочка берётся из кэша одной версии, поэтому HTML и JS не расходятся.
async function cacheFirst(request, key = request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(key);
  if (cached) return cached;
  try {
    return await fetch(request);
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
    event.respondWith(request.mode === "navigate" ? cacheFirst(request, INDEX_URL) : cacheFirst(request));
    return;
  }

  if (url.href === SUPABASE_CDN) {
    event.respondWith(cacheFirst(request));
  }
});

self.addEventListener("message", event => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
});