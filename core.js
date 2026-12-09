/* core.js — Lưu trữ IndexedDB, SFX, Hiệu ứng UI, Cắt ảnh */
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
  bookView: "grid",
  shelfShowTitleOnCover: true,
  merchView: "list", // "list" | "gallery"
  volView: "cards", // "cards" | "compact"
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
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, w, h);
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
  (obj?.pinned || []).forEach((p) => add(p.image));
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
      imgByteSizeMap.set(key, val.length);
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
      pinned: (snapshot.pinned || []).map((p) => ({ ...p, image: "" })),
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
  try {
    const u = new URL(s, location.origin);
    if (u.protocol === "http:" || u.protocol === "https:") {
      return /^https?:\/\//i.test(s) ? s : u.href;
    }
  } catch {}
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
          .map((p) => ({
            ...p,
            id: p.id || "man_" + uid(),
            title: String(p.title || "").trim(),
            publisher: String(p.publisher || "Khác").trim() || "Khác",
            estPrice: Math.max(0, Number(p.estPrice) || 0),
            url: sanitizeHttpUrl(p.url),
          }))
      : [],
    images: rawObj?.images && typeof rawObj.images === "object" ? { ...rawObj.images } : {},
    lastEntry: { ...DEFAULT_STATE.lastEntry, ...(rawObj?.lastEntry || {}) },
  };
  delete merged.soundPack;
  delete merged.soundMap;
  delete merged.aiNewsCache;
  if (!rawObj?.uiSurfaceExplicit) {
    merged.uiSurface = "classic";
    merged.uiSurfaceExplicit = false;
  } else {
    merged.uiSurface = ["classic", "glass", "emboss", "manga", "scifi", "wizard", "lotr", "chiikawa"].includes(rawObj.uiSurface) ? rawObj.uiSurface : "classic";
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
  merged.series = merged.series.map((s) => {
    const copy = { author: "", distributor: "", spineLabelMode: "pub", ...s };
    copy.spineLabelMode = copy.spineLabelMode === "dist" ? "dist" : "pub";
    copy.category = migrateBookCat(copy.category, true);
    if (!Array.isArray(copy.sections)) {
      const legacyVols = Array.isArray(copy.volumes) ? copy.volumes : [];
      const byEd = new Map();
      legacyVols.forEach((v) => {
        const secName = edNameMap[v.edition] || v.edition || "Bản thường";
        if (!byEd.has(secName)) byEd.set(secName, []);
        byEd.get(secName).push({
          id: v.id || uid(),
          number: Number(v.number) || 1,
          coverPrice: Math.max(0, Number(v.coverPrice) || 0),
          paidPrice: Math.max(0, Number(v.paidPrice) || 0),
          date: v.date || todayISO(),
          isLegacy: Boolean(v.isLegacy),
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
      copy.sections = copy.sections.map((sec) => ({
        id: sec.id || uid(),
        name: sec.name || "Mục chưa đặt tên",
        image: sec.image || "",
        note: sec.note || "",
        volumes: Array.isArray(sec.volumes)
          ? sec.volumes.map((v) => ({
              id: v.id || uid(),
              number: Number(v.number) || 1,
              title: v.title || "",
              coverPrice: Math.max(0, Number(v.coverPrice) || 0),
              paidPrice: Math.max(0, Number(v.paidPrice) || 0),
              date: v.date || todayISO(),
              dateCustom: Boolean(v.dateCustom),
              memoryTag: v.memoryTag || "",
              isLegacy: Boolean(v.isLegacy),
              image: v.image || "",
              note: v.note || "",
              groupId: v.groupId || v.boxsetId || "",
              groupLabel: v.groupLabel || v.boxsetLabel || "",
            }))
          : [],
      }));
    }
    delete copy.volumes;
    return copy;
  });

  if (Array.isArray(rawObj?.merch) && rawObj.merch.length > 0 && merged.giftGroups.length === 0) {
    const byBook = new Map();
    rawObj.merch.forEach((m) => {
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
      byBook.get(bookTitle).gifts.push({
        id: m.id || uid(),
        name: m.name || "Quà tặng",
        quantity: Math.max(1, Number(m.quantity) || 1),
        price: Math.max(0, Number(m.price) || 0),
        source: m.source || "Kèm bản ĐB",
        status: m.status || "Đã có",
        date: m.date || todayISO(),
        isLegacy: Boolean(m.isLegacy),
        image: m.image || "",
        note: m.note || "",
      });
    });
    merged.giftGroups = [...byBook.values()];
  } else {
    merged.giftGroups = merged.giftGroups.map((g) => ({
      id: g.id || uid(),
      title: g.title || "Chưa đặt tên",
      publisher: g.publisher || "Khác",
      cover: g.cover || "",
      customCover: Boolean(g.customCover),
      coverPosY: typeof g.coverPosY === "number" && Number.isFinite(g.coverPosY) ? Math.max(0, Math.min(100, Math.round(g.coverPosY))) : 25,
      customPosY: Boolean(g.customPosY),
      note: g.note || "",
      createdAt: g.createdAt || todayISO(),
      gifts: Array.isArray(g.gifts)
        ? g.gifts.map((it) => ({
            id: it.id || uid(),
            name: it.name || "Quà tặng",
            quantity: Math.max(1, Number(it.quantity) || 1),
            price: Math.max(0, Number(it.price) || 0),
            source: it.source || "Kèm bản ĐB",
            status: it.status === "Đang ship" ? "Đang săn" : (it.status || "Đã có"),
            date: it.date || todayISO(),
            dateCustom: Boolean(it.dateCustom),
            isLegacy: Boolean(it.isLegacy),
            image: it.image || "",
            note: it.note || "",
          }))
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
  bookSort: "recent", // "recent" | "name" | "vols" | "spent"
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
        // Lưu xong xuống IndexedDB -> chuyển sang Blob URL (nếu chưa có) và giải phóng base64 khỏi RAM!
        if (typeof v === "string" && !imgBlobUrlCache.has(k)) {
          cacheBlobUrlForKey(k, v);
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
          (k.startsWith("th:") && !keep.has(k.slice(3))) ||
          k.startsWith("th2:"))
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
  "bookView",
  "shelfShowTitleOnCover",
  "merchView",
  "volView",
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
const undoImageBank = {}; // Giữ mỗi ảnh duy nhất 1 lần trong RAM để hoàn tác xoá nhầm ảnh/bộ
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
  ".btn, .icon-btn, .cat-mgr-btn, .chip, .preset-chip, .ck-btn, .missing-chip, .status-cycle, .tab-btn, .seg button, .scope-switch button, .scope-switch-3 button, .scope-switch-4 button, .section-card, .book-card, .book-row, .vol-card, .vol-compact-cell, .gift-group-card";
const RIPPLE_SELECTOR =
  ".btn, .icon-btn, .cat-mgr-btn, .chip, .preset-chip, .ck-btn, .missing-chip, .status-cycle, .seg button, .scope-switch button, .scope-switch-3 button, .scope-switch-4 button";
let activePressedEl = null;

function releasePressedEl() {
  if (!activePressedEl) return;
  const el = activePressedEl;
  activePressedEl = null;
  clearTimeout(el._pressT);
  el._pressT = setTimeout(() => el.classList.remove("is-pressed"), 65);
}

document.addEventListener(
  "pointerdown",
  (e) => {
    const target = e.target.closest(PRESS_SELECTOR);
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
      : e.target.closest(".flip3d-front.is-holo");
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

document.addEventListener("pointerup", releasePressedEl, { passive: true });

// Phát tiếng trên sự kiện CLICK thật (đảm bảo cuộn trang 100% im lặng + không chồng 2 tiếng!)
const FILTER_CLICK_SEL =
  ".chip, .preset-chip, .ck-btn, .missing-chip, .seg button, .scope-switch button, .scope-switch-3 button, .scope-switch-4 button";
const BACK_CLICK_SEL =
  "#backToSeriesBtn, #backFromSecFormBtn, #backSecBtn, #backBulkBtn, #lbDoneBtn, #backGiftGroupBtn, #appDialogCancelBtn, #cancelSeriesBtn, #cancelBatchBtn, #cancelPinBtn, #cancelGgBtn";
const SILENT_FALLBACK_SEL =
  "#themeBtn, #undoBtn, #modalCloseBtn, .status-cycle, .tab-btn, .shelf-book-group, #bookGroupSwitch button, [data-sndval]";

document.addEventListener("click", (e) => {
  // Nếu nút vừa bấm đã tự phát tiếng chuyên biệt (mở sách, rút kệ, lưu, xoá, đóng, chuyển tab...) -> bỏ qua không phát chồng!
  if (performance.now() - lastSfxAt < 110) return;
  const target = e.target.closest(PRESS_SELECTOR);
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

// ============================
// HỆ THỐNG ÂM THANH CỐ ĐỊNH TỪNG MỤC (100% KHÔNG RANDOM · KHÔNG CHỒNG TIẾNG)
// - Bộ đệm nhiễu cố định bằng PRNG có seed -> bấm 100 lần kêu chuẩn y hệt nhau
// - Mỗi mục (4 Tab, Mở sách, Rút kệ, Lọc chip, Lưu, Đóng, Xoá, Chụp bìa) có âm thanh riêng
// - Cố định âm sắc chuẩn xác cho từng khu vực theo FIXED_SOUND_MAP
// ============================
let audioCtx = null;
let lastSfxAt = 0;
const detBufferCache = new Map();

// Gán CỐ ĐỊNH 100% âm thanh cho từng thanh / khu vực (không random, không cần chỉnh tay)
const FIXED_SOUND_MAP = {
  tabs: "marble",      // 4 Tab đáy (mỗi tab 1 cao độ riêng cố định)
  group: "console",    // Thanh Tất cả / Truyện / Sách (Switch Snap siêu mượt)
  filter: "tactile",   // Thanh chip lọc loại, NXB, Lưới/Dòng/Kệ, %CK (Tactile giòn nhẹ)
  book: "marble",      // Mở thẻ sách / mục / tập
  shelf: "paper",      // Rút sách trên Kệ (lật giấy + gỗ)
  save: "marble",      // Lưu & thêm tập (+T.x)
  close: "marble",     // Đóng bảng / quay lại
  del: "tactile",      // Xoá & hoàn tác
  camera: "watch",     // Chụp bìa AI (màn trập máy ảnh)
};

function markSfx() {
  lastSfxAt = performance.now();
}

function isSoundOn() {
  return state.soundEnabled !== false;
}

function isCatSoundOn() {
  return isSoundOn() && state.catSoundEnabled !== false;
}

function runWithAudioCtx(fn) {
  const ctx = ensureAudioCtx();
  if (!ctx) return;
  if (ctx.state === "running") {
    fn(ctx);
  } else {
    ctx.resume().then(() => {
      if (ctx.state === "running") fn(ctx);
    }).catch(() => {});
  }
}

// Giọng mèo chibi siêu mềm & cute (kiểu game Neko Atsume / Animal Crossing — trong trẻo, êm tai, không bị rè điện tử)
function playCatMeowVoice(opts = {}) {
  if (!isCatSoundOn()) return;
  runWithAudioCtx((ctx) => {
    try {
      const now = ctx.currentTime + (opts.delay || 0);
      const dur = opts.dur || 0.36;
      const fStart = opts.fStart || 580;
      const fPeak = opts.fPeak || 980;
      const fEnd = opts.fEnd || 720;
      const peakAt = opts.peakAt || 0.42;
      const gain = opts.gain || 0.125;
      const tPeak = now + dur * peakAt;
      const tEnd = now + dur;

      // 2 sine mềm mại (nền + 1 hoạ âm nhẹ) -> nghe trong trẻo, ngọt, không bao giờ ra tiếng vịt/kèn
      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      o1.type = "sine";
      o2.type = "sine";

      o1.frequency.setValueAtTime(fStart, now);
      o1.frequency.exponentialRampToValueAtTime(Math.max(220, fPeak), tPeak);
      o1.frequency.exponentialRampToValueAtTime(Math.max(180, fEnd), tEnd);

      o2.frequency.setValueAtTime(fStart * 2, now);
      o2.frequency.exponentialRampToValueAtTime(Math.max(440, fPeak * 2), tPeak);
      o2.frequency.exponentialRampToValueAtTime(Math.max(360, fEnd * 2), tEnd);

      // Rung nhẹ tự nhiên ở cuối âm
      const vibDepth = opts.vibDepth ?? 7;
      if (vibDepth > 0) {
        const vib = ctx.createOscillator();
        const vibG = ctx.createGain();
        vib.type = "sine";
        vib.frequency.value = opts.vibHz ?? 6.2;
        vibG.gain.setValueAtTime(0, now);
        vibG.gain.linearRampToValueAtTime(vibDepth, tPeak);
        vibG.gain.linearRampToValueAtTime(0, tEnd);
        vib.connect(vibG);
        vibG.connect(o1.frequency);
        vib.start(now);
        vib.stop(tEnd + 0.02);
      }

      const g1 = ctx.createGain();
      g1.gain.value = 1.0;
      const g2 = ctx.createGain();
      g2.gain.value = opts.breathy ? 0.06 : 0.14;

      const outG = ctx.createGain();
      outG.gain.setValueAtTime(0.0001, now);
      outG.gain.linearRampToValueAtTime(gain, now + Math.min(0.055, dur * 0.22));
      outG.gain.setValueAtTime(gain * 0.85, now + dur * 0.65);
      outG.gain.exponentialRampToValueAtTime(0.0001, tEnd);

      o1.connect(g1);
      o2.connect(g2);
      g1.connect(outG);
      g2.connect(outG);
      outG.connect(ctx.destination);

      o1.start(now);
      o2.start(now);
      o1.stop(tEnd + 0.03);
      o2.stop(tEnd + 0.03);
    } catch {}
  });
}

// Khôi phục đúng tiếng "gr gr" trầm ấm rung cổ họng lúc xoa đầu (có thêm hoạ âm nhẹ để nghe rõ trên loa iPhone)
function playCatPurrVoice(duration = 0.6, delay = 0) {
  if (!isCatSoundOn()) return;
  runWithAudioCtx((ctx) => {
    try {
      const now = ctx.currentTime + delay;
      const dur = Math.max(0.32, duration);
      const tEnd = now + dur;

      const osc = ctx.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(54, now);
      osc.frequency.linearRampToValueAtTime(48, tEnd);

      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 215;
      lp.Q.value = 1.35;

      const lfo = ctx.createOscillator();
      lfo.type = "sine";
      lfo.frequency.value = 23;
      const lfoDepth = ctx.createGain();
      lfoDepth.gain.value = 0.022;

      const amp = ctx.createGain();
      amp.gain.setValueAtTime(0.0001, now);
      amp.gain.linearRampToValueAtTime(0.042, now + 0.08);
      amp.gain.setValueAtTime(0.038, now + Math.max(0.14, dur - 0.14));
      amp.gain.exponentialRampToValueAtTime(0.0001, tEnd);

      lfo.connect(lfoDepth);
      lfoDepth.connect(amp.gain);

      osc.connect(lp);
      lp.connect(amp);
      amp.connect(ctx.destination);

      osc.start(now);
      lfo.start(now);
      osc.stop(tEnd + 0.03);
      lfo.stop(tEnd + 0.03);
    } catch {}
  });
}


// =========================================================================
// ÂM THANH NHÂN VẬT ANIME CHIIKAWA (ĐƠN ÂM CHỐNG ĐÈ TIẾNG + KHÔNG TIẾNG NÓI!)
// Mọi âm thanh nhân vật chạy qua kênh đơn âm có fade-out 12ms -> không bao giờ chồng chéo/đè nhau!
// =========================================================================
function isChiikawaAudioActive() {
  return typeof getUiSurfaceId === "function" && getUiSurfaceId() === "chiikawa";
}

let _ckActiveVoices = [];
let _ckVoiceBusyUntilMs = 0;
let _lastCkTriggerKey = "";
let _lastCkTriggerAt = 0;

function _stopActiveCkVoices(ctx) {
  if (!ctx || !_ckActiveVoices.length) return;
  const now = ctx.currentTime;
  for (let i = 0; i < _ckActiveVoices.length; i++) {
    const v = _ckActiveVoices[i];
    try {
      if (v.gain && v.gain.gain) {
        v.gain.gain.cancelScheduledValues(now);
        v.gain.gain.setValueAtTime(Math.max(0.0001, v.gain.gain.value || 0.01), now);
        v.gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.012);
      }
      if (v.osc) {
        v.osc.forEach((o) => {
          try { o.stop(now + 0.015); } catch {}
        });
      }
    } catch {}
  }
  _ckActiveVoices = [];
}

function playChiikawaChirp(opts = {}) {
  if (!isCatSoundOn()) return;
  runWithAudioCtx((ctx) => {
    try {
      const delay = opts.delay || 0;
      const now = ctx.currentTime + delay;
      const dur = Math.max(0.055, opts.dur || 0.16);
      const fStart = opts.fStart || 840;
      const fPeak = opts.fPeak || 1260;
      const fEnd = opts.fEnd || 960;
      const peakAt = opts.peakAt ?? 0.42;
      const gain = opts.gain ?? 0.095;
      const tPeak = now + dur * peakAt;
      const tEnd = now + dur;

      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      o1.type = opts.wave || "sine";
      o2.type = "triangle";

      o1.frequency.setValueAtTime(fStart, now);
      o1.frequency.exponentialRampToValueAtTime(Math.max(180, fPeak), tPeak);
      o1.frequency.exponentialRampToValueAtTime(Math.max(160, fEnd), tEnd);

      o2.frequency.setValueAtTime(fStart * 2, now);
      o2.frequency.exponentialRampToValueAtTime(Math.max(360, fPeak * 2), tPeak);
      o2.frequency.exponentialRampToValueAtTime(Math.max(320, fEnd * 2), tEnd);

      const oscList = [o1, o2];
      const vibDepth = opts.vibDepth ?? 0;
      if (vibDepth > 0) {
        const vib = ctx.createOscillator();
        const vibG = ctx.createGain();
        vib.type = "sine";
        vib.frequency.value = opts.vibHz ?? 14;
        vibG.gain.setValueAtTime(0, now);
        vibG.gain.linearRampToValueAtTime(vibDepth, tPeak);
        vibG.gain.linearRampToValueAtTime(0, tEnd);
        vib.connect(vibG);
        vibG.connect(o1.frequency);
        vib.start(now);
        vib.stop(tEnd + 0.02);
        oscList.push(vib);
      }

      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = opts.lpFreq || 2450;
      lp.Q.value = 0.85;

      const g1 = ctx.createGain();
      g1.gain.value = 1.0;
      const g2 = ctx.createGain();
      g2.gain.value = opts.warmth ?? 0.12;

      const outG = ctx.createGain();
      const atk = Math.min(0.026, dur * 0.22);
      outG.gain.setValueAtTime(0.0001, now);
      outG.gain.linearRampToValueAtTime(gain, now + atk);
      outG.gain.setValueAtTime(gain * 0.82, now + dur * 0.62);
      outG.gain.exponentialRampToValueAtTime(0.0001, tEnd);

      o1.connect(g1);
      o2.connect(g2);
      g1.connect(lp);
      g2.connect(lp);
      lp.connect(outG);
      outG.connect(ctx.destination);

      const entry = { osc: oscList, gain: outG };
      _ckActiveVoices.push(entry);
      o1.onended = () => {
        const idx = _ckActiveVoices.indexOf(entry);
        if (idx !== -1) _ckActiveVoices.splice(idx, 1);
      };

      o1.start(now);
      o2.start(now);
      o1.stop(tEnd + 0.02);
      o2.stop(tEnd + 0.02);
    } catch {}
  });
}

let _ckVoiceCycle = 0;
let _usagiVoiceIdx = 0;
function playChiikawaCharSound(charId = "chiikawa", mood = "normal", opts = {}) {
  if (!isCatSoundOn()) return;
  const cid = charId || "chiikawa";
  const nowMs = performance.now();
  const trigKey = `${cid}:${mood}`;
  // Chống bắn trùng 2 lần liên tiếp trong < 170ms gây đè tiếng
  if (trigKey === _lastCkTriggerKey && nowMs - _lastCkTriggerAt < 170) return;
  if (!opts.force && nowMs < _ckVoiceBusyUntilMs - 40 && nowMs - _lastCkTriggerAt < 140) return;
  _lastCkTriggerKey = trigKey;
  _lastCkTriggerAt = nowMs;

  // Ngắt êm giọng đang kêu dở (12ms fade-out) để âm mới phát ra sạch 100%, không chồng tiếng!
  if (audioCtx) _stopActiveCkVoices(audioCtx);

  const cyc = _ckVoiceCycle++;
  const lockFor = (ms) => {
    _ckVoiceBusyUntilMs = performance.now() + ms;
  };

  // 1. MOMONGA (Sóc bay lém lỉnh · tiếng kêu sóc kyui-kyui + xù đuôi bông fuwa!)
  if (cid === "momonga") {
    if (mood === "cuteBeg") {
      lockFor(390);
      playPaperBrush(1420, 0.075, 0.022, 0, 0x9201);
      playChiikawaChirp({ delay: 0.02, fStart: 900, fPeak: 1460, fEnd: 1320, dur: 0.16, peakAt: 0.52, vibHz: 24, vibDepth: 22, gain: 0.092 });
      playChiikawaChirp({ delay: 0.17, fStart: 1060, fPeak: 1620, fEnd: 1440, dur: 0.20, peakAt: 0.48, vibHz: 22, vibDepth: 18, gain: 0.090 });
      return;
    }
    if (mood === "tantrum" || mood === "pout") {
      lockFor(330);
      playChiikawaChirp({ delay: 0.0, fStart: 1220, fPeak: 1340, fEnd: 920, dur: 0.08, peakAt: 0.25, gain: 0.088 });
      playChiikawaChirp({ delay: 0.095, fStart: 1290, fPeak: 1420, fEnd: 960, dur: 0.08, peakAt: 0.25, gain: 0.090 });
      playChiikawaChirp({ delay: 0.19, fStart: 1160, fPeak: 1280, fEnd: 820, dur: 0.11, peakAt: 0.22, vibHz: 18, vibDepth: 16, gain: 0.088 });
      return;
    }
    if (mood === "snuggle" || mood === "sleepy") {
      lockFor(340);
      playPaperBrush(1120, 0.13, 0.026, 0, 0x9203);
      playChiikawaChirp({ delay: 0.05, fStart: 780, fPeak: 860, fEnd: 580, dur: 0.26, peakAt: 0.28, warmth: 0.08, gain: 0.076 });
      return;
    }
    if (mood === "knock" || mood === "gasp") {
      lockFor(170);
      playChiikawaChirp({ fStart: 880, fPeak: 1660, fEnd: 1460, dur: 0.14, peakAt: 0.58, vibHz: 28, vibDepth: 18, gain: 0.095 });
      return;
    }
    if (mood === "dizzy") {
      lockFor(360);
      playChiikawaChirp({ fStart: 940, fPeak: 660, fEnd: 820, dur: 0.16, peakAt: 0.45, vibHz: 16, vibDepth: 32, gain: 0.082 });
      playChiikawaChirp({ delay: 0.16, fStart: 800, fPeak: 540, fEnd: 620, dur: 0.18, peakAt: 0.5, vibHz: 14, vibDepth: 28, gain: 0.078 });
      return;
    }
    if (mood === "effort") {
      lockFor(280);
      playChiikawaChirp({ delay: 0.01, fStart: 840, fPeak: 960, fEnd: 660, dur: 0.24, peakAt: 0.3, vibHz: 16, vibDepth: 14, gain: 0.084 });
      return;
    }
    if (mood === "pounce") {
      lockFor(180);
      playChiikawaChirp({ fStart: 640, fPeak: 1480, fEnd: 1220, dur: 0.14, peakAt: 0.62, gain: 0.09 });
      return;
    }
    if (mood === "happy" || mood === "celebrate" || mood === "proud" || mood === "open") {
      lockFor(330);
      playChiikawaChirp({ delay: 0.0, fStart: 940, fPeak: 1480, fEnd: 1120, dur: 0.13, peakAt: 0.46, vibHz: 26, vibDepth: 20, gain: 0.092 });
      playChiikawaChirp({ delay: 0.13, fStart: 1080, fPeak: 1640, fEnd: 1280, dur: 0.17, peakAt: 0.44, vibHz: 26, vibDepth: 20, gain: 0.092 });
      return;
    }
    const mv = cyc % 3;
    if (mv === 0) {
      lockFor(300);
      playChiikawaChirp({ fStart: 960, fPeak: 1480, fEnd: 1080, dur: 0.13, peakAt: 0.46, vibHz: 28, vibDepth: 22, gain: 0.090 });
      playChiikawaChirp({ delay: 0.13, fStart: 1040, fPeak: 1580, fEnd: 1220, dur: 0.15, peakAt: 0.42, vibHz: 26, vibDepth: 18, gain: 0.090 });
    } else if (mv === 1) {
      lockFor(220);
      playPaperBrush(1380, 0.07, 0.02, 0, 0x9207);
      playChiikawaChirp({ delay: 0.02, fStart: 880, fPeak: 1380, fEnd: 1520, dur: 0.18, peakAt: 0.55, vibHz: 24, vibDepth: 18, gain: 0.090 });
    } else {
      lockFor(160);
      playChiikawaChirp({ fStart: 1020, fPeak: 1560, fEnd: 1180, dur: 0.13, peakAt: 0.45, vibHz: 30, vibDepth: 24, gain: 0.090 });
    }
    return;
  }

  // 2. USAGI (Tăng động la hét nhiều nhất phim · 7 kiểu tiếng hét / reo / hú đàn hồi không lời!)
  if (cid === "usagi") {
    if (mood === "sleepy") {
      lockFor(280);
      playChiikawaChirp({ fStart: 820, fPeak: 940, fEnd: 610, dur: 0.25, peakAt: 0.3, gain: 0.088 });
      return;
    }
    if (mood === "sad" || mood === "pout") {
      lockFor(260);
      playChiikawaChirp({ fStart: 980, fPeak: 1140, fEnd: 680, dur: 0.23, peakAt: 0.28, vibHz: 18, vibDepth: 20, gain: 0.092 });
      return;
    }
    if (mood === "question") {
      // Tiếng hú hỏi cao vút kiểu "Haa?!" đặc trưng Usagi
      lockFor(230);
      playChiikawaChirp({ fStart: 560, fPeak: 1460, fEnd: 1680, dur: 0.20, peakAt: 0.65, vibHz: 22, vibDepth: 18, gain: 0.098 });
      return;
    }
    // 7 kiểu tiếng hét/reo tăng động xoay vòng của Usagi trong phim!
    const uv = _usagiVoiceIdx++ % 7;
    if (uv === 0) {
      // 1. Tiếng reo vút lên cao ("Yaha!" contour — không lời)
      lockFor(310);
      playChiikawaChirp({ fStart: 620, fPeak: 1120, fEnd: 940, dur: 0.10, peakAt: 0.52, gain: 0.094 });
      playChiikawaChirp({ delay: 0.10, fStart: 920, fPeak: 1680, fEnd: 1360, dur: 0.19, peakAt: 0.46, vibHz: 26, vibDepth: 26, gain: 0.10 });
    } else if (uv === 1) {
      // 2. Tiếng hét phấn khích liên thanh 3 nhịp ("Ura-ura-ra!")
      lockFor(340);
      playChiikawaChirp({ delay: 0.0, fStart: 780, fPeak: 1160, fEnd: 960, dur: 0.095, peakAt: 0.45, gain: 0.092 });
      playChiikawaChirp({ delay: 0.10, fStart: 920, fPeak: 1380, fEnd: 1140, dur: 0.095, peakAt: 0.45, gain: 0.095 });
      playChiikawaChirp({ delay: 0.20, fStart: 1080, fPeak: 1660, fEnd: 1380, dur: 0.13, peakAt: 0.45, vibHz: 28, vibDepth: 22, gain: 0.098 });
    } else if (uv === 2) {
      // 3. Tiếng hú bật lò xo cao vút 1 nhịp dài
      lockFor(260);
      playChiikawaChirp({ fStart: 540, fPeak: 1620, fEnd: 1240, dur: 0.23, peakAt: 0.55, vibHz: 24, vibDepth: 28, gain: 0.098 });
    } else if (uv === 3) {
      // 4. Tiếng rung lưỡi tinh nghịch ("Prrr-ha!")
      lockFor(300);
      playChiikawaChirp({ fStart: 780, fPeak: 960, fEnd: 880, dur: 0.13, peakAt: 0.5, vibHz: 32, vibDepth: 32, gain: 0.09 });
      playChiikawaChirp({ delay: 0.13, fStart: 980, fPeak: 1600, fEnd: 1280, dur: 0.15, peakAt: 0.48, gain: 0.098 });
    } else if (uv === 4) {
      // 5. Nhịp bật nảy cao-thấp-cao ("Bura-ha!")
      lockFor(320);
      playChiikawaChirp({ delay: 0.0, fStart: 1240, fPeak: 1440, fEnd: 920, dur: 0.11, peakAt: 0.35, gain: 0.094 });
      playChiikawaChirp({ delay: 0.12, fStart: 860, fPeak: 1660, fEnd: 1340, dur: 0.18, peakAt: 0.50, vibHz: 25, vibDepth: 24, gain: 0.098 });
    } else if (uv === 5) {
      // 6. Tiếng hú hỏi ngược tông cực láo ("Haa?!")
      lockFor(230);
      playChiikawaChirp({ fStart: 600, fPeak: 1380, fEnd: 1700, dur: 0.20, peakAt: 0.62, vibHz: 22, vibDepth: 20, gain: 0.098 });
    } else {
      // 7. Reo vui 2 nốt sáng rực
      lockFor(290);
      playChiikawaChirp({ delay: 0.0, fStart: 880, fPeak: 1360, fEnd: 1180, dur: 0.12, peakAt: 0.46, gain: 0.094 });
      playChiikawaChirp({ delay: 0.12, fStart: 1120, fPeak: 1740, fEnd: 1420, dur: 0.16, peakAt: 0.44, vibHz: 26, vibDepth: 22, gain: 0.098 });
    }
    return;
  }

  // 3. HACHIWARE (Sáng trong, hăng hái & thân thiện!)
  if (cid === "hachiware") {
    if (mood === "sad" || mood === "pout") {
      lockFor(310);
      playChiikawaChirp({ fStart: 740, fPeak: 820, fEnd: 530, dur: 0.28, peakAt: 0.25, vibHz: 9, vibDepth: 10, gain: 0.090 });
      return;
    }
    if (mood === "sleepy" || mood === "tired") {
      lockFor(340);
      playChiikawaChirp({ delay: 0.01, fStart: 680, fPeak: 780, fEnd: 510, dur: 0.30, peakAt: 0.24, warmth: 0.07, gain: 0.086 });
      return;
    }
    if (mood === "happy" || mood === "celebrate") {
      lockFor(340);
      playChiikawaChirp({ fStart: 700, fPeak: 1160, fEnd: 940, dur: 0.15, peakAt: 0.48, gain: 0.092 });
      playChiikawaChirp({ delay: 0.15, fStart: 820, fPeak: 1360, fEnd: 1120, dur: 0.18, peakAt: 0.44, gain: 0.094 });
      return;
    }
    lockFor(200);
    playChiikawaChirp({ fStart: 720, fPeak: 1180, fEnd: 920, dur: 0.17, peakAt: 0.46, vibHz: 8, vibDepth: 8, gain: 0.092 });
    return;
  }

  // 4. ANOKO (Chimera trầm ấm, mềm mại & hơi bí ẩn!)
  if (cid === "anoko") {
    lockFor(290);
    playChiikawaChirp({ fStart: 420, fPeak: 660, fEnd: 590, dur: 0.26, peakAt: 0.56, vibHz: 7, vibDepth: 8, lpFreq: 1650, warmth: 0.18, gain: 0.092 });
    return;
  }

  // 5. CHIIKAWA (Bé bỏng, mềm mại, hơi nhút nhát · tiếng rít pui-pui đặc trưng!)
  if (mood === "cry" || mood === "sad" || mood === "pout") {
    lockFor(420);
    playChiikawaChirp({ fStart: 940, fPeak: 1020, fEnd: 700, dur: 0.24, peakAt: 0.24, vibHz: 14, vibDepth: 22, warmth: 0.07, gain: 0.088 });
    playChiikawaChirp({ delay: 0.21, fStart: 860, fPeak: 920, fEnd: 640, dur: 0.19, peakAt: 0.22, vibHz: 15, vibDepth: 20, warmth: 0.06, gain: 0.078 });
  } else if (mood === "dance" || mood === "happy" || mood === "celebrate") {
    lockFor(310);
    playChiikawaChirp({ fStart: 860, fPeak: 1340, fEnd: 1080, dur: 0.13, peakAt: 0.48, gain: 0.092 });
    playChiikawaChirp({ delay: 0.14, fStart: 960, fPeak: 1480, fEnd: 1200, dur: 0.15, peakAt: 0.45, gain: 0.094 });
  } else if (mood === "brave") {
    lockFor(180);
    playChiikawaChirp({ fStart: 820, fPeak: 1360, fEnd: 1240, dur: 0.14, peakAt: 0.62, gain: 0.094 });
  } else if (mood === "question") {
    lockFor(210);
    playChiikawaChirp({ fStart: 780, fPeak: 1020, fEnd: 1360, dur: 0.19, peakAt: 0.58, gain: 0.090 });
  } else if (mood === "sleepy" || mood === "tired") {
    lockFor(320);
    playChiikawaChirp({ delay: 0.01, fStart: 780, fPeak: 850, fEnd: 560, dur: 0.29, peakAt: 0.24, warmth: 0.06, gain: 0.080 });
  } else {
    const cv = cyc % 5;
    if (cv === 0) {
      lockFor(170);
      playChiikawaChirp({ fStart: 840, fPeak: 1300, fEnd: 1020, dur: 0.15, peakAt: 0.48, gain: 0.090 });
    } else if (cv === 1) {
      lockFor(260);
      playChiikawaChirp({ fStart: 860, fPeak: 1260, fEnd: 1040, dur: 0.10, peakAt: 0.48, gain: 0.086 });
      playChiikawaChirp({ delay: 0.11, fStart: 940, fPeak: 1380, fEnd: 1120, dur: 0.13, peakAt: 0.46, gain: 0.090 });
    } else if (cv === 2) {
      lockFor(200);
      playChiikawaChirp({ fStart: 780, fPeak: 1040, fEnd: 1340, dur: 0.18, peakAt: 0.56, gain: 0.088 });
    } else if (cv === 3) {
      lockFor(230);
      playChiikawaChirp({ fStart: 900, fPeak: 1240, fEnd: 880, dur: 0.21, peakAt: 0.36, vibHz: 11, vibDepth: 12, gain: 0.088 });
    } else {
      lockFor(170);
      playChiikawaChirp({ fStart: 880, fPeak: 1420, fEnd: 1140, dur: 0.14, peakAt: 0.50, gain: 0.090 });
    }
  }
}

function playChiikawaCharPurr(charId = "chiikawa", duration = 0.6) {
  if (!isCatSoundOn()) return;
  const cid = charId || "chiikawa";
  const nowMs = performance.now();
  if (nowMs < _ckVoiceBusyUntilMs - 40) return;
  if (audioCtx) _stopActiveCkVoices(audioCtx);
  _ckVoiceBusyUntilMs = nowMs + 520;

  if (cid === "momonga") {
    playPaperBrush(1280, 0.12, 0.022, 0, 0x9231);
    playChiikawaChirp({ delay: 0.03, fStart: 720, fPeak: 880, fEnd: 740, dur: 0.20, peakAt: 0.45, vibHz: 26, vibDepth: 18, lpFreq: 1800, gain: 0.060 });
    playChiikawaChirp({ delay: 0.26, fStart: 760, fPeak: 940, fEnd: 780, dur: 0.22, peakAt: 0.45, vibHz: 24, vibDepth: 16, lpFreq: 1800, gain: 0.056 });
  } else if (cid === "anoko") {
    playCatPurrVoice(duration, 0);
  } else if (cid === "usagi") {
    playChiikawaChirp({ delay: 0.02, fStart: 660, fPeak: 940, fEnd: 780, dur: 0.18, peakAt: 0.45, vibHz: 24, vibDepth: 22, lpFreq: 1950, gain: 0.060 });
    playChiikawaChirp({ delay: 0.24, fStart: 740, fPeak: 1060, fEnd: 860, dur: 0.20, peakAt: 0.45, vibHz: 24, vibDepth: 20, lpFreq: 1950, gain: 0.058 });
  } else {
    playChiikawaChirp({ delay: 0.03, fStart: 620, fPeak: 760, fEnd: 640, dur: 0.22, peakAt: 0.45, vibHz: 18, vibDepth: 14, lpFreq: 1750, gain: 0.056 });
    playChiikawaChirp({ delay: 0.28, fStart: 660, fPeak: 810, fEnd: 670, dur: 0.22, peakAt: 0.45, vibHz: 18, vibDepth: 12, lpFreq: 1750, gain: 0.052 });
  }
}

// =========================================================================
// ÂM THANH HARRY POTTER v150 (CELESTA PHÉP THUẬT · TIẾNG VUNG ĐŨA LUMOS · CHUÔNG THÁP HOGWARTS)
// =========================================================================
function isWizardAudioActive() {
  return typeof getUiSurfaceId === "function" && getUiSurfaceId() === "wizard";
}

function getWizardAudioHouse() {
  const th = (typeof window !== "undefined" && window._cachedTheme) || state?.theme || "light";
  if (th === "emerald") return "slytherin";
  if (th === "midnight") return "ravenclaw";
  if (th === "dark") return "gryffindor";
  return "hufflepuff";
}

// Tiếng đàn Celesta pha lê đặc trưng Hogwarts (tầng 1 trong trẻo + bồi âm chuông thủy tinh)
function playWizardCelesta(freq = 659.25, dur = 0.28, gain = 0.068, delay = 0) {
  if (!isSoundOn()) return;
  runWithAudioCtx((ctx) => {
    try {
      const now = ctx.currentTime + delay;
      const tEnd = now + dur;
      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      o1.type = "sine";
      o2.type = "triangle";
      o1.frequency.setValueAtTime(freq, now);
      o2.frequency.setValueAtTime(freq * 2.0, now);

      const g1 = ctx.createGain();
      g1.gain.setValueAtTime(0.0001, now);
      g1.gain.linearRampToValueAtTime(gain, now + 0.004);
      g1.gain.exponentialRampToValueAtTime(0.0001, tEnd);

      const g2 = ctx.createGain();
      g2.gain.setValueAtTime(0.0001, now);
      g2.gain.linearRampToValueAtTime(gain * 0.28, now + 0.002);
      g2.gain.exponentialRampToValueAtTime(0.0001, now + Math.min(0.11, dur * 0.45));

      o1.connect(g1);
      o2.connect(g2);
      g1.connect(ctx.destination);
      g2.connect(ctx.destination);
      o1.start(now);
      o2.start(now);
      o1.stop(tEnd + 0.02);
      o2.stop(tEnd + 0.02);
    } catch {}
  });
}

// Tiếng vung đũa phép + tia sáng Lumos / Alohomora nhẹ nhàng
function playWizardWandSpark(up = true, gain = 0.052, delay = 0) {
  if (!isSoundOn()) return;
  const h = getWizardAudioHouse();
  const base = h === "slytherin" ? 587.33 : h === "ravenclaw" ? 659.25 : h === "hufflepuff" ? 523.25 : 622.25;
  const notes = up ? [base, base * 1.25, base * 1.5] : [base * 1.5, base * 1.18, base * 0.9];
  playPaperBrush(up ? 1950 : 1280, 0.065, 0.024, delay, 0x485001);
  notes.forEach((f, idx) => {
    playWizardCelesta(f, 0.16 + idx * 0.04, gain * (0.78 + idx * 0.10), delay + idx * 0.036);
  });
}

// =========================================================================
// ÂM THANH TRUNG ĐỊA (LORD OF THE RINGS — ĐÀN HẠC TIÊN · ĐÁ MORIA · TÙ VÀ GONDOR · GIỌNG NHÂN VẬT)
// =========================================================================
function isLotrAudioActive() {
  return typeof getUiSurfaceId === "function" && getUiSurfaceId() === "lotr";
}

function getLotrAudioRealm() {
  const th = (typeof window !== "undefined" && window._cachedTheme) || state?.theme || "light";
  if (th === "ice") return "minas";
  if (th === "midnight") return "rivendell";
  if (th === "dark") return "mordor";
  return "shire";
}

// Đàn hạc Tiên tộc (Elven Harp — Rivendell / Shire)
function playLotrHarpPluck(freq = 440, dur = 0.24, gain = 0.082, delay = 0) {
  if (!isSoundOn()) return;
  runWithAudioCtx((ctx) => {
    try {
      const now = ctx.currentTime + delay;
      const tEnd = now + dur;
      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      o1.type = "triangle";
      o2.type = "sine";
      o1.frequency.setValueAtTime(freq, now);
      o2.frequency.setValueAtTime(freq * 2, now);

      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(Math.min(4800, freq * 5.2), now);
      lp.frequency.exponentialRampToValueAtTime(Math.max(420, freq * 1.6), tEnd);

      const g1 = ctx.createGain();
      g1.gain.setValueAtTime(0.0001, now);
      g1.gain.linearRampToValueAtTime(gain, now + 0.005);
      g1.gain.exponentialRampToValueAtTime(0.0001, tEnd);

      const g2 = ctx.createGain();
      g2.gain.setValueAtTime(0.0001, now);
      g2.gain.linearRampToValueAtTime(gain * 0.26, now + 0.003);
      g2.gain.exponentialRampToValueAtTime(0.0001, now + Math.min(0.11, dur * 0.55));

      o1.connect(lp);
      lp.connect(g1);
      o2.connect(g2);
      g1.connect(ctx.destination);
      g2.connect(ctx.destination);

      o1.start(now);
      o2.start(now);
      o1.stop(tEnd + 0.02);
      o2.stop(tEnd + 0.02);
    } catch {}
  });
}

// Đá cổ Moria / Khối đá Minas Tirith trầm chắc
function playLotrStoneClick(pitch = 1.0, delay = 0, gain = 0.13) {
  if (!isSoundOn()) return;
  playModalResonance({
    delay,
    f1: 215 * pitch,
    f2: 112 * pitch,
    bodyDur: 0.036,
    gain,
    wave: "sine",
    noiseDur: 0.018,
    decayPow: 3.0,
    seed: 0x4c4f5452,
    modes: [
      { freq: 860 * pitch, q: 4.5, amp: 0.85 },
      { freq: 1840 * pitch, q: 5.5, amp: 0.42 },
    ],
  });
}

// Tù và Gondor / Kèn đồng Trung Địa (Horn of Gondor — ấm, vang hùng tráng)
function playLotrHornNote(freq = 220, dur = 0.32, gain = 0.078, delay = 0) {
  if (!isSoundOn()) return;
  runWithAudioCtx((ctx) => {
    try {
      const now = ctx.currentTime + delay;
      const tEnd = now + dur;
      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      o1.type = "sawtooth";
      o2.type = "triangle";
      o1.frequency.setValueAtTime(freq * 0.985, now);
      o1.frequency.exponentialRampToValueAtTime(freq, now + 0.04);
      o2.frequency.setValueAtTime(freq * 0.5, now);

      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(620, now);
      lp.frequency.linearRampToValueAtTime(1420, now + Math.min(0.08, dur * 0.35));
      lp.frequency.exponentialRampToValueAtTime(520, tEnd);
      lp.Q.value = 1.6;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(gain, now + 0.038);
      g.gain.setValueAtTime(gain * 0.84, now + dur * 0.68);
      g.gain.exponentialRampToValueAtTime(0.0001, tEnd);

      const gSub = ctx.createGain();
      gSub.gain.value = 0.35;

      o1.connect(lp);
      o2.connect(gSub);
      gSub.connect(lp);
      lp.connect(g);
      g.connect(ctx.destination);

      o1.start(now);
      o2.start(now);
      o1.stop(tEnd + 0.025);
      o2.stop(tEnd + 0.025);
    } catch {}
  });
}

// Tiếng trống trận Moria / Mordor (Deep War Drum)
function playLotrDrumThud(freq = 92, dur = 0.16, gain = 0.14, delay = 0) {
  if (!isSoundOn()) return;
  runWithAudioCtx((ctx) => {
    try {
      const now = ctx.currentTime + delay;
      const tEnd = now + dur;
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(36, freq * 0.48), tEnd);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(gain, now + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, tEnd);

      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(tEnd + 0.02);
    } catch {}
  });
}

// Tiếng sáo trúc / tin-whistle Shire êm dịu (cho Hobbit: Frodo, Bilbo, Samwise)
function playLotrShireFlute(f1 = 587.33, f2 = 659.25, dur = 0.22, gain = 0.075, delay = 0) {
  if (!isCatSoundOn()) return;
  runWithAudioCtx((ctx) => {
    try {
      const now = ctx.currentTime + delay;
      const tMid = now + dur * 0.45;
      const tEnd = now + dur;
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(f1, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(220, f2), tMid);
      osc.frequency.exponentialRampToValueAtTime(Math.max(200, f2 * 0.99), tEnd);

      const vib = ctx.createOscillator();
      const vibG = ctx.createGain();
      vib.frequency.value = 5.6;
      vibG.gain.value = 5.5;
      vib.connect(vibG);
      vibG.connect(osc.frequency);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(gain, now + 0.032);
      g.gain.setValueAtTime(gain * 0.85, now + dur * 0.7);
      g.gain.exponentialRampToValueAtTime(0.0001, tEnd);

      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      vib.start(now);
      osc.stop(tEnd + 0.02);
      vib.stop(tEnd + 0.02);
    } catch {}
  });
}

// Âm thanh đặc trưng từng nhân vật Trung Địa (không đè tiếng, chuẩn chất phim)
let _lotrVoiceCycle = 0;
function playLotrCharVoice(charId = "", mood = "normal") {
  if (!isCatSoundOn()) return;
  const realm = getLotrAudioRealm();
  let cid = charId || "";
  if (!cid) {
    cid = realm === "minas" ? "aragorn" : realm === "rivendell" ? "legolas" : realm === "mordor" ? "witchking" : "frodo";
  }
  const cyc = _lotrVoiceCycle++;

  if (cid === "frodo") {
    // Frodo: tiếng sáo Shire nhẹ + lấp lánh kiếm Sting xanh lam!
    if (mood === "happy" || mood === "celebrate") {
      playLotrShireFlute(587.33, 783.99, 0.2, 0.072, 0);
      playCleanChime(1174.66, 0.22, 0.055, 0.14, 2.0);
    } else if (mood === "pout" || mood === "sad" || mood === "tired") {
      playLotrShireFlute(523.25, 440.0, 0.28, 0.068, 0);
    } else if (mood === "question") {
      playLotrShireFlute(493.88, 659.25, 0.22, 0.07, 0);
      playCleanChime(1318.5, 0.16, 0.045, 0.12, 2.5);
    } else {
      const notes = [[587.33, 659.25], [659.25, 783.99], [523.25, 587.33]];
      const [a, b] = notes[cyc % notes.length];
      playLotrShireFlute(a, b, 0.22, 0.072, 0);
      playCleanChime(b * 2, 0.15, 0.036, 0.1, 2.0);
    }
    return;
  }

  if (cid === "bilbo") {
    // Bilbo Baggins: ấm cúng sáo Shire + lách tách đồng vàng Erebor
    if (mood === "happy" || mood === "open" || mood === "celebrate") {
      playLotrShireFlute(523.25, 659.25, 0.18, 0.072, 0);
      playLotrShireFlute(659.25, 783.99, 0.22, 0.074, 0.15);
    } else if (mood === "sleepy" || mood === "snuggle") {
      playLotrShireFlute(493.88, 392.0, 0.34, 0.064, 0);
    } else if (mood === "effort") {
      playLotrStoneClick(0.88, 0, 0.1);
      playLotrShireFlute(440, 392, 0.24, 0.062, 0.05);
    } else {
      playLotrShireFlute(523.25, 587.33, 0.2, 0.07, 0);
      playLotrHarpPluck(783.99, 0.2, 0.055, 0.12);
    }
    return;
  }

  if (cid === "sam") {
    // Samwise Gamgee: tiếng chảo gang "boong" vui tai + nốt sáo ấm áp
    playModalResonance({
      f1: 320, f2: 280, bodyDur: 0.09, gain: 0.11, wave: "triangle",
      noiseDur: 0.015, seed: 0x53414d01,
      modes: [{ freq: 940, q: 7.5, amp: 0.9 }, { freq: 1780, q: 8.5, amp: 0.52 }],
    });
    playLotrShireFlute(440, mood === "sad" ? 392 : 523.25, 0.22, 0.068, 0.07);
    return;
  }

  if (cid === "gollum") {
    // Gollum: tiếng rít khàn "Precious..." nhẹ + leng keng Nhẫn Chúa!
    playPaperBrush(2150, 0.15, 0.048, 0, 0x474f4c01);
    playCatMeowVoice({ delay: 0.03, fStart: 540, fPeak: 680, fEnd: 420, dur: 0.26, peakAt: 0.34, breathy: true, vibHz: 18, vibDepth: 18, gain: 0.088 });
    playCleanChime(1760, 0.24, 0.042, 0.16, 2.75);
    return;
  }

  if (cid === "legolas") {
    // Legolas: tiếng dây cung Tiên bật sắc + hợp âm đàn hạc Rivendell
    playLotrHarpPluck(659.25, 0.18, 0.076, 0);
    playLotrHarpPluck(880.0, 0.22, 0.072, 0.065);
    playLotrHarpPluck(1174.66, 0.28, 0.064, 0.13);
    return;
  }

  if (cid === "aragorn") {
    // Aragorn / Elessar: tiếng rút kiếm Andúril + quãng 5 Tù và Gondor hào hùng
    playCleanChime(1480, 0.16, 0.046, 0, 2.6);
    if (mood === "happy" || mood === "celebrate") {
      playLotrHornNote(220.0, 0.22, 0.072, 0.04);
      playLotrHornNote(329.63, 0.34, 0.078, 0.2);
    } else {
      playLotrHornNote(246.94, 0.28, 0.072, 0.05);
    }
    return;
  }

  if (cid === "gandalf" || cid === "gandalfWhite") {
    // Gandalf Xám / Trắng: tiếng gõ gậy gỗ/pha lê uy nghiêm + chuông phép Istari
    playLotrStoneClick(cid === "gandalfWhite" ? 1.18 : 0.92, 0, 0.11);
    playLotrHarpPluck(cid === "gandalfWhite" ? 587.33 : 440.0, 0.28, 0.074, 0.06);
    playCleanChime(cid === "gandalfWhite" ? 1174.66 : 880.0, 0.26, 0.055, 0.14, 2.0);
    return;
  }

  if (cid === "balrog" || cid === "witchking" || cid === "mordorFlame" || cid === "mordorMage") {
    // Balrog / Witch-king / Mordor: trống lửa trầm + tiếng rít lưỡi kiếm lửa / gậy Orthanc!
    playLotrDrumThud(cid === "balrog" ? 78 : 88, 0.22, 0.14, 0);
    playPaperBrush(cid === "balrog" ? 780 : 1950, 0.18, 0.055, 0.04, 0x4d4f5201);
    playLotrHornNote(cid === "balrog" ? 130.81 : 164.81, 0.32, 0.074, 0.06);
    return;
  }

  playLotrHarpPluck(523.25, 0.24, 0.074, 0);
  playLotrHarpPluck(659.25, 0.26, 0.068, 0.09);
}

// Ánh xạ charId (kể cả legacy Chiikawa hoặc rỗng) sang đúng nhân vật Trung Địa của vùng đất hiện tại
function resolveLotrAudioChar(charId = "") {
  const realm = getLotrAudioRealm();
  if (!charId || charId === "chiikawa") {
    return realm === "minas" ? "aragorn" : realm === "rivendell" ? "legolas" : realm === "mordor" ? "witchking" : "frodo";
  }
  if (charId === "hachiware") {
    return realm === "minas" ? "gandalfWhite" : realm === "mordor" ? "mordorMage" : "gandalf";
  }
  if (charId === "usagi") {
    return realm === "mordor" ? "mordorFlame" : realm === "minas" ? "aragorn" : realm === "rivendell" ? "legolas" : "bilbo";
  }
  if (charId === "momonga") {
    return realm === "minas" ? "gandalfWhite" : realm === "rivendell" ? "gandalf" : realm === "mordor" ? "balrog" : "bilbo";
  }
  if (charId === "anoko") {
    return realm === "mordor" ? "gollum" : realm === "minas" ? "aragorn" : realm === "rivendell" ? "legolas" : "frodo";
  }
  return charId;
}

// Âm đạo cụ Trung Địa gọn nhẹ để đệm cùng tiếng mèo Nori kêu (không đè tiếng mèo)
function playLotrPropAccent(charId = "") {
  if (!isCatSoundOn()) return;
  const cid = resolveLotrAudioChar(charId);
  if (cid === "sam") {
    playModalResonance({ f1: 310, f2: 270, bodyDur: 0.08, gain: 0.075, wave: "triangle", noiseDur: 0.012, seed: 0x53414d02, modes: [{ freq: 940, q: 7.5, amp: 0.7 }] });
  } else if (cid === "aragorn") {
    playLotrHornNote(246.94, 0.22, 0.048, 0.06);
  } else if (cid === "legolas") {
    playLotrHarpPluck(659.25, 0.20, 0.052, 0.04);
  } else if (cid === "gandalf" || cid === "gandalfWhite") {
    playLotrStoneClick(cid === "gandalfWhite" ? 1.16 : 0.94, 0, 0.085);
    playCleanChime(cid === "gandalfWhite" ? 1174.66 : 880.0, 0.16, 0.036, 0.06, 2.0);
  } else if (cid === "gollum") {
    playCleanChime(1760.0, 0.18, 0.036, 0.07, 2.6);
  } else if (cid === "balrog" || cid === "witchking" || cid === "mordorFlame" || cid === "mordorMage") {
    playLotrDrumThud(cid === "balrog" ? 78 : 88, 0.14, 0.085, 0.02);
  } else {
    // Frodo / Bilbo: tiếng lấp lánh kiếm Sting / đồng vàng nhẹ
    playCleanChime(1174.66, 0.18, 0.036, 0.08, 2.0);
  }
}

function getSectionVoice(sectionKey) {
  return FIXED_SOUND_MAP[sectionKey] || "marble";
}

function ensureAudioCtx(force = false) {
  if (!force && !isSoundOn()) return null;
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    if (!audioCtx) {
      audioCtx = new Ctor();
      setTimeout(() => {
        if (typeof SFX !== "undefined" && typeof SFX._warmCatStepBufs === "function") {
          SFX._warmCatStepBufs();
        }
      }, 120);
    }
    if (audioCtx.state !== "running") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  } catch {
    return null;
  }
}

// Mở khoá AudioContext chắc chắn trên iOS Safari ngay khi chạm lần đầu và tự suspend() khi ẩn app để tiết kiệm pin
["touchstart", "touchend", "pointerdown", "click"].forEach((ev) => {
  document.addEventListener(ev, () => {
    if (audioCtx && audioCtx.state !== "running" && !document.hidden && isSoundOn()) {
      audioCtx.resume().catch(() => {});
    }
  }, { passive: true, capture: true });
});

document.addEventListener("visibilitychange", () => {
  if (document.hidden && audioCtx && audioCtx.state === "running") {
    audioCtx.suspend().catch(() => {});
  }
});

// Tạo buffer nhiễu CỐ ĐỊNH (seeded PRNG + chuẩn hoá biên độ) -> không bao giờ bị biến thiên random giữa các lần bấm!
function getDetNoiseBuffer(ctx, duration, decayPow = 2.6, shape = "decay", seed = 0x54555341) {
  const samples = Math.max(16, Math.floor(ctx.sampleRate * duration));
  const key = `${ctx.sampleRate}_${samples}_${decayPow}_${shape}_${seed}`;
  if (detBufferCache.has(key)) return detBufferCache.get(key);

  const buf = ctx.createBuffer(1, samples, ctx.sampleRate);
  const ch = buf.getChannelData(0);
  let a = seed >>> 0;
  let sumSq = 0;
  for (let i = 0; i < samples; i++) {
    // Mulberry32 deterministic PRNG
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    const rnd = (((t ^ (t >>> 14)) >>> 0) / 4294967296) * 2 - 1;
    const p = i / samples;
    const env = shape === "arch" ? Math.sin(p * Math.PI) : Math.pow(1 - p, decayPow);
    const v = rnd * env;
    ch[i] = v;
    sumSq += v * v;
  }
  // Chuẩn hoá năng lượng RMS để âm lượng luôn đều tăm tắp
  const rms = Math.sqrt(sumSq / samples) || 1;
  const norm = Math.min(2.2, 0.32 / rms);
  for (let i = 0; i < samples; i++) ch[i] = Math.max(-1, Math.min(1, ch[i] * norm));

  detBufferCache.set(key, buf);
  return buf;
}

function playModalResonance(opts) {
  const ctx = ensureAudioCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime + (opts.delay || 0);
    const bodyDur = opts.bodyDur || 0.032;
    const gain = opts.gain || 0.15;

    if (opts.f1) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = opts.wave || "sine";
      osc.frequency.setValueAtTime(opts.f1, now);
      if (opts.f2 && opts.f2 !== opts.f1) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(85, opts.f2), now + bodyDur);
      }
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(gain, now + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0001, now + bodyDur);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + bodyDur + 0.012);
    }

    const modes = opts.modes || [];
    if (modes.length) {
      const nDur = opts.noiseDur || 0.016;
      const buf = getDetNoiseBuffer(ctx, nDur, opts.decayPow || 2.6, opts.shape || "decay", opts.seed || 0x54555341);
      modes.forEach((m) => {
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const bp = ctx.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.value = m.freq;
        bp.Q.value = m.q || 4.8;
        const mg = ctx.createGain();
        const pk = gain * (m.amp || 0.85);
        mg.gain.setValueAtTime(0.0001, now);
        mg.gain.linearRampToValueAtTime(pk, now + 0.0012);
        mg.gain.exponentialRampToValueAtTime(0.0001, now + nDur);
        src.connect(bp);
        bp.connect(mg);
        mg.connect(ctx.destination);
        src.start(now);
      });
    }
  } catch {}
}

function playCleanChime(freq, duration = 0.13, gain = 0.085, delay = 0, overtoneRatio = 2.0) {
  const ctx = ensureAudioCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime + delay;
    const o1 = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    const g1 = ctx.createGain();
    const g2 = ctx.createGain();
    o1.type = "sine";
    o2.type = "triangle";
    o1.frequency.setValueAtTime(freq, now);
    o2.frequency.setValueAtTime(freq * overtoneRatio, now);
    g1.gain.setValueAtTime(0.0001, now);
    g1.gain.linearRampToValueAtTime(gain, now + 0.004);
    g1.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    g2.gain.setValueAtTime(0.0001, now);
    g2.gain.linearRampToValueAtTime(gain * 0.2, now + 0.002);
    g2.gain.exponentialRampToValueAtTime(0.0001, now + Math.min(0.032, duration * 0.4));
    o1.connect(g1);
    o2.connect(g2);
    g1.connect(ctx.destination);
    g2.connect(ctx.destination);
    o1.start(now);
    o2.start(now);
    o1.stop(now + duration + 0.015);
    o2.stop(now + 0.045);
  } catch {}
}

function playPaperBrush(cutoff = 1250, duration = 0.052, gain = 0.048, delay = 0, seed = 0x11223344) {
  const ctx = ensureAudioCtx();
  if (!ctx) return;
  try {
    const buf = getDetNoiseBuffer(ctx, duration, 1.0, "arch", seed);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = cutoff;
    bp.Q.value = 1.05;
    const g = ctx.createGain();
    const now = ctx.currentTime + delay;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gain, now + duration * 0.28);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    src.connect(bp);
    bp.connect(g);
    g.connect(ctx.destination);
    src.start(now);
  } catch {}
}

// Bộ phát chất liệu âm chuẩn cho từng giọng (pitchScale giúp mỗi mục có sắc thái riêng rõ rệt)
function playVoiceStrike(voice, pitchScale = 1.0, delay = 0, gainScale = 1.0) {
  if (voice === "off") return;
  const ps = pitchScale;
  const gs = gainScale;
  if (voice === "marble") {
    playModalResonance({
      delay, f1: 310 * ps, f2: 165 * ps, bodyDur: 0.032, gain: 0.15 * gs, wave: "sine",
      noiseDur: 0.017, decayPow: 2.8, seed: 0x202601,
      modes: [{ freq: 1180 * ps, q: 5.5, amp: 0.92 }, { freq: 2380 * ps, q: 6.2, amp: 0.48 }],
    });
  } else if (voice === "tactile") {
    playModalResonance({
      delay, f1: 500 * ps, f2: 330 * ps, bodyDur: 0.011, gain: 0.075 * gs, wave: "triangle",
      noiseDur: 0.008, seed: 0x202602, modes: [{ freq: 2450 * ps, q: 3.8, amp: 0.75 }],
    });
    playModalResonance({
      delay: delay + 0.012, f1: 365 * ps, f2: 185 * ps, bodyDur: 0.032, gain: 0.15 * gs, wave: "triangle",
      noiseDur: 0.015, seed: 0x202603, modes: [{ freq: 1560 * ps, q: 4.2, amp: 0.88 }],
    });
  } else if (voice === "console") {
    playModalResonance({
      delay, f1: 510 * ps, f2: 375 * ps, bodyDur: 0.024, gain: 0.12 * gs, wave: "sine",
      noiseDur: 0.01, seed: 0x202604, modes: [{ freq: 2150 * ps, q: 5.0, amp: 0.55 }],
    });
  } else if (voice === "watch") {
    playModalResonance({
      delay, f1: 280 * ps, f2: 175 * ps, bodyDur: 0.015, gain: 0.12 * gs, wave: "sine",
      noiseDur: 0.007, decayPow: 3.4, seed: 0x202605,
      modes: [{ freq: 2850 * ps, q: 6.2, amp: 1.0 }, { freq: 4350 * ps, q: 6.5, amp: 0.5 }],
    });
  } else {
    // "paper" — lật giấy + gõ bìa gỗ đặc ấm
    playPaperBrush(1050 * ps, 0.048, 0.046 * gs, delay, 0x202606);
    playModalResonance({
      delay: delay + 0.014, f1: 245 * ps, f2: 135 * ps, bodyDur: 0.036, gain: 0.14 * gs, wave: "sine",
      noiseDur: 0.015, decayPow: 2.5, seed: 0x202607, modes: [{ freq: 920 * ps, q: 3.2, amp: 0.72 }],
    });
  }
}

const SFX = {
  // 1. Nút bấm hành động chung
  tap() {
    const v = getSectionVoice("book");
    if (v === "off") return;
    markSfx();
    if (isWizardAudioActive()) {
      playWizardCelesta(987.77, 0.14, 0.046, 0);
      return;
    }
    if (isLotrAudioActive()) {
      playLotrStoneClick(1.04, 0, 0.12);
      return;
    }
    playVoiceStrike(v, 1.0, 0, 0.92);
  },

  // Thanh chuyển ngăn kệ đầu trang (tự chia bậc âm theo số ngăn hiện có)
  groupSwitch(idx = 0, total = 4) {
    if (!isSoundOn()) return;
    markSfx();
    const t = Math.max(2, Number(total) || 4);
    const ratio = Math.max(0, Math.min(1, idx / (t - 1)));
    if (isChiikawaAudioActive()) {
      const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
      const f = scale[Math.min(scale.length - 1, Math.round(ratio * (scale.length - 1)))];
      playCleanChime(f, 0.085, 0.052, 0, 2.0);
      return;
    }
    if (isWizardAudioActive()) {
      const scale = [493.88, 659.25, 783.99, 739.99, 987.77, 1174.66];
      const f = scale[Math.min(scale.length - 1, Math.round(ratio * (scale.length - 1)))];
      playWizardCelesta(f, 0.24, 0.056, 0);
      return;
    }
    if (isLotrAudioActive()) {
      const scale = [392.0, 440.0, 523.25, 587.33, 659.25, 783.99];
      const f = scale[Math.min(scale.length - 1, Math.round(ratio * (scale.length - 1)))];
      playLotrHarpPluck(f, 0.24, 0.078, 0);
      return;
    }
    const pitch = 0.94 + ratio * 0.30;
    playVoiceStrike("console", pitch, 0, 0.92);
  },

  // 2. Thanh lọc chip / NXB / Chế độ Lưới-Dòng-Kệ / %CK (cố định Tactile giòn nhẹ)
  filter() {
    const v = getSectionVoice("filter");
    if (v === "off") return;
    markSfx();
    if (isWizardAudioActive()) {
      playWizardCelesta(1174.66, 0.12, 0.042, 0);
      return;
    }
    if (isLotrAudioActive()) {
      playLotrStoneClick(1.22, 0, 0.11);
      return;
    }
    playVoiceStrike(v, 1.26, 0, 0.86);
  },

  // 3. 4 Tab chính dưới đáy: MỖI TAB 1 ĐẶC TRƯNG & CAO ĐỘ RIÊNG BIỆT!
  tab(tabName = "books") {
    const v = getSectionVoice("tabs");
    if (v === "off") return;
    markSfx();
    if (isChiikawaAudioActive()) {
      const fMap = { books: 587.33, merch: 659.25, news: 783.99, spending: 880.0 };
      const f = fMap[tabName] || 659.25;
      playVoiceStrike("console", 1.06, 0, 0.45);
      playCleanChime(f, 0.09, 0.048, 0.012, 2.0);
      return;
    }
    if (isWizardAudioActive()) {
      const fMap = { books: 659.25, merch: 783.99, news: 880.0, spending: 987.77 };
      const f = fMap[tabName] || 659.25;
      playPaperBrush(1180, 0.045, 0.028, 0, 0x485002);
      playWizardCelesta(f, 0.24, 0.056, 0.008);
      if (tabName === "merch") playWizardCelesta(f * 1.5, 0.20, 0.040, 0.055);
      return;
    }
    if (isLotrAudioActive()) {
      if (tabName === "books") {
        playPaperBrush(880, 0.05, 0.04, 0, 0x4c01);
        playLotrHarpPluck(392.0, 0.26, 0.076, 0.01);
      } else if (tabName === "merch") {
        playLotrHarpPluck(523.25, 0.24, 0.072, 0);
        playCleanChime(1046.5, 0.18, 0.052, 0.05, 2.0);
      } else if (tabName === "news") {
        playPaperBrush(1420, 0.06, 0.045, 0, 0x4c02);
        playLotrHarpPluck(587.33, 0.24, 0.074, 0.015);
      } else if (tabName === "spending") {
        playLotrStoneClick(1.12, 0, 0.11);
        playLotrHornNote(261.63, 0.22, 0.064, 0.02);
      } else {
        playLotrHarpPluck(440.0, 0.22, 0.072, 0);
      }
      return;
    }
    if (tabName === "books") {
      // Tủ sách: trầm ấm chắc tay (bìa sách)
      playPaperBrush(920, 0.045, 0.036, 0, 0x3101);
      playVoiceStrike(v, 0.9, 0.01, 1.0);
    } else if (tabName === "merch") {
      // Quà & Đồ: sáng trong nhẹ (hộp quà)
      playVoiceStrike(v, 1.15, 0, 0.92);
      playCleanChime(523.25, 0.085, 0.055, 0.016, 2.0);
    } else if (tabName === "news") {
      // Săn kèo: tiếng giở trang sắc gọn
      playPaperBrush(1680, 0.055, 0.052, 0, 0x3103);
      playVoiceStrike(v, 1.28, 0.018, 0.85);
    } else if (tabName === "spending") {
      // Chi tiêu: tiếng phím tính tiền sắc rõ
      playVoiceStrike(v, 1.38, 0, 0.9);
      playVoiceStrike(v, 1.62, 0.042, 0.65);
    } else {
      playVoiceStrike(v, 1.0, 0, 0.9);
    }
  },

  // 4. Mở thẻ sách / Mở mục / Mở tập (2 nhịp lật mở đi lên)
  openBook() {
    const v = getSectionVoice("book");
    if (v === "off") return;
    markSfx();
    if (isChiikawaAudioActive()) {
      playPaperBrush(1180, 0.042, 0.032, 0, 0x3199);
      playCleanChime(659.25, 0.075, 0.045, 0.008, 2.0);
      playCleanChime(880.0, 0.095, 0.048, 0.052, 2.0);
      return;
    }
    if (isWizardAudioActive()) {
      playPaperBrush(1060, 0.048, 0.032, 0, 0x485003);
      playWizardCelesta(659.25, 0.18, 0.052, 0);
      playWizardCelesta(987.77, 0.24, 0.056, 0.048);
      return;
    }
    if (isLotrAudioActive()) {
      playPaperBrush(960, 0.05, 0.04, 0, 0x4c03);
      playLotrHarpPluck(440.0, 0.22, 0.07, 0);
      playLotrHarpPluck(587.33, 0.26, 0.072, 0.055);
      return;
    }
    playVoiceStrike(v, 0.92, 0, 0.9);
    playVoiceStrike(v, 1.2, 0.042, 0.85);
  },

  // Mở bảng/modal chung (chỉ kêu nếu trước đó chưa có tiếng chuyên biệt như openBook / shelfPull / shutter)
  open() {
    if (performance.now() - lastSfxAt < 320) return;
    const v = getSectionVoice("book");
    if (v === "off") return;
    markSfx();
    playVoiceStrike(v, 0.95, 0, 0.85);
    playVoiceStrike(v, 1.18, 0.045, 0.8);
  },

  // 5. Rút sách khỏi Kệ gỗ (tiếng trượt ma sát + khấc rút riêng biệt cho chế độ Kệ)
  shelfPull() {
    const v = getSectionVoice("shelf");
    if (v === "off") return;
    markSfx();
    playPaperBrush(980, 0.072, 0.052, 0, 0x4101);
    playVoiceStrike(v, 0.94, 0.028, 0.92);
    playVoiceStrike(v, 1.22, 0.064, 0.82);
  },

  // 6. Đóng bảng / Huỷ / Quay lại (1 nhịp trầm gọn gập xuống)
  close() {
    const v = getSectionVoice("close");
    if (v === "off") return;
    markSfx();
    playVoiceStrike(v, 0.78, 0, 0.9);
  },

  // 7. Thêm nhanh 1 tập / Gắn ảnh / Bật tiếng
  pop() {
    const v = getSectionVoice("save");
    if (v === "off") return;
    markSfx();
    playVoiceStrike(v, 1.12, 0, 0.95);
    playCleanChime(587.33, 0.095, 0.065, 0.02, 2.0);
  },

  // Đổi trạng thái Quà (2 bậc rõ ràng: Đã có / Đang săn)
  status(idx = 0) {
    const v = getSectionVoice("filter");
    if (v === "off") return;
    markSfx();
    const freqs = [392.0, 493.88, 587.33];
    playVoiceStrike(v, 1.05 + (idx % 3) * 0.14, 0, 0.82);
    playCleanChime(freqs[idx % freqs.length], 0.11, 0.075, 0.014, 2.0);
  },

  // 8. Lưu thành công / Nhập nhiều bộ / AI đọc xong
  success() {
    const v = getSectionVoice("save");
    if (v === "off") return;
    markSfx();
    if (isChiikawaAudioActive()) {
      // 3 nốt glockenspiel pastel cực ngắn (~0.25s) kiểu chuyển cảnh tập Chiikawa
      if (audioCtx) _stopActiveCkVoices(audioCtx);
      playCleanChime(1318.51, 0.12, 0.056, 0, 2.0);
      playCleanChime(1661.22, 0.13, 0.058, 0.075, 2.0);
      playCleanChime(1975.53, 0.22, 0.064, 0.15, 2.0);
      return;
    }
    if (isWizardAudioActive()) {
      playWizardCelesta(493.88, 0.18, 0.052, 0);
      playWizardCelesta(659.25, 0.20, 0.056, 0.055);
      playWizardCelesta(783.99, 0.22, 0.058, 0.11);
      playWizardCelesta(987.77, 0.34, 0.062, 0.17);
      return;
    }
    if (isLotrAudioActive()) {
      playLotrHarpPluck(392.0, 0.22, 0.07, 0);
      playLotrHarpPluck(523.25, 0.26, 0.076, 0.06);
      playLotrHornNote(261.63, 0.30, 0.066, 0.04);
      playLotrHarpPluck(783.99, 0.36, 0.072, 0.13);
      return;
    }
    playVoiceStrike(v, 0.96, 0, 0.95);
    playVoiceStrike(v, 1.26, 0.055, 0.88);
    playCleanChime(523.25, 0.12, 0.07, 0.045, 2.0);
    playCleanChime(659.25, 0.18, 0.085, 0.11, 2.0);
  },

  // 9. Xoá (2 nhịp rơi trầm dứt khoát)
  del() {
    const v = getSectionVoice("del");
    if (v === "off") return;
    markSfx();
    if (isWizardAudioActive()) {
      playWizardWandSpark(false, 0.044, 0);
      return;
    }
    if (isLotrAudioActive()) {
      playLotrDrumThud(96, 0.14, 0.13, 0);
      playLotrDrumThud(68, 0.18, 0.14, 0.075);
      return;
    }
    playVoiceStrike(v, 0.95, 0, 1.0);
    playVoiceStrike(v, 0.68, 0.056, 1.05);
  },

  // Hoàn tác (2 nhịp kéo ngược đi lên)
  undo() {
    const v = getSectionVoice("del");
    if (v === "off") return;
    markSfx();
    playVoiceStrike(v, 0.76, 0, 0.9);
    playVoiceStrike(v, 1.18, 0.05, 0.95);
  },

  // 10. Chụp bìa AI (Màn trập máy ảnh cơ)
  shutter() {
    const v = getSectionVoice("camera");
    if (v === "off") return;
    markSfx();
    playVoiceStrike(v, 1.18, 0, 1.0);
    playVoiceStrike(v, 0.92, 0.052, 0.82);
  },

  // Công tắc đèn Đèn bàn / Giấy ấm
  lamp(toDark) {
    const v = getSectionVoice("filter");
    if (v === "off") return;
    markSfx();
    playVoiceStrike(v, toDark ? 0.84 : 1.24, 0, 1.0);
  },

  // Báo lỗi
  error() {
    if (!isSoundOn()) return;
    markSfx();
    playModalResonance({
      f1: 230, f2: 145, bodyDur: 0.038, gain: 0.15, wave: "triangle",
      noiseDur: 0.015, seed: 0x9901, modes: [{ freq: 720, q: 3.8, amp: 0.7 }],
    });
    playModalResonance({
      delay: 0.095, f1: 195, f2: 120, bodyDur: 0.048, gain: 0.15, wave: "triangle",
      noiseDur: 0.018, seed: 0x9902, modes: [{ freq: 600, q: 3.8, amp: 0.7 }],
    });
  },

  _catStepIdx: 0,
  _lastRunStepMs: 0,
  _catStepBufs: new Map(),
  _catStepWarmed: false,
  _warmCatStepBufs() {
    if (this._catStepWarmed || !audioCtx) return;
    this._catStepWarmed = true;
    try {
      for (let s = 0; s < 4; s++) {
        this._getCatStepBuf(audioCtx, false, s);
        this._getCatStepBuf(audioCtx, true, s);
      }
    } catch {}
  },
  _getCatStepBuf(ctx, isFast, step) {
    const sr = ctx.sampleRate || 44100;
    const key = `${sr}_${isFast ? 1 : 0}_${step}`;
    let buf = this._catStepBufs.get(key);
    if (buf) return buf;
    const bases = isFast ? [340, 405, 370, 445] : [295, 345, 315, 375];
    const f0 = bases[step];
    const ratio = 2.65;
    const dur = isFast ? 0.038 : 0.046;
    const peak = isFast ? 0.102 : 0.078;
    const len = Math.max(32, Math.ceil((dur + 0.004) * sr));
    buf = ctx.createBuffer(1, len, sr);
    const ch = buf.getChannelData(0);

    // 2nd-order RBJ lowpass (fc = 1950Hz, Q = 1.4)
    const w0 = (2 * Math.PI * 1950) / sr;
    const cosW = Math.cos(w0);
    const alpha = Math.sin(w0) / (2 * 1.4);
    const a0 = 1 + alpha;
    const b0 = ((1 - cosW) * 0.5) / a0;
    const b1 = (1 - cosW) / a0;
    const b2 = b0;
    const a1 = (-2 * cosW) / a0;
    const a2 = (1 - alpha) / a0;

    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    let ph1 = 0, ph2 = 0;
    const rampEnd = dur * 0.84;
    const holdEnd = dur * 0.62;
    const atkEnd = 0.002;
    const decayLen = Math.max(0.001, dur - holdEnd);

    for (let i = 0; i < len; i++) {
      const t = i / sr;
      if (t > dur) {
        ch[i] = 0;
        continue;
      }
      const pFreq = Math.min(1, t / rampEnd);
      const freq = f0 * Math.pow(ratio, pFreq);
      ph1 = (ph1 + freq / sr) % 1;
      ph2 = (ph2 + (freq * 1.5) / sr) % 1;
      const tri = 4 * Math.abs(ph1 - 0.5) - 1;
      const sq = ph2 < 0.5 ? 1 : -1;
      const raw = tri + 0.16 * sq;

      const y = b0 * raw + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
      x2 = x1; x1 = raw;
      y2 = y1; y1 = y;

      let env = 0;
      if (t < atkEnd) {
        env = peak * (t / atkEnd);
      } else if (t < holdEnd) {
        env = peak * (1 - 0.1 * ((t - atkEnd) / Math.max(0.0001, holdEnd - atkEnd)));
      } else {
        const dp = (t - holdEnd) / decayLen;
        env = peak * 0.9 * Math.pow(0.0001 / (peak * 0.9), dp);
      }
      ch[i] = y * env;
    }
    this._catStepBufs.set(key, buf);
    return buf;
  },
  // Tiếng Bubble Pop dựng sẵn trong AudioBuffer -> mỗi bước chỉ tạo đúng 1 BufferSourceNode duy nhất
  catRunStep(isFast = false) {
    if (!isCatSoundOn()) return;
    const nowMs = performance.now();
    if (isChiikawaAudioActive() && nowMs < _ckVoiceBusyUntilMs) return;
    const minGap = isFast ? 68 : 102;
    if (nowMs - this._lastRunStepMs < minGap) return;
    this._lastRunStepMs = nowMs;

    runWithAudioCtx((ctx) => {
      try {
        const step = this._catStepIdx++ % 4;
        const src = ctx.createBufferSource();
        src.buffer = this._getCatStepBuf(ctx, isFast, step);
        src.connect(ctx.destination);
        src.start(ctx.currentTime);
      } catch {}
    });
  },
  catStep(isFast = false) {
    if (!isCatSoundOn()) return;
    markSfx();
    this.catRunStep(isFast);
  },
  _catMeowIdx: 0,
  _catTiredIdx: 0,
  catMeow(mood = "normal", charId = "") {
    if (!isCatSoundOn()) return;
    markSfx();
    if (isChiikawaAudioActive()) {
      playChiikawaCharSound(charId || "chiikawa", mood);
      return;
    }
    if (isWizardAudioActive()) {
      playWizardCelesta(mood === "happy" || mood === "celebrate" ? 987.77 : 783.99, 0.16, 0.028, 0.02);
    }
    if (isLotrAudioActive()) {
      // Giữ nguyên tiếng mèo Nori kêu, điểm thêm nhẹ âm đạo cụ Trung Địa theo đúng vùng đất & nhân vật
      playLotrPropAccent(charId);
      // Tiếp tục chạy tiếng mèo Nori bên dưới!
    }
    if (mood === "happy" || mood === "celebrate") {
      playCatMeowVoice({ fStart: 720, fPeak: 1160, fEnd: 920, dur: 0.24, peakAt: 0.45, gain: 0.12 });
      playCatMeowVoice({ delay: 0.22, fStart: 800, fPeak: 1280, fEnd: 1000, dur: 0.3, peakAt: 0.42, gain: 0.125 });
    } else if (mood === "sleepy") {
      // Tiếng ngáp / kêu buồn ngủ tụt tông dịu nhẹ (giữ dải mèo mềm, không bị đục thấp)
      playPaperBrush(760, 0.18, 0.04, 0, 0x7709);
      playCatMeowVoice({ delay: 0.03, fStart: 650, fPeak: 760, fEnd: 520, dur: 0.44, peakAt: 0.26, breathy: true, gain: 0.115 });
    } else if (mood === "pout" || mood === "sad") {
      playCatMeowVoice({ fStart: 760, fPeak: 880, fEnd: 580, dur: 0.42, peakAt: 0.25, vibDepth: 9, gain: 0.12 });
    } else if (mood === "question") {
      playCatMeowVoice({ fStart: 640, fPeak: 860, fEnd: 1200, dur: 0.3, peakAt: 0.52, gain: 0.12 });
    } else if (mood === "effort") {
      // Mèo quản gia gồng sức kéo cửa: thở nhẹ + tiếng ráng sức dải mèo
      playPaperBrush(680, 0.18, 0.048, 0, 0x7711);
      playCatMeowVoice({ delay: 0.04, fStart: 600, fPeak: 700, fEnd: 490, dur: 0.44, peakAt: 0.24, breathy: true, gain: 0.11 });
    } else if (mood === "proud") {
      playCatMeowVoice({ fStart: 700, fPeak: 1140, fEnd: 880, dur: 0.34, peakAt: 0.4, gain: 0.12 });
    } else {
      // 10 kiểu kêu mèo Nori trong trẻo xoay vòng (giữ riêng tiếng gr gr cho lúc xoa đầu!)
      const idx = this._catMeowIdx++ % 10;
      if (idx === 0) {
        // 1. "Mew~" mềm ngọt chuẩn chibi
        playCatMeowVoice({ fStart: 660, fPeak: 1100, fEnd: 800, dur: 0.34, peakAt: 0.42, gain: 0.12 });
      } else if (idx === 1) {
        // 2. "Mew~" ngắn dịu dàng
        playCatMeowVoice({ fStart: 700, fPeak: 1120, fEnd: 850, dur: 0.26, peakAt: 0.44, gain: 0.12 });
      } else if (idx === 2) {
        // 3. Nhí nhảnh 2 nhịp "mew-mew!"
        playCatMeowVoice({ fStart: 700, fPeak: 1180, fEnd: 880, dur: 0.2, peakAt: 0.46, gain: 0.115 });
        playCatMeowVoice({ delay: 0.2, fStart: 760, fPeak: 1260, fEnd: 940, dur: 0.26, peakAt: 0.4, gain: 0.12 });
      } else if (idx === 3) {
        // 4. Hỏi tò mò "mew?" lên tông cuối
        playCatMeowVoice({ fStart: 620, fPeak: 880, fEnd: 1200, dur: 0.28, peakAt: 0.52, gain: 0.12 });
      } else if (idx === 4) {
        // 5. Kéo dài làm nũng "meeeew~"
        playCatMeowVoice({ fStart: 680, fPeak: 1060, fEnd: 700, dur: 0.44, peakAt: 0.36, vibDepth: 10, gain: 0.12 });
      } else if (idx === 5) {
        // 6. Phấn khích 3 nốt "mi-mi-mew!"
        playCatMeowVoice({ fStart: 740, fPeak: 1080, fEnd: 900, dur: 0.13, peakAt: 0.45, gain: 0.11 });
        playCatMeowVoice({ delay: 0.13, fStart: 820, fPeak: 1180, fEnd: 980, dur: 0.13, peakAt: 0.45, gain: 0.11 });
        playCatMeowVoice({ delay: 0.26, fStart: 860, fPeak: 1320, fEnd: 1000, dur: 0.24, peakAt: 0.4, gain: 0.12 });
      } else if (idx === 6) {
        // 7. Ngắn gọn "mrrp!" vui tai
        playCatMeowVoice({ fStart: 720, fPeak: 1260, fEnd: 1120, dur: 0.16, peakAt: 0.55, vibHz: 22, vibDepth: 15, gain: 0.115 });
      } else if (idx === 7) {
        // 8. "Mew~ mew~" mềm nũng nịu
        playCatMeowVoice({ fStart: 660, fPeak: 1040, fEnd: 820, dur: 0.22, peakAt: 0.42, gain: 0.115 });
        playCatMeowVoice({ delay: 0.22, fStart: 700, fPeak: 1140, fEnd: 860, dur: 0.28, peakAt: 0.42, gain: 0.12 });
      } else if (idx === 8) {
        // 9. Dịu dàng êm tai "myaa~"
        playCatMeowVoice({ fStart: 620, fPeak: 920, fEnd: 640, dur: 0.38, peakAt: 0.36, vibDepth: 8, gain: 0.12 });
      } else {
        // 10. Cười khúc khích nảy "bop-mew!"
        this.catRunStep(true);
        playCatMeowVoice({ delay: 0.08, fStart: 780, fPeak: 1260, fEnd: 940, dur: 0.26, peakAt: 0.44, gain: 0.12 });
      }
    }
  },
  catPurr(duration = 0.6, charId = "") {
    if (!isCatSoundOn()) return;
    markSfx();
    if (isChiikawaAudioActive()) {
      playChiikawaCharPurr(charId || "chiikawa", duration);
      return;
    }
    if (isWizardAudioActive()) {
      playCatPurrVoice(duration, 0);
      playWizardCelesta(659.25, 0.24, 0.026, 0.08);
      return;
    }
    if (isLotrAudioActive()) {
      playCatPurrVoice(duration, 0);
      const r = getLotrAudioRealm();
      const f = r === "mordor" ? 293.66 : r === "minas" ? 440.0 : r === "rivendell" ? 523.25 : 392.0;
      playLotrHarpPluck(f, 0.24, 0.032, 0.08);
      return;
    }
    playCatPurrVoice(duration, 0);
  },
  catWake(charId = "") {
    this.catMeow("normal", charId);
  },
  catTired(charId = "") {
    if (!isCatSoundOn()) return;
    markSfx();
    if (isChiikawaAudioActive()) {
      playChiikawaCharSound(charId || "chiikawa", "tired");
      return;
    }

    const v = this._catTiredIdx++ % 2;
    playPaperBrush(720, 0.2, 0.045, 0, 0x7705 + v);
    if (v === 0) {
      playCatMeowVoice({ delay: 0.04, fStart: 640, fPeak: 740, fEnd: 500, dur: 0.46, peakAt: 0.24, breathy: true, gain: 0.11 });
    } else {
      playCatMeowVoice({ delay: 0.03, fStart: 680, fPeak: 760, fEnd: 540, dur: 0.28, peakAt: 0.25, breathy: true, gain: 0.105 });
      playCatMeowVoice({ delay: 0.3, fStart: 600, fPeak: 660, fEnd: 490, dur: 0.36, peakAt: 0.22, breathy: true, gain: 0.105 });
    }
  },
  catCoin(charId = "usagi") {
    if (!isCatSoundOn()) return;
    markSfx();
    if (isChiikawaAudioActive()) {
      playChiikawaCharSound(charId || "usagi", "happy");
      playCleanChime(1568.0, 0.14, 0.042, 0.30, 2.0);
      return;
    }
    if (isLotrAudioActive()) {
      playLotrPropAccent(charId || "usagi");
    }
    playCatMeowVoice({ fStart: 700, fPeak: 1140, fEnd: 860, dur: 0.3, peakAt: 0.42, gain: 0.12 });
    playCleanChime(1318.5, 0.12, 0.06, 0.14, 2.0);
    playCleanChime(1760.0, 0.18, 0.065, 0.21, 2.0);
  },
  catGlassOpen() {
    if (!isCatSoundOn()) return;
    markSfx();
    if (isChiikawaAudioActive()) {
      playChiikawaCharSound("momonga", "open");
      playCleanChime(1568.0, 0.15, 0.036, 0.32, 2.4);
      return;
    }
    if (isWizardAudioActive()) {
      playWizardWandSpark(true, 0.048, 0);
    }
    if (isLotrAudioActive()) {
      playLotrStoneClick(0.92, 0, 0.11);
      playLotrPropAccent("momonga");
    }
    playCatMeowVoice({ fStart: 680, fPeak: 1140, fEnd: 880, dur: 0.3, peakAt: 0.44, gain: 0.12 });
    playCleanChime(1046.5, 0.16, 0.05, 0.1, 2.5);
    playCleanChime(1568.0, 0.2, 0.045, 0.17, 2.5);
  },
  catGlassClose() {
    if (!isCatSoundOn()) return;
    markSfx();
    if (isChiikawaAudioActive()) {
      playChiikawaCharSound("momonga", "snuggle");
      return;
    }
    if (isWizardAudioActive()) {
      playWizardWandSpark(false, 0.042, 0);
      playCatMeowVoice({ delay: 0.09, fStart: 600, fPeak: 680, fEnd: 490, dur: 0.44, peakAt: 0.22, breathy: true, gain: 0.105 });
      return;
    }
    if (isLotrAudioActive()) {
      playLotrStoneClick(0.76, 0, 0.12);
      if (getLotrAudioRealm() === "mordor") playLotrDrumThud(86, 0.14, 0.09, 0.04);
      playPaperBrush(660, 0.20, 0.045, 0.05, 0x7719);
      playCatMeowVoice({ delay: 0.09, fStart: 600, fPeak: 680, fEnd: 490, dur: 0.44, peakAt: 0.22, breathy: true, gain: 0.105 });
      return;
    }
    playVoiceStrike("marble", 0.78, 0, 0.72);
    playPaperBrush(660, 0.22, 0.05, 0.05, 0x7719);
    playCatMeowVoice({ delay: 0.09, fStart: 600, fPeak: 680, fEnd: 490, dur: 0.44, peakAt: 0.22, breathy: true, gain: 0.105 });
  },
  catKeyTap() {
    if (!isCatSoundOn()) return;
    markSfx();
    if (isLotrAudioActive()) {
      playLotrPropAccent("hachiware");
      playCatMeowVoice({ delay: 0.09, fStart: 620, fPeak: 1000, fEnd: 760, dur: 0.28, peakAt: 0.42, gain: 0.12 });
      return;
    }
    playVoiceStrike("tactile", 1.32, 0, 0.6);
    playVoiceStrike("tactile", 1.44, 0.055, 0.55);
    if (isChiikawaAudioActive()) {
      playChiikawaCharSound("hachiware", "normal");
      return;
    }
    playCatMeowVoice({ delay: 0.09, fStart: 620, fPeak: 1000, fEnd: 760, dur: 0.28, peakAt: 0.42, gain: 0.12 });
  },
  catGlassSqueak() {
    if (!isCatSoundOn()) return;
    markSfx();
    playPaperBrush(2350, 0.065, 0.02, 0, 0x5531);
    playCleanChime(2180, 0.055, 0.016, 0.03, 1.5);
  },
  catKnock() {
    if (!isCatSoundOn()) return;
    markSfx();
    if (isChiikawaAudioActive()) {
      playChiikawaCharSound("momonga", "knock");
      return;
    }
    if (isLotrAudioActive()) {
      playLotrStoneClick(1.28, 0, 0.11);
      playLotrStoneClick(1.40, 0.09, 0.09);
      playCatMeowVoice({ delay: 0.14, fStart: 640, fPeak: 1140, fEnd: 940, dur: 0.22, peakAt: 0.54, gain: 0.105 });
      return;
    }
    playVoiceStrike("marble", 1.55, 0, 0.44);
    playVoiceStrike("marble", 1.68, 0.085, 0.40);
    playCatMeowVoice({ delay: 0.14, fStart: 640, fPeak: 1140, fEnd: 940, dur: 0.22, peakAt: 0.54, gain: 0.105 });
  },
  catDizzy() {
    if (!isCatSoundOn()) return;
    markSfx();
    if (isChiikawaAudioActive()) {
      playChiikawaCharSound("momonga", "dizzy");
      return;
    }
    if (isLotrAudioActive()) {
      if (getLotrAudioRealm() === "mordor") {
        playLotrDrumThud(84, 0.14, 0.08, 0);
        playLotrStoneClick(0.85, 0.08, 0.075);
      } else {
        playLotrHarpPluck(587.33, 0.14, 0.05, 0);
        playLotrHarpPluck(493.88, 0.15, 0.048, 0.08);
        playLotrHarpPluck(392.0, 0.20, 0.045, 0.16);
      }
    }
    playCatMeowVoice({ fStart: 540, fPeak: 760, fEnd: 450, dur: 0.36, peakAt: 0.36, breathy: true, gain: 0.09 });
  },
  catSquirrelFx(mood = "cuteBeg") {
    if (!isCatSoundOn() || !isChiikawaAudioActive()) return;
    markSfx();
    playChiikawaCharSound("momonga", mood);
  },
};


document.addEventListener("pointercancel", releasePressedEl, { passive: true });
document.addEventListener("scroll", releasePressedEl, { passive: true, capture: true });

// Hiệu ứng & Chuyển động
function isRichFx() {
  return (state.fxLevel || "rich") !== "minimal" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}


// ============================
// MÀU CHỦ ĐẠO (AMBIENT GLOW) + NHẬN DIỆN BẢN ĐB (HOLO) + NGHIÊNG 3D
// ============================
const dominantColorCache = new Map();
const dominantColorPending = new Map();

function pubFallbackRGB(pub) {
  if (pub === "Trẻ") return [168, 58, 47];
  if (pub === "Kim Đồng") return [46, 82, 120];
  if (pub === "IPM") return [47, 93, 80];
  if (pub === "Nhã Nam") return [143, 100, 36];
  return [122, 92, 68];
}

function extractDominantColor(imgSrc, fallbackPub = "Khác") {
  const fb = pubFallbackRGB(fallbackPub);
  if (!imgSrc) return Promise.resolve(fb);
  const cacheKey = imgSrc.length > 120 ? hashStringFast(imgSrc) : imgSrc;
  if (dominantColorCache.has(cacheKey)) {
    return Promise.resolve(dominantColorCache.get(cacheKey));
  }
  if (dominantColorPending.has(cacheKey)) {
    return dominantColorPending.get(cacheKey);
  }
  const p = new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    const finish = (rgb) => {
      if (dominantColorCache.size >= 400) {
        const firstKey = dominantColorCache.keys().next().value;
        if (firstKey !== undefined) dominantColorCache.delete(firstKey);
      }
      dominantColorCache.set(cacheKey, rgb);
      dominantColorPending.delete(cacheKey);
      resolve(rgb);
    };
    img.onload = () => {
      let c = null;
      try {
        c = document.createElement("canvas");
        c.width = 16;
        c.height = 16;
        const ctx = c.getContext("2d", { willReadFrequently: true });
        ctx.drawImage(img, 0, 0, 16, 16);
        const data = ctx.getImageData(0, 0, 16, 16).data;
        releaseCanvas(c);
        c = null;
        let rSum = 0, gSum = 0, bSum = 0, wSum = 0;
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3];
          if (a < 120) continue;
          const max = Math.max(r, g, b);
          const min = Math.min(r, g, b);
          const lum = (max + min) / 510;
          if (lum < 0.08 || lum > 0.94) continue;
          const sat = max === min ? 0 : (max - min) / (1 - Math.abs(2 * lum - 1)) / 255;
          const weight = 0.25 + sat * 2.2;
          rSum += r * weight;
          gSum += g * weight;
          bSum += b * weight;
          wSum += weight;
        }
        if (wSum > 0) {
          finish([Math.round(rSum / wSum), Math.round(gSum / wSum), Math.round(bSum / wSum)]);
          return;
        }
      } catch {
        releaseCanvas(c);
      }
      finish(fb);
    };
    img.onerror = () => finish(fb);
    img.src = imgSrc;
  });
  dominantColorPending.set(cacheKey, p);
  return p;
}

