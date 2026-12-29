/* =====================================================================
   FILE: app-data.js
   NỘI DUNG: Lưu dữ liệu IndexedDB, kho ảnh, NXB/NPH/Danh mục, Hoàn tác & Toast
   ===================================================================== */
"use strict";

/* ===== storage.js ===== */

const CK_PRESETS = [0, 5, 10, 15, 20, 25, 30];
const STORAGE_KEY = "tusach_app_v2";
const IDB_MIGRATED_FLAG = "tusach_idb_migrated_v1";
const TEXT_SHADOW_KEY = "tusach_text_shadow_v1";
const DEFAULT_STATE = {
  theme: "light",
  uiSurface: "classic", // "classic" | "glass" | "emboss" | "manga" | "scifi" | "wizard" | "lotr" | "chiikawa"
  uiSurfaceExplicit: false,
  fxLevel: "rich", // "rich" | "minimal"
  catEnabled: true,
  catNoSleep: false,
  catSoundEnabled: true,
  catCoat: "blue", // "blue" | "yellow" | "gray" | "white" | "black"
  soundEnabled: true,
  audioTheme: "auto", // "auto" hoặc 1 trong 8 surface
  masterVolume: 1.0,
  sfxVolume: 1.0,
  catVolume: 1.0,
  ambientMode: "off", // "off" | "custom" | "rain" | "fireplace" | "forest" | "cosmos" | "cafe" | "library" | "magic"
  ambientVolume: 0.55,
  customAudioName: "",
  customAudioUrl: "",
  hapticsEnabled: true,
  exLibrisOwner: "",
  bookView: "grid",
  shelfShowTitleOnCover: true,
  merchView: "list", // "list" | "gallery"
  cabinetAutoOrbit: false,
  cabinetLightMode: "auto", // "auto" | "warm" | "cool" | "rainbow"
  cabinetStatusFilter: "all", // "all" | "owned" | "hunting"
  newsView: "list", // "list" | "grid" | "board"
  volView: "cards", // "cards" | "compact"
  spendingExcludeLegacy: false,
  budgetLimit: 1000000,
  cloudUrl: "",
  cloudAnonKey: "",
  cloudLastSyncAt: "",
  cloudSyncedFingerprint: "",
  lastBackupAt: "",
  lastBackupTs: 0,
  lastEntry: {
    publisher: "Kim Đồng",
    category: "Truyện",
    sectionName: "Bản thường",
    coverPrice: 35000,
    discount: 15,
  },
  bookCategories: ["Truyện", "Văn học", "Kiến thức"], // Ngăn kệ / Danh mục tự đặt tên bởi người dùng
  customPublishers: [], // NXB tự viết thêm bởi người dùng
  hiddenDefaultPublishers: [], // NXB mặc định đã bị người dùng ẩn/xoá
  customDistributors: [], // Nhà phát hành tự viết thêm bởi người dùng
  series: [],     // { id, title, publisher, distributor, category, status, aliases, note, cover, createdAt, sections: [{ id, name, note, volumes: [...] }] }
  giftGroups: [], // { id, title, publisher, cover, note, createdAt, gifts: [{ id, name, quantity, price, source, status, date, image, note }] }
  pinned: [],     // { id, title, publisher, type, channel, releaseDate, estPrice, gift, url, manual }
  images: {},     // Kho ảnh chống trùng lặp: { hashId: "data:image/jpeg;base64,..." }
};
// ============================
// BỘ LƯU TRỮ INDEXEDDB CHỐNG MẤT DỮ LIỆU CHO IPHONE
// - Chống ghi đè khi app đang load (appReady lock)
// - Tự nối lại khi iOS ngắt kết nối IDB nền (auto-retry)
// - Không bao giờ tự đọc lại localStorage cũ ghi đè IDB
// - Lưu kèm 1 bản text-only (<100KB) dự phòng khẩn cấp
// ============================
const IDB_NAME = "tusach_db_v1";
const IDB_STORE = "kv";
let idbInstance = null;
let storageEngine = "IndexedDB";
let appReady = false;
let pendingSaves = 0;
let saveChain = Promise.resolve();
let lastSaveErrorShown = 0;
function showSafeAlert(msg, title = "Cảnh báo", danger = true) {
  if (typeof appAlert === "function" && document.getElementById("appDialogBackdrop")) {
    return appAlert(msg, { title, danger });
  }
  try { window.alert(msg); } catch {}
  return Promise.resolve(true);
}
function resetIDBHandle() {
  if (idbInstance) {
    try { idbInstance.close(); } catch {}
  }
  idbInstance = null;
}
function openIDB() {
  if (idbInstance) return Promise.resolve(idbInstance);
  return new Promise((resolve, reject) => {
    if (!("indexedDB" in window)) {
      reject(new Error("Trình duyệt không hỗ trợ IndexedDB"));
      return;
    }
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => {
      idbInstance = req.result;
      idbInstance.onclose = () => { idbInstance = null; };
      idbInstance.onversionchange = () => { resetIDBHandle(); };
      resolve(idbInstance);
    };
    req.onerror = () => reject(req.error || new Error("Lỗi mở IndexedDB"));
    req.onblocked = () => reject(new Error("IndexedDB đang bị tab khác khoá"));
  });
}
async function idbGet(key) {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const db = await openIDB();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, "readonly");
        const req = tx.objectStore(IDB_STORE).get(key);
        req.onsuccess = () => resolve(req.result ?? null);
        req.onerror = () => reject(req.error);
        tx.onabort = () => reject(tx.error || new Error("IDB read abort"));
      });
    } catch (err) {
      resetIDBHandle();
      if (attempt === 1) throw err;
    }
  }
  return null;
}
async function idbSet(key, val) {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const db = await openIDB();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, "readwrite");
        tx.objectStore(IDB_STORE).put(val, key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => reject(tx.error || new Error("Lỗi ghi IndexedDB"));
        tx.onabort = () => reject(tx.error || new Error("Giao dịch IndexedDB bị huỷ"));
      });
    } catch (err) {
      resetIDBHandle();
      if (attempt === 1) throw err;
    }
  }
  return false;
}
async function idbDel(key) {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const db = await openIDB();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, "readwrite");
        tx.objectStore(IDB_STORE).delete(key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => reject(tx.error || new Error("Lỗi xoá IndexedDB"));
        tx.onabort = () => reject(tx.error || new Error("Giao dịch IndexedDB bị huỷ"));
      });
    } catch (err) {
      resetIDBHandle();
      if (attempt === 1) return false;
    }
  }
  return false;
}
function hashStringFast(str) {
  let h1 = 0xdeadbeef ^ str.length;
  let h2 = 0x41c6ce57 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(36) + (h1 >>> 0).toString(36) + "_" + str.length.toString(36);
}
const imgBlobUrlCache = new Map();
const blobUrlToImgRef = new Map();
const imgByteSizeMap = new Map();
const IS_IOS_SAFARI_ENV =
  typeof navigator !== "undefined" &&
  (/iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && (navigator.maxTouchPoints || 0) > 1));
