/* nori.js — Hệ sinh thái Mèo Nori & Nhân vật Chiikawa (Tủ sách, Gác két, Săn kèo, Kính lúp) */
"use strict";

/* ===== nori.js ===== */

// ============================
// MÈO BÉO NORI v3 (CHÂN TRƯỚC / CHÂN SAU RÕ RÀNG · ĐẦU SẠCH ĐỐM · KHUNG GỌN · NỐI CẢM XÚC SỰ KIỆN)
// - Ngồi: 2 chân trước tròn hơi dài đặt phía trước + thân bánh bao mũm mĩm (hết kiểu 4 chân bạch tuộc!)
// - Chạy/Đi: tách rõ cặp chân trước & cặp chân sau có khoảng hở bụng ở giữa, chạy lăn tăn siêu mượt
// - Nối cảm xúc: thêm sách -> ăn mừng tung tim; vượt hạn mức -> dỗi đổ mồ hôi; khuya 23h-5h -> đội mũ ngủ; giữ tay -> xoa đầu lim dim!
// ============================
const catStage = document.getElementById("bookGroupStage");
const catCanvas = document.getElementById("catCanvas");
const catHitBox = document.getElementById("catHitBox");
const bookGroupSwitchEl = document.getElementById("bookGroupSwitch");

const CAT_COLORS = {
  blue: {
    id: "blue",
    label: "Xanh biển",
    body: "#59CBF0",
    belly: "#FFFFFF",
    ink: "#363740",
    inkDark: "#24252C",
    eye: "#2C2D35",
    eyeShine: "#FFFFFF",
    mouthLine: "#2C2D35",
    pink: "#FF7B89",
    cheek: "#FF9AA6",
    isBlack: false,
  },
  yellow: {
    id: "yellow",
    label: "Vàng",
    body: "#FFD15C",
    belly: "#FFF9E8",
    ink: "#3D3226",
    inkDark: "#2C231A",
    eye: "#2F251B",
    eyeShine: "#FFFFFF",
    mouthLine: "#2F251B",
    pink: "#FF7E82",
    cheek: "#FF9B8C",
    isBlack: false,
  },
  gray: {
    id: "gray",
    label: "Xám",
    body: "#A6B0BC",
    belly: "#F4F6F9",
    ink: "#343842",
    inkDark: "#242730",
    eye: "#282B33",
    eyeShine: "#FFFFFF",
    mouthLine: "#282B33",
    pink: "#FF8292",
    cheek: "#FFA1AD",
    isBlack: false,
  },
  white: {
    id: "white",
    label: "Trắng",
    body: "#FAF8F3",
    belly: "#FFFFFF",
    ink: "#3E3C44",
    inkDark: "#2D2B33",
    eye: "#2E2C34",
    eyeShine: "#FFFFFF",
    mouthLine: "#2E2C34",
    pink: "#FF7F8E",
    cheek: "#FFA3B0",
    isBlack: false,
  },
  black: {
    id: "black",
    label: "Đen",
    body: "#323540",
    belly: "#535869",
    ink: "#17181E",
    inkDark: "#6A7082",
    eye: "#FFFDF7",
    eyeShine: "#FFFFFF",
    mouthLine: "#F5F0E6",
    pink: "#FF7E8E",
    cheek: "#FF8B9B",
    isBlack: true,
  },
};

const CAT_COLOR_LIST = [
  CAT_COLORS.blue,
  CAT_COLORS.yellow,
  CAT_COLORS.gray,
  CAT_COLORS.white,
  CAT_COLORS.black,
];

function getNoriColorKey() {
  const raw = state.catCoat || "blue";
  if (CAT_COLORS[raw]) return raw;
  if (raw === "ginger") return "yellow";
  if (raw === "tabby") return "gray";
  if (raw === "cream") return "white";
  return "blue";
}

let _lateNightCacheAt = 0;
let _lateNightCacheVal = false;
function isLateNightHour() {
  if (typeof state !== "undefined" && state && state.catNoSleep === true) return false;
  const nowMs = Date.now();
  if (nowMs - _lateNightCacheAt > 30000) {
    _lateNightCacheAt = nowMs;
    const hr = new Date(nowMs).getHours();
    _lateNightCacheVal = hr >= 23 || hr < 5;
  }
  return _lateNightCacheVal;
}

let _budgetOverCache = { ym: "", rev: -1, limit: -1, val: false };
function isOverMonthlyBudget() {
  const now = new Date();
  const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const limit = getMonthlyBudgetLimit();
  if (_budgetOverCache.rev === stateRevision && _budgetOverCache.ym === ym && _budgetOverCache.limit === limit) {
    return _budgetOverCache.val;
  }
  let spent = 0;
  const seriesList = state.series || [];
  for (let i = 0; i < seriesList.length; i++) {
    const secs = seriesList[i].sections || [];
    for (let j = 0; j < secs.length; j++) {
      const vols = secs[j].volumes || [];
      for (let k = 0; k < vols.length; k++) {
        const v = vols[k];
        if (!v.isLegacy && (v.date || "").slice(0, 7) === ym) spent += Number(v.paidPrice) || 0;
      }
    }
  }
  const groups = state.giftGroups || [];
  for (let i = 0; i < groups.length; i++) {
    const gifts = groups[i].gifts || [];
    for (let j = 0; j < gifts.length; j++) {
      const m = gifts[j];
      if (!m.isLegacy && (m.date || "").slice(0, 7) === ym) spent += Number(m.price) || 0;
    }
  }
  const val = spent > limit;
  _budgetOverCache = { ym, rev: stateRevision, limit, val };
  return val;
}

const NORI_IDLE_EXPRS = ["sparkle", "question", "blep", "happy", "love", "happy", "chew", "bellyup", "bellyup"];

const nori = {
  w: 340,
  h: 41,
  dpr: 1,
  x: 60,
  targetX: 60,
  activeGroup: "all",
  dir: 1,
  faceDir: 0,
  vx: 0,
  gait: 0,
  state: "idle",       // "idle" | "walk" | "run" | "tired" | "sleep"
  stamina: 100,
  tiredTimer: 0,
  idleTimer: 0,
  switchTimes: [],
  lastSwitchAt: 0,

  // Sticker expression & event reaction
  expr: "none",
  ckWandMood: "happy",        // "none" | "sparkle" | "question" | "blep" | "pout" | "gasp" | "love" | "happy" | "chew" | "pet"
  exprTimer: 0,
  exprCooldown: 1.5,
  lastExpr: "",
  pendingEvent: "",    // queued reaction when user returns to Tủ sách
  isPetting: false,
  petPressTimer: null,
  petHoldActive: false,

  // Smooth blend weights
  runMix: 0,
  sleepMix: 0,
  tiredMix: 0,
  moveMix: 0,
  bellyMix: 0,
  squash: 0,
  squashV: 0,
  hopY: 0,
  hopV: 0,
  tilt: 0,
  wobble: 0,

  // Micro-animation timers
  clock: 0,
  blinkTimer: 2.1,
  blinkDur: 0,
  dustCD: 0,
  sweatCD: 0,
  zzzCD: 0,
  fxCD: 0,
  gearDrop: { mix: 0, dir: 1, bounceT: 0, returning: false },
  particles: [],
};

let _groupCenterCache = new Map();
let _groupCenterCacheW = 0;

function rebuildGroupCenterCache() {
  _groupCenterCache.clear();
  if (!bookGroupSwitchEl) return;
  const btns = bookGroupSwitchEl.querySelectorAll("button[data-group]");
  const w = nori.w || bookGroupSwitchEl.clientWidth || 340;
  _groupCenterCacheW = w;
  for (let i = 0; i < btns.length; i++) {
    const b = btns[i];
    const g = b.dataset.group;
    const key = g === "all" ? "all" : normVN(g);
    const cx = b.offsetWidth > 0 ? b.offsetLeft + b.offsetWidth * 0.5 : ((i + 0.5) / Math.max(1, btns.length)) * w;
    _groupCenterCache.set(key, cx);
  }
}

function getGroupCenterX(groupName) {
  const w = nori.w || 340;
  const targetKey = groupName === "all" ? "all" : normVN(groupName);
  if (_groupCenterCache.size > 0 && _groupCenterCacheW === w && _groupCenterCache.has(targetKey)) {
    return _groupCenterCache.get(targetKey);
  }
  if (bookGroupSwitchEl) {
    rebuildGroupCenterCache();
    if (_groupCenterCache.has(targetKey)) return _groupCenterCache.get(targetKey);
    const firstVal = _groupCenterCache.values().next().value;
    if (typeof firstVal === "number") return firstVal;
  }
  const totalCols = (typeof getBookCategories === "function" ? getBookCategories().length : 3) + 1;
  return (0.5 / Math.max(1, totalCols)) * w;
}

function applyCatVisibility() {
  const on = state.catEnabled !== false;
  if (catStage) {
    catStage.classList.toggle("no-cat", !on);
    if (on) {
      resizeCatCanvas();
      nori.targetX = getGroupCenterX(nori.activeGroup);
      if (nori.state === "idle" || nori.state === "sleep") {
        nori.x = nori.targetX;
      }
    }
  }
  const budgetTrack = document.getElementById("budgetStageTrack");
  if (budgetTrack) budgetTrack.classList.toggle("no-cat", !on);
  const budgetWrap = document.getElementById("budgetCatWrap");
  if (budgetWrap) budgetWrap.style.display = on ? "block" : "none";
  const hunterStage = document.getElementById("hunterCatStage");
  if (hunterStage) hunterStage.style.paddingTop = on ? (isChiikawaSurface() ? "39px" : "34px") : "0";
  const hunterCvs = document.getElementById("hunterCatCanvas");
  if (hunterCvs) hunterCvs.style.display = on ? "block" : "none";
  const cabHit = document.getElementById("cabinetCatHit");
  if (cabHit) cabHit.style.display = on ? "" : "none";
  const cabFrame = document.getElementById("giftCabinetFrame");
  if (cabFrame) cabFrame.classList.toggle("no-cat", !on);
  const cabHint = document.getElementById("cabinetStateHint");
  if (cabHint) {
    const isOpenNow = Boolean(cabFrame && cabFrame.classList.contains("is-open"));
    cabHint.textContent = isOpenNow
      ? (on ? "Vuốt để xoay quả cầu 3D · Chạm Nori để đóng" : "Vuốt giữa để xoay 3D · Kéo mép cửa vào trong để đóng")
      : (on ? "Tủ đang đóng · Chạm kính hoặc Nori để mở" : "Tủ đang đóng · Kéo cửa ra hoặc chạm vào tủ để mở");
  }
  if (!on && typeof stopModalCelebrateCat === "function") stopModalCelebrateCat();
  if (on) {
    if (typeof ensureCatLoop === "function") ensureCatLoop();
    if (typeof ensureBudgetCatLoop === "function") ensureBudgetCatLoop();
    if (typeof ensureHunterCatLoop === "function") ensureHunterCatLoop();
  } else {
    if (typeof stopCatLoop === "function") stopCatLoop();
  }
}

function resizeCatCanvas() {
  if (!catCanvas || !catStage) return;
  const booksView = document.getElementById("view-books");
  if (booksView && !booksView.classList.contains("active")) return;
  const rect = (bookGroupSwitchEl || catStage).getBoundingClientRect();
  const nextW = Math.round(rect.width);
  if (nextW < 40) return;
  const nextH = 41;
  const nextDpr = typeof getAppRenderDpr === "function" ? getAppRenderDpr(3) : Math.min(window.devicePixelRatio || 1, 2);
  const pxW = Math.round(nextW * nextDpr);
  const pxH = Math.round(nextH * nextDpr);
  if (catCanvas.width === pxW && catCanvas.height === pxH && nori.w === nextW && nori.dpr === nextDpr) {
    return;
  }
  const prevW = nori.w || nextW;
  nori.w = nextW;
  nori.h = nextH;
  nori.dpr = nextDpr;
  catCanvas.width = pxW;
  catCanvas.height = pxH;
  rebuildGroupCenterCache();
  nori.targetX = getGroupCenterX(nori.activeGroup);
  if (prevW > 40) {
    nori.x = Math.max(22, Math.min(nori.w - 22, (nori.x / prevW) * nori.w));
  } else {
    nori.x = nori.targetX;
  }
}

function spawnNoriParticle(kind, x, y, extra = {}) {
  if (nori.particles.length > 26) nori.particles.shift();
  nori.particles.push({
    kind,
    x,
    y,
    vx: extra.vx || 0,
    vy: extra.vy || 0,
    age: 0,
    life: extra.life || 0.85,
    size: extra.size || 4.2,
    text: extra.text || "",
    color: extra.color || "",
  });
}

const CHIIKAWA_IDLE_EXPRS = ["happy", "love", "softSmile", "brightSmile", "sparkle", "dance", "brave", "read", "chew", "question", "blep", "shy", "gasp", "grimace", "bellyup"];
function pickRandomNoriExpr() {
  const src = typeof isChiikawaSurface === "function" && isChiikawaSurface() ? CHIIKAWA_IDLE_EXPRS : NORI_IDLE_EXPRS;
  const pool = src.filter((e) => e !== nori.lastExpr);
  return pool[Math.floor(Math.random() * pool.length)] || "love";
}

function triggerNoriExpression(kind = "", duration = 1.9, withHop = false) {
  const chosen = kind || pickRandomNoriExpr();
  nori.expr = chosen;
  nori.lastExpr = chosen;
  nori.exprTimer = duration;
  nori.fxCD = 0.05;
  if (withHop) {
    nori.hopV = -114;
    nori.squashV = 5.2;
  } else {
    nori.squashV = chosen === "pout" || chosen === "gasp" ? -3.0 : 2.5;
  }

  if (chosen === "love") {
    spawnNoriParticle("heart", nori.x, 9, { vx: 0, vy: -16, life: 0.9, size: 5.0 });
  } else if (chosen === "sparkle") {
    spawnNoriParticle("star", nori.x - 15, 11, { vx: -6, vy: -12, life: 0.85, size: 4.0 });
    spawnNoriParticle("star", nori.x + 15, 10, { vx: 6, vy: -14, life: 0.9, size: 4.5 });
  } else if (chosen === "happy" || chosen === "dance") {
    spawnNoriParticle("note", nori.x + 14, 12, { vx: 7, vy: -14, life: 0.95, text: "♪", color: "#FF7B89" });
    if (chosen === "dance") {
      nori.exprTimer = Math.max(duration, 2.6);
      spawnNoriParticle("note", nori.x - 14, 13, { vx: -7, vy: -13, life: 0.9, text: "♪", color: "#7AA8C6" });
    }
  } else if (chosen === "cry" || chosen === "waterfall" || chosen === "scared") {
    nori.exprTimer = Math.max(duration, 2.4);
    spawnNoriParticle("sweat", nori.x + 12, 15, { vx: 12, vy: -22, life: 0.65, size: 2.5 });
  } else if (chosen === "grimace") {
    nori.exprTimer = Math.max(duration, 2.0);
    spawnNoriParticle("sweat", nori.x - 12, 14, { vx: -10, vy: -18, life: 0.65, size: 2.4 });
  } else if (chosen === "softSmile" || chosen === "brightSmile") {
    nori.exprTimer = Math.max(duration, 2.2);
    spawnNoriParticle("note", nori.x + 13, 12, { vx: 6, vy: -13, life: 0.9, text: "♪", color: "#F28CA3" });
  } else if (chosen === "brave") {
    const _rW = Math.random();
    nori.ckWandMood = _rW < 0.12 ? "scared" : _rW < 0.56 ? "brave" : "happy";
    nori.exprTimer = Math.max(duration, 2.4);
    if (nori.ckWandMood === "happy") {
      nori.hopV = -74;
      nori.squashV = 3.6;
      spawnNoriParticle("star", nori.x + 13, 10, { vx: 6, vy: -14, life: 0.85, size: 4.2 });
    } else if (nori.ckWandMood === "brave") {
      nori.hopV = -46;
      nori.squashV = 2.4;
      spawnNoriParticle("star", nori.x + 12, 10, { vx: 5, vy: -12, life: 0.8, size: 3.6 });
    } else {
      nori.hopV = -28;
      nori.squashV = -1.4;
      spawnNoriParticle("sweat", nori.x - 12, 11, { vx: -7, vy: -11, life: 0.85, size: 3.2 });
    }
  } else if (chosen === "shy") {
    nori.exprTimer = Math.max(duration, 2.2);
    spawnNoriParticle("heart", nori.x + 11, 11, { vx: 5, vy: -12, life: 0.85, size: 3.8 });
  } else if (chosen === "read") {
    nori.exprTimer = Math.max(duration, 3.2);
    spawnNoriParticle("note", nori.x + 12, 12, { vx: 5, vy: -11, life: 0.85, text: "♪", color: "#F28CA3" });
  } else if (chosen === "gasp") {
    spawnNoriParticle("exclaim", nori.x, 9, { vx: 0, vy: -8, life: 0.8, text: "?!", color: "#FF6874" });
  } else if (chosen === "pout") {
    spawnNoriParticle("sweat", nori.x + 13, 14, { vx: 16, vy: -26, life: 0.65, size: 2.7 });
  } else if (chosen === "bellyup") {
    // Nằm ngửa ra làm nũng: lật người nhảy nhẹ + tung tim & sao lấp lánh
    nori.exprTimer = Math.max(duration, 3.2);
    if (!withHop) {
      nori.hopV = -74;
      nori.squashV = 3.8;
    }
    spawnNoriParticle("heart", nori.x - 10, 12, { vx: -7, vy: -15, life: 0.95, size: 4.4 });
    spawnNoriParticle("heart", nori.x + 10, 10, { vx: 7, vy: -17, life: 1.0, size: 4.8 });
    spawnNoriParticle("star", nori.x, 8, { vx: 0, vy: -13, life: 0.85, size: 3.8 });
  }
}

// Nối cảm xúc Nori với sự kiện thật của app!
function notifyNoriEvent(evName) {
  if (state.catEnabled === false) return;
  if (nori.state === "sleep") nori.state = "idle";
  nori.idleTimer = 0;
  if (evName === "added") {
    const over = isOverMonthlyBudget();
    if (over && Math.random() < 0.25) {
      triggerNoriExpression("pout", 1.8, false);
    } else {
      const celebrate = Math.random() < 0.55 ? "love" : "happy";
      triggerNoriExpression(celebrate, 2.2, true);
      spawnNoriParticle("star", nori.x - 14, 11, { vx: -10, vy: -16, life: 0.85, size: 4.2 });
      spawnNoriParticle("heart", nori.x + 14, 10, { vx: 10, vy: -18, life: 0.95, size: 4.8 });
      setTimeout(() => SFX.catMeow("happy", isChiikawaSurface() ? "chiikawa" : ""), 180);
    }
  } else if (evName === "deleted") {
    triggerNoriExpression(isChiikawaSurface() ? "cry" : "pout", 2.0, false);
    setTimeout(() => SFX.catMeow("pout", isChiikawaSurface() ? "chiikawa" : ""), 160);
  }
}

function checkNoriBudgetMood() {
  if (state.catEnabled === false) return;
  if (isOverMonthlyBudget() && nori.state === "idle" && nori.expr === "none" && Math.random() < 0.15) {
    triggerNoriExpression("question", 1.8, false);
  }
}

function onNoriTabSwitch(groupName) {
  if (state.catEnabled === false) return;
  // Reset lastCatFrame = 0 để frame đầu tiên của rAF luôn bước chuẩn 16ms, không bị lệch đồng hồ performance.now() vs rAF ts!
  lastCatFrame = 0;
  lastCatDraw = 0;
  const wasMoving = nori.state === "walk" || nori.state === "run";
  const now = performance.now();
  const prevAt = nori.lastSwitchAt;
  const prevGroup = nori.activeGroup;
  nori.activeGroup = groupName;
  nori.targetX = getGroupCenterX(groupName);
  nori.idleTimer = 0;

  nori.switchTimes.push(now);
  while (nori.switchTimes.length && now - nori.switchTimes[0] > 2600) {
    nori.switchTimes.shift();
  }
  nori.lastSwitchAt = now;

  if (nori.state === "tired") {
    nori.wobble = 1.0;
    nori.squashV = -4.0;
    spawnNoriParticle("sweat", nori.x + nori.dir * 12, 16, {
      vx: nori.dir * 24,
      vy: -32,
      life: 0.62,
      size: 2.8,
    });
    SFX.catTired();
    return;
  }

  if (nori.expr === "bellyup" || nori.bellyMix > 0.01) {
    nori.expr = "none";
    nori.exprTimer = 0;
    nori.bellyMix = 0;
  }

  const wokeFromSleep = nori.state === "sleep";
  if (wokeFromSleep) {
    nori.hopV = -108;
    nori.squashV = 4.8;
    nori.expr = "gasp";
    nori.exprTimer = 0.55;
    SFX.catMeow("sleepy");
  }

  if (prevGroup === groupName && Math.abs(nori.x - nori.targetX) < 6) {
    nori.state = "idle";
    triggerNoriExpression("", 1.85, true);
    if (!wokeFromSleep) SFX.catMeow("normal");
    return;
  }

  const gap = prevAt ? now - prevAt : 9999;
  const recentCount = nori.switchTimes.length;
  const isFast = (gap < 430 && recentCount >= 2) || recentCount >= 3;

  if (nori.targetX !== nori.x) {
    nori.dir = nori.targetX > nori.x ? 1 : -1;
  }

  nori.expr = "none";
  nori.exprTimer = 0;
  nori.exprCooldown = 1.3 + Math.random() * 1.0;

  if (isFast) {
    nori.state = "run";
    nori.squashV = 3.6;
    nori.stamina = Math.max(0, nori.stamina - 15.5);
    spawnNoriParticle("dust", nori.x - nori.dir * 14, 36, {
      vx: -nori.dir * 24,
      vy: -9,
      life: 0.4,
      size: 3.1,
    });
    if (nori.stamina <= 0) {
      nori.state = "tired";
      nori.tiredTimer = 3.6;
      nori.wobble = 1.0;
      nori.squashV = -5.6;
      SFX.catTired(isChiikawaSurface() ? "chiikawa" : "");
      spawnNoriParticle("sweat", nori.x + nori.dir * 12, 16, {
        vx: nori.dir * 22,
        vy: -34,
        life: 0.68,
        size: 2.9,
      });
    }
  } else {
    nori.state = "walk";
    nori.squashV = 2.0;
  }
  if (nori.state === "walk" || nori.state === "run") {
    const stageW = Math.max(320, nori.w || 340);
    const kickSpd = nori.state === "run" ? Math.max(260, stageW * 0.54) : Math.max(175, stageW * 0.38);
    if (!wasMoving) {
      nori.gait = 0.45;
      nori.vx = nori.dir * kickSpd;
      nori.moveMix = Math.max(nori.moveMix, 0.38);
    } else if (nori.vx * nori.dir < kickSpd * 0.5) {
      nori.vx = nori.dir * kickSpd;
    }
  }
  if (typeof ensureCatLoop === "function") ensureCatLoop();
}

// Chạm nhanh -> nhảy làm biểu cảm + kêu "mew~" | Giữ tay (>260ms) -> xoa đầu "prrr-mew~" thả tim liên tục!
if (catHitBox) {
  let catPointerActive = false;
  let activePointerId = null;

  const stopPetting = (wasCancel = false) => {
    if (!catPointerActive && !nori.petPressTimer && !nori.petHoldActive) return;
    catPointerActive = false;
    activePointerId = null;
    clearTimeout(nori.petPressTimer);
    nori.petPressTimer = null;
    if (nori.petHoldActive) {
      nori.petHoldActive = false;
      nori.isPetting = false;
      // Xoa đầu xong khoái quá lăn ngửa ra làm nũng!
      triggerNoriExpression("bellyup", 3.4, false);
      SFX.catPurr(0.34, "chiikawa");
      return;
    }
    if (wasCancel || state.catEnabled === false) return;
    // Chạm nhanh — luôn kêu rõ ràng kể cả chạm liên tiếp
    if (nori.state === "tired") {
      nori.wobble = 1.0;
      spawnNoriParticle("sweat", nori.x + 11, 16, { vx: 20, vy: -30, life: 0.58, size: 2.8 });
      SFX.catTired("chiikawa");
      return;
    }
    const wasAsleep = nori.state === "sleep";
    nori.idleTimer = 0;
    if (wasAsleep) nori.state = "idle";
    if (nori.expr === "bellyup") {
      // Chạm bụng lúc đang nằm ngửa -> quẫy chân thích thú kêu "prrr-mew~" bắn tim!
      SFX.catPurr(0.36, "chiikawa");
      nori.exprTimer = 3.2;
      nori.squashV = 4.2;
      spawnNoriParticle("heart", nori.x - 11, 11, { vx: -10, vy: -18, life: 0.9, size: 4.8 });
      spawnNoriParticle("heart", nori.x + 11, 11, { vx: 10, vy: -18, life: 0.9, size: 4.8 });
      spawnNoriParticle("star", nori.x, 8, { vx: 0, vy: -15, life: 0.85, size: 4.2 });
    } else {
      SFX.catMeow(wasAsleep ? "sleepy" : (nori.expr === "cry" || nori.expr === "dance" || nori.expr === "brave" || nori.expr === "happy" ? nori.expr : "normal"), isLotrSurface() ? getLotrCharForSlot("main") : "chiikawa");
      triggerNoriExpression("", 2.2, true);
    }
  };

  let _noriPurrInterval = null;
  const onNoriWinUp = (e) => {
    if (activePointerId !== null && e.pointerId !== activePointerId) return;
    window.removeEventListener("pointerup", onNoriWinUp);
    window.removeEventListener("pointercancel", onNoriWinCancel);
    clearInterval(_noriPurrInterval);
    _noriPurrInterval = null;
    stopPetting(false);
  };
  const onNoriWinCancel = (e) => {
    if (activePointerId !== null && e.pointerId !== activePointerId) return;
    window.removeEventListener("pointerup", onNoriWinUp);
    window.removeEventListener("pointercancel", onNoriWinCancel);
    clearInterval(_noriPurrInterval);
    _noriPurrInterval = null;
    stopPetting(true);
  };
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) return;
    if (_noriPurrInterval !== null || catPointerActive || nori.isPetting) {
      window.removeEventListener("pointerup", onNoriWinUp);
      window.removeEventListener("pointercancel", onNoriWinCancel);
      clearInterval(_noriPurrInterval);
      _noriPurrInterval = null;
      stopPetting(true);
    }
  });

  catHitBox.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (state.catEnabled === false || catPointerActive) return;
    catPointerActive = true;
    activePointerId = e.pointerId;
    try { catHitBox.setPointerCapture(e.pointerId); } catch {}
    window.addEventListener("pointerup", onNoriWinUp);
    window.addEventListener("pointercancel", onNoriWinCancel);
    ensureAudioCtx();
    nori.petHoldActive = false;
    clearTimeout(nori.petPressTimer);
    nori.petPressTimer = setTimeout(() => {
      if (!catPointerActive) return;
      nori.petHoldActive = true;
      nori.isPetting = true;
      nori.idleTimer = 0;
      if (nori.state === "sleep") nori.state = "idle";
      nori.expr = "pet";
      nori.exprTimer = 99;
      nori.squashV = -2.4;
      SFX.catPurr(0.65);
      clearInterval(_noriPurrInterval);
      _noriPurrInterval = setInterval(() => {
        if (nori.isPetting) SFX.catPurr(0.62);
      }, 640);
      spawnNoriParticle("heart", nori.x, 9, { vx: 0, vy: -15, life: 0.9, size: 4.8 });
    }, 240);
  });
}

function updateNoriPhysics(dt) {
  nori.clock += dt;
  const smooth = (cur, target, speed) => cur + (target - cur) * (1 - Math.exp(-speed * dt));

  // Nháy mắt tự nhiên
  if (nori.blinkDur > 0) {
    nori.blinkDur = Math.max(0, nori.blinkDur - dt);
  } else {
    nori.blinkTimer -= dt;
    if (nori.blinkTimer <= 0) {
      nori.blinkDur = 0.125;
      nori.blinkTimer = 2.0 + Math.random() * 2.5;
    }
  }

  nori.wobble = Math.max(0, nori.wobble - dt * 3.8);

  // Lò xo mochi siêu mượt
  const aSq = -175 * nori.squash - 13.5 * nori.squashV;
  nori.squashV += aSq * dt;
  nori.squash += nori.squashV * dt;
  nori.squash = Math.max(-0.34, Math.min(0.34, nori.squash));

  // Nhảy & tiếp đất mềm
  if (nori.hopY < 0 || nori.hopV !== 0) {
    nori.hopY += nori.hopV * dt;
    nori.hopV += 640 * dt;
    if (nori.hopY >= 0) {
      nori.hopY = 0;
      if (Math.abs(nori.hopV) > 40) nori.squashV = -4.8;
      nori.hopV = 0;
    }
  }

  const now = performance.now();
  while (nori.switchTimes.length && now - nori.switchTimes[0] > 2600) {
    nori.switchTimes.shift();
  }

  const dx = nori.targetX - nori.x;
  const dist = Math.abs(dx);
  const lateNight = isLateNightHour();
  const sleepDelay = 4.2; // Chỉ đi ngủ sau 23h (23:00–05:00)

  if (nori.isPetting) {
    nori.idleTimer = 0;
    nori.fxCD -= dt;
    if (nori.fxCD <= 0) {
      nori.fxCD = 0.34;
      spawnNoriParticle("heart", nori.x + (Math.random() - 0.5) * 20, 10, {
        vx: (Math.random() - 0.5) * 12,
        vy: -16,
        life: 0.85,
        size: 4.5,
      });
    }
  } else if (nori.state === "tired") {
    nori.vx = smooth(nori.vx, 0, 10);
    nori.x += nori.vx * dt;
    nori.tiredTimer -= dt;
    nori.stamina = Math.min(100, nori.stamina + dt * 25);
    nori.sweatCD -= dt;
    if (nori.sweatCD <= 0) {
      nori.sweatCD = 0.58;
      spawnNoriParticle("sweat", nori.x + nori.dir * 11, 17, {
        vx: nori.dir * 16,
        vy: -26,
        life: 0.62,
        size: 2.6,
      });
    }
    if (nori.tiredTimer <= 0 && nori.stamina >= 60) {
      nori.state = dist > 2 ? "walk" : "idle";
      nori.idleTimer = 0;
      nori.squashV = 3.0;
    }
  } else if (nori.state === "walk" || nori.state === "run") {
    const stageW = Math.max(320, nori.w || 340);
    const walkSpd = Math.max(280, stageW * 0.62);
    const stopVxThresh = Math.max(110, walkSpd * 0.42);
    const finishNoriArrival = () => {
      const wasRunning = nori.state === "run";
      nori.x = nori.targetX;
      nori.vx = 0;
      nori.state = "idle";
      nori.idleTimer = 0;
      nori.squashV = wasRunning ? -4.8 : -2.5;
      if (wasRunning) {
        triggerNoriExpression("love", 1.15, false);
      } else if (isOverMonthlyBudget() && Math.random() < (isChiikawaSurface() ? 0.14 : 0.45)) {
        triggerNoriExpression(isChiikawaSurface() ? (Math.random() < 0.55 ? "grimace" : "question") : "pout", 1.6, false);
      } else if (Math.random() < 0.35) {
        triggerNoriExpression("", 1.5, false);
      }
      if (typeof flushAfterNoriMove === "function") setTimeout(flushAfterNoriMove, 70);
    };
    if (dist <= 2.2 && Math.abs(nori.vx) < stopVxThresh) {
      finishNoriArrival();
    } else {
      nori.dir = dx >= 0 ? 1 : -1;
      const boost = Math.min(1, Math.max(0, (nori.switchTimes.length - 2) / 4));
      const runSpd = Math.max(440, stageW * 0.96) + boost * Math.max(150, stageW * 0.22);
      const maxSpd = nori.state === "run" ? runSpd : walkSpd;
      const brakeDist = Math.max(46, stageW * 0.07);
      const arriveFactor = Math.min(1, Math.max(0.32, Math.pow(dist / brakeDist, 0.72)));
      const desiredVx = nori.dir * maxSpd * arriveFactor;
      nori.vx = smooth(nori.vx, desiredVx, 16.5);
      const stepX = nori.vx * dt;
      if (stepX * dx > 0 && Math.abs(stepX) >= dist) {
        finishNoriArrival();
      } else {
        nori.x += stepX;
        const prevStepTick = Math.floor(nori.gait / 2.6);
        nori.gait += dt * (nori.state === "run" ? 22 : 18.5);
        const nextStepTick = Math.floor(nori.gait / 2.6);
        if (nextStepTick > prevStepTick && Math.abs(nori.vx) > 35) {
          SFX.catRunStep(nori.state === "run");
        }
      }

      if (nori.state === "run") {
        nori.stamina = Math.max(0, nori.stamina - dt * 12);
        nori.dustCD -= dt;
        if (nori.dustCD <= 0 && Math.abs(nori.vx) > 155) {
          nori.dustCD = 0.11;
          spawnNoriParticle("dust", nori.x - nori.dir * 16, 36, {
            vx: -nori.dir * (22 + Math.random() * 12),
            vy: -7 - Math.random() * 6,
            life: 0.34,
            size: 2.5 + Math.random() * 1.3,
          });
        }
        if (nori.stamina <= 0) {
          nori.state = "tired";
          nori.tiredTimer = 3.6;
          nori.wobble = 1.0;
          nori.squashV = -5.6;
          SFX.catTired(isChiikawaSurface() ? "chiikawa" : "");
          if (typeof flushAfterNoriMove === "function") setTimeout(flushAfterNoriMove, 0);
        }
      } else {
        nori.stamina = Math.min(100, nori.stamina + dt * 14);
      }
    }
  } else if (nori.state === "idle") {
    nori.vx = smooth(nori.vx, 0, 14);
    nori.x = smooth(nori.x, nori.targetX, 12);
    nori.stamina = Math.min(100, nori.stamina + dt * 22);
    nori.idleTimer += dt;

    if (nori.exprTimer > 0) {
      nori.exprTimer = Math.max(0, nori.exprTimer - dt);
      nori.fxCD -= dt;
      if (nori.fxCD <= 0) {
        nori.fxCD = 0.55;
        if (nori.expr === "love") {
          spawnNoriParticle("heart", nori.x + (Math.random() - 0.5) * 18, 10, { vx: (Math.random() - 0.5) * 9, vy: -15, life: 0.8, size: 4.3 });
        } else if (nori.expr === "sparkle") {
          spawnNoriParticle("star", nori.x + (Math.random() - 0.5) * 24, 12, { vx: (Math.random() - 0.5) * 8, vy: -12, life: 0.78, size: 3.9 });
        } else if (nori.expr === "happy") {
          spawnNoriParticle("note", nori.x + (Math.random() > 0.5 ? 14 : -14), 13, { vx: (Math.random() - 0.5) * 9, vy: -13, life: 0.85, text: "♪", color: "#FF7B89" });
        } else if (nori.expr === "bellyup") {
          if (Math.random() < 0.65) {
            spawnNoriParticle("heart", nori.x + (Math.random() - 0.5) * 24, 11, { vx: (Math.random() - 0.5) * 10, vy: -15, life: 0.88, size: 4.3 });
          } else {
            spawnNoriParticle("star", nori.x + (Math.random() - 0.5) * 26, 12, { vx: (Math.random() - 0.5) * 8, vy: -12, life: 0.8, size: 3.7 });
          }
        }
      }
      if (nori.exprTimer <= 0) {
        nori.expr = "none";
        nori.exprCooldown = lateNight ? 2.0 + Math.random() * 1.2 : 2.6 + Math.random() * 2.2;
      }
    } else if (!lateNight || nori.idleTimer < sleepDelay - 1.0) {
      nori.exprCooldown -= dt;
      if (nori.exprCooldown <= 0) {
        if (isOverMonthlyBudget() && Math.random() < (isChiikawaSurface() ? 0.10 : 0.35)) {
          triggerNoriExpression(isChiikawaSurface() ? (Math.random() < 0.25 ? "scared" : Math.random() < 0.65 ? "grimace" : "question") : "pout", 1.9, false);
        } else {
          triggerNoriExpression("", 1.85, false);
        }
      }
    }

    // Chỉ đi ngủ sau 23h đêm (23:00–05:00); giờ bình thường chỉ dừng nghỉ & làm biểu cảm
    if (lateNight && nori.idleTimer >= sleepDelay) {
      nori.state = "sleep";
      nori.expr = "none";
      nori.exprTimer = 0;
      nori.zzzCD = 0.45;
    }
  } else if (nori.state === "sleep") {
    if (!lateNight) {
      nori.state = "idle";
      nori.idleTimer = 0;
      nori.exprCooldown = 1.6;
    }
    nori.vx = 0;
    nori.x = smooth(nori.x, nori.targetX, 10);
    nori.stamina = Math.min(100, nori.stamina + dt * 28);
    nori.zzzCD -= dt;
    if (nori.zzzCD <= 0) {
      nori.zzzCD = 1.25;
      const ch = Math.floor(nori.clock) % 2 === 0 ? "z" : "Z";
      spawnNoriParticle("zzz", nori.x + 13, 14, {
        vx: 4.5,
        vy: -11,
        life: 1.4,
        text: ch,
      });
    }
  }

  const isMoving = nori.state === "walk" || nori.state === "run";
  const isBellyUp = nori.expr === "bellyup" && nori.state === "idle";
  nori.moveMix = smooth(nori.moveMix, isMoving ? 1 : 0, 11);
  nori.runMix = smooth(nori.runMix, nori.state === "run" ? 1 : 0, 10);
  nori.sleepMix = smooth(nori.sleepMix, nori.state === "sleep" ? 1 : 0, 5.2);
  nori.tiredMix = smooth(nori.tiredMix, nori.state === "tired" ? 1 : 0, 8.5);
  nori.bellyMix = smooth(nori.bellyMix, isBellyUp ? 1 : 0, 10.5);
  nori.faceDir = smooth(nori.faceDir, isMoving ? nori.dir : 0, 9.5);
  const shouldDropGear = nori.state === "sleep" || (isBellyUp && nori.exprTimer > 0.28) || (isDarthVaderNori() && nori.isPetting);
  if (typeof stepNoriGearDrop === "function") {
    stepNoriGearDrop(nori.gearDrop, shouldDropGear, dt, nori.x, nori.w);
  }

  const isCkPhys = isChiikawaSurface();
  let targetTilt = 0;
  if (isMoving) {
    targetTilt = nori.dir * 0.07;
  } else if (nori.expr === "question") {
    targetTilt = isCkPhys ? 0.19 : 0.14;
  } else if (nori.expr === "dance") {
    targetTilt = isCkPhys ? Math.sin(nori.clock * 6.4) * 0.145 : Math.sin(nori.clock * 9.5) * 0.11;
  } else if (nori.expr === "happy" || nori.expr === "brightSmile" || nori.expr === "softSmile" || nori.expr === "pet") {
    targetTilt = Math.sin(nori.clock * (isCkPhys ? 6.8 : 7.5)) * (isCkPhys ? 0.085 : 0.075);
  } else if (nori.expr === "chew" && isCkPhys) {
    targetTilt = Math.sin(nori.clock * 5.2) * 0.058;
  } else if (nori.expr === "pout" || nori.expr === "cry" || nori.expr === "waterfall" || nori.expr === "scared") {
    targetTilt = Math.sin(nori.clock * (isCkPhys ? 36 : 28)) * (isCkPhys ? 0.038 : 0.028);
  } else if (nori.expr === "grimace" && isCkPhys) {
    targetTilt = -0.055 + Math.sin(nori.clock * 28) * 0.022;
  } else if (nori.expr === "brave") {
    targetTilt = isCkPhys && nori.ckWandMood === "scared"
      ? Math.sin(nori.clock * 34) * 0.042
      : Math.sin(nori.clock * 7.8) * (isCkPhys ? 0.085 : 0.065);
  } else if (nori.expr === "read") {
    targetTilt = Math.sin(nori.clock * 3.4) * 0.055;
  }
  nori.tilt = smooth(nori.tilt, targetTilt, isCkPhys ? 13.5 : 12);

  // Chỉ cập nhật DOM hitBox khi mèo đứng yên -> 0 thao tác DOM trên toàn trang suốt lúc mèo chạy!
  if (catHitBox && !isMoving) {
    const hx = Math.max(0, Math.round(nori.x - 27));
    if (nori._lastHitX !== hx) {
      nori._lastHitX = hx;
      catHitBox.style.transform = `translate3d(${hx}px, 0, 0)`;
    }
  }

  for (let i = nori.particles.length - 1; i >= 0; i--) {
    const p = nori.particles[i];
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.kind === "sweat") p.vy += 120 * dt;
    if (p.kind === "dust") {
      p.vx *= 0.91;
      p.vy *= 0.91;
    }
    if (p.age >= p.life) nori.particles.splice(i, 1);
  }
}

function drawNoriHeart(ctx, x, y, s, inkCol, alpha = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = "#FF7B89";
  ctx.strokeStyle = inkCol;
  ctx.lineWidth = Math.max(1.2, s * 0.25);
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(0, s * 0.72);
  ctx.bezierCurveTo(-s * 1.15, s * 0.05, -s * 1.05, -s * 0.92, 0, -s * 0.34);
  ctx.bezierCurveTo(s * 1.05, -s * 0.92, s * 1.15, s * 0.05, 0, s * 0.72);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawNoriSparkle(ctx, x, y, s, alpha = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = "#FFE169";
  ctx.strokeStyle = "#B8841E";
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(0, -s);
  ctx.quadraticCurveTo(0, 0, s, 0);
  ctx.quadraticCurveTo(0, 0, 0, s);
  ctx.quadraticCurveTo(0, 0, -s, 0);
  ctx.quadraticCurveTo(0, 0, 0, -s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawAngerMark(ctx, x, y, s, alpha = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = "#FF5A67";
  ctx.lineWidth = 1.55;
  ctx.lineCap = "round";
  for (let q = 0; q < 4; q++) {
    ctx.save();
    ctx.rotate((q * Math.PI) / 2);
    ctx.beginPath();
    ctx.moveTo(s * 0.22, -s * 0.92);
    ctx.quadraticCurveTo(s * 0.22, -s * 0.22, s * 0.92, -s * 0.22);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

// Thân bánh bao mochi Nori
function traceNoriLoaf(ctx, rx, ry) {
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(rx * 0.9, 0, rx * 1.12, -ry * 0.24, rx * 1.02, -ry * 0.96);
  ctx.bezierCurveTo(rx * 0.92, -ry * 1.66, rx * 0.55, -ry * 1.92, 0, -ry * 1.92);
  ctx.bezierCurveTo(-rx * 0.55, -ry * 1.92, -rx * 0.92, -ry * 1.66, -rx * 1.02, -ry * 0.96);
  ctx.bezierCurveTo(-rx * 1.12, -ry * 0.24, -rx * 0.9, 0, 0, 0);
  ctx.closePath();
}

function traceNoriEar(ctx, side, rx, ry, droop) {
  const bx1 = side * rx * 0.2;
  const bx2 = side * rx * 0.86;
  const by1 = -ry * 1.64;
  const by2 = -ry * 1.16;
  const tx = side * rx * (0.64 + droop * 0.12);
  const ty = -ry * 2.38 + droop * 4.0;
  ctx.beginPath();
  ctx.moveTo(bx1, by1);
  ctx.quadraticCurveTo(side * rx * 0.42, ty - 0.5, tx, ty);
  ctx.quadraticCurveTo(side * rx * 0.92, ty + 1.3, bx2, by2);
  ctx.closePath();
}

// Nằm ngửa ra làm nũng (lăn lộn lộ bụng trắng + 4 chân quẫy lên trời + mắt long lanh)
function drawNoriBellyUp(ctx, pal, outlineCol, groundY, wobbleX, scaleX, scaleY) {
  const wiggleSpeed = nori.isPetting ? 11.5 : 6.2;
  const rock = Math.sin(nori.clock * wiggleSpeed) * 0.11;
  // Giữ dáng tròn múp tự nhiên (không bị bẹp dí)
  const brx = 17.2;
  const bry = 9.5;

  ctx.save();
  ctx.translate(nori.x + wobbleX, groundY - 0.8 + nori.hopY);
  ctx.rotate(rock);
  ctx.scale(scaleX, scaleY);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // 4 chân nhỏ giơ lên trời quẫy quẫy
  const pawDefs = [
    { x: -brx * 0.62, y: -bry * 1.68, rw: 2.35, rh: 3.4, baseRot: -0.42, phase: 0 },
    { x: -brx * 0.24, y: -bry * 1.92, rw: 2.25, rh: 3.2, baseRot: -0.16, phase: 1.5 },
    { x: brx * 0.24, y: -bry * 1.92, rw: 2.25, rh: 3.2, baseRot: 0.16, phase: 3.1 },
    { x: brx * 0.62, y: -bry * 1.68, rw: 2.35, rh: 3.4, baseRot: 0.42, phase: 4.6 },
  ];

  const traceBellyBody = () => {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(brx * 0.92, 0, brx * 1.1, -bry * 0.3, brx * 1.0, -bry * 0.96);
    ctx.bezierCurveTo(brx * 0.9, -bry * 1.64, brx * 0.56, -bry * 1.88, 0, -bry * 1.88);
    ctx.bezierCurveTo(-brx * 0.56, -bry * 1.88, -brx * 0.9, -bry * 1.64, -brx * 1.0, -bry * 0.96);
    ctx.bezierCurveTo(-brx * 1.1, -bry * 0.3, -brx * 0.92, 0, 0, 0);
    ctx.closePath();
  };

  const traceFlippedEar = (side) => {
    // 2 tai áp xuống dưới bên hông (đầu ngửa dựa sát mép thanh)
    const bx1 = side * brx * 0.56;
    const by1 = -bry * 0.12;
    const bx2 = side * brx * 0.94;
    const by2 = -bry * 0.68;
    const tx = side * (brx * 1.16);
    const ty = -bry * 0.06 + Math.sin(nori.clock * wiggleSpeed + side) * 0.65;
    ctx.beginPath();
    ctx.moveTo(bx1, by1);
    ctx.quadraticCurveTo(side * brx * 0.98, ty + 1.1, tx, ty);
    ctx.quadraticCurveTo(side * brx * 1.12, by2 + 1.4, bx2, by2);
    ctx.closePath();
  };

  const paintBellyPass = (mode) => {
    const apply = () => {
      if (mode === "outline") {
        ctx.fillStyle = outlineCol;
        ctx.strokeStyle = outlineCol;
        ctx.lineWidth = 4.2;
        ctx.stroke();
        ctx.fill();
      } else {
        ctx.fillStyle = pal.body;
        ctx.fill();
      }
    };

    // Tai áp dưới
    traceFlippedEar(-1);
    apply();
    traceFlippedEar(1);
    apply();

    // 4 chân quẫy lên trời
    pawDefs.forEach((p) => {
      const kick = Math.sin(nori.clock * 13.0 + p.phase);
      const lift = kick * 1.45;
      const rot = p.baseRot + kick * 0.32;
      ctx.save();
      ctx.translate(p.x, p.y - lift);
      ctx.rotate(rot);
      ctx.beginPath();
      ctx.ellipse(0, 0, p.rw, p.rh, 0, 0, Math.PI * 2);
      apply();
      ctx.restore();
    });

    // Thân bánh bao nằm ngửa
    traceBellyBody();
    apply();
  };

  // PASS 1 & 2: Viền ngoài + màu lông liền khối
  paintBellyPass("outline");
  paintBellyPass("fill");

  // Đệm thịt hồng siêu nhỏ trên đầu 4 bàn chân giơ lên trời
  pawDefs.forEach((p) => {
    const kick = Math.sin(nori.clock * 13.0 + p.phase);
    const lift = kick * 1.45;
    const rot = p.baseRot + kick * 0.32;
    ctx.save();
    ctx.translate(p.x, p.y - lift);
    ctx.rotate(rot);
    ctx.fillStyle = pal.cheek;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.ellipse(0, -1.0, 1.1, 0.9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // PASS 3: Bụng trắng múp hướng lên trên
  ctx.save();
  traceBellyBody();
  ctx.clip();
  const bellyPulse = Math.sin(nori.clock * 5.0) * 0.45;
  ctx.fillStyle = pal.belly || "#FFFFFF";
  ctx.beginPath();
  ctx.ellipse(0, -bry * 1.48, brx * 0.56, bry * 0.62 + bellyPulse * 0.35, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // PASS 4: Khuôn mặt NGƯỢC CHIỀU (vì mèo đang nằm ngửa đầu xuống đất, bụng lên trời!)
  ctx.save();
  ctx.translate(0, -bry * 0.62);
  ctx.scale(1, -1); // Lật ngược mặt chuẩn tư thế nằm ngửa!

  // Má hồng ửng cute
  ctx.fillStyle = pal.cheek;
  ctx.globalAlpha = 0.82;
  ctx.beginPath();
  ctx.ellipse(-8.0, 1.4, 2.4, 1.35, 0, 0, Math.PI * 2);
  ctx.ellipse(8.0, 1.4, 2.4, 1.35, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Mắt cười > < hoặc mắt long lanh (vẽ trong hệ tọa độ đã lật ngược)
  ctx.strokeStyle = pal.mouthLine;
  ctx.lineWidth = 1.7;
  if (Math.sin(nori.clock * 3.2) > -0.35) {
    ctx.beginPath();
    ctx.moveTo(-7.2, -1.8);
    ctx.lineTo(-4.5, -0.3);
    ctx.lineTo(-7.2, 1.2);
    ctx.moveTo(7.2, -1.8);
    ctx.lineTo(4.5, -0.3);
    ctx.lineTo(7.2, 1.2);
    ctx.stroke();
  } else {
    const drawPleadEye = (ex) => {
      ctx.fillStyle = pal.isBlack ? "#FFFDF7" : pal.eye;
      ctx.beginPath();
      ctx.ellipse(ex, -0.3, 2.15, 2.35, 0, 0, Math.PI * 2);
      ctx.fill();
      if (pal.isBlack) {
        ctx.fillStyle = "#1D1F28";
        ctx.beginPath();
        ctx.ellipse(ex, -0.3, 1.35, 1.45, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.arc(ex - 0.7, -1.0, 0.85, 0, Math.PI * 2);
      ctx.arc(ex + 0.6, 0.45, 0.45, 0, Math.PI * 2);
      ctx.fill();
    };
    drawPleadEye(-5.6);
    drawPleadEye(5.6);
  }

  // Miệng ω nhỏ xinh hơi hé hồng (cũng ngược chiều chuẩn khớp khuôn mặt ngửa)
  ctx.fillStyle = pal.pink;
  ctx.strokeStyle = pal.mouthLine;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-2.6, 0.6);
  ctx.quadraticCurveTo(-1.3, 2.1, 0, 0.8);
  ctx.quadraticCurveTo(1.3, 2.1, 2.6, 0.6);
  ctx.bezierCurveTo(2.3, 3.6, -2.3, 3.6, -2.6, 0.6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  drawNoriWizardFaceGear(ctx, pal, nori.clock, getWizardCharForSlot("main"));

  ctx.restore(); // end upside-down face

  // Vệt rung nhẹ hai bên hông
  const wAlpha = 0.3 + Math.abs(Math.sin(nori.clock * wiggleSpeed)) * 0.35;
  ctx.strokeStyle = pal.pink;
  ctx.globalAlpha = wAlpha;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.arc(-brx - 3.4, -bry * 0.95, 3.0, 0.72 * Math.PI, 1.28 * Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(brx + 3.4, -bry * 0.95, 3.0, -0.28 * Math.PI, 0.28 * Math.PI);
  ctx.stroke();

  ctx.restore();
}

// 2-Pass Silhouette Union: tai + thân + chân trước/sau RÕ RÀNG (không bao giờ giống bạch tuộc!)
function paintNoriUnifiedSilhouette(ctx, geom, mode, pal, outlineCol) {
  const { rx, ry, earDroop, legVis, showArms, armWave, paws, hideEars = false } = geom;

  const drawShape = () => {
    if (mode === "outline") {
      ctx.fillStyle = outlineCol;
      ctx.strokeStyle = outlineCol;
      ctx.lineWidth = 4.2;
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.stroke();
      ctx.fill();
    } else {
      ctx.fillStyle = pal.body;
      ctx.fill();
    }
  };

  // 1. Hai tai bầu dính liền đầu (ẩn khi giáp Darth Vader trùm kín toàn thân)
  if (!hideEars) {
    traceNoriEar(ctx, -1, rx, ry, earDroop);
    drawShape();
    traceNoriEar(ctx, 1, rx, ry, earDroop);
    drawShape();
  }

  // 2. Chân trước / chân sau rõ ràng (dính liền thân 100%)
  if (legVis > 0.05) {
    paws.forEach((p) => {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot || 0);
      ctx.beginPath();
      ctx.ellipse(0, 0, p.rw, p.rh * legVis, 0, 0, Math.PI * 2);
      drawShape();
      ctx.restore();
    });
  }

  // 3. Tay giơ lên khi tung tim / hóng hớt / vui vẻ
  if (showArms) {
    ctx.beginPath();
    ctx.moveTo(-rx * 0.76, -ry * 0.46);
    ctx.quadraticCurveTo(-rx * 1.24, -ry * 0.84 + armWave, -rx * 1.0, -ry * 1.12 + armWave);
    ctx.quadraticCurveTo(-rx * 0.8, -ry * 0.96 + armWave, -rx * 0.66, -ry * 0.6);
    ctx.closePath();
    drawShape();

    ctx.beginPath();
    ctx.moveTo(rx * 0.76, -ry * 0.46);
    ctx.quadraticCurveTo(rx * 1.24, -ry * 0.84 - armWave, rx * 1.0, -ry * 1.12 - armWave);
    ctx.quadraticCurveTo(rx * 0.8, -ry * 0.96 - armWave, rx * 0.66, -ry * 0.6);
    ctx.closePath();
    drawShape();
  }

  // 4. Thân bánh bao mochi chính
  traceNoriLoaf(ctx, rx, ry);
  drawShape();
}

let _catCtx = null;
function drawNoriScene() {
  if (!catCanvas) return;
  const ctx = _catCtx || (_catCtx = catCanvas.getContext("2d", { alpha: true }));
  const w = nori.w;
  const h = nori.h;
  const isDark = typeof isDarkTheme === "function" ? isDarkTheme() : (state.theme === "dark" || state.theme === "midnight" || state.theme === "emerald");
  const _isCkMain = isChiikawaSurface();
  const pal = _isCkMain ? getChiikawaCharPalette("chiikawa") : (CAT_COLORS[getNoriColorKey()] || CAT_COLORS.blue);
  const outlineCol = _isCkMain ? pal.ink : (isDark ? pal.inkDark : pal.ink);
  const groundY = 37.5; // khung gọn sát ngay mép trên thanh Tất cả / Truyện / Sách

  ctx.save();
  ctx.setTransform(nori.dpr, 0, 0, nori.dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);

  // 1. Bụi chạy phía sau (tia plasma ở Star Wars · bụi sao ở Phù thủy · tàn lửa/đom đóm ở Trung Địa)
  const isSfNori = isSciFiSurface();
  const isWzNori = isWizardSurface();
  const isLtNori = isLotrSurface();
  const isCkNori = isChiikawaSurface();
  const sfDustRgb = isSfNori ? getSciFiPropPalette().saberRgb : "";
  const wzDustRgb = isWzNori ? getWizardPropPalette().magicRgb : "";
  const ltDustRgb = isLtNori ? getLotrPropPalette().emberRgb : "";
  const ckDustRgb = isCkNori ? getChiikawaPropPalette().sparkRgb : "";
  nori.particles.forEach((p) => {
    if (p.kind !== "dust") return;
    const a = Math.max(0, 1 - p.age / p.life);
    if (isSfNori) {
      ctx.fillStyle = `rgba(${sfDustRgb}, ${(a * 0.72).toFixed(2)})`;
      const sz = p.size * (0.55 + (1 - a) * 0.4);
      ctx.fillRect(p.x - sz * 0.5, p.y - sz * 0.5, sz, sz);
    } else if (isLtNori) {
      ctx.fillStyle = `rgba(${ltDustRgb}, ${(a * 0.72).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.52 + (1 - a) * 0.44), 0, Math.PI * 2);
      ctx.fill();
      if (a > 0.36 && typeof drawNoriSparkle === "function") {
        drawNoriSparkle(ctx, p.x, p.y - 1.2, p.size * 0.66, a * 0.85);
      }
    } else if (isCkNori) {
      ctx.fillStyle = `rgba(${ckDustRgb}, ${(a * 0.72).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.55 + (1 - a) * 0.45), 0, Math.PI * 2);
      ctx.fill();
      if (a > 0.35 && typeof drawNoriSparkle === "function") {
        drawNoriSparkle(ctx, p.x, p.y - 1.2, p.size * 0.72, a * 0.88);
      }
    } else if (isWzNori) {
      ctx.fillStyle = `rgba(${wzDustRgb}, ${(a * 0.65).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.55 + (1 - a) * 0.45), 0, Math.PI * 2);
      ctx.fill();
      if (a > 0.35 && typeof drawNoriSparkle === "function") {
        drawNoriSparkle(ctx, p.x, p.y - 1.2, p.size * 0.72, a * 0.85);
      }
    } else {
      ctx.fillStyle = isDark
        ? `rgba(225, 220, 212, ${(a * 0.34).toFixed(2)})`
        : `rgba(140, 130, 118, ${(a * 0.34).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.7 + (1 - a) * 0.7), 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // 2. Bóng mềm bám sát viền trên thanh tab (ẩn khi Chiikawa nằm ngủ trên chăn gối để không tạo cảm giác bay lơ lửng!)
  if (!(_isCkMain && nori.sleepMix > 0.55 && !nori.isPetting)) {
    const shadowRx = 16.2 + nori.moveMix * 2.5 + nori.sleepMix * 3.0 + nori.tiredMix * 3.5 + nori.bellyMix * 3.2 - Math.abs(nori.hopY) * 0.2;
    ctx.fillStyle = isDark ? "rgba(0, 0, 0, 0.5)" : "rgba(28, 25, 22, 0.14)";
    ctx.beginPath();
    ctx.ellipse(nori.x, groundY + 0.5, Math.max(6, shadowRx), 1.8, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. Dáng chạy mượt y hệt Nori (không nảy tưng tưng, không co giãn giật bước!)
  const moveBob = _isCkMain
    ? Math.abs(Math.sin(nori.gait)) * 1.45 * nori.moveMix
    : Math.abs(Math.sin(nori.gait)) * 2.2 * nori.moveMix;
  const ckRunSq = 0;
  const ckIdleActive = _isCkMain && nori.moveMix < 0.2 && nori.sleepMix < 0.25 && nori.tiredMix < 0.25 && !nori.isPetting;
  let ckIdleHop = 0;
  let ckIdleX = 0;
  let ckIdleSqY = 0;
  let ckIdleSqX = 0;
  if (ckIdleActive) {
    if (nori.expr === "dance") {
      // Vũ đạo Pajama Parties 2 nhịp: nhún nảy + lắc hông ngang + đàn hồi mochi!
      ckIdleHop = Math.pow(Math.abs(Math.sin(nori.clock * 6.4)), 0.82) * 3.8;
      ckIdleX = Math.sin(nori.clock * 6.4) * 2.6;
      ckIdleSqY = Math.cos(nori.clock * 12.8) * 0.072;
      ckIdleSqX = -ckIdleSqY * 0.75;
    } else if (nori.expr === "happy" || nori.expr === "brightSmile" || nori.expr === "love") {
      ckIdleHop = Math.pow(Math.abs(Math.sin(nori.clock * 7.2)), 0.85) * 2.0;
      ckIdleSqY = Math.cos(nori.clock * 14.4) * 0.042;
      ckIdleSqX = -ckIdleSqY * 0.7;
    } else if (nori.expr === "cry" || nori.expr === "waterfall" || nori.expr === "scared") {
      ckIdleSqY = -0.048 + Math.sin(nori.clock * 16) * 0.018;
      ckIdleSqX = 0.042 - Math.sin(nori.clock * 16) * 0.014;
    } else if (nori.expr === "question") {
      ckIdleSqY = 0.036;
      ckIdleSqX = -0.025;
    } else if (nori.expr === "chew") {
      const chBeat = Math.max(0, Math.sin(nori.clock * 11.5));
      ckIdleSqX = chBeat * 0.062;
      ckIdleSqY = -chBeat * 0.042;
    } else if (nori.expr === "brave" && nori.ckWandMood !== "scared") {
      ckIdleHop = Math.abs(Math.sin(nori.clock * 9.5)) * 1.6;
    }
  }
  const chewPulse = !_isCkMain && nori.expr === "chew" ? Math.sin(nori.clock * 14) * 0.045 : 0;
  const petSquish = nori.isPetting ? -0.1 : 0;
  const breath =
    nori.sleepMix > 0.2
      ? Math.sin(nori.clock * 2.4) * 0.06 * nori.sleepMix
      : nori.tiredMix > 0.2
      ? Math.sin(nori.clock * 10.5) * 0.08 * nori.tiredMix
      : Math.sin(nori.clock * (_isCkMain ? 2.7 : 3.0)) * (_isCkMain ? 0.026 : 0.022) * (1 - nori.moveMix * 0.7);
  const ckScaredWand = _isCkMain && nori.expr === "brave" && nori.ckWandMood === "scared" && nori.sleepMix < 0.25;
  const ckCryShiver = _isCkMain && (nori.expr === "cry" || nori.expr === "waterfall" || nori.expr === "scared" || ckScaredWand) && nori.sleepMix < 0.25 ? Math.sin(nori.clock * 46) * (ckScaredWand ? 0.68 : 0.82) : 0;
  const wobbleX = (nori.wobble > 0 ? Math.sin(nori.clock * 46) * nori.wobble * 2.0 : 0) + ckCryShiver + ckIdleX;

  const _ckNoSleepSquash = _isCkMain ? 0 : 1;
  const scaleY = 1 + nori.squash + ckRunSq + ckIdleSqY + breath + petSquish - nori.sleepMix * 0.26 * _ckNoSleepSquash - nori.tiredMix * 0.32;
  const scaleX = 1 - nori.squash * 0.72 - ckRunSq * 0.72 + ckIdleSqX - breath * 0.4 - petSquish * 0.8 + chewPulse + nori.sleepMix * 0.2 * _ckNoSleepSquash + nori.tiredMix * 0.24;

  const gearMixNow = nori.gearDrop ? nori.gearDrop.mix : 0;
  const gearDetached = gearMixNow > 0.005;
  if (nori.bellyMix > 0.45) {
    const rollP = Math.min(1, (nori.bellyMix - 0.45) / 0.45);
    const bSx = scaleX * (1 + (1 - rollP) * 0.14);
    const bSy = scaleY * (0.86 + rollP * 0.14);
    if (isCkNori) {
      drawChiikawaBellyUp(ctx, "chiikawa", { x: nori.x + wobbleX, y: groundY + nori.hopY, clock: nori.clock, isPetting: nori.isPetting, scaleX: bSx, scaleY: bSy });
    } else {
      drawNoriBellyUp(ctx, pal, outlineCol, groundY, wobbleX, bSx, bSy);
    }
  } else if (_isCkMain && nori.sleepMix > 0.55 && !nori.isPetting && typeof drawChiikawaSleeping === "function") {
    drawChiikawaSleeping(ctx, "chiikawa", {
      x: nori.x + wobbleX,
      y: nori.h + nori.hopY,
      yOffset: 0.4,
      clock: nori.clock,
      showShadow: false,
      hideZ: true,
      targetH: 36.2,
    });
  } else {
  ctx.save();
  const legVis = Math.max(0, 1 - nori.sleepMix * 1.25 - nori.tiredMix * 1.05);
  const legLiftOff = (_isCkMain ? (1.1 + nori.moveMix * 1.1) : 2.2) * legVis;
  ctx.translate(nori.x + wobbleX, groundY - legLiftOff + nori.hopY - moveBob - ckIdleHop);
  ctx.rotate(nori.tilt);
  ctx.scale(scaleX, scaleY);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Kích thước & cụp tai lúc chạy y hệt con mèo tủ kính (rx 16.6 -> 17.6, earDroop +0.18)
  const rx = 16.6 + nori.moveMix * 1.0;
  const ry = 9.7;
  const earDroop = nori.sleepMix * 0.45 + nori.tiredMix * 0.72 + nori.moveMix * 0.18 + (nori.expr === "pout" ? 0.16 : 0) + (nori.isPetting ? 0.22 : 0);

  // 4 mấu chân chạy nhịp cặp so le y hệt mèo tủ kính (s1/s2 mượt & cực cute)
  const s1 = Math.sin(nori.gait) * 2.2;
  const s2 = Math.sin(nori.gait + Math.PI) * 2.2;
  const runXs = [-9.2, -4.4, 4.4, 9.2];
  const runS = [s1, s2, s1, s2];
  const paws = [];
  for (let k = 0; k < 4; k++) {
    const frac = (k / 3) * 2 - 1;
    const idleX = frac * (rx * 0.62);
    const runX = runXs[k] + runS[k] * 0.55;
    const runY = -0.9 - Math.max(0, runS[k]) * 0.8;
    paws.push({
      x: idleX + (runX - idleX) * nori.moveMix,
      y: 0.35 + (runY - 0.35) * nori.moveMix,
      rw: 2.25 - 0.05 * nori.moveMix,
      rh: 2.75 - 0.05 * nori.moveMix,
      rot: 0,
    });
  }

  const showArms =
    (nori.expr === "love" || nori.expr === "gasp" || nori.expr === "happy" || nori.expr === "dance" || nori.expr === "brave") &&
    nori.tiredMix < 0.25 &&
    nori.sleepMix < 0.25 &&
    nori.moveMix < 0.3;
  const armWave = Math.sin(nori.clock * 18) * 1.7;
  const isVaderFull = isDarthVaderNori() && !gearDetached && nori.sleepMix < 0.55 && !nori.isPetting;
  const geom = { rx, ry, earDroop, legVis, showArms, armWave, paws, hideEars: isVaderFull };

  let _ckMainExpr = "normal";
  if (_isCkMain) {
    if (nori.expr === "pet" || nori.isPetting) _ckMainExpr = "pet";
    else if (nori.sleepMix > 0.55) _ckMainExpr = "sleep";
    else if (nori.tiredMix > 0.5) _ckMainExpr = "tired";
    else if (nori.expr === "love") _ckMainExpr = "love";
    else if (nori.expr === "happy" || nori.expr === "dance") _ckMainExpr = nori.expr;
    else if (nori.expr === "cry" || nori.expr === "waterfall" || nori.expr === "scared" || nori.expr === "grimace" || nori.expr === "softSmile" || nori.expr === "brightSmile") _ckMainExpr = nori.expr;
    else if (nori.expr === "brave") _ckMainExpr = nori.ckWandMood === "scared" ? "scared" : nori.ckWandMood === "happy" ? "brightSmile" : "brave";
    else if (nori.expr === "sparkle") _ckMainExpr = "sparkle";
    else if (nori.expr === "question") _ckMainExpr = "question";
    else if (nori.expr === "blep") _ckMainExpr = "blep";
    else if (nori.expr === "shy") _ckMainExpr = "shy";
    else if (nori.expr === "pout") _ckMainExpr = "pout";
    else if (nori.expr === "gasp") _ckMainExpr = "gasp";
    else if (nori.expr === "chew") _ckMainExpr = "chew";
    else if (nori.expr === "read" && nori.moveMix < 0.15) _ckMainExpr = "read";
    else if (nori.blinkDur > 0) _ckMainExpr = "blink";
  }
  const _ckHoldWand = (nori.expr === "brave" || nori.expr === "scared") && nori.moveMix < 0.15 && nori.sleepMix < 0.25 && nori.tiredMix < 0.25 && !nori.isPetting;
  const _ckWandScared = nori.expr === "scared" || (nori.expr === "brave" && nori.ckWandMood === "scared");
  const _ckSpriteDrawn = _isCkMain && drawChiikawaSprite(ctx, "chiikawa", {
    targetBodyW: 34.5,
    yOffset: 1.6,
    expr: _ckMainExpr,
    faceDir: nori.faceDir * 0.65,
    clock: nori.clock,
    gait: nori.gait,
    moveMix: nori.moveMix,
    armMode: _ckHoldWand ? "holdWand" : "",
    wandScared: _ckWandScared,
    yawnOpen: nori.tiredMix > 0.5 ? Math.abs(Math.sin(nori.clock * 12)) * 0.55 : 0,
  });
  if (_ckSpriteDrawn) {
    // Đạo cụ khớp nét mực nâu cacao (#5F443E) & tỷ lệ thân ảnh gốc Chiikawa!
    if (nori.sleepMix < 0.45 && !nori.isPetting) {
      const ckInk = "#5F443E";
      const ckProp = getChiikawaPropPalette();
      if (nori.moveMix > 0.18) {
        // Túi đeo chéo gấu hồng chuẩn Tập 28 đung đưa có độ trễ quán tính theo tốc độ chạy!
        const pSide = -(nori.dir || 1);
        const pouchLag = Math.max(-0.34, Math.min(0.34, -nori.vx * 0.0011 + Math.sin(nori.gait) * 0.14));
        const pouchX = pSide * 10.6 + pouchLag * 3.6;
        const pouchY = -5.8 - Math.abs(Math.sin(nori.gait)) * 1.1;
        ctx.save();
        ctx.strokeStyle = ckInk;
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(-pSide * 7.8, -14.2);
        ctx.quadraticCurveTo(pouchLag * 2.2, -6.2, pouchX, pouchY);
        ctx.stroke();
        ctx.translate(pouchX, pouchY);
        ctx.rotate(pouchLag);
        ctx.fillStyle = ckProp.pouch;
        ctx.beginPath();
        ctx.arc(-1.9, -1.4, 1.3, 0, Math.PI * 2);
        ctx.arc(1.9, -1.4, 1.3, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.beginPath();
        ctx.roundRect(-3.2, -1.1, 6.4, 4.8, 2.0);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath(); ctx.arc(0, 1.2, 0.95, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      } else if ((nori.expr === "cry" || nori.expr === "waterfall") && nori.moveMix < 0.15) {
        // Giọt nước mắt trong suốt bắn nhẹ hai bên má kiểu anime Chiikawa!
        ctx.save();
        for (let td = 0; td < 2; td++) {
          const side = td === 0 ? -1 : 1;
          const tp = (nori.clock * 2.1 + td * 0.48) % 1;
          const tx = side * (9.5 + tp * 8.2);
          const ty = -14.5 - Math.sin(tp * Math.PI) * 3.8 + tp * tp * 9.5;
          const ta = Math.sin(tp * Math.PI) * 0.88;
          ctx.globalAlpha = ta;
          ctx.fillStyle = "#AEE3FF";
          ctx.strokeStyle = "#4A8DB8";
          ctx.lineWidth = 0.75;
          ctx.beginPath();
          ctx.ellipse(tx, ty, 1.55, 1.15, side * 0.45, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
        }
        ctx.restore();
      } else if (nori.expr === "read" && nori.moveMix < 0.15) {
        // Quyển manga mở pastel nhỏ xinh + nhịp lật trang nhẹ mỗi ~1.5s!
        const pagePulse = (nori.clock % 1.55) < 0.18 ? Math.sin(((nori.clock % 1.55) / 0.18) * Math.PI) : 0;
        const nod = Math.sin(nori.clock * 3.4) * 0.45 - pagePulse * 0.75;
        ctx.save();
        ctx.translate(0, -3.2 + nod);
        ctx.rotate(pagePulse * 0.06);
        ctx.fillStyle = ckProp.weapon;
        ctx.strokeStyle = ckInk;
        ctx.lineWidth = 0.90;
        ctx.beginPath();
        ctx.moveTo(-6.4, 1.9); ctx.lineTo(-5.5, -3.9); ctx.lineTo(0, -2.9);
        ctx.lineTo(5.5, -3.9); ctx.lineTo(6.4, 1.9); ctx.lineTo(0, 2.8); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#FFFDF6";
        ctx.beginPath();
        ctx.moveTo(-5.2, 1.1); ctx.lineTo(-4.5, -3.3); ctx.lineTo(0, -2.4);
        ctx.lineTo(4.5, -3.3); ctx.lineTo(5.2, 1.1); ctx.lineTo(0, 1.9); ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = ckInk; ctx.lineWidth = 0.72;
        ctx.beginPath(); ctx.moveTo(0, -2.6); ctx.lineTo(0, 2.0); ctx.stroke();

        ctx.restore();
      }
    }
  } else if (_isCkMain) {
    const ckD = getChiikawaRoundDims(rx, ry);
    const ckPaws = makeChiikawaTwoFeet(nori.gait, nori.moveMix, 4.6);
    if (nori.moveMix > 0.14 || nori.expr === "dance") {
      drawChiikawaBackLayer(ctx, "chiikawa", ckD.rx, ckD.ry, outlineCol, nori.clock, nori.dir || 1, false);
    }
    const ckRunArms = nori.moveMix > 0.16 && nori.sleepMix < 0.2 && nori.tiredMix < 0.2;
    const ckCryArms = nori.expr === "cry" && nori.sleepMix < 0.2 && nori.tiredMix < 0.2 && nori.moveMix < 0.2;
    const ckArmMode = ckRunArms ? "run" : ckCryArms ? "cry" : nori.expr === "dance" ? "dance" : nori.expr === "brave" ? "brave" : "";
    const ckGeom = { rx: ckD.rx, ry: ckD.ry, earDroop, legVis, showArms: showArms || ckRunArms || ckCryArms, armWave, paws: ckPaws, ckArmMode, clock: nori.clock };
    paintChiikawaUnifiedSilhouette(ctx, "chiikawa", ckGeom, "outline", pal, outlineCol);
    paintChiikawaUnifiedSilhouette(ctx, "chiikawa", ckGeom, "fill", pal, outlineCol);
    drawChiikawaHeadMarkings(ctx, "chiikawa", ckGeom.rx, ckGeom.ry, 0, outlineCol, earDroop, false);
  } else if (isVaderFull) {
    // Theme Star Wars (Death Star): giáp đen Darth Vader trùm kín toàn thân (cả chân & thân đều là giáp đen)
    const vaderSilPal = { ...pal, body: "#11141C" };
    paintNoriUnifiedSilhouette(ctx, geom, "outline", vaderSilPal, "#4A556B");
    paintNoriUnifiedSilhouette(ctx, geom, "fill", vaderSilPal, "#4A556B");
  } else {
    if (isLtNori && nori.sleepMix < 0.55) {
      drawNoriLotrBackProp(ctx, getLotrCharForSlot("main"), rx, ry, outlineCol, nori.clock, nori.dir || 1, false);
    }
    if (isWzNori && nori.sleepMix < 0.55) {
      drawNoriWizardBackProp(ctx, getWizardCharForSlot("main"), rx, ry, outlineCol, nori.clock, nori.dir || 1, false);
    }
    // PASS 1: VIỀN NGOÀI LIỀN MẠCH TOÀN KHỐI
    paintNoriUnifiedSilhouette(ctx, geom, "outline", pal, outlineCol);

    // PASS 2: TÔ MÀU LÔNG ĐÈ SẠCH ĐƯỜNG GIAO CẮT (KHÔNG SỌC/ĐỐM TRÊN ĐẦU!)
    paintNoriUnifiedSilhouette(ctx, geom, "fill", pal, outlineCol);
  }

  // PASS 3: BỤNG TRẮNG MÚP (ẩn khi giáp Darth Vader hoặc Chiikawa đã có bóng mochi riêng)
  const faceShift = _isCkMain ? 0 : nori.faceDir * 3.4;
  if (!isVaderFull && !_isCkMain) {
    ctx.fillStyle = pal.belly;
    ctx.beginPath();
    ctx.ellipse(faceShift * 0.55, 0, rx * 0.45, ry * 0.55, 0, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
  }

  // Khăn choàng Hogwarts (Phù thủy) · Áo choàng Lórien (Trung Địa) · Giáp & Áo choàng Darth Vader trùm kín (Star Wars: Death Star)
  if (isWizardSurface()) {
    drawNoriWizardScarf(ctx, rx, ry, faceShift, outlineCol, nori.clock, false, getWizardCharForSlot("main"));
  } else if (isLotrSurface()) {
    drawNoriLotrCloak(ctx, rx, ry, faceShift, outlineCol, nori.clock, false);
  } else if (isDarthVaderNori()) {
    drawNoriDarthVaderSuit(ctx, rx, ry, faceShift, outlineCol, nori.clock, false, isVaderFull);
  }

  // Đạo cụ đặc trưng Chiikawa từ phim (Túi đeo chéo gấu hồng Tập 28 · Chĩa hồng Sasumata Tập 19 · Ôm manga đọc gật gù Tập 57!)
  if (_isCkMain && !_ckSpriteDrawn && nori.sleepMix < 0.45 && !nori.isPetting) {
    const ckProp = getChiikawaPropPalette();
    if (nori.moveMix > 0.18) {
      const pSide = -(nori.dir || 1);
      ctx.save();
      ctx.strokeStyle = outlineCol;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-pSide * rx * 0.48, -ry * 1.15);
      ctx.quadraticCurveTo(0, -ry * 0.42, pSide * rx * 0.68, -ry * 0.42);
      ctx.stroke();
      ctx.fillStyle = ckProp.pouch;
      ctx.beginPath();
      ctx.arc(pSide * rx * 0.66 - 2.2, -ry * 0.56, 1.45, 0, Math.PI * 2);
      ctx.arc(pSide * rx * 0.66 + 2.2, -ry * 0.56, 1.45, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.roundRect(pSide * rx * 0.66 - 3.6, -ry * 0.52, 7.2, 5.4, 2.2);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath(); ctx.arc(pSide * rx * 0.66, -ry * 0.28, 1.1, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    } else if (nori.expr === "brave") {
      const isScaredW = nori.ckWandMood === "scared";
      const pumpY = isScaredW ? Math.sin(nori.clock * 32) * 0.6 : Math.abs(Math.sin(nori.clock * 11)) * 2.0;
      const shakeR = isScaredW ? Math.sin(nori.clock * 38) * 0.10 : 0;
      ctx.save();
      ctx.translate(rx * 0.78, -ry * 1.62 - pumpY);
      ctx.rotate(0.18 + shakeR);
      ctx.strokeStyle = outlineCol;
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(0, 7.5); ctx.lineTo(0, -7.2); ctx.stroke();
      ctx.strokeStyle = ckProp.weapon;
      ctx.lineWidth = 1.45;
      ctx.beginPath(); ctx.moveTo(0, 7.5); ctx.lineTo(0, -7.2); ctx.stroke();
      ctx.strokeStyle = outlineCol;
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(-4.0, -11.5); ctx.quadraticCurveTo(-4.0, -6.8, 0, -6.8); ctx.quadraticCurveTo(4.0, -6.8, 4.0, -11.5); ctx.stroke();
      ctx.strokeStyle = ckProp.weapon;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();
    } else if (nori.expr === "read" && nori.moveMix < 0.15) {
      const nod = Math.sin(nori.clock * 3.8) * 0.6;
      ctx.save();
      ctx.translate(0, -ry * 0.24 + nod);
      ctx.fillStyle = ckProp.weapon;
      ctx.strokeStyle = outlineCol;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-7.2, 2.2); ctx.lineTo(-6.2, -4.6); ctx.lineTo(0, -3.4);
      ctx.lineTo(6.2, -4.6); ctx.lineTo(7.2, 2.2); ctx.lineTo(0, 3.2); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#FFFDF6";
      ctx.beginPath();
      ctx.moveTo(-5.8, 1.3); ctx.lineTo(-5.1, -3.9); ctx.lineTo(0, -2.8);
      ctx.lineTo(5.1, -3.9); ctx.lineTo(5.8, 1.3); ctx.lineTo(0, 2.2); ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = outlineCol; ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.moveTo(0, -3.0); ctx.lineTo(0, 2.4); ctx.stroke();
      // 2 cục tay tròn mochi nhỏ xíu kẹp chặt 2 bên mép quyển manga!
      ctx.fillStyle = "#FFFDFB";
      ctx.strokeStyle = outlineCol;
      ctx.lineWidth = 1.25;
      [-6.8, 6.8].forEach((px0, idx) => {
        ctx.beginPath();
        ctx.ellipse(px0, -0.4, 2.0, 1.55, idx === 0 ? -0.25 : 0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
      ctx.restore();
    }
  }

  // 2 trái tim trên tay khi tung tim ("love")
  if (!_ckSpriteDrawn && showArms && nori.expr === "love") {
    const ha = Math.min(1, nori.exprTimer * 1.5);
    drawNoriHeart(ctx, -rx * 1.15, -ry * 1.24 + armWave, 3.2, outlineCol, ha);
    drawNoriHeart(ctx, rx * 1.15, -ry * 1.24 - armWave, 3.2, outlineCol, ha);
  }

  // Mũ ngủ nhỏ siêu cute khi ngủ ban đêm (23h–5h), hoặc Mũ Phù thủy / Chiếc Nhẫn Chúa lúc thức!
  if (!_ckSpriteDrawn && nori.sleepMix > 0.55 && isLateNightHour()) {
    const isWzCap = isWizardSurface();
    const isLtCap = isLotrSurface();
    const wpCap = isWzCap ? getWizardPropPalette() : null;
    const lpCap = isLtCap ? getLotrPropPalette() : null;
    ctx.save();
    ctx.translate(-1.5, -ry * 1.85);
    ctx.rotate(-0.18);
    ctx.fillStyle = _isCkMain ? "#F28EA8" : isWzCap ? wpCap.scarfA : isLtCap ? lpCap.cloak : "#5A7FD6";
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.moveTo(-5.5, 1.2);
    ctx.quadraticCurveTo(-1.0, -7.2, 7.2, -3.5);
    ctx.quadraticCurveTo(3.2, -0.4, 4.8, 1.4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (isWzCap || isLtCap) {
      ctx.fillStyle = isWzCap ? wpCap.goldHi : lpCap.ringHi;
      ctx.beginPath();
      ctx.arc(-0.8, -2.1, 0.9, 0, Math.PI * 2);
      ctx.arc(2.6, -2.5, 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
    // Cục bông trắng / vàng đầu mũ
    ctx.fillStyle = isWzCap ? wpCap.gold : isLtCap ? lpCap.ring : "#FFFFFF";
    ctx.beginPath();
    ctx.arc(7.6, -3.4, 2.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (isWizardSurface() && !gearDetached) {
    drawNoriWizardHat(ctx, rx, ry, outlineCol, nori.clock, 0, getWizardCharForSlot("main"));
  } else if (isLotrSurface() && !gearDetached) {
    drawNoriLotrHeadgear(ctx, getLotrCharForSlot("main"), rx, ry, outlineCol, nori.clock, 0);
  }

  // PASS 4: KHUÔN MẶT NORI BIỂU CẢM (bỏ qua khi mặt nạ giáp Darth Vader hoặc khi đã dùng sprite gốc Chiikawa)
  if (!isVaderFull && !_ckSpriteDrawn) {
  const faceY = (_isCkMain ? -ry * 1.02 : -ry * 1.14) + nori.sleepMix * 1.8 + nori.tiredMix * 2.0;
  ctx.save();
  ctx.translate(faceShift, faceY);
  ctx.strokeStyle = pal.mouthLine;
  ctx.fillStyle = pal.eye;

  // Má hồng ửng cute + lông mày cong mảnh chuẩn Chiikawa gốc
  if (_isCkMain && nori.sleepMix < 0.7) {
    drawChiikawaCheeks(ctx, nori.expr === "pout" || nori.expr === "love" || nori.expr === "sparkle" || nori.expr === "chew" || nori.expr === "pet" || nori.expr === "dance" || nori.expr === "cry" ? 0.92 : 0.74, 1);
    if (nori.sleepMix < 0.55 && nori.tiredMix < 0.5 && nori.expr !== "pout" && nori.expr !== "pet" && nori.expr !== "cry" && nori.expr !== "brave") {
      drawChiikawaBrows(ctx, "chiikawa", outlineCol);
    }
  } else if (nori.sleepMix < 0.7) {
    ctx.fillStyle = pal.cheek;
    const blushA =
      nori.expr === "pout" || nori.expr === "love" || nori.expr === "sparkle" || nori.expr === "chew" || nori.expr === "pet"
        ? 0.76
        : 0.44 + nori.runMix * 0.24;
    ctx.globalAlpha = blushA;
    const cheekR = nori.expr === "chew" ? 2.7 + Math.abs(Math.sin(nori.clock * 14)) * 0.7 : 2.15;
    ctx.beginPath();
    ctx.ellipse(-7.8, 1.9, cheekR, 1.3, 0, 0, Math.PI * 2);
    ctx.ellipse(7.8, 1.9, cheekR, 1.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  const drawNoriEye = (ex, ey, rX = 2.05, rY = 2.3, sparkly = false) => {
    if (_isCkMain) {
      drawChiikawaExactEye(ctx, pal, ex, ey, rX, rY, sparkly);
      return;
    }
    if (pal.isBlack) {
      ctx.fillStyle = "#FFFDF7";
      ctx.beginPath();
      ctx.ellipse(ex, ey, rX * 1.05, rY * 1.05, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#1D1F28";
      ctx.beginPath();
      ctx.ellipse(ex + nori.faceDir * 0.3, ey, rX * 0.65, rY * 0.68, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.arc(ex - rX * 0.34, ey - rY * 0.34, sparkly ? 0.95 : 0.65, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = pal.eye;
      ctx.beginPath();
      ctx.ellipse(ex, ey, rX, rY, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.eyeShine;
      ctx.beginPath();
      ctx.arc(ex - rX * 0.32, ey - rY * 0.34, sparkly ? 0.98 : 0.65, 0, Math.PI * 2);
      ctx.fill();
      if (sparkly) {
        ctx.beginPath();
        ctx.arc(ex + rX * 0.3, ey + rY * 0.32, 0.52, 0, Math.PI * 2);
        ctx.fill();
      } else if (_isCkMain) {
        ctx.beginPath();
        ctx.arc(ex + rX * 0.28, ey + rY * 0.34, 0.42, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };

  // Miệng Nori gốc mềm rộng (riêng Chiikawa: miệng ω nhỏ gọn + nét cằm bé xíu chuẩn bản gốc)
  const drawNoriMouthW = (my = 0.75, spread = 2.65, openSmile = false, skipChin = false) => {
    ctx.strokeStyle = pal.mouthLine;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    if (_isCkMain) {
      drawChiikawaMouth(ctx, pal, {
        type: "w",
        my,
        w: Math.min(spread, openSmile ? 2.05 : 1.75),
        openSmile,
        withChin: !skipChin && !openSmile,
      });
      return;
    }
    if (openSmile) {
      ctx.fillStyle = pal.pink || "#FF8599";
      ctx.lineWidth = 1.35;
      ctx.beginPath();
      ctx.moveTo(-spread * 0.65, my + 0.9);
      ctx.quadraticCurveTo(0, my + 3.45, spread * 0.65, my + 0.9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.lineWidth = 1.55;
    ctx.beginPath();
    ctx.moveTo(-spread, my);
    ctx.quadraticCurveTo(-spread * 0.5, my + 2.0, 0, my + 0.3);
    ctx.quadraticCurveTo(spread * 0.5, my + 2.0, spread, my);
    ctx.stroke();
  };

  if (nori.expr === "pet") {
    // ĐƯỢC XOA ĐẦU: mắt nhắm lim dim ︶ ︶ ngang tầm mắt + miệng hạ xuống dưới cực phê!
    ctx.strokeStyle = pal.mouthLine;
    ctx.lineWidth = _isCkMain ? 1.55 : 1.75;
    ctx.beginPath();
    ctx.arc(-5.5, -0.8, 2.1, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(5.5, -0.8, 2.1, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    drawNoriMouthW(_isCkMain ? 1.45 : 1.75, _isCkMain ? 1.9 : 2.8);
  } else if (nori.sleepMix > 0.55) {
    // NGỦ: mắt nhắm + bong bóng mũi phồng xẹp
    ctx.strokeStyle = pal.mouthLine;
    ctx.lineWidth = _isCkMain ? 1.5 : 1.65;
    ctx.beginPath();
    ctx.arc(-5.4, -0.65, 2.05, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(5.4, -0.65, 2.05, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    drawNoriMouthW(_isCkMain ? 1.4 : 1.65, _isCkMain ? 1.8 : 2.1);

    const bubR = 1.8 + (Math.sin(nori.clock * 2.4) * 0.5 + 0.5) * 2.0;
    ctx.fillStyle = "rgba(180, 232, 255, 0.55)";
    ctx.strokeStyle = pal.mouthLine;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.arc(3.8, 1.2, bubR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
    ctx.beginPath();
    ctx.arc(3.8 - bubR * 0.3, 1.2 - bubR * 0.3, bubR * 0.28, 0, Math.PI * 2);
    ctx.fill();
  } else if (nori.tiredMix > 0.5) {
    ctx.strokeStyle = pal.mouthLine;
    ctx.lineWidth = 1.65;
    ctx.beginPath();
    ctx.moveTo(-7.0, -1.4);
    ctx.lineTo(-4.0, 1.3);
    ctx.moveTo(-4.0, -1.4);
    ctx.lineTo(-7.0, 1.3);
    ctx.moveTo(4.0, -1.4);
    ctx.lineTo(7.0, 1.3);
    ctx.moveTo(7.0, -1.4);
    ctx.lineTo(4.0, 1.3);
    ctx.stroke();

    const pant = Math.abs(Math.sin(nori.clock * 12));
    ctx.fillStyle = pal.pink;
    ctx.strokeStyle = pal.mouthLine;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(0, 2.7 + pant * 0.9, 2.3, 2.0 + pant * 1.0, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (nori.expr === "love") {
    ctx.strokeStyle = pal.mouthLine;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-7.6, -1.8);
    ctx.lineTo(-4.8, -0.1);
    ctx.lineTo(-7.6, 1.6);
    ctx.moveTo(7.6, -1.8);
    ctx.lineTo(4.8, -0.1);
    ctx.lineTo(7.6, 1.6);
    ctx.stroke();

    drawNoriMouthW(_isCkMain ? 0.55 : 0.65, _isCkMain ? 2.3 : 2.7, true);
  } else if (nori.expr === "happy" || nori.expr === "dance") {
    ctx.strokeStyle = pal.mouthLine;
    ctx.lineWidth = 1.75;
    ctx.beginPath();
    ctx.arc(-5.8, 0.9, 2.1, 1.15 * Math.PI, 1.85 * Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(5.8, 0.9, 2.1, 1.15 * Math.PI, 1.85 * Math.PI);
    ctx.stroke();
    drawNoriMouthW(_isCkMain ? 0.6 : 0.75, _isCkMain ? 2.28 : 2.7, true);
  } else if (nori.expr === "cry") {
    // Khóc nhè chuẩn anime Chiikawa: hồ nước mắt sáng bóng + giọt lệ lăn dài xuống 2 má + mày lo lắng + miệng mếu run!
    const cryEx = _isCkMain ? 5.0 : 5.5;
    [-cryEx, cryEx].forEach((ex, idx) => {
      const side = idx === 0 ? -1 : 1;
      drawNoriEye(ex, _isCkMain ? -0.95 : -0.25, _isCkMain ? 1.95 : 2.18, _isCkMain ? 2.05 : 2.28, true);
      ctx.fillStyle = "rgba(150, 224, 255, 0.94)";
      ctx.beginPath();
      ctx.ellipse(ex, 1.35, 1.85, 0.88, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.arc(ex - 0.55, 1.12, 0.52, 0, Math.PI * 2);
      ctx.fill();
      // Giọt lệ lăn đều trượt xuống má
      const fallP = (nori.clock * 1.8 + idx * 0.45) % 1;
      const dropX = ex + side * (1.75 + fallP * 0.55);
      const dropY = 1.65 + fallP * 3.8;
      ctx.save();
      ctx.globalAlpha = Math.sin(fallP * Math.PI);
      ctx.fillStyle = "#AEE4FF";
      ctx.strokeStyle = pal.mouthLine;
      ctx.lineWidth = 0.65;
      ctx.beginPath();
      ctx.ellipse(dropX, dropY, 0.92, 1.25, side * -0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });
    ctx.strokeStyle = pal.mouthLine;
    ctx.lineWidth = 0.58;
    ctx.beginPath();
    ctx.moveTo(-6.2, -3.5);
    ctx.quadraticCurveTo(-4.9, -3.6, -3.7, -4.4);
    ctx.moveTo(6.2, -3.5);
    ctx.quadraticCurveTo(4.9, -3.6, 3.7, -4.4);
    ctx.stroke();
    drawChiikawaMouth(ctx, pal, { type: "teary", my: 0.65 });
  } else if (nori.expr === "brave") {
    if (nori.ckWandMood === "scared") {
      // Cầm gậy hồng nhưng SỢ RUN RẨY chuẩn tính cách Chiikawa: mắt long lanh rưng rưng + mày lo lắng mỏng + mồ hôi + miệng run!
      [-4.9, 4.9].forEach((ex) => {
        drawNoriEye(ex, -0.95, 2.15, 2.22, false);
        ctx.fillStyle = "rgba(155, 226, 255, 0.88)";
        ctx.beginPath();
        ctx.ellipse(ex, 0.65, 1.55, 0.68, 0, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.strokeStyle = pal.mouthLine;
      ctx.lineWidth = 0.58;
      ctx.beginPath();
      ctx.moveTo(-6.2, -3.5);
      ctx.quadraticCurveTo(-4.9, -3.7, -3.7, -4.4);
      ctx.moveTo(6.2, -3.5);
      ctx.quadraticCurveTo(4.9, -3.7, 3.7, -4.4);
      ctx.stroke();
      // Giọt mồ hôi xanh nhỏ bên thái dương trái
      const swY = -4.2 + Math.sin(nori.clock * 9) * 0.6;
      ctx.fillStyle = "#8EDBFF";
      ctx.strokeStyle = "#3A78A8";
      ctx.lineWidth = 0.65;
      ctx.beginPath();
      ctx.moveTo(-9.2, swY - 1.6);
      ctx.quadraticCurveTo(-10.5, swY + 0.7, -9.2, swY + 1.4);
      ctx.quadraticCurveTo(-7.9, swY + 0.7, -9.2, swY - 1.6);
      ctx.fill();
      ctx.stroke();
      drawChiikawaMouth(ctx, pal, { type: "wavy", my: 0.75 });
    } else {
      // Cầm gậy hồng CƯỜI TƯƠI vui vẻ chuẩn phim ("Yatta! / Ei! Oh!"): mắt long lanh + mày cong mỏng dịu + miệng cười mở hồng!
      drawNoriEye(-4.9, -0.95, 2.18, 2.25, true);
      drawNoriEye(4.9, -0.95, 2.18, 2.25, true);
      drawChiikawaBrows(ctx, "chiikawa", outlineCol);
      drawNoriMouthW(0.65, 1.95, true);
    }
  } else if (nori.expr === "sparkle") {
    if (_isCkMain) {
      drawNoriEye(-4.9, -0.95, 2.22, 2.30, true);
      drawNoriEye(4.9, -0.95, 2.22, 2.30, true);
    } else {
      drawNoriEye(-5.8, -0.25, 2.45, 2.7, true);
      drawNoriEye(5.8, -0.25, 2.45, 2.7, true);
    }
    drawNoriMouthW(_isCkMain ? 0.65 : 0.75, _isCkMain ? 1.95 : 2.7, true);
  } else if (nori.expr === "question") {
    if (_isCkMain) {
      drawNoriEye(-4.9, -0.95, 2.15, 2.22, false);
      drawNoriEye(4.9, -0.95, 2.15, 2.22, false);
    } else {
      drawNoriEye(-5.8, -0.2, 2.05, 2.3, false);
      drawNoriEye(5.8, -0.2, 2.05, 2.3, false);
    }
    drawNoriMouthW(_isCkMain ? 0.85 : 0.8, _isCkMain ? 1.75 : 2.7);
  } else if (nori.expr === "blep") {
    ctx.strokeStyle = pal.mouthLine;
    ctx.lineWidth = _isCkMain ? 1.55 : 1.75;
    ctx.beginPath();
    if (_isCkMain) {
      ctx.moveTo(-6.3, -2.0);
      ctx.lineTo(-3.9, -0.9);
      ctx.lineTo(-6.3, 0.2);
    } else {
      ctx.moveTo(-7.4, -1.4);
      ctx.lineTo(-4.7, -0.1);
      ctx.lineTo(-7.4, 1.2);
    }
    ctx.stroke();
    if (_isCkMain) {
      drawNoriEye(4.9, -0.95, 2.15, 2.22, false);
    } else {
      drawNoriEye(5.8, -0.2, 2.05, 2.3, false);
    }
    drawNoriMouthW(_isCkMain ? 0.7 : 0.45, _isCkMain ? 1.75 : 2.8, false, true);
    const lick = Math.sin(nori.clock * 14) * (_isCkMain ? 0.28 : 0.4);
    ctx.fillStyle = pal.pink;
    ctx.strokeStyle = pal.mouthLine;
    ctx.lineWidth = _isCkMain ? 1.12 : 1.3;
    ctx.beginPath();
    ctx.ellipse((_isCkMain ? 1.35 : 2.0) + lick, _isCkMain ? 2.85 : 2.5, _isCkMain ? 1.15 : 1.7, _isCkMain ? 1.40 : 2.0, 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (nori.expr === "pout") {
    if (_isCkMain) {
      // Chiikawa không hung dữ: khi bị chọc nhiều sẽ phụng phịu mếu máo nhút nhát (mày lo lắng mỏng / \)!
      drawNoriEye(-4.9, -0.95, 2.10, 2.18, false);
      drawNoriEye(4.9, -0.95, 2.10, 2.18, false);
      ctx.strokeStyle = pal.mouthLine;
      ctx.lineWidth = 0.58;
      ctx.beginPath();
      ctx.moveTo(-6.2, -3.5);
      ctx.quadraticCurveTo(-4.9, -3.7, -3.7, -4.4);
      ctx.moveTo(6.2, -3.5);
      ctx.quadraticCurveTo(4.9, -3.7, 3.7, -4.4);
      ctx.stroke();
      drawChiikawaMouth(ctx, pal, { type: "wavy", my: 0.8 });
    } else {
      drawNoriEye(-5.6, 0.0, 1.9, 2.1, false);
      drawNoriEye(5.6, 0.0, 1.9, 2.1, false);
      ctx.strokeStyle = pal.mouthLine;
      ctx.lineWidth = 1.65;
      ctx.beginPath();
      ctx.moveTo(-7.4, -2.9);
      ctx.lineTo(-4.1, -1.8);
      ctx.moveTo(7.4, -2.9);
      ctx.lineTo(4.1, -1.8);
      ctx.moveTo(-2.2, 2.0);
      ctx.quadraticCurveTo(0, 0.3, 2.2, 2.0);
      ctx.stroke();
    }
  } else if (nori.expr === "gasp") {
    if (_isCkMain) {
      drawNoriEye(-4.9, -0.95, 2.18, 2.26, true);
      drawNoriEye(4.9, -0.95, 2.18, 2.26, true);
      drawChiikawaMouth(ctx, pal, { type: "o", my: 0.65 });
    } else {
      drawNoriEye(-6.0, -0.35, 2.1, 2.4, true);
      drawNoriEye(6.0, -0.35, 2.1, 2.4, true);
      ctx.fillStyle = pal.pink;
      ctx.strokeStyle = pal.mouthLine;
      ctx.lineWidth = 1.45;
      ctx.beginPath();
      ctx.ellipse(0, 2.0, 2.4, 2.9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (nori.expr === "chew") {
    if (_isCkMain) {
      drawNoriEye(-4.9, -0.95, 2.10, 2.18, false);
      drawNoriEye(4.9, -0.95, 2.10, 2.18, false);
    } else {
      drawNoriEye(-6.1, -0.25, 2.0, 2.2, false);
      drawNoriEye(6.1, -0.25, 2.0, 2.2, false);
    }
    const chY = Math.sin(nori.clock * 14) * 0.65;
    drawNoriMouthW(_isCkMain ? 0.65 + chY * 0.55 : 0.6 + chY, _isCkMain ? 1.85 : 2.5);
  } else {
    if (nori.blinkDur > 0) {
      ctx.strokeStyle = pal.mouthLine;
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(-7.4, 0);
      ctx.lineTo(-4.2, 0);
      ctx.moveTo(4.2, 0);
      ctx.lineTo(7.4, 0);
      ctx.stroke();
    } else if (_isCkMain && nori.expr === "read" && nori.moveMix < 0.15) {
      drawNoriEye(-4.9, -0.35, 2.08, 2.08, false);
      drawNoriEye(4.9, -0.35, 2.08, 2.08, false);
    } else if (_isCkMain) {
      drawNoriEye(-4.9, -0.95, 2.25, 2.34, false);
      drawNoriEye(4.9, -0.95, 2.25, 2.34, false);
    } else {
      drawNoriEye(-5.8, -0.2, 2.05, 2.3, false);
      drawNoriEye(5.8, -0.2, 2.05, 2.3, false);
    }
    drawNoriMouthW(_isCkMain ? 0.78 : 0.8, _isCkMain ? 1.72 : 2.75);
  }

  if (nori.sleepMix < 0.65) {
    if (!gearDetached) drawNoriSciFiVisor(ctx, nori.clock);
    drawNoriWizardFaceGear(ctx, pal, nori.clock, getWizardCharForSlot("main"));
    if (isLtNori && !nori.isPetting && nori.tiredMix < 0.5 && nori.blinkDur <= 0 && nori.expr !== "pet" && nori.expr !== "love" && nori.expr !== "happy") {
      drawNoriLotrCreatureEyes(ctx, getLotrCharForSlot("main"), nori.faceDir, nori.clock);
    }
  }

  ctx.restore(); // end face
  }

  // Đội mũ Darth Vader (chỉ ở theme Death Star, khi thức & không đang bị xoa đầu)
  if (isDarthVaderNori() && !gearDetached && nori.sleepMix < 0.55 && !nori.isPetting) {
    drawNoriDarthVaderHelmet(ctx, faceShift, ry, nori.clock, false);
  }

  // Vũ khí đặc trưng Trung Địa trên tay mèo Nori (Sting phát sáng xanh lam · Andúril · Cung Tiên · Dao Morgul)
  if (isLotrSurface() && nori.sleepMix < 0.55 && !nori.isPetting) {
    const ltSide = nori.moveMix > 0.15 ? nori.dir : 1;
    const ltSwing =
      nori.expr === "happy" || nori.expr === "love" || nori.expr === "sparkle"
        ? Math.sin(nori.clock * 15) * 0.28
        : nori.hopY < -1
        ? -ltSide * 0.24
        : 0;
    drawNoriLotrWeapon(ctx, {
      lotrChar: getLotrCharForSlot("main"),
      rx,
      ry,
      side: ltSide,
      clock: nori.clock,
      swing: ltSwing,
      moveMix: nori.moveMix,
      alert: nori.expr === "gasp" || nori.expr === "sparkle" || nori.expr === "pout",
      pawColor: pal.body,
      outlineCol,
    });
  }

  // Đũa phép & Đạo cụ Harry Potter trên tay mèo Nori!
  if (isWizardSurface() && nori.sleepMix < 0.55 && !nori.isPetting) {
    const wzSide = nori.moveMix > 0.15 ? nori.dir : 1;
    const wzSwing =
      nori.expr === "happy" || nori.expr === "love" || nori.expr === "sparkle"
        ? Math.sin(nori.clock * 15) * 0.30
        : nori.hopY < -1
        ? -wzSide * 0.24
        : 0;
    drawNoriWizardWeapon(ctx, {
      wizardChar: getWizardCharForSlot("main"),
      rx,
      ry,
      side: wzSide,
      clock: nori.clock,
      swing: wzSwing,
      moveMix: nori.moveMix,
      alert: nori.expr === "gasp" || nori.expr === "sparkle" || nori.expr === "happy" || nori.expr === "love",
      pawColor: pal.body,
      outlineCol,
    });
  }

  // Kiếm Laser Lightsaber cùng màu với theme Star Wars!
  if (isSciFiSurface() && nori.sleepMix < 0.55 && !nori.isPetting) {
    const saberSide = nori.moveMix > 0.15 ? nori.dir : 1;
    const excitedSwing =
      nori.expr === "happy" || nori.expr === "love" || nori.expr === "sparkle"
        ? Math.sin(nori.clock * 16) * 0.32
        : nori.hopY < -1
        ? -saberSide * 0.26
        : 0;
    drawNoriLightsaber(ctx, {
      rx,
      ry,
      side: saberSide,
      clock: nori.clock,
      swing: excitedSwing,
      length: 16.5,
      moveMix: nori.moveMix,
      pawColor: pal.body,
      outlineCol,
    });
  }


  if (nori.expr === "question" && nori.exprTimer > 0) {
    ctx.save();
    ctx.translate(0, -ry * 2.45 + Math.sin(nori.clock * 9) * 1.2);
    ctx.fillStyle = "#FF5A67";
    ctx.font = '700 11px "Be Vietnam Pro", sans-serif';
    ctx.textAlign = "center";
    ctx.fillText("?", 0, 0);
    ctx.restore();
  } else if (!_isCkMain && nori.expr === "pout" && nori.exprTimer > 0) {
    const pulse = 1 + Math.sin(nori.clock * 16) * 0.12;
    drawAngerMark(ctx, rx * 0.92, -ry * 1.88, 3.8 * pulse, Math.min(1, nori.exprTimer * 2));
  } else if (_isCkMain && !_ckSpriteDrawn && (nori.expr === "cry" || nori.expr === "dance") && nori.exprTimer > 0) {
    ctx.save();
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.05;
    ctx.globalAlpha = 0.65;
    const shv = Math.sin(nori.clock * 22) * 0.6;
    [-1, 1].forEach((s) => {
      ctx.beginPath();
      ctx.arc(s * (rx * 1.18 + shv), -ry * 1.05, 3.2, s > 0 ? -0.75 : Math.PI - 0.75, s > 0 ? 0.75 : Math.PI + 0.75);
      ctx.stroke();
    });
    ctx.restore();
  }

  ctx.restore(); // end nori transform
  } // end upright vs bellyup

  if (gearDetached && typeof drawNoriDroppedGear === "function") {
    const legLiftRef = 2.2 * Math.max(0, 1 - nori.sleepMix * 1.25 - nori.tiredMix * 1.05);
    const anchorBaseY = groundY - legLiftRef + nori.hopY - moveBob;
    const anchorFaceX = nori.x + wobbleX + nori.faceDir * 3.4;
    const anchorFaceY = anchorBaseY - 9.7 * 1.14 + nori.sleepMix * 1.8 + nori.tiredMix * 2.0;
    const anchorHeadX = nori.x + wobbleX - 0.6;
    const anchorHeadY = anchorBaseY - 9.7 * 1.84;
    drawNoriDroppedGear(ctx, {
      gear: nori.gearDrop,
      wizardChar: getWizardCharForSlot("main"),
      catX: nori.x + wobbleX,
      groundY,
      headX: anchorHeadX,
      headY: anchorHeadY,
      faceX: anchorFaceX,
      faceY: anchorFaceY,
      clock: nori.clock,
      outlineCol,
      canvasW: w,
    });
  }

  // 4. Particles phía trước
  nori.particles.forEach((p) => {
    if (p.kind === "dust") return;
    const a = Math.max(0, 1 - p.age / p.life);
    if (p.kind === "heart") {
      drawNoriHeart(ctx, p.x, p.y, p.size * (0.85 + (1 - a) * 0.25), outlineCol, a);
    } else if (p.kind === "star") {
      drawNoriSparkle(ctx, p.x, p.y, p.size * (0.7 + Math.sin(p.age * 14) * 0.25), a);
    } else if (p.kind === "sweat") {
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = "#9BE5FF";
      ctx.strokeStyle = outlineCol;
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - p.size * 1.3);
      ctx.quadraticCurveTo(p.x + p.size, p.y, p.x, p.y + p.size);
      ctx.quadraticCurveTo(p.x - p.size, p.y, p.x, p.y - p.size * 1.3);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else if (p.kind === "note" || p.kind === "exclaim") {
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color || "#FF7B89";
      ctx.font = '700 10.5px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText(p.text || "♪", p.x, p.y);
      ctx.restore();
    } else if (p.kind === "zzz") {
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = isDark ? "#EDEAE3" : "#4A4742";
      const sz = 7.0 + (1 - a) * 4.0;
      ctx.font = `700 ${sz.toFixed(1)}px "IBM Plex Mono", monospace`;
      ctx.fillText(p.text || "z", p.x, p.y);
      ctx.restore();
    }
  });

  ctx.restore();
}

let lastCatFrame = 0;
let lastCatDraw = 0;
let catRafId = null;
let _pendingAfterNoriMove = null;
let _pendingAfterNoriTimer = 0;

function flushAfterNoriMove() {
  clearTimeout(_pendingAfterNoriTimer);
  _pendingAfterNoriTimer = 0;
  const cb = _pendingAfterNoriMove;
  _pendingAfterNoriMove = null;
  if (typeof cb === "function") cb();
}

function scheduleAfterNoriMove(fn, maxWaitMs = 560) {
  clearTimeout(_pendingAfterNoriTimer);
  _pendingAfterNoriTimer = 0;
  _pendingAfterNoriMove = null;
  if (state.catEnabled === false || (nori.state !== "walk" && nori.state !== "run")) {
    _pendingAfterNoriTimer = setTimeout(fn, 16);
    return;
  }
  _pendingAfterNoriMove = fn;
  _pendingAfterNoriTimer = setTimeout(flushAfterNoriMove, maxWaitMs);
}

let _noriScrollY = window.scrollY || 0;
function shouldRunCatLoop() {
  if (document.hidden || state.catEnabled === false) return false;
  if (!catLoop._booksView) catLoop._booksView = document.getElementById("view-books");
  if (catLoop._booksView && !catLoop._booksView.classList.contains("active")) return false;
  if (modalBackdrop && modalBackdrop.classList.contains("open")) return false;
  if (_noriScrollY > 130 && nori.state !== "walk" && nori.state !== "run") return false;
  return true;
}

function stopCatLoop() {
  if (catRafId !== null) {
    cancelAnimationFrame(catRafId);
    catRafId = null;
  }
  lastCatFrame = 0;
}

function ensureCatLoop() {
  if (catRafId !== null) return;
  if (!shouldRunCatLoop()) return;
  lastCatFrame = 0;
  catRafId = requestAnimationFrame(catLoop);
}

function catLoop(ts) {
  if (!shouldRunCatLoop()) {
    catRafId = null;
    lastCatFrame = 0;
    return;
  }
  catRafId = requestAnimationFrame(catLoop);
  const gearMoving = Boolean(nori.gearDrop && ((nori.gearDrop.mix > 0.005 && nori.gearDrop.mix < 0.995) || (nori.gearDrop.bounceT > 0 && nori.gearDrop.bounceT < 1)));
  const isActiveAnim = nori.state !== "idle" || nori.expr !== "none" || nori.particles.length > 0 || Math.abs(nori.hopY) > 0.2 || nori.isPetting || Math.abs(nori.squash) > 0.008 || Math.abs(nori.squashV) > 0.08 || nori.moveMix > 0.02 || Math.abs(nori.tilt) > 0.008 || gearMoving;
  // Khi ngồi nghỉ yên giảm vẽ xuống ~20fps để 0% tranh GPU với kệ sách; khi chạy/chạm giữ trọn 60fps mượt tuyệt đối
  if (!isActiveAnim && ts - lastCatDraw < 48) return;
  const maxDt = (nori.state === "walk" || nori.state === "run") ? 0.020 : isActiveAnim ? 0.025 : 0.04;
  const dt = lastCatFrame ? Math.min(maxDt, Math.max(0.004, (ts - lastCatFrame) / 1000)) : 0.016;
  lastCatFrame = ts;
  lastCatDraw = ts;
  updateNoriPhysics(dt);
  drawNoriScene();
}

window.addEventListener("scroll", () => {
  _noriScrollY = window.scrollY || 0;
  if (_noriScrollY <= 130 && catRafId === null && shouldRunCatLoop()) {
    ensureCatLoop();
  }
}, { passive: true });

let _shelfResizeTimer = 0;
window.addEventListener("resize", () => {
  resizeCatCanvas();
  if (cabinetActiveStage && cabinetActiveStage.isConnected) {
    cabinetStageW = cabinetActiveStage.clientWidth || 320;
    cabinetStageH = cabinetActiveStage.clientHeight || 376;
    cabinetNeedsLayout = true;
    if (typeof refreshCabinetStaticBg === "function") refreshCabinetStaticBg();
    syncCabinetCatSize(true);
    syncCabinetDustSize(true);
  }
  if (appReady && state.bookView === "shelf") {
    clearTimeout(_shelfResizeTimer);
    _shelfResizeTimer = setTimeout(() => {
      const c = document.getElementById("booksContainer");
      if (!c) return;
      const w = Math.max(300, Math.min(1080, (c.clientWidth || window.innerWidth - 32) - 8));
      const nextCols = w < 500 ? 7 : Math.max(8, Math.floor((w + 6) / 57));
      if (nextCols !== window._lastShelfCols) renderBooks();
    }, 120);
  }
}, { passive: true });

/* ===== nori-universe.js (Mèo Gác Két · Mèo Trốn Tìm · Mèo Thợ Săn · Mèo Soi Kính Lúp) ===== */

function getExactNoriPalette() {
  const pal = (typeof CAT_COLORS !== "undefined" && typeof getNoriColorKey === "function" && CAT_COLORS[getNoriColorKey()]) || {
    body: "#59CBF0",
    belly: "#FFFFFF",
    ink: "#363740",
    inkDark: "#24262E",
    eye: "#2C2D35",
    eyeShine: "#FFFFFF",
    mouthLine: "#2C2D35",
    pink: "#FF7B89",
    cheek: "#FF9AA6",
    isBlack: false,
  };
  const outlineCol = (typeof isDarkTheme === "function" && isDarkTheme() && pal.inkDark) ? pal.inkDark : pal.ink;
  return { pal, outlineCol };
}

// Vẽ con mèo Nori chuẩn 1:1 theo nori.js (tỷ lệ rx=16.6, ry=9.7, nét 4.2, đứng đủ 4 chân!)
let _noriSurfCache = { surf: "", theme: "", scifiPal: null, wizardPal: null, lotrPal: null, chiikawaPal: null };
window._syncNoriSurfaceCache = function () {
  _noriSurfCache.surf = window._cachedSurface || document.documentElement.getAttribute("data-surface") || "classic";
  _noriSurfCache.theme = window._cachedTheme || document.documentElement.getAttribute("data-theme") || "light";
  _noriSurfCache.scifiPal = null;
  _noriSurfCache.wizardPal = null;
  _noriSurfCache.lotrPal = null;
  _noriSurfCache.chiikawaPal = null;
};
function _ensureNoriSurfCache() {
  if (!_noriSurfCache.surf) window._syncNoriSurfaceCache();
  return _noriSurfCache;
}

function isSciFiSurface() {
  return _ensureNoriSurfCache().surf === "scifi";
}

function isDarthVaderNori() {
  return isSciFiSurface() && (_ensureNoriSurfCache().theme || "light") === "dark";
}

function getSciFiPropPalette() {
  const c = _ensureNoriSurfCache();
  if (c.scifiPal) return c.scifiPal;
  const th = c.theme || "light";
  const isMid = th === "midnight";  // Rebel Base (Jedi Cyan)
  const isDark = th === "dark";     // Death Star (Sith Crimson · Darth Vader)
  const isSand = th === "sand";     // Tatooine (Binary Sun Amber)
  c.scifiPal = {
    isMid,
    isDark,
    isSand,
    isVader: isDark,
    led: isMid ? "#38BDF8" : isDark ? "#FF2E3A" : isSand ? "#EA7C14" : "#D92626",
    ledRgb: isMid ? "56, 189, 248" : isDark ? "255, 46, 58" : isSand ? "234, 124, 20" : "217, 38, 38",
    saber: isMid ? "#38BDF8" : isDark ? "#FF2636" : isSand ? "#F59E0B" : "#E02424",
    saberRgb: isMid ? "56, 189, 248" : isDark ? "255, 38, 54" : isSand ? "245, 158, 11" : "224, 36, 36",
    saberCore: isMid ? "#F0FBFF" : isDark ? "#FFF2F3" : isSand ? "#FFFCE6" : "#FFF2F2",
    core: isMid ? "#E6F8FF" : isDark ? "#FFE0E2" : isSand ? "#FFF3D4" : "#FFD8D8",
    coreRgb: isMid ? "230, 248, 255" : isDark ? "255, 224, 226" : isSand ? "255, 243, 212" : "255, 216, 216",
    energy: isMid ? "#38E8C6" : isDark ? "#38D68C" : isSand ? "#2E9E66" : "#149664",
    energyHi: isMid ? "#C8FFF4" : isDark ? "#C6FFE6" : isSand ? "#D8FBE8" : "#C8FCE4",
    energyRgb: isMid ? "56, 232, 198" : isDark ? "56, 214, 140" : isSand ? "46, 158, 102" : "20, 150, 100",
    warn: isMid ? "#F5B841" : isDark ? "#F59E0B" : isSand ? "#D97706" : "#D98A12",
    metal: isMid ? "#14243D" : isDark ? "#181C24" : isSand ? "#4D3B28" : "#243144",
    metalLight: isMid ? "#2B4A76" : isDark ? "#323A4A" : isSand ? "#7A6044" : "#4A5A70",
    metalDark: isMid ? "#071020" : isDark ? "#080A0F" : isSand ? "#2A1F14" : "#121A26",
    rim: isMid ? "#78A8DC" : isDark ? "#6C788C" : isSand ? "#B89468" : "#7D8EA6",
    frameCol: isMid ? "#122138" : isDark ? "#161A22" : isSand ? "#3A2C1D" : "#1E293B",
    visorRim: isMid ? "#4F82BC" : isDark ? "#465062" : isSand ? "#9C7A52" : "#56677F",
  };
  return c.scifiPal;
}

// Bàn phím + Màn hình Hologram LED đỏ bay lơ lửng (dùng cho Mèo Thợ Săn & Mèo Ăn Mừng ở theme Phi thuyền)
function drawSciFiHoloTerminal(ctx, lx, ly, clock, leftSlap = 0, rightSlap = 0, isCeleb = false) {
  const sp = getSciFiPropPalette();
  const hover = Math.sin(clock * 4.6) * 0.75;
  const pulse = 0.72 + 0.28 * Math.sin(clock * 11);

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // 1. Đế máy chiếu Hologram hợp kim đen vát cạnh nằm sát sàn
  ctx.fillStyle = sp.metal;
  ctx.strokeStyle = sp.metalDark;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(lx - 2.5, ly - 0.6);
  ctx.lineTo(lx - 0.8, ly - 3.2);
  ctx.lineTo(lx + 14.4, ly - 3.2);
  ctx.lineTo(lx + 16.0, ly - 0.6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Khe phát tia LED đỏ trên đỉnh đế chiếu
  ctx.fillStyle = sp.led;
  ctx.fillRect(lx + 1.8, ly - 3.2, 10.0, 1.35);
  ctx.fillStyle = sp.core;
  ctx.fillRect(lx + 4.4, ly - 3.0, 4.8, 0.75);

  // 2. Chùm tia chiếu Hologram đỏ hắt lên không trung & hắt nhẹ lên visor mèo
  const coneG = ctx.createLinearGradient(lx + 6, ly - 3, lx + 6, ly - 24);
  coneG.addColorStop(0, `rgba(${sp.ledRgb}, ${(0.34 * pulse).toFixed(3)})`);
  coneG.addColorStop(0.55, `rgba(${sp.ledRgb}, ${(0.14 * pulse).toFixed(3)})`);
  coneG.addColorStop(1, `rgba(${sp.ledRgb}, 0)`);
  ctx.fillStyle = coneG;
  ctx.beginPath();
  ctx.moveTo(lx + 1.5, ly - 3.2);
  ctx.lineTo(lx - 5.5, ly - 15.5);
  ctx.lineTo(lx + 21.5, ly - 23.0);
  ctx.lineTo(lx + 12.2, ly - 3.2);
  ctx.closePath();
  ctx.fill();

  // 3. Bàn phím Hologram LED đỏ bay lơ lửng ngay dưới 2 bàn tay gõ của Nori
  const kbY = ly - 7.8 + hover;
  ctx.save();
  ctx.fillStyle = `rgba(${sp.ledRgb}, 0.24)`;
  ctx.strokeStyle = sp.led;
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  ctx.moveTo(lx - 6.8, kbY + 1.8);
  ctx.lineTo(lx - 3.4, kbY - 2.4);
  ctx.lineTo(lx + 11.4, kbY - 2.4);
  ctx.lineTo(lx + 8.6, kbY + 1.8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Các phím LED đỏ phát sáng nhấp nháy đúng nhịp tay trái/phải vỗ phím
  const activeKeyL = Math.floor(clock * 14) % 3;
  const activeKeyR = (Math.floor(clock * 14) + 2) % 3;
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 4; col++) {
      const kx = lx - 3.8 + col * 3.1 - row * 1.1;
      const ky = kbY - 1.5 + row * 1.8;
      const hit = isCeleb
        ? (col + row + Math.floor(clock * 12)) % 2 === 0
        : (leftSlap && col === activeKeyL) || (rightSlap && col === activeKeyR + 1);
      ctx.fillStyle = hit ? sp.core : sp.led;
      ctx.globalAlpha = hit ? 0.98 : 0.62;
      ctx.fillRect(kx, ky, 2.0, 0.95);
    }
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  // 4. Màn hình HUD Hologram đỏ bay phía trước (vát góc + thanh dữ liệu chạy)
  const scX = lx + 11.2;
  const scY = ly - 16.2 + hover * 1.15;
  ctx.save();
  ctx.translate(scX, scY);
  ctx.transform(1, -0.14, -0.18, 1, 0, 0);

  // Nền màn hình đỏ trong suốt
  ctx.fillStyle = `rgba(${sp.ledRgb}, 0.18)`;
  ctx.fillRect(-1.5, -5.2, 11.2, 10.6);

  // 4 góc kẹp khung HUD sắc nét
  ctx.strokeStyle = sp.led;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(-1.5, -2.5); ctx.lineTo(-1.5, -5.2); ctx.lineTo(1.4, -5.2);
  ctx.moveTo(6.8, -5.2); ctx.lineTo(9.7, -5.2); ctx.lineTo(9.7, -2.5);
  ctx.moveTo(-1.5, 2.7); ctx.lineTo(-1.5, 5.4); ctx.lineTo(1.4, 5.4);
  ctx.moveTo(6.8, 5.4); ctx.lineTo(9.7, 5.4); ctx.lineTo(9.7, 2.7);
  ctx.stroke();

  // Dòng dữ liệu / biểu đồ nhịp chạy trên màn hình HUD đỏ
  for (let i = 0; i < 3; i++) {
    const bw = 3.2 + ((Math.sin(clock * 9 + i * 2.1) * 0.5 + 0.5) * 4.4);
    ctx.fillStyle = i === 0 ? sp.core : sp.led;
    ctx.globalAlpha = i === 0 ? 0.95 : 0.82;
    ctx.fillRect(0.2, -3.2 + i * 2.6, bw, 1.15);
  }
  // Tia quét ngang scanline
  const scanY = -4.6 + ((clock * 14) % 9.2);
  ctx.fillStyle = sp.core;
  ctx.globalAlpha = 0.72;
  ctx.fillRect(-1.0, scanY, 10.2, 0.75);
  ctx.restore();

  ctx.restore();
}

function drawNoriSciFiVisor(ctx, clock = 0, opts = null) {
  if (!isSciFiSurface()) return;
  if (isDarthVaderNori() && !(opts && opts.forceVisor)) return;
  const standby = Boolean(opts && opts.standby);
  const sp = getSciFiPropPalette();
  const ledCol = sp.led;
  const ledCore = sp.core;
  const frameCol = sp.frameCol;
  const rimCol = sp.visorRim;

  ctx.save();
  // Kính visor blackout đặc ruột (bỏ ctx.clip() & createLinearGradient mỗi frame để 60fps tuyệt đối trên iPhone!)
  ctx.beginPath();
  ctx.moveTo(-9.6, -3.6);
  ctx.lineTo(9.6, -3.6);
  ctx.lineTo(10.8, -2.0);
  ctx.lineTo(10.1, 1.5);
  ctx.lineTo(8.2, 2.7);
  ctx.lineTo(2.0, 2.7);
  ctx.lineTo(0, 1.55);
  ctx.lineTo(-2.0, 2.7);
  ctx.lineTo(-8.2, 2.7);
  ctx.lineTo(-10.1, 1.5);
  ctx.lineTo(-10.8, -2.0);
  ctx.closePath();

  ctx.fillStyle = frameCol;
  ctx.fill();

  ctx.strokeStyle = rimCol;
  ctx.lineWidth = 1.15;
  ctx.stroke();

  // Ánh bóng mảnh viền trên kính (nằm gọn trong biên kính, không cần ctx.clip!)
  ctx.fillStyle = "rgba(255, 255, 255, 0.10)";
  ctx.fillRect(-9.2, -3.1, 18.4, 1.0);

  // Khe quét laser đỏ/cam kẹp gọn trong [-9.2, 9.2]
  ctx.fillStyle = ledCol;
  ctx.globalAlpha = 0.34;
  ctx.fillRect(-9.2, -1.15, 18.4, 1.8);

  if (standby) {
    ctx.globalAlpha = 0.30 + 0.25 * Math.sin(clock * 2.4);
    ctx.fillStyle = ledCol;
    ctx.fillRect(-4.2, -1.0, 8.4, 1.4);
  } else {
    const sweep = Math.sin(clock * 2.8) * 6.0;
    const x1 = Math.max(-9.2, sweep - 3.6);
    const x2 = Math.min(9.2, sweep + 3.6);
    ctx.globalAlpha = 0.96;
    ctx.fillStyle = ledCol;
    if (x2 > x1) ctx.fillRect(x1, -1.15, x2 - x1, 1.8);
    const c1 = Math.max(-9.0, sweep - 1.5);
    const c2 = Math.min(9.0, sweep + 1.5);
    ctx.fillStyle = ledCore;
    if (c2 > c1) ctx.fillRect(c1, -0.85, c2 - c1, 1.15);
  }
  ctx.globalAlpha = 1;

  // Đèn chấm tín hiệu vuông ở gọng phải
  ctx.fillStyle = ledCol;
  ctx.fillRect(8.8, -2.4, 1.9, 1.9);
  ctx.restore();
}


// =========================================================================
// DARTH VADER NORI (CHỈ BIẾN HÌNH KHI Ở PHE DEATH STAR) & KIẾM LASER LIGHTSABER CÙNG MÀU THEME
// =========================================================================

// Áo choàng đen Sith + Giáp vai + Đai lưng + Hộp điều khiển sự sống TRÙM KÍN TOÀN THÂN Darth Vader
function drawNoriDarthVaderSuit(ctx, rx, ry, faceShift, outlineCol, clock = 0, backView = false, fullCover = true) {
  if (!isDarthVaderNori()) return;
  const yNeck = fullCover ? -ry * 1.02 : -ry * 0.56;
  const xHalf = rx * 1.08;
  const shift = backView ? 0 : faceShift * 0.45;
  const sway = Math.sin(clock * 4.2) * 0.65;

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (backView) {
    // Góc quay lưng: Áo choàng đen Sith trùm kín toàn bộ lưng, 2 bên hông và sát chân
    const capeG = ctx.createLinearGradient(0, -ry * 1.35, 0, 2.2);
    capeG.addColorStop(0, "#1A1E2A");
    capeG.addColorStop(0.55, "#10131B");
    capeG.addColorStop(1, "#090B10");
    ctx.fillStyle = capeG;
    ctx.strokeStyle = "#525E75";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-xHalf * 0.92, -ry * 1.24);
    ctx.quadraticCurveTo(0, -ry * 1.42, xHalf * 0.92, -ry * 1.24);
    ctx.bezierCurveTo(xHalf * 1.15, -ry * 0.68, xHalf * 1.14 + sway * 0.4, -ry * 0.12, xHalf * 1.04 + sway * 0.6, 2.0);
    ctx.quadraticCurveTo(0, 3.0, -xHalf * 1.04 + sway * 0.4, 2.0);
    ctx.bezierCurveTo(-xHalf * 1.14 + sway * 0.2, -ry * 0.12, -xHalf * 1.15, -ry * 0.68, -xHalf * 0.92, -ry * 1.24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Đường gấp vải sáng nhẹ trên áo choàng đen
    ctx.strokeStyle = "rgba(180, 198, 224, 0.22)";
    ctx.lineWidth = 0.95;
    ctx.beginPath();
    ctx.moveTo(-xHalf * 0.44, -ry * 0.95);
    ctx.quadraticCurveTo(-xHalf * 0.52, -ry * 0.25, -xHalf * 0.38, 1.5);
    ctx.moveTo(0, -ry * 1.02);
    ctx.quadraticCurveTo(sway * 0.3, -ry * 0.25, sway * 0.4, 1.9);
    ctx.moveTo(xHalf * 0.44, -ry * 0.95);
    ctx.quadraticCurveTo(xHalf * 0.52, -ry * 0.25, xHalf * 0.38, 1.5);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (fullCover) {
    // 1. Áo choàng đen Sith trùm kín 100% toàn bộ thân, 2 bên hông và sát đáy chân mèo
    const capeG = ctx.createLinearGradient(0, -ry * 1.32, 0, 2.2);
    capeG.addColorStop(0, "#1C212E");
    capeG.addColorStop(0.45, "#11141C");
    capeG.addColorStop(1, "#090B10");
    ctx.fillStyle = capeG;
    ctx.strokeStyle = "#525E75";
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.moveTo(-xHalf * 0.92, -ry * 1.20);
    ctx.quadraticCurveTo(shift * 0.5, -ry * 1.44, xHalf * 0.92, -ry * 1.20);
    ctx.bezierCurveTo(xHalf * 1.16, -ry * 0.70, xHalf * 1.16 + sway * 0.35, -ry * 0.14, xHalf * 1.04 + sway * 0.45, 1.9);
    ctx.quadraticCurveTo(shift * 0.4, 2.7, -xHalf * 1.04 + sway * 0.3, 1.9);
    ctx.bezierCurveTo(-xHalf * 1.16 + sway * 0.2, -ry * 0.14, -xHalf * 1.16, -ry * 0.70, -xHalf * 0.92, -ry * 1.20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 2. Giáp vai có vân sọc đặc trưng (Shoulder Pauldrons) hai bên cổ/vai
    [-1, 1].forEach((side) => {
      ctx.fillStyle = "#202634";
      ctx.strokeStyle = "#5E6B84";
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(shift + side * 4.2, -ry * 1.06);
      ctx.quadraticCurveTo(side * xHalf * 0.78, -ry * 1.18, side * xHalf * 1.04, -ry * 0.64);
      ctx.quadraticCurveTo(side * xHalf * 0.94, -ry * 0.38, shift + side * 6.8, -ry * 0.50);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Nếp gấp vải áo choàng 2 bên sườn
      ctx.strokeStyle = "rgba(176, 194, 224, 0.20)";
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(side * xHalf * 0.78, -ry * 0.44);
      ctx.quadraticCurveTo(side * xHalf * 0.88, -ry * 0.08, side * xHalf * 0.74, 1.45);
      ctx.stroke();
    });

    // 3. Khối giáp ngực tối liền khối + Dây xích bạc cổ áo choàng
    ctx.fillStyle = "#141822";
    ctx.beginPath();
    ctx.moveTo(shift - 8.2, -ry * 0.86);
    ctx.lineTo(shift + 8.2, -ry * 0.86);
    ctx.lineTo(shift + 9.4, 1.4);
    ctx.quadraticCurveTo(shift, 2.0, shift - 9.4, 1.4);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "#A4B2C8";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(shift - 5.2, -ry * 0.82);
    ctx.quadraticCurveTo(shift, -ry * 0.68, shift + 5.2, -ry * 0.82);
    ctx.stroke();

    // 4. Đai lưng chiến thuật (Utility Belt) & khóa bạc ở phần bụng dưới
    ctx.fillStyle = "#1E2432";
    ctx.strokeStyle = "#5B677E";
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.roundRect(shift - 8.6, -1.0, 17.2, 2.1, 0.7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#9BA8C0";
    ctx.fillRect(shift - 1.6, -0.75, 3.2, 1.6);
    ctx.fillStyle = "#3A4458";
    ctx.fillRect(shift - 6.8, -0.7, 2.6, 1.5);
    ctx.fillRect(shift + 4.2, -0.7, 2.6, 1.5);
  } else {
    // Chế độ cởi mũ (khi ngủ / được xoa đầu): áo choàng đen vẫn phủ kín thân dưới & vai nhưng để hở mặt mèo
    ctx.fillStyle = "#12151D";
    ctx.strokeStyle = "#4E5A70";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-xHalf * 0.96, yNeck - 1.2);
    ctx.quadraticCurveTo(-xHalf * 0.42 + shift * 0.4, yNeck + 1.2, shift, yNeck + 1.8);
    ctx.quadraticCurveTo(xHalf * 0.42 + shift * 0.4, yNeck + 1.2, xHalf * 0.96, yNeck - 1.2);
    ctx.quadraticCurveTo(xHalf * 1.10, yNeck + 3.8, xHalf * 0.96, 1.5);
    ctx.quadraticCurveTo(shift, 2.2, -xHalf * 0.96, 1.5);
    ctx.quadraticCurveTo(-xHalf * 1.10, yNeck + 3.8, -xHalf * 0.96, yNeck - 1.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = "#9BA8BE";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(shift - 4.4, yNeck + 1.6);
    ctx.quadraticCurveTo(shift, yNeck + 2.8, shift + 4.4, yNeck + 1.6);
    ctx.stroke();
  }

  // 5. Hộp điều khiển sự sống (Chest Box) đặc trưng Darth Vader ngay chính giữa ngực!
  const bx = shift;
  const by = fullCover ? -3.8 : -2.6;
  ctx.fillStyle = "#171B24";
  ctx.strokeStyle = "#76849E";
  ctx.lineWidth = 0.95;
  ctx.beginPath();
  ctx.roundRect(bx - 4.3, by - 2.35, 8.6, 4.7, 1.0);
  ctx.fill();
  ctx.stroke();

  // 3 nút LED đặc trưng (Đỏ - Xanh lam - Xanh lục) + 2 thanh bạc
  const blink = 0.72 + 0.28 * Math.sin(clock * 6.5);
  ctx.globalAlpha = blink;
  ctx.fillStyle = "#FF2E3A";
  ctx.fillRect(bx - 3.1, by - 1.45, 1.85, 1.4);
  ctx.fillStyle = "#38BDF8";
  ctx.fillRect(bx - 0.9, by - 1.45, 1.85, 1.4);
  ctx.fillStyle = "#34D399";
  ctx.fillRect(bx + 1.3, by - 1.45, 1.75, 1.4);
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#A4B2C8";
  ctx.fillRect(bx - 2.9, by + 0.65, 2.2, 0.95);
  ctx.fillRect(bx + 0.7, by + 0.65, 2.2, 0.95);

  ctx.restore();
}

// Hình dáng chiếc Mũ & Mặt nạ Darth Vader (tâm (0,0) ở giữa mặt) — dùng cả khi đội lẫn khi văng ra lúc ngủ/lăn bụng!
function drawNoriDarthVaderHelmetShape(ctx, clock = 0, opts = null) {
  const backView = Boolean(opts && opts.backView);
  const standby = Boolean(opts && opts.standby);

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // 1. Vòm mũ đen bóng & hai cánh mũ loe chữ A kinh điển của Darth Vader
  const domeG = ctx.createLinearGradient(-11, -11, 11, 6);
  domeG.addColorStop(0, "#2C3240");
  domeG.addColorStop(0.38, "#151922");
  domeG.addColorStop(0.78, "#0C0E14");
  domeG.addColorStop(1, "#1C212C");

  ctx.fillStyle = domeG;
  ctx.strokeStyle = "#626E84";
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(0, -11.4);
  ctx.bezierCurveTo(6.8, -11.4, 9.8, -7.8, 10.2, -3.4);
  ctx.lineTo(13.6, 4.4);
  ctx.quadraticCurveTo(13.8, 5.8, 11.4, 5.8);
  ctx.lineTo(6.8, 5.2);
  ctx.lineTo(0, 6.2);
  ctx.lineTo(-6.8, 5.2);
  ctx.lineTo(-11.4, 5.8);
  ctx.quadraticCurveTo(-13.8, 5.8, -13.6, 4.4);
  ctx.lineTo(-10.2, -3.4);
  ctx.bezierCurveTo(-9.8, -7.8, -6.8, -11.4, 0, -11.4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Ánh bóng phản chiếu cong trên đỉnh vòm mũ đen bóng
  ctx.strokeStyle = "rgba(255, 255, 255, 0.28)";
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.arc(-1.8, -5.2, 5.4, Math.PI * 1.12, Math.PI * 1.56);
  ctx.stroke();

  // Sống mũ chạy dọc chính giữa đỉnh mũ
  ctx.strokeStyle = "rgba(176, 194, 220, 0.42)";
  ctx.lineWidth = 1.05;
  ctx.beginPath();
  ctx.moveTo(0, -11.2);
  ctx.lineTo(0, backView ? 5.6 : -2.2);
  ctx.stroke();

  // Gờ vành mũ ngang chạy vòng sang 2 cánh mũ
  ctx.strokeStyle = "#525D72";
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.moveTo(-10.0, -3.0);
  ctx.quadraticCurveTo(0, backView ? -1.4 : -1.0, 10.0, -3.0);
  ctx.stroke();

  if (backView) {
    // Gờ bảo vệ gáy phía sau mũ Darth Vader
    ctx.strokeStyle = "rgba(180, 198, 224, 0.24)";
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-11.4, 3.6);
    ctx.quadraticCurveTo(0, 5.0, 11.4, 3.6);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // 2. Mảng mặt nạ giữa (Cheek plates)
  ctx.fillStyle = "#10131A";
  ctx.beginPath();
  ctx.moveTo(-8.6, -2.6);
  ctx.lineTo(8.6, -2.6);
  ctx.lineTo(7.4, 4.8);
  ctx.lineTo(0, 5.8);
  ctx.lineTo(-7.4, 4.8);
  ctx.closePath();
  ctx.fill();

  // 3. Cặp kính mắt nghiêng ánh đỏ thẫm đặc trưng Darth Vader (có ánh glint sắc)
  const eyePulse = standby ? 0.35 : 0.72 + 0.28 * Math.sin(clock * 3.2);
  [-1, 1].forEach((side) => {
    ctx.fillStyle = "#2E090E";
    ctx.strokeStyle = `rgba(255, 62, 74, ${(0.58 * eyePulse).toFixed(2)})`;
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(side * 1.4, -0.6);
    ctx.lineTo(side * 7.4, -2.0);
    ctx.quadraticCurveTo(side * 8.1, 0.3, side * 6.0, 1.2);
    ctx.lineTo(side * 1.7, 0.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Chấm sáng đỏ-trắng nhỏ trên tròng kính
    if (!standby) {
      ctx.fillStyle = "rgba(255, 190, 196, 0.76)";
      ctx.beginPath();
      ctx.arc(side * 4.8, -0.7, 0.75, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // 4. Lưới thở hình tam giác (Triangular Respirator Grille) + 3 thanh bạc + 2 ống má
  ctx.fillStyle = "#1D222E";
  ctx.strokeStyle = "#8C9AB0";
  ctx.lineWidth = 0.95;
  ctx.beginPath();
  ctx.moveTo(0, 0.2);
  ctx.lineTo(5.2, 4.8);
  ctx.lineTo(-5.2, 4.8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 3 thanh thông gió bạc bên trong lưới thở tam giác
  ctx.strokeStyle = "#D4DFEE";
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(0, 1.3); ctx.lineTo(0, 4.5);
  ctx.moveTo(-2.1, 2.5); ctx.lineTo(-2.1, 4.5);
  ctx.moveTo(2.1, 2.5); ctx.lineTo(2.1, 4.5);
  ctx.stroke();

  // 2 chốt bạc 2 bên cằm + nút cằm
  ctx.fillStyle = "#B8C6DA";
  ctx.beginPath();
  ctx.arc(-5.2, 4.4, 1.0, 0, Math.PI * 2);
  ctx.arc(5.2, 4.4, 1.0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#5B677C";
  ctx.fillRect(-1.5, 5.0, 3.0, 1.1);

  ctx.restore();
}

// Đội mũ Darth Vader trùm kín toàn bộ đầu Nori (chỉ khi ở theme Death Star!)
function drawNoriDarthVaderHelmet(ctx, faceShift, ry, clock = 0, backView = false) {
  if (!isDarthVaderNori()) return;
  ctx.save();
  ctx.translate(backView ? 0 : faceShift * 0.65, -ry * 1.34);
  ctx.scale(1.12, 1.08);
  drawNoriDarthVaderHelmetShape(ctx, clock, { backView });
  ctx.restore();
}

// Kiếm Laser (Lightsaber) cùng màu với theme Star Wars — Nori cầm tay cực ngầu!
function drawNoriLightsaber(ctx, opts = null) {
  if (!isSciFiSurface()) return;
  const sp = getSciFiPropPalette();
  const {
    rx = 16.6,
    ry = 9.7,
    side = 1,
    clock = 0,
    swing = 0,
    length = 17.2,
    moveMix = 0,
    pawColor = null,
    outlineCol = "#1C202B",
  } = opts || {};

  const hum = Math.sin(clock * 26) * 0.28;
  const idleSway = Math.sin(clock * 3.4) * 0.045;
  const baseAng = side * (0.44 + moveMix * 0.22) + idleSway + swing;
  const hx = side * (rx * 0.90);
  const hy = -ry * 0.62;

  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(baseAng);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // 1. Lưỡi kiếm Lightsaber 3 lớp phát sáng rực rỡ cùng màu theme (hướng thẳng lên -Y trong tọa độ kiếm)
  const bladeStart = -4.2;
  const bladeEnd = bladeStart - length;

  // Lớp hào quang mềm bên ngoài
  ctx.strokeStyle = `rgba(${sp.saberRgb}, 0.36)`;
  ctx.lineWidth = 6.2 + hum;
  ctx.beginPath();
  ctx.moveTo(0, bladeStart);
  ctx.lineTo(0, bladeEnd);
  ctx.stroke();

  // Lớp plasma màu chủ đạo của theme
  ctx.strokeStyle = sp.saber;
  ctx.lineWidth = 3.1 + hum * 0.4;
  ctx.beginPath();
  ctx.moveTo(0, bladeStart);
  ctx.lineTo(0, bladeEnd);
  ctx.stroke();

  // Lõi trắng rực nóng ở tâm lưỡi kiếm
  ctx.strokeStyle = sp.saberCore;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(0, bladeStart - 0.5);
  ctx.lineTo(0, bladeEnd + 0.4);
  ctx.stroke();

  // 2. Chuôi kiếm Lightsaber hợp kim đen-bạc chi tiết
  ctx.fillStyle = "#181C24";
  ctx.strokeStyle = "#8C9AB0";
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.roundRect(-1.6, -4.4, 3.2, 6.8, 0.9);
  ctx.fill();
  ctx.stroke();

  // Cổ phát tia bạc ở đầu chuôi & nút kích hoạt phát sáng theo màu kiếm
  ctx.fillStyle = "#B8C6DA";
  ctx.fillRect(-1.9, -4.6, 3.8, 1.3);
  ctx.fillStyle = sp.saber;
  ctx.fillRect(-0.7, -2.0, 1.4, 1.5);

  // 3. Bàn tay bé xíu của Nori nắm chặt chuôi kiếm (găng đen nếu là Darth Vader, màu lông Nori ở các phe khác)
  ctx.fillStyle = isDarthVaderNori() ? "#181C24" : (pawColor || "#59CBF0");
  ctx.strokeStyle = isDarthVaderNori() ? "#5A657A" : outlineCol;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.ellipse(-side * 0.4, -0.4, 2.4, 2.0, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function isWizardSurface() {
  return _ensureNoriSurfCache().surf === "wizard";
}

function getWizardHouseId() {
  const th = _ensureNoriSurfCache().theme || "light";
  if (th === "emerald") return "slytherin";
  if (th === "midnight") return "ravenclaw";
  if (th === "dark") return "gryffindor";
  return "hufflepuff";
}

// Hệ thống vai Cosplay Harry Potter cho Mèo béo Nori (GIỮ 100% DÁNG MÈO NORI — CHỈ ĐEO PHỤ KIỆN & ĐẠO CỤ GỌN ĐẸP!)
function getWizardCharForSlot(slot = "main", ratio = 0) {
  const house = getWizardHouseId();
  if (slot === "cabinet") {
    if (house === "slytherin") return "snape";
    if (house === "ravenclaw") return "ravenclawScholar";
    if (house === "hufflepuff") return "cedric";
    return "dumbledore";
  }
  if (slot === "budget") {
    if (ratio < 0.5) {
      if (house === "slytherin") return "lucius";
      if (house === "ravenclaw") return "ravenclawScholar";
      if (house === "hufflepuff") return "cedric";
      return "harry";
    }
    if (ratio < 1.0) {
      if (house === "slytherin") return "draco";
      if (house === "ravenclaw") return "luna";
      if (house === "hufflepuff") return "sprout";
      return "weasley";
    }
    if (house === "slytherin") return "snape";
    if (house === "ravenclaw") return "cho";
    if (house === "hufflepuff") return "newt";
    return "dobby";
  }
  if (slot === "hunter" || slot === "modal") {
    if (house === "slytherin") return "snape";
    if (house === "ravenclaw") return "luna";
    if (house === "hufflepuff") return "newt";
    return "hermione";
  }
  if (slot === "search") {
    if (house === "slytherin") return "draco";
    if (house === "ravenclaw") return "luna";
    if (house === "hufflepuff") return "sprout";
    return "hagrid";
  }
  // slot === "main" (Tab 1 Tủ sách)
  if (house === "slytherin") return "draco";
  if (house === "ravenclaw") return "luna";
  if (house === "hufflepuff") return "newt";
  return "harry";
}

function getWizardPropPalette() {
  const c = _ensureNoriSurfCache();
  if (c.wizardPal) return c.wizardPal;
  const th = c.theme || "light";
  const isMid = th === "midnight";   // Ravenclaw (Sapphire & Bronze)
  const isEme = th === "emerald";    // Slytherin (Emerald & Silver)
  const isDark = th === "dark";      // Gryffindor (Scarlet & Gold)
  const isHuff = !isMid && !isEme && !isDark; // Hufflepuff (Honey Gold & Charcoal)
  c.wizardPal = {
    isMid,
    isEme,
    isDark,
    isHuff,
    scarfA: isEme ? "#156B40" : isMid ? "#1E4A8E" : isHuff ? "#EAB422" : "#8F1B22",
    scarfB: isEme ? "#DCECF2" : isMid ? "#D8A254" : isHuff ? "#231D16" : "#F0C348",
    hatFill: isEme ? "#0F291D" : isMid ? "#14223B" : isHuff ? "#241E17" : "#2E1315",
    hatShade: isEme ? "#08140E" : isMid ? "#0B1424" : isHuff ? "#14100C" : "#1A0A0B",
    hatBand: isEme ? "#1B7E4C" : isMid ? "#CE9C50" : isHuff ? "#E8B224" : "#9E1F26",
    gold: isEme ? "#CFE3EA" : isMid ? "#D8AE64" : isHuff ? "#EAB626" : "#ECC048",
    goldHi: isEme ? "#F4FCFF" : isMid ? "#FFF2D2" : isHuff ? "#FFF6C8" : "#FFF6CC",
    goldDark: isEme ? "#6A8A92" : isMid ? "#8E682B" : isHuff ? "#9E720C" : "#9B6A18",
    wax: isEme ? "#186E43" : isMid ? "#285399" : isHuff ? "#2A231A" : "#B02026",
    waxHi: isEme ? "#38B274" : isMid ? "#5E8EE0" : isHuff ? "#524634" : "#E6464C",
    parchment: isEme ? "#E2EFE8" : isMid ? "#E9DFC9" : "#F8EBC8",
    parchmentEdge: isEme ? "#98B8A8" : isMid ? "#B6A586" : "#C9A55C",
    magic: isEme ? "#98F2C4" : isMid ? "#B8DEFF" : isHuff ? "#FFE26E" : "#FFD96A",
    magicRgb: isEme ? "138, 236, 186" : isMid ? "184, 222, 255" : isHuff ? "255, 214, 72" : "255, 204, 92",
    lumos: isEme ? "#E8FFF3" : isMid ? "#E8F6FF" : "#FFF8D4",
    wand: isEme ? "#2C3832" : isMid ? "#4A3224" : "#5D371F",
    wandHi: isEme ? "#5D756A" : isMid ? "#846048" : "#92603E",
    cauldron: isEme ? "#16241E" : isMid ? "#1C2432" : "#252120",
    cauldronHi: isEme ? "#314E40" : isMid ? "#3D4C64" : "#4A413D",
    pouch: isEme ? "#174B32" : isMid ? "#243759" : isHuff ? "#382F22" : "#7A1C20",
    pouchDark: isEme ? "#0C2B1C" : isMid ? "#142038" : isHuff ? "#1E1912" : "#4A0F12",
  };
  return c.wizardPal;
}

// Đạo cụ đeo sau lưng Mèo Nori Harry Potter (Chổi Firebolt / Nimbus 2001 · Va-li Newt · Quả Trứng Vàng · Tai cosplay Dobby)
// (Bỏ mảng áo choàng bệt làm méo dáng thân mèo — áo choàng quay lưng được vẽ gọn gàng ôm vai trong drawNoriWizardScarf!)
function drawNoriWizardBackProp(ctx, wzChar, rx, ry, outlineCol, clock = 0, dir = 1, backView = false) {
  if (!isWizardSurface()) return;
  const cid = wzChar || getWizardCharForSlot("main");
  const s = dir >= 0 ? 1 : -1;
  const sway = Math.sin(clock * 4.2) * 0.05;

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (cid === "harry" || cid === "draco") {
    // Chổi đua Firebolt (Harry: gỗ nâu + vòng vàng) & Nimbus 2001 (Draco: đen bóng + mũi & vòng bạc #19)
    const isDraco = cid === "draco";
    ctx.save();
    ctx.translate(backView ? 0 : -s * 2.2, -ry * 0.95);
    ctx.rotate((backView ? -0.52 : -s * 0.56) + sway);
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(-13.5, 0); ctx.lineTo(13.5, 0); ctx.stroke();
    ctx.strokeStyle = isDraco ? "#182420" : "#784422";
    ctx.lineWidth = 1.9;
    ctx.beginPath(); ctx.moveTo(-13.2, 0); ctx.lineTo(13.2, 0); ctx.stroke();
    // Mũi bạc sáng trên đầu cán Nimbus 2001
    if (isDraco) {
      ctx.strokeStyle = "#E4F4FA";
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(-13.2, 0); ctx.lineTo(-9.5, 0); ctx.stroke();
    }
    ctx.fillStyle = isDraco ? "#20302A" : "#9E6A32";
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(8.5, -1.5);
    ctx.lineTo(17.5, -4.2);
    ctx.quadraticCurveTo(18.8, 0, 17.5, 4.2);
    ctx.lineTo(8.5, 1.5);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = isDraco ? "#DCEEF4" : "#F0C44C";
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(9.4, -2.0); ctx.lineTo(9.4, 2.0); ctx.stroke();
    ctx.restore();
  } else if (cid === "newt") {
    ctx.save();
    ctx.translate(backView ? 0 : -s * rx * 0.62, -ry * 0.72);
    ctx.rotate(backView ? 0 : -s * 0.16);
    ctx.fillStyle = "#7D4824";
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.roundRect(-6.4, -4.4, 12.8, 8.8, 1.8); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "#EAB626";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-3.2, -4.4); ctx.lineTo(-3.2, 4.4);
    ctx.moveTo(3.2, -4.4); ctx.lineTo(3.2, 4.4);
    ctx.stroke();
    ctx.fillStyle = "#FFF0A8";
    ctx.fillRect(-1.2, -4.8, 2.4, 1.8);
    ctx.restore();
  } else if (cid === "cedric") {
    ctx.save();
    ctx.translate(backView ? 0 : -s * rx * 0.70, -ry * 0.86);
    ctx.rotate(-s * 0.22 + sway);
    const eg = ctx.createRadialGradient(-1.5, -2.5, 0.5, 0, 0, 6.2);
    eg.addColorStop(0, "#FFF8CE");
    eg.addColorStop(0.55, "#F2BE36");
    eg.addColorStop(1, "#9A6B0E");
    ctx.fillStyle = eg;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.15;
    ctx.beginPath(); ctx.ellipse(0, 0, 4.4, 5.8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "rgba(110,72,10,0.65)";
    ctx.lineWidth = 0.75;
    ctx.beginPath(); ctx.moveTo(-3.8, -0.5); ctx.quadraticCurveTo(0, 1.2, 3.8, -0.5); ctx.stroke();
    ctx.restore();
  } else if (cid === "dobby") {
    [-1, 1].forEach((side) => {
      ctx.save();
      ctx.translate(side * (rx * 0.78), -ry * 1.48);
      ctx.rotate(side * (0.28 + sway * 0.5));
      ctx.fillStyle = "#EAD4BC";
      ctx.strokeStyle = outlineCol;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, -1.8);
      ctx.quadraticCurveTo(side * 6.5, -2.4, side * 9.5, 1.2);
      ctx.quadraticCurveTo(side * 4.5, 2.6, 0, 1.8);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.restore();
    });
  }

  ctx.restore();
}

// Helper vẽ áo choàng vạt chữ V ôm gọn vai mèo chuẩn tỷ lệ LOTR (siêu sạch, không che bụng béo!)
function drawSleekWizardCloak(ctx, rx, ry, shift, outlineCol, clock, backView, cfg) {
  const {
    fillCol = "#13241C",
    trimCol = "#D6EAEF",
    strokeCol = outlineCol,
    highCollar = false,
    claspDraw = null,
  } = cfg;
  const yNeck = -ry * 0.44;
  const xHalf = rx * 0.94;
  const sway = Math.sin(clock * 4.4) * 0.65;

  if (backView) {
    ctx.fillStyle = fillCol;
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(-xHalf * 0.88, yNeck - 1.2);
    ctx.quadraticCurveTo(0, yNeck + 2.0, xHalf * 0.88, yNeck - 1.2);
    ctx.quadraticCurveTo(xHalf * 1.02 + sway * 0.45, yNeck + 4.2, xHalf * 0.78 + sway * 0.55, yNeck + 7.0);
    ctx.quadraticCurveTo(0, yNeck + 8.4, -xHalf * 0.78 + sway * 0.35, yNeck + 7.0);
    ctx.quadraticCurveTo(-xHalf * 1.02 + sway * 0.25, yNeck + 4.2, -xHalf * 0.88, yNeck - 1.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = trimCol;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-xHalf * 0.66 + sway * 0.35, yNeck + 5.6);
    ctx.quadraticCurveTo(0, yNeck + 7.0, xHalf * 0.66 + sway * 0.45, yNeck + 5.6);
    ctx.stroke();
    return;
  }

  // Hai vạt cổ áo choàng ôm vai gọn gàng, khép chữ V ở giữa cổ để lộ bụng mèo trắng múp
  ctx.fillStyle = fillCol;
  ctx.strokeStyle = strokeCol;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  if (highCollar) {
    // Cổ áo dựng nhọn nhẹ 2 bên vai (dáng Bậc thầy Độc dược Snape siêu gọn, không cộm!)
    ctx.moveTo(-xHalf * 0.96, yNeck - 3.6);
    ctx.quadraticCurveTo(-xHalf * 0.56 + shift * 0.4, yNeck - 0.6, shift, yNeck + 2.0);
    ctx.quadraticCurveTo(xHalf * 0.56 + shift * 0.4, yNeck - 0.6, xHalf * 0.96, yNeck - 3.6);
  } else {
    ctx.moveTo(-xHalf * 0.92, yNeck - 1.8);
    ctx.quadraticCurveTo(-xHalf * 0.42 + shift * 0.5, yNeck + 1.4, shift, yNeck + 2.1);
    ctx.quadraticCurveTo(xHalf * 0.42 + shift * 0.5, yNeck + 1.4, xHalf * 0.92, yNeck - 1.8);
  }
  ctx.lineTo(xHalf * 0.94, yNeck + 2.3);
  ctx.quadraticCurveTo(xHalf * 0.46 + shift * 0.4, yNeck + 5.2, shift + 2.4, yNeck + 3.2);
  ctx.lineTo(shift, yNeck + 4.5);
  ctx.lineTo(shift - 2.4, yNeck + 3.2);
  ctx.quadraticCurveTo(-xHalf * 0.46 + shift * 0.4, yNeck + 5.2, -xHalf * 0.94, yNeck + 2.3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Viền chỉ bạc / vàng kim chạy dọc mép áo choàng
  ctx.strokeStyle = trimCol;
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(-xHalf * 0.80, yNeck + 1.6);
  ctx.quadraticCurveTo(-xHalf * 0.40 + shift * 0.4, yNeck + 3.9, shift - 2.2, yNeck + 2.5);
  ctx.moveTo(xHalf * 0.80, yNeck + 1.6);
  ctx.quadraticCurveTo(xHalf * 0.40 + shift * 0.4, yNeck + 3.9, shift + 2.2, yNeck + 2.5);
  ctx.stroke();

  if (typeof claspDraw === "function") {
    claspDraw(shift, yNeck + 2.7);
  }
}

// Khăn choàng / Áo choàng Cosplay Hogwarts cho Mèo Nori (gọn sắc nét cho đủ 4 Nhà!)
function drawNoriWizardScarf(ctx, rx, ry, faceShift, outlineCol, clock = 0, backView = false, wzChar = null) {
  if (!isWizardSurface()) return;
  const cid = wzChar || getWizardCharForSlot("main");
  const wp = getWizardPropPalette();
  const yNeck = -ry * 0.44;
  const xHalf = rx * 0.88;
  const shift = backView ? 0 : faceShift * 0.45;
  const flutter = Math.sin(clock * 5.2) * 0.85;

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // 1. SNAPE: Áo choàng Bậc thầy Độc dược cổ dựng gọn + viền bạc mảnh + trâm ngọc lục bảo phát sáng!
  if (cid === "snape") {
    drawSleekWizardCloak(ctx, rx, ry, shift, outlineCol, clock, backView, {
      fillCol: "#12211B",
      trimCol: "#BFE0E8",
      strokeCol: outlineCol,
      highCollar: true,
      claspDraw: (bx, by) => {
        // Trâm bạc khảm viên ngọc lục bảo phát sáng của Bậc thầy Độc dược
        ctx.fillStyle = "#E6F6FA";
        ctx.strokeStyle = "#0A2418";
        ctx.lineWidth = 0.9;
        ctx.beginPath(); ctx.arc(bx, by, 2.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#2AE888";
        ctx.beginPath(); ctx.arc(bx, by, 1.35, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath(); ctx.arc(bx - 0.45, by - 0.45, 0.45, 0, Math.PI * 2); ctx.fill();
      },
    });
    ctx.restore();
    return;
  }

  // 2. LUCIUS MALFOY: Áo choàng quý tộc xanh lục đậm viền bạc sáng + Trâm Mề đay Slytherin chữ S!
  if (cid === "lucius") {
    drawSleekWizardCloak(ctx, rx, ry, shift, outlineCol, clock, backView, {
      fillCol: "#0D2B1D",
      trimCol: "#E2F2F8",
      strokeCol: outlineCol,
      highCollar: false,
      claspDraw: (bx, by) => {
        // Mặt mề đay Slytherin hình bầu dục bạc khảm ngọc xanh lục
        ctx.fillStyle = "#E6F4F8";
        ctx.strokeStyle = "#0A2618";
        ctx.lineWidth = 0.95;
        ctx.beginPath(); ctx.ellipse(bx, by + 0.3, 2.2, 2.8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#1AC46E";
        ctx.beginPath(); ctx.arc(bx, by + 0.3, 1.15, 0, Math.PI * 2); ctx.fill();
      },
    });
    ctx.restore();
    return;
  }

  // 3. DUMBLEDORE: Áo choàng đỏ mận thêu chỉ vàng form gọn + chòm râu bạc buộc nơ vàng tinh tế
  if (cid === "dumbledore") {
    drawSleekWizardCloak(ctx, rx, ry, shift, outlineCol, clock, backView, {
      fillCol: "#5A1C34",
      trimCol: "#F2C44C",
      strokeCol: outlineCol,
      highCollar: false,
      claspDraw: (bx, by) => {
        // Chòm râu bạc ngắn gọn buộc dây vàng dưới cằm mèo
        ctx.fillStyle = "#EFF4FA";
        ctx.strokeStyle = outlineCol;
        ctx.lineWidth = 1.05;
        ctx.beginPath();
        ctx.moveTo(bx - 3.2, by - 2.4);
        ctx.quadraticCurveTo(bx - 3.4, by + 1.8, bx, by + 4.4);
        ctx.quadraticCurveTo(bx + 3.4, by + 1.8, bx + 3.2, by - 2.4);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#F2C44C";
        ctx.fillRect(bx - 1.5, by + 1.6, 3.0, 1.3);
      },
    });
    ctx.restore();
    return;
  }

  // 4. NEWT SCAMANDER: Áo khoác xanh mòng két vạt V gọn + nơ cổ nâu + đuôi khăn vàng-đen Hufflepuff
  if (cid === "newt") {
    drawSleekWizardCloak(ctx, rx, ry, shift, outlineCol, clock, backView, {
      fillCol: "#1E5B6C",
      trimCol: "#EAB422",
      strokeCol: outlineCol,
      highCollar: false,
      claspDraw: (bx, by) => {
        ctx.fillStyle = "#784424";
        ctx.strokeStyle = outlineCol;
        ctx.lineWidth = 0.95;
        ctx.beginPath();
        ctx.moveTo(bx, by - 0.3); ctx.lineTo(bx - 3.2, by - 1.8); ctx.lineTo(bx - 3.2, by + 1.2); ctx.closePath();
        ctx.moveTo(bx, by - 0.3); ctx.lineTo(bx + 3.2, by - 1.8); ctx.lineTo(bx + 3.2, by + 1.2); ctx.closePath();
        ctx.fill(); ctx.stroke();
      },
    });
    const tailX = backView ? 4.8 : shift + 5.6;
    ctx.save();
    ctx.translate(tailX, yNeck + 2.4);
    ctx.rotate(0.16 + flutter * 0.08);
    ctx.fillStyle = "#EAB422";
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-2.0, -0.4); ctx.lineTo(2.2, -0.4); ctx.lineTo(2.8, 5.2); ctx.lineTo(-1.4, 5.4); ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#231D16";
    ctx.fillRect(-1.3, 1.6, 3.8, 1.5);
    ctx.stroke();
    ctx.restore();
    ctx.restore();
    return;
  }

  // 5. DOBBY: Cổ áo vỏ gối rách màu kem gọn ôm cổ + kim băng bạc (#10, #39)
  if (cid === "dobby") {
    drawSleekWizardCloak(ctx, rx, ry, shift, outlineCol, clock, backView, {
      fillCol: "#E8DEC4",
      trimCol: "#C4B28C",
      strokeCol: outlineCol,
      highCollar: false,
      claspDraw: (bx, by) => {
        ctx.strokeStyle = "#8C9CA8";
        ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.ellipse(bx + 1.4, by, 2.2, 0.85, 0.35, 0, Math.PI * 2); ctx.stroke();
      },
    });
    ctx.restore();
    return;
  }

  // 6. HAGRID: Cổ áo khoác lông nâu ôm vai gọn + chòm râu xù mini dưới cằm
  if (cid === "hagrid") {
    drawSleekWizardCloak(ctx, rx, ry, shift, outlineCol, clock, backView, {
      fillCol: "#5C3820",
      trimCol: "#9C6A42",
      strokeCol: outlineCol,
      highCollar: false,
      claspDraw: (bx, by) => {
        ctx.fillStyle = "#3E2414";
        ctx.strokeStyle = outlineCol;
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.arc(bx - 2.6, by - 0.6, 2.4, 0, Math.PI * 2);
        ctx.arc(bx, by + 0.4, 2.7, 0, Math.PI * 2);
        ctx.arc(bx + 2.6, by - 0.6, 2.4, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
      },
    });
    ctx.restore();
    return;
  }

  // 7. MẶC ĐỊNH: Khăn choàng cổ sọc Hogwarts chuẩn 2 màu Nhà (Harry · Draco · Hermione · Luna · Cedric · Sprout · Weasley · Ravenclaw · Cho)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-xHalf, yNeck - 1.5);
  ctx.quadraticCurveTo(shift, yNeck + 2.2, xHalf, yNeck - 1.5);
  ctx.lineTo(xHalf * 0.96, yNeck + 2.4);
  ctx.quadraticCurveTo(shift, yNeck + 5.7, -xHalf * 0.96, yNeck + 2.4);
  ctx.closePath();
  ctx.fillStyle = wp.scarfA;
  ctx.fill();

  ctx.fillStyle = wp.scarfB;
  const bandT = [0.16, 0.36, 0.56, 0.76];
  const dtHalf = 0.055;
  for (let i = 0; i < bandT.length; i++) {
    const t1 = bandT[i] - dtHalf;
    const t2 = bandT[i] + dtHalf;
    const qx = (t, x0, x1, x2) => (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * x1 + t * t * x2;
    const qy = (t, y0, y1, y2) => (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * y1 + t * t * y2;
    const tx1 = qx(t1, -xHalf, shift, xHalf), ty1 = qy(t1, yNeck - 1.5, yNeck + 2.2, yNeck - 1.5);
    const tx2 = qx(t2, -xHalf, shift, xHalf), ty2 = qy(t2, yNeck - 1.5, yNeck + 2.2, yNeck - 1.5);
    const bx2 = qx(t2, -xHalf * 0.96, shift, xHalf * 0.96), by2 = qy(t2, yNeck + 2.4, yNeck + 5.7, yNeck + 2.4);
    const bx1 = qx(t1, -xHalf * 0.96, shift, xHalf * 0.96), by1 = qy(t1, yNeck + 2.4, yNeck + 5.7, yNeck + 2.4);
    ctx.beginPath();
    ctx.moveTo(tx1, ty1); ctx.lineTo(tx2, ty2); ctx.lineTo(bx2, by2); ctx.lineTo(bx1, by1);
    ctx.closePath();
    ctx.fill();
  }

  ctx.beginPath();
  ctx.moveTo(-xHalf, yNeck - 1.5);
  ctx.quadraticCurveTo(shift, yNeck + 2.2, xHalf, yNeck - 1.5);
  ctx.lineTo(xHalf * 0.96, yNeck + 2.4);
  ctx.quadraticCurveTo(shift, yNeck + 5.7, -xHalf * 0.96, yNeck + 2.4);
  ctx.closePath();
  ctx.strokeStyle = outlineCol;
  ctx.lineWidth = 1.25;
  ctx.stroke();
  ctx.restore();

  const tailX = backView ? 4.8 : shift + 5.6;
  const tailY = yNeck + 2.5;
  ctx.save();
  ctx.translate(tailX, tailY);
  ctx.rotate(0.14 + flutter * 0.08);
  ctx.fillStyle = wp.scarfA;
  ctx.strokeStyle = outlineCol;
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  ctx.moveTo(-2.1, -0.5); ctx.lineTo(2.3, -0.5); ctx.lineTo(3.0, 5.2); ctx.lineTo(-1.4, 5.4); ctx.closePath();
  ctx.fill();
  ctx.fillStyle = wp.scarfB;
  ctx.fillRect(-1.4, 1.5, 4.0, 1.5);
  ctx.stroke();
  ctx.strokeStyle = wp.scarfB;
  ctx.lineWidth = 0.95;
  ctx.beginPath();
  ctx.moveTo(-0.7, 5.5); ctx.lineTo(-0.9, 6.9);
  ctx.moveTo(0.8, 5.5); ctx.lineTo(0.8, 7.0);
  ctx.moveTo(2.2, 5.4); ctx.lineTo(2.4, 6.8);
  ctx.stroke();
  ctx.restore();

  if (!backView) {
    if (cid === "hermione" || cid === "ravenclawScholar") {
      ctx.strokeStyle = "#F4CA56";
      ctx.lineWidth = 1.05;
      ctx.beginPath(); ctx.arc(shift, yNeck + 4.8, 2.3, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = "#FFF5C2";
      ctx.beginPath(); ctx.arc(shift, yNeck + 4.8, 0.9, 0, Math.PI * 2); ctx.fill();
    } else if (cid === "luna") {
      ctx.fillStyle = "#D49B5C";
      ctx.strokeStyle = outlineCol;
      ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.roundRect(shift - 1.4, yNeck + 3.5, 2.8, 2.6, 0.8); ctx.fill(); ctx.stroke();
    } else if (cid === "weasley") {
      ctx.fillStyle = "#8F1B22";
      ctx.strokeStyle = "#F2C44C";
      ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.arc(shift, yNeck + 4.8, 2.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (cid === "draco") {
      // Huy hiệu khiên bạc Huynh trưởng Slytherin cài gọn trên khăn
      ctx.fillStyle = "#E4F4F8";
      ctx.strokeStyle = "#0F3A24";
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(shift - 1.8, yNeck + 3.1);
      ctx.lineTo(shift + 1.8, yNeck + 3.1);
      ctx.lineTo(shift + 1.5, yNeck + 5.4);
      ctx.lineTo(shift, yNeck + 6.5);
      ctx.lineTo(shift - 1.5, yNeck + 5.4);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#1AC46E";
      ctx.beginPath(); ctx.arc(shift, yNeck + 4.6, 0.85, 0, Math.PI * 2); ctx.fill();
    }
  }

  ctx.restore();
}

// Mũ / Vương miện / Phụ kiện đỉnh đầu Cosplay Harry Potter (BỎ HẲN TÓC GIẢ DÍNH ĐẦU XẤU Ở SLYTHERIN!)
function drawNoriWizardHatShape(ctx, outlineCol, wzChar = null, clock = 0) {
  const cid = wzChar || getWizardCharForSlot("main");
  const wp = getWizardPropPalette();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // 1. DUMBLEDORE: Mũ nhung đỏ-tím thêu sao + tua rua vàng (#45)
  if (cid === "dumbledore") {
    ctx.fillStyle = "#4E1932";
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-6.2, 1.0);
    ctx.quadraticCurveTo(-6.0, -5.6, 0, -7.2);
    ctx.quadraticCurveTo(6.0, -5.6, 6.2, 1.0);
    ctx.quadraticCurveTo(0, 2.4, -6.2, 1.0);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "#F2C44C";
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(-5.8, -0.2); ctx.quadraticCurveTo(0, 1.2, 5.8, -0.2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(1.2, -7.0); ctx.quadraticCurveTo(5.8, -5.2, 7.6, -1.0); ctx.stroke();
    ctx.fillStyle = "#FFE896";
    ctx.beginPath(); ctx.arc(7.8, -0.4, 1.5, 0, Math.PI * 2); ctx.arc(-2.0, -3.4, 0.9, 0, Math.PI * 2); ctx.arc(2.2, -4.0, 0.8, 0, Math.PI * 2); ctx.fill();
    return;
  }

  // 2. LUCIUS MALFOY (Slytherin): Vương miện Rắn Bạc quý tộc khảm Ngọc Lục Bảo sắc nét (đồng đẳng cấp vương miện Aragorn!)
  if (cid === "lucius") {
    const pulse = 0.72 + 0.28 * Math.sin(clock * 4.2);
    const eg = ctx.createRadialGradient(0, -3.0, 0.5, 0, -3.0, 7.2);
    eg.addColorStop(0, `rgba(116,246,184,${(0.72 * pulse).toFixed(2)})`);
    eg.addColorStop(1, "rgba(24,158,92,0)");
    ctx.fillStyle = eg;
    ctx.beginPath(); ctx.arc(0, -3.0, 7.2, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = "#E8F5FA";
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(-7.0, 0.8);
    ctx.lineTo(-8.8, -5.4);
    ctx.lineTo(-3.8, -2.0);
    ctx.lineTo(0, -7.2);
    ctx.lineTo(3.8, -2.0);
    ctx.lineTo(8.8, -5.4);
    ctx.lineTo(7.0, 0.8);
    ctx.quadraticCurveTo(0, 2.0, -7.0, 0.8);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Viên Ngọc Lục Bảo hình thoi sáng giữa vương miện
    ctx.fillStyle = "#1FD47A";
    ctx.strokeStyle = "#082416";
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.moveTo(0, -5.0); ctx.lineTo(1.8, -2.4); ctx.lineTo(0, 0.2); ctx.lineTo(-1.8, -2.4); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#E8FFF3";
    ctx.beginPath(); ctx.arc(-0.4, -3.0, 0.55, 0, Math.PI * 2); ctx.fill();
    return;
  }

  // 3. SNAPE (Slytherin): Mũ phù thủy Bậc thầy Độc dược (đen huyền ánh lục + dải bạc + ghim lọ Độc dược phát sáng!)
  if (cid === "snape") {
    ctx.fillStyle = "#101B16";
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.ellipse(0, 0.9, 9.2, 2.35, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = "#101B16";
    ctx.beginPath();
    ctx.moveTo(-5.5, 0.4);
    ctx.quadraticCurveTo(-3.6, -5.8, 1.4, -9.8);
    ctx.quadraticCurveTo(4.0, -10.0, 5.4, -7.6);
    ctx.quadraticCurveTo(2.4, -6.8, 3.6, -3.2);
    ctx.quadraticCurveTo(4.7, -1.0, 5.5, 0.4);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Dải ruy-băng bạc đậm & ghim viên ngọc Độc dược xanh lục bảo phát sáng
    ctx.fillStyle = "#264638";
    ctx.beginPath();
    ctx.moveTo(-5.0, -0.4); ctx.quadraticCurveTo(0, 0.7, 5.0, -0.4);
    ctx.lineTo(4.6, -2.3); ctx.quadraticCurveTo(0, -1.2, -4.6, -2.3);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#C8E0E8";
    ctx.lineWidth = 0.75;
    ctx.beginPath(); ctx.moveTo(-4.7, -2.2); ctx.quadraticCurveTo(0, -1.2, 4.7, -2.2); ctx.stroke();

    // Viên ngọc / lọ thuốc nhỏ màu xanh lục sáng ở chính giữa đai mũ
    ctx.fillStyle = "#36EE92";
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 0.85;
    ctx.beginPath(); ctx.arc(0, -1.2, 1.65, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath(); ctx.arc(-0.45, -1.65, 0.5, 0, Math.PI * 2); ctx.fill();
    return;
  }

  // 4. RAVENCLAW SCHOLAR: Vương miện Diadem cánh đại bàng nạm đá Sapphire phát sáng (#208)
  if (cid === "ravenclawScholar") {
    const pulse = 0.72 + 0.28 * Math.sin(clock * 4.5);
    const sg = ctx.createRadialGradient(0, -3.2, 0.5, 0, -3.2, 7.2);
    sg.addColorStop(0, `rgba(176,232,255,${(0.75 * pulse).toFixed(2)})`);
    sg.addColorStop(1, "rgba(84,164,255,0)");
    ctx.fillStyle = sg;
    ctx.beginPath(); ctx.arc(0, -3.2, 7.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#DCEBF8";
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-6.6, 1.4);
    ctx.quadraticCurveTo(-4.4, -4.6, 0, -6.4);
    ctx.quadraticCurveTo(4.4, -4.6, 6.6, 1.4);
    ctx.quadraticCurveTo(0, -0.4, -6.6, 1.4);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#48B8FF";
    ctx.beginPath();
    ctx.moveTo(0, -4.8); ctx.lineTo(1.7, -2.6); ctx.lineTo(0, -0.4); ctx.lineTo(-1.7, -2.6); ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath(); ctx.arc(-0.4, -3.1, 0.5, 0, Math.PI * 2); ctx.fill();
    return;
  }

  // 5. LUNA LOVEGOOD: Mũ Đầu Sư Tử mini cổ vũ Quidditch (#142)
  if (cid === "luna") {
    ctx.fillStyle = "#D97A22";
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (Math.PI * 2 * i) / 10;
      const r = i % 2 === 0 ? 6.4 : 4.6;
      const px = Math.cos(a) * r, py = -3.4 + Math.sin(a) * r * 0.85;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#F8CE6C";
    ctx.beginPath(); ctx.arc(0, -3.4, 3.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = outlineCol;
    ctx.beginPath(); ctx.arc(-1.1, -3.8, 0.6, 0, Math.PI * 2); ctx.arc(1.1, -3.8, 0.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#B83428";
    ctx.beginPath(); ctx.arc(0, -2.5, 0.8, 0, Math.PI * 2); ctx.fill();
    return;
  }

  // 6. SPROUT: Bịt tai lông dày nhổ Mandrake (#17)
  if (cid === "sprout") {
    ctx.strokeStyle = "#3E2C16";
    ctx.lineWidth = 2.1;
    ctx.beginPath(); ctx.arc(0, 5.2, 10.6, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    [-9.2, 9.2].forEach((ex) => {
      ctx.fillStyle = "#F4D268";
      ctx.strokeStyle = outlineCol;
      ctx.lineWidth = 1.25;
      ctx.beginPath(); ctx.ellipse(ex, 2.2, 3.1, 3.8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#FFF4CE";
      ctx.beginPath(); ctx.arc(ex - 0.6, 1.2, 1.1, 0, Math.PI * 2); ctx.fill();
    });
    ctx.fillStyle = "#5EA846";
    ctx.beginPath(); ctx.ellipse(0, -5.2, 3.0, 1.5, -0.35, 0, Math.PI * 2); ctx.fill();
    return;
  }

  // 7. CHO CHANG: Nơ lụa xanh Ravenclaw
  if (cid === "cho") {
    ctx.fillStyle = "#2A64B8";
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, -0.6); ctx.quadraticCurveTo(-5.5, -4.4, -6.4, -0.2); ctx.quadraticCurveTo(-4.8, 2.4, 0, 0.2);
    ctx.moveTo(0, -0.6); ctx.quadraticCurveTo(5.5, -4.4, 6.4, -0.2); ctx.quadraticCurveTo(4.8, 2.4, 0, 0.2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#E8B666";
    ctx.beginPath(); ctx.arc(0, -0.2, 1.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    return;
  }

  if (cid === "dobby") return;

  // 8. MŨ PHÙ THỦY NHỌN HOGWARTS (Harry · Draco · Hermione · Weasley · Newt · Cedric · Hagrid)
  // Riêng Draco có vành viền chỉ bạc + khóa bạc đính ngọc lục bảo cực sắc nét!
  ctx.fillStyle = cid === "hagrid" ? "#4A2E1B" : wp.hatFill;
  ctx.strokeStyle = outlineCol;
  ctx.lineWidth = 1.45;
  ctx.beginPath();
  ctx.ellipse(0, 0.8, 8.6, 2.35, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = cid === "hagrid" ? "#4A2E1B" : wp.hatFill;
  ctx.beginPath();
  ctx.moveTo(-5.4, 0.4);
  ctx.quadraticCurveTo(-3.2, -5.6, 1.6, -9.4);
  ctx.quadraticCurveTo(4.2, -9.8, 5.6, -7.2);
  ctx.quadraticCurveTo(2.4, -6.6, 3.6, -3.2);
  ctx.quadraticCurveTo(4.6, -1.0, 5.4, 0.4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = cid === "weasley" ? "#E87A2E" : wp.hatBand;
  ctx.beginPath();
  ctx.moveTo(-4.9, -0.4);
  ctx.quadraticCurveTo(0, 0.7, 4.9, -0.4);
  ctx.lineTo(4.5, -2.2);
  ctx.quadraticCurveTo(0, -1.2, -4.5, -2.2);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = wp.gold;
  ctx.strokeStyle = outlineCol;
  ctx.lineWidth = 0.8;
  ctx.fillRect(-1.4, -2.1, 2.8, 2.1);
  ctx.strokeRect(-1.4, -2.1, 2.8, 2.1);

  if (cid === "draco") {
    ctx.fillStyle = "#2AE888";
    ctx.beginPath(); ctx.arc(0, -1.05, 0.75, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = wp.goldHi;
  ctx.beginPath();
  ctx.arc(0.4, -5.0, 0.85, 0, Math.PI * 2);
  ctx.fill();
}

function drawNoriWizardHat(ctx, rx, ry, outlineCol, clock = 0, tiltExtra = 0, wzChar = null) {
  if (!isWizardSurface()) return;
  const cid = wzChar || getWizardCharForSlot("main");
  if (cid === "dobby") return;
  const isCentered = cid === "lucius" || cid === "sprout" || cid === "ravenclawScholar" || cid === "cho";
  const sway = isCentered ? 0 : Math.sin(clock * 2.6) * 0.035;
  ctx.save();
  ctx.translate(isCentered ? 0 : -0.6, isCentered ? -ry * 1.76 : -ry * 1.84);
  ctx.rotate((isCentered ? 0 : -0.11) + sway + tiltExtra);
  drawNoriWizardHatShape(ctx, outlineCol, cid, clock);
  ctx.restore();
}

function stepNoriGearDrop(gear, shouldDrop, dt, catX, canvasW) {
  if (!gear) return;
  if (shouldDrop) {
    if (gear.mix <= 0.001) {
      const w = Math.max(120, canvasW || 320);
      gear.dir = catX > w * 0.62 ? -1 : catX < w * 0.38 ? 1 : (Math.random() < 0.5 ? 1 : -1);
      gear.bounceT = 0;
    }
    gear.returning = false;
    const prevMix = gear.mix;
    gear.mix = Math.min(1, gear.mix + dt / 0.34);
    if (prevMix < 1 && gear.mix >= 1) gear.bounceT = 0.001;
    if (gear.bounceT > 0 && gear.bounceT < 1) {
      gear.bounceT = Math.min(1, gear.bounceT + dt / 0.36);
    }
  } else if (gear.mix > 0) {
    gear.returning = true;
    gear.bounceT = 0;
    gear.mix = Math.max(0, gear.mix - dt / 0.32);
  }
}

function drawNoriDroppedGear(ctx, opts) {
  const { gear, catX, groundY, headX, headY, faceX, faceY, clock = 0, outlineCol = "#24252C", canvasW = 320 } = opts || {};
  if (!gear || gear.mix <= 0.005) return;
  const isSf = isSciFiSurface();
  const isWz = isWizardSurface();
  const isLt = isLotrSurface();
  if (!isSf && !isWz && !isLt) return;

  const t = Math.max(0, Math.min(1, gear.mix));
  const dir = gear.dir || 1;
  const returning = Boolean(gear.returning);
  const smoothU = t * t * (3 - 2 * t);
  const b = gear.bounceT > 0 && gear.bounceT < 1 ? gear.bounceT : 0;
  const bHop = b > 0 ? Math.abs(Math.sin(b * Math.PI * 2)) * (1 - b) * 3.4 : 0;
  const bWobble = b > 0 ? Math.sin(b * Math.PI * 4) * (1 - b) * 0.16 * dir : 0;

  if (isSf) {
    const sx = faceX;
    const sy = faceY - 1.1;
    const ex = Math.max(15, Math.min(canvasW - 15, catX + dir * 25.5));
    const ey = groundY - 2.3;
    const restRot = dir * 0.22;
    const px = returning ? sx + (ex - sx) * smoothU : sx + (ex - sx) * t;
    const py = returning
      ? sy + (ey - sy) * smoothU - Math.sin(smoothU * Math.PI) * 7.2
      : sy + (ey - sy) * (t * t) - Math.sin(t * Math.PI) * 8.4 - bHop;
    const rot = returning
      ? restRot * smoothU - Math.sin(smoothU * Math.PI) * dir * 0.25
      : restRot * t + Math.sin(t * Math.PI) * dir * 0.38 + bWobble;

    if (t > 0.25) {
      ctx.save();
      ctx.fillStyle = `rgba(0, 0, 0, ${(0.26 * Math.min(1, (t - 0.25) / 0.75)).toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(px, groundY + 0.6, 8.6 * (0.65 + 0.35 * t), 1.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(rot);
    if (isDarthVaderNori()) {
      drawNoriDarthVaderHelmetShape(ctx, clock, false);
    } else {
      drawNoriSciFiVisorShape(ctx, clock);
    }
    ctx.restore();
    return;
  }

  if (isWz) {
    const wzDropRole = (opts && opts.wizardChar) || getWizardCharForSlot("main");
    if (wzDropRole === "dobby") return;
    const sx = headX;
    const sy = headY;
    const ex = Math.max(16, Math.min(canvasW - 16, catX + dir * 25.0));
    const ey = groundY - 1.3;
    const startRot = -0.11;
    const restRot = dir * 0.44;
    const px = returning ? sx + (ex - sx) * smoothU : sx + (ex - sx) * t;
    const py = returning
      ? sy + (ey - sy) * smoothU - Math.sin(smoothU * Math.PI) * 8.6
      : sy + (ey - sy) * (t * t) - Math.sin(t * Math.PI) * 9.8 - bHop;
    const rot = returning
      ? startRot + (restRot - startRot) * smoothU - Math.sin(smoothU * Math.PI) * dir * 0.28
      : startRot + (restRot - startRot) * t + Math.sin(t * Math.PI) * dir * 0.44 + bWobble;

    if (t > 0.25) {
      ctx.save();
      ctx.fillStyle = `rgba(0, 0, 0, ${(0.28 * Math.min(1, (t - 0.25) / 0.75)).toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(px, groundY + 0.6, 8.4 * (0.65 + 0.35 * t), 1.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(rot);
    drawNoriWizardHatShape(ctx, outlineCol, wzDropRole, clock);
    ctx.restore();
    return;
  }

  if (isLt) {
    const ltDropRole = (opts && opts.lotrChar) || getLotrCharForSlot("main");
    if (ltDropRole === "balrog" || ltDropRole === "sam" || ltDropRole === "gollum") return;
    const lp = getLotrPropPalette();
    const sx = headX;
    const sy = headY - 1.2;
    const ex = Math.max(16, Math.min(canvasW - 16, catX + dir * 24.5));
    const ey = groundY - 2.6;
    const startRot = -0.10;
    const restRot = dir * 0.24;
    const px = returning ? sx + (ex - sx) * smoothU : sx + (ex - sx) * t;
    const py = returning
      ? sy + (ey - sy) * smoothU - Math.sin(smoothU * Math.PI) * 8.4
      : sy + (ey - sy) * (t * t) - Math.sin(t * Math.PI) * 9.5 - bHop;
    const rot = returning
      ? startRot + (restRot - startRot) * smoothU - Math.sin(smoothU * Math.PI) * dir * 0.35
      : startRot + (restRot - startRot) * t + Math.sin(t * Math.PI) * dir * 0.55 + bWobble;

    if (t > 0.25) {
      const auraA = Math.min(1, (t - 0.25) / 0.75);
      ctx.save();
      const rg = ctx.createRadialGradient(px, groundY - 1.2, 1, px, groundY - 1.2, 11.5);
      rg.addColorStop(0, `rgba(${lp.emberRgb}, ${(0.42 * auraA).toFixed(2)})`);
      rg.addColorStop(1, `rgba(${lp.emberRgb}, 0)`);
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.ellipse(px, groundY - 1.0, 11.5, 4.2, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `rgba(0, 0, 0, ${(0.28 * auraA).toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(px, groundY + 0.6, 7.6 * (0.65 + 0.35 * t), 1.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(rot);
    drawNoriLotrHeadgearShape(ctx, (opts && opts.lotrChar) || getLotrCharForSlot("main"), outlineCol, clock, true);
    ctx.restore();
  }
}

function drawNoriWizardFaceGear(ctx, pal, clock = 0, wzChar = null) {
  if (!isWizardSurface()) return;
  const cid = wzChar || getWizardCharForSlot("main");
  const wp = getWizardPropPalette();
  const isBlackCoat = Boolean(pal && pal.isBlack);

  if (cid === "harry") {
    const frameCol = isBlackCoat ? wp.gold : "#1E1B1A";
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = isBlackCoat ? "#FFD45E" : "#C93326";
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(2.5, -5.8); ctx.lineTo(1.5, -4.4); ctx.lineTo(2.9, -4.2); ctx.lineTo(1.9, -2.8);
    ctx.stroke();

    const rGlass = 3.45;
    [-5.8, 5.8].forEach((ex) => {
      ctx.fillStyle = "rgba(255, 250, 232, 0.15)";
      ctx.beginPath(); ctx.arc(ex, -0.15, rGlass, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
      ctx.lineWidth = 0.75;
      ctx.beginPath(); ctx.moveTo(ex - 1.9, -1.6); ctx.lineTo(ex - 0.8, -2.5); ctx.stroke();
      ctx.strokeStyle = frameCol;
      ctx.lineWidth = 1.25;
      ctx.beginPath(); ctx.arc(ex, -0.15, rGlass, 0, Math.PI * 2); ctx.stroke();
    });
    ctx.strokeStyle = frameCol;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-2.35, -0.35); ctx.quadraticCurveTo(0, -1.05, 2.35, -0.35);
    ctx.moveTo(-9.25, -0.4); ctx.lineTo(-10.4, -0.75);
    ctx.moveTo(9.25, -0.4); ctx.lineTo(10.4, -0.75);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (cid === "dumbledore") {
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    [-5.6, 5.6].forEach((ex) => {
      ctx.fillStyle = "rgba(255, 248, 214, 0.16)";
      ctx.strokeStyle = "#ECC048";
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.arc(ex, -0.1, 3.2, 0, Math.PI, false);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    });
    ctx.strokeStyle = "#ECC048";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-2.4, -0.1); ctx.quadraticCurveTo(0, -0.8, 2.4, -0.1);
    ctx.moveTo(-8.8, -0.1); ctx.lineTo(-10.1, -0.5);
    ctx.moveTo(8.8, -0.1); ctx.lineTo(10.1, -0.5);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (cid === "luna") {
    const bob = Math.sin(clock * 4.5) * 0.45;
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    [[-5.8, "rgba(72, 214, 255, 0.34)"], [5.8, "rgba(255, 92, 146, 0.34)"]].forEach(([ex, tint]) => {
      ctx.fillStyle = tint;
      ctx.strokeStyle = "#E85696";
      ctx.lineWidth = 1.35;
      ctx.beginPath(); ctx.arc(ex, -0.15, 3.55, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255,0.62)";
      ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.moveTo(ex - 1.8, -1.6); ctx.lineTo(ex - 0.7, -2.5); ctx.stroke();
    });
    ctx.strokeStyle = "#E85696";
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(-2.25, -0.2); ctx.quadraticCurveTo(0, -1.0, 2.25, -0.2);
    ctx.moveTo(-9.35, -0.4); ctx.lineTo(-10.7, -1.2);
    ctx.moveTo(9.35, -0.4); ctx.lineTo(10.7, -1.2);
    ctx.stroke();

    [-11.2, 11.2].forEach((rx0, idx) => {
      const sy = 2.4 + (idx === 0 ? bob : -bob);
      ctx.fillStyle = "#5EC45A";
      ctx.beginPath(); ctx.arc(rx0, sy - 1.6, 0.9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#E64652";
      ctx.strokeStyle = "#2A1E24";
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(rx0 - 1.4, sy - 0.8);
      ctx.quadraticCurveTo(rx0, sy + 2.4, rx0 + 1.4, sy - 0.8);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    });
    ctx.restore();
    return;
  }
}

function drawNoriWizardWeapon(ctx, opts = null) {
  if (!isWizardSurface()) return;
  const {
    wizardChar = "",
    rx = 16.6,
    ry = 9.7,
    side = 1,
    clock = 0,
    swing = 0,
    moveMix = 0,
    alert = false,
    pawColor = "#DDE4EE",
    outlineCol = "#24252C",
  } = opts || {};

  const cid = wizardChar || getWizardCharForSlot("main");
  const wp = getWizardPropPalette();
  const s = side >= 0 ? 1 : -1;
  const idleSway = Math.sin(clock * 3.4) * 0.045;
  const baseAng = s * (0.42 + moveMix * 0.16) + idleSway + swing;
  const handX = s * (rx * 0.86);
  const handY = -ry * 0.48;

  ctx.save();
  ctx.translate(handX, handY);
  ctx.rotate(baseAng);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (cid === "dobby") {
    ctx.fillStyle = "#F4EAD2";
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(-2.0, -9.5); ctx.lineTo(2.2, -9.5); ctx.lineTo(2.2, -2.5);
    ctx.quadraticCurveTo(2.2, 0.2, 5.2, 0.4);
    ctx.quadraticCurveTo(6.4, 2.2, 4.4, 3.0);
    ctx.lineTo(-1.2, 2.4); ctx.quadraticCurveTo(-2.4, 1.4, -2.0, -2.0);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#B8242C";
    ctx.fillRect(-1.8, -7.8, 3.8, 1.5);
    ctx.fillStyle = "#F0C248";
    ctx.fillRect(-1.8, -5.8, 3.8, 1.4);
  } else if (cid === "hagrid") {
    ctx.strokeStyle = "#4A2C1A";
    ctx.lineWidth = 1.7;
    ctx.beginPath(); ctx.moveTo(0, 3.2); ctx.lineTo(0, -13.5); ctx.stroke();
    ctx.fillStyle = "#F28CA8";
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-2.4, -2.5); ctx.lineTo(0, -13.0); ctx.lineTo(2.4, -2.5); ctx.closePath();
    ctx.fill(); ctx.stroke();
    const pg = ctx.createRadialGradient(0, -13.8, 0.4, 0, -13.8, 5.6);
    pg.addColorStop(0, "rgba(232,252,255,0.96)");
    pg.addColorStop(0.5, "rgba(116,220,255,0.46)");
    pg.addColorStop(1, "rgba(116,220,255,0)");
    ctx.fillStyle = pg;
    ctx.beginPath(); ctx.arc(0, -13.8, 5.6, 0, Math.PI * 2); ctx.fill();
  } else if (cid === "lucius") {
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 3.0;
    ctx.beginPath(); ctx.moveTo(0, 4.2); ctx.lineTo(0, -12.8); ctx.stroke();
    ctx.strokeStyle = "#161A20";
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(0, 4.0); ctx.lineTo(0, -12.6); ctx.stroke();
    ctx.fillStyle = "#DCEAF0";
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(-2.4, -12.2); ctx.quadraticCurveTo(0, -16.8, 3.4, -14.2); ctx.lineTo(1.8, -11.4); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#2EE68A";
    ctx.beginPath(); ctx.arc(1.2, -13.8, 0.85, 0, Math.PI * 2); ctx.fill();
  } else {
    const isElder = cid === "dumbledore";
    const isDarkWand = cid === "draco" || cid === "snape";
    const wandLen = isElder ? 14.2 : 12.6;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 3.0;
    ctx.beginPath(); ctx.moveTo(0, 3.0); ctx.lineTo(0, -wandLen); ctx.stroke();
    ctx.strokeStyle = isElder ? "#3A2820" : isDarkWand ? "#202A26" : wp.wand;
    ctx.lineWidth = 1.65;
    ctx.beginPath(); ctx.moveTo(0, 2.8); ctx.lineTo(0, -wandLen + 0.3); ctx.stroke();
    if (isElder) {
      ctx.fillStyle = "#5B4034";
      [-4.2, -7.8, -11.0].forEach((ny) => {
        ctx.beginPath(); ctx.arc(0, ny, 1.45, 0, Math.PI * 2); ctx.fill();
      });
    }
    const tipRgb =
      isElder ? "255,250,214" :
      cid === "harry" && alert ? "255,96,74" :
      cid === "snape" ? "168,242,226" :
      isDarkWand ? "96,242,168" :
      (cid === "luna" || cid === "ravenclawScholar" || cid === "cho") ? "174,224,255" :
      wp.magicRgb;
    const pulse = 0.72 + 0.28 * Math.sin(clock * (alert ? 14 : 6.2));
    const glowR = (alert ? 7.6 : 5.4) * pulse;
    const tg = ctx.createRadialGradient(0, -wandLen - 0.6, 0.4, 0, -wandLen - 0.6, glowR);
    tg.addColorStop(0, "rgba(255,255,250,0.98)");
    tg.addColorStop(0.42, `rgba(${tipRgb}, 0.62)`);
    tg.addColorStop(1, `rgba(${tipRgb}, 0)`);
    ctx.fillStyle = tg;
    ctx.beginPath(); ctx.arc(0, -wandLen - 0.6, glowR, 0, Math.PI * 2); ctx.fill();
    if (alert && typeof drawNoriSparkle === "function") {
      drawNoriSparkle(ctx, 0, -wandLen - 0.8, 3.2, 0.95);
    }
  }

  ctx.fillStyle = pawColor;
  ctx.strokeStyle = outlineCol;
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.arc(0, 0.2, 2.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.restore();
}

// Bàn phép thuật (Bản đồ Đạo tặc / Sách phép mở + Quả cầu tiên tri phát sáng + Lông ngỗng tự viết) cho Tab Săn kèo & Modal ăn mừng
function drawWizardSpellDesk(ctx, lx, ly, clock, leftSlap = 0, rightSlap = 0, isCeleb = false) {
  const wp = getWizardPropPalette();
  const pulse = 0.75 + 0.25 * Math.sin(clock * 7.2);

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // 1. Cuốn sách phép thuật / Bản đồ Đạo tặc mở rộng trên bàn
  // Bìa da ngoài màu đỏ rượu / xanh đậm
  ctx.fillStyle = wp.scarfA;
  ctx.strokeStyle = "#1F1714";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(lx - 6.8, ly - 0.5);
  ctx.lineTo(lx - 4.8, ly - 5.2);
  ctx.lineTo(lx + 11.4, ly - 5.2);
  ctx.lineTo(lx + 13.4, ly - 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Hai trang giấy da cừu mở cong mềm mại
  ctx.fillStyle = wp.parchment;
  ctx.strokeStyle = wp.parchmentEdge;
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(lx - 5.6, ly - 1.4);
  ctx.quadraticCurveTo(lx - 1.0, ly - 3.0, lx + 3.2, ly - 1.6);
  ctx.quadraticCurveTo(lx + 7.4, ly - 3.0, lx + 12.0, ly - 1.4);
  ctx.lineTo(lx + 10.6, ly - 5.0);
  ctx.quadraticCurveTo(lx + 6.8, ly - 6.3, lx + 3.2, ly - 4.9);
  ctx.quadraticCurveTo(lx - 0.4, ly - 6.3, lx - 4.2, ly - 5.0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Nếp gáy giữa sách & dòng chữ phép thuật / dấu chân Marauder nhấp nháy
  ctx.strokeStyle = wp.goldDark;
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(lx + 3.2, ly - 4.9);
  ctx.lineTo(lx + 3.2, ly - 1.6);
  ctx.stroke();

  ctx.fillStyle = wp.scarfA;
  ctx.globalAlpha = 0.72;
  ctx.fillRect(lx - 3.2, ly - 4.1, 4.4, 0.7);
  ctx.fillRect(lx - 3.6, ly - 2.9, 3.8, 0.7);
  ctx.fillRect(lx + 4.8, ly - 4.1, 4.6, 0.7);
  ctx.fillRect(lx + 4.6, ly - 2.9, 3.6, 0.7);
  ctx.globalAlpha = 1;

  // 2. Quả cầu tiên tri pha lê (Crystal Ball) đặt trên chân đế đồng bên phải sách
  const orbX = lx + 16.5;
  const orbY = ly - 8.6;
  // Chân đế đồng cổ
  ctx.fillStyle = wp.goldDark;
  ctx.strokeStyle = "#1F1714";
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.moveTo(orbX - 3.4, ly - 0.6);
  ctx.lineTo(orbX - 2.0, ly - 4.0);
  ctx.lineTo(orbX + 2.0, ly - 4.0);
  ctx.lineTo(orbX + 3.4, ly - 0.6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Quầng sáng phép thuật tỏa quanh quả cầu tiên tri
  const og = ctx.createRadialGradient(orbX, orbY, 1, orbX, orbY, 8.8);
  og.addColorStop(0, `rgba(${wp.magicRgb}, ${(0.48 * pulse).toFixed(3)})`);
  og.addColorStop(0.55, `rgba(${wp.magicRgb}, ${(0.18 * pulse).toFixed(3)})`);
  og.addColorStop(1, `rgba(${wp.magicRgb}, 0)`);
  ctx.fillStyle = og;
  ctx.beginPath();
  ctx.arc(orbX, orbY, 8.8, 0, Math.PI * 2);
  ctx.fill();

  // Thân quả cầu thủy tinh
  const ballG = ctx.createRadialGradient(orbX - 1.6, orbY - 1.8, 0.6, orbX, orbY, 5.2);
  ballG.addColorStop(0, "#FFFFFF");
  ballG.addColorStop(0.45, wp.magic);
  ballG.addColorStop(1, wp.isMid ? "#2F66B2" : "#B06E26");
  ctx.fillStyle = ballG;
  ctx.strokeStyle = wp.gold;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(orbX, orbY, 5.0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Ngôi sao 4 cánh nhỏ lấp lánh bên trong quả cầu
  if (typeof drawNoriSparkle === "function") {
    drawNoriSparkle(ctx, orbX + Math.sin(clock * 4) * 1.1, orbY + Math.cos(clock * 3.5) * 0.9, 2.2 + pulse * 0.6, 0.9);
  }

  // 3. Lông ngỗng phù thủy tự bay viết nhịp theo tay Nori!
  const qBob = isCeleb
    ? Math.sin(clock * 14) * 2.2
    : (leftSlap ? -1.4 : rightSlap ? 0.6 : 0) + Math.sin(clock * 9) * 0.8;
  const qX = lx + 6.2 + Math.sin(clock * 11) * 1.8;
  const qY = ly - 5.2 + qBob * 0.55;
  ctx.save();
  ctx.translate(qX, qY);
  ctx.rotate(-0.42 + Math.sin(clock * 12) * 0.16);
  // Ngòi bút vàng
  ctx.strokeStyle = wp.gold;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(1.2, -9.8);
  ctx.stroke();
  // Tán lông ngỗng trắng kem viền vàng
  ctx.fillStyle = "#FFFDF4";
  ctx.strokeStyle = "#3A2C22";
  ctx.lineWidth = 0.95;
  ctx.beginPath();
  ctx.moveTo(0.4, -2.5);
  ctx.quadraticCurveTo(-2.6, -7.2, 1.4, -12.2);
  ctx.quadraticCurveTo(4.2, -7.8, 0.9, -2.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Tia sáng phép thuật nhỏ bắn lên khi ăn mừng / tìm thấy kèo
  if (isCeleb && typeof drawNoriSparkle === "function") {
    drawNoriSparkle(ctx, lx + 2, ly - 15 - (clock * 8) % 6, 2.8, 0.92);
    drawNoriSparkle(ctx, lx + 12, ly - 18 - (clock * 7 + 3) % 6, 2.3, 0.85);
  }

  ctx.restore();
}

// =========================================================================
// PHỤ KIỆN TRUNG ĐỊA (LORD OF THE RINGS): ÁO CHOÀNG LÓRIEN · NHẪN CHÚA ĐỘI ĐẦU · CẦU PALANTÍR
// =========================================================================
function isLotrSurface() {
  return _ensureNoriSurfCache().surf === "lotr";
}

function getLotrRealmId() {
  const th = _ensureNoriSurfCache().theme || "light";
  if (th === "ice") return "minas";
  if (th === "midnight") return "rivendell";
  if (th === "dark") return "mordor";
  return "shire";
}

function getLotrCharForSlot(slot = "main", ratio = 0) {
  const realm = getLotrRealmId();
  if (slot === "cabinet") {
    if (realm === "minas") return "gandalfWhite";
    if (realm === "rivendell") return "gandalf";
    if (realm === "mordor") return "balrog";
    return "bilbo";
  }
  if (slot === "budget") {
    if (ratio < 0.5) {
      if (realm === "mordor") return "mordorFlame";
      if (realm === "minas") return "aragorn";
      if (realm === "rivendell") return "legolas";
      return "bilbo";
    }
    if (ratio < 1.0) return "sam";
    return "gollum";
  }
  if (slot === "hunter" || slot === "modal") {
    if (realm === "minas") return "gandalfWhite";
    if (realm === "mordor") return "mordorMage";
    return "gandalf";
  }
  if (slot === "search") {
    if (realm === "mordor") return "gollum";
    if (realm === "minas") return "aragorn";
    if (realm === "rivendell") return "legolas";
    return "frodo";
  }
  // slot === "main" (Tab 1 Tủ sách)
  if (realm === "minas") return "aragorn";
  if (realm === "rivendell") return "legolas";
  if (realm === "mordor") return "witchking";
  return "frodo";
}

function getLotrPropPalette() {
  const c = _ensureNoriSurfCache();
  if (c.lotrPal) return c.lotrPal;
  const th = c.theme || "light";
  const isIce = th === "ice";
  const isMid = th === "midnight";
  const isDark = th === "dark";
  c.lotrPal = {
    isIce,
    isMid,
    isDark,
    claspType: isDark ? "eye" : (isIce || isMid) ? "star" : "leaf",
    cloak: isIce ? "#2A4668" : isMid ? "#1B3558" : isDark ? "#1D1413" : "#2D5A3D",
    cloakShade: isIce ? "#182C44" : isMid ? "#0F203A" : isDark ? "#100A09" : "#1D3E28",
    cloakTrim: isIce ? "#DCEAF8" : isMid ? "#BEE0FF" : isDark ? "#E47A26" : "#CFA144",
    leaf: isIce ? "#DCEBF8" : isMid ? "#8AD2FF" : isDark ? "#E64E18" : "#388E56",
    leafHi: isIce ? "#FFFFFF" : isMid ? "#FFFFFF" : isDark ? "#FFD668" : "#A6EBC0",
    ring: isIce ? "#DCE8F6" : isMid ? "#D6E8FA" : isDark ? "#F5A82E" : "#F0BC3E",
    ringHi: isIce ? "#FFFFFF" : isMid ? "#FFFFFF" : isDark ? "#FFE89A" : "#FFF8C6",
    ringDark: isIce ? "#6482A6" : isMid ? "#6E8EB4" : isDark ? "#9E3E0C" : "#9E6A12",
    runeGlow: isDark ? "#FF5C14" : isIce ? "#84BCEE" : isMid ? "#78C2FF" : "#F5A623",
    emberRgb: isDark ? "255, 110, 34" : isIce ? "188, 222, 255" : isMid ? "184, 224, 255" : "245, 206, 98",
    parchment: isIce ? "#EDF3FA" : isMid ? "#E2E9F2" : isDark ? "#DFC7A0" : "#F4E8CA",
    parchmentEdge: isIce ? "#7F99B8" : isMid ? "#8FA7C6" : isDark ? "#8C5832" : "#B6965E",
    palantirDark: isDark ? "#14090A" : isIce ? "#142236" : isMid ? "#0B162C" : "#1B1E28",
    palantirGlow: isDark ? "255, 96, 28" : isIce ? "174, 214, 252" : isMid ? "132, 200, 255" : "245, 188, 86",
    lembas: isDark ? "#DFB464" : "#E8C67B",
    lembasEdge: isDark ? "#8A541C" : "#A87B32",
    lembasLeaf: isDark ? "#5A4428" : isIce ? "#3D6C7C" : isMid ? "#287488" : "#388E56",
    lembasTie: isDark ? "#E69E44" : isIce ? "#E4F2FF" : isMid ? "#D6F0FF" : "#A6EBC0",
    chestWood: isDark ? "#241715" : isIce ? "#3A5270" : isMid ? "#223C60" : "#5D371D",
    chestMetal: isDark ? "#E47A26" : isIce ? "#DCEAF8" : isMid ? "#BEE0FF" : "#F0BC3E",
    chestCoin: isDark ? "#F5A428" : isIce ? "#DCEBF8" : isMid ? "#CFE6FA" : "#F0BC3A",
    chestGem: isDark ? "#FF5C1A" : isIce ? "#74C0FF" : isMid ? "#BCE8FF" : "#E4F7FF",
    chestGemHi: isDark ? "#FFE480" : "#FFFFFF",
    packLeather: isDark ? "#2B1D1A" : isIce ? "#384E6B" : isMid ? "#253A58" : "#6B4526",
    packDark: isDark ? "#170F0D" : isIce ? "#223349" : isMid ? "#16253A" : "#442B16",
  };
  return c.lotrPal;
}

// Áo choàng Trung Địa thích ứng 4 vùng đất:
// - The Shire: Áo choàng xanh rêu Lórien cài Trâm Chiếc Lá Lórien xanh ngọc
// - Minas Tirith: Áo choàng xanh thép Hoàng gia Gondor cài Trâm Ngôi Sao Bạch Thụ bạc
// - Rivendell: Áo choàng xanh đêm Imladris cài Trâm Ngôi Sao Eärendil ánh bạc
// - Mordor: Áo choàng đen tro obsidian viền đồng lửa cài Trâm Con Mắt Lửa cam đỏ!
function drawNoriLotrCloak(ctx, rx, ry, faceShift, outlineCol, clock = 0, backView = false) {
  if (!isLotrSurface()) return;
  const lp = getLotrPropPalette();
  const yNeck = -ry * 0.44;
  const xHalf = rx * 0.96;
  const shift = backView ? 0 : faceShift * 0.45;
  const sway = Math.sin(clock * 4.4) * 0.7;

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (backView) {
    ctx.fillStyle = lp.cloak;
    ctx.strokeStyle = lp.isDark ? "#4A2A1E" : outlineCol;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-xHalf * 0.88, yNeck - 1.2);
    ctx.quadraticCurveTo(0, yNeck + 2.0, xHalf * 0.88, yNeck - 1.2);
    ctx.quadraticCurveTo(xHalf * 1.04 + sway * 0.5, yNeck + 4.4, xHalf * 0.78 + sway * 0.6, yNeck + 7.2);
    ctx.quadraticCurveTo(0, yNeck + 8.6, -xHalf * 0.78 + sway * 0.4, yNeck + 7.2);
    ctx.quadraticCurveTo(-xHalf * 1.04 + sway * 0.3, yNeck + 4.4, -xHalf * 0.88, yNeck - 1.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = lp.cloakTrim;
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(-xHalf * 0.68 + sway * 0.4, yNeck + 5.8);
    ctx.quadraticCurveTo(0, yNeck + 7.2, xHalf * 0.68 + sway * 0.5, yNeck + 5.8);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Hai vạt cổ áo choàng ôm vai & khép vào giữa cổ
  ctx.fillStyle = lp.cloak;
  ctx.strokeStyle = lp.isDark ? "#4A2A1E" : outlineCol;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(-xHalf * 0.92, yNeck - 1.8);
  ctx.quadraticCurveTo(-xHalf * 0.42 + shift * 0.5, yNeck + 1.4, shift, yNeck + 2.1);
  ctx.quadraticCurveTo(xHalf * 0.42 + shift * 0.5, yNeck + 1.4, xHalf * 0.92, yNeck - 1.8);
  ctx.lineTo(xHalf * 0.96, yNeck + 2.6);
  ctx.quadraticCurveTo(xHalf * 0.48 + shift * 0.4, yNeck + 5.6, shift + 2.4, yNeck + 3.4);
  ctx.lineTo(shift, yNeck + 4.6);
  ctx.lineTo(shift - 2.4, yNeck + 3.4);
  ctx.quadraticCurveTo(-xHalf * 0.48 + shift * 0.4, yNeck + 5.6, -xHalf * 0.96, yNeck + 2.6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Viền thêu vàng đồng / bạc Mithril / lửa cam dọc mép áo choàng
  ctx.strokeStyle = lp.cloakTrim;
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(-xHalf * 0.82, yNeck + 1.8);
  ctx.quadraticCurveTo(-xHalf * 0.42 + shift * 0.4, yNeck + 4.2, shift - 2.2, yNeck + 2.7);
  ctx.moveTo(xHalf * 0.82, yNeck + 1.8);
  ctx.quadraticCurveTo(xHalf * 0.42 + shift * 0.4, yNeck + 4.2, shift + 2.2, yNeck + 2.7);
  ctx.stroke();

  // Trâm cài chính giữa cổ áo theo từng vùng đất!
  const bx = shift;
  const by = yNeck + 2.7;
  ctx.save();
  ctx.translate(bx, by);
  if (lp.claspType === "eye") {
    // Mordor: Trâm đồng tối gắn Con Mắt Lửa cam đỏ dựng dọc!
    ctx.fillStyle = "#180C0A";
    ctx.strokeStyle = lp.cloakTrim;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.arc(0, 0, 2.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#FF6E1E";
    ctx.beginPath();
    ctx.ellipse(0, 0, 1.9, 1.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#FFE678";
    ctx.beginPath();
    ctx.arc(0, 0, 0.85, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#120604";
    ctx.fillRect(-0.28, -1.0, 0.56, 2.0);
  } else if (lp.claspType === "star") {
    // Minas Tirith / Rivendell: Trâm Ngôi sao 4 cánh bạc sáng!
    ctx.fillStyle = lp.leafHi;
    ctx.strokeStyle = lp.isIce ? "#2A4668" : "#3A78B8";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(0, -3.1);
    ctx.quadraticCurveTo(0.4, -0.4, 3.1, 0);
    ctx.quadraticCurveTo(0.4, 0.4, 0, 3.1);
    ctx.quadraticCurveTo(-0.4, 0.4, -3.1, 0);
    ctx.quadraticCurveTo(-0.4, -0.4, 0, -3.1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // The Shire: Trâm Chiếc Lá Lórien xanh ngọc viền vàng
    ctx.rotate(0.22 + sway * 0.04);
    ctx.fillStyle = lp.leaf;
    ctx.strokeStyle = lp.cloakTrim;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(0, -2.8);
    ctx.quadraticCurveTo(3.1, -0.4, 0, 3.1);
    ctx.quadraticCurveTo(-3.1, -0.4, 0, -2.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = lp.leafHi;
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.moveTo(0, -1.8);
    ctx.lineTo(0, 2.0);
    ctx.stroke();
  }
  ctx.restore();

  ctx.restore();
}

// Hình dáng Chiếc Nhẫn Chúa (The One Ring) đội trên đầu Nori như chiếc vương miện nhỏ phát sáng chữ lửa!
function drawNoriLotrRingShape(ctx, outlineCol, clock = 0, isDropped = false) {
  const lp = getLotrPropPalette();
  const pulse = 0.72 + 0.28 * Math.sin(clock * 4.6);

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // 1. Quầng hào quang dịu tỏa quanh Chiếc Nhẫn (rực cam lửa ở Mordor, vàng ấm ở Shire, bạc sao ở Rivendell)
  const glowR = isDropped ? 11.5 : 10.2;
  const rg = ctx.createRadialGradient(0, -2.6, 1.5, 0, -2.6, glowR);
  rg.addColorStop(0, `rgba(${lp.emberRgb}, ${(lp.isDark ? 0.56 : 0.36) * pulse})`);
  rg.addColorStop(0.55, `rgba(${lp.emberRgb}, ${(lp.isDark ? 0.22 : 0.14) * pulse})`);
  rg.addColorStop(1, `rgba(${lp.emberRgb}, 0)`);
  ctx.fillStyle = rg;
  ctx.beginPath();
  ctx.ellipse(0, -2.6, glowR, glowR * 0.62, 0, 0, Math.PI * 2);
  ctx.fill();

  // 2. Nửa vòng sau của chiếc nhẫn (tạo cảm giác vòng nhẫn 3D đội chụp lên đỉnh đầu)
  ctx.strokeStyle = outlineCol;
  ctx.lineWidth = 4.6;
  ctx.beginPath();
  ctx.ellipse(0, -2.4, 7.6, 3.1, 0, Math.PI, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = lp.ringDark;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.ellipse(0, -2.4, 7.6, 3.1, 0, Math.PI, Math.PI * 2);
  ctx.stroke();

  // 3. Thân vòng trước dày khối vàng bóng (hoặc bạc Nenya ở Xanh đêm)
  const bandG = ctx.createLinearGradient(-8, -5, 8, 1);
  bandG.addColorStop(0, lp.ringDark);
  bandG.addColorStop(0.28, lp.ring);
  bandG.addColorStop(0.52, lp.ringHi);
  bandG.addColorStop(0.78, lp.ring);
  bandG.addColorStop(1, lp.ringDark);

  ctx.strokeStyle = outlineCol;
  ctx.lineWidth = 5.4;
  ctx.beginPath();
  ctx.ellipse(0, -1.8, 7.8, 3.3, 0, 0, Math.PI);
  ctx.stroke();

  ctx.strokeStyle = bandG;
  ctx.lineWidth = 3.3;
  ctx.beginPath();
  ctx.ellipse(0, -1.8, 7.8, 3.3, 0, 0, Math.PI);
  ctx.stroke();

  // Viền sáng specular mảnh lướt trên thân nhẫn
  ctx.strokeStyle = lp.ringHi;
  ctx.globalAlpha = 0.85;
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.ellipse(0, -2.5, 6.2, 2.2, 0, 0.22 * Math.PI, 0.78 * Math.PI);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // 4. Nét chữ lửa Tengwar phát sáng dọc mặt trước Chiếc Nhẫn (rực cháy nhất ở Mordor / Đèn bàn!)
  ctx.strokeStyle = lp.runeGlow;
  ctx.lineWidth = lp.isDark ? 1.22 : 0.92;
  ctx.globalAlpha = lp.isDark ? (0.78 + 0.22 * pulse) : (0.52 + 0.32 * pulse);
  ctx.beginPath();
  ctx.moveTo(-4.8, -0.3); ctx.quadraticCurveTo(-3.4, 0.8, -2.2, 0.2);
  ctx.moveTo(-1.1, 0.9); ctx.quadraticCurveTo(0.1, 1.5, 1.3, 0.8);
  ctx.moveTo(2.4, 0.2); ctx.quadraticCurveTo(3.6, 0.7, 4.7, -0.3);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Tia lấp lánh nhỏ cạnh viền nhẫn
  if (typeof drawNoriSparkle === "function") {
    drawNoriSparkle(ctx, -6.2, -4.4, 2.0 + pulse * 0.55, 0.88);
  }

  ctx.restore();
}

// Chiếc Nhẫn Chúa đội hơi nghiêng cực ngầu trên đầu Nori giữa 2 tai!
function drawNoriLotrRing(ctx, rx, ry, outlineCol, clock = 0, tiltExtra = 0) {
  if (!isLotrSurface()) return;
  const bob = Math.sin(clock * 3.1) * 0.45;
  const sway = Math.sin(clock * 2.4) * 0.035;
  ctx.save();
  ctx.translate(-0.4, -ry * 1.88 + bob);
  ctx.rotate(-0.09 + sway + tiltExtra);
  drawNoriLotrRingShape(ctx, outlineCol, clock, false);
  ctx.restore();
}

// Bàn săn kèo Trung Địa: Cuộn Bản đồ Trung Địa mở rộng + Quả cầu Palantír đá đen phát sáng!
function drawLotrPalantirDesk(ctx, lx, ly, clock, leftSlap = 0, rightSlap = 0, isCeleb = false) {
  const lp = getLotrPropPalette();
  const pulse = 0.72 + 0.28 * Math.sin(clock * 6.4);

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // 1. Cuộn Bản đồ Trung Địa trải trên bàn (2 đầu cuộn gỗ + giấy da vẽ dãy núi & đường hành trình)
  ctx.fillStyle = lp.parchment;
  ctx.strokeStyle = "#241911";
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  ctx.moveTo(lx - 6.2, ly - 0.8);
  ctx.lineTo(lx - 4.4, ly - 5.4);
  ctx.lineTo(lx + 11.2, ly - 5.4);
  ctx.lineTo(lx + 12.8, ly - 0.8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Hai trục cuộn gỗ 2 bên mép bản đồ
  ctx.fillStyle = lp.chestWood;
  ctx.fillRect(lx - 6.8, ly - 5.6, 2.0, 5.2);
  ctx.fillRect(lx + 11.2, ly - 5.6, 2.0, 5.2);

  // Dãy núi răng cưa mini & đường chấm đỏ dẫn tới Mordor trên bản đồ
  ctx.strokeStyle = lp.parchmentEdge;
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(lx - 2.6, ly - 2.4);
  ctx.lineTo(lx - 1.0, ly - 4.3);
  ctx.lineTo(lx + 0.6, ly - 2.4);
  ctx.lineTo(lx + 2.2, ly - 4.1);
  ctx.lineTo(lx + 3.8, ly - 2.4);
  ctx.stroke();

  ctx.strokeStyle = lp.isDark ? "#E65A1A" : "#9E3A24";
  ctx.lineWidth = 0.85;
  ctx.setLineDash([1.4, 1.4]);
  ctx.beginPath();
  ctx.moveTo(lx - 2.2, ly - 1.6);
  ctx.quadraticCurveTo(lx + 3.2, ly - 2.8, lx + 9.4, ly - 1.8);
  ctx.stroke();
  ctx.setLineDash([]);

  // 2. Quả cầu Palantír đá obsidian đặt trên chân đế cổ bên phải bản đồ
  const orbX = lx + 16.6;
  const orbY = ly - 8.8;

  // Chân đế chạm khắc 3 móng giữ cầu Palantír
  ctx.fillStyle = lp.isMid ? "#283B5A" : "#3A312B";
  ctx.strokeStyle = "#181310";
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.moveTo(orbX - 3.6, ly - 0.6);
  ctx.lineTo(orbX - 2.2, ly - 4.4);
  ctx.lineTo(orbX + 2.2, ly - 4.4);
  ctx.lineTo(orbX + 3.6, ly - 0.6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Hào quang phát ra từ quả cầu Palantír
  const glowR = isCeleb ? 11.2 : 9.2;
  const og = ctx.createRadialGradient(orbX, orbY, 1, orbX, orbY, glowR);
  og.addColorStop(0, `rgba(${lp.palantirGlow}, ${(0.56 * pulse).toFixed(3)})`);
  og.addColorStop(0.55, `rgba(${lp.palantirGlow}, ${(0.22 * pulse).toFixed(3)})`);
  og.addColorStop(1, `rgba(${lp.palantirGlow}, 0)`);
  ctx.fillStyle = og;
  ctx.beginPath();
  ctx.arc(orbX, orbY, glowR, 0, Math.PI * 2);
  ctx.fill();

  // Thân cầu obsidian đen bóng
  const ballG = ctx.createRadialGradient(orbX - 1.8, orbY - 1.8, 0.6, orbX, orbY, 5.2);
  ballG.addColorStop(0, lp.isDark ? "#522018" : lp.isMid ? "#2E4D7A" : "#444A5E");
  ballG.addColorStop(0.55, lp.palantirDark);
  ballG.addColorStop(1, "#070607");
  ctx.fillStyle = ballG;
  ctx.strokeStyle = lp.cloakTrim;
  ctx.lineWidth = 0.95;
  ctx.beginPath();
  ctx.arc(orbX, orbY, 4.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Luồng lửa / Con Mắt rực sáng hoặc sương tiên tri xoáy bên trong quả cầu Palantír!
  const flare = isCeleb || leftSlap > 0.25 || rightSlap > 0.25 ? 1.25 : 1.0;
  ctx.fillStyle = lp.isDark ? "#FF7E24" : lp.isMid ? "#9CD4FF" : "#FFD56B";
  ctx.globalAlpha = Math.min(1, (0.72 + 0.25 * pulse) * flare);
  ctx.beginPath();
  ctx.ellipse(orbX, orbY, 2.3 * flare, 1.35 * flare, 0, 0, Math.PI * 2);
  ctx.fill();
  if (lp.isDark) {
    // Khe đồng tử dọc nhỏ rực lửa đặc trưng Palantír của Mordor
    ctx.fillStyle = "#1C0805";
    ctx.fillRect(orbX - 0.38, orbY - 1.35, 0.76, 2.7);
  }
  ctx.globalAlpha = 1;

  // Điểm bắt sáng pha lê trên mặt cầu
  ctx.fillStyle = "rgba(255, 255, 255, 0.78)";
  ctx.beginPath();
  ctx.arc(orbX - 1.7, orbY - 1.8, 1.0, 0, Math.PI * 2);
  ctx.fill();

  if (isCeleb && typeof drawNoriSparkle === "function") {
    drawNoriSparkle(ctx, orbX - 2, ly - 17 - (clock * 8) % 6, 2.8, 0.94);
    drawNoriSparkle(ctx, lx + 3, ly - 14 - (clock * 7 + 3) % 6, 2.3, 0.86);
  }

  ctx.restore();
}


// =========================================================================
// ĐẠO CỤ & ĐẶC ĐIỂM TRUNG ĐỊA CHO MÈO NORI (GIỮ 100% MÈO NORI — CHỈ CẦM ĐỒ / MANG ĐẶC ĐIỂM SINH VẬT!)
// - Người/Hobbit/Tiên: Mèo Nori cầm kiếm Sting phát sáng, Andúril, Cung Tiên + ống tên, Chảo gang Sam, Gậy Gandalf Xám/Trắng, đội Nhẫn Chúa / Vương miện cánh Gondor / Mũ Gandalf
// - Không phải người (Witch-king, Balrog, Gollum): Mèo Nori mang Vương miện gai + mắt xanh Morgul + Dao Morgul (Witch-king) · Sừng cong + bờm lửa + cánh bóng tối + Roi lửa (Balrog) · Mắt to xanh biển long lanh (Gollum)
// =========================================================================

// 1. Đồ đeo sau lưng / Đặc điểm phía sau thân mèo (Cánh bóng tối Balrog · Ống tên Legolas · Chảo gang Samwise)
function drawNoriLotrBackProp(ctx, lotrChar, rx, ry, outlineCol, clock = 0, dir = 1, backView = false) {
  if (!isLotrSurface()) return;
  const cid = lotrChar || getLotrCharForSlot("main");
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (cid === "balrog") {
    // Đôi cánh bóng tối viền lửa Balrog vỗ nhẹ sau lưng mèo Nori!
    const flap = Math.sin(clock * 6.5) * 0.14;
    [-1, 1].forEach((side) => {
      ctx.save();
      ctx.translate(side * (rx * 0.62), -ry * 1.12);
      ctx.rotate(side * (0.24 + flap));
      ctx.fillStyle = "rgba(18, 10, 9, 0.92)";
      ctx.strokeStyle = "#FF7822";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(side * 10.5, -8.5, side * 15.5, -1.8);
      ctx.quadraticCurveTo(side * 10.5, 2.2, side * 11.2, 7.6);
      ctx.quadraticCurveTo(side * 5.2, 4.2, 0, 5.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Xương cánh rực cam mỏng bên trong
      ctx.strokeStyle = "rgba(255, 168, 52, 0.55)";
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      ctx.moveTo(side * 1.2, 0.8);
      ctx.lineTo(side * 11.2, -1.2);
      ctx.moveTo(side * 1.2, 1.8);
      ctx.lineTo(side * 8.6, 4.2);
      ctx.stroke();
      ctx.restore();
    });
  } else if (cid === "legolas") {
    // Ống tên da & lông vũ trắng Tiên tộc đeo chéo sau lưng mèo Nori
    const qSide = backView ? 1 : (dir >= 0 ? -1 : 1);
    ctx.save();
    ctx.translate(qSide * (rx * 0.72), -ry * 1.48);
    ctx.rotate(qSide * 0.42);
    ctx.fillStyle = "#5B3C22";
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.roundRect(-2.4, -3.5, 4.8, 10.5, 1.4);
    ctx.fill();
    ctx.stroke();
    // 3 đuôi lông vũ mũi tên trắng bạc thò lên trên vai mèo
    ctx.fillStyle = "#F4FAFF";
    ctx.strokeStyle = "#587898";
    ctx.lineWidth = 0.7;
    [-1.4, 0, 1.4].forEach((ox, idx) => {
      const h = idx === 1 ? -8.8 : -7.6;
      ctx.beginPath();
      ctx.moveTo(ox, -3.4);
      ctx.lineTo(ox - 1.1, h + 1.8);
      ctx.lineTo(ox, h);
      ctx.lineTo(ox + 1.1, h + 1.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });
    ctx.restore();
  } else if (cid === "sam") {
    // CHẢO GANG ĐEN BÓNG (CAST-IRON FRYING PAN) đeo chéo sau lưng mèo Nori (mốc 50–99% hạn mức)!
    const pSide = dir >= 0 ? -1 : 1;
    ctx.save();
    ctx.translate(pSide * (rx * 0.88), -ry * 1.18);
    ctx.rotate(pSide * (0.48 + Math.sin(clock * 4.5) * 0.05));
    // Cán chảo gang
    ctx.strokeStyle = "#181A20";
    ctx.lineWidth = 2.7;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(pSide * 6.8, -5.8);
    ctx.stroke();
    // Lòng chảo gang tròn đen bóng
    ctx.fillStyle = "#2A2D36";
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.arc(-pSide * 1.8, 1.6, 5.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Ánh thép phản chiếu trên mặt chảo
    ctx.strokeStyle = "rgba(220, 232, 245, 0.58)";
    ctx.lineWidth = 0.95;
    ctx.beginPath();
    ctx.arc(-pSide * 2.2, 1.0, 3.2, Math.PI * 1.05, Math.PI * 1.65);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

// 2. Đội đầu & Đặc điểm đầu sinh vật trên đầu mèo Nori (Nhẫn Chúa · Vương miện cánh Gondor · Vòng bạc Rivendell · Mũ Gandalf · Vương miện gai Witch-king · Sừng & Bờm lửa Balrog!)
function drawNoriLotrHeadgearShape(ctx, lotrChar, outlineCol, clock = 0, isDropped = false) {
  const cid = lotrChar || getLotrCharForSlot("main");
  const lp = getLotrPropPalette();

  if (cid === "aragorn") {
    // Vương miện cánh bạc Gondor (Winged Crown of King Elessar)
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.fillStyle = "#EDF5FF";
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.25;
    // Đai vương miện bạc
    ctx.beginPath();
    ctx.moveTo(-7.2, 0.5);
    ctx.lineTo(-9.6, -6.2);
    ctx.lineTo(-4.4, -2.4);
    ctx.lineTo(0, -7.8);
    ctx.lineTo(4.4, -2.4);
    ctx.lineTo(9.6, -6.2);
    ctx.lineTo(7.2, 0.5);
    ctx.quadraticCurveTo(0, 1.8, -7.2, 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Ngọc xanh Elendil giữa vương miện
    ctx.fillStyle = "#5BA4E6";
    ctx.beginPath();
    ctx.arc(0, -2.4, 1.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (cid === "legolas") {
    // Vòng nguyệt quế lá bạc Tiên tộc + Ngôi sao Eärendil trên trán
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#CFE6FA";
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(-8.2, 0.6);
    ctx.quadraticCurveTo(0, -2.4, 8.2, 0.6);
    ctx.stroke();
    ctx.fillStyle = "#E8F5FF";
    ctx.strokeStyle = "#486B90";
    ctx.lineWidth = 0.8;
    [-5.2, -2.4, 2.4, 5.2].forEach((lx) => {
      ctx.beginPath();
      ctx.ellipse(lx, -0.5, 1.8, 0.9, lx < 0 ? -0.45 : 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
    if (typeof drawNoriSparkle === "function") {
      drawNoriSparkle(ctx, 0, -2.2, 3.0, 0.96);
    }
    ctx.restore();
    return;
  }

  if (cid === "gandalf") {
    // Mũ phù thủy nhọn xám đặc trưng của Gandalf Xám!
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.fillStyle = "#5B6572";
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(0, 0.8, 9.2, 2.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-5.6, 0.4);
    ctx.quadraticCurveTo(-2.8, -6.2, 2.0, -9.8);
    ctx.quadraticCurveTo(4.6, -9.8, 5.6, -7.2);
    ctx.quadraticCurveTo(2.4, -6.4, 3.6, -3.0);
    ctx.quadraticCurveTo(4.6, -0.8, 5.6, 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Đai mũ xám bạc mảnh
    ctx.strokeStyle = "#B6C2D0";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-4.8, -0.8);
    ctx.quadraticCurveTo(0, 0.3, 4.8, -0.8);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (cid === "gandalfWhite") {
    // Vòng hào quang sáng bạc Istari mảnh phía trên đầu Gandalf Trắng
    const pulse = 0.72 + 0.28 * Math.sin(clock * 4.5);
    ctx.save();
    ctx.strokeStyle = `rgba(232, 245, 255, ${(0.88 * pulse).toFixed(2)})`;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.ellipse(0, -2.8, 7.2, 2.1, 0, 0, Math.PI * 2);
    ctx.stroke();
    if (typeof drawNoriSparkle === "function") {
      drawNoriSparkle(ctx, 0, -5.0, 2.6, 0.92);
    }
    ctx.restore();
    return;
  }

  if (cid === "witchking" || cid === "mordorMage" || cid === "mordorFlame") {
    // Vương miện sắt gai 5 mũi đen viền đồng rực của Witch-king / Mordor!
    const isMage = cid === "mordorMage";
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.fillStyle = "#201918";
    ctx.strokeStyle = "#E4802E";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-8.2, 1.0);
    ctx.lineTo(-9.0, -5.4);
    ctx.lineTo(-4.8, -2.0);
    ctx.lineTo(-3.2, isMage ? -7.4 : -8.4);
    ctx.lineTo(0, -3.0);
    ctx.lineTo(0, isMage ? -8.8 : -10.2);
    ctx.lineTo(3.2, isMage ? -7.4 : -8.4);
    ctx.lineTo(4.8, -2.0);
    ctx.lineTo(9.0, -5.4);
    ctx.lineTo(8.2, 1.0);
    ctx.quadraticCurveTo(0, 2.2, -8.2, 1.0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Ngọc lửa cam nhỏ ở tâm vương miện sắt
    ctx.fillStyle = "#FF6E22";
    ctx.beginPath();
    ctx.arc(0, -1.3, 1.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (cid === "balrog") {
    // Cặp sừng đen cong + bờm lửa cam vàng bập bùng của Balrog (đặc điểm quái vật không phải người!)
    const fPulse = Math.sin(clock * 14) * 1.1;
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    // Bờm lửa ở giữa 2 tai
    ctx.fillStyle = "#FF5818";
    ctx.beginPath();
    ctx.moveTo(-5.8, 0.8);
    ctx.quadraticCurveTo(-4.2, -7.8 - fPulse, -1.0, -3.2);
    ctx.quadraticCurveTo(1.2, -9.8 + fPulse, 3.8, -2.8);
    ctx.quadraticCurveTo(6.2, -7.2 - fPulse * 0.6, 5.8, 0.8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#FFD652";
    ctx.beginPath();
    ctx.arc(0.4, -2.6 - fPulse * 0.3, 2.6, 0, Math.PI * 2);
    ctx.fill();

    // Cặp sừng đen cong uy dũng mọc ra 2 bên đỉnh đầu mèo
    [-1, 1].forEach((side) => {
      ctx.fillStyle = "#1D1412";
      ctx.strokeStyle = "#FF862A";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(side * 4.4, 0.4);
      ctx.quadraticCurveTo(side * 12.2, -7.8, side * 12.4, 0.6);
      ctx.quadraticCurveTo(side * 9.8, -2.6, side * 6.8, 1.4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });
    ctx.restore();
    return;
  }

  // Mặc định (Frodo / Bilbo): Chiếc Nhẫn Chúa đội nghiêng phát sáng chữ lửa!
  drawNoriLotrRingShape(ctx, outlineCol, clock, isDropped);
}

function drawNoriLotrHeadgear(ctx, lotrChar, rx, ry, outlineCol, clock = 0, tiltExtra = 0) {
  if (!isLotrSurface()) return;
  const cid = lotrChar || getLotrCharForSlot("main");
  if (cid === "sam" || cid === "gollum") return; // Sam & Gollum trên thanh hạn mức để trống đỉnh đầu cho đạo cụ hạn mức!
  const bob = cid === "frodo" || cid === "bilbo" || cid === "gandalfWhite" ? Math.sin(clock * 3.1) * 0.45 : 0;
  const sway = cid === "gandalf" || cid === "frodo" || cid === "bilbo" ? Math.sin(clock * 2.4) * 0.035 : 0;
  ctx.save();
  ctx.translate(-0.4, -ry * 1.88 + bob);
  ctx.rotate((cid === "frodo" || cid === "bilbo" || cid === "gandalf" ? -0.08 : 0) + sway + tiltExtra);
  drawNoriLotrHeadgearShape(ctx, cid, outlineCol, clock, false);
  ctx.restore();
}

// 3. Đặc điểm mắt sinh vật KHÔNG phải người (Witch-king: mắt xanh lục Morgul · Balrog: mắt lửa hổ phách · Gollum: mắt to xanh biển long lanh!)
// Chỉ phủ đè cặp mắt khi mèo mở mắt bình thường — vẫn giữ trọn khuôn mặt & miệng mèo Nori đáng yêu!
function drawNoriLotrCreatureEyes(ctx, lotrChar, faceDir = 0, clock = 0) {
  if (!isLotrSurface()) return;
  const cid = lotrChar || getLotrCharForSlot("main");
  if (cid !== "witchking" && cid !== "balrog" && cid !== "gollum") return;

  ctx.save();
  if (cid === "witchking") {
    // Mắt phát sáng lửa đỏ-cam Nazgûl rực trên nền bóng tối Mordor (đồng bộ tông núi lửa!)
    const pulse = 0.78 + 0.22 * Math.sin(clock * 7.8);
    [-5.8, 5.8].forEach((ex) => {
      ctx.fillStyle = "rgba(22, 12, 10, 0.94)";
      ctx.beginPath();
      ctx.ellipse(ex, -0.2, 2.6, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(255, 88, 24, ${(0.52 * pulse).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(ex, -0.2, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#FFDC72";
      ctx.beginPath();
      ctx.ellipse(ex + faceDir * 0.25, -0.2, 1.55, 1.05, 0, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (cid === "balrog") {
    // Mắt lửa hổ phách rực sáng của Balrog trên mặt mèo Nori!
    const pulse = 0.8 + 0.2 * Math.sin(clock * 11);
    [-5.8, 5.8].forEach((ex) => {
      ctx.fillStyle = "rgba(32, 14, 10, 0.92)";
      ctx.beginPath();
      ctx.ellipse(ex, -0.2, 2.55, 2.45, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(255, 114, 24, ${(0.48 * pulse).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(ex, -0.2, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#FFE468";
      ctx.beginPath();
      ctx.ellipse(ex + faceDir * 0.25, -0.2, 1.65, 1.35, 0, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (cid === "gollum") {
    // Đôi mắt to tròn xanh biển long lanh đặc trưng Gollum trên mặt mèo Nori!
    [-5.8, 5.8].forEach((ex) => {
      ctx.fillStyle = "#ECFBFF";
      ctx.strokeStyle = "#36444C";
      ctx.lineWidth = 0.95;
      ctx.beginPath();
      ctx.ellipse(ex, -0.35, 2.85, 3.0, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#34ACE8";
      ctx.beginPath();
      ctx.arc(ex + faceDir * 0.35, -0.3, 1.75, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#10202C";
      ctx.beginPath();
      ctx.arc(ex + faceDir * 0.4, -0.3, 0.95, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.arc(ex - 0.85, -1.25, 0.78, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  ctx.restore();
}

// 4. Vũ khí & Đạo cụ đặc trưng cầm trên tay mèo Nori (y như Lightsaber của Star Wars!)
// Frodo/Bilbo: Kiếm Sting xanh lam · Aragorn: Kiếm Andúril · Legolas: Cung Tiên · Witch-king: Dao Morgul
// Gandalf Xám/Trắng: Gậy phép Istari · Balrog: Roi lửa · Gollum: Chiếc Nhẫn Chúa lấp lánh
function drawNoriLotrWeapon(ctx, opts = null) {
  if (!isLotrSurface()) return;
  const {
    lotrChar = "",
    rx = 16.6,
    ry = 9.7,
    side = 1,
    clock = 0,
    swing = 0,
    moveMix = 0,
    alert = false,
    pawColor = null,
    outlineCol = "#24252C",
  } = opts || {};

  const cid = lotrChar || getLotrCharForSlot("main");
  if (cid === "sam") return; // Samwise đeo chảo gang sau lưng rồi để 2 tay rảnh đẩy/kéo thanh hạn mức!

  const idleSway = Math.sin(clock * 3.4) * 0.045;
  const baseAng = side * (0.40 + moveMix * 0.18) + idleSway + swing;
  const hx = side * (rx * 0.92);
  const hy = -ry * 0.62;

  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(baseAng);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (cid === "frodo" || cid === "bilbo") {
    // KIẾM STING TỰ PHÁT SÁNG XANH LAM (sáng rực hơn khi chạy / nhảy / ban đêm!)
    const isBright = alert || moveMix > 0.2 || (typeof isDarkTheme === "function" && isDarkTheme());
    const glowA = isBright ? (0.76 + 0.24 * Math.sin(clock * 10)) : (0.50 + 0.24 * Math.sin(clock * 4.5));
    const len = cid === "bilbo" ? 13.5 : 16.2;
    ctx.strokeStyle = `rgba(74, 206, 255, ${(glowA * 0.50).toFixed(2)})`;
    ctx.lineWidth = isBright ? 6.4 : 4.8;
    ctx.beginPath(); ctx.moveTo(0, -3.0); ctx.lineTo(0, -3.0 - len); ctx.stroke();

    ctx.fillStyle = "#C6F3FF";
    ctx.strokeStyle = "#32B5F2";
    ctx.lineWidth = 0.95;
    ctx.beginPath();
    ctx.moveTo(0, -3.6 - len);
    ctx.quadraticCurveTo(2.1, -3.0 - len * 0.52, 1.25, -3.0);
    ctx.lineTo(-1.25, -3.0);
    ctx.quadraticCurveTo(-2.1, -3.0 - len * 0.52, 0, -3.6 - len);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#6C4622";
    ctx.fillRect(-1.1, -2.8, 2.2, 4.6);
    ctx.fillStyle = "#E4C46A";
    ctx.fillRect(-3.4, -3.4, 6.8, 1.45);
  } else if (cid === "aragorn") {
    // KIẾM ANDÚRIL — NGỌN LỬA PHƯƠNG TÂY (Lưỡi kiếm bạc dài + chắn tay vàng chữ thập)
    ctx.strokeStyle = "rgba(210, 236, 255, 0.45)";
    ctx.lineWidth = 4.6;
    ctx.beginPath(); ctx.moveTo(0, -3.2); ctx.lineTo(0, -21.0); ctx.stroke();

    ctx.fillStyle = "#F5FAFF";
    ctx.strokeStyle = "#5B7898";
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(0, -22.2); ctx.lineTo(1.6, -18.5); ctx.lineTo(1.3, -3.2);
    ctx.lineTo(-1.3, -3.2); ctx.lineTo(-1.6, -18.5); ctx.closePath();
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = "#E8C464";
    ctx.fillRect(-4.8, -3.8, 9.6, 1.7);
    ctx.fillStyle = "#2E241E";
    ctx.fillRect(-1.1, -2.2, 2.2, 4.8);
    ctx.fillStyle = "#E8C464";
    ctx.beginPath(); ctx.arc(0, 3.0, 1.55, 0, Math.PI * 2); ctx.fill();
  } else if (cid === "legolas") {
    // CUNG TIÊN GỖ LÓRIEN UỐN CONG + DÂY CUNG ÁNH BẠC
    ctx.strokeStyle = "#C99B4E";
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.arc(0, -5.5, 10.2, side > 0 ? -1.16 : Math.PI - 1.16, side > 0 ? 1.16 : Math.PI + 1.16);
    ctx.stroke();
    ctx.strokeStyle = "rgba(232, 246, 255, 0.82)";
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(side * 4.0, -14.8);
    ctx.lineTo(side * 4.0, 3.8);
    ctx.stroke();
  } else if (cid === "witchking" || cid === "mordorFlame") {
    // KIẾM LỬA NÚI LỬA MORDOR / WITCH-KING (Lưỡi sắt đen obsidian bốc lửa cam vàng rực cháy!)
    const fPulse = 0.72 + 0.28 * Math.sin(clock * 13);
    const flick = Math.sin(clock * 18) * 1.1;
    const len = cid === "witchking" ? 18.2 : 15.2;

    // Quầng hào quang lửa đỏ-cam bao quanh thân kiếm
    ctx.strokeStyle = `rgba(255, 86, 20, ${(0.56 * fPulse).toFixed(2)})`;
    ctx.lineWidth = 6.8;
    ctx.beginPath(); ctx.moveTo(0, -3.2); ctx.lineTo(0, -3.2 - len); ctx.stroke();

    // Ngọn lửa cam-vàng bập bùng ôm lưỡi kiếm
    ctx.fillStyle = "#FF6E1A";
    ctx.beginPath();
    ctx.moveTo(0, -5.2 - len);
    ctx.quadraticCurveTo(3.4 + flick * 0.4, -3.2 - len * 0.65, 2.3, -3.2 - len * 0.22);
    ctx.lineTo(1.5, -3.2);
    ctx.lineTo(-1.5, -3.2);
    ctx.lineTo(-2.3, -3.2 - len * 0.22);
    ctx.quadraticCurveTo(-3.4 - flick * 0.4, -3.2 - len * 0.65, 0, -5.2 - len);
    ctx.closePath();
    ctx.fill();

    // Lưỡi kiếm sắt đen obsidian lõi nóng vàng cam
    ctx.fillStyle = "#2A1814";
    ctx.strokeStyle = "#FFE272";
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(0, -3.4 - len);
    ctx.lineTo(1.35, -3.0);
    ctx.lineTo(-1.35, -3.0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Chắn tay sắt đen có mũi gai đồng cháy & chuôi kiếm đen
    ctx.fillStyle = "#1E1614";
    ctx.strokeStyle = "#E47A26";
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(-4.4, -4.4);
    ctx.lineTo(0, -2.8);
    ctx.lineTo(4.4, -4.4);
    ctx.lineTo(3.4, -2.2);
    ctx.lineTo(-3.4, -2.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#281C18";
    ctx.fillRect(-1.1, -2.2, 2.2, 4.6);
  } else if (cid === "mordorMage") {
    // GẬY SẮT ĐEN ORTHANC KẸP CẦU LỬA PALANTÍR CAM ĐỎ (Săn kèo Mordor!)
    ctx.strokeStyle = "#241917";
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(0, 5.2); ctx.lineTo(0, -15.6); ctx.stroke();
    // 2 ngạnh sắt đen cong kẹp quả cầu lửa ở đỉnh gậy
    ctx.strokeStyle = "#E47A26";
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(-3.2, -20.8); ctx.quadraticCurveTo(-3.0, -16.2, 0, -15.4);
    ctx.quadraticCurveTo(3.0, -16.2, 3.2, -20.8);
    ctx.stroke();

    const orbGlow = ctx.createRadialGradient(0, -18.8, 0.5, 0, -18.8, 7.2);
    orbGlow.addColorStop(0, "rgba(255,232,126,0.98)");
    orbGlow.addColorStop(0.5, "rgba(255,102,24,0.56)");
    orbGlow.addColorStop(1, "rgba(255,80,16,0)");
    ctx.fillStyle = orbGlow;
    ctx.beginPath(); ctx.arc(0, -18.8, 7.2, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = "#FF7822";
    ctx.strokeStyle = "#FFE278";
    ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.arc(0, -18.8, 2.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (cid === "gandalf" || cid === "gandalfWhite") {
    // GẬY PHÁP SƯ ISTARI (Shire vàng ấm · Rivendell ánh sao xanh bạc · Minas Tirith gậy trắng tinh)
    const lp = getLotrPropPalette();
    const isW = cid === "gandalfWhite";
    const isRiv = !isW && lp.isMid;
    ctx.strokeStyle = isW ? "#F2F7FC" : isRiv ? "#465D78" : "#6D4A2C";
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(0, 5.2); ctx.lineTo(0, -17.8); ctx.stroke();

    const orbGlow = ctx.createRadialGradient(0, -19.0, 0.5, 0, -19.0, 6.8);
    orbGlow.addColorStop(0, isW ? "rgba(255,255,255,0.98)" : isRiv ? "rgba(224,244,255,0.96)" : "rgba(255,244,196,0.94)");
    orbGlow.addColorStop(0.5, isW ? "rgba(182,226,255,0.52)" : isRiv ? "rgba(130,198,255,0.52)" : "rgba(255,210,104,0.44)");
    orbGlow.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = orbGlow;
    ctx.beginPath(); ctx.arc(0, -19.0, 6.8, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = isW ? "#FFFFFF" : isRiv ? "#DEF2FF" : "#FFF3C4";
    ctx.strokeStyle = isW ? "#A8C6E4" : isRiv ? "#5B94CC" : "#8A6228";
    ctx.lineWidth = 0.85;
    ctx.beginPath(); ctx.arc(0, -19.0, 2.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (cid === "balrog") {
    // ROI LỬA RỰC CHÁY MINI CỦA BALROG!
    const waveW = Math.sin(clock * 14) * 2.6;
    ctx.strokeStyle = "rgba(255, 92, 22, 0.55)";
    ctx.lineWidth = 4.4;
    ctx.beginPath();
    ctx.moveTo(0, -1.0);
    ctx.quadraticCurveTo(side * 6.8, -6.5 + waveW, side * 12.0, -15.0 - waveW);
    ctx.stroke();
    ctx.strokeStyle = "#FFE26A";
    ctx.lineWidth = 1.65;
    ctx.stroke();
  } else if (cid === "gollum") {
    // CHIẾC NHẪN CHÚA PHÁT SÁNG TRÊN TAY (rực lửa cam ở Mordor, ánh bạc ở Rivendell, vàng kim ở Shire/Minas)!
    const lp = getLotrPropPalette();
    const pulse = 0.72 + 0.28 * Math.sin(clock * 6);
    const rg = ctx.createRadialGradient(0, -4.2, 0.5, 0, -4.2, 7.2);
    rg.addColorStop(0, `rgba(${lp.emberRgb}, ${(0.78 * pulse).toFixed(2)})`);
    rg.addColorStop(1, `rgba(${lp.emberRgb}, 0)`);
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.arc(0, -4.2, 7.2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = lp.ring;
    ctx.lineWidth = 2.0;
    ctx.beginPath(); ctx.arc(0, -4.2, 3.0, 0, Math.PI * 2); ctx.stroke();
    if (lp.isDark) {
      ctx.strokeStyle = "#FF6218";
      ctx.lineWidth = 0.85;
      ctx.beginPath(); ctx.arc(0, -4.2, 3.0, 0.2, Math.PI * 1.1); ctx.stroke();
    }
  }

  // Bàn tay tròn bé xíu của mèo Nori nắm chặt đạo cụ!
  ctx.fillStyle = pawColor || "#59CBF0";
  ctx.strokeStyle = outlineCol;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.ellipse(-side * 0.4, -0.4, 2.35, 1.95, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function drawExactNoriBase(ctx, opts) {
  const {
    x = 0,
    y = 0,
    rx = 16.6,
    ry = 9.7,
    earDroop = 0,
    gait = 0,
    moveMix = 0,
    faceDir = 0,
    tilt = 0,
    squash = 0,
    scaleX = 1,
    scaleY = 1,
    showShadow = true,
    skipHat = false,
    skipVisor = false,
    showSaber = false,
    saberSide = 1,
    saberSwing = 0,
    extraPass = null,
    faceDraw = null,
    chiikawaChar = null,
    lotrSkipEyes = false,
  } = opts || {};

  const _lotrRole = isLotrSurface() ? ((opts && opts.lotrChar) || getLotrCharForSlot("main")) : null;
  const _wizardRole = isWizardSurface() ? ((opts && opts.wizardChar) || getWizardCharForSlot("main")) : null;
  const _ckChar = isChiikawaSurface() ? (chiikawaChar || "chiikawa") : null;
  const { pal, outlineCol } = _ckChar
    ? (() => { const cp = getChiikawaCharPalette(_ckChar); return { pal: cp, outlineCol: cp.ink }; })()
    : getExactNoriPalette();
  const effScaleX = scaleX * (1 - squash * 0.72);
  const effScaleY = scaleY * (1 + squash);

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(effScaleX, effScaleY);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (showShadow) {
    ctx.fillStyle = "rgba(0,0,0,0.22)";
    ctx.beginPath();
    ctx.ellipse(0, 1.4, rx * 0.92, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4 chân ngắn tũn y hệt nori.js
  const paws = [];
  for (let k = 0; k < 4; k++) {
    const frac = (k / 3) * 2 - 1;
    const baseX = frac * (rx * 0.62);
    const phase = gait + k * 1.45;
    const swingX = Math.sin(phase) * 2.5 * moveMix;
    const liftY = Math.max(0, -Math.cos(phase)) * 1.9 * moveMix;
    paws.push({
      x: baseX + swingX,
      y: 0.35 - liftY,
      rw: 2.25,
      rh: 2.75,
      rot: Math.sin(phase) * 0.26 * moveMix,
    });
  }

  const isVaderFull = !_ckChar && isDarthVaderNori() && !skipHat && !skipVisor;
  if (_ckChar && typeof drawChiikawaSprite === "function") {
    const _baseW = _ckChar === "usagi" ? 29.2 : (ry < 9.5 ? 30.5 : 34.0);
    const _ckClk = opts && opts.chiikawaClock !== undefined ? opts.chiikawaClock : (typeof nori !== "undefined" ? nori.clock : 0);
    let _ckEx = (opts && opts.chiikawaExpr) || "normal";
    if (_ckChar !== "usagi" && _ckEx === "normal" && ((_ckClk + (_ckChar === "hachiware" ? 2.5 : 0.3)) % 3.9) > 3.76) {
      _ckEx = "blink";
    }
    if (drawChiikawaSprite(ctx, _ckChar, {
      targetBodyW: _baseW,
      yOffset: 1.4,
      expr: _ckEx,
      faceDir,
      lookY: (opts && opts.chiikawaLookY) || 0,
      clock: _ckClk,
      gait,
      moveMix,
      armMode: (opts && opts.chiikawaArmMode) || "",
      leftSlap: (opts && opts.chiikawaLeftSlap) || 0,
      rightSlap: (opts && opts.chiikawaRightSlap) || 0,
      cupSide: (opts && opts.chiikawaCupSide) || 1,
      yawnOpen: (opts && opts.chiikawaYawn) || 0,
      sweatSide: (opts && opts.chiikawaSweatSide) ?? -1,
      earDroop,
    })) {
      ctx.restore();
      return;
    }
  }
  if (_ckChar) {
    const ckClk = typeof nori !== "undefined" ? nori.clock : (performance.now() * 0.001);
    const ckD = getChiikawaRoundDims(rx, ry);
    const ckPaws = makeChiikawaTwoFeet(gait, moveMix, 4.6);
    const ckGeom = { rx: ckD.rx, ry: ckD.ry, earDroop, legVis: 1, showArms: false, armWave: 0, paws: ckPaws, clock: ckClk };
    drawChiikawaBackLayer(ctx, _ckChar, ckGeom.rx, ckGeom.ry, outlineCol, ckClk, faceDir || 1, false);
    paintChiikawaUnifiedSilhouette(ctx, _ckChar, ckGeom, "outline", pal, outlineCol);
    if (typeof extraPass === "function") extraPass("outline", pal, outlineCol, ckGeom.rx, ckGeom.ry);
    paintChiikawaUnifiedSilhouette(ctx, _ckChar, ckGeom, "fill", pal, outlineCol);
    if (typeof extraPass === "function") extraPass("fill", pal, outlineCol, ckGeom.rx, ckGeom.ry);
    drawChiikawaHeadMarkings(ctx, _ckChar, ckGeom.rx, ckGeom.ry, 0, outlineCol, earDroop, false);
  } else if (isVaderFull) {
    const vaderSilPal = { ...pal, body: "#11141C" };
    const geom = { rx, ry, earDroop, legVis: 1, showArms: false, armWave: 0, paws, hideEars: true };
    paintNoriUnifiedSilhouette(ctx, geom, "outline", vaderSilPal, "#4A556B");
    if (typeof extraPass === "function") extraPass("outline", vaderSilPal, "#4A556B", rx, ry);
    paintNoriUnifiedSilhouette(ctx, geom, "fill", vaderSilPal, "#4A556B");
    if (typeof extraPass === "function") extraPass("fill", vaderSilPal, "#4A556B", rx, ry);
  } else {
    if (_lotrRole) {
      drawNoriLotrBackProp(ctx, _lotrRole, rx, ry, outlineCol, typeof nori !== "undefined" ? nori.clock : 0, faceDir >= 0 ? 1 : -1, false);
    }
    if (_wizardRole) {
      drawNoriWizardBackProp(ctx, _wizardRole, rx, ry, outlineCol, typeof nori !== "undefined" ? nori.clock : 0, faceDir >= 0 ? 1 : -1, false);
    }
    const geom = { rx, ry, earDroop, legVis: 1, showArms: false, armWave: 0, paws };
    paintNoriUnifiedSilhouette(ctx, geom, "outline", pal, outlineCol);
    if (typeof extraPass === "function") extraPass("outline", pal, outlineCol, rx, ry);
    paintNoriUnifiedSilhouette(ctx, geom, "fill", pal, outlineCol);
    if (typeof extraPass === "function") extraPass("fill", pal, outlineCol, rx, ry);
  }

  // Vòng lông bụng khác màu y hệt nori.js (ẩn khi giáp Darth Vader hoặc nhân vật Chiikawa đã phủ bóng mochi riêng)
  const faceShift = _ckChar ? 0 : faceDir * 3.4;
  const clkNow = typeof nori !== "undefined" ? nori.clock : 0;
  if (!isVaderFull && !_ckChar) {
    ctx.fillStyle = pal.belly;
    ctx.beginPath();
    ctx.ellipse(faceShift * 0.55, 0, rx * 0.45, ry * 0.55, 0, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
  }

  // Khăn choàng & Mũ phù thủy · Áo choàng Lórien & Nhẫn Chúa · Giáp & Mũ Darth Vader trùm kín (Death Star)
  if (isWizardSurface()) {
    drawNoriWizardScarf(ctx, rx, ry, faceShift, outlineCol, clkNow, false, _wizardRole);
    if (!skipHat) drawNoriWizardHat(ctx, rx, ry, outlineCol, clkNow, 0, _wizardRole);
  } else if (isLotrSurface()) {
    drawNoriLotrCloak(ctx, rx, ry, faceShift, outlineCol, clkNow, false);
    if (!skipHat) drawNoriLotrHeadgear(ctx, _lotrRole, rx, ry, outlineCol, clkNow, 0);
  } else if (isDarthVaderNori()) {
    drawNoriDarthVaderSuit(ctx, rx, ry, faceShift, outlineCol, clkNow, false, isVaderFull);
  }

  // Khuôn mặt (hạ nhẹ riêng cho Chiikawa & Usagi đúng tỷ lệ đầu mochi Nagano; ẩn khi Vader đeo mũ kín)
  if (!isVaderFull) {
    ctx.save();
    ctx.translate(faceShift, _ckChar ? -ry * 1.02 : -ry * 1.14);
    if (typeof faceDraw === "function") {
      faceDraw(ctx, pal, outlineCol);
    } else {
      drawExactNoriDefaultFace(ctx, pal, faceDir, false);
    }
    if (_ckChar) {
      drawChiikawaCheeks(ctx, 0.76, _ckChar === "usagi" ? 0.92 : 1, _ckChar);
      if (_ckChar !== "chiikawa" || !faceDraw) {
        drawChiikawaBrows(ctx, _ckChar, outlineCol);
      }
    }
    if (!skipVisor) drawNoriSciFiVisor(ctx, clkNow);
    drawNoriWizardFaceGear(ctx, pal, clkNow, _wizardRole);
    if (_lotrRole && !skipVisor && !lotrSkipEyes && !(opts && opts.lotrPetting)) {
      drawNoriLotrCreatureEyes(ctx, _lotrRole, faceDir, clkNow);
    }
    ctx.restore();
  }

  if (isVaderFull) {
    drawNoriDarthVaderHelmet(ctx, faceShift, ry, clkNow, false);
  }

  if (showSaber && _wizardRole) {
    drawNoriWizardWeapon(ctx, {
      wizardChar: _wizardRole,
      rx,
      ry,
      side: saberSide,
      clock: clkNow,
      swing: saberSwing,
      moveMix,
      alert: Math.abs(saberSwing) > 0.12,
      pawColor: pal.body,
      outlineCol,
    });
  }

  if (showSaber && _lotrRole) {
    drawNoriLotrWeapon(ctx, {
      lotrChar: _lotrRole,
      rx,
      ry,
      side: saberSide,
      clock: clkNow,
      swing: saberSwing,
      moveMix,
      pawColor: pal.body,
      outlineCol,
    });
  }

  if (showSaber && isSciFiSurface()) {
    drawNoriLightsaber(ctx, {
      rx,
      ry,
      side: saberSide,
      clock: clkNow,
      swing: saberSwing,
      length: 15.8,
      moveMix,
      pawColor: pal.body,
      outlineCol,
    });
  }

  ctx.restore();
}


// =========================================================================
// BỘ NHÂN VẬT CHIIKAWA CHÍNH HÃNG (CHIIKAWA · MOMONGA · USAGI · HACHIWARE · ANOKO)
// Thay thế trực tiếp Nori thành nhân vật gốc trong phim — KHÔNG cosplay!
// =========================================================================
function isChiikawaSurface() {
  return _ensureNoriSurfCache().surf === "chiikawa";
}

function getChiikawaPropPalette() {
  const c = _ensureNoriSurfCache();
  if (c.chiikawaPal) return c.chiikawaPal;
  const th = c.theme || "light";
  const isDark = th === "dark" || th === "midnight";
  const isSand = th === "sand";
  const isIce = th === "ice";
  c.chiikawaPal = {
    isDark,
    isSand,
    isIce,
    sparkRgb: isDark ? "132, 204, 255" : isSand ? "242, 196, 78" : isIce ? "126, 200, 246" : "248, 146, 172",
    sleepCap: isDark ? "#68B5F0" : isSand ? "#F2C44E" : isIce ? "#7EC8F6" : "#F28CA3",
    weapon: isDark ? "#68B5F0" : isSand ? "#E8A638" : isIce ? "#7EC8F6" : "#F28CA3",
    weaponHi: isDark ? "#DCEFFF" : isSand ? "#FFF2C2" : isIce ? "#E0F4FF" : "#FFE6ED",
    pouch: isDark ? "#68B5F0" : isSand ? "#F2C44E" : isIce ? "#7EC8F6" : "#F494AA",
  };
  return c.chiikawaPal;
}

// ============================================================================
// BỘ SPRITE GỐC + BIỂU CẢM CHUẨN NÉT VẼ & TỶ LỆ GỐC CHIIKAWA FAMILY (v114)
// - Mực nâu cacao chuẩn ảnh gốc: #5F443E · Độ dày nét đo thực tế: 0.56–0.85px
// - Trạng thái bình thường: 100% sprite gốc nguyên bản
// - Chớp mắt & 23 biểu cảm: tráo sprite mặt sạch + vẽ đè đúng tọa độ mắt/mày/miệng!
// ============================================================================
const CHIIKAWA_SPRITE_META = {
  chiikawa: {
    w: 163, h: 135, bodyW: 160.0, anchorX: 0.5,
    fur: "#FDFDFD",
    bottomShade: "#FADAE2", botC0: 0.58, botCurve: 0.0125,
    eyeLx: 0.344, eyeRx: 0.654, eyeY: 0.480, eyeRxN: 0.068, eyeRyN: 0.078,
    browY: 0.322, mouthX: 0.500, mouthY: 0.591, chinY: 0.665,
    src: "data:image/webp;base64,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",
    blankSrc: "data:image/webp;base64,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",
  },
  momonga: {
    w: 204, h: 158, bodyW: 160.0, anchorX: 0.4313,
    fur: "#FCFCFC",
    bottomShade: "#D6EEFC", botC0: 0.70, botCurve: 0.0145,
    eyeLx: 0.295, eyeRx: 0.571, eyeY: 0.562, eyeRxN: 0.076, eyeRyN: 0.084,
    browY: 0.478, mouthX: 0.432, mouthY: 0.654, chinY: 0.717,
    src: "data:image/webp;base64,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",
    blankSrc: "data:image/webp;base64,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",
  },
  usagi: {
    w: 164, h: 185, bodyW: 160.0, anchorX: 0.5,
    fur: "#FCEECB",
    bottomShade: "#FDE2A6", botC0: 0.72, botCurve: 0.0148,
    eyeLx: 0.351, eyeRx: 0.647, eyeY: 0.610, eyeRxN: 0.048, eyeRyN: 0.044,
    browY: 0.430, mouthX: 0.498, mouthY: 0.700, chinY: 0.752,
    src: "data:image/webp;base64,UklGRiQoAABXRUJQVlA4WAoAAAAQAAAAowAAuAAAQUxQSFEKAAABl8egbSRH5/CHfe0LgIjI4ZQp5MXMeZY5yDlL+Um5Szhs20aS/O3uvf03nGQGU0FE/ycApc28zbTV2xTMYC5REv8a6SA02oRFkV+RI5vDxp4lW5gA8BJ3BSpn3KT2BB4U4L3hByRLNoBw0SgXMF+AN/7/TDny/+/xetXpdJIOdozMDtcavM2Pbdu2bdu2/XnbNtfe8dzWGOTdM/Gp1+tCupM6na66HBETwIYOkd7qTlrRSO8Qyfen/MrzW5c/9JqzaBqJzHzOC/Yv3f7h96+4ZEmcz/75H3kFwOL//MJsGia+79c6rD7+J5jkyPm0F2C1gFc89FVpNr+8Qy3gqnzWDiRDrW1ErwKA162zC7I+Wd7EShBWm3FTwHMTarBA/5XWY+fV1uZ6/jwi9HeIkhfHT+OseYVXGeus/w9nnY89FzwvH0DXYdVTrxJbk/z3bFgX7zf3jMjTL6qcddqur/Wwluri72hkna6Lb5CM6IpuMtbt39mO0k/k708HWw8W3n1S88G5o/i6gl/zYtd+ge8XUvofEHIRriyOG+s3/3ykX8XvSp0ghrfengv3ew8KCVU+YyRKH9W7q5gArX8OzUNYPjftksL3HvI+ysy8eopa/paQBeORSXFSxuolaK/AZ4uR0qunO0gOxD84o5IEDtO34udCnQR4BSEHymeNxjTKUWIvZzeJo3wGkgPnFe4k3tlx6RE5hqZBXqGWAYljLxRNo75jPz2E9jSJlRu3mWSAfXuQNLhs7rd/h2saieNHCMNPuUnqVMbRfp0WqZ3DZPEwDbbpuwVPd3Me9jaxo5dwA5ZKuL5VD78Y9qGphJuwVTBKg9tHkGEn3t6HpIIR+k424JNXDz8Ya5FcmFATwLkWSSXWnhl+yoFpk3QzW+i1jSYjGZwSJ/1Em97eyKYcGE2arxKjgyRzZpDhN9qA0JrqwdaZBmAPGWw1gHMVAjA6RZOeg0aNq3u5NZJ7Z5SeLc1d3QTEXu3QiOVgqZmq1wRIMuFcDryZsVXCJEaDT+HDbwlpot1rdzOXGfrO2SvqTUGg0ZCD7jxNjvfyBlyXHsOHHRiNbupVNYBcfiYDuvgg1sBWfNV4E8QVhr/6ebyBSM+xBoz7F9SHHjxCk9prugHnPEoGzzUgtFc5+xuAe8mgc46QDDoYgDQgPJoD4+Ql8VTCzpYL4Ok8LN+NDT/X2RNYuq3jrB5BknHuGfHhh3IvngrMAadDcuPeFc2B80Ek3Wox2YSkgu+jIgu3L4Z0GgAmZ9IFnk/IgckTx7Fk7XEEREjt8kwHyQGBdzQxDaDpjNtRsui8G00kUfcgwuhIMuddUuXBuOtJ9TSAAnRGk4WVD6J58Gr+7R6TGQi7g0kak4dPCpl0Xi+SLFQhVJM4iXibVbkQOie6liaGz6+BS6Q2+ayPhlxQ8UepXN769JjObUbTxHDfK51sBl7R1TRrlDR19Wu/V+VDwsidaomiAxJI6/Ki45ILrYAfJVWjMbzqW6DSDEglIMd+9i0eBs/k/v9834OgQYabVsCRn/9Qt9sVGbzVdu/P3ghUOrw0wNQ3vbnb7XYvzrIhzSq6F17zZRMQdDipRPb94I/vg1qVDetuFZz9//84g2JDR4k8/8e+Zx+RwAZ3IzD3un/8OIoNFVHjBT/4zZPUogxDswre+GcfoYo+PLTmwLd+EcSgDEs3FV71G6cIw0KdqW/+QvEYhKEaVeb+9o9mVYeCGp/yhZNYYPjGwKO/A9XGE+PqLz1ErQxljxWvuwHVDRbg019JVGFYm3cf/xYIG0rY8elbQBnuU5+xC9k4AjceplaGvEaO3YLLRoncsAuEoS/O7iNE2RDiurflShbV2NNGNoAwdiNRyKQY104x+MLENAjZFNg3gwwau3aR3Y4w8GNkV9DRARNBsoPQ0gFynFzbMj4gzrML2aKODOrcRbLt6Cw+AK4LXbJ+9rwOgC4/hOXMebor3lTFI2T/BHgzgftXxDMn3EOzrieeqJzMO/N34w2YXrgDI/sW7jkTPJ3zZorQebNLMpcPXFIvAl18K5rI9Jl3q1GEpnefCong/3EK0XkNIYmF954KVgx6catqAmfuf8QoRtM/JqSQ/7ysXg6I/R2+Pn3sTRopyKjveijYepQ/jeolAfyNs97wwGs1UpRRb3+nxrWp/O6KUpryOyZrC/y/1qURw7vfrnEtwo654KWBxF9hzRU/I5HirPX/7w7WT+LYN6Dl4WHul/F+wT9tTywQovz2E1U/5xsoUqse/Avpo3HPp3goEfDvr0MfvnA0UqS1/vWdVa/IlyJlYtXZn0dWqR866qFMgO8i9ODzWpFCrfVPqFYZn4GUivJpEgGxrUfRUhGuP+gKgRdPRSmWuvViFOBlOAV7DMDkVqRclOdrRGzyZrRchBt2uSrXbnIpmDh2CyrcoEbBOscQ4SheMnAAN7ZQtMph6shhtGRg0yiMT1K06lv3w4GtriUDVQfagbJ1NsEUXjbGDXBd6UAHNpePQk3xTkBVPm2Q8lGoy8dAyifCSvl8Ao6jpVPDM0gBOYWrPAgX5sSLRngOHrtE2bDYReypsjG5eJaKB8smciYqPEDR1txPMD5moWQit+PGiafFC4bzB1APCx8nlovx0SAgfIiCreV3qMB4V115sVj1yQQwPXWnW6kYj4+JAMp/CqVa619QAURef1G9UExega7ycOF1Essk8v5NSk+Vmy/Olgn8DaEXgX/p1iUSW3c9pazhtlmKVH6bqh+Bv5dYHnHkwxd0eQ0qM3N4ceA/jrDWwK9rLI26/aeElTVJ+NKPaCwLG7nr9WGFtet/fFYXKwmTKz+Gsl7xI1e5loP65GGUlIewcnBmSCvsw4uB60nW2o6UwljLJQ1EE6QAXMCM5ALziOfOlYsg6XDiIwTLmytnI06jysXLeMY8cv5+lKaFO48TLFdW8Zr9VAzi8Q8gLpohg8W3Q2AQneUPPwBRNDPmgXvuQJTBNOUj//rdB4miGTEPnPif+1AG1oXuVV/zXQdxU8mCmwrH/+p/l3AG2UJk6ku/8fkQURly7h7gzj/978sEZ7BdNFK98ss/ZwtERIeWGwG67/nn984RzBl80Qh7PuNzXjINbojIkHHMVSHe+/ZXHYdgzsYUwWDfZ77iRbsAzEGRYeDuLgHg/AM/8+IxEBU2sqg57Dx29Prb9gVWuwkCyEZwcIdAz2cfeuCOO54AVNn4oubA1gM3zty26dBEh2iIKP1lALyfO6rQfeLRhx+997GnAVSFISmCO4DsnLpm296927dsng7Sl+YdX41fnr3w7NxDlx47/dwCgAjOkBUBd4DO1kPTV01PT09NT01Njo8LIgiCANLDVzkO7vjy/JVu9xPd7mx3dvbUs10AFdyd4SwgIIiITE5OTU50Op3xsfGx9mi7PTLSqioNImBmsV5ZWV5aWlxanJ9fmJ+bu3K5e/nyiru5OI6TQQFEEEHQsdHR0XZ7ZKSqQlBVwM1irOPy8vLS4uLSworjuLsDLk5Ghf6CgIAACD0dwMFxnN5OzoWGnSEIAFZQOCCsHQAAsGIAnQEqpAC5AD4hDoZCIYT6UZwGAIEoA0yIKXB5k/n/7l6NFkfvf4v9mXcL2F5lfMv/a9Zv+g/Yr3M/oj2B/1b/Yv1w/Vz+5HqM/p3+W/dP3bv9/+1Xuz/xfqE/2H/AdaZ+2nsT/sh///Xm/cv4Yf7x/y/St//+ac/ir4b/3/8h/3U9jfxP59+1frf/jv6//39/T/rvI59gPwv94/bL82PmT/W+JPwQ/vvUC/Dv5H/bvzB/t37c8vXsfmBexn0X/Hf3j/C/7z+8ej5/S+jn1V/xH5Z/3r7AP5d/MP7z+Y/+A////u+8v7v/i/Gn+3/5z6APsB/jX9L/xv9w/x//Q/1///+1v+X/3f+c/Kb20flH94/4H+Q/yX/t/v32C/x/+c/4j+5/5z/sf4X///+r7g/ad+u3sifqN95qIHoo/nSEw/DZX6MPddG+0duTjYdF+eAD193HUqelFSBWSL3p+RN7kCnaNfM6XtzbXk5bdJ7LsMOMAqqBK1KHqRBrZ/J+doV3hxzwHf9cND2QSpTvm2IaCptLC3pqL4JSQaYaoU02+9DaRTtaTuwJftCfKuDaS0C4lYnCtDlECYSZ80BdH7zo9yJ+3iYtKy9Qf/mOMAzouojhPcWN/0jzH+pNondwbnimUWPXwOqs2YYSUrgE+V3TVGP6c9ZkxQQEVsOpnRDLv3EjjW5CI5I0EWVHbwFwTTkZvnV3qHcTDThKgBgmCj7Wdr7yoPYvRT1WUtb6EJa4orwJHd+EvNhyIwkLl082fu8lOlVF50zhdkJAeQ7zwk4Rh1uMhoutOFUOoZcIlbu6bnxP0EeqNe+2/FsE6GGFIO2L7CYO9N5OgMplgb8L7/z0j+FnS5ZuFncmvWJ3wocS0zsr4akl6O9ikkwnfI6+wD5/shpYubUxgT4uuUTiYtblT4IHa4C+lL3wd8n+ddlGwJLXsz5GrcHrLDEUVuzV+G0HpexUS32IopX8zy5aJbuHnsff6WAv5O0N/sKFNJRt29JIgOaTh5BNUnjtCgNwdewqnWKzbGRg/yrEQIEyrOBr8uf+RqNzuN6QAcAAAP7/YBj7jVEytuUn2EKlZHqCa6QLS0ZntGZbCapqO83O25lpfGTtinHG4uJTpFb+6k5V7GIaHeH8rBXTtJlNEOHva1FK3xB9T+I4ughCzYic1zE5JhkcxwpHIb7mm++htMFnx0NJyzqwvb4r8hG8o/7V1ZUzgC1IGjjo//qFHIYnEUl6RDKu9u09kNQ/WbVqnKHaUDzoNXWG//AhN0/+I+DZKNGsPnJmyD8Yhl3q9zXJxvPLASktZz7g/BoQCZjgAy1xSkNWssiwN5G5C4GpdYbLyFiqU5IN6NVcBMfQcDyBJof7eu9CdFRmLxFw+sKlGhUN07wuNEgWHG1MjnuzLaMuNM67l25b3hQk1TmOo8fPXSZO4Pf/bqet2neClyAG1Us+sGfISt19E0Vp1efBnzh1MHgVzm3Gc3Cbs6uUw+oGNs4Z0JRlRsUD0dHcy0rLSdMMVMCqaxfk+7yeFwoJPjkKnfPd8mQlFFWtv8fma2YxjgXmVJSbRKUHB2yn2eTkb9kU8nVFbJFS887Zz1TWtIyUWoNL61Ay/r03XlbDbWtIIFmPblalGgExgvDsAfEQJmb6yGEAEyaCRiVPUyA9Ilv1ZNbtCoEdTYz+bCLyhvtuV9ZtTwNnvaWPrALheNQDe6b/TAFcCldZEzqgrapIYR8Ne4g+gDUafhKfnzmSBhmXF29zX8DEQ6e0uQwiQFi/vOKSPylxGEQwI1M+f9475t8YeI3gAD/48Vbu3tbORGU86gxrL8I4bZKcoCluPxBsdjSRc1u73dlnP1RHRlnDQaDqfLZDErk7Zc5oG6XAsFU3UzzEjeRvSPNDzU4LPGsQozGzVVUQhfkGr7kQckqLMUWE6MgeV3Lh3p0J3h+7RZBe+4r5SIAYV1GmcLjDBpW75GAGTqrucuWkuyBHITiWmysqZAGBnXd9LsUbUrPST9fqWu6+EHN4PgmVSty5PTu7edPzkhtnWZ4rK/qL9ZbamEqc/PpLCRS5YqV05R6KNGYGnTFCUv2T+LyQlUYIgY9m5BTBSyiHRCPEYwMfLymOSuh9pam2FYvlJ1aPDTE8qCJ39D1KYtFfKcEkBd5oszq40IbLhgX9ajAl+v7McqQsoQbv1eKWuwk828O1oPYwoGQyCELchNn5rC5A/EBhW603Uy33k1A3LaivqV7+IzzMsKS5ed1oR8Lar5j/3MPWIS5Ht76s1L+Fd1MYqQRmjPqvnSQdN5Q1avE/LvjuMStYiluNn3nUnAyfDs+y8jnZZUtzdkcxUGIfOxNlEJipuhQiL7TsHF4nrC9Mf6u5G8tLTWqGWMNKgS4zv8Y2MLJsVwVWJdUaRwYMq/vBCdn23kHq8wEwxPX3Z2+KmobEvS+VHvkZ+FL8kT2zFAgwqQ/AlwVCJElL0kCJTJp4ZZFjbf2mNKliuCppunu/jx2lkb+SOWNrZfwVU40ufRRo3Whwx4n/Y9S1AlE64X7tIsC1kBV5sBcUViYLm0OAr2JVxEH2u1UzwK3djLtkGftj9iOgpZCI4HnQetG2W9gbAdIh+ENDaf/BuUdR2d5jOOqmxsIlDp6HWZ4iRc5WsAHJ3H28sifRW8KXzpDVWVdWX/pYLUSEncG6uk3DpD9tSsGLmerRRwUiHPbyZUFvgTSfr6MqJ9CcVXw/PAQZMHOLY4bY80dGLpXFW6IhCtN6pwCPYoI+d3/2IcWOG2VRz37GFfV7c4vjoPO0DNh2RHMCNkRReD/FCD3iieKdLnVmLxSndup2tD48iz+Nurar2T5vUtgDKa6D7noBR1+pkzklQNKI+ZSv1N+nOfelGfEJHGGzVaFhvrpEc4gMVg+L2evv2IxjyxKx4SLlMEzqSBcQHPsYloN0bvfj1O1dVDOSfbj7HQnNcqAzPp/a2qZn31suo/MKX14mCXxp+4oawqPyU03oEhm9kFqmscA+rGok+p5jexUMBlte869lP5Mt0egRPcjLoRllpkpprSHesDuMHvVuMYtf1cn9CkAN3eUco6GrsMugH9IcVWYr3Hs9zO7JtNT8VEHdXMLdp73tZvVbwHmVYkFpZ/Pe8OmOAR2pI6DaUGusdFcmOm5Zqp+nDu8rzDWc0lEcKVVxZemqYk55fyoMgIPToB1jEvOtYAdXkXL+gmeT2K6c7aZOBtwrlMmQ5ZEAUkrBLskE/HPmXnOMsqwlmewRs5ly9Xc5ZeVlGw0uepezuWRUFDbS0PbucE+2klb1buNxX3DwyguVmYeW8DgOQo+SO1HOgSYjGoHMWeyQHArggknhu3Kogaq+7HsqQfjNxp27qdMG/9rRLAvWCT46uRNvsrIUVGJee520EN0rZ5KDX7ympZ4qhWl1Y0ZUHzV+wpO3Gv3KVGf5PYxg6YXZ/4ngFL++iiiehb/kdH/HnHoJBuCUyy324nCeHgnLo8rTTlrvseiy7I/o5TskqHVFE+i4uECOUmuIzCrSRjBQso8LOqTUDIxc/jv+BQ05WCEWedY92VIZ2UsNgGweQ/gf4vhyazf175fQGb1POY5wxYh3cDH11N1b75UxOJ7CIgcrp0eaU9ruBc2/aZEP+21HlUFJ2NHtSoBgHsABsA0/a64xHZF8h8JQH6kzEXZumvlvfIDSoHzScqrdjOwAAAF//8fBw2rRMYRGhkDM+Ev/kGxYPu5svomLSWnZ7E3k0gu7pDY80mBgbejsphH7jHJUF1f61l/Eg5IqXLnlaOUr8+8jV3RVyxcHT6hHX/kiUzwkPapTQAupnhqeUyaoxP8LYRcrI+drHQjmCE9Cz8/lmmfahsewkpK6SIqNiFwklmBZDhjGWYmjmC+6BXgyaUldP982NBkwn2SEMZqtU/JUjHKlwiBII33uIb/IfBh6jRvd789DMV+kVLcZBk8bFup3hD/8IDxLZ9HaPsdjEt6WLPg684V/6hqROXupIDzPsICWaHQzliK0Lg25o2+3y/9XpAevHi+KkAA/4/4tBGcMhAoz+800RwqDpD0Gp7dXNyUS+WiMMVGCO4Z3CwZsMMtWeRdcYHEFQewa7TPUY076ew+3gylJVl3ZO3/XCxAMQwwj6GMNftJ3mZdoCknlEKLzhVi3Kbw+vUvnEUFYqkVSezmEi0xfqnJrGEBCB+NbYQFxe5MGT5rl2/vr6NFaPebhc0tjsMXm/vSlZfkVZBcCPjkDAKqha0z5O1e8dDPsYR0WHf11p4aTEEzXePdDQeGujUAn+R9l1Yxv+OIbaBRVnZK9Tzm4TU2OzNH5EjJPPJjnDPOtVVe3kKTejm1Hh2t0/An8aTVdiTiF8UgqieDblBWPr/K0NMaG1JqB3F5wRffM6NHC/lSjF8G4w9fN5/enE17A76D62kzS/Cg66IzFM/1R3H3JIsVwWqv0oxFnmHj1WiTsrFVtcbbscB66Wie/GnMJNePoht9+h8sq82swe6mKtVgB1G7FJmgUYIfffnaWRoBRKuBgHTY+H3j/YW2Qocr9dge0tsNyTFdGKT0etNF3wS4a38i/i0i/l96KNCDFJ3IUCOyksiTXTuKBY3fif1yJq2BD71MJ8aZmpHG10+X3tHAL2EjeBI5ArpiYEEMnsm1CGLW1irjzKRgKfK646O4I02EvewQtFGPwDK3BCS//QKgS2EmGbw68NDx1pJzLwXPja+ffxmCBpTPQS051hMh6GOI8eOELB1gaBMcvNx6wi30lvnI2HCDhwP40mu5hVGFYhBfpBonvZHwrvs/Up9gXWDX3BhG8Akt1X/zDQLdkPJ0zlpeZ64Pr1QAGfYltxqjc/nHZSAi3bky65pJfYINjwRTQevOZlTDa8uh4hWqwMSXM9rsZ7/+oJWp8/JjhS3yIZyIwGsOAmw6bgarEUrUTWrYMpY7a1Uw2VfIf2fF3bOWTGm540fOfgT707EwJcJHpVW1AEeEVMpPDX3z620ncVZrea0xwiEd+igGG+gJkxML1DMjAW+v3XYB0uUNe9VKWLruIfaG9aRIkZQOtZiKvhg41F+n/ISZzJMeCNW6k1/ZcBV3jIhGIFs8k6AlCJRMZyjVFFcht95OhmHsdNWUIGqEsVrjduT9ckIV+yXX/m451/77Xapjbb59UB22+QvtRkBSAqfvyVj6YmA9GUMtS/DshkwuNHnOScR+JE1DoPPRGeDqdZ8XV41UTNhisnv5c/idpWceAtBHyMPwixJEWXzQYgQaCHH99ZE9/i0rQ3TZ+Xl+R4ht0EPGaLEqUWA5zZppM1Gkrm7KlOKhxmlwOTa2YM+7qmC4Z/GUXiq2G6O6h08jAh25v1FBaaJtYcmZuo4+uxpnQL+/prxllgxVhCTM9lBtEJTvUoG7ncpGahImJG5tqOM38HKqlKVfs/2ILW+3IxDX6o1mKBj9i0/ntfQltyARnrp7XpZkfGP3brUT9heCphpPAIReSjZr06r4fSxyrytO8mIAA4Y3pJ117ox9bBNRaWQpR57izNNmQpvXiMaEB/0FqoYtu7UDP0ycLLeLvluhoVsYoXkzv1lOVVxBrcOLtX0X46In8sGbKYJq2LYlzPm6Ujx/udYhRJCFj2N2QqT10pOYa9bcFMUJpCPEOqfgu4SsxAhSwRPvoLVgaz9qOSHoYgRtYhpLz3MWKNca6sYt2Uj+iQR++3JYVf/XU+9CxKHW6/1sxcSLuiEVQJ/nTy07pWeD5evMef+NsPxu6W9DLc/jfC2qanNpL7Dw/Uw0dr/4L0TxWXNcXBOj/p1E7PUiVziH2+r7AfUUL3/gd1QBoDuA7W8IWfAZ5hFGa1zlVM8hLrVlvNm+KJvHjXeyR90mUuK8LcXxFT52uAwlU+h11biBbmKq1vvj0QNBat3G40Jt1kpS/7i1JtMY6Txmn/Ns9k1q2TvX+6qn16gTLhbyiXHgG7zpN0w4+i6PNIWVDNw3gTWfyTb1KbYdUCMuWQ9X8jeVagi9EIBbiXhxjFn4SY6hrmSVCyprxLjAMGSApAKo0ayfjxaxnHi2HC2DEDdci7jrcG5//FqtqsyEfZFlNOXhPjpkQ8UxowKzuNh5pv0UjZ4f9KITM3ZMuteLW3Bm/CNyqNe3cWnNuNCtGy3wgQGYQMB69BPQKJYnNdcxZD1e4IAcX8S4nnAkmTt/8ZYe3B7sEI+cTawwHDnzvzfQEOJ88V57p0CIeNdRWv9ZUB+CW1cJIGWz0l3xmHCm9VtyHw4BbDL8j+OeYkhyPK23REnG1p+8nU1kQpU/ZM9TNUI/lK+UpaepflW30WB2lfv0nqcbL1KybdpNOtR5Yx5+X10gdbQ/NoYza8tczyLWsHx5GSL09UI8Tjv7HHB3wxDVGMTrAJ2Tx4Q/Lu9GzREEtl6YK83n2ATM3cmA5P/nPOJOmnQt1RpKzN3uPpr26iWNjpnQBJn5Zmn92aCmGeN5N3/7MoibZqjoWQ/sxhJAxmganwulljzFnjx97bSznadYMdTEOr8KtMhcn452LoNR5qeXHZ/fNC+dN5xq+V5QDmf5zB8lTjFxL8Q3u0/q2l/V94sJ43laypxAg6o+aMeEbpNwpguK7KRcESy6iSTtA+PiWSx+scl2BXlxFxQbs3YcWI9pk167W0Gdvd+qTBBm3GpdrXDbcE22y5euzUpmMwIan+lB7oD1rNSg3eEDoHA3CyVHHKlZPsMn2+XQ6fq7XCa/v65+SK1TjsA64oXZpkYDKCOFbBUnglFiPmi99REJByNZzWE56yksMX4vJjx3krzfZ+SgF81aTcup9BdNs63BSjRjJCZU2jB8Tg0Td2/ha6GnSHJlXNCpej0KtOarjLKsk4NfpEKwhmxn8PlQmUsimgHj5mEmcqxUjN76D7CFvd0f1h+F1zACjTILH2sClKg6S9S9ft2LBJrxpDXiKVGPTbFW/FYi6Vgu3Bpa/mNJBnuAVPo+0qsbSqwG1a9CavOI3IhPwAbh319NvVhV/jOvafYmeNJb+IpytCBXTdutOCiP7Ucq88k95BjkJAxAlEVs8BkPR3N9k3+rv/ywOn/CV4y2eRzWQBhbIHGQsexYYgu8oQGtGEoT8sNUUWgYhHHyMgtAPb3lcg/wotQZqhNCGGocFcYuVFJLgXfHvZVRJOb9hmb+Qd5gAZNb//hIM3OAowqVJ9AlWfn9DWnKgKY5WCg3YQoW4xofIpv2hkcwgCG/Y5SXgRSpHiE7oIF+qXeVrCIrLZ4Ym7/x7Ov1cwmfZqRjgqhExgd6QJZDFiLXLrS3bt72GJdhfatqadNvfE3tDNuelKgBNkgHiAZ1oNodfi2anjjMmW4r92wGlsrKuS/g/TWkay8LQZBSO7+7FePPFz2wQhGp49aTNbYfirQ3dttdfVqPdqUSgVL612DPbSndTXoqaLwrqiYYmpsPCFhchG7qNzncehW+vTmO5B+WHVVRZmb/xNgwUkkHSA0DOfHXUXMNUWXa8GFI4VsPIZ/busVoQaeKCCB5DpvT4m4kj+DpV288aW5Ixyxs8/jdaNvfsSV0BEh/UjQ3WsMd0oWYO9EUm816twCdsHIpADj0NTLgWDfwoceo9NJK5UR3YM+JGeXZa96bRPo4eFEUee35iGj0ePl9fUuxTg9lyuNFB0RFQ6+jcK5E11vMSV876KJG1Dk7tETdncNFO9ilD+l5hJ7TUmL+XU5QYph/+RfurPcWc9SQvv/HhznXqVVt02uIIoZIlZXkiQB0fw9746eaGBht609kUkFKb32wmnVz+btJ33LwWunmbM0c4Z6SeQJ/DjaOZ8PFP7wqcJd90Tv30Vh8vWAfTBmA0pRELzyF7UybyPsF90RtKEn+aT2FZCUv6fywqrcRoDfMFHgQOjjkdD8BW+WQTvQdg17OH7PwYOZYQOW1qu2KsZTNOIDjp76JgvF2hsJqvqB8QIlzEpHKrT9oy+vHKSWX4Rrp3oqBPbhcawkBOPThU2SE1tEOOjnB+c+qhsZqHcXn5RtSDJOV6ZQEq3Kr6vA/JZJTrD2imXLChqUIDaagWwoSSkaPvv7irlP2eA4GvW158L2uwUJ4uaPGJ0iNjnSv5/DUTNg1Gud0Le3+3WCNjtHkpQ/7Ivk591Rwn3vmG6E08vOSaqh4vOD+SS/xWzXJBZLqu+ZWkoT1Y5F5JUEgAzrxSU2j2amjz8vCqdTAFhspEaLj5ywmEDGN0O3bhcVcKKw6pD6nihVFWYP7rcaPpy1ZhehCXWbnOhlYHH6knVD7zEKTYdjtlRfD8eJqFgEn1sAqA5NGtsQ5pycn83drk6nG0kgMrLYzpZDshDRXC6GDwp+uwrH+MxOsKGQRa2i1kaE+zIQIA2XoEiharMF+4iYb25ijwRyiW0uo70aDfYj+PlhvQ4/VBxfEcpq0WW0Zm44DJLv+PywAbrFuaVIkEKPnXD4K6CseC1IKJs4h3ridIqRTGpV75vXJewbpSHsr8bHic5z/XDZT+RxCAh1C5qQD0rmjD60Wecm4o8zmoxpbdNtOAipG/2cGO6IS5aqiBjRMlFKcgCHBTVyH6ABfUpimc41S7YyFZffmvBpnoVGirY7zNnfn26wvFrdv39ILjCkWR14S5OfEeS9y2VMsRaGMrSyWLMEvXPqWZbWULDdWvSY2g24rGT+uewGznsIS8metqjWLK4CRRYbY58N1Z0fdKof4aK/N5FABsGkr+DWOjVq8QcVAOmChXivHkTlGq8wUqZgumTsSzUSaTP2QfMofiQceeKFTWXxZr1qQBFzHrrKNMxTUHngFSCH3M37IN+g+QHFI4KBPj+h3rg9L1RbBVYvaDFfil7aBhgefVZhF/G5EYP72D1WSUs+HQLBX8RSSO6KvXh6vzmIWJcWQtXRWTOc5nTP9u5r6HbsraZa+tE0Dt8h2nrEtNzEsduGwnNkSsDMJC9/F6kswoxc9LJgLDYxbQf9G1hBcKntPGUT3rBBl9v1NyebURLA6/wq9edt6a8ZG8NXKu6it9UBxYgqv+NU0OUW+NwJQnJrOcJF4/3DWSiaDwwo+Zn9NH64qBQjR43hiAtkbnnv0vww6SgYVXB6OVZS0oHrsdnmtss/Jd5CmDbaEZleaHjIyHWntdEtdHKtUKh8T8LyU5XOp3i6DupNPQfntaayRBXfTbCM+2FD3DiCHoPl3hlov6jwQSvJ0FTiUpurvJKqFu9WpZv1hm4oa3ZrHy8uVAtoA5ATFoVrfnBYIryRjXAuXR8SorTCRKWnnrn/OzTIzYMbyPNmqCV9p63LO7Egz8E4wco7f8cb19nrhjTd1zaGbh2Vuq9cYsffw7/jUpzKqox790HtxIhzfUeALelc8veCRQ03dJ20J1EbVCrDSTEY2SINUG6qBZUnJApG4QeWvo+To6VU4icsIuXgS/pSquVPzsiGcI5Wqpb6w4gklScriwp5kbm/Ut6kDfzUT59MjtmG4Fq//w4RmIr+UNEh0z09FQssEv6GGymyKfWdUdmGRgjjI0cSQWIVF0GbEdYvDxJfazmDlS71meUKhnLI7xpDrEuwRjpIMkPD6LGQ6mH/zTUEQmYJ5jfrZzBXKPyMlVYn8V8FsXGIRJ+2a/fNJPxijy4oOe3sUz+rzFIPytee/KbnyMqDi9FC/FmRu1y8Dt5yVfK8NzhgCy9bxblCaRe271hAh5shwDsLa879untnOl7+qv008dIxnwE8F5gTxlxz6H84TSoA2xE57VCAFldl0dGtkJ6EtkqwBqoqwtTtAkLu5eQRuIbwxelby0Xa7aepdiG69Xh0eYqjAxj3UOwSrZpd4m7sCAkUGMlz7/YgHUIZg5d8JgVH8ZUafIuuH3VZYpy13nksTinKjnpaJp6Z1XKHwMgO+BX9F7vqj/TUfqa1gIOWPhbN8iGvOVyr9rbJSJqTG7Rp9aEY/+UpdFeeRjNIwr55v54APIVcsbo39sMGmA5w2TXuJ8CkqI0u5GNKbjjw/1aciV1OHnyWfvj6sOiPN/x5qlusoD9BQVB5prcDBZHD0PpJl3Ypsk6MEZr/lYLZS8SIhESxNSGhFqXJCKPXlntOWGjruTAOQlyl4rhsdhLdeVJVD+OFAQ58zC+y/aVuuwGq25l3cpDJDgxjxdBcFX9KSPSVqFYGbN7Tl/DvYyfHMiA3dcfMxj0FNT9J/iBT4bmDdFoAAAAAAA",
    blankSrc: "data:image/webp;base64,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",
  },
  hachiware: {
    w: 164, h: 145, bodyW: 160.0, anchorX: 0.5,
    fur: "#FDFDFD",
    bottomShade: "#C6E7FB", botC0: 0.58, botCurve: 0.0125,
    eyeLx: 0.344, eyeRx: 0.654, eyeY: 0.516, eyeRxN: 0.068, eyeRyN: 0.074,
    browY: 0.390, mouthX: 0.498, mouthY: 0.620, chinY: 0.690,
    src: "data:image/webp;base64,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",
    blankSrc: "data:image/webp;base64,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",
    sadBlankSrc: "data:image/webp;base64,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",
  },
};
const CHIIKAWA_SPRITE_IMGS = {};
const CHIIKAWA_BLANK_IMGS = {};
const CHIIKAWA_SAD_BLANK_IMGS = {};

function _preloadChiikawaSprites() {
  Object.keys(CHIIKAWA_SPRITE_META).forEach((k) => {
    if (!CHIIKAWA_SPRITE_IMGS[k]) {
      const im = new Image();
      im.decoding = "async";
      im.onload = () => {
        if (typeof drawNoriScene === "function" && typeof isChiikawaSurface === "function" && isChiikawaSurface()) drawNoriScene();
        if (typeof drawCabinetCat === "function" && typeof isChiikawaSurface === "function" && isChiikawaSurface()) {
          try { drawCabinetCat(); } catch (_) {}
        }
      };
      im.src = CHIIKAWA_SPRITE_META[k].src;
      CHIIKAWA_SPRITE_IMGS[k] = im;
    }
    if (!CHIIKAWA_BLANK_IMGS[k]) {
      const bm = new Image();
      bm.decoding = "async";
      bm.onload = () => {
        if (typeof drawNoriScene === "function" && typeof isChiikawaSurface === "function" && isChiikawaSurface()) drawNoriScene();
        if (typeof drawCabinetCat === "function" && typeof isChiikawaSurface === "function" && isChiikawaSurface()) {
          try { drawCabinetCat(); } catch (_) {}
        }
      };
      bm.src = CHIIKAWA_SPRITE_META[k].blankSrc;
      CHIIKAWA_BLANK_IMGS[k] = bm;
    }
    if (CHIIKAWA_SPRITE_META[k].sadBlankSrc && !CHIIKAWA_SAD_BLANK_IMGS[k]) {
      const sm = new Image();
      sm.decoding = "async";
      sm.onload = () => {
        if (typeof drawNoriScene === "function" && typeof isChiikawaSurface === "function" && isChiikawaSurface()) drawNoriScene();
        if (typeof drawCabinetCat === "function" && typeof isChiikawaSurface === "function" && isChiikawaSurface()) {
          try { drawCabinetCat(); } catch (_) {}
        }
      };
      sm.src = CHIIKAWA_SPRITE_META[k].sadBlankSrc;
      CHIIKAWA_SAD_BLANK_IMGS[k] = sm;
    }
  });
}
_preloadChiikawaSprites();

const CHIIKAWA_FACE_DECALS = {
  ck_normal: { w: 78, h: 54, oxN: 0.2577, oyN: 0.2889, wN: 0.4785, hN: 0.4, src: "data:image/webp;base64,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" },
  hw_normal: { w: 80, h: 58, oxN: 0.2561, oyN: 0.3103, wN: 0.4878, hN: 0.4, src: "data:image/webp;base64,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" },
  us_normal: { w: 74, h: 42, oxN: 0.2744, oyN: 0.5568, wN: 0.4512, hN: 0.227, src: "data:image/webp;base64,UklGRlQHAABXRUJQVlA4WAoAAAAQAAAASQAAKQAAQUxQSL4BAAABkCPbtmor68n/z6Vcv7u7u0e4xBJTL8ehIS5t+BGSU8Q0gg6QreDYPvd+8oiYANgmKpU0Ah1JpSIQLWVI8k/xdlB2rj0g2cWKw6hCcxCyiG/RjKoVsElr9HlDG7S2W6AjvC/kaX9p00y7cD/q6YKuNn10LsDvQtWJcya4sexnl+45E4O2IvDVMCgx6mdWgCVdU6LpZ12i6GHHz6nAL+hnjwUKfvoEjg2IuPXBc8ftpgluiHqC09/NQUMfXBBAl24Fxg4idoh4y6Jpt1BKmFQbCEesVJupKNSCCXiq/EZgs/ipdJFfhHUfSgCmpwdKEN1pYFMgjubpbBxAEkkrVOCVJLNuwBCAKOxLAJDyQa2EMWHj/9KXPmFIyJA6KDCmxQYA1CAcIfkGQCmh61NukkJpxJBAQWqfJB8VgANqdwFUSfKsJuF5QuGr7EMaI/FhqpsIfkaRRNNPQmZ23uKfzc15SM9pxIuG5frIoqHTn0xK+d7sIzk7CwCrmeOP96duDiG0JZIjcQWxQh2hHib5tqkJfYEkzwz5cOEJSc4/7lFCr5D8FroyAB0ZNgD5XkM2fEASShZX5K02ADSvhBb+t1ZQOCBwBQAA8B0AnQEqSgAqAD4dCoNBoQaqZgQAcSxgF8Exuw/CT7NxpHRcM16Xbc+YDHet6Lrqr5z+KX7D9mV2J9aP3J0CP0s+k/kponf6h+S/5VZxf8v/uX5Z/kd6gWoF2o9Cn8e/u/5c8wN2T7AH8W/kn+H/tX7d/6L6Jv1r/Of1z9sP6N7RPyH+t/5D+zft79AX8Q/j/91/tf7o/4H///9Xxtfq77D/68BDL6vZRiOlvNWjI8n9ZZjFP/2/Lw5Hy71Ss2YDen2uf7daagw+DOaaoPf+p/pfibkzkRYdY78YH86uLpnpf22D029/UNdIPW//hTZkmZDAPZYvVSAA/vYRYqKHyZ8m3ZMkESHKESURWw4Aq891yRGLUn7BRkWC2HttAJXJglVvi4B4c+/tjvz0fT5z2nHSYOUMIo3HKiWlubsl6ZVjR5UnQ/8uAIjxeUT168s67HYmSmx3iRyp5XbXDj/8vyX8712xT8OnVSf+tAon1zv9+MvQa7KpRZst3bFbAjupxuWX5UYkZb/kVACRUYCJXFnDfIms/qhrx8G9kSsnymAGVEEa/YfqTVaVpjHIUweMqGHKra8Ci4tXJvzubVIAkqfyWZ8jsqW73aRbBsIifyfvGZGZGXwH1VPd2V5Wkynlv/c5Dj6V7lP8MwKg/qHFu3RefSdUtzzvBKyhADN+wCjxe8APaAS1WU9PIx3gNPvCl25imyBMusarQQVSmxu/9uojN6VA0Vtt7se337fWjXK/92pOLgN1aWOE2L2f68kFjnOEE6CkrpDHM/AT00uXYzaKaxK8s/+bSOusn1LdAJgB+t2GguZ2bRE4MAwOVZgC4MJuJFOWQm85ggGIcrmU0/treMTRmKM1YWVilrXbd/YR+ohqml47TUjRZ0fVJj9BEDj+0dwE05Uh4qTUMcKzgquZ7DOxHXIUEM86clHg5IJVgDB/yzP/CdQ1vp/6k/9un+A4QNXtSGMi3RSAPq9IriJ3//ydPkL52TEbOYTz88RWOpXa7SbJUcH296HRKVRwXbAgLLpO1dFfmUxLIoE9YdFauK12RdtoETNCTS9PYHB0wXEGzUExOBLSUQTC3UPpLU2B9KuZ9EznMhdwlvd2OWQsJPFFb21fUmmcTZFaH+beZsc0hrXCWZ+HnWTW2DDOA7K9ZAQHT848+iAVePXdD8IrG75VFvyCeh9rZ0Ia0KO6K//5xEEWaSZJrmGekAXVvcN5TMi1SzDA4ZHx//zCDiRDSEvNrDaj2JXtNeWnFLeD/vQTrA6LJ7Zaurn3g1H/+ptqYUmu78mM03vnRyy6b2wsZUyqX/rztlaiJ3snKDpZQoUYHvPbqcXaeYwWPaUuoFgpBP94QIvYP7467/Hz5MW+qfwWmLnLfHy+Z87LWYJrgxR8YdAcZ4sxCDK3bHH+pixYvjC0smAPdxQw/hAVaBvQIscjvi/q+AHyh+TVJD5JMlHgg+Tpjf07R9u8uul1cfZj9cFDV1dKyaU/XR0EuT7GSmnQH/zV7J9frfJrBtZPq/BDfXCrZE83LtSNWByeC+1qRZ5Py78WaFoeZCHaNCnEwmXAg/NILYX+iidGZ2lwY6Mf+5ttKRWVBxfBw9z4++1Z0vHWbOfRDlKpQvbRriVedE8hg53HOkeWu4JQWNWdlcVtoo842lCSwuciWS/EBZ4AWiGUPWfz+p/sJD//8vIcrlhhpFisHg0l9KvvB7hF2j+hJx57tbadTgLvR1Jv5UtXoOB/sVjobxv3IZOnuNGMreXoJ+bDWE0bxozyo8vLz/pCDCF3MQGsIRwQ+mf87W4aKuZ++GbFQIOvCcDzJcLLLfSWI3/CWBfw5HvhzX+Jy5GO7dIkr0P9jjEAGgAA" },
  mm_normal: { w: 89, h: 45, oxN: 0.2157, oyN: 0.4494, wN: 0.4363, hN: 0.2848, src: "data:image/webp;base64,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" },
  hw_sleepCap: { w: 110, h: 77, oxN: 0.275, oyN: -0.105, wN: 0.45, hN: 0.355, src: "data:image/webp;base64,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" },
  mm_sleepCap: { w: 58, h: 38, oxN: 0.375, oyN: -0.0138, wN: 0.3, hN: 0.2538, src: "data:image/webp;base64,UklGRqAEAABXRUJQVlA4WAoAAAAQAAAAOQAAJQAAQUxQSFsAAAABcOS2jSTp/59Wz1JdTlJ1j4gJ4My+b+V+G6M9jDewsMraGqsrrM85x5Yhm0Y8nwHn2HnHG9n8lXdx6J2cJOsBrn4nwSSYBEyiCfFJkGJFbQhEabhH80m/C44JAFZQOCAeBAAAUBQAnQEqOgAmAD4xFIhDIiEhGAlcrCADBLKAXz3qQxjbY1e3V56V1gHfg6KPz4fzfp85F/bd6e4j/M/8dbZfeXqLf0j9RPc+/lv99+TPq4+V/977gf8d/oP+e/sP7xfCr1Gf6oMf44a7Lm7/Lm3azyX9TQHbWoWi/yz05fvRnjV5b1m1s2OC+tu8bs7IT7Wcht7KX6crNZ/EEvvbFKFsQwtDDgP/N/XEz9gAAP7/6UJY//bYDqD75H9uIy8dGiJQh0rVg/ZursfnLquNO/7EM9n0r7EY4XyjmAXKq6ujkb7exd1q/395K8n9Src4tjZ7cNMqhN634akPT6+WLG+kOOsK7V/SHxyqE7ndiJMs3h5tZ67aGqI9Bmq7DIcXenZ/fBfjhL5ZkGSOxoLHnVOmDjGNmjE2Ewvw9RRhSIymYb/m380xHL68BEhhgExFf3EkFNW+N5eYmz4td0eKt6RS8IWmENXmMPpj3NHSyn7QLCFZgNImBZy8JlujkVPrBZNijFJ/xzhSvdV5eC28se4Q9Xzl5GLNlbO5OcbAi+n7aASRvY5S074flrG/IzbOykC8fqIK/+pwcyJPu6YhkTa/9LVxnTVOwo+xVMEROPIwSuvcBbFDcGgiWPYs0FJVb5WDQ/P0iTBTVtKWoO+Z1fpmkqeHVQopoCLOfDwr/nRR/n3dwlKOixQOrvOD7vZF8xqXn+Xpqi5KvCDDqBSHXiqXZLj//4tHLFTbpNl2UiDG0kIH//OJviFW8nlISf3ybtl2zwKjBIJtyQrJZBCNZHLFMaGIsOtUQyxXrrSpZTwv3zIDdYaGnlivgL8CGG63G2dhCmLeSddkpy1JIS22p5oWZMKxyCl9n5+Uk8/3wuZyOxueG0gUIsttuKc9jFyJc5cdr9O/4d7WzkcSxC86jfLDOs9un6GAmA5biF18r/8jSAq1e91kQ9/ieiQm/dBWsfNXKU8RwqdHbw7Qyo23HC+lu2K7TLuDDH+FUG6jh6fkgFKrMstbB0Y502bKo5I3rCoRCOoK3M+efP6e/taNCIjRpWgNRFnZiK6tdDwinM/9ohC3D+SHIJfOhs8+LIZad8ge6aQUXu3k2u8hOd/NBfv/vkMvu8mT8btlfNqfqhjZ0gt7wkErcMoIhF1UdUdJ3m6okfha6V1JQ9I3w3VKTw6+mCTTba+cWn5Hq6JI8V7DwWwP/oPUprEv5p+8VtWQ3Ep8SzNtZcaDVkFfzH3SbHuyhKNbHJRlhzdsWDorG5m9XXqFJRi3Q0mB+K/Id7bjpGYRcOuZCM6F5KI/VudLjzP/f9gkTNVpFAKiH1/kh0U9NBRgw/6rKJxPFcO8N0cWumAg4YhCVOh2Mp22nVszk92/9Mrt64YgMXfttWBrPr+g4urgig//eWMhgtOOexAAAA==" },
  ck_cry: { w: 152, h: 82, oxN: 0.079, oyN: 0.2564, wN: 0.8539, hN: 0.5592, src: "data:image/webp;base64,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" },
  ck_teary: { w: 112, h: 84, oxN: 0.2618, oyN: 0.2959, wN: 0.4819, hN: 0.4364, src: "data:image/webp;base64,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" },
  ck_scared: { w: 118, h: 89, oxN: 0.2355, oyN: 0.2458, wN: 0.5045, hN: 0.4594, src: "data:image/webp;base64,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" },
  ck_waterfall: { w: 130, h: 131, oxN: 0.3018, oyN: 0.3178, wN: 0.4112, hN: 0.5003, src: "data:image/webp;base64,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" },
  ck_grimace: { w: 118, h: 68, oxN: 0.2454, oyN: 0.3225, wN: 0.4976, hN: 0.3462, src: "data:image/webp;base64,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" },
  ck_brave: { w: 116, h: 78, oxN: 0.2489, oyN: 0.3167, wN: 0.4992, hN: 0.4053, src: "data:image/webp;base64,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" },
  ck_happy: { w: 111, h: 83, oxN: 0.2347, oyN: 0.2949, wN: 0.5187, hN: 0.4683, src: "data:image/webp;base64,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" },
  ck_softSmile: { w: 117, h: 74, oxN: 0.2312, oyN: 0.296, wN: 0.5257, hN: 0.4014, src: "data:image/webp;base64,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" },
  ck_pet: { w: 120, h: 87, oxN: 0.2542, oyN: 0.3069, wN: 0.4791, hN: 0.4194, src: "data:image/webp;base64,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" },
  ck_brightSmile: { w: 121, h: 108, oxN: 0.2736, oyN: 0.26, wN: 0.4454, hN: 0.48, src: "data:image/webp;base64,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" },
  ck_love: { w: 134, h: 121, oxN: 0.2392, oyN: 0.3032, wN: 0.4924, hN: 0.5368, src: "data:image/webp;base64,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" },
  hw_nightDoze: { w: 140, h: 98, oxN: 0.3036, oyN: 0.3930, wN: 0.4266, hN: 0.3368, src: "data:image/webp;base64,UklGRlYPAABXRUJQVlA4WAoAAAAQAAAAiwAAYQAAQUxQSKwGAAABCQaNJClKz9HDrH/Bxw4i+j8B8BBTVUkCFoKY3LfNO1H3AAvDtzub/ew84f+1ljKu2EundYMhJEjw/3hrRCRtAgThv1xCxASkp9u2VTe2ta33ORdoadmCsOxtK0zBtHkfZmamHDNz6vyQkzq/gDHJzMznBJNJsixeNOdICKIUe+nwOSUiJkCWAAS5SkIAwZHVWiRHABGAR4IKKkW+BlVPCkEMHjqieNqp4HbLGDGSE7Wnv+hUWF+4dQQ0Tr1jbmOlPeje7lxuCo+eAp79yXc+sVZzrgWWh4tA5dUfrRUDGHune3srzQEAr/nEM1ZMuXwthDp0q294V6HbrQO3bl2xRC4+7rmnqm65+ttTGoeufOZNK41uTe3+7FoD2h49AeaXahWq5lcDxx4uAKUnvmCznv3pxtblCHmpUHjw+Lr+IchDp4rVYj28uT2MkafaC9QBjjTzQ9EAAI+CIkVAEckPgCSsHIX/F5cjMo4TZGaNJSGCKTlO8oIA5DCJIM8Fh5MCv+C5bA0AUDzfcx1t0kE3Z8b6vo0tIABkRO4NWHjohBMrN4mMNTbNMmtSM2i7USP2inExFwjndLm7n4iOIkxLBYGMkxFa9+zjwiyJKxVthxltatIstX6CYbubLMnzfagjR+jN117Yu9ZuD7tbcWpMamEAwdQcI3ObZcDpaZ+cK7ieoxQ1Kt5f7WK8HZo3FkUfPXEvvOzhYbNzMOg19jrJ4CDKOqlJho0UdsJEP0gAwppUSr4AgHJco23qaHS+HcDyyAkynKxbJEDSj4VZNx7s9Abd/Z1Gq9UWRMaPh2N4cDk6XS1UAR8AAUia2ZTzetBtfe8LdyzykMmtc36QOZhsh0maRFG/3Wz1O/t9c3A1BCAc/vrXfr1W8Zy5uUg0QYCO9KJo54+//vlfh5IHxM0vPuvSGiTxxApBAgpjbTxo7ado/2x5BBRUL2yUdVhfcJ3AAUS5brR18+6dv/wJmshDZXHmac943MmeXsB4ExMCEYJONgyKvW8+LgQxVrsKhVrRcT2HJjH0bHM7zhJBfvLY8Y1Tj11aqTljIDCxFe04GgCy618PMIYUwVhSEWIEE5VIXlAAd25188zZlVql4DuO1pKlaaa0bUmpf/nb3zqwGE+SEAsIRgmIUhCxyE9SBMDyytLKcikMtPUcmGiY2PhOVG7d+W0j5oSJxLSC3CVArwAGoe95EmuXYuIoNZ2+NYAiZi4hAAlCQAAigr8zSUBkJhEApxEAgv9qSMjfESL4u5EQ8O8EJRbVEsi/B2iwftJ/pADh3wNq9Ulr7WevKahZRECmoNj1x5CYB06GkFkEgFMAWF+60eP8cTWw6l5IEtbmWqESDLenYuj1+4lf2b8eKbmH3Cdw6vXveH5ZUSYJPcdLdbi+pHGvdH23UsgxBTzl/e941smwBU6ALwMGkNMPf60FTlc5d3rp3Y8BKq+04AmveuqlU9mtMYSa982BFghObniYmoJTlwp45UP5Vt9YCML+zcwIQYg91u8dQyReUF+kmkQR37t0XyfeXEF+K4E7X9UMsu1tKIjKBlr7HhKls9UNMQA5AoRrdQCRdnOMAlW9Lyyuh3evxRQAsPMeEML49dPVFojxxY31+l1AkiTHABX3Hc1wQTlbuwBQL3d3M0cBQf0FH/zD7wjQdQtzYRh41tI29gDJL5pouN3F4olVREaXlhad27d7rgOjqo979bXfvPJxF8+fv/jE53qd7QRAdP1GvklQTbS7gOHlv+z0Qv9gb5hEmcnEIYZupbnViIyqradbPQN09/fnke8SpSXnwbqO27H2+gKBirZudB1fWb+sTY8SqxASRap3venNAZJrILae86zlwCcpgCRZu/XFz/ypfEIpjVGhiEls0tzZCphzJNA8+6qnXlhSADC82mj9av4rv2kUy64XEJA08xw485f/3LAecl+gLR587IkXKyXPdrfvpEWDVqm327Xwlh3H06lxJdq6PixpKJt3gBgAxx+qLRVNopcW1zdSdvd6WafTP1sqVqs8aDWbvQAKsJiVnrMYxvSBju/1YozGBa0cF1lWDghYzEpFK4CD0dTCgKAWTK1oZVYAJK0oigCAYJRUAAEIRCz+85IkCFiRvwcmK2Xt7HNCt1jWnZ0+Zj5FHX/SxupJdfWHP7+dqRmnrP+UNz+1MOyr+NofvlcCONuKL3znc71Ge7GEG58KMNsp3iMve+rmfOzr3l8+PeBsA1A+d/r+ixw0//aHn7QJmXFwVXnDjRu7aQaLvwsp+PuQJAyglJW/A0YJCPISVlA4IIQIAACQKwCdASqMAGIAPhkKhEGhBWZ1XQQAYSygGs06t3n+h812+qJl2k/vOkh5gH6d+bp+qvuA8wH8i/mv7Q+7f/bvUB6AH8z/oHWHf1P/cewB/Gv6d6bX7gfBL+0n7U/AN/HP6b/wfzn5Ar+Adg9/Ivwo8BP6Z+Nf4Z9dB7Abppfnvp7Xu9C5n/d/FT+cf7njK70f8z/2for3t/yD1AP4d/Sv+N7Hn79/0v8h+VXsv/Lf7T/y/8b+MH2A/x/+h/7f+1/4z9kfmW9gv7Fexn+rh4pN+HBM/Gvpk9d+8pJbUyduRYK/4vv16WzsoVwPx/0dr3oL179sXG+ScLuQoNK2lgLcb4huwrNZQFv9kOyWz4fn0kuh4C+GVNcAv3CcceNF37D9TkmkWACY9+golPdwD3rIwY9nDuNBKN0Yq9qtvNdfCom3rstJeH3nT77v3IcDLHYqlbDotRyb9ItPlT3wcjKs+AXuwQAA/v+rVk4XlF3HpvnVJ2f3X/g2rI6KlVfkvZuurhpBCJF+kvW7CY3X2X3GZ3qdSOzRWcO96fn67ZlkPm6C/JPkE0D612fLpA3vVxmNdlOTSy/qIf2I1vT+3usSGPwjuQ9jaasYCGTNFwQbq+foVDPJdWd4E+8NRf563lya+np64cie/ftNWVCuvnhXzNZUQhnXzyLyWK4mm2cfrmZOXLPhIohmetekjCnJ/2mFLGRSJPTin5wzs/g3YvUoylv1I2d1iNUUaot9TYe61V2Jvh0kd8ejsHgd2kI4HosseT3w7ELjpfspY0yjXMLEP2GnVHZ8uzw95QVUg9HcDF7fG0o68uIIFiKqEY5qP4s5hUdy5cqZSRt3zzZXhiLafqOgF0p2L1CQSe4dZBGy+c/1fTUaDqodgAAUMXLMKR1Io27lMVNfaFOpK7cKO6sC6utWJ4rRejaE5Kixrdsy0JHraUgP+JjS5R8vsAn3Tyo6vKEh01L45mAsYhqi5TACarw3X81yVKoT/4zlLoPQhuy4Y/A/hOsniGmm6g4/9dbshnkQDi1TXMHdEtXsIr6xd74IJ9saB9bbSFI2r+IyYBle+TtXenscYeqf1TI2n/ThePTzmd2vTxTXyAkqom/8HvC4jwpscbfzALRHUJ3SQhpCCBk7coe+kBjdnRm/A8gF0FPD1wrG2kSJ3P7t9VtJ07qJOdYRU+MFb0nyNJqV/YBUEdMuvpjuADZsFWZuOlzewBcsTNqS0wt/urURsuQnwUnOaSpYUB171x8FyDZfUqtkGTO55smJbwECX937xYViFvUPssS4ec/DqKc2vl1VzLQp6xdtW9Injkz15NCua/cbc/dwBPghMe74biuaQdqo0cHlEEZvDkJxv0ZVZexIh9E0wTHDmOmp93/ik0l0DyDi+SoC4Wakbr1ZKhLvS26Iy+iaBbnAzjR9UpGA7b8KjqcQIZNNyBaTh1cYQv94vFrbjctXoGquWBqaqZUeUJ0+/rdehYRuestTBxmoib6tO0xOnjRZdCvQVYrZB6OM91cSo76EP55LZnR/5qI5rmXmlYB6SKByZ+yizhsQWvWIKbaJQOgceFwSgPvS7nBm0kwiuPuv+lENrxglSEvSn0J74VXoJo7WO7L4NWj1+BSuHxyzHpDhJ0w6/xQ0eib3w1QGGAKnCjbdr/Gz9GtBDdWn7OHv+dGAMSmKXntx8+bf6PBMelW4Xwt3kfOZni1Jas1Z7VFSGRutbeki+MX5Nvk2jQyUXnf/AumPak3MxqM9wiu8/n/YOzcU8x2PAqECPHIsIJxazrkIUS0+fg1+/2ADpUQnlgED5eToNBdb7z1j3+qOl3/M6vyVSTkujNUHw79md0/82uZZdsQenDKp/db8Mjsj/++RdH/3NxKCnEzUzlOeY7QytSZr/RT8rMcPD8jOqaEI7B1VRyKhZSLXDuPsQmx6YORYQ3IdbfwoT9HNAA1Xl+tSu7cffzcTGsplzzZ8WfkxwLD2r9dmL/LTwJ5yFVt3Xv4/TVOBtn+JjcWitcTf2+21r1fvlePEH/9V/gObyDqwfFE7+73n+FrCdplZvYuhCffdOcKDnf9t7ZoFh9+BZ4ocNqXGOh1ZuNqUYu5MRB5oPRKCaki3pInLzK7iG+7zP5VQANa2Re5VJ5pODzx/pnMMTM4L5lC0LmyGWD2pgB8N/OVj8uGTXfmDHX4mOoXS7GMX6MsE3W1zwZ0KaCS2UtfvbwquWf+sKYeViH0qrfeAGp5UjJnIkfxO8EIFDDkkLx0h77OfhExAo000Vwzxv4amYsNlX0qs7/IIC5MtKvM1dMLucSC74XMD8Gj/CeuLU+gFyGd7BomeKyS4mkuctr2q0/JT2chehekNH+9oVKt2aIyeH/xa8VhET4DRdh9GsVYttg6KaICf2YNYu2Y+wt/VzCDT8StRknNw5uOsKhG9bXmvAd/JYx7pLC7dgV/ax+JrQAsY7Q54a/4C3h7MBRpf2RAO2xWVtzmxPWVYZx6+tOSRBr9e2Lgu4gWbf8EKrKaXmj1iWrJGNV3JPjVb6iNEUKpgK9cKskbofXPNRdbU7ofKOUxWGlB6s4OnGp2NeEmDp2knEx88D7lIi1WmbpR28Qtasb8XiXCOXv7+7ig4aoRH/xaPn7K1QUy8c8w6zwHPQ7yikkp8rqycnGl1OcukQra71g9kHMOQeNQ2yo0zWRax9a85oUrkUEOiCcKSwUU7LiRIKHWWMI0svRhDBbwJd5Dr0hZZHxSJDLs8OZYbjUle964F1JLPPt6pCXqRoOxac+DOL2BbUjYNztqe4fXoEZ5iq0Gp6P8HhoG8BcIN3yvwkAdMS+2UNy3qEiQi67WKEL+slA+DoGjy+m34OgaPL9xVWWP9ILNkFnhl/haRtadRGRkVdTgC/j+QF3mqq74FmxA/s2n5sQPwAAAAAA==" },
  hw_sleepyPajama: { w: 136, h: 115, oxN: 0.2571, oyN: 0.3614, wN: 0.4744, hN: 0.4521, src: "data:image/webp;base64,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" },
  hw_gentleSmile: { w: 130, h: 101, oxN: 0.2625, oyN: 0.354, wN: 0.4535, hN: 0.3985, src: "data:image/webp;base64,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" },
  hw_bigLaugh: { w: 136, h: 115, oxN: 0.2854, oyN: 0.4131, wN: 0.4268, hN: 0.4069, src: "data:image/webp;base64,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" },
  hw_shy: { w: 135, h: 114, oxN: 0.2647, oyN: 0.3078, wN: 0.4559, hN: 0.4354, src: "data:image/webp;base64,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" },
  hw_openCheer: { w: 136, h: 96, oxN: 0.2236, oyN: 0.4212, wN: 0.4932, hN: 0.3935, src: "data:image/webp;base64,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" },
  hw_lickFocus: { w: 101, h: 71, oxN: 0.2493, oyN: 0.346, wN: 0.4832, hN: 0.3842, src: "data:image/webp;base64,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" },
  hw_sweatNervous: { w: 133, h: 96, oxN: 0.2793, oyN: 0.3201, wN: 0.4726, hN: 0.3858, src: "data:image/webp;base64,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" },
  hw_joyTongue: { w: 109, h: 77, oxN: 0.2682, oyN: 0.3511, wN: 0.4996, hN: 0.3991, src: "data:image/webp;base64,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" },
  hw_strainShout: { w: 46, h: 42, oxN: 0.2703, oyN: 0.3399, wN: 0.4508, hN: 0.4655, src: "data:image/webp;base64,UklGRoIFAABXRUJQVlA4WAoAAAAQAAAALQAAKQAAQUxQSGgBAAABkLNtmyFZ7yLbv2Dbto9t2yeybSs7oULHtu1zws2PQr9BVb1VO8gjYgIQ+8/TXBvqNMnvUjatzy1dI3qFojdXsZvmcQW9T89NIXmuiWNwjqybTU4xFtP6j6Rk0g6Sa8+TRwxYPnRib6fXActKHCABcrlRZClDyE5jI1A0HcDsMbB2dj6cXYXg6YjYojJE8uKbv17Oj5ghtN8NkQ5alXN0b/Uru0tnm6OK6kavjRQdD6WVPulUt9qoN3lAYoh+eGYP1OWBq7gizfdpCtBH9WeuDy4r/TQo58C7SqHXpTK46xyoCpE6CCuWDB0Mdxd5wIGmNcbOZCULvjdJupxDlDZlG5leR8sQLhfKTyrjlZUknxqzy0gKzfuUNqWJ8kOhfJ4C+asEtWa/K08bEip3tW1EGvSuUKjptHgfkLIllI8MMl1CBI6IMETPqYioemOk7D2xMj0igPw2YgQimCTzI2x2fuRc5ZcpiL9WUDgg9AMAAJAWAJ0BKi4AKgA+LRKGQiGhC47/MgwBYlnAL9rWPX10G2659jTAN5L/0dfB/XPxg6ovtJ64ft77ATOf9g/K7zM90j/Qvygyzv4p/bfyO/qvEA/pPqP/kn931wD+Mf0T/Zfcd7537z9y3sX/EP6p/vPcC/i/8v/y/92/d3+3///wifrp7If6piVOLdy01m0FRm8SN9PRAs89W/0dJpy6h7rZlVwEeJOIivSL/Qyqu5zhPd/XXDJXo8PR9/7rAAD+3rF//xtjZ+PN/9w91H8d3nCfeoE4wa+WA58JnXC/BwwMSZvkuJsrOsMmwWsYLnDtvs1JHj667zOdPfECb/+2I/Psp2Z6AXGok+Q8stbvtc25oO5b7ixuONwxbGpicTxPdb0KHs5xjIqfHtclzIJmGFn7lo2bxIvKdFv+7J6OIBC/8FAa37ybXiv1r16eMjpnHDX/getn1weXO+Mbn4F74eXz98/vCYUpkvISqX5bZS//idRYvr/iKJcGsIKUeGX4EJmun7Jpp/CzuqHmToVQjK90o5N37aegEPt3spkwMETiJAlqfl8qFhS0cJ3JzFPPrQL9QWQcRYlI//gaIKybbagZRFD//dph97IT/49j3DOlque86lXSeMScaz/+94yeOQNgRqs7/Dpb7fPJvEhOdbzZQSP2SP28fbsWDw1XUK9jdK8gQrj/SBelPXNJIHsn2eJDbBiX3+oGQS52HdyH/KYlyQ4yO7fU+I9ydPmuH/b7Pyv7uvdA4j+zVTcCAmdC3ex653GIC28ZwRX8lSulSMz4HZlxQ1ZqnkSEXaOu9kZfhhsyzTp1vSQv1Bt+PqcE+dPKUJGG4JHctubB9g63zc5/xQWJtIpig0XIuu9Azlr7Q59DS6T4Fnfz/y7bzbKTWEw/WADMIrmxaqqmQa6Y/8f7mQ9KiNvW/Q+TBEpaj/0rf/EqDcrUzFrCG+tE4xJBl2u3xAca6M6q/MEBX8sS/4dqppZe/ncjsS1a4eKP/JcZkdzRw1jA+/x+MXZWOCGbsFRWV5iigbNZeqMcsOsKUpLMtlpS9War0r7dFlTTNDVUYbWoXDnrdvzs6/YhB49kaX5B8ITAVoNvFzGsWiRRDx/s83zE/9l4F2wSoWGF4XUdWyPQNDDkGrKOTER/9NrzJi/YwC7Dm9XhztCBtOArun5AQRMtci9lEi977lxcKZ0YdPnrt+ZYf3z8bblXpyb//XTwZ0zBDYU4+3BLxb7lKsmAzHyW5x/hLF++vCjXpXkvIRWGLa32c/L0C+D2fl4WPgEJitKba5fbZR9eWkzQVmOhmQMS44bT3isojhUVCZ0mZpSfeULah3gcn83DGYaF1OftEAA=" },
  hw_hairball: { w: 47, h: 40, oxN: 0.264, oyN: 0.3638, wN: 0.4776, hN: 0.4598, src: "data:image/webp;base64,UklGRrQEAABXRUJQVlA4WAoAAAAQAAAALgAAJwAAQUxQSD0BAAABkCrZtmo78zseMzO/F+ZEMTM5dM+FUTJz8gHMzImLjEIbhQqHOOvsvdetej4iJkAjImZDqiO/7l+fFnSafKknAfblvCsELlB8DYFWKcEJPoR0GNfDFsQRnGJ71LgEa8JuR01LsDPsaFRLAoUpelJYp6GQR3Eyjq7NKDfglRIuyZiKBMYp6RxAKZcr/fk0kePeBnn3S83AcEiZy4HbMyQAqWeJ5ToKmJ0D+DUQ6dcfsUYdTjWYl78aG+UO8EWDkgRIlU4A02QD2+U7B6BFuUcBn1KABcqt2w+UuuwDdijwNyDP5QAT1DlTasg8hecudhNUzeSfJGB+AQCdF8CCHq9hbGm9cc/rNTQAqyRMORd9433zOpDGGip30hb2amym2ziNV7Z582rprEFBqKZKxScLKbvamlQwegds7tIICwBWUDggUAMAABARAJ0BKi8AKAA+LRKHQqGhCq6qVgwBYlnAIL6py8/gYbaXnkNM73kGu1/pPQreH/YzJ29QGgAx1v+b/KO5Bfif+K9Q/+l/6r0Vf9LyO/jX9o/6nuBfyD+Yf6rgGP1qDEatSsFLs+WiGIv8utfduaOxx92ACKgt8nNzVihrFJd9IyLfd8YXhX89anJ32QXHWeAA/vQxOWNFg63aD0taXuSmm2XPfYual9U5fWz6mf4hb1hTN1r3A15c63+fprqudTSsTTPwc+B2BDsI626awxD8W7D7hf/IhjPcEib2+5Wn7kdKVuNxzYJ3z0ZgcX84gfnd2+GSb1tAZHLErlyGbBsfl4bXvmzFbj2G02dD+tl9/h6cMby/T4Oefdkp7Eu7rG4HF/e8J4/+NF//3t0dVLSeW9mduVfi2D62ntWSv7bHN31+RKQHpdzOoCMZbYgZisKP6s99+5em8Qvur+CL/te1e/5rOHEeMm9GFd6TMP+KaNThvx2XXTAsvInThL7/V/45Ke/EO/5mc7wof+C2aPQFfguXCFE3ajHuI4x72w6aolZz5+2jvqOfgJjBw61zNd+It7KfukGsJaR9Mc/b/mOf/9IebqYtSGkQOEri54efUnzOSpfNpA6zoUvK6i3PDF+lhFh3zdQ7Ch3s4KmjaeGNRDf9cXomOykdgONMUiegJw2d9YXjtnXA2I8pY3tpIVIXZfZ+f8rr41uvOK5TYX/47ZsdwRckH7XGUMekdsBg57PZV4KvouAjTZ+mCOA+WxPFi30GnCXPoe3FY2R8MXbeVFWG/uPL0TXC7//8/b+qqHDxL7eawmVH6mrApgUExc6F7s+0cyCWQs6UAj4Ew/99oMk/zrbsIv0ZjTOUJebck3Ua5BKv6/ySihurt4GxWn/NWo1c1gi/ls6av95iT/9Qd7QlaTsgvr73Nd/8RuHB9szNcdr+GFVBhHlNwHq+vQTWuVyQ0+EFaikRq6Tq7Ufy3CqJwhSd883cfiLrHT5/D+rgIUAJMHeF+DiNH80/nfDTzPN329oSQ/mfUFR+S5AVJ6pG7CuYi93fjnXps//4cZ9MB9f/E7WAkJvL9LSs6bCj+N9bWrDlCut//7bp//9Zhg/icc/LYJclGnT5zgAA" },
  hw_sadWet: { w: 136, h: 102, oxN: 0.2681, oyN: 0.3153, wN: 0.4507, hN: 0.3838, src: "data:image/webp;base64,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" },
  us_smug: { w: 123, h: 76, oxN: 0.2777, oyN: 0.5492, wN: 0.4344, hN: 0.238, src: "data:image/webp;base64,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" },
  us_yaha: { w: 128, h: 117, oxN: 0.2861, oyN: 0.5198, wN: 0.4198, hN: 0.3402, src: "data:image/webp;base64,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" },
  us_happyOpen: { w: 130, h: 118, oxN: 0.2747, oyN: 0.5057, wN: 0.4444, hN: 0.3576, src: "data:image/webp;base64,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" },
  us_cry: { w: 53, h: 42, oxN: 0.2088, oyN: 0.4424, wN: 0.5954, hN: 0.4183, src: "data:image/webp;base64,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" },
  us_o: { w: 34, h: 30, oxN: 0.2483, oyN: 0.4538, wN: 0.5398, hN: 0.4222, src: "data:image/webp;base64,UklGRoQEAABXRUJQVlA4WAoAAAAQAAAAIQAAHQAAQUxQSJ8BAAABkHPbtrG92veD1/Zn24xtG5Vtq7Jr27Y7V05a27bzvLt47pv3U0RMAOr8bH8V+DIallgieO3ObJeovheQnRIgwVVQ5oIwa+r2qU0SIQ6ZULh21+FhChBbmJpe4JeAevfIr7uzIAkA13mSnAgEi4vaVJQ0dpY8o34pIhY9429q3AEgqWXmrkv1my+mRmq8Vz/CEv4lyc0APIm+/Ilc009HPu2IkKAX/+kOQIIsw1nsi535gRo1/i6BuN5P/qXG1xCriWm5/f+QZHPYjguQeo8kW1pFwuEv/tzrhuDD54I84PSuPz3x35KrYlZTIJUUEAAGQgZMcKaVQDZCKMHHYsFvHQB10YTKFe96oe0wkwBAVwhvSDo/8P3D3C+8aCBLpAhRZsn4yPekRn6wo2qtCu6QDJN0o8obvqC4W5WpZygMs1mVYbUmINtVjWKzO3JvkVqYXK5GZ7G7fH5PURdPrzU/yFuzXZCiKisujB1xc05GQWF+YAe5AVU5YMykQ1fHZ+dYVFQcvjOgSkhOhjtkBaBYQ76q+TEa8RZUKw/AizoeAFZQOCC+AgAAMA8AnQEqIgAeAD4tFIhCoaEhFVwFABgCxKALszdYANwG2A3Ce8KegB0k/7UelDSqnqeMFmiX+Y0wH608YN4V5uv9p6PP+H+M3qO+Wf9d9oH2B/yL+bf5L7evAB+wHsG/psPVx3afxTA9A9DE/Ck9NJz2z4ei17mQC53W56nFg/ccAAD+7ohpZ6Gl1ZtA3z/tLyyd99qAp8Wjc8OnvW6TeaLf05cM3T6znyDDWYwDWrsvR9Z+oteaqnR8AAViixQUtBxLGRcHYJpAx5+2xRN6vGlBKCP1m7nkKPk9kMEAXy/UK7QZFRH7ivGRlMql9ByAvI36agvdoD8bCc5THGBrZEoyPthgWIu9B80qxN6yrUHjL8gZ0A0K/Gpcmwe1xQE+kLUPV5+dUOtZmABHVjty2KPy8Fg6cb/CbQRtV9A7abhZ31Z/trP0X4GVfWW9hAJXQvK93p5hJtUb7hCUwcN8Dh93WPxNGo98qDGP5W5sjn8KIkDgjGoOvojFi3evpcpNBJ+S4tR5ANuabgOadnhemQRmu+Rj+MJrkRL/6+VSfzf6lv4Yrp5ULB/p2Bfd7Mht2Em9K3dxf3rbn/nQeH2xOlL2V/KX4PHnOsI7Ow2HdEyct7GI2Z1CaIPDu7hxf/RftmUeX326ajsWj8m30nUXNeiFZlJCTixdlU5zjPX6T0lJR5tMFteaVvIuTEd1LOC8/Nfz3GL5xQj7p8LGf3F/fnVP9XVDD/9xXKILf3RpgtHQsHZ06/BvoPALgz8BkP95p5yfr4vsaHfIto2JB8eTZnnisuVGDyoZ2fWco1BRfrRCSbnF/mr9P/KXFy+eO/SejSL7bntZudlYyvI/0uzFr9BxzAsckuz+COTtLDTcTuDXQ3j0KJ/8sICBTltluYmuVyumiQl6BNP3ejT5FXU4mXO3MEvyLZyRv8AAAAAA" },
  us_strain: { w: 35, h: 23, oxN: 0.2439, oyN: 0.5307, wN: 0.4862, hN: 0.2833, src: "data:image/webp;base64,UklGRtoDAABXRUJQVlA4WAoAAAAQAAAAIgAAFgAAQUxQSDABAAABkHLb1rHtuvdr20627TfZTG/z5y+xf8221Wzbtm1b97XDhY8RMQH4v1I5I9BfZwtE9UzKVHlXnaTyB9cFhergN3H/D96Z1C4V3eYPBQ8mxIYbjKbyqbSdP6heD9jqko9RkIKU+J3adTDto1ZhqSweM2qkMLnOn5IgxxiFHiMtWqrWa/wpSHIFzLNvfCTJdCm1dh/JPXP6wzyC4NGtQ/ywhQemDUIuaZmwh9M7YoEEhwjY28b6qgBEO0NJcPyiUB9nwAWATRffG+g3t3JUtCuUZcDkn3QCEvzMwHUIgvr6+4rzFpti0y7NczNbC0PBz4IWv5FrPY3sYWr7ikLw8YsHl+zwu1PtcILkkLpSwOZ3uQJnyMrXw/Fn05Y/5/u7eQDcHH+bjQ2y4gFbwMv5t/2rVlA4IIQCAACQDQCdASojABcAPi0UiUMhoSEStMwYAsSxgF2ZuhABz2emAegB+s3pnexD+6HpK3bF9c56fxQfAfdppX/jbNn5xv7h5/H9L5Mvlr/Q+4J/GP5V/pfzL4yv9RAjrJH6lOepbHsK/6h3z2v+Dv+yOi8vxvmYAsAA/sg8UrtVNfAlXdz0P+ZNS35zuEwRkk4jp1ADayfx1PzcfAvDP8pil9s+sP0Gn3j1TaBIUcKv+D+x/ED/8E7fbxSr0ECIaXThJyDWqpiDi3/9mJJ4pYg3lA2W4txrSC2jf16f1G/4lB++vu9/3btRirdcNU0omt/4M3WPQt1lJm1gvshzncp6YR5VCPMzo8V7NCZ6aAtUTAlhykd8Se6sI2m4pQb04M9gbJkPuP1/xn+MBdkVFr5/rsHcP7Q3wWIsK0SzBVaKYbhaLj+PUbYi+YCGVkMhfERsPeh0M4Ud7XJe7R4UbLiATKk71shtvD+rH+MC7bKrDqfG0m1ffd3NQDT9nygsq8SQNVWvjFFQ9JWn6Lyv4UyLvwo8HjYdkD5/wlxlarwky5EpmOjqJCrU2eEJLPO9ZFQbvv4T/sJ32/BAFnG+d6WvCIDQ87NXA9ukM+NW15VDzf/iqHQYTkiIf8M7mmmFyUzGChhYua8be2+uMklZAGUVz5JePjxzevqedL//7Yll9zmP71/DX+3vHT/YB915yzzFjzgeQliuGCkvygjar+if9CJ13DuRmTHd9bRZOWxCN+vxB7fXGf+gXXSChQsuBDsntaRts81r/gNQ6aNX6IKgz6xC6lKytaKooUue9CRhjrUxwaKL/4q/4Tv+Iq28Lv47PmyBUGB4q1r5yuPq7N//AIgAAAAAAA==" },
  mm_happy: { w: 68, h: 38, oxN: 0.1904, oyN: 0.3997, wN: 0.495, hN: 0.3572, src: "data:image/webp;base64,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" },
  mm_joy: { w: 55, h: 35, oxN: 0.1956, oyN: 0.3958, wN: 0.4919, hN: 0.4042, src: "data:image/webp;base64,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" },
  mm_smug: { w: 63, h: 30, oxN: 0.1837, oyN: 0.4482, wN: 0.495, hN: 0.3043, src: "data:image/webp;base64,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" },
  mm_love: { w: 59, h: 31, oxN: 0.1848, oyN: 0.4437, wN: 0.495, hN: 0.3358, src: "data:image/webp;base64,UklGRigEAABXRUJQVlA4WAoAAAAQAAAAOgAAHgAAQUxQSKoAAAABgGLb2rLlTuN3S4Y7icgIaFS6a2YmdJf4j4BFs+hOcj/hs/fzGhEToEQ7MR2UmgHAXPc59h/j0i94wqZy8HyN9X7NTRvXwwAeZgDpGPcOGHW3ARKedyzr3o5evGihRxi0YFAGCc5qmJQGDsOkRCCDdBRUB3qNnNHuV/QPgSSQ9MNYwIBhAaMSELyNa2AkJG6vAlZwp8BPTk9Jf8CBgp5RyLHGUMNSDUm0A1ZQOCBYAwAAkBMAnQEqOwAfAD4tFIdCoaELBqrMDAFiWUAnTLiO4nH7bbnotMd3mvAHel5+J/7HdrX4H9jf2xy9v5L5QNQ9/gN4I4b/If8B+Wniq6pn/QPEGjH/4fo1fy35Sf472lfMn+79wb+V/yn/af2n2VfXp6HP6ekxtViVycNrLCeYwCxGlH40FJ2KKgMN3dMfDKX4G39CQOfaIZJhK6ar52Z1ozzsJnygAP5jFn9UDGuRRMncI/+QpXICDGTQa6fHGy/+Ta9ubx6AwVY/+JRfEclxgsWfRzlvNFUGr+Y+6gdo4GLKmUtRu+k+H85LiJ9eeb01P9icRi09MNRywz0CynqWXFx3j8MAIVZ/2ftNAmQlMriZGaRGSAOcc//0U8KTVtl89e++JlvZgHhSvnZoIuI0+YuFu/VQwxkUMmw2XPv4VaWEdDh3iN4SW3TSbWjx8npmMIJnLNlcM3u4gNxnK0jeRkQONEQMWsLkTIuu86tNSElJuU9QLTzKup91rrbfrclsN8WziEYK//y00X/615wuiKKaLLxP8cJjgn3gsu9jyCSShqh2VAQcaY44I1LwcnamVbAa1MFnMRNIDHa2pYNux8nDKfcM1IRhBPHA4q3h2i0jGvwukzMke/8kW9GfZ3Gn2tkodG0kQb5fiOy0GHySWkVPQYT9l/TaSJ5M1fIGYM9LdLFuG1hjiFpyZ/iF/d/4oWPyKnaGUURvT+kajLprDtLGqEq9jKWnKcxYVkuf8fp8zYg3zQ3iKlbQN5HW8fakw34vD/uyLBCSTf/+tfOdh4cgnnx3/e2vQ690rBSzv47fFC6iJElNdfTi4V9xk31KRB6+zWgTCU391zL1D4Pls6O1szbSIljQ00qOVo+FotuX2JXb/wfM6iE6/wOb6Y/TN7reKTfWbtpeumdjOvctm/uVTtnixu1HNP1kMnRJf/Evxq9W9274ELqguJiECwWRl/gztGuv2iwcH/KFUGLL0KJ/TVhlQ6PhGuU9Pv+Yf4u9V6Vd99Hv+aFPqs1z3iuzZnAc3ruJLf6Ub2suPMz4//+vheSfgKYFkBNSb06f+te7jeSHNXFET7QGiDmJri/S02z//3tLf6oz7QkCmDJLOP7219oSiYKj3I4TAfZL5s5bp40k1AAAAA==" },
  mm_tantrum: { w: 80, h: 38, oxN: 0.1679, oyN: 0.4424, wN: 0.495, hN: 0.3036, src: "data:image/webp;base64,UklGRpQKAABXRUJQVlA4WAoAAAAQAAAATwAAJQAAQUxQSMsDAAABoEXbtilJ2u8lIjttq2zbtm3btm3btm3btm07cPdH3Hcjiv0bEROA/4FaoszJ/FS03y5539vkBBX4V8hop/82XUhyhFLlbxcG9xiQG7/utJenD+5Yt2TWhGF9OrVsULbw1LOX79U20gDPYyTZ/ZcZwB90cA7kETnTx6cKAICUfXuMaW0CwrMkD9ac5eVusJKkUBJWXk1qF5x5M9k/MlmUrsG+cOMqa/lqRUE/PzeJ5kCYj2wFKeiomSejgKBM+0i+/dAmUyCgI+cMQUXz+6eWmlDXIF9KCjpuYXMExR4ihSBZLbkvUMRM2hTsXz4qrhIA78SSrXTyWr+wTKcpSAqyaxxwhVY6KEhLSQXkm3u0mSeAfRROsbBAdP7LlG8o74uxVjrRRls6hVckJwY6TzBLQGIjNkyFMxROoI13IgyavyOt7GFCmsd0cuK4HHcN5lVLiCvOoWADg2OCTy08FwBcoXCCYCEEpL5HIWlUQMNGQSdtCJE0N/Nh2c9kznANLygcEmQQkDjda0rbZYxCw/fOISf5SkgOxXWSjAUspFARJN8M9QAiMpRp1rxV30YdSvn5wPM7hXP6/icTbI0Ktz+TdIV3ANUfnt1RAdK4dLnT500W4wcAF2gvHLEymybjdABZR7ylWQPg4RMUmSh12abtegzqyFPLYKy7uXmY3GCfZ9BNkhRKgqwDuXkeoIUCNd+S1kfa4zMHNi+b5AYAtchDCg4WGn92NhUFybwlYfjcF3I3kh90SjfpQCqaj8LeNZMXEPjlUlmZFgC4H8xgJEi6ZIXiLRgmIu8gjozJV7QVZ8OlPJ+nlcTzLRBAngbClgOaP/Rcz0gKCc2L/Q9D9XaAQSryIjJ88wQQxYdAVd4PkSQn+eMDaZmS5BGnQZpkz65ntBeCvPFCiSugSQqTx1GI0IAsvOqb5gRflpCk4heboCB/XCcpAzBQQt5NwvdqVyBN/ZjcC/dwwGQqSHHgBHkC9hqQdypJniL5I62RW1vZSWT77Kn2uYOkBsnt8MuSJAQu3oNI8mw+aDBMfW5TbJ6QQuWzw9i9FwUpuBeVzNCU3jS2i9lErgB0D5MbAFTs0bdvarjCOA8vd+U4AJ5+BqhH6cVgxEOZ62Gf8iR5PBqADkUXqCbPHThyGABXT6Owpd+sVl7OosdCUxsvKfSaXAO0bgKn6/AMgLIOlN2+f2kuwAXqHAcTgOok5yL04HTn/bqvysIHQLkP5CzAhN+eQyCNPkz2AMYt1n+7RtAA6OhKtgamLPz9WsBwTT8AvgH47caaDP6UXBn+h/nXBQBWUDggogYAAPAgAJ0BKlAAJgA+LRKGQiGhC79vAAwBYlAGSiHMHUwl8t+HZ79BW2d53v8M/cz5QHWU+gB+qvWef3//k/sZ7KuaO/0Dsn72++H3y9ZfTCdN/Vz7T+U/pf3g7xP+Pf2rvK+0KAB+Mfx3/G/kl/Wucr6m/4D1Q/yz/Bflb72f13wU+0PYA/kn8l/6H97/Dn6P/37/S+Tj8u/rH++/vvwBfxf+a/5T+0f43/pf4T///+v7iPYB+2/sZ/q2kyAHyFbZrObu/jw+wpz3qL18uaNOF7OUFyAjjg+uFQW+tvNF5c/HivQSfWlATypaFtflh940irecmZNIHRqAo4vMMStxiy6qk+UknfIGhzPL1bpG1afAAPyYwgoGTuj2RXF1sBgzMVjQ1ycnL14mPPI/dMA2e9gpL0sGC8b/2EIfn3yYP+QPBtePqnH+4VbvSAVpUo2gFp8xn5Ahk3cXlk/jY8dXpch6Z/z2vqTjmSyIcUb1vJw0MxHMnD7q5FctvwZx9uChF76Q6ZsBwxIhT/s28D6xQWQtW8+X2sKBrxpO1JY8csV/XlZz4drXFeR8Gw+/D4ONf1Rm+D9HhQEe4d4n/7ttBqVbW53Jz+zDVuciP7B1z5pH8XJt4/6bvvd9UHY6nF76qulAjXaS/a13NuikRtfak19i0HB3viav9/dBUzZppgv7VQhHmyIpuOBlnRcHIArhFJckFNEmFvqsmELPbVyPujT9nLlhk7N3SCEu8gof/9sPX94R4ATVbZLa1RXV/qgoEs3N6ZDBpGtjOuz3Tbj5u04bX+rGX5OKsbo6+lZy8lrhJD65ykmCMvXqcsPnb5RDApUYFWOqeYglInhYjnc56T8FmZMlfyUeFaPRtv3+paZaT/+JBlojY0X7t2OgAN0KRZOmDYX7BzshdR7nKKB1qym6bP13CX5nW2vBnwMhPdS5CP3uU3WA1WZnX2WEelD1vELnXWfQcGVw6R8Vm4r2VlnBW92LUx3jMPjh859t2qunH0gOLaDfc+/0PhCcba460vQVDPki2SB8R0ynXul3hLLPEdSGqI8p9vo92vjUwKa2qetGUqQOdUy/1jVl24wTmw//x6jf/j4ICaO399cc5pG52VfKmbywnzCRIUppPZ1jDxr5njsbVC3B/7YTy/6ZTSBf/LfOJo/iKBPRHkTLWrg7ikFw2O2gJh4QSXPh7/eu0VQmoqr2u6ciImrk3ijhNy7G5PGFx5tTmjiBtHpx/S3ZojeMPuK84V1e6W59WKUJXUE3gF6xIVy6TLwLeZNZq004gZuCd4y6sM/baGuDqv3irPSUlEi3ncgBW2hu9E+mK6PUOCWJT2KgtfphzjR3wBR9a4A/CliAcu+ph7Mcmv3yy3fTqYbRv7HymHOYB4k2iKRCuJ/+om61LIBXFRYIrFI8gv93v/m6mIyXZ9kB6v+to1eHDYq+DnZtTIGmoBU2hgtkUfWqJnnmOv/hh6EP+kPlH7kfBPcpO0bdo/ovXqf3F0KyNww+YEW9xfX0z9Jlpt0IGv8p00SNZ6ui/7dzHVhzlevOCQI1wlU/+NCb6G6GMwLXMUvHK/Cg5Z3iy7YwcKLfZ9GNz7oSocCnd/cl0ur5CZnffEIw/yvmyLsRms7fbvLEYXBPcH3KT4ZCfuJexj3Bbe/+Sr6qbf60t+1lKYB8bUtx1OpSBt04x+REU2is95XtKBZULC+xjEr1l0SeT+KLRTcq0QB6NuyLfy8WPAncV+JTD6zBd6NguhFnw9N7dq2vG4RjunCK7l6Sna9dqotv5ifxjqQUnmXqpTzNxL25zyF3riy2k5wskMJhGhO84mEHmm1Blm8EI5aB99QIZeSDyZRHu/EYdTXeY9vTd7ApY7qOdVCGvizhoDe+lU/8UP7p/jGrSajGRhvRth9ZTFO6ttsKNVwLPAT185cYZRpWU7nBXyCRtlGcKrdxlMuHiSFipTCm66AYvaJAyfnGQlvZwb/QCtnNS+iUYDeSJx/lhTE0cRW0YQzUV9pYDSeqB1NSsD5MNZnrOqIxTupwUd6Lx/g67gYTXe+TYljvQga//P5T8YPux8EEbxpRLpHT+f1c+a7XPvitfbyWeS/f+mKJM9q80jjCjIiOn+GFCa5MuIrb00+w5iJcV6srkZBqF9GUJ2Viq9Jd+kQTgehyznuToL+gJf2CWsjZLYZEFUbGfZJdQYIolrs4uHT51dwg24Cfrf/D57HHCSoPyWjuPcRCim6HN3l/QSrw3oY2Ow+f87nsHRnbJZagAAAAAAAAAA==" },
  mm_gasp: { w: 54, h: 30, oxN: 0.1836, oyN: 0.4159, wN: 0.495, hN: 0.3551, src: "data:image/webp;base64,UklGRmYEAABXRUJQVlA4WAoAAAAQAAAANQAAHQAAQUxQSAoBAAABgGpb2zLluQ/c3Unukt2d5O5+E9JJ7k6dRYPk0GmsiThP+L7/e7+ZgR4RE4D/PkkS7SW9ZJzRFR80JW1t+RYyt0m6xwHkkowwKCDdAHqpzxY80HEYWCRpQLIO0TS8N6LpFrBJGJ5wH2E0vnSKo7kLcgrzHSidEuVLfnRNIoqeJczQ/HiM4hXFj54qkVGJsdAnKLdUZqFL0Gkp3kKkSTQQK3tQYAFSWbMGolPRggTOEsi9Iwid1QqZDqDypherZjBVQCjzyCABXJMNAEgCoyYQ0rEVaFKiSC47AV0aWCX0E+TrItXqsCXyTfHGOApDvAU1ykXhhPIeA68OA4D4ePyPLpJ88b41H/mbAVZQOCA2AwAAEBMAnQEqNgAeAD4tEoZCIaEMBv8ADAFiWMAnTL2sacpCASLiADbuc+HpuW821219H/E/9cuzR7hezOT1e4ZyD+7/kRllnsX+On5AbBbxA3ZPqOf2XzTP9Lyg/N3+x9wH+N/0H/V/272t+pJ/VU1tsVC8FO7zk66d1lvHhThQUFd5VohNqOcV/F/7cibFG9m55mrvMexAN9NaKP9mSc5p5wAA/rkr+GLuI5GsApYd3XAUoHd3aEvj2Pp2ZFHlgca8XVikYhTc58fWPlJ8vTkAhASf9NVQ2/8mW1Ac1H0vsZUjsH+OfNLNSvVX6X2VpLw2X2Tp76+At8RT/Hi3FKOTSfBh56w+uVTy5HpMNhcvvrYWsFRRlviyNpNxPGMcZyuP/+q456Ma6ARKYvwovYET5tAFKbtJu+/5w+3cUmND4vsuk1mQDkD3DC+hgP7pM7foHmIJpupZbrO41KZQtMacASH3BJLAycVn658kb0mPzTGIYjf4l1zHwtD/gboIm3RxxES31dosknEYFDLAvg5YSVtjmOWeV8uaBFGHCcpu/z/saStOpclTvqs5BhYUw14jeAtNsw87OGGYDL+aPTVUS31o6YTZE58BVrc/+iKVeJ0x/AEb7KVNFCzxtesnu6WPbAtgAWlxnr9c+wf49JvGfHTG7mERT9l2WyvzAXvXP+sWkQsKFn2VY/1I68zTK9AbKV0i2u0/j97+rPwUkCj8cMDauX//tXBc8q++UKn2ZXr2084dskfCZZoxsqBFOos1ELg8+f82+r/744SZWaYDHUiaFwIonD2jTwHSfC1NCTvkHVLVeYG97n4jCIG+9sezdn4YBJpge3SpqlK2FpBHMnqvBF/FuqF0a7qV14O4GJgroQ2DpYJHWE9Cu/CQOaryItEjoQNujURK+3mRGpMSJExQrvHl7yf/22C6h7WOgJ2TugmEmrw0vSl2iJMR/lp/5mfK6M0dRaQXyFC9UAq4qDX75Ip0VUzqfyE8S3VvFp8izcRI8V2bzJ2c/UXNNmm9UCcGbJ/tMxY1AMFxh7L5tJ7g3DM6tXm+MPlg91z7qIuuUDeFgh6xFZpCcVZAgXNQK/H7lAAA" },
  mm_wail: { w: 68, h: 40, oxN: 0.1633, oyN: 0.3844, wN: 0.495, hN: 0.3759, src: "data:image/webp;base64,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" },
  mm_cheeky: { w: 72, h: 42, oxN: 0.176, oyN: 0.4466, wN: 0.495, hN: 0.3728, src: "data:image/webp;base64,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" },
  mm_sparkle: { w: 67, h: 36, oxN: 0.1896, oyN: 0.436, wN: 0.495, hN: 0.3434, src: "data:image/webp;base64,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" },
  mm_cuteBeg: { w: 65, h: 36, oxN: 0.1719, oyN: 0.398, wN: 0.495, hN: 0.354, src: "data:image/webp;base64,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" },
  mm_proud: { w: 71, h: 31, oxN: 0.1991, oyN: 0.4571, wN: 0.495, hN: 0.279, src: "data:image/webp;base64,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" },
  mm_cozy: { w: 72, h: 30, oxN: 0.2024, oyN: 0.463, wN: 0.495, hN: 0.2663, src: "data:image/webp;base64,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" },
  mm_sleepy: { w: 69, h: 44, oxN: 0.2048, oyN: 0.4371, wN: 0.495, hN: 0.4076, src: "data:image/webp;base64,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" },
  mm_pet: { w: 57, h: 30, oxN: 0.2063, oyN: 0.4539, wN: 0.4603, hN: 0.3128, src: "data:image/webp;base64,UklGRs4EAABXRUJQVlA4WAoAAAAQAAAAOAAAHQAAQUxQSJsBAAABkHTb1iFJN1xoI9G2bdu2jaFt/gDbtm3btm2NinEbERUvWuOImAD8r6rImgrmH4Gqp19yasiHq5wakir0iORUuWEke0sh3PXhx8Zyi8iThcWAZIAilqVkJAAYIoHiAEKQ1gCEKvXsA8mMa29ejclpyRiZDeDgN5IUSctfl3YYsjsExUvdA/MnLY0nyfiwBLo32kObJF8dqh4upboMWHPuI50/nN7SKUoiE5AlPOvjjnl3mUB+m9zOIRlJfju1amKXCgHIRyr4NeN0JsaTdGjY+xrZDL9tnvRzjswc7wCE6hWC9ts4ZnQxAvjN00x00TI2kVD8yFrLBYhWvKgApiSUcAhGelLg2udERlSPTlL6CuVVYBXZ+hfRkocceCQFPI7nnfbB2q/JYTmQ+fTTSQLN6NQFXmeSPPWcNsm5q8n9Ail6O6CypzKX4xPJRJs2fy0vkETVi2qqc0ibNj8sGdWxjO6H6EKS/DYSv7+OplUDGjLnTO9TQcsbAv1m7HpBzofpT3pdIOVlkvEfmyDKFwWCCgr3a7FvE6DhPxIAVlA4IAwDAADQEwCdASo5AB4APi0UhkKhoQsFVswMAWJZwC2+38G/YEGY21e4A3gDeOvJazR3+gdlf9N/FzrEO6/sNkwPyWgAfwjIPvlf+A+0DWMP8Vxg0wn+Wf4v2E/2PxBfjf9Y/x/uAfxP+Zf4P+0/u9/h++r+kHsU/rcPLLJCp5RDUQHM4JIMHIV9ZVkgC7hda08CWEcr+YmtII73uQpZm+Zf3h8S5sK9qZTd0AD+/4YqXNrNS7G5rAZnweKIyxb72Yb/Bx/fqogZ5CVLrWSSQ/+hHOWwwriqhtfy/DK7LdmD6npP+J67C4710ONJj+YazewQ4SZw9VGTJ7DO7KdbibKKf3gqX/91Qx0CNLSVv+tMuY0ff/hGbGQN1Mu0f2xlsn+7FT6U6FIYMr6KYlivycIlVQsirpXv2jnKONejTVzp2aJhFj6SDTxZyf/hpJZfpcZAlpJh8cxoT/K8r6AvUJgLla1JAcFeM9gUhkoKKLsvq2W2yVSgAZvVv9DS24dDCSCAk5jKjVZltyUQCkSwmwL78j5XhPUOImTwPf2WxlYBl41sd4XUb/V4TujsRttKzQLpG3oPQVnP9jNtJ8hs5h0+uhMFxmhOtp9evMPQm857Er1WOSXGqAFg4+jcS4rhWml9k095PhBZqqhE8BGFSr6cgaJNL72oYye4bQGjZ/9gWnY7/zB+b2uQ7iduVJTERpeSxfTXz3fVz/MiUJX4Xc0ytX/wag2ydp4J/Vzy8f6pniKP+uJqvRK2i2NLg12W9uIek3yVKggjc/onLkMCXxZOD7ZMtaF9wRQtrGV99LKGCMKDsOqEe9dkMFU767UJ0mI5Cf/SQAmDOoOETnOwDc4yvd6g4s43+q35sz4v0P+porb/8sUhOMl5dNpYuze9vVDx6X6OXwj2isfHHK3MlKcXyS2sQf1gAFBpL7P/CMYiHheqLVbopakimerGA0SUnRoFEDl1yAKmoKLYn5vCM04vcqFbUdhsA5rvI7I/W4DkoOh/qxogkx/fBguXjCHbtdNk5VJNM+la/hdh6EAAAAA=" },
};
const CHIIKAWA_DECAL_IMGS = {};

function _preloadChiikawaDecals() {
  Object.keys(CHIIKAWA_FACE_DECALS).forEach((k) => {
    if (CHIIKAWA_DECAL_IMGS[k]) return;
    const im = new Image();
    im.decoding = "async";
    im.onload = () => {
      if (typeof drawNoriScene === "function" && typeof isChiikawaSurface === "function" && isChiikawaSurface()) drawNoriScene();
      if (typeof drawCabinetCat === "function" && typeof isChiikawaSurface === "function" && isChiikawaSurface()) {
        try { drawCabinetCat(); } catch (_) {}
      }
    };
    im.src = CHIIKAWA_FACE_DECALS[k].src;
    CHIIKAWA_DECAL_IMGS[k] = im;
  });
}
_preloadChiikawaDecals();

// Bộ ảnh ngủ nguyên bản 1:1 (Chiikawa chăn sao hồng · Usagi chăn cà rốt · Hachiware chăn mây sao · Momonga cuộn đuôi bông xanh)
// Giữ tuyệt đối tỷ lệ ngang/dọc gốc (không ép bẹp scaleX/scaleY!)
const CHIIKAWA_SLEEP_SPRITES = {
  chiikawa: { w: 184, h: 148, targetH: 36.2, yOffset: 0.5, zDx: 12.5, zDy: -25.5, src: "data:image/webp;base64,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" },
  usagi: { w: 186, h: 168, targetH: 40.8, yOffset: 0.5, zDx: 13.0, zDy: -28.5, src: "data:image/webp;base64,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" },
  hachiware: { w: 187, h: 151, targetH: 36.5, yOffset: 0.5, zDx: 12.5, zDy: -26.0, src: "data:image/webp;base64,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" },
  momonga: { w: 196, h: 187, targetH: 39.2, yOffset: 0.4, zDx: 13.5, zDy: -29.0, src: "data:image/webp;base64,UklGRr45AABXRUJQVlA4WAoAAAAQAAAAwwAAugAAQUxQSNsLAAABsIb/nyFJ0u8f/+ge69beubVt27Zt44y1bdu2bdvm2Orproj4/15UdVVWdle8jogJQL6KF9TtvCC7RQEsuvs59736zltPXX3C+nMAUMksBww7/PXAOic+se9QwEtOKfwJv5OMIVaHmEiOOHMeQPNJschrZIzGOi1Gctx/+sPnksdm4xmMDVsgv1gPTrLIY9vAyEIt0P4HuAxyWKvTEotOxns8XPaI+8sfjCzeKny2v7jcUdzOwKZW+Iyq5I1icwY2ucI74CVrRD9hbBYr/Bd8zii2ZmLTLXBDaMY4vMzYPCb+PMhJtjgsZ8YyBp4NzRaPcxhKYWnmwqKZIuI+YyoFA29DrjgsGYzltNS1uGgJRH21ulbicSxDSRh4HZqniu5FpWUonmAsi3H8UEhzFMDANfc/86Kzj9xsHgDaIgSzT6KVhZF7wzdDFNjk1t9Ze9qL+/WHk5ag2JORpQ12P7QJDtjgDZIWQwghkfxub0BagcPTDOUxjhoEKczBX0CmaKxtMZJ39IcrmTj13nvt1nvv1TlpjpPFOo0lTlwPWpTDX15miqw/Bb42WFxZxKlXQeHqvUpRissYyhT4b/iCHGb9mBU2XuGLqlICUa+oOWDh1XY/8h+X3HTXfQ88eN9dN11xyrGH7LrKIkNQU7x3BYibfYpZue6EFiNu4HsMLLLCS6HNElUA6LvEjqfd9eHvgUXGkR8/cP4+a86Kaq/SgMdFjCxz4keAFKK4hxUWG7gVtBmiDsCA1f/+yE+BNS2G6hhjDDWTsfbkdy/bY2EAcF7qUKwckpXKOGZQMYr9WWHByUbN5lxhTgHMs989v7E6hpCSsUizFEM0kuz69Ort5wLgVGqItn3EyJKFJeAKcDLnhJSKYuS98AWpA4bu8ehkkhZiMjbdYogkOenxA+cB4B2ANlzKyJIbV4cWoLiCgcUH7g8tQgGsdNVIkjEkltdSiCQnP7bnEEC1DQcwsuyJaxXhMP+MZE2wNGUhaEMqwDbPGhmjsfQWI8lfz14UwLYxWQ/YuAiPUxjYzMh3vLr6nALbvUkyGnuoxUh2PLz+ZtPN2AM2L0Ck/TumpjDwVqirxwMbv0qmyB6dAquNPWGdAhSr0djkwKsB7cY5DL+DTIk93qLR2CPWLMDjFIZmMfC+IfCuSoEjJtAiW7YxLgXXkMMzjE1j5JfrAM6rx9yPkZEt3Dh+GKQRQfvPTM1jpF2/NABs8CeDsZUnfq+NOfy1k1YCJjK8dMquR0VGtvbAR6BoVLEijeWMrJnY8v4JX8DaTCWhxRCjsdUbV4MWsDVjWfIw8ee+IgXslFfBroJHAZsx5VTiBtAiVqJlVLSv20Qac1g80vIp8Eh4NC4YPCajkv0xSKQACN5lzKbI46Ao0uNGhlyK9n1fJwUdmE+Bm0NRqMPigZkceCUUBYt+xpRFke/1VSnK4wKGHIocNR8cilasZJZBidNXh6J4hzcsZk/kjI2gaKJiK2ZP4MT14NFUh1cZs8YCv1gWHs1arhItYyJ55xAomq34FyvZEsk/9wYcmi4ezzLkCivXzAUVlNDJrD8w5ojZlNuWBRTldFhsJEOGJH4GeEFZFUv9xkp+MPJEKMqrGP4Rg2WH2fSFxJUHioF3kMEyg5GPQksEB+wzggwpLxi5MbREEIc5Lp5EWgjRcuIjdWUCFJj3/18yMyP3gJYK0gb0XeO4G1+aRMuGZF+1uXJ1f9w4ywdG7gYtk3PrX37n9Sfv9tlM5mSyD0TKBBz47GhWW04wcSNoWQRu1pX2uuLLULFkzMrIR+FKIOpVBFt/08UsNZs5HK5piuo2XEeL0TKEgf+Db5bArX3ak2999sF0S8zTxK+8NEcEB3/L3E1cDdoUxfUcN8ZCTNHyJfBc+KYI/rdD/9OmVZi1iZ+rNKXmWvt15Q0tLQvXHO/bMOhHpqwJPAm+OdV7T0iWNZHPwTVD/fD5VrmXNGatcexgSGEK4JQ/u2jGzDWuDi3ICbDOZVPIxOwNPBC+GAV2fJtkYgYHXi5tItKYYpHHSAvGHI58BtWi3tXlsPVYMjGTEz/vM8scs7YDgKh0o9ikwo+/pGUS2fnTuMnjf3jnpkOXAOBqiAz5g9cNf5Ipm+rsfOuoYZAqxdY8D6t2mOVTMrMUQyT5645wAARzr4ChC//EjOo2vjCR7BoCQU136TeTssv41Sqz/uujy9scqqXNHZpozO1UuWN+1KvYeELKL+NvI+6AduOwwWQas3zsSuJqOMw+iok5boH3oZbqxQzMc7PxC8LVaH/UYqYx8ih4AA4LfGCWa4n3wgEO833PxHz7ZQBEXP8PmfGJvw6FKC7m268x5Rr5xzAI5ur4Zcf3Lds6+FVfEezHTe5jYp4nXrfmuhDgzBuXrCTLNKbO/0MEmN2fRGPGP9ZXRDDLa0wZZ3wIzssBjMz3rnHksXB4xDLOKse/zzOBvj8x5VvkcYO3bAcW6qLlm9muqF6kknHGKUtKmwALd2VcsrfaIQCGM+MiT4ECQPvtM2iZltKfC8IBUGzYlbKNh0MBwOFVRuZ54kPqpArLmjHPU3p8GAQ1j2PItJg+Hei6uTXXEskrobXeZsovi9H41s8hLgdX480Us2s6yfjJEnuQq0NrPMyQWcl+uPSWY5ftAxyxMwTVbpl7GPOKiR/0A+BQp8fqlZRZDHzStwngtRvnFh7DlFkM3AGKegX930/M7WifelcXHP7JETMyi4mbQeuCtP394s6UWcFuaQQO1zBkVuL3bZD6pM83FjOLDIvC1eUwTwezO3FdaAPLsGNGbkXu1IBiXb7+DFNubdfQ2rx/T5pllXGNBhwW4T3tHzPllLFjAbi6BIPDE9jbLKeifQBB/Q4v/4AlfqdlVOC/4BsQzLcbBj3LmE+WJs0t0kC1yAE0y6bI4+HRsKhg0FNMuRT5oKo0BsBh52j5dCkUxciSHbRMMrMl4QqByo3ZxMDz4IsRN8s5jJmU+KlKMfDYIpuMM+aEFKOyLi2TaFwNWoxg9qm0TErcuCg4ecNiJhk3KMzjUAZaDhnj4nAFifT/g1Nolj+JIwZACoJik44X/sOYsifak3Ao3GGlM3E68zfyIPji4ACHf/8ZmCxnko0ZAmkCnIpg2BfM2GTs4nFQNLsN9/DbyWaZQuvia+qkaV6O4ZWXMWVJ4uuBb84qgqY7LMyPV/nDUo4YVz3syHYISujwXJptX8YMiXzXARCUUbEiD5CXGfMjcEO0e0E5Hc54U5f4jSk3KrwSivI6rNcHq3ZayoVUZRU+065SIgjgcRQZLQsSLaVAPtwHglIroNhtEpkyIPDVESSn/QcQlN9h0xfGMra6aHxi8Olfv3feIhBBT1Rg+U8ZrYVZNKYzBPAAFD3UCRZ+jQypFaUQgpF8fjWIOIh36LmKQTd1kqkF1Rxx09qAAhD0bAfZ5qRXGFuN2TPnnX3EWkMAcegNBcDgb1lpMZ28HdWq6CXFtWH49wxGq2W9X4wcsUJbu1dBb6qY61kyMZEWjal3i4Hko/NC0Os6yPETOJMpkRzFaL0ZaS9tDTj0wiKYb6tdfyL/vHCvBR4hg5FM1vtY6nr2vysATtA7K4Chm2w9LwA5q5MMMZIpGc16kZR4BQBR9NpOHQA4dYJlbp5B8ttxJI1MvYVFhotn1TaH3l1UHQAo8NcT7rtm+eXP/mgmOycz9AKWLJHfbAEIWqZT1J5l3V02W+pDptiDYowxBJLsOm9uqKCVOq/qnKB60I2khZhSDFYySzGxZvqi4/1dAEVLFqfOARu/xG5TjNGilSHFmEjy7bfeeuSqQ5eedc1+cIIWLg5Y/fw3fvvj5TO+Zu1ojVmKIVktiyGSZOXXJ49DnQ4tXgXAgEHA8H3+edUlx549lQypKiWrTimxpsUYE6u/P/nkXZcfAoiIeu9EBa1fvQBOUXuRm2aSKcTAet/a5/ovO1hz3JsXbjcI1aLITBHAqaoTBZY651uS/OS18ZOnTZ3w3kUnbTsYkPnX2GmvXbdeYVYAUFUnyFmnQNsG/73t2tnd8IUXW3R4PwBQRffiVZDBzqN+pyqAOPXeqwp6VwBWUDggvC0AALCAAJ0BKsQAuwA+HQyFQaEFInWSBABxKANKqAV2ebH5v+4ei9Xf8X/cvNp1U9KeXpzb/2PvM+W398/4/sQ/Sf+4/P/6Av1W/ZX1qf2l90/92/4HqD/rH+N/8v+U94r/c/uB7oP7b+QvwAf0v+7f/f12/YM/d32AP2q9Xb/o/tl8FP9b/2/7dfAX/Of73/8fYA/9XqAf971AOsi7Y/69+O39V/5frn+H/N/1n8cv7P/zv897S38a89fS//F9Ff4t9ffuH99/aD++f+f/b/Iv+c8G/iT/RfkX8AX4d/Hv7B/W/2O/rH/i/2vtv7c2y/oC+tHyv+//379of7j+4HtTfw/o39cv957gX8o/nX+S/Mz+//+n62/1vhCeW/7v/GfAD/Jv63/lf7z+7v+L+lP+S/23+R/yH/R/xX/197/5d/dP9z/jP9F/5v85///wE/jn81/xP9v/xf/E/vn/9/7v3Z+xL9n/Y+/VX72nBKEi/mULIVCzJfkT/n8nUfvhkOg+tAbzDsK9YtEeu2nPnimxtVWdqu8QCaqhQt96u8v9X86+JRup3d7Ylyy1VMrxI9rmJSKNb+pKD6o8qbJUreG4XgKXLGMIU8F2DOSP1x6dbbGWOnA3zEy42hvfcV5DlcQ1Kc4yd0saMZSyqHOWzxo+lVhfD0/yWiNn+ntIyLYf4ztaJ0qKcPwY2t/p+HUsWXkswYrWV8isO54/n0RWryrxGJ0mFnEUDVnN3w2hcLYzLU5ZpiDE1cFXwzVarx9v97magPcK1tZTIPmgUt6D5iKTZdqNQLP9Eirk+rdtTpoOQEKh1ZR9mIVeb37r4dw0RdQmD4fasZVj2iRbEDrviX9KmbpYsGz8DzODRFd2zO5zR9+97RMQcQ7gzZHC/nH2Ua2ASWfoKnKPPampPdhVoyH7dhTJZGjRXg3GT7b3Up211Dx/n9qUT67Z2qhgX7goqrTdAa3TmMUD8/+TvoHNCGnON/e+dIdLW+txgtBVg6NmHXU3WhT6n4HMq0Z+NbqVjUE7zD5ULVfHDh9Zhv5TMJQ61n7q8JHfhER4dQ9L4sdq+lq/auSLX/tnyONep63KGGod3MKM7I4mJvTpprWSvB8Vr3Lyxf/zBnFszAan4WzRHAd9P7sBrjgV65y0CYB9ZJb4/Vs4eM1IBAFIfZj4c7dYPt54IfxZGIMwE9tCpy+8Xm7vfUYTg9O9FBe8+K0xTra/tgidNN0fDz9EpNPXsPO2bvPgkt2Iwu8nTywBirhmg6Y2AG1kRVXNPIhZEoay+3nnt9S/mXMfRI4alKlXwjHBYeb5X/i3dWCwMP9FgYoy18DpQS/bpSLhVTito8wpmnDC91oH6+yUvNd+p+wlvJwP23VeqVeSaf7WszP2C3xe0AD+/7r/QAA/fLmzxoCjpOiRtrsxF9zg5FiEBwE6vFKclN4hBU4XwsNbwF8igDJSpNfaVEuzU0I0UWcakhpBRY85GXdUNGKQ+Rm40gE5SGYxpGjTdGMElEnXV8zM6szqgoCea53UUr80w+m/G8zsT+u7J2WHnlOXFbe9lrjYbEfv+hPwzYy1m37WKM/0w4+U5sMmBhmI97o5k1jKfxXub+1ZXHKufZjNziFsCyFCHoj6N+9xNuhQ/cMnH9QS0CZ8LDGhueCH0APpdV1cYJji3+NNPB8Ib/OUSx9GGDQB9xeWAUqkmXrXV1JKLa8b1Xd+2lDtynxk+fCPXZ4cJ+oFJyFUmIAg9GtpCi5yF9nLU9iNsA03vqrIVyb7U1bHuvWGWJO1eCH/CK5xDxYMSwkR+/2NLfUZGxlMScCSqg1q5MJjrNiFmTAOs7Or6OQ4TS2eaheVzrT1935TuAdEGTeoUNTW/hxLvNoZmBIGsy/nTLB/wIL6B2OCrY1fkKfu/NahsYmZev4n2Gjyp8zy6gsvC0pho9R3mD94NskNuH1uMGl+cbc/mb096IrRbJw3dtMTp2N4FKLCVkVOITekwCHYyXQyKO1kPCsZgKdwY1aEa6A1fr4sD5qLlFRATDEEfcGuluKzC/gE8/rTWkfsvbIQA/pEBpOAeY2ll3qyKfmylB30igchQ0KFtCdxKTrfn/i4XVFhlU5Xgl0lCfeX3A39rcyJbIQA8Ra/s/OUrR34iyIu9Q/sv09J3FFV6kcIGa5KAakBgjFgBfXWxAJts8s+TpO/e2lK/rfnSeK2hnrSVaxdbpMcLOTHDfhwbuVVwrNsV0wXV3/hrxLuEpsQxIuARoLb7nTjmMu8GV8+OBmuE6tsXA3umy8L0UJnnuKonWfuj5dfzxE//Kc9TkY95vufheva4P39aoYw5cF+Ez3tslOJ8lMw3u73VR5JnLhsvs/bS4S7/gLJSN3VToqQJkydBw0Uplntz7Ut4c0mtt6Z003gCmGiOZLDERLHS0oElatojTP6+qlfFyLiBNSq+ItzNPHl16lr6qLLHyKP2HFpsweTIs7ViqrodHIc6FtaO/zC624ByfslTu74M//pAtzfCN+FD0EjnPhjJvneeI6uwLuiuP7i54PoXy6BdLtRaraVw2g6SgxktF6mwruC0asvRLugbmbRAdv+DhBjGhRiVxfIeTaAmgh5IEga7wikYWk6Ow6YB0DdQntovP7i6NEWf7htIXMkiMFRpnK8DQ0xsVb4bXt4MBMq7qatTDYXwXNCbZkOPb2qbWm5gSp6en0LFpLLDb4su5FCvVWliLo0XwzL/iqhBdyyUUn7mR612rqfE/TUdpHzspB9J20xIdxgNd4n/+/azVeqzb1FRWXEEjFXlkNFtgMlneDxUhpvTmA3CxAI6iRPBmApnOlS590d3moAWzxBMDX+x482nGQPQgKmln2ug9x4J6bluQ75gHydSM/yZ+k1YZY4UgKZHH+4SYsa+PpS3Gfn7J/VzSOGfke+S0yIeOdd8OW3JWCBH7KDQYU93K9lAR5W2VofY3dqSCzTKfOmDe/RR0eLtS3e/FLX2uXLMnYHdR+zqQ7up9IWYEy1+g9pasxUWoFl6iKG9rfUvwYhjcbKZ7uHa7rRL0/gCSaAhVVCEhq7FqH7nU1DxM0ekQyirGfMZ+WS1lhajvgTO5pYcQqnbx1sQIeKByt7O/+nvDBX36PmLNuK2btceU+Zmg1TT8Iu5URlL/gOGqGMGH/RUL+iLo3RpwQfJUjUJkqXD6oFA1cIFCTq6cRIu4HyEzA9KKLFVYZvWu3m4PugYVS9BihV9FkTbSQSJSiPh1mWA/olpx7tqK4A+s25TEOMtAlKcFmlKJyoHAZb0FWHuGi4LRkKYxrV7r39wujnkBJo/yzbFyUroRMhLyDuCh4/g7qdXZj5SZAzJb+Kz7Yi+4NSNRPgVUge4BYZxI/t5qiLXJPhlYF0l+dqamgX3LvdiT7brFDm99AdaRhq9SszOkEzUU21bIfgS/JHRg46f7U7xTW5SUFfyvXLeyZCcLAS9acRTk4+HxgzkFPhxnkMoKmX7UZ2+vkI7m0U2oP0pET7ztJS9kel0O/0egCjR5K/P1D4yu6WvDZ8d/JR7qnqxKq/fySWfMOfQeKc2dPalYPUCgvUaiHLL6ANZwarUANfudyBniqMrNL7iLYrb4REeBzialZrJSVos4A2Ce0cLNYohM/uZBojlcCY8Cvg+kTo7l+/n7GuWidQ6Q84SmfMnhKEO7OjSY1CJCLNpBlTWkdhlGFnDT1m0d+nDVL16XES/TgoPcu1eOoJcBUaURLwOzmo98xp3F6YVQ4+HDdp+bttvvpanZt8714xT8rNk78JvFnDePp5xEfe9u+pBrwfsZ9poIeDGtq0ERGZ0jneeZG0r3jm41mK/bkxBzYApHYZ/2SrXLMEhiu9YMiNu66zMEYt+zi2aDjvRmyN1Yqe5saL7VnffQt0+2yRzcbcQBKyLeeoXO8gKRMdNn9eCCSGSdys+hl6zVGY/ZcRvvGxrJhbmrlhP9tmlzXt4eqlMUh/E75QFCM6boM3glJHqs1hRiys6Hqn6NNrIg3gkOM1P4AT2GRALF2mWBbLCyx7/n/82QeyiQgBK5YH9JPejuLMcX6TyQAqLPje+phLOLSbwmdyxdX3ziUFb/zJY0wvE9d+mASU3NNsmr98RT9wp70plGyXGNYVrI3L+t9ytiJpewLPHFSXUyfpcjQUyp2eQ4Cn4KEz2xn/+MtX3qKVQtG1Bo/1LvmaYvr+dCZ2fOpHf4GKnzgOQv56cs03QJuw5C1hVRdXs3+6v+3rzk9a+t5wYmnaA++YD1pXwv23Z55EIFC4Brp8vEquOSBFS7Y5HbmL5rhNQueo+WLNRy3+vABa/z2sCLenn2kYUqTn1lzdUXzi1YMlt1atQhYpcIr7BhLikDYe1VFW3odhwtRiTHSVTQXn78h363huWSycERG9iWE+a/nko4vztZUAf03CNdi6Po+lBfbjkQyBVtO7sTLr37hKuCtwov1DYzrbwy3W0GGgoadvlfL7X8UE4nIe4n09Yd+mNefnO/PoXeUWmZoYj5UuK9n774we7zR0J6ZOR6RgPb149UuPxbmMHr0veHNSeJHhMMkLomu4DRuOJ5h+TttR2kpgMgl0/nRKl7tshkU/1Wo9BqYrtxn1ZN2YD3Npmxd68wOhqfgB6sV0SSrauhGhXDUekAXefJFAteto2MX95QqDfhccy3KBLn9nbAhmPhBXKg66MAPvtZILpSrFOc7f1SvszQBvrADa5jKdzfGQuJfC95bTOMQ/pn2ykd1qtxnBsWjFE4VTHda52r91+6s9UQDXxLcV1FHpraPNqk9D2Sn5dD6KLRi/xm1rthFbBDBACw5CnEhBCObzVOI59TSDEuPGotwQxmGRXk4psauIXB6tPrrXmE4dJBYSJ3mEZrkV1vAO4h4UKmMoVSes1u1Pr4nYt507PVg7lcGxDz7JIcDkRclP6DD7j8xHVcHRWz5BmLdr/dfIFOn+xjZkHOqYneDZcwFaVxosPGSdUuuXC4Xh+baIs3/LNLVaDikC9eVPZB1RX7FGHi8t7TxHOl8gckAABRAt6NLfDHwbODhF3fWqoLXgw+Pl5b+F983qd2bErUeN/EWLX5iFOHdqfmLjciD3IVBLd3hkx0tTIMXZ6NHd3y++UR49lGTe5O4uuEXSTlgvHiP10R/eml7Tl3yYMFpMbe8o0gJJhq1DPUOtH9un0S0q1mRNe/sJBEUTO38wUtiWSecbcc0s/OpP/JjvqWCs9bVoXpHokvmg65RBdjGTRRY11/7cKcr1VDHTkrK7ClXkoMBfRzbaqDetjPCvTb8NVV7s8VjBEdtllq22G11LsxvWkTs/eStTmyQpJEXCx+ehBmS9w+SGMayNSbSOIBy0aU9x6J5S+380IAoBQKmuzGA8+APGNZmGLy7/TpLgC/706d9d0pAiraJebX2S1JsU1+X1b5ngt6agA3BhnffPO37QEAuaLQyLpUE01t6hH3T/yTLzIyuB+A1NCcmbqEtF7x/MQ0mzSO7fPm2u2TJxdId6n3UVOJxKOK6ODOYvNl4EXgSjfcWrP0uWj8bUldaoysrmA6tEK6ZW/c2h+0H693TuHcB8mUZuPmgDHLJ/obrFTnMdCmpBR4qGYhFkVaah3F+pwesmd2cAjY6wJ79FoQ+QLp/WBEc9pMU1qX2lFGVLbfumnqQrSE35KJMU9pSWh9UbfD7vuZvSNNjPPF03XA5/FOG70lCYIMrMw5f89OOcO2rKly0ISjZnTEFF7JBU5jlJZN+A9K52k5BkVR05VnlS37s/aHA82+t4Yk6IB/lhBYVPV0Hr5I8kcxSQEn28PBYHQnfy2ej+NTj4Fmjp4E2RQd0zOZl8Zv6rAA1//ruV06n+njZ9Tsw076EjRV7l/3/tbCbl58vEm1DVSiDIV8oJHtmuxp1ChTzAmDTkwffa+vYwgIdJP4JSog67ZRPg7uCp36FF18YmUk+1wZAiU8fzkG4bEzwdAAxn3e6JOPY/ygXbAVAFoSEn4mWC2S+4wflczt0WjW/FHsN8vPMjKq3bcIo65npZG13FqEBWFTnrLG63eNyNGWT3eilTFZ8HhxKJGSv0jybsTWhUbkhAZeCRhDVtOHWDYjYe7mYI3o++VhX+3lOGZLJVLzfSsFvsGEKAfMDEQs6E5tuy9X9l0NqXiJQx060+H5oA4FlbTEWCT5G6J7CxZzQcHYP4A1wf4m2Nqh89XbWmWgAuY7U3HdbRfF0tczwZMWO+FMGMb+iDFginaR+i63ZlihOgDGIDoYNr+6r+8GtuF//HkxIk4Y9UdSN0+1WPso8X1GAlB53uS1vgSs6ug/rbOXC+NeqxkP549fRhOFO3197k9+aBxqZ7sshcrUDgqdzJtTPtXfw5Vfv0AgG8rfjt8Ax/py4Xl92n3bSKvwC95oDzEQSRtiJ9uLkqbuQwCD5rs/z8u4Evq+62wbBn69yov7GvMyn5NQj2D2Td9UMBVU3SsLLb9J1YoYJcZsmX94ER4whFlryGXWrAjzcYi7NKJPev1Osi+J+fn9STQAf0lwuSN+m67hMq4DakPcZdZi1D7PSvTrtEMRsj/O32IKOL9b1fNZ3+G9UtliUIdcqyWo4k7NJC5LZUjol1QTETPkZ6QZtcofW1PriMTqKlmYdkCrWLoAieQAsJhIMyxYhezESW2B7N9wk8guXUM1G8uk5uQEYipTLg3t20d7a6agPZF4wTn33JWHV9u5jRZ2P2r8X//AsIw1fyTTWZ96QsUSvqwJAjO17QlgtsQIrcPdtGV8cAjr9ksui6LjVHsH4BVilEDP4IxvCT1qc2JEKAz187ngT5e/Cddhlp2AYXhA4+oN9BoaqHN7XdYj8WmSieMy7Mh/8bGA6jp07rIVOo8Y0nJGMxOJZ8ApxvIe68FJ1znEZGLKKQZT/ml1jstfyz18eC6+8xR6BrZMspDJwvYkwReLvKeCURiwvWYR90LdWbwBtXs9U2xiQE9yWkt5sZPhwWdxY8HGwmdMA8XQQ1ZmJq9yH+MzRtJb9DcKO2nGaBYxj2izOspB5v0PE+FA0FRaajkTTDvXDiNnbDazGNdDMRN/EQ+K8nDggIThcJDLvqf1D7FpDpRGir1/Ks+EdcdFkRXHGP2uQ2ILHdtJZrE5vWOL+dXBj9l60ihcNwp0jIoMhQ79oCKmmz5JYJqtrC6mzNRceRetqA08BpfGvPBEPUZHBSgz4m8DavNU9RMwLmbyQcns6vZ7qwj2yVbZBWH8jd+Q+tIR0YCBdPtyY7UDNCwbKR5tPAWtbg7kgB34XrSW0izOhVp2dZ5DwvwkI0WggmswkYp7KPoAHHbUDaZtO+VleFoUV6khI3mud2nYtZTf3j1Mg1kcrYZ4AX/ZJztxbJ5J9+wOjatvTC7PWs4j4yg8+P5vxpk5VOQeCzy4UPpO788gOLGCUFkYqdjXpvzkRU48p17nRThewy8ru64LvKvNURKMeo+Z4Zh+6F6rL7bgrrBZBcK8+nf3Y2Nj5E6vkUtMYD1KDq/SWWXbR+/E0QduZ2irgOO9O5I6Sf/7aIoHtiz7UZGDSbv1RHYm4H8x1hPu4cjXXkMpBE5lUuoW5jS5oi5sEQ9eo/iVO2OGB/p8XJsq+I4qpa7zOgGvlwqtWTBovHV3Rw+r8dH92H+6BrFKwH75ohC2Kavi1hyv8ECfLxlFyr29UwSKKbHtPB2eA59kqLrSFUzwPKW7j418Y1LQ4vJVbvD9XPdy+xSvnkkUii1H1P/+aAUo3IrA5Ex/xvf53NSXxc5jxFS68bve2p/wienoBKCcD5/Zz0IrnpwHheE8++iKeKdPV7nSDTlWnZyu/Nuwm6zVJXu8UfAdlpCSS29omWmO35t37CJEMCA82FaWu2plzou/vwStlue8MzXQXyN74UzRzqqEwAaIH6pbfJ1+BXGrracj2xKgPNH5h8nKmSWyH84ZOx9MDKk515WAnwbA01M5uwFz+84lBtXHcdE9r1L3hByfdbQ4ELJ6nbTNRb/A9mEYM0gP80+0GQknxDjcFmCzQO8J9xMakDhbVwOUARZC+qtvDlgDeljhXHRWK/fjZhXcGV4Jpx4TrJq8PD34NqfOenbYgWj46CuEa6KM9+GhIQ4XkdPzH9oh/jiJ+1bh8wz7WxP3r1u8PrPyaHCXRNK3C3Bg/3+qWNpZjP4gVO+bjm4wY7krHwuJYSlZPTaZDseMCX8C9H7/6VA18Umi9lT913nvi2md3aPYg/kTsF64CqMCG3Cks/kBvULvChI+eNLAyrHojrI1s8mJ7ioActwqj6d+q1cOBEcpBHa297U8gZe9XOvz0vXLhmolD/aeGv9x2ybDBUHIbrrsMgeRfcP7lMeYEzEky9j4igmK2zadLmwb4Lx3jlMeEezuOf/bFzyUF/CnZDjQkL4etIQcWL0idSIjh7neYXqAofYyuF/rkf98xv+YBoeaGrNYwb4NwDgQVxh3M5fGLkNradvw9paYjZonAPXQ/u5rDTkYALAPdDt4rLylmr4rWeXKXNqnwBsOfUdQRM7yqAnIBfUFVhJaguHHPxvaD0f0qRDkojnZcuzB4/EfJrdHoDCFNpDTeeepr5069umVqFDDmKXWW2Twooz5xuaPLgV3XJadqZwT28m3Ng30/0n78aJGtyCK4+gF6cSyTZjexMddlJ4iSWp5nX1QtXVE4Ou76ugKszvmVT3w5lE0SThd2mRCiPpi8Vh9X27Ac9RADLMoQNEthtj7HX+9Wt9tDudRg2mAApGnK7B3LylpBRIjJ2VMdeol55VadG0GIWwV9Coxcb3akZirFpTJ3IQJs93f38aqWAbtM9KDdcFgFwfSFkwFTA1b9GXVZDmC4IzdDGIKe0nJfezzCO0JxdJ5GySmNwQC2ovrkJyKHyBAfE58fjuWLNXoaUCGXnsUV9D3K7mBbavfrFmGc+3vD4MkPxvAtNCsbFJEYZTRNY18CyEjIHYXi+R8swkrGPgUiTVj8HVME+WVpJS7z54l3A6A+lA1lQeBfSy7X+vAxLodguar3oq3NEMfexvAvdkpNY3govmGnDfIq1OWjoN8P4dlJJDm+8jG4XlHiAMpYkkZIUAJ84dnT5oejZ3BliuatvfSiXI4VTVe1siGX2x6wCjg0wbbsDVZucAx69f1ABK2/yocksd2+1sm1WCegtzBw04QuNnhj8XSczNr8kOSP/4vXLbjwerLGVySl4T9tx5GPaCYyoWLWLq/DyZlsjtGDap86oSPzm9OMVKavK4jPHSEWNSZ7MwJRNnIyK8si8XRBxuaxImYEcbE8+zvPzhzURGCoszFlsUE948U1K3EZZRke/4u1J8cGaW9TWQz988MKmLx27VDZ9ByH3xD62I7J0U1+ijxpv+jsCH93Anlm7RjKzo/3QEtEmeyE9gyjESgZrhAPnyl4e+RyEGOfBbrMOAJly6CgYfXq6BrgLyH5uEWe8l+xZexsEevikS8sk+Od8YBb+l8R1oVI9R2TsBYbReLWFyJIaqMlyLmf79yvhneyaMXVRtyAlqC1tDxrQkU8+3MOQG90VHh0rxKFxS1+AV0Zhw3D9I80EKvR5rNhnbjCzuW3DrB8Ru0cZK3Fu7jmNh9+PDinKZOt5Bm7Mr9pARs7Sm2rU56b5HchT/RmR/9ibEq0TjYphgkiG3glXnlg+WyPPH+4jjirJTZfm3S5DFJn5NC56KE0bjiRn6Wocmox9yKC7kgNZBnUgUmpfdG7dakHjKQF2CmWU2dFaMtaADectwFPcuP+19WXhYLGNBQd62btIopKjBj+kKzqss0shIbotwk+CaBFCIV2ATJEE0cCWNsbaOtnEcn6tLA1doj1oXbSltozI94Y59zDrm4W584VL1qr3qVMccm/h/eXk3jep3c7qdIGXeBjtFgzHTmO0QSohhM+3pwGTm+7wreLgXIM2TIWokE84dRAvuijR2QH0HEkVWTnncXW4nYT53uJv+oftr0cP20mhbTH8QqcgPM55aZ6nJHRSuc5EmIe0Op2l0s70j5Ppwd50htkD80h6zUVfTteec9qQZH95Pr2W+UuGN6PJu1IA4XQI8YhSL9eKSuBGsR5rYUNCw0XZCm3nriildykdmqsH+Bxyf/g2v5P9DtJN8UDD8Apdrav7rdtMV2iKE6CamTbmNt9LfcRPpQlvMntlpd/XVBv6MuLtCeyEYzu6rDtcnO1g971iPeel+eEJjtfTMTD3jXq5AEzfxoRH5gUo/IsHI13hr69wVj+f39BfdodlLdvuIi9uri0CAv8MJfvfAsAYAPOVzcYAX05kQ1pEW2cJ6J8yBfsYGEhhPwB6+adF31hpzMjOcc+wEHIuZbmBab3dpd//pJjQrUT8Q7pw/3oAnsXRmdmVsbwFbPPo9H9iTTysQHAeik3NPUjNgQV/WYo+6j/+HjXMtUAv2iAUbxSiMShOWvsQoMtwBDtPT9WhwRIPiqgjxw8hUJoF/lZld/GnRinM7NqFNccP1F4MWCKStR7xi8fEHghTMaGGVaT618yZMJzUSOYGz0zcEH4X099H+j/cpd5MN5Iut4Pa6qj4icrc1iue06oYMZjwGh6MY9eiYX3f++7SVb3xVO6yegO8PdgifU+qKJMNBN8HQI9/uputLEmOVds43QPpKw9laF6Ax90RsVFV1H+MVekj9s9kMrdrztraK9V2r/O4wXc9s6W/6acjIav2c0uwRlaSSuIm59zlMc9q2IwsKn4Qp9WZ8Wg2ZQkHA8LnaD4z2PcWW7qaow1CE2eipnFNuSi1//KnxjmmYcFx630nkl3PCK9HSQ6dfbk5xkM2MUcL1ASIrXzod4wq3a/KGevNuheh0+Jk/8XIgzlqRAP39ZUmzWU7FsxJuKfPHwiJgnZOMxVOO/pmoMQkBKO+GsZr2hvzxBk/mjmtkzChbLa1/RXgF4Ou4rDkUH8f00C7xVa47AZ+V88bmvAkJ7RS7dBF+VqSbwUEykO0axvhGtNLNHD+G/49xb4nGftQjH9ju0Y3EAtmZPaF4Ycy/zUNaXjEqjWz/EeS4ZBWQIMq+vrnjjKZzdRt6/ZVIIJ0sQtYweYecXnlOzSZtA1V7m6VxsW0K1HKte3rJafH2F7WSu91syeQkwmuI9h3l7SVm70SvVBd46SRBwXf1UPsTLsCJRgf5TpLU8W0zoPe34qr4fmDABu70xNxnAOloU45CQnw/E1urHlfWEePyFSqdctJrNUZ+g8unTQbk5fzR0H3uumw3z6CCilvTpD7/k/fFn6Xm+M2Oxuok07sWzyxt+BnDEY1jn08u8w7eovINNcKu2MSRnxEQHEWbgulqzqNbPmG0AR72/t2Lry5QUchDAAI6/k7N4mFiZNTHX+uqtwPRWxa0m+lMRKHT0dOx0vLhZ79t3qRsIm8c85VNZUxohxJM1XBW53+yXSlOW6Ca6JmzjuvZnFD1i8NCqwqucrVJ9gt21bBIt9TzfXQJZXBqL++5w3rMD3lFo0x2m/3jmDmOuKgcHRdEVv1Q8JV4OEBfWkBs5LKMBpBbJ45YyUPgCoTuScZPSrNsKhqvNWrIH/Ii7G4G5ICO4ZoCu4haGOu4rNitRvl9G0udM6aikVj9TucMNJZoiTBOk/IRAnQ2IeN51YMmTKcLx2e6Ej+wqVS2gAfJx+TdfUhb9Nzj/PhH9LujHcZTUbUmVL9WiLQPAMZokLTTxmQhbjhUiwUlANWYB8YOLmKd0/LTi1TJp1bjuXExi2Z7A9La8eb/gPjMqfepfjmkyvNJBwparDLfHk9leKUDV8mHogGYCGB+GYrRJhcM11XlALIQ3CkaJuVqFs1m+QREl+eug9cPOotSVc7ay8EYeBYjuQXgK+xc3gRkbvQzVVIdF8iDDo1+zOYFD9xcmX/E5fi8JTr18Y0Ttf8deC8j4L6Z3lkEU1re0ExGkc0O1RXSVDQU/+U7W2z7r8UtchEPZVpzcYi4j2saPJewldUw9sxnglqhcOgS294CHb0H5hpJGMU86/oEPpy92CaV5tLBiKZGTqHZQsnF64lIRbR8EUBp1aU3Uo1PSAJqoibRHb1WOBRyZ7CPyRjIMDLat15NCAo1CzfwlY4bREUOmGdatdD7m6vHWNiMz/aTpiM51vSVlN28qe089t/DCnI08KtUQxzhd8TfLxeC9BA9jcfUR+rikC0Hu/4wMucTF8oR126QvdMxMXhKaVdKHXWMevJnFyiwJcDAh+MVm/ojbZcBYKvXFbzKIeLPynKm9nvvUXhh7jLtXEGVlY/aS1P8+PXspcTly9IhIGY3fVad99wafiJO9/yATTnrGAsD/aloJsUc5CfDV8xVj9wh/Anv+KBUrowIHYSxEP9jpRMdXFHvyjSr0Vzb7gwryzSx0KmbhTA6Kf49IJgLbACENXfjhrIrCfBT5wY89TsEqMxnik4NRxAYtA2+IipUP3zzJ8AuE0LC2rMow1yvMIDrJ70u/nrLqQDed17N4cz/J9o6byH2WspontdP9po9oTuGeIpTpcSEbhVBbOcb6uPRj5G7xAwV5gf5KiARMpdtVg+oVNq6ggosV6fKsk4Mu/zxCNStaPwaAOi0jWncpiFFgRwBC1LN0Oy5bCG9BaqOJGg6xoo+QUqBgdqlg/R7tz3bhXMkf2ia/tZDY31rkDQgrxg8TW3+4MB4FzeeqwDF+MZsSnZPuI6QFWFkHzn9MLXKDPZUCzL8j/H6UyU02JrDohs4hJxrfBhVZBor69SU3UUeieuhDdj8+HyPn1fiK0ArFedDqcS4ic5awLEE7URGwoFROiDChUkzCAhyIOZTEpeQ5ktm9RGy1BzGjtvIyUXYZEe6Rci9RfILPTCUrNpRG641iXCK88k7hHa10wtq+m98gZdFJAH6ybeOuKwELVJq9imCAn7FTalNYgEPgh2V7HzNHjMvtvrBQy77cYmrTUqFr0iFPR0+cYc66ddC06++xSt30HPYMlrI5gABq71wsmuFntQ2NLxl+Tol0g7Rl4FyDdqhf/DN7Oa+OPP2eSuWs54GwMI5N5ZNXlWVo061JMLZ6FVL27B9vYxYO3xISszl+iFIEtKINbmSlGXWlunCLKbqcAQrQ/jEdnWQKwZHaFnQTJOQWoPcmk+WmWbAvYhmaWdtI3Y+OnfZjjo994XKJVC2F6blbJVDHRpUZEbRnHL1Xfmy06UwaFqWMu2BjHLZalGy/nfK5AT9DqMDnedGo1SjoLCLQG71RyAN4mib4aKRd8/wXGqD60+VZiwT6IVUtesfwGK5JmB5aze6XAo2t49wXsB0759RBGm6xKtOyRuFM31wZC392ih2jnHl8GyJKGpoQmb9zOk8cn94JjKTpbNkJPeu5sxkhu5mbDKV0X+qGmcnqQLmmcck2MdtYlUZHssPR506NxGMVWWj4uk+hzfd+WPlb7oNtbg3SP1qAKkwIg/xvsSjdHz0UxJpqGx/vfA+ZgZVT56XFYukhJot/+aFUSmYW2VgLGiP7iQ4TJKT0iQOIq/IID3c3QROIzzZp8m7GJy7AIsz2rGEjrcBNOwAX2y8CE1dtLDuubOLVxB9H+KCQaZocUIBbJlr9bLbFIcw3VHpe2ZyZ5lXUUb19feoQM7WmQtcw1J1xuSzf05H7aKq3LSWPLNUOcKqh64AFj6vlkHLTaTEGRjUiahpzria9Dy2YbPQbcyVdfuG1WaEZ1ScTk0pqcsRMDeFFoZcvfh9X9If4YPiag1VzhyW9Oh9tQbEJ9jMpFgMpFZN5oe7PCptv7587MIWsui9B4eJfvxqTDtGA37ZiKj9ZURD7RCG034uDKgHirMFdg8/YcWCmZKW7Ote9cSzmdEYN5RH6xzhu/wzKoyogLvD2MoqMMlOEGpGNNMNF5HkodSOrHRbHQJpGsvLBolVmzm5pWod8BLFdLYGn8RHzrzb42F2RWKMQNyNfv28B//RYf1zJpztOjKGFOBo1va6kItxVnhEM3nfaSHp8lKhkvxMSEH0Wv8XGiksiE0pPsdDMvY0b9i9dSGwXixTqrd5eDHNs9iFlCp4ePUDL6y4xTQyEqKLsT1E3acdpdl5hZtrwl63F/4crfsba2EXAqfKzT9bagcVjbLiAgBUbAPYyVW70WmlUvk0QVgU86ROU9CLMNGHQw0t9Q2TjKoaxmIUYMRaKosXgsmm7TtM8HtpoUtK9pfAMHyPnE8u4dJsHK1V9qzTpw5CDymGC7H5EaKh8lOw0dfGOicNz4GZ3IxvuzXzermZQGPTGYMZO3FfHE8eOEAb2pM1v9cGFpJJ57ZGNMkofBCBDcVr7JZYcXIBqlKwebEcYkqqgrUXPxptYCMr8gji57pEJ/aGt0XPHCekpCTG3WIhtGszItP3OhBIKzNq1+1u6c5wiaNc+LXwBkWkl6v8tagauT0A+EYjipRtkunAYa0swafM3U8u1c0y2sYV3DatplU3/fNhQlJd/2Vu3nl1AV38bw/FbWtCVVpGQAJaW6NcMwk5E9UdZiJE6v4P/fvrfN2IKxl4Bc6zE9MDP2w2LFppDSYlmCPZNN5StrihOIfbT8i9hngekJHdwOw3FeQu4qtUvxVwSTSkCFjc6PzMEczXauJ9P6YX9yiAucTDwoRi3OC+1RtDyPb5oRizrCPF4Bww6NHTn8BwbCbJdEehf8AJrbU+BoW1neIsv+wAOnfzutahkXBTAAWM17aW3m4L+SuqHj4MbjsVBnGUM9ftZZoCryOG1T/zjOqkHrpz1tZkJzXCEKP6KbZpfB5aoGLokVQc4wSu1sAdjnsJtHLp5/pD4fU7nAdQcL9m9joo7cROWAn9LRrZqxcCWp5exq/D5LnIjepYS2LYaNZrpd1tVENTOtg0g5yfT3QtUxQxnuF33OfSJlc+yiPftIBivZptThnEEiH2IZMVlydVVvWFVqGtrh2mk7YTWfbzc/feH/ZM539Rs7wk6LNUxp+8r6l5MfE0veGIHX2WKuWSqM986PtmTrcxNBPh26QZfFfWa6o6YuXWArkQFF8vzsJEGw9yvV4WMWY+OUTK8bqy9x43A0RqTb3M2Na6PpVZ6+QmkkfOuvR3eE2bFhqg0NKsmX18Qs+UZ/0PaoGn3QrK9aj+mRh5rdiB0POmhseQj8fXF/nmOULqiZlI7nE0jKptUkx9RPwD33D3WKWlQfRJ+lamgzDGw9WkgAVmiatEuT1L4Hdn5wWxVte4+603lZdWzW1XNtaMRuhCi/JczML7jzCtb88I/55NV8xg676gNTd5o8t9lH+Dr9+8RnKhTE9zibcHygzY0kzED9esu0uwVaPd7ItA7uskaF/XhsQXWgdMsWutWZgMbH/Xj+PPFPen9M4kzDH3sJSUxV6LPqg+CUTPjXOaffd/0v3AjDhY0NS592p2wd8bQTIlt4XBnoY3/2aMKjF1x2x1NHR4CZeeBPTSZ+lq7PjMYpoJtXGDMEY5uwZjY3t3OIA57jnrea+ir2oXtkPXn1p9LrpNUI1dr0oBRuPdHYioc890X0aoHnaCxTe3QbR0mOfdEmXdmeaLYxoMZW4nZ+XO96ht/QwinleiDzwNPMYwpuqVbIKV8aSSvQt9Cfff85tqWRhL/23q2xM0mBGsOmtbLxQUmzAPOuRqjj51R8dojPnWgKvkp5jqwhhQYTOGNofHqftC6Lj67+4blAYEyKidipxsukaCFfGGRv8GLAzAaO61TC60B+BciKZ2k794TJSJ7AAAAAA" },
};
const CHIIKAWA_SLEEP_IMGS = {};
function _preloadChiikawaSleepSprites() {
  Object.keys(CHIIKAWA_SLEEP_SPRITES).forEach((k) => {
    if (CHIIKAWA_SLEEP_IMGS[k]) return;
    const im = new Image();
    im.decoding = "async";
    im.onload = () => {
      if (typeof drawNoriScene === "function" && typeof isChiikawaSurface === "function" && isChiikawaSurface()) drawNoriScene();
      if (typeof drawCabinetCat === "function" && typeof isChiikawaSurface === "function" && isChiikawaSurface()) {
        try { drawCabinetCat(); } catch (_) {}
      }
    };
    im.src = CHIIKAWA_SLEEP_SPRITES[k].src;
    CHIIKAWA_SLEEP_IMGS[k] = im;
  });
}
_preloadChiikawaSleepSprites();

// Map (nhân vật, biểu cảm) -> ĐÚNG 100% mặt gốc tách từ 11 ảnh nguồn của chính nhân vật đó!
function resolveChiikawaDecalKey(charId, expr) {
  if (expr === "blink") return null; // Chớp mắt 125ms dùng 2 nét cong cacao mảnh siêu mượt
  if (charId === "momonga") {
    // 100% biểu cảm mắt to long lanh cho Momonga (CHỈ nhắm mắt khi xoa đầu hoặc ngủ đêm!)
    if (expr === "normal" || expr === "read" || expr === "chew") return "mm_normal";
    if (expr === "tantrum") return "mm_tantrum";
    if (expr === "wail" || expr === "cry" || expr === "scared") return "mm_wail";
    if (expr === "happy" || expr === "dance" || expr === "bigLaugh") return "mm_happy";
    if (expr === "joy") return "mm_joy";
    if (expr === "love") return "mm_love";
    if (expr === "sparkle") return "mm_sparkle";
    if (expr === "cuteBeg") return "mm_cuteBeg";
    if (expr === "proud" || expr === "pout" || expr === "frugal" || expr === "strain" || expr === "grimace") return "mm_proud";
    if (expr === "cozy") return "mm_cozy";
    if (expr === "smug" || expr === "crownSmug") return "mm_smug";
    if (expr === "blep" || expr === "cheeky") return "mm_cheeky";
    if (expr === "gasp" || expr === "curious" || expr === "question") return "mm_gasp";
    if (expr === "pet") return "mm_pet";
    if (expr === "tired" || expr === "sleep" || expr === "sleepy") return "mm_sleepy";
    return "mm_normal";
  }
  if (charId === "usagi") {
    // USAGI LUÔN MỞ MẮT TRÒN TỈNH BƠ — dùng 100% mặt gốc IMG_8297 / IMG_8298!
    if (expr === "normal" || expr === "read" || expr === "chew") return "us_normal";
    if (expr === "usagiGrin" || expr === "dance" || expr === "sparkle") return "us_yaha";
    if (expr === "happyOpen" || expr === "happy" || expr === "love" || expr === "pet") return "us_happyOpen";
    if (expr === "smug" || expr === "crownSmug" || expr === "blep" || expr === "whistle") return "us_smug";
    if (expr === "gasp" || expr === "curious" || expr === "question" || expr === "o") return "us_o";
    if (expr === "cry" || expr === "wail") return "us_cry";
    if (expr === "strain" || expr === "scared" || expr === "pout" || expr === "frugal" || expr === "grimace") return "us_strain";
    return "us_normal";
  }
  if (charId === "hachiware") {
    if (expr === "sadWet") return "hw_sadWet";
    if (expr === "normal" || expr === "read" || expr === "chew") return "hw_normal";
    if (expr === "nightDoze") return "hw_nightDoze";
    if (expr === "sleepyPajama" || expr === "tired" || expr === "sleep") return "hw_sleepyPajama";
    if (expr === "bigLaugh" || expr === "happy" || expr === "dance" || expr === "love") return "hw_bigLaugh";
    if (expr === "gentleSmile" || expr === "pet" || expr === "softSmile") return "hw_gentleSmile";
    if (expr === "openCheer" || expr === "sparkle" || expr === "brave" || expr === "brightSmile") return "hw_openCheer";
    if (expr === "joyTongue") return "hw_joyTongue";
    if (expr === "lickFocus" || expr === "focusBlep") return "hw_lickFocus";
    if (expr === "shy" || expr === "blep" || expr === "question") return "hw_shy";
    if (expr === "strainShout" || expr === "strain") return "hw_strainShout";
    if (expr === "hairball") return "hw_hairball";
    if (expr === "sweatNervous" || expr === "cry" || expr === "scared" || expr === "pout" || expr === "frugal") return "hw_sweatNervous";
    return "hw_normal";
  }
  // CHIIKAWA ONLY (12 mặt gốc từ ảnh nguồn + bổ sung loạt biểu cảm vector sắc nét: blep, chew, shy, gasp, sparkle, read, question, pout!)
  if (expr === "blep" || expr === "chew" || expr === "shy" || expr === "gasp" || expr === "sparkle" || expr === "read" || expr === "question" || expr === "pout") return null;
  if (expr === "normal") return "ck_normal";
  if (expr === "cry") return "ck_cry";
  if (expr === "waterfall") return "ck_waterfall";
  if (expr === "teary" || expr === "frugal") return "ck_teary";
  if (expr === "scared") return "ck_scared";
  if (expr === "grimace" || expr === "strain") return "ck_grimace";
  if (expr === "brave") return "ck_brave";
  if (expr === "happy" || expr === "dance") return "ck_happy";
  if (expr === "pet" || expr === "sleep" || expr === "tired") return "ck_pet";
  if (expr === "love") return "ck_love";
  if (expr === "softSmile") return "ck_softSmile";
  if (expr === "brightSmile") return "ck_brightSmile";
  return "ck_normal";
}

function drawChiikawaFaceDecal(ctx, charId, expr, dx, dy, dw, dh, clk = 0, shiftX = 0, shiftY = 0) {
  const dKey = resolveChiikawaDecalKey(charId, expr);
  if (!dKey) return false;
  const dm = CHIIKAWA_FACE_DECALS[dKey];
  const img = CHIIKAWA_DECAL_IMGS[dKey];
  if (!dm || !img || !img.complete || !img.naturalWidth) return false;
  const drawW = dw * dm.wN;
  const drawH = dh * dm.hN;
  const jX = (expr === "cry" || expr === "waterfall" || expr === "scared" || expr === "tantrum" || expr === "wail") ? Math.sin(clk * 42) * 0.24 : 0;
  const jY = (expr === "cry" || expr === "waterfall" || expr === "scared" || expr === "tantrum" || expr === "wail") ? Math.cos(clk * 36) * 0.18 : 0;
  const px = dx + shiftX + dw * dm.oxN + jX;
  const py = dy + shiftY + dh * dm.oyN + jY;
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, px, py, drawW, drawH);

  // Đội mũ ngủ gốc cắt từ ảnh nguồn (Hachiware mũ sọc xanh cục bông trắng · Momonga mũ hồng!)
  if (charId === "hachiware" && (expr === "sleepyPajama" || expr === "tired" || expr === "sleep")) {
    const cm = CHIIKAWA_FACE_DECALS.hw_sleepCap;
    const cim = CHIIKAWA_DECAL_IMGS.hw_sleepCap;
    if (cm && cim && cim.complete && cim.naturalWidth) {
      ctx.drawImage(cim, dx + dw * cm.oxN, dy + dh * cm.oyN, dw * cm.wN, dh * cm.hN);
    }
  } else if (charId === "momonga" && (expr === "sleepy" || expr === "tired" || expr === "sleep")) {
    const cm = CHIIKAWA_FACE_DECALS.mm_sleepCap;
    const cim = CHIIKAWA_DECAL_IMGS.mm_sleepCap;
    if (cm && cim && cim.complete && cim.naturalWidth) {
      ctx.drawImage(cim, dx + dw * cm.oxN, dy + dh * cm.oyN, dw * cm.wN, dh * cm.hN);
    }
  }

  if ((expr === "sparkle" || expr === "cuteBeg" || expr === "joy") && typeof drawNoriSparkle === "function") {
    drawNoriSparkle(ctx, dx + dw * 0.08, dy + dh * 0.34, 1.9, 0.88);
    drawNoriSparkle(ctx, dx + dw * 0.90, dy + dh * 0.28, 1.6, 0.85);
  }
  if ((expr === "sleep") && (charId === "chiikawa" || charId === "momonga")) {
    const bubR = 1.2 + (Math.sin(clk * 2.4) * 0.5 + 0.5) * 1.1;
    ctx.fillStyle = "rgba(182, 232, 255, 0.60)";
    ctx.strokeStyle = "#5D4844";
    ctx.lineWidth = 0.60;
    ctx.beginPath();
    ctx.arc(dx + dw * 0.52, dy + dh * 0.66, bubR, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  }
  ctx.restore();
  return true;
}

// ============================================================================
// HỆ THỐNG BIỂU CẢM VECTOR RETINA ĐỒNG BỘ 100% NÉT VẼ IMG_8283 (v126)
// - Gỡ bỏ toàn bộ 35 decal JPEG cũ bị lem nền trắng / lệch nét / trễ miệng xuống chân!
// - Vẽ vector sắc nét đúng màu mực #5B4039 & độ mảnh 0.88px khớp tuyệt đối thân IMG_8283
// - Tách riêng 100% bộ biểu cảm của từng con (Chiikawa / Hachiware / Usagi / Momonga)
// - Bổ sung đầy đủ biểu cảm mới: Hachiware buồn ngủ mũ sọc xanh, gồng hét, ọe cục lông;
//   Usagi huýt sáo chu mỏ, khóc ngang; Momonga ngái ngủ chảy dãi đội mũ hồng!
// ============================================================================
function drawChiikawaSpriteExpr(ctx, key, meta, dx, dy, dw, dh, opts = {}) {
  const expr = opts.expr || "normal";
  const clk = opts.clock ?? (typeof nori !== "undefined" ? nori.clock : 0);
  const yawnOpen = opts.yawnOpen ?? 0;
  const dizzyShake = Boolean(opts.dizzyShake);
  const sweatSide = opts.sweatSide ?? -1;

  const u = (opts.targetBodyW ?? 34.5) / 34.5;
  const ink = "#5B4039";
  const pink = "#F596A8";
  const blush = "#FFABB9";
  const tearFill = "#B8E8FF";

  const lx = dx + meta.eyeLx * dw;
  const rx = dx + meta.eyeRx * dw;
  const ey = dy + meta.eyeY * dh;
  const eRx = meta.eyeRxN * dw;
  const eRy = meta.eyeRyN * dh;
  const by = dy + meta.browY * dh;
  const mx = dx + meta.mouthX * dw;
  const my = dy + meta.mouthY * dh;
  const cy = dy + meta.chinY * dh;
  const isMomo = key === "momonga";
  const isUsagi = key === "usagi";
  const isHachi = key === "hachiware";
  const isCk = key === "chiikawa";

  const lwMain = 0.88 * u;
  const lwBrow = 0.74 * u;
  const lwThin = 0.62 * u;

  ctx.save();
  ctx.strokeStyle = ink;
  ctx.fillStyle = ink;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  const gazeX = Math.max(-1, Math.min(1, Number(opts.gazeDir) || 0));
  const gazeY = Math.max(-1, Math.min(1, Number(opts.gazeY) || 0));

  // Helper 1A: Đôi mắt tròn long lanh chuẩn IMG_8283 (có phản chiếu bầu trên & nét sáng cong dưới + liếc mắt mượt!)
  const drawNaganoEye = (ex, eyeYPos, rxSc = 1, rySc = 1, watery = false) => {
    const rX = eRx * rxSc;
    const rY = eRy * rySc;
    const hiX = gazeX * rX * 0.24;
    const hiY = gazeY * rY * 0.14;
    ctx.save();
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.ellipse(ex, eyeYPos, rX, rY, 0, 0, Math.PI * 2);
    ctx.fill();

    // Đốm sáng trắng tròn lớn nửa trên chuẩn IMG_8283
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.ellipse(ex + hiX - rX * 0.04, eyeYPos - rY * 0.24 + hiY, rX * 0.52, rY * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();

    if (watery) {
      // Mắt rưng rưng: thêm 2 đốm sáng lấp lánh dưới mí
      ctx.beginPath();
      ctx.ellipse(ex - rX * 0.22, eyeYPos + rY * 0.36, rX * 0.26, rY * 0.20, 0, 0, Math.PI * 2);
      ctx.ellipse(ex + rX * 0.26, eyeYPos + rY * 0.34, rX * 0.18, rY * 0.16, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (!isUsagi) {
      // Vệt sáng cong mảnh nửa dưới chuẩn mắt Chiikawa & Hachiware trên IMG_8283
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = Math.max(0.45, 0.48 * u);
      ctx.beginPath();
      ctx.arc(ex + hiX * 0.5, eyeYPos + rY * 0.08 + hiY * 0.4, rX * 0.56, 0.22 * Math.PI, 0.78 * Math.PI);
      ctx.stroke();
    }
    ctx.restore();
  };

  // Helper 1B: Đôi mắt bầu nửa mí đặc trưng 100% Momonga trên ảnh gốc IMG_8283!
  const drawMomongaHalfEye = (ex, eyeYPos, lidDrop = 0, watery = false) => {
    const rX = eRx * 0.98;
    const rY = eRy * 0.86;
    const hiX = gazeX * rX * 0.20;
    const lidY = eyeYPos - rY * (0.20 - lidDrop * 0.32);
    ctx.save();
    // Khối tròng mắt nâu cacao dưới mí ngang
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.ellipse(ex, eyeYPos + rY * 0.08, rX, rY * 0.84, 0, 0, Math.PI * 2);
    ctx.fill();
    // Vùng trắng bầu sáng giữa mắt (đúng mắt đặc trưng Momonga IMG_8283!)
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.ellipse(ex + hiX, eyeYPos + rY * 0.06, rX * 0.62, rY * 0.46, 0, 0, Math.PI * 2);
    ctx.fill();
    if (watery) {
      ctx.fillStyle = tearFill;
      ctx.beginPath();
      ctx.ellipse(ex, eyeYPos + rY * 0.36, rX * 0.55, rY * 0.22, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Che nửa trên mắt bằng màu lông trắng để tạo mí mắt thẳng ngang kiêu kỳ!
    ctx.fillStyle = meta.fur || "#FCFCFC";
    ctx.fillRect(ex - rX * 1.15, eyeYPos - rY * 1.12, rX * 2.30, (lidY - (eyeYPos - rY * 1.12)));
    // Nét mí trên cong nhẹ đậm màu cacao
    ctx.strokeStyle = ink;
    ctx.lineWidth = lwMain * 1.06;
    ctx.beginPath();
    ctx.moveTo(ex - rX * 1.04, lidY + 0.12 * u);
    ctx.quadraticCurveTo(ex, lidY - 0.34 * u, ex + rX * 1.04, lidY + 0.12 * u);
    ctx.stroke();
    ctx.restore();
  };

  const drawCharDefaultEyes = (rxSc = 1, rySc = 1, watery = false) => {
    if (isMomo) {
      drawMomongaHalfEye(lx, ey, 0, watery);
      drawMomongaHalfEye(rx, ey, 0, watery);
    } else {
      drawNaganoEye(lx, ey, rxSc, rySc, watery);
      drawNaganoEye(rx, ey, rxSc, rySc, watery);
    }
  };

  // Helper 2: Lông mày mặc định đúng từng con trên ảnh gốc IMG_8283
  const drawDefaultBrows = (yOff = 0) => {
    ctx.save();
    ctx.strokeStyle = ink;
    ctx.lineWidth = lwBrow;
    ctx.lineCap = "round";
    if (isUsagi) {
      // Lông mày cong dài gốc của Usagi đã nằm sẵn sắc nét trên usagi_blank!
      ctx.restore();
      return;
    } else if (isMomo) {
      ctx.beginPath();
      ctx.moveTo(lx + eRx * 0.68, by + yOff);
      ctx.lineTo(lx + eRx * 1.12, by + 0.62 * u + yOff);
      ctx.moveTo(rx - eRx * 0.68, by + yOff);
      ctx.lineTo(rx - eRx * 1.12, by + 0.62 * u + yOff);
      ctx.stroke();
    } else if (isHachi) {
      ctx.beginPath();
      ctx.moveTo(lx - 0.56 * u, by + yOff);
      ctx.lineTo(lx + 0.56 * u, by + yOff);
      ctx.moveTo(rx - 0.56 * u, by + yOff);
      ctx.lineTo(rx + 0.56 * u, by + yOff);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(lx - 1.25 * u, by + 0.25 * u + yOff);
      ctx.quadraticCurveTo(lx, by - 0.30 * u + yOff, lx + 1.15 * u, by + 0.08 * u + yOff);
      ctx.moveTo(rx + 1.25 * u, by + 0.25 * u + yOff);
      ctx.quadraticCurveTo(rx, by - 0.30 * u + yOff, rx - 1.15 * u, by + 0.08 * u + yOff);
      ctx.stroke();
    }
    ctx.restore();
  };

  // Helper 3: Lông mày sóng lo lắng (~ ~) + 2 vạch nhíu (||)
  const drawNaganoWavyBrows = (withStressTicks = true) => {
    const wy = isUsagi ? ey - eRy * 1.85 : isMomo ? by - 0.35 * u : by + 0.08 * u;
    ctx.save();
    ctx.strokeStyle = ink;
    ctx.lineWidth = lwBrow;
    ctx.beginPath();
    ctx.moveTo(lx - 1.35 * u, wy + 0.32 * u);
    ctx.bezierCurveTo(lx - 0.62 * u, wy - 0.58 * u, lx + 0.32 * u, wy + 0.48 * u, lx + 1.18 * u, wy - 0.34 * u);
    ctx.moveTo(rx + 1.35 * u, wy + 0.32 * u);
    ctx.bezierCurveTo(rx + 0.62 * u, wy - 0.58 * u, rx - 0.32 * u, wy + 0.48 * u, rx - 1.18 * u, wy - 0.34 * u);
    ctx.stroke();
    if (withStressTicks && !isMomo) {
      ctx.lineWidth = lwThin;
      ctx.beginPath();
      ctx.moveTo(mx - 0.52 * u, wy - 0.22 * u);
      ctx.lineTo(mx - 0.42 * u, wy + 0.48 * u);
      ctx.moveTo(mx + 0.52 * u, wy - 0.22 * u);
      ctx.lineTo(mx + 0.42 * u, wy + 0.48 * u);
      ctx.stroke();
    }
    ctx.restore();
  };

  // Helper 4: Lông mày thẳng xếch quyết tâm / gồng sức (\ /) + vạch nhíu (||)
  const drawNaganoFirmBrows = (withTicks = false) => {
    const fy = isUsagi ? ey - eRy * 1.72 : by + 0.12 * u;
    ctx.save();
    ctx.strokeStyle = ink;
    ctx.lineWidth = lwBrow;
    ctx.beginPath();
    ctx.moveTo(lx - 1.22 * u, fy - 0.38 * u);
    ctx.lineTo(lx + 1.08 * u, fy + 0.32 * u);
    ctx.moveTo(rx + 1.22 * u, fy - 0.38 * u);
    ctx.lineTo(rx - 1.08 * u, fy + 0.32 * u);
    ctx.stroke();
    if (withTicks && !isMomo) {
      ctx.lineWidth = lwThin;
      ctx.beginPath();
      ctx.moveTo(mx - 0.48 * u, fy - 0.22 * u);
      ctx.lineTo(mx - 0.42 * u, fy + 0.44 * u);
      ctx.moveTo(mx + 0.48 * u, fy - 0.22 * u);
      ctx.lineTo(mx + 0.42 * u, fy + 0.44 * u);
      ctx.stroke();
    }
    ctx.restore();
  };

  // Helper 5: Mắt cười cong nông thanh thoát đúng nét IMG_8283 + tùy chọn giọt lệ hạnh phúc!
  const drawNaganoSmileEyes = (withHappyTear = false, curveH = 0.34) => {
    ctx.save();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.92 * u;
    [lx, rx].forEach((ex, idx) => {
      const s = idx === 0 ? -1 : 1;
      ctx.beginPath();
      ctx.moveTo(ex - eRx * 0.84, ey + eRy * 0.10);
      ctx.quadraticCurveTo(ex, ey - eRy * curveH, ex + eRx * 0.84, ey + eRy * 0.10);
      ctx.stroke();
      if (withHappyTear) {
        const tx = ex + s * eRx * 0.56;
        ctx.fillStyle = tearFill;
        ctx.lineWidth = 0.66 * u;
        ctx.beginPath();
        ctx.moveTo(tx - 0.48 * u, ey + eRy * 0.10);
        ctx.quadraticCurveTo(tx, ey + eRy * 1.08, tx + 0.48 * u, ey + eRy * 0.10);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.lineWidth = 0.92 * u;
      }
    });
    ctx.restore();
  };

  // Helper 6: Bộ miệng gọn gàng đúng tỷ lệ IMG_8283 (tuyệt đối không trễ xuống chân!)
  const drawNaganoMouth = (mType = "w", yOff = 0) => {
    const mY = my + yOff;
    const sp = (isUsagi ? 1.85 : 2.02) * u;
    ctx.save();
    ctx.strokeStyle = ink;
    ctx.fillStyle = pink;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = lwMain;

    if (mType === "openSmile" || mType === "bigOpen") {
      const depth = mType === "bigOpen" ? 2.45 : 1.98;
      const mw = (mType === "bigOpen" ? 1.96 : 1.78) * u;
      ctx.beginPath();
      ctx.moveTo(mx - mw * 0.62, mY + 0.06 * u);
      ctx.bezierCurveTo(mx - mw * 0.56, mY + depth * u, mx + mw * 0.56, mY + depth * u, mx + mw * 0.62, mY + 0.06 * u);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Môi trên chữ ω gọn
      ctx.beginPath();
      ctx.moveTo(mx - mw, mY - 0.12 * u);
      ctx.quadraticCurveTo(mx - mw * 0.52, mY + 0.80 * u, mx, mY - 0.22 * u);
      ctx.quadraticCurveTo(mx + mw * 0.52, mY + 0.80 * u, mx + mw, mY - 0.12 * u);
      ctx.stroke();
      ctx.lineWidth = lwThin;
      ctx.beginPath();
      ctx.moveTo(mx - 0.56 * u, mY + (depth + 0.44) * u);
      ctx.quadraticCurveTo(mx, mY + (depth + 0.72) * u, mx + 0.56 * u, mY + (depth + 0.44) * u);
      ctx.stroke();
    } else if (mType === "lick") {
      // Miệng ω + chiếc lưỡi hồng xinh ló ra góc phải (Hachiware tập trung / Momonga lém lỉnh!)
      ctx.beginPath();
      ctx.moveTo(mx - sp, mY - 0.10 * u);
      ctx.quadraticCurveTo(mx - sp * 0.52, mY + 0.88 * u, mx, mY - 0.20 * u);
      ctx.quadraticCurveTo(mx + sp * 0.52, mY + 0.88 * u, mx + sp, mY - 0.10 * u);
      ctx.stroke();
      ctx.fillStyle = pink;
      ctx.lineWidth = lwBrow;
      ctx.beginPath();
      ctx.ellipse(mx + sp * 0.58, mY + 0.68 * u, 0.92 * u, 0.72 * u, 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (mType === "joyTongue") {
      // Miệng mở cười tròn nhỏ với lưỡi hồng dễ thương (IMG_8294 góc dưới phải)
      const mw = 1.68 * u;
      ctx.fillStyle = pink;
      ctx.beginPath();
      ctx.ellipse(mx, mY + 1.05 * u, mw * 0.68, 1.15 * u, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(mx - mw, mY - 0.08 * u);
      ctx.quadraticCurveTo(mx - mw * 0.5, mY + 0.72 * u, mx, mY - 0.18 * u);
      ctx.quadraticCurveTo(mx + mw * 0.5, mY + 0.72 * u, mx + mw, mY - 0.08 * u);
      ctx.stroke();
    } else if (mType === "wailBox") {
      // Miệng vuông run khóc/gồng hét gọn gàng đúng chuẩn IMG_8289 & IMG_8288
      const bw = 1.78 * u;
      ctx.fillStyle = "#FFF7F8";
      ctx.beginPath();
      ctx.moveTo(mx - bw * 0.68, mY - 0.02 * u);
      ctx.lineTo(mx - bw * 0.78, mY + 1.62 * u);
      ctx.quadraticCurveTo(mx, mY + 1.92 * u, mx + bw * 0.78, mY + 1.62 * u);
      ctx.lineTo(mx + bw * 0.68, mY - 0.02 * u);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(mx - bw, mY - 0.10 * u);
      ctx.quadraticCurveTo(mx - bw * 0.52, mY + 0.68 * u, mx, mY - 0.30 * u);
      ctx.quadraticCurveTo(mx + bw * 0.52, mY + 0.68 * u, mx + bw, mY - 0.10 * u);
      ctx.stroke();
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.arc(mx - 0.44 * u, mY + 2.38 * u, 0.30 * u, 0, Math.PI * 2);
      ctx.arc(mx + 0.44 * u, mY + 2.38 * u, 0.30 * u, 0, Math.PI * 2);
      ctx.fill();
    } else if (mType === "clenchW") {
      const cw = 2.05 * u;
      ctx.beginPath();
      ctx.moveTo(mx - cw, mY + 0.46 * u);
      ctx.quadraticCurveTo(mx - cw * 0.60, mY + 0.88 * u, mx - cw * 0.32, mY + 0.28 * u);
      ctx.quadraticCurveTo(mx, mY - 0.30 * u, mx + cw * 0.32, mY + 0.28 * u);
      ctx.quadraticCurveTo(mx + cw * 0.60, mY + 0.88 * u, mx + cw, mY + 0.46 * u);
      ctx.stroke();
      ctx.lineWidth = lwThin;
      ctx.beginPath();
      ctx.moveTo(mx - 0.55 * u, cy + yOff);
      ctx.quadraticCurveTo(mx, cy + 0.26 * u + yOff, mx + 0.55 * u, cy + yOff);
      ctx.stroke();
    } else if (mType === "smirk") {
      // Miệng cười mỉm cong khóe láo kiểu Usagi (IMG_8297 trên trái)
      ctx.beginPath();
      ctx.moveTo(mx - sp, mY - 0.12 * u);
      ctx.quadraticCurveTo(mx - sp * 0.52, mY + 0.86 * u, mx, mY - 0.20 * u);
      ctx.quadraticCurveTo(mx + sp * 0.52, mY + 0.86 * u, mx + sp, mY - 0.12 * u);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(mx + 0.26 * u, mY + 0.78 * u, 0.56 * u, -0.25 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    } else if (mType === "whistle") {
      // Mỏ chu số 3 huýt sáo kiểu Usagi (IMG_8297 dưới phải)
      ctx.beginPath();
      ctx.arc(mx, mY + 0.15 * u, 0.68 * u, -0.65 * Math.PI, 0.55 * Math.PI);
      ctx.arc(mx, mY + 1.25 * u, 0.68 * u, -0.55 * Math.PI, 0.75 * Math.PI);
      ctx.stroke();
    } else if (mType === "o") {
      ctx.beginPath();
      ctx.ellipse(mx, mY + 0.52 * u, 0.96 * u, 1.18 * u, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (mType === "yawn") {
      const yr = 0.66 + yawnOpen * 0.78;
      ctx.beginPath();
      ctx.ellipse(mx, mY + 0.56 * u, (0.94 + yawnOpen * 0.44) * u, yr * 1.26 * u, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (mType === "frown") {
      const fw = 1.48 * u;
      ctx.beginPath();
      ctx.moveTo(mx - fw, mY + 0.66 * u);
      ctx.quadraticCurveTo(mx, mY - 0.16 * u, mx + fw, mY + 0.66 * u);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(mx - sp, mY - 0.10 * u);
      ctx.quadraticCurveTo(mx - sp * 0.52, mY + 0.90 * u, mx, mY - 0.20 * u);
      ctx.quadraticCurveTo(mx + sp * 0.52, mY + 0.90 * u, mx + sp, mY - 0.10 * u);
      ctx.stroke();
      if (mType !== "noChin") {
        ctx.lineWidth = lwThin;
        ctx.beginPath();
        ctx.moveTo(mx - 0.58 * u, cy + yOff);
        ctx.quadraticCurveTo(mx, cy + 0.28 * u + yOff, mx + 0.58 * u, cy + yOff);
        ctx.stroke();
      }
    }
    ctx.restore();
  };

  // Helper 7: Má hồng sống mũi /// siêu cưng của Hachiware (IMG_8293 dưới trái!)
  const drawNoseBlush = () => {
    const ny = ey + eRy * 0.12;
    ctx.save();
    ctx.fillStyle = blush;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.ellipse(mx, ny, 1.85 * u, 1.20 * u, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.globalAlpha = 0.82;
    ctx.lineWidth = 0.52 * u;
    [-0.68, 0, 0.68].forEach((ox) => {
      ctx.beginPath();
      ctx.moveTo(mx + ox * u + 0.18 * u, ny - 0.48 * u);
      ctx.lineTo(mx + ox * u - 0.18 * u, ny + 0.46 * u);
      ctx.stroke();
    });
    ctx.restore();
  };

  // Helper 8: Nước mắt chuẩn Nagano (tỉ lệ gọn sạch bên trong mặt — không tràn quá chân!)
  const drawNaganoTearFountain = (mode = "splash") => {
    ctx.save();
    ctx.fillStyle = tearFill;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.66 * u;
    const pulse = Math.sin(clk * 14) * 0.18 * u;
    [lx, rx].forEach((ex, idx) => {
      const s = idx === 0 ? -1 : 1;
      if (mode === "splash") {
        ctx.beginPath();
        ctx.moveTo(ex + s * eRx * 0.42, ey + eRy * 0.28);
        ctx.quadraticCurveTo(ex + s * (eRx * 1.55 + pulse), ey + eRy * 0.22, ex + s * (eRx * 1.92 + pulse), ey + eRy * 1.25);
        ctx.quadraticCurveTo(ex + s * (eRx * 1.45 + pulse), ey + eRy * 1.58, ex + s * (eRx * 1.12 + pulse), ey + eRy * 1.02);
        ctx.quadraticCurveTo(ex + s * (eRx * 0.92 + pulse), ey + eRy * 1.65, ex + s * eRx * 0.62, ey + eRy * 1.18);
        ctx.quadraticCurveTo(ex + s * eRx * 0.30, ey + eRy * 0.72, ex + s * eRx * 0.42, ey + eRy * 0.28);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (mode === "puddle") {
        ctx.beginPath();
        ctx.moveTo(ex - eRx * 0.82, ey + eRy * 0.24);
        ctx.quadraticCurveTo(ex - eRx * 0.56, ey + eRy * 1.24 + pulse * 0.5, ex - eRx * 0.14, ey + eRy * 0.84);
        ctx.quadraticCurveTo(ex + eRx * 0.22, ey + eRy * 1.28 - pulse * 0.5, ex + eRx * 0.82, ey + eRy * 0.28);
        ctx.quadraticCurveTo(ex, ey + eRy * 0.58, ex - eRx * 0.82, ey + eRy * 0.24);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        // Thác nước mắt dọc gọn trong mặt (dừng trên mép chân!)
        const tx = ex + s * eRx * 0.30;
        ctx.beginPath();
        ctx.moveTo(tx - 0.46 * u, ey + eRy * 0.42);
        ctx.lineTo(tx - 0.60 * u, ey + eRy * 2.15 + pulse);
        ctx.quadraticCurveTo(tx, ey + eRy * 2.55 + pulse, tx + 0.60 * u, ey + eRy * 2.15 + pulse);
        ctx.lineTo(tx + 0.46 * u, ey + eRy * 0.42);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    });
    ctx.restore();
  };

  // Helper 9: Mũ ngủ pastel cực xinh đúng nhân vật (Hachiware mũ sọc xanh cục bông trắng chuẩn ảnh gửi! · Momonga mũ hồng · Usagi mũ vàng)
  const drawSleepCap = (capKind = "hachi") => {
    ctx.save();
    const capX = isMomo ? (dx + 0.44 * dw) : (dx + 0.50 * dw);
    const capY = isMomo ? (dy + 0.22 * dh) : isHachi ? (dy + 0.14 * dh) : isUsagi ? (dy + 0.31 * dh) : (dy + 0.10 * dh);
    ctx.translate(capX, capY);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = ink;
    ctx.lineWidth = lwMain * 0.96;

    if (capKind === "hachi") {
      // Mũ ngủ sọc xanh pastel cục bông trắng lắc nhẹ giữa 2 tai mèo xanh (y hệt ảnh Hachiware pajama!)
      const sway = Math.sin(clk * 2.6) * 0.05;
      ctx.rotate(sway);
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(-4.8 * u, 1.0 * u);
      ctx.bezierCurveTo(-4.4 * u, -4.4 * u, 2.2 * u, -5.2 * u, 4.4 * u, -1.2 * u);
      ctx.quadraticCurveTo(5.6 * u, 0.2 * u, 4.6 * u, 1.2 * u);
      ctx.quadraticCurveTo(0, 0.2 * u, -4.8 * u, 1.0 * u);
      ctx.closePath();
      ctx.fillStyle = "#D4F0F7";
      ctx.fill();
      ctx.clip();
      // Sọc dọc xanh mint pastel
      ctx.fillStyle = "#A9DFEC";
      for (let sx = -4.2; sx <= 4.2; sx += 2.2) {
        ctx.fillRect(sx * u, -5.5 * u, 1.05 * u, 7.5 * u);
      }
      ctx.restore();
      // Viền mũ
      ctx.beginPath();
      ctx.moveTo(-4.8 * u, 1.0 * u);
      ctx.bezierCurveTo(-4.4 * u, -4.4 * u, 2.2 * u, -5.2 * u, 4.4 * u, -1.2 * u);
      ctx.quadraticCurveTo(5.6 * u, 0.2 * u, 4.6 * u, 1.2 * u);
      ctx.quadraticCurveTo(0, 0.2 * u, -4.8 * u, 1.0 * u);
      ctx.closePath();
      ctx.stroke();
      // Cục bông tròn trắng ở đỉnh chóp mũ rủ sang phải
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.arc(4.8 * u, -0.2 * u, 1.45 * u, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      const capCol = capKind === "usagi" ? "#F7D97E" : "#F8B8C8";
      ctx.rotate(-0.14 + Math.sin(clk * 2.2) * 0.04);
      ctx.fillStyle = capCol;
      ctx.beginPath();
      ctx.moveTo(-4.2 * u, 0.8 * u);
      ctx.quadraticCurveTo(-0.5 * u, -5.2 * u, 5.4 * u, -2.2 * u);
      ctx.quadraticCurveTo(2.4 * u, -0.2 * u, 3.8 * u, 1.0 * u);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.arc(5.6 * u, -2.1 * u, 1.35 * u, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  };

  // Helper 10: Giọt mồ hôi xanh nhỏ gọn
  const drawSweatDrop = (sx, sy, sc = 1) => {
    ctx.save();
    ctx.fillStyle = tearFill;
    ctx.strokeStyle = ink;
    ctx.lineWidth = lwThin;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 1.3 * u * sc);
    ctx.quadraticCurveTo(sx - 0.95 * u * sc, sy + 0.45 * u * sc, sx, sy + 1.05 * u * sc);
    ctx.quadraticCurveTo(sx + 0.95 * u * sc, sy + 0.45 * u * sc, sx, sy - 1.3 * u * sc);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };

  // ==========================================================================
  // RENDER TỪNG BIỂU CẢM CHUẨN TỪNG NHÂN VẬT
  // ==========================================================================

  if (expr === "blink" && !isUsagi) {
    drawDefaultBrows(0.22 * u);
    ctx.lineWidth = lwMain;
    [lx, rx].forEach((ex) => {
      ctx.beginPath();
      ctx.moveTo(ex - eRx * 0.82, ey + 0.06 * u);
      ctx.quadraticCurveTo(ex, ey + eRy * 0.34, ex + eRx * 0.82, ey + 0.06 * u);
      ctx.stroke();
    });
    drawNaganoMouth("w");
  } else if (expr === "sleepyPajama" || (isHachi && (expr === "tired" || expr === "sleep"))) {
    // BIỂU CẢM BUỒN NGỦ CHUẨN ẢNH HACHIWARE PAJAMA (mũ ngủ xanh sọc cục bông + mắt nhắm cong mềm + miệng cười hé ngái ngủ!)
    drawSleepCap("hachi");
    drawDefaultBrows(-0.18 * u);
    drawNaganoSmileEyes(false, 0.24);
    if (yawnOpen > 0.45) {
      drawNaganoMouth("yawn");
    } else {
      drawNaganoMouth("openSmile");
    }
  } else if (isMomo && (expr === "sleepy" || expr === "tired" || expr === "sleep")) {
    // MOMONGA NGÁI NGỦ ĐỘI MŨ HỒNG CHẢY DÃI (IMG_8292 hàng 5 cột 4!)
    drawSleepCap("momonga");
    drawDefaultBrows(0.20 * u);
    if (expr === "sleep") {
      ctx.lineWidth = lwMain;
      [lx, rx].forEach((ex) => {
        ctx.beginPath();
        ctx.moveTo(ex - eRx * 0.82, ey + 0.12 * u);
        ctx.quadraticCurveTo(ex, ey + eRy * 0.44, ex + eRx * 0.82, ey + 0.12 * u);
        ctx.stroke();
      });
    } else {
      drawMomongaHalfEye(lx, ey, 0.45, false);
      drawMomongaHalfEye(rx, ey, 0.45, false);
    }
    drawNaganoMouth("w", 0.12 * u);
    // Giọt dãi nhỏ long lanh ở khóe miệng (IMG_8292!)
    const drY = my + 1.05 * u + Math.sin(clk * 3.2) * 0.22 * u;
    drawSweatDrop(mx + 1.15 * u, drY, 0.72);
  } else if (expr === "sleep") {
    drawSleepCap(isUsagi ? "usagi" : "chiikawa");
    drawDefaultBrows(0.28 * u);
    ctx.lineWidth = lwMain;
    [lx, rx].forEach((ex) => {
      ctx.beginPath();
      ctx.moveTo(ex - eRx * 0.82, ey + 0.10 * u);
      ctx.quadraticCurveTo(ex, ey + eRy * 0.48, ex + eRx * 0.82, ey + 0.10 * u);
      ctx.stroke();
    });
    drawNaganoMouth("w", 0.16 * u);
    const bubR = (1.15 + (Math.sin(clk * 2.4) * 0.5 + 0.5) * 1.15) * u;
    ctx.fillStyle = "rgba(184, 232, 255, 0.62)";
    ctx.strokeStyle = ink;
    ctx.lineWidth = lwThin;
    ctx.beginPath();
    ctx.arc(mx + 2.1 * u, my + 0.30 * u, bubR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (expr === "pet" || expr === "cozy") {
    if (isUsagi) {
      drawDefaultBrows();
      drawNaganoEye(lx, ey, 1.0, 1.0, false);
      drawNaganoEye(rx, ey, 1.0, 1.0, false);
      drawNaganoMouth("smirk");
    } else {
      drawDefaultBrows(-0.18 * u);
      drawNaganoSmileEyes(false, 0.26);
      drawNaganoMouth("w");
    }
  } else if (expr === "softSmile" || expr === "gentleSmile") {
    // Cười mỉm dịu mắt cong nông (IMG_8289 hàng 4 phải / IMG_8293 trên trái)
    drawDefaultBrows(-0.22 * u);
    drawNaganoSmileEyes(false, 0.24);
    drawNaganoMouth(isHachi ? "openSmile" : "w");
  } else if (expr === "brightSmile" || expr === "openCheer") {
    // Mắt tròn sáng long lanh + cười hé hồng tươi (IMG_8287 trên phải / IMG_8293 dưới phải)
    drawDefaultBrows(-0.22 * u);
    drawCharDefaultEyes(1.02, 1.04, false);
    drawNaganoMouth("openSmile");
  } else if (expr === "happy" || expr === "dance" || expr === "bigLaugh" || expr === "joy" || expr === "happyOpen") {
    if (isUsagi) {
      drawDefaultBrows(-0.18 * u);
      drawNaganoEye(lx, ey, 1.0, 1.0, false);
      drawNaganoEye(rx, ey, 1.0, 1.0, false);
      drawNaganoMouth("openSmile");
    } else {
      drawDefaultBrows(-0.26 * u);
      drawNaganoSmileEyes(false, 0.36);
      drawNaganoMouth(expr === "bigLaugh" ? "bigOpen" : "openSmile");
    }
  } else if (expr === "joyTongue") {
    // Hachiware chạy hớn hở thè lưỡi (IMG_8294 dưới phải!)
    drawDefaultBrows(-0.22 * u);
    drawCharDefaultEyes(1.02, 1.02, false);
    drawNaganoMouth("joyTongue");
  } else if (expr === "love") {
    if (isUsagi) {
      drawDefaultBrows(-0.18 * u);
      drawNaganoEye(lx, ey, 1.02, 1.02, false);
      drawNaganoEye(rx, ey, 1.02, 1.02, false);
      drawNaganoMouth("openSmile");
    } else {
      // Cười rưng rưng hạnh phúc chuẩn IMG_8287 dưới phải!
      drawDefaultBrows(-0.22 * u);
      drawNaganoSmileEyes(isCk, 0.36);
      drawNaganoMouth("openSmile");
    }
  } else if (expr === "cry" || expr === "wail") {
    if (isMomo) {
      // Momonga khóc òa ăn vạ mắt bầu dẹt đẫm nước mắt (IMG_8292!)
      drawNaganoWavyBrows(false);
      [lx, rx].forEach((ex, idx) => {
        const s = idx === 0 ? -1 : 1;
        ctx.fillStyle = "#FFFFFF";
        ctx.strokeStyle = ink;
        ctx.lineWidth = lwMain;
        ctx.beginPath();
        ctx.ellipse(ex, ey + 0.12 * u, eRx * 0.96, eRy * 0.62, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = ink;
        ctx.beginPath();
        ctx.ellipse(ex, ey + 0.02 * u, eRx * 0.50, eRy * 0.34, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = tearFill;
        ctx.lineWidth = lwThin;
        ctx.beginPath();
        ctx.moveTo(ex + s * eRx * 0.32, ey + eRy * 0.48);
        ctx.quadraticCurveTo(ex + s * eRx * 0.58, ey + eRy * 1.32, ex + s * eRx * 0.18, ey + eRy * 1.44);
        ctx.quadraticCurveTo(ex - s * eRx * 0.12, ey + eRy * 1.26, ex + s * eRx * 0.04, ey + eRy * 0.50);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      });
      drawNaganoMouth("wailBox");
    } else if (isUsagi) {
      // Usagi khóc nhòe 2 tia nước mắt nhỏ gọn (IMG_8298 hàng 2 cột 4)
      drawNaganoWavyBrows(false);
      drawNaganoEye(lx, ey, 1.0, 1.0, true);
      drawNaganoEye(rx, ey, 1.0, 1.0, true);
      drawNaganoTearFountain("splash");
      drawNaganoMouth("clenchW");
    } else {
      drawNaganoWavyBrows(true);
      drawNaganoEye(lx, ey, 1.0, 1.02, true);
      drawNaganoEye(rx, ey, 1.0, 1.02, true);
      drawNaganoTearFountain(isHachi ? "waterfall" : "splash");
      drawNaganoMouth("wailBox");
    }
  } else if (expr === "waterfall") {
    drawNaganoWavyBrows(false);
    drawNaganoSmileEyes(false, 0.20);
    drawNaganoTearFountain("waterfall");
    drawNaganoMouth("wailBox");
  } else if (expr === "scared") {
    drawNaganoWavyBrows(true);
    drawCharDefaultEyes(1.0, 1.02, true);
    drawNaganoTearFountain("puddle");
    drawNaganoMouth("wailBox");
  } else if (expr === "grimace" || expr === "frugal") {
    drawNaganoFirmBrows(true);
    drawCharDefaultEyes(1.0, 1.0, true);
    if (isCk) drawNaganoTearFountain("puddle");
    drawNaganoMouth("clenchW");
  } else if (expr === "strainShout") {
    // Hachiware gồng hét hết tiền (IMG_8288 hàng 2 cột 1: mày xếch + nhăn trán || + miệng vuông hét!)
    drawNaganoFirmBrows(true);
    drawNaganoEye(lx, ey, 0.96, 0.94, false);
    drawNaganoEye(rx, ey, 0.96, 0.94, false);
    drawNaganoMouth("wailBox");
  } else if (expr === "hairball") {
    // Hachiware ọe cục lông siêu hài (IMG_8288 hàng 2 cột 2!)
    drawDefaultBrows(0.15 * u);
    drawNaganoEye(lx, ey, 0.92, 0.90, false);
    drawNaganoEye(rx, ey, 0.92, 0.90, false);
    const hbY = my + 1.05 * u + Math.sin(clk * 12) * 0.20 * u;
    ctx.save();
    ctx.fillStyle = "#FFFDF8";
    ctx.strokeStyle = ink;
    ctx.lineWidth = lwBrow;
    ctx.beginPath();
    ctx.moveTo(mx - 1.2 * u, my + 0.1 * u);
    ctx.bezierCurveTo(mx - 3.0 * u, hbY + 0.6 * u, mx - 2.4 * u, hbY + 2.3 * u, mx - 0.8 * u, hbY + 2.1 * u);
    ctx.quadraticCurveTo(mx, hbY + 2.6 * u, mx + 0.9 * u, hbY + 2.1 * u);
    ctx.bezierCurveTo(mx + 2.4 * u, hbY + 2.3 * u, mx + 3.0 * u, hbY + 0.6 * u, mx + 1.2 * u, my + 0.1 * u);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (expr === "brave") {
    drawNaganoFirmBrows(false);
    drawCharDefaultEyes(1.02, 1.02, false);
    drawNaganoMouth("w");
  } else if (expr === "sparkle") {
    drawDefaultBrows(-0.22 * u);
    drawCharDefaultEyes(1.04, 1.04, false);
    drawNaganoMouth("openSmile");
    if (typeof drawNoriSparkle === "function") {
      drawNoriSparkle(ctx, dx + dw * 0.08, dy + dh * 0.34, 2.0 * u, 0.92);
      drawNoriSparkle(ctx, dx + dw * 0.92, dy + dh * 0.30, 1.7 * u, 0.88);
    }
  } else if (expr === "cuteBeg") {
    const softClosed = Math.sin(clk * 2.2) > 0.2;
    if (softClosed) {
      drawNaganoSmileEyes(false, 0.28);
    } else {
      drawNaganoEye(lx, ey, 1.02, 1.04, true);
      drawNaganoEye(rx, ey, 1.02, 1.04, true);
    }
    ctx.lineWidth = lwThin;
    ctx.beginPath();
    ctx.moveTo(lx - 0.9 * u, by - 0.1 * u);
    ctx.quadraticCurveTo(lx, by - 0.60 * u, lx + 0.9 * u, by - 0.12 * u);
    ctx.moveTo(rx - 0.9 * u, by - 0.12 * u);
    ctx.quadraticCurveTo(rx, by - 0.60 * u, rx + 0.9 * u, by - 0.1 * u);
    ctx.stroke();
    drawNaganoMouth("openSmile");
    if (typeof drawNoriSparkle === "function") {
      drawNoriSparkle(ctx, dx + dw * 0.06, dy + dh * 0.36, 1.9 * u, 0.90);
      drawNoriSparkle(ctx, dx + dw * 0.80, dy + dh * 0.24, 1.7 * u, 0.90);
    }
  } else if (expr === "tantrum") {
    drawNaganoFirmBrows(false);
    [lx, rx].forEach((ex, idx) => {
      const s = idx === 0 ? -1 : 1;
      ctx.fillStyle = "#FFFFFF";
      ctx.strokeStyle = ink;
      ctx.lineWidth = lwMain;
      ctx.beginPath();
      ctx.ellipse(ex, ey + 0.14 * u, eRx * 0.96, eRy * 0.60, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.ellipse(ex, ey + 0.04 * u, eRx * 0.50, eRy * 0.34, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = tearFill;
      ctx.lineWidth = lwThin;
      ctx.beginPath();
      ctx.moveTo(ex + s * eRx * 0.30, ey + eRy * 0.48);
      ctx.quadraticCurveTo(ex + s * eRx * 0.58, ey + eRy * 1.32, ex + s * eRx * 0.18, ey + eRy * 1.44);
      ctx.quadraticCurveTo(ex - s * eRx * 0.12, ey + eRy * 1.26, ex + s * eRx * 0.04, ey + eRy * 0.50);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });
    drawNaganoMouth("clenchW");
  } else if (expr === "pout") {
    if (isMomo) {
      drawDefaultBrows(0.18 * u);
      drawMomongaHalfEye(lx, ey, 0.35, false);
      drawMomongaHalfEye(rx, ey, 0.35, false);
      drawNaganoMouth("frown");
    } else {
      drawNaganoWavyBrows(false);
      drawCharDefaultEyes(1.0, 1.0, isCk);
      drawNaganoMouth("clenchW");
    }
  } else if (expr === "gasp" || expr === "o" || expr === "curious") {
    drawDefaultBrows(-0.30 * u);
    drawNaganoEye(lx, ey, 1.02, 1.04, false);
    drawNaganoEye(rx, ey, 1.02, 1.04, false);
    drawNaganoMouth("o");
  } else if (expr === "smug" || expr === "crownSmug") {
    drawDefaultBrows(-0.10 * u);
    drawCharDefaultEyes(1.0, 1.0, false);
    drawNaganoMouth("smirk");
  } else if (expr === "whistle") {
    // Usagi huýt sáo chu mỏ tỉnh bơ (IMG_8297 dưới phải!)
    drawDefaultBrows();
    drawNaganoEye(lx, ey, 1.0, 1.0, false);
    drawNaganoEye(rx, ey, 1.0, 1.0, false);
    drawNaganoMouth("whistle");
  } else if (expr === "lickFocus" || expr === "cheeky") {
    // Hachiware tập trung liếm mép (IMG_8294 trên phải) / Momonga tinh nghịch (IMG_8290)
    if (isHachi) drawNaganoFirmBrows(false);
    else drawDefaultBrows();
    drawCharDefaultEyes(1.0, 1.0, false);
    drawNaganoMouth("lick");
  } else if (expr === "sweatNervous") {
    // Hachiware hồi hộp toát mồ hôi liếm mép (IMG_8294 dưới trái!)
    drawNaganoWavyBrows(true);
    drawNaganoEye(lx, ey, 0.98, 0.98, false);
    drawNaganoEye(rx, ey, 0.98, 0.98, false);
    drawNaganoMouth("lick");
    const swOff = Math.sin(clk * 8) * 0.45 * u;
    drawSweatDrop(lx - eRx * 1.95, ey - eRy * 0.4 + swOff, 0.85);
    drawSweatDrop(rx + eRx * 1.65, ey - eRy * 1.15 - swOff, 0.78);
  } else if (expr === "shy" || expr === "focusBlep") {
    // Hachiware ngại ngùng má hồng sống mũi /// (IMG_8293 dưới trái!)
    drawDefaultBrows();
    drawNaganoEye(lx, ey, 1.0, 1.0, false);
    drawNaganoEye(rx, ey, 1.0, 1.0, false);
    drawNoseBlush();
    drawNaganoMouth("w");
  } else if (expr === "blep") {
    if (isUsagi) {
      drawDefaultBrows();
      drawNaganoEye(lx, ey, 1.0, 1.0, false);
      drawNaganoEye(rx, ey, 1.0, 1.0, false);
      drawNaganoMouth("smirk");
    } else if (isMomo) {
      drawDefaultBrows();
      drawMomongaHalfEye(lx, ey, 0.25, false);
      drawMomongaHalfEye(rx, ey, 0.25, false);
      drawNaganoMouth("lick");
    } else {
      drawDefaultBrows(-0.14 * u);
      ctx.lineWidth = lwMain;
      ctx.beginPath();
      ctx.moveTo(lx - eRx * 0.80, ey + eRy * 0.08);
      ctx.quadraticCurveTo(lx, ey - eRy * 0.32, lx + eRx * 0.80, ey + eRy * 0.08);
      ctx.stroke();
      drawNaganoEye(rx, ey, 1.0, 1.0, false);
      drawNaganoMouth("lick");
    }
  } else if (expr === "chew") {
    drawDefaultBrows(-0.08 * u);
    drawCharDefaultEyes(0.98, 0.98, false);
    const chBeat = Math.sin(clk * 13);
    const puff = 1 + Math.abs(chBeat) * 0.22;
    ctx.fillStyle = blush;
    ctx.globalAlpha = 0.68;
    ctx.beginPath();
    ctx.ellipse(lx - eRx * 1.18, ey + eRy * 1.18, 2.15 * u * puff, 1.25 * u * puff, 0, 0, Math.PI * 2);
    ctx.ellipse(rx + eRx * 1.18, ey + eRy * 1.18, 2.15 * u * puff, 1.25 * u * puff, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    drawNaganoMouth("w", chBeat * 0.42 * u);
  } else if (expr === "read") {
    drawDefaultBrows(0.22 * u);
    drawNaganoEye(lx, ey + 0.42 * u, 0.96, 0.92, false);
    drawNaganoEye(rx, ey + 0.42 * u, 0.96, 0.92, false);
    drawNaganoMouth("w", 0.18 * u);
  } else if (expr === "question") {
    drawDefaultBrows(-0.22 * u);
    drawCharDefaultEyes(1.0, 1.0, false);
    drawNaganoMouth("w");
  } else if (expr === "usagiGrin") {
    drawDefaultBrows(-0.18 * u);
    drawNaganoEye(lx, ey, 1.02, 1.02, false);
    drawNaganoEye(rx, ey, 1.02, 1.02, false);
    drawNaganoMouth("bigOpen");
  } else if (expr === "strain") {
    if (isUsagi) {
      drawNaganoFirmBrows(false);
      drawNaganoEye(lx, ey, 1.0, 1.0, false);
      drawNaganoEye(rx, ey, 1.0, 1.0, false);
      drawNaganoMouth("clenchW");
    } else {
      drawNaganoFirmBrows(false);
      ctx.lineWidth = lwMain;
      ctx.beginPath();
      ctx.moveTo(lx - eRx * 0.68, ey - eRy * 0.44);
      ctx.lineTo(lx + eRx * 0.48, ey);
      ctx.lineTo(lx - eRx * 0.68, ey + eRy * 0.44);
      ctx.moveTo(rx + eRx * 0.68, ey - eRy * 0.44);
      ctx.lineTo(rx - eRx * 0.48, ey);
      ctx.lineTo(rx + eRx * 0.68, ey + eRy * 0.44);
      ctx.stroke();
      drawNaganoMouth("clenchW");
    }
    const sx = sweatSide < 0 ? lx - eRx * 1.75 : rx + eRx * 1.75;
    const sy = ey - eRy * 1.05 + ((clk * 4.5) % 1.8) * u;
    drawSweatDrop(sx, sy, 0.90);
  } else if (expr === "tired") {
    drawNaganoWavyBrows(false);
    ctx.lineWidth = lwMain;
    [lx, rx].forEach((ex, idx) => {
      const s = idx === 0 ? -1 : 1;
      ctx.beginPath();
      ctx.moveTo(ex - eRx * 0.80, ey + 0.10 * u);
      ctx.quadraticCurveTo(ex, ey + eRy * 0.46, ex + eRx * 0.80, ey + 0.10 * u);
      ctx.stroke();
      if (yawnOpen > 0.35) {
        const tx = ex + s * eRx * 0.56;
        ctx.fillStyle = tearFill;
        ctx.lineWidth = lwThin;
        ctx.beginPath();
        ctx.moveTo(tx - 0.44 * u, ey + eRy * 0.22);
        ctx.quadraticCurveTo(tx, ey + eRy * 1.05, tx + 0.44 * u, ey + eRy * 0.22);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.lineWidth = lwMain;
      }
    });
    drawNaganoMouth("yawn");
  } else if (expr === "dizzy") {
    ctx.strokeStyle = ink;
    if (dizzyShake) {
      ctx.lineWidth = lwMain;
      ctx.beginPath();
      ctx.moveTo(lx - eRx * 0.68, ey - eRy * 0.44);
      ctx.lineTo(lx + eRx * 0.48, ey);
      ctx.lineTo(lx - eRx * 0.68, ey + eRy * 0.44);
      ctx.moveTo(rx + eRx * 0.68, ey - eRy * 0.44);
      ctx.lineTo(rx - eRx * 0.48, ey);
      ctx.lineTo(rx + eRx * 0.68, ey + eRy * 0.44);
      ctx.stroke();
    } else {
      const spinA = clk * 12;
      [lx, rx].forEach((ex, idx) => {
        ctx.save();
        ctx.translate(ex, ey);
        ctx.rotate(idx === 0 ? spinA : -spinA);
        ctx.lineWidth = lwBrow;
        ctx.beginPath();
        const maxR = Math.min(eRx, eRy) * 0.84;
        for (let a = 0; a <= Math.PI * 3.0; a += 0.36) {
          const rr = 0.18 * u + (a / (Math.PI * 3.0)) * maxR;
          const px = Math.cos(a) * rr;
          const py = Math.sin(a) * rr;
          if (a === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.restore();
      });
    }
    drawNaganoMouth("clenchW");
  } else {
    drawDefaultBrows();
    drawCharDefaultEyes(1.0, 1.0, false);
    drawNaganoMouth("w");
  }
  ctx.restore();
}

function drawChiikawaMochiUPaw(ctx, x0, y0, x1, y1, r, fur, ink, lw = 0.92, hasToe = false) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy);
  const ang = Math.atan2(dy, dx) - Math.PI * 0.5;
  ctx.save();
  ctx.translate(x0, y0);
  ctx.rotate(ang);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  ctx.fillStyle = fur;
  ctx.beginPath();
  ctx.moveTo(-r, -1.1);
  ctx.lineTo(-r, len);
  if (hasToe) {
    ctx.quadraticCurveTo(-r, len + r * 1.05, -r * 0.16, len + r * 0.92);
    ctx.quadraticCurveTo(0, len + r * 0.52, r * 0.16, len + r * 0.92);
    ctx.quadraticCurveTo(r, len + r * 1.05, r, len);
  } else {
    ctx.arc(0, len, r, Math.PI, 0, true);
  }
  ctx.lineTo(r, -1.1);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = ink;
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.moveTo(-r, 0);
  ctx.lineTo(-r, len);
  if (hasToe) {
    ctx.quadraticCurveTo(-r, len + r * 1.05, -r * 0.16, len + r * 0.92);
    ctx.quadraticCurveTo(0, len + r * 0.52, r * 0.16, len + r * 0.92);
    ctx.quadraticCurveTo(r, len + r * 1.05, r, len);
  } else {
    ctx.arc(0, len, r, Math.PI, 0, true);
  }
  ctx.lineTo(r, 0);
  ctx.stroke();
  ctx.restore();
}

// Tay mochi SIÊU NGẮN chuẩn anime ("có 1 tẹo thôi") mọc liền khít ngay mép thân — tuyệt đối không đứt đoạn, không dài ngoằng!
function drawChiikawaTinyStubArm(ctx, bx, by, dirAng, stubLen, r, fur, ink, lw = 0.92, hasToe = false, behindBody = false) {
  ctx.save();
  ctx.translate(bx, by);
  ctx.rotate(dirAng - Math.PI * 0.5);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (behindBody) {
    // Vẽ phía sau thân sprite: dùng 2 lớp viền + ruột (thân sprite tự đè lên khớp nối -> liền khối 100%)
    ctx.beginPath();
    ctx.moveTo(-r, -2.2);
    ctx.lineTo(-r, stubLen);
    ctx.arc(0, stubLen, r, Math.PI, 0, true);
    ctx.lineTo(r, -2.2);
    ctx.closePath();
    ctx.strokeStyle = ink;
    ctx.lineWidth = lw * 2.05;
    ctx.stroke();
    ctx.fillStyle = fur;
    ctx.fill();
  } else {
    // Vẽ liền mép thân phía trước: lớp ruột lấn vào trong mép thân 2.2px để xóa gọn đoạn viền giao nhau -> liền khối 100%, không đứt nét!
    ctx.fillStyle = fur;
    ctx.beginPath();
    ctx.moveTo(-r * 1.04, -2.2);
    ctx.lineTo(-r, stubLen);
    if (hasToe) {
      ctx.quadraticCurveTo(-r, stubLen + r * 1.02, -r * 0.16, stubLen + r * 0.90);
      ctx.quadraticCurveTo(0, stubLen + r * 0.50, r * 0.16, stubLen + r * 0.90);
      ctx.quadraticCurveTo(r, stubLen + r * 1.02, r, stubLen);
    } else {
      ctx.arc(0, stubLen, r, Math.PI, 0, true);
    }
    ctx.lineTo(r * 1.04, -2.2);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = ink;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(-r, -0.15);
    ctx.lineTo(-r, stubLen);
    if (hasToe) {
      ctx.quadraticCurveTo(-r, stubLen + r * 1.02, -r * 0.16, stubLen + r * 0.90);
      ctx.quadraticCurveTo(0, stubLen + r * 0.50, r * 0.16, stubLen + r * 0.90);
      ctx.quadraticCurveTo(r, stubLen + r * 1.02, r, stubLen);
    } else {
      ctx.arc(0, stubLen, r, Math.PI, 0, true);
    }
    ctx.lineTo(r, -0.15);
    ctx.stroke();
  }
  ctx.restore();
}

// Dáng chạy y hệt Mèo Nori: 4 mấu chân ngắn tũn tròn nhỏ dính liền đáy thân (KHÔNG dài, KHÔNG banh rộng!)
function drawChiikawaNoriRunFeet(ctx, meta, ink, lw, gait, moveMix, scW) {
  if (moveMix <= 0.04) return;
  const S = scW;
  const fillCol = meta.bottomShade || meta.fur || "#FDFDFD";
  const c0 = meta.botC0 ?? 0.36;
  const kc = meta.botCurve ?? 0.0145;
  const s1 = Math.sin(gait) * 1.85 * moveMix;
  const s2 = Math.sin(gait + Math.PI) * 1.85 * moveMix;
  const xs = [-7.4, -3.1, 3.1, 7.4];
  const ss = [s1, s2, s1, s2];
  const rw = 1.62;
  const vis = Math.min(1, moveMix * 1.5);

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (let k = 0; k < 4; k++) {
    const px = xs[k] + ss[k] * 0.52;
    const yMid = c0 - kc * px * px;
    const yL = c0 - kc * (px - rw) * (px - rw);
    const yR = c0 - kc * (px + rw) * (px + rw);
    const lift = Math.max(0, ss[k]) * 0.55;
    const protrude = Math.max(0.22, (1.28 - lift) * vis);
    const tipY = yMid + protrude;
    const rootY = Math.min(yL, yR) - 1.35;

    ctx.fillStyle = fillCol;
    ctx.beginPath();
    ctx.moveTo((px - rw * 0.94) * S, rootY * S);
    ctx.lineTo((px - rw) * S, tipY * S);
    ctx.arc(px * S, tipY * S, rw * S, Math.PI, 0, true);
    ctx.lineTo((px + rw * 0.94) * S, rootY * S);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = ink;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo((px - rw) * S, yL * S);
    ctx.lineTo((px - rw) * S, tipY * S);
    ctx.arc(px * S, tipY * S, rw * S, Math.PI, 0, true);
    ctx.lineTo((px + rw) * S, yR * S);
    ctx.stroke();
  }
  ctx.restore();
}

function drawChiikawaSpritePaws(ctx, key, meta, opts, scW, pass = "front") {
  if (opts.hidePaws) return;
  const fur = meta.fur || "#FDFDFD";
  const ink = "#5B4039";
  const lw = 0.90 * Math.max(0.84, scW);
  const r = 1.88 * scW;
  const hasToe = key === "momonga";

  const expr = opts.expr || "normal";
  const moveMix = Math.max(0, Math.min(1, Number(opts.moveMix) || 0));
  const gait = Number(opts.gait) || 0;
  const clk = Number(opts.clock) || 0;
  const armMode = opts.armMode || "";
  const S = scW;

  const paw = (x0, y0, x1, y1, rad = r) => {
    drawChiikawaMochiUPaw(ctx, x0 * S, y0 * S, x1 * S, y1 * S, rad, fur, ink, lw, hasToe);
  };
  const stub = (bx, by, ang, len, rad = r * 0.86, behind = false) => {
    drawChiikawaTinyStubArm(ctx, bx * S, by * S, ang, len * S, rad, fur, ink, lw, hasToe, behind);
  };

  if (pass === "back") {
    // Tay xa (tay sau) cho các hành động vươn sang bên -> vẽ sau thân để tạo chiều sâu tự nhiên, không bao giờ đứt nét!
    if (armMode === "type") {
      const rSlap = Number(opts.rightSlap) || 0;
      stub(14.8, -5.0, -0.05 + rSlap * 0.42, 2.35, r * 0.82, true);
    } else if (armMode === "pounce") {
      // Bỏ tay chĩa ngang hông gây đơ — xử lý 2 tay trước vươn nhẹ gọn ở pass front!
    } else if (armMode === "push" || armMode === "pull") {
      const side = armMode === "push" ? -1 : 1;
      const heave = Math.sin(clk * 11) * 0.08;
      stub(side * 15.4, -8.2, side > 0 ? (-0.05 + heave) : (Math.PI + 0.05 - heave), 2.1, r * 0.82, true);
    } else if (armMode === "shakeWallet") {
      const sh = Math.sin(clk * 26) * 0.24;
      stub(-15.2, -8.0, Math.PI + 0.15 + sh, 2.2, r * 0.82, true);
    }
    return;
  }

  // ===== PASS "front" =====
  // 1. Khi đang chạy (hoặc kéo cửa lùi chân): vẽ 4 mấu chân ngắn tũn liền đáy thân, thu gọn 2 tay ngồi để KHÔNG chồng nét đè lên chân chạy!
  if (moveMix > 0.04 && (!armMode || armMode === "pullDoor")) {
    drawChiikawaNoriRunFeet(ctx, meta, ink, lw, gait, moveMix, S);
    if (!armMode) {
      if (moveMix < 0.35) {
        ctx.save();
        ctx.globalAlpha *= (1 - moveMix / 0.35);
        paw(-3.85, -2.45, -3.55, -0.85);
        paw(3.85, -2.45, 3.55, -0.85);
        ctx.restore();
      }
      return;
    }
  }

  if (armMode === "type") {
    // Hachiware đánh máy laptop: 2 tay SIÊU NGẮN (tay sau ở pass back, tay gần mọc liền mép phải thân) vỗ phím cọc cọc sát bàn phím!
    const lSlap = Number(opts.leftSlap) || 0;
    stub(13.4, -3.2, 0.28 + lSlap * 0.44, 2.15, r * 0.84, false);
    return;
  }

  if (armMode === "grab" || armMode === "pullDoor") {
    // Momonga nắm mép cửa tủ kính kéo đóng: tay phải ngắn gọn mọc liền mép phải thân nắm chặt mép kính!
    stub(15.4, -6.8, -0.10, 2.55, r * 0.86, false);
    if (armMode === "grab") {
      paw(-3.8, -2.45, -3.55, -0.85);
    }
    return;
  }

  if (armMode === "pounce") {
    // Momonga vồ quả đào: 2 tay trước bé xíu giơ rướn mềm về phía quả đào, giữ nguyên form cute!
    const side = opts.pounceSide || -1;
    const reach = Math.sin(clk * 18) * 0.55;
    paw(-3.8 + side * 0.8, -2.8, -3.8 + side * 1.4, -4.7 + reach, r * 0.88);
    paw(3.8 + side * 0.8, -2.8, 3.8 + side * 1.4, -4.7 - reach, r * 0.88);
    return;
  }

  if (armMode === "push" || armMode === "pull") {
    // Chiikawa đẩy/kéo thanh hạn mức: tay ngắn tì thẳng vào mép thanh!
    const side = armMode === "push" ? -1 : 1;
    const heave = Math.sin(clk * 11) * 0.10;
    stub(side * 14.4, -4.4, side > 0 ? (0.08 + heave) : (Math.PI - 0.08 - heave), 2.15, r * 0.84, false);
    return;
  }

  if (armMode === "countMoney") {
    // Usagi đếm cọc tiền: tay phải ngắn vẩy nhịp về phía cọc tiền, tay trái đặt gọn ảnh gốc!
    const fl = Math.sin(clk * 16) * 0.34;
    paw(-3.8, -2.45, -3.55, -0.85);
    stub(14.8, -5.8, 0.10 + fl, 2.15, r * 0.84, false);
    return;
  }

  if (armMode === "shakeWallet") {
    // Hachiware dốc lắc ví rỗng bên trái bằng 2 tay ngắn!
    const sh = Math.sin(clk * 26) * 0.28;
    stub(-14.2, -4.6, Math.PI + 0.10 - sh, 2.15, r * 0.84, false);
    return;
  }

  if (armMode === "eatNoodle") {
    // Chiikawa bưng cốc mì: tay ngắn xì xụp, tay kia đặt gọn ảnh gốc!
    const side = opts.cupSide || 1;
    const bob = Math.sin(clk * 12) * 0.18;
    paw(-side * 3.8, -2.45, -side * 3.55, -0.85);
    stub(side * 14.6, -5.8, side > 0 ? (-0.12 + bob) : (Math.PI + 0.12 - bob), 2.05, r * 0.84, false);
    return;
  }

  if (armMode === "cuteBeg" || expr === "cuteBeg") {
    // Momonga làm nũng "Khen ta đi!": 2 bàn tay bé xíu nâng sát dưới má phúng phính rung rinh!
    const fl = Math.sin(clk * 12) * 0.42;
    paw(-4.3, -2.9, -4.8, -4.6 + fl, r * 0.88);
    paw(4.3, -2.9, 4.8, -4.6 - fl, r * 0.88);
    return;
  }

  if (armMode === "tantrum" || expr === "tantrum" || expr === "wail") {
    // Momonga ăn vạ: 2 tay bé xíu đập bành bạch siêu nhanh ngay vị trí gốc!
    const lUp = Math.max(0, Math.sin(clk * 24)) * 2.2;
    const rUp = Math.max(0, Math.sin(clk * 24 + Math.PI)) * 2.2;
    paw(-3.8, -2.45 - lUp * 0.4, -3.65, -0.85 - lUp);
    paw(3.8, -2.45 - rUp * 0.4, 3.65, -0.85 - rUp);
    return;
  }

  if (armMode === "sleepyStretch") {
    // Hachiware buồn ngủ vươn nhẹ 2 tay trước (không chĩa ngang sườn!)
    const sw = Math.sin(clk * 3.4) * 0.45;
    paw(-4.4, -3.0, -5.2, -4.9 + sw, r * 0.88);
    paw(4.4, -3.0, 5.2, -4.9 - sw, r * 0.88);
    return;
  }

  if (armMode === "celebrate" || expr === "dance" || expr === "love") {
    // Giơ 2 tay trước bé xíu nhún vẫy nhịp vui vẻ (không chĩa 2 mấu ngang hông!)
    const spd = expr === "dance" ? 12.8 : 14.5;
    const lPop = Math.sin(clk * spd) * 1.15;
    const rPop = Math.sin(clk * spd + Math.PI) * 1.15;
    paw(-4.2, -2.8, -4.6, -4.4 + lPop, r * 0.88);
    paw(4.2, -2.8, 4.6, -4.4 + rPop, r * 0.88);
    return;
  }

  if (expr === "read" && moveMix < 0.12) {
    // Chiikawa ôm quyển manga: 2 bàn tay bé xíu kẹp 2 mép sách!
    const nod = Math.sin(clk * 3.4) * 0.38;
    paw(-5.4, -2.4, -5.7, -3.8 + nod, r * 0.84);
    paw(5.4, -2.4, 5.7, -3.8 + nod, r * 0.84);
    return;
  }

  if ((armMode === "holdWand" || expr === "brave") && moveMix < 0.15) {
    // Chiikawa cầm chĩa hồng Sasumata DÍNH CHẶT trong bàn tay phải (cả lúc quyết tâm, vui vẻ lẫn khi sợ run rẩy!)
    const isScaredW = Boolean(opts.wandScared) || expr === "scared";
    const pumpY = isScaredW
      ? Math.sin(clk * 34) * 0.45
      : Math.pow(Math.abs(Math.sin(clk * 9.5)), 0.78) * 1.65;
    const shakeR = isScaredW
      ? Math.sin(clk * 38) * 0.085
      : Math.sin(clk * 9.5) * 0.07;
    const armAng = isScaredW
      ? (-0.18 + Math.sin(clk * 34) * 0.07)
      : (-0.28 - pumpY * 0.12);
    const armBx = 13.8;
    const armBy = -6.6 - pumpY * 0.42;
    const armLen = 2.05;
    const gripX = (armBx + Math.cos(armAng) * (armLen + 0.55)) * S;
    const gripY = (armBy + Math.sin(armAng) * (armLen + 0.55)) * S;
    const ckProp = typeof getChiikawaPropPalette === "function" ? getChiikawaPropPalette() : { weapon: "#F28CA3" };

    // 1. Vẽ thân gậy Sasumata neo đúng tâm điểm cầm (gripX, gripY)
    ctx.save();
    ctx.translate(gripX, gripY);
    ctx.rotate((isScaredW ? 0.06 : 0.16) + shakeR);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.25 * S;
    ctx.beginPath(); ctx.moveTo(0, 4.6 * S); ctx.lineTo(0, -9.8 * S); ctx.stroke();
    ctx.strokeStyle = ckProp.weapon;
    ctx.lineWidth = 1.15 * S;
    ctx.beginPath(); ctx.moveTo(0, 4.6 * S); ctx.lineTo(0, -9.8 * S); ctx.stroke();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.15 * S;
    ctx.beginPath();
    ctx.moveTo(-3.2 * S, -13.2 * S);
    ctx.quadraticCurveTo(-3.2 * S, -9.6 * S, 0, -9.6 * S);
    ctx.quadraticCurveTo(3.2 * S, -9.6 * S, 3.2 * S, -13.2 * S);
    ctx.stroke();
    ctx.strokeStyle = ckProp.weapon;
    ctx.lineWidth = 1.1 * S;
    ctx.stroke();
    if (!isScaredW && typeof drawNoriSparkle === "function") {
      const glA = 0.55 + 0.42 * Math.sin(clk * 12);
      drawNoriSparkle(ctx, 3.2 * S, -14.0 * S, 2.2 * S, glA);
    }
    ctx.restore();

    // 2. Vẽ tay trái + tay phải nắm CHẶT đè trực tiếp lên thân gậy ngay tại (gripX, gripY) -> dính liền 100%!
    if (isScaredW) {
      const sh = Math.sin(clk * 42) * 0.36;
      paw(-4.0 + sh, -2.65, -4.2 + sh, -4.15, r * 0.86);
    } else {
      paw(-3.8, -2.45, -3.55, -0.85);
    }
    stub(armBx, armBy, armAng, armLen, r * 0.86, false);
    return;
  }

  if (expr === "cry" || expr === "waterfall" || expr === "scared") {
    // Run rẩy thu 2 bàn tay bé xíu lên trước cằm đúng anime Chiikawa!
    const sh = Math.sin(clk * 42) * 0.42;
    paw(-4.0 + sh, -2.65, -4.2 + sh, -4.15, r * 0.86);
    paw(4.0 - sh, -2.65, 4.2 - sh, -4.15, r * 0.86);
    return;
  }

  if (expr === "happy" || expr === "brightSmile" || expr === "joy" || expr === "usagiGrin") {
    // Vui vẻ / Usagi nhảy "Yaha!": 2 tay gốc nhún vỗ nhẹ siêu cute ngay vị trí chuẩn IMG_8283!
    const lPop = Math.max(0, Math.sin(clk * 10.5)) * 1.25;
    const rPop = Math.max(0, Math.sin(clk * 10.5 + Math.PI)) * 1.25;
    paw(-3.85, -2.45 - lPop * 0.35, -3.55, -0.85 - lPop);
    paw(3.85, -2.45 - rPop * 0.35, 3.55, -0.85 - rPop);
    return;
  }

  if (expr === "sleep") {
    paw(-3.7, -2.25, -3.5, -1.0, r * 0.90);
    paw(3.7, -2.25, 3.5, -1.0, r * 0.90);
    return;
  }

  // Tư thế ngồi im chuẩn 100% ảnh gốc IMG_8283: 2 tay chữ U ngắn mũm mĩm hơi khum vào trong sát đáy thân!
  paw(-3.85, -2.45, -3.55, -0.85);
  paw(3.85, -2.45, 3.55, -0.85);
}

// Góc nhìn QUAY LƯNG chuẩn anime Chiikawa (dùng cho Momonga quay lưng lau tủ kính & đẩy mở cửa tủ!)
function drawChiikawaSpriteBack(ctx, charId = "momonga", opts = {}) {
  const key = CHIIKAWA_SPRITE_META[charId] ? charId : "momonga";
  const meta = CHIIKAWA_SPRITE_META[key];
  const targetBodyW = opts.targetBodyW ?? 34.5;
  const S = targetBodyW / 34.5;
  const clk = Number(opts.clock) || 0;
  const armMode = opts.armMode || "";
  const fur = meta.fur || "#FCFCFC";
  const ink = "#5B4039";
  const lw = 1.08 * S;
  const rPaw = 1.60 * S;

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // 1. Đạo cụ & tay siêu ngắn ở phía TRƯỚC mặt kính (vẽ phía sau lưng nhân vật để tạo đúng góc quay lưng!)
  if (armMode === "wipe") {
    const ws = opts.wipeSide || 1;
    const wyOff = (opts.wipeYOff || 0) * 0.55;
    const wt = Number(opts.wipeT) || clk;
    const scrubX = Math.cos(wt * 11.0) * 2.2;
    const scrubY = Math.sin(wt * 22.0) * 1.4;
    const clothX = (ws * 15.8 + ws * scrubX) * S;
    const clothY = (-10.8 + wyOff + scrubY) * S;

    // Khăn lau kính pastel nhỏ xinh áp sát mặt kính
    ctx.save();
    ctx.translate(clothX, clothY);
    ctx.rotate(ws * Math.sin(wt * 11.0) * 0.24);
    ctx.fillStyle = "#FFF6E0";
    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.95 * S;
    ctx.beginPath();
    ctx.roundRect(-4.0 * S, -2.8 * S, 8.0 * S, 5.6 * S, 1.6 * S);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "#E6B87A";
    ctx.lineWidth = 0.68 * S;
    ctx.beginPath();
    ctx.moveTo(-2.0 * S, -0.8 * S); ctx.lineTo(2.0 * S, -0.8 * S);
    ctx.moveTo(-1.5 * S, 0.9 * S); ctx.lineTo(1.5 * S, 0.9 * S);
    ctx.stroke();
    ctx.restore();

    // Bàn tay bé xíu ("có 1 tẹo thôi") của Momonga cầm khăn quẹt kính
    const armAng = ws > 0 ? (-0.28 + scrubY * 0.14) : (Math.PI + 0.28 - scrubY * 0.14);
    drawChiikawaTinyStubArm(ctx, ws * 13.8 * S, (-10.4 + wyOff * 0.5) * S, armAng, 2.3 * S, rPaw, fur, ink, lw, key === "momonga", true);
  } else if (armMode === "open") {
    const pushOut = Math.sin(Math.min(1, (Number(opts.openT) || 0) / 0.35) * Math.PI);
    [-1, 1].forEach((side) => {
      const ang = side > 0 ? (-0.42 - pushOut * 0.25) : (Math.PI + 0.42 + pushOut * 0.25);
      drawChiikawaTinyStubArm(ctx, side * 14.0 * S, (-10.2 - pushOut * 1.4) * S, ang, (2.1 + pushOut * 0.7) * S, rPaw, fur, ink, lw, key === "momonga", true);
    });
  }

  // 2. Đôi chân nhỏ xíu nhún nhẹ theo nhịp lau kính ở đáy lưng
  const stepShift = armMode === "wipe" ? Math.sin(clk * 11.0) * 0.55 * S : 0;
  [-4.4, 4.4].forEach((fx, idx) => {
    const fy = (0.25 - (idx === 0 ? Math.max(0, stepShift) : Math.max(0, -stepShift))) * S;
    ctx.fillStyle = fur;
    ctx.strokeStyle = ink;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.ellipse(fx * S, fy, 2.15 * S, 1.72 * S, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  // 3. Thân bánh bao mochi tròn vo nhìn từ phía sau + 2 tai trắng phía sau (không vẽ mặt!)
  const traceBackBody = () => {
    ctx.beginPath();
    ctx.moveTo(0, 0.8 * S);
    ctx.bezierCurveTo(10.8 * S, 0.8 * S, 16.4 * S, -2.2 * S, 16.2 * S, -10.8 * S);
    ctx.bezierCurveTo(16.0 * S, -19.2 * S, 9.8 * S, -23.8 * S, 0, -23.8 * S);
    ctx.bezierCurveTo(-9.8 * S, -23.8 * S, -16.0 * S, -19.2 * S, -16.2 * S, -10.8 * S);
    ctx.bezierCurveTo(-16.4 * S, -2.2 * S, -10.8 * S, 0.8 * S, 0, 0.8 * S);
    ctx.closePath();
  };

  const traceBackEar = (side) => {
    ctx.beginPath();
    if (key === "momonga") {
      ctx.ellipse(side * 9.8 * S, -23.6 * S, 4.6 * S, 6.0 * S, side * 0.24, 0, Math.PI * 2);
    } else {
      ctx.ellipse(side * 9.2 * S, -22.2 * S, 3.0 * S, 3.3 * S, side * 0.18, 0, Math.PI * 2);
    }
  };

  // Pass 1: Viền nâu cacao ngoài liền khối (tai + lông má xù + thân)
  ctx.fillStyle = ink;
  ctx.strokeStyle = ink;
  ctx.lineWidth = lw * 2.1;
  traceBackEar(-1); ctx.stroke(); ctx.fill();
  traceBackEar(1); ctx.stroke(); ctx.fill();
  if (key === "momonga") {
    [-1, 1].forEach((side) => {
      ctx.beginPath();
      ctx.moveTo(side * 14.5 * S, -10.8 * S);
      ctx.lineTo(side * 18.0 * S, -9.2 * S);
      ctx.lineTo(side * 15.5 * S, -7.2 * S);
      ctx.lineTo(side * 17.6 * S, -5.4 * S);
      ctx.lineTo(side * 13.6 * S, -4.6 * S);
      ctx.closePath();
      ctx.stroke();
      ctx.fill();
    });
  }
  traceBackBody(); ctx.stroke(); ctx.fill();

  // Pass 2: Tô trắng kem liền mạch toàn bộ lưng & tai sau
  ctx.fillStyle = fur;
  traceBackEar(-1); ctx.fill();
  traceBackEar(1); ctx.fill();
  if (key === "momonga") {
    [-1, 1].forEach((side) => {
      ctx.beginPath();
      ctx.moveTo(side * 14.2 * S, -10.8 * S);
      ctx.lineTo(side * 18.0 * S, -9.2 * S);
      ctx.lineTo(side * 15.2 * S, -7.2 * S);
      ctx.lineTo(side * 17.6 * S, -5.4 * S);
      ctx.lineTo(side * 13.2 * S, -4.6 * S);
      ctx.closePath();
      ctx.fill();
    });
  }
  traceBackBody(); ctx.fill();

  // Dải bóng mềm màu oải hương nhạt sát đáy lưng chuẩn sprite Momonga
  ctx.save();
  traceBackBody();
  ctx.clip();
  ctx.fillStyle = key === "momonga" ? "rgba(222, 224, 240, 0.72)" : "rgba(246, 222, 228, 0.70)";
  ctx.beginPath();
  ctx.ellipse(0, 1.4 * S, 16.5 * S, 4.6 * S, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 4. Đuôi đặc trưng nằm chính giữa lưng!
  if (key === "momonga") {
    // Đuôi bông xù màu xanh pastel to mập vẫy nhịp theo tay lau kính!
    const wag = Math.sin(clk * (armMode === "wipe" ? 11.5 : 14.0)) * 0.20;
    const puff = 1 + Math.sin(clk * 4.5) * 0.03;
    ctx.save();
    ctx.translate(0, -4.6 * S);
    ctx.rotate(wag);
    ctx.scale(puff * S, puff * S);
    ctx.fillStyle = "#B9DFF5";
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(0, 3.6);
    ctx.bezierCurveTo(-5.8, 3.8, -9.2, 0.6, -9.4, -3.4);
    ctx.bezierCurveTo(-11.2, -6.2, -9.8, -10.8, -6.6, -12.6);
    ctx.bezierCurveTo(-4.8, -15.6, -1.2, -16.8, 0.8, -15.4);
    ctx.bezierCurveTo(3.4, -16.6, 6.8, -14.4, 7.6, -11.4);
    ctx.bezierCurveTo(10.6, -9.4, 11.0, -5.2, 9.2, -2.4);
    ctx.bezierCurveTo(9.0, 1.2, 5.4, 3.8, 0, 3.6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Điểm sáng xốp mềm bên trong đuôi bông
    ctx.fillStyle = "#DFF3FF";
    ctx.beginPath();
    ctx.ellipse(-1.2, -7.2, 4.6, 5.2, -0.15, 0, Math.PI * 2);
    ctx.fill();
    // 2 nét cong lông xù đặc trưng
    ctx.strokeStyle = "#8BBCE0";
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.arc(-4.2, -5.2, 2.0, 0.5, 2.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(3.8, -8.2, 1.8, -1.8, 0.6);
    ctx.stroke();
    ctx.restore();
  } else {
    // Đuôi tròn trắng bé xíu kiểu ảnh anime Chiikawa
    ctx.fillStyle = fur;
    ctx.strokeStyle = ink;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.arc(0, -1.4 * S, 2.4 * S, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
  return true;
}

function drawChiikawaSprite(ctx, charId = "chiikawa", opts = {}) {
  const key = CHIIKAWA_SPRITE_META[charId] ? charId : "chiikawa";
  const meta = CHIIKAWA_SPRITE_META[key];
  const expr = opts.expr || "normal";
  const flipX = Boolean(opts.flipX);
  const rawFaceDir = Math.max(-1, Math.min(1, Number(opts.faceDir) || 0));
  const localFaceDir = flipX ? -rawFaceDir : rawFaceDir;
  const lookY = Math.max(-1, Math.min(1, Number(opts.lookY) || 0));
  const hasGaze = Math.abs(localFaceDir) > 0.08 || Math.abs(lookY) > 0.08;
  const isHachiSadDroop = key === "hachiware" && (expr === "sadWet" || expr === "cry" || expr === "scared" || expr === "pout" || expr === "frugal" || (opts.earDroop ?? 0) >= 0.35);
  const useBlank = expr !== "normal" || hasGaze || isHachiSadDroop;
  const sadBlankImg = isHachiSadDroop ? CHIIKAWA_SAD_BLANK_IMGS[key] : null;
  const blankImg = (sadBlankImg && sadBlankImg.complete && sadBlankImg.naturalWidth) ? sadBlankImg : CHIIKAWA_BLANK_IMGS[key];
  const origImg = CHIIKAWA_SPRITE_IMGS[key];
  const img = (useBlank && blankImg && blankImg.complete && blankImg.naturalWidth) ? blankImg : origImg;
  if (!img || !img.complete || !img.naturalWidth) return false;

  const targetBodyW = opts.targetBodyW ?? 34.5;
  const yOffset = opts.yOffset ?? 1.4;
  const alpha = opts.alpha ?? 1;
  const sc = targetBodyW / meta.bodyW;
  const dw = meta.w * sc;
  const dh = meta.h * sc;
  const dx = -dw * meta.anchorX;
  const dy = -dh + yOffset;
  const scW = targetBodyW / 34.5;
  const _dozeTurn = key === "hachiware" && expr === "nightDoze" ? 1.45 : 1.0;
  const shiftX = localFaceDir * 1.75 * _dozeTurn * scW;
  const shiftY = lookY * 0.95 * _dozeTurn * scW;

  ctx.save();
  if (alpha < 1) ctx.globalAlpha = alpha;
  // 1. Pass "back": tay xa phía sau thân
  drawChiikawaSpritePaws(ctx, key, meta, opts, scW, "back");
  // 2. Thân & khuôn mặt (dịch chuyển ánh mắt + mặt theo hướng máy tính / hướng chạy!)
  ctx.save();
  if (flipX) ctx.scale(-1, 1);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, dx, dy, dw, dh);
  if (useBlank && img === blankImg) {
    if (!drawChiikawaFaceDecal(ctx, key, expr, dx, dy, dw, dh, opts.clock ?? 0, shiftX, shiftY)) {
      drawChiikawaSpriteExpr(ctx, key, meta, dx + shiftX, dy + shiftY, dw, dh, {
        ...opts,
        gazeDir: localFaceDir,
        gazeY: lookY,
      });
    }
  }
  ctx.restore();
  // 3. Pass "front": 4 chân chạy liền khối kiểu Nori / đôi tay chữ U chuẩn IMG_8283 khi ngồi im!
  drawChiikawaSpritePaws(ctx, key, meta, opts, scW, "front");
  ctx.restore();
  return true;
}

function getChiikawaCharPalette(charId = "chiikawa") {
  const ink = "#362A29";
  const base = {
    id: charId,
    body: "#FFFDFB",
    belly: "#FFFDFB",
    earIn: "#F8DCE4",
    ink,
    inkDark: ink,
    eye: "#2A1E1C",
    eyeShine: "#FFFFFF",
    mouthLine: ink,
    pink: "#F68FA2",
    cheek: "#F9A3B5",
    isBlack: false,
  };
  if (charId === "usagi") {
    return { ...base, body: "#FAF0B8", belly: "#FAF0B8", earIn: "#F7BCC4" };
  }
  if (charId === "momonga") {
    return { ...base, earIn: "#C6ECFC", tail: "#BCE6F9", tailHi: "#DFF4FE", noseDot: "#9ED9F5" };
  }
  if (charId === "hachiware") {
    return { ...base, blue: "#72C4E3" };
  }
  if (charId === "anoko") {
    return {
      ...base,
      body: "#F4F0EC",
      belly: "#F4F0EC",
      dome: "#DDD4D0",
      tailGreen: "#76AA69",
      tailBelly: "#D4E6AA",
      tailSpine: "#5D8E52",
      horn: "#DE916E",
      pawPink: "#E8A286",
      iris: "#C2BBC4",
    };
  }
  return base;
}

// Giữ nền lông phẳng sạch 100% chuẩn phim Chiikawa (KHÔNG tô màu/đốm lên bụng!)
function paintChiikawaMochiShading() {}

// Phản xạ vi mô: 1 bên tai giật nhẹ ngẫu hứng mỗi vài giây (đặc biệt Usagi gập 1 tai rồi bật thẳng!)
function getChiikawaEarTwitch(charId, side, clock = 0) {
  const period = charId === "usagi" ? 4.6 : charId === "momonga" ? 5.2 : 6.1;
  const phase = (clock + (charId === "hachiware" ? 1.7 : charId === "momonga" ? 2.9 : 0.4)) % period;
  if (phase > 0.32) return 0;
  const activeSide = Math.floor(clock / period) % 2 === 0 ? 1 : -1;
  if (side !== activeSide) return 0;
  const p = phase / 0.32;
  const amp = charId === "usagi" ? 0.56 : 0.26;
  return Math.sin(p * Math.PI) * amp;
}

// Vệt sọc xanh đổ bóng trên trán (anime gloom lines — Hachiware lo lắng / mệt gục bàn phím)
function drawChiikawaGloomLines(ctx, x0 = 0, y0 = -4.8, intensity = 0.85) {
  ctx.save();
  ctx.strokeStyle = `rgba(98, 152, 206, ${(0.72 * intensity).toFixed(2)})`;
  ctx.lineWidth = 1.05;
  ctx.lineCap = "round";
  [-3.8, -1.6, 0.6, 2.8].forEach((dx, idx) => {
    const h = idx % 2 === 0 ? 3.5 : 2.6;
    ctx.beginPath();
    ctx.moveTo(x0 + dx, y0);
    ctx.lineTo(x0 + dx, y0 + h);
    ctx.stroke();
  });
  ctx.restore();
}

// Tỷ lệ đầu tròn múp chuẩn 100% poster anime Chiikawa (30.4 x 21.4 = 1.42:1 — má bánh bao bầu, KHÔNG bẹt ngang, KHÔNG cao dị dạng!)
function getChiikawaRoundDims(rx = 16.6, ry = 9.7) {
  return {
    rx: rx * 0.904,
    ry: ry * 1.134,
  };
}

// 2 chân tròn bé xíu dễ thương (thay 4 chân mèo lởm chởm gây cảm giác con ma/sứa!)
function makeChiikawaTwoFeet(gait = 0, moveMix = 0, spanX = 4.6) {
  const feet = [];
  for (let k = 0; k < 2; k++) {
    const side = k === 0 ? -1 : 1;
    const phase = gait + k * Math.PI;
    const sx = Math.sin(phase) * 2.1 * moveMix;
    const ly = Math.max(0, -Math.cos(phase)) * 1.55 * moveMix;
    feet.push({
      x: side * spanX + sx,
      y: 0.1 - ly,
      rw: 2.25,
      rh: 1.75,
      rot: Math.sin(phase) * 0.18 * moveMix,
    });
  }
  return feet;
}

// Má hồng pastel dịu + 3 gạch chéo /// siêu mảnh chuẩn nét vẽ tay (không bị bết tối!)
function drawChiikawaCheeks(ctx, alpha = 0.80, scale = 1, charId = "") {
  ctx.save();
  const cheekX = charId === "usagi" ? 8.30 : 8.95;
  const cheekY = charId === "usagi" ? 1.40 : 1.50;
  ctx.lineCap = "round";
  [-cheekX, cheekX].forEach((cx0) => {
    ctx.fillStyle = "#FFA8BA";
    ctx.globalAlpha = alpha * 0.76;
    ctx.beginPath();
    ctx.ellipse(cx0, cheekY, 2.60 * scale, 1.38 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#C9697F";
    ctx.globalAlpha = alpha * 0.78;
    ctx.lineWidth = 0.58;
    [-1.08, 0, 1.08].forEach((dx) => {
      ctx.beginPath();
      ctx.moveTo(cx0 + dx * scale + 0.28, cheekY - 0.68 * scale);
      ctx.lineTo(cx0 + dx * scale - 0.28, cheekY + 0.64 * scale);
      ctx.stroke();
    });
  });
  ctx.restore();
}

// Đôi mắt long lanh chuẩn Jeffery Studio & Anime: lòng nâu đen đậm rõ nét + mảng sáng trắng gọn nửa trên + vệt sáng cong mảnh mí dưới!
function drawChiikawaExactEye(ctx, pal, ex, ey, rX = 2.25, rY = 2.34, sparkly = false, starPupil = false) {
  ctx.save();
  const rxC = sparkly ? Math.max(rX, 2.34) : Math.max(rX, 2.02);
  const ryC = sparkly ? Math.max(rY, 2.42) : Math.max(rY, 2.12);
  // Nền tròng nâu đen đậm (đủ tương phản để mắt bật long lanh ngay cả ở size nhỏ trên iPhone!)
  ctx.fillStyle = (pal && pal.eye) || "#2A1E1C";
  ctx.beginPath();
  ctx.ellipse(ex, ey, rxC, ryC, 0, 0, Math.PI * 2);
  ctx.fill();

  // Mảng trắng bầu sắc gọn nửa trên (chừa dải nâu đậm rõ ở giữa để mắt KHÔNG bị bạc xám!)
  ctx.fillStyle = (pal && pal.eyeShine) || "#FFFFFF";
  ctx.beginPath();
  ctx.ellipse(ex, ey - ryC * 0.34, rxC * 0.54, ryC * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();

  // Vệt sáng cong trắng siêu mảnh ôm viền dưới lòng mắt
  ctx.strokeStyle = (pal && pal.eyeShine) || "#FFFFFF";
  ctx.lineWidth = sparkly ? 0.54 : 0.46;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(ex, ey + ryC * 0.16, rxC * 0.56, 0.24 * Math.PI, 0.76 * Math.PI);
  ctx.stroke();

  if (starPupil) {
    ctx.fillStyle = "#FFFFFF";
    const sr = Math.min(rxC, ryC) * 0.52;
    ctx.beginPath();
    ctx.moveTo(ex, ey - sr);
    ctx.quadraticCurveTo(ex + sr * 0.2, ey - sr * 0.2, ex + sr, ey);
    ctx.quadraticCurveTo(ex + sr * 0.2, ey + sr * 0.2, ex, ey + sr);
    ctx.quadraticCurveTo(ex - sr * 0.2, ey + sr * 0.2, ex - sr, ey);
    ctx.quadraticCurveTo(ex - sr * 0.2, ey - sr * 0.2, ex, ey - sr);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

// Lông mày SIÊU MỎNG chuẩn từng nhân vật từ 4 clip Jeffery Studio (căn đúng trên đầu mochi tròn!)
function drawChiikawaBrows(ctx, charId, inkCol = "#362A29") {
  ctx.save();
  ctx.strokeStyle = inkCol;
  ctx.lineCap = "round";
  if (charId === "chiikawa") {
    // 2 gạch ngang siêu mảnh nằm ngay trên tâm mắt
    ctx.lineWidth = 0.58;
    ctx.beginPath();
    ctx.moveTo(-5.85, -4.35);
    ctx.lineTo(-3.95, -4.35);
    ctx.moveTo(3.95, -4.35);
    ctx.lineTo(5.85, -4.35);
    ctx.stroke();
  } else if (charId === "usagi") {
    // 2 cung mày cong dài mềm ôm xuống phía ngoài mắt đúng clip Usagi!
    ctx.lineWidth = 0.62;
    ctx.beginPath();
    ctx.moveTo(-2.85, -4.55);
    ctx.quadraticCurveTo(-5.85, -4.65, -7.15, -2.55);
    ctx.moveTo(2.85, -4.55);
    ctx.quadraticCurveTo(5.85, -4.65, 7.15, -2.55);
    ctx.stroke();
  } else if (charId === "momonga") {
    // 2 nét mày ngắn mảnh hơi trợn xếch vào giữa đúng tính cách tinh nghịch Momonga!
    ctx.lineWidth = 0.66;
    ctx.beginPath();
    ctx.moveTo(-5.30, -4.25);
    ctx.lineTo(-3.55, -3.40);
    ctx.moveTo(5.30, -4.25);
    ctx.lineTo(3.55, -3.40);
    ctx.stroke();
  } else if (charId === "hachiware") {
    // 2 chấm mày tròn siêu gọn thoáng dưới mái xanh chữ Bát
    ctx.fillStyle = inkCol;
    ctx.beginPath();
    ctx.arc(-4.90, -4.05, 0.46, 0, Math.PI * 2);
    ctx.arc(4.90, -4.05, 0.46, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// Bộ miệng chuẩn 100% tỷ lệ Nagano / Chiikawa dùng chung cho toàn bộ nhân vật theme Chiikawa
// (2 bầu tròn ω sâu rõ ∪∪ với tỷ lệ rộng:cao ~2.1:1, nét mảnh 1.22px để thấy rõ khe chữ ω trên màn hình nhỏ)
function drawChiikawaMouth(ctx, pal, opts = {}) {
  const {
    type = "w",
    my: rawMy = 0.75,
    w = 2.0,
    openSmile = false,
  } = opts || {};
  // Đặt miệng thoáng gọn ngay dưới cặp mắt (không bao giờ dính vào mắt)
  const my = rawMy < 1.35 ? rawMy + 0.96 : rawMy;
  const ink = (pal && pal.mouthLine) || "#362A29";
  const pink = (pal && pal.pink) || "#F68FA2";
  const cid = (pal && pal.id) || "";

  ctx.save();
  ctx.strokeStyle = ink;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (type === "frown") {
    // Miệng mím へ mềm gọn kiểu anime lúc rướn/gồng sức
    const fw = Math.min(w, 1.85);
    ctx.lineWidth = 1.08;
    ctx.beginPath();
    ctx.moveTo(-fw, my + 1.05);
    ctx.quadraticCurveTo(0, my + 0.05, fw, my + 1.05);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (type === "wavy") {
    // Miệng run ﹏ thanh mảnh chuẩn Chiikawa lúc hồi hộp / sợ hãi
    const ww = Math.min(w, 2.0);
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(-ww, my + 0.85);
    ctx.quadraticCurveTo(-ww * 0.5, my + 0.15, 0, my + 0.82);
    ctx.quadraticCurveTo(ww * 0.5, my + 1.48, ww, my + 0.78);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (type === "teary") {
    // Miệng mếu rưng rưng nhỏ xinh chuẩn anime lúc khóc nhè
    const tw = Math.min(w, 2.05);
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(-tw, my + 1.25);
    ctx.quadraticCurveTo(-tw * 0.5, my + 0.28, 0, my + 0.92);
    ctx.quadraticCurveTo(tw * 0.5, my + 0.28, tw, my + 1.25);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (type === "o") {
    // Miệng 'o' tròn nhỏ ngơ ngác siêu cute
    ctx.fillStyle = pink;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.ellipse(0, my + 0.95, 1.32, 1.55, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (type === "usagiGrin") {
    // Miệng cười mở U/D kiểu Usagi góc trên trái poster anime ("Yaha! / Una!")
    const gw = 1.95;
    ctx.fillStyle = pink;
    ctx.lineWidth = 1.06;
    ctx.beginPath();
    ctx.moveTo(-gw * 0.85, my + 0.35);
    ctx.quadraticCurveTo(0, my - 0.15, gw * 0.85, my + 0.35);
    ctx.bezierCurveTo(gw * 0.88, my + 3.25, -gw * 0.88, my + 3.25, -gw * 0.85, my + 0.35);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Nét môi trên ω nông gọn phía trên miệng cười
    ctx.beginPath();
    ctx.moveTo(-gw, my + 0.18);
    ctx.quadraticCurveTo(-gw * 0.5, my + 0.95, 0, my + 0.12);
    ctx.quadraticCurveTo(gw * 0.5, my + 0.95, gw, my + 0.18);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // MIỆNG ω THANH MẢNH CHUẨN JEFFERY STUDIO & ANIME (nhẹ nhàng, nhỏ hơn mắt, 2 khóe cong lên siêu yêu!)
  const sp = openSmile ? 1.98 : 1.96;
  const arcDepth = openSmile ? 0.92 : 1.08;

  if (openSmile) {
    ctx.fillStyle = pink;
    ctx.lineWidth = 0.98;
    ctx.beginPath();
    ctx.moveTo(-sp * 0.68, my + 0.32);
    ctx.bezierCurveTo(-sp * 0.64, my + 2.55, sp * 0.64, my + 2.55, sp * 0.68, my + 0.32);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.lineWidth = 1.02;
  ctx.beginPath();
  ctx.moveTo(-sp, my + 0.05);
  ctx.quadraticCurveTo(-sp * 0.52, my + arcDepth, 0, my + 0.04);
  ctx.quadraticCurveTo(sp * 0.52, my + arcDepth, sp, my + 0.05);
  ctx.stroke();

  if (cid === "momonga") {
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.arc(0, my - 0.14, 0.46, 0, Math.PI * 2);
    ctx.fill();
  }
  // Nét cằm nhỏ siêu mảnh ︶ dưới miệng ω chuẩn clip vẽ tay (rất mảnh 0.68px để không bị lem!)
  if (!openSmile) {
    ctx.lineWidth = 0.68;
    ctx.beginPath();
    ctx.moveTo(-0.55, my + 1.55);
    ctx.quadraticCurveTo(0, my + 1.82, 0.55, my + 1.55);
    ctx.stroke();
  }
  ctx.restore();
}

// Đuôi bông xù to mập phía sau lưng cho Momonga (bông phồng nhiều múi mây + vệt sáng bông mềm + tia lông xù Nagano)
function drawChiikawaBackLayer(ctx, charId, rx, ry, outlineCol, clock = 0, dir = 1, backView = false) {
  if (charId === "chiikawa") {
    const side = dir >= 0 ? -1 : 1;
    const bob = Math.sin(clock * 12) * 0.6;
    ctx.save();
    ctx.fillStyle = "#FFFDFB";
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.65;
    ctx.beginPath();
    ctx.arc(side * (rx * 0.98), -ry * 0.42 + bob, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return;
  }
  if (charId === "usagi") {
    // Usagi không vẽ đuôi theo yêu cầu
    return;
  }
  if (charId === "hachiware") {
    // Đuôi mèo xanh ngắn gọn dễ thương cho Hachiware
    const side = dir >= 0 ? -1 : 1;
    const wag = Math.sin(clock * 8.5) * 0.22;
    ctx.save();
    ctx.translate(side * (rx * 0.86), -ry * 0.38);
    ctx.rotate(side * (0.34 + wag));
    ctx.fillStyle = "#72C4E3";
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.65;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, -1.1);
    ctx.quadraticCurveTo(side * 3.6, -2.5, side * 5.1, -1.0);
    ctx.quadraticCurveTo(side * 5.5, 0.6, side * 4.0, 1.2);
    ctx.quadraticCurveTo(side * 2.2, 1.4, 0, 1.1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return;
  }
  if (charId !== "momonga") return;
  const pal = getChiikawaCharPalette("momonga");
  const tailFill = pal.tail || "#B5E2FA";
  const tailHi = pal.tailHi || "#DCF3FE";
  const wag = Math.sin(clock * (backView ? 11.5 : 4.2)) * (backView ? 0.22 : 0.12);
  const fluffBreath = 1 + Math.sin(clock * 3.4) * 0.028;
  const side = backView ? 0 : (dir >= 0 ? -1 : 1);

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (backView) {
    // Quay lưng mở tủ / lau kính: đuôi bông tròn to múp phồng rõ rệt nằm giữa lưng!
    ctx.translate(0, -ry * 0.42);
    ctx.rotate(wag);
    ctx.scale(fluffBreath, fluffBreath);

    const traceBackFluff = () => {
      ctx.beginPath();
      ctx.moveTo(0, 4.4);
      ctx.bezierCurveTo(-7.2, 4.8, -12.2, 1.4, -12.4, -3.8);
      ctx.bezierCurveTo(-14.6, -7.4, -13.2, -13.2, -9.2, -15.8);
      ctx.bezierCurveTo(-7.6, -20.2, -2.6, -22.2, 0, -21.4);
      ctx.bezierCurveTo(2.6, -22.2, 7.6, -20.2, 9.2, -15.8);
      ctx.bezierCurveTo(13.2, -13.2, 14.6, -7.4, 12.4, -3.8);
      ctx.bezierCurveTo(12.2, 1.4, 7.2, 4.8, 0, 4.4);
      ctx.closePath();
    };

    traceBackFluff();
    ctx.fillStyle = tailFill;
    ctx.fill();

    // Lõi bông sáng mềm phía trong cho đuôi nhìn phồng xốp hơn
    ctx.fillStyle = tailHi;
    ctx.beginPath();
    ctx.ellipse(-1.4, -10.2, 6.2, 7.0, -0.12, 0, Math.PI * 2);
    ctx.fill();

    traceBackFluff();
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.9;
    ctx.stroke();

    // Các tia lông bông tua rua đều quanh vòng đuôi Momonga
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.15;
    [
      [-11.2, -1.6, -13.8, -1.2],
      [-12.2, -6.2, -15.2, -6.8],
      [-11.2, -11.4, -14.0, -13.0],
      [-8.2, -16.4, -10.5, -18.8],
      [-3.8, -19.8, -4.8, -22.6],
      [0, -20.6, 0, -23.6],
      [3.8, -19.8, 4.8, -22.6],
      [8.2, -16.4, 10.5, -18.8],
      [11.2, -11.4, 14.0, -13.0],
      [12.2, -6.2, 15.2, -6.8],
      [11.2, -1.6, 13.8, -1.2],
    ].forEach(([x1, y1, x2, y2]) => {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    });
    ctx.restore();
    return;
  }

  // Nhìn chính diện / chạy: đuôi sóc xanh bông phồng có các vạch lông tỏa nhẹ quanh viền (chuẩn clip Momonga, KHÔNG viền đen dày!)
  ctx.translate(side * (rx * 0.68), -ry * 0.44);
  ctx.rotate(side * (0.18 + wag));
  ctx.scale(fluffBreath, fluffBreath);

  ctx.beginPath();
  ctx.moveTo(0, 3.4);
  ctx.bezierCurveTo(side * 8.0, 3.6, side * 14.5, -0.8, side * 15.2, -6.4);
  ctx.bezierCurveTo(side * 17.6, -11.0, side * 16.4, -17.4, side * 11.2, -20.6);
  ctx.bezierCurveTo(side * 6.8, -24.0, side * 0.4, -23.0, side * -2.0, -18.4);
  ctx.bezierCurveTo(side * -4.2, -14.0, side * -3.4, -8.2, side * -2.2, -4.4);
  ctx.bezierCurveTo(side * -4.2, -1.2, side * -3.0, 2.8, 0, 3.4);
  ctx.closePath();
  ctx.fillStyle = tailFill;
  ctx.fill();

  // 9 vạch lông bông tua ngắn tỏa nhẹ quanh vòng ngoài đuôi Momonga
  ctx.strokeStyle = outlineCol;
  ctx.lineWidth = 1.05;
  [
    [side * 10.8, 0.4, side * 13.6, 1.8],
    [side * 14.2, -3.2, side * 17.4, -2.8],
    [side * 15.8, -8.2, side * 19.0, -8.8],
    [side * 15.6, -13.4, side * 18.8, -14.8],
    [side * 13.2, -18.0, side * 16.0, -20.4],
    [side * 8.8, -21.2, side * 10.6, -24.2],
    [side * 3.4, -22.2, side * 3.8, -25.2],
    [side * -1.0, -19.6, side * -2.2, -22.2],
    [side * 5.6, 2.4, side * 7.0, 5.2],
  ].forEach(([x1, y1, x2, y2]) => {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  });
  ctx.restore();
}

// Hình dáng bánh mochi bầu tròn 1.41:1 đo chuẩn từ poster anime Chiikawa (má phính mềm, vòm trán rộng, đáy bo tròn dịu!)
function traceChiikawaBody(ctx, charId, rx, ry) {
  if (charId === "momonga") {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(rx * 0.72, 0, rx * 1.02, -ry * 0.24, rx * 0.98, -ry * 0.64);
    ctx.quadraticCurveTo(rx * 1.12, -ry * 0.78, rx * 1.00, -ry * 0.92);
    ctx.quadraticCurveTo(rx * 1.15, -ry * 1.08, rx * 0.99, -ry * 1.22);
    ctx.quadraticCurveTo(rx * 1.08, -ry * 1.36, rx * 0.91, -ry * 1.46);
    ctx.bezierCurveTo(rx * 0.78, -ry * 1.80, rx * 0.48, -ry * 1.94, 0, -ry * 1.94);
    ctx.bezierCurveTo(-rx * 0.48, -ry * 1.94, -rx * 0.78, -ry * 1.80, -rx * 0.91, -ry * 1.46);
    ctx.quadraticCurveTo(-rx * 1.08, -ry * 1.36, -rx * 0.99, -ry * 1.22);
    ctx.quadraticCurveTo(-rx * 1.15, -ry * 1.08, -rx * 1.00, -ry * 0.92);
    ctx.quadraticCurveTo(-rx * 1.12, -ry * 0.78, -rx * 0.98, -ry * 0.64);
    ctx.bezierCurveTo(-rx * 1.02, -ry * 0.24, -rx * 0.72, 0, 0, 0);
    ctx.closePath();
    return;
  }
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(rx * 0.72, 0, rx * 1.04, -ry * 0.26, rx * 1.02, -ry * 0.86);
  ctx.bezierCurveTo(rx * 0.98, -ry * 1.58, rx * 0.60, -ry * 1.94, 0, -ry * 1.94);
  ctx.bezierCurveTo(-rx * 0.60, -ry * 1.94, -rx * 0.98, -ry * 1.58, -rx * 1.02, -ry * 0.86);
  ctx.bezierCurveTo(-rx * 1.04, -ry * 0.26, -rx * 0.72, 0, 0, 0);
  ctx.closePath();
}

function traceChiikawaEar(ctx, charId, side, rx, ry, droop = 0) {
  const d = Math.max(-0.2, Math.min(0.8, droop || 0));
  if (charId === "usagi") {
    const cx0 = side * rx * 0.30;
    const baseY = -ry * 1.76;
    const tipX = side * (rx * 0.35 + d * 2.0);
    const tipY = -ry * 2.82 + d * 3.8;
    ctx.beginPath();
    ctx.moveTo(cx0 - side * 2.0, baseY);
    ctx.bezierCurveTo(cx0 - side * 2.3, tipY + 2.4, tipX - side * 1.5, tipY, tipX, tipY);
    ctx.bezierCurveTo(tipX + side * 1.8, tipY, cx0 + side * 2.4, tipY + 2.6, cx0 + side * 2.0, baseY + 0.5);
    ctx.closePath();
    return;
  }
  if (charId === "momonga") {
    const bx1 = side * rx * 0.26;
    const bx2 = side * rx * 0.80;
    const by1 = -ry * 1.74;
    const by2 = -ry * 1.36;
    const tx = side * rx * (0.70 + d * 0.14);
    const ty = -ry * 2.36 + d * 3.2;
    ctx.beginPath();
    ctx.moveTo(bx1, by1);
    ctx.bezierCurveTo(side * rx * 0.28, ty - 0.5, side * rx * 0.72, ty - 0.6, tx, ty + 0.8);
    ctx.bezierCurveTo(side * rx * 0.96, ty + 2.6, side * rx * 0.94, by2 - 0.8, bx2, by2);
    ctx.closePath();
    return;
  }
  if (charId === "hachiware") {
    // Tai mèo tam giác chuẩn Hachiware; khi buồn (droop cao) hai tai cụp đều nhẹ sang hai bên và hơi chúc xuống
    const sadF = Math.max(0, Math.min(1, (d - 0.22) / 0.30));
    const bx1 = side * rx * (0.25 + sadF * 0.22);
    const by1 = -ry * (1.84 - sadF * 0.14);
    const tx = side * rx * (0.64 + d * 0.07 + sadF * 0.36);
    const ty = -ry * 2.40 + d * 2.0 + sadF * ry * 0.64;
    const bx2 = side * rx * (0.88 - sadF * 0.05);
    const by2 = -ry * (1.44 - sadF * 0.10);
    const inX = bx1 + (tx - bx1) * 0.80;
    const inY = by1 + (ty - by1) * 0.80;
    const outX = bx2 + (tx - bx2) * 0.80;
    const outY = by2 + (ty - by2) * 0.80;
    ctx.beginPath();
    ctx.moveTo(bx1, by1);
    ctx.quadraticCurveTo(bx1 + (tx - bx1) * 0.45, Math.min(by1, ty) - sadF * 0.6, inX, inY);
    ctx.quadraticCurveTo(tx, ty, outX, outY);
    ctx.lineTo(bx2, by2);
    ctx.closePath();
    return;
  }
  const ex = side * rx * (0.56 + d * 0.04);
  const ey = -ry * 1.84 + d * 1.4;
  ctx.beginPath();
  ctx.ellipse(ex, ey, 2.45, 2.30, side * (0.24 + d * 0.12), 0, Math.PI * 2);
}

// Vẽ chi tiết riêng trên đầu/tai sau khi đã tô thân (mái xanh chữ Bát Hachiware thoáng trán, tai hồng Usagi, tai xanh & đốm xanh TRƠN Momonga!)
function drawChiikawaHeadMarkings(ctx, charId, rx, ry, faceShift, outlineCol, droop = 0, backView = false) {
  const pal = getChiikawaCharPalette(charId);
  const d = Math.max(-0.2, Math.min(0.8, droop || 0));
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (charId === "hachiware") {
    ctx.fillStyle = pal.blue;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.35;

    [-1, 1].forEach((side) => {
      traceChiikawaEar(ctx, "hachiware", side, rx, ry, d);
      ctx.fill();
    });

    ctx.save();
    traceChiikawaBody(ctx, "hachiware", rx, ry);
    ctx.clip();

    if (backView) {
      ctx.beginPath();
      ctx.moveTo(-rx * 1.15, -ry * 2.3);
      ctx.lineTo(rx * 1.15, -ry * 2.3);
      ctx.lineTo(rx * 1.15, -ry * 1.34);
      ctx.quadraticCurveTo(0, -ry * 1.24, -rx * 1.15, -ry * 1.34);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(-rx * 1.15, -ry * 1.34);
      ctx.quadraticCurveTo(0, -ry * 1.24, rx * 1.15, -ry * 1.34);
      ctx.stroke();
    } else {
      const sh = Math.max(-rx * 0.22, Math.min(rx * 0.22, faceShift * 0.42));
      ctx.beginPath();
      ctx.moveTo(-rx * 1.15, -ry * 2.35);
      ctx.lineTo(rx * 1.15, -ry * 2.35);
      ctx.lineTo(rx * 1.04, -ry * 1.42);
      ctx.quadraticCurveTo(rx * 0.44 + sh * 0.4, -ry * 1.50, sh, -ry * 1.74);
      ctx.quadraticCurveTo(-rx * 0.44 + sh * 0.4, -ry * 1.50, -rx * 1.04, -ry * 1.42);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(-rx * 1.04, -ry * 1.42);
      ctx.quadraticCurveTo(-rx * 0.44 + sh * 0.4, -ry * 1.50, sh, -ry * 1.74);
      ctx.quadraticCurveTo(rx * 0.44 + sh * 0.4, -ry * 1.50, rx * 1.04, -ry * 1.42);
      ctx.stroke();
    }
    ctx.restore();
  } else if (charId === "usagi" && !backView) {
    ctx.fillStyle = pal.earIn;
    [-1, 1].forEach((side) => {
      const cx0 = side * rx * 0.30;
      const baseY = -ry * 1.80;
      const tipX = side * (rx * 0.35 + d * 2.0);
      const tipY = -ry * 2.70 + d * 3.8;
      ctx.beginPath();
      ctx.moveTo(cx0 - side * 0.85, baseY);
      ctx.quadraticCurveTo(tipX - side * 0.95, (baseY + tipY) * 0.5, tipX, tipY);
      ctx.quadraticCurveTo(tipX + side * 0.95, (baseY + tipY) * 0.5, cx0 + side * 0.85, baseY);
      ctx.closePath();
      ctx.fill();
    });
  } else if (charId === "momonga" && !backView) {
    [-1, 1].forEach((side) => {
      const bx = side * rx * 0.60;
      const by = -ry * 1.94 + d * 2.2;
      ctx.fillStyle = pal.earIn;
      ctx.beginPath();
      ctx.ellipse(bx, by, 2.0, 2.95, side * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = outlineCol;
      ctx.lineWidth = 0.88;
      ctx.beginPath();
      ctx.moveTo(bx - side * 0.60, by + 1.7);
      ctx.quadraticCurveTo(bx - side * 1.15, by - 0.3, bx - side * 0.1, by - 1.75);
      ctx.stroke();

      ctx.strokeStyle = outlineCol;
      ctx.lineWidth = 0.95;
      [
        [rx * 1.05, -ry * 1.18, rx * 1.24, -ry * 1.22],
        [rx * 1.08, -ry * 0.98, rx * 1.28, -ry * 0.96],
        [rx * 1.04, -ry * 0.78, rx * 1.22, -ry * 0.72],
      ].forEach(([x1, y1, x2, y2]) => {
        ctx.beginPath();
        ctx.moveTo(side * x1, y1);
        ctx.lineTo(side * x2, y2);
        ctx.stroke();
      });
    });

    // Vòng đốm lông xanh dương nhạt TRƠN MỊN giữa trán (KHÔNG có 2 gạch đen!)
    ctx.fillStyle = pal.noseDot;
    ctx.beginPath();
    ctx.ellipse(faceShift, -ry * 1.14, 2.20, 2.25, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// 2-Pass Silhouette Union cho nhân vật Chiikawa (đồng bộ nét 4.2 & 4 chân múp với Momonga / Nori)
function paintChiikawaUnifiedSilhouette(ctx, charId, geom, mode, pal, outlineCol) {
  const { rx, ry, earDroop, legVis, showArms, armWave, paws, ckArmMode = "", clock = 0 } = geom;
  const drawShape = () => {
    if (mode === "outline") {
      ctx.fillStyle = outlineCol;
      ctx.strokeStyle = outlineCol;
      ctx.lineWidth = 3.2;
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.stroke();
      ctx.fill();
    } else {
      ctx.fillStyle = pal.body;
      ctx.fill();
    }
  };

  const earTwitchL = getChiikawaEarTwitch(charId, -1, clock);
  const earTwitchR = getChiikawaEarTwitch(charId, 1, clock);
  traceChiikawaEar(ctx, charId, -1, rx, ry, earDroop + earTwitchL);
  drawShape();
  traceChiikawaEar(ctx, charId, 1, rx, ry, earDroop + earTwitchR);
  drawShape();

  // 4 chân múp đồng bộ dáng Momonga / Nori
  if (legVis > 0.05 && Array.isArray(paws)) {
    paws.forEach((p) => {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot || 0);
      ctx.beginPath();
      ctx.ellipse(0, 0, p.rw, p.rh * legVis, 0, 0, Math.PI * 2);
      drawShape();
      ctx.restore();
    });
  }

  // Hai cục tay tròn siêu ngắn (Mochi Bean Arms): chạy vẩy tay / khóc dụi má / nhảy Pasta / giơ chĩa!
  if (showArms) {
    if (ckArmMode === "run") {
      const rw = Math.sin(clock * 22) * 0.34;
      [-1, 1].forEach((s) => {
        ctx.save();
        ctx.translate(s * rx * 0.92, -ry * 0.62);
        ctx.rotate(s * (0.48 + (s < 0 ? rw : -rw)));
        ctx.beginPath();
        ctx.ellipse(0, 0, 2.25, 3.65, 0, 0, Math.PI * 2);
        drawShape();
        ctx.restore();
      });
    } else if (ckArmMode === "cry") {
      const rub = Math.sin(clock * 16) * 0.75;
      [-1, 1].forEach((s) => {
        ctx.save();
        ctx.translate(s * rx * 0.72, -ry * 0.88 + (s < 0 ? rub : -rub));
        ctx.rotate(s * -0.58);
        ctx.beginPath();
        ctx.ellipse(0, 0, 2.3, 3.5, 0, 0, Math.PI * 2);
        drawShape();
        ctx.restore();
      });
    } else if (ckArmMode === "brave") {
      const pump = Math.abs(Math.sin(clock * 11)) * 2.0;
      ctx.beginPath();
      ctx.moveTo(rx * 0.72, -ry * 0.62);
      ctx.quadraticCurveTo(rx * 1.22, -ry * 1.15 - pump, rx * 0.92, -ry * 1.56 - pump);
      ctx.quadraticCurveTo(rx * 0.66, -ry * 1.38 - pump, rx * 0.62, -ry * 0.78);
      ctx.closePath();
      drawShape();
    } else if (ckArmMode === "dance") {
      const sw = Math.sin(clock * 9.5);
      const lY = -ry * (0.98 + sw * 0.34);
      const rY = -ry * (0.98 - sw * 0.34);
      ctx.beginPath();
      ctx.moveTo(-rx * 0.78, -ry * 0.54);
      ctx.quadraticCurveTo(-rx * 1.28, lY, -rx * 1.04, lY - 2.2);
      ctx.quadraticCurveTo(-rx * 0.82, lY - 0.8, -rx * 0.68, -ry * 0.66);
      ctx.closePath();
      drawShape();

      ctx.beginPath();
      ctx.moveTo(rx * 0.78, -ry * 0.54);
      ctx.quadraticCurveTo(rx * 1.28, rY, rx * 1.04, rY - 2.2);
      ctx.quadraticCurveTo(rx * 0.82, rY - 0.8, rx * 0.68, -ry * 0.66);
      ctx.closePath();
      drawShape();
    } else {
      ctx.beginPath();
      ctx.moveTo(-rx * 0.78, -ry * 0.54);
      ctx.quadraticCurveTo(-rx * 1.24, -ry * 0.90 + armWave, -rx * 1.00, -ry * 1.18 + armWave);
      ctx.quadraticCurveTo(-rx * 0.80, -ry * 1.00 + armWave, -rx * 0.68, -ry * 0.66);
      ctx.closePath();
      drawShape();

      ctx.beginPath();
      ctx.moveTo(rx * 0.78, -ry * 0.54);
      ctx.quadraticCurveTo(rx * 1.24, -ry * 0.90 - armWave, rx * 1.00, -ry * 1.18 - armWave);
      ctx.quadraticCurveTo(rx * 0.80, -ry * 1.00 - armWave, rx * 0.68, -ry * 0.66);
      ctx.closePath();
      drawShape();
    }
  }

  traceChiikawaBody(ctx, charId, rx, ry);
  drawShape();
  if (mode === "fill") {
    paintChiikawaMochiShading(ctx, charId, rx, ry);
  }
}

// Vẽ nhân vật Chiikawa nằm ngửa làm nũng (khi xoa đầu xong)
function drawChiikawaBellyUp(ctx, charId, opts = {}) {
  const pal = getChiikawaCharPalette(charId);
  const outlineCol = pal.ink;
  const x = opts.x ?? 40;
  const y = opts.y ?? 44;
  const clock = opts.clock ?? 0;
  const isPetting = Boolean(opts.isPetting);
  const scaleX = opts.scaleX ?? 1;
  const scaleY = opts.scaleY ?? 1;
  const wiggleSpeed = isPetting ? 11.5 : 6.2;
  const rock = Math.sin(clock * wiggleSpeed) * 0.11;
  const brx = 13.6;
  const bry = 10.6;

  ctx.save();
  ctx.translate(x, y - 0.8);
  ctx.rotate(rock);
  ctx.scale(scaleX, scaleY);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (typeof drawChiikawaSprite === "function" && drawChiikawaSprite(ctx, charId, { targetBodyW: charId === "usagi" ? 29.2 : 34.0, yOffset: 1.6, expr: charId === "usagi" ? "happyOpen" : (isPetting ? "pet" : "love"), clock })) {
    ctx.restore();
    return;
  }

  if (charId === "momonga") {
    const tFill = pal.tail || "#B5E2FA";
    const tHi = pal.tailHi || "#DCF3FE";
    const puff = 1 + Math.sin(clock * 4.4) * 0.035;
    ctx.save();
    ctx.scale(puff, puff);
    ctx.fillStyle = tFill;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.ellipse(0, -bry * 0.52, brx * 1.32, bry * 0.84, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = tHi;
    ctx.beginPath();
    ctx.ellipse(-3, -bry * 0.58, brx * 0.92, bry * 0.48, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, -bry * 0.52, brx * 1.32, bry * 0.84, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  const pawDefs = [
    { x: -brx * 0.60, y: -bry * 1.62, rw: 2.25, rh: 3.1, baseRot: -0.42, phase: 0 },
    { x: -brx * 0.24, y: -bry * 1.88, rw: 2.15, rh: 2.9, baseRot: -0.16, phase: 1.5 },
    { x: brx * 0.24, y: -bry * 1.88, rw: 2.15, rh: 2.9, baseRot: 0.16, phase: 3.1 },
    { x: brx * 0.60, y: -bry * 1.62, rw: 2.25, rh: 3.1, baseRot: 0.42, phase: 4.6 },
  ];

  const traceBellyEar = (side) => {
    if (charId === "usagi") {
      ctx.beginPath();
      ctx.ellipse(side * (brx * 1.10), -bry * 0.16, 4.8, 2.2, side * 0.18, 0, Math.PI * 2);
    } else if (charId === "hachiware") {
      ctx.beginPath();
      ctx.moveTo(side * brx * 0.52, -bry * 0.08);
      ctx.lineTo(side * brx * 1.04, -bry * 0.18);
      ctx.lineTo(side * brx * 0.82, -bry * 0.56);
      ctx.closePath();
    } else if (charId === "chiikawa") {
      ctx.beginPath();
      ctx.ellipse(side * (brx * 0.94), -bry * 0.24, 2.05, 1.95, 0, 0, Math.PI * 2);
    } else {
      ctx.beginPath();
      ctx.ellipse(side * (brx * 0.98), -bry * 0.24, 3.0, 2.7, 0, 0, Math.PI * 2);
    }
  };

  const paintBellyPass = (mode) => {
    const apply = () => {
      if (mode === "outline") {
        ctx.fillStyle = outlineCol;
        ctx.strokeStyle = outlineCol;
        ctx.lineWidth = 4.2;
        ctx.stroke();
        ctx.fill();
      } else {
        ctx.fillStyle = pal.body;
        ctx.fill();
      }
    };
    traceBellyEar(-1); apply();
    traceBellyEar(1); apply();
    pawDefs.forEach((p) => {
      const kick = Math.sin(clock * 13.0 + p.phase);
      ctx.save();
      ctx.translate(p.x, p.y - kick * 1.35);
      ctx.rotate(p.baseRot + kick * 0.30);
      ctx.beginPath();
      ctx.ellipse(0, 0, p.rw, p.rh, 0, 0, Math.PI * 2);
      apply();
      ctx.restore();
    });
    traceChiikawaBody(ctx, charId, brx, bry);
    apply();
  };

  paintBellyPass("outline");
  paintBellyPass("fill");

  // Mảng xanh Hachiware ở vùng đầu áp đất liền mạch với 2 tai
  if (charId === "hachiware") {
    ctx.fillStyle = pal.blue;
    traceBellyEar(-1); ctx.fill();
    traceBellyEar(1); ctx.fill();
    ctx.save();
    traceChiikawaBody(ctx, "hachiware", brx, bry);
    ctx.clip();
    ctx.beginPath();
    ctx.moveTo(-brx * 1.15, 2);
    ctx.lineTo(brx * 1.15, 2);
    ctx.lineTo(brx * 0.92, -bry * 0.40);
    ctx.bezierCurveTo(brx * 0.64, -bry * 0.62, brx * 0.22, -bry * 0.54, 0, -bry * 0.16);
    ctx.bezierCurveTo(-brx * 0.22, -bry * 0.54, -brx * 0.64, -bry * 0.62, -brx * 0.92, -bry * 0.40);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.moveTo(-brx * 0.92, -bry * 0.40);
    ctx.bezierCurveTo(-brx * 0.64, -bry * 0.62, -brx * 0.22, -bry * 0.54, 0, -bry * 0.16);
    ctx.bezierCurveTo(brx * 0.22, -bry * 0.54, brx * 0.64, -bry * 0.62, brx * 0.92, -bry * 0.40);
    ctx.stroke();
    ctx.restore();
  } else if (charId === "usagi") {
    ctx.fillStyle = pal.earIn;
    [-1, 1].forEach((side) => {
      ctx.beginPath();
      ctx.ellipse(side * (brx * 1.10), -bry * 0.16, 2.8, 1.0, side * 0.18, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // Khuôn mặt ngửa lên vui vẻ > <
  ctx.save();
  ctx.translate(0, -bry * 0.62);
  ctx.scale(1, -1);
  drawChiikawaCheeks(ctx, 0.85, 1);
  ctx.strokeStyle = pal.mouthLine;
  ctx.lineWidth = 1.65;
  ctx.beginPath();
  ctx.moveTo(-7.0, -1.6); ctx.lineTo(-4.4, -0.2); ctx.lineTo(-7.0, 1.2);
  ctx.moveTo(7.0, -1.6); ctx.lineTo(4.4, -0.2); ctx.lineTo(7.0, 1.2);
  ctx.stroke();

  drawChiikawaMouth(ctx, pal, { type: "w", my: 0.6, w: 2.25, openSmile: true });
  ctx.restore();
  ctx.restore();
}

// Vẽ nhân vật Chiikawa ngủ:
// - Chiikawa / Usagi / Hachiware: nằm bẹp dí giấu chân y hệt Nori (tai cụp, mũ ngủ đêm, mắt nhắm ︶ ︶, miệng ω, bong bóng mũi + z Z)
// - Momonga: giữ nguyên tỷ lệ cơ thể chuẩn (bẹp nhẹ tự nhiên như Nori, không chăn gối lệch lạc), đuôi bông xanh to cuộn ra trước cằm để rúc đầu vào đuôi!
function drawChiikawaSleeping(ctx, charId, opts = {}) {
  const cid = charId || "chiikawa";
  const pal = getChiikawaCharPalette(cid);
  const ink = pal.ink;
  const x = opts.x ?? 0;
  const y = opts.y ?? 0;
  const clock = opts.clock ?? 0;
  const showShadow = Boolean(opts.showShadow);
  const zColor = opts.zColor || null;
  const hideZ = Boolean(opts.hideZ);
  const showCap = Boolean(opts.nightCap || (typeof isLateNightHour === "function" && isLateNightHour()));
  const isMomonga = cid === "momonga";

  // Ưu tiên ảnh ngủ nguyên bản 1:1 (giữ đúng tuyệt đối tỷ lệ cơ thể & gương mặt gốc, chỉ nhịp thở đồng tỷ lệ cực nhẹ!)
  const sm = typeof CHIIKAWA_SLEEP_SPRITES !== "undefined" ? CHIIKAWA_SLEEP_SPRITES[cid] : null;
  const sim = typeof CHIIKAWA_SLEEP_IMGS !== "undefined" ? CHIIKAWA_SLEEP_IMGS[cid] : null;
  if (sm && sim && sim.complete && sim.naturalWidth) {
    const dh = opts.targetH || sm.targetH;
    const dw = dh * (sm.w / sm.h); // Khóa chặt 100% tỷ lệ ngang/dọc gốc
    const uniBreath = 1 + Math.sin(clock * 2.2) * 0.015;
    ctx.save();
    ctx.translate(x, y);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    if (showShadow) {
      ctx.fillStyle = "rgba(0, 0, 0, 0.24)";
      ctx.beginPath();
      ctx.ellipse(0, 1.3, dw * 0.44, 2.3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.save();
    ctx.scale(uniBreath, uniBreath);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(sim, -dw * 0.5, -dh + (opts.yOffset ?? sm.yOffset), dw, dh);
    ctx.restore();
    if (!hideZ) {
      const zCol = zColor && /^\d/.test(zColor) ? `rgb(${zColor})` : (zColor || "#7F6760");
      ctx.fillStyle = zCol;
      for (let i = 0; i < 2; i++) {
        const zp = ((clock * 0.45) + i * 0.5) % 1;
        const zx = (sm.zDx || 12) + zp * 6.0;
        const zy = (sm.zDy || -25) - zp * 10.5;
        ctx.globalAlpha = Math.sin(zp * Math.PI) * 0.85;
        ctx.font = `700 ${(7.4 + zp * 3.2).toFixed(1)}px "Be Vietnam Pro", sans-serif`;
        ctx.fillText(i === 0 ? "z" : "Z", zx, zy);
      }
    }
    ctx.restore();
    return;
  }

  const _sd = getChiikawaRoundDims(16.6, 9.7);
  const rx = _sd.rx;
  const ry = _sd.ry;
  const breath = Math.sin(clock * 2.4) * 0.06;
  const earDroop = cid === "usagi" ? 0.56 : isMomonga ? 0.36 : 0.45;
  const scaleY = 1 + breath - (isMomonga ? 0.20 : 0.26);
  const scaleX = 1 - breath * 0.4 + (isMomonga ? 0.14 : 0.20);

  ctx.save();
  ctx.translate(x, y);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (showShadow) {
    ctx.fillStyle = "rgba(0, 0, 0, 0.28)";
    ctx.beginPath();
    ctx.ellipse(0, 1.4, isMomonga ? 19.8 : 19.2, 2.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.save();
  ctx.scale(scaleX, scaleY);
  if (typeof drawChiikawaSprite === "function" && drawChiikawaSprite(ctx, cid, { targetBodyW: cid === "usagi" ? 29.2 : 34.0, yOffset: 1.8, expr: cid === "hachiware" ? "sleepyPajama" : (cid === "momonga" ? "sleepy" : "sleep"), clock })) {
    ctx.restore();
    if (!hideZ) {
      const zCol = zColor && /^\d/.test(zColor) ? `rgb(${zColor})` : (zColor || "#7F6760");
      ctx.fillStyle = zCol;
      for (let i = 0; i < 2; i++) {
        const zp = ((clock * 0.45) + i * 0.5) % 1;
        const zx = 11 + zp * 6.5;
        const zy = -20 - zp * 11;
        ctx.globalAlpha = Math.sin(zp * Math.PI) * 0.82;
        ctx.font = `700 ${(7.5 + zp * 3.5).toFixed(1)}px "Be Vietnam Pro", sans-serif`;
        ctx.fillText(i === 0 ? "z" : "Z", zx, zy);
      }
    }
    ctx.restore();
    return;
  }

  // Riêng Momonga: vẽ gốc đuôi bông vòng từ sau hông phải trước khi tô thân
  if (isMomonga) {
    const tailFill = pal.tail || "#B5E2FA";
    const tailHi = pal.tailHi || "#DCF3FE";
    const tailPulse = 1 + Math.sin(clock * 2.4 - 0.4) * 0.032;
    ctx.save();
    ctx.translate(rx * 0.72, -ry * 0.58);
    ctx.scale(tailPulse, tailPulse);
    ctx.fillStyle = tailFill;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.ellipse(4.8, -1.6, 7.6, 6.8, 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = tailHi;
    ctx.beginPath();
    ctx.ellipse(3.6, -3.2, 4.2, 3.6, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(4.8, -1.6, 7.6, 6.8, 0.22, 0, Math.PI * 2);
    ctx.stroke();
    // Vài tia lông xù phía sau vòng đuôi
    ctx.lineWidth = 1.05;
    [
      [10.2, -5.6, 12.6, -7.0],
      [12.0, -1.6, 14.6, -1.8],
      [11.0, 2.6, 13.4, 3.8],
    ].forEach(([x1, y1, x2, y2]) => {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    });
    ctx.restore();
  }

  // PASS 1 & 2: Silhouette chuẩn nhân vật Chiikawa (bẹp xuống giấu chân y hệt Nori)
  const sleepGeom = { rx, ry, earDroop, legVis: 0, showArms: false, armWave: 0, paws: [] };
  paintChiikawaUnifiedSilhouette(ctx, cid, sleepGeom, "outline", pal, ink);
  paintChiikawaUnifiedSilhouette(ctx, cid, sleepGeom, "fill", pal, ink);
  drawChiikawaHeadMarkings(ctx, cid, rx, ry, 0, ink, earDroop, false);

  // Mũ ngủ ban đêm cho Chiikawa & Hachiware (không che tai dài Usagi, không đội lên Momonga)
  if (showCap && cid !== "usagi" && !isMomonga) {
    ctx.save();
    ctx.translate(-1.5, -ry * 1.84);
    ctx.rotate(-0.18);
    ctx.fillStyle = cid === "hachiware" ? "#6FAEE0" : "#F28EA8";
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.moveTo(-5.5, 1.2);
    ctx.quadraticCurveTo(-1.0, -7.2, 7.2, -3.5);
    ctx.quadraticCurveTo(3.2, -0.4, 4.8, 1.4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.arc(7.6, -3.4, 2.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Khuôn mặt ngủ y hệt Nori (mắt nhắm ︶ ︶, má hồng ///, miệng ω + bong bóng mũi)
  ctx.save();
  const faceY = isMomonga ? -ry * 1.04 + 1.2 : (cid === "usagi" ? -ry * 1.03 : -ry * 1.05) + 1.8;
  ctx.translate(0, faceY);
  drawChiikawaCheeks(ctx, 0.72, isMomonga ? 0.96 : 0.90, cid);
  ctx.strokeStyle = pal.mouthLine;
  ctx.lineWidth = 1.55;
  ctx.beginPath();
  ctx.arc(-5.3, -0.7, 2.0, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(5.3, -0.7, 2.0, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  if (!isMomonga) {
    drawChiikawaMouth(ctx, pal, { type: "w", my: 1.35, w: 1.85, withChin: false });
    const bubR = 1.7 + (Math.sin(clock * 2.4) * 0.5 + 0.5) * 1.9;
    ctx.fillStyle = "rgba(180, 232, 255, 0.55)";
    ctx.strokeStyle = pal.mouthLine;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.arc(3.8, 1.15, bubR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
    ctx.beginPath();
    ctx.arc(3.8 - bubR * 0.3, 1.15 - bubR * 0.3, bubR * 0.28, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Riêng Momonga: phần đuôi bông xanh to cuộn ôm ngang ngay trước cằm/mõm để Momonga rúc đầu vào đuôi ngủ cực êm!
  if (isMomonga) {
    const tailFill = pal.tail || "#B5E2FA";
    const tailHi = pal.tailHi || "#DCF3FE";
    const tailPulse = 1 + Math.sin(clock * 2.4 - 0.5) * 0.032;
    ctx.save();
    ctx.translate(1.5, -ry * 0.30);
    ctx.scale(tailPulse, tailPulse);

    const traceFrontTail = () => {
      ctx.beginPath();
      ctx.moveTo(-11.4, 2.8);
      ctx.bezierCurveTo(-13.8, -1.6, -10.8, -6.2, -5.2, -6.6);
      ctx.bezierCurveTo(0.4, -7.8, 7.6, -6.6, 12.2, -3.4);
      ctx.bezierCurveTo(15.2, -1.0, 14.8, 3.6, 9.6, 4.4);
      ctx.bezierCurveTo(3.2, 5.2, -7.2, 5.0, -11.4, 2.8);
      ctx.closePath();
    };
    traceFrontTail();
    ctx.fillStyle = tailFill;
    ctx.fill();

    ctx.fillStyle = tailHi;
    ctx.beginPath();
    ctx.ellipse(-1.2, -1.4, 7.0, 2.8, -0.06, 0, Math.PI * 2);
    ctx.fill();

    traceFrontTail();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.9;
    ctx.stroke();

    // Các tia lông bông mềm đặc trưng trên đuôi Momonga
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.05;
    [
      [-12.2, -0.8, -14.6, -1.6],
      [-9.0, -5.2, -10.8, -7.2],
      [-2.8, -6.8, -3.4, -9.0],
      [4.2, -6.4, 5.2, -8.6],
      [10.8, -4.4, 13.2, -5.8],
      [14.2, -0.4, 16.6, -0.2],
    ].forEach(([x1, y1, x2, y2]) => {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    });
    ctx.restore();
  }

  ctx.restore(); // end scale

  // Chữ z Z bay lên nhẹ nhàng giống hệt Nori
  const zBaseCol = zColor || (typeof isDarkTheme === "function" && isDarkTheme() ? "226, 238, 255" : "90, 72, 54");
  for (let i = 0; i < 2; i++) {
    const p = ((clock * 0.42) + i * 0.5) % 1;
    const alpha = Math.sin(p * Math.PI) * 0.85;
    if (alpha <= 0.04) continue;
    ctx.save();
    ctx.fillStyle = `rgba(${zBaseCol}, ${alpha.toFixed(2)})`;
    ctx.font = `700 ${(7 + p * 3).toFixed(1)}px sans-serif`;
    ctx.fillText(i === 0 ? "z" : "Z", 12 + p * 8 + Math.sin(p * 5) * 1.5, -16 - p * 14);
    ctx.restore();
  }

  ctx.restore();
}

// =========================================================================
// ANOKO (あのこ) — CHIMERA TÌM KIẾM CHUẨN TẬP 330 + ĐUÔI RỒNG XANH LÁ!
// Mặt tròn xù 3 chỏm má · Sừng đào giữa trán · 2 chấm mày nhỏ · Mắt oval tròng xám tím nhìn vào trong · Má hồng /// · Tay bông gập · Đuôi rồng xanh có gai & đốt bụng!
// =========================================================================
function drawAnokoSearchCharacter(ctx, opts = {}) {
  const {
    x = 110,
    y = 48,
    dir = 1,
    gait = 0,
    moveMix = 0,
    lookDir = 0,
    clock = 0,
    isPetting = false,
    isBlink = false,
    tailSide: optTailSide = null,
  } = opts || {};

  const pal = getChiikawaCharPalette("anoko");
  const ink = pal.ink;
  const bounce = moveMix ? Math.pow(Math.abs(Math.sin(gait)), 0.76) * 2.55 : 0;
  const stepSq = moveMix ? -Math.cos(gait * 2) * 0.052 : Math.sin(clock * 2.8) * 0.022;
  const extraSq = opts && typeof opts.extraSq === "number" ? opts.extraSq : 0;
  const tilt = isPetting ? Math.sin(clock * 6.8) * 0.065 : moveMix ? dir * 0.068 + Math.sin(gait) * 0.045 : Math.sin(clock * 2.2) * 0.025;
  const sq = (isPetting ? -0.085 + Math.sin(clock * 3.0) * 0.022 : stepSq) + extraSq;
  const rx = 13.6;
  const ry = 12.2;
  const wave = Math.sin(clock * (isPetting ? 12 : moveMix ? 8.5 : 4.2)) * 0.18;
  const tailSide = optTailSide === 1 || optTailSide === -1 ? optTailSide : (dir >= 0 ? -1 : 1);
  const tailWag = Math.sin(clock * (isPetting ? 11.5 : moveMix ? 9.2 : 4.6)) * (isPetting ? 0.24 : moveMix ? 0.21 : 0.14);

  ctx.save();
  ctx.translate(x, y - bounce);
  ctx.rotate(tilt);
  ctx.scale(1 - sq * 0.55, 1 + sq);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // 1. Bóng mềm dưới chân
  ctx.fillStyle = "rgba(0, 0, 0, 0.18)";
  ctx.beginPath();
  ctx.ellipse(0, 1.4, rx * 0.94, 2.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // 2. ĐUÔI RỒNG XANH LÁ (thu ngắn gọn cân đối với thân Anoko, vẫy mượt theo nhịp!)
  ctx.save();
  ctx.translate(tailSide * rx * 0.58, -ry * 0.42);
  ctx.rotate(tailSide * (0.04 + tailWag));
  ctx.scale(tailSide, 1);

  // 3 gai sống lưng xanh đậm gọn dọc mép trên đuôi rồng
  ctx.fillStyle = pal.tailSpine || "#5D8E52";
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.65;
  [
    [[4.0, -3.4], [5.5, -6.5], [7.6, -4.1]],
    [[7.8, -4.4], [9.7, -7.8], [11.5, -5.3]],
    [[11.3, -5.8], [13.2, -9.2], [14.7, -7.1]],
  ].forEach(([p0, p1, p2]) => {
    ctx.beginPath();
    ctx.moveTo(p0[0], p0[1]);
    ctx.lineTo(p1[0], p1[1]);
    ctx.lineTo(p2[0], p2[1]);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });

  // Thân đuôi rồng uốn cong gọn gàng
  const traceDragonTail = () => {
    ctx.beginPath();
    ctx.moveTo(0, -3.6);
    ctx.bezierCurveTo(5.6, -3.1, 11.2, -4.8, 14.8, -8.8);
    ctx.quadraticCurveTo(16.7, -11.0, 17.6, -12.6);
    ctx.quadraticCurveTo(18.6, -11.6, 17.5, -8.2);
    ctx.bezierCurveTo(15.8, -2.5, 9.8, 2.5, 0, 2.4);
    ctx.closePath();
  };
  traceDragonTail();
  ctx.fillStyle = pal.tailGreen || "#76AA69";
  ctx.fill();

  // Bụng đuôi xanh kem nhạt + đốt vằn bụng (clip gọn trong thân đuôi)
  ctx.save();
  traceDragonTail();
  ctx.clip();
  ctx.fillStyle = pal.tailBelly || "#D4E6AA";
  ctx.beginPath();
  ctx.moveTo(0, -0.4);
  ctx.bezierCurveTo(6.2, 0.1, 12.0, -1.8, 17.4, -8.4);
  ctx.lineTo(19.2, -7.0);
  ctx.lineTo(13.0, 4.8);
  ctx.lineTo(-2.0, 4.5);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  ctx.moveTo(1.0, -0.3);
  ctx.bezierCurveTo(6.6, 0.1, 12.2, -1.9, 17.1, -8.2);
  ctx.stroke();

  // Các vằn đốt bụng rồng
  ctx.lineWidth = 1.05;
  [
    [4.4, -0.1, 5.1, 2.6],
    [7.8, -0.4, 8.6, 2.1],
    [11.2, -1.5, 12.2, 0.9],
    [14.2, -3.8, 15.3, -1.8],
  ].forEach(([x1, y1, x2, y2]) => {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  });
  ctx.restore();

  // Viền mực sắc nét cho đuôi rồng
  traceDragonTail();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.95;
  ctx.stroke();
  ctx.restore();

  // 3. THÂN BÔNG XÙ 3 CHỎM MÁ MỖI BÊN (chuẩn Tập 330)
  const traceAnokoBody = () => {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(rx * 0.86, 0, rx * 1.02, -ry * 0.24, rx * 0.96, -ry * 0.62);
    // 3 chỏm lông má phải (chỏm giữa rộng nhất đúng Tập 330)
    ctx.quadraticCurveTo(rx * 1.16, -ry * 0.78, rx * 1.03, -ry * 0.94);
    ctx.quadraticCurveTo(rx * 1.24, -ry * 1.14, rx * 1.04, -ry * 1.32);
    ctx.quadraticCurveTo(rx * 1.12, -ry * 1.50, rx * 0.86, -ry * 1.60);
    ctx.bezierCurveTo(rx * 0.70, -ry * 1.88, rx * 0.40, -ry * 1.98, 0, -ry * 1.98);
    ctx.bezierCurveTo(-rx * 0.40, -ry * 1.98, -rx * 0.70, -ry * 1.88, -rx * 0.86, -ry * 1.60);
    // 3 chỏm lông má trái
    ctx.quadraticCurveTo(-rx * 1.12, -ry * 1.50, -rx * 1.04, -ry * 1.32);
    ctx.quadraticCurveTo(-rx * 1.24, -ry * 1.14, -rx * 1.03, -ry * 0.94);
    ctx.quadraticCurveTo(-rx * 1.16, -ry * 0.78, -rx * 0.96, -ry * 0.62);
    ctx.bezierCurveTo(-rx * 1.02, -ry * 0.24, -rx * 0.86, 0, 0, 0);
    ctx.closePath();
  };

  // 2 tai gấu tròn nhỏ hơi chếch 2 góc đỉnh đầu (Tập 330)
  const traceAnokoEar = (side) => {
    ctx.beginPath();
    ctx.ellipse(side * rx * 0.60, -ry * 1.88, 3.1, 2.85, side * 0.34, 0, Math.PI * 2);
  };

  // 4 chân múp đi đều nhịp đồng bộ bộ tứ Chiikawa
  const paws = [];
  for (let k = 0; k < 4; k++) {
    const frac = (k / 3) * 2 - 1;
    const baseX = frac * (rx * 0.60);
    const phase = gait + k * 1.45;
    paws.push({
      x: baseX + Math.sin(phase) * 2.2 * moveMix,
      y: 0.35 - Math.max(0, -Math.cos(phase)) * 1.7 * moveMix,
      rw: 2.25,
      rh: 2.75,
      rot: Math.sin(phase) * 0.22 * moveMix,
    });
  }

  // 2-Pass Silhouette Union (viền mực 4.2 liền mạch + tô lông trắng ấm)
  const paintAnokoPass = (mode) => {
    const apply = () => {
      if (mode === "outline") {
        ctx.fillStyle = ink;
        ctx.strokeStyle = ink;
        ctx.lineWidth = 4.2;
        ctx.stroke();
        ctx.fill();
      } else {
        ctx.fillStyle = pal.body || "#F4F0EC";
        ctx.fill();
      }
    };
    traceAnokoEar(-1); apply();
    traceAnokoEar(1); apply();
    paws.forEach((p) => {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.beginPath();
      ctx.ellipse(0, 0, p.rw, p.rh, 0, 0, Math.PI * 2);
      apply();
      ctx.restore();
    });
    // Tay vẫy nhẹ phía ngược kính lúp
    const armSide = tailSide;
    ctx.save();
    ctx.translate(armSide * rx * 0.86, -ry * 0.82);
    ctx.rotate(armSide * (0.48 + wave));
    ctx.beginPath();
    ctx.ellipse(armSide * 2.5, -0.9, 3.8, 2.3, 0, 0, Math.PI * 2);
    apply();
    ctx.restore();

    traceAnokoBody(); apply();
  };

  paintAnokoPass("outline");
  paintAnokoPass("fill");

  // 3 chấm vuốt hồng đào cực nhỏ dễ thương ở bàn tay vẫy
  {
    const armSide = tailSide;
    ctx.save();
    ctx.translate(armSide * rx * 0.86, -ry * 0.82);
    ctx.rotate(armSide * (0.48 + wave));
    ctx.fillStyle = pal.pawPink || "#E8A286";
    [-1.1, 0, 1.1].forEach((oy) => {
      ctx.beginPath();
      ctx.arc(armSide * 5.4, -0.9 + oy, 0.65, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  // Hai tay bông gập phồng hình đám mây trước ngực (chuẩn Tập 330)
  ctx.fillStyle = pal.body || "#F4F0EC";
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.45;
  ctx.beginPath();
  ctx.moveTo(-6.6, -1.6);
  ctx.bezierCurveTo(-7.2, -5.8, -2.4, -7.2, 0, -4.6);
  ctx.bezierCurveTo(2.4, -7.2, 7.2, -5.8, 6.6, -1.6);
  ctx.stroke();

  // 4. KHUÔN MẶT ANOKO CHUẨN TẬP 330 (khóa tâm gọn, không lệch mắt ra ngoài viền)
  const faceShift = 0;
  ctx.save();
  ctx.translate(faceShift, -ry * 1.18);

  // Sừng giọt nước màu cam đào giữa trán
  ctx.fillStyle = pal.horn || "#DE916E";
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(0, -7.4);
  ctx.quadraticCurveTo(2.1, -4.8, 1.5, -3.7);
  ctx.quadraticCurveTo(0, -3.0, -1.5, -3.7);
  ctx.quadraticCurveTo(-2.1, -4.8, 0, -7.4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 2 chấm mày siêu mảnh trên khóe mắt (đặc trưng Tập 330)
  ctx.fillStyle = ink;
  ctx.beginPath();
  ctx.arc(-3.9, -3.7, 0.54, 0, Math.PI * 2);
  ctx.arc(3.9, -3.7, 0.54, 0, Math.PI * 2);
  ctx.fill();

  // Má hồng + 4 gạch chéo //// mảnh chuẩn nét Nagano
  [-8.7, 8.7].forEach((cx0) => {
    ctx.fillStyle = "#F6B0BE";
    ctx.globalAlpha = isPetting ? 0.86 : 0.74;
    ctx.beginPath();
    ctx.ellipse(cx0, 2.2, 2.55, 1.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = "#C46A7E";
    ctx.lineWidth = 0.72;
    [-1.35, -0.45, 0.45, 1.35].forEach((dx) => {
      ctx.beginPath();
      ctx.moveTo(cx0 + dx + 0.32, 1.42);
      ctx.lineTo(cx0 + dx - 0.32, 2.95);
      ctx.stroke();
    });
  });

  // Đôi mắt oval ngang + tròng xám tím lớn liếc nhẹ vào trong (chuẩn Tập 330)
  if (isPetting) {
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.55;
    ctx.beginPath();
    ctx.arc(-5.6, -0.65, 2.2, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(5.6, -0.65, 2.2, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  } else if (isBlink) {
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.55;
    ctx.beginPath();
    ctx.moveTo(-8.4, 0.2); ctx.lineTo(-3.4, 0.2);
    ctx.moveTo(3.4, 0.2); ctx.lineTo(8.4, 0.2);
    ctx.stroke();
  } else {
    [-5.7, 5.7].forEach((ex, idx) => {
      const inward = idx === 0 ? 0.95 : -0.95;
      ctx.save();
      ctx.translate(ex, 0.1);
      // Tròng trắng oval ngang
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.ellipse(0, 0, 3.45, 2.65, 0, 0, Math.PI * 2);
      ctx.fill();

      // Clip tròng xám tím lớn vào trong mắt
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(0, 0, 3.45, 2.65, 0, 0, Math.PI * 2);
      ctx.clip();

      const ix = inward;
      ctx.fillStyle = pal.iris || "#C2BBC4";
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.arc(ix, 0.15, 2.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Mảng phản sáng trắng bầu nửa trên tròng mắt Anoko (đồng bộ kiểu mắt long lanh Nagano!)
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.ellipse(ix, -0.68, 1.45, 0.88, 0, 0, Math.PI * 2);
      ctx.fill();

      // Vệt sáng cong mảnh ôm sát viền dưới tròng mắt Anoko
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 0.72;
      ctx.beginPath();
      ctx.arc(ix, 0.25, 1.38, 0.20 * Math.PI, 0.80 * Math.PI);
      ctx.stroke();
      ctx.restore();

      // Viền oval ngoài của mắt
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(0, 0, 3.45, 2.65, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    });
  }

  // Mũi tam giác bé xíu + miệng ω + nét môi dưới (Tập 330)
  ctx.fillStyle = ink;
  ctx.beginPath();
  ctx.moveTo(-0.65, 1.65);
  ctx.lineTo(0.65, 1.65);
  ctx.lineTo(0, 2.45);
  ctx.closePath();
  ctx.fill();

  drawChiikawaMouth(ctx, pal, { type: "w", my: isPetting ? 2.45 : 2.15, w: 2.05, openSmile: isPetting });

  if (!isPetting) {
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(-0.85, 4.25);
    ctx.quadraticCurveTo(0, 4.85, 0.85, 4.25);
    ctx.stroke();
  }

  ctx.restore();
  ctx.restore();
}

function drawChiikawaDesk(ctx, lx, ly, clock, leftSlap = 0, rightSlap = 0, isCeleb = false) {
  const isDk = typeof isDarkTheme === "function" && isDarkTheme();
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Đế bàn phím laptop pastel sạch sẽ
  ctx.fillStyle = isDk ? "#324566" : "#FFE6ED";
  ctx.strokeStyle = "#3D302B";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(lx - 2, ly - 3.2, 15.5, 3.2, 1.2);
  ctx.fill();
  ctx.stroke();

  // Màn hình laptop nghiêng nhẹ phát sáng xanh trời Hachiware
  ctx.fillStyle = isDk ? "#5CB3F8" : "#8CC8F2";
  ctx.beginPath();
  ctx.moveTo(lx + 11.2, ly - 3.2);
  ctx.lineTo(lx + 15.2, ly - 15.0);
  ctx.lineTo(lx + 18.0, ly - 14.5);
  ctx.lineTo(lx + 14.0, ly - 3.2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Ánh sáng dịu hắt từ màn hình
  const glowA = 0.14 + 0.08 * Math.sin(clock * 12);
  ctx.fillStyle = `rgba(130, 206, 255, ${glowA.toFixed(3)})`;
  ctx.beginPath();
  ctx.moveTo(lx + 11.8, ly - 13.8);
  ctx.lineTo(lx - 3, ly - 18.5);
  ctx.lineTo(lx - 3, ly - 3);
  ctx.lineTo(lx + 10.8, ly - 3);
  ctx.closePath();
  ctx.fill();

  // Tia va chạm đỏ gõ phím chuẩn anime Chiikawa (Tập 324-325) mỗi nhịp đập phím!
  if (!isCeleb && (leftSlap || rightSlap)) {
    ctx.strokeStyle = "#E85A6B";
    ctx.lineWidth = 1.15;
    const sx = lx + (leftSlap ? 0.2 : 3.2);
    const sy = ly - 4.4;
    [[-2.2, -1.8, -3.6, -3.2], [0.2, -2.4, 0.3, -4.3], [2.4, -1.7, 3.8, -3.0]].forEach(([x1, y1, x2, y2]) => {
      ctx.beginPath();
      ctx.moveTo(sx + x1, sy + y1);
      ctx.lineTo(sx + x2, sy + y2);
      ctx.stroke();
    });
  }


  if (isCeleb) {
    const flashP = Math.max(0, 1 - ((clock * 2.2) % 1) * 1.6);
    if (flashP > 0.05) {
      const fg = ctx.createRadialGradient(lx + 12, ly - 15, 1, lx + 12, ly - 15, 15 * flashP + 4);
      fg.addColorStop(0, `rgba(255, 255, 255, ${(0.95 * flashP).toFixed(2)})`);
      fg.addColorStop(0.45, `rgba(130, 210, 255, ${(0.55 * flashP).toFixed(2)})`);
      fg.addColorStop(1, "rgba(130, 210, 255, 0)");
      ctx.fillStyle = fg;
      ctx.beginPath(); ctx.arc(lx + 12, ly - 15, 15 * flashP + 4, 0, Math.PI * 2); ctx.fill();
    }
    if (typeof drawNoriSparkle === "function") {
      drawNoriSparkle(ctx, lx + 14, ly - 18, 3.4, 0.95);
    }
  }
  ctx.restore();
}


function drawExactNoriDefaultFace(ctx, pal, faceDir = 0, blink = false, eyeOverride = null, forceWhiteRim = false) {
  const isCk = pal && pal.id === "chiikawa";
  const isUsagi = pal && pal.id === "usagi";
  const isCkSurf = typeof isChiikawaSurface === "function" && isChiikawaSurface();
  if (!isCkSurf && !isCk && !isUsagi) {
    ctx.fillStyle = pal.cheek;
    ctx.globalAlpha = 0.48;
    ctx.beginPath();
    ctx.ellipse(-8.4, 1.6, 2.0, 1.2, 0, 0, Math.PI * 2);
    ctx.ellipse(8.4, 1.6, 2.0, 1.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  if (blink) {
    ctx.strokeStyle = pal.mouthLine;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(-7.0, 0);
    ctx.lineTo(-4.0, 0);
    ctx.moveTo(4.0, 0);
    ctx.lineTo(7.0, 0);
    ctx.stroke();
  } else {
    const rX = isCk ? 2.25 : isUsagi ? 2.02 : isCkSurf ? 2.22 : 2.05;
    const rY = isCk ? 2.34 : isUsagi ? 2.12 : isCkSurf ? 2.30 : 2.3;
    const exOff = isCk ? 4.90 : isUsagi ? 4.45 : isCkSurf ? 4.90 : 5.8;
    [-exOff, exOff].forEach((ex) => {
      const ey = isCk || isUsagi || isCkSurf ? -0.95 : -0.25;
      if (isCk || isUsagi || isCkSurf) {
        // Không đẩy mắt lệch ra ngoài trong theme Chiikawa!
        drawChiikawaExactEye(ctx, pal, ex, ey, rX, rY, false);
        return;
      }
      if (pal.isBlack || forceWhiteRim) {
        ctx.fillStyle = "#FFFDF7";
        ctx.beginPath();
        ctx.ellipse(ex, ey, rX * 1.05, rY * 1.05, 0, 0, Math.PI * 2);
        ctx.fill();
        if (pal.id === "white") {
          ctx.strokeStyle = "rgba(62, 60, 68, 0.26)";
          ctx.lineWidth = 0.65;
          ctx.stroke();
        }
        ctx.fillStyle = eyeOverride || (pal.isBlack ? "#1D1F28" : pal.eye);
        ctx.beginPath();
        ctx.ellipse(ex + faceDir * 0.3, ey, rX * 0.65, rY * 0.68, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = pal.eyeShine || "#FFFFFF";
        ctx.beginPath();
        ctx.arc(ex - rX * 0.34, ey - rY * 0.34, 0.65, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = eyeOverride || pal.eye;
        ctx.beginPath();
        ctx.ellipse(ex, ey, rX, rY, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = pal.eyeShine || "#FFFFFF";
        ctx.beginPath();
        ctx.arc(ex - rX * 0.32, ey - rY * 0.34, 0.65, 0, Math.PI * 2);
        ctx.fill();
        if (isCk || isUsagi) {
          ctx.beginPath();
          ctx.arc(ex + rX * 0.28, ey + rY * 0.34, isUsagi ? 0.36 : 0.42, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    });
  }

  ctx.strokeStyle = pal.mouthLine;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (isCk || isUsagi || (typeof isChiikawaSurface === "function" && isChiikawaSurface())) {
    drawChiikawaMouth(ctx, pal, { type: "w", my: isCk ? 0.76 : 0.52, w: isCk ? 1.72 : 2.10, withChin: isCk });
  } else {
    ctx.lineWidth = 1.55;
    ctx.beginPath();
    ctx.moveTo(-2.75, 0.8);
    ctx.quadraticCurveTo(-1.375, 2.8, 0, 1.1);
    ctx.quadraticCurveTo(1.375, 2.8, 2.75, 0.8);
    ctx.stroke();
  }
}

// Vẽ bé mèo Nori ngủ Y HỆT 100% con ở Tủ sách (nằm dẹt giấu chân, tai cụp, mũ ngủ xanh cục bông trắng, mắt nhắm, miệng w, bong bóng mũi phồng xẹp + chữ z bay)
function drawExactSleepingNori(ctx, opts) {
  if (isChiikawaSurface()) {
    drawChiikawaSleeping(ctx, (opts && opts.chiikawaChar) || "chiikawa", opts);
    return;
  }
  const {
    x = 0,
    y = 0,
    clock = 0,
    showShadow = false,
    zColor = null,
  } = opts || {};

  const { pal, outlineCol } = getExactNoriPalette();
  const rx = 16.6;
  const ry = 9.7;
  const earDroop = 0.45;
  const breath = Math.sin(clock * 2.4) * 0.06;
  const scaleY = 1 + breath - 0.26;
  const scaleX = 1 - breath * 0.4 + 0.2;

  ctx.save();
  ctx.translate(x, y);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (showShadow) {
    ctx.fillStyle = "rgba(0, 0, 0, 0.28)";
    ctx.beginPath();
    ctx.ellipse(0, 1.4, 19.2, 2.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.save();
  ctx.scale(scaleX, scaleY);

  const traceBody = () => {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(rx * 0.9, 0, rx * 1.12, -ry * 0.24, rx * 1.02, -ry * 0.96);
    ctx.bezierCurveTo(rx * 0.92, -ry * 1.66, rx * 0.55, -ry * 1.92, 0, -ry * 1.92);
    ctx.bezierCurveTo(-rx * 0.55, -ry * 1.92, -rx * 0.92, -ry * 1.66, -rx * 1.02, -ry * 0.96);
    ctx.bezierCurveTo(-rx * 1.12, -ry * 0.24, -rx * 0.9, 0, 0, 0);
    ctx.closePath();
  };

  const traceEar = (side) => {
    const bx1 = side * rx * 0.2;
    const bx2 = side * rx * 0.86;
    const by1 = -ry * 1.64;
    const by2 = -ry * 1.16;
    const tx = side * rx * (0.64 + earDroop * 0.12);
    const ty = -ry * 2.38 + earDroop * 4.0;
    ctx.beginPath();
    ctx.moveTo(bx1, by1);
    ctx.quadraticCurveTo(side * rx * 0.42, ty - 0.5, tx, ty);
    ctx.quadraticCurveTo(side * rx * 0.92, ty + 1.3, bx2, by2);
    ctx.closePath();
  };

  // PASS 1: Viền ngoài đồng nhất (không vẽ chân vì mèo nằm dẹt giấu chân y hệt tab Tủ sách)
  ctx.fillStyle = outlineCol;
  ctx.strokeStyle = outlineCol;
  ctx.lineWidth = 4.2;
  traceEar(-1); ctx.stroke(); ctx.fill();
  traceEar(1); ctx.stroke(); ctx.fill();
  traceBody(); ctx.stroke(); ctx.fill();

  // PASS 2: Màu thân + tai
  ctx.fillStyle = pal.body;
  traceEar(-1); ctx.fill();
  traceEar(1); ctx.fill();
  traceBody(); ctx.fill();

  // PASS 3: Bụng trắng
  ctx.save();
  traceBody();
  ctx.clip();
  ctx.fillStyle = pal.belly;
  ctx.beginPath();
  ctx.ellipse(0, 1.5, rx * 0.46, ry * 0.68, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (isWizardSurface()) {
    drawNoriWizardScarf(ctx, rx, ry, 0, outlineCol, clock, false, (opts && opts.wizardChar) || getWizardCharForSlot("main"));
  } else if (isLotrSurface()) {
    drawNoriLotrCloak(ctx, rx, ry, 0, outlineCol, clock, false);
  } else if (isDarthVaderNori()) {
    drawNoriDarthVaderSuit(ctx, rx, ry, 0, outlineCol, clock, false, false);
  }

  // Mũ ngủ xanh kèm cục bông trắng (hoặc mũ ngủ phù thủy / mũ ngủ xanh rêu Trung Địa)
  const isWzSleep = isWizardSurface();
  const isLtSleep = isLotrSurface();
  const wpSl = isWzSleep ? getWizardPropPalette() : null;
  const lpSl = isLtSleep ? getLotrPropPalette() : null;
  ctx.save();
  ctx.translate(-1.5, -ry * 1.85);
  ctx.rotate(-0.18);
  ctx.fillStyle = isWzSleep ? wpSl.scarfA : isLtSleep ? lpSl.cloak : "#5A7FD6";
  ctx.strokeStyle = outlineCol;
  ctx.lineWidth = 1.45;
  ctx.beginPath();
  ctx.moveTo(-5.5, 1.2);
  ctx.quadraticCurveTo(-1.0, -7.2, 7.2, -3.5);
  ctx.quadraticCurveTo(3.2, -0.4, 4.8, 1.4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  if (isWzSleep || isLtSleep) {
    ctx.fillStyle = isWzSleep ? wpSl.goldHi : lpSl.ringHi;
    ctx.beginPath();
    ctx.arc(-0.8, -2.1, 0.9, 0, Math.PI * 2);
    ctx.arc(2.6, -2.5, 0.7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = isWzSleep ? wpSl.gold : isLtSleep ? lpSl.ring : "#FFFFFF";
  ctx.beginPath();
  ctx.arc(7.6, -3.4, 2.0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // PASS 4: Khuôn mặt ngủ y hệt tab Tủ sách (mắt nhắm cong, miệng w, bong bóng mũi phồng xẹp)
  ctx.save();
  ctx.translate(0, -ry * 1.14 + 1.8);
  ctx.strokeStyle = pal.mouthLine;
  ctx.lineWidth = 1.65;
  ctx.beginPath();
  ctx.arc(-5.4, -0.65, 2.05, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(5.4, -0.65, 2.05, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  // Miệng w nhỏ hạ gọn dưới mắt nhắm
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-2.1, 1.65);
  ctx.quadraticCurveTo(-1.05, 3.55, 0, 2.0);
  ctx.quadraticCurveTo(1.05, 3.55, 2.1, 1.65);
  ctx.stroke();

  // Bong bóng mũi phồng xẹp
  const bubR = 1.8 + (Math.sin(clock * 2.4) * 0.5 + 0.5) * 2.0;
  ctx.fillStyle = "rgba(180, 232, 255, 0.55)";
  ctx.strokeStyle = pal.mouthLine;
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.arc(3.8, 1.2, bubR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
  ctx.beginPath();
  ctx.arc(3.8 - bubR * 0.3, 1.2 - bubR * 0.3, bubR * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.restore(); // end scale

  // Chữ z bay lên nhẹ nhàng giống hệt tab Tủ sách
  const zBaseCol = zColor || (typeof isDarkTheme === "function" && isDarkTheme() ? "232, 224, 210" : "90, 72, 54");
  for (let i = 0; i < 2; i++) {
    const p = ((clock * 0.42) + i * 0.5) % 1;
    const alpha = Math.sin(p * Math.PI) * 0.85;
    if (alpha <= 0.04) continue;
    ctx.save();
    ctx.fillStyle = `rgba(${zBaseCol}, ${alpha.toFixed(2)})`;
    ctx.font = `700 ${(7 + p * 3).toFixed(1)}px sans-serif`;
    ctx.fillText(i === 0 ? "z" : "Z", 12 + p * 8 + Math.sin(p * 5) * 1.5, -16 - p * 14);
    ctx.restore();
  }

  ctx.restore();
}

/* ============================================================
   1. MÈO GÁC KÉT (TAB CHI TIÊU — PHẢN ỨNG THEO HẠN MỨC THÁNG)
   ============================================================ */
// Tiện ích xoa đầu chung cho MỌI bé mèo (kéo tay ra chỗ khác vẫn giữ chạm màn hình vẫn tính đang xoa đầu!)
function bindUniversalCatPetting(el, opts = {}) {
  if (!el) return;
  let ptrId = null;
  let startX = 0;
  let startY = 0;
  let rubDist = 0;
  let isPetting = false;
  let holdTimer = null;
  let purrTimer = null;
  let suppressClickUntil = 0;

  const beginPet = () => {
    if (isPetting) return;
    isPetting = true;
    clearTimeout(holdTimer);
    holdTimer = null;
    if (typeof opts.onPetStart === "function") opts.onPetStart();
    const getChar = () => (typeof opts.charId === "function" ? opts.charId() : (opts.charId || ""));
    SFX.catPurr(0.7, getChar());
    clearInterval(purrTimer);
    purrTimer = setInterval(() => {
      if (isPetting) SFX.catPurr(0.65, getChar());
    }, 640);
  };

  const onWinMove = (e) => {
    if (ptrId === null || e.pointerId !== ptrId) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    rubDist += Math.hypot(dx, dy);
    startX = e.clientX;
    startY = e.clientY;
    if (!isPetting && rubDist > 8) {
      beginPet();
    }
  };

  const onWinUp = (e) => {
    if (ptrId === null || e.pointerId !== ptrId) return;
    if (opts.stopProp) e.stopPropagation();
    finishPet(false);
  };

  const onWinCancel = (e) => {
    if (ptrId === null || e.pointerId !== ptrId) return;
    finishPet(true);
  };

  const onVisHide = () => {
    if (document.hidden && (ptrId !== null || isPetting || purrTimer !== null)) {
      finishPet(true);
    }
  };

  const detachWin = () => {
    window.removeEventListener("pointermove", onWinMove);
    window.removeEventListener("pointerup", onWinUp);
    window.removeEventListener("pointercancel", onWinCancel);
    document.removeEventListener("visibilitychange", onVisHide);
  };

  const finishPet = (wasCancel) => {
    detachWin();
    clearTimeout(holdTimer);
    holdTimer = null;
    clearInterval(purrTimer);
    purrTimer = null;
    const wasPetting = isPetting;
    isPetting = false;
    ptrId = null;
    if (wasPetting) {
      suppressClickUntil = performance.now() + 180;
      if (typeof opts.onPetEnd === "function") opts.onPetEnd();
      return true;
    }
    if (!wasCancel && typeof opts.onTap === "function") {
      opts.onTap();
    }
    return false;
  };

  el.addEventListener("pointerdown", (e) => {
    if (state.catEnabled === false) return;
    if (typeof opts.shouldIgnore === "function" && opts.shouldIgnore(e)) return;
    if (ptrId !== null) finishPet(true);
    if (opts.stopProp) e.stopPropagation();
    e.preventDefault();
    ensureAudioCtx();
    ptrId = e.pointerId;
    startX = e.clientX;
    startY = e.clientY;
    rubDist = 0;
    isPetting = false;
    try { el.setPointerCapture(e.pointerId); } catch {}
    window.addEventListener("pointermove", onWinMove, { passive: true });
    window.addEventListener("pointerup", onWinUp);
    window.addEventListener("pointercancel", onWinCancel);
    document.addEventListener("visibilitychange", onVisHide);
    clearTimeout(holdTimer);
    holdTimer = setTimeout(() => {
      if (ptrId !== null) beginPet();
    }, 220);
  });

  el.addEventListener("click", (e) => {
    if (performance.now() < suppressClickUntil) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, true);
}

// Tư thế nằm ngửa khoái chí y hệt Mèo Kệ Sách (dùng chung cho Mèo Tủ Kính & Mèo Hạn Mức)
function drawExactBellyUpNori(ctx, opts = {}) {
  if (isChiikawaSurface()) {
    drawChiikawaBellyUp(ctx, (opts && opts.chiikawaChar) || "chiikawa", opts);
    return;
  }
  const { pal, outlineCol } = getExactNoriPalette();
  const x = opts.x ?? 40;
  const y = opts.y ?? 44;
  const clock = opts.clock ?? 0;
  const isPetting = Boolean(opts.isPetting);
  const scaleX = opts.scaleX ?? 1;
  const scaleY = opts.scaleY ?? 1;
  const wiggleSpeed = isPetting ? 11.5 : 6.2;
  const rock = Math.sin(clock * wiggleSpeed) * 0.11;
  const brx = 17.2;
  const bry = 9.5;

  ctx.save();
  ctx.translate(x, y - 0.8);
  ctx.rotate(rock);
  ctx.scale(scaleX, scaleY);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  const pawDefs = [
    { x: -brx * 0.62, y: -bry * 1.68, rw: 2.35, rh: 3.4, baseRot: -0.42, phase: 0 },
    { x: -brx * 0.24, y: -bry * 1.92, rw: 2.25, rh: 3.2, baseRot: -0.16, phase: 1.5 },
    { x: brx * 0.24, y: -bry * 1.92, rw: 2.25, rh: 3.2, baseRot: 0.16, phase: 3.1 },
    { x: brx * 0.62, y: -bry * 1.68, rw: 2.35, rh: 3.4, baseRot: 0.42, phase: 4.6 },
  ];

  const traceBellyBody = () => {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(brx * 0.92, 0, brx * 1.1, -bry * 0.3, brx * 1.0, -bry * 0.96);
    ctx.bezierCurveTo(brx * 0.9, -bry * 1.64, brx * 0.56, -bry * 1.88, 0, -bry * 1.88);
    ctx.bezierCurveTo(-brx * 0.56, -bry * 1.88, -brx * 0.9, -bry * 1.64, -brx * 1.0, -bry * 0.96);
    ctx.bezierCurveTo(-brx * 1.1, -bry * 0.3, -brx * 0.92, 0, 0, 0);
    ctx.closePath();
  };

  const traceFlippedEar = (side) => {
    const bx1 = side * brx * 0.56;
    const by1 = -bry * 0.12;
    const bx2 = side * brx * 0.94;
    const by2 = -bry * 0.68;
    const tx = side * (brx * 1.16);
    const ty = -bry * 0.06 + Math.sin(clock * wiggleSpeed + side) * 0.65;
    ctx.beginPath();
    ctx.moveTo(bx1, by1);
    ctx.quadraticCurveTo(side * brx * 0.98, ty + 1.1, tx, ty);
    ctx.quadraticCurveTo(side * brx * 1.12, by2 + 1.4, bx2, by2);
    ctx.closePath();
  };

  const paintBellyPass = (mode) => {
    const apply = () => {
      if (mode === "outline") {
        ctx.fillStyle = outlineCol;
        ctx.strokeStyle = outlineCol;
        ctx.lineWidth = 4.2;
        ctx.stroke();
        ctx.fill();
      } else {
        ctx.fillStyle = pal.body;
        ctx.fill();
      }
    };
    traceFlippedEar(-1); apply();
    traceFlippedEar(1); apply();
    pawDefs.forEach((p) => {
      const kick = Math.sin(clock * 13.0 + p.phase);
      const lift = kick * 1.45;
      const rot = p.baseRot + kick * 0.32;
      ctx.save();
      ctx.translate(p.x, p.y - lift);
      ctx.rotate(rot);
      ctx.beginPath();
      ctx.ellipse(0, 0, p.rw, p.rh, 0, 0, Math.PI * 2);
      apply();
      ctx.restore();
    });
    traceBellyBody();
    apply();
  };

  paintBellyPass("outline");
  paintBellyPass("fill");

  pawDefs.forEach((p) => {
    const kick = Math.sin(clock * 13.0 + p.phase);
    const lift = kick * 1.45;
    const rot = p.baseRot + kick * 0.32;
    ctx.save();
    ctx.translate(p.x, p.y - lift);
    ctx.rotate(rot);
    ctx.fillStyle = pal.cheek;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.ellipse(0, -1.0, 1.1, 0.9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  ctx.save();
  traceBellyBody();
  ctx.clip();
  const bellyPulse = Math.sin(clock * 5.0) * 0.45;
  ctx.fillStyle = pal.belly || "#FFFFFF";
  ctx.beginPath();
  ctx.ellipse(0, -bry * 1.48, brx * 0.56, bry * 0.62 + bellyPulse * 0.35, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(0, -bry * 0.62);
  ctx.scale(1, -1);

  ctx.fillStyle = pal.cheek;
  ctx.globalAlpha = 0.82;
  ctx.beginPath();
  ctx.ellipse(-8.0, 1.4, 2.4, 1.35, 0, 0, Math.PI * 2);
  ctx.ellipse(8.0, 1.4, 2.4, 1.35, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  ctx.strokeStyle = pal.mouthLine;
  ctx.lineWidth = 1.7;
  if (Math.sin(clock * 3.2) > -0.35) {
    ctx.beginPath();
    ctx.moveTo(-7.2, -1.8);
    ctx.lineTo(-4.5, -0.3);
    ctx.lineTo(-7.2, 1.2);
    ctx.moveTo(7.2, -1.8);
    ctx.lineTo(4.5, -0.3);
    ctx.lineTo(7.2, 1.2);
    ctx.stroke();
  } else {
    const drawPleadEye = (ex) => {
      ctx.fillStyle = pal.isBlack ? "#FFFDF7" : pal.eye;
      ctx.beginPath();
      ctx.ellipse(ex, -0.3, 2.15, 2.35, 0, 0, Math.PI * 2);
      ctx.fill();
      if (pal.isBlack) {
        ctx.fillStyle = "#1D1F28";
        ctx.beginPath();
        ctx.ellipse(ex, -0.3, 1.35, 1.45, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.arc(ex - 0.7, -1.0, 0.85, 0, Math.PI * 2);
      ctx.arc(ex + 0.6, 0.45, 0.45, 0, Math.PI * 2);
      ctx.fill();
    };
    drawPleadEye(-5.6);
    drawPleadEye(5.6);
  }

  ctx.fillStyle = pal.pink;
  ctx.strokeStyle = pal.mouthLine;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-2.6, 0.6);
  ctx.quadraticCurveTo(-1.3, 2.1, 0, 0.8);
  ctx.quadraticCurveTo(1.3, 2.1, 2.6, 0.6);
  ctx.bezierCurveTo(2.3, 3.6, -2.3, 3.6, -2.6, 0.6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  drawNoriWizardFaceGear(ctx, pal, clock, (opts && opts.wizardChar) || getWizardCharForSlot("main"));
  ctx.restore();

  const wAlpha = 0.3 + Math.abs(Math.sin(clock * wiggleSpeed)) * 0.35;
  ctx.strokeStyle = outlineCol;
  ctx.globalAlpha = wAlpha;
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  ctx.arc(-brx - 3.6, -bry * 0.95, 3.2, 0.72 * Math.PI, 1.28 * Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(brx + 3.6, -bry * 0.95, 3.2, -0.28 * Math.PI, 0.28 * Math.PI);
  ctx.stroke();

  ctx.restore();
}

function drawPettingHeartsOverlay(ctx, cx, topY, clock) {
  ctx.save();
  for (let k = 0; k < 3; k++) {
    const p = ((clock * 1.15) + k * 0.33) % 1;
    const hx = cx + (k - 1) * 10 + Math.sin(p * 6 + k) * 2.5;
    const hy = topY - p * 14;
    const sc = 0.72 + Math.sin(p * Math.PI) * 0.35;
    ctx.save();
    ctx.translate(hx, hy);
    ctx.scale(sc, sc);
    ctx.globalAlpha = Math.max(0, Math.sin(p * Math.PI) * 0.95);
    ctx.fillStyle = "#FF6B81";
    ctx.beginPath();
    ctx.moveTo(0, 2.2);
    ctx.bezierCurveTo(-3.4, -0.4, -3.6, -3.4, -1.6, -3.6);
    ctx.bezierCurveTo(-0.4, -3.7, 0, -2.5, 0, -2.1);
    ctx.bezierCurveTo(0, -2.5, 0.4, -3.7, 1.6, -3.6);
    ctx.bezierCurveTo(3.6, -3.4, 3.4, -0.4, 0, 2.2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawPettingHappyFace(c, pal) {
  c.fillStyle = pal.cheek;
  c.globalAlpha = 0.88;
  c.beginPath();
  c.ellipse(-8.4, 1.6, 2.3, 1.35, 0, 0, Math.PI * 2);
  c.ellipse(8.4, 1.6, 2.3, 1.35, 0, 0, Math.PI * 2);
  c.fill();
  c.globalAlpha = 1;
  const isCk = typeof isChiikawaSurface === "function" && isChiikawaSurface();
  c.strokeStyle = pal.mouthLine;
  c.lineWidth = isCk ? 1.55 : 1.75;
  c.lineCap = "round";
  c.beginPath();
  c.arc(-5.5, -0.8, 2.1, 0.15 * Math.PI, 0.85 * Math.PI);
  c.stroke();
  c.beginPath();
  c.arc(5.5, -0.8, 2.1, 0.15 * Math.PI, 0.85 * Math.PI);
  c.stroke();
  if (isCk) {
    drawChiikawaMouth(c, pal, { type: "w", my: 1.65, w: 2.25, openSmile: true });
  } else {
    c.lineWidth = 1.55;
    c.lineJoin = "round";
    c.beginPath();
    c.moveTo(-2.85, 1.75);
    c.quadraticCurveTo(-1.425, 3.65, 0, 2.05);
    c.quadraticCurveTo(1.425, 3.65, 2.85, 1.75);
    c.stroke();
  }
}

const budgetCat = {
  ratio: 0,
  clock: 0,
  rafId: null,
  lastTs: 0,
  wakeTimer: 0,
  hopTimer: 0,
  isPetting: false,
  petMix: 0,
  bellyTimer: 0,
  bellyDuration: 3.8,
  tapAction: "", // "" | "countMoney" | "eatNoodle" | "shakeWallet"
  tapTimer: 0,
  tapDuration: 0,
  curX: -1,
  clickBound: false,
};

function smoothstep01(edge0, edge1, x) {
  if (edge1 <= edge0) return x >= edge1 ? 1 : 0;
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function drawGoldCoinMini(ctx, x, y, r, outlineCol, flatY = 0.82) {
  if (isLotrSurface()) {
    // Đồng vàng Người Lùn Erebor khắc đỉnh Cô Sơn (Lonely Mountain) & tia sao Arkenstone
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = "#8C5D12";
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = Math.max(1.05, r * 0.24);
    ctx.beginPath();
    ctx.ellipse(0, r * 0.24, r, r * flatY, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const grad = ctx.createLinearGradient(-r, -r, r, r);
    grad.addColorStop(0, "#FFF7BC");
    grad.addColorStop(0.46, "#F0B938");
    grad.addColorStop(1, "#A86E14");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, 0, r, r * flatY, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Đỉnh núi Erebor nhỏ dập nổi giữa đồng xu
    ctx.strokeStyle = "rgba(116, 68, 10, 0.78)";
    ctx.lineWidth = Math.max(0.7, r * 0.16);
    ctx.beginPath();
    ctx.moveTo(-r * 0.44, r * 0.24 * flatY);
    ctx.lineTo(0, -r * 0.36 * flatY);
    ctx.lineTo(r * 0.44, r * 0.24 * flatY);
    ctx.stroke();
    ctx.restore();
    return;
  }
  if (isWizardSurface()) {
    // Đồng vàng Galleon nhà băng Gringotts khắc viền cổ & ngôi sao 4 cánh
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = "#9C6B14";
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = Math.max(1.05, r * 0.24);
    ctx.beginPath();
    ctx.ellipse(0, r * 0.24, r, r * flatY, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const grad = ctx.createLinearGradient(-r, -r, r, r);
    grad.addColorStop(0, "#FFF3B0");
    grad.addColorStop(0.45, "#E8B53E");
    grad.addColorStop(1, "#B47A16");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, 0, r, r * flatY, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Vòng khắc cổ ngữ bên trong đồng Galleon
    ctx.strokeStyle = "rgba(130, 82, 12, 0.72)";
    ctx.lineWidth = Math.max(0.65, r * 0.14);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.68, r * 0.68 * flatY, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Chữ thập / sao nhỏ chạm nổi ở tâm đồng Galleon
    ctx.fillStyle = "#FFFBE2";
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(0.75, r * 0.24), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }
  if (isSciFiSurface()) {
    const sp = getSciFiPropPalette();
    ctx.save();
    ctx.translate(x, y);
    const traceHex = (rad, oy = 0) => {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i;
        const hx = Math.cos(a) * rad;
        const hy = oy + Math.sin(a) * rad * flatY;
        if (i === 0) ctx.moveTo(hx, hy);
        else ctx.lineTo(hx, hy);
      }
      ctx.closePath();
    };
    ctx.fillStyle = sp.metalDark;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = Math.max(1.0, r * 0.24);
    traceHex(r, r * 0.22);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = sp.metal;
    traceHex(r, 0);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = sp.energy;
    traceHex(r * 0.58, 0);
    ctx.fill();

    ctx.fillStyle = sp.energyHi;
    ctx.beginPath();
    ctx.ellipse(-r * 0.16, -r * 0.14 * flatY, r * 0.22, r * 0.14 * flatY, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "#C78A1A";
  ctx.strokeStyle = outlineCol;
  ctx.lineWidth = Math.max(1.1, r * 0.25);
  ctx.beginPath();
  ctx.ellipse(0, r * 0.22, r, r * flatY, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const grad = ctx.createLinearGradient(-r, -r, r, r);
  grad.addColorStop(0, "#FFF4B5");
  grad.addColorStop(0.45, "#FFD24C");
  grad.addColorStop(1, "#E59D1E");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(0, 0, r, r * flatY, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#FFFBE4";
  ctx.beginPath();
  ctx.ellipse(-r * 0.24, -r * 0.22 * flatY, r * 0.28, r * 0.18 * flatY, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCashBillMini(ctx, x, y, w, h, rot, outlineCol, alpha = 1) {
  if (alpha <= 0.02) return;
  if (isLotrSurface()) {
    // Tờ bản đồ / khế ước kho báu Erebor bọc lá Mallorn nhỏ!
    const lp = getLotrPropPalette();
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(rot);
    const hw = w * 0.5, hh = h * 0.5;
    ctx.fillStyle = lp.parchment;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.roundRect(-hw, -hh, w, h, 1.2);
    ctx.fill();
    ctx.stroke();
    // Khắc vòng Nhẫn vàng mảnh giữa tờ khế ước
    ctx.strokeStyle = lp.ring;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.arc(0, 0, Math.min(2.1, hh * 0.58), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    return;
  }
  if (isWizardSurface()) {
    // Thư cú Hogwarts bằng giấy da cừu niêm phong sáp đỏ!
    const wp = getWizardPropPalette();
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(rot);
    const hw = w * 0.5, hh = h * 0.5;
    ctx.fillStyle = wp.parchment;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.roundRect(-hw, -hh, w, h, 1.2);
    ctx.fill();
    ctx.stroke();
    // Nếp gấp phong bì hình chữ V
    ctx.strokeStyle = wp.parchmentEdge;
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.moveTo(-hw + 0.8, -hh + 0.6);
    ctx.lineTo(0, 0.4);
    ctx.lineTo(hw - 0.8, -hh + 0.6);
    ctx.stroke();
    // Dấu sáp đỏ niêm phong giữa phong bì
    ctx.fillStyle = wp.wax;
    ctx.beginPath();
    ctx.arc(0, 0.3, Math.min(1.6, hh * 0.48), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }
  if (isSciFiSurface()) {
    const sp = getSciFiPropPalette();
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(rot);
    const hw = w * 0.5, hh = h * 0.5, c = Math.min(2.2, hh * 0.65);
    ctx.fillStyle = sp.metal;
    ctx.strokeStyle = sp.energy;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(-hw + c, -hh);
    ctx.lineTo(hw, -hh);
    ctx.lineTo(hw, hh - c);
    ctx.lineTo(hw - c, hh);
    ctx.lineTo(-hw, hh);
    ctx.lineTo(-hw, -hh + c);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Lõi chip năng lượng phát sáng trên thẻ Credit
    ctx.fillStyle = sp.energy;
    ctx.fillRect(-hw * 0.62, -hh * 0.42, w * 0.30, h * 0.84);
    ctx.fillStyle = sp.energyHi;
    ctx.fillRect(-hw * 0.54, -hh * 0.24, w * 0.14, h * 0.48);
    ctx.fillStyle = sp.rim;
    ctx.fillRect(hw * 0.05, -hh * 0.28, w * 0.34, h * 0.18);
    ctx.fillRect(hw * 0.05, hh * 0.12, w * 0.24, h * 0.18);
    ctx.restore();
    return;
  }
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.fillStyle = "#6FC97B";
  ctx.strokeStyle = outlineCol;
  ctx.lineWidth = 1.05;
  ctx.beginPath();
  ctx.roundRect(-w * 0.5, -h * 0.5, w, h, 1.5);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#DFF6DF";
  ctx.fillRect(-w * 0.17, -h * 0.42, w * 0.34, h * 0.84);
  ctx.fillStyle = "#3E8E4E";
  ctx.beginPath();
  ctx.arc(0, 0, Math.min(w, h) * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// Sấp tiền xanh cột đai giấy vàng kem (dùng trên đầu bé mèo 0–50% & khi cầm đếm tiền)
function drawCashBundleMini(ctx, x, y, rot, outlineCol, scale = 1, alpha = 1) {
  if (alpha <= 0.01) return;
  if (isChiikawaSurface()) {
    // Bánh Pudding caramel khổng lồ đặt trên đĩa sứ trắng (< 50% hạn mức — giàu xụ ăn pudding thả ga!)
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(scale, scale);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.fillStyle = "#FFFFFF";
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.15;
    ctx.beginPath(); ctx.ellipse(0, 3.8, 9.2, 2.4, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#FDE186";
    ctx.beginPath();
    ctx.moveTo(-6.8, 3.2); ctx.lineTo(-4.8, -4.6); ctx.lineTo(4.8, -4.6); ctx.lineTo(6.8, 3.2);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#A2521C";
    ctx.beginPath();
    ctx.moveTo(-4.8, -4.6); ctx.quadraticCurveTo(0, -6.2, 4.8, -4.6);
    ctx.lineTo(5.3, -1.6); ctx.quadraticCurveTo(2.5, 0.2, 0, -1.6);
    ctx.quadraticCurveTo(-2.5, 0.2, -5.3, -1.6); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.restore();
    return;
  }
  if (isLotrSurface()) {
    // Rương kho báu Erebor đầy ắp vàng rồng Smaug & viên ngọc Arkenstone lấp lánh trên đầu Nori (< 50%)!
    const lp = getLotrPropPalette();
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(scale, scale);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Đống kho báu + Viên ngọc đặc trưng vùng đất (Shire: Arkenstone · Minas: Sapphire Gondor · Rivendell: Tinh thể Sao · Mordor: Ngọc Lửa Ruby!)
    ctx.fillStyle = lp.chestCoin;
    ctx.strokeStyle = lp.isDark ? "#4A2416" : outlineCol;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(-4.2, -3.2, 2.5, 0, Math.PI * 2);
    ctx.arc(4.2, -3.1, 2.4, 0, Math.PI * 2);
    ctx.arc(0, -4.0, 2.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Viên ngọc chính giữa rương đồng bộ màu vùng đất
    ctx.fillStyle = lp.chestGem;
    ctx.beginPath();
    ctx.moveTo(0, -7.2);
    ctx.lineTo(2.4, -4.4);
    ctx.lineTo(0, -2.0);
    ctx.lineTo(-2.4, -4.4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = lp.chestGemHi;
    ctx.beginPath();
    ctx.arc(-0.5, -5.0, 0.75, 0, Math.PI * 2);
    ctx.fill();

    // Thân rương theo vùng đất (Erebor gỗ · Gondor thép xanh · Rivendell Mithril · Mordor sắt đen obsidian)
    ctx.fillStyle = lp.chestWood;
    ctx.strokeStyle = lp.isDark ? "#5C2E1B" : outlineCol;
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.roundRect(-8.8, -2.8, 17.6, 7.6, 1.8);
    ctx.fill();
    ctx.stroke();

    // 2 đai nẹp kim loại & ổ khóa giữa rương
    ctx.fillStyle = lp.chestMetal;
    ctx.fillRect(-6.0, -2.6, 2.0, 7.2);
    ctx.fillRect(4.0, -2.6, 2.0, 7.2);
    ctx.strokeStyle = lp.isDark ? "#4A2416" : outlineCol;
    ctx.lineWidth = 0.85;
    ctx.fillRect(-1.8, -2.2, 3.6, 3.2);
    ctx.strokeRect(-1.8, -2.2, 3.6, 3.2);

    ctx.restore();
    return;
  }
  if (isWizardSurface()) {
    // Xấp thư nhập học Hogwarts giấy da cừu buộc ruy-băng đỏ & con dấu sáp vàng-đỏ!
    const wp = getWizardPropPalette();
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(scale, scale);

    ctx.fillStyle = wp.parchmentEdge;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(-9.2, -1.6, 18.4, 6.2, 1.5);
    ctx.fill();
    ctx.stroke();

    // Các mép phong bì xếp chồng
    ctx.strokeStyle = "rgba(92, 66, 36, 0.45)";
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.moveTo(-7.8, 1.2); ctx.lineTo(7.8, 1.2);
    ctx.moveTo(-7.8, 2.9); ctx.lineTo(7.8, 2.9);
    ctx.stroke();

    // Phong bì trên cùng giấy da cừu sáng
    ctx.fillStyle = wp.parchment;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(-9.2, -5.8, 18.4, 6.0, 1.5);
    ctx.fill();
    ctx.stroke();

    // Nếp gấp chữ V trên phong bì
    ctx.strokeStyle = wp.parchmentEdge;
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(-8.2, -5.2);
    ctx.lineTo(0, -1.8);
    ctx.lineTo(8.2, -5.2);
    ctx.stroke();

    // Dải ruy-băng màu nhà buộc giữa + dấu sáp tròn ở tâm
    ctx.fillStyle = wp.scarfA;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.05;
    ctx.fillRect(-2.4, -5.9, 4.8, 10.6);
    ctx.strokeRect(-2.4, -5.9, 4.8, 10.6);

    ctx.fillStyle = wp.wax;
    ctx.beginPath();
    ctx.arc(0, -2.2, 2.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = wp.goldHi;
    ctx.beginPath();
    ctx.arc(-0.5, -2.7, 0.65, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }
  if (isSciFiSurface()) {
    const sp = getSciFiPropPalette();
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(scale, scale);

    // Khối thẻ Credit hợp kim xếp chồng vát góc 45°
    ctx.fillStyle = sp.metalDark;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-9.4, -1.2);
    ctx.lineTo(9.4, -1.2);
    ctx.lineTo(9.4, 3.4);
    ctx.lineTo(7.4, 4.8);
    ctx.lineTo(-9.4, 4.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Khe phát sáng xanh năng lượng giữa các lớp thẻ Credit
    ctx.fillStyle = sp.energy;
    ctx.fillRect(-7.8, 0.8, 15.6, 1.15);
    ctx.fillStyle = `rgba(${sp.energyRgb}, 0.55)`;
    ctx.fillRect(-7.8, 2.7, 14.0, 0.9);

    // Mặt trên khối Credit titan vát cạnh
    const topG = ctx.createLinearGradient(-9, -6, 9, 1);
    topG.addColorStop(0, sp.metalLight);
    topG.addColorStop(1, sp.metal);
    ctx.fillStyle = topG;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-7.2, -5.8);
    ctx.lineTo(9.4, -5.8);
    ctx.lineTo(9.4, 0.2);
    ctx.lineTo(-9.4, 0.2);
    ctx.lineTo(-9.4, -3.6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Dải lõi năng lượng & khóa từ kim loại ở chính giữa
    ctx.fillStyle = sp.metalDark;
    ctx.strokeStyle = sp.energy;
    ctx.lineWidth = 1.05;
    ctx.fillRect(-3.0, -5.9, 6.0, 10.6);
    ctx.strokeRect(-3.0, -5.9, 6.0, 10.6);

    ctx.fillStyle = sp.energyHi;
    ctx.fillRect(-1.3, -4.4, 2.6, 7.6);

    // Đèn chấm tín hiệu ở góc phải
    ctx.fillStyle = sp.led;
    ctx.fillRect(6.0, -4.3, 2.0, 1.6);
    ctx.restore();
    return;
  }
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(scale, scale);

  // Phần thân dày các tờ tiền xếp chồng ở dưới
  ctx.fillStyle = "#489858";
  ctx.strokeStyle = outlineCol;
  ctx.lineWidth = 1.45;
  ctx.beginPath();
  ctx.roundRect(-9.2, -1.6, 18.4, 6.2, 1.8);
  ctx.fill();
  ctx.stroke();

  // Đường kẻ phân lớp sấp tiền
  ctx.strokeStyle = "rgba(225, 252, 225, 0.55)";
  ctx.lineWidth = 0.75;
  ctx.beginPath();
  ctx.moveTo(-7.8, 1.2);
  ctx.lineTo(7.8, 1.2);
  ctx.moveTo(-7.8, 2.9);
  ctx.lineTo(7.8, 2.9);
  ctx.stroke();

  // Tờ tiền mặt trên cùng sáng tươi
  const topGrad = ctx.createLinearGradient(-9, -6, 9, 1);
  topGrad.addColorStop(0, "#8CE096");
  topGrad.addColorStop(1, "#5DB86B");
  ctx.fillStyle = topGrad;
  ctx.strokeStyle = outlineCol;
  ctx.lineWidth = 1.45;
  ctx.beginPath();
  ctx.roundRect(-9.2, -5.8, 18.4, 6.0, 1.8);
  ctx.fill();
  ctx.stroke();

  // Viền trang trí mặt tờ tiền
  ctx.strokeStyle = "rgba(235, 255, 235, 0.5)";
  ctx.lineWidth = 0.75;
  ctx.strokeRect(-7.2, -4.4, 14.4, 3.2);

  // Đai giấy vàng kem buộc giữa sấp tiền
  ctx.fillStyle = "#FFF0B8";
  ctx.strokeStyle = outlineCol;
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  ctx.rect(-2.7, -5.9, 5.4, 10.6);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

// Đống tiền (sấp tiền xanh xếp chồng + tờ tiền rải + đồng xu vàng lấp lánh) để Nori 0–50% nằm lên khi được vuốt ve!
function drawMoneyPileBed(ctx, cx, baseY, mix, outlineCol, clock = 0, layer = "back") {
  if (mix <= 0.03) return;
  const rise = (1 - mix) * 14.0;
  const y0 = baseY + rise;
  ctx.save();
  ctx.globalAlpha = Math.min(1, mix * 1.15);

  if (layer === "back") {
    // Tờ tiền lẻ xòe 2 bên rìa đống tiền
    drawCashBillMini(ctx, cx - 25.5, y0 - 2.6, 12.2, 6.0, -0.34, outlineCol, 0.95);
    drawCashBillMini(ctx, cx + 25.5, y0 - 2.4, 12.2, 6.0, 0.32, outlineCol, 0.95);
    // 3 sấp tiền xếp chồng làm nệm êm phía dưới Nori
    drawCashBundleMini(ctx, cx - 15.5, y0 - 4.4, -0.16, outlineCol, 0.88, 1);
    drawCashBundleMini(ctx, cx + 15.5, y0 - 4.2, 0.15, outlineCol, 0.88, 1);
    drawCashBundleMini(ctx, cx, y0 - 6.4, 0.02, outlineCol, 0.96, 1);
    // Vài đồng xu vàng lấp ló 2 bên sườn đống tiền
    drawGoldCoinMini(ctx, cx - 22.0, y0 - 6.8, 3.0, outlineCol, 0.78);
    drawGoldCoinMini(ctx, cx + 22.2, y0 - 6.4, 2.9, outlineCol, 0.78);
    drawGoldCoinMini(ctx, cx - 10.2, y0 - 9.4, 2.7, outlineCol, 0.78);
    drawGoldCoinMini(ctx, cx + 10.8, y0 - 9.2, 2.8, outlineCol, 0.78);
  } else {
    // Lớp tiền + xu vàng phía trước ôm lấy lưng Nori đang nằm ngửa trên đống tiền
    drawCashBillMini(ctx, cx - 13.5, y0 - 1.2, 11.4, 5.4, -0.14, outlineCol, 1);
    drawCashBillMini(ctx, cx + 12.8, y0 - 1.0, 11.4, 5.4, 0.16, outlineCol, 1);
    drawGoldCoinMini(ctx, cx - 20.5, y0 - 1.5, 3.0, outlineCol, 0.74);
    drawGoldCoinMini(ctx, cx - 7.8, y0 - 1.2, 3.2, outlineCol, 0.74);
    drawGoldCoinMini(ctx, cx + 2.4, y0 - 1.0, 3.1, outlineCol, 0.74);
    drawGoldCoinMini(ctx, cx + 18.8, y0 - 1.4, 3.0, outlineCol, 0.74);
    drawGoldCoinMini(ctx, cx - 2.6, y0 - 3.0, 2.6, outlineCol, 0.76);

    // Tia sáng lấp lánh trên đống tiền
    const sp1 = (0.35 + 0.65 * Math.abs(Math.sin(clock * 6.2))) * mix;
    const sp2 = (0.35 + 0.65 * Math.abs(Math.sin(clock * 6.2 + 1.9))) * mix;
    drawNoriSparkle(ctx, cx - 25.5, y0 - 12.5, 2.9, sp1);
    drawNoriSparkle(ctx, cx + 25.0, y0 - 11.5, 2.6, sp2);
  }

  ctx.restore();
}

// 3 tờ tiền lẻ trải mỏng lót lưng (kèm tờ trên đầu rơi xuống là 4 tờ) cho mốc 50%–99% — ít ít nhưng vẫn còn chút tiền!
function drawSparseBillsBed(ctx, cx, baseY, mix, outlineCol, clock = 0, layer = "back") {
  if (mix <= 0.03) return;
  const rise = (1 - mix) * 10.5;
  const spread = 0.72 + 0.28 * mix;
  const y0 = baseY + rise;
  const fl1 = Math.sin(clock * 2.8) * 0.035;
  const fl2 = Math.sin(clock * 2.8 + 1.7) * 0.035;
  ctx.save();
  ctx.globalAlpha = Math.min(1, mix * 1.15);

  if (layer === "back") {
    // 2 tờ tiền lẻ lót 2 bên dưới lưng (hơi nhô ra để thấy rõ chỉ trải mỏng vài tờ)
    drawCashBillMini(ctx, cx - 15.2 * spread, y0 - 2.6, 12.8, 5.6, -0.22 + fl1, outlineCol, 0.96);
    drawCashBillMini(ctx, cx + 15.4 * spread, y0 - 2.4, 12.8, 5.6, 0.20 + fl2, outlineCol, 0.96);
  } else {
    // 1 tờ tiền trải mỏng ngay mép trước ôm dưới lưng Nori (kết hợp tờ trên đầu rơi cạnh là tròn 4 tờ!)
    drawCashBillMini(ctx, cx - 2.2 * spread, y0 - 1.2, 12.4, 5.3, -0.08 - fl2 * 0.7, outlineCol, 0.98);
  }

  ctx.restore();
}

function drawLeatherWalletMini(ctx, x, y, rot, outlineCol, scale = 1, alpha = 1) {
  if (alpha <= 0.02 || scale <= 0.05) return;
  const effScale = Math.max(0.32, scale);
  if (isChiikawaSurface()) {
    // Ví da gập mini rỗng tuếch của Hachiware đặt trên đầu (>= 100% hạn mức!)
    const cp = getChiikawaPropPalette();
    const inkW = "#5B4039";
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(effScale, effScale);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    // Thân ví gập bo tròn mềm tông pastel đồng bộ theme Chiikawa
    ctx.fillStyle = cp.pouch;
    ctx.strokeStyle = inkW;
    ctx.lineWidth = 1.25;
    ctx.beginPath(); ctx.roundRect(-7.2, -4.6, 14.4, 9.2, 2.8); ctx.fill(); ctx.stroke();
    // Đường chỉ may tinh tế trên mép ví
    ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
    ctx.lineWidth = 0.75;
    ctx.setLineDash([1.6, 1.4]);
    ctx.beginPath(); ctx.roundRect(-5.7, -3.2, 11.4, 6.4, 1.8); ctx.stroke();
    ctx.setLineDash([]);
    // Nắp khóa gài ngang + cúc bấm kem sáng ở giữa
    ctx.fillStyle = cp.weaponHi || "#FFF6F8";
    ctx.strokeStyle = inkW;
    ctx.lineWidth = 1.05;
    ctx.beginPath(); ctx.roundRect(1.8, -1.7, 5.8, 3.4, 1.4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = inkW;
    ctx.beginPath(); ctx.arc(4.2, 0, 0.85, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    return;
  }
  if (isLotrSurface()) {
    // Túi hành lý da Hobbit rỗng tuếch (>= 100% hạn mức — dốc ngược rớt tro tàn Mordor!)
    const lp = getLotrPropPalette();
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(effScale, effScale);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Nắp túi hành lý mở rỗng bên trên
    ctx.fillStyle = lp.packDark;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.moveTo(-7.6, -4.4);
    ctx.lineTo(-9.0, -8.2);
    ctx.quadraticCurveTo(0, -6.8, 9.0, -8.2);
    ctx.lineTo(7.6, -4.4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Thân ba-lô / túi hành lý da Hobbit xẹp lép
    ctx.fillStyle = lp.packLeather;
    ctx.beginPath();
    ctx.roundRect(-8.6, -4.6, 17.2, 9.4, 3.0);
    ctx.fill();
    ctx.stroke();

    // Hai dây đai da khóa đồng cài phía trước túi
    ctx.fillStyle = lp.packDark;
    ctx.fillRect(-5.6, -4.4, 2.2, 8.8);
    ctx.fillRect(3.4, -4.4, 2.2, 8.8);
    ctx.fillStyle = lp.ring;
    ctx.fillRect(-5.9, -0.4, 2.8, 2.0);
    ctx.fillRect(3.1, -0.4, 2.8, 2.0);

    ctx.restore();
    return;
  }
  if (isWizardSurface()) {
    // Túi da rút dây Gringotts trống rỗng!
    const wp = getWizardPropPalette();
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(effScale, effScale);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Miệng túi rút mở rỗng
    ctx.fillStyle = wp.pouchDark;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-6.2, -5.4);
    ctx.lineTo(-8.2, -8.8);
    ctx.quadraticCurveTo(0, -7.2, 8.2, -8.8);
    ctx.lineTo(6.2, -5.4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Thân túi da bầu xẹp lép
    const pg = ctx.createLinearGradient(-10, -4, 10, 5);
    pg.addColorStop(0, wp.pouch);
    pg.addColorStop(1, wp.pouchDark);
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.moveTo(-6.2, -5.2);
    ctx.quadraticCurveTo(-11.4, 0.5, -8.0, 4.4);
    ctx.quadraticCurveTo(0, 6.2, 8.0, 4.4);
    ctx.quadraticCurveTo(11.4, 0.5, 6.2, -5.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Dây rút vàng đồng buộc ngang cổ túi + 2 đầu dây rủ
    ctx.strokeStyle = wp.gold;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-6.4, -4.8);
    ctx.quadraticCurveTo(0, -3.4, 6.4, -4.8);
    ctx.stroke();
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(0, -4.0); ctx.lineTo(-2.6, -1.2);
    ctx.moveTo(0, -4.0); ctx.lineTo(2.4, -0.8);
    ctx.stroke();

    // Vết vá / ký hiệu G nhỏ mờ trên túi rỗng
    ctx.strokeStyle = "rgba(255, 232, 175, 0.5)";
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.arc(0, 1.4, 2.2, 0.25 * Math.PI, 1.75 * Math.PI);
    ctx.stroke();
    ctx.restore();
    return;
  }
  if (isSciFiSurface()) {
    const sp = getSciFiPropPalette();
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(effScale, effScale);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Nắp trên khe ví lạnh mở hé (trống rỗng)
    ctx.fillStyle = sp.metalDark;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-10.2, -3.2);
    ctx.lineTo(-10.2, -6.8);
    ctx.lineTo(-8.2, -8.4);
    ctx.lineTo(8.2, -8.4);
    ctx.lineTo(10.2, -6.8);
    ctx.lineTo(10.2, -3.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Khe chip rỗng có viền đỏ báo hết credit
    ctx.fillStyle = `rgba(${sp.ledRgb}, 0.25)`;
    ctx.fillRect(-7.8, -6.4, 15.6, 2.4);

    // Thân ví lạnh hợp kim đen vát 2 góc dưới 45°
    const wG = ctx.createLinearGradient(-10, -4, 10, 5);
    wG.addColorStop(0, sp.metalLight);
    wG.addColorStop(0.55, sp.metal);
    wG.addColorStop(1, sp.metalDark);
    ctx.fillStyle = wG;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.moveTo(-10.6, -3.2);
    ctx.lineTo(10.6, -3.2);
    ctx.lineTo(10.6, 2.6);
    ctx.lineTo(8.6, 4.6);
    ctx.lineTo(-8.6, 4.6);
    ctx.lineTo(-10.6, 2.6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Màn hình LED mini trên ví lạnh báo 0 credit (nhấp nháy đỏ)
    ctx.fillStyle = "#08090B";
    ctx.fillRect(-7.2, -1.6, 10.6, 4.6);
    const blinkOn = Math.sin((typeof budgetCat !== "undefined" ? budgetCat.clock : 0) * 8) > -0.25;
    ctx.strokeStyle = sp.led;
    ctx.lineWidth = 1.1;
    if (blinkOn) {
      // Ký hiệu "0" & vạch cảnh báo cạn kiệt
      ctx.strokeRect(-5.6, -0.7, 2.8, 2.8);
      ctx.fillStyle = sp.led;
      ctx.fillRect(-1.2, 0.2, 3.4, 1.1);
    }

    // Chốt khóa LED đỏ bên phải ví lạnh
    ctx.fillStyle = sp.led;
    ctx.fillRect(5.2, -1.1, 3.2, 3.6);
    ctx.fillStyle = sp.core;
    ctx.fillRect(6.1, -0.2, 1.4, 1.8);
    ctx.restore();
    return;
  }
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(effScale, effScale);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Mặt sau ví mở hé lên trên
  ctx.fillStyle = "#6E422A";
  ctx.strokeStyle = outlineCol;
  ctx.lineWidth = 1.45;
  ctx.beginPath();
  ctx.roundRect(-10.5, -8.2, 21, 9.2, 2);
  ctx.fill();
  ctx.stroke();

  // Lòng ví nâu trầm mềm (không dùng khối đen kịt gây vệt kẻ đen ngang ví)
  ctx.fillStyle = "#4D2C1B";
  ctx.beginPath();
  ctx.roundRect(-8.8, -6.4, 17.6, 4.2, 1.2);
  ctx.fill();

  // Mặt trước ví da nâu cổ điển
  const wGrad = ctx.createLinearGradient(-10, -4, 10, 4);
  wGrad.addColorStop(0, "#A96942");
  wGrad.addColorStop(1, "#7F492A");
  ctx.fillStyle = wGrad;
  ctx.strokeStyle = outlineCol;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(-10.5, -3.2, 21, 7.6, 2);
  ctx.fill();
  ctx.stroke();

  // Chỉ khâu nét đứt (chỉ vẽ khi đủ lớn để tránh lỗi tia dash trên Safari)
  if (effScale >= 0.55) {
    ctx.strokeStyle = "rgba(255, 234, 204, 0.52)";
    ctx.lineWidth = 0.72;
    ctx.setLineDash([2, 1.8]);
    ctx.beginPath();
    ctx.rect(-8.6, -1.7, 17.2, 4.6);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Khuy bấm kim loại
  ctx.fillStyle = "#E8C36A";
  ctx.strokeStyle = outlineCol;
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.arc(0, 0.6, 1.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

// 1 tờ tiền lẻ mỏng dính hơi rũ mềm (mốc 50%–99% — ví mỏng dần)
function drawThinCashMini(ctx, x, y, rot, outlineCol, scale = 1, alpha = 1, flutter = 0) {
  if (alpha <= 0.02 || scale <= 0.05) return;
  const effScale = Math.max(0.32, scale);
  const flap = Math.sin(flutter) * 0.9;
  if (isLotrSurface()) {
    // Gói bánh mì Tiên Lembas bọc lá xanh Mallorn buộc dây bạc (mốc 50%–99% — ăn dè cầm hơi!)
    const lp = getLotrPropPalette();
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(effScale, effScale);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Lá gói Lembas đồng bộ sắc độ 4 vùng đất
    ctx.fillStyle = lp.lembasLeaf;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-8.8, 0.2 + flap * 0.35);
    ctx.quadraticCurveTo(-4.0, -4.4, 0, -4.0);
    ctx.quadraticCurveTo(4.0, -4.4, 8.8, 0.2 - flap * 0.35);
    ctx.quadraticCurveTo(4.0, 4.4, 0, 4.0);
    ctx.quadraticCurveTo(-4.0, 4.4, -8.8, 0.2 + flap * 0.35);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Góc bánh Lembas vàng ươm ló nhẹ ra ngoài mép lá
    ctx.fillStyle = lp.lembas;
    ctx.beginPath();
    ctx.moveTo(-3.6, -2.5);
    ctx.lineTo(3.6, -2.5);
    ctx.lineTo(2.8, 1.4);
    ctx.lineTo(-2.8, 1.4);
    ctx.closePath();
    ctx.fill();

    // Dây lụa buộc chéo gói bánh
    ctx.strokeStyle = lp.lembasTie;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(-4.8, -2.8); ctx.lineTo(4.8, 2.8);
    ctx.moveTo(4.8, -2.8); ctx.lineTo(-4.8, 2.8);
    ctx.stroke();

    ctx.restore();
    return;
  }
  if (isWizardSurface()) {
    // Một mảnh giấy da cừu / cuộn thư lẻ mỏng dính bay phất phơ
    const wp = getWizardPropPalette();
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(effScale, effScale);
    ctx.fillStyle = wp.parchment;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(-8.2, -2.4);
    ctx.quadraticCurveTo(0, -3.2 + flap * 0.55, 8.2, -2.0 - flap * 0.45);
    ctx.lineTo(7.8, 2.6 - flap * 0.45);
    ctx.quadraticCurveTo(0, 1.8 + flap * 0.55, -8.4, 2.4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Con dấu sáp đỏ bé xíu ở giữa
    ctx.fillStyle = wp.wax;
    ctx.beginPath();
    ctx.arc(0, 0 + flap * 0.18, 1.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }
  if (isSciFiSurface()) {
    const sp = getSciFiPropPalette();
    const bob = Math.sin(flutter) * 0.55;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y + bob * 0.35);
    ctx.rotate(rot + bob * 0.04);
    ctx.scale(effScale, effScale);

    // 1 thẻ Credit mỏng bằng titan đen vát góc (sắp cạn năng lượng)
    ctx.fillStyle = sp.metal;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-6.8, -2.5);
    ctx.lineTo(8.4, -2.5);
    ctx.lineTo(8.4, 1.1);
    ctx.lineTo(6.8, 2.7);
    ctx.lineTo(-8.4, 2.7);
    ctx.lineTo(-8.4, -0.9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 3 vạch năng lượng nhưng chỉ còn đúng 1 vạch cam/đỏ nhấp nháy yếu!
    const lowBlink = 0.5 + 0.5 * Math.sin(flutter * 1.8);
    ctx.fillStyle = sp.warn;
    ctx.globalAlpha = alpha * (0.45 + 0.55 * lowBlink);
    ctx.fillRect(-6.4, -1.1, 3.0, 2.4);
    ctx.globalAlpha = alpha * 0.28;
    ctx.fillStyle = sp.rim;
    ctx.fillRect(-2.4, -1.1, 3.0, 2.4);
    ctx.fillRect(1.6, -1.1, 3.0, 2.4);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = sp.led;
    ctx.fillRect(5.6, -1.1, 1.6, 2.4);
    ctx.restore();
    return;
  }
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(effScale, effScale);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Dáng 1 tờ tiền mỏng hơi cong rũ 2 đầu (không có độ dày sấp, không có đai giấy)
  const g = ctx.createLinearGradient(-8, -3, 8, 3);
  g.addColorStop(0, "#97DA9E");
  g.addColorStop(0.5, "#B6E8B9");
  g.addColorStop(1, "#79C182");
  ctx.fillStyle = g;
  ctx.strokeStyle = outlineCol;
  ctx.lineWidth = 1.35;
  ctx.beginPath();
  ctx.moveTo(-8.2, -1.5 + flap * 0.7);
  ctx.quadraticCurveTo(0, -3.5 - flap * 0.35, 8.2, -1.4 - flap * 0.7);
  ctx.lineTo(7.8, 2.7 - flap * 0.6);
  ctx.quadraticCurveTo(0, 0.8 - flap * 0.3, -7.8, 2.8 + flap * 0.6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Hoa văn tròn nhỏ giữa tờ tiền
  ctx.fillStyle = "#E4F8E4";
  ctx.beginPath();
  ctx.ellipse(0, -0.35 - flap * 0.2, 2.1, 1.35, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#4A9456";
  ctx.lineWidth = 0.7;
  ctx.stroke();

  ctx.restore();
}

// Ly mì tôm nóng hổi (ăn an ủi lúc 50%–99% khi chạm vào Nori)
function drawNoodleCupMini(ctx, x, y, rot, outlineCol, scale = 1, alpha = 1, clock = 0, slurpLift = 0, noodleDir = 1) {
  if (alpha <= 0.02 || scale <= 0.05) return;
  const effScale = Math.max(0.32, scale);
  if (isChiikawaSurface()) {
    const cp = getChiikawaPropPalette();
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(effScale, effScale);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (let s = 0; s < 2; s++) {
      const sp = ((clock * 0.95) + s * 0.5) % 1;
      const sx = (s === 0 ? -2.8 : 2.6) + Math.sin(sp * Math.PI * 2 + s) * 1.1;
      const sy = -5.4 - sp * 8.5;
      const sa = Math.sin(sp * Math.PI) * 0.68;
      if (sa > 0.04) {
        ctx.strokeStyle = cp.isDark ? `rgba(232,244,255,${sa.toFixed(2)})` : `rgba(128,108,96,${sa.toFixed(2)})`;
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(sx, sy + 2.4);
        ctx.quadraticCurveTo(sx - 1.2, sy, sx + 0.6, sy - 2.2);
        ctx.stroke();
      }
    }
    ctx.fillStyle = cp.isDark ? "#5CB3F8" : "#E85B5B";
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.25;
    ctx.beginPath(); ctx.arc(0, -1.0, 7.0, 0, Math.PI); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#FCE39A";
    ctx.beginPath(); ctx.ellipse(0, -1.0, 7.0, 2.3, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath(); ctx.arc(-2.6, -1.2, 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#F48BA3";
    ctx.beginPath(); ctx.arc(-2.6, -1.2, 0.7, 0, Math.PI * 2); ctx.fill();
    const liftY = -6.8 - slurpLift * 2.2;
    ctx.strokeStyle = "#F2BC3D";
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(0.2, -1.4); ctx.quadraticCurveTo(noodleDir * 1.4, liftY * 0.6, noodleDir * 2.2, liftY);
    ctx.moveTo(2.0, -1.4); ctx.quadraticCurveTo(noodleDir * 2.8, liftY * 0.6, noodleDir * 2.5, liftY);
    ctx.stroke();
    ctx.strokeStyle = "#8A5628";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-0.5, liftY + 1.2); ctx.lineTo(noodleDir * 7.2, liftY - 2.4);
    ctx.moveTo(-0.2, liftY + 2.6); ctx.lineTo(noodleDir * 7.4, liftY - 0.6);
    ctx.stroke();
    ctx.restore();
    return;
  }
  if (isLotrSurface()) {
    // Gói bánh mì Tiên Lembas mở lá Mallorn — Nori gặm bánh Lembas cầm hơi thay vì ăn mì tôm!
    const lp = getLotrPropPalette();
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(effScale, effScale);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Lá gói Lembas mở xòe làm đĩa lót bánh
    ctx.fillStyle = lp.lembasLeaf;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(-8.8, 2.2);
    ctx.quadraticCurveTo(-5.8, -4.8, 0, -2.8);
    ctx.quadraticCurveTo(5.8, -4.8, 8.8, 2.2);
    ctx.quadraticCurveTo(0, 6.2, -8.8, 2.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Miếng bánh Lembas nướng vàng giòn khắc sọc chéo (nhấc nhẹ theo nhịp slurpLift khi Nori gặm!)
    const biteY = -slurpLift * 2.4;
    ctx.save();
    ctx.translate(0, biteY);
    ctx.fillStyle = lp.lembas;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.roundRect(-5.2, -5.6, 10.4, 7.6, 1.6);
    ctx.fill();
    ctx.stroke();

    // Đường khắc chữ X truyền thống trên mặt bánh Lembas
    ctx.strokeStyle = lp.lembasEdge;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-3.6, -4.2); ctx.lineTo(3.6, 0.6);
    ctx.moveTo(3.6, -4.2); ctx.lineTo(-3.6, 0.6);
    ctx.stroke();
    ctx.restore();

    // Vụn bánh vàng nhỏ bay nhẹ khi gặm
    const cr = (clock * 3.2) % 1;
    ctx.fillStyle = lp.lembas;
    ctx.beginPath();
    ctx.arc(noodleDir * (3.2 + cr * 2.4), -2.5 - cr * 3.0, 0.85, 0, Math.PI * 2);
    ctx.arc(noodleDir * (1.4 + cr * 1.6), -4.2 - cr * 2.2, 0.65, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
    return;
  }
  if (isWizardSurface()) {
    // Vạc Độc Dược mini bốc khói phép thuật + Đôi Đũa Phép phát sáng đầu đũa gắp mì vàng!
    const wp = getWizardPropPalette();
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(effScale, effScale);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Hơi khói phép thuật vàng/xanh bay lên từ vạc
    for (let s = 0; s < 2; s++) {
      const spP = ((clock * 0.95) + s * 0.5) % 1;
      const sx = (s === 0 ? -2.8 : 2.8) + Math.sin(spP * Math.PI * 2 + s) * 1.1;
      const sy = -6.8 - spP * 9.5;
      const sa = Math.sin(spP * Math.PI) * 0.72;
      if (sa > 0.04) {
        ctx.strokeStyle = `rgba(${wp.magicRgb}, ${sa.toFixed(2)})`;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(sx, sy + 2.6);
        ctx.quadraticCurveTo(sx + 1.2, sy, sx - 0.6, sy - 2.2);
        ctx.stroke();
      }
    }

    // Miệng vạc đầy nước dùng Phúc Lạc Dược vàng óng
    ctx.fillStyle = "#FFD654";
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.ellipse(0, -4.4, 5.6, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Sợi mì vàng kéo lên bằng ĐÔI ĐŨA PHÉP gỗ sồi phát sáng đầu đũa!
    if (slurpLift > 0.06) {
      const endX = noodleDir * (2.6 + slurpLift * 12.8);
      const endY = -5.4 + slurpLift * 3.1;
      const ctrlX = noodleDir * (1.8 + slurpLift * 6.2);
      const ctrlY = -7.0 - slurpLift * 3.4;
      ctx.strokeStyle = "#FFD452";
      ctx.lineWidth = 1.4;
      [-1.2, 1.1].forEach((ox, idx) => {
        ctx.beginPath();
        ctx.moveTo(ox, -4.6);
        ctx.quadraticCurveTo(
          ctrlX + (idx === 0 ? -0.8 : 0.8),
          ctrlY + (idx === 0 ? -0.5 : 0.7),
          endX,
          endY + (idx === 0 ? -0.4 : 0.5)
        );
        ctx.stroke();
      });
      // Đôi đũa phép gỗ nâu sẫm + đầu đũa lóe tia Lumos
      const gripX = noodleDir * (2.4 + slurpLift * 5.2);
      const gripY = -6.8 - slurpLift * 2.1;
      ctx.strokeStyle = wp.wand;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(gripX + noodleDir * 6.2, gripY - 3.0);
      ctx.lineTo(gripX - noodleDir * 2.4, gripY + 0.6);
      ctx.moveTo(gripX + noodleDir * 6.4, gripY - 1.2);
      ctx.lineTo(gripX - noodleDir * 2.2, gripY + 1.3);
      ctx.stroke();
      ctx.fillStyle = wp.lumos;
      ctx.beginPath();
      ctx.arc(gripX - noodleDir * 2.4, gripY + 0.8, 1.35, 0, Math.PI * 2);
      ctx.fill();
    }

    // Thân vạc sắt tròn bầu + 2 quai tròn hai bên
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(-6.4, -1.6, 1.8, 0, Math.PI * 2);
    ctx.arc(6.4, -1.6, 1.8, 0, Math.PI * 2);
    ctx.stroke();

    const cg = ctx.createRadialGradient(-2.0, -1.5, 1.0, 0, 1.0, 7.6);
    cg.addColorStop(0, wp.cauldronHi);
    cg.addColorStop(0.6, wp.cauldron);
    cg.addColorStop(1, "#121010");
    ctx.fillStyle = cg;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.moveTo(-6.2, -4.2);
    ctx.quadraticCurveTo(-7.8, 2.2, -4.4, 5.8);
    ctx.quadraticCurveTo(0, 7.2, 4.4, 5.8);
    ctx.quadraticCurveTo(7.8, 2.2, 6.2, -4.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Ngôi sao vàng chạm nổi giữa thân vạc
    ctx.fillStyle = wp.gold;
    ctx.beginPath();
    ctx.arc(0, 1.2, 1.35, 0, Math.PI * 2);
    ctx.fill();

    // Vành miệng vạc bằng sắt đúc
    ctx.fillStyle = wp.cauldronHi;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(-6.8, -5.2, 13.6, 1.9, 0.9);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return;
  }
  if (isSciFiSurface()) {
    const sp = getSciFiPropPalette();
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(effScale, effScale);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Hơi nhiệt mỏng bốc lên từ hộp khẩu phần tự hâm nóng
    for (let s = 0; s < 2; s++) {
      const spP = ((clock * 1.0) + s * 0.5) % 1;
      const sx = (s === 0 ? -2.6 : 2.6) + Math.sin(spP * Math.PI * 2 + s) * 0.9;
      const sy = -7.2 - spP * 9.0;
      const sa = Math.sin(spP * Math.PI) * 0.62;
      if (sa > 0.04) {
        ctx.strokeStyle = `rgba(${sp.ledRgb}, ${sa.toFixed(2)})`;
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(sx, sy + 2.8);
        ctx.lineTo(sx, sy - 2.2);
        ctx.stroke();
      }
    }

    // Miệng hộp khẩu phần phát sáng sợi dinh dưỡng vàng nóng
    ctx.fillStyle = "#FFD65C";
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.ellipse(0, -4.6, 5.6, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Sợi mì kéo lên bằng ĐÔI ĐŨA LASER ĐỎ hiện đại!
    if (slurpLift > 0.06) {
      const endX = noodleDir * (2.6 + slurpLift * 12.8);
      const endY = -5.4 + slurpLift * 3.1;
      const ctrlX = noodleDir * (1.8 + slurpLift * 6.2);
      const ctrlY = -7.0 - slurpLift * 3.4;
      ctx.strokeStyle = "#FFD04D";
      ctx.lineWidth = 1.4;
      [-1.2, 1.1].forEach((ox, idx) => {
        ctx.beginPath();
        ctx.moveTo(ox, -4.8);
        ctx.quadraticCurveTo(
          ctrlX + (idx === 0 ? -0.8 : 0.8),
          ctrlY + (idx === 0 ? -0.5 : 0.7),
          endX,
          endY + (idx === 0 ? -0.4 : 0.5)
        );
        ctx.stroke();
      });
      // Đôi đũa LED Laser đỏ
      const gripX = noodleDir * (2.4 + slurpLift * 5.2);
      const gripY = -6.8 - slurpLift * 2.1;
      ctx.strokeStyle = sp.led;
      ctx.lineWidth = 1.45;
      ctx.beginPath();
      ctx.moveTo(gripX + noodleDir * 6.0, gripY - 3.0);
      ctx.lineTo(gripX - noodleDir * 2.4, gripY + 0.6);
      ctx.moveTo(gripX + noodleDir * 6.2, gripY - 1.2);
      ctx.lineTo(gripX - noodleDir * 2.2, gripY + 1.3);
      ctx.stroke();
      ctx.strokeStyle = sp.core;
      ctx.lineWidth = 0.6;
      ctx.stroke();
    }

    // Thân hộp khẩu phần hợp kim vát cạnh (Cyber Ration Pod)
    const podG = ctx.createLinearGradient(-7, -4, 7, 7);
    podG.addColorStop(0, sp.metalLight);
    podG.addColorStop(0.5, sp.metal);
    podG.addColorStop(1, sp.metalDark);
    ctx.fillStyle = podG;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.moveTo(-6.6, -4.4);
    ctx.lineTo(6.6, -4.4);
    ctx.lineTo(5.2, 5.4);
    ctx.lineTo(3.8, 6.8);
    ctx.lineTo(-3.8, 6.8);
    ctx.lineTo(-5.2, 5.4);
    ctx.closePath();
    ctx.fill();

    // Dải đèn báo nhiệt LED đỏ-cam & vạch đo khẩu phần trên thân hộp
    ctx.save();
    ctx.clip();
    ctx.fillStyle = sp.led;
    ctx.fillRect(-7.5, -1.2, 15.0, 3.0);
    ctx.fillStyle = sp.core;
    ctx.fillRect(-4.6, -0.3, 5.2, 1.1);
    ctx.fillStyle = sp.metalDark;
    ctx.fillRect(1.8, -0.5, 2.8, 1.5);
    ctx.restore();

    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.moveTo(-6.6, -4.4);
    ctx.lineTo(6.6, -4.4);
    ctx.lineTo(5.2, 5.4);
    ctx.lineTo(3.8, 6.8);
    ctx.lineTo(-3.8, 6.8);
    ctx.lineTo(-5.2, 5.4);
    ctx.closePath();
    ctx.stroke();

    // Vành miệng hợp kim vát góc
    ctx.fillStyle = sp.rim;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.2;
    ctx.fillRect(-7.2, -5.5, 14.4, 1.9);
    ctx.strokeRect(-7.2, -5.5, 14.4, 1.9);
    ctx.restore();
    return;
  }
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(effScale, effScale);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // 2 làn khói nóng mảnh bay thẳng lên từ ly mì
  for (let s = 0; s < 2; s++) {
    const sp = ((clock * 0.95) + s * 0.5) % 1;
    const sx = (s === 0 ? -2.8 : 2.8) + Math.sin(sp * Math.PI * 2 + s) * 1.1;
    const sy = -7.2 - sp * 9.5;
    const sa = Math.sin(sp * Math.PI) * 0.68;
    if (sa > 0.04) {
      ctx.save();
      ctx.strokeStyle = isDarkTheme()
        ? `rgba(248, 244, 236, ${sa.toFixed(2)})`
        : `rgba(125, 114, 102, ${sa.toFixed(2)})`;
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(sx, sy + 3.2);
      ctx.quadraticCurveTo(sx - 1.3, sy + 1.5, sx, sy);
      ctx.quadraticCurveTo(sx + 1.3, sy - 1.5, sx, sy - 2.6);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Sợi mì vàng xoăn nhô lên trên miệng ly
  ctx.fillStyle = "#FFD65C";
  ctx.strokeStyle = outlineCol;
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  ctx.ellipse(0, -4.6, 5.8, 2.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Sợi mì kéo vòng cung từ miệng ly lên thẳng miệng Nori khi đang húp (slurpLift > 0)
  if (slurpLift > 0.06) {
    const endX = noodleDir * (2.6 + slurpLift * 12.8);
    const endY = -5.4 + slurpLift * 3.1;
    const ctrlX = noodleDir * (1.8 + slurpLift * 6.2);
    const ctrlY = -7.0 - slurpLift * 3.4;
    ctx.strokeStyle = "#F5B82E";
    ctx.lineWidth = 1.45;
    [-1.3, 1.1].forEach((ox, idx) => {
      ctx.beginPath();
      ctx.moveTo(ox, -4.8);
      ctx.quadraticCurveTo(
        ctrlX + (idx === 0 ? -0.9 : 0.9),
        ctrlY + (idx === 0 ? -0.5 : 0.7),
        endX,
        endY + (idx === 0 ? -0.4 : 0.5)
      );
      ctx.stroke();
    });
    // Đôi đũa gỗ mini gắp ngay đỉnh vòng cung sợi mì
    const gripX = noodleDir * (2.4 + slurpLift * 5.2);
    const gripY = -6.8 - slurpLift * 2.1;
    ctx.strokeStyle = "#9A6232";
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(gripX + noodleDir * 5.8, gripY - 3.0);
    ctx.lineTo(gripX - noodleDir * 2.4, gripY + 0.6);
    ctx.moveTo(gripX + noodleDir * 6.0, gripY - 1.2);
    ctx.lineTo(gripX - noodleDir * 2.2, gripY + 1.3);
    ctx.stroke();
  }

  // Thân ly mì hình thang cân trắng kem
  ctx.fillStyle = "#FFF7E8";
  ctx.strokeStyle = outlineCol;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-6.7, -4.4);
  ctx.lineTo(6.7, -4.4);
  ctx.lineTo(4.9, 6.4);
  ctx.quadraticCurveTo(0, 7.4, -4.9, 6.4);
  ctx.closePath();
  ctx.fill();

  // Dải đỏ cam đặc trưng ly mì tôm ở giữa thân
  ctx.save();
  ctx.clip();
  ctx.fillStyle = "#E45238";
  ctx.fillRect(-7.5, -1.6, 15.0, 5.2);
  ctx.fillStyle = "#FFD24C";
  ctx.fillRect(-7.5, -2.2, 15.0, 1.0);
  ctx.fillRect(-7.5, 3.3, 15.0, 0.9);
  ctx.restore();

  // Viền thân ly + miệng ly sắc nét
  ctx.strokeStyle = outlineCol;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-6.7, -4.4);
  ctx.lineTo(6.7, -4.4);
  ctx.lineTo(4.9, 6.4);
  ctx.quadraticCurveTo(0, 7.4, -4.9, 6.4);
  ctx.closePath();
  ctx.stroke();

  // Viền miệng ly trắng nổi
  ctx.fillStyle = "#FFFFFF";
  ctx.strokeStyle = outlineCol;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.roundRect(-7.3, -5.5, 14.6, 2.0, 1.0);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function updateBudgetVaultCat(ratio) {
  budgetCat.ratio = Math.max(0, Number(ratio) || 0);
  const track = document.getElementById("budgetStageTrack");
  if (track) track.classList.toggle("no-cat", state.catEnabled === false);
  const barEl = document.getElementById("budgetBar");
  if (barEl) {
    barEl.classList.toggle("warn", budgetCat.ratio >= 0.5 && budgetCat.ratio < 1.0);
    barEl.classList.toggle("over", budgetCat.ratio >= 1.0);
  }
  const wrap = document.getElementById("budgetCatWrap");
  if (wrap) {
    wrap.style.display = state.catEnabled === false ? "none" : "block";
    if (!budgetCat.clickBound) {
      budgetCat.clickBound = true;
      bindUniversalCatPetting(wrap, {
        charId: () => (isLotrSurface() ? getLotrCharForSlot("budget", budgetCat.ratio) : (budgetCat.ratio < 0.5 ? "usagi" : budgetCat.ratio < 1.0 ? "chiikawa" : "hachiware")),
        onTap: () => {
          budgetCat.wakeTimer = 8.5;
          budgetCat.bellyTimer = 0;
          budgetCat.hopTimer = 0.24;
          if (budgetCat.ratio < 0.5) {
            budgetCat.tapAction = "countMoney";
            budgetCat.tapDuration = 3.6;
            budgetCat.tapTimer = 3.6;
            SFX.catCoin(isLotrSurface() ? getLotrCharForSlot("budget", budgetCat.ratio) : "usagi");
          } else if (budgetCat.ratio < 1.0) {
            budgetCat.tapAction = "eatNoodle";
            budgetCat.tapDuration = 4.2;
            budgetCat.tapTimer = 4.2;
            SFX.catMeow("sad", isLotrSurface() ? "sam" : "chiikawa");
          } else {
            budgetCat.tapAction = "shakeWallet";
            budgetCat.tapDuration = 3.8;
            budgetCat.tapTimer = 3.8;
            SFX.catMeow("sad", isLotrSurface() ? "gollum" : "hachiware");
          }
          ensureBudgetCatLoop();
        },
        onPetStart: () => {
          budgetCat.isPetting = true;
          budgetCat.bellyTimer = 0;
          budgetCat.tapAction = "";
          budgetCat.tapTimer = 0;
          budgetCat.wakeTimer = 8.0;
          ensureBudgetCatLoop();
        },
        onPetEnd: () => {
          budgetCat.isPetting = false;
          budgetCat.bellyDuration = budgetCat.ratio < 0.5 ? 4.0 : budgetCat.ratio < 1.0 ? 3.8 : 3.6;
          budgetCat.bellyTimer = budgetCat.bellyDuration;
          if (budgetCat.ratio < 0.5) SFX.catMeow("happy", isLotrSurface() ? getLotrCharForSlot("budget", budgetCat.ratio) : "usagi");
        },
      });
    }
  }
  ensureBudgetCatLoop();
}

let _budgetCatInView = true;
let _budgetCatObs = null;
function stopBudgetCatLoop() {
  if (budgetCat.rafId !== null) {
    cancelAnimationFrame(budgetCat.rafId);
    budgetCat.rafId = null;
  }
}

function ensureBudgetCatLoop() {
  const wrapEl = document.getElementById("budgetCatWrap");
  if (wrapEl && !_budgetCatObs && typeof IntersectionObserver === "function") {
    _budgetCatObs = new IntersectionObserver((entries) => {
      _budgetCatInView = Boolean(entries[0]?.isIntersecting);
      if (_budgetCatInView) ensureBudgetCatLoop();
      else stopBudgetCatLoop();
    }, { rootMargin: "20px 0px" });
    _budgetCatObs.observe(wrapEl);
  }
  if (budgetCat.rafId !== null || !_budgetCatInView) return;
  const view = document.getElementById("view-spending");
  if (!view || !view.classList.contains("active") || state.catEnabled === false || document.hidden || (modalBackdrop && modalBackdrop.classList.contains("open"))) return;
  budgetCat.lastTs = performance.now();

  const tick = (now) => {
    const spView = document.getElementById("view-spending");
    const canvas = document.getElementById("budgetCatCanvas");
    if (!spView || !spView.classList.contains("active") || !canvas || !_budgetCatInView || state.catEnabled === false || document.hidden || (modalBackdrop && modalBackdrop.classList.contains("open"))) {
      budgetCat.rafId = null;
      return;
    }
    const isCalmBudget = !budgetCat.isPetting && budgetCat.petMix < 0.01 && budgetCat.hopTimer <= 0 && budgetCat.bellyTimer <= 0 && budgetCat.tapTimer <= 0;
    if (isCalmBudget && now - budgetCat.lastTs < 32) {
      budgetCat.rafId = requestAnimationFrame(tick);
      return;
    }
    const dt = Math.min(0.05, Math.max(0.004, (now - budgetCat.lastTs) / 1000));
    budgetCat.lastTs = now;
    budgetCat.clock += dt;

    const cw = Math.round(canvas.clientWidth || 0);
    if (cw >= 40) {
      const ch = 50;
      const dpr = typeof getAppRenderDpr === "function" ? getAppRenderDpr(3) : Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
        canvas.width = Math.round(cw * dpr);
        canvas.height = Math.round(ch * dpr);
      }
      const ctx = canvas.getContext("2d");
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cw, ch);

      const r = budgetCat.ratio;
      const budgetCkChar = r < 0.5 ? "usagi" : r < 1.0 ? "chiikawa" : "hachiware";
      const budgetLotrChar = getLotrCharForSlot("budget", r);
      const budgetWzChar = getWizardCharForSlot("budget", r);
      const pctClamped = Math.min(1, r);
      const pctInt = r >= 1.0 ? 100 : Math.min(100, Math.round(r * 100));
      const rawEdgeX = pctInt === 0 && r > 0 ? cw * pctClamped : cw * (pctInt / 100);

      if (budgetCat.wakeTimer > 0) budgetCat.wakeTimer = Math.max(0, budgetCat.wakeTimer - dt);
      if (budgetCat.hopTimer > 0) budgetCat.hopTimer = Math.max(0, budgetCat.hopTimer - dt);
      if (budgetCat.bellyTimer > 0 && !budgetCat.isPetting) {
        budgetCat.bellyTimer = Math.max(0, budgetCat.bellyTimer - dt);
      }
      if (budgetCat.tapTimer > 0) {
        budgetCat.tapTimer = Math.max(0, budgetCat.tapTimer - dt);
        if (budgetCat.tapTimer <= 0) budgetCat.tapAction = "";
      }
      const smooth = (cur, tgt, spd) => cur + (tgt - cur) * (1 - Math.exp(-spd * dt));
      budgetCat.petMix = smooth(budgetCat.petMix, budgetCat.isPetting ? 1 : 0, 12);

      // Bên trong thanh hạn mức lớn:
      // - 50% đến trước lúc sát vách phải (rawEdgeX < cw - 48): Nori đứng bên phải mép thanh, ĐẨY thẳng 2 tay vào thành hạn mức về bên trái!
      // - Khi thanh đẩy sát người (rawEdgeX >= cw - 48, ~85%–99%): Nori đứng bên trái mép thanh, túm trực tiếp 2 tay vào mép thanh (không dây) & NGẢ NGƯỜI RA SAU kéo về!
      const isPullMode = r >= 0.5 && r < 1.0 && rawEdgeX >= cw - 48;
      const isPushMode = r >= 0.5 && r < 1.0 && !isPullMode;
      const isStrainMode = isPushMode || isPullMode;

      // Nhịp đẩy (50%–~84%)
      const pushCycle = 0.5 + 0.5 * Math.sin(budgetCat.clock * 4.8);
      const pushPulse = Math.pow(pushCycle, 1.35);
      const pushShake = Math.sin(budgetCat.clock * 32) * 0.45 * pushPulse;
      const pushTiltVal = -0.14 - pushPulse * 0.05;
      const pushSqVal = -0.02 - pushPulse * 0.025;
      const pushEarVal = 0.30 + pushPulse * 0.12;
      const pushShiftX = -pushPulse * 0.6 + pushShake;

      // Nhịp kéo 2 tay ngả người ra sau (~85%–99%, sát người)
      const pullCycle = 0.5 + 0.5 * Math.sin(budgetCat.clock * 4.2);
      const pullHeave = Math.pow(pullCycle, 1.45);
      const pullShake = Math.sin(budgetCat.clock * 26) * 0.42 * pullHeave;
      const pullTiltVal = -0.22 - pullHeave * 0.11;
      const pullSqVal = -0.02 + pullHeave * 0.03;
      const pullEarVal = 0.34 + pullHeave * 0.14;
      const pullShiftX = -pullHeave * 1.4 + pullShake;

      const _isCkB = isChiikawaSurface();
      const baseGroundY = _isCkB ? 48.8 : 44.6;
      const pushGroundY = _isCkB ? 48.8 : 44.2;
      const pullGroundY = _isCkB ? 48.6 : 43.2;

      const strainTiltVal = isPullMode ? pullTiltVal : isPushMode ? pushTiltVal : 0;
      const strainSqVal = isPullMode ? pullSqVal : isPushMode ? pushSqVal : 0;
      const strainEarVal = isPullMode ? pullEarVal : isPushMode ? pushEarVal : 0.2;
      const strainShiftX = isPullMode ? pullShiftX : isPushMode ? pushShiftX : 0;
      const strainGroundY = isPullMode ? pullGroundY : isPushMode ? pushGroundY : baseGroundY;
      const strainFaceDir = isPullMode ? 0.78 : isPushMode ? -0.82 : 0;
      const strainIntensity = isPullMode ? pullHeave : isPushMode ? pushPulse : 0;

      const minSafeIdleX = isLotrSurface() && r < 0.5 ? 38 : 26;
      const baseIdleX = r >= 1.0
        ? Math.max(44, cw - 28)
        : isPullMode
        ? Math.max(26, rawEdgeX - 19.6)
        : isPushMode
        ? Math.min(cw - 24, Math.max(26, rawEdgeX + 21.4))
        : Math.max(minSafeIdleX, Math.min(cw - 26, rawEdgeX + (rawEdgeX > 12 ? 20 : 0)));

      let targetX = baseIdleX;
      if (budgetCat.tapTimer > 0 && budgetCat.tapAction === "countMoney") {
        targetX = Math.max(26, Math.min(cw - 40, baseIdleX));
      } else if (budgetCat.tapTimer > 0 && budgetCat.tapAction === "eatNoodle") {
        targetX = Math.max(40, Math.min(cw - 26, baseIdleX));
      } else if (r < 0.5 && (budgetCat.isPetting || budgetCat.bellyTimer > 0)) {
        targetX = Math.max(36, Math.min(cw - 36, baseIdleX));
      } else if (r < 1.0 && (budgetCat.isPetting || budgetCat.bellyTimer > 0)) {
        targetX = Math.max(32, Math.min(cw - 32, baseIdleX));
      } else if (budgetCat.bellyTimer > 0) {
        targetX = Math.max(28, Math.min(cw - 28, baseIdleX));
      }

      if (budgetCat.curX < 0 || Math.abs(budgetCat.curX - targetX) > cw * 0.65) {
        budgetCat.curX = targetX;
      } else {
        budgetCat.curX = smooth(budgetCat.curX, targetX, 11);
      }
      const cx = budgetCat.curX;

      const isNightSleep = typeof isLateNightHour === "function" && isLateNightHour() && budgetCat.wakeTimer <= 0;
      if (isChiikawaSurface() && r < 0.5 && !isNightSleep && !budgetCat.isPetting && budgetCat.bellyTimer <= 0 && budgetCat.tapTimer <= 0) {
        budgetCat._usagiShoutCd = (budgetCat._usagiShoutCd ?? 3.2) - dt;
        if (budgetCat._usagiShoutCd <= 0) {
          budgetCat._usagiShoutCd = 5.4 + Math.random() * 2.6;
          budgetCat.hopTimer = 0.24;
          SFX.catMeow("normal", "usagi");
        }
      }
      const wakeHop = budgetCat.hopTimer > 0 ? Math.sin((budgetCat.hopTimer / 0.24) * Math.PI) * 2.4 : 0;
      const groundY = baseGroundY - wakeHop;
      const { outlineCol: propInk } = getExactNoriPalette();

      const drawRichHappyFace = (c, pal, isChaoticGrin = false) => {
        if (pal && pal.id === "usagi") {
          [-4.45, 4.45].forEach((ex) => {
            drawChiikawaExactEye(c, pal, ex, -0.95, 2.02, 2.12, false);
          });
          drawChiikawaMouth(c, pal, isChaoticGrin
            ? { type: "usagiGrin", my: 0.48, w: 2.25 }
            : { type: "w", my: 0.56, w: 1.95 });
          return;
        }
        c.fillStyle = pal.cheek;
        c.globalAlpha = 0.82;
        c.beginPath();
        c.ellipse(-8.4, 1.6, 2.25, 1.3, 0, 0, Math.PI * 2);
        c.ellipse(8.4, 1.6, 2.25, 1.3, 0, 0, Math.PI * 2);
        c.fill();
        c.globalAlpha = 1;
        c.strokeStyle = pal.mouthLine;
        c.lineWidth = 1.75;
        c.beginPath();
        c.arc(-5.6, 0.5, 2.2, 1.15 * Math.PI, 1.85 * Math.PI);
        c.stroke();
        c.beginPath();
        c.arc(5.6, 0.5, 2.2, 1.15 * Math.PI, 1.85 * Math.PI);
        c.stroke();
        c.lineWidth = 1.55;
        c.beginPath();
        c.moveTo(-2.85, 0.8);
        c.quadraticCurveTo(-1.425, 2.8, 0, 1.1);
        c.quadraticCurveTo(1.425, 2.8, 2.85, 0.8);
        c.stroke();
      };

      // Khuôn mặt mốc 50%–99% khi không gồng: hơi rén nhẹ, đổ giọt mồ hôi nhỏ
      const drawFrugalFace = (c, pal) => {
        const isCkFrugal = pal && pal.id === "chiikawa";
        if (!isChiikawaSurface()) {
          c.fillStyle = pal.cheek;
          c.globalAlpha = 0.62;
          c.beginPath();
          c.ellipse(-8.4, 1.7, 2.05, 1.2, 0, 0, Math.PI * 2);
          c.ellipse(8.4, 1.7, 2.05, 1.2, 0, 0, Math.PI * 2);
          c.fill();
          c.globalAlpha = 1;
        }

        const rX = isCkFrugal ? 2.15 : 2.0;
        const rY = isCkFrugal ? 2.22 : 2.2;
        [isCkFrugal ? -4.90 : -5.7, isCkFrugal ? 4.90 : 5.7].forEach((ex) => {
          const ey = isCkFrugal ? -0.95 : -0.15;
          if (isCkFrugal) {
            drawChiikawaExactEye(c, pal, ex, ey, rX, rY, false);
            return;
          }
          if (pal.isBlack) {
            c.fillStyle = "#FFFDF7";
            c.beginPath();
            c.ellipse(ex, ey, rX * 1.05, rY * 1.05, 0, 0, Math.PI * 2);
            c.fill();
            c.fillStyle = "#1D1F28";
            c.beginPath();
            c.ellipse(ex, ey + 0.15, rX * 0.64, rY * 0.66, 0, 0, Math.PI * 2);
            c.fill();
            c.fillStyle = "#FFFFFF";
            c.beginPath();
            c.arc(ex - rX * 0.34, ey - rY * 0.34, 0.65, 0, Math.PI * 2);
            c.fill();
          } else {
            c.fillStyle = pal.eye;
            c.beginPath();
            c.ellipse(ex, ey, rX, rY, 0, 0, Math.PI * 2);
            c.fill();
            c.fillStyle = pal.eyeShine || "#FFFFFF";
            c.beginPath();
            c.arc(ex - rX * 0.32, ey - rY * 0.34, 0.65, 0, Math.PI * 2);
            c.fill();
          }
        });

        if (isChiikawaSurface()) {
          drawChiikawaMouth(c, pal, { type: "wavy", my: 0.6 });
        } else {
          c.strokeStyle = pal.mouthLine;
          c.lineWidth = 1.45;
          c.beginPath();
          c.moveTo(-2.7, 2.1);
          c.quadraticCurveTo(-1.35, 1.2, 0, 2.0);
          c.quadraticCurveTo(1.35, 2.8, 2.7, 1.9);
          c.stroke();
        }

        const swY = -5.2 + ((budgetCat.clock * 4.2) % 3.6);
        c.fillStyle = "#7AD8FF";
        c.strokeStyle = "#266899";
        c.lineWidth = 0.9;
        c.beginPath();
        c.moveTo(10.3, swY - 2.1);
        c.quadraticCurveTo(12.0, swY + 0.8, 10.3, swY + 1.8);
        c.quadraticCurveTo(8.6, swY + 0.8, 10.3, swY - 2.1);
        c.fill();
        c.stroke();
      };

      const drawTearyBrokeFace = (c, pal) => {
        if (!isChiikawaSurface()) {
          c.fillStyle = pal.cheek;
          c.globalAlpha = 0.55;
          c.beginPath();
          c.ellipse(-8.4, 1.8, 2.0, 1.2, 0, 0, Math.PI * 2);
          c.ellipse(8.4, 1.8, 2.0, 1.2, 0, 0, Math.PI * 2);
          c.fill();
          c.globalAlpha = 1;
        } else if (pal && pal.id === "hachiware") {
          // Sọc xanh lo lắng đổ bóng trên trán Hachiware khi hết sạch tiền (>=100%)!
          drawChiikawaGloomLines(c, 0, -5.0, 0.92);
        }
        if (isChiikawaSurface()) {
          [-4.90, 4.90].forEach((ex) => {
            drawChiikawaExactEye(c, pal, ex, -0.95, 2.12, 2.20, false);
            c.fillStyle = "rgba(148, 222, 255, 0.92)";
            c.beginPath();
            c.ellipse(ex, 1.25, 1.55, 0.72, 0, 0, Math.PI * 2);
            c.fill();
          });
        } else {
          c.fillStyle = pal.isBlack ? "#FFFDF7" : pal.eye;
          c.beginPath();
          c.ellipse(-5.6, -0.3, 2.0, 2.2, 0, 0, Math.PI * 2);
          c.ellipse(5.6, -0.3, 2.0, 2.2, 0, 0, Math.PI * 2);
          c.fill();
          if (pal.isBlack) {
            c.fillStyle = "#1D1F28";
            c.beginPath();
            c.ellipse(-5.8, -0.3, 1.2, 1.35, 0, 0, Math.PI * 2);
            c.ellipse(5.4, -0.3, 1.2, 1.35, 0, 0, Math.PI * 2);
            c.fill();
          }
          c.fillStyle = "#7AD8FF";
          c.beginPath();
          c.arc(-6.3, 0.85, 1.2, 0, Math.PI * 2);
          c.arc(4.9, 0.85, 1.2, 0, Math.PI * 2);
          c.fill();
          c.fillStyle = "#FFFFFF";
          c.beginPath();
          c.arc(-6.2, -1.1, 0.65, 0, Math.PI * 2);
          c.arc(5.0, -1.1, 0.65, 0, Math.PI * 2);
          c.fill();
        }
        if (isChiikawaSurface()) {
          drawChiikawaMouth(c, pal, { type: "teary", my: 0.65 });
        } else {
          c.strokeStyle = pal.mouthLine;
          c.lineWidth = 1.45;
          c.beginPath();
          c.moveTo(-3.2, 2.6);
          c.quadraticCurveTo(-1.6, 1.4, 0, 2.2);
          c.quadraticCurveTo(1.6, 1.4, 3.2, 2.6);
          c.stroke();
        }
      };

      // Mặt gồng đẩy / kéo hạn mức (> < nhắm tít + má hồng + miệng mím ^ gắng sức + giọt mồ hôi, KHÔNG lông mày)
      const drawStrainEffortFace = (c, pal, sweatSide = -1) => {
        if (!isChiikawaSurface()) {
          c.fillStyle = pal.cheek;
          c.globalAlpha = 0.78;
          c.beginPath();
          c.ellipse(-8.4, 1.65, 2.25, 1.25, 0, 0, Math.PI * 2);
          c.ellipse(8.4, 1.65, 2.25, 1.25, 0, 0, Math.PI * 2);
          c.fill();
          c.globalAlpha = 1;
        }

        c.strokeStyle = pal.mouthLine;
        c.lineWidth = 1.75;
        c.beginPath();
        c.moveTo(-7.2, -1.6); c.lineTo(-4.3, -0.1); c.lineTo(-7.2, 1.4);
        c.moveTo(7.2, -1.6); c.lineTo(4.3, -0.1); c.lineTo(7.2, 1.4);
        c.stroke();

        if (isChiikawaSurface()) {
          drawChiikawaMouth(c, pal, { type: "frown", my: 0.55 });
        } else {
          c.lineWidth = 1.55;
          c.beginPath();
          c.moveTo(-2.7, 2.35);
          c.quadraticCurveTo(0, 0.45, 2.7, 2.35);
          c.stroke();
        }

        const swX = sweatSide * 10.6;
        const swY = -5.0 + ((budgetCat.clock * 7.5) % 4.2);
        c.fillStyle = "#7AD8FF";
        c.strokeStyle = "#266899";
        c.lineWidth = 0.9;
        c.beginPath();
        c.moveTo(swX, swY - 2.1);
        c.quadraticCurveTo(swX - 1.7, swY + 0.8, swX, swY + 1.8);
        c.quadraticCurveTo(swX + 1.7, swY + 0.8, swX, swY - 2.1);
        c.fill();
        c.stroke();
      };

      // Vạch gồng sức nhỏ sau lưng khi đẩy hoặc kéo cực đại (KHÔNG có dây!)
      const drawStrainMarks = (catXPos, catYPos, backDir, intensity, alphaMix = 1) => {
        if (alphaMix <= 0.04 || intensity <= 0.42) return;
        const stA = ((intensity - 0.42) / 0.58) * 0.62 * alphaMix;
        ctx.save();
        ctx.strokeStyle = propInk;
        ctx.globalAlpha = stA;
        ctx.lineCap = "round";
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(catXPos + backDir * 20.5, catYPos - 15.5);
        ctx.lineTo(catXPos + backDir * 24.0, catYPos - 17.5);
        ctx.moveTo(catXPos + backDir * 21.5, catYPos - 10.5);
        ctx.lineTo(catXPos + backDir * 25.0, catYPos - 11.2);
        ctx.stroke();
        ctx.restore();
      };

      // 2 tay trực tiếp ĐẨY (bên trái) hoặc KÉO (bên phải) ngay mép thành hạn mức (không dây!)
      const drawStrainPaws = (mode, pal, outlineCol, rx, ry, mix = 1) => {
        if (mix <= 0.04) return;
        const pawList = isPullMode
          ? [
              // 2 tay vươn thẳng sang phải túm trực tiếp vào mép thành hạn mức, giãn căng theo pullHeave khi ngả người ra sau!
              {
                px: rx * (0.64 + 0.34 * mix) + pullHeave * 2.2 * mix,
                py: -ry * 0.88 + pullHeave * 0.8 * mix,
                rot: -1.36 - pullTiltVal * 0.85,
                rw: 2.2 * mix,
                rh: (5.2 + pullHeave * 1.2) * mix,
              },
              {
                px: rx * (0.62 + 0.33 * mix) + pullHeave * 2.2 * mix,
                py: -ry * 0.41 + pullHeave * 0.8 * mix,
                rot: -1.44 - pullTiltVal * 0.85,
                rw: 2.15 * mix,
                rh: (5.0 + pullHeave * 1.2) * mix,
              },
            ]
          : [
              // 2 tay tì trực tiếp sang trái ép thẳng vào thành hạn mức đẩy ngược về!
              {
                px: -rx * (0.62 + 0.31 * mix),
                py: -ry * 1.11,
                rot: 1.48,
                rw: 2.2 * mix,
                rh: 4.6 * mix,
              },
              {
                px: -rx * (0.60 + 0.30 * mix),
                py: -ry * 0.64,
                rot: 1.56,
                rw: 2.15 * mix,
                rh: 4.4 * mix,
              },
            ];

        pawList.forEach((p) => {
          ctx.save();
          ctx.translate(p.px, p.py);
          ctx.rotate(p.rot);
          ctx.beginPath();
          ctx.ellipse(0, 0, p.rw, p.rh, 0, 0, Math.PI * 2);
          if (mode === "outline") {
            ctx.fillStyle = outlineCol;
            ctx.strokeStyle = outlineCol;
            ctx.lineWidth = 4.2;
            ctx.stroke();
            ctx.fill();
          } else {
            ctx.fillStyle = pal.body;
            ctx.fill();
          }
          ctx.restore();
        });
      };

      if (budgetCat.isPetting || (budgetCat.petMix > 0.04 && budgetCat.bellyTimer <= 0 && budgetCat.tapTimer <= 0)) {
        // Đang xoa đầu:
        // - Dưới 50%: đống tiền & xu vàng trồi lên dưới lưng
        // - 50%–99%: 3 tờ tiền lẻ lót mỏng trồi mượt lên dưới lưng (ít ít nhưng vẫn còn tiền!)
        const pm = budgetCat.petMix;
        const strainRem = isStrainMode ? (1 - pm) : 0;
        const petSq = (-0.1 + Math.sin(budgetCat.clock * 3.0) * 0.022) * pm + strainSqVal * strainRem;
        const petTilt = Math.sin(budgetCat.clock * 6.8) * 0.055 * pm + strainTiltVal * strainRem;
        const petX = cx + strainShiftX * strainRem;
        const bedLift = r < 0.5 ? 3.8 * pm : r < 1.0 ? 1.4 * pm : 0;
        const petY = (baseGroundY - bedLift) * pm + strainGroundY * (1 - pm);
        if (r < 0.5) {
          drawMoneyPileBed(ctx, petX, 48.2, pm, propInk, budgetCat.clock, "back");
        } else if (r < 1.0) {
          drawSparseBillsBed(ctx, petX, 48.2, pm, propInk, budgetCat.clock, "back");
        }
        drawExactNoriBase(ctx, {
          chiikawaChar: budgetCkChar,
          chiikawaExpr: (r >= 1.0 && isChiikawaSurface()) ? "sadWet" : (pm > 0.25 ? "pet" : (isStrainMode ? "strain" : "frugal")),
          chiikawaClock: budgetCat.clock,
          chiikawaSweatSide: isPullMode ? -1 : 1,
          lotrChar: budgetLotrChar,
          wizardChar: budgetWzChar,
          x: petX,
          y: petY,
          faceDir: strainFaceDir * strainRem,
          squash: petSq,
          tilt: petTilt,
          earDroop: 0.22 * pm + strainEarVal * (1 - pm),
          skipHat: pm > 0.35,
          skipVisor: pm > 0.35,
          lotrSkipEyes: pm > 0.25,
          showShadow: false,
          extraPass: strainRem > 0.05 ? (mode, pal, outlineCol, rx, ry) => drawStrainPaws(mode, pal, outlineCol, rx, ry, strainRem) : null,
          faceDraw: pm > 0.25 ? drawPettingHappyFace : (c, pal) => (isStrainMode ? drawStrainEffortFace(c, pal, isPullMode ? -1 : 1) : drawFrugalFace(c, pal)),
        });
        if (r < 0.5) {
          if (isChiikawaSurface()) {
            drawCashBundleMini(ctx, Math.min(cw - 14, petX + 22), petY - 3.6, 0, propInk, 0.92, 1.0);
          } else if (isLotrSurface()) {
            drawCashBundleMini(ctx, Math.max(14, petX - 22), petY - 3.6, 0, propInk, 0.92, 1.0);
          } else {
            drawCashBundleMini(ctx, petX + Math.sin(petTilt) * 21.5, petY - Math.cos(petTilt) * 23.8 + pm * 2.1, petTilt * 0.95, propInk, 1.0, 1.0);
          }
          drawMoneyPileBed(ctx, petX, 48.2, pm, propInk, budgetCat.clock, "front");
        } else if (r < 1.0) {
          drawThinCashMini(ctx, petX + Math.sin(petTilt) * 21.5, petY - Math.cos(petTilt) * 22.8 + pm * 2.1, petTilt * 0.95, propInk, 1.0, 1.0, budgetCat.clock * 4.2);
          drawSparseBillsBed(ctx, petX, 48.2, pm, propInk, budgetCat.clock, "front");
        } else {
          const wDist = _isCkB ? 27.6 : 21.5;
          const wx = petX + Math.sin(petTilt) * (_isCkB ? 26.8 : 20.5);
          const wy = petY - Math.cos(petTilt) * wDist + pm * 2.1;
          drawLeatherWalletMini(ctx, wx, wy, petTilt * 0.95, propInk, _isCkB ? 0.92 : 1.0, 1.0);
        }
        if (pm > 0.15) {
          ctx.save();
          ctx.globalAlpha = pm;
          drawPettingHeartsOverlay(ctx, cx, r < 0.5 ? 12 : 14, budgetCat.clock);
          ctx.restore();
        }
      } else if (budgetCat.bellyTimer > 0) {
        // SAU KHI VUỐT XONG (animation liền mạch từ lúc xoa đầu -> lăn ngửa -> đứng dậy):
        // - Dưới 50%: Nori nằm ngửa trên đống tiền & xu vàng lấp lánh
        // - 50%–99%: Nori nằm ngửa trên 3 tờ tiền lót mỏng + tờ tiền trên đầu rơi nhẹ cạnh lưng (tròn 4 tờ ít ỏi!), đứng dậy liền mạch về dáng đẩy/kéo
        // - >= 100%: Nori nằm ngửa không tiền, ví da rỗng rơi sang bên cạnh
        const elapsed = Math.max(0, budgetCat.bellyDuration - budgetCat.bellyTimer);
        const rem = budgetCat.bellyTimer;
        const inEnv = smoothstep01(0, 0.30, elapsed);
        const outEnv = smoothstep01(0, 0.48, rem);
        const env = inEnv * outEnv;
        const isExitingBelly = rem < 0.48;
        const richPileMix = r < 0.5 ? Math.min(1, Math.max(smoothstep01(0, 0.20, elapsed), budgetCat.petMix)) * outEnv : 0;
        const sparseBedMix = r >= 0.5 && r < 1.0 ? Math.min(1, Math.max(smoothstep01(0, 0.20, elapsed), budgetCat.petMix)) * outEnv : 0;

        const fallDir = cx > cw * 0.52 ? -1 : 1;
        const dropP = smoothstep01(0.02, 0.44, elapsed);
        const retP = 1 - smoothstep01(0.02, 0.48, rem);
        const propBesideMix = dropP * (1 - retP);
        const landingBounce =
          elapsed >= 0.4 && elapsed <= 0.68
            ? Math.sin(((elapsed - 0.4) / 0.28) * Math.PI) * 2.4
            : 0;
        const arcLift = Math.sin(propBesideMix * Math.PI) * 7.6;

        if (r < 0.5 && richPileMix > 0.03) {
          drawMoneyPileBed(ctx, cx, 48.2, richPileMix, propInk, budgetCat.clock, "back");
        } else if (r >= 0.5 && r < 1.0 && sparseBedMix > 0.03) {
          drawSparseBillsBed(ctx, cx, 48.2, sparseBedMix, propInk, budgetCat.clock, "back");
        }

        if (env > 0.22) {
          const bellyRoll = smoothstep01(0.22, 0.58, env);
          drawExactBellyUpNori(ctx, {
            chiikawaChar: budgetCkChar,
            wizardChar: budgetWzChar,
            x: cx,
            y: _isCkB ? 48.2 : (r < 0.5 ? 46.2 - 5.0 * richPileMix : r < 1.0 ? 46.2 - 1.6 * sparseBedMix : 46.2),
            clock: budgetCat.clock,
            isPetting: r < 0.5,
            scaleX: 1.0 + (1 - bellyRoll) * 0.14,
            scaleY: 0.84 + bellyRoll * 0.16,
          });
          ctx.save();
          ctx.globalAlpha = env;
          drawPettingHeartsOverlay(ctx, cx, r < 0.5 ? 14 : r < 1.0 ? 17 : 19, budgetCat.clock);
          ctx.restore();
        } else {
          // Chuyển mượt không khựng: lúc bắt đầu nằm giữ nguyên dáng lim dim hạ xuống; chỉ lúc đứng dậy mới hòa mượt về dáng đẩy/kéo!
          const exitP = isExitingBelly ? Math.max(0, 1 - env / 0.22) : 0;
          const upStrainMix = isStrainMode && isExitingBelly ? exitP : 0;
          const standX = cx + strainShiftX * upStrainMix;
          const standY = (baseGroundY - 3.8 * richPileMix - 1.4 * sparseBedMix) * (1 - upStrainMix) + strainGroundY * upStrainMix;
          const standTilt = strainTiltVal * upStrainMix;
          const standSq = !isExitingBelly
            ? -0.10 - (env / 0.22) * 0.06
            : -0.12 * (1 - exitP) * (1 - upStrainMix) + strainSqVal * upStrainMix;
          drawExactNoriBase(ctx, {
            chiikawaChar: budgetCkChar,
            chiikawaExpr: (r >= 1.0 && isChiikawaSurface()) ? "sadWet" : (!isExitingBelly ? "pet" : (r < 0.5 ? "happy" : (isStrainMode ? "strain" : "frugal"))),
            chiikawaClock: budgetCat.clock,
            lotrChar: budgetLotrChar,
          wizardChar: budgetWzChar,
            lotrSkipEyes: !isExitingBelly,
            x: standX,
            y: standY,
            faceDir: strainFaceDir * upStrainMix,
            squash: standSq,
            tilt: standTilt,
            earDroop: !isExitingBelly
              ? 0.22
              : r < 0.5
              ? 0.14
              : isStrainMode
              ? 0.22 * (1 - upStrainMix) + strainEarVal * upStrainMix
              : 0.4,
            showShadow: false,
            extraPass: upStrainMix > 0.08 ? (mode, pal, outlineCol, rx, ry) => drawStrainPaws(mode, pal, outlineCol, rx, ry, upStrainMix) : null,
            faceDraw: !isExitingBelly
              ? drawPettingHappyFace
              : r < 0.5
              ? drawRichHappyFace
              : isStrainMode
              ? (c, pal) => drawStrainEffortFace(c, pal, isPullMode ? -1 : 1)
              : drawTearyBrokeFace,
          });
        }

        if (r < 0.5) {
          if (isLotrSurface()) {
            const sideX = Math.max(14, cx - 22);
            const sideY = baseGroundY - 3.8 * richPileMix - 3.6;
            const px = sideX;
            const py = sideY + (42.6 - sideY) * propBesideMix;
            drawCashBundleMini(ctx, px, py, -0.12 * propBesideMix, propInk, 0.92, 1.0);
          } else {
            const headY = baseGroundY - 3.8 * richPileMix - 23.8;
            const restX = Math.max(15, Math.min(cw - 15, cx + fallDir * 24));
            const restY = 42.6;
            const px = cx + (restX - cx) * propBesideMix;
            const py = headY + (restY - headY) * propBesideMix - arcLift - landingBounce;
            const pRot = fallDir * 0.22 * propBesideMix;
            drawCashBundleMini(ctx, px, py, pRot, propInk, 0.94, 1.0);
          }
          if (richPileMix > 0.03) {
            drawMoneyPileBed(ctx, cx, 48.2, richPileMix, propInk, budgetCat.clock, "front");
          }
        } else if (r < 1.0) {
          const headStrainMix = isStrainMode && isExitingBelly ? (1 - propBesideMix) : 0;
          const headX = cx + strainShiftX * headStrainMix + Math.sin(strainTiltVal * headStrainMix) * 21.5;
          const headY = ((baseGroundY - 1.4 * sparseBedMix) * (1 - headStrainMix) + strainGroundY * headStrainMix) - Math.cos(strainTiltVal * headStrainMix) * 22.8;
          const restX = Math.max(14, Math.min(cw - 14, cx + fallDir * 22.5));
          const restY = 44.3;
          const flutterDrop = Math.sin(propBesideMix * Math.PI * 2) * 2.0 * (1 - Math.abs(propBesideMix * 2 - 1));
          const bx = headX + (restX - headX) * propBesideMix + flutterDrop * fallDir;
          const by = headY + (restY - headY) * propBesideMix - arcLift * 0.85 - landingBounce * 0.65;
          const bRot = strainTiltVal * 0.92 * headStrainMix + fallDir * 0.16 * propBesideMix + Math.sin(propBesideMix * Math.PI * 2) * 0.24 * (1 - Math.abs(propBesideMix * 2 - 1));
          drawThinCashMini(ctx, bx, by, bRot, propInk, 1.0, 1.0, budgetCat.clock * (propBesideMix > 0.85 ? 1.5 : 5.5));
          if (sparseBedMix > 0.03) {
            drawSparseBillsBed(ctx, cx, 48.2, sparseBedMix, propInk, budgetCat.clock, "front");
          }
        } else {
          const headY = baseGroundY - 21.5;
          const restX = Math.max(16, Math.min(cw - 16, cx + fallDir * 32));
          const restY = 42.0;
          const wx = cx + (restX - cx) * propBesideMix;
          const wy = headY + (restY - headY) * propBesideMix - arcLift - landingBounce;
          const wRot = fallDir * 0.24 * propBesideMix;
          drawLeatherWalletMini(ctx, wx, wy, wRot, propInk, 1.0, 1.0);
        }
      } else if (budgetCat.tapTimer > 0 && budgetCat.tapAction === "countMoney") {
        // TAP DƯỚI 50%: Sấp tiền từ trên đầu hạ mượt xuống tay -> đếm tiền bay lất phất -> đặt mượt lại lên đầu!
        const elapsed = budgetCat.tapDuration - budgetCat.tapTimer;
        const rem = budgetCat.tapTimer;
        const inP = smoothstep01(0, 0.34, elapsed);
        const outP = smoothstep01(0, 0.44, rem);
        const blend = inP * outP;
        const activeCount = smoothstep01(0.22, 0.42, elapsed) * smoothstep01(0.28, 0.56, rem);

        const flick = Math.sin(elapsed * 16) * activeCount;
        const bob = Math.abs(Math.sin(elapsed * 8)) * 1.0 * activeCount;

        drawExactNoriBase(ctx, {
          chiikawaChar: budgetCkChar,
          chiikawaExpr: activeCount > 0.25 ? "usagiGrin" : "happy",
          chiikawaClock: budgetCat.clock,
          chiikawaArmMode: blend > 0.2 ? "countMoney" : "",
          lotrChar: budgetLotrChar,
          wizardChar: budgetWzChar,
          x: cx,
          y: baseGroundY - bob,
          faceDir: 0.36 * blend,
          squash: Math.sin(elapsed * 16) * 0.03 * activeCount,
          earDroop: 0,
          showShadow: false,
          extraPass: (mode, pal, outlineCol, rx, ry) => {
            if (blend < 0.04) return;
            ctx.save();
            ctx.translate(rx * (0.48 + 0.36 * blend), -ry * (0.55 + 0.3 * blend) + flick * 2.0);
            ctx.rotate(1.05 * blend - flick * 0.35);
            ctx.beginPath();
            ctx.ellipse(0, 0, 2.2 * blend, 4.4 * blend, 0, 0, Math.PI * 2);
            if (mode === "outline") {
              ctx.fillStyle = outlineCol;
              ctx.strokeStyle = outlineCol;
              ctx.lineWidth = 4.2;
              ctx.stroke();
              ctx.fill();
            } else {
              ctx.fillStyle = pal.body;
              ctx.fill();
            }
            ctx.restore();
          },
          faceDraw: (c, pal) => {
            if (isChiikawaSurface() && activeCount > 0.25) {
              const rX = 1.92, rY = 2.12;
              [-5.05, 5.05].forEach((ex) => {
                c.fillStyle = pal.eye;
                c.beginPath();
                c.ellipse(ex, -0.35, rX, rY, 0, 0, Math.PI * 2);
                c.fill();
                c.fillStyle = pal.eyeShine || "#FFFFFF";
                c.beginPath();
                c.arc(ex - rX * 0.3, -0.35 - rY * 0.32, 0.65, 0, Math.PI * 2);
                c.fill();
              });
              drawChiikawaMouth(c, pal, { type: "w", my: 0.55, w: 2.28, openSmile: true });
              return;
            }
            drawRichHappyFace(c, pal);
            if (activeCount > 0.25) {
              c.save();
              c.globalAlpha = activeCount;
              c.fillStyle = pal.pink || "#FF7B89";
              c.beginPath();
              c.arc(0, 1.4, 2.0, 0, Math.PI);
              c.fill();
              c.restore();
            }
          },
        });

        const headX = isLotrSurface() ? Math.max(14, cx - 22) : cx;
        const headY = isLotrSurface() ? baseGroundY - 3.6 : baseGroundY - 23.8;
        const handX = cx + 19;
        const handY = 39.2 - bob * 0.4;
        const arcLift = Math.sin(blend * Math.PI) * (isLotrSurface() ? 4.2 : 7.5);
        const bx = headX + (handX - headX) * blend;
        const by = headY + (handY - headY) * blend - arcLift;
        const bRot = (-0.12 + flick * 0.14) * blend;
        drawCashBundleMini(ctx, bx, by, bRot, propInk, (isLotrSurface() ? 0.92 : 1) - 0.08 * blend, 1);

        if (activeCount > 0.04) {
          for (let k = 0; k < 3; k++) {
            const bp = ((elapsed * 1.15) + k * 0.33) % 1;
            const fx = handX + 2 + bp * (13 + k * 4) + Math.sin(bp * 8 + k) * 2.4;
            const fy = handY - 4 - bp * 24;
            const brot = -0.35 + bp * 1.4 + Math.sin(bp * 10 + k) * 0.3;
            const ba = Math.sin(bp * Math.PI) * activeCount;
            if (ba > 0.05) drawCashBillMini(ctx, fx, fy, 12.2, 6.2, brot, propInk, ba);
          }
          const spA = (0.35 + 0.65 * Math.abs(Math.sin(elapsed * 7.5))) * activeCount;
          drawNoriSparkle(ctx, cx - 17, 15 - bob, 3.4, spA);
          drawNoriSparkle(ctx, cx + 9, 10 - bob, 2.8, activeCount * (1.0 - spA * 0.5));
        }

      } else if (budgetCat.tapTimer > 0 && budgetCat.tapAction === "eatNoodle") {
        // TAP 50%–99%: Chuyển mượt từ dáng đẩy/kéo hạn mức sang cụp tai rưng rưng lặng lẽ ăn mì tôm (KHÔNG lông mày!), ăn xong mượt về lại đẩy/kéo!
        const elapsed = budgetCat.tapDuration - budgetCat.tapTimer;
        const rem = budgetCat.tapTimer;
        const inP = smoothstep01(0, 0.42, elapsed);
        const outP = smoothstep01(0, 0.48, rem);
        const blend = inP * outP;
        const strainRem = isStrainMode ? (1 - blend) : 0;
        const eatActive = smoothstep01(0.28, 0.56, elapsed) * smoothstep01(0.36, 0.68, rem);

        const cupSide = cx > cw * 0.45 ? -1 : 1;
        const cycle = (elapsed * 0.92) % 1;
        const slurpLift = eatActive * Math.max(0, Math.sin(cycle * Math.PI * 2));
        const chewWave = eatActive * (1 - slurpLift * 0.72) * Math.sin(elapsed * 12.5);
        const chewBounce = Math.abs(chewWave) * 0.32;
        const curX = cx + strainShiftX * strainRem;
        const curY = (baseGroundY - chewBounce) * (1 - strainRem) + strainGroundY * strainRem;
        const curTilt = (cupSide * (0.09 + slurpLift * 0.05) * blend + chewWave * 0.012) + strainTiltVal * strainRem;
        const curSq = (-0.055 + chewWave * 0.022 - slurpLift * 0.015) * blend + strainSqVal * strainRem;
        const curEarDroop = strainEarVal * (1 - blend) + (0.54 + slurpLift * 0.08) * blend;

        drawExactNoriBase(ctx, {
          chiikawaChar: budgetCkChar,
          chiikawaExpr: blend > 0.3 ? "chew" : "frugal",
          chiikawaClock: budgetCat.clock,
          chiikawaArmMode: blend > 0.2 ? "eatNoodle" : "",
          chiikawaCupSide: cupSide,
          lotrChar: budgetLotrChar,
          wizardChar: budgetWzChar,
          x: curX,
          y: curY,
          faceDir: strainFaceDir * strainRem + cupSide * 0.48 * blend,
          squash: curSq,
          earDroop: curEarDroop,
          tilt: curTilt,
          showShadow: false,
          extraPass: (mode, pal, outlineCol, rx, ry) => {
            if (strainRem > 0.05) {
              drawStrainPaws(mode, pal, outlineCol, rx, ry, strainRem);
            }
            if (blend < 0.04) return;
            const drawPaw = (px, py, rot, rw, rh) => {
              if (rw < 0.6 || rh < 1.0) return;
              ctx.save();
              ctx.translate(px, py);
              ctx.rotate(rot);
              ctx.beginPath();
              ctx.ellipse(0, 0, rw, rh, 0, 0, Math.PI * 2);
              if (mode === "outline") {
                ctx.fillStyle = outlineCol;
                ctx.strokeStyle = outlineCol;
                ctx.lineWidth = 4.2;
                ctx.stroke();
                ctx.fill();
              } else {
                ctx.fillStyle = pal.body;
                ctx.fill();
              }
              ctx.restore();
            };
            drawPaw(
              cupSide * rx * (0.52 + 0.38 * blend),
              -ry * (0.55 + 0.22 * blend),
              cupSide * 1.12 * blend,
              2.15 * blend,
              4.3 * blend
            );
            drawPaw(
              cupSide * rx * (0.44 + 0.34 * blend),
              -ry * (0.95 + 0.28 * blend) - slurpLift * 2.4,
              cupSide * (0.95 - slurpLift * 0.35) * blend,
              2.05 * blend,
              4.0 * blend
            );
          },
          faceDraw: (c, pal) => {
            if (blend < 0.25) {
              if (isStrainMode) drawStrainEffortFace(c, pal, isPullMode ? -1 : 1);
              else drawFrugalFace(c, pal);
              return;
            }
            c.strokeStyle = "#4E8FE2";
            c.lineWidth = 1.15;
            c.globalAlpha = 0.68 * blend;
            const gloomBase = -cupSide * 4.5;
            [-2.2, 0, 2.2].forEach((gx, gi) => {
              c.beginPath();
              c.moveTo(gloomBase + gx, -7.6);
              c.lineTo(gloomBase + gx, -4.0 - (gi % 2) * 0.9);
              c.stroke();
            });
            c.globalAlpha = 1;

            const cheekBoost = 1 + Math.max(0, chewWave) * 0.14;
            c.fillStyle = pal.cheek;
            c.globalAlpha = 0.44;
            c.beginPath();
            c.ellipse(-8.3, 1.85, 2.0 * cheekBoost, 1.15 * cheekBoost, 0, 0, Math.PI * 2);
            c.ellipse(8.3, 1.85, 2.0 * cheekBoost, 1.15 * cheekBoost, 0, 0, Math.PI * 2);
            c.fill();
            c.globalAlpha = 1;

            if (slurpLift > 0.32) {
              c.strokeStyle = pal.mouthLine;
              c.lineWidth = 1.6;
              c.beginPath();
              c.arc(-5.6, -0.1, 2.05, 0.15 * Math.PI, 0.85 * Math.PI);
              c.stroke();
              c.beginPath();
              c.arc(5.6, -0.1, 2.05, 0.15 * Math.PI, 0.85 * Math.PI);
              c.stroke();

              c.fillStyle = "#7AD8FF";
              c.beginPath();
              c.arc(-7.5, 1.1, 1.05, 0, Math.PI * 2);
              c.arc(7.5, 1.1, 1.05, 0, Math.PI * 2);
              c.fill();

              c.fillStyle = pal.pink || "#FF7B89";
              c.strokeStyle = pal.mouthLine;
              c.lineWidth = 1.3;
              c.beginPath();
              c.ellipse(cupSide * 0.6, 2.0, 1.45, 1.75, 0, 0, Math.PI * 2);
              c.fill();
              c.stroke();
            } else {
              [-5.6, 5.6].forEach((ex) => {
                c.fillStyle = pal.isBlack ? "#FFFDF7" : pal.eye;
                c.beginPath();
                c.ellipse(ex, -0.2, 2.0, 2.2, 0, 0, Math.PI * 2);
                c.fill();
                if (pal.isBlack) {
                  c.fillStyle = "#1D1F28";
                  c.beginPath();
                  c.ellipse(ex + cupSide * 0.2, -0.2, 1.2, 1.35, 0, 0, Math.PI * 2);
                  c.fill();
                }
                c.fillStyle = "#7AD8FF";
                c.beginPath();
                c.arc(ex - 0.55, 0.9, 1.2, 0, Math.PI * 2);
                c.fill();
                c.fillStyle = "#FFFFFF";
                c.beginPath();
                c.arc(ex - 0.6, -1.0, 0.65, 0, Math.PI * 2);
                c.fill();
              });

              const tearP = (elapsed * 0.95) % 1;
              const tearY = 1.1 + tearP * 3.0;
              c.fillStyle = `rgba(122, 216, 255, ${(Math.sin(tearP * Math.PI) * 0.9).toFixed(2)})`;
              c.beginPath();
              c.arc(cupSide * 7.6, tearY, 1.0, 0, Math.PI * 2);
              c.fill();

              const chY = chewWave * 0.52;
              if (isChiikawaSurface()) {
                drawChiikawaMouth(c, pal, { type: "teary", my: 0.7 + chY * 0.6 });
              } else {
                c.strokeStyle = pal.mouthLine;
                c.lineWidth = 1.45;
                c.beginPath();
                c.moveTo(-2.7, 2.55 + chY * 0.4);
                c.quadraticCurveTo(-1.35, 1.55 + chY, 0, 2.15 + chY);
                c.quadraticCurveTo(1.35, 1.55 + chY, 2.7, 2.55 + chY * 0.4);
                c.stroke();
              }
            }
          },
        });

        const billX = curX + Math.sin(curTilt) * 21.5;
        const billY = curY - Math.cos(curTilt) * 22.8 - curSq * 12;
        drawThinCashMini(ctx, billX, billY, curTilt * 0.92, propInk, 1.0, 1.0, budgetCat.clock * 4.5);

        if (blend > 0.03) {
          const cupX = Math.max(14, Math.min(cw - 14, cx + cupSide * (17.5 + 2.5 * blend)));
          const cupY = 49.8 + (39.0 - 49.8) * blend - slurpLift * 0.9;
          const cupScale = 0.45 + 0.55 * blend;
          const cupRot = cupSide * (-0.06 + slurpLift * 0.08) * blend;
          drawNoodleCupMini(ctx, cupX, cupY, cupRot, propInk, cupScale, blend, budgetCat.clock, slurpLift, -cupSide);
        }

      } else if (budgetCat.tapTimer > 0 && budgetCat.tapAction === "shakeWallet") {
        // TAP >= 100%: Ví da từ trên đầu hạ mượt sang BÊN TRÁI, úp ngược thẳng đứng miệng chúc xuống đất -> lắc cho bụi rơi THẲNG ĐỨNG xuống, rồi đặt lại lên đầu!
        const elapsed = budgetCat.tapDuration - budgetCat.tapTimer;
        const dur = Math.max(0.1, budgetCat.tapDuration);
        const grabIn = smoothstep01(0, 0.4, elapsed);
        const grabOut = 1 - smoothstep01(dur - 0.55, dur, elapsed);
        const holdMix = grabIn * grabOut;

        const shakeEnv = smoothstep01(0.36, 0.56, elapsed) * (1 - smoothstep01(2.2, 2.55, elapsed));
        const shakeWave = Math.sin(elapsed * 28);
        const shakeX = Math.cos(elapsed * 14) * 1.1 * shakeEnv;
        const shakeY = shakeWave * 2.5 * shakeEnv;
        const shakeRot = shakeWave * 0.14 * shakeEnv;

        drawExactNoriBase(ctx, {
          chiikawaChar: budgetCkChar,
          chiikawaExpr: "sadWet",
          chiikawaClock: budgetCat.clock,
          chiikawaArmMode: holdMix > 0.15 ? "shakeWallet" : "",
          lotrChar: budgetLotrChar,
          wizardChar: budgetWzChar,
          lotrSkipEyes: shakeEnv > 0.35,
          x: cx + shakeX * 0.18,
          y: baseGroundY,
          faceDir: -0.82 * holdMix,
          earDroop: 0.45 + 0.14 * holdMix,
          tilt: (-0.12 + shakeWave * 0.05 * shakeEnv) * holdMix,
          squash: (-0.04 + Math.abs(shakeWave) * 0.03 * shakeEnv) * holdMix,
          showShadow: false,
          extraPass: (mode, pal, outlineCol, rx, ry) => {
            if (holdMix < 0.05) return;
            const pawPairs = [
              { ox: -rx * (0.55 + 0.42 * holdMix) + shakeX * 0.45, oy: -ry * 1.24 + shakeY * 0.5, rot: -1.14 + shakeRot * 0.35, rw: 2.15 * holdMix, rh: 4.5 * holdMix },
              { ox: -rx * (0.48 + 0.36 * holdMix) + shakeX * 0.35, oy: -ry * 0.78 + shakeY * 0.4, rot: -1.28 + shakeRot * 0.3, rw: 2.05 * holdMix, rh: 4.1 * holdMix },
            ];
            pawPairs.forEach((p) => {
              ctx.save();
              ctx.translate(p.ox, p.oy);
              ctx.rotate(p.rot);
              ctx.beginPath();
              ctx.ellipse(0, 0, p.rw, p.rh, 0, 0, Math.PI * 2);
              if (mode === "outline") {
                ctx.fillStyle = outlineCol;
                ctx.strokeStyle = outlineCol;
                ctx.lineWidth = 4.2;
                ctx.stroke();
                ctx.fill();
              } else {
                ctx.fillStyle = pal.body;
                ctx.fill();
              }
              ctx.restore();
            });
          },
          faceDraw: (c, pal) => {
            if (shakeEnv > 0.35) {
              c.fillStyle = pal.cheek;
              c.globalAlpha = 0.6;
              c.beginPath();
              c.ellipse(-8.4, 1.8, 2.0, 1.2, 0, 0, Math.PI * 2);
              c.ellipse(8.4, 1.8, 2.0, 1.2, 0, 0, Math.PI * 2);
              c.fill();
              c.globalAlpha = 1;
              c.strokeStyle = pal.mouthLine;
              c.lineWidth = 1.7;
              c.beginPath();
              c.moveTo(-7.2, -1.7); c.lineTo(-4.2, -0.2); c.lineTo(-7.2, 1.3);
              c.moveTo(7.2, -1.7); c.lineTo(4.2, -0.2); c.lineTo(7.2, 1.3);
              c.stroke();
              if (isChiikawaSurface()) {
                drawChiikawaMouth(c, pal, { type: "teary", my: 0.7 });
              } else {
                c.lineWidth = 1.45;
                c.beginPath();
                c.moveTo(-3.2, 2.7);
                c.quadraticCurveTo(-1.6, 1.4, 0, 2.2);
                c.quadraticCurveTo(1.6, 1.4, 3.2, 2.7);
                c.stroke();
              }
            } else {
              drawTearyBrokeFace(c, pal);
            }
          },
        });

        const idleWx = cx;
        const idleWy = _isCkB ? baseGroundY - 27.8 : baseGroundY - 21.5;
        const leftWx = cx - 24.5;
        const leftWy = _isCkB ? 33.6 : 30.8;
        const arcUp = Math.sin(holdMix * Math.PI) * 4.2;
        const wx = idleWx + (leftWx - idleWx) * holdMix + shakeX;
        const wy = idleWy + (leftWy - idleWy) * holdMix - arcUp + shakeY;
        const wRot = -Math.PI * holdMix + shakeRot;
        drawLeatherWalletMini(ctx, wx, wy, wRot, propInk, 1.0, 1);

        if (shakeEnv > 0.12) {
          ctx.save();
          ctx.strokeStyle = propInk;
          ctx.globalAlpha = 0.42 * shakeEnv;
          ctx.lineWidth = 1.15;
          ctx.beginPath();
          ctx.arc(wx - 12.6, wy, 4.2, 0.78 * Math.PI, 1.24 * Math.PI);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(wx, wy - 9.2, 4.6, 1.24 * Math.PI, 1.76 * Math.PI);
          ctx.stroke();
          ctx.restore();

          const dustSpread = [-5.0, -1.6, 1.8, 5.0];
          const mouthBaseY = wy + 6.4;
          const isSfDust = isSciFiSurface();
          const isWzDust = isWizardSurface();
          const isLtDust = isLotrSurface();
          const sfDustRgb = isSfDust ? getSciFiPropPalette().ledRgb : "155, 148, 138";
          const wzDustRgb = isWzDust ? getWizardPropPalette().magicRgb : "255, 214, 102";
          const ltDustRgb = isLtDust ? getLotrPropPalette().emberRgb : "255, 118, 42";
          for (let d = 0; d < dustSpread.length; d++) {
            const dp = ((elapsed * 1.95) + d * 0.25) % 1;
            const dx = wx + dustSpread[d] + Math.sin(dp * 5.0 + d * 1.9) * 0.75;
            const dy = mouthBaseY + (0.35 * dp + 0.65 * dp * dp) * 10.6;
            const dAlpha = Math.sin(dp * Math.PI) * 0.82 * shakeEnv;
            if (isSfDust) {
              ctx.fillStyle = d % 2 === 0 ? `rgba(${sfDustRgb}, ${dAlpha.toFixed(2)})` : `rgba(180, 195, 210, ${dAlpha.toFixed(2)})`;
              const sz = d % 2 === 0 ? 2.1 : 1.6;
              ctx.fillRect(dx - sz * 0.5, dy - sz * 0.5, sz, sz);
            } else if (isLtDust) {
              // Tro bụi Mordor lẫn tàn lửa nhỏ rớt ra từ túi hành lý Hobbit rỗng!
              ctx.fillStyle = d % 2 === 0 ? `rgba(${ltDustRgb}, ${dAlpha.toFixed(2)})` : `rgba(128, 118, 112, ${dAlpha.toFixed(2)})`;
              ctx.beginPath();
              ctx.arc(dx, dy, d % 2 === 0 ? 1.35 : 1.05, 0, Math.PI * 2);
              ctx.fill();
            } else if (isWzDust) {
              if (d % 2 === 0 && typeof drawNoriSparkle === "function") {
                drawNoriSparkle(ctx, dx, dy, 2.3, dAlpha);
              } else {
                ctx.fillStyle = `rgba(${wzDustRgb}, ${dAlpha.toFixed(2)})`;
                ctx.beginPath();
                ctx.arc(dx, dy, 1.25, 0, Math.PI * 2);
                ctx.fill();
              }
            } else if (isChiikawaSurface()) {
              // Ví rỗng tuếch -> CHỈ rơi bụi xám & sợi bụi tơ bay lơ lửng (KHÔNG rơi tiền xu!)
              ctx.save();
              ctx.globalAlpha = dAlpha;
              if (d === 1) {
                // Cụm bông bụi xám nhỏ bay lơ lửng
                ctx.fillStyle = "rgba(176, 170, 162, 0.86)";
                ctx.strokeStyle = "rgba(112, 104, 98, 0.65)";
                ctx.lineWidth = 0.65;
                ctx.beginPath();
                ctx.arc(dx - 1.1, dy, 1.35, 0, Math.PI * 2);
                ctx.arc(dx + 1.0, dy - 0.5, 1.2, 0, Math.PI * 2);
                ctx.arc(dx + 0.2, dy + 0.9, 1.15, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
              } else {
                // Hạt bụi xám mịn rơi lất phất
                ctx.fillStyle = d % 2 === 0 ? "rgba(160, 152, 144, 0.88)" : "rgba(192, 185, 176, 0.82)";
                ctx.beginPath();
                ctx.arc(dx, dy, d % 2 === 0 ? 1.45 : 1.05, 0, Math.PI * 2);
                ctx.fill();
              }
              ctx.restore();
            } else {
              ctx.fillStyle = `rgba(155, 148, 138, ${dAlpha.toFixed(2)})`;
              ctx.beginPath();
              ctx.arc(dx, dy, d % 2 === 0 ? 1.2 : 0.95, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }

      } else if (isNightSleep) {
        // Sau 23h: Bé mèo nằm ngủ dẹt đội mũ ngủ ấm cúng ngay bên trong thanh hạn mức!
        drawExactSleepingNori(ctx, {
          chiikawaChar: budgetCkChar,
          x: cx,
          y: _isCkB ? 50.2 : 46.8,
          clock: budgetCat.clock,
          showShadow: false,
        });
      } else if (r < 0.5) {
        // Usagi chuẩn anime: đứng sát đáy khung 50px + nhảy double-hop "Yaha!" gọn trong dòng (không bao giờ bay khỏi khung!)
        const usagiCycle = isChiikawaSurface() ? (budgetCat.clock % 6.2) : 99;
        let usagiDeadpanHop = 0;
        let usagiSq = 0;
        let usagiTilt = 0;
        let usagiJitterX = 0;
        if (isChiikawaSurface()) {
          if (usagiCycle < 0.34) {
            const p = usagiCycle / 0.34;
            usagiDeadpanHop = Math.sin(p * Math.PI) * 3.2;
            usagiSq = Math.sin(p * Math.PI) * 0.075 - (p > 0.84 ? (p - 0.84) * 0.45 : 0);
            usagiTilt = Math.sin(p * Math.PI) * 0.09;
          } else if (usagiCycle >= 0.38 && usagiCycle < 0.72) {
            const p = (usagiCycle - 0.38) / 0.34;
            usagiDeadpanHop = Math.sin(p * Math.PI) * 2.4;
            usagiSq = Math.sin(p * Math.PI) * 0.06 - (p > 0.84 ? (p - 0.84) * 0.40 : 0);
            usagiTilt = -Math.sin(p * Math.PI) * 0.085;
          } else if (usagiCycle >= 3.2 && usagiCycle < 4.5) {
            // Nhún lắc tự đắc "Fufufu"
            usagiTilt = Math.sin(budgetCat.clock * 7.4) * 0.08;
            usagiDeadpanHop = Math.abs(Math.sin(budgetCat.clock * 7.4)) * 1.1;
          } else if (usagiCycle >= 5.2 && usagiCycle < 5.7) {
            // Rung tăng động năng lượng vô cực kiểu Usagi!
            usagiJitterX = Math.sin(budgetCat.clock * 54) * 1.1;
            usagiSq = -0.04;
          }
        }
        const catY = isChiikawaSurface()
          ? (baseGroundY - wakeHop * 0.45 - usagiDeadpanHop)
          : (groundY - usagiDeadpanHop);
        const usagiSmug = isChiikawaSurface() && usagiDeadpanHop < 0.8 && (budgetCat.clock % 6.2) >= 2.8 && (budgetCat.clock % 6.2) < 4.8;
        drawExactNoriBase(ctx, {
          chiikawaChar: budgetCkChar,
          chiikawaExpr: (() => {
            if (usagiDeadpanHop > 1.2 || budgetCat.hopTimer > 0.04) return "usagiGrin";
            const uSlot = Math.floor(budgetCat.clock / 3.4) % 6;
            if (uSlot === 1) return "happyOpen";
            if (uSlot === 2) return "smug";
            if (uSlot === 3) return "whistle";
            if (uSlot === 4) return "crownSmug";
            if (uSlot === 5) return "usagiGrin";
            return usagiSmug ? "smug" : "normal";
          })(),
          chiikawaClock: budgetCat.clock,
          lotrChar: budgetLotrChar,
          wizardChar: budgetWzChar,
          x: cx + usagiJitterX,
          y: catY,
          faceDir: 0,
          squash: usagiSq,
          tilt: usagiTilt,
          earDroop: usagiDeadpanHop > 1 ? -0.16 : 0,
          showShadow: false,
          showSaber: true,
          saberSide: 1,
          faceDraw: (c, pal) => {
            const usagiGrinNow = usagiDeadpanHop > 1.2 || budgetCat.hopTimer > 0.04;
            drawRichHappyFace(c, pal, usagiGrinNow);
            if (usagiSmug && pal && pal.id === "usagi") {
              c.strokeStyle = pal.mouthLine;
              c.lineWidth = 1.45;
              c.lineCap = "round";
              c.beginPath();
              c.moveTo(-4.8, 5.2);
              c.quadraticCurveTo(0, 6.9, 4.4, 5.0);
              c.moveTo(4.8, 5.4);
              c.quadraticCurveTo(0, 7.1, -4.4, 5.4);
              c.stroke();
            }
          },
        });
        if (isChiikawaSurface()) {
          drawCashBundleMini(ctx, Math.min(cw - 14, cx + 22), groundY - 3.6, 0, propInk, 0.92, 1);
        } else if (isLotrSurface()) {
          drawCashBundleMini(ctx, Math.max(14, cx - 22), catY - 3.6, 0, propInk, 0.92, 1);
        } else {
          drawCashBundleMini(ctx, cx, catY - 23.8, 0, propInk, 1.0, 1);
        }

      } else if (isPullMode) {
        // ~85%–99% (THANH SÁT NGƯỜI): Nori túm trực tiếp 2 tay vào mép thanh hạn mức (không dây), ngả người ra sau kéo về, trên đầu vẫn đội tờ tiền mỏng!
        const catX = cx + pullShiftX;
        const catY = pullGroundY - wakeHop;
        drawStrainMarks(catX, catY, -1, pullHeave, 1.0);
        drawExactNoriBase(ctx, {
          chiikawaChar: budgetCkChar,
          chiikawaExpr: pullHeave > 0.45 ? "strain" : "grimace",
          chiikawaClock: budgetCat.clock,
          chiikawaArmMode: "pull",
          chiikawaSweatSide: -1,
          lotrChar: budgetLotrChar,
          wizardChar: budgetWzChar,
          x: catX,
          y: catY,
          faceDir: 0.78,
          squash: pullSqVal,
          earDroop: pullEarVal,
          tilt: pullTiltVal,
          showShadow: false,
          extraPass: (mode, pal, outlineCol, rx, ry) => drawStrainPaws(mode, pal, outlineCol, rx, ry, 1.0),
          faceDraw: (c, pal) => drawStrainEffortFace(c, pal, -1),
        });
        const billX = catX + Math.sin(pullTiltVal) * (isChiikawaSurface() ? 23.0 : 21.5);
        const billY = catY - Math.cos(pullTiltVal) * (isChiikawaSurface() ? 24.4 : 22.8) - pullSqVal * 12;
        drawThinCashMini(ctx, billX, billY, pullTiltVal * 0.92 + pullHeave * 0.05, propInk, 1.0, 1.0, budgetCat.clock * 5.2);
      } else if (isPushMode) {
        // 50%–~84%: Nori đứng ngay bên phải mép thanh hạn mức, tì cả 2 tay thẳng vào thành thanh đẩy ngược về bên trái, trên đầu vẫn đội tờ tiền mỏng!
        const catX = cx + pushShiftX;
        const catY = pushGroundY - wakeHop;
        drawStrainMarks(catX, catY, 1, pushPulse, 1.0);
        drawExactNoriBase(ctx, {
          chiikawaChar: budgetCkChar,
          chiikawaExpr: pushPulse > 0.45 ? "strain" : "grimace",
          chiikawaClock: budgetCat.clock,
          chiikawaArmMode: "push",
          chiikawaSweatSide: 1,
          lotrChar: budgetLotrChar,
          wizardChar: budgetWzChar,
          x: catX,
          y: catY,
          faceDir: -0.82,
          squash: pushSqVal,
          earDroop: pushEarVal,
          tilt: pushTiltVal,
          gait: budgetCat.clock * 10,
          moveMix: 0.35 * pushPulse,
          showShadow: false,
          extraPass: (mode, pal, outlineCol, rx, ry) => drawStrainPaws(mode, pal, outlineCol, rx, ry, 1.0),
          faceDraw: (c, pal) => drawStrainEffortFace(c, pal, 1),
        });
        const billX = catX + Math.sin(pushTiltVal) * (isChiikawaSurface() ? 23.0 : 21.5);
        const billY = catY - Math.cos(pushTiltVal) * (isChiikawaSurface() ? 24.4 : 22.8) - pushSqVal * 12;
        drawThinCashMini(ctx, billX, billY, pushTiltVal * 0.92 - pushPulse * 0.04, propInk, 1.0, 1.0, budgetCat.clock * 4.8);
      } else {
        // >= 100%: Hachiware CHỈ giữ đúng 1 biểu cảm buồn rưng rưng (sad wet cat) bên chiếc ví rỗng!
        const brokeSigh = isChiikawaSurface() ? Math.sin(budgetCat.clock * 1.9) : 0;
        drawExactNoriBase(ctx, {
          chiikawaChar: budgetCkChar,
          chiikawaExpr: "sadWet",
          chiikawaClock: budgetCat.clock,
          lotrChar: budgetLotrChar,
          wizardChar: budgetWzChar,
          x: cx,
          y: groundY,
          squash: isChiikawaSurface() ? -0.03 + brokeSigh * 0.02 : 0,
          tilt: isChiikawaSurface() ? -0.03 + brokeSigh * 0.02 : 0,
          earDroop: 0.45,
          showShadow: false,
          showSaber: true,
          saberSide: -1,
          faceDraw: drawTearyBrokeFace,
        });
        if (isChiikawaSurface()) {
          const hwTilt = -0.03 + brokeSigh * 0.02;
          const hwSq = -0.03 + brokeSigh * 0.02;
          const wx = cx + Math.sin(hwTilt) * 27.2;
          const wy = groundY - Math.cos(hwTilt) * (27.8 + hwSq * 18);
          drawLeatherWalletMini(ctx, wx, wy, hwTilt * 0.95, propInk, 0.92, 1);
        } else {
          const wx = cx;
          const wy = groundY - 21.5;
          drawLeatherWalletMini(ctx, wx, wy, 0, propInk, 1.0, 1);
        }
      }
    }

    budgetCat.rafId = requestAnimationFrame(tick);
  };
  budgetCat.rafId = requestAnimationFrame(tick);
}

/* ============================================================
   3. MÈO CANH 0H / CÀY PHÍM SĂN SALE (TAB SĂN KÈO / WISHLIST)
   ============================================================ */
const hunterCat = {
  phase: "type", // "type" | "celebrate" | "tired"
  timer: 0,
  clock: 0,
  rafId: null,
  lastTs: 0,
  isPetting: false,
};

function triggerHunterPounce() {
  hunterCat.phase = "celebrate";
  hunterCat.timer = 0;
  SFX.catKeyTap();
  ensureHunterCatLoop();
}

function triggerHunterTired() {
  hunterCat.phase = "tired";
  hunterCat.timer = 0;
  SFX.catTired();
  ensureHunterCatLoop();
}

function stopHunterCatLoop() {
  if (hunterCat.rafId !== null) {
    cancelAnimationFrame(hunterCat.rafId);
    hunterCat.rafId = null;
  }
}

function ensureHunterCatLoop() {
  const stage = document.getElementById("hunterCatStage");
  if (stage) stage.style.paddingTop = state.catEnabled === false ? "0" : "34px";
  const hCvs = document.getElementById("hunterCatCanvas");
  if (hCvs) hCvs.style.display = state.catEnabled === false ? "none" : "block";
  if (stage && !hunterCat.clickBound) {
    hunterCat.clickBound = true;
    bindUniversalCatPetting(stage, {
      charId: () => (isLotrSurface() ? getLotrCharForSlot("hunter") : "hachiware"),
      shouldIgnore: (e) => Boolean(e.target.closest(".toolbar")),
      onTap: () => {
        if (hunterCat.phase !== "celebrate") triggerHunterTired();
      },
      onPetStart: () => {
        hunterCat.isPetting = true;
        ensureHunterCatLoop();
      },
      onPetEnd: () => {
        hunterCat.isPetting = false;
      },
    });
  }
  if (stage && !hunterCat._io && typeof IntersectionObserver === "function") {
    hunterCat._inView = true;
    hunterCat._io = new IntersectionObserver((entries) => {
      hunterCat._inView = Boolean(entries[0]?.isIntersecting);
      if (hunterCat._inView) ensureHunterCatLoop();
      else stopHunterCatLoop();
    }, { rootMargin: "20px 0px" });
    hunterCat._io.observe(stage);
  }
  if (hunterCat.rafId !== null || hunterCat._inView === false) return;
  const view = document.getElementById("view-news");
  if (!view || !view.classList.contains("active") || state.catEnabled === false || document.hidden || (modalBackdrop && modalBackdrop.classList.contains("open"))) return;
  hunterCat.lastTs = performance.now();

  const tick = (now) => {
    const nView = document.getElementById("view-news");
    const canvas = document.getElementById("hunterCatCanvas");
    if (!nView || !nView.classList.contains("active") || !canvas || hunterCat._inView === false || state.catEnabled === false || document.hidden || (modalBackdrop && modalBackdrop.classList.contains("open"))) {
      hunterCat.rafId = null;
      return;
    }
    const isCalmHunter = !hunterCat.isPetting && hunterCat.phase === "type";
    if (isCalmHunter && now - hunterCat.lastTs < 32) {
      hunterCat.rafId = requestAnimationFrame(tick);
      return;
    }
    const dt = Math.min(0.05, Math.max(0.004, (now - hunterCat.lastTs) / 1000));
    hunterCat.lastTs = now;
    hunterCat.clock += dt;

    const cw = Math.round(canvas.clientWidth || 0);
    if (cw >= 40) {
      const dpr = typeof getAppRenderDpr === "function" ? getAppRenderDpr(3) : Math.min(window.devicePixelRatio || 1, 2);
      const _hCh = isChiikawaSurface() ? 46 : 40;
      const _hStage = document.getElementById("hunterCatStage");
      if (_hStage && state.catEnabled !== false) _hStage.style.paddingTop = isChiikawaSurface() ? "39px" : "34px";
      if (canvas.style.height !== _hCh + "px") canvas.style.height = _hCh + "px";
      if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(_hCh * dpr)) {
        canvas.width = Math.round(cw * dpr);
        canvas.height = Math.round(_hCh * dpr);
      }
      const ctx = canvas.getContext("2d");
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cw, _hCh);

      const cx = Math.max(42, Math.min(cw - 130, cw * 0.28));
      const groundY = isChiikawaSurface() ? 43.8 : 35.5;
      const isPet = hunterCat.isPetting;
      const isCeleb = !isPet && hunterCat.phase === "celebrate";
      const isCkHunt = isChiikawaSurface();
      const isNightSleepy = typeof isLateNightHour === "function" && isLateNightHour();
      const isTapYawn = !isPet && !isCeleb && hunterCat.phase === "tired";
      const isCkNightDoze = isCkHunt && !isPet && !isCeleb && !isTapYawn && isNightSleepy;
      const isTired = isTapYawn || (!isCkHunt && !isPet && !isCeleb && isNightSleepy);

      if (hunterCat.phase === "celebrate") {
        hunterCat.timer += dt;
        if (hunterCat.timer >= 1.45) {
          hunterCat.phase = "type";
          hunterCat.timer = 0;
        }
      } else if (hunterCat.phase === "tired") {
        hunterCat.timer += dt;
        if (hunterCat.timer >= 3.2) {
          hunterCat.phase = "type";
          hunterCat.timer = 0;
        }
      }

      // Sau 23h: Hachiware vừa nhắm mắt lim dim (nightDoze) vừa đánh máy đều tay; CHỈ khi bấm vào (isTapYawn) mới ngáp!
      const tapCycle = hunterCat.clock * ((isTired || isCkNightDoze) ? 12.5 : 22);
      const leftSlap = Math.sin(tapCycle) > 0 ? 1 : 0;
      const rightSlap = leftSlap ? 0 : 1;
      const yawnWave = isTapYawn
        ? Math.max(0, Math.sin(hunterCat.timer * 2.2))
        : (!isCkHunt && isNightSleepy ? Math.max(0, Math.sin(hunterCat.clock * 1.15) - 0.35) / 0.65 : 0);
      const yawnOpen = isTired ? Math.pow(yawnWave, 0.75) : 0;
      const hopY = isPet
        ? 0
        : isCeleb
        ? Math.pow(Math.abs(Math.sin(hunterCat.timer * 10.5)), 0.78) * (isCkHunt ? 4.4 : 5.5)
        : isTired
        ? -0.4 + yawnOpen * 0.8
        : isCkNightDoze
        ? 0
        : Math.abs(Math.sin(tapCycle * 0.5)) * 0.55;

      drawExactNoriBase(ctx, {
        chiikawaChar: "hachiware",
        chiikawaExpr: (() => {
          if (isPet) return "gentleSmile";
          if (isTapYawn) return "sleepyPajama";
          if (isCkNightDoze) return "nightDoze";
          if (isCeleb) return Math.floor(hunterCat.clock * 1.4) % 3 === 0 ? "bigLaugh" : Math.floor(hunterCat.clock * 1.4) % 3 === 1 ? "openCheer" : "joyTongue";
          const hSlot = Math.floor(hunterCat.clock / 3.8) % 6;
          if (hSlot === 1) return "lickFocus";
          if (hSlot === 2) return "focusBlep";
          if (hSlot === 3) return "gentleSmile";
          if (hSlot === 4) return "shy";
          if (hSlot === 5) return "sweatNervous";
          return "normal";
        })(),
        chiikawaClock: hunterCat.clock,
        chiikawaArmMode: isPet ? "" : (isCeleb ? "celebrate" : (isTapYawn && isCkHunt && yawnOpen > 0.32 ? "sleepyStretch" : "type")),
        chiikawaLeftSlap: leftSlap,
        chiikawaRightSlap: rightSlap,
        chiikawaYawn: yawnOpen,
        ry: isCkHunt ? 9.1 : 9.7,
        lotrChar: getLotrCharForSlot("hunter"),
        wizardChar: getWizardCharForSlot("hunter"),
        lotrPetting: isPet,
        x: cx,
        y: groundY - hopY,
        faceDir: isPet || isCeleb || (isCkHunt && isTapYawn) ? 0 : (isCkHunt ? (isCkNightDoze ? 1.0 : 0.92) : 0.65),
        chiikawaLookY: isPet || isCeleb || (isCkHunt && isTapYawn) ? 0 : (isCkNightDoze ? 0.42 : 0.34),
        skipHat: isPet,
        skipVisor: isPet,
        showSaber: isCeleb,
        saberSide: -1,
        saberSwing: Math.sin(hunterCat.timer * 18) * 0.32,
        squash: isPet ? -0.1 + Math.sin(hunterCat.clock * 3.0) * 0.022 : isTired ? (isCkHunt ? Math.sin(hunterCat.clock * 3.2) * 0.018 : yawnOpen * 0.08) : isCkNightDoze ? 0 : (isCkHunt ? (isCeleb ? Math.cos(hunterCat.timer * 21) * 0.06 : -Math.abs(Math.sin(tapCycle * 0.5)) * 0.032) : 0),
        earDroop: isPet ? 0.22 : isTired ? (isCkHunt ? 0.08 : 0.28 + yawnOpen * 0.22) : 0,
        tilt: isPet ? Math.sin(hunterCat.clock * 6.8) * 0.055 : isTired ? (isCkHunt ? Math.sin(hunterCat.clock * 2.8) * 0.045 : -0.05 * yawnOpen) : isCkNightDoze ? (0.088 + Math.sin(hunterCat.clock * 2.2) * 0.024) : (isCkHunt ? (isCeleb ? Math.sin(hunterCat.timer * 10.5) * 0.12 : 0.065 + Math.sin(tapCycle * 0.5) * 0.016) : 0),
        showShadow: false,
        extraPass: (mode, pal, outlineCol, rx, ry) => {
          const applyShape = () => {
            if (mode === "outline") {
              ctx.fillStyle = outlineCol;
              ctx.strokeStyle = outlineCol;
              ctx.lineWidth = isChiikawaSurface() ? 3.2 : 4.2;
              ctx.stroke();
              ctx.fill();
            } else {
              ctx.fillStyle = pal.body;
              ctx.fill();
            }
          };

          if (isCeleb) {
            // Giơ 2 tay ăn mừng vui vẻ (không hiện chữ)
            const wave = Math.sin(hunterCat.timer * 18) * 0.25;
            [-1, 1].forEach((side) => {
              ctx.save();
              ctx.translate(side * (rx * 0.88), -ry * 1.15);
              ctx.rotate(side * (0.65 + wave));
              ctx.beginPath();
              ctx.ellipse(0, 0, 2.3, 4.4, 0, 0, Math.PI * 2);
              applyShape();
              ctx.restore();
            });
          } else {
            // Vẫn vỗ phím đánh máy liên tục về phía laptop (kể cả khi đang ngáp buồn ngủ!)
            ctx.save();
            ctx.translate(rx * 0.86, -ry * 0.72 + leftSlap * 2.2);
            ctx.rotate(1.15 - leftSlap * 0.32);
            ctx.beginPath();
            ctx.ellipse(0, 0, 2.1, 4.0, 0, 0, Math.PI * 2);
            applyShape();
            ctx.restore();

            ctx.save();
            ctx.translate(rx * 0.98, -ry * 0.52 + rightSlap * 2.2);
            ctx.rotate(1.22 - rightSlap * 0.32);
            ctx.beginPath();
            ctx.ellipse(0, 0, 2.1, 4.0, 0, 0, Math.PI * 2);
            applyShape();
            ctx.restore();
          }
        },
        faceDraw: (c, pal) => {
          if (isPet) {
            drawPettingHappyFace(c, pal);
            return;
          }
          if (isTired) {
            if (isChiikawaSurface()) {
              drawChiikawaGloomLines(c, 0, -5.0, 0.90);
            } else {
              c.fillStyle = pal.cheek;
              c.globalAlpha = 0.65;
              c.beginPath();
              c.ellipse(-8.4, 1.8, 2.0, 1.15, 0, 0, Math.PI * 2);
              c.ellipse(8.4, 1.8, 2.0, 1.15, 0, 0, Math.PI * 2);
              c.fill();
              c.globalAlpha = 1;
            }

            // Mắt nhắm tít ngáp ngủ (> < lúc ngáp to, ︶ ︶ lúc lim dim)
            c.strokeStyle = pal.mouthLine;
            c.lineWidth = 1.6;
            c.lineCap = "round";
            if (yawnOpen > 0.35) {
              c.beginPath();
              c.moveTo(-7.2, -1.4);
              c.lineTo(-4.4, 0.1);
              c.lineTo(-7.2, 1.5);
              c.moveTo(7.2, -1.4);
              c.lineTo(4.4, 0.1);
              c.lineTo(7.2, 1.5);
              c.stroke();
            } else {
              c.beginPath();
              c.arc(-5.6, 0.1, 2.0, 0.15 * Math.PI, 0.85 * Math.PI);
              c.stroke();
              c.beginPath();
              c.arc(5.6, 0.1, 2.0, 0.15 * Math.PI, 0.85 * Math.PI);
              c.stroke();
            }

            // Giọt nước mắt ngáp bé xíu bên khóe mắt
            if (yawnOpen > 0.45) {
              c.fillStyle = "#8EDBFF";
              c.beginPath();
              c.arc(-8.2, 0.6, 1.15, 0, Math.PI * 2);
              c.fill();
            }

            // Miệng ngáp tròn hồng mở to rồi khép lại tự nhiên
            const mouthRx = 1.5 + yawnOpen * 1.45;
            const mouthRy = 0.85 + yawnOpen * 2.15;
            c.fillStyle = "#FF8FA3";
            c.strokeStyle = pal.mouthLine;
            c.lineWidth = 1.35;
            c.beginPath();
            c.ellipse(0, 2.2 + yawnOpen * 0.4, mouthRx, mouthRy, 0, 0, Math.PI * 2);
            c.fill();
            c.stroke();
            return;
          }

          if (!isChiikawaSurface()) {
            c.fillStyle = pal.cheek;
            c.globalAlpha = 0.68;
            c.beginPath();
            c.ellipse(-8.4, 1.6, 2.0, 1.2, 0, 0, Math.PI * 2);
            c.ellipse(8.4, 1.6, 2.0, 1.2, 0, 0, Math.PI * 2);
            c.fill();
            c.globalAlpha = 1;
          }

          if (isCeleb) {
            const hEx = isChiikawaSurface() ? 5.0 : 5.6;
            c.strokeStyle = pal.mouthLine;
            c.lineWidth = 1.7;
            c.beginPath();
            c.arc(-hEx, 0.5, 2.05, 1.15 * Math.PI, 1.85 * Math.PI);
            c.stroke();
            c.beginPath();
            c.arc(hEx, 0.5, 2.05, 1.15 * Math.PI, 1.85 * Math.PI);
            c.stroke();
            if (isChiikawaSurface()) {
              drawChiikawaMouth(c, pal, { type: "w", my: 0.6, w: 2.28, openSmile: true });
            } else {
              c.lineWidth = 1.55;
              c.beginPath();
              c.moveTo(-2.85, 0.8);
              c.quadraticCurveTo(-1.425, 2.8, 0, 1.1);
              c.quadraticCurveTo(1.425, 2.8, 2.85, 0.8);
              c.stroke();
            }
          } else {
            // Mắt tập trung sáng rực canh 0h (Hachiware thỉnh thoảng thè lưỡi bé xíu tập trung kiểu Tập 95 & 336!)
            drawExactNoriDefaultFace(c, pal, 0.75, false);
            if (isChiikawaSurface() && (hunterCat.clock % 6.2) > 4.1) {
              c.fillStyle = pal.pink || "#F68FA2";
              c.strokeStyle = pal.mouthLine;
              c.lineWidth = 1.05;
              c.beginPath();
              c.ellipse(1.2, 2.35, 1.15, 1.35, 0.18, 0, Math.PI * 2);
              c.fill();
              c.stroke();
            }
          }
        },
      });

      // Laptop mini (hoặc Bàn phím + Màn hình Hologram LED đỏ bay lơ lửng khi ở theme Phi thuyền)
      const lx = isChiikawaSurface() ? cx + 14.0 : cx + 22;
      const ly = isChiikawaSurface() ? groundY + 0.8 : groundY + 3.2;
      ctx.save();
      if (isSciFiSurface()) {
        drawSciFiHoloTerminal(ctx, lx, ly, hunterCat.clock, leftSlap, rightSlap, isCeleb);
      } else if (isWizardSurface()) {
        drawWizardSpellDesk(ctx, lx, ly, hunterCat.clock, leftSlap, rightSlap, isCeleb);
      } else if (isLotrSurface()) {
        drawLotrPalantirDesk(ctx, lx, ly, hunterCat.clock, leftSlap, rightSlap, isCeleb);
      } else if (isChiikawaSurface()) {
        drawChiikawaDesk(ctx, lx, ly, hunterCat.clock, leftSlap, rightSlap, isCeleb);
      } else {
        // Đế bàn phím laptop
        ctx.fillStyle = "#525866";
        ctx.strokeStyle = "#24262E";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.rect(lx - 2, ly - 3.2, 16, 3.2);
        ctx.fill();
        ctx.stroke();

        // Màn hình laptop nghiêng nhẹ phát sáng xanh dịu
        ctx.fillStyle = "#2E333E";
        ctx.beginPath();
        ctx.moveTo(lx + 11.5, ly - 3.2);
        ctx.lineTo(lx + 15.5, ly - 15.5);
        ctx.lineTo(lx + 18.2, ly - 15.0);
        ctx.lineTo(lx + 14.2, ly - 3.2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Ánh sáng hắt từ màn hình laptop lên mặt bé mèo
        const glowA = 0.14 + 0.08 * Math.sin(hunterCat.clock * 14);
        ctx.fillStyle = `rgba(120, 215, 255, ${glowA.toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(lx + 12, ly - 14);
        ctx.lineTo(lx - 4, ly - 19);
        ctx.lineTo(lx - 4, ly - 3);
        ctx.lineTo(lx + 11, ly - 3);
        ctx.closePath();
        ctx.fill();
      }

      // Tim bay lên khi xoa đầu bé mèo thợ săn
      if (isPet) {
        drawPettingHeartsOverlay(ctx, cx, groundY - 22, hunterCat.clock);
      }

      // Chữ z Z bay nhẹ lên khi bé mèo thợ săn buồn ngủ (chạm vào hoặc sau 23h)
      if (isTired) {
        ctx.save();
        ctx.font = "700 8.5px 'IBM Plex Mono', monospace";
        ctx.textAlign = "center";
        for (let k = 0; k < 2; k++) {
          const p = ((hunterCat.clock * 0.65) + k * 0.5) % 1;
          const zx = cx - 10 + p * 6 + Math.sin(p * 5) * 1.5;
          const zy = groundY - 21 - p * 12;
          ctx.globalAlpha = Math.max(0, Math.sin(p * Math.PI) * 0.85);
          ctx.fillStyle = isDarkTheme() ? "#D9E4F5" : "#6D5540";
          ctx.fillText(k === 0 ? "z" : "Z", zx, zy);
        }
        ctx.restore();
      }

      // Tia lấp lánh ✧ khi ăn mừng (không chữ)
      if (isCeleb) {
        const spA = 0.4 + 0.6 * Math.abs(Math.sin(hunterCat.timer * 12));
        ctx.strokeStyle = `rgba(255, 215, 90, ${spA.toFixed(2)})`;
        ctx.lineWidth = 1.4;
        [[-18, -22], [16, -24]].forEach(([dx, dy]) => {
          const sx = cx + dx;
          const sy = groundY + dy - hopY;
          ctx.beginPath();
          ctx.moveTo(sx - 3, sy);
          ctx.lineTo(sx + 3, sy);
          ctx.moveTo(sx, sy - 3);
          ctx.lineTo(sx, sy + 3);
          ctx.stroke();
        });
      }
      ctx.restore();
    }

    hunterCat.rafId = requestAnimationFrame(tick);
  };
  hunterCat.rafId = requestAnimationFrame(tick);
}


let modalCatRafId = null;

function stopModalCelebrateCat() {
  if (modalCatRafId !== null) {
    cancelAnimationFrame(modalCatRafId);
    modalCatRafId = null;
  }
  const cvs = document.getElementById("modalCatCanvas");
  if (cvs) cvs.classList.remove("show");
}

function startModalCelebrateCat() {
  stopModalCelebrateCat();
  if (state.catEnabled === false) return;
  const cvs = document.getElementById("modalCatCanvas");
  if (!cvs) return;
  cvs.classList.add("show");
  setTimeout(() => SFX.catMeow("happy", isLotrSurface() ? getLotrCharForSlot("modal") : "hachiware"), 120);
  const dpr = typeof getAppRenderDpr === "function" ? getAppRenderDpr(3) : Math.min(window.devicePixelRatio || 1, 2);
  cvs.width = Math.round(144 * dpr);
  cvs.height = Math.round(44 * dpr);
  const ctx = cvs.getContext("2d");
  let clock = 0;
  let lastTs = performance.now();

  const tick = (now) => {
    if (!cvs.classList.contains("show") || state.catEnabled === false || document.hidden || !(modalBackdrop && modalBackdrop.classList.contains("open"))) {
      modalCatRafId = null;
      cvs.classList.remove("show");
      return;
    }
    const dt = Math.min(0.033, Math.max(0.004, (now - lastTs) / 1000));
    lastTs = now;
    clock += dt;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, 144, 44);

    const hop = Math.abs(Math.sin(clock * 7.5)) * 4.5;
    const groundY = 39.2;
    const catX = 56;

    drawExactNoriBase(ctx, {
      chiikawaChar: "hachiware",
      chiikawaExpr: Math.floor(clock * 1.6) % 2 === 0 ? "bigLaugh" : "openCheer",
      chiikawaArmMode: "celebrate",
      chiikawaClock: clock,
      lotrChar: getLotrCharForSlot("modal"),
      wizardChar: getWizardCharForSlot("modal"),
      x: catX,
      y: groundY - hop,
      faceDir: 0,
      showShadow: false,
      showSaber: true,
      saberSide: -1,
      saberSwing: Math.sin(clock * 14) * 0.30,
      extraPass: (mode, pal, outlineCol, rx, ry) => {
        const wave = Math.sin(clock * 15) * 0.28;
        [-1, 1].forEach((side) => {
          ctx.save();
          ctx.translate(side * (rx * 0.88), -ry * 1.15);
          ctx.rotate(side * (0.68 + wave));
          ctx.beginPath();
          ctx.ellipse(0, 0, 2.3, 4.4, 0, 0, Math.PI * 2);
          if (mode === "outline") {
            ctx.fillStyle = outlineCol;
            ctx.strokeStyle = outlineCol;
            ctx.lineWidth = 4.2;
            ctx.stroke();
            ctx.fill();
          } else {
            ctx.fillStyle = pal.body;
            ctx.fill();
          }
          ctx.restore();
        });
      },
      faceDraw: (c, pal) => {
        c.fillStyle = pal.cheek;
        c.globalAlpha = 0.78;
        c.beginPath();
        c.ellipse(-8.4, 1.6, 2.2, 1.3, 0, 0, Math.PI * 2);
        c.ellipse(8.4, 1.6, 2.2, 1.3, 0, 0, Math.PI * 2);
        c.fill();
        c.globalAlpha = 1;
        // Mắt cười tít ăn mừng ^ ^
        c.strokeStyle = pal.mouthLine;
        c.lineWidth = 1.75;
        c.beginPath();
        c.arc(-5.6, 0.5, 2.2, 1.15 * Math.PI, 1.85 * Math.PI);
        c.stroke();
        c.beginPath();
        c.arc(5.6, 0.5, 2.2, 1.15 * Math.PI, 1.85 * Math.PI);
        c.stroke();
        if (isChiikawaSurface()) {
          drawChiikawaMouth(c, pal, { type: "w", my: 0.6, w: 2.28, openSmile: true });
        } else {
          c.lineWidth = 1.55;
          c.beginPath();
          c.moveTo(-2.85, 0.8);
          c.quadraticCurveTo(-1.425, 2.8, 0, 1.1);
          c.quadraticCurveTo(1.425, 2.8, 2.85, 0.8);
          c.stroke();
        }
      },
    });

    // Laptop mini (hoặc Hologram LED đỏ bay ở theme Phi thuyền) đặt ngay bên cạnh lúc ăn mừng!
    const lx = isChiikawaSurface() ? catX + 17.2 : catX + 24;
    const ly = groundY + 3.0;
    ctx.save();
    if (isSciFiSurface()) {
      drawSciFiHoloTerminal(ctx, lx, ly, clock, 1, 1, true);
    } else if (isWizardSurface()) {
      drawWizardSpellDesk(ctx, lx, ly, clock, 1, 1, true);
    } else if (isLotrSurface()) {
      drawLotrPalantirDesk(ctx, lx, ly, clock, 1, 1, true);
    } else if (isChiikawaSurface()) {
      drawChiikawaDesk(ctx, lx, ly, clock, 1, 1, true);
    } else {
      ctx.fillStyle = "#525866";
      ctx.strokeStyle = "#24262E";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.rect(lx - 2, ly - 3.2, 16, 3.2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#2E333E";
      ctx.beginPath();
      ctx.moveTo(lx + 11.5, ly - 3.2);
      ctx.lineTo(lx + 15.5, ly - 15.5);
      ctx.lineTo(lx + 18.2, ly - 15.0);
      ctx.lineTo(lx + 14.2, ly - 3.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      const glowA = 0.14 + 0.08 * Math.sin(clock * 10);
      ctx.fillStyle = `rgba(120, 215, 255, ${glowA.toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(lx + 12, ly - 14);
      ctx.lineTo(lx - 3, ly - 19);
      ctx.lineTo(lx - 3, ly - 3);
      ctx.lineTo(lx + 11, ly - 3);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Tia lấp lánh ✧ ăn mừng 2 bên đầu
    const spA = 0.35 + 0.65 * Math.abs(Math.sin(clock * 6.5));
    ctx.strokeStyle = `rgba(255, 215, 90, ${spA.toFixed(2)})`;
    ctx.lineWidth = 1.4;
    [[-24, -21], [22, -25]].forEach(([dx, dy]) => {
      const sx = catX + dx;
      const sy = groundY + dy - hop;
      ctx.beginPath();
      ctx.moveTo(sx - 3.2, sy);
      ctx.lineTo(sx + 3.2, sy);
      ctx.moveTo(sx, sy - 3.2);
      ctx.lineTo(sx, sy + 3.2);
      ctx.stroke();
    });

    modalCatRafId = requestAnimationFrame(tick);
  };
  modalCatRafId = requestAnimationFrame(tick);
}

/* ============================================================
   4. MÈO SOI KÍNH LÚP KHI TÌM KHÔNG THẤY SÁCH / QUÀ
   ============================================================ */
let searchCatRafId = null;
let _activeSearchCatResume = null;

function stopSearchMagnifierCat() {
  if (searchCatRafId !== null) {
    cancelAnimationFrame(searchCatRafId);
    searchCatRafId = null;
  }
}

function resumeSearchMagnifierCat() {
  if (typeof _activeSearchCatResume === "function") _activeSearchCatResume();
}

function mountSearchMagnifierCat(container) {
  if (searchCatRafId !== null) {
    cancelAnimationFrame(searchCatRafId);
    searchCatRafId = null;
  }
  _activeSearchCatResume = null;
  if (state.catEnabled === false || !container) return;
  const canvas = container.querySelector("[data-search-cat]");
  if (!canvas) return;

  const dpr = typeof getAppRenderDpr === "function" ? getAppRenderDpr(3) : Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(220 * dpr);
  canvas.height = Math.round(54 * dpr);
  const ctx = canvas.getContext("2d");

  let x = 110;
  let dir = 1;
  let gait = 0;
  let clock = 0;
  let pauseT = 0;
  let pounceT = 0;
  let isPetting = false;
  let lastTs = performance.now();

  bindUniversalCatPetting(canvas, {
    charId: () => (isLotrSurface() ? getLotrCharForSlot("search") : "anoko"),
    onTap: () => {
      pauseT = 1.6;
      if (isChiikawaSurface()) pounceT = 0.44;
      SFX.catMeow("question", isLotrSurface() ? getLotrCharForSlot("search") : "anoko");
    },
    onPetStart: () => {
      isPetting = true;
    },
    onPetEnd: () => {
      isPetting = false;
    },
  });

  const tick = (now) => {
    if (!canvas.isConnected || state.catEnabled === false || document.hidden || (modalBackdrop && modalBackdrop.classList.contains("open"))) {
      searchCatRafId = null;
      return;
    }
    const dt = Math.min(0.033, Math.max(0.004, (now - lastTs) / 1000));
    lastTs = now;
    clock += dt;

    let moveMix = 0;
    if (isPetting) {
      moveMix = 0;
    } else if (pauseT > 0) {
      pauseT -= dt;
    } else {
      moveMix = 1;
      gait += dt * 13;
      x += dir * 48 * dt;
      if (x >= 175) {
        x = 175;
        dir = -1;
        pauseT = 1.2;
      } else if (x <= 45) {
        x = 45;
        dir = 1;
        pauseT = 1.2;
      }
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, 220, 54);

    if (pounceT > 0) pounceT = Math.max(0, pounceT - dt);
    const pounceP = pounceT > 0 ? 1 - pounceT / 0.44 : 0;
    const pounceArc = pounceT > 0 ? (pounceP < 0.18 ? 0 : Math.sin(((pounceP - 0.18) / 0.82) * Math.PI)) : 0;
    const pounceSq = pounceT > 0 ? (pounceP < 0.18 ? -0.14 * (pounceP / 0.18) : pounceArc * 0.13 - (pounceP > 0.88 ? (pounceP - 0.88) * 1.1 : 0)) : 0;
    const lookDir = isPetting || (pauseT > 0 && pounceT <= 0) ? 0 : (pounceT > 0 ? 0.9 : dir * 0.85);
    const isBlink = (clock % 3.6) > 3.47;
    const bounce = moveMix ? Math.abs(Math.sin(gait)) * 1.8 : 0;
    if (isChiikawaSurface()) {
      drawAnokoSearchCharacter(ctx, { x: x + pounceArc * 7.5, y: 48 - pounceArc * 9.8, dir, gait: pounceT > 0 ? clock * 24 : gait, moveMix: pounceT > 0 ? 1 : moveMix, lookDir, clock, isPetting, isBlink, extraSq: pounceSq, tailSide: pauseT > 0 ? -1 : -dir });
    } else {
      drawExactNoriBase(ctx, {
        lotrChar: getLotrCharForSlot("search"),
        wizardChar: getWizardCharForSlot("search"),
        lotrPetting: isPetting,
        lotrSkipEyes: isPetting || isBlink,
        x,
        y: 48 - bounce,
        gait,
        moveMix,
        faceDir: lookDir,
        skipVisor: isPetting,
        skipHat: isPetting,
        showSaber: !isPetting,
        saberSide: pauseT > 0 ? -1 : -dir,
        squash: isPetting ? -0.1 + Math.sin(clock * 3.0) * 0.022 : 0,
        earDroop: isPetting ? 0.22 : 0,
        tilt: isPetting ? Math.sin(clock * 6.8) * 0.055 : moveMix ? dir * 0.05 : 0,
        faceDraw: isPetting
          ? drawPettingHappyFace
          : (c, pal) => drawExactNoriDefaultFace(c, pal, lookDir, isBlink, pal.id === "blue" ? "#1F9BB5" : "#45CCE2", true),
      });
    }
    if (isPetting) {
      drawPettingHeartsOverlay(ctx, x, 20, clock);
    }

    // Kính lúp (hoặc Máy quét Radar Hologram LED đỏ khi ở theme Phi thuyền)
    const gx = x + (pauseT > 0 ? 18 : dir * 21);
    const gy = 34 + Math.sin(clock * 4) * 1.2;
    ctx.save();
    ctx.translate(gx, gy);
    if (isSciFiSurface()) {
      const sp = getSciFiPropPalette();
      ctx.strokeStyle = sp.metal;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(dir * 3, 4);
      ctx.lineTo(dir * 7, 10);
      ctx.stroke();

      ctx.fillStyle = `rgba(${sp.ledRgb}, 0.24)`;
      ctx.strokeStyle = sp.led;
      ctx.lineWidth = 1.65;
      ctx.beginPath();
      ctx.arc(0, 0, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Tâm ngắm laser crosshair quét trong kính
      const sw = Math.sin(clock * 6) * 3.2;
      ctx.strokeStyle = sp.core;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(-4.2, sw * 0.5);
      ctx.lineTo(4.2, sw * 0.5);
      ctx.moveTo(0, -3.5);
      ctx.lineTo(0, 3.5);
      ctx.stroke();
    } else if (isChiikawaSurface()) {
      // Kính lúp pastel viền mực Nagano để Anoko soi tìm sách!
      ctx.strokeStyle = "#3D302B";
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(dir * 3.2, 4.2); ctx.lineTo(dir * 7.6, 10.2); ctx.stroke();
      ctx.fillStyle = "rgba(218, 242, 255, 0.56)";
      ctx.strokeStyle = "#3D302B";
      ctx.lineWidth = 1.7;
      ctx.beginPath(); ctx.arc(0, 0, 6.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      if (typeof drawNoriSparkle === "function") drawNoriSparkle(ctx, -1.8, -1.8, 2.5, 0.92);
    } else if (isLotrSurface()) {
      const lp = getLotrPropPalette();
      const glow = 0.78 + 0.22 * Math.sin(clock * 6.0);
      if (lp.isDark) {
        // Mordor: Cầu lửa Palantír Con Mắt Sauron soi tìm sách (đồng bộ núi lửa, không lạc tông xanh!)
        const pg = ctx.createRadialGradient(0, 0, 1, 0, 0, 11.8);
        pg.addColorStop(0, `rgba(255, 226, 122, ${(0.86 * glow).toFixed(2)})`);
        pg.addColorStop(0.45, `rgba(255, 98, 26, ${(0.44 * glow).toFixed(2)})`);
        pg.addColorStop(1, "rgba(255, 98, 26, 0)");
        ctx.fillStyle = pg;
        ctx.beginPath(); ctx.arc(0, 0, 11.8, 0, Math.PI * 2); ctx.fill();

        ctx.fillStyle = "#1A0B0A";
        ctx.strokeStyle = "#E47A26";
        ctx.lineWidth = 1.45;
        ctx.beginPath(); ctx.arc(0, 0, 5.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

        ctx.fillStyle = "#FF6E1C";
        ctx.beginPath(); ctx.ellipse(0, 0, 3.6, 2.2, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#FFE472";
        ctx.beginPath(); ctx.arc(0, 0, 1.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#140604";
        ctx.fillRect(-0.45, -2.0, 0.9, 4.0);
      } else {
        // Shire / Minas Tirith / Rivendell: Lọ ánh sáng Galadriel (Phial of Galadriel) phát hào quang sao Eärendil!
        const pg = ctx.createRadialGradient(0, 0, 1, 0, 0, 11.5);
        pg.addColorStop(0, `rgba(244, 252, 255, ${(0.88 * glow).toFixed(2)})`);
        pg.addColorStop(0.45, `rgba(${lp.emberRgb}, ${(0.42 * glow).toFixed(2)})`);
        pg.addColorStop(1, `rgba(${lp.emberRgb}, 0)`);
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.arc(0, 0, 11.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#E4F6FF";
        ctx.strokeStyle = "#47698C";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(0, -6.5);
        ctx.quadraticCurveTo(4.8, -1.2, 3.2, 4.8);
        ctx.quadraticCurveTo(0, 6.8, -3.2, 4.8);
        ctx.quadraticCurveTo(-4.8, -1.2, 0, -6.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#B8D4EE";
        ctx.fillRect(-1.6, -7.8, 3.2, 2.0);
        if (typeof drawNoriSparkle === "function") {
          drawNoriSparkle(ctx, 0, 0.2, 3.2, 0.96);
        }
      }
    } else if (isWizardSurface()) {
      const wp = getWizardPropPalette();
      // Đũa phép phát sáng bùa Lumos soi tìm sách + Kính lúp đồng cổ!
      ctx.strokeStyle = wp.wand;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(dir * 3, 4);
      ctx.lineTo(dir * 7.4, 10.2);
      ctx.stroke();

      // Vành kính đồng cổ chạm khắc
      const lg = ctx.createRadialGradient(-1.5, -1.5, 0.5, 0, 0, 6.4);
      lg.addColorStop(0, "rgba(255, 252, 232, 0.72)");
      lg.addColorStop(0.55, `rgba(${wp.magicRgb}, 0.28)`);
      lg.addColorStop(1, "rgba(255, 232, 165, 0.08)");
      ctx.fillStyle = lg;
      ctx.strokeStyle = wp.gold;
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.arc(0, 0, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Tia sáng sao Lumos xoay nhẹ bên trong kính soi cổ ngữ
      if (typeof drawNoriSparkle === "function") {
        drawNoriSparkle(ctx, Math.sin(clock * 4) * 1.8, Math.cos(clock * 4) * 1.4, 2.8, 0.92);
      }
    } else {
      ctx.strokeStyle = "#5A4636";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(dir * 3, 4);
      ctx.lineTo(dir * 7, 10);
      ctx.stroke();
      ctx.fillStyle = "rgba(180, 232, 255, 0.45)";
      ctx.strokeStyle = "#3A3F4B";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    // Dấu ? ngố tàu khi dừng lại ngẩng đầu tìm
    if (pauseT > 0) {
      ctx.save();
      ctx.translate(x, 15 + Math.sin(clock * 8) * 1.4);
      ctx.fillStyle = "#FF5A67";
      ctx.font = '700 13px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText("?", 0, 0);
      ctx.restore();
    }

    searchCatRafId = requestAnimationFrame(tick);
  };
  _activeSearchCatResume = () => {
    if (searchCatRafId !== null) return;
    if (!canvas.isConnected || state.catEnabled === false || document.hidden || (modalBackdrop && modalBackdrop.classList.contains("open"))) return;
    lastTs = performance.now();
    searchCatRafId = requestAnimationFrame(tick);
  };
  _activeSearchCatResume();
}

// Tự đánh thức Mèo Gác Két / Mèo Thợ Săn khi chuyển tab hoặc quay lại từ nền iPhone
document.addEventListener("click", (e) => {
  const tabBtn = e.target.closest(".tab-btn[data-tab]");
  if (!tabBtn) return;
  const tab = tabBtn.dataset.tab;
  setTimeout(() => {
    if (tab === "spending") ensureBudgetCatLoop();
    else if (tab === "news") ensureHunterCatLoop();
  }, 40);
});

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && state.catEnabled !== false) {
    if (typeof ensureCatLoop === "function") ensureCatLoop();
    ensureBudgetCatLoop();
    ensureHunterCatLoop();
    resumeSearchMagnifierCat();
  } else {
    if (typeof stopCatLoop === "function") stopCatLoop();
    stopBudgetCatLoop();
    stopHunterCatLoop();
    stopSearchMagnifierCat();
  }
});

resizeCatCanvas();
nori.x = getGroupCenterX(filters.bookGroup || "all");
nori.targetX = nori.x;
ensureCatLoop();
/* tusach-nori-v130 */