const HOLO_REGEX = /limited|đặc biệt|ban db|bản đb|boxset|box\b|artbook|bìa cứng|giới hạn|special|collector|deluxe|hologram/i;
const BOXSET_REGEX = /boxset|box\s*set|\bbox\b|hộp\s*cứng|hộp\s*box/i;

function isSpecialSection(sec) {
  return Boolean(sec && HOLO_REGEX.test(`${sec.name || ""} ${sec.note || ""}`));
}

function getSpecialBadgeLabel(sec, vol = null) {
  const txt = `${sec?.name || ""} ${sec?.note || ""} ${vol?.title || ""} ${vol?.note || ""}`;
  if (BOXSET_REGEX.test(txt)) return "BOXSET";
  if (HOLO_REGEX.test(txt)) return "LIMITED";
  return "";
}

function getDistinctVolumeCount(s) {
  if (!s) return 0;
  const vols = getAllSeriesVolumes(s);
  const nums = new Set();
  let unnumbered = 0;
  for (let i = 0; i < vols.length; i++) {
    const n = Number(vols[i].number);
    if (Number.isFinite(n) && n > 0) nums.add(n);
    else unnumbered++;
  }
  return nums.size + unnumbered;
}

function isSeriesFull(s) {
  if (!s) return false;
  if (s.status === "Đã full") return true;
  const tot = Math.round(Number(s.totalVolumes) || 0);
  if (tot > 0 && getDistinctVolumeCount(s) >= tot) return true;
  return false;
}

