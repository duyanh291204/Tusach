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
const MAX_IMG_BLOB_CACHE = 650;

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
    const oldUrl = imgBlobUrlCache.get(key);
    if (oldUrl) {
      clearShelfThumbCache(oldUrl);
      blobUrlToImgRef.delete(oldUrl);
      if (oldUrl.startsWith("blob:")) {
        try { URL.revokeObjectURL(oldUrl); } catch {}
      }
      imgBlobUrlCache.delete(key);
    }
    return;
  }
  clearShelfThumbCache();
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
    localStorage.setItem(TEXT_SHADOW_KEY, JSON.stringify(shadow));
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
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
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
    pinned: Array.isArray(rawObj?.pinned) ? rawObj.pinned : [],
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
  const add = (ref) => {
    if (typeof ref === "string" && ref.startsWith("img:")) keys.add(ref.slice(4));
  };
  (obj.series || []).forEach((s) => {
    add(s.cover);
    (s.sections || []).forEach((sec) => {
      add(sec.image);
      (sec.volumes || []).forEach((v) => add(v.image));
    });
  });
  (obj.giftGroups || []).forEach((g) => {
    add(g.cover);
    (g.gifts || []).forEach((it) => add(it.image));
  });
  (obj.pinned || []).forEach((p) => add(p.image));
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
    alert(
      "Trình duyệt iPhone đang tạm khoá kho IndexedDB. App tạm dừng ghi để bảo vệ dữ liệu của bạn — hãy tắt hẳn app rồi mở lại!"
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
      alert("Không đọc được kho ảnh (iOS đang khoá IndexedDB). App tạm dừng ghi để không mất bìa — hãy tắt hẳn app rồi mở lại!");
      return false;
    }
  }

  if (navigator.storage && typeof navigator.storage.persist === "function") {
    navigator.storage.persist().catch(() => {});
  }
  appReady = true;
  return true;
}

function computeDataFingerprint(obj = state) {
  if (!obj || typeof obj !== "object") return "";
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
    return hashStringFast(JSON.stringify(payload));
  } catch {
    return "";
  }
}

function saveState() {
  if (!appReady) return;
  stateRevision++;
  compactImagesInState(state);
  updateHeaderSummary();
  if (typeof updateCloudIndicatorDot === "function") updateCloudIndicatorDot();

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
      const now = Date.now();
      if (now - lastSaveErrorShown > 4000) {
        lastSaveErrorShown = now;
        alert(
          "CẢNH BÁO: Chưa lưu được vào bộ nhớ máy (" +
            (idbErr?.message || "QuotaExceeded") +
            "). Vào Cài đặt -> Lưu iCloud / Xuất .json ngay!"
        );
      }
      pendingSaves = Math.max(0, pendingSaves - 1);
      return;
    }
    pendingSaves = Math.max(0, pendingSaves - 1);
    if (pendingSaves === 0) {
    }
  });
}

// Tự reset kết nối IDB cũ khi người dùng quay lại app sau khi ẩn nền trên iPhone
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") {
    if (pendingSaves === 0) resetIDBHandle();
  }
});

window.addEventListener("beforeunload", (e) => {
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
    const orphans = keys.filter((k) => typeof k === "string" && k.startsWith("img:") && !keep.has(k.slice(4)));
    if (orphans.length) {
      await new Promise((res, rej) => {
        const tx = db.transaction(IDB_STORE, "readwrite");
        const st = tx.objectStore(IDB_STORE);
        orphans.forEach((k) => st.delete(k));
        tx.oncomplete = () => res();
        tx.onerror = tx.onabort = () => rej(tx.error);
      });
      orphans.forEach((k) => savedIdbImgKeys.delete(k.slice(4)));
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

const DEFAULT_PUBLISHERS = ["Trẻ", "Kim Đồng", "IPM", "Nhã Nam", "Tự xuất bản"];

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
  const keys = new Set();
  const addKey = (ref) => {
    if (typeof ref === "string" && ref.startsWith("img:")) keys.add(ref.slice(4));
  };
  (obj.series || []).forEach((s) => {
    addKey(s.cover);
    (s.sections || []).forEach((sec) => {
      addKey(sec.image);
      (sec.volumes || []).forEach((v) => addKey(v.image));
    });
  });
  (obj.giftGroups || []).forEach((g) => {
    addKey(g.cover);
    (g.gifts || []).forEach((it) => addKey(it.image));
  });
  (obj.pinned || []).forEach((p) => addKey(p.image));
  return keys;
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
  state = keepLocalSecrets(migrateStateData(restored));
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
  ".btn, .icon-btn, .chip, .preset-chip, .ck-btn, .missing-chip, .status-cycle, .tab-btn, .seg button, .scope-switch button, .scope-switch-3 button, .scope-switch-4 button, .section-card, .book-card, .book-row, .vol-card, .vol-compact-cell, .gift-group-card";
const RIPPLE_SELECTOR =
  ".btn, .icon-btn, .chip, .preset-chip, .ck-btn, .missing-chip, .status-cycle, .seg button, .scope-switch button, .scope-switch-3 button, .scope-switch-4 button";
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
  "#backToSeriesBtn, #backFromSecFormBtn, #backSecBtn, #backBulkBtn, #lbDoneBtn, #backGiftGroupBtn";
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
  } else if (target.matches(".btn, .icon-btn")) {
    SFX.tap();
  }
});

// ============================
// HỆ THỐNG ÂM THANH CỐ ĐỊNH TỪNG MỤC (100% KHÔNG RANDOM · KHÔNG CHỒNG TIẾNG)
// - Bộ đệm nhiễu cố định bằng PRNG có seed -> bấm 100 lần kêu chuẩn y hệt nhau
// - Mỗi mục (4 Tab, Mở sách, Rút kệ, Lọc chip, Lưu, Đóng, Xoá, Chụp bìa) có âm thanh riêng
// - Tuỳ chỉnh độc lập từng mục trong Cài đặt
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

function getSectionVoice(sectionKey) {
  return FIXED_SOUND_MAP[sectionKey] || "marble";
}

