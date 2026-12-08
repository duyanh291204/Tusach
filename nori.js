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

const CHIIKAWA_IDLE_EXPRS = ["sparkle", "question", "blep", "happy", "love", "chew", "bellyup", "dance", "dance", "cry", "brave", "read", "read"];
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
  } else if (chosen === "cry") {
    nori.exprTimer = Math.max(duration, 2.3);
    spawnNoriParticle("sweat", nori.x + 12, 15, { vx: 12, vy: -22, life: 0.65, size: 2.5 });
  } else if (chosen === "brave") {
    nori.ckWandMood = Math.random() < 0.6 ? "scared" : "happy";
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
  const ckCryShiver = _isCkMain && (nori.expr === "cry" || ckScaredWand) && nori.sleepMix < 0.25 ? Math.sin(nori.clock * 48) * (ckScaredWand ? 0.62 : 0.72) : 0;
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
    else if (nori.expr === "cry") _ckMainExpr = "cry";
    else if (nori.expr === "brave") _ckMainExpr = nori.ckWandMood === "scared" ? "scared" : "brave";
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
    blankSrc: "data:image/webp;base64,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",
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
      bm.src = CHIIKAWA_SPRITE_META[k].blankSrc;
      CHIIKAWA_BLANK_IMGS[k] = bm;
    }
  });
}
_preloadChiikawaSprites();

