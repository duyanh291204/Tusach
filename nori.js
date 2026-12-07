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
      faceDir: nori.faceDir,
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
// BỘ ART & BIỂU CẢM VẼ TAY CHUẨN ANIME NAGANO (5 NHÂN VẬT · 66 SPRITE RETINA 3X)
// (Chiikawa · Momonga · Usagi · Hachiware: 15 góc & biểu cảm / con · Anoko: 6 góc & biểu cảm)
// =========================================================================
const CHIIKAWA_ART_ATLASES = {"chiikawa":{"src":"data:image/webp;base64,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","h":107.5,"f":{"normal":[3,3,103,108,51.6,108.1],"pet":[109,3,94,109,47.6,108.0],"happy":[206,3,97,108,48.9,108.0],"teary":[306,3,95,108,48.0,108.0],"blep":[404,3,97,108,48.4,108.0],"pout":[3,115,94,109,47.5,108.0],"gasp":[100,115,102,109,48.0,108.0],"sparkle":[205,115,122,108,60.4,108.0],"sleep":[330,115,107,111,47.8,109.6],"tired":[440,115,95,110,48.0,108.0],"strain":[3,229,94,110,47.8,108.5],"dizzy":[100,229,92,108,47.3,108.0],"chew":[195,229,96,109,47.8,108.0],"turn34":[294,229,87,109,39.6,107.9],"back":[384,229,93,109,47.2,107.9]}},"momonga":{"src":"data:image/webp;base64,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","h":117.6,"f":{"normal":[3,3,127,119,58.2,118.9],"pet":[133,3,124,119,62.6,118.6],"happy":[260,3,124,119,61.8,118.1],"teary":[387,3,124,119,61.8,118.6],"blep":[514,3,128,120,64.2,118.6],"pout":[3,126,124,119,62.3,118.6],"gasp":[130,126,128,118,65.2,118.1],"sparkle":[261,126,128,118,64.9,118.1],"sleep":[392,126,128,119,64.2,118.1],"tired":[523,126,124,119,62.3,118.6],"strain":[3,248,124,118,61.8,118.1],"dizzy":[130,248,124,119,62.3,118.6],"chew":[257,248,128,120,64.2,118.6],"turn34":[388,248,130,119,68.1,117.9],"back":[521,248,99,119,49.7,117.9]}},"usagi":{"src":"data:image/webp;base64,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","h":139.4,"f":{"normal":[3,3,102,141,50.2,140.7],"pet":[108,3,97,142,48.9,141.0],"happy":[208,3,101,140,50.7,139.9],"teary":[312,3,97,140,49.9,139.9],"blep":[412,3,98,140,49.3,139.9],"pout":[3,148,97,140,49.2,139.9],"gasp":[103,148,97,140,48.5,139.9],"sparkle":[203,148,97,140,48.6,139.9],"sleep":[303,148,97,140,48.5,139.9],"tired":[403,148,97,141,48.9,140.5],"strain":[3,292,97,140,48.9,139.9],"dizzy":[103,292,97,141,49.2,140.5],"chew":[203,292,97,140,48.8,139.9],"turn34":[303,292,89,140,36.8,139.9],"back":[395,292,96,141,48.6,139.9]}},"hachiware":{"src":"data:image/webp;base64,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","h":112.6,"f":{"normal":[3,3,106,114,52.8,113.8],"pet":[112,3,94,114,47.5,113.1],"happy":[209,3,99,115,50.0,113.1],"teary":[311,3,94,114,47.4,113.1],"blep":[408,3,94,114,47.0,113.1],"pout":[3,121,94,114,47.5,113.1],"gasp":[100,121,94,114,47.4,113.1],"sparkle":[197,121,94,114,47.6,113.1],"sleep":[294,121,96,114,47.6,113.1],"tired":[393,121,94,114,47.5,113.1],"strain":[3,238,93,115,47.3,113.6],"dizzy":[99,238,94,114,47.4,113.1],"chew":[196,238,95,114,47.0,113.1],"turn34":[294,238,95,114,42.3,112.9],"back":[392,238,96,114,47.3,113.3]}},"anoko":{"src":"data:image/webp;base64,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","h":115.9,"f":{"normal":[3,3,139,118,63.4,116.3],"turn34":[145,3,171,118,78.2,116.3],"back":[319,3,96,117,55.7,116.3],"pet":[3,124,148,118,82.3,116.3],"happy":[154,124,127,118,60.6,116.3],"curious":[284,124,130,118,51.5,116.3]}}};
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