function ensureAudioCtx() {
  if (!isSoundOn()) return null;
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
    playVoiceStrike(v, 1.0, 0, 0.92);
  },

  // Thanh chuyển ngăn kệ đầu trang (tự chia bậc âm theo số ngăn hiện có)
  groupSwitch(idx = 0, total = 4) {
    if (!isSoundOn()) return;
    markSfx();
    const t = Math.max(2, Number(total) || 4);
    const ratio = Math.max(0, Math.min(1, idx / (t - 1)));
    const pitch = 0.94 + ratio * 0.30;
    playVoiceStrike("console", pitch, 0, 0.92);
  },

  // 2. Thanh lọc chip / NXB / Chế độ Lưới-Dòng-Kệ / %CK (cố định Tactile giòn nhẹ)
  filter() {
    const v = getSectionVoice("filter");
    if (v === "off") return;
    markSfx();
    playVoiceStrike(v, 1.26, 0, 0.86);
  },

  // 3. 4 Tab chính dưới đáy: MỖI TAB 1 ĐẶC TRƯNG & CAO ĐỘ RIÊNG BIỆT!
  tab(tabName = "books") {
    const v = getSectionVoice("tabs");
    if (v === "off") return;
    markSfx();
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
  catMeow(mood = "normal") {
    if (!isCatSoundOn()) return;
    markSfx();
    if (mood === "happy" || mood === "celebrate") {
      playCatMeowVoice({ fStart: 640, fPeak: 1040, fEnd: 820, dur: 0.24, peakAt: 0.45, gain: 0.125 });
      playCatMeowVoice({ delay: 0.22, fStart: 720, fPeak: 1180, fEnd: 920, dur: 0.3, peakAt: 0.42, gain: 0.13 });
    } else if (mood === "sleepy") {
      // Tiếng ngáp / kêu buồn ngủ tụt tông dịu nhẹ
      playPaperBrush(760, 0.18, 0.04, 0, 0x7709);
      playCatMeowVoice({ delay: 0.03, fStart: 540, fPeak: 620, fEnd: 370, dur: 0.46, peakAt: 0.26, breathy: true, gain: 0.115 });
    } else if (mood === "pout" || mood === "sad") {
      playCatMeowVoice({ fStart: 680, fPeak: 760, fEnd: 460, dur: 0.44, peakAt: 0.25, vibDepth: 9, gain: 0.12 });
    } else if (mood === "question") {
      playCatMeowVoice({ fStart: 560, fPeak: 760, fEnd: 1080, dur: 0.3, peakAt: 0.52, gain: 0.125 });
    } else if (mood === "effort") {
      // Mèo quản gia gồng sức kéo cửa: thở mạnh + tiếng ráng sức tụt trầm
      playPaperBrush(640, 0.2, 0.055, 0, 0x7711);
      playCatMeowVoice({ delay: 0.04, fStart: 460, fPeak: 530, fEnd: 330, dur: 0.48, peakAt: 0.24, breathy: true, gain: 0.115 });
    } else if (mood === "proud") {
      playCatMeowVoice({ fStart: 620, fPeak: 1020, fEnd: 780, dur: 0.34, peakAt: 0.4, gain: 0.125 });
    } else {
      // 10 kiểu âm thanh Nori siêu đa dạng xoay vòng (mew~, gr gr, mew-mew!, mew?, mi-mi-mew!, rung lưỡi, nũng nịu...)
      const idx = this._catMeowIdx++ % 10;
      if (idx === 0) {
        // 1. "Mew~" mềm ngọt chuẩn chibi
        playCatMeowVoice({ fStart: 580, fPeak: 980, fEnd: 700, dur: 0.34, peakAt: 0.42, gain: 0.125 });
      } else if (idx === 1) {
        // 2. Tiếng "gr gr" khoái chí trầm ấm
        playCatPurrVoice(0.6, 0);
      } else if (idx === 2) {
        // 3. Nhí nhảnh 2 nhịp "mew-mew!"
        playCatMeowVoice({ fStart: 620, fPeak: 1060, fEnd: 780, dur: 0.2, peakAt: 0.46, gain: 0.12 });
        playCatMeowVoice({ delay: 0.2, fStart: 680, fPeak: 1160, fEnd: 840, dur: 0.26, peakAt: 0.4, gain: 0.125 });
      } else if (idx === 3) {
        // 4. Hỏi tò mò "mew?" lên tông cuối
        playCatMeowVoice({ fStart: 540, fPeak: 780, fEnd: 1080, dur: 0.28, peakAt: 0.52, gain: 0.125 });
      } else if (idx === 4) {
        // 5. Kéo dài làm nũng "meeeew~"
        playCatMeowVoice({ fStart: 600, fPeak: 940, fEnd: 600, dur: 0.46, peakAt: 0.36, vibDepth: 10, gain: 0.125 });
      } else if (idx === 5) {
        // 6. Phấn khích 3 nốt "mi-mi-mew!"
        playCatMeowVoice({ fStart: 660, fPeak: 980, fEnd: 820, dur: 0.13, peakAt: 0.45, gain: 0.115 });
        playCatMeowVoice({ delay: 0.13, fStart: 740, fPeak: 1080, fEnd: 900, dur: 0.13, peakAt: 0.45, gain: 0.115 });
        playCatMeowVoice({ delay: 0.26, fStart: 780, fPeak: 1240, fEnd: 920, dur: 0.24, peakAt: 0.4, gain: 0.125 });
      } else if (idx === 6) {
        // 7. Ngắn gọn "mrrp!" vui tai
        playCatMeowVoice({ fStart: 640, fPeak: 1180, fEnd: 1040, dur: 0.16, peakAt: 0.55, vibHz: 22, vibDepth: 16, gain: 0.12 });
      } else if (idx === 7) {
        // 8. "Gr gr" ngắn + "mew~"
        playCatPurrVoice(0.32, 0);
        playCatMeowVoice({ delay: 0.24, fStart: 600, fPeak: 1020, fEnd: 760, dur: 0.28, peakAt: 0.42, gain: 0.12 });
      } else if (idx === 8) {
        // 9. Dịu dàng trầm ấm "myaa~"
        playCatMeowVoice({ fStart: 500, fPeak: 780, fEnd: 520, dur: 0.4, peakAt: 0.34, vibDepth: 8, gain: 0.12 });
      } else {
        // 10. Cười khúc khích nảy "bop-mew!"
        this.catRunStep(true);
        playCatMeowVoice({ delay: 0.08, fStart: 700, fPeak: 1180, fEnd: 860, dur: 0.26, peakAt: 0.44, gain: 0.125 });
      }
    }
  },
  catPurr(duration = 0.6) {
    if (!isCatSoundOn()) return;
    markSfx();
    playCatPurrVoice(duration, 0);
  },
  catWake() {
    this.catMeow("normal");
  },
  catTired() {
    if (!isCatSoundOn()) return;
    markSfx();
    const v = this._catTiredIdx++ % 2;
    playPaperBrush(720, 0.22, 0.05, 0, 0x7705 + v);
    if (v === 0) {
      playCatMeowVoice({ delay: 0.04, fStart: 540, fPeak: 610, fEnd: 360, dur: 0.48, peakAt: 0.24, breathy: true, gain: 0.115 });
    } else {
      playCatMeowVoice({ delay: 0.03, fStart: 580, fPeak: 640, fEnd: 420, dur: 0.3, peakAt: 0.25, breathy: true, gain: 0.11 });
      playCatMeowVoice({ delay: 0.32, fStart: 480, fPeak: 510, fEnd: 340, dur: 0.38, peakAt: 0.2, breathy: true, gain: 0.105 });
    }
  },
  catCoin() {
    if (!isCatSoundOn()) return;
    markSfx();
    playCatMeowVoice({ fStart: 620, fPeak: 1020, fEnd: 760, dur: 0.3, peakAt: 0.42, gain: 0.12 });
    playCleanChime(1318.5, 0.12, 0.06, 0.14, 2.0);
    playCleanChime(1760.0, 0.18, 0.065, 0.21, 2.0);
  },
  catGlassOpen() {
    if (!isCatSoundOn()) return;
    markSfx();
    playCatMeowVoice({ fStart: 600, fPeak: 1020, fEnd: 780, dur: 0.3, peakAt: 0.44, gain: 0.12 });
    playCleanChime(1046.5, 0.16, 0.05, 0.1, 2.5);
    playCleanChime(1568.0, 0.2, 0.045, 0.17, 2.5);
  },
  catGlassClose() {
    if (!isCatSoundOn()) return;
    markSfx();
    // Đóng cửa kính "cạch" + tiếng thở phào mệt lả của mèo quản gia
    playVoiceStrike("marble", 0.78, 0, 0.72);
    playPaperBrush(660, 0.26, 0.058, 0.05, 0x7719);
    playCatMeowVoice({ delay: 0.09, fStart: 460, fPeak: 500, fEnd: 320, dur: 0.48, peakAt: 0.2, breathy: true, gain: 0.11 });
  },
  catKeyTap() {
    if (!isCatSoundOn()) return;
    markSfx();
    playVoiceStrike("tactile", 1.32, 0, 0.6);
    playVoiceStrike("tactile", 1.44, 0.055, 0.55);
    playCatMeowVoice({ delay: 0.09, fStart: 620, fPeak: 1000, fEnd: 760, dur: 0.28, peakAt: 0.42, gain: 0.12 });
  },
  catGlassSqueak() {
    if (!isCatSoundOn()) return;
    markSfx();
    // Tiếng lau mặt kính cực nhẹ và trong
    playPaperBrush(2350, 0.065, 0.02, 0, 0x5531);
    playCleanChime(2180, 0.055, 0.016, 0.03, 1.5);
  },
  catKnock() {
    if (!isCatSoundOn()) return;
    markSfx();
    // Gõ nhẹ 2 tiếng "cốc cốc" lên kính + tiếng Nori giật mình "mew?!"
    playVoiceStrike("marble", 1.55, 0, 0.44);
    playVoiceStrike("marble", 1.68, 0.085, 0.40);
    playCatMeowVoice({ delay: 0.14, fStart: 640, fPeak: 1140, fEnd: 940, dur: 0.22, peakAt: 0.54, gain: 0.105 });
  },
  catDizzy() {
    if (!isCatSoundOn()) return;
    markSfx();
    playCatMeowVoice({ fStart: 540, fPeak: 760, fEnd: 450, dur: 0.36, peakAt: 0.36, breathy: true, gain: 0.09 });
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
  const colors = ["#9E472A", "#2F5D50", "#CCA05C", "#CE6E4E", "#62A08D", "#D9A84E"];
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
    groupLabel: "Vùng đất (Lord of the Rings)",
    items: [
      { id: "light", label: "The Shire", bg: "#ECE6D4", dot: "#2C6E44", ink: "#1E2820", dark: false },
      { id: "dark", label: "Mordor", bg: "#0D0A09", dot: "#E47A26", ink: "#FFCB6B", dark: true },
      { id: "midnight", label: "Rivendell", bg: "#060D1A", dot: "#8BC2F5", ink: "#ECF4FD", dark: true },
    ],
  },
  chiikawa: {
    groupLabel: "Chế độ (Chiikawa)",
    items: [
      { id: "light", label: "Sáng", bg: "#FFFBF2", dot: "#F28CA3", ink: "#4A3832", dark: false },
      { id: "dark", label: "Tối", bg: "#131926", dot: "#68B5F0", ink: "#EEF5FF", dark: true },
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
      if (mode === "prompt") finish(inpEl.value);
      else finish(true);
    };
    const onCancel = () => {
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
  if (e.target && e.target.closest && e.target.closest("form")) {
    modalDirty = true;
  }
});
modalBodyEl.addEventListener("change", (e) => {
  if (e.target && e.target.closest && e.target.closest("form")) {
    modalDirty = true;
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
  if (!wasAlreadyOpen) SFX.open();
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

function closeModal() {
  modalOpenSeq++;
  modalDirty = false;
  modalDirtyGuardFn = null;
  lastModalCloseAt = performance.now();
  if (modalBackdrop.classList.contains("open") && !modalBackdrop.classList.contains("closing")) SFX.close();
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
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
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
          syncRatioBtns();
          computeGeometry();
          drawStage();
        };

        const onRotateClick = () => {
          rotation = (rotation + 90) % 360;
          zoom = 1;
          panX = 0;
          panY = 0;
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
          cleanup();
          resolve(null);
        };

        const onUseOrig = async () => {
          cleanup();
          try {
            const orig = await compressImageFile(file, 760, 1140, 0.85);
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

/* ===== books-series.js ===== */

// ============================
// TAB 1: TỦ SÁCH (Đầu sách -> Các mục -> Tập + Ảnh + Giá)
// ============================
let bookListCropEditMode = false;
function getPublisherSpineAbbr(rawPub) {
  const raw = String(rawPub || "").trim().replace(/\s+/g, " ");
  if (!raw || normVN(raw) === normVN("Khác")) return "Khác";
  if (normVN(raw) === normVN("Tự xuất bản")) return "TXB";
  const stripped = raw.replace(/^(?:nhà\s+xuất\s+bản|nha\s+xuat\s+ban|nxb)\.?\s+/i, "").trim() || raw;
  const words = stripped.split(/[\s\-_/]+/).filter(Boolean);
  if (words.length >= 2) {
    const pickInitial = (w) => {
      const m = w.match(/[\p{L}\p{N}]/u);
      const ch = m ? m[0] : w[0] || "";
      return ch
        .normalize("NFD")
        .replace(/[\u0300\u0301\u0303\u0309\u0323]/g, "")
        .normalize("NFC")
        .toLocaleUpperCase("vi");
    };
    return pickInitial(words[0]) + pickInitial(words[1]);
  }
  return stripped.slice(0, 3);
}

function getSeriesSpineLabel(s) {
  if (!s) return "Khác";
  const useDist = s.spineLabelMode === "dist" && String(s.distributor || "").trim();
  return getPublisherSpineAbbr(useDist ? s.distributor : s.publisher);
}

function formatSpineTitleHtml(rawTitle, hasThumb) {
  const title = String(rawTitle || "").trim();
  const calcVisualLen = (str) => {
    let total = 0;
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      if (ch === " ") total += 0.55;
      else if ("WMmw@#%".includes(ch)) total += 1.45;
      else if ('iltfrI1!.,:;"()[]\''.includes(ch)) total += 0.65;
      else if (ch !== ch.toLowerCase() && ch === ch.toUpperCase()) total += 1.28;
      else total += 1.0;
    }
    return total;
  };
  const limit = hasThumb ? 12.5 : 15.5;
  if (calcVisualLen(title) <= limit) {
    return `<span class="sp-title-vert"><span class="sp-title-scrim"><span class="sp-line">${esc(title)}</span></span></span>`;
  }
  const words = title.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    let bestIdx = 1;
    let bestScore = Infinity;
    for (let i = 1; i < words.length; i++) {
      const l1 = words.slice(0, i).join(" ");
      const l2 = words.slice(i).join(" ");
      const v1 = calcVisualLen(l1);
      const v2 = calcVisualLen(l2);
      const score = Math.max(v1, v2) + Math.abs(v1 - v2) * 0.25;
      if (score < bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }
    const line1 = words.slice(0, bestIdx).join(" ");
    const line2 = words.slice(bestIdx).join(" ");
    return `<span class="sp-title-vert is-two-line"><span class="sp-title-scrim"><span class="sp-line">${esc(line1)}</span><span class="sp-line">${esc(line2)}</span></span></span>`;
  }
  const half = Math.ceil(title.length / 2);
  return `<span class="sp-title-vert is-two-line"><span class="sp-title-scrim"><span class="sp-line">${esc(title.slice(0, half))}</span><span class="sp-line">${esc(title.slice(half))}</span></span></span>`;
}

// Helper tóm tắt nhanh dãy số tập & tập thiếu (dùng cho chế độ Dòng + Chi tiết bộ để đứng ở nhà sách check 1 giây!)
function formatVolRangesCompact(vols) {
  const nums = [...new Set((vols || []).map((v) => Number(v.number)).filter((n) => Number.isFinite(n)))].sort((a, b) => a - b);
  if (!nums.length) return "";
  const parts = [];
  let i = 0;
  while (i < nums.length) {
    let j = i;
    while (j + 1 < nums.length && Number.isInteger(nums[j]) && Number.isInteger(nums[j + 1]) && nums[j + 1] === nums[j] + 1) {
      j++;
    }
    if (j - i >= 2) parts.push(`${nums[i]}–${nums[j]}`);
    else if (j - i === 1) parts.push(`${nums[i]}, ${nums[j]}`);
    else parts.push(String(nums[i]));
    i = j + 1;
  }
  const joined = parts.length > 4 ? `${parts.slice(0, 3).join(", ")}… ${parts[parts.length - 1]}` : parts.join(", ");
  return `Tập ${joined}`;
}

function getSectionVolSummaryHtml(sec) {
  const vols = sec?.volumes || [];
  if (!vols.length) return "";
  const rangeTxt = formatVolRangesCompact(vols);
  const missing = isSpecialSection(sec) ? [] : findMissingVolumes(vols);
  if (!missing.length) return `<span>${esc(rangeTxt)}</span>`;
  const missTxt = missing.length <= 4 ? missing.join(", ") : `${missing.slice(0, 3).join(", ")}… (+${missing.length - 3})`;
  return `<span>${esc(rangeTxt)}</span> · <span class="vol-summary-missing">thiếu ${esc(missTxt)}</span>`;
}

function getSeriesVolSummaryHtml(s) {
  const allVols = getAllSeriesVolumes(s);
  if (!allVols.length) return "";
  const rangeTxt = formatVolRangesCompact(allVols);
  const missSet = new Set();
  (s.sections || []).forEach((sec) => {
    if (isSpecialSection(sec)) return;
    findMissingVolumes(sec.volumes || []).forEach((n) => missSet.add(n));
  });
  const missing = [...missSet].sort((a, b) => a - b);
  if (!missing.length) return `<span>${esc(rangeTxt)}</span>`;
  const missTxt = missing.length <= 4 ? missing.join(", ") : `${missing.slice(0, 3).join(", ")}… (+${missing.length - 3})`;
  return `<span>${esc(rangeTxt)}</span> · <span class="vol-summary-missing">thiếu ${esc(missTxt)}</span>`;
}

// Cache chỉ mục tìm kiếm sâu (tên bộ, tác giả, NXB, NPH, tên tập riêng, nhãn kỷ niệm, ghi chú từng tập) theo stateRevision
let _booksSearchCacheRev = -1;
let _booksSearchCacheMap = new Map();

function getSeriesSearchHaystack(s) {
  if (_booksSearchCacheRev !== stateRevision) {
    _booksSearchCacheRev = stateRevision;
    _booksSearchCacheMap = new Map();
  }
  const hit = _booksSearchCacheMap.get(s.id);
  if (hit !== undefined) return hit;
  const parts = [s.title, s.author || "", s.publisher, s.distributor || "", s.category, s.aliases || "", s.note || ""];
  (s.sections || []).forEach((sec) => {
    parts.push(sec.name || "", sec.note || "");
    (sec.volumes || []).forEach((v) => {
      if (v.title) parts.push(v.title);
      if (v.memoryTag) parts.push(v.memoryTag);
      if (v.note) parts.push(v.note);
      if (v.groupLabel) parts.push(v.groupLabel);
      if (v.number !== undefined && v.number !== null) parts.push(`tap ${v.number}`, `t${v.number}`);
    });
  });
  const hay = normVN(parts.join(" "));
  _booksSearchCacheMap.set(s.id, hay);
  return hay;
}

function formatCoverBadgeText(s, vols) {
  const totV = Math.round(Number(s?.totalVolumes) || 0);
  const distV = totV > 0 ? getDistinctVolumeCount(s) : vols.length;
  if (totV === 1 && distV === 1) return "1 tập";
  return totV > 0 ? `${distV}/${totV}` : `${vols.length} tập`;
}

function getFilteredSortedBooksList() {
  const q = normVN(filters.bookSearch);
  let list = state.series.filter((s) => {
    if (filters.bookGroup !== "all" && normVN(s.category) !== normVN(filters.bookGroup)) return false;
    if (filters.bookPub !== "Tất cả") {
      const pubHit = matchPublisherFilter(s.publisher, filters.bookPub);
      const distHit = filters.bookPub !== "Khác" && Boolean(s.distributor) && matchPublisherFilter(s.distributor, filters.bookPub);
      if (!pubHit && !distHit) return false;
    }
    if (q) {
      if (!getSeriesSearchHaystack(s).includes(q)) return false;
    }
    return true;
  });

  if (filters.bookSort === "name") {
    list = [...list].sort((a, b) => VI_COLLATOR.compare(a.title || "", b.title || ""));
  } else if (filters.bookSort === "vols") {
    const cntMap = new Map(list.map((x) => [x.id, getAllSeriesVolumes(x).length]));
    list = [...list].sort((a, b) => (cntMap.get(b.id) || 0) - (cntMap.get(a.id) || 0));
  } else if (filters.bookSort === "spent") {
    const spentMap = new Map(
      list.map((x) => [x.id, getAllSeriesVolumes(x).reduce((acc, v) => acc + (Number(v.paidPrice) || 0), 0)])
    );
    list = [...list].sort((a, b) => (spentMap.get(b.id) || 0) - (spentMap.get(a.id) || 0));
  }
  return list;
}

let _lastRenderedBookIdsSig = "";
let _lastRenderedBookView = "";

// Cập nhật tại chỗ 1 thẻ/dòng khi chỉ sửa tập/giá/ngày mà danh sách không đổi thứ tự -> 0 chớp ảnh, giữ nguyên vị trí cuộn!
function refreshBooksLight(seriesId = null) {
  const container = document.getElementById("booksContainer");
  if (!container) return;
  const list = getFilteredSortedBooksList();
  const idsSig = list.map((x) => x.id).join(",");
  if (
    seriesId &&
    idsSig === _lastRenderedBookIdsSig &&
    state.bookView === _lastRenderedBookView &&
    (state.bookView === "grid" || state.bookView === "list")
  ) {
    const s = list.find((x) => x.id === seriesId);
    const el = container.querySelector(`[data-id="${CSS.escape(seriesId)}"]`);
    if (s && el) {
      const vols = getAllSeriesVolumes(s);
      const secCount = (s.sections || []).length;
      const spent = vols.reduce((a, v) => a + (Number(v.paidPrice) || 0), 0);
      const totalVolsAll = list.reduce((a, x) => a + getAllSeriesVolumes(x).length, 0);
      const unitLabel = filters.bookGroup === "all" ? "bộ" : `bộ (${filters.bookGroup})`;
      const cntLbl = document.getElementById("bookCountLabel");
      if (cntLbl) cntLbl.textContent = `${list.length} ${unitLabel} · ${totalVolsAll} tập`;

      const coverSrcNow = resolveImg(s.cover);
      const isFullNow = isSeriesFull(s);
      if (state.bookView === "grid") {
        const hasTypo = Boolean(el.querySelector(".typo-cover"));
        if ((coverSrcNow && hasTypo) || (!coverSrcNow && !hasTypo)) {
          renderBooks({ skipAnim: true, preserveScroll: true });
          return;
        }
        const covEl = el.querySelector(".book-cover");
        if (covEl) {
          let fullTag = covEl.querySelector(".hanko-full");
          if (isFullNow && !fullTag) {
            fullTag = document.createElement("span");
            fullTag.className = "hanko-full";
            fullTag.textContent = "FULL";
            covEl.appendChild(fullTag);
          } else if (!isFullNow && fullTag) {
            fullTag.remove();
          }
        }
        const badge = el.querySelector(".cover-badge");
        if (badge) badge.textContent = formatCoverBadgeText(s, vols);
        const nameEl = el.querySelector(".book-name");
        if (nameEl) nameEl.textContent = s.title;
        const metaSpans = el.querySelectorAll(".book-meta span");
        if (metaSpans[0]) metaSpans[0].textContent = secCount ? `${secCount} mục` : s.publisher;
        if (metaSpans[1]) metaSpans[1].textContent = fmtMoney(spent);
        return;
      } else if (state.bookView === "list") {
        const hasBg = el.classList.contains("has-bg-cover");
        if (Boolean(coverSrcNow) !== hasBg) {
          renderBooks({ skipAnim: true, preserveScroll: true });
          return;
        }
        const titleRow = el.querySelector(".row-text-scrim > div:first-child");
        if (titleRow) {
          let fullInline = titleRow.querySelector(".hanko-inline");
          if (isFullNow && !fullInline) {
            fullInline = document.createElement("span");
            fullInline.className = "hanko-inline";
            fullInline.textContent = "FULL";
            titleRow.appendChild(fullInline);
          } else if (!isFullNow && fullInline) {
            fullInline.remove();
          }
        }
        const volEl = el.querySelector("[data-row-vols]");
        const spentEl = el.querySelector("[data-row-spent]");
        const sumEl = el.querySelector("[data-row-volsum]");
        if (volEl) volEl.textContent = `${vols.length} tập`;
        if (spentEl) spentEl.textContent = fmtMoney(spent);
        if (sumEl) {
          const sumHtml = getSeriesVolSummaryHtml(s);
          sumEl.innerHTML = sumHtml;
          sumEl.style.display = sumHtml ? "" : "none";
        }
        return;
      }
    }
  }
  renderBooks({ skipAnim: true, preserveScroll: true });
}

function renderBooks(opts = {}) {
  const container = document.getElementById("booksContainer");
  const savedScrollY = opts && opts.preserveScroll ? window.scrollY : null;
  const skipAnim = Boolean(opts && opts.skipAnim);
  const shelfRowOpt = document.getElementById("shelfTitleToggleRow");
  if (shelfRowOpt) {
    shelfRowOpt.style.display = state.bookView === "shelf" ? "flex" : "none";
    const showTitleOn = state.shelfShowTitleOnCover !== false;
    shelfRowOpt.querySelectorAll("[data-stitle]").forEach((b) => {
      b.classList.toggle("active", (b.dataset.stitle === "on") === showTitleOn);
    });
  }

  const list = getFilteredSortedBooksList();
  _lastRenderedBookIdsSig = list.map((x) => x.id).join(",");
  _lastRenderedBookView = state.bookView;

  const totalVols = list.reduce((a, s) => a + getAllSeriesVolumes(s).length, 0);
  const unitLabel = filters.bookGroup === "all" ? "bộ" : `bộ (${filters.bookGroup})`;
  document.getElementById("bookCountLabel").textContent = `${list.length} ${unitLabel} · ${totalVols} tập`;

  if (!list.length) {
    const emptyHeading =
      filters.bookGroup !== "all"
        ? `Chưa có mục nào trong "${esc(filters.bookGroup)}"`
        : state.series.length
        ? "Không tìm thấy kết quả khớp bộ lọc"
        : "Tủ sách đang trống";
    const addLbl = filters.bookGroup !== "all" ? `vào "${esc(filters.bookGroup)}"` : "bộ mới";
    container.innerHTML = `
      <div class="empty">
        ${state.series.length ? '<canvas class="search-cat-canvas" data-search-cat="1" aria-hidden="true"></canvas>' : ""}
        <div class="empty-title">${emptyHeading}</div>
        <div class="empty-desc">${
          state.series.length
            ? "Bấm nút bên dưới để thêm mới, hoặc chuyển ngăn kệ khác ở thanh trên cùng."
            : "Bấm + Thêm bộ mới để tạo đầu truyện hoặc sách, sau đó tạo các mục (bản thường, Light Novel, boxset, limited...) bên trong."
        }</div>
        <button class="btn btn-primary" id="emptyAddBookBtn">+ Thêm ${addLbl}</button>
      </div>`;
    const btn = document.getElementById("emptyAddBookBtn");
    if (btn) btn.addEventListener("click", () => openSeriesForm());
    if (typeof mountSearchMagnifierCat === "function") mountSearchMagnifierCat(container);
    return;
  }

  if (state.bookView === "grid") {
    container.innerHTML = `<div class="book-grid">${list
      .map((s, idx) => {
        const vols = getAllSeriesVolumes(s);
        const secCount = (s.sections || []).length;
        const spent = vols.reduce((a, v) => a + (Number(v.paidPrice) || 0), 0);
        const coverSrc = resolveImg(s.cover);
        const isFull = isSeriesFull(s);
        const badgeTxt = formatCoverBadgeText(s, vols);
        const coverHtml = coverSrc
          ? `<img src="${esc(coverSrc)}" alt="${esc(s.title)}" loading="lazy" decoding="async" referrerpolicy="no-referrer" />`
          : `<div class="typo-cover" style="border-left-color:${pubColorVar(s.publisher)}">
               <div class="typo-pub mono">${esc(s.publisher)}</div>
               <div class="typo-title">${esc(s.title)}</div>
               <div class="typo-cat mono">${esc(s.category)}</div>
             </div>`;
        return `
          <article class="book-card ${!skipAnim && idx < 18 ? "fx-card-in" : ""}" ${!skipAnim && idx < 18 ? `style="--stagger:${idx}"` : ""} data-id="${esc(s.id)}">
            <div class="book-cover">
              ${coverHtml}
              ${isFull ? `<span class="hanko-full">FULL</span>` : ""}
              <span class="cover-badge mono">${badgeTxt}</span>
            </div>
            <div class="book-info">
              <div class="book-name">${esc(s.title)}</div>
              <div class="book-meta">
                <span>${secCount ? `${secCount} mục` : esc(s.publisher)}</span>
                <span class="mono">${fmtMoney(spent)}</span>
              </div>
            </div>
          </article>`;
      })
      .join("")}</div>`;
    if (savedScrollY !== null && savedScrollY > 0) {
      requestAnimationFrame(() => window.scrollTo(0, savedScrollY));
    }
  } else if (state.bookView === "shelf") {
    const shelfAvailW = Math.max(300, Math.min(1080, (container.clientWidth || window.innerWidth - 32) - 8));
    const perShelf = shelfAvailW < 500 ? 7 : Math.max(8, Math.floor((shelfAvailW + 6) / 57));
    window._lastShelfCols = perShelf;
    if (!window._shelfThumbCache) window._shelfThumbCache = new Map();
    const getShelfThumb = (src) => {
      if (!src) return "";
      return window._shelfThumbCache.get(src) || "";
    };
    const renderBookcaseGroup = (groupTitle, items, baseOffset) => {
      if (!items.length) return "";
      const rows = [];
      for (let i = 0; i < items.length; i += perShelf) {
        rows.push(items.slice(i, i + perShelf));
      }
      const grpVolTotal = items.reduce((a, s) => a + getAllSeriesVolumes(s).length, 0);
      return `
        <div class="shelf-section-group">
          <div class="shelf-section-title">
            <span>${esc(groupTitle)}</span>
            <span class="mono">${items.length} bộ · ${grpVolTotal} tập</span>
          </div>
          <div class="shelf-bookcase">
            <div class="shelf-wrap" style="--shelf-cols:${perShelf};">${rows
              .map((rowItems, rIdx) => {
                const rowVolTotal = rowItems.reduce((a, s) => a + getAllSeriesVolumes(s).length, 0);
                const isFirstRow = rIdx === 0;
                return `
                  <div class="shelf-unit">
                    ${isFirstRow ? `<div class="shelf-plank shelf-plank-top" aria-hidden="true"></div>` : ""}
                    <div class="shelf-bay-cavity">
                      <div class="shelf-bay-meta is-floating mono">
                        <span>Tầng ${rIdx + 1}</span>
                        <span>${rowItems.length} bộ · ${rowVolTotal} tập</span>
                      </div>
                      <div class="shelf-row">
                      ${rowItems
                        .map((s, idx) => {
                          const vols = getAllSeriesVolumes(s);
                          const vCount = vols.length;
                          const coverSrc = resolveImg(s.cover);
                          const heightPx = 192;
                          const pubShort = getSeriesSpineLabel(s);
                          const cKey = coverSrc ? (coverSrc.length > 120 ? hashStringFast(coverSrc) : coverSrc) : "";
                          const cachedRgb = cKey && dominantColorCache.has(cKey) ? dominantColorCache.get(cKey) : null;
                          const pal = rgbToSpinePalette(cachedRgb || pubFallbackRGB(s.publisher));
                          return `
                            <button type="button" class="shelf-book-group" style="--sp-bg:${pal.bg}; --sp-cap:${pal.cap}; --sp-accent:${pal.accent}; --sp-pill:${pal.pill};" data-shelf-id="${esc(s.id)}" title="${esc(s.title)} (${vCount} tập)">
                              <span class="shelf-spine-main ${coverSrc && state.shelfShowTitleOnCover === false ? "is-hide-title" : ""}" style="height:${heightPx}px;">
                                <span class="sp-top-cap mono">${esc(pubShort)}</span>
                                ${
                                  coverSrc
                                    ? (() => {
                                        const thUrl = getShelfThumb(coverSrc);
                                        return thUrl
                                          ? `<span class="sp-cover-full"><img src="${esc(thUrl)}" alt="" decoding="async" /></span>`
                                          : `<span class="sp-cover-full"><img data-orig-cov="${esc(coverSrc)}" alt="" decoding="async" style="visibility:hidden;" /></span>`;
                                      })()
                                    : ""
                                }
                                ${formatSpineTitleHtml(s.title, false)}
                                <span class="sp-vol-box mono">${vCount}</span>
                              </span>
                            </button>`;
                        })
                        .join("")}
                      </div>
                    </div>
                    <div class="shelf-plank"></div>
                  </div>`;
              })
              .join("")}</div>
          </div>
        </div>`;
    };

    const orderedCats = getBookCategories();
    const seenInShelf = new Set();
    const shelfGroups = orderedCats
      .map((cat) => {
        const items = list.filter((s) => normVN(s.category) === normVN(cat));
        items.forEach((s) => seenInShelf.add(s.id));
        return { title: `Kệ ${cat}`, items };
      })
      .filter((g) => g.items.length > 0);
    const leftoverItems = list.filter((s) => !seenInShelf.has(s.id));
    if (leftoverItems.length) {
      shelfGroups.push({ title: "Kệ Khác", items: leftoverItems });
    }
    let offsetAcc = 0;
    const shelfHtml = shelfGroups
      .map((g) => {
        const out = renderBookcaseGroup(g.title, g.items, offsetAcc);
        offsetAcc += g.items.length;
        return out;
      })
      .join("");
    container.innerHTML = shelfHtml;

    // Nén ảnh gáy + nhuộm màu gáy theo viewport bằng IntersectionObserver (cân mượt 200+ bộ trên iOS!)
    window._shelfShrinkGen = (window._shelfShrinkGen || 0) + 1;
    const myShrinkGen = window._shelfShrinkGen;
    if (window._shelfShrinkTimer) {
      clearTimeout(window._shelfShrinkTimer);
      window._shelfShrinkTimer = null;
    }
    if (window._shelfUnitObserver) {
      try { window._shelfUnitObserver.disconnect(); } catch {}
      window._shelfUnitObserver = null;
    }

    const seriesById = new Map(list.map((x) => [x.id, x]));
    const shrinkQueue = [];
    let shrinkDraining = false;

    const processSpineImg = (imEl) => {
      if (myShrinkGen !== window._shelfShrinkGen || !imEl.isConnected) return;
      const origSrc = imEl.dataset.origCov;
      if (!origSrc) return;
      const cached = window._shelfThumbCache.get(origSrc);
      if (cached) {
        imEl.src = cached;
        imEl.style.visibility = "";
        imEl.removeAttribute("data-orig-cov");
        return;
      }
      const tmp = new Image();
      tmp.decoding = "async";
      tmp.onload = () => {
        if (myShrinkGen !== window._shelfShrinkGen || !imEl.isConnected) return;
        const existingCached = window._shelfThumbCache.get(origSrc);
        if (existingCached) {
          imEl.src = existingCached;
          imEl.style.visibility = "";
          imEl.removeAttribute("data-orig-cov");
          return;
        }
        let cvSrc = null, cvH = null, cv = null;
        try {
          const tw = 144, th = 432, pad = 4;
          const sw = tw + pad * 2, sh = th + pad * 2;
          cvSrc = document.createElement("canvas");
          cvSrc.width = sw; cvSrc.height = sh;
          const cs = cvSrc.getContext("2d");
          cs.imageSmoothingEnabled = true;
          cs.imageSmoothingQuality = "high";
          const sc = Math.max(sw / (tmp.naturalWidth || 1), sh / (tmp.naturalHeight || 1));
          const dw = tmp.naturalWidth * sc;
          const dh = tmp.naturalHeight * sc;
          cs.drawImage(tmp, (sw - dw) * 0.5, (sh - dh) * 0.22, dw, dh);

          const taps = [
            [0, 1.0],
            [-1.6, 0.4074],
            [1.6, 0.2895],
            [-3.2, 0.1364],
            [3.2, 0.12],
          ];
          cvH = document.createElement("canvas");
          cvH.width = sw; cvH.height = sh;
          const ch = cvH.getContext("2d");
          for (let k = 0; k < taps.length; k++) {
            ch.globalAlpha = taps[k][1];
            ch.drawImage(cvSrc, taps[k][0], 0);
          }
          cv = document.createElement("canvas");
          cv.width = tw; cv.height = th;
          const c2 = cv.getContext("2d");
          for (let k = 0; k < taps.length; k++) {
            c2.globalAlpha = taps[k][1];
            c2.drawImage(cvH, -pad, -pad + taps[k][0]);
          }
          c2.globalAlpha = 1;

          const hGrad = c2.createLinearGradient(0, 0, tw, 0);
          hGrad.addColorStop(0, "rgba(255,255,255,0.22)");
          hGrad.addColorStop(0.14, "rgba(255,255,255,0)");
          hGrad.addColorStop(0.86, "rgba(0,0,0,0)");
          hGrad.addColorStop(1, "rgba(0,0,0,0.28)");
          c2.fillStyle = hGrad;
          c2.fillRect(0, 0, tw, th);
          const vGrad = c2.createLinearGradient(0, 0, 0, th);
          vGrad.addColorStop(0, "rgba(12,10,8,0.14)");
          vGrad.addColorStop(0.52, "rgba(12,10,8,0.34)");
          vGrad.addColorStop(1, "rgba(12,10,8,0.48)");
          c2.fillStyle = vGrad;
          c2.fillRect(0, 0, tw, th);
          releaseCanvas(cvSrc); cvSrc = null;
          releaseCanvas(cvH); cvH = null;
          cv.toBlob((blob) => {
            releaseCanvas(cv); cv = null;
            if (!blob) return;
            let burl = window._shelfThumbCache.get(origSrc);
            if (!burl) {
              burl = URL.createObjectURL(blob);
              setShelfThumbCache(origSrc, burl);
            }
            if (myShrinkGen === window._shelfShrinkGen && imEl.isConnected) {
              imEl.src = burl;
              imEl.style.visibility = "";
              imEl.removeAttribute("data-orig-cov");
            }
          }, "image/jpeg", 0.88);
        } catch {
          releaseCanvas(cvSrc);
          releaseCanvas(cvH);
          releaseCanvas(cv);
        }
      };
      tmp.src = origSrc;
    };

    const drainShrinkQueue = () => {
      if (myShrinkGen !== window._shelfShrinkGen) {
        shrinkDraining = false;
        return;
      }
      if (typeof nori !== "undefined" && (nori.state === "walk" || nori.state === "run")) {
        window._shelfShrinkTimer = setTimeout(drainShrinkQueue, 60);
        return;
      }
      const batchEnd = Math.min(4, shrinkQueue.length);
      for (let i = 0; i < batchEnd; i++) {
        processSpineImg(shrinkQueue.shift());
      }
      if (shrinkQueue.length > 0) {
        window._shelfShrinkTimer = setTimeout(drainShrinkQueue, 28);
      } else {
        shrinkDraining = false;
      }
    };

    const hydrateShelfUnit = (unitEl) => {
      if (!unitEl || unitEl.dataset.hydrated === "1") return;
      unitEl.dataset.hydrated = "1";
      unitEl.querySelectorAll(".sp-cover-full img[data-orig-cov]").forEach((imEl) => {
        shrinkQueue.push(imEl);
      });
      if (shrinkQueue.length && !shrinkDraining) {
        shrinkDraining = true;
        window._shelfShrinkTimer = setTimeout(drainShrinkQueue, 16);
      }
      unitEl.querySelectorAll("[data-shelf-id]").forEach((el) => {
        const s = seriesById.get(el.dataset.shelfId);
        if (!s) return;
        const cSrc = resolveImg(s.cover);
        if (!cSrc) return;
        const cKey = cSrc.length > 120 ? hashStringFast(cSrc) : cSrc;
        if (!dominantColorCache.has(cKey)) {
          extractDominantColor(cSrc, s.publisher).then((rgb) => {
            if (!el.isConnected) return;
            const pal = rgbToSpinePalette(rgb);
            el.style.setProperty("--sp-bg", pal.bg);
            el.style.setProperty("--sp-cap", pal.cap);
            el.style.setProperty("--sp-accent", pal.accent);
            el.style.setProperty("--sp-pill", pal.pill);
          });
        }
      });
    };

    const shelfUnits = [...container.querySelectorAll(".shelf-unit")];
    if (typeof IntersectionObserver === "function" && shelfUnits.length > 3) {
      const obs = new IntersectionObserver(
        (entries) => {
          if (myShrinkGen !== window._shelfShrinkGen) {
            obs.disconnect();
            return;
          }
          entries.forEach((en) => {
            if (en.isIntersecting) {
              obs.unobserve(en.target);
              hydrateShelfUnit(en.target);
            }
          });
        },
        { rootMargin: "700px 0px" }
      );
      window._shelfUnitObserver = obs;
      shelfUnits.forEach((u) => obs.observe(u));
    } else {
      shelfUnits.forEach(hydrateShelfUnit);
    }

    return;
  } else {
    const hasAnyCover = list.some((s) => Boolean(resolveImg(s.cover)));
    const editOn = bookListCropEditMode && hasAnyCover;
    const barHtml = hasAnyCover
      ? `<div class="list-pos-bar">
           <span>${editOn ? "Kéo thanh trượt từng dòng để chỉnh góc ảnh" : `${list.length} ${unitLabel} · ${totalVols} tập`}</span>
           <button type="button" class="btn btn-pos-toggle ${editOn ? "btn-primary" : ""}" id="toggleBookPosEditBtn">${editOn ? "✓ Xong" : "Chỉnh góc ảnh"}</button>
         </div>`
      : "";
    container.innerHTML = `${barHtml}<div class="book-list">${list
      .map((s, idx) => {
        const vols = getAllSeriesVolumes(s);
        const secCount = (s.sections || []).length;
        const spent = vols.reduce((a, v) => a + (Number(v.paidPrice) || 0), 0);
        const coverSrc = resolveImg(s.cover);
        const posY = getCoverPosY(s);
        const volSumHtml = getSeriesVolSummaryHtml(s);
        const rowHtml = `
          <div class="book-row ${!skipAnim && idx < 18 ? "fx-card-in" : ""} ${coverSrc ? "has-bg-cover" : ""} ${editOn && coverSrc ? "is-pos-editing" : ""}" ${!skipAnim && idx < 18 ? `style="--stagger:${idx}"` : ""} data-id="${esc(s.id)}">
            ${coverSrc ? `<div class="row-bg-cover"><img src="${esc(coverSrc)}" style="object-position:center ${posY}%;" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" /></div>` : ""}
            <div style="min-width:0;">
              <div class="row-text-scrim">
                <div style="font-weight:600; display:flex; align-items:center; gap:5px; min-width:0;"><span style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(s.title)}</span>${isSeriesFull(s) ? `<span class="hanko-inline">FULL</span>` : ""}</div>
                <div class="small-muted" style="margin-top:2px;">${esc(s.publisher)}${s.distributor ? ` · ${esc(s.distributor)}` : ""} · ${esc(s.category)} · ${secCount} mục</div>
                ${volSumHtml ? `<div class="vol-summary-line mono" data-row-volsum>${volSumHtml}</div>` : `<div class="vol-summary-line mono" data-row-volsum style="display:none;"></div>`}
              </div>
            </div>
            <div class="row-text-scrim is-right" style="text-align:right; align-items:flex-end;">
              <div class="mono" style="font-size:12.5px; font-weight:600;" data-row-vols>${vols.length} tập</div>
              <div class="mono small-muted" data-row-spent>${fmtMoney(spent)}</div>
            </div>
          </div>`;
        if (editOn && coverSrc) {
          return `
            <div class="row-pos-group">
              ${rowHtml}
              <div class="row-pos-ctrl" data-pos-ctrl="1">
                <span class="row-pos-lbl mono" data-pos-val="${esc(s.id)}">${posY}%</span>
                <input type="range" class="row-pos-slider" min="0" max="100" value="${posY}" data-pos-series="${esc(s.id)}" aria-label="Chỉnh góc ảnh ${esc(s.title)}" />
                <button type="button" class="row-pos-reset" data-pos-reset="${esc(s.id)}" title="Về mặc định 25%">↺</button>
              </div>
            </div>`;
        }
        return rowHtml;
      })
      .join("")}</div>`;

    const togglePosBtn = container.querySelector("#toggleBookPosEditBtn");
    if (togglePosBtn) {
      togglePosBtn.addEventListener("click", () => {
        bookListCropEditMode = !bookListCropEditMode;
        SFX.filter();
        renderBooks();
      });
    }

    if (savedScrollY !== null && savedScrollY > 0) {
      requestAnimationFrame(() => window.scrollTo(0, savedScrollY));
    }
    if (editOn) {
      container.querySelectorAll("[data-pos-ctrl]").forEach((ctrl) => {
        ctrl.addEventListener("click", (e) => e.stopPropagation());
        ctrl.addEventListener("pointerdown", (e) => e.stopPropagation());
      });
      container.querySelectorAll("[data-pos-series]").forEach((slider) => {
        const sid = slider.dataset.posSeries;
        const grp = slider.closest(".row-pos-group");
        const img = grp ? grp.querySelector(".row-bg-cover img") : null;
        const lbl = grp ? grp.querySelector(`[data-pos-val="${sid}"]`) : null;
        slider.addEventListener("input", () => {
          const val = Math.max(0, Math.min(100, Math.round(Number(slider.value) || 0)));
          if (img) img.style.objectPosition = `center ${val}%`;
          if (lbl) lbl.textContent = `${val}%`;
        });
        slider.addEventListener("change", () => {
          const val = Math.max(0, Math.min(100, Math.round(Number(slider.value) || 0)));
          const item = state.series.find((x) => x.id === sid);
          if (item) {
            item.coverPosY = val;
            saveState();
            if (typeof renderMerch === "function") renderMerch();
            SFX.filter();
          }
        });
      });
      container.querySelectorAll("[data-pos-reset]").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          const sid = btn.dataset.posReset;
          const grp = btn.closest(".row-pos-group");
          const img = grp ? grp.querySelector(".row-bg-cover img") : null;
          const lbl = grp ? grp.querySelector(`[data-pos-val="${sid}"]`) : null;
          const slider = grp ? grp.querySelector(`[data-pos-series="${sid}"]`) : null;
          if (img) img.style.objectPosition = "center 25%";
          if (lbl) lbl.textContent = "25%";
          if (slider) slider.value = "25";
          const item = state.series.find((x) => x.id === sid);
          if (item) {
            item.coverPosY = 25;
            saveState();
            if (typeof renderMerch === "function") renderMerch();
            SFX.filter();
          }
        });
      });
    }
  }

}

