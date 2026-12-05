/* app-extras.js — Nori, App Init, Memories & Cloud Sync */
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
  expr: "none",        // "none" | "sparkle" | "question" | "blep" | "pout" | "gasp" | "love" | "happy" | "chew" | "pet"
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
  const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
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

function pickRandomNoriExpr() {
  const pool = NORI_IDLE_EXPRS.filter((e) => e !== nori.lastExpr);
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
  } else if (chosen === "happy") {
    spawnNoriParticle("note", nori.x + 14, 12, { vx: 7, vy: -14, life: 0.95, text: "♪", color: "#FF7B89" });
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

  if (nori.bellyTimer > 0 || nori.bellyMix > 0.01) {
    nori.bellyTimer = 0;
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
      SFX.catPurr(0.34);
      return;
    }
    if (wasCancel || state.catEnabled === false) return;
    // Chạm nhanh — luôn kêu rõ ràng kể cả chạm liên tiếp
    if (nori.state === "tired") {
      nori.wobble = 1.0;
      spawnNoriParticle("sweat", nori.x + 11, 16, { vx: 20, vy: -30, life: 0.58, size: 2.8 });
      SFX.catTired();
      return;
    }
    const wasAsleep = nori.state === "sleep";
    nori.idleTimer = 0;
    if (wasAsleep) nori.state = "idle";
    if (nori.expr === "bellyup") {
      // Chạm bụng lúc đang nằm ngửa -> quẫy chân thích thú kêu "prrr-mew~" bắn tim!
      SFX.catPurr(0.36);
      nori.exprTimer = 3.2;
      nori.squashV = 4.2;
      spawnNoriParticle("heart", nori.x - 11, 11, { vx: -10, vy: -18, life: 0.9, size: 4.8 });
      spawnNoriParticle("heart", nori.x + 11, 11, { vx: 10, vy: -18, life: 0.9, size: 4.8 });
      spawnNoriParticle("star", nori.x, 8, { vx: 0, vy: -15, life: 0.85, size: 4.2 });
    } else {
      SFX.catMeow(wasAsleep ? "sleepy" : "normal");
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
          SFX.catTired();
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
  else if (nori.expr === "happy" || nori.expr === "pet") targetTilt = Math.sin(nori.clock * 7.5) * 0.075;
  else if (nori.expr === "pout") targetTilt = Math.sin(nori.clock * 24) * 0.03;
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
  const { rx, ry, earDroop, legVis, showArms, armWave, paws } = geom;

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

  // 1. Hai tai bầu dính liền đầu
  traceNoriEar(ctx, -1, rx, ry, earDroop);
  drawShape();
  traceNoriEar(ctx, 1, rx, ry, earDroop);
  drawShape();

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
  const wobbleX = nori.wobble > 0 ? Math.sin(nori.clock * 46) * nori.wobble * 2.0 : 0;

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
  const legLiftOff = 2.2 * legVis;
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
    (nori.expr === "love" || nori.expr === "gasp" || nori.expr === "happy") &&
    nori.tiredMix < 0.25 &&
    nori.sleepMix < 0.25 &&
    nori.moveMix < 0.3;
  const armWave = Math.sin(nori.clock * 18) * 1.7;
  const geom = { rx, ry, earDroop, legVis, showArms, armWave, paws };

  if (_isCkMain) {
    // Dùng chung 4 chân múp y hệt Momonga & Nori
    const ckGeom = { rx: rx * 0.96, ry: ry * 1.02, earDroop, legVis, showArms, armWave, paws };
    paintChiikawaUnifiedSilhouette(ctx, "chiikawa", ckGeom, "outline", pal, outlineCol);
    paintChiikawaUnifiedSilhouette(ctx, "chiikawa", ckGeom, "fill", pal, outlineCol);
  } else {
    // PASS 1: VIỀN NGOÀI LIỀN MẠCH TOÀN KHỐI
    paintNoriUnifiedSilhouette(ctx, geom, "outline", pal, outlineCol);

    // PASS 2: TÔ MÀU LÔNG ĐÈ SẠCH ĐƯỜNG GIAO CẮT (KHÔNG SỌC/ĐỐM TRÊN ĐẦU!)
    paintNoriUnifiedSilhouette(ctx, geom, "fill", pal, outlineCol);
  }

  // PASS 3: BỤNG TRẮNG MÚP (vẽ trực tiếp nửa elip gọn sạch, bỏ ctx.clip() tránh cấp phát stencil GPU mỗi frame!)
  const faceShift = nori.faceDir * 3.4;
  ctx.fillStyle = pal.belly;
  ctx.beginPath();
  ctx.ellipse(faceShift * 0.55, 0, rx * 0.45, ry * 0.55, 0, Math.PI, 0);
  ctx.closePath();
  ctx.fill();

  // Khăn choàng Hogwarts (Phù thủy) · Áo choàng Lórien (Trung Địa) · Áo choàng & Chest Box Darth Vader (Star Wars: Death Star)
  if (isWizardSurface()) {
    drawNoriWizardScarf(ctx, rx, ry, faceShift, outlineCol, nori.clock, false);
  } else if (isLotrSurface()) {
    drawNoriLotrCloak(ctx, rx, ry, faceShift, outlineCol, nori.clock, false);
  } else if (isDarthVaderNori()) {
    drawNoriDarthVaderSuit(ctx, rx, ry, faceShift, outlineCol, nori.clock, false);
  }

  // 2 trái tim trên tay khi tung tim ("love")
  if (showArms && nori.expr === "love") {
    const ha = Math.min(1, nori.exprTimer * 1.5);
    drawNoriHeart(ctx, -rx * 1.15, -ry * 1.24 + armWave, 3.2, outlineCol, ha);
    drawNoriHeart(ctx, rx * 1.15, -ry * 1.24 - armWave, 3.2, outlineCol, ha);
  }

  // Mũ ngủ nhỏ siêu cute khi ngủ ban đêm (23h–5h), hoặc Mũ Phù thủy / Chiếc Nhẫn Chúa lúc thức!
  if (nori.sleepMix > 0.55 && isLateNightHour()) {
    const isWzCap = isWizardSurface();
    const isLtCap = isLotrSurface();
    const wpCap = isWzCap ? getWizardPropPalette() : null;
    const lpCap = isLtCap ? getLotrPropPalette() : null;
    ctx.save();
    ctx.translate(-1.5, -ry * 1.85);
    ctx.rotate(-0.18);
    ctx.fillStyle = isWzCap ? wpCap.scarfA : isLtCap ? lpCap.cloak : "#5A7FD6";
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
    drawNoriLotrRing(ctx, rx, ry, outlineCol, nori.clock, 0);
  }

  // PASS 4: KHUÔN MẶT NORI BIỂU CẢM
  const faceY = -ry * 1.14 + nori.sleepMix * 1.8 + nori.tiredMix * 2.0;
  ctx.save();
  ctx.translate(faceShift, faceY);
  ctx.strokeStyle = pal.mouthLine;
  ctx.fillStyle = pal.eye;

  // Má hồng ửng cute (thêm nét gạch /// & lông mày ngang chuẩn Chiikawa!)
  if (_isCkMain && nori.sleepMix < 0.7) {
    drawChiikawaCheeks(ctx, nori.expr === "pout" || nori.expr === "love" || nori.expr === "sparkle" || nori.expr === "chew" || nori.expr === "pet" ? 0.92 : 0.72, 1);
    if (nori.tiredMix < 0.5 && nori.expr !== "pout") drawChiikawaBrows(ctx, "chiikawa", outlineCol);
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
      }
    }
  };

  // Miệng ω nhỏ tròn chuẩn nét vẽ Nagano / Chiikawa (có tuỳ chọn hé cười nhỏ xinh)
  const drawNoriMouthW = (my = 0.75, spread = 2.15, openSmile = false) => {
    const sp = Math.min(spread, 2.25);
    ctx.strokeStyle = pal.mouthLine;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    if (openSmile) {
      ctx.fillStyle = pal.pink || "#FF8599";
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-sp * 0.62, my + 1.15);
      ctx.quadraticCurveTo(0, my + 3.55, sp * 0.62, my + 1.15);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.lineWidth = 1.48;
    ctx.beginPath();
    ctx.moveTo(-sp, my + 0.35);
    ctx.bezierCurveTo(-sp * 0.92, my + 2.35, -sp * 0.14, my + 2.25, 0, my + 0.25);
    ctx.bezierCurveTo(sp * 0.14, my + 2.25, sp * 0.92, my + 2.35, sp, my + 0.35);
    ctx.stroke();
  };

  if (nori.expr === "pet") {
    // ĐƯỢC XOA ĐẦU: mắt nhắm lim dim ︶ ω ︶ cực phê!
    ctx.strokeStyle = pal.mouthLine;
    ctx.lineWidth = 1.75;
    ctx.beginPath();
    ctx.arc(-5.6, 0.4, 2.2, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(5.6, 0.4, 2.2, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    drawNoriMouthW(0.9, 2.8);
  } else if (nori.sleepMix > 0.55) {
    // NGỦ: mắt nhắm + bong bóng mũi phồng xẹp
    ctx.strokeStyle = pal.mouthLine;
    ctx.lineWidth = 1.65;
    ctx.beginPath();
    ctx.arc(-5.4, 0.5, 2.1, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(5.4, 0.5, 2.1, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    drawNoriMouthW(1.0, 2.1);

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

    drawNoriMouthW(0.55, 2.2, true);
  } else if (nori.expr === "happy") {
    ctx.strokeStyle = pal.mouthLine;
    ctx.lineWidth = 1.75;
    ctx.beginPath();
    ctx.arc(-5.8, 0.9, 2.1, 1.15 * Math.PI, 1.85 * Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(5.8, 0.9, 2.1, 1.15 * Math.PI, 1.85 * Math.PI);
    ctx.stroke();
    drawNoriMouthW(0.65, 2.15, true);
  } else if (nori.expr === "sparkle") {
    drawNoriEye(-5.8, -0.25, 2.45, 2.7, true);
    drawNoriEye(5.8, -0.25, 2.45, 2.7, true);
    drawNoriMouthW(0.7, 2.15, true);
  } else if (nori.expr === "question") {
    drawNoriEye(-5.8, -0.25, 2.2, 2.5, false);
    drawNoriEye(5.8, -0.1, 1.65, 1.85, false);
    drawNoriMouthW(0.8, 2.4);
  } else if (nori.expr === "blep") {
    ctx.strokeStyle = pal.mouthLine;
    ctx.lineWidth = 1.75;
    ctx.beginPath();
    ctx.moveTo(-7.4, -1.4);
    ctx.lineTo(-4.7, -0.1);
    ctx.lineTo(-7.4, 1.2);
    ctx.stroke();
    drawNoriEye(5.8, -0.2, 2.05, 2.3, false);
    drawNoriMouthW(0.45, 2.8);
    const lick = Math.sin(nori.clock * 14) * 0.4;
    ctx.fillStyle = pal.pink;
    ctx.strokeStyle = pal.mouthLine;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(2.0 + lick, 2.5, 1.7, 2.0, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (nori.expr === "pout") {
    drawNoriEye(-5.6, 0.0, 1.9, 2.1, false);
    drawNoriEye(5.6, 0.0, 1.9, 2.1, false);
    ctx.strokeStyle = pal.mouthLine;
    ctx.lineWidth = 1.65;
    ctx.beginPath();
    ctx.moveTo(-7.8, -2.5);
    ctx.lineTo(-4.0, -1.3);
    ctx.moveTo(7.8, -2.5);
    ctx.lineTo(4.0, -1.3);
    ctx.moveTo(-2.2, 2.0);
    ctx.quadraticCurveTo(0, 0.3, 2.2, 2.0);
    ctx.stroke();
  } else if (nori.expr === "gasp") {
    drawNoriEye(-6.0, -0.35, 2.1, 2.4, true);
    drawNoriEye(6.0, -0.35, 2.1, 2.4, true);
    ctx.fillStyle = pal.pink;
    ctx.strokeStyle = pal.mouthLine;
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.ellipse(0, 2.0, 2.4, 2.9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (nori.expr === "chew") {
    drawNoriEye(-6.1, -0.25, 2.0, 2.2, false);
    drawNoriEye(6.1, -0.25, 2.0, 2.2, false);
    const chY = Math.sin(nori.clock * 14) * 0.65;
    drawNoriMouthW(0.6 + chY, 2.5);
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
    } else {
      drawNoriEye(-5.8, -0.2, 2.05, 2.3, false);
      drawNoriEye(5.8, -0.2, 2.05, 2.3, false);
    }
    drawNoriMouthW(0.8, 2.1);
  }

  if (nori.sleepMix < 0.65) {
    if (!gearDetached) drawNoriSciFiVisor(ctx, nori.clock);
    drawNoriWizardFaceGear(ctx, pal, nori.clock);
  }

  ctx.restore(); // end face

  // Đội mũ Darth Vader (chỉ ở theme Death Star, khi thức & không đang bị xoa đầu)
  if (isDarthVaderNori() && !gearDetached && nori.sleepMix < 0.55 && !nori.isPetting) {
    drawNoriDarthVaderHelmet(ctx, faceShift, ry, nori.clock, false);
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
  } else if (nori.expr === "pout" && nori.exprTimer > 0) {
    const pulse = 1 + Math.sin(nori.clock * 16) * 0.12;
    drawAngerMark(ctx, rx * 0.92, -ry * 1.88, 3.8 * pulse, Math.min(1, nori.exprTimer * 2));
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
resizeCatCanvas();
nori.x = getGroupCenterX(filters.bookGroup || "all");
nori.targetX = nori.x;
ensureCatLoop();

/* ===== app.js ===== */

// ============================
// EVENT WIRING
// ============================
const tabButtons = [...document.querySelectorAll(".tab-btn")];
const tabIndicator = document.getElementById("tabIndicator");

function updateTabIndicator(idx) {
  if (tabIndicator) {
    tabIndicator.style.transform = `translateX(${idx * 100}%)`;
  }
}

tabButtons.forEach((btn, idx) => {
  btn.addEventListener("click", () => {
    const tab = btn.dataset.tab;
    SFX.tab(tab);
    tabButtons.forEach((b) => b.classList.toggle("active", b === btn));
    updateTabIndicator(idx);
    document.querySelectorAll(".view").forEach((v) => v.classList.toggle("active", v.id === `view-${tab}`));
    window.scrollTo({ top: 0, behavior: isRichFx() ? "smooth" : "auto" });
    if (tab === "spending") {
      _dirtyTabs.spending = false;
      renderSpending(true);
    }
    if (tab === "news") {
      _dirtyTabs.news = false;
      renderNews();
    }
    if (tab === "books") {
      if (_dirtyTabs.books) {
        _dirtyTabs.books = false;
        renderBooks();
      }
      resizeCatCanvas();
      ensureCatLoop();
      checkNoriBudgetMood();
    } else {
      stopCatLoop();
    }
    const fabWrapEl = document.getElementById("booksFabWrap");
    if (fabWrapEl) {
      fabWrapEl.classList.toggle("hidden", tab !== "books");
      fabWrapEl.classList.remove("open");
      document.getElementById("booksFabBackdrop")?.classList.remove("open");
      document.getElementById("booksFabBtn")?.setAttribute("aria-expanded", "false");
    }
    if (tab === "merch") {
      if ((state.merchView || "list") !== "gallery" || _dirtyTabs.merch) {
        _dirtyTabs.merch = false;
        renderMerch();
      } else {
        resumeCabinetOrbitIfVisible();
      }
    } else stopCabinetOrbit();
  });
});

document.getElementById("themeBtn").addEventListener("click", (e) => {
  const list = typeof getThemeListForSurface === "function" ? getThemeListForSurface() : THEME_LIST;
  const curIdx = list.findIndex((t) => t.id === state.theme);
  const nextTheme = list[(curIdx + 1) % list.length] || list[0];
  SFX.lamp(nextTheme.dark);
  triggerThemeWash(e.currentTarget, nextTheme.dark);
  state.theme = nextTheme.id;
  saveState();
  applyTheme();
  showToast(typeof getThemeToastText === "function" ? getThemeToastText(nextTheme.id) : `Bảng màu: ${nextTheme.label}`);
});


document.getElementById("undoBtn").addEventListener("click", performUndo);
document.getElementById("markLegacyBtn").addEventListener("click", openMarkLegacyModal);
document.getElementById("settingsBtn").addEventListener("click", () => openSettingsModal("ui"));
const booksFabWrap = document.getElementById("booksFabWrap");
const booksFabBtn = document.getElementById("booksFabBtn");
const booksFabBackdrop = document.getElementById("booksFabBackdrop");
const closeBooksFab = () => {
  if (!booksFabWrap) return;
  booksFabWrap.classList.remove("open");
  if (booksFabBackdrop) booksFabBackdrop.classList.remove("open");
  if (booksFabBtn) booksFabBtn.setAttribute("aria-expanded", "false");
};
if (booksFabBtn) {
  booksFabBtn.addEventListener("click", () => {
    const next = !booksFabWrap.classList.contains("open");
    SFX.filter();
    booksFabWrap.classList.toggle("open", next);
    if (booksFabBackdrop) booksFabBackdrop.classList.toggle("open", next);
    booksFabBtn.setAttribute("aria-expanded", String(next));
  });
}
if (booksFabBackdrop) booksFabBackdrop.addEventListener("click", closeBooksFab);

document.getElementById("quickCoverBtn").addEventListener("click", () => {
  closeBooksFab();
  openAiPasteModal();
});
document.getElementById("addSeriesBtn").addEventListener("click", () => {
  closeBooksFab();
  openSeriesForm();
});

// Lọc panel & 4-squares view popover
const bookFilterToggleBtn = document.getElementById("bookFilterToggleBtn");
const bookFilterPanel = document.getElementById("bookFilterPanel");
const bookFilterDot = document.getElementById("bookFilterDot");
const bookFilterResetBtn = document.getElementById("bookFilterResetBtn");
const bookViewToggleBtn = document.getElementById("bookViewToggleBtn");
const bookViewPop = document.getElementById("bookViewSeg");

function syncBookFilterBadge() {
  const hasFilter = filters.bookPub !== "Tất cả" || filters.bookSort !== "recent";
  if (bookFilterDot) bookFilterDot.classList.toggle("show", hasFilter);
  if (bookFilterToggleBtn) bookFilterToggleBtn.classList.toggle("has-active", hasFilter);
  if (bookFilterResetBtn) bookFilterResetBtn.style.display = hasFilter ? "" : "none";
}

if (bookFilterToggleBtn && bookFilterPanel) {
  bookFilterToggleBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const next = !bookFilterPanel.classList.contains("open");
    bookFilterPanel.classList.toggle("open", next);
    bookFilterToggleBtn.classList.toggle("is-open", next);
    bookFilterToggleBtn.setAttribute("aria-expanded", String(next));
    if (bookViewPop) {
      bookViewPop.classList.remove("open");
      bookViewToggleBtn?.classList.remove("is-open");
    }
  });
}

if (bookFilterResetBtn) {
  bookFilterResetBtn.addEventListener("click", () => {
    filters.bookPub = "Tất cả";
    filters.bookSort = "recent";
    document.querySelectorAll("#bookPubChips .chip").forEach((c) => c.classList.toggle("active", c.dataset.pub === "Tất cả"));
    const sortEl = document.getElementById("bookSortSel");
    if (sortEl) sortEl.value = "recent";
    syncBookFilterBadge();
    renderBooks();
  });
}

if (bookViewToggleBtn && bookViewPop) {
  bookViewToggleBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const next = !bookViewPop.classList.contains("open");
    bookViewPop.classList.toggle("open", next);
    bookViewToggleBtn.classList.toggle("is-open", next);
    bookViewToggleBtn.setAttribute("aria-expanded", String(next));
    if (next && bookFilterPanel) {
      bookFilterPanel.classList.remove("open");
      bookFilterToggleBtn?.classList.remove("is-open");
      bookFilterToggleBtn?.setAttribute("aria-expanded", "false");
    }
  });
}

// Công tắc Hiện / Ẩn chữ gáy nhanh trong bảng Lọc chế độ Kệ
const shelfTitleQuickSeg = document.getElementById("shelfTitleQuickSeg");
if (shelfTitleQuickSeg) {
  shelfTitleQuickSeg.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-stitle]");
    if (!btn) return;
    state.shelfShowTitleOnCover = btn.dataset.stitle === "on";
    saveState();
    SFX.filter();
    renderBooks({ skipAnim: true, preserveScroll: true });
  });
}

// Bảng Lọc đồng bộ cho Tab 2 (Quà & Đồ) & Tab 3 (Săn kèo)
const merchFilterToggleBtn = document.getElementById("merchFilterToggleBtn");
const merchFilterPanel = document.getElementById("merchFilterPanel");
const merchFilterDot = document.getElementById("merchFilterDot");
const merchFilterResetBtn = document.getElementById("merchFilterResetBtn");
const merchSortSel = document.getElementById("merchSortSel");

function syncMerchFilterBadge() {
  const hasFilter = filters.merchPub !== "Tất cả" || filters.merchSort !== "recent";
  if (merchFilterDot) merchFilterDot.classList.toggle("show", hasFilter);
  if (merchFilterToggleBtn) merchFilterToggleBtn.classList.toggle("has-active", hasFilter);
  if (merchFilterResetBtn) merchFilterResetBtn.style.display = hasFilter ? "" : "none";
}

if (merchFilterToggleBtn && merchFilterPanel) {
  merchFilterToggleBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const next = !merchFilterPanel.classList.contains("open");
    merchFilterPanel.classList.toggle("open", next);
    merchFilterToggleBtn.classList.toggle("is-open", next);
    merchFilterToggleBtn.setAttribute("aria-expanded", String(next));
    SFX.filter();
  });
}

if (merchSortSel) {
  merchSortSel.addEventListener("change", (e) => {
    filters.merchSort = e.target.value;
    syncMerchFilterBadge();
    renderMerch();
  });
}

if (merchFilterResetBtn) {
  merchFilterResetBtn.addEventListener("click", () => {
    filters.merchPub = "Tất cả";
    filters.merchSort = "recent";
    document.querySelectorAll("#merchPubChips .chip").forEach((c) => c.classList.toggle("active", c.dataset.pub === "Tất cả"));
    if (merchSortSel) merchSortSel.value = "recent";
    syncMerchFilterBadge();
    renderMerch();
  });
}

const newsFilterToggleBtn = document.getElementById("newsFilterToggleBtn");
const newsFilterPanel = document.getElementById("newsFilterPanel");
const newsFilterDot = document.getElementById("newsFilterDot");
const newsFilterResetBtn = document.getElementById("newsFilterResetBtn");
const newsSortSel = document.getElementById("newsSortSel");

function syncNewsFilterBadge() {
  const hasFilter = filters.newsPub !== "Tất cả" || filters.newsSort !== "recent";
  if (newsFilterDot) newsFilterDot.classList.toggle("show", hasFilter);
  if (newsFilterToggleBtn) newsFilterToggleBtn.classList.toggle("has-active", hasFilter);
  if (newsFilterResetBtn) newsFilterResetBtn.style.display = hasFilter ? "" : "none";
}

if (newsFilterToggleBtn && newsFilterPanel) {
  newsFilterToggleBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const next = !newsFilterPanel.classList.contains("open");
    newsFilterPanel.classList.toggle("open", next);
    newsFilterToggleBtn.classList.toggle("is-open", next);
    newsFilterToggleBtn.setAttribute("aria-expanded", String(next));
    SFX.filter();
  });
}

if (newsSortSel) {
  newsSortSel.addEventListener("change", (e) => {
    filters.newsSort = e.target.value;
    syncNewsFilterBadge();
    renderNews();
  });
}

if (newsFilterResetBtn) {
  newsFilterResetBtn.addEventListener("click", () => {
    filters.newsPub = "Tất cả";
    filters.newsSort = "recent";
    document.querySelectorAll("#newsPubChips .chip").forEach((c) => c.classList.toggle("active", c.dataset.pub === "Tất cả"));
    if (newsSortSel) newsSortSel.value = "recent";
    syncNewsFilterBadge();
    renderNews();
  });
}

// Chuyển khung thời gian biểu đồ Chi tiêu (6T / 12T / Tất cả)
const spendMonthsSeg = document.getElementById("spendMonthsSeg");
if (spendMonthsSeg) {
  spendMonthsSeg.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-sm]");
    if (!btn) return;
    if (typeof spendingMonthsRange !== "undefined") {
      spendingMonthsRange = btn.dataset.sm;
    }
    SFX.filter();
    renderSpending(true);
  });
}

// Tự đóng bảng Lọc & menu View khi chạm ra ngoài trên cả 3 tab
document.addEventListener("click", (e) => {
  if (bookViewPop && bookViewPop.classList.contains("open") && !e.target.closest("#bookViewWrap")) {
    bookViewPop.classList.remove("open");
    bookViewToggleBtn?.classList.remove("is-open");
    bookViewToggleBtn?.setAttribute("aria-expanded", "false");
  }
  if (bookFilterPanel && bookFilterPanel.classList.contains("open") && !e.target.closest("#bookFilterPanel, #bookFilterToggleBtn")) {
    bookFilterPanel.classList.remove("open");
    bookFilterToggleBtn?.classList.remove("is-open");
    bookFilterToggleBtn?.setAttribute("aria-expanded", "false");
  }
  if (merchFilterPanel && merchFilterPanel.classList.contains("open") && !e.target.closest("#merchFilterPanel, #merchFilterToggleBtn")) {
    merchFilterPanel.classList.remove("open");
    merchFilterToggleBtn?.classList.remove("is-open");
    merchFilterToggleBtn?.setAttribute("aria-expanded", "false");
  }
  if (newsFilterPanel && newsFilterPanel.classList.contains("open") && !e.target.closest("#newsFilterPanel, #newsFilterToggleBtn")) {
    newsFilterPanel.classList.remove("open");
    newsFilterToggleBtn?.classList.remove("is-open");
    newsFilterToggleBtn?.setAttribute("aria-expanded", "false");
  }
});

// Làm mờ nhẹ nút FAB (+) trong lúc đang cuộn trang để khỏi rối & trượt tay
let _fabScrollTimer = 0;
window.addEventListener("scroll", () => {
  const fw = document.getElementById("booksFabWrap");
  if (!fw || fw.classList.contains("hidden") || fw.classList.contains("open")) return;
  fw.classList.add("is-scrolling-dim");
  clearTimeout(_fabScrollTimer);
  _fabScrollTimer = setTimeout(() => {
    fw.classList.remove("is-scrolling-dim");
  }, 320);
}, { passive: true });
document.getElementById("addGiftGroupBtn").addEventListener("click", () => openGiftGroupForm());
document.getElementById("manualPinBtn").addEventListener("click", () => openManualPinForm());

document.getElementById("editBudgetBtn").addEventListener("click", async () => {
  const val = await appPrompt("Nhập hạn mức chi tiêu tháng (VNĐ, có thể đặt 0):", String(getMonthlyBudgetLimit()), {
    title: "Đổi hạn mức tháng",
    inputMode: "numeric",
  });
  if (val === null) return;
  const digits = val.replace(/[^\d]/g, "");
  if (!digits) return;
  const num = Number(digits);
  if (Number.isFinite(num) && num >= 0) {
    state.budgetLimit = num;
    saveState();
    renderSpending();
    showToast(`Đã đặt hạn mức ${fmtMoney(num)}/tháng.`);
  }
});

let _groupRenderRaf = 0;
document.getElementById("bookGroupSwitch").addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-group]");
  if (!btn) return;
  const sw = e.currentTarget;
  const btns = [...sw.querySelectorAll("button[data-group]")];
  const grp = btn.dataset.group;
  const idx = Math.max(0, btns.indexOf(btn));
  SFX.groupSwitch(idx, btns.length);
  onNoriTabSwitch(grp);
  if (filters.bookGroup === grp) return;
  filters.bookGroup = grp;
  btns.forEach((b) => b.classList.toggle("active", b === btn));
  clearTimeout(_groupRenderRaf);
  scheduleAfterNoriMove(() => renderBooks(), 2200);
});

document.getElementById("bookSortSel").addEventListener("change", (e) => {
  filters.bookSort = e.target.value;
  syncBookFilterBadge();
  renderBooks();
});

let _bookSearchTimer = 0;
document.getElementById("bookSearch").addEventListener("input", (e) => {
  filters.bookSearch = e.target.value;
  clearTimeout(_bookSearchTimer);
  _bookSearchTimer = setTimeout(() => renderBooks(), 110);
});

document.getElementById("bookPubChips").addEventListener("click", (e) => {
  const btn = e.target.closest(".chip");
  if (!btn) return;
  filters.bookPub = btn.dataset.pub;
  document.querySelectorAll("#bookPubChips .chip").forEach((c) => c.classList.toggle("active", c === btn));
  syncBookFilterBadge();
  renderBooks();
});

document.getElementById("bookViewSeg").addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;
  state.bookView = btn.dataset.mode;
  saveState();
  document.querySelectorAll("#bookViewSeg button").forEach((b) => b.classList.toggle("active", b === btn));
  if (bookViewPop) {
    bookViewPop.classList.remove("open");
    bookViewToggleBtn?.classList.remove("is-open");
    bookViewToggleBtn?.setAttribute("aria-expanded", "false");
  }
  renderBooks();
});

let _merchSearchTimer = 0;
document.getElementById("merchSearch").addEventListener("input", (e) => {
  filters.merchSearch = e.target.value;
  clearTimeout(_merchSearchTimer);
  _merchSearchTimer = setTimeout(() => renderMerch(), 110);
});

const merchViewSeg = document.getElementById("merchViewSeg");
if (merchViewSeg) {
  merchViewSeg.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-mmode]");
    if (!btn) return;
    state.merchView = btn.dataset.mmode;
    saveState();
    renderMerch();
  });
}

document.getElementById("merchPubChips").addEventListener("click", (e) => {
  const btn = e.target.closest(".chip");
  if (!btn) return;
  filters.merchPub = btn.dataset.pub;
  document.querySelectorAll("#merchPubChips .chip").forEach((c) => c.classList.toggle("active", c === btn));
  syncMerchFilterBadge();
  renderMerch();
});

document.getElementById("newsPubChips").addEventListener("click", (e) => {
  const btn = e.target.closest(".chip");
  if (!btn) return;
  filters.newsPub = btn.dataset.pub;
  document.querySelectorAll("#newsPubChips .chip").forEach((c) => c.classList.toggle("active", c === btn));
  syncNewsFilterBadge();
  renderNews();
});

const wishlistSearchEl = document.getElementById("wishlistSearch");
let _wishSearchTimer = 0;
if (wishlistSearchEl) {
  wishlistSearchEl.addEventListener("input", (e) => {
    filters.wishlistSearch = e.target.value;
    clearTimeout(_wishSearchTimer);
    _wishSearchTimer = setTimeout(() => renderNews(), 110);
  });
}