// Độ phân giải siêu nét thích ứng thiết bị: PC/Desktop khoẻ -> supersampling 2.5x–3x để nét mảnh & ảnh không bao giờ mờ!
function getAppRenderDpr(maxCap = 3) {
  const raw = typeof window !== "undefined" ? (window.devicePixelRatio || 1) : 1;
  const isDesktopLike = !IS_IOS_SAFARI_ENV && (typeof window === "undefined" || window.innerWidth >= 680 || raw < 2);
  if (isDesktopLike) {
    return Math.min(Math.max(raw, 2.5), maxCap);
  }
  return Math.min(raw, 2);
}
const MAX_IMG_BLOB_CACHE = IS_IOS_SAFARI_ENV ? 260 : 900;
const imgThumbBlobUrlCache = new Map();
const MAX_THUMB_BLOB_CACHE = IS_IOS_SAFARI_ENV ? 180 : 360;
const _thumbPendingSet = new Set();
function trimNonTopLevelBlobCache(maxKeep = IS_IOS_SAFARI_ENV ? 160 : 400) {
  if (imgBlobUrlCache.size <= maxKeep) return 0;
  const protectedKeys = collectTopLevelImgKeys(state);
  let freed = 0;
  for (const oldKey of [...imgBlobUrlCache.keys()]) {
    if (imgBlobUrlCache.size <= maxKeep) break;
    if (protectedKeys.has(oldKey)) continue;
    invalidateImgBlobCache(oldKey);
    freed++;
  }
  return freed;
}
function setImgThumbBlobCache(key, burl) {
  if (!key || !burl) return;
  if (imgThumbBlobUrlCache.has(key)) {
    const prev = imgThumbBlobUrlCache.get(key);
    if (prev && prev !== burl && prev.startsWith("blob:")) {
      try { URL.revokeObjectURL(prev); } catch {}
    }
    imgThumbBlobUrlCache.delete(key);
  }
  while (imgThumbBlobUrlCache.size >= MAX_THUMB_BLOB_CACHE) {
    const oldest = imgThumbBlobUrlCache.keys().next().value;
    if (oldest === undefined) break;
    const oldUrl = imgThumbBlobUrlCache.get(oldest);
    if (oldUrl && oldUrl.startsWith("blob:")) {
      try { URL.revokeObjectURL(oldUrl); } catch {}
    }
    imgThumbBlobUrlCache.delete(oldest);
  }
  imgThumbBlobUrlCache.set(key, burl);
}
function clearImgThumbBlobCache(key = null) {
  if (key !== null) {
    const u = imgThumbBlobUrlCache.get(key);
    if (u && u.startsWith("blob:")) {
      try { URL.revokeObjectURL(u); } catch {}
    }
    imgThumbBlobUrlCache.delete(key);
    return;
  }
  imgThumbBlobUrlCache.forEach((u) => {
    if (u && u.startsWith("blob:")) {
      try { URL.revokeObjectURL(u); } catch {}
    }
  });
  imgThumbBlobUrlCache.clear();
}
function generateThumbDataUrl(dataUrl, maxSide = 480, quality = 0.88) {
  return new Promise((resolve) => {
    if (!dataUrl || typeof dataUrl !== "string" || !dataUrl.startsWith("data:image/")) return resolve("");
    const img = new Image();
    img.onerror = () => resolve("");
    img.onload = () => {
      let c = null;
      try {
        const nw = img.naturalWidth || img.width || 1;
        const nh = img.naturalHeight || img.height || 1;
        const ratio = Math.min(maxSide / Math.max(nw, nh), 1);
        const w = Math.max(1, Math.round(nw * ratio));
        const h = Math.max(1, Math.round(nh * ratio));
        c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        const ctx = c.getContext("2d");
        if (!ctx) { releaseCanvas(c); return resolve(""); }
        const keepAlpha = typeof dataUrl === "string" && /^data:image\/(?:png|webp)/i.test(dataUrl);
        if (!keepAlpha) {
          ctx.fillStyle = "#FFFFFF";
          ctx.fillRect(0, 0, w, h);
        }
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, 0, 0, w, h);
        const out = encodeCanvasOptimal(c, quality);
        releaseCanvas(c);
        resolve(out && out.length < dataUrl.length ? out : dataUrl);
      } catch {
        releaseCanvas(c);
        resolve("");
      }
    };
    img.src = dataUrl;
  });
}
function resolveImgThumb(ref) {
  if (!ref) return "";
  if (typeof ref === "string" && ref.startsWith("img:")) {
    const key = ref.slice(4);
    if (imgBlobUrlCache.has(key) || !IS_IOS_SAFARI_ENV) {
      return resolveImg(ref);
    }
    const th = imgThumbBlobUrlCache.get(key);
    if (th) {
      imgThumbBlobUrlCache.delete(key);
      imgThumbBlobUrlCache.set(key, th);
      return th;
    }
    return resolveImg(ref);
  }
  return ref;
}
async function ensureThumbForKeyAsync(key) {
  if (!key) return "";
  const cleanKey = key.startsWith("img:") ? key.slice(4) : key;
  if (imgBlobUrlCache.has(cleanKey)) return imgBlobUrlCache.get(cleanKey);
  const hit = imgThumbBlobUrlCache.get(cleanKey);
  if (hit) return hit;
  if (_thumbPendingSet.has(cleanKey)) return "";
  _thumbPendingSet.add(cleanKey);
  try {
    let rawTh = await idbGet("th2:" + cleanKey).catch(() => "");
    if (!rawTh || typeof rawTh !== "string" || !rawTh.startsWith("data:image/")) {
      const fullRaw = await getImageDataUrlAsync(cleanKey);
      if (!fullRaw) return "";
      rawTh = await generateThumbDataUrl(fullRaw, 480, 0.88);
      if (rawTh) {
        try { await idbSet("th2:" + cleanKey, rawTh); } catch {}
      }
    }
    if (rawTh) {
      const burl = dataUrlToBlobUrl(rawTh);
      setImgThumbBlobCache(cleanKey, burl);
      return burl;
    }
    return "";
  } finally {
    _thumbPendingSet.delete(cleanKey);
  }
}
function collectTopLevelImgKeys(obj) {
  const keys = new Set();
  const add = (ref) => {
    if (typeof ref === "string" && ref.startsWith("img:")) keys.add(ref.slice(4));
  };
  (obj?.series || []).forEach((s) => add(s.cover));
  (obj?.giftGroups || []).forEach((g) => {
    add(g.cover);
    if (!g.cover) {
      const firstG = (g.gifts || []).find((x) => typeof x?.image === "string" && x.image.startsWith("img:"));
      if (firstG) add(firstG.image);
    }
  });
  (obj?.pinned || []).forEach((p) => {
    add(p.image);
    if (p.volImages && typeof p.volImages === "object") {
      Object.values(p.volImages).forEach(add);
    }
  });
  return keys;
}
function cacheBlobUrlForKey(key, rawDataUrl) {
  if (!key || !rawDataUrl) return "";
  const existing = imgBlobUrlCache.get(key);
  if (existing) {
    imgBlobUrlCache.delete(key);
    imgBlobUrlCache.set(key, existing);
    return existing;
  }
  if (typeof rawDataUrl === "string") imgByteSizeMap.set(key, rawDataUrl.length);
  const burl = dataUrlToBlobUrl(rawDataUrl);
  if (imgBlobUrlCache.size >= MAX_IMG_BLOB_CACHE) {
    const protectedKeys = collectTopLevelImgKeys(state);
    for (const oldKey of imgBlobUrlCache.keys()) {
      if (imgBlobUrlCache.size < MAX_IMG_BLOB_CACHE) break;
      if (protectedKeys.has(oldKey)) continue;
      invalidateImgBlobCache(oldKey);
    }
  }
  imgBlobUrlCache.set(key, burl);
  if (burl.startsWith("blob:")) blobUrlToImgRef.set(burl, "img:" + key);
  return burl;
}
async function ensureImgKeysLoaded(rawRefsOrKeys) {
  const missing = [];
  const seen = new Set();
  for (const item of rawRefsOrKeys || []) {
    if (!item || typeof item !== "string") continue;
    const key = item.startsWith("img:") ? item.slice(4) : item;
    if (!key || seen.has(key)) continue;
    seen.add(key);
    if (imgBlobUrlCache.has(key)) {
      const hit = imgBlobUrlCache.get(key);
      imgBlobUrlCache.delete(key);
      imgBlobUrlCache.set(key, hit);
      continue;
    }
    const memRaw = (state.images && state.images[key]) || (typeof undoImageBank !== "undefined" && undoImageBank[key]) || "";
    if (memRaw) {
      cacheBlobUrlForKey(key, memRaw);
      continue;
    }
    missing.push(key);
  }
  if (!missing.length) return 0;
  try {
    const fetched = await idbGetImagesBatch(missing);
    let loaded = 0;
    for (const k in fetched) {
      if (fetched[k]) {
        savedIdbImgKeys.add(k);
        cacheBlobUrlForKey(k, fetched[k]);
        loaded++;
      }
    }
    return loaded;
  } catch {
    return 0;
  }
}
async function getImageDataUrlAsync(key) {
  if (!key) return "";
  const cleanKey = key.startsWith("img:") ? key.slice(4) : key;
  if (state.images && state.images[cleanKey]) return state.images[cleanKey];
  if (typeof undoImageBank !== "undefined" && undoImageBank[cleanKey]) return undoImageBank[cleanKey];
  try {
    const raw = await idbGet("img:" + cleanKey);
    if (typeof raw === "string" && raw) {
      savedIdbImgKeys.add(cleanKey);
      imgByteSizeMap.set(cleanKey, raw.length);
      return raw;
    }
  } catch {}
  return "";
}
function releaseCanvas(c) {
  if (!c) return;
  try {
    c.width = 0;
    c.height = 0;
  } catch {}
}
const MAX_SHELF_THUMB_CACHE = 160;
function setShelfThumbCache(origSrc, burl) {
  if (!(window._shelfThumbCache instanceof Map)) window._shelfThumbCache = new Map();
  const cache = window._shelfThumbCache;
  if (cache.has(origSrc)) {
    const prev = cache.get(origSrc);
    if (prev && prev !== burl && prev.startsWith("blob:")) {
      try { URL.revokeObjectURL(prev); } catch {}
    }
    cache.delete(origSrc);
  }
  while (cache.size >= MAX_SHELF_THUMB_CACHE) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey === undefined) break;
    const oldUrl = cache.get(oldestKey);
    if (oldUrl && typeof oldUrl === "string" && oldUrl.startsWith("blob:")) {
      try { URL.revokeObjectURL(oldUrl); } catch {}
    }
    cache.delete(oldestKey);
  }
  cache.set(origSrc, burl);
}
function clearShelfThumbCache(origSrc = null) {
  const cache = window._shelfThumbCache;
  if (!(cache instanceof Map)) return;
  if (origSrc !== null) {
    const u = cache.get(origSrc);
    if (u && typeof u === "string" && u.startsWith("blob:")) {
      try { URL.revokeObjectURL(u); } catch {}
    }
    cache.delete(origSrc);
    return;
  }
  cache.forEach((u) => {
    if (u && typeof u === "string" && u.startsWith("blob:")) {
      try { URL.revokeObjectURL(u); } catch {}
    }
  });
  cache.clear();
}
function invalidateImgBlobCache(key = null) {
  if (key !== null) {
    clearImgThumbBlobCache(key);
    const oldUrl = imgBlobUrlCache.get(key);
    if (oldUrl) {
      clearShelfThumbCache(oldUrl);
      if (blobUrlToImgRef.size > 2000) {
        const firstBlob = blobUrlToImgRef.keys().next().value;
        if (firstBlob !== undefined) blobUrlToImgRef.delete(firstBlob);
      }
      if (oldUrl.startsWith("blob:")) {
        try { URL.revokeObjectURL(oldUrl); } catch {}
      }
      imgBlobUrlCache.delete(key);
    }
    return;
  }
  clearShelfThumbCache();
  clearImgThumbBlobCache();
  imgBlobUrlCache.forEach((url) => {
    if (url && url.startsWith("blob:")) {
      try { URL.revokeObjectURL(url); } catch {}
    }
  });
  imgBlobUrlCache.clear();
  blobUrlToImgRef.clear();
}
function dataUrlToBlobUrl(dataUrl) {
  if (!dataUrl || typeof dataUrl !== "string" || !dataUrl.startsWith("data:")) return dataUrl;
  try {
    const comma = dataUrl.indexOf(",");
    if (comma === -1) return dataUrl;
    const header = dataUrl.slice(5, comma);
    const mime = header.split(";")[0] || "image/jpeg";
    const bin = atob(dataUrl.slice(comma + 1));
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return URL.createObjectURL(new Blob([arr], { type: mime }));
  } catch {
    return dataUrl;
  }
}
function resolveImg(ref) {
  if (!ref) return "";
  if (typeof ref === "string" && ref.startsWith("img:")) {
    const key = ref.slice(4);
    const cached = imgBlobUrlCache.get(key);
    if (cached) return cached;
    const raw = (state.images && state.images[key]) || (typeof undoImageBank !== "undefined" && undoImageBank[key]) || "";
    if (!raw) return "";
    return cacheBlobUrlForKey(key, raw);
  }
  return ref;
}
function compactImagesInState(obj) {
  if (!obj || typeof obj !== "object") return;
  const oldPool = obj.images && typeof obj.images === "object" ? obj.images : {};
  const nextPool = {};
  const referencedKeys = new Set();

  const packRef = (val) => {
    if (!val || typeof val !== "string") return "";
    if (blobUrlToImgRef.has(val)) val = blobUrlToImgRef.get(val);
    if (val.startsWith("blob:")) return "";
    if (val.startsWith("img:")) {
      const key = val.slice(4);
      referencedKeys.add(key);
      if (oldPool[key]) {
        nextPool[key] = oldPool[key];
      }
      return val;
    }
    if (val.startsWith("data:image/")) {
      const key = hashStringFast(val);
      referencedKeys.add(key);
      nextPool[key] = val;
      if (obj === state) imgByteSizeMap.set(key, val.length);
      return "img:" + key;
    }
    return val;
  };

  (obj.series || []).forEach((s) => {
    s.cover = packRef(s.cover);
    (s.sections || []).forEach((sec) => {
      sec.image = packRef(sec.image);
      (sec.volumes || []).forEach((v) => {
        v.image = packRef(v.image);
      });
    });
  });

  (obj.giftGroups || []).forEach((g) => {
    g.cover = packRef(g.cover);
    (g.gifts || []).forEach((it) => {
      it.image = packRef(it.image);
    });
  });

  (obj.pinned || []).forEach((p) => {
    p.image = packRef(p.image);
    if (p.volImages && typeof p.volImages === "object") {
      const nextVi = {};
      for (const k of Object.keys(p.volImages)) {
        const packed = packRef(p.volImages[k]);
        if (packed) nextVi[k] = packed;
      }
      p.volImages = nextVi;
    }
  });

  obj.images = nextPool;
  if (obj === state) {
    for (const key of imgBlobUrlCache.keys()) {
      if (!referencedKeys.has(key)) invalidateImgBlobCache(key);
    }
  }
}
let _shadowWriteFailed = false;
// Tạo bản sao chỉ gồm chữ & số (bỏ ảnh & khoá bí mật) siêu nhẹ để cất dự phòng khẩn cấp vào localStorage
function writeTextOnlyShadow(snapshot) {
  try {
    if (!(snapshot.series || []).length) {
      const old = readTextOnlyShadow();
      if (old && Array.isArray(old.series) && old.series.length) return;
    }
    const shadow = {
      ...snapshot,
      cloudUrl: "",
      cloudAnonKey: "",
      images: {},
      series: (snapshot.series || []).map((s) => ({
        ...s,
        cover: "",
        sections: (s.sections || []).map((sec) => ({
          ...sec,
          image: "",
          volumes: (sec.volumes || []).map((v) => ({ ...v, image: "" })),
        })),
      })),
      giftGroups: (snapshot.giftGroups || []).map((g) => ({
        ...g,
        cover: "",
        gifts: (g.gifts || []).map((it) => ({ ...it, image: "" })),
      })),
      pinned: (snapshot.pinned || []).map((p) => ({ ...p, image: "", volImages: {} })),
      shadowSavedAt: new Date().toISOString(),
    };
    let serialized = JSON.stringify(shadow);
    if (serialized.length > 2_500_000) {
      // Nếu thư viện quá lớn gần chạm ngưỡng localStorage (~5MB), rút gọn note để giữ trọn danh mục sách/tập
      shadow.series.forEach((s) => {
        s.note = "";
        (s.sections || []).forEach((sec) => {
          sec.note = "";
          (sec.volumes || []).forEach((v) => { v.note = ""; });
        });
      });
      shadow.giftGroups.forEach((g) => {
        g.note = "";
        (g.gifts || []).forEach((it) => { it.note = ""; });
      });
      serialized = JSON.stringify(shadow);
    }
    if (serialized.length > 3_500_000) {
      _shadowWriteFailed = true;
      return;
    }
    localStorage.setItem(TEXT_SHADOW_KEY, serialized);
    _shadowWriteFailed = false;
  } catch (err) {
    _shadowWriteFailed = true;
    console.warn("Shadow backup failed:", err);
  }
}
function getMonthlyBudgetLimit() {
  const raw = state?.budgetLimit;
  if (raw === "" || raw === null || raw === undefined) return 1000000;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : 1000000;
}
function readTextOnlyShadow() {
  try {
    const raw = localStorage.getItem(TEXT_SHADOW_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
function estimateStateBytes(obj) {
  if (!obj || typeof obj !== "object") return 0;
  try {
    let bytes = new Blob([JSON.stringify({ ...obj, images: {} })]).size;
    const refKeys = collectReferencedImgKeys(obj);
    const pool = obj.images || {};
    refKeys.forEach((k) => {
      const mem = pool[k];
      if (typeof mem === "string") bytes += k.length + mem.length + 8;
      else if (imgByteSizeMap.has(k)) bytes += k.length + imgByteSizeMap.get(k) + 8;
    });
    return bytes;
  } catch {
    return 0;
  }
}
async function estimateStateBytesAsync(obj) {
  if (!obj || typeof obj !== "object") return 0;
  const refKeys = [...collectReferencedImgKeys(obj)];
  const pool = obj.images || {};
  const unknown = refKeys.filter((k) => typeof pool[k] !== "string" && !imgByteSizeMap.has(k));
  for (let i = 0; i < unknown.length; i += 25) {
    const slice = unknown.slice(i, i + 25);
    try {
      const fetched = await idbGetImagesBatch(slice);
      for (const k in fetched) {
        if (typeof fetched[k] === "string") imgByteSizeMap.set(k, fetched[k].length);
      }
    } catch {}
  }
  return estimateStateBytes(obj);
}
function uid() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID().replace(/-/g, "").slice(0, 16);
  }
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
}
function sanitizeHttpUrl(raw) {
  const s = String(raw || "").trim();
  if (!s) return "";
  const httpMatch = s.match(/https?:\/\/[^\s"'<>]+/i);
  if (httpMatch) {
    const clean = httpMatch[0].replace(/[.,;!?)\]]+$/, "");
    try {
      const u = new URL(clean);
      if (u.protocol === "http:" || u.protocol === "https:") return u.href;
    } catch {}
  }
  if (/^(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)+(?:\/[^\s"'<>]*)?$/i.test(s)) {
    try {
      const u = new URL("https://" + s);
      if (u.hostname && u.hostname.includes(".")) return u.href;
    } catch {}
  }
  return "";
}
function migrateStateData(rawObj) {
  const merged = {
    ...structuredClone(DEFAULT_STATE),
    ...(rawObj || {}),
    bookCategories: Array.isArray(rawObj?.bookCategories) && rawObj.bookCategories.length
      ? rawObj.bookCategories.map((x) => String(x || "").trim().replace(/\s+/g, " ")).filter(Boolean)
      : ["Truyện", "Văn học", "Kiến thức"],
    customPublishers: Array.isArray(rawObj?.customPublishers)
      ? rawObj.customPublishers.map((x) => String(x || "").trim().replace(/\s+/g, " ")).filter(Boolean)
      : [],
    hiddenDefaultPublishers: Array.isArray(rawObj?.hiddenDefaultPublishers)
      ? rawObj.hiddenDefaultPublishers.map((x) => String(x || "").trim().replace(/\s+/g, " ")).filter(Boolean)
      : [],
    customDistributors: Array.isArray(rawObj?.customDistributors)
      ? rawObj.customDistributors.map((x) => String(x || "").trim().replace(/\s+/g, " ")).filter(Boolean)
      : [],
    series: Array.isArray(rawObj?.series) ? rawObj.series : [],
    giftGroups: Array.isArray(rawObj?.giftGroups) ? rawObj.giftGroups : [],
    pinned: Array.isArray(rawObj?.pinned)
      ? rawObj.pinned
          .filter((p) => p && typeof p === "object")
          .map((p) => {
            const cleanVols = Array.isArray(p.targetVols)
              ? [...new Set(
                  p.targetVols
                    .map((n) => Number(n))
                    .filter((n) => Number.isFinite(n) && n >= 0)
                    .map((n) => Math.round(n * 10) / 10)
                )].sort((a, b) => a - b)
              : [];
            const cleanVolImages = {};
            if (p.volImages && typeof p.volImages === "object" && !Array.isArray(p.volImages)) {
              for (const k of Object.keys(p.volImages)) {
                const v = p.volImages[k];
                if (typeof v === "string" && v.trim()) {
                  cleanVolImages[String(k)] = v.trim();
                }
              }
            }
            return {
              ...p,
              id: p.id || "man_" + uid(),
              title: String(p.title || "").trim(),
              publisher: String(p.publisher || "Khác").trim() || "Khác",
              targetVol: String(p.targetVol || "").trim(),
              targetVols: cleanVols,
              volImages: cleanVolImages,
              estPrice: Math.max(0, Number(p.estPrice) || 0),
              url: sanitizeHttpUrl(p.url),
            };
          })
      : [],
    images: rawObj?.images && typeof rawObj.images === "object" ? { ...rawObj.images } : {},
    lastEntry: { ...DEFAULT_STATE.lastEntry, ...(rawObj?.lastEntry || {}) },
  };
  delete merged.soundPack;
  delete merged.soundMap;
  delete merged.aiNewsCache;
  const validSurfaces = ["classic", "glass", "emboss", "manga", "scifi", "wizard", "lotr", "chiikawa"];
  merged.audioTheme = ["auto", ...validSurfaces].includes(rawObj?.audioTheme) ? rawObj.audioTheme : "auto";
  const clampVol = (v, def = 1.0, max = 1.4) => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.max(0, Math.min(max, Math.round(n * 100) / 100)) : def;
  };
  merged.masterVolume = clampVol(rawObj?.masterVolume, 1.0, 1.4);
  merged.sfxVolume = clampVol(rawObj?.sfxVolume, 1.0, 1.4);
  merged.catVolume = clampVol(rawObj?.catVolume, 1.0, 1.4);
  merged.ambientVolume = clampVol(rawObj?.ambientVolume, 0.55, 1.2);
  merged.ambientMode = ["off", "custom", "rain", "fireplace", "forest", "cosmos", "cafe", "library", "magic"].includes(rawObj?.ambientMode) ? rawObj.ambientMode : "off";
  merged.customAudioName = String(rawObj?.customAudioName || "").trim().slice(0, 120);
  merged.customAudioUrl = sanitizeHttpUrl(rawObj?.customAudioUrl || "");
  merged.hapticsEnabled = rawObj?.hapticsEnabled !== false;
  delete merged.catSpeechEnabled;
  delete merged.catPlayCount;
  delete merged.catTreatCount;
  merged.exLibrisOwner = String(rawObj?.exLibrisOwner || "").trim().slice(0, 64);
  merged.cabinetAutoOrbit = Boolean(rawObj?.cabinetAutoOrbit);
  merged.cabinetLightMode = ["auto", "warm", "cool", "rainbow"].includes(rawObj?.cabinetLightMode) ? rawObj.cabinetLightMode : "auto";
  merged.cabinetStatusFilter = ["all", "owned", "hunting"].includes(rawObj?.cabinetStatusFilter) ? rawObj.cabinetStatusFilter : "all";
  merged.spendingExcludeLegacy = Boolean(rawObj?.spendingExcludeLegacy);
  if (!rawObj?.uiSurfaceExplicit) {
    merged.uiSurface = "classic";
    merged.uiSurfaceExplicit = false;
  } else {
    merged.uiSurface = validSurfaces.includes(rawObj.uiSurface) ? rawObj.uiSurface : "classic";
    merged.uiSurfaceExplicit = true;
  }

  const hasSavedCats = Array.isArray(rawObj?.bookCategories) && rawObj.bookCategories.length > 0;
  const cleanCats = [];
  const seenCatKeys = new Set();
  (merged.bookCategories || []).forEach((rawC) => {
    const clean = String(rawC || "").trim().replace(/\s+/g, " ");
    const k = normVN(clean);
    if (!clean || !k || k === normVN("Tất cả") || k === "all" || seenCatKeys.has(k)) return;
    seenCatKeys.add(k);
    cleanCats.push(clean);
  });
  merged.bookCategories = cleanCats.length ? cleanCats : ["Truyện", "Văn học", "Kiến thức"];

  const migrateBookCat = (rawCat, allowAppend = true) => {
    let c = String(rawCat || "").trim().replace(/\s+/g, " ");
    if (!hasSavedCats) {
      const low = normVN(c);
      if (!c || low === "manga" || low === "truyen tranh" || low === "light novel" || low === "artbook") c = "Truyện";
      else if (low === "sach") c = "Văn học";
      else if (low === "ky nang") c = "Kiến thức";
    }
    if (!c) return merged.bookCategories[0];
    const k = normVN(c);
    const hit = merged.bookCategories.find((x) => normVN(x) === k);
    if (hit) return hit;
    if (allowAppend && k && k !== normVN("Tất cả") && k !== "all") {
      merged.bookCategories.push(c);
      return c;
    }
    return merged.bookCategories[0];
  };

  if (merged.lastEntry) {
    merged.lastEntry.category = migrateBookCat(merged.lastEntry.category, false);
  }

  const edNameMap = {
    "Thường": "Bản thường",
    "ĐB / Limited": "Limited",
    "Tái bản": "Tái bản",
    "Boxset": "Boxset",
  };
  merged.series = merged.series.filter((s) => s && typeof s === "object").map((s) => {
    const copy = { id: uid(), title: "Chưa đặt tên", author: "", distributor: "", spineLabelMode: "pub", rating: 0, favorite: false, ...s };
    if (!copy.id) copy.id = uid();
    if (!copy.title) copy.title = "Chưa đặt tên";
    copy.spineLabelMode = copy.spineLabelMode === "dist" ? "dist" : "pub";
    copy.rating = Math.max(0, Math.min(5, Math.round(Number(copy.rating) || 0)));
    copy.favorite = Boolean(copy.favorite);
    copy.tags = Array.isArray(copy.tags)
      ? [...new Set(copy.tags.map((t) => String(t || "").trim()).filter(Boolean))]
      : [];
    copy.category = migrateBookCat(copy.category, true);
    if (!Array.isArray(copy.sections)) {
      const legacyVols = Array.isArray(copy.volumes) ? copy.volumes.filter((v) => v && typeof v === "object") : [];
      const byEd = new Map();
      legacyVols.forEach((v) => {
        const secName = edNameMap[v.edition] || v.edition || "Bản thường";
        if (!byEd.has(secName)) byEd.set(secName, []);
        const parsedLegacyNum = Number(v.number);
        const legFlag = Boolean(v.isLegacy);
        byEd.get(secName).push({
          id: v.id || uid(),
          number: Number.isFinite(parsedLegacyNum) ? parsedLegacyNum : 1,
          title: v.title || "",
          coverPrice: Math.max(0, Number(v.coverPrice) || 0),
          paidPrice: Math.max(0, Number(v.paidPrice) || 0),
          date: normalizeDateISO(v.date, todayISO()),
          dateCustom: !legFlag && Boolean(v.dateCustom),
          memoryTag: String(v.memoryTag || "").trim(),
          isLegacy: legFlag,
          isRead: Boolean(v.isRead),
          readDate: v.readDate ? normalizeDateISO(v.readDate, "") : "",
          image: v.image || "",
          note: v.note || "",
          groupId: v.boxsetId || v.groupId || "",
          groupLabel: v.boxsetLabel || v.groupLabel || "",
        });
      });
      copy.sections = [...byEd.entries()].map(([name, vols]) => ({
        id: uid(),
        name,
        image: "",
        note: "",
        volumes: vols,
      }));
    } else {
      copy.sections = copy.sections.filter((sec) => sec && typeof sec === "object").map((sec) => ({
        ...sec,
        id: sec.id || uid(),
        name: sec.name || "Mục chưa đặt tên",
        image: sec.image || "",
        note: sec.note || "",
        volumes: Array.isArray(sec.volumes)
          ? sec.volumes.filter((v) => v && typeof v === "object").map((v) => {
              const parsedVolNum = Number(v.number);
              const isLeg = Boolean(v.isLegacy);
              return {
              ...v,
              id: v.id || uid(),
              number: Number.isFinite(parsedVolNum) ? parsedVolNum : 1,
              title: v.title || "",
              coverPrice: Math.max(0, Number(v.coverPrice) || 0),
              paidPrice: Math.max(0, Number(v.paidPrice) || 0),
              date: normalizeDateISO(v.date, todayISO()),
              dateCustom: !isLeg && Boolean(v.dateCustom),
              memoryTag: String(v.memoryTag || "").trim(),
              isLegacy: isLeg,
              isRead: Boolean(v.isRead),
              readDate: v.readDate ? normalizeDateISO(v.readDate, "") : "",
              image: v.image || "",
              note: v.note || "",
              groupId: v.groupId || v.boxsetId || "",
              groupLabel: v.groupLabel || v.boxsetLabel || "",
            }; })
          : [],
      }));
    }
    delete copy.volumes;
    return copy;
  });

  if (Array.isArray(rawObj?.merch) && rawObj.merch.length > 0 && merged.giftGroups.length === 0) {
    const byBook = new Map();
    rawObj.merch.filter((m) => m && typeof m === "object").forEach((m) => {
      const bookTitle = (m.seriesName || "").trim() || "Quà lẻ / Chưa gắn bộ";
      if (!byBook.has(bookTitle)) {
        const matchedS = merged.series.find((s) => normVN(s.title) === normVN(bookTitle));
        byBook.set(bookTitle, {
          id: uid(),
          title: bookTitle,
          publisher: m.publisher || matchedS?.publisher || "Khác",
          cover: matchedS?.cover || "",
          note: "",
          createdAt: m.date || todayISO(),
          gifts: [],
        });
      }
      const mLeg = Boolean(m.isLegacy);
      byBook.get(bookTitle).gifts.push({
        id: m.id || uid(),
        name: m.name || "Quà tặng",
        quantity: Math.max(1, Number(m.quantity) || 1),
        price: Math.max(0, Number(m.price) || 0),
        source: m.source || "Kèm bản ĐB",
        status: m.status || "Đã có",
        date: normalizeDateISO(m.date, todayISO()),
        dateCustom: !mLeg && Boolean(m.dateCustom),
        isLegacy: mLeg,
        image: m.image || "",
        note: m.note || "",
      });
    });
    merged.giftGroups = [...byBook.values()];
  } else {
    merged.giftGroups = merged.giftGroups.filter((g) => g && typeof g === "object").map((g) => ({
      ...g,
      id: g.id || uid(),
      title: g.title || "Chưa đặt tên",
      publisher: g.publisher || "Khác",
      cover: g.cover || "",
      customCover: Boolean(g.customCover),
      coverPosY: typeof g.coverPosY === "number" && Number.isFinite(g.coverPosY) ? Math.max(0, Math.min(100, Math.round(g.coverPosY))) : 25,
      customPosY: Boolean(g.customPosY),
      note: g.note || "",
      createdAt: normalizeDateISO(g.createdAt, todayISO()),
      gifts: Array.isArray(g.gifts)
        ? g.gifts.filter((it) => it && typeof it === "object").map((it) => {
            const itLeg = Boolean(it.isLegacy);
            return {
              ...it,
              id: it.id || uid(),
              name: it.name || "Quà tặng",
              quantity: Math.max(1, Number(it.quantity) || 1),
              price: Math.max(0, Number(it.price) || 0),
              source: it.source || "Kèm bản ĐB",
              status: it.status === "Đang ship" ? "Đang săn" : (it.status || "Đã có"),
              date: normalizeDateISO(it.date, todayISO()),
              dateCustom: !itLeg && Boolean(it.dateCustom),
              isLegacy: itLeg,
              pinnedFront: Boolean(it.pinnedFront),
              image: it.image || "",
              note: it.note || "",
            };
          })
        : [],
    }));
  }
  delete merged.merch;
  // Dọn NXB cũ đã xoá còn kẹt trong lastEntry.publisher
  if (merged.lastEntry && merged.lastEntry.publisher) {
    const lp = normVN(merged.lastEntry.publisher);
    const hiddenPubs = new Set((merged.hiddenDefaultPublishers || []).map((p) => normVN(p)));
    const validNow = new Set(DEFAULT_PUBLISHERS.filter((p) => !hiddenPubs.has(normVN(p))).map((p) => normVN(p)));
    validNow.add(normVN("Khác"));
    (merged.customPublishers || []).forEach((p) => validNow.add(normVN(p)));
    (merged.series || []).forEach((s) => { if (s?.publisher) validNow.add(normVN(s.publisher)); });
    (merged.giftGroups || []).forEach((g) => { if (g?.publisher) validNow.add(normVN(g.publisher)); });
    (merged.pinned || []).forEach((p) => { if (p?.publisher) validNow.add(normVN(p.publisher)); });
    if (lp && !validNow.has(lp)) {
      merged.lastEntry.publisher =
        DEFAULT_PUBLISHERS.find((p) => !hiddenPubs.has(normVN(p))) || merged.customPublishers[0] || "Khác";
    }
  }
  return merged;
}
function getCoverPosY(obj) {
  return typeof obj?.coverPosY === "number" && Number.isFinite(obj.coverPosY)
    ? Math.max(0, Math.min(100, Math.round(obj.coverPosY)))
    : 25;
}
function getAllSeriesVolumes(s) {
  return (s.sections || []).flatMap((sec) => sec.volumes || []);
}
function getGroupGiftStats(g) {
  const gifts = g.gifts || [];
  let qty = 0;
  let spent = 0;
  let owned = 0;
  let hunting = 0;
  gifts.forEach((it) => {
    const q = Math.max(1, Number(it.quantity) || 1);
    qty += q;
    spent += Math.max(0, Number(it.price) || 0);
    if (it.status === "Đã có") owned += q;
    else hunting += q;
  });
  return { itemCount: gifts.length, qty, spent, owned, hunting };
}
function normalizeDateISO(raw, fallback = null) {
  const fb = fallback !== null ? fallback : todayISO();
  const s = String(raw || "").trim();
  if (!s) return fb;
  const mIso = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (mIso) {
    const y = Number(mIso[1]), m = Number(mIso[2]), d = Number(mIso[3]);
    if (y >= 1970 && y <= 2100 && m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      return `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    }
  }
  const mVn = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (mVn) {
    const d = Number(mVn[1]), m = Number(mVn[2]), y = Number(mVn[3]);
    if (y >= 1970 && y <= 2100 && m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      return `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    }
  }
  return fb;
}
function todayISO() {
  const d = new Date();
  const pad = (x) => String(x).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
function normVN(str) {
  return (str || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
let state = structuredClone(DEFAULT_STATE);
let stateRevision = 0;
const filters = {
  bookGroup: "all", // "all" hoặc tên danh mục tự đặt trong state.bookCategories
  bookSearch: "",
  bookPub: "Tất cả",
  bookStatus: "all", // "all" | "Đang theo" | "Đã full" | "Tạm ngưng"
  bookReadFilter: "all", // "all" | "unread" | "reading" | "read" | "missing" | "fav"
  bookSort: "recent", // "recent" | "latestBuy" | "name" | "vols" | "spent" | "rating"
  merchSearch: "",
  merchPub: "Tất cả",
  merchSort: "recent", // "recent" | "name" | "qty" | "spent"
  newsPub: "Tất cả",
  newsScope: "all",
  newsSort: "recent", // "recent" | "date" | "price" | "name"
  wishlistSearch: "",
};
function loadFromLocalStorageLegacy() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}
const savedIdbImgKeys = new Set();
function collectReferencedImgKeys(obj) {
  const keys = new Set();
  if (!obj || typeof obj !== "object") return keys;
  const walk = (node, skipImagesKey) => {
    if (!node) return;
    if (typeof node === "string") {
      if (node.startsWith("img:") && node.length > 4) keys.add(node.slice(4));
      return;
    }
    if (Array.isArray(node)) {
      for (let i = 0; i < node.length; i++) walk(node[i], false);
      return;
    }
    if (typeof node === "object") {
      for (const k in node) {
        if (skipImagesKey && k === "images") continue;
        walk(node[k], false);
      }
    }
  };
  walk(obj, true);
  return keys;
}
async function idbGetImagesBatch(keys) {
  const out = {};
  if (!keys || !keys.length) return out;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const db = await openIDB();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, "readonly");
        const store = tx.objectStore(IDB_STORE);
        keys.forEach((k) => {
          const req = store.get("img:" + k);
          req.onsuccess = () => {
            if (req.result) out[k] = req.result;
          };
        });
        tx.oncomplete = () => resolve(out);
        tx.onerror = () => reject(tx.error || new Error("IDB batch read error"));
        tx.onabort = () => reject(tx.error || new Error("IDB batch read abort"));
      });
    } catch (err) {
      resetIDBHandle();
      if (attempt === 1) throw err;
    }
  }
  return out;
}
async function idbSaveImagesOnly(imgEntries) {
  if (!imgEntries || !imgEntries.length) return true;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const db = await openIDB();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, "readwrite");
        const store = tx.objectStore(IDB_STORE);
        for (let i = 0; i < imgEntries.length; i++) {
          store.put(imgEntries[i][1], "img:" + imgEntries[i][0]);
        }
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => reject(tx.error || new Error("Lỗi ghi ảnh IndexedDB"));
        tx.onabort = () => reject(tx.error || new Error("Giao dịch ghi ảnh bị huỷ"));
      });
    } catch (err) {
      resetIDBHandle();
      if (attempt === 1) throw err;
    }
  }
  return false;
}
async function getAllIdbImgKeysSet() {
  const out = new Set();
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const db = await openIDB();
      const keys = await new Promise((resolve, reject) => {
        const req = db.transaction(IDB_STORE, "readonly").objectStore(IDB_STORE).getAllKeys();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => reject(req.error);
      });
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        if (typeof k === "string" && k.startsWith("img:")) {
          const hash = k.slice(4);
          out.add(hash);
          savedIdbImgKeys.add(hash);
        }
      }
      return out;
    } catch (err) {
      resetIDBHandle();
      if (attempt === 1) return out;
    }
  }
  return out;
}
async function idbSaveSplitState(metaSnapshot, newImgEntries) {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const db = await openIDB();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, "readwrite");
        const store = tx.objectStore(IDB_STORE);
        store.put(metaSnapshot, STORAGE_KEY);
        for (let i = 0; i < newImgEntries.length; i++) {
          store.put(newImgEntries[i][1], "img:" + newImgEntries[i][0]);
        }
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => reject(tx.error || new Error("Lỗi ghi IndexedDB"));
        tx.onabort = () => reject(tx.error || new Error("Giao dịch IndexedDB bị huỷ"));
      });
    } catch (err) {
      resetIDBHandle();
      if (attempt === 1) throw err;
    }
  }
  return false;
}
async function loadStateAsync() {
  let loadedRaw = null;
  let idbWorked = false;
  let alreadyMigrated = false;
  try {
    alreadyMigrated = localStorage.getItem(IDB_MIGRATED_FLAG) === "1";
  } catch {}

  try {
    loadedRaw = await idbGet(STORAGE_KEY);
    idbWorked = true;
    storageEngine = "IndexedDB";
  } catch (e) {
    idbWorked = false;
    storageEngine = "localStorage";
  }

  if (!idbWorked && alreadyMigrated) {
    showSafeAlert(
      "Trình duyệt iPhone đang tạm khoá kho IndexedDB. App tạm dừng ghi để bảo vệ dữ liệu của bạn — hãy tắt hẳn app rồi mở lại!",
      "Tạm khoá lưu dữ liệu"
    );
    return false;
  }

  let cameFromLegacy = false;
  if (!loadedRaw) {
    const legacy = loadFromLocalStorageLegacy();
    if (legacy) {
      loadedRaw = legacy;
      cameFromLegacy = true;
    }
  }

  const migrated = loadedRaw ? migrateStateData(loadedRaw) : structuredClone(DEFAULT_STATE);
  compactImagesInState(migrated);
  state = migrated;
  stateRevision++;

  const hasEmbedded = Boolean(loadedRaw && (cameFromLegacy || (loadedRaw.images && Object.keys(loadedRaw.images).length > 0)));
  if (idbWorked && hasEmbedded) {
    try {
      const entries = Object.entries(state.images || {});
      const metaSnap = { ...state, images: {}, __splitImages: true };
      await idbSaveSplitState(metaSnap, entries);
      entries.forEach(([k, v]) => {
        savedIdbImgKeys.add(k);
        if (typeof v === "string") imgByteSizeMap.set(k, v.length);
      });
      localStorage.setItem(IDB_MIGRATED_FLAG, "1");
      writeTextOnlyShadow(metaSnap);
      if (cameFromLegacy) {
        try { localStorage.removeItem(STORAGE_KEY); } catch {}
      }
      // Chuyển bìa đại diện sang Blob URL rồi xả sạch chuỗi base64 khỏi RAM
      const topKeys = collectTopLevelImgKeys(state);
      topKeys.forEach((k) => {
        if (state.images[k]) cacheBlobUrlForKey(k, state.images[k]);
      });
      state.images = {};
    } catch {}
  } else if (idbWorked && loadedRaw) {
    // LAZY-LOAD: Ghi nhận danh mục key đã có dưới IDB (~1ms) và CHỈ nạp ảnh bìa đại diện lên Blob URL!
    // Toàn bộ ảnh từng tập / từng món quà giữ nguyên dưới IndexedDB, mở tới đâu nạp tới đó (~3ms) -> tiết kiệm 85–95% RAM!
    try {
      await getAllIdbImgKeysSet();
      const topKeys = [...collectTopLevelImgKeys(state)];
      if (topKeys.length) {
        await ensureImgKeysLoaded(topKeys);
      }
      // Nếu state.images còn sót ảnh đã nằm trong IDB thì xả khỏi RAM luôn
      for (const k in state.images) {
        if (savedIdbImgKeys.has(k)) delete state.images[k];
      }
    } catch (e) {
      showSafeAlert(
        "Không đọc được kho ảnh (iOS đang khoá IndexedDB). App tạm dừng ghi để không mất bìa — hãy tắt hẳn app rồi mở lại!",
        "Tạm khoá kho ảnh"
      );
      return false;
    }
  }

  if (navigator.storage && typeof navigator.storage.persist === "function") {
    navigator.storage.persist().catch(() => {});
  }
  appReady = true;
  return true;
}
let _fpCacheRev = -1;
let _fpCacheVal = "";
function computeDataFingerprint(obj = state) {
  if (!obj || typeof obj !== "object") return "";
  if (obj === state && _fpCacheRev === stateRevision && _fpCacheVal) {
    return _fpCacheVal;
  }
  try {
    const payload = {
      budgetLimit: obj.budgetLimit,
      exLibrisOwner: obj.exLibrisOwner || "",
      bookCategories: obj.bookCategories || [],
      customPublishers: obj.customPublishers || [],
      hiddenDefaultPublishers: obj.hiddenDefaultPublishers || [],
      customDistributors: obj.customDistributors || [],
      series: obj.series || [],
      giftGroups: obj.giftGroups || [],
      pinned: obj.pinned || [],
    };
    const fp = hashStringFast(JSON.stringify(payload));
    if (obj === state) {
      _fpCacheRev = stateRevision;
      _fpCacheVal = fp;
    }
    return fp;
  } catch {
    return "";
  }
}
let _saveDebounceTimer = null;
let _saveDirty = false;
function _persistStateNow() {
  if (!appReady) return;
  if (_saveDebounceTimer) {
    clearTimeout(_saveDebounceTimer);
    _saveDebounceTimer = null;
  }
  _saveDirty = false;
  compactImagesInState(state);

  // CHỐNG TRÀN RAM IPHONE: Không bao giờ structuredClone(state.images)!
  // Chỉ clone phần chữ (~50KB) và chỉ ghi thêm những ảnh MỚI chưa có trong IndexedDB
  const metaSnapshot = structuredClone({ ...state, images: {}, __splitImages: true });
  const newImgEntries = [];
  const pool = state.images || {};
  for (const k in pool) {
    if (pool[k] && !savedIdbImgKeys.has(k)) {
      newImgEntries.push([k, pool[k]]);
    }
  }

  pendingSaves++;

  saveChain = saveChain.then(async () => {
    try {
      await idbSaveSplitState(metaSnapshot, newImgEntries);
      newImgEntries.forEach(([k, v]) => {
        savedIdbImgKeys.add(k);
        if (typeof v === "string") imgByteSizeMap.set(k, v.length);
        // Lưu xong xuống IndexedDB -> chỉ tạo Blob URL nếu ảnh vẫn đang dùng trong state hiện tại
        if (typeof v === "string" && !imgBlobUrlCache.has(k)) {
          const liveRefs = collectReferencedImgKeys(state);
          if (liveRefs.has(k)) cacheBlobUrlForKey(k, v);
        }
        if (state.images && state.images[k] === v) {
          delete state.images[k];
        }
      });
      storageEngine = "IndexedDB";
      try { localStorage.setItem(IDB_MIGRATED_FLAG, "1"); } catch {}
      writeTextOnlyShadow(metaSnapshot);
    } catch (idbErr) {
      // Luôn giữ bản shadow text-only trong localStorage làm phao cứu sinh
      writeTextOnlyShadow(metaSnapshot);
      let fallbackOk = false;
      try {
        if (localStorage.getItem(IDB_MIGRATED_FLAG) !== "1") {
          const fallbackPayload = JSON.stringify({ ...metaSnapshot, __splitImages: false });
          if (fallbackPayload.length <= 3_500_000) {
            localStorage.setItem(STORAGE_KEY, fallbackPayload);
            storageEngine = "localStorage";
            fallbackOk = true;
          }
        }
      } catch {}
      if (!fallbackOk) {
        const now = Date.now();
        if (now - lastSaveErrorShown > 4000) {
          lastSaveErrorShown = now;
          showSafeAlert(
            "Chưa lưu được vào bộ nhớ máy (" +
              (idbErr?.message || "QuotaExceeded") +
              "). Vào Cài đặt -> Lưu iCloud / Xuất .json ngay!",
            "Cảnh báo bộ nhớ"
          );
        }
      }
      pendingSaves = Math.max(0, pendingSaves - 1);
      return;
    }
    pendingSaves = Math.max(0, pendingSaves - 1);
  });
}
function flushPendingSave() {
  if (_saveDirty || _saveDebounceTimer) {
    _persistStateNow();
  }
}
function saveState(opts = null) {
  if (!appReady) return;
  stateRevision++;
  compactImagesInState(state);
  updateHeaderSummary();
  if (typeof updateCloudIndicatorDot === "function") updateCloudIndicatorDot();

  if (opts && opts.immediate) {
    _persistStateNow();
    return;
  }
  _saveDirty = true;
  if (_saveDebounceTimer) clearTimeout(_saveDebounceTimer);
  _saveDebounceTimer = setTimeout(_persistStateNow, 120);
}
// Tự flush lưu ngay khi ẩn app / thoát trang trên iOS PWA, và reset handle IDB cũ khi quay lại
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") {
    flushPendingSave();
  } else if (document.visibilityState === "visible") {
    if (pendingSaves === 0 && !_saveDirty) resetIDBHandle();
  }
});
window.addEventListener("pagehide", () => {
  flushPendingSave();
});
window.addEventListener("beforeunload", (e) => {
  flushPendingSave();
  if (pendingSaves > 0) {
    e.preventDefault();
    e.returnValue = "";
  }
});
const VI_COLLATOR = new Intl.Collator("vi");
async function pruneOrphanIdbImages() {
  try {
    if (!appReady || !state.series.length) return;
    if (Date.now() - Number(localStorage.getItem("tusach_last_prune") || 0) < 7 * 86400000) return;
    const db = await openIDB();
    const keys = await new Promise((res, rej) => {
      const r = db.transaction(IDB_STORE, "readonly").objectStore(IDB_STORE).getAllKeys();
      r.onsuccess = () => res(r.result || []);
      r.onerror = () => rej(r.error);
    });
    if (pendingSaves > 0) return;
    const keep = collectReferencedImgKeys(state);
    if (Array.isArray(undoStack)) {
      undoStack.forEach((e) => {
        const ks = e.imgKeys || collectReferencedImgKeys(e.snap);
        ks.forEach((k) => keep.add(k));
      });
    }
    const orphans = keys.filter(
      (k) =>
        typeof k === "string" &&
        ((k.startsWith("img:") && !keep.has(k.slice(4))) ||
          k.startsWith("th:") ||
          (k.startsWith("th2:") && !keep.has(k.slice(4))))
    );
    if (orphans.length) {
      await new Promise((res, rej) => {
        const tx = db.transaction(IDB_STORE, "readwrite");
        const st = tx.objectStore(IDB_STORE);
        orphans.forEach((k) => st.delete(k));
        tx.oncomplete = () => res();
        tx.onerror = tx.onabort = () => rej(tx.error);
      });
      orphans.forEach((k) => { if (k.startsWith("img:")) savedIdbImgKeys.delete(k.slice(4)); });
    }
    localStorage.setItem("tusach_last_prune", String(Date.now()));
  } catch {}
}
function fetchWithTimeout(url, opts = {}, ms = 15000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  return fetch(url, { ...opts, signal: ctrl.signal })
    .catch((err) => {
      if (err && err.name === "AbortError") {
        const te = new Error(`Quá thời gian chờ phản hồi (${Math.round(ms / 1000)}s) — kiểm tra mạng rồi thử lại.`);
        te.isTimeout = true;
        throw te;
      }
      throw err;
    })
    .finally(() => clearTimeout(t));
}
const DEVICE_PREF_KEYS = [
  "theme",
  "uiSurface",
  "uiSurfaceExplicit",
  "fxLevel",
  "catEnabled",
  "catNoSleep",
  "catSoundEnabled",
  "catCoat",
  "soundEnabled",
  "audioTheme",
  "masterVolume",
  "sfxVolume",
  "catVolume",
  "ambientMode",
  "ambientVolume",
  "customAudioName",
  "customAudioUrl",
  "hapticsEnabled",
  "bookView",
  "shelfShowTitleOnCover",
  "merchView",
  "cabinetAutoOrbit",
  "cabinetLightMode",
  "cabinetStatusFilter",
  "newsView",
  "volView",
  "spendingExcludeLegacy",
];
function keepDevicePrefs(next) {
  if (!next || !state) return next;
  DEVICE_PREF_KEYS.forEach((k) => {
    if (state[k] !== undefined) next[k] = state[k];
  });
  return next;
}
function keepLocalSecrets(next) {
  ["cloudUrl", "cloudAnonKey"].forEach((k) => {
    next[k] = state[k] || next[k] || "";
  });
  return next;
}
function fmtMoney(n) {
  const val = Math.round(Number(n) || 0);
  return val.toLocaleString("vi-VN") + "đ";
}
function esc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
const DEFAULT_PUBLISHERS = ["Trẻ", "Kim Đồng", "Dân Trí", "Văn Học", "Hà Nội", "Hội Nhà Văn", "Tự xuất bản"];
const KNOWN_PUBLISHERS_LIST = [
  "Kim Đồng", "Trẻ", "Dân Trí", "Lao Động", "Văn Học", "Thanh Niên",
  "Hà Nội", "Thế Giới", "Hội Nhà Văn", "Hồng Đức", "Phụ Nữ Việt Nam",
  "Công Thương", "Tổng hợp TP.HCM", "Mỹ Thuật", "Đà Nẵng", "Tự xuất bản",
];
const KNOWN_DISTRIBUTORS_LIST = [
  "Nhã Nam", "IPM", "Amak", "Hikari", "Tsuki", "Skybooks", "Wings Books",
  "Uranix", "AZ Việt Nam", "Thái Hà", "First News", "Quảng Văn", "Omega Plus",
  "Đinh Tị Books", "Huy Hoàng", "Mori Manga", "Bách Việt", "Đông A", "Tao Đàn",
  "Bloom Books", "Mintbooks", "Alpha Books", "Minh Long", "Tân Việt", "Cẩm Phong",
  "Shine Books", "Vibooks", "Nhân Trí Việt",
];
const KNOWN_DISTRIBUTOR_ALIASES = {
  "nha nam": "Nhã Nam",
  "cong ty van hoa va truyen thong nha nam": "Nhã Nam",
  "ipm": "IPM",
  "ipm vietnam": "IPM",
  "amak": "Amak",
  "amak books": "Amak",
  "hikari": "Hikari",
  "hikari light novel": "Hikari",
  "tsuki": "Tsuki",
  "tsuki lightnovel": "Tsuki",
  "tsuki light novel": "Tsuki",
  "skybooks": "Skybooks",
  "sky books": "Skybooks",
  "skycomics": "Skybooks",
  "wings books": "Wings Books",
  "wingsbooks": "Wings Books",
  "wings": "Wings Books",
  "uranix": "Uranix",
  "az viet nam": "AZ Việt Nam",
  "az vietnam": "AZ Việt Nam",
  "az books": "AZ Việt Nam",
  "thai ha": "Thái Hà",
  "thai ha books": "Thái Hà",
  "thaihabooks": "Thái Hà",
  "first news": "First News",
  "tri viet": "First News",
  "quang van": "Quảng Văn",
  "omega plus": "Omega Plus",
  "omegaplus": "Omega Plus",
  "dinh ti": "Đinh Tị Books",
  "dinh ti books": "Đinh Tị Books",
  "huy hoang": "Huy Hoàng",
  "huy hoang bookstore": "Huy Hoàng",
  "mori manga": "Mori Manga",
  "mori": "Mori Manga",
  "bach viet": "Bách Việt",
  "dong a": "Đông A",
  "tao dan": "Tao Đàn",
  "bloom books": "Bloom Books",
  "mintbooks": "Mintbooks",
  "mint books": "Mintbooks",
  "alpha books": "Alpha Books",
  "alphabooks": "Alpha Books",
  "minh long": "Minh Long",
  "minh long book": "Minh Long",
  "tan viet": "Tân Việt",
  "cam phong": "Cẩm Phong",
  "shine books": "Shine Books",
  "vibooks": "Vibooks",
  "nhan tri viet": "Nhân Trí Việt",
};
function matchKnownDistributor(raw) {
  const clean = String(raw || "").trim().replace(/\s+/g, " ");
  if (!clean) return "";
  const k = normVN(clean);
  if (!k) return "";
  if (KNOWN_DISTRIBUTOR_ALIASES[k]) return KNOWN_DISTRIBUTOR_ALIASES[k];
  const hit = KNOWN_DISTRIBUTORS_LIST.find((d) => normVN(d) === k);
  return hit || "";
}
function normalizePublisherDistributor(rawPub, rawDist = "", fallbackPub = "Khác") {
  const stripP = (s) =>
    String(s || "")
      .trim()
      .replace(/\s+/g, " ")
      .replace(/^(?:nhà\s+xuất\s+bản|nha\s+xuat\s+ban|nxb)\.?\s+/i, "")
      .trim();

  let pub = stripP(rawPub);
  let dist = String(rawDist || "").trim().replace(/\s+/g, " ");
  let fixed = false;

  // Chuẩn hóa distributor nếu nằm trong bảng chuẩn
  const distCanon = matchKnownDistributor(dist);
  if (distCanon) dist = distCanon;

  // Khoá cứng lớp 2: nếu NXB thực chất là Đơn vị phát hành / Imprint -> đẩy sang distributor
  const pubAsDist = matchKnownDistributor(pub);
  if (pubAsDist) {
    if (!dist) dist = pubAsDist;
    if (normVN(pubAsDist) === normVN("Wings Books")) {
      pub = "Kim Đồng";
    } else {
      pub = "";
    }
    fixed = true;
  }

  // Luật đặc biệt: Wings Books luôn thuộc NXB Kim Đồng
  if (normVN(dist) === normVN("Wings Books") && (!pub || normVN(pub) === normVN("Khác"))) {
    pub = "Kim Đồng";
    fixed = true;
  }

  // Kim Đồng / Trẻ tự xuất bản & phát hành -> không lặp tên vào distributor
  if (pub && dist && (normVN(pub) === normVN("Kim Đồng") || normVN(pub) === normVN("Trẻ")) && normVN(dist) === normVN(pub)) {
    dist = "";
    fixed = true;
  }

  const finalPub = pub ? findCanonicalPublisher(pub) : fallbackPub ? findCanonicalPublisher(fallbackPub) : "";
  const finalDist = dist ? findCanonicalDistributor(dist) : "";
  return { publisher: finalPub, distributor: finalDist, fixed };
}
// ============================
// ITP PERSISTENT STORAGE & BACKUP HEALTH (iOS SAFARI PWA)
// ============================
let _storagePersistedState = null;
async function requestPersistentStorageSafe() {
  try {
    if (navigator.storage && typeof navigator.storage.persisted === "function") {
      const already = await navigator.storage.persisted();
      if (already) {
        _storagePersistedState = true;
        return true;
      }
      if (typeof navigator.storage.persist === "function") {
        _storagePersistedState = Boolean(await navigator.storage.persist());
        return _storagePersistedState;
      }
    }
  } catch {}
  return Boolean(_storagePersistedState);
}
function isRunningStandalonePwa() {
  try {
    return Boolean(
      window.navigator.standalone === true ||
      (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches)
    );
  } catch {
    return false;
  }
}
async function getStorageHealthDetails() {
  let persisted = _storagePersistedState;
  let usage = 0;
  let quota = 0;
  try {
    if (navigator.storage?.persisted) {
      persisted = Boolean(await navigator.storage.persisted());
      _storagePersistedState = persisted;
    }
    if (navigator.storage?.estimate) {
      const est = await navigator.storage.estimate();
      usage = Number(est?.usage) || 0;
      quota = Number(est?.quota) || 0;
    }
  } catch {}
  return {
    persisted,
    usage,
    quota,
    isIosRegularTab: IS_IOS_SAFARI_ENV && !isRunningStandalonePwa(),
  };
}
function isBackupOverdue(days = 14) {
  const totalVols = (state?.series || []).reduce((a, s) => a + getAllSeriesVolumes(s).length, 0);
  if (totalVols < 20) return false;
  let ts = Number(state?.lastBackupTs) || 0;
  if (!ts && typeof state?.lastBackupAt === "string" && state.lastBackupAt) {
    const m = state.lastBackupAt.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    if (m) {
      const parsed = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1])).getTime();
      if (Number.isFinite(parsed)) ts = parsed;
    }
  }
  if (!ts) return true;
  return Date.now() - ts > days * 24 * 60 * 60 * 1000;
}
function getHiddenDefaultPublisherKeys() {
  return new Set(
    (Array.isArray(state?.hiddenDefaultPublishers) ? state.hiddenDefaultPublishers : [])
      .map((p) => normVN(p))
      .filter(Boolean)
  );
}
function getActiveDefaultPublishers() {
  const hidden = getHiddenDefaultPublisherKeys();
  return DEFAULT_PUBLISHERS.filter((p) => !hidden.has(normVN(p)));
}
function getCustomPublishers() {
  const out = [];
  const seen = new Set(getActiveDefaultPublishers().map((p) => normVN(p)));
  seen.add(normVN("Khác"));
  const add = (raw) => {
    const clean = String(raw || "").trim().replace(/\s+/g, " ");
    if (!clean) return;
    const k = normVN(clean);
    if (!k || seen.has(k)) return;
    seen.add(k);
    out.push(clean);
  };
  (Array.isArray(state?.customPublishers) ? state.customPublishers : []).forEach(add);
  (state?.series || []).forEach((s) => add(s?.publisher));
  (state?.giftGroups || []).forEach((g) => add(g?.publisher));
  (state?.pinned || []).forEach((p) => add(p?.publisher));
  return out;
}
function getAllPublishers() {
  const activeDefs = getActiveDefaultPublishers();
  const selfPubKey = normVN("Tự xuất bản");
  const mainDefs = activeDefs.filter((p) => normVN(p) !== selfPubKey);
  const hasSelfPub = activeDefs.some((p) => normVN(p) === selfPubKey);
  return [...mainDefs, ...getCustomPublishers(), ...(hasSelfPub ? ["Tự xuất bản"] : []), "Khác"];
}
function findCanonicalPublisher(raw) {
  const clean = String(raw || "").trim().replace(/\s+/g, " ");
  if (!clean) return "Khác";
  const k = normVN(clean);
  if (!k || k === normVN("Khác")) return "Khác";
  const all = getAllPublishers();
  const hit = all.find((p) => normVN(p) === k);
  return hit || clean;
}
function registerCustomPublisher(raw) {
  const clean = String(raw || "").trim().replace(/\s+/g, " ");
  if (!clean) return "Khác";
  const k = normVN(clean);
  if (!k || k === normVN("Khác")) return "Khác";
  const defHit = DEFAULT_PUBLISHERS.find((p) => normVN(p) === k);
  if (defHit) {
    state.hiddenDefaultPublishers = (Array.isArray(state.hiddenDefaultPublishers) ? state.hiddenDefaultPublishers : []).filter(
      (p) => normVN(p) !== k
    );
    return defHit;
  }
  state.customPublishers = Array.isArray(state.customPublishers) ? state.customPublishers : [];
  const exHit = state.customPublishers.find((p) => normVN(p) === k);
  if (exHit) return exHit;
  state.customPublishers.push(clean);
  return clean;
}
function countCustomPublisherUsage(name) {
  const k = normVN(name);
  if (!k) return 0;
  let cnt = 0;
  (state?.series || []).forEach((s) => { if (normVN(s?.publisher) === k) cnt++; });
  (state?.giftGroups || []).forEach((g) => { if (normVN(g?.publisher) === k) cnt++; });
  (state?.pinned || []).forEach((p) => { if (normVN(p?.publisher) === k) cnt++; });
  return cnt;
}
function removeCustomPublisher(name, reassignToFallback = true) {
  const k = normVN(name);
  if (!k || k === normVN("Khác")) return 0;
  state.customPublishers = (Array.isArray(state.customPublishers) ? state.customPublishers : []).filter(
    (p) => normVN(p) !== k
  );
  const defHit = DEFAULT_PUBLISHERS.find((p) => normVN(p) === k);
  if (defHit) {
    state.hiddenDefaultPublishers = Array.isArray(state.hiddenDefaultPublishers) ? state.hiddenDefaultPublishers : [];
    if (!state.hiddenDefaultPublishers.some((p) => normVN(p) === k)) {
      state.hiddenDefaultPublishers.push(defHit);
    }
  }
  let reassigned = 0;
  if (reassignToFallback) {
    (state?.series || []).forEach((s) => {
      if (normVN(s?.publisher) === k) { s.publisher = "Khác"; reassigned++; }
    });
    (state?.giftGroups || []).forEach((g) => {
      if (normVN(g?.publisher) === k) { g.publisher = "Khác"; reassigned++; }
    });
    (state?.pinned || []).forEach((p) => {
      if (normVN(p?.publisher) === k) { p.publisher = "Khác"; reassigned++; }
    });
  }
  if (state?.lastEntry && normVN(state.lastEntry.publisher) === k) {
    state.lastEntry.publisher = getSafeDefaultPublisher();
  }
  if (normVN(filters.bookPub) === k) filters.bookPub = "Tất cả";
  if (normVN(filters.merchPub) === k) filters.merchPub = "Tất cả";
  if (normVN(filters.newsPub) === k) filters.newsPub = "Tất cả";
  return reassigned;
}
function renameCustomPublisher(oldName, rawNewName) {
  const cleanNew = String(rawNewName || "").trim().replace(/\s+/g, " ");
  const oldK = normVN(oldName);
  const newK = normVN(cleanNew);
  if (!cleanNew || !newK || newK === normVN("Khác")) {
    return { ok: false, reason: "Tên NXB không hợp lệ." };
  }
  if (cleanNew === oldName) {
    return { ok: false, reason: "" };
  }

  state.customPublishers = Array.isArray(state.customPublishers) ? state.customPublishers : [];
  state.hiddenDefaultPublishers = Array.isArray(state.hiddenDefaultPublishers) ? state.hiddenDefaultPublishers : [];

  const activeAll = getAllPublishers().filter((p) => normVN(p) !== normVN("Khác"));
  const existingOther = oldK !== newK ? activeAll.find((p) => normVN(p) === newK) : null;
  const merged = Boolean(existingOther);
  const defOld = DEFAULT_PUBLISHERS.find((p) => normVN(p) === oldK);
  const defNew = DEFAULT_PUBLISHERS.find((p) => normVN(p) === newK);
  const targetName = merged ? existingOther : cleanNew;

  if (oldK === newK) {
    if (defOld) {
      if (targetName === defOld) {
        state.hiddenDefaultPublishers = state.hiddenDefaultPublishers.filter((p) => normVN(p) !== oldK);
        state.customPublishers = state.customPublishers.filter((p) => normVN(p) !== oldK);
      } else {
        if (!state.hiddenDefaultPublishers.some((p) => normVN(p) === oldK)) {
          state.hiddenDefaultPublishers.push(defOld);
        }
        const idx = state.customPublishers.findIndex((p) => normVN(p) === oldK);
        if (idx >= 0) state.customPublishers[idx] = targetName;
        else state.customPublishers.push(targetName);
      }
    } else {
      const idx = state.customPublishers.findIndex((p) => normVN(p) === oldK);
      if (idx >= 0) state.customPublishers[idx] = targetName;
      else state.customPublishers.push(targetName);
    }
  } else {
    if (defOld && !state.hiddenDefaultPublishers.some((p) => normVN(p) === oldK)) {
      state.hiddenDefaultPublishers.push(defOld);
    }
    const oldIdx = state.customPublishers.findIndex((p) => normVN(p) === oldK);
    if (merged) {
      state.customPublishers = state.customPublishers.filter((p) => normVN(p) !== oldK);
    } else if (defNew && targetName === defNew) {
      state.customPublishers = state.customPublishers.filter((p) => normVN(p) !== oldK);
      state.hiddenDefaultPublishers = state.hiddenDefaultPublishers.filter((p) => normVN(p) !== newK);
    } else {
      if (defNew && !state.hiddenDefaultPublishers.some((p) => normVN(p) === newK)) {
        state.hiddenDefaultPublishers.push(defNew);
      }
      if (oldIdx >= 0) state.customPublishers[oldIdx] = targetName;
      else state.customPublishers.push(targetName);
    }
  }

  let updated = 0;
  (state?.series || []).forEach((s) => {
    if (normVN(s?.publisher) === oldK) { s.publisher = targetName; updated++; }
  });
  (state?.giftGroups || []).forEach((g) => {
    if (normVN(g?.publisher) === oldK) { g.publisher = targetName; updated++; }
  });
  (state?.pinned || []).forEach((p) => {
    if (normVN(p?.publisher) === oldK) { p.publisher = targetName; updated++; }
  });
  if (state?.lastEntry && normVN(state.lastEntry.publisher) === oldK) {
    state.lastEntry.publisher = targetName;
  }
  if (normVN(filters.bookPub) === oldK) filters.bookPub = targetName;
  if (normVN(filters.merchPub) === oldK) filters.merchPub = targetName;
  if (normVN(filters.newsPub) === oldK) filters.newsPub = targetName;

  return { ok: true, targetName, merged, updated };
}
function getSafeDefaultPublisher() {
  const lp = state?.lastEntry?.publisher || "";
  const all = getAllPublishers();
  if (lp) {
    const hit = all.find((p) => normVN(p) === normVN(lp));
    if (hit) return hit;
  }
  return all.find((p) => normVN(p) === normVN("Kim Đồng")) || all[0] || "Khác";
}
function matchPublisherFilter(itemPub, activeFilterPub) {
  if (!activeFilterPub || activeFilterPub === "Tất cả") return true;
  const cleanItem = String(itemPub || "").trim();
  const known = getAllPublishers()
    .filter((p) => normVN(p) !== normVN("Khác"))
    .map((p) => normVN(p));
  if (activeFilterPub === "Khác") {
    return !cleanItem || normVN(cleanItem) === normVN("Khác") || !known.includes(normVN(cleanItem));
  }
  return normVN(cleanItem) === normVN(activeFilterPub);
}
function renderPublisherFilterChips() {
  const pubs = getAllPublishers();
  const configs = [
    { id: "bookPubChips", filterKey: "bookPub" },
    { id: "merchPubChips", filterKey: "merchPub" },
    { id: "newsPubChips", filterKey: "newsPub" },
  ];
  configs.forEach(({ id, filterKey }) => {
    const row = document.getElementById(id);
    if (!row) return;
    let cur = filters[filterKey] || "Tất cả";
    if (cur !== "Tất cả" && !pubs.some((p) => normVN(p) === normVN(cur))) {
      cur = "Tất cả";
      filters[filterKey] = "Tất cả";
    }
    row.innerHTML =
      `<button class="chip ${cur === "Tất cả" ? "active" : ""}" data-pub="Tất cả">Mọi NXB</button>` +
      pubs
        .map(
          (p) =>
            `<button class="chip ${normVN(cur) === normVN(p) ? "active" : ""}" data-pub="${esc(p)}">${esc(p)}</button>`
        )
        .join("");
  });
}
function buildPublisherOptionsHtml(selectedPub = null, includeCustomOpt = true) {
  const pubs = getAllPublishers();
  const canon = findCanonicalPublisher(selectedPub ?? getSafeDefaultPublisher());
  const list = pubs.some((p) => normVN(p) === normVN(canon)) ? pubs : [...pubs.slice(0, -1), canon, "Khác"];
  return (
    list
      .map((p) => `<option value="${esc(p)}" ${normVN(p) === normVN(canon) ? "selected" : ""}>${esc(p)}</option>`)
      .join("") +
    (includeCustomOpt ? `<option value="__custom__">+ Tự nhập NXB mới...</option>` : "")
  );
}
function renderPublisherSelectFieldHtml({ name = "publisher", id = "", selected = null } = {}) {
  const idAttr = id ? ` id="${esc(id)}"` : "";
  const nameAttr = name ? ` name="${esc(name)}"` : "";
  return `
    <div class="pub-select-wrap" data-pub-wrap>
      <select${nameAttr}${idAttr} data-pub-select>
        ${buildPublisherOptionsHtml(selected, true)}
      </select>
      <div class="pub-custom-row" data-pub-custom-row style="display:none;">
        <input type="text" class="pub-custom-input" data-pub-custom-input placeholder="Tên NXB (VD: Skybooks, Amak, Wings...)" />
        <button type="button" class="btn btn-sm btn-primary pub-custom-add-btn" data-pub-custom-add>Thêm</button>
      </div>
    </div>`;
}
function wirePublisherSelectField(rootEl, onChangeCb = null) {
  if (!rootEl) return;
  const wraps = rootEl.matches?.("[data-pub-wrap]") ? [rootEl] : [...rootEl.querySelectorAll("[data-pub-wrap]")];
  wraps.forEach((wrap) => {
    const sel = wrap.querySelector("[data-pub-select]");
    const row = wrap.querySelector("[data-pub-custom-row]");
    const inp = wrap.querySelector("[data-pub-custom-input]");
    const addBtn = wrap.querySelector("[data-pub-custom-add]");
    const parentField = wrap.closest(".field");
    if (!sel || !row || !inp) return;

    const setExpanded = (on) => {
      row.style.display = on ? "flex" : "none";
      if (parentField) parentField.classList.toggle("is-pub-expanding", on);
    };

    const commitNewPub = (showNotice = true) => {
      const raw = (inp.value || "").trim().replace(/\s+/g, " ");
      if (!raw) {
        if (showNotice) {
          SFX.error();
          showToast("Hãy nhập tên NXB trước nhé.");
          inp.focus();
        }
        return null;
      }
      const saved = registerCustomPublisher(raw);
      inp.value = "";
      sel.innerHTML = buildPublisherOptionsHtml(saved, true);
      sel.value = saved;
      setExpanded(false);
      saveState();
      renderPublisherFilterChips();
      if (showNotice) {
        SFX.pop();
        showToast(`Đã thêm NXB "${saved}" — chọn được ở mọi mục!`);
      }
      if (typeof onChangeCb === "function") onChangeCb(saved);
      return saved;
    };

    sel.addEventListener("change", () => {
      if (sel.value === "__custom__") {
        setExpanded(true);
        setTimeout(() => inp.focus(), 20);
      } else {
        setExpanded(false);
        if (typeof onChangeCb === "function") onChangeCb(sel.value);
      }
    });

    if (addBtn) {
      addBtn.addEventListener("click", () => commitNewPub(true));
    }
    inp.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        commitNewPub(true);
      }
    });
  });
}
function setPublisherSelectValue(selEl, rawPub) {
  if (!selEl) return;
  const canon = findCanonicalPublisher(rawPub);
  selEl.innerHTML = buildPublisherOptionsHtml(canon, true);
  selEl.value = canon;
  const wrap = selEl.closest("[data-pub-wrap]");
  const row = wrap?.querySelector("[data-pub-custom-row]");
  const parentField = wrap?.closest(".field");
  if (row) row.style.display = "none";
  if (parentField) parentField.classList.remove("is-pub-expanding");
}
function resolvePublisherSelectValue(selOrWrap, fallback = "Khác") {
  const wrap = selOrWrap?.matches?.("[data-pub-wrap]") ? selOrWrap : selOrWrap?.closest?.("[data-pub-wrap]");
  const sel = wrap ? wrap.querySelector("[data-pub-select]") : selOrWrap;
  if (!sel) return fallback;
  if (sel.value === "__custom__") {
    const inp = wrap?.querySelector("[data-pub-custom-input]");
    const raw = (inp?.value || "").trim().replace(/\s+/g, " ");
    if (!raw) return fallback;
    const saved = registerCustomPublisher(raw);
    sel.innerHTML = buildPublisherOptionsHtml(saved, true);
    sel.value = saved;
    const row = wrap?.querySelector("[data-pub-custom-row]");
    const parentField = wrap?.closest(".field");
    if (row) row.style.display = "none";
    if (parentField) parentField.classList.remove("is-pub-expanding");
    renderPublisherFilterChips();
    return saved;
  }
  const chosen = String(sel.value || "").trim();
  if (!chosen) return fallback;
  const saved = registerCustomPublisher(chosen);
  renderPublisherFilterChips();
  return saved;
}
const DEFAULT_DISTRIBUTORS = [];
function getCustomDistributors() {
  const out = [];
  const seen = new Set();
  const add = (raw) => {
    const clean = String(raw || "").trim().replace(/\s+/g, " ");
    if (!clean) return;
    const k = normVN(clean);
    if (!k || seen.has(k)) return;
    seen.add(k);
    out.push(clean);
  };
  (Array.isArray(state?.customDistributors) ? state.customDistributors : []).forEach(add);
  (state?.series || []).forEach((s) => add(s?.distributor));
  return out;
}
function getAllDistributors() {
  return getCustomDistributors();
}
function findCanonicalDistributor(raw) {
  const clean = String(raw || "").trim().replace(/\s+/g, " ");
  if (!clean) return "";
  const k = normVN(clean);
  if (!k) return "";
  const hit = getAllDistributors().find((d) => normVN(d) === k);
  return hit || clean;
}
function registerCustomDistributor(raw) {
  const clean = String(raw || "").trim().replace(/\s+/g, " ");
  if (!clean) return "";
  const k = normVN(clean);
  if (!k) return "";
  state.customDistributors = Array.isArray(state.customDistributors) ? state.customDistributors : [];
  const exHit = state.customDistributors.find((d) => normVN(d) === k);
  if (exHit) return exHit;
  state.customDistributors.push(clean);
  return clean;
}
function countCustomDistributorUsage(name) {
  const k = normVN(name);
  if (!k) return 0;
  let cnt = 0;
  (state?.series || []).forEach((s) => { if (normVN(s?.distributor) === k) cnt++; });
  return cnt;
}
function removeCustomDistributor(name, clearOnSeries = true) {
  const k = normVN(name);
  if (!k) return 0;
  state.customDistributors = (Array.isArray(state.customDistributors) ? state.customDistributors : []).filter(
    (d) => normVN(d) !== k
  );
  let cleared = 0;
  if (clearOnSeries) {
    (state?.series || []).forEach((s) => {
      if (normVN(s?.distributor) === k) {
        s.distributor = "";
        if (s.spineLabelMode === "dist") s.spineLabelMode = "pub";
        cleared++;
      }
    });
  }
  return cleared;
}
function renameCustomDistributor(oldName, rawNewName) {
  const cleanNew = String(rawNewName || "").trim().replace(/\s+/g, " ");
  const oldK = normVN(oldName);
  const newK = normVN(cleanNew);
  if (!cleanNew || !newK) {
    return { ok: false, reason: "Tên nhà phát hành không hợp lệ." };
  }
  if (cleanNew === oldName) {
    return { ok: false, reason: "" };
  }

  state.customDistributors = Array.isArray(state.customDistributors) ? state.customDistributors : [];
  const allDists = getCustomDistributors();
  const existingOther = oldK !== newK ? allDists.find((d) => normVN(d) === newK) : null;
  const merged = Boolean(existingOther);
  const targetName = merged ? existingOther : cleanNew;

  const oldIdx = state.customDistributors.findIndex((d) => normVN(d) === oldK);
  if (merged) {
    state.customDistributors = state.customDistributors.filter((d) => normVN(d) !== oldK);
    if (!state.customDistributors.some((d) => normVN(d) === newK)) {
      state.customDistributors.push(targetName);
    }
  } else if (oldIdx >= 0) {
    state.customDistributors[oldIdx] = targetName;
  } else {
    state.customDistributors.push(targetName);
  }

  let updated = 0;
  (state?.series || []).forEach((s) => {
    if (normVN(s?.distributor) === oldK) {
      s.distributor = targetName;
      updated++;
    }
  });
  return { ok: true, targetName, merged, updated };
}
function buildDistributorOptionsHtml(selectedDist = "", includeCustomOpt = true) {
  const dists = getAllDistributors();
  const canon = findCanonicalDistributor(selectedDist);
  const list = canon && !dists.some((d) => normVN(d) === normVN(canon)) ? [...dists, canon] : dists;
  return (
    `<option value="" ${!canon ? "selected" : ""}>Không / Tự phát hành</option>` +
    list
      .map((d) => `<option value="${esc(d)}" ${canon && normVN(d) === normVN(canon) ? "selected" : ""}>${esc(d)}</option>`)
      .join("") +
    (includeCustomOpt ? `<option value="__custom__">+ Tự nhập NPH mới...</option>` : "")
  );
}
function renderDistributorSelectFieldHtml({ name = "distributor", id = "", selected = "" } = {}) {
  const idAttr = id ? ` id="${esc(id)}"` : "";
  const nameAttr = name ? ` name="${esc(name)}"` : "";
  return `
    <div class="pub-select-wrap" data-dist-wrap>
      <select${nameAttr}${idAttr} data-dist-select>
        ${buildDistributorOptionsHtml(selected, true)}
      </select>
      <div class="pub-custom-row" data-dist-custom-row style="display:none;">
        <input type="text" class="pub-custom-input" data-dist-custom-input placeholder="Tên nhà phát hành (VD: Mori, Nhã Nam, Amak...)" />
        <button type="button" class="btn btn-sm btn-primary pub-custom-add-btn" data-dist-custom-add>Thêm</button>
      </div>
    </div>`;
}
function wireDistributorSelectField(rootEl, onChangeCb = null) {
  if (!rootEl) return;
  const wraps = rootEl.matches?.("[data-dist-wrap]") ? [rootEl] : [...rootEl.querySelectorAll("[data-dist-wrap]")];
  wraps.forEach((wrap) => {
    const sel = wrap.querySelector("[data-dist-select]");
    const row = wrap.querySelector("[data-dist-custom-row]");
    const inp = wrap.querySelector("[data-dist-custom-input]");
    const addBtn = wrap.querySelector("[data-dist-custom-add]");
    const parentField = wrap.closest(".field");
    if (!sel || !row || !inp) return;

    const setExpanded = (on) => {
      row.style.display = on ? "flex" : "none";
      if (parentField) parentField.classList.toggle("is-pub-expanding", on);
    };

    const commitNewDist = (showNotice = true) => {
      const raw = (inp.value || "").trim().replace(/\s+/g, " ");
      if (!raw) {
        if (showNotice) {
          SFX.error();
          showToast("Hãy nhập tên nhà phát hành trước nhé.");
          inp.focus();
        }
        return "";
      }
      const saved = registerCustomDistributor(raw);
      inp.value = "";
      sel.innerHTML = buildDistributorOptionsHtml(saved, true);
      sel.value = saved;
      setExpanded(false);
      saveState();
      if (showNotice) {
        SFX.pop();
        showToast(`Đã thêm nhà phát hành "${saved}"!`);
      }
      if (typeof onChangeCb === "function") onChangeCb(saved);
      return saved;
    };

    sel.addEventListener("change", () => {
      if (sel.value === "__custom__") {
        setExpanded(true);
        setTimeout(() => inp.focus(), 20);
      } else {
        setExpanded(false);
        if (typeof onChangeCb === "function") onChangeCb(sel.value);
      }
    });

    if (addBtn) {
      addBtn.addEventListener("click", () => commitNewDist(true));
    }
    inp.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        commitNewDist(true);
      }
    });
  });
}
function resolveDistributorSelectValue(selOrWrap) {
  const wrap = selOrWrap?.matches?.("[data-dist-wrap]") ? selOrWrap : selOrWrap?.closest?.("[data-dist-wrap]");
  const sel = wrap ? wrap.querySelector("[data-dist-select]") : selOrWrap;
  if (!sel) return "";
  if (sel.value === "__custom__") {
    const inp = wrap?.querySelector("[data-dist-custom-input]");
    const raw = (inp?.value || "").trim().replace(/\s+/g, " ");
    if (!raw) return "";
    const saved = registerCustomDistributor(raw);
    sel.innerHTML = buildDistributorOptionsHtml(saved, true);
    sel.value = saved;
    const row = wrap?.querySelector("[data-dist-custom-row]");
    const parentField = wrap?.closest(".field");
    if (row) row.style.display = "none";
    if (parentField) parentField.classList.remove("is-pub-expanding");
    return saved;
  }
  const chosen = String(sel.value || "").trim();
  if (!chosen) return "";
  return registerCustomDistributor(chosen);
}
const DEFAULT_BOOK_CATEGORIES = ["Truyện", "Văn học", "Kiến thức"];
function getBookCategories() {
  const out = [];
  const seen = new Set();
  const src = Array.isArray(state?.bookCategories) && state.bookCategories.length
    ? state.bookCategories
    : DEFAULT_BOOK_CATEGORIES;
  src.forEach((raw) => {
    const clean = String(raw || "").trim().replace(/\s+/g, " ");
    const k = normVN(clean);
    if (!clean || !k || k === normVN("Tất cả") || k === "all" || seen.has(k)) return;
    seen.add(k);
    out.push(clean);
  });
  return out.length ? out : [...DEFAULT_BOOK_CATEGORIES];
}
function findCanonicalBookCategory(raw, fallback = null) {
  const cats = getBookCategories();
  const clean = String(raw || "").trim().replace(/\s+/g, " ");
  if (clean) {
    const k = normVN(clean);
    const hit = cats.find((c) => normVN(c) === k);
    if (hit) return hit;
  }
  if (fallback) {
    const fk = normVN(fallback);
    const fhit = cats.find((c) => normVN(c) === fk);
    if (fhit) return fhit;
  }
  return cats[0] || "Truyện";
}
function registerCustomBookCategory(raw) {
  const clean = String(raw || "").trim().replace(/\s+/g, " ");
  const k = normVN(clean);
  if (!clean || !k || k === normVN("Tất cả") || k === "all") return getBookCategories()[0];
  state.bookCategories = getBookCategories();
  const hit = state.bookCategories.find((c) => normVN(c) === k);
  if (hit) return hit;
  state.bookCategories.push(clean);
  renderBookGroupSwitch();
  return clean;
}
function countBookCategoryUsage(name) {
  const k = normVN(name);
  if (!k) return 0;
  let cnt = 0;
  (state?.series || []).forEach((s) => { if (normVN(s?.category) === k) cnt++; });
  return cnt;
}
function renameBookCategory(oldName, rawNewName) {
  const cleanNew = String(rawNewName || "").trim().replace(/\s+/g, " ");
  const oldK = normVN(oldName);
  const newK = normVN(cleanNew);
  if (!cleanNew || !newK || newK === normVN("Tất cả") || newK === "all") return { ok: false, reason: "Tên danh mục không hợp lệ." };
  state.bookCategories = getBookCategories();
  const oldIdx = state.bookCategories.findIndex((c) => normVN(c) === oldK);
  if (oldIdx === -1) return { ok: false, reason: "Không tìm thấy danh mục cũ." };
  const existingIdx = state.bookCategories.findIndex((c, i) => i !== oldIdx && normVN(c) === newK);
  const targetName = existingIdx >= 0 ? state.bookCategories[existingIdx] : cleanNew;
  if (existingIdx >= 0) {
    state.bookCategories.splice(oldIdx, 1);
  } else {
    state.bookCategories[oldIdx] = cleanNew;
  }
  (state.series || []).forEach((s) => {
    if (normVN(s?.category) === oldK) s.category = targetName;
  });
  if (state.lastEntry && normVN(state.lastEntry.category) === oldK) {
    state.lastEntry.category = targetName;
  }
  if (filters.bookGroup !== "all" && normVN(filters.bookGroup) === oldK) {
    filters.bookGroup = targetName;
  }
  renderBookGroupSwitch();
  return { ok: true, targetName, merged: existingIdx >= 0 };
}
function removeBookCategory(name) {
  state.bookCategories = getBookCategories();
  if (state.bookCategories.length <= 1) return { ok: false, reassigned: 0 };
  const k = normVN(name);
  const nextCats = state.bookCategories.filter((c) => normVN(c) !== k);
  if (nextCats.length === state.bookCategories.length) return { ok: false, reassigned: 0 };
  const fallback = nextCats[0];
  state.bookCategories = nextCats;
  let reassigned = 0;
  (state.series || []).forEach((s) => {
    if (normVN(s?.category) === k) { s.category = fallback; reassigned++; }
  });
  if (state.lastEntry && normVN(state.lastEntry.category) === k) {
    state.lastEntry.category = fallback;
  }
  if (filters.bookGroup !== "all" && normVN(filters.bookGroup) === k) {
    filters.bookGroup = "all";
  }
  renderBookGroupSwitch();
  return { ok: true, reassigned, fallback };
}
function moveBookCategory(idx, delta) {
  state.bookCategories = getBookCategories();
  const to = idx + delta;
  if (idx < 0 || idx >= state.bookCategories.length || to < 0 || to >= state.bookCategories.length) return false;
  const tmp = state.bookCategories[idx];
  state.bookCategories[idx] = state.bookCategories[to];
  state.bookCategories[to] = tmp;
  renderBookGroupSwitch();
  return true;
}
function renderBookGroupSwitch() {
  const sw = document.getElementById("bookGroupSwitch");
  if (!sw) return;
  const cats = getBookCategories();
  if (filters.bookGroup !== "all") {
    const hit = cats.find((c) => normVN(c) === normVN(filters.bookGroup));
    filters.bookGroup = hit || "all";
  }
  const totalCols = cats.length + 1;
  sw.style.setProperty("--grp-cols", String(totalCols));
  sw.classList.toggle("is-compact", totalCols >= 5);
  sw.innerHTML =
    `<button type="button" class="${filters.bookGroup === "all" ? "active" : ""}" data-group="all">Tất cả</button>` +
    cats
      .map(
        (c) =>
          `<button type="button" class="${normVN(filters.bookGroup) === normVN(c) ? "active" : ""}" data-group="${esc(c)}" title="${esc(c)}">${esc(c)}</button>`
      )
      .join("");
  if (typeof rebuildGroupCenterCache === "function") rebuildGroupCenterCache();
  if (typeof nori !== "undefined" && typeof getGroupCenterX === "function") {
    nori.activeGroup = filters.bookGroup;
    nori.targetX = getGroupCenterX(filters.bookGroup);
    if (nori.state === "idle" || nori.state === "sleep") {
      nori.x = nori.targetX;
    }
  }
}
function buildBookCategoryOptionsHtml(selectedCat = "", includeCustomOpt = true) {
  const cats = getBookCategories();
  const canon = findCanonicalBookCategory(selectedCat);
  return (
    cats
      .map((c) => `<option value="${esc(c)}" ${normVN(c) === normVN(canon) ? "selected" : ""}>${esc(c)}</option>`)
      .join("") +
    (includeCustomOpt ? `<option value="__custom__">+ Tự nhập danh mục mới...</option>` : "")
  );
}
function renderBookCategorySelectFieldHtml({ name = "category", id = "", selected = "" } = {}) {
  const idAttr = id ? ` id="${esc(id)}"` : "";
  const nameAttr = name ? ` name="${esc(name)}"` : "";
  return `
    <div class="pub-select-wrap" data-cat-wrap>
      <select${nameAttr}${idAttr} data-cat-select>
        ${buildBookCategoryOptionsHtml(selected, true)}
      </select>
      <div class="pub-custom-row" data-cat-custom-row style="display:none;">
        <input type="text" class="pub-custom-input" data-cat-custom-input placeholder="Tên ngăn (VD: Fiction, Light Novel, Tâm lý...)" />
        <button type="button" class="btn btn-sm btn-primary pub-custom-add-btn" data-cat-custom-add>Thêm</button>
      </div>
    </div>`;
}
function wireBookCategorySelectField(rootEl, onChangeCb = null) {
  if (!rootEl) return;
  const wraps = rootEl.matches?.("[data-cat-wrap]") ? [rootEl] : [...rootEl.querySelectorAll("[data-cat-wrap]")];
  wraps.forEach((wrap) => {
    const sel = wrap.querySelector("[data-cat-select]");
    const row = wrap.querySelector("[data-cat-custom-row]");
    const inp = wrap.querySelector("[data-cat-custom-input]");
    const addBtn = wrap.querySelector("[data-cat-custom-add]");
    const parentField = wrap.closest(".field");
    if (!sel || !row || !inp) return;

    const setExpanded = (on) => {
      row.style.display = on ? "flex" : "none";
      if (parentField) parentField.classList.toggle("is-pub-expanding", on);
    };

    const commitNewCat = (showNotice = true) => {
      const raw = (inp.value || "").trim().replace(/\s+/g, " ");
      const k = normVN(raw);
      if (!raw || !k || k === normVN("Tất cả") || k === "all") {
        if (showNotice) {
          SFX.error();
          showToast("Hãy nhập tên danh mục hợp lệ trước nhé.");
          inp.focus();
        }
        return null;
      }
      const saved = registerCustomBookCategory(raw);
      inp.value = "";
      sel.innerHTML = buildBookCategoryOptionsHtml(saved, true);
      sel.value = saved;
      setExpanded(false);
      saveState();
      if (showNotice) {
        SFX.pop();
        showToast(`Đã thêm ngăn "${saved}" lên thanh đầu trang!`);
      }
      if (typeof onChangeCb === "function") onChangeCb(saved);
      return saved;
    };

    sel.addEventListener("change", () => {
      if (sel.value === "__custom__") {
        setExpanded(true);
        setTimeout(() => inp.focus(), 20);
      } else {
        setExpanded(false);
        if (typeof onChangeCb === "function") onChangeCb(sel.value);
      }
    });

    if (addBtn) {
      addBtn.addEventListener("click", () => commitNewCat(true));
    }
    inp.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        commitNewCat(true);
      }
    });
  });
}
function resolveBookCategorySelectValue(selOrWrap) {
  const wrap = selOrWrap?.matches?.("[data-cat-wrap]") ? selOrWrap : selOrWrap?.closest?.("[data-cat-wrap]");
  const sel = wrap ? wrap.querySelector("[data-cat-select]") : selOrWrap;
  if (!sel) return getBookCategories()[0];
  if (sel.value === "__custom__") {
    const inp = wrap?.querySelector("[data-cat-custom-input]");
    const raw = (inp?.value || "").trim().replace(/\s+/g, " ");
    const k = normVN(raw);
    if (!raw || !k || k === normVN("Tất cả") || k === "all") return getBookCategories()[0];
    const saved = registerCustomBookCategory(raw);
    sel.innerHTML = buildBookCategoryOptionsHtml(saved, true);
    sel.value = saved;
    const row = wrap?.querySelector("[data-cat-custom-row]");
    const parentField = wrap?.closest(".field");
    if (row) row.style.display = "none";
    if (parentField) parentField.classList.remove("is-pub-expanding");
    return saved;
  }
  return findCanonicalBookCategory(sel.value);
}
function pubColorVar(pub) {
  if (pub === "Trẻ") return "var(--pub-tre)";
  if (pub === "Kim Đồng") return "var(--pub-kim)";
  if (pub === "IPM") return "var(--pub-ipm)";
  if (pub === "Nhã Nam") return "var(--pub-nn)";
  return "var(--pub-other)";
}
function typeLabel(t) {
  const map = { new: "Truyện mới", reprint: "Tái bản", gift: "Quà / ĐB", fes: "Fes" };
  return map[t] || "Tin mới";
}
function typeTagClass(t) {
  if (t === "reprint") return "tag-forest";
  if (t === "gift") return "tag-amber";
  if (t === "fes") return "tag-accent";
  return "";
}
/* ===== ui-fx.js ===== */