(function bindBooksContainerDelegation() {
  const container = document.getElementById("booksContainer");
  if (!container || container.dataset.delegated) return;
  container.dataset.delegated = "1";
  container.addEventListener("click", (e) => {
    if (
      document.body.classList.contains("is-modal-open") ||
      modalBackdrop.classList.contains("open") ||
      modalBackdrop.classList.contains("closing") ||
      performance.now() - lastModalCloseAt < 520 ||
      performance.now() - lastModalStepAt < 380
    ) {
      return;
    }
    const shelfBtn = e.target.closest("[data-shelf-id]");
    if (shelfBtn && container.contains(shelfBtn)) {
      if (shelfBtn.classList.contains("pulled")) return;
      const sid = shelfBtn.dataset.shelfId;
      if (!sid) return;
      SFX.shelfPull();
      shelfBtn.classList.add("pulled");
      setTimeout(() => {
        if (
          document.body.classList.contains("is-modal-open") ||
          modalBackdrop.classList.contains("open") ||
          modalBackdrop.classList.contains("closing") ||
          performance.now() - lastModalCloseAt < 520
        ) {
          shelfBtn.classList.remove("pulled");
          return;
        }
        openSeriesDetail(sid);
        setTimeout(() => shelfBtn.classList.remove("pulled"), 140);
      }, 120);
      return;
    }
    const cardEl = e.target.closest("[data-id]");
    if (cardEl && container.contains(cardEl)) {
      if (state.bookView === "list" && bookListCropEditMode) return;
      SFX.openBook();
      openSeriesDetail(cardEl.dataset.id);
    }
  });
})();

// Helper đọc từng dòng khi Nhập nhanh nhiều bộ từ danh sách
// Hỗ trợ linh hoạt:
//   "Chainsaw Man"
//   "Chainsaw Man - 16 tập" / "Chainsaw Man (1-16)"
//   "Chainsaw Man | 1-16 | 45000"
//   "Chainsaw Man | Kim Đồng | 1-16 | 45000 | 15"
function parseBatchSeriesLines(rawText, defaults) {
  const lines = (rawText || "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const pubMap = {};
  const activePubs = getAllPublishers().filter((p) => normVN(p) !== normVN("Khác"));
  activePubs.forEach((p) => {
    const k = normVN(p);
    if (!k) return;
    pubMap[k] = p;
    pubMap["nxb " + k] = p;
    if (k === "kim dong") pubMap["kim"] = p;
    else if (k === "nha nam") pubMap["nn"] = p;
    else if (k === "tu xuat ban") pubMap["txb"] = p;
  });
  const parsePub = (str) => {
    const k = normVN(str);
    return pubMap[k] || null;
  };
  const parseRange = (str) => {
    const s = (str || "").trim();
    let m = s.match(/^(\d+)\s*[-–~]\s*(\d+)$/);
    if (m) return { from: Math.max(1, Number(m[1])), to: Math.max(1, Number(m[2])) };
    m = s.match(/^(\d+)\s*(?:tập|tap|q|quyển|quyen|vol)?$/i);
    if (m && Number(m[1]) >= 1 && Number(m[1]) <= 300) {
      return { from: 1, to: Number(m[1]) };
    }
    return null;
  };

  const parsed = [];
  for (const line of lines) {
    let title = line;
    let publisher = defaults.publisher;
    let from = defaults.defaultFrom;
    let to = defaults.defaultTo;
    let coverPrice = defaults.coverPrice;
    let discount = defaults.discount;

    if (line.includes("|")) {
      const parts = line.split("|").map((p) => p.trim()).filter(Boolean);
      title = parts[0] || "";
      for (let i = 1; i < parts.length; i++) {
        const p = parts[i];
        const maybePub = parsePub(p);
        if (maybePub) {
          publisher = maybePub;
          continue;
        }
        if (/^\d{1,3}\s*%$/.test(p)) {
          discount = Math.min(100, Math.max(0, Number(p.replace("%", "").trim())));
          continue;
        }
        const rng = parseRange(p);
        if (rng && (p.includes("-") || p.includes("–") || /tập|tap|q|vol/i.test(p) || Number(p) <= 300)) {
          if (Number(p) <= 300 && i >= 3 && from && to) {
            // Nếu đã có range trước đó và số nhỏ <= 100 ở cuối -> hiểu là % chiết khấu
            if (Number(p) <= 100) {
              discount = Number(p);
              continue;
            }
          }
          from = rng.from;
          to = Math.max(rng.from, rng.to);
          continue;
        }
        const digits = Number(p.replace(/[^\d]/g, ""));
        if (digits >= 1000) {
          coverPrice = digits;
        } else if (digits > 0 && digits <= 100 && p.match(/^\d+$/)) {
          discount = digits;
        }
      }
    } else {
      // Cú pháp tự nhiên không cần dấu |:
      // "Chainsaw Man (1-16)", "Chainsaw Man - 16 tập", "Chainsaw Man 1-16"
      let m = line.match(/^(.*?)\s*[\(\[]\s*(\d+)\s*[-–~]\s*(\d+)\s*[\)\]]\s*$/);
      if (m) {
        title = m[1].trim();
        from = Math.max(1, Number(m[2]));
        to = Math.max(from, Number(m[3]));
      } else {
        m = line.match(/^(.*?)\s*[-–:,]?\s*(\d+)\s*[-–~]\s*(\d+)\s*(?:tập|tap|vol)?$/i);
        if (m && m[1].trim().length >= 2) {
          title = m[1].trim();
          from = Math.max(1, Number(m[2]));
          to = Math.max(from, Number(m[3]));
        } else {
          m = line.match(/^(.*?)\s*[-–:,(\s]+(\d+)\s*(?:tập|tap|quyển|quyen)\)?$/i);
          if (m && m[1].trim().length >= 2) {
            title = m[1].trim();
            from = 1;
            to = Math.max(1, Number(m[2]));
          }
        }
      }
    }

    if (!title) continue;
    const volCount = from && to && to >= from ? Math.min(150, to - from + 1) : 0;
    const paidPerVol = Math.round(coverPrice * (1 - discount / 100));
    parsed.push({
      title,
      publisher,
      from: volCount ? from : 0,
      to: volCount ? from + volCount - 1 : 0,
      volCount,
      coverPrice,
      discount,
      paidPerVol,
      totalPaid: paidPerVol * volCount,
    });
  }
  return parsed;
}

async function openSeriesForm(existingId = null, initialMode = "single") {
  const modalTok = claimModalOpenToken();
  const s = existingId ? state.series.find((x) => x.id === existingId) : null;
  if (s?.cover) {
    await ensureImgKeysLoaded([s.cover]);
    if (!isModalOpenTokenCurrent(modalTok)) return;
  }
  let currentCover = resolveImg(s?.cover || "");
  let currentCoverPosY = getCoverPosY(s);
  const last = { ...DEFAULT_STATE.lastEntry, ...(state.lastEntry || {}) };
  const defCat = s
    ? findCanonicalBookCategory(s.category)
    : filters.bookGroup !== "all"
    ? findCanonicalBookCategory(filters.bookGroup)
    : findCanonicalBookCategory(last.category);
  const defPub = s ? s.publisher : getSafeDefaultPublisher();
  const defDist = s ? (s.distributor || "") : "";
  const defSecName = last.sectionName || "Bản thường";
  const isCreate = !s;

  const modeSwitchHtml = isCreate
    ? `<div class="scope-switch" id="addSeriesModeSwitch" style="margin-bottom:12px;">
         <button type="button" class="${initialMode === "single" ? "active" : ""}" data-smode="single">Nhập 1 bộ (đủ tập)</button>
         <button type="button" class="${initialMode === "batch" ? "active" : ""}" data-smode="batch">Nhập nhiều bộ nhanh</button>
       </div>`
    : "";

  const quickVolBlockHtml = isCreate
    ? `<div class="quick-box">
         <div class="quick-box-head">
           <span class="quick-box-title">Nhập luôn Mục & Tập (tuỳ chọn)</span>
           <label style="display:inline-flex; align-items:center; gap:5px; font-size:12px; margin:0; cursor:pointer;">
             <input type="checkbox" id="quickVolEnable" checked style="width:15px; height:15px;" />
             <span>Thêm tập ngay</span>
           </label>
         </div>
         <div id="quickVolFields" class="form-grid" style="gap:9px;">
           <div class="field">
             <label>Tên mục</label>
             <input name="quickSecName" id="quickSecNameInput" value="${esc(defSecName)}" placeholder="VD: Bản thường, Boxset, Limited..." />
             <div class="preset-chips" id="quickSecPresets">
               ${["Bản thường", "Light Novel", "Limited", "Boxset", "Artbook", "Bìa cứng"]
                 .map((p) => `<button type="button" class="preset-chip" data-qsec="${esc(p)}">${esc(p)}</button>`)
                 .join("")}
             </div>
           </div>
           <div class="form-row-2">
             <div class="field">
               <label>Từ tập</label>
               <input name="quickFrom" id="quickFromIn" type="number" min="1" value="1" />
             </div>
             <div class="field">
               <label>Đến tập</label>
               <input name="quickTo" id="quickToIn" type="number" min="1" value="1" />
             </div>
           </div>
           <div class="form-row-2">
             <div class="field">
               <label id="quickCoverPriceLabel">Giá bìa / tập (VNĐ)</label>
               <input name="quickCoverPrice" id="quickCoverPriceIn" type="number" min="0" value="${last.coverPrice ?? 35000}" />
             </div>
             <div class="field">
               <label>Chiết khấu (%)</label>
               <input name="quickDiscount" id="quickDiscountIn" type="number" min="0" max="100" value="${last.discount ?? 15}" />
             </div>
           </div>
           <div class="ck-row" id="quickCkRow">
             ${CK_PRESETS.map((pct) => `<button type="button" class="ck-btn mono" data-sck="${pct}">-${pct}%</button>`).join("")}
           </div>
           <div class="field">
             <label>Ngày mua (đồng bộ Kỷ niệm)</label>
             <input name="quickDate" id="quickDateIn" type="date" value="${todayISO()}" />
           </div>
           <label class="check-inline">
             <input type="checkbox" id="quickLegacyChk" />
             <span>Mua từ trước (không tính vào hạn mức tháng này)</span>
           </label>
           <div class="small-muted mono" id="quickVolSummary"></div>
         </div>
       </div>`
    : "";

  const singleFormHtml = `
    <form id="seriesForm" class="form-grid" style="${initialMode === "batch" && isCreate ? "display:none;" : ""}">
      <div class="field">
        <label>Tên bộ truyện / Đầu sách *</label>
        <input name="title" id="seriesTitleInput" required value="${esc(s?.title || "")}" placeholder="VD: Dungeon Meshi, Chainsaw Man, Rừng Na Uy..." />
      </div>
      <div class="form-row-2">
        <div class="field">
          <label>Tác giả (tuỳ chọn)</label>
          <input name="author" id="seriesAuthorInput" value="${esc(s?.author || "")}" placeholder="VD: Tatsuki Fujimoto..." />
        </div>
        <div class="field">
          <label>Danh mục / Ngăn kệ</label>
          ${renderBookCategorySelectFieldHtml({ name: "category", id: "seriesCatSel", selected: defCat })}
        </div>
      </div>
      <div class="form-row-2">
        <div class="field">
          <label>Nhà xuất bản</label>
          ${renderPublisherSelectFieldHtml({ name: "publisher", id: "seriesPubSel", selected: defPub })}
        </div>
        <div class="field">
          <label>Nhà phát hành (tuỳ chọn)</label>
          ${renderDistributorSelectFieldHtml({ name: "distributor", id: "seriesDistSel", selected: defDist })}
        </div>
      </div>
      <div class="field">
        <label>Nhãn trên gáy sách (chế độ Kệ)</label>
        <input type="hidden" name="spineLabelMode" id="seriesSpineModeIn" value="${s?.spineLabelMode === "dist" ? "dist" : "pub"}" />
        <div class="scope-switch" id="seriesSpineModeSwitch" style="margin-bottom:0;">
          <button type="button" class="${s?.spineLabelMode !== "dist" ? "active" : ""}" data-spmode="pub" id="seriesSpPubBtn">Hiện NXB</button>
          <button type="button" class="${s?.spineLabelMode === "dist" ? "active" : ""}" data-spmode="dist" id="seriesSpDistBtn">Hiện NPH</button>
        </div>
      </div>
      <div class="form-row-2">
        <div class="field">
          <label>Trạng thái theo dõi</label>
          <select name="status">
            ${["Đang theo", "Đã full", "Tạm ngưng"]
              .map((st) => `<option value="${st}" ${s?.status === st ? "selected" : ""}>${st}</option>`)
              .join("")}
          </select>
        </div>
        <div class="field">
          <label>Tổng số tập bộ (tuỳ chọn)</label>
          <input name="totalVolumes" type="number" min="0" value="${s?.totalVolumes ? esc(s.totalVolumes) : ""}" placeholder="VD: 20 (tự đóng dấu FULL)" />
        </div>
      </div>
      ${quickVolBlockHtml}
      <div class="field">
        <label>Ảnh bìa đại diện (tuỳ chọn)</label>
        <div class="cover-preview-wrap">
          <div class="cover-preview" id="coverPreviewBox">
            ${currentCover ? `<img src="${esc(currentCover)}" alt="" referrerpolicy="no-referrer" />` : "Bìa chữ"}
          </div>
          <div style="flex:1; min-width:0; display:flex; flex-direction:column; gap:6px;">
            <label class="bai-dropzone bai-dropzone-sm">
              <span class="dz-title">Kéo & thả ảnh vào đây</span>
              <span class="dz-sub">Hoặc chạm để chọn ảnh bìa</span>
              <input type="file" id="coverFileInput" accept="image/*" style="display:none;" />
            </label>
            <div style="display:flex; flex-wrap:wrap; gap:6px;">
              <button type="button" class="btn btn-sm btn-danger" id="clearCoverBtn" style="${currentCover ? "" : "display:none;"}">Xoá ảnh</button>
              <button type="button" class="btn btn-sm" id="undoCoverBtn" style="display:none;">Hoàn tác ảnh</button>
            </div>
          </div>
        </div>
        <div class="row-pos-editor" id="seriesCoverPosWrap" style="${currentCover ? "" : "display:none;"}">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:5px;">
            <span class="small-muted" style="font-size:11px; font-weight:600;">Góc ảnh khi xem dạng Dòng (kéo trực tiếp hoặc trượt)</span>
            <span class="mono small-muted" id="seriesCoverPosVal">${currentCoverPosY}%</span>
          </div>
          <div class="row-pos-preview has-bg-cover" id="seriesCoverPosPreview">
            <div class="row-bg-cover"><img id="seriesCoverPosImg" src="${esc(currentCover)}" style="object-position:center ${currentCoverPosY}%;" alt="" /></div>
            <div class="row-text-scrim" style="min-width:0;">
              <div id="seriesCoverPosTitle" style="font-weight:600; font-size:13px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(s?.title || "Tên bộ truyện")}</div>
              <div class="small-muted" style="font-size:11px;">Kéo lên/xuống để chọn góc ảnh</div>
            </div>
          </div>
          <div class="row-pos-editor-bar">
            <span class="small-muted">Trên</span>
            <input type="range" id="seriesCoverPosSlider" min="0" max="100" value="${currentCoverPosY}" />
            <span class="small-muted">Dưới</span>
            <button type="button" class="btn btn-sm" id="seriesCoverPosReset" style="height:24px; font-size:11px; padding:0 7px;">Mặc định</button>
          </div>
        </div>
      </div>
      <div class="field">
        <label>Ghi chú</label>
        <textarea name="note" placeholder="Bản in, bọc plastic, chỗ hay mua...">${esc(s?.note || "")}</textarea>
      </div>
      <div class="modal-actions" style="justify-content:space-between; flex-wrap:wrap;">
        <div>
          ${isCreate ? `<button type="button" class="btn btn-sm" id="saveAndNextSeriesBtn">Lưu & Nhập bộ tiếp</button>` : `<button type="button" class="btn btn-sm" id="cancelSeriesBtn">Huỷ</button>`}
        </div>
        <div style="display:flex; gap:8px;">
          ${isCreate ? `<button type="button" class="btn btn-sm" id="cancelSeriesBtn">Huỷ</button>` : ""}
          <button type="submit" class="btn btn-sm btn-primary">${s ? "Lưu thay đổi" : "Lưu & Mở bộ"}</button>
        </div>
      </div>
    </form>`;

  const batchFormHtml = isCreate
    ? `<form id="batchSeriesForm" class="form-grid" style="${initialMode === "batch" ? "" : "display:none;"}">
         <div class="small-muted">
           Mỗi dòng là 1 bộ truyện/sách — dán từ Ghi chú iPhone hoặc gõ nhanh. Hỗ trợ:<br/>
           <code>Chainsaw Man - 16 tập</code> · <code>Vagabond (1-12)</code> · <code>Rừng Na Uy</code><br/>
           Hoặc đủ cột: <code>Tên bộ | NXB | 1-10 | 45000 | 15</code>
         </div>
         <div class="field">
           <label>Danh sách bộ truyện / sách *</label>
           <textarea class="bulk-textarea" id="batchLinesInput" placeholder="Chainsaw Man - 16 tập&#10;Dungeon Meshi (1-14)&#10;JoJo Phần 1 | Kim Đồng | 1-3 | 120000 | 15&#10;Rừng Na Uy"></textarea>
         </div>
         <div class="form-row-2">
           <div class="field">
             <label>NXB mặc định</label>
             ${renderPublisherSelectFieldHtml({ name: "", id: "batchPubSel", selected: defPub })}
           </div>
           <div class="field">
             <label>Nhà phát hành mặc định</label>
             ${renderDistributorSelectFieldHtml({ name: "", id: "batchDistSel", selected: "" })}
           </div>
         </div>
         <div class="form-row-2">
           <div class="field">
             <label>Danh mục mặc định</label>
             ${renderBookCategorySelectFieldHtml({ name: "", id: "batchCatSel", selected: defCat })}
           </div>
           <div class="field">
             <label>Tên mục mặc định</label>
             <input id="batchSecInput" value="${esc(defSecName)}" placeholder="Bản thường" />
           </div>
         </div>
         <div class="field">
           <label>Số tập mặc định (khi dòng chỉ ghi tên)</label>
           <input id="batchDefVols" type="number" min="0" value="1" />
         </div>
         <div class="form-row-2">
           <div class="field">
             <label>Giá bìa mặc định / tập</label>
             <input id="batchDefPrice" type="number" min="0" value="${last.coverPrice ?? 35000}" />
           </div>
           <div class="field">
             <label>Chiết khấu mặc định (%)</label>
             <input id="batchDefCk" type="number" min="0" max="100" value="${last.discount ?? 15}" />
           </div>
         </div>
         <div class="ck-row" id="batchCkRow">
           ${CK_PRESETS.map((pct) => `<button type="button" class="ck-btn mono" data-batchck="${pct}">-${pct}%</button>`).join("")}
         </div>
         <div class="field">
           <label>Ngày mua mặc định (đồng bộ Kỷ niệm)</label>
           <input id="batchDateIn" type="date" value="${todayISO()}" />
         </div>
         <label class="check-inline">
           <input type="checkbox" id="batchLegacyChk" checked />
           <span>Mua từ trước (không tính vào hạn mức tháng này)</span>
         </label>
         <div class="boxset-hint mono" id="batchPreviewSummary">Gõ hoặc dán danh sách ở trên để xem trước.</div>
         <div class="modal-actions">
           <button type="button" class="btn btn-sm" id="cancelBatchBtn">Huỷ</button>
           <button type="submit" class="btn btn-sm btn-primary" id="submitBatchBtn">Nhập tất cả vào tủ</button>
         </div>
       </form>`
    : "";

  openModal(s ? "Sửa đầu sách" : "Thêm đầu sách", modeSwitchHtml + singleFormHtml + batchFormHtml, (body) => {
    const singleForm = body.querySelector("#seriesForm");
    const batchForm = body.querySelector("#batchSeriesForm");
    const spModeIn = body.querySelector("#seriesSpineModeIn");
    const spModeSwitch = body.querySelector("#seriesSpineModeSwitch");
    const spPubBtn = body.querySelector("#seriesSpPubBtn");
    const spDistBtn = body.querySelector("#seriesSpDistBtn");
    const sPubSelEl = body.querySelector("#seriesPubSel");
    const sDistSelEl = body.querySelector("#seriesDistSel");

    const syncSpineSwitchLabels = () => {
      if (!spPubBtn || !spDistBtn || !sPubSelEl || !sDistSelEl) return;
      let curPub = sPubSelEl.value;
      if (curPub === "__custom__") {
        const ci = sPubSelEl.closest("[data-pub-wrap]")?.querySelector("[data-pub-custom-input]");
        curPub = (ci?.value || "").trim() || "Khác";
      }
      let curDist = sDistSelEl.value;
      if (curDist === "__custom__") {
        const ci = sDistSelEl.closest("[data-dist-wrap]")?.querySelector("[data-dist-custom-input]");
        curDist = (ci?.value || "").trim();
      }
      spPubBtn.textContent = `Hiện NXB (${getPublisherSpineAbbr(curPub)})`;
      spDistBtn.textContent = curDist ? `Hiện NPH (${getPublisherSpineAbbr(curDist)})` : "Hiện NPH (chưa chọn)";
    };

    wirePublisherSelectField(singleForm, syncSpineSwitchLabels);
    wireDistributorSelectField(singleForm, syncSpineSwitchLabels);
    wireBookCategorySelectField(singleForm);
    const sPubCustomIn = sPubSelEl?.closest("[data-pub-wrap]")?.querySelector("[data-pub-custom-input]");
    if (sPubCustomIn) sPubCustomIn.addEventListener("input", syncSpineSwitchLabels);
    const sDistCustomIn = sDistSelEl?.closest("[data-dist-wrap]")?.querySelector("[data-dist-custom-input]");
    if (sDistCustomIn) sDistCustomIn.addEventListener("input", syncSpineSwitchLabels);
    if (spModeSwitch && spModeIn) {
      spModeSwitch.addEventListener("click", (e) => {
        const btn = e.target.closest("button[data-spmode]");
        if (!btn) return;
        const mode = btn.dataset.spmode === "dist" ? "dist" : "pub";
        spModeIn.value = mode;
        spModeSwitch.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b === btn));
        SFX.filter();
        if (mode === "dist" && sDistSelEl && !sDistSelEl.value) {
          showToast("Chọn thêm Nhà phát hành ở trên để hiện lên gáy sách nhé.");
        }
      });
    }
    syncSpineSwitchLabels();
    const previewBox = body.querySelector("#coverPreviewBox");
    const clearBtn = body.querySelector("#clearCoverBtn");

    // Mode switch (1 bộ vs Nhập nhiều bộ)
    const modeSwitch = body.querySelector("#addSeriesModeSwitch");
    if (modeSwitch) {
      modeSwitch.addEventListener("click", (e) => {
        const btn = e.target.closest("button[data-smode]");
        if (!btn) return;
        const isBatch = btn.dataset.smode === "batch";
        modeSwitch.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b === btn));
        singleForm.style.display = isBatch ? "none" : "grid";
        if (batchForm) batchForm.style.display = isBatch ? "grid" : "none";
      });
    }

    const posWrap = body.querySelector("#seriesCoverPosWrap");
    const posPreview = body.querySelector("#seriesCoverPosPreview");
    const posImg = body.querySelector("#seriesCoverPosImg");
    const posSlider = body.querySelector("#seriesCoverPosSlider");
    const posValEl = body.querySelector("#seriesCoverPosVal");
    const posTitleEl = body.querySelector("#seriesCoverPosTitle");
    const posResetBtn = body.querySelector("#seriesCoverPosReset");
    const titleInpEl = body.querySelector("#seriesTitleInput");

    const syncSeriesPosUI = (val) => {
      currentCoverPosY = Math.max(0, Math.min(100, Math.round(Number(val) || 0)));
      if (posImg) posImg.style.objectPosition = `center ${currentCoverPosY}%`;
      if (posSlider) posSlider.value = String(currentCoverPosY);
      if (posValEl) posValEl.textContent = `${currentCoverPosY}%`;
    };

    if (posSlider) {
      posSlider.addEventListener("input", () => syncSeriesPosUI(posSlider.value));
    }
    if (posResetBtn) {
      posResetBtn.addEventListener("click", () => syncSeriesPosUI(25));
    }
    if (titleInpEl && posTitleEl) {
      titleInpEl.addEventListener("input", () => {
        posTitleEl.textContent = titleInpEl.value.trim() || "Tên bộ truyện";
      });
    }
    if (posPreview) {
      let dragStartY = 0;
      let dragStartPos = currentCoverPosY;
      let dragging = false;
      posPreview.addEventListener("pointerdown", (e) => {
        dragging = true;
        dragStartY = e.clientY;
        dragStartPos = currentCoverPosY;
        posPreview.setPointerCapture?.(e.pointerId);
      });
      posPreview.addEventListener("pointermove", (e) => {
        if (!dragging) return;
        const dy = e.clientY - dragStartY;
        syncSeriesPosUI(dragStartPos - dy * 0.75);
      });
      const endDrag = () => { dragging = false; };
      posPreview.addEventListener("pointerup", endDrag);
      posPreview.addEventListener("pointercancel", endDrag);
    }

    const setPreview = (url) => {
      currentCover = url || "";
      previewBox.innerHTML = currentCover
        ? `<img src="${esc(currentCover)}" alt="" referrerpolicy="no-referrer" />`
        : "Bìa chữ";
      clearBtn.style.display = currentCover ? "" : "none";
      if (posWrap) posWrap.style.display = currentCover ? "" : "none";
      if (posImg) posImg.src = currentCover || "";
    };

    const undoCoverBtn = body.querySelector("#undoCoverBtn");
    let clearedCoverBackup = "";

    body.querySelector("#cancelSeriesBtn").addEventListener("click", async () => {
      if (!(await checkModalDiscardConfirmed())) return;
      if (s) openSeriesDetail(s.id);
      else closeModal();
    });
    clearBtn.addEventListener("click", () => {
      if (currentCover) clearedCoverBackup = currentCover;
      setPreview("");
      if (undoCoverBtn && clearedCoverBackup) undoCoverBtn.style.display = "";
      showToast("Đã xoá ảnh bìa — bấm 'Hoàn tác ảnh' nếu lỡ tay.");
    });

    if (undoCoverBtn) {
      undoCoverBtn.addEventListener("click", () => {
        if (!clearedCoverBackup) return;
        setPreview(clearedCoverBackup);
        clearedCoverBackup = "";
        undoCoverBtn.style.display = "none";
        showToast("Đã khôi phục ảnh bìa.");
      });
    }

    body.querySelector("#coverFileInput").addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (!file) return;
      const cropped = await openImageCropper(file, { ratio: 2 / 3, maxW: 760, maxH: 1140, quality: 0.85, title: "Cắt ảnh bìa" });
      if (cropped) {
        setPreview(cropped);
        if (undoCoverBtn) undoCoverBtn.style.display = "none";
      }
    });

    // Quick Volume block inside Single Series Form
    const qEnable = body.querySelector("#quickVolEnable");
    const qFields = body.querySelector("#quickVolFields");
    const qSecIn = body.querySelector("#quickSecNameInput");
    const qFromIn = body.querySelector("#quickFromIn");
    const qToIn = body.querySelector("#quickToIn");
    const qPriceIn = body.querySelector("#quickCoverPriceIn");
    const qDiscIn = body.querySelector("#quickDiscountIn");
    const qCkRow = body.querySelector("#quickCkRow");
    const qDateIn = body.querySelector("#quickDateIn");
    const qSummary = body.querySelector("#quickVolSummary");
    let quickDateTouched = false;
    if (qDateIn) qDateIn.addEventListener("change", () => { quickDateTouched = true; });

    const updateQuickVolPreview = () => {
      if (!qEnable || !qFields) return;
      qFields.style.display = qEnable.checked ? "grid" : "none";
      if (!qEnable.checked) return;
      const f = Math.round(Number(qFromIn.value) || 0);
      const t = Math.round(Number(qToIn.value) || 0);
      const cp = Math.max(0, Number(qPriceIn.value) || 0);
      const d = Math.min(100, Math.max(0, Number(qDiscIn.value) || 0));
      qCkRow.querySelectorAll(".ck-btn").forEach((b) => {
        b.classList.toggle("active", Number(b.dataset.sck) === d);
      });
      const count = t - f + 1;
      if (count < 1) {
        qSummary.textContent = "Đến tập phải >= Từ tập.";
        return;
      }
      const paid = Math.round(cp * (1 - d / 100));
      qSummary.textContent = `Tạo mục "${qSecIn.value.trim() || "Bản thường"}" gồm ${count} tập · ${fmtMoney(paid)}/tập (Tổng ${fmtMoney(paid * count)})`;
    };

    if (qEnable) {
      qEnable.addEventListener("change", updateQuickVolPreview);
      [qSecIn, qFromIn, qToIn, qPriceIn, qDiscIn].forEach((el) => el.addEventListener("input", updateQuickVolPreview));
      body.querySelectorAll("#quickSecPresets [data-qsec]").forEach((btn) => {
        btn.addEventListener("click", () => {
          qSecIn.value = btn.dataset.qsec;
          updateQuickVolPreview();
        });
      });
      qCkRow.querySelectorAll(".ck-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          qDiscIn.value = btn.dataset.sck;
          updateQuickVolPreview();
        });
      });
      updateQuickVolPreview();
    }

    const handleSaveSingle = (continueAdding) => {
      if (!singleForm.reportValidity()) return;
      const fd = new FormData(singleForm);
      const title = fd.get("title").trim();
      if (!title) return;
      const publisher = resolvePublisherSelectValue(body.querySelector("#seriesPubSel"), "Khác");
      const distributor = resolveDistributorSelectValue(body.querySelector("#seriesDistSel"));
      const category = resolveBookCategorySelectValue(body.querySelector("#seriesCatSel"));

      const spineLabelMode = fd.get("spineLabelMode") === "dist" && distributor ? "dist" : "pub";

      if (s) {
        pushUndo(`sửa "${s.title}"`);
        s.title = title;
        s.author = (fd.get("author") || "").trim();
        s.publisher = publisher;
        s.distributor = distributor;
        s.spineLabelMode = spineLabelMode;
        s.category = category;
        s.status = fd.get("status");
        s.totalVolumes = Math.max(0, Math.round(Number(fd.get("totalVolumes")) || 0));
        s.note = fd.get("note").trim();
        s.cover = currentCover;
        s.coverPosY = currentCoverPosY;
        saveState();
        renderBooks();
        renderMerch();
        renderNews();
        renderSpending();
        openSeriesDetail(s.id);
        showToast("Đã cập nhật đầu sách.", { undoable: true });
        return;
      }

      let quickF = 1;
      let quickT = 1;
      if (qEnable && qEnable.checked) {
        quickF = Math.round(Number(qFromIn.value));
        quickT = Math.round(Number(qToIn.value));
        if (!Number.isFinite(quickF) || !Number.isFinite(quickT) || quickF < 1 || quickT < quickF) {
          SFX.error();
          showToast("Đến tập phải lớn hơn hoặc bằng Từ tập.");
          qToIn?.focus();
          return;
        }
        if (quickT - quickF > 150) {
          SFX.error();
          showToast("Thêm nhanh tối đa 150 tập mỗi lần (hoặc bỏ tích Thêm tập ngay rồi nhập thành nhiều đợt).");
          qToIn?.focus();
          return;
        }
      }

      const chosenQuickDate = (qDateIn?.value || "").trim() || todayISO();
      const quickIsLegacy = Boolean(body.querySelector("#quickLegacyChk")?.checked);
      const newS = {
        id: uid(),
        title,
        author: (fd.get("author") || "").trim(),
        publisher,
        distributor,
        spineLabelMode,
        category,
        status: fd.get("status"),
        totalVolumes: Math.max(0, Math.round(Number(fd.get("totalVolumes")) || 0)),
        aliases: "",
        note: fd.get("note").trim(),
        cover: currentCover,
        coverPosY: currentCoverPosY,
        sections: [],
        createdAt: chosenQuickDate,
      };

      let addedVols = 0;
      if (qEnable && qEnable.checked) {
        const f = quickF;
        const t = quickT;
        if (t >= f && t - f <= 150) {
          const secName = (qSecIn.value || "Bản thường").trim();
          const cp = Math.max(0, Number(qPriceIn.value) || 0);
          const disc = Math.min(100, Math.max(0, Number(qDiscIn.value) || 0));
          const sec = { id: uid(), name: secName, image: "", note: "", volumes: [] };
          addedVols = addBatchVolumesToSection(sec, {
            from: f,
            to: t,
            priceMode: "unit",
            coverInput: cp,
            paidInput: 0,
            discount: disc,
            date: chosenQuickDate,
            dateCustom: !quickIsLegacy && Boolean(quickDateTouched || chosenQuickDate !== todayISO()),
            isLegacy: quickIsLegacy,
            image: "",
            note: "",
          });
          newS.sections.push(sec);
          state.lastEntry = {
            publisher,
            category,
            sectionName: secName,
            coverPrice: cp,
            discount: disc,
          };
        }
      } else {
        state.lastEntry = { ...last, publisher, category };
      }

      pushUndo(`thêm bộ "${title}"`);
      state.series.unshift(newS);
      saveState();
      renderBooks();
      renderNews();
      renderSpending();

      SFX.success();
      spawnCelebration(undefined, undefined, 16);
      if (continueAdding) {
        showToast(`Đã lưu "${title}"${addedVols ? ` (${addedVols} tập)` : ""} — nhập tiếp bộ mới!`);
        openSeriesForm(null, "single");
        setTimeout(() => {
          const inp = document.getElementById("seriesTitleInput");
          if (inp) inp.focus();
        }, 30);
      } else {
        openSeriesDetail(newS.id);
        notifyNoriEvent("added");
        showToast(`Đã thêm "${title}"${addedVols ? ` (${addedVols} tập)` : ""}.`);
      }
    };

    singleForm.addEventListener("submit", (e) => {
      e.preventDefault();
      handleSaveSingle(false);
    });

    const saveNextBtn = body.querySelector("#saveAndNextSeriesBtn");
    if (saveNextBtn) {
      saveNextBtn.addEventListener("click", () => handleSaveSingle(true));
    }

    // Batch Multi-Series Import Form
    if (batchForm) {
      const linesIn = body.querySelector("#batchLinesInput");
      const bPub = body.querySelector("#batchPubSel");
      const bDist = body.querySelector("#batchDistSel");
      const bCat = body.querySelector("#batchCatSel");
      const bSec = body.querySelector("#batchSecInput");
      const bDefVols = body.querySelector("#batchDefVols");
      const bDefPrice = body.querySelector("#batchDefPrice");
      const bDefCk = body.querySelector("#batchDefCk");
      const bCkRow = body.querySelector("#batchCkRow");
      const bDateIn = body.querySelector("#batchDateIn");
      const bSummary = body.querySelector("#batchPreviewSummary");
      let batchDateTouched = false;
      if (bDateIn) bDateIn.addEventListener("change", () => { batchDateTouched = true; });

      const getBatchDefaults = () => {
        const dv = Math.max(0, Math.round(Number(bDefVols.value) || 0));
        let bPubVal = bPub.value;
        if (bPubVal === "__custom__") {
          const ci = bPub.closest("[data-pub-wrap]")?.querySelector("[data-pub-custom-input]");
          bPubVal = (ci?.value || "").trim().replace(/\s+/g, " ") || "Khác";
        }
        let bCatVal = bCat.value;
        if (bCatVal === "__custom__") {
          const ci = bCat.closest("[data-cat-wrap]")?.querySelector("[data-cat-custom-input]");
          bCatVal = (ci?.value || "").trim().replace(/\s+/g, " ") || getBookCategories()[0];
        }
        return {
          publisher: bPubVal,
          category: bCatVal,
          sectionName: (bSec.value || "Bản thường").trim(),
          defaultFrom: dv >= 1 ? 1 : 0,
          defaultTo: dv >= 1 ? dv : 0,
          coverPrice: Math.max(0, Number(bDefPrice.value) || 0),
          discount: Math.min(100, Math.max(0, Number(bDefCk.value) || 0)),
        };
      };

      const updateBatchPreview = () => {
        const defs = getBatchDefaults();
        bCkRow.querySelectorAll(".ck-btn").forEach((b) => {
          b.classList.toggle("active", Number(b.dataset.batchck) === defs.discount);
        });
        const items = parseBatchSeriesLines(linesIn.value, defs);
        if (!items.length) {
          bSummary.textContent = "Gõ hoặc dán danh sách ở trên để xem trước.";
          return;
        }
        const totalV = items.reduce((acc, x) => acc + x.volCount, 0);
        const totalP = items.reduce((acc, x) => acc + x.totalPaid, 0);
        bSummary.textContent = `Sẽ thêm ${items.length} bộ · ${totalV} tập · Tổng thực chi ${fmtMoney(totalP)}`;
      };

      bCkRow.querySelectorAll(".ck-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          bDefCk.value = btn.dataset.batchck;
          updateBatchPreview();
        });
      });

      wirePublisherSelectField(batchForm, () => updateBatchPreview());
      wireDistributorSelectField(batchForm);
      wireBookCategorySelectField(batchForm, () => updateBatchPreview());
      [linesIn, bPub, bCat, bSec, bDefVols, bDefPrice, bDefCk].forEach((el) =>
        el.addEventListener("input", updateBatchPreview)
      );
      const batchCustomPubIn = bPub.closest("[data-pub-wrap]")?.querySelector("[data-pub-custom-input]");
      if (batchCustomPubIn) batchCustomPubIn.addEventListener("input", updateBatchPreview);
      updateBatchPreview();

      body.querySelector("#cancelBatchBtn").addEventListener("click", requestCloseModal);
      batchForm.addEventListener("submit", (e) => {
        e.preventDefault();
        resolvePublisherSelectValue(bPub, "Khác");
        const batchDistributor = resolveDistributorSelectValue(bDist);
        resolveBookCategorySelectValue(bCat);
        const defs = getBatchDefaults();
        const items = parseBatchSeriesLines(linesIn.value, defs);
        if (!items.length) {
          showToast("Hãy nhập ít nhất 1 tên truyện/sách.");
          return;
        }
        pushUndo(`nhập nhanh ${items.length} bộ`);
        let totalCreatedVols = 0;
        const chosenBatchDate = (bDateIn?.value || "").trim() || todayISO();
        const batchIsLegacy = Boolean(body.querySelector("#batchLegacyChk")?.checked);
        // Duyệt ngược để thứ tự đầu danh sách vẫn đứng trên cùng
        for (let i = items.length - 1; i >= 0; i--) {
          const it = items[i];
          const newS = {
            id: uid(),
            title: it.title,
            publisher: it.publisher,
            distributor: batchDistributor,
            spineLabelMode: "pub",
            category: defs.category,
            status: "Đang theo",
            aliases: "",
            note: "",
            cover: "",
            sections: [],
            createdAt: chosenBatchDate,
          };
          if (it.volCount > 0) {
            const sec = { id: uid(), name: defs.sectionName, image: "", note: "", volumes: [] };
            totalCreatedVols += addBatchVolumesToSection(sec, {
              from: it.from,
              to: it.to,
              priceMode: "unit",
              coverInput: it.coverPrice,
              paidInput: 0,
              discount: it.discount,
              date: chosenBatchDate,
              dateCustom: !batchIsLegacy && Boolean(batchDateTouched || chosenBatchDate !== todayISO()),
              isLegacy: batchIsLegacy,
              image: "",
              note: "",
            });
            newS.sections.push(sec);
          }
          state.series.unshift(newS);
        }
        state.lastEntry = {
          publisher: defs.publisher,
          category: defs.category,
          sectionName: defs.sectionName,
          coverPrice: defs.coverPrice,
          discount: defs.discount,
        };
        saveState();
        renderBooks();
        renderNews();
        renderSpending();
        closeModal();
        SFX.success();
        spawnCelebration(undefined, undefined, 22);
        notifyNoriEvent("added");
        showToast(`Đã nhập nhanh ${items.length} bộ (${totalCreatedVols} tập)!`);
      });
    }
  });
}