function rgbToSpinePalette(rgb) {
  let [r, g, b] = rgb || [78, 70, 64];
  const isWarmLight = typeof isDarkTheme === "function" ? !isDarkTheme() : false;
  const maxC = Math.max(r, g, b);
  const minC = Math.min(r, g, b);
  if (maxC > minC) {
    const mid = (maxC + minC) / 2;
    const satBoost = isWarmLight ? 1.44 : 1.28;
    r = Math.min(255, Math.max(0, Math.round(mid + (r - mid) * satBoost)));
    g = Math.min(255, Math.max(0, Math.round(mid + (g - mid) * satBoost)));
    b = Math.min(255, Math.max(0, Math.round(mid + (b - mid) * satBoost)));
  }
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

  if (isWarmLight) {
    // Tone Giấy ấm: gáy sách pastel dịu nhẹ, hài hòa với nền giấy kem & kệ gỗ mật ong
    const targetLum = 0.56;
    const factor = lum > 0.06 ? Math.min(2.0, Math.max(0.65, targetLum / lum)) : 1.4;
    const baseR = Math.min(235, Math.max(70, Math.round(r * factor)));
    const baseG = Math.min(235, Math.max(70, Math.round(g * factor)));
    const baseB = Math.min(235, Math.max(70, Math.round(b * factor)));
    const mix = (c, target, t) => Math.round(c * (1 - t) + target * t);
    const capTopR = mix(baseR, 255, 0.68), capTopG = mix(baseG, 249, 0.68), capTopB = mix(baseB, 238, 0.68);
    const capBotR = mix(baseR, 246, 0.56), capBotG = mix(baseG, 236, 0.56), capBotB = mix(baseB, 218, 0.56);
    const bgTopR = mix(baseR, 252, 0.6), bgTopG = mix(baseG, 244, 0.6), bgTopB = mix(baseB, 228, 0.6);
    const bgBotR = mix(baseR, 238, 0.5), bgBotG = mix(baseG, 224, 0.5), bgBotB = mix(baseB, 200, 0.5);
    const accR = mix(baseR, 210, 0.34), accG = mix(baseG, 186, 0.34), accB = mix(baseB, 154, 0.34);
    const pillR = mix(baseR, 255, 0.74), pillG = mix(baseG, 250, 0.74), pillB = mix(baseB, 240, 0.74);
    return {
      bg: `linear-gradient(180deg, rgb(${bgTopR},${bgTopG},${bgTopB}) 0%, rgb(${bgBotR},${bgBotG},${bgBotB}) 100%)`,
      cap: `linear-gradient(180deg, rgb(${capTopR},${capTopG},${capTopB}) 0%, rgb(${capBotR},${capBotG},${capBotB}) 100%)`,
      slice: `rgb(${bgBotR},${bgBotG},${bgBotB})`,
      accent: `rgb(${accR},${accG},${accB})`,
      pill: `rgba(${pillR},${pillG},${pillB},0.92)`,
    };
  }

  // Đèn bàn & Xanh đêm: giữ tông trầm sang kiểu gáy truyện in matte
  const targetLum = 0.27;
  const factor = lum > 0.05 ? Math.min(1.45, Math.max(0.36, targetLum / lum)) : 1.1;
  const dr = Math.min(165, Math.max(28, Math.round(r * factor)));
  const dg = Math.min(165, Math.max(28, Math.round(g * factor)));
  const db = Math.min(165, Math.max(28, Math.round(b * factor)));
  const botR = Math.max(18, Math.round(dr * 0.7));
  const botG = Math.max(18, Math.round(dg * 0.7));
  const botB = Math.max(18, Math.round(db * 0.7));
  const slR = Math.max(16, Math.round(dr * 0.62));
  const slG = Math.max(16, Math.round(dg * 0.62));
  const slB = Math.max(16, Math.round(db * 0.62));
  const accR = Math.min(245, Math.round(dr * 1.55 + 32));
  const accG = Math.min(245, Math.round(dg * 1.55 + 32));
  const accB = Math.min(245, Math.round(db * 1.55 + 32));
  const capR = Math.max(24, Math.round(dr * 0.62));
  const capG = Math.max(18, Math.round(dg * 0.56));
  const capB = Math.max(16, Math.round(db * 0.54));
  return {
    bg: `linear-gradient(180deg, rgb(${dr},${dg},${db}) 0%, rgb(${botR},${botG},${botB}) 100%)`,
    cap: `linear-gradient(180deg, rgba(${capR + 18},${capG + 14},${capB + 12},0.96) 0%, rgba(${capR},${capG},${capB},0.98) 100%)`,
    slice: `rgb(${slR},${slG},${slB})`,
    accent: `rgb(${accR},${accG},${accB})`,
    pill: `rgba(54, 44, 40, 0.78)`,
  };
}