document.getElementById("newsScopeSwitch").addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-scope]");
  if (!btn) return;
  filters.newsScope = btn.dataset.scope;
  document.querySelectorAll("#newsScopeSwitch button").forEach((b) => b.classList.toggle("active", b === btn));
  renderNews();
});

const _dirtyTabs = { books: false, merch: false, news: false, spending: false };

function renderAll() {
  updateHeaderSummary();
  if (typeof renderBookGroupSwitch === "function") renderBookGroupSwitch();
  if (typeof renderPublisherFilterChips === "function") renderPublisherFilterChips();
  if (typeof syncBookFilterBadge === "function") syncBookFilterBadge();
  document.querySelectorAll("#bookViewSeg button").forEach((b) =>
    b.classList.toggle("active", b.dataset.mode === state.bookView)
  );
  const activeView = document.querySelector(".view.active")?.id || "view-books";
  if (activeView === "view-books") { _dirtyTabs.books = false; renderBooks(); } else _dirtyTabs.books = true;
  if (activeView === "view-merch") { _dirtyTabs.merch = false; renderMerch(); } else _dirtyTabs.merch = true;
  if (activeView === "view-news") { _dirtyTabs.news = false; renderNews(); } else _dirtyTabs.news = true;
  if (activeView === "view-spending") { _dirtyTabs.spending = false; renderSpending(); } else _dirtyTabs.spending = true;
}

function showStorageBlocker(msg) {
  if (document.getElementById("storageBlocker")) return;
  const d = document.createElement("div");
  d.id = "storageBlocker";
  d.style.cssText = "position:fixed;inset:0;z-index:99999;background:var(--bg,#fff);color:var(--ink,#000);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:24px;text-align:center;font:14px/1.5 sans-serif;";
  const p = document.createElement("div");
  p.style.maxWidth = "320px";
  p.textContent = msg;
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "btn btn-primary";
  btn.textContent = "Thử lại";
  btn.addEventListener("click", () => location.reload());
  d.append(p, btn);
  document.body.appendChild(d);
}

async function initApp() {
  let ok = false;
  try {
    ok = await loadStateAsync();
  } catch (e) {
    console.error(e);
  }
  applyTheme();
  applyFxLevel();
  applyCatVisibility();
  if (ok) {
    if (state.cloudLastSyncAt && !state.cloudSyncedFingerprint && typeof computeDataFingerprint === "function") {
      state.cloudSyncedFingerprint = computeDataFingerprint(state);
    }
    updateUndoBtnUI();
    if (typeof updateCloudIndicatorDot === "function") updateCloudIndicatorDot();
    renderAll();
    setTimeout(pruneOrphanIdbImages, 8000);
    setTimeout(() => {
      if (typeof checkCloudFreshnessQuiet === "function") checkCloudFreshnessQuiet();
    }, 3500);
  } else {
    showStorageBlocker("Chưa đọc được kho dữ liệu nên app tạm khoá để không ghi đè dữ liệu của bạn. Hãy tắt hẳn app rồi mở lại.");
  }
}

initApp();

// Chế độ 1 file index.html duy nhất: tự gỡ sw.js cũ (nếu từng cài) để bản mới luôn ăn ngay, không bị kẹt cache
if ("serviceWorker" in navigator && location.protocol.indexOf("http") === 0) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.getRegistrations()
      .then((regs) => Promise.all(regs.map((r) => r.unregister())))
      .catch(() => {});
    if ("caches" in window) {
      caches.keys()
        .then((ks) => Promise.all(ks.filter((k) => k.startsWith("tusach-shell")).map((k) => caches.delete(k))))
        .catch(() => {});
    }
  });
}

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