// Cấp 1 bên trong Truyện / Sách: Quản lý CÁC MỤC (Truyện tranh, Boxset, Limited, Tái bản...)

/* ===== books-volumes.js ===== */

async function openSeriesDetail(seriesId) {
  const modalTok = claimModalOpenToken();
  const s = state.series.find((x) => x.id === seriesId);
  if (!s) return;
  const sections = s.sections || [];
  const _secImgMissing = [s.cover, ...sections.map((sec) => sec.image)].filter(
    (ref) => typeof ref === "string" && ref.startsWith("img:") && !imgBlobUrlCache.has(ref.slice(4))
  );
  const allVols = getAllSeriesVolumes(s);
  const totalCover = allVols.reduce((a, v) => a + (Number(v.coverPrice) || 0), 0);
  const totalPaid = allVols.reduce((a, v) => a + (Number(v.paidPrice) || 0), 0);
  const diff = totalCover - totalPaid;

  const sectionsHtml = sections.length
    ? `<div class="section-list">${sections
        .map((sec) => {
          const vols = sec.volumes || [];
          const secPaid = vols.reduce((a, v) => a + (Number(v.paidPrice) || 0), 0);
          const imgCount = vols.filter((v) => v.image).length;
          const secImg = resolveImg(sec.image);
          return `
            <div class="section-card" data-open-sec="${esc(sec.id)}" style="cursor:pointer;">
              ${
                secImg
                  ? `<button type="button" class="sec-thumb" data-zoom-sec="${esc(sec.id)}" title="Xem ảnh mục">
                       <img src="${esc(secImg)}" alt="${esc(sec.name)}" loading="lazy" decoding="async" />
                     </button>`
                  : ""
              }
              <div style="min-width:0; flex:1;">
                <div class="section-card-title">
                  <span>${esc(sec.name)}</span>
                  <span class="tag mono">${vols.length} tập</span>
                </div>
                ${vols.length ? `<div class="vol-summary-line mono" style="margin-top:2px;">${getSectionVolSummaryHtml(sec)}</div>` : ""}
                <div class="section-card-sub mono">
                  Thực chi ${fmtMoney(secPaid)}${imgCount ? ` · ${imgCount} ảnh tập` : ""}${sec.note ? ` · ${esc(sec.note)}` : ""}
                </div>
              </div>
              <span class="section-arrow">Mở →</span>
            </div>`;
        })
        .join("")}</div>`
    : `<div class="empty" style="padding:20px 14px; margin:10px 0;">
         <div class="empty-title" style="font-size:13px;">Chưa có mục nào</div>
         <div class="empty-desc" style="margin-bottom:10px;">Tạo các mục như <strong>Truyện tranh</strong>, <strong>Boxset</strong>, <strong>Limited</strong>, <strong>Tái bản</strong>... (kèm ảnh mục) rồi bấm vào để thêm tập và giá.</div>
         <button type="button" class="btn btn-sm btn-primary" id="emptyCreateSecBtn">+ Tạo mục đầu tiên</button>
       </div>`;

  const seriesCoverSrc = resolveImg(s.cover);
  const fbRgb = pubFallbackRGB(s.publisher);

  const html = `
    <div class="ambient-hero" id="seriesAmbientHero" style="--amb-rgb:${fbRgb.join(",")}">
      <div style="display:flex; gap:13px; align-items:flex-start;">
        <div class="ambient-cover" id="seriesHeroCover" style="${seriesCoverSrc ? "" : `border-left:3px solid ${pubColorVar(s.publisher)}`}">
          ${seriesCoverSrc ? `<img src="${esc(seriesCoverSrc)}" alt="" referrerpolicy="no-referrer" />` : `<span class="mono" style="text-align:center; padding:4px;">${esc(s.publisher)}</span>`}
          ${isSeriesFull(s) ? `<span class="hanko-full">FULL</span>` : ""}
        </div>
        <div style="flex:1; min-width:0;">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px;">
            <div style="font-size:15.5px; font-weight:700; line-height:1.3; min-width:0;">${esc(s.title)}</div>
            <div class="view-menu-wrap" id="seriesActionsWrap">
              <button type="button" class="btn btn-sm crumb-icon-btn" id="seriesActionsToggleBtn" title="Tuỳ chọn bộ sách" aria-label="Tuỳ chọn bộ sách" aria-expanded="false">
                <svg viewBox="0 0 24 24"><circle cx="12" cy="5" r="1.6" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="12" cy="19" r="1.6" fill="currentColor" stroke="none"/></svg>
              </button>
              <div class="view-pop sec-action-pop" id="seriesActionsMenu">
                <button type="button" id="editSeriesBtn">
                  <svg viewBox="0 0 24 24"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                  <span>Sửa thông tin</span>
                </button>
                ${
                  allVols.length
                    ? `<button type="button" id="seriesBatchPriceBtn">
                         <svg viewBox="0 0 24 24"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
                         <span>Giá / CK cả bộ</span>
                       </button>
                       <button type="button" id="seriesBatchDateBtn">
                         <svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                         <span>Ngày mua cả bộ</span>
                       </button>`
                    : ""
                }
                <div class="sec-pop-sep"></div>
                <button type="button" class="is-danger" id="delSeriesBtn">
                  <svg viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
                  <span>Xoá bộ này</span>
                </button>
              </div>
            </div>
          </div>
          ${s.author ? `<div class="small-muted" style="margin-top:2px;">Tác giả: ${esc(s.author)}</div>` : ""}
          <div style="display:flex; flex-wrap:wrap; gap:5px; margin-top:6px;">
            <span class="tag">${esc(s.publisher)}</span>
            ${s.distributor ? `<span class="tag">NPH: ${esc(s.distributor)}</span>` : ""}
            ${
              s.distributor
                ? `<button type="button" class="tag tag-accent" id="toggleSpineCapBtn" style="cursor:pointer;" title="Chạm để đổi nhãn trên gáy sách giữa NXB và NPH">Gáy: ${
                    s.spineLabelMode === "dist"
                      ? `NPH (${esc(getPublisherSpineAbbr(s.distributor))})`
                      : `NXB (${esc(getPublisherSpineAbbr(s.publisher))})`
                  } ⇄</button>`
                : ""
            }
            <span class="tag">${esc(s.category)}</span>
            <span class="tag">${esc(s.status || "Đang theo")}</span>
          </div>
          <div class="mono small-muted" style="margin-top:8px;">
            ${sections.length} mục · ${allVols.length} tập${Number(s.totalVolumes) > 1 ? ` (${getDistinctVolumeCount(s)}/${Math.round(Number(s.totalVolumes))} bộ)` : ""} · Thực chi ${fmtMoney(totalPaid)}<br/>
            Giá bìa ${fmtMoney(totalCover)} (${diff >= 0 ? `tiết kiệm ${fmtMoney(diff)}` : `chênh +${fmtMoney(-diff)}`})
          </div>
        </div>
      </div>
      ${s.note ? `<div class="small-muted concave-subbox" style="margin-top:8px; padding:7px 9px;">${esc(s.note)}</div>` : ""}
    </div>

    <div class="divider"></div>
    <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
      <span class="panel-title">Các mục (${sections.length})</span>
      <button type="button" class="btn btn-sm btn-primary" id="addSectionBtn">+ Tạo mục</button>
    </div>
    ${sectionsHtml}`;

  let detachGyro = null;
  let cleanupSeriesMenu = null;
  openModal(s.title, html, (body) => {
    const sActWrap = body.querySelector("#seriesActionsWrap");
    const sActBtn = body.querySelector("#seriesActionsToggleBtn");
    const sActMenu = body.querySelector("#seriesActionsMenu");
    const closeSeriesMenu = () => {
      if (sActMenu) sActMenu.classList.remove("open");
      if (sActBtn) {
        sActBtn.classList.remove("is-open");
        sActBtn.setAttribute("aria-expanded", "false");
      }
    };
    if (sActBtn && sActMenu) {
      sActBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const willOpen = !sActMenu.classList.contains("open");
        sActMenu.classList.toggle("open", willOpen);
        sActBtn.classList.toggle("is-open", willOpen);
        sActBtn.setAttribute("aria-expanded", willOpen ? "true" : "false");
        SFX.filter();
      });
      const onDocClick = (e) => {
        if (sActWrap && !sActWrap.contains(e.target)) closeSeriesMenu();
      };
      document.addEventListener("click", onDocClick);
      cleanupSeriesMenu = () => document.removeEventListener("click", onDocClick);
    }
    const heroEl = body.querySelector("#seriesAmbientHero");
    const heroCov = body.querySelector("#seriesHeroCover");
    body.classList.add("has-ambient");
    body.style.setProperty("--amb-rgb", fbRgb.join(","));
    if (heroEl && seriesCoverSrc) {
      extractDominantColor(seriesCoverSrc, s.publisher).then((rgb) => {
        if (heroEl.isConnected) {
          body.style.setProperty("--amb-rgb", rgb.join(","));
          heroEl.style.setProperty("--amb-rgb", rgb.join(","));
        }
      });
    }
    if (heroCov) {
      detachGyro = attachHeroGyroTilt(heroCov);
      if (seriesCoverSrc) {
        heroCov.style.cursor = "zoom-in";
        heroCov.addEventListener("click", () =>
          openImageLightbox(seriesCoverSrc, s.title, () => openSeriesDetail(seriesId), {
            editLabel: "Sửa ảnh bìa",
            ratio: 2 / 3,
            cropTitle: `Cắt ảnh bìa — ${s.title}`,
            onReplace: (newDataUrl) => {
              pushUndo(`đổi ảnh bìa "${s.title}"`);
              s.cover = newDataUrl;
              saveState();
              renderBooks();
              renderMerch();
              SFX.success();
              showToast("Đã cập nhật ảnh bìa truyện.", { undoable: true });
              return resolveImg(s.cover);
            },
          })
        );
      }
    }
    body.querySelector("#addSectionBtn").addEventListener("click", () => openSectionForm(seriesId));
    const emptyBtn = body.querySelector("#emptyCreateSecBtn");
    if (emptyBtn) emptyBtn.addEventListener("click", () => openSectionForm(seriesId));
    const spineCapBtn = body.querySelector("#toggleSpineCapBtn");
    if (spineCapBtn && s.distributor) {
      spineCapBtn.addEventListener("click", () => {
        s.spineLabelMode = s.spineLabelMode === "dist" ? "pub" : "dist";
        saveState();
        renderBooks();
        const isDist = s.spineLabelMode === "dist";
        const abbr = getPublisherSpineAbbr(isDist ? s.distributor : s.publisher);
        spineCapBtn.textContent = `Gáy: ${isDist ? "NPH" : "NXB"} (${abbr}) ⇄`;
        SFX.filter();
        showToast(`Gáy sách trên kệ sẽ hiển thị ${isDist ? "NPH" : "NXB"}: ${abbr}`);
      });
    }
    body.querySelector("#editSeriesBtn").addEventListener("click", () => {
      closeSeriesMenu();
      openSeriesForm(seriesId);
    });
    const sPriceBtn = body.querySelector("#seriesBatchPriceBtn");
    if (sPriceBtn) sPriceBtn.addEventListener("click", () => {
      closeSeriesMenu();
      openBatchPriceModal(seriesId, null);
    });
    const sDateBtn = body.querySelector("#seriesBatchDateBtn");
    if (sDateBtn) sDateBtn.addEventListener("click", () => {
      closeSeriesMenu();
      openBatchDateModal(seriesId, null);
    });
    body.querySelector("#delSeriesBtn").addEventListener("click", async () => {
      closeSeriesMenu();
      if (!(await appConfirm(`Xoá bộ "${s.title}" cùng toàn bộ ${sections.length} mục và ${allVols.length} tập?`, { danger: true }))) return;
      pushUndo(`xoá bộ "${s.title}"`);
      state.series = state.series.filter((x) => x.id !== seriesId);
      saveState();
      renderBooks({ skipAnim: true, preserveScroll: true });
      renderMerch();
      renderNews();
      renderSpending();
      closeModal();
      SFX.del();
      notifyNoriEvent("deleted");
      showToast(`Đã xoá "${s.title}".`, { undoable: true });
    });
    body.querySelectorAll("[data-zoom-sec]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const secObj = (s.sections || []).find((x) => x.id === btn.dataset.zoomSec);
        const imgUrl = resolveImg(secObj?.image);
        if (imgUrl) {
          openImageLightbox(imgUrl, `${s.title} — ${secObj.name}`, () => openSeriesDetail(seriesId));
        }
      });
    });
    let _secNavLocked = false;
    body.querySelectorAll("[data-open-sec]").forEach((el) => {
      el.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (_secNavLocked) return;
        _secNavLocked = true;
        SFX.openBook();
        openSectionDetail(seriesId, el.dataset.openSec);
      });
    });
    const _seriesMountedSeq = modalOpenSeq;
    if (_secImgMissing.length) {
      ensureImgKeysLoaded(_secImgMissing).then((loaded) => {
        if (!loaded || modalOpenSeq !== _seriesMountedSeq || !body.isConnected) return;
        const freshCover = resolveImg(s.cover);
        if (freshCover && heroCov && !heroCov.querySelector("img")) {
          heroCov.innerHTML = `<img src="${esc(freshCover)}" alt="" referrerpolicy="no-referrer" />${isSeriesFull(s) ? `<span class="hanko-full">FULL</span>` : ""}`;
        }
        sections.forEach((sec) => {
          const freshSecImg = resolveImg(sec.image);
          if (!freshSecImg) return;
          const card = body.querySelector(`[data-open-sec="${CSS.escape(sec.id)}"]`);
          if (card && !card.querySelector(".sec-thumb")) {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "sec-thumb";
            btn.dataset.zoomSec = sec.id;
            btn.title = "Xem ảnh mục";
            btn.innerHTML = `<img src="${esc(freshSecImg)}" alt="${esc(sec.name)}" loading="lazy" decoding="async" />`;
            btn.addEventListener("click", (ev) => {
              ev.stopPropagation();
              openImageLightbox(freshSecImg, `${s.title} — ${sec.name}`, () => openSeriesDetail(seriesId));
            });
            card.insertBefore(btn, card.firstChild);
          }
        });
      });
    }
  }, () => {
    if (typeof detachGyro === "function") detachGyro();
    if (typeof cleanupSeriesMenu === "function") cleanupSeriesMenu();
  });
}