// Hiệu ứng nghiêng bìa 3D + Hologram (cache rect 1 lần + gộp cập nhật theo rAF, không ép layout)
let activeTiltEl = null;
let activeTiltRect = null;
let tiltRafId = 0;
let pendingTiltX = 0;
let pendingTiltY = 0;

function resetTiltEl(el) {
  if (tiltRafId) {
    cancelAnimationFrame(tiltRafId);
    tiltRafId = 0;
  }
  activeTiltRect = null;
  if (!el) return;
  el.classList.remove("tilting");
  el.style.transform = "";
}

function flushTiltFrame() {
  tiltRafId = 0;
  const cover = activeTiltEl;
  const rect = activeTiltRect;
  if (!cover || !rect || !rect.width || !rect.height) return;
  const nx = Math.max(0, Math.min(1, (pendingTiltX - rect.left) / rect.width));
  const ny = Math.max(0, Math.min(1, (pendingTiltY - rect.top) / rect.height));
  const rotY = (nx - 0.5) * 18;
  const rotX = (0.5 - ny) * 14;
  cover.classList.add("tilting");
  cover.style.setProperty("--mx", nx.toFixed(3));
  cover.style.setProperty("--my", ny.toFixed(3));
  cover.style.transform = `perspective(520px) rotateX(${rotX.toFixed(1)}deg) rotateY(${rotY.toFixed(1)}deg) scale(1.02)`;
}