// ============================
// HỆ THỐNG HOÀN TÁC (UNDO) TIẾT KIỆM RAM CHO IPHONE
// ============================
const MAX_UNDO_STEPS = 25;
const UNDO_BTN_DURATION_MS = 5000;
const undoStack = [];
const undoImageBank = {};
 // Giữ mỗi ảnh duy nhất 1 lần trong RAM để hoàn tác xoá nhầm ảnh/bộ
let undoHideTimer = null;
function hideUndoBtn() {
  const btn = document.getElementById("undoBtn");
  if (btn) btn.classList.remove("undo-visible");
  clearTimeout(undoHideTimer);
  undoHideTimer = null;
}
function flashUndoBtnFor5s() {
  const btn = document.getElementById("undoBtn");
  const lbl = document.getElementById("undoBtnLabel");
  if (!btn) return;
  const count = undoStack.length;
  if (count === 0) {
    hideUndoBtn();
    return;
  }
  if (lbl) lbl.textContent = "Hoàn tác";
  btn.title = `Hoàn tác: ${undoStack[count - 1].label}`;
  btn.classList.add("undo-visible");
  if (isRichFx()) {
    btn.classList.remove("undo-wiggle");
    void btn.offsetWidth;
    btn.classList.add("undo-wiggle");
  }
  clearTimeout(undoHideTimer);
  undoHideTimer = setTimeout(hideUndoBtn, UNDO_BTN_DURATION_MS);
}
function updateUndoBtnUI() {
  if (undoStack.length === 0) hideUndoBtn();
}
function pruneUndoImageBank(keepCurrentOnly = false) {
  const keepImg = collectImgKeysFromState(state);
  if (!keepCurrentOnly) {
    undoStack.forEach((e) => {
      const ks = e.imgKeys || collectImgKeysFromState(e.snap);
      ks.forEach((k) => keepImg.add(k));
    });
  }
  Object.keys(undoImageBank).forEach((k) => {
    if (!keepImg.has(k)) delete undoImageBank[k];
  });
}
function pushUndo(label) {
  if (!appReady) return;
  compactImagesInState(state);
  const pool = state.images || {};
  for (const k in pool) {
    if (pool[k] && !savedIdbImgKeys.has(k) && !undoImageBank[k]) undoImageBank[k] = pool[k];
  }
  const lightSnap = structuredClone({ ...state, images: {} });
  const imgKeys = collectImgKeysFromState(lightSnap);
  undoStack.push({ label: label || "thao tác vừa rồi", snap: lightSnap, imgKeys });
  if (undoStack.length > MAX_UNDO_STEPS) undoStack.shift();
  pruneUndoImageBank();
  flashUndoBtnFor5s();
}
function collectImgKeysFromState(obj) {
  return collectReferencedImgKeys(obj);
}
function performUndo(opts = {}) {
  if (!undoStack.length) {
    hideUndoBtn();
    showToast("Không còn bước nào để hoàn tác.");
    return false;
  }
  const entry = undoStack.pop();
  const restored = structuredClone(entry.snap);
  const neededKeys = collectImgKeysFromState(restored);
  const rebuiltPool = {};
  neededKeys.forEach((k) => {
    if (undoImageBank[k]) rebuiltPool[k] = undoImageBank[k];
    else if (state.images && state.images[k]) rebuiltPool[k] = state.images[k];
  });
  restored.images = rebuiltPool;
  state = keepDevicePrefs(keepLocalSecrets(migrateStateData(restored)));
  pruneUndoImageBank();
  stateRevision++;
  saveState();
  applyTheme();
  applyFxLevel();
  applyCatVisibility();
  renderAll();
  if (!opts || !opts.skipClose) closeModal();
  ensureImgKeysLoaded(collectTopLevelImgKeys(state)).then((n) => {
    if (n > 0) renderAll();
  });
  if (undoStack.length > 0) flashUndoBtnFor5s();
  else hideUndoBtn();
  SFX.undo();
  showToast(`Đã hoàn tác: ${entry.label}`);
  return true;
}
// Toast thông minh: nút "Hoàn tác" hiện đúng 5 giây cùng nhịp với nút trên header
let toastTimer = null;
function showToast(msg, opts = {}) {
  const el = document.getElementById("toast");
  if (!el) return;
  const undoable = Boolean(opts && opts.undoable && undoStack.length > 0);
  const duration = opts.duration || (undoable ? UNDO_BTN_DURATION_MS : 2600);
  el.innerHTML = `<span>${esc(msg)}</span>${
    undoable ? `<button type="button" class="toast-undo-btn" id="toastUndoAction">Hoàn tác</button>` : ""
  }`;
  if (undoable) {
    const ub = el.querySelector("#toastUndoAction");
    if (ub) {
      ub.addEventListener("click", (e) => {
        e.stopPropagation();
        clearTimeout(toastTimer);
        el.classList.remove("show");
        performUndo();
      });
    }
  }
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), duration);
}
// ============================
// HIỆU ỨNG BẤM NÚT RÕ RÀNG TRÊN IPHONE (PRESS + RIPPLE)
// ============================
const PRESS_SELECTOR =
  ".btn, .icon-btn, .cat-mgr-btn, .chip, .preset-chip, .ck-btn, .missing-chip, .vol-pick-chip, .vol-pick-tag, .vol-pick-mini-btn, .status-cycle, .tab-btn, .seg button, .scope-switch button, .scope-switch-3 button, .scope-switch-4 button, .section-card, .book-card, .book-row, .vol-card, .vol-compact-cell, .gift-group-card";