// Áo choàng đen Sith + Hộp điều khiển sự sống trên ngực Darth Vader
function drawNoriDarthVaderSuit(ctx, rx, ry, faceShift, outlineCol, clock = 0, backView = false) {
  if (!isDarthVaderNori()) return;
  const yNeck = -ry * 0.56;
  const xHalf = rx * 1.02;
  const shift = backView ? 0 : faceShift * 0.5;
  const sway = Math.sin(clock * 4.2) * 0.65;

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (backView) {
    // Góc quay lưng: Tấm áo choàng đen Sith rủ rộng phủ kín lưng + ánh bóng gợn vải
    ctx.fillStyle = "#11131A";
    ctx.strokeStyle = "#485266";
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(-xHalf * 0.90, yNeck - 1.5);
    ctx.quadraticCurveTo(0, yNeck + 1.5, xHalf * 0.90, yNeck - 1.5);
    ctx.quadraticCurveTo(xHalf * 1.08 + sway * 0.5, yNeck + 4.2, xHalf * 0.88 + sway * 0.6, yNeck + 8.0);
    ctx.quadraticCurveTo(0, yNeck + 9.2, -xHalf * 0.88 + sway * 0.4, yNeck + 8.0);
    ctx.quadraticCurveTo(-xHalf * 1.08 + sway * 0.3, yNeck + 4.2, -xHalf * 0.90, yNeck - 1.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Đường gấp sáng mảnh trên áo choàng đen
    ctx.strokeStyle = "rgba(180, 198, 224, 0.22)";
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-xHalf * 0.38, yNeck + 1.2);
    ctx.quadraticCurveTo(-xHalf * 0.44, yNeck + 5.0, -xHalf * 0.32, yNeck + 7.2);
    ctx.moveTo(xHalf * 0.34, yNeck + 1.2);
    ctx.quadraticCurveTo(xHalf * 0.40, yNeck + 5.0, xHalf * 0.28, yNeck + 7.2);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Hai vạt áo choàng đen bóng ôm 2 bên vai & sườn Nori
  ctx.fillStyle = "#12151D";
  ctx.strokeStyle = "#4A5468";
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  ctx.moveTo(-xHalf * 0.94, yNeck - 1.6);
  ctx.quadraticCurveTo(-xHalf * 0.42 + shift * 0.4, yNeck + 1.2, shift, yNeck + 1.8);
  ctx.quadraticCurveTo(xHalf * 0.42 + shift * 0.4, yNeck + 1.2, xHalf * 0.94, yNeck - 1.6);
  ctx.quadraticCurveTo(xHalf * 1.04, yNeck + 3.4, xHalf * 0.86, yNeck + 6.4);
  ctx.quadraticCurveTo(xHalf * 0.52, yNeck + 4.8, shift + 4.4, yNeck + 2.6);
  ctx.lineTo(shift - 4.4, yNeck + 2.6);
  ctx.quadraticCurveTo(-xHalf * 0.52, yNeck + 4.8, -xHalf * 0.86, yNeck + 6.4);
  ctx.quadraticCurveTo(-xHalf * 1.04, yNeck + 3.4, -xHalf * 0.94, yNeck - 1.6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Dây xích bạc khóa cổ áo choàng Sith
  ctx.strokeStyle = "#9BA8BE";
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(shift - 4.4, yNeck + 1.6);
  ctx.quadraticCurveTo(shift, yNeck + 2.8, shift + 4.4, yNeck + 1.6);
  ctx.stroke();

  // Hộp điều khiển sự sống (Chest Box) đặc trưng Darth Vader ngay giữa ngực/bụng!
  const bx = shift;
  const by = -3.4;
  ctx.fillStyle = "#171B24";
  ctx.strokeStyle = "#6C788E";
  ctx.lineWidth = 0.95;
  ctx.beginPath();
  ctx.roundRect(bx - 4.2, by - 2.6, 8.4, 5.2, 1.1);
  ctx.fill();
  ctx.stroke();

  // 3 nút LED đặc trưng (Đỏ - Xanh lam - Xanh lục) + 2 thanh bạc
  const blink = 0.72 + 0.28 * Math.sin(clock * 6.5);
  ctx.globalAlpha = blink;
  ctx.fillStyle = "#FF2E3A";
  ctx.fillRect(bx - 3.0, by - 1.6, 1.8, 1.5);
  ctx.fillStyle = "#38BDF8";
  ctx.fillRect(bx - 0.8, by - 1.6, 1.8, 1.5);
  ctx.fillStyle = "#34D399";
  ctx.fillRect(bx + 1.4, by - 1.6, 1.6, 1.5);
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#A4B2C8";
  ctx.fillRect(bx - 2.8, by + 0.7, 2.2, 1.0);
  ctx.fillRect(bx + 0.6, by + 0.7, 2.2, 1.0);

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

// Đội mũ Darth Vader lên đầu Nori (chỉ khi ở theme Death Star!)
function drawNoriDarthVaderHelmet(ctx, faceShift, ry, clock = 0, backView = false) {
  if (!isDarthVaderNori()) return;
  ctx.save();
  ctx.translate(backView ? 0 : faceShift * 0.85, -ry * 1.24);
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
    // Chiếc Nhẫn Chúa trượt khỏi đầu, nảy cọc cọc rồi nằm nghiêng phát sáng chữ lửa bên cạnh Nori!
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
    drawNoriLotrRingShape(ctx, outlineCol, clock, true);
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

function getLotrPropPalette() {
  const c = _ensureNoriSurfCache();
  if (c.lotrPal) return c.lotrPal;
  const th = c.theme || "light";
  const isMid = th === "midnight";
  const isDark = th === "dark";
  c.lotrPal = {
    isMid,
    isDark,
    cloak: isMid ? "#1C3554" : isDark ? "#263B2B" : "#2D5A3D",
    cloakShade: isMid ? "#102038" : isDark ? "#17261B" : "#1D3E28",
    cloakTrim: isMid ? "#B8D6F4" : isDark ? "#D99434" : "#CFA144",
    leaf: isMid ? "#63C7A8" : isDark ? "#3FA36C" : "#388E56",
    leafHi: isMid ? "#D8F6EE" : "#A6EBC0",
    ring: isMid ? "#D6E8FA" : "#F0BC3E",
    ringHi: isMid ? "#FFFFFF" : "#FFF8C6",
    ringDark: isMid ? "#6E8EB4" : "#9E6A12",
    runeGlow: isDark ? "#FF6418" : isMid ? "#78C2FF" : "#F5A623",
    emberRgb: isDark ? "255, 118, 42" : isMid ? "184, 224, 255" : "245, 206, 98",
    parchment: isMid ? "#E2E9F2" : "#F4E8CA",
    parchmentEdge: isMid ? "#8FA7C6" : "#B6965E",
    palantirDark: isDark ? "#14090A" : isMid ? "#0B162C" : "#1B1E28",
    palantirGlow: isDark ? "255, 96, 28" : isMid ? "132, 200, 255" : "245, 188, 86",
    lembas: "#E8C67B",
    lembasEdge: "#A87B32",
    chestWood: isDark ? "#3B2216" : "#5D371D",
    packLeather: isMid ? "#32435C" : "#6B4526",
    packDark: isMid ? "#1E2B3E" : "#442B16",
  };
  return c.lotrPal;
}

// Áo choàng Lórien xanh rêu (hoặc xanh bạc Rivendell ở Xanh đêm) cài Trâm Chiếc Lá Lórien ngay cổ Nori!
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
    // Góc quay lưng: Tấm áo choàng Lórien rủ rộng phủ lưng + viền lá mảnh bay nhẹ!
    ctx.fillStyle = lp.cloak;
    ctx.strokeStyle = outlineCol;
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

    // Đường viền thêu Tiên tộc mảnh ở gấu áo choàng
    ctx.strokeStyle = lp.cloakTrim;
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(-xHalf * 0.68 + sway * 0.4, yNeck + 5.8);
    ctx.quadraticCurveTo(0, yNeck + 7.2, xHalf * 0.68 + sway * 0.5, yNeck + 5.8);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Hai vạt cổ áo choàng Lórien ôm vai & khép vào giữa cổ
  ctx.fillStyle = lp.cloak;
  ctx.strokeStyle = outlineCol;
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

  // Viền thêu vàng đồng / bạc Mithril mảnh dọc mép áo choàng
  ctx.strokeStyle = lp.cloakTrim;
  ctx.lineWidth = 0.78;
  ctx.beginPath();
  ctx.moveTo(-xHalf * 0.82, yNeck + 1.8);
  ctx.quadraticCurveTo(-xHalf * 0.42 + shift * 0.4, yNeck + 4.2, shift - 2.2, yNeck + 2.7);
  ctx.moveTo(xHalf * 0.82, yNeck + 1.8);
  ctx.quadraticCurveTo(xHalf * 0.42 + shift * 0.4, yNeck + 4.2, shift + 2.2, yNeck + 2.7);
  ctx.stroke();

  // Trâm Chiếc Lá Lórien (Leaf of Lórien) xanh ngọc viền bạc cài ngay chính giữa cổ áo!
  const bx = shift;
  const by = yNeck + 2.7;
  ctx.save();
  ctx.translate(bx, by);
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

  // Gân lá bạc tinh tế ở giữa trâm
  ctx.strokeStyle = lp.leafHi;
  ctx.lineWidth = 0.75;
  ctx.beginPath();
  ctx.moveTo(0, -1.8);
  ctx.lineTo(0, 2.0);
  ctx.stroke();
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
  ctx.lineWidth = lp.isDark ? 1.15 : 0.85;
  ctx.globalAlpha = lp.isDark ? (0.72 + 0.28 * pulse) : (0.45 + 0.30 * pulse);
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
  } = opts || {};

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

  if (_ckChar) {
    const ckClk = typeof nori !== "undefined" ? nori.clock : 0;
    const ckGeom = { rx: rx * 0.96, ry: ry * 1.02, earDroop, legVis: 1, showArms: false, armWave: 0, paws };
    drawChiikawaBackLayer(ctx, _ckChar, ckGeom.rx, ckGeom.ry, outlineCol, ckClk, faceDir || 1, false);
    paintChiikawaUnifiedSilhouette(ctx, _ckChar, ckGeom, "outline", pal, outlineCol);
    if (typeof extraPass === "function") extraPass("outline", pal, outlineCol, ckGeom.rx, ckGeom.ry);
    paintChiikawaUnifiedSilhouette(ctx, _ckChar, ckGeom, "fill", pal, outlineCol);
    if (typeof extraPass === "function") extraPass("fill", pal, outlineCol, ckGeom.rx, ckGeom.ry);
    drawChiikawaHeadMarkings(ctx, _ckChar, ckGeom.rx, ckGeom.ry, faceDir * 3.4, outlineCol, earDroop, false);
  } else {
    const geom = { rx, ry, earDroop, legVis: 1, showArms: false, armWave: 0, paws };
    paintNoriUnifiedSilhouette(ctx, geom, "outline", pal, outlineCol);
    if (typeof extraPass === "function") extraPass("outline", pal, outlineCol, rx, ry);
    paintNoriUnifiedSilhouette(ctx, geom, "fill", pal, outlineCol);
    if (typeof extraPass === "function") extraPass("fill", pal, outlineCol, rx, ry);
  }

  // Vòng lông bụng khác màu y hệt nori.js (vẽ trực tiếp nửa elip, bỏ ctx.clip() nhẹ GPU!)
  const faceShift = faceDir * 3.4;
  const clkNow = typeof nori !== "undefined" ? nori.clock : 0;
  ctx.fillStyle = pal.belly;
  ctx.beginPath();
  ctx.ellipse(faceShift * 0.55, 0, rx * 0.45, ry * 0.55, 0, Math.PI, 0);
  ctx.closePath();
  ctx.fill();

  // Khăn choàng & Mũ phù thủy · Áo choàng Lórien & Nhẫn Chúa · Giáp & Mũ Darth Vader (Death Star)
  if (isWizardSurface()) {
    drawNoriWizardScarf(ctx, rx, ry, faceShift, outlineCol, clkNow, false);
    if (!skipHat) drawNoriWizardHat(ctx, rx, ry, outlineCol, clkNow, 0);
  } else if (isLotrSurface()) {
    drawNoriLotrCloak(ctx, rx, ry, faceShift, outlineCol, clkNow, false);
    if (!skipHat) drawNoriLotrRing(ctx, rx, ry, outlineCol, clkNow, 0);
  } else if (isDarthVaderNori()) {
    drawNoriDarthVaderSuit(ctx, rx, ry, faceShift, outlineCol, clkNow, false);
  }

  // Khuôn mặt y hệt nori.js
  ctx.save();
  ctx.translate(faceShift, -ry * 1.14);
  if (typeof faceDraw === "function") {
    faceDraw(ctx, pal, outlineCol);
  } else {
    drawExactNoriDefaultFace(ctx, pal, faceDir, false);
  }
  if (_ckChar) {
    drawChiikawaCheeks(ctx, 0.76, 1);
    drawChiikawaBrows(ctx, _ckChar, outlineCol);
  }
  if (!skipVisor) drawNoriSciFiVisor(ctx, clkNow);
  drawNoriWizardFaceGear(ctx, pal, clkNow);
  ctx.restore();

  if (isDarthVaderNori() && !skipHat && !skipVisor) {
    drawNoriDarthVaderHelmet(ctx, faceShift, ry, clkNow, false);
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
  c.chiikawaPal = {
    isDark,
    sparkRgb: isDark ? "132, 204, 255" : "248, 146, 172",
    sleepCap: isDark ? "#68B5F0" : "#F28CA3",
    weapon: isDark ? "#68B5F0" : "#F28CA3",
    weaponHi: isDark ? "#DCEFFF" : "#FFE6ED",
    pouch: isDark ? "#68B5F0" : "#F494AA",
  };
  return c.chiikawaPal;
}

function getChiikawaCharPalette(charId = "chiikawa") {
  const ink = "#3D302B";
  const base = {
    id: charId,
    body: "#FFFDFB",
    belly: "#FFFDFB",
    ink,
    inkDark: ink,
    eye: "#2E2421",
    eyeShine: "#FFFFFF",
    mouthLine: ink,
    pink: "#FF8599",
    cheek: "#F8A0B2",
    isBlack: false,
  };
  if (charId === "usagi") {
    return { ...base, body: "#FEF1C2", belly: "#FEF1C2", earIn: "#F6BDC2" };
  }
  if (charId === "momonga") {
    return { ...base, earIn: "#A8DCF8", tail: "#A8DCF8", noseDot: "#BCE4FA" };
  }
  if (charId === "hachiware") {
    return { ...base, blue: "#6BAED6" };
  }
  if (charId === "anoko") {
    return {
      ...base,
      dome: "#DDD4D0",
      tailGreen: "#6E9170",
      horn: "#F0A88C",
      pawPink: "#F0A88C",
      iris: "#D4CDD0",
    };
  }
  return base;
}

// Vẽ má hồng ửng + 3 gạch hồng /// chuẩn nét vẽ tay Nagano
function drawChiikawaCheeks(ctx, alpha = 0.72, scale = 1) {
  ctx.save();
  [-8.3, 8.3].forEach((cx0) => {
    ctx.fillStyle = "#F8A0B2";
    ctx.globalAlpha = alpha * 0.62;
    ctx.beginPath();
    ctx.ellipse(cx0, 1.8, 2.35 * scale, 1.35 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#E87A92";
    ctx.globalAlpha = alpha * 0.92;
    ctx.lineWidth = 0.75;
    [-1.1, 0, 1.1].forEach((dx) => {
      ctx.beginPath();
      ctx.moveTo(cx0 + dx + 0.35, 1.0);
      ctx.lineTo(cx0 + dx - 0.35, 2.55);
      ctx.stroke();
    });
  });
  ctx.restore();
}

// Vẽ lông mày đặc trưng từng nhân vật Chiikawa (Chiikawa gạch ngang · Usagi cong vòm · Momonga nghiêng nhẹ)
function drawChiikawaBrows(ctx, charId, inkCol = "#3D302B") {
  ctx.save();
  ctx.strokeStyle = inkCol;
  ctx.lineCap = "round";
  if (charId === "chiikawa") {
    // Lông mày Chiikawa mềm, hơi cụp nhẹ đuôi ngoài kiểu hiền lành đáng yêu như ảnh mẫu
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(-7.0, -3.15);
    ctx.quadraticCurveTo(-5.85, -3.85, -4.65, -3.75);
    ctx.moveTo(4.65, -3.75);
    ctx.quadraticCurveTo(5.85, -3.85, 7.0, -3.15);
    ctx.stroke();
  } else if (charId === "usagi") {
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(-5.6, -1.6, 4.1, 1.18 * Math.PI, 1.78 * Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(5.6, -1.6, 4.1, 1.22 * Math.PI, 1.82 * Math.PI);
    ctx.stroke();
  } else if (charId === "momonga") {
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(-6.6, -3.7); ctx.lineTo(-4.7, -3.2);
    ctx.moveTo(6.6, -3.7); ctx.lineTo(4.7, -3.2);
    ctx.stroke();
  }
  ctx.restore();
}

// Đuôi lớn phía sau lưng cho Momonga (xù xanh lơ bông to)
function drawChiikawaBackLayer(ctx, charId, rx, ry, outlineCol, clock = 0, dir = 1, backView = false) {
  if (charId !== "momonga") return;
  const wag = Math.sin(clock * (backView ? 12.0 : 4.4)) * (backView ? 0.24 : 0.14);
  const side = backView ? 0 : (dir >= 0 ? -1 : 1);

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (backView) {
    ctx.translate(0, -ry * 0.45);
    ctx.rotate(wag);
    ctx.fillStyle = "#A8DCF8";
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.85;
    ctx.beginPath();
    ctx.moveTo(0, 3.2);
    ctx.bezierCurveTo(-9.5, 2.0, -11.5, -10.5, -4.5, -15.5);
    ctx.quadraticCurveTo(0, -18.5, 4.5, -15.5);
    ctx.bezierCurveTo(11.5, -10.5, 9.5, 2.0, 0, 3.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Vệt lông xù đặc trưng viền đuôi Momonga
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.15;
    [[-8.2, -5.5, -10.8, -7.2], [-7.0, -11.0, -9.4, -13.0], [8.2, -5.5, 10.8, -7.2], [7.0, -11.0, 9.4, -13.0], [0, -16.2, 0, -19.0]].forEach(([x1, y1, x2, y2]) => {
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    });
    ctx.restore();
    return;
  }

  ctx.translate(side * (rx * 0.72), -ry * 0.48);
  ctx.rotate(side * (0.24 + wag));
  ctx.fillStyle = "#A8DCF8";
  ctx.strokeStyle = outlineCol;
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(0, 2.5);
  ctx.bezierCurveTo(side * 10.5, -0.5, side * 15.5, -11.5, side * 8.5, -18.0);
  ctx.bezierCurveTo(side * 3.5, -21.5, side * -3.0, -16.5, side * -1.8, -8.5);
  ctx.bezierCurveTo(side * -4.2, -5.0, side * -3.5, 1.5, 0, 2.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Tia lông xù dọc mép ngoài đuôi Momonga giống ảnh gốc
  ctx.lineWidth = 1.15;
  [
    [side * 11.2, -4.5, side * 14.0, -5.8],
    [side * 12.2, -9.2, side * 15.2, -10.8],
    [side * 10.8, -14.2, side * 13.5, -16.2],
    [side * 6.2, -18.2, side * 7.6, -21.0],
  ].forEach(([x1, y1, x2, y2]) => {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  });
  ctx.restore();
}

// Hình dáng thân & tai đặc trưng cho từng nhân vật Chiikawa
function traceChiikawaBody(ctx, charId, rx, ry) {
  if (charId === "momonga") {
    // Thân bầu trắng có chỏm lông má xù 2 bên (giống ảnh gốc Momonga)
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(rx * 0.88, 0, rx * 1.06, -ry * 0.25, rx * 0.98, -ry * 0.72);
    ctx.lineTo(rx * 1.15, -ry * 0.86);
    ctx.lineTo(rx * 1.00, -ry * 1.04);
    ctx.lineTo(rx * 1.13, -ry * 1.22);
    ctx.lineTo(rx * 0.94, -ry * 1.34);
    ctx.bezierCurveTo(rx * 0.82, -ry * 1.76, rx * 0.48, -ry * 1.94, 0, -ry * 1.94);
    ctx.bezierCurveTo(-rx * 0.48, -ry * 1.94, -rx * 0.82, -ry * 1.76, -rx * 0.94, -ry * 1.34);
    ctx.lineTo(-rx * 1.13, -ry * 1.22);
    ctx.lineTo(-rx * 1.00, -ry * 1.04);
    ctx.lineTo(-rx * 1.15, -ry * 0.86);
    ctx.lineTo(-rx * 0.98, -ry * 0.72);
    ctx.bezierCurveTo(-rx * 1.06, -ry * 0.25, -rx * 0.88, 0, 0, 0);
    ctx.closePath();
    return;
  }
  // Dáng tròn bầu mềm chuẩn Nagano cho Chiikawa / Usagi / Hachiware
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(rx * 0.88, 0, rx * 1.08, -ry * 0.26, rx * 1.00, -ry * 0.96);
  ctx.bezierCurveTo(rx * 0.92, -ry * 1.66, rx * 0.54, -ry * 1.94, 0, -ry * 1.94);
  ctx.bezierCurveTo(-rx * 0.54, -ry * 1.94, -rx * 0.92, -ry * 1.66, -rx * 1.00, -ry * 0.96);
  ctx.bezierCurveTo(-rx * 1.08, -ry * 0.26, -rx * 0.88, 0, 0, 0);
  ctx.closePath();
}

function traceChiikawaEar(ctx, charId, side, rx, ry, droop = 0) {
  const d = Math.max(-0.2, Math.min(0.8, droop || 0));
  if (charId === "usagi") {
    // 2 tai thỏ Usagi tách nhẹ khỏi nhau để viền không dính cục ở giữa
    const cx0 = side * rx * 0.30;
    const baseY = -ry * 1.78;
    const tipX = side * (rx * 0.34 + d * 2.2);
    const tipY = -ry * 2.94 + d * 4.2;
    ctx.beginPath();
    ctx.moveTo(cx0 - side * 2.2, baseY);
    ctx.bezierCurveTo(cx0 - side * 2.6, tipY + 2.5, tipX - side * 1.7, tipY, tipX, tipY);
    ctx.bezierCurveTo(tipX + side * 2.0, tipY, cx0 + side * 2.8, tipY + 2.8, cx0 + side * 2.3, baseY + 0.6);
    ctx.closePath();
    return;
  }
  if (charId === "momonga") {
    // Giữ nguyên tai sóc bay tròn bầu Momonga
    const bx1 = side * rx * 0.30;
    const bx2 = side * rx * 0.78;
    const by1 = -ry * 1.72;
    const by2 = -ry * 1.32;
    const tx = side * rx * (0.64 + d * 0.14);
    const ty = -ry * 2.52 + d * 3.6;
    ctx.beginPath();
    ctx.moveTo(bx1, by1);
    ctx.bezierCurveTo(side * rx * 0.30, ty - 0.6, side * rx * 0.72, ty - 0.8, tx, ty + 1.2);
    ctx.bezierCurveTo(side * rx * 0.94, ty + 3.2, side * rx * 0.92, by2 - 1.0, bx2, by2);
    ctx.closePath();
    return;
  }
  if (charId === "hachiware") {
    // Tai mèo nhỏ gọn cân đối với đầu Hachiware (chóp nhọn nhẹ, không cao quá đà)
    const bx1 = side * rx * 0.28;
    const bx2 = side * rx * 0.78;
    const by1 = -ry * 1.88;
    const by2 = -ry * 1.56;
    const tx = side * rx * (0.58 + d * 0.08);
    const ty = -ry * 2.30 + d * 2.2;
    ctx.beginPath();
    ctx.moveTo(bx1, by1);
    ctx.quadraticCurveTo(side * rx * 0.44, -ry * 2.12 + d * 1.1, tx, ty);
    ctx.quadraticCurveTo(side * rx * 0.74, -ry * 1.98 + d * 1.2, bx2, by2);
    ctx.closePath();
    return;
  }
  // Chiikawa: 2 tai tròn dựng thẳng đứng lên trên đỉnh đầu
  const ex = side * rx * (0.54 + d * 0.03);
  const ey = -ry * 1.92 + d * 1.8;
  ctx.beginPath();
  ctx.ellipse(ex, ey, 2.45, 3.55, side * d * 0.12, 0, Math.PI * 2);
}

// Vẽ chi tiết riêng trên đầu/tai sau khi đã tô thân (mái xanh Hachiware liền mạch, tai hồng Usagi, tai xanh & đốm xanh Momonga)
function drawChiikawaHeadMarkings(ctx, charId, rx, ry, faceShift, outlineCol, droop = 0, backView = false) {
  const pal = getChiikawaCharPalette(charId);
  const d = Math.max(-0.2, Math.min(0.8, droop || 0));
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (charId === "hachiware") {
    ctx.fillStyle = pal.blue;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.45;

    // 1. Tô xanh kín lòng 2 tai
    [-1, 1].forEach((side) => {
      traceChiikawaEar(ctx, "hachiware", side, rx, ry, d);
      ctx.fill();
    });

    // 2. Clip chính xác theo form đầu để mảng tóc xanh ôm sát 100%, không hở viền trắng & liền khít với 2 tai
    ctx.save();
    traceChiikawaBody(ctx, "hachiware", rx, ry);
    ctx.clip();

    if (backView) {
      ctx.beginPath();
      ctx.moveTo(-rx * 1.15, -ry * 2.3);
      ctx.lineTo(rx * 1.15, -ry * 2.3);
      ctx.lineTo(rx * 1.15, -ry * 1.18);
      ctx.quadraticCurveTo(0, -ry * 1.04, -rx * 1.15, -ry * 1.18);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(-rx * 1.15, -ry * 1.18);
      ctx.quadraticCurveTo(0, -ry * 1.04, rx * 1.15, -ry * 1.18);
      ctx.stroke();
    } else {
      const sh = Math.max(-rx * 0.22, Math.min(rx * 0.22, faceShift * 0.32));
      ctx.beginPath();
      ctx.moveTo(-rx * 1.15, -ry * 2.35);
      ctx.lineTo(rx * 1.15, -ry * 2.35);
      ctx.lineTo(rx * 0.92, -ry * 1.54);
      // Mái tóc xanh cong lượn sóng 2 nhịp mềm mại (◡^◡) đúng ảnh mẫu Hachiware
      ctx.bezierCurveTo(rx * 0.66, -ry * 1.20, rx * 0.22 + sh * 0.35, -ry * 1.28, sh, -ry * 1.76);
      ctx.bezierCurveTo(-rx * 0.22 + sh * 0.35, -ry * 1.28, -rx * 0.66, -ry * 1.20, -rx * 0.92, -ry * 1.54);
      ctx.closePath();
      ctx.fill();

      // Viền nét mực mái tóc lượn sóng ôm khít vòm đầu
      ctx.beginPath();
      ctx.moveTo(-rx * 0.92, -ry * 1.54);
      ctx.bezierCurveTo(-rx * 0.66, -ry * 1.20, -rx * 0.22 + sh * 0.35, -ry * 1.28, sh, -ry * 1.76);
      ctx.bezierCurveTo(rx * 0.22 + sh * 0.35, -ry * 1.28, rx * 0.66, -ry * 1.20, rx * 0.92, -ry * 1.54);
      ctx.stroke();
    }
    ctx.restore();
  } else if (charId === "usagi" && !backView) {
    // Lòng tai hồng pastel khớp vị trí tai mới
    ctx.fillStyle = pal.earIn;
    [-1, 1].forEach((side) => {
      const cx0 = side * rx * 0.30;
      const baseY = -ry * 1.84;
      const tipX = side * (rx * 0.34 + d * 2.2);
      const tipY = -ry * 2.82 + d * 4.2;
      ctx.beginPath();
      ctx.moveTo(cx0 - side * 0.95, baseY);
      ctx.quadraticCurveTo(tipX - side * 1.1, (baseY + tipY) * 0.5, tipX, tipY);
      ctx.quadraticCurveTo(tipX + side * 1.1, (baseY + tipY) * 0.5, cx0 + side * 0.95, baseY);
      ctx.closePath();
      ctx.fill();
    });
  } else if (charId === "momonga" && !backView) {
    // Lòng tai xanh lơ pastel + đốm bông xanh nhạt giữa 2 mắt
    ctx.fillStyle = pal.earIn;
    [-1, 1].forEach((side) => {
      const bx = side * rx * 0.54;
      const by = -ry * 1.98 + d * 2.6;
      ctx.beginPath();
      ctx.ellipse(bx, by, 2.0, 3.2, side * 0.24, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = pal.noseDot;
    ctx.beginPath();
    ctx.ellipse(faceShift, -ry * 1.22, 2.3, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// 2-Pass Silhouette Union cho nhân vật Chiikawa (đồng bộ nét 4.2 & 4 chân múp với Momonga / Nori)
function paintChiikawaUnifiedSilhouette(ctx, charId, geom, mode, pal, outlineCol) {
  const { rx, ry, earDroop, legVis, showArms, armWave, paws } = geom;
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

  traceChiikawaEar(ctx, charId, -1, rx, ry, earDroop);
  drawShape();
  traceChiikawaEar(ctx, charId, 1, rx, ry, earDroop);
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

  // Hai tay giơ lên khi vui vẻ/tung tim
  if (showArms) {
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

  traceChiikawaBody(ctx, charId, rx, ry);
  drawShape();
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
  const brx = 16.4;
  const bry = 9.4;

  ctx.save();
  ctx.translate(x, y - 0.8);
  ctx.rotate(rock);
  ctx.scale(scaleX, scaleY);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (charId === "momonga") {
    drawChiikawaBackLayer(ctx, "momonga", brx, bry, outlineCol, clock, 1, false);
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
      ctx.moveTo(side * brx * 0.50, -bry * 0.12);
      ctx.quadraticCurveTo(side * brx * 0.82, -bry * 0.04, side * brx * 1.05, -bry * 0.16);
      ctx.quadraticCurveTo(side * brx * 0.94, -bry * 0.44, side * brx * 0.82, -bry * 0.58);
      ctx.closePath();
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

  ctx.fillStyle = pal.pink;
  ctx.strokeStyle = pal.mouthLine;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(-1.35, 1.5);
  ctx.quadraticCurveTo(0, 3.7, 1.35, 1.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.lineWidth = 1.45;
  ctx.beginPath();
  ctx.moveTo(-2.15, 0.85);
  ctx.bezierCurveTo(-1.95, 2.65, -0.3, 2.55, 0, 0.75);
  ctx.bezierCurveTo(0.3, 2.55, 1.95, 2.65, 2.15, 0.85);
  ctx.stroke();
  ctx.restore();
  ctx.restore();
}

// Vẽ nhân vật Chiikawa đang ngủ (sau 23h)
function drawChiikawaSleeping(ctx, charId, opts = {}) {
  const pal = getChiikawaCharPalette(charId);
  const outlineCol = pal.ink;
  const x = opts.x ?? 0;
  const y = opts.y ?? 0;
  const clock = opts.clock ?? 0;
  const showShadow = Boolean(opts.showShadow);
  const zColor = opts.zColor || null;
  const rx = 16.0;
  const ry = 9.5;
  const breath = Math.sin(clock * 2.4) * 0.055;
  const scaleY = 1 + breath - 0.24;
  const scaleX = 1 - breath * 0.4 + 0.18;

  ctx.save();
  ctx.translate(x, y);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (showShadow) {
    ctx.fillStyle = "rgba(0, 0, 0, 0.24)";
    ctx.beginPath();
    ctx.ellipse(0, 1.4, 18.6, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.save();
  ctx.scale(scaleX, scaleY);
  if (charId === "momonga") {
    drawChiikawaBackLayer(ctx, "momonga", rx, ry, outlineCol, clock, 1, false);
  }
  const geom = { rx, ry, earDroop: 0.42, legVis: 0, showArms: false, armWave: 0, paws: [] };
  paintChiikawaUnifiedSilhouette(ctx, charId, geom, "outline", pal, outlineCol);
  paintChiikawaUnifiedSilhouette(ctx, charId, geom, "fill", pal, outlineCol);
  drawChiikawaHeadMarkings(ctx, charId, rx, ry, 0, outlineCol, 0.42, false);

  // Khuôn mặt ngủ yên bình + bong bóng mũi
  ctx.save();
  ctx.translate(0, -ry * 1.12 + 1.6);
  drawChiikawaCheeks(ctx, 0.55, 0.9);
  ctx.strokeStyle = pal.mouthLine;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(-5.2, 0.5, 2.0, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(5.2, 0.5, 2.0, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-1.95, 1.1);
  ctx.bezierCurveTo(-1.75, 2.75, -0.28, 2.65, 0, 1.0);
  ctx.bezierCurveTo(0.28, 2.65, 1.75, 2.75, 1.95, 1.1);
  ctx.stroke();
  const bubR = 1.7 + (Math.sin(clock * 2.4) * 0.5 + 0.5) * 1.9;
  ctx.fillStyle = "rgba(180, 232, 255, 0.58)";
  ctx.strokeStyle = pal.mouthLine;
  ctx.lineWidth = 0.95;
  ctx.beginPath();
  ctx.arc(3.8, 1.1, bubR, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.restore();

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
// ANOKO (あのこ) — QUÁI THÚ CHIMERA TÌM KIẾM KHI KHÔNG THẤY SÁCH/QUÀ!
// Bám sát ảnh gốc: Lưng vòm xám tro · Đuôi xanh lá sọc bụng trắng · Sừng tam giác hồng · Mắt con ngươi dọc · Vuốt sọc hồng!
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
  } = opts || {};

  const pal = getChiikawaCharPalette("anoko");
  const ink = pal.ink;
  const bounce = moveMix ? Math.abs(Math.sin(gait)) * 1.8 : 0;
  const tilt = isPetting ? Math.sin(clock * 6.8) * 0.05 : moveMix ? dir * 0.05 : 0;
  const sq = isPetting ? -0.08 + Math.sin(clock * 3.0) * 0.02 : 0;
  const rx = 15.6;
  const ry = 11.4;
  const wave = Math.sin(clock * (isPetting ? 12 : 4.2)) * 0.16;

  ctx.save();
  ctx.translate(x, y - bounce);
  ctx.rotate(tilt);
  ctx.scale(1 - sq * 0.55, 1 + sq);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // 1. Bóng mềm dưới chân
  ctx.fillStyle = "rgba(0, 0, 0, 0.18)";
  ctx.beginPath();
  ctx.ellipse(0, 1.4, rx * 0.90, 2.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Helper vẽ form thân trắng bông tròn mềm chuẩn ảnh mẫu Anoko (má bông tròn mềm, KHÔNG gai nhọn, KHÔNG cục xám sau lưng!)
  const traceAnokoBody = () => {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(rx * 0.88, 0, rx * 1.05, -ry * 0.24, rx * 0.98, -ry * 0.72);
    // Má bông mềm tròn 2 nhịp kiểu thú bông
    ctx.quadraticCurveTo(rx * 1.14, -ry * 0.96, rx * 1.00, -ry * 1.18);
    ctx.quadraticCurveTo(rx * 1.08, -ry * 1.42, rx * 0.88, -ry * 1.56);
    ctx.bezierCurveTo(rx * 0.72, -ry * 1.86, rx * 0.42, -ry * 1.98, 0, -ry * 1.98);
    ctx.bezierCurveTo(-rx * 0.42, -ry * 1.98, -rx * 0.72, -ry * 1.86, -rx * 0.88, -ry * 1.56);
    ctx.quadraticCurveTo(-rx * 1.08, -ry * 1.42, -rx * 1.00, -ry * 1.18);
    ctx.quadraticCurveTo(-rx * 1.14, -ry * 0.96, -rx * 0.98, -ry * 0.72);
    ctx.bezierCurveTo(-rx * 1.05, -ry * 0.24, -rx * 0.88, 0, 0, 0);
    ctx.closePath();
  };

  // 2 tai gấu tròn nhỏ xinh trên đỉnh đầu Anoko
  const traceAnokoEar = (side) => {
    ctx.beginPath();
    ctx.ellipse(side * rx * 0.56, -ry * 1.92, 3.05, 3.15, side * 0.14, 0, Math.PI * 2);
  };

  // 4 chân múp trắng đi đều nhịp đồng bộ bộ tứ Chiikawa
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

  // 2-Pass Silhouette Union (viền mực 4.2 liền mạch + tô trắng kem sạch tinh khôi!)
  const paintAnokoPass = (mode) => {
    const apply = () => {
      if (mode === "outline") {
        ctx.fillStyle = ink;
        ctx.strokeStyle = ink;
        ctx.lineWidth = 4.2;
        ctx.stroke();
        ctx.fill();
      } else {
        ctx.fillStyle = "#FFFDFB";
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
    // Vẫy tay trái/phải dễ thương
    const armSide = dir >= 0 ? -1 : 1;
    ctx.save();
    ctx.translate(armSide * rx * 0.86, -ry * 0.88);
    ctx.rotate(armSide * (0.52 + wave));
    ctx.beginPath();
    ctx.ellipse(armSide * 2.6, -1.0, 3.9, 2.35, 0, 0, Math.PI * 2);
    apply();
    ctx.restore();

    traceAnokoBody(); apply();
  };

  paintAnokoPass("outline");
  paintAnokoPass("fill");

  // 3 chấm vuốt hồng đào cực nhỏ dễ thương ở đầu bàn tay đang vẫy
  {
    const armSide = dir >= 0 ? -1 : 1;
    ctx.save();
    ctx.translate(armSide * rx * 0.86, -ry * 0.88);
    ctx.rotate(armSide * (0.52 + wave));
    ctx.fillStyle = pal.horn || "#F3AE8E";
    [-1.1, 0, 1.1].forEach((oy) => {
      ctx.beginPath();
      ctx.arc(armSide * 5.6, -1.0 + oy, 0.65, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  // Chỏm lông ngực trắng phồng mềm mại kiểu đám mây (đặc trưng cực cute của Anoko!)
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(-5.8, -5.2);
  ctx.quadraticCurveTo(-2.6, -7.2, 0, -5.5);
  ctx.quadraticCurveTo(2.6, -7.2, 5.8, -5.2);
  ctx.stroke();

  // 2. KHUÔN MẶT ANOKO SIÊU CUTE (giọt sừng hồng đào trên trán · mắt tròn long lanh · má ửng · miệng ω cười!)
  const faceShift = lookDir * 2.8;
  ctx.save();
  ctx.translate(faceShift, -ry * 1.16);

  // Nốt sừng giọt nước nhỏ xinh màu cam đào trên trán (đúng ảnh mẫu!)
  ctx.fillStyle = pal.horn || "#F3AE8E";
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(0, -6.9);
  ctx.quadraticCurveTo(2.0, -4.4, 1.45, -3.5);
  ctx.quadraticCurveTo(0, -2.9, -1.45, -3.5);
  ctx.quadraticCurveTo(-2.0, -4.4, 0, -6.9);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Má hồng phớt nhẹ dịu dàng
  ctx.fillStyle = "#F8A8B8";
  ctx.globalAlpha = isPetting ? 0.62 : 0.40;
  ctx.beginPath();
  ctx.ellipse(-8.4, 1.7, 2.2, 1.25, 0, 0, Math.PI * 2);
  ctx.ellipse(8.4, 1.7, 2.2, 1.25, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Đôi mắt tròn to dễ thương thân thiện (tròng trắng + đồng tử tròn ngây thơ + điểm sáng!)
  if (isPetting) {
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.arc(-5.4, 0.3, 2.25, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(5.4, 0.3, 2.25, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  } else if (isBlink) {
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.55;
    ctx.beginPath();
    ctx.moveTo(-7.6, 0.1); ctx.lineTo(-3.6, 0.1);
    ctx.moveTo(3.6, 0.1); ctx.lineTo(7.6, 0.1);
    ctx.stroke();
  } else {
    [-5.3, 5.3].forEach((ex, idx) => {
      const ang = idx === 0 ? -0.10 : 0.10;
      ctx.save();
      ctx.translate(ex, -0.1);
      ctx.rotate(ang);
      // Tròng trắng tròn bầu đáng yêu
      ctx.fillStyle = "#FFFFFF";
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.35;
      ctx.beginPath();
      ctx.ellipse(0, 0, 2.85, 2.55, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Đồng tử tròn mềm ngây thơ (không vẽ khe rắn đáng sợ!)
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.ellipse(lookDir * 0.45, 0.15, 1.45, 1.65, 0, 0, Math.PI * 2);
      ctx.fill();
      // Điểm sáng long lanh
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.arc(lookDir * 0.45 - 0.55, -0.55, 0.62, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  // Miệng ω nhỏ hé cười cực đáng yêu (giống hệt Anoko trong ảnh mẫu!)
  ctx.fillStyle = pal.pink || "#FF8599";
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-1.25, 2.15);
  ctx.quadraticCurveTo(0, 4.15, 1.25, 2.15);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.lineWidth = 1.45;
  ctx.beginPath();
  ctx.moveTo(-2.15, 1.45);
  ctx.bezierCurveTo(-1.95, 3.3, -0.28, 3.2, 0, 1.35);
  ctx.bezierCurveTo(0.28, 3.2, 1.95, 3.3, 2.15, 1.45);
  ctx.stroke();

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

  if (isCeleb && typeof drawNoriSparkle === "function") {
    drawNoriSparkle(ctx, lx + 14, ly - 18, 3.2, 0.95);
  }
  ctx.restore();
}


function drawExactNoriDefaultFace(ctx, pal, faceDir = 0, blink = false, eyeOverride = null, forceWhiteRim = false) {
  ctx.fillStyle = pal.cheek;
  ctx.globalAlpha = 0.48;
  ctx.beginPath();
  ctx.ellipse(-8.4, 1.6, 2.0, 1.2, 0, 0, Math.PI * 2);
  ctx.ellipse(8.4, 1.6, 2.0, 1.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  if (blink) {
    ctx.strokeStyle = pal.mouthLine;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(-7.4, 0);
    ctx.lineTo(-4.2, 0);
    ctx.moveTo(4.2, 0);
    ctx.lineTo(7.4, 0);
    ctx.stroke();
  } else {
    const rX = 2.05;
    const rY = 2.3;
    [-5.8, 5.8].forEach((ex) => {
      const ey = -0.2;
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
      }
    });
  }

  ctx.strokeStyle = pal.mouthLine;
  ctx.lineWidth = 1.48;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(-2.1, 1.05);
  ctx.bezierCurveTo(-1.92, 3.0, -0.28, 2.9, 0, 0.95);
  ctx.bezierCurveTo(0.28, 2.9, 1.92, 3.0, 2.1, 1.05);
  ctx.stroke();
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
    drawNoriDarthVaderSuit(ctx, rx, ry, 0, outlineCol, clock, false);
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
  ctx.arc(-5.4, 0.5, 2.1, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(5.4, 0.5, 2.1, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  // Miệng w nhỏ
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-2.1, 1.0);
  ctx.quadraticCurveTo(-1.05, 3.0, 0, 1.4);
  ctx.quadraticCurveTo(1.05, 3.0, 2.1, 1.0);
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
    SFX.catPurr(0.7);
    clearInterval(purrTimer);
    purrTimer = setInterval(() => {
      if (isPetting) SFX.catPurr(0.65);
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
  c.strokeStyle = pal.mouthLine;
  c.lineWidth = 1.75;
  c.lineCap = "round";
  c.beginPath();
  c.arc(-5.6, 0.4, 2.2, 0.15 * Math.PI, 0.85 * Math.PI);
  c.stroke();
  c.beginPath();
  c.arc(5.6, 0.4, 2.2, 0.15 * Math.PI, 0.85 * Math.PI);
  c.stroke();
  c.fillStyle = pal.pink || "#FF8599";
  c.lineWidth = 1.25;
  c.beginPath();
  c.moveTo(-1.3, 1.75);
  c.quadraticCurveTo(0, 3.85, 1.3, 1.75);
  c.closePath();
  c.fill();
  c.stroke();
  c.lineWidth = 1.48;
  c.beginPath();
  c.moveTo(-2.1, 1.05);
  c.bezierCurveTo(-1.92, 2.95, -0.28, 2.85, 0, 0.95);
  c.bezierCurveTo(0.28, 2.85, 1.92, 2.95, 2.1, 1.05);
  c.stroke();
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

    // Đống vàng + Viên ngọc Arkenstone nhô khỏi nắp rương mở hé
    ctx.fillStyle = "#F0BC3A";
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(-4.2, -3.2, 2.5, 0, Math.PI * 2);
    ctx.arc(4.2, -3.1, 2.4, 0, Math.PI * 2);
    ctx.arc(0, -4.0, 2.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Viên ngọc trắng xanh Arkenstone giữa đống vàng
    ctx.fillStyle = "#E4F7FF";
    ctx.beginPath();
    ctx.moveTo(0, -7.2);
    ctx.lineTo(2.4, -4.4);
    ctx.lineTo(0, -2.0);
    ctx.lineTo(-2.4, -4.4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Thân rương gỗ nẹp đồng Erebor
    ctx.fillStyle = lp.chestWood;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.roundRect(-8.8, -2.8, 17.6, 7.6, 1.8);
    ctx.fill();
    ctx.stroke();

    // 2 đai nẹp vàng đồng & ổ khóa giữa rương
    ctx.fillStyle = lp.ring;
    ctx.fillRect(-6.0, -2.6, 2.0, 7.2);
    ctx.fillRect(4.0, -2.6, 2.0, 7.2);
    ctx.strokeStyle = outlineCol;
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

    // Lá Mallorn xanh gập gói hình thoi/chữ nhật mềm
    ctx.fillStyle = lp.leaf;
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

    // Dây lụa bạc buộc chéo gói bánh
    ctx.strokeStyle = lp.leafHi;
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
    // Tô Ramen Rou nóng hổi (ăn bồi bổ lúc 50%-99% hạn mức!)
    const cp = getChiikawaPropPalette();
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(effScale, effScale);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.fillStyle = cp.isDark ? "#5CB3F8" : "#E85B5B";
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.25;
    ctx.beginPath(); ctx.arc(0, -1.0, 6.8, 0, Math.PI); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#FCE39A";
    ctx.beginPath(); ctx.ellipse(0, -1.0, 6.8, 2.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "#8A5628";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-1, -1.5); ctx.lineTo(noodleDir * 6.5, -9.2 - slurpLift * 1.4);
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

    // Lá Mallorn mở xòe 2 cánh làm đĩa lót bánh
    ctx.fillStyle = lp.leaf;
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
        onTap: () => {
          budgetCat.wakeTimer = 8.5;
          budgetCat.bellyTimer = 0;
          budgetCat.hopTimer = 0.24;
          if (budgetCat.ratio < 0.5) {
            budgetCat.tapAction = "countMoney";
            budgetCat.tapDuration = 3.6;
            budgetCat.tapTimer = 3.6;
            if (typeof playPaperBrush === "function" && isCatSoundOn()) {
              playPaperBrush(1680, 0.055, 0.048, 0.14, 0x8811);
              playPaperBrush(1520, 0.055, 0.042, 0.34, 0x8812);
            }
            SFX.catCoin();
          } else if (budgetCat.ratio < 1.0) {
            budgetCat.tapAction = "eatNoodle";
            budgetCat.tapDuration = 4.2;
            budgetCat.tapTimer = 4.2;
            SFX.catMeow("sad");
            if (typeof playPaperBrush === "function" && isCatSoundOn()) {
              playPaperBrush(1280, 0.09, 0.042, 0.42, 0x8831);
              playPaperBrush(1120, 0.08, 0.036, 1.35, 0x8832);
            }
          } else {
            budgetCat.tapAction = "shakeWallet";
            budgetCat.tapDuration = 3.8;
            budgetCat.tapTimer = 3.8;
            SFX.catMeow("sad");
            if (typeof playPaperBrush === "function" && isCatSoundOn()) {
              playPaperBrush(880, 0.08, 0.05, 0.25, 0x8821);
              playPaperBrush(960, 0.08, 0.05, 0.48, 0x8822);
            }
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
          if (budgetCat.ratio < 0.5) SFX.catCoin();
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
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
        canvas.width = Math.round(cw * dpr);
        canvas.height = Math.round(ch * dpr);
      }
      const ctx = canvas.getContext("2d");
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cw, ch);

      const r = budgetCat.ratio;
      const budgetCkChar = r < 0.5 ? "usagi" : r < 1.0 ? "chiikawa" : "hachiware";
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

      const baseIdleX = r >= 1.0
        ? Math.max(44, cw - 28)
        : isPullMode
        ? Math.max(26, rawEdgeX - 19.6)
        : isPushMode
        ? Math.min(cw - 24, Math.max(26, rawEdgeX + 21.4))
        : Math.max(26, Math.min(cw - 26, rawEdgeX + (rawEdgeX > 12 ? 20 : 0)));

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

      const wakeHop = budgetCat.hopTimer > 0 ? Math.sin((budgetCat.hopTimer / 0.24) * Math.PI) * 2.4 : 0;
      const groundY = baseGroundY - wakeHop;
      const isNightSleep = typeof isLateNightHour === "function" && isLateNightHour() && budgetCat.wakeTimer <= 0;
      const { outlineCol: propInk } = getExactNoriPalette();

      const drawRichHappyFace = (c, pal) => {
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
        c.fillStyle = pal.cheek;
        c.globalAlpha = 0.62;
        c.beginPath();
        c.ellipse(-8.4, 1.7, 2.05, 1.2, 0, 0, Math.PI * 2);
        c.ellipse(8.4, 1.7, 2.05, 1.2, 0, 0, Math.PI * 2);
        c.fill();
        c.globalAlpha = 1;

        const rX = 2.0;
        const rY = 2.2;
        [-5.7, 5.7].forEach((ex) => {
          const ey = -0.15;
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

        c.strokeStyle = pal.mouthLine;
        c.lineWidth = 1.45;
        c.beginPath();
        c.moveTo(-2.7, 2.1);
        c.quadraticCurveTo(-1.35, 1.2, 0, 2.0);
        c.quadraticCurveTo(1.35, 2.8, 2.7, 1.9);
        c.stroke();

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
        c.fillStyle = pal.cheek;
        c.globalAlpha = 0.55;
        c.beginPath();
        c.ellipse(-8.4, 1.8, 2.0, 1.2, 0, 0, Math.PI * 2);
        c.ellipse(8.4, 1.8, 2.0, 1.2, 0, 0, Math.PI * 2);
        c.fill();
        c.globalAlpha = 1;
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
        c.strokeStyle = pal.mouthLine;
        c.lineWidth = 1.45;
        c.beginPath();
        c.moveTo(-3.2, 2.6);
        c.quadraticCurveTo(-1.6, 1.4, 0, 2.2);
        c.quadraticCurveTo(1.6, 1.4, 3.2, 2.6);
        c.stroke();
      };

      // Mặt gồng đẩy / kéo hạn mức (> < nhắm tít + má hồng + miệng mím ^ gắng sức + giọt mồ hôi, KHÔNG lông mày)
      const drawStrainEffortFace = (c, pal, sweatSide = -1) => {
        c.fillStyle = pal.cheek;
        c.globalAlpha = 0.78;
        c.beginPath();
        c.ellipse(-8.4, 1.65, 2.25, 1.25, 0, 0, Math.PI * 2);
        c.ellipse(8.4, 1.65, 2.25, 1.25, 0, 0, Math.PI * 2);
        c.fill();
        c.globalAlpha = 1;

        c.strokeStyle = pal.mouthLine;
        c.lineWidth = 1.75;
        c.beginPath();
        c.moveTo(-7.2, -1.6); c.lineTo(-4.3, -0.1); c.lineTo(-7.2, 1.4);
        c.moveTo(7.2, -1.6); c.lineTo(4.3, -0.1); c.lineTo(7.2, 1.4);
        c.stroke();

        c.lineWidth = 1.55;
        c.beginPath();
        c.moveTo(-2.7, 2.35);
        c.quadraticCurveTo(0, 0.45, 2.7, 2.35);
        c.stroke();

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
          x: petX,
          y: petY,
          faceDir: strainFaceDir * strainRem,
          squash: petSq,
          tilt: petTilt,
          earDroop: 0.22 * pm + strainEarVal * (1 - pm),
          skipHat: pm > 0.35,
          skipVisor: pm > 0.35,
          showShadow: false,
          extraPass: strainRem > 0.05 ? (mode, pal, outlineCol, rx, ry) => drawStrainPaws(mode, pal, outlineCol, rx, ry, strainRem) : null,
          faceDraw: pm > 0.25 ? drawPettingHappyFace : (c, pal) => (isStrainMode ? drawStrainEffortFace(c, pal, isPullMode ? -1 : 1) : drawFrugalFace(c, pal)),
        });
        if (r < 0.5) {
          if (isChiikawaSurface()) {
            drawCashBundleMini(ctx, Math.min(cw - 14, petX + 22), petY - 3.6, 0, propInk, 0.92, 1.0);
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
          const headY = baseGroundY - 3.8 * richPileMix - 23.8;
          const restX = Math.max(15, Math.min(cw - 15, cx + fallDir * 24));
          const restY = 42.6;
          const px = cx + (restX - cx) * propBesideMix;
          const py = headY + (restY - headY) * propBesideMix - arcLift - landingBounce;
          const pRot = fallDir * 0.22 * propBesideMix;
          drawCashBundleMini(ctx, px, py, pRot, propInk, 0.94, 1.0);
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

        const headX = cx;
        const headY = baseGroundY - 23.8;
        const handX = cx + 19;
        const handY = 39.2 - bob * 0.4;
        const arcLift = Math.sin(blend * Math.PI) * 7.5;
        const bx = headX + (handX - headX) * blend;
        const by = headY + (handY - headY) * blend - arcLift;
        const bRot = (-0.12 + flick * 0.14) * blend;
        drawCashBundleMini(ctx, bx, by, bRot, propInk, 1 - 0.1 * blend, 1);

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
              c.strokeStyle = pal.mouthLine;
              c.lineWidth = 1.45;
              c.beginPath();
              c.moveTo(-2.7, 2.55 + chY * 0.4);
              c.quadraticCurveTo(-1.35, 1.55 + chY, 0, 2.15 + chY);
              c.quadraticCurveTo(1.35, 1.55 + chY, 2.7, 2.55 + chY * 0.4);
              c.stroke();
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
              c.lineWidth = 1.45;
              c.beginPath();
              c.moveTo(-3.2, 2.7);
              c.quadraticCurveTo(-1.6, 1.4, 0, 2.2);
              c.quadraticCurveTo(1.6, 1.4, 3.2, 2.7);
              c.stroke();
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
        // DƯỚI 50% (TĨNH): Đứng chắc 4 chân bên trong khoang hạn mức, đội SẤP TIỀN xanh cột đai kem gọn gàng trên đầu!
        const catY = groundY;
        drawExactNoriBase(ctx, {
          chiikawaChar: budgetCkChar,
          x: cx,
          y: catY,
          faceDir: 0,
          earDroop: 0,
          showShadow: false,
          showSaber: true,
          saberSide: 1,
          faceDraw: drawRichHappyFace,
        });
        if (isChiikawaSurface()) {
          drawCashBundleMini(ctx, Math.min(cw - 14, cx + 22), catY - 3.6, 0, propInk, 0.92, 1);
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
        const billX = catX + Math.sin(pullTiltVal) * 21.5;
        const billY = catY - Math.cos(pullTiltVal) * 22.8 - pullSqVal * 12;
        drawThinCashMini(ctx, billX, billY, pullTiltVal * 0.92 + pullHeave * 0.05, propInk, 1.0, 1.0, budgetCat.clock * 5.2);
      } else if (isPushMode) {
        // 50%–~84%: Nori đứng ngay bên phải mép thanh hạn mức, tì cả 2 tay thẳng vào thành thanh đẩy ngược về bên trái, trên đầu vẫn đội tờ tiền mỏng!
        const catX = cx + pushShiftX;
        const catY = pushGroundY - wakeHop;
        drawStrainMarks(catX, catY, 1, pushPulse, 1.0);
        drawExactNoriBase(ctx, {
          chiikawaChar: budgetCkChar,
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
        const billX = catX + Math.sin(pushTiltVal) * 21.5;
        const billY = catY - Math.cos(pushTiltVal) * 22.8 - pushSqVal * 12;
        drawThinCashMini(ctx, billX, billY, pushTiltVal * 0.92 - pushPulse * 0.04, propInk, 1.0, 1.0, budgetCat.clock * 4.8);
      } else {
        // >= 100% (TĨNH): Đứng bên trong khoang hạn mức đỏ, đội ví da rỗng mắt rưng rưng
        drawExactNoriBase(ctx, {
          chiikawaChar: budgetCkChar,
          x: cx,
          y: groundY,
          earDroop: 0.45,
          showShadow: false,
          showSaber: true,
          saberSide: -1,
          faceDraw: drawTearyBrokeFace,
        });
        const wx = cx;
        const wy = groundY - 21.5;
        drawLeatherWalletMini(ctx, wx, wy, 0, propInk, 1.0, 1);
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
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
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
        ? Math.abs(Math.sin(hunterCat.timer * 10)) * 5.5
        : isTired
        ? -0.4 + yawnOpen * 0.8
        : Math.abs(Math.sin(tapCycle * 0.5)) * 0.6;

      drawExactNoriBase(ctx, {
        chiikawaChar: "hachiware",
        x: cx,
        y: groundY - hopY,
        faceDir: isPet || isCeleb ? 0 : 0.65,
        skipHat: isPet,
        skipVisor: isPet,
        showSaber: isCeleb,
        saberSide: -1,
        saberSwing: Math.sin(hunterCat.timer * 18) * 0.32,
        squash: isPet ? -0.1 + Math.sin(hunterCat.clock * 3.0) * 0.022 : isTired ? yawnOpen * 0.08 : 0,
        earDroop: isPet ? 0.22 : isTired ? 0.28 + yawnOpen * 0.22 : 0,
        tilt: isPet ? Math.sin(hunterCat.clock * 6.8) * 0.055 : isTired ? -0.05 * yawnOpen : 0,
        showShadow: false,
        extraPass: (mode, pal, outlineCol, rx, ry) => {
          const applyShape = () => {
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
            // Má hồng nhẹ cute
            c.fillStyle = pal.cheek;
            c.globalAlpha = 0.65;
            c.beginPath();
            c.ellipse(-8.4, 1.8, 2.0, 1.15, 0, 0, Math.PI * 2);
            c.ellipse(8.4, 1.8, 2.0, 1.15, 0, 0, Math.PI * 2);
            c.fill();
            c.globalAlpha = 1;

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

          c.fillStyle = pal.cheek;
          c.globalAlpha = 0.68;
          c.beginPath();
          c.ellipse(-8.4, 1.6, 2.0, 1.2, 0, 0, Math.PI * 2);
          c.ellipse(8.4, 1.6, 2.0, 1.2, 0, 0, Math.PI * 2);
          c.fill();
          c.globalAlpha = 1;

          if (isCeleb) {
            // Mắt cười tít ^ ^ ăn mừng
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
          } else {
            // Mắt tập trung sáng rực canh 0h
            drawExactNoriDefaultFace(c, pal, 0.75, false);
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
  setTimeout(() => SFX.catMeow("happy"), 120);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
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
        c.lineWidth = 1.55;
        c.beginPath();
        c.moveTo(-2.85, 0.8);
        c.quadraticCurveTo(-1.425, 2.8, 0, 1.1);
        c.quadraticCurveTo(1.425, 2.8, 2.85, 0.8);
        c.stroke();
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

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(220 * dpr);
  canvas.height = Math.round(54 * dpr);
  const ctx = canvas.getContext("2d");

  let x = 110;
  let dir = 1;
  let gait = 0;
  let clock = 0;
  let pauseT = 0;
  let isPetting = false;
  let lastTs = performance.now();

  bindUniversalCatPetting(canvas, {
    onTap: () => {
      pauseT = 1.6;
      SFX.catMeow("question");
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

    const lookDir = isPetting || pauseT > 0 ? 0 : dir * 0.85;
    const isBlink = (clock % 3.6) > 3.47;
    const bounce = moveMix ? Math.abs(Math.sin(gait)) * 1.8 : 0;
    if (isChiikawaSurface()) {
      drawAnokoSearchCharacter(ctx, { x, y: 48, dir, gait, moveMix, lookDir, clock, isPetting, isBlink });
    } else {
      drawExactNoriBase(ctx, {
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
      // Lọ ánh sáng Galadriel (Phial of Galadriel) phát hào quang sao Eärendil soi tìm sách thất lạc!
      const glow = 0.78 + 0.22 * Math.sin(clock * 6.0);
      const pg = ctx.createRadialGradient(0, 0, 1, 0, 0, 11.5);
      pg.addColorStop(0, `rgba(244, 252, 255, ${(0.88 * glow).toFixed(2)})`);
      pg.addColorStop(0.45, `rgba(148, 212, 255, ${(0.40 * glow).toFixed(2)})`);
      pg.addColorStop(1, "rgba(148, 212, 255, 0)");
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.arc(0, 0, 11.5, 0, Math.PI * 2);
      ctx.fill();

      // Thân lọ pha lê giọt nước + nút bạc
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

/* ===== memories-and-flip.js (Kỷ Niệm Tủ Sách & Lật Bìa 3D chống nháy) ===== */

/* ============================================================
   1. KỶ NIỆM TỦ SÁCH (MEMORY REEL STORY — KIỂU SPOTIFY WRAPPED / PHOTOS MEMORIES)
   ============================================================ */
function getRecapSeasonInfo() {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth() + 1;
  const d = now.getDate();
  const daysInMonth = new Date(y, m, 0).getDate();
  const isEndOfMonth = d >= daysInMonth - 4;
  const isEndOfYear = m === 12 && d >= 15;
  return {
    year: y,
    month: m,
    ymKey: `${y}-${String(m).padStart(2, "0")}`,
    yearKey: String(y),
    isEndOfMonth,
    isEndOfYear,
  };
}

function updateTimelapseBtnLabel() {
  const btn = document.getElementById("openTimelapseBtn");
  if (!btn) return;
  const info = getRecapSeasonInfo();
  if (info.isEndOfYear) {
    btn.textContent = `✦ Tổng kết năm ${info.year}`;
  } else if (info.isEndOfMonth) {
    btn.textContent = `✦ Tổng kết T${info.month}`;
  } else {
    btn.textContent = "✦ Kỷ niệm tủ";
  }
}

async function openTimelapseModal(initialMode = null) {
  if (!state.series.length) {
    showToast("Tủ sách chưa có bộ nào để xem kỷ niệm!");
    return;
  }
  const modalTok = claimModalOpenToken();

  // Nạp nhanh ảnh bìa & ảnh tiêu biểu từ IndexedDB trước khi dựng slide Kỷ niệm
  const memPreloadRefs = new Set();
  (state.series || []).forEach((s) => {
    if (s.cover) memPreloadRefs.add(s.cover);
    (s.sections || []).forEach((sec) => {
      if (sec.image) memPreloadRefs.add(sec.image);
      const vs = sec.volumes || [];
      if (vs[0]?.image) memPreloadRefs.add(vs[0].image);
      if (vs.length > 1 && vs[vs.length - 1]?.image) memPreloadRefs.add(vs[vs.length - 1].image);
      for (let i = 0; i < vs.length && memPreloadRefs.size < 160; i++) {
        if (vs[i].image && (!vs[i].isLegacy || isSpecialSection(sec))) {
          memPreloadRefs.add(vs[i].image);
        }
      }
    });
  });
  (state.giftGroups || []).forEach((g) => {
    if (g.cover) memPreloadRefs.add(g.cover);
    for (const it of g.gifts || []) {
      if (it.image && memPreloadRefs.size < 200) memPreloadRefs.add(it.image);
    }
  });
  await ensureImgKeysLoaded(memPreloadRefs);
  if (!isModalOpenTokenCurrent(modalTok)) return;

  const season = getRecapSeasonInfo();
  let activeMode = initialMode || (season.isEndOfYear ? "year" : season.isEndOfMonth ? "month" : "all");

  const fmtDateVN = (iso) => {
    if (!iso || !/^\d{4}-\d{2}-\d{2}/.test(iso)) return "—";
    const [y, m, d] = iso.slice(0, 10).split("-");
    return `${d}/${m}/${y}`;
  };

  const fmtMonthVN = (ym) => {
    const [y, m] = ym.split("-");
    return `Tháng ${Number(m)}/${y}`;
  };

  const formatVolNumsShort = (volsList) => {
    const nums = volsList
      .map((v) => Number(v.number))
      .filter((n) => Number.isFinite(n))
      .sort((a, b) => a - b);
    if (!nums.length) return `${volsList.length} cuốn`;
    if (nums.length === 1) return `Tập ${nums[0]}`;
    if (nums.length <= 4) return `Tập ${nums.join(", ")}`;
    return `Tập ${nums[0]}–${nums[nums.length - 1]}`;
  };

  // Tập/quà đánh dấu "Mua từ trước" (isLegacy) KHÔNG bao giờ bị tính vào Kỷ niệm Tháng / Năm / Hành trình!
  const isInMemoryTimeline = (v) => Boolean(v && !v.isLegacy);

  const allVols = [];
  const pubVols = {};
  const monthKeysSet = new Set([season.ymKey]);
  const yearKeysSet = new Set([season.yearKey]);
  let topSeries = null;
  let topSeriesCount = -1;
  let topSeriesSpent = 0;
  let totalSpentAll = 0;
  let totalCoverAll = 0;
  let saleCoverAll = 0;
  let salePaidAll = 0;

  state.series.forEach((s) => {
    const vols = getAllSeriesVolumes(s);
    const sSpent = vols.reduce((a, x) => a + (Number(x.paidPrice) || 0), 0);
    if (vols.length > topSeriesCount || (vols.length === topSeriesCount && sSpent > topSeriesSpent)) {
      topSeriesCount = vols.length;
      topSeries = s;
      topSeriesSpent = sSpent;
    }
    const pub = s.publisher || "Khác";
    pubVols[pub] = (pubVols[pub] || 0) + vols.length;
    (s.sections || []).forEach((sec) => {
      (sec.volumes || []).forEach((v) => {
        const vp = Number(v.paidPrice) || 0;
        const vc = Number(v.coverPrice) || 0;
        totalSpentAll += vp;
        totalCoverAll += vc;
        if (vc > 0 && vp > 0) {
          saleCoverAll += vc;
          salePaidAll += vp;
        }
        const dStr = v.date && /^\d{4}-\d{2}-\d{2}/.test(v.date) ? v.date.slice(0, 10) : (s.createdAt || todayISO());
        const inMem = isInMemoryTimeline(v);
        if (inMem && /^\d{4}-\d{2}/.test(dStr)) {
          monthKeysSet.add(dStr.slice(0, 7));
          yearKeysSet.add(dStr.slice(0, 4));
        }
        allVols.push({
          series: s,
          section: sec,
          vol: v,
          date: dStr,
          dateCustom: Boolean(v.dateCustom),
          memoryTag: (v.memoryTag || "").trim(),
          inMemory: inMem,
          isLegacy: Boolean(v.isLegacy),
          specialLbl: getSpecialBadgeLabel(sec, v),
        });
      });
    });
  });

  const allGifts = [];
  let totalGiftSpentAll = 0;
  let totalGiftOwnedQty = 0;
  let topGiftGroup = null;
  let topGiftGroupQty = 0;
  (state.giftGroups || []).forEach((g) => {
    const st = getGroupGiftStats(g);
    if (st.qty > topGiftGroupQty) {
      topGiftGroupQty = st.qty;
      topGiftGroup = g;
    }
    (g.gifts || []).forEach((it) => {
      const q = Math.max(1, Number(it.quantity) || 1);
      totalGiftSpentAll += Math.max(0, Number(it.price) || 0);
      if (it.status === "Đã có") totalGiftOwnedQty += q;
      const dStr = it.date && /^\d{4}-\d{2}-\d{2}/.test(it.date) ? it.date.slice(0, 10) : (g.createdAt || todayISO());
      const inMem = Boolean(!it.isLegacy);
      if (inMem && /^\d{4}-\d{2}/.test(dStr)) {
        monthKeysSet.add(dStr.slice(0, 7));
        yearKeysSet.add(dStr.slice(0, 4));
      }
      allGifts.push({ group: g, gift: it, date: dStr, inMemory: inMem, isLegacy: Boolean(it.isLegacy) });
    });
  });

  const availMonths = [...monthKeysSet].sort((a, b) => b.localeCompare(a));
  const availYears = [...yearKeysSet].sort((a, b) => b.localeCompare(a));
  let selectedMonth = availMonths[0] || season.ymKey;
  let selectedYear = availYears[0] || season.yearKey;

  // Gom các tập theo từng ngày mua thực tế (để tìm Đợt mua khủng nhất & dựng Dòng thời gian Hành trình)
  const groupHaulsByDate = (entriesList) => {
    const byDay = new Map();
    entriesList.forEach((x) => {
      if (!byDay.has(x.date)) {
        byDay.set(x.date, { date: x.date, items: [], spent: 0, cover: 0, tags: new Set(), seriesMap: new Map() });
      }
      const d = byDay.get(x.date);
      d.items.push(x);
      d.spent += Number(x.vol.paidPrice) || 0;
      d.cover += Number(x.vol.coverPrice) || 0;
      if (x.memoryTag) d.tags.add(x.memoryTag);
      const sid = x.series.id;
      if (!d.seriesMap.has(sid)) d.seriesMap.set(sid, { series: x.series, vols: [], spent: 0 });
      const sr = d.seriesMap.get(sid);
      sr.vols.push(x.vol);
      sr.spent += Number(x.vol.paidPrice) || 0;
    });
    return [...byDay.values()];
  };

  const getHaulCovers = (haul, maxCount = 3) => {
    const out = [];
    const seen = new Set();
    const ranked = [...haul.seriesMap.values()].sort((a, b) => b.vols.length - a.vols.length || b.spent - a.spent);
    ranked.forEach((r) => {
      const src = resolveImg(r.vols[0]?.image) || resolveImg(r.series.cover);
      if (src && !seen.has(src) && out.length < maxCount) {
        seen.add(src);
        out.push(src);
      }
    });
    if (out.length < maxCount) {
      haul.items.forEach((x) => {
        const src = resolveImg(x.vol.image) || resolveImg(x.series.cover);
        if (src && !seen.has(src) && out.length < maxCount) {
          seen.add(src);
          out.push(src);
        }
      });
    }
    return out;
  };

  const buildAllSlides = () => {
    const datedVols = allVols.filter((x) => x.inMemory);
    const hasDated = datedVols.length > 0;
    const sorted = [...datedVols].sort((a, b) => a.date.localeCompare(b.date));
    const firstEntry = sorted[0] || null;
    const latestEntry = sorted[sorted.length - 1] || null;

    const phys =
      typeof computePhysicalStats === "function"
        ? computePhysicalStats()
        : { totalVols: allVols.length, lengthText: "0 m", weightText: "0 kg", fullSeriesCount: 0, totalGiftQty: 0 };

    const sortedPubs = Object.entries(pubVols).sort((a, b) => b[1] - a[1]);
    const favPub = sortedPubs[0] ? sortedPubs[0][0] : "Khác";
    const favPubCnt = sortedPubs[0] ? sortedPubs[0][1] : 0;
    const favPubPct = allVols.length ? Math.round((favPubCnt / allVols.length) * 100) : 0;

    const recentCovers = state.series
      .filter((s) => resolveImg(s.cover))
      .slice(0, 3)
      .map((s) => ({ title: s.title, src: resolveImg(s.cover) }));

    const favPubCovers = state.series
      .filter((s) => s.publisher === favPub && resolveImg(s.cover))
      .slice(0, 3)
      .map((s) => ({ title: s.title, src: resolveImg(s.cover) }));

    const firstCover = firstEntry ? (resolveImg(firstEntry.vol?.image) || resolveImg(firstEntry.series?.cover)) : "";
    const topCover = resolveImg(topSeries?.cover);

    const startMs = firstEntry ? Date.parse(firstEntry.date) : NaN;
    const daysCollecting = Number.isFinite(startMs)
      ? Math.max(1, Math.floor((Date.now() - startMs) / 86400000) + 1)
      : 0;

    const slides = [
      // 1. Tổng quan toàn tủ
      {
        rgb: "214, 138, 72",
        eyebrow: "KỶ NIỆM TỦ SÁCH",
        title: `${phys.totalVols} cuốn truyện & sách đã về chung một nhà`,
        sub: hasDated
          ? `Hành trình ghi nhận từ ${fmtDateVN(firstEntry.date)} (${daysCollecting} ngày gắn bó) — đủ xếp dài ${phys.lengthText} và nặng ${phys.weightText} giấy.`
          : `Bộ sưu tập gồm ${state.series.length} đầu sách — đủ xếp dài ${phys.lengthText} và nặng ${phys.weightText} giấy.`,
        mediaHtml: recentCovers.length
          ? `<div class="mem-collage">${recentCovers
              .map((c) => `<div class="mem-collage-item"><img src="${esc(c.src)}" alt="" /></div>`)
              .join("")}</div>`
          : "",
        pills: [`${state.series.length} đầu sách`, `${phys.fullSeriesCount} bộ đã FULL`, `${phys.totalGiftQty} món quà`],
      },
    ];

    // 2. Cuốn đầu tiên mở màn hành trình (chỉ hiện nếu có cuốn không phải Mua từ trước)
    if (firstEntry) {
      slides.push({
        rgb: "110, 168, 218",
        eyebrow: "KHỞI ĐẦU HÀNH TRÌNH",
        title: firstEntry.series?.title || "Cuốn đầu tiên",
        sub: `Mốc đầu tiên ghi nhận ngày ${fmtDateVN(firstEntry.date)}${firstEntry.vol ? ` (${firstEntry.vol.title || `Tập ${firstEntry.vol.number}`})` : ""}${firstEntry.memoryTag ? ` · "${firstEntry.memoryTag}"` : ""}. Mọi tủ sách lớn đều bắt đầu từ cuốn đầu tiên này.`,
        mediaHtml: firstCover
          ? `<div class="mem-polaroid"><img src="${esc(firstCover)}" alt="" /><div class="mem-polaroid-cap mono">${esc(fmtDateVN(firstEntry.date))}</div></div>`
          : "",
        pills: [fmtDateVN(firstEntry.date), firstEntry.series?.publisher || "Tủ Sách", firstEntry.series?.category || getBookCategories()[0]],
      });
    }

    // 3. Đợt rước khủng nhất trong 1 ngày (chỉ tính các cuốn có ngày mua thực, không tính Mua từ trước)
    const allHauls = hasDated ? groupHaulsByDate(datedVols).sort((a, b) => b.items.length - a.items.length || b.spent - a.spent) : [];
    const bigHaul = allHauls[0];
    if (bigHaul && bigHaul.items.length >= 2) {
      const hSeries = [...bigHaul.seriesMap.values()].sort((a, b) => b.vols.length - a.vols.length);
      const hCovers = getHaulCovers(bigHaul, 3);
      const tagStr = [...bigHaul.tags][0] || "";
      const mainLine =
        hSeries.length === 1
          ? `Rước liền ${bigHaul.items.length} tập ${hSeries[0].series.title} (${formatVolNumsShort(hSeries[0].vols)})`
          : `Đợt rước ${bigHaul.items.length} cuốn từ ${hSeries.length} đầu sách`;
      slides.push({
        rgb: "226, 130, 88",
        eyebrow: tagStr ? `KỶ LỤC 1 NGÀY · ${tagStr.toUpperCase()}` : "NGÀY RƯỚC KHỦNG NHẤT",
        title: `${fmtDateVN(bigHaul.date)} — ${bigHaul.items.length} cuốn về tủ`,
        sub: `${mainLine} · Tổng thực chi ${fmtMoney(bigHaul.spent)}${hSeries.length > 1 ? ` (dẫn đầu là ${hSeries[0].series.title} +${hSeries[0].vols.length})` : ""}.`,
        mediaHtml:
          hCovers.length >= 2
            ? `<div class="mem-collage">${hCovers.map((u) => `<div class="mem-collage-item"><img src="${esc(u)}" alt="" /></div>`).join("")}</div>`
            : hCovers.length === 1
            ? `<div class="mem-polaroid" style="transform:rotate(-2deg);"><img src="${esc(hCovers[0])}" alt="" /><div class="mem-polaroid-cap mono">+${bigHaul.items.length} cuốn</div></div>`
            : "",
        pills: [fmtDateVN(bigHaul.date), `+${bigHaul.items.length} cuốn`, fmtMoney(bigHaul.spent)],
      });
    }

    // 4. Bộ tâm huyết nhất
    slides.push({
      rgb: "224, 112, 92",
      eyebrow: "BỘ TÂM HUYẾT NHẤT",
      title: topSeries?.title || "Bộ nhiều tập nhất",
      sub: `Bạn đã gắn bó tới ${topSeriesCount} tập cho bộ này (${fmtMoney(topSeriesSpent)}) — chiếm vị trí trang trọng nhất trên kệ.`,
      mediaHtml: topCover
        ? `<div class="mem-polaroid" style="transform:rotate(2.2deg);"><img src="${esc(topCover)}" alt="" /><div class="mem-polaroid-cap mono">${topSeriesCount} tập</div></div>`
        : "",
      pills: [`${topSeriesCount} tập`, fmtMoney(topSeriesSpent), topSeries?.publisher || ""].filter(Boolean),
    });

    // 5. Danh sách bộ đã FULL
    const fullSeriesList = state.series.filter((s) => isSeriesFull(s));
    if (fullSeriesList.length) {
      const fullCovers = fullSeriesList.map((s) => resolveImg(s.cover)).filter(Boolean).slice(0, 3);
      const fullPct = Math.round((fullSeriesList.length / Math.max(1, state.series.length)) * 100);
      slides.push({
        rgb: "95, 179, 156",
        eyebrow: "THÀNH TỰU LẤP ĐẦY KỆ",
        title: `${fullSeriesList.length} bộ đã sưu tầm FULL trọn vẹn`,
        sub: `Chiếm ${fullPct}% tổng số đầu sách trong tủ — cảm giác gáy xếp đủ không thiếu tập nào luôn là đỉnh cao nhất!`,
        mediaHtml: fullCovers.length
          ? `<div class="mem-collage">${fullCovers.map((u) => `<div class="mem-collage-item"><img src="${esc(u)}" alt="" /></div>`).join("")}</div>`
          : "",
        pills: fullSeriesList.slice(0, 3).map((s) => `✓ ${s.title.slice(0, 18)}`),
      });
    }

    // 6. Kho báu Bản Đặc Biệt / Limited / Boxset
    const specialVols = allVols.filter((x) => Boolean(x.specialLbl));
    if (specialVols.length) {
      const spSpent = specialVols.reduce((a, x) => a + (Number(x.vol.paidPrice) || 0), 0);
      const spCovers = [];
      const seenSp = new Set();
      specialVols.forEach((x) => {
        const src = resolveImg(x.vol.image) || resolveImg(x.section.image) || resolveImg(x.series.cover);
        if (src && !seenSp.has(src) && spCovers.length < 3) {
          seenSp.add(src);
          spCovers.push(src);
        }
      });
      const boxCnt = specialVols.filter((x) => x.specialLbl === "BOXSET").length;
      const limCnt = specialVols.length - boxCnt;
      slides.push({
        rgb: "218, 178, 86",
        eyebrow: "KHO BÁU BẢN ĐẶC BIỆT",
        title: `${specialVols.length} cuốn Limited & Boxset sáng giá`,
        sub: `Những ấn bản hiếm và hộp cứng giá trị nhất tủ sách với tổng đầu tư ${fmtMoney(spSpent)}.`,
        mediaHtml:
          spCovers.length >= 2
            ? `<div class="mem-collage">${spCovers.map((u) => `<div class="mem-collage-item"><img src="${esc(u)}" alt="" /></div>`).join("")}</div>`
            : spCovers.length === 1
            ? `<div class="mem-polaroid" style="transform:rotate(1.8deg);"><img src="${esc(spCovers[0])}" alt="" /><div class="mem-polaroid-cap mono">LIMITED</div></div>`
            : "",
        pills: [
          limCnt ? `${limCnt} bản Limited` : "",
          boxCnt ? `${boxCnt} cuốn Boxset` : "",
          fmtMoney(spSpent),
        ].filter(Boolean),
      });
    }

    // 7. Bậc thầy săn Sale (khớp 100% logic Tab Chi tiêu: chỉ tính tập có đủ cả giá bìa & thực chi > 0)
    const totalSavedAll = saleCoverAll - salePaidAll;
    if (saleCoverAll > 0 && totalSavedAll > 0) {
      const avgDisc = ((totalSavedAll / saleCoverAll) * 100).toFixed(1).replace(/\.0$/, "");
      const avgVolPrice = allVols.length ? Math.max(15000, Math.round(totalSpentAll / allVols.length)) : 30000;
      const freeEq = Math.max(1, Math.round(totalSavedAll / avgVolPrice));
      slides.push({
        rgb: "82, 176, 134",
        eyebrow: "BẬC THẦY SĂN SALE",
        title: `Tiết kiệm tới ${fmtMoney(totalSavedAll)} so với giá bìa`,
        sub: `Mức chiết khấu trung bình toàn tủ đạt ${avgDisc}% — số tiền lời đủ rước miễn phí thêm khoảng ${freeEq} cuốn truyện mới!`,
        mediaHtml: "",
        pills: [`-${avgDisc}% trung bình`, `Lời ${fmtMoney(totalSavedAll)}`, `≈ ${freeEq} cuốn free`],
      });
    }

    // 8. Nhà xuất bản ruột
    slides.push({
      rgb: "95, 179, 156",
      eyebrow: "NHÀ XUẤT BẢN RUỘT",
      title: `Tín đồ ${favPub}`,
      sub: `${favPub} chiếm ${favPubPct}% toàn bộ tủ sách của bạn với ${favPubCnt} tập đã sưu tầm.`,
      mediaHtml: favPubCovers.length
        ? `<div class="mem-collage">${favPubCovers
            .map((c) => `<div class="mem-collage-item"><img src="${esc(c.src)}" alt="" /></div>`)
            .join("")}</div>`
        : "",
      pills: sortedPubs.slice(0, 3).map(([p, c]) => `${p}: ${c} tập`),
    });

    // 9. Góc Quà tặng & Đồ sưu tầm (nếu có)
    if (phys.totalGiftQty > 0) {
      const giftCovers = [];
      const seenG = new Set();
      allGifts.forEach((x) => {
        const src = resolveImg(x.gift.image) || resolveImg(x.group.cover);
        if (src && !seenG.has(src) && giftCovers.length < 3) {
          seenG.add(src);
          giftCovers.push(src);
        }
      });
      slides.push({
        rgb: "184, 134, 214",
        eyebrow: "TỦ KÍNH QUÀ & MERCH",
        title: `${phys.totalGiftQty} món quà & đồ sưu tầm đồng hành`,
        sub: `Gồm ${totalGiftOwnedQty} món đã trưng bày${topGiftGroup ? ` · Bộ nhiều quà nhất là ${topGiftGroup.title} (${topGiftGroupQty} món)` : ""}${totalGiftSpentAll > 0 ? ` · Chi riêng cho quà ${fmtMoney(totalGiftSpentAll)}` : ""}.`,
        mediaHtml:
          giftCovers.length >= 2
            ? `<div class="mem-collage">${giftCovers.map((u) => `<div class="mem-collage-item"><img src="${esc(u)}" alt="" /></div>`).join("")}</div>`
            : giftCovers.length === 1
            ? `<div class="mem-polaroid" style="transform:rotate(-2deg);"><img src="${esc(giftCovers[0])}" alt="" /><div class="mem-polaroid-cap mono">${phys.totalGiftQty} món</div></div>`
            : "",
        pills: [`${phys.totalGiftQty} món quà`, `${totalGiftOwnedQty} đã có`, `${(state.giftGroups || []).length} bộ có quà`],
      });
    }

    // 10. Chốt sổ & Tiếp tục viết tiếp
    const activeDaysCount = new Set(datedVols.map((x) => x.date)).size;
    const latestCover = latestEntry
      ? (resolveImg(latestEntry.vol?.image) || resolveImg(latestEntry.series?.cover))
      : (recentCovers[0]?.src || "");
    slides.push({
      rgb: "212, 170, 98",
      eyebrow: "TIẾP TỤC VIẾT TIẾP",
      title: latestEntry ? `Mới nhất: ${latestEntry.series?.title || "Tủ Sách"}` : `Tổng giá trị ${fmtMoney(totalSpentAll + totalGiftSpentAll)}`,
      sub: latestEntry
        ? `Ghi nhận gần nhất ngày ${fmtDateVN(latestEntry.date)} qua ${activeDaysCount} ngày đi săn · Tổng giá trị sưu tầm ${fmtMoney(totalSpentAll + totalGiftSpentAll)}.`
        : `Tủ hiện có ${phys.totalVols} cuốn và ${phys.totalGiftQty} món quà. Những cuốn mua mới sắp tới sẽ tự động lên dòng thời gian kỷ niệm!`,
      mediaHtml: latestCover
        ? `<div class="mem-polaroid"><img src="${esc(latestCover)}" alt="" /><div class="mem-polaroid-cap mono">${esc(latestEntry ? fmtDateVN(latestEntry.date) : `${phys.totalVols} cuốn`)}</div></div>`
        : "",
      pills: latestEntry
        ? [fmtMoney(totalSpentAll + totalGiftSpentAll), `${phys.lengthText} kệ`, `${activeDaysCount} mốc ngày`]
        : [fmtMoney(totalSpentAll + totalGiftSpentAll), `${phys.lengthText} kệ`, `${state.series.length} bộ`],
    });

    return slides;
  };

  // CHẾ ĐỘ MỚI: HÀNH TRÌNH THEO DÒNG THỜI GIAN NGÀY MUA THỰC TẾ!
  const buildTimelineSlides = () => {
    const datedVols = allVols.filter((x) => x.inMemory);
    if (!datedVols.length) {
      return [
        {
          rgb: "110, 168, 218",
          eyebrow: "HÀNH TRÌNH THEO NGÀY MUA",
          title: "Chưa có mốc ngày mua nào được ghi nhận",
          sub: "Vào bất kỳ bộ truyện nào → bấm nút 'Ngày mua' (để nhập ngày cho từng quyển hoặc cả lô) là dòng thời gian kỷ niệm sẽ tự lên hình ngay!",
          mediaHtml: "",
          pills: ["Chỉnh ngày mua từng quyển", "Hoặc chỉnh cả lô"],
        },
      ];
    }

    const hauls = groupHaulsByDate(datedVols).sort((a, b) => a.date.localeCompare(b.date));
    let selectedHauls = hauls;
    if (hauls.length > 10) {
      // Giữ mốc đầu, mốc cuối, các mốc có nhãn kỷ niệm và các đợt mua lớn nhất (tối đa 10 mốc)
      const mustKeep = new Set([hauls[0].date, hauls[hauls.length - 1].date]);
      hauls.forEach((h) => { if (h.tags.size > 0 && mustKeep.size < 8) mustKeep.add(h.date); });
      const bySize = [...hauls].sort((a, b) => b.items.length - a.items.length || b.spent - a.spent);
      for (const h of bySize) {
        if (mustKeep.size >= 10) break;
        mustKeep.add(h.date);
      }
      selectedHauls = hauls.filter((h) => mustKeep.has(h.date));
    }

    const palette = [
      "214, 138, 72",
      "110, 168, 218",
      "224, 112, 92",
      "95, 179, 156",
      "212, 170, 98",
      "184, 134, 214",
    ];

    const slides = selectedHauls.map((h, idx) => {
      const sArr = [...h.seriesMap.values()].sort((a, b) => b.vols.length - a.vols.length || b.spent - a.spent);
      const covers = getHaulCovers(h, 3);
      const tagStr = [...h.tags][0] || "";
      const savedDay = Math.max(0, h.cover - h.spent);
      const isSingleSeries = sArr.length === 1;
      const titleTxt = isSingleSeries
        ? `${sArr[0].series.title} (${formatVolNumsShort(sArr[0].vols)})`
        : `Rước ${h.items.length} cuốn từ ${sArr.length} bộ`;
      const descParts = sArr.slice(0, 3).map((r) => `${r.series.title} (${formatVolNumsShort(r.vols)})`);
      if (sArr.length > 3) descParts.push(`+${sArr.length - 3} bộ khác`);

      return {
        rgb: palette[idx % palette.length],
        eyebrow: tagStr
          ? `MỐC #${idx + 1} · ${fmtDateVN(h.date)} · ${tagStr.toUpperCase()}`
          : `MỐC #${idx + 1} · ${fmtDateVN(h.date)}`,
        title: titleTxt,
        sub: `${isSingleSeries ? `Đợt rước ${h.items.length} cuốn` : descParts.join(" · ")} · Thực chi ${fmtMoney(h.spent)}${savedDay > 0 ? ` (lời ${fmtMoney(savedDay)} so với giá bìa)` : ""}.`,
        mediaHtml:
          covers.length >= 2
            ? `<div class="mem-collage">${covers.map((u) => `<div class="mem-collage-item"><img src="${esc(u)}" alt="" /></div>`).join("")}</div>`
            : covers.length === 1
            ? `<div class="mem-polaroid" style="transform:rotate(${idx % 2 === 0 ? "-2.2" : "2.2"}deg);"><img src="${esc(covers[0])}" alt="" /><div class="mem-polaroid-cap mono">${esc(fmtDateVN(h.date))}</div></div>`
            : "",
        pills: [
          fmtDateVN(h.date),
          `+${h.items.length} tập`,
          fmtMoney(h.spent),
          isSingleSeries ? sArr[0].series.publisher || "" : `${sArr.length} bộ`,
        ].filter(Boolean),
      };
    });

    return slides;
  };

  const buildMonthSlides = (ym) => {
    const label = fmtMonthVN(ym);
    const mVols = allVols.filter((x) => x.inMemory && x.date.startsWith(ym));
    const mGifts = allGifts.filter((x) => x.inMemory && x.date.startsWith(ym));
    const giftQty = mGifts.reduce((a, x) => a + Math.max(1, Number(x.gift.quantity) || 1), 0);
    const giftSpent = mGifts.reduce((a, x) => a + (Number(x.gift.price) || 0), 0);

    if (!mVols.length && !mGifts.length) {
      return [
        {
          rgb: "110, 168, 218",
          eyebrow: `TỔNG KẾT ${label.toUpperCase()}`,
          title: `Chưa ghi nhận cuốn mới trong ${label}`,
          sub: "Tháng này chưa có cuốn nào mang ngày mua thuộc tháng này. Bấm 'Ngày mua' trong bộ truyện để đồng bộ các tập bạn mua trong tháng này nhé!",
          mediaHtml: "",
          pills: ["0 tập", "0đ thực chi"],
        },
      ];
    }

    const volSpent = mVols.reduce((a, x) => a + (Number(x.vol.paidPrice) || 0), 0);
    const mSaleCover = mVols.reduce((a, x) => a + ((Number(x.vol.coverPrice) > 0 && Number(x.vol.paidPrice) > 0) ? Number(x.vol.coverPrice) : 0), 0);
    const mSalePaid = mVols.reduce((a, x) => a + ((Number(x.vol.coverPrice) > 0 && Number(x.vol.paidPrice) > 0) ? Number(x.vol.paidPrice) : 0), 0);
    const saved = Math.max(0, mSaleCover - mSalePaid);
    const totalMonthSpent = volSpent + giftSpent;

    const bySeries = new Map();
    mVols.forEach((x) => {
      const sid = x.series.id;
      if (!bySeries.has(sid)) bySeries.set(sid, { series: x.series, vols: [], spent: 0 });
      const rec = bySeries.get(sid);
      rec.vols.push(x.vol);
      rec.spent += Number(x.vol.paidPrice) || 0;
    });
    const rankedSeries = [...bySeries.values()].sort((a, b) => b.vols.length - a.vols.length || b.spent - a.spent);
    const topM = rankedSeries[0] || null;

    const covers = [];
    const seenImg = new Set();
    mVols.forEach((x) => {
      const src = resolveImg(x.vol.image) || resolveImg(x.series.cover);
      if (src && !seenImg.has(src) && covers.length < 3) {
        seenImg.add(src);
        covers.push(src);
      }
    });

    const mGiftCovers = [];
    if (!covers.length && mGifts.length) {
      mGifts.forEach((x) => {
        const src = resolveImg(x.gift.image) || resolveImg(x.group.cover);
        if (src && !seenImg.has(src) && mGiftCovers.length < 3) {
          seenImg.add(src);
          mGiftCovers.push(src);
        }
      });
    }
    const mHeroCovers = covers.length ? covers : mGiftCovers;
    const slides = [
      {
        rgb: "214, 138, 72",
        eyebrow: `TỔNG KẾT CUỐI ${label.toUpperCase()}`,
        title: mVols.length
          ? `Rước thêm ${mVols.length} tập trong ${label}`
          : `Rước thêm ${giftQty} món quà trong ${label}`,
        sub: mVols.length
          ? `Bổ sung cho ${rankedSeries.length} đầu truyện/sách${giftQty ? ` và ${giftQty} món quà` : ""}. Tổng thực chi ${fmtMoney(totalMonthSpent)}${saved > 0 ? ` — tiết kiệm được ${fmtMoney(saved)} so với giá bìa!` : "."}`
          : `Bổ sung ${giftQty} món quà & đồ sưu tầm trong ${label}. Tổng thực chi ${fmtMoney(totalMonthSpent)}.`,
        mediaHtml: mHeroCovers.length
          ? `<div class="mem-collage">${mHeroCovers
              .map((src) => `<div class="mem-collage-item"><img src="${esc(src)}" alt="" /></div>`)
              .join("")}</div>`
          : "",
        pills: (mVols.length
          ? [`+${mVols.length} tập`, `${rankedSeries.length} bộ`, fmtMoney(totalMonthSpent)]
          : [`+${giftQty} món quà`, fmtMoney(totalMonthSpent)]).filter(Boolean),
      },
    ];

    if (topM) {
      const topImg = resolveImg(topM.vols[0]?.image) || resolveImg(topM.series.cover);
      const numDesc = formatVolNumsShort(topM.vols);
      slides.push({
        rgb: "224, 112, 92",
        eyebrow: `NGÔI SAO ${label.toUpperCase()}`,
        title: topM.series.title,
        sub: `Bộ bạn rước nhiều nhất tháng này với ${topM.vols.length} tập (${numDesc}) · Tổng chi ${fmtMoney(topM.spent)}.`,
        mediaHtml: topImg
          ? `<div class="mem-polaroid" style="transform:rotate(2deg);"><img src="${esc(topImg)}" alt="" /><div class="mem-polaroid-cap mono">+${topM.vols.length} tập</div></div>`
          : "",
        pills: [`${topM.vols.length} tập`, fmtMoney(topM.spent), topM.series.publisher || ""].filter(Boolean),
      });
    }

    // Đợt rước lớn nhất trong tháng
    const mHauls = groupHaulsByDate(mVols).sort((a, b) => b.items.length - a.items.length || b.spent - a.spent);
    if (mHauls.length && mHauls[0].items.length >= 2) {
      const mh = mHauls[0];
      const mhCovers = getHaulCovers(mh, 3);
      const tagStr = [...mh.tags][0] || "";
      slides.push({
        rgb: "218, 162, 84",
        eyebrow: tagStr ? `ĐỢT MUA ĐÁNG NHỚ · ${tagStr.toUpperCase()}` : `NGÀY BÙNG NỔ ${label.toUpperCase()}`,
        title: `${fmtDateVN(mh.date)} — rước liền ${mh.items.length} cuốn`,
        sub: `Ngày bạn mua nhiều nhất trong ${label} với tổng chi ${fmtMoney(mh.spent)} (${mh.seriesMap.size} đầu sách).`,
        mediaHtml:
          mhCovers.length >= 2
            ? `<div class="mem-collage">${mhCovers.map((u) => `<div class="mem-collage-item"><img src="${esc(u)}" alt="" /></div>`).join("")}</div>`
            : mhCovers.length === 1
            ? `<div class="mem-polaroid" style="transform:rotate(-2deg);"><img src="${esc(mhCovers[0])}" alt="" /><div class="mem-polaroid-cap mono">${esc(fmtDateVN(mh.date))}</div></div>`
            : "",
        pills: [fmtDateVN(mh.date), `+${mh.items.length} tập`, fmtMoney(mh.spent)],
      });
    }

    // Bản đặc biệt / Quà mới tháng này (nếu có)
    const mSpecials = mVols.filter((x) => Boolean(x.specialLbl));
    if (mSpecials.length || giftQty > 0) {
      slides.push({
        rgb: "184, 134, 214",
        eyebrow: `ĐIỂM NHẤN ${label.toUpperCase()}`,
        title: mSpecials.length ? `Săn được ${mSpecials.length} bản Đặc biệt / Boxset` : `Thêm ${giftQty} món quà & đồ sưu tầm`,
        sub: `${mSpecials.length ? `Gồm ${mSpecials.slice(0, 2).map((x) => `${x.series.title} T.${x.vol.number}`).join(", ")}. ` : ""}${giftQty ? `Kèm ${giftQty} món quà mới về tủ trong ${label}.` : ""}`,
        mediaHtml: "",
        pills: [
          mSpecials.length ? `${mSpecials.length} bản ĐB` : "",
          giftQty ? `+${giftQty} món quà` : "",
          saved > 0 ? `Lời ${fmtMoney(saved)}` : "",
        ].filter(Boolean),
      });
    }

    const summaryLines = rankedSeries
      .slice(0, 6)
      .map((r) => `${r.series.title} (+${r.vols.length})`);
    if (rankedSeries.length > 6) summaryLines.push(`+${rankedSeries.length - 6} bộ khác`);

    slides.push({
      rgb: "95, 179, 156",
      eyebrow: `DANH SÁCH ${label.toUpperCase()}`,
      title: `Chốt sổ ${label}`,
      sub: `Trung bình ${mVols.length ? fmtMoney(Math.round(volSpent / mVols.length)) : "0đ"}/tập${saved > 0 ? ` · Săn sale lời ${fmtMoney(saved)}` : ""}${giftQty ? ` · Kèm ${giftQty} quà` : ""}.`,
      mediaHtml: "",
      pills: summaryLines,
    });

    return slides;
  };

  const buildYearSlides = (yr) => {
    const yVols = allVols.filter((x) => x.inMemory && x.date.startsWith(yr));
    const yGifts = allGifts.filter((x) => x.inMemory && x.date.startsWith(yr));
    const giftQty = yGifts.reduce((a, x) => a + Math.max(1, Number(x.gift.quantity) || 1), 0);
    const giftSpent = yGifts.reduce((a, x) => a + (Number(x.gift.price) || 0), 0);

    if (!yVols.length && !yGifts.length) {
      return [
        {
          rgb: "110, 168, 218",
          eyebrow: `TỔNG KẾT NĂM ${yr}`,
          title: `Chưa có dữ liệu mua mới trong năm ${yr}`,
          sub: "Hãy chỉnh 'Ngày mua' trong các bộ truyện/sách thuộc năm này để tự động đồng bộ vào tổng kết năm nhé!",
          mediaHtml: "",
          pills: ["0 tập", "0đ thực chi"],
        },
      ];
    }

    const volSpent = yVols.reduce((a, x) => a + (Number(x.vol.paidPrice) || 0), 0);
    const ySaleCover = yVols.reduce((a, x) => a + ((Number(x.vol.coverPrice) > 0 && Number(x.vol.paidPrice) > 0) ? Number(x.vol.coverPrice) : 0), 0);
    const ySalePaid = yVols.reduce((a, x) => a + ((Number(x.vol.coverPrice) > 0 && Number(x.vol.paidPrice) > 0) ? Number(x.vol.paidPrice) : 0), 0);
    const saved = Math.max(0, ySaleCover - ySalePaid);
    const totalYearSpent = volSpent + giftSpent;
    const addedMeters = ((yVols.length * 1.5) / 100).toFixed(2).replace(".", ",");

    const bySeries = new Map();
    const byMonth = new Map();
    const byPub = {};
    yVols.forEach((x) => {
      const sid = x.series.id;
      if (!bySeries.has(sid)) bySeries.set(sid, { series: x.series, vols: [], spent: 0 });
      const rec = bySeries.get(sid);
      rec.vols.push(x.vol);
      rec.spent += Number(x.vol.paidPrice) || 0;

      const mk = x.date.slice(0, 7);
      if (!byMonth.has(mk)) byMonth.set(mk, { count: 0, spent: 0 });
      const mr = byMonth.get(mk);
      mr.count += 1;
      mr.spent += Number(x.vol.paidPrice) || 0;

      const pub = x.series.publisher || "Khác";
      byPub[pub] = (byPub[pub] || 0) + 1;
    });

    const rankedSeries = [...bySeries.values()].sort((a, b) => b.vols.length - a.vols.length || b.spent - a.spent);
    const rankedMonths = [...byMonth.entries()].sort((a, b) => b[1].count - a[1].count || b[1].spent - a[1].spent);
    const topMonthEntry = rankedMonths[0];
    const topPubEntry = Object.entries(byPub).sort((a, b) => b[1] - a[1])[0];

    const topCovers = rankedSeries
      .map((r) => resolveImg(r.series.cover) || resolveImg(r.vols[0]?.image))
      .filter(Boolean)
      .slice(0, 3);

    const ySorted = [...yVols].sort((a, b) => a.date.localeCompare(b.date));
    const firstY = ySorted[0];
    const lastY = ySorted[ySorted.length - 1];

    const yHeroCovers = topCovers.length
      ? topCovers
      : yGifts.map((x) => resolveImg(x.gift.image) || resolveImg(x.group.cover)).filter(Boolean).slice(0, 3);
    const slides = [
      {
        rgb: "212, 170, 98",
        eyebrow: `TỔNG KẾT CUỐI NĂM ${yr}`,
        title: yVols.length
          ? `${yVols.length} tập truyện & sách đã về tủ năm ${yr}`
          : `${giftQty} món quà & đồ sưu tầm về tủ năm ${yr}`,
        sub: yVols.length
          ? `Gồm ${rankedSeries.length} đầu sách${giftQty ? ` và ${giftQty} món quà` : ""} — nối dài thêm ~${addedMeters} m kệ với tổng thực chi ${fmtMoney(totalYearSpent)}.`
          : `Bổ sung ${giftQty} món quà & đồ sưu tầm trong năm ${yr} với tổng thực chi ${fmtMoney(totalYearSpent)}.`,
        mediaHtml: yHeroCovers.length
          ? `<div class="mem-collage">${yHeroCovers
              .map((src) => `<div class="mem-collage-item"><img src="${esc(src)}" alt="" /></div>`)
              .join("")}</div>`
          : "",
        pills: (yVols.length
          ? [`+${yVols.length} tập`, `${rankedSeries.length} bộ`, fmtMoney(totalYearSpent)]
          : [`+${giftQty} món quà`, fmtMoney(totalYearSpent)]).filter(Boolean),
      },
    ];

    if (firstY && lastY && firstY !== lastY) {
      const fImg = resolveImg(firstY.vol.image) || resolveImg(firstY.series.cover);
      slides.push({
        rgb: "110, 168, 218",
        eyebrow: `MỞ BÁT & CHỐT SỔ NĂM ${yr}`,
        title: `Từ ${fmtDateVN(firstY.date)} đến ${fmtDateVN(lastY.date)}`,
        sub: `Cuốn mở bát năm ${yr}: ${firstY.series.title} (Tập ${firstY.vol.number}). Cuốn chốt hạ năm: ${lastY.series.title} (Tập ${lastY.vol.number}).`,
        mediaHtml: fImg
          ? `<div class="mem-polaroid" style="transform:rotate(-2deg);"><img src="${esc(fImg)}" alt="" /><div class="mem-polaroid-cap mono">${esc(fmtDateVN(firstY.date))}</div></div>`
          : "",
        pills: [`Mở bát: ${firstY.series.title.slice(0, 14)}`, `Chốt năm: ${lastY.series.title.slice(0, 14)}`],
      });
    }

    if (rankedSeries.length) {
      const top1 = rankedSeries[0];
      const top1Img = resolveImg(top1.series.cover) || resolveImg(top1.vols[0]?.image);
      slides.push({
        rgb: "224, 112, 92",
        eyebrow: `TOP BỘ CỦA NĂM ${yr}`,
        title: top1.series.title,
        sub: `Dẫn đầu năm ${yr} với ${top1.vols.length} tập mới (${fmtMoney(top1.spent)})${
          rankedSeries.length > 1
            ? `. Theo sau là ${rankedSeries
                .slice(1, 3)
                .map((r) => `${r.series.title} (${r.vols.length})`)
                .join(" & ")}.`
            : "."
        }`,
        mediaHtml: top1Img
          ? `<div class="mem-polaroid" style="transform:rotate(2deg);"><img src="${esc(top1Img)}" alt="" /><div class="mem-polaroid-cap mono">${top1.vols.length} tập</div></div>`
          : "",
        pills: rankedSeries.slice(0, 3).map((r, i) => `#${i + 1} ${r.series.title.slice(0, 16)} (${r.vols.length})`),
      });
    }

    // Ngày rước khủng nhất năm
    const yHauls = groupHaulsByDate(yVols).sort((a, b) => b.items.length - a.items.length || b.spent - a.spent);
    if (yHauls.length && yHauls[0].items.length >= 2) {
      const yh = yHauls[0];
      const yhCovers = getHaulCovers(yh, 3);
      const tagStr = [...yh.tags][0] || "";
      slides.push({
        rgb: "226, 130, 88",
        eyebrow: tagStr ? `ĐỢT SĂN ĐỈNH NHẤT ${yr} · ${tagStr.toUpperCase()}` : `NGÀY CHÁY VÍ NHẤT NĂM ${yr}`,
        title: `${fmtDateVN(yh.date)} — rước ${yh.items.length} cuốn`,
        sub: `Đợt rước lớn nhất trong năm ${yr} với tổng thực chi ${fmtMoney(yh.spent)} qua ${yh.seriesMap.size} đầu sách.`,
        mediaHtml:
          yhCovers.length >= 2
            ? `<div class="mem-collage">${yhCovers.map((u) => `<div class="mem-collage-item"><img src="${esc(u)}" alt="" /></div>`).join("")}</div>`
            : yhCovers.length === 1
            ? `<div class="mem-polaroid"><img src="${esc(yhCovers[0])}" alt="" /><div class="mem-polaroid-cap mono">+${yh.items.length} cuốn</div></div>`
            : "",
        pills: [fmtDateVN(yh.date), `+${yh.items.length} cuốn`, fmtMoney(yh.spent)],
      });
    }

    if (topMonthEntry) {
      slides.push({
        rgb: "95, 179, 156",
        eyebrow: `ĐỈNH CAO SƯU TẦM ${yr}`,
        title: `${fmtMonthVN(topMonthEntry[0])} — tháng cháy ví nhất`,
        sub: `Riêng ${fmtMonthVN(topMonthEntry[0])} bạn rước ${topMonthEntry[1].count} tập (${fmtMoney(topMonthEntry[1].spent)})${
          topPubEntry ? `. Nhà xuất bản ruột năm ${yr}: ${topPubEntry[0]} (${topPubEntry[1]} tập).` : "."
        }`,
        mediaHtml: "",
        pills: [
          `${topMonthEntry[1].count} tập`,
          fmtMoney(topMonthEntry[1].spent),
          topPubEntry ? `NXB ${topPubEntry[0]}` : "",
        ].filter(Boolean),
      });
    }

    slides.push({
      rgb: "110, 168, 218",
      eyebrow: `CHỐT SỔ NĂM ${yr}`,
      title: saved > 0 ? `Săn sale lời ${fmtMoney(saved)} cả năm!` : `Khép lại năm ${yr} rực rỡ`,
      sub: yVols.length
        ? `Tổng thực chi ${fmtMoney(totalYearSpent)} trên ${yVols.length} tập${giftQty ? ` & ${giftQty} quà` : ""} qua ${byMonth.size} tháng hoạt động. Chúc năm tiếp theo săn được thật nhiều bản ĐB xịn sò!`
        : `Tổng thực chi ${fmtMoney(totalYearSpent)} cho ${giftQty} món quà trong năm ${yr}. Chúc năm tiếp theo săn được thật nhiều bản ĐB xịn sò!`,
      mediaHtml: "",
      pills: yVols.length
        ? [`${yVols.length} tập`, fmtMoney(totalYearSpent), saved > 0 ? `Tiết kiệm ${fmtMoney(saved)}` : `${rankedSeries.length} bộ`]
        : [`${giftQty} món quà`, fmtMoney(totalYearSpent)],
    });

    return slides;
  };

  const MEM_BGM_IDB_KEY = "tusach_mem_bgm_demons_v1";

  // Helper parse dữ liệu ảnh từ slide (Polaroid hoặc Collage) để vẽ Canvas xuất ảnh/video HD
  const extractSlideMedia = (sl) => {
    if (!sl || !sl.mediaHtml) return null;
    const tmp = document.createElement("div");
    tmp.innerHTML = sl.mediaHtml;
    const pol = tmp.querySelector(".mem-polaroid");
    if (pol) {
      const img = pol.querySelector("img");
      const cap = pol.querySelector(".mem-polaroid-cap");
      const st = pol.getAttribute("style") || "";
      const rotM = st.match(/rotate\(\s*([+-]?[\d.]+)deg\s*\)/i);
      return {
        type: "polaroid",
        src: img ? img.getAttribute("src") || "" : "",
        cap: cap ? cap.textContent || "" : "",
        rotDeg: rotM ? Number(rotM[1]) : -2.5,
      };
    }
    const colImgs = [...tmp.querySelectorAll(".mem-collage-item img")]
      .map((im) => im.getAttribute("src") || "")
      .filter(Boolean);
    if (colImgs.length) {
      return { type: "collage", srcs: colImgs };
    }
    return null;
  };

  // Bộ phát nhạc nền Kỷ niệm: "Demons — Imagine Dragons"
  // Dùng hoàn toàn Web Audio API (decodeAudioData + GainNode) -> chạy mượt 100% trên iPhone Safari (chỉnh âm lượng/tắt tiếng thật, lưu ArrayBuffer siêu bền vào IndexedDB, VÀ thu được luôn nhạc vào Video xuất ra!)
  const createDemonsBgmPlayer = (onStateChange) => {
    let active = false;
    let muted = false;
    let sourceLabel = "Demons · Piano";
    let mode = "none"; // "buffer" | "synth"
    let decodedBuf = null;
    let bufSource = null;
    let busGain = null;
    let recordDest = null;
    let synthTimer = null;
    let synthMaster = null;
    let synthDelay = null;
    let synthStep = 0;

    const notify = () => {
      if (typeof onStateChange === "function") {
        onStateChange({ muted, label: sourceLabel, mode, isCustom: mode === "buffer" });
      }
    };

    const ensureBus = (ctx) => {
      if (!ctx) return null;
      if (!busGain) {
        busGain = ctx.createGain();
        busGain.gain.setValueAtTime(muted ? 0.0001 : 1.0, ctx.currentTime);
        busGain.connect(ctx.destination);
        if (recordDest) {
          try { busGain.connect(recordDest); } catch {}
        }
      }
      return busGain;
    };

    const stopBufferSrc = () => {
      if (bufSource) {
        try { bufSource.stop(); } catch {}
        try { bufSource.disconnect(); } catch {}
        bufSource = null;
      }
    };

    const stopSynth = () => {
      if (synthTimer) { clearInterval(synthTimer); synthTimer = null; }
      if (synthMaster && audioCtx) {
        try {
          const now = audioCtx.currentTime;
          synthMaster.gain.cancelScheduledValues(now);
          synthMaster.gain.setTargetAtTime(0.0001, now, 0.06);
        } catch {}
      }
      const oldM = synthMaster;
      const oldD = synthDelay;
      synthMaster = null;
      synthDelay = null;
      setTimeout(() => {
        try { oldM?.disconnect(); } catch {}
        try { oldD?.disconnect(); } catch {}
      }, 280);
    };

    const playDecodedBuffer = (audioBuf, label, offsetSec = 0) => {
      if (!active || !audioBuf) return false;
      const ctx = ensureAudioCtx();
      if (!ctx) return false;
      stopSynth();
      stopBufferSrc();
      const bus = ensureBus(ctx);
      if (ctx.state !== "running") ctx.resume().catch(() => {});

      const src = ctx.createBufferSource();
      src.buffer = audioBuf;
      src.loop = true;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, ctx.currentTime);
      g.gain.linearRampToValueAtTime(0.75, ctx.currentTime + 0.45);
      src.connect(g);
      g.connect(bus);
      const safeOff = audioBuf.duration > 0 ? offsetSec % audioBuf.duration : 0;
      src.start(0, safeOff);

      decodedBuf = audioBuf;
      bufSource = src;
      mode = "buffer";
      sourceLabel = label;
      notify();
      return true;
    };

    const decodeArrayBufferSafe = async (ctx, rawArrBuf) => {
      // Clone buffer vì decodeAudioData sẽ detach ArrayBuffer trên Safari
      const copy = rawArrBuf.slice(0);
      return await new Promise((resolve, reject) => {
        let settled = false;
        const ok = (b) => { if (!settled) { settled = true; resolve(b); } };
        const fail = (e) => { if (!settled) { settled = true; reject(e || new Error("Decode error")); } };
        try {
          const p = ctx.decodeAudioData(copy, ok, fail);
          if (p && typeof p.then === "function") p.then(ok, fail);
        } catch (err) {
          fail(err);
        }
      });
    };

    // Bản phối felt-piano + pad + nhịp trống trầm "Demons" (Eb Major · 90 BPM · I–V–vi–IV)
    const startSynth = () => {
      if (!active) return;
      stopBufferSrc();
      stopSynth();
      mode = "synth";
      sourceLabel = "Demons · Piano";
      notify();

      const ctx = ensureAudioCtx();
      if (!ctx) return;
      const bus = ensureBus(ctx);

      const master = ctx.createGain();
      master.gain.setValueAtTime(0.0001, ctx.currentTime);
      master.gain.linearRampToValueAtTime(0.72, ctx.currentTime + 0.55);

      const lpMaster = ctx.createBiquadFilter();
      lpMaster.type = "lowpass";
      lpMaster.frequency.value = 3400;

      const delay = ctx.createDelay(1.0);
      delay.delayTime.value = 0.333;
      const fb = ctx.createGain();
      fb.gain.value = 0.28;
      const wet = ctx.createGain();
      wet.gain.value = 0.22;
      const delayLp = ctx.createBiquadFilter();
      delayLp.type = "lowpass";
      delayLp.frequency.value = 1850;

      lpMaster.connect(master);
      lpMaster.connect(delay);
      delay.connect(delayLp);
      delayLp.connect(fb);
      fb.connect(delay);
      delayLp.connect(wet);
      wet.connect(master);
      master.connect(bus);

      synthMaster = master;
      synthDelay = delay;

      const N = {
        Ab2: 103.83, Bb2: 116.54, C3: 130.81, Eb3: 155.56, F3: 174.61, G3: 196.0, Ab3: 207.65, Bb3: 233.08,
        C4: 261.63, D4: 293.66, Eb4: 311.13, F4: 349.23, G4: 392.0, Ab4: 415.3, Bb4: 466.16,
        C5: 523.25, D5: 587.33, Eb5: 622.25,
      };

      const chords = [
        { bass: N.Eb3, pad: [N.Eb3, N.Bb3, N.G4], arp: [N.Eb3, N.Bb3, N.Eb4, N.G4, N.Bb3, N.Eb4, N.G4, N.Bb3] },
        { bass: N.Bb2, pad: [N.Bb2, N.F3, N.D4], arp: [N.Bb2, N.F3, N.Bb3, N.D4, N.F3, N.Bb3, N.D4, N.F3] },
        { bass: N.C3,  pad: [N.C3, N.G3, N.Eb4], arp: [N.C3, N.G3, N.C4, N.Eb4, N.G3, N.C4, N.Eb4, N.G3] },
        { bass: N.Ab2, pad: [N.Ab2, N.Eb3, N.C4], arp: [N.Ab2, N.Eb3, N.Ab3, N.C4, N.Eb3, N.Ab3, N.C4, N.Eb3] },
      ];

      const melody = [
        [N.Bb4, 0.45], [N.Bb4, 0.45], [N.Bb4, 0.45], [N.G4, 0.48], [N.G4, 0.95], null, [N.G4, 0.45], [N.G4, 0.45],
        [N.G4, 0.45],  [N.F4, 0.48],  [N.F4, 1.35],  null,         null,         [N.F4, 0.45], [N.G4, 0.45], [N.G4, 0.45],
        [N.G4, 0.45],  [N.Eb4, 0.48], [N.Eb4, 1.35], null,         null,         [N.Eb4, 0.45], [N.F4, 0.45], [N.G4, 0.45],
        [N.F4, 0.45],  [N.Eb4, 0.48], [N.Eb4, 1.45], null,         null,         [N.Eb4, 0.5], [N.Ab4, 0.5], [N.Bb4, 0.5],
        [N.Bb4, 0.48], [N.Bb4, 0.48], [N.C5, 0.48],  [N.Bb4, 0.5], [N.G4, 1.05], null, [N.G4, 0.45], [N.Ab4, 0.45],
        [N.G4, 0.48],  [N.F4, 0.48],  [N.F4, 1.35],  null,         null,         [N.F4, 0.45], [N.G4, 0.45], [N.Bb4, 0.45],
        [N.G4, 0.48],  [N.Eb4, 0.5],  [N.Eb4, 1.35], null,         null,         [N.Eb4, 0.45], [N.F4, 0.45], [N.G4, 0.45],
        [N.F4, 0.48],  [N.Eb4, 0.55], [N.Eb4, 1.55], null,         null,         null, [N.G4, 0.5], [N.Ab4, 0.5],
      ];

      const playPianoNote = (freq, dur, vol, time, bright = false) => {
        if (!freq || !synthMaster) return;
        const o1 = ctx.createOscillator();
        const o2 = ctx.createOscillator();
        o1.type = "triangle";
        o2.type = "sine";
        o1.frequency.setValueAtTime(freq, time);
        o2.frequency.setValueAtTime(freq * 2, time);
        const g1 = ctx.createGain();
        const g2 = ctx.createGain();
        g1.gain.setValueAtTime(0.0001, time);
        g1.gain.linearRampToValueAtTime(vol, time + 0.012);
        g1.gain.exponentialRampToValueAtTime(vol * 0.32, time + Math.min(0.28, dur * 0.6));
        g1.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.35);

        g2.gain.setValueAtTime(0.0001, time);
        g2.gain.linearRampToValueAtTime(vol * (bright ? 0.24 : 0.14), time + 0.008);
        g2.gain.exponentialRampToValueAtTime(0.0001, time + Math.min(0.22, dur * 0.5));

        o1.connect(g1); o2.connect(g2);
        g1.connect(lpMaster); g2.connect(lpMaster);
        o1.start(time); o2.start(time);
        o1.stop(time + dur + 0.42); o2.stop(time + dur + 0.28);
      };

      const playPadChord = (freqs, dur, time) => {
        if (!synthMaster) return;
        const padLp = ctx.createBiquadFilter();
        padLp.type = "lowpass";
        padLp.frequency.value = 680;
        const pg = ctx.createGain();
        pg.gain.setValueAtTime(0.0001, time);
        pg.gain.linearRampToValueAtTime(0.055, time + 0.45);
        pg.gain.setValueAtTime(0.05, time + Math.max(0.5, dur - 0.5));
        pg.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.35);
        padLp.connect(pg);
        pg.connect(lpMaster);

        freqs.forEach((f) => {
          const osc = ctx.createOscillator();
          osc.type = "sawtooth";
          osc.frequency.setValueAtTime(f, time);
          osc.detune.value = (f % 2 === 0 ? 5 : -5);
          osc.connect(padLp);
          osc.start(time);
          osc.stop(time + dur + 0.4);
        });
      };

      const playSoftKick = (time) => {
        if (!synthMaster) return;
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = "sine";
        o.frequency.setValueAtTime(102, time);
        o.frequency.exponentialRampToValueAtTime(42, time + 0.14);
        g.gain.setValueAtTime(0.0001, time);
        g.gain.linearRampToValueAtTime(0.11, time + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, time + 0.22);
        o.connect(g);
        g.connect(lpMaster);
        o.start(time);
        o.stop(time + 0.25);
      };

      const eighthSec = 60 / 90 / 2;
      synthStep = 0;

      const scheduleStep = () => {
        if (!active || !synthMaster || document.hidden || muted) return;
        if (ctx.state !== "running") ctx.resume().catch(() => {});
        const now = ctx.currentTime + 0.03;
        const stepInLoop = synthStep % melody.length;
        const barIdx = Math.floor(stepInLoop / 8) % 4;
        const beatStep = stepInLoop % 8;
        const ch = chords[barIdx];

        if (beatStep === 0) {
          playPadChord(ch.pad, eighthSec * 8, now);
          playPianoNote(ch.bass, eighthSec * 4.2, 0.11, now, false);
        }
        if (beatStep === 0 || beatStep === 4) {
          playSoftKick(now);
        }
        const arpNote = ch.arp[beatStep];
        if (arpNote) {
          playPianoNote(arpNote, eighthSec * 1.9, beatStep % 2 === 0 ? 0.052 : 0.038, now, false);
        }
        const mel = melody[stepInLoop];
        if (mel) {
          const [freq, durBeats] = mel;
          const isPhrase2 = stepInLoop >= 32;
          playPianoNote(freq, durBeats * eighthSec * 1.95, 0.125, now, true);
          if (isPhrase2) {
            playPianoNote(freq * 2, durBeats * eighthSec * 1.4, 0.026, now, false);
          }
        }
        synthStep++;
      };

      scheduleStep();
      synthTimer = setInterval(scheduleStep, Math.round(eighthSec * 1000));
    };

    const syncBusMute = () => {
      if (busGain && audioCtx) {
        const now = audioCtx.currentTime;
        busGain.gain.cancelScheduledValues(now);
        busGain.gain.setTargetAtTime(muted ? 0.0001 : 1.0, now, 0.05);
      }
    };

    return {
      async start() {
        active = true;
        muted = !isSoundOn();
        const ctx = ensureAudioCtx();
        if (ctx) ensureBus(ctx);

        // 1. Nạp file MP3 gốc đã lưu trong máy (IndexedDB — hỗ trợ cả ArrayBuffer mới lẫn Blob cũ)
        if (ctx) {
          try {
            const savedRec = await idbGet(MEM_BGM_IDB_KEY);
            if (active && savedRec) {
              const rawBuf =
                savedRec.buffer instanceof ArrayBuffer
                  ? savedRec.buffer
                  : savedRec.blob && typeof savedRec.blob.arrayBuffer === "function"
                  ? await savedRec.blob.arrayBuffer()
                  : null;
              if (active && rawBuf && rawBuf.byteLength > 1000) {
                const ab = await decodeArrayBufferSafe(ctx, rawBuf);
                if (active && playDecodedBuffer(ab, savedRec.name || "Demons · MP3")) return;
              }
            }
          } catch {}

          // 2. Thử tự tải file ./demons.mp3 đặt cùng thư mục GitHub Pages
          try {
            const res = await fetchWithTimeout("./demons.mp3", { cache: "force-cache" }, 4500);
            if (active && res.ok) {
              const rawBuf = await res.arrayBuffer();
              if (active && rawBuf.byteLength > 1000) {
                const ab = await decodeArrayBufferSafe(ctx, rawBuf);
                if (active && playDecodedBuffer(ab, "Demons · Imagine Dragons")) return;
              }
            }
          } catch {}
        }

        // 3. Tự phát ngay bản phối Piano + Pad "Demons" dựng sẵn
        if (active) startSynth();
      },
      async setCustomFile(file) {
        if (!file) return false;
        const ctx = ensureAudioCtx();
        if (!ctx) return false;
        if (ctx.state !== "running") ctx.resume().catch(() => {});
        const cleanName = (file.name || "Demons.mp3").replace(/\.[^.]+$/, "").slice(0, 26);
        try {
          const rawBuf = await file.arrayBuffer();
          if (!rawBuf || rawBuf.byteLength < 512) return false;
          const ab = await decodeArrayBufferSafe(ctx, rawBuf);
          muted = false;
          syncBusMute();
          const ok = playDecodedBuffer(ab, cleanName);
          if (ok) {
            // Lưu bản ArrayBuffer thuần vào IndexedDB (ổn định 100% trên iPhone Safari)
            idbSet(MEM_BGM_IDB_KEY, {
              buffer: rawBuf,
              mimeType: file.type || "audio/mpeg",
              name: cleanName,
              savedAt: Date.now(),
            }).catch(() => {});
            return true;
          }
        } catch {}
        return false;
      },
      async resetToPiano() {
        try { await idbSet(MEM_BGM_IDB_KEY, null); } catch {}
        decodedBuf = null;
        muted = false;
        syncBusMute();
        startSynth();
      },
      isMuted() {
        return muted;
      },
      attachRecorderDest() {
        if (muted) return null;
        const ctx = ensureAudioCtx();
        if (!ctx || typeof ctx.createMediaStreamDestination !== "function") return null;
        const bus = ensureBus(ctx);
        if (!recordDest) {
          recordDest = ctx.createMediaStreamDestination();
        }
        try { bus.connect(recordDest); } catch {}
        if (mode === "buffer" && decodedBuf) {
          playDecodedBuffer(decodedBuf, sourceLabel, 0);
        } else {
          startSynth();
        }
        return recordDest.stream;
      },
      detachRecorderDest() {
        if (busGain && recordDest) {
          try { busGain.disconnect(recordDest); } catch {}
        }
        recordDest = null;
      },
      toggleMute() {
        muted = !muted;
        if (!muted && mode === "none") {
          startSynth();
        }
        if (audioCtx && audioCtx.state !== "running" && !muted) {
          audioCtx.resume().catch(() => {});
        }
        syncBusMute();
        notify();
      },
      stop() {
        active = false;
        this.detachRecorderDest();
        stopBufferSrc();
        stopSynth();
        if (busGain) {
          try { busGain.disconnect(); } catch {}
          busGain = null;
        }
      },
    };
  };

  // ==============================================================
  // BỘ VẼ CANVAS HD CHO KỶ NIỆM (XUẤT ẢNH 1080×1920 & VIDEO 720×1280)
  // ==============================================================
  const loadCanvasImgSafe = (src) =>
    new Promise((resolve) => {
      if (!src) return resolve(null);
      const im = new Image();
      if (!src.startsWith("blob:") && !src.startsWith("data:")) {
        im.crossOrigin = "anonymous";
      }
      im.onload = () => resolve(im);
      im.onerror = () => resolve(null);
      im.src = src;
    });

  const rrPath = (c, x, y, w, h, r) => {
    const rad = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + rad, y);
    c.arcTo(x + w, y, x + w, y + h, rad);
    c.arcTo(x + w, y + h, x, y + h, rad);
    c.arcTo(x, y + h, x, y, rad);
    c.arcTo(x, y, x + w, y, rad);
    c.closePath();
  };

  const drawImgCover = (c, img, x, y, w, h) => {
    if (!img || !img.naturalWidth || !img.naturalHeight) return;
    const sc = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    const dw = img.naturalWidth * sc;
    const dh = img.naturalHeight * sc;
    try {
      c.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
    } catch {}
  };

  const wrapCanvasLines = (c, text, maxW, maxLines = 4) => {
    const words = String(text || "").trim().split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    const lines = [];
    let cur = words[0];
    for (let i = 1; i < words.length; i++) {
      const test = cur + " " + words[i];
      if (c.measureText(test).width <= maxW) {
        cur = test;
      } else {
        lines.push(cur);
        cur = words[i];
        if (lines.length === maxLines - 1) {
          const rest = words.slice(i).join(" ");
          let clipped = rest;
          while (clipped.length > 3 && c.measureText(clipped + "…").width > maxW) {
            clipped = clipped.slice(0, -1);
          }
          lines.push(clipped === rest ? clipped : clipped + "…");
          return lines;
        }
      }
    }
    lines.push(cur);
    return lines;
  };

  const drawMemorySlideFrame = (ctx, W, H, slideObj, slideIndex, totalSlides, barProgress, loadedImgMap, enterAlpha = 1) => {
    const s = W / 720; // tỷ lệ chuẩn hóa cho cả 720x1280 lẫn 1080x1920
    ctx.save();

    // 1. Nền gradient đậm ấm chuẩn thẻ Kỷ niệm
    const bg = ctx.createLinearGradient(0, 0, W * 0.45, H);
    bg.addColorStop(0, "#2B211A");
    bg.addColorStop(0.58, "#17120E");
    bg.addColorStop(1, "#0E0B09");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // 2. Quầng ambient glow màu chủ đạo của slide
    const rgb = slideObj.rgb || "214, 138, 72";
    const g1 = ctx.createRadialGradient(W * 0.24, H * 0.2, 20 * s, W * 0.24, H * 0.2, W * 0.85);
    g1.addColorStop(0, `rgba(${rgb}, 0.38)`);
    g1.addColorStop(1, `rgba(${rgb}, 0)`);
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, W, H);

    const g2 = ctx.createRadialGradient(W * 0.82, H * 0.82, 20 * s, W * 0.82, H * 0.82, W * 0.78);
    g2.addColorStop(0, `rgba(${rgb}, 0.24)`);
    g2.addColorStop(1, `rgba(${rgb}, 0)`);
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, W, H);

    // 3. Thanh progress Story trên cùng
    const padX = 44 * s;
    const barY = 56 * s;
    const barGap = 10 * s;
    const barH = 6 * s;
    const totalBarW = W - padX * 2 - barGap * Math.max(0, totalSlides - 1);
    const segW = totalBarW / Math.max(1, totalSlides);
    for (let i = 0; i < totalSlides; i++) {
      const bx = padX + i * (segW + barGap);
      ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
      rrPath(ctx, bx, barY, segW, barH, 3 * s);
      ctx.fill();
      const fillRatio = i < slideIndex ? 1 : i === slideIndex ? Math.max(0, Math.min(1, barProgress)) : 0;
      if (fillRatio > 0) {
        ctx.fillStyle = "#FFF6E4";
        rrPath(ctx, bx, barY, segW * fillRatio, barH, 3 * s);
        ctx.fill();
      }
    }

    // Nhãn góc trên "TỦ SÁCH · DEMONS"
    ctx.fillStyle = "rgba(255, 240, 214, 0.72)";
    ctx.font = `600 ${Math.round(18 * s)}px "IBM Plex Mono", monospace`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("TỦ SÁCH · KỶ NIỆM", padX, barY + 34 * s);
    ctx.textAlign = "right";
    ctx.fillText(`${slideIndex + 1} / ${totalSlides}`, W - padX, barY + 34 * s);

    // 4. Phần nội dung chính (có hiệu ứng trồi nhẹ & fade-in mượt khi chuyển slide)
    const ease = 1 - Math.pow(1 - Math.max(0, Math.min(1, enterAlpha)), 3);
    const dy = (1 - ease) * 26 * s;
    ctx.globalAlpha = ease;
    ctx.translate(0, dy);

    const media = extractSlideMedia(slideObj);
    const hasMedia = Boolean(media && (media.src || (media.srcs && media.srcs.length)));

    // Đo chiều cao các khối để căn giữa dọc hoàn hảo
    const maxTextW = W - 104 * s;
    ctx.font = `700 ${Math.round(42 * s)}px "Be Vietnam Pro", -apple-system, sans-serif`;
    const titleLines = wrapCanvasLines(ctx, slideObj.title || "", maxTextW, 3);
    ctx.font = `400 ${Math.round(24 * s)}px "Be Vietnam Pro", -apple-system, sans-serif`;
    const subLines = wrapCanvasLines(ctx, slideObj.sub || "", maxTextW, 4);

    const eyebrowH = 26 * s;
    const titleH = titleLines.length * 54 * s;
    const mediaH = hasMedia ? (media.type === "polaroid" ? 390 * s : 320 * s) : 0;
    const subH = subLines.length * 36 * s;
    const pillsH = (slideObj.pills && slideObj.pills.length) ? 92 * s : 0;
    const totalContentH =
      eyebrowH + 18 * s + titleH + (hasMedia ? 34 * s + mediaH + 34 * s : 30 * s) + subH + (pillsH ? 28 * s + pillsH : 0);

    let y = Math.max(150 * s, (H - totalContentH) * 0.49);

    // Eyebrow
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillStyle = "rgba(255, 236, 204, 0.76)";
    ctx.font = `600 ${Math.round(20 * s)}px "IBM Plex Mono", monospace`;
    ctx.fillText(String(slideObj.eyebrow || "").toUpperCase(), W / 2, y);
    y += eyebrowH + 18 * s;

    // Title
    ctx.fillStyle = "#FAF3E6";
    ctx.font = `700 ${Math.round(42 * s)}px "Be Vietnam Pro", -apple-system, sans-serif`;
    titleLines.forEach((ln) => {
      ctx.fillText(ln, W / 2, y);
      y += 54 * s;
    });

    // Media (Polaroid hoặc 3-cover Collage)
    if (hasMedia) {
      y += 30 * s;
      if (media.type === "polaroid") {
        const pw = 248 * s;
        const ph = 378 * s;
        const cx = W / 2;
        const cy = y + ph / 2;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(((media.rotDeg || -2.5) * Math.PI) / 180);
        ctx.shadowColor = "rgba(0,0,0,0.52)";
        ctx.shadowBlur = 34 * s;
        ctx.shadowOffsetY = 16 * s;
        ctx.fillStyle = "#FAF4E8";
        rrPath(ctx, -pw / 2, -ph / 2, pw, ph, 7 * s);
        ctx.fill();
        ctx.shadowColor = "transparent";

        const inset = 12 * s;
        const imgW = pw - inset * 2;
        const imgH = ph - inset - 46 * s;
        ctx.save();
        rrPath(ctx, -pw / 2 + inset, -ph / 2 + inset, imgW, imgH, 3 * s);
        ctx.clip();
        const im = loadedImgMap.get(media.src);
        if (im) drawImgCover(ctx, im, -pw / 2 + inset, -ph / 2 + inset, imgW, imgH);
        else {
          ctx.fillStyle = "#2C241E";
          ctx.fillRect(-pw / 2 + inset, -ph / 2 + inset, imgW, imgH);
        }
        ctx.restore();

        if (media.cap) {
          ctx.fillStyle = "#5C4630";
          ctx.font = `600 ${Math.round(18 * s)}px "IBM Plex Mono", monospace`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(media.cap, 0, ph / 2 - 22 * s);
        }
        ctx.restore();
        y += ph + 34 * s;
      } else if (media.type === "collage") {
        const srcs = media.srcs.slice(0, 3);
        const cw = 182 * s;
        const ch = 274 * s;
        const gap = 20 * s;
        const totalW = srcs.length * cw + (srcs.length - 1) * gap;
        const startX = (W - totalW) / 2;
        const order = srcs.length === 3 ? [0, 2, 1] : srcs.map((_, i) => i);
        order.forEach((idx) => {
          const cx = startX + idx * (cw + gap) + cw / 2;
          const isMidCard = srcs.length === 3 && idx === 1;
          const cy = y + ch / 2 + (isMidCard ? -6 * s : 10 * s);
          const rot = srcs.length === 3 ? (idx === 0 ? -6 : idx === 2 ? 6 : 0) : 0;
          const scCard = isMidCard ? 1.07 : 1.0;

          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate((rot * Math.PI) / 180);
          ctx.scale(scCard, scCard);
          ctx.shadowColor = "rgba(0,0,0,0.48)";
          ctx.shadowBlur = 24 * s;
          ctx.shadowOffsetY = 12 * s;
          ctx.fillStyle = "#FAF4E8";
          rrPath(ctx, -cw / 2 - 4 * s, -ch / 2 - 4 * s, cw + 8 * s, ch + 8 * s, 10 * s);
          ctx.fill();
          ctx.shadowColor = "transparent";

          ctx.save();
          rrPath(ctx, -cw / 2, -ch / 2, cw, ch, 7 * s);
          ctx.clip();
          const im = loadedImgMap.get(srcs[idx]);
          if (im) drawImgCover(ctx, im, -cw / 2, -ch / 2, cw, ch);
          else {
            ctx.fillStyle = "#2C241E";
            ctx.fillRect(-cw / 2, -ch / 2, cw, ch);
          }
          ctx.restore();
          ctx.restore();
        });
        y += ch + 46 * s;
      }
    } else {
      y += 28 * s;
    }

    // Subtitle
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillStyle = "rgba(250, 240, 224, 0.84)";
    ctx.font = `400 ${Math.round(24 * s)}px "Be Vietnam Pro", -apple-system, sans-serif`;
    subLines.forEach((ln) => {
      ctx.fillText(ln, W / 2, y);
      y += 36 * s;
    });

    // Pills (wrap gọn tối đa 2 hàng)
    const pills = (slideObj.pills || []).filter(Boolean);
    if (pills.length) {
      y += 28 * s;
      ctx.font = `500 ${Math.round(20 * s)}px "IBM Plex Mono", monospace`;
      const pillPadX = 20 * s;
      const pillH = 40 * s;
      const pillGap = 12 * s;
      const rows = [[]];
      let rowW = 0;
      pills.forEach((txt) => {
        const w = Math.min(maxTextW, ctx.measureText(txt).width + pillPadX * 2);
        if (rows[rows.length - 1].length && rowW + pillGap + w > maxTextW) {
          rows.push([]);
          rowW = 0;
        }
        rows[rows.length - 1].push({ txt, w });
        rowW += (rows[rows.length - 1].length > 1 ? pillGap : 0) + w;
      });
      rows.slice(0, 3).forEach((row) => {
        const rTotal = row.reduce((a, p) => a + p.w, 0) + pillGap * Math.max(0, row.length - 1);
        let px = (W - rTotal) / 2;
        row.forEach((p) => {
          ctx.fillStyle = "rgba(255, 244, 224, 0.13)";
          ctx.strokeStyle = "rgba(255, 244, 224, 0.26)";
          ctx.lineWidth = 1.5 * s;
          rrPath(ctx, px, y, p.w, pillH, pillH / 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "#FFF4E2";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(p.txt, px + p.w / 2, y + pillH / 2 + 1 * s);
          px += p.w + pillGap;
        });
        y += pillH + 12 * s;
      });
    }

    ctx.restore();

    // 5. Chân trang tinh tế
    ctx.save();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
    ctx.lineWidth = 1.5 * s;
    ctx.beginPath();
    ctx.moveTo(padX, H - 78 * s);
    ctx.lineTo(W - padX, H - 78 * s);
    ctx.stroke();
    ctx.fillStyle = "rgba(255, 240, 220, 0.62)";
    ctx.font = `500 ${Math.round(18 * s)}px "IBM Plex Mono", monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`TỦ SÁCH · ${todayISO()}`, W / 2, H - 44 * s);
    ctx.restore();
  };

  const preloadDeckImages = async (deck) => {
    const urls = new Set();
    deck.forEach((sl) => {
      const m = extractSlideMedia(sl);
      if (!m) return;
      if (m.src) urls.add(m.src);
      if (Array.isArray(m.srcs)) m.srcs.forEach((u) => urls.add(u));
    });
    const list = [...urls];
    const map = new Map();
    let idx = 0;
    const worker = async () => {
      while (idx < list.length) {
        const u = list[idx++];
        const im = await loadCanvasImgSafe(u);
        if (im) map.set(u, im);
      }
    };
    await Promise.all(Array.from({ length: Math.min(4, list.length) }, worker));
    return map;
  };

  const saveOrShareBlob = async (blob, fileName, mimeType) => {
    const file = new File([blob], fileName, { type: mimeType || blob.type || "application/octet-stream" });
    const isMobileLike = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent || "");
    if (isMobileLike && navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: "Kỷ niệm Tủ Sách" });
        return "shared";
      } catch (err) {
        if (err && err.name === "AbortError") return "cancelled";
      }
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => { try { URL.revokeObjectURL(url); } catch {} }, 8000);
    return "downloaded";
  };

  const html = `
    <div class="form-grid" style="gap:9px;">
      <div class="scope-switch-4" id="memModeSwitch" style="margin-bottom:0;">
        <button type="button" class="${activeMode === "all" ? "active" : ""}" data-mm="all">Toàn tủ</button>
        <button type="button" class="${activeMode === "timeline" ? "active" : ""}" data-mm="timeline">Hành trình</button>
        <button type="button" class="${activeMode === "month" ? "active" : ""}" data-mm="month">Tháng</button>
        <button type="button" class="${activeMode === "year" ? "active" : ""}" data-mm="year">Năm</button>
      </div>

      <div id="memPeriodPickerWrap" style="display:${activeMode === "month" || activeMode === "year" ? "flex" : "none"}; justify-content:space-between; align-items:center; gap:8px;">
        <span class="small-muted" id="memPeriodLabel">${activeMode === "month" ? "Chọn tháng tổng kết:" : "Chọn năm tổng kết:"}</span>
        <select class="sort-select mono" id="memMonthSel" style="display:${activeMode === "month" ? "" : "none"}; height:30px;">
          ${availMonths.map((ym) => `<option value="${esc(ym)}" ${ym === selectedMonth ? "selected" : ""}>${esc(fmtMonthVN(ym))}</option>`).join("")}
        </select>
        <select class="sort-select mono" id="memYearSel" style="display:${activeMode === "year" ? "" : "none"}; height:30px;">
          ${availYears.map((yr) => `<option value="${esc(yr)}" ${yr === selectedYear ? "selected" : ""}>Năm ${esc(yr)}</option>`).join("")}
        </select>
      </div>

      <div class="mem-card" id="memCard">
        <div class="mem-glow" id="memGlow"></div>
        <div class="mem-bars" id="memBars"></div>
        <div class="mem-bgm-bar" id="memBgmBar">
          <button type="button" class="mem-bgm-btn" id="memBgmToggleBtn" title="Bật / Tắt nhạc nền Demons">
            <span class="mem-bgm-eq" aria-hidden="true"><i></i><i></i><i></i></span>
            <span id="memBgmLabel">Demons · Piano</span>
          </button>
          <div style="display:flex; align-items:center; gap:5px; flex-shrink:0;">
            <button type="button" class="mem-bgm-upload" id="memBgmResetBtn" style="display:none;" title="Quay về bản Piano Demons">↺ Piano</button>
            <button type="button" class="mem-bgm-upload" id="memBgmPickBtn" title="Chọn file MP3 / M4A từ Tệp (Files) — lưu sẵn cho lần sau">+ Chọn MP3</button>
            <input type="file" id="memBgmFileIn" accept=".mp3,.m4a,.wav,.aac,.ogg,.flac" style="display:none;" />
          </div>
        </div>
        <div class="mem-body" id="memBody"></div>
        <div class="mem-footer">
          <span class="mono" id="memStepLabel">1 / 1</span>
          <span>Chạm trái / phải để chuyển · Giữ để dừng</span>
        </div>
      </div>

      <div class="mem-export-status" id="memExportStatus">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
          <span class="mono" id="memExportText">Đang xử lý...</span>
          <button type="button" class="btn btn-sm" id="memExportCancelBtn" style="height:26px; font-size:11px;">Huỷ</button>
        </div>
        <div class="progress-track">
          <div class="progress-fill" id="memExportBar" style="width:0%"></div>
        </div>
        <div id="memExportReadyRow" style="display:none; gap:6px; justify-content:flex-end;">
          <button type="button" class="btn btn-sm btn-primary" id="memExportSaveNowBtn">Lưu Video về máy</button>
        </div>
      </div>

      <div class="mem-export-bar">
        <button type="button" class="btn btn-sm" id="memDownloadImgBtn">Tải ảnh slide (PNG)</button>
        <button type="button" class="btn btn-sm btn-primary" id="memDownloadVidBtn">Tải Video (có nhạc)</button>
      </div>
    </div>`;

  let rafId = null;
  let bgmPlayer = null;
  let onMemVis = null;
  let activeExportAbort = null;
  let readyVideoObj = null;

  openModal("Kỷ niệm & Tổng kết Tủ Sách", html, (body) => {
    const modeSwitch = body.querySelector("#memModeSwitch");
    const periodWrap = body.querySelector("#memPeriodPickerWrap");
    const periodLabel = body.querySelector("#memPeriodLabel");
    const monthSel = body.querySelector("#memMonthSel");
    const yearSel = body.querySelector("#memYearSel");
    const card = body.querySelector("#memCard");
    const barsEl = body.querySelector("#memBars");
    const bodyEl = body.querySelector("#memBody");
    const stepLbl = body.querySelector("#memStepLabel");
    const bgmBar = body.querySelector("#memBgmBar");
    const bgmToggleBtn = body.querySelector("#memBgmToggleBtn");
    const bgmLabelEl = body.querySelector("#memBgmLabel");
    const bgmPickBtn = body.querySelector("#memBgmPickBtn");
    const bgmResetBtn = body.querySelector("#memBgmResetBtn");
    const bgmFileIn = body.querySelector("#memBgmFileIn");

    const dlImgBtn = body.querySelector("#memDownloadImgBtn");
    const dlVidBtn = body.querySelector("#memDownloadVidBtn");
    const expStatus = body.querySelector("#memExportStatus");
    const expText = body.querySelector("#memExportText");
    const expBar = body.querySelector("#memExportBar");
    const expCancelBtn = body.querySelector("#memExportCancelBtn");
    const expReadyRow = body.querySelector("#memExportReadyRow");
    const expSaveNowBtn = body.querySelector("#memExportSaveNowBtn");

    if (bgmBar) {
      ["pointerdown", "pointerup", "click"].forEach((ev) => {
        bgmBar.addEventListener(ev, (e) => e.stopPropagation());
      });
    }

    bgmPlayer = createDemonsBgmPlayer(({ muted, label, isCustom }) => {
      if (!bgmToggleBtn || !bgmToggleBtn.isConnected) return;
      bgmToggleBtn.classList.toggle("is-muted", muted);
      if (bgmLabelEl) bgmLabelEl.textContent = muted ? "Đã tắt nhạc · Demons" : label;
      if (bgmResetBtn) bgmResetBtn.style.display = isCustom ? "" : "none";
      if (dlVidBtn && !activeExportAbort) {
        dlVidBtn.textContent = muted ? "Tải Video (im lặng)" : "Tải Video (có nhạc)";
      }
    });

    if (bgmToggleBtn) {
      bgmToggleBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        bgmPlayer.toggleMute();
      });
    }

    if (bgmPickBtn && bgmFileIn) {
      bgmPickBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        ensureAudioCtx();
        bgmFileIn.click();
      });
    }

    if (bgmResetBtn) {
      bgmResetBtn.addEventListener("click", async (e) => {
        e.stopPropagation();
        await bgmPlayer.resetToPiano();
        showToast("Đã chuyển lại bản Piano Demons.");
      });
    }

    if (bgmFileIn) {
      bgmFileIn.addEventListener("change", async (e) => {
        const f = e.target.files?.[0];
        e.target.value = "";
        if (!f) return;
        showToast("Đang nạp file nhạc...");
        const ok = await bgmPlayer.setCustomFile(f);
        if (ok) {
          SFX.success();
          showToast("Đã ghép file MP3 gốc vào Kỷ niệm (tự lưu trên máy)!");
        } else {
          SFX.error();
          showToast("File này chưa đọc được — thử file .mp3 hoặc .m4a chuẩn nhé!");
        }
      });
    }

    bgmPlayer.start();

    let slides = [];
    let barFills = [];
    let curIdx = 0;
    let slideProg = 0;
    let paused = false;
    let lastTs = performance.now();
    const SLIDE_DUR = 4.6;

    const renderSlide = (idx) => {
      if (!slides.length) return;
      curIdx = Math.max(0, Math.min(slides.length - 1, idx));
      slideProg = 0;
      const sl = slides[curIdx];
      card.style.setProperty("--mem-rgb", sl.rgb);
      stepLbl.textContent = `${curIdx + 1} / ${slides.length}`;
      bodyEl.innerHTML = `
        <div class="mem-eyebrow mono">${esc(sl.eyebrow)}</div>
        <div class="mem-title">${esc(sl.title)}</div>
        ${sl.mediaHtml}
        <div class="mem-sub">${esc(sl.sub)}</div>
        <div class="mem-stat-pills">
          ${sl.pills.map((p) => `<span class="mem-pill mono">${esc(p)}</span>`).join("")}
        </div>`;
      bodyEl.style.animation = "none";
      void bodyEl.offsetWidth;
      bodyEl.style.animation = "";

      barFills.forEach((f, i) => {
        f.style.width = i < curIdx ? "100%" : "0%";
      });
    };

    const loadCurrentDeck = () => {
      periodWrap.style.display = activeMode === "month" || activeMode === "year" ? "flex" : "none";
      periodLabel.textContent = activeMode === "month" ? "Chọn tháng tổng kết:" : "Chọn năm tổng kết:";
      monthSel.style.display = activeMode === "month" ? "" : "none";
      yearSel.style.display = activeMode === "year" ? "" : "none";

      slides =
        activeMode === "timeline"
          ? buildTimelineSlides()
          : activeMode === "month"
          ? buildMonthSlides(selectedMonth)
          : activeMode === "year"
          ? buildYearSlides(selectedYear)
          : buildAllSlides();

      barsEl.innerHTML = slides.map(() => `<div class="mem-bar-track"><div class="mem-bar-fill"></div></div>`).join("");
      barFills = [...barsEl.querySelectorAll(".mem-bar-fill")];
      paused = false;
      lastTs = performance.now();
      renderSlide(0);
    };

    // 1) Tải ảnh PNG HD (1080x1920 chuẩn Story) của slide đang xem
    if (dlImgBtn) {
      dlImgBtn.addEventListener("click", async () => {
        if (!slides.length) return;
        dlImgBtn.disabled = true;
        const oldTxt = dlImgBtn.textContent;
        dlImgBtn.textContent = "Đang tạo ảnh...";
        try {
          const sl = slides[curIdx];
          const imgMap = await preloadDeckImages([sl]);
          const cv = document.createElement("canvas");
          cv.width = 1080;
          cv.height = 1920;
          const ctx = cv.getContext("2d");
          drawMemorySlideFrame(ctx, 1080, 1920, sl, curIdx, slides.length, 1, imgMap, 1);
          const blob = await new Promise((res) => cv.toBlob(res, "image/png"));
          releaseCanvas(cv);
          if (!blob) throw new Error("Không tạo được ảnh");
          const fname = `ky-niem-tu-sach-${activeMode}-${curIdx + 1}.png`;
          const outcome = await saveOrShareBlob(blob, fname, "image/png");
          SFX.shutter();
          if (outcome === "shared") showToast("Đã mở chia sẻ / lưu ảnh vào máy!");
          else if (outcome === "downloaded") showToast(`Đã tải ảnh Story (${fname})!`);
        } catch (err) {
          SFX.error();
          showToast("Chưa xuất được ảnh: " + (err?.message || "lỗi không xác định"));
        } finally {
          dlImgBtn.disabled = false;
          dlImgBtn.textContent = oldTxt;
        }
      });
    }

    // 2) Xuất toàn bộ Kỷ niệm thành Video (720x1280 @ 30fps kèm nhạc Demons!)
    const finishExportUI = () => {
      activeExportAbort = null;
      if (dlVidBtn) {
        dlVidBtn.disabled = false;
        dlVidBtn.textContent = bgmPlayer && bgmPlayer.isMuted() ? "Tải Video (im lặng)" : "Tải Video (có nhạc)";
      }
      if (dlImgBtn) dlImgBtn.disabled = false;
    };

    if (expCancelBtn) {
      expCancelBtn.addEventListener("click", () => {
        if (typeof activeExportAbort === "function") {
          activeExportAbort();
        } else {
          expStatus.classList.remove("show");
          readyVideoObj = null;
        }
      });
    }

    if (expSaveNowBtn) {
      expSaveNowBtn.addEventListener("click", async () => {
        if (!readyVideoObj) return;
        const outcome = await saveOrShareBlob(readyVideoObj.blob, readyVideoObj.fileName, readyVideoObj.mimeType);
        if (outcome === "shared") showToast("Đã mở bảng Lưu Video vào Ảnh!");
        else if (outcome === "downloaded") showToast(`Đã tải ${readyVideoObj.fileName}!`);
      });
    }

    if (dlVidBtn) {
      dlVidBtn.addEventListener("click", async () => {
        if (!slides.length || activeExportAbort) return;
        if (typeof MediaRecorder === "undefined") {
          showToast("Trình duyệt máy này chưa hỗ trợ xuất Video — dùng nút Tải ảnh slide (PNG) nhé!");
          return;
        }
        const cv = document.createElement("canvas");
        cv.width = 720;
        cv.height = 1280;
        if (typeof cv.captureStream !== "function") {
          showToast("Trình duyệt chưa hỗ trợ captureStream — dùng nút Tải ảnh slide (PNG) nhé!");
          return;
        }

        const mimeCandidates = [
          "video/mp4;codecs=avc1.42E01E,mp4a.40.2",
          "video/mp4",
          "video/webm;codecs=vp9,opus",
          "video/webm;codecs=vp8,opus",
          "video/webm",
        ];
        const chosenMime = mimeCandidates.find((m) => {
          try { return MediaRecorder.isTypeSupported(m); } catch { return false; }
        }) || "";

        dlVidBtn.disabled = true;
        dlImgBtn.disabled = true;
        dlVidBtn.textContent = "Đang xuất Video...";
        readyVideoObj = null;
        expReadyRow.style.display = "none";
        expCancelBtn.textContent = "Huỷ";
        expStatus.classList.add("show");
        expText.textContent = "Đang nạp ảnh bìa...";
        expBar.style.width = "4%";

        let aborted = false;
        let recRaf = null;
        let recorder = null;
        let vStream = null;

        activeExportAbort = () => {
          aborted = true;
          releaseCanvas(cv);
          expStatus.classList.remove("show");
          finishExportUI();
          showToast("Đã huỷ xuất Video.");
        };

        const deckSnap = [...slides];
        const imgMap = await preloadDeckImages(deckSnap);
        if (aborted || !card.isConnected) {
          releaseCanvas(cv);
          if (!aborted) {
            expStatus.classList.remove("show");
            finishExportUI();
          }
          return;
        }

        const ctx = cv.getContext("2d");
        vStream = cv.captureStream(30);
        const aStream = bgmPlayer ? bgmPlayer.attachRecorderDest() : null;
        const tracks = [...vStream.getVideoTracks()];
        if (aStream && aStream.getAudioTracks().length) {
          tracks.push(...aStream.getAudioTracks());
        }
        const combinedStream = new MediaStream(tracks);

        const chunks = [];
        try {
          recorder = chosenMime
            ? new MediaRecorder(combinedStream, { mimeType: chosenMime, videoBitsPerSecond: 3200000 })
            : new MediaRecorder(combinedStream);
        } catch {
          try {
            recorder = new MediaRecorder(combinedStream);
          } catch (err) {
            if (bgmPlayer) bgmPlayer.detachRecorderDest();
            if (vStream) vStream.getTracks().forEach((t) => { try { t.stop(); } catch {} });
            releaseCanvas(cv);
            expStatus.classList.remove("show");
            finishExportUI();
            showToast("Không khởi tạo được bộ ghi Video trên trình duyệt này.");
            return;
          }
        }

        const actualMime = recorder.mimeType || chosenMime || "video/mp4";
        const ext = actualMime.includes("mp4") ? "mp4" : "webm";
        const fileName = `ky-niem-tu-sach-${activeMode}-${todayISO()}.${ext}`;

        recorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) chunks.push(ev.data);
        };

        let recHiddenAt = 0;
        let recPausedMs = 0;
        const onRecVis = () => {
          if (aborted) return;
          if (document.hidden) {
            recHiddenAt = performance.now();
            try { if (recorder && recorder.state === "recording" && typeof recorder.pause === "function") recorder.pause(); } catch {}
          } else if (recHiddenAt > 0) {
            recPausedMs += performance.now() - recHiddenAt;
            recHiddenAt = 0;
            try { if (recorder && recorder.state === "paused" && typeof recorder.resume === "function") recorder.resume(); } catch {}
          }
        };
        document.addEventListener("visibilitychange", onRecVis);

        const cleanupTracks = () => {
          document.removeEventListener("visibilitychange", onRecVis);
          if (recRaf !== null) { cancelAnimationFrame(recRaf); recRaf = null; }
          if (bgmPlayer) bgmPlayer.detachRecorderDest();
          vStream.getTracks().forEach((t) => { try { t.stop(); } catch {} });
          releaseCanvas(cv);
        };

        activeExportAbort = () => {
          aborted = true;
          cleanupTracks();
          try { if (recorder && recorder.state !== "inactive") recorder.stop(); } catch {}
          expStatus.classList.remove("show");
          finishExportUI();
          showToast("Đã huỷ xuất Video.");
        };

        recorder.onstop = () => {
          cleanupTracks();
          if (aborted) return;
          const blob = new Blob(chunks, { type: actualMime });
          finishExportUI();
          if (!blob.size) {
            expStatus.classList.remove("show");
            showToast("Xuất Video bị rỗng — thử lại hoặc dùng Tải ảnh PNG nhé!");
            return;
          }
          readyVideoObj = { blob, fileName, mimeType: actualMime };
          const mb = (blob.size / (1024 * 1024)).toFixed(1);
          expBar.style.width = "100%";
          expText.textContent = `✓ Video đã xong (${mb} MB · ${ext.toUpperCase()})`;
          expCancelBtn.textContent = "Đóng";
          expReadyRow.style.display = "flex";
          SFX.success();
          const isMobileLike = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent || "");
          if (!isMobileLike) {
            saveOrShareBlob(blob, fileName, actualMime);
            showToast(`Đã tải Video Kỷ niệm (${fileName})!`);
          } else {
            showToast("Video đã xong — bấm nút 'Lưu Video về máy' bên dưới!");
          }
        };

        const perSlideMs = 3400;
        const totalMs = deckSnap.length * perSlideMs;
        const tStart = performance.now();
        recorder.start(250);

        const stepRec = (now) => {
          if (aborted || !card.isConnected) {
            if (!aborted && activeExportAbort) activeExportAbort();
            return;
          }
          if (document.hidden) {
            recRaf = requestAnimationFrame(stepRec);
            return;
          }
          const elapsed = Math.max(0, now - tStart - recPausedMs);
          const idx = Math.min(deckSnap.length - 1, Math.floor(elapsed / perSlideMs));
          const localMs = elapsed - idx * perSlideMs;
          const prog = Math.max(0, Math.min(1, localMs / perSlideMs));
          const enterA = Math.min(1, localMs / 420);

          drawMemorySlideFrame(ctx, 720, 1280, deckSnap[idx], idx, deckSnap.length, prog, imgMap, enterA);

          const pct = Math.min(99, Math.round((elapsed / totalMs) * 100));
          expBar.style.width = `${pct}%`;
          expText.textContent = `Đang ghi slide ${idx + 1}/${deckSnap.length} (${pct}%)...`;

          if (elapsed >= totalMs) {
            try { if (recorder && recorder.state !== "inactive") recorder.stop(); } catch {}
            return;
          }
          recRaf = requestAnimationFrame(stepRec);
        };
        recRaf = requestAnimationFrame(stepRec);
      });
    }

    modeSwitch.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-mm]");
      if (!btn || btn.dataset.mm === activeMode) return;
      activeMode = btn.dataset.mm;
      modeSwitch.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b === btn));
      SFX.filter();
      loadCurrentDeck();
    });

    monthSel.addEventListener("change", () => {
      selectedMonth = monthSel.value;
      SFX.filter();
      loadCurrentDeck();
    });

    yearSel.addEventListener("change", () => {
      selectedYear = yearSel.value;
      SFX.filter();
      loadCurrentDeck();
    });

    const stopStoryTick = () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const tick = (now) => {
      if (!card.isConnected || paused || document.hidden) {
        rafId = null;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.004, (now - lastTs) / 1000));
      lastTs = now;
      if (barFills[curIdx]) {
        slideProg += dt / SLIDE_DUR;
        if (slideProg >= 1) {
          if (curIdx < slides.length - 1) {
            renderSlide(curIdx + 1);
          } else {
            slideProg = 1;
            barFills[curIdx].style.width = "100%";
            paused = true;
            rafId = null;
            return;
          }
        } else {
          barFills[curIdx].style.width = `${(slideProg * 100).toFixed(1)}%`;
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    const ensureStoryTick = () => {
      if (rafId !== null || paused || document.hidden || !card.isConnected) return;
      lastTs = performance.now();
      rafId = requestAnimationFrame(tick);
    };

    onMemVis = () => {
      if (document.hidden) stopStoryTick();
      else ensureStoryTick();
    };
    document.addEventListener("visibilitychange", onMemVis);

    let memDownAt = 0;
    let memDownX = 0;
    let memDownY = 0;
    let memDownId = null;

    card.addEventListener("pointerdown", (e) => {
      memDownAt = performance.now();
      memDownX = e.clientX;
      memDownY = e.clientY;
      memDownId = e.pointerId;
      paused = true;
      stopStoryTick();
    });
    card.addEventListener("pointerup", (e) => {
      const heldMs = performance.now() - memDownAt;
      const movedDist = Math.hypot(e.clientX - memDownX, e.clientY - memDownY);
      const isQuickTap = e.pointerId === memDownId && heldMs < 250 && movedDist < 12;
      memDownId = null;
      paused = false;
      if (isQuickTap) {
        const rect = card.getBoundingClientRect();
        const relX = (e.clientX - rect.left) / Math.max(1, rect.width);
        if (relX < 0.34) {
          SFX.filter();
          renderSlide(curIdx > 0 ? curIdx - 1 : 0);
        } else {
          SFX.filter();
          if (curIdx < slides.length - 1) renderSlide(curIdx + 1);
          else renderSlide(0);
        }
      }
      ensureStoryTick();
    });
    card.addEventListener("pointercancel", () => {
      memDownId = null;
      paused = false;
      ensureStoryTick();
    });

    const onMemKey = (e) => {
      if (!card.isConnected) return;
      if (e.target && e.target.closest && e.target.closest("input, select, textarea")) return;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        SFX.filter();
        renderSlide(curIdx > 0 ? curIdx - 1 : 0);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        SFX.filter();
        if (curIdx < slides.length - 1) renderSlide(curIdx + 1);
        else renderSlide(0);
      } else if (e.key === " ") {
        e.preventDefault();
        paused = !paused;
        if (paused) stopStoryTick();
        else ensureStoryTick();
      }
    };
    document.addEventListener("keydown", onMemKey);

    modeSwitch.addEventListener("click", () => setTimeout(ensureStoryTick, 0));
    monthSel.addEventListener("change", () => setTimeout(ensureStoryTick, 0));
    yearSel.addEventListener("change", () => setTimeout(ensureStoryTick, 0));

    loadCurrentDeck();
    ensureStoryTick();
    card._cleanupMemKey = () => document.removeEventListener("keydown", onMemKey);
  }, () => {
    const cEl = document.getElementById("memCard");
    if (cEl && typeof cEl._cleanupMemKey === "function") cEl._cleanupMemKey();
    if (onMemVis) {
      document.removeEventListener("visibilitychange", onMemVis);
      onMemVis = null;
    }
    if (typeof activeExportAbort === "function") activeExportAbort();
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (bgmPlayer) {
      bgmPlayer.stop();
      bgmPlayer = null;
    }
    readyVideoObj = null;
  });
}

/* ============================================================
   2. LẬT BÌA 3D NHƯ CẦM SÁCH THẬT (CHỐNG NHÁY 100% TRÊN IOS SAFARI)
   ============================================================ */
async function openVolumeBookFlip(seriesId, sectionId, volId) {
  const modalTok = claimModalOpenToken();
  const s = state.series.find((x) => x.id === seriesId);
  const sec = s ? (s.sections || []).find((x) => x.id === sectionId) : null;
  if (!s || !sec) return;

  const sortedVols = [...(sec.volumes || [])].sort((a, b) => (Number(a.number) || 0) - (Number(b.number) || 0));
  const curIdx = sortedVols.findIndex((x) => x.id === volId);
  const v = sortedVols[curIdx];
  if (!v) return openSectionDetail(seriesId, sectionId);

  const prevVol = curIdx > 0 ? sortedVols[curIdx - 1] : null;
  const nextVol = curIdx < sortedVols.length - 1 ? sortedVols[curIdx + 1] : null;
  await ensureImgKeysLoaded([v.image, s.cover, prevVol?.image, nextVol?.image]);
  if (!isModalOpenTokenCurrent(modalTok)) return;

  const coverImg = resolveImg(v.image) || resolveImg(s.cover);
  const specialLbl = getSpecialBadgeLabel(sec, v);
  const holo = specialLbl === "LIMITED";
  const cp = Number(v.coverPrice) || 0;
  const pp = Number(v.paidPrice) || 0;
  const discPct = cp > 0 && pp <= cp ? Math.round(((cp - pp) / cp) * 100) : 0;

  const frontHtml = coverImg
    ? `<img src="${esc(coverImg)}" alt="Tập ${esc(v.number)}" />
       ${specialLbl ? `<span class="holo-pill ${specialLbl === "BOXSET" ? "is-boxset-pill" : ""} mono">${specialLbl}</span>` : ""}`
    : `<div class="typo-cover" style="border-left-color:${pubColorVar(s.publisher)}; height:100%;">
         <div class="typo-pub mono">${esc(s.publisher)}${s.distributor ? ` · ${esc(s.distributor)}` : ""}</div>
         <div class="typo-title" style="font-size:15px;">${esc(s.title)}<br/><span class="mono" style="font-size:13px; color:var(--accent);">Tập ${esc(v.number)}</span></div>
         <div class="typo-cat mono">${esc(sec.name)}</div>
       </div>`;

  const stampName = s.spineLabelMode === "dist" && s.distributor ? s.distributor : (s.publisher || "TỦ SÁCH");
  const html = `
    <div class="crumb-bar">
      <button type="button" class="btn btn-sm" id="flipBackSecBtn">← ${esc(sec.name.slice(0, 22))}</button>
      <div style="display:flex; gap:5px;">
        <button type="button" class="btn btn-sm" id="flipPrevBtn" ${prevVol ? "" : "disabled"}>‹ T.${prevVol ? esc(prevVol.number) : ""}</button>
        <button type="button" class="btn btn-sm" id="flipNextBtn" ${nextVol ? "" : "disabled"}>T.${nextVol ? esc(nextVol.number) : ""} ›</button>
      </div>
    </div>

    <div class="flip3d-stage">
      <div class="flip3d-book" id="flip3dBook">
        <div class="flip3d-page">
          <div>
            <div class="flip3d-colophon-head">
              <div class="flip3d-colophon-pub mono">${esc(s.publisher)} · ${esc(sec.name)}</div>
              <div class="flip3d-colophon-title">${esc(s.title)} — ${esc(v.title || `Tập ${v.number}`)}</div>
            </div>
            <div class="flip3d-colophon-rows">
              ${
                s.distributor
                  ? `<div class="flip3d-row">
                       <span>Phát hành</span>
                       <strong>${esc(s.distributor)}</strong>
                     </div>`
                  : ""
              }
              <div class="flip3d-row">
                <span>Ngày mua</span>
                <strong class="mono" id="flipColophonDate">${!v.isLegacy ? esc(fmtDateVNShort(v.date)) : "Mua từ trước"}</strong>
              </div>
              <div class="flip3d-row">
                <span>Giá bìa</span>
                <strong class="mono">${fmtMoney(cp)}</strong>
              </div>
              <div class="flip3d-row">
                <span>Thực chi</span>
                <strong class="mono">${fmtMoney(pp)}${discPct > 0 ? ` (-${discPct}%)` : ""}</strong>
              </div>
            </div>
            ${v.note ? `<div class="flip3d-note-box">${esc(v.note)}</div>` : ""}
          </div>
          <div class="flip3d-stamp mono">${esc(stampName.toUpperCase())}</div>
        </div>

        <div class="flip3d-cover">
          <div class="flip3d-front ${holo ? "is-holo" : ""}">${frontHtml}</div>
          <div class="flip3d-back">
            <div class="mono" style="font-size:10px; letter-spacing:0.08em; text-transform:uppercase; opacity:0.7;">EX LIBRIS</div>
            <div style="font-size:13px; font-weight:700; margin:6px 0;">Tủ Sách</div>
            <div style="font-size:11px; opacity:0.85;">${esc(s.title)}</div>
            <div class="mono" style="font-size:10.5px; margin-top:6px; opacity:0.75;">Tập ${esc(v.number)} · ${esc(s.publisher)}</div>
            ${s.distributor ? `<div class="mono" style="font-size:10px; margin-top:3px; opacity:0.72;">NPH: ${esc(s.distributor)}</div>` : ""}
          </div>
        </div>
      </div>
      <div class="flip3d-hint" id="flip3dHint">Chạm vào bìa sách để lật mở 3D ↻</div>
    </div>

    <div class="modal-actions" style="justify-content:space-between; flex-wrap:wrap;">
      <label class="btn btn-sm" style="margin:0;">
        ${v.image ? "Sửa ảnh" : "Thêm ảnh"}
        <input type="file" id="flipPhotoInput" accept="image/*" style="display:none;" />
      </label>
      <div style="display:flex; gap:6px;">
        <button type="button" class="btn btn-sm" id="flipToggleBtn">Lật mở bìa</button>
        <button type="button" class="btn btn-sm btn-primary" id="flipEditBtn">Sửa tập</button>
      </div>
    </div>`;

  let cleanupFlipKey = null;
  openModal(`${s.title} — ${v.title || `Tập ${v.number}`}`, html, (body) => {
    const bookEl = body.querySelector("#flip3dBook");
    const hintEl = body.querySelector("#flip3dHint");
    const toggleBtn = body.querySelector("#flipToggleBtn");

    const fbRgb = pubFallbackRGB(s.publisher);
    body.classList.add("has-ambient");
    body.style.setProperty("--amb-rgb", fbRgb.join(","));
    if (coverImg) {
      extractDominantColor(coverImg, s.publisher).then((rgb) => {
        if (body.isConnected) body.style.setProperty("--amb-rgb", rgb.join(","));
      });
    }

    const setFlipped = (open) => {
      bookEl.classList.toggle("is-open", open);
      toggleBtn.textContent = open ? "Gập bìa lại" : "Lật mở bìa";
      hintEl.textContent = open ? "Chạm lần nữa để gập bìa lại ↺" : "Chạm vào bìa sách để lật mở 3D ↻";
      if (open) SFX.shelfPull();
      else SFX.close();
    };

    bookEl.addEventListener("click", () => setFlipped(!bookEl.classList.contains("is-open")));
    toggleBtn.addEventListener("click", () => setFlipped(!bookEl.classList.contains("is-open")));

    body.querySelector("#flipBackSecBtn").addEventListener("click", () => openSectionDetail(seriesId, sectionId));
    if (prevVol) {
      body.querySelector("#flipPrevBtn").addEventListener("click", () => openVolumeBookFlip(seriesId, sectionId, prevVol.id));
    }
    if (nextVol) {
      body.querySelector("#flipNextBtn").addEventListener("click", () => openVolumeBookFlip(seriesId, sectionId, nextVol.id));
    }
    body.querySelector("#flipEditBtn").addEventListener("click", () => openVolumeForm(seriesId, sectionId, volId));
    body.querySelector("#flipPhotoInput").addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (!file) return;
      const cropped = await openImageCropper(file, {
        ratio: 2 / 3,
        maxW: 760,
        maxH: 1140,
        quality: 0.85,
        title: `Cắt ảnh tập ${v.number}`,
      });
      if (!cropped) return;
      pushUndo(`đổi ảnh tập ${v.number} (${s.title})`);
      v.image = cropped;
      if (!s.cover) s.cover = cropped;
      saveState();
      refreshBooksLight(seriesId);
      SFX.pop();
      openVolumeBookFlip(seriesId, sectionId, volId);
      showToast(`Đã cập nhật ảnh Tập ${v.number}!`, { undoable: true });
    });

    const onFlipKey = (e) => {
      if (!bookEl.isConnected) return;
      const cropBd = document.getElementById("cropBackdrop");
      if (cropBd && cropBd.classList.contains("open")) return;
      if (e.key === "ArrowLeft" && prevVol) {
        e.preventDefault();
        openVolumeBookFlip(seriesId, sectionId, prevVol.id);
      } else if (e.key === "ArrowRight" && nextVol) {
        e.preventDefault();
        openVolumeBookFlip(seriesId, sectionId, nextVol.id);
      } else if (e.key === " ") {
        e.preventDefault();
        setFlipped(!bookEl.classList.contains("is-open"));
      }
    };
    document.addEventListener("keydown", onFlipKey);
    cleanupFlipKey = () => document.removeEventListener("keydown", onFlipKey);
  }, () => {
    if (typeof cleanupFlipKey === "function") cleanupFlipKey();
  });
}

updateTimelapseBtnLabel();
document.getElementById("openTimelapseBtn")?.addEventListener("click", () => {
  SFX.openBook();
  openTimelapseModal();
});

/* ===== cloud-sync.js (Supabase Auth + Storage Sync + Anti-Wipe Guard & Auto-Backup) ===== */

let _sbClient = null;
let _sbClientKey = "";
let _sbSdkPromise = null;

function loadSupabaseSdk() {
  if (window.supabase && typeof window.supabase.createClient === "function") {
    return Promise.resolve(window.supabase);
  }
  if (_sbSdkPromise) return _sbSdkPromise;
  _sbSdkPromise = new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js";
    s.crossOrigin = "anonymous";
    s.async = true;
    s.onload = () => {
      if (window.supabase && typeof window.supabase.createClient === "function") resolve(window.supabase);
      else {
        _sbSdkPromise = null;
        try { s.remove(); } catch {}
        reject(new Error("Không nạp được Supabase SDK."));
      }
    };
    s.onerror = () => {
      _sbSdkPromise = null;
      try { s.remove(); } catch {}
      reject(new Error("Lỗi mạng khi tải Supabase SDK."));
    };
    document.head.appendChild(s);
  });
  return _sbSdkPromise;
}

async function getSupabaseClient() {
  const url = String(state.cloudUrl || "").trim().replace(/\/+$/, "");
  const key = String(state.cloudAnonKey || "").trim();
  if (!url || !key) return null;
  const sig = url + "|" + key;
  if (_sbClient && _sbClientKey === sig) return _sbClient;
  const sdk = await loadSupabaseSdk();
  if (_sbClient && _sbClient.auth && typeof _sbClient.auth.stopAutoRefresh === "function") {
    try { _sbClient.auth.stopAutoRefresh(); } catch {}
  }
  _sbClient = sdk.createClient(url, key, {
    auth: { persistSession: true, autoRefreshToken: true },
  });
  _sbClientKey = sig;
  return _sbClient;
}

async function dataUrlToBlob(dataUrl) {
  const res = await fetch(dataUrl);
  return await res.blob();
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = reject;
    r.readAsDataURL(blob);
  });
}

function summarizeStateCounts(obj) {
  const series = Array.isArray(obj?.series) ? obj.series : [];
  const vols = series.reduce((sum, s) => {
    const secs = Array.isArray(s?.sections) ? s.sections : [];
    return sum + secs.reduce((a, sec) => a + (Array.isArray(sec?.volumes) ? sec.volumes.length : 0), 0);
  }, 0);
  const giftGroups = Array.isArray(obj?.giftGroups) ? obj.giftGroups : [];
  const gifts = giftGroups.reduce((sum, g) => sum + (Array.isArray(g?.gifts) ? g.gifts.length : 0), 0);
  const pinned = Array.isArray(obj?.pinned) ? obj.pinned.length : 0;
  const isEmpty = series.length === 0 && giftGroups.length === 0 && pinned === 0;
  return { series: series.length, vols, giftGroups: giftGroups.length, gifts, pinned, isEmpty };
}

function fmtCountsBrief(c) {
  const parts = [`${c.series} bộ`, `${c.vols} tập`];
  if (c.gifts > 0) parts.push(`${c.gifts} quà`);
  if (c.pinned > 0) parts.push(`${c.pinned} kèo`);
  return parts.join(" · ");
}

async function fetchCloudJsonSafe(sb, bucketName, path) {
  try {
    const { data, error } = await sb.storage.from(bucketName).download(path);
    if (error || !data) return { ok: false, rawText: "", parsed: null };
    const rawText = await data.text();
    const parsed = JSON.parse(rawText);
    return { ok: true, rawText, parsed };
  } catch {
    return { ok: false, rawText: "", parsed: null };
  }
}

let _cloudModalOpening = false;
async function openCloudSyncModal() {
  if (_cloudModalOpening) return;
  _cloudModalOpening = true;
  try {
    await _openCloudSyncModalInner();
  } finally {
    _cloudModalOpening = false;
  }
}

async function _openCloudSyncModalInner() {
  const modalTok = claimModalOpenToken();
  const hasCfg = Boolean((state.cloudUrl || "").trim() && (state.cloudAnonKey || "").trim());
  if (hasCfg && !modalBackdrop.classList.contains("open")) {
    showToast("Đang kết nối Cloud...", { duration: 4000 });
  }
  let currentUser = null;
  let initErr = "";
  let remoteMeta = null;
  let remoteCounts = null;
  let backupMeta = null;
  let backupCounts = null;

  const bucketName = "tusach-cloud";

  if (hasCfg) {
    try {
      const sb = await getSupabaseClient();
      if (!sb) throw new Error("URL hoặc Anon Key Supabase chưa hợp lệ.");
      const { data } = await sb.auth.getUser();
      currentUser = data?.user || null;
      if (currentUser) {
        const uidPrefix = currentUser.id;
        const [curRes, bakRes] = await Promise.all([
          fetchCloudJsonSafe(sb, bucketName, `${uidPrefix}/state.json`),
          fetchCloudJsonSafe(sb, bucketName, `${uidPrefix}/state.backup.json`),
        ]);
        if (curRes.ok && curRes.parsed) {
          remoteMeta = curRes.parsed;
          remoteCounts = summarizeStateCounts(remoteMeta);
        }
        if (bakRes.ok && bakRes.parsed) {
          backupMeta = bakRes.parsed;
          backupCounts = summarizeStateCounts(backupMeta);
        }
      }
    } catch (e) {
      initErr = e?.message || "Không kết nối được Supabase.";
    }
  }

  const localCounts = summarizeStateCounts(state);
  const lastSyncTxt = state.cloudLastSyncAt
    ? new Date(state.cloudLastSyncAt).toLocaleString("vi-VN")
    : "Chưa đồng bộ lần nào";
  const remoteUpdatedTxt = remoteMeta?.cloudLastSyncAt
    ? new Date(remoteMeta.cloudLastSyncAt).toLocaleString("vi-VN")
    : "";
  const backupUpdatedTxt = backupMeta?.cloudBackupAt || backupMeta?.cloudLastSyncAt
    ? new Date(backupMeta.cloudBackupAt || backupMeta.cloudLastSyncAt).toLocaleString("vi-VN")
    : "";

  const isLocalEmptyButCloudHasData = Boolean(localCounts.isEmpty && remoteCounts && !remoteCounts.isEmpty);
  const isLocalSmallerThanCloud = Boolean(
    remoteCounts &&
      !remoteCounts.isEmpty &&
      !localCounts.isEmpty &&
      (localCounts.series < remoteCounts.series || localCounts.vols < remoteCounts.vols)
  );

  const hasLocalPendingPush = typeof hasLocalUnsyncedCloudChanges === "function" && hasLocalUnsyncedCloudChanges();
  const cloudStatusBannerHtml = currentUser
    ? `<div class="concave-subbox" style="margin-top:8px; padding:8px 9px; font-size:11.5px; line-height:1.5;">
         <div><strong>Máy này:</strong> <span class="mono">${esc(fmtCountsBrief(localCounts))}</span></div>
         <div><strong>Trên Cloud:</strong> <span class="mono">${
           remoteCounts
             ? `${esc(fmtCountsBrief(remoteCounts))}${remoteUpdatedTxt ? ` (${esc(remoteUpdatedTxt)})` : ""}`
             : "Chưa có dữ liệu trên Cloud"
         }</span></div>
       </div>
       ${
         hasLocalPendingPush && !isLocalEmptyButCloudHasData
           ? `<div class="missing-strip" style="margin-top:8px; border-color:var(--forest); border-left-color:var(--forest); background:var(--forest-soft);">
                <strong>Máy này có thay đổi mới chưa đẩy lên Cloud.</strong> Bấm <strong>↑ Đẩy lên Cloud</strong> để đồng bộ sang các máy khác.
              </div>`
           : ""
       }
       ${
         isLocalEmptyButCloudHasData
           ? `<div class="missing-strip" style="margin-top:8px; border-color:var(--danger); border-left-color:var(--danger);">
                <strong>Đã khoá nút Đẩy lên Cloud:</strong> Máy này đang trống (0 bộ) nhưng trên Cloud đang có <strong>${esc(fmtCountsBrief(remoteCounts))}</strong>. Hãy bấm <strong>↓ Tải từ Cloud</strong> để lấy truyện về!
              </div>`
           : isLocalSmallerThanCloud
           ? `<div class="missing-strip" style="margin-top:8px;">
                <strong>Lưu ý:</strong> Máy này đang có ít bộ/tập hơn bản trên Cloud. Kiểm tra kỹ trước khi bấm Đẩy lên.
              </div>`
           : ""
       }`
    : "";

  const authBlockHtml = !hasCfg
    ? `<div class="missing-strip">
         <strong>Chưa kết nối máy chủ Cloud miễn phí (Supabase)</strong>
         <div class="small-muted" style="margin-top:4px;">
           Dán <strong>Project URL</strong> và <strong>Anon Public Key</strong> ở bên dưới để bật Đăng nhập & Đồng bộ nhiều máy (iPhone, iPad, Laptop).
         </div>
       </div>`
    : currentUser
    ? `<div class="quick-box" style="border-color:var(--forest); background:var(--forest-soft);">
         <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
           <div>
             <div style="font-size:13px; font-weight:700; color:var(--forest);">Đã đăng nhập</div>
             <div class="mono" style="font-size:12px; margin-top:2px;">${esc(currentUser.email)}</div>
           </div>
           <button type="button" class="btn btn-sm" id="cloudLogoutBtn">Đăng xuất</button>
         </div>
         <div class="small-muted mono" style="margin-top:6px;">Đồng bộ gần nhất trên máy: ${esc(lastSyncTxt)}</div>
         ${cloudStatusBannerHtml}
         <div style="display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1fr); gap:8px; margin-top:10px;">
           <button type="button" class="btn btn-sm ${isLocalEmptyButCloudHasData ? "" : "btn-primary"}" id="cloudPushBtn" ${
             isLocalEmptyButCloudHasData ? 'style="opacity:0.55;" title="Đã khoá vì máy đang trống"' : ""
           }>↑ Đẩy lên Cloud</button>
           <button type="button" class="btn btn-sm ${isLocalEmptyButCloudHasData ? "btn-primary" : ""}" id="cloudPullBtn">↓ Tải từ Cloud</button>
         </div>
         ${
           backupCounts && !backupCounts.isEmpty
             ? `<div style="margin-top:8px; padding-top:8px; border-top:1px dashed var(--line-strong); display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
                  <div class="small-muted" style="font-size:11px;">
                    Bản dự phòng Cloud gần nhất:<br/>
                    <span class="mono">${esc(fmtCountsBrief(backupCounts))}${backupUpdatedTxt ? ` · ${esc(backupUpdatedTxt)}` : ""}</span>
                  </div>
                  <button type="button" class="btn btn-sm" id="cloudRestoreBackupBtn">↺ Khôi phục bản cũ</button>
                </div>`
             : ""
         }
         <div id="cloudProgBox" class="small-muted mono" style="margin-top:8px; display:none;"></div>
       </div>`
    : `<form id="cloudAuthForm" class="quick-box form-grid" style="gap:9px;">
         <div class="quick-box-title">Đăng nhập / Đăng ký tài khoản</div>
         <div class="field">
           <label>Email</label>
           <input type="email" name="email" required placeholder="ban@email.com" />
         </div>
         <div class="field">
           <label>Mật khẩu (tối thiểu 6 ký tự)</label>
           <input type="password" name="password" required minlength="6" placeholder="••••••" />
         </div>
         <div style="display:flex; gap:8px;">
           <button type="submit" class="btn btn-sm btn-primary" data-authact="login" style="flex:1;">Đăng nhập</button>
           <button type="button" class="btn btn-sm" id="cloudSignUpBtn" style="flex:1;">Đăng ký mới</button>
         </div>
         <div id="cloudAuthStatus" class="small-muted" style="display:none;"></div>
       </form>`;

  const html = `
    <div class="form-grid">
      ${initErr ? `<div class="qc-status-box err">${esc(initErr)}</div>` : ""}
      ${authBlockHtml}

      <details ${hasCfg ? "" : "open"} class="concave-subbox" style="padding:9px 10px;">
        <summary style="font-size:12px; font-weight:600; cursor:pointer;">Cấu hình Supabase Cloud (miễn phí 1GB ảnh)</summary>
        <div class="form-grid" style="margin-top:9px; gap:8px;">
          <div class="small-muted" style="font-size:11.5px; line-height:1.5;">
            1. Tạo project miễn phí tại <a href="https://supabase.com" target="_blank" rel="noopener noreferrer" style="text-decoration:underline; font-weight:600;">supabase.com</a>.<br/>
            2. Vào <strong>Storage → New bucket</strong> tạo bucket tên <code>tusach-cloud</code> (Private).<br/>
            3. Vào <strong>SQL Editor</strong> chạy lệnh tạo quyền cho user tự lưu/đọc thư mục của mình:<br/>
            <code style="display:block; margin-top:4px; padding:6px; background:var(--surface-2); font-size:10.5px; word-break:break-all;">create policy "own_folder" on storage.objects for all to authenticated using (bucket_id = 'tusach-cloud' and (storage.foldername(name))[1] = auth.uid()::text) with check (bucket_id = 'tusach-cloud' and (storage.foldername(name))[1] = auth.uid()::text);</code>
            4. Copy <strong>Project URL</strong> & <strong>anon public key</strong> (Settings → API) dán vào đây:
          </div>
          <div class="field">
            <label>Supabase Project URL</label>
            <input type="url" id="cloudUrlIn" value="${esc(state.cloudUrl || "")}" placeholder="https://xxxx.supabase.co" />
          </div>
          <div class="field">
            <label>Supabase Anon Key</label>
            <input type="text" id="cloudKeyIn" value="${esc(state.cloudAnonKey || "")}" placeholder="eyJhbGciOi..." />
          </div>
          <button type="button" class="btn btn-sm btn-primary" id="saveCloudCfgBtn">Lưu cấu hình Cloud</button>
        </div>
      </details>
    </div>`;

  if (!isModalOpenTokenCurrent(modalTok)) return;
  openModal("Đăng nhập & Đồng bộ Cloud", html, (body) => {
    const saveCfgBtn = body.querySelector("#saveCloudCfgBtn");
    if (saveCfgBtn) {
      saveCfgBtn.addEventListener("click", () => {
        let rawUrl = (body.querySelector("#cloudUrlIn")?.value || "").trim().replace(/\/+$/, "");
        const dashMatch = rawUrl.match(/supabase\.com\/dashboard\/project\/([a-z0-9_-]+)/i);
        if (dashMatch) rawUrl = `https://${dashMatch[1]}.supabase.co`;
        state.cloudUrl = rawUrl;
        state.cloudAnonKey = (body.querySelector("#cloudKeyIn")?.value || "").replace(/\s+/g, "");
        _sbClient = null;
        _sbClientKey = "";
        saveState();
        SFX.success();
        showToast("Đã lưu cấu hình Cloud.");
        openCloudSyncModal();
      });
    }

    const authForm = body.querySelector("#cloudAuthForm");
    if (authForm) {
      const authStatus = body.querySelector("#cloudAuthStatus");
      const setAuthMsg = (msg, isErr = false) => {
        authStatus.style.display = "block";
        authStatus.style.color = isErr ? "var(--danger)" : "var(--forest)";
        authStatus.textContent = msg;
      };
      const runAuth = async (isSignUp) => {
        if (!authForm.reportValidity()) return;
        const fd = new FormData(authForm);
        const email = String(fd.get("email") || "").trim();
        const password = String(fd.get("password") || "");
        setAuthMsg(isSignUp ? "Đang tạo tài khoản..." : "Đang đăng nhập...");
        try {
          const sb = await getSupabaseClient();
          const res = isSignUp
            ? await sb.auth.signUp({ email, password })
            : await sb.auth.signInWithPassword({ email, password });
          if (res.error) throw res.error;
          SFX.success();
          if (isSignUp && !res.data?.session) {
            setAuthMsg("Đăng ký xong! Kiểm tra email xác nhận (hoặc tắt Confirm Email trong Supabase Auth) rồi đăng nhập.");
          } else {
            showToast("Đăng nhập thành công!");
            openCloudSyncModal();
          }
        } catch (err) {
          SFX.error();
          setAuthMsg("Lỗi: " + (err?.message || "Không thể đăng nhập"), true);
        }
      };
      authForm.addEventListener("submit", (e) => {
        e.preventDefault();
        runAuth(false);
      });
      body.querySelector("#cloudSignUpBtn")?.addEventListener("click", () => runAuth(true));
    }

    const logoutBtn = body.querySelector("#cloudLogoutBtn");
    if (logoutBtn) {
      logoutBtn.addEventListener("click", async () => {
        try {
          const sb = await getSupabaseClient();
          await sb.auth.signOut();
          SFX.close();
          showToast("Đã đăng xuất.");
          openCloudSyncModal();
        } catch {}
      });
    }

    const progBox = body.querySelector("#cloudProgBox");
    const setProg = (msg) => {
      if (!progBox) return;
      progBox.style.display = "block";
      progBox.textContent = msg;
    };

    const pushBtn = body.querySelector("#cloudPushBtn");
    const pullBtn = body.querySelector("#cloudPullBtn");
    const restoreBakBtn = body.querySelector("#cloudRestoreBackupBtn");
    let cloudOpBusy = false;
    const setCloudBusy = (busy) => {
      cloudOpBusy = busy;
      if (pushBtn) pushBtn.disabled = busy;
      if (pullBtn) pullBtn.disabled = busy;
      if (restoreBakBtn) restoreBakBtn.disabled = busy;
    };

    const stripMissingImgRefs = (obj, missingSet) => {
      if (!obj || !missingSet || !missingSet.size) return;
      const clean = (ref) =>
        typeof ref === "string" && ref.startsWith("img:") && missingSet.has(ref.slice(4)) ? "" : ref;
      (obj.series || []).forEach((s) => {
        s.cover = clean(s.cover);
        (s.sections || []).forEach((sec) => {
          sec.image = clean(sec.image);
          (sec.volumes || []).forEach((v) => { v.image = clean(v.image); });
        });
      });
      (obj.giftGroups || []).forEach((g) => {
        g.cover = clean(g.cover);
        (g.gifts || []).forEach((it) => { it.image = clean(it.image); });
      });
      (obj.pinned || []).forEach((p) => { p.image = clean(p.image); });
    };

    const pullStateFromPath = async (filePath, triggerBtn, confirmMsg, doneLabel) => {
      if (cloudOpBusy) return;
      if (!(await appConfirm(confirmMsg, { title: "Tải từ Cloud", okText: "Tải & Ghi đè", danger: true }))) return;
      setCloudBusy(true);
      try {
        const sb = await getSupabaseClient();
        if (!sb) throw new Error("URL hoặc Anon Key Supabase chưa hợp lệ.");
        const uidPrefix = currentUser.id;
        setProg("Đang tải dữ liệu từ Cloud...");
        const { data: metaBlob, error: dlErr } = await sb.storage.from(bucketName).download(`${uidPrefix}/${filePath}`);
        if (dlErr) throw dlErr;
        const parsed = JSON.parse(await metaBlob.text());
        const migrated = keepLocalSecrets(migrateStateData(parsed));

        const neededKeys = [...collectReferencedImgKeys(migrated)];
        const localPool = state.images || {};
        const localIdbKeys = await getAllIdbImgKeysSet();
        const embeddedPool = migrated.images && typeof migrated.images === "object" ? migrated.images : {};
        migrated.images = {};

        const todo = [];
        const directToIdb = [];
        neededKeys.forEach((k) => {
          if (localIdbKeys.has(k)) return; // Đã nằm sẵn dưới IndexedDB máy -> không cần tải lại!
          if (localPool[k]) directToIdb.push([k, localPool[k]]);
          else if (embeddedPool[k]) directToIdb.push([k, embeddedPool[k]]);
          else todo.push(k);
        });

        let done = 0;
        let cursor = 0;
        let dlBuf = [];
        const flushDlBuf = async () => {
          if (!dlBuf.length) return;
          const batch = dlBuf;
          dlBuf = [];
          await idbSaveImagesOnly(batch);
          batch.forEach(([k, d]) => {
            savedIdbImgKeys.add(k);
            imgByteSizeMap.set(k, d.length);
          });
        };

        if (directToIdb.length) {
          for (let i = 0; i < directToIdb.length; i += 20) {
            const slice = directToIdb.slice(i, i + 20);
            await idbSaveImagesOnly(slice);
            slice.forEach(([k, d]) => {
              savedIdbImgKeys.add(k);
              imgByteSizeMap.set(k, d.length);
            });
          }
        }

        const missingRemoteKeys = new Set();
        const worker = async () => {
          while (cursor < todo.length) {
            const k = todo[cursor++];
            let imgBlob = null;
            let lastErr = null;
            for (let attempt = 0; attempt < 2; attempt++) {
              const { data, error } = await sb.storage.from(bucketName).download(`${uidPrefix}/images/${k}`);
              if (!error && data) { imgBlob = data; lastErr = null; break; }
              lastErr = error || new Error("Download error");
            }
            if (!imgBlob) {
              const errMsg = String(lastErr?.message || lastErr?.statusCode || "").toLowerCase();
              if (errMsg.includes("404") || errMsg.includes("not found") || errMsg.includes("object not found")) {
                missingRemoteKeys.add(k);
                setProg(`Đang tải ảnh từ Cloud (${++done}/${todo.length})...`);
                continue;
              }
              throw new Error("Lỗi mạng khi tải ảnh từ Cloud — đã huỷ để bảo vệ dữ liệu trên máy.");
            }
            const dataUrl = await blobToDataUrl(imgBlob);
            dlBuf.push([k, dataUrl]);
            if (dlBuf.length >= 12) await flushDlBuf();
            setProg(`Đang tải ảnh từ Cloud (${++done}/${todo.length})...`);
          }
        };
        await Promise.all(Array.from({ length: Math.min(4, todo.length) }, worker));
        await flushDlBuf();
        if (missingRemoteKeys.size > 0) stripMissingImgRefs(migrated, missingRemoteKeys);

        pushUndo(doneLabel);
        invalidateImgBlobCache();
        state = migrated;
        state.cloudLastSyncAt = parsed.cloudLastSyncAt || new Date().toISOString();
        state.cloudSyncedFingerprint = typeof computeDataFingerprint === "function" ? computeDataFingerprint(state) : "";
        setCloudUpdateDot(false);
        pruneUndoImageBank();
        await ensureImgKeysLoaded(collectTopLevelImgKeys(state));
        saveState();
        applyTheme();
        applyFxLevel();
        applyCatVisibility();
        renderAll();
        SFX.success();
        const c = summarizeStateCounts(state);
        setProg(`✓ Đã tải xong ${fmtCountsBrief(c)} từ Cloud!`);
        showToast(`Đã đồng bộ ${fmtCountsBrief(c)} từ Cloud về máy!`, { undoable: true });
        setTimeout(() => {
          if (modalBackdrop.classList.contains("open")) openCloudSyncModal();
        }, 350);
      } catch (err) {
        SFX.error();
        setProg("Lỗi tải Cloud: " + (err?.message || "Chưa có bản sao lưu trên Cloud."));
      } finally {
        setCloudBusy(false);
      }
    };

    if (pushBtn && currentUser) {
      pushBtn.addEventListener("click", async () => {
        if (cloudOpBusy) return;
        setCloudBusy(true);
        try {
          const sb = await getSupabaseClient();
          if (!sb) throw new Error("URL hoặc Anon Key Supabase chưa hợp lệ.");
          const uidPrefix = currentUser.id;
          const nowCounts = summarizeStateCounts(state);

          // Luôn kiểm tra trực tiếp dữ liệu mới nhất trên Cloud trước khi cho phép đẩy
          setProg("Đang kiểm tra dữ liệu hiện tại trên Cloud...");
          const liveRemote = await fetchCloudJsonSafe(sb, bucketName, `${uidPrefix}/state.json`);
          const liveRemoteCounts = liveRemote.ok && liveRemote.parsed ? summarizeStateCounts(liveRemote.parsed) : null;

          // 1. KHOÁ CỨNG: Không bao giờ cho đẩy tủ trống lên đè tủ đang có dữ liệu trên Cloud
          if (nowCounts.isEmpty) {
            SFX.error();
            if (liveRemoteCounts && !liveRemoteCounts.isEmpty) {
              setProg(`Đã chặn đẩy tủ trống! Trên Cloud đang có ${fmtCountsBrief(liveRemoteCounts)} — hãy bấm "↓ Tải từ Cloud".`);
              await appAlert(
                `Máy này đang trống (0 bộ truyện), trong khi trên Cloud đang lưu ${fmtCountsBrief(liveRemoteCounts)}.\n\nNếu muốn lấy truyện về máy này, hãy bấm nút "↓ Tải từ Cloud".`,
                { title: "Đã chặn đẩy tủ trống!", danger: true }
              );
            } else {
              setProg("Tủ sách trên máy đang trống (0 bộ), chưa có gì để đẩy lên Cloud.");
              showToast("Tủ đang trống, chưa có dữ liệu để đẩy lên Cloud.");
            }
            return;
          }

          // 2. HỎI XÁC NHẬN (cảnh báo mạnh nếu máy có ít dữ liệu hơn trên Cloud)
          let confirmText = `Đẩy dữ liệu máy này (${fmtCountsBrief(nowCounts)}) lên Cloud?`;
          if (liveRemoteCounts && !liveRemoteCounts.isEmpty) {
            const lostSeries = nowCounts.series < liveRemoteCounts.series;
            const lostVols = nowCounts.vols < liveRemoteCounts.vols;
            if (lostSeries || lostVols) {
              confirmText =
                `CẢNH BÁO DỮ LIỆU ÍT HƠN CLOUD!\n\n` +
                `• Trên Cloud hiện có: ${fmtCountsBrief(liveRemoteCounts)}\n` +
                `• Máy này hiện có: ${fmtCountsBrief(nowCounts)}\n\n` +
                `Bản cũ trên Cloud sẽ được tự động lưu vào mục Backup trước khi ghi đè. Bạn vẫn chắc chắn muốn đẩy lên?`;
            } else {
              confirmText =
                `Xác nhận đẩy lên Cloud?\n\n` +
                `• Máy này: ${fmtCountsBrief(nowCounts)}\n` +
                `• Bản Cloud hiện tại: ${fmtCountsBrief(liveRemoteCounts)} (sẽ tự lưu vào Backup trước khi ghi đè)`;
            }
          }
          const remoteSyncAt = (liveRemote.ok && liveRemote.parsed && liveRemote.parsed.cloudLastSyncAt) || "";
          if (
            remoteSyncAt &&
            remoteSyncAt > (state.cloudLastSyncAt || "") &&
            !(await appConfirm("Cloud đã được máy khác cập nhật (" + new Date(remoteSyncAt).toLocaleString("vi-VN") + ") sau lần đồng bộ cuối của máy này.\n\nĐẩy lên sẽ GHI ĐÈ thay đổi đó. Nên bấm Huỷ rồi \"↓ Tải từ Cloud\" trước. Vẫn đẩy lên?", { title: "Cloud có bản mới hơn!", okText: "Vẫn đẩy đè", danger: true }))
          ) {
            setProg("Đã huỷ: Cloud có bản mới hơn máy này.");
            return;
          }
          if (!(await appConfirm(confirmText, { title: "Đẩy dữ liệu lên Cloud", okText: "Đẩy lên Cloud", danger: false }))) {
            setProg("Đã huỷ đẩy lên Cloud.");
            return;
          }

          compactImagesInState(state);
          const allImgKeys = [...collectReferencedImgKeys(state)];

          // 3. TẢI TOÀN BỘ ẢNH MỚI LÊN CLOUD TRƯỚC (nếu rớt mạng giữa chừng thì bản backup cũ vẫn nguyên vẹn!)
          setProg("Đang kiểm tra ảnh trên Cloud...");
          const existingSet = new Set();
          let offset = 0;
          while (true) {
            const { data: listed, error: listErr } = await sb.storage
              .from(bucketName)
              .list(`${uidPrefix}/images`, { limit: 1000, offset });
            if (listErr) break;
            const batch = listed || [];
            batch.forEach((f) => existingSet.add(f.name));
            if (batch.length < 1000) break;
            offset += 1000;
          }

          const toUpload = allImgKeys.filter((k) => !existingSet.has(k));
          const missingLocalKeys = new Set();
          let uploadedCount = 0;
          for (let i = 0; i < toUpload.length; i++) {
            const k = toUpload[i];
            setProg(`Đang tải ảnh mới lên Cloud (${i + 1}/${toUpload.length})...`);
            const dataUrl = await getImageDataUrlAsync(k);
            if (!dataUrl) {
              missingLocalKeys.add(k);
              continue;
            }
            const blob = await dataUrlToBlob(dataUrl);
            const { error: upErr } = await sb.storage
              .from(bucketName)
              .upload(`${uidPrefix}/images/${k}`, blob, { upsert: true, contentType: blob.type || "image/jpeg" });
            if (upErr) throw upErr;
            uploadedCount++;
          }

          // 4. XOAY BACKUP (backup -> backup2, liveRemote -> backup) NGAY TRƯỚC KHI GHI ĐÈ state.json
          if (liveRemote.ok && liveRemote.parsed && liveRemoteCounts && !liveRemoteCounts.isEmpty) {
            setProg("Đang lưu bản dự phòng Cloud (state.backup.json)...");
            const backupPayload = {
              ...liveRemote.parsed,
              cloudBackupAt: new Date().toISOString(),
            };
            try {
              const bk = sb.storage.from(bucketName);
              await bk.remove([`${uidPrefix}/state.backup2.json`]);
              await bk.copy(`${uidPrefix}/state.backup.json`, `${uidPrefix}/state.backup2.json`);
            } catch {}
            const backupBlob = new Blob([JSON.stringify(backupPayload)], { type: "application/json" });
            const { error: bakErr } = await sb.storage
              .from(bucketName)
              .upload(`${uidPrefix}/state.backup.json`, backupBlob, { upsert: true, contentType: "application/json" });
            if (bakErr) throw new Error("Không tạo được bản backup Cloud: " + bakErr.message);
          }

          setProg("Đang lưu dữ liệu tủ sách lên Cloud...");
          const metaOnly = structuredClone({ ...state, images: {}, cloudUrl: "", cloudAnonKey: "", cloudLastSyncAt: new Date().toISOString() });
          if (missingLocalKeys.size > 0) stripMissingImgRefs(metaOnly, missingLocalKeys);
          const jsonBlob = new Blob([JSON.stringify(metaOnly)], { type: "application/json" });
          const { error: metaErr } = await sb.storage
            .from(bucketName)
            .upload(`${uidPrefix}/state.json`, jsonBlob, { upsert: true, contentType: "application/json" });
          if (metaErr) throw metaErr;

          state.cloudLastSyncAt = metaOnly.cloudLastSyncAt;
          state.cloudSyncedFingerprint = typeof computeDataFingerprint === "function" ? computeDataFingerprint(state) : "";
          setCloudUpdateDot(false);
          saveState();
          SFX.success();
          setProg(
            `✓ Đã đẩy xong (${uploadedCount} ảnh mới + ${fmtCountsBrief(nowCounts)}` +
              (missingLocalKeys.size ? ` · bỏ ${missingLocalKeys.size} ref ảnh trống` : "") +
              ` · đã tự lưu Backup cũ).`
          );
          showToast("Đã đồng bộ lên Cloud an toàn!");
          setTimeout(() => {
            if (modalBackdrop.classList.contains("open")) openCloudSyncModal();
          }, 450);
        } catch (err) {
          SFX.error();
          setProg("Lỗi đẩy Cloud: " + (err?.message || "Kiểm tra lại bucket & policy tusach-cloud."));
        } finally {
          setCloudBusy(false);
        }
      });
    }

    if (pullBtn && currentUser) {
      pullBtn.addEventListener("click", () => {
        const msg = remoteCounts
          ? `Tải dữ liệu từ Cloud (${fmtCountsBrief(remoteCounts)}) về sẽ ghi đè dữ liệu hiện tại trên máy này (${fmtCountsBrief(localCounts)}). Tiếp tục?`
          : "Tải dữ liệu từ Cloud sẽ ghi đè dữ liệu hiện tại trên máy này. Tiếp tục?";
        pullStateFromPath("state.json", pullBtn, msg, "tải dữ liệu từ Cloud");
      });
    }
    if (restoreBakBtn && currentUser && backupCounts) {
      restoreBakBtn.addEventListener("click", () => {
        const msg =
          `Khôi phục bản dự phòng Cloud trước đó (${fmtCountsBrief(backupCounts)}) về máy này?\n\n` +
          `Dữ liệu hiện tại trên máy sẽ được thay bằng bản backup này (bạn vẫn có thể bấm Hoàn tác nếu đổi ý).`;
        pullStateFromPath("state.backup.json", restoreBakBtn, msg, "khôi phục bản Backup Cloud");
      });
    }
  });
}

let _lastCloudQuietCheckAt = 0;
let _cloudQuietToastShownFor = "";
let _cloudRemoteNewer = false;

function hasLocalUnsyncedCloudChanges() {
  const hasCfg = Boolean((state.cloudUrl || "").trim() && (state.cloudAnonKey || "").trim());
  if (!hasCfg || !state.cloudLastSyncAt) return false;
  if (typeof computeDataFingerprint !== "function") return false;
  const curFp = computeDataFingerprint(state);
  return Boolean(curFp && state.cloudSyncedFingerprint && curFp !== state.cloudSyncedFingerprint);
}

function updateCloudIndicatorDot() {
  const dot = document.getElementById("cloudUpdateDot");
  const btn = document.getElementById("cloudSyncBtn");
  if (!dot) return;
  const localDirty = hasLocalUnsyncedCloudChanges();
  const remoteNewer = Boolean(_cloudRemoteNewer);
  const show = remoteNewer || localDirty;
  dot.classList.toggle("show", show);
  dot.classList.toggle("is-conflict", remoteNewer && localDirty);
  dot.classList.toggle("is-local", !remoteNewer && localDirty);
  if (btn) {
    if (remoteNewer && localDirty) btn.title = "Cloud có bản mới & máy cũng có thay đổi chưa đẩy";
    else if (remoteNewer) btn.title = "Trên Cloud có bản mới hơn — bấm để tải về";
    else if (localDirty) btn.title = "Máy có thay đổi mới chưa đẩy lên Cloud";
    else btn.title = "Đăng nhập & Đồng bộ Cloud";
  }
}

function setCloudUpdateDot(remoteNewer) {
  _cloudRemoteNewer = Boolean(remoteNewer);
  updateCloudIndicatorDot();
}

async function checkCloudFreshnessQuiet(force = false) {
  try {
    const hasCfg = Boolean((state.cloudUrl || "").trim() && (state.cloudAnonKey || "").trim());
    if (!hasCfg || document.hidden || !navigator.onLine) return;
    const now = Date.now();
    if (!force && now - _lastCloudQuietCheckAt < 5 * 60 * 1000) return;
    _lastCloudQuietCheckAt = now;

    const sb = await getSupabaseClient();
    if (!sb) return;
    const { data } = await sb.auth.getSession();
    const user = data?.session?.user;
    if (!user) {
      setCloudUpdateDot(false);
      return;
    }
    const res = await fetchCloudJsonSafe(sb, "tusach-cloud", `${user.id}/state.json`);
    const remoteAt = (res.ok && res.parsed && res.parsed.cloudLastSyncAt) || "";
    const localAt = state.cloudLastSyncAt || "";
    const hasNewer = Boolean(remoteAt && remoteAt > localAt);
    setCloudUpdateDot(hasNewer);
    if (hasNewer && _cloudQuietToastShownFor !== remoteAt && !modalBackdrop.classList.contains("open")) {
      _cloudQuietToastShownFor = remoteAt;
      showToast("Trên Cloud có bản mới hơn — bấm icon Đám mây để tải về!", { duration: 4200 });
    }
  } catch {}
}

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && appReady) {
    setTimeout(() => checkCloudFreshnessQuiet(false), 1800);
  }
});

document.getElementById("cloudSyncBtn")?.addEventListener("click", openCloudSyncModal);
// ============================
// TỐI ƯU PC & IPAD (PHÍM TẮT + CUỘN NGANG BẰNG CON LĂN CHUỘT)
// ============================
document.addEventListener("keydown", (e) => {
  const tag = e.target && e.target.tagName ? e.target.tagName.toLowerCase() : "";
  const isTyping = tag === "input" || tag === "textarea" || tag === "select" || e.target?.isContentEditable;
  const cropBd = document.getElementById("cropBackdrop");
  const isModalOpen = Boolean(
    (modalBackdrop && modalBackdrop.classList.contains("open")) ||
    (cropBd && cropBd.classList.contains("open"))
  );

  // Ctrl+Z / Cmd+Z hoàn tác nhanh trên PC & iPad (khi không đang gõ chữ và không mở modal)
  if ((e.ctrlKey || e.metaKey) && !e.shiftKey && (e.key === "z" || e.key === "Z")) {
    if (!isTyping && !isModalOpen && typeof undoStack !== "undefined" && undoStack.length > 0) {
      e.preventDefault();
      performUndo();
    }
    return;
  }

  if (isTyping || isModalOpen || e.ctrlKey || e.metaKey || e.altKey) return;

  // Nhấn "/" để nhảy ngay vào ô tìm kiếm của tab hiện tại
  if (e.key === "/") {
    const activeView = document.querySelector(".view.active");
    const searchEl = activeView && activeView.querySelector(".search-input");
    if (searchEl) {
      e.preventDefault();
      searchEl.focus();
      searchEl.select?.();
    }
    return;
  }

  // Nhấn 1-4 để chuyển nhanh giữa 4 tab chính
  if (e.key >= "1" && e.key <= "4") {
    const idx = Number(e.key) - 1;
    const btn = tabButtons[idx];
    if (btn) {
      e.preventDefault();
      btn.click();
    }
  }
});

// Hỗ trợ cuộn ngang mượt bằng con lăn chuột trên PC cho dải chip lọc & dải ảnh chọn bộ
document.addEventListener(
  "wheel",
  (e) => {
    if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
    const scroller = e.target && e.target.closest ? e.target.closest(".pin-cover-strip, .chip-row") : null;
    if (!scroller || scroller.scrollWidth <= scroller.clientWidth + 4) return;
    const canLeft = scroller.scrollLeft > 0;
    const canRight = scroller.scrollLeft + scroller.clientWidth < scroller.scrollWidth - 1;
    if ((e.deltaY < 0 && canLeft) || (e.deltaY > 0 && canRight)) {
      e.preventDefault();
      scroller.scrollLeft += e.deltaY;
    }
  },
  { passive: false }
);
/* tusach-extras-v57 */
