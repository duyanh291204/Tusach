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

const CHIIKAWA_IDLE_EXPRS = ["happy", "love", "softSmile", "brightSmile", "sparkle", "dance", "brave", "read", "chew", "question", "blep", "bellyup"];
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
          triggerNoriExpression(isChiikawaSurface() ? (Math.random() < 0.5 ? "scared" : "pout") : "pout", 1.9, false);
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

  // 3. Dáng chạy mượt y hệt Nori (không nảy tưng tưng, không co giãn giật bước!)
  const moveBob = _isCkMain
    ? Math.abs(Math.sin(nori.gait)) * 0.55 * nori.moveMix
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
    faceDir: nori.faceDir * 0.65,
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
    bottomShade: "#F6E1E4", botC0: 0.42, botCurve: 0.0145,
    eyeLx: 0.344, eyeRx: 0.654, eyeY: 0.480, eyeRxN: 0.068, eyeRyN: 0.078,
    browY: 0.322, mouthX: 0.500, mouthY: 0.591, chinY: 0.665,
    src: "data:image/webp;base64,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",
    blankSrc: "data:image/webp;base64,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",
  },
  momonga: {
    w: 204, h: 158, bodyW: 160.0, anchorX: 0.4313,
    fur: "#FCFCFC",
    bottomShade: "#E1DFE9", botC0: 0.36, botCurve: 0.0172,
    eyeLx: 0.295, eyeRx: 0.571, eyeY: 0.562, eyeRxN: 0.076, eyeRyN: 0.084,
    browY: 0.478, mouthX: 0.432, mouthY: 0.654, chinY: 0.717,
    src: "data:image/webp;base64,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",
    blankSrc: "data:image/webp;base64,UklGRmYpAABXRUJQVlA4WAoAAAAQAAAAywAAnQAAQUxQSFoLAAABsIb/nyHL1e//r5qzG1urJ8tgFRvXVmw7a9yba9u2bWtj21mG66yNM1NV/9+Lg5nunqnXETEBKKc4L+jTeUXbFOfRt/eKTigqANA1/PjjThi3pwJw2h7EAZC9jjnxpJMO3QUA1EnbUwD+9M/eu3gnSa566Q83DQectAEHDHjrt59ZRZI7lj/x48tHAHDS3jxw6l3z2DNZYs/tP58AaOUUfuYLJGnJEnvu/MfkXQBtYwqM+GudtBCTkTRLIZD17w+Gr5Z4nPYomUIykrSUQiQ5/0eHoNa2PNz7N5Ixsf8WyWcmwFULn4kMif23GMlHToRIe/IYdy8ZjS1scNMJcNVRf8AvycgWpsDGRxSuHXmcv4nB2NrAlQeLVkbwfjaMrY3G/+0D1348ZpKRLQ+8FU4qortO7Q7GlgcuGAfXbjzex5hYYOAkuGo4vJ7GIgNXjYNrLx7TGYxFWtz6TtGKXJFCIQx85UBoO/E4l8FYbIPfhK+CSG0uUzGMvG8XJ+1DMWFLTCw42hxoFRzezMiiG/wRfNsQt9tzjCzarDEcWgGPH1sojA1eBtcuHL7IwOIjr4SvAPwipuJSWneQantQTAzRShD4kyoojqibFcfIH8O1i38zsoSJcxVSOoc3MrGMKY2HawcOJzCxHItrFfD4AEMpIud0tYk/MJTCuP6ASnylJGaNIdDqKQZtNysFzY6Gq8B3S0Kzh0eJVs5jEgNLwuMrILiPqSyN4aie4HHGkiS+rhLPloWpfhJc1RSj6rSSRE6BL5tg15dKE/gl+Kp5XMfIkgZ+XEqnGJJY1sQnVarm8DuGskT+Ea5sMuBzVhpa9zHQaon4eUxlSbZirGi5BHtto5Um8jy4aikGddPKQuNJcOXymGqBpQ38OHy1HE6isbTR3u9K5vCmhllpIv8BVy2PKxnKk/iUk6ZE+y3N6c2MLNG90KpdUSaznaNFexN13jtBsyLOe6fSh+K5MiUurEEqdmOZGPgteECcd+iza+zY0WPGTpw44cjRowd3oU/nnQAOrw2J5TVuPaBy00pltm24djkA0GGnX/nZXzzx7Is72M9tLz71xI8/c9VphzoAUO/9IyzXtupNLxUj/whgj1Nm/3r+Vha4fdFvpp22F4CbGFmq7QdW7oZyMXLmBX9fzp4phpBSsv5YSimEmNhz1f9ueOMmszIlLtutcleXjEaSFkIyFmgpBGP5Ix9FxT3OYywXU4zGUloMZmW7C65aisNJK1cbD/xh1QT7rGXKBZsGXy0o7mfMBOOpcBXz+KKFPDCu3gPSlDgViJTG4a1MeRD5DygAOOd6U3UouWDfjbRMuEo8AAUAcd57AIe84zP/efDecaIlgcOvGHLAbMuBEEDw+jmfE/QceuqpT7Ln++HLcypjDgT+Cg7i5WPk+t13f8vnPvu5dSRTasS7BjqvJYHqAxYzIHUfDYcaPs8Ytz79KnuaJdLSg2cBcCVxeBMzIHHVriI1TGLDSDKFEIy9Gu2u6wYBUgo4/Jux48UdZ4oH3rQ5JZLJ2O9Ecvm5gFNVKUxlzM5oHS5wDjx2/fhcJrY0JvKOQ9DTuYLgMIONzhb59BFdGPU0aWy1Ba4++fCJxwkgBcHhbwydLMUtEyEH38u6scBEkjbv128FpBjV3Z9i6FwWeD4wbCUjizX2/h3VYqAYuYahUyVyEvb+4AJGljF289UBIsXA4agXGKwjJdZvxsFPkMYypvSnWw6HoGjFfnPYkY1LzoCbw3piKY1bB0JRvANmrUrWcRIXHwS5lA2WNfKPA50UB3GYwdhpLK45C117L7NUGgb+EK4EitGrzDoNU3j6YExiZIkj3wBXmLiuZ5jYeY1P7v+UlSrYd+ALq+GHDOzEic9Fltq46kCRgjwmMbIzG0tuxpOcL0bxzh3JOhRTyRjtyxAtwuGdTMZcTlu+sSu0daJ7vGSROf34GGjLnJy8IzKnG5y/l2rL8C/mFev8GVyLHM5lZF5bbAxDa0UHvmQps0h+vEUOtzAyt1dtemNrVA7aZCmzAj94EFrr8RkGZnayr8K3RGSvdWb59RZxLfG4kZHZld6A1khtgaXsirwUvhUOb2NibluqnwnXmv9YyK7EJbuKtEBlVLdZdjHyIvh+iaqqq+EDDMyx/4rrS72iVx0+31KGGdfvAelFFMAx/77oyGOmuJODMcviUXC9AOPf/59X2HPuWssyRr4HHoDIPr+KJM1ozHZLJ8ABcPgNjUwkacnyzLhuT0gv32P3Hbf3ku3d6S4oAAgGXvLmW7dnnZHnw/UABP+hMd8t2u8vh6BXh4vYyLnE7wKCXkV2W2qJ+W72c/UevXvcwMB8T2mFQNG7qH/AYr5Znf9Xhz4dxtKY55ZiIP82yklfHmcxZVrPHV/zEPTt8BeGTOt+5j/vGwUo+ql4gjHHjDxNADhB/+7Ls8TFXfBe0W/R3Rcy5Vjkg1A0q26fTbn2R7imgNdtSJZnt+8r2oTs9ctuGnPc+MIgNINfMDHPjY1hLeiuZ1rkMwMUzf6OuR75MKSpIdPm0rLMuG5fSDPA+xkyLQ6DNlPz12RbfWhzHtdmW+PQlliuhZZcw1xrDG1OZNBapjyLw5qDw60p5Fjikt0gTXmZzHqORT4GQdOie86nZZhx2SBoU1Cc+q+tGRb5l91EmoPDWY2UX4k3QtG8yqEbLeaX7Ty6JR7fZmR2Jz4tguZFZDG3PMuUWYFfgG8BFJc+/8UFtMxK6US4VgDQ4WbM68SFNUFrnQy43WJeBX4CvkXwuIAhq8y2DYW2Clp7mCGnAn8Lh5Y7GbeFMZ8sbTtatHVwOHkLUzZFzoWgSI9TttAyyeLmq0QLgcfRi1PKo8jboSi4Cz9kMMugZK8O81KU4l5GMoaUO4HvhkPBilHdKawKJC1vAn8Eh6JF9/gz/7XHjL9+7llazkQ+N9BJYRDUXjcCAMbGZPkSuWwoFCUVcV3usxazJXL70XAopTgBIDJwPVOmRG59MzxKrfqG7mhZEvjysfAoucMMNjLEIp8cDIeyS01+zZAdgfzBbnAov8rucxnzIhnXXwIoqqgYvJgxHywm8jdHwwmq6XDkcoYOlULqn8VA8tl3Ag6VdThiGUNHSiQthNQzhhBJ1v93uUIVFfYYuYihAwW+8pWF7Pf2+95/BABFtR0OeZTBOowF3ncIuk59708fXfzKK4sf/Nkn3jUEgDpB1RUDfk7GjhLJH3p49PTeefQUr2iHCszazGgdwyK7JwMKcd6jp3jvBO1SBBNvJ4N1BIvkvSdCBL2LiKC9ioNMXkFGa3sWycU3KhzaugJDv7eNjNbWUiQ3fX5/QNHmxQFjv7eVTNHalMVErvvuEYATtH9RYMLXlpKM0dqOxUjy5Y8NB5ygM6oCQ669YzvJFJK1DYshkdz850sGAaronKpA7ejZt68jSQsxmVXKUoyBPdfdOnM8AKforOIA6LB3f/2p7ew1JjMrm/VMMbHXNXd//t3DHSAq6LyiCgADDn/3h//2+GaLjXojpmS9FmZ9phTqjcjuZXf/dOqZg9FTFZ1axDn0rI0+Y8bX//XIy1t3dNcbIaZkBaeUYqO+c/u2DQvu+vGsi8YdgF6diqCzi6oTALVBp599/Qe/8vN/3jd32ZYdO3Z21+uNEGKMqe8YQ2jU6907d2zfuvHlJ277/bc/dvOFbxy+KwBRpyLIRBFVV+saMPCQsae945Kbb/nMN3/6x3/f+dBT819a+uraDZs2b968cf2alUtemPv4fXP+9qvvfeFDk68463XHjtyv5p1zqiLIThERdb7WNWDgvsOOPO6MN7/7/EuvvuHmqdNnzpw5c/rUSTdcc/mFZ73tdSdPHD1oz1rNe6cqIoKMlV7VOe9rtVpXk7Varea9c05VekUmS9HoiFZQOCDmHQAA0GEAnQEqzACeAD4pEIdCoaEKlGMcDAFCWMA0uYy3R9fe3b4fm+Wr/Z+SzsN6l8uDoHzk/679hPcX5gX6+dKb90vUP+1nrD+kb+0eoN/ev8X1ovoL+Xf+5fw3fu96UGYU9wH9M/Hr9tvYH8V+f/sX5I/1b/ub+n/Xfkd7r/x37T/d/7r+3P9v/cX5P/1Xhb8N/6X7YPkF/C/4//b/7X+zP5d8lvsn+m/4XqC+tfzn/Jf3T9wP7D6S/9p6H/XL/a/bh9gH8k/nH+X/vH7m/3r/6f/T4qP8B4sPlP+c9wH+Vf1D/Qf4H9zv819LP8//wP8d/m/+p/nvb1+af2//e/47/Ff+v/G/YH/Hf5v/kf7R/jv+p/gP///3vun9l/7K+yR+qP6TomQ1AWdSub0GrTgeImP0Lmj+EMdn8uuGnP6VKQSgTGPdl2n8nxcfqkaw3zmcEnTE3Xqq9VYAfaNwObkQaGNzYwv+zahLZwXMAT1osMyp++vmM+qF7zGiUa71v2WM9lXNo3jSRif7X+m+6a4GiXRKvwvwC2jKl5ONo6WfLvC9TIkyLQuaa7ejx4yX7XzW4DarzNHCQx5QmUfn+Q+pZQaeFgxBOi5yLm7RjPis1mTg68cSGLYkv+W77k3l1gc0feyqCnqLZFtXINp4IkBvJal+//DRBKH2LEiQwQozlnabasL4f1Mrpy8mvtwAWjB0cJ3MhsEldcttPG1p73ikIVwgfxBeHZbdk7taJl24MMnBRLg2SO5vRoLIGGR9RheUCh7S3u0zPq3eQYQ2BdOBZyN7HcuT5ZbWJ/3ddibzo/B1IV8ANMQDqqCaO58cz+aNd44zdDp9clcqF3T3Bs91C+06sEPJgfQQiELxQpcwPJ5DHWgPOAEPUn6EX1A6CBWUqAid7Qc1wy/+zz8UYro1829/wVkhh7nhxwa6d3IhYlGQoASVGhYvavVD71j/8njgrkimd58EO7L5byGTnbfAJhnpP/cOcH51ikXSzVOmavrlrtOtczMTkuF2CJtP/Abzi1OnqcfQDTZvNMMUthW/xF1Kb6sz6AAA/v9gJd2UDN5GxAyNzQtKs1yPl3AvAdr2/+4BUbVVhPXtGus2u7g2jPMJTsbvkLjllOwFJZ9A858zaaTwHKn/+gPKXEUohCRgoVbiGkcMKT86IaKYQSUfmshJyzB2kP4pJXcDE1Fj5iC5y/F9Rn7m7FtjTSvaEUveGsRU6V+JZ+kvIbR6b5sHnqY2uqSz8CMwNojbw/cDd4fVdD+8XdqMc4Roalzb5j4jkmuwQ3NGArty62YjUT3ZP9F2s0nnkaMKVBfapCBngj4gRwxhgjphovGyy3YW6S5A7Za0zgFvTgcTzppfPqFjOs43I4BSqwoO6qvPFzPZcOxDYxEiBihF8SinHjX3njznCvG0B/F/4uC3svOe7PgESZ2O3axWlEPgNaxM0oMBhKQeywbUXE6L7dV/CT7DPki6W63QqkSzQexIy5rOM/zusf/33jMJeBBxpL0thYlnc/7Vwvv1WS1zwbYlzJyQ/6PHnx5fW4slI6q9ur4CtyzVR8SQyFQnDVRpiDcvpFEXWxofoTrlffREpqVPHzqLlMmI/sbJfG89+stowNPcab1639vxyL0269KcB9ySmzTPjcOVwOugktzWlJCA6l4IWilbv0h29dYnJwDWKX+/RZurqYRPaHEkheOfbSNsTTC9swKY0YT8khEEtTjt4wwRkBQnytI5A2rCUadNkWDNd0fV9IAihLVHk+OM/i5swzRfkLZAwWky8cr/azXwh9wWYbvFS4LqMukwpulMP1/jkKCx3LcKBb+lEKIStLuhHUOCwGikIVbDZGRCuIaiDBI7/+9k/KL0skFabW9q5blaFD/U9BL5ob30KlmpQK3ln2Qpn6u1J14obLjN5M4QlCMx7YzVSb4Q6Zg41dweXF4j0dUQZzvP/GV9AJW1GfqdQCqy7tlmyjyuxFTK6Qbk9l832E6Mr2X8PBWGUrY77BgFRSY0WLxBNjek1a+gVKHHTX1VAzEcGw3qrRaf44pxKqPjuDLue/rmWGOgu+qVb/rV2za05ZoKfdVYBdAp6nGhVnE5LjUHdUyqYb7UnKmG5rSHF5EUb5/+zwuFn03rb/bk5KXjaUDJeW0PYc+YZG6AcyBaO5KpSAJbwCW/pjFy0PrfQGcIpo1f5HCw48+TSNlA4lHckxwiKn0lGpueAWDkaipT2Np433jTPNDv4Xowhzpe8bIjZM89/a4Tz/NkOJpvfXna3nxzFU/jfIu7+GQOMuDiXHOSN5y3A4cq0S4u/XZA+Br5aLEhiDWBqw9RqPat5X217YVE+wi9s6MKBIuvy5TCIh+3WA8KcCjDWt6c6rWy9fKvy3AlokYQtV3Cclt7CI8ED8zs1c30mgpLko9/xxjzDr3iPmqQ6IaK0JWAcwDC/XxWjLzpZpTn03U1U996gi7MSmD4iRHs9jbhIcHDHgAf9Y7kV4sBOw5YEw5Xb79PTH57x6caXPB0kdrwYyK/IdN5S+tiBJKPvICUQyT4uLT2we1NNP3dIMtslvKSkanKOdHH249EpNeDq75JgEqI2y5N/R7yb50CHk7Egqpo/NEVoqKweBk+AjOHsKOvTdJD4mfO8aNc/uCcyKjXuUZBu85l/ZAn9I/9qkP+OXqFcdOslSMnEKVB7smBq4mAU9f9vTWx7QM2RkwpTlVRoNAfc949BmbMjgFAdP715+NQVu1RWQp0qSxco2jTQ3TcE7pULOGUceE6FsRxhDonIH8KSV32jFJQMvhrNwYyNHWjuMnCF9fQyr5k5/vVm3G4PSXb3OSynbTP32ng0bY6jkUB0oB/3FfJnIt5+hpJ/XEOJ6Po9eiSJ9YSAGmqPu4o41cWUEy7qokjxWqVEFFq/3tC9lCCfQI1YeE47QKgcHkOJK+pja4KTVMDsFD/z8OvSRRbZZd6YcrPnW7S/ItdwfyUm9m9cUjmO54Gk5grzO4iQ5wW8ytip5S/6qyFFKQD5/gZu4OZyEIzGfAvoanvzj/Q1/QbikxH75Qxf1mfiLvVpYRY9sAgfAe7HlFlsyp5NxWssiJ+i4CVskYgICf0Pj8j02Si5hRigjp+NP/hGRRbOM0TrmwrHuRMS5+vYYU6MMJ9gFUdEG5qAl4dexT/BOv4+t8fDDmpMLJrDndWhBNnq/MA2Rlsyngy1bwy+DbborcR1uC+p170UseqoMOdpI6zwfT00Rvmu/qd6L2uR9ZpHgEvWgOVv2a/rsRc4PwpPrrUpnl6jv/4tZPqk2/o6BT/ekmcbmzyumCpLM6nvdfN+NnQI0djEhG1CZfLuHsszUQvWmcVrvPjFdt2AmTD6HeCJJfbVgIKWKf1hcpsz8/To9BQ5ZrSJ674FJF3zRpkJJgjREjqzb40BRJjTJz3tBQT0lGp0k/vbCtD1xnAWor9Gay9ytZi69JxSNWGbJFF7j8uZmuDWhY0YGPo5IWsOkA9tUUp2P9PgNi+OuOgMtf7fESkagIenVJJL/3QgRzpcggX7Zq2Cku1Z9yx3jpqcQ7kFgrMKWcrZ3+Pq549X3rHFUwIA1ceV8mbAivJ/WHi/PuUCVtgFp/iYZivgSf6hZMWCxRavV3fS1pzxprDVJr53NUnmyZCslY+xSwDbLs8vgSdDpJzFWluZDIa7uYI0XiAQgVaLb/T535WcBuNkIW+LhW/2F/eVFRzM9rRScbgRvmAZhs2v2w/ODm5F0X7JRiylt0zJPPQKgEx8rAbOA4jIe37M+6KSE3ansMGEojGeDZKPdmpSHSQBKBC24+Lm1ahqQ8f/impbeD/l8vHs8JQXnLMZEZvVLRn5L6vh97fYufOcRksFAxpYPAuCn8dgK1XkXqoVhzwCflPcEkHt+KQ82NkEXVY0h9nEGOZFZ5qGtygz+rBIrkB9GY5db9U/+Yl4W46JfUmF+29RWEOHZgSUUePTZeIfJ6eoG2hlqRSdDFVVrmLbhrm3U7LMueQSwR63NDCH5x0+EfS7qgeO/xoqNlmnFwdnJSFjdvY0sYl6wX1gZZQ+rU9rYCMfYIOXkZKMZxOaDATPjmBeYkuYtGd9GB6TEdfjz/YmlHBN80tesiO7us2dIE6FId9gkgtAcZLVm47cL8oIDPkI9G9xvLH5QhxQWOYMwHfJTfa4jFN6OynfruOlQQ52Lm8JPcQOYiLYkFCJl4JaDkidYlrOE4FPXbHC8fML+mdkaiucaR0V5bZ5Pp+xWjJSDrI9zIwH61RpeoaooQAv02j+FYcEGuAi4T94qXVjtD8ab0CYmvdK94RXyR6Krw0gQeStQzGjLU50F7i6BQOc+yJh3KdLn7yF+lKGbilI529NRWt0nz2TbYbRDY82EaiC6TDimEoL9vKkhpRQZlK8yvjXnfI2wsEDTkMENNF+5y2s2yFoEO7+c9/iWon70j8n4wrpcDzbpTQCUE6bUPrtLYNOz4HwGPkkduCuFjw/hMddUkVwvRu7MRJFrxR3uhZuN85eN3oUGgyXGhbbsGvnRg+aGjEJ1eoDyRAav+tzfZp92dXNaEgZcMORQ88mXhRcCpdugSBD4L7P5KgZOtGD6/RbqZmSyi9LRk1ZtYyK1nMdlY1hKf2SefRHJUySVCv2mUK1GmIKUhsrpEfsa5jxbZ5YX6x3ZeNczam8OMRjD9D4Bu5qPs5rUKHBnJVePz9IXIwA0ufYEx8AxCctduKzk3j7FIaGIb1PmVxf+5wbkMiCIMkd+JKVszJohBl3DOwZ72cWbCfS+M0CD2AgRwfDJ/Hxul70TjqMF8GHDvrf/BRS9of5T/N3k0ioofeKss0I1xgztGE75e3w36NERXKJ50RwfMoeGsMZ1BjsiIidzn3vxgazaAKZ7a6Azx+vBBFIHvD6L2uUdRZFDap//eKEnz59WzekfbqodD8SDzA41KzQ0YILVu0UJuKQ/wiZ6v4PHm+NmVvD8AFRUBaBPc4DyTKCPdi9yHuhM/K/nRxP1Tq1/EKBviRLQH2lGKdT5SZowYT/mP0LVcw1PgmEbVchcnjnKX+hyrch6dvbtOMFfZnPutT9KA3WayO57SgSJ1Ag/KyaIvlMbozqaE5xHF2gP9Q1O/i18/w1SySiKrBljb8MstoH5Aa9B/BGhsoVav7Gy6CE/nXenE+TMP4epJgX72QoCiv6ueKStooTzrnBUjUX9NiauKcu3MZ8qZlpCVi3xTz8zDEr7CGMcJyU9OS4PBrHGlaLhclI81/2Ib0nRWBqgGu9AQaj52kqKtu52TDFgrr5PI8f3CKce3TN9wEOnZ+VEUdhvQZ0jx0besRFUYGiew3lUrpsYSfMP9ptmLYL17lIwNOk822F7Y6BeBjd9/Lb+XGvCM7v4DboYAF76E/C238FtBUpi8sthZktnaso27tAVbiDJ25TzP/D2WYryHms1U5fiytkjSNd3sUV2W1An+rB2vSCaXYCvr0udnzAInLBJQ6m5i9NvBlO5Q7hXS8g6o3yb8Y181G15XRuVen5QxRBceeGVVAL3n7x+EzTvs+LED6qJcIBuKoVn3j20Y7N+vWaEvD3O3vx7Z5p9yMSSwpFdJahqMggdcIJh58zJoH2pdoj1/7dkUo0Jr7y6eJtgN8c1VQ/ToN1fbmwdwuT3mJePKYGJ7YFcsO6EGG7JzJ+WYsgexsw/sOa/TX+WD+eID783IV/Ze/6/y5K02Fgxlef+PELuIeVRqp95hwbdna+clbHC7EMldB9abixuron3nj01zbKSy5NVt58RVb3NS0RF1sBJw8WWzuTKZKZpt/By8OfBChN3+TW0o64gVn+lUSSzIcnsyzHO/RiEvchW2Ewcl8tlq0i2jDseirO6JLAzAVqwR6jE8c0vrglpLh6vAe23y6dmtOu+IxDbFuVp3kk/zEIwFS0kXllbEPKdfcCSBezNNE7EK7Xmibp7dzB1/4J2BvGBRmUHIdaOrzXJTWS2nIT7zBcIcNBnuFTm8QXuOALaWbuvgAQX8RgFg8lQEV/dm/oEXrBH2eNW5CAeov8zcKq0jc6OqveNhUUJ+3QioMbMmww7rZpvDWQjHVOdQuNkeGtMzz0OJYmQnof+2ZqRPnw3tq9kEP4Bq4+JRpxytcpk5ZGbqOR3b0zhoH809Eiyiyd2Mpa0KoA9VMRvIjNHL3+i9oHJl5G2SKPw3Ju2oCmMjpETtHA1TG1OujgWsPh4EXNRXlI7MpzHGYeVx+Rn+cKuaOsY50kN+0MpeTkgO3u/RRfu5GaOe8sPQaG0HHS2aMFPFLXJdAdXZobpyrx6JSS4ifnY7WhpGaCP8QUUMcJIAX5ntkgY5dxqmywBeMWCX7P03wdR1La6/Rrqti55efDRsHq5NNAuxtVvrGrfDRp1e4eob3wuNKbkO/xecg1/+DL9YbvP1T3HtSP5upldhjYCJQXl1LXLKzq6Yt6Y20Nb1IjNQF5PReMyPV2ISjD6aAYmUPmioUGHb1iLtPkFK9mp1c+28+VPapOwi3X/kMdjSiD55QgTCQCItHVSSUdGi+hnpfFdK3XVXF0FoKY51fQCqQZy8ep5Vp3z0hlupGROH09iuukXJr2Lmi8WMdVYl9ebLXs9O5JpBOfDWM/Gqq+mNQ9FsYfx9OmfFztvMJcUXw8d9GN17mybyh4GUYkmENeRV0bLBeMJBNqpcJLne7dS41cyM9GcZDvhPbG/AO8Gn3VuLnYse10TnRbH5aob51WYxX+r0zuMWmw+SI/raEwl+wX7zHLb8XwZNNmUlPcZfhpR22wE1QFncl5Jf/0Nj6A/1bcxJghp4lNo3CQNphbQvcamlYM1KEk05x7DACSC6WADEYJyMwzvWlBMYDLWDOJUXKL/XUtUPE5xzdIwIKyeLqKydqVrj6972MaOkMrMm2JEfGKEnkUo7J/z8LX9MiPsmiwaGODPyq4XySTEHgVdgiTnlfM8mUqjkbgkC93tq6alBVTPczkiXjei4C+QJQ1sHkL7g45kzQrMVt7vZngSFvsvpZLedl1LSTavOgX+UaWKNj3X1q3LahsYST46PkVcLEN/YF/cIBek3dD3SQbYM6wgn5/8NT0peWL4u8YX5u2/to1+aGJpxM2HWNs6STxAUoQ4rERLABrM+vGytaRjaBHxPJiJrrHuoQtLzYa0+L6LbnIJoL7IpVafzbhTQTi6/cOdpTpdbEYzP+UUNOS4Bg0LPLuoiCl2LpJLv6vhuVAyousBiDv2uuW52qLH6OTRV5jG46wP6zwWPs62wIBNe64TXJNkAzKRP+sYnhwhjf/iXw4yRr3/veF+HddQUVnNaHwKdYdQ3REnxyvPkE+uoJ+jB82ADUtmCnCmh8/qm9/cozhxMdfv2EJn9YA2kVZvaDkCDrILsfWTiuSqEOxLOEL8V7DyEM2tSC2FTvJsIx75ayKsCJZFfNKPn0/4JMcpLVKKl0y1ZRADnH8Wh29o7R9WVyTji4rA2DWvjRUvbouEN8VbDf7htlf3gZsI8oO2//R/nWx5r5zMl8KMxESYPzQHfZ6v1eXwQTaLe3E0HGGU3V67vRvLlaUBXCshALsCW7YiSMRdFCVOPsyjl/SN+eJsS1sEAb23tK8n7r6hv5W7Sa4s9DLCqprN6fQN/FwvbEz2arGxgc/dyRRDRFtYHDiVgcjHWPjF7zMLXmmoaWjXCpGlNJbKFe5SEi3TCmoVwE2kFmXokFRa2HPNwsF9PXoJuXr2lVBNmp8TjNZbhW/W4WEnDphsf1LKPmNH7dH5++lRWtqKdnh/w6lAW4Mv50324SeZ6D/hn0gHrgTP6gwokM59ga7yi9svFi2b0vr+uv8E4c3sBqZxwlFZJv6ZniMlGLseS6v1DeGMPOeWOIht5EjbBP8TT0p5WRP0yzO/aBUPUgMVXE+53sNPCQxoLwvsjV58ztr8wYTgIzA1twVlbjEJZQyecbejYuc/vcjauiTv4iU8M8Jj1fqjtzgKPDllEGZCvB31OrscqK6p8EKuCKLMJduVLhHdUSSRAzhEQ/JxdpkOIBH1nLrKgi8un4ocKsKGu5JNnoDtKtLqbPCzmkEEMZKhVkYu5RAMZ7+L0G6pWsPhNmt/sbTzLniPLirhZDbONCbSyRUBssWB5mrPuo+/GkDEABopaiNX3u5pmqbJS7n7gUQNfnDNo88LDI7Vqj7m0SraytaQAdtjG/cwZE2feLR2i8pI3Y4pW5DnCw/2vgJwdAXf2WA2KToo5HhTrVohc2hkfTlzcOoWTjWOybA1CNK/MQJrrLE8crIpUg2MnqkcuE6N+c4ne5IDd27ENiorBrt+1hCBQHuVK8tBM4sZ8jqA23eR1HaFj/Y4QU7V79H9E7O64yxTg0n1KiQ6etN/rnryvpHMwfNxqJUnd3jYAORlsXOTH1UiFMJqju+cbZz2kdc2jMu0tafaq7IvGMV4iA5xFGEJ8P/zhh7Q6THuzRd0A4BFuuI4za2MrA2p0IFu+b1VqK4BdqCVh9I1Gu6NZM2HofOp0hpcMP5nCtKSbEy9zfwEPOETwLP0LPFOv29yV04kgU845UVIn9H/XJFKlBkDa3zxZ0/45/p6no8qsJOFQm/5bcQzS69aVse3Xb8oVO1APnfx9s2MTOhAT1XzT9mj1lIVL0p9g7W+M6jAztNznyt+pSC4k6defVVmNRNMfPsdCiQSSMp/tDvekXPW4FnEND94TFdp7QJLQV+rNsPgBoac8/cMhMOpsxGGn6zRu4oATBB4XNEs/j+G1wm5HO+fsZiK5wtomATdwixIxNWfbv25KlphmW1qPkILwIGyyUFKkUeVeCRQjK5JU2TrsZYl9KNyq5+GTM6iySi3VkKrx59UBvdqfIZixXD7NPQqlXCCbtj3RkwV9OtUGopPs9GVvKhfTx6dR0nQJqzw44gXDfROudjC0K9CsqiQ5HGKTiiH6Nb/dv4TtJVwfucR62I+7APo7qWtg1g7oZBOlWHvcnNl6/4gQNFennBPX58VT13vUPqwHDVr+CB3Jrd/LN9MoNqdWklG1XezKD9fgpxj0SPp0mG5TiP9U5Mhuz7F17QrVKLRR75v1J8lNc7Nin9NYpulqOCQbw7I0dyim266VXT4rDcznynQA2vbq26L7xEsiTJcYFEoMdtiWXy0duB053OMn2GK1/ElCUA/NQaAZDeSQQaoGQFIVdOYA7grSd2sTc3SSwRFbalLmX7GBKtBCJ6AQJOnah//enU57p3IBwkO8j9j1q/28cxDZq8SdDhVnRA1/wR8PzVvbLrJllhyuOvW/eTL+TC/JlUrnDiL4SEMp/lvqOwCa0Zysl/V/nU9OS30yODjQW//p1pCWOq0qUO4tRqkIG/QML4SsR9z/qT0GMPyuN/ixVSDbXKptq3hGfDl2ji3MjBuSAnyEW89lDC5Bt4LZE/iXi0BOBae+jzr/fJj2ax7IvXf4OclZK3kwP5aMgsBSG0yJsFqt3F7BhXJHd+1IBLCQdqNV7ks5qtutlhSO+s81PqoInNzuSkvuRwAAy38qKEbqSuVLJnu8Av3Qg9vBguhAWL/MgBk5czTV4H27I+3GTZunRvxDW1tFzKWTS7uxmDsStG2ImHtloUO5nwmrtTKX22wWgj9rF4MMP4BJW6np9q+CIeusCFRjJsPRtLfRB3e4kBWW1JON4Ioq3u6VZo+UeVEtC3H/OlLYRkax6h/bK3S7Gj3y3t0sDeupznValdlhf81zvgLSRP1GuURB8My5Pgl0w9z8Cs1J/2kwv7vktYKFe+KGJEPkAHQoKPuQ2roFElcyuqwNXCb3Ot77Kl6CQqibUj2G2s1ww/zJDl/aElCjCT75f53dvcRaNBnG5JGima6JYD08rHbaXQaCIej00M1cKnZRlbDV4fBovLeki1+BgXJf+j25wqRtq3NZqxlOryLgvs8J090WVl2fOs3VBjCfkHbNB3Z//7o16ameztqqIY0gE/PPhZ3vdjGBRxUZeSiojTXPg5h7KUK936rBqBBNBCDPPPWeOamlESqED02/vU7+tqzauAAis0cCwDjrKJ1+Lc+d8flqb2jiPSHwNyDcmB8tDmrqOHMh4o5ipp7fvWpMkByxOfuja8G2KaDxf/P7V19LKPEvPGVAuwGFH++hHyfCi/dOfKmKoeoUsuy3+umU0nrjrFwbZW5Zq6vy1BFfNsNZQcojgqsLm5j5pxBwdHZm3hTzfX688O8b1yHcOnF09hT2Gw61303QRvLBJ0ZOMha56N9W9IAxxEEZEQAADQIAAAA==",
  },
  usagi: {
    w: 164, h: 185, bodyW: 160.0, anchorX: 0.5,
    fur: "#FCEECB",
    bottomShade: "#FAD8AB", botC0: 0.32, botCurve: 0.0135,
    eyeLx: 0.351, eyeRx: 0.647, eyeY: 0.610, eyeRxN: 0.048, eyeRyN: 0.044,
    browY: 0.430, mouthX: 0.498, mouthY: 0.700, chinY: 0.752,
    src: "data:image/webp;base64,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",
    blankSrc: "data:image/webp;base64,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",
  },
  hachiware: {
    w: 164, h: 145, bodyW: 160.0, anchorX: 0.5,
    fur: "#FDFDFD",
    bottomShade: "#DCE8EF", botC0: 0.24, botCurve: 0.0145,
    eyeLx: 0.344, eyeRx: 0.654, eyeY: 0.516, eyeRxN: 0.068, eyeRyN: 0.074,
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

const CHIIKAWA_FACE_DECALS = {
  ck_normal: { w: 78, h: 54, oxN: 0.2577, oyN: 0.2889, wN: 0.4785, hN: 0.4, src: "data:image/webp;base64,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" },
  hw_normal: { w: 80, h: 58, oxN: 0.2561, oyN: 0.3103, wN: 0.4878, hN: 0.4, src: "data:image/webp;base64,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" },
  us_normal: { w: 74, h: 42, oxN: 0.2744, oyN: 0.5568, wN: 0.4512, hN: 0.227, src: "data:image/webp;base64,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" },
  mm_normal: { w: 89, h: 45, oxN: 0.2157, oyN: 0.4494, wN: 0.4363, hN: 0.2848, src: "data:image/webp;base64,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" },
  hw_sleepCap: { w: 110, h: 77, oxN: 0.285, oyN: -0.1604, wN: 0.43, hN: 0.3404, src: "data:image/webp;base64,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" },
  mm_sleepCap: { w: 58, h: 38, oxN: 0.375, oyN: -0.0138, wN: 0.3, hN: 0.2538, src: "data:image/webp;base64,UklGRqAEAABXRUJQVlA4WAoAAAAQAAAAOQAAJQAAQUxQSFsAAAABcOS2jSTp/59Wz1JdTlJ1j4gJ4My+b+V+G6M9jDewsMraGqsrrM85x5Yhm0Y8nwHn2HnHG9n8lXdx6J2cJOsBrn4nwSSYBEyiCfFJkGJFbQhEabhH80m/C44JAFZQOCAeBAAAUBQAnQEqOgAmAD4xFIhDIiEhGAlcrCADBLKAXz3qQxjbY1e3V56V1gHfg6KPz4fzfp85F/bd6e4j/M/8dbZfeXqLf0j9RPc+/lv99+TPq4+V/977gf8d/oP+e/sP7xfCr1Gf6oMf44a7Lm7/Lm3azyX9TQHbWoWi/yz05fvRnjV5b1m1s2OC+tu8bs7IT7Wcht7KX6crNZ/EEvvbFKFsQwtDDgP/N/XEz9gAAP7/6UJY//bYDqD75H9uIy8dGiJQh0rVg/ZursfnLquNO/7EM9n0r7EY4XyjmAXKq6ujkb7exd1q/395K8n9Src4tjZ7cNMqhN634akPT6+WLG+kOOsK7V/SHxyqE7ndiJMs3h5tZ67aGqI9Bmq7DIcXenZ/fBfjhL5ZkGSOxoLHnVOmDjGNmjE2Ewvw9RRhSIymYb/m380xHL68BEhhgExFf3EkFNW+N5eYmz4td0eKt6RS8IWmENXmMPpj3NHSyn7QLCFZgNImBZy8JlujkVPrBZNijFJ/xzhSvdV5eC28se4Q9Xzl5GLNlbO5OcbAi+n7aASRvY5S074flrG/IzbOykC8fqIK/+pwcyJPu6YhkTa/9LVxnTVOwo+xVMEROPIwSuvcBbFDcGgiWPYs0FJVb5WDQ/P0iTBTVtKWoO+Z1fpmkqeHVQopoCLOfDwr/nRR/n3dwlKOixQOrvOD7vZF8xqXn+Xpqi5KvCDDqBSHXiqXZLj//4tHLFTbpNl2UiDG0kIH//OJviFW8nlISf3ybtl2zwKjBIJtyQrJZBCNZHLFMaGIsOtUQyxXrrSpZTwv3zIDdYaGnlivgL8CGG63G2dhCmLeSddkpy1JIS22p5oWZMKxyCl9n5+Uk8/3wuZyOxueG0gUIsttuKc9jFyJc5cdr9O/4d7WzkcSxC86jfLDOs9un6GAmA5biF18r/8jSAq1e91kQ9/ieiQm/dBWsfNXKU8RwqdHbw7Qyo23HC+lu2K7TLuDDH+FUG6jh6fkgFKrMstbB0Y502bKo5I3rCoRCOoK3M+efP6e/taNCIjRpWgNRFnZiK6tdDwinM/9ohC3D+SHIJfOhs8+LIZad8ge6aQUXu3k2u8hOd/NBfv/vkMvu8mT8btlfNqfqhjZ0gt7wkErcMoIhF1UdUdJ3m6okfha6V1JQ9I3w3VKTw6+mCTTba+cWn5Hq6JI8V7DwWwP/oPUprEv5p+8VtWQ3Ep8SzNtZcaDVkFfzH3SbHuyhKNbHJRlhzdsWDorG5m9XXqFJRi3Q0mB+K/Id7bjpGYRcOuZCM6F5KI/VudLjzP/f9gkTNVpFAKiH1/kh0U9NBRgw/6rKJxPFcO8N0cWumAg4YhCVOh2Mp22nVszk92/9Mrt64YgMXfttWBrPr+g4urgig//eWMhgtOOexAAAA==" },
  ck_cry: { w: 152, h: 82, oxN: 0.0839, oyN: 0.2623, wN: 0.8442, hN: 0.5475, src: "data:image/webp;base64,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" },
  ck_teary: { w: 113, h: 82, oxN: 0.2806, oyN: 0.3153, wN: 0.4474, hN: 0.392, src: "data:image/webp;base64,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" },
  ck_scared: { w: 113, h: 87, oxN: 0.2593, oyN: 0.265, wN: 0.4536, hN: 0.4216, src: "data:image/webp;base64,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" },
  ck_waterfall: { w: 121, h: 124, oxN: 0.3252, oyN: 0.3345, wN: 0.3623, hN: 0.4479, src: "data:image/webp;base64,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" },
  ck_grimace: { w: 106, h: 66, oxN: 0.2845, oyN: 0.3368, wN: 0.4196, hN: 0.3155, src: "data:image/webp;base64,UklGRo4NAABXRUJQVlA4WAoAAAAQAAAAaQAAQQAAQUxQSHIDAAABf+OgjSRHuqrqC5/4E34QEZGH3x8ISgggEIHIv7jREmgBRhERsiAEUWkwXNum7dnSLdDatr1t2zxpq5hR2LJlq6hsvafklWFn77333nuP9/8fAwTwwcp5RP8ngJ90A1w+tTEMWkuy1666bYfa349TeGigjnmtdCUwAK7uZW8+rXi/DCNk4H0v1w6uRmizBEnLQY1F967aP2UAlJx63SY9coCqpUb61osq188o/DIZF12GPzze7yA994AkQruK/kz2GwMIkKMy4EAIEUB3aiM3t/rsHHMqSScCFMRmywm2ujjhIEk+JG0GGfZNVlmLAy5LaxDyTpJJM2jZgl38Wu16+kiSRa7Si+fPnn/79uVTWx8Yh8E64Fs+UvBhaLCqwGR9FOvL+3INipxdT4Li78Mgsx5DxUMd1VPKI2S/qpSHiT6TRMeyU9o4JT7QyWd5FZQ6RsnJuEbpTwTV6VTkwxcDQd1SyLKTS4NMae+ZkO2rTGS6WuYi4zzESHln1YyEvk9WuVqRR3c0vM+jMxr08zllxEhhJPQw6mexkQtW+LevmNRFNtgULb9+tajIdJzChh0e2G3wkYxNOAi/eTCocqottHac1entwBLJyNvk6EMunNn3P8DNRORuceU0XLh2hpXH/LqUZCq3Dume3DgN3DiDBPA5DhjPy330Icni/qcngVs35ej7eMzFZbak0r6Fs4J7R5U8VYemyA6QkGGZyvpzKoUeJK4mcd0zIglh8/MRzwclTKXp0pNulxYFbCRQ4HCMMEwvyK0MXJvf4WVQb9ZA/qxAkpD0i8ROIGAAUyODXRDA9adiB8D9lmYDywtZwLmWiQuAJOHooYY7HVoIbuiApIAmQQEUUeDjagjw4OLyWDr3e9j7uHfSFxIued5F3Tk997cz7SO6pzDFyU2AZ64N/50za2MOfYdBTFdZKAEOXI54A3944I1q+jF4Ck81VEBDp0OH7moy/yGC7+3BskPhkW5oXMGf8Z+Tuzfd5N2gc1hXvpSdqqrkx/BQyP0B/GNDlSzYYuZy261dZGmG6cL5O57r/5LlMc/tPlxIc4DKgpmNU9fvwX/kWB6RpAp3c1vbbPNIeuRg/ufS5plL5CrdLqmhGqidLm7hjFvBX3P7swnsO5SShL8nMZpLaVA35xwd9oz2BnD0EwD69KDXUo22rQlWUDgg9gkAAFAuAJ0BKmoAQgA+MRSIQyIhCk2bRhABglnAM0EOZT0oHmegLuYDXbeHnitNe3lv/BYJn/K/wz8CP6x+Lv7SeY35v+3fkV+6u+aX4f4z8wvYfvP9/eoF+Nfx//Eeb29a3Se8+gF6j/Of89+af+E8oD0Q+unsAfy/+c/7T0m/vfgmfRP8r7AH8w/sX+z/un44fSD+7/8T/LfmZ7MvyX+6/7n/Bf4D9nfsC/jX87/139x/yv/y/zHzZexn9gPY2/XE+IMI58fMhNH+Rogjqc8uWne4JNHv6N9LhnkZruN/y4PgXPO0tj2q8e++IzHsLgZEBKaoX0sInE1Omc8t9C1GRXrsplZyYo/EvTCP8xDugtHRDlf6TTRKYEVqDL6HeFue4ioPsSLlFtAlQRPbwTno7Nqn+Z097Nn8PIr6WcWLvdjqggvmIwHLc+BSp84/BEOdSWpC12PisVwMfc5oEapv4aP1BLrgFlFapr+1tP5vBPz1ZixGNks4NC9BvQAA/v5iStO4SVSHEpOLXcjUns5rM9/bRxxOj32ySyIqj5KNiuWN9QW4wgilg0j0rEeLvirVk1077ImImW4L7kzmA+rp16+ng4SbIBcfuKJMyVPKlZ2Fw5yXaGlbri9QduX/TFwDseKKeugDaCghJtxaIiHiFT+zoc0ZtlF6hx9PO+V7AeBRou053aV6zMnmTG2Nf7qV04PeX2/+rPIAls/tkycJ2ls81zkxVyH1KOuU2qrnQ/OXGqwexoZLdCM2hoy1hIizFAEPjMx9QuwN6Dwl/Qe3dnaOqkTKBh+NfwE8rBIOO05jqDrEPRiPAoehyh0kSkMNOyfRb5l1r2u3u+MvdW0htYWUcZnkVpU4dhw3sliMbXKuS9qxGWNiRhJ5SCkJsnPCOB3oz8j4z1KhvOZeHWbkMBClaKIgSBD5UljPQvfHXsirmxK6EDPg8GhorgWMhsb5D4wuDyRTTM2wz9VA32IgBeCZn/BoUNZnDqkJE0HHpdSakXDUWk9S4MSURzQeJZl0/yH2+z1fSYh/wGo7hIBd0i95egYjXqon//QeFllNxLXtaltRmE4idxj62BypRCZdhtYiQD76+TfID3d9njlxR+nYkVLjf/5lBMNqvYOqA9gfBFaRg5uShxRf4n56Bhg0LI/ZMCXpvGC40gGhD5B11JzgKthZGUfFkYGyc4I3BHBXcPa9wWu2bPLHiuWT4Y/BLCcTAjkdIz4MJ2ooHS7xUia8LkRAl+Liyx/SCIEa6faxCMLHRiIb0fxqd+Nli8ZFxYmFd6/vB1GCpH22YzYbXITkCjSMs4ibtnZiYaqzusSsatNgbpAMoO9QlZQRGC+lSCdLaYq3xVsEdym5p5tXFHYCiYeVkw6YIH9PB7vAuMGdaAK51rifR37YApisuqGZbXsEE+H/ViomjpYi1vwqGaSI4omdbNEcf6+yaalDxaFw/dGt4JfqRpWNxOLbwFaS3Us3UW4EXIDOJedczsAl65oVJqU0thquvZWZMFgWpPiCDZrClAljU3iLyLtGpqAVGzFgfHOeNeMLqatdXGmpaM3qIAc6jx3F27C2caOeHT7hyiCypFpLe0WXMtZSEExjMJD3Ryo91PEMivw2hypayKvU8/2nP4YD+JUgmPbm1HXm1QYSGKCapsn066p0Ap4ePVToH+oes3ESD2Ti4AGW5uUc683boRD0//eP/G9Reoo/ggpIqUIVSYfG4MSFTuIKBPP9d7ZkriNEbcWLQm8ExyCOHwf28+bBfSfT7uWiylDwrqeOZ8M9cLOQU35geCmnmzjt4hHTttjCQWzp3vp7wiEq0lwFDnzvWLzvvRAnVP7vT0YViMEHlwcvSIUVUeIcDgwCFtzxK1ywkpBTpH8B/oxQX0W+FdeiDkZnlGo3VcJFUctiBWjCOxRrSRYlbniLWpB3gPlR25tHhst3Pac+lPNwIcDPulKL9HBpvdJt8rn0vZQ/NbnzDr6vwHWXnFtcM7gHQ0RNL8G8j4DqPvAsQC24c/orcm7EBVznRv/7PnKh10YhNjWXd/d6k/+iPEbgHQPZOyVvJeltPRUH+hFIk3L7VGOOI4j+DSAcLo4IjCuC1kqEO4b7eTBv/y+FcxYxK0xeXpgTXA3iJf5oFyY5s9/9MdAvXQlktEzKSYBMQF0BuNkrC63A+ZN2BKavUYTxt08IjwqrqiK8i/9VfiWx2PjcsFXj0cNSQXFFf8TLkxtwpyz1mAKzxTAX3unBLXSrRUh47mVMLVtw5+PJGWJFzqtPc9r+QdENQ7o7xY+xd2hVsE0sVtjWYoep0P/0yyNCLhCS4MQFJoyXRptfp+Sf7ODIEJzWH/ZdGZJZ8wichRT32UOj/Fde9vyij2Zzex1GGT56Hoc2ouhFUxaQqp6ayIj8uVSRh/d+tqmQqOlDnFN8WV5o1GNJN+uj8P8xAX4HdmIChYHkXWy1ECTDoj/fT13dZkXJTQM8LiSwp4INHnwMhvj0uVsk1nc34Z/IsMvi/0OloJgS2JPAX8hb1NPWLugSxRzCjy8s9gJibiAmJiV4tlrYL2cS9v6pR3tB+1FSbXQ/YN8LRyCOrjHLXchkOGtMgdJaYqG5h+0NFm4OhYhdXKydbbFWO7oPPv7ILQv60Y6L4p+PWbIeAUFQFtBbDJ4z6JJUWrCWwBUaf1eHPpb4TikuDplvTYihsFHFqNva34Deo1nJLjMPRHAoqd6+KmwcEtXB4/p/6Vgfoah7zEz1KZf5gJWj5/+uAzj37fuwdzNBMtNjfIGbXza+SCQKPlgHlAZAqCckXS04937yghd+ukXLxrd6rVozEWWF9H5ziSrFoavZvAJpmfcNdf6yuoeE9bu1YncXa5ihEDHqfeyBil3ZY7jerYjCX2POgg293fab5rwTWW+mdZn0bGFG1FcWEPGNet8Am7uwmJGJ/nBGcoKwXNx6/E/FGP93n0O9LgJva6otNEMgLH+4Kpl07QEA/Z6nkKbIWcfiuH9W6ENC0xdMkdffGGdeBry1vPd0JJ8oppky9vETxvLsMeM9ugsBHQzio3kclHIhd+yOa1LSkFALmuH0VGRU4Ocm8eXaJcKyOYMAMN24TgXauUjFeI6UUb+OnvBHIfRXdjfV1Q6VO8o81lPeoNF+0nS44+r9u90iB9l0alquJT3TdhowHahTwq6n+1Z51w7+/Y/zUygYpsQrGOYSJULXsL9t9DzjH/2IIihWN5cjnpRq1yAz4yW42CuIzkJsbrE6QDZ6yxOR0p4X+vrA3WYoYPeOI6rC8Z+dhtpUA5USCAysxGIy0hmv2dKOghP/NmY+YIO1UC2He19/DYSMovgfpKP+/8H/nHb/9m/9A3XQcB6qybRAAPjOYYPEAPP57naR+Yh83/96d//+HxiAGZXilAqK2fFr4l9VDigAAA==" },
  ck_brave: { w: 110, h: 74, oxN: 0.2766, oyN: 0.3344, wN: 0.4355, hN: 0.3537, src: "data:image/webp;base64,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" },
  ck_happy: { w: 106, h: 79, oxN: 0.2561, oyN: 0.3136, wN: 0.4557, hN: 0.4101, src: "data:image/webp;base64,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" },
  ck_softSmile: { w: 107, h: 72, oxN: 0.2607, oyN: 0.3156, wN: 0.4423, hN: 0.3593, src: "data:image/webp;base64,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" },
  ck_pet: { w: 118, h: 85, oxN: 0.2816, oyN: 0.328, wN: 0.4249, hN: 0.3696, src: "data:image/webp;base64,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" },
  ck_brightSmile: { w: 124, h: 101, oxN: 0.2643, oyN: 0.2815, wN: 0.4572, hN: 0.4498, src: "data:image/webp;base64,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" },
  ck_love: { w: 124, h: 112, oxN: 0.2631, oyN: 0.3216, wN: 0.4462, hN: 0.4857, src: "data:image/webp;base64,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" },
  hw_sleepyPajama: { w: 118, h: 122, oxN: 0.3027, oyN: 0.3585, wN: 0.3861, hN: 0.4515, src: "data:image/webp;base64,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" },
  hw_gentleSmile: { w: 124, h: 96, oxN: 0.293, oyN: 0.3762, wN: 0.394, hN: 0.3447, src: "data:image/webp;base64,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" },
  hw_bigLaugh: { w: 124, h: 105, oxN: 0.3165, oyN: 0.447, wN: 0.3639, hN: 0.348, src: "data:image/webp;base64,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" },
  hw_shy: { w: 124, h: 103, oxN: 0.2949, oyN: 0.3388, wN: 0.3963, hN: 0.3741, src: "data:image/webp;base64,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" },
  hw_openCheer: { w: 124, h: 109, oxN: 0.2192, oyN: 0.3111, wN: 0.4741, hN: 0.4732, src: "data:image/webp;base64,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" },
  hw_lickFocus: { w: 102, h: 69, oxN: 0.2868, oyN: 0.3706, wN: 0.4306, hN: 0.3294, src: "data:image/webp;base64,UklGRkoKAABXRUJQVlA4WAoAAAAQAAAAZQAARAAAQUxQSJYCAAABb+KgbSRJ2lSyz0E4/lCHRETk9Ye1bchghSgmFeuwitfO88OyrdCOJUK6tu1J5LxtyVLKjkApswaz7u5Wd3nP/4ACyZdvMv0d0f8JwLw247lQ8+NJPSNVqmmLJPNZaEhqai2aTF1DkieKBj8tckNXvUs7V4QxOqhql/ZmDd2VIdmool0i+hbmYLm5UkQjW9mVi2lzR06sJG4geQpkJKMH4HEeJBk4Dw6A3+TP6B3BLJOcvQSJsTKRzyQBkMzk0nzj4GAtRR4mwx17/7SFX0XyMybYn0D+F3ubIkD9me47Xrgk9xF0i86VWE7vwiv0CX3/CE0p2KjapuAdEr/BH4kHVUcSJPxvKKppSuHSp6BspaiROvB5EvqoaCBFj5TSig7EaJwglus5l4OKTM9E7lpFq2dfjiou9Ezl/qp432WQmFBGjm5TqacukpehoKSS2rWyB9o//Mr2ZqANY6HMQtVBP5J0KJQsy9wklkENXPFS5LtD/iC17zSl8OcdS578kTkguRJ6GisgQ9VwPaP0kgvEvoRBCdeU4iOnRQxXfRrAwARyH4gkAF7D+02O3hJIMIvb5LfGoawNkABY8IihKSC6GJ35TwALMzUZo1VC3r6ajRTf2Fk34QCShOpB0tPSsQ3Xatv5wI/LVk33jy9C7ZE8DbVyf2J6VmgbAPRdDvWJJAIbkuxJOgDQ+yYUyecsEJwmclRwDA1pFwZWihu/96GA25EK7nZ9tAzoX4XDYrCfFr+vAShotwIfjILwZUfgCmGHOpBfhlpHJIs6zDuofKkByHFv/ZuiNDs/nT7hLaI9AOrs4mkfUR479CdR6hy4xTv7QfLnYRO7nL1f5wSZxgwZ2sPPHYxa96a1HbXMQkXyLGr96QD/nVZQOCCOBwAAcCYAnQEqZgBFAD4xGIlEIiGI7QKkEAGCWcGKZu0ASI8T08X89mr0c7crnafSn/kd9S3nnyZs0M/nX4PeCf9Z/E39bu249BeyPpZ1gOZL7Gfg/y+5OeAF6h/zXm2eydq/WT0AvU351/mfA91Au4voj/n/++8oDwBu8/YA/kv9j/5X9s9z79+/5P9683f5T/bv+h/d/gC/kf8//139t9qX2FfsB7GH6pMEqD79hXOOe/LCisWyVPJACLGXbfxGX7B4344WHU1w7yJiguCEHwgSpZSCGfUwZjVqiUXlxbAY8ZiCCY7DQ/vjN5/7WBsMszf3D6rNcUgdGfPKNYvBVYapO/60zEsm7Xk6NdpK8YpBvtfMjdWJ0aTanltwfaFq14WKKPZjziiv5KtpfD9TSEB26MldmY0fT2QNC9U3AAD+/vhqwRL/hpT3rq8DkUPhuE3hFHiIbyn3Pbn8DkAk523JqaCnFVT/9j/df/mQuy22H1oh9eGO/RG//PvCHnv363tDYIumhoXVDnPePOMDp4WI22+nEkx2IMYW9nGcWUJnvG01nxOtdphEsx81+RytDgieHWK2QK0MzaDO4NMIqcN44TRZ8Pfqu+NrnMDkdLhIOk9brL1FbNvHRcFFMUDIZ3Lgcgz833nGnPq/44wmeb9EIVn9LHzSUmNPo4Z/wBbCfD/Z/LCkcZVrtNTbcLlTOaIlXwAVzCooRI8fRgmJ6WGyhXpZBs//B2VnBFlFli8N+JP3+qvGUva8QLFe61isCLMyX0/EyQVaD50HNH04kVFcm0zxchn+axLSo6s0g3wQ+ySzZiBrMovetclPNpb1Mn4amceF0J8DtX/upFgEF8RapvXItG0g646+p+Q7WuGc5i5Qhe1v1sSj05mjr3ZC2uBXfkNWfJcAdn3BO/MUvXlfMeKVbFLlVKjVTnHyMD9B/OfvbCKuj+bs8SMecUG/kyj/FNKe6SS9Ryyn7nBlbuekM7UyFQr4QaYqFZa+iR5TQiwrviX4Xpy5hsSOPGhhDMVftwpnZ+8aC0lnt3MRLPsFpQbD0hFsHZdxXyC7lL+rbqSEQXcGbu5aTv6jrlIP2IDs3Pyvq4O+bD7w7dRz/H75sRlJigFjq0gJrqxRcObII0OOtcjz5msZq6sL1jWIaV3CYHh4a8IVRrC9kZOfAN/4aeS0UWOaSClHIcubXqrKg/35Z44tDOltKGUWzGCYXDwKk2FNbjzBu0omjKRAgAfb4/KkQ+AhM1iW6wwdBZfm/NnqOJvUoh1ikQ9levuYL4NnYOLJgKc+wOcq6Pv9jzIcK4CspUsqel0WnyybwcVA5LQjtne55y4D4fRs+FNQ8k+X9nk2ABgQmUivq/+xlqJ6gS+JCGxYQwOJt495DM8VpL9z8xYrG6tdScIofMiwgnaagA69Wr3tYl72+0zBmDkHM7Hp5aJrVd/YiMcPSAjrzcqb7ufGIOpjqz//OYo2/eiqHzF0IFLLeeiIL7rwJz1EOUoez0hSoWW/smPil3eWfvBAXieYI4/8tEIMANaMfepVu0DJ30cNvnf0rqUy5NY7esWv1i7l+tZl6l+cHM8BuwR06u1POBFjLPfy+X5bisYa6chqPSc6GG2Ds/ti0d/3FXZX2nMNy1vHRxfKKhRpRjSnpPTosMskhAn+0Mw+icgHggLJOO/f/lgpy0ue+trG6a4aUcCNlfmjTvsEO/bXwb4JYt8wtVY+KrXbs5biKhVYGvLPIL+ejBfFZIoKIZFQlzSnGgtStI0SxVviqTej08SmE7spkTU32u9NYdrja/uUFcVGLb01O7+yd+/UguFuOfvPtQ34r5wbidySQ13BFrfUoVxn35pjoNvUT5gD9qT3wJlVAgW5wsSd9V8LYnRPlzi/51BqAqRjvb3S/OmTDP/7IChH3Af4mXnrw+ujs29f4pr/6+UkSkOXAAalIJtv0NB8A8W+c5Ubr2Aze74dgbyIlKZD9zTrIUuJf2gT1+JroBm/felacbA0whIpbkOaimz84wj857gWz9IeXMuV3dVvTLy/OCBvXiEko9//S87lf8Mn8B/cWybgBdgBk6TEmo1NaWGrN/gqGnhzrpfvojO/+F48gzIXToMY/+VGCVSzs5iLd+je8g2K9wGvlz1bAW2947ETBgZJRWa8AZhXgpPgMKZsLtn5FkxPocOheeR+oe/7QjHHvbimhGtDpfhqp51oXJ1h+oVdEc7BOx/sDgbjLAyZTXxnsSQfbW7RgXnZHUT9iiy1Ehk1YtyYRog0wotQxBfY1VpqXvKGcUeWbmEMv6ZtfWT4fykpV3mRVseSmdSsGvJkPv5sDe1QyN6dZS6sTfIQZUHeWRMb1FkZ1+GRpS6UPqUl7Bb4Otlx8XONnBesO9Is9OLG2QVO6GTSIO6VWmWOSm5gVzOp5dBGA7LThIvrHMhe5bsX9j3hxXB8JeV2e7drST/SHRQazFa2rLWBHAYptgLH6hGPMn/TbtdX/74gMZs5Ov/f/0LT/swvvf89fBDLkd9XI6GqAWisEdy3aMTqiQmoW3jysxvmIg5BzbvhuBJzlGd4pyVdXw5s5eH8gF3/cEMFaHAAAAA=" },
  hw_sweatNervous: { w: 124, h: 83, oxN: 0.2788, oyN: 0.3442, wN: 0.4499, hN: 0.3392, src: "data:image/webp;base64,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" },
  hw_joyTongue: { w: 107, h: 75, oxN: 0.291, oyN: 0.3691, wN: 0.4504, hN: 0.357, src: "data:image/webp;base64,UklGRswLAABXRUJQVlA4WAoAAAAQAAAAagAASgAAQUxQSM4DAAABoERt2/FIev6UbbbNsW3btm3btrGzbdt220ZVuzv1/9+9SDr/l7eS4SYiJkB/sQO1S73zhEoe+nTarvlh84tHAXV54UiANxpVmAd6f0fInN2VFzdcBlQoP9bs8MNXpxYW5AepXv+TDPJEY7s2O2bVLbpN/Xqq7qORx2j968r3bQqytP7D746F+Tzf0tq31d5Oj8G7o3/9GqbCUm5pVFE2jvwBICQJ8166xtrwJOBwQBeE4L4YJinws9G9Haw8AljTVs1NOMCRYQi/biuvRf1nEjNi9jW1lo7EYxRBh5cNFhHGAJYNM7QuuHhAxGo+rsThMTzCTOVzODy/skq86tBLyGtmRuA/6lgn1hmEeHTQbiPQmTh/nK4gs1Um43zAqLVtqBdZgC8U84gIz517G9FrZNFxdIyjcZ7oZ2QNkllg0fAY1Xi/wUjhcrI5UzFbp3tyTDGiB7LCKjGOwfmBm61smJXPVZBZYgF+HU8rsKFR/hy3Ke59nmBXGS19Jhs7xNrE16IhVipP8Ue0ayzN8OJ4RnZf8uVY3D/ezh/iYjm4zUygQ4n8wCvy2A7OxYDDZTdYf0wXzkNywX2bKogV6JYOCDPqWv7OGoakIU/iMeJLJeT3DACHS8coGW/60AMcJM8F2uhz0jrgo+OqrUkPQRTjo/PLfElFmxx87iw6FjH5ulVkP6Fhr0AIDgeETNtfGSfURyovXllq494auZO6a+mRLy5jHqmL6Ty9NjMJSU2ZBOr27cN737Tpz6dsf/ChBYq57S2hpBHFGeTEQKllilnyNoDUnDAWZEsKFDuhO5c4x/cyXnTSratmz2MggEklxhp+hAcGGqstky5heXTfJgpsrTsKeMxYSx/1JAJZrz2NyNGRsFW0WUJjebJKBUaG9CpLIyUBtrKlHVfXLewoq3vw/mUruQdY8WC5rVVOUrnMFrwL7KwgZV9Se6UbOLTMhK5vk+EniHhCaXfvAMfL26f8wZgtAhMnHGVpCxx8klL4SDICmHLy3qUbJSPOlcnBd1rSZIBpr5/8FOkjYD44frKhkwZZ2uwlXETGzoGDL2+tsLHR7paK9wJwmaT/qkqJwETJTgWGtEEHXt+W2fZSS3sSeaGXGdNV03E+HOcZaq2rsNLwB367rh1qR71Xs7IVkRfHXjKcqB9YZKMwiecTLEllMnq/F8estW2Z3dQLfN2ak/SLjy7OVW6+wINjcWWO6gPOxYBPi3OUXphLzGT4/CpK5CgNhwiXAb8rl+89HsARpvx4bu+cphGXzAQcdNyzkXJ/0x43HLrlrUcoHwbq9lZQOCDYBwAA0CYAnQEqawBLAD4xFohDIiEhFXoFZCADBLKAakJrNwu2tuM1IPFttf2l8wD1qvSX5M3WwegB0qf7meol/Tc0A67/5r+NP7e+tviA8me1P7X74DmR+yX4Thf9R3qBemv8l+XHrZvhMOXqBepvyX/D/m3/jvOD1KcDf8p/0fqB3g30T+u+wB/J/5j/vf7b+Xf0jfw//Q+4j2d/k/9z/4n+T+AL+O/zj/W/2//Gf+7/MfMB6/f169iv9a2j/NIsm6fcA5kuPNASK9I9MqBXFU0tHMwYN7YaTGkZgU9Evcq6pB64fkE9rzFzho041qYn72+ABlOAvvNpDQjbKO/qk1kj4M8rKflo+HXo3Ookzrh3efNl9uSIWTbCHjKOnJPciTF+ONQ9E87wz+F2dEtOnXckea2Qx7bus+AzSwM7LZqn6AD+/2AYlvMJ0UPhXocFoiKN0HRRA4rGUCzNf6Qv5/nyneRFAtdFO9aBRwiAnaodANb5tTbJbFX5iSnUDmYsi2Qzz+2DhvdDgvJmXvlBK+PAoXcq+8F6AdK/qUpg7MZflhGBn4woaN714Gv+ZZPFjrunUnwhY9RMDnq4Ehs2EcLkf+084fFiULBak4lWBwpQDvky437yegOndD/M+8orQYIliKSCdWoDNf+ZiT15V7rcFkXML32zjaP53w1stJiwc4IDIMGG4kyZl9Lh2QcjY/mbWgGIvIDXeZc4hl9/+1vkS71av8NaPbezztvxmJj4WfywKT0lM2tluQWow9+1cE+tGrl36kfJq8r+7CmF8CyIyXww4VmkOqtfO30PTk5+fABEJ3aLO9Zb43kccyuJaQcToiPxLFdy1J3xkWvV805zeLbxivkDXjidcVBms+gwezCVcO+OfNnKxekDq/NA7dk0UaM/uYqi07zM/NxSNXulLM1AdU6H7UmTqB5KEukS9wLWnJl/QllxV6iFqqoXuK4YCMbDGsdc3KvS/j7QTmwldugCStIMJa3dUp8RdK+8crCQ5/LGJtHUFhNZfEsny4GDFWaaO/FF57gbXp3BHWmQ5CTnG2Frq3qlTFDwzcud16zidEBWl4KfHeDPcv8RFPrLiVBsCfj3PDwPeptBsCe0oVQ/Uos4i6Sf9WhmrA0ky4g69TD1S6oRV32Mg8z921FhA3bTjYmWAIStqverMLdOkpbIOuNomzRrtUrJly04V7HnQ6arlR+aghhUR+pO/JWq7ZxXopTQcYTt44fgZAjjarrkX2DxM8gIv4ksOdg2Zr9+NlWmRjxC77DnSEGrli3hLjQwBlC6TI4lX+ttxJLP/9OMLAxA9y7aNYdVa1YnXI7sEZIxgqTzLKmZjI76FfHJF+PDCm+n4bJw2M56ExxeLL1vsPP8XmaSLcctXeJIZq7qKKLXpWauJZC6j6kVksko3/9HTlFbSh/Dk/OpLto4LDq/80tk2fpr8d6A1Ud3TcP6tLekPylMfCI9RYJYv5bIGqmT//loy9RtDjenn/1vay4nfEhLdagxXXlnRINfy/QEIhf73/lurzAyn60pP8dsiSPkfNJsu2CGGi1MeXw9ov01rzmfdOIjLYND6asmJmn4F7OBdP7yK9UMvIeYHrNCb+nevFK+KES5vuUlXPFM+Ilp1dFP8jTBvaSYj20eTvlDayqBGMuXW0AT2wB+6KfY4xsyD+FwHFz63Jk2Cb4ws6oE8jpVaZNujbm+U7UhY3Y/xlqBE6z43ZRB0I9uUzUv9Vcg00xZSzoVJQqs57Xf2Lnmwo2hjKjzGVc8I7vLZlT6YQLzajPhzEcW41hez89i7ScjS1YJAO3l97RVBIrMclqyJ32u7hUufdHBcc9P7YWSOVKgxxQzPczuJOXPujqVTuQe62xDuY9m9L9eMmobzCq8wuiiLGzdlGL/piLfj6BXxtWl0xZBPBt0SNh/04dz83w6vUo2T74k37B//3R1jkQhd/2iclmI7UmAxllIfmByMB13qgL+otZXNq60yIHRMAcldPRiTu+HyOOxHTXqcDUy4BTN7w4Wa5vTfIv9vkayABnduFfCzLX7HsPymyhdIRJHmOA5/9ORtNdZU+TMXEdD+VnlJxGjWVwfEAZOZn+2Jpg1LoanNY8wRVM174XZqdkZ/56nrsCm33I2NnZTu6SWRDRsvxOGECUqAaIj+hTjwoKjGI+hG3LjT/yIaMevjT9HBvw9aoOVxeWiY0LYkrYV3uyB+W/JOCNHZzsr1qNUqSnJR5SrTuK7Hr09LJWFdBvUvuyhthZfLUdi9fTxJsTXqoxu3Rcl2bY/+3oBM4AjAzSadSE7DYSwNQQmBjqLIIOUC7hj6pf9HjAHnM5pI/hTyxHgl37Nht/m1sco5/qf3CGkMlhxqYMXBXdIRVQZnSooimvtEwfTioCs64WQMwKkuFOEHf4aq5nC47obvyscEEi2R1UXbGoWlsD5azggqTggVv8lqCx9M0Dv/TUfsofCGhx18YGd5SxidD7tVlY2E/Lte43XVMaL5cMA5kVAJvB0ppjU60E1S13oPZyXRZMUWYs3nCczVyKYG7ZdH7yv/R0EsZJO3F+EHevHcWmHtIPwVysGId+GpQWZq5eTRD/ChymsUCax72xF/jMyrp1z7iOjR0Cn37ia7wEk+mpPbE4V6lZAgmf3F/B/LMiSMLjzCYYu4DUvh+yMvKHd+cwm4PgAAAAAAA==" },
  hw_strainShout: { w: 44, h: 41, oxN: 0.2801, oyN: 0.3365, wN: 0.4312, hN: 0.4544, src: "data:image/webp;base64,UklGRgQFAABXRUJQVlA4WAoAAAAQAAAAKwAAKAAAQUxQSGQBAAABkGttu2k7X38uwT6xbZud7aSzbaNLqV2GtW076VIand9izvnPuee5gYiYAOU6TOHxpy5/bJtuTL3Mp3BXpDoGfDPU4H3k6T96sKHF8wvajnsopMH3CxOAQnfGqQBdZsAEZwHef4DBxS9g5Sk44Mjzur929I/Y41mqPSDBYqeFp43i+ztrpRZTJM0YJ2///ndmdFDiSmXaoo3yXXDl1+M5mQzHfyNFpfCGCoQ3xrW5QbC3pwPWtVFrMXrumJbGVGLd6GDvHiETcR8UWVOcs8Vqd940J6Z7lGT5WRejsxb5DXWK7pCgo+9MG4W7BNQhJBepbGjpkgUjhincH/YE1GOFs0WSECj+ChCyAsi+CSq74BnOYkPbNEuB+86MNoChhwSK6o75jqGtJ/6rSXaUcHiqOiXtnyrxHlONrW2KKSYVfXRWaipHM+jw3CnZcWRpZQZSQ280WtkCNGQ1oyGT0gu8n6AmD1ZQOCB6AwAAUBMAnQEqLAApAD4xFIdCoiEMdM8AEAGCWUAVoNyoNht1efY0yXeNq7m+vfTN2enkA+q/HZyT+l/kvwxeHeCb8x/s3GB2zHGwzG/55/u/Yz/av+l5QfyT+w/8H3AP5T/Tv9V/a/Zg9d37Aeyn+vQOTLGXj9RNo/VK+hH54Syl0bMVzDkG/tT28cXU6/vZC7rROL59QNzfpH3SvJfJXCjGDSsGnAD6wZq9E0ZHx6+ORGnpANBuJORei0AUJzgejnYSvey1YLqaADL1L/uEQz9hRUn1I7ZPCKPH8/XtoTiWth3qdh8aDgyXjVEnXl1+dChvdA/g+1fsqfuYO1P85jto0wFLpthUD0O23SZthAMW05iClgHMqWswDWJb6SCvtR5GNvUAi+ntR+GO2nRBL4kqwiLf/npxxoPOadNb6XcnzPYuZrP1s6Bgx9HjStJcSg7/EHYeqSD/6UN8sppuduNKiRm9CTnOpNaJ9LA8/dA4JMzfsxZatwvgDGaIveU+4Pu0+wXPCyajCghaaaOHTMg6YLj4oMetHvY8/cPOa77/emnfdoo3ykTh+VUNg5Rxb4vNE9P/+wP8ICuJ9ElLtY6byZ1pFcdONbFSVsXuhwqiwHWx5mTEwFLVtc7lEqdpZ7Xu+XrXBRJcNj/Y4v0ij5LXV8kxwD+7u3r1yD5YRLz/cmIT+Kp0LFXrFCYbArI36pm9M1d8stWYHecHS3fXtXm8O33mYPd7JsQuvmH9DVOWj42sbmgVjsRapGGeaHaq4m7s0AqgQVC9ARlPMH2JP8pLdJv8BP/26zwQR2ApyG0ALgVf5+ra9uvBl4x9w4qp6RxEQLvorJ7Rn760xbFDhIwILPD5wVDGvDGnT9gDn7nxqNkzXw6hEKuOCiR4P6BbzQl5FHcyVZ6wUyjv/36R143KSthZAWWZ/FpMaF4Y1sPlsjT0UAgoYtbsSMlgKv7cpN83rDMvily4Eg7IAlOsV+kpCOjsZG/PxlsaPWM0v9wnjoNN4D+D6M3zSYwQzMhET1u3bcc/yvez/2//N/vWehDUU9/kez1Cj/xKzMDWBn4Y/447ojw109RWf/70/5oDxPGTznzOdF/+z4c0KL/76fwqj3pkZ7XA6m/JH/97EhZSH8vsr9R1k+UO7qjH3JkuDRUXCDwA4kyAiNidNLRRn/7t1hcaWWNS5+baAAA=" },
  hw_hairball: { w: 58, h: 51, oxN: 0.229, oyN: 0.3908, wN: 0.5244, hN: 0.5215, src: "data:image/webp;base64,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" },
  us_smug: { w: 121, h: 74, oxN: 0.3061, oyN: 0.559, wN: 0.3781, hN: 0.205, src: "data:image/webp;base64,UklGRh4IAABXRUJQVlA4WAoAAAAQAAAAeAAASQAAQUxQSMkBAAABkHRrmyFJ7/8Y27Zt27Zt27Zt27Zt254V30VFREZkfjFaRcQE4LeyMe51y+ibkjT2SVkG9ccvBpeEehtTaVWG4gwaqCktC1CFNs0O0nrU6tPyIIPydBitX7SuK0OXdyNF+/dUFek2SnSpouOC0aHTXzE1XFEmxnSSqkUIxkrFEFz0F4Xq4YqCbQ9BCn81lQohqOOvlFJNDQGkmhOG/UKVC0MCV4isK8QuF6pmGOAGEQ4FXCC6cZHGCbRjJQLQKQywh4gvtjfDALYQ+QW2nsHYCiTsYecKzOMeDwQpbSB4dTMIGghW4/R9qIC4RvBvDP5j7L8poZ+KkORIHxWgsqCHXqquB2qw8uuL+sJRa7aG6i0GQzulli8e8tKwp4axYmXUADRWbVF8k2qpnW0qqhsLRV1Do7qKaRpKVVLz1GisgkLt0zGBogHN39cE9khVxIBXy1RuS6eQ1sR5YXEQmi+QN1dYIHGqcEBoC3cfBLmO+EIhYReT9f3LAEhqNDEDZK+758jzA+uyQhtXsw/+vaM67KHuKnpoo7/oraeamd55R216r5TYcJKG8OktGk/wyRyaw6c0T+It+HW+CXx7Q7MH/s146eMZEr/lAFZQOCAuBgAAkCEAnQEqeQBKAD4xFIlCoiEhGMqNVCADBLKAaGI+B4flcJ9rr/dvVNtlvMB5wnpV3jP0AOlC/uvm15q7/Se2X+v8tGf/RNfBnJzuhNbvFN+df77wItTW9E87/8t4H1AD85+ph/Ff+D+/ebj8q/xP/o9wP+S/0T/o/3vteeiF+rAPEfKTFYWqFC48gsrmmP/u6NH+9OZRIyvNHc0cwxaoSjHaCk7zZEzAHaNNglriEJFBk9rRaJ0vJicM0Eu7OieydnpcmynuDnTAGIG67JH7zHO44teyD5CjDNJvrzPoVw2JbvKtoaQh/mS7w5m7wxvwHDGGShwMe+Fom93zOvzvR+NGMChWsbGXcMBOpe+SEHawzaLhAADoma7db9TwTZjYTp/DFoxd1lBVUEkpxZvAybNR/f3npdODJZ72BWth7sHz/Og9nKrteS5ynwP/rGEOQXcN2DpmjJGNx3//yqoECtEZEOI06Mf/QTEKn/T7/43WaIiUDRf4Qmt3AZ7bpQziFg/HGr5cJZFV57x5jZEHUOTTVTRHpJ/+gSxK0u2orGyNq90uh/vxTsoCnXylhDis6pn+XD8UmAFY4XdKjumn2//hON3mobC6RyKHSLGZoFg83gLrLw+VEM7AYNW85e1Vv+NTP2SeEQGsd8uqipwvaelAmla6HFTURJMEahOZOlR6vbBaA/50nk2YfTu936h0aduPOQZGbc3yk1XHE+8cfHQ7upo58p6Pt1d1WJlaRNW98gvQiPnp1ixrjrj9kTBJrFMYgNFM5l8T0RKhwe+4zkpmNugz5Nf0RmQr/pgz/M99FVreV55TbykWe3qOjdcdFnW4RlQeGP+Q4wToo1LGKuNBRV2ipNDLgD+/4KqF/jYmQ0rINBc4n6jxyc78wxqLtNG1d0RfCoP6b/PzKg+oXfIKMxJbCYGiAjL9fObvRPBlsln5cZncTvJvQ3MQFm9W/U6/Xuq1q/sLrk1v/+0FstSKBYZW2R6o/ReXVG+35qO7Zuwtrm34q2WK9xHSYSIFWUk6eFydieeVd5Moq/xA8QjWE6T8q9bMcQ4P/QLLcO6i1z8wynIX7icJS+8xZbaUnp15lgxrUI6fZKNgcvWWWy9Bw1epprl2OK5ekQuwlrxFdG/kCvLEPOAkG+OPlMfw4+tMNn5lGtFzyj6lg/juK2T0SPutEXQqigdJ2Eum18E//OYC/xB1Fws5Bhix5bvcAvBRoRpRZDUXWDhsASwUQcpcWB57uhCoOeNfezdzOJfD9+d40Ul9mCqSegEsco7uVhx8hIVCQLUU9pNFcGkpCb+5f/vz2EPePG+IcMxpxTto4sEeC8EiIwOLqzNWs5WevHPnWReNGaNUzEPZyhblwQ9y/U86YbA4aDcgZ0FSKU5CR4x/86X7Atn/ydKlYJ+l5xXuNFsiPy4lZSc/x8xJ/ocsJrpZDxpmQiFhqVjvkGuIICC0MiclRFR7w8wDpxce9A88+VZjXf7j4a+Nfth9bEB/Y6zMi17xicUMbfU+LRqWMMa5/qYcaJVYDVtA1M18yG0gmNo/oigDK8ydhzj8OqPU90eO1eWL2QXov4eXZPi3eTd+snG8moWG9vsmTxsVOscy/tYCT2kWDnD9euajQ0jtleMqFCTprwxMhjUmfYS2mcBDWRhYGCQ+hVTbXyWhD/YKcYZq0lVZsfWZLELD5af6/JqQ5JITJVOCD5A3S9zlY5ZlmIE/1oOf4Ew23na4alUthj1EckILeVCZL1VtNgP6Msa7WQ/5Ae2zO9BBdu+7YI2vkUaypq98LaV0Gd88H239QY/drXZ0PT6nmMQIrmdl0qwxaKp0kPsXt+JZqvNjxCCQwOkCh23N65cM5xlW7aZjqpvS+Zy3fzQZoS07Bx1r1hJGOL31/j0dozDoipSQGfu5m/EKQgBIPe5IcS8b9l71xXCW4cxyzMY7tV2FT9mEGLJkkJa7lYtvKxSwyy0UTfr5zpH/+zZxIHxgCg0/KaCrdvYaCZHd6zEPbnaDuuyHA2CQ1Rxy17sDvxlUh+791mXY+y+YGy07CTFxqKdYpmupwc9/4dQpZG49Z5ZUF/LMg1ufET9Tr8HWQtboJS9jII4HgQuZDt0XPqAAAA==" },
  us_yaha: { w: 124, h: 113, oxN: 0.3184, oyN: 0.5524, wN: 0.3554, hN: 0.2876, src: "data:image/webp;base64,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" },
  us_happyOpen: { w: 124, h: 112, oxN: 0.3048, oyN: 0.5315, wN: 0.384, hN: 0.3085, src: "data:image/webp;base64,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" },
  us_cry: { w: 51, h: 40, oxN: 0.2346, oyN: 0.4607, wN: 0.5428, hN: 0.3774, src: "data:image/webp;base64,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" },
  us_o: { w: 31, h: 26, oxN: 0.2977, oyN: 0.4977, wN: 0.452, hN: 0.3361, src: "data:image/webp;base64,UklGRlYEAABXRUJQVlA4WAoAAAAQAAAAHgAAGQAAQUxQSJkBAAABkLNt2zG5yq/BGuNZ245t26hsW5Vd27bduXLS2radb+9imIiYAP5jkZsQXfkNa8QEcMYnFtmA+k4wJ5rAhK28lg2/hVO3T22SAZAURcXaXYeHWSClIiev3G2Cevekr7sLMQHYzkvSRPBWVbapU6NxYo1n8l2Kb+Uz/ZahHUBmy4Jdl+o3XyxDMnSvvs8S/ZWkzYAjw1U2UWv6+UhPO5IEvfTP5wAmzGYSq1wpMz/IkKHfNcBCvZ/6K0Ov8W/NyC3p/0eSmhN3HMi5J0ktY/35Hf7iz71ueB8+h1I4vetPT4I22erMago5EghgIGaIIjG3BuZI/JpwqQp++wDWRRPqrnjXi7bDovwAXYEbJh83fP8w94suRkg1TAGCLTTzUe8lQ/oQTxhjLdyRVC3JTngbvpD/buGxnpHfajULD6sNP1K7MFji4hNKbklGtbTcGkJMvM3ldlR2cfRa80O6NduGKbhaVRUpI27OyS+vKPPskDYQ8oAxkw5dHV9UHGOlzuE7A0KTNBl7UixgiU1yheHHaNJiCL8O4CT8AFZQOCCWAgAAUA0AnQEqHwAaAD4xEodCoiEMAwAQAYJYgCdMoR14P10A2zG4A3hjnzvYj/cf0mbl3zvvYb2LyW35aaZaJLpwP9v6QX9F5IPlr/Re4H/Ef5X/oPzj7sHoP/rSOro50iFSLzPgG/LgEtskZ13M+tE9T2EFoAD+8YP1j1Q4FK8jTgQ7l//+w4KCbpMRfs3DuFcx1BGhz2+kmEHZJRnzVfg1TvcFPco1NCXDu1pZwDi8d/s1INYQSvoHy218j01FLA9wAVwuz2rQeWEVFvvvjKpAIeJ5WKQjEkYh/+IgdVOZGE9D8JgMsZd97P2YD1IXpq9Au93HK4c3SIucGP5/Ce7lxx/DkTx8i7npvtce+8RQl6n/W1WGrCwoELtFdcounoOTBDrW+eiqzm4lPFSu0f/AYofq1Txv6BillU5OfTu3y4VzgrNGq8YlmwmgMwdCb9HCeZaLNSgMJqnVtX7D5bhkslI81eOS0DW6uYUIJ2hWH5hH/HaWx7xS/YhfV69+qhzWeANJ4rbhuRH0fms82pWjJAKkTaizO8fqqynuvQSxmDqjttptOgKgK9uaw6lLwnk9uzPA2/NB+7oex6jXFk6iClk2MdNS6C3iEKZVgXNibArp90c5VfNSfBX1yerc4O+aHiWoxv3/6clCZppLNGOzBn+kqlC8Ar7D/+dwAAj/+Hnk9OIJT8PLFyge2i//rTkPO/5NkzhYJiEJcPl//4lsG/n3E9YgkJBjoVO2h3gnSRGHc3/zhmz+KpgzPrljxc8b8RfitI+2zH3Z6770612GC0d6aR4ykyICHAsiCUys/d+CNTHXsPPb0+rT0PQj2mghftPml/j//pD3xZgQ6G9A18hzrVOxgS7LkK0UJKv816/KOJUAAAA=" },
  us_strain: { w: 33, h: 21, oxN: 0.2769, oyN: 0.5484, wN: 0.4218, hN: 0.2379, src: "data:image/webp;base64,UklGRooDAABXRUJQVlA4WAoAAAAQAAAAIAAAFAAAQUxQSDIBAAABkGvblmlb89q2I9v2jWwz872PkT7gZbZt27Zt2zZqPlTVxRdExARgoFI62dVZZQj4tY6N/c8+7xSlP7nezVMFpzEHfvLu2Gog7Q5/SngoJNBbYzilz4Ad/En5BsBQFX6cghQkwB9UroduO5UAlb95XKuUoleCHKHleZz8TaESJLkY+vE3P5FkM0BBknund3jZuMGmRYXgQXMOTuwBQH7bwkk1gUCIiQ+MDQMdZQD8zSH5Pnqup4M5YAHAoI4fNOQkh/pbQpoFjPtFMyDESeEAbCDhBvmNDzkXfrMsMOryTCuZL4DJq+2hFPwi+JvfyRW2MjPAALqGrykEn7x8eNkImg5GGpFGOEmyuygTMNAIs9CwBM6SuW8Goz+jFr3gh3tJAKxM+8jAAHHBgCFgZ95HfQlWUDggMgIAAJAMAJ0BKiEAFQA+MRaJQyIhIRVUACADBLYGWAf44K4nUBtxrsA3hz9xvRio6v43ZMD5tnDf7Njo/7zpC3+X1I3IO+dv997gX8a/nP+c/rP7u/DN1FH6uiVOQXAiENVYKb2IEP84/IVVHTXbQQAA/uu4YKQHrozgr9LiD/9VZ6pukdnyGUc/WW1ajj+k1bRLZwlr5cn/eRYC/CcyW/j8Ei3FPvk/3LyEpmVD0EXFYGLMvWRH/xxhyt3rmIC+LdIUA77SB1j8sdOZD4nc/YYNcQPUsO+IqgQMRbJ2x/9cxrH6ikrZsrF6S/7rQ2f8ES6QceFosLX+KTLV5OFyHGMfxXeB+kWPHTqeeqgc+6bDLttH/+DfyQBpSyvJkvH08cPIRPhBs5iUDOD/zv2c/zqBr/9xm3GJ6kcdzmLok6SHWRosrU2AOymUzgunWfz62AAl/n20htLKqYSr3GZxeXCH4jVGAfW+gP2TTSgJnPeNjWlcfA2sLCCv9u69ur7lOYQ9xVAId8yit/96JA58/56RiCWJPbZ2/ylsbt/3s27/8GV/vt27fVZOXc52vtUqX2WoAC6dQCTA6tHuLNL+unX7f9P/zP9o4OVLZRlVwrA1/99HjFJbxALObmIf2Zw/Ivn5BGummb4WPHSS6g3qb6EVPd0Jb0DqiLcir2xhz4KH3X6oSVEiJBc10Ya3DwmFXCU72/To168pNI3R+OIkpiprlSMZuU/7VgS3+MkVLYyG+YAAAAA=" },
  mm_tantrum: { w: 70, h: 31, oxN: 0.2046, oyN: 0.4588, wN: 0.4385, hN: 0.2507, src: "data:image/webp;base64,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" },
  mm_wail: { w: 66, h: 37, oxN: 0.1862, oyN: 0.4152, wN: 0.4473, hN: 0.3237, src: "data:image/webp;base64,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" },
  mm_happy: { w: 56, h: 35, oxN: 0.2105, oyN: 0.4677, wN: 0.4241, hN: 0.3423, src: "data:image/webp;base64,UklGRhoEAABXRUJQVlA4WAoAAAAQAAAANwAAIgAAQUxQSPQAAAABkGNb27E91zR+27atIdi2Gdvp0lpjUJ8ypd2qd07wfg8+9BExAYrqaVf8ZQEODgJ5vlbcpACtvip5ouiaphvwxt0X/j/sRAQ+truH6YKP4DsJIcox7Gysldu4NKn2SxCEuBrissKx/r/+ogC9uqDYuraV6wY3KUaSzroAnEgggZBAYtKkESoMhuPMOgT6jyDA5AP8aAC4LMFhs+kAEAi7fcxHze6DBBISSCBjC5l/NJOELI1k2SPPHmp8zbhTp126mUyybOzL5CzPl7VJWsQozB9FjEL1hJ2CWhWBvRuXexVTQTrO14j4/2mkrCgSS4+fVhQGVlA4IAADAABwDgCdASo4ACMAPi0ShkKhoQ6uZgAMAWJZQ21/wAQEg2am/PKaa7vJnkq3OPoRVQYYLMA9Dz+M/5fk7+cv+l7gn6jf8H+udl30Nv1mHRzlV0J6XZoaLPj+5yTBg+Bi0W9f8+EPjpM3xdzac/EP8luxnqGSdsumBFkcllLAAPxOv0seE0IR3MY5M/0XV11lps8GlXq3ll6EfrbtHH8w6KUMs9su02nqMxvBYn6M3JWn1DM/sO4gW+4m+/x3b15Dr04nisHvvJmSanqxDFsItt/MHk1pAa1VD5jYP6Am3h2wXyxK/Z4f/7////pcH//7cvbmUb0bvj3oYP79z9ou+9bXf3w9vYv0ufDsNdvCqLIypUpipfVZ/eTP9/g+bHf+6//M79k3/tYn7UKSrDvwdeQXX4/M/wZ4UwQlEEn1sD/JeTxzO2Sw0u4XxyT52JrE/pP4ljfPlX+kfV8vVuX2vWpkrOCcrTX8v8km/pXqndOn5ZrQvEUaVdXmZ/zovSfO+cpLBgr51QyJCKTydgoKfIWfNoXZr4V83Bw30VOEFcqHIoXDUwgLqMobGY7wjO7dR8zLeQFMjstXXE+558ScpOfhVBAd2dVPtX6L0/X/p6F/XD1//o/2s3C/8FB/4Hyew8Y5iQPABru6CK1iwbJhC97sedLLvz12aGOH//n/h9FKDjKmJqpHXSdSH45L/P/T/8ZFsCKuMgX6PGv2zWDsi3JYCK+b/zT/+oRt2oLqetb3aU2Ffwc/AQ0Eq8Lwr5vrQzQb7pexccvkC5+VuXA/L3Rr+Qrx4a/cW88O1qhPzUs5Dw/pfdOlbe0zo8ZgzcyMpP4oxQGGSgjPBPD6BefN5EUqn+SxFQvP7Xm+YstWTiUq/sEyhJv5tWAgVqSYPa+NqID/yyHxeu22cRidGzzAymiPApA+piigKuxQ7AtUdo9l6LA+BKeqoB7xUWlvNAhEN5/amXCKUDhFth+Sl57/+3PlIrMiviC1h0XBpj4rlJTcC8T9f/EoJ+nDNfWJvVf0AAA=" },
  mm_cuteBeg: { w: 52, h: 24, oxN: 0.2357, oyN: 0.476, wN: 0.4144, hN: 0.2469, src: "data:image/webp;base64,UklGRswEAABXRUJQVlA4WAoAAAAQAAAAMwAAFwAAQUxQSJ8BAAABoG3btmm7apuxbdu2bdu2bdu2bb3Ztm3bTlZP7t17bv1AREwAIV9Okpb6lvfO+7vNAlBA0raIPtmhVVZc/otYb06nWNh88eggkGHBRvDbCKjNmy0M0KRn36FjpsxZMRx/2lPWqdesbdf+nTANl7Zhb3mfbPNDzHPyvGhsQ7D9L16t0zLGj4lk+GlhQuzATnnc369Plzat5pXyR6T9m1Ytnj15siVJp4YAXJYezJ89LgX/j0wg6w84JEuKCbBzQxWCNXZ7qXqE/wVzJho1wN9bTZJmiGwQoVl2B94rNPGh5LdnwH3FgbBSO5eXyKNaYypNsxsdtXSEKT+k1PyUhoXz0rEbvVdHx+Eh80vdymc3if1N1uPvlix9/iPVdnrKUId6UnZYmxSQRN0YBjZaSNL/JPXHa3+qSPMZvFrZgJk7dsUoH90AqPNHUvtr3z9+nu3yNpF7WkNLSYXACZArspkzWQS7DciNYbhsvDsAZ6XxbjzHcpvB6s8ftDcpxgnoEYEhnzQf/x+QJZUxK5YEKP9lJYz0W80nepcLm1EkNyEOAFZQOCAGAwAA0BEAnQEqNAAYAD4xFolDIiEhFAwGACADBLGATpmu4XzgJYA9AD9Zus6/a30a7uh+yc9B6C9gMmzeV7pHGT/5vSJv8/5GfbJ84v+i89r+u8hfzh/wPcE/if8x/zn50/Cr64/Qf/UYWz83rnQ9R4Ti6i7v7JhMZg8Qyov1Z+QPIURuk80DHpDhZCt68/dFVGhGJI6RuUeqYAD+4vUw9fwwAHuQ8yq2QS+yT/6HOMWBZQn9CBeHQqMYmxy8c6o1O2DMbtwkYu4p965a6Hz6F9WSuvPaEX4BUuWAzbOapb/QH4CTyjouIseqeVswpYMlMXnI1Q8j9sKQuOhWhuapFDXwTwHIqSqZhw3Av6ODyphaSS8UcxHWFs/7nYe8Ym+fafy4QDsKb/q/nq2qDaiHhdr2U0Fegr8Dc9r6SCfv4CfBUWQgelc4NuQ/wtm46/vnZETvhtN3Ml1yKSFcTiPgmIa6QKjYaGPplYlrqF9Ad3UbQlURLn7vkH95HYTXuvC6dhsj8NrmqCq4sPTI/qZya51Z9/B52jedO/okHqQ6YxBbXysonlr+3ZA0YzysF1zUfojBUtXegwnx9MOCBITIQCa+EIJr1JbaQog7GnJNwOEZQh3mBgVUkR/0Ipit/0bEz0uaizeH/AX0/6Lx99iVcHiHmzcZ+69ysnl4K/2Ae7/8y6B5ibxJKLBa0vlQZU4ShRjmI50p8hx1QeouPY4j0a8UGz8iBv90UbCgHKvyZ828eVc8Z1X/H69b4Q/JGk9eO+HLH8vwTACdBy0NfkWMr/wgOiqt48MwSlpP/mr9J+svlfwOqFd4wuGR/wQMSBAQFS6humVrQQv3hY527Dbh9fgfjuuhvOcnVy/4hoSP1i64OdF9yR2LVBYZXRrhblJi99Vg7kr1kDRzBAf0cnLkClEB9rfMfH/53G3tYM7928i+Ptarcw5UroEaxFj+e/+1de6wvCAAicI5IafCFL8iefAbv/b1Zzhiu7jtx/5oi/D2uiBRK26jXrtWFReAqHRNmuVUKo778AAA" },
  mm_sleepy: { w: 67, h: 42, oxN: 0.2247, oyN: 0.453, wN: 0.4526, hN: 0.3663, src: "data:image/webp;base64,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" },
  mm_joy: { w: 64, h: 29, oxN: 0.2302, oyN: 0.4645, wN: 0.4088, hN: 0.2391, src: "data:image/webp;base64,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" },
  mm_cozy: { w: 55, h: 28, oxN: 0.2313, oyN: 0.4721, wN: 0.4093, hN: 0.269, src: "data:image/webp;base64,UklGRtAEAABXRUJQVlA4WAoAAAAQAAAANgAAGwAAQUxQSKEBAAABkCzJtmlbY/NcG/vcZ9u2bdvvNW3zA2zbtm3bttW63KNxNA8+ICImAKFcRb44mEGAelc+cZ4ldo/zLKnSr0nOkxpPcogUnP1e/WojtZq8VEYMiAIUobyVwgHAEEmpAMCCrAbAqj1oKCRzbXt0L72QQ8LIYwCn/pOkSCJd1/Uce8SC4l2zkytmr8siySynBAa0PkqbJD+fbuCsrLoZufX6L7r/eWVv7wiJ3EBe5+JfB5c/Yzb5f053AFEk+f/y5ll9a6ZAPlyBa64FzMkiCaDVkPtkewRs0eSlZxfNgKvVvDS0gHGby42RggCPn+1Gy9VWQvGDWryhGyBS8UUFMDe7opvUcJ/yJ8J16MVcaBDpVXLNGiqwmeziIlr5NACejYGPM/i0R2qTL+T4gshz5d1sgfZ06QtfF5G8/IE2yWVbyBMCMUMAoI5PVe9k5ZA5Nm261hDwqPqimupS0qbNn2sn96qqy4muIsn/kxDoOtrVS9GQp1CyX0o5fEPK8IWHP5IrYPojWReIvUMy61dbRPhBgaCCMsM7Ht8NaAhwFUAM/AkAVlA4IAgDAAAwEQCdASo3ABwAPjEWiUMiISEUDAVUIAMEsobYK8ADoJsL0Btq7sA9ADpLPJxzADs7/k/4tdUX3R9h/2Oy734jMx5Jl8z/yui9ak//VfcB74X+V5C/xf+n/7n7SfsC/iv85/xvAS/psLdqt0Yx8tT8E79Upwbk9BXOv+e7UlzrInRSfDGVQeYr/VS42/P/oD/rvAD+/0KE8WskX2u/NmxBKPRe7667qPcodDSzHnrZf6W10fnFk96559ynRtT7ESpLlU/Serdhef3/GQluXhSCuDVKV6l+Cb5PyYILr1rqgpNEraNxE3nV4TOvFXt0G62A/x75LeNbUlZbAdub7s5n2x9OszIWc1/wtP//7fF/Lh//gDH7/Ps6fH+9+xTeU3pveEw//FklskBazrVfbDVBjnP5Fc4kGHf5HHCtiU2cmY/9iu+26PmrjX6//nWuc+21XwZuZ0McbS/GZMynHcLGiD/e+fYmyf9PcdYdH9BcRey9t2hJYgmi6fg8hAzT+g0Pfwr9/u7xu54fu16pJhwOotZFmN5jCWPvguLUFwCce5z0iD+fq+8GtrX/wiwJ2lYfpPZu4O/rcsXnt+Tn3m0U8a0ed+UsKf4XEtRMdB+zn0rwBWFYoAJvt+oDpZ3PTXqiTQe5qrFECBaBCPlkPMV38CXB6TEKhxunFy+Gp9S8fy8UnECDar5qtl3PES/MFm4cDhmatbxv7//EW/9ZKoAuhH+GPvCfky4jakIQ2LOt8O063vzQMyU6h1wnjNGE+qQ1f/bRtA19ulsdA1i7CBumn8aML5Y90OSJ/qCfPl5/H0lDWEGb5q5DypIDMF2XmQNW68HBouB4ao8cew18q6M/adXfrVKKf+OFYFbgzvHxmamnNHiTPHKl81hG2u7jP+Zmr1Ez+c8ucB9c3MWi37wSG9d29uL9lY0kD5+fz0jCBME7ben9xgNnfbKRZjvCLxhmjmtgRkKu3nJBsRd91uBD1JPHssfd2HhIT5ME1zbJv/TPyxTSOWf0yVi3cbz/uv3FEbP6cAAAAA==" },
  mm_smug: { w: 62, h: 28, oxN: 0.2182, oyN: 0.4611, wN: 0.4644, hN: 0.2708, src: "data:image/webp;base64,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" },
  mm_gasp: { w: 54, h: 28, oxN: 0.216, oyN: 0.4426, wN: 0.4438, hN: 0.2971, src: "data:image/webp;base64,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" },
  mm_pout: { w: 58, h: 22, oxN: 0.2258, oyN: 0.499, wN: 0.49, hN: 0.24, src: "data:image/webp;base64,UklGRhoEAABXRUJQVlA4WAoAAAAQAAAAOQAAFQAAQUxQSHIBAAABkHNru2m78p+1zr6+sW3btm3btm1Vquyks22ns5OKlc03XmsniYgJ4L+YdHqMFztye/PwUupcRR9c09uJQUjZS8yQmvkoelPrCdeuUKfai6p5sKTqn86f+Sk+rbFgPPxcNH0COQoA1sVA72fPJM3r1wrjlmXHpkN37z+VvnRsF4d1IHbQJ+ntI0kP8Zjlq37++EDS5oq45pcmBqRddnLpghgPZF/YtW7PCnB+xzU9iXGJGza9GCEHlgA6fVQ+LPZPICaLCQnIEEX2HuNSWu40AczviOA6MrdT7iRYfp6uxtHNsvFrg0eNdvp1FM00hT1a+IvuOXAPmNXcT4T82s88fWpOqTGg6R5Sp8J3fj2hndSTqPeP4GRDD0Dbtf08GKorCZW0hDSXVBAgcIrkKzNW+nhqU0oXMjx5QV6dhVwXu2HwWVa/vdXYJdWyZmQWBsDgNdsXbZ0/pHv7T8JrCkJNPDcZIFd6txSW8I9Wt/yjEf5KVlA4IIICAAAQDgCdASo6ABYAPjEWiEMiISEUBqggAwSxhlMwdqpt95nr/EA9eDTAN468lC5q/hn1byG5hfhmfCt/yXodf0f3Aezv5z9gL+LfzD/H/bNyIH6Zh0/Mu8cwDUS8E4srmZrF0uSJ4aX5wCW2m6aTUeW0mGt6fIGklwIAAP7r43mJf30eoexk+oA/2kPM3z+Lj86Qv4xl2P2X4d5OUy2iuUH07wC4nQWVPuXGf+XPw2/J9NREDdLfs3SkPfw6cPcG0bKVfh1+Q/jNlin/4sA4mv+8RgV9/9PjzIxHdLs5hz+izFp3rIXkOEvQCvbyH66xP2vZugnNHxe6LNLafruetpR3H/36aR3gIuv82wnlcYB52198ifo5anAUfUn3en9ZHcZjLx6umvApNv5k+/74dnY1QBXsY6uPoldrsa+4bc8H4+yt5qBVpD5/qjEWkOCVE8Vh8xyAJUL/Qx0O0ZyUwf1b3yE+JU6jFcmegVojMZpX67rM7mpf6+I5JP8Ij+nc6eh9jxRm2fA3SsfPIfKzgMsq10ITMtylZe7QaJGluRBhPSrMBb//58RR6B5+bQ6dGcVP1tvJ2IbbtoGHbrHYlppD8Aw+qBqePi/fogNH8IFtDeQF7qNISBoFMF7FOWcBbF//yTP//j4Vp+BFIXH6Q55J+YY830YTl11lz/dslAPyqR9Hf6WvBPBzASecxzHTdm8GdZfBeqeTZS9azejspY3zL8Bfx9yxxtsrYQzCmjL8hwBn/+K6//+GFkZT82vWL+8dIpUHPEeIFiHD3Lzi1qyGqP/LlF3tReJT/XGISPxZM2Q3x1ef/x97w1QC5Oh/0yOEG5eYiWKYb8yIa0bWtfyHAAA=" },
  mm_cheeky: { w: 64, h: 27, oxN: 0.2369, oyN: 0.4785, wN: 0.4163, hN: 0.2268, src: "data:image/webp;base64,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" },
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

// Map (nhân vật, biểu cảm) -> ĐÚNG 100% mặt gốc tách từ 11 ảnh nguồn của chính nhân vật đó!
function resolveChiikawaDecalKey(charId, expr) {
  if (expr === "blink") return null; // Chớp mắt 125ms dùng 2 nét cong cacao mảnh siêu mượt
  if (charId === "momonga") {
    if (expr === "normal" || expr === "read" || expr === "chew") return "mm_normal";
    if (expr === "tantrum") return "mm_tantrum";
    if (expr === "wail" || expr === "cry" || expr === "scared") return "mm_wail";
    if (expr === "happy" || expr === "dance" || expr === "bigLaugh") return "mm_happy";
    if (expr === "love" || expr === "joy" || expr === "proud" || expr === "sparkle") return "mm_joy";
    if (expr === "cuteBeg") return "mm_cuteBeg";
    if (expr === "pet" || expr === "cozy") return "mm_cozy";
    if (expr === "smug" || expr === "crownSmug") return "mm_smug";
    if (expr === "pout" || expr === "frugal" || expr === "strain" || expr === "grimace") return "mm_pout";
    if (expr === "blep" || expr === "cheeky") return "mm_cheeky";
    if (expr === "gasp" || expr === "curious" || expr === "question") return "mm_gasp";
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
    if (expr === "normal" || expr === "read" || expr === "chew") return "hw_normal";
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
  // CHIIKAWA ONLY (11 mặt gốc từ IMG_8289 & IMG_8287 + mặt chuẩn IMG_8283!)
  if (expr === "normal" || expr === "read" || expr === "chew" || expr === "question") return "ck_normal";
  if (expr === "cry") return "ck_cry";
  if (expr === "waterfall") return "ck_waterfall";
  if (expr === "teary") return "ck_teary";
  if (expr === "scared") return "ck_scared";
  if (expr === "grimace" || expr === "strain") return "ck_grimace";
  if (expr === "pout" || expr === "frugal") return "ck_teary";
  if (expr === "brave") return "ck_brave";
  if (expr === "happy" || expr === "dance") return "ck_happy";
  if (expr === "pet" || expr === "sleep" || expr === "tired") return "ck_pet";
  if (expr === "love") return "ck_love";
  if (expr === "softSmile") return "ck_softSmile";
  if (expr === "brightSmile" || expr === "sparkle" || expr === "blep" || expr === "gasp") return "ck_brightSmile";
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
      drawNaganoMouth("openSmile");
    }
  } else if (expr === "chew") {
    drawDefaultBrows();
    drawCharDefaultEyes(0.98, 0.98, false);
    const chY = Math.sin(clk * 14) * 0.38 * u;
    drawNaganoMouth("w", chY);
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
  // 1. Khi đang chạy (hoặc kéo cửa lùi chân): vẽ 4 mấu chân ngắn tũn liền đáy thân + ĐỂ IM 2 TAY TRƯỚC TẠI CHỖ!
  if (moveMix > 0.04 && (!armMode || armMode === "pullDoor")) {
    drawChiikawaNoriRunFeet(ctx, meta, ink, lw, gait, moveMix, S);
    if (!armMode) {
      paw(-3.85, -2.45, -3.55, -0.85);
      paw(3.85, -2.45, 3.55, -0.85);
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
  const flipX = Boolean(opts.flipX);
  const rawFaceDir = Math.max(-1, Math.min(1, Number(opts.faceDir) || 0));
  const localFaceDir = flipX ? -rawFaceDir : rawFaceDir;
  const lookY = Math.max(-1, Math.min(1, Number(opts.lookY) || 0));
  const hasGaze = Math.abs(localFaceDir) > 0.08 || Math.abs(lookY) > 0.08;
  const useBlank = expr !== "normal" || hasGaze;
  const blankImg = CHIIKAWA_BLANK_IMGS[key];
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
  const shiftX = localFaceDir * 2.55 * scW;
  const shiftY = lookY * 1.15 * scW;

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
  if (typeof drawChiikawaSprite === "function" && drawChiikawaSprite(ctx, cid, { targetBodyW: cid === "usagi" ? 29.2 : 34.0, yOffset: 1.8, expr: cid === "hachiware" ? "sleepyPajama" : (cid === "momonga" ? "sleepy" : "sleep"), clock })) {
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
          chiikawaExpr: (() => { const bSlot = Math.floor(budgetCat.clock / 3.8) % 4; return bSlot === 1 ? "strainShout" : bSlot === 3 ? "hairball" : "sweatNervous"; })(),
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
        : Math.abs(Math.sin(tapCycle * 0.5)) * 0.55;

      drawExactNoriBase(ctx, {
        chiikawaChar: "hachiware",
        chiikawaExpr: (() => {
          if (isPet) return "gentleSmile";
          if (isTired) return "sleepyPajama";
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
        chiikawaArmMode: isPet ? "" : (isCeleb ? "celebrate" : (isTired && isChiikawaSurface() && yawnOpen > 0.32 ? "sleepyStretch" : "type")),
        chiikawaLeftSlap: leftSlap,
        chiikawaRightSlap: rightSlap,
        chiikawaYawn: yawnOpen,
        ry: isChiikawaSurface() ? 9.1 : 9.7,
        lotrChar: getLotrCharForSlot("hunter"),
        lotrPetting: isPet,
        x: cx,
        y: groundY - hopY,
        faceDir: isPet || isCeleb ? 0 : (isChiikawaSurface() ? 0.92 : 0.65),
        chiikawaLookY: isPet || isCeleb ? 0 : 0.34,
        skipHat: isPet,
        skipVisor: isPet,
        showSaber: isCeleb,
        saberSide: -1,
        saberSwing: Math.sin(hunterCat.timer * 18) * 0.32,
        squash: isPet ? -0.1 + Math.sin(hunterCat.clock * 3.0) * 0.022 : (isTired && isChiikawaSurface() && hunterCat.phase === "tired" && hunterCat.timer < 1.65) ? -0.22 : isTired ? (isChiikawaSurface() ? -hachiDozeDroop * 0.38 + hachiDozeJerk * 0.04 : yawnOpen * 0.08) : (isChiikawaSurface() ? (isCeleb ? Math.cos(hunterCat.timer * 21) * 0.06 : -Math.abs(Math.sin(tapCycle * 0.5)) * 0.032) : 0),
        earDroop: isPet ? 0.22 : (isTired && isChiikawaSurface() && hunterCat.phase === "tired" && hunterCat.timer < 1.65) ? 0.62 : isTired ? 0.28 + yawnOpen * 0.22 : 0,
        tilt: isPet ? Math.sin(hunterCat.clock * 6.8) * 0.055 : (isTired && isChiikawaSurface() && hunterCat.phase === "tired" && hunterCat.timer < 1.65) ? 0.26 : isTired ? (isChiikawaSurface() ? 0.06 + hachiDozeDroop : -0.05 * yawnOpen) : (isChiikawaSurface() ? (isCeleb ? Math.sin(hunterCat.timer * 10.5) * 0.12 : 0.065 + Math.sin(tapCycle * 0.5) * 0.016) : 0),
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
      chiikawaExpr: Math.floor(clock * 1.6) % 2 === 0 ? "bigLaugh" : "openCheer",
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
/* tusach-nori-v127 */
