/* =====================================================================
   FILE: 15-meo-nori.js
   NỘI DUNG: Mèo Nori: cảm xúc, di chuyển, vẽ, ngủ, vuốt ve
   (Tách từ nori.js — thứ tự nạp trong index.html quan trọng, đừng đảo)
   ===================================================================== */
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
  toy: {
    active: false,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    rot: 0,
    vrot: 0,
    icon: "🧶",
    color: "#E05A47",
    age: 0,
    bounces: 0,
    caughtTimer: 0,
  },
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
const CHIIKAWA_IDLE_EXPRS = ["brightSmile", "happy", "love", "sparkle", "dance", "brave", "read", "teary", "scared", "question", "grimace"];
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
  const _isCkTr = typeof isChiikawaSurface === "function" && isChiikawaSurface();
  if (withHop) {
    nori.hopV = _isCkTr ? -80 : -114;
    nori.squashV = _isCkTr ? 2.6 : 5.2;
  } else {
    nori.squashV = chosen === "pout" || chosen === "gasp" ? (_isCkTr ? -1.8 : -3.0) : (_isCkTr ? 1.6 : 2.5);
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
  } else if (chosen === "cry" || chosen === "waterfall" || chosen === "scared" || chosen === "teary") {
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
    nori.squashV = isChiikawaSurface() ? 0.6 : 3.6;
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
    nori.squashV = isChiikawaSurface() ? 0.4 : 2.0;
  }
  if (nori.state === "walk" || nori.state === "run") {
    const stageW = Math.max(320, nori.w || 340);
    const isCkMove = isChiikawaSurface();
    const kickSpd = nori.state === "run"
      ? (isCkMove ? Math.max(115, stageW * 0.24) : Math.max(135, stageW * 0.28))
      : (isCkMove ? Math.max(72, stageW * 0.16) : Math.max(88, stageW * 0.19));
    if (!wasMoving) {
      nori.gait = isCkMove ? 0 : 0.18;
      // Ease-in đề-pa mượt: không vọt thẳng vận tốc cực đại ở frame đầu
      nori.vx = nori.dir * kickSpd;
      nori.moveMix = Math.max(nori.moveMix, 0.16);
    } else if (nori.vx * nori.dir < kickSpd * 0.65) {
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
      // Chiikawa giữ 100% mặt decal gốc (cười rưng rưng bắn tim); theme Nori lăn ngửa làm nũng!
      if (typeof isChiikawaSurface === "function" && isChiikawaSurface()) {
        triggerNoriExpression("love", 2.8, false);
        spawnNoriParticle("heart", nori.x - 10, 12, { vx: -7, vy: -15, life: 0.95, size: 4.4 });
        spawnNoriParticle("heart", nori.x + 10, 10, { vx: 7, vy: -17, life: 1.0, size: 4.8 });
      } else {
        triggerNoriExpression("bellyup", 3.4, false);
      }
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
      if (typeof maybeShowMascotBubble === "function") maybeShowMascotBubble("books");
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

  // Vật lý đồ chơi tung cho Nori vồ
  if (nori.toy && nori.toy.active) {
    const t = nori.toy;
    const stageW = Math.max(160, nori.w || 340);
    const minX = 16;
    const maxX = Math.max(40, stageW - 16);
    const floorY = 32.5;
    t.age += dt;
    t.vy += 460 * dt;
    t.x += t.vx * dt;
    t.y += t.vy * dt;
    t.rot += t.vrot * dt;
    if (t.y < 7) {
      t.y = 7;
      if (t.vy < 0) t.vy *= -0.5;
    }
    if (t.y >= floorY) {
      t.y = floorY;
      if (Math.abs(t.vy) > 42) {
        t.vy = -Math.abs(t.vy) * 0.72;
        t.vx *= 0.92;
        t.vrot *= 0.88;
        t.bounces++;
        if (typeof SFX.toyBounce === "function") SFX.toyBounce(Math.min(1.4, 0.75 + Math.abs(t.vy) / 220));
        spawnNoriParticle("dust", t.x, 36.5, { vx: (Math.random() - 0.5) * 28, vy: -8, life: 0.28, size: 2.2 });
      } else {
        t.vy = 0;
        t.vx *= 0.95;
        t.vrot *= 0.9;
      }
    }
    if (t.x <= minX) {
      t.x = minX;
      t.vx = Math.abs(t.vx) * 0.84;
      t.vrot = -t.vrot;
      if (typeof SFX.toyBounce === "function") SFX.toyBounce(0.95);
    } else if (t.x >= maxX) {
      t.x = maxX;
      t.vx = -Math.abs(t.vx) * 0.84;
      t.vrot = -t.vrot;
      if (typeof SFX.toyBounce === "function") SFX.toyBounce(0.95);
    }

    nori.targetX = Math.max(20, Math.min(maxX, t.x));
    if (nori.state === "sleep" || nori.state === "tired") {
      nori.state = "run";
      nori.tiredTimer = 0;
      nori.stamina = Math.max(60, nori.stamina);
    } else if (nori.state === "idle" && Math.abs(nori.targetX - nori.x) > 10) {
      nori.state = "run";
    }

    if ((t.age > 0.25 && Math.abs(nori.x - t.x) < 19 && t.y >= 16) || t.age > 4.2) {
      t.active = false;
      t.caughtTimer = 0.22;
      nori.x = Math.max(20, Math.min(maxX, t.x));
      nori.targetX = nori.x;
      nori.vx = 0;
      nori.state = "idle";
      nori.idleTimer = 0;
      nori.hopV = -170;
      nori.squashV = 4.6;
      triggerNoriExpression("love", 2.1, false);
      state.catPlayCount = Math.max(0, Number(state?.catPlayCount) || 0) + 1;
      saveState();
      syncNoriTreatButtonUI();
      for (let i = 0; i < 5; i++) {
        spawnNoriParticle(i % 2 === 0 ? "heart" : "star", nori.x + (i - 2) * 8, 10, {
          vx: (i - 2) * 11,
          vy: -18 - Math.random() * 7,
          life: 0.95,
          size: 4.6,
        });
      }
      if (typeof SFX.treat === "function") {
        SFX.treat(isLotrSurface() ? getLotrCharForSlot("main") : "chiikawa");
      } else {
        SFX.catMeow("happy", isLotrSurface() ? getLotrCharForSlot("main") : "chiikawa");
      }
      const toyInfo = getCurrentToyInfo();
      showMascotSpeechBubble("books", `Vồ trúng ${toyInfo.icon} ${toyInfo.name} rồi! Đã chơi ${state.catPlayCount} lần ★`);
    }
  } else if (nori.toy && nori.toy.caughtTimer > 0) {
    nori.toy.caughtTimer = Math.max(0, nori.toy.caughtTimer - dt);
  }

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
    const isCkSpd = isChiikawaSurface();
    const walkSpd = isCkSpd ? Math.max(205, stageW * 0.46) : Math.max(280, stageW * 0.62);
    const stopVxThresh = Math.max(48, walkSpd * 0.22);
    const finishNoriArrival = () => {
      const wasRunning = nori.state === "run";
      nori.x = nori.targetX;
      nori.vx *= 0.25;
      nori.state = "idle";
      nori.idleTimer = 0;
      const landSquash = wasRunning ? -3.6 : -2.1;
      if (wasRunning) {
        triggerNoriExpression("love", 1.15, false);
      } else if (isOverMonthlyBudget() && Math.random() < (isChiikawaSurface() ? 0.14 : 0.45)) {
        triggerNoriExpression(isChiikawaSurface() ? (Math.random() < 0.55 ? "grimace" : "question") : "pout", 1.6, false);
      } else if (Math.random() < 0.35) {
        triggerNoriExpression("", 1.5, false);
      }
      // Giữ nhịp nhún phanh êm, không bị triggerNoriExpression ghi đè giật ngược
      nori.squashV = landSquash;
      if (typeof flushAfterNoriMove === "function") setTimeout(flushAfterNoriMove, 260);
    };
    if (dist <= 1.8 && Math.abs(nori.vx) < stopVxThresh) {
      finishNoriArrival();
    } else {
      nori.dir = dx >= 0 ? 1 : -1;
      const boost = Math.min(1, Math.max(0, (nori.switchTimes.length - 2) / 4));
      const runSpd = Math.max(440, stageW * 0.96) + boost * Math.max(150, stageW * 0.22);
      const maxSpd = nori.state === "run" ? runSpd : walkSpd;
      const brakeDist = Math.max(76, stageW * 0.15);
      const arriveFactor = dist < brakeDist ? Math.max(0.09, Math.pow(dist / brakeDist, 0.85)) : 1;
      const desiredVx = nori.dir * maxSpd * arriveFactor;
      const accelRate = dist < brakeDist ? 15.5 : 13.5;
      nori.vx = smooth(nori.vx, desiredVx, accelRate);
      const stepX = nori.vx * dt;
      if (stepX * dx > 0 && Math.abs(stepX) >= dist) {
        finishNoriArrival();
      } else {
        nori.x += stepX;
        const prevStepTick = Math.floor(nori.gait / 2.6);
        const isCkHopGait = isChiikawaSurface();
        nori.gait += dt * (isCkHopGait ? (nori.state === "run" ? 15.0 : 13.0) : (nori.state === "run" ? 22 : 18.5));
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
    targetTilt = isCkPhys ? (nori.dir * 0.05) : (nori.dir * 0.07);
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

  const _ltBellyRole = isLotrSurface() ? getLotrCharForSlot("main") : null;
  const _wzBellyRole = isWizardSurface() ? getWizardCharForSlot("main") : null;
  if (_ltBellyRole && typeof drawNoriLotrBellyUpBack === "function") {
    drawNoriLotrBellyUpBack(ctx, _ltBellyRole, brx, bry, outlineCol, nori.clock);
  }
  if (_wzBellyRole && typeof drawNoriWizardBellyUpBack === "function") {
    drawNoriWizardBellyUpBack(ctx, _wzBellyRole, brx, bry, outlineCol, nori.clock);
  }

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

  if (_ltBellyRole && typeof drawNoriLotrBellyUpFront === "function") {
    drawNoriLotrBellyUpFront(ctx, _ltBellyRole, brx, bry, outlineCol, nori.clock, traceBellyBody, pawDefs);
  }
  if (_wzBellyRole && typeof drawNoriWizardBellyUpFront === "function") {
    drawNoriWizardBellyUpFront(ctx, _wzBellyRole, brx, bry, outlineCol, nori.clock, traceBellyBody, pawDefs);
  }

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

  const _ltBellyHasBeard = Boolean(_ltBellyRole && typeof hasLotrBeard === "function" && hasLotrBeard(_ltBellyRole));
  const _wzBellyHasBeard = Boolean(_wzBellyRole && typeof hasWizardBeard === "function" && hasWizardBeard(_wzBellyRole));
  if (!_ltBellyHasBeard && !_wzBellyHasBeard) {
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
  }

  drawNoriWizardFaceGear(ctx, pal, nori.clock, _wzBellyRole || getWizardCharForSlot("main"), 0, 0);
  if (_ltBellyHasBeard && typeof drawNoriLotrFaceBeard === "function") {
    drawNoriLotrFaceBeard(ctx, _ltBellyRole, pal, outlineCol, { clock: nori.clock, openMouth: true, isBellyUp: true, mouthY: 0.6, spread: 2.9 });
  }
  if (_wzBellyHasBeard && typeof drawNoriWizardFaceBeard === "function") {
    drawNoriWizardFaceBeard(ctx, _wzBellyRole, pal, outlineCol, { clock: nori.clock, openMouth: true, isBellyUp: true, mouthY: 0.6, spread: 2.9 });
  }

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

  // 3. Tay giơ lên khi tung tim / hóng hớt / vui vẻ (tự bọc tay áo LOTR liền khối bằng clip!)
  if (showArms) {
    const _ltArmRole = mode === "fill" && typeof isLotrSurface === "function" && isLotrSurface() && typeof fillNoriLotrWaveArmSleeve === "function"
      ? (geom.lotrChar || (typeof getLotrCharForSlot === "function" ? getLotrCharForSlot("main") : null))
      : null;
    const _wzArmRole = mode === "fill" && typeof isWizardSurface === "function" && isWizardSurface() && typeof fillNoriWizardWaveArmSleeve === "function"
      ? (geom.wizardChar || (typeof getWizardCharForSlot === "function" ? getWizardCharForSlot("main") : null))
      : null;

    ctx.beginPath();
    ctx.moveTo(-rx * 0.76, -ry * 0.46);
    ctx.quadraticCurveTo(-rx * 1.24, -ry * 0.84 + armWave, -rx * 1.0, -ry * 1.12 + armWave);
    ctx.quadraticCurveTo(-rx * 0.8, -ry * 0.96 + armWave, -rx * 0.66, -ry * 0.6);
    ctx.closePath();
    drawShape();
    if (_ltArmRole) fillNoriLotrWaveArmSleeve(ctx, _ltArmRole, rx, ry, armWave, -1);
    if (_wzArmRole) fillNoriWizardWaveArmSleeve(ctx, _wzArmRole, rx, ry, armWave, -1);

    ctx.beginPath();
    ctx.moveTo(rx * 0.76, -ry * 0.46);
    ctx.quadraticCurveTo(rx * 1.24, -ry * 0.84 - armWave, rx * 1.0, -ry * 1.12 - armWave);
    ctx.quadraticCurveTo(rx * 0.8, -ry * 0.96 - armWave, rx * 0.66, -ry * 0.6);
    ctx.closePath();
    drawShape();
    if (_ltArmRole) fillNoriLotrWaveArmSleeve(ctx, _ltArmRole, rx, ry, armWave, 1);
    if (_wzArmRole) fillNoriWizardWaveArmSleeve(ctx, _wzArmRole, rx, ry, armWave, 1);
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

  // 3. Dáng chạy (Chiikawa nhảy tưng tưng êm y hệt Anoko; theme khác chạy mượt kiểu Nori)
  const moveBob = _isCkMain
    ? Math.pow(Math.abs(Math.sin(nori.gait)), 0.76) * (2.25 + nori.runMix * 0.40) * nori.moveMix
    : Math.abs(Math.sin(nori.gait)) * 2.2 * nori.moveMix;
  const ckRunSq = _isCkMain && nori.moveMix > 0.02
    ? -Math.cos(nori.gait * 2) * 0.048 * nori.moveMix
    : 0;
  const ckRunWaddle = _isCkMain && nori.moveMix > 0.02
    ? Math.sin(nori.gait) * 0.04 * nori.moveMix
    : 0;

  // 2. Bóng mềm bám sát viền trên thanh tab (ẩn khi Chiikawa nằm ngủ trên chăn gối để không tạo cảm giác bay lơ lửng!)
  if (!(_isCkMain && nori.sleepMix > 0.55 && !nori.isPetting)) {
    const shadowRx = 16.2 + (_isCkMain ? -moveBob * 0.55 : nori.moveMix * 2.5) + nori.sleepMix * 3.0 + nori.tiredMix * 3.5 + nori.bellyMix * 3.2 - Math.abs(nori.hopY) * 0.2;
    ctx.fillStyle = isDark ? "rgba(0, 0, 0, 0.5)" : "rgba(28, 25, 22, 0.14)";
    ctx.beginPath();
    ctx.ellipse(nori.x, groundY + 0.5, Math.max(6, shadowRx), 1.8, 0, 0, Math.PI * 2);
    ctx.fill();
  }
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
    } else if (nori.expr === "cry" || nori.expr === "waterfall" || nori.expr === "scared" || nori.expr === "teary") {
      ckIdleSqY = -0.036 + Math.sin(nori.clock * 14) * 0.015;
      ckIdleSqX = 0.032 - Math.sin(nori.clock * 14) * 0.012;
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
  const scaleX = 1 - nori.squash * 0.72 - ckRunSq * 0.45 + ckIdleSqX - breath * 0.4 - petSquish * 0.8 + chewPulse + nori.sleepMix * 0.2 * _ckNoSleepSquash + nori.tiredMix * 0.24;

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
  const legLiftOff = (_isCkMain ? 1.1 : 2.2) * legVis;
  ctx.translate(nori.x + wobbleX, groundY - legLiftOff + nori.hopY - moveBob - ckIdleHop);
  ctx.rotate(nori.tilt + ckRunWaddle);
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
    else if (nori.expr === "cry" || nori.expr === "waterfall" || nori.expr === "teary" || nori.expr === "scared" || nori.expr === "grimace" || nori.expr === "softSmile" || nori.expr === "brightSmile") _ckMainExpr = nori.expr;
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
    targetBodyW: 37.0,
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
    const _ltMainRole = isLtNori ? getLotrCharForSlot("main") : null;
    const _ltMainRig = isLtNori ? {
      dir: nori.dir || 1,
      faceDir: nori.faceDir,
      faceShift: nori.faceDir * 3.4,
      lookY: 0,
      vx: nori.vx,
      moveMix: nori.moveMix,
      hopY: nori.hopY,
      gait: nori.gait,
      isPetting: nori.isPetting,
      isSleeping: nori.sleepMix > 0.55,
      isAlert: nori.expr === "gasp" || nori.expr === "sparkle" || nori.expr === "pout",
    } : null;
    if (isLtNori) {
      drawNoriLotrBackProp(ctx, _ltMainRole, rx, ry, outlineCol, nori.clock, nori.dir || 1, false, _ltMainRig);
    }
    if (isWzNori) {
      const _wzMainRig = {
        dir: nori.dir || 1,
        faceDir: nori.faceDir,
        faceShift: nori.faceDir * 3.4,
        lookY: 0,
        vx: nori.vx,
        moveMix: nori.moveMix,
        hopY: nori.hopY,
        gait: nori.gait,
        isPetting: nori.isPetting,
        isSleeping: nori.sleepMix > 0.55,
        isAlert: nori.expr === "gasp" || nori.expr === "sparkle" || nori.expr === "pout",
      };
      drawNoriWizardBackProp(ctx, getWizardCharForSlot("main"), rx, ry, outlineCol, nori.clock, nori.dir || 1, false, _wzMainRig);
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
    const _wzCloakRole = getWizardCharForSlot("main");
    const _wzCloakRig = {
      dir: nori.dir || 1,
      faceDir: nori.faceDir,
      faceShift,
      lookY: 0,
      vx: nori.vx,
      moveMix: nori.moveMix,
      hopY: nori.hopY,
      gait: nori.gait,
      isPetting: nori.isPetting,
      isSleeping: nori.sleepMix > 0.55,
      isAlert: nori.expr === "gasp" || nori.expr === "sparkle" || nori.expr === "pout",
    };
    drawNoriWizardScarf(ctx, rx, ry, faceShift, outlineCol, nori.clock, false, _wzCloakRole, _wzCloakRig);
    if (typeof drawNoriWizardFaceFraming === "function") {
      drawNoriWizardFaceFraming(ctx, _wzCloakRole, rx, ry, outlineCol, nori.clock, _wzCloakRig);
    }
    if (typeof drawNoriWizardBounceLight === "function") {
      const _wzBlSide = nori.moveMix > 0.15 ? nori.dir : (nori.faceDir < -0.15 ? -1 : 1);
      drawNoriWizardBounceLight(ctx, _wzCloakRole, rx, ry, _wzBlSide, nori.clock, _wzCloakRig);
    }
  } else if (isLotrSurface()) {
    const _ltCloakRole = getLotrCharForSlot("main");
    const _ltCloakRig = {
      dir: nori.dir || 1,
      faceDir: nori.faceDir,
      faceShift,
      lookY: 0,
      vx: nori.vx,
      moveMix: nori.moveMix,
      hopY: nori.hopY,
      gait: nori.gait,
      isPetting: nori.isPetting,
      isSleeping: nori.sleepMix > 0.55,
      isAlert: nori.expr === "gasp" || nori.expr === "sparkle" || nori.expr === "pout",
    };
    drawNoriLotrCloak(ctx, rx, ry, faceShift, outlineCol, nori.clock, false, _ltCloakRole, _ltCloakRig);
    if (typeof drawNoriLotrFaceFraming === "function") {
      drawNoriLotrFaceFraming(ctx, _ltCloakRole, rx, ry, outlineCol, nori.clock, _ltCloakRig);
    }
    if (typeof drawNoriLotrBounceLight === "function") {
      const _ltBlSide = nori.moveMix > 0.15 ? nori.dir : (nori.faceDir < -0.15 ? -1 : 1);
      drawNoriLotrBounceLight(ctx, _ltCloakRole, rx, ry, _ltBlSide, nori.clock, _ltCloakRig);
    }
  } else if (isDarthVaderNori()) {
    drawNoriDarthVaderSuit(ctx, rx, ry, faceShift, outlineCol, nori.clock, false, isVaderFull);
  } else if (typeof drawNoriStyleSurfaceCollar === "function") {
    drawNoriStyleSurfaceCollar(ctx, rx, ry, faceShift, outlineCol, nori.clock);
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

  // Mũ ngủ nhỏ siêu cute khi ngủ ban đêm (23h–5h), hoặc Mũ Phù thủy / Đội đầu Trung Địa 2.5D lúc thức!
  if (!_ckSpriteDrawn && nori.sleepMix > 0.55 && isLateNightHour()) {
    const isWzCap = isWizardSurface();
    const isLtCap = isLotrSurface();
    const ltSleepRole = isLtCap ? resolveLotrOutfitRole(getLotrCharForSlot("main")) : "";
    const ltSleepSt = isLtCap && typeof getLotrRoleStyle === "function" ? getLotrRoleStyle(ltSleepRole) : null;
    const wzSleepRole = isWzCap && typeof resolveWizardOutfitRole === "function" ? resolveWizardOutfitRole(getWizardCharForSlot("main")) : "";
    const wzSleepSt = isWzCap && typeof getWizardRoleStyle === "function" ? getWizardRoleStyle(wzSleepRole) : null;
    if (isLtCap && ltSleepRole === "balrog") {
      drawNoriLotrHeadgear(ctx, "balrog", rx, ry, outlineCol, nori.clock, 0, { faceDir: 0, faceShift: 0, isSleeping: true });
    } else if (!(isLtCap && ltSleepSt && ltSleepSt.noCap) && !(isWzCap && wzSleepSt && wzSleepSt.noCap)) {
      const wpCap = isWzCap ? getWizardPropPalette() : null;
      const lpCap = isLtCap ? getLotrPropPalette() : null;
      ctx.save();
      ctx.translate(-1.5, -ry * 1.85);
      ctx.rotate(-0.18);
      ctx.fillStyle = _isCkMain ? "#F28EA8" : isWzCap ? (wzSleepSt && wzSleepSt.cap ? wzSleepSt.cap : wpCap.scarfA) : isLtCap ? (ltSleepSt && ltSleepSt.cap ? ltSleepSt.cap : lpCap.cloak) : "#5A7FD6";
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
      ctx.fillStyle = isWzCap ? (wzSleepSt && wzSleepSt.pom ? wzSleepSt.pom : wpCap.gold) : isLtCap ? (ltSleepSt && ltSleepSt.pom ? ltSleepSt.pom : lpCap.ring) : "#FFFFFF";
      ctx.beginPath();
      ctx.arc(7.6, -3.4, 2.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  } else if (isWizardSurface() && !gearDetached) {
    drawNoriWizardHat(ctx, rx, ry, outlineCol, nori.clock, 0, getWizardCharForSlot("main"), {
      faceDir: nori.faceDir,
      faceShift,
      moveMix: nori.moveMix,
      isPetting: nori.isPetting,
      isSleeping: nori.sleepMix > 0.55,
      isAlert: nori.expr === "gasp" || nori.expr === "sparkle" || nori.expr === "pout",
    });
  } else if (isLotrSurface() && (!gearDetached || getLotrCharForSlot("main") === "balrog")) {
    drawNoriLotrHeadgear(ctx, getLotrCharForSlot("main"), rx, ry, outlineCol, nori.clock, 0, {
      faceDir: nori.faceDir,
      faceShift,
      moveMix: nori.moveMix,
      isPetting: nori.isPetting,
      isSleeping: nori.sleepMix > 0.55,
      isAlert: nori.expr === "gasp" || nori.expr === "sparkle" || nori.expr === "pout",
    });
  } else if (!gearDetached && nori.sleepMix <= 0.55 && typeof drawNoriStyleSurfaceHat === "function") {
    drawNoriStyleSurfaceHat(ctx, rx, ry, faceShift, outlineCol, nori.clock);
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

  const _ltMainRoleFace = isLtNori ? getLotrCharForSlot("main") : null;
  const _wzMainRoleFace = isWzNori ? getWizardCharForSlot("main") : null;
  const _ltMainHasBeard = Boolean(_ltMainRoleFace && typeof hasLotrBeard === "function" && hasLotrBeard(_ltMainRoleFace));
  const _wzMainHasBeard = Boolean(_wzMainRoleFace && typeof hasWizardBeard === "function" && hasWizardBeard(_wzMainRoleFace));
  const _anyMainHasBeard = _ltMainHasBeard || _wzMainHasBeard;
  // Miệng Nori gốc mềm rộng (riêng Chiikawa: miệng ω nhỏ gọn + nét cằm bé xíu chuẩn bản gốc)
  const drawNoriMouthW = (my = 0.75, spread = 2.65, openSmile = false, skipChin = false) => {
    if (_anyMainHasBeard) return;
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

    if (!_anyMainHasBeard) {
      const pant = Math.abs(Math.sin(nori.clock * 12));
      ctx.fillStyle = pal.pink;
      ctx.strokeStyle = pal.mouthLine;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(0, 2.7 + pant * 0.9, 2.3, 2.0 + pant * 1.0, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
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
    if (!_anyMainHasBeard) {
      const lick = Math.sin(nori.clock * 14) * (_isCkMain ? 0.28 : 0.4);
      ctx.fillStyle = pal.pink;
      ctx.strokeStyle = pal.mouthLine;
      ctx.lineWidth = _isCkMain ? 1.12 : 1.3;
      ctx.beginPath();
      ctx.ellipse((_isCkMain ? 1.35 : 2.0) + lick, _isCkMain ? 2.85 : 2.5, _isCkMain ? 1.15 : 1.7, _isCkMain ? 1.40 : 2.0, 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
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
      if (!_anyMainHasBeard) {
        ctx.moveTo(-2.2, 2.0);
        ctx.quadraticCurveTo(0, 0.3, 2.2, 2.0);
      }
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
      if (!_anyMainHasBeard) {
        ctx.fillStyle = pal.pink;
        ctx.strokeStyle = pal.mouthLine;
        ctx.lineWidth = 1.45;
        ctx.beginPath();
        ctx.ellipse(0, 2.0, 2.4, 2.9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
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
    drawNoriWizardFaceGear(ctx, pal, nori.clock, _wzMainRoleFace || getWizardCharForSlot("main"), nori.faceDir, 0);
    if (isWzNori && !nori.isPetting && nori.tiredMix < 0.5 && nori.blinkDur <= 0 && nori.expr !== "pet" && nori.expr !== "love" && nori.expr !== "happy" && typeof drawNoriWizardCreatureEyes === "function") {
      drawNoriWizardCreatureEyes(ctx, _wzMainRoleFace, nori.faceDir, nori.clock, 0);
    }
    if (isLtNori && !nori.isPetting && nori.tiredMix < 0.5 && nori.blinkDur <= 0 && nori.expr !== "pet" && nori.expr !== "love" && nori.expr !== "happy") {
      drawNoriLotrCreatureEyes(ctx, getLotrCharForSlot("main"), nori.faceDir, nori.clock, 0);
    }
  }
  if (_ltMainHasBeard && typeof drawNoriLotrFaceBeard === "function") {
    const _openM = nori.expr === "love" || nori.expr === "happy" || nori.expr === "sparkle" || nori.expr === "gasp" || nori.tiredMix > 0.5;
    const _mainMouthY = nori.expr === "pet" ? 1.75 : nori.sleepMix > 0.55 ? 1.6 : 0.8;
    drawNoriLotrFaceBeard(ctx, _ltMainRoleFace, pal, outlineCol, { clock: nori.clock, vx: nori.vx, openMouth: _openM, mouthY: _mainMouthY });
  }
  if (_wzMainHasBeard && typeof drawNoriWizardFaceBeard === "function") {
    const _openM = nori.expr === "love" || nori.expr === "happy" || nori.expr === "sparkle" || nori.expr === "gasp" || nori.tiredMix > 0.5;
    const _mainMouthY = nori.expr === "pet" ? 1.75 : nori.sleepMix > 0.55 ? 1.6 : 0.8;
    drawNoriWizardFaceBeard(ctx, _wzMainRoleFace, pal, outlineCol, { clock: nori.clock, vx: nori.vx, openMouth: _openM, mouthY: _mainMouthY });
  }

  ctx.restore(); // end face
  }

  // Đội mũ Darth Vader (chỉ ở theme Death Star, khi thức & không đang bị xoa đầu)
  if (isDarthVaderNori() && !gearDetached && nori.sleepMix < 0.55 && !nori.isPetting) {
    drawNoriDarthVaderHelmet(ctx, faceShift, ry, nori.clock, false);
  }

  // Vũ khí đặc trưng Trung Địa trên tay mèo Nori (ẩn lúc giơ cả 2 tay tung tim/vẫy vui để không bao giờ mọc 3 tay!)
  if (isLotrSurface() && nori.sleepMix < 0.55 && !nori.isPetting && !showArms) {
    const ltSide = nori.moveMix > 0.15 ? nori.dir : (nori.faceDir < -0.15 ? -1 : 1);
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
      vx: nori.vx,
      alert: nori.expr === "gasp" || nori.expr === "sparkle" || nori.expr === "pout",
      pawColor: pal.body,
      outlineCol,
    });
  }

  // Đũa phép & Đạo cụ Harry Potter trên tay mèo Nori (ẩn lúc giơ cả 2 tay tung tim/vẫy vui để tuyệt đối không mọc 3 tay!)
  if (isWizardSurface() && nori.sleepMix < 0.55 && !nori.isPetting && !showArms) {
    const wzSide = nori.moveMix > 0.15 ? nori.dir : (nori.faceDir < -0.15 ? -1 : 1);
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
      vx: nori.vx,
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


  // Ngòi bút sắt G-Pen hoạ sĩ truyện tranh ở phong cách Manga!
  if (typeof isMangaSurface === "function" && isMangaSurface() && nori.sleepMix < 0.55 && !nori.isPetting && !showArms) {
    const penSide = nori.moveMix > 0.15 ? nori.dir : 1;
    drawNoriMangaGPen(ctx, rx, ry, penSide, outlineCol, nori.clock);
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
      lotrChar: isLotrSurface() ? getLotrCharForSlot("main") : null,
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

  // 3b. Đồ chơi đang bay/nảy trên sân
  if (nori.toy && (nori.toy.active || nori.toy.caughtTimer > 0)) {
    const t = nori.toy;
    const popScale = t.active ? 1 : Math.max(0, t.caughtTimer / 0.22);
    const heightRatio = Math.max(0.25, 1 - (32.5 - t.y) / 36);
    ctx.save();
    ctx.fillStyle = isDark ? "rgba(0, 0, 0, 0.42)" : "rgba(28, 25, 22, 0.16)";
    ctx.beginPath();
    ctx.ellipse(t.x, groundY + 0.5, 5.2 * heightRatio * popScale, 1.4 * heightRatio * popScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.translate(t.x, t.y);
    ctx.rotate(t.rot);
    ctx.scale(popScale, popScale);
    ctx.fillStyle = t.color || "#E05A47";
    ctx.globalAlpha = 0.22;
    ctx.beginPath();
    ctx.arc(0, 0, 7.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.font = '13px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(t.icon || "🧶", 0, 0.5);
    ctx.restore();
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
  if (_noriScrollY > 130 && nori.state !== "walk" && nori.state !== "run" && !(nori.toy && nori.toy.active)) return false;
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
  const toyActive = Boolean(nori.toy && (nori.toy.active || nori.toy.caughtTimer > 0));
  const isActiveAnim = nori.state !== "idle" || nori.expr !== "none" || nori.particles.length > 0 || Math.abs(nori.hopY) > 0.2 || nori.isPetting || Math.abs(nori.squash) > 0.008 || Math.abs(nori.squashV) > 0.08 || nori.moveMix > 0.02 || Math.abs(nori.tilt) > 0.008 || gearMoving || toyActive;
  // Khi ngồi nghỉ yên giảm vẽ xuống ~20fps để 0% tranh GPU với kệ sách; khi chạy/chạm giữ trọn 60fps mượt tuyệt đối
  if (!isActiveAnim && ts - lastCatDraw < 48) return;
  const isMovingLoop = nori.state === "walk" || nori.state === "run";
  const maxDt = isMovingLoop ? 0.050 : isActiveAnim ? 0.040 : 0.050;
  const dt = lastCatFrame ? Math.min(maxDt, Math.max(0.004, (ts - lastCatFrame) / 1000)) : 0.016;
  lastCatFrame = ts;
  lastCatDraw = ts;
  if (isMovingLoop && dt > 0.020) {
    const steps = Math.min(3, Math.ceil(dt / 0.016));
    const subDt = dt / steps;
    for (let s = 0; s < steps; s++) updateNoriPhysics(subDt);
  } else {
    updateNoriPhysics(dt);
  }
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
    const _baseClk = (opts && opts.chiikawaClock !== undefined) ? opts.chiikawaClock : (typeof nori !== "undefined" ? nori.clock : 0);
    const _baseLotrRig = _lotrRole ? {
      dir: faceDir < -0.08 ? -1 : 1,
      faceDir,
      faceShift: faceDir * 3.4,
      lookY: (opts && opts.lotrLookY) || 0,
      vx: 0,
      moveMix,
      hopY: 0,
      gait,
      isPetting: Boolean(opts && opts.lotrPetting),
      isSleeping: false,
      isAlert: Math.abs(saberSwing) > 0.12,
    } : null;
    if (_lotrRole) {
      drawNoriLotrBackProp(ctx, _lotrRole, rx, ry, outlineCol, _baseClk, _baseLotrRig.dir, false, _baseLotrRig);
    }
    if (_wizardRole) {
      const _baseWzRig = {
        dir: faceDir < -0.08 ? -1 : 1,
        faceDir,
        faceShift: faceDir * 3.4,
        lookY: (opts && opts.lotrLookY) || 0,
        vx: 0,
        moveMix,
        hopY: 0,
        gait,
        isPetting: Boolean(opts && opts.lotrPetting),
        isSleeping: false,
        isAlert: Math.abs(saberSwing) > 0.12,
      };
      drawNoriWizardBackProp(ctx, _wizardRole, rx, ry, outlineCol, _baseClk, _baseWzRig.dir, false, _baseWzRig);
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
    const _wzBClk = (opts && opts.chiikawaClock !== undefined) ? opts.chiikawaClock : clkNow;
    const _wzBRig = {
      dir: faceDir < -0.08 ? -1 : 1,
      faceDir,
      faceShift,
      lookY: (opts && opts.lotrLookY) || 0,
      vx: 0,
      moveMix,
      hopY: 0,
      gait,
      isPetting: Boolean(opts && opts.lotrPetting),
      isSleeping: false,
      isAlert: Math.abs(saberSwing) > 0.12,
    };
    drawNoriWizardScarf(ctx, rx, ry, faceShift, outlineCol, _wzBClk, false, _wizardRole, _wzBRig);
    if (typeof drawNoriWizardFaceFraming === "function") {
      drawNoriWizardFaceFraming(ctx, _wizardRole, rx, ry, outlineCol, _wzBClk, _wzBRig);
    }
    if (typeof drawNoriWizardBounceLight === "function") {
      drawNoriWizardBounceLight(ctx, _wizardRole, rx, ry, saberSide, _wzBClk, _wzBRig);
    }
    if (!skipHat) drawNoriWizardHat(ctx, rx, ry, outlineCol, _wzBClk, 0, _wizardRole, _wzBRig);
  } else if (isLotrSurface()) {
    const _ltBClk = (opts && opts.chiikawaClock !== undefined) ? opts.chiikawaClock : clkNow;
    const _ltBRig = {
      dir: faceDir < -0.08 ? -1 : 1,
      faceDir,
      faceShift,
      lookY: (opts && opts.lotrLookY) || 0,
      vx: 0,
      moveMix,
      hopY: 0,
      gait,
      isPetting: Boolean(opts && opts.lotrPetting),
      isSleeping: false,
      isAlert: Math.abs(saberSwing) > 0.12,
    };
    drawNoriLotrCloak(ctx, rx, ry, faceShift, outlineCol, _ltBClk, false, _lotrRole, _ltBRig);
    if (typeof drawNoriLotrFaceFraming === "function") {
      drawNoriLotrFaceFraming(ctx, _lotrRole, rx, ry, outlineCol, _ltBClk, _ltBRig);
    }
    if (typeof drawNoriLotrBounceLight === "function") {
      drawNoriLotrBounceLight(ctx, _lotrRole, rx, ry, saberSide, _ltBClk, _ltBRig);
    }
    if (!skipHat || _lotrRole === "balrog") {
      drawNoriLotrHeadgear(ctx, _lotrRole, rx, ry, outlineCol, _ltBClk, 0, _ltBRig);
    }
  } else if (isDarthVaderNori()) {
    drawNoriDarthVaderSuit(ctx, rx, ry, faceShift, outlineCol, clkNow, false, isVaderFull);
  } else if (typeof drawNoriStyleSurfaceCollar === "function") {
    drawNoriStyleSurfaceCollar(ctx, rx, ry, faceShift, outlineCol, clkNow);
    if (!skipHat && typeof drawNoriStyleSurfaceHat === "function") {
      drawNoriStyleSurfaceHat(ctx, rx, ry, faceShift, outlineCol, clkNow);
    }
  }

  // Khuôn mặt (hạ nhẹ riêng cho Chiikawa & Usagi đúng tỷ lệ đầu mochi Nagano; ẩn khi Vader đeo mũ kín)
  if (!isVaderFull) {
    const _hasLotrBeard = Boolean(_lotrRole && typeof hasLotrBeard === "function" && hasLotrBeard(_lotrRole));
    const _hasWzBeard = Boolean(_wizardRole && typeof hasWizardBeard === "function" && hasWizardBeard(_wizardRole));
    const _anyBaseBeard = _hasLotrBeard || _hasWzBeard;
    ctx.save();
    ctx.translate(faceShift, _ckChar ? -ry * 1.02 : -ry * 1.14);
    if (typeof faceDraw === "function") {
      faceDraw(ctx, pal, outlineCol, _anyBaseBeard);
    } else {
      drawExactNoriDefaultFace(ctx, pal, faceDir, false, null, false, _anyBaseBeard);
    }
    if (_ckChar) {
      drawChiikawaCheeks(ctx, 0.76, _ckChar === "usagi" ? 0.92 : 1, _ckChar);
      if (_ckChar !== "chiikawa" || !faceDraw) {
        drawChiikawaBrows(ctx, _ckChar, outlineCol);
      }
    }
    const _ltFClk = (opts && opts.chiikawaClock !== undefined) ? opts.chiikawaClock : clkNow;
    if (!skipVisor) drawNoriSciFiVisor(ctx, clkNow);
    drawNoriWizardFaceGear(ctx, pal, _ltFClk, _wizardRole, faceDir, (opts && opts.lotrLookY) || 0);
    if (_wizardRole && !skipVisor && !lotrSkipEyes && !(opts && opts.lotrPetting) && typeof drawNoriWizardCreatureEyes === "function") {
      drawNoriWizardCreatureEyes(ctx, _wizardRole, faceDir, _ltFClk, (opts && opts.lotrLookY) || 0);
    }
    if (_lotrRole && !skipVisor && !lotrSkipEyes && !(opts && opts.lotrPetting)) {
      drawNoriLotrCreatureEyes(ctx, _lotrRole, faceDir, _ltFClk, (opts && opts.lotrLookY) || 0);
    }
    if (_hasLotrBeard && typeof drawNoriLotrFaceBeard === "function") {
      const _baseMouthY = (opts && typeof opts.lotrMouthY === "number") ? opts.lotrMouthY : (opts && opts.lotrPetting ? 1.75 : 0.8);
      drawNoriLotrFaceBeard(ctx, _lotrRole, pal, outlineCol, { clock: _ltFClk, openMouth: Boolean(opts && opts.lotrOpenMouth), mouthY: _baseMouthY });
    }
    if (_hasWzBeard && typeof drawNoriWizardFaceBeard === "function") {
      const _baseMouthY = (opts && typeof opts.lotrMouthY === "number") ? opts.lotrMouthY : (opts && opts.lotrPetting ? 1.75 : 0.8);
      drawNoriWizardFaceBeard(ctx, _wizardRole, pal, outlineCol, { clock: _ltFClk, openMouth: Boolean(opts && opts.lotrOpenMouth), mouthY: _baseMouthY });
    }
    ctx.restore();
  }

  if (isVaderFull) {
    drawNoriDarthVaderHelmet(ctx, faceShift, ry, clkNow, false);
  }

  if (showSaber && _wizardRole) {
    const _wzWClk = (opts && opts.chiikawaClock !== undefined) ? opts.chiikawaClock : clkNow;
    drawNoriWizardWeapon(ctx, {
      wizardChar: _wizardRole,
      rx,
      ry,
      side: saberSide,
      clock: _wzWClk,
      swing: saberSwing,
      moveMix,
      alert: Math.abs(saberSwing) > 0.12,
      pawColor: pal.body,
      outlineCol,
    });
  }

  if (showSaber && _lotrRole) {
    const _ltWClk = (opts && opts.chiikawaClock !== undefined) ? opts.chiikawaClock : clkNow;
    drawNoriLotrWeapon(ctx, {
      lotrChar: _lotrRole,
      rx,
      ry,
      side: saberSide,
      clock: _ltWClk,
      swing: saberSwing,
      moveMix,
      alert: Math.abs(saberSwing) > 0.12,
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
  } else if (showSaber && typeof isMangaSurface === "function" && isMangaSurface()) {
    drawNoriMangaGPen(ctx, rx, ry, saberSide, outlineCol, clkNow);
  }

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
function drawExactNoriDefaultFace(ctx, pal, faceDir = 0, blink = false, eyeOverride = null, forceWhiteRim = false, skipMouth = false) {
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

  if (!skipMouth) {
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

  const _ltSlpRole = isLotrSurface() ? ((opts && opts.lotrChar) || getLotrCharForSlot("main")) : null;
  const _wzSlpRole = isWizardSurface() ? ((opts && opts.wizardChar) || getWizardCharForSlot("main")) : null;
  if (_ltSlpRole && typeof drawNoriLotrBackProp === "function") {
    drawNoriLotrBackProp(ctx, _ltSlpRole, rx, ry, outlineCol, clock, 1, false, { faceDir: 0, faceShift: 0, moveMix: 0, isSleeping: true });
  }
  if (_wzSlpRole && typeof drawNoriWizardBackProp === "function") {
    drawNoriWizardBackProp(ctx, _wzSlpRole, rx, ry, outlineCol, clock, 1, false, { faceDir: 0, faceShift: 0, moveMix: 0, isSleeping: true });
  }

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
    drawNoriWizardScarf(ctx, rx, ry, 0, outlineCol, clock, false, _wzSlpRole, { faceDir: 0, faceShift: 0, isSleeping: true });
    if (typeof drawNoriWizardFaceFraming === "function") {
      drawNoriWizardFaceFraming(ctx, _wzSlpRole, rx, ry, outlineCol, clock, { faceDir: 0, faceShift: 0, isSleeping: true });
    }
  } else if (isLotrSurface()) {
    drawNoriLotrCloak(ctx, rx, ry, 0, outlineCol, clock, false, _ltSlpRole, { faceDir: 0, faceShift: 0, isSleeping: true });
    if (typeof drawNoriLotrFaceFraming === "function") {
      drawNoriLotrFaceFraming(ctx, _ltSlpRole, rx, ry, outlineCol, clock, { faceDir: 0, faceShift: 0, isSleeping: true });
    }
  } else if (isDarthVaderNori()) {
    drawNoriDarthVaderSuit(ctx, rx, ry, 0, outlineCol, clock, false, false);
  }

  // Mũ ngủ đồng bộ từng vai (tắt mũ vải cho Balrog/Gollum, giữ sừng + bờm than dịu cho Balrog)
  const isWzSleep = isWizardSurface();
  const isLtSleep = isLotrSurface();
  const ltSlpKey = isLtSleep && typeof resolveLotrOutfitRole === "function" ? resolveLotrOutfitRole(_ltSlpRole) : "";
  const ltSlpSt = isLtSleep && typeof getLotrRoleStyle === "function" ? getLotrRoleStyle(ltSlpKey) : null;
  const wzSlpKey = isWzSleep && typeof resolveWizardOutfitRole === "function" ? resolveWizardOutfitRole(_wzSlpRole) : "";
  const wzSlpSt = isWzSleep && typeof getWizardRoleStyle === "function" ? getWizardRoleStyle(wzSlpKey) : null;
  if (isLtSleep && ltSlpKey === "balrog") {
    drawNoriLotrHeadgear(ctx, "balrog", rx, ry, outlineCol, clock, 0, { faceDir: 0, faceShift: 0, isSleeping: true });
  } else if (!(isLtSleep && ltSlpSt && ltSlpSt.noCap) && !(isWzSleep && wzSlpSt && wzSlpSt.noCap)) {
    const wpSl = isWzSleep ? getWizardPropPalette() : null;
    const lpSl = isLtSleep ? getLotrPropPalette() : null;
    ctx.save();
    ctx.translate(-1.5, -ry * 1.85);
    ctx.rotate(-0.18);
    ctx.fillStyle = isWzSleep ? (wzSlpSt && wzSlpSt.cap ? wzSlpSt.cap : wpSl.scarfA) : isLtSleep ? (ltSlpSt && ltSlpSt.cap ? ltSlpSt.cap : lpSl.cloak) : "#5A7FD6";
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
    ctx.fillStyle = isWzSleep ? (wzSlpSt && wzSlpSt.pom ? wzSlpSt.pom : wpSl.gold) : isLtSleep ? (ltSlpSt && ltSlpSt.pom ? ltSlpSt.pom : lpSl.ring) : "#FFFFFF";
    ctx.beginPath();
    ctx.arc(7.6, -3.4, 2.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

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

  const _ltSlpHasBeard = Boolean(_ltSlpRole && typeof hasLotrBeard === "function" && hasLotrBeard(_ltSlpRole));
  const _wzSlpHasBeard = Boolean(_wzSlpRole && typeof hasWizardBeard === "function" && hasWizardBeard(_wzSlpRole));
  if (!_ltSlpHasBeard && !_wzSlpHasBeard) {
    // Miệng w nhỏ hạ gọn dưới mắt nhắm
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-2.1, 1.65);
    ctx.quadraticCurveTo(-1.05, 3.55, 0, 2.0);
    ctx.quadraticCurveTo(1.05, 3.55, 2.1, 1.65);
    ctx.stroke();
  } else if (_ltSlpHasBeard && typeof drawNoriLotrFaceBeard === "function") {
    drawNoriLotrFaceBeard(ctx, _ltSlpRole, pal, outlineCol, { clock, openMouth: false, mouthY: 1.55, spread: 2.6 });
  } else if (_wzSlpHasBeard && typeof drawNoriWizardFaceBeard === "function") {
    drawNoriWizardFaceBeard(ctx, _wzSlpRole, pal, outlineCol, { clock, openMouth: false, mouthY: 1.55, spread: 2.6 });
  }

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

  const _ltExBellyRole = isLotrSurface() ? ((opts && opts.lotrChar) || getLotrCharForSlot("main")) : null;
  const _wzExBellyRole = isWizardSurface() ? ((opts && opts.wizardChar) || getWizardCharForSlot("main")) : null;
  if (_ltExBellyRole && typeof drawNoriLotrBellyUpBack === "function") {
    drawNoriLotrBellyUpBack(ctx, _ltExBellyRole, brx, bry, outlineCol, clock);
  }
  if (_wzExBellyRole && typeof drawNoriWizardBellyUpBack === "function") {
    drawNoriWizardBellyUpBack(ctx, _wzExBellyRole, brx, bry, outlineCol, clock);
  }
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

  if (_ltExBellyRole && typeof drawNoriLotrBellyUpFront === "function") {
    drawNoriLotrBellyUpFront(ctx, _ltExBellyRole, brx, bry, outlineCol, clock, traceBellyBody, pawDefs);
  }
  if (_wzExBellyRole && typeof drawNoriWizardBellyUpFront === "function") {
    drawNoriWizardBellyUpFront(ctx, _wzExBellyRole, brx, bry, outlineCol, clock, traceBellyBody, pawDefs);
  }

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

  const _ltExBellyHasBeard = Boolean(_ltExBellyRole && typeof hasLotrBeard === "function" && hasLotrBeard(_ltExBellyRole));
  const _wzExBellyHasBeard = Boolean(_wzExBellyRole && typeof hasWizardBeard === "function" && hasWizardBeard(_wzExBellyRole));
  if (!_ltExBellyHasBeard && !_wzExBellyHasBeard) {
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
  }
  drawNoriWizardFaceGear(ctx, pal, clock, _wzExBellyRole || getWizardCharForSlot("main"), 0, 0);
  if (_ltExBellyHasBeard && typeof drawNoriLotrFaceBeard === "function") {
    drawNoriLotrFaceBeard(ctx, _ltExBellyRole, pal, outlineCol, { clock, openMouth: true, isBellyUp: true, mouthY: 0.6, spread: 2.9 });
  }
  if (_wzExBellyHasBeard && typeof drawNoriWizardFaceBeard === "function") {
    drawNoriWizardFaceBeard(ctx, _wzExBellyRole, pal, outlineCol, { clock, openMouth: true, isBellyUp: true, mouthY: 0.6, spread: 2.9 });
  }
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
function drawPettingHappyFace(c, pal, _oCol, skipMouth = false) {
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
  if (!skipMouth) {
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
}

// =========================================================================
// PHỤ KIỆN MASCOT CHO 3 PHONG CÁCH NGHỆ THUẬT (MANGA · KÍNH LÕM · DẬP NỔI)
// + BONG BÓNG THOẠI THÔNG MINH & THƯỞNG QUÀ TƯƠNG TÁC CHO NORI (WAVE 2)
// =========================================================================
function isMangaSurface() {
  return _ensureNoriSurfCache().surf === "manga";
}
function isGlassSurface() {
  return _ensureNoriSurfCache().surf === "glass";
}
function isEmbossSurface() {
  return _ensureNoriSurfCache().surf === "emboss";
}

function drawNoriStyleSurfaceCollar(ctx, rx, ry, faceShift, outlineCol, clock) {
  if (isMangaSurface()) {
    // Khăn quàng đỏ Mangaka thắt gọn trước ngực
    ctx.save();
    ctx.fillStyle = "#D94330";
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.ellipse(faceShift * 0.45, -ry * 0.48, rx * 0.56, 2.2, 0, 0.08 * Math.PI, 0.92 * Math.PI);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(faceShift * 0.5 + 2.2, -ry * 0.34);
    ctx.lineTo(faceShift * 0.5 + 5.2, -ry * 0.04);
    ctx.lineTo(faceShift * 0.5 + 1.2, -ry * 0.08);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (isGlassSurface()) {
    // Vòng cổ lăng kính pha lê ngũ sắc
    const pulse = 0.72 + 0.28 * Math.sin(clock * 3.6);
    ctx.save();
    ctx.strokeStyle = "rgba(155, 224, 255, 0.85)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(faceShift * 0.45, -ry * 0.58, rx * 0.52, 0.16 * Math.PI, 0.84 * Math.PI);
    ctx.stroke();
    // Viên pha lê thoi lấp lánh giữa ngực
    const gx = faceShift * 0.45;
    const gy = -ry * 0.22;
    ctx.fillStyle = `rgba(140, 220, 255, ${pulse.toFixed(2)})`;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(gx, gy - 2.6);
    ctx.lineTo(gx + 2.1, gy);
    ctx.lineTo(gx, gy + 2.6);
    ctx.lineTo(gx - 2.1, gy);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (isEmbossSurface()) {
    // Nơ cổ đồng thau cổ điển (Antique Brass Bowtie)
    const bx = faceShift * 0.5;
    const by = -ry * 0.34;
    ctx.save();
    ctx.fillStyle = "#C59648";
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx - 4.4, by - 2.2);
    ctx.lineTo(bx - 4.4, by + 2.2);
    ctx.closePath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + 4.4, by - 2.2);
    ctx.lineTo(bx + 4.4, by + 2.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#F5D996";
    ctx.beginPath();
    ctx.arc(bx, by, 1.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function drawNoriStyleSurfaceHat(ctx, rx, ry, faceShift, outlineCol, clock) {
  if (isMangaSurface()) {
    // Mũ nồi Mangaka (Comic Artist Beret) đội lệch duyên dáng
    ctx.save();
    ctx.translate(faceShift * 0.35 - 1.4, -ry * 1.92);
    ctx.rotate(-0.14);
    ctx.fillStyle = "#D94330";
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.ellipse(0, 0, 8.2, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Cuống mũ nồi nhỏ trên đỉnh
    ctx.beginPath();
    ctx.moveTo(0, -3.4);
    ctx.lineTo(0.8, -5.2);
    ctx.stroke();
    // Vành băng mực đen bên dưới
    ctx.fillStyle = "#261E1A";
    ctx.fillRect(-5.8, 1.6, 11.6, 1.7);
    ctx.restore();
  } else if (isGlassSurface()) {
    // Halo pha lê nhỏ lơ lửng trên đỉnh đầu
    const bob = Math.sin(clock * 3.0) * 1.1;
    ctx.save();
    ctx.translate(faceShift * 0.3, -ry * 2.28 + bob);
    ctx.strokeStyle = "rgba(130, 214, 255, 0.9)";
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.ellipse(0, 0, 6.2, 1.7, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else if (isEmbossSurface()) {
    // Vương miện giấy Origami / Đồng thau nhỏ xinh
    ctx.save();
    ctx.translate(faceShift * 0.3, -ry * 1.92);
    ctx.fillStyle = "#E5BE73";
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-5.2, 1.2);
    ctx.lineTo(-4.6, -3.8);
    ctx.lineTo(-1.8, -1.2);
    ctx.lineTo(0, -4.8);
    ctx.lineTo(1.8, -1.2);
    ctx.lineTo(4.6, -3.8);
    ctx.lineTo(5.2, 1.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function drawNoriMangaGPen(ctx, rx, ry, side, outlineCol, clock) {
  const sw = Math.sin(clock * 5.2) * 0.08;
  ctx.save();
  ctx.translate(side * (rx * 0.88), -ry * 0.72);
  ctx.rotate(side * (0.42 + sw));
  // Cán gỗ bút G-Pen
  ctx.fillStyle = "#6E3F24";
  ctx.strokeStyle = outlineCol;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.roundRect(-1.4, -4.5, 2.8, 9.5, 1.2);
  ctx.fill();
  ctx.stroke();
  // Ngòi thép sáng + chấm mực đen đầu bút
  ctx.fillStyle = "#E2E8F0";
  ctx.beginPath();
  ctx.moveTo(-1.3, -4.5);
  ctx.lineTo(0, -9.6);
  ctx.lineTo(1.3, -4.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#18181B";
  ctx.beginPath();
  ctx.arc(0, -9.1, 0.85, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

const SURFACE_TREAT_MAP = {
  classic: { icon: "🐟", name: "Cá nướng Taiyaki" },
  glass: { icon: "🍬", name: "Kẹo pha lê bạc hà" },
  emboss: { icon: "🥐", name: "Bánh sừng bò bơ" },
  manga: { icon: "🍡", name: "Bánh Dango họa sĩ" },
  scifi: { icon: "⚡", name: "Pin năng lượng Kyber" },
  wizard: { icon: "🍺", name: "Bia Bơ Ba Cây Chổi" },
  lotr: { icon: "🍃", name: "Bánh Tiên Lembas" },
  chiikawa: { icon: "🍮", name: "Pudding & Bánh dưa lưới" },
};

function getCurrentTreatInfo() {
  const sf = typeof getUiSurfaceId === "function" ? getUiSurfaceId() : "classic";
  return SURFACE_TREAT_MAP[sf] || SURFACE_TREAT_MAP.classic;
}

const SURFACE_TOY_MAP = {
  classic: { icon: "🧶", name: "Cuộn len đỏ", color: "#E05A47" },
  emboss: { icon: "🧶", name: "Cuộn len dệt vàng", color: "#C59648" },
  glass: { icon: "🔮", name: "Bi pha lê", color: "#68C4FF" },
  manga: { icon: "🖋", name: "Bút mực nảy", color: "#D94330" },
  scifi: { icon: "🛰", name: "Drone tập huấn", color: "#38BDF8" },
  wizard: { icon: "🪽", name: "Trái Snitch Vàng", color: "#F5C242" },
  lotr: { icon: "💍", name: "Chiếc Nhẫn Chói", color: "#E49B26" },
  chiikawa: { icon: "🎈", name: "Bóng bay pastel", color: "#FF8DA6" },
};

function getCurrentToyInfo() {
  const sf = typeof getUiSurfaceId === "function" ? getUiSurfaceId() : "classic";
  return SURFACE_TOY_MAP[sf] || SURFACE_TOY_MAP.classic;
}

function bindNoriProfileTrigger(btn) {
  if (!btn || btn.dataset.noriProfileBound === "1") return;
  btn.dataset.noriProfileBound = "1";
  btn.addEventListener("contextmenu", (e) => {
    e.preventDefault();
    e.stopPropagation();
    openNoriProfileModal();
  });
  let pressTimer = null;
  let startX = 0;
  let startY = 0;
  const cancelPress = () => {
    if (pressTimer) {
      clearTimeout(pressTimer);
      pressTimer = null;
    }
  };
  btn.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "touch" && e.button !== 0) return;
    cancelPress();
    startX = e.clientX;
    startY = e.clientY;
    pressTimer = setTimeout(() => {
      pressTimer = null;
      btn.dataset.suppressClickUntil = String(performance.now() + 650);
      openNoriProfileModal();
    }, 420);
  });
  btn.addEventListener("pointermove", (e) => {
    if (!pressTimer) return;
    if (Math.hypot(e.clientX - startX, e.clientY - startY) > 10) cancelPress();
  }, { passive: true });
  btn.addEventListener("pointerup", cancelPress);
  btn.addEventListener("pointercancel", cancelPress);
  btn.addEventListener("pointerleave", cancelPress);
}

function ensureNoriToyButton() {
  const stage = document.getElementById("bookGroupStage");
  if (!stage) return null;
  const treatBtn = document.getElementById("noriTreatBtn");
  if (treatBtn) bindNoriProfileTrigger(treatBtn);
  let toyBtn = document.getElementById("noriToyBtn");
  if (!toyBtn) {
    toyBtn = document.createElement("button");
    toyBtn.type = "button";
    toyBtn.id = "noriToyBtn";
    toyBtn.className = "nori-toy-btn";
    toyBtn.setAttribute("aria-label", "Tung đồ chơi cho Nori");
    const ico = document.createElement("span");
    ico.className = "toy-ico";
    ico.id = "noriToyIcon";
    ico.textContent = getCurrentToyInfo().icon;
    toyBtn.appendChild(ico);
    if (treatBtn && treatBtn.parentNode === stage) {
      stage.insertBefore(toyBtn, treatBtn);
    } else {
      stage.appendChild(toyBtn);
    }
    toyBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (Number(toyBtn.dataset.suppressClickUntil || 0) > performance.now()) {
        e.preventDefault();
        return;
      }
      tossNoriToy();
    });
  }
  bindNoriProfileTrigger(toyBtn);
  return toyBtn;
}

function syncNoriTreatButtonUI() {
  const toyBtn = ensureNoriToyButton();
  const btn = document.getElementById("noriTreatBtn");
  const ico = document.getElementById("noriTreatIcon");
  if (btn && ico) {
    const info = getCurrentTreatInfo();
    ico.textContent = info.icon;
    const cnt = Math.max(0, Number(state?.catTreatCount) || 0);
    btn.title = `Thưởng ${info.name} cho Nori${cnt > 0 ? ` (đã thưởng ${cnt} lần)` : ""} · Giữ để xem hồ sơ`;
  }
  if (toyBtn) {
    const toyIco = document.getElementById("noriToyIcon");
    const toyInfo = getCurrentToyInfo();
    if (toyIco) toyIco.textContent = toyInfo.icon;
    const playCnt = Math.max(0, Number(state?.catPlayCount) || 0);
    toyBtn.title = `Tung ${toyInfo.name} cho Nori${playCnt > 0 ? ` (đã vồ ${playCnt} lần)` : ""} · Giữ để xem hồ sơ`;
  }
}

let _lastBubbleAt = 0;
function buildContextualMascotLines(slot = "books") {
  const sf = typeof getUiSurfaceId === "function" ? getUiSurfaceId() : "classic";
  const series = state?.series || [];
  let totalVols = 0;
  let unreadVols = 0;
  let almostFullTitle = "";
  series.forEach((s) => {
    const vs = typeof getAllSeriesVolumes === "function" ? getAllSeriesVolumes(s) : [];
    totalVols += vs.length;
    vs.forEach((v) => { if (!v.isRead) unreadVols++; });
    const tot = Number(s.totalVolumes) || 0;
    if (!almostFullTitle && tot > 1 && s.status !== "Đã full") {
      const dist = typeof getDistinctVolumeCount === "function" ? getDistinctVolumeCount(s) : vs.length;
      if (tot - dist === 1) almostFullTitle = s.title;
    }
  });

  if (slot === "hunter") {
    const pins = state?.pinned || [];
    const lines = [];
    if (pins.length > 0) {
      const p0 = pins[0];
      lines.push(`Đang canh ${pins.length} kèo thơm — nhớ để mắt tới "${p0.title}" nha!`);
    } else {
      lines.push("Bảng săn đang trống trơn, bấm + Kèo săn để mình canh tiếp nhé!");
    }
    if (sf === "scifi") lines.push("Radar Holo đã khoá mục tiêu! Không bỏ sót tập tái bản nào đâu~");
    else if (sf === "wizard") lines.push("Cú mèo đang bay đi dò tin sách mới khắp Hẻm Xéo rồi!");
    else if (sf === "lotr") lines.push("Quả cầu Palantír đang soi từng kèo hiếm khắp Trung Địa!");
    else if (sf === "chiikawa") lines.push("Hachiware đang gõ phím canh flash sale cật lực nè~!");
    else lines.push("Gõ phím săn sale lạch cạch... Quyết không mua hớ giá bìa!");
    return lines;
  }

  if (slot === "budget") {
    const r = typeof budgetCat !== "undefined" ? (budgetCat.ratio || 0) : 0;
    if (r >= 1.0) {
      return [
        "Áaa vượt hạn mức tháng rồi! Mình chuyển qua ăn mì gói giữ tủ nha...",
        sf === "lotr" ? "Kho báu Erebor cạn đáy rồi người giữ nhẫn ơi!" : "Ví mỏng dính rồi, phanh tay chờ sang tháng mới thôi~",
      ];
    }
    if (r >= 0.5) {
      return [
        `Đã tiêu ${Math.round(r * 100)}% hạn mức tháng rồi, lựa kèo thật kỹ nhé!`,
        "Sắp chạm vạch vàng rồi, mình đang gồng giữ phanh phụ bạn nè!",
      ];
    }
    return [
      `Mới dùng ${Math.round(r * 100)}% hạn mức tháng — két vẫn rủng rỉnh lắm nha!`,
      sf === "wizard" ? "Hầm vàng Gringotts vẫn đầy ắp Galleon lấp lánh!" : "Ngân sách tháng này siêu đẹp, thưởng thêm 1 cuốn cũng ổn đó~",
    ];
  }

  const lines = [];
  if (typeof isLateNightHour === "function" && isLateNightHour()) {
    lines.push("Khuya rồi đó~ Đọc nốt chương này rồi đi ngủ sớm với mình nha 💤");
  }
  if (totalVols > 0) {
    lines.push(`Tủ mình đã gom được ${totalVols} cuốn thuộc ${series.length} bộ rồi đó!`);
  }
  if (almostFullTitle) {
    lines.push(`Bộ "${almostFullTitle}" chỉ còn đúng 1 tập nữa là FULL trọn bộ kìa!`);
  }
  if (unreadVols > 0 && unreadVols < totalVols) {
    lines.push(`Bạn còn ${unreadVols} cuốn trong tủ chưa đánh dấu Đã đọc kìa~`);
  }
  if (sf === "scifi") lines.push("Thần lực luôn ở bên tủ sách của bạn! ✦");
  else if (sf === "wizard") lines.push("Lumos! Chiếu sáng từng gáy sách phép thuật tại Hogwarts~");
  else if (sf === "lotr") lines.push("Một tủ sách để thống trị tất cả — không thiếu cuốn nào!");
  else if (sf === "chiikawa") lines.push("Yaha~! Hôm nay mở tủ ngắm bìa truyện cùng tụi mình nhé!");
  else if (sf === "manga") lines.push("Mùi giấy in & mực truyện tranh mới tinh thích quá đi~!");
  else lines.push("Giữ nhẹ vào đầu mình để nghe tiếng gừ gừ êm tai nha~");
  return lines;
}

function showMascotSpeechBubble(slot = "books", customText = "") {
  if (state?.catSpeechEnabled === false && !customText) return;
  const stageMap = {
    books: document.getElementById("bookGroupStage"),
    hunter: document.getElementById("hunterCatStage"),
    budget: document.getElementById("budgetStageTrack"),
  };
  const host = stageMap[slot] || stageMap.books;
  if (!host) return;

  host.querySelectorAll(".mascot-speech-bubble").forEach((b) => b.remove());
  const pool = customText ? [customText] : buildContextualMascotLines(slot);
  if (!pool.length) return;
  const msg = pool[Math.floor(Math.random() * pool.length)];

  const bub = document.createElement("div");
  bub.className = "mascot-speech-bubble";
  bub.textContent = msg;

  const hostW = host.clientWidth || 320;
  let anchorX = hostW * 0.5;
  if (slot === "books" && typeof nori !== "undefined") anchorX = nori.x || hostW * 0.3;
  else if (slot === "hunter") anchorX = Math.max(42, Math.min(hostW - 130, hostW * 0.28));
  else if (slot === "budget") anchorX = hostW * 0.5;

  const clampedLeft = Math.max(110, Math.min(hostW - 110, anchorX));
  bub.style.left = `${Math.round(clampedLeft)}px`;
  bub.style.top = slot === "budget" ? "2px" : "-30px";
  bub.style.transform = "translateX(-50%)";
  const tailOffsetPct = Math.max(18, Math.min(82, 50 + ((anchorX - clampedLeft) / 200) * 100));
  bub.style.setProperty("--tail-x", `${tailOffsetPct.toFixed(0)}%`);

  host.appendChild(bub);
  setTimeout(() => bub.classList.add("is-fading"), 3100);
  setTimeout(() => { try { bub.remove(); } catch {} }, 3360);
}

function maybeShowMascotBubble(slot = "books") {
  if (state?.catSpeechEnabled === false) return;
  const now = performance.now();
  if (now - _lastBubbleAt < 2400) return;
  _lastBubbleAt = now;
  showMascotSpeechBubble(slot);
}

function feedNoriTreat() {
  if (state.catEnabled === false) return;
  const info = getCurrentTreatInfo();
  state.catTreatCount = Math.max(0, Number(state.catTreatCount) || 0) + 1;
  saveState();
  syncNoriTreatButtonUI();

  const btn = document.getElementById("noriTreatBtn");
  if (btn) {
    btn.classList.remove("is-popping");
    void btn.offsetWidth;
    btn.classList.add("is-popping");
    setTimeout(() => btn.classList.remove("is-popping"), 260);
  }

  if (nori.state === "sleep" || nori.state === "tired") {
    nori.state = "idle";
    nori.tiredTimer = 0;
    nori.stamina = 100;
  }
  nori.idleTimer = 0;
  nori.hopV = -155;
  nori.squashV = 4.2;
  triggerNoriExpression("chew", 1.35, false);
  setTimeout(() => {
    if (nori.state === "idle") triggerNoriExpression("love", 2.0, false);
  }, 1150);

  for (let i = 0; i < 4; i++) {
    spawnNoriParticle(i % 2 === 0 ? "heart" : "star", nori.x + (i - 1.5) * 9, 10, {
      vx: (i - 1.5) * 9,
      vy: -16 - Math.random() * 6,
      life: 0.95,
      size: 4.5,
    });
  }
  if (typeof SFX.treat === "function") {
    SFX.treat(isLotrSurface() ? getLotrCharForSlot("main") : "chiikawa");
  }
  showMascotSpeechBubble("books", `Măm măm ${info.icon} ${info.name} ngon tuyệt! (Đã thưởng ${state.catTreatCount} lần ♥)`);
  ensureCatLoop();
}

function tossNoriToy() {
  if (state.catEnabled === false) return;
  ensureAudioCtx();
  const toyInfo = getCurrentToyInfo();
  const stageW = Math.max(220, nori.w || 340);
  const startX = Math.max(24, Math.min(stageW - 24, stageW - 36));
  const vx = -(155 + Math.random() * 85);
  nori.toy = {
    active: true,
    x: startX,
    y: 11,
    vx,
    vy: -(120 + Math.random() * 50),
    rot: 0,
    vrot: -9 - Math.random() * 5,
    icon: toyInfo.icon,
    color: toyInfo.color,
    age: 0,
    bounces: 0,
    caughtTimer: 0,
  };

  const toyBtn = document.getElementById("noriToyBtn");
  if (toyBtn) {
    toyBtn.classList.remove("is-popping");
    void toyBtn.offsetWidth;
    toyBtn.classList.add("is-popping");
    setTimeout(() => toyBtn.classList.remove("is-popping"), 260);
  }

  if (nori.state === "sleep" || nori.state === "tired") {
    nori.state = "idle";
    nori.tiredTimer = 0;
    nori.stamina = Math.max(65, nori.stamina);
  }
  nori.idleTimer = 0;
  nori.targetX = Math.max(20, Math.min(stageW - 20, startX));
  nori.state = "run";
  nori.dir = nori.targetX >= nori.x ? 1 : -1;
  nori.expr = "gasp";
  nori.exprTimer = 0.55;
  nori.squashV = 3.4;
  ensureCatLoop();
}

function triggerNoriBellyRub() {
  if (state.catEnabled === false) return;
  ensureAudioCtx();
  if (nori.state === "sleep" || nori.state === "tired") {
    nori.state = "idle";
    nori.tiredTimer = 0;
    nori.stamina = 100;
  }
  nori.idleTimer = 0;
  nori.squashV = 4.0;
  triggerNoriExpression("bellyup", 3.6, false);
  for (let i = 0; i < 4; i++) {
    spawnNoriParticle(i % 2 === 0 ? "heart" : "star", nori.x + (i - 1.5) * 9, 10, {
      vx: (i - 1.5) * 9,
      vy: -16 - Math.random() * 5,
      life: 0.95,
      size: 4.5,
    });
  }
  SFX.catPurr(0.45, "chiikawa");
  showMascotSpeechBubble("books", "Prrr~ Gãi đúng chỗ ngứa rồi, thích quá đi ♥");
  ensureCatLoop();
}

function getNoriFriendshipInfo() {
  const treatCount = Math.max(0, Number(state?.catTreatCount) || 0);
  const playCount = Math.max(0, Number(state?.catPlayCount) || 0);
  const series = state?.series || [];
  let totalVolumes = 0;
  for (let i = 0; i < series.length; i++) {
    const vs = typeof getAllSeriesVolumes === "function" ? getAllSeriesVolumes(series[i]) : [];
    totalVolumes += vs.length;
  }
  const xp = treatCount * 2 + playCount * 2 + totalVolumes;
  const tiers = [
    { min: 0, max: 25, title: "Tân Binh Giữ Kệ", badge: "🌱" },
    { min: 25, max: 80, title: "Quản Thủ Chăm Chỉ", badge: "📘" },
    { min: 80, max: 200, title: "Đại Vương Gáy Vàng", badge: "👑" },
    { min: 200, max: null, title: "Thần Hộ Mệnh Tủ Sách", badge: "✦" },
  ];
  let tier = tiers[0];
  for (let i = 0; i < tiers.length; i++) {
    if (xp >= tiers[i].min) tier = tiers[i];
  }
  const pct = tier.max === null
    ? 100
    : Math.max(4, Math.min(100, Math.round(((xp - tier.min) / (tier.max - tier.min)) * 100)));
  const remain = tier.max === null ? 0 : Math.max(0, tier.max - xp);
  return { treatCount, playCount, totalVolumes, xp, tier, pct, remain };
}

function openNoriProfileModal() {
  if (typeof openModal !== "function") return;
  const info = getNoriFriendshipInfo();
  const treatInfo = getCurrentTreatInfo();
  const toyInfo = getCurrentToyInfo();
  const nextNote = info.tier.max === null
    ? "Đã đạt danh hiệu tối đa ✦"
    : `Còn ${info.remain} XP nữa lên cấp tiếp theo`;

  const html = `
    <div class="nori-profile-card">
      <div class="nori-profile-hero">
        <div class="nori-profile-avatar">${info.tier.badge}</div>
        <div style="min-width:0; flex:1;">
          <div class="nori-profile-rank">${esc(info.tier.title)}</div>
          <div class="nori-profile-xp-meta mono">${info.xp} XP · ${esc(nextNote)}</div>
        </div>
      </div>
      <div class="nori-profile-xp-track" aria-label="Tiến độ thân thiết của Nori">
        <div class="nori-profile-xp-fill" style="width:${info.pct}%"></div>
      </div>
      <div class="nori-profile-stats">
        <div class="nori-profile-stat">
          <div class="nori-profile-stat-val mono">${treatInfo.icon} ${info.treatCount}</div>
          <div class="nori-profile-stat-lbl">Lần ăn bánh</div>
        </div>
        <div class="nori-profile-stat">
          <div class="nori-profile-stat-val mono">${toyInfo.icon} ${info.playCount}</div>
          <div class="nori-profile-stat-lbl">Lần vồ đồ chơi</div>
        </div>
        <div class="nori-profile-stat">
          <div class="nori-profile-stat-val mono">📚 ${info.totalVolumes}</div>
          <div class="nori-profile-stat-lbl">Tập canh giữ</div>
        </div>
      </div>
      <div class="nori-profile-actions">
        <button type="button" class="btn btn-primary btn-sm" id="noriProfTreatBtn">${treatInfo.icon} Thưởng bánh</button>
        <button type="button" class="btn btn-sm" id="noriProfToyBtn">${toyInfo.icon} Tung đồ chơi</button>
        <button type="button" class="btn btn-sm" id="noriProfBellyBtn">🐾 Gãi bụng Nori</button>
      </div>
    </div>
  `;

  openModal("🐾 Hồ Sơ Quản Thủ Nori", html, (body) => {
    body.querySelector("#noriProfTreatBtn")?.addEventListener("click", () => {
      if (typeof closeModal === "function") closeModal();
      setTimeout(() => feedNoriTreat(), 180);
    });
    body.querySelector("#noriProfToyBtn")?.addEventListener("click", () => {
      if (typeof closeModal === "function") closeModal();
      setTimeout(() => tossNoriToy(), 180);
    });
    body.querySelector("#noriProfBellyBtn")?.addEventListener("click", () => {
      if (typeof closeModal === "function") closeModal();
      setTimeout(() => triggerNoriBellyRub(), 180);
    });
  });
}

const _noriTreatBtnEl = document.getElementById("noriTreatBtn");
if (_noriTreatBtnEl) {
  _noriTreatBtnEl.addEventListener("click", (e) => {
    e.stopPropagation();
    if (Number(_noriTreatBtnEl.dataset.suppressClickUntil || 0) > performance.now()) {
      e.preventDefault();
      return;
    }
    feedNoriTreat();
  });
  bindNoriProfileTrigger(_noriTreatBtnEl);
}
ensureNoriToyButton();
setTimeout(syncNoriTreatButtonUI, 60);
