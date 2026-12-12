/* sw.js — Tủ Sách Offline Service Worker (Network-First an toàn, không cắt CSS khi chưa có cache) */
"use strict";

// Không cần tăng số này mỗi lần sửa file nữa: app luôn hỏi máy chủ bản mới nhất trước (no-cache).
// Chỉ tăng khi THÊM / XOÁ / ĐỔI TÊN file (và nhớ sửa danh sách PRECACHE_URLS bên dưới).
const CACHE_VER = "tusach-shell-v205";
const FONT_CACHE = "tusach-fonts-v1";
const PRECACHE_URLS = [
  "./",
  "./index.html",
  "./css/01-giao-dien-chung.css",
  "./css/02-hieu-ung-ke-sach-meo.css",
  "./css/03-chinh-sua-them.css",
  "./css/04-phong-cach-dap-noi.css",
  "./css/05-phong-cach-manga.css",
  "./css/06-phong-cach-kinh-lom.css",
  "./css/07-phong-cach-star-wars.css",
  "./css/08-phong-cach-harry-potter.css",
  "./css/09-phong-cach-trung-dia.css",
  "./css/10-phong-cach-chiikawa.css",
  "./js/01-du-lieu.js",
  "./js/02-am-thanh.js",
  "./js/03-giao-dien-chung.js",
  "./js/04-phong-cach-star-wars.js",
  "./js/05-phong-cach-trung-dia.js",
  "./js/06-phong-cach-harry-potter.js",
  "./js/07-phong-cach-chiikawa.js",
  "./js/08-tu-sach-danh-sach.js",
  "./js/09-tu-sach-tap-va-anh.js",
  "./js/10-tu-kinh-3d.js",
  "./js/11-tab-qua.js",
  "./js/12-nhap-tu-ai.js",
  "./js/13-san-keo-chi-tieu.js",
  "./js/14-cai-dat-sao-luu.js",
  "./js/15-meo-nori.js",
  "./js/16-meo-gac-ket-tho-san.js",
  "./js/17-ky-niem-lat-bia.js",
  "./js/18-cloud-khoi-dong.js",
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

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_VER);
      let cached = await cache.match(req);
      if (!cached) cached = await cache.match(req, { ignoreSearch: true });

      // Chỉ áp timeout ngắn khi ĐÃ có bản cache dự phòng; chưa có cache thì chờ tải xong hẳn để không bao giờ rớt CSS!
      try {
        // cache: "no-cache" = luôn hỏi máy chủ xem file có đổi không → sửa 1 file chỉ cần up đúng file đó
        const fresh = new Request(req, { cache: "no-cache" });
        const res = cached ? await fetchWithTimeoutSW(fresh, isNav ? 3500 : 4000) : await fetch(fresh);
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
