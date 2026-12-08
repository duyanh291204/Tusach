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
      setTimeout(() => SFX.catMeow("happy"), 180);
    }
  } else if (evName === "deleted") {
    triggerNoriExpression("pout", 1.6, false);
    setTimeout(() => SFX.catMeow("pout"), 160);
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
      SFX.catTired();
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
          SFX.catTired("hachiware");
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

  let targetTilt = 0;
  if (isMoving) targetTilt = nori.dir * 0.07;
  else if (nori.expr === "question") targetTilt = 0.14;
  else if (nori.expr === "dance") targetTilt = Math.sin(nori.clock * 9.5) * 0.11;
  else if (nori.expr === "happy" || nori.expr === "pet") targetTilt = Math.sin(nori.clock * 7.5) * 0.075;
  else if (nori.expr === "pout" || nori.expr === "cry") targetTilt = Math.sin(nori.clock * 28) * 0.028;
  else if (nori.expr === "brave") targetTilt = _isCkMain && nori.ckWandMood === "scared" ? Math.sin(nori.clock * 26) * 0.032 : Math.sin(nori.clock * 7.5) * 0.065;
  else if (nori.expr === "read") targetTilt = Math.sin(nori.clock * 3.8) * 0.05;
  nori.tilt = smooth(nori.tilt, targetTilt, 12);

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

  // 3. Co giãn mochi + nhún bước chạy y hệt dáng chạy mèo tủ kính (nảy đều 2.2px, không bị dẹt người)
  const moveBob = Math.abs(Math.sin(nori.gait)) * 2.2 * nori.moveMix;
  const chewPulse = nori.expr === "chew" ? Math.sin(nori.clock * 14) * 0.045 : 0;
  const petSquish = nori.isPetting ? -0.1 : 0;
  const breath =
    nori.sleepMix > 0.2
      ? Math.sin(nori.clock * 2.4) * 0.06 * nori.sleepMix
      : nori.tiredMix > 0.2
      ? Math.sin(nori.clock * 12) * 0.075 * nori.tiredMix
      : Math.sin(nori.clock * 3.0) * 0.022 * (1 - nori.moveMix * 0.7);
  const ckScaredWand = _isCkMain && nori.expr === "brave" && nori.ckWandMood === "scared" && nori.sleepMix < 0.25;
  const ckCryShiver = _isCkMain && (nori.expr === "cry" || nori.expr === "waterfall" || nori.expr === "scared" || ckScaredWand) && nori.sleepMix < 0.25 ? Math.sin(nori.clock * 48) * (ckScaredWand ? 0.62 : 0.72) : 0;
  const wobbleX = (nori.wobble > 0 ? Math.sin(nori.clock * 46) * nori.wobble * 2.0 : 0) + ckCryShiver;

  const scaleY = 1 + nori.squash + breath + petSquish - nori.sleepMix * 0.26 - nori.tiredMix * 0.32;
  const scaleX = 1 - nori.squash * 0.72 - breath * 0.4 - petSquish * 0.8 + chewPulse + nori.sleepMix * 0.2 + nori.tiredMix * 0.24;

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
  ctx.translate(nori.x + wobbleX, groundY - legLiftOff + nori.hopY - moveBob);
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
    yOffset: 2.2,
    expr: _ckMainExpr,
    clock: nori.clock,
    yawnOpen: nori.tiredMix > 0.5 ? Math.abs(Math.sin(nori.clock * 12)) * 0.55 : 0,
  });
  if (_ckSpriteDrawn) {
    // Đạo cụ khớp nét mực nâu cacao (#5F443E) & tỷ lệ thân ảnh gốc Chiikawa!
    if (nori.sleepMix < 0.45 && !nori.isPetting) {
      const ckInk = "#5F443E";
      const ckProp = getChiikawaPropPalette();
      if (nori.moveMix > 0.18) {
        // Túi đeo chéo gấu hồng chuẩn Tập 28 vắt nhẹ bên sườn
        const pSide = -(nori.dir || 1);
        ctx.save();
        ctx.strokeStyle = ckInk;
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(-pSide * 7.8, -14.2);
        ctx.quadraticCurveTo(0, -6.2, pSide * 10.6, -5.8);
        ctx.stroke();
        ctx.fillStyle = ckProp.pouch;
        ctx.beginPath();
        ctx.arc(pSide * 10.6 - 1.9, -7.2, 1.3, 0, Math.PI * 2);
        ctx.arc(pSide * 10.6 + 1.9, -7.2, 1.3, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.beginPath();
        ctx.roundRect(pSide * 10.6 - 3.2, -6.9, 6.4, 4.8, 2.0);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath(); ctx.arc(pSide * 10.6, -4.6, 0.95, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      } else if (nori.expr === "brave") {
        // Cây chĩa hồng Sasumata nét vẽ cacao mảnh đồng bộ ảnh gốc (nhún vui hoặc run nhẹ lúc sợ!)
        const isScaredW = nori.ckWandMood === "scared";
        const pumpY = isScaredW ? Math.sin(nori.clock * 32) * 0.5 : Math.abs(Math.sin(nori.clock * 11)) * 1.8;
        const shakeR = isScaredW ? Math.sin(nori.clock * 38) * 0.08 : 0;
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
        ctx.restore();
      } else if (nori.expr === "read" && nori.moveMix < 0.15) {
        // Quyển manga mở pastel nhỏ xinh + 2 bàn tay trắng viền cacao kẹp 2 bên bìa!
        const nod = Math.sin(nori.clock * 3.8) * 0.45;
        ctx.save();
        ctx.translate(0, -3.2 + nod);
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
        ctx.fillStyle = "#FDFDFD";
        ctx.lineWidth = 0.85;
        [-6.0, 6.0].forEach((px0, idx) => {
          ctx.beginPath();
          ctx.ellipse(px0, -0.3, 1.75, 1.32, idx === 0 ? -0.22 : 0.22, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
        });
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
    const _baseW = _ckChar === "usagi" ? 31.5 : (ry < 9.5 ? 30.5 : 34.0);
    const _ckClk = opts && opts.chiikawaClock !== undefined ? opts.chiikawaClock : (typeof nori !== "undefined" ? nori.clock : 0);
    let _ckEx = (opts && opts.chiikawaExpr) || "normal";
    if (_ckEx === "normal" && ((_ckClk + (_ckChar === "usagi" ? 1.4 : _ckChar === "hachiware" ? 2.5 : 0.3)) % 3.9) > 3.76) {
      _ckEx = "blink";
    }
    if (drawChiikawaSprite(ctx, _ckChar, {
      targetBodyW: _baseW,
      yOffset: 1.8,
      expr: _ckEx,
      clock: _ckClk,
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
    blankSrc: "data:image/webp;base64,UklGRlgdAABXRUJQVlA4WAoAAAAQAAAAogAAhgAAQUxQSLEHAAAB8EVtu2nLtm19/59zoDu6Aj1667Zt2z00bLPbCHXbtm3btt3DtlFzzv93UV1rK/k6IiYAzXcO1dWhkxSPGr2i7UWBngecftblFw4+sA8g2ikogPX7DT7v3CH/3ror4KTNHLD73dNZefbzBwGuE3BY+oiPAyv/cM4GgLaVx+r3kEyhPJF8bj24tnPY7weSMZQbufDsbnBt5HHgFKZorGwxcda+8G3mcWJiSMbKKZAfrgnXNg79SgysPXDRfnANElFXo4o0yuE0psSarcRxG0PbxGH3kiXWmzhvA2htos55r2igeO+dSh0Ov2Mw1hs4opdoW6j2HMPI+iPf9NVEnXeo6nusu/U2O+2x52677LjtVpv17Iqq6r2TKiqrz02J9Qe+pO3hcBNLbGSJv4QHoM6hvPuqe//yvGuf++HnSSXWOn3kD29ce/Fv911jaZSrdwLA4XoGNjJwEHwbKDZYlKwh0V6DqhcAstaAC54aOY/VzSyllMyM1RdMfvH2f+yxIgCoc+iYl6wh0T7pIm3gcRYDG2thQwHQ8bsbvggsTzGEmJIZa7WUYggxsuLUN4bvvhwAPZKRjU3cF671BJ8wNiiyPzY+9vXZJBlDTMammsUQjCTHP/ynDXGbhQYFuxK+5RTrLjI2OPGV5wPJGJKxVS2GRHLxY2NoDUr8BNJyDjuzYRVDNLa6xcgmJo7pCmm9Qxkbl6KxPS1aw4xzOqCtN7AZnbFx8XrtsBdTkSRO7AFpNcXWtGIZIWh5wbKTaQUS+SK05eDwlMUCCfw/fDv0Y4GYLeyAtB7EfWqxMAJvhEMbOuzLaAWRbGZP0XaAw5WMRcHfwqE9FJ8xFULkvegibaHAVQsTC9HS5H9BtA0cVnqWRXqVwLWcxwbfMBSHBb7UA67FumDXKQws0sBP14RrKY/d5zKyWAOn7ArfQh4HLGBk0UbO3QW+ZbqgX4mJxRs5dxf4FnHYc7ElFnHinB3hWsJh17lMLObISevAtYCizxRGFnXkNz2gTRNd4WNGFnfgu91UmiQezzGwyANvhZfmeJzHEou9xBPhm+KwD4MVnIXS7nBNUO01NiUWfeKIHk4bJh6PMbD4I++Ba5jDPxiYg4G/gmuQSsf8ZFmQbEpP1cY4PMrIPIy8G64hDoczMBMtcg+4Boh2/c5SLjDyM++kPo8TGJiPkX+Gr0tlxWmWMiLZ6GVU6vE4k5E5GXkCfB0iPWeYZUVK45YVqc3hXAbmZeDf4WsSWWGqWWYk+9yJ1OJxMiNzM/IQ+BpEuo5gyo7Ax6E1OAxgYnaaldaGVlO8aDE/GHg2fBXFWovMMiTx566QSh7HMDBHk+0MV0FEPmbMksDrqjhsHo1ZmjihO6TMYzBDnjDZ7nBlipcZMyXwIngAgpVm0TIl8SsnADz6MTJTjXFdaNnFFnKFkX+AB0TfZ8qWwDvgIFh5Li1bEj9xAo89LDFbjfN7QzxOZcgXJu4L73F31gSeCC/4lClrboXHUpOyJvIdEWwcjBmbOMYBOzPljNm8tYA/MuYME7cHhjBkzl7A8MwJPAa4InuGArdmz2DgJcbMOR94N3suz6FLgVey52LgFobMORe4MHuGAMOyZyhwauZE/hk4hClrEncBts8cC5sBHbPNMiZxQncAI5gyJvIjiJMnGDMm8CZ4jzMZsubfZQcwZYzZ9nCKVRbQssU4cSkI1H/IlC2Rj8MBHmcyZEvgP+EBh+1puWJcvAYUgPgvGTMl2mtQAPAYzJAr/Bd8mWKNhWZZYjazJ7QMDo8yZEng5XCoshNTjpgtWEe0EhTPMWZI5L1wqOqwHVN+WLQtpAY43MOYHZHXwaFGlb5zkmVGSpN7qtYChyMYMiPwd3Co3eElxqwIfBAedar0mZZSRkT+sIJKPXDYn8GyweK87eFQv8NghlywwMPh0UiPq1jKAws8FR4NFSfPsZQDFjgEHg0WWeJRBis8SxwKL42CAFcxpYKLjH+HRxNFcZoxFFrgrP3h0VRx2HcEoxVWSvxgA3g026PPg2SwQrJAXtENDs13wKCxZCwei+T4X0IUrSiKPtcvpsVisUiWbu2AE7SoA7Z5iGS0wrBIxge3AxStKwrs91AgY7IiSJEM9+wAqKClVYFtrppIMibr3FI0cuo1WwOqaHlVoOOIdwPJGJN1TpYiSX47eFVAFW2pDui+87kflUgyhmjWmViKIZHkt5ftswzgFG0rDsCSOx/98EhjeQwxmrWbWYwxsnzWu2cd1AOAE7S1qALAyrscdcMHU42VYwwhppRayVJKMYYQIyvb2Fev+P1GSwJQFbS/qAoAuI6t/3zqvW9OnsMarSZLVjGZpZQsWU2Jtc6d8s4Tw/61S28HAKqCzlJEVVG571p7/uGIO+59+odx48hYQ2L9qYZAjhs76u0H7rn6iL/vucEaHhVVVdDZiqhziuo9Onr9eREtJjNLMXLKnw4fOGDAwP4DBvTv17/f4b+bwBDNzFIgRx+2/MorKqqLqoqg8xYRdU5FAGCHZ1j9s21Q7xafsOri2ztQrqpOVUUERSkiDv7A276eGhaOf/VfS8Np7Q5L/++N8XPmTf70vK0BJyKCYlYAPVbfbJPeDlDUq0DXvuus3XdJQAVFLiqo6AT1i6KiU7Q7AFZQOCCAFQAAsE0AnQEqowCHAD4hDoZCIYVWjXwGAIEsYBo3RivrzG/hf3T0mrI/iv6pv10++ZN0F/yfuA+DXqD/TvsB/rZ0rv3S9Q389/uX+7/xHu7f6T/Vf1X3Zf3f1Cv6H/eusp/c72FP5L/aPTW/cz4QP22/a/4Dv5N/T/9t+fXcAegB2Sv9x7Z/7l+MvoH+JfL/2H+tfsH/S/+77uDpj7Jfcf7F+0P5ac9Pwu1Avw/+Pf238ov7P+4/zKex/6/uobJegF6v/QP8D/f/3R/tnOj9Vf9R7gP8p/mP+F/p37ef3b//+874Jn13/D+wB/If51/kf71+7f93+lv+M/3n+A/y37O+1z8v/u/+0/y/5JfYJ/Gv5p/i/7T/jP+z/gP/7/5Pu89mH7W+xl+pKEPhgNrTXjJqDw8d5RBlOVK0vkATx/WRHfmMz9UGkideM7cm9TdmOOr9Z7HAXUj6e5xVlkfVZFdUD0a4e5TZGfDbnRYxXRJTZ1cvjSS14il9Y0NJkbpbRBJmrDrlghtiU5d1GUsQ6LYkp59yyhQk6bh3uskHCUU7a7Lprbf4QLE52NqV2z9PZntR0DsXN8GDFF75PidtKRsDXWAKfupfr4hPgylU3D+xpniPm8wrrRchesjl+Iz4Ld3jQAKxDgyWSKJ8BEBKhoWsOCuimGe4mgef2sJJta3RyiGIZMnSiyqDBfftKThbjSevf+8Fc/FItBixNzUiuYF1S1hui7l0M5Zequebigux4xuOzuUsKomLD0Xn9RB0EUb8dwrF4of/2ghFUzb8Si/zQkRL3m5/AdoHVhiaBxaqeyZdlCzBNXl9ULGYhY93jz9CxROHUUQAAP7/YCOZLEh0+cZClRnPbBTh/4VSmam6mPW/qkRmKrhYr/quzb/i+iiEZZscfL6wV3yV0uKibaRQFaOybmnZRqa7OlTOeIbaFUba1Vw1jtsH+w7M2lD4I+vI8+rgOQW3XAZ1ECY/EnKmmkeJ3CycApzZBIr1oKdDcQGmT0olnXY9kb9hteINWTCVODDXaJ7WVKoory0PoUOBpVPRTqAktcgIdyZOVfh6SnKlEO6lNFTaFy/ppjwfCWUDeVKXGnhxvk3d9/1pR7HTxX4QnSMh2yzG4QhObSKnohvZ5vgh8bBLYaJ0QBiRgmDfOyDikUxFGhm46H2I1OIDnvSzB0JOl4b3CsXQM7r4pS2S2pC8XROoVmbDENDhx11vsWzie/1PCiULnb+XtI/ICRI/HrsIPLsfx42BI4/01v6tPj2/4k1aglzZlsSYIGAgaZX8DzuVeh92M/jpv1X9JXaBhlj+cXk+KAOVY8BVqBAh1qBBD8Oo8CKH9tjZela/R09+2TQuUnE+37vteOYg9/B1+aDRm38tFEgCW0yHTDou/fGYre0HpKQskLAfT76JBKDJPyZvOUtQZVgRTMq9uL2TvHN1xWzMejAg1aAita9VpPQgBn8+N9mT7h3Z/4HW+d0uC8CuF1m9PgEiWbJvk5LMdoqHfasCNTFkzNVZ3OWbE1zQzah7LDIr11/obVyjByby2UAr6ujmslORsjqQkLK30nrun+9szylRPIg4TBfPGnL2z/h+0aiHyW+piWDb73cArsHZhb7cjsDz6o+wue5tE9GKB/NqMCyoWiCxdF7T6lunQoAa71D0O4LCw3LRFWloveP5RBxz0XBXa5KUwiONIcsIApH5qH7798qabdAYNSo7g7RiFK4wCfQdSrbDs2o9x8//Mj4KNZrrW6TSM/CzZbz8iaCz0UevWrgPyqoDQIWlrTWv04AVvDmJzefvZPePoWISISXEwATHSA9KhzGYOJx5mC8fKTEj7oNkkrz03YYlUsjYwHES9i4CW3LPtOEsD/RAAP7RH0G87xOKKCfsL8OiBINrnqC4kuLbCK7HQ1oFNmyp2PsMjN0Zj8DA4BJbUOsvBLkELrUCWOruJiDw7c4eMxKtpAwsLMhTLQqeP/FQ0+xKqPWbeJUpqtm9rG8Zce2By4gV0JuiGD4erBsu9vKRbA8+bx+f/1sIBKGW0p5OLd6hQy0N/4+jNGuh+LmwP1nUAxETKrcOEAILoxmH6E8fsgGn1stJvcq6DzUuWhXjF5hHFx3F6mDOAiRfCkbak3OV3gjNrbhgAFnfJAmAgp/FvsvlQqS3JvDso91+nmLZVHevGY/4O4JlPB9r/jcZfpEfy4IQ/At4Zt00C8Zmn1Glj+kyZvC2r8s7xFYELuJRNSdwPt63QKhxwBAdv/Gf3fg9dYpF7EuXL5NKmBOuAAghRa1FVc2G9OraGSC/LkuWiYiArQEITzhzNrlDIv1nYXpdlFIz+0JKBvI7LRiHOF9LlS36POjUV9QAT3cRmbj+MK93Ib6PoYofHycuXFoPjScS9JF1Kz/4G+lUZ9M7Qw9RbzbWUdZzxfS7ey6nhO8Y4+NThQ7e09vP+v+LBwXSaI8/vpJEhHycpPphrlrgBJIwxA0FPOJ3GkN9NGgH3OOyXvJe19NBZ78l0h2/lopOM1cLJCJ4//lWe/fXRA5fllfXNkazgclAlJLLautnJB4u8SnyvITuZoypEE48FkAbcb49zyfM6tSEkSrOEfhQggFhLQvrbyiu2BhcEQXyLQ2Qv8ftr8gJVMNylrc9IRuPyPYvkbtHHj8QHOcyTOTgLkia3WybLd0HaPDqRE1rwm8v2DxlM00nrcJob1kUDbq345/8CK80KtP48fgcJ1bnSk+DMHJ61UBarS30+E6QABb347wGTWko4XfA97wrzKqOL7NPeeszpEcWYcLJU0WlvSmC6Ptt8eZ4v5LTJzg4rsN1WAFw2QPxjZAeeTTAHYo17b+ZaipfJ7fP4fc/voHUVNe2/iXlR9HH8MqR7Ux8G/QQalbZFul65YqcLRdzUpVXOiGX5edk+BUOHzpM1pup8EmplJM457BTgv3wkIGLBuYw02XCMAsnKlI0dt+FXPLJLiXxr+dyrbelenPEWvKddqquxADE5QT8X40WrqCFWpiPHgwxA/zkTSq9gC4BEzTjgUsK7RYP46Blk/cLLcGWGmpYMHdGIX5Rn/kBrggHUpmuIhSIC4KG2G3CJyRi2JPgpe0dg4AXBpyWAh6UQf9l/6R3QE1cHfHPVHqEnS1rayshE66bT1DgLdGnKjj2vE2Wah8BS00XZoIEpm3Sh2YT2vsWQ1WI1iC089zy9UVpY8ClPAz4qeCleikva4l1ESCGnAeRpg9pl5nkqLeFwI7Subea/kD6+tGCAwufRDM9AZkDRQCYg6r4Ln6wH355Ou4ekIV2aP98U63CdX8vXfYuHY7Z66ftpg36c4WSy0GUjQWa3vQadPBK/skQl6MvORh1cfzZzc89VKpL0TspKkcVdNak/nhpiHQmKN6Y56OeCFFHpZW9csTNNGTeAToS4SeaRsML68IKx0EHcDNM+UqgIUc84euOrExigTpHuDlEsmxaQRNzGq/rTlLXnapH5sDCCjJFjQgnJ632RHRkTvoZtyFjW6vYdWSbWTxjRRFSiR44NQ9C4C9QwgZwX28jDg6sKks1mm7KchhwIa4HTtd4om1bMwe0PIqxDCoq2v8LXOv4mK6G5tgP2f5hbbGI1wPPZN9OTt/02/yRgjiuXQlIL6rKnYZg0RBObDtbk1yXh9k5jGvYFAzx9595uIAk0IDlXK8JZvpM5oP61cR0w2NDgCmDrwGF3mEkrglUmWMKXxUVlZqjG8K6aU8zpOLyUtR2W5F1XlKvDLT8hv6tQPHpkEEcndJ/idqsfuY8LROQ7uPpry9Fzd9vcaceeQrhoEKZB6CFv3X9DaCr/w/7QEs1OhTlKTTROKLjxbF0L0jXFz1jsGF9J3krH4hSQu9K6yMyXDTriFbR7YlnYTWmhJw3lrwOUZySPfadz4qdZDCi+VByoYAmwafRlMyOw3ZyuDKptkgJ+PsYyNUNHyu/ee5M1VxD6XomcZdNjCfYuWzE3Ty4e+qa4hwUo6lZpbRhJn7IrSTwCrtRgGBFXZndphciW78Q39toI5DEfPvjA458QRnbE1+aJK5hgL/pxWuDkuZzeTKJ7uhds0X2qYbWxxBfB/pWFtJpbIDKfNjs0tRG/S8BKh9scuvas+WbVfHGxkg0IyYOgL8GS+I46AG3xW5YqEFDTMXl+l7f1S6KJ+RFtPmS+w7nQTvvehxKjJy1xR8utv0TTHONUAn37IIpy1/TL8ZJR7KlC9q2dhq04DniwfOIh7KffvtzODf8/qLpSwYYLf/qlAt7367OovfK2/FPjhmZojNTNRGXxKmAlsECvkYVC0fQBsNfH6dgMlGGKW9mfOhuRAANReruyFP5QbkWRE0h/dcqlU7q+H1e2aLQZyxQRNZJOkdltTuugNW26i3jTZEaPdXpuSTkDpt9WI97bcdBjwZttj6xn+FhoU6G/9mItDuXpxdR31ldPRH3DoQcZBdh8C6PXJ2fn3aP7+xVXoUHBgoiahNnfbMr+oUKyl8XXYRXo6ITmNEEi/21HVJSDsDb1SbJ8i7v+WE4UH6WBmiAMBR/VImt/ClEYdamW96g2Y5MVUIhrDISYbWHZsUmeYlKe+BTGj2+NZrtUqp65C0MnRZtwptu4r1OgP1E7lWR6CQCrpoXEBrUTF9ImckyzA0mpJtKBts7UFEco1OeEiVJnnhrs4xY7ylXhVfL+wELIIXOwixg1FJnKKTTpZqe3KzOFPACdKNF1MC4JlMI3K+8P8qWVWLDHhWbd7VN1/lFIAcueynbc4/v1gNqOaoJDOg9fvEKNu428Ov911Tk6/eF8/gAgf9mN9/1SkLGQT+q11ZOrN/3m9/urt+h/k4+0XbK2LmMD3qrusb7fXp3NRZSPmENPq+4ZNsMuSudDVa5bYYnigxcXmJtqazFbeCZw6jzjpB4zcmXNj6CsstzzULEsuLmjdTIq4PcY+qM0xWpw5xv94D6QvyQmNtI4ANl1Ru5bwKAucjctgMfr5JkLx0205Q+Vc+WsJ7D1OPd4sA3ZMzXVRchYbbiWaqzSRWLTnhUXQEJiNPQt+ysiKofrrFb9ACYeHqloJn137iI2ZxAA/Hm5wEghJKiF732RvI9E8f8ZrznorlbhhdcWqQJ4X2BDpNz3XeoJW03bnBl666JH/5ektUw31VHxfqFOWA5IuE+d+TFh8D1iUzxFFmALJs/XpePa23F3e9Sz1yJyiL+dgWiauH17iqEtZkoHyej4056aHkDKPudYSewQfPhRie/IkNtkmoLFzBflqHZ6RN/0knzK66NDFhjI/oNAgEWmz8M1YjTQa7q24sHxlIvh/6ugEmPr4otFx06i2ZAMXNw8Lwe7/w9Tcl4Uufbj7PfzNDQ6CIgT9+lt/qKhy/E5pBvMqAA6CSUGLWTyt9ZZROF5Zr/EN1y9dY6eMvC7lifSayoUlZdxK+HnVk+ZbzAzcsXV0e/Erf+gzGYqV7O5Fm84LnaWk6cx/pWCTbUsgM9q1HtjCMVDylIGwJVkHoHv9wZZeaViHMf6DLMkRVZltJ66IifQZ233nU3sppGrxxpQ9ZjvK7NkEKDraIpxv7lvL6eOsS+S8emexvPEeY6y9nGIdH5n5fN4/j2RfHhJ99FfgUoPgWMIQ+4Dvdb/402RGTkXFsTZNXS7Q5f90AsvCjkA5t6L8xNcZ5lne1tFpLZikDWFwxh+JhPgD+HeUxeyXxfM6tdSh7y54sMnWfZgKCeqZjul8zrUdO2qa4tFfqTOGM6zdMPNmlN/ycjYVHHfeTUMTe8o3xVUBjZFJBIe3RFQofWTSRLn5Bh4IR0sic5slwv6kU0rrlcf0G/tAOM7IG8QVgumMngT4t3l4ysjdfA9UvpIL7Pyu0tFSeRDcok7I3ef7kqzVxK7/5gCH+OskJUYm5VPqlcZvZstxvWOikWVW1T1YLkPWhgM/k59HTncvhcJMeZ5ZyitzSznc6aAestCdQ1AyYcP5DHaUQ4BG3gzHFlzHNAEjygkUQE15NqJsZXkmlNo0aFj5xK1SgL3WPdF120kAfEm1jkLUZq8ZaUFAugM/M5QNo24atsA1MvZTwHtaTZj8kE8++icbFal6RIWPLRDIromL/aG7Q7ED50Im7RYFpxG0vOxktFfF8QTSj3HdkgpT7+pPrFV5ZbF0wsdqKCbIybrglRIdzu8H+Ja+9jChjvnB855lZo5fxSJaNAb/CEEjpFagP8zSg8Xe+P/dMGcXl7+kwk8RolMr9tEOssi0aBwiTffiFy51eQz0HFL7jptNKe3xkJHE9Lpvpvd0Z6/SfqqQ8U+tOS9il28+fo08Z2OTt74JIK3Cajk6Rihm/j9NNY8jteSH9G0+AhkP7B0/IDEn+Fp1ppL4xYi3n7PInT8nptkVVeRjhXLH1ZBQGUK8rZsNXq4WBOLXqOo0GulWWekJSVNoia8L5ZzWWO/e/qNkrFfJB4LBV3nRadBhEt5GQnJH270HdbMfH6Tqk+pNjk3URKwbdcwjiLYOrhTgz1L4jVsGaZWm/DAAjUNn87CCC2z59LvWxzAwzaLJdkCwT7Ky+WdTtL2lbpwRsP8zlF6PdZk8JQG22txWiRlnBlydCmk0o+WeGyMyIdryffsHvQZkNf4KbKy6ABCSICQLRDxB8Eyk76vUOwgrWP9mRxyHrOmtzk7+SOrOB2PfWY7buXOZTpDXhyfnmnHL+H2RHiEj/uXC1/kcDrRSuN0DOCW0LMuFP1URegql/gneNyiBs5P5LCOT5LowhbcMen/W8US9A/cMbHr58cD+Qr0U/l3JgO/XX5CvDWQw+l+saM1N3hY3blqpNp30AfvxBjPB6F1NCl6/ndvTDJ+WC8/yKynGWZer8mapj2ijmnHD4y6ZkASW+1ZiTQHu3StcI38pr0vSbyhTZeQ9F3WqVo/XsRz0RK/C0wbuN8Fk5ELR7FRXxd8gUR5gCh0GHO9Q8c+Z9a3t8plr/HbV4D2VL8qtf+uUmkyU2ojd4F3pUrofcr8xy9NKsX4CYxe/V5osxW59tgt1ku5p0h0/IEm5qF4tDvABgctB4nAbszjzJ8MtjvD6HMtBd6UQ1uJLR7RC37oH/l/Qwrfe7kIhXEhkUoAwua6bmOxZAlq9jTlwKdj77MToR0dVJmeMoAOiuV/VwjlbK+g75GtUUGKKP2qraYEyl+Z8woi+OpXe3n/ZbvYkFCG4lKICphTDCNqh3S2UtfKYnHD63GOkxamRc7APF6ImeL6wZ7nizRH2NgEPSJSoQNnX7vjCSaWv8Z6n2KRhMH4AuYUf0SnwCMPW0ylTSaYJwj8IK5gZSUmbFd+lH76Hqg8GGm2pRzDU2LTjxalCemn+GN6oJWz8II/9KD//83+O+OgrGCoikK1RiNK9A/ypnqGeqM1QAAAAA=",
  },
  momonga: {
    w: 204, h: 158, bodyW: 160.0, anchorX: 0.4313,
    fur: "#FCFCFC",
    eyeLx: 0.293, eyeRx: 0.571, eyeY: 0.560, eyeRxN: 0.068, eyeRyN: 0.074,
    browY: 0.478, mouthX: 0.432, mouthY: 0.654, chinY: 0.717,
    src: "data:image/webp;base64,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",
    blankSrc: "data:image/webp;base64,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",
  },
  usagi: {
    w: 164, h: 185, bodyW: 160.0, anchorX: 0.5,
    fur: "#FCEECB",
    eyeLx: 0.353, eyeRx: 0.645, eyeY: 0.612, eyeRxN: 0.051, eyeRyN: 0.044,
    browY: 0.430, mouthX: 0.498, mouthY: 0.700, chinY: 0.752,
    src: "data:image/webp;base64,UklGRhIsAABXRUJQVlA4WAoAAAAQAAAAowAAuAAAQUxQSCUKAAABsIb/nyFJ0u//j+iZne273vPd4Fnbtn22rbVt27Zt27Zte3d6Fr03txX/iN+LUmZ3RryOiAnAmHboqoKKxaGrQ64dsOaBd9x7ww5zAlqNAjNveM49t+679gBUsiSKnzzAjtNP+Sa0CsXXDhthx+f+CWiGRHAMGYOZBfLp2aH9KWZ7lAxmFiJ52US47IgMXEwzdkwtvvJ90X5UJr3GVmLHGPjCFGhmxMvFbLHHFm9X14c4/xADe2zxhYmiefHYl1+x5xbXg+vNYXO22HOLN6uXnDiswZB6i+mdIZFeRL49Labe2OIOcBkRneFlRvZp3BS+F48tGNhnsunziubDYRsG9pVeHC/STWT8Syn2Q+PVcNkQmTgcU1+MXB2um8PKjOzf0rJwufDYmYH9h3QMfDePfVKogtdkQ2TwjRQriHx5nEgX1YdpFTCFeaB58PgtjVWmsCC0k2LmL1OqIvAIuDwobkzVBK4P38nhJzRWmfjuICQHipmnM1V0UjePvRkqYeKqcDnwWJ/GSiMfhXRyOKOqkA6Cz4HDRSlU9e4gpAPwFGM1xodUMyCY8AZjNUxpYWibYPybVSV+ORHSfIoFElNFkavCtSnmbyVWbPwxfPN5/J6BFQduA9/msBQrC9w1DwfWsUu3dRmruyQPF9VxbCePrRmqinx6AM0v7kHGqox3QjvtUl3ix4OQphPM+BFTdfd3O6iG9P8FoM33nWnVRT6tEAAOV9GqonFtuKZzWCZFVp346fegABT317JGDtai1WCzdLmvlt/lYI1aWjO3CfAkY2WBW8E3309qILlgm+K7w0w1HJGDX9aRuCJc2yxWy+GZM/4Zvm3mVsEE/rvTHJa7n9bzj07zs5ZDc7BWPf/ptDRrNG6UgzXr2bTNYQ3GOn4B13wrMdaxbZvH3xnqWL35FJO/YKph107/qmet5hMMflDLAZ3+WUNK/58X2nwT6jmp03/r4MdDkKaDyi20Gq6Aa9u8lvcmZMDjAoYaLu20Yw3GG6HIwC61XN7poBoCz4XPwZ9qMF7X5nBpLVvkwGFZphruhLRdVoPxlzkQfHOYqarIFwcgcLi0usSvZoE2HxT30apKnDZTh6tpVUU+PyCSAY9jGaqbOgSB4rbqAi+AQwYdfkurRyCPM1a3BXwOFDNPZ3XTvtU29AlTVYnLwOUAgscYK/vfzFDBTFMrS3xvEJIFj/0YKosLtX1ruDLjlVBk0WEVxopo/BGcYvJIZYEbiM+DYMa3mSr7Sds8VllqzQ/NAzxOTqGyH8E5rMbIaiMfV0EmHdahVfZTP26c/zmtosB94XMhGHyXsarVAGClymJaAS4X8DiBoZrEa08+74KTL2eqxvi4CrLpsCpjNXUH7gKfD3HjXmCsyEIIwapKXFBdLtQD2IGholqNFwHwmgHxAshSe92V0uiL6fHNFwagTppNPYAl9nmCYzc+steCALw2lzpg6D93kmSIYyMGkq2b/vA1wGkzqQNm3+c1kiFy7KYYSL6y71yAavOoAsuc/DlpxrGezMiRs5cDVJtFPLDspSRDZCPGQPLKFQEvDeKAOc9KpCU2ZrJEXjQP4JpCFUMHfs5kbFhLHDnwm1BtBA/85iXS2MBGvv4vwI89Ucx6CRkSGzkF8pYFoDrGHLDeJ7TIxo7Gz9YD3JjymHgFaWx0I6+cDD92xGON1xkSGz4Z314XTsaICDZtMTCDgdwF0DGh0MOYIrMYI08aDzcGHAZvYkjMZAq883two85j4oMMzGjgG0vAjzKPJd5iYFYDpy4JP6o8lpjKwMwap60IP4o8lhymMbuRIyvDjxqHJYZpzHDk58vCjRLFlLdpzHLk8FJwo0Ix05M0Ztr46VzQUSA67m4as218dEi1Po/j2WLGA6+Fk7o8NmaLWQ88BK4mhxVbIeWNxj/C1aL6nVcZmflkX84NrcPjQgZm33i3OKnO4Y8MLMDAbeArU5k4HFMJpDh9PmhVDhfRWITGe9RV5PBzBhZi4KZwlYgbfDHFUkhx6ndVq3DYjYHFaDwRrgKVWT+PqRwY48LQ/hzOZWBBGm8Q15diEYupJGj8EVw/DhcxsCzSA6p9qCzYiixM44/genM4h6E8bob2JJg4klJpMNqS0F489mRgcQaeB9eDyIQ3GcsjpZGZod08fkFjgQZuC9/N4ZoyiXzKSxfFLNMTizSmpeE6eWzOUCaBR8J3EtxPK5PIVwYgbYq5W4mFGrkCXJvHNgylEngwfJviNlqpRD4pAkDw3c+YSiWxNTcU8PgFjcUa+A/4tsMZSua4NpXbaeUS+YgKBEOfMJVL4v9mhjosHRML1vhjeI9/0EomcE8MDOBYhrI5F97horKJfAYAXmQsm3dnAGZ8r2yYwgLAwpZYNlwaWIqFE7kOsAZj2QRuBWxMK53dgN0ZSmdPYOfyORTYvXyOBfYsn+OBXcrnWGDX8jkS2L589gJ+xlg6uwJLM5XODsBSpRP5Y2D2EaaiSVwK0DcZy2b6PBA8QCuZyLcdBnAyQ8kY74QOYOOyCTwSAw6Lx1Qyxj/CCya8zVQw/GpOKBwuZSiXyKedAB6blExIR8IDinkCU7FErgEHQHFfslKJfH2CCACP9VgsgYfDA4DgO1NTKpRoi0Pb4HASQ5kYb4Wio8rCIZbKz+E6weEShhKx9KgqelgsxiLhz+G7weF8WnkY7xNFjyozfx5TeaTF0BMctmEojcDD4NCzOL2LVhaRj8/opDeozDwtxpKI9vlCUPTr8HNaSQT+DR79O2zDVjm0uDM8qvQ4jl+VQovnwaNS8QOXsVUGLV4+4KQaiLjLGQogBV7uRFC1ijuXlnIXI092oqheBDuQljcjt4cI6hSH/37OkLEU+PE6cIKaPRZ9kCnmysib5oBH/R7jDiQt5igap28GOIxGB/z4SdJibqKR9y4LUYxOUQxt+jJpMSfRyOc3GA+H0euAb272Mpks5SFZIp/b4OuAYjSLA4b++yBJs9R0KRrJh/41CDjBKBcH+LXO/ISkWWyuZEbys8vWdoATjEFxAGZZ79pPSSazmJomJQuRpD281/wAnGCMiiqA2Te69B22RzNLqRFStGBs//jWPVeYAIgKxrI4ATDpZ3tf+rKxYzILFmNKYyDFaBbM2PmDWw/7/WwOgCrGvjgBgO8u++89r7r7vRF2Tymm3mLo03pLMSX2+Nkz1x204bKT0K4qaEhRFbTL5Pl//t/dzrnshTc/DCRpvRj7jr0Y26e+88btF1+w7b/XnG0C2kVVBM0qqiro+vXv/GDxdVf/1zs0S20pBr545InHHXdM56OP3O9WhpjakhmH/7vqj1aZ/N1vo6s6p4KGFhFVdaroPPt1JFO0SPLG2dHnDBeQjBYTyWvnRlcRpyqCLIqIqnrgt9d+RpL2+A4DUNFePWTLZwJJTrv+t4BTVRERCLKrAsz/y7+s9+flBwFFnyIYWuqXf/3lunMCosi6E3RWQf+KzqIY6wBWUDggxiEAAJBpAJ0BKqQAuQA+HQyFQaEE0k2jBABxLGAaicOLX85/zPnA2p/DfkXj3qb8yHmn/t/4P8ovm9/nPUf+jvYA/XLzw/1y90n7meoD+gf4L/sf7z3gv9n+3vuW/wn3AfIB/R/7n6YvsVf4X/wewP/Mf8B6bv7h/CH/X/93+0fwE/y7+xf7782u4A//PsH/wDrVfwg8Lv77+LP7jewv4j8x/UvyM/sf/X9YzpK/6/0V/i316+3/2L9lv7l/3/+V8h/6jwV+NX856gX4d/IP7V+VP98/czkaq7/8v1AvXf55/eP8F/gP9j/hf3d9oj+Y9C/qJ/gvyo/x32AfyT+Zf2j+0/t5/bP//9Xf3r/T+Lf9h/y37HfsB9AH8b/oX+G/tP+J/4f+g///2u/yf+7/yX7xf7b2p/l39w/2X+J/zH/k/xH///AX+O/zX/Cf23/Kf83+6f///sfbZ7If2q9ir9WEI3H5T1WIHq7UBYsuHJNa0tnJIIGshQmrAfXEI6MZP0FQTB7evu9k231Ass4BDwyoHanKQZEYqMk4mX1JsMwsr75+qIeB2AOj5CgVq6rJoPileXhqgTnFuETNCc1EDkHPrb3LWb7aCxoCHpvnCdHKhl6/N411HQyaEWVTYtbpmqWzy4e7tRTZQhk/bFvEgT57aPrx5erftwryAyHam3WKuq3ccYgPvjIfNcgWeW8SCVSwy/dce67W4IeF3y3sCyq7D+7hCQJ/89/5oCJl5deK6s/ltwqJGeuNC5u/51tS7tzRmuF9GXaDOGKesdWZMZNvh4IgpYjKevfeUM31Jn/LP/y9qEmvl5+TKb++462RrSFpgsO0+Rr3wiA83MujwzBqCjKmnTTle6rbhXRrhxhh+PmSXMoZdIQte9yun73Wi98CJnxxIhmlm/sYzPs1AaqXWGB9qpyhjva6TxpeZSl6+P/NDBozrQBtFWBgh/JKx2u+Yb3Ds+ZOhXKXhYxohff14+D1+ZQ8nn++Kzlf1OF5jwXIs1ePk7pgswJhUFV7wZatAl8jb0zFej0a0ZzRU2eA8x9TYCJBO96nb63YqaufzPPyXYbcVO8DDaqb/d/QguEA2oK4ElsTGXt6zYuVwAPW/PzlFek5/k68iocvt7Sn2IAZ6VyaRAAA/v+PvPMfZW6JkHaqFy2m27n/qwHbVS363YyFDOLkRCHDm38mxVIHUQaKVUb4BGJVNeGdlYGffnF1Fp3kVvE/BfZ/LZWYoIyighGZvdvWKpL/cRjXok4cQNG67q1fbU5TfMPDHHbBlScj7JrOpxz6Uunw8G33X14ZO2xCx7qLqZn4uudZE9axZFh5z8KvmfVJCAhGuM0psjBmA9+rlfaaR1mju6qLr6CZ5ckjvstTBJccCMN3Dm3Pavbwh3yxjNwEnO6eP74OBSqE9wfTmQcT2lB5yow6ym66Y8YFfgEFto5eNVAIeGrOPVqM1+A7Jghr0I4ykyOYs6ENvPnQGeSa/hrtnbWLqy+e4l4HdAE4pemAE2G/DrA8VBK1UbeBMULHx1UzHq4fZnqSD+TfYP/3EL0c+n4649tHub/iUW5VCA+a2PeIqAWuNK69WQ/pmY36X4KPjeC1r2UpZ5k40JTlxRUArYpQGAg553TCXidHMBqguOuxDzV/IadjH8SPlKbm0LQP+VvVy3TPMZXhJv76gOzo+U6qKMuiHcgE39ZI82tA29bGPM1Hr8bM5/CkxhZQur1hcHqL1qA3sG4TS9q4LJnY0dk2vk/lWLn7SPQXTbuzOqmugXlFtDfdhFLUeFfAM1DqbxoYzj20B6q0Z5y2ZYmyQNRyhi6Ycr5NwJ27l/opGQKRzgyb5H/Q1k6o0qfpSw7tYOpU6wMl6BUwdgXQmGZxu4Z11t4KDIgCus/RPV8Vs0CYr1nie5ugmfaEMmAt1+qoBjwvA8zwuAonuoI3nSF4yc8pHUaquyxPuarlSNXrXGMwADV7dhBHmX9uGQTnb8iWlssliPN/N5RGWPHO+Qd5HS9HCTWPYq9rO6Ulc65sGFdhyYS3HTR/1jOs1MzPWfCIsVdDsX6Z00l1ahqnaGLOWjxKXl6O91S6FrdHcrQuhcH7ZcvUQewDW+em9vR/F1QyvXF9K/xC9TWzWjzUy/YwePl4wfD/EVHzeIl5UI3D6FFvt16LwbDZBoKahmlMJm6upFMF/9feL7zPnJqgGUtFfAcbHW1PdksI7Fvaneq0/TqLq0bDZ6vvf+SYtv/Zf99fUjqyvkhUHO6nho7RE+onXev5HsCO8hGwGsyd2yRYbpKeXVo1JqzdmjMyERzT6fD1Iu3QrdCPxlEkzkkD7VGP0VqeTbEAow6GymV3JVybuznVQJxISQVWJKxfj6LP4F8ll5PxuvIHbAufKJU7xWlZ3Xr4ID8xc2/Iw27Uvdbe9rcl2RghniE22+7Uy8imq+3y536GQbVUD92U2rrNYLJKIEKw8RNBEIwWr7oVgsrp6m/yKLy43Y8MonYpmPxdM+R3uB6EDyjOFWwN5uaSmoUbt94E+6T7H9pSm6W12VNSVmhQk8obZQrOGV9onYGa09WqcS3y/EzLbRQh+RpiN7JksijXYn5jVgQOKL6790MD0QAIMmyq30F9AYI5OsIEJGO+ekOrrD4wpHM03054sC1XD3QFunNk2r8uh+BoBfhFQwaTvc+ULv4HpwERtBFh65bKsRHFdc8JgDRBQk/r7jQbiWWsVO7V0WuzpFy3IOQPlAQTy0azomy0Sbic2MLxs8+lYzOpNtS3QgrKEq7Ok6dsB5nwTUSuKpnnB8QFN2nIq8DHP2ZoDc/rrssHLWhedrQPjeor0d3gXH2tcSTMIZT21RmHZIAPTQ075MUslPiN8R8T/uUDa7Fi5UrWf13/Frr5nId7CKO0p9YdAAbg4WJOUDtqXEhUBgpzsnWjibN8dvMQfmIEKKqAhpZGAKflwGPuBu4UpyUPdrjRspoAdzQdSHWeMLN1oHh82C6mrDbgaSiTz+O14rnu/4ZUZcRXfZTkRz2TkwhOUDosV6ows5S/NfP4MYqUNo+eSLjRpqBxEskSHeOzpyD7hi7L35e2oY2VLWn7PfA9oQYcPG4Gsc4VcrBFeegyoxEUHE1zhcAchH6XoRkBkuDaMm/sFk5CYbe8NSJtOlrytUzqgMXwoyYYkopW6LpFFXmlpvbt4e0cZGL5DaZ9vAOjqJvJxZSDu54nnJTQpv7CgcIPJWNJKhRXz1go5JAS+A3eXiihPPkVPP6gIKpiKgycaWRslHz5fOfVxIh5PkAqP/Ccw8Ptq1ThHCjHm6z78qK66xj+m4lL7VkKjgGCN/xsXuE7JbdoP0xgE7CrHiNxUWEHN9ePiY/t8OA10jR8l87v8KQ7UqCxKq188KP3E0UKPGfLTYvtN/zolDIPzQjjWtUVQvCWWJlhnv2NZcM8pP5KNlMDg+8vXbTE7HcaYXlsCl3brFDO3hs+rCnU1LOC7N6IOlgVon9bf0HDZiTplN8LwSNGFBIjUGF+E5HHP7fUUivIZkR6mZUB0H+xK62dq2d23bXywoiEzJ05SDolhXOCEP3/G4moTHG2BU899FZbWWGqza5d0ZEm25X6l0VficjNyCdqmFIUk21vFx9/AuMmV8D3bD1CbDa0oGQoFk9an6GFIJm6yd6asIiNTnfrIXScOOigbPVcjX/uTtOqECBq2y24wIJcjQKHF1R/jnfSUG0gNjIHYlgOQQ0JVF8zRNIgmYwMHcYdSr03BhtCp6TOlC4DeSrSLepzYmIoLgtcmkrM/ylzzzuxX1ySFkTbrPre2O7qZ/rO+HYsn6DcpageUJl2A07pAyntT51IpLe5olGc4+4DH5v5+gVFEH/INtQsM1jzvuEb4cddQvwj1LRsfm5lDNzzt03p8PsjaJq1jCc/kkvCXLq0+ncklHZlv5ZORmUYS1hsZgwIlUmsrieGqKxpyeL/e76h9NsTkBKc828aybsixdJxUV6lrEH9GN1tLEDGCN1W8VRePKq7iKlqAuwvXtH3VM/+BSMd/Nnc2FIxm2L/bLXuGaSMqDfxF/tppbe0gQAvv/ou13Nr8XX4SJvwI6Qv/9DkW06I4cvkyd8dd9QMsKfrqOHzXu7sWkfz975Fx2jlDSCAtqRwVtmoMz5yP3iSd2vuRmlQ8RD6Qo9SIBsbgqGm8t9RmYNPSEs2uaNlFdH9ZerejyYvnki2URCEAOKdLpdonVjGp7zjvb8jp3DPqHlG03N9BQcV7dnZpZKdp8tmq3cuv9XJ2i/s0mEVhuy81hVahIOHNOSxAnvpg47vRKWJstL1zNdOAO8MO1ABNNKEgOCKFa8PuxwlooWboDbcnCcHbXIX51fD9N8MdecvR3j+Dv283aH4WN0qANQTmf9Y0e4F0W2JyVOL1r4r3M8r63FZ6p74ZsfaVExM72siH/jNGCkndp62vcDw7t38tMhx4wvwZ7VFHzroKnIQE3k3+aW2eb919DmkRllP2+s7S1Z3p3ld4Mg0/RdWOqxEFhzluJxQjnAIrzFR/71nJzvw9oDRwMFpezdui2uSe8zuNF6a+R1+VCTXRm0F2t6xAcoUkiZ7hjqVmf3W7TsH7uyoNsxXD1K3LSGATaFAES8vQk5d3FYL9gtSE5OSUUFsXcUqiQObhWCiG9kiFjEoCuXUjCpT7Ph1vQ8U9+8+FkXpTQl/A3fE92uAls+zcOhu3M7xs6KbVTnD/3Nbf77ODuAjyRoGh/XW7J8XzBJcYcl4sHNhxnKHQ+fnhdseDaUPus49aPe1Uo9oMxhyM/SeT9bigqDZTOOLqTbKy/fb85jYLxQ3j1iBRf5abd7WmJar+8UX/zWjpCjQLamLGQ4lHWeIKSgF8BG0wFmu1NsCngqY52nS5GAGD6ptJeQHwIXIn6sf2lG42P2pxkbhATpd+ioWHzxuKOwZPIwdwRMm1AvjhRDV5iT0c6MrSAtaTtLdUW6yLYWxm2JFwSLMXUR/J1cFmSG2+ryZb9thR2qXHZArW5G03KA7FhVDRwAwBsED/zwpve1GLUqUiCC1rtJaeJEsU2WdYRFnNSwoFa1wjzBqGN/HmLcQjgbIRzbsc8gA6DOcxBIuhmJC86bFk47MD/bx4eEZsDUKeQlIoAkSCrRxirLG1b6CRFT2ppKiIDcAnpxL6LiAIAKutTRbuY49AwJcrfZd1CdmEKl1g7nLh6swNpiArnqktMFkFFTTanZpma2XZqsGAyVNWgdPn3GhY+7weOxcyyqrYScdFYHrkDr7RfiRxUpP23mlITsNNnUyd2bD9JcX1WhrgaFhrQvR65dgUP4qlKdn/bC4tAq+TW/zPLjIR+/VMFLyukAFwTrC0w3rcqj2v2iz6dnGaxoE2/tIKloFErjc6O88FCH6j6mRqb4DEKQqqkdtVrG+KGzrXdc9upg8zezQ7MrB3pWE7xrLPziO/bBdqR7brj3Ta7biXjfi7KxZ0d9ZZhsnztORFphxWtVZZ628PWANjmY3+qP8Fhts+XFvNs1PaB1E6QoNKn2/zNlUOFCFysSEEW+N/krZ6Mi1Q184WFkENZ4O3BTCZ7eTbmOKFoh4uhyel6tjfKyDf99KCTgLN7bwJu1d8JNPqm+Zz+s0feSanHpoW2r8pbQc4N/63X2/tXZiaOQMaPLJang/VsS5dXfgO3tCt2isOvu2llgMI5iWUQt09uhkftQ5jVqVMNneCfD/LL4sFVKEikrT90PSBRqT+Z1T7CrlA+DNPI5mv2uxisyqXfHVd8EwnGh8fhkvl48RkIeyml+TtyLaMYS2advjXNQj4lTEXJ7JSDd2GjurpYM981Ma+nYvY8YbvRLg0aT9tWS3YcHIfbMB6WvgJgkphqoIKlB0q7BpJ1QmJJk7T0IJjrftxOikkmzBhzCj3cu3tpxx05VgCylKbRkdxIak8bu/AuUqC+FhNJJpSdyYMMHsfJxNMqWCrWrHXmsNlpSolo0cHwUNLyWkOHbR0zZ6jjZMj/nxPQic8uzQuWgNTW2jmtmJ2i7xp6w2gX0koIbBKDHERI9x+p4sPBpuaUm2lsldKX06vN/dzgOguzFBdkeQYDsRt1O7ASq0nXD2DrC51snJQBNBa4CNxMgfB9nJ3aIItxHkhSGMeFezTATJNomnc4YNVE5iYEu9ogW7oOzzdZ0XkETNrELmHkX1KsOSi/AKwEm5eqQU7wztFmA5VJDtZUacCk9GPZYLvZ/9Mzyx9Mn+QpdBbY2awmZkegwn//TIFsxPM/zt17x/A4VRFrSTtPfscYKw8EGvSMHs59XQuMpOeEAoGyZglxunKqZuPDYuuARUMq8gPWVo7+QaUHQ4gLO6RyqtOnPrH2RyELXywhXQxMQgGRfAOop0QzjhJKTO4pQWwq/4o5v4EYfx9KyrOE492mCflE19kwGNNoVLbWxyvhDDdWO4BooVLOSo6hVUnAD2QMuqxvHbI4Ic0bpjkaic+1teOCnu6aSOFlCScx1eLTcML7RwYrJ7tKTZb+NFaVnNT3rtZ4tqC0BaXA5r6EsP8sbx6sXwhQMGAGRLwLAMXXxSK2Av3wn5md9um9YfS27mcOSMZMtlyVeBUUlK6E8oJ06qRvIg01rZhgR7lSLO1zv+U2YSCb78lvDjSVXNV7YeSPK5XwBHTNYoMtDUcB/OzAPug3Mx1RQ2yoEawauwqN/UII5HBStU+0MuQMLkKKVjilrypmtvO/WZjOuf29bsgoEPvzX7BHJE6ZYfAfeKrhZatfQvNy6IR4MMOgwpuWyPWx3wbatqlarWLygfxoGNiFra6lHYgfQlpj6AKqYlI5TuFGTgODUbdQT4+yvWamKiOkw3x0P2gK82IkQHAFVYqVHU/vxYhUqiAhm669DsG4YdUf29NibWCtVqN2X0SVgEQb9H5zpvOb+rR2f8YtSf7w27NnV3MhqCPcvRkWRghhoIcQC6E6Dvnn3Ra7eElAaj24tHhGu4UqZ1gtI8qqilcwEwb0mcq65MZn/piEF0buu2vohIGxff8uxOVLT6b2YbPIsQaFhrfGe/Wmpe94qdL69QiMgo5Vzp50fVezx5WCAkpw/IRs9Wf9siVWRO8MeDDR5DXuUbelTI4xhMxuqYaK2ENlY8TuSLa+/Gh4hAnXUhCzegvF5fbgxbCY2lWbOqBHcpIBX8wpbhLjeuP+zYTkaX6HStz95fh5w+W6O6Ly2yQVcIoz7GZ9/uCjcpgQw0l8q/RF/vGWxnS5TF5dP+e4jfECcPmcDbprhUV2Sube5gRhwvZsLrm4ZoZUZ/rHBoKShV2l9vOtqdWpGKeI0/aTmhcGwgfLGuRE1L/AVk+rnaGr9dySMGta+msy0WixlCePZOp05m/AXQW7+7ZG9Em/Frousd3t+PYP76Jtn+jvBSzIn8q6P2M1pPq9thySfXdeSpjTT+Y3AOV7GvJsNAb+SzKpI0uKnm9HU+nXuyYQBZsmwffbqTADpHDnAlgMriGjIoJZL4j+kRQbUKSeDbP0qEmDtbvs5Gs9hrYZWScJl5PI88UAlGOEkRaGn4ZzJtcOeFmLSfKcQHtdspgAcR44+us6IZTTv5Sku0jjzcBt71AJCOObH9OUTiVAXi0cpkjQ/NuEmWuNOOObnJbCuSbK152OY3acpmoa2gcDNJ/jGBtxHNF/6czS33Q834l/7Dh2EiSLMPbbam1BpMh5KhK4HeHklZmDuvySK0qqF42Hl1OC9Akw/NsRVnqO07bGB9kyll3kTpL2/aN2Ah1qvP4tO5F/Hk4AkmGepweNPW7Z+WZ9Wo289Z70nb5bCJxV1algm5K4Iun4DzdySujYdWQ8MKQeosnrb8aHRoEgA2jkAfBZBqvANOQEiGnNAKeras87rZCNm88eOS389T5V9gSIIjaI8CV7+aSrXsuS+AGyEFh0K3sSHdUnoemsis8WjrKCK1ZaGKjtZCjY5R6Gawbm5s/GyhGcOpzsLrINaPcn4aYimEehIhcycApnQJa/5E5l5ATwt72PNtRJiuQBCQpYZc2LoaMQqoosQdRdGYWG65loIpgcsHUhkCnY7Uyfy2tcO7pov3rGOLuarq1nT0N7kX5xo7Zcxkcdt6fc1BY+BpZFcGTYRJ3I5Qc3IHntMKp5eN6Ye/V3ypbIyjsrqNftOP14XTu3Nmv8g/TSRItaM52eCHYJ6+8y0QNkdYFkuGzHjo1fHCBlhv6v20dZwK6VYVHDimqqpFXDx5Zs+/ic2TiSMHx9irALQthgb/t3GG+zzafq044N5NqfDk1tiomF6hM7K7YDdvSQP6YC4ypRnDfQImQFnO+XGTzihC0NnqwtTKVsoxfpkubuqhJxfUTG9VKmJ/tJw8Pv9J62xI0TwvlogvLJGMOGYgVqYFiK2DyLZUMozlMAJZqgu9GeT8b/p0qOFg65EBSJPsvg0zH/7NF/gWlZNx/lpxxzD35HBlOPezn7QFJfHY2pXVBi7YftnjmcR0XdmNU1GOjlKoJUst9+DWr+alnyCO2T4/nWWYSgok66UakYrVGmxbCgYK6mCgZmzq+Q1gRPIxHwD5iFO1YGqYob37cwyxat1BxSbfUKm3IxwK2k5xt3hijz5Fjc2VFdfecto8iGAUV9nygbmHZKPJjPHzCXLwSZcp3kiYNC3dqZn1ZFj6vRLZZXOEOtKOPV52HYUAT55cJUPm3eIoqFu/rF7NAeicTpGTi5+vQp0+HiBV3JonluGOtKy5Lxx5JmVbIo4qHhUjtOoq+Uueg0qvd0Oe+0iNLdVoUPlaDqgywmZKuhhYwn8QO2X4GzZWOlt8zRyAKtn47vKUqjeOUpPmbiFOgLMAYMGfLPaSZl/1YSGAAwwj+rJfhAnWX7WpMTl3Er6/smdLX72VaLWw2DcvAZgR9hQla6McPRRd73jl09waLgXGr9s2AVMvB8kj3IFH6RXRmu4brxpy/NWIfFDC8qT8ynn8l6PGBuF871Gk/a7wjXMX1hCqLpKEvom3iiEHiz+xKWBdbDsfQzhGAG/s5+58ts1Uw6tF2CGWHuugZZ97kZdX5Ys1MJpoQG7NzUdyyE9fkK0uA3QP5wObmuT6gH0Ql9qcj6MzxZd372PWTTG096oZfzRbc2hQOrvA7xD4AGfqFu2U6DottwWRVBmV7dvk+IZbOqHKdmx5H13OoMOppHX6cRsdN+TZ9W2c34Me8gvHe7gUtQyW/8m4uCu6u5KuxG1v7I2nQtS/k4Y5yaVgDsRwL5PD11ckjbcVoATcfSowv2qpnCA86aaM8j7oEj0oAi/w0vCTxGmW7dQEfjRoFxUA1gpSOu/YtkEP6H5enqwzcogMS579I2W5Rqp9QqEwP+F4gc3qvJMIJ6uoEV01bbtjA9gVxK1JdjkVTMxE49YOkfa2Bq6LJw+59bqSLuB0IhUx47td/vtljLtPuxRgDc29MefKHlmW6569Ipg5r/N76C9vINW1DHqpTZHLEMriZ2CaHNf448s04piWTMufCxgJ/JYf3Hu3ec5H4fKYVN4TBLcrk40fJJTVnDwCYEnV24348xIxGCVV/jh/3UqqBGJYYjQxIsVIDS7zixiJKjLfkrYoWQsjbBuZpTFFzXB4hv4SPFgekp0qLUh0HPnxFF0dDX/AAdkxQHuJ9Ht0Zm1kyucrnhgGxpbOG/DmMUseZtwkJn4eHcz0lM+EZ1eeUZCBHzQCuwdUaRz8L8ROYcINPWJl8uIkE0X2dpWgFh3+a/iDlx2ux0ZnCZyNZYkM3du7E9ZE4g+KnVIwfQMYmc6KQMV2dgz3unsy2ppuleyas/vG8jzeu+VOY4fKL4dSJpEQcNandqodxdRvB6yk8hLbdb89wOG63BkusfXH2HHKQYUph85HDQAv7DFJvUJVg6TPpBOr7VmuAGiOiVDn/qFpnYwP23a538h8kfDhkLeGAsvo9mhuw7WS8tBhycqNwqRvwZcPkmhnlFCaMXJyDZa7AsWAoSGdMr2bMcOEi7+pYqmi2cPZnlj5Srnuy6MHoS8rCAOabRAWySzY43hKjg5LGnibH/b9z1NtmU4lcNrE7Zo8S5uuTAZdnC6xSswppSFBIRGhjJKGkHHPvwMnXg2+lznp6rWBvjobsU2YfN4aghaR5MnmD85xMShYOiv60x8r+qPqcoxU7ft4zTnaqreBTV034Q6+gPtttyqnrHobx0r7GyzBKxcm8PivosdvoInCCmRNcXfW36VnqWKdDFxCze9RsfC1iL27JB28WjpUm5inSZRW4q9BvvX+AK6eQv7memMRcvHNPDgclYi4T0tFJbBUZfnhrSo0fXd48UZbE77OmBWFsZYvi3ySms27QaGVlS3wSy9PyGEI4Vn7Yyer6+KKJFreB3OmNe8krfzjAbbNTvxs3MnfNZmnwkDQGm2eguWkb+fY91j7j/Rn3raKunsqF4t5mHKmBv25vciPWBSB0S+Ed4GPBYydVKQ8dQRLdwkC2Yv3itLB6cWFBIYs8ZkRJticC5PDJnA1lnvLjYGLuub9YGpbVlpWjeo0X+ZrQgEFnHOBkzz+RiwgEE2fzkPV2xTd54+Z+7QAgHOdtZe7zTCkAUz7hO2lQjJQN/uAwFjo4G4Q5Ro/wuELRviTHkb19hMFjJz2rZZ6H3yevML4CazR7I+p0v/B9wAAC4eMzJIVHyVcMwPfh0W1cxoFuaiOoBjt/xkZV1+kmbhdjTjkK+GnAYwPZJfbYP8psLInIraA5e3AGmbJQ0xcotEaL1F6Q9pWhRmfx71prxuZw3ixutYsQfA0L/Hp9FwN4C0CJKuV+IauoEb2QIiFBlvKA+W4EH3YS7ZfK7yO0bdjdTTFYcQmFVbtj+4M+UhIOlFL+wv1+qRGfnWsfrhG4kxroySv8FTw/BHIU8Z+Z+D5mLiDOrnkW0AWLr/61Da+vBDlBUkChQs2r9ksk6GOur0RNA/xpeft+zywLN75BjPq8UIhPT0fGdxx+uI2OI7+UfVzTdn0SRgMugcfRipl0N5ax5LqO3/M2jgwtE0fZ7QgO1hx6uSnf5AcQdid4Omppo+WMuRBuuCNeTRYp/jt/jWLy4inp/wR1eHy4hUlHBmkFq/rNkcmOYNiQbdbbHZXJZKK5k3YPek0AzVumL2cNM1rN6q7xLwGer2JPMTPFxTiqguB9C6E1JAxq5/O1SfaeITWaacz4xqduQ+D233B27M475t6x7bkawmTtylHDtfCNYIyi12OPkO13V5pfUIV8gWzbDCUXpJHZaAttJG0ePOe3Jn1oFm79P0SAduKMBqWykPR+zHVmoOrwMVjTvdHNYmD131ucvQyggEk6olV0QJ1Ru/l7omZxQSrY5wJ5eif+unGuNP5d/zZAiVeNts6Vc3iWfbAuxoWq2Zyp03xktuO1pjsnFGUVHxJXfrkYR3Qa9PJahzinoMHUL7w6U/cRjTczhwAR6ZqN2MIIBsHCqLfryCk0KvvZ2KZbHv4KsxJfMeDf9WYocbCFLkU18Hb7I3VTX+N4YRGVmVI8joMqqXbKCVpw3Y9mBILy2KO0jAV3OPE3J7jJoEgI6hYMFfPkUEtHBbMXsupd6WZkieyw5NUy/4YVW8X/9vKHufm9OYgHQOYAAAAAA==",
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
  ck_cry: { w: 118, h: 61, cxN: 0.5, cyN: 0.505, wN: 0.72, src: "data:image/webp;base64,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" },
  ck_scared: { w: 94, h: 75, cxN: 0.5, cyN: 0.5, wN: 0.44, src: "data:image/webp;base64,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" },
  ck_waterfall: { w: 94, h: 94, cxN: 0.5, cyN: 0.548, wN: 0.44, src: "data:image/webp;base64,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" },
  ck_grimace: { w: 94, h: 73, cxN: 0.5, cyN: 0.5, wN: 0.45, src: "data:image/webp;base64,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" },
  ck_pout: { w: 94, h: 57, cxN: 0.5, cyN: 0.498, wN: 0.45, src: "data:image/webp;base64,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" },
  ck_brave: { w: 94, h: 67, cxN: 0.5, cyN: 0.492, wN: 0.44, src: "data:image/webp;base64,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" },
  ck_happy: { w: 94, h: 75, cxN: 0.5, cyN: 0.5, wN: 0.44, src: "data:image/webp;base64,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" },
  ck_pet: { w: 94, h: 36, cxN: 0.5, cyN: 0.53, wN: 0.43, src: "data:image/webp;base64,UklGRhoIAABXRUJQVlA4WAoAAAAQAAAAXQAAIwAAQUxQSEYDAAABoLRt2+FMXtH9PO9blbZt27Zt28Zq7JmVbdu2bdtmuz93d1BJ5V7EqUTEBCCjWDekgLiCYjUhRUYTchQFFYvUhm0AmCIRAN1H9xk2bPCI5gDgaP4EQMMZ51z54NtfPHrNYkCKQTHjyrt/rfm7rOxQ5Yd3Xbm7BSD5MgjNfOS7CqYvuxqQwqk0+ZTZ//T2fORZ0O3TMMlI2Cdjxz1eAC2cwTR62URiZPSeWiL5wAiPjEVIHq+qIsm7oVIwkUFPHNn3x1/ff/HV59/tKyMZjXA9bG4OltL3E+R7d102f+aMvZfe88JQNSi8QMcO7dS9sdbShoMmn3bnG+TB7mJyM3iFHnnjyhbIGIKgGEWQKhCkNliyczAEuSuWVPK7dSHAWGut4yoMilOMUVUREWMcAwCKfCpmrmwFsSpIK4IgilpjkF41q7SCEmoBA0AcJ52ooIQKGndA6RZc8/1vGyFo+OL9CikOcVwtEkWHK0nuEYPnyPsczZ/aLBTZiuM6hTAYse9E+IOZLsb9cyzyXUvkXQCTQVFv7yk9RdOkSgFcvELyTNTBbSSvhs2XYthypFfp8j75FFJE6l720EkooGLwqpWrO6hFz1WrVrUVzZOVOQfC98EIIBJ6hOFYZCYsIFhCci0kb8Xq4lQ/ykcVAhH3loSX5FY4AOpFfK+6WUGMtVYBqLVW8yamwY8M89YmFjDYzFic56kDYy9nPLkVgqBbbDuR9LgIApW19KO8DI4Y/MoYh8IEDoojTMZ/aYu6Bicx7vPHWUDdm6s9ft0WEjzXXUSSFX/eduGLXjJJn290XXyY9FneGxo8YB3JBLNMkmQsQY/D1AZMYBefGWfSJxNMxOM+SSb9OEnGuRpGg2UxxmfCJ/eFGWG2FZd9SZ/7eiLgFvMZJflwhy4D+/QaMvaiWMKLld3YtyNan6DPQ2+tagoJkCB0XVn198uQuWG/gQ1cAIK2n9EnoxwNCQ4gGDYPgKiKKiwACFSh6P7cCZL/Tg8WFLACAAJtDRVkFNSZdfq5ZwxC0NUg4ym/XBoykz+4pz4EgCCtBi1LOUgeORImu6SBWMc6itK5jWEylviuaboSK9LyE5L0xkFRigUtV69YuXqiipQkCIIMVlA4IK4EAAAwGACdASpeACQAPi0Sh0KhoQuMg2YMAWJQBn7Mbt/yZ/PYO9sCMBtgPMB+rX66dij0AP6T1CvoLfsB6ZvsN/uR+2vwAfyP+vf93NAO0L/IdGN4oP/ogXc2Eb/o2GS/1XxYY7f956XebH8i/s//d9wL+Sf0T/lf2vtKehZ+rBCoUNEy46sNDpfOPltwxDqLPUY08CH48gAnO5Hj8P6JY2zggRrztw9h9b4ahAGRDd0sSmfa7f33axfxtTdb7yljmn6e6VWzZuHR9SFoAP7rbwGcDR0iiHtZrslBQGaNE8XETbKHYiXaaw9fV+c7UJ891ZKC/1QZwm3BCRWB9sgseAZRtNvhq/9hMqdup4zcCQqFgVVp1VsSipj4gqB89m9QWwLzdAZO0fojHIstyQIbtNLoc3PvFUBJ2Gli+sm1YtqR0lErN/yLtlR5ywC69STNJI5mU+XLlC6wm0GPmpeRTzxk6UOAmtpvUVhzbrPkZqG7QXkhyht+AtJopzr4zFZxq8e8/iDZjzjlSzXIivCIdUEb84hNl82cTG+wvXZtkUPxsx4idERO+Pxe5rCFtKcAr37obH4mRrqfEa5nxmzEgLZdwoUVcVstdm2MDRjpqfpmhGRcglmyuLov4eFJ+wLRLB/2l+ORUPKNqyei8y9eTq6f/YtVuBA5pDkeddZf6XSNEKnkz+vf8uYI9vxDrUIVm8EE49dCITXgymZSdGNmGYYLfeIDFOCvMT0NXPczc2NFRqvTjKdMgrkVjSM8AP9FArlZthfQwMrg0rhWOM3fB5cOYpU1wlKkNbn54renfb67BnsF2v30+ZwJo/zeSB/aCWdDikV/WAs8KzmuFDC8zqPy/dmU1ZHQj87py0T/A1GEb93SjpYg3E4ah9rslZYHbz8/g5Y2XPHx5L90ykxM7frDOPUzZE1HBw0pOHlGBEHD0OZcdczN8P6y+EgTX9J+8WxE6CE/vOxbZI/wCfON//Om/9rORHQuy77z3lL3dgxhkGsA6L/qJbR5Mzh6wAKVVUtQv3pks5/O5PKXX1j2615FFeVDtuj4psPNsjhu56oDJB+kyXQqflVxjghD7MW3fVpq6BkXoQjOYwZvZMYBE4+oqxbOeD5cDl9qcHCrbt2nWuMoD9rZhP0+nThoWRWI8Of/LL3tRObicnQPVlVDxZtMA4t+1hjKiyMDSvVLcTtFsveJm8rX7lFP5GD/kX5n74UUt4cNmzUEs307F+uX6HqPVPKmwrUTwz4CnvNf7HkkDBwdjcAQyb+adDdyciIAfuhHPj/UgteIyiVIRFteOTMa5JXjO6r/xrwOSrWdztHiUn98CZGCAGUebGm8JMmB1XEtoahW/ti0HIl5LWSao53/VuEtHik/szv7Tffje3ItsMvq5Vr9b2cmaarJ7YCqCAKLHC4aVSCZlqirn+QMjAhn618dttW3mIjNd5FvK9BqXiSckE6SiBkC2XKm5GfCganvHDTyKyCvWiX3W0eeQACv6B6e67y7bYvjEQCWxQ1AbASs0t1XAk/gSQbQud7G8Kxue4zjHIoAY3pVksP5DehhOfoA0ePVbwV791wcAk8PwQeOwPd3/ZqWLTTpAAAA" },
  ck_love: { w: 94, h: 89, cxN: 0.5, cyN: 0.502, wN: 0.46, src: "data:image/webp;base64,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" },
  ck_softSmile: { w: 94, h: 81, cxN: 0.5, cyN: 0.498, wN: 0.43, src: "data:image/webp;base64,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" },
  ck_brightSmile: { w: 94, h: 83, cxN: 0.5, cyN: 0.502, wN: 0.44, src: "data:image/webp;base64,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" },
  hw_gentleSmile: { w: 94, h: 75, cxN: 0.499, cyN: 0.545, wN: 0.43, src: "data:image/webp;base64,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" },
  hw_bigLaugh: { w: 94, h: 86, cxN: 0.499, cyN: 0.545, wN: 0.43, src: "data:image/webp;base64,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" },
  hw_shy: { w: 94, h: 77, cxN: 0.499, cyN: 0.542, wN: 0.44, src: "data:image/webp;base64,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" },
  hw_openCheer: { w: 94, h: 91, cxN: 0.499, cyN: 0.54, wN: 0.43, src: "data:image/webp;base64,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" },
  hw_lickFocus: { w: 94, h: 69, cxN: 0.499, cyN: 0.538, wN: 0.44, src: "data:image/webp;base64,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" },
  hw_sweatNervous: { w: 94, h: 68, cxN: 0.512, cyN: 0.536, wN: 0.49, src: "data:image/webp;base64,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" },
  hw_joyTongue: { w: 94, h: 95, cxN: 0.499, cyN: 0.54, wN: 0.44, src: "data:image/webp;base64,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" },
  us_smug: { w: 94, h: 58, cxN: 0.499, cyN: 0.652, wN: 0.4, src: "data:image/webp;base64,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" },
  us_yaha: { w: 94, h: 87, cxN: 0.499, cyN: 0.668, wN: 0.4, src: "data:image/webp;base64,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" },
  us_crownSmug: { w: 94, h: 62, cxN: 0.499, cyN: 0.656, wN: 0.41, src: "data:image/webp;base64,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" },
  us_o: { w: 29, h: 25, cxN: 0.499, cyN: 0.655, wN: 0.39, src: "data:image/webp;base64,UklGRlwCAABXRUJQVlA4WAoAAAAQAAAAHAAAGAAAQUxQSO4AAAABkLP9//nV6t/Ztu2aWmu07dqbXA+hq8l2q22utm1jdOe8D3/9FRETAOnWsLLSEUPr/kOptzDzzIwCn3+4kEtkh5oQt57HhaPZKABG/SQnSQjN+blBTjTbASBZvChMreLulIWkH6BQQ/JRGHL5Y3aD9AWg8UySzcZCXHd5Qd66AIBTyY+XVgj3mCN3QvBPQ7kkfNchNkIH3zf8jwiTgxB95gFdc9FUrYXMMB0d05oiGb6bfeLDKd8h0p02/lNFJFEkS+rJNYg0l+TUI9mnIJIIFpF8ZjNEG88bkr2OIoLPPBnpCNH3k/pi8IqKhMwEVlA4IEgBAACwCACdASodABkAPi0Sh0IhoQwCAAwBYljAJ0y67VbgG8Abw7fgCwVdEA02bYCv7x+Xv9A5AD9VR2bVjWXlQOCwE4QWJTxlGafFryTN+YAA/sgwPJiWEPEd1h3RPppWDrZmnjvGNCBZWDMZd9RdHC7XOa/flSgp9vOyP/MZ649/DmeP0/ocIDQFY/yAC+YydIGhj3eR9xQaAa7hPeC7TeoCnD+059kuLrfhAP7dv/NFD/3Jqar+lGjKsIDgdcjDLDu6lQjycZl6/iBsoncFSiAvGgWuja5UQFw/vhsbNB99OrYHi9zi80j/H04Wp/CWubs8MfSaarT+sIkkf7Z/mET+IOYnhMFA1f/Dg4u7/7/3T8uH1Lf/lqWlzP/aG6Wp0ey4dpAHFK3ir3ULpS125M5PXnFDH/cAlhGp2DEWQ7nsffXnVR/WcwAA" },
  us_cry: { w: 46, h: 33, cxN: 0.499, cyN: 0.655, wN: 0.41, src: "data:image/webp;base64,UklGRrYCAABXRUJQVlA4WAoAAAAQAAAALQAAIAAAQUxQSHYBAAABkCvbtmlb49q277Nt2zYj2+/9gJHatm3btl9oWz3Y65zaa1fdPCImQAVlkXH9PBS1D6CRF7qVLZqoLcB8/iXYGzHpNQzF3MzeS4CGPuLcSDD1AUlHD26DCVpkkovhywYZtM5RXw3ZF6qia54AzdzIfURJQ/Q5OUfwcAYHq+RW71RBrg5mqUFxhrS/cKWNLL4m3OAzq1qgjDGV3BlCG/98xvTikZRX1EflAT1zDEJuRjyCFdL3n7GGyi+AiQaX0/9wTLP5nmC4DnehlwX1wTlMxtuwG0izoFqXgCxJ06SXfAQoYUPSG65Hzea3NIZNy4FMS8LZVMp9CLBctlvdeQ/h0noOwkJ5ESRxXVLfjl6YMMNxStrNLC8oTmrJFs1jqyJre0BSyefru3BQk95NK+8JAU8atAYu53ghaBGHFQuwoa+dMpUdSoiWiuyFc8s4biF4F9RyGKv3G74aTln4DdzyQ+rE12lYEPAq3B8177bomg03h6lgBFZQOCAaAQAAcAcAnQEqLgAhAD4lEIVCIaEONtsADAEiWUAcAHcpoA2yHPO+ineL95D/zY/AD/Oj4GKsXHaui14ErcjayjEVHrqjpNQA/v3a5v/QdpmgWn/+zUXQib++Wr942dmgIQKmAG0caMRz1f/DMAlvx97PaW2BlzRRgmfWyud6SO+f63/3wofPytH7Xkwh+rrvv/6/kDFZpyxN72JTzH9UVbkjtxengy0OSMg3sX6ifC/62bojNGacl203W/ncYpbCkR/cIQcOmgbnv/ihG1IWPqwNgX3TUo3km1mvrW2D7/L4WM7eEHGqzGG456qtA524dKXzGNrhP+tP+0uKmhT1/+p/v1//+92bCbGMAu8tY1kQFVGYx/4e+qQAAAAA" },
  mm_tantrum: { w: 68, h: 29, cxN: 0.432, cyN: 0.592, wN: 0.44, src: "data:image/webp;base64,UklGRrgEAABXRUJQVlA4WAoAAAAQAAAAQwAAHAAAQUxQSAcCAAABkC1Jtmlb4weubdu2bdu27XvHtW3btm3btm3Uw5xnzr3PibjPETEB8p8bMet0unpUiRD6BgMv3BrAGHqEshpPnpxu6yYj3vO7dJBSHsZ6cel9+PmukwQ+Sq0WlTMESPH+miQwWd7gPj2iS7R3BPBzsgCE24K/RgtpNsBEp4XAvQAcAHj1avcCRU+8fGJwPaGtC/AdzztAMq+8wDLcjwFPI1rOA3uNEfDKZqrXVOCUB2+BrpbHAOs5g/WcXrHt9BqD8zDLB4BUxm7D+zeo13g3uKz6CLOUkdFHFRRI4FUV0KEOjmkM2Qs/LfcABQV4J97pADSkCcZKI70lIebb37hX8pM1mA+33TdMBVgq9pyG5++8EsByXwz/5iFIKp11GD6MnTASVbReQQlw8V69VV+5TSwnjo2n43qRE4ESKSMSvryet+1sViKFuKbA3GaZA9FcoJBL7O8cbp1cRCRqwdp19U4Bcc5usd+isFjnzRORf7wTiXEhgUUS7ASMUpjt3PrzOGexcCOZDXy6EcEGPP8EdEt2lmM2EclJKpGol9ESrEvllELRPCLpuAR8JaftDa6XHRKwRiQNFC/N5IROkmFxSRHJhj2+TeLnvDY1UeSqwGJxTMxTkcJQsCmjo7lJUTG7WZqJaznxjw7lai/nQRJJlV8CW0FVa0uwK2BmkzAet27TxjnlvxQAVlA4IIoCAAAwDwCdASpEAB0APi0UiUMhoSERpVQYAsSgCdMoSJlIczpi+wgNs1zr/oL3hj0AOlDwADrA/i34jc8GeX/PJof/MPyx1EbUJ/pf6Un69+IHUE/yT+K/1/82P7N8oHUUfqMQWbu7+laww681YyiU+uLjENdAKqcRLP3P6IjQbKKe9+UgAP7z6dgriE0f/xQf/4mPqGPFvSZWYD/oYVCeQ+/vBPqalxe3nCmKVwASg1nLoUulAvsB0qnL0FldraBG/0O5Pzqqke6T1rsYLDp4n2wkptoW++t0PYqrYgMLDW9wq2mKOrMrf/8mpGDaKkDTYrdQ4Z//YgI78GChIL2H7pOWB0kov61d6S9V/1kRhF846Twdm57zm0fjuVTYthvDkYX8X2PS2ZK3kN9enf3yfAwdYD/zz92Br/C/4I7k1BtnU2XN54pA6Ns78CwVhbZ8mekI/Qq3PcHfflNCOOCT1VHIQsFwYdL7721aVOBf/iWnV4djj/DJX4NvA6uizkKAXapwfhav462Lc2mpYx82xX/N8j3UXrOn4BKWejOCq8aMgPliy+rLVDJh9MVfqCAK1bCCg0qn9IK///1+93Us4FrGcLCMwb7zH9fvuBevxBTv54u/+SMN8rFLHTYP6PLV9TA2M5yaZALruv/4NezB0c6A0OvkQPfMHil8/Lw/0qUiJSPdufob/pAfcQH7s2xmh9bDo/Pl7vDJy/r6fHMp/ZZSV1/OeSQk34VWN8ABH1kNGHpxQzD/okhzvwH6VMJb1m3s9xUZA+3+h77//9ek4PiIq9JwXgpA3Rg1HG8j5ffrF7ZNcOBgHilkNVcVdHozj2xz+KmhafNQ0hJOE27UA/8FwA1bRDQHPUgAAA==" },
  mm_happy: { w: 54, h: 33, cxN: 0.432, cyN: 0.61, wN: 0.39, src: "data:image/webp;base64,UklGRmQCAABXRUJQVlA4WAoAAAAQAAAANQAAIAAAQUxQSAcBAAABkLpt+/lnzz8w24u2bau62Vti+/6WFrfkaCTbtrptJbx3+H723ef32fEuR8QE0B80ob4xn1f5MYAvPz67AHCV+ZPES7xsgu3CB5gcALsnkaU/AfapZGFiTJw1iIzLGAAYscC71HB6GEYimnR8ADYyyg0hoQ2TSa3m3NSc2l7OKa4mUi3AJ5/oTUg+fEwAQ9m6zP4nAddocSW+hUCVqQpAONEU/JQ5q/DuRZx9oNxeGQFZxH1SVsdqI4GBB3xLIi9DoVDOgPQbaF2BllBHCnSEUuF7ElrC8K9IASRGv1jUBWABgLVgVAsA/eYkvI1nmA39NyWJKKCxQjgwc4SblrmR+PoBQfRHBABWUDggNgEAAJAHAJ0BKjYAIQA+LRKGQiGhDK0mZgwBYllAHmwStezdgOfq6JnqM95A/xhFHeRYVjuh0ZMyHGNR3RBM5mEjTn6QLQooAAD+/g35//97035+h/bmInK/8DcC4d6mYz/P/OmYq9tv+aPXooXJqF33lf/ey2ut39WTbmY0yVPR9z5Rugf8bKTUMv+QtQUQypeH/y//whpKYhyy5KrvP6QzgZE5LpI11/y9GXlwmvmP3q5DU3/uA4/MOD3QfHZf4R4ocia+SnbRhPM7jODf6SWqTBCJOgP66R8jviMfLX8dRUjxoLatviSP8wm0Ndk59LX18CNi+Ba7pkYmM0d2p58+hjco8oeQzhPExv3QVDvBhm+hhGw86L+x56Opv+c+3+6HxGMS5AW+FKC/+fsGL/4QgDPrBkAAAAA=" },
  mm_cuteBeg: { w: 52, h: 28, cxN: 0.432, cyN: 0.585, wN: 0.39, src: "data:image/webp;base64,UklGRsoBAABXRUJQVlA4WAoAAAAQAAAAMwAAGwAAQUxQSMwAAAABgKtt//nlPYI82rZtHoNt1wl82mxtHUFjc22tnBptW++f9esT5oiYAPwn3ffFTZ+QLFEHIRf1IbsE/+6aFVo/LuhJPeZnDUmmzTXPTyTw82II7T9XO9haJnm7O5MM6wAYOnF+cHl0QptxNvrfB0uhs2ySJJutUOgGtUmHJJ2sdE9TYHBnzTcEhGQYlE4C2OAAAFny/oLxDWQdysgzQMgYJXgnL0hS2kn6a4ngZ1OhNkxEeiNm1rlTAP0B0L3N1c1caD8jOaouW6QMfz9WUDgg2AAAANAGAJ0BKjQAHAA+LRKIQyGhIRQMBKwYAsSxgFiPXcED1AbYDxcvW39DG8O7x4FKhBQVRzdNZ71fIZ0CyavW4AD+/qHU///X9CUfzJM4wz/W7lFQb0778SdJTz/9HoDKATZXx6pC8Gd/7wZNiMlK3JxOefeUuXGz3/L1lqz4ePrf8s4dXpphpu/+JR0ILv2JYVbVs4/fTuqbMT979vCEX/+TxnhHf7ojHmuBLLF8msxP2Hah26guSIMTdLxHK3Mn+F1oDMV4LsZ5DXDOev6pwt717xXzfQAAAA==" },
  mm_smug: { w: 73, h: 36, cxN: 0.432, cyN: 0.59, wN: 0.42, src: "data:image/webp;base64,UklGRrAEAABXRUJQVlA4WAoAAAAQAAAASAAAIwAAQUxQSOYBAAABkCvbtmlb4weebdu2bdu2jWg9K/J7oW3btm3bRg/2OmvvgzpxREyA4uIkswGeGds+bkdL0rc4Vpa0AwZER0bcX9WRxkNWX+lTRsI0hyt4jTSeET4ST/hB2vAVwtkAdJRyyn0VQPrwDQS2hsIApJTPjUCdRAr/SAJs7SPPyaPJJalm567NOrRq0qxetqDa2O4b49DLh73DaRxXFA5G2y3unQJIew6fW4KpB2zz0ddf6rfAPo+xcdctdW6poJTlPLDDOJX3ZwjwQYikUse5JlcDk0XKfwngpplqwABj5B/rOTdKeLLuYVCuPVB0FU8qSQUMzmsUGPwwLiM8ZYES3eHtBqikjiZj9sUOUxTQNY/7EI+aA9lP4r2SFO6nk3Kt8JjsCnQ4MP2rn64WDYNFmWEyUPY0jFGY0wEYHoS46alpU+V1pvhUVtWDNVmBdGFSE0IbwAD/FDpnLmUb1qDAE/4kMJAvXOpquwSnsWZzCNmeG7k6Qs5AejR30SWLY1EFWCyP6rBHQY6HfFKJw7Ms0mIXk01BZ07vI8k7CkizoZgE1LRJOQeYGRMnm9IJSihigWoZgQOW1KGisQnuiuo+Ll+TRpeyWT5DIUW9AQOcVgzcgzdJLJCBV4ozi36E47FBE4AYIXVU3A1WUDggpAIAADARAJ0BKkkAJAA+KRCHQiGhDd0agAwBQllAIT3l0aJG/hAbYDzG+dJ6Kt4a3kHAHf5B2h/2n8M6GD/TaZL/Ofxu/IDXQNQB5iH6l+M39V9uOoT+kn9l/lH7T/v/yoH6coz+Yh4YBA56t6oZNkSfisuJp2MRQbNYTQw+3tiWIJLvmyKMGom0IXaSxl3dgTYsroKAAP79Wf//3E//9wv//9wGeOj++B0shXW7NTEQiU1a+VUt+WzKCHMDT71ITR8/ZfpUBMuLWGM0gLX62Gev4wIi7I//SDzLVv8Fx/nqS9XVB2fr//CjTz39tj3AJPIr/hSR0fR/AauZts5eO6MPeT9fy6uxP9/R+/lc2sydc78O0JXfxpISLP1XpbF3PcevP8HzMwrvIcaRw8H/V4wEpH+kRDS3Lf65jmKP8xvbIc/fXzb6CT/URgEBowUCEzcHH50C/3AL1R5Cm+PpG8MKDOEr3wIiGn5fj9+RzHPdzjynNn0CInbLXYtqf0P+RAX54psga/tiMmNP4DYd1GY3Kc+BW+txFOLhLTSnq/uBKHL17Q1PjirhAtX9NYGP8cYDm47SbPLVuZcaUk98DDs4A3c0vKxb6R+SzMZOSsUPsCWl6UufU8m7z5TA7wn0YA08tWYIT2KThgbFP5002iUmNsySc5pHvM/I/6tZ1UaLMiTkyG+V3Zd3Mbf5EfJdf/hfQv/i8uo1rrjy5G4ctVcpGrJhZLYwPlMNU3jX3e9edNxG7mmslkXanLNgr83oXPeqGgzUYDxXQzv/iy//CuBkjkgBsK9tqI3Dr/drLkOqGKSj+aDEDKazhW3ZoMaMdEvdKOtA0d2/s5SL/4Lmw06G270wB3rqS7ihiyYW5+zWkSjnfuO8ILm///5A/yXyZCQlqgAAAAA=" },
  mm_sleepy: { w: 47, h: 30, cxN: 0.432, cyN: 0.598, wN: 0.39, src: "data:image/webp;base64,UklGRroBAABXRUJQVlA4WAoAAAAQAAAALgAAHQAAQUxQSLcAAAABgJpt27LlHuFX3K25DUBzKgs43UlPwi3T/imodJK7JJcB7MJ5/+fg7xExAcqEOWZFroBNV5Za7HD13w/vP53fLHjhZ1cT49YWpqI5+qf0lgHmSXYG60WOpAG+mh8ljK8dbr7mAow4kgwgTF5lGKl97U95WZIiG1QFCnhCi6QTRpxEgd56gz4nar3i+60uTTKaPqnnkRQzfHvpQdP8stSFRi7huUN+o/Jdzbd5brT9ZVaeKwbjytgAVlA4INwAAABQBgCdASovAB4APi0ShkIhoYwGq1QMAWJZQC7M5a/jZZGT21+hM9QBvGoSncYmQVaUMaR6fxwnFZzYAAD+/A2iMPo+0GTAlvk7puat6j8lizI78NkiRi8jeIojmCVOx58/FP6ayv/+U7n/9iMXYiNai3LhX+8f/HYSFeuciNo7eV//1/4rid3Z88S9a9v/zuv//r+C3lOZ6sc9qmpzP8rbmFuqed5q4+5ZWSWTv+Wf7dR7025DtH9v8o/8TkUv8RXp7xb6vE1qQ3U6mMCs3Z/9CMJ2CwP4/KwcagAA" },
  mm_pout: { w: 45, h: 21, cxN: 0.432, cyN: 0.59, wN: 0.41, src: "data:image/webp;base64,UklGRl4BAABXRUJQVlA4WAoAAAAQAAAALAAAFAAAQUxQSI4AAAABgFNt2/LmURBmZmamPQqyRQIpYDLwb9moGrga6qBrBbQTPmGGNSImAOdVfFSqXtV7RCAFzXa2Mfl+X9gXKGDrDDdW9rTrL5MASqP/kXQfYo0kbJBsAxNWJRBhn0Ou/e7KNhzW230W7j64GjyCVY0YaHwSN3vxlapjqXPtl/M43sjnepdk4ihAOwCUicsKVlA4IKoAAACwBACdASotABUAPikOhUIhhqkABgChLOAZRAI5ANsBdgG8bfuICoGvtTTlM2HAAP79nwf//uJGnye1PwZgu3vmkiys5UD8b/3ihu7jUf/qnGuOkCBKxiwjQTSOtcgh4Lo33gEbKQsa4+4/LtuDQzTYpPcY2PRPvRCgVr/4ZITfbD8RbO6Uv2+7sz+CtLGu/iUe33s3MIP4x3inKxVhBzDvneBDyfypsAAAAA==" },
  mm_gasp: { w: 47, h: 27, cxN: 0.432, cyN: 0.596, wN: 0.42, src: "data:image/webp;base64,UklGRigDAABXRUJQVlA4WAoAAAAQAAAALgAAGgAAQUxQSCkBAAABkGNb27E91wx+2/9b/YhTsmNn2xqA8aS1k862zS6VbbRfflbhKZ77ZTKAiJgA/auDemRpLObmgozMAXjZBfTKxATYjb8TRiaRFwvuEzGBwD0CLo0KC4Bvu8JWxFpGeKM1iuiH4jjgPLABKDCGxHBxiPzZEPxYKCmwqqON9X4ZDozi03RXS+oz1lPMYx7g8Ed6agVJfd02oGfIFGsjuwz4DjjDxm+SnftiDcB+ix/t+e29U/MkgSQ+WYLdnj0tUrjXCJJDUn/gZkhOiTbBCeDhPTzJEfpAyeYdAx4DLjDyVbjszJP1+4Yq6frVTmpdquiF0wJluK1tBosz1NbWxt1cKuMgxtGdzUrzIFARRW1tPZTmIOBKQwylWr0deil6SuqzeKyit6X1PwUAVlA4INgBAABwCgCdASovABsAPi0QhkIhoQwGq1QMAWJQBOmUGetslDH7ZTcYbwBvInlGXMDhAG/ATsd5O8zv+0fmx8M3UAfsAZntrpu1FuXnPVeWrCjeA+aBva0N+uyLLn/T2AD++mS+6e36xVNt5SmnEG9JMsbWC6ilHnmtI5rMaV/45/G0mA/zI/tfxU/VFQWH/gJf/+iP9/SC8kv/oFv/2qZf99J/sSP/ttd7Wf4R6DWS3l+vZ4Pzgpaaw3rSvFIkzZ/0A53sU6zvz+CMiWQIciSzjFzDyksZ3+iAAmVtSDlKrY3qgi38txRWo+DxXz8iyzTgr1/v/e6Y749fAh8oMOPf5eV/bap3+LnTj3wv/Gv8l/i3/OgEK7T27QsgfI37iFIvv/Ogl/XU+uJ/4vu1oSCmL4D5qgL473CxWpmXjyzSefDp3L/gyX9sjVECW/eYHYaV6oMvyKdEBs/1A14o1t1/0X3p8ozET/22ewSheP/NqvgB3SyJ73U4RANIDf8ZnH4c/k4npZjPnlHLgeOa+is/SvBd9JXF7KY1ey/439W1PFkncLNpmMwRSt+6u9pW878OvcCvR/Ywv27Tf/8QRczQK6f/5o/z/LW9/TTZAESOKKO8aWvw9XMgAAAA" },
  mm_cheeky: { w: 58, h: 27, cxN: 0.432, cyN: 0.594, wN: 0.43, src: "data:image/webp;base64,UklGRogDAABXRUJQVlA4WAoAAAAQAAAAOQAAGgAAQUxQSD4BAAABkLNt2xk89z/4Dqu2bWuzbXtyO77tZNvtZG227dHu5Ha8hrxv8iTFHBEToH94y/ZdOzbIlVQAzTPUdC/hS5WbOKiVmZLtAFsdO28Di1Xg8hI1mt3SSA8i/s9wQ8lzHFiR1CVTNX5khNxk/jxJtapUs7h942BA1u4T3jdtiwLtVnhidrV6BnD3JdH5RR5V88yuN/H5pe2AjGfAb7zvAOfTmEWA9PgDQK4VSTv4ggCuvDLyJjdeyoG7G3zIPDfSPt584Cdx61gN3xdhQawiog7W+HpZLWeytIUZknIDEvAQ4IinsZXgM/Atr0rLvf1CuY7wydGum5nwb4IlRQEpr+n+z49PXJlVVHX6NKXYHvgCbC8vQwct08A/uoYMT4OrlAFZlq5k7lil+RlwNDDR+elKtwRgqWy7K+3KZYP0PwpWUDggJAIAAJANAJ0BKjoAGwA+LRKHQqGhCwVWzAwBYljALszQdC95+Antq7sr3jvAAOYl51iy3xx3+O0XTUKf6r0WP2byifPXsCfxL+V/4n+o8JB+wAOnOSfsCPkDFLoZsVta/bAa8Lb2V1yl5LJnPSliYbJIY286FzP0UAD+oOOnDu2odo9aPIp+bb/jJlvjadZrkfSSB3OudpLAXaf3Y/9lOud/w/f/hv/rumb5PnLLB4sXt3QBENYafmwF0nTtTVH8bFqneHH59zd/22aNGB0dwDvJmdmBRWnb3RhSUJum/kPunN9NxjJXpJy6lnKoXqzZLNnsAxIiNgbTg/4Ivf853bmwmC307aGvzNPtD+sVr/5fwxO+CrI8f8OvXtZywZaOfFZ2yf/Dz/Dy4uzGdUIYE7hlHCioHcp797fS+tfzIMbB1CBWPPQoCt92p88d+noQ4vYm1ufe9oUdvZD5dp97XYNggwg15uPbX1KC5x/2bld9OaVRP/+K6iYOREz9zkre7WBYE2N9IR17T//XZqfUbNRXrTeE/WYnkNboy0AmR8jO5M/s18EBaqtfwpMD4vMp8chdqHH4e4b07vN7/7JVspg+cdSmE3S6ae6g8lMmh+CcWl657yEx/65/cH6SYKc8kFU8UFYrpM0AcdnvjMAgeRU0Xq4k+7Jv1jWkpc6OU4JgP7SSi3lamEVvyBsd1AcWPvDZuimlWveI8V2Fw4XOm/PwE3bWWAAA" },
  mm_cozy: { w: 37, h: 18, cxN: 0.432, cyN: 0.594, wN: 0.38, src: "data:image/webp;base64,UklGRlIBAABXRUJQVlA4WAoAAAAQAAAAJAAAEQAAQUxQSHsAAAABcCJb27I8W8ClunaSu3fpJCpD/oZVMFQiK6AztH9YAdH38Pzu9IiYAPzFJ5lywY6XqgvcGrAWT9ogjuxXgK3ecvog99YCNNaQ5F2CrcEDeatBWxZcwe44TPbg12fhVG4ISKQoBDfCAfJK/qjrgCA5R3B9Eou2AwCi8DAAVlA4ILAAAABwBACdASolABIAPiUOhUIhh1UABgCRLOAXZm6TANsBdgG8eA8bV+hRc2hLIAD++kXIhpI1fRuLfgeMLir2Fr9T+/YcH6/mLh1sK2+rhgqCv/sVHKwdLDb9MXE27HFrDpog+6TnJn4pF0CewkvpNM9xlf97oDkw8gPLaabCjtZR7nmi6FDWNOO/sUycH/fr//98wELIT93YAeiI7hn9AA2n/9kpX3fOrv1YSMi4AAAAAA==" },
  mm_joy: { w: 48, h: 23, cxN: 0.432, cyN: 0.59, wN: 0.4, src: "data:image/webp;base64,UklGRoIBAABXRUJQVlA4WAoAAAAQAAAALwAAFgAAQUxQSK4AAAABgGLb2rLlzuAHskNyd6gk1pdwGosJ0Dw5yRPVXTPRIbkllymQDvL59/1/jogJUEzYdgWfA6mOEtbdGseyy4mgxo1E4KxEqnsEnJRAprMI3Ms8AzLNcpsuGCiRQM5TOZCLO5i+zia7oHq5CDwNngPIn3s863+q/FpUq6ic6bspvxkc+awX/nX0+2Hxn2H2iB/4liIzwIDauffDKqZz/Df8oDFgQKrc/+qUX1MUxQFWUDggrgAAAPAEAJ0BKjAAFwA+LRKIQqGhIRgKrVQYAsSygEHYTYgA2y12Abx0Ce3n3kvVyiuOgAD++kXKTeKndsZZ1J1fpukbDD08+kr6Z8QxFAjS4HPC//SaO9wWACU5bmz/xF7G0afsf5QoBclmdlt7m28Jf9dY8t/4zH///Hynhdl2I9dKF+o/rntj37GlJQ+3/LV8iiUqv/kt+tUOvaG7fUswXfguNmuIBuOXbHPnIgAAAA==" }
};
const CHIIKAWA_DECAL_IMGS = {};

function _preloadChiikawaDecals() {
  Object.keys(CHIIKAWA_FACE_DECALS).forEach((k) => {
    if (CHIIKAWA_DECAL_IMGS[k]) return;
    const im = new Image();
    im.decoding = "async";
    im.src = CHIIKAWA_FACE_DECALS[k].src;
    CHIIKAWA_DECAL_IMGS[k] = im;
  });
}
_preloadChiikawaDecals();

// Map (nhân vật, biểu cảm) -> ĐÚNG 100% decal riêng của nhân vật đó (KHÔNG BAO GIỜ dùng chéo!)
function resolveChiikawaDecalKey(charId, expr) {
  if (charId === "momonga") {
    if (expr === "tantrum" || expr === "cry" || expr === "scared") return "mm_tantrum";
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
    if (expr === "usagiGrin" || expr === "happy" || expr === "dance" || expr === "love" || expr === "sparkle") return "us_yaha";
    if (expr === "crownSmug") return "us_crownSmug";
    if (expr === "blep" || expr === "smug" || expr === "pet" || expr === "chew") return "us_smug";
    if (expr === "gasp" || expr === "curious" || expr === "question") return "us_o";
    if (expr === "cry" || expr === "scared" || expr === "pout" || expr === "strain") return "us_cry";
    return null;
  }
  if (charId === "hachiware") {
    // 100% MẶT RIÊNG CỦA HACHIWARE — KHÔNG BAO GIỜ DÙNG BẢNG MẶT CHIIKAWA!
    if (expr === "bigLaugh" || expr === "happy" || expr === "dance" || expr === "love") return "hw_bigLaugh";
    if (expr === "gentleSmile" || expr === "pet") return "hw_gentleSmile";
    if (expr === "openCheer" || expr === "sparkle" || expr === "brave") return "hw_openCheer";
    if (expr === "joyTongue") return "hw_joyTongue";
    if (expr === "lickFocus" || expr === "focusBlep") return "hw_lickFocus";
    if (expr === "shy" || expr === "blep" || expr === "question") return "hw_shy";
    if (expr === "sweatNervous" || expr === "cry" || expr === "scared" || expr === "pout" || expr === "frugal" || expr === "strain") return "hw_sweatNervous";
    return null;
  }
  // CHIIKAWA ONLY (11 decal riêng biệt từ bảng emoji không mặt IMG_8289 & IMG_8287!)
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
  const drawH = drawW * (dm.h / dm.w);
  const jX = (expr === "cry" || expr === "waterfall" || expr === "scared" || expr === "tantrum") ? Math.sin(clk * 42) * 0.28 : 0;
  const jY = (expr === "cry" || expr === "waterfall" || expr === "scared" || expr === "tantrum") ? Math.cos(clk * 36) * 0.22 : 0;
  const px = dx + dw * dm.cxN - drawW * 0.5 + jX;
  const py = dy + dh * dm.cyN - drawH * 0.5 + jY;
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
  if (typeof drawChiikawaSprite === "function" && drawChiikawaSprite(ctx, charId, { targetBodyW: charId === "usagi" ? 31.5 : 34.0, yOffset: 1.6, expr: isPetting ? "pet" : "love", clock })) {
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
  const bounce = moveMix ? Math.abs(Math.sin(gait)) * 1.8 : 0;
  const tilt = isPetting ? Math.sin(clock * 6.8) * 0.05 : moveMix ? dir * 0.045 : 0;
  const sq = isPetting ? -0.08 + Math.sin(clock * 3.0) * 0.02 : 0;
  const rx = 13.6;
  const ry = 12.2;
  const wave = Math.sin(clock * (isPetting ? 12 : 4.2)) * 0.16;
  const tailSide = optTailSide === 1 || optTailSide === -1 ? optTailSide : (dir >= 0 ? -1 : 1);
  const tailWag = Math.sin(clock * (isPetting ? 10.5 : 4.2)) * 0.14;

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
    const sx = lx + (leftSlap ? 3.5 : 7.8);
    const sy = ly - 4.4;
    [[-2.2, -1.8, -3.6, -3.2], [0.2, -2.4, 0.3, -4.3], [2.4, -1.7, 3.8, -3.0]].forEach(([x1, y1, x2, y2]) => {
      ctx.beginPath();
      ctx.moveTo(sx + x1, sy + y1);
      ctx.lineTo(sx + x2, sy + y2);
      ctx.stroke();
    });
  }
  ctx.save();
  ctx.translate(lx + 21.5, ly - 1.0);
  ctx.rotate(0.24);
  ctx.strokeStyle = "#362A29";
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -14.5); ctx.stroke();
  ctx.strokeStyle = "#68B5F0";
  ctx.lineWidth = 1.35;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -14.5); ctx.stroke();
  ctx.strokeStyle = "#362A29";
  ctx.lineWidth = 2.3;
  ctx.beginPath(); ctx.moveTo(-3.4, -18.5); ctx.quadraticCurveTo(-3.4, -14.2, 0, -14.2); ctx.quadraticCurveTo(3.4, -14.2, 3.4, -18.5); ctx.stroke();
  ctx.strokeStyle = "#68B5F0";
  ctx.lineWidth = 1.3;
  ctx.stroke();
  ctx.restore();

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
          lotrChar: budgetLotrChar,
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
        const usagiHopPhase = isChiikawaSurface() ? (budgetCat.clock % 8.4) : 99;
        const usagiDeadpanHop = usagiHopPhase < 0.42 ? Math.sin((usagiHopPhase / 0.42) * Math.PI) * 5.2 : 0;
        const catY = groundY - usagiDeadpanHop;
        const usagiSmug = isChiikawaSurface() && usagiDeadpanHop < 0.5 && (budgetCat.clock % 7.0) > 4.2;
        if (isChiikawaSurface()) {
          const stX = Math.max(12, cx - 22);
          ctx.save();
          ctx.translate(stX, groundY - 2);
          ctx.rotate(-0.22);
          ctx.strokeStyle = propInk;
          ctx.lineWidth = 2.8;
          ctx.lineCap = "round";
          ctx.beginPath(); ctx.moveTo(0, 2); ctx.lineTo(0, -21); ctx.stroke();
          ctx.strokeStyle = "#F5D062";
          ctx.lineWidth = 1.45;
          ctx.beginPath(); ctx.moveTo(0, 2); ctx.lineTo(0, -21); ctx.stroke();
          ctx.fillStyle = "#F494AA";
          ctx.strokeStyle = propInk;
          ctx.lineWidth = 1.1;
          ctx.beginPath(); ctx.arc(0, -21.5, 2.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.arc(0, 2.2, 2.1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.restore();
        }
        drawExactNoriBase(ctx, {
          chiikawaChar: budgetCkChar,
          chiikawaExpr: (() => {
            if (usagiDeadpanHop > 1.2 || budgetCat.hopTimer > 0.04) return "usagiGrin";
            const uSlot = Math.floor(budgetCat.clock / 3.4) % 6;
            if (uSlot === 1) return "crownSmug";
            if (uSlot === 2) return "smug";
            if (uSlot === 4) return "gasp";
            if (uSlot === 5) return "usagiGrin";
            return usagiSmug ? "crownSmug" : "normal";
          })(),
          chiikawaClock: budgetCat.clock,
          lotrChar: budgetLotrChar,
          x: cx,
          y: catY,
          faceDir: 0,
          tilt: usagiSmug ? Math.sin(budgetCat.clock * 4.5) * 0.045 : 0,
          earDroop: usagiDeadpanHop > 1 ? -0.14 : 0,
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
        // >= 100% (TĨNH): Đứng bên trong khoang hạn mức đỏ, đội ví da rỗng mắt rưng rưng
        drawExactNoriBase(ctx, {
          chiikawaChar: budgetCkChar,
          chiikawaExpr: Math.floor(budgetCat.clock / 4.2) % 3 === 2 ? "shy" : "sweatNervous",
          chiikawaClock: budgetCat.clock,
          lotrChar: budgetLotrChar,
          x: cx,
          y: groundY,
          earDroop: 0.45,
          showShadow: false,
          showSaber: true,
          saberSide: -1,
          faceDraw: drawTearyBrokeFace,
        });
        if (isChiikawaSurface()) {
          drawLeatherWalletMini(ctx, Math.max(14, cx - 22), groundY - 4.2, -0.22, propInk, 0.92, 1);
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
      const hopY = isPet
        ? 0
        : isCeleb
        ? Math.abs(Math.sin(hunterCat.timer * 10)) * (isChiikawaSurface() ? 3.5 : 5.5)
        : isTired
        ? -0.4 + yawnOpen * 0.8
        : Math.abs(Math.sin(tapCycle * 0.5)) * 0.6;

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
        squash: isPet ? -0.1 + Math.sin(hunterCat.clock * 3.0) * 0.022 : (isTired && isChiikawaSurface() && hunterCat.phase === "tired" && hunterCat.timer < 1.65) ? -0.22 : isTired ? yawnOpen * 0.08 : 0,
        earDroop: isPet ? 0.22 : (isTired && isChiikawaSurface() && hunterCat.phase === "tired" && hunterCat.timer < 1.65) ? 0.62 : isTired ? 0.28 + yawnOpen * 0.22 : 0,
        tilt: isPet ? Math.sin(hunterCat.clock * 6.8) * 0.055 : (isTired && isChiikawaSurface() && hunterCat.phase === "tired" && hunterCat.timer < 1.65) ? 0.26 : isTired ? -0.05 * yawnOpen : 0,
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
      const lx = cx + 22;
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
    const lx = catX + 24;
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
    const pounceArc = pounceT > 0 ? Math.sin((pounceT / 0.44) * Math.PI) : 0;
    const lookDir = isPetting || (pauseT > 0 && pounceT <= 0) ? 0 : (pounceT > 0 ? 0.9 : dir * 0.85);
    const isBlink = (clock % 3.6) > 3.47;
    const bounce = moveMix ? Math.abs(Math.sin(gait)) * 1.8 : 0;
    if (isChiikawaSurface()) {
      drawAnokoSearchCharacter(ctx, { x: x + pounceArc * 7.5, y: 48 - pounceArc * 9.5, dir, gait: pounceT > 0 ? clock * 24 : gait, moveMix: pounceT > 0 ? 1 : moveMix, lookDir, clock, isPetting, isBlink, tailSide: pauseT > 0 ? -1 : -dir });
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
/* tusach-nori-v117 */