// ============================================================================
// 18 DECAL BIỂU CẢM VẼ TAY NAGANO GỐC ĐÃ TÁCH NỀN & CHUYỂN MỰC CACAO #5F443E (v116)
// Mỗi nhân vật (Chiikawa · Momonga · Usagi · Hachiware) dùng bộ mặt gốc riêng biệt!
// ============================================================================
const CHIIKAWA_FACE_DECALS = {
  ck_cry: { w: 120, h: 62, cxN: 0.5, cyN: 0.505, wN: 0.72, src: "data:image/webp;base64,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" },
  ck_scared: { w: 98, h: 78, cxN: 0.5, cyN: 0.5, wN: 0.44, src: "data:image/webp;base64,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" },
  ck_grimace: { w: 98, h: 76, cxN: 0.5, cyN: 0.5, wN: 0.45, src: "data:image/webp;base64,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" },
  ck_pout: { w: 98, h: 60, cxN: 0.5, cyN: 0.498, wN: 0.45, src: "data:image/webp;base64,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" },
  ck_brave: { w: 98, h: 70, cxN: 0.5, cyN: 0.492, wN: 0.44, src: "data:image/webp;base64,UklGRh4OAABXRUJQVlA4WAoAAAAQAAAAYQAARQAAQUxQSMEFAAABoEVtmyFJ+v6IzKxq7rAxqzHXtm3btm3btm3btm17d9CoRER8F8WOzr2PiAlAQwV5H80BkUGitReCrlNKGwAyGFQIPwOslRju1grlnYTAWis1+aAx5TH28poAoV8SAXNsR3ZDBg6CuR9iLy8djoJPSmHYvs+RjwfKB2jMfhL7+PTyKGpfJELLQU+QfHYKBF5q4Gj286fDgcAToPtKMuZds0PgqdLYlIbJK0si8EKG7vGJSTj9iCHQ8FaA1V+k4Z87iAeC5qv7SR46LoKClyIAIAqjD+ghV4H2oWM6eewcASAYcBFBRRGBAM2tzfBTWlpaAQhEpIpIQxTKW4Z3DGkCoOC9QAmAoNDW3gQASuqSAOheeJ5DXkz4/cPLTy5CewcNtExe5JKb3/784cNWmKsASB0amOfwT0nSGZK8ZFGE4pnCmM1vYfV/Ll0qQlBTgOI6M8k0zizpTJqQK0EpnyTA0p+SaZpa62yWkrx4AsIaAky+hkwsq7s05eYKyqMQ6/SzZFjdZAlfWxFhFa3neY8lR8Zv09Hxxz46m/G8UUp5E2C+X7KUZP/HdI5/l0jG/Hs1BBUkaLqWvSSZfFLh1/4vSJvwwkIgnuhw8U+YkmTpq7J/4w8Sw5gfzBmpMoVVppdcWY1/vONoS70bIvRE4Xj2s/afDck42Q8hAMGkl5mxoq3gyH9IZvx2IaW90Fjk95Kr5Mocaa9zzmZ/ro0AUFiSMet1LI+5JUIfROQ4Jo4zM9bo3G8kE97WLAJgZyZ10ZUZ99UUKA8UppViktbVQiZX0rKUbg0FdH5JW1/lhHvCR8FqTFj/zHNpGXMjBMBYGjZuO6iBE7Q8SNOIs2iZcB8oYDzTAThG4MOwD5yl469xbb030zLjvSMhA5LyogjiwWhmpOVdf9BVsaxs3ZeLAhjvBuLMwIuO36xjAw1JJlwMChOY1OBMPZdGXhRvoSVpXBXLD3voSNKZ35eAYHTJNizhIVow8KL2ZsaaLd+bVcnwybEAOj5KSkmNWRVDMuYa0D5gRSakddUqu7LskSEQtD3D+p01LDN+KCzhYla0rlLmWDHm/oEG1JhFF1m06pKLnmlja0neQ8uMq3oyxTjD136nY63mTzKxpzdrQd27keR318y5BbOEpxcVfJTgYCbsSclb36aj5e+X/0NnyZjbIwQAUbXq4ugFFupqQ3OPMfxufmgvNFZhwvJSQpLO9Fj2XEkbc2+p0NDCtXQJj0AELwXtN9q0AmvNaFlaQ4IGDR/7Ll3GFxfT8FSh80WmpL2RbkZv/6/Tex1Jl6T7IELdIh3Lr7XYa2Rm+M5EeINQtuoxKUlmT7392dmPvZuSWcpblEh9IQ4l6XpJvrg4AvgbYdt+pkmcWlbMUkM+uEgrGrLrrJhk70tnDYWGz0Xs+BzrfPv6IRA0MMLh/Obpy0/ffASg4XeEtmNOv/i2jz/46KOPPvr0/osOG62h0UiFBQ5YqgMAQgXfQwDQ806dZ555ps3fAkAUBlAXQoVBqKJCgOpBpASNVpFWgsErurJgUMvA5GJxOHJesHnfBxsHkPxSsjgzfr9UnqFwC03MXSXIHQlCXeVaGmPfmFNU3pSrCsWbaRhzXdEARHSo8iLaeI95EJSF59LQpI8hCAAFAJILgvkc3x6J5kAFQ151jsx4NVCIUBi/xWxQ+bASZ7rnFweA0cxoUqa8eWng8IffjB+eXUkujHyOJX593z4d671qXEZapvzxvscSMuVK0DkAwTLfskSWPvuXLuGte9O6lCSzJJ2+EFQeQGTtH+kMScP+PVv07aRzxpDMzm+H5AIgQ9Z4g+VvjQBUcfHfSdL9vfuIFuRpUCgPAAUgHFksFJrHtCOXBVAK1SWPBE0TAFUtj0U1Xzlj/Q5Ijim9G/v4RACVW4Ihr7C/j1cPVZJXQHH959jfw90kx4A5biRnTu+A5FeI7tWf471NyHMl6NiyEzmv8T8o3gEAVlA4IDYIAABwJwCdASpiAEYAPikQhkIhoQqFG1QMAUJQZUBaAAxoeBvV/T30T7k3qowFeX/TewDljP7N7G/2e9Qv7Af7D/R+8p/ovU3/h/UA/nv+Q6wD0AP1p9NL9wvgk/cP9vvgP/Vb/18AB2Dv8g7Uv63+QnYNebfbHKJvkPLTvf2nP8TvpOc/4DxU/pv+O8HDU1wN/z//Rccz4B7AH8W/p3/Z/u3ra/0v96/K72j/mf90/6vuBfyD+af6v+6/vX/kfm09hX7VexD+qiDQXSpm439Di4X4Sr5eQIunE3qD+0W7UGlQAHFc/ZZZHdBHJAZGrjC+XG4l9PmyBgiuuNOB2BGVrJAgzjhXX+2mAzO9ejZHiUQZduHqdDevoY+ncSSWGhnRj5AZPPFYTDuPPP+lsrSl/oPgZcv2N5GJ9S5nZ7L40XzdAcmrLAAA/v+tc/nCt7J5ReqFmS0YiP5nmjJWsU19Fr18URLERW9JNJ1BUEX/QK0rJ9/B3S4vD3X+TPJVKwPYWVTvlhSUqmtYIQ8h7F403OGuar+Oioc7ncKuYSKiC+o1Ck2HPpRyyx9/NZiVcAWHw4kHxuPE3vjy7bn2N1YrjEGyTZvRaSRHzQiFRbuyDzhyj0N4mAvZnzE7LAl5AwMMAj0sp9Y2y8uk1TeXKJCeLycH4j+21WRT+it+69SiV8cxGLRetUGUjy1qlUKY5pl8ddePrygtj3896t3U0A+ZtikfBDoL44LOx8BMcl0IRGQ0I35ZZ1Qcv2+iHYMaln/BQ92eefsj68g8FGbMJPTkthmrazIeX0Oeci6wPzxXTLWE3xA2zb7/M7ZXHe3wAuaX5nu9Cya2o7ZLYZ4Y4eWPLrjrQEgpFlk4ZAZY4MHZGvBXq48UXchOIR/dq3ufFbbaG45ZFh7naYdoJ9l4uGdd/40FI5JId+zebeDTgfGsK43kKqns4xu/cf4Y9epZc+OJeGUVpxQV7gjZQsuOu6wrSx2CNNkqvKDdVLXqKULhZKc85sXMJ252sT44XRe+s1TlIg3ep03XEX4XF6dpkBMlsgkMQITv+kn/8C5V/oo+jJjtnu81FFK9Vx4OtziznxfZoWJYo4ttTmjX/YNU7G6SGBF0Ye8g1WL7iTz+rjeD6XIRst1mtHDhUYUp+GEJnCvMXVrLA9tf7I7OQcSv9TMfnJHXqT8fOdzm5yg+4t3NnCxWSaaqvs7oUayUn40z/qtdNLTI2DR7LFI6CdEGCR2hfICcQmmyP25Z1zj1qUapUoLuc5px9ndjEc0KpNet8yKPn411iC2paOmE2c48VC5JP6AAcr6r6FDGaTLdhR2KRAbmk6yGY9USwf/4c/Jm9JrDtYRiutR9J7SqUFoV8MLb5J8jTzSjqH8CVCaId/xgQHcWAk2nSOtVd+OqaSMFWwaZ19/XNJauUreslya9JMTBt4h/+XG9qxUfmwpTIghwRnY/K8r9LpXvAe3TlA7NL+dGPCxSOIGXxtX8sey39vHzHsvwAF/8/cLMizILx6RiGe06PBf/WudsU75HxITMtHmByE8VvamvQWZd75RKoIucwb6FpyHICLL1NPWcuPiPTXJhEiCLxjkHFvmnTgY0qmhzLq6/aRobUNH3EaHb8f6d568683+rQV/4f/tBP9tuJyovfDf70gA0xmiDb80biiDb80VXbl+PIVf+SyMppfVPv/JZGU0vqnp5LevZeR4PYw8HdOqbZJN+26GWcl0He1afN4t1a3GcFrD7bfl8MStYTc1L/5tx+oqcpLIxT9tD7d64TYYuAPVjI1ePbQjfjOgCNDvU+DuiwpwuckksHTfEyWMi59iJqYwBaQ8mhYIWQstrLp08dmWKa2092oRTvvK9nBXGJDqud2l86KoUEyaBuKuM2o1zLf0MTI6MlQjLPSxl6bzliX8MftowmPFoHkQjO/BYikdu/YjIpMc1sWIi4StzJoGlv1bfGoRb0NUkCWHhaYHybb55/yTiZdzUSMGd+OlVLR48g3INHxh8T2zpktpbp2pZqvTybi38oD+1jD/R484A7NLE70K1TVbVr//9NvGN9Aipnl1zPTd511RtAL7laDJMCkxDDywzWuaeZb6W0WHeJuN5uCAHd+v6A+lxE/OYU7NKDjK8eDZRXlt2O+K540N2KRZA0CIpNx9ecx4jhY1SXSDT11THxR/w7HRMoprD9nqJQXX2QUONjxa3cOV98ojMgojSE9Zt729LqjIBWwegg5Df4DvzCu7I3e0Kt+7XPHkPbSUWbAW3HIUfbwxu8wqMRssHhVFAn3w3Wq5ZqkJ/bti/wiUhJDAllN8v3fSY/K1C//H4lC2CG+oOCct505Q3Dv3kc8diSvMsMS7qpHLM7Qf5iUMV01uJ91S9lPp76J6Bge7R8zHM0QUkFYuk3FRvZVTOvHs59pnBiSezM0CxefPfidsNGXixuMlyWnR21AoiQsdyMMyzbRte8LYj6q4WCHbksbnDV2NyQVFcwax4U7JZJALWtYAfi6anw5H1Vksz2VGIVMXLw2TAw7RZ1u9l0TBjdLwAj32mhr+JlSRS7ZHQa0z15NKBO7ObSr2/q7xdhp0AK67O//fBs7/qtNbKgMxOoC/eOORi2q99uBX1+NwmZ3/UcdnOUcAhNW5fiaiJFz5AXSMi3B4TTaGSjBPhIf//ZvP/9mef//suh1/zLgo/5muanB/LMlf91/xP5RxMxTMIJoXqiHIAAYfEDQq957fvc+4IIvAj8xFYmfgDj93eHUgQyJzAJ6iKei6mwTKfy5qjnH57//DJzeW7PaewmnT3LMZHU2aAzF8s9YFiAAAAAA==" },
  ck_happy: { w: 98, h: 78, cxN: 0.5, cyN: 0.5, wN: 0.44, src: "data:image/webp;base64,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" },
  ck_pet: { w: 98, h: 37, cxN: 0.5, cyN: 0.53, wN: 0.43, src: "data:image/webp;base64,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" },
  ck_love: { w: 98, h: 93, cxN: 0.5, cyN: 0.502, wN: 0.46, src: "data:image/webp;base64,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" },
  hw_happy: { w: 98, h: 89, cxN: 0.499, cyN: 0.545, wN: 0.43, src: "data:image/webp;base64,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" },
  hw_shy: { w: 98, h: 80, cxN: 0.499, cyN: 0.542, wN: 0.44, src: "data:image/webp;base64,UklGRtASAABXRUJQVlA4WAoAAAAQAAAAYQAATwAAQUxQSNwHAAAB8IZt2yFJ2rbtxxmR7R6rObZt27Zt27Zt2/Zc7LHRtgpZGXGmGXGe+4+IyOrpiou/ImIC0FuFf4ELb7v9IpAUU84500rVh9JM4QzS8sk0E9xFcsooqL4hylF/nsLIj2d/vz4U+q7606L9AEEfzVx08XDMhyIQQd90sCM5cTXIn9aXHWxabfJrqBSDwhnkmHSDwunXjoSkGhT+BYqo1Pv/WqUk1lGSUo6DNpWTSg4w+ojLbrr+0uvO33Y5wJHUUcDmj0xn4tynNgJE+oI4jjiOknnhQC4pkGF8QOpnV0dfcBAvriu9URj2BtkyTDQtsnm9o+Y7Bdn65BtO2WRBAFBK2nGx7R+0lu0b8hGI9E4yruu6GZknAmz1EUmG3777zEmjASiVoLCOZsCoDeaMpWFXo0lb58XI9CKTySDRnQeCfndUaIIwYLR7zO7DACcOQ75hi/ElY0nLbA+tCTuWFidBlEJ08NEHHnzwgUcPgoL0QrDAB2RgSdowaFmSlZtXgIooHEzDWGPZdsCToOJcAFAPPfPE54wdcwWAjLQj0u9thpYkDUlrbGjImftCxbxkYiyLU2ki1o4tk9b+MQSxLjJr7Dp7PMlmVzabzXYFjQnjloY4bbg4m02SDPmPMqk7SDJgeDEyAizXzRjaPHtpeRUcAIJDXmGtXOnp6cnp2JxXNmPP6QeVoDC6IzSRNjtn0ITkyVDAliXamNY/aEmapND+4IrAxSlsZb1yUSf7Wvu5Ir8/D5k4wbUMSdL+Nc7S7w4tra3vDcG+YQJp2b7htBFQotwvGp35aj6f87TWvta6WPC19ufymwGiYuCMtTbCSlx0jiENZywEXMiAsSZHks2faJOmDoNSQ18Psjpf9XRY97Suad8rFX2tdb6r+eGCGQGgsJZlr61lNAhPAm5iM8baif9oNWtjZiaF/Kc4gpHsyWudr5bffyNb9ku6FjZqOprPcm2omBMSWiaJZI1kk3cA5zCMoeF3XbkfAiZb3gRHMCzva+3X2FVpTPa01xw/vTLBj2idn7aGCODgUtqYdi1nfE/LFm8Fdm7SxiTaJJoVIYLhZV/rYm02yUc784Xg+w5OKtZ87Xu6my+hX+T8BJtPIntIssmbIAMm0iTYaGjjDD8FEOc1vKq19Tl+znqaluVCza8EfjBrnUESOS+BDdZ9slkxFdKS1vBkOLiZNiGxmnCXJBUbHzJkx9xCuTHXhByfbenazJ8bjbo9GC4UDrJMnvkXsns8DS1JS3sQBKOCpMDQTnt+dt1EAh4JFaO9erNm6c9o9LTyc2nMpK5i0/vnT7VynfvDhWCFsI1eWla3BwQPMCRp7cwXXgpspXNOy5I0tnvFpFz4SYkml9VF/sBosTBrrGFRhzGA+zdrEqwhrU0wnD0ccLFBpWVJmrEzGP3ZoyVb9jVRiPG11obBhNBrjStYFiY0cuE3LYbTxlVsjMJRDBNo2a7hd1CA677IhiVZ65jy5ZSsYdQEPBhuTEVrv0XTbNQqZlyBzE8tNfyAZBgWeWhE3EHPsZFAY1qtwMbZN+EAgiU/JC1JNquNgNaS1vIZiESWapa9wh/e3LDhhRPG01Q+Csv57sCyo1D+tnNbcQAIBoxhEGO8TuP9PrEZx/2hAAjkhpBBaC0TAzauVCKIjKh6fqniVYq+Lpdp2ZXzS1Mm0fIPv7T7o+iHqMLwT0hDMpzCyV82GBvwNShEReGIPBm0QhMxLeZ2gwhilszrrmJB+76vvSpZzzX8ojfFNOuNfHmZ5R2JgWDw1aQhSdsztWFJ26zxn0MkDuJg1JN/kKQJTUiOXwOuINbFMTSe9nW+5LdyBVst5QuFVmf3zHJPiydDIVEBRxQYWmvZZs+KUEgWYJFjr/4kS5KzblwMDhIVVjz9wlqu5ucrXjHbUarX/XrVr/pNv/L9yWcptCkKm8wmGUTDINBnnb0VFNoVF8CAkatutOt2wwGFNl0c/nZXWWvta79Urhc9nS/UPD231XH4tnDbARwMu7qTyd0ABL2UjIt4pdC2Gjpky0Ip53u+9n3t+57n+b7H3+7CABe9dAB14st/+eXnf4z54vWz+/VzMA9FRQW9FmxYqFbrhe6ebLa7VK/X6w3vhFFw0HsRAFhkYbcf5nuFYSOfGdvJ6PTvf/h6wiXDgQzmrZNBrOvOZ3AAYMeHbrn9lodWR6yrMM9FKRHB/C8iCvEqKkhnp//Agf36KaS5AIAgdcV1XIkTbP3m06MhqdOuck6sk3NXgEoXwYBLnzy5HwRwsHHLBi0+DkdS5i6S9zoiEDzAkKGdOAwqTQT9fzYNEywCR5TcYEOGnDg6RqLpMOBHaw3vWQwA7qOh4cQREYXUFHmYAS2nPHr8MU83SVpb20IcOFjszm8eXhmSAi7Wr4WBtWwz4MMQhVUmkvxyoJK+ByVnWzJstkJjbBiStJW94B4yk2Er+Lp/KkCw/Td5kgwDQ4Yk2XjzJ0vDkNfCRSoKsPEZj/6tTPK7v5CGliSNDfnHMJF0gAiAwatvtsd2iw46j2wGxpiwRX69LASp6WQcJO4/m2RIsueuxeAgVUU5jiPiYKXzn9Ws/u3GdQCFdFYAlll7hSGAK0hfgYhSTgZR10GKiyilBCmsMOLzWT8/veeKQ5HaLnY0jH49WiSlFJaczlazSe4MJ6UgOCxLsusCR5DiK5989cUrINUVoqovAFZQOCDOCgAAMDIAnQEqYgBQAD4pEIZCIaEJ1396DAFCWQA05mB3F5gfa/N3sD+N4CqiPMc56/4HSe/O//A9wD9SOkB+0/4AfAD9Xv+L/s/d59F30AfIR+m/rAf6D2Df7B6gH7F+mP+5HwMftH+zPwC/y7+q/9X8/+4A9ADsFv672Yf1X8efPnxHenfYX9p8v++N/LXkp4AX41/Lf8V8wHIZ1Q/2fqBenfzD/Sf2T9yf7H6QWov3M+2b4N/yj/P+pv948MPu72A/41/Tf8z90/0lfwP+x/v37mf7X2d/mP9r/4H+X+AH+Qfzj/V/2r/J/+3/O//////cn7AP2N9jj9Wj1SrBRZfMy1eQvDpIYPHMVJSA9MnDdAYXKK6YaNJ4NIZ4+U7/Py0vuvcbkTQDq3s69mCuDc4J2GU+AHtyXjoIqKRXRuflDy5ooiiPpoZBlGrRl3GghbAKLPOtvtJhAUbPHbuOsTRPq8f2P9Z/RosgiapQ1aPV53eA1tV2wVAAO99rC6wUtr/17rvCs4+X5dk2T2xsoFMWxvY0zDzXb8pZicAA/v+tczer39RBC0pUCXCWiZVR9WmOdk+dDuKQVKgXeF41c6ZvpZmluTMSe3RBVyAOuzk/e/32y7leoibtKOml1r/+duYFpOiqg6KyaNqqMrYmEU+MlBOR4wYKcMs1EeBuRxs071+O06sjANv9qbYng0jJcQ7tiGHUo9CWZCYWjHP49QKVH9H5kshXG+3Ql/saiCIH0F+mc7ZTJSDvLbxWUU53R734HkHOVfMFlqGk/swjvdcP8lXw5QB92hSWhujPCyZkFKTAp/kw0SUDvqVRxcAjK3P/5KaskPytydK+SkSuzv9hOlibIWRPg6BIzR1cOnpxVRu68qMRc9ENfxABrDFsH18P3X8hELS5iNk0D5miTz7TKUDYlPASCkYMYtMt9P0GKFTi5QoIXkuUAvctwXAfaO4A0oDAJr+o8ExaO5DI8lsebtZRpSJBWVzb7OANqLGGUWTobfYqMN+WRGVfSfcCl/dpvyjJYMLP9DNgU5k/k9djL+CUswTK814b4iKo9BiUEARQsLOMxBcpGuzYSso7EtwkVG2dup5vo5fTRKAUJ+5pQ/Ep9Rv8cEss+nCxdCI1KI3drmfGVqAbUxIayUJwv6HgrjMdJCaUYEj02EDzgQfOa+BgP7azHZ/2zn/bGKJTgtKBXJpGLaHJMWdakyGpWayuz+wHVYOLGEdDkVdnxOJg5Zg6xluo7QCqa+/Y8OH0gDCwXiTCU9l5i5pdBXK/iuw3fTQbDVZcxNVKA5hv2Lodqp2RtSKEEh/9tuQvhS08WgvJH0gxuTUUksFOsGqInN0WzgddJfjVTBNDR2Lxp4SEcPNez83OV4rXjXaVuGUmCBhNPhakWUrkTIVRiajWroWQFZfAAu6PYpp9MNfz+otJ8MNAJI0OfhOTyo9jYrRS6KnKiyI/mv0UHp+9+jYYFUnAo/v1QGqYDQ19izmld/DD7hnkLzQYyacoAYvy/chovk6IiErRhPz/HZOcVK29wYfpAPRmfLQElAK4dD8U2aORQEk9xGyJdhE2qjbEhJCIlHRfwyaakEF+9iz+7o0O+3OibEjXc1tBB26ZAGHPhmbU+7cJnZjqMT37z/aqoPSSiXCllVXCBJZxoLH7XJxy79itlP9+acSum5vcapg8n67sdjjQBDV1vsTHFc5O5ssrjtzFfzvg/h/ekMsRJV1amtji89pkorUZ7uZM9Zmj/lKBXJM4dNdAFHz9qcm4K+UQOnXfPwTHDzv0pLBMPa2rQD451LW8qKkT8RAtWph/uzuCuPu+Gqwn/9o/p3hElq1bo+V15vSULoDzoL9MoFKisyoA6n+cWn4hLW2WIyaiyXbUn/J2cu1biMWUvBsEqFNJSOJQr8hugrrAqz8APSUVMOAzFRGp5xGMW8dnb67KVh2MTn61ISYHKn/6MrtIAcMHMDwPy5q2/uSeZvC0zZs469TVG6Zxl+bMJSC5CBY03UmABA0C6WfNiXmJHoedx+OHykM9TvZtiOa6A0fh76YDi7DgcRQZN4dMx114mjYkD/4fHYzXfes34+C/hjvkQrc9REeFJu6kx9h1ie8sToML2ERyXnAkbmp8g7KvrlSoscu1ilPTrYMyzVnov18vnnCjAI6SBo/9Qg0+s/PDGo0griQ8WHLDcYjZiF0G51sk3ukzWH4kfSL/Rz2n558GC3+4Unn5G2fhgHSRF6ab97vQncPHb4lNNxlvkv56yjheZN3L0AI1SN52qHBdfUUqWTQD1LMyMP9V+RPM4KoKKL3RSMpYz4X2PAs6K4xw/fX00Cln78AakuAobjb2h7yj2ZSWSqiGKMFiu8/mlVdmkOYppnGFjo3NgMUUFCHI0EBhalEuX+S63RvRlUJMfS7wNtKEAdNz5jp02fv64uCV9ZLwcm4Io3/Yum+iW35HPBwqK57N+XSJ0lubnKE9X//sxSP8Hx8aA+HBeDFAhKV1o6xOTe758lP0DcE3FANf776k0NgI758/IVMNbvuK47ew+hJx5Nq8eCfyZ+LYh4em+MKPglgCurEocdetAYoSwQEE7ipREJxfk35GZ/TX3SSLBv0F+++h2z6PkmCKdLe9RKOsKrGP/kYMCPPH+TeT8f5n5JPk/H+Z7IvsBzJc8KVCQ14ht5y82uzLpZui0JiScoL7Hs8OFM8r7e3/wnx1tHFmAVFCKyjgxBn1HW23rk6Ysbp4jgRLWLh2MSRcm9/M4n4eXrK8gxrr5V3V6ciC5a/v1haaZPoX+uyvWfbdTrW/sclTXNiflOHxw2SHKQwIpW9XKiueq1+tVmyNlmjaKgUMb/2+NQJIFitjJH/s0Qv5ZbcMwVYC1d/qYSurDtkgtQRDyfVUlw4Fg0pCgJbzldhT3mcVSeBSKgmddXuaKrUUrBHGwZnQJaVSoRz4cImb2BAivirlurKqanx2j4m6z/2dXbqIJzS/4w4A2x5IRCNOVEGAIB6hstvHokx84V/yyUqyPlVXl3UtLWOCPhRrKLxyGeTEnH4Z5g2vE7/Eh9HT7uEayzD0WqUVbbNB5jQ6DI5sJosJdAjJRyIdafKBj2DVjGgKPFn2wlzYsDjGZDLIhooT9SW3NHVNA78dhiZd9/wQmUWuhQ2JvrHZ+JJMvLF5HA+jipQ6yf5XJ03HV52L0UddEaHRzpPDbi/NbRA53GcSGK9wo9+0vYsXaGEibien0Xo4qTSGLDj8DKHXfaCdGRDJh9VfgnIQWST6fcIkwAH74gJHudYcQvRMTbQYavoyNbfmZ0Ly743sI0vMayqxb23OilPwmCDVIMu3OrNfcKAKxajJ4GFzzWUtid4UhhUmpA8y5R5UtKLHs8G/+Wl+1AANioqtdGBEgszJtdes5MU3rPdMeK1kaoDau1SDYazSBPR4p3r2qJDjoH+mQb9JcDCnkTe44xE/8x0TwGQpoEbP7QBprPlPTcrNVhLjs5MCeQmuSKW4ALHSkhi74snBLkKSm4ZbQlE8JUVj57tOjFFgL7+oo9HSrHtf2A6mRdxeKICT2LOeozkeqJu+U6eASHD1xQiYzJ1tUG460Pa+/+PvposwADqif27+Ep09bdI3+tdDSsSRNby63tk67jT03Jqjgihb4uMzYvbnWgbdP4ryjgPivRYhB4IxEZA56QdyAwwbRrf41LqIsKbYAAAAAAAA" },
  hw_cry: { w: 98, h: 98, cxN: 0.499, cyN: 0.578, wN: 0.44, src: "data:image/webp;base64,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" },
  us_smug: { w: 98, h: 60, cxN: 0.499, cyN: 0.652, wN: 0.4, src: "data:image/webp;base64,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" },
  us_yaha: { w: 98, h: 90, cxN: 0.499, cyN: 0.668, wN: 0.4, src: "data:image/webp;base64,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" },
  mm_tantrum: { w: 68, h: 29, cxN: 0.432, cyN: 0.592, wN: 0.44, src: "data:image/webp;base64,UklGRtoEAABXRUJQVlA4WAoAAAAQAAAAQwAAHAAAQUxQSPYBAAABoG3btmm7Gj8Q27Zt27Zt28mIbdu2bdu2baM9zHnmXMG9zxExAfI/N2zGyXT86/oDT/66Kg8eHG/5xyXdj/Xswtvw9VU7CT5CtSbl0wSkeH9MEEyGF7hPDusS6RUBvk8UQKgN+GukkKYDjHWaC9wKYA/As2fb5yh65OkDg8txbR2Az3jeABJ55QQW4X4IeBjWchrYaQyBZzZTvSYCxzx4CXS03AdYzQmsp/SCbavXCJwHWd4AJDO2G97fQb1Gu8F51XuYxYy0PqqgQByvioAOdHBMYchO+Gq5BSgowCvxTgWgIY0xlhqpLXExX37HvZyfrMC8u+m2YSrAQrFnNTy/55QAS30w/BuHIMl02n54M3LMUFTRWnkl4MLduqs+cxtbShzrT8b1LEeCEikhErq0nrZtbVQkibgmwdxkmQGRXCCfS/TP7G+eWEQkYt7qNfVGHnHObLFfI79YZ80SkV+8EolyJo5F4mwFjGKYrdx6cz9roVBDmQ68uxLGBjx+B3RKdJJDNhHJSjKRiOfRIqxK5pRE0RwiqTgHfCSr7QWu5x3isEIkBRQuzvi4TpJmflERyYQ9tk1iZ700MV74isB8cYzPQ5H8kLchwyO5SUExO1kaiWsp8Y8Mpaov5k4CSZZbgi2jqtXld5fBzCR/ecyaDetnlf+lVlA4IL4CAACQEACdASpEAB0APikSiEKhoSERpVQYAoSgCdMoSMNIEJg7RIzEIDlVfUb5gPN79Ce8NegB0nOAAdaP8l5IM8s+c3oB+AGyb/j35d9wByjWoT/QD0m/1r8T/6B7dNQv9Fv6/+Yv9k///KUfqMPXmNH5BRwwtFik0jqK7pUCnMWUh88rZTL1D3IKEI2ygYgA/vZvqQ/ircZ0n+rv/08b8gKiOv2L/ipQpZPv/SL+eyc6OvGq/EmVcml0dkeBYNsvEQcylioTOaqy3ACKyqkRqAxbgioEH2vABX0sam9ZorApkbCINwhg9vrVGSytoQMrT2zAIQhAJl6yPquOD/2w7/avpgcxUFC+0KMnv2uHP3Rl3rMt/dAj1IJJ4KF0v6RuMw2Yg5q1lPrLwrVaM6yVSmqM+Dy8YHOpfSPP+z2WSje1RwTxM4NzjN/Fy6dLrVf/+k2SHwgFfPVb8HLuvc+G8UIM2p80RdMaUPjk0Y8JiNXH5dguSKY4+H4aIw3ziGtoZYstEyxQP83AT1oAJ3WtY4z5ccL7FuW+n8yYTB9fMc9b7jZ5/XuEMJ1jPmQOvMf9Nj/4ug2MUyjQolmYgaX6zREfzuE8JofOsfJX1+L4msKuBdwRDHhCEZahPYN/6Rzf//xJ3K61ugXncl/iEQwwzZU/tDxaM1T/Jr7f5u9f+SUlLCtdqneVfaW8M8uYoCcC1jj4qPxQSXAo5AsAAehp7zAIp35eBHvz+GTy1KtWZvUB9xAfuzebWKmqT4cgXGt4lXP+MNV8cRGz5w/58lHtbT7OMxKzspOcIBqmhgj6cjyQ77vxs+Tt+KgBx3EHf2eAMo9f/htC///iIHvVAUcnRSD3johcHGt3510Q6FGh1d1XkyBagBuZQPhXGiB0e3nnQNNa38ufTniCfhv51D4WSXj06P+kUcOX9LY+lBgAAAA=" },
  mm_happy: { w: 54, h: 33, cxN: 0.432, cyN: 0.61, wN: 0.39, src: "data:image/webp;base64,UklGRkICAABXRUJQVlA4WAoAAAAQAAAANQAAIAAAQUxQSOkAAAABgLpt2/Hn+Qdme9G2lbzqaqcdq+9vaXFLjkaybasbyVvSHT4/v2O/HBETQBZobntnlV5N1wB+E/Q5BYCnMi15j3g/hHyYPsDiBORH8uQcFyB/K7zcXElnKyLXRhkAMlnAl+i4vcwgjm4D34CfhCrSiLVzARnqqZvBRf1NZgH8MHMDnCX7kkA+NUCLuwlAJtESEtjEQX0gG1qUtMn1EWPgGYrEeRsqWYUCwhxoX4UNqysVdqxMUCbWAtNmUQgImXFeNARgA4AvM2oFgHFPYu8XneFH/6YQREmdzewgW85uWRJB/B2TUshCBABWUDggMgEAAPAHAJ0BKjYAIQA+KRCGQiGhDK0mZgwBQllAFaRel2wF2O7xn/j8EALxE9CPfJTGp3qsAgHHFdzVdtBPceGKeSbOx9jmGFWKwAD+/mOv//+Pmp8pryF7AWfC/+GYjXFJ3ysM/z/z+rXRZT/kSZU5S9XtMpahb/p6JxR6wgvY5JY0Pl+z+MMWfjZSahl/KMlGWmglXusgDTZrA8kUeJDTPZ/PEnIEj0+BnOuIoT4wv0pep++qp4rfHsLtS84I8foeVV/bGTv0hA1mU43LBikPZEfIvZnB6SXOPiFEgpdhX+8W8iXe8crPQ5EeXm+wgiUJDiO+WpCuwac+NvZKEsFyfwamGUfDYLPlaXOUwRyYJDE+9xfEzTlP/paV/cf8/zXgfXfbSXctBn5TQ/rM2IP4gAAAAA==" },
  mm_cuteBeg: { w: 52, h: 28, cxN: 0.432, cyN: 0.585, wN: 0.39, src: "data:image/webp;base64,UklGRs4BAABXRUJQVlA4WAoAAAAQAAAAMwAAGwAAQUxQSMwAAAABgKtt//nlPYI82rZtHoNt1wl82mxtHUFjc22tnBptW++f9esT5oiYAPwn3ffFTZ+QLFEHIRf1IbsE/+6aFVo/LuhJPeZnDUmmzTXPTyTw82II7T9XO9haJnm7O5MM6wAYOnF+cHl0QptxNvrfB0uhs2ySJJutUOgGtUmHJJ2sdE9TYHBnzTcEhGQYlE4C2OAAAFny/oLxDWQdysgzQMgYJXgnL0hS2kn6a4ngZ1OhNkxEeiNm1rlTAP0B0L3N1c1caD8jOaouW6QMfz9WUDgg3AAAALAGAJ0BKjQAHAA+KRCHQqGhCgYCVgwBQljAJ0yu4IHqA2wHi5etJ6GN4a3jcKVCCgqjm6az3q+QzoFk1etwAP7+28L///EoFAANa1PS78ZPd5vzpR/fpJOPYRGfQ384AZ9ULDjfwGcc//KAYj/JBsnQ2qHAH6I7vPf9vJR8i2c7c/6sQ/+EB/jDR7/4lHP/1QOY9vpqEtgXdc6wwfFSV/hDNm//UpE0Wv/Fb5/i5RmU35Md860jE5XFnLifia6c24yRN/w3IP47jnpm2zmz4Rr30OlwuCMdFN9AAAA=" },
  mm_smug: { w: 73, h: 32, cxN: 0.432, cyN: 0.59, wN: 0.42, src: "data:image/webp;base64,UklGRqIEAABXRUJQVlA4WAoAAAAQAAAASAAAHwAAQUxQSMkBAAABkCvbtmlb8weebdu2bdu2jWg+K/J7oW3btm3bRg/22mutc86tG0fEBEi8OMlsgGcac0nfYlk5pjJi/6qOp/Qpo2GaxRWC6iPxhB+kjVwhrBWgo9sqgPSRGwhsDUMBUrpsBOokksiPxGNrhzwnjyYXEanZuWuzDq2aNKuXzVcb031Vi14O5g6nsVxR2I9sN9h38pD2HI5b/NQDtjn0dUv9FtgXUBN37VLnFikokuU8sEOtyrspHh+EJBXpOFdzNdAsIvkvAdzUqQoKjBF3jOfsKBHIuodBufZA0VU8qSRSQLFeI97gh9qMCJQFSnSHtxugknTUjNkXW0wRT9cC9kMC0hzIfpLglaRwP51IrhUBzS5ehwPTv7p0NcgwWJQZJgNlT8MYiXA6AOVByM1ATZNUXqfFp7KqHqzJCqSLkDQhXAEF/kl4zlySbViDAk/4k0AhX6Skq+kSnMaYzSK0PTdydYScXno0t5FLBsui4rFYHqnDHvE5HvKJlDg8yyCy2Eazie/M6R2SvKOAyGwoJgLUNInkHKAzJk7W0glKSNQC1TICBwypw2KxCfYS031sviaNLclm+AyFJOYVFDgtceAegkniAlF4JfFuAFZQOCCyAgAAsBEAnQEqSQAgAD4pEodCoaEKbVYADAFCWMAnTMOSZSO7C3dI4UIDbAc8V6HP8fvgG8e4BL/K/oA8c/7B+DXOsfwf6bTGv6P+MeoAagDzOv1z8UP7N7gMx3+m/k3+//KgfoAnT5asbflzVtZ63WczxMTdesQhfJQyvHklPd9U8IRXD5rQh8/NLdK0dkTyW6b+nfn0C6UAAP77ov46y4Fr0DZO0ppxHh9sIrBxOl6516YUoV5wlHPhPrxmDOXovj3Cr7+K0My5OJGnVWIwLlG5kuSFol3/+kHmciLguLUIXtuPgtcQK//CjX8p9i0Gbq1Zn/hfWgt+f362nvwHi+W+jppCP1eSwxy0fv5XNrwvpFoOtrNfi0W/3D1jOuhHHX9Mf3K9hVGG8uNI4hBqeaj2qIm3Zd8un3IE3IB3sg/MU/hiFoSAoxaQYNC2Ca0KPaBtWiYQQ6m9n3LLGbY7n1byf6CPfO4ul2ecMsST2lGMCD+Dc1N/9a2HfDXnCO95XTEpPxfwGh736ePoth3jF4QuRZ+ONm++R54crcCdn4iUFpw1s5csW6yCm6UQEN/5XL/86m//OY/7wEyEHdij+maeKytVofzkr9M9VXqmr09xVhPJo09gY9MfpbwWK242Oa1DPOqtpHOrzjCaPNo07fs8TuGFZtZ7OyTL+drc/Uf+Uz4ZF6LreGNEX/Wf3x/w5W8ICxdbQCwgRqTTYv9St0MD3gq05Zb/8h4V3xkyT04NYRS7M6lJ9yjU3HdA1CxvcqQgy0ErOCMclFT0+EmTIhGNWRJR+jvuUge9l5lledk79lCBVLw9azmjh6cfKHX/dBJO7I4cFL+kABywDQJsq+jiCOgu/Ej2ZDi+3b/87oz//M/fbahlBULLnug0+vqMIpUi7EMN9rC6n9k2OzYwOXF2LmAA" },
  mm_sleepy: { w: 47, h: 25, cxN: 0.432, cyN: 0.598, wN: 0.39, src: "data:image/webp;base64,UklGRrYBAABXRUJQVlA4WAoAAAAQAAAALgAAGAAAQUxQSKoAAAABgJpt27LlHuF3d6G5DUBzKgs43UlvwhKZxhQMQXKX5DKAXTjv/xzH3yNiAlQPJw+eL27XrPC7qblZ1+On0hn8V21LgLMkdw4bOUPSGN+dHUUc3/vMfE8CTBmSHICfVNWP1Lv+r1RMUmCLBk8eT+mSdMqUkSAw3OpgxIi6r/l5e0DzTNdOGnpikyV+vLKgRf5YNKGpK3jpk92gbDfyY8qMdr4ty3JlPKy6DVZQOCDmAAAAMAcAnQEqLwAZAD4pDoRCIYarAAYAoSygEFBzAbYDcAbwBvGn+QwQD+AfQAEVtZzgknEO1tVvC6YXqJLZ/7gfKAQAAPmtBwXi+amtLDsJ6PXk89E5f/nIb/u+hk6UBkX/qecnOaRR3PriwkB+PTQBzfkBag5aDUi1UHVEZmnsf/aEdhLbmEfrDH52t7+512ZR9U99+FIFThgcss1uzvNN+0suRqSuyTNZU0ll7Y5QNP4ssyEiItjONFXN7lVmdP6f/6XNTVs/xfN9Pv+1dZSyV5pqhJU2Jl6SPMiZaTv6lpX7V+AAAAA=" }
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

// Map (nhân vật, biểu cảm) -> đúng decal vẽ tay gốc riêng của nhân vật đó!
function resolveChiikawaDecalKey(charId, expr) {
  if (charId === "momonga") {
    if (expr === "tantrum" || expr === "cry" || expr === "scared") return "mm_tantrum";
    if (expr === "happy" || expr === "dance" || expr === "love" || expr === "sparkle") return "mm_happy";
    if (expr === "cuteBeg" || expr === "pet") return "mm_cuteBeg";
    if (expr === "blep" || expr === "pout" || expr === "frugal") return "mm_smug";
    if (expr === "tired" || expr === "sleep") return "mm_sleepy";
    return null;
  }
  if (charId === "usagi") {
    if (expr === "usagiGrin" || expr === "happy" || expr === "dance" || expr === "love" || expr === "sparkle") return "us_yaha";
    if (expr === "blep" || expr === "pet" || expr === "chew") return "us_smug";
    return null;
  }
  if (charId === "hachiware") {
    if (expr === "happy" || expr === "dance" || expr === "love" || expr === "sparkle") return "hw_happy";
    if (expr === "focusBlep" || expr === "blep" || expr === "question") return "hw_shy";
    if (expr === "cry" || expr === "scared") return "hw_cry";
    if (expr === "pet") return "ck_pet";
    if (expr === "pout" || expr === "frugal") return "ck_pout";
    return null;
  }
  // Chiikawa (8 biểu cảm Nagano nguyên bản riêng!)
  if (expr === "cry") return "ck_cry";
  if (expr === "scared") return "ck_scared";
  if (expr === "pout" || expr === "frugal") return "ck_pout";
  if (expr === "strain") return "ck_grimace";
  if (expr === "brave") return "ck_brave";
  if (expr === "happy" || expr === "dance" || expr === "sparkle") return "ck_happy";
  if (expr === "pet") return "ck_pet";
  if (expr === "love") return "ck_love";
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
  // Rung vi mô cực nhẹ khi khóc òa / sợ run / Momonga ăn vạ để mặt sống động!
  const jX = (expr === "cry" || expr === "scared" || expr === "tantrum") ? Math.sin(clk * 42) * 0.28 : 0;
  const jY = (expr === "cry" || expr === "scared" || expr === "tantrum") ? Math.cos(clk * 36) * 0.22 : 0;
  const px = dx + dw * dm.cxN - drawW * 0.5 + jX;
  const py = dy + dh * dm.cyN - drawH * 0.5 + jY;
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, px, py, drawW, drawH);
  // Tia sao 4 cánh lấp lánh nhẹ bên ngoài cho sparkle / cuteBeg!
  if ((expr === "sparkle" || expr === "cuteBeg") && typeof drawNoriSparkle === "function") {
    drawNoriSparkle(ctx, dx + dw * 0.08, dy + dh * 0.34, 2.1, 0.90);
    drawNoriSparkle(ctx, dx + dw * 0.90, dy + dh * 0.28, 1.8, 0.88);
  }
  // Bong bóng ngủ trong suốt cho Momonga khi ngủ/buồn ngủ!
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

  if (expr === "blink") {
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

  ctx.save();
  if (alpha < 1) ctx.globalAlpha = alpha;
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
          chiikawaExpr: (usagiDeadpanHop > 1.2 || budgetCat.hopTimer > 0.04) ? "usagiGrin" : (usagiSmug ? "blep" : "normal"),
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
          chiikawaExpr: "cry",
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
        chiikawaExpr: isPet ? "pet" : isTired ? "tired" : isCeleb ? "happy" : ((hunterCat.clock % 6.2) > 4.4 ? "focusBlep" : "normal"),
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
/* tusach-nori-v116 */
