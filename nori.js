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
  const nextH = typeof isChiikawaSurface === "function" && isChiikawaSurface() ? 48 : 41;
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
  const groundY = _isCkMain ? 45.0 : 37.5; // khung gọn sát mép trên thanh Tất cả / Truyện / Sách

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
  } else if (_isCkMain) {
    const ckExpr =
      nori.expr === "pet"
        ? "pet"
        : nori.sleepMix > 0.55
        ? "sleep"
        : nori.tiredMix > 0.5
        ? "tired"
        : nori.expr || "normal";
    const showWave =
      (nori.expr === "love" || nori.expr === "gasp" || nori.expr === "happy") &&
      nori.tiredMix < 0.25 &&
      nori.sleepMix < 0.25 &&
      nori.moveMix < 0.3;
    drawChiikawaExactCharacter(ctx, "chiikawa", {
      x: nori.x + wobbleX,
      y: groundY + nori.hopY - moveBob,
      scale: 0.215,
      scaleX,
      scaleY,
      tilt: nori.tilt,
      faceDir: nori.faceDir,
      gait: nori.gait,
      moveMix: nori.moveMix,
      earDroop: nori.sleepMix * 0.45 + nori.tiredMix * 0.72 + nori.moveMix * 0.18 + (nori.expr === "pout" ? 0.16 : 0) + (nori.isPetting ? 0.22 : 0),
      clock: nori.clock,
      expr: ckExpr,
      blink: nori.blinkDur > 0,
      armMode: showWave ? "wave" : "idle",
      showHearts: showWave && nori.expr === "love",
      heartAlpha: Math.min(1, nori.exprTimer * 1.5),
      sleepMix: nori.sleepMix,
      showNightCap: nori.sleepMix > 0.55 && isLateNightHour(),
    });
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
  const isVaderFull = isDarthVaderNori() && !gearDetached && nori.sleepMix < 0.55 && !nori.isPetting;
  const geom = { rx, ry, earDroop, legVis, showArms, armWave, paws, hideEars: isVaderFull };

  if (_isCkMain) {
    // Dùng chung 4 chân múp y hệt Momonga & Nori
    const ckGeom = { rx: rx * 0.96, ry: ry * 1.02, earDroop, legVis, showArms, armWave, paws };
    paintChiikawaUnifiedSilhouette(ctx, "chiikawa", ckGeom, "outline", pal, outlineCol);
    paintChiikawaUnifiedSilhouette(ctx, "chiikawa", ckGeom, "fill", pal, outlineCol);
  } else if (isVaderFull) {
    // Theme Star Wars (Death Star): giáp đen Darth Vader trùm kín toàn thân (cả chân & thân đều là giáp đen)
    const vaderSilPal = { ...pal, body: "#11141C" };
    paintNoriUnifiedSilhouette(ctx, geom, "outline", vaderSilPal, "#4A556B");
    paintNoriUnifiedSilhouette(ctx, geom, "fill", vaderSilPal, "#4A556B");
  } else {
    // PASS 1: VIỀN NGOÀI LIỀN MẠCH TOÀN KHỐI
    paintNoriUnifiedSilhouette(ctx, geom, "outline", pal, outlineCol);

    // PASS 2: TÔ MÀU LÔNG ĐÈ SẠCH ĐƯỜNG GIAO CẮT (KHÔNG SỌC/ĐỐM TRÊN ĐẦU!)
    paintNoriUnifiedSilhouette(ctx, geom, "fill", pal, outlineCol);
  }

  // PASS 3: BỤNG TRẮNG MÚP (ẩn khi giáp Darth Vader trùm kín cả con mèo)
  const faceShift = nori.faceDir * 3.4;
  if (!isVaderFull) {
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

  // PASS 4: KHUÔN MẶT NORI BIỂU CẢM (bỏ qua khi mặt nạ giáp Darth Vader trùm kín toàn thân)
  if (!isVaderFull) {
  const faceY = (_isCkMain ? -ry * 1.05 : -ry * 1.14) + nori.sleepMix * 1.8 + nori.tiredMix * 2.0;
  ctx.save();
  ctx.translate(faceShift, faceY);
  ctx.strokeStyle = pal.mouthLine;
  ctx.fillStyle = pal.eye;

  // Má hồng ửng cute + lông mày cong mảnh chuẩn Chiikawa gốc
  if (_isCkMain && nori.sleepMix < 0.7) {
    drawChiikawaCheeks(ctx, nori.expr === "pout" || nori.expr === "love" || nori.expr === "sparkle" || nori.expr === "chew" || nori.expr === "pet" ? 0.92 : 0.74, 1);
    if (nori.sleepMix < 0.55 && nori.tiredMix < 0.5 && nori.expr !== "pout" && nori.expr !== "pet") {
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
        w: Math.min(spread, openSmile ? 2.25 : 1.9),
        openSmile,
        withChin: !openSmile && !skipChin,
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
  } else if (nori.expr === "happy") {
    ctx.strokeStyle = pal.mouthLine;
    ctx.lineWidth = 1.75;
    ctx.beginPath();
    ctx.arc(-5.8, 0.9, 2.1, 1.15 * Math.PI, 1.85 * Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(5.8, 0.9, 2.1, 1.15 * Math.PI, 1.85 * Math.PI);
    ctx.stroke();
    drawNoriMouthW(_isCkMain ? 0.6 : 0.75, _isCkMain ? 2.28 : 2.7, true);
  } else if (nori.expr === "sparkle") {
    drawNoriEye(-5.8, -0.25, 2.45, 2.7, true);
    drawNoriEye(5.8, -0.25, 2.45, 2.7, true);
    drawNoriMouthW(_isCkMain ? 0.6 : 0.75, _isCkMain ? 2.28 : 2.7, true);
  } else if (nori.expr === "question") {
    if (_isCkMain) {
      drawNoriEye(-5.35, -0.35, 2.32, 2.30, false);
      drawNoriEye(5.35, -0.35, 2.32, 2.30, false);
    } else {
      drawNoriEye(-5.8, -0.2, 2.05, 2.3, false);
      drawNoriEye(5.8, -0.2, 2.05, 2.3, false);
    }
    drawNoriMouthW(_isCkMain ? 0.6 : 0.8, _isCkMain ? 2.22 : 2.7);
  } else if (nori.expr === "blep") {
    ctx.strokeStyle = pal.mouthLine;
    ctx.lineWidth = 1.75;
    ctx.beginPath();
    ctx.moveTo(-7.4, -1.4);
    ctx.lineTo(-4.7, -0.1);
    ctx.lineTo(-7.4, 1.2);
    ctx.stroke();
    drawNoriEye(5.8, -0.2, 2.05, 2.3, false);
    drawNoriMouthW(_isCkMain ? 0.5 : 0.45, _isCkMain ? 1.9 : 2.8, false, true);
    const lick = Math.sin(nori.clock * 14) * (_isCkMain ? 0.3 : 0.4);
    ctx.fillStyle = pal.pink;
    ctx.strokeStyle = pal.mouthLine;
    ctx.lineWidth = _isCkMain ? 1.18 : 1.3;
    ctx.beginPath();
    ctx.ellipse((_isCkMain ? 1.45 : 2.0) + lick, _isCkMain ? 2.0 : 2.5, _isCkMain ? 1.25 : 1.7, _isCkMain ? 1.55 : 2.0, 0.22, 0, Math.PI * 2);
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
    if (_isCkMain) {
      ctx.stroke();
      drawChiikawaMouth(ctx, pal, { type: "frown", my: 0.55 });
    } else {
      ctx.moveTo(-2.2, 2.0);
      ctx.quadraticCurveTo(0, 0.3, 2.2, 2.0);
      ctx.stroke();
    }
  } else if (nori.expr === "gasp") {
    drawNoriEye(-6.0, -0.35, 2.1, 2.4, true);
    drawNoriEye(6.0, -0.35, 2.1, 2.4, true);
    if (_isCkMain) {
      drawChiikawaMouth(ctx, pal, { type: "o", my: 0.5 });
    } else {
      ctx.fillStyle = pal.pink;
      ctx.strokeStyle = pal.mouthLine;
      ctx.lineWidth = 1.45;
      ctx.beginPath();
      ctx.ellipse(0, 2.0, 2.4, 2.9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (nori.expr === "chew") {
    drawNoriEye(-6.1, -0.25, 2.0, 2.2, false);
    drawNoriEye(6.1, -0.25, 2.0, 2.2, false);
    const chY = Math.sin(nori.clock * 14) * 0.65;
    drawNoriMouthW(_isCkMain ? 0.6 + chY * 0.65 : 0.6 + chY, _isCkMain ? 2.22 : 2.5);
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
    } else if (_isCkMain) {
      drawNoriEye(-5.35, -0.35, 2.32, 2.30, false);
      drawNoriEye(5.35, -0.35, 2.32, 2.30, false);
    } else {
      drawNoriEye(-5.8, -0.2, 2.05, 2.3, false);
      drawNoriEye(5.8, -0.2, 2.05, 2.3, false);
    }
    drawNoriMouthW(_isCkMain ? 0.55 : 0.8, _isCkMain ? 2.25 : 2.75);
  }

  if (nori.sleepMix < 0.65) {
    if (!gearDetached) drawNoriSciFiVisor(ctx, nori.clock);
    drawNoriWizardFaceGear(ctx, pal, nori.clock);
  }

  ctx.restore(); // end face
  }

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
    ckExpr = "normal",
    ckArmMode = "idle",
    ckArmSide = 1,
    ckArmPhase = 0,
    ckSweatSide = 0,
    ckYawnOpen = 0,
    ckScale = 0.215,
  } = opts || {};

  const _ckChar = isChiikawaSurface() ? (chiikawaChar || "chiikawa") : null;
  if (_ckChar && typeof drawChiikawaExactCharacter === "function") {
    const ckClk = typeof nori !== "undefined" ? nori.clock : 0;
    drawChiikawaExactCharacter(ctx, _ckChar, {
      x,
      y,
      scale: ckScale,
      scaleX,
      scaleY,
      tilt,
      squash,
      faceDir,
      gait,
      moveMix,
      earDroop,
      clock: ckClk,
      expr: ckExpr,
      armMode: ckArmMode,
      armSide: ckArmSide,
      armPhase: ckArmPhase,
      showShadow,
      sweatSide: ckSweatSide,
      yawnOpen: ckYawnOpen,
    });
    return;
  }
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
  if (_ckChar) {
    const ckClk = typeof nori !== "undefined" ? nori.clock : 0;
    const ckGeom = { rx: rx * 0.96, ry: ry * 1.02, earDroop, legVis: 1, showArms: false, armWave: 0, paws };
    drawChiikawaBackLayer(ctx, _ckChar, ckGeom.rx, ckGeom.ry, outlineCol, ckClk, faceDir || 1, false);
    paintChiikawaUnifiedSilhouette(ctx, _ckChar, ckGeom, "outline", pal, outlineCol);
    if (typeof extraPass === "function") extraPass("outline", pal, outlineCol, ckGeom.rx, ckGeom.ry);
    paintChiikawaUnifiedSilhouette(ctx, _ckChar, ckGeom, "fill", pal, outlineCol);
    if (typeof extraPass === "function") extraPass("fill", pal, outlineCol, ckGeom.rx, ckGeom.ry);
    drawChiikawaHeadMarkings(ctx, _ckChar, ckGeom.rx, ckGeom.ry, faceDir * 3.4, outlineCol, earDroop, false);
  } else if (isVaderFull) {
    const vaderSilPal = { ...pal, body: "#11141C" };
    const geom = { rx, ry, earDroop, legVis: 1, showArms: false, armWave: 0, paws, hideEars: true };
    paintNoriUnifiedSilhouette(ctx, geom, "outline", vaderSilPal, "#4A556B");
    if (typeof extraPass === "function") extraPass("outline", vaderSilPal, "#4A556B", rx, ry);
    paintNoriUnifiedSilhouette(ctx, geom, "fill", vaderSilPal, "#4A556B");
    if (typeof extraPass === "function") extraPass("fill", vaderSilPal, "#4A556B", rx, ry);
  } else {
    const geom = { rx, ry, earDroop, legVis: 1, showArms: false, armWave: 0, paws };
    paintNoriUnifiedSilhouette(ctx, geom, "outline", pal, outlineCol);
    if (typeof extraPass === "function") extraPass("outline", pal, outlineCol, rx, ry);
    paintNoriUnifiedSilhouette(ctx, geom, "fill", pal, outlineCol);
    if (typeof extraPass === "function") extraPass("fill", pal, outlineCol, rx, ry);
  }

  // Vòng lông bụng khác màu y hệt nori.js (ẩn khi giáp Darth Vader trùm kín cả con mèo)
  const faceShift = faceDir * 3.4;
  const clkNow = typeof nori !== "undefined" ? nori.clock : 0;
  if (!isVaderFull) {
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
    if (!skipHat) drawNoriLotrRing(ctx, rx, ry, outlineCol, clkNow, 0);
  } else if (isDarthVaderNori()) {
    drawNoriDarthVaderSuit(ctx, rx, ry, faceShift, outlineCol, clkNow, false, isVaderFull);
  }

  // Khuôn mặt (hạ nhẹ riêng cho Chiikawa & Usagi đúng tỷ lệ đầu mochi Nagano; ẩn khi Vader đeo mũ kín)
  if (!isVaderFull) {
    ctx.save();
    ctx.translate(faceShift, _ckChar === "chiikawa" ? -ry * 1.05 : _ckChar === "usagi" ? -ry * 1.03 : -ry * 1.14);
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
    ctx.restore();
  }

  if (isVaderFull) {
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


// =========================================================================
// SPRITE 1:1 Y XÌ ĐÚC 100% NÉT VẼ GỐC 4 NHÂN VẬT CHIIKAWA · MOMONGA · USAGI · HACHIWARE
// (Tách nền trong suốt khử viền trắng cho cả nền sáng & nền tối + biểu cảm mượt mà)
// =========================================================================
const CHIIKAWA_EXACT_SPRITES = {"chiikawa":{"src":"data:image/webp;base64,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","w":165,"h":174,"ax":82.0,"ay":172.0},"momonga":{"src":"data:image/webp;base64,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","w":202,"h":189,"ax":84.0,"ay":187.0},"usagi":{"src":"data:image/webp;base64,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","w":162,"h":223,"ax":79.5,"ay":221.0},"hachiware":{"src":"data:image/webp;base64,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","w":167,"h":181,"ax":82.5,"ay":179.0}};
const _ckSpriteCache = {};

function getChiikawaExactSprite(charId = "chiikawa") {
  const cid = CHIIKAWA_EXACT_SPRITES[charId] ? charId : "chiikawa";
  let entry = _ckSpriteCache[cid];
  if (!entry) {
    const meta = CHIIKAWA_EXACT_SPRITES[cid];
    const img = new Image();
    img.decoding = "async";
    entry = { img, ready: false, meta };
    img.onload = () => {
      entry.ready = true;
      if (typeof drawNoriScene === "function") {
        try { drawNoriScene(); } catch {}
      }
    };
    img.src = meta.src;
    if (img.complete && img.naturalWidth > 0) entry.ready = true;
    _ckSpriteCache[cid] = entry;
  }
  return entry;
}

// Preload sẵn cả 4 nhân vật ngay khi nạp app để hiển thị tức thì 60fps
["chiikawa", "momonga", "usagi", "hachiware"].forEach((id) => getChiikawaExactSprite(id));

function getChiikawaExactPalette(charId = "chiikawa") {
  const ink = "#362A29";
  if (charId === "usagi") {
    return { id: "usagi", ink, body: "#FDF2D4", pink: "#F28A9E" };
  }
  if (charId === "momonga") {
    return { id: "momonga", ink, body: "#FFFFFF", tail: "#BFE0F0", pink: "#F28A9E" };
  }
  if (charId === "hachiware") {
    return { id: "hachiware", ink, body: "#FFFFFF", blue: "#89A8BD", pink: "#F28A9E" };
  }
  return { id: "chiikawa", ink, body: "#FFFFFF", pink: "#F28A9E" };
}

function drawChiikawaExactCharacter(ctx, charId, opts = {}) {
  const {
    x = 0,
    y = 0,
    scale = 0.215,
    scaleX = 1,
    scaleY = 1,
    tilt = 0,
    squash = 0,
    faceDir = 0,
    lookY = 0,
    gait = 0,
    moveMix = 0,
    clock = 0,
    backView = false,
    expr = "normal",
    blink = false,
    armMode = "idle",
    armPhase = 0,
    showShadow = false,
    showHearts = false,
    heartAlpha = 1,
    sweatSide = 0,
    yawnOpen = 0,
    dizzyShake = false,
    sleepMix = 0,
    showNightCap = false,
  } = opts || {};

  const cid = CHIIKAWA_EXACT_SPRITES[charId] ? charId : "chiikawa";
  const p = getChiikawaExactPalette(cid);
  const ink = p.ink;
  const sp = getChiikawaExactSprite(cid);
  const meta = sp.meta;

  // Nhịp bước lạch bạch dễ thương khi chạy + lắc người nhẹ khi ăn mừng/vẫy
  const waddleTilt = moveMix > 0.02 ? Math.sin(gait) * 0.11 * moveMix : 0;
  const waddleHop = moveMix > 0.02 ? Math.abs(Math.sin(gait)) * 2.0 * moveMix : 0;
  const waveTilt = armMode === "wave" ? Math.sin(clock * 14) * 0.075 : 0;
  const waveHop = armMode === "wave" ? Math.abs(Math.sin(clock * 14)) * 1.4 : 0;
  const flipX = !backView && faceDir < -0.35 && cid === "momonga" ? -1 : 1;

  const effSx = scaleX * flipX * (1 - squash * 0.55);
  const effSy = scaleY * (1 + squash) * (sleepMix > 0.55 ? 0.88 : 1);

  ctx.save();
  ctx.translate(x, y - waddleHop - waveHop);

  if (showShadow) {
    ctx.fillStyle = "rgba(54, 42, 41, 0.20)";
    ctx.beginPath();
    ctx.ellipse(0, 1.4 + waddleHop * 0.35, 14.5 * Math.abs(scaleX), 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.rotate(tilt + waddleTilt + waveTilt);
  ctx.scale(scale * effSx, scale * effSy);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // 1. VẼ NGUYÊN BẢN 1:1 SPRITE TÁCH TỪ ẢNH GỐC (KHÔNG SỬA MỘT NÉT LINE NÀO!)
  if (sp.ready && sp.img.naturalWidth > 0) {
    ctx.imageSmoothingEnabled = true;
    if ("imageSmoothingQuality" in ctx) ctx.imageSmoothingQuality = "high";
    ctx.drawImage(sp.img, -meta.ax, -meta.ay, meta.w, meta.h);
  }

  // Mũ ngủ ban đêm nhỏ xinh nếu ngủ sau 23h
  if (showNightCap) {
    ctx.save();
    const capY = cid === "usagi" ? -156 : -154;
    ctx.translate(-8, capY);
    ctx.rotate(-0.18);
    ctx.fillStyle = "#89A8BD";
    ctx.strokeStyle = ink;
    ctx.lineWidth = 5.4;
    ctx.beginPath();
    ctx.moveTo(-24, 6);
    ctx.quadraticCurveTo(-4, -34, 34, -16);
    ctx.quadraticCurveTo(16, -2, 22, 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.arc(36, -16, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // 2. QUAY LƯNG (Momonga mở tủ / lau kính): che sạch mặt bằng màu lông + vẫy đuôi xanh bông sau lưng!
  if (backView) {
    ctx.fillStyle = p.body;
    ctx.beginPath();
    ctx.ellipse(0, -104, 56, 36, 0, 0, Math.PI * 2);
    ctx.fill();
    if (cid === "momonga") {
      const wag = Math.sin(clock * 11.5) * 0.14;
      ctx.save();
      ctx.translate(0, -34);
      ctx.rotate(wag);
      ctx.fillStyle = p.tail;
      ctx.beginPath();
      ctx.moveTo(0, 12);
      ctx.bezierCurveTo(-48, 8, -56, -54, -22, -88);
      ctx.quadraticCurveTo(0, -104, 22, -88);
      ctx.bezierCurveTo(56, -54, 48, 8, 0, 12);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 5.0;
      [
        [-41, -12, -52, -16], [-45, -34, -56, -40], [-42, -56, -52, -64],
        [-30, -76, -38, -86], [-12, -90, -16, -102], [0, -94, 0, -106],
        [12, -90, 16, -102], [30, -76, 38, -86], [42, -56, 52, -64],
        [45, -34, 56, -40], [41, -12, 52, -16],
      ].forEach(([x1, y1, x2, y2]) => {
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      });
      ctx.restore();
    }
    ctx.restore();
    return;
  }

  // Trái tim bay 2 bên khi tung tim (love)
  if (showHearts && typeof drawNoriHeart === "function") {
    ctx.save();
    ctx.scale(1 / (scale * flipX), 1 / scale);
    const hWave = Math.sin(clock * 16) * 1.6;
    drawNoriHeart(ctx, -16.5, -20 + hWave, 3.0, ink, heartAlpha);
    drawNoriHeart(ctx, 16.5, -20 - hWave, 3.0, ink, heartAlpha);
    ctx.restore();
  }

  // 3. BIỂU CẢM ĐỘNG — CHỈ PHỦ LÊN MẮT / MIỆNG KHI KHÁC TRẠNG THÁI BÌNH THƯỜNG!
  // Trạng thái "normal" (không chớp mắt) giữ 100.000% pixel nguyên bản từ ảnh gốc không đè bất cứ gì!
  const exPos = cid === "momonga" ? 24.5 : cid === "usagi" ? 22.0 : 23.0;
  const eyPos = -109.5;

  // Che đúng vùng mắt (KHÔNG đụng vào 4 gạch má hồng //// ở x=±41 và KHÔNG đụng đốm xanh mũi Momonga ở x=0!)
  const clearEyesOnly = () => {
    ctx.fillStyle = p.body;
    const rxC = cid === "momonga" ? 15.0 : 12.6;
    const ryC = cid === "momonga" ? 13.8 : 11.8;
    ctx.beginPath();
    ctx.ellipse(-exPos, eyPos, rxC, ryC, 0, 0, Math.PI * 2);
    ctx.ellipse(exPos, eyPos, rxC, ryC, 0, 0, Math.PI * 2);
    ctx.fill();
  };

  const clearEyesAndBrows = () => {
    clearEyesOnly();
    ctx.fillStyle = p.body;
    if (cid === "chiikawa" || cid === "hachiware") {
      ctx.fillRect(-30, -132, 18, 12);
      ctx.fillRect(12, -132, 18, 12);
    } else if (cid === "momonga") {
      ctx.fillRect(-20, -128, 12, 10);
      ctx.fillRect(8, -128, 12, 10);
    }
  };

  const clearMouthZone = () => {
    ctx.fillStyle = p.body;
    ctx.beginPath();
    ctx.ellipse(0.5, -90, 15.5, 13.0, 0, 0, Math.PI * 2);
    ctx.fill();
  };

  const drawNaganoMouthW = (my = -94, openSmile = false, skipChin = false) => {
    ctx.strokeStyle = ink;
    if (openSmile) {
      ctx.fillStyle = p.pink;
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(-7.2, my + 5.2);
      ctx.bezierCurveTo(-6.8, my + 16.0, 6.8, my + 16.0, 7.2, my + 5.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.moveTo(0, my - 3.6);
    ctx.lineTo(0, my + 1.5);
    ctx.moveTo(-11.2, my + 2.4);
    ctx.bezierCurveTo(-10.8, my + 10.8, -1.6, my + 10.6, 0, my + 1.5);
    ctx.bezierCurveTo(1.6, my + 10.6, 10.8, my + 10.8, 11.2, my + 2.4);
    ctx.stroke();
    if (!openSmile && !skipChin) {
      ctx.lineWidth = 4.0;
      ctx.beginPath();
      ctx.moveTo(-3.2, my + 14.2);
      ctx.quadraticCurveTo(0, my + 15.8, 3.2, my + 14.2);
      ctx.stroke();
    }
  };

  if (expr === "pet") {
    // Xoa đầu: mắt nhắm lim dim ︶ ︶ + miệng hạ xuống nhẹ phía dưới mắt cực phê!
    clearEyesAndBrows();
    clearMouthZone();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 5.4;
    ctx.beginPath();
    ctx.arc(-exPos, eyPos - 5, 9.5, 0.16 * Math.PI, 0.84 * Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(exPos, eyPos - 5, 9.5, 0.16 * Math.PI, 0.84 * Math.PI);
    ctx.stroke();
    drawNaganoMouthW(-87, false, false);
  } else if (expr === "sleep") {
    clearEyesAndBrows();
    clearMouthZone();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 5.2;
    ctx.beginPath();
    ctx.arc(-exPos, eyPos - 4, 9.2, 0.16 * Math.PI, 0.84 * Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(exPos, eyPos - 4, 9.2, 0.16 * Math.PI, 0.84 * Math.PI);
    ctx.stroke();
    drawNaganoMouthW(-87, false, false);
    const bubR = 8.5 + (Math.sin(clock * 2.4) * 0.5 + 0.5) * 9.0;
    ctx.fillStyle = "rgba(180, 232, 255, 0.62)";
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.arc(17, -90, bubR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (expr === "love") {
    clearEyesAndBrows();
    clearMouthZone();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 5.8;
    ctx.beginPath();
    ctx.moveTo(-exPos - 7, eyPos - 7); ctx.lineTo(-exPos + 5, eyPos); ctx.lineTo(-exPos - 7, eyPos + 7);
    ctx.moveTo(exPos + 7, eyPos - 7); ctx.lineTo(exPos - 5, eyPos); ctx.lineTo(exPos + 7, eyPos + 7);
    ctx.stroke();
    drawNaganoMouthW(-94, true);
  } else if (expr === "happy" || expr === "proud" || expr === "celebrate") {
    clearEyesAndBrows();
    clearMouthZone();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 5.6;
    ctx.beginPath();
    ctx.arc(-exPos, eyPos + 5, 9.5, 1.15 * Math.PI, 1.85 * Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(exPos, eyPos + 5, 9.5, 1.15 * Math.PI, 1.85 * Math.PI);
    ctx.stroke();
    drawNaganoMouthW(-94, true);
  } else if (expr === "blep") {
    // Nháy 1 mắt trái (> o) + lè lưỡi hồng xinh (giữ nguyên mắt phải gốc từ ảnh!)
    ctx.fillStyle = p.body;
    ctx.beginPath();
    ctx.ellipse(-exPos, eyPos, cid === "momonga" ? 15.0 : 12.6, cid === "momonga" ? 13.8 : 11.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 5.6;
    ctx.beginPath();
    ctx.moveTo(-exPos - 7, eyPos - 6); ctx.lineTo(-exPos + 5, eyPos); ctx.lineTo(-exPos - 7, eyPos + 6);
    ctx.stroke();
    const lick = Math.sin(clock * 14) * 1.8;
    ctx.fillStyle = p.pink;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.ellipse(6.5 + lick, -84, 6.0, 7.4, 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (expr === "pout") {
    clearMouthZone();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 5.0;
    ctx.beginPath();
    ctx.moveTo(-8.5, -85);
    ctx.quadraticCurveTo(0, -93, 8.5, -85);
    ctx.stroke();
  } else if (expr === "gasp" || expr === "startled") {
    clearMouthZone();
    ctx.fillStyle = p.pink;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.ellipse(0, -89, 7.0, 8.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (expr === "tired") {
    clearEyesAndBrows();
    clearMouthZone();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 5.2;
    if (yawnOpen > 0.05) {
      if (yawnOpen > 0.35) {
        ctx.beginPath();
        ctx.moveTo(-exPos - 7, eyPos - 6); ctx.lineTo(-exPos + 5, eyPos); ctx.lineTo(-exPos - 7, eyPos + 6);
        ctx.moveTo(exPos + 7, eyPos - 6); ctx.lineTo(exPos - 5, eyPos); ctx.lineTo(exPos + 7, eyPos + 6);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(-exPos, eyPos - 3, 9.0, 0.16 * Math.PI, 0.84 * Math.PI);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(exPos, eyPos - 3, 9.0, 0.16 * Math.PI, 0.84 * Math.PI);
        ctx.stroke();
      }
      ctx.fillStyle = p.pink;
      ctx.lineWidth = 4.6;
      ctx.beginPath();
      ctx.ellipse(0, -87 + yawnOpen * 2, 6.5 + yawnOpen * 6, 4.5 + yawnOpen * 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-exPos - 6, eyPos - 6); ctx.lineTo(-exPos + 6, eyPos + 6);
      ctx.moveTo(-exPos + 6, eyPos - 6); ctx.lineTo(-exPos - 6, eyPos + 6);
      ctx.moveTo(exPos - 6, eyPos - 6); ctx.lineTo(exPos + 6, eyPos + 6);
      ctx.moveTo(exPos + 6, eyPos - 6); ctx.lineTo(exPos - 6, eyPos + 6);
      ctx.stroke();
      const pant = Math.abs(Math.sin(clock * 12));
      ctx.fillStyle = p.pink;
      ctx.lineWidth = 4.6;
      ctx.beginPath();
      ctx.ellipse(0, -86 + pant * 4, 8.2, 7.2 + pant * 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (expr === "dizzy") {
    clearEyesAndBrows();
    clearMouthZone();
    ctx.strokeStyle = ink;
    if (dizzyShake) {
      ctx.lineWidth = 5.6;
      ctx.beginPath();
      ctx.moveTo(-exPos - 7, eyPos - 6); ctx.lineTo(-exPos + 5, eyPos); ctx.lineTo(-exPos - 7, eyPos + 6);
      ctx.moveTo(exPos + 7, eyPos - 6); ctx.lineTo(exPos - 5, eyPos); ctx.lineTo(exPos + 7, eyPos + 6);
      ctx.stroke();
    } else {
      const spinA = clock * 12;
      [-exPos, exPos].forEach((ex, idx) => {
        ctx.save();
        ctx.translate(ex, eyPos);
        ctx.rotate(idx === 0 ? spinA : -spinA);
        ctx.lineWidth = 4.6;
        ctx.beginPath();
        for (let a = 0; a <= Math.PI * 3.1; a += 0.35) {
          const rr = 1.2 + (a / (Math.PI * 3.1)) * 9.2;
          const px = Math.cos(a) * rr, py = Math.sin(a) * rr;
          if (a === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.restore();
      });
    }
    ctx.lineWidth = 4.8;
    ctx.beginPath();
    ctx.moveTo(-10, -89);
    ctx.quadraticCurveTo(-5, -94, 0, -89);
    ctx.quadraticCurveTo(5, -84, 10, -89);
    ctx.stroke();
  } else if (expr === "strain") {
    clearEyesAndBrows();
    clearMouthZone();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 5.6;
    ctx.beginPath();
    ctx.moveTo(-exPos - 7, eyPos - 7); ctx.lineTo(-exPos + 5, eyPos); ctx.lineTo(-exPos - 7, eyPos + 7);
    ctx.moveTo(exPos + 7, eyPos - 7); ctx.lineTo(exPos - 5, eyPos); ctx.lineTo(exPos + 7, eyPos + 7);
    ctx.stroke();
    ctx.lineWidth = 4.8;
    ctx.beginPath();
    ctx.moveTo(-9, -86);
    ctx.quadraticCurveTo(0, -94, 9, -86);
    ctx.stroke();
  } else if (expr === "frugal") {
    clearMouthZone();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4.8;
    ctx.beginPath();
    ctx.moveTo(-10, -89);
    ctx.quadraticCurveTo(-5, -94, 0, -89);
    ctx.quadraticCurveTo(5, -84, 10, -89);
    ctx.stroke();
  } else if (expr === "teary") {
    clearMouthZone();
    ctx.fillStyle = "#7AD8FF";
    ctx.beginPath();
    ctx.arc(-exPos - 3, eyPos + 6.5, 4.8, 0, Math.PI * 2);
    ctx.arc(exPos - 3, eyPos + 6.5, 4.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4.8;
    ctx.beginPath();
    ctx.moveTo(-10, -86);
    ctx.quadraticCurveTo(-5, -93, 0, -88);
    ctx.quadraticCurveTo(5, -93, 10, -86);
    ctx.stroke();
  } else if (expr === "curious") {
    clearMouthZone();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4.8;
    ctx.beginPath();
    ctx.arc(0, -89, 5.5, 0, Math.PI * 2);
    ctx.stroke();
  } else if (blink) {
    // Chớp mắt nhanh: chỉ che đúng 2 tròng mắt, giữ nguyên 100% lông mày, má hồng và miệng gốc!
    clearEyesOnly();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 5.2;
    ctx.beginPath();
    ctx.moveTo(-exPos - 8, eyPos); ctx.lineTo(-exPos + 8, eyPos);
    ctx.moveTo(exPos - 8, eyPos); ctx.lineTo(exPos + 8, eyPos);
    ctx.stroke();
  }

  if (sweatSide) {
    const swX = sweatSide * 54 * flipX;
    const swY = -126 + ((clock * 28) % 18);
    ctx.fillStyle = "#7AD8FF";
    ctx.strokeStyle = "#266899";
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.moveTo(swX, swY - 10);
    ctx.quadraticCurveTo(swX - 8, swY + 4, swX, swY + 9);
    ctx.quadraticCurveTo(swX + 8, swY + 4, swX, swY - 10);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

// Vẽ má hồng ửng + 3 gạch hồng /// chuẩn nét vẽ tay Nagano
function drawChiikawaCheeks(ctx, alpha = 0.72, scale = 1, charId = "") {
  ctx.save();
  const cheekX = charId === "usagi" ? 7.65 : 8.3;
  const cheekY = charId === "usagi" ? 1.45 : 1.8;
  [-cheekX, cheekX].forEach((cx0) => {
    ctx.fillStyle = "#F8A0B2";
    ctx.globalAlpha = alpha * 0.62;
    ctx.beginPath();
    ctx.ellipse(cx0, cheekY, 2.35 * scale, 1.35 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#E87A92";
    ctx.globalAlpha = alpha * 0.92;
    ctx.lineWidth = 0.75;
    [-1.1, 0, 1.1].forEach((dx) => {
      ctx.beginPath();
      ctx.moveTo(cx0 + dx + 0.35, cheekY - 0.8);
      ctx.lineTo(cx0 + dx - 0.35, cheekY + 0.75);
      ctx.stroke();
    });
  });
  ctx.restore();
}

// Vẽ đôi mắt tròn long lanh chuẩn Chiikawa gốc (mảng sáng trắng lớn nửa trên + viền sáng cong mảnh nửa dưới)
function drawChiikawaExactEye(ctx, pal, ex, ey, rX = 2.32, rY = 2.30, sparkly = false) {
  ctx.save();
  ctx.fillStyle = (pal && pal.eye) || "#3D302B";
  ctx.beginPath();
  ctx.ellipse(ex, ey, rX, rY, 0, 0, Math.PI * 2);
  ctx.fill();

  // Mảng phản sáng trắng lớn đặc trưng chiếm nửa trên lòng mắt Chiikawa
  ctx.fillStyle = (pal && pal.eyeShine) || "#FFFFFF";
  ctx.beginPath();
  ctx.ellipse(ex - rX * 0.05, ey - rY * 0.34, rX * 0.62, rY * 0.39, -0.06, 0, Math.PI * 2);
  ctx.fill();

  // Vệt sáng cong mảnh ôm sát viền dưới lòng mắt tạo độ long lanh chuẩn bản gốc
  ctx.strokeStyle = (pal && pal.eyeShine) || "#FFFFFF";
  ctx.lineWidth = sparkly ? 0.72 : 0.62;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(ex, ey + rY * 0.14, rX * 0.62, 0.20 * Math.PI, 0.80 * Math.PI);
  ctx.stroke();

  if (sparkly) {
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.arc(ex + rX * 0.36, ey - rY * 0.02, 0.42, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// Vẽ lông mày đặc trưng từng nhân vật Chiikawa (giữ nét cong mảnh ngắn chuẩn Chiikawa · giữ nguyên Usagi & Momonga)
function drawChiikawaBrows(ctx, charId, inkCol = "#3D302B") {
  ctx.save();
  ctx.strokeStyle = inkCol;
  ctx.lineCap = "round";
  if (charId === "chiikawa") {
    ctx.lineWidth = 1.12;
    ctx.beginPath();
    ctx.moveTo(-6.35, -3.55);
    ctx.quadraticCurveTo(-5.35, -4.15, -4.35, -3.68);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(4.35, -3.68);
    ctx.quadraticCurveTo(5.35, -4.15, 6.35, -3.55);
    ctx.stroke();
  } else if (charId === "usagi") {
    // Lông mày cong mềm nhỏ gọn đúng tỷ lệ mặt Usagi (không phình to chạm đỉnh đầu)
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-6.7, -3.35);
    ctx.quadraticCurveTo(-5.05, -4.35, -3.45, -3.35);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(3.45, -3.35);
    ctx.quadraticCurveTo(5.05, -4.35, 6.7, -3.35);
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

// Bộ miệng chuẩn 100% tỷ lệ Nagano / Chiikawa dùng chung cho toàn bộ nhân vật theme Chiikawa
// (2 bầu tròn ω sâu rõ ∪∪ với tỷ lệ rộng:cao ~2.1:1, nét mảnh 1.22px để thấy rõ khe chữ ω trên màn hình nhỏ)
function drawChiikawaMouth(ctx, pal, opts = {}) {
  const {
    type = "w",
    my = 0.55,
    w = 2.25,
    openSmile = false,
    withChin = false,
  } = opts || {};

  ctx.save();
  ctx.strokeStyle = (pal && pal.mouthLine) || "#3D302B";
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (type === "frown") {
    // Miệng mím へ / ︿ tròn gọn chuẩn Chiikawa lúc dỗi / gồng sức
    const fw = Math.min(w, 1.8);
    ctx.lineWidth = 1.28;
    ctx.beginPath();
    ctx.moveTo(-fw, my + 1.45);
    ctx.quadraticCurveTo(0, my - 0.15, fw, my + 1.45);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (type === "wavy") {
    // Miệng run ﹏ chuẩn Chiikawa lúc hồi hộp / kéo nặng / chóng mặt
    const ww = Math.min(w, 2.1);
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(-ww, my + 1.05);
    ctx.quadraticCurveTo(-ww * 0.5, my + 0.15, 0, my + 1.0);
    ctx.quadraticCurveTo(ww * 0.5, my + 1.85, ww, my + 0.9);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (type === "teary") {
    // Miệng mếu rưng rưng chuẩn Chiikawa / Hachiware lúc khóc nhè
    const tw = Math.min(w, 2.15);
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(-tw, my + 1.65);
    ctx.quadraticCurveTo(-tw * 0.5, my + 0.35, 0, my + 1.15);
    ctx.quadraticCurveTo(tw * 0.5, my + 0.35, tw, my + 1.65);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (type === "o") {
    // Miệng 'o' tròn nhỏ ngạc nhiên chuẩn Chiikawa
    ctx.fillStyle = (pal && pal.pink) || "#FF8599";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(0, my + 1.15, 1.55, 1.9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Riêng Chiikawa (withChin): miệng ω nhỏ gọn + nét cong bé xíu dưới cằm đúng bản gốc
  if (withChin && !openSmile) {
    const sp = Math.max(1.65, Math.min(w, 1.92));
    const dip = sp * 1.08;
    ctx.lineWidth = 1.16;
    ctx.beginPath();
    ctx.moveTo(-sp, my + 0.22);
    ctx.bezierCurveTo(-sp * 1.02, my + dip, -sp * 0.14, my + dip * 0.95, 0, my);
    ctx.bezierCurveTo(sp * 0.14, my + dip * 0.95, sp * 1.02, my + dip, sp, my + 0.22);
    ctx.stroke();
    // Nét môi dưới / cằm bé xíu nằm ngay dưới đỉnh giữa ω
    const chinY = my + dip * 0.78 + 1.38;
    ctx.lineWidth = 0.98;
    ctx.beginPath();
    ctx.moveTo(-0.82, chinY);
    ctx.quadraticCurveTo(0, chinY + 0.36, 0.82, chinY);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Mặc định "w" cho các nhân vật Chiikawa còn lại (Usagi, Hachiware, Momonga, Anoko)
  const sp = Math.max(1.85, Math.min(w, 2.4));
  const dip = sp * 1.26;
  if (openSmile) {
    ctx.fillStyle = (pal && pal.pink) || "#FF8599";
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(-sp * 0.62, my + dip * 0.52);
    ctx.bezierCurveTo(-sp * 0.58, my + dip * 1.42, sp * 0.58, my + dip * 1.42, sp * 0.62, my + dip * 0.52);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.lineWidth = 1.22;
  ctx.beginPath();
  ctx.moveTo(-sp, my + 0.35);
  ctx.bezierCurveTo(-sp * 1.04, my + dip, -sp * 0.14, my + dip * 0.96, 0, my);
  ctx.bezierCurveTo(sp * 0.14, my + dip * 0.96, sp * 1.04, my + dip, sp, my + 0.35);
  ctx.stroke();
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
  if (charId === "chiikawa") {
    // Dáng mochi má phính tròn mềm chuẩn tỷ lệ Nagano riêng cho Chiikawa
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(rx * 0.82, 0, rx * 1.06, -ry * 0.28, rx * 1.02, -ry * 0.92);
    ctx.bezierCurveTo(rx * 0.98, -ry * 1.68, rx * 0.58, -ry * 2.02, 0, -ry * 2.02);
    ctx.bezierCurveTo(-rx * 0.58, -ry * 2.02, -rx * 0.98, -ry * 1.68, -rx * 1.02, -ry * 0.92);
    ctx.bezierCurveTo(-rx * 1.06, -ry * 0.28, -rx * 0.82, 0, 0, 0);
    ctx.closePath();
    return;
  }
  // Dáng tròn bầu mềm chuẩn Nagano cho Usagi / Hachiware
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
  // Chiikawa: 2 tai tròn bé tẹo nhô nhẹ trên đỉnh 2 góc đầu đúng tỷ lệ Chiikawa gốc
  const ex = side * rx * (0.55 + d * 0.04);
  const ey = -ry * 1.95 + d * 1.5;
  ctx.beginPath();
  ctx.ellipse(ex, ey, 2.15, 2.05, side * (0.22 + d * 0.12), 0, Math.PI * 2);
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

// Vẽ nhân vật Chiikawa nằm ngửa làm nũng bằng đúng sprite 1:1 ảnh gốc (lắc lư + cười tít > <)
function drawChiikawaBellyUp(ctx, charId, opts = {}) {
  const x = opts.x ?? 40;
  const y = opts.y ?? 44;
  const clock = opts.clock ?? 0;
  const scaleX = opts.scaleX ?? 1;
  const scaleY = opts.scaleY ?? 1;
  const wiggle = Math.sin(clock * 11.5) * 0.14;
  ctx.save();
  ctx.translate(x, y - 16.5);
  ctx.rotate(Math.PI + wiggle);
  drawChiikawaExactCharacter(ctx, charId || "chiikawa", {
    x: 0,
    y: 16.5,
    scale: 0.205,
    scaleX,
    scaleY,
    clock,
    expr: "love",
  });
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

  drawChiikawaExactCharacter(ctx, charId, {
    x: 0,
    y: 0,
    scale: 0.195,
    scaleX: scaleX * 0.96,
    scaleY: scaleY * 0.92,
    earDroop: 0.42,
    clock,
    expr: "sleep",
    sleepMix: 1,
    showNightCap: typeof isLateNightHour === "function" && isLateNightHour(),
  });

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
  const rx = 15.8;
  const ry = 11.4;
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

  // 4. KHUÔN MẶT ANOKO CHUẨN TẬP 330
  const faceShift = lookDir * 2.6;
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

  // 2 chấm mày nhỏ xíu trên khóe mắt (đặc trưng Tập 330)
  ctx.fillStyle = ink;
  ctx.beginPath();
  ctx.arc(-3.9, -3.7, 0.75, 0, Math.PI * 2);
  ctx.arc(3.9, -3.7, 0.75, 0, Math.PI * 2);
  ctx.fill();

  // Má hồng + 3 gạch /// đậm rõ chuẩn Tập 330
  [-8.7, 8.7].forEach((cx0) => {
    ctx.fillStyle = "#F4B0BC";
    ctx.globalAlpha = isPetting ? 0.85 : 0.74;
    ctx.beginPath();
    ctx.ellipse(cx0, 2.2, 2.35, 1.35, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.85;
    [-1.15, 0, 1.15].forEach((dx) => {
      ctx.beginPath();
      ctx.moveTo(cx0 + dx + 0.4, 1.35);
      ctx.lineTo(cx0 + dx - 0.35, 2.95);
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

      const ix = inward + lookDir * 0.45;
      ctx.fillStyle = pal.iris || "#C2BBC4";
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.arc(ix, 0.15, 2.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Nét cong sáng nhỏ trong tròng giống Tập 330
      ctx.strokeStyle = ink;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.arc(ix + (idx === 0 ? 0.35 : -0.35), 0.75, 0.95, 0.15 * Math.PI, 0.88 * Math.PI);
      ctx.stroke();

      ctx.fillStyle = "rgba(255,255,255,0.75)";
      ctx.beginPath();
      ctx.arc(ix - 0.65, -0.75, 0.55, 0, Math.PI * 2);
      ctx.fill();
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

  if (isCeleb && typeof drawNoriSparkle === "function") {
    drawNoriSparkle(ctx, lx + 14, ly - 18, 3.2, 0.95);
  }
  ctx.restore();
}


function drawExactNoriDefaultFace(ctx, pal, faceDir = 0, blink = false, eyeOverride = null, forceWhiteRim = false) {
  const isCk = pal && pal.id === "chiikawa";
  const isUsagi = pal && pal.id === "usagi";
  if (!isCk && !isUsagi) {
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
    ctx.moveTo(-7.4, 0);
    ctx.lineTo(-4.2, 0);
    ctx.moveTo(4.2, 0);
    ctx.lineTo(7.4, 0);
    ctx.stroke();
  } else {
    const rX = isCk ? 2.32 : isUsagi ? 1.92 : 2.05;
    const rY = isCk ? 2.30 : isUsagi ? 2.12 : 2.3;
    const exOff = isCk ? 5.35 : isUsagi ? 5.05 : 5.8;
    [-exOff, exOff].forEach((ex) => {
      const ey = isCk ? -0.35 : isUsagi ? -0.35 : -0.2;
      if (isCk) {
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
    drawChiikawaMouth(ctx, pal, { type: "w", my: 0.55, w: isCk ? 1.9 : 2.25, withChin: isCk });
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
      const isCkB = isChiikawaSurface();
      const ch = isCkB ? 56 : 50;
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

      const baseGroundY = isCkB ? 52.5 : 44.6;
      const pushGroundY = isCkB ? 52.0 : 44.2;
      const pullGroundY = isCkB ? 51.2 : 43.2;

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
        if (pal && pal.id === "usagi") {
          // Usagi đúng tỷ lệ Nagano: mắt tròn mở sáng (không nhắm tít), miệng cười ω vừa phải tự nhiên
          const rX = 1.92;
          const rY = 2.12;
          [-5.05, 5.05].forEach((ex) => {
            const ey = -0.35;
            c.fillStyle = pal.eye;
            c.beginPath();
            c.ellipse(ex, ey, rX, rY, 0, 0, Math.PI * 2);
            c.fill();
            c.fillStyle = pal.eyeShine || "#FFFFFF";
            c.beginPath();
            c.arc(ex - rX * 0.30, ey - rY * 0.32, 0.65, 0, Math.PI * 2);
            c.fill();
            c.beginPath();
            c.arc(ex + rX * 0.28, ey + rY * 0.32, 0.36, 0, Math.PI * 2);
            c.fill();
          });
          drawChiikawaMouth(c, pal, { type: "w", my: 0.55, w: 2.25 });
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
        c.fillStyle = pal.cheek;
        c.globalAlpha = 0.62;
        c.beginPath();
        c.ellipse(-8.4, 1.7, 2.05, 1.2, 0, 0, Math.PI * 2);
        c.ellipse(8.4, 1.7, 2.05, 1.2, 0, 0, Math.PI * 2);
        c.fill();
        c.globalAlpha = 1;

        const isCkFrugal = pal && pal.id === "chiikawa";
        const rX = isCkFrugal ? 2.32 : 2.0;
        const rY = isCkFrugal ? 2.30 : 2.2;
        [isCkFrugal ? -5.35 : -5.7, isCkFrugal ? 5.35 : 5.7].forEach((ex) => {
          const ey = isCkFrugal ? -0.35 : -0.15;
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
          ckExpr: pm > 0.25 ? "pet" : isStrainMode ? "strain" : "frugal",
          ckArmMode: strainRem > 0.25 ? (isPullMode ? "pull" : "push") : "idle",
          ckSweatSide: pm <= 0.25 && isStrainMode ? (isPullMode ? -1 : 1) : 0,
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
            ckExpr: !isExitingBelly ? "pet" : r < 0.5 ? "normal" : isStrainMode ? "strain" : "teary",
            ckArmMode: upStrainMix > 0.15 ? (isPullMode ? "pull" : "push") : "idle",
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
          ckExpr: activeCount > 0.25 ? "happy" : "normal",
          ckArmMode: blend > 0.08 ? "count" : "idle",
          ckArmPhase: elapsed,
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
          ckExpr: blend < 0.25 ? (isStrainMode ? "strain" : "frugal") : slurpLift > 0.32 ? "gasp" : "teary",
          ckArmMode: blend > 0.1 ? "noodle" : (isPullMode ? "pull" : "push"),
          ckArmSide: cupSide,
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
          ckExpr: "teary",
          ckArmMode: holdMix > 0.08 ? "wallet" : "idle",
          ckArmPhase: elapsed,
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
          y: isCkB ? 52.8 : 46.8,
          clock: budgetCat.clock,
          showShadow: false,
        });
      } else if (r < 0.5) {
        // DƯỚI 50% (TĨNH): Đứng chắc 4 chân bên trong khoang hạn mức, đội SẤP TIỀN xanh cột đai kem gọn gàng trên đầu!
        const catY = groundY;
        drawExactNoriBase(ctx, {
          chiikawaChar: budgetCkChar,
          ckExpr: "normal",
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
          ckExpr: "strain",
          ckArmMode: "pull",
          ckSweatSide: -1,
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
        const billY = catY - Math.cos(pullTiltVal) * (isChiikawaSurface() ? 36.2 : 22.8) - pullSqVal * 12;
        drawThinCashMini(ctx, billX, billY, pullTiltVal * 0.92 + pullHeave * 0.05, propInk, 1.0, 1.0, budgetCat.clock * 5.2);
      } else if (isPushMode) {
        // 50%–~84%: Nori đứng ngay bên phải mép thanh hạn mức, tì cả 2 tay thẳng vào thành thanh đẩy ngược về bên trái, trên đầu vẫn đội tờ tiền mỏng!
        const catX = cx + pushShiftX;
        const catY = pushGroundY - wakeHop;
        drawStrainMarks(catX, catY, 1, pushPulse, 1.0);
        drawExactNoriBase(ctx, {
          chiikawaChar: budgetCkChar,
          ckExpr: "strain",
          ckArmMode: "push",
          ckSweatSide: 1,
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
        const billY = catY - Math.cos(pushTiltVal) * (isChiikawaSurface() ? 36.2 : 22.8) - pushSqVal * 12;
        drawThinCashMini(ctx, billX, billY, pushTiltVal * 0.92 - pushPulse * 0.04, propInk, 1.0, 1.0, budgetCat.clock * 4.8);
      } else {
        // >= 100% (TĨNH): Đứng bên trong khoang hạn mức đỏ, đội ví da rỗng mắt rưng rưng
        drawExactNoriBase(ctx, {
          chiikawaChar: budgetCkChar,
          ckExpr: "teary",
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
      const isCkH = isChiikawaSurface();
      const chH = isCkH ? 48 : 40;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(chH * dpr)) {
        canvas.width = Math.round(cw * dpr);
        canvas.height = Math.round(chH * dpr);
      }
      const ctx = canvas.getContext("2d");
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cw, chH);

      const cx = Math.max(42, Math.min(cw - 130, cw * 0.28));
      const groundY = isCkH ? 44.0 : 35.5;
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
        ckExpr: isPet ? "pet" : isTired ? "tired" : isCeleb ? "celebrate" : "normal",
        ckArmMode: isCeleb ? "wave" : isPet ? "idle" : "type",
        ckArmPhase: tapCycle,
        ckYawnOpen: yawnOpen,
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
  const isCkM = isChiikawaSurface();
  const chM = isCkM ? 50 : 44;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  cvs.width = Math.round(144 * dpr);
  cvs.height = Math.round(chM * dpr);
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
    ctx.clearRect(0, 0, 144, chM);

    const hop = Math.abs(Math.sin(clock * 7.5)) * 4.5;
    const groundY = isCkM ? 45.5 : 39.2;
    const catX = 56;

    drawExactNoriBase(ctx, {
      chiikawaChar: "hachiware",
      ckExpr: "celebrate",
      ckArmMode: "wave",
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
      drawAnokoSearchCharacter(ctx, { x, y: 48, dir, gait, moveMix, lookDir, clock, isPetting, isBlink, tailSide: pauseT > 0 ? -1 : -dir });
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

resizeCatCanvas();
nori.x = getGroupCenterX(filters.bookGroup || "all");
nori.targetX = nori.x;
ensureCatLoop();
/* tusach-nori-v84 */