document.addEventListener(
  "pointermove",
  (e) => {
    if (!isRichFx()) return;
    if (e.pointerType === "touch") return;
    const cover = e.target && e.target.closest ? e.target.closest(".book-cover, .vol-card-media, .ambient-cover") : null;
    if (activeTiltEl && activeTiltEl !== cover) {
      resetTiltEl(activeTiltEl);
      activeTiltEl = null;
    }
    if (!cover) return;
    if (activeTiltEl !== cover || !activeTiltRect) {
      activeTiltEl = cover;
      activeTiltRect = cover.getBoundingClientRect();
    }
    pendingTiltX = e.clientX;
    pendingTiltY = e.clientY;
    if (!tiltRafId) {
      tiltRafId = requestAnimationFrame(flushTiltFrame);
    }
  },
  { passive: true }
);

["pointerup", "pointercancel", "pointerleave"].forEach((evt) => {
  document.addEventListener(
    evt,
    () => {
      if (activeTiltEl) {
        resetTiltEl(activeTiltEl);
        activeTiltEl = null;
      }
    },
    { passive: true }
  );
});

window.addEventListener(
  "scroll",
  () => {
    if (activeTiltEl) {
      resetTiltEl(activeTiltEl);
      activeTiltEl = null;
    }
  },
  { passive: true, capture: true }
);

