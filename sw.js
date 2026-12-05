/* sw.js — Tủ Sách Offline Service Worker (Network-First, tự cập nhật khi có mạng) */
"use strict";

const CACHE_VER = "tusach-shell-v68";
const FONT_CACHE = "tusach-fonts-v1";
const PRECACHE_URLS = [
  "./",
  "./index.html",
  "./styles.css?v=68",
  "./themes.css?v=68",
  "./core.js?v=68",
  "./books.js?v=68",
  "./cabinet-scenes.js?v=68",
  "./merch.js?v=68",
  "./tabs-extra.js?v=68",
  "./nori.js?v=68",
  "./memories.js?v=68",
  "./cloud-app.js?v=68",
  "./manifest.json",
  "./apple-touch-icon.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_VER).then((cache) =>
      Promise.allSettled(
        PRECACHE_URLS.map((url) =>
          fetch(new Request(url, { cache: "reload" }))
            .then((res) => {
              if (res && res.ok) return cache.put(url, res);
            })
            .catch(() => {})
        )
      )
    )
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith("tusach-shell-") && k !== CACHE_VER)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

function fetchWithTimeoutSW(req, ms) {
  return new Promise((resolve, reject) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        reject(new Error("timeout"));
      }
    }, ms);
    fetch(req)
      .then((res) => {
        clearTimeout(timer);
        if (!settled) {
          settled = true;
          resolve(res);
        }
      })
      .catch((err) => {
        clearTimeout(timer);
        if (!settled) {
          settled = true;
          reject(err);
        }
      });
  });
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (!req || req.method !== "GET") return;

  const url = new URL(req.url);
  if (url.protocol !== "http:" && url.protocol !== "https:") return;

  // Bỏ qua toàn bộ API Supabase / CDN ngoài (trừ Google Fonts để giữ đẹp khi offline)
  if (url.origin !== self.location.origin) {
    if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") {
      event.respondWith(
        caches.open(FONT_CACHE).then((cache) =>
          cache.match(req).then((cached) => {
            const net = fetch(req)
              .then((res) => {
                if (res && (res.ok || res.type === "opaque")) {
                  cache.put(req, res.clone()).catch(() => {});
                }
                return res;
              })
              .catch(() => cached);
            return cached || net;
          })
        )
      );
    }
    return;
  }

  // Không cache file sw.js để trình duyệt luôn kiểm tra bản SW mới nhất
  if (url.pathname.endsWith("/sw.js") || url.pathname === "/sw.js") return;

  const isNav = req.mode === "navigate" || req.destination === "document";

  // Network-First (có mạng ăn ngay bản mới trên GitHub Pages, rớt mạng / lag > 3.5s lấy ngay từ cache!)
  event.respondWith(
    fetchWithTimeoutSW(req, isNav ? 3500 : 4000)
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_VER).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(async () => {
        const cache = await caches.open(CACHE_VER);
        let hit = await cache.match(req);
        if (hit) return hit;
        hit = await cache.match(req, { ignoreSearch: true });
        if (hit) return hit;
        if (isNav) {
          hit = (await cache.match("./index.html")) || (await cache.match("./"));
          if (hit) return hit;
        }
        return new Response("Đang ngoại tuyến — mở lại app khi có mạng lần đầu để lưu bộ nhớ đệm.", {
          status: 503,
          headers: { "Content-Type": "text/plain; charset=utf-8" },
        });
      })
  );
});
