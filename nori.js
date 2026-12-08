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
  if (hunterStage) hunterStage.style.paddingTop = on ? "34px" : "0";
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

const CHIIKAWA_IDLE_EXPRS = ["happy", "love", "softSmile", "brightSmile", "sparkle", "dance", "cry", "waterfall", "scared", "grimace", "pout", "brave", "read", "chew", "question", "blep", "bellyup"];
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
    nori.ckWandMood = _rW < 0.50 ? "scared" : _rW < 0.78 ? "brave" : "happy";
    nori.exprTimer = Math.max(duration, 2.3);
    if (nori.ckWandMood === "happy") {
      nori.hopV = -74;
      nori.squashV = 3.6;
      spawnNoriParticle("star", nori.x + 13, 10, { vx: 6, vy: -14, life: 0.85, size: 4.2 });
    } else {
      nori.hopV = -32;
      nori.squashV = -1.6;
      spawnNoriParticle("sweat", nori.x - 12, 11, { vx: -7, vy: -11, life: 0.85, size: 3.4 });
    }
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
    triggerNoriExpression("pout", 1.6, false);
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
      } else if (isOverMonthlyBudget() && Math.random() < 0.45) {
        triggerNoriExpression("pout", 1.6, false);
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
        if (isOverMonthlyBudget() && Math.random() < 0.35) {
          triggerNoriExpression("pout", 1.8, false);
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
    targetTilt = isCkPhys
      ? nori.dir * 0.062 + Math.sin(nori.gait) * 0.088
      : nori.dir * 0.07;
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

  drawNoriWizardFaceGear(ctx, pal, nori.clock);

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

  // 2. Bóng mềm bám sát viền trên thanh tab
  const shadowRx = 16.2 + nori.moveMix * 2.5 + nori.sleepMix * 3.0 + nori.tiredMix * 3.5 + nori.bellyMix * 3.2 - Math.abs(nori.hopY) * 0.2;
  ctx.fillStyle = isDark ? "rgba(0, 0, 0, 0.5)" : "rgba(28, 25, 22, 0.14)";
  ctx.beginPath();
  ctx.ellipse(nori.x, groundY + 0.5, Math.max(6, shadowRx), 1.8, 0, 0, Math.PI * 2);
  ctx.fill();

  // 3. Co giãn mochi + nhún bước chạy chuẩn anime Doga Kobo (Chiikawa chạy lạch bạch mềm nảy + squash-stretch theo nhịp chân!)
  const moveBob = _isCkMain
    ? Math.pow(Math.abs(Math.sin(nori.gait)), 0.76) * 2.85 * nori.moveMix
    : Math.abs(Math.sin(nori.gait)) * 2.2 * nori.moveMix;
  const ckRunSq = _isCkMain ? -Math.cos(nori.gait * 2) * 0.052 * nori.moveMix : 0;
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

  const scaleY = 1 + nori.squash + ckRunSq + ckIdleSqY + breath + petSquish - nori.sleepMix * 0.26 - nori.tiredMix * 0.32;
  const scaleX = 1 - nori.squash * 0.72 - ckRunSq * 0.72 + ckIdleSqX - breath * 0.4 - petSquish * 0.8 + chewPulse + nori.sleepMix * 0.2 + nori.tiredMix * 0.24;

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
  } else {
  ctx.save();
  const legVis = Math.max(0, 1 - nori.sleepMix * 1.25 - nori.tiredMix * 1.05);
  const legLiftOff = (_isCkMain ? 1.4 : 2.2) * legVis;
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
    else if (nori.expr === "pout") _ckMainExpr = "pout";
    else if (nori.expr === "gasp") _ckMainExpr = "gasp";
    else if (nori.expr === "chew") _ckMainExpr = "chew";
    else if (nori.expr === "read" && nori.moveMix < 0.15) _ckMainExpr = "read";
    else if (nori.blinkDur > 0) _ckMainExpr = "blink";
  }
  const _ckSpriteDrawn = _isCkMain && drawChiikawaSprite(ctx, "chiikawa", {
    targetBodyW: 34.5,
    yOffset: 1.6,
    expr: _ckMainExpr,
    clock: nori.clock,
    gait: nori.gait,
    moveMix: nori.moveMix,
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
      } else if (nori.expr === "brave") {
        // Cây chĩa hồng Sasumata nét vẽ cacao mảnh (run rẩy khi sợ / giơ nhún lấp lánh khi lấy hết can đảm!)
        const isScaredW = nori.ckWandMood === "scared";
        const pumpY = isScaredW ? Math.sin(nori.clock * 32) * 0.55 : Math.pow(Math.abs(Math.sin(nori.clock * 9.5)), 0.78) * 2.4;
        const shakeR = isScaredW ? Math.sin(nori.clock * 38) * 0.10 : Math.sin(nori.clock * 9.5) * 0.08;
        ctx.save();
        ctx.translate(15.6, -15.0 - pumpY);
        ctx.rotate(0.18 + shakeR);
        ctx.lineCap = "round";
        ctx.strokeStyle = ckInk;
        ctx.lineWidth = 2.25;
        ctx.beginPath(); ctx.moveTo(0, 7.2); ctx.lineTo(0, -6.2); ctx.stroke();
        ctx.strokeStyle = ckProp.weapon;
        ctx.lineWidth = 1.15;
        ctx.beginPath(); ctx.moveTo(0, 7.2); ctx.lineTo(0, -6.2); ctx.stroke();
        ctx.strokeStyle = ckInk;
        ctx.lineWidth = 2.15;
        ctx.beginPath(); ctx.moveTo(-3.4, -9.8); ctx.quadraticCurveTo(-3.4, -6.0, 0, -6.0); ctx.quadraticCurveTo(3.4, -6.0, 3.4, -9.8); ctx.stroke();
        ctx.strokeStyle = ckProp.weapon;
        ctx.lineWidth = 1.1;
        ctx.stroke();
        if (!isScaredW && typeof drawNoriSparkle === "function") {
          const glA = 0.55 + 0.42 * Math.sin(nori.clock * 12);
          drawNoriSparkle(ctx, 3.4, -10.8, 2.3, glA);
        }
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
    drawNoriWizardScarf(ctx, rx, ry, faceShift, outlineCol, nori.clock, false);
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
    drawNoriWizardHat(ctx, rx, ry, outlineCol, nori.clock, 0);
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
    drawNoriWizardFaceGear(ctx, pal, nori.clock);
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
    scarfA: isEme ? "#176B41" : isMid ? "#1E4A8E" : isHuff ? "#EAB422" : "#8F1B22",
    scarfB: isEme ? "#D8E7EC" : isMid ? "#D8A254" : isHuff ? "#231D16" : "#F0C348",
    hatFill: isEme ? "#0F241A" : isMid ? "#14223B" : isHuff ? "#241E17" : "#2E1315",
    hatShade: isEme ? "#08140E" : isMid ? "#0B1424" : isHuff ? "#14100C" : "#1A0A0B",
    hatBand: isEme ? "#1D7F4E" : isMid ? "#CE9C50" : isHuff ? "#E8B224" : "#9E1F26",
    gold: isEme ? "#C6DADF" : isMid ? "#D8AE64" : isHuff ? "#EAB626" : "#ECC048",
    goldHi: isEme ? "#F2FAFC" : isMid ? "#FFF2D2" : isHuff ? "#FFF6C8" : "#FFF6CC",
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

// Khăn choàng cổ sọc Hogwarts (Gryffindor đỏ-vàng ở Giấy ấm & Đèn bàn; Ravenclaw xanh-đồng ở Xanh đêm)
function drawNoriWizardScarf(ctx, rx, ry, faceShift, outlineCol, clock = 0, backView = false) {
  if (!isWizardSurface()) return;
  const wp = getWizardPropPalette();
  const yNeck = -ry * 0.44;
  const xHalf = rx * 0.88;
  const shift = backView ? 0 : faceShift * 0.45;
  const flutter = Math.sin(clock * 5.2) * 0.85;

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Dải khăn chính ôm ngang cổ Nori
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-xHalf, yNeck - 1.5);
  ctx.quadraticCurveTo(shift, yNeck + 2.2, xHalf, yNeck - 1.5);
  ctx.lineTo(xHalf * 0.96, yNeck + 2.4);
  ctx.quadraticCurveTo(shift, yNeck + 5.7, -xHalf * 0.96, yNeck + 2.4);
  ctx.closePath();

  ctx.fillStyle = wp.scarfA;
  ctx.fill();

  // Sọc vàng / đồng bám trực tiếp theo đường cong khăn (bỏ ctx.clip() tránh cấp phát stencil GPU mỗi frame!)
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
    ctx.moveTo(tx1, ty1);
    ctx.lineTo(tx2, ty2);
    ctx.lineTo(bx2, by2);
    ctx.lineTo(bx1, by1);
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

  // Đuôi khăn nhỏ rủ sang một bên + tua rua vàng xinh xắn
  const tailX = backView ? 4.8 : shift + 5.6;
  const tailY = yNeck + 2.5;
  ctx.save();
  ctx.translate(tailX, tailY);
  ctx.rotate(0.14 + flutter * 0.08);
  ctx.fillStyle = wp.scarfA;
  ctx.strokeStyle = outlineCol;
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  ctx.moveTo(-2.1, -0.5);
  ctx.lineTo(2.3, -0.5);
  ctx.lineTo(3.0, 5.2);
  ctx.lineTo(-1.4, 5.4);
  ctx.closePath();
  ctx.fill();

  // Sọc vàng ngang đuôi khăn
  ctx.fillStyle = wp.scarfB;
  ctx.fillRect(-1.4, 1.5, 4.0, 1.5);
  ctx.stroke();

  // Tua rua vàng ở đáy đuôi khăn
  ctx.strokeStyle = wp.scarfB;
  ctx.lineWidth = 0.95;
  ctx.beginPath();
  ctx.moveTo(-0.7, 5.5); ctx.lineTo(-0.9, 6.9);
  ctx.moveTo(0.8, 5.5); ctx.lineTo(0.8, 7.0);
  ctx.moveTo(2.2, 5.4); ctx.lineTo(2.4, 6.8);
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

function drawNoriWizardHatShape(ctx, outlineCol) {
  const wp = getWizardPropPalette();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Vành mũ phù thủy cong mềm
  ctx.fillStyle = wp.hatFill;
  ctx.strokeStyle = outlineCol;
  ctx.lineWidth = 1.45;
  ctx.beginPath();
  ctx.ellipse(0, 0.8, 8.6, 2.35, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Chóp mũ nhọn hơi gập cong đặc trưng Hogwarts
  ctx.fillStyle = wp.hatFill;
  ctx.beginPath();
  ctx.moveTo(-5.4, 0.4);
  ctx.quadraticCurveTo(-3.2, -5.6, 1.6, -9.4);
  ctx.quadraticCurveTo(4.2, -9.8, 5.6, -7.2);
  ctx.quadraticCurveTo(2.4, -6.6, 3.6, -3.2);
  ctx.quadraticCurveTo(4.6, -1.0, 5.4, 0.4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Dải ruy-băng màu nhà + khóa vuông mạ vàng nhỏ
  ctx.fillStyle = wp.hatBand;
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

  // Chấm sao vàng nhỏ trên chóp mũ
  ctx.fillStyle = wp.goldHi;
  ctx.beginPath();
  ctx.arc(0.4, -5.0, 0.85, 0, Math.PI * 2);
  ctx.fill();
}

// Mũ phù thủy nhọn mini đặt gọn giữa 2 tai (chiều cao tối ưu để không bao giờ bị cắt đỉnh ở mọi canvas!)
function drawNoriWizardHat(ctx, rx, ry, outlineCol, clock = 0, tiltExtra = 0) {
  if (!isWizardSurface()) return;
  const sway = Math.sin(clock * 2.6) * 0.035;
  ctx.save();
  ctx.translate(-0.6, -ry * 1.84);
  ctx.rotate(-0.11 + sway + tiltExtra);
  drawNoriWizardHatShape(ctx, outlineCol);
  ctx.restore();
}

// Cập nhật trạng thái rơi & bay về mượt cho Kính Visor (Phi thuyền) & Mũ Phù thủy khi Nori nằm ngửa / ngủ!
function stepNoriGearDrop(gear, shouldDrop, dt, catX, canvasW) {
  if (!gear) return;
  if (shouldDrop) {
    if (gear.mix <= 0.005) {
      const w = Math.max(120, canvasW || 320);
      if (catX > w - 58) gear.dir = -1;
      else if (catX < 58) gear.dir = 1;
      else gear.dir = (gear.dir || 1) * -1;
    }
    gear.returning = false;
    const prev = gear.mix;
    gear.mix = Math.min(1, gear.mix + dt / 0.36);
    if (prev < 1 && gear.mix >= 1) {
      gear.bounceT = 0.001;
    } else if (gear.bounceT > 0 && gear.bounceT < 1) {
      gear.bounceT = Math.min(1, gear.bounceT + dt / 0.34);
    }
  } else {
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
  const bHop = b > 0 ? Math.abs(Math.sin(b * Math.PI * 1.5)) * (1 - b) * 3.2 : 0;
  const bWobble = b > 0 ? Math.sin(b * Math.PI * 2) * (1 - b) * dir * 0.15 : 0;

  if (isSf) {
    const sx = faceX;
    const sy = faceY;
    const ex = Math.max(15, Math.min(canvasW - 15, catX + dir * 25.5));
    const ey = groundY - 2.6;
    const px = returning ? sx + (ex - sx) * smoothU : sx + (ex - sx) * t;
    const py = returning
      ? sy + (ey - sy) * smoothU - Math.sin(smoothU * Math.PI) * 8.2
      : sy + (ey - sy) * (t * t) - Math.sin(t * Math.PI) * 8.8 - bHop;
    const rot = returning
      ? dir * 0.15 * smoothU - Math.sin(smoothU * Math.PI) * dir * 0.24
      : dir * 0.15 * t + Math.sin(t * Math.PI) * dir * 0.34 + bWobble;

    if (t > 0.25) {
      ctx.save();
      ctx.fillStyle = `rgba(0, 0, 0, ${(0.26 * Math.min(1, (t - 0.25) / 0.75)).toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(px, groundY + 0.5, 9.2 * (0.65 + 0.35 * t), 1.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(px, isDarthVaderNori() ? py - 3.2 : py);
    ctx.rotate(rot);
    if (isDarthVaderNori()) {
      ctx.scale(0.86, 0.86);
      drawNoriDarthVaderHelmetShape(ctx, clock, { standby: !returning && t > 0.72 });
    } else {
      drawNoriSciFiVisor(ctx, clock, { standby: !returning && t > 0.72 });
    }
    ctx.restore();
    return;
  }

  if (isWz) {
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
    drawNoriWizardHatShape(ctx, outlineCol);
    ctx.restore();
    return;
  }

  if (isLt) {
    const ltDropRole = (opts && opts.lotrChar) || getLotrCharForSlot("main");
    if (ltDropRole === "balrog" || ltDropRole === "sam" || ltDropRole === "gollum") return;
    // Mũ/vương miện/nhẫn trượt khỏi đầu, nảy cọc cọc bên cạnh Nori!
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

// Kính tròn Harry Potter + Vết sẹo tia chớp ⚡ giữa trán (vẽ trong tọa độ mặt face)
function drawNoriWizardFaceGear(ctx, pal, clock = 0) {
  if (!isWizardSurface()) return;
  const wp = getWizardPropPalette();
  const isBlackCoat = Boolean(pal && pal.isBlack);
  const frameCol = isBlackCoat ? wp.gold : "#1E1B1A";

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // 1. Vết sẹo tia chớp Harry Potter bé xíu ở trán phải
  ctx.strokeStyle = isBlackCoat ? "#FFD45E" : "#C93326";
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  ctx.moveTo(2.5, -5.8);
  ctx.lineTo(1.5, -4.4);
  ctx.lineTo(2.9, -4.2);
  ctx.lineTo(1.9, -2.8);
  ctx.stroke();

  // 2. Cặp kính tròn gọng mảnh siêu nhận diện
  const rGlass = 3.45;
  [-5.8, 5.8].forEach((ex) => {
    // Màng kính trong cực nhẹ bắt sáng
    ctx.fillStyle = wp.isMid ? "rgba(210, 236, 255, 0.14)" : "rgba(255, 250, 232, 0.15)";
    ctx.beginPath();
    ctx.arc(ex, -0.15, rGlass, 0, Math.PI * 2);
    ctx.fill();

    // Vệt phản chiếu chéo mảnh trên tròng kính
    ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.moveTo(ex - 1.9, -1.6);
    ctx.lineTo(ex - 0.8, -2.5);
    ctx.stroke();

    // Gọng kính tròn
    ctx.strokeStyle = frameCol;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.arc(ex, -0.15, rGlass, 0, Math.PI * 2);
    ctx.stroke();
  });

  // Cầu nối giữa 2 tròng kính + 2 càng kính mảnh
  ctx.strokeStyle = frameCol;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-2.35, -0.35);
  ctx.quadraticCurveTo(0, -1.05, 2.35, -0.35);
  ctx.moveTo(-9.25, -0.4);
  ctx.lineTo(-10.4, -0.75);
  ctx.moveTo(9.25, -0.4);
  ctx.lineTo(10.4, -0.75);
  ctx.stroke();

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
      clock: _ckClk,
      gait,
      moveMix,
      armMode: (opts && opts.chiikawaArmMode) || "",
      leftSlap: (opts && opts.chiikawaLeftSlap) || 0,
      rightSlap: (opts && opts.chiikawaRightSlap) || 0,
      cupSide: (opts && opts.chiikawaCupSide) || 1,
      yawnOpen: (opts && opts.chiikawaYawn) || 0,
      sweatSide: (opts && opts.chiikawaSweatSide) ?? -1,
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
    drawNoriWizardScarf(ctx, rx, ry, faceShift, outlineCol, clkNow, false);
    if (!skipHat) drawNoriWizardHat(ctx, rx, ry, outlineCol, clkNow, 0);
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
    drawNoriWizardFaceGear(ctx, pal, clkNow);
    if (_lotrRole && !skipVisor && !lotrSkipEyes && !(opts && opts.lotrPetting)) {
      drawNoriLotrCreatureEyes(ctx, _lotrRole, faceDir, clkNow);
    }
    ctx.restore();
  }

  if (isVaderFull) {
    drawNoriDarthVaderHelmet(ctx, faceShift, ry, clkNow, false);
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
    eyeLx: 0.346, eyeRx: 0.652, eyeY: 0.480, eyeRxN: 0.058, eyeRyN: 0.068,
    browY: 0.322, mouthX: 0.500, mouthY: 0.591, chinY: 0.665,
    src: "data:image/webp;base64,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",
    blankSrc: "data:image/webp;base64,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",
  },
  momonga: {
    w: 204, h: 158, bodyW: 160.0, anchorX: 0.4313,
    fur: "#FCFCFC",
    eyeLx: 0.293, eyeRx: 0.571, eyeY: 0.560, eyeRxN: 0.068, eyeRyN: 0.074,
    browY: 0.478, mouthX: 0.432, mouthY: 0.654, chinY: 0.717,
    src: "data:image/webp;base64,UklGRmouAABXRUJQVlA4WAoAAAAQAAAAywAAnQAAQUxQSFoLAAABsIb/nyHL1e//r5qzG1urJ8tgFRvXVmw7a9yba9u2bWtj21mG66yNM1NV/9+Lg5nunqnXETEBKKc4L+jTeUXbFOfRt/eKTigqANA1/PjjThi3pwJw2h7EAZC9jjnxpJMO3QUA1EnbUwD+9M/eu3gnSa566Q83DQectAEHDHjrt59ZRZI7lj/x48tHAHDS3jxw6l3z2DNZYs/tP58AaOUUfuYLJGnJEnvu/MfkXQBtYwqM+GudtBCTkTRLIZD17w+Gr5Z4nPYomUIykrSUQiQ5/0eHoNa2PNz7N5Ixsf8WyWcmwFULn4kMif23GMlHToRIe/IYdy8ZjS1scNMJcNVRf8AvycgWpsDGRxSuHXmcv4nB2NrAlQeLVkbwfjaMrY3G/+0D1348ZpKRLQ+8FU4qortO7Q7GlgcuGAfXbjzex5hYYOAkuGo4vJ7GIgNXjYNrLx7TGYxFWtz6TtGKXJFCIQx85UBoO/E4l8FYbIPfhK+CSG0uUzGMvG8XJ+1DMWFLTCw42hxoFRzezMiiG/wRfNsQt9tzjCzarDEcWgGPH1sojA1eBtcuHL7IwOIjr4SvAPwipuJSWneQantQTAzRShD4kyoojqibFcfIH8O1i38zsoSJcxVSOoc3MrGMKY2HawcOJzCxHItrFfD4AEMpIud0tYk/MJTCuP6ASnylJGaNIdDqKQZtNysFzY6Gq8B3S0Kzh0eJVs5jEgNLwuMrILiPqSyN4aie4HHGkiS+rhLPloWpfhJc1RSj6rSSRE6BL5tg15dKE/gl+Kp5XMfIkgZ+XEqnGJJY1sQnVarm8DuGskT+Ea5sMuBzVhpa9zHQaon4eUxlSbZirGi5BHtto5Um8jy4aikGddPKQuNJcOXymGqBpQ38OHy1HE6isbTR3u9K5vCmhllpIv8BVy2PKxnKk/iUk6ZE+y3N6c2MLNG90KpdUSaznaNFexN13jtBsyLOe6fSh+K5MiUurEEqdmOZGPgteECcd+iza+zY0WPGTpw44cjRowd3oU/nnQAOrw2J5TVuPaBy00pltm24djkA0GGnX/nZXzzx7Is72M9tLz71xI8/c9VphzoAUO/9IyzXtupNLxUj/whgj1Nm/3r+Vha4fdFvpp22F4CbGFmq7QdW7oZyMXLmBX9fzp4phpBSsv5YSimEmNhz1f9ueOMmszIlLtutcleXjEaSFkIyFmgpBGP5Ix9FxT3OYywXU4zGUloMZmW7C65aisNJK1cbD/xh1QT7rGXKBZsGXy0o7mfMBOOpcBXz+KKFPDCu3gPSlDgViJTG4a1MeRD5DygAOOd6U3UouWDfjbRMuEo8AAUAcd57AIe84zP/efDecaIlgcOvGHLAbMuBEEDw+jmfE/QceuqpT7Ln++HLcypjDgT+Cg7i5WPk+t13f8vnPvu5dSRTasS7BjqvJYHqAxYzIHUfDYcaPs8Ytz79KnuaJdLSg2cBcCVxeBMzIHHVriI1TGLDSDKFEIy9Gu2u6wYBUgo4/Jux48UdZ4oH3rQ5JZLJ2O9Ecvm5gFNVKUxlzM5oHS5wDjx2/fhcJrY0JvKOQ9DTuYLgMIONzhb59BFdGPU0aWy1Ba4++fCJxwkgBcHhbwydLMUtEyEH38u6scBEkjbv128FpBjV3Z9i6FwWeD4wbCUjizX2/h3VYqAYuYahUyVyEvb+4AJGljF289UBIsXA4agXGKwjJdZvxsFPkMYypvSnWw6HoGjFfnPYkY1LzoCbw3piKY1bB0JRvANmrUrWcRIXHwS5lA2WNfKPA50UB3GYwdhpLK45C117L7NUGgb+EK4EitGrzDoNU3j6YExiZIkj3wBXmLiuZ5jYeY1P7v+UlSrYd+ALq+GHDOzEic9Fltq46kCRgjwmMbIzG0tuxpOcL0bxzh3JOhRTyRjtyxAtwuGdTMZcTlu+sSu0daJ7vGSROf34GGjLnJy8IzKnG5y/l2rL8C/mFev8GVyLHM5lZF5bbAxDa0UHvmQps0h+vEUOtzAyt1dtemNrVA7aZCmzAj94EFrr8RkGZnayr8K3RGSvdWb59RZxLfG4kZHZld6A1khtgaXsirwUvhUOb2NibluqnwnXmv9YyK7EJbuKtEBlVLdZdjHyIvh+iaqqq+EDDMyx/4rrS72iVx0+31KGGdfvAelFFMAx/77oyGOmuJODMcviUXC9AOPf/59X2HPuWssyRr4HHoDIPr+KJM1ozHZLJ8ABcPgNjUwkacnyzLhuT0gv32P3Hbf3ku3d6S4oAAgGXvLmW7dnnZHnw/UABP+hMd8t2u8vh6BXh4vYyLnE7wKCXkV2W2qJ+W72c/UevXvcwMB8T2mFQNG7qH/AYr5Znf9Xhz4dxtKY55ZiIP82yklfHmcxZVrPHV/zEPTt8BeGTOt+5j/vGwUo+ql4gjHHjDxNADhB/+7Ls8TFXfBe0W/R3Rcy5Vjkg1A0q26fTbn2R7imgNdtSJZnt+8r2oTs9ctuGnPc+MIgNINfMDHPjY1hLeiuZ1rkMwMUzf6OuR75MKSpIdPm0rLMuG5fSDPA+xkyLQ6DNlPz12RbfWhzHtdmW+PQlliuhZZcw1xrDG1OZNBapjyLw5qDw60p5Fjikt0gTXmZzHqORT4GQdOie86nZZhx2SBoU1Cc+q+tGRb5l91EmoPDWY2UX4k3QtG8yqEbLeaX7Ty6JR7fZmR2Jz4tguZFZDG3PMuUWYFfgG8BFJc+/8UFtMxK6US4VgDQ4WbM68SFNUFrnQy43WJeBX4CvkXwuIAhq8y2DYW2Clp7mCGnAn8Lh5Y7GbeFMZ8sbTtatHVwOHkLUzZFzoWgSI9TttAyyeLmq0QLgcfRi1PKo8jboSi4Cz9kMMugZK8O81KU4l5GMoaUO4HvhkPBilHdKawKJC1vAn8Eh6JF9/gz/7XHjL9+7llazkQ+N9BJYRDUXjcCAMbGZPkSuWwoFCUVcV3usxazJXL70XAopTgBIDJwPVOmRG59MzxKrfqG7mhZEvjysfAoucMMNjLEIp8cDIeyS01+zZAdgfzBbnAov8rucxnzIhnXXwIoqqgYvJgxHywm8jdHwwmq6XDkcoYOlULqn8VA8tl3Ag6VdThiGUNHSiQthNQzhhBJ1v93uUIVFfYYuYihAwW+8pWF7Pf2+95/BABFtR0OeZTBOowF3ncIuk59708fXfzKK4sf/Nkn3jUEgDpB1RUDfk7GjhLJH3p49PTeefQUr2iHCszazGgdwyK7JwMKcd6jp3jvBO1SBBNvJ4N1BIvkvSdCBL2LiKC9ioNMXkFGa3sWycU3KhzaugJDv7eNjNbWUiQ3fX5/QNHmxQFjv7eVTNHalMVErvvuEYATtH9RYMLXlpKM0dqOxUjy5Y8NB5ygM6oCQ669YzvJFJK1DYshkdz850sGAaronKpA7ejZt68jSQsxmVXKUoyBPdfdOnM8AKforOIA6LB3f/2p7ew1JjMrm/VMMbHXNXd//t3DHSAq6LyiCgADDn/3h//2+GaLjXojpmS9FmZ9phTqjcjuZXf/dOqZg9FTFZ1axDn0rI0+Y8bX//XIy1t3dNcbIaZkBaeUYqO+c/u2DQvu+vGsi8YdgF6diqCzi6oTALVBp599/Qe/8vN/3jd32ZYdO3Z21+uNEGKMqe8YQ2jU6907d2zfuvHlJ277/bc/dvOFbxy+KwBRpyLIRBFVV+saMPCQsae945Kbb/nMN3/6x3/f+dBT819a+uraDZs2b968cf2alUtemPv4fXP+9qvvfeFDk68463XHjtyv5p1zqiLIThERdb7WNWDgvsOOPO6MN7/7/EuvvuHmqdNnzpw5c/rUSTdcc/mFZ73tdSdPHD1oz1rNe6cqIoKMlV7VOe9rtVpXk7Varea9c05VekUmS9HoiFZQOCDqIgAAMG0AnQEqzACeAD4pEIZCIaEK5IdSDAFCWMA0uXUXH5q/yPNetT+u8kfS91B5f3QXm6/0fqM/WfsCfrx56vqk/d31E/t9+5nvI+jn+5eoL/dP8t1ovoLebp/8f21+Gf+tf930m8w4/Ef3V+Jn1D8ZP6R/v/YH8V+g/q/5K/1n/ue/dX6f4Hot/GPs993/t37V/3f9wvln/U/kz5+/ED+89QL8Q/jv9h/KP+7f+X/jfPx8Z/t+7N2L/Kf8D8mfgF9Yvnv+L/vX7gf1r0l/5X0X+uX+y+2b7AP5D/O/83+Zf93/+3/t+KD/EeNP+D/1f+o/r3wA/zL+tf6T/Ff4f/g/6H///af/Nf7X/J/6T/r/7T//++v8z/uv+6/y3+e/8n+J///4Bfxv+df47+3f5P/o/4D///+L7nfZz+x/sl/qV+nf7oJzBFzmTybSkorQSHSZ4Q9fIMvor5T72+ZQm4t1mmir6+WpSFakk3k1Fl/8EFjbe+VI49mpsovJSinJbsBFMb40RjewH+NLycNOhjAYACnKQ5DSsQa72PyETTEa6w+WUh1NwqXvjOoDR9oU8YPWfvniWTX3XIUKgwgIb74YMogom/XOCUdJENp+SW/ue90dwnE513QJxcCmVkdjNpFCPFqn7f81sTGsuFcYuxEjvHCcfWGgs9AvQmt/UYrDcOTw8EvH5j0KLKPsgURXhjRSb3pr/B+Xh4z55huystDXQPID5t70XY49la2tgjwiE6NfSTOfnlrhScsnlEA+yFi1SpCfnh/ZRAcZtA/xplnYV32RD0aWWiLqKqNLXXdHNKh5mk2awr728P9D7rm9fa1tN8vGtHDyMZ+47D6VADgWWlf8ASy77PX2Sjzhs6el4v/RJdL1K8eHSM1PxDj2k9p9wpo6L2nK/4jEAa3xrjEEvndxtWsJNtMP6KQhBO+w0UZuYsWC7wzgAS9MTb9kvFTAXpIPhWwM5dYw1heO36DMqSsgIXuQ5z7rL4IDBnrW3eTPR3j9QUy9XkMSHGH4eTsL1h93lEiANpUdA0+cP0+jMX2/FlEByEE5G5nRSovSRNWv/7SRJXX6MR5KGZbd//STHL8sjy8AwCOaVU3s+puYWPl8jMAKJ8mM0fz28JCL6kSUyltZMVQlwJKkwIra+ix38dfqYBnf+Sf8mdiyvDJb+wQAAP7/YCXUaCMwz55ghVvxEZGt1Fk79hWtbf86dKNmfCxS7K6WbrcLa2CGD2NezjWGl5rCR0FT0VA+/JpnlRB0t6RyXCGS3LOFd91tBY9qXQm4ND8P2rUvLEGJLo12b2kjHz7VSGSw0SAH0akTwfvfulORJwuvk6Qc1kA4yn+QmNmUDEQt6BCKtO2mCcmhibumlxO4zh2mGikk5Qw33fnZN4FatnjAjTftUjWN0rzPbcO8JNR5gNnw4eQ1sU5LHmrpP+jpN4UsR+IsvF5K4nNe0we6iIXf3iTloAvAUIjyG23OutGc95ZfrtSPFdXiSEROCnkTwk1rqQbtyflBvliEgS5qEG/Vycrq9lA7FkTUt0GnNFcjqsNr8DKpOjWOQhNJOUlCevWW4pruDABEI+S8XvuMtEm3mnt0GJLs/VsBCMHyaTN+57ym4AE5DO01KOH/7BNiYmgZGnsS88nzj0YcoLm24GyX0I7Xq/PFZw19K/T6V171u8s3ymGm37fGytxjBSiC8b6w7KHeFDz6LGF/P3j3UWyxWdi5TzRwiaYssqR1iIpEIxHbBOp+Gf/8ptzwn6mtj6B2LdDCkX5tuJDyXJUlzquqCS70Cp5nZPQkzZiQiVBEVA/X7V92RV1xepMR8JMrt/bnBrSw8FVcO2gsDvX393stZNEyAh47bP68sydetXMShOfkMcU/LF+1VVn2qPYl0IRCukJgEM79lp9Mqlib/cjQ7MYCt6qNosF2NDmmFFYmlzLlStZJd/MUTRj2yY7SrYIea09dGtGfv2wMe51Zb2GqGaTbR9uCxqvrvJ7t5Wnm4nosfleUKu9qztMAKYJeswPUQUClFikK6Dy1BtjtnLelf8HFH1Wo4J3V+A+nVJ8qR89TE8WE7UY1V/hCVn/v1sUAMVKr0LOGKa6n3kxSSf1hrOKSf/TD02lS7W+4HeCRwrR3xLpm2QfWMfmoFQVgd2ytHlTTVSjoUCEBna+uXxXNXbbMedIrOJVjQljNqbOZEf+jR8I5OZ0zYwz+3EE6Aq9507NOe5EtXDRRmTDIpFXxYglmp2/w3ZDUihsXPCRYZToGNWkvqkVbAAu7omrXZ5v933eih6bRMJ8+UO2zc01BOdUWiBfY+kn+JFxaNbTaGr1wgWqn4SBZyM/TFXxcZ/oLl4DGD1rHvN8nEvgP7Fj0hms8TWm3lgaeR6q+GTV6k5NPOnClx6Sa+fmoU12VkAdhIWPxgFaRRJQwBrwAu2o92avF/8YKt1yTe9PZ0uNANny6fiWSnZASuOiAu3X7P2FB7Q2vFLbTSKYzWVnLmGXsplIPydBg5xHTJAyvD89eI5JeqSdSlCdsiC3zLSAj7ws2aMGaa772P9+ue5U7yk6hsXiCRl5aWTj1c0BdK/BWYiIgHlD9OF6bbnFBisrXOvFNVDVuyLT0hn899O4+aoLvwFprhB4ui61NGUyyjnhi3m9MpGcuLkLVZhx+3QKIo0cKproy9SirnJ+nTKuh6U53UJ0LPOY+LNHIr5cLuatdE48laM7WJM7jL0Esao1MHy2wv9zADRXq5aNH828yvkdy+LyHSPwYz931nttoYHQTWDAh/ivXcWR88bEEYoI4qyAX75/lPc9LnZyXeE82qtS0wH+jE10oXichzlyua1LyyE/7EYlx+U6hcNuFYB5JIyhEbYq7A/ERaK0LCWIpXwdkOQSsok6YA1sF1vsxQneIJT2TgwymH+8lyVe4LfzKFzN0Dir8IBvJ6Kmn+SdgkD/Pnt4KIQO2Rt/APrnk+e3AlzmcnKEVxMSb5GtB+tVMcdbGAQyKhTd7joOeDUxE1F/Jzap/0zSwsvJtBApG3KzPeWjAjo1rYtvGSD+yxJn3KbyLEEC9i9ce5Z1wW4HxZLm+1BpUcXuL142WjzfdqECzstzeIO3Yulzb/aSJvY3bMYAuvxRYUj0kI8bltCNHmLMpin9OwnkK68AqWgLdrtxa4o6TmiFT+ldI72oHxP025OayGwv4UVOLzzMNeh7Ho6w2EUG0T4H62i4Rx2ccTZ1aJWcb8zDYLYtE9MEGDNnMitSVjPtjSISajpxdwT4oyEb1BWH3vyCeGU9QiG0aeS1xEVZwH8YC1gddfE4Mg+wuwtm3S2ygQIcJ/o4E/Xc8N/ZyLg7At27kttHpxjNMkbU7i372A6XvLHtTDGdMRQg8Y5BApAuVbOSqkWN9RQ9vG1yd+dANs1n4EfpExczjTs3TtEN9q5hc7M5r42aso9vDVJKYzZN0vU3l99f/xaq/TpUzF2P8vQIdVJVvbGSfzEV9k6gWPJlNXulfEnPzQ4D/eeM177nauyd1Q8TimR6HLz7+Us/TFWn9OythzUfrIsgqiNjBEI9GoBwEMG5gQDXSVmq52NvPLMVt/Xsl8Nt6KvmBVPM52gzcq0b1VqXDFlFGhwrm6aM+SRmqpsQxHdZg+nPBc7r2t/Vc9l12ERpOFEKgi9j6lSSKIafKRTAufUvCLVM/I7s3yhPRK6SFj8U90gaA5mb4aIIH9hF0e+me1ZqjMDGp7aL2U6YkPqyHD2v8DsQXazhqNjeu4xUDEXowUkgroAeTjp4iEzq7SlD6ag5ZWkoevqQ3XNcTdr2o/yfzn7+ql8W/4t+A9JHmYDw1dEKgSBjSUTnTQInRdAlMm8RzzD5jYEC2zd+egcN+b/z0csodsRDQ6rIeUAZyD37dAmD2h7iv6ekVkG/5Cea+h8XRJydO6n9uM06H/aIry7D0zOtXv82dsPKUVRL2OYUyqwN8Y27JJzeGHN1K293aUlrD4o+f+3D2mEI5Cpn9LD9llKarbk8CTAAT7UrChe+L7EKTsftYnz8u3r5T2UXIWwz5HnU5VHj1SghPkmbrAyKfpKdMX6ubNBfFPNc0KoVnCRe+K4hU75Pud3i/Gj4TECxYx8KYIo+8oBg4kjfMqpK3EOyJfJmfVx5iBMMWCkqiQdBopHB6zBhpLYZyHoIUZLJxta5VawRr/JSMdx1npi7Lq99eIAcrTfSNoGSPoq+TZNmYccyYcivxohpqtwYTljPrwfAKF5Qgg4qVPqbglFL7mB06HKYHnwBWFY4SPUBlM5/2wkpSGKkO9iAsuSQKVBvvMbHjC3QwawA4RByB9f03RQZxL4UV7v4HQfnYLGMev0AO4SPnOFwvcdb2Q/kfapPoKSk3lV2IL8oe6zfUBwhs72BJl60or3RRPLLZMw1HS6bIrTIgce1m/Y6kPkLh38bVNjoV1qk3mkGofD73xwl4klcMB41XzAIh02CqQGLtozR1RUnZOKHI1raun4sRW4EAj89FA2aLBQF0VpAV6xI++7JPLCjo8bRHOQxTFXv1YivyRxZ4wBgb09pQz04homDhc32OUtiHg2fIL8T+QPOaVyeXdrP70uWU47YXGarkFjyzDRvi37CA/fjOOxKpDboiay+Fdt0zW6YzRpK3Sot7DrvURoQMbXO2m0UW3U2RP8xBLEPBbvhKnmKi5Hzu9abwGiSwGRBQfUKXNo2bHF433mol/XzrAK0FE7yeU0g5JkHU/jAGJB2KpSKlhizXi4F16XiXT5+DvVykxDrjkbHBloKfHFbgBCjmNlLycLPwMCrXQ/ty8PrP4jvbPJgMUbwbBLbHZrcpllipiluqQhBGo0XUyQbcC2ZT1cC+mNTTVVW4ZopnD9wVF0lCCRvgW6MRkICI4GW1nQBLdtOJgG72YyenrUD7SobKLzNpst+ijk9hEeHz4LewcAdmcECauk9vwc9PNObofZ/XKFS77mGs6jezvW4Vxx2uEvl0cuEwuE6SSFxn187Z0fKAuh9d6GtEpfrlMdWzQZ3mizWGaqfoYrap+W9p8H+iTcL2qNUa/veY88pv8mGQsYSmFj9+s2q6m7JEhdXuvNRhldac+QMd4Xt44U4IWVd0lcniX8lRp/56DRqU9eajRyDyAzA7NeZpKsgV5IlnPYLBY5hJ39pRvpP1lozBEay3xRdn1ccbzPo5YAkW7BBsxHePJc2q7Q5/Tqc3JJ1i4wIA0LFLnHcSxMa2/J1KuVTrhdsXu6OPjVnyS+bxydbR7zTM3IKH6HK0MR4ItJQspYKAmv/5YIdPEe0I83I0wAplrrwpICJfBKhoRA6Jkk6eDGxmwd7JsEcHHZcjVlpfrpZHXLhbHS+Ms+6teq6bNKMazRuivlFq+37ui1lNLEo2xBl2xg52+f8SVemBXWePjfkSmK3Cyxgq2vv14aITECCFOzYwK1zXnM8Z3Wc8MYoUiu8AZnzOlWZ8hY7ofvlSAUkULPbxgKNgeCRnxdQbIeSjhcPtkbdUW+O3zsQXlEg7VVZZujyqJpS1fsyOUUaNlCr7ZTEv3bwPsBZBsZv2mmAV2Ehhu4SmHXY7I7RpUVHRncF1+YSgULsP6OlZZAEo0NbhBD85d9W/Ir6Ffgv30nqkdLL9Q0WiKSva8bsakDeKX/YGrAn4ZYG6eeaCMH8EaCfoIyOEI5SmMoQMALcnLRoAbdl+KytgefSbAKZXWP7WYzQFIoWlj1lf/TJaBLw/Q7uTEh5H2fH/5Fw/t1aW+KwfFIuwybCQ7HxSBIil0cztZKPq10rdD+eVGs/tb5cOjB5Ib21RRx8pRzyJ5Sk+Q55DgvDAPmsleaTacxwoL4Bpi71EdrY7A8YfpbyweFqUd/+8GbJ2NdX6pzTeNPhyr/mxN3JDLtL8pJu1xWdZZ1prdX+X/3qEsuLQGNJTvTn6J9ErgoKoGjyobq6WdNU0mbneEycc6Q1Kwmbf+PxG50NYV6KI9g55fpCa5lMcyV7S4ysgI+OO25aR6mPg445xoz55F3GAT7WjV9JiG9UytDyUaZUYxCXIb6rM+1141nPJl2p7C0/qwWSgw3PAZr6w6ByEn7xgaBeczX00hAlkbB/OZ9PKvik1Eel9xjQBhWv0fEEybjQVaD7bhP36ScfSVvysCbuN6fNSxC/pfDCWmT4o3sWDU4olJWA7BgZ56Yv3BCv8b6w4CKHwmoVIbB8kKhjr0XGVwEi3et/fsejIoh7Dw23Yz0L4fkeOX1k4sIAzBL1H88zWZBfrHyG4vPjsPuIZzdlxTFqWss2HwKEzocHA+z7zoXhBkZKjk032vLB/IrHMHfjhinX8bY84CPKPZ2nzzlC/JkwZDCW0w5CckFWCflstexrkyNwCUJgPQT8gy/zXdCPnOTghfQj087eJ606PImaNmEVaRdImeSSCtr54rUqNiwGWwu6XstlnwKfgRvr+CHopODo+Rg8W6mOLg6nHCmFq750hwEDFajQmrJ3T8FKuj7VtVfcTgZ6NcqfA9hwY2YVSleLpBSQQ2qee5RF/KIJIIP68TBl3moxV73XXSPQUsCG7cYurvEb75/bRdMYt8f7e5Qkrs9NZAGchwWQkr0by1G5gKTgUB100rL8ncbp5/acnBuyDJvCrF+GKKGDw3UuS3jg6oB+MRxFqJmctPZRtT+S/r0YD0IpU0TiJ3OD+IvBNoIHBH/U2PHbhyRu4NorT2aqBjYjQWIWIMm2oQG/N0/xkvZpkmNSkCu6wpMXfRKDIL+ywH7b0G0Ph1/44lcR8QiHVEqd37nRJ/tf7oA3EluN8NSLi9e2dA7KurOjBP8G6Z4729Kjo0zqHHJbppleMYJWkPyQgb45FV424WRf7mhBh0J9F1ksD3jRT1HdArJkVduS7rGhAZ64DRYteU+J3gMRd0AP3yHsuc2LOiX6/BX9aN4eszHU7/4EzHXYzucoLxIpgsMXDnTWUjGBkbyk6/XFaIVR2BA4zdYx+5Yqwgpi7zW++mtII5txtdQtc40cOuOtMM5/xZrCkRPgnBZ0BdFoP+tpeXv/Z878+BfndGYA6aJVH/R2DclAx+DxqffTVLx1UnntIesPkzVgTA2yO1/Wp1fzfPgf40yKZAiHgDTZmJOEpjiRDzdauJoL63wBWF9CeYCdqJMl3AUyAeyJQ0MjOq0C0IB34qgICYrMMrzqVD5JgctUBT6dEheFGJO+XVAT2RGnP0VzPICOLAJyrwNxdPAmJefS4E6aRLSzqb0qRqqVWCd2lcFWyNGElDMmRSkb/pJfhcNfAXbjL3YtfG1nV7GLTkC7AuX9K/WyFlX3nTQ2IBlMr9RC4WaAnxuKX8N5p+8YwpiYpUMGQfTFxaWJIOJaTS8WuQDLO1NMuiyDv7kq0P2UOEs3MNGPNof6YhrCnRbYRxmOoSNCWDj2fs5kKOREdIy8ARWtRrEk6VUxKhunCbj3WUrd6clKQM9somX9Kp990uikxUY9kSW5P9enzGS32SkJ7fouaygbhXVDQklysP04aJON+Rp5R0047KZug2pGzzJ37x0Q1hRYnGe1H4p1f0qLGA0v7Jf9n/w6POzMxC7aBJLpFNcwRG0gGQ/ybscH2jxR74nSKrl4/JGdLIpAZN2fi0hHcTMW1MOEiZRMfbVFkRHdjU48dIoVKbTwaNSNBgcHpstsnggAKO54o5bLQfKzf98KsNixo+sM61um4L8yXGCMnOjPulWgL72xVc5LfYTnSn64hmP7YVmf8PktsfWQks6b5B9P01yc4zk6m2YfeNchp+1XVqMLT7HWTlGCSxE/EcankNithUEEMZv/zyyAjJu83r3rEtl/x+jCXoVfClU3XNYsonMmmHJAFWByPbs3pHohtlig6xHXqb0GDlzXeskLQwtIRuRR00KdV0vAP44f1Xdue5bxJW9E9eFlaDO3EZODM3cAXyp5GMfl8KKY+MB1VQXpWRAGjByavjvy1cH5JWTjIOTgIyMw4AdpHVCruUpd/Uks5TT8YR+tF0mG9hyeBHoB8ReHKS//t/2aKn9AY/Kv020tA4vk/Bnn35RmX9iYJqOTtGqMfec/oIJFdJzWGU7hJT7Yjd8HSwyexNuLAX5ADPezMDDaOxCMB7EBPV3330yW0z2lPngwENg4Lppzi4gqzLw/19dYFg1a3XkwK+cOEXqUTwvy3pPeR3TkSqKWpUzPb76itbuU7Pv7A+81PgG73OVjZR9mI4E9pjfzb36uBDVNBgyRBWyN+5y7YSVCusmZ+E58GOYVKgb6HwPfxKo+tZ1kWbDtFXPb5oYh5t5XPo5Ds3tZ2S8ijJ/ETsC1wlgBh73CteKHXM1DlOGNk0QplP4qdLQxa5IjWlKDzZzrdUJEtjlXm4E0VysQSw798KzCj9t2IorMdsGcQe0udTpako+CJO/ABeNit7VwLdyuObjeawNqCFsMwTK0oPYO7mae4jIcpnxkaQd3RtatjlkaBT4DwgvChx6gx6dlTrWIZpcOQ+kcpUprgLpdZLsb3THI2Hw2mFc3HgbW481zM+RKslhdsCOfbG5GCG+c4Z9sfwlkkjDUPuQMHjETFXb2DIy0Xk1zMw7ZHifJz1780dNnZz/1ml+beRRNS2jOzjD2BXbK7FxmqehESD0pb5mSoijfLRAuRPewfdErNMoKkQTGZxNWmjnW5+1NljRQIczfi7i987zXYcR/+45tPoGFFUCbFfLAHXkkL9hNfnVMNnz/OgiUltPqIszjVi8UPlDJy7Nzh7C+qgvaKK9Tczg1fosBq1SojjP1+nIXZ0Z+tv71Sb3YiFbc/bhlQIsMTPWdEvptoOmk9I83U97qXhHa4z0Pje9aPXfFv+RIuwsGxSQSv3qcLfcAP9vb6YqMKmDbjXc09el/07xIEfiW8u+0eyEFH8L5uxj9Sob3CGIH+qkggFFN0wMmhZn99E3NmNaHLQV9WylbjBf2uqar2sJPjOdH45dH8dpUTQbqhRw3EH19eS35zeXADwe6ojHSutt1oaAuMSH1TEk09ZpWOrG7AnMpRLsoGzqSgBcFAEVCet9sYpUjyxu7D17A+Ia2kRacKcmZEUu/DdOYNTSlJa0W+ncnFF3TG4CrvJ5ypQyHLYNCZZd8lhnP2IAP+tgQGY2HYW2M2hParcl+B7830VbEGgbooAIa6Fo+x9tVxCEhffhUgToPlpvB9fYevnMByuVCF6e6Xwvs0wQ+WS3yfaULjKyrDJFvNKWdikV2aod6DuShCvutSDh55nJmyX7JuwsuAycPQTMtI6xKvT0B4ppAyVFGJQyAGhnOxLnq2S38RUCKa2C9XZRS8y65Gxf2G1bQNPU78yHff/6QBTek96/Z/PuXo3xqxVty6h2M/oJ5eR/s4ZlHNejGvKZmie83Rc1sdwszPgGn5RQvfwSQIo+MgDu+jOPDLY6g0c5rcK/9Jl5yn2b34V5+ztJ9utPXz++9O0Krryj3r8L7ZXrqYuRexFXh1pCsSKewoReAadxjR+F7v+Q5FGfcoh9nnml2P99AhBzA1kd1YjxtLThaNT3Gws+qaE6zipDZSckSJrVuaIAcvDoZmUvyWPgz11lx+Ch6644Gms+QSSi/VjT2GfO0BONaXldnSL71X9kpKawddbtfZP1phj9QdSqKn2OdX6JD16V89O4MwF2/3MLr56FQPYhRRGI+ZpmFAGyYwkpHACPXEMzNqw06ZTORn8U3gHIN6Kac5xsxXQr4dL+bJmQFDZXXmln7KesLVSbYb7/0R3awfO2rTI+jwbT40e6IaasXmubYHI+/RjsG/gDEqihv2ipl1DaPglJbZ02fm2UsF9e5lRPvwyYwRgdfm3oIBXrXG6Vv9NIfpFsZvlQhoV5K7/WbSemU8Qs/YF9Sd31rCZFrKg2vlx+CoudO2PaRuYcBqQ3kyYDMd3jb5BVM94R7lYz5eoxT+MAsI/hfIuNonqvwe7ELQBtahU+gsbF1+uqn8rRKDBbdc1GuaPRDP50irDdrsUcMZ3MgmzaHdm4+GEHrnbNByA3ccbDbtM2Omx4lhMjlgJVgINmxtYRX1gYaBJr9roG18WPShOsxvuM5oOo6b+u2BT8DYUlFlqvBEDwjmXHJeQckll77mYkLcGw4Z30heuvpSJufn5+w3thR2/NDC+LSxvNjgYjUoyrpAXNjoR7aPyeQvMgK3iBHnbcBKTxB9LifMKNEERQOszbcHrkR+wMSzv/ak6OPb8D5l+ldzV1GD2YaURwNdVIzjikH+aKMAn0XJJOp8hLh5uHyqwqULCENGahlnnDX3dshKX3plqXcjTrAnnbppFuysVi96znIu6Ct+xgAeTxmyFnfGiR6AYDmjBOpblo45OPNZzxJlruN6smxUe2khkkd9ttUA8u6IVWDu9E2Wr0OxLdcK+jWosw9dMPLue2L3n8XWIR9jyYeZ7qlQcNsb8/TLGb8qf2bv/bjZHB7zrb7kNVFF19xCrWFyrr1g3jsK0L9MF0huLie36Yqy0wKvkaT3mwl/Fgt1U4V/IjTzhkfaV1lsqjAzZL1EKPfI3VnB8ZjVnn9jUDwrEM0K1K+R23PFHlsVdO0f4RDYJltg8DziTyVQhf0qeTixsV27T77vnvEopE90AKvGnAxNF+nVL8uqXDMD98x5k2Q8VVhS2MenamufXkriXsbQctEiOOoB+37YbdFgG6wVEbFd0c0iM4qDqSUvi18DyuXAYf1dtK9Sq1cKfOG+K+xNG0G6i+msFp71MesdZ1TZPloyoGzKohsFYyQQIKJbFiefk5Iw8e129zobJ725tmKrbtzLbEKyMuqJF60SreQozZo/KphZgvGqOLTIuiUDKDmmqh35qu1CXsxbhzu/JvOhAUvSveQNbdkJfm7qOhDl9n4hu+i1eeVWBCI9q7zgXEGa14gQypbXrtevA2rVhbeFqX5YbMGVszf6dwgj3AMCjQH03HTLg6NC9EsxLrED2m6tG8v6er88YDjQBBye5Vu5GUHdy2Z1RKgPjQtZ//2mefTTUgwNk26gRQyQveNkPk6Oz30CmevG98Qw4RXxZ/tQnbITvh7rHZOOHLd1qxETydw1nkB10ScPo6II8uk/7r4nafpiInyXzDRSH+Z5FF0Am/7P0LxLNo4VLtqNwTc/LiaQ8Aa1Kd5vVZjI3Fm70JLGTQXCmvehfIonWQtvJAvq8xjdzmN3dezea5Eyp4YHoouEATIzO+8wYaP5EEoNZikw9pf8gAAZ37445+rpXiQE+DJ5ujZ7jMNZIA5/DeKoqOfjjxgVcItA4bY34PlD0mAlk6pok8PUGuS9aH5Pm54mWkjl72kvv79wqdEIvPNrTUWaqs1JgR6JiESzcIiKGs4kKeeLlUeXmdWZJGBT7M2eW2j6Z4rIJ7DrTowxiU38vMbsQTj+ZqSJFo02MD0ZJD/w9g6+2bEpe9YBs/jb5UzTCjVHRcB9rc7C1OFo06Z2C2xvvfpttBVojA442BZQrkUpW7E10MoM0fRcAUwcr3JgCKvIttLJ8fQJ+2ymDm6ZEsBHpExZrz6PfHF5qj6THLvqoUPB0ejSlhMa3OlDnAvPCaNtUBPtaDIcjhFKewViwFGKXcXQLN3x+35YjnRkqMohFMYEmbqH70haIU6PbIQ4xpRj2hVrvDONJ+zu7Y6iWau6g0ZY9W1xvQQus1bUu/mzGqOVganIGTblXdw6AXS3ecVT1FeC42on9AwIOsIXTQX2JnPJqx/7dLMpS4+dy8bO7lYO/xqjMyVK7yU75Yp7HuYZIQ2fWnxaX1RppWAw7KpZsDSqg+f4975iL6uLALV6wiQ2aauyM8jHVI2sxhc5CgUgkzU7RsyUPs6CeO75uauGfjNwcp7vgiOfTmx6NawRXIYDOlPXbOBCkFxJOLCzlWMrPRVqiIPaJRvLRMGwum/ktrWgM8esMnJp0AVJZMikYskzEd4UTNnkC6+DtL0veuNR0JiNsOgZ8cCwImt2vAz2J8FxQAStOriTCATSLAQAAAAAAA==",
    blankSrc: "data:image/webp;base64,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",
  },
  usagi: {
    w: 164, h: 185, bodyW: 160.0, anchorX: 0.5,
    fur: "#FCEECB",
    eyeLx: 0.353, eyeRx: 0.645, eyeY: 0.612, eyeRxN: 0.051, eyeRyN: 0.044,
    browY: 0.430, mouthX: 0.498, mouthY: 0.700, chinY: 0.752,
    src: "data:image/webp;base64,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",
    blankSrc: "data:image/webp;base64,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",
  },
  hachiware: {
    w: 164, h: 145, bodyW: 160.0, anchorX: 0.5,
    fur: "#FDFDFD",
    eyeLx: 0.347, eyeRx: 0.651, eyeY: 0.515, eyeRxN: 0.058, eyeRyN: 0.065,
    browY: 0.390, mouthX: 0.498, mouthY: 0.620, chinY: 0.690,
    src: "data:image/webp;base64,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",
    blankSrc: "data:image/webp;base64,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",
  },
};
const CHIIKAWA_SPRITE_IMGS = {};
const CHIIKAWA_BLANK_IMGS = {};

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
  });
}
_preloadChiikawaSprites();

// ============================================================================
// 33 DECAL BIỂU CẢM VẼ TAY NAGANO GỐC RIÊNG BIỆT TỪNG NHÂN VẬT (v117)
// - Chiikawa: 11 mặt riêng (bảng emoji không mặt IMG_8289 CHỈ DÙNG RIÊNG CHIIKAWA!)
// - Hachiware: 7 mặt riêng từ IMG_8293 & IMG_8294 (tuyệt đối KHÔNG mượn mặt Chiikawa!)
// - Usagi: 5 mặt riêng từ IMG_8296, IMG_8297 & IMG_8298
// - Momonga: 10 mặt riêng từ IMG_8290 & IMG_8292
// ============================================================================
const CHIIKAWA_FACE_DECALS = {
  ck_cry: { w: 160, h: 83, oxN: 0.0648, oyN: 0.2716, wN: 0.8766, hN: 0.5491, src: "data:image/webp;base64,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" },
  ck_scared: { w: 96, h: 77, oxN: 0.2861, oyN: 0.3064, wN: 0.4281, hN: 0.4146, src: "data:image/webp;base64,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" },
  ck_waterfall: { w: 96, h: 96, oxN: 0.3033, oyN: 0.3325, wN: 0.4369, hN: 0.5275, src: "data:image/webp;base64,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" },
  ck_grimace: { w: 96, h: 78, oxN: 0.2687, oyN: 0.2612, wN: 0.449, hN: 0.4405, src: "data:image/webp;base64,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" },
  ck_pout: { w: 96, h: 58, oxN: 0.2867, oyN: 0.3411, wN: 0.4383, hN: 0.3197, src: "data:image/webp;base64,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" },
  ck_brave: { w: 96, h: 68, oxN: 0.2878, oyN: 0.3416, wN: 0.4315, hN: 0.369, src: "data:image/webp;base64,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" },
  ck_happy: { w: 96, h: 86, oxN: 0.2962, oyN: 0.3064, wN: 0.4527, hN: 0.4896, src: "data:image/webp;base64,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" },
  ck_pet: { w: 93, h: 44, oxN: 0.2903, oyN: 0.4504, wN: 0.4151, hN: 0.2371, src: "data:image/webp;base64,UklGRvwCAABXRUJQVlA4WAoAAAAQAAAAXAAAKwAAQUxQSH8BAAABkLNtm2k77z84tmLbtm3bqeykmthJmZPylDFXHduojtrYxlvMN7MwEzcRMQH4fewwdP3ouqjpRFN17MTOM8Gea3tm1A2Xgm7qHI2lhYmrwdAbO1j1VQzZLmn7wpHcZwoYvnbCGK2BUQ5MVv2yGEbSsmpf6eaD5d/JZ0j66M2LJo2b0rhx8/pNBq9Wl21oVDUaQs6cB+d7zJLaS+kp8PMBkgsa4P/ZPeR+n6h9dndJsqHFCbLMqVMkbRT1E6Y2JLnCJer5piXCORN1uDxFowlCpWGhNsspfNeYLXV6ozFNog63uwnjJJQL2TbPHIPAximoDQyleK4HgEnUlWsDBfL6xj0BjdvTalZTvO1ac0PkjmV/9NgSxr/aJRrPVD5+9SjEV9Uj0Ni32LkpANIA1KxxTqhU0AVy+2BXhmsBrNOadsiFORBIprsBKIU4sw8aJrkSd+6MsyTfjIQX50uFFnouUuDFreQi5DevZGDnTVp6aYbpkZfSTPW9hNrSMvwWAwBWUDggVgEAAFAIAJ0BKl0ALAA+IQyEQiGHVAYAgSygxQAg7urCqXt9Ub1EbYDzAdDreH/QA6T/I1j0an74DgotbKDsjlBoQ1zMo9/bXXuCZxlKAAD++y42R1dboQm3iu2r/P2ASmx02ew7vNOO2jQ9pBTvddEWD/+x8svbxtuq+pF5CWmnDymIIMScoqD/npyA+4Av//4+ZsjeOytxTuvrIq5a+J2FPCzmv12ZTbQakvviUMIR0lyBPCIE78afdiRD///IumHtYlk3LHe5rdC5/03JjamZ9qBeRAvj8/iJlRoN+y6YZJYfNU2D6P3Cgtr2XB5WElunz6DVGK3zNZneHGkmYLaaRSHMcd7F4IB2TbB5olSltYMkm72cEXXULS//ht3Slxt7cZ+3lezsLAft//z3nssJrgq9Il76diIgDrV7A5Of8DNuJaiiAqK3X00P4mm5+LrY127XYAAAAA==" },
  ck_love: { w: 96, h: 91, oxN: 0.2788, oyN: 0.3226, wN: 0.4315, hN: 0.4938, src: "data:image/webp;base64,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" },
  ck_softSmile: { w: 96, h: 82, oxN: 0.2934, oyN: 0.3076, wN: 0.4091, hN: 0.4219, src: "data:image/webp;base64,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" },
  ck_brightSmile: { w: 96, h: 85, oxN: 0.2898, oyN: 0.28, wN: 0.4184, hN: 0.4473, src: "data:image/webp;base64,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" },
  hw_gentleSmile: { w: 96, h: 77, oxN: 0.3064, oyN: 0.378, wN: 0.3976, hN: 0.3607, src: "data:image/webp;base64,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" },
  hw_bigLaugh: { w: 96, h: 88, oxN: 0.3103, oyN: 0.4326, wN: 0.3833, hN: 0.3974, src: "data:image/webp;base64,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" },
  hw_shy: { w: 96, h: 78, oxN: 0.2912, oyN: 0.3436, wN: 0.4157, hN: 0.382, src: "data:image/webp;base64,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" },
  hw_openCheer: { w: 96, h: 96, oxN: 0.2912, oyN: 0.34, wN: 0.4157, hN: 0.4701, src: "data:image/webp;base64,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" },
  hw_lickFocus: { w: 94, h: 69, oxN: 0.2903, oyN: 0.3675, wN: 0.4264, hN: 0.354, src: "data:image/webp;base64,UklGRoIHAABXRUJQVlA4WAoAAAAQAAAAXQAARAAAQUxQSC4DAAABoGzbtilBOn8QI95IxHgZ+dIZads2WrZRtnnLtm3btm3bilZZq3EZ991CMyImQP4zFmrjlKIk9SgGAyorQ+MB9ouhN8DxUo2uATAlAtkVXfWPqxgBoLIYRO4BUFGNeBxgYCFx1kVdoRpR3Q6QS7KPhQck4fnAbrXydRsRLomL+b5zyoCpIlU4KFkishKeTNlBcFqavocxInvCrmm6ECaIdIGTylcNshleEpFfUNUWZP3HjOlRkSzU4k8Afvvw3L171/zqwGYRGdVZwu+O+fBGLUCxGefzh3nJ3JvvHCUtHfwtjqrulZ2D57M1r1ZPORrPvT36noP+AnDZCxoXNqIacjv+i532JuDyqCbgeoqJjx0WEfKVmPpe6ATKwPm5qYb+hw/1iBrfG961AH8AjDGtNrgfD2yMqA1G5cI3wLuGyokB9DcjGmO60Ml4gCafGR7wIotnpimkgdDVeDqHW6j9FKp3PKPCKe0l20Mes+Pp66Vse2uH2XzXxiNejkrrG+AnbbXpuS8unduyl1ojD3uddLQ2wrAcfWe/vPeiNg77BXjAcLfBrn11/tJxm9GrhrrS8FPwgkPN4apP7jxDYb/Jw6rQF4m5EJl/1Vw/YEcHWW7zHeXBVeriB57FvHmYKTTsLM7zLSeZ3jCt9vE8pTXvPls4TX/XAjzwEo7BmsCW1kgurpUfCfrFd6eFeeXohkTe5rQAR0voXEo65Nw3t28c9NCH73/8xSfPqrwIVuKa/K/YuZ30Sdb2TwPcUvRKSRtbH+y39EnGsPWHbeyiFY/ivLFM3ZZOsXW7DzhWewj99hvP/0KjS4luBGURgJNERAEci/EuYFGJACyd7wTOFxH0JodzKUZVsopJ2gCnVWSR1qSJfW2JPgYYYdoInC+i4JtmEwW/muol2lVjxx4iUrsG+Kq3PAqKZhM4VWnrpcT5YRq8cOxVuB4Gz2LdX0qdzTW0sJ+UvbjY4UY/1VHKn8nSmx+5+PB9+kouw3Z9xOGeTdJBkttGpKjOXj1K/l/c+YqHrtt1XCNVGeYntyVKmeDpSoqkKr3Hbb4Z4LUkmQe+BgxJl9QVTE+YSKWN/CsEVlA4IC4EAABQGQCdASpeAEUAPiUOhUIhhxKzSQYAkSygxQAhMyA6T8A3huYR9Q645t8fHqH2yX9L9AH7T+rz6JP8j6gH+S/wHWb+gB0nP9twQD+Kdof9m/BbkVcn092zgGQZfGv7l+VWpKeRn/QOQA/mPnKfwH4Z+pH5Q/2vuCfw3+Uf4r+yfvF/Xe0A9gD9TT4zqMdJOOa6JXX8Bor4F+2P4H4ZmpLrI92vbshK30iR1+UzJY559CNxPXlTvLY4S38PHHMypiD9nzkl2j0WGZYPgCm2RO1G0mJwAP7/rXMYDWn6QYEQ6n9ZAQv93gzQp+T4fdjU5XGW06af9fNv//zQ6v5JW1Zq9t0SsQpDht1FRf0lNqc6dJJNymxdFj2buBsFT/IWPWc/I/hymMrqO0xEHSEvBdqNfn5YveZJP1qbaKfVtYAtmr7/+31sC+VnHLUCUaJV9DQxIIma3arIeDddT/+Jpo8C21Ov6Ii91/7aV/+gvhzHYtWsJgfn+h5c5C3hR93bsvudLW/1pXIBcv9+Dy/b9zOtcCk9fwrONOuduzmRRrBnedHTkYrDNrH/8K529XpPgx5GGlenYHF2dsLdVdavrYGyqN4FDfqQfXwtClheaf+igpfvLSXLzf//zjFoNsqfR+PtwWaB9QlMjfGedLzvTVcrQeLpjoUAEmNr11mfuDfv/w2NPR9SADmJuSZBKx6/8S2Azdh1F0SZ/FgUFh0bDbt//95Q6HlyrMAgAp2MQQ8VEFrtjkp7HPhQ/v5Bbr+W4extUErScPP5nE29WF6uGb7UxY7/9SrEH5itaSeDMVxU4/8ytM/8lX++GTqrqmbMyDf12p67vi4Ags3lHTw6EDM442Bu9Ort3nWTMdyjJYQZ2oqryk9FuCOxgb8h/fkqXBvhxzR2D39fIuRIqt7ddAhfGSx//8y6YrRInM6F419TE0N7oNt7XHHHoi+otDdS2STdBNHax5bfgZ8Y39yd4V5KiSyQoerKCKIHh+/wwOfWVVKVAhZmH96s7C7f2yomZOxpG75ryO4Ya9O3yeHIoj1wLPy8kXOLENzXWQqe4+QyhY2ItJ2zJhsGbtb/NbqYVF39BH+2S/mPf6O3BoGSvAzz38Pxz34e02c1yyabkk07xGTPV806Sjf/gPAPkM9LejACk7TGb6/EnuUIOj2HCrkRpxWXLyj+qu/+0XV5SdwvsXiFYkrWDmd5ZleyoTdjKtfrrLzXf3+jvtLLjCJy6bkDav45Rb3447lAeEBh1Y5NITWEKtyU1VINab+3WoqFhdnKnXabkqmxaLSW04wnDvwhYZDkVk5n/nag3dv71LwvcnKFBfnv+hCWfV7Bvvh+Gdym7dDnMdoYQZw/sUaZ/4SV1Pmp22cwAAF0zV5zk0LyLX9/U6UQS+8irpXATNvSu6YWFmThpubaU//MwgAAAA==" },
  hw_sweatNervous: { w: 96, h: 70, oxN: 0.2863, oyN: 0.34, wN: 0.4641, hN: 0.3827, src: "data:image/webp;base64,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" },
  hw_joyTongue: { w: 96, h: 60, oxN: 0.2936, oyN: 0.4405, wN: 0.4286, hN: 0.303, src: "data:image/webp;base64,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" },
  us_smug: { w: 96, h: 59, oxN: 0.3019, oyN: 0.5571, wN: 0.3962, hN: 0.2159, src: "data:image/webp;base64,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" },
  us_yaha: { w: 96, h: 88, oxN: 0.3192, oyN: 0.5631, wN: 0.3654, hN: 0.2969, src: "data:image/webp;base64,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" },
  us_crownSmug: { w: 96, h: 63, oxN: 0.3015, oyN: 0.5622, wN: 0.3992, hN: 0.2323, src: "data:image/webp;base64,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" },
  us_happyOpen: { w: 70, h: 45, oxN: 0.2866, oyN: 0.5514, wN: 0.4268, hN: 0.2432, src: "data:image/webp;base64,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" },
  us_o: { w: 70, h: 40, oxN: 0.2866, oyN: 0.5514, wN: 0.4268, hN: 0.2162, src: "data:image/webp;base64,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" },
  us_strain: { w: 82, h: 49, oxN: 0.2866, oyN: 0.4811, wN: 0.5, hN: 0.2649, src: "data:image/webp;base64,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" },
  mm_tantrum: { w: 94, h: 42, oxN: 0.201, oyN: 0.4367, wN: 0.4608, hN: 0.2658, src: "data:image/webp;base64,UklGRu4NAABXRUJQVlA4WAoAAAAQAAAAXQAAKQAAQUxQSGgEAAABoLVtmyFJntMbqKr22LZt28bhmoe27d3qtX1ke7d6bdu745m2lYjvujIjMiN7KiIcuG0bSXHnnsmql7dvQISYFAx5IMYlT8AkhODsqH3LhBTcmgllZ6/rAU1Cctb1z6SEpm5TLhgNC2qBp8iv/uC1q1cM7YZAUnbhDSa0Z4Xdl5726mtH2unvIsasQldT1ZOXjCwEwLomLZcipO59bPa/A6TrH5tg6HbmFc/9Qrqa95Qf20dLK5LeCfG7rbn2hzrSVfXu1ZeGF5YSc3Y8/0Elaap7+5KpRUDim0PPeNLgbPm84qylvRN0mzQaqNvaK9+q10CdPeUrkxSGMZe+3aK38Q/XnDjEaEZpn1CkMumUNjT6H3/HHocCqcmwp2RF/2h3Kp88a0QGgEilMynricTjB2fpzEs/bUkaf1PHnvL1vSKBbMcID0l6Lz3zmrcrcrmKR6/YNbkMQGrIOWuSXYy+YEoJgPSIdZdmc7mAOHvJ2iEibPy43MD4cz9toCh5+x7fUayzJ9aSW39rpSi1/nbLQiAyaUAw+dEOIvJd1wsVZKJAP59UgDQShQTWvkMxwD4FemcNIvqRI5XtJHI9RVFSfvjol0WQSUJg4BtEyvVjgRXRGwMhjPOenxAFKBbyXXJPTVI45hwi3yMbeT4dmqOdMl76FTmKLOUpOh7CfptaRy7ZyqW6qWERuJscspfvt45m3PYPJPN9uCUo32d4QDwm/JFEdI/YHiSOCbZkwMdASpyTEE6pQyVglt+8qrxE4alXISSuUwmDGntZBsdHlDDoI/B83+X77Xz/TJ9nPuXdPFPaPDM8Iix55RGk1IE54Aad/E4vR9HfLLaWUWZTcza9VUWB+ZHenEbS1QKwJsqb/WiDO11Ic9SdZdNv3t7HtqYBnnx1Biy85bdWm7dfgjAb9oWo+ajo79z7j16xc0IRgOQLWgNNDFl7SbYi97WKvKwda7QIS30f9cT355m8XbZYNpseBYdJReCrhRDGyvVQFI5qmylSQtouKZgQ3HLKCSmFKP2b/KhYaka3yojw6DNwu2Wk5GDC6AIuuRRWpnGDciOCVprRvSYyrrEZnsL8rnTpikHQ54Yd3VqrHTj7wPRB5XWMtNgJjDz31XPHoyy7n6jp0YEYfM67t86DxRKYi2/J5Ff1pqML7DQTOfQ4hMV2UgMRueUfhk2haM91zRToTHAWD7iFHGXw3xXBz8W71BkAe530U28b1lOJfFKKqJPIpQ6t38ilB5lN/bPkekoph+qiPJexXl+Spj1T4+8JbCaHmnON1N5Jb82e+DR5HeRVVFIH3YTYwgTuJ021prsZibO/1tZ9dlZp/MZ44Q+uUzMP478kehCBsgHzYgz6ktqbxltQMux+ubJ27zNjY4gYILr30BwrnrOsimg10uj+ShZccIETc7MCjL6VRPNtkjOgW/fCeH6t75hkVgY5670TIcENNwPX7gvMyp1g536Ca+/ZGGESw2G6P5jcPGbRbFeBrhTnwh4nuQBWUDggYAkAAJApAJ0BKl4AKgA+IQ6GQiGE53+ABgCBLIATplvYpvjfM7tD+A4Dwu/aTjZ9QG2A/ar1Dfyn++/s57tH+F9TP959QD+q/zPrCvQA/WT01f29+CX9tP2n9yr+9f8rOHeuT+dfjX5z99HvZ7G+mdiP5wvznyO/ZX8X+VP5Yezp4A+0H969QL8T/lf95/Hv8u+MKyv+pegF6ofKP8B+Y3MZ9WPRH/Pf935O/gb95/3T+AfAB/IP6L/vv717n/7z/0v8P/ffRx80f6r3Av45/L/87/b/3l/z///+q/2M/s57KP6wGTP4kJAIDUf+BoFhkdye7VW6OWYgC9AtQdRW2Lq9fpseKtK9MFVCKflxuVZxqrFtdJ/YS9SKUTgK/enNWIBicnpuxOeRvWqnUY316wBzzwtI0htjAVH+YT941P3l+nBholSmAoIh/dfNWdcd2CwUgLX0/ukgAP7/9a45kVesaZyfzELUySMJ+4yQa8Rxb13JfRB7gMJI27O73zyVv+A1gmhVGcZoB+5F7MQXDnayyArPLSH4Z/8FNpyPIN+Ejinh1R8Nftxi5u6GiAdqHiL/8XLwdwofwHSQfOrvknztQuEccmvwSaT53SnibRPZwa7D/8pZBLZQu/3sgcWPnISydpXtfYq/b/PTV1O2KCmb+PhSSF/XJl8SkqYjPbA7oW94CHdhVvx3wFBRdfl9ZrWSTBH1P1ScK6ur0cxgN4EJbVTcyEDf0oM3MjwkNND236b5YOGh6gZ8831q6y3n2CeoB8xrKEWPJ2JDEEdFFUobpL7duc6Gpk5yyaL+/pB3DzA0mtP0ueaM1Tp0t6d7zJXZkFDJ79uPffmzOPP2dk/wA+GrrdQcJyVRGez//kvD1dVccF7dRhE85B7vQQHEHk0dZGxhmDwJVHm8VqNUhZFBuvb1eogCTnM+4ASvbatdyr+wKjoWKtWMiTkOAc46WgvIMAxdo0AYboNhJXfc2hpNz48JWdjk1V/wUH8Mkf9VfWpq3kwOtUuWf8GG5YvHqPg2CR8+Y2NjtI4Y+6OPwxjgKfpVb9sacrXtgZ8Ge0Dn5p9ANY01ftN+jsQYEc5+T3cfRFBzDzACPLqsifST/omuIZkpU5GsXpkrtcfgMyrjAfFNA61eHo7ooa+XyRMtQOI3kU/Nm2DbIBSORMt2MymIZcpl6erC5x7Fim7vOnWVMiwofcQncPgRZIeacSrZ6mfHm+W94uis15yVCaMGi1n36LhPnI+If8EXK7kPglFFt6bWcIWuVGqSMUWTLgpbaGpEwf9mfjunHTAb6Eo357Vguyn/+rTgRy7vJ3e+aInViKt+K5CPg+V6ao17dPrYJSbYK1fFrKJTYDpVxvYJ1LRieU15p84r/+tjdCfMuYlv0d+Q/VRZYC3xp/yGtnMX59Re+iAyWF4qCu/PL4iAuyMU+HtsEMxm05DLRYNq0wIQNVXb5bulYeVptV8SBb2Hu8OxW2GaiKgnxR2HnEx1iyJyrYrulOD3KCSDVkkXtlxCQpYQzr6sexFphXNkN4mPhPGj8y/A59YdhUddbCr9Bus7S7aHvSfPVmi479+BpE9XIEJwfiwV11Hnb8TNPAFbtamTjmsolCV7xkVeGPjd2Zti+MijQPd9T7lTbB94SVOMkU/8T4Qae1oKzs8aaNay3Fv/U6M84nHT83/4dvtHaRMNNMrY8sBJIq+DoEjvLIPpXRr5/42uTmMEk/B8XDb9y41Ts2dkYxJCHAEDPuB3MxXs7amQrCNo21+MNngJ57FA9Fb5YCQ+wQswL86f8CBtCCHqp9DjKeixcL8rcBeQ8N6RKRil94hFWizksfCrKkpkm8CEqsWkW896yU3Jrx3wrRpY19/WzUm/JgrrVEwu7t5IcLeuAb5BGxabYD9l7FFkxg1ozvP9lfP732fltxRp5jVvc9noMtQGf/qsh3I2g8xGd2RbBTAT8zlr51CKFf5NO2LTzHlzb4261cmGT/X9nISyXGNjnt/m6IJbIOa9LAAj8gieLszP9Eox0bNdCyII4eHfDZM8PC5bjXhKms7fVWMYOGHNAoaeQcrZ4FGrcyJsvv3Y17cy15zBGIF4bQlBHBCXhODuzrNtwBwt6irttTlKjZV2pmqeptJNnxMf4v26dmmzVagKQBo+VqSSkH3NNrORSM6DPA6iaaeP83/yj8GGMdoU0aPMW4gLkIBfvaaud5yjVhN5Tu542Gmg3J9rZv7l35XKPBSAkUhH2D5WJlj4dnO/5RwbgZGVZDFTO13jstb++CXV0OLZzn0ulOC8Oc7DmgvbZyNaksVp0b1GOywy8h6RsB98KmycbI/Y5d1tokcM7/+KW+wcJ8cgNck515Kc18/KAikAT26nBdlk6VqAKK4Byz/4tZ1eOmCqRxfvdx/wOtNazJbPTOlS8Z+7PFiRDOl0GC2u+8xYbzWq5BJvc9hr6Z93dxdYiFNvnBiTmo/+ZCawJYSXkqEnY4J84xopSVT50UiVTlCq87z13yfJK0+ybAgh9m/sxGnGXMpZIB78cx2wa631XUMzNC7JRZqFOWjxOvjmPt5SQ7Gh1cpowUgnGjIROpyce2t9NoA56SnGWnfuy7287shUOTKKi1u52oBpbYB8CeFPXSMf5jVTIFJO3+OemHwmRNDf+/7yH4wPzGknRBun+s/Q2OG7uQ+9VV/B1ur48unGIOoelgcIz5/Iaoz887xjfa1l0FmhR3RA57oXAVJETDA1BRnniDh2mEHB9ZXfhseWi0GHIZa7Yal3fueHEt7u2AeXecz1R0t9fk6/VrUIfthvuXZM751e0WjYxKfwd/XBxTS7C09xgWIGHwVdHaEJgHMCB8yiSdrKQ2g2ySj05MR1MUD5l76FF7hJDI2Mvo8z/80UxzcIFsZQ2fXadgybuGbSfZch2PTAAh17DyIgvmdGg/SpEeZHB1q0TNuu5XTf9marnnMgUTX5pL+etvJuEfRc3EdpdDP2xgy8GVfwH9jLdVUv8n+GymYFx4a2KtpGqGVQj8VjtzaddJENqymKmwqx7fYnoOKkW4AjuYrF3kfk0kOHpk/oXkJ1OsQVSrKOcMsfo/7/+XxLXhabZnmR6d1mXt6UgGufcstTS5tJa7/61LDXneULZ34vAyDhJug3RoGGx2GPtNwUEqnLm+qYgCg93ypkNmKptDZ1ICuhwvH1NCwOBCuv9sZ4ruPPMPZ1okSisdyAAA==" },
  mm_wail: { w: 90, h: 50, oxN: 0.2108, oyN: 0.4367, wN: 0.4412, hN: 0.3165, src: "data:image/webp;base64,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" },
  mm_happy: { w: 90, h: 54, oxN: 0.2108, oyN: 0.4494, wN: 0.4412, hN: 0.3418, src: "data:image/webp;base64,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" },
  mm_cuteBeg: { w: 89, h: 47, oxN: 0.2157, oyN: 0.4494, wN: 0.4363, hN: 0.2975, src: "data:image/webp;base64,UklGRugJAABXRUJQVlA4WAoAAAAQAAAAWAAALgAAQUxQSJ4DAAABoERt2/FIup/v/ctK9dhG27Z7N7Zt27Zt2/ZMY2zb07YRVOVdxKnMPiImgEKVlTKXJEQJJTMjq8xUNmaBrMEsqCgyMuurG2Oqo8ybLRajgUwLRQCtM/ykl379dfqCb/6a8viEJlQOghE3vDrzx/kLvvj71etGb1oHKkQ07/TBIs/7y3qpDIzbPO/lvx+2BcpPqv/S3f33py847NijD3/o3fn+dbnc7gs/fvOyo07Y8/R7J7e7+5LOCoX9eN2YGDlbB7YgylAwdB2Rs++Jk+MrCkE0jaoCLMo0Ud7BoiiKLADdt0YU0UzklKlsTCJnsACiYJmohCHwf6vMjqHMoskiI1MWmcrKoiiQGaLIClNkAHWxWCxGplm5hEgALa2x1hYARSEvGbDuhHOen7548eLFn91/4shqwFQGIQADDrph6oLFixcvmHrDQQOAEHIZxE58bq7n/cv9+wOhVDLods1nnv9n13QDUzbWPelPd08kc6QTCXf/ZOcqVCLo9lzCPRlvy9EWT7onnutGVoWDZrnH3d0XTJs8efLkn1e7eyrh/uG2qBQidknC0wl3b5s+OXN6m7sn0p64JIYwznNPuM+9/8QBLWTaJjtd+pF7W8JnbyCVIFS96e0J919uOKhLPZn1XQ664Rf3RLu/WRUIfNYe94WHrgcQMskcfJ97wsdgxROtyZT7bzvXAIRMgJqdf3NPJVuRsVvSn9gWLDKRqWCRYOwnPrlBKh5B1/i8E1sgioLIVIgiaDlxnl+jAKLzYIhEgRYRDa1ClHbg+mAifxmsP5CsAUKgiAaI0gpMFC4DZSEYxZWJUpsoroxylwqqmAGsssiURVgDymaqBAIEBPr9OPsgQoZAHU80jmlESHV/unsXAoJRzaijKazziX+yVpBomdWeTA7BCOE2/2TtoA5mjPE1voMiAm+6L6xHgW086ZOwDiZaZqfbH6E6sk5z0m2pUaqu0aHptkRnQgfDuMhT8a2ByzyZ9GkAv6TTUxTo6IEtk4n01zuPuaU95Z7yp8aNe9rjvhdRh8O4wOPu7imf9ZUn3d3j/k4UqICmu91TyTZf1LPuC08lU+6fryVVAolzp7unXt8WOj2Rcp9xTycClVHU9RvdGYKg8+jhTSAqpQFEARQBmKicMkBmAkxUUrH2GUMAtj+5D6GiGG94+6dP3vPpal/WJFWSwBGrPPtd1YGKKra/4If583+4eggVN4DFYgaqOIQIIDIqsSRRzlZQOCAkBgAA8B4AnQEqWQAvAD4hDoZCIYUeZ50GAIEsYBkKjIjQkvV/t5B4643qA/Ov+83wH7PeoD9lf2O93H0E+gB+zvWAegB+2Ppyew9+337S/AB/Jv71/580A7FP770QHnz2tyhcYI9Fu7eL/0nxLPkv+28DTUm7c+Z34l/gtfMf7x/jvcA/jP8y/4f9f9Ub/R8ln5F/X/+R/kPgC/jv80/2n9x/xfvM+x70H/1ZQSbzEdFLECXGI4QqjpXgK98G9XQMHSZBKG8dKCrgBp6Tk4atJXeaaT/5AUIOHAepSE70n+YGa1Iz6379f2GVWHxJI4HhElv6VZpbpPjtax4HNIz/ZYmUAAD+/8NTkfIK+5wAF4xF9XJkA+1r6081BbQTW+4P6djbP5eb/+DZ94G9JQ/lmPjDulvp2hh8H36Z5vZ8Js83QIVsZDp8p5dQdOmvQ2mYRLvj0JaUkiPZS3Y+EvFB1EYhL1W34hzYU9PIH41Y9F2ktf/iw+3J1DwjuqDI7h93QITAbSRm4lYErQ9tUF2sJKbCaf5YehZD09AJ9W8izpZeBCSkK7JekNte5U6J4X3jIyXE7PDFt8OQ5k8ovhJ6zfzLPmzI1/XdvVe8dHoARgFJQHaj9P9oD5VxC4tuoDO7m2O2ClbXbUX+3hBp6fD7ENiLHe0ub8XbsRGyXpPys1EvXSA/YKZTDyFiV09Sp6XWgf8wWx8J9+vEXLYjiv4je+liJGzBLWo921q2TJ3Q4l2OY292cMosLceXMheHxG70XbCI87Xzci/nD32BcuM1ZUnlBu/hDjI5u30Sji585xobUvvdCJDt+Wzj0CaxnWYMOH6pTuihSUT/iXgnd2aEKoR2Put5sydvqsH/H9JISUOtuAXq0YNKv1LrmTyJJrnuKGEuEfiYjns7VS8BIaVVwAhsio4YX8JDDDCCtNaqUX72wfQ7zk+KGTwXib6BmwKlDj4heVVwOne9igfWFGT4q6aL9L2wqZe+hdIrld9Wltl3vEAB3jP/v6I1w58ZV+Uj+aMc7Fne8gIro08TTTcuy+H3PGYVJG8qqGEwQ+xcKgWOalp/+GcGvxU5zx5t0Z79uGChG8Os+QoHAcmLZCQpfbqiXJrDnYHt6g6qEpnIdr10EqWkLIVFzhSL9RFrtZsmRulq5xZ1FPGv+RfrBGzkJaOFygGJXcvfMX/LmKGeYzcuFrNA8WaCQZq2ic0386MSaHDcQhxToA+oi+/YXYqGvyHvHlR+jJV1mW3Ei/NTuIvPC86RUCtofqCr0CGmeh754FXsV/I+G1jLv4n78+FD6PysudYJJoG//eO62Hxckg8/nZ1cmGOxAECgWCsY5oRra/hPPSdjP8Bn91ffL6APZEyY8ZrpVpv+W6w2Li97jLBVMqEu4CoT3f0+RQ0r73XbJCbfn0oUitDcY4TafH8TZfxVqFrzZwkvFLqg/gYW7gdoz4HzfPeOWlO6nt9i2jqOdmT+jdeCx7epUpa7xPx95+cwdfRpBKo2se54zEmAxJUUzAHpM+Q+g540+Oua6+aFfyHmTBQh16990CudiE/h2MV4e/T7MuHFgVSvHT80Ffg/7yNQaskwzD3tw0vnensWBMZVzycUMNPSW6CE9OVacjCngPucY6VwUGK/P1f+BVjC6Y5vzq7aBbythm3wV7h7tZdCr2FDm5RV0/wfQAhuiFQBRbsGJkC4Q3l8kT+SL5bjERoa/3op0q3wHF8h/oCcrtxHMUz4sYrQ6rSDVw6/nRuP/IzR2h1dHHwPTmQLXnacUEtcFhXAk+ByesP6ZHBexsdOUB+GwUw98S/uTeDb1Osq4StKTJPsvnRbKvK2e/Pj7DQI97YLnLAnoaItBqX+sn4TzAlPhq+LriDB6nmW1rkkAm/w7I3/N1xN4gMpH427bf+aWDnvdV+G0WwNwKEF+/N88StfI4QdNsJucBG3xGOWMRNZjtvBpfL3P5LFt/s3QNXxROgEcNe6J8WDAVSXnhHffm8+kojvSrfFTMM0slmfTxQkM6632GVUpPvk5MHw+Jh6i518n/bZvX7abwOxq9p0ojhW6JCyRmmwuHtOvIDBly50pNEaNlGqrOFHfJLB+ZAAAAAA" },
  mm_smug: { w: 94, h: 49, oxN: 0.201, oyN: 0.4367, wN: 0.4608, hN: 0.3101, src: "data:image/webp;base64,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" },
  mm_pout: { w: 97, h: 41, oxN: 0.1961, oyN: 0.4494, wN: 0.4755, hN: 0.2595, src: "data:image/webp;base64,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" },
  mm_cheeky: { w: 90, h: 47, oxN: 0.2108, oyN: 0.4367, wN: 0.4412, hN: 0.2975, src: "data:image/webp;base64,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" },
  mm_gasp: { w: 91, h: 49, oxN: 0.2108, oyN: 0.4304, wN: 0.4461, hN: 0.3101, src: "data:image/webp;base64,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" },
  mm_cozy: { w: 89, h: 35, oxN: 0.2157, oyN: 0.5253, wN: 0.4363, hN: 0.2215, src: "data:image/webp;base64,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" },
  mm_sleepy: { w: 88, h: 48, oxN: 0.2157, oyN: 0.4494, wN: 0.4314, hN: 0.3038, src: "data:image/webp;base64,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" },
  mm_joy: { w: 90, h: 52, oxN: 0.2108, oyN: 0.443, wN: 0.4412, hN: 0.3291, src: "data:image/webp;base64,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" }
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

// Map (nhân vật, biểu cảm) -> ĐÚNG 100% decal riêng của nhân vật đó (KHÔNG BAO GIỜ dùng chéo!)
function resolveChiikawaDecalKey(charId, expr) {
  if (charId === "momonga") {
    if (expr === "tantrum") return "mm_tantrum";
    if (expr === "wail" || expr === "cry" || expr === "scared") return "mm_wail";
    if (expr === "happy" || expr === "dance") return "mm_happy";
    if (expr === "love" || expr === "joy" || expr === "proud" || expr === "sparkle") return "mm_joy";
    if (expr === "cuteBeg") return "mm_cuteBeg";
    if (expr === "pet" || expr === "cozy") return "mm_cozy";
    if (expr === "smug") return "mm_smug";
    if (expr === "pout" || expr === "frugal" || expr === "strain") return "mm_pout";
    if (expr === "blep" || expr === "cheeky") return "mm_cheeky";
    if (expr === "gasp" || expr === "curious") return "mm_gasp";
    if (expr === "tired" || expr === "sleep") return "mm_sleepy";
    return null;
  }
  if (charId === "usagi") {
    // USAGI LUÔN MỞ MẮT TRÒN TỈNH BƠ Ở MỌI BIỂU CẢM (KHÔNG BAO GIỜ NHẮM MẮT!)
    if (expr === "usagiGrin" || expr === "dance" || expr === "sparkle") return "us_yaha";
    if (expr === "happyOpen" || expr === "happy" || expr === "love" || expr === "pet") return "us_happyOpen";
    if (expr === "crownSmug") return "us_crownSmug";
    if (expr === "blep" || expr === "smug" || expr === "chew") return "us_smug";
    if (expr === "gasp" || expr === "curious" || expr === "question") return "us_o";
    if (expr === "strain" || expr === "cry" || expr === "scared" || expr === "pout" || expr === "frugal") return "us_strain";
    return null;
  }
  if (charId === "hachiware") {
    if (expr === "bigLaugh" || expr === "happy" || expr === "dance" || expr === "love") return "hw_bigLaugh";
    if (expr === "gentleSmile" || expr === "pet") return "hw_gentleSmile";
    if (expr === "openCheer" || expr === "sparkle" || expr === "brave") return "hw_openCheer";
    if (expr === "joyTongue") return "hw_joyTongue";
    if (expr === "lickFocus" || expr === "focusBlep") return "hw_lickFocus";
    if (expr === "shy" || expr === "blep" || expr === "question") return "hw_shy";
    if (expr === "sweatNervous" || expr === "cry" || expr === "scared" || expr === "pout" || expr === "frugal" || expr === "strain") return "hw_sweatNervous";
    return null;
  }
  // CHIIKAWA ONLY (11 decal riêng biệt từ IMG_8289 & IMG_8287!)
  if (expr === "cry") return "ck_cry";
  if (expr === "waterfall") return "ck_waterfall";
  if (expr === "scared") return "ck_scared";
  if (expr === "grimace" || expr === "strain") return "ck_grimace";
  if (expr === "pout" || expr === "frugal") return "ck_pout";
  if (expr === "brave") return "ck_brave";
  if (expr === "happy" || expr === "dance") return "ck_happy";
  if (expr === "pet") return "ck_pet";
  if (expr === "love") return "ck_love";
  if (expr === "softSmile") return "ck_softSmile";
  if (expr === "brightSmile" || expr === "sparkle" || expr === "blep") return "ck_brightSmile";
  return null;
}

function drawChiikawaFaceDecal(ctx, charId, expr, dx, dy, dw, dh, clk = 0) {
  const dKey = resolveChiikawaDecalKey(charId, expr);
  if (!dKey) return false;
  const dm = CHIIKAWA_FACE_DECALS[dKey];
  const img = CHIIKAWA_DECAL_IMGS[dKey];
  if (!dm || !img || !img.complete || !img.naturalWidth) return false;
  const drawW = dw * dm.wN;
  const drawH = dh * dm.hN;
  const jX = (expr === "cry" || expr === "waterfall" || expr === "scared" || expr === "tantrum") ? Math.sin(clk * 42) * 0.28 : 0;
  const jY = (expr === "cry" || expr === "waterfall" || expr === "scared" || expr === "tantrum") ? Math.cos(clk * 36) * 0.22 : 0;
  const px = dx + dw * dm.oxN + jX;
  const py = dy + dh * dm.oyN + jY;
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, px, py, drawW, drawH);
  if ((expr === "sparkle" || expr === "cuteBeg" || expr === "joy") && typeof drawNoriSparkle === "function") {
    drawNoriSparkle(ctx, dx + dw * 0.08, dy + dh * 0.34, 2.1, 0.90);
    drawNoriSparkle(ctx, dx + dw * 0.90, dy + dh * 0.28, 1.8, 0.88);
  }
  if (charId === "momonga" && expr === "sleep") {
    const bubR = 1.3 + (Math.sin(clk * 2.4) * 0.5 + 0.5) * 1.3;
    ctx.fillStyle = "rgba(182, 232, 255, 0.60)";
    ctx.strokeStyle = "#5F443E";
    ctx.lineWidth = 0.62;
    ctx.beginPath();
    ctx.arc(dx + dw * 0.49, dy + dh * 0.67, bubR, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  }
  ctx.restore();
  return true;
}

// Vẽ biểu cảm CHUẨN 100% NÉT VẼ NAGANO / CHIIKAWA (đối chiếu trực tiếp từ 10 bảng biểu cảm gốc — v115!)
// - Nét mực nâu cacao #5F443E dày ấm đúng nét sprite gốc (0.85–1.05px), KHÔNG vẽ kiểu anime đại trà!
// - Chiikawa: khóc phun thác nước mắt 2 bên / rưng rưng Nendoroid (mày ~ ~ + || + miệng vuông run + 2 chấm cằm ..) / cười rưng rưng cảm động / cắn môi cố gắng
// - Momonga: ăn vạ mắt dẹt ngấn nước chảy ròng + miệng ziczac / làm nũng mắt lim dim / cáu kỉnh híp mí
// - Usagi: mắt tròn mở tỉnh bơ mọi lúc + miệng cười mở U đặc trưng ("Yaha!") / miệng mỉm cong láo / mỏ chu
// - Hachiware: cười mắt cong nông ấm áp + miệng mở U + thẹn má hồng sống mũi ///
function drawChiikawaSpriteExpr(ctx, key, meta, dx, dy, dw, dh, opts = {}) {
  const expr = opts.expr || "normal";
  const clk = opts.clock ?? (typeof nori !== "undefined" ? nori.clock : 0);
  const yawnOpen = opts.yawnOpen ?? 0;
  const dizzyShake = Boolean(opts.dizzyShake);
  const sweatSide = opts.sweatSide ?? -1;

  const u = (opts.targetBodyW ?? 34.5) / 34.5;
  const ink = "#5F443E";
  const pink = "#F596A8";
  const blush = "#FFA8BA";
  const tearFill = "#B6E8FF";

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

  // Độ dày nét chuẩn đồng bộ tuyệt đối với nét vẽ trên sprite gốc!
  const lwMain = 0.90 * u;
  const lwBrow = 0.78 * u;
  const lwThin = 0.66 * u;

  ctx.save();
  ctx.strokeStyle = ink;
  ctx.fillStyle = ink;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Helper 1: Đôi mắt gốc chuẩn Nagano (oval cacao + mảng trắng bầu nửa trên + vệt sáng cong nửa dưới)
  const drawNaganoEye = (ex, eyeYPos, rxSc = 1, rySc = 1, watery = false) => {
    const rX = eRx * rxSc;
    const rY = eRy * rySc;
    ctx.save();
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.ellipse(ex, eyeYPos, rX, rY, 0, 0, Math.PI * 2);
    ctx.fill();

    // Mảng sáng trắng bầu nửa trên đúng 100% mắt gốc
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.ellipse(ex, eyeYPos - rY * 0.25, rX * 0.56, rY * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();

    if (watery) {
      // Mắt ngấn nước lung linh (2 đốm trắng rưng rưng + viền dưới ánh xanh nước!)
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.ellipse(ex - rX * 0.16, eyeYPos + rY * 0.36, rX * 0.30, rY * 0.22, 0, 0, Math.PI * 2);
      ctx.ellipse(ex + rX * 0.28, eyeYPos + rY * 0.32, rX * 0.20, rY * 0.18, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Vệt sáng trắng mảnh nửa dưới đúng sprite gốc
      ctx.beginPath();
      ctx.ellipse(ex, eyeYPos + rY * 0.44, rX * 0.44, rY * 0.16, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  // Helper 2: Lông mày mặc định đúng từng đứa trên ảnh gốc (độ đậm khớp nét gốc!)
  const drawDefaultBrows = (yOff = 0) => {
    ctx.save();
    ctx.strokeStyle = ink;
    ctx.lineWidth = lwBrow;
    ctx.lineCap = "round";
    if (isUsagi) {
      // Lông mày cong dài gốc của Usagi đã giữ nguyên sắc nét trên usagi_blank!
      ctx.restore();
      return;
    } else if (isMomo) {
      ctx.beginPath();
      ctx.moveTo(dx + 0.344 * dw, dy + 0.472 * dh + yOff);
      ctx.lineTo(dx + 0.368 * dw, dy + 0.496 * dh + yOff);
      ctx.moveTo(dx + 0.519 * dw, dy + 0.472 * dh + yOff);
      ctx.lineTo(dx + 0.495 * dw, dy + 0.496 * dh + yOff);
      ctx.stroke();
    } else if (isHachi) {
      ctx.beginPath();
      ctx.moveTo(lx - 0.58 * u, by + yOff);
      ctx.lineTo(lx + 0.58 * u, by + yOff);
      ctx.moveTo(rx - 0.58 * u, by + yOff);
      ctx.lineTo(rx + 0.58 * u, by + yOff);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(lx - 1.35 * u, by + 0.28 * u + yOff);
      ctx.quadraticCurveTo(lx, by - 0.32 * u + yOff, lx + 1.25 * u, by + 0.08 * u + yOff);
      ctx.moveTo(rx + 1.35 * u, by + 0.28 * u + yOff);
      ctx.quadraticCurveTo(rx, by - 0.32 * u + yOff, rx - 1.25 * u, by + 0.08 * u + yOff);
      ctx.stroke();
    }
    ctx.restore();
  };

  // Helper 3: Lông mày lượn sóng chuẩn Nagano (~ ~) + 2 vạch nhíu nhỏ giữa trán (||) — đúng ảnh Nendoroid & bảng biểu cảm!
  const drawNaganoWavyBrows = (withStressTicks = true) => {
    const wy = isUsagi ? ey - eRy * 1.75 : isMomo ? by - 0.5 * u : by + 0.1 * u;
    ctx.save();
    ctx.strokeStyle = ink;
    ctx.lineWidth = lwBrow;
    ctx.beginPath();
    // Mày trái uốn lượn sóng nhẹ hướng lên vào giữa
    ctx.moveTo(lx - 1.45 * u, wy + 0.35 * u);
    ctx.bezierCurveTo(lx - 0.70 * u, wy - 0.65 * u, lx + 0.35 * u, wy + 0.55 * u, lx + 1.25 * u, wy - 0.38 * u);
    // Mày phải đối xứng
    ctx.moveTo(rx + 1.45 * u, wy + 0.35 * u);
    ctx.bezierCurveTo(rx + 0.70 * u, wy - 0.65 * u, rx - 0.35 * u, wy + 0.55 * u, rx - 1.25 * u, wy - 0.38 * u);
    ctx.stroke();
    if (withStressTicks && !isMomo) {
      ctx.lineWidth = lwThin;
      ctx.beginPath();
      ctx.moveTo(mx - 0.55 * u, wy - 0.28 * u);
      ctx.lineTo(mx - 0.45 * u, wy + 0.52 * u);
      ctx.moveTo(mx + 0.55 * u, wy - 0.28 * u);
      ctx.lineTo(mx + 0.45 * u, wy + 0.52 * u);
      ctx.stroke();
    }
    ctx.restore();
  };

  // Helper 4: Lông mày thẳng xếch quyết tâm / cắn môi (\ /) + 2 vạch nhíu nhỏ (||)
  const drawNaganoFirmBrows = (withTicks = false) => {
    const fy = isUsagi ? ey - eRy * 1.65 : by + 0.15 * u;
    ctx.save();
    ctx.strokeStyle = ink;
    ctx.lineWidth = lwBrow;
    ctx.beginPath();
    ctx.moveTo(lx - 1.30 * u, fy - 0.40 * u);
    ctx.lineTo(lx + 1.15 * u, fy + 0.35 * u);
    ctx.moveTo(rx + 1.30 * u, fy - 0.40 * u);
    ctx.lineTo(rx - 1.15 * u, fy + 0.35 * u);
    ctx.stroke();
    if (withTicks && !isMomo) {
      ctx.lineWidth = lwThin;
      ctx.beginPath();
      ctx.moveTo(mx - 0.50 * u, fy - 0.25 * u);
      ctx.lineTo(mx - 0.45 * u, fy + 0.45 * u);
      ctx.moveTo(mx + 0.50 * u, fy - 0.25 * u);
      ctx.lineTo(mx + 0.45 * u, fy + 0.45 * u);
      ctx.stroke();
    }
    ctx.restore();
  };

  // Helper 5: Mắt cười cong nông chuẩn Nagano (IMG_8284, IMG_8287, IMG_8293 — nét ngắn, đậm, cong RẤT NHẸ!)
  const drawNaganoSmileEyes = (withHappyTear = false) => {
    ctx.save();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.96 * u;
    [lx, rx].forEach((ex, idx) => {
      const s = idx === 0 ? -1 : 1;
      ctx.beginPath();
      ctx.moveTo(ex - eRx * 0.90, ey + eRy * 0.12);
      ctx.quadraticCurveTo(ex, ey - eRy * 0.36, ex + eRx * 0.90, ey + eRy * 0.12);
      ctx.stroke();
      if (withHappyTear) {
        // Giọt lệ cảm động hình vòng cung nhỏ treo ngay khóe mắt ngoài (y hệt IMG_8287 góc dưới phải & thú bông IMG_8286!)
        const tx = ex + s * eRx * 0.58;
        ctx.fillStyle = tearFill;
        ctx.lineWidth = 0.72 * u;
        ctx.beginPath();
        ctx.moveTo(tx - 0.55 * u, ey + eRy * 0.10);
        ctx.quadraticCurveTo(tx, ey + eRy * 1.18, tx + 0.55 * u, ey + eRy * 0.10);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.lineWidth = 0.96 * u;
      }
    });
    ctx.restore();
  };

  // Helper 6: Bộ miệng chuẩn 100% Nagano (nét dày ấm đồng bộ mặt gốc!)
  const drawNaganoMouth = (mType = "w", yOff = 0) => {
    const mY = my + yOff;
    const sp = 2.15 * u;
    ctx.save();
    ctx.strokeStyle = ink;
    ctx.fillStyle = pink;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = lwMain;

    if (mType === "openSmile") {
      // Miệng cười mở chuẩn IMG_8284, IMG_8293, IMG_8297: môi trên ω sắc nét + khoang hồng chữ U hẹp sâu + nét cằm ︶!
      const mw = 1.92 * u;
      ctx.beginPath();
      ctx.moveTo(mx - mw * 0.62, mY + 0.08 * u);
      ctx.bezierCurveTo(mx - mw * 0.58, mY + 2.55 * u, mx + mw * 0.58, mY + 2.55 * u, mx + mw * 0.62, mY + 0.08 * u);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(mx - mw, mY - 0.14 * u);
      ctx.quadraticCurveTo(mx - mw * 0.52, mY + 0.88 * u, mx, mY - 0.24 * u);
      ctx.quadraticCurveTo(mx + mw * 0.52, mY + 0.88 * u, mx + mw, mY - 0.14 * u);
      ctx.stroke();
      // Nét cằm nhỏ ︶ chuẩn Nagano
      ctx.lineWidth = lwThin;
      ctx.beginPath();
      ctx.moveTo(mx - 0.65 * u, mY + 3.05 * u);
      ctx.quadraticCurveTo(mx, mY + 3.38 * u, mx + 0.65 * u, mY + 3.05 * u);
      ctx.stroke();
    } else if (mType === "wailBox") {
      // Miệng khóc òa / run rẩy hình hộp vỏ sò chuẩn IMG_8285 Nendoroid & IMG_8289!
      const bw = 1.95 * u;
      ctx.fillStyle = "#FFF7F8";
      ctx.beginPath();
      ctx.moveTo(mx - bw * 0.72, mY - 0.02 * u);
      ctx.lineTo(mx - bw * 0.82, mY + 1.85 * u);
      ctx.quadraticCurveTo(mx, mY + 2.15 * u, mx + bw * 0.82, mY + 1.85 * u);
      ctx.lineTo(mx + bw * 0.72, mY - 0.02 * u);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Môi trên ω mếu nhô đỉnh giữa
      ctx.beginPath();
      ctx.moveTo(mx - bw, mY - 0.12 * u);
      ctx.quadraticCurveTo(mx - bw * 0.52, mY + 0.75 * u, mx, mY - 0.34 * u);
      ctx.quadraticCurveTo(mx + bw * 0.52, mY + 0.75 * u, mx + bw, mY - 0.12 * u);
      ctx.stroke();
      // 2 chấm cằm rung nhỏ (..) đúng Nendoroid IMG_8285!
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.arc(mx - 0.48 * u, mY + 2.68 * u, 0.34 * u, 0, Math.PI * 2);
      ctx.arc(mx + 0.48 * u, mY + 2.68 * u, 0.34 * u, 0, Math.PI * 2);
      ctx.fill();
    } else if (mType === "clenchW") {
      // Miệng cắn môi / nhăn nhó đặc trưng IMG_8289 hàng 3 & Momonga ăn vạ IMG_8292!
      const cw = 2.25 * u;
      ctx.beginPath();
      ctx.moveTo(mx - cw, mY + 0.52 * u);
      ctx.quadraticCurveTo(mx - cw * 0.62, mY + 0.95 * u, mx - cw * 0.34, mY + 0.32 * u);
      ctx.quadraticCurveTo(mx, mY - 0.36 * u, mx + cw * 0.34, mY + 0.32 * u);
      ctx.quadraticCurveTo(mx + cw * 0.62, mY + 0.95 * u, mx + cw, mY + 0.52 * u);
      ctx.stroke();
      ctx.lineWidth = lwThin;
      ctx.beginPath();
      ctx.moveTo(mx - 0.62 * u, cy + yOff);
      ctx.quadraticCurveTo(mx, cy + 0.30 * u + yOff, mx + 0.62 * u, cy + yOff);
      ctx.stroke();
    } else if (mType === "smirk") {
      // Miệng cười mỉm cong khóe láo kiểu Usagi IMG_8297 góc trên trái!
      ctx.beginPath();
      ctx.moveTo(mx - sp, mY - 0.14 * u);
      ctx.quadraticCurveTo(mx - sp * 0.52, mY + 0.95 * u, mx, mY - 0.22 * u);
      ctx.quadraticCurveTo(mx + sp * 0.52, mY + 0.95 * u, mx + sp, mY - 0.14 * u);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(mx + 0.28 * u, mY + 0.85 * u, 0.62 * u, -0.25 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    } else if (mType === "o") {
      ctx.beginPath();
      ctx.ellipse(mx, mY + 0.58 * u, 1.12 * u, 1.35 * u, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (mType === "yawn") {
      const yr = 0.72 + yawnOpen * 0.88;
      ctx.beginPath();
      ctx.ellipse(mx, mY + 0.58 * u, (1.02 + yawnOpen * 0.52) * u, yr * 1.42 * u, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (mType === "frown") {
      const fw = 1.65 * u;
      ctx.beginPath();
      ctx.moveTo(mx - fw, mY + 0.72 * u);
      ctx.quadraticCurveTo(mx, mY - 0.18 * u, mx + fw, mY + 0.72 * u);
      ctx.stroke();
    } else {
      // Miệng ω chuẩn sprite gốc + nét cằm ︶ gọn gàng!
      ctx.beginPath();
      ctx.moveTo(mx - sp, mY - 0.12 * u);
      ctx.quadraticCurveTo(mx - sp * 0.52, mY + 1.00 * u, mx, mY - 0.22 * u);
      ctx.quadraticCurveTo(mx + sp * 0.52, mY + 1.00 * u, mx + sp, mY - 0.12 * u);
      ctx.stroke();
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.arc(mx, mY - 0.45 * u, 0.46 * u, 0, Math.PI * 2);
      ctx.fill();
      if (mType !== "noChin") {
        ctx.lineWidth = lwThin;
        ctx.beginPath();
        ctx.moveTo(mx - 0.68 * u, cy + yOff);
        ctx.quadraticCurveTo(mx, cy + 0.34 * u + yOff, mx + 0.68 * u, cy + yOff);
        ctx.stroke();
      }
    }
    ctx.restore();
  };

  // Helper 7: Má hồng sống mũi /// cực dễ thương của Hachiware (IMG_8293 góc dưới trái!)
  const drawNoseBlush = () => {
    const ny = ey + eRy * 0.15;
    ctx.save();
    ctx.fillStyle = blush;
    ctx.globalAlpha = 0.84;
    ctx.beginPath();
    ctx.ellipse(mx, ny, 2.0 * u, 1.35 * u, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.globalAlpha = 0.85;
    ctx.lineWidth = 0.58 * u;
    [-0.78, 0, 0.78].forEach((ox) => {
      ctx.beginPath();
      ctx.moveTo(mx + ox * u + 0.20 * u, ny - 0.55 * u);
      ctx.lineTo(mx + ox * u - 0.20 * u, ny + 0.52 * u);
      ctx.stroke();
    });
    ctx.restore();
  };

  // Helper 8: Đổ nước mắt kiểu Nagano (fountain ngang 2 bên hoặc thác dọc chảy dài — IMG_8289!)
  const drawNaganoTearFountain = (mode = "splash") => {
    ctx.save();
    ctx.fillStyle = tearFill;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.72 * u;
    const pulse = Math.sin(clk * 14) * 0.22 * u;
    [lx, rx].forEach((ex, idx) => {
      const s = idx === 0 ? -1 : 1;
      if (mode === "splash") {
        // Phun 2 tia nước mắt hình giọt cong văng mạnh sang 2 bên (IMG_8289 hàng trên giữa!)
        ctx.beginPath();
        ctx.moveTo(ex + s * eRx * 0.45, ey + eRy * 0.35);
        ctx.quadraticCurveTo(ex + s * (eRx * 1.9 + pulse), ey + eRy * 0.30, ex + s * (eRx * 2.35 + pulse), ey + eRy * 1.55);
        ctx.quadraticCurveTo(ex + s * (eRx * 1.75 + pulse), ey + eRy * 1.95, ex + s * (eRx * 1.35 + pulse), ey + eRy * 1.25);
        ctx.quadraticCurveTo(ex + s * (eRx * 1.15 + pulse), ey + eRy * 2.10, ex + s * (eRx * 0.75), ey + eRy * 1.45);
        ctx.quadraticCurveTo(ex + s * eRx * 0.35, ey + eRy * 0.85, ex + s * eRx * 0.45, ey + eRy * 0.35);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (mode === "puddle") {
        // Vũng nước mắt mếu máo đọng sát mí dưới (đúng Nendoroid IMG_8285 cầm Sasumata!)
        ctx.beginPath();
        ctx.moveTo(ex - eRx * 0.88, ey + eRy * 0.25);
        ctx.quadraticCurveTo(ex - eRx * 0.65, ey + eRy * 1.45 + pulse * 0.5, ex - eRx * 0.15, ey + eRy * 0.95);
        ctx.quadraticCurveTo(ex + eRx * 0.25, ey + eRy * 1.52 - pulse * 0.5, ex + eRx * 0.88, ey + eRy * 0.30);
        ctx.quadraticCurveTo(ex, ey + eRy * 0.65, ex - eRx * 0.88, ey + eRy * 0.25);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        // Hai dòng thác nước mắt chảy dọc thẳng xuống (IMG_8289 hàng 2 phải — cho Hachiware hết tiền!)
        const tx = ex + s * eRx * 0.35;
        ctx.beginPath();
        ctx.moveTo(tx - 0.52 * u, ey + eRy * 0.45);
        ctx.lineTo(tx - 0.72 * u, ey + eRy * 2.75 + pulse);
        ctx.quadraticCurveTo(tx, ey + eRy * 3.25 + pulse, tx + 0.72 * u, ey + eRy * 2.75 + pulse);
        ctx.lineTo(tx + 0.52 * u, ey + eRy * 0.45);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    });
    ctx.restore();
  };

  // ==========================================================================
  // BẢNG BIỂU CẢM CHUẨN TỪNG NHÂN VẬT THEO ĐÚNG NGUYÊN TÁC NAGANO
  // ==========================================================================

  if (expr === "blink" && !isUsagi) {
    drawDefaultBrows(0.25 * u);
    ctx.lineWidth = lwMain;
    [lx, rx].forEach((ex) => {
      ctx.beginPath();
      ctx.moveTo(ex - eRx * 0.85, ey + 0.05 * u);
      ctx.quadraticCurveTo(ex, ey + eRy * 0.36, ex + eRx * 0.85, ey + 0.05 * u);
      ctx.stroke();
    });
    drawNaganoMouth("w");
  } else if (expr === "pet") {
    // Xoa đầu: mắt nhắm cong mềm mãn nguyện (IMG_8287 trên trái / IMG_8289 hàng 4 phải) + miệng ω dễ thương!
    drawDefaultBrows(-0.2 * u);
    drawNaganoSmileEyes(false);
    drawNaganoMouth("w");
  } else if (expr === "sleep") {
    drawDefaultBrows(0.32 * u);
    ctx.lineWidth = lwMain;
    [lx, rx].forEach((ex) => {
      ctx.beginPath();
      ctx.moveTo(ex - eRx * 0.85, ey + 0.1 * u);
      ctx.quadraticCurveTo(ex, ey + eRy * 0.58, ex + eRx * 0.85, ey + 0.1 * u);
      ctx.stroke();
    });
    drawNaganoMouth("w", 0.2 * u);
    const bubR = (1.35 + (Math.sin(clk * 2.4) * 0.5 + 0.5) * 1.4) * u;
    ctx.fillStyle = "rgba(182, 232, 255, 0.60)";
    ctx.strokeStyle = ink;
    ctx.lineWidth = lwThin;
    ctx.beginPath();
    ctx.arc(mx + 2.4 * u, my + 0.35 * u, bubR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "rgba(255, 255, 255, 0.88)";
    ctx.beginPath();
    ctx.arc(mx + 2.4 * u - bubR * 0.28, my + 0.35 * u - bubR * 0.28, bubR * 0.28, 0, Math.PI * 2);
    ctx.fill();
  } else if (expr === "happy" || expr === "dance") {
    if (isUsagi) {
      // Usagi (IMG_8297/8298): lúc vui vẫn mở mắt tròn tinh nghịch + miệng mở U cười to!
      drawDefaultBrows(-0.22 * u);
      drawNaganoEye(lx, ey, 1.0, 1.0, false);
      drawNaganoEye(rx, ey, 1.0, 1.0, false);
      drawNaganoMouth("openSmile");
    } else {
      // Chiikawa / Hachiware / Momonga: mắt cười cong nông ấm áp (IMG_8284 & IMG_8293) + miệng mở U!
      drawDefaultBrows(-0.30 * u);
      drawNaganoSmileEyes(false);
      drawNaganoMouth("openSmile");
    }
  } else if (expr === "love") {
    // Biểu cảm CẢM ĐỘNG CƯỜI RƯNG RƯNG đặc sản Nagano (IMG_8287 góc dưới phải & thú bông IMG_8286)!
    drawDefaultBrows(-0.22 * u);
    drawNaganoSmileEyes(true);
    drawNaganoMouth("openSmile");
  } else if (expr === "cry") {
    // Biểu cảm KHÓC ÒA PHUN NƯỚC MẮT kinh điển của Nagano (IMG_8289)!
    drawNaganoWavyBrows(true);
    drawNaganoEye(lx, ey, 1.02, 1.04, true);
    drawNaganoEye(rx, ey, 1.02, 1.04, true);
    drawNaganoTearFountain(isHachi ? "waterfall" : "splash");
    drawNaganoMouth("wailBox");
  } else if (expr === "scared") {
    // Biểu cảm SỢ RUN CẦM SASUMATA y hệt 100% Nendoroid IMG_8285: mày ~ ~ + || + vũng lệ đọng mí dưới + miệng hộp run + 2 chấm cằm ..!
    drawNaganoWavyBrows(true);
    drawNaganoEye(lx, ey, 1.02, 1.04, true);
    drawNaganoEye(rx, ey, 1.02, 1.04, true);
    drawNaganoTearFountain("puddle");
    drawNaganoMouth("wailBox");
  } else if (expr === "brave") {
    // Chiikawa lấy can đảm / cầm gậy vui vẻ (IMG_8287 dưới trái & IMG_8289 hàng 3 phải): mày thẳng xếch nhẹ + mắt sáng + miệng cười mở!
    drawNaganoFirmBrows(false);
    drawNaganoEye(lx, ey, 1.02, 1.04, false);
    drawNaganoEye(rx, ey, 1.02, 1.04, false);
    drawNaganoMouth("openSmile");
  } else if (expr === "sparkle") {
    // Phấn khích long lanh (KHÔNG nhét sao vào con ngươi — vẽ sao 4 cánh nhỏ nổi ngoài 2 bên má chuẩn phong cách gốc!)
    drawDefaultBrows(-0.25 * u);
    drawNaganoEye(lx, ey, 1.04, 1.06, false);
    drawNaganoEye(rx, ey, 1.04, 1.06, false);
    drawNaganoMouth("openSmile");
    if (typeof drawNoriSparkle === "function") {
      drawNoriSparkle(ctx, dx + dw * 0.08, dy + dh * 0.34, 2.2 * u, 0.92);
      drawNoriSparkle(ctx, dx + dw * 0.92, dy + dh * 0.30, 1.8 * u, 0.88);
    }
  } else if (expr === "cuteBeg") {
    // MOMONGA LÀM NŨNG ("Khen ta đi!" — IMG_8292 hàng 3 cột 2 & hàng 4 cột 3):
    // Mắt cười dịu mềm hoặc mắt bầu long lanh + mày cong dễ thương + miệng mở nhỏ đáng yêu + tia sao bên ngoài!
    const softClosed = Math.sin(clk * 2.2) > 0.15;
    if (softClosed) {
      drawNaganoSmileEyes(false);
    } else {
      drawNaganoEye(lx, ey, 1.06, 1.08, true);
      drawNaganoEye(rx, ey, 1.06, 1.08, true);
    }
    ctx.lineWidth = lwThin;
    ctx.beginPath();
    ctx.moveTo(lx - 1.0 * u, by - 0.1 * u);
    ctx.quadraticCurveTo(lx, by - 0.65 * u, lx + 0.95 * u, by - 0.15 * u);
    ctx.moveTo(rx - 0.95 * u, by - 0.15 * u);
    ctx.quadraticCurveTo(rx, by - 0.65 * u, rx + 1.0 * u, by - 0.1 * u);
    ctx.stroke();
    drawNaganoMouth("openSmile");
    if (typeof drawNoriSparkle === "function") {
      drawNoriSparkle(ctx, dx + dw * 0.06, dy + dh * 0.36, 2.1 * u, 0.9);
      drawNoriSparkle(ctx, dx + dw * 0.80, dy + dh * 0.24, 1.9 * u, 0.9);
    }
  } else if (expr === "tantrum") {
    // MOMONGA ĂN VẠ ĐÚNG 100% IMG_8292 (hàng 2 cột 2, hàng 4 cột 1 & thú bông góc dưới phải!):
    // Mắt bầu dẹt nằm ngang chứa đầy nước mắt rưng rưng + 2 vệt lệ tràn xuống má + mày nhíu xếch + miệng nhăn ziczac!
    drawNaganoFirmBrows(false);
    [lx, rx].forEach((ex, idx) => {
      const s = idx === 0 ? -1 : 1;
      // Mí mắt bẹp ngang chứa nước mắt trong suốt
      ctx.fillStyle = "#FFFFFF";
      ctx.strokeStyle = ink;
      ctx.lineWidth = lwMain;
      ctx.beginPath();
      ctx.ellipse(ex, ey + 0.15 * u, eRx * 1.02, eRy * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Tròng mắt nâu nhỏ nằm trên mặt nước mắt
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.ellipse(ex, ey + 0.05 * u, eRx * 0.54, eRy * 0.36, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.ellipse(ex, ey - 0.08 * u, eRx * 0.26, eRy * 0.16, 0, 0, Math.PI * 2);
      ctx.fill();
      // Dòng nước mắt xanh chảy tràn từ khóe mắt xuống sát má hồng
      ctx.fillStyle = tearFill;
      ctx.strokeStyle = ink;
      ctx.lineWidth = lwThin;
      ctx.beginPath();
      ctx.moveTo(ex + s * eRx * 0.35, ey + eRy * 0.52);
      ctx.quadraticCurveTo(ex + s * eRx * 0.65, ey + eRy * 1.48, ex + s * eRx * 0.22, ey + eRy * 1.62);
      ctx.quadraticCurveTo(ex - s * eRx * 0.12, ey + eRy * 1.42, ex + s * eRx * 0.05, ey + eRy * 0.56);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });
    drawNaganoMouth("clenchW");
  } else if (expr === "pout" || expr === "frugal") {
    // Biểu cảm CẮN MÔI CỐ GẮNG / NHĂN NHÓ đúng IMG_8289 hàng 3 giữa (mày \ / + || + mắt rưng rưng + miệng cắn môi nhăn)!
    drawNaganoFirmBrows(true);
    drawNaganoEye(lx, ey, 1.0, 1.0, true);
    drawNaganoEye(rx, ey, 1.0, 1.0, true);
    drawNaganoTearFountain("puddle");
    drawNaganoMouth("clenchW");
  } else if (expr === "gasp" || expr === "curious") {
    drawDefaultBrows(-0.35 * u);
    drawNaganoEye(lx, ey, 1.04, 1.06, false);
    drawNaganoEye(rx, ey, 1.04, 1.06, false);
    drawNaganoMouth("o");
  } else if (expr === "blep") {
    if (isUsagi) {
      // Usagi lém lỉnh (IMG_8297 trên trái): mắt mở sáng + miệng cười mỉm cong khóe!
      drawDefaultBrows();
      drawNaganoEye(lx, ey, 1.0, 1.0, false);
      drawNaganoEye(rx, ey, 1.0, 1.0, false);
      drawNaganoMouth("smirk");
    } else if (isMomo) {
      // Momonga dỗi hờn liếc mắt (IMG_8290 hàng 1 cột 2): mí mắt ngang nửa kín + miệng nhỏ xíu!
      drawDefaultBrows(0.2 * u);
      [lx, rx].forEach((ex) => {
        drawNaganoEye(ex, ey + 0.18 * u, 0.96, 0.85, false);
        ctx.fillStyle = meta.fur;
        ctx.fillRect(ex - eRx * 1.05, ey - eRy * 0.95, eRx * 2.1, eRy * 0.72);
        ctx.strokeStyle = ink;
        ctx.lineWidth = lwMain;
        ctx.beginPath();
        ctx.moveTo(ex - eRx * 0.95, ey - eRy * 0.22);
        ctx.lineTo(ex + eRx * 0.95, ey - eRy * 0.22);
        ctx.stroke();
      });
      drawNaganoMouth("w");
    } else {
      // Chiikawa / Hachiware nháy mắt 1 bên + cười mở cực xinh!
      drawDefaultBrows(-0.15 * u);
      ctx.lineWidth = lwMain;
      ctx.beginPath();
      ctx.moveTo(lx - eRx * 0.85, ey + eRy * 0.10);
      ctx.quadraticCurveTo(lx, ey - eRy * 0.34, lx + eRx * 0.85, ey + eRy * 0.10);
      ctx.stroke();
      drawNaganoEye(rx, ey, 1.0, 1.0, false);
      drawNaganoMouth("openSmile");
    }
  } else if (expr === "focusBlep") {
    // Hachiware tập trung / ngại ngùng đáng yêu (IMG_8293 góc dưới trái: má hồng sống mũi /// giữa 2 mắt!)
    drawDefaultBrows();
    drawNaganoEye(lx, ey, 1.0, 1.0, false);
    drawNaganoEye(rx, ey, 1.0, 1.0, false);
    drawNoseBlush();
    drawNaganoMouth("w");
  } else if (expr === "chew") {
    drawDefaultBrows();
    drawNaganoEye(lx, ey, 0.98, 0.98, false);
    drawNaganoEye(rx, ey, 0.98, 0.98, false);
    const chY = Math.sin(clk * 14) * 0.42 * u;
    drawNaganoMouth("w", chY);
  } else if (expr === "read") {
    drawDefaultBrows(0.25 * u);
    drawNaganoEye(lx, ey + 0.42 * u, 0.96, 0.92, false);
    drawNaganoEye(rx, ey + 0.42 * u, 0.96, 0.92, false);
    drawNaganoMouth("w", 0.20 * u);
  } else if (expr === "question") {
    drawDefaultBrows(-0.25 * u);
    drawNaganoEye(lx, ey, 1.0, 1.0, false);
    drawNaganoEye(rx, ey, 1.0, 1.0, false);
    drawNaganoMouth("w");
  } else if (expr === "usagiGrin") {
    // Usagi hét "Yaha! / Una!" (IMG_8297 trên phải & dưới trái): mắt tròn mở tỉnh bơ + miệng cười U hồng đặc trưng!
    drawDefaultBrows(-0.22 * u);
    drawNaganoEye(lx, ey, 1.02, 1.02, false);
    drawNaganoEye(rx, ey, 1.02, 1.02, false);
    drawNaganoMouth("openSmile");
  } else if (expr === "strain") {
    // Gồng kéo/đẩy: mắt nhắm căng gọn + miệng cắn môi nhăn chuẩn Nagano + giọt mồ hôi!
    drawNaganoFirmBrows(false);
    ctx.lineWidth = lwMain;
    ctx.beginPath();
    ctx.moveTo(lx - eRx * 0.72, ey - eRy * 0.48);
    ctx.lineTo(lx + eRx * 0.52, ey);
    ctx.lineTo(lx - eRx * 0.72, ey + eRy * 0.48);
    ctx.moveTo(rx + eRx * 0.72, ey - eRy * 0.48);
    ctx.lineTo(rx - eRx * 0.52, ey);
    ctx.lineTo(rx + eRx * 0.72, ey + eRy * 0.48);
    ctx.stroke();
    drawNaganoMouth("clenchW");
    const sx = sweatSide < 0 ? lx - eRx * 1.85 : rx + eRx * 1.85;
    const sy = ey - eRy * 1.2 + ((clk * 4.5) % 2.0) * u;
    ctx.fillStyle = tearFill;
    ctx.strokeStyle = ink;
    ctx.lineWidth = lwThin;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 1.4 * u);
    ctx.quadraticCurveTo(sx - 1.1 * u, sy + 0.5 * u, sx, sy + 1.2 * u);
    ctx.quadraticCurveTo(sx + 1.1 * u, sy + 0.5 * u, sx, sy - 1.4 * u);
    ctx.fill();
    ctx.stroke();
  } else if (expr === "tired") {
    // Mệt buồn ngủ / ngáp (mắt lim dim cong dịu + giọt nước mắt ngáp nhỏ ở khóe mắt + miệng ngáp 'o' — KHÔNG sọc trán anime!)
    drawNaganoWavyBrows(false);
    ctx.lineWidth = lwMain;
    [lx, rx].forEach((ex, idx) => {
      const s = idx === 0 ? -1 : 1;
      ctx.beginPath();
      ctx.moveTo(ex - eRx * 0.85, ey + 0.1 * u);
      ctx.quadraticCurveTo(ex, ey + eRy * 0.52, ex + eRx * 0.85, ey + 0.1 * u);
      ctx.stroke();
      if (yawnOpen > 0.35) {
        const tx = ex + s * eRx * 0.62;
        ctx.fillStyle = tearFill;
        ctx.lineWidth = lwThin;
        ctx.beginPath();
        ctx.moveTo(tx - 0.48 * u, ey + eRy * 0.25);
        ctx.quadraticCurveTo(tx, ey + eRy * 1.15, tx + 0.48 * u, ey + eRy * 0.25);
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
      ctx.moveTo(lx - eRx * 0.72, ey - eRy * 0.48);
      ctx.lineTo(lx + eRx * 0.52, ey);
      ctx.lineTo(lx - eRx * 0.72, ey + eRy * 0.48);
      ctx.moveTo(rx + eRx * 0.72, ey - eRy * 0.48);
      ctx.lineTo(rx - eRx * 0.52, ey);
      ctx.lineTo(rx + eRx * 0.72, ey + eRy * 0.48);
      ctx.stroke();
    } else {
      const spinA = clk * 12;
      [lx, rx].forEach((ex, idx) => {
        ctx.save();
        ctx.translate(ex, ey);
        ctx.rotate(idx === 0 ? spinA : -spinA);
        ctx.lineWidth = lwBrow;
        ctx.beginPath();
        const maxR = Math.min(eRx, eRy) * 0.88;
        for (let a = 0; a <= Math.PI * 3.0; a += 0.36) {
          const rr = 0.20 * u + (a / (Math.PI * 3.0)) * maxR;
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
    drawNaganoEye(lx, ey, 1.0, 1.0, false);
    drawNaganoEye(rx, ey, 1.0, 1.0, false);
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

// Dáng chạy y hệt Mèo Nori: 4 mấu chân ngắn tũn lăn tăn phía dưới đáy thân (vẽ phía sau sprite để gọn tròn, không dùng tay chạy lèo khèo!)
function drawChiikawaNoriRunFeet(ctx, fur, ink, lw, gait, moveMix, scW) {
  if (moveMix <= 0.04) return;
  const S = scW;
  const s1 = Math.sin(gait) * 2.2 * moveMix;
  const s2 = Math.sin(gait + Math.PI) * 2.2 * moveMix;
  const xs = [-8.4, -3.7, 3.7, 8.4];
  const ss = [s1, s2, s1, s2];
  const rw = 2.02 * S;
  const rh = 2.42 * S * Math.min(1, moveMix * 1.6);

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  // Pass 1: Viền nâu cacao liền mạch
  ctx.fillStyle = ink;
  ctx.strokeStyle = ink;
  ctx.lineWidth = lw * 2.15;
  for (let k = 0; k < 4; k++) {
    const px = (xs[k] + ss[k] * 0.58) * S;
    const py = (0.25 - Math.max(0, ss[k]) * 0.85) * S;
    ctx.beginPath();
    ctx.ellipse(px, py, rw, rh, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fill();
  }
  // Pass 2: Tô màu lông khớp sprite
  ctx.fillStyle = fur;
  for (let k = 0; k < 4; k++) {
    const px = (xs[k] + ss[k] * 0.58) * S;
    const py = (0.25 - Math.max(0, ss[k]) * 0.85) * S;
    ctx.beginPath();
    ctx.ellipse(px, py, rw, rh, 0, 0, Math.PI * 2);
    ctx.fill();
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
    // 1. Dáng chạy / kéo cửa lùi chân: 4 mấu chân ngắn tũn lăn tăn y hệt Nori phía sau thân!
    if (moveMix > 0.04) {
      drawChiikawaNoriRunFeet(ctx, fur, ink, lw, gait, moveMix, S);
    }
    // 2. Tay xa (tay sau) cho các hành động vươn sang bên -> vẽ sau thân để tạo chiều sâu tự nhiên, không bao giờ đứt nét!
    if (armMode === "type") {
      const rSlap = Number(opts.rightSlap) || 0;
      stub(14.8, -5.0, -0.05 + rSlap * 0.42, 2.35, r * 0.82, true);
    } else if (armMode === "pounce") {
      const side = opts.pounceSide || -1;
      const swat = Math.sin(clk * 28) * 0.25;
      stub(side * 15.2, -9.2, side > 0 ? (-0.65 + swat) : (Math.PI + 0.65 - swat), 2.3, r * 0.82, true);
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
  // Khi đang chạy nhanh (không phải kéo cửa/đánh máy): chỉ dùng 4 chân chạy kiểu Nori ở pass "back", 2 tay nhỏ xíu ôm gọn hai bên hoặc ẩn cho gọn tròn cute!
  if (moveMix > 0.18 && !armMode) {
    // Hai mấu tay bé xíu có 1 tẹo hơi nhún theo nhịp chạy giống trong phim Chiikawa!
    const armBob = Math.sin(gait) * 0.30;
    stub(-15.2, -6.2, Math.PI - 0.55 + armBob, 1.35, r * 0.78, false);
    stub(15.2, -6.2, 0.55 - armBob, 1.35, r * 0.78, false);
    return;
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
    // Momonga vồ quả đào: tay siêu ngắn giơ quào tới phía quả đào!
    const side = opts.pounceSide || -1;
    const swat = Math.sin(clk * 28) * 0.28;
    stub(side * 14.8, -6.4, side > 0 ? (-0.42 - swat) : (Math.PI + 0.42 + swat), 2.35, r * 0.84, false);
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

  if (armMode === "celebrate" || expr === "dance" || expr === "love") {
    // Giơ 2 mấu tay SIÊU NGẮN sang 2 bên vẫy ăn mừng / nhảy Pajama Parties chuẩn anime!
    const spd = expr === "dance" ? 12.8 : 15.0;
    const wv = Math.sin(clk * spd) * 0.34;
    stub(-15.5, -7.0, Math.PI + 0.48 + wv, 2.05, r * 0.84, false);
    stub(15.5, -7.0, -0.48 - wv, 2.05, r * 0.84, false);
    return;
  }

  if (expr === "read" && moveMix < 0.12) {
    // Chiikawa ôm quyển manga: 2 bàn tay bé xíu kẹp 2 mép sách!
    const nod = Math.sin(clk * 3.4) * 0.38;
    paw(-5.4, -2.4, -5.7, -3.8 + nod, r * 0.84);
    paw(5.4, -2.4, 5.7, -3.8 + nod, r * 0.84);
    return;
  }

  if (expr === "brave" && moveMix < 0.12) {
    // Chiikawa cầm chĩa hồng Sasumata bên phải bằng bàn tay ngắn xíu!
    const pump = Math.sin(clk * 11) * 0.16;
    paw(-3.8, -2.45, -3.55, -0.85);
    stub(15.4, -6.8, -0.22 + pump, 1.95, r * 0.84, false);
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
  const useBlank = expr !== "normal";
  const blankImg = CHIIKAWA_BLANK_IMGS[key];
  const origImg = CHIIKAWA_SPRITE_IMGS[key];
  const img = (useBlank && blankImg && blankImg.complete && blankImg.naturalWidth) ? blankImg : origImg;
  if (!img || !img.complete || !img.naturalWidth) return false;

  const targetBodyW = opts.targetBodyW ?? 34.5;
  const yOffset = opts.yOffset ?? 1.4;
  const flipX = Boolean(opts.flipX);
  const alpha = opts.alpha ?? 1;
  const sc = targetBodyW / meta.bodyW;
  const dw = meta.w * sc;
  const dh = meta.h * sc;
  const dx = -dw * meta.anchorX;
  const dy = -dh + yOffset;
  const scW = targetBodyW / 34.5;

  ctx.save();
  if (alpha < 1) ctx.globalAlpha = alpha;
  // 1. Pass "back": 4 chân chạy ngắn tũn kiểu Nori + tay xa phía sau thân
  drawChiikawaSpritePaws(ctx, key, meta, opts, scW, "back");
  // 2. Thân & khuôn mặt sprite gốc
  ctx.save();
  if (flipX) ctx.scale(-1, 1);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, dx, dy, dw, dh);
  if (useBlank && img === blankImg) {
    if (!drawChiikawaFaceDecal(ctx, key, expr, dx, dy, dw, dh, opts.clock ?? 0)) {
      drawChiikawaSpriteExpr(ctx, key, meta, dx, dy, dw, dh, opts);
    }
  }
  ctx.restore();
  // 3. Pass "front": đôi tay chữ U chuẩn IMG_8283 khi ngồi im hoặc tay ngắn siêu cute khi cử động!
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
    // Tai mèo tam giác 2 cạnh THẲNG, chỉ bo tròn rất nhẹ ở chóp (đúng 100% Hachiware trên phim, KHÔNG cong vẹo!)
    const bx1 = side * rx * 0.25;
    const by1 = -ry * 1.84;
    const tx = side * rx * (0.64 + d * 0.07);
    const ty = -ry * 2.40 + d * 2.0;
    const bx2 = side * rx * 0.88;
    const by2 = -ry * 1.44;
    const inX = bx1 + (tx - bx1) * 0.80;
    const inY = by1 + (ty - by1) * 0.80;
    const outX = bx2 + (tx - bx2) * 0.80;
    const outY = by2 + (ty - by2) * 0.80;
    ctx.beginPath();
    ctx.moveTo(bx1, by1);
    ctx.lineTo(inX, inY);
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
  if (typeof drawChiikawaSprite === "function" && drawChiikawaSprite(ctx, charId, { targetBodyW: charId === "usagi" ? 31.5 : 34.0, yOffset: 1.6, expr: charId === "usagi" ? "happyOpen" : (isPetting ? "pet" : "love"), clock })) {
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
  const showCap = Boolean(opts.nightCap || (typeof isLateNightHour === "function" && isLateNightHour()));

  const _sd = getChiikawaRoundDims(16.6, 9.7);
  const rx = _sd.rx;
  const ry = _sd.ry;
  const breath = Math.sin(clock * 2.4) * 0.06;
  const isMomonga = cid === "momonga";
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
  if (typeof drawChiikawaSprite === "function" && drawChiikawaSprite(ctx, cid, { targetBodyW: cid === "usagi" ? 31.5 : 34.0, yOffset: 1.8, expr: "sleep", clock })) {
    ctx.restore();
    // Vẽ chữ zZ nhỏ bay lên khi ngủ!
    const zCol = zColor || "#7F6760";
    ctx.fillStyle = zCol;
    for (let i = 0; i < 2; i++) {
      const zp = ((clock * 0.45) + i * 0.5) % 1;
      const zx = 11 + zp * 6.5;
      const zy = -20 - zp * 11;
      ctx.globalAlpha = Math.sin(zp * Math.PI) * 0.82;
      ctx.font = `700 ${(7.5 + zp * 3.5).toFixed(1)}px "Be Vietnam Pro", sans-serif`;
      ctx.fillText(i === 0 ? "z" : "Z", zx, zy);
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
    drawNoriWizardScarf(ctx, rx, ry, 0, outlineCol, clock, false);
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
  drawNoriWizardFaceGear(ctx, pal, clock);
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
    // Túi đeo chéo Pochette Chiikawa dốc ngược rỗng tuếch (>= 100% hạn mức!)
    const cp = getChiikawaPropPalette();
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(effScale, effScale);
    ctx.fillStyle = cp.pouch;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.roundRect(-6.8, -5.2, 13.6, 10.4, 3.6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath(); ctx.arc(0, 0, 1.8, 0, Math.PI * 2); ctx.fill();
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

      const baseGroundY = 44.6;
      const pushGroundY = 44.2;
      const pullGroundY = 43.2;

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
          chiikawaExpr: pm > 0.25 ? "pet" : (isStrainMode ? "strain" : "frugal"),
          chiikawaClock: budgetCat.clock,
          chiikawaSweatSide: isPullMode ? -1 : 1,
          lotrChar: budgetLotrChar,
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
          const wx = petX + Math.sin(petTilt) * 20.5;
          const wy = petY - Math.cos(petTilt) * 21.5 + pm * 2.1;
          drawLeatherWalletMini(ctx, wx, wy, petTilt * 0.95, propInk, 1.0, 1.0);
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
            x: cx,
            y: r < 0.5 ? 46.2 - 5.0 * richPileMix : r < 1.0 ? 46.2 - 1.6 * sparseBedMix : 46.2,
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
            chiikawaExpr: !isExitingBelly ? "pet" : (r < 0.5 ? "happy" : (isStrainMode ? "strain" : "frugal")),
            chiikawaClock: budgetCat.clock,
            lotrChar: budgetLotrChar,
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
          x: cx,
          y: (isChiikawaSurface() ? baseGroundY + 2.8 : baseGroundY) - bob,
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
          chiikawaExpr: "cry",
          chiikawaClock: budgetCat.clock,
          chiikawaArmMode: holdMix > 0.15 ? "shakeWallet" : "",
          lotrChar: budgetLotrChar,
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
        const idleWy = baseGroundY - 21.5;
        const leftWx = cx - 24.5;
        const leftWy = 30.8;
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
              if (d === 1) {
                ctx.save();
                ctx.globalAlpha = dAlpha;
                ctx.translate(dx, dy);
                ctx.rotate(dp * 1.4 - 0.5);
                ctx.fillStyle = "#FFFDF8";
                ctx.strokeStyle = propInk;
                ctx.lineWidth = 0.8;
                ctx.fillRect(-2.4, -3.2, 4.8, 6.4);
                ctx.strokeRect(-2.4, -3.2, 4.8, 6.4);
                ctx.restore();
              } else {
                ctx.save();
                ctx.globalAlpha = dAlpha;
                ctx.fillStyle = d % 2 === 0 ? "#F4C852" : "#C9D4E0";
                ctx.strokeStyle = propInk;
                ctx.lineWidth = 0.75;
                ctx.beginPath();
                ctx.arc(dx, dy, 1.7, 0, Math.PI * 2);
                ctx.fill(); ctx.stroke();
                ctx.restore();
              }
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
          y: 46.8,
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
          ? (baseGroundY + 2.8 - wakeHop * 0.45 - usagiDeadpanHop)
          : (groundY - usagiDeadpanHop);
        const usagiSmug = isChiikawaSurface() && usagiDeadpanHop < 0.8 && (budgetCat.clock % 6.2) >= 2.8 && (budgetCat.clock % 6.2) < 4.8;
        drawExactNoriBase(ctx, {
          chiikawaChar: budgetCkChar,
          chiikawaExpr: (() => {
            if (usagiDeadpanHop > 1.2 || budgetCat.hopTimer > 0.04) return "usagiGrin";
            const uSlot = Math.floor(budgetCat.clock / 3.2) % 7;
            if (uSlot === 1) return "happyOpen";
            if (uSlot === 2) return "crownSmug";
            if (uSlot === 3) return "smug";
            if (uSlot === 5) return "gasp";
            if (uSlot === 6) return "usagiGrin";
            return usagiSmug ? "crownSmug" : "normal";
          })(),
          chiikawaClock: budgetCat.clock,
          lotrChar: budgetLotrChar,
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
          chiikawaExpr: "strain",
          chiikawaClock: budgetCat.clock,
          chiikawaArmMode: "pull",
          chiikawaSweatSide: -1,
          lotrChar: budgetLotrChar,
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
          chiikawaExpr: "strain",
          chiikawaClock: budgetCat.clock,
          chiikawaArmMode: "push",
          chiikawaSweatSide: 1,
          lotrChar: budgetLotrChar,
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
        // >= 100%: Hachiware rầu rĩ thở dài + run nhẹ bên chiếc túi pochette rỗng!
        const brokeSigh = isChiikawaSurface() ? Math.sin(budgetCat.clock * 2.1) : 0;
        const brokeShiver = isChiikawaSurface() && (budgetCat.clock % 4.6) > 3.8 ? Math.sin(budgetCat.clock * 38) * 0.55 : 0;
        drawExactNoriBase(ctx, {
          chiikawaChar: budgetCkChar,
          chiikawaExpr: Math.floor(budgetCat.clock / 4.2) % 3 === 2 ? "shy" : "sweatNervous",
          chiikawaClock: budgetCat.clock,
          lotrChar: budgetLotrChar,
          x: cx + brokeShiver,
          y: groundY,
          squash: isChiikawaSurface() ? -0.04 + brokeSigh * 0.025 : 0,
          tilt: isChiikawaSurface() ? -0.04 + brokeSigh * 0.03 : 0,
          earDroop: 0.45,
          showShadow: false,
          showSaber: true,
          saberSide: -1,
          faceDraw: drawTearyBrokeFace,
        });
        if (isChiikawaSurface()) {
          drawLeatherWalletMini(ctx, Math.max(14, cx - 22), groundY - 4.2, -0.22 + brokeSigh * 0.06, propInk, 0.92, 1);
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
      if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(40 * dpr)) {
        canvas.width = Math.round(cw * dpr);
        canvas.height = Math.round(40 * dpr);
      }
      const ctx = canvas.getContext("2d");
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cw, 40);

      const cx = Math.max(42, Math.min(cw - 130, cw * 0.28));
      const groundY = 35.5;
      const isPet = hunterCat.isPetting;
      const isCeleb = !isPet && hunterCat.phase === "celebrate";
      const isNightSleepy = typeof isLateNightHour === "function" && isLateNightHour();
      const isTired = !isPet && !isCeleb && (hunterCat.phase === "tired" || isNightSleepy);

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

      // Lúc ngáp buồn ngủ (hoặc sau 23h) vẫn cố đánh máy tiếp (gõ chậm rãi uể oải hơn xíu)
      const tapCycle = hunterCat.clock * (isTired ? 11.5 : 22);
      const leftSlap = Math.sin(tapCycle) > 0 ? 1 : 0;
      const rightSlap = leftSlap ? 0 : 1;
      const yawnWave = hunterCat.phase === "tired"
        ? Math.max(0, Math.sin(hunterCat.timer * 2.2))
        : Math.max(0, Math.sin(hunterCat.clock * 1.15) - 0.35) / 0.65;
      const yawnOpen = isTired ? Math.pow(yawnWave, 0.75) : 0;
      const hachiDozePhase = isChiikawaSurface() && isTired ? (hunterCat.clock % 3.2) : 0;
      const hachiDozeDroop = hachiDozePhase < 2.2
        ? Math.pow(hachiDozePhase / 2.2, 1.8) * 0.24
        : hachiDozePhase < 2.45
        ? (1 - (hachiDozePhase - 2.2) / 0.25) * 0.24 - 0.06
        : 0;
      const hachiDozeJerk = isChiikawaSurface() && isTired && hachiDozePhase >= 2.2 && hachiDozePhase < 2.55
        ? Math.sin(((hachiDozePhase - 2.2) / 0.35) * Math.PI) * 2.4
        : 0;
      const hopY = isPet
        ? 0
        : isCeleb
        ? Math.pow(Math.abs(Math.sin(hunterCat.timer * 10.5)), 0.78) * (isChiikawaSurface() ? 4.4 : 5.5)
        : isTired
        ? -0.4 + yawnOpen * 0.8 + hachiDozeJerk
        : Math.pow(Math.abs(Math.sin(tapCycle * 0.5)), 0.85) * (isChiikawaSurface() ? 1.35 : 0.6);

      drawExactNoriBase(ctx, {
        chiikawaChar: "hachiware",
        chiikawaExpr: (() => {
          if (isPet) return "gentleSmile";
          if (isTired) return (hunterCat.phase === "tired" && hunterCat.timer < 1.8) ? "sweatNervous" : "tired";
          if (isCeleb) return Math.floor(hunterCat.clock) % 2 === 0 ? "bigLaugh" : "joyTongue";
          const hSlot = Math.floor(hunterCat.clock / 3.6) % 7;
          if (hSlot === 1) return "lickFocus";
          if (hSlot === 2) return "shy";
          if (hSlot === 3) return "openCheer";
          if (hSlot === 5) return "joyTongue";
          if (hSlot === 6) return "gentleSmile";
          return "normal";
        })(),
        chiikawaClock: hunterCat.clock,
        chiikawaArmMode: isPet ? "" : (isCeleb ? "celebrate" : "type"),
        chiikawaLeftSlap: leftSlap,
        chiikawaRightSlap: rightSlap,
        chiikawaYawn: yawnOpen,
        ry: isChiikawaSurface() ? 9.1 : 9.7,
        lotrChar: getLotrCharForSlot("hunter"),
        lotrPetting: isPet,
        x: cx,
        y: groundY - hopY,
        faceDir: isPet || isCeleb ? 0 : 0.65,
        skipHat: isPet,
        skipVisor: isPet,
        showSaber: isCeleb,
        saberSide: -1,
        saberSwing: Math.sin(hunterCat.timer * 18) * 0.32,
        squash: isPet ? -0.1 + Math.sin(hunterCat.clock * 3.0) * 0.022 : (isTired && isChiikawaSurface() && hunterCat.phase === "tired" && hunterCat.timer < 1.65) ? -0.22 : isTired ? (isChiikawaSurface() ? -hachiDozeDroop * 0.38 + hachiDozeJerk * 0.04 : yawnOpen * 0.08) : (isChiikawaSurface() ? (isCeleb ? Math.cos(hunterCat.timer * 21) * 0.06 : -Math.abs(Math.sin(tapCycle * 0.5)) * 0.032) : 0),
        earDroop: isPet ? 0.22 : (isTired && isChiikawaSurface() && hunterCat.phase === "tired" && hunterCat.timer < 1.65) ? 0.62 : isTired ? 0.28 + yawnOpen * 0.22 : 0,
        tilt: isPet ? Math.sin(hunterCat.clock * 6.8) * 0.055 : (isTired && isChiikawaSurface() && hunterCat.phase === "tired" && hunterCat.timer < 1.65) ? 0.26 : isTired ? (isChiikawaSurface() ? hachiDozeDroop : -0.05 * yawnOpen) : (isChiikawaSurface() ? (isCeleb ? Math.sin(hunterCat.timer * 10.5) * 0.12 : Math.sin(tapCycle * 0.5) * 0.035) : 0),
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
      const ly = groundY + 3.2;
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
      chiikawaExpr: "happy",
      chiikawaArmMode: "celebrate",
      chiikawaClock: clock,
      lotrChar: getLotrCharForSlot("modal"),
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
/* tusach-nori-v124 */