// Nghiêng nhẹ ảnh bìa hero trong modal (tắt hẳn xin quyền cảm biến trên iOS để không bao giờ bật popup hỏi quyền chuyển động & hướng)
function attachHeroGyroTilt(coverEl) {
  if (!coverEl || !isRichFx() || !("DeviceOrientationEvent" in window)) return () => {};
  // iOS Safari yêu cầu requestPermission() và bật popup hệ thống khó chịu -> bỏ qua luôn trên iOS
  if (typeof DeviceOrientationEvent.requestPermission === "function") return () => {};
  let disposed = false;
  const onOrient = (ev) => {
    if (disposed || !coverEl.isConnected) {
      window.removeEventListener("deviceorientation", onOrient);
      return;
    }
    if (ev.gamma === null || ev.beta === null) return;
    const gx = Math.max(-18, Math.min(18, ev.gamma)) / 18;
    const gy = Math.max(-18, Math.min(18, ev.beta - 42)) / 18;
    coverEl.style.setProperty("--mx", (0.5 + gx * 0.45).toFixed(3));
    coverEl.style.setProperty("--my", (0.5 + gy * 0.45).toFixed(3));
    coverEl.style.transform = `perspective(520px) rotateX(${(-gy * 9).toFixed(1)}deg) rotateY(${(gx * 11).toFixed(1)}deg)`;
  };
  window.addEventListener("deviceorientation", onOrient, { passive: true });
  return () => {
    disposed = true;
    window.removeEventListener("deviceorientation", onOrient);
  };
}

function applyFxLevel() {
  document.documentElement.setAttribute("data-fx", isRichFx() ? "rich" : "minimal");
}

function spawnCelebration(originX, originY, count = 14) {
  if (!isRichFx()) return;
  const cx = typeof originX === "number" ? originX : window.innerWidth / 2;
  const cy = typeof originY === "number" ? originY : window.innerHeight * 0.42;
  const colors = typeof getUiSurfaceId === "function" && getUiSurfaceId() === "chiikawa"
    ? ["#F28CA3", "#F2C44E", "#7EC8F6", "#68BC7E", "#FFACC0", "#FFE27A"]
    : ["#9E472A", "#2F5D50", "#CCA05C", "#CE6E4E", "#62A08D", "#D9A84E"];
  for (let i = 0; i < count; i++) {
    const p = document.createElement("span");
    p.className = "fx-particle";
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
    const dist = 36 + Math.random() * 68;
    const tx = Math.cos(angle) * dist;
    const ty = Math.sin(angle) * dist - 18;
    const rot = Math.round((Math.random() - 0.5) * 320);
    const w = 5 + Math.round(Math.random() * 4);
    const h = 4 + Math.round(Math.random() * 5);
    p.style.left = cx + "px";
    p.style.top = cy + "px";
    p.style.width = w + "px";
    p.style.height = h + "px";
    p.style.background = colors[i % colors.length];
    p.style.setProperty("--tx", `${tx.toFixed(1)}px`);
    p.style.setProperty("--ty", `${ty.toFixed(1)}px`);
    p.style.setProperty("--rot", `${rot}deg`);
    document.body.appendChild(p);
    setTimeout(() => p.remove(), 660);
  }
}

function spawnCelebrationFromEl(el, count = 14) {
  if (!el) return spawnCelebration(undefined, undefined, count);
  const r = el.getBoundingClientRect();
  spawnCelebration(r.left + r.width / 2, r.top + r.height / 2, count);
}

function triggerThemeWash(btnEl, toDark) {
  if (!isRichFx()) return;
  const wave = document.createElement("div");
  wave.className = "theme-wave";
  let ox = "80%";
  let oy = "28px";
  if (btnEl) {
    const r = btnEl.getBoundingClientRect();
    ox = `${Math.round(r.left + r.width / 2)}px`;
    oy = `${Math.round(r.top + r.height / 2)}px`;
  }
  wave.style.background = toDark
    ? `radial-gradient(circle at ${ox} ${oy}, rgba(20, 19, 18, 0.72), transparent 64%)`
    : `radial-gradient(circle at ${ox} ${oy}, rgba(246, 245, 241, 0.85), transparent 64%)`;
  wave.style.transformOrigin = `${ox} ${oy}`;
  document.body.appendChild(wave);
  setTimeout(() => wave.remove(), 480);
}

function animateCountUp(el, targetVal, fmtFn = fmtMoney, duration = 460) {
  if (!el) return;
  if (!isRichFx() || targetVal === 0) {
    el.textContent = fmtFn(targetVal);
    return;
  }
  const start = performance.now();
  const sign = targetVal < 0 ? -1 : 1;
  const absTarget = Math.abs(targetVal);
  const step = (now) => {
    const progress = Math.min(1, (now - start) / duration);
    // easeOutCubic
    const eased = 1 - Math.pow(1 - progress, 3);
    const cur = Math.round(absTarget * eased) * sign;
    el.textContent = fmtFn(cur);
    if (progress < 1) requestAnimationFrame(step);
    else el.textContent = fmtFn(targetVal);
  };
  requestAnimationFrame(step);
}

// Topbar scroll shadow
const topbarEl = document.querySelector(".topbar");
window.addEventListener(
  "scroll",
  () => {
    if (topbarEl) topbarEl.classList.toggle("scrolled", window.scrollY > 6);
  },
  { passive: true }
);

// 3 Bảng màu gốc (Giấy ấm, Đèn bàn, Xanh đêm) + Khung cảnh riêng cho từng chủ đề Phim (Harry Potter có đủ 4 nhà!)
const THEME_LIST = [
  { id: "light", label: "Giấy ấm", bg: "#FBF4E2", dot: "#F2D7A4", ink: "#3B2818", dark: false },
  { id: "dark", label: "Đèn bàn", bg: "#141312", dot: "#2A2622", ink: "#EDEAE3", dark: true },
  { id: "midnight", label: "Xanh đêm", bg: "#0E1521", dot: "#1E304D", ink: "#E8F0FA", dark: true },
];

const SURFACE_LIST = [
  { id: "classic", label: "Ban đầu", group: "style" },
  { id: "glass", label: "Kính lõm", group: "style" },
  { id: "emboss", label: "Dập nổi", group: "style" },
  { id: "manga", label: "Bóng cứng", group: "style" },
  { id: "scifi", label: "Star Wars", group: "movie" },
  { id: "wizard", label: "Harry Potter", group: "movie" },
  { id: "lotr", label: "Lord of the Rings", group: "movie" },
  { id: "chiikawa", label: "Chiikawa", group: "movie" },
];

const SURFACE_THEME_PALETTES = {
  scifi: {
    groupLabel: "Chiến tuyến (Star Wars)",
    items: [
      { id: "dark", label: "Death Star", bg: "#090B10", dot: "#E8282E", ink: "#F2F5FA", dark: true },
      { id: "midnight", label: "Rebel Base", bg: "#050B18", dot: "#38BDF8", ink: "#EAF5FF", dark: true },
      { id: "light", label: "Stormtrooper", bg: "#E4EAF2", dot: "#1E293B", ink: "#121A26", dark: false },
      { id: "sand", label: "Tatooine", bg: "#EBDCC0", dot: "#D97706", ink: "#2A1F14", dark: false },
    ],
  },
  wizard: {
    groupLabel: "4 Nhà Hogwarts (Harry Potter)",
    items: [
      { id: "dark", label: "Gryffindor", bg: "#1B090C", dot: "#B8232A", ink: "#F5CA5C", dark: true },
      { id: "emerald", label: "Slytherin", bg: "#07150F", dot: "#1E7F4E", ink: "#DCE9EE", dark: true },
      { id: "midnight", label: "Ravenclaw", bg: "#070E1F", dot: "#255BB2", ink: "#E6B46A", dark: true },
      { id: "light", label: "Hufflepuff", bg: "#F4E2A6", dot: "#E6AE1E", ink: "#211B12", dark: false },
    ],
  },
  lotr: {
    groupLabel: "4 Vùng đất (Lord of the Rings)",
    items: [
      { id: "light", label: "The Shire", bg: "#ECE6D4", dot: "#2C6E44", ink: "#1E2820", dark: false },
      { id: "ice", label: "Minas Tirith", bg: "#EEF1F5", dot: "#4A6A8F", ink: "#182230", dark: false },
      { id: "midnight", label: "Rivendell", bg: "#060D1A", dot: "#8BC2F5", ink: "#ECF4FD", dark: true },
      { id: "dark", label: "Mordor", bg: "#0D0A09", dot: "#E47A26", ink: "#FFCB6B", dark: true },
    ],
  },
  chiikawa: {
    groupLabel: "4 Nhân vật (Chiikawa)",
    items: [
      { id: "light", label: "Chiikawa", bg: "#FFFBF2", dot: "#F28CA3", ink: "#362A29", dark: false },
      { id: "sand", label: "Usagi", bg: "#FDF6DF", dot: "#F2C44E", ink: "#3B2B22", dark: false },
      { id: "ice", label: "Momonga", bg: "#F2F9FF", dot: "#7EC8F6", ink: "#30282A", dark: false },
      { id: "dark", label: "Hachiware", bg: "#131926", dot: "#68B5F0", ink: "#EEF5FF", dark: true },
    ],
  },
};

function getUiSurfaceId(raw = state?.uiSurface) {
  return SURFACE_LIST.some((s) => s.id === raw) ? raw : "classic";
}

function getThemeListForSurface(surfaceId = null) {
  const sf = getUiSurfaceId(surfaceId || state?.uiSurface);
  const pal = SURFACE_THEME_PALETTES[sf];
  return pal && Array.isArray(pal.items) ? pal.items : THEME_LIST;
}

function getThemeInfo(id = state.theme, surfaceId = null) {
  const sf = getUiSurfaceId(surfaceId || state?.uiSurface);
  const list = getThemeListForSurface(sf);
  const hit = list.find((t) => t.id === id);
  if (hit) return hit;
  if (id === "emerald" || id === "midnight") {
    return list.find((t) => t.id === "dark") || list[0];
  }
  if (id === "sand" || id === "ice") {
    return list.find((t) => t.id === "light") || list[0];
  }
  return list[0];
}

function getThemeGroupLabel(surfaceId = null) {
  const sf = getUiSurfaceId(surfaceId || state?.uiSurface);
  return SURFACE_THEME_PALETTES[sf]?.groupLabel || "Bảng màu giấy (giao diện)";
}

function getThemeToastText(themeId = state.theme, surfaceId = null) {
  const sf = getUiSurfaceId(surfaceId || state?.uiSurface);
  const info = getThemeInfo(themeId, sf);
  const surfObj = SURFACE_LIST.find((s) => s.id === sf);
  if (SURFACE_THEME_PALETTES[sf] && surfObj) {
    return `${surfObj.label}: ${info.label}`;
  }
  return `Bảng màu: ${info.label}`;
}

function isDarkTheme() {
  return getThemeInfo().dark;
}

function syncMetaThemeColor() {
  const meta = document.getElementById("metaThemeColor");
  if (!meta) return;
  const info = getThemeInfo();
  meta.setAttribute("content", info.bg);
}

function syncThemeButtonUI() {
  const info = getThemeInfo();
  const lbl = document.getElementById("themeLabel");
  if (lbl) lbl.textContent = info.label;
  const dot = document.getElementById("themeDotMini");
  if (dot) dot.style.background = info.dot;
  const btn = document.getElementById("themeBtn");
  if (btn) btn.title = `Đổi ${getThemeGroupLabel().toLowerCase()}`;
}

function applyUiSurface() {
  const sf = getUiSurfaceId();
  const info = getThemeInfo(state.theme, sf);
  if (state.theme !== info.id) {
    state.theme = info.id;
  }
  document.documentElement.setAttribute("data-surface", sf);
  document.documentElement.setAttribute("data-theme", info.id);
  window._cachedSurface = sf;
  window._cachedTheme = info.id;
  syncThemeButtonUI();
  syncMetaThemeColor();
  if (typeof window._syncNoriSurfaceCache === "function") window._syncNoriSurfaceCache();
  if (appReady && typeof refreshCabinetStaticBg === "function") {
    refreshCabinetStaticBg();
  }
}

function applyTheme() {
  const sf = getUiSurfaceId();
  const info = getThemeInfo(state.theme, sf);
  if (state.theme !== info.id) {
    state.theme = info.id;
  }
  document.documentElement.setAttribute("data-theme", info.id);
  window._cachedTheme = info.id;
  applyUiSurface();
  syncThemeButtonUI();
  syncMetaThemeColor();
  if (appReady && state.bookView === "shelf" && typeof renderBooks === "function") {
    renderBooks();
  }
  if (appReady && typeof refreshCabinetStaticBg === "function") {
    refreshCabinetStaticBg();
  }
}

// Modal helpers (with smooth open/close & drill-down step transition)
const modalBackdrop = document.getElementById("modalBackdrop");
const modalTitleEl = document.getElementById("modalTitle");
const modalBodyEl = document.getElementById("modalBody");

let currentModalCleanup = null;
let modalCloseTimer = null;
let modalUnlockShellTimer = null;
let lastModalCloseAt = 0;
let lastModalStepAt = 0;
let modalDirty = false;
let modalDirtyGuardFn = null;
let modalOpenSeq = 0;

function claimModalOpenToken() {
  return ++modalOpenSeq;
}

function isModalOpenTokenCurrent(tok) {
  return tok === modalOpenSeq;
}

function setModalDirtyGuard(fnOrMsg = null) {
  if (typeof fnOrMsg === "function") {
    modalDirtyGuardFn = fnOrMsg;
  } else if (typeof fnOrMsg === "string" && fnOrMsg) {
    modalDirtyGuardFn = () => fnOrMsg;
  } else {
    modalDirtyGuardFn = null;
  }
}

// ============================
// HỘP THOẠI ĐỒNG BỘ GIAO DIỆN KÍNH LÕM (THAY THẾ confirm() / prompt() / alert() CỦA IOS)
// ============================
let _appDialogQueue = Promise.resolve();
let _appDialogActiveClose = null;

function _openAppDialogInternal({ mode = "confirm", title = "Xác nhận", message = "", defaultValue = "", placeholder = "", okText = "Đồng ý", cancelText = "Huỷ", danger = false, inputMode = "text" } = {}) {
  return new Promise((resolve) => {
    const bd = document.getElementById("appDialogBackdrop");
    const titleEl = document.getElementById("appDialogTitle");
    const msgEl = document.getElementById("appDialogMsg");
    const inpEl = document.getElementById("appDialogInput");
    const okBtn = document.getElementById("appDialogOkBtn");
    const cancelBtn = document.getElementById("appDialogCancelBtn");

    if (!bd || !titleEl || !msgEl || !inpEl || !okBtn || !cancelBtn) {
      if (mode === "prompt") resolve(window.prompt(message, defaultValue));
      else if (mode === "alert") { window.alert(message); resolve(true); }
      else resolve(window.confirm(message));
      return;
    }

    titleEl.textContent = title;
    msgEl.textContent = message;
    okBtn.textContent = okText;
    cancelBtn.textContent = cancelText;
    okBtn.classList.toggle("btn-danger-solid", Boolean(danger));
    okBtn.classList.toggle("btn-primary", !danger);
    cancelBtn.style.display = mode === "alert" ? "none" : "";

    if (mode === "prompt") {
      inpEl.style.display = "block";
      inpEl.value = String(defaultValue ?? "");
      inpEl.placeholder = placeholder || "";
      inpEl.setAttribute("inputmode", inputMode || "text");
    } else {
      inpEl.style.display = "none";
      inpEl.value = "";
    }

    let settled = false;
    const finish = (val) => {
      if (settled) return;
      settled = true;
      _appDialogActiveClose = null;
      bd.classList.remove("open");
      okBtn.removeEventListener("click", onOk);
      cancelBtn.removeEventListener("click", onCancel);
      bd.removeEventListener("click", onBackdropClick);
      document.removeEventListener("keydown", onKey, true);
      resolve(val);
    };

    const onOk = () => {
      if (performance.now() - lastSfxAt >= 110) SFX.tap();
      if (mode === "prompt") finish(inpEl.value);
      else finish(true);
    };
    const onCancel = () => {
      if (performance.now() - lastSfxAt >= 110) SFX.close();
      if (mode === "prompt") finish(null);
      else finish(false);
    };
    const onBackdropClick = (e) => {
      if (e.target === bd) onCancel();
    };
    const onKey = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        onCancel();
      } else if (e.key === "Enter") {
        e.preventDefault();
        e.stopPropagation();
        onOk();
      }
    };

    _appDialogActiveClose = onCancel;
    okBtn.addEventListener("click", onOk);
    cancelBtn.addEventListener("click", onCancel);
    bd.addEventListener("click", onBackdropClick);
    document.addEventListener("keydown", onKey, true);

    bd.classList.add("open");
    SFX.open();
    if (mode === "prompt") {
      setTimeout(() => {
        inpEl.focus();
        try { inpEl.select(); } catch {}
      }, 40);
    }
  });
}

