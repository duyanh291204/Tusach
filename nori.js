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
  if (hunterStage) hunterStage.style.paddingTop = on ? "" : "0";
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
  if (_isCkMain) {
    const isRollingBelly = nori.bellyMix > 0.02 && nori.sleepMix < 0.25 && nori.tiredMix < 0.25;
    const ckExpr = isRollingBelly && nori.bellyMix > 0.35
      ? "love"
      : nori.expr === "pet"
      ? "pet"
      : nori.sleepMix > 0.55
      ? "sleep"
      : nori.tiredMix > 0.5
      ? "tired"
      : nori.expr || "normal";
    const showWave =
      !isRollingBelly &&
      (nori.expr === "love" || nori.expr === "happy") &&
      nori.tiredMix < 0.25 &&
      nori.sleepMix < 0.25 &&
      nori.moveMix < 0.3;
    drawChiikawaExactCharacter(ctx, "chiikawa", {
      rigId: "chiikawa_main",
      x: nori.x + wobbleX,
      y: groundY + nori.hopY,
      scale: 0.215,
      tilt: nori.tilt * 0.42,
      squash: nori.squash * 0.52,
      faceDir: nori.moveMix > 0.1 ? nori.dir : nori.faceDir,
      lookY: nori.hopY < -1 ? -0.35 : 0,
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
      bellyMix: isRollingBelly ? nori.bellyMix : 0,
      showNightCap: nori.sleepMix > 0.55 && isLateNightHour(),
    });
  } else if (nori.bellyMix > 0.45) {
    const rollP = Math.min(1, (nori.bellyMix - 0.45) / 0.45);
    const bSx = scaleX * (1 + (1 - rollP) * 0.14);
    const bSy = scaleY * (0.86 + rollP * 0.14);
    drawNoriBellyUp(ctx, pal, outlineCol, groundY, wobbleX, bSx, bSy);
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
    ckRigId = null,
    ckSweatSide = 0,
    ckYawnOpen = 0,
    ckScale = 0.215,
    ckSlurpLift = 0,
    ckBellyMix = 0,
  } = opts || {};

  const _ckChar = isChiikawaSurface() ? (chiikawaChar || "chiikawa") : null;
  if (_ckChar && typeof drawChiikawaExactCharacter === "function") {
    const ckClk = typeof nori !== "undefined" ? nori.clock : 0;
    drawChiikawaExactCharacter(ctx, _ckChar, {
      rigId: ckRigId || ("exact_" + _ckChar),
      x,
      y,
      scale: ckScale,
      scaleX,
      scaleY,
      tilt: tilt * 0.55,
      squash: squash * 0.55,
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
      slurpLift: ckSlurpLift,
      bellyMix: ckBellyMix,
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
// BỘ HOẠT ẢNH ANIME CHIIKAWA CHUẨN BƯỚC 2 (5 NHÂN VẬT · 99 SPRITE VẼ TAY RETINA 3X)
// (Chu kỳ chạy 4 frame 3/4 + phanh khựng bụi mực + nằm ngửa ngang đá chân + nhảy Pasta + bay vồ sóc bay!)
// =========================================================================
const CHIIKAWA_ART_ATLASES = {"chiikawa":{"src":"data:image/webp;base64,UklGRmilAQBXRUJQVlA4WAoAAAAQAAAAeAIAxgEAQUxQSPC1AAABFAdtGwlSXP6sd+/un0FETECwuTaU68x9j7HTTvedqFTH9rtJwv+eb32LA0rV4SLbnFOrSbnANmyDYtuwCjsNxRDmbZ53Ytto2y1SodJl7WpXkiQk+dUvL3LzLpVUdGxs8zCqCyHXbWtWxbaFSrah8jbXWWHF1nWrUFBsm1Zjn3XsvPze5l8OCFU3F296KLkeLl4NKx8ng/Fu2LZbqayZvWanWs25bVr1arexE7vY56d92B+6rC72g3MKpnLwBvutqcbDtn7zWG6+aNs2bdu2tpRLKbVNjzW5bNu2bdu2uTF3sG3btm3bely21R7GGLXWVtucjzuEiJgAf9i2rdLS/995Xfe9Zp7nobtDaVTsREHsDkzsVmyx82V358vubsVusUAEbEQkpLt5ZtZa933+MWvWFO/Xr39bREyAP+z/XdtJtu07ylw7nRACKZSAJdLRaDCCdFS8QC5BpBdpJnQsNAsdFIxi7x17bwh22gUhtNBClRJCSSchZa8xxu/3/WOvvZE1fouL+76f5zgiYgL4/+DWoEl9M8BWiwiyzYDhrssCSbJSLRoALTt16GgBqRbf6uSarhEDoFMbQLRaJCgSSPWIBZp1aQOorZIwSMtXkVWgZeeWgJVqCSQp0GrRALZLx4mTx8JFWwxw/NuvfnRMezStDmN052c/PnurMTF0kxg0HTHylNOO7wEj5ZByAJtc+PWMKX8/uo9arQ7vsMXRp5182mEjELpELfqdfPX0cZdun4WpDgHaHnfayaft3x5GUolAM0UDEUklBlsf+/6csWfvBthqcA1GTz/hxFkHbQKn6UQktDo3zrmhGdQdd+6Xs786cShUq0IMmo4YecrIo7pDpAwiUpooNvrvrD8efPyG9wLeEkX/+x1JfnPJANUqELS8O09y9mUT4btHJBj+Hgt/GgZICrFBEAQ2MNbaIAg0hUizE+Yx+SoYqQZD64z7OPAPBzrnhmSD4jadWJw9jYVrH22mphqM1J/7JQvHHAuRJLXWGGOR0hRaSRKLc+azcO0ju0Aq5z3e8efFJHnnqS3RImqtNcZicB9DjNEXMdj+OSauvkaNVoFIMPw9Fk44MQNNITYIrLXGWBsEQaApFNmT5zP5m1s5Z4e2Gfoz43yYD8m7mlipmMVe39Ll8yH5i3E+dIuIXBQyzOfzEZfcV68CQFRVULKKqhRkcTF9PorjOJ9zV0k1SCO/S6Z2u52YTkQYIGoEpRujUiCKM0I2hnGcj/h0vehwIvZp0hWQN6oCoqJIbnHS8SeccMKJx5+8J5JVVQDF9fQJ5LKDoJVyDpctItupncnv1YsAqqJInnryB44//vjjjj/CoaOKCmBljwXM5+M4ysW8DyoVE5GLQpKeJB9tIQJAVEVQsoqqABBj72fMqQ9+9ZtPK+e2DMm0v4NrHEmfD1fsJLZSil2XM3Qk47X84fhWtxjsHYZ5T5JhzMuQtSIoDHY99KCDDz74kPdv3ffQg4eP2AACAGIyMmxeHDHRhf5gmMolPsF1WUnqOn1qCry3AgCKun1OPfGkwhNP3adOBADEqihODaOIhXGOTzSIhpJkn2YYf3XD1rdPyq/l2ahXABh4wLDrJ33/3a+5nPM+aswvHfvDj18csUs9AJgMriCX3T54y813e201528MWyHvvkImIam5n89YYwUAOu637zO/jPvxaUl5YP89t977w/333wgATBDUfc0cE+OQD4hWzGDfMO++OnTAPm80ruV/kDFGURjseujwQ/a9etxvow8fftCBR2wIAQDVDHbN5ePbumSauPvziccgGCHasHku9EzM81lrCoxCFZBUkiDSbQZzTCyyfP8YugQN3zJicsjJ6wvQpOOwne8dO6ExTiTjOI7cnC/HPTxsUEMAtQ8xZFHHSVYq5qz/oGZ2zrxuWAuwLQYd8ODkX6eG9MkMp04ed9ThG7SwgLVdZzFisstzX/hQjn3IPw7MAgieICd1B9ptf/c383IRk12YY1G/etyXp2/ZGthsPpfsh0K5M+RTElTGu720CDuXHB0BZHtseuW3U+OYhUVloJJkKQ9/c9VmHQDcykYW9c7vIlopNHzH/AtNAejua/zk9QVo6DT44B/G/LQy9N6RpPc+n5v12Q8PDhtUb5FpeM2H1wHqW9jzabkreiMg8hhjJof+q+amLpPJCDLGZAKTzWYymWy2TlHUyDlxyKKiz2wD1xUGB8Yxizq3ag9secoH41joXXoWLn330V3bdv2DcTG66AQElQpuZNZBVNbuiCk7P/z9Ahb6uLhn4fzvHt65K3A4IxbP8U4ZSt7iB645FnVGDfSpmBcMOul7Js/95psx3759wmEH3vjt199+NSlm8rgLB95Ndx8CVQnQf4FfuD1sRRr8koWDJ37U7YAXZpCk866QSlKpIiIqJPnlTVt0e5dhMUZ8BZkKGRyY49fNYFUVT3P1Xuh00rtjmey9d1EUee+ZPP/Nh4boJgu5ug4K+Aa/ZvtYNDYotlvsXBHGPFMBoE0rQACLoplsXbOsqMJ0muxdMWZuFXxXWJzPqBgjvn1nI8k4dnHMEn0cxzFJfnnHIroUEe9CpkIKXqZtDi7lsxfeQ5KRc84xrXMuikhywl3bf0KXwvkp7dEwid2WcVJHMQAMOnk/dRELf3j/1NMHo7hA0O6Yk07+5HtHkrP+4pqBogBgmnzD6ARkKhHclHnUISjXToxIF8eO5ZU4duSaiWvoU8R8t4mRylic5911CAAY2XwF37rzBybOfPfzu48+pvh9n370GRPzT9wyjc81qAAuui8pZ6NlQ4DzmGdxH81/7vgzTxj1/cfnPf/SOVc9d8QpJ59y2nHHntQAzQCAwVV0LK5aZg2D647TUpEhfRTGLLsPo4jMMW3My6rhpRwKVckojBzL66IwIhesoU/hHXthgy3nxE4oEHRe7B3pJt65d9dmAExhEASBMcYCQIvOu942wZN0uY1hCgJ7BPOHVqbBnquGNNDnHSsb5T3Tey7cGkGlzuDKvaVA0G4eG0ly5uvHjtg42xKpmzdtud/hV/44nSTX+AtgAaDBtot5nhVqRvgoBT0Z+YikIx2Zi+PYhWH43ej3Pzuj64Z9NpefnU/BzNtaDbrjjBIYOs/K+ihmCddVwyuGRknZs5I+CpnecVoHNNTuy/lzlwSovZZ+2fUHdAAgQcaqigoAqKhoJpMBgA67X7WAnNhKpUCD55gfUamdlr4EH3lW3kW+hOU7VcPSIUjqusSRCz48ZOMmABQ2k9KIAECHDQ9951963pjgIs5v8xIrsq2fZJyGLooTXRTFceSKsnBN46q1r09lauEjb0HTHef5dJ5V6EuIL6oYwctfgvLldz5V3t0qzlD7reT4dpIgaDPq8h4ANFBFWVWtAuh83Xt7QwFATN0MhsdWarflL6EWvf+xo5hKneN5udqEDjP44bkdM4BYa1QFKUVVrTUAgg7Xz1xzfoLvC39m+ywjMnXtVtCnIr33nvSkJ31R55xjWYULtkE3KnbKuVRV7/3SFpAKKXhOTkPq+jwvgw3k6jstnrczgoJkNSKopBgFAEVhgN0X+9mbiq1EcFPmUSqL+QQCVNbgHPo/O8AAUOxwbVsARgXlFjUAeg+tQ2GDd62QJSPhTAAuzzlWc+xKoPDJkzeBe9kA/YNxDcUcDVMpnPX/zVJP5Kf1rBiBa8gPGkQTxFpBFapRg0LFkFmxvxcZVLTBd6RU5lZvBa0Q0OaPPK9uUpBoBZUWg2SP19/S5p9cMMChtceXM7WrKuY5rY3JVM77A14UqUbl+eku4OV2ERdRtBaR9lEIqLht+5X3jzYVKaheQaFKr8ne/ds3MJXxbidWHvF5GFRacQ4b462gBd6JFi00SRreJldsBcU6IOITTMq6vVv41bYIpELOAz9gqibxQ4B3L5vDxBsplajwc3CxUmKAK0n2gVZXssHh5Kz+ALQiAfiElJpi/31HQCskFplnyT2TGtfgWo7ZDjBSc66Fyf8smQbO2QnQiniH13x6sbBa1We/sS3gK+IaDD/g3rWFtXDFD48cASMVMSojfl5189lj2kFqASZ74X1tR0w4vzlMBSJaB99WWLPj398/1ARGKmEEA6+fHc/ZElIDQNC3BfatB0yNBY+9rmehgRHn79cMpgIRoy9eytr7L4ghqICL2PhfrP367RBIBSza3bOGvBi1vYD8uANMuVzEG35BC3/cG1kpXwC5ZhFzZ7c1glo9lF8dZBDUlO9rziaFJjry5WaqZWsw/Y+FpbKinD0apmyuwSE3M5eqcuGSkQikbEbbvMdGvrGRZGpHLU5uzPOLTjBlinjPImatzbuQi/aDlXJZ9HrIc/qIplDUqJVd/iEfHABTQ87jYrYLjXR5vtBCpUwR2z/CtrB2yfz7prBlcg1OFmbWniU6HYGUSdHyY67hBQEEtSw4ai75dSfYsgS8Z5G2aWGei25BuSwG/UY3e2tYRc0Ktpjq+PcWsDXjPC4qSWimb+R9YssTsM1T7KeBmjlja5iyOI9TUmqz/hyGp8FKWRQtv2Ajz4Q1qC2LPl+QY7rBlCHggBUstDEmD4Mpi8XAmQznbYmMoIYDbDsj5vStYWql8ZcwKQ118aLtEZQjYPvHmWmitjltCwTlaNxMKYUWxrE7FbYcatp8xrw/C4GixiWDlh/H/KqzakkN3ruSQiudW3kgrJRmsNF0+rnbIYPaDrDdTHL65gjGMXzE+SxCUz0XbwkpLWDiw0y0MuRHqlpaxEnUQhtjz5EwZciY/3JN49kIBOVVSScKQKVMgEX3ZRG/aYCWEDHpKWbaGXPFQcaWZDFwCt28HRCg1gMMneX5sTE2hmH+bIrSWMfZOzSxpbhm+OeZ1QzG7qamgZTiscnTIrTSOX8igpIs9loYchSsoLxGjaQyRmGMkXLB4oS1OZ6bMel8M/nnLLQ04pzesCVopu4TxvO3R4DaD7D9rJy7uUlSe9Ft8lApNDfk+FaqJUTMyklpp4+4C7QEHyb8nUI7Yz+nC0wJql1+JMdkAkF5BfWApBAIBBai5YLBqQwb+0FSRXySbTWFIV9toZLO4PTV0b/bIcC6MMDJzHFXrLngp1xfhPb6/NrrNCOpPLZZoJmWRuFfXSDpWjiPmZa6+NNuqumM3kb/03oiKKsEGDbhiZaQJLG49oc+uv+PDwFGRMqiVj9k9HlrkRQB+yxZJ7TV53k4NJVig7kxT0UG68agyQNsnLwaasx5XMVEi51z28FKquG/Y6KtIW+CSdVgn1VZTGGeFyFIpegbNsaHwaBksdZaYK95/LMrTJJaTOSBeIp8TAEVq2WA0Y2mOp4DW8y5sbcy0VoXr1oPkkbqRtM/kQmkNLOhLLyGoPVYz5fibTm//vEri5jEkK81E6QM2IOJ1obxgbApXGx+wjZtjdwv3WBSiGZfJ2+BldIKpd0xs7hkI7EomsGZ/KL7tlPI57ftXJdBWSWDG7yf0szoIB6HMtPeiA+KplCMcu7HdlCUbCI0iFM5wNBl4ZPHEE3Br3cjE2128eItVFO4eB2LOY5jAiPFAnZ5sYgxzPFsSWP1NEazNxKLUgXB1jvves83pL8SFsUVLZ4O38TgySS/fv7RXbtDSoPRXlMZXoxsJ+dH3EUxyPtF/dUUUbRb4N1JsChjt5gUVZQENpMlpx0qqUwC3Bz230+ulgKmPlHEKMZ8ASms26sttNc1HoygmBv+EyZaG7upnSAp8J3nnRJISRYnNXqS0YdHQJFWgN23Egy8ZioLb0K2DMjgloiTuqvv0OD4rLQ45iMIkiSQW2J+385oSc6uX/3OERChMsBDrP75/iFzK4OaVuP7R44nteTwBRaa7bk5tIjB31gMivhBxmhSwIyUaW/Es6FFrGw5l7P6waBkg2FfTpr4w9VDWsAivRoAFhh02NXjfvlkC9hyiLabS3ccWgOcH3UnxSTRxVuJTVL8xuhMZlCm/X/jihc2AaAqWWLOvvOBhit+5pojYFDOjotzfD9jtGqci1NWKe2O/RsIkgK8p1/VIB/nhyNIcvgNi0Hez2gDSRCLJ+hvR4AyCpo0ZOsAzaBUsQYwAYBsE4WVcsDgKs+n6t2AFk5sFzVJS3gmMgmBHLDcT2jiVgZFuxfIhQ/v1gQlOhfdt3ffs38m/xoBRVnNuwk+PxxB1WAYvkcxzPmv2xlNyMjFLLQ45LXGJjhMXKJiEGOeqEGCaptxXHaglCNQoE3nLh0AlVISxQBtu3bs2gSw5VDpOo2/9gEAH3AdM23O/ACqANSYNxidgURNhZ70D8mxb72yEZ51ef+fReTyF7vCoszBY57XGls1Lmz0d9N8HB2OTIFKy7lGRfy5OxIb90EptOkFmIQMDnX82whKt7D7Xj952fLfbxoGo2UQxU5X/Lhq4fLXT+2AoAwQfZ08eEDE9MdFjBI3bQtYAEZ6/8mZm0jUMLauHm3v+n41OWuYRYZY9StP89d3ByOoz2QCWxZnM8+J3VC1DQ5aLWqZi+5pMAIgwN7LRUxy8bLdkgL+QJs8F7QXLTBNH6S7E6Y0g31eCZm46h6IlCQq96wgPT35yQEwZTDY3/tHRwFo4QQmNUpDnoQMgAxOIr+FoVwMiu571ukD4eRK8086ux2KZ6QMUodvuHhXqRYX3dm50PKIPzaIJvyHiTbneUWCuvWeo5rEOD8KQQHa/0C/UxkMDl/NOB87F+djPpJVKcXiQcb52MUuynHtkTClKTYnp20EwPXN1kyrI39bRgBom9d8PFJsmQAdDnvsvvueuHwzAFAq6qBRj91//0PXDQKkNIR3yStQrR7r36S2ebfmaAQA0OlbzUbFfnKHggxOS4VGcRQyCVtO57+bQUtRbT6ROcfEOM8rkCnBYud8HDE5z59bqZYk2vINztoJADa8lckujuuEwq6/0G8MUyTgqH9Ws3D+Q+3VotQ62/qeOUyc+0BTaGmmp3j3d4fq6buRtjHPW5AtWP9XmsVp7QsC90na9Zg1AkBOIT8NFCVKgMcZsnjsf+8Jk0ps5h0fsXjIxxFIafY5+ksGbPeQFrNCftMxYdhCTuwOLTFv/V5EhlEUOfLfbaAlzqCZpAujKIrJD1obLcNAcnrHaglu6oNqXMjrkCk4gUmN8n7JLgAU699s2G9dYQDgGPrHbElq2n3PKIWPeDmCVBYbzWacIuL37YyWZOzNzp82YCbbNNu7xv0SziOfEoNCJXuMznkW+phTWhgrCJ5m5Jno83xcA5VIevzKf9avlgYXMtG6+2AKzmabVke8AYDBpHmGfdtECpp96LklSgpwsHc+BUN/P6ykEItRa2Ofwjt3MIJSYDF4Lb824AQ1jDmeknAM/fNGSwk2n+5jFo+js9DlBXuucI5FnZ++IaIEg1uZP6d6LtO2efcmHbMu85cWyKhbzHJctAMsgC6zyG3LcZCL0/HedAhwPSOmiXlIWXZs9O0Bh9KyPE8oqHuA3AUlJfZYQJci5H8wI69jKSOm4IIdkIpUHySvqZ6Lmcy7HFkAwX3MdvFKABYznqEYxZAXIgOg/Z/k4HLstca5dDfCIq3FxjMZp3B+xa5lGZpzGcDo3zKbdmxBp1lkv9KCXeanivllJ1nBjT72aeZsiSiR6sP0l1cLxl6r2bjIv9cCADrPYTHsAgAZnMNEqyN/LgIAHaaQ25Wmmv2CUQrn/t28BCP9prg0Ed+3VspTAExcwGLaeQqg41RyUGmJPRakivydNsiewfNcyDTzt0cnKQuDyx0vq5pdWcQ4F3NIQcep67CYTwIIcDqzWhWyIsjg1LxLEfKr1qqpkMHNbIyLueg8ZFEeAbDRQ6bF/Kt9kQ1TWUopzew2nxrHKfK8HF2ea5MFPi4Wx9M2ysxMkVIoa4tFvLBqpr+o5vnVWyX8sw4jmXAmE3uSQe8HVtInudCt2RsW6dV0eJ0MowTPtU/3h5ZvwiPGTe5Q8E86hZj6WjbGRfL8fWPjeQQXMIqS4hyvQtHwnG2Xc3rV7JSKeW7Ntv9nnMHck1S7/0F6kowdyWUHwqBURfOb5pOkJ+k9/+qv5v+q2Z1Kk5jY75Cjjjz8yF3tHWQce++jmDMPREChHJeTLgzDMCZv67DHOR981ctef9gOYJpum2X+g6p5W1vM8ysHZwv+Xoc5vgkgg7PZ7j1ijNUbuYYkPUnOv2MADEpXYIOLPomYvJpHilFjVP7Pifh6Q8HUNIqmI8cuWb561coV858aeNDvTP52w4xBohiTBAlw3qy1LJxyzEnjlrFw5dxXBkKLbbWE51TNW9f2gBVDmwLoPHcdFvF8ABbTnqSY5c9O+qsEDQAg810ckszzuUfv7NkZsAAkQUSSoArU9el7tQ9Jhu4aJBtJlwFs9G/T8jwSADrNSKHo/GVMz+QlR3bc+7k5s6ffv1cbKEo1gCja7HbmySefNqLVCXl6F0Zx5Mklx0pQZKflvLJqZrR7wLJt6wA0PMds2JUAjIy5jcUoH/LChI5/kUNSBEDzTQ45+oinGZO5vBsCAKIAbGAVYq21AgkCKxAxAPo1hnn6mLecdNHppwzv0QBNRwD4BJNpJxW0+53cOMGYjp8xip0vdBH5hiAIDACVBJEmo85rEIGBEYgi+UTHyHmS9C7knI1hE+Re+suqp9++mENQeCzbdvlLC7DhHXZFjccnzSA3gUkQi7anjV7ClDfVWasKQAIAYhUAjFUAVgCI0ea3kJ7Ff319D6gUGdboHxxwGNumnVCAUXTrJVhcwZxnceeiM2EBNSga4GDyIFhBV0AAMcZkdauljJkyx9sDA0BUHyZvqJq3rjUvdhO7JZzlDeMNCRPuNyvmzx3EAMjcSI4oYnDQ96TPR5Gn58r3rwlEUSjAJs8eXQ9c+uZb1wCyzwW7AQoAgsy+P3lPxlEhufxEaJGtV/OsAacad3LCKd6fKgqotPnCR0yb5wuwKkhZp0c1Nh6lDTjox+MDFRQGuJUh08Zufh8oAINbuGz//x1CXoOgYCTN8n75gQDENl827Ke2KMAxdB8ZKQhw+BqGoWOiz5+NjKBQsd7T8+l+3PdKknzv9NFrufLtTlAA0AD3MmbRKO/WDIcFIGqvc/z4gMOY1Swf8ZCEM8mXxACKDVcxThX5Z2EEKUVxWC5/BNBuDr+okwSxeNJH6fzKDQpE2n/LP9tUzdulB9wqmYIBf2kxKua/nQAgg48xm/VNsZBft1AAFsNWM/Qs6v3qoxAk6WXMn/s9yTWPnTqZ5PIpOY5rjUKrm8+gK0bmOXU9KCAm8zRzpw+YdBuTWSHHdkro/zu/7gCBYsBS51KFfCmdovN9c8nFd/V+kd91E0VCgCcYpnJ+Sf8CxQD66V2qZsvHtdjmo+UnIyjoPE6zUZH/qFWBcbu9QLUp4uXIoLDzBEZD1UAk8wJzTJvnIzYQAIKuS3gi2t/914QdgX7PT/5mII4nR8AAyOB6Rkyd4zEwgEiPX/3USQDc+Gs1mxX5D9pKQecffbwxDEQyzzOXKu+vQIC0oxaRX33smWf+SGSQHOBin0+V5ytZkYIDHa+Ragm4XNq2xRxfJwrA4jYmo0Ieg0LxuI1ik8uNRFBgGh4ib4aBoNNERqliTt8INqHD5OdbK9CmHsYCreugTa98vZdIwo0+TBf686CAwe6Mf94AQIMzmNQoDXkuAgAWtzEeoQawON43xinynNBZTTHVu+jGHAuc8Po/nGOsFDHaaSLzKaJcdCIsAM2+zhX7oVpbbjaNc+F9dUYABNh/eVGTnJ+/XQKiv5zZJMfZrUULMjicfukgMYIOYxmmivhpO1UUmn4toGoFaN62DiIqgIEg4VpGPlWeZ8MA0uQtx5EAELHjsyJGiZuxJQyAAPsv5WcwgJgmt9JFLjGOOGtbGBQVNTe/eFRTBBlgwx9yxyEoAoPB/zKOXWLoeXPGCCDo9g8ndama4F9/s4plPg4PQRYAVFrdwWxSyPebJAVMWytqUcxXYFGopvUPXHsqMoJ2P5QQ8jpkUFwAldbn/jnt0x2tEYhVRaHFJvOdS+OiaBgMjGyT93+tN8BFfIHFqMyPoQpApdV4TusnBlDJXLuMxb/aDIr0FsgC0oAr+EsnNUWg2OwrFl94dZ1RAAYHkbfV2WpBg+OTqGGO4/vUaQEy8nmbfByfIDYBzv2cxSDv12wlJgEZXBD6z0wgVs5jY5wi4tzN1BYxCqi0/oQ/f01uDQOIIFE18z5zzif5OMeXmkBgca3nC/UOAFo4LBc1SUt0GjIozMjd5MPIAlCRje6e9s+/M6f9+dCebWGR3phA0XPjrjBdJ33cAykQoOWxX0/959/pM747tY9AAYjRMZ6HIFM1Me75vG2N/SFINPLahVSDYo5roZoUsGOyKOarECRbHbyc4ZHIiLR9gy4fRt7ThXkfnwaL1Aab/PpWCxz/eV8o0qp0/IEME/OR59ttoVB0n+9X7YJmgHMjfkUxSTg+EE0w0utfztkQAQARoK5FmzYtAgAGJYoa7DSPq44AAoP0BjD1Ldq1aR4AKgAQ4LA17qOmRqsGffiyFLtCPq0ZSAICfL6IRfFjxkoSfPNdts3x8dotYYrA4oko+rGHGoMW9y8hGYV5R648C4oSBW0Ag9IVHV9ZwqIL728NA7ENn5AvInADEDB1hapFpX0sLJID3B3xyRZZAQBVJIoKShar3/CZ328SIyhVDJJVUSiZpmPIC5FF1TqM3lpodsy5G4qiqLpNV6ia47hygFgUDXjryiLWhHw6Kygu2ubvmPcZAwWGPPzhBJL5Dx/fE0ZKgcCI2EBKgQJDLn/r068/f/Otk7YDFMhg+Gq/ckcE6BzwBRaDhPMaVIqodF8a8wjYAgAiIiivYvsT0A5llkIUzeCQtfxrUzHVA/S5U9dmtSmO/xhiDFJ6XMhsThzfAouUTbyCSW1xfsGmMCkgOHTt2pUHIIBaoEWXnfbaZ7uWCosyGkF51QJNWrdr06QJEChgdL2fyLfFYHD3mjUUc0RX7ANFccXVbJzSSzSpkgIYmDKlNzrg7zh3NCyqOjTXcp1Nz/Z/2ADLQRj9L7aNifhrVpHSuWGXqxjjXe7EdDC4l+7njrAQq0g2FtWsCADJWgFUm3xI/2cbIykM9lwex+sYn+PNMEhrmn1NPgTRiuFJruHU4D7y912oMTdjIZNBpX3vP/63lfI8pi9kMSXigu2QxmHc3yi01nueZjSNSuuPvJ/YFRYQUWOMEUG1y8wkAJAMTonDtcdAkVIsrmCjX6f4iC81F0ml2PzfML5TVSvWphq5PuSCXTEa95gxn8kcIX+2/TqI/Ii3LSnJkJALtoZBSo+PMdFe77gXTApY9F0UcsL6CLAO1CyOd271CVCkVm37AkNvST5+pRkM0gfYjzneEmSCdYCxuJGctxVO8w22fJzFmMQnvvrLVXBK+/CJwmxGxAXbIUBq95ioQYzcuQjSwOKwNTn+3AuZ2lPgpNivPQkWJaq0fJ6xIRHndFaLEtU0vYc53iawNWdgrmdu/mAkRhgx7WFmU5RP7YaNcIpdGPOehbRSOHcHBCjhQYpFsT+hBLE4KHactDFgaksCdL97jc+fhoyUAiPNXmAxI+boXWFRsmr2fpKP9oLUmMGmH5C8HnWMssHUe6lih6R5uyEi6u5wU1vVAtEFg5FBKY+oUaeXAAlw0BrHRVcEUKkhE/T6lswdByso3aD+aWYxwUV8pgGKMqpm95/uOW1DaE2pbPEno38ObGllHGiwzZ/WUawQnb/fcO+Mqr6FHZaxGKDKIcigROfmsNh0OGw6wKD3S6T/YUtAyiMikiSFZaLZuYs81xwNIyinQd0320xaX8j8I3WwKKsGOChexaVdoLVkcAuXx28DirGGgOOeLWoElTxvVEt14N3UJRQLKK1ESgnYNyeDYjfWCEo2aHXHTHLNZc1VyqCBtTawBbYwsOVwbfQByR8PhqLMinjUQ8z18fejAyjKG2CDKREXPdEMUksqQ8aT7oGs6lgQ4ib3UKxgye1dR7sqYddVaoLwPDGlwI38NvvN8SEPhJYGBTZ7mSFPhSlJLJKtMRbJVkvrWMp4xW1tEKDsErDdd1i7d48PRCAor8GA3xmO2x0Q1LQguHGh4x3NrMbSwvGiaoaWPCM4dSMuZpsWFj6NoCSPzR9kMsZFvLnemjJAAmSPXeOuTqVGRBRoefmHH378/G4AsMULn3zw8XP7AkZE7sq6Pmo8DhKgki34g9ZSq2KuPbKC8lrd/A/yoQ6wgho3iu1meJ6PGM8h68QOkTwNtUL4siYTlD92FiklNJj+GLNYEke8WS0gZQAy6JDzl6YRJDY7/U8Wrvx65Infz2Xhio/7oeSOG+nu1ywq22DkKkplvYyivGLtG4zfaDABal8DbLXMze2Fj+ZgS7RwF1fJYcoaVRPItX1gSgFa2O4eMokVLiRvgdWuOyCTKYNKv0ZenkKx3y3rDVx/1K8ROf33P5YzcdWff/6+mpwzar2BG7zw/AlXxk2e34qVyji3iQEoV4BdV7s1WyADqNUaUmsBCXAveb1sNIcYsyeqbUwaoeHJ6SQTsdMWCFjvwuVkf7HAhzGnj4IJMmN/bYlyKno38j9SxGI3Mh+FJJfd2gE4LRfGLudHqcFhk0jmoyf6/oXMyPsGFcPGRWtbvwLD1/JZGKwDDaCy0Tz/xVxGc9AaQ0T73zHCVMXj9aJGFH6AIA2A8MicESECe/1kJZlTqUySY/jchlCLM/hTx90uKtc5sElGhjy6gCSnvb07kJUdl9P5mJtJYNDhzF9Z+MM9FRm3MLyqcm7kb5ltErWP0x8KC2Cjs3ZVqRGRbqcdBUDQ8n2+PVujOU6KJWv2mVwpYjYLrXgxXfNTNolPcBb6QoTb45L7aGDuyT2AjMWgBby6y3SWJ8ePWokkQIDBl1xw0Xkb1iGrGRmylM5H3BVWLNDr1IsuuPHKlcnsuJqrBiNAhQNOZbuuteuVTbKv0p8KA8mO47MwUhMS4EFyV7EJ74zGh1HXs9jBVW+JRqUfGfJaus4rf9c6h6uOhHeNBybM/PqdlIoK7/vqVgHUKo6exS+yB+eisvSji3ujQAUwBolioRZnRLFnyJcDMTABkg0wAfIZ7+OqvarAfby2sHe5YHFkjiNggab/5L/sKForr+aXHYVAsd5f/rO5jEWTblMxI+9vE1GtbxjyybyV/+P3zHzIVRfWQ8QYCK5grsfFqzYFYEXrjs9zxQ7mXX9nGUTaT+SKnlZFLIwBxCSKBBYnOqckhecCjYePIRirgASiChjp/Wf/6NHDeZylqSbHiW1FypQ4JOcm9UAgTaZ77gRTE8jI05ymohaXkA+HRpLsgBeyIbwWllrfsSq9iu9kzFvkuPYigNRjdk2h/69aI1D0nZ57ayPzBBf2LwMsruSyjRHYAC2BTEYgEJiMQf1I0pGkkpdOgWsaByeAyRg0yyCrddLip/7PmymG2+FJlopC3gSLMptNfEk+nEFWLvHcsUYsNpvOxXVBBmf73LKN8ZEwCz+hGc4t37cCPzbk43lsvZRPboPzX3iiMwSAxVsWUarJ8xoEKLQbH9Ry0ycYnqHlMLiTa7/dGcA+H923CaDWWGsB3fMNOs+OWjhv//UAF4MxFsDB7z3ZDgI9bnr/NYLhpj7FXNX9MOUi2GcJVzwzCHIseWegNRFg9zX8LgucyRxPQzBS2XrvINWIvH+63kglj32LqhVfznMfGXLWcRZFDTZfQK3FuXm7wiYA2GAO/zkRZdpnpePSV+5+dTk549qDkLjeSa+spvMs3mb/zZfv5zCw98kvxeRbR/ba9+7Y9W+UD+Yw/h81eb92a2jZcOy+xPOPUXLyar5ZJ7UgRq8JeRZ2fST2fL1dYGOBBhdJtsFx7f4SoLLDJApt9E+cRuQo9Iyp5ENSpwliR/2UpZaY0wcWy9qNP3qlN4yUZ+MlPsfCME+u+e7Tr7744vNpEX3eM21W8sW5//ifr7/49O+YPh8xN3UVveu3xAZDg4+yvyIXtYWUjwD7/ePJ03tO4b/9IDUhzzF32NZLycbT20IZccBn+Ny66uLYrfj2dFWU3W3wT/aTFK0pdqRzd6+J5yBBxwPeP14skjM4uUgtEV8MjCQBsBZGUE7R7EuMXBSHjnSxZ3IcOZaoOXPQOPakc2Ts+PAGLUR3YjtpNSGfzqKiAXp8HLmncB05HFoDRgZM49/Zc5h/bwigGHW87Ko3P06pynPRAxft0g6VDNhnDVNKpFZE5iPyzRYUKtILhq+g1hJdgAxSqgjKnMEFLmRx75I9y6nS2bPQO+8j9xIZwwdMmKu5Fh82HgtTEVhclHfPdnso9p9JLahcwWhml6Gz3H+QUdR2syE2++ga1h3xHtSJrYQLOPhhkk8tpVbiOO++yeSc0SujEqhRSeObX7DU4fhrWzVpKmik6zjGxarcO25GCy4M/wGriTl7w4rJZvPilSsYxdO7qzYn2vRLhtGSxSt5vTGo+QatpdSanJu6T9YKKhvw2vOuvHiHM9uideT9HRhw00VbGsTAAdsn0UouRYCqlAweYlgjkR+zQGoAEdstUakk5EtNVSoj2vpJkuEa8k4EzSmGrvWLSXL+JtCac95tsrwyvowAFY8YOPo2ljpCHmgBwIjBnfs+Uw2es1qpVAes7rLE+5pwIQ/DaTLieyx1iFsyDBYVFrQ8/sZbT9xpOuf1Fm/N6Hvk2UffcsOV2xpB7XtMXFZXzDdMFSA0rWY4jmtLFRHHdpRMJmOV4QNmrMpSQegvgkG1WlzBuCZC/1ErWRvBbbdMtIrMFzSQSkEAQHBiY3wnZqqtALuv9WNbo1CwTthgaW1vwlbBQBfcHSIVeL98H1hUqQut77O/+0K+1URRtYJms+hqIOacgQga9fgGUw1S5u8kASqvxqjNyHjGR9A1ZaTzeK7aR+qMMRbrQucmLKntVQRVgoBDmCuI/LPISLUgujct1NJtsZu1KUz1QDCiMfTVF+VPRUCrzm3+NEsFhecig2pV7LGSP2xk1pBm8AHzjyIQrCs9Jqyuy/HF6oEbcTVL13ku2UQsqjdijxVFu8vFy4bDopoVTzNfdRE/hJVm4PCO50vpusJft7RSNTC4nfwBbs2IxVkr+FcLFaw7Q7yEuaaYHyBTPW7UHLa7zLvlw6Go5j58laWrXMj/SkYKRKpEbJs3GfrqCvlNZ1U0HPEptrXLCtduC4PqFdPmO//0jZgaEYPTGrn6QCjWoRHHS6qJ4YmwVYOId65g7iof8hEEqGoX+n7AJN3jYj5fpwqbAQCpDhg0eZt5X0U+z686QFDNPrS+w7Y2ldm/n7eoZoNdFvdPXAneghjgjLX5NfvDYt1yEaMaUi4dA989sDJ8BcMqknX84/redxcE8gTzcbWEXPsMoGKff77BdpyD2oBF/ZvMuarRtfyfyYjobhV5lLm4itq6en8E2k4cuZxrLmkCYyqmiobTI8e70MBUxQaTvaulZRO6ChYHr2Loq6UI/7ABPLpdNfMomXfV4HJceDhEgVactQm+/NB8qQ2oNH2dDKskF968CSK6XcU8RMZV0+YLB6BB68EhK8jvtgFsgpiSJEmgg75mvOz6ds7bAsFujH0tje8uWBz2J8O4OiKu+uQERHS/SnD0v2TsK+bJT3aCEQjqVszZaCPX70tqBEYaLl3COK4CzeTFUxDQ/apy+jSGVaK8/yA06P7APn+S4XmdIABEJchkrBS1mYwGAkDR47/LydUHQR2MVdkghf8/AIp+z5K+GjyfORDwqFEV/W5dSDrnKuI454pWCASwuNdPbHqB+/XaeCtQxVavkYxdRVSF/Of+gEeNYrHtVMZVkXn1Zoio0aDPU478dkNRQNAKAAQpBQBEsy/R873dkFFYazA4TVxYOR/HcQ3BIrvzt3QpvE/j0zi+uiVaHnVKAPS6eV5M+jTex5Er4ZYAGQAG263lubiHHyNoVw2yO72cI106HZIkkgsun4AmoE7NYpPXci6Nc855kt4553yKrN/qQ0SdFpldP8jzXQSiOPX3+6+87XBtUl9fX9+Q3e/Gy996uCVE0T8fzr6+BSzWvQbbpYhZGOaTI+88fQrvnXdhPsxHTFkFjMWOS+mLkVFKpgx5XQYB9aoCvY96dxZdChex1Mi9qAFgscNU/mgH/RseijcEGACDn/nee5/mpa568qLxQHCoNov9V3ufotDl8/mYJfbzILRQq1HU/x6/h4xiIAvXzppdOGfWGpLsW7CR4wWwFutglc2Lucvv+eX3SdNYPHZxFEdhchTFPmbiH5P+iGoJmsUvdMVWrWXKxXEKfxr6ULUogO1WO1eM/On9f71P47hwS1gEuNV92KfnWL7vTuMqQMPdTCP9QxA+cvV+mwLeoeIMDlqTxi1etHihI+nmL1m8NEqReTRCNdAAv/DHtmql6zdhGDLtkrX+iYzA4knvz0EG62BR2YwuwcWD0WdA183vuvmmm2668fYbvmbEEhu56MGbbrn5rPW7bj6frpbU/lYs4gOHvfbci4UvvPLA/jMYJ+V5MZq6AA1srzU+ybvw1iO74WiGPoV30YnIQNByv7oNJnLWllhrgGZN0x/oii37NWWQNr8HoHGoWrXV93RJjgt32mHo9kc9/N/HT9l2xx12HcMoKfPuLZyvSM2vzI1AxmLIcr5838vPPZ/4ygMH/MNbxcDifXIUgnURFBszTvDxnlDAdEVyux122em24U9/9dlnn332yecv7739roMHIbn93GIrKvmrWMirkbbbX4wSfLzyEMTaIOj2l4+LNO6OjPad4+MUzi/dAQESR3HcEBhjzOJJxsWevpS5k+rKQ1vDI2q3+DLNv0id+YD5pMR/rI+6JnPF/sgYOXA5r0La7pN5FxQWr3PqhjDrqrCIe7aJMcY22EJjAQtBtnmzZs2aNW1WBzQHjA1sYLXLXMYJ+vj6FYjRd4pFvM/W2SAxazecwzgh4o9tJFQHI1czV+zgoC4IbmUu9gXexzm+bQIA0EDaDusIwyiNXE5X7NnLBxNZ8Q40qE8eS7OwibXWGmOsDeqzoxj7QX4+xrl6EOByrtobGYP9V/DuoM4Gidmg/z+c10Mkg5f5Q5t1FNTe5/MFcXRsWwhSqjFWjEpRUygQQNDh36TCb7e86zpkcLKPE7xfuzUUkqjW3s8wIeaETrAA+66OXIGL84ciUGl4hQzDqJD8qgu0IFkxTkG7fJFYvnmwpE6l3LKe8wZgi7VFYk4IAEBEAGRweBQlaCrHoIWqToz8vairx5U+PA8WkmjQd5ZnT2Sx/jT/YSvRdZIYjGQuF4ahXzkQivSCEgXJgs7LvSOp7aVPbOAqUPScG/uEeG07CIoGOCVOiuIHxbr6xDS8y3yBD5fvggCKFuf9wuR/bmoNRVExglqRJu8zn5DncaNv1TRA2/w8WqhftMMkRgn5aH8oihtdfyqjAZlPvd6HmhTrzY4X7w10/82t7ghBsqh9lO5yzbR4grwYWaybxbR+iIXLjjKKKtUmzzAkk6QTpzuPChW3sJGkX8PXGzSFSteffJ5k5FZtqBYGWmy/0Oc9XSPfUiOAAF1HXjXmzzfPOmMDQLEuVGw73+c8GfLxDXEMUyE181cbeWcAFPuucRHJHMe2SoUAx8ZxIUtadwIaVK24heHSQ7d/K+br9VoMFjs0utn/feDTKP5zEzXrKCia3Pfxux/duQcg1WKwwwrnSJ67yRi4KrTDeObDKOKcTWCQMsBZjMModLwKAUw02GUJC7/rZRQAJADQvlcTABnFulGx6yx6Ok7dyfWNvIhUKn85Bg4mGhy8kp4Rf9kUgtQGIx1VyZ8husq0w3iGa1eT/24Cg+Ji7HVMPgQW62xFplnLNprJCqo2qD9urX/hwv3QGoE6Ff0/9mT0zMYQpJWg2W3LSS67EkbWDbAYeutcTr6mMxTJJggAyQQW60yLIf+Zy3j0RvAe7siF5PMXj0GAjWKx9beM1z61AQxKDHDgjeSth60XHSpX9P8kJlf+sDsM0oqpv2OZZ/TtsVmD/4dStfnhV1+6VwaK9AK7+ZWXXL0ZLP6f6KrNR1x90bDWUEkFhd388qtGtIbg//e7CZLUVo0BWnbu0LEdYGtJTBFTNRbIdurYuTlgStNAq0JsJggyVqpKVaVsnTt07NCpZfnUJomtGg2Ath07dG4OkXWU1SJG1kUqQLsunQFrqskAfUeedurIIRbBf0AKSzJovs9XM6dM+/myLWFrRwx67XvWaWcd3Qm2ShRNRzw37e9ZHx/UDqakKlWDRGurJ7ZUxNhyiHa4beZvf/41/etj2ml5FFjvzNNOOWOXOgRVosDgq8b/9fv0T3aFlSoxmUwmkOox0G3POP2s007ZGEbXPQb1u1w5aeb0GzYCTPUY9Lh2MkmufmkwwlB80zSNSbRBEJgUgg0/YPKynWBqRQwunByT5NhdEaRqXmIa0R1eY/LXAyHpFB1P6gKpmBHsctrJJ5+2C6BV4iKQbdIUsFKaYnsW3QNlNeh09S8kueaN3WDSaJBsbRAEgU2jaHthI5PPgVaFWBSKrRaDbZ9bysL5F0FlXaPS8smQhfPu7Q1bLSq9xpD5fD7vuGBvhAHOO+fxkkVUFYBivb+Yj1wcxzm3cC+YGlFcTbp8Pt/IuUOhBWJU8B8UYwSAoPkC5sI4jqOQv24ELWEUz4eplKLJM8tIcvnoHaAliZbDOex49udjvnlxd0BLggR7P/nfu2bn3WvNTTlUun9OejqSK46EKRBVVZQqKqICwGjLNxmx8cU7PmaUO0ukClTQ47SRZx8cQEuR50uRQHaaRzKKHeP4EiuyblFt8wLJyfeNI/l1d2OqQ7TJK1wTkaRr5NLXI3jnMXDKQQe+/4BRkyZNmjTu2OHDD90ChWKMxT1s9EwMOW0DmCIqWkUBLmMYeZLMc9lgWGOQOOLgY44+ZtCjjzm4QQBAjLHmOeY8C32On2WsphB0nOmuElshi+F/kWEUheSSw5ApEDVGRUQUgCT6EIJzAzzCVxezcMXzbWBKA+pw+DLm94ctg2j2KYbxczsPOOMvF6/aFhkDQWGnAw866OCDDz54xGEHHTR8xA5IFNEMTmOYu7hPU215zDKf2xumYgbtbv0n9H7V2GNRVESNIkpF1Kio1r/DaPa5/Tce8LRrjPaEqZyoMcaolEFU1RRVVQVgcBnDrw/vZNruPDfiKNjqMNiFoWNyIy8PDTBiq10vvufGhaWUwkQXx/Gq774dtd22TQD0WxGzeCOvlCBJkUH1Wmw0lzGTQ35YHwBNuux1+rfz5ovoEEV+/+OpXYd3ygDYN3Is6iN/AoJUHdbwry6iFVF0GMO88957l2fjdjBirQGAbDZbH/TZoSFbWOcBuNgEuNj6EVniKIo8Z28BUwq0Aceu5JqTpAnKqNiGa1cerwDafu/4cEYgDZvucsFPn//TGPniUW7J91+NvW7YgDoBunzr15wNwBiMzPNLUzFF929IOpLx9VYFooERAPNmr33wQdMfePCebRoaAJg6vdSt/bMPAMhZEb9pgoqrQaKaVGJskBGUGgQZM3AOl3dD4Q7L/G/dYKpC6t5mxKLOL908bPPZa5ZwoAwxds4xcfQlWzb8h2liN6M3tMCg/9M3NJXaEJu9jyGL+zU9dKsLPpjIQi1DVhb+9swu/YJ3GRdjyE9biRZTbN8YR4PFVMY+wLUsmuPDdXUGkA7bbXnSK6+8+saz8/jBq6+++uorb121y4y3RACt4TiUubDQ5/lGE5ESRHF8niuOQgblFH2FPA9W1aLzv37FDk13vvH96UyOXXLMov+8cesuTfciZ0JUYLX1Tz53OGxlRDt8T8759LQbJqz1vEZMEAhQv9Gwa37w+f/22c9+/+57Rw7rmYG+x7UbIVC1aPEFw0NgKmQEvYafe9axfQW2iNqsAID27tVz6/PPOffcc87dsUfv3h0B4HTGV8OKiMUd5D5VgtZ/MS5Gr5+9+jmSpZQifIk+juPYkfk3xtOn8BG3ggGgpvVXXNm9FYNukxilYPj4QzmScexE+BKdc1FE8tcXZjNtxJ97whQL5B6u5VtaEcG2y50r5tyKTWC2uvDRb1jcMWX5wWcP2hQY+1cmDprnOTCl2JNWR/H8ux55crgpA7K/+iWDxQAwciHjx15n8k/vf3rJUcccXXjMURd88smHPzD5tdtX8EZVAMjgUfIqZCpj8CD51jYAmh4xiyt3s0CrA25+ZT7LPfHFY0aSY1sIAAQ4JeQo2MooGq6Z7ElOeWpzWABiAgGC7jtcevZjf/328xwmLp34x1/fXX750A0+4rxNYAAY7EH/pJXqaP4ToxQsSqYk/I/7MHJM71x+YygAi6NDf7k6rXT9MR1JH4Yxyx6HIUuMOK5zMTHS9C9653aEFa2mGMaIKWNef99bc0nGcRwWOkZhcimFLHddPHVvig7m4p+zSCkCoOlvjFm4vHMZJPia77cUBaDYm2tjevLXBw4/qHt9M6Rt2rRJp4MOv/O3mCQbeSBMQSC7rebpFVLpvcDN7Yc6G1hcFPEWbPfoVzETf/rVH7752BOOm/plP/jwEybmcjwHJkG2X8pTKmSkz2iS4WyS/+4AKwqg6U7XvPjzQpZ14d/kzP5FDiPfqq+SFpPSUdrCl9mFcQncvECx/kS/oBsEMmuh28QSotCxsj7KuxImdE9SBXA7Hb2fNRSA1RI84uM09KtJRvnIe5asKu2UycfvTMrBY/5elyTGAIBV3W7cnJn/Tv97/n3ZcmS+5csZTRrBkP7vB/fqrQBUgkzxQEQASNe9jv56Hh1PShCLe6J4VIWyuNrxXlMngLFd1/i/X59NklN/umn/Q1eZv9jJXNyq9V5HvPXLMjLkqCQrI9ZwZGXE4E5yxmV7rXfSz2s5trMA2PWmX5aQpFua++Haq6++LvGaq6+4a9XyPBm72RsmKA6kfyVbJa1+K0HZ5S5avVGB0XvIK2FQGA0a6fCZT1f1Eb/uIAmwbfZ5xzmSngufP6gNqqUTmY6Motiz/FIKqRzSxGwSgPoWLQMAaNqysLWiLOP9nE1gABjs66JHD2umgFprVJFWVdVaBVDf7f7F/tAEDcy3dFdUKIP/cMGmCAAIOuc8yXjZO6f0bIJExfROYV3TXS+etsydkyBGnqEbVRmL/eLc35sBQNOnyBPR6T9/riaZn//lPae16NyA1NKx6dH3fbGMc/snGBxCvlRXFYJWE1ycquvzvFuMQNAjx3l9RM1h49U1GDK4hJGvHR/nTkYGgGK3+/8iPQsdyVmvQnUUBzFK51lxKRzan3UFos0OPeO7pWteO6UrFBWUzFcxj5MCQfbk4wQQFUGZRY0BsNHZTVEY4Mi8W7ENbIUu55LdNKn1YpLTrusPAGpckpheEjEGhcNOawYBoNhyilu5NbQCIk3eIXdDRtVi/fH8+4rpJOPJzxzbPotCk1oBQAfeczREAJG6r9zaXWCqAYrjGNVQHC/YGhYQdFq49HCoMe3wqjs+N4ENZWXrlXS1E/PnFqIADL4hfY7JUUj+sN5OcZyu2p2fmC2w2IvJF8FUQrE/4z97QZEsBhUXg2TB5pMa+QwUFbrV8XFkAEBxwarpd/YGxAjKb4wgWdDuj5BPQlAJtPyCfjsoAIsbGJFc9fGxfQGItSIoUcQEgqKCm/J8q4mRqnBx3M+Z6kl8ymRRqDvsARXYK+eSPzeTVMaUwzX4xDqt6Y9OYgAoBp5y/RI6n8Dlo4+eLyq7SbcyVxTyTCgAkQ4X3n/pY1zB66GVENPsSfJ+lYQgQFVqUCBoMZacO9BKZQx2avQ/dTYGQJp3wJaQxMDypEkqT5CzNzBamRbv862WIoAYe13/SH/HC/aeB10yUVnexRQwi78PhKpUg4/YeoGUWkTHdAFUAAhgFb2+D+kW7QqDSnug9SilGsbRSNSj6MZX5+jpvfvPxs1Q3blhf2Cqx/k1WyVAAAx6PuY3PSGVUGCLf7k0i1qUusc4eiNApSIweIvuCqhg6s5pVnFT/o0tAZjKfMyf+4kCMBzwSP+pDUApaNHY9ppB0AxgKuYaDDtn4TJqLeTcyS9tAaMArIXI42TuhW4QpBR75HEBpATfYPLpj2ZltT7idQFMgQYKjHSOjqcAsFbLu13bRevJu3vUJiCDI1cw/rgzLMovFoNO+TBc/GAAqQGgvl+DHN4PYipjBi93q06DFiiCpqVjPfYZqTAV+Yg8AAIAxiUnJjyMZgVb/DTrhvUQSGWcx+Y3sPrwoACKQsl8uHzckYBBSoMhHNutFO/xzqdZufMvbooAhaIGj8Q5jg9EBbVDH/ZmZrWOfw9vDWsAqLaYSLf44IYGlF8Uff8gX1ofgpo9lZP3BoLK4MBVHNMUtbrVKj6/EbJaLhgcEbl3sqZgSqNhzeqweeSkzWG1Ej603j2fonX52EcPt4ZNQNN9slBBWoutfOOOMKmCG/3h5SxaFz2X7YygAFDZkjleJhZl9x6H3KBaDxlz/FGAgZrME25tmF85+oktoWVSK+fMj/l8U1jUqpUD5pB39YEpn0XDTd/98PzZgdSG1T4/kHOGwki5VNqNZ/5SaII7jVts9zu5/GwEUj4fcIEws3oX863WYpEsVtVYa4qoGUXempE0wY35OVVYfd4v2Q1BAtDsG798e2jZAkafkaisOiLv7QIrpv4VJv8HQXnE4BLm+WJzCVC7gqFzHP/cCLZcGWz6PvkGalfR+yZyztkQLRMMhs3g7P6iBSM06H0fPf8DlXI5hwtyO9NAl+M7rUQLNDBIL6bhC7o/6qEiSQEjf8Z1hQZGXLo3MglGLnIr+pQvYPzvWRIrjyJ+0QlWsf6hH3571NGHH9IKUiZcEYZ8oZka1HKAYbMiTtkEpjwBtphGzti2LlMzUOAako8ppEwW+Ji5oxDUCCyCc6fRXw+RMjX4uBahiT7Pd1sZBQCB9O1/4ZuvnFRgrGJYLo6jKwBVU+D86J+zX2lixCV7wibgKk7oLFIm79e/lv3C6l0jP28PA6B5a1TQ4Crn5p+RhaKmJYsd55B/bQpbI8DmMxjf1xOCGrYBruMaPiaBlMWi75eNfCCrqFljsc0U+uthpEqDtwqVVuZ4LjIAxLZ5OIo9SQACZIZ8SUfyuvWbAQIg4PPsp5URl+4EC0Cw4UfDYVFeF/BXtpUW5vlVW6gEgLXWSlkk0MuZd4fACmrdYpd5Md8UY2UBtpjr/d2AQU2rwX/8Gt6OOimDRZ8fyXsAqR1IBlv8TV6btaoQsPU8FdrpluwDCwTYl4WTnwGAnof8l3Skd5zx5jVbiMDgwJUiZjDPsc1FkCwAYFQWcQgLjYz4WScIRFD2ADuucnw8awxqP8DO8/PRtQ2pyGLTWeS9VgxqXA2uov93GExpBn0nkvdBFTVtsPUfeV6iqSz4je9hoSVcuRMsBHXHXHHBpSf2BYA2E8h8zMI8yStgDKYuUaGhMZ9rUAGggQKAoDzikLWiVjDm+80DRflVO37L6LkWqqhqKRMszmWOO+IFga2mM743MIqaV4NrYjdnCLQUgwE/k3eaQFHjAYYyXL41VuK8v4z9NDXkZ21VUdwCqL/qixl0BY4LXxnRXFTqf8NMU2MeiQBFRbHZPCkvYZvFKrQz5DkIyieq19MvaQqDksUUSLkKjZQBQYtH2fjbilKWW5/J5Ot1GYN1oFgZ6/l9RiSdwaBJ9HcFgUHNB3Kd91M3NCsI2HltEluYiy5BAEiQCTLWCAqbrn9VRNK7L7esA5DFqcy01bvZm4ktEsjQ+R8mz2zsNZpoqItWHIGgbAZbrslF+8KiVAMARlFuDdQAUClN0X6S4wvxHCnuZTx/IAJUu1QDqhv+4eO7YFKpNv2AvNsYRe2LwbOebycKfN8v2KaxEaf2gUF6EWBU7CLeC4iRANvN12IMIz6MoEgGh/l/zrccBZ/jOpoaclxraLnUvkL/kihKFdStd9TbC+Ys2wVaWuLBaO6s+Z8d3RXltNh1ZfT44USGc6DPrdoaBuWUDeFWQQQIcGAYLdtKJI3FJcz93QEG60IrG0/xD2+JZ3nsnEWtYZ4XSimAGrzgoln9YADYzH/ZprXOzdscNkEy5kb/+NGapelM+y8XsYU5nmJNmRSn5d0vbVCS6MavLCWXzH9vY0hpwWkfLFq+hJxzbReRksTinrD/TuTYrG/T3Q5FeZRyBJEyArzMKiDGPuz5FEwKxfaLIg6GQdWrCupwYdj/fr5bjvO/Zaa5zs3sACkFVvYk/2wKABabLYrEHOb5cNYIAJtFvwXx0x8N5NPN+w0TjXVu2caiZRHR38nzYFCiYvs5XPzCyMGbAYIyCthmx8HHP/svj0JQEtS0ntg/fCxpGuPWZ/yYeilTzMenkxu5iXXf8VKUJ0i0MmAel20uthgafiDvDBRVbuHmYRWMaf97//jFdBkBO7eFBieehSjymHKbXtFygHPDv81EeyP/YycoCod9y1j5r31GobPH4Sw0N+bTKI/F4AX8patX2H3WbVsDQKAoq7EoHLRza0hpdFyW40cNqgkq3RbF/VkENVUuGnOUqikwBBxwVodkxgRY70fOKkHQ7OVDYAGLh7x7GIEkGRzZP/unxXhbKkgWKYnEdTGfgk0RcQ1NKvIHb0XODfsh340AOEx8TLJBzOePEqNouPC9FXSkcvXzP+3g3PC7VOxhvGYTMWUQgw/JS5EolqCbQoPACsodBEFgUGb5zF99bjiCBIu7Iv/DBe5VjJzI3EWAukPwwksX/ecXCzEm9xrPuTuW1JZ3IAOobjzfz9kSNkEk+P2ZBw6zRNMCbHf0fTMfGrE5oCXJ5//m522HoEiDd65RtYhct7usrDn8O9vBAz58gIkWhxzTEgatvltMxmQhX5jbocFRIjTY+ZdhpTSDdjM5uZ1YGQAxgkqLsVIWnKfJ6zRBjPmT0XkkqooED5PX9AKssDnxu+9v1X9riXHI6/c54MoFXLITDFJbuS5ae7axgMXd5EUaJAQ4Peo/QaiCFkp5DPo/EbFw7cP1MKUQnEM+GZgk18RLKDS58OekkqHfx2JS7OZsBoV26HX1LMYq91+0LQa6OGYeTfKcWa9aWhD8J4pfRaAaKqhdZ3DICT1QGOCoVfx2tqkOFJknGrngmr2P/sldKx/x5Ae3778yYXpeTzL/wzAEKJRiuJec3hkGBhut5vvNUajaYjzv2I9EsQQJ1pbDsNciutg5F5HPtVRTIrqs8rMHIdkj/IvFJuU9a8nLQssDcNhltapJDHkKFIU7zYv4wOZAGNDCIUnVJJ8bpUFJKk3GMH8wApaxUref/ZJ9CtRkRzN3EolyDawCBg2HjmbhX5Zc+OSXNr33z5uZr7b0rVdfPiSAAQBjA00QbfImc3ywiRGR1mM4ZxspyODEHL9qoSIVmEwQZABTmth9kc8x0Yd8opm1Emt4lWtGFol491IRq5bvQCrrHHE2C212flwAiNp63Ez9EEYGB8DFvq+y0OSY37UULa3HJE7sprqswfCQ5zUFRtr9xJV71hAAMCqiCI596WOffvE2XNi/I2568EQSU6oCapBS0aeRjHgJLAyucjwRAMTY5+hvJFGqkLO+/vb77759eUuIFEg+nhGLupw/Cl6A47hGXlSkhTOZ1CZK+0ZFreC+RrGKszMozMoIt2S6Dxjo/fCbma2a2A6mlAAjQ34Hg0HFGCmLVkiG0E3tCCDAUas5sZ2pSNHr+SPaATAmK6ifPRe02uGLmLXxPLBkjA1UDICmW1z19nYwCb1XkT6e20NUsCn9p60BGKz/i/9pkVQSYLcJnomLHmoG5TnHxTFT5vx9YiowbLCW49ol+b5vaabRmZ+jUx2PUQupRtHlToIFYGXwrLudQ8fo3raQYhPj3JkISpJz6K+UMshalQQ1KG9TA2OkQI015cAGEad1AGD0RvJJOKWClrMY/fbWLt0BZLIqzMkWUWOAzEajvl/g+TKyCX3WkuSqjWEEvRdzRicAAU4gHyUotBg6l2s/Hdlq/Yd+Jp+vl7ISn2WqvL8LXiLpPJ7/tk3Cax+mYZ9KqZYb8bRdEc9HAACKLXfFoC3MZFtt8iEvLQ1dxtFthjJMtplMJhMAHU8b2QWWlzh//tMdAc1kMhkBoKVJ6p7mgl0AYL3ffLiF1Mie/ytJv/DiLZsCgUtgLmSaBAmArnu+6Ejy533EFkj3JVEYRfEgGBi5k0uPAGAaHqYbhRfIdPmcjSdj4F679235Dbk3XvDhUu4uDYtLOH+7IlPusUv0zt2IOg2O7xezHO9UUwDBEEPrQiajGPHjNtBSuk/i2mGliYXH7NUGiT1PnkTuhy6v42XkpFEDLADU9T5zG0iZygPk9QUdxpF7oaywxRkfzSPJt4b3B0apYsD5U0nyt0fOboCg0OBaknynjQhUHiWvAoC+/zDfFuXJcTmXnoLrl5HLz2j3nf9ywpT3wXQ53i1lBneQNxU5op3VLHnsCFKdPlzJTKs9Z9VDC2DjYNj0Pmaa9Vc/mFK6jueHzUVK6bieuS9vHnnmmSOvnkTym27ieaZ5Y0hOef6ss8467ZXf+GcP8TLzMP0lBXsu5o89RTUCoG67C74lyb9vXIjnCXrdVJLTnzmyFyCKRJHW/xn/98vNoRCD49by5oKef9CtV6QWH/qpwc6Mc42c1+RM5jbC8j6XKo7y+8EpO7nRX1XkFPbTLH3gwFotnM9iWYsiqSfdxmTXj51LO6KRL6iiVPMNPmPau3pAKBQ9LmLaT9uIlelj5BUF55JPQKlqshZoddSry0PyCytJObLgFfrG8N/dAaDOIG2X3lkoAINNlvglBSfk+VTWyDcGhryi6Vcu78O17oLjuGbDvGBpGk/ebA0VBk3jBUVmsW3YQwfXu8C2BinD1PnMVrmo8TDYUs4gXw/SSWYyWrywJiwIV3+wvcCgWMCwR/7Kh1EU5Sec0xJqZlIOBvuu4qUFIz1fseVRAPU73vjR3JARvzhR4PIySa76+71RfbOA0SJqAVEkbLfc+4JLyOvgRf1X86S2noWN/c/g2gKxYLaPk7ybcSZULaXkZlmbzORzRU7qRT6MvMa02WX5oLZpdp4XlXaq56s2TSQTWMyA2XTYf7/9bNQO2wQQRRlVgW67DhkyZOgezYFAAHlEhsXWy3hZwenk06Y8aLfjpb+tJskF065ZjJEtwZWP/7yKJJdNv6gT0qoKkrZZ7qOCc8j7yrAhOaIuF3PBc8+dMWBs/OZsKQfnbOZdguNbvWygTBlJGRvPIovM6kUBr3mM0mNm0bRRpZ3GVJbAZsyekwBZFBVFmcUg2SiQnZg3pwOSZWy3nNcWjKQfjLJkzpqwjCT/ff+qQZ2AKBQAzfa599e5JDn5/PUkGSkT4oJRjE4vQ9ffeR1eZvzZnkPPnEkOxsg3ewvD0BU0cklfBIsOP+XUTeaDK+NfNhY5uTdtfD9Lj5lp2/mVMdjhso986guf/8RtR/WGDYwxxhpU0lhrTIDWJzz2+le//MVPfPDyXTBNt/0KXp3k+pfgEe5Wu5HMr3ntis0NACOKJQgE6LnNyS/PITlK6owAYrQcJ3FpH1gBhtu5aIMeUxiR5B/nZoxCGbmJpPOOnHdZrxFP/vyxvv/HT758NNh0s8gip/SmzR76X84paRRNTp/N5LV/XgIoSlZrNV3yvl/nWXTeefXQIlss4SVFNk4jiqLZ36Y+dMzgLKCBNSiv2gyAYJPTH72tDwDbpD4DSGnZR7ikX2kG+4YcKz0v+3JlOPqyLa1IKVBrdnt6Bsm/396623ONJKOI5Or314dJ2mQWfysyqzdtco9p//4PcDr9W4EUGLR/N2YcFsaOfLsXTAkiACBSgsVNq+nD5Mi755uKFigujHlZkT4pDFA/9Pgzzz/vvAt26NktACSwAkAK04gxRgHA2EAAC7vDTRN+m/zX2HO3gUgpbcZyef8SRI0NzD2Mv9ilvtWmG3Y6d8m10JIggHbedsshnU37iXRx7LyPo9BzXHdIwgbTeWGRk0x74MBKaHCFaYub/J8zqrShC/iySbByC0PnWehdHPHhOiupBOh509UDYDWVwVbzGXom+zjikbAARM3j9Fcm+f2KWXS8fPJqz8IlDw6CtYJCY9WoMQDUikiAwkBRKCaLfT5vZHLuhkAlRQgAp3Nhz1RiLQAIbifjrz99/+Wp9BdIGSCqSDyLOc+iPuSHmaTdF/rLisxUy548qlYLnzDM8b1A5f8WX4b2Y/hmQ4HBZv/6iCld5PdBkEa0+blLyNWnQyWFWLzFPNOG/qPmIgX2Ufo7EjzfMEkGPf4gGbtCcvZOUBRaIGMyQCYIBEGgaNhyyA5NIVoA1QtJH7vC2PHOrEnaboVnwXlctVsaI0DLTl07tmiG/0x1JJl/f0SAMosxRu0v3jFtHA2FgRjcQd5T5HT228XfrSuv04fPMpsV8TQEKP0E03hBad0ncuW2MIDFWQyZ1kccAZtCNLiJLh+6/BkNmkayHzJKFfsV/WEAMbiD4Q0F55AvJBnTZzxDx2Sf57/rwwBQrH/RS0+9eEtfAPXbALrf6znynUObQgFYHMkoZlGX9zvCJGy52E8tOJe8E6aIQWbfJ8b8OGHc1x+ekem91/mvP7XPjs0AKaaqgBg1gqKZhfTpeCwsYHGFX3VGkXcuFbEq85Mk1Wnw/jWqVsW8sCynGxa72YNhSuk0jm7jpMt8Pl3MIxCkMNh2VS4iYxf2gRRTNP+8FC7pmyCdvuf0DQu2/ZePoUCMeYp5ps3xChiBYNBvLJx82TaHfz7vlZfey9FFMd3jLVQhWv+Hi5ky9K/VScLeq3hZwQXkbUVEsO+nK5kcT9wKaJIBkBFIMgCoQaFCkhb4dC4aCgORhqc4rUuRje9mskpkqSXqOu8fp1WO8ztDynAks1oV8cfOJVlzMd3ZkjAiinyqiAfBptDgv8yTZMxzoMVE9X2G6dy8XlBAsRE5tV1Bh7Gc2gcKWAz8J45T5d2zgUCl/V/M5/P5HLmwkYUudN7ncjwWFgHOdI6pXdQLAlG5k/6agqNCXp8kBieuIaMojuMocvyrqVWxVgEI6usEAY58Yzug7u4fLm4nWRSq3McwTciPMgAUvdf4+V2T3LjfmaVcviNRK+JLWqzy0wzKueldTHZN7ltSBqfG/BYGMOjzD8M0eT+mjWiqZ32S/yINMjieoUvhG3mnqgCCEd5fZQp6/kZuLKZgizlMF/K5OkiAqxl6koxj+shFUeRY2MiXs0YyuN9HqTxd34S6pzhv54Kev/LvzhBAjBy9lpFnso/9WcgIClVO/2T03R2bHLKK0dmDn6fjt7d8tQkUUPRbFTf6JJ9za7aHAipDV/IBm9TCTCa1SfjQxvJKaHCaWSGvEynL3cxm+f8GKiUYrPe7/7FeBGJxdhyGRVyO4V6wSPUUk/geTArRzNPMRT4pynF8HzEAtMlo8hQA0PrH6S6FBQy2mF1Czj9iRAJ84WMme5KeRWM3dSNoBo/6OBUde0CgGOg5o31B76lkuwJFqzHMM2XEB5BBoeCcmOQXry5c8fZyktOOn0pO3lwUgOiZjYyjMAqjMObyUyAAFLdx1VFIDm7rx1lsKvwFidoOW61UNcnHK4ZCy+BHfodto3zIi5BBiWL1dcYXawCIwYVkGBWG5LJLYZDuyTSaAiKZJ8gojKIoCslxfWAAKHr9yxmbFmRwbMjxTVRg0Psvl8rn/KmwCPAsXYIP8/lcGOfjJMaNu0AtjmCUKvI/txKBwTb0zzUDYOvuZONQKGAwdEns08S8C0GBYuBiPn9xnuT9ZrdP+esB2OSax9eHokBkn9dY9MmhkAK0nOKnb1DEBfyO2Sbl/vJq8LiS2aSIv3eFlKGFw3JRm5ybuzNsKQiw/1J+DSuAGJz9J5NXfLwHLEp40YdJX6aDaubYb5n89396wgKAwZHkjWIBGOn9F2dtAQux5kHmfDGf47etVGGxZ5QQs7hzBTl+2VpEVF9l5Iu52A2HQrT+SfJIAMjifPIhBIDFcObT+buRLbAYzrkbYptH3z69jUW7XdeDASwMEsWgYYcrPx798eNH7mphBIDFheT9WZuExh+1RtWion/zRv3g9mUyKc+roShj8Jvcw2JTzPFNYUoSE/zJeYPFAhCDnoee8Oqkz849cuOWsJLOyLEMPcmQR0NSQQUddjn2zM9uOPTAXoABANHsWB8dhACAGDxGdwUCwJh2n5DOee997MjxvWAAlbYTmBg9ffftN59+8q3jSDImeSUMIGj9MenjREd/fmAARe81/vcBBQbbzODk7qIwGJaPU0U8A5kCIDNkIzGwdYCxACyMUUVRsQDq6+oNIFYAiG0/zfEoBEVcwBMUizIvQAzgsN4/mQyK/PQ+MOVwAd+06/WskZJgca3jkwgEgBgAmeYNAGAF6QVN32IuivOc2BylSgAADQBgDAoDHJ9zH9QbBYAMTo/4RxcxgEHrpxpZdO3z68MCgMh6v6xetXrVI1vZBhQ2O/aHVREbF5xZpwJA0PbRRY7Jy06HAWBxjucVCACotPic/loEUGn9LdcW83mOr1dJAiBiRFQAMQpABGnFqIiIqqAwg6tj/2FL0SKIuEAtkrRkEjQAAg5MSQ3itbAoax9OzFkt8ly+GwKUrtJ5Rrx0T7EoVDUCUaOCkhXN3yDJWcOhpQBijELVqKBQbfNfyHOQQaFKi8melyMDQIEdHp60eOHiWR88sgWgSFQ0HdCnXx8gQM+Rxw8G0LD+Ca9t1x4QFCp0vVNfHP3RR2+/em4PqACBbr/aLd9DLABkcEqeH9cHIgYn5pmPIuejKIw4ZQAURVVRxVY2m+HnbAiD4s7hehF72rzQe4Z0ceS3mMyJ/cw+UibvNpxPm+I/YKQMUFxJ/1sH0YKKGrQ+6+KLzuoJQaXF4kbvft9CTQIMhuf85K7GABAFWm2/7Q6DAIigqKBQLTp9SS49v4lBokFRUaQUASTAi4wuQwaFalqM4/IRsBDFCX+QpCPJ9zaCoCbVNvmEfAgB0nr/X0zmJP5zwsuEiNc8oMWaiLfAoswNPpLFopjXii2LSJvxIR+tAmjQrGWLdi0MKm6w08KQx8CiqOAZ8moUAGpRaAJFWjGJG0/gp49N56GwxgRGkdbYwBhjA6sAYHHcCj+tY6AJCHBixA9biEIMel805pt/OeGrWwc3h6ImJcAFa93EzkZTwcfPs22Mi1fvC4uBMxiRi9hS+HsP1XKJtvjHiz2x/6ilKMpqsDvz8R6wlbLY5JdZ/8y7DUYqpGgxlnzjvMT0Fts8Fi87GaYA0CAIrKgYHPbt1yz29Q5YA1FTRASJFoPXPNHfSmJaS79j43AEgFigWdOeO7SeCwSjlADbz+fSXhCkD5j6FJMpPs9btA4Vt7iMRS2RFO8Mi7IrRjKb40NuC0WZrbnW5ZfsioxUxqDjrSH/2kcFlVWY+x1nrokycDu2MczvgWxCJWOmYQxv0fZT9t+db8rg6DxnbQ8DQBWJZmKcFtsvZG4UFKVGTH+MyZI8P+0IrZwILs5ttUMSr7GK8ou0/pzJmkaeA4tyi8Er9It3QUYrUtipe3MIKmsQ3E/O3AgnV84DjL9tBSMVAjOZa6AArd93/M4SRKa4NObHgVEkigoj3nE+11wIIyUhYvqTLGb4PD9vDUUVSoNr2VYrSubFUFRS0eFhtm1p87suomWD1S3+oJu3J0QqIwpAUVmLVveS0zdDkG/W9SPyy62zGVOpBjVAx4/Izxbi5JrZT+geNEYTaliMnLvI8TrUGZSxwbSnWIzwET9qJwZV6f3UX2cVG4S8CJnKiMXh69rFksTvusGiggYb/k4uu6d5hQBVQWUNdvzUc9rmsJQaOn5Av+JsiNaYGBzyvedn7c3Jd11/LPkwxNZagHFcE046GtAyoMEOTzKpBY5rHusCiyp1fvhFFLVA+PBOLigqKwYnSyl2ZM7piQAVtVj/Ooa8FVqhiqvsPpfhzE2RQblBu/fINc+2hdSUAKevpf+yA4JSi24/ko8HsFpTsDjkN5KNL7eFamloYdrDtMBzxVFGDao2eHw8iwHCeZPhHCotDU4hixGaeOskBKiwAR6K8qNhastgOHP5gxGgnAZt3l7r+H1v1HaLz6J8/usGWMqz2Gc6/bjtIUFNAWhy+l+O/PkkgSkNEZte3Zb6nD8RgaCKG0xfrRbo3VuhQeVdg2PuYlssUHLuBFhUvA5nMr691gRN3+DyjoryWoOH3EquOK+JlZoRdFpJugnDRVQGgx5j6RYd2gxSWwo0uXg2GT7QA0FpCMD3WOqLbxKLKu7D9CcpBlC4YDr6KgcXMOFGUusTpl9vjIiKi6m/n+wNrTGDO5k7DqY8isOXRoyZ3xZBzQAY8J/PSZ5ZlypA0PVLkh/sC1NTkADY7qklEX/ohnIOc8cbEHMirFSNC3jbUyw0MXHBjjBSMaDB5KuXqdamZcWpgEPlFZ1n8MOWIrUFg2NW8o0GlXKoPWIt/TvHPnBaHaSWgBavrM7lBpMqwKLdJfMjToLRGlJVaADstDTm9z3L4P2wP1EM+AgW1WrRd8UiJhqZ+NxlGdjKwQNXUmoTfhbDArrQ4LDVvAsGUkuiFl0n8d9+MGUw2GQ5l53bHDWvddr8P4x/WMWtgmQwdImPr0aA2jaq1mLg+47/LQfWf8KEr2GkSiwmfY0sNLOQD3WCVg7Dw0ytrvBDvg/dcS3XHquKGpcguJcrBpXDpMNHjvchCIJAa8kYwKD+dc/rqKCoO3IR81e0hdaQdN90PQtkTBZ75kNfDrfewyZ8CovqDDD4aRaloVo4azBM5Rp3MasTfgytLjnHL9wQYjpo7diWe2YC3OjdwwhKS9h9lf+0s1gEBqaGgMDAYstV7pvzVCTS/CX6xtMBQc0aDJrJBY8c3w7I1gVPs7EsYx814Ytqsdh+PhONzXP+ILGVChh3B0t953SJZN/kis0QXJC/NNDaECuv8HDBveQz5bmHvAhZKNACtSrI7rQjIILmn/KeXbECNS1fY77xDBhF7Vrsw0aSX5/cBGj6mY/LgfXmG+D4WZUY2XyuzzQ3x/vESsXWv9eCc7tD0IFcuQnafM7xbSE1odZ85H8QHLOST5ZBCW9y1ZGwkGHnvb+XaG0EOILhwX2hxl7A/mC8IIPzGUVnIhCIau3s7P2klSS/eWDXDzwXlME14fPM9YVHVgtOYiPtdfHibWAq5ELrOxZ8pFvaLuFDdbbZG/y6TY0E2HMJ/wbaTinXS/wLYnHwCvLjJlITEuAVt4bf9pQMzmR/UInBIUtd/iwEAoPatdjJc9fNnl9BchXJ88tA4L+1OpXFWyJ0g6DNeBcVc67GfOyLMMdjYSuEPpysUlvhJejrjnYr+GoLbfY2v25ZIxmcwoIe08r1Bmd2lQyO5+ro5WzNvOgb/S89YVp8zgd3w7Jc1p/E1cfBiFg0DN8zkNowcgi5D3TQa8tCrp17gy0HDjcx1aVtftEFdIU0POnCIhHpaosM4yL58JDKtXBmdarLd0PsktXMb4EW73LtATA1ckDIC2E6/8MnyvOYjy5AFg3f+Xj+ppBxyAtsjC9CVrp/z6/PFdkdjqB/GAZqsPlortoMWgsiDS/xt/6iwE5nnHZUa0iZNruDpSYV/mSkc10Bi33Y6AuikMsn09eQ56qfyDD0JBs5sYNqpfpwDktlwmfgXZfkuWwztB5DHlobYu05zh8gMirmU2UgYaclfDUILI5kI3eFjgEBniWn9UMd9qX7yKwCD67yHKIIjP3PdOZ5vphaUPSaxo+aQtSg0KC8HlNu0VxRKd8f5j26U7XHeEbek+TP+++y2LvaiflM99MmsTDmwh1hUekG+7ygtemffHdAsk9y8caaOYc8T7UWVOreZXRMBneRLyJTmmmXSX7lHmhhD2Mj968Ng16/OU7pGNimL8Y8GM8SzT8kt4UFHiZXr/YTUJOCEeQVWQVgM5lAUe4W9lsnWo3IyreihW4V6fgCSa5947iOyP7IuIbc2UDH419bSfKL3RCg4s7jAWpdWQ9FRFcaXMz8qcAI+ikBalGky/eMD0bDZ1y7H2xpBDiF/KoNcDZz/FplDBnstjYOl5+C7EWM/l4HyyLp2XQjYA/8jFxyzF1ctr2YGlDztstvB4NK+2bU9czVZP59VHBdA0W23/4n9+ufAerlWu9qxvl/22gABOsP2nDDDAyqIPpPqlQl+szr4LpDsVfImdvtNS/0M1pDasBiD5eLf3j1w5z/tzW0DDANn5Of3HTHXO85vk7UnhiMyjly9QOjl+d4Bk6+Y/NFXP7iuznyh/Wwy3J/CYLqU93gX45uqlox1+BSlVpU1x2OBl2sSBSVALs11k7M0bAiKihUVKPD+gtUakr8MDy6U1QeIZevIl10gdjqk2QfYJ6JNwUG5RT0zTMx59bspjECDV7k9B+YeEUmqUAWl+VIcsXN7WE6jOeUVlarzuAB+utgpWJosPeqopUUPrKxC90EUTUqAKD4mHGtuPw2MAAgqiqoTo8z2F9R1n9Pca5LoKh7eBkZTm3kdIi0h7aT/K8/5Ml5LzRBmRUbfbSYbvaFp5LXYgQGWzb6iRs8+MWCue+MhIpSERz+6XffPLgvoBZnhvFlyFSbkYGLOHV9Mai8C8P+xVKJ6Fd9RKVGdwpdjcR82Qqq3bkJ/8NcT+LZCOhaBXa97o6RDe9y2XZimzM9wvOKhlPuuHQDQMoERcPg28/th60W+fk95M2pnkpeHaDJZhsAIlQ0aNaxHRAoDHrP5aSuaqpM8ZqLrkeAaox4zzqthGunItQCsR8yrgkfx9tCqw4ek+Yw11L46Bbedw/EoHCXFXwVVo1JmODzO6DQoPwqAJDFIwzPZEZrIm0mc+3OyApgLMoqgQAmAACTeYzxOchWV4B9VvppbY2pCoTwL0oVhbf1eVeNwTAf1USez2WNVB9a2HlFkUqynoMGXW0zmYw173LZHkiNBXd7ftLSZjIZIxWA2iAwVjdZypcINWYwknypXkStFZRbjREUKno3hmt2hKkm1S7jHC+BRXV67MlSg67rf78PqFakyZvMVeDCFdvBoBb7hv2CuQ7RNe92XVZoMDjPSd3xphLbrvLTNoNBdRo8w+gyoi3RVn/43M6wqFKDE8nRHWwVKZBHGf7QVqVKnOv7FlMFbX4aHhUb7BI56Tof8RoxqMkW9lymWkXm34Y1rvtg9GXywXA1FDbntzFvQRZVqthgKf+zhXlLksFFYfS0DaRaRJt/6PgBTPUE9lnuo81gUK0eE5+U0nWFc7fwVYnJjlpVtNtiftHe1Ihr8HuWGrSs2w8NKhTZaErMdxDtKLqXPc0/e4ipFijuZf8NhbUjGRy+glM7q6JqLTZZ4XgITLUEu83xq0+zBtUb/JEpS5dlXbgNIqqWAKPZ7jLhqsEIUKPBTXtWpYLMz3vvaoDBsDDX703Xinu8vn963vZQVK1o27H905cTzUiAI9YydwwCVK/YzPGrufJIBFodHLIo4nOwWkUutr7F1F0icgZari4Y7XYHU1eJuvMQoGYjTpLSfcJHxnqPKiWov5WP/2cPXE0YvL5/tL8UFlVssPv9/ePn4a0oDl8Zrj0BBtUsBket4pqjRY1UTKZj7yC/6qQG1axqn2Loq6gIz/bRoXbjdfew3UWp5MsxRhzpw8xVW9F/T3celcpnvpxcdF0WViqmQMe7uJbPz3G1RNIhyxmOhK0OxYjVIX+KFro8wKHLufjOjgi0XGptxgjEZi5j/MBLVydoW4DnmYurJomcAw8DHZvdyXXaLf1MZ2KM2dh0MsPqypn7IKJaM24m/SMdAU1QUy4V3elvH8YvNcVoO3D4IhefIkFVoKGR8d8meNdtMDhoccxPNwVMgpjUNpNBsqLFZ/TngdG6SvASGVaHJi4+Dd5ZQMSm/6BoV5TCeQfCxkWw6RTmfBUV5VdcdPUg4bo55Nxrm0AAqCKTyQTWFM1kMhkFIMjcR8dZ57SE03oGT3nehUAAzWQygZuZK8NU1WYygQAQ+5H3xyKg+wPst4ScfVd3mILSW21w9PWDAojFBeSaHrQv2uyCuYyqQclrd0J0sDFg3LmJ2gVKzp6CKEaesPkURr5qEhfP9s6jZikGjyH5dFsjUGQ7oayiLe9nyImDoULroZvM4oyNYQBFoiQ8dVMnE1EAMAoodo/48BT47hOLLV6LyS96i0JQ37Nb8e5dRz52x1czcxw3ACbAKeQ62AigwHav0Kfx5eLa88aicbAyOHxwHYfoYu98cecHE849Emg5Rp/BJmMYRtVR2lywK5xD5RZtDp8U82xkVAZ9NPbW6289u1fnLp07d+7Sbovbr7/pipaAwV5szN3cHYGgPTxIPiBGEKDXpZddddpqE/MnFpA5s0WLhs2vu/wkQAA0vEXuWgNgkN1zaZ63wiLAyMWLFxRduChiYTx1IGyAkeR1+BigATIPM04TpXUpCn+OEGGod1hBHYyMXerB2jwAjYeFBu1uIWNXOc3kD96IxqF6o9ij0Y1C1uAUJk6f8veUKVP+njyXJM+GVezv3DkiFtUfDJjm5/cWA4Me35J0//jzn//4l89ce92111577XVXv/DXv//26xwy+u8gKBRnUq72rgYYwS6L/M2wRrNjmN5N+/mGz/lbb5hATic/RowCyGBImjhmap/mO2jBUueGzaF0Uv46gWFUPM/BE49FgI1W9IQJrMq7TxiG6GBgxm6/kg8ZazFkfpjLM20uH89pAzHYl9wPdajBxDFreAcsVLp/z8pOMIGo9PqJf2h8FRBpOosPZIzR7DuMZk789eeff570+2OX33hOx6a4jksPEhvgRPotsZEY7OuLeC684ZmXXngx8eWnf6MvQu4IbwoiZjF3Kjyv84j9Dyx68P7vUDq1eaQZMIKGE2bSp4mj5DiF8tmZI4AAEy2GLOUv3WACnMro6ieffTr52fv/s5yzBBD5mjxMghqQ8SzddWIhmbcZjXn1tVc/+fHf3n3XPfdNe+9dC99/6d2brl/go+ORUXT6gYvfDF8HWvzNhRtBA4x0jYd27dm9e/duvVCo5to870Vgm/yXfqMxMcWijZB2yHJXrGwIZ80pg2X+B+mvZ+mUeKwdEAW2Wp2qnMI/AsHBit1W88cOBYeR2yHt4JizA8Don/QHoyacx+iuRqCyay6e0AyFC/fbZ9/p99l3KAqHr+GnTdWi8zjm3RGqgMooLh4EzeAot3Z7KApNJhOoRS/6mX2A7dbG+Y1HI9LhJx8XWbxDUB8kZxrMRLoi3NKejwzlOm0SFG9ibx+k6L+3hzMDkCB4lVGxZU88/uQTTzzx1CPf+DRzXICViv5/8scOYoy9njzA1gfJDXY3ck4WUPzIMe1VayF4iPE1sIKPyJGoC4JIlJogyGTqvmXjccii0w/s37kWg5Fce4JqRk/3a3fVrCkUJNp36L/pMeQbz0fDGasEX6ZCRpLV4A+fpLrkddZ4THsha4eSPwMWxbO4V3KHpHPGwxsCg2cZJnm3Ymck75HzQ/gc7IDB+3718ajTlp9yzpZQJKu0eJ8zgAz2XMZ3YGrkccaXo17aTvfftjUGAE+FAsBgT8cz0SDtvmHZo569c5xYZ+rxgV++ByzSqvSYTS7Ph5zQCY1HLmCYEMffNVNFUYPbmZR4ATyMdf57bA/QsjqDtBa7MOuANq9qnLNEcTOjJMa8MmgaBLY+ODx0gyjfbIniKPL3PsDOOfdlVlFUDJ7kmvOBLuMYnq8BajE4dIW/B8Bljf6DrGpBVZX+dGN6AP0m6y0bOFeHou34iGcAQ6Zz5vqiqUSw87s5khN3hDMeDJjj8iR9jnfDIs0Oa3OOZLv/iY3t8Xj9/NwmJfFRI2lg8FVmJZM+tw0iLBX0L+a5/ADJiCDA0MXUDirPbw1viKy3wsfjt970/ZinIgWsHrIijq8d9IPjn63E1IYGTI/XXtZ/ixmOV4iVsom0+Z78frMtv4r4XXhUajGKa919N05neCYMShRg+OWXXdwFhhEbHBv5fBSGfKu9SgpI5kbGUZTIsxBgbsD7C1WFX6kXpBbT912qKld+xEfYIk3e9mGC87/DCAAYfB+XDv38TfAwVLHfEsYk+UVLlRTI4E5GJNl4HCxqM+FOxiQb+UlnNSi/we5Lo5j0/sXt6hHb6ilGJPm8GpRsLQoNxiyBOWMWyfyTLSFIJU2uW07yzlM28M4eF5udf9LPBbOGSQkQN+LcBdSr39TnnC0w2Ju5uCB0X6Q4j/0Dki4/CKZAceAvJOe90BYGadW0P281yb+PhaJGzXR8Lk9Pft4Nikoqhi8nyX+PdA7VKurPWR6ucZc1syijBJkgo6htUax3waXX7ZFRRXoBtrjgqjM3ABz+Nyim2ZOMwijKc/VAKApFmnzJdsptvnAIHEwVgx5HjTxu4wwU6QXYfuRppwyARc0K6oc8uviV0zvAoKJiMOyiX/+4YAPU9P80VmnxXxaOOxCCZEXX1z3Jvw5HsI6BYLIZStUAhQY1bCKtMQuMoQ3Qvj0QHV79VwR7Xn7pJVf2hUVx1Ybh1152dgcYwf/fmWKTrJGqMajr3LFj5+ZQqaIgQU2lFGgzcO8BzQCtGrEGgAZSHWLQdP39N2wGkWpzA1oAtCweGNY3LAB+GeVcJ991RgpEKuUBtPoA53qPWqw/8uzTz9kEqJoAu73479//TP9kdxitGosWW+49ZAuDoDKKlpf8MJ+L3ju8AaZKxEB7DO1hoFINIth/9D9c8t5hgWh1OeDA02988oxTDLQMHm/+1rPPPH/3mZvCGxOjqkYr5oEDTjz+xOMiQpcp0PT0MxoArUzAmNPOefqZc98JuF6jwNl/kOSMS3uqpNEg0QbJmkICHBEy0Z0OI1WiOPCjZfTLXtgEphJGer3L5MebqFaFKPZ5fpKf8MI+olo5MXXXhEy8q85INQVsdAs7TtsSphQX8OXMjo9sgjVlkGwqFDDxZg58cm/EpiyGvDuPnPdOc0gqF2MMQwl43yJ2/OtouN6i0uUVx1w+nyfHb4WgQIyKoGQRNVJgceTqKB/HscuHjSNFq0NxQiO5eg05YzsoAFVjTAoxxqhANHiW/Pui4XfNcPxvE5EqEMU1q1i45iaIJImomtSqIgkBjiMb777k3nl5nomgihzG38WcRFPIFZuIKSHgC9SiqtLPh1aSNWRRt/tjE747oB9UUoimlASHDe9nTikl9u8Na8hgX5JRSM4eDlNgjDE+YGDo7BFwoLKdVLPw+rHBLVcMzmM+Isk4z4/bqlUVAIoehx0+YsSIEUcfMWLEiBGHH9YDCgCqAUbkfMzEOM5tJ1oNRgYt5Yqr+g66fzF/a2msCsqqWT0wci90AWTjfyLuBlM5BbjIc+Wrx103h7wSVkTVCMqqxqiV9f/gPzsJdPuV7reeYqrG+cl3MrFjnu/CmtQt/yZmZcfEV8vbCTD8FxaueEhVAKhaGyB1YK0PfvP5TBxYdN1rZM0Y7Bu7yJM+ouuv1hhB4nrv2fc9u2HQVnyDiLBjm79AWJ4oBsd5x0SX52kIgOzWe14x6bt5LnYpYzfvu0lX7bl1U0C6jmOeRUO+B6mGAM8xdy4AjIx5EmAaugw659yzPxo/tvCH8W+dP+rIrs0FeJqLe8Iai6Mc7xKtnMsWczlrmAEGTeHyrUzWAAhadx067OjH//tw4iMP7r3zVu1aAUBgTufaI2CNwQ3kObBVE3EI2xzUcVuDEi+XNjuL/Bc1oxgeM4xjF5HPaqAmQGGrgQMGJg4Y2AqF4Tz2s3Pmd+StiNZNYczEkE+gcKc9vvhhzpx/k+ScOXPm3LL/XlsC32VmZ01rd3S2HBHzDmMWjfhDO7PlUS8tZKFLjBOcY+GST27ezB7APIs7N7szpHJqsr/wp4xai15/8IW+B9/35qI8S17x+S0HbTOGT1sFVDr9ys+boApwKXMHQMRij5iXA9Jvj4sf+XUaS40n/3TrWdt2sxjNKR1EobLdKt4IUzUOfxUZLO/vxA57DNtp2IvffnvesD1333vH85gG0fzwwXgjBkNdHLPQ5/kYAHTudt0zT/7DlP88+cx1m26MW6QMUvRWmjE4mRGTfbx6w57DP/2eyTlnYecX//Hd+1QGYeY+8OUI8Gsaej71xEKScRw7xxKdi+OI5NLnx3jvizHm8QgqF2DnxbwBGYiaF7jwHxbmlkx/962333r7rdGj3xizaAkLF+d5Ogwg0uxVjm6onKz+Wf7bAgJBm5/4+qZHPzqNiY4rxnz7/XffffftmKVMduOfPn46X28uAkHzP3lNVT3IIXhO/5QlPk0dhO3+UqIRi1sZMtmHq7duefDdK1joU7Jw5dc5RJWFG8ua+c7HRej5/RKScaKQZOnMl5h1716i0v0vuhSMSYahY9l9GLLUmEdUx5DFPE8CiLEv+5ic+9V1F+293aC6IBNkgro6037bwcfc/8XfpOeHGSlo/y0/rgKj+298NKMAVK/liukk2TjlrTvO2nPfHdp37NSpU8eO7Qbvtc+Vt389nSTzK/hMAEDQeSavq6r5Qyn0cWrlEFXvWkNqQ5Cd730Reo5fTpJxFDmmdFEUk9QhMPFEUjOfMwU9Gccxy6ilaM+y2K/RMXUcOs/KunxUyvHVIMb+zM8QiEH/aYxGn96/LQpFCwEFAGnTY/jzi8mNoLDYIs8rVCsmNX/TPxUIIFL3LD055bnzhvZohjK27bv/VaMXkIw3gYHBXjGvg60a724Zmo9Zog6h8Ot07SxmCnrSh55l1cwhqizcRNaIYkwqxp7VmLlvL4HU/+JdKs9qj3OHwFYOVp7i0h0RCJrc9tYOGQDGWmu0qKi1VgDY9mcdnQGg+C/XbgNTMQJXcWFXFQjafsuVL+3X3AKAWmutFrXWGgMAmW4jP1z8zwAoFG+5xdtXjxuGN60tQ6lk4WdXBVcjC1LReVZj4VycRg2+SFedIouneC1P/A0sQ2o+5j8GVSh1aPOXe6+dUaY0ExUlM5INDnC8DhbVsMtaXgkLKAbcvjUAMpMolmQC6NcRAovha/kEAlSni8C4i5apdgWVq25pD5jqeEGG1Gjh55GRKol+TvcVnohWL/HYPxWt6kbRyqlF52M+ZLw7AjA3hhSjgKLFYj7XCcZKxcRm74wXbg9FohoxqFyAQAKM5ccbIGuqIgBjPrmY3evIlYcApnII7ovMXSd6ahYwUg3e48ruU7lqByD2DoSx/2S7ooi7o3IGOHYc+cROzSC0Kag/ZP96dGoB1UoZxUYzOGt9MYBmDKpQBRDB1sNbozOgUrkAfHwRmbVr6CPy071gpGK+GfU/Kt1G5cSRzQCpnAc+8Wxh1yvXfnMqQs8IwB5PiNQT8zuxUiHFhu/lyTfrUe23Tf31QsBWRAXNbvs9nHdrayiq/9wpLwwDtFIBe/yBzMruduQIiFQoAgfeJN3HQv56UlOYSkVscSerLOQzhyO4nuAitvrCs6tYcczfmgJSCTE4dBa58PQsAqkmW6f7rWT84fqwFbCQQ8eTMzcTVL9p0MvJlbc0RyCVcB7vSEzKro8dP8iKViRg1FdJZYUuJn9pB1uZiItWsGgNZCZnI7oe4D2mPcG6PcOJB1qj5dMMRoX0L3cFBFWu2HUKOW4wMmXLoO39JN/vD1MDEDRcspIcPxiBlM95/3ORzCodP8qoViDisNtYhHW6iL/0hqmAi7iQFNaqbV6JxpnnY+uCVcxaFenJW0yg5RKLC2K/8qwsDKpfsd5LjVxzIIIyWfT7hv7fiy0MalIUw38n5x6GoGw+uF9RlZWG/CCjWrYGHyQT63XMXQBbNtfgIiZlxZlXITrjXMBVlMLafRTyZhgpk+K2kGsPglXUogEuiN2qA2DKYrDvX+Sfm0MNalQC9PmWLjweWiYX3C+YlNWGHJ1RLVODmcyFNTvP82HLFXEZk7LqxCsQbXPA59kuNNCFvB2QsiguoFtzCLKK2rRZXBD6lcMRlMHgkJXks+shI6hdi/b3Md94AoKyuICfMbHmkO8GIlUazGJW1u3ipe2h5Qm4kElZeean0ZjWF65kVproI94qWg6Lc8J47aHICmpVA1yY51/9YEsKcPCa2D+RhUVNW5gHGC/aFkEZnMePmVh3yLcbAlUIOIlZWXvsf21npRw2XMDM+tv8MBrD+vBJFqWRPuatNiulSAanRr7xaASC2hWDC/Ic00a0BItBCx2fCGBR40ZwL/2kvrAluSb8iIm153kMoizgJGZl/TEnQKQ0g+1ZaKDkZ7b03qyANz4hQjOda9wPQSkG2853uSNgBbUsgsfIe2ElldHO35JPZ8Sg5lVwPzmmwWgpEV9im9X7cOVushKPcUmUFoZ+pJiSRJs9XMQCZl4XGqui2/QxZhoa+z+3EJNOpf3P5F3IoMZV1vvHxXtC04jNPkM+Xa8G60BVM568R0rxmPFi0voYc4pceYobzi2FJnrPttBSjFzBQhuzzECwyfm+r7BNU/N8K6uSSvR28rnmgdSSqCoMjvD8o0EkhcEhOf9ncyjWiYotF8V+ODSVj1usoNLCiO/C8xK+xkwjYzcuMJLOYAtmGik6f3xwJgXsmtpqi28ML4FJo9ig0U3pCkHtiqJQrT5OjoQtptJpOpduCYN1pMXF9H9kRFLh68w00cePbmSeExyYM810PBi2lHd9sYKZH0ewyPlNH6PQWMe5PVTS6Bf0RyCDmu6854nbZdRiwxn+tyZGixg8SXcRDNaVqi0+YXwiTAqPHV8sagPj/gNYhnzmfBY7YvdznZU0BttGMc2U8vQ47wzyuJiF5hZeAl/MYj/Hd1upjUek7sLp5LRu0CzuceF5CJK832Et5070dsBiiwWc1MRqiuZ+Co3UsnY75wcLOJiFhgoPRhiKx59pCDM/7oI9wU1arGqP6vNTgiaJqR/DRdsjYLRicDX588t7BQKjvWbxh5aqCRE/1nQaWjDU4n7mTkamSPT7lEQzM7+HwVwYM7+IJUXuHh7cYMFNz5mGFr0P3hwX8eUiNFjkc8gkBdhrDUcHVsYDg1t+PrdXgEKLJ7lmb2QKopu2mPeNi94S1d6zOKaNapLHl1js0LJ6W/hOAUew0FTh4S4M5vFbmqLlxRkI5mD0IzRJ+fTWYoo85NeehAAjFtS1B2xWAajuGfFxtQBcxPc0fQgNTDV4kav3QpDg8boVonYw8WQfOzi/3t0ithS9AYM5bLRAxRIWXuu9NQ0+0Fa1iJlnaVBg0PlnTm8iUkuFFgAMANSN89P6AkDAJvfxvlHe26IyJMdH1SZEHMNEQ4V3wHUIeDszbdXy7NbOd4puX2aaKnwQzhjXhKtYaHLhz1QFQAYnknfCoLYV6LfZ5s0hgOIS8vCCBke19UuIsFUkO5HT+iHRuZtVLFFd8Vq4Ad59WYsxzDwYoZPHj1ls0bJyBoIt3o2cw2zV4wPEArC4jcs3gNaWotftM1eteq8fBIot8rxZAET3ZeZdEYyBkcs8d08CnqApbPM0tDrgfppTdA58JzfyKRVbmHgmoi0NDlpe1CbNPAMBAHQex4kNqG3VJh+QPuZXLQWCFl/w8xYAsPl9fGgEnDWKfeivSAjYf01WU7LO9gGAx7bPi5rDu1yniKMk0VjRxzysOYXJqraekrTNGt4NrSkJcAUbIxfneRqsIPu0/7NnwW6iV8LDWkGfWfyhVUGDDzDRVOVyBwARhzHT3Jz2R+z037SHD8PaMb/QRKMzX2+OwoNcPAKmphQdxjEi6fyjMDByJuMdC44g90WwR5q8xSk9Cpz7C4sxunjCAOduUTGIB3by+CazNSrLpsHbssUDzHb92rNAruXKPpCasthmAV0Bx6uIwc5reBIA/3munAFvDhS3krsWwC2m2MLEszrgcRokvB5+APAcxRomnobGlvG3WPZ9u4LWX3Nq55rbfA7jhLFQUXT9ka8B2PAO3r8RnDkicjk5MulJgz7aYcOn1KQFznV6xCI93pp3Li1ilZSluxe0GcsnslIrIiIFA6cmxPwECoM+f/BJAOPv4Y3jDILBkJivJy0waNYAzGKiRQ+hk3vMIp5ozals0+w2zyzo9w8fD2pDgmRj7LvMkwx5ESxUWn3CfwFMW8TLnIdFuzu+uq4q/H0zYKZN+uQodH7kldAH1TJ/SsGe5AtZ1IIDbdu+e7cWCqPHRT6MQi7sDYFk9W56AO8lPwWbhjXyhXWV8sURA040iYknDHDY5DnVVz4zaRlPLdiNfDYjNSAWHf/oLzNnzJz42IkNwHkrSM7ZAQqIwd1sBLAfORvOIEW7r/jmuuu54QNOMK2FD7PNVwlOgUHVC3b8ksVfHQTs8/AjNw+CAEDDBs8zBPAe8lPwJrX+nMvWXYt6gMdmz6u+8vmgbacU7EpeY1SqzWDYEkaRKwxDTt7AoNBAIDhl6goy6TIEk9p9Ta67nusBAB6lvPI5ybYzC/YmX8ui2oz0+Jl5z2S/hrehLhMEFgAU9zMu9hk4k9p8wV+SnjRo5Yhe4B57JXQak2VnF2y6gM9XX4ArGTFl6F6tgwoANEfG7hdFvuAAcrZRHcbw6aRF5ghvaVmmx3XCI6+ETjJMc+MhBa2/4SNWqkws7vRxmogftYYAiv3nHgqst9y5NQB2XsmLEAwy2D3P1wucu4HFmMSTMfA4tYmnDvKcSR+0ZtpCFqsyx3YsaP8LR7eqgfuYKnQfNiswuIG/j9j5WTq+BWD8/bxmjHMWDXV8sSDiCE3mfKTDqbRI5fnXugEe32SxR4+1ZqObmez6tWdB/TNc3ANVBoszozRxnufDAFD0/IP0DBfyRQDjbuSDE2GQ4jTHY5JOoz1nD3BbLxa1RzgfHRq8n21rhI/3wdjXPsRsVeInbQpwKdcMg1aZSotv6F1i7Mj7mhkFAEHvm/9a9N55//IkAO4KLt4B3h6Dm5jfscBhiyWituT8gQ54mGLRs75DwO4vFjXnMRgb4my1ShPPhS042PPsqgPQ5XXHon+cFECQqECbNtmD/YrNAOAU8gCDRFp+wr+6FQC4nWKKconv4B9Wgwp/CD8ADo9SjEk8GcGWFk5mUqPyumMQFPSawvcDqTpFw74v/zP57yl/PntaK0BRVBW9zvuD49oW7Jr5NWePYstG/1xdQvSnM9miDzcDImYx25P5X4gdvPs1izmHIdoS3dufV7GpcE5rGACafdEvXk+k2iCAtG3RtmVrAAYpLfYkY3+PBeAm3qpPrg9zjZxPHoVEjzetELUk8Ww0AALetqqoQUcMEjDtxaKmqCzYwDlbvPfXMtmU+Y96VQABLiQvgKk6iAoK1QjSKjZ9+peI+wJAxFUs+7hgjEgw1s/qmwSHuymGqKx8CzwAODzIYo3oY+O86wCH+6SYkvkhRBjbhA8lVYtU+8+QDABY6TeDf7VSrToAKqoqKFGw/gz+0rmgwbuW6k8RjbHYP+b1xiRFf5gkQ4SPobN359tT+Dt4dA7uo0yWaG6/zQVrfBj2AMUi4eN9qgUIcDvdRcjUQnkNjidHIQDgQryBS2cgmiIG33LpEARJ8M1DFDsST/OxQ8CO7WxNXj3dhUGcX+9miiGF18DD3Aan2FT0pzCSYGT9Of6XtsbaoLbDb/7XLmIAoMGJSX+OPmdJgJFh/JBYKYad1xS1QvTJYRg04HdabCmci4DBA6a1kyGJO7lgj3Mj7i9ij+T7hjlBssW15N0InAkZ3EZ3ETIodAF/4tJ3IRpi0H+2n99HDIoHfJ3JiqSnIw7m3sxsTP7wkNDgt0xmZJ6DAIMFZzJa98Q8HoKiIvVj/YojYdcFAXaa575pqZoAI9ut4h8dYdcZYpu/Q14Li5Qu+oeYbRDOa6JSBEbOp1iS5dewSCva6SeKEVLmre+dRZDmbzFc14R8vk6RUrFNzHn9YWrPovOf5O4wKGpwFfliveg6QgxGxvyhziK1d3uvpZqQcgdDUVy04cEihgjf5DUVBG3uETFBM9+IvugtUmyykvG6JeaKAUgFgzM8f+4FW2sG7b/wvEINios2G0M+ZaHrBote85jfFpoOEe/qFzWg8C1YpDV4LYsdmZ9sWkZSIYstqSYIP9ZqAMDZg0D2XhJH65I4WraPBkgtAe4hJ/WErS2DVp+Rt0GR1qDnePJxC7suCNBhHOMjYJHeA9iTpb6i/2xmJRWs/wSzGpH4aww0KUQBdybFgMyPA9j3pDcA3h4EOJpxvO5wOd6EQNJBpeUb5MQeCGrJot1n5FcdxaSCRZ/x5MMtkJHRdejyA3mHGEkXEN74xb8Jq9fMN8KgxICPM9kgfG7y2F1mDK6DKWKAnc5/fD4NLPwdsN8N5Mp7p8Jg1SYPrvGxFc7x5faqKNVIyzfJH3tAa8egw6fkl51hUKJF35/oP9gYqpE5vX8gn2iqBqkDNvkZLZTCY2BRqov4OMUCkSc2eN1ckr8ciWSLlu9z3Sjlnokb30RKIhdONQgCu88yig0xc8+0gKB0g1Y3OP7US6RWVLu+R47pjAAlW/T+lvznWIxbziG/kw83UUXqiD1XUUqpTshjEUVE0gEtnJuKAYm7v48sEpG7JwQ4cQZdJFKf6I1H/f05FiE18TcWQSx2n0sTHZfsUycG5VTBifN4LrRGxMid5EPtYFFGg3bXL2V4Nj4m0wZ3cOUxdWKQ2mO3NSy0cOlMjEChmFQe6JuvUl3hV45mKSQj/lxgcAIZcx0q7Kg0CWrR5jvtXJ/zC/aAUZRX63Bu/FYgNQKVofftozAoqxHsvYBPj0us8rV4fisoUge/3WoV1i96/2YA+lq3atUaMCkCRp63RJQGrqAqOwMwOIFRzHWlShEOmm0CAkx+iKW6iJcjKyizaPZJvl07glabG1GUOYPD3KJuaEwEOyziZTDpPH7JRAt1zb2XXXbx/LVrVq9+dwiKB3jnYlqpHDQGgJZrnOO62Sw5vQgtkADlVrT/iu9mqslIgiTVP8eTYcok0vp7vpQRo5bmjuaEjEqagJ1KoblrdykS4F2FSY0YKgC5xoVcFxe91qoMzmbS2nzIi1GJVh/xoyyqV4AAoiIARBpeDG8sm8Fe5OHwUVkEt3N1L5g0DT7CZIWklMR7z4hMMtgjq9DYyP8XQN18+nVS5nSjRDNfY2b1Ecd0EVO+1p/wkyykSkS3UwcICqVA7ub1omVSXO2Xbw7XmMB1ZhwfhSANmqeoHVSrG6pPMtgrr0JrY44omJNCLEn8Fow26P2QDX/0RmU+zqJaTZeuuQXG4uwJW0Ehav7L31tDyoMmX3BcZ4iZozE2uWomW8/nFel8+JfIAKGprkBM/e8sNFZz7jwAqF/mk0RpZyn8PqJZPe+14eeeFfmY72Wqhvl/4C0aSOefeBQMxMj9/LlVmQStZvJOBOnCn2+MjULBl/szyX7NT2AlRQsf5NqipXDl41QzHAsMjmJIYyVxAgwA+yEjkj4i57xoQ8lKfh/BGSWqnzHB36FGytfmS75hpWomfuKHox57NvojChR38AYxKFPXabwauuLP+n3wcTjf7S8HH/EDSeXcpLkceM8h12ixIs9nChQTfGyKSiJv72EVALaOnXOevOm9w9ZQK9OBJH+/G4KD1R1ns12dD3kJMii7ydzD6V0hVfMzHoR67B1yBAwU7b/pX0Alg71i/gfoN8NvXytWPuZTwKd8D6ngMOb3ty668azhu1JYtS/i44iTuyWN5zojKiT5+2FINtgvR3L5HQ32zFJbx99+b1fAwe7E8UW0NufnbANTvgAX0fWFVssKP+NNJsCeOR4NhaLP/P5VWK39uGZvYE9yp5rBJ/wK+Iy/dhaTBg7AOABv07o8oyh2URSR/LwzSlGtLjGaeGMXWEmAoufAs/t3RRO+zsSaEz+z5bZbTpsGwHkYbj78Vs21Rf4BWFTimNidILZqfsnXm1jsG/FwGCh6Tnv2QrzW3lw5DLKT5241YrHRDH6K4Et+nVVJFTFh2jf+/q99d5C6uJrJ877cFdCkCT5BWP+LDz744K1dmgMWxQ0KbQuz69K8dl8M9I2H7Y4dVqrU5fyy/mIqYLHJTD6ErFbJxM/4cUuL/fO8JGGXqN+53n6ONxvsSw6tmcGLeYWxn/FDWKQNOPB2DnxIWHHMtzc54bCvplx+6IiOgAoKDU5mrpSSuWghtSrvOyLRCtKqGlU0tQmfhx8I+yMuYdKafMzrYFFBlfrP+HcADUw1GM9jfiuVzmP5sQgUZ/Oh7Wspes/jnWjxkePeNbPxPJ6MAdP4NqykCDhAWEopwqpDPoHiapAsmp3Mgd+Y/DeWurhJkA0CEZSzwVfrKnqrd+iRHpdQtR71/loYVLQO50a5azesB0wVOPs6/he26Sf8TBSo+4yfnSvVAVpMdT8MfomNvFW0RrZbyI8G3uHc6QiQduxqZg6Uqlx0gGaswFgrSCkY+MjNN9/8XuDGurxf2FMU5fbYNYtW1OaJiL3CtdylzFpN5oeBlYoYtLpuNcNpX17RG1I5af7XXH0otlvKp1QM+jby+QSVNbiRnE9GvLt8ogZqpFwBzo9j/rOaM9uJpDpXEk1sDUEZBYmtvsoiPo0AZXcYuZoVqSx7PVyvQMTbKtLE/TVAJQ02GZuP6UlO3gamYgR7rOKiRyeQw6GKO7j22AEk+3TM8Mu/eZuWSQWAAlAp122MHDlzGwjSDn+GakDMCS1MWaAmxD4AlcXubqnIRqxJeBt6qHfr/VpTLUVnDBBTCUHfeXSkd3HEOVvDVkyOK9aQ5Dv1EGkzw49dVV4LguzONx2gt/HH5pByKGSzMy/8/skTNwOkHKr1H/HTba45owMM0i22wR0AizI7YOweX1xArYnsAS0fwrDrWOpJPM7H3oEWjmXRStp8QoxUQKTuXYZMzvOjJqpDIcHwj//66aHWkACn5Xg1HfUFhVdzTreyKLrdvZqFuf+0MloGg83+5eMAICjhOQs8c80gZVLEC5ax8thPbG6kAg0+ylSN5pXbwPeQ6LZ6UkodKmuOh62ExT50LOqj/OEIBkMU2qsNIDDB+5y5MTEAxNgsjnXxTjCliXYaTxdFcRQ7PgpTBsVl5DFSZxQljnjBgtA/aC3KKxj2V5JZ6+L+sKigw4YrqbUUfhMBvbTBFcxaReFNTYyi/BLgeRcXY45PZUSDAVaBQGCx23K+i2Bgg83m8T/lUNzDRsdClwuHIyhJ0ex9v7o/BCW3btEymGol3jd2h5ZHTPNr2VbWHfPXjKKiEVdIqkTLotf53hL96xZQqsj8MgKphMEPdCliP7kHrAGIMYAEeJ4rthcfStH8Y/7SVKQUxfrLYxaN+E0r0VIMtljiP82inPuyf7BqQ/dfWJRXsSEza4/8oTCV8Ri7VrWOxIMR0FsjZkuqQXhjywqqJ+KMXtWRmJERjg/DMHiAK+LGYWJKCXABUzguG4qgFJHzybNgyuDdHcxlQNGytGgN3rMHtEwWD5ZSm+OvGUUlfQgtd6ymKjLv7YvotaH5O0v3SXrhnTCoaICHfZwi5oTO1WPQdTIX94UMZ6Tvv3wVtrRP6FLEuSNhSxBpNdlP6QotywbXkJJzIg/fk7mGyF8Kg7K9w1yZutWdpCKKjjezVKB8cXf4nuOx8wKRbtN+XoCISh1DlyLkXRrQqGr9i/THQNGgxfNcNgxBOrH4kHExH+ePRVCC4hzyQhiU0wGn30GST56AEd9n6b6Ik6FSvlery7wWBhW0eO3nb/7Hu/ca/jeVrpO0alcE9F7FwYxclRX+eGzEwNKS2XRFfOhOB0x1GKl7kbw3sFINqt3n85u2xqRCgIt8CsfF28OmM9J9Lv/uIeWBGGDHA/c/sDUAPEpXbRGn97CK8n225kIeC1sBxZYvcODfb6d2nfLzaKEHS6BPMu+rqp/fG+b8y4VxNBl5kt47cvoFPQFVqZhB5nny3bpAUZUWNzC+BoGkUvRc7nyRiD+2UU2lAR71+RNhUW5VJLbst1mvb+mqq3BGDygq8BGfxsW14DizDuVX2W4ZUymlsPtV2j8c1rheBNXsi8zF1aOJ922BBi+/giciuigKY3JqI92CGzoCaq0RKZ8G6P8RObkPAlSnaJvv2XgSrKSB4jbmXEKc5xkIkFYtron5ilgpG2BsBts8+g/JPKtbOHd9GJTf2IKhL+JIVwMM/dGwZbP4gpkDi1TwNnj0aIO2r5FxtZR+/m0XBHSD4qhf8yS56A7s+R3JKVf3NwDEBlZFJI1mpECBnf8hRw+AQbUabLyc8Ykwkkakyy+MwzAM844viNE0YsyJ8/hnX1FU0uBK1qLKs91hUEnXRYxcQshfPmLkuy/m00Yr8L4vHSoUPSnGXgWDhkvnMPJVUcifNnDoTosWR974+lOjdoCgxe0TSM5+7IStexgAYsRmgsRMJhAUKtpfvoruIUBRvQYHLvPhKaoCCTKBUQEEvUfnWbjs4QZRQI3JZAIBNHMLOWUQDCqpst5Cl3e1sHiQ0YqI7JtkFMdxxCkd8SZZtNs819RByvdROZz3VUFyKkKvggp2+YdVUbjwguE+olsNko1YQbfTJpDk/Emv3n/IDg2wSNuwfytAtfNocsrxYgyqWCwOWsvofASCRFFoBsFBb37x6TdP7wQbqCqKCi4iJ28Cg4oa7MKIJbo4cpWj8B9IRcDg7L9Z+HFXGHPASrJot83LVuJ9vjRHMoqrQeTuUcH1KmhG13+QsS/mfGqXQvSpveA9ulczgbGZQADNAF2OHpvPk+TahT+PHf/mJVddec2111x1+RVXvL1qFEwGh3HNg31gFFUtAXabygktBW0uuO78LQegqG3apAWKdhgw5LIbTzaCNvPdpM0QoFJDfFyCY2EUVYo5vle0MrBoOXTI7TvtAKgIBnzlBXahd5FPs7wCquvPzfklZP4wJ8/CKIqiND6KooixT8HCExB6FlCHfRt9inKr5GMxzKO7RZAoJgBuYeSiKPIs/daCI6MZBhlBlUsGp/tFOwF7kH7VkjEff/PIyaeddtZpJ5900qmnn3ba0XeP+WT6itXkvPVEWi7mlahDxYb6KJUPec9FD/5D0nsfRZFLJzIURjwatjIwSFQBYIBtrnik6MvifcjUjr9npGwwOIfMQ5HErxtadrzmXe+Y6OkL6VnUDaX8e5x3vSujxzhXxPG9qcuWLE1csmzqp/TF1r7XNai3Tm5hTJLe5cZ+/M28hcnzf13mb4YJ8ASn1xtB1Vs5lIsGw3S8e0HE4p6lxvmTEGCTFf5SyVQKpu5H5n0RH5P3AGixxZOvMNl5V1SFLDKE2P0pUiGIKUSitrDhPyiDqXpfxHvvXRjGJDnzsl/okkKeAYvyW5zxGEspQrKUQt5Yj8IeXbd9/PHHn2PK3FOPP/vYhresYhmMhWe62LsstprjXVLIOwftMix5x13X78/IJxU9Gq2KMrgjKeaCvsAmW2+1deHmPWbzBlgjr3FqHWoBh/uVwxEAt3DhXaPfn7Jw3lzHoovnLpz03ktnvM8FigxO4JKhsBVTbLOYjJPJBddAbQAA/fpt8uyrL09g6rvnkWUwhv4I2AqlNziRL9mHURiFLL541vm7Kz5mXCQ8uSIw2OS3JFmkkLz7iGFQEStI7tW3T9+BA/r27dO3BxK7vso0BP0Hehgs3mNc7AmkHlJM9JkZiFVdS5e0dEubQfFO83gdbIAnOae+FhRdFvIKZOrspZybBQZuv+3WI6686OKLL774kguHbrNDdwCjuLAbApzPhTsgqBgE3W9ZxOTFN3eBAhANDBKzGw/auOj2O4wYfuqDLINFfERM9Rg9nlqGIP1rG9cyeW3j6rUTrrrhzLosYMx4n+S4yKCyEdjujD/eR3LuH44YDggAiKoGQWCR1gY20AD6S5ZBRO8Y513PEqtfFfExt5a6oGhWt2WcVPg3RFeRxdYrfUHkv24HY5MD02UJb0KgHb/hj0ZR/YKmC/wjgbW4nUs7ikHppj64lvPbSYB3+Ud3MZWDAt33+OTTTz/9cOcegEVRVbXWouT1fkPVTp4r6yHVojKAohw88R3jOrQ+7O47777z7qGt27ZqHaDQGoNbmRT556GVgQsARs7YcUYEEBzSa1okGvW/onRi4a4IPQsBzsgnMc8dYFBUsQPzTNKfoqkJIr8zIn0jr4VFUUHbqf7HVhZbzeeVsDUAyb7np/YR236MfzMwaqy1NihqrTWSwWVcvgHQ4S//CQKpAohFcaMoVTS1cwGYKWmw+XXVY/GcZg6e+CmPUgNrRQCVjkvDmGTImRCpEOBDxMAYHF5+g81XFx1sl15mZbNFdAV590Nn0RTS8TuXT0jLdnQRNSsOXct8mOeioZICYh6k3wvNXoi5KbQWDI4hLwW2WcD7YVDOAEMX++frM9fG8YkIUJ1qkhWVd324kHmQpZlqGj2UxCsRnIgJClUKUdTiRjKKQ67dQwyq0YUQHLqzwdeZO6isfCN874LBEWvj0MVRI09GgOIS4FQ2RnFc+vlDBNQtOHIWyWn7wCKlwR75ePINb67lK3WCWhRp9TNnX7zbx/HqXaFlEa37lKtffnIN/2olWiVV7cL4e0sZ4NyUQKroM6ZOpc1PIzqU3eodS0j+tBsM1rHevU5FB2S5HhG9XHFknoVPtFNNAdX2TzDx7xt7VxkUm1/5+kUbwSCtmOzdLPy0o2hNQHFgjoU3iKK8AXZcRJILd4JiHRywJ5lVXSOPgUW1quzZr21VzYX8FKLDy6hYb/dddwcM1rnBHUJJpBae3OMkg+1fmzP1z5PrIUgtqDvxz3/+eeDC9eFQfQDUARbpvRt97q2LH5o9Hh51ipqdnpkTf3lqMyNlgmKTh3795e1toVgnW1y4koWvxWjX2cUxcdz+UEFFnckGgwMOIqnkv0Z519MgBvVdOraHKEpURftOHTcCPAy0VgOLUh0wbtvJQEC1gmy/IS0BQdktTPsOTWCxjhZ0v3XevL+cQ9uBbU7/a/asa4YDikqbuwuTI97z6TUy9yA4/J9aBerqAmsLBYy1gFj8/8NoipgKKND9kEs/MsMhVGVNgbEpB/holALIZgHo/0ZiE1yoSkMIwXWJd4O53qZoe+pz77597nowZVO0enApSb1zH/guMoUp1CiAFiefOW32rNmJTy/8+ImbA3DeG6TA4ePmzH35xACazlgr/4sI0OrCc87cFQgVWXQMXRGA99/z2KOPzT8qwPUyg+PnsXDV6TApJDlBpdNvpCuF5Mnw3aIGhcYkGQB7XD51Nktd+tgXDwIQvDWK9SYycermMADEGKOqAgCqqsb8T6Gov3QRSf397vDVCNZ/+847vz0iDklKHSRg53ns/BPA9S6D88gojuOIHAUDUWutFRS11lpjfmLoSbII34TQHQrssPtuu+8AKAA16LHPVyQZhs6nzIkk7/3O9kB0pqj2nMHQeR/nuXxzNcag6N6HHNIciWqM/K8gUv8JGYaJ5L4u1CGKu5aQ5O0HIw4SggClNk0A4LHbSrZlYD+vHh5crzLYjrFjoY852GSQrMlIPJIhk7P+xnWHQacPWPjhUEAC4JaFpIucY6kqJZPrvr8dEAwRwV+MmBhzeQsAmX32eGzC+AmTSM6YMHHCV3vvBgBG/ycQrfuYOU+SmWVT52sQi2fJUkom34cA+IiBzVqlH42BMfbNZ5ud2zwMsVcpxjBmcuRfBUzfg05+4tlxU/+eOnXq31N/evapU/deb7SPiijLJPgusDhmJuMoihx5hclgi8/JyLHcUsj0/T40zgyLY33IohEvyA598Xcmx1HE5LEPDzGA1f8BLI5lyOTMzyHWoHiGeU+SWbgfWh5w7uBLLlm4Nv3ic8892Dlg/9LmoCIPONejFF3z9EU8Zx3z9F+epefzLK4ib0d4+VR6zmbIwjjmANywlJFnJbUo7zgScFYE+A9TeD/vV5JRFBeSdHEcx1FMcvwDfQAjFbEUWh585uIiKqu2db77DDZmxOSicz3wxqPvX8jyLrz36O0vZh6MSY5G7E0WhzFmSk+ScRRFsSsaRZFjWhXu3g2BeZUhk5379XUyZsUz+fVxCGZcnKYwjh1Lj+OYXP3AeoBUYnIsk9w9pq8zo1mMyh1Qgc2+7otReeShd68hqWHoS01JSa5WDjXx1N51io/SMI6cZ+k+Ffs3hHvZFAPimKljzyqUwrs2QLDiynTesdwuJtccaGDKJHId+r4XLkHLGLMIo/CTVLp9BYIuTC0kmURYXpHEoSfO6lWKTeh9msoX/hANumAgfRoXs0rbvHM8ggkWo1yqivrI86OOsFKWwt/2/e1LMY3GzEx55onJ22yz5+e+9O7o0e+/N3r06A9X0KfgllV0ClOxlKJ8OVWHpjN7Ffywhyld5a8CrFRuu6F1cead4xEscK5vKaU7SArXHATn/gPSrHkLgxty5OPQGnERA+NgLjQANt/q0l/9hf955d6uvrYTP9yrAvAl5m6i4ydbAVqxTZ8XrYGJd20AZwC832WBaCss5JUj4V+KoH3j6hVjDkb/acz1g9aEAJNeu8VrPVynAGDyf129lCRFpOSccyk556JDyfwVhnvXdRuzWi3Ld4LvRS5ioy+sUXa3Z3RdFqYyaPBLpiqYedeGwVkA/IC5GarwhpFwL0Wb/kSSPzbvOZuva00I8OkVJG+6FM4BAcD+31xOUksu/M+LPjEGQHTd5cc9QalE9KkJzvUgDxyykN0fkz9tAFuZ4HdaTamC/bwMsb6IGY9T2XI/rx/buHQQ1HU94Cvyl2Z9FoxVqQGB/pqdr4ZzgNv/nyQ1K19m5S++8NbRgO8mNDhdciVsc1Zo9Z6A1hfJ3H1kxFUHw0ol4LHTi5Qq2M77uAgXm84qtRDxphdY2N1t/hhNGjHGKAAZTV6OTnWoBW3yKvuVZGnzh43z+/+TlKzsQiW54KOj4H0VeWAZtRLRvwK+1wRs8VcWYZUxeQNEKoGINz0lWkXhXDQeQzXVF/HWF5jZ5ZrWHQSTJMai0Fqr9p14vKImA5zAfnbu58zRN5Aq7NKcSS54O2CqJmLs7HWs+Evj4X1PCdjiCSbW6h3vr1ephAOup1TBwiOA9U7+zJWz77zt1tsGNUC0yhpMX0Vh16vK9lAAYgAEw4YOaw+IIpi1ur+aWjDmVVcGoax9gSrsZs0sP9sRtkoixtxArUi58jTA9ZCALR5nZsURP4KR8rlm5J9ZWKdq2vf7qzhoNOsSVHnAm1ZQWGHhdU2tQICGkz6eQHLme9tDFFsPQU0K6tZQByNZ2O2qfHEojFRDg+MWMrHmRN68GULP8NjicRZWHfJ2WClbgyvYZrWZpKTOJF/e0mgVBUxbxsIqE0+FVTQ75WeScRyTPAVWUKOC7PxUqqwwa/gkjFSuwbFkYd1aeN84+B7h8ZrHWVh5xBtgyxWw55qs9ZBZOaj3IVc1F6ka7yctZWGd2l61iaLZeDKOHUkXull1KsbUzOJUlarnU1CpVINjWITVJ86fiNATXBg2j5m1+8jvD1Om2LqDhRUrh57jxQiqpsGXmVlr5jtoNpahY9GY58CiVq3cwVQbfcinbVChgKNZlAZmPjAeoRdEfIuJ9Tu/ootqWSK+wEw7vV/YSbRKAq5gYrXiF/b4gRFTRv4JBDVjsG9cH5nnVQgqEv3RLEoTM+8aD29fwFHMtDDiaJhyeD/lhaKGkOxpbXV4t90LWeshozwdU3oX94LWDAzuYKrPR8u2VFOBgK2YlUZm3jE+euucH7tUxQRGPBGmDAFXsdBQ58d2AWyV3MvCuh1TRhEf0gC1K6bVrSrV0XN5C9GyuWbMtVpoZpvnIFoX8BVm2uj9srYiJXn3huVFLaHLT3lgQ0CHizigtFm3Z3FHulObqtSQInuTBYz5sDVlizidiYa20x4u2uYxtS1qBCPeAFtSwBHMNHfuufWIwRzuZqks/VMDUdOKJmNZaGHMYTBlcjd9VVJLCv+FYN11LLTS+yVtRErx4TYt1mgin5oGI5Wx7ijNNFL0d68FrNSQD6PmMNOG+DNjy4U/MNPUwl0QLPPYmko7I14DW0LEO0uivZq4ciREKiK4h2KE6rMH7AzASO1E/A8TjXTcCaYsBjux0Nas/xwWLQv4OrMhzs+pF0kX3OXMBpFCPguVCljsL5mWXrN3e0BrJeIYJloZ+y9NWURarVQ1hsq9EexyGL2CaghjHgaTDlhIMYma5zOZoHyi5m4WQ4qSMy7rACM1EfFuZjWDsd9ZTBkMBlNpbZa/jIh2RXyAhZZGfLOEgP9endUmMuQusKJSHkW3daqGkKWQ/24DaA24MPZOLTSE78CWIci8qdkcCrdBMCvgGs2meC5rB00TcQoTrfbh4sEAEARWSgtwuSYa62Py1hYw1dfgKiYa6tw/3VVKMugXCy26EN4qh3GLqabQcS/YVO48ZrMYc2LX7l0tAKiWINr0axZrSOf474aw1eax8TqhqTF3hylNRtGiwjvs8phBpa0Rb0KQwmHYIqpd9M7H/vvb7z6lFaAloM5R7SEjztsAtsoafJbZGD+6DBZjWAxiWbmrC0ZFnMlsjON3RlPhedNSrn5iY0gqg71yYhJjzhsIrSrvNllLNYbflWZkq0WxWpS5F6JRAT8zx3NhPVIG7LxazHNR6Mj8faaYsbbePMREm2POW0+MiBhTJQ2uYKaxceMQmBIsdmdEi4v+2HujvP8HizH0+QFpGlzKxF7oI8czkkRReNM6iyGfQLLRanB+5G1arIk4rCSVZ3xskvAROJscWs9QrIm5R7rzegTp3JIEAXYYfuBBxy6iWkXPP3//4/ffT9sWMFXgsR2V9pxdkmAKnUkqT2/pvFHrL7In4mXpPtkzSBYoWr/Ldb5non99a5jKBXxRszkxf4amE+k+3XmTmHgyokkBO1Jpz6XpPtxDIgAGO06ji6Io8usyusLIk0fDVm7Ev1gM+r4Ui5EMaZR+wKzpBsV8I4VzIx+k9ApHANJhLPP8v9JHEY+CVshjGpUGjS3tZL/O4nFmvcWk91PA913HYl4ckz70fB0ATmGO/4f6iEMr91rtDSfyf68ZJr1XzMXh4Swm85L9YwAQrxPpJYz5OSoccBFLTzjhfy6PqWst+qSIB4CPmOf40XtRNPWmIfAA+pZTewrjeO8KRVzHbNGcV34OrYUUayLekxSxwcxZM//EYlzIs9C1Y1NAMGBFr4l4Z8V+bdPt/xsY9rhF5ydYzHqevTDkVQAQKAbGX0vpLSQr9lubrn/lh4A/MdszqsBgFplSkh5wuWREUPQ4tntF7AucG/9/Udb/Qngpx//vFfF5NcdxSAF2YhL2wpCXI0Bxv96NTD2CjGO6HK/+P4n/gZPWYcdaFbA/izU+3LDAfK2FPShgJ2EuxbyYr90dkTH5XbcCawAr/2eoLNzS+Zcych32QascJq2m2uI5p67ALqT2IgQcdDfJXIyL+CAGPvIDf3u5NdLK/xVF/4HgY9QUBnuujdZNoo9vAGeUx21abIn5mZiCmb3j0nQIaI66/k5aH/G/FsDgJoAA0KO2EgxvBvm/gu8PDQBoMQgm0dnEB+BgdMTHmW2JeCNswazecX0JCADcOw8V6x5C1gKwAgD1jOye/KSNkXL8xh6VVVsCbzv44D7QFDJjnTXXmeUxZY2qKZ7bwvyfEq/ZHSYdXAgOI7N1jyGAGEFi5lP+p/U/3BymHNfYU/hZHDKvkMuvRnHFXT42KXNfRKsQ8DVmS5yf3QwCAFdq6gmecwEpAYAPm9K6WxAg7Ui/tPWP7hHY0jz2UbFGedpPMpkTeUIxi6GMjHq3Yd5NWStqSMSbYVHYbLkm7QnL6svhMGGVbQw7Q1JdSPYYx0/LsxXVmo6iZOieKyba4jdfDCp61+jgzELEl5nt8C7fH1qgOJzULJKzbZG/VgzK2OAqJtNYyg6r2f1790lZ3OsXq5pTirJzMVi8QJN4NSLsdn78sypmRHwGBomK6T8vtD/PM2DL8ymxzPG7ZppuVPRZ/d98uhyI+KVmcwaN+WoKI4MaxSDp39IFwxBwALMV3i3pKpqEAMw49qGHD75kjRjm3dzekHI4bKJUu/K8AxmkPobX4MPJ/WHKEHA8xarQj0wBKx9oNifrD3wD0yOuYjIi4lWwKO4DOj6sxS7H2SivNPPnLHaVdLQLQ+OEudT2mLxajYr59Igh4VQWc4RvgLfNxfBXFhNi/l5nJAUQonN9YTazXREfE1MWEs/XZJZy3TC4lzBZdRDd7ySbFPOFaRhyxE8lG5N4tWtgfIzjblExwMfhNjAo2bvJz4pa5eOFvUTLY6yzVtWqxG83ES8xRPWIwygG+ZDLdoTv5ELT+OCmsqgpUp54LbxxARg/SywIeR4syhjwTylWxZwAq1oWgi8zW5V5FF7SkC4091HMicgZmyKiY0DHPnye2ZQ2j0aE6d5hm2+vpIV5PokAZXHvYbYq4pEAYMpibLxajBI+5J3rHkQckLMtPvJcdF49PDp6uEOuuOLNDQK+xWJI4jdchOkeuLRNqgGZ79cbKYvzrR9QjPKcNnHS7f0g5cDxFWabMo/0LXRzxA+ZTSH9y5sAio4O77+NZHrw2FZ4zSJRMwqXvc4F0zwm/J3Myuq1cHQGgvJ6TFxZ1KbklXcZWw5zm64tapFwHoDgusjFTR/SYofnzHu3BgLBIONfYMmJ5BNPPLyaZghXTIeH5S6Muo9JaeKnAxsoAKOlocGVzFY552LyWtgy4HEZk0WJZ03edBLg20HEgcxqRew/bQWoIuWn2SapUmip6vIdEWG6x9Vs00CV5fsjpZbmYusWZqMK43BhL9UyoMHXmQwipZT83fGwdhAxi0mNiPgS6hWpF6iwo4iYoZL3QQPTIw5loom67tcn77DzqDd//eXXJzeDloSAXZKKXYy5LUw5fNjsGRaLOt69masdNDiZWW3wbuX6UsJjHMRU1ds388401/eQig1DX709yhiwZ38Wy7YrDzy2fpbFqHW8mmjIBfyCoiYw5hEwJYhFzPyVi6ZhRwqtLNm7KHbO5fl38zKgwV5UscpFs7uplgUR269ksUnK/FVM7QARs5iLCZH/EDbdSey3iGnd9i6YtpMOIqW6oToOKwc8Lu+nWCLFJbko5PmwKHODMxazmKS6aENZS2hwEqliQOzHNDOSJoy+jsmiwl/Ath1ZOggt9X63siDi3Ws02yEk40SS18Ki7BE7LGK2KMtvCNoO2OXPpGp1jLkDTBqHYddRikH68AjvDPPD5jOpSua/v6BqhuNW5UEf9lrLbEXiE3+dzcR/3tseigq2sP1yZjFHE/eVN4YAfPA+UuvzG6WDd8OvJcmcbWHmMT5ahulrOfDm9Q9ktiLk+1omNNjzAWZ5mbQrNBfeugH67LrjsGE7DmsNKCoase2tZFZTVMjvR6f54IE95qlUxzskSAXn8I4/JCVVpJRihnA+gBCcUfCYce3z6ZHzhuPbVriIy9eXcsHAvERGrhIRfcV8HJK8pCUs04YxsAJ7/0tGvny+Wrxz3jvnXEg2PgpVe4Bm8D7j2hsDBJoGEKDTZk89y0QXRZFzztecypKtQwtAdDbBA81wAOEWlqpKFnEujhz581bQskGRPeVvMnblcjEdS9Uhee/CmOT8q3YHFPiUYni1WO+WxWTky+Kdo/PVoJkpV/0+GCqM0prX3Drgi46tAdE0MCjccNB+n3z0OdeZbZ4JvGXvsUC0KQDbHnfiKdNGL6VWNcR/zqmHooIC4OS/SUauNBeRfHz7H12cjpJyGphTxMIl75zTGjCC6rZAz5uXkj7yPp13IclFZOQrpZmcO3v2XM6ZNfvnkzYAFDVqsD1rjnTRzNu2B0waiGhgkbjnQbsd/sfvv+aptWX9xPF/LXz4ms3gLAp48x858G+rahJef9i3b3v4jz/fvnfvJoCiomKB7Kl/5En6KIqT4ijyJPO/nwIcxBLaHGqu8Y9rzqkHYAyqXgzQ7dZFJBmFoS+Mw9CTXPvT4W3HLCcZ+gqUQj59WlY1u6MVBSCKWhXt9Dvjmit0r28NmyZR1VhrkPwBS22dM/nvs/qiPQF7rKbmnFl35jkAHBKtoOIWqOt3z3gW+kQWjrunbx1MYMYzKlY4b/TxX/j8Fwd+4Yt3dW9TD0ACQS1aY4D64TcvX8PUqydc0V8AtLluGUlGkS+DZCG58KMjkNIqathgC0dGUY15H3mu2ApaSrIaY2B1G2eASlFKJt+OYI7bag0zB5aqhLvEPgdArRFUpQVQ1+OAZ598n4nvPfny/j2yACys7M3YF1F9ajJeYmAFNatiALRoe80tN88L87nww5tuO7BFBoARAM13u2UBE6PUwoHt3354FBAFEFNQ42oG/uG5Lgy5cqsyJRv7keTqBs3pgcneHP83ZtYvfGYUHByqWSRA4gaJSAxEABic6PI+iZlHheHN4CKC2j22M6yIsShs2aFD+w5IDBQAxAJoNfTB+2ay9Hu/cuYEANFhHdqw6YNPx7XHmHMqg8FUK5h4Kcx9Q1tpYOZ3EdD9osYGikQNrFFBssG3jF1S0sMRYaBR6xYdDqgaI0EQIDEIjAiKigkAoHXPQU+n/N4Pjp7ymhEAXHSwVAHgPh9WR7dyq0rAmj9LtkLkGXtOolgg3K+KZE1EerFtLyRD71VTWTTROQsA+YD5czqgqCSiZNEgQDmb4ByMFcma3rHX6kLeVxGDGRQz+Kg9s7UYILpoJFw1ZT95LpNnwaN+Re++aPYlOeP7sZd1V0FFRTVIHbx3MFk0+IWlCh+7FPGaIyoCg19KfuVyNi3IvAIRtopFy4tmzV7w9N/3hUf9Iq1WLOmDFm9EJHktMpX5v9PiIOYaPMkojmNPMnKrpTLisJRixbP2TC9an+rKjZw3BlDA2tgAARba7Nv8dzdgoxHjxn2+HuR/A6j8Qum+iKu+nMHCKHLkBbYy8O69a5KaUOT39vTdL1Jd5hWIeGVrsMFi8r0bO3fC/5JWDpbUdRGXboE2u+382g8RyU93QcUD/shkwjq+zx4cz3ZtKi9OcO4VDgwG/cHCd9Xq/wwQzFfpLo34y8YIULjFPvvsCGjFXLPBDSwGZM7bzJsT4o9ZsohoPZmnIeAVrwLH3T9r5txboPjfUeU1bdVuyuSjgEKMUQUAY1B5h7EPSqmpZJacOW8j2OMcrmJHqSXzHwjulQ8UQDaTwf+WiotL6h5NXHIsoEg21hpUZYNDKTV1vncjBNgrgsHP/j116gr62ihcNMF5vFqr+I1RtUTk4wNwRhgxk6WWrLO/9jO95acnDIeHyQZQYzvdS1cLhcveiIBXb0z/WYyrwpNzjweCUfbhUuY6VFeOA7aNAByMNgYA7AL66lP2vw8Rr+Iq+s1mXDkXM//YQFhllB5b30CpI/MMDItAExzsFij6rvTVp/LEDES8qmvRfx7jCvmY/GtTwKI2A45itUW/C++8g+0izX+jY9VnfhYtvMprsOEchpWIPDn59AYYRW26sNEjmmth4c8RPIy3OJ0RS3SRqxyLvhfhVR5YDJjDyJcpciSnnNEUUNRqxE+YWW/iz+CdcYr3XFyCI+mjyPnKqK7azvlXeWAx8A0y9iWVoiT5/NbNACuoVRfWv72Uipj449g42wxeKSXkd0//zUIXR1HsnE89BBbe9OoPDHDZTNLFbmgky2tnrA/ACmo3YG9mvkTvq4ptfgnRNosjmPcpXMxJHZDd/uJnpzSynGUILNwP8dUeqEH7S2cwvaY/fXebqQCMCmo54F0sQ3IRSR9FUVQ2yUIZkqZlM5w3DWrfpYtiR3oXxeQTTWABIOiy22F33/fFpIlLojDqnEjKEPQG+Fd9AAu02/7NaSqdVJ5/BwAYo6jxgD1yHhLJMGShLxpHibFPJlkoQ6HwIe9sE8k8wpQ/HgIoxFiD4m16dO/RcfPNt/sVKYOo9r8e/tUfiAHQea1qBya+PwzzHuvA2NykeTDhL4/u2K7dUY8+/OgrLPcD3/rkFo8yD4XtfDiiaRBgkyu/n04un/TQ3gIVJIoaa62KIP1eD7J0YubBiK8CAWKsuZ8y2OGIMDHisyyDqC5tiuIDkzd+9v333n//vfefGThw4MBBW249BsDkx1iGkniCdRAFkO3XryMAGJQumjZi4gOUwWa+SgQE8kmmwQ6zwrlJK4oOtqxLYEVMEAQGZW9CwKQbKDKUY80D1AoKrRFUOmLSYyyd9OhXjRQ7rBG1Bg0+w9yJibciQLIWtUU12QFwwJlkGkyO7wEARFVQlRHTc5EBiQe+aiSCR0Q6ySFmIIyawzxIfFWKyvqIQ+eylA79PKY3VHHESWRRzXx2rHOvEsG6Y9nfoc0P2BGxN0sZoLK2DaQqgID1v0nmUkqb3215vLIMLn2MJJftDI9XjT2+wnYhMx99vfNWIOAQMolomz8ztQILHPUTB/4AcK8wcLb56aPP/nJ7eLyK7HEVSeXafRBhZ4PDHuXAe+ZLNCsBstvvO/fTb3dw+D/hzuOMn6lc/cYYYGnEiJmPPvroRRsiWjZIdvi/OQM6G22LGejw//cOVlA4IFLvAACwZwKdASp5AscBPnkylEckoqIhK9YNwJAPCWVu/Hts22z8Q//L/wA0DrebwB+h38p9ftNAhXAP0A9EfqB9AHEAd0SyVd66QvgTJUE+9v33yt35/TT/Z9335rP239X71F/271AP2w9cD1cf8d/0vYA/bf1lPVY/tH/h/dj4Av5h/if//7AH//9QD/y9XP0k/n/4s/sx85/iH5v/Wv7L+vP9r/8nrb+IfKf2T+xf4z/X/2n/3f8j62vmT/E8QHm37h/qP8d5nvt5+d/vX+b/8X+H9n/9v/gP9D+0PoP+S/sH+0/vH+Y/7X+n+QX8b/m3+e/uv7q/5L92fmK90/43+K/5PemZ//ff+b/m/9R7gvrL9F/2P9//yn/m/znuV+rf67/G+pn51/Xv95/eP83+xH2A/yj+i/6z/AfvZ/kP///+Ps7/Af87/Xfuh6Df1X/Hf8r/F/5/9nfsB/k39Y/4n+I/z/7V///7Qv4X/q/4z/S/t1/////8Mvyz+/f9b/Lf6P9sP/////0D/kX9M/4P9+/zf/1/1H////33cf8L83voR+0f/P/P/6KP1c/3X56fv///1JbejKsXudjoYiEiBhbP9q87RBfuLZP6AQ/vjp5Mo2GUm9jH+kHa0O2D5LU+T+327C93COnceofpSu0frTAfEzTSPiXkli5szouDbjiJmeh+6A0cf7jpmvWvMuCklAHFv+pyuqbExk0Cp17e34PQmrlrForiUJW0df7E5ow2/QMxDtqnJa+nBynnFcSwarIhGbCqvnxVeHfJ3D46CISWDzsm9Tr6peeMumA7oWzPzRFrx/pzGaqrpOjdGOjlaYRj1hghGwBm2DN7a8MrwKGoEgOgvuCffugoOXpdIWsND2GMSubTcocm+52hKO372RzSO72vSb2U3UhUeKjshuJ2sX7xzHfOaSyRAgSOHDX2Z6gnsUThe1edJZcpacjFsUEFkzbtM3OGLyP+p5mxeIa/HC1zr9WCwLTHDz/jiLvDp789UPPR5Vg7jtfZb9NeqIo99LDAd8fe0Pi8ulETrJyp2xPU+9T/f8GXoe1b3uhleXmYJTN01bII5MjmbWTndq7JAPwS6e3bpwZ6QCdSTXfzqssz3j5v3VENx9DtaZshm7N9RyxE+cK9NBQ9Rrz3/UXfny/u+zEzQzV8uqbadJix/mfzbpaNW9mNcOS8IIMO/tvT8/mI3A3S6hYJutbt5UI9vnqSJvmlROB6/WRpMwj8tuu4D24WWjZC5SlSze3+IRs8tOgdvUzcW13jwsd74Ni0cKLlegqDkKwwozHQdPP6kUEPoO9Kmwu9Xp/5+1PMBEu9/9x+Gl/GojPVIOjmgIMoiWgPVCCr3JjgkIUIBNupqOZea3XojmF6yrwuMHO1PHUOTgnG/4tFo3XRtg73/hmlwSSRUiEyHcIwHAoGv0YeSFOqecOz0wLeSSGddy27CqWuSeAXYl1zTAzEWMt0FtSyotL0QiRtvVYUkvavQQkIOeSgOQv0SsfV+xXYqigZF6OzpuPIRX35fpM/adCUO/PJOCi7NEYo75OiQs8cwFHowZ+XAQRWTn9/fCzgixHDWNtD9EPNhIUMyrF8ZU93+oalWBmFn812JPzV+GQC6xagB0EtoaahkpCHsX3OoQN3aRwgyuV+SvVzeLPs/tlcd2pIE4Y59TtJUYPPPFFTQhQXi22u8jwz3TcSdywqfy2w7is5RUIF+S/BJLuDOfsAqAcKdfgS6tQB0MMRaIcYtNzP6cMFv72fXxpK83JDDG8sj/UcDcNTdJ+J5Tq1AKQtfitinJ8asPp3KwxsEvXsWisFR+rqmZHlvMOip/cSi3QPLgi0HEFyA7DV7xp+X3tUKULecuG3SzXzeow0cI99+1Vqd+pAVWjvv25PHB5zdo30Mq4cW+0AUUECKXreEhJoj0Z27rOUIalKF4BlWTvawOussMy403TbZ9gclXxAx50Q9B7uMOVBPv/KagdzScwPdww1RSTZRQ7k/aj5Q5IbiGVzV9fNTcQZ5lBDUAd1aosSividrMd5zWU1V+A4A+95GgET/CJ//9HRfUX3Hp2T/J7XVAc8RVPTrW9ZQqSNVmZVGurw0w5lz8Tjocbx1MKlHDYtCNrNNEHVHU4OhHaUVJSbr4dZRUMocjGvFORI1enm1mzNfGzS+ZZbvw3m6Qiu70WrqnRHixcDtE7LtUTmxgOWbCfzgYcApXCSPSVLejnoZ3nNcD3ZhE+DvDLKL2KT5BQUKB5EftRHMbMYTsxAX/Y20khn3IEIxSAzO9YGlJfPZlZ9pZte8laJ6z4Edu7zGIofApN1zJdAIZIiWRhJIAE8qOB+CVu0s1r/iF4azIdpGq5Dr/NsYNXidVfs+g4HoPEOS7u+TzT7+yOlPEA8mxgBwCwsQb5FUAP4/pMvDnCqmEnipvpVNL1iyLN325C/6AUjp2yV9q//JwS8pMCJ52AsScsj6glB5S16j7VpFOPO4gwj2E181T0CcZIJAb23Xr58oGT5agYKEQuw62XirbbqC8i+M1duWfFPT1/5WqMLmoGk1lOaXzG97ewRGb9JZ7zDKGosbOEI7ci5gut5Q0vJMQXcTH+WM1J2oN7po9y6gVk3gbzowfjjZm8DWbbKVdOUSotAKQkbDkjpNDdJnPfHhGwX+mzZAgTp2Pw0wXR6sZSXmKM5flfNdbkMazdW/feQ7GJishZyWhSFjV4AcnS7keBZn/5DVXW0Yqm1CxBz3BLlloGtOmVfDVKGjGqofYQ13sSZZsBxqDyyyS7xEadN49/ya8XehOnMlRrF2e9SJ+Tzi2zeXhjPHv8ehL+J0Gvvf5eHpf5G28fOkXGmFYtP8BPr/uzQQQftudR8y97TKA9S/cxjH+oPk+LxJlBl9tl8FeKHOp0lriyP+JF2lNQt4EV+VwDK++Nq8q9FQL+6oB0rdVqXKn6RR81cJk63rA4aZ1DoYRxGDOR5w0GaZ4bEQYviceJPaanRsJH5UcyFevZ7fQesMCU5uZU4PhBCcIMVWGWjDceN61ITWuAGZYu9F2yZgJzT2mVxihO905elAcsXHWMGQ5MbI39oGeX55CBMNL/gMy+vNAkkgZD9w5M+tBkiBuYPEALAH092DwBAKv0cj55RTw/ZBKubW0uRgdqFNTqF8caqztRQoYl3t5oh2tBakqvmKtBOvMBJYLY75oJ64qnlUliBuFqhd0RLlAEWO/O+aFqdLrXHM/cQlvNpOgLx4HebzM/mSXFtt1oke9EbaOeg3CGvbP3JW8kg+Axif+z77ltB4euyLr4CGE5SVbhy6HkIoOwETaiwfk0y30poxY3sc5sDoEq+bF/8JusfrUq9sqRRSLf4bwH3qgwo9bD3iFU1ZqJ77ak3l8Sg5yXvqqyFlmpGhaoFxh0c8u5BXou9hfDiIf/5nwd+KmrSuHPD3h4qJi0ccb9JyEBeDK14BDjbBheb6C8jWDMr5XtMaTaiWMGWNY2wCbehVvlQqJQ7Cvzgq/3V0a6gzyKtI1Ytu/Z6w2RPEsDl+MRCKZv6E7Jsx9YQ7S/hI/FcQ5gbLxs+ArD+6kSmM55Qt1dWj4NZ2TIYBgDaGuKxgrNYs/xQ8N6kVHdbSBWWOO7mxX6nyiZnWg9ST49wqvxCFeyrq50A3esIQnmzl2OiFXHgryrza1+I8gPJOGf5F8ewVd/tY9ZPQgapE0K0oKSCkvBD1ViJT3ZwYh3XsDdlmwfkhtc9hKfWxihh/lysEFsX+SzRT6XLmTul3CSM7gZHJPenuwY+TxbHflyKfsxrb7tS/RfwOox4O05qn+kSwrXPvII0xtWztT5eBLqV3dSwNIVvh0O2PYzTn+wpDv3qdRZO26l831gwQ+FeIgtdJiY4vTTpk6NkBwnby5v9aKUMDFrFh44rneAmCuhtjqpmURMpEi/GHS5r6Opx+nRyANu5WUKYoLJVR4OEi022i+0UUDfH0BnwEfTFlOADIMWNSfB4GrF9ObkeSbPAt7HUn1xVyi7RsLMQBJW9J9wBo7BKmGYpgsi5XmzW+5I2mMmRvqs+mQKG5mF9Pl9xE0OYIz7iZVAzkF/03O2+rGCy+LU148vYRJR7hH/IASRpkAkTj5N+mTam4HFsZTy31BK9cCP7H+zsJvU3NSWdYBYaFmvK32dXqXGkGAm5/rOG1GGmfkhoq++KFVk4dZcWEwI4XyVrVTe399catHBw7DiI3OD8g/xPN+rZ4GUzkGkCVpAjfJZf/RLxyr3gHHCUDI5nqydAhcpC51lXdBJE7yc142lV0ZG6qEm0fExSg9EQTxJJY/MG/pT1AwYAaPEZaJvbhqTpEs6O5fw0iJUfInN8hkbI6G9bDZmOHHSSStqeOaeOl4FiSMAwKBTA+5B9OEGgmVW3C/c+vaJBH2oKBH6G1w9JJWJHEy+DyBHyjgkMHiKKzUQeGAU/OAp/KqG898yq+gt6bxvCElgfl6vwBou8lQ1tjf4Qatn4K7EMBRurPXo2YcO2PqBONae1dv8Tz/fU2zeWm/y3pAOU5gPrOPiokd/nLK9DQHt6x5l86ozwejqvb6JYYBLKzVrIM6O4RqVRqnAUAMNXmwXTIRGgq/50ssyEmmuGKdYXoarKggCVrL4R8zye0zJ0gZDsxSRvdhCSycRingSnWFK9liUDafYUMVyFS3hNJ9nF/do94ADbGbhigjwgbXC6Wt1cBwSgzqKX1OXfs/6Zia/yz9vG64sqD+Y6/FM9WyDfe/FfvDX39VcKvAtWS+bK/YzIXRoPKAVw+JhfsfTE7SpoZJC9EqIJ9XJXj+lW9hOVe6f0FbxXro4hlzjg/fvla9GT1HJ4Fqw3ZZNznYSnFQ+wq9490Ey8jtMRIWh6jIBB0fO2eRQ+bKkod5wsKDMvxl5D8CgRe5tBPNGEDNBdheLluITmzEybNGwYbTUytZLQqxfYP14i+A9ym6KEhZOFxQWxEzFyFkv0y92dBHtv6QeHTK6AAVVAzTMkRTnXUptizr+wUp9pOKrYdX2MJVa3qvWuDSAISeo5g+OxduEfHoci9DVWbulFXhN4P1+vjqgNP3ght7vf7vQ/JJwGoTi5EW7/O+wt31rIH8zC1RxxfyMb7sj60sXLXPE1ktGdWsnVBe3WDUu38A7TatCdzVPiKmzdEy5o7uTbbzfqc8N+NqFkj9R9q9T4gNV4IH9ivsQYv35XioxjjD3hFXgoW4xOIdOLdYP8sLsmYGHWoSzezU8z/Zl6RN1Au0602vbA9vrtpR0r8XpfzllsJNUpZiRbGDSP2jV0FtvGgFjTsfzeYf3f45inhi91pBk+d8p8uUBcXsM75m1jeF14uevukl/EW5SxGK3TVAyq1WGOHk5X5eYNs+u5h0NgvTrFTrQh/GHkSAIRJEb3RhcYPfcSLtA5aLa2tQfYF/c33alb2NsNRedUWy2bj/qMczIfwdi5h/CEl1IAP50YLVR8p+2oycPR4n44Inr2Sl7xa3TtAtieoJdBJtw6kylaTvZB5eY+b9WvusPj8L03imzy8WF8zwAiat4yOlaajrcfAZX8ow/deltQeCZQVd0l/i5Z6AUe/+TP78d3TEF2Mh87U8lqYVxJi8nTKcnh7oBt5qko7fzAFJPOrQHajRtQFInTA0WBubQx+7/LfhepdlCUeHK4xNB0IlByQ9eFN5FsgdJ7CRaxGCoangervQ1LlY6HNdg2FfITGFHitk9awmjCnCgHKegH1TwGGzGQAOZZfK4ubI7EY32OIBaV0IGPtdafSVlcjTknbv5YY+6h7Vq+XREJxQS+VKKO9WGuXLKLUHbhyQNBELoRByTivaHrowIKi+TmXHXcLPYEMW1XqNLpEjOq43aVrRVnAwZ1sA2H7pXWckN8T/u84JXAEhESluO0yikHrGbiMLOFh2VgUqG5ArNbUtYw0f1dc49G8E0hh1zLEAaH+RbVlvlpZY8ILdivWtlk3pFeGCimVrJDuU4k76WrCQtmQl/hWViROk285ybn1Xrn+c/yPnuhPEIPrJeeCHqqtKEl0h4QJzOt7B9iaH934q8Ct0Onrai4joNSzix/NsufwjifdH87us4QRE7mN9Yx0ConZbkGuoEvm06YKXF/T3yRoSriDGTF5m4jeaklNx5bbzDc8d7hNzPlv1/QdVnL/BdKYIK/DCxUrybW9q7nBzBuBcKn7AApVrIi0qwT1nNl+BpYLqpmAjU+Eho7tEKNzi0K+jhBmrGF0lMPMFbSb3U6QfeuLjvDU9nuQUmUTVQ3KJuImL1RsSGj+5z+dtk5NjYnpKxMZpbs/5GFM8bbkJ/Gqz2vvjFLBu+owXQwG6/qj/w7C6dkJAIdjyxCK/r/aFU7SbZzwM7CliNJAWY4RRjHKuoflL7jcwMrBjaQxsyYkfof+9vMVry5NAAwa8ObmxirAg/i9Czpb35/vUty7YY9Ghi8UkoznXpts56EEBPTSNADt7QNXsOwPZvczien851xB4TNlXnF50PDEK+OkwqlHWt2WRbBgplk7KrCEs4C6Lv9lAlT7bD7kXp1hP43Jh6A2B+cUiJfLYtOtNtGmHoyPadabaMYc/9B+hNGmGO+WL2pnqZq2/t9JFGcvAXJV4mzwhJ5MAD8h756FG+zwf+BXe1x86PXPoJj32j91mjpqdXGVeGTSPzePP+DuqVkq8btcWR2d/7q7zhw0lKF199DC6ufr46u/M5RA+OTfQlcG8E0cTc4oyyQUdEgah0IuIiC3FUNDRg+dd/VSEB39E9NcctQsSa/jfTkhYD79j+kXQ2JakvYcBpkrgTnZnN4vrmfkSX5iF/KpL4AYkro+dVz4VObPd3fwwL0z/eEXSs+GEmmvRsMyCqNyQJVfUFp2WFckR/jPsgmXP50SZVB7ndxvosenaMQKd/1i4cCQbvXo4tN1G9nPbACUYMgyyS4h8y/7J11PMwITPd7WMIw84mtGSDpq41YnvnvZnDqAziRSyCeuMC+dsVDWk41QVrOYGjrBl3WJdgmyOm4IPZPMxn48/m1qbC1t440QhtseoshL7r2g1WfZ6t1wEljtW8JehMT7YB6nrHU/3/vp4TxG/lJzlYjVkCakOEcmMHPqwX0DSeHc8vCY2ZvAZKj/itZTI3frCF5oPPwMs7QpVLRof5bquxxH7qCaYMT11rsKFFfYEDy3aiqCEL6H+EIYFjaBD9pTZHG/ZK2wkfxs5ibUdRDIVUgaQ6sQB8ntCJgRtUiPbRgoeBHcQ2gbdjEMvVnQwOEP6RlHwGwywTZy6tB4C5MRQZxXf80Mf8EQjt2OTTMNxJdihxIsOur/idBVrRQaUjc+QnCXNntDgoBJmWgr/cK6MOEjxORe0Ds/PYAOU4obqGSqKS76ic9tQWiCVz3f1Xt0jg+KyX9en7iiNSrycTnDmNfrwvkAT0CJpZilqW9AFTPstTNjeHRE+c9CVm8RuCrNatapyh9ZIzYSrxVtd/TszZPs50ofxaWMrROZo8Lh+lVjyZXZ/I18bQs3TUipO4LRKcagRYGl9Zj09INUVFQoldwOwY3M7QWtJvn8xzM8mdAYDQoT1yuC7mqkY6ke/wp5R8KVpAUXr9Q/InhJaFxVByUpieEz+ff2/ApGtF0/kSyBkFB1ZIPYmllN0mlP8LRhNG536dKRaU2iel3TM9OkP57y+j7J5WDi6H/MSJW44V2yDBu3e2bTB+0b5y7vIikjlMIkfQMC2Z67oADZofgCKyqPSmGcVb6pUXVmNpJerqqRlhXYq9Yj6i4ZStz7pMBzoqjgoxgrNBfan3JsG2gRcPQIfswhiMAzv18aVsNPvlkfFD7CMQ5mT7/OR4oJHHe+QokZpWyRYlNaCd3bRvJrGtIcyjFGvYu0cZJTa3COtPf2/bXH8du8g8wVNQ5oPy5BeACrTLS3Ax0ljMWyhY1TqIEqtneQM8PvqYVZho71kRVQkSXIk0wYMjnNU4NBmYFFYwR9O/8GXydVQ5m+jAq/Di8yXM3cOAOkJeMkpYgDhbopLE0uuMvp3co73/wDuaJyouyyOfvv/HoQqJpr5IEz3orx8ncMZGFMqZsqMrHh0BfeZXDu/SLLYABqEXXih48bl8PYpK6/jZSiVAoruYV7F/GHp0knXwMGdGgdkMK9kqS1tvt2l8Ab1LHnH5BWHWGkeotPji4QW6z26aiBpp9CT1LAps0oAKzXEG1imqqtEe6vyEr2JEstFTDR5Al5DEsEDb65Qm51QRj9eoNCxwEbv7mNZFvnmVT+uH2y63QYCHxlzBc7RMTgu+WrPyT9w2j3y+WF/fo4lWPjp4Js+NBKmkUHMIjdr37B0k3He+5xRxK+WCeI+24LeYbTkZp5L5NVeQgc2szrdfIxcpPZZBqf/fruEgQ8tb+otNTGI+41mgIXwaRBqL/h43EmO+TQ89U06/gX8roXAnV6qWy75U7jn+u3fij372y9GYgq32kwCR7d4giI/1dTEi9ki5vUTLJ5wDspEvfN/TB3KnPx8rWofcxRj6itUrVnzbiPRYR8WpDKXMMnVatJgcKaIkaDHDj8xDr4f4QJ3o3sV6CGyL+A5Rsc8DdiXuWEGpcPIK6U80Ri4qVFvK9KO97yNImdiL9cK+57tnFzyAoRHsZ9cAazVAYq2/VgXLg/zRmy47Z7kWU5vFTkJN/9EN6XpvOXQ24cbzqvQs9DxnTxaAC2Pop+v9Ri2DVmfyry1FirrLcs/+47o8j+ctmHASWIdY5EeH27kzgDo+ezTuuh9bqoKZtv2f8/uOTbuEWEBq0B+I5SaHgtcOHP4LtbNkv+tgEKkI7l1e1B348Rn4tQchEEhDHXBprUvoLCDSzynSTbCBLebBPgQwrCPwlJiSO5sVIvMFHs3rovjknq1J5xA9wGcfUqVrcJmmcpMX+KjzNopHlV/Q16Fb71SEerkGqrrH6mTIl6tN9tFDTk3HqBHr/fOirFpW87qTbFLwNnqvWuA4LwtcLN5EV6ghPo/2MU4kUx8FO8mr2M9/AlUJK8UdFZPf291lngYo1pb4mVKHJPlX2aFG+vZWtTgBLuUfW+WVNBqlAXBzhf8LxikYuNyYGQYRjqkDFlON9U89zSwQB+XNPmOLq7ZcXWx1QKO2fFXSFEhAUkJhI/lfqaV1IxHT0WNMTq7tUi8uPnR659EFMyqt/UxSSNu0qEgr3W3xjvvvm+O5yXlFovyIxT2pnK38dqAIX/y6GVc1/9ZyRtEDjo9xcj47eJUq9g0q2lb2Ho8h8WnCLsViLNzbu5hanEl7I1svFMPKIUbE+KKxZEoSMiAnY+dHl3yO8RvoECsPp/lT1b2Ch/SdFJR0Axhelatx6zVqFpRIPmHboZBIGY4juJHCryJf4mXLCDwp5RHxHlAcOPTCTdL2E61K5kkhYDfwRCbn0FpOpx7jeKhVeo+pJ8a1jLLKJDmt0g8JTmAWp/4l0EBi44mxAXl5Qzx6OnCqwjf5+QH+6PINNLSt61iObwlBwmrxfFYaXqIS6RlD+V2b5lZZSoCldiBqiEPM6Uyds7sMCEoNFiBhDjbaAUMczhpK4kLfHSj+innvRZNjeBZkshdzb6avlqwZIyXcdtswSlBr+NRtX8mXbe+i8qMt0lzsB/X7WVxbuJiIAKzXdie7UAtYKe86FiYKgvT0lydr5EjWkmZ+SqWMotT8J5PgOQfAUNXSkIGUFBqtAaUKApbD8z06lJu8mEg/ZfDB/nmbUU6pSjxf60o9njWzqgV9hqWVs+IMk0iPFP0GxqhfbBrBJACmh+rhOCtFDwTu+XQd2jixH6Ke1n4uoUyF1aIN4/x6j/SSHBG8tAsDKMtp5e3Fn2hBZXUGOrZU09Szhc6l+ivuM5/JdjlWP31gOntIU5JsWGeGNB7mzeACWQJcuwKJSgOB3vBll1ZEXsuzpmStMmIjMRi2gyzKGEyWcZFxgVnJU2Lp6BcVsswA7JwcbpTKta7J2M+l3Fjtl4jQqZutmdtU+boSCigaW88mvGQ+aV0MZqi2haXM+EUU/dC+79obt9PHT9KNpSgvh7kBEFgFg2XAHyc2kaOCEUntdbbOibAe0FsoGf5gpuiSnIX83TDgxCZdOhY+gy1Cr30MxkCfGcDOiKQF9UZ3TuFwcbRuK3n168n8mZuSfHptw+Rw9djIqSEspt8UQxerOoI116tK1bASi796Y9uwf3eXpI1eq4gA09WzyfhYxlf220LBCAmKEBuPbQdqBYXRAWUMq+/Exwqp0MY90kTNSisMULcU0Uu7QNSIli42o4VtnT9laoNUbq7A5lLBp6glS9zR0Ez9Ovahl9s4X5s+6pBBdmbBUi/H150dj1g0jDUtN5hMUlrEfmD8z3ltS8PTqjZYG45yJiKGiLelj9bEWKTUiiIrcSFY65ChqxdfhErpUS/e5di9zJJmRmr7NfErUowRvgt4xxlWIASCmwdqaDIEmhkFDpW8rt6KYpe02vDreLfxbLl2A3W2sayTmV/sC0jLgjaXN9EDeMHeHclWMAl6FugVl8L6RA3iMpHcX4wiSBxKCY5pMb2F+U20ZHXRvodFWdRBiFi1gZZhnrlwJc1J2IKqT4S3HFGj7/VZjZ4sWunJvpLX/PzTL+wRb0Db0SymFE4XpqTyV80l5TWbh4ZwK8jtFqHM7N5LKAk08uZt/I8O5LuXCzXV34+0d3fzMgCxkh353bwfr0lKx6jYj+FOIKuTvu2qRjyiOvm0u8QE+qVnvytu9ZHyg9b5Pud/v/B5oxO2dd89jOpTyg67hcOUKUH5Dmm3Xq3r5EEEZlGsP18tukrBzjul9sNIWA5W2wWON26halqKCfcaQHhD5vqFY34k5gkxr6Z5e8FZbrt13WjMRgxOowtLNo2uOOcWZw3I9w3f7MO8Mz/OA0GKZxW/Zas5OERjQrBIJ3aIpUc/VRV1v0QTH+BmZIPRuR0d1oJQzdprifFv1TJQEToQQpxifnAC9BelE3h4HTANyytm3Myvt4JUl4c+FgZQSVDLd6F/m2b/BXlx2Okv3krbkKECh4K3f4n4tE9P52Xt3dNKE+5QYqHyyZGtBiUhr6AjTomWnkuBQB3AfDPHA9DtfKk6XPG2DCqdKD5zntc4P+EJyJ+081QB8FtCTvZdPnfziD6tKX9m33wiibRzuBKA8lrCt05zBIVV5Wpjal+KhAv0KtfHRvZdI4k6Y5Hc1awC7X3yWlhzBXJWlRdWgaTydCiruS0NXLdT+gtUFy16c3kzE+c0jLnMhopsp7AhdToVgGMwFIJ/qVfwxZLQCrqS+k8q8QUPC2YdKYMjlvLp4c9/dgv0vp4p+K9OhcNMCFbvmhsRraW1ecryuIoQWY+u7EnE+J0chpZQzuduCb5ojzFn17CemAkDOFcTrKCgMx02lmF1Ip3gCalEGH0dgLQCSRIwpS4/IU6UK0iqq6wDYxoPcuCT6eh2wWYZ6mvoQI02FZNAvQeh7YKH3AKK40FRIa46imvC1h29Omo+tDb3AMtdqXjke9N2udwPVaMyIEklkaZbXjlXA6Mpp/CFAh+HfRfCaodH8Vak7Ea060rGGxC3xRfrG4VLyV/B6IyVna6f8JiYQVQ1xR8/DmA58tQpAJGr7jAwM+wZ6Gu6PRU2qsBO8IXsBLPxb2laAxSyoy35MshlGi43qk/RMR6maaT97oCIsf9VJvkQfbgB/tiVwZGVSGcw9OxoVB8dn7XBRqiTa+yVpg65w55EzyIvp2ux0hqoRR6quW3XD4LnevPJc71/57869k3XkBIOt8V/AvH3yknbfkaoEEzCLfHx8nmqdRiCH9MhbcluVh9QAnU0LMXJoVsiYHrBNTcY7+QTpeLuWfO4R/yoepb5w4aGgPiCgqZgc4agSB9iX81vtxfxOxPvruQdx29/8fvFtaRETsDMWG0p3mupcPrlmvR33lS9XxmbSS+Wz/8+TZh7v+vxwuqVTJdz1YtZgcX7NX+QZJriJ65qxyxURrVwhi8iZ9P52xUC8C5XbyeTBbSRr0++owzN2yLn81DAOarSHVSxTr/+aLB4I6rZM0puXW9ok87EBBh6K1ym3NvTHkmBAUSUQaNxWptnQVsgnniaxYW5YcGadyMAllVcAgGYD7gxnIkeNkZFIg3NqAww7V+dxrQZs3uGxYmYtg0F3u2M5/GG4AUMTEmuBCoLsyPiYpgjiVzXKV5b37Ixh1FM2TZTByc7CgL74WO2MAqF9mYk/dKN8c2+SCs05w/ln0EX2z+EXrLjeCZfIVhNPuAnXKTxYSXUQbHVqgzIQT4RYOuNQAZw00fIZNfJBSlgifwumUPBJJX97c10kdYfw8JtBOUVxvN5R6hjdXh6q5Ct2oTicR1OYqNvXI8RqgsIjDdeNs2Riwld0eMvRkjiKhiPHERUmj3pyzsm2Ss6BhIUZG6+wgxAPjs7Q1HAnioSJNmdzHghm3vofBufR7poMsi0ZgWN/2QMbxk1v/QFPWcMlDWB7WRZv1lCcu/dqGMM2Rn6WR4eDcR1hq9MvmBqahhpyJl1/2k7hW+eWiMv7EXE+hTAJiFJ55j1aJtdAcsPVc+Tf60mpfLmxKEbDhfw4nA2zt6aCkadZaiWAbqO5IncecqGCBpTnLy+m6Fov0PkAEliIoTy99SFGZBEu8cdQQNTS7d4IbZGuJrXvNj+7TIn0tCvGnCfanPsffXjKMWeffDK/rTq3IQBrZocqmxbqlc/79e0T+vdn2MgrY3MsDS1TCtjcDM0l+hgv3whP9SI+mpWhVQrA78vz5z1eze/jWzsj+L/wewiGkLRZRuI8VKY3tfo+QoGnCb65hhg1sMy3fST+t+vcX5eKeBHwWO0ml4N1lPs2GQbvPJSI0BWWKrsnasXVJL151g8jsLFZwV6DBm+KVfkfBrUI9rVDNnL5EF6XbC1F/eHyr6TRe2lVTUUsc8uznT8tK2zZ3Ja5Cmov7K2yy5EaCIoZysjTBWAGF+BfvcX0cGYm9qluB3AvLldMTbWlrOaPkBmgmcyD7S//SxcWH5yQ8feGEHXwwfrXcNQryzEBkczBZG8ZCqUFxE+hmP7DL2LcLiQNMvqenFa+SrMP89MNfIjXHkN6JaY2xPBItPyvfELE7dyqj496ScW9aMKtKTCobJZwoHIzShz4MYnwpifahHH27jkje5xOH7DhUHwxNocw5sjdEW7DMsYPlOEHKgznWMJMgxXk/Nh396EDKj9U3Lk4dRC2lfbLmxA6zpiNAI7DhMEVVvFo33qvMHJD6HaKZpOaoaeu3kIGjhuZNIZRXjtPOaMJukGo17exAoKfwxKVW98re5vf/1JET54Izh31xfy2DvNsS0AaGeoWxpcFTFf0HC2ZmdjGqoBmZ7KJVXb5CamIdQ1TG1yqYlgMdUvCuBymowngyZO1YaJbt0a9q2/4fzORQaePhk/m5dvpNQojsC/gDqOhcWOqH5hiUgxpQUTK6brz1ISzWW1eCTUtTaDcSz0SXf3bm1xJGfq0GrByqc0nz0JhJo5h6P9TFCf4dvkW2WXTTYxB62/6yZOggMmkRNUpvGLtu/yD+yvca2Xtwex4J5sftOS7BgoqUYTTsPdbzsJn8g3UXFIvRvua7NhaDZMuxwaCuE8M533sMNLaU8uIhNJgBwdHDfbqKdX36k2PKFw/eChOhO4q7OjqFaiTkCbD9C9W5cGQxEgVco4j4HP7Tgj3vVAQXV7wrIFieU7ZvdLs8zKg6iDctG1os/MnccY+rEpbdW5Ai6Bphid9LPtitb788Vz++3giETrCUuNIctm2GQRSjo5dx6iMWpMrip5tVC17tvJ4NAPREKooiTFLjDEhnLgekrKqOd5/pkTVnzaYevhHVfOCZxRex6VA7byZOwrny+yQa73yO17eNTKqNpJ7JVf8nK463/eTer8gLubS8A5Pfr8lXektIwJ/O2oUb/65d29wlg1Hqc0MFB2UOblZbJf5w1ZPz/PDfDdWxKMP/ynohS8pbn2DFHvjGFXKg3NOk/SGuVdq7YqTECKy9XSfgT3OdrvgAamV8Jso6u3YFCSmvM3bxjJ5W0Kx1iSD+gfUqXsqXiof7DgUTAsMN8vh/4MQVUnoW/Nvld5a65BYR+TP2L9q0i6KqtVM+e2NCgnZncc+vTnA7Ejp8OV74lc2pF9lRQvaPPE0/DFjRt9+dVXiwVeI4LKn0OdNvRyteaC/43b6GUY9FCbIkYgYU45lBe5/GqhFT6yCEgM5WRyxHFXQX3b1muNbV0+nIqPHKqF9jGvOLrGSK9Mmd67umU2q0LeO7/+BC5kq3Te2Eu4hFh60eq/bwGM62tMSBChwfILdtWz8CifDyFe/iLH2gJaBSNkMOg3TE/ZeWK+f55poYpJnOxHJ+fShKXwn6xiHTDUnh/dO6EiRB3u4TeIQzVHFyzhf1FmBrlT1gBrdOJKZAoVpTfWpOL7I50mohUUhTQBB95DaE/opWAsTvZgSQzKkl5BHYHGJT8tjsQIy2J4+m2fY7k5OBM5PoA+tTSjgVQjwfWvYG6GzIzLlhsz7w2+srL0iXLPnLm7N4UAu2FeCgVKKNz2LPAnYjNZhpaD3lcezxhrKwLU6ffPws6AgFi/eflNOsKbESkwSV5hk9QbQ6YIFXzCsHUpGQqv3pwk7dIGms0mc0StF5Dh+NPFuympV2oxVhzMR3IwooQV6vGJ251bpFmdTx0Ken5yQfNoj48R5I49GFYDRyxu3UlajsNNsoSRaAoKlyqAjBxBnQzLwT1HGRK/pFnZoq5GAny6oRQ0Weceg47LFcc69SbBrSWk9sWB4sSgKnz5459Zk5vh+UZVwhl3OSrZZ7Jqe9SPdgc4rsXrfkwWEmIfPstjuE0hWTkNbmPfbUMU3nlzmudFDeZ/o85il7yEPkwHnej8EypVjtMMonVlQtndStSPXx8XzRJFsuaKb4C5Isf3kioBl4DhOhW1X91B7lu3+0Nt/Z0qbV8WFsnfKb5FHrwoQOlfmoSdm5ai0MRWp67SIIsER4Jy5/5qEfLuWZSI1SFGQXxBbq4PJ+yuLugqILIHeN+OexN/+sD+Lmk5pLni93RomG4ESx0JCm5zaUdpJsGzpIO9OS1rEvw6FKoD/u9Mu+QgDPn1eax/UgGkqEWaU/RJjD17HvyuCyxoHSIKPbPiZHS/cHSBKn1IaowWCgB+LPmE17UdvrX0Gd3vt/yNbGkY0S3TWlBo+MH7utFg+zGE7uWkbXPZkstnhlK5AjOk2qhQ9UoRcLI0X+hEizm1QbKuWxFxbGTa2ltvNZzZv4vtshsxtDAyUXhLZtChX0vgmtWAWApEuYzfcBfBZzfeDFyIqOmu3ZWUSdgRG+pc+nOynIgCSY5SkawoN+NJp8Ai4MChq/uYgZeoUcXNRoCzE0zdsHQFlclIM9pXJty2LTYYMY93wobkKPUvuLyoj6P0lSmeMLBVlXNH6Tou/pPhMt6chx4S+a1dhfBz2dMKjsIh02Suyp7jMTvhr5pavwTz4oPRqBBzT7iTtvR+OT3Pg9K0XPM4owWcoAslVM60v8S+7NML7OUU1syoz2SSi0w0BVwbHwzl3xrpyhTqGNE5UlNgowspFlaIQ5QSSdr0eMVfXPMRwCq2PzJ34ohLCS/v9/VfiehA4naykGcRi9Sf80w2OytQ6qLxwgVo8M2Tm27QgiZQVtkvL9PX0BnNedWRGEA9+Fy0gGhqM+Isls6hhcDBnfXTSPZm1Y5c33yUAwUEY/0jkDw9d56RWEawEz3cvEt0DA+YDuVPRfjVd7Tu/pgN/HEXfIsCBob+it+IcC3YNS20+OQHagwJwzsOw7yH3asE40BUOWoDWAfaGIezMxWutoAIOqkXArGdAfWFNK355BYKJMfG89wj2rB0JosycfWyF8ofM/rX0zx7B3sblL+ozaFncoLeC9r5qX49cApCusS/28AIflb/BKD+YmIbX3BsS2UfjbE6OJGGpfEqwg3uvgbm1dMPY2xitSHUAMBiSEbBvI9v7CEVpJQqzY/cPrQhWqEsR3VnRLtHEN8iyaWdYlEr59CMMTQHLwQTXgOMJqWkgogCJSVKY9wLjtL/BAlneP3te7SII+c3stA5GS2O9j2VKsstoOLMHgTfJ5xNRtjdgPZBYXJMsVxABkr4mUuX6Z+9bKLDWqwGQNyQXIAE2bW82r1jwnSMD5ZNMtUYrjWKKbbtryJmQkvllMmyPAjDW/Ng+Ml9V7XjnIrhmZORJL7JqP0f1r45jvRYh0JaOtAC8OskzZGtZyark/LG2PdfJRgDkXvqLBM7JEte/JiGXYlNPRnWP6PaCCi4BIz5S9R9UeaGOzcILZPxBYZPC6DeF4L9AKl/aRZIBo6cwdacaMaCptZ2EVvN2mBr2aLO7QBgYg+gD1nPnoSx8I7o/mpKypefv+UlANZnKo1c1wEPRR0PmgWL4lJpoI2OYOsDtfW/TyIitNQ1ZYuNtRwHZsW3owFz0VF29/wwkwLk4z0dikx+GKX+DO5CFPsJ/qQVJqHt8AQKFSDhRi6dPzsLutQ+qGnxMTPkVCVg/PSEtOzlJGTrfWU/zH4v7xuhuwC2ANmlcXKWMmBAVR8tYBnFTv0pstfoO5uZpPjYkz8c/3d0IREz9ebbntgt/zHa9GUMPUfdRfFrLTbrJX/79MaQ0vOvt/LBtUrj/oxuMfz+6xlnMdaNmVPLIWWwIGv11+yeb1XVQ+OvI63lH7+2Sdy2vGJIwvGGJoz86fAMiDqfHcvaspiaelqNeZ6ptejSzyfK9riqHnJGLM+yfzBgxb1/exk/Y99qt5V/kGN9JlvmlsykmsC7lgsat9EuLlbKLmdd56p4VHhEtUbiQ0HCWZ2P5dmePTztMI9SwLdweNH3ZUzsORJ5rLMItMw5qoLGnDI3CRScPpXHdqjoUx3ghFBG/rdYmx5MxNFD93I83KBY9GxhLm87IrnENPxkHhp8H4LlN29MiblfJ2ayKQAdlKRK0RKOWKUFH381ws/tU954125wEdAXFTB3XJiJ/euTD6zFwMJ7WEoynlaq5ii05uXG4E6CK2nXNpN97y/pMoWlt1LwWNjJuamzfRaSZ8g+p7l4FU4mYFJXOzP+M3e5JP6/WpUUc2vc+28j+ZDUNBTrIVWfErDdqTvG1TC5gmXNr55+AlxJ44XfwjnKMR7iiHWShJKJe3UDnBc5kUmHeMlkYvqOAZau1vASJqhD2F0a5zY1rqlEbj1Fikfp4ydgE9BhHY76/WTyVsiu9qCM8IOfWdsNCYh9SZnVTszXvC82B4CZm6u0OQevfNX5+V/Q6yiY2wtHIAVHN4vA+AKqPMumi36ZrOd4J0uyPexAp/82ooAxl5RpMXjdw2tWR+6E2R+goH9881pTM3kjA5fcrT8DOjXUbxhqNe2issD4hjrcTtwNlDwJ2PEbLMfljjrzsPc5T3i5NuarrpgFp9XutNKzX6ssqBo7hJwL060HODxjnXty9OOchg+mBLgix4p65H6J5UT7DUC+64Bb/allqglD7xNyu5FQ5Y8JnIZE5vuJpdoBwnPy38vqlxOLhkKtbx54JkUg9oglbCuUHcpD+4oPTgLPEHOcKTpXWGYDJ10dn0q5OBnfrnz1Em9Ordbd7Oj28bIiSF9XXA0/OVnpAinXk640SAPcpJt1DfP2rlvAd7dRv/yBc/AkUJwaMt9i9FlsmldxYUIA9CPWI9aLDzLK1QQDgESl4F6HtZiwQiureDjpcwc8qUGqJ9Xmp0Dw4TRZh3enfSvd4OChMjMy2kmnWyPvCrkrnOCSzW87YD0gGLuigbsz6BFd6JXgTjajyxxF1ogx7DbclL382tpJgaxSnpy7ftN3SKjV5dJSbMMDrW8kNeYxQL01u0qq8d6pKIdrl4vNX92TwiJpfzL3YTwJk9ANWzGD4xNWv6PUWVA8lnJab4nlyliUUNNHxqmX7RI/BDL2aslKhrBUbOvG+1is0fgPZb9ig2iS/1hC3ERv7bMUaU3aY821vtCfoNbUn2uzWWpX9JUiKYfusx+ehNC1eSYpjytLKPm/+KqWrraHjL2eIn+sIcWYCcx/Apxeu/psYhZGeFBATIV29hPzbJhX90s38BUiKgarj8ijWP31lVbzEKOWLiSd8b6sFoXSRhO9oca9sJ74KPA6hsXPjxJloLmxxHua0+yegukI/eHpMeilWN49J1AmIQ9Lyd9dqboE/s8jxVuq7/88sRg2MeIHy7x1CJkJ5gSNB5PGtgJfGDgyogqPM48vSEFQAtWwmH6EZS6DuhsKhpy/ozeF58FDhfirPTR/qNIXWiJWhEwX0Vay4ubmmFH7p4gD64NvBzxCIkr01UkUcr+RpPz4n8j+H4Bn6Lvr6w6tEnkYKhKsfkKcvfMKYBIxXZ/4KivlXSZzGNw8D7QQHKPUiT5skG+FWLiwrFuXMF3MWZBoZjPXbG4PLPKnkCCmqP3kV3xoGVUQ0CjlhxA5/RT/DlCrUVWmI/OfdPZgmglrPf9BdhyDaBAGUn7kx3kUVY4RsBV4xrRHkjKVUCjB03BCLjfq/jJApFgddRLqYWY/s1IO3nXTfUcdL5p7ttDcj8Tc0UcQLGX2hvqN4uMxFFha63t88UT19GFpFrouCqgS13u12uWBNXga+L2KjRQpkhm9gHRHKr0eziU/Xc8Yd5mE7bTu7ziiCRPxW+fdFKHFhGtHnZ0ttl5G7rwushz+NSF3Bf7yPkwe6pMc+szLW1ypJZGq6NkQ6msKgCI28dOMSBCmnSWN1Vd7P+/eZuDBvhTvyXCjxL+kSTLe3lE/T0FpJWKcTN4cPszFHpFeVskasI01ta8CQCsgaZvry9Vt3pQJSVz/WullHoatf90iLbkR6ZLLS7WrrAG6xi46zYa4qVjZurJfj3pZd2EdyD85Vwm9tFB+PHV1DM1RBrAUtQGc0gTPLWkf6pg9lbjd8yxcPzLmQja5zWfxgtMgyv7hIWwEdaEcq6UgMxBxOJrFkl3esBS4Vr+MqKKuD0YU/cqf2S/w+eZ7MxLTEQpoU/k3xKWClp4X0P3KBA7x+4O5hKoI80gUmCl/BSKylgxA2GgZZroCopiF1mZ3BOSinal9OUF7Wy9EE/c67RviHalNjBS4oy7TTdiLYITYaJBi7MkmaVZVF4zg5PlxTVdCYbr963VDAHL+4iBXzE7DBp1HmocYmfbNKNhg1lWWcS2vPseN8sgVImVxzUxR9hbmn811t8oEmhrvmKQxSnYI0VOP2KIVOKZaWOpgD7XRmO/YKXJRUzdhgof/VdLBcjRkT8IOcBGTxX4241XJhb4iBzpbLs7cGzoDHYb9Jk0Fgxgxrer8fIUIEEQpeuY6pXTiTxsTyIWXKO4i2ozJSVfzwHTY83o/owxfJtAHW4Tar6nVkchxx4D972sOfIKqyStFc2xXHrarJRUiWWElVq/NlC1+IHyhmBD0x6CLzKRGTq31ek2tAS/jtWD9K2OCaL/Tyds+zAbvPfvwiohattjH4VX7dLpBdNNrvvogUjqJEMkWgDSjXS1N7OV087mMFJyhySumgD/MaTJULOXgnNGKFXF7Sok+6xBoUxWZA2AeTcwaf1S3HgOvzQ5N2LEnGzlgTie0GhA4ZVKDMYbrgXZ7OEIn47Gdsg0nP1VMGeR+bMa09TNGwpRktrpTPE5T/WGt7zXo8rsTbO+N3byUVTpuRS66B19N4qt6qebpYDuMTdihunxflL/DSvabRaH8H6g9iBkn5sRDFiYYwTzSnlh6mnN+TKNlIVnCPYNkxLLbanaGpcB15wsxbTYSeQnh2K+wkpUhtltLOjF8JP3Sd/mk/KlLrf7PzImyqtsZ7Is+c7M7Mjh8DW7BoycXlRgm1BS+hcUntJ+kInRPUPsEHZe+mA8cQCEVbwiGQL52UPbX/gR2S6rK5JaA2TS1Jq3B4C65Z6ruUs0xt+uHEUGXQ9z4UQWz/R+BI2hpOkqNgbrHwDWSpIIQnssMYeHKR0PZvQwk9pdWlJRuncDDSXDziqprbf6p0ed3OtzY/pmaA3rV1AcGd6Xm2H0PPDkNYan7r+U4UTUT+i42GvpVXONm8yK1MCSNT4k4mYALhzOEF/JiQZVFzeM0UxdrQzxmpfeV7QqMaQtUzDyuZv2gAeKt1Xz/JO7PSoK5r8uVb9i6TR/rPsEvPkTeVMe4jFVr2Ch0355Vgsgn0ZKvD9o9jOlTthXf2YY5ccytiIOGQcL4YWqmQAszFxTVBwUeuIkI12n/ETWfhMqiiOn2e8rjMwQb+P1+7l+Ht8xSlnhzQDOeXeRcVVyUbSDA2cRyR+WlsuXxzGlzhrSNREsHgTZPqARacaBctc8J4aP5L++8tfIrhlnntWEm/9kEcFhI4pavoYvzoKi+/e/iHSlLE3dk9GaB7TIsZH7C/e2iOckV5eIwliuwCIGMev8Z/SyEm3CyDTS65yDXWU9Nc5C3D6ZgDLqzSkn9hXvk96IDSay6VJb96090ARIR7TvO5HkGLBrrMd4vbEDHYTq298MHT02gx3gIl/EBJXgM4xd/pxs16SGUItI+Wx30LoNKIjvIRf5doFJEYSaJU80kx8yETFVp5jHCvh8v6oTOT5EqU/lAYGslNVKKCCNYOk5rGzE+9QWAU1jfiK5gB9hg/XRaesu9e/0nNskrHDbieLJRrDDeDSD57WFqyHSxJpejQrmLZRWMNeq+KOUtAopTKnSe2SWuHXEV4WFciNrfRSjy3W7h6SHQ5yjhKGV2qPd7lj6ZHAJX6nV0KvSaNEgqc0BMb8vR+ivyjf1vGwJeIWzHSXVdCRb2hAypO8rGEqXMYDGNwMYFtCsWsjdA1IezLGr2Y5PSySacQF46+29i9r4tb+m3oa8sIpNphS21on+PzokB4QZbicw4BqeWq3Y3YzjqQRc12DHlg8SV5G47ekFzYjMkLJ2lOKcr1dYt9/ixQ/5IAk+IAnNLCrDayugIZy00upTohr2NknWrBPuDu43i1/C2LZg3Ec4zMhCJK6O8y7OWbpV8ps7aiX22kGybK0ITLxxok4unh6/GzDvzxWkIo4xCAAgrajRjVJDmza7hCVfoS8K0sOkon/3ZJLIoNP1DrbSaAdua9sD860gyv1iuGxzPmtABme4HeV26wHgut4U5A34u114oIHeyRYFaAl5Gp8mFZffJB0DGyFw8Iz6r2YH+AXHT7yQZmJNV+e2J6QvwYMR1lbUEBz5kuuFSewAhF0k3el4pTq9RmAiFqYdEGIf1j6JPFE46zuaFoLw1kWQCVzZbe5RxSZbm602tjx9bxqWDgpA5/C0AYRna1pCqi3o7TaJ/mzMj8ktKo39bkFt9kNCMO68ZOSzoKyGBn4FsUH4U3lwnz3iOSXid0tFSNjBikkzLHHsZJeufzWBKyuqeVbJ4yGLD0+3Sg0eJ+kU/IiCXMjZdZcaaixuicqw5CxkvVik6wKVsqAVg9KeiHXAdJK7kHz1mlvOidPzWQPeJpJPnKVgKM+YtDr6SfavrI1iIlhA9Z+YwC4SpAX4moiMyx/J2Of4OXxjoSCxtEBt0bOUnPkZewmp0tLaa8OdOx+2lfFNrStKqPwawvgjqzVi3abRO9pLwvwp2uIUF05YJs28OSZE4+2osA5NktPHBbP2PZ2YCXVFI8/cSkzsM/AU9PJcCN+MnZhj7O/kF9BceXxV59/dM3ELo8UXLNKzJWofUZxuBsfIc7eif6yIms6eWXXaZDip50QMDHAxQBVIVR+VtpmvU7fJDjIyMKe1Mq6sq+M58mmhMWwXE7ziEmzatko1k0vO1m6TBPuyZ4CbC5JqCWCkTxdJJS9CcrW03yzCPSiGQhR0bEDN+G1CH/KS/89eHdPflfUGcHN5FNrLqJWLBrBKLUuOlwKEo5c9VTJmX81NnW2OzrudL4nZgCmmbW9KvQ7N8282Ek4Nf6S2wbA5HN7yG46SUapa3DGFuWvd3DHHdiSPZ/9VbuRIex+g+yypVbxlM83iQQNJFLvo50vzYfd9FkIUBPcdsAlAHLKUgc7GldxleS2T5yYmoJvLYMQzzR4kvEiBzaXEM3wDbp5i+K5X6oftexKSqvRZtiGuGQ3obie+UiNzzcPleimt+T5W/Rqfgs/6kdSy1kf+YklbcKeEOSq9+SXhArE3OCxhuhxTKcNF8UHSWwAg9XKbjjPJY9DDkU9Lqeg2omE3yM1+J110W+4HB5rItpTvDNzvlA6CYD6r7vGM/vmsnRWMGu/d7L0YA2+8/2Q94mQHrKkSpBk3PzD8BuVSmB8NEGIWHz22ePQtdqMbLGwoCV6wEwhN+g7uKriv+HYzHrvhgvcHP57s2V+wupZ2nyeUgCheKFE2w9wt5RJXWE36JIU/GsS6XlqukatHbJwiT1EQwvKpkK59k+UFCONCWD4WLEGtNEjx6+PlwMo3oUoAhD6Z41prqAxzjdFvbw9f/3DulLNR7zNf1C/oHjDXbZ61Q64fEihrTV0YaheNvCBsORjg0A1D/5BVqLMvkMRT/L+Lct8Lqpq9J2oENgPcGQ2ub+OMfwhT8KGQ9F6yDcHeiKxzz/N+Xhoux4bc9WRbXCGfBdC5d18h0bGmTzWg9MWovX+zwZgINbVeTwUmwD0XDsH1QmxkxJzWckEEkpPkTs2Myc5Y5cNcg3PfrIOUFqWNuwM2vFFWJMIQqpN0sZtLRdjlbNxEkDeAJaaLV/nwXo5YwcUcvWjayIQy5VM7deC3bdHgPKFR5kJhVQgwCekR+Zy0hnn2McaZ/XABlLAhd9KGRtfTRDlWMRo0r8zHq+uhdhSkhcgQB9ncDKaqFA4QcuM3Js5TRyw/+XKkEfzUh2LCv9CDwhCzAwPSyNs8grKYlCCVfqPFMJbBSQv/RIvjJHwAWr3b2MqyUENSKYAkt3VrMIb1/QOMychJONq8jPv2xd01Y1d0TKx15+ycas1kgyDPlnawnxesNriDoWq/66rjPtS2xh0e5Sixz3ghz1ZM1cY4brcNjFGPDed7brT9srFTVW/RlmoCZTjIlqKQahi8n/Ylasq4Wl1hyJ8eQEsKtK36N1Ak6/vtcArQn7hCk/BmrBH5OsA9VJbdVLnvvOunkPvdohyBa19sO4IB+p5CZqyN5RPD2oOCYD57z4jM0uZHbUQBGLSYR0tMGlRTjfyOwib6i9u73X6W5N5VfUqs0ohjygVRV0qK/IiSlyrNKllsG9lEXT5VsRXomff+PiBeEDGnwWdAYsbYH5FP9UD+l6K7rIuqOLzrEx1d/3fPBB5foKEoO1HQlUfSVsIx2kxiyTNGv8JhMjuEqfwhh++9ZeGvB8yDh8cbyXRLMzJccOd1DGr9i9XzoqgA5kKAT8odXn5eDOHNOj6jd7Yp0UNSHyEG6a+2x+3+h7CpVwV1aNGKJc40KqBTZf5cF8ot62uLpPTW2HHafRw0k7xDdQlqxuXgtFopVT9PuXTaWkvzFSthHflfN3+3MUDLqujZn6JMlSSym+JcNKMOw1TD/iqoOuInPRLyvZlC588srmo1o6qg4bhey0uzbVY0X+Ord0wBUFWLRjSMncqAkfi7aLPUlJkHpdDjjDE5V5dHJ0uXslptuXQAKwnDFFa8/SP/YCNAMLG1C3SeOtOpH8/dWml1eX7GOzGym9EAz/P3nQglaLf2YN0WG5F1dVuEbKFSoExFAUEnreoV1xEdP3e5Rj/gsJjYkLC8mmJNSk1/BRWXkqITwOuGYyGmnSrT6E2UdTYmf5hfRZiH4U7WUoon0zm9EJQqDyIV9X+3zZ2qUcACv37NcdivOAb4t9xMU8E9ITNM9swzhSP/3IBaDW2CPA0IosmCFwBIq5Gn9NSfrE2klgJlnGsWue+OXi+5OP973wk8yEcfbCyOzMepk0AfmzIa1xKbY+2zmZ0jzpb6g7L424I4HSrVf+P/FqDStygpWrOpTh7+rBt1b3sTHCLV7QrfUt+hoHjK3pormuny87nHWx+ZBv9yPHviY3IKKob3+5WZjaJqACXKCey5nNzSTeal8t02q7UCXNoq0fq0Vff5jVN2h87QIqSOrxX30jsU+YXPU/TmQBzpRVxo+q4NFuiwdKpSHGrjHx7/4uoMuye9FO6PY8q7Q/XI2jEku3BtT//N6sX0MC2h0u2swMPB5zbG89VKWd20+NvSn1z0d21dy+dOFNZavX3sVqDszb9qkFnSXhODTegnWkOmD6veJTaOAZl6B1TadEW0TNHXpgkgd+3ESu0RaSRUq0EWMXnRHRFYwQYPSy36P6ou+KAEtZ7bDkAuMWmhltkx4H3eKhBmmkt58SWBEQo7mn+zrkuHc6iaTkaEYH9xbjmpGLW4ni+X9eY9G+GZEVBut9hIny9sxfPFXNW+VnSrQ3KO9vmoqnCHcPhKv2kC02Gr9m9CWNAImnDyprKNW56h36BVLCv4uT4sGfiQ5bEXsiY67DaJ5QTwgfkvic906QOKkorYXrz67nvLppM8o2GP0Q6j4GQsGXr1JccRMXx7GQAo58iZL1iv6DAXlmg8smJ9TBJzwPxedxPU3y4QRBletM/qca/8louQAs5efBex2a+26WoG4GkFdX8z1eSmnbqTRY/aHFN8mQwXZ6A4dGnI2QSmYC9QUaBvZ+wuKCErscr7vB+O2hmxpIn9UmLL54ykOlJ3cWG3qTZpNsv/1FGuyu8MYfhjyWKxdJQqfFLSutXd2Cx0fRS+23GSoWn002Wh4NgluiNCc46Hw6uN9pLXNiU+aWDN2uIQWY2SSOhvnJckm8120dflErIab1qJQvfg/EqWaXmn1VXbfifSvWUIpBu6nClv2tlOGBHLLloY5E9ZEXCMJL9xiWIvH5jQKjWOIFSW7FT5tpRvOuIxzWkc8d0noNgRdt+dB51Mfk+1gQzBmOPC5cS3uoSack5RrvAdnlD0rJ36M55FtT3DlBG+tCMSoGXk9RQVWRBkHb9orunxpgwvnMWua9tsuDJbwaQXaJBkZKmrvnnurdi0UJTtkP3uivLwy5GH8oIJJgaT6EefkdqwWN7cBfnoXe+8mjIl2H+4OTJ5e3wv4VYTD+dircsTNZNUJnOvhlVcgusuM+2U9Zur/PwfYoZeoLoIkqSx3mMa2WsFR/6D0by0zXg5fbng8maQ5nFDt5lSkapwiwWXIr1LOrwFNSq2QuEce/81TQqpk8xt1u/ZjTnMB7RmVvnHs5NHKUnVxzBST4wIZhlxpV5onXRF9HQ0S4Vkt7g9GVOx2Qh5P78sDibQrn9DB705Vi+YGuc8UeqvFn6H3k/O2JqEIa0u+YDoCqA+nRmOwHJ4w3PvoIxjBRoqbGKLOzRWeIWT57D1I4ihSaxl822MhwyUtkZEP6ff8dR+crAeEjPAq5UZqjfk+sTRbfMB8soJbNErvFarg783CQz7FUElw6ypDxJOUI/d5NVDzvPH8N9UVdGHQQBGB+eYWyT9jZ4AVcEejyvz3GfUZd0Jd/PkZHCkNz8j2txJMPZFnyudH/rQJPrCUsfMIKLQg1zjKf0gmuszgBtQvLqpGWT1c6M6ZkqOjGAz1R2CF4pAanR2XNl1r4ur4AJa7hVAir03CjTmok4JdMfW1Uf4f/tb1Rhuh1gzFp/WF5Ny4RPkuLJHo94xDtsJ4dM3AGV+SVex1pKfx79TR9F9L02zVyWn2rFQz028Z5/uTZgfFU+Ss0yiG4vyOL+O7bMnz9dRQDSxPVwpBigQzAetuPJqHKB8WNSAtw4AHiH1dfOMYjEUc6RBOZyZnUzzjzNs4nplvf1euQEije1w0NXt9m3sjMBs0udJZ8s03VCJR6TwlmDEuRQVld6/wgOBqWF14eSWMExcbaI30vo3NepUNWnz+DmCV35LBnrX7cSousVq2EOXTqvxrn0xsI6tFRDUa9yjmzdGkrKl5adGOUpdBRwGzPy1NcNO61tvEXejaeujGWycyLyk1p1R1+51PPbssLQI3NNjWGx9fr4Dm897HqcfxuAl9CIfYeD7jku0VgHl8uiQQb5V4YbcwY0LTyyUubtnLIGPXdpM3JT/2a+85HzSwJiQJpDydXEcuw6TWGzaEtAeaAVTMOgBy9bGqoDJsbz1zb4Se4pGzP2ngtpsvfR88skb3iqdewvO52tViB1d7lXS49feOzVVNhQTSBr8y7Il9LZAxqCHlb3eJTPdawE2ymiYA09Fh8vF0EJNleYOMdJp/SJN+d4JncYW8srMABExJY9b+y6cQp9F+vBu5uK/QJcdl6DQbbPT2ACT6Immp5B+uuh+NjaVTWkiAIFBLKtCbPzQDSzFR+6UwBwQMhGAhT+YkoICgDmpe8f6ocyyHU1cdzKbVN5LhdUkRnclJT3LIlpS3bOxevg+uF8pe/wUdObxcOcPglugWsEFjNCUB0xW6CU+VwcegjL0kJUcU1usbF8zszeIIat6FKHwlERY7iJT039UBE6SLVhD9S2VMGweMph8OFXX/tVYvt89bSJqrVcuji04cbwZYueyxEK4PVPQVY0qCXi3PCdJL4QfjDGV7JML69kXBEX3ig7Sy8cLcMPb5cOyTPMMdHCgu9DblOqfhsy11VV6yRjzxkrmi0Bm94HLZcuIDQ/y14sdOVpfeTJiV2x4kIp4nsAlwLI6+rkTWE8ajDCgcpdiXBFCL3xJ29Suv8VmEnA49P5zePjJbm9qb6AyjTDjxOfNIH+5ogOrXNeG0ZR3jpb3qRMikS0yodt/7HkxZw5JW6GPFOkHxGTnrYh0S9FPbOLeWF0BO/ujeLIEtUOcwJ6bFkIvR8SRACpXSOi8kksy9//s8IJFsDgFODwLETCe3Yt3cAWQIzLuucYdpCXsclI2U9oQF0D9KZf8PPIdinhQGDN8YNXGvPVj3DfMfrQLv+J2Q4jNRUjMXlhdkrKgmwnHJHhnJfSLonILNkc2pWRrfZzw7l8H8JlYrqeuaZgy/Kh8PVbYHP542hwnSl1XrnU2AxLsPI+SC+5d703VQoPyyMqYOOcHVN+UWIaDY4Hm7icMdamMDMSA0eyZ4zV00+R6QhjvhZ0XYBJLQ1aOJqf9Vz4x8ZUI/eaX0TSC5aR6ebt6KQHqEUZOLTPzVACB90QHRqXF6G59LRBNwkBssHMovOx9lXRwCMZxKh7cXkC71xoIZng86EwoJ6P21E4s2auPmMI1ClWspy0Z0sgsXrgkzGnQ1f9vCePdWXDb/j3e2bL26HMSV6qRxpDtdVrwtahcoUU1oUUO1UzgEogCM0z7iSpWIIxHfpgx0RjJYS8Dn5G+viI0VnX5L2FyITo5c2km27NKRqImTD2e+tvny4opZJZxrzMC9koln2e+ZYTsPWfX/GStnkXKcovEvIHnZWF760d5ETMGDRvYzKcrDZYsfGlbdftb0uWvrGnGtGPfGShQAW60ibtt5KVTdmiGfM3rC7dtaCHDXTfrOB4gaMebL5ujqrVB5GTVxKXgwlzBtlm0ZIbNymA4ispdB/rzkWEA1AXM6CIX9XF5JpowPCqMNMyW8etHC+yFRaydB9tfRp0NUj2HlztdyX9RGxLDwC8IIAVR91VES8jJBOkrpVleXIYVzB6O5WFobTFZaHsV6VhbNNk5JRlacgYJ5stltdll1BSsdsC6qobcx1gXlU/vWJd3CCdsK2Ry2ZOEKlwvxXiJ5qTlJtzsgh5ukEbASz7NlgfXr6+vCkXS22rJ4YqxxPCqXsxYKtNTsW6fCUm9hxya4E+ObXeFHgqE2A9EQeZN9Kh/cH2IWX+vgR+J3o8LmRtqBg+CB6vB1ZWGQc2ga96Gg3XuXn3HB4J+mu+fHEIDOXTXN5HqCtM0mYwhid4+3PNQs1O2aIVju2Odh5PiCv5M/3Nml+7ebnFj339ZJb8kOv6Viy6At2Fnna0k8g4cHsirNqGGxbXT4l4y2beGJpGx8PAh5GUPQCb/x0WJ6WF8E5cyfe22R6r1n2b3MDlgbB50fvfko5ltEZYNlPRsIluK3R0IjhLT+xXfD14vcuj63/RMXY7g3guPdFYl+M5IB7yPterhriB7ol3gKWvgFjiASMzumx/XGkRrly/HBzUrOXPh+dAslvMCzdgmC9Isvb42LaPOoR/9xCLWqPypK680VyRK0U22Sq3yb/4Tc3NjzjsSvqLFo3QeKq326usPLTNKVLOJ8imyE3g/zJAwPuKCCAZubvCyUWkAwcDbyI5W/Dxm7ELDrG6DUZvH8nFXY+AlOKKi/YYhgtBwHfRH0QpVjVH5hI2r/oh4odGUA7dwrGf1yKwrJaDM+QThidsjI8bKxuBIpnY/VvQzlZmi6vu8y7AIG5ohoMqX3+YV37KdT9g+2nvIavZlJgwskeC5X0nbi5K129uBd+hK+WdkP3g6py7tfeRwqErlqLTzFi6MFvFYvbTmqTRldi7NwfCJb8V4YdKvhABAIDYjWGUsqbwS1/osVruB/D9UJEtEA+oBhVhkcGGmGisTEaNHkJsifNQN+740yTDGSDm20uA8NajxrWaFqOaBlFtQOgxTBtMtEu+6S81Ce6Vs7QBmOHgzH0WPVn+Z94jqy+DRrMCo3H96SF2b7rBOuS62AwxltQNXR095RsTmXCHpAgzIPlrSSKiBLGQRaCXuizAuGbiYy8Vzre5aoFKxk8EtZn2lEvtbePxyhrJHoeBIEE1YlK3x6fWdB41O8dNzK9I7moYpxGgRFT5T4KU2VjxiURnC2q4FIcz6bGSOwViAgXItoJxXUmYA2pkuNyBqdRJKMPABiPkl9xj3hS4NhLnbZzQe5jHVC7QqMjw79x6RS+Wyyop9iWJHONi7o0hMVKu7GbLpDXfbBYaVj0si+56MyAqXyTHmk0cYHIx8tWZdg1PuNZGgu/GjIjWkRrAKtuwLz2LEENZps1KANoo2wv0+FF9quGw4lV4o638DCaWUD8euO0oVfBiPoaUIH9/ivzCICQJkTts3Hxipg9r9RUj9T/DGUJUjdg/5ESHGD6IaMpjgzXMN5gZgDsUfLuqj/iktC6WqG8KoL2y5hx3gq9ihQ5HVUZRMKRR0CUVhlg3unSRpjd4d/j7xiui7MK4PxEFbUcCkwL0tT/GP5iydr6a89OKoXsMDJDvFOqOUlzrj4/yANoiE42FaqXKjdGqsEbIHh9ZT91YKipUkZmssf2JNdS8OMpNRfXBZK5h1Glk33DrB6h0Rj0TBdymCWTKSTcn6PsUWioM0NuDVoJQ+UoUSAzQPj0yrFtocRCV4exFrku65PepncYX1V0oVmcccLEpm0dTkfN0z8foUTiHqUxwI361iS3xvWd4bQBBJ0FSbm0dsx657tqOur0ADS+wSfsNipTB/9BN8uC0X3CnI1RaaQN2dw5efGQ7zHSnpNSwiAgZxgzu1VAbLoHfGGc+NvevxQFOFNnK03sqPNdIxsWUcdcvJLHHH7GV6JenkVIP2IHjss5GCISBuEn4A/CwBmArfy88dmjOL6pAyjsVWDc1hT2iyQr+1Hyh19nS/00XLPy55Jwv18FGBGXm4rkvtYetKxGuhV+lxONRHY52sxdLMABpYG+HUtrFmXqyhEpoDT6NppcLqsCo/lC1vo5UTJj9zADMcZzfLhQJi/1PigY69lZzvoF/wZLnHALCSCxzcXCfZCAPKLE/244d7V5ot+GfHeNru5tz97EB6TVxwjN09ahiW9nk/kIyQjv0gUWKOoi2XOWclZZoIW2Nr2WW60yhk/jgwGANS8hpgVHGtabr0jB5zwSDF4oTYFzLzpz4yJ8uon3au4EjDBEqmqKVGsM6z0JwPVLgUdSV2260ji8VAHoPnxFxEHJFTzFJ95jg4856mpVkROcXBNevXinN/SkFCiHQtrxb/QIZpzd4JWofN0vK4pFURB7QMHIIGKc+NltjxUBFMTih+GzzHGfRA1CsIyBAUK8CnqO5CmtOBaHnl7WKwWO8/aAza79saByT1d3lsAsvZUljwyhs1i050WXI7WXSCQaZkdaJ4e5a4hST4DKTIXfulkwLJCsl7fNW2YHH0hLYfwUk8mmlq6XtpjZLfBX6Th3fuALvv5Jh9VggOHaIn84leqaf7wE//j3pgpjjMfS6SglLsPGqTd6pFiCa45lvLTAczB3K/BW2wMmZWT0/oJFn/O5V9bLcZ15b3VLcLbeKUIVYH3FZ+IdHABMgfFrRiFstBR9g7dokHICNEWJd0+FfRsI0I14U0v0zmjVIKN2Dv8Y69QYREuSRd+L3x7l/irPHmEFkgiqCwiQW3YIE2W5QfFdaIqTbPQZ99L/ZkbwdW8hFJyJNoJEYf95uOQYY6S1v4aucHJxG6IOhPaAYg4B3U5ZhLWHxdBQ7Ept+ZyvspERteDaNs/5QaiiHmTk8/5fRMfSD87L+YDMJxc1WW2QyuRosSYhR2YA6IIJPT3boaQV9qk0+pOpLr6Yf8sBfxm9ytfi9FcO88VJIlI9/z140rsR+XmRyKNqy2hFuTh1OiqktRe1TivsczfUURYgL+0hE321bIWJbFwFAS/uLODKMlZxGBjMIjfR3JpbOic03HrRKiJjXNyFERC3NAkXbGTRoLsP9kfCU1dr2X7N9oGyqB5YBOukPLRym1+1ylpGyqKwsqdWtCIVrpOHdEkUHd2qX34FulPgLPeSS0pRsJiF8b1A+D+TE7ZukkEyQkRMoUaEsGe7d/Wl0bM9P7p8vOBWOxXBbFCdL6NQul/1q8IeIc0ibg8KEjPdjh73p0zOe3uK7/r7FIO97rWLwUkhaCVeHwTbuavGa7RCi1kYJ2kcIhuzQQwiVRjxn3WbXwBx+E7vR3rwtSrIHQCe4QMy0wsZAsA6V0vF+rcdVPkp6rWWxLfDkD42kY2X6YfrEQBZH8pk3nLBoc4r9CBNs93nkO9hqZGfcx/YY24aiXU5OjWqfAQ/p8Wj/A3u5s9Az68YjzxjFZJa1LnYXhRQBYp44Kq0TQKcVLuXixDlLXtGc1v3l9rsg19NJGyRJFkMsMLdOqxk0E2pX8y0g40CMWr6CnCIXi/iZHry3aRB4yL7oDN1rPmWxINryCrfYwwq7vgnQ+9qQcy9celaTXVGMy/aTFCD0xMP/Eotceay0+bORN5cCYfNKL9zUBcRma5Pg32TkGlMxp/afZbPYXutU4B0m+AxJ2mpsD6jRIhRvVRWq261Z9IDYMjm4CuA/6y/zx4dp39NJ8Pm8zqUidJq17TLK0L2HSqseH8+cdcsbmtBSRrTGcvyE4C3lJGBTkNNKFrat8/Bv+a0S3nEsAkgLwwm2/joZvsGE6j2jp4Oyc38aW5mhAdvUkIMH1Swmf6q5LwezgpNby4I3ecL5q/u501Y1pLUC2aNBwqYC/caiBtohmiaXp1Gn3/ygyfKKBZ7rURLJr2ArhBgC9ekA9hj3si4//T+T6wf5OUWnn7ylRwg0bHq4+JbTuFslGn39ccV2CeUmz+bnEfe5UdP6cDcHyD+300RwUlSgKCXZkLcDb9ZGbk1VhVGLdEjTRB67hgPVRjbgJ5SSaX0/07lJXzZQbCzBgoJB8hsuypVb8dHB8Nsmrz4K2jD4nMSov/XwMLvIoyzeexamRyEawvnSRVWCQJ0/kCc+p8mcBIhBKLBTU9c0/kNQCB4wv0f3rn68ptVdfNqxXIZfHaAhaEKD0JV4Ao5oe2K4h23UgzFqfo2IUBjeyMhyHEFCj39DFznHn+OPrUwqEKjTgRb2H6gLJPm2/7zmm7dl/urK/d00GZNhWwdOcnb96GPulSNCNMz4HByT/QW86nrmHCMBWC5gKMtGL1Oo54qCYPGsud9wct3DxE+EmRMFT9sPY91SfW5xj9apa+9fJZQEgqQl/Gywb0sfQgQ+1ZSGOJTEc/OTOzBv1yg8GIRMS4NNhDQSa9fTnlcSNJQwWUHIlNLDRzk/QwClCsSKRmYfDcGxK3aabaNzlSY/yASX/9sClMhdqfzkC4JAkI/ZPX6rKZTQb7jgzU8Y0Erxkt3KSgJxL3XzoawXycbpbmNAQOL6OwHu+cPjDubMw4eTcknDBsDUtvwcVBHRuzOoZbU8jKw/BJHb7K9S3PjDfMm2c2+x6uP8+y0GThhEi1UGM1nXpNzb0JD1P/sdXojF1DNzKU94g5XsDL7WglQ+a4oSPARQPv3RZcc0PQz/g1qLDC4Lnh1Y7xjOhQR4pCcpQ80CrC9Zj1Imy8WDfuerWMmwYsWsIE5ry/+3QZh1+vClvOjmUkeTJ3dBsgG/U33wczpFkANGSnOAUjHNkG3X0reNIc3ccB6RHt3HiNEKfvpMZAAc8KQUgPUKD9uXuHMAntL9jfAloW6wYXLKk89Rz0gDO+F38nExzX8vgQYC0LTQd+Y17skvsi1oIO3dhc5t8IQF8dNMaY4bMBEVv+cYTj6I8tqsxjpypJe7W1acGWgdsofHuZ31gM7cItnYnq4MlGKx3co7sxkW+h0zxbzGGgssKUv3VF24Uf4A+MkjBK8buAwhFAIl6JvAOWXbPe3cQfF8sHNCz6i95hXrfeC+1SYpKG3LJU+M5nZoC6wEcSuCe+2eB7nLRGFHp3uhHUv281s0drz7LTXgKZ8Ds67fIORpsLHCIYnwVZNdWcpSclKKqD+QThzu6uL4xnmqC2lSmS/2loAXujg9LQFOiwR77mQKy0pf98jF2jNp5+/+qBEmvpjZuD7il9JhDFQAnnFDsMfxJGnyAgZOxi4BQFZRQQVf/gzl+uoaynWsvMsYPNtVcJT+df3VlLVnNlD4ygnYgPcwTA/Mbp7W72vMW8eQBzPE1MTXedeyGU/ie/k0+7qzZcICwK7Fo749+lkLMeZ16hQ5zlHrfpVnic25CurDWdUkyQ6EjaV6mpCzatVb1yGU8D7J89ajxUchyrPW0JCytdcYahZtJp/Og1v/GE6V8+nWxmj/oLNF73JTR9ocRNl3kJtiaoKjbvN0l5KBx2reizfR7+MQMQInIAPhOZilzTcEmwMbIq9rgjrK2rezok0S6SrDa/xY4BXaURDZFtYG1SI9tGLv75yFkUse2Wb0YYYhLKKXLPd/dgFMuSq/Ud/3K+QlxOpi4tatOYLTDreNuUN/Po7LQDEYEobLXJ2LUpXeFMqVOtWc5TbLaFREDnKGqyyp+gTSThthXVcjDdE+XwNL7bRpGxTWnXkW4lFO/R7tz8ZzAPoeK2BhGbncjEJEzBstAk9ozGDSseYAYjvtPzODxffn9XvvgKBh1t5giFlhTOx8KeuFYYbNXYU9kpi1Cs5pwdQF8QCirAdCbheJhcqoXhiiF9eAJEB33fZfIKnv1G0c3Pi/BhXSf727A0+vA16Uzp/nVG93SnbsCKcUiGlHDa6VIGPFM5z92B0+sVw1T5Xp9JJiTuR51tzbmIWaoTuXGOCAtrd+P/jEiVmguCLaFXJfECekIl4mFSJsNmclfZGHOs5k3L7B7eda9mw8SnXYDhmvSfg7BiWmnky9aBcBcwLtHgffyfAnflHLTf4Wq2lQoOAs6U2vsZqJvibw4GNBpnGQQSR66NZSR220whzgdM5WlKzp+3/Bcxe4rEC0z4bV9s1EGCct9zSUfzfhdJ9za5zizxh8QlL6nDdN/jHH8Snz9z6NoSP3YvrFzk74wcbjkFb+XkZywyQzhK0JFn+mjBUIwI8ZUM/v92iPtJuZtCGrdqrQP/8HgeWh0TenXvPGtxA1FFITq5RDYKPQDtROBJABfO3l2eKXnt9Rfn6EHAJbic4fwf+grVqdCEO9NHm3zRIsTlsV/PZGa10CTNGJmzSFXPYko6mzpc5cvcuYmp0809FfxGGFjAjlycudVH653lbMeHoMsq00+GLouqE4OandCgGM0nUGNmvOsmhFlOSs7/FoA7cQzn3srF47bB5+JNfGqavEdxniUVHwawyJeYNmy8Zhe3d/6rwotef5WHfitOi2Tqa/S22ofgHdeDCj3syOmbjWvkOdwlhQ7Xv2ColL4sLJG/DFgn2ui1IHgXaTFikyvlnWgmhM6Znm1NbcWnFz07rZObaL320fTXagM1GkF6U5RNakr3vIlwnojES7HziI/0f2DoiwOaQAsPVHwP0PRaVlmNs/LLN2JTmpgIFWtL7n55+1mFI+vAryM+W8uFC/X3vJhVnRpUcgZajhE0d73P8LEMQs1NxQcFQUQxiMQ7WA9G+QGQq/eUKR5s1X/OnHZVBX9UguAAR62bIzfAoCvRsPGY1oRM4n6+rebvZ8Czs3WcDjFNFTPTK1YzVoNMm/T8kTZ6Pbnvtc9L0ZHarE7Y4sXWSZrGTMiJQhjjnaZlH3W6tz4TYjFjXqjjdQ7NkFSgPYrsQKwK8KkcpQM9Q1MEGwiHX3bpiq/LB3clZnbszYzFObEX955WRuP3+sFmwF/Ybuu4yTxnRTafAux61BMxsAxAkBAImzYA/3PtiTMuYsElTt+L0PKocqSa1FEM/vs/iTqNKuVdgiXtYzx/kKGmyjXGI7VPwTIkYsTReTZ3I3F/oMNxP+fuwB6BhE4Z3vhwFKNSaCFxNte3DxJztKLDKS0cYFNC1r8ay8zjFmTZdU7uO4rZW7xOAdveYm0u+rvw0fO1f8RGOPtb/wUlpaT0ztMTm/he9yJEBcltqtm4BbOfMif3Dfa9QUPGSIJhheO/DfMgdqgPmLGRlNaJ5LLNj7DgE7KCRINF8NrgShEIcTigT5k84EK5sEUbr/2foLz2vv54PuTx5YY5M2Vxy0yUVBGvUsGp2jVE/oD7AAA3m8CagxDXdidsCs6p2kI42ElEAELvevlg6+0AbUl/44TtLu4dB6QYu/dZtds9yQ/oOtJKb6IB/ExGLjyXoTdyv4Rk8D0Tnqo/J3S/7MMqO9XGfoleYEJC2T5XQMTZmzQ9R/ZLFvXxCAQL7CPkC2llcHbTu9FieVaH9HJJnRrOujgilHpx/7gyUjWmliJNk4MriY3swenImbGdZ2GYuIVPfJEf3c8J3HuEIZ554C7jQy/j66lkXFRogfxkSjpBTfKw4+w+lxoK8LmwAp0IeJE0iqun0aTiSei5o2oOI+5QXIf7YdGOMBV5F6KvTm/yAgko3J7G/mS3+f7G1Xs5xapLlLT//LXK/cVW3PCTrV/NkC+XDJZTzM44PQDkVzHFRv4Z3ra7EyJo0cQW3QFAkuNheoK7rNCfYv2ela5a4ZhcV8HSL60x2f7tRHdRlIlIjKLs7Hc8rC6F8/x1901Eb9t+OaGr5gFF4J3kE7/AZcnVX6Blx+lUqQQ3inzQVUH+qEOWoaXbp+OP1fisijpTjxwNWuUUVrkC0y9MvJjnJE1Mh3zuSEnYKjlz0lQfH+VcFsheCU46SC2PFbmmbfCCy+UH1mr6dgCMtUdtMFAYVu0luLGZoPxpycOOxHQLpEq3bbL0tEjbB/Kskm4WVq04HQ1PfgvOtE2Elj0zzR8uM0vVn2qNm7WkfvXKv1b3/RFVFcVe5m2SlDCvDwjDrcH1paLoJfuDlmF8sRbcxYzYlRSpMIb18vRX8IBcafGF2KREc1c7Wer91Z2QQSHOqqP8HAlU4Kqjib0cPzvwy3M0TzLQfn6+zm0g7IOL2b9cY6RoiW+L7XXfYysD9XVGx+geawb7RwY2+8H+ksyyBaolqv+KE67Qe48vHV3BayrPAhIUsR28DPbR8TvF5yVgr87dD6nbo5xidtvHVydUVc/i5+QwG1uq8NxOkV/URaWMHlPxZwfWW7eXVq1UpAb4RY3svcye5VEAJ/VSNGLVukSBCRfzO38nMbk0uY2G0UpnYu9DPSfZBhT7gc/JgyB0SzNe8+rAGbexuWfT8dWz1jn81O7EGYKOYo7zpsW/wdmcFkACRwKImUGdP8VOz3N2xzHVgD0ZjvFpDkSvpjMTLURQGoWyP+hMYkiZnNXEvnmAZjEgtgyZlTgnofTttf9NQ4j1yUPHg58fmJj9ceyM4jEnBR9busGMXEa3T36XBee9+qLQhZmiYOcHTE2m9ZMBgoZkgk9//PFwMwknc3gE19QNzmhY6JMILmMp7wBLOWGpis4wxLuEYeobiTlcbEEVes5udw/Uw5N2LBXl34QYCpKq45ROtKQPgtZp8f44C16Ay9u7iOu+8eFFP6qe+nSfcDfR1c6NJ6dvNBx3NLFk+eJSwbpoVUpQ3oT877402p2gnKY/mKmFz2PesiDvEJVZkJjoVJBI2f+IJRR7JSLl+HQNDBut+RkH4RagQbfr9dRq5DxDEMQ4z/lxP1xG+COWyOFRBqGhXyQvWtNrZxDo1ZUDVUM7XSpQQo4g2cafYu0/lIjWSVO89CtPEJrqz6pMTx895wC0O7eNboBMxxh/onsaZNoct8YCPCJfGSNC/B6jD6l8DpkZykQh9EbhWVuIYB+EF/QK26G4RDkopqtuKIFIs5d0a8MlEj56Vl3vbE/5fafleGY/sBOS2GWKOyC/7eCU5bmCFG8QG7C55OosAP0n43l/3xR4cDrH6cnSmDH9DwNl/srpshtg3mfyMMmLq0cShfyLCVlkVRQyxJSp5FbZgUpQSl52LF846RGjmDL7Uuu2JFjBH91F3Cf7WZ/+aI97Lr1grH1cc9ETwUFdC/pjKqeyKsECDH7SzBuALNz/Zg2tzbBeKSMMEney/i6RQfhbF/Ah8BLiIw7rAzrJQEu8aUcdhvYcpkrGWKP3JvEFGWCJCOvULIJCG6d38lN4dTjE7ehm01gyu2t7V1eiv8TyyGyC7SMK/kXMi27aV0xLnRZB9skc733wzggoNOZfVnG0LZmcZw0mn6lXdItiQ69qbdUu0Hf0/Wt7AfZIVvMLuLm/0xR8enLBg77x6+86OddJY3zOeLFhnDODgnpDD33pMnNAWx0ITijhKCymn5xDk5P2UX8mHwu3+w55fXXM4NcV7napPgbOnv/Omwam3Q+lFPkXRCG+1akkFUCnYSpdiIEE/BetpRc9vtHnBly3vzFZAoxlzPXcFeH9e7HuNHc1Uqn1HUqfiovwdzUDgyV1iBoag6WmTfNR/E4yCvQcDCdaCkpFBgQIvKwGtbcSlO11/16Stkwf92H6PhMBk4hkPUN1KxbAG3NdxEfawtYRnhJ74tUWQ7p5UipOH2ANMffI6Y6GhR4+Yvf8ky5xcwuiMLUBuWVFo2xRGWxYRYEFsutxX3IGS9TGe1cOPSW0jCKAa8pfj3UrIiqqG9L5LYWAeY7+AOfiHhI2EZ+9UN2igKHQk8WknUVhfMQqbfJx4s8oaEYsQhhdCtx/fntUUkTbQR68hruK6kQbk2gtEXAYyQjzjQeVrV6kalhYKskIDFudiFuQ+clncTk2j39cjgpSJEwKMoIOqUZOdZp6ZWOUpYC5pb6cfLDP584/R1gNtOvAEwNh5cSBD0IIhJ2TIA4bSEK46kLHdyrADjCkHvwCnlADBKUqPtGo8d0z6JGBzFmunmEd84hs5jhQkrhKXdZPzRVWs1DpLXgyBVradi8RPPAJ8bvzZLX0Ow8BnF/Z/P5rj4dmLvXgoUjPjIU8pCbuYAPkl84ug++6p/rHC58vI1gJ5EqaMN2/bYAxlfp5fUf4UnmBnwD3nOuu6LtK9vxJA4Ee3zQKM7b7KZBCWRsBHU+yXaIktJakmfj75Bc1ML0euUvmg/ImO+GEEcZksWw3Yx30yWlVeZqe0/O7nopLSyyZiKpmXfsCOfpddbOeO4LBedvYooFEyvuZG0Z3WnQzF2hKJjsuW/sToJfFJOEcE+VPViWI4Lew9EwpQAWiGu6QXRzei1UjLXJ4Iw8y/l4WZVZctoPAYPbnF7z7fyjhWjD8OEC8quSGkZNGDDk3klGODRch4rI3RJ1OfMJfI22S6lwYuOqcB9rVE8jccS7dU05XdhfXMvX6fHe/i7l3PXsJvVDWFn/6KuC7FAnATfulXmq96iEGY/oAn/UUDTDIyQT6p8YWvyQuiCdaBcHfssWGPok5BE5sNWAMQRZl32n+9lrqtSxcRM6MNoYIMHpwjbYi9JJFsEXL2dmU1fTJCrDORRXykCVUnuKMuVMS6Qp8ii8G36Cqkq0XCKRaKb6Wdwcm1jMkKx+IobPKqIJWbcMACWgqyhPtEF+a6VCxxRLplBRoDjkTfPO9Minvq3jHkJZd3adx/Bv/Z4SRpswn6dCkeqNb4irbCqFE776PvzO2kS0S3Tq+iImK1vqwPh1PlxeGRntPKrbZpc+6T+fDoPFSMW7HeCSUdQZeCTzoVrdgSl1IHLmXtOKleKowUBSPxqqiVimtqo1Gp3dHmyHKRkbIY1oaH6qgOtv3E3AZXiW+j84DL59itipVWZJsK1KdGhiu2GWw90k7fS/aAchoqirVY0Phgwd07dVYhgRIcd/jg79Td5OHVM8VWBVZjQ1CB5XQJ6lmTugFn4HgHyvFFWdKpEt8KMZiwxnbADMeAoTQSDKJ7WFhcynI6VmzE9ARDzmHJF98DuH9qpb4YUER8CHu7KzqdEcH8hdziqK9Lco2BGi4A/qZ+cjpCsWFrO0ywkT2yw4/oXRuMXKMJTYmq67yWZ0ZChKt3yoA807fuFYeyd+aT3DteyUKhpVnskTlitluqUPZ/isyhx+Yte5BJ4o2iC4UuGy4DFb1CnxNZc8ZX0qdLS71dhGl+hoWTgkNnyq1z5mn6ezzUjQ9+/3L0NYNZet48pHDGjHWJUAsTAOYC+yNFUAbmDKfIVhbhMk2/E5nbCgJxTu7pBu52rRoIw2/TmnNOqqBKDNcet5XOWMcw+X+i/IQi+MclCQ/2jtmbDrBBwdMak4B6m+bgiIXMid/3bAc6LtM6RicM21F478hU+te6g0KqUFj+nxCI9Zmvqh6B3H+nTMFRO0tvadlW+S9nOqHJfnIS2P/VzqaJMD96MpVgzQ/TJBMFcAhA04cnLrn/tlMllsAoI53xRjsk660bFx+QQUXeMQKPPJE8yUFw6cv75qbjVLBc89O+rF6iOPXp6MxLLIxiF/UHkniNj1XMYGaNfAXw7h0AIkFkrjWRkC0lVP8Xvh8WC6AjWLpNxNKiLYaGu0XmYyyV05MJ01Gy83YgsQXDfAg1NqAfvTqOSBdfMGZ8bK2H8/DXvvTZjuZK63PgCQINaeTDz2T6D7aJBRK62ioWAU9+CambFh5KstgagPM/zUsOsBSqeHJLG9M5yt4fVuEsUaTEwithlpMZMI34bhm6++sOG/oQiMQl9nKh9CA/iEQkBMnhRih1ZrfV522eXhhZVQ61E9bRDAp9lI+eI7/5pS0MapjX0+RwdSsY2iU+xWmaJ/nSoUeQ5bgCltNILcQKLJl+nSMsZCs/NGIFqLLQCM5ML+nUTJVyVN641Ec8wxp2S+6yB0bN9/eE66VTf+ysebUpuHf5y3i2hztjwwmlxl0pGpjG3vJFKOsANIMazbn1XQBD+KVqhupuSMLOx2LMkUz2twCAJEN16ZplpLIZLdwCa3R6aAPWvs3qFouLaWIFzmlh50PMRqD4jhBSHGlUlfSP1KibmwbbjbhoF6W8Q/JgsK4i4EUYOFd9peYcaOYEulWZGV8LQS8W3S+IvvkoNrOYg50lOiU19CsGD4boBIkbbz040uBT4XjYXWCM4Y7N/Xhsdkq64h7nz01jnz3a9vjAI9a/WvYCxysLNFo4PiEDWsMHi7qBr5RMOAHlkJr1c3L+UUQdcVLlGp5QxUrGSsMZGkSozZpqhycQqmWn0wQJThC7SqUWv8qQKqbPUsccte7BdZGxcSLyDWwnPiKW5StUwAxONfxl473OMu9DxYzDWX9SZaYyxXx2YbqD2x1ZXiPtyQhkYlCuqBKXaUd8RTJeCvP7sC8qZhLypWVaQkdYv1jOURYXsrKkBcnX3KQ0Dh1jAF2hYqM4FC6nLRR29hiHuhANy4a1NMFZJbH1FUSt4gGCm0FJL9dP5gz1M1RT7ygxQSLVu89KuIeaMZrPPYgsD1vS/FasalVPANXXfZ+C7PXyoTQMbPY1x/xKhL23ClnpldQ0SHfGd/S6sKqGGd9cJV140S0fK8ij/VDTKx2WGk8sbV5SVk9VfdvYd5IJqbY6CliVfkGTvoBlTeuhdHJAeSYPp8qyR5dkjfSq72OSiauImO4bOG+2HnLiICH2zx9TxpoGlGSeRcGO1mvFrOynRgtjHrFEolpAIWuyjdnGBS3w6WRIfRkRSqSk8L5ujpADgZN+c97ZxQDnNGEYwSPawY/8YU2PqwRVR46v213zFU1B06+65JFDhgh2N2TlgqaLieSAN3f/9vzpjAPwGc3rd67E9RHhYT7Ciyq5S7LsHUNwnMJG7NXT6H9a3olu5ZtrQSr9VqjINuaY61xDJbESA7Rga6Bbmv+BvczJm2jW/O8PX1O6ZTdU9/+rnUAICvEyKISJOxpfZWwDpZUmoFHEYBvSfdbKkN7rPDJ1paOnaDctC9gsFM3sum1RqcobzlsqLBVpPG7vacJlZodUc+b8QAMSc8pmjd59SsLSmYTZ1LleRd6wusCS0hKlFK/woZgHGjE3soHqMfFmOWn+6jPQ+jbxeyb8OmXSgKQ5aH/yXpfPrwoYB54l2EM7LkM2edWD3B1qfmM22M4mtafwECxSeLuYpOCOQy17zco+3uVV/j14K66lwAB0smr+1F53Km4Yol3Pb8vEAocgpmuQiqsYPD0i4bS4Dhmzv6dG7vgk4KGtHU53pLThhUJtnoEenyF1Q04Wc2MGTZ20/KoNSSG1qFmBXISXzLwBVbVCFcf4a1f07mOhVI97a3efX/a3yp/2gJS4MxtOala+MCkNlcEDcVJg+24BOM0DDsRxyzneHBLaTQeAHU4CWrE1MFTxSxRltKFIeUmNEADNHDvSxwyZ5xtXQ2M2dBLx9EfCF84oyqD/98bbbEAKZuLk+y7vNe+Wk6gxDUPntTgNnb0shQnpPbZRLbLsLZt5BnoWSBcH7uKuMySLwUMYqhoE6M9efaXYXQMFU7NE4P26M6/Z7chS+rzclqdKM0Ed8v6SD/Yq/JHdvApMTbTF7lE5nE98oJbWdC5P513IhpCRZ4pqlOcA8np7Zqqb/FRq7NahkRsHpY9+e+UV9d7Sy+kgZ2a1cO37T+twSTES/nzR7+il+txtQ8iGRcPah1YuAtY4Yh2dwgee89auw6fIqWM2icPheZhWa0i7q89Cd0Zlh8HfTb7Vaa5K0oVtUNxljQph07WK6Fvjgj8rBcZ2UZMBTjSuyCh6PKA12zjGPdhUWUB7f1HjipuGfYWGBbwalj1b1kWXQz+RkSO2tb0pKGdBfW894xek4f4leFMKRgLjy5sxjstEobyeiMDkFFSYwZkHtvVxDNonat4oncYKBs3aENU5SyIpHfaJXefvzr3RxhXGCcZWRYtARyBMMmSdvg27cClzMXzUhNbWlujY5tOrAMIHfJuc4JlplMaMAVIqJD/AEVvy7Ac7ZTeC1Cb6kt/kb90NkorUqMlTQLbjkjU1J/n5Id4C8yMDz8eNKXeBki1f3r6vgyLbX3XQg2LxntuRRKCHzl/LmTqwPdjSfsTgmyp2KTpbZ3C1Ql0tgmhL3lXxccMtNiNjBzZQiJMfN1u3m6aKEjfpziV4FgLjrsoLDpP3KN0gsEj4PL9vjcGLpVybmLW58UFlLr0sZEQuuFYvCTxL0HDSk/R9KTPGa1C+RfcG5RQAeAzhfDIsSWHvidv3R1xbIvyucIpWbP8LhzzPR9vCvMETp7wSk85wsdux8jT28GjCeogB3jVec4c4/DvjcO7gklizqheL/k1Rb3+rs3LWFZK2bYYY4byuqEMWGWNNZqDmVmuY4FeDJVLyASZbqW0Y5oyEgihvnsUlGOTDjdxqVJt9AK0Eq99WhmiLQX8jmLWg07Q4LE+CCcxZWIucTsQV2o0268rfJ2tD+ULry9agvgqKwweMRWqXMa7bBAbn7f4wHBWE1UJ4au3hN0ET2yck+2Y4BFNyFJMlVA16AKqU3j5pkJ7krqBO3H+aq+CWuFlCbvdFE6OmdTEXT59noFJQVk65YmfLI8QAFaKdLDpUmg5FWVuEd3iIQBlLORYW2HSg8ORPff7cmmrgR/Hh09YAommtQp4XQszhhtYK/uUepD59Q/LNZ6jpwFqZStviQZADHfBonWVFEunPfvlUfYhescZv4qeWipiZrKUt27TLLH0XRAC4DWRHgGF7anR9IlFmxP/fwaCvqFRv2N89O4fJhClQ9RovFORj4vlSCzsU+H7QxYDJPuA+Nif91lsLkG/Fe5Lo4MdK2iSTXqo2/JjUU1tjWFpigEkLUrex+FR9sdsyZ6GcH+deq3ZZhSRCsUw+B3h6z87I3qlR2iA/EQv76YWOAptLHBp90QaQLwAvn4SVhtTV7P4QTrWXJxlTrbhD/jxDzqQrg9MzYajzhXIhNAYZdSBMvDsBejs5Zojb7baI3O+KouYwxNl08nZzA2HRXqqDKJDevt7FnhzlghcSiaz+jG6zJCZQGAgInnAaPukSY4lFZ10fcgeH6uGqtPGri1oFRlvjW3ZOWCj1U+ctO4tBG63JVqvGfjYuxW68T/Yx5ve7A5G0XQlHDh2vJFDbRhnogU6cNMP2s3RWyTKEp8NPYe36jcRpfMLQ0B4rYH0GVDxtQL8pd52cBkZg4wCRCb6obH7mGZuJBdMdrKFrrp6l1JlygeyPXsyaQFAY9I0EJM/KCBRUOCwxIGsCEEiBTCy1F1WRPHQ5fkmlmZC0bqHCj85lOQ5FDJDVE/3PK85ON8apcLadVMraHxSXyVBfTIntwnJcu+k2WqGaE7DuQs6NP/CCKxnTAMmNuzW90NT3NUeYKkk5wXw2asteJh191WYA2tdX3dk1O8qDyMaHLpAuDM6EO62xnupe8GtdY41cjdWErYVsxs/95O80oz+7u6k+EHkGrij3622rNhwWQzo1XNWo45uaFfHSj0bYWj5cH1gZf0qnAUdZLYUjUECIW6WL4Do2dM2bLUiHUEHBfdQ2D/IuQihFLOUJF6j+HHtjafSGpcoUN5XqYudhNenEwxtL9WGbUz/u5t35cDOilObV0MdZLM22UGg0yCdt2JRy6jk/S4kp8BTunh7cTUAQ/ZKBlxSi8oHASkBqea29hZEmEpeoOjJA5hMYgmZ8muQ0C+DiAnanv2PB79tGw1h8zltGvXjzl9+z8S0+KdQqxGg70IMaPeFMbreAWTQ1sLsFJNhkkCIMe+PjC/Xga606paPNZ5z4+eQeWCz6vqUOzMdevunORbrhDmy3UswSx9k1Jm+dkMV9qSBgZi4S+pw3Tf45nW1+afkKqxUczhNhupKdXaKNahpKIZ3IejLx/upYpnvUpl4xaC3UthQqVf7TEAZlP4nUofcBhpcd5VRqhBwTzc1WH0/VNcUXPaqB1Sh+GhbRCWBrGeq4tCFjsBLB0iOE5RF4R4hYSmF2TwJncROE/V2A2+33qrNSoSSX4sCXXxse27/+3/0+AVyU8c9FzXQf7kd0TfK7NZHeZEcFmN0E8ENUQaCxpKB7+cwCQh8fDb4RpctbHHXzhzvd8uH7dWUo+RCDSbqDZNDaHQCDYIrxATri20QYuxX8vWiB/GtcYxnXCuEWjgsSbqRV4KbtDNqomUCaOFda5CLH/YXRMwqfPs+jVF+G0x4q19Ww/SrIcWc20UdWTV3VAIldiGOwckuyEKsmMn3lTkB+9ezxyXIkmkpJ2V6MkJELmy+UnJUJ4EpAG2W0vCd8UXV6+Ow0bzDHeRqHVU2h2N9JJMplapugfpVbIRwGJFCqvxqGJURuZgZaCQN0jpxaROdUb+tbXgyJ0Dh8S3jbaE4lcM3rY8OGVFGIz1+oSUGSx3wDkAWidLIggARMfqMXSu4b38XWJpkZSJ4JVrizttp3xPkR/OEPOTPwDoUw6V/spgLf8J4x/du8u88xjKBAwYZZK18b4KH1hggm6GfMRc1FoGVNmmXncvvOFVRJ/vN42t6cWKaNbK0/V3Kn+8EObiIv4Ue7G9eHEalg5np9F4V7kdmlKUf3D+vBPhv8LXUEabVZOuX5SqTQ22jbsUfOnR+pDJHd+dxlnIJ1OuNTRU0rDsMNK2rQOw0F5x3PcrV7sXEE1ykesgvkyGcfFgNCkmTkYxLMnOZLW6AYjiy+VtWiX7cVaJYFgF0Xn4lZ6g620hParvHhRd4AXKiYERP3tVFUiQABcNOcKe4McIYuiT3Sj0AbtPqqaHKV8NDrztMelhQBosaBbC3vrIbI0x++9bSRdLjJ0TphAQoJy16p+xJiHFneOnPS3/lesiEN8+YPBD9imiq9wnjCPc3n8ZPtDGkmQJJhsKhLr4qE3cwfWPCOjVQYMeywtwsIplnsPEUjt5LWjTO9q5XtJMMjwoWsHXd5RSfD8Kq40BJN7cOFJfZsExPnlcNCN+gLdsw1xM7Fg173kE3jNGbxCF4tq7KsdNgGBDPaJwBy2DU3lO2V12OexoeQzYWyXekSdEYuvBJ3rutqLUOv3Tkr/XeFjpVqkCDO0iwX9vQp19yWY6BmwTVMObxQaj3iZ7tmm3Vi66lCUAHVFmtlWjoSzrKiKa0P0QbBQKQjjh2ihGRSYHEhVoUOX1eGm3LTS61x1YoNggr3VC9RJyoZR/zjKNhELiL4wnXTfOn5oX2D/BGKHdFclYpy0k1IacPLdp16z4DWhTLv0ajDkWbVNPhZu+7DwHUsddqm0B7EOjpklSZBzjhZKBF+c7t0dBbY4Xgd8sC4Ixi4nqGALMchyPYXXoNCJf7y4c/V76E8j6ZA22TnM6kxKe+rDOTIaERxLoqk6gCmm5KzN9cJmd3Pa+t0kKG9FdiA8ptm0pnMPf/gY8LIE0RzZFgbK9FEhcpxtglTkkJh0RuW96mQVeTYdwSvEWohPgd1MEDQQ6Avfi4ZDEKQJZol6FkbB4O4iJuRvTnHdCgajOGbjG08vDaYSwcG7qS6Vfw2cY/+RL1mH+fMZxmBAdTNMqtgGNUG4VFcKxAK+upNivWdF5MOmZIU7mq7qfy2REOvQ82AYVt9edvU1z/UjEJktC2q8fSSewPAEFIYiTvMeDTF8O4lnl21qcSCxUv5en5VlH90mpFZaN0rjk0oiMkIDSDGdEmQYDN8eHJT47d4vFHJ03tOhX1PMekmaM/OOmK8EaPkqF8HPlyaButUKINWthEghGiF9M7TMZ8iujJnKo1VyT+FQUG1aRdZoLra+LwcsLQjx31PnqsnrGdOqrhwXoXUjY6htQtuwuX80tvHFqY1UjbD/upxQJGgLfDpGe/t0g5wRKabsB2YyLl9Az42QkneYkyqtDpfcs3u1nKsFdK/uA9wJLp7YbOi5uiXiRvMerrnMQBSpwhPNH+h86ogRJRiBfLn29cM7alKQtMJMawcRZNiMGvUGnzolPmdba2dH9hpUm4cfpndVo35z9NM1Z2JF07MTHBxqUrRXdxAVbJjBPDykN7V/xiqb6HSeh96PFR4jBBQ1gFU+QkMbkxK3GkbQnFoFA5O7PmSwAUQNxdvXLbReCYKjWbPwtQqvUQdSDFiQ+jsR6pAi9H1RI1kzIER02nimsK0Rc/krSvG6PeOjYA1byJm84fA/M8wBOY5aT2ZmWRC8pUr7HE2dpGQ1T8K0gLDT7Vv85pOlWI35IYJodmRZrhdBWQi7XaJYVrRR5sELestXiux5/BaSvlpaCi6fDiMQGyWl8z5A7wv738T0SUerDESEA3fXHBgLII+Cp23wQiM4loLFJbLdoOmc9PJGMjiPdnz7Xfgg+OP7ncTI1Zpz1tLG+xt3ZDtQzLsd2Bd4WrXxUW5lg4mKgtA5X4/QrtDrFXsXfVeJ3ShphcXJJ24krVFUADBAb71jxqDVoRJuZl7U8jCW+tOxUE5hly3q+nJcfXPIsnIxnqgI0QsospFl7R6LaWgrb4w8Fkbor1ARP8HCKJdW5o+qeg6ZbZLQWfA9wpsluPYJ4hml8KuZfrp7iHDshVd2bIl65DD8uQ7nBNC3NLRJX+AC5uTnm7BMphN0qExuP9C0WKNZBYYYfVqQsaXc36tuJsY1UZxzlYbHxn6IB/qxCizDzMAyksCErWGhe2K/MN8YST0hqcKBttDqAdOcteP0WRql8y98JJpr25SE4UndH5cfhHijInDyeDTqhw6Jhq9zq2uUkKgTxsPT50d8wVFMA5GsMU6y7npxjPH8q0IT6JTo+qkQH3LF+amkIkW9nEcm5ABx885Ixb8r/icdLVMQ/xLXLvJxBhPzXCq29g+6ikethhOd6xeOmbAjyQvMXVIMhb5ib6YODIn5EXMEucSCadnski2f9X7jJtvO841kHZJLH81CyMHjLUX0f9ttT0yxVHVGfdQGwV3Hla0xFi2H0IYLUveLOXxyiMI2kF1e+3MjezJjiMMTq0ZJzD5eTg6F+4fn6kATDo7aDARt+9ldDXOXY1nww2g+REusujwL3R9l+/46AVprLeC1OkmWO7eI+mVbPyxCHN9dyImf/uN1i7JSQK4pDgIDNrcNApYF7eM/u/Yj1F9pJcjHl3qGTaDJFTtPhg28hLQbzX1/fuSnUq30VamzDPsaJ/HhuKaIe8aqjy+zmdSG6y8pqbrJEPhUfeiDKtGF5JKpu+4DlSsWtGi5tkJ4oUKxyrAwc8xYM9y2RAi8ag+y36UVu3prEiVh48fYUCIipUrMec+ACjCHEQCJE2XTVngrSi3g3f3usRIcXXcgdeybGWy9nILr4iDD0hNfjosGMbK1csjTXCj9qkV7KrYA341aaKViIXfXetk+auQvTYwTjrWT0OqLjS3boDPHKKmicdgPX5U3mgMkgvd1AKcJR+aNU6SFbM6toqcTxQf4zLX2cklCPlEtAH1NI8wWLf0PBYjaNx6Zdg2TOFPezT+5hguDgl4V7dipi1YYUzRxjQele+aK/BXvhI/SBQ4tK8sOXXhaXIbmoJ+0iLWgL9ZkxGhVlStoTnk1VAxRNsZfCNK0w7LjIk67Sf4ILcMuIl0mJy9cqFjfJWgF7xDb5dFCjktkRfWFYDoGBCNBxbdIl5GzwtwR5lyVvk+LbbEIDpOZkeDl1LFThEplBzlFwzg57irheS4PmDbUsto53hZNxX2ExwdYFATQui/IDipiyv6KxEEkFG+JbtZlQg2I0EwyjrNSs97Qv4J3oGG7h0EEmWWlxohft1lYeZEvgqft9Le99ItJB3nBobtjWjMdaBvEUc6DN4OciZ4ewnPm3LDq7C5QoWpwh9cBIEvQJyVSKZoHcJ4rCsgyLRigVCTUkuv4jglajq+pmjqCkYs1HKzacfgpbSUO9C5jDSzccUgQyQ+TS+iEbyWkTBmQ3/sFmkob21hzFY+vq9HdXBJ4I/O9LwLaXyR5c8mg1/vRtQwnKSzBMlKRnjh/zbgkSPXLaV0hVV8Innt6yJSVBNUF8lOdCuTJz2dBFrCE0IwqsMXLkihnG9hMB5m171VXE4wqzrJHRq24RonyMMRJz9g8xu5juKFEoRiI5Vpt0UK54bgfwTQlETTIHNRaFBDvSXt2X7LWWCJ4PxoFBzvIV0jvATnDzbauNdZ69u7+ytb/On8uAihF0MibcdaPPvgt6ErWvX5jyFNjvTReovfPNXgOkpXqEN0NoZwHcFxSK+ktFM/PwHQOO7H/FOY7O2qBMO+Fmp4ESvi1tLYA1/HkN5Aryr/1rA6AvQ7lYyggprrgFEweHAHuvzWeC4E+MTvboa89YyY0uJ/nqZRfM1aluspGeaoJfU4OG4aiQLMa7AMxpnuzmVG3jntKEoHfSqVHV/xdzcuUDIpIy3E8yEhdB6+3WCzSd7UuD7hx19S0XvZ/tceK5bbFiXXsvJuQaZEVoCQNxcsbCSs5SUOqDd5+cak54DfUIxQoMRSAYg4eP/b+TdTBy20jFbt5oHUFFNZgLDGPHh1ztXjlBHCUHBJkr3xeobNSDSyZ80YuittGTrQ0O+PEmWqYlzZKfQTcRjTpNnpAdupOtZcPVZhaukKBA/MdmEvnd7HgZBLZyV7BzINmdhTENLH+nmn7qXy6NY0/vs3p9FAcVNBVutTgskcxcMW/UOTPIMfHBdzID8NHPg6vXKWyj9IJa4NzwMZRpDIHFB7Gx9Ue//+MAdL/VUf8qaBG/vZnZrZbxBnKnpqeJCd2EbWsf71D+yHc3sSiST4iP3stgEvCuc5uRYeIdKE+tS3Uy1O5tkGuuOlQGvzbC0bIP4xONboN3yU1BsYkDYHvhbWUL4u8oXBjh03RYMG3aDyElarbkpHEMA55ZRFGQtOXWK1+eUJlagigudSyWhoeR/jG76cBMkCurX5p4sWliVnE7kYi9GEOf4hmxcn/cviknbpp7pEY07oZYnWzd3IREuzwpIk3qayEIwFvEFCz9cn837+CPSn51T7VldzpeZxCPkMab2z9rjGzY4yUZP7TjcODchcKY1dndQkIOQmfi/jJiFB8N/W2KC5o1gYAgfz4YI7EKx1IdzEIlHO7smPCea46UX4OSjqrlh2Uy1Fy9i8kqTc5OHQvwEZqRMYnVB5Qr2bOXuOxxCVw0dbQMXCnytc9xKlrH2KdBQidwR6vgzA+X9CTvR+R0rtJzBS7C94VNx38d8UkN0LkZtXb6TrjFpI4w8JFhZ0OQjMossFYNOiYY16tOxPmmQUV822mFUeFUgFqpzfXwrnIdDpKTg01IAuz03V6K5OtBx0bY6GnBoBYRiGTB/dYwPTabY8+HvefC25JKbhbGetwRPsuKM/HUXYg+nWEPDQRDPS5nQrVpc1bJxdo0cOftmHaIpOHAWM88ZozB+CBEi9mNWUMPqEeIV1FCcVCbFEanyHGGf5J2/4MhFWOKvLMTlbnpdK845zW/bETGQd3b2QvS3HjF9QMCbVTAgbrvN2fJje5vC/rAQr/MBS2kjhJFIpUy1BaZNZpCQY0hzWnPnG2EHa5RX3uzBGt5dNSuN9h8aOluw96Jkd6PcDQABSkimSMEgLXRtm3nMvcLc4JIjsAiCbEEcGDiR+TvD+oiIItLwUIRBnlKXtkfTGbtTNX1cfcN9B4saIiKYwf15F23wlmvJ1Ot72QHNFyLZML4GLFjBXXcMgZ4LtPItee26G3hPBbvpxziy520ia2n10jSe0UO6FWAqnyBdcKdNXzFyqW/+oaYrleRUWMbI9os/3uDISg12w8OZxXC950TCKiMD9SZUDwk654C/s47cg0tjE786sLiUNoEcD+KvV79+ypcBPXhDRIWycgdFcQe3d+8eW/69t+rbWh92HDb+Dhsy5YQfsb3RQHO0viR5l9LMJQaKrNR1zdKXEfXW4AEwRo9NXCgpjWbpEWgcwqs7U2+NiVstmYwnfS61ozXRsecCd4xMOBniMEJI9wmekve/dC+MJ1/ZmU6IrfORsLmFx8xVtnndqCBviYdiJUyEN/g51zFjMF1b+qhv0JMZ/QniHDY5VIZifl5bu/72yaenqyc//qr4KOe+XDXE4bpvWPMqIKhfaNGPrU2vSKPK4TfGK3ik6JLSlFxbVEA7C4uiM3kxKrM0KWFFjYV7ltfvLddNkavCk1+Tw1h/kUCpziEFsm88VkBOYNTQ9VQ69QzGvuNmiLFAgH1DcT2GBuZNQaznATmFSghojxxDbbCooDAjlZJkZK0ClM6p0jrLJxfLmu1X8Ps1dGYY4ZsYpZVmZY8gBNkLn1JPOELZOA0H4TtKMdSdtqjJJgAT73S88nsesVJVJ1Pd4JobeklcNnGCxYAdyQEvJ6nXmPxjcsPu8E3cmdcIRn7KcZrGD7lqiaqLoix6rYwnOZT+FxpQv0XjWUxbQ/3zZhgs08n4mr3MiVuX5OkebEFWWJxCKTrMjQIL8XVWqtlin/MjzCqCyxgCxpkl89JrbY6SQgDNhyCUo6d+m/zFSyowKb3R5+DGjo/mZwRYJd/MH1zIY3o/7vEgorqYJlNjsD115u7yajsCJsHsdX0TqpJg9fmg+u/XGSmwAdAyywLUm69hR+4q7FN5odl1RCOh6RLqfmnxyl337IdRGOmgUb8LiFtG6TAj2fQv6ya4NLcEVspTusw/MakHrvXQbceqZZaIv84QxKV0YFXpV6KLXi44Y3RvQ+N1cpGw2PS6cnqbhPA40fXKsT+qDD8BRB2e4ZPm1qNInSGSXYtAKFIOym7aNirfzhovds+Nj72Ue3GJ8wBUWcdStokgsv0o/pP2C+kP4hLMkJU1S7K674zaOvv5nSfwwEvKp9bEVou8g6UvxASzplzfII0hfaqN4T9WKBNxRidvfnrygj6MiEB0U7ddqbjHg19LnGthjyNiSFRXL/is1Tq+h/PnIzhqnzTu2+vYXzvN9cSWlqVC/MCBg9OlQ+2Cd463JvE7SvS2FL9bBoSQgPtF7mFNtkTfWjrvvLy+OylVHcCSERU7ndDNgGXTn9U5aXsBNNfa7mWbKfMAXwRYJ3LSXgbVZhO7NgWRNCZoYkUUd9DY0fX63GdhXqzfiL3mgKQo5EaEcrnYYODzfA7XrS4pZo9FPVL/RnwZ6G0PhAYrOBusv3gun56ERSTx7gTAoVuBuejadozCKIQvrbR3Ooi85Inig8qWh8TPHksuSbk/xZogVgEtyIK1XHj3e1xSCgCdGd4XYtkkryQTqq7k4QNPsv/btMEYW5fyTs9v7BTllPCuRxHisjXro35KHka4PFKrf9MWy8BStSgQk2sQf5exiTH44EBHtw7NeaGQA5K6NGrrPBVHw3ojwce2CSyaiROHTQV3qDUsXrn6f0GFoRHJCEyh0riejApWD33cxDWi/FJN12PystYS/E7MtDLH70UOEpZOU7FY4Du00+sWN5W+VGYk8vd1+T5od40+pD5EltmN92+Vt9IjXmAVhq+pEvKOxv1QnQmTlVCUY1Ui9kt63qAwic9iFTOnstiPRGtEXxklQGIv/OIZdU2gYe9wREkrnTuP0Feyu0bjylycema39s6Jx6KbJ0e40IlkjNBFk18ZfWxqyCYw7CwF1+pMZLorKib+APeRmvAGg5VUKJvoevgrpGWpXuQaI/cb6DE/cZpbGaBYA0qhwsfwnSlma+hMhbSGaWRJsC5cFP9jErOIvSNWDwax79W5Z61dcvoJyMExqcUCBlYAMK3apxF5P+G0vrJPiJrFbYHQ5TzASoiSjlr0VFK3Xsf/bVgDlPVusJ2wNR2j8DPGh2jq+C98ZCF7ocIofdktSX9HWKCSPIf2LmQbWjmg2ukb1tQU/wJFlajl2ab07G+GeP0jEMRAWWWVS4FX+6vkEQv/F8v4uAhQRZ3nBNX+byBGc8aAN0wjQehCSqvC8Fkeuc8LkiEMfkGfHt9sbyatbHfIylD1hMScObDlAtd8vXoIr4IOCOa2OEUAgjXzvhS6Xq7W1qhPGsnbcFh+ViuGH7PPA5EEInS8OVUwD4GfpTwUasI0L3zQjF1VUfcScx1qlpFQQEzDWDFPrQ1uVWhblJxhrWgqQifuqY7Li5BVxV4V9s623XKjPfq+Vc3ltvtNShc9MLYCjJjeWkmkkg/zxZm3dv3X9PZbd+gL2S7tzd2SfP9EQRWelDz6XT2ZucBrzVwPv0foZCYtxyLUw6d5EE6oMyvjDK2FXDegnRQF+el8+yiPNQUxP927fakkJOVQkXFiQuauGuMz7NKFI1iC3KPsE/jikap3hsfICpSqwbAwl0elOIcRSmLwr0VuZP3Q88xaEncBXxrisGur1xJWhACLrMUhozpDt0PcuPVUk5/RbRTit6XITDxYM834V5HZwHUQZlVSB8eUieqBObqJ3BpdpKAuNASmntAnUtpuZ4htTxTdyASH24YJyvPpMOiro/fWrToyRuS+dGdEbL/vIkgn3m9ORdqy/3uR7urPeiKwpJAO6IY3vWbT+onjzq3XGCZnVbdvmPr7Mf+wun7EPhPrpCPRhnH2NtGsquNSRjMePDHRpNVgSWcl65EpSM4mo63Y6gnu3VmiMkhBF0UF/8vKm/PXSFXJeTRjwyEzHVmjZu1oqnr1hsTPKzTAH+AAJ6AcTAHFD9aJFI8Fg0zEB5WpTL0VYVTvYryLjIioUb7Jwg9NhNLpK+GFwjxYF0VqoQYLXVyJR8foOC2QDm/3yX94daxOoI0OUwtk222PJFdytJWn2ZICInnWmG9RnFQXKI0XFgSEmOsXjTn1tubaqD03FQM2m8FpGdJ/TatDMi7ne6jBaN3CCkbRYrsVr4CS4/OjpgGcKikBVAMrRJm5pqV5pFwma2/dY/YIjAx0dc3RjGXwXpvtCe2uaM2+qcUagUUdvaXahZ3REBfeV8/2VkX6sQkxWboWy/ZA5CJWQ74l0zjqWgKP0b6y/XHVmZzX+wVWY1vdJK6jstFwY6yU99AlHSJO6OMip+lDoi3Aw6DZh8n3Qd+C58zl0/ojPMd++eZmPr+vj9q2wc2vTtEHRxxmauQNJzvUOtTWwjUAax1oFyqeVyQqgewO/HpLNphJo/6rNnCME2g4L18ybyZI/Y+kvsOlh80Id5LcFl9Svz1HbvUr5kof5pXyqBBUYxglsu7GBkAhiFJ5iJa2RJsA4qwqDTMGQXBZrwcB90AizszplQBUkGb8DX3ef3CZ0O15+Aq0ciEbsvYzgSQSr1vuVCH+ERFPz9F+y2AHfecAAsWCpmgv9GH6x0FWQgWP+9jRMly+4d4Q01czkKsisENZokkiNtGtwgovOcMwhwqTKFSRsBSyPPxoO1Uf9XaGMd6yqmTUUQtOsfoO6TuIqGtKBX2afFq2nhzyQaE90RYMIptFdEpV8FZEyYu6TSutF03BJU7BR4ZuEBB5bEPGeLsk3cmzO6h0AY2mPxVWoxrNYnei3c5YPUAuWH7ufrVG7r9EZMhsLKeivLORD9Dy3ZOsHzua0wksQJKyFS4gcdMteGAay/Qj+Ud0JL8sPc1nqsurY5CXQhwAPgzPkC74XbfoCnWYR/xUBhNY80LR2GueuMgBFTNXdL+iPE4ba/sgIjhT2gFkN3aQdkMm4PILXtKLH1v2VXleGM6xMfX5uNqY8wNmvbRs3tofMw6TwZSe4nqmyFZqFTKMVoW85L9UTpHduTDWBKue/Td+80TjZt6cUkS7OU1OJqLkJH9unqfIvBVeBTCVbPDZPqQdctI8bBL2kFbrWoRLf8yu1orgtkrSY+gsfgPlo0Kk07q+PV9DXW/zjDTlH4B2h552/iP3Xie3sW05AjNa0FPaNaEdTz9F7yAiqtVpWnhuW3HrWoZL4RcP8aTU85/06dgYYhivE7HU9Kl8hE1qi0B/PuYfcWGoukkhPn1ovx1GT8SEsPafeOJkoKZAdFW74mQ74fu0KyjVurnsRfVBUD0JoAjCU6VjXzgZIKj3Ai8E8pzoUPQz7JgfenIE0+ZcBiCahUEDOcODS0/JAtVVEy0OSploApPXZWtfaJg8kB2afARCwHJllEgbuKffNuk/wBKo+mOL0sK4pWL2cRuRZao/IUwacWKy1qmMzFl3uYH0ou4cqzMI98OsPks2n4PkYaSP0iRYPacHfZmTRRZPLoGryMcmfta0CRlstJNkiyjit6kOMVWqRV5W9cZ6HAhQpvF++ZmrYU1wlkrIUpxE8EXuLg99QOrhogV/zpwg2KBhWtJ2czOXMtrHDWNQdoDCS5mVU/b5aHUJXf9I4z+ANEs5k4KnhA/DfcBjBI29XaLeLS9O53q0b60mr/mZbqIYRFFH5IUnhP5vuZy8Un/s9zATntBG8IQ5VWohRediqK1oHvf5Ab/lUb9Um7byEyJseo1yKFJgc/t1NImK2tHMfQPrGjCstAurESfeLSrX88jPWtG+ytVNGATwvAU0GKLUu8cBc/Ri/k+j+B+lDNpkZeg1QjU7NTp4CpbuBMm/0vbUY6N1ssJKdtriTm0kHwTz8scJfJiTgU+tyxAJRzXRL+oU4o5hwlCSq8lkmQHUj86LP4ktcKZCBd90ngsIDGP+asfLXsGrnHO3awAJdEGVW17KLqVeOub7CW9BMPc2+iEwgj7D8NpddYIfhvRVoPGNkkuvyB5C02qcgD8r0dZknDabQhal0vYAqZz9OfRR1yGmtBV41gMYENvXu6VYNGFypFEyq21bgzgrzOT6M285CnBnylapYlJp2Zp7bZsGQrl/5+4GmaM/CwK18rRSC5ZlewtvEBfWRb3Ci61rdHg55MaPGoiYVe+0oVsYJS7eGSC2bmW/Ym1MNGbmbFZE4vyRnP4ht/P8udIcnY3wuWAZrigKHB1I18R3E4L0CG8UD2oUVvFpZSkpqnRavEDUb6sS+6vPHISeccOVSmZDACSqbkD9U+jtx0RKB9UmVTmzZ3acJp+OiUh7k1qCnILgEwQ1qstmnGdAH2UzcDqIx1M0ZMTh29P8CtnXSXY1+CRLjKqrWgUjDVLcfsYJS2K0mQBJ8/rZby0nR15zW2D+V1gj7rph53sAESRGy7YYmiEQOavfgk3rEpFMnJ7QbTLgf/v1kuFZp+Q848s4wFRhipbVTlAC08Lvxd5Nq2p3cQXFRc7F5sZFN+fS3SfRf4xWej8f6xvvEsINf2l6fzwaF4J+bmRCjz4g2Lw5c3cNgTchrMRXegoIBzW5W+tXam0HRQ8Uw7l3ggv7O3iQ3pJKQ5K2V347euia/oEOFQqFqDvIGSeF97N/OEGgBSpiV7siMDYPcpOxWLeifhkQP3+erBSVdB82MnL0K/Sx5MHH2zSlgGpNjutFmJ3zpD5JpijEql3Pa36gcqdhyg/VSSAZtjl6Na8DuYWnWmza5ArcpqGwFQ6JpdrEvIXsoCCMQz3FDWVlqHljdaoKuNpp2ybL7FLE1+UsoHmc7iiXZH8arK1+Fx95yf/9KTDYyhF38fjiYXhKqIY+v1zZLbkNWZs2ZCPQvEejX3xYeQetBpaCOhiRRv+12qoUJy23ISGYexzbpBmM1NX4hPEc6XpUOLJOuaMFtmcxH3jpmMlYQEn4g0bs88c86ybaqeI/ziH1LqYSfp/4e8yPRTLgxBN27zFEduL8GBauKvcyP0hg1fRoJiEa3CKhr5y+XIeeHkZ4qjK94D18ssEwaoJKkAsXWMtYUwe+2yYCrOfqD2fZHAW00L18XTTDuPrP+WMrQebl0ZeB8PG8qA5Fspg+E8du1OrKet3kTbtwgy51gTL9iTBl9y6E7taeZ/yQAcWzab5V1EtTKdskjJEwEvz82VHYTknIxC/JdJQKpjG8aDbYixVL7wyEGUcv3Qg61MsWnnNcdzo/r0/hiI/zl65Ze8lGpLBZ7OVse72m4B79rG/GunENFwvBx9wWcBkw16zp2l/RhiI+2virz5ZkNTa+trN6RpRFJ90lwIumy+0xtd7aMD5kMMj40A3ECHDdx9fxBBsiYOPk2W8QziDfMqZ/Q1wSjV9L/tuL5eWKUQ3Jk6vU2Z5UFpx4NXhNavcgqXRqwaqfuwh93R/ynK+pM/C765Dtxx9eOgShDISG6sVCeMCee2N1532mq6nJyrOR4K2atDAW3U7PJvH8g/KyHsJFA2qtQHgOOaQMv9Djc42HIE6re2H1Sklhv3wVLhLJ+hWSYl7X02HcqYLQbadKw4M9gc7xFw2v3AmdgpXaHIOtnF3QDOJz4GakuBSd/lp+vNIHAqZlWr9LX/MRTbyJsxJioXVF6Xyftg28PsxJIW2aRbcoGaGXgu6zwQyZdaJaDv3o9VqI5FV12sgot+Ka0IunQJN1UbLolAc4lubc0hkybtvNa5X/DLsasgL+GPBr8jlOpDRx6rKl4DN9S7jaFTvIqS4z+NFOj31ZtFfm//WofmB3F08CxXCCIuKfBBMv9Ca7197lpQFkB1SjgfBiJOVHLLpM1eJn94GxDNgFan5RXSU/geIZTTyliJfSZz29hexAIxW9WuH8o03zvrInPy7sJQUZ0flqVpEvB0tDqeursxExa0gMwQQhxEujx6vhrtNDmxZTqcHzAbDx9Pmp5H2TRB68TqSEWSJtxR91ECykcJtKgHsvMj2GsCKpO++P2kb9hSN2YSeOmQVSlk9sBrd0yJZSSDrV6+AmoNqBU1KkIDINOATTSaXAqNtqZXUWRTO1QqxVxlBq2AdMO80BfNNFxJsKYgd3xJ2euWEVSv80NkxYV9PhuBg2qToxFivbOs1+E3wq1ftA72soMaaTOBrS5A9hhasSbrktQAi/bqkiwth3niNg9MuoH05D0JzA6fByLCp2zysqfrvQZBZVzVb1H05HkWjwrp98eIt1J8rfpbwKim9P6l1PwEJURr+v6AeO0aE/22mRFIrl2Z9tUlkBl40cBRYSzRjYai2LakenCpl/8UoczTAohMRoWjw25fYxzsiOeXSC7ybRZYg06mgIuWoJHNU8V/pWnUrZqiEVT42b8AAmZ+njrfhCGpLb2RBrjgzHXioMYHBOaokuWg8gX0AO+fV1hHON4vxQjGEn2Zdu4NyIqjmipL6ZQmvjgmtZw43MtT1JggO5VqOhhsHh8pLZPTdenlsVMxI9xHZZoXucRGjSoT88UDPaWDA1G4cN8xuuELdUoHxXuJ9nHtbcQq+j2dLW6ZRcceNRfjJ0ouAlCtUMyEeRoNMFRHRKgnQrjZQ8s8+a3vzAAAfGfH5QkIV2wRdHJIljxYOdaUmAZ4yvE9rytrgQ3L8sfq7NrhUxFX5P35p0M46uWh6Xhxuv7p+sPRXtV+Olugz2zwokf31n8Z+fcBgkTCbsiGQbYoB7aI1YPBtRaQMeN6AzM5zi4LiDwucuOX79B0UiUeJRGaj1I6zfIm/Ol62CyfoSGBsIWMnYt4tY498VCHifwGHPh+W0nAKgac6V/rldtzbZHWW9H9znfwRNs+6SzjwHRXnhAV055jvlN7393UdI4F3+XG1xVnVV3Sad+MrpP2Kue1+7/jsShX/A8FmwdncxjumR3OkvE6yCSvfBKjEiq3Vg3AbuzeC39h9HyGCqcx+/Q9LJKU17UDUvm2JkqidbWTUsqwX1CdNUynhT0K+D29cYK5jA3+QSng6JKCXn5N20r/AvXhfUaF2SOgNFkL056kJnM+nZtwA2B6jph+2EpCD4r49P7IZZ7qcoBfxi15xBusjuhGie1HXmk2dTV3Un2vxoie4oQbL+RIef/BQ1QaKC/kOmPoKQPqdte6LGJMmmCGYdQ9cz+Z3JxYFYm5GL16287Zx5lWZT68/S1SwhKnihmMDa8vmpdFN9HoHRwv0lSczZgGSoo4JqU3SmGN0gzCz8Z6wpse/spMnfyF24u3V8rJO8tfxQTcJ6D5MuWzYOFmi2QC7dnI5acb/+biA9Gtagge5mWdZwfB4PhzPeBut2clWQGk+2hJTp6XRkfJNLNrG6I4OTtssVPGgHF5TREHf/9gmbpz6mgYoaculdb4scdXABJj/BEsGMTAWuknXO4yw9Mpx5dHnce8Fg/gfTWg3Tr9WoVbjVlO5Ru9zFq1Rsj8tSdU1L5g1YsiMUgKHaZzl4pWOUKsVi02mcUhN1OchJ1HAHpG1+E8yrPcZ40qb4kPgKWVxF57llJVMUZIZK3gTP9zwH4BArAwaky1zknzmUIdNTN7icIdB+C1xkCEZTwZ3xdHHDwwzRDo0OjpI+o/7IzwZ+zqPvvE6BKUyXHYGqnMeYUPjUyuW0oz4xOobu/ZQJGyMvtFZ1OyjFDt8BGRCPmNwgWZCI/HvwvuZdfDUBEwlVEZ1UhkQXpmCwJXugUsf+eIJDX6deqCrM0VFfCV/53uw4cii28WqkfZWGEsUoHoenIHy2eXMh0OWO4o6EUlfKWVyqzmWQ9dyWUFs0ijkgM1IAQnTYPgVYrzaLe0aJHZZs5k5pFBdQS5CXgqULTsHiYv/tcNUVpluHXXtK2PwEAm5VFCAZIfo1+4zCovNI6wqH9hdZbyhh5m/lCRyj1uAwdw0JzZ4gs2N7GklHHneuKbD3LOkwVz4is16T8pwutd3Zms/R00ehuuD7E87mklkmk+dm3Av8vlDQgEpZqMiwN8e81cIGyu6whVolhew7vaiheJx4Wxqqw25HRLPJj3cwY2DaUmsJWzf7T0ty6tP13h7wp2E2o2x2ML6WMXD9shOxvzYPgED2cVUyrTEdG+BJv3i6ogdnYkPO2/OgXo6ulfA6PZ3sAAQKAZkTfBMiyIhxrcxjHtpdwuetZVhddZbzmp0QoLqIRYBqkY1+7KBAFXp4cpuxuHEjnsn/fxWaSyhEFMvNK0KB0yalGhPc9aNZ8qzURAc4rI/rTkFWaUjVC4/HIDqMXqE2mybxbzkOQLtU6zEMjxmjm/gdA41MLJwXV4S7PLjZO4a7XUdNAX61yn8wwjWJpU2iSANQEmR7WIHxCGrjt752qEj7HfMMUACy/trGHf4kRO44CTviggHof3sodFA9cNr/ov+G5VvNXYKJjAjzmWm1x6KiV20uaEd84Jpf8zvxX8tuNw1pm911JyKipSFoQKJAGro3kDkk1iRSj/1Cc7nwQpIZoeIVN2182hecWwu14GgRT1CTu0szjjmFtK/wwij5pDZLnRUVKCs2HVfSZj5KEoUHLmPBKBDHiEI+2I2akONXdmfWDNezjzgHOxLawMP1AaRrAxisCqTj8PAisEsumXYGM1D2Sde8agO0OKnN1NM0NiO1SEd58D3tL5S9MPuzVeAoEbe2lxNTh10SFp63q42Ucxl7k0jHNVjikgYitJ8BiBrKgIxNIl3gkJhPooK5OGCUtlrkYOrhKSg+HJ3Eu5zLtNZykB65fPUT5Z+FVzu6G+OMBbiQhVg9m8XNU9qaB15p3N6yEzGKrQ0ikULWCmUUOaNEBMN8EGD4Fe2b5VIp46ZfRbvUNbRpleOpQGt/uL86tVHHzHVqHytareuo2ig/qEIXAdGTOjvtG+YfevF8lheXnnpTQ8UC6aUzH4qLEGcL1W/FhRDLCYyVoN0OqXuesBi0f+KBnMDNQLVzxFu1seTYQGrxGfclt11uZ0B1roDMYbB0z3BDR8ltekeB8+h2CTVqLasbM/NWE5ZAbS7n53iJPCzSLmNiIdcmRGd5QWiXe5zCBKJfWi1DNnNc9EgsI1RESWtQSFC6w67MozwezrAi/R+81RcvGP2fxcQpIr5iE5tdXoARis6HDY6SV7fgXNcqRoEy2fVfpFnD30qL72lLnOhOZuLAAAl7ljNkXFDXZbS8wbb/OFwRTppVfpNlaw63Y5rVSc5mtPwiw1C8WXfYkUhy3fg3Q9rVXJf0TZKPmGAej3hNqjrDYKJ9FJ7A9Ufisu/i/qGedV5De7gz/klmPEduP+0vptciGA8iVSjgP1j2xvCrOA0r/STxg9uyCTYLad/yM5RhErx586PDcZHPumh3WXz6a9s+Ry2Cgd3V/+Ax01SNIW/+wQsH9BWog/xu51yBY0f7YSACDdUXkLIPTp6wp4JG3JS0FdMoKBblGf4pvuDTAoJSEdxfCE7TLJm5Jx+AdcStg1D3XJdroJbFNRvrWXg/pFnIl0YWYvG9mmhMKliPMBej3bSJ4nPqDU54bp8uImfzUhbikZtZJGFwsI9kySkNXDlhnv602Uiibpf2wrBO/unSQrm+MmElQyWOY8eCcs51IMKeGFDrGh5dQ08JSheJr0XgoBT5e2YrQhdBpUSQb80SxNMM+G2t0AWc4AKnWcOaTw4DEDviJ/v9JNbpyyT8RTTsI5lb6XnTNeBybkhS7y+kf/ihGQtA9tt3i6y/4LR9ymnyAfH8sz/ZQUMoZuTqsRZ3mV77UV+PHiHHbNHL4/br3FJxEnFXVdZZ0IG7b3VTXYfswT52S/5e/Hwa9L8LYWh2XsKT5wFtM8MdOg6/kU3hqxni4HHxbP9hnkv2couQ2FAdQxM2Ui48k/6PLEIOTLQOYjBn3Olc+fYL/NtHa2tQki4sIOd4ilX6xh/ZN21VGUiebv/3K/gt6pCv2ND2OydNzlK+ASO90J0mfksWnVCk151TV/Ms5azBm50fK3grEy3BGJNy0jOKTrZrqXiJAu0DF7I2kapJTL6E7jIwxbu8J5UEmTlxRR8EJjbuTaItzubcbbggqfEhlTK9wm5zRww7Rd5RhHXjIZhCH+gULrZdZnIOpmDtO63FGkcbRv3LTQzsUn9wOs679gJCrJikJe5GrcCetC6Gb6cSVTuc4/hQpygWxg9um9bXI0/R9D4DYkL8Kifmae5eHeZCtQPp8iKPA+7Olje3/EfUb8jrT2jvOGuQix5J6NKOtvGyNoyDydrb6qmg/Z6xHz/D/MdE48YiEnuaUuupJAQieBhyL7xKBatzoct1YiIfslAyiQ0JWWd1pog+s0I0swWCG4ZFYsneiKbVd4GCk8ZQoKebdolMagL+4BS3TejTH3xXpXzQASd19UvOPR989BkwQp0fAGgX5YZ/zhZkDpa1GKPpao5enjGmBeEiaVUoStSnBlV1Llo7LBeotoo4oZTPlsJFB6YU2ibuiba7yT5qtMeIxb1/gGCI7kdbreNkYbdHL5f+koM4xqOHKfmmuDAThEbqJgZlzLwFtI7aBw4jKjuMVmPSD1+uON1N9lNt6uCLyY9aX1A9/woPx2H5s6C9cYmWBdZGPFdLVUL4nkuwAzqTm++uS33/pAdOHlk8RybBRefcuL3btmwjUl5n+kWBj819b4Y/W0OXA6n4BN+UDNHxOpE4zMvL8TVZWmVJuM1HjrSVgPKRcfdSXcemyQFBVjVUflApbGw2u28yYX2VxrkKaSWAWiUnwNMby8irK4tRjx58kkvtmalQhsmcougG6r3T/vDxy1K2K3IZhXRem2N9/DzWhdySo607GLWMD8om/bTWPOTrYSmQzAXd2XdWf/4xV7PMfVsaVokyoHyr7rnNKYXC0bgM+Eaw+Y3vTbdpq2sRf9X3WrSmFmqt+yi6uBHJMlURR8ZrUNcLMojuEgx9xT5OKbOnX6uFv94zQWyVWDM8le1bTc2kJ8/3Ui/sRGkpTMZtuHCNPnSGN08+heP5Wv/wt9Rz15fxBn4/C6e1wmgt6BIVhVBrGSH5EwHbwQVgusXcmSHX+ne8tkEncHt/QVh65XhoQEeBeJBfPlTO8Gs1GadPZck+xhxVL7LiQ+LJHr7MQUVuHmt06k07QBGdLfjPKbRxqasjt/HGRw9VCx7+6Q0fVpo71cqBa+kgH2W9zd1cHqyWgQmtxS6C/8fS7Zb3YmhzVag930tNsYa9bPzFTzIY8yeOeDDZi5O4L8EFLoQb09CPRSkNmYnDVuhOIJcLKbXs+ZEaIYf/L1RlXPqWvXLnaAlOgl/LAlUghrBZD8eaIsmIuajSD5y6O0cc4/LwCHNSjEi8DDpz0ZFHAcgEnaRTrebBl5yWosIpXwubShGplqJN49dxYA2TGwagADMa+PWcBNluam/8u/O7wmvPvjppfacqsuMNc74TeeL/FEGJJUws6f5t6BRYhxMBiZpujv1twnQbSC8DTPmnP5Mx/d+5bdS+jZiAd04fbLm80AtHWc/wEkwoDYtp8vGogsxbppJNYePWYcMWkGFcPT2sMnctQefn5jc0LLLX4+SRxHLECnrWuANZh/P7feLe2HKM86r9zxNZ1h0XoVkLgbUz4rwtYN6psWIQHE20hb5akIMwAIsIl37tk497NVExjkNyxNBUW8SlSV7tnHHmlj32D1Hfcma//pvyouLDwfblnUBV6p4lVFkhrpz4ZFk+URppftzQVjdEpTEwqioPWJvHUK+V+C3oKt/Yq0+dxErkElKKrKLC4vqS8J34AyoVCSnedhxzG8dsgdFHku6U+3AdXzKbyA4t1Hd9g+kj50O+1KD6z+bwLypKFYFdKSj5aFpHYEzhcEXJzoxgafQ/iiTRBj3iT0OB+v1nAGwLbXZabejFJ+RqL/4IjNFGanGV9QGV177+kHm5sHx+Fx5cVKX30wr3P3py8sVK74INreETutCUE5ZOgKgzL/mNP7OkaroSLJYnJeyago7NOrut48vTwqBTrwDVmfaEy/SHUBG4dwW69Z1WkusD7I4UYAMSR3ilOKNhge38AKEqACPlHJ4F98FTPquf03Er3AowmSTZfputDomufG7L93qOWlhBWCAz8vgjSs6e+xLVBX+FwYdt9Oh9ko4eYembtSZUOxA2u9kiZ6RFG8O6YyuEcVaxBObsYB3LzsFoNwLDDnHlLorEPgU61VDhuB6mdUSp3UZftdM1gxhi9bTn4sVmPo0TMT0mM9Y+xWE/79SWQ+cTo3PiGs6DBJ6cjghyuBQXAQFFzze57in4wD6rVnfxxRjOMFYb6KVzyzGMI5kKQOqsoDn09oyR8UsHDgqvA2KLmv9nJ1F7GLf1paG4wbAz2qWzv6yO535lk3K7QozRwggO/zF7AB9pSeObxwPhiyp8R/b0keUtl2hx9+W16G/BOpgDJBJ8sYjBfoluLUmwgqGKD4POFoTbARAcT8Khgn1OB57Jee6fiRh2g8BmA5QJutt2SyzXcxwxMHMqw7VPvrXrrVCLJdFweFdgJpRw9OjiOo+/+rr60crD4EEat4GFHpyR/oD6crJBtiaRT0CFcQ+4exXLVUfcv7d6gME6jMSa7JG152UxM19AVCEbUtKVXmYlWJiL2h2b+HvJNbvULgOQ1SQ7kPuScXBRyUd0H/BEZhs6zjCRbDjgyedtNU8hfwdm278rbFJ5jMylPrXD45zqvNAXQJ0jXN5B5GYMWaXyVJltDR6ghvuzfWJF5gi6GEo04pdRQGiW/kVw0iEHWVY73wuTPgEjCOklwY3KMr5TIwNewDIKWspgiBslV0Kwxtts2wqhmqNVWQoinUns59Bd6/lOAbh4hl333PVTMojsnNCbY9DndLWppfzuZ+R6giP2GuiBhgeORYRXQGGtD6oU91+x2th670OVgupIyQFUsRyvhRCQqZZUrLWkmTQzXnt0U+X3yCY0IFlFvBw8kBJj1eDxI3RHPmhvojI5pm/6ql0AewUpiG5drhvARbAohm64atjcYZZVoWbw3xC5dPcD6DveirpyEMH3dk5ABDGx1YWXhjC4Yr7R67lw2+27d2WTz31Mg2hVEOCJwaop4qivVkbrv+TihOp52SHgdxJEQKO+BasNXiFxtUf+Z5XTiloQt3gNNsXZruV+H+fvZFHCSha+GGsbRFieiSErRhHKtsyec5ydPCkctAzzGRyA3voLckJLIpWiB/lf5Sz7Qwtppn410MjCuOWc4bUCOlEl3A3s+uNptUStwJaTtT6T6tUBLhWZgdlO8QYcE6RI07BOorbfeewyW+7W0kzn6B0f4crt16AzZxZg2mxwoV08uSKbHgxQMKAE5DBeDZNZsJeIQG7yzf7efNv4N/hQPDc/e+tCoMXm316aECo90xzXWP5X/77843GisnLOUhUGEpty+kGrkwwr6x0Z3GRglrxs9zXqcWPE7qkHeGgTI4ahyyvDTvWfIN6hc/KZdRiovc2sEO++pJiIAOKAATr1ih0/Jlg0wWbze0c2qblL2sxMR2aVyJ8SxGBRNn/C/A85AMdbmiSYms6Gd+K9Arr/cDsNKQ2HElLAnwTAP4bsC/hl9IKFOag6W6+edw783PgXkCGyu0f7R4Y9GEdfkKGnuke2OwZyOrwdcwb92K/rBG5n5q7siRSWgGuAGq/wg70s/fs/ee+Z+0c6xfgxAm9CKg5RPgERuANCYaghBLyYuP2K3d0isTzCDXXXGEvKjMRaAAqaGLdaRzQTCMq7tjwP0dFcB16DUJm2kVxgfxxLI+N5ZANQh8Mju6bXxte/69Ny2lu2PLpFORAB5X4ArNw99WHzaSehwkrxslKG4DuVDmYzTIVgNAVc4umF/40RbNfQ3dhgymR1SdBcfX23/sz/2IYdxOTBA+0HwT4JotAshQT94TvCCPSs2pP2fVboDMLQu3KbZJAFz3+WRywg5ZYDNXlfsEfI5LTUfk9ST0Vjdor1PTLMa8Sv32aHigQkVMduYsxlGcAeAswDpI8eLjhEYWpeOuKCAT+4nTNtHrnn6Z4M+jmlQQZzYe4xM2J1i20kOQdEvHQzSHhdA9+TEM3YJyH/QBwpU9JTbTjhyBGiDOaTPneA7gnagJfW3zVwFtIRIqKg1w2L0xERXVKZvHy2D96UTIIbS55Ppwrd6+1inMQrPbMEN8C6Fm30+cEX9pYNLBzNjnqsgR+iB+BvFxrftjzP8oxveS47Cg1axvtIlBTjyvcF0BO1hNnurBQXNM+zs27Ku7Wa9P3LtWzlP/5lurNyNCzPLSOLZpnR8qYtFhScpx9S/MuFl/TySJ1AsO333Iy/UZJx/OmXSQeOcDOIugcktSIMT2UVrEHY69F9NAU9d4vjlTR2cJZZ0zZEwsJQ9vpWySw6Upc4cqTmiElMOAKwcI0hfLTFX8ogfKglhBjD8sfUo5emZYifjFu6x9LJwFtCe4PC1odaGWEeyYDG1FLUM+qgBs7vUaHlZr/TpbR7fapYg6VMC9LhbkZ2tPYvZQv4ziD7T4l8R9p8IrqyrgFxhumNwoxcFNX5E+W/QhbtX3gIn28I+SVcyxqz7P6oTTkCOSoe0o6o53NObKNW4V0sa3SBnB+hRkK7TIaytouMqlxzH8K2mMgl3kfdb2mKzHz+U2ufspl5k0SSXKiVHFJyrChS5V8P1BY6VeQYQVuOhtpN6T/xDyQrb9cVrYM1Wk/atKlc+T+S7MQ5amneQ/b8nYkRfe0VDgOdDNd9sA7z45riDvUfoJvOyRpO/Hst0gL9vhH3h8+sI0TryMZf1WYI0YWUfZ+o9hM5+OEZJF8xbhgLT0YYpDE3vXxJukvL/LcWKqosCXqOmhDnv8zi7mcaUKHrMwicmGkbN3XPE6OPTc05JNyNe8rC0nRwPBlP2IyfGOyJPfFR0aEsdZpK4jwG2DASwycD5A0iucpBnC/0XMrAoavSJAHUgUMZyBndKA9IA27v6SKPKk8hs7BuhlSJhE6r5Dlv/FBOBFwxbGIblHYXFqK5T78P+UVrZ/PlZWhGmvrmzcT/cciz6R0k9CGqnTCEWYflkmtWrTLOVecVdbsAXXACNtst0e43qTyGmSD2nuf1QJz04h+n7zVJNh6gqRbr+6dq4/XLmNbtZmr7UAQl4mqQ7oG2HtfUBxbvYG+8NGHmFOO7c4GLYAZPQ+HAnoU2l0NqRjyfX+8sX7mes1PPC1Vu8TYBtx/kAjgoI8rV4oAeOPqwKh/xOxh3CADWvn8OXSEJZyBqAAiGo5C541z1YeKjJt/Wl5ZixiMIURSv5wVYi8O/+m3pFSB9kEcnFyu+7ZCaVCBr3m71wwoSonVTNEWCT6r12/5jedGXOmDfML02AbOo69tsT91jRTtKZhNC0EZhiHOR8mBfhAxPiNHdk/1tXSrKrsHRX3SWzUC/9g92FDX3HRLCV6815sVBwioTsnSCbh7pYYX9kJ4y/oYtCVAWHFJi3aqENTI65zeIKE3KlNjxqV1XI0Srsd/AtKzfl8thohxa5HJJVeJspcFBepItvZIGH7wbIYmZB47C5cR7rOFlyd+bj/pxlz4j6NvQaUu+YRBJMWxT3thUATnjIyqhQsnSypQpqJcoBxAy18nCHgxpB72i6aEhkk95wtBufuxuv2lbM3ZsC2P92qJt/ow6eAm8YQ/BffbK5FOi78QxLZ5mQfPss7nD6uLvri44CxVhai3RKYtLrOt01gvK8F9Ko5u/3OIa2rap361GV6G6eUBstN3otiPntuoKeoVqRvLrE0i+pt498sH5X+oh3HE23e2Avw9nYoFFcV8YDO8CSTt2nIECyta/yfkI5fzrAvUa13i65SA3Dn1TzD4Rb8lXb7NBBF7Rf4qchHGHNOz6R82CspbYpOOZfQqejF4SJnhIlgRfeaIyXqOlihLiultXQJ0uqbRIs6bTvTIvEzG1yMlst0MoWuNAy0x7+JC5mm1JZLhfD9cHqHE5N6qD1SX1RCH/jCff3POJdUZxM3GMfeNCSDxYrCpddNeCqMEDAfpvjBq0uK6DcxVaaIe9ReHzhK0eDpKIav2yg4ns3kUl2uHHP4pUaweSGIA3JDR7R9fwTP05OzS6hXIoVQnK8UPaT7TvUNAWv0JyUf/PHYhsNgsxbSBz5eZ9TT2o5uqYJ5KFNw5E/JYN8GvZUoWhfwojtxepqBLgCAuuFpJ/7sJMlbzqePPpRJKcz4sX2mWU7LsJ0g7TEzTSYvJVcpFrJ/mul/BD7PmE7yAOgvm92FrSHbtf6cweNGOzVr8RKB+94h0CYVLPnuO8xWhFePKDAX7G5DctpQspmljo9ACPBC6ceil64ODIz8ia09VnlYoScJZyIP6cxjh+JYPs7ZTTuuuy+PMTkXwAjKqPxw4x3sSCv0JLUI0DlpomE+/cVBSm7otB9cLa/kuoVc2JmfM2HXzJ9BsPwCODnevJh3sKjMGMRYJnfIRXm/k7L6sOMGeuD/58UL9tCTudbOU21MpCjMHhth/3o0CjWmSeDf83cYP5Oz0/XSVsubjbklox1DzMJUn/A7dTq5HSXUNXJmQvqwtYXDgU0YgGmUowx3PLYpxWc/rV4En9BZDi8s+ST8b5Xt8EkFeJU+0eYdAif/o6zXYKiFFYQLow4ZtNJNiDkRHjjyAVz0BmN/N+5nvTYK+0mIT55XhYklhbritLRgzQYmPMp3khDJpFbotLOqoXZZR6PEVuMvLUKQpJfmX+G5HPqH03c4zcFbZz/pdXNTBG0za1XptLwJM5qvP8OXwuvM/Q8+yvfCoKB6/rlGWYTq7GuTDoF0a1ZIVAGjB0rj1s28+62PG1GzwAUzFUWltewASQACWyCSedRoskogBkABP9G/ueEEXrIEH7PmH2+QCoBPfwKAwTckR3RvGyhEkgSOxtEPjlJrq+GrInLPMKLCx33gLU/Yk1EXa570WvGDIhcWpx+q8TyywSm1/hP6clRUyjm9aRYawwwU3SLyAr2TECl8RZw6LLxoyN86bjr9tku59u8UAIWUcXaaLvAH8la6/kcQQ9/0Drxz+IovGLipWyGfwoLuwVt5XBnJl89l2eBkr0rSLMtjb4n+pstKInhjHUqiow/Ht3z4kWqXsvp3JZOTJ/vyYxLg6/t86tkLEdTG94pmnot20zOtIlQjKPaIUyybezhTWB0KbUBDvhqXDv7TErXUfNB9f7t0kSCFhGA+hpiTPTGCc6jnZPG1jmZPA8Z7mLeypwi1T+pxsoVOCUlutP7RLan2Z0rfBOC+otI96cMvPh9cKVR0KNOITKIAsxIBn5RUIUD/PpiuTf8C4foeXIq+WBAyMVXX00170HSxf2fh6nT7zd8ywsjQe6a6Y9I5Dvh+ZpaIn+D/6Gp4ciIcMINQL7Q04CxRJCHveAxvelwChffSAOKDB7JIUzuHrgP69OMEquE9KyRU6G/tXM3sc4z3Pj8GbM/N2De5sjwnLWqyQn8CuQphJIvVnx4MJWolXNFGEDNYy4IRu1lqGeJK0fQqBSEd3V7eoXylprCekePvFcgdhDscrYzzXCb5l1acbO8EtoI1B7uE4CMp802fgYL0rrdtRbvEELoLxE2RfAhnZZ4acGEe2xVf00t2Gqr/J7B7ruR3Hw4bQvlbIkLNtyLY3unhOheJg4loCQKAveNS4rictwOovmu9DK4ml6XE1m7rQ+Vwo3wfDP2Ywc36I+mFhFTZceIs/zUUWz1UcOSJBv/L0U/NzsLiZ32jPjSWSTYd7AXOltXcR5r4317dN3hfT5BLAdYvorwuKQRi5j332fxPffXQYLEUOeAlEoGThspk9fyUc/7+1AYIH+osET0gaJdz71PkgIw4xFQIxrtyfMRh7kUubqfrrIkgMIKnZynJ0hMJSoyqTMB5V6u39mapG7ButUais9cTyGbLEXtd135f2FDswjKylhdebiVYNEHvGEa0RO6uTURHUKD3JZRqUoGiyoCh533CdYBs/MAjCYWidPjZ1Vg0YDYasggF9KMnutXoo72Wmf6MLLqLOC1kv/Y4mOV/sEKFbl+7XV20bBSV0V8atyeVxaWdGw/c95AfM95PUH0mcKYAx3NJUv6HDHDgGFiR1INLVNuKwWWXzJEsy0Ctn/6PQPugYRC2FPpE3I2Np5NniSCCIOk7l/mJiShSnTg8HlMlH/SR+72zP5oEGxVw1pL/FszWu4K7vYSuBnAcRVIqZJ3+OgfYeT7tVioeCZ05UipkiBrjtvQnEMIHCQmWnO7NzS4x0+f0hD7rtYwic5zmeYnaIOsxHNYIDuD59Cjh+sA7s/ntW5Rp8lGd8zB4H7GHs+YLf5nKYyXiBraQS4M9hOUOJRt1qyyUtfA3HI7iL0zMnomQbZLffnIwc+Oq9T38F20jI3VBp4OvOpjdz2PfaZXliqJz45jOKqZzFkJTSqtMclFgHXajKFNKngkweSyN9/n8/oUNzW0mQXivOpsKeegKQM0t/qUEdb+IbXe/wlx4jXO/OXb/U8RJS3ZyWRm2Yel5NcBiPHIDHhnICn0tbugufQ7tEY64wtHCGAr85DJqsGdRvApiMoJtvyWXSc3S44cFUXg0QQHT8MbYzuTns/5LQXg+kL/1ZLiJWwvxDEAvjckH+ZM0OndJWzFugQEe18fcdtyc3chbNDxLocSeNR0Kbw4g+RXwVqvGmASztyI5fudFzA5RCinH6tWxwLitG7zpK+9kE1Mr0v9JCvB0Nuxvv6iDeks7Z8n4AQaAFJGfhSHga0cTskLRNKHdX8UpN/woj7XMn5VWHcUU+DzYKe3dpxyqm1sC94Rxi0r3ZvFXKl0q+OiAWf8Lwnjui/llY5C0+PYDKp+OrGW3zSS7YWgaF7pUn8mF0npnHkXPIUW820OT9HpzuJA/Nm3nH2O2pvMyvtXrNs0B4+LsDmGRLMGq568V1zyLkGkxg5uVpJ+nzCxL2W3XJgdw21x8kUaXd3jpueffb6SZmT7zAAA8BpMgXMhqBGLCFW8KYmX2BREYGCfuzxPITb2x/4WboRnuRKEsHN5jhBTX/K4dgl0E1MFntH+3Vr99NJ2mx6C6bfXVkrcLF65f9Fpxqu3DRhmwnRbc7jUeowvSTXiw0Er0RYinswbjNlqEsCze4Fi+hpSUOzsEJQABziAd7V/qQWCg7RwVBtSAjaYN4R53mXgpabOB/mL7AwC/CVNrn2gVXhr6XPLtewPPQ2tYkjB7yhXgz0zZhE5aF+3gsgkdCA7wCEaBdubSHrplACGdr78oIFTJKCjOgFY8GVRZHXv7hH6MNIW227UWW9cGthoJ3ol1uECtSQ2cde4BkEENpX39RcdRvkBBykEJ8PB7DAtGw9AaMUKIP8TmPPpY0vqNsFwaVs1+iHpqLbXoiHmqM/4Tz/S3irnEdJmiAYvJCNMId+BKdYOTBWZd0PuxRVHBNlRWo5c01ETne/ZkNG3aNCPAIF801vj/SWrlHTVXDQTihk3kxXRhJGUrSzVwnEZeHZRz9y3nNkykYLdYtsCDxbu3GCfnsjWrnr++7GUf/OvP55C8VX984qotGeJV+cPCD0GDxCuMOOpzVBiN5GvE+y1BhMqy7DPcbl/50p3bHOio6Aw2HDLDJeQc602k0UICbBWrTuSGMz2CBQsPdBxOa21h6KXlpm1aHP3ex0oc/X2lHayShmPoxC4y8eu6HEtgqn3p5ziyRk3HgAmq53uDR6/ltHie/HbaeYoz+5ZLk0isT9ufjG1t6FEmqGeghCYOxUCkcyxEV4C0HKUU5IjRb8WqSGuIrE+6C4SgysUy8vZkfK7fb4g2CbzEQT+0XatoYKyHz6DjhqtsTTAiW53XRuooDBrRKqajtEeccdTMeQpmlXYcaY6FGSf9tb+cg+AAILmz5bEfExZ2Fy5chahOEJSCR+BGJGHkFZTu0gom/wzW+H/p/Up4iiVLvNxw0FpKUg8wuWv33dK+CwU7PT/5S5JyXP7iTRhFETvB8wTohgH82yirCDcVEYIUrK8BkLiQewZBFMW9s7P6q0P7kgnNxWsve/xNxrJqd4wWfB6jrGUSG6ClMTmYuqIAoGOlCpTwkCL8ePGfpawNsV10MfOrnr5GeYs+H0hGrPTjIFVbEuSAWnSWpHQk1tQjXTQxTqQ2zLKYoP2ksAlEiFadXxjpRMncI8PdoXvRYNYnYAeNvx8TqIFwFsQcQBYak1MavqD1IwCXO1PudJe5Q0pLuV7AHbJAD2M/i7yRQBOJlVD82hjeXFclKPdpp3YMp6f/LLang5zFC+dbYP9SMsTgnQgtKylBe0oZ7GLaoCkUkjB6J8pRFsRf/Er4iKWkwBYk+zBSA+I1NyTCGbf0T2RNJU1qRP6Pe8aS/AXhZTR7/c8svkDga01cM3fdnOxw3vv+khrjzvgKIuCJemlILgiIy0g9s6WsRYajmXEQ1dVm2d5f1hmJ5AbSfF+QipSSBaCOoSx/NEaNf+yUyWHI13hKgiz80hDnmU8hlfEEpsEu16be86YXIWZiXtsJ1HmuNccgSRHnxAWlu2RfyOvNTTHhraGaRDjd8ocCMgGg9NwsGyS3EtJvfVKG95lMmyUNb67xt/DRquzoieQabpkw83FumI0IWGRdRzG9m0x/ja0fq/1m/ulZwpoKNZ3LJ9FD4kScZ+h8HdrubtWWC4hpGn9Wffbh726Si+Sf/+YGnS56tEjoCEOWB20ZtYqh92dWJsd/xkec0Xh8prqIHLBexe/O09A42AMzYMURnR2339aReB3v7S6R1HF6imcEEh0dLouSxcgVhO5sF9PcJe05Typwn/CAuOpaVoMTaLpYx0KjQc51QGq35S8mmG9eurM6/hYgWlcFQjRcF7x2hjA7Qb3Fza/syEGwplV7blteWaRe6YqPsn+iZ7I3J/YNqVoqZJyvfahIyX85CKEKIuNDIfJ/wCsngHDmq/sqt8XGUMm9Ssm6DM09DwyTsmu7IEFtSHQKDIX4d5lGVt1qcQKC5IvUTX+mmaX86JMHsBgAkgQ8roVvJ5qf4CSThWmSn6anWkJlHBLIINU+8i5RqU8NCl21WlkfJBfA7yKpQDCzJoS7V04+yJRmb0DJJXj2ITFABr5FPRgQhsvZSfhWdUyCYwwRgPMX40k0tErnyMM4ynk9DlZLMVG4SlDaUIN8cCWS7k/6mlU2HOmiofzueTzf9PPg5NkbS8NTjPs3nxSR5+otSIGzLEQA1+i8JUQgBNZ1phoUkM6SQjXKya/1RdPdwQ6c57c3wtBtotnzAFragAA/+Qh+T72if7XfKPkYEZjEmcoajRE7918DbCmut9sQ5lgAJrnF5jOR0zkz+h5HJMO3JM6AHLazwRdiiOR1IYeFx+Qn8Dv4vq4CUWiBPgKGFrEoCar1tHKcrAs8no84RBvrF1S6nuyRschN6LMSnl13Z9dmtThHIYBTUUcBppTbzpH52cU290Y1Bot6U69XuimgUmPNI8zwcXNJC3Xtsfv5WKIuqmCDwbDi+pVMXtCRacvVqL2hSML5OVJFFiagmRYO+OzTcNTPubsL4/zfYHRKubV2PYVhDegvlRtvWhpCK5Bu3GsDPj2VwCBiC+TgU2c+npJ6jSGyoBN1Sa2nniFc4HXT8wM1dO30CcG7XOUiMLjmesENdUV2qxfG9KBGxi9XhkvX7Ei643gYNGwvpLMtnSG2F2M1s9kuNDHwLGs8AorL9Rnk1vye8oBZtZMzMQ9kqrHujL0owTJ4Hq27xdebcrzrV1CM5Mpl1HyezZ3QFYEQ51TDylWi6Mpssdh/Y3ZNkJ2h4UxqlWfQiOQjSk4M9X+jA7OvmauvgiTLRimoLc/KMVe7qfRZfxw2J/AsoXGc/zOIh8cdCr1u4+vRfaKOftSaDkSt6SKPqmOp9fB/r9+hiw/FK09uqMWeBYuPACF22infHHYR6LqbKeCoM1l03XJZGPgZkIhHU9+bRzsWVJTt8ROxGub2vdx8Fuq6AsLDriTCynY4V9ogSwZX/kfrbCYwEfyqbU7YARsXf8uMPUNdQRJUePAoPD9EudGrue7d5s2BPPjAALTRLQXXA4VR1+m8RHf2MKtjUac9T/FZA0jNn21iqW08KaVW7gFJQQX3pFwGiJ7oeKeuU/nYQqV5JbtWiRR/kUXf56YzldG2T/Imf/mexiMAb//PGnTHhuYtsb2iaHqM2DW6oGhhUB5JwGQFdHcSzhIefzvXTL7nH0A7ZoI9VjOfoa6vKcdyrGxkVQ889rrUKe40+5NSJxdCOk1Tf+DTLoap3+YB+uxQev6ymp+ngSlrVRD3hUskDJBdllXthk7QafNxjZSvFYTQ4Ab78Z6V8AHQb42TUQomyjAmv+mUAFoz+pvP1V4Ia8y8Cu7Yu5xgOgxP1ufQbblzU/DazQOOPhpSBRW8gRIT6LbnjtuQaPqv3TMra2TP3/nJJgmi8RUTcjHGICvimZv7R3gNGHGxxwdqK/2jlJxCrzJMBDkbAgusl6JW4KnAZaSMTQYPSzEcWyuEnh+mBCH84Bh2pHJM6yx1RE310Ib8g6BfeG4DuS08w6ZFydWtOogs3GPcbsTVpulxcZhCPaP7MuOrGO3lb6wo2sPgzPvLD5FKUGIT8VfWr+ocExcFzvXlwpjk2sI4LtwJXsoXcUqN4ZkK0Oe+hTHDjuBYedIN2COODDHLPtZAjgFBsqkYvJOhkkKqK7gNFN3ENWt3OI3Yy4+3mDB/iYulYjX8/mvBjhvpKPCKJMwF0amuYrhMP68BhWnLJMMmzjqHlritrJevp6OWfmCceaPkokXec6kNGOJrPx1OKORQ27QQYJi9MtUDZt3B5n2mujWGQDROJnAFPgpn0fjIayaGoAkOtu9HH73TQawdoMfTEQ8wNms5eBNjtxmwcndS7PpqYEkdMTTkC6L4k0wZ7cthHg9M+SfWqqaoO5mhPTQW2xBFS4FBkV4kRn+N/hxnLAF7/51KNlL/OSTPy+c2HLQte7EG4h4ubMeTN8nY+GymrTCAe/oB20FLSr9TJV6CaBP095sKVPwExzsp4nHf7WnyxouLtuOSLDtgG3NbkACrDcr57InFfrCp/LytdGpoxjJ5TpT9+3I+gf0l4c8NiqF1ajsWJN06doQZEVoTmyuhAb/fizTH9hqpocEjEP80/Aa8Tv+lDuZfE042eCKHjHl6S39rkdO/tENFBhFG9IK4Ld/dQ7ue1E4kD4cX+AZ6mEFGIl4H+tVqakAnL/ZpbWzo863wnYtXNruDi4i6IzCr2lL63zTlAWohwnjjEIA0EpP3aS1NAeeSNjHbdgPe18HM64VYZuyX2k1l/0BuLZVKRpkZUDpJnrgMQ9N8W7v+c3/8lnPrzxD9ezwBo0WZzRbhEFWOQw51PrMXdLKvCmhyhGnhL5Pb2+/bi+FH98c1BEOiK25bTxtglTZ2WkOt6RDKv2osdpy89VrYZkOE5enF550E6JoJQrJSBOEf70Mpu7Yx/jPTxAPyKn3yIgFDFmvvvrm/baFIfzEWZNX3sjCdf0T9XPq/FQOACIlnI+ELEuBQl2QTLlVzgaOyGAOQGi2Aa2pc9KckoJ0RW9Fxpf4ltperHOgRvlOqXrsPoeDGfA1ho0Mj/H5RtxSnj20bA1xbJpz+nwy1lPEFVaNLCfVcF25psAK+4tpuf/QTD1Z0KOksiqLWTeygMudWy3/GDZ0sT66ZiFtvICmUfUSMDjLF19kFz1kl9RtUURshBJ9Duo6Ks6N5Trbm24Fi+TWINUApBAlMyIFXHZ1C+y3iaNAqP6UntUTZDYGD+4VKcyyb5oZ0/03KryXjK4urd0MNiaTi1KUtdEXcwOlNxw9e1bMV2YMF/2ArBTvvuu5C0rBvl++eBpZpfwyvAhdQ0OHe1FOB6sQZMVEJ/o4bBJ5jcvZLuHnB0u9Bl3AARSg5Kv0KNLvE8X3Hg26QZRzkcpUPpUSsh6Um7p3GZJiQat9/6sbcmpz8TeyjheC87Gm/2wJH3xwA0/Z0duUgXNlptF6KVIc0kqIgh6PGN+hHrYdtKS5zteRN+wv2t4awUwEtM/+rzSHEHlfhSycn9x2ja6CjkaUw8kqMpSCJuLJbabtcCjWYp8VQ+6m1vl1uW6Mk5sAy0lY7Q5oSmKyvLHxkFiKXb8PDtSaQphXBMGYzBaTOF1cizAXmuSiNjCNsu0ncdsOe5n7SOpOF6OB2je8ADFWGd8C1VaKeBn4b8iL6ZG4PHg8m3Nfsn/e3qv26X3Xg82LEVfl/gxf78meTr5S5WftppBttYxu+M5ZtNDfP3QaY8qt72EAGX+KmYde8b7HX9D1knY6iyRGvY+72LaJcrobZqVxk6NlqY8kOGTzV9w4ChUCruXFZgc/8nY+GXWV7MlJzE1YVZJhXUbs7E0MpKQxfu9Aiw19hnlSEH+L2LGHNJbd/FvWqA/UxIYKHTkcZkuwpH507n+uGVmTmPvyX+qsWezbeIKwg+qa+pK5+PJX5726JoGaVGOT04EaIkPo6MIdU4SAh2ffmK3hYMp8vN55OlM1gpDWTXOTk+zxYHUu0+Ww/dcc/WCMIv/GN0ZDD1BC0hpGcq2C/IfMvx+tcLIyZhlUy56Bpb6THqvIf3z30RO9dekRjZZ6kaUu+xr1kLc0iXb+DJypW25B4OdnaT3mPx4IEWIeGfZtL7xiyD0Be7BrXi7L/94geBdSGFGaHtRObaUMfXjV3CCgO+IXs3EQvvdTRBrmlFyBjZaSmjj263O0fESmbOWgiUGzBXGItPQZwocagW0actZc282zAwYHXrYSY4+pCkhwM3pUSB4P/w4Ee0BTAeJeybS1o7BHEPSLmVZXgovkzwNwqMSYBDsV5FSc1YPPkJ4u1C6IuDr7MbeHq4QDnkA1vNkcsZSkcxtdVXo3D6SBCtqSATNanTwK1f4HZS8F95biDBEBIEhLiYEdxtFU+KespVN2p04jD+WZjZnVO3SCJ3yzxFGc6g/Pq0aO//DvNEmRgdnDuuk1dUNrKPFAVEWHlX+WG/VerQy24bParoe/P7cRXz2ZMKPEHSIWccTEcO1NdATmgJ8xqKYfZWKriVJNICyV1YQNP4TgfpNQb6+F57reBHjFrHxL/XloYxKr2K/a848VZEBvkpTtsUgZZWBpATgHcMgHk17TzlNmGjEANGMbe199fzjw7Gcy8xXBGkuS3PYGTs9EMNphmh3pLoV4Z61h2DoZH3xrhwHwKEopA+vPldNdIANEMDKgn7hapIK0bfqGa8lK0/dAMEqZ7S7WPBVIU4ZVUoXNH39aSPiUJHZIiN4ljjOM072v2YzJeQOTqjXTgJp+IZ67dYrm5RLJqhwhKTjGZMY3oMNpbTKUqALKgIhLjB5pcmDJovbmlb63vIjteZ0DEA5n9pBm4DeLVWfYz7I1HaS2ks2gWsvYeWuHz/cRoJdi4sr76nkd6X4GrB9/5ddfAcaS455uwsbxBB7RR05azYclyNB4mZq22o1jlfLXMspeCGQ+slRcCZUl8thxbWtiAY97OSiFa/yx41sHJx0kbxfO8OsK38yR8J2hpJvQ+YfLk4JlgwWI9nUGjotf6u9OpDbfg6rSJ9wFKEzALCRP5TVT/YbSburns+d/mIdac3Dy7rnotPkTBBPATfMdGFehNUOj/XYi60V8JvdHqnAUI/NBSk6Y8gYRmSDSCmNd7Ryl9JZLdoBjYVn/7kA239M1DGAJzKIMVxk+A1PdEYbJ6zrbWPxzM8ImZHSiNAcUi79H6apvIfm9UFTXzEZMQiEjn9oEIdBfd0MJhQ13DJDJDtvpSvjZs0tHzZtIDWNLKhBh5Jna+BSDJ+abV0cbRkNOKmT8fPnMW6cZcyU2SlYtjwn+5OsQuMPy1+40RTqF0owcMZuoqqQWhgiqOS4VHLKgMFkeffOYnryS/gI9ucvFOYm9/j7bRAlhzC017jxwbqhZemod++bOSUhlC868ukCFIeK+L/r20UxkSOfqq7gxn4No1EWwivKgg5qm1sYuiOUikBdXE5ulmA4YGW38LUhDn/DHEOvGZ74IcbH3kwCpBxTriqoYlJn177zZNyJOcHnpldL7xfmshVDbBR64nQuRyNWb+GMJx9x2yDL38WKBIPapUqecLPgAL4N89JsIbMxd6mReNT4zyNmp+wrE7atWzuu2jSgE92dof6XzzEUy6PCc4K/XJalYyxFYo5fKLQThfh18enJzJkZOmcSaiPM3zjjnnUjSkRBq6gxnJDxR7n7cEf6ti/jdX7CdpolAEZc4E/wmSqt5EVI8xi/HHy898c8SgfgAcwKhDMF+4TDWAcqNdhy0luBxCHVOjzghIlFeXDISmZe4/G9qqEWDf98XcClIeiWDntkwbxlzt1gm8AYh8U7SAHUVGJE1AFI1na0m2p9UmZ6Xa2T6EEJhhmzf6QbJ+HCI7tZamRKBAv6BZY8yO1AVTkP3sdZLi05ndNVNEKPf/1DMLYgLsC1iRuGXAUSAfi+6SROz1eDOvBwNbHDsI0c0gHvII8gQRBu4u4M+f1JXmNAh+++zz7PBMMhZencVMu7EmRjcaI8YegFQJDKqPe/aaluYUwPySA8FXsqeWyL6iuT92lP9pa/vXH4TKyiWnZ9opTArLLNfx/GzBcfHhxD18BQwGkLbHOp5zOUL9aZ4pg34IDyKPxtRGsLviZmJebJeamn8xQ4+6Lx9bW2q8hHUbBHiMYlz8MrWF8/utoBQFa+X7vDlRy4EkFOwpurepYFtwwAX7N/cx6ivGCj1Vji9+VxL0T8xsWLC/VpJNGF62PARzilVz7AzoSygF4JhMPc3hpDMxqzYIAkjycO4eS8aTw4zHMXZU36/tTW4UWWBFzzaiZTiwLU7pYLy0a/YsEOapRvZcgyfxGvE8KbqZ6zgAPNq9M7lrdZRlgPDKTBrFtGyh/SrxdA+RX9Iv/AJmTwum+O1jTKlo7IP8SEzRBqqQwsmsp2A1oVqQb/A9xBBfrvF3wbg3KyooJsQJXe+YhjcQ9WBUbqRY4RmZocpadcIEU7gn1UZq+V8olu14/Es4Li1dkkeFgvccnlzJUqei7OmblW+Eaav8l1mBxGoD3X+37EpQ7PMHVWBZ4WNQS4cbikJ3lufLVrcvVHcXnW1YpGoWHkNuSADPzM5UTcaWTr8oqXgdwBkWmp7Dq7z2tVEeE1DyeyoeCZoAVuQmKSCj6R+kHSIGLZJo7qMy9CcdRhyXfs24tnbYzUoWnz00m47ylaEYv1uw0sSVG1chLtb+M6Bqy8VBVOHrEtpwd2JDk7w4z3jOROxjU3kZNCtdCviBFUNlIr0Vijymck3jCR+j0WwH9xa1I//kPEoEN9+5t7oeMXBpvyMydkfUtyBn0t4o5Mq2a3tO/oXnphgYbI5S2wW889LyJwBsac0aq/hjh2wUDcuHgeTnEYT164NvKh3X57lWUL2C61vnd2KKduMhv2bqhE9k8fbZMacCqX1nQo2JfHVkGCPgJZfl8gVJwigm5GsMkMSsFIMzJAYdf+ZTPz4o2rb8QpbzT2GJ+ybMdxBsxeUxVWLomU9+1xxBVIfl1Kb8AWESaGbKFIhlKtiOWrP1ATu4L+hgZ0WfkLpouEBtQISO31Yv60V+T1FJdEDTBRr1hOyhKqocDn4BFQa7Ci7hScmbfFSkYZPognFfuQHF5nx6wGhWxqU7JfZjtBYzABlgxHUbsOeLP+mPacDWrjgMbCDI3ej8Y2E6QMNc2yIokrbs1zIArqg8CTFwtmWiOFD11Hnh4+Y1W6NLKQW2gJhYJFJtOXwlV5r0wagICVuS9plG06/Q4VZoM8uuCwAU90VcmG+jnvPPAOuia0/uC9jqdbE9GrnjcuCrnYNjrW+YQbYGHe4AjpmH+fnPGFplJNpqRedxYPxgldW0BU9TZoqlQhd/XDLqU7PmCXFoYmGj98SinZH8IZXbxnVNbHy9IyFT8VaKd4XMEAJ3Fjsh9My1DLYki4ksElbpnpGiJcIE9QyPifFaEnPe/uJaAbzzoM4FCJjXfNL/1+jdri3PpMOTPmi8Hu3XPJmzbtLYJKykFgBZynm6TU9ZaZaAImIT6QZwWgpg8IT+cOsHBNaC5m7Ofnns7Q/9WkJ91nGfHiH7fD2BwMk1P6U9rR0rhX88JGpygbhr3gz5dL++adAY2fUrRS1jK0ZpFaT8CDSIoh6vfq+SMdTAuKjQB2d9iKr96csHEgUnIS8UcfQVCBaguUxYX6QflJfGq4OWcqoTNaOlkEkdABiqp3g80ytD4Ye0oVfKeMFmn40q0r9tlc3XrFMwo+pT6oberuVGjRy7t6kJJEQTrKJ/P0yFvjFhz2IFkAAtvUA6sXqiFaUAEpWDgHwHudxt3sZYqCHNDrVmQD3P26qZqnxkliXhvhOArDbvWhF9NnlzJjyhvcffA2mkILxTMGqgzcUj+7bFEnGbNn+1r/klJheC+Et5mPE1WRZ6NwXr6tl1pjZH4I8WaccLO9mkjDGN9YO1r5/6mDK4kf7/EhUzYkSpU3AFf/yI+L33VbdQ9Dz4nLf4fqjGuEFCvGxGZ9ryHO6tVnjqDbSaAxHZe5wGOE8nTFKkEcEJd7TE5c6HUKlO0v1qFN6ofQpx72gD2QDHGSi/s0TnQY9ZOY0BHq0tK+WhsGr4Qq4hGHCM6RSfZyZ/ZKi9nJJyzl2no5rYMqy94pKQIERFEeYRS+9lzbqhPniDwt7Z6JsysywHT1594mciJbb42ssRGM8Wboiebq7g564fBaLK/f4tTAhgGlDqgVhLc7ie0GbGvpC/gSye7NvmItv5frxMbx0sjBsl2oI+cYnKjQjyNfCtykz8ErmHZG2IGpn7HZzeSdKxcgN0qOMFsx/ImAJdJfuKjBJJ89oLxY8FdaK8miDKAs/xRGtfNtPNH4LtaLwqtbeleHMryV4arjRHa6jIuZtKJrNekOcf+82L+EgBStlDedVYWmta2udBq5R0sA6aDDTNb3BXVKE8tJn7ofX2FTXqMmolvh81r9MEL924B0Os6BkU7HzzFdLf2reyN58hGtjjpG8sfwO+KAryG4eDk8C53FRXsyiNArthHyO9cSv2qlzvoNySGXUZTkiXYK/vyGNZouZTnUlofckWA57WdSKmqC76n+X7dWMxR2Ef78pnLznbxgMCih/ph6Pf61LIGjBYPCmXtLBiCovWmpVqqCoGswEHi/9MzDgjsBXz98n2PCvhunfsKgEgGToCKSSoUx52tAI8NE9hY5ff6HKbcy0vX3jr8fpPu7XS8Mo0AmyAuk2s4gf7OJA7OvEUSv6sSHGoy5dKrgSjQ/Cfk/esAT6bFWeOjWzoDHR2bK+2yDXlbRpBVV3t1tma9kvD3KyTFP6NKJm7eISuazAGixsuVz33MUOUmIPKzGvxiOULMcrmxj5kSUUoLJ4hKH1W6KGdRc0IaiKRMO4+IvD+jp+EKsZOqrrCNL1mn/NXg341VhzmjhqVdWynj8kJ6ZeaCViDqMiUcwmhSZY4QpFT+4C6VJZXDmOxwDNQOKSQUnZFfkhnuKXkCk3tFMVFuqF9R2qKZVR2QN4tENUPRT9ZUmS+5KVs70qZ7mHk55s8qANK/jPUlz6WGpiLIEOH+4bkMCXl+m7QKROfFvLHlT8wLdY/f7y/ldEMsRpPrGEwFM1oYlCCGdN+PayLgjLxU18/KWINYDTzz2C7JXmTgM4dNDNUKLanlbvkQzyjYwHiNwbDlYJIT0r6XIStw7N+9ciw8QB6fGPcmSl7eDJXU0gqiLRIsatGI4VyYWFZxC306IG0A54Uzy4PkXbFFybupq3JygLBawC2v+f1BRXwzbcQD+dKOPxkLbWEeu+BtipBkINUKq+AqYmXZjCmHfZxAeo6GOgCH56I7S4P0KMTiIPk1WySBGvTIfN70M5RGeyJHNXGnlgpRI+iBgOtgJez6/G9olaK4z+Kjk5cUObGHvwxIdT89TFCNcvPrzPI0lz66OlgO01nMVnexSgMsMOGrBfNzMh05CuPrD2Cl+N5yu8QEhgWeROsoDJhTmvQ6MGJT8VytOFpcAc3BUkgCM2C8pRIrDj6Fo/dww7c3T5Wg21La3V4gQCAP4NvjVK4eJztUAcnb3nxPTK8WOY5gh+09qoH5GRtOHwsfdf7mceI4fPqNWlDjY3hSoQwZ8NdkkeGfwYDO4+2BFPoTGn0J12WOKXhue5C5OtpOBta7OX+k9p6xj1a9ct3Knn1T4webhgDgl6CZNBaU1kYm6FQFIvEqEgRnqAbpV/ccorLcd5eOnghvUqdMIfiVlbTib72q04y0hfRja3oT89oeevOBaQzYI82rhkrpJMsGBzBuHKGOhMrITIKMKOKjB9nKX6088WZ6eoCmO3Manf6+YQbCQLzEIc6H4hlYI4iSRoDGl2OBkb4tzfugxK6fQSMY5bwnK1fwzxCFOFqN/u9DIAAHep8tPu4hAq1Rr/o8/1/jjK6fgGCPAgH5uT7y6T498Zv3Cst/okOoQJoKQ+LnRBOFJbP/fx+CHs3Zn9ztmy3MhC0PEhGzswoykZOh39R9PUctcc1dDPO8N/UI8VFSPZ8By9VK7vf8KIjMSwcGwFvSrEvBcM98Y7xg5dgpsTf0wASARPudCCLXII7P9IKefy4mpLV8tX0edIh7CpBRN67vam+O/FM0TQbumqca0hgKWoXG8Gm0Ciopk6i7fLDpkTPeyx8tnBcxvJS+HYyjkbEI9Jaci3ua7x64b9foVdNOvFnjQfJOrsc1ExPK/0K5vUZqi8WgJoL6fSek5rtoha99xZHpx5neVZ5bNoaQnWg1oWtW1zMsFTnbBsR1Z+GxTD9quNfSxaYCYaAjWp7LrksSQzGFlCXCWHc6M1dIKHtTSZKTdHuKyxmWilglcqXm3hdhF9VVcYB8k7O1XbC0BTLCxHo63BzBOdLv3iF0ABe9M/Yq7Ol3fuWb59gPq9qRwJHBUWMVry7+rXoXYRb9diJSDKKiQYX3/1PbsQF9Zokf0kDk/dAxtkJWHFA217lIt1Vv0llMzmGUDWUxhd4OLrIHOCWRZPRys+5bdAmm2ocreR5PB4scGcMb7ydExNxGL6Fv77cqlC+ciHxuoKSbOm8azVY3XReVWH7XTeHv6MxXApiBskAJR6GxssxvyC7BQK6AAAAAAAAAAABYTSjK9UdtkfPXqGQr9cAJ4ZTsA51NIViUusqDq4xIgSOirVl1KuX3vEBncmcWvWAq+Pwp4bxmmZ0sbs2dzkPYXAN1KlOQ9qS9eAeQ1DZ3IVGuSEdAgFUktVEPXeYP+cDlf2RdgYHwJYrRIS2wSa4KfBs2Wjt0CX2ReiI6Ax4Er4yaSJ3R4ZSUA9bB1lxjvVLJnpV5vEb67ctiPt96ulL6HFBNdO/w4GGRuLNlpSkdl6tSuGqes7H2iq02PzIT2giklGcecAVrKYL1sZ50edXYR+Fgz6g4P+v4z80z8gSN6ATQaVSyoFsyuE6gxrB+neazkqWHFlrpdf+KL62+5V6JSoZbmOZiVlUHQvNrkzoutKqFRRpnqcyZxmyubV5egHvGEWbsqbpEeDsZUxiH20jClRu+/GQB3ckfEng7K+F4EHVhc6UcpA/Zrcj5gjCSVcvvCI8kuIJaWZw1a/jo31s7GQ0wH3/PcLpdI/7mlP1Ks0ErcUSHeYDs9SaA6bvUqCdiVKEsrNs2n6hnwZJbu8+D8QKgxAZUXzPTaWoFbXGLQEBzaB3/XjwbwyOFz2UC3JbUelpCqI/fosihXOI99LVvUx2R7yX2Bh798eujxNoJUXxf1MuK5qNzv9kUjl8Sk0rGOl67NJWJ9+xvwUpnBD2iPtAu1MSYERfxL+osAmGy4/0ZnrboRD8YE36r13qpOjRPNEMO/PJ390jwFtVBnx1olXYI+lLznWe8ebND/QAsrZ9zjKnghdhPvkcRSV4K3XNSnPxXTUYBOpbuBiZIzDFb+3+RaYrsI1ZLTtyZYTdS1ZxGJvNQEKR32jvnJurDonPMw2n9cDZdQzoGxsvuOQYZFT1gnBec12bsttWtpvvSgPkFLydC3S0XmtBzpNXfFoLQyZXIwABXHbYLJYcGQzS8Dsm8XD1ZQ5pv9pFyfUOFEGC/f9CqM4fPdvxnFfbdVmQZtdwAAAAAAAADiXTHt6/6GSzyeLXTlOoHI8JI3t3ZKbT/iOPcNWlCwv1J5j/BtV2nMs0StFfADAes8ItHrkLn6psom4+U0BUFnzajlKVekT/iUwWYwtjxdgjXiDiUjWn7U8gDEc/Z6rjwA7/DRTG/E1wR4W4D5eEOUFCIwEGSoIOt12/Am/Y9YIJJ/uZceIbBNF30BRZRrDUc4AAAA=","h":107.5,"f":{"normal":[3,3,103,108,51.6,108.1],"pet":[109,3,94,109,47.6,108.0],"happy":[206,3,97,108,48.9,108.0],"teary":[306,3,95,108,48.0,108.0],"blep":[404,3,97,108,48.4,108.0],"pout":[504,3,94,109,47.5,108.0],"gasp":[3,115,102,109,48.0,108.0],"sparkle":[108,115,122,108,60.4,108.0],"sleep":[233,115,107,111,47.8,109.6],"tired":[343,115,95,110,48.0,108.0],"strain":[441,115,94,110,47.8,108.5],"dizzy":[538,115,92,108,47.3,108.0],"chew":[3,229,96,109,47.8,108.0],"turn34":[102,229,87,109,39.6,107.9],"back":[192,229,93,109,47.2,107.9],"run1":[288,229,87,110,44.7,108.0],"run2":[378,229,90,110,45.5,108.6],"run3":[471,229,90,109,45.2,108.0],"run4":[3,342,88,108,44.4,107.8],"belly1":[94,342,115,86,57.6,84.4],"belly2":[212,342,115,90,57.8,81.0],"dance":[330,342,121,109,74.7,108.5],"act":[454,342,103,110,48.5,108.1]}},"momonga":{"src":"data:image/webp;base64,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","h":117.6,"f":{"normal":[3,3,127,119,58.2,118.9],"pet":[133,3,124,119,62.6,118.6],"happy":[260,3,124,119,61.8,118.1],"teary":[387,3,124,119,61.8,118.6],"blep":[514,3,128,120,64.2,118.6],"pout":[645,3,124,119,62.3,118.6],"gasp":[3,126,128,118,65.2,118.1],"sparkle":[134,126,128,118,64.9,118.1],"sleep":[265,126,128,119,64.2,118.1],"tired":[396,126,124,119,62.3,118.6],"strain":[523,126,124,118,61.8,118.1],"dizzy":[650,126,124,119,62.3,118.6],"chew":[3,248,128,120,64.2,118.6],"turn34":[134,248,130,119,68.1,117.9],"back":[267,248,99,119,49.7,117.9],"run1":[369,248,127,120,63.7,118.6],"run2":[499,248,129,120,64.9,118.7],"run3":[631,248,131,121,65.8,118.7],"run4":[3,372,130,119,64.9,118.7],"belly1":[136,372,97,103,48.8,101.6],"belly2":[236,372,112,102,53.0,101.4],"dance":[351,372,119,120,59.6,118.1],"act":[473,372,130,119,65.3,118.2]}},"usagi":{"src":"data:image/webp;base64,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","h":139.4,"f":{"normal":[3,3,102,141,50.2,140.7],"pet":[108,3,97,142,48.9,141.0],"happy":[208,3,101,140,50.7,139.9],"teary":[312,3,97,140,49.9,139.9],"blep":[412,3,98,140,49.3,139.9],"pout":[513,3,97,140,49.2,139.9],"gasp":[3,148,97,140,48.5,139.9],"sparkle":[103,148,97,140,48.6,139.9],"sleep":[203,148,97,140,48.5,139.9],"tired":[303,148,97,141,48.9,140.5],"strain":[403,148,97,140,48.9,139.9],"dizzy":[503,148,97,141,49.2,140.5],"chew":[3,292,97,140,48.8,139.9],"turn34":[103,292,89,140,36.8,139.9],"back":[195,292,96,141,48.6,139.9],"run1":[294,292,94,141,49.2,140.0],"run2":[391,292,95,142,49.3,140.0],"run3":[489,292,94,142,49.4,140.0],"run4":[3,437,97,141,49.4,140.0],"belly1":[103,437,143,97,71.5,95.8],"dance":[249,437,98,140,49.5,139.9],"act":[350,437,93,142,46.5,140.5]}},"hachiware":{"src":"data:image/webp;base64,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","h":112.6,"f":{"normal":[3,3,106,114,52.8,113.8],"pet":[112,3,94,114,47.5,113.1],"happy":[209,3,99,115,50.0,113.1],"teary":[311,3,94,114,47.4,113.1],"blep":[408,3,94,114,47.0,113.1],"pout":[505,3,94,114,47.5,113.1],"gasp":[3,121,94,114,47.4,113.1],"sparkle":[100,121,94,114,47.6,113.1],"sleep":[197,121,96,114,47.6,113.1],"tired":[296,121,94,114,47.5,113.1],"strain":[393,121,93,115,47.3,113.6],"dizzy":[489,121,94,114,47.4,113.1],"chew":[3,239,95,114,47.0,113.1],"turn34":[101,239,95,114,42.3,112.9],"back":[199,239,96,114,47.3,113.3],"run1":[298,239,104,115,59.0,113.1],"run2":[405,239,104,115,59.0,113.1],"run3":[512,239,103,115,59.0,113.1],"run4":[3,357,108,115,60.4,113.2],"belly1":[114,357,120,80,60.4,78.9],"belly2":[237,357,122,85,60.5,81.8],"dance":[362,357,130,115,78.8,113.1],"act":[495,357,117,115,53.0,113.2]}},"anoko":{"src":"data:image/webp;base64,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","h":115.9,"f":{"normal":[3,3,139,118,63.4,116.3],"turn34":[145,3,171,118,78.2,116.3],"back":[319,3,96,117,55.7,116.3],"pet":[418,3,148,118,82.3,116.3],"happy":[3,124,127,118,60.6,116.3],"curious":[133,124,130,118,51.5,116.3],"walk1":[266,124,172,117,86.0,116.2],"walk2":[441,124,149,118,74.2,116.2]}}};
const _ckAtlasImgCache = {};
const _ckAnimStates = {};

function getChiikawaAtlas(charId = "chiikawa") {
  const cid = CHIIKAWA_ART_ATLASES[charId] ? charId : "chiikawa";
  let rec = _ckAtlasImgCache[cid];
  if (!rec) {
    const def = CHIIKAWA_ART_ATLASES[cid];
    const img = new Image();
    img.decoding = "async";
    rec = { img, ready: false, def };
    img.onload = () => {
      rec.ready = true;
      if (typeof drawNoriScene === "function") {
        try { drawNoriScene(); } catch {}
      }
    };
    img.src = def.src;
    if (img.complete && img.naturalWidth > 0) rec.ready = true;
    _ckAtlasImgCache[cid] = rec;
  }
  return rec;
}

// Preload nhẹ 5 tờ atlas WebP
setTimeout(() => {
  try {
    ["chiikawa", "momonga", "usagi", "hachiware", "anoko"].forEach((id) => getChiikawaAtlas(id));
  } catch {}
}, 40);

function getChiikawaExactPalette(charId = "chiikawa") {
  const ink = "#362A29";
  if (charId === "usagi") return { id: "usagi", ink, body: "#FDF2D4", pink: "#F3A1AD" };
  if (charId === "momonga") return { id: "momonga", ink, body: "#FFFFFF", tail: "#BFE0F0", pink: "#F3A1AD" };
  if (charId === "hachiware") return { id: "hachiware", ink, body: "#FFFFFF", blue: "#89A8BD", pink: "#F3A1AD" };
  if (charId === "anoko") return { id: "anoko", ink, body: "#F4F0EC", pink: "#F3A1AD" };
  return { id: "chiikawa", ink, body: "#FFFFFF", pink: "#F3A1AD" };
}

function _getCkAnimState(rigId, x, y, nowMs) {
  let st = _ckAnimStates[rigId];
  if (!st) {
    st = {
      lastMs: nowMs,
      prevX: x,
      prevY: y,
      vx: 0,
      vy: 0,
      prevSpeed: 0,
      squash: 0,
      squashVel: 0,
      tilt: 0,
      tiltVel: 0,
      bobY: 0,
      dirSmooth: 1,
      runPhase: 0,
      lastDustStep: -1,
      brakeTimer: 0,
      brakeDir: 1,
      backMix: 0,
      prevExpr: "normal",
      dusts: [],
    };
    _ckAnimStates[rigId] = st;
  }
  return st;
}

function _spawnCkDust(st, wx, wy, vx, size = 2.6) {
  if (st.dusts.length >= 10) st.dusts.shift();
  st.dusts.push({
    x: wx,
    y: wy,
    vx,
    vy: -6 - Math.random() * 5,
    r: size,
    age: 0,
    life: 0.36 + Math.random() * 0.14,
  });
}

function _drawCkDustsAndTicks(ctx, st, dt, ink, x, y, tickMode, clock, dir) {
  // 1. Khói bụi tròn nét vẽ tay anime bật sau gót chân lúc chạy & phanh!
  if (st.dusts.length > 0) {
    ctx.save();
    for (let i = st.dusts.length - 1; i >= 0; i--) {
      const d = st.dusts[i];
      d.age += dt;
      if (d.age >= d.life) {
        st.dusts.splice(i, 1);
        continue;
      }
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.vx *= Math.exp(-5.5 * dt);
      const p = d.age / d.life;
      const alpha = (1 - p) * 0.78;
      const rad = d.r * (0.65 + p * 0.85);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = "#FFFDF8";
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.arc(d.x, d.y, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // 2. Nét rung (( )) hoặc tia va chạm gõ phím vẽ tay chuẩn manga Nagano
  if (!tickMode) return;
  ctx.save();
  ctx.lineCap = "round";
  if (tickMode === "typeSparks") {
    // Tia đập phím đỏ nhỏ kiểu tập 324–325 ngay chỗ bàn phím laptop!
    const pulse = Math.sin(clock * 22);
    const sx = x + 15.5;
    const sy = y - 6.5 + (pulse > 0 ? -1.2 : 1.0);
    ctx.strokeStyle = "#E85A6B";
    ctx.lineWidth = 1.25;
    ctx.globalAlpha = 0.88;
    const rays = pulse > 0
      ? [[-2.5, -3.5, -4.5, -5.8], [0.5, -4.2, 0.8, -6.8], [3.2, -3.0, 5.4, -4.8]]
      : [[-3.2, -2.6, -5.4, -4.2], [-0.4, -3.8, -0.6, -6.2], [2.6, -3.2, 4.6, -5.2]];
    rays.forEach(([x1, y1, x2, y2]) => {
      ctx.beginPath();
      ctx.moveTo(sx + x1, sy + y1);
      ctx.lineTo(sx + x2, sy + y2);
      ctx.stroke();
    });
  } else if (tickMode === "wiggle" || tickMode === "strain") {
    const sideShift = Math.sin(clock * 24) * 0.8;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.1;
    ctx.globalAlpha = 0.65;
    [-1, 1].forEach((s) => {
      const tx = x + s * (tickMode === "wiggle" ? 19.5 : 17.5) + sideShift * s;
      const ty = y - (tickMode === "wiggle" ? 13 : 20);
      ctx.beginPath();
      ctx.arc(tx, ty, 3.6, s > 0 ? -0.75 : Math.PI - 0.75, s > 0 ? 0.75 : Math.PI + 0.75);
      ctx.stroke();
    });
  } else if (tickMode === "pounce") {
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.15;
    ctx.globalAlpha = 0.6;
    const bx = x - (dir || 1) * 18;
    const by = y - 16;
    for (let k = -1; k <= 1; k++) {
      ctx.beginPath();
      ctx.moveTo(bx, by + k * 4.5);
      ctx.lineTo(bx - (dir || 1) * 5.5, by + k * 5.2);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawChiikawaExactCharacter(ctx, charId, opts = {}) {
  try {
    const {
      rigId = null,
      x = 0,
      y = 0,
      scale = 0.215,
      scaleX = 1,
      scaleY = 1,
      tilt = 0,
      squash = 0,
      faceDir = 0,
      moveMix = 0,
      clock = 0,
      backView = false,
      expr = "normal",
      blink = false,
      armMode = "idle",
      armSide = 1,
      armPhase = 0,
      showShadow = false,
      showHearts = false,
      heartAlpha = 1,
      yawnOpen = 0,
      dizzyShake = false,
      sleepMix = 0,
      showNightCap = false,
      bellyMix = 0,
      pounceCrouch = 0,
      pounceJump = 0,
      pounceLand = 0,
      slurpLift = 0,
    } = opts || {};

    const cid = CHIIKAWA_ART_ATLASES[charId] ? charId : "chiikawa";
    const atlas = getChiikawaAtlas(cid);
    const pal = getChiikawaExactPalette(cid);
    const frames = atlas.def.f;
    const nowMs = typeof performance !== "undefined" ? performance.now() : clock * 1000;
    const st = _getCkAnimState(rigId || cid, x, y, nowMs);
    const rawDt = (nowMs - st.lastMs) / 1000;
    const dt = rawDt > 0.25 || rawDt <= 0 ? 0.016 : Math.min(0.045, Math.max(0.004, rawDt));
    st.lastMs = nowMs;

    if (rawDt > 0.25) {
      st.prevX = x;
      st.prevY = y;
      st.vx = 0;
      st.vy = 0;
      st.prevSpeed = 0;
    } else {
      const ivx = (x - st.prevX) / dt;
      const ivy = (y - st.prevY) / dt;
      const va = 1 - Math.exp(-16 * dt);
      st.prevSpeed = Math.abs(st.vx);
      st.vx += (ivx - st.vx) * va;
      st.vy += (ivy - st.vy) * va;
      st.prevX = x;
      st.prevY = y;
    }

    const damp = (cur, tgt, spd) => cur + (tgt - cur) * (1 - Math.exp(-spd * dt));
    const speedNow = Math.abs(st.vx);
    const moveAmp = Math.max(0, Math.min(1, moveMix || (speedNow > 10 ? Math.min(1, speedNow / 80) : 0)));

    // Phát hiện phanh dừng mượt kiểu anime (chúi nhẹ + bật khói bụi nhỏ sau gót!)
    if (st.prevSpeed > 34 && speedNow < 16 && moveAmp < 0.35 && !backView) {
      st.brakeTimer = 0.22;
      st.brakeDir = st.dirSmooth;
      st.squashVel -= 1.65;
      st.tiltVel += st.brakeDir * 2.1;
      _spawnCkDust(st, x - st.brakeDir * 10, y - 1.5, -st.brakeDir * 18, 2.5);
      _spawnCkDust(st, x - st.brakeDir * 6, y - 0.5, -st.brakeDir * 10, 1.9);
    }
    if (st.brakeTimer > 0) st.brakeTimer = Math.max(0, st.brakeTimer - dt);

    // Xoay lưng mượt qua góc 3/4 (normal -> turn34 -> back -> turn34 -> normal)
    st.backMix = damp(st.backMix, backView ? 1 : 0, 13.5);

    if (expr !== st.prevExpr) {
      if (expr === "gasp" || expr === "startled") st.squashVel += 2.4;
      else if (expr === "happy" || expr === "love" || expr === "celebrate" || expr === "sparkle") st.squashVel += 1.6;
      else if (expr === "pet" || expr === "pout") st.squashVel -= 1.35;
      st.prevExpr = expr;
    }

    // Hướng quay (mọi frame turn34 & run1..run4 trong atlas đều hướng PHẢI +1!)
    const wantDir = Math.abs(st.vx) > 5
      ? (st.vx >= 0 ? 1 : -1)
      : (faceDir < -0.1 ? -1 : faceDir > 0.1 ? 1 : st.dirSmooth);
    if (wantDir !== 0) st.dirSmooth = wantDir >= 0 ? 1 : -1;

    // -----------------------------------------------------------------------
    // 1. CHỌN KEYFRAME VẼ TAY CHUẨN ANIME (99 SPRITE) + NHỊP NẢY ĐỒNG BỘ!
    // -----------------------------------------------------------------------
    let poseKey = "normal";
    let flipX = 1;
    let tickMode = "";
    const breath = Math.sin(clock * 2.5) * 0.018;
    let tgtSq = breath + squash * 0.45;
    let tgtTilt = tilt * 0.45;
    let tgtBob = 0;

    const isBellyNow = bellyMix > 0.25;
    const isSleepNow = sleepMix > 0.55 || expr === "sleep";
    const isRunningNow = !isBellyNow && !isSleepNow && st.backMix < 0.2 && moveAmp > 0.08 && expr !== "strain" && expr !== "pet" && expr !== "dizzy" && armMode !== "push" && armMode !== "pull" && armMode !== "pounce";

    if (st.backMix > 0.72) {
      // Đang quay lưng hoàn toàn mở / lau tủ kính
      poseKey = "back";
      if (armMode === "wipe") {
        const ws = armSide || 1;
        tgtTilt = ws * Math.cos(clock * 10.2) * 0.085;
        tgtSq += Math.sin(clock * 10.2) * 0.04;
      } else if (armMode === "open") {
        const op = Math.sin(Math.min(1, armPhase / 0.32) * Math.PI);
        tgtBob = op * 2.4;
        tgtSq += op * 0.08;
      }
    } else if (st.backMix > 0.18) {
      // Khung chuyển tiếp quay người 3/4 mượt khi quay lưng <-> quay mặt!
      poseKey = "turn34";
      flipX = st.dirSmooth;
      tgtSq -= 0.04;
    } else if (isBellyNow) {
      // NẰM NGỬA NGANG SÁT ĐẤT ĐÁ CHÂN THẬT (KHÔNG XOAY ĐỨNG!)
      const bIdx = Math.floor(clock * 6.8) % 2;
      poseKey = bIdx === 1 && frames.belly2 ? "belly2" : (frames.belly1 ? "belly1" : "happy");
      tgtTilt = Math.sin(clock * 7.2) * 0.055;
      tgtSq = (bIdx === 0 ? 0.032 : -0.032);
      tgtBob = Math.max(0, Math.sin(clock * 13.6)) * 0.9;
      tickMode = "wiggle";
    } else if (isSleepNow) {
      poseKey = "sleep";
      tgtSq = -0.06 + Math.sin(clock * 2.1) * 0.034;
    } else if (armMode === "pounce") {
      // MOMONGA VỒ BỤI 3 NHỊP: thu mình lắc mông -> phóng lượn sóc bay 4 chi -> đáp nhẹ!
      if (pounceCrouch > 0.02) {
        poseKey = "strain";
        tgtSq = -0.17 * pounceCrouch;
        tgtTilt = Math.sin(armPhase * 34) * 0.085 * pounceCrouch;
        tickMode = "wiggle";
      } else if (pounceJump > 0.05) {
        poseKey = frames.act ? "act" : "sparkle";
        flipX = (armSide || -1) >= 0 ? 1 : -1;
        tgtSq = 0.09 * pounceJump;
        tgtTilt = flipX * 0.14 * pounceJump;
        tickMode = "pounce";
      } else {
        poseKey = "sparkle";
        tgtSq = -0.14 * pounceLand;
      }
    } else if (isRunningNow) {
      // CHU KỲ CHẠY 4 FRAME ANIME CỰC CUTE (turn34 lấy đà -> run1 -> run2 nảy -> run3 -> run4 nén!)
      flipX = st.dirSmooth;
      if (moveAmp < 0.22) {
        poseKey = "turn34";
        tgtSq = -0.06;
        tgtTilt = flipX * 0.06;
      } else {
        const runRate = 10.2 + Math.min(7.5, speedNow * 0.055);
        st.runPhase += dt * runRate;
        const stepIdx = Math.floor(st.runPhase) % 4;
        const stepCount = Math.floor(st.runPhase);
        const runKeys = ["run1", "run2", "run3", "run4"];
        poseKey = frames[runKeys[stepIdx]] ? runKeys[stepIdx] : "turn34";

        // Bật 1 cục khói bụi mực tròn bé xíu sau gót đúng nhịp đạp bước (run1 & run3)!
        if (stepCount !== st.lastDustStep) {
          st.lastDustStep = stepCount;
          if (stepIdx === 0 || stepIdx === 2) {
            _spawnCkDust(st, x - flipX * 9.5, y - 1.2, -flipX * (14 + Math.random() * 8), 2.3);
          }
        }

        // Nhịp nảy đặc trưng từng khung hình của anime Chiikawa:
        if (stepIdx === 0 || stepIdx === 2) {
          // Đạp sải bước (Push-off)
          tgtBob = 1.2 * moveAmp;
          tgtSq = 0.025 * moveAmp;
          tgtTilt = flipX * 0.085 * moveAmp;
        } else if (stepIdx === 1) {
          // Nhịp nảy lên không trung siêu bouncy!
          tgtBob = 3.5 * moveAmp;
          tgtSq = 0.065 * moveAmp;
          tgtTilt = flipX * 0.045 * moveAmp;
        } else {
          // Nhịp tiếp đất nén mềm (Down-squash passing)
          tgtBob = 0;
          tgtSq = -0.075 * moveAmp;
          tgtTilt = flipX * 0.065 * moveAmp;
        }
      }
    } else if (st.brakeTimer > 0 && expr === "normal") {
      // Nhịp phanh khựng góc 3/4 rồi quay mặt lại cực tự nhiên!
      poseKey = "turn34";
      flipX = st.brakeDir;
      const bp = st.brakeTimer / 0.22;
      tgtTilt = st.brakeDir * 0.11 * bp;
      tgtSq = -0.07 * bp;
    } else if (expr === "pet") {
      poseKey = "pet";
      tgtSq = -0.085 + Math.sin(clock * 3.0) * 0.022;
      tgtTilt = Math.sin(clock * 5.6) * 0.055;
    } else if (armMode === "push" || armMode === "pull") {
      // CHIIKAWA ĐẨY / KÉO HẠN MỨC: dùng dáng tì tay 3/4 (act) xen kẽ mặt gồng (strain)!
      const heave = 0.5 + 0.5 * Math.sin(clock * 4.8);
      if (cid === "chiikawa" && frames.act) {
        poseKey = heave > 0.74 ? "strain" : "act";
        // act mặc định đẩy sang TRÁI (-1), khi pull đẩy sang PHẢI thì lật sang +1!
        flipX = poseKey === "act" ? (armMode === "pull" ? -1 : 1) : 1;
      } else {
        poseKey = "strain";
      }
      tgtSq = -0.05 - heave * 0.05;
      tgtTilt = (armMode === "push" ? -1 : 1) * (0.06 + heave * 0.05);
      tickMode = heave > 0.55 ? "strain" : "";
    } else if (armMode === "type") {
      // HACHIWARE CÀY PHÍM SĂN KÈO: xoay 3/4 về phía laptop + nhún gõ luân phiên + tia đập phím đỏ!
      if (yawnOpen > 0.18 || expr === "tired") {
        poseKey = "tired";
        tgtSq = 0.05 * yawnOpen;
        tgtTilt = -0.05 * yawnOpen;
      } else {
        const beat = Math.floor(armPhase / Math.PI) % 2;
        poseKey = beat === 0 ? "turn34" : (frames.run2 ? "run2" : "turn34");
        flipX = 1; // hướng mặt sang phải về phía laptop!
        tgtSq = beat === 0 ? -0.035 : 0.025;
        tgtTilt = 0.05 + (beat === 0 ? 0.03 : -0.015);
        tickMode = "typeSparks";
      }
    } else if (armMode === "count") {
      // USAGI ĐẾM TIỀN: nhảy nhún vui giữa happy và dance!
      const dBeat = Math.floor(clock * 5.6) % 2;
      poseKey = dBeat === 1 && frames.dance ? "dance" : "happy";
      tgtBob = dBeat === 1 ? 1.8 : 0.4;
      tgtSq = dBeat === 1 ? 0.05 : -0.03;
    } else if (armMode === "noodle") {
      poseKey = slurpLift > 0.35 ? "gasp" : "teary";
      tgtSq = slurpLift * 0.055 - 0.035;
    } else if (armMode === "wallet") {
      poseKey = "teary";
      tgtTilt = -0.08 + Math.sin(armPhase * 24) * 0.06;
      tickMode = "wiggle";
    } else if (expr === "happy" || expr === "love" || expr === "celebrate" || expr === "proud" || armMode === "wave") {
      // Điệu nhảy Pasta Yay-Yay siêu dễ thương (luân phiên happy <-> dance đảo trái/phải!)
      const dStep = Math.floor(clock * 4.8) % 4;
      if (frames.dance && (dStep === 1 || dStep === 3)) {
        poseKey = "dance";
        flipX = dStep === 3 ? -1 : 1;
        tgtBob = 2.4;
        tgtSq = 0.055;
        tgtTilt = flipX * 0.04;
      } else {
        poseKey = "happy";
        tgtBob = 0.4;
        tgtSq = -0.04;
      }
    } else if (expr === "teary" || expr === "frugal") {
      poseKey = "teary";
      tgtTilt = Math.sin(clock * 22) * 0.016;
      tickMode = expr === "teary" ? "wiggle" : "";
    } else if (expr === "blep") {
      poseKey = "blep";
      tgtTilt = 0.06;
    } else if (expr === "pout") {
      poseKey = "pout";
      tgtSq = -0.05;
      tgtTilt = Math.sin(clock * 6.5) * 0.025;
    } else if (expr === "gasp" || expr === "startled") {
      poseKey = "gasp";
      tgtBob = 2.0;
      tgtSq = 0.09;
      tickMode = "wiggle";
    } else if (expr === "sparkle") {
      poseKey = "sparkle";
      tgtBob = Math.max(0, Math.sin(clock * 8.5)) * 1.4;
      tgtSq = 0.04;
    } else if (expr === "tired" || yawnOpen > 0.15) {
      poseKey = "tired";
      tgtSq = -0.06 + Math.sin(clock * 3.5) * 0.03;
    } else if (expr === "strain") {
      poseKey = "strain";
      tgtSq = -0.06;
      tickMode = "strain";
    } else if (expr === "dizzy") {
      poseKey = "dizzy";
      tgtTilt = dizzyShake ? Math.sin(clock * 46) * 0.13 : Math.sin(clock * 9.2) * 0.11;
    } else if (expr === "chew") {
      poseKey = "chew";
      tgtSq = Math.sin(clock * 13) * 0.045;
    } else if (blink) {
      poseKey = "pet";
    } else if (cid === "usagi" && frames.act && (clock % 7.5) > 4.6) {
      // Usagi đứng khoanh 2 tay chữ X cực láo gật gù lúc rảnh (đúng anime Tập 20 & 65!)
      poseKey = "act";
      tgtSq = Math.sin(clock * 5.0) * 0.025;
      tgtTilt = Math.sin(clock * 2.5) * 0.035;
    } else {
      poseKey = "normal";
    }

    // Lò xo mochi êm ái (chỉ mềm vừa đủ để từng khung hình anime bật rõ nhịp!)
    const kSq = 165, dSq = 16.5;
    st.squashVel += ((tgtSq - st.squash) * kSq - st.squashVel * dSq) * dt;
    st.squash = Math.max(-0.22, Math.min(0.22, st.squash + st.squashVel * dt));

    const kTl = 145, dTl = 16.5;
    st.tiltVel += ((tgtTilt - st.tilt) * kTl - st.tiltVel * dTl) * dt;
    st.tilt = Math.max(-0.34, Math.min(0.34, st.tilt + st.tiltVel * dt));
    st.bobY = damp(st.bobY, tgtBob, 22);

    // Vẽ bụi chạy phía sau nhân vật trước
    _drawCkDustsAndTicks(ctx, st, dt, pal.ink, x, y, "", clock, flipX);

    const syDyn = Math.max(0.76, 1 + st.squash);
    const sxDyn = 1 / Math.sqrt(syDyn);
    const relScale = scale / 0.215;
    const drawScale = 0.324 * relScale;

    ctx.save();
    ctx.translate(x, y - st.bobY);

    if (showShadow) {
      const shScale = Math.max(0.55, 1 - st.bobY * 0.04) * sxDyn;
      const shAlpha = Math.max(0.07, 0.20 - st.bobY * 0.012);
      ctx.fillStyle = `rgba(54, 42, 41, ${shAlpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(0, 1.4 + st.bobY * 0.45, (isBellyNow ? 17.5 : 13.5) * Math.abs(scaleX) * shScale, 2.2 * shScale, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.rotate(st.tilt);
    ctx.scale(scaleX * sxDyn * flipX, scaleY * syDyn);

    if (atlas.ready && atlas.img.naturalWidth > 0) {
      const fr = frames[poseKey] || frames.normal;
      if (fr) {
        const [sx, sy, sw, sh, ax, ay] = fr;
        ctx.imageSmoothingEnabled = true;
        if ("imageSmoothingQuality" in ctx) ctx.imageSmoothingQuality = "high";
        ctx.drawImage(
          atlas.img,
          sx,
          sy,
          sw,
          sh,
          -ax * drawScale,
          -ay * drawScale,
          sw * drawScale,
          sh * drawScale
        );
      }
    }

    if (showNightCap) {
      const capTopY = -(atlas.def.h * drawScale) + (cid === "usagi" ? 13 : 3);
      ctx.save();
      ctx.translate(-2.0, capTopY);
      ctx.rotate(-0.18);
      ctx.fillStyle = "#89A8BD";
      ctx.strokeStyle = pal.ink;
      ctx.lineWidth = 1.35;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(-5.2, 1.4);
      ctx.quadraticCurveTo(-0.8, -7.2, 7.2, -3.4);
      ctx.quadraticCurveTo(3.2, -0.4, 4.6, 1.5);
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

    if (showHearts && typeof drawNoriHeart === "function") {
      const hWave = Math.sin(clock * 16) * 1.5;
      drawNoriHeart(ctx, -16.5 * flipX, -20 + hWave, 3.0, pal.ink, heartAlpha);
      drawNoriHeart(ctx, 16.5 * flipX, -20 - hWave, 3.0, pal.ink, heartAlpha);
    }

    ctx.restore();

    // Vẽ tia rung / tia đập phím vẽ tay ở lớp trên cùng
    if (tickMode) {
      _drawCkDustsAndTicks(ctx, { dusts: [] }, 0, pal.ink, x, y - st.bobY, tickMode, clock, flipX);
    }
  } catch (err) {
    try { ctx.restore(); } catch {}
  }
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
  drawChiikawaExactCharacter(ctx, charId || "chiikawa", {
    rigId: opts.rigId || ("budget_" + (charId || "chiikawa")),
    x,
    y,
    scale: 0.205,
    scaleX,
    scaleY,
    clock,
    expr: "love",
    bellyMix: 1,
  });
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

  // Riêng Usagi ngủ không kèm chữ zZ sẵn trên sprite nên thả nhẹ 1 chữ z bay!
  if (charId === "usagi") {
    const zBaseCol = zColor || (typeof isDarkTheme === "function" && isDarkTheme() ? "226, 238, 255" : "90, 72, 54");
    const p = (clock * 0.42) % 1;
    const alpha = Math.sin(p * Math.PI) * 0.82;
    if (alpha > 0.04) {
      ctx.save();
      ctx.fillStyle = `rgba(${zBaseCol}, ${alpha.toFixed(2)})`;
      ctx.font = `700 ${(7 + p * 2.5).toFixed(1)}px sans-serif`;
      ctx.fillText("z", 12 + p * 7, -18 - p * 12);
      ctx.restore();
    }
  }
  ctx.restore();
}

// =========================================================================
// ANOKO (あのこ) — HOẠT ẢNH CHẠY 4 CHÂN 3 FRAME VẼ TAY + BỤI MỰC CHUẨN ANIME NAGANO
// =========================================================================
function drawAnokoSearchCharacter(ctx, opts = {}) {
  try {
    const {
      x = 110,
      y = 48,
      dir = 1,
      gait = 0,
      moveMix = 0,
      clock = 0,
      isPetting = false,
      isBlink = false,
    } = opts || {};

    const atlas = getChiikawaAtlas("anoko");
    const frames = atlas.def.f;
    const nowMs = typeof performance !== "undefined" ? performance.now() : clock * 1000;
    const st = _getCkAnimState("anoko_search", x, y, nowMs);
    const rawDt = (nowMs - st.lastMs) / 1000;
    const dt = rawDt > 0.25 || rawDt <= 0 ? 0.016 : Math.min(0.045, Math.max(0.004, rawDt));
    st.lastMs = nowMs;

    let poseKey = "normal";
    let bounce = 0;
    let tilt = Math.sin(clock * 2.2) * 0.015;
    let sq = Math.sin(clock * 2.4) * 0.018;

    if (isPetting) {
      poseKey = "pet";
      tilt = Math.sin(clock * 5.8) * 0.055;
      sq = -0.075 + Math.sin(clock * 3.2) * 0.022;
    } else if (moveMix > 0.12) {
      // Chu kỳ chạy 4 chân 3 frame nảy cực cute: turn34 -> walk1 (nảy) -> walk2 (đạp bước)!
      st.runPhase += dt * 9.5;
      const stepIdx = Math.floor(st.runPhase) % 3;
      const stepCount = Math.floor(st.runPhase);
      const walkKeys = ["turn34", "walk1", "walk2"];
      poseKey = frames[walkKeys[stepIdx]] ? walkKeys[stepIdx] : "turn34";
      if (stepCount !== st.lastDustStep) {
        st.lastDustStep = stepCount;
        if (stepIdx === 0 || stepIdx === 2) {
          _spawnCkDust(st, x - dir * 13, y - 1.2, -dir * 14, 2.2);
        }
      }
      bounce = stepIdx === 1 ? 3.2 : stepIdx === 0 ? 1.0 : 0.2;
      sq = stepIdx === 1 ? 0.06 : stepIdx === 2 ? -0.06 : 0.01;
      tilt = dir * (stepIdx === 1 ? 0.03 : 0.065);
    } else if (isBlink) {
      poseKey = "pet";
    } else {
      const cyc = Math.floor(clock / 2.6) % 3;
      poseKey = cyc === 1 ? "curious" : cyc === 2 ? "happy" : "normal";
      if (poseKey === "happy") {
        bounce = Math.max(0, Math.sin(clock * 9.5)) * 1.8;
        sq = (bounce > 0.6 ? 0.045 : -0.03);
      }
    }

    _drawCkDustsAndTicks(ctx, st, dt, "#362A29", x, y, "", clock, dir);

    const syDyn = Math.max(0.8, 1 + sq);
    const sxDyn = 1 / Math.sqrt(syDyn);
    const isWalkPose = poseKey === "turn34" || poseKey === "walk1" || poseKey === "walk2";
    const flipX = isWalkPose ? (dir >= 0 ? 1 : -1) : 1;
    const drawScale = 0.348;

    ctx.save();
    ctx.translate(x, y - bounce);

    const shSc = Math.max(0.65, 1 - bounce * 0.04) * sxDyn;
    ctx.fillStyle = "rgba(54, 42, 41, 0.17)";
    ctx.beginPath();
    ctx.ellipse(0, 1.4 + bounce * 0.45, 15.2 * shSc, 2.2 * shSc, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(tilt);
    ctx.scale(sxDyn * flipX, syDyn);

    if (atlas.ready && atlas.img.naturalWidth > 0) {
      const fr = frames[poseKey] || frames.normal;
      if (fr) {
        const [sx, sy, sw, sh, ax, ay] = fr;
        ctx.imageSmoothingEnabled = true;
        if ("imageSmoothingQuality" in ctx) ctx.imageSmoothingQuality = "high";
        ctx.drawImage(
          atlas.img,
          sx,
          sy,
          sw,
          sh,
          -ax * drawScale,
          -ay * drawScale,
          sw * drawScale,
          sh * drawScale
        );
      }
    }

    ctx.restore();
  } catch (err) {
    try { ctx.restore(); } catch {}
  }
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
          ckRigId: "budget_" + budgetCkChar,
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
            ckRigId: "budget_" + budgetCkChar,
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
          ckRigId: "budget_" + budgetCkChar,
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
          ckRigId: "budget_" + budgetCkChar,
          ckExpr: blend < 0.25 ? (isStrainMode ? "strain" : "frugal") : slurpLift > 0.32 ? "gasp" : "teary",
          ckArmMode: blend > 0.1 ? "noodle" : (isPullMode ? "pull" : "push"),
          ckArmSide: cupSide,
          ckSlurpLift: slurpLift,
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
          ckRigId: "budget_" + budgetCkChar,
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
          ckRigId: "budget_" + budgetCkChar,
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
          ckRigId: "budget_" + budgetCkChar,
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
          ckRigId: "budget_" + budgetCkChar,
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
          ckRigId: "budget_" + budgetCkChar,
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
        ckRigId: "hunter_hachiware",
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
      ckRigId: "modal_hachiware",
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
/* tusach-nori-v89 */
