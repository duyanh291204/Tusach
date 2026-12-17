/* sw.js — Tủ Sách Offline Service Worker (Network-First an toàn, không cắt CSS khi chưa có cache) */
"use strict";

// Không cần tăng số này mỗi lần sửa file nữa: app luôn hỏi máy chủ bản mới nhất trước (no-cache).
// Chỉ tăng khi THÊM / XOÁ / ĐỔI TÊN file (và nhớ sửa danh sách PRECACHE_URLS bên dưới).
const CACHE_VER = "tusach-shell-v207";
const FONT_CACHE = "tusach-fonts-v1";
const PRECACHE_URLS = [
  "./",
  "./index.html",
  "./01-giao-dien-chung.css",
  "./02-hieu-ung-ke-sach-meo.css",
  "./03-chinh-sua-them.css",
  "./04-phong-cach-dap-noi.css",
  "./05-phong-cach-manga.css",
  "./06-phong-cach-kinh-lom.css",
  "./07-phong-cach-star-wars.css",
  "./08-phong-cach-harry-potter.css",
  "./09-phong-cach-trung-dia.css",
  "./10-phong-cach-chiikawa.css",
  "./01-du-lieu.js",
  "./02-am-thanh.js",
  "./03-giao-dien-chung.js",
  "./04-phong-cach-star-wars.js",
  "./05-phong-cach-trung-dia.js",
  "./06-phong-cach-harry-potter.js",
  "./07-phong-cach-chiikawa.js",
  "./08-tu-sach-danh-sach.js",
  "./09-tu-sach-tap-va-anh.js",
  "./10-tu-kinh-3d.js",
  "./11-tab-qua.js",
  "./12-nhap-tu-ai.js",
  "./13-san-keo-chi-tieu.js",
  "./14-cai-dat-sao-luu.js",
  "./15-meo-nori.js",
  "./16-meo-gac-ket-tho-san.js",
  "./17-ky-niem-lat-bia.js",
  "./18-cloud-khoi-dong.js",
  "./manifest.json",
  "./apple-touch-icon.png",
  "./icon-512.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_VER)
      .then((cache) =>
        Promise.allSettled(
          PRECACHE_URLS.map((url) =>
            fetch(new Request(url, { cache: "reload" }))
              .then((res) => {
                if (res && res.status === 200) return cache.put(url, res);
              })
              .catch(() => {})
          )
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter(
              (k) =>
                (k.startsWith("tusach-shell-") && k !== CACHE_VER) ||
                (k.startsWith("tusach-fonts-") && k !== FONT_CACHE)
            )
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

function fetchWithTimeoutSW(req, ms) {
  const ctrl = typeof AbortController === "function" ? new AbortController() : null;
  return new Promise((resolve, reject) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        if (ctrl) {
          try { ctrl.abort(); } catch {}
        }
        reject(new Error("timeout"));
      }
    }, ms);
    fetch(req, ctrl ? { signal: ctrl.signal } : undefined)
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
                if (res && (res.status === 200 || res.type === "opaque")) {
                  cache.put(req, res.clone()).catch(() => {});
                }
                return res;
              })
              .catch(() => cached || new Response("", { status: 504 }));
            if (cached) {
              event.waitUntil(net);
              return cached;
            }
            return net;
          })
        )
      );
    }
    return;
  }

  // Không cache file sw.js để trình duyệt luôn kiểm tra bản SW mới nhất
  if (url.pathname.endsWith("/sw.js")) return;

  // Bỏ qua Range requests (VD: Safari tải nhạc nền .mp3 theo từng đoạn -> status 206 không cache.put được)
  if (req.headers.has("range")) return;

  const isNav = req.mode === "navigate" || req.destination === "document";

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_VER);
      const cacheKey = isNav ? new Request(url.origin + url.pathname) : req;
      let cached = await cache.match(cacheKey);
      if (!cached) cached = await cache.match(req, { ignoreSearch: true });

      // Chỉ áp timeout ngắn khi ĐÃ có bản cache dự phòng; chưa có cache thì chờ tải xong hẳn để không bao giờ rớt CSS!
      try {
        // Tạo Request mới từ req.url (tránh lỗi mode: "navigate" / redirect: "manual" trên Safari)
        const fresh = new Request(req.url, { cache: "no-cache", credentials: "same-origin" });
        const rawRes = cached ? await fetchWithTimeoutSW(fresh, isNav ? 3500 : 4000) : await fetch(fresh);
        if (rawRes && rawRes.status === 200) {
          // Bỏ cờ redirected khi trả về cho navigate request để tránh lỗi SW redirect mode trên trình duyệt
          const res =
            isNav && rawRes.redirected
              ? new Response(rawRes.body, {
                  status: rawRes.status,
                  statusText: rawRes.statusText,
                  headers: rawRes.headers,
                })
              : rawRes;
          cache.put(cacheKey, res.clone()).catch(() => {});
          return res;
        }
        if (cached) return cached;
        return rawRes;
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