function appConfirm(message, opts = {}) {
  const isDel = opts.danger ?? /xoá|bỏ|đặt lại|ghi đè/i.test(String(message || ""));
  const run = () =>
    _openAppDialogInternal({
      mode: "confirm",
      title: opts.title || (isDel ? "Xác nhận xoá" : "Xác nhận"),
      message: String(message || ""),
      okText: opts.okText || (isDel ? "Xoá / Tiếp tục" : "Đồng ý"),
      cancelText: opts.cancelText || "Huỷ",
      danger: Boolean(isDel),
    });
  const p = _appDialogQueue.then(run, run);
  _appDialogQueue = p.catch(() => {});
  return p;
}

function appPrompt(message, defaultValue = "", opts = {}) {
  const run = () =>
    _openAppDialogInternal({
      mode: "prompt",
      title: opts.title || "Nhập thông tin",
      message: String(message || ""),
      defaultValue,
      placeholder: opts.placeholder || "",
      okText: opts.okText || "Lưu",
      cancelText: opts.cancelText || "Huỷ",
      inputMode: opts.inputMode || "text",
    });
  const p = _appDialogQueue.then(run, run);
  _appDialogQueue = p.catch(() => {});
  return p;
}

function appAlert(message, opts = {}) {
  const run = () =>
    _openAppDialogInternal({
      mode: "alert",
      title: opts.title || "Thông báo",
      message: String(message || ""),
      okText: opts.okText || "Đã hiểu",
      danger: Boolean(opts.danger),
    });
  const p = _appDialogQueue.then(run, run);
  _appDialogQueue = p.catch(() => {});
  return p;
}

async function checkModalDiscardConfirmed() {
  if (typeof modalDirtyGuardFn === "function") {
    const res = modalDirtyGuardFn();
    if (typeof res === "string" && res) {
      return await appConfirm(res, { title: "Đóng bảng?", okText: "Đóng & Bỏ", danger: true });
    }
    if (res === true) {
      return await appConfirm("Bạn đang làm dở — đóng bảng sẽ mất thay đổi chưa lưu. Tiếp tục?", { title: "Đóng bảng?", okText: "Đóng & Bỏ", danger: true });
    }
  }
  if (modalDirty && modalBodyEl && modalBodyEl.querySelector("form")) {
    return await appConfirm("Bạn đang nhập dở — đóng bảng sẽ mất thông tin chưa lưu. Tiếp tục?", { title: "Đóng bảng?", okText: "Đóng & Bỏ", danger: true });
  }
  return true;
}

async function requestCloseModal(e) {
  if (e && typeof e.preventDefault === "function") {
    e.preventDefault();
    e.stopPropagation();
  }
  if (!modalBackdrop.classList.contains("open") || modalBackdrop.classList.contains("closing")) return;
  if (!(await checkModalDiscardConfirmed())) return;
  closeModal();
}

modalBodyEl.addEventListener("input", (e) => {
  if (e.target && e.target.classList && e.target.classList.contains("cov-strip-search")) return;
  if (e.target && e.target.closest && e.target.closest("form")) {
    modalDirty = true;
  }
});
modalBodyEl.addEventListener("change", (e) => {
  if (e.target && e.target.classList && e.target.classList.contains("cov-strip-search")) return;
  if (e.target && e.target.closest && e.target.closest("form")) {
    modalDirty = true;
  }
});

// Helper lọc nhanh thanh chọn ảnh bộ truyện (.pin-cover-strip) dùng chung cho Săn kèo, Nhập kho & Quà
function wireCoverStripSearch(searchEl, stripEl) {
  if (!stripEl) return;
  const activeInit = stripEl.querySelector(".pin-cov-item.active:not([data-cov-keep])");
  if (activeInit) {
    requestAnimationFrame(() => {
      try { activeInit.scrollIntoView({ inline: "center", block: "nearest" }); } catch {}
    });
  }
  if (!searchEl) return;
  let emptyEl = stripEl.querySelector(".pin-cov-empty");
  if (!emptyEl) {
    emptyEl = document.createElement("div");
    emptyEl.className = "pin-cov-empty small-muted";
    emptyEl.textContent = "Không tìm thấy bộ truyện nào khớp.";
    emptyEl.style.display = "none";
    stripEl.appendChild(emptyEl);
  }
  const applyFilter = () => {
    const q = normVN(searchEl.value || "");
    const qComp = q.replace(/\s+/g, "");
    let matchedCount = 0;
    const items = stripEl.querySelectorAll(".pin-cov-item");
    items.forEach((btn) => {
      if (btn.dataset.covKeep === "1") {
        btn.style.display = "";
        return;
      }
      const hay = btn.dataset.covHay || normVN(btn.title || btn.textContent || "");
      const hayComp = hay.replace(/\s+/g, "");
      const ok = !q || hay.includes(q) || (qComp.length >= 2 && hayComp.includes(qComp));
      btn.style.display = ok ? "" : "none";
      if (ok) matchedCount++;
    });
    emptyEl.style.display = q && matchedCount === 0 ? "flex" : "none";
    if (q) stripEl.scrollLeft = 0;
  };
  searchEl.addEventListener("input", applyFilter);
  searchEl.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      const firstHit = [...stripEl.querySelectorAll(".pin-cov-item:not([data-cov-keep])")].find(
        (b) => b.style.display !== "none"
      );
      if (firstHit) firstHit.click();
    }
  });
}

let _modalHistPushed = false;
let _modalPopIgnore = false;

function _pushModalHistoryOnce() {
  if (_modalHistPushed || typeof history === "undefined" || typeof history.pushState !== "function") return;
  try {
    const prev = history.state && typeof history.state === "object" ? history.state : {};
    history.pushState({ ...prev, __tusachModal: 1 }, "");
    _modalHistPushed = true;
  } catch {}
}

function _popModalHistoryIfNeeded() {
  if (!_modalHistPushed) return;
  _modalHistPushed = false;
  if (typeof history !== "undefined" && history.state && history.state.__tusachModal) {
    _modalPopIgnore = true;
    try { history.back(); } catch { _modalPopIgnore = false; }
    setTimeout(() => { _modalPopIgnore = false; }, 160);
  }
}

window.addEventListener("popstate", () => {
  if (_modalPopIgnore) {
    _modalPopIgnore = false;
    return;
  }
  if (!_modalHistPushed) return;
  _modalHistPushed = false;
  const dlgBd = document.getElementById("appDialogBackdrop");
  if (dlgBd && dlgBd.classList.contains("open")) {
    if (typeof _appDialogActiveClose === "function") _appDialogActiveClose();
    if (modalBackdrop.classList.contains("open")) _pushModalHistoryOnce();
    return;
  }
  const imgOv = document.querySelector(".form-img-overlay");
  if (imgOv) {
    imgOv.remove();
    if (modalBackdrop.classList.contains("open")) _pushModalHistoryOnce();
    return;
  }
  const cropBd = document.getElementById("cropBackdrop");
  if (cropBd && cropBd.classList.contains("open")) {
    document.getElementById("cropCancelTopBtn")?.click();
    if (modalBackdrop.classList.contains("open")) _pushModalHistoryOnce();
    return;
  }
  if (modalBackdrop.classList.contains("open") && !modalBackdrop.classList.contains("closing")) {
    checkModalDiscardConfirmed().then((ok) => {
      if (ok) closeModal({ fromPopstate: true });
      else _pushModalHistoryOnce();
    });
  }
});

function openModal(title, html, onMount, onClose = null) {
  modalOpenSeq++;
  if (modalCloseTimer) {
    clearTimeout(modalCloseTimer);
    modalCloseTimer = null;
  }
  if (typeof currentModalCleanup === "function") {
    try { currentModalCleanup(); } catch {}
    currentModalCleanup = null;
  }
  modalDirty = false;
  modalDirtyGuardFn = null;
  const wasAlreadyOpen = modalBackdrop.classList.contains("open") && !modalBackdrop.classList.contains("closing");
  modalBackdrop.classList.remove("closing");
  modalTitleEl.textContent = title;
  modalBodyEl.classList.remove("has-ambient");
  modalBodyEl.style.removeProperty("--amb-rgb");
  modalBodyEl.innerHTML = html;
  modalBodyEl.scrollTop = 0;
  if (modalUnlockShellTimer) {
    clearTimeout(modalUnlockShellTimer);
    modalUnlockShellTimer = null;
  }
  document.body.classList.add("is-modal-open");
  if (!wasAlreadyOpen) {
    SFX.open();
    _pushModalHistoryOnce();
  }
  modalBackdrop.classList.add("open");
  if (typeof stopCatLoop === "function") stopCatLoop();
  if (typeof stopBudgetCatLoop === "function") stopBudgetCatLoop();
  if (typeof stopHunterCatLoop === "function") stopHunterCatLoop();
  if (typeof stopSearchMagnifierCat === "function") stopSearchMagnifierCat();
  if (typeof stopCabinetOrbit === "function") stopCabinetOrbit();

  lastModalStepAt = performance.now();
  modalBackdropDownOnSelf = false;
  if (wasAlreadyOpen && isRichFx()) {
    modalBodyEl.classList.remove("step-in");
    requestAnimationFrame(() => {
      if (modalBackdrop.classList.contains("open")) modalBodyEl.classList.add("step-in");
    });
  } else {
    modalBodyEl.classList.remove("step-in");
  }

  currentModalCleanup = typeof onClose === "function" ? onClose : null;
  if (typeof onMount === "function") onMount(modalBodyEl);
}

function closeModal(opts = null) {
  modalOpenSeq++;
  modalDirty = false;
  modalDirtyGuardFn = null;
  lastModalCloseAt = performance.now();
  if (!(opts && opts.fromPopstate)) _popModalHistoryIfNeeded();
  if (!(opts && opts.silent) && modalBackdrop.classList.contains("open") && !modalBackdrop.classList.contains("closing")) SFX.close();
  if (typeof currentModalCleanup === "function") {
    try { currentModalCleanup(); } catch {}
    currentModalCleanup = null;
  }
  if (!modalBackdrop.classList.contains("open")) {
    document.body.classList.remove("is-modal-open");
    return;
  }
  const unlockShellSoon = () => {
    lastModalCloseAt = performance.now();
    clearTimeout(modalUnlockShellTimer);
    modalUnlockShellTimer = setTimeout(() => {
      modalUnlockShellTimer = null;
      if (!modalBackdrop.classList.contains("open")) {
        lastModalCloseAt = performance.now();
        document.body.classList.remove("is-modal-open");
      }
    }, 260);
  };
  const resumeVisibleCats = () => {
    if (typeof ensureCatLoop === "function") ensureCatLoop();
    if (typeof ensureBudgetCatLoop === "function") ensureBudgetCatLoop();
    if (typeof ensureHunterCatLoop === "function") ensureHunterCatLoop();
    if (typeof resumeCabinetOrbitIfVisible === "function") resumeCabinetOrbitIfVisible();
    if (typeof resumeSearchMagnifierCat === "function") resumeSearchMagnifierCat();
  };
  if (!isRichFx()) {
    modalBackdrop.classList.remove("open", "closing");
    modalBodyEl.innerHTML = "";
    unlockShellSoon();
    resumeVisibleCats();
    return;
  }
  modalBackdrop.classList.add("closing");
  clearTimeout(modalCloseTimer);
  modalCloseTimer = setTimeout(() => {
    modalBackdrop.classList.remove("open", "closing");
    modalBodyEl.innerHTML = "";
    modalCloseTimer = null;
    unlockShellSoon();
    resumeVisibleCats();
  }, 200);
}

document.getElementById("modalCloseBtn").addEventListener("click", requestCloseModal);
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  const dlgBd = document.getElementById("appDialogBackdrop");
  if (dlgBd && dlgBd.classList.contains("open")) return;
  const imgOv = document.querySelector(".form-img-overlay");
  if (imgOv) {
    e.preventDefault();
    SFX.close();
    imgOv.remove();
    return;
  }
  const cropBd = document.getElementById("cropBackdrop");
  if (cropBd && cropBd.classList.contains("open")) return;
  if (modalBackdrop.classList.contains("open")) {
    e.preventDefault();
    requestCloseModal();
  }
});

// ============================
// KÉO THẢ ẢNH TRỰC TIẾP CHO TOÀN BỘ CÁC Ô SỬA / CHỌN ẢNH TRONG APP
// ============================
(function initUniversalModalImageDrop() {
  let dragDepth = 0;
  let activeSlotEl = null;

  const isExternalFileDrag = (e) => {
    const types = e.dataTransfer?.types;
    return Boolean(types && [...types].includes("Files"));
  };

  const findTargetFileInput = (targetEl) => {
    if (!modalBodyEl || modalBodyEl.querySelector("#baiModalRoot")) return null;

    // 1. Nếu thả vào khung cover-preview-wrap (Sửa bộ, Sửa mục, Sửa tập, Thêm nhiều tập, Sửa bộ quà, Sửa món quà)
    const covWrap = targetEl?.closest?.(".cover-preview-wrap");
    if (covWrap) {
      const inp = covWrap.querySelector('input[type="file"][accept*="image"]');
      if (inp) return { input: inp, highlight: covWrap.querySelector(".cover-preview, .merch-preview") || covWrap };
    }

    // 2. Fallback: tìm input ảnh đang hiển thị đầu tiên trong modal (VD: flipPhotoInput ở màn hình Lật bìa 3D, hoặc bất kỳ form sửa nào)
    const allInputs = [...modalBodyEl.querySelectorAll('input[type="file"][accept*="image"]')];
    const visibleInput =
      allInputs.find((inp) => {
        const pane = inp.closest("#seriesForm, #batchSeriesForm");
        if (pane && pane.style.display === "none") return false;
        return !inp.hasAttribute("capture");
      }) || allInputs[0];

    if (!visibleInput) return null;
    const hl = modalBodyEl.querySelector(".flip3d-stage, .cover-preview, .merch-preview") || null;
    return { input: visibleInput, highlight: hl };
  };

  const ensureHintBadge = () => {
    let badge = modalBodyEl.querySelector(".drop-hint-badge");
    if (!badge) {
      badge = document.createElement("div");
      badge.className = "drop-hint-badge";
      badge.textContent = "Thả ảnh vào đây để cập nhật ảnh ngay";
      modalBodyEl.prepend(badge);
    }
    return badge;
  };

  const clearDragVisuals = () => {
    dragDepth = 0;
    modalBodyEl.classList.remove("is-img-dragover");
    if (activeSlotEl) {
      activeSlotEl.classList.remove("is-img-dragover");
      activeSlotEl = null;
    }
  };

  modalBodyEl.addEventListener("dragenter", (e) => {
    if (!isExternalFileDrag(e)) return;
    const found = findTargetFileInput(e.target);
    if (!found) return;
    e.preventDefault();
    dragDepth++;
    ensureHintBadge();
    modalBodyEl.classList.add("is-img-dragover");
    if (activeSlotEl && activeSlotEl !== found.highlight) {
      activeSlotEl.classList.remove("is-img-dragover");
    }
    if (found.highlight) {
      activeSlotEl = found.highlight;
      activeSlotEl.classList.add("is-img-dragover");
    }
  });

  modalBodyEl.addEventListener("dragover", (e) => {
    if (!isExternalFileDrag(e)) return;
    const found = findTargetFileInput(e.target);
    if (!found) return;
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = "copy";
    if (activeSlotEl && activeSlotEl !== found.highlight) {
      activeSlotEl.classList.remove("is-img-dragover");
    }
    if (found.highlight) {
      activeSlotEl = found.highlight;
      activeSlotEl.classList.add("is-img-dragover");
    }
  });

  modalBodyEl.addEventListener("dragleave", (e) => {
    if (!isExternalFileDrag(e)) return;
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0) clearDragVisuals();
  });

  modalBodyEl.addEventListener("drop", (e) => {
    if (!isExternalFileDrag(e)) return;
    const found = findTargetFileInput(e.target);
    clearDragVisuals();
    if (!found) return;
    e.preventDefault();
    e.stopPropagation();

    const files = [...(e.dataTransfer?.files || [])].filter((f) => f && (!f.type || f.type.startsWith("image/")));
    if (!files.length) {
      showToast("Hãy thả file ảnh (JPG, PNG, WebP...).");
      return;
    }
    try {
      const dt = new DataTransfer();
      if (found.input.multiple) {
        files.forEach((f) => dt.items.add(f));
      } else {
        dt.items.add(files[0]);
      }
      found.input.files = dt.files;
      found.input.dispatchEvent(new Event("change", { bubbles: true }));
    } catch {
      showToast("Trình duyệt không hỗ trợ kéo thả vào ô này.");
    }
  });

  // Ngăn trình duyệt mở tab ảnh mới nếu lỡ thả hơi lệch ra ngoài viền modal
  modalBackdrop.addEventListener("dragover", (e) => {
    if (isExternalFileDrag(e)) e.preventDefault();
  });
  modalBackdrop.addEventListener("drop", (e) => {
    if (isExternalFileDrag(e)) {
      e.preventDefault();
      clearDragVisuals();
    }
  });

  // Dán ảnh trực tiếp từ Clipboard (Ctrl+V / Cmd+V trên PC & iPad) vào form đang mở
  document.addEventListener("paste", (e) => {
    if (!modalBackdrop.classList.contains("open")) return;
    const cropBd = document.getElementById("cropBackdrop");
    if (cropBd && cropBd.classList.contains("open")) return;
    const items = [...(e.clipboardData?.items || [])];
    const imgFiles = items
      .filter((it) => it.kind === "file" && it.type && it.type.startsWith("image/"))
      .map((it) => it.getAsFile())
      .filter(Boolean);
    if (!imgFiles.length) return;
    let targetInput = null;
    if (modalBodyEl.querySelector("#baiModalRoot")) {
      targetInput = modalBodyEl.querySelector("#baiFileInput");
    } else {
      const found = findTargetFileInput(document.activeElement);
      targetInput = found ? found.input : null;
    }
    if (!targetInput) return;
    e.preventDefault();
    try {
      const dt = new DataTransfer();
      if (targetInput.multiple) {
        imgFiles.forEach((f) => dt.items.add(f));
      } else {
        dt.items.add(imgFiles[0]);
      }
      targetInput.files = dt.files;
      targetInput.dispatchEvent(new Event("change", { bubbles: true }));
    } catch {}
  });
})();

function isModalProtectedFromBackdropClose() {
  if (!modalBodyEl) return false;
  if (modalBodyEl.querySelector("form, textarea, #qcSinglePane, #baiModalRoot")) return true;
  const editInputs = modalBodyEl.querySelectorAll(
    'input:not([type="hidden"]):not([type="file"]):not([type="range"])'
  );
  return editInputs.length > 0;
}

let modalBackdropDownOnSelf = false;
const modalSheetEl = modalBackdrop.querySelector(".modal");
if (modalSheetEl) {
  modalSheetEl.addEventListener("pointerdown", (e) => {
    modalBackdropDownOnSelf = false;
    e.stopPropagation();
  });
  modalSheetEl.addEventListener("click", (e) => {
    e.stopPropagation();
  });
}
modalBackdrop.addEventListener("pointerdown", (e) => {
  modalBackdropDownOnSelf = e.target === modalBackdrop;
});

modalBackdrop.addEventListener("click", (e) => {
  if (modalBackdrop.classList.contains("closing")) {
    e.preventDefault();
    e.stopPropagation();
    return;
  }
  if (e.target !== modalBackdrop || !modalBackdropDownOnSelf) return;
  if (performance.now() - lastModalStepAt < 380) {
    modalBackdropDownOnSelf = false;
    e.preventDefault();
    e.stopPropagation();
    return;
  }
  e.preventDefault();
  e.stopPropagation();
  modalBackdropDownOnSelf = false;
  if (isModalProtectedFromBackdropClose()) return;
  closeModal();
});

// Header Summary
function updateHeaderSummary() {
  const seriesCount = state.series.length;
  const volCount = state.series.reduce((sum, s) => sum + getAllSeriesVolumes(s).length, 0);
  document.getElementById("headerSummary").textContent = `${seriesCount} bộ · ${volCount} tập`;
}