// Form tạo / sửa Mục bên trong đầu sách (có thêm Ảnh đại diện mục!)
async function openSectionForm(seriesId, sectionId = null) {
  const modalTok = claimModalOpenToken();
  const s = state.series.find((x) => x.id === seriesId);
  if (!s) return;
  const sec = sectionId ? (s.sections || []).find((x) => x.id === sectionId) : null;
  if (sec?.image) {
    await ensureImgKeysLoaded([sec.image]);
    if (!isModalOpenTokenCurrent(modalTok)) return;
  }
  const presets = ["Bản thường", "Truyện tranh", "Light Novel", "Boxset", "Limited", "Tái bản", "Bìa cứng", "Artbook"];
  let currentSecImg = resolveImg(sec?.image || "");

  const html = `
    <form id="sectionForm" class="form-grid">
      <div class="field">
        <label>Tên mục *</label>
        <input name="name" id="secNameInput" required value="${esc(sec?.name || "")}" placeholder="VD: Truyện tranh, Boxset, Limited, Tái bản..." />
        <div class="preset-chips">
          ${presets.map((p) => `<button type="button" class="preset-chip" data-preset="${esc(p)}">${esc(p)}</button>`).join("")}
        </div>
      </div>

      <div class="field">
        <label>Ảnh minh họa mục (VD: ảnh hộp Boxset, ảnh bản ĐB/tái bản...)</label>
        <div class="cover-preview-wrap">
          <div class="cover-preview" id="secImgPreview" style="cursor:${currentSecImg ? "zoom-in" : "default"};">
            ${currentSecImg ? `<img src="${esc(currentSecImg)}" alt="" />` : "Chưa có"}
          </div>
          <div style="flex:1; min-width:0; display:flex; flex-direction:column; gap:6px;">
            <label class="bai-dropzone bai-dropzone-sm">
              <span class="dz-title">Kéo & thả ảnh vào đây</span>
              <span class="dz-sub">Hoặc chạm để chọn ảnh mục</span>
              <input type="file" id="secImgInput" accept="image/*" style="display:none;" />
            </label>
            <div style="display:flex; flex-wrap:wrap; gap:6px;">
              <button type="button" class="btn btn-sm btn-danger" id="clearSecImgBtn" style="${currentSecImg ? "" : "display:none;"}">Xoá ảnh</button>
              <button type="button" class="btn btn-sm" id="undoSecImgBtn" style="display:none;">Hoàn tác ảnh</button>
            </div>
          </div>
        </div>
      </div>

      <div class="field">
        <label>Ghi chú mục (tuỳ chọn)</label>
        <input name="note" value="${esc(sec?.note || "")}" placeholder="VD: Bản có áo bọc, hộp cứng, in lần đầu..." />
      </div>
      <div class="modal-actions" style="justify-content:space-between;">
        <button type="button" class="btn btn-sm" id="backFromSecFormBtn">Quay lại</button>
        <button type="submit" class="btn btn-sm btn-primary">${sec ? "Lưu mục" : "Tạo mục"}</button>
      </div>
    </form>`;

  openModal(`${s.title} — ${sec ? "Sửa mục" : "Tạo mục mới"}`, html, (body) => {
    const nameInput = body.querySelector("#secNameInput");
    const previewEl = body.querySelector("#secImgPreview");
    const clearBtn = body.querySelector("#clearSecImgBtn");

    const setSecPreview = (url) => {
      currentSecImg = url || "";
      previewEl.innerHTML = currentSecImg ? `<img src="${esc(currentSecImg)}" alt="" />` : "Chưa có";
      previewEl.style.cursor = currentSecImg ? "zoom-in" : "default";
      clearBtn.style.display = currentSecImg ? "" : "none";
    };

    previewEl.addEventListener("click", () => {
      if (!currentSecImg) return;
      openFormImgOverlay(currentSecImg);
    });

    const undoSecImgBtn = body.querySelector("#undoSecImgBtn");
    let clearedSecImgBackup = "";

    clearBtn.addEventListener("click", () => {
      if (currentSecImg) clearedSecImgBackup = currentSecImg;
      setSecPreview("");
      if (undoSecImgBtn && clearedSecImgBackup) undoSecImgBtn.style.display = "";
      showToast("Đã xoá ảnh mục — bấm 'Hoàn tác ảnh' nếu lỡ tay.");
    });

    if (undoSecImgBtn) {
      undoSecImgBtn.addEventListener("click", () => {
        if (!clearedSecImgBackup) return;
        setSecPreview(clearedSecImgBackup);
        clearedSecImgBackup = "";
        undoSecImgBtn.style.display = "none";
        showToast("Đã khôi phục ảnh mục.");
      });
    }

    body.querySelector("#secImgInput").addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (!file) return;
      const cropped = await openImageCropper(file, { ratio: 2 / 3, maxW: 760, maxH: 1140, quality: 0.85, title: "Cắt ảnh mục" });
      if (cropped) {
        setSecPreview(cropped);
        if (undoSecImgBtn) undoSecImgBtn.style.display = "none";
      }
    });

    body.querySelectorAll("[data-preset]").forEach((chip) => {
      chip.addEventListener("click", () => {
        nameInput.value = chip.dataset.preset;
        nameInput.focus();
      });
    });
    body.querySelector("#backFromSecFormBtn").addEventListener("click", () => {
      if (sec) openSectionDetail(seriesId, sec.id);
      else openSeriesDetail(seriesId);
    });
    body.querySelector("#sectionForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const name = fd.get("name").trim();
      if (!name) return;
      s.sections = s.sections || [];
      if (sec) {
        pushUndo(`sửa mục "${sec.name}"`);
        sec.name = name;
        sec.image = currentSecImg;
        sec.note = fd.get("note").trim();
        saveState();
        renderBooks();
        renderNews();
        openSectionDetail(seriesId, sec.id);
        showToast("Đã cập nhật mục.");
      } else {
        const newSec = {
          id: uid(),
          name,
          image: currentSecImg,
          note: fd.get("note").trim(),
          volumes: [],
        };
        pushUndo(`tạo mục "${name}"`);
        s.sections.push(newSec);
        saveState();
        renderBooks();
        renderNews();
        openSectionDetail(seriesId, newSec.id);
        showToast(`Đã tạo mục "${name}".`, { undoable: true });
      }
    });
  });
}

// Helper tìm các số tập bị thiếu ("lủng tập") trong 1 mục
function findMissingVolumes(vols) {
  const ints = [...new Set(vols.map((v) => Number(v.number)).filter((n) => Number.isInteger(n) && n >= 1))].sort(
    (a, b) => a - b
  );
  if (ints.length < 2) return [];
  const minV = ints[0];
  const maxV = ints[ints.length - 1];
  if (maxV - minV > 200) return [];
  const have = new Set(ints);
  const missing = [];
  for (let n = minV; n <= maxV; n++) {
    if (!have.has(n)) missing.push(n);
  }
  return missing;
}


// Cấp 2: Bên trong 1 Mục -> ảnh mục, + Tập tiếp 1 chạm, Thẻ ảnh / Ô gọn, phát hiện lủng tập
async function openSectionDetail(seriesId, sectionId) {
  const modalTok = claimModalOpenToken();
  const s = state.series.find((x) => x.id === seriesId);
  if (!s) return;
  const sec = (s.sections || []).find((x) => x.id === sectionId);
  if (!sec) return openSeriesDetail(seriesId);

  const vols = [...(sec.volumes || [])].sort((a, b) => (Number(a.number) || 0) - (Number(b.number) || 0));
  const _pendingVolImgKeys = [];
  const _seenPending = new Set();
  const _queueImgIfUncached = (ref) => {
    if (typeof ref === "string" && ref.startsWith("img:")) {
      const k = ref.slice(4);
      if (k && !imgBlobUrlCache.has(k) && !_seenPending.has(k)) {
        _seenPending.add(k);
        _pendingVolImgKeys.push(k);
      }
    }
  };
  _queueImgIfUncached(s.cover);
  _queueImgIfUncached(sec.image);
  if ((state.volView || "cards") !== "compact") {
    vols.forEach((v) => _queueImgIfUncached(v.image));
  }
  const totalCover = vols.reduce((a, v) => a + (Number(v.coverPrice) || 0), 0);
  const totalPaid = vols.reduce((a, v) => a + (Number(v.paidPrice) || 0), 0);
  const diff = totalCover - totalPaid;
  const missing = isSpecialSection(sec) ? [] : findMissingVolumes(vols);
  const viewMode = state.volView || "cards";
  const secImg = resolveImg(sec.image);

  const missingHtml = missing.length
    ? `<div class="missing-strip">
         <strong>Phát hiện thiếu ${missing.length} tập ở giữa</strong> (chạm để thêm nhanh):
         <div class="missing-chips">
           ${missing
             .slice(0, 14)
             .map((n) => `<button type="button" class="missing-chip mono" data-add-missing="${n}">+ Tập ${n}</button>`)
             .join("")}
           ${missing.length > 14 ? `<span class="small-muted mono">...+${missing.length - 14} tập</span>` : ""}
         </div>
       </div>`
    : "";

  let volsHtml = "";
  if (!vols.length) {
    volsHtml = `<div class="empty" style="padding:20px 14px; margin:10px 0;">
         <div class="empty-title" style="font-size:13px;">Mục "${esc(sec.name)}" chưa có tập nào</div>
         <div class="empty-desc">Bấm <strong>+ 1 tập</strong> để thêm từng tập kèm ảnh/CK%, hoặc <strong>+ Nhiều tập</strong> cho loạt tập / Boxset.</div>
       </div>`;
  } else if (viewMode === "compact") {
    volsHtml = `<div class="vol-compact-grid">${vols
      .map((v) => {
        const volLbl = v.title ? v.title : `Tập ${v.number}`;
        const kPrice = v.paidPrice >= 1000 ? `${Math.round(v.paidPrice / 1000)}k` : `${v.paidPrice}đ`;
        const specialLbl = getSpecialBadgeLabel(sec, v);
        const cellCls = specialLbl === "BOXSET" ? "is-boxset-cell" : specialLbl === "LIMITED" ? "is-limited-cell" : "";
        return `
          <button type="button" class="vol-compact-cell ${cellCls}" data-vol-id="${esc(v.id)}" title="${esc(volLbl)}">
            <span class="vol-compact-num">${esc(volLbl)}</span>
            <span class="vol-compact-price mono">${kPrice}</span>
          </button>`;
      })
      .join("")}</div>`;
  } else {
    volsHtml = `<div class="vol-card-grid">${vols
      .map((v, idx) => {
        const numStr = String(v.number).padStart(2, "0");
        const hasOwnPending = typeof v.image === "string" && v.image.startsWith("img:") && !imgBlobUrlCache.has(v.image.slice(4));
        const volImg = resolveImg(v.image) || resolveImg(s.cover);
        const specialLbl = getSpecialBadgeLabel(sec, v);
        const mediaHtml = volImg
          ? `<img src="${esc(volImg)}" alt="Tập ${esc(v.number)}" loading="lazy" decoding="async" />`
          : `<span class="vol-card-num-big mono">${esc(numStr)}</span>
             <span class="small-muted" style="font-size:10px; margin-top:2px;">Tập ${esc(v.number)}</span>`;
        const cardCls = specialLbl === "LIMITED" ? "is-limited-card" : specialLbl === "BOXSET" ? "is-boxset-card" : "";
        const pillCls = specialLbl === "BOXSET" ? "is-boxset-pill" : "";
        const lazyAttr = hasOwnPending ? ` data-lazy-vol-img="${esc(v.image.slice(4))}"` : (!volImg && typeof s.cover === "string" && s.cover.startsWith("img:") ? ` data-lazy-vol-img="${esc(s.cover.slice(4))}"` : "");
        return `
          <button type="button" class="vol-card ${idx < 12 ? "fx-card-in" : ""} ${cardCls}" ${idx < 12 ? `style="--stagger:${idx}"` : ""} data-vol-id="${esc(v.id)}">
            <div class="vol-card-media ${specialLbl === "LIMITED" ? "is-holo" : ""}"${lazyAttr}>
              ${mediaHtml}
              ${specialLbl ? `<span class="holo-pill ${pillCls} mono">${specialLbl}</span>` : ""}
            </div>
            <div class="vol-card-body">
              <div class="vol-card-label">${esc(v.title || `Tập ${v.number}`)}</div>
              <div class="vol-card-price mono">${fmtMoney(v.paidPrice)}</div>
            </div>
          </button>`;
      })
      .join("")}</div>`;
  }

  const html = `
    <div class="crumb-bar">
      <button type="button" class="btn btn-sm crumb-icon-btn" id="backToSeriesBtn" title="Quay lại ${esc(s.title)}" aria-label="Quay lại ${esc(s.title)}">
        <svg viewBox="0 0 24 24"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
      </button>
      <div class="view-menu-wrap" id="secActionsWrap">
        <button type="button" class="btn btn-sm crumb-icon-btn" id="secActionsToggleBtn" title="Chỉnh sửa & Tuỳ chọn mục" aria-label="Chỉnh sửa mục" aria-expanded="false">
          <svg viewBox="0 0 24 24"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
        </button>
        <div class="view-pop sec-action-pop" id="secActionsMenu">
          ${
            vols.length
              ? `<button type="button" id="batchPriceBtn">
                   <svg viewBox="0 0 24 24"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
                   <span>Giá / CK lô</span>
                 </button>
                 <button type="button" id="batchDateBtn">
                   <svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                   <span>Ngày mua</span>
                 </button>`
              : ""
          }
          <button type="button" id="batchAttachImgBtn">
            <svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
            <span>Gắn ảnh</span>
          </button>
          <button type="button" id="editSecBtn">
            <svg viewBox="0 0 24 24"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
            <span>Sửa mục</span>
          </button>
          <div class="sec-pop-sep"></div>
          <button type="button" class="is-danger" id="delSecBtn">
            <svg viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
            <span>Xoá mục</span>
          </button>
        </div>
      </div>
    </div>

    <div style="display:flex; align-items:flex-start; gap:11px;">
      ${
        secImg
          ? `<button type="button" class="sec-thumb" id="secDetailImgZoom" style="width:52px; height:72px;" title="Xem ảnh lớn">
               <img src="${esc(secImg)}" alt="${esc(sec.name)}" />
             </button>`
          : ""
      }
      <div style="flex:1; min-width:0;">
        <div style="font-size:15px; font-weight:700;">${esc(sec.name)}</div>
        <div class="mono small-muted" style="margin-top:3px;">
          ${vols.length} tập · Thực chi ${fmtMoney(totalPaid)} · Giá bìa ${fmtMoney(totalCover)}
          ${diff > 0 ? ` (tiết kiệm ${fmtMoney(diff)})` : ""}

        </div>
        ${sec.note ? `<div class="small-muted" style="margin-top:3px;">${esc(sec.note)}</div>` : ""}
      </div>
    </div>

    ${missingHtml}

    <div class="divider"></div>
    <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap;">
      <div class="seg" id="volViewSeg">
        <button type="button" class="${viewMode === "cards" ? "active" : ""}" data-vmode="cards">Thẻ ảnh</button>
        <button type="button" class="${viewMode === "compact" ? "active" : ""}" data-vmode="compact">Ô gọn</button>
      </div>
      <div style="display:flex; gap:5px; flex-wrap:wrap;">
        ${typeof undoStack !== "undefined" && undoStack.length ? `<button type="button" class="btn btn-sm" id="secUndoBtn" style="border-color:var(--accent); color:var(--accent); background:var(--accent-soft);" title="Hoàn tác: ${esc(undoStack[undoStack.length - 1].label)}">↺ Hoàn tác</button>` : ""}
        <button type="button" class="btn btn-sm" id="addBulkVolBtn">+ Nhiều tập</button>
        <button type="button" class="btn btn-sm btn-primary" id="addOneVolBtn">+ 1 tập</button>
      </div>
    </div>

    ${volsHtml}`;

  let cleanupSecMenu = null;
  openModal(`${s.title} / ${sec.name}`, html, (body) => {
    const actionsWrap = body.querySelector("#secActionsWrap");
    const actionsBtn = body.querySelector("#secActionsToggleBtn");
    const actionsMenu = body.querySelector("#secActionsMenu");

    const closeActionsMenu = () => {
      if (actionsMenu) actionsMenu.classList.remove("open");
      if (actionsBtn) {
        actionsBtn.classList.remove("is-open");
        actionsBtn.setAttribute("aria-expanded", "false");
      }
    };

    if (actionsBtn && actionsMenu) {
      actionsBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const willOpen = !actionsMenu.classList.contains("open");
        actionsMenu.classList.toggle("open", willOpen);
        actionsBtn.classList.toggle("is-open", willOpen);
        actionsBtn.setAttribute("aria-expanded", willOpen ? "true" : "false");
        SFX.filter();
      });
      const onDocClick = (e) => {
        if (actionsWrap && !actionsWrap.contains(e.target)) closeActionsMenu();
      };
      document.addEventListener("click", onDocClick);
      cleanupSecMenu = () => document.removeEventListener("click", onDocClick);
    }

    body.querySelector("#backToSeriesBtn").addEventListener("click", () => openSeriesDetail(seriesId));
    body.querySelector("#editSecBtn").addEventListener("click", () => {
      closeActionsMenu();
      openSectionForm(seriesId, sectionId);
    });
    const secZoom = body.querySelector("#secDetailImgZoom");
    if (secZoom && secImg) {
      secZoom.addEventListener("click", () =>
        openImageLightbox(secImg, `${s.title} — ${sec.name}`, () => openSectionDetail(seriesId, sectionId))
      );
    }
    body.querySelector("#delSecBtn").addEventListener("click", async () => {
      closeActionsMenu();
      if (!(await appConfirm(`Xoá mục "${sec.name}" cùng ${vols.length} tập bên trong?`, { danger: true }))) return;
      pushUndo(`xoá mục "${sec.name}"`);
      s.sections = (s.sections || []).filter((x) => x.id !== sectionId);
      saveState();
      refreshBooksLight(seriesId);
      renderNews();
      renderSpending();
      openSeriesDetail(seriesId);
      SFX.del();
      showToast(`Đã xoá mục "${sec.name}".`, { undoable: true });
    });
    body.querySelectorAll("#volViewSeg [data-vmode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.volView = btn.dataset.vmode;
        saveState();
        openSectionDetail(seriesId, sectionId);
      });
    });
    body.querySelectorAll("[data-add-missing]").forEach((btn) => {
      btn.addEventListener("click", () => openVolumeForm(seriesId, sectionId, null, Number(btn.dataset.addMissing)));
    });

    const secUndoBtn = body.querySelector("#secUndoBtn");
    if (secUndoBtn) {
      secUndoBtn.addEventListener("click", () => {
        if (!performUndo({ skipClose: true })) return;
        const stillS = state.series.find((x) => x.id === seriesId);
        const stillSec = stillS && (stillS.sections || []).find((x) => x.id === sectionId);
        if (stillSec) openSectionDetail(seriesId, sectionId);
        else if (stillS) openSeriesDetail(seriesId);
        else closeModal();
      });
    }
    const bpBtn = body.querySelector("#batchPriceBtn");
    if (bpBtn) {
      bpBtn.addEventListener("click", () => {
        closeActionsMenu();
        openBatchPriceModal(seriesId, sectionId);
      });
    }
    const bdBtn = body.querySelector("#batchDateBtn");
    if (bdBtn) {
      bdBtn.addEventListener("click", () => {
        closeActionsMenu();
        openBatchDateModal(seriesId, sectionId);
      });
    }
    body.querySelector("#batchAttachImgBtn").addEventListener("click", () => {
      closeActionsMenu();
      openBatchAttachImagesModal(seriesId, sectionId);
    });
    body.querySelector("#addOneVolBtn").addEventListener("click", () => openVolumeForm(seriesId, sectionId));
    body.querySelector("#addBulkVolBtn").addEventListener("click", () => openBulkVolumeForm(seriesId, sectionId));
    body.querySelectorAll("[data-vol-id]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        SFX.openBook();
        if (typeof openVolumeBookFlip === "function") openVolumeBookFlip(seriesId, sectionId, btn.dataset.volId);
        else openVolumeForm(seriesId, sectionId, btn.dataset.volId);
      });
    });

    // Nạp cuốn chiếu ảnh các tập theo từng lô nhỏ để bấm "Bản thường" mở tức thì 0ms, không đơ máy
    const _secMountedSeq = modalOpenSeq;
    if (_pendingVolImgKeys.length) {
      let _abortedHydrate = false;
      const _prevClean = cleanupSecMenu;
      cleanupSecMenu = () => {
        _abortedHydrate = true;
        if (typeof _prevClean === "function") _prevClean();
      };
      (async () => {
        const BATCH = 10;
        for (let i = 0; i < _pendingVolImgKeys.length; i += BATCH) {
          if (_abortedHydrate || modalOpenSeq !== _secMountedSeq || !body.isConnected || !modalBackdrop.classList.contains("open")) return;
          const chunk = _pendingVolImgKeys.slice(i, i + BATCH);
          await ensureImgKeysLoaded(chunk);
          if (_abortedHydrate || modalOpenSeq !== _secMountedSeq || !body.isConnected || !modalBackdrop.classList.contains("open")) return;
          chunk.forEach((k) => {
            const url = imgBlobUrlCache.get(k);
            if (!url) return;
            body.querySelectorAll(`[data-lazy-vol-img="${CSS.escape(k)}"]`).forEach((box) => {
              const img = box.querySelector("img");
              if (img) {
                img.src = url;
              } else {
                const pill = box.querySelector(".holo-pill");
                box.innerHTML = `<img src="${esc(url)}" alt="" loading="lazy" decoding="async" />`;
                if (pill) box.appendChild(pill);
              }
              box.removeAttribute("data-lazy-vol-img");
            });
          });
          await new Promise((r) => requestAnimationFrame(r));
        }
      })();
    }
  }, () => {
    if (typeof cleanupSecMenu === "function") cleanupSecMenu();
  });
}