const RIPPLE_SELECTOR =
  ".btn, .icon-btn, .cat-mgr-btn, .chip, .preset-chip, .ck-btn, .missing-chip, .vol-pick-chip, .vol-pick-tag, .vol-pick-mini-btn, .status-cycle, .seg button, .scope-switch button, .scope-switch-3 button, .scope-switch-4 button";
let activePressedEl = null;
function releasePressedEl(immediate = false) {
  if (!activePressedEl) return;
  const el = activePressedEl;
  activePressedEl = null;
  clearTimeout(el._pressT);
  if (immediate === true) {
    el.classList.remove("is-pressed");
    return;
  }
  el._pressT = setTimeout(() => el.classList.remove("is-pressed"), 65);
}
document.addEventListener(
  "pointerdown",
  (e) => {
    const target = e.target && e.target.closest ? e.target.closest(PRESS_SELECTOR) : null;
    if (!target || target.disabled) return;

    // Chỉ mở khoá AudioContext im lặng trên iOS (KHÔNG phát tiếng ở pointerdown để lúc cuộn trang không bị kêu bừa!)
    ensureAudioCtx();

    // Không gắn class .is-pressed / timer 90ms lên thanh ngăn kệ dưới chân Nori để tránh repaint giữa lúc mèo xuất phát!
    if (target.closest("#bookGroupSwitch")) return;

    if (activePressedEl && activePressedEl !== target) {
      clearTimeout(activePressedEl._pressT);
      activePressedEl.classList.remove("is-pressed");
    }
    clearTimeout(target._pressT);
    activePressedEl = target;
    target.classList.add("is-pressed");

    // Kích hoạt tia sáng / cầu vồng qua rAF để tránh forced synchronous reflow ngay lúc chạm
    const sheenTarget = target.matches(".book-card, .vol-card")
      ? target.querySelector(".book-cover, .vol-card-media")
      : (e.target && e.target.closest ? e.target.closest(".flip3d-front.is-holo") : null);
    if (sheenTarget && isRichFx()) {
      sheenTarget.classList.remove("sheen-flash");
      clearTimeout(sheenTarget._sheenT);
      requestAnimationFrame(() => {
        if (!sheenTarget.isConnected) return;
        sheenTarget.classList.add("sheen-flash");
        sheenTarget._sheenT = setTimeout(() => sheenTarget.classList.remove("sheen-flash"), 720);
      });
    }

    // Hiệu ứng gợn sóng nhẹ cho các nút bấm (đẩy sang rAF để không khựng pointerdown trên iOS)
    if (target.matches(RIPPLE_SELECTOR) && !target.closest("#bookGroupSwitch")) {
      const cx = e.clientX;
      const cy = e.clientY;
      requestAnimationFrame(() => {
        if (!target.isConnected) return;
        const rect = target.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const size = Math.max(rect.width, rect.height);
        const ripple = document.createElement("span");
        ripple.className = "tap-ripple";
        ripple.style.width = size + "px";
        ripple.style.height = size + "px";
        ripple.style.left = cx - rect.left - size / 2 + "px";
        ripple.style.top = cy - rect.top - size / 2 + "px";
        target.appendChild(ripple);
        setTimeout(() => ripple.remove(), 380);
      });
    }
  },
  { passive: true }
);
document.addEventListener("pointerup", () => releasePressedEl(false), { passive: true });
document.addEventListener("pointercancel", () => releasePressedEl(true), { passive: true });
document.addEventListener("touchcancel", () => releasePressedEl(true), { passive: true });
window.addEventListener("blur", () => releasePressedEl(true));
// Phát tiếng trên sự kiện CLICK thật (đảm bảo cuộn trang 100% im lặng + không chồng 2 tiếng!)
const FILTER_CLICK_SEL =
  ".chip, .preset-chip, .ck-btn, .missing-chip, .vol-pick-chip, .vol-pick-tag, .vol-pick-mini-btn, .seg button, .scope-switch button, .scope-switch-3 button, .scope-switch-4 button";