// Kiểm tra trình duyệt có hỗ trợ xuất WebP trực tiếp từ Canvas không (iOS cũ sẽ tự fallback sang JPEG)
let _canEncodeWebpCache = null;
function canEncodeWebpCanvas() {
  if (_canEncodeWebpCache !== null) return _canEncodeWebpCache;
  try {
    const c = document.createElement("canvas");
    c.width = 2;
    c.height = 2;
    _canEncodeWebpCache = c.toDataURL("image/webp", 0.5).startsWith("data:image/webp");
    releaseCanvas(c);
  } catch {
    _canEncodeWebpCache = false;
  }
  return _canEncodeWebpCache;
}

function encodeCanvasOptimal(canvas, quality = 0.88, forceJpeg = false) {
  const q = Math.min(0.95, Math.max(0.5, Number(quality) || 0.88));
  if (!forceJpeg && canEncodeWebpCanvas()) {
    const webp = canvas.toDataURL("image/webp", q);
    if (webp && webp.startsWith("data:image/webp")) return webp;
  }
  return canvas.toDataURL("image/jpeg", q);
}

// Đọc & nén ảnh chuẩn nét căng Retina (dùng ObjectURL tiết kiệm RAM + try/catch chống treo Promise)
function compressImageFile(file, maxW = 760, maxH = 1140, quality = 0.85, forceJpeg = false) {
  return new Promise((resolve, reject) => {
    if (!file) return reject(new Error("Thiếu file ảnh"));
    if (quality >= 1 && (!maxW || !maxH)) {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
      return;
    }
    let objUrl = "";
    try {
      objUrl = URL.createObjectURL(file);
    } catch (err) {
      return reject(err);
    }
    const revoke = () => {
      if (objUrl) {
        try { URL.revokeObjectURL(objUrl); } catch {}
        objUrl = "";
      }
    };
    const img = new Image();
    img.onload = () => {
      let canvas = null;
      try {
        let w = img.naturalWidth || img.width;
        let h = img.naturalHeight || img.height;
        const ratio = maxW && maxH ? Math.min(maxW / w, maxH / h, 1) : 1;
        w = Math.max(1, Math.round(w * ratio));
        h = Math.max(1, Math.round(h * ratio));
        canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("Không khởi tạo được canvas 2D");
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        const out = encodeCanvasOptimal(canvas, quality, forceJpeg);
        releaseCanvas(canvas);
        revoke();
        resolve(out);
      } catch (err) {
        releaseCanvas(canvas);
        revoke();
        reject(err);
      }
    };
    img.onerror = (err) => {
      revoke();
      reject(err || new Error("Không đọc được ảnh"));
    };
    img.src = objUrl;
  });
}

/* ===== cropper.js ===== */

// ============================
// TRÌNH CẮT ẢNH TRỰC TIẾP (KÉO + CHỤM 2 NGÓN + XOAY + TỶ LỆ BÌA)
// ============================
function openImageCropper(file, opts = {}) {
  const defaultRatio = opts.ratio !== undefined ? opts.ratio : 2 / 3;
  const maxW = opts.maxW || 760;
  const maxH = opts.maxH || 1140;
  const quality = opts.quality !== undefined ? opts.quality : 0.85;
  const title = opts.title || "Cắt ảnh";

  return new Promise((resolve) => {
    if (!file) return resolve(null);
    let objUrl = "";
    try {
      objUrl = URL.createObjectURL(file);
    } catch {
      return resolve(null);
    }
    const revokeObjUrl = () => {
      if (objUrl) {
        try { URL.revokeObjectURL(objUrl); } catch {}
        objUrl = "";
      }
    };
    const img = new Image();
    img.onerror = () => {
      revokeObjUrl();
      resolve(null);
    };
    img.onload = () => {
        const backdrop = document.getElementById("cropBackdrop");
        const titleEl = document.getElementById("cropModalTitle");
        const wrap = document.getElementById("cropStageWrap");
        const canvas = document.getElementById("cropCanvas");
        const ctx = canvas.getContext("2d");
        const zoomSlider = document.getElementById("cropZoomSlider");
        const zoomValEl = document.getElementById("cropZoomVal");
        const ratioRow = document.getElementById("cropRatioBtns");
        const rotateBtn = document.getElementById("cropRotateBtn");
        const cancelTopBtn = document.getElementById("cropCancelTopBtn");
        const useOrigBtn = document.getElementById("cropUseOriginalBtn");
        const confirmBtn = document.getElementById("cropConfirmBtn");

        titleEl.textContent = title;
        backdrop.classList.add("open");
        SFX.open();

        let aspect = defaultRatio; // 0 = gốc (giữ tỷ lệ gốc của ảnh)
        let rotation = 0;          // 0, 90, 180, 270
        let zoom = 1;
        let panX = 0;
        let panY = 0;

        let stageW = 340;
        let stageH = 310;
        let boxW = 180;
        let boxH = 270;
        let boxX = 80;
        let boxY = 20;
        let baseScale = 1;

        const getRotDims = () => {
          const swapped = rotation % 180 !== 0;
          return { rw: swapped ? img.height : img.width, rh: swapped ? img.width : img.height };
        };

        const computeGeometry = () => {
          const rect = wrap.getBoundingClientRect();
          stageW = Math.max(220, Math.round(rect.width));
          stageH = Math.max(220, Math.round(rect.height));
          const dpr = typeof getAppRenderDpr === "function" ? getAppRenderDpr(3) : Math.min(window.devicePixelRatio || 1, 2);
          canvas.width = Math.round(stageW * dpr);
          canvas.height = Math.round(stageH * dpr);
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

          const { rw, rh } = getRotDims();
          const effectiveAspect = aspect > 0 ? aspect : rw / rh;
          const pad = 22;
          const availW = stageW - pad * 2;
          const availH = stageH - pad * 2;
          if (availW / availH > effectiveAspect) {
            boxH = availH;
            boxW = boxH * effectiveAspect;
          } else {
            boxW = availW;
            boxH = boxW / effectiveAspect;
          }
          boxX = (stageW - boxW) / 2;
          boxY = (stageH - boxH) / 2;
          // Scale tối thiểu để ảnh luôn phủ kín khung cắt
          baseScale = Math.max(boxW / rw, boxH / rh);
        };

        const clampPan = () => {
          const { rw, rh } = getRotDims();
          const drawW = rw * baseScale * zoom;
          const drawH = rh * baseScale * zoom;
          const maxPanX = Math.max(0, (drawW - boxW) / 2);
          const maxPanY = Math.max(0, (drawH - boxH) / 2);
          panX = Math.max(-maxPanX, Math.min(maxPanX, panX));
          panY = Math.max(-maxPanY, Math.min(maxPanY, panY));
        };

        const drawStage = () => {
          clampPan();
          ctx.clearRect(0, 0, stageW, stageH);
          ctx.fillStyle = "#0F0E0D";
          ctx.fillRect(0, 0, stageW, stageH);

          // Vẽ ảnh theo tâm stage + pan + xoay + scale
          ctx.save();
          ctx.translate(stageW / 2 + panX, stageH / 2 + panY);
          ctx.rotate((rotation * Math.PI) / 180);
          const totalScale = baseScale * zoom;
          ctx.drawImage(
            img,
            (-img.width * totalScale) / 2,
            (-img.height * totalScale) / 2,
            img.width * totalScale,
            img.height * totalScale
          );
          ctx.restore();

          // Lớp phủ tối xung quanh khung cắt
          ctx.fillStyle = "rgba(10, 9, 8, 0.62)";
          ctx.fillRect(0, 0, stageW, boxY);
          ctx.fillRect(0, boxY + boxH, stageW, stageH - (boxY + boxH));
          ctx.fillRect(0, boxY, boxX, boxH);
          ctx.fillRect(boxX + boxW, boxY, stageW - (boxX + boxW), boxH);

          // Khung cắt + lưới 3x3
          ctx.strokeStyle = "#F6F5F1";
          ctx.lineWidth = 1.5;
          ctx.strokeRect(boxX + 0.5, boxY + 0.5, boxW - 1, boxH - 1);

          ctx.strokeStyle = "rgba(246, 245, 241, 0.28)";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(boxX + boxW / 3, boxY);
          ctx.lineTo(boxX + boxW / 3, boxY + boxH);
          ctx.moveTo(boxX + (boxW * 2) / 3, boxY);
          ctx.lineTo(boxX + (boxW * 2) / 3, boxY + boxH);
          ctx.moveTo(boxX, boxY + boxH / 3);
          ctx.lineTo(boxX + boxW, boxY + boxH / 3);
          ctx.moveTo(boxX, boxY + (boxH * 2) / 3);
          ctx.lineTo(boxX + boxW, boxY + (boxH * 2) / 3);
          ctx.stroke();

          zoomSlider.value = String(zoom);
          zoomValEl.textContent = zoom.toFixed(1) + "x";
        };

        // Cập nhật nút tỷ lệ active
        const syncRatioBtns = () => {
          ratioRow.querySelectorAll("[data-cratio]").forEach((b) => {
            const r = Number(b.dataset.cratio);
            const match = r === 0 ? aspect === 0 : aspect > 0 && Math.abs(r - aspect) < 0.05;
            b.classList.toggle("active", match);
          });
        };

        // Kéo 1 ngón & Chụm 2 ngón (Pinch-to-zoom trên iPhone)
        const pointers = new Map();
        let lastDragX = 0;
        let lastDragY = 0;
        let pinchStartDist = 0;
        let pinchStartZoom = 1;

        const onPointerDown = (e) => {
          e.preventDefault();
          canvas.setPointerCapture?.(e.pointerId);
          pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
          if (pointers.size === 1) {
            lastDragX = e.clientX;
            lastDragY = e.clientY;
          } else if (pointers.size === 2) {
            const pts = [...pointers.values()];
            pinchStartDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
            pinchStartZoom = zoom;
          }
        };

        const onPointerMove = (e) => {
          if (!pointers.has(e.pointerId)) return;
          e.preventDefault();
          pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
          if (pointers.size === 1) {
            const dx = e.clientX - lastDragX;
            const dy = e.clientY - lastDragY;
            lastDragX = e.clientX;
            lastDragY = e.clientY;
            panX += dx;
            panY += dy;
            drawStage();
          } else if (pointers.size === 2) {
            const pts = [...pointers.values()];
            const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
            if (pinchStartDist > 0) {
              zoom = Math.max(1, Math.min(3.5, pinchStartZoom * (dist / pinchStartDist)));
              drawStage();
            }
          }
        };

        const onPointerUp = (e) => {
          pointers.delete(e.pointerId);
          if (pointers.size === 1) {
            const rem = [...pointers.values()][0];
            lastDragX = rem.x;
            lastDragY = rem.y;
          }
        };

        const onZoomInput = () => {
          zoom = Math.max(1, Math.min(3.5, Number(zoomSlider.value) || 1));
          drawStage();
        };

        const onRatioClick = (e) => {
          const btn = e.target.closest("[data-cratio]");
          if (!btn) return;
          aspect = Number(btn.dataset.cratio);
          zoom = 1;
          panX = 0;
          panY = 0;
          SFX.filter();
          syncRatioBtns();
          computeGeometry();
          drawStage();
        };

        const onRotateClick = () => {
          rotation = (rotation + 90) % 360;
          zoom = 1;
          panX = 0;
          panY = 0;
          SFX.filter();
          computeGeometry();
          drawStage();
        };

        const onWheel = (e) => {
          e.preventDefault();
          const delta = e.deltaY < 0 ? 0.14 : -0.14;
          zoom = Math.max(1, Math.min(3.5, zoom + delta));
          drawStage();
        };

        const onCropResize = () => {
          computeGeometry();
          drawStage();
        };

        const onCropKeyDown = (e) => {
          if (e.key === "Escape") {
            e.preventDefault();
            e.stopPropagation();
            onCancel();
          } else if (e.key === "Enter") {
            e.preventDefault();
            e.stopPropagation();
            onConfirm();
          } else if ((e.key === "r" || e.key === "R") && !e.ctrlKey && !e.metaKey) {
            e.preventDefault();
            onRotateClick();
          }
        };

        const cleanup = () => {
          canvas.removeEventListener("pointerdown", onPointerDown);
          canvas.removeEventListener("pointermove", onPointerMove);
          canvas.removeEventListener("pointerup", onPointerUp);
          canvas.removeEventListener("pointercancel", onPointerUp);
          canvas.removeEventListener("wheel", onWheel);
          window.removeEventListener("resize", onCropResize);
          document.removeEventListener("keydown", onCropKeyDown, true);
          zoomSlider.removeEventListener("input", onZoomInput);
          ratioRow.removeEventListener("click", onRatioClick);
          rotateBtn.removeEventListener("click", onRotateClick);
          cancelTopBtn.removeEventListener("click", onCancel);
          useOrigBtn.removeEventListener("click", onUseOrig);
          confirmBtn.removeEventListener("click", onConfirm);
          backdrop.classList.remove("open");
          releaseCanvas(canvas);
          revokeObjUrl();
        };

        const onCancel = () => {
          SFX.close();
          cleanup();
          resolve(null);
        };

        const onUseOrig = async () => {
          SFX.pop();
          cleanup();
          try {
            const orig = await compressImageFile(file, maxW, maxH, quality);
            resolve(opts.returnMeta ? { dataUrl: orig, cropMeta: null } : orig);
          } catch {
            resolve(null);
          }
        };

        const onConfirm = () => {
          clampPan();
          const outRatio = boxW / boxH;
          let outW = maxW;
          let outH = Math.round(outW / outRatio);
          if (outH > maxH) {
            outH = maxH;
            outW = Math.round(outH * outRatio);
          }
          const outCanvas = document.createElement("canvas");
          outCanvas.width = Math.max(1, outW);
          outCanvas.height = Math.max(1, outH);
          const octx = outCanvas.getContext("2d");
          octx.fillStyle = "#FFFFFF";
          octx.fillRect(0, 0, outCanvas.width, outCanvas.height);

          const scaleToOut = outCanvas.width / boxW;
          const totalScale = baseScale * zoom * scaleToOut;
          octx.save();
          octx.translate(outCanvas.width / 2 + panX * scaleToOut, outCanvas.height / 2 + panY * scaleToOut);
          octx.rotate((rotation * Math.PI) / 180);
          octx.drawImage(
            img,
            (-img.width * totalScale) / 2,
            (-img.height * totalScale) / 2,
            img.width * totalScale,
            img.height * totalScale
          );
          octx.restore();

          const dataUrl = encodeCanvasOptimal(outCanvas, quality);
          releaseCanvas(outCanvas);
          const cropMeta = {
            aspect,
            rotation,
            zoom,
            panFracX: boxW > 0 ? panX / boxW : 0,
            panFracY: boxH > 0 ? panY / boxH : 0,
            maxW,
            maxH,
            quality,
          };
          SFX.shutter();
          cleanup();
          resolve(opts.returnMeta ? { dataUrl, cropMeta } : dataUrl);
        };

        canvas.addEventListener("pointerdown", onPointerDown);
        canvas.addEventListener("pointermove", onPointerMove);
        canvas.addEventListener("pointerup", onPointerUp);
        canvas.addEventListener("pointercancel", onPointerUp);
        canvas.addEventListener("wheel", onWheel, { passive: false });
        window.addEventListener("resize", onCropResize, { passive: true });
        document.addEventListener("keydown", onCropKeyDown, true);
        zoomSlider.addEventListener("input", onZoomInput);
        ratioRow.addEventListener("click", onRatioClick);
        rotateBtn.addEventListener("click", onRotateClick);
        cancelTopBtn.addEventListener("click", onCancel);
        useOrigBtn.addEventListener("click", onUseOrig);
        confirmBtn.addEventListener("click", onConfirm);

        syncRatioBtns();
        requestAnimationFrame(() => {
          computeGeometry();
          drawStage();
        });
      };
      img.src = objUrl;
  });
}

function applyCropParamsToFile(file, meta) {
  return new Promise((resolve) => {
    if (!file || !meta) return resolve(null);
    let objUrl = "";
    try {
      objUrl = URL.createObjectURL(file);
    } catch {
      return resolve(null);
    }
    const revoke = () => {
      if (objUrl) {
        try { URL.revokeObjectURL(objUrl); } catch {}
        objUrl = "";
      }
    };
    const img = new Image();
    img.onerror = () => {
      revoke();
      resolve(null);
    };
    img.onload = () => {
      let outCanvas = null;
      try {
        const iw = img.naturalWidth || img.width;
        const ih = img.naturalHeight || img.height;
        const rotation = meta.rotation || 0;
        const swapped = rotation % 180 !== 0;
        const rw = swapped ? ih : iw;
        const rh = swapped ? iw : ih;
        const effAspect = meta.aspect > 0 ? meta.aspect : rw / rh;
        const maxW = meta.maxW || 760;
        const maxH = meta.maxH || 1140;
        const quality = meta.quality !== undefined ? meta.quality : 0.85;

        let outW = maxW;
        let outH = Math.round(outW / effAspect);
        if (outH > maxH) {
          outH = maxH;
          outW = Math.round(outH * effAspect);
        }
        outCanvas = document.createElement("canvas");
        outCanvas.width = Math.max(1, outW);
        outCanvas.height = Math.max(1, outH);
        const octx = outCanvas.getContext("2d");
        if (!octx) throw new Error("No 2D context");
        octx.fillStyle = "#FFFFFF";
        octx.fillRect(0, 0, outCanvas.width, outCanvas.height);

        const zoom = Math.max(1, Number(meta.zoom) || 1);
        const baseScaleOut = Math.max(outCanvas.width / rw, outCanvas.height / rh);
        const totalScale = baseScaleOut * zoom;
        const drawW = rw * totalScale;
        const drawH = rh * totalScale;
        const maxPanX = Math.max(0, (drawW - outCanvas.width) / 2);
        const maxPanY = Math.max(0, (drawH - outCanvas.height) / 2);
        const panXOut = Math.max(-maxPanX, Math.min(maxPanX, (meta.panFracX || 0) * outCanvas.width));
        const panYOut = Math.max(-maxPanY, Math.min(maxPanY, (meta.panFracY || 0) * outCanvas.height));

        octx.save();
        octx.translate(outCanvas.width / 2 + panXOut, outCanvas.height / 2 + panYOut);
        octx.rotate((rotation * Math.PI) / 180);
        octx.drawImage(
          img,
          (-iw * totalScale) / 2,
          (-ih * totalScale) / 2,
          iw * totalScale,
          ih * totalScale
        );
        octx.restore();
        const outData = encodeCanvasOptimal(outCanvas, quality);
        releaseCanvas(outCanvas);
        revoke();
        resolve(outData);
      } catch {
        releaseCanvas(outCanvas);
        revoke();
        resolve(null);
      }
    };
    img.src = objUrl;
  });
}

// Chia tổng tiền Boxset đều cho nhiều tập sao cho tổng đúng từng đồng
function splitTotalExact(total, count) {
  const cleanTotal = Math.max(0, Math.round(Number(total) || 0));
  const base = Math.floor(cleanTotal / count);
  const rem = cleanTotal - base * count;
  return Array.from({ length: count }, (_, idx) => base + (idx < rem ? 1 : 0));
}

function addBatchVolumesToSection(section, { from, to, priceMode, coverInput, paidInput, discount, date, isLegacy = false, dateCustom = false, memoryTag = "", image, note }) {
  const f = Math.round(Number(from));
  const t = Math.round(Number(to));
  const count = t - f + 1;
  let coverParts = [];
  let paidParts = [];
  if (priceMode === "total") {
    coverParts = splitTotalExact(coverInput, count);
    paidParts = splitTotalExact(paidInput, count);
  } else {
    const cp = Math.max(0, Math.round(Number(coverInput) || 0));
    const disc = Math.min(100, Math.max(0, Number(discount) || 0));
    const paid = Math.round(cp * (1 - disc / 100));
    coverParts = Array(count).fill(cp);
    paidParts = Array(count).fill(paid);
  }
  const groupId = count > 1 ? "grp_" + uid() : "";
  const groupLabel = count > 1 ? `Đợt tập ${f}–${t}` : "";
  section.volumes = section.volumes || [];
  for (let i = 0; i < count; i++) {
    section.volumes.push({
      id: uid(),
      number: f + i,
      coverPrice: coverParts[i],
      paidPrice: paidParts[i],
      date: date || todayISO(),
      dateCustom: !Boolean(isLegacy) && Boolean(dateCustom || (date && date !== todayISO())),
      memoryTag: memoryTag || "",
      isLegacy: Boolean(isLegacy),
      image: image || "",
      note: note || "",
      groupId,
      groupLabel,
    });
  }
  return count;
}
/* tusach-core-v120 */