// Định dạng ngày ISO (YYYY-MM-DD) sang DD/MM/YYYY dễ đọc
function fmtDateVNShort(iso) {
  if (!iso || !/^\d{4}-\d{2}-\d{2}/.test(iso)) return "—";
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
}

// Chỉnh Giá bìa & Chiết khấu CẢ LÔ (theo khoảng / tự chọn / tất cả) — sửa nhầm 15 tập trong 3 giây!
function openBatchPriceModal(seriesId, sectionId = null) {
  const s = state.series.find((x) => x.id === seriesId);
  if (!s) return;
  const sec = sectionId ? (s.sections || []).find((x) => x.id === sectionId) : null;

  const entries = [];
  if (sec) {
    [...(sec.volumes || [])]
      .sort((a, b) => (Number(a.number) || 0) - (Number(b.number) || 0))
      .forEach((v) => entries.push({ sec, vol: v }));
  } else {
    (s.sections || []).forEach((sc) => {
      [...(sc.volumes || [])]
        .sort((a, b) => (Number(a.number) || 0) - (Number(b.number) || 0))
        .forEach((v) => entries.push({ sec: sc, vol: v }));
    });
  }

  if (!entries.length) {
    showToast("Chưa có tập nào để chỉnh giá.");
    return;
  }

  const nums = entries.map((e) => Number(e.vol.number) || 0).filter((n) => Number.isFinite(n));
  const minNum = nums.length ? Math.min(...nums) : 1;
  const maxNum = nums.length ? Math.max(...nums) : 1;
  const firstCp = Number(entries[0]?.vol?.coverPrice) || 35000;
  const firstPp = Number(entries[0]?.vol?.paidPrice) || 0;
  const initDisc = firstCp > 0 && firstPp <= firstCp ? Math.round(((firstCp - firstPp) / firstCp) * 100) : 15;
  const curTotalCover = entries.reduce((a, e) => a + (Number(e.vol.coverPrice) || 0), 0);
  const curTotalPaid = entries.reduce((a, e) => a + (Number(e.vol.paidPrice) || 0), 0);

  let scope = "all"; // "all" | "range" | "pick"
  const pickedIds = new Set(entries.map((e) => e.vol.id));
  const titleStr = sec ? `${s.title} / ${sec.name} — Sửa giá / CK lô` : `${s.title} — Sửa giá / CK cả bộ`;
  const goBack = () => {
    if (sec) openSectionDetail(seriesId, sec.id);
    else openSeriesDetail(seriesId);
  };

  const html = `
    <form id="bpBatchForm" class="form-grid" style="gap:10px;">
      <div class="small-muted">
        Cập nhật đồng loạt <strong>Giá bìa</strong> và <strong>% Chiết khấu</strong> (hoặc tổng tiền Boxset) cho nhiều tập cùng lúc.
      </div>

      <div class="field">
        <label>Áp dụng cho các tập</label>
        <div class="scope-switch-3" id="bpScopeSwitch" style="margin-bottom:0;">
          <button type="button" class="active" data-bps="all">Tất cả (${entries.length})</button>
          <button type="button" data-bps="range">Theo khoảng</button>
          <button type="button" data-bps="pick">Tự chọn</button>
        </div>
      </div>

      <div id="bpRangeBox" class="form-row-2" style="display:none;">
        <div class="field">
          <label>Từ tập</label>
          <input type="number" step="0.5" id="bpFromIn" value="${esc(minNum)}" />
        </div>
        <div class="field">
          <label>Đến tập</label>
          <input type="number" step="0.5" id="bpToIn" value="${esc(maxNum)}" />
        </div>
      </div>

      <div id="bpPickBox" style="display:none;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
          <span class="small-muted" id="bpPickCountLbl">Đã chọn ${entries.length}/${entries.length} tập</span>
          <div style="display:flex; gap:5px;">
            <button type="button" class="btn btn-sm" id="bpPickAllBtn" style="height:25px; font-size:11px;">Chọn hết</button>
            <button type="button" class="btn btn-sm" id="bpPickNoneBtn" style="height:25px; font-size:11px;">Bỏ hết</button>
          </div>
        </div>
        <div class="date-pick-grid" id="bpPickGrid">
          ${entries
            .map(({ sec: sc, vol: v }) => {
              const lbl = v.title ? v.title.slice(0, 10) : `T.${v.number}`;
              const subTitle = sec ? lbl : `${sc.name.slice(0, 8)} · ${lbl}`;
              return `<button type="button" class="date-vol-pill selected mono" data-bp-vid="${esc(v.id)}" title="${esc(subTitle)} · ${fmtMoney(v.paidPrice)}">${esc(lbl)}</button>`;
            })
            .join("")}
        </div>
      </div>

      <div class="field">
        <label>Cách cập nhật giá</label>
        <select id="bpModeSel">
          <option value="unit" selected>Đặt giá bìa / tập + % chiết khấu</option>
          <option value="ckOnly">Giữ nguyên giá bìa từng tập, chỉ áp lại % CK</option>
          <option value="total">Đặt tổng giá cả lô / Boxset (tự chia đều)</option>
        </select>
      </div>

      <div id="bpUnitWrap" class="form-row-2">
        <div class="field">
          <label>Giá bìa / tập (VNĐ)</label>
          <input type="number" min="0" id="bpUnitCoverIn" value="${esc(firstCp)}" />
        </div>
        <div class="field">
          <label>Chiết khấu (%)</label>
          <input type="number" min="0" max="100" step="0.5" id="bpDiscIn" value="${esc(initDisc)}" />
        </div>
      </div>

      <div id="bpCkOnlyWrap" class="field" style="display:none;">
        <label>Chiết khấu áp dụng lại trên giá bìa hiện có (%)</label>
        <input type="number" min="0" max="100" step="0.5" id="bpDiscOnlyIn" value="${esc(initDisc)}" />
      </div>

      <div id="bpTotalWrap" class="form-row-2" style="display:none;">
        <div class="field">
          <label>Tổng giá bìa cả lô (VNĐ)</label>
          <input type="number" min="0" id="bpTotalCoverIn" value="${esc(curTotalCover)}" />
        </div>
        <div class="field">
          <label>Tổng thực chi (VNĐ)</label>
          <input type="number" min="0" id="bpTotalPaidIn" value="${esc(curTotalPaid)}" />
        </div>
      </div>

      <div>
        <div class="small-muted" style="margin-bottom:3px;">Chọn nhanh % chiết khấu:</div>
        <div class="ck-row" id="bpCkRow">
          ${CK_PRESETS.map((pct) => `<button type="button" class="ck-btn mono" data-bpck="${pct}">-${pct}%</button>`).join("")}
        </div>
      </div>

      <div class="boxset-hint mono" id="bpSummaryBox"></div>

      <div class="modal-actions" style="justify-content:space-between; flex-wrap:wrap;">
        <button type="button" class="btn btn-sm" id="bpBackBtn">Quay lại</button>
        <button type="submit" class="btn btn-sm btn-primary">Lưu giá / CK cả lô</button>
      </div>
    </form>`;

  openModal(titleStr, html, (body) => {
    const form = body.querySelector("#bpBatchForm");
    const scopeSw = body.querySelector("#bpScopeSwitch");
    const rangeBox = body.querySelector("#bpRangeBox");
    const pickBox = body.querySelector("#bpPickBox");
    const fromIn = body.querySelector("#bpFromIn");
    const toIn = body.querySelector("#bpToIn");
    const pickGrid = body.querySelector("#bpPickGrid");
    const pickCountLbl = body.querySelector("#bpPickCountLbl");
    const modeSel = body.querySelector("#bpModeSel");
    const unitWrap = body.querySelector("#bpUnitWrap");
    const ckOnlyWrap = body.querySelector("#bpCkOnlyWrap");
    const totalWrap = body.querySelector("#bpTotalWrap");
    const unitCoverIn = body.querySelector("#bpUnitCoverIn");
    const discIn = body.querySelector("#bpDiscIn");
    const discOnlyIn = body.querySelector("#bpDiscOnlyIn");
    const totalCoverIn = body.querySelector("#bpTotalCoverIn");
    const totalPaidIn = body.querySelector("#bpTotalPaidIn");
    const ckRow = body.querySelector("#bpCkRow");
    const summaryBox = body.querySelector("#bpSummaryBox");

    const getTargets = () => {
      if (scope === "all") return entries.map((e) => e.vol);
      if (scope === "range") {
        const rawF = String(fromIn.value ?? "").trim();
        const rawT = String(toIn.value ?? "").trim();
        if (rawF === "" && rawT === "") return [];
        const f = rawF === "" ? Number(rawT) : Number(rawF);
        const t = rawT === "" ? f : Number(rawT);
        if (!Number.isFinite(f) || !Number.isFinite(t)) return [];
        const lo = Math.min(f, t);
        const hi = Math.max(f, t);
        return entries.filter((e) => {
          const n = Number(e.vol.number);
          return Number.isFinite(n) && n >= lo && n <= hi;
        }).map((e) => e.vol);
      }
      return entries.filter((e) => pickedIds.has(e.vol.id)).map((e) => e.vol);
    };

    const refreshPreview = () => {
      const m = modeSel.value;
      rangeBox.style.display = scope === "range" ? "grid" : "none";
      pickBox.style.display = scope === "pick" ? "block" : "none";
      unitWrap.style.display = m === "unit" ? "grid" : "none";
      ckOnlyWrap.style.display = m === "ckOnly" ? "block" : "none";
      totalWrap.style.display = m === "total" ? "grid" : "none";
      if (pickCountLbl) pickCountLbl.textContent = `Đã chọn ${pickedIds.size}/${entries.length} tập`;

      const tgts = getTargets();
      ckRow.querySelectorAll(".ck-btn").forEach((b) => {
        const p = Number(b.dataset.bpck);
        if (m === "unit") b.classList.toggle("active", Number(discIn.value) === p);
        else if (m === "ckOnly") b.classList.toggle("active", Number(discOnlyIn.value) === p);
        else {
          const tc = Math.max(0, Number(totalCoverIn.value) || 0);
          const tp = Math.max(0, Number(totalPaidIn.value) || 0);
          b.classList.toggle("active", tc > 0 && tp === Math.round(tc * (1 - p / 100)));
        }
      });

      if (!tgts.length) {
        summaryBox.textContent = "Chưa có tập nào khớp phạm vi đang chọn.";
        return;
      }
      const oldPaid = tgts.reduce((a, v) => a + (Number(v.paidPrice) || 0), 0);
      let newPaid = 0;
      if (m === "unit") {
        const cp = Math.max(0, Math.round(Number(unitCoverIn.value) || 0));
        const d = Math.min(100, Math.max(0, Number(discIn.value) || 0));
        const paidEach = Math.round(cp * (1 - d / 100));
        newPaid = paidEach * tgts.length;
        summaryBox.textContent = `${tgts.length} tập · ${fmtMoney(paidEach)}/tập · Tổng thực chi: ${fmtMoney(oldPaid)} → ${fmtMoney(newPaid)}`;
      } else if (m === "ckOnly") {
        const d = Math.min(100, Math.max(0, Number(discOnlyIn.value) || 0));
        tgts.forEach((v) => { newPaid += Math.round((Number(v.coverPrice) || 0) * (1 - d / 100)); });
        summaryBox.textContent = `${tgts.length} tập (giữ giá bìa cũ, -${d}%) · Thực chi: ${fmtMoney(oldPaid)} → ${fmtMoney(newPaid)}`;
      } else {
        newPaid = Math.max(0, Math.round(Number(totalPaidIn.value) || 0));
        const avg = Math.round(newPaid / tgts.length);
        summaryBox.textContent = `${tgts.length} tập (~${fmtMoney(avg)}/tập) · Thực chi: ${fmtMoney(oldPaid)} → ${fmtMoney(newPaid)}`;
      }
    };

    scopeSw.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-bps]");
      if (!btn || btn.dataset.bps === scope) return;
      scope = btn.dataset.bps;
      scopeSw.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b === btn));
      SFX.filter();
      refreshPreview();
    });

    if (pickGrid) {
      pickGrid.addEventListener("click", (e) => {
        const pill = e.target.closest("[data-bp-vid]");
        if (!pill) return;
        const vid = pill.dataset.bpVid;
        if (pickedIds.has(vid)) { pickedIds.delete(vid); pill.classList.remove("selected"); }
        else { pickedIds.add(vid); pill.classList.add("selected"); }
        SFX.filter();
        refreshPreview();
      });
    }

    body.querySelector("#bpPickAllBtn")?.addEventListener("click", () => {
      entries.forEach((e) => pickedIds.add(e.vol.id));
      pickGrid.querySelectorAll("[data-bp-vid]").forEach((p) => p.classList.add("selected"));
      SFX.filter();
      refreshPreview();
    });

    body.querySelector("#bpPickNoneBtn")?.addEventListener("click", () => {
      pickedIds.clear();
      pickGrid.querySelectorAll("[data-bp-vid]").forEach((p) => p.classList.remove("selected"));
      SFX.filter();
      refreshPreview();
    });

    ckRow.querySelectorAll(".ck-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pct = Number(btn.dataset.bpck);
        const m = modeSel.value;
        if (m === "unit") discIn.value = pct;
        else if (m === "ckOnly") discOnlyIn.value = pct;
        else {
          const tc = Math.max(0, Number(totalCoverIn.value) || 0);
          totalPaidIn.value = Math.round(tc * (1 - pct / 100));
        }
        SFX.filter();
        refreshPreview();
      });
    });

    [modeSel, fromIn, toIn, unitCoverIn, discIn, discOnlyIn, totalCoverIn, totalPaidIn].forEach((el) => {
      el.addEventListener("input", refreshPreview);
      el.addEventListener("change", refreshPreview);
    });

    body.querySelector("#bpBackBtn").addEventListener("click", goBack);

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const targets = getTargets();
      if (!targets.length) {
        SFX.error();
        showToast("Hãy chọn ít nhất 1 tập.");
        return;
      }
      const m = modeSel.value;
      pushUndo(`sửa giá/CK ${targets.length} tập (${s.title})`);
      if (m === "unit") {
        const cp = Math.max(0, Math.round(Number(unitCoverIn.value) || 0));
        const d = Math.min(100, Math.max(0, Number(discIn.value) || 0));
        const paid = Math.round(cp * (1 - d / 100));
        targets.forEach((v) => {
          v.coverPrice = cp;
          v.paidPrice = paid;
        });
      } else if (m === "ckOnly") {
        const d = Math.min(100, Math.max(0, Number(discOnlyIn.value) || 0));
        targets.forEach((v) => {
          v.paidPrice = Math.round((Number(v.coverPrice) || 0) * (1 - d / 100));
        });
      } else {
        const coverParts = splitTotalExact(totalCoverIn.value, targets.length);
        const paidParts = splitTotalExact(totalPaidIn.value, targets.length);
        targets.forEach((v, i) => {
          v.coverPrice = coverParts[i];
          v.paidPrice = paidParts[i];
        });
      }
      saveState();
      refreshBooksLight(seriesId);
      renderSpending();
      SFX.success();
      spawnCelebration(undefined, undefined, 14);
      goBack();
      showToast(`Đã cập nhật giá / CK cho ${targets.length} tập!`, { undoable: true });
    });

    refreshPreview();
  });
}

// Chỉnh ngày mua CẢ LÔ (nhiều tập) hoặc TỪNG QUYỂN — tự đồng bộ thẳng vào Kỷ niệm!
function openBatchDateModal(seriesId, sectionId = null) {
  const s = state.series.find((x) => x.id === seriesId);
  if (!s) return;
  const sec = sectionId ? (s.sections || []).find((x) => x.id === sectionId) : null;

  const entries = [];
  if (sec) {
    [...(sec.volumes || [])]
      .sort((a, b) => (Number(a.number) || 0) - (Number(b.number) || 0))
      .forEach((v) => entries.push({ sec, vol: v }));
  } else {
    (s.sections || []).forEach((sc) => {
      [...(sc.volumes || [])]
        .sort((a, b) => (Number(a.number) || 0) - (Number(b.number) || 0))
        .forEach((v) => entries.push({ sec: sc, vol: v }));
    });
  }

  if (!entries.length) {
    showToast("Chưa có tập nào để chỉnh ngày mua.");
    return;
  }

  const nums = entries.map((e) => Number(e.vol.number) || 0).filter((n) => Number.isFinite(n));
  const minNum = nums.length ? Math.min(...nums) : 1;
  const maxNum = nums.length ? Math.max(...nums) : 1;
  const defaultDate = entries[0]?.vol?.date && /^\d{4}-\d{2}-\d{2}/.test(entries[0].vol.date)
    ? entries[0].vol.date.slice(0, 10)
    : todayISO();

  const shiftDateISO = (daysDelta) => {
    const d = new Date();
    d.setDate(d.getDate() + daysDelta);
    const pad = (x) => String(x).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  };

  let tabMode = "batch"; // "batch" | "each"
  let batchScope = "all"; // "all" | "range" | "pick"
  const pickedIds = new Set(entries.map((e) => e.vol.id));

  const titleStr = sec ? `${s.title} / ${sec.name} — Ngày mua` : `${s.title} — Ngày mua cả bộ`;
  const goBack = () => {
    if (sec) openSectionDetail(seriesId, sec.id);
    else openSeriesDetail(seriesId);
  };

  const html = `
    <div class="form-grid" style="gap:10px;">
      <div class="scope-switch" id="bdModeSwitch" style="margin-bottom:0;">
        <button type="button" class="active" data-bdm="batch">Chỉnh cả lô (nhiều tập)</button>
        <button type="button" data-bdm="each">Chỉnh từng quyển (${entries.length})</button>
      </div>

      <!-- TAB 1: CHỈNH CẢ LÔ -->
      <form id="bdBatchForm" class="form-grid" style="gap:10px;">
        <div class="small-muted">
          Đặt cùng 1 ngày mua cho cả đống tập mua chung 1 đợt — tự động gom thành mốc <strong>Hành trình</strong> & đồng bộ vào <strong>Kỷ niệm</strong>.
        </div>

        <div class="field">
          <label>Áp dụng cho các tập</label>
          <div class="scope-switch-3" id="bdScopeSwitch" style="margin-bottom:0;">
            <button type="button" class="active" data-bds="all">Tất cả (${entries.length})</button>
            <button type="button" data-bds="range">Theo khoảng</button>
            <button type="button" data-bds="pick">Tự chọn</button>
          </div>
        </div>

        <div id="bdRangeBox" class="form-row-2" style="display:none;">
          <div class="field">
            <label>Từ tập</label>
            <input type="number" step="0.5" id="bdFromIn" value="${esc(minNum)}" />
          </div>
          <div class="field">
            <label>Đến tập</label>
            <input type="number" step="0.5" id="bdToIn" value="${esc(maxNum)}" />
          </div>
        </div>

        <div id="bdPickBox" style="display:none;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
            <span class="small-muted" id="bdPickCountLbl">Đã chọn ${entries.length}/${entries.length} tập</span>
            <div style="display:flex; gap:5px;">
              <button type="button" class="btn btn-sm" id="bdPickAllBtn" style="height:25px; font-size:11px;">Chọn hết</button>
              <button type="button" class="btn btn-sm" id="bdPickNoneBtn" style="height:25px; font-size:11px;">Bỏ hết</button>
            </div>
          </div>
          <div class="date-pick-grid" id="bdPickGrid">
            ${entries
              .map(({ sec: sc, vol: v }) => {
                const lbl = v.title ? v.title.slice(0, 10) : `T.${v.number}`;
                const subTitle = sec ? lbl : `${sc.name.slice(0, 8)} · ${lbl}`;
                return `<button type="button" class="date-vol-pill selected mono" data-pick-vid="${esc(v.id)}" title="${esc(subTitle)} · ${esc(fmtDateVNShort(v.date))}">${esc(lbl)}</button>`;
              })
              .join("")}
          </div>
        </div>

        <div class="field">
          <label>Ngày mua *</label>
          <input type="date" id="bdDateIn" required value="${esc(defaultDate)}" />
          <div class="preset-chips" id="bdDatePresets">
            <button type="button" class="preset-chip" data-dshift="0">Hôm nay</button>
            <button type="button" class="preset-chip" data-dshift="-1">Hôm qua</button>
            <button type="button" class="preset-chip" data-dshift="-7">7 ngày trước</button>
            <button type="button" class="preset-chip" data-dshift="-30">1 tháng trước</button>
          </div>
        </div>

        <div class="field">
          <label>Tên kỷ niệm / Đợt mua (tuỳ chọn — hiện trong Kỷ niệm)</label>
          <input type="text" id="bdMemTagIn" placeholder="VD: Chốt full bộ, Săn ở Fes, Quà sinh nhật, Mua đợt sale..." />
        </div>

        <label class="check-inline">
          <input type="checkbox" id="bdKeepLegacyChk" />
          <span>Đánh dấu "Mua từ trước" (bỏ khỏi hạn mức tháng & Kỷ niệm Tháng/Năm)</span>
        </label>

        <div class="boxset-hint mono" id="bdBatchSummary"></div>

        <div class="modal-actions" style="justify-content:space-between; flex-wrap:wrap;">
          <button type="button" class="btn btn-sm" id="bdBackBtn1">Quay lại</button>
          <button type="submit" class="btn btn-sm btn-primary" id="bdBatchSaveBtn">Lưu ngày mua cả lô</button>
        </div>
      </form>

      <!-- TAB 2: CHỈNH TỪNG QUYỂN -->
      <form id="bdEachForm" class="form-grid" style="display:none; gap:10px;">
        <div class="small-muted">
          Sửa nhanh ngày mua cho từng quyển bên dưới rồi bấm <strong>Lưu tất cả</strong> — mọi ngày đã sửa sẽ tự đồng bộ vào Kỷ niệm.
        </div>
        <div class="date-row-list" id="bdEachList">
          ${entries
            .map(({ sec: sc, vol: v }) => {
              const vDate = v.date && /^\d{4}-\d{2}-\d{2}/.test(v.date) ? v.date.slice(0, 10) : todayISO();
              const vTitle = v.title || `Tập ${v.number}`;
              const extra = !sec ? ` · ${sc.name}` : "";
              const badge = v.dateCustom ? ` · ✓` : "";
              return `
                <div class="date-row-item">
                  <div style="min-width:0;">
                    <div style="font-size:12.5px; font-weight:600; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(vTitle)}</div>
                    <div class="small-muted mono" style="font-size:10.5px;">${fmtMoney(v.paidPrice)}${esc(extra)}${badge}</div>
                  </div>
                  <input type="date" data-each-vid="${esc(v.id)}" data-orig-date="${esc(vDate)}" value="${esc(vDate)}" />
                </div>`;
            })
            .join("")}
        </div>
        <div class="modal-actions" style="justify-content:space-between; flex-wrap:wrap;">
          <button type="button" class="btn btn-sm" id="bdBackBtn2">Quay lại</button>
          <button type="submit" class="btn btn-sm btn-primary" id="bdEachSaveBtn">Lưu ngày từng quyển</button>
        </div>
      </form>
    </div>`;

  openModal(titleStr, html, (body) => {
    const modeSwitch = body.querySelector("#bdModeSwitch");
    const batchForm = body.querySelector("#bdBatchForm");
    const eachForm = body.querySelector("#bdEachForm");
    const scopeSwitch = body.querySelector("#bdScopeSwitch");
    const rangeBox = body.querySelector("#bdRangeBox");
    const pickBox = body.querySelector("#bdPickBox");
    const fromIn = body.querySelector("#bdFromIn");
    const toIn = body.querySelector("#bdToIn");
    const pickGrid = body.querySelector("#bdPickGrid");
    const pickCountLbl = body.querySelector("#bdPickCountLbl");
    const dateIn = body.querySelector("#bdDateIn");
    const memTagIn = body.querySelector("#bdMemTagIn");
    const keepLegacyChk = body.querySelector("#bdKeepLegacyChk");
    const summaryEl = body.querySelector("#bdBatchSummary");

    const getBatchTargets = () => {
      if (batchScope === "all") return entries.map((e) => e.vol);
      if (batchScope === "range") {
        const rawF = String(fromIn.value ?? "").trim();
        const rawT = String(toIn.value ?? "").trim();
        if (rawF === "" && rawT === "") return [];
        const f = rawF === "" ? Number(rawT) : Number(rawF);
        const t = rawT === "" ? f : Number(rawT);
        if (!Number.isFinite(f) || !Number.isFinite(t)) return [];
        const lo = Math.min(f, t);
        const hi = Math.max(f, t);
        return entries.filter((e) => {
          const n = Number(e.vol.number);
          return Number.isFinite(n) && n >= lo && n <= hi;
        }).map((e) => e.vol);
      }
      return entries.filter((e) => pickedIds.has(e.vol.id)).map((e) => e.vol);
    };

    const refreshSummary = () => {
      rangeBox.style.display = batchScope === "range" ? "grid" : "none";
      pickBox.style.display = batchScope === "pick" ? "block" : "none";
      if (pickCountLbl) pickCountLbl.textContent = `Đã chọn ${pickedIds.size}/${entries.length} tập`;
      const tgts = getBatchTargets();
      const dVal = dateIn.value || todayISO();
      summaryEl.textContent = tgts.length
        ? `Cập nhật ngày ${fmtDateVNShort(dVal)} cho ${tgts.length} tập · Tự đồng bộ vào Kỷ niệm.`
        : "Chưa có tập nào khớp phạm vi đang chọn.";
    };

    modeSwitch.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-bdm]");
      if (!btn || btn.dataset.bdm === tabMode) return;
      tabMode = btn.dataset.bdm;
      modeSwitch.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b === btn));
      batchForm.style.display = tabMode === "batch" ? "grid" : "none";
      eachForm.style.display = tabMode === "each" ? "grid" : "none";
      SFX.filter();
    });

    scopeSwitch.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-bds]");
      if (!btn || btn.dataset.bds === batchScope) return;
      batchScope = btn.dataset.bds;
      scopeSwitch.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b === btn));
      SFX.filter();
      refreshSummary();
    });

    [fromIn, toIn, dateIn].forEach((el) => el.addEventListener("input", refreshSummary));

    body.querySelectorAll("#bdDatePresets [data-dshift]").forEach((btn) => {
      btn.addEventListener("click", () => {
        dateIn.value = shiftDateISO(Number(btn.dataset.dshift) || 0);
        SFX.filter();
        refreshSummary();
      });
    });

    if (pickGrid) {
      pickGrid.addEventListener("click", (e) => {
        const pill = e.target.closest("[data-pick-vid]");
        if (!pill) return;
        const vid = pill.dataset.pickVid;
        if (pickedIds.has(vid)) {
          pickedIds.delete(vid);
          pill.classList.remove("selected");
        } else {
          pickedIds.add(vid);
          pill.classList.add("selected");
        }
        SFX.filter();
        refreshSummary();
      });
    }

    body.querySelector("#bdPickAllBtn")?.addEventListener("click", () => {
      entries.forEach((e) => pickedIds.add(e.vol.id));
      pickGrid.querySelectorAll("[data-pick-vid]").forEach((p) => p.classList.add("selected"));
      SFX.filter();
      refreshSummary();
    });

    body.querySelector("#bdPickNoneBtn")?.addEventListener("click", () => {
      pickedIds.clear();
      pickGrid.querySelectorAll("[data-pick-vid]").forEach((p) => p.classList.remove("selected"));
      SFX.filter();
      refreshSummary();
    });

    body.querySelector("#bdBackBtn1").addEventListener("click", goBack);
    body.querySelector("#bdBackBtn2").addEventListener("click", goBack);

    batchForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const targets = getBatchTargets();
      if (!targets.length) {
        SFX.error();
        showToast("Hãy chọn ít nhất 1 tập.");
        return;
      }
      const chosenDate = dateIn.value || todayISO();
      const tagTxt = (memTagIn.value || "").trim();
      const keepLegacy = Boolean(keepLegacyChk.checked);
      pushUndo(`chỉnh ngày mua ${targets.length} tập (${s.title})`);
      targets.forEach((v) => {
        v.date = chosenDate;
        v.dateCustom = !keepLegacy;
        if (tagTxt) v.memoryTag = tagTxt;
        v.isLegacy = keepLegacy;
      });
      saveState();
      refreshBooksLight(seriesId);
      renderSpending();
      SFX.success();
      spawnCelebration(undefined, undefined, 14);
      goBack();
      showToast(`Đã cập nhật ngày ${fmtDateVNShort(chosenDate)} cho ${targets.length} tập & đồng bộ Kỷ niệm!`, { undoable: true });
    });

    eachForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const inputs = [...body.querySelectorAll("#bdEachList input[data-each-vid]")];
      const byId = new Map(entries.map((x) => [x.vol.id, x.vol]));
      const changed = [];
      inputs.forEach((inp) => {
        const val = inp.value;
        const orig = inp.dataset.origDate;
        const v = byId.get(inp.dataset.eachVid);
        if (v && val && val !== orig) {
          changed.push({ vol: v, date: val });
        }
      });
      if (!changed.length) {
        showToast("Chưa có ngày nào thay đổi.");
        return;
      }
      pushUndo(`chỉnh ngày mua ${changed.length} tập (${s.title})`);
      changed.forEach(({ vol, date }) => {
        vol.date = date;
        vol.dateCustom = true;
        vol.isLegacy = false;
      });
      saveState();
      refreshBooksLight(seriesId);
      renderSpending();
      SFX.success();
      goBack();
      showToast(`Đã lưu ngày mua cho ${changed.length} tập & đồng bộ Kỷ niệm!`, { undoable: true });
    });

    refreshSummary();
  });
}