// Preload nhẹ 5 tờ atlas (chỉ 5 đối tượng Image -> giải mã cực nhanh, không giật lúc khởi động)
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
      squash: 0,
      squashVel: 0,
      tilt: 0,
      tiltVel: 0,
      bobY: 0,
      dirSmooth: 1,
      stridePhase: 0,
      prevExpr: "normal",
    };
    _ckAnimStates[rigId] = st;
  }
  return st;
}

function _resolveChiikawaPoseKey(cid, opts) {
  const {
    backView = false,
    moveAmp = 0,
    expr = "normal",
    blink = false,
    sleepMix = 0,
    yawnOpen = 0,
    armMode = "idle",
    bellyMix = 0,
  } = opts || {};

  if (backView) return "back";
  if (bellyMix > 0.3) return "happy";
  if (sleepMix > 0.55 || expr === "sleep") return "sleep";
  if (moveAmp > 0.14 && expr !== "strain" && expr !== "pet" && expr !== "dizzy") return "turn34";

  if (expr === "pet") return "pet";
  if (expr === "happy" || expr === "proud" || expr === "celebrate" || expr === "love") return "happy";
  if (expr === "teary" || expr === "frugal") return "teary";
  if (expr === "blep") return "blep";
  if (expr === "pout") return "pout";
  if (expr === "gasp" || expr === "startled") return "gasp";
  if (expr === "sparkle") return "sparkle";
  if (expr === "tired" || yawnOpen > 0.15) return "tired";
  if (expr === "strain" || armMode === "push" || armMode === "pull") return "strain";
  if (expr === "dizzy") return "dizzy";
  if (expr === "chew") return "chew";
  if (expr === "curious") return cid === "anoko" ? "curious" : "normal";
  if (blink) return "pet";
  return "normal";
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
    } else {
      const ivx = (x - st.prevX) / dt;
      const ivy = (y - st.prevY) / dt;
      const va = 1 - Math.exp(-16 * dt);
      st.vx += (ivx - st.vx) * va;
      st.vy += (ivy - st.vy) * va;
      st.prevX = x;
      st.prevY = y;
    }

    const damp = (cur, tgt, spd) => cur + (tgt - cur) * (1 - Math.exp(-spd * dt));
    const speedNow = Math.abs(st.vx);
    const moveAmp = Math.max(0, Math.min(1, moveMix || (speedNow > 12 ? Math.min(1, speedNow / 85) : 0)));

    if (expr !== st.prevExpr) {
      if (expr === "gasp" || expr === "startled") st.squashVel += 2.2;
      else if (expr === "happy" || expr === "love" || expr === "celebrate" || expr === "sparkle") st.squashVel += 1.4;
      else if (expr === "pet" || expr === "pout") st.squashVel -= 1.2;
      st.prevExpr = expr;
    }

    if (moveAmp > 0.05) {
      st.stridePhase += dt * (12.5 + Math.min(7.5, speedNow * 0.05));
    }

    // Hướng quay khi đi/chạy 3/4 (tất cả sprite turn34 trong atlas đều hướng PHẢI +1!)
    const wantDir = Math.abs(st.vx) > 6 ? (st.vx >= 0 ? 1 : -1) : (faceDir < -0.1 ? -1 : faceDir > 0.1 ? 1 : st.dirSmooth);
    if (wantDir !== 0) st.dirSmooth = wantDir >= 0 ? 1 : -1;

    const poseKey = _resolveChiikawaPoseKey(cid, {
      backView,
      moveAmp,
      expr,
      blink,
      sleepMix,
      yawnOpen,
      armMode,
      bellyMix,
    });

    // Nhịp thở & độ nảy mochi mềm mại chuẩn anime (nhẹ, gọn, không bị cứng que)
    const breath = Math.sin(clock * 2.5) * 0.018;
    let tgtSq = breath + squash * 0.55;
    let tgtTilt = tilt * 0.55;
    let tgtBob = 0;

    if (poseKey === "turn34") {
      // Dáng chạy nảy lạch bạch kiểu anime Chiikawa: hơi đổ người về hướng chạy + nảy đều theo bước chân!
      const hopStep = Math.abs(Math.sin(st.stridePhase));
      tgtBob = hopStep * 2.4 * moveAmp;
      tgtSq += (hopStep - 0.5) * 0.10 * moveAmp;
      tgtTilt += st.dirSmooth * (0.075 + Math.sin(st.stridePhase) * 0.045) * moveAmp;
    } else if (bellyMix > 0.3) {
      // Nằm ngang vui vẻ đá chân (KHÔNG treo ngược 180°!)
      tgtTilt = Math.sin(clock * 8.5) * 0.09;
      tgtSq += Math.sin(clock * 11) * 0.035;
    } else if (expr === "pet") {
      tgtSq -= 0.085;
      tgtTilt += Math.sin(clock * 5.8) * 0.055;
    } else if (expr === "happy" || expr === "love" || expr === "celebrate" || armMode === "wave") {
      const bw = Math.max(0, Math.sin(clock * 10.5));
      tgtBob = bw * 2.2;
      tgtSq += (bw - 0.4) * 0.08;
      tgtTilt += Math.sin(clock * 5.25) * 0.065;
    } else if (armMode === "pounce") {
      if (pounceCrouch > 0.02) {
        tgtSq -= 0.16 * pounceCrouch;
        tgtTilt += Math.sin(armPhase * 32) * 0.065 * pounceCrouch;
      } else if (pounceJump > 0.05) {
        tgtSq += 0.12 * pounceJump;
      } else if (pounceLand > 0.02) {
        tgtSq -= 0.14 * pounceLand;
      }
    } else if (armMode === "type") {
      const tap = Math.sin(armPhase) > 0 ? 1 : -1;
      tgtSq += tap * 0.022;
      tgtTilt += 0.04 + tap * 0.025;
    } else if (armMode === "noodle") {
      tgtSq += slurpLift * 0.05 - 0.03;
    } else if (expr === "dizzy") {
      tgtTilt += dizzyShake ? Math.sin(clock * 46) * 0.12 : Math.sin(clock * 9.5) * 0.10;
    } else if (expr === "teary") {
      tgtTilt += Math.sin(clock * 22) * 0.016;
    } else if (sleepMix > 0.55 || expr === "sleep") {
      tgtSq = -0.07 + Math.sin(clock * 2.1) * 0.035;
    }

    const kSq = 150, dSq = 16;
    st.squashVel += ((tgtSq - st.squash) * kSq - st.squashVel * dSq) * dt;
    st.squash = Math.max(-0.22, Math.min(0.22, st.squash + st.squashVel * dt));

    const kTl = 135, dTl = 16;
    st.tiltVel += ((tgtTilt - st.tilt) * kTl - st.tiltVel * dTl) * dt;
    st.tilt = Math.max(-0.34, Math.min(0.34, st.tilt + st.tiltVel * dt));
    st.bobY = damp(st.bobY, tgtBob, 18);

    const syDyn = Math.max(0.76, 1 + st.squash);
    const sxDyn = 1 / Math.sqrt(syDyn);
    const relScale = scale / 0.215;
    // Quy đổi chuẩn 1:1 từ pixel Retina 3x trong atlas sang CSS px (Chiikawa ~35px, Hachiware ~36.5px, Momonga ~38px, Usagi ~45px)
    const drawScale = 0.324 * relScale;
    const flipX = poseKey === "turn34" ? st.dirSmooth : 1;

    ctx.save();
    ctx.translate(x, y - st.bobY);

    if (showShadow) {
      const shScale = Math.max(0.6, 1 - st.bobY * 0.03) * sxDyn;
      const shAlpha = Math.max(0.08, 0.20 - st.bobY * 0.01);
      ctx.fillStyle = `rgba(54, 42, 41, ${shAlpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(0, 1.4 + st.bobY * 0.4, 13.5 * Math.abs(scaleX) * shScale, 2.2 * shScale, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Nếu nằm ngửa làm nũng: nằm nghiêng ngang sát mặt đất kiểu anime (~78°) thay vì treo ngược đầu!
    if (bellyMix > 0.3) {
      const bRoll = Math.min(1, (bellyMix - 0.3) / 0.4);
      ctx.translate(0, -10.5 * bRoll);
      ctx.rotate(bRoll * -1.28 + st.tilt);
      ctx.translate(0, 10.5 * bRoll);
    } else {
      ctx.rotate(st.tilt);
    }

    ctx.scale(scaleX * sxDyn * flipX, scaleY * syDyn);

    if (atlas.ready && atlas.img.naturalWidth > 0) {
      const frames = atlas.def.f;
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

    // Mũ ngủ nhỏ xinh khi ngủ sau 23h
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

    // Trái tim bay 2 bên khi tung tim (love)
    if (showHearts && typeof drawNoriHeart === "function") {
      const hWave = Math.sin(clock * 16) * 1.5;
      drawNoriHeart(ctx, -16.5 * flipX, -20 + hWave, 3.0, pal.ink, heartAlpha);
      drawNoriHeart(ctx, 16.5 * flipX, -20 - hWave, 3.0, pal.ink, heartAlpha);
    }

    ctx.restore();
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
// ANOKO (あのこ) — BỘ ART & BIỂU CẢM VẼ TAY 6 TƯ THẾ CHUẨN ANIME NAGANO
// (Đủ chính diện · đi 4 chân góc 3/4 · quay lưng · xoa đầu · vui vẻ · tò mò lấp lánh!)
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
    const bounce = moveMix > 0.12 ? Math.abs(Math.sin(gait)) * 2.2 : 0;
    const tilt = isPetting
      ? Math.sin(clock * 6.0) * 0.055
      : moveMix > 0.12
      ? dir * (0.045 + Math.sin(gait) * 0.03)
      : Math.sin(clock * 2.2) * 0.015;
    const sq = isPetting
      ? -0.075 + Math.sin(clock * 3.2) * 0.022
      : moveMix > 0.12
      ? (Math.abs(Math.sin(gait)) - 0.5) * 0.08
      : Math.sin(clock * 2.4) * 0.018;

    let poseKey = "normal";
    if (isPetting) {
      poseKey = "pet";
    } else if (moveMix > 0.15) {
      poseKey = "turn34";
    } else if (isBlink) {
      poseKey = "pet";
    } else {
      // Lúc dừng soi kính lúp: luân phiên tự nhiên giữa mặt bình thường, tò mò mắt sao & vui vẻ giơ 2 tay!
      const cyc = Math.floor(clock / 2.6) % 3;
      poseKey = cyc === 1 ? "curious" : cyc === 2 ? "happy" : "normal";
    }

    const syDyn = Math.max(0.8, 1 + sq);
    const sxDyn = 1 / Math.sqrt(syDyn);
    const flipX = poseKey === "turn34" ? (dir >= 0 ? 1 : -1) : 1;
    const drawScale = 0.348; // Anoko ~40.5px CSS trong khung 54px siêu nét!

    ctx.save();
    ctx.translate(x, y - bounce);

    // Bóng tiếp xúc mềm dưới chân
    ctx.fillStyle = "rgba(54, 42, 41, 0.17)";
    ctx.beginPath();
    ctx.ellipse(0, 1.4 + bounce * 0.4, 15.2 * sxDyn, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(tilt);
    ctx.scale(sxDyn * flipX, syDyn);

    if (atlas.ready && atlas.img.naturalWidth > 0) {
      const fr = atlas.def.f[poseKey] || atlas.def.f.normal;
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
/* tusach-nori-v88 */