const BACK_CLICK_SEL =
  "#backToSeriesBtn, #backFromSecFormBtn, #backSecBtn, #backBulkBtn, #lbDoneBtn, #backGiftGroupBtn, #appDialogCancelBtn, #cancelSeriesBtn, #cancelBatchBtn, #cancelPinBtn, #qiCancel, #cancelGgBtn";
const SILENT_FALLBACK_SEL =
  "#themeBtn, #ambientQuickBtn, #undoBtn, #modalCloseBtn, .status-cycle, .tab-btn, .shelf-book-group, #bookGroupSwitch button, [data-sndval], [data-amb], .shelf-decor-prop";
document.addEventListener("click", (e) => {
  // Nếu nút vừa bấm đã tự phát tiếng chuyên biệt (mở sách, rút kệ, lưu, xoá, đóng, chuyển tab...) -> bỏ qua không phát chồng!
  if (performance.now() - lastSfxAt < 110) return;
  const target = e.target && e.target.closest ? e.target.closest(PRESS_SELECTOR) : null;
  if (!target || target.disabled) return;
  if (target.matches(SILENT_FALLBACK_SEL)) return;

  if (target.matches(BACK_CLICK_SEL)) {
    SFX.close();
  } else if (target.matches(FILTER_CLICK_SEL)) {
    SFX.filter();
  } else if (target.matches(".btn, .icon-btn, .cat-mgr-btn")) {
    SFX.tap();
  }
});