// Thêm / sửa 1 tập trong Mục (Tính giá theo CK 0–30% + Ảnh riêng + Lưu & Tập tiếp)
async function openVolumeForm(seriesId, sectionId, volId = null, prefillVolNum = null) {
  const modalTok = claimModalOpenToken();
  const s = state.series.find((x) => x.id === seriesId);
  const sec = s ? (s.sections || []).find((x) => x.id === sectionId) : null;
  if (!s || !sec) return;
  const v = volId ? (sec.volumes || []).find((x) => x.id === volId) : null;
  if (v?.image) {
    await ensureImgKeysLoaded([v.image]);
    if (!isModalOpenTokenCurrent(modalTok)) return;
  }
  const maxNum = (sec.volumes || []).reduce((m, x) => Math.max(m, Number(x.number) || 0), 0);
  const lastVol = (sec.volumes || [])[(sec.volumes || []).length - 1];
  const groupSiblings = v?.groupId
    ? (sec.volumes || []).filter((x) => x.groupId === v.groupId)
    : [];
  let currentImg = resolveImg(v?.image || "");
  const defaultNum = v ? v.number : prefillVolNum ?? maxNum + 1;

  const html = `
    <form id="volForm" class="form-grid">
      <div class="form-row-2">
        <div class="field">
          <label>Số thứ tự / Số tập *</label>
          <input name="number" type="number" step="0.5" required value="${esc(defaultNum)}" />
        </div>
        <div class="field">
          <label>Ngày mua (đồng bộ Kỷ niệm)</label>
          <input name="date" id="volDateInput" type="date" value="${esc(v?.date || todayISO())}" />
        </div>
      </div>
      <div class="field">
        <label>Tên tập / Tên cuốn (tuỳ chọn — nếu không đặt theo số tập)</label>
        <input name="volTitle" value="${esc(v?.title || "")}" placeholder="VD: Journal 3, Ngoại truyện, Tập đặc biệt, Quyển Thượng..." />
      </div>

      <div class="field">
        <label>Ảnh tập truyện / sách (tuỳ chọn)</label>
        <div class="cover-preview-wrap">
          <div class="cover-preview" id="volImgPreview" style="cursor:${currentImg ? "zoom-in" : "default"};">
            ${currentImg ? `<img src="${esc(currentImg)}" alt="" />` : "Chưa có"}
          </div>
          <div style="flex:1; min-width:0; display:flex; flex-direction:column; gap:6px;">
            <label class="bai-dropzone bai-dropzone-sm">
              <span class="dz-title">Kéo & thả ảnh vào đây</span>
              <span class="dz-sub">Hoặc chạm để chọn ảnh tập</span>
              <input type="file" id="volImgInput" accept="image/*" style="display:none;" />
            </label>
            <div style="display:flex; flex-wrap:wrap; gap:6px;">
              <button type="button" class="btn btn-sm btn-danger" id="clearVolImgBtn" style="${currentImg ? "" : "display:none;"}">Xoá ảnh</button>
              <button type="button" class="btn btn-sm" id="undoVolImgBtn" style="display:none;">Hoàn tác ảnh</button>
            </div>
          </div>
        </div>
      </div>

      <div class="field">
        <div class="form-row-2">
          <div>
            <label>Giá bìa (VNĐ)</label>
            <input name="coverPrice" id="volCoverInput" type="number" min="0" value="${v ? v.coverPrice : lastVol?.coverPrice ?? 35000}" />
          </div>
          <div>
            <label>Thực chi (VNĐ)</label>
            <input name="paidPrice" id="volPaidInput" type="number" min="0" value="${v ? v.paidPrice : lastVol?.paidPrice ?? 30000}" />
          </div>
        </div>
        <div style="margin-top:7px;">
          <label style="margin-bottom:2px;">Tính nhanh theo chiết khấu (CK):</label>
          <div class="ck-row" id="volCkRow">
            ${CK_PRESETS.map((pct) => `<button type="button" class="ck-btn mono" data-ck="${pct}">-${pct}%</button>`).join("")}
          </div>
          <div class="ck-meta mono" id="volCkMeta"></div>
        </div>
      </div>


      <label class="check-inline">
        <input type="checkbox" name="isLegacy" id="volLegacyChk" ${v?.isLegacy ? "checked" : ""} />
        <span>Mua từ trước (không tính vào hạn mức tháng & Kỷ niệm Tháng/Năm)</span>
      </label>

      <div class="form-row-2">
        <div class="field">
          <label>Nhãn kỷ niệm đợt mua (tuỳ chọn)</label>
          <input name="memoryTag" value="${esc(v?.memoryTag || "")}" placeholder="VD: Săn ở Fes, Quà sinh nhật..." />
        </div>
        <div class="field">
          <label>Ghi chú (Obi, nơi mua...)</label>
          <input name="note" value="${esc(v?.note || "")}" placeholder="VD: Kèm obi + postcard..." />
        </div>
      </div>

      <div class="modal-actions" style="justify-content:space-between; flex-wrap:wrap;">
        <div style="display:flex; gap:6px; flex-wrap:wrap;">
          ${v ? `<button type="button" class="btn btn-sm btn-danger" id="delVolBtn">Xoá tập</button>` : `<button type="button" class="btn btn-sm" id="saveAndNextVolBtn">Lưu & Tập tiếp</button>`}
          ${
            groupSiblings.length > 1
              ? `<button type="button" class="btn btn-sm btn-danger" id="delVolGroupBtn">Xoá cả đợt (${groupSiblings.length} tập)</button>`
              : ""
          }
        </div>
        <div style="display:flex; gap:8px;">
          <button type="button" class="btn btn-sm" id="backSecBtn">Quay lại</button>
          <button type="submit" class="btn btn-sm btn-primary">${v ? "Lưu" : "Thêm tập"}</button>
        </div>
      </div>
    </form>`;

  openModal(`${sec.name} — ${v ? `Tập ${v.number}` : `Thêm tập ${defaultNum}`}`, html, (body) => {
    const form = body.querySelector("#volForm");
    const previewEl = body.querySelector("#volImgPreview");
    const clearBtn = body.querySelector("#clearVolImgBtn");
    const coverIn = body.querySelector("#volCoverInput");
    const paidIn = body.querySelector("#volPaidInput");
    const ckRow = body.querySelector("#volCkRow");
    const ckMeta = body.querySelector("#volCkMeta");
    let activeCk = null;

    const refreshCkInfo = () => {
      const cp = Math.max(0, Number(coverIn.value) || 0);
      const pp = Math.max(0, Number(paidIn.value) || 0);
      ckRow.querySelectorAll(".ck-btn").forEach((b) => {
        const p = Number(b.dataset.ck);
        const expected = Math.round(cp * (1 - p / 100));
        b.classList.toggle("active", cp > 0 && pp === expected);
      });
      if (cp > 0 && pp <= cp) {
        const saved = cp - pp;
        const pct = ((saved / cp) * 100).toFixed(1).replace(/\.0$/, "");
        ckMeta.style.color = "var(--forest)";
        ckMeta.textContent = saved > 0 ? `Đang giảm ${pct}% (tiết kiệm ${fmtMoney(saved)})` : "Mua đúng giá bìa (0%)";
      } else if (cp > 0 && pp > cp) {
        ckMeta.style.color = "var(--accent)";
        ckMeta.textContent = `Chênh cao hơn giá bìa +${fmtMoney(pp - cp)}`;
      } else {
        ckMeta.textContent = "";
      }
    };

    ckRow.querySelectorAll(".ck-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pct = Number(btn.dataset.ck);
        activeCk = pct;
        const cp = Math.max(0, Number(coverIn.value) || 0);
        paidIn.value = Math.round(cp * (1 - pct / 100));
        refreshCkInfo();
      });
    });

    coverIn.addEventListener("input", () => {
      if (activeCk !== null) {
        const cp = Math.max(0, Number(coverIn.value) || 0);
        paidIn.value = Math.round(cp * (1 - activeCk / 100));
      }
      refreshCkInfo();
    });

    paidIn.addEventListener("input", () => {
      activeCk = null;
      refreshCkInfo();
    });
    refreshCkInfo();

    const setVolPreview = (url) => {
      currentImg = url || "";
      previewEl.innerHTML = currentImg ? `<img src="${esc(currentImg)}" alt="" />` : "Chưa có";
      previewEl.style.cursor = currentImg ? "zoom-in" : "default";
      clearBtn.style.display = currentImg ? "" : "none";
    };

    previewEl.addEventListener("click", () => {
      if (!currentImg) return;
      openFormImgOverlay(currentImg);
    });

    const undoVolImgBtn = body.querySelector("#undoVolImgBtn");
    const volLegacyChk = body.querySelector("#volLegacyChk");
    const volDateInput = body.querySelector("#volDateInput");
    let clearedVolImgBackup = "";

    let volDateTouched = false;
    if (volDateInput) {
      volDateInput.addEventListener("change", () => { volDateTouched = true; });
    }

    clearBtn.addEventListener("click", () => {
      if (currentImg) clearedVolImgBackup = currentImg;
      setVolPreview("");
      if (undoVolImgBtn && clearedVolImgBackup) undoVolImgBtn.style.display = "";
      showToast("Đã xoá ảnh tập — bấm 'Hoàn tác ảnh' nếu lỡ tay.");
    });

    if (undoVolImgBtn) {
      undoVolImgBtn.addEventListener("click", () => {
        if (!clearedVolImgBackup) return;
        setVolPreview(clearedVolImgBackup);
        clearedVolImgBackup = "";
        undoVolImgBtn.style.display = "none";
        showToast("Đã khôi phục ảnh tập.");
      });
    }

    body.querySelector("#volImgInput").addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (!file) return;
      const cropped = await openImageCropper(file, { ratio: 2 / 3, maxW: 760, maxH: 1140, quality: 0.85, title: `Cắt ảnh tập ${defaultNum}` });
      if (cropped) {
        setVolPreview(cropped);
        if (undoVolImgBtn) undoVolImgBtn.style.display = "none";
      }
    });

    body.querySelector("#backSecBtn").addEventListener("click", () => openSectionDetail(seriesId, sectionId));

    const delBtn = body.querySelector("#delVolBtn");
    if (delBtn) {
      delBtn.addEventListener("click", async () => {
        if (!(await appConfirm(`Xoá Tập ${v.number} (${s.title})?`, { danger: true }))) return;
        pushUndo(`xoá tập ${v.number} (${s.title})`);
        sec.volumes = (sec.volumes || []).filter((x) => x.id !== volId);
        saveState();
        refreshBooksLight(seriesId);
        renderNews();
        renderSpending();
        openSectionDetail(seriesId, sectionId);
        SFX.del();
        showToast(`Đã xoá tập ${v.number}.`, { undoable: true });
      });
    }

    const delGrpBtn = body.querySelector("#delVolGroupBtn");
    if (delGrpBtn && v?.groupId) {
      delGrpBtn.addEventListener("click", async () => {
        if (!(await appConfirm(`Xoá toàn bộ ${groupSiblings.length} tập thuộc ${v.groupLabel || "đợt này"}?`, { danger: true }))) return;
        pushUndo(`xoá đợt ${groupSiblings.length} tập (${s.title})`);
        sec.volumes = (sec.volumes || []).filter((x) => x.groupId !== v.groupId);
        saveState();
        refreshBooksLight(seriesId);
        renderNews();
        renderSpending();
        openSectionDetail(seriesId, sectionId);
        SFX.del();
        showToast(`Đã xoá ${groupSiblings.length} tập.`, { undoable: true });
      });
    }

    const commitVol = async (addAnother) => {
      if (!form.reportValidity()) return;
      const fd = new FormData(form);
      const chosenDate = fd.get("date") || todayISO();
      const baselineDate = v ? (v.date || "") : todayISO();
      const isLegacyVal = Boolean(volLegacyChk && volLegacyChk.checked);
      const rec = {
        id: v?.id || uid(),
        number: Number(fd.get("number")),
        title: (fd.get("volTitle") || "").trim(),
        coverPrice: Math.max(0, Number(fd.get("coverPrice")) || 0),
        paidPrice: Math.max(0, Number(fd.get("paidPrice")) || 0),
        date: chosenDate,
        dateCustom: !isLegacyVal && Boolean(volDateTouched || v?.dateCustom || (chosenDate !== baselineDate)),
        memoryTag: (fd.get("memoryTag") || "").trim(),
        isLegacy: isLegacyVal,
        image: currentImg,
        note: (fd.get("note") || "").trim(),
        groupId: v?.groupId || "",
        groupLabel: v?.groupLabel || "",
      };
      sec.volumes = sec.volumes || [];
      if (!v && sec.volumes.some((x) => Number(x.number) === rec.number)) {
        if (!(await appConfirm(`Mục "${sec.name}" đã có Tập ${rec.number}. Bạn vẫn muốn thêm 1 cuốn Tập ${rec.number} nữa?`, { title: "Trùng số tập" }))) return;
      }
      if (v) {
        pushUndo(`sửa tập ${v.number} (${s.title})`);
        const idx = sec.volumes.findIndex((x) => x.id === volId);
        if (idx >= 0) sec.volumes[idx] = rec;
        else sec.volumes.push(rec);
      } else {
        pushUndo(`thêm tập ${rec.number} (${s.title})`);
        sec.volumes.push(rec);
      }
      saveState();
      refreshBooksLight(seriesId);
      renderNews();
      renderSpending();
      if (addAnother) {
        const nextN = Math.floor(rec.number) + 1;
        showToast(`Đã lưu Tập ${rec.number} — nhập tiếp Tập ${nextN}!`);
        openVolumeForm(seriesId, sectionId, null, nextN);
      } else {
        openSectionDetail(seriesId, sectionId);
        showToast(v ? "Đã lưu tập." : `Đã thêm tập ${rec.number}.`);
      }
    };

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      commitVol(false);
    });

    const nextVolBtn = body.querySelector("#saveAndNextVolBtn");
    if (nextVolBtn) {
      nextVolBtn.addEventListener("click", () => commitVol(true));
    }
  });
}

// Thêm nhiều tập / Boxset vào trong 1 Mục (hỗ trợ nút CK 0–30% cho cả 2 chế độ giá!)
function openBulkVolumeForm(seriesId, sectionId) {
  const s = state.series.find((x) => x.id === seriesId);
  const sec = s ? (s.sections || []).find((x) => x.id === sectionId) : null;
  if (!s || !sec) return;
  const maxNum = (sec.volumes || []).reduce((m, x) => Math.max(m, Number(x.number) || 0), 0);
  const looksLikeBox = /box|set|combo|hộp/i.test(sec.name);
  let sharedImg = "";

  const html = `
    <form id="bulkVolForm" class="form-grid">
      <div class="form-row-2">
        <div class="field">
          <label>Từ tập *</label>
          <input name="from" type="number" min="1" required value="${maxNum + 1}" />
        </div>
        <div class="field">
          <label>Đến tập *</label>
          <input name="to" type="number" min="1" required value="${maxNum + (looksLikeBox ? 5 : 10)}" />
        </div>
      </div>

      <div class="field">
        <label>Cách nhập giá</label>
        <select name="priceMode" id="bulkPriceModeSel">
          <option value="total" ${looksLikeBox ? "selected" : ""}>Tổng giá cả đợt / Boxset (tự chia đều)</option>
          <option value="unit" ${!looksLikeBox ? "selected" : ""}>Giá từng tập + % chiết khấu</option>
        </select>
      </div>

      <div class="form-row-2" id="bulkTotalPrices" style="${looksLikeBox ? "" : "display:none;"}">
        <div class="field">
          <label>Tổng giá bìa cả bộ (VNĐ)</label>
          <input name="totalCover" type="number" min="0" value="250000" />
        </div>
        <div class="field">
          <label>Tổng thực chi (VNĐ)</label>
          <input name="totalPaid" type="number" min="0" value="212500" />
        </div>
      </div>

      <div class="form-row-2" id="bulkUnitPrices" style="${!looksLikeBox ? "" : "display:none;"}">
        <div class="field">
          <label>Giá bìa / tập (VNĐ)</label>
          <input name="unitCover" type="number" min="0" value="35000" />
        </div>
        <div class="field">
          <label>Chiết khấu (%)</label>
          <input name="discount" type="number" min="0" max="100" value="15" />
        </div>
      </div>

      <div>
        <div class="small-muted" style="margin-bottom:3px;">Chọn nhanh % chiết khấu:</div>
        <div class="ck-row" id="bulkCkRow">
          ${CK_PRESETS.map((pct) => `<button type="button" class="ck-btn mono" data-bck="${pct}">-${pct}%</button>`).join("")}
        </div>
      </div>

      <div class="boxset-hint mono" id="bulkPreview"></div>

      <div class="field">
        <label>Ảnh chung cho đợt / hộp Boxset (tuỳ chọn)</label>
        <div class="cover-preview-wrap">
          <div class="cover-preview" id="bulkImgPreview">Chưa có</div>
          <div style="flex:1; min-width:0; display:flex; flex-direction:column; gap:6px;">
            <label class="bai-dropzone bai-dropzone-sm">
              <span class="dz-title">Kéo & thả ảnh vào đây</span>
              <span class="dz-sub">Hoặc chạm để chọn ảnh chung</span>
              <input type="file" id="bulkImgInput" accept="image/*" style="display:none;" />
            </label>
            <div style="display:flex; flex-wrap:wrap; gap:6px;">
              <button type="button" class="btn btn-sm btn-danger" id="clearBulkImgBtn" style="display:none;">Xoá ảnh</button>
              <button type="button" class="btn btn-sm" id="undoBulkImgBtn" style="display:none;">Hoàn tác ảnh</button>
            </div>
          </div>
        </div>
      </div>

      <div class="form-row-2">
        <div class="field">
          <label>Ngày mua (đồng bộ Kỷ niệm)</label>
          <input name="date" id="bulkDateInput" type="date" value="${todayISO()}" />
        </div>
        <div class="field">
          <label>Nhãn kỷ niệm đợt mua (tuỳ chọn)</label>
          <input name="memoryTag" placeholder="VD: Chốt boxset, Săn ở Fes..." />
        </div>
      </div>
      <div class="field">
        <label>Ghi chú</label>
        <input name="note" placeholder="VD: Box cứng + postcard..." />
      </div>
      <label class="check-inline">
        <input type="checkbox" id="bulkLegacyChk" />
        <span>Mua từ trước (không tính vào hạn mức tháng & Kỷ niệm Tháng/Năm)</span>
      </label>

      <div class="modal-actions" style="justify-content:space-between;">
        <button type="button" class="btn btn-sm" id="undoBulkActionBtn" ${typeof undoStack !== "undefined" && undoStack.length ? "" : "disabled"}>Hoàn tác</button>
        <div style="display:flex; gap:8px;">
          <button type="button" class="btn btn-sm" id="backBulkBtn">Quay lại</button>
          <button type="submit" class="btn btn-sm btn-primary">Thêm hàng loạt</button>
        </div>
      </div>
    </form>`;

  openModal(`${sec.name} — Thêm nhiều tập`, html, (body) => {
    const form = body.querySelector("#bulkVolForm");
    const modeSel = body.querySelector("#bulkPriceModeSel");
    const totalWrap = body.querySelector("#bulkTotalPrices");
    const unitWrap = body.querySelector("#bulkUnitPrices");
    const preview = body.querySelector("#bulkPreview");
    const imgPrev = body.querySelector("#bulkImgPreview");
    const clearImgBtn = body.querySelector("#clearBulkImgBtn");
    const bulkCkRow = body.querySelector("#bulkCkRow");
    const bulkDateIn = body.querySelector("#bulkDateInput");
    let bulkDateTouched = false;
    if (bulkDateIn) bulkDateIn.addEventListener("change", () => { bulkDateTouched = true; });

    const updateUI = () => {
      const isTotal = modeSel.value === "total";
      totalWrap.style.display = isTotal ? "grid" : "none";
      unitWrap.style.display = isTotal ? "none" : "grid";
      const f = Math.round(Number(form.from.value) || 0);
      const t = Math.round(Number(form.to.value) || 0);
      const count = t - f + 1;

      // Highlight matching CK chip
      bulkCkRow.querySelectorAll(".ck-btn").forEach((b) => {
        const p = Number(b.dataset.bck);
        if (isTotal) {
          const tc = Math.max(0, Number(form.totalCover.value) || 0);
          const tp = Math.max(0, Number(form.totalPaid.value) || 0);
          b.classList.toggle("active", tc > 0 && tp === Math.round(tc * (1 - p / 100)));
        } else {
          b.classList.toggle("active", Number(form.discount.value) === p);
        }
      });

      if (count < 1) {
        preview.textContent = "Đến tập phải lớn hơn hoặc bằng Từ tập.";
        return;
      }
      if (isTotal) {
        const tc = Math.max(0, Number(form.totalCover.value) || 0);
        const tp = Math.max(0, Number(form.totalPaid.value) || 0);
        const avg = Math.round(tp / count);
        preview.textContent = `${count} tập (Tập ${f}–${t}) · Tổng ${fmtMoney(tp)} (~${fmtMoney(avg)}/tập)` +
          (tc > tp ? ` · Tiết kiệm ${fmtMoney(tc - tp)}` : "");
      } else {
        const cp = Math.max(0, Number(form.unitCover.value) || 0);
        const d = Math.min(100, Math.max(0, Number(form.discount.value) || 0));
        const paid = Math.round(cp * (1 - d / 100));
        preview.textContent = `${count} tập (Tập ${f}–${t}) · ${fmtMoney(paid)}/tập (Tổng ${fmtMoney(paid * count)})`;
      }
    };

    bulkCkRow.querySelectorAll(".ck-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pct = Number(btn.dataset.bck);
        if (modeSel.value === "total") {
          const tc = Math.max(0, Number(form.totalCover.value) || 0);
          form.totalPaid.value = Math.round(tc * (1 - pct / 100));
        } else {
          form.discount.value = pct;
        }
        updateUI();
      });
    });

    modeSel.addEventListener("change", updateUI);
    form.addEventListener("input", updateUI);
    updateUI();

    const undoBulkImgBtn = body.querySelector("#undoBulkImgBtn");
    let clearedBulkImgBackup = "";

    clearImgBtn.addEventListener("click", () => {
      if (sharedImg) clearedBulkImgBackup = sharedImg;
      sharedImg = "";
      imgPrev.innerHTML = "Chưa có";
      clearImgBtn.style.display = "none";
      if (undoBulkImgBtn && clearedBulkImgBackup) undoBulkImgBtn.style.display = "";
    });

    if (undoBulkImgBtn) {
      undoBulkImgBtn.addEventListener("click", () => {
        if (!clearedBulkImgBackup) return;
        sharedImg = clearedBulkImgBackup;
        clearedBulkImgBackup = "";
        imgPrev.innerHTML = `<img src="${esc(sharedImg)}" alt="" />`;
        clearImgBtn.style.display = "";
        undoBulkImgBtn.style.display = "none";
        showToast("Đã khôi phục ảnh.");
      });
    }

    body.querySelector("#bulkImgInput").addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (!file) return;
      const cropped = await openImageCropper(file, { ratio: looksLikeBox ? 4 / 3 : 2 / 3, maxW: 760, maxH: 1140, quality: 0.85, title: "Cắt ảnh đợt tập / Boxset" });
      if (cropped) {
        sharedImg = cropped;
        imgPrev.innerHTML = `<img src="${esc(sharedImg)}" alt="" />`;
        clearImgBtn.style.display = "";
        if (undoBulkImgBtn) undoBulkImgBtn.style.display = "none";
      }
    });

    body.querySelector("#backBulkBtn").addEventListener("click", () => openSectionDetail(seriesId, sectionId));
    const undoBulkBtn = body.querySelector("#undoBulkActionBtn");
    if (undoBulkBtn) {
      undoBulkBtn.addEventListener("click", () => {
        if (typeof performUndo === "function" && performUndo({ skipClose: true })) {
          const stillS = state.series.find((x) => x.id === seriesId);
          const stillSec = stillS && (stillS.sections || []).find((x) => x.id === sectionId);
          if (stillSec) openSectionDetail(seriesId, sectionId);
          else if (stillS) openSeriesDetail(seriesId);
          else closeModal();
        }
      });
    }

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const f = Math.round(Number(form.from.value));
      const t = Math.round(Number(form.to.value));
      if (!Number.isFinite(f) || !Number.isFinite(t) || t < f || t - f > 150) {
        showToast("Khoảng tập không hợp lệ (tối đa 150 tập/lần).");
        return;
      }
      const dupNums = [];
      const existSet = new Set((sec.volumes || []).map((x) => Number(x.number)));
      for (let n = f; n <= t; n++) {
        if (existSet.has(n)) dupNums.push(n);
      }
      if (dupNums.length) {
        const previewDup = dupNums.slice(0, 6).join(", ") + (dupNums.length > 6 ? `… (+${dupNums.length - 6})` : "");
        if (!(await appConfirm(`Mục "${sec.name}" đã có sẵn Tập ${previewDup}. Vẫn muốn thêm trùng?`, { title: "Trùng số tập" }))) return;
      }
      const isTotal = modeSel.value === "total";
      pushUndo(`thêm tập ${f}–${t} (${s.title})`);
      const chosenBulkDate = form.date.value || todayISO();
      const bulkIsLegacy = Boolean(body.querySelector("#bulkLegacyChk")?.checked);
      const count = addBatchVolumesToSection(sec, {
        from: f,
        to: t,
        priceMode: isTotal ? "total" : "unit",
        coverInput: isTotal ? form.totalCover.value : form.unitCover.value,
        paidInput: form.totalPaid.value,
        discount: form.discount.value,
        date: chosenBulkDate,
        dateCustom: !bulkIsLegacy && Boolean(bulkDateTouched || chosenBulkDate !== todayISO()),
        memoryTag: (form.memoryTag?.value || "").trim(),
        isLegacy: bulkIsLegacy,
        image: sharedImg,
        note: form.note.value.trim(),
      });
      saveState();
      renderBooks();
      renderNews();
      renderSpending();
      openSectionDetail(seriesId, sectionId);
      showToast(`Đã thêm ${count} tập vào "${sec.name}".`, { undoable: true });
    });
  });
}

