/* sw.js — Tủ Sách Offline Service Worker (Network-First an toàn, không cắt CSS khi chưa có cache) */
"use strict";

const CACHE_VER = "tusach-shell-v146";
const FONT_CACHE = "tusach-fonts-v1";
const PRECACHE_URLS = [
  "./",
  "./index.html",
  "./styles.css?v=142",
  "./themes.css?v=146",
  "./core.js?v=142",
  "./books.js?v=142",
  "./cabinet-scenes.js?v=146",
  "./merch.js?v=146",
  "./tabs-extra.js?v=142",
  "./nori.js?v=142",
  "./memories.js?v=142",
  "./cloud-app.js?v=142",
  "./manifest.json",
  "./chiikawa-bg-light.webp?v=146",
  "./chiikawa-bg-dark.webp?v=146",
  "./chiikawa-bg-sand.webp?v=146",
  "./chiikawa-bg-ice.webp?v=146",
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

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_VER);
      let cached = await cache.match(req);
      if (!cached) cached = await cache.match(req, { ignoreSearch: true });

      // Chỉ áp timeout ngắn khi ĐÃ có bản cache dự phòng; chưa có cache thì chờ tải xong hẳn để không bao giờ rớt CSS!
      try {
        const res = cached ? await fetchWithTimeoutSW(req, isNav ? 3500 : 4000) : await fetch(req);
        if (res && res.ok) {
          cache.put(req, res.clone()).catch(() => {});
          return res;
        }
        if (cached) return cached;
        return res;
      } catch {
        if (cached) return cached;
        if (isNav) {
          const navHit = (await cache.match("./index.html")) || (await cache.match("./"));
          if (navHit) return navHit;
        }
        return new Response("Đang ngoại tuyến — mở lại app khi có mạng lần đầu để lưu bộ nhớ đệm.", {
          status: 503,
          headers: { "Content-Type": "text/plain; charset=utf-8" },
        });
      }
    })()
  );
});
