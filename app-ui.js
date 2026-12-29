/* =====================================================================
   FILE: app-ui.js
   NỘI DUNG: Hiệu ứng động, đổi theme/phong cách, Modal/Dialog, nén & cắt ảnh
   ===================================================================== */
"use strict";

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
    if (Number.isFinite(n) && n >= 0) nums.add(n);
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
  { id: "classic", label: "Ban đầu", group: "style", swatches: ["#FBF4E2", "#9C4E24", "#356352"] },
  { id: "glass", label: "Kính lõm", group: "style", swatches: ["#EAF4FF", "#7CC4FF", "#F5A8D0"] },
  { id: "emboss", label: "Dập nổi", group: "style", swatches: ["#F2E9DA", "#C59648", "#6B533E"] },
  { id: "manga", label: "Bóng cứng", group: "style", swatches: ["#FFFDF6", "#D94330", "#1E1A17"] },
  { id: "scifi", label: "Star Wars", group: "movie", swatches: ["#090B10", "#E8282E", "#38BDF8"] },
  { id: "wizard", label: "Harry Potter", group: "movie", swatches: ["#740001", "#1A472A", "#E6AE1E"] },
  { id: "lotr", label: "Lord of the Rings", group: "movie", swatches: ["#2C6E44", "#8BC2F5", "#E47A26"] },
  { id: "chiikawa", label: "Chiikawa", group: "movie", swatches: ["#F28CA3", "#F2C44E", "#7EC8F6"] },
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
const SURFACE_STATUS_COLORS = {
  classic: { light: "#FBF4E2", dark: "#141312", midnight: "#0E1521" },
  emboss: { light: "#F3EAD7", dark: "#181715", midnight: "#111A29" },
  manga: { light: "#F9EED7", dark: "#12110F", midnight: "#0B111C" },
  glass: { light: "#FAF2DF", dark: "#11100F", midnight: "#0B111C" },
  scifi: { light: "#EBF0F7", dark: "#0B0E14", midnight: "#060D1B", sand: "#EEDEC0" },
  wizard: { light: "#F5E4AC", dark: "#18080B", emerald: "#07160F", midnight: "#070E1E" },
  lotr: { light: "#EBE5D2", ice: "#EEF2F8", midnight: "#070E1B", dark: "#0F0A09" },
  chiikawa: { light: "#FFFBF2", sand: "#FDF6DF", ice: "#F2F9FF", dark: "#131926", midnight: "#0B1528" },
};
let _statusBarNudgeTimers = [];
function getStatusBarColorForTheme(surfaceId = null, themeId = null) {
  const sf = getUiSurfaceId(surfaceId || state?.uiSurface);
  const info = getThemeInfo(themeId || state?.theme, sf);
  const map = SURFACE_STATUS_COLORS[sf];
  return (map && map[info.id]) || info.bg || "#FBF4E2";
}
function _commitMetaThemeTag(barColor, triggerEdgeProbe = false) {
  const root = document.documentElement;
  root.style.backgroundColor = barColor;
  root.style.setProperty("--status-bar-bg", barColor);
  if (document.body) {
    document.body.style.backgroundColor = barColor;
  }
  if (document.head) {
    const oldMetas = [...document.head.querySelectorAll('meta[name="theme-color"]')];
    const fresh = document.createElement("meta");
    fresh.setAttribute("name", "theme-color");
    fresh.setAttribute("id", "metaThemeColor");
    fresh.setAttribute("content", barColor);
    document.head.appendChild(fresh);
    oldMetas.forEach((m) => m.remove());
  }
  // iOS 18+ WebKit PWA Edge-Probe: ép Safari/PWA lấy mẫu lại màu thanh trạng thái ngay lập tức
  if (triggerEdgeProbe && document.body) {
    const oldProbe = document.getElementById("iosStatusColorProbe");
    if (oldProbe) oldProbe.remove();
    const probe = document.createElement("div");
    probe.id = "iosStatusColorProbe";
    probe.setAttribute("aria-hidden", "true");
    probe.style.cssText = `position:fixed;top:0;left:0;right:0;height:1px;pointer-events:none;z-index:2147483647;background:${barColor};`;
    document.body.appendChild(probe);
    void probe.offsetHeight;
    requestAnimationFrame(() => {
      if (probe.isConnected) probe.remove();
    });
  }
}
function syncMetaThemeColor() {
  const sf = getUiSurfaceId();
  const info = getThemeInfo(state.theme, sf);
  const barColor = getStatusBarColorForTheme(sf, info.id);
  const root = document.documentElement;
  root.style.colorScheme = info.dark ? "dark" : "light";
  try {
    localStorage.setItem(
      "tusach_ui_boot",
      JSON.stringify({ sf, th: info.id, bg: barColor, dark: Boolean(info.dark) })
    );
  } catch {}
  _statusBarNudgeTimers.forEach((t) => clearTimeout(t));
  _statusBarNudgeTimers = [];
  _commitMetaThemeTag(barColor, true);
  // Đồng bộ lại sau frame sơn & sau khi hiệu ứng theme-wave kết thúc (chống kẹt màu theme cũ trên iOS PWA)
  if (typeof requestAnimationFrame === "function") {
    requestAnimationFrame(() => _commitMetaThemeTag(barColor, true));
  }
  _statusBarNudgeTimers.push(
    setTimeout(() => _commitMetaThemeTag(barColor, true), 120),
    setTimeout(() => _commitMetaThemeTag(barColor, true), 540)
  );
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
  if (appReady && typeof refreshWizardBountyBoardBg === "function") {
    refreshWizardBountyBoardBg();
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
  if (appReady && state.bookView === "shelf" && typeof renderBooks === "function") {
    renderBooks();
  }
  if (appReady && typeof refreshCabinetStaticBg === "function") {
    refreshCabinetStaticBg();
  }
  if (appReady && typeof refreshWizardBountyBoardBg === "function") {
    refreshWizardBountyBoardBg();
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
      try {
        if (mode === "prompt") resolve(window.prompt(message, defaultValue));
        else if (mode === "alert") { window.alert(message); resolve(true); }
        else resolve(window.confirm(message));
      } catch {
        resolve(mode === "prompt" ? null : mode === "alert");
      }
      return;
    }

    if (typeof _appDialogActiveClose === "function") {
      try { _appDialogActiveClose(); } catch {}
    }

    let settled = false;
    const onBtnPointerDown = (e) => {
      if (e && typeof e.preventDefault === "function") e.preventDefault();
    };
    const finish = (val) => {
      if (settled) return;
      settled = true;
      _appDialogActiveClose = null;
      bd.classList.remove("open");
      okBtn.removeEventListener("pointerdown", onBtnPointerDown);
      cancelBtn.removeEventListener("pointerdown", onBtnPointerDown);
      okBtn.removeEventListener("click", onOk);
      cancelBtn.removeEventListener("click", onCancel);
      bd.removeEventListener("click", onBackdropClick);
      document.removeEventListener("keydown", onKey, true);
      resolve(val);
    };

    const onOk = (e) => {
      if (e && typeof e.stopPropagation === "function") e.stopPropagation();
      try { if (performance.now() - lastSfxAt >= 110) SFX.tap(); } catch {}
      if (mode === "prompt") finish(inpEl.value);
      else finish(true);
    };
    const onCancel = (e) => {
      if (e && typeof e.stopPropagation === "function") e.stopPropagation();
      try { if (performance.now() - lastSfxAt >= 110) SFX.close(); } catch {}
      if (mode === "prompt") finish(null);
      else finish(false);
    };
    const onBackdropClick = (e) => {
      if (e.target === bd) onCancel(e);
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

    try {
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

      _appDialogActiveClose = onCancel;
      okBtn.addEventListener("pointerdown", onBtnPointerDown);
      cancelBtn.addEventListener("pointerdown", onBtnPointerDown);
      okBtn.addEventListener("click", onOk);
      cancelBtn.addEventListener("click", onCancel);
      bd.addEventListener("click", onBackdropClick);
      document.addEventListener("keydown", onKey, true);

      bd.classList.add("open");
      try { SFX.open(); } catch {}
      if (mode === "prompt") {
        setTimeout(() => {
          try {
            inpEl.focus();
            inpEl.select();
          } catch {}
        }, 40);
      }
    } catch {
      finish(mode === "prompt" ? null : mode === "alert");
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
let _modalCloseConfirming = false;
async function requestCloseModal(e) {
  if (e && typeof e.preventDefault === "function") {
    e.preventDefault();
    e.stopPropagation();
  }
  if (!modalBackdrop || !modalBackdrop.classList.contains("open") || modalBackdrop.classList.contains("closing")) return;
  if (_modalCloseConfirming) return;
  _modalCloseConfirming = true;
  try {
    const ae = document.activeElement;
    if (ae && modalBackdrop.contains(ae) && typeof ae.blur === "function") {
      try { ae.blur(); } catch {}
    }
    const ok = await checkModalDiscardConfirmed();
    if (!ok) return;
    closeModal();
  } finally {
    _modalCloseConfirming = false;
  }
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
    setTimeout(() => { _modalPopIgnore = false; }, 400);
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
  _modalCloseConfirming = false;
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
  _modalCloseConfirming = false;
  modalDirty = false;
  modalDirtyGuardFn = null;
  lastModalCloseAt = performance.now();
  const ae = document.activeElement;
  if (ae && modalBackdrop && modalBackdrop.contains(ae) && typeof ae.blur === "function") {
    try { ae.blur(); } catch {}
  }
  document.body.classList.remove("kb-open");
  if (!(opts && opts.fromPopstate)) _popModalHistoryIfNeeded();
  if (!(opts && opts.silent) && modalBackdrop.classList.contains("open") && !modalBackdrop.classList.contains("closing")) {
    try { SFX.close(); } catch {}
  }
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
    try { if (typeof ensureCatLoop === "function") ensureCatLoop(); } catch {}
    try { if (typeof ensureBudgetCatLoop === "function") ensureBudgetCatLoop(); } catch {}
    try { if (typeof ensureHunterCatLoop === "function") ensureHunterCatLoop(); } catch {}
    try { if (typeof resumeCabinetOrbitIfVisible === "function") resumeCabinetOrbitIfVisible(); } catch {}
    try { if (typeof resumeSearchMagnifierCat === "function") resumeSearchMagnifierCat(); } catch {}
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
const modalCloseBtnEl = document.getElementById("modalCloseBtn");
if (modalCloseBtnEl) {
  let _closeBtnDownAt = 0;
  let _closeBtnHandledAt = 0;
  // Chặn iOS Safari đóng bàn phím làm tụt modal khiến mất sự kiện click khi chạm nút Đóng
  modalCloseBtnEl.addEventListener("pointerdown", (e) => {
    _closeBtnDownAt = performance.now();
    if (e && typeof e.preventDefault === "function") e.preventDefault();
  });
  modalCloseBtnEl.addEventListener("pointerup", (e) => {
    if (performance.now() - _closeBtnDownAt > 1200) return;
    _closeBtnHandledAt = performance.now();
    requestCloseModal(e);
  });
  modalCloseBtnEl.addEventListener("click", (e) => {
    if (performance.now() - _closeBtnHandledAt < 450) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    requestCloseModal(e);
  });
}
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
    // Giữ nút Huỷ / Đóng không bị mất click khi bàn phím iOS thu gọn
    const cancelHit = e.target && e.target.closest ? e.target.closest("#modalCloseBtn, #cancelPinBtn, #qiCancel") : null;
    if (cancelHit) e.preventDefault();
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
  const hdrSumEl = document.getElementById("headerSummary");
  if (hdrSumEl) hdrSumEl.textContent = `${seriesCount} bộ · ${volCount} tập`;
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
        const keepAlpha = !forceJpeg && canEncodeWebpCanvas() && /^image\/(?:png|webp)$/i.test(file.type || "");
        if (!keepAlpha) {
          ctx.fillStyle = "#FFFFFF";
          ctx.fillRect(0, 0, w, h);
        }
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
          const btn = e.target && e.target.closest ? e.target.closest("[data-cratio]") : null;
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
          const keepAlphaCrop = canEncodeWebpCanvas() && /^image\/(?:png|webp)$/i.test(file.type || "");
          if (!keepAlphaCrop) {
            octx.fillStyle = "#FFFFFF";
            octx.fillRect(0, 0, outCanvas.width, outCanvas.height);
          }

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
        const keepAlphaBatch = canEncodeWebpCanvas() && /^image\/(?:png|webp)$/i.test(file.type || "");
        if (!keepAlphaBatch) {
          octx.fillStyle = "#FFFFFF";
          octx.fillRect(0, 0, outCanvas.width, outCanvas.height);
        }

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
  if (!Number.isFinite(count) || count <= 0) return [];
  const cleanTotal = Math.max(0, Math.round(Number(total) || 0));
  const base = Math.floor(cleanTotal / count);
  const rem = cleanTotal - base * count;
  return Array.from({ length: count }, (_, idx) => base + (idx < rem ? 1 : 0));
}
function addBatchVolumesToSection(section, { from, to, priceMode, coverInput, paidInput, discount, date, isLegacy = false, dateCustom = false, memoryTag = "", image, note }) {
  const f = Math.round(Number(from));
  const t = Math.round(Number(to));
  const count = t - f + 1;
  if (!Number.isFinite(f) || !Number.isFinite(t) || count <= 0) return 0;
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