// Gắn nhiều ảnh cùng lúc vào các tập trong Mục theo thứ tự (giữ 100% chất lượng ảnh gốc)
function openBatchAttachImagesModal(seriesId, sectionId) {
  const s = state.series.find((x) => x.id === seriesId);
  const sec = s ? (s.sections || []).find((x) => x.id === sectionId) : null;
  if (!s || !sec) return;

  const sortedVols = [...(sec.volumes || [])].sort((a, b) => (Number(a.number) || 0) - (Number(b.number) || 0));
  const noImgVols = sortedVols.filter((v) => !v.image);
  const firstNum = sortedVols.length ? sortedVols[0].number : 1;

  let pickedItems = []; // [{ file, url }]
  let isBusy = false;
  let isClosed = false;
  let dragFromIdx = -1;

  const revokeAllUrls = () => {
    pickedItems.forEach((it) => {
      try { URL.revokeObjectURL(it.url); } catch {}
    });
    pickedItems = [];
  };

  const html = `
    <div class="form-grid" id="baiModalRoot">
      <div class="small-muted">
        Kéo thả ảnh từ máy vào khung bên dưới hoặc chọn nhiều ảnh → gắn lần lượt đúng theo thứ tự bạn kéo vào mục <strong>${esc(sec.name)}</strong> (nét căng · siêu nhẹ).
      </div>

      <div class="field">
        <label>Cách gắn ảnh</label>
        <select id="baiModeSel">
          <option value="missing" ${noImgVols.length ? "selected" : ""}>Gắn vào các tập CHƯA CÓ ẢNH (${noImgVols.length} tập trống)</option>
          <option value="fromNum" ${!noImgVols.length ? "selected" : ""}>Gắn từ tập số X trở đi (ghi đè ảnh cũ nếu có)</option>
        </select>
      </div>

      <div id="baiFromWrap" class="form-grid" style="${noImgVols.length ? "display:none;" : ""} gap:8px;">
        <div class="field">
          <label>Bắt đầu từ tập số</label>
          <input id="baiStartNumIn" type="number" min="1" value="${esc(firstNum)}" />
        </div>
      </div>

      <label class="check-inline">
        <input type="checkbox" id="baiAutoCreateChk" checked />
        <span>Tự tạo thêm tập mới nếu số ảnh chọn nhiều hơn số tập hiện có</span>
      </label>

      <div class="bai-dropzone" id="baiDropzone">
        <div style="font-weight:600; color:var(--ink); margin-bottom:2px;">Kéo & thả ảnh vào đây</div>
        <div style="font-size:11px;">Thả từng ảnh theo đúng thứ tự tập, hoặc thả nhiều ảnh rồi kéo đổi vị trí bên dưới</div>
      </div>

      <input type="file" id="baiFileInput" accept="image/*" multiple style="display:none;" />
      <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
        <button type="button" class="btn btn-sm" id="baiBatchCropBtn" style="display:none;" title="Cắt mẫu 1 ảnh rồi tự áp dụng khung cắt đó cho toàn bộ danh sách">Cắt 1 loạt</button>
        <button type="button" class="btn btn-sm" id="baiReverseBtn" style="display:none;">Đảo ngược thứ tự</button>
        <button type="button" class="btn btn-sm btn-danger" id="baiClearAllBtn" style="display:none;">Xoá hết</button>
      </div>

      <div class="boxset-hint mono" id="baiSummaryBox">Chưa chọn ảnh nào.</div>
      <div class="bai-grid" id="baiPreviewGrid" style="display:none;"></div>

      <div class="modal-actions" style="justify-content:space-between;">
        <button type="button" class="btn btn-sm" id="baiBackBtn">Quay lại</button>
        <button type="button" class="btn btn-sm btn-primary" id="baiApplyBtn" disabled>Gắn ảnh vào tập</button>
      </div>
    </div>`;

  openModal(
    `${s.title} / ${sec.name} — Gắn nhiều ảnh`,
    html,
    (body) => {
      const rootEl = body.querySelector("#baiModalRoot");
      const dropzone = body.querySelector("#baiDropzone");
      const modeSel = body.querySelector("#baiModeSel");
      const fromWrap = body.querySelector("#baiFromWrap");
      const startNumIn = body.querySelector("#baiStartNumIn");
      const autoCreateChk = body.querySelector("#baiAutoCreateChk");
      const fileIn = body.querySelector("#baiFileInput");
      const batchCropBtn = body.querySelector("#baiBatchCropBtn");
      const revBtn = body.querySelector("#baiReverseBtn");
      const clearBtn = body.querySelector("#baiClearAllBtn");
      const summaryBox = body.querySelector("#baiSummaryBox");
      const gridEl = body.querySelector("#baiPreviewGrid");
      const applyBtn = body.querySelector("#baiApplyBtn");

      const appendFiles = (fileList) => {
        if (isBusy) return;
        const files = [...(fileList || [])].filter((f) => f && (!f.type || f.type.startsWith("image/")));
        if (!files.length) return;
        files.forEach((f) => {
          pickedItems.push({ file: f, url: URL.createObjectURL(f) });
        });
        SFX.pop();
        renderPreview();
      };

      const computePlan = () => {
        const mode = modeSel.value;
        const autoCreate = autoCreateChk.checked;
        const targets = [];

        if (mode === "missing") {
          noImgVols.forEach((v) => targets.push({ existingVol: v, number: v.number, isNew: false }));
          if (autoCreate && pickedItems.length > targets.length) {
            let nextN = sortedVols.reduce((m, x) => Math.max(m, Math.floor(Number(x.number) || 0)), 0) + 1;
            while (targets.length < pickedItems.length) {
              targets.push({ existingVol: null, number: nextN++, isNew: true });
            }
          }
        } else {
          const startN = Math.max(1, Math.round(Number(startNumIn.value) || 1));
          const byNum = new Map();
          sortedVols.forEach((v) => byNum.set(Number(v.number), v));
          for (let i = 0; i < pickedItems.length; i++) {
            const n = startN + i;
            const ex = byNum.get(n) || null;
            if (ex) targets.push({ existingVol: ex, number: n, isNew: false });
            else if (autoCreate) targets.push({ existingVol: null, number: n, isNew: true });
          }
        }
        return targets;
      };

      const renderPreview = () => {
        fromWrap.style.display = modeSel.value === "fromNum" ? "grid" : "none";
        const has = pickedItems.length > 0;
        batchCropBtn.style.display = has && !isBusy ? "" : "none";
        revBtn.style.display = pickedItems.length > 1 && !isBusy ? "" : "none";
        clearBtn.style.display = has && !isBusy ? "" : "none";
        applyBtn.disabled = !has || isBusy;

        if (!has) {
          summaryBox.textContent = "Chưa có ảnh nào. Kéo thả hoặc chạm vào khung trên để chọn ảnh.";
          gridEl.style.display = "none";
          gridEl.innerHTML = "";
          return;
        }

        const plan = computePlan();
        const assignCount = Math.min(pickedItems.length, plan.length);
        const newCount = plan.slice(0, assignCount).filter((x) => x.isNew).length;
        const skipCount = Math.max(0, pickedItems.length - assignCount);

        summaryBox.textContent =
          `Đã chọn ${pickedItems.length} ảnh → Sẽ gắn ${assignCount} tập` +
          (newCount ? ` (tạo mới ${newCount} tập)` : "") +
          (skipCount ? ` · Bỏ qua ${skipCount} ảnh dư` : "") +
          (pickedItems.length > 1 ? " · Bấm ‹ › (hoặc kéo) để đổi thứ tự" : "");

        gridEl.style.display = "grid";
        gridEl.innerHTML = pickedItems
          .map((it, idx) => {
            const tgt = plan[idx];
            const lbl = tgt ? (tgt.isNew ? `+T.${tgt.number}` : `T.${tgt.number}`) : "Dư";
            const srcShow = it.croppedDataUrl || it.url;
            const showArrows = !isBusy && pickedItems.length > 1;
            return `
              <div class="bai-item" draggable="${!isBusy ? "true" : "false"}" data-bai-idx="${idx}" title="Kéo hoặc bấm ‹ › để đổi vị trí">
                <div class="bai-thumb-wrap">
                  <img class="bai-thumb" src="${esc(srcShow)}" alt="" draggable="false" />
                  ${!isBusy ? `<button type="button" class="bai-crop-btn ${it.croppedDataUrl ? "is-cropped" : ""}" data-bai-crop="${idx}" title="Cắt ảnh này">${it.croppedDataUrl ? "Đã cắt" : "Cắt"}</button>` : ""}
                  ${!isBusy ? `<button type="button" class="bai-rm" data-bai-rm="${idx}" title="Bỏ ảnh này">×</button>` : ""}
                </div>
                <div class="bai-tag-row">
                  ${showArrows ? `<button type="button" class="bai-move-btn" data-bai-move="${idx}:-1" ${idx === 0 ? "disabled" : ""} aria-label="Đẩy sang trái">‹</button>` : ""}
                  <div class="bai-tag mono" style="${tgt ? (tgt.isNew ? "color:var(--accent);" : "") : "opacity:0.45;"}">${esc(lbl)}</div>
                  ${showArrows ? `<button type="button" class="bai-move-btn" data-bai-move="${idx}:1" ${idx === pickedItems.length - 1 ? "disabled" : ""} aria-label="Đẩy sang phải">›</button>` : ""}
                </div>
              </div>`;
          })
          .join("");

        gridEl.querySelectorAll("[data-bai-crop]").forEach((btn) => {
          btn.addEventListener("click", async (e) => {
            e.stopPropagation();
            if (isBusy) return;
            const idx = Number(btn.dataset.baiCrop);
            const it = pickedItems[idx];
            if (!it || !it.file) return;
            const tgt = plan[idx];
            const cropped = await openImageCropper(it.file, {
              ratio: 2 / 3,
              maxW: 760,
              maxH: 1140,
              quality: 0.85,
              title: tgt ? `Cắt ảnh Tập ${tgt.number}` : `Cắt ảnh #${idx + 1}`,
            });
            if (cropped) {
              it.croppedDataUrl = cropped;
              SFX.pop();
              renderPreview();
            }
          });
        });

        gridEl.querySelectorAll("[data-bai-move]").forEach((btn) => {
          btn.addEventListener("click", (e) => {
            e.stopPropagation();
            if (isBusy) return;
            const [idxStr, deltaStr] = btn.dataset.baiMove.split(":");
            const fromI = Number(idxStr);
            const toI = fromI + Number(deltaStr);
            if (toI < 0 || toI >= pickedItems.length) return;
            const tmp = pickedItems[fromI];
            pickedItems[fromI] = pickedItems[toI];
            pickedItems[toI] = tmp;
            SFX.filter();
            renderPreview();
          });
        });

        gridEl.querySelectorAll("[data-bai-rm]").forEach((btn) => {
          btn.addEventListener("click", (e) => {
            e.stopPropagation();
            const idx = Number(btn.dataset.baiRm);
            const removed = pickedItems.splice(idx, 1);
            if (removed[0]) {
              try { URL.revokeObjectURL(removed[0].url); } catch {}
            }
            renderPreview();
          });
        });

        // Kéo thả đổi thứ tự các ảnh đã chọn ngay trong lưới preview
        gridEl.querySelectorAll(".bai-item").forEach((card) => {
          card.addEventListener("dragstart", (e) => {
            if (isBusy) return;
            dragFromIdx = Number(card.dataset.baiIdx);
            card.classList.add("is-dragging");
            if (e.dataTransfer) {
              e.dataTransfer.effectAllowed = "move";
              e.dataTransfer.setData("text/plain", String(dragFromIdx));
            }
          });
          card.addEventListener("dragend", () => {
            dragFromIdx = -1;
            gridEl.querySelectorAll(".bai-item").forEach((el) => {
              el.classList.remove("is-dragging", "is-drag-target");
            });
          });
          card.addEventListener("dragover", (e) => {
            if (dragFromIdx === -1) return;
            e.preventDefault();
            e.stopPropagation();
            if (e.dataTransfer) e.dataTransfer.dropEffect = "move";
            const toIdx = Number(card.dataset.baiIdx);
            if (toIdx !== dragFromIdx) card.classList.add("is-drag-target");
          });
          card.addEventListener("dragleave", () => {
            card.classList.remove("is-drag-target");
          });
          card.addEventListener("drop", (e) => {
            if (dragFromIdx === -1) return;
            e.preventDefault();
            e.stopPropagation();
            const toIdx = Number(card.dataset.baiIdx);
            card.classList.remove("is-drag-target");
            if (toIdx !== dragFromIdx && dragFromIdx >= 0 && toIdx >= 0) {
              const [moved] = pickedItems.splice(dragFromIdx, 1);
              pickedItems.splice(toIdx, 0, moved);
              SFX.filter();
              dragFromIdx = -1;
              renderPreview();
            }
          });
        });
      };

      // Kéo thả file ảnh từ máy tính vào khung dropzone hoặc bất kỳ đâu trong modal
      let dragDepth = 0;
      const isFileDrag = (e) => {
        if (dragFromIdx !== -1) return false;
        const types = e.dataTransfer?.types;
        return Boolean(types && [...types].includes("Files"));
      };

      dropzone.addEventListener("click", () => {
        if (!isBusy) fileIn.click();
      });

      rootEl.addEventListener("dragenter", (e) => {
        if (!isFileDrag(e)) return;
        e.preventDefault();
        dragDepth++;
        dropzone.classList.add("is-dragover");
      });
      rootEl.addEventListener("dragover", (e) => {
        if (!isFileDrag(e)) return;
        e.preventDefault();
        if (e.dataTransfer) e.dataTransfer.dropEffect = "copy";
        dropzone.classList.add("is-dragover");
      });
      rootEl.addEventListener("dragleave", (e) => {
        if (!isFileDrag(e)) return;
        dragDepth = Math.max(0, dragDepth - 1);
        if (dragDepth === 0) dropzone.classList.remove("is-dragover");
      });
      rootEl.addEventListener("drop", (e) => {
        if (!isFileDrag(e)) return;
        e.preventDefault();
        dragDepth = 0;
        dropzone.classList.remove("is-dragover");
        if (e.dataTransfer?.files?.length) {
          appendFiles(e.dataTransfer.files);
        }
      });

      modeSel.addEventListener("change", renderPreview);
      startNumIn.addEventListener("input", renderPreview);
      autoCreateChk.addEventListener("change", renderPreview);

      fileIn.addEventListener("change", (e) => {
        const files = [...(e.target.files || [])];
        e.target.value = "";
        appendFiles(files);
      });

      batchCropBtn.addEventListener("click", async () => {
        if (isBusy || !pickedItems.length) return;
        const res = await openImageCropper(pickedItems[0].file, {
          ratio: 2 / 3,
          maxW: 760,
          maxH: 1140,
          quality: 0.85,
          returnMeta: true,
          title: `Cắt mẫu áp dụng cho cả ${pickedItems.length} ảnh`,
        });
        if (!res || !res.dataUrl) return;
        if (!res.cropMeta) {
          // Người dùng bấm "Dùng ảnh gốc" -> bỏ cắt toàn bộ
          pickedItems.forEach((it) => { it.croppedDataUrl = ""; });
          renderPreview();
          showToast("Đã đặt lại dùng ảnh gốc cho toàn bộ.");
          return;
        }
        isBusy = true;
        applyBtn.disabled = true;
        batchCropBtn.disabled = true;
        pickedItems[0].croppedDataUrl = res.dataUrl;
        for (let i = 1; i < pickedItems.length; i++) {
          if (isClosed) break;
          if (summaryBox.isConnected) summaryBox.textContent = `Đang cắt hàng loạt ${i + 1}/${pickedItems.length}...`;
          const cutUrl = await applyCropParamsToFile(pickedItems[i].file, res.cropMeta);
          if (isClosed) break;
          if (cutUrl) pickedItems[i].croppedDataUrl = cutUrl;
        }
        isBusy = false;
        if (isClosed) {
          revokeAllUrls();
          return;
        }
        batchCropBtn.disabled = false;
        SFX.success();
        renderPreview();
        showToast(`Đã cắt đồng loạt xong ${pickedItems.length} ảnh!`);
      });

      revBtn.addEventListener("click", () => {
        pickedItems.reverse();
        SFX.filter();
        renderPreview();
      });

      setModalDirtyGuard(() =>
        pickedItems.length ? `Đóng bảng sẽ bỏ ${pickedItems.length} ảnh đã chọn. Tiếp tục?` : ""
      );

      clearBtn.addEventListener("click", async () => {
        if (pickedItems.length && !(await appConfirm(`Xoá hết ${pickedItems.length} ảnh khỏi danh sách?`, { danger: true }))) return;
        revokeAllUrls();
        renderPreview();
      });

      body.querySelector("#baiBackBtn").addEventListener("click", async () => {
        if (pickedItems.length && !(await appConfirm(`Quay lại sẽ bỏ ${pickedItems.length} ảnh vừa chọn. Tiếp tục?`, { title: "Bỏ ảnh đã chọn?", danger: true }))) return;
        openSectionDetail(seriesId, sectionId);
      });

      applyBtn.addEventListener("click", async () => {
        if (isBusy || isClosed || !pickedItems.length) return;
        const plan = computePlan();
        const count = Math.min(pickedItems.length, plan.length);
        if (!count) {
          SFX.error();
          showToast("Không có tập nào khớp để gắn (hãy bật 'Tự tạo thêm tập mới' hoặc đổi chế độ).");
          return;
        }
        isBusy = true;
        applyBtn.disabled = true;
        const workItems = pickedItems.slice(0, count);
        pushUndo(`gắn ${count} ảnh vào "${sec.name}"`);

        const lastVol = sortedVols[sortedVols.length - 1];
        const last = { ...DEFAULT_STATE.lastEntry, ...(state.lastEntry || {}) };
        const defCp = lastVol ? Number(lastVol.coverPrice) || 0 : Number(last.coverPrice) || 35000;
        const defPp = lastVol
          ? Number(lastVol.paidPrice) || 0
          : Math.round(defCp * (1 - (Number(last.discount) || 0) / 100));

        sec.volumes = sec.volumes || [];
        let okCount = 0;

        for (let i = 0; i < count; i++) {
          if (isClosed) break;
          if (applyBtn.isConnected) applyBtn.textContent = `Đang nạp ${i + 1}/${count}...`;
          try {
            const item = workItems[i];
            const dataUrl = item.croppedDataUrl || (await compressImageFile(item.file, 760, 1140, 0.85));
            if (isClosed) break;
            const tgt = plan[i];
            if (tgt.existingVol) {
              tgt.existingVol.image = dataUrl;
            } else {
              sec.volumes.push({
                id: uid(),
                number: tgt.number,
                title: "",
                coverPrice: defCp,
                paidPrice: defPp,
                date: todayISO(),
                isLegacy: false,
                image: dataUrl,
                note: "",
                groupId: "",
                groupLabel: "",
              });
            }
            if (!s.cover && i === 0) s.cover = dataUrl;
            okCount++;
          } catch {}
        }

        isBusy = false;
        if (okCount > 0) {
          saveState();
          renderBooks();
          renderNews();
          renderSpending();
        }
        if (isClosed) {
          revokeAllUrls();
          return;
        }
        openSectionDetail(seriesId, sectionId);
        SFX.success();
        spawnCelebration(undefined, undefined, 18);
        showToast(`Đã gắn ${okCount} ảnh (nét căng · siêu nhẹ) vào "${sec.name}"!`, { undoable: true });
      });

      renderPreview();
    },
    () => {
      isClosed = true;
      if (!isBusy) revokeAllUrls();
    }
  );
}

// Lightbox xem ảnh to chung cho Tập & Quà
function openFormImgOverlay(imgSrc) {
  if (!imgSrc) return;
  const ov = document.createElement("div");
  ov.className = "form-img-overlay";
  ov.style.cssText = "position:fixed;inset:0;z-index:85;background:rgba(12,11,10,0.88);display:flex;align-items:center;justify-content:center;padding:16px;cursor:zoom-out;";
  ov.innerHTML = `<img src="${esc(imgSrc)}" style="max-width:100%;max-height:85dvh;object-fit:contain;border-radius:4px;box-shadow:0 12px 32px rgba(0,0,0,0.5);" />`;
  ov.addEventListener("click", () => ov.remove());
  document.body.appendChild(ov);
}

function openImageLightbox(imgSrc, caption, onBack = null, opts = null) {
  const canEdit = Boolean(opts && typeof opts.onReplace === "function");
  const editLabel = (opts && opts.editLabel) || "Sửa ảnh bìa";
  const cropRatio = opts && opts.ratio !== undefined ? opts.ratio : 2 / 3;
  const cropTitle = (opts && opts.cropTitle) || `Cắt ảnh — ${caption}`;

  const html = `
    <div class="img-zoom-wrap">
      <img id="lbZoomImg" src="${esc(imgSrc)}" alt="${esc(caption)}" />
      <div style="font-weight:600; font-size:13.5px;">${esc(caption)}</div>
      ${canEdit ? `<input type="file" id="lbPhotoInput" accept="image/*" style="display:none;" />` : ""}
      <div class="modal-actions" style="justify-content:${canEdit ? "space-between" : "flex-end"};">
        ${canEdit ? `<button type="button" class="btn btn-sm" id="lbEditImgBtn">${esc(editLabel)}</button>` : ""}
        <button type="button" class="btn btn-sm btn-primary" id="lbDoneBtn">${onBack ? "Quay lại" : "Đóng"}</button>
      </div>
    </div>`;
  openModal("Xem ảnh", html, (body) => {
    body.querySelector("#lbDoneBtn").addEventListener("click", () => {
      if (typeof onBack === "function") onBack();
      else closeModal();
    });
    if (canEdit) {
      const fileIn = body.querySelector("#lbPhotoInput");
      body.querySelector("#lbEditImgBtn").addEventListener("click", () => fileIn.click());
      fileIn.addEventListener("change", async (e) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (!file) return;
        const cropped = await openImageCropper(file, {
          ratio: cropRatio,
          maxW: 760,
          maxH: 1140,
          quality: 0.85,
          title: cropTitle,
        });
        if (!cropped) return;
        const nextSrc = await opts.onReplace(cropped);
        const imgEl = body.querySelector("#lbZoomImg");
        if (imgEl && imgEl.isConnected) {
          imgEl.src = nextSrc || cropped;
        }
      });
    }
  });
}
/* tusach-core-v47 */
