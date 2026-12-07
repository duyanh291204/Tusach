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
// HỆ THỐNG RIG 2.5D LIVE2D + VẬT LÝ LÒ XO 3D PARALLAX CHO 4 NHÂN VẬT CHIIKAWA
// (Tách khớp Thân trống / Mặt nổi 3D / Tay / Chân / Đuôi Momonga / Tai dài Usagi từ 100% nét vẽ gốc!)
// =========================================================================
const CHIIKAWA_RIG_SPRITES = {"chiikawa":{"body":{"src":"data:image/webp;base64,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","w":165,"h":163,"ax":82.0,"ay":172.0},"face":{"src":"data:image/webp;base64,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","w":117,"h":59,"px":58.0,"py":30.0,"ox":0.0,"oy":-102.0},"armL":{"src":"data:image/webp;base64,UklGRjoCAABXRUJQVlA4WAoAAAAQAAAAEQAAHgAAQUxQSFEAAAABYBXbtpJdAHf9hw5EoX+M9x5y70UCRMQE8KBzzsnc7UXn5CcimTs5XaxxwF/xK7VBpIucDoME3WjAvujAYEYHGESVrnWODFnCsGabjJmzTA4AVlA4IMIBAADQCgCdASoSAB8APh0Kg0GhBgMABABxLOAWoRgMh3nBvDnqrktHuv47ZMBlu/5AY4B2gPKZ9I7+I+2b2ffMn+0/LH6Av1b/xP5hfDN1Gf7AFlTWwDLsIDn4HMPjbuatAAD+9F/+7BP//swB918+yF8/ir1BKj6zVSiqhZbeOf8nAd9wMngGLyxedvBkRL3bVbYE1Y9PE2loP9RcqD5+7Uf43+ul3k+z0O3gkIezXVz/ZqmAcI3rfolCVlWSWhr/uTmvmwg36fRxrctxn/dN5S40eLZzQapX8292dc5wD59y3Mqtx78fp0Xk/rdtmv+qKMD/4ln2R0k7DW/wmO9gjhpBbj/fjyCaXu0S16P74hvsLa4GWgLF6TaUXpXdL7FllD8RmCff4brIvuuPtCOnC708doH7kp/nbus9qf3GUDMw+J8zjq5vN3PZF+XC5f/W38tU/zH4QS4t+czV/q/tWHfPf6X3ZCYR2vX3wBjf7u2fKFJcuH0izBZksoSuL52u/FiTkoYHlioXasKCDfXOp2ZrFJ62289eQTxjmSPrKZ4UwKk4b/o45Wf61yh97WScMGJ2J+UN6bGoUOaZD//TAEAAAAA=","w":18,"h":31,"px":10.0,"py":8.5,"ox":-52.0,"oy":-56.5},"armR":{"src":"data:image/webp;base64,UklGRrICAABXRUJQVlA4WAoAAAAQAAAAFgAAHgAAQUxQSF0AAAABcBvZtpucBuS9gBARE5K6Jui/D3npYAqIiAngs33f90K/uqffHYSzXqS0YugV/sLJ6gCMs3XsAARe1tu6W4v7Wiuy+K4ikY5Hh/XvuDkNW5eqvqQoBLhcU4SGrwQAVlA4IC4CAACwDQCdASoXAB8APh0MhUGhBgMBAAQAcSzgE6ZQlrc9PYiv8M+p978er2S5esfjFns8dF/jdIg/qv5SbIT/Jf7r+TvvWZ3HoL/b+4B/Iv5j/g/zV7pP6zewj+m5be1WpMi6N1AOXv72Bl74yjCZPe8lY8CoxGAAAP7//o3f1S3l6W7src+0hPGYE0+H0ubRIPfU1IK4opRRtiznymC8bh/YhQQT/1jCad4JInUu2Tg8lmoUAdPmH/VGf0OSO2+61oMX/0URONNqraF95FHeTYQSoKYLCGD+rO+bV3wRkpd5ePSjST+q/MV/+fo2tCrCLbMe/8g+MIk3grzhbP/+hwg+IB4bSRlUHw+WHg1P/Nv42OZ7ReSx9vdykZkjkMFPX/mHEkO+nAaXSmXNkQFtC1PNMstPjmgv/qKQxP/amOiGADrA7p6yQ8DlrXEbMuXhFOxX3rbZsve08NbPO/v/ZhETQDyK94bhsGPrW/I78TTwX7TlTRfSsY75Inr2oVEiAl9h7x3rjkDjZgmzMKbMtaMLU/uHJXaTmnrR/xKL7sbcls/NP/hJwPLc3unf8v8fkfbzh6GYeUjq9thOSPq/LiWf6JspRHTP+9TnGXkppJL+TE+6nqtNL6R1hOrKgPfqpE1tFJW8wv21X4GwlSGq0hd9fFt0mX2WqFFS5WHDFLMD4Zu37iXqEAAmkkrOa/uGvvmKPjvCm0Qa1lD2pWWTp8e9nk13r38IG8AgKYnugAA=","w":23,"h":31,"px":8.0,"py":8.5,"ox":52.0,"oy":-56.5},"legL":{"src":"data:image/webp;base64,UklGRgwCAABXRUJQVlA4WAoAAAAQAAAAEwAAHAAAQUxQSFQAAAABcBzJtqpMBt/d/8dhRRDkn9H3ey+2j4gJ4J3jWjHuS0bp3ijfGrV2o/5voBvNHJMeC74qMSFILSoU2SrXXFaEyLwNOEuQ7jwfosGni4GXKITuwTZWUDggkgEAAHALAJ0BKhQAHQA+HQyFQiEFAQAEAHEtIBkZXEP7T/ts7zg3YM9T+tfjp+QE3Aaoh/Vfxm13P9c+0nps/HP6NfAF/Ff5H/gfzH/u3IO/rAl7Ws7KKxfzYr4mPU0+mYcg3UX7xwAA/v//A0VIBEqoBYQCfm+/n9fAyMULT/y1TC/6oz/mfA8kJk3d7Jjr/9Ma7NdcxbsL0i51r77QrI43uHiKMA/zYAqhMMaCpnW1KJ3u1q8oR/wT+IKH/5cpOfdnjf/0OvvUsWQjv3Z3TAkI4vZJiz87V2G3fi1GPiuWBg9WV9dVa06e0dfdx/Ky9kFHlblJshKQ0NLPtlvzLq3AN/93+LXHJ/x9GJkmdwTcxmnGP2xGcr62nKkcG59ithfl9kxwSju4m/fVwNcBD8QkOQtc4XRO5WVT5lgPO7YL/8nRuspEJt/zw7HZOH/lmrJnHannx7wAjFOLA6/7IPthkI8EavPjiHmVcIX/DvvSwnk//t0BZ+tZ/uhUcNw4VQIzRCf+bHyw1WTirXDDs7bUh4AAAA==","w":20,"h":29,"px":9.5,"py":12.5,"ox":-41.5,"oy":-14.5},"legR":{"src":"data:image/webp;base64,UklGRggCAABXRUJQVlA4WAoAAAAQAAAAEwAAHAAAQUxQSE0AAAABYBvZtpJbAe6SuYUUQE7/7XxXII+ICYBLIhoQtQ7RVRF9GTG1R8z/i/hUdDYAK4EVvAZWFht4LKQXpHqQ51q4ZSc0MEBdElIT0k+QAwBWUDgglAEAADAKAJ0BKhQAHQA+HQyFQiEFAQAEAHEs4BdmYxRJ/qGKP/Gn8mdKBjk/tV8ln8g4nTUN/2n0Us23y96kX83/vv5TfztC7EUNxFX2Cur7qmL/NVzyjYPH+FiKAAD+//8DRU9FdHN9f6O+ZqvfnmJ2s6HMwWrxjOv/gy//0PLMz8Jf7r+HDx//88G5N/5mgMvj/72rssW747//2v3/9RfnWd8iQSy8PhGTrLpqBxWB2Vyu7amAFX+y3q2P/k4r91wv+Fq/7MPYgJwkXa1r/qAVsphvsozf4c67ltIy9mqDH2rvw4lwcV8b4SEebqyBVussafpEtre/RC5BS8BN2rw13qwD+E+x6n2YPI7sfKyLivK0Rdap7sxQz0j4l5v3dIPZfSvrhrIgmQXuk9Z7f+KXq1Fs5/oTdebGlmw+SUfr9+jyvN3y/8g3KvMM/2AKD/T9K6df//8H98wt66X/t8C+7vV5TL96kFZZ5jPucLWdJpRzGHTZHyK8NWpGH7J+4+oLP6yqCHpE48YzChIy5Tyo/Odk1KAA","w":20,"h":29,"px":9.5,"py":12.5,"ox":41.5,"oy":-14.5}},"momonga":{"body":{"src":"data:image/webp;base64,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","w":160,"h":178,"ax":84.0,"ay":187.0},"face":{"src":"data:image/webp;base64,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","w":111,"h":56,"px":55.0,"py":27.0,"ox":0.0,"oy":-102.0},"armL":{"src":"data:image/webp;base64,UklGRnYCAABXRUJQVlA4WAoAAAAQAAAAFAAAHgAAQUxQSE8AAAABcB3JthJNBLg7++Wu+SeGw1kJICImgI83TdMsaiZHmuWD9bIGSJCwWtYAiPieu+a0jFHNWvOWbK8S+Cb+E5KokeCWEhAZIjwFHJEADZKZAFZQOCAAAgAAcA0AnQEqFQAfAD4dDIVBoQYDAQAEAHEs4BOmZJdFkgYi/8OedZ9YP2ZywTzD8adEB/O5sX/pP5Ea6//OfZn8Gn9V/N/PR80f4/7IPsC/jn8u/w39a/dfjN/10DWuO1m2XnP4YcGj4AkXbvnnRqNrmJ0ICAAA/v47b3b9t+FzZ4l6MY6iQC2EqicKgH9/r4HPT2DgIf0W1JrrR3q1usSHfCDk9ZMjpoWxCGv8dtzqIouWfGo6Vx+Fob/c3LkU5W9JAdAEoajWceQuXVVj9gWG2YVQvn3pI9clwPfsD0dVGhZn1w7kDBI1L4NhT9/8GvzHcPh8MntuH0SJOs5A7AdzcKaU3mc5Wg1o7v8TQ0KsP+F+//Z9g0hnjmPWY/1fxww9Ql7JZfNPd05AisUnYAjRiMsXZpQTN/0P4p6J1ubuGwOAiV05pUwzKbBu+T2qO/AR6W43X4WN014qjtWrFi6wDO8Y2lJlCnFXAgnCECsDDwfS0rqSNPRB6RM5FonHWbYFgoja99+8nNPZe+SWPeb7eBZu1zG3//puwZp33nwr/y8Yf/GH4Nk0p6bwrAR2a5MhXvNzfl38QPJnSNHBOTLCcFx3XOxwD+n/Ftr5iga/uSoOd7//6zC2/+CGRMG7L/gFBIBXn749kIpf+ysiLJn0EB2y8k3XGyDP+4ybdfGcAAA=","w":21,"h":31,"px":13.0,"py":8.5,"ox":-52.0,"oy":-56.5},"armR":{"src":"data:image/webp;base64,UklGRhACAABXRUJQVlA4WAoAAAAQAAAAEQAAHgAAQUxQSCsAAAABUNy2jaP9l05Prv4jYgJYLiLSk7Ih/SDTNTLlGQLsI/6LdzGirphxAjsBAFZQOCC+AQAAkAkAnQEqEgAfAD4dDIVBoQUBVQQAcSzgF2XqIZnz6LbAcKrkyvoH4gZ8n8ZnpV/yv2ge0z5Pvmv/me4H/Hv6X/jyfBNV61HErzG6fxlvSmT/lxqtQAD+//7DqJha3s0hWI99H/bfwRLt//rI5eyof/1ONy3EF8KDjCrtarOyq15Wl4fPqRP/8meKmCpUQfSQ9WGnf/r3gmxYHjBcHOF8Wio94XvH8QvLynE/7czkTGUXN4P8DILiExfk/odnJ8Or02WUefx8Zswz+qrn2V07uDkLRli7euPfpU+yCJMbpyQEPQ5WRfrZNhMS26BXzGx///u4mN/o7Q/e2fdv5lj+F+W3EGd9iSpX/ZvKiqsFelJjwoPVVnomN4/7LzZd2/LwH4bgYZFwsQxyaZIfaq/Ftr/CpfL6NV9jqAP/Sw+FDYIVXYtruXpj7o4pPLbBfK6XUc9az8you31Gj9v+z8eVWJPRJ34Xr8bvhbYKcXxg869/UUXSDBJ3vR/ZgRSAEmd+hN7/+VMCu2MxGft1D2t3/Sxv/9e4uHXhjMHvEeJ2VuorLd/cq3ZuGv59zWnhRDDROMN2+miEaf/19MAAAAA=","w":18,"h":31,"px":8.0,"py":8.5,"ox":52.0,"oy":-56.5},"legL":{"src":"data:image/webp;base64,UklGRvABAABXRUJQVlA4WAoAAAAQAAAAEwAAHAAAQUxQSE8AAAABcBtJthNNBBSW1hqPAMg/Ls37C9z5ETEBPLmeHdZ7y2q9W+1Xq6tudf8buK0yNLOkRTEnChoJkcJDgSaQ4CtSFJAaKqzpFeaIKCCdlhgAAFZQOCB6AQAAkAoAnQEqFAAdAD4dDIVBoQUBVQQAcSzgGJ8F90AxEvI4mxPxdnGb8gPEA4l38SddF/T/xy6Ony7/bvcF/in8u/uf5fcLMtzXGUgm30APDbT5j/45fJQPf9O/+nAAAP7//zLbquW6dIvbe4HHGfYy/3uv70g/5zH4mo7cqojLpTKcpyNf/RTPkU6ftd6lQGi9Vtvnnv3FD9Knln7RwL3v9tnyucf/OZTn+eT1f+j/+9OwddLUqwJ4dPtDrggVPwWty6LB0UqjZblKoo9/91YTbzjzuMQhNr9BWd/kQ5yH4c74/o7p714P2wILz/PSz6ibtr2b899GPpxRnoUX34+egzXU2uU1WgneICTnTT65mdmkQ13/UyVHOlwaj0nsB+r8Yf6F+fw5+fp1eGnnYPC/3NfGJU+CixZxP+PuCA9AWqaR37mxbd+KXos6cCwN140dIdAZw3PxG5G9C1/2UAt6uXYQiXY/jeErh5LwwWm67htRNrya8464aQAA","w":20,"h":29,"px":9.5,"py":12.5,"ox":-41.5,"oy":-14.5},"legR":{"src":"data:image/webp;base64,UklGRiQCAABXRUJQVlA4WAoAAAAQAAAAEwAAHAAAQUxQSF4AAAABcNxIkiKlA8vMcOzCWbA6//3Bnl7ed0RMAHO+/0e8zZq31vTWS++x073HH54IuI5ygGJUDjDKmgQH3HENZOOAboxlAeGYMgXSTOe7AAO6F+L1oUIeULSYL7iRwFMCVlA4IKABAABwCwCdASoUAB0APh0MhUIhBQEABABxLOAXZlBnReKtgwRrn8Jeeb9VclA8N/JnPb4yf+OXiZ8RnqHv6J9nPS49pPYM/lf9//Mf+zcgB+rqXta0GceiEHz2XaA21D25zhqGiTcAAP7//wNFTqax4ATmw/KA+I+B4N7Oj/q7Guf+Qicf1gnh+/53dDAHpln7cGaIzTrNTqIoCT2ta+YbG/Fh92wN32Y3A5Fag8bZlTTB5QyPFPqsiDHdsNbfcyPX/6ZmBdGOwST4T7nLKCMIpZXDlO273OkGWhf/D3/+L/cc461fvPD+JZOePpaJPUf5ZKfwvlCk+fcU9XTDS8eBwvrJLf59O03bZYCJE0gkOEEd7mS7J8GGhq/t2yhFRSm3GLLrKRIWiT39XrFJpDN/8mGrjNKNVec3DQa6DGGmfiHvCu59V7vTgTHR+YcPqAXFHn4uXk6qRhr80X2aA9NFkbEDc5aBBft4dV9mrpRyyCZ2fwAV1uvGjP/adcuCIhUbdQFRmex0rCALnawupLyb7lXXqvtvJ++TYjj8JfVNsgAAAA==","w":20,"h":29,"px":9.5,"py":12.5,"ox":41.5,"oy":-14.5},"tail":{"src":"data:image/webp;base64,UklGRgQPAABXRUJQVlA4WAoAAAAQAAAATwAAmAAAQUxQSCcCAAABkBzZtmo3K4HPzCj4DJLMzGwnYOfkiPfg03v3bsEwIiaAu3rHjXT/ytnBqx56ZKlmBzdFO3UrktS0g5uSnXrfTaNnJoNXCT9/EhvDMAK4IOk2ohLFkfXBcQ0kKa6D1zvVa7S7eh7RWmpAkR8gQHt5BZ1WJJJE96wp3egwzbc/VblqdSIo1/cMleyyGwHspPmU0QopJKW+Qrt8C2NbrqV3sEeYCpgwFTBhKtw5gyAU8i8WZqS+HY0Gbl523Oisnhqhve+40bKVGqGpbWdm5yY9QlPLTjM9QsNOY3KZgE4gMEkUTjsyEgmGSUXM0fJ4lykjqeZEParCis6hf4zi73CiAfXttP65mY7cXDXdjAdHyWL3zjOxgzN5zNnJ2lH7r5vubzf9/wdkssFhEyPcMDTzZI6Zm5Kd9hHyuDlzc7Uyc7XFzHxiZs6xsjixIz/y07YznByQSY60UOHFjZer+RQrzzjeQbvtZsTRMvgKNy/sDD+aaXCigfcnKH4ybkTDTS7jhhMNzLwgTo6OthkxN7N9ipWbNzUSjOsCM89qbt5UzLRv8NIl4XhI/O6grJ2cHepeSD6O18DKCgNSjOIX6UYwwMzUTg8zo4qX123SD6tXwgxBBkXwqVXMZIgwnTFRpvDlOh+Fkl80iTOxVZFIlTCtNWbi1ekvdvCxFMDABYUJH3aillRu1A5YlAD2dAcWmtkcZHdqeGyMAXZKJvZWKEvKG2FSRNxfAQBWUDggtgwAAHA1AJ0BKlAAmQA+HQyFQaEE9qu1BABxLKAaLwmRhvnfN3sX+i3Kwx/bDn09Eu2x8zvmk/7P/Af4D3tebv/QOtv9CL9K/Tl/bv4VP3X9JD//5xX/Ivwo8MP6B+G/7Feuvjb8A+sv9I/2/N76D/0343eo76y/avx8/d7/e89/AC/H/5N/XfyW/KjjNrGegF6y/QP8X+Wn989M3Us6mfcA/jX82/s35cf3X4m/x3gmfbP9z7AH8h/mv+U/q/7X/3f6Vf5T/s/bl7Qfz3/C/8X7ffsE/kP89/yf95/db/Hf//60PZV+s3sk/rMjLZ/V6omJcodszA2IO53+ViT7IWkaNNliTt0CDdvXBEOsuMs8UALsWka0Y1ig2vvVPaOCIR1L2XMHu7W8Cwr1tThR0BemhDSXH3jrDXE80AKYASnhZvxi6DUht+PTnsaIg/lZKBxajB158vUq4FBb3b2pQkci93K+QAzNCn8sq1NsigWi9FzDweGsNyimOTNnyXaoeFphfgo4O0GG/w5traWf4kNNiwYZCfhxZqr+XxlvYXG5/baYEGmHE5Ha4prpQCZgX4Xpds2eqAAA/v+PxPq4BKVX8ef/lUbFNBxbydXSrTyVW2Qb16bAM964xoa8v/i5P0UOBFmtSZn+gO8uA5QwEnJMR+BUAuX/+ULgNBIoE45+VNwsHC9f4f/Tkebyy0JUNDlJ6kxeRXfF+9vNhTjrY6hD8sr66LEI0LRTvoJV3UZKy4l9Pqag2RBGbMRzMRj1D7WTwP8S57hmV6uuBhs8EEfn8iA8g98oIHgQp/zLjXF7/l1gUSeZhjROxuLrmm8XJwDSTzn7FG4dSRhxvqJokcXIR4Q2lOEkXGIMym9qGk0JNg5NRDkCbvGiXxNE2+6dDm9MWhhhCEvjmbS+z6RHq4EYj55gPOBXMUXS9NfeZtWddlILbzBFfCCxEUOw+Unv9ilj+SB8qYCkO64AFnK6Yv+DDoiprssXmj2D8O3/Z/+lZDDrMlCPqZMlpHMTd71LuFzzvWireaKhrNtQmLIb8tk9l64f/hZBEjhNQ34Xdbt/Y9b5632gwn4KF58u4/WAkCPKjSqQxuOPkwXXawnH+ReYUrUfcT0porq+g/qOiwjoZZe9El2CFkt5/SL4sFLC+tUuCRNcSWvbewIN6Z3NBZAJ4TDqbRQCCvK6eQPGszh8GvdFNI+kQF2hb+UBdP7dpcU1KwuST1tf5h8bBqKjIkVy8uMta1zB+n+x//p+kNCFmzHmT+TvL7oJ1oMn7rln3vqNgMX/jlyxa2e5jfIErWtkpCUsnlW1EyUrOe1VHjO0Bo406kf/PCRCJ2pi0Y2jEBPQwDbGDnY8ROskv43INwqrOdKfRjPRfqTxYMZ1xbTEtRLZqNZuLmfd4COd5z3YhrSG0C8LIzm5X6vkD9j7yrpXtrXZcVka1Sllkc4eu0fPjAR6Z7DBE0MNnQaLS8HFll4UkJv8NP2tGZPY3sKB0ACFXtcImumAb7NVEzrEOqi0n6GT///Wxgac8lahKip+0i6oMIrWQaSZxBTdpD44U9wzgs/RMoQTGmeUJwAxZ6oGHJkYN4MtNklTWCGQZg3dDZXw8beCbooRPX1OY3ix7XdRiaOwXWUVuIbsoouZk4BxMDDJhyMDjvP+2282ZjAmGLUvEgH/UHeXZhVmraRvGB1RvJ61/KUG/tVOMwOUGS3daTVHz5TuqLvKyaUE9uL0kMwFcgrzzkI28nVdXEYKQu/xWvgp0G8RewBqcJn6jwyrhOCwJa40+ZSH67JX/RDKEIVFjzzDTpT481scGAjHhmQEMcsMm7Sj/9QYHvQYTl6JKAKGZ7n7StlKAX6I6ldrlsEP5KSCPgAQhlo+O0Gk16xf2H2MtlluNARBLLj0LFheLNEHgbxX/xV8pex7IRsbHqdjYj3zmDJ1FGKioWT2I5Hna7vGEIDCldDPBLLdFUL048G3cKBCWlZ7/zS/MyAg7HYvFRYtSoXQr7rT9g7gWxMuu+H7v9Amwfsk1JD6eDeVyUTnfZS2crCXys8Totz/yCJrth9H23sEumPFwrPLxOG3qQGeGHdxkpMXWbfbP8e+ta0aa6lNvrWmv+vH6wvfysCpzN3xRIkZL9RMhwnlPH+cwIt7cNel7SELNz5QgqizBeAW1fJrTVKl5hY4AdFudfSEKX2BhVvQ3SQdV83PbXaiZZOpmqXvjW/vRTTlIsIUgP0y7lWZYQt7V3raNu+6r+BZEDc+C+8rvhMwL6N9beThdMs5Lg5gBU3x56fSTy6V7zxekCZGGQAO/Dzej+wPJQ1XSJnGAL9haohCbz/IhBijfCJ5daek891dz5rhnUZHcm2HayFfSn3SEO+uJKN8aJ3eHqWlF7fxayH+GR3p+vxeml8Q/StWYtkUTj2KoBsinUdx38xpTMc9fuFSMYv+LOnSpPzNswIjlzEZOcqC4TtK1AWNxlA1x9/mBIRqzEQf94fy31LZ/t1hVY4IKtvUW5Sx0uWdmTBSWshAa8F1PlqXcy/6EoE42jEplw5h+r3O0tJVqI51Twqo4WULNeGiWUJ/uq3pqGb1nYbxxGQUdM/BBrG2FGJkTBhFn65wjKJ47myEy6QVnkeeQ52PiwVmkiBou5bc5OHAvxKDOrv7LnMIBhMh9XDwvoLRQZB3dmkZMx5sWJ2shD6k4U6K2skANSd7SGs/HaUwp1lY0389ixbTfztB8ilwmGzX96B4X4DzSgURcO6zc/vBx5dgSKzcA2YCzSDLjMLO1OLYXYrFriAInh3vCbEqJnjdalkhX3JlE7fNvhVYcfKasjKzW+YdSvIrhadOX+N+C6sFzF2C0VTy+e4ZCfWumdH88KNUUCeSThMp5JOEyrtM+uedM9WPUQl+X9dteyMnuzKAkUfFPM8p/xFwjU74JiQVCyZSoAML02BesnBX6tcT7n020nNOJYiw03rm5GoIMZXYE4XdHnv5YQZUmIKkV9TxhlFcNrn3MbGjcOmecLQA0fvN6+4d7WPwudxxuPSkD6OyxR/R57oOTwvx9gKYT5sLOjyUUXZSi5A8TIZFAb2RnSSErsdXi78NpvkdMoONxNLd9TQju9gj8kx2ZhkpZZqxOtSdubk0y29ABpV7scvkJGv6jlajTE91iS3woMNFddqMxbPDunPcndquBenT1ZuTRuf8WKWF71KLqZ74M91xI/3Xbr93/ZjLlnriS2WiqlRNjDkxQopRMWP09cyWgG/Mc6ACOouI0hmuzal/EoGZK40eFeupkcsgdK7WftFfjQ+lrY8ZGFOXprUEneSZHfLPCDgYtJZGxGbcR/6dWTsEqes5I7xhQPDRvwZadndQ2HaMfbgQmqof00Mg3UY8zg35oud9dLx+zEQvRPStHfpVn9DMTUyl3xLnQbotCea0XfDwawmFNnWvI6e3N99opKxgdNB1vzHN5qaRzoOTAWp/CdzMUi+Yu7Oco0uDz+bayfm8yEZw+N6LZiioCiyvTcD78o+h2iXKUwsHaJbt3Q6869m5iyc9BKRtiWXG1xndBwg53ACk+w9GzOTCgY55O54YrLpU2Xj3PdLiMSgC84SUhUeCv9/zFpy9OFmqOLQtZnK5fmkyJvHiUzYGWuE6VFJG+WNWslPX8ocUMbNaKrz/D2/8lEKmFhguREkW9qX/KUkUn4Q0v4c3t+SniKhxnlFvqph1PU9fne7akUl5h8Qmc7/th0wAZSh1a+/09wXFMqebrV11jyvuUgrESLWIyGBzIAyL0nJ34fhbJTUuj/zHmWoNtDz2XMKZ9X+ZUd5vvyv6PxIx8nfQkM/FmzJyV+DLAKc3SuDnaImKdj06zsGRr08SAH697Ww5JdVUe4nZnd6//GgPGHo1SyglCj5M2+qhPER+7lqKa/UvxFdGMoq4UZ6cPMEMH+OpU/xYB79mD/D9i7yhOy4daJ8J6MiDiqB8NwwslfbjUaYWQzjXyYAYgwPyNGRmGQlv8P65KoRr1veUHfn2iCbvXBv86XoTjzgrYvI43TwyafBVtUsqTr/JhTzb7Wyk8v4NYDjy+YrzGDUXssY3QQTbzvfQ5h/iXoUESKmRnXmb3Z0uGNZT5QYdJu4dNE44nOmf8+Pb65mDSpXLWwMu7+LACnFH9bgUQfD9Czu5WxYrNnR4NoaxRAn/QDORxd9OS9+07iPYLaQYA9PFlFjLv8qhpNoADBsuIRp8GOucVkGZz7zmNd/h/o0CUOpmMBfM6d3tTfFp514dLyHmchNhYkNHf1gRhjt54T1Kh4uM4paIUIblouWdsiH96EVfLtploQP7FL/5CXU0SkOayev4+YPTYI+P2gm7KjeW2XuL6N4f/zlkAAAAAAAA","w":80,"h":153,"px":10.0,"py":123.0,"ox":48.0,"oy":-46.0}},"usagi":{"body":{"src":"data:image/webp;base64,UklGRv4TAABXRUJQVlA4WAoAAAAQAAAAoQAAlwAAQUxQSB8CAAABkGTbttpGZwLCfDOGmZlaGUbNfxyvyLKkr3eDjYiYAD4PrV4VrI2uWZu9KAD7P9mJRdnDjLzLgnVpv5xA6JIjwDoYRtmsGw7uT0mtq4FxfM/PxYZ1e5lzcxvVDoV1fyDqHcxJyljGJOZmyjwOzNXQvgFP5i3ctmtKZg4vw3mbluY0oTVjzG3aOsEcH9+2Yp6a6+y2oWfOT1uQmPdpc6n5f9yYKchFE2+YhhdHDWyZimR1XWE6UvMhpsS8HqSwo3qGJmVeS7bUwpjWMDY1WXsfk7O/1sueHrYWJs/boSLGRpWtS5N0TNVfaGJcVDg0VSr29lQpKgxN1groEgQarTJhVwyVKf5XKNNPAcOkLYGdsTbpBXCjzewR9hJteISAONuQD7RJC8C03UCfnkD2YRQEsq9BhUB8kgWB+gLxeTYRqBCHEQzUOQXEGSIPk3/G0hR7wCbSjAB2pQmv/9APwnD2nwm6MGLlhi53K6aowoKVI1W2qVqiCdV7fUVOBtWOEWQwYm05woIa1ShZ/1WN4U4NLJAioeZCiDl1D5GBu9ogiDCZ0WCGBDQuAC30blDcNDdn4psNaK1XtNsn3h14hD5E+AFBlB8OvFdwha8NOMLPALjBVzDAA6JXZ4h5GdFEoLlAuFEKhEJ5TJkXo5jwYiumgRN7RO3EQiCiPhJoLBAK3eize6oPlAIVAmUC8RE0E+jUhUFk9+vlt1nROSGyj1IAVlA4ILgRAABwRwCdASqiAJgAPhkKhEGhBJahfQQAYSzgGpFFy9fSn+N52fKvbB7WgMe6P0fmG84c7rxbOnh5s/N99OH9334v0AOl0/t3/a9IjVSfJv8K/BP9hfKD+x/jL+5frv4cu/36l+uf7u/5/4x8s/Dl5G/rL9b/Jb+y/+D/Kezz+Gf6wf4D2V4AX4v/Hf63+Qf5e8fjMl6gXrp9J/xH5T/2z0ef5X8ZvcX7Cf5v3Av5F/Mf7f+UP+C///1p/nvDR8q/wHuAfyT+Yf5b/Ifs1/i//p9sP9D/s/7t/lf+D/hvaz+df4v/af4r9w/8V///wI/j380/wn9w/yX+5/un/6/7f3l+zj9p/Y+/V85Jon6nAmUcWu/7f/8J2HenAQTqV+l/A6ti0G6pUcaVuD1QsJ5fkPZ6PBBH+X27PNlwx5tL5zkLqndUCGhEW4kjjOU7q1R9mSIYPJZvXuVmNVcfFQMBnugXwjc4efCyJv6w9UjOO5Li5ld6KFpM+1HOh/xyRrYzB+T5B3QHeusOLg8vf3XYLzlGptDDtUs/1eQBPVfHEwIE2TEqQlKtdEA6MWjJD0Bj8aZe7uBftl1BkdZwQ/cQfmtj7SR9cYFVbbVAmKz315c+MwPFf5nF63aoLYNYrBaCLa246CDnkPhJjP7xTOdOI1j02P25SX55BAcC33HlaLvmmoi0/aEo8tOtiNmuc+CHUxh3RQXuE0zkDh6UboensdmwcGaoi7/krXFs01axpjTCs4tmFwnWG2uRwsuuEvDLK8kWcyUAAP6xH///8NN9LhwTwmPpJDzfVYhcui6ObsNXmn7RpGbbXywutY0dmmZxAXR7If/gab520mIIcKvQso22sMiZJJrVWmJt6VvNjP/cRCfv0mQdYXQNszUJeNw8C2GPzD66WzFzngiO7PkfieR665qkpmyVe36laVO4EnLA0ka4qNIve7tf//8PPg5TX6PCJxm1U+yVuJbiseHv+xCH9nQWqJBR035YYeVEvHGwYnkqMoVuzyziGsRwwOVLcj5VJGC4QO39G7WveRcbqJUkBNv/u2the9bh5oxjuVw+JL8gr1tAIh5KGNsaQRrFKTkCMkloiAjGpEUxS/nzjVVn40+WJuKn5MdU5TffDx0kHZOWHUoNfJpgbiuGt5/vfkWOLTLc8KQJqX84DsaEvZ05rqmWtzSnMiuLl/FMDhgU8i2EYH/V/p3Pwr9fZn4md0w5oH8rdfz/1/4ybyh11fyT+AhI3CRudSawj5XMupOCJ1atFLGkbORrdEGC6kQsF5swyz5UhhW8zvtkNQ41hHMIemPfzpDmBO0Jvbg0rqZx8JVn8olZJRmaQ6Ll2C222U+jTqXtGl/eS1Fn8wjumRFA57HYhjzMhJ7OgvCwWiL/0qeOuj9rWpi8jcFrWoj8yr18bCkPOSkptXfJevrWlbJEC1rSMl2a8/JFvRmwoD2eHl3+jC1Pk6/o8tA/ihRrK5h5uMMU2i5WCeXqZPuOBYSuSQsAfuUE+TdS3WesYMaJ60gIAXq2IfdndznLVVpNf9EvSeBPO1/+zuQ2ieosfx7Mnlbj6noZSWc3e9roit4XwM2NMGGGuHVw+Oon5KJFdSmS4rRTUXaHFn5V4JRDg+0I4KN8Og7j///8NOB+x/joDMPfaDFYyMEl9oTprq72CZz7IPpg4udmWuNdmnU4tJ5zJJ6wHizUSijOA+IXDPtQETp8XaYH7s02ff1aY6tuBlVsTm1oe+BBGn9CPLdKMhwogQCzqb4Rdq1bDVpfoK9nn/GtdXxyDT9WjpaU3vPL/177OUvX5YTe6sqOqAbu73Iq8dOwQbQi8OgpmzoVKxD6QA7im0KfRBFHkZx++iDhRe0Ww6I0GAHd39qlLJKIFVfIXFUSeWAHRgDceby88uA2osFECyvN8VPMyE+FqNib+AAKpUpgxbS2wd0cPy7JUA9fyCZykE3bz5bH9Vs/J9w6PSJkNDVaEIRp3QAauChpeVtO+PK+heTMftksPHSCnET+UEFPHc8a4a2Y1xUsSAuazV8DfCiUlwgAg73Coji/EnLv+vBb8FpajJObfTuaXpVc1Sidvd2SRLrcBkQaFfSbMj0Cs5bKjeFZm0klyjIzsFYdqGVAL2EI7p/fDkWlaSd5GPGE5rUHQbEIUYEhpGyWgktjZGAzF+VdW9IM0OLogTZCACjOP0jp8Uahr0mbjG2BcHdQa0D51yrP0+o86XMLd61D1acL/LbhkvUoplvorulZtzeSTlV/DBP+2IABLW+YNJzz0x93GWSPxSozmpA4EzuAYBvVK62oK2ECaBVEEGO17dnQLYvwGS6LZU258sWXJpaCNR3mmegnnJoVwnPFOY/c23yyA3sZ5VvRPU0ruR/Wn1RpnS2+SMjC81qhEeNoXBmX/fHDUc8KGUKmuqH/jRElVkn8blXmLLUgIzowhWqjacig7VXYwLdS7Vllq2w/FTYJMoS6u21wtoIkGgm0w1cQGSbZUYRcjz0oz9a7+N8gphHB/apbwXfHB+bx9gY5nKI6F4DU37Z4RD6Fh3NxtyhX/IzB+gXr9X/HUgJqF9739VcUZBntia+Hoi9szutY+kJw55RQhcukDQrKpM5+erbmrjlJwAADcnC4NR1Xil1mHraMliPCdKFab/TZBPfBzn3aaW8rdAvxdoOAxt9Okt5fud3/qhJUzHiiMNssAkn+H2WJjIiEWqT6EPZ/MGVOznGy/Otx59j9KusPLwbE2VNn1N/UH3jMg9WfXeNPWGI63yvzzculHT7J9ScK0r5hS2mnv+RvXUWv2gE/NyMQkiq6jofgYP0noQe8NKnBM4vh3d6MorAFu1x/gwjNAOyW1eNwOR3PqvvAVXudvphpVt/KRk3hor51dJfMmPzD/Xop04t0llxv5abZ9LX9j8HPlUDcmJY/dn8GslKSjiOMkB7iTffMON8CVQunvMN4DJRh2Bpa0t14Lj2SyZW4AAMEAyvNYpSS/qt+04tBH7sLjhFrjE1oS1lBYj6h7k5/m4lADfmLkKOP4udQwp/MLaGvqBTEwvFD1O6GzO5gUyNurNuCmF7E4tQIHSJfhCny4Q9PM13RwslR6ykC/K+BEAz1prBpiwfgAZ/TuYDHrE4PTwFqQqS34HKGXAJdiJ+LTiDBsCKzXxqiU2t7FpX2XOk5YdmhkJWQ2WIUPb+3bzcA2PKNoXHaEuv5IdJwmAMtUl7/qtSZ24oWvsqIwr4qeMgeQbeFUdSnNKtjTlyDL2jgpP0u5qsB9ZuwED4yVMjMk27sd8j2+pxd9561o1MJRFFCM3tVDhJvuAs7QG1OHeQQQCCaQzzs3/PdcFwHUe4uHftTEO5Piabt0v9qRKCOdYwh8+ItvOc4AHCE4pEPzTN2jgYFJ4AiwfEIvSQVCSaVjMWfQgz/8sZ2cfbhAsSfEplXg5nxmdk8hSXbzdi/yvX+V2cIWg+QcOs7knzkjUR0lf92w4YlLPonTmdhkxQSrcBYBJDUhwKilJ9etofBApifQDviF/9YPbENVGEnIJEGn/mUamg556hVtYn++QvGrcFX7ZEytWsLp90fYNZXbJ1CFXEGO51V9FzsewwGKTBvFZeLUoWr3ye/TrivlRAof9g63xE74BlUM+n5huzCMTyqHOdnfczCoOLHVcFFd+5SGpDMCQ8h5TpUXIzFRUQtg2vcvdvWMj8Sfk56mAf7nv/QQr5C0HARXrAzslvuK5PYNMpmfLaeZKNJijH24iGFNdRlKqyLzYLN3CBH6PuGjJmkdJ4mUx2hGjgb+M503J9iHHYBxYaH3argXtLSbCJfOlaftFGrBSnC0ehEOWd0JRdOAdC2s4xEl9OppvZYXKoxC59yIPJFdOYYP+tSvKwxg039Go/EP0f4xAcQMiTFKDqZ8owcyFsGuKfft+pIW+WuUHNGZ3hqdiQAxUPidVGRAIHgsakEl1i3qF/XsH/RnCAIwADNhOVAoaKKiJPeL6lp1zWDEXGBLhv8y+4FLyIQbl1mh5RCMNzOkdT2jrFnlbkB8KD5KPh5Zs0oR3yLrAsWpsThKS+CIKEvlc32kmTtADKIpVZ1lCOWiDsOLxOFD5vhTlpW3VcmQ5y42+tQEtM3T1RKTd3TFhUMaZozaZA6ca30fxV6CoPavGBMJ6BD08e99OC/Qf+CSjebbBbLL62DqAIC5SJ8LgjhGpGDbzzoVs+novd+Dy8U7PwbFqcrRvRw25p752pSx9310H7SHzD9fFEaepnuPjlUOoW7ayVAoHeMr+tFM/oNLuMyw9NlC/xNDH/6iAYjB4GY5oj2eRFXLQHlgFsHt3c1K/2mjkxLRVtLZ/kFVU3/kFHFGw6n0Vpno/uP1Rz5eQ/7gg97xPM+0LXhFk0+XFn/VI1+zmosqVIL+ppqgsur7kpa4Uhzp1dmOBW6gx8ZOlyOEw8EE0IKdUwZb96b3pOqfxPq//7QXKczus4iI0Ov9aru3fFnum5r4rb7sZ3P6M0oAQFIxBjybG8bRxNeQ4ViYJgRABTjq6q2LHNxueoUvIz1Uyhy1y+yJ6PmD92lXvzxu1c/vAXkXyesgb7LwRmBnbvSZsuN38KrJaqqGRSX6fGEZnqzldjVLgA5hh1J09RJGYmkFlWAQdLDJ9lD8GufiSJYKBX0e3YKn1JnDWsSnBGOAmuCo/6AsAL74UEoL25lR57g8ABmQTXWuXUU7beOh9dx9buRkGaa9cgn0lnjI4htLOE+ioL1736s2eeCwD1jaQTSohtAB6eXaxx7FuKjl46M6IzYajFz0gBy3+XATGlHZ33kRGikMa3JXnDtJJMAt3VHeIKMK3opdXzvJRxKVfGF5F+xSYd0BX/Tm5MBve9hIPcDrW1q8mD+/J7MXbFI/2W7UPvUUTh09p0S3PAORlmGA17BxHVQtsLGFZchOgf4+lrIpcGb8SrYTJAkPwr/qeVPbnQP/XZU6PKqERP9bLR+Dn0n2ftf3exFF0n/VOhhfnCqu9IicX5Az/5WqPHY0OPaELRmj3WDnoThsXBAx5clAh1rCSYN5cA3OYLkvX2ndrXzukrVkQKsD14FMefAIZPdsz/dh9miJ4LXzI+GkPVs1f/udDrkv46UTgOvASrJZvGZ0pwPLOSfAHfXxlnt4ZS/+Hb3wII6ucwdEj8B4nlMq+v24DNMD7LtHqkoCbgV2b3pcJ64+rmHnCzKOnJns22mk8x6d1n76V0/l1vafSW8ElBl0axUzfNCY8p/R9CNiTT92QN9VU6cnjMwk8NvuKcu6HvaeVIash3QuJe+TpsuR1aRMTAiotL0M7+nIJtJyHvtB4yKTRE8dPGfWtY1yRC2Fgdry3DaOVDmap0GurWplf8sDNf4dxXd1eZtoPQLva30GFVMkbgEbgLvbDPkx6lIWHUUSR84tjiEH/hZMty3DNleImAQvt4Z3cVvlf5jdcKkQZYE+6vfmL8S39nhXNn49k3Q8r6gnbO2TsKx9IsaikqTm/nl8G5HEEQaecLT9ILfZyw3uTdvQXE5q+kxipAdA37mqOEuicyZhPZXZ54I0P4Pq4yvk2nUf+TyuedaGeg7uQylJC4LP/6K8kJtX7eJ9ceVFDO8qcevOh3u5EnIC7IkEgIfvXfSVlsgqoChZmSoHvxbQly3/3e6vzwrC+eEWjhsUdzcCcnGLj0fbnY8O8aFTocEubWVQ0726P+hS5e4aWm/y5EImIfzIzSJxjuImt6jdtq7PTvmYK+5f65AgRTQuIXoGmkdswBxBx9/JEUG0wsL506mpuvy68Uc+eY3xig8k7VWOfCVRVwSEIteEXABfmaBoDhM2msgr1QD1H6570Pb6BvCG6ral2qVS/NNTPdhgoDCWhVcMkTEVa0qohyIQU4Gm3Og+PCjm+T0edoiTEFVNjTL/pPea4E/CbaKV3vcUitJgTVRiLiv/+d3S76BgXG8nvk2GalNSbUS/y1BbGDqVPpEaRny22Xl+NXDk3ucNRhokKtK/c8RhWR7B1pxMZAMrCbyCAqCSS8wjqEc+bE5PBzxbfrgvdf0vDyztyaiSwdEKfkw5JJUi2UEcsm/DMepOU9wfRwAAAA=","w":162,"h":152,"ax":79.5,"ay":161.0},"face":{"src":"data:image/webp;base64,UklGRsIaAABXRUJQVlA4WAoAAAAQAAAAdAAASQAAQUxQSD4KAAABwP5s/+M09p6/4DPSfIQ88+L7lcfBIzth0FKtGDkYeTdWAIHQQQ5ZyweRovgXohyfRor4CRDaxmlR2NN7L9t73+X03nvvvfd+Pi/8nZkvbH0ZEROA5yQrAcDMHEexT109UOzDaINiPL6Hjz51iEgPjUKZkiYgImbmWs2rO+0ZeioQ8wwtqiY4ERESG0bR9mek+8klCQc/O05IaaO44+4skkFEnjSSdGlRLtfTpDUUL6t97TiRJ8NxSViZ3846uIhToN3y26t/30cJRGSPVVsSXyodur4gbQ/Q2E1Ha8eX2hQmXZKNBHJ8L62/U2LfU/r3y+c/tFVv+pdHdbAb2nE0jUlja/Rbyl1srt8eI3N7JkcSvznRmsuf2byp/qKG72OIjUS2cuFPGp53FH8f/euOemOMLIR7IqTt3pgrpYnpajX36nF1j9zjhS/XehcAOJH4nldrg2ozkDdc/rlJNgcyuze8XP25mB+8Ur76lcd0T1gBa601x8I64eabTwGnEDTflFuRn3/MJPdPDuxW/XheYisPlgby/QrRzfrkSU5sD3PVwDCHRQDUqZikU57cHfermfWYangLzKyZtdZ6D4BhZA4AIBzumGRS8rsRuV9dF3Pn57doKAB+0dGcMh0RETMzGEYf3cEEypkBk5TyebJ3ws3MmbbVNnnoJuLUu5CUtdaAO5y/Yqrkw3q/JT4BVRVjZ7gO1JWBnwzMIyNaI8LwOysG6fQO56wwojf1q5bhlaWD/vh41gfAXNw7ybUe0XBRzYVVg6yrWyzxCZAYOx8aJGkTAZTL5Z48AQMbO2SaW962AhDe1DRMDhD4S4vvAIAARmbHKRrZSRc/5nnkcS7KlctRlBuJNCAVSGgQVJAhO7PLhoV+FzMsFQCMhA6b2B4cJvKLPvsURVFU1Y6ea4aYJYM+ViFYPVGX7s0QIcCMCcBF+U2miUvc7YwMpTty5MgRw77Lk/swuarao55fLJcvDAWYCFH2DDJ2zLPiomkYIAAMhIvobhIRgKgCZtbOyFy6bgagVlUnS/74zMV6+90NVhcYYCBCy9BHsLxqaMGF+QcXtqs7X86//PGV5eYf7wcCOFy0wEDO9SNkx2lJnysc1J1Oi0ZHizUHRho2yGFb6GquANQ10VyclXy19LFyKd87l0cZEbRT1OmQgXJD1+1QMLR5jfeipaEPjfeQP0lswvBHDLAcXReKVD9dBhxmAGF4Ibf+fTF+f7P66QiB1kW2MIIRfHq4edA/J8b+Ja017QtiGqpsCO2EIRj1RYHWQwb8YHVAkm6jXoEe0pQOgDu7+nZJemip4LdPIf5qA4yUjBHWoxM4gRAgKhCBZVnSuiEqjSGKjXPxAkTZjiT/OfX5HFfvS0aJAPhvulC/gAgAkQuoem+qP4YcJEB8pnQdgB+kENBOXwwdfvlhEWzZMpZg5gxrSV8Fq0tIzYjCuiepdV73dRGBIwARdiW+WC0dszCW28h+y8JsdnhM0p/L768ZChpAxHD3RO8BFoulx1eDDqei8aHesxakrPLawBop2RYTofdA0Ya0xrxFpB/0WgtW5jS6iGGLiCinkhYd5Eqw8p5eb3Ei3WKuM21jrg/IoJsch4gAIkpERHRVTjmO45iUg2jCtbJ+y1b9UipGbr+dFWTQTTA4SK+UUuwTFTU7RAAQNcnKwC19CL0uoji4+9VRG/ljygQi6unp6UlBAAaINNPhDIAAABhgO/11993MqUKs9NlYUy52I/eCiboCTg3g5igHUFcGAAYs/LuK1Ybvp8JHMGyjrIGMUkSW0JiZHAXfd990iN+/L6O0VsoFkIGFjH9dOFUrprsmA21BVQCEKHVge2ICQOaIUr2FkerG0lK9XqhW1WFBuiC70zxQ9OGm6fjUm27tDQ1AI9M6r2yFHdzRmlf7N1+0cOYT8tB//vP+M9VSdf6wjKXZ3AJf9XmfgGTkn2Jf1tNM7/+05xFcV6FbKQuIoNCzKYmfWKiqo9pTyZrX9I2unPo8E5xkxeLAO+jgv65P9v3Nx9cz0Jo5k0HmSObAgTgyRVHn0yoclNQfva5fztZGFxKsL25drI1VKh47CompWKm0F+VnN92VYGHz8txYL1Dtn3/9rWfnz87Ptw5kTLE92c4srheb8+2rWwtzGzvv+IV8b+3By/3l1akaDxYGC+x3EXUxcOQSeF//V/78tpd88X9dtUkplRfWbl/+oST81EPtQeoaMKFFlc+J3aG7FzbnL8+/89pry+1aIWx6b9niwulDh3yfEVJJE6HHcRkVTG3V/ffWHupcX964tjy5UJ5u3f1/M5L8HzuzBXaRsBFsiuUt+dHsmbtKRe0BBMyVVSN34MBNv56iTpSRlelzC18eGs591qd9WhMA+JELZHR+OJg9KBa/vVEdbv8yBsEfbMkNU7PXP7/pEzHgQTdEGn1XXdW+R5VvqV55cOn/1zqvffHahUIfoXIKgCYAFeRW7hwsSfd7U8jvfldtI35KrN842zo0H/RkfYAogApH6PT5mwblYl3lpfvLQ7/8ytLoYA+QKfrUzeCymt8vlr+5eTYB7P1yaGT6IBG5XcCHv7/lD6rTp/eRUmLWV6ILuWwWAJkZQKjE+ibS/cbCWq3WSwQwOJdzuDVSaxSD/v6bxiGx5+jXnb5xIhOMlBP7X0kEg82Ts9ehUwcxcy43N9Qo8uiRcEDr4eW45aHsYpbGewgJ/cLYLiClrdr+65DQC7dqcB70bz00NnZXTLs28OLCUuFc4PX5cfCUPaS2c5v0Ivf6uNqLvKaIyCuj3vJaxzSz8VC5/1aRjWD8LUk+Yg279UuDvH4Q04j3vJrfJRsz/+7cYfpeoy3fFRFp0q8BMHftf3e0Z5AitqMypQQ+TTUMUnrDkpgv7tz1ZunebH0W0JoZUEoNJ/pcAljt+kuK1wdIyOwXvabJ6mMPDnLV4S6EK32JvhsHy5L23duBm8zz/a22tQ81+xY7YMfQuQXtJPGwn2xldCBPXcwmChuf/3vd1mMbg8IBF4sMCk51+odPyu9FPmH4jdwvgl1NsPGmmem8hjHGI1mBuNm4t/71M3Edr+CLZl0sMpPn04t+PvA8uU6SYpdF/nVGOo1Oa35mbUCRIZaUDK686vcOYfjnn640pk/fcvHMzKd/PuDdql+ts+OqMjc3x8wAsl5n9M0zLzmTALsezVbHzh08KlO1HfhusmIj3LrHJ3d2tb+TL5XajROtmYHHV6r6X7K5+FlVJzYCnaPlqspWv/mx6ZHfyjff8CLBnmRYD2CMZFtEqq2ZezdDvU1Lfl+Pj+QEQCETFAqF6SDAXnUNgQUECADgxJuk+/6Zld5wGOcK5AOOGxcgnrC3iTg2jZExsWEQGXu7HFctnxyAOI4S7H1mLhaLRWYbiOREjHy5tz48Q0ole5JzrAUsnvhCjDSrdV85LtFTBmDN9d+0g21DJofZy5OO85QCwM6A1Ouu299fXVlezl0IK3h6PH9UfgA3kpcrSB3+dYzo6SBW9Ss8BwpWUDggXhAAADA+AJ0BKnUASgA+GQqEQSEFNyuJBABhKAMjL+79P0XmgVv/L/jr1zc4cbntn/n9KP9IewJ+sXSj/aj1AfsT/s/8l7zv+f/Zn3O/3T1AP6l/gOss/bv2Fv1r9Nj9sfg0/sP+7/dL4B/2E/8HWAcJ5/KPwv/Tnya/xX45fsB6u/h/yr9c/H79zP8x0GehP9p5IPsZ9d/HX93f9v8jd9PwH1Avxz+Jf0z8ff7H/1P9r8rHy/Y8AA/If5p/fvy1/wH7le2zqU+Cf8f+Rn0AfyP+Y/3v8yf8F8kf43wBvrv+J9gD+Pfy3/Zf3z80vpO/g/+f/h/y79nf5n/ef+B/jf3j/zX2BfyP+b/5T+8f4//of4z/8/Vd7H/2q9kj9f2dIkxifsgN3ncGQ4P7qB1YcLhxradPZS0dG5RRYuA3MyI9eusB2u/d8U9Cu8yC0UiONTDkXQAH7vr/o5qHfKT66luZq3Fx7B2zr6A/PSCHsEw4v7Amtq3bMxyxcnagPwaADxzv8OqcnjmiWO3xjxigB2bdH0ruZzbswFgNUCpcxCQvXigVbfjW0IYX9tgJbhterJgbrgz87tpeQ2o2sIJ+VvVSX/grulz3p6fXhuHDqk1X1gFNA2lgOWmQrjd8xn5pErFsYoDK5Bl9d4DRKEXzTMaq/abJLTwD9BFzwXQAAP73YFw/pTWWggCZ5Ve640lWvwmfGsmjqL2dQX/7pI6WphX+XpfFu82DntkVEhkKHofo5WDdsnqOvAig1Z7HityJyp5DyaMOtStQ5gBMT2NXI/nfaA0LK1TC7htT20OwV7NWKQHMGm/kK49yibXIeUVPDAnUDezxeExa1iS5cGO3uekqiwO3rHvHjeslGFUSVcEHU75z9hs5LDyk8opcDbNjr/2H2ZKyHFNEZRhCEKxkc30019y/pM/vOd3A32r/yO85ByQuOrg9saq8Mp5BLMUjSfhFekGRT0aa8cLwXaQgNc8WVAXV1X1CxtlP49o0uWSKml5YFDqoAA7CTxlTqOVh/S0fh1d+gglXc+oXFGyfTyPaAs0eA0uH/2JyjTdHUk+9lhx2tnfbaRBjee8BP0dgY1WW53X0cEaSd15KYe1Y8ars9cBdOfewIBmy4dNMGWS1HYLk/kXYgT6Vir8sCUtANe9s+Wn6EkqXSLt1lwOtKYtYSI87W1uBHf2gyuM+TLX5PNx4vrf3RWDe8xuMZzcz75kSZuv3KdrSVlx92TF8HsqOMhA27vQ3CW8ghgZacvUlY537HCdcn+8j96vvDXRHQjLsYg5aaLj1KlYM9z2QPNyKf9MNefMV/+Mo7Uf/zRtminfZS0prVFbnSTcfyMByQG6B3P8ik3uMrN4pJiMlz2+pD1l5m0aupPyrHn0I0+Yqzu9gj28VGJ97g3v9mgZBw3WWaOvSe7cWglHtFHh2RoPNB0huASv5yXwN7BzGc0GBvXY/J5j8+N2MQTWZJtaKxCKZIYD0773TTpEytNfc3dYCZ/M2QQYWOMEr9t10J3yB65aTNIv84ow8vUKuNEkkiyWH5uN49t+l/Khu2O4f/UrNdxMSXxGZ7BzP8deN97GtSehjxc+myrkVIg/v5DaG2mKXY++3l2O6wMkJhB4A7cx0hsHx5xlEp6xSovjhadhi7/IK0lzPIgS+2/jZuqTzv8ARiS3N3eRBLmejGwLvwLsKEDfFtKHYoTxQVW5YnDwDfKtMBhgsWJP1EqEDr9ut5X7CVVP2S3P6ZY504B5ut8WF8e9jDVeheraFsRkm48RRg4ZwBm7CZQ6YpRySQ2sWdAXyb3TfGkWCqn5N0onjfJwOzcG7eO46dqCGFuyjYaO2NQlgfymTqQgQrUxOStHK8yOiYgE2UfGddjE7IkBc8UNS/LNpJlcExaCgyracR+jwWus/pg4QPmDoU8/DVoxXiEGXm8dD4AA28lTAF05aL+pyHw2wd30/hr7WkD/qxuRretlzIdKe3n5KauJru8jSbkQBPetA+IElAi/DHioPT0X0Za3t5uls1+k8xITGQcE0xsCH8EeR0gxOgiNM0R2PxBSfdi2M0Ni21bzZGLeWToDk6nUB0VPi+bvKdwIJDb0c34fSkmv3CJ/Rf62BR22jCaHV+EgB5ZnL0fZzVmv1FjUBGc4CqFmTlWz5xtr7Ac+02KCys3JGXP89Q4lDJLnV907RW1P6bfek4PwBYSAG2MIvetP+Zqd5pcNro5w/TbxhyoYgbaXaqJdOE+Ip/xHFQjplHoSUUYvPvGCsgTVpZBBCvdjolWsnvm1EdyE3EnhbMSR61INeNNuk1wSJ82WVKZkIJ1xCwON3d0eu37i6qzu9n9OoOOiROOYvxhrUm5E7HQJI0SvLwXH2mo1XeN9wF3GwPNCmtz8lVTe1JXcnvQEABHoURPBen6wL0FPPZZpDXYPFfrnohzimWJsqePzNL5edwHRxR4PNzhBJrzYFo8+lA3fDCyoXc/oOAfQxpY578ByfZDvynGDEBk0bmRl9mck17YFQSq0QgN/9ZDe1GRUaVTYDgyl/UlXzx9km6SqXCZtRqPD0XwKHS8Svoxd9aLxRnz0NA7eytFQrrXz/jy6H3FJVJcZsRoYkj9Upkb1Y7rP6/Jf///czB0iFtfiCk+7FsBMkAhJn91FiMDuof7qrX3N4dJ5psSAeNP3VRX/oh8xG61CHjk+yaL6aAO7hw12zFO7bt6O6WjosCUr95USRWCQ+Y4Ysu8WMwshTcXih8ji3BIbzRWv1JcUTOW0KUM/jOkPWfv4DECLzeX08Sk8P4LMe9B7pv6DncQD3MNRHgu1XYobOJdT14Vxdld/y2fHGPZ5BK8MHlg3PaiDgKOpIZBogqQSZ4xEn3fWP6vpDjk0J67e/Efy9js/nsN0eRBoQlfIFqURffi2vuACEpVIPeWyZJ3v99o2Ao03t/teWwXqVqi/zJjq4O0hMhjpGRLqrv5F5/CbOYQh2V59zcLTTIy/cp+abjBA8t2Fos2FG+V7fmOhNce2vzmwTN2QGx/FKBTqjfmHUzK5gnJtlLWxMn4QYvRGOYfpo2zrWGgu8MSf5u1w//f8avF3zcfdL6GI6F55OnVzifePXrUQx0q4MzD7CmwvIp0MrVLMy5ebSwffVJq6tvhldOJnmQMwpp571HX8leWAQuLzEVaRbZ5UF9i26R9rrIFCi1clyPGiV/eFaisL3Wn1moP2x8zPYE+iUTBhQyQSG4PZj7l8WUUzLXRKKg5ekd62dvwJTg223UyqSeKlmAq/3Y5ggEJ9Bo0g7Bp4ct52/m9PjocinRSeIcrELDfl19LluBdnS+nkHVfGnxkG2j5xjj92UOmWzj+JVKy6XStVDT8FuIcB9prUBb1PetjZMwQvUTTzVsTwkWQprnT+FZoV4QNaUi7Fl75OnPAPMd7LelXpURvGpCvFxrEVUZZwtRdm1F5ZeTsWaGTb8MUKI4Vz05f6GbrYLoRoc6MvX6bVT4lBOVnhh1wtQqySx+nIDin74urAPEOTPmAMc7sq1+s8uR9Yv+MYFZkxCoEUkkg6vhDX/w1dgQ87EFJZrq8HYKzFWOYgXzpOL0tGdBaqhT4kv5xFvFVjlUBV4JAcvEk6+IqNdqohZjAcaJeWGtEz1nbLitVQR1JkweJlAd3ytP/TYVf82Fdz5n2NoN4jBHQPiBqKfNqdwBpNafOLkbmks+cC++EWgks6H1Mzb9zn10dYvUSln9XPtM6nr/ikXSNYUby4b8EAWBF0ueUYoZJSS9zmt8oxCXLZXEWwGM9a6CSEgRphqWs2d7c8UIwhnDDcwMCDYaSQPa3yi2eJ4KMWigHfFi63mW4CyIRfWOsUch8Gx1HgxAFpKy+1tRHHAKwPGe1/yQTKqEsXfPfh5Y7ojTHB8JfFxDCSS7tz3w9EeAhQ/cjesH8CTpTR9s8enH6GEl68hlLNx24haOPArzlpegtSpSswUrxcdwmGeE/qIgQGfJfFOn1zbZSygGo7Dwb9iDXhHXyRBWNe4iMv4Yt+bSePYS5URLqTvgbCeHwYRy0UqD6oGLqoLRBDRIyRZB6AP3OCQ1dhS5ml9MOXffiAaUjl53K+ErcO7zH8E6T9rXntztzfZ/R1Ru+MFBf3s0Kw4pZ8Rv8KuCDXmcwd/Tgpbl2Qca2ilgE5QGHqCMoLBvOGV87MTaxZc4JwxggNM9YLJTIitWWkeZKCST4ebd3F1jBKpsqP7W5oG36L4qbdDwPr4DkBNbnSb1f18rtFqf0PhxjAKkCkOkSzoOoJQ7NMaZCpgrGOL6Jy7pdP+e4kk4Zj018njsHKoayo1VEK2SGPsTaQfHy2S8o3LXbuWvvkCNZvut1leYmbWYTZxV/hDF4vauMbza2m26HY2D3WuH8W0SX9QiFJnzeHhq/qMz9Dg680veoxvGPYqZO6O7To+XK7y6Bd9vvzmFrZLojNCzlaoEpug5c1448jcY6S/5Nh2sHtznxUn3h14CK7DncI8mccye1YQpjoW8ozmg/DMxbIUMgMdf/2VgiUDWyTrzv/FGfkpqlIYBzuOBWFUQdakv/wYMsJFdYgisWBVfuOCCeM6DPXBNQSPgoq+PD6tV6vHL1kwWnKop1+m6uG4ITykZz82rXIOvxzSw2K6GNuPHyiydd1EQERuQB9ATfguii93DRtF4LqYstrej2gnKbLXzxmQM5Wdi6jY/ae3Q36gGccbYOM910TM2tum+MZiGEgptbHA1rXboV142+FEgK1+VgcWE1HetTtHhu/xl2iEKx35IDXu1r0GJo4f5u4Y3On3dRgFZEIPDKyZvgqNPMHfawxpPBdwDFKS4O4WjvljQJWR8920DVOhaJx47l6N1bBapS80fmlDyPKPv9ChuHswzF9DANlxpLfIqPlqtLgws0fnbiZhcT4L0nfc95vbEp17PYfxNZIZ3dWbEo55LjAlbU38+H5YUE0biElVzFZoHJYO/y31iW4ZU3gHrYQYQ+rUE1RP/9lC3ArZN40MOmsiQAzZEk5RhqStmDFc9wDLTzPkBEo2IPGZBs1bxsVhkweBVg6zw/zIH7t0maYwZOUBwcUvqyOS7/d+f+ZRIoV50u7YuA5jjeFvAyMXjEmx9xJ6hCtKP9g+r7F6AwchVQ/yKJd5FpKS2f0tPVAiHl4ACZfwUHSaPLMftMhN3BCg/WT7Cfr1jntpwvtoSaDmBsq3z9HMmPjU87Bh4qgjqcZSXV7wweb52qa3ZL3oHA1Pv57/HhMn9GdxTAWzWhxXXawF8LflqWZEt07mn/X//egabbOVik9P+uAL8ocmuohDYsmi76KEM9NFATHwQRtv+MhivFwz+MHGXywZjgWkOtgB6bPW1bQDo2J4UuAX/C9vAsCQaWlvXmow1QcF+sWkpxrFm9kl0pqYWSceKyGVffSMCMwzS5o+o0PuMiC2bSruTVlGIPYpLAO0NcrACpurViWiiHrZLiJh7w7BChyAlRP3dOMb+2rMT14/A6W3GPuE/zdQE+BMO9X6LkidE843UIiZGdH7qtkesno+Q/uvjqBRzlAQN3tEkLEp2VaITq/JyEcRgIHaBsmAKOdk8pIeom0rLg/ww7IM/KyepVMh//L7ohZrZY8g/AAAAAAA","w":117,"h":74,"px":57.5,"py":44.0,"ox":0.0,"oy":-102.0},"armL":{"src":"data:image/webp;base64,UklGRrACAABXRUJQVlA4WAoAAAAQAAAAEwAAHgAAQUxQSFQAAAABcBVJkmKVgmPmJ4A/2b+q45t+qyAiJoD/jmvDuL/xYzSueGAYV6kkNI2sJZ4kkiSS0sJ6dAZnAkkoiSW4U0qeEtC0EirJgIIKzrUJqrgU4J0UBwFWUDggNgIAAPANAJ0BKhQAHwA+HQyFQaEGAwEABABxLGATplxvMVoftBz1WmZ8+F+wHwp1hb8L+fCNbZlH8dshV0UT8o+Nn6gH8v/wH2q/CT/I+T76I/1XuAfyj+Y/4j82O6B6F/65B5sg7e6GnAJv2H7vni5yoA7zeUDeNu6KAAD+7QsO7f7f9jMgAj8GUe8S7Gn/wfX98/M6YEnwZH/obN3tpq/VF092K1HZzcr84JR64uPKsC2v716uE8gwW7sCMa+JrsEvglNTfiibGWqPt6swnUGEae+18/h+Lh6P/V5+cqzo/jansQMv7Mnt3+Zgj/P5itJP+1E9KANePsz77D+Tbj1hV6hS9/GZHn/Vpch/u/z+9uwfvzpq9idmwuFBgV2QMoPNN/uvJ/72SjWoFmPRrz885SfHqGW+5HCZEjmfuvN/ppoQcucr//skv0WSw/vvHv/vhzRBnso+z/83IlYeAP+e/MecE3GE1yFRCQJJLyT7fd5oZ4hvbtUzFYBxihT8G+2NyCCQJ3piJZQP9QPxL4Uz9q4W7hczHMZ1//JZndEFibEH3SIP4+/dFQyWtX7w9JHy/l2FXz6osKYx9D6MJKiWKQ+YP/AXXWGhBje9DmIijsZv/w0naYAxAX3aLsPUqqBG8HU91+Lcqq1uoadzPexh67Vjm2y7J57oaKkdOWk667Gf9Gd46FJNPB/2yUFB6B8Fqq/ZBelSCTgBj+7GxADzWOXXvDKt5VeT9Nqee30H4K1piShMAAAA","w":20,"h":31,"px":11.5,"py":8.5,"ox":-52.0,"oy":-56.5},"armR":{"src":"data:image/webp;base64,UklGRuoCAABXRUJQVlA4WAoAAAAQAAAAFgAAHgAAQUxQSGgAAAABgBzbtqpoJ4C7u8uMoWsgZETCTt/dGUTEBPC/j8/Y43fgEaby8RC7Z+kEPMyl1bPKVlprAEa+KZX4FGoWeanSkTpliapDGikhDUpOuoTDzknwM8LVmdwwNoyITDO5HtwJrdZEvxFzAVZQOCBcAgAAUA0AnQEqFwAfAD4dCoRBIQYBgAQAcSxgE6ZmiB9ax7UXY7vKtcfVQ3of5G5Kf7p+R2fVxofSG/8BrBP8z/0HpX/432ge035X/1/uB/yX+V/5T8yuM2/ZkdvZ0AazPNUCfIdGPNFN+guJnEAW7/Mt3+aFAAD+//5KViEnstVl3WODPSGg2abkb9ehG1q+hVrCeqa3Bb25gThqW/babMmrF6iEDhDfbcZIJ0VhCtnY5/+Jn8+n/Ix3wvLTM7lyTrUcvR9sWtjMi3QD8oBC/kTz/rEK1yYuvMwD/ZV/jX77ltf/4ExYYG7Xrs/6zNmOrdVEraKM9Wf+6SUbFGXR5xDrp0l5yejMgue0SDaafIixyE7J7nZKxgfFGZtkO2YvK9hcPJWmvhM9+WSf9Js///UgwEPugnJ3/DIGLH/v9v8g9dr7vQrp5IH53/gXNUndspkZ638RuvraG7P0Uzl+iSOi8n/p8vFGWsSojTRNHj1kBLueFAJodtTjdI3GQhFyXcCg6/GZt17VDP96MuLl1xX8bNdW1TAdP+QomQ0aC0yWcwXB5zKAcH5zHYGprBo6XpeU6PRfhW8tkHcmRF6KEoRdDtf73OdEhHpf1OLpTV3tJiv8N11///SAIGPVNWgf3GCCGuh1NcUA+G85XneN1iTUPyDqAHG5a/odWA4j8APLoPoSazfNKtPXK7ihuFudjEiqCSRgQ9CU40s+GTd/4oQ0Bh0sQTM1+/mhyCu/fpL9BWUcnvN7/xZ9RV7+JcVey0sze1/gT73oWr744hQBQeFXE4v7LCKy8w/kP0AAAA==","w":23,"h":31,"px":8.5,"py":8.5,"ox":52.0,"oy":-56.5},"legL":{"src":"data:image/webp;base64,UklGRmQCAABXRUJQVlA4WAoAAAAQAAAAEwAAHAAAQUxQSF4AAAABcBzZtmmtCB6+bdt//PMP6ppVfx4RE0BKYQYIt4/wdQl/mwiNJ8L/xjhMwDnKl6AKCCNKbTRDKqMOwSyjkEPb0vAruhbuXqwtQ3wWOFv1xsHKBezaNHkSuIfqd7EBVlA4IOABAADwCgCdASoUAB0APh0MhUIhBQEABABxLGATplB5R7wXcDnwLvG9lSnZukCPUPnPzATcB+AGub/kZrnf+B5538B5QfXf1Nv7l+bPCgJe1sNkLWCemY+p8K0/+043fxKOGTAA/v/+0yc6qCcJAakHVrhTv+/bxVD/Sf/vnEJ3/o//Vy6b+ZCf5oFnfqn3P/Srm7kj2fj/wR+b4RwzieV3kGkEzqW1mlN//jF2RnfHDcrlxIn/3IKR2ZR0qqkN/eh67AJndr8uh6+/dxF4Pp+pcR+JXmQFDln/b/3a5/48AsdYf+H72YG9dCh/sMoY6fr+hrv0IPH/P/zXmesXAuPuv/2TOUnIoeKM6vqPrM5T3ms/XLbr35r+KuAnjCrqbmf/q02KFv8lKR72Ub9+4TwYBzEhW4r5iGUDSMAAXlenfUYedTxpRgCpmwap9MvLRVGpXtqYn+yQQT8m3lR5Lx5Wh+9n6YkG92S+/ve1b5+XPfRWRr+jV/k9h81waTty4FroS/0G8rDnI4r3vejVoOvjYgw/+aCfpRyR//9hFft8RpvHZgZD7g/9UC//a7/26vlQdQKLvkvup/lI/5ZL/Er9yZj+lzWrM4krzQomnPOKgm6rS5EOtilws26mCvBnAJKAAAA=","w":20,"h":29,"px":9.0,"py":12.5,"ox":-41.5,"oy":-14.5},"legR":{"src":"data:image/webp;base64,UklGRmoCAABXRUJQVlA4WAoAAAAQAAAAFQAAHAAAQUxQSFsAAAABcBvbtqrsBr4b7k0wxIT0X87zey+WR8QE8GaXqlxZ5qQSJy857Xuc/h85S6PFaASGmw5g3NqsDSpSXTvZsDLZklVh0+QWFJRllO8vCdsS3anEBekTnHPnB0fyAFZQOCDoAQAAUAsAnQEqFgAdAD4dDIRBoQUBqgQAcSxgE6ZQjqD3TjTXgG8YSwD8d8l39J/ET8dNKJjNf43eIBcNv6J9wHwAziX8h/xn5R/v/yqp4NXS1fDwVEHt9E5Di+tdAt7P+eUd/96AAP7//tMnP5zS4//huRREFh+Zmv6v5JIWTY5mq/x9b/sQwvKTWgS9iR//KypZH4kgbBJDGoBHv3UN26//zmOlf535IFogU3GTVv/f05oxzM/9y6wcP+jqtl2YuZcyiys9j769QJ6fuFX5zoTqwShdriqDBaGdM2QoUB9qmjvnfH/3yFeaWgROsdD2JltjEhxuUNLrxWv1zWej2dOqj/5ada1/8HXs93xTIg5MfQ2oyMJY7/+tKAs0/vhnn7/v8y7f8yYkiL5A2XAIhd7lO2yPkecmFm0PpFxgX5EZv2/UTDCLXCNjP6LX119LELcX+1/m/EtVhWQGdSre8UyuNJmtStTNP6o/C/Y78g1fRbTaXXe7KkYiGKU/yyaCHzb+f63OHQSsbr/AhgL8qqxjgiv/9am+lxFxesWQq3kZEuJW0+hPPMZT8A/KcP56Ji9kDgYXqTpHH1TYmXZJf1en/eLSOSsbMaDEB47IuNbHwvUbZrL42i+5v3t+ld9wadGs/l8+FwdpAAA=","w":22,"h":29,"px":10.0,"py":12.5,"ox":41.5,"oy":-14.5},"earL":{"src":"data:image/webp;base64,UklGRmIFAABXRUJQVlA4WAoAAAAQAAAAIAAASQAAQUxQSLAAAAABcBzZtmntBJ79bWuk/AM7Hxdnfw8jYgLw9LNDghYHqFFd1oSumPX64opCYybuUJyJr4Kwjgoyb7lBNPu8xcihDdGNeHCVt5XalqJu6/HwcmMIq8+LeAhpLSFOeAMDXqpjCBkwVjz5AK03gP9YaaoIsQmEgAdeyCsthZ5YEl6LV/Ew5F140KttUEstez2xnGljNAWjmc5RtyOCPCLasJiwq8DzHUABzwcvqDpB3YLnBlZQOCCMBAAA0BcAnQEqIQBKAD4dDoVCIQSLAWIEAHEsoBmvAQjVyZdZc6uLAOlartrlV9X/Dz3y9gv3M3vK/X+zfkX+SHwBuLP7n+VXBR5M7tf+S/I7ygfbN8Dv5b/ffyj9q/AJoCfx/+nf3X+k/sz/mfiO/pvzD/wHuq+gv9p7h38j/nn+M/OD/GciB+sRIT6JQdQR3St2r+SzC9Yl6mHxCsqj9+zIYY9z3sZUEBpFwlTXDPjWE2D7Bo9KvXTWXzfC0L+9hOurPeSPSFSEAAD+//7owXQdhlfKurKqd+dQ9SIPw5ByA3bmzl/JL+7Yt+g+SgO/x0jI/zG45e1trUBw6Qt65b1aPJIw2uvAjb33spX/EDDHPzRnIVW3FvYv1ys5djHesCnyiXwKp52JYiO6woJnPHnWYe82o6XHPlxfWwaX0FsV4azX+fj/wg8iIE/lJRiZhFnjv2/0kStZOyApIOV7WhUzO+sW6hEVrmVgs4kuuF3BOW87X9v0/yLjj88t679UvcJ9eg/4OFCOnvNArjneO3TTdCOV32zVka+Ms5RGNG1OxepFTnBCSh72KM9mH7wj/mX+C/r/AkW8P/d91kVhQcTkJdkRH8jSe0NlBKV4bCEv0xeoDa38c3RR8kZWms2C3X8nk8WqWNfxC8Bf/TkD6QnbeIhLp4AeMif5+wEL8gfDrWKmvEx7xxx7+K33OydaV9TGR5zczY5U4MSMrCU9fcOZuD6+17N8nKvgK4ObUDW1wScYTJaaeFM1GsS4xqi44l5/684ibTn2VqDwyjHtqsR7U9tMI1dTjzoBAnvmDA6qWXGLg0eJwk7npDSvKCmAXmjeYyGi3srV5PSf/if+yeoCVGR/x/8OfEfFRnlyAst1R/gIc5/7K4NgTgh0Gsytu4kPE888R0KEvcptulXHestg1kBd2g9amGFuBDNW69i6IdrjrRVbtipANLnqvfN1Cyzzr5Kq/68LmUktbtnebGvFKNE4uteX73QuBKEYx1+gtGRjCaht0GVUbOXQgYnz7Q0WEH1zFusTazK52cLqNdFDxzh4aJsoB6LzzAe/qftl9MsSk4HRQbj1TF/r5a/Ckwgnstb/Gq59XdQgtcMfDl/Mzrs66DXEzwVhfUk8OnRXWD1hJVrT9mHMkm0l0b29E60uG1JtDnQX5A5JLIqlfSYvNk0FuhkwvMFxswM+SJyXhK+h3pJkIz0VE7wfr0dvDklXm8rks9OBtvqCOOrartGA2jb+55DhNQl3BFDiM0AP7snVtTJD0tbzCXgasE0+Bx73ZWTCbm7vQEirhuzcMSJxVwBcWMz4YBtcnX2g77jORdLgAv6bgowWJk0Ii4Tmt4bND5i7svuH7X3/MlV//itV9oczjHWeFfDlGLhAVeBo8Ijwpxs8PP/1g3VmdUsC/7F/rlJuOh5uaT+cRgfuDJxBOEjv5/zrs5NyQm5p3y6vv/gmnAWbvrUwOBql5cHdqvyD+kyjscmdbNcYGIq8t1r9F516YPco1krCV2Pq5TG7wGoha+m7GdrYyy/X/Jv5A/VpHwmaIyHiCWsTvAAA","w":33,"h":74,"px":17.0,"py":64.0,"ox":-16.5,"oy":-155.0},"earR":{"src":"data:image/webp;base64,UklGRrgFAABXRUJQVlA4WAoAAAAQAAAAIAAASgAAQUxQSMEAAAABgByAbSJJDSwzM/P2sL9r4b7Xfwc6ciLN4TMiJgAFfjliP8IK6DyrQAIrNAE8iRhWSIj7wcf+Q9Fneu+etWR2b5axoHCcQSXSexIOTylDDZFaF7VSIGLfh0pUVxGzgLqFL9axAOOOrbuxYe6b2tpVG/GnKPnK3wD/QWo+/A4mvs2XQ2goV2zNlm25tE2CrqyNsO6ryjYRZPOg1pYhrqgQNkEX5X0ffKMKGia2QKJq+RyfS5D5HUCA4iEL0iTIAxQdAFZQOCDQBAAAUBgAnQEqIQBLAD4dDIVBoQWaq3EEAHEs4BnSmEfR2qvRlmMGTZegB0q/lGZgB2U/276bvV/wS+VfXr9veSU8z9gPuX5Z8gO1v/i94IyX/nONP6pf5n0Lv8j+TPtt4Y3gHsAfxf+q/4z8r/fK/uPM39Gf7f3Bf5F/PP8V/Wf7j/1v77///p082b2C/1gIGAppAavAT5+aeHK3ZzEkoK58eDKjzS+Ky5Ot4/si9g/7PQQB/BviRzlDt4+JzcIzQemZH1w6HCCrgbMfVgAA/vLBG5/v/k+emtsRkIxfx+fFP/r1aIirxBhCH7TASW78OIPsMuP8yeRD+Gnfu+t+JbAdCvSVlziYN+hTyF/4X0a+8LQ+4io3w88GxRR/RsfDOq+thJle5QyPFRZP9dCmBHWxxH5x5u0p9MGYoU3PQomNrQ+jy0/a0FQitR2Vi/4h/47udvCHOh72V/YX8xoAaynheYihwrfhFI8FuO1U1VZTvTA0WmqWHtlabLFMqkJO0Jqyr4zJhTHuqi/8CCKChyLNY3y6S9x5f58IKIDJ7s6eH67shzVUxwKgIID5pMXcSXEy8oyb/M9Vtw4ic0l1//TAKvovY6cw2UvkDiXoqfAHEkdRK6meW4rAJjwiPpvQf6QLumzgI4/MD1KAzDK3TpK5fcqQAkr2BURNVLxSpRcOZAj8d9QtlxG0aDZtJNv6ccVvRKwPbbyidpXsGHwfszLIGPv607DjIJYmrsB3ATUFwMH7MzxJptakPnImBZ20knyLzX2TtPWEoo5yvANRUdjxTr8kt2iPiDDL/N535jkd5qCJqcftVDFxWlDSRmR2GN7acDzTfoQ6f0vXEP+C26U5qooRKBGRORyLsLukHrrU388WyO5LGfYHug65AoL/cP3GPZDlvuZ4oXb6eBlc8OnxCml9C8q+Fr8vnDpmnZiZxpaTOpvG+QEOCMVD7tv3BpPPTR1qnET2Yp4Rbt72D9Cm/1zMz+mm2Rrhf6fMlfZbGfgFDH14KyaBS2VKeC28k3qU6TKp/H8S9BImFtieWbAf/Sk/0y5/NMlRtucqqtPKxxHpNM1maV9Id5jt5RewFwz3Tv57t28cb//SDMk4Iklj/Wbr6BveK4Mjpnpr5Gjs+gRNYmekTkd/DJyClNTg8IeHuyW+5UHTj1vc/1EtjpJ/+sFaQOEh5u/7VeO8qxhBnQIRLeBgMfDe9MeU30VdYh2Ns5xPBEzwo/qKQDK/LU5H+qefbZLvANwl8VR4K1+I9Djuu4OatxewpVIDTSl9qsLHP7WOSfPcb5ug+9z0j4KBUpsn3+r9tS2zHi04vQgiHsiIZ3O7zjoSyqZght1L0FS2mZ+ObtR8auGGhwK/Xg7o/C42FvYGpNwFCi2C6apaco2sYaJ+Ngx3lKW62KCH9aRaGRhz7aIIaLx5PyZOiL6xjHBv8q4HONc39CQUOjX4J9xjoZlQO9G2Ez5Lpc3fv/8ZfgIt9pDKDJrvMIWLsxPkHMxEYtVOAci4mdNXwYi8N9R7ApBIDoJWLHQbFmQ1LgrawsqD8u02uGPJf7+4YbjXvjEi//UzPk7qygd4X7wwm18U2lv9AUNeG2OPDmYsxa6dtwH+LU2SwS9+dNcI5RFNsXOZSYP9RSijsSTLFCgAAAA=","w":33,"h":75,"px":15.0,"py":65.0,"ox":16.5,"oy":-155.0}},"hachiware":{"body":{"src":"data:image/webp;base64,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","w":167,"h":170,"ax":82.5,"ay":179.0},"face":{"src":"data:image/webp;base64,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","w":116,"h":60,"px":57.5,"py":30.0,"ox":0.0,"oy":-102.0},"armL":{"src":"data:image/webp;base64,UklGRkQCAABXRUJQVlA4WAoAAAAQAAAAFQAAHgAAQUxQSE8AAAABcFzbtpOcCsg5Z3Bmbfa/FhmuLJ1HxATw/Xl/az4/eLuUxnx9ty+9a/MJ8yPmP8PPy0SxyBPxpFEEhQgVohYNCYME0heOJeADswJcV3MOAFZQOCDOAQAAcAsAnQEqFgAfAD4dDIVBoQYDAQAEAHEs4BOkHQkaUh387/DP9gOmS9Y8nl9Rd6BqOf9J/HfVSzkPMH+q9wT+Ofz//Pfl1xkv6gCHKGhe6SzMtQCa3Qacr6mUZT5AJAA95YSQAAD++A+FK34T1cB03FdZAi5DSIfv99V1w1+//TJZ/1wfMGPxNq2cUy8y/Shh4a/+Xi3KqxBr2C1kn71f5kl+eTia+1X3/3ahV/f8uIXcO8/WF6V9KFpq82KFxTL0QuoZR0H9C+Pkebnnc69xogmly3+nZldPFhuKVS7Leb4ixjuvRWYfes//ttP/bYP/60yL2JeC2DbAQbnf/jUP+/7bf4zayIasO2FbXZuOfMZ8Gv0KHFFVVilprNx1dThDW2JYJ/aJVj9uc90Q1DhInugEwBZV/CCkfByVpeOrrsZMwzUAeiT7LsxBcaI3P//TG95/4lQHi2f4JoBDHf//+2raE7lb69fq/xX5GTemVk9zz81+JMt6xkaGfVXxXJPQmwfZ8D9gTHTDHXlYq4E45i3SVMyzCvhcz+iXmteMP+O1A9Qfnfm9+D4se14qZumCbVI+ivaCKjxDyNnWJA26ImOf8MFj9xKHXbJi0AAA","w":22,"h":31,"px":13.5,"py":8.5,"ox":-52.0,"oy":-56.5},"armR":{"src":"data:image/webp;base64,UklGRq4CAABXRUJQVlA4WAoAAAAQAAAAFgAAHgAAQUxQSEgAAAABYBXbtpLdAHeXHhShf4338MMb+I+ICeBdc3xmrh+Y55SAUaJqwUj5OiT+Gyg8FT80qzoVItzCKcZHmTEG1uVR7xNx+wIfBwFWUDggQAIAALAMAJ0BKhcAHwA+HQqDQaEGAwAEAHEs4BWCodsQ7z13en1u/ZXLwvUPyNz8GSQfKP8ZpFH9p/LHjk+ol/Vf8B6L2Zt5m/1XuE/x/+Zf5j8yuMi/XYt1PqqZ4MEGCfvWL2bv/qugOwp8QD6+91wAAP7//sOnvoTR7eayI47qYiZ/tLb7HemQlUFKCm2aGoL9eFDQkv/g54Ez3+WAvu+PH3g/p5MNoB3kQ/M+j//kGWRmEZyTBjBxOu9OaYvDhKPSf4Qlo76okVURTPM+N2z4tFZZgtzEMLwX/8dvfGsTagyVAxxCXWVNr4rlLpO6HF4g5IJl3j8OhSfUzTWf+UWg/zT/jSpBwGi6mE92/8NV4LCf7sHtpWj6ZGdrXNTozwbZJ3E+04ixhxM0N//q56MekuXAgZX5+Kn//Sj3CK5flDTL88t8gwoY2JsUY/PszUixSUd1gX2wRkStBWTeJeJIanLhv47CaZ5GYIfJIvMgJ7MdrvkhlDFtXt1ePt//wF0tmvlRUxNPG1GkNH126NCbqsaAWLcW7TRD/qxsL9jDErl3NV08s7AKAI0arCcmX/ZtRhzget0xpM6yVb9jL8zWZhjr3KnibeO6Tz816r3iZg3/BN4W2Rr+Y6cHX/916lTXtWjtwiS3pUhpOBqN2DbBpa/b9TOT+0GcJ4UCV6k9Fqf+F+66ffHNjBzpIi1fr4Qf6t1m7Scpxt+x5zz05cxoBvV07MOMG7py/fqMTwk/6mzbRMZgoECmHgz1980GxwAAAA==","w":23,"h":31,"px":8.5,"py":8.5,"ox":52.0,"oy":-56.5},"legL":{"src":"data:image/webp;base64,UklGRuYBAABXRUJQVlA4WAoAAAAQAAAAEwAAGwAAQUxQSEYAAAABYNs2kqPp4qJ77z/6/Ptv6+zuns0jYgKQ04QCQ3MMlzL8mJGmM/JuQGaSbUmAFEuSM8mXBFBJdJI/ySEAyTMEWCBfUEgOVlA4IHoBAABwCwCdASoUABwAPh0MhUIhBQEABABxLSAQIY11HbbYD8JefCPLPo/47aID+ofjpkO343ahR+Omue/s33AdNz5V9gf+K/yD+1/mXxkH63Je1rQX8sXN9R9bj6kM9Vbi/4aF/2fAAP7//wNFR60JYYq/0bf80Uz/KVzfz/JN9UR1gn5Cj1rBC3RemfGhh/OSu4eL2Q/APMt320Nhd7Qafo7B/yPtrFhcpPNEcXeHnNRA/cvP/Jv4vQP/mjeafuSnXv5enkWm94AEtW8528si0WbGC0SMBeQUjGIPbYG+WcdGkSen8DGHAoQUkdPUfC9xSeFQQrjlAjD5W8hV3S2/mu3/FnSu+6A7a/eSDV//pBUiJjwer48kP5fhEH+hkET3FAny6dqEWmF/Zx8gQWAnFl4jyDASXCPvKf/8SszaoVNUpVvAhM0Nhw/nnfD/5uPqGzFe9wxO/7hTFsPiby4B7yaff2893JlRhtFRSSDnHwABRd88v8xCdMgAAAA=","w":20,"h":28,"px":9.0,"py":12.5,"ox":-41.5,"oy":-14.5},"legR":{"src":"data:image/webp;base64,UklGRjQCAABXRUJQVlA4WAoAAAAQAAAAFQAAHAAAQUxQSFYAAAABcBtJkiKVBceMzyi9/8Yd9+yTHhETwJuHpWnY1gZVGfStwfqewf6PBqcfVUIRerYGfFobq58SOeod4eaUrFQG7wWQMRjZL2jRULW7cNx6ckZtVho2AVZQOCC4AQAA0A0AnQEqFgAdAD4dDIVBoQUBVQQAcSzgECTPnR/22d/CDqaOwfrNkuXqX4q/kzpSfxmyDP8YP1m8zPiXPxy4wHqAf0b+weif/FeXf46/0vsP/yD/C/0b93/69yMf6wLc1dLV7XQrh1zJS669ZRhwZ5ol016XYAAA/v//MtvP4RuJ/H/5jhR1/8V12Zwp5yzHQtq2ttjXUnIvtgD0AMHQHj8oL9MTT50WWftMfDGkZs1MRenKEtEk1K8O1/1vJSv97HVk5xvgq/r2Ge/VM4cbX31wuovXKfZRv9th+2DQkEm//7S4/78frw98bHNWOOMtuKgmEQKBf2ZOhtfvZW4Cc//YdcBSRg/8fruZy/Z4p4AQuHKuO1wBR90B+VILZdbLVzNJf4+3nEm4/NIadC9fatcK7VY62qjEtwyyvjUFLRpHp63izTvKx/v+kyHdd9u0wpKdza9NwyEtPWwjTIH3/soiy0wuuV4/7K4VHiUcfz2zQJdl3Fa9KtckSrbQ8vx7quMz1XWTUv+OO1Wiavtxqv8hseTBVw/aoe1+eDjYh/8Q5fnl+abETNyt9F4PtqrnpMSAR1wAAAA=","w":22,"h":29,"px":10.0,"py":12.5,"ox":41.5,"oy":-14.5}}};
const _ckRigImgCache = {};
const _ckAnimRigs = {};

function _loadRigPartImg(meta) {
  if (!meta || !meta.src) return null;
  const img = new Image();
  img.decoding = "async";
  const rec = { img, ready: false, meta };
  img.onload = () => {
    rec.ready = true;
    if (typeof drawNoriScene === "function") {
      try { drawNoriScene(); } catch {}
    }
  };
  img.src = meta.src;
  if (img.complete && img.naturalWidth > 0) rec.ready = true;
  return rec;
}

function getChiikawaRigAssets(charId = "chiikawa") {
  const cid = CHIIKAWA_RIG_SPRITES[charId] ? charId : "chiikawa";
  let bundle = _ckRigImgCache[cid];
  if (!bundle) {
    const srcDef = CHIIKAWA_RIG_SPRITES[cid];
    bundle = {
      body: _loadRigPartImg(srcDef.body),
      face: _loadRigPartImg(srcDef.face),
      armL: _loadRigPartImg(srcDef.armL),
      armR: _loadRigPartImg(srcDef.armR),
      legL: _loadRigPartImg(srcDef.legL),
      legR: _loadRigPartImg(srcDef.legR),
      tail: srcDef.tail ? _loadRigPartImg(srcDef.tail) : null,
      earL: srcDef.earL ? _loadRigPartImg(srcDef.earL) : null,
      earR: srcDef.earR ? _loadRigPartImg(srcDef.earR) : null,
    };
    _ckRigImgCache[cid] = bundle;
  }
  return bundle;
}

// Preload bất đồng bộ nhẹ nhàng (không chặn lúc khởi động app)
setTimeout(() => {
  try {
    ["chiikawa", "momonga", "usagi", "hachiware"].forEach((id) => getChiikawaRigAssets(id));
  } catch {}
}, 60);

function getChiikawaExactPalette(charId = "chiikawa") {
  const ink = "#362A29";
  if (charId === "usagi") {
    return { id: "usagi", ink, body: "#FDF2D4", pink: "#F3A1AD", shade: "rgba(182, 146, 86, 0.14)" };
  }
  if (charId === "momonga") {
    return { id: "momonga", ink, body: "#FFFFFF", tail: "#BFE0F0", pink: "#F3A1AD", shade: "rgba(128, 158, 186, 0.12)" };
  }
  if (charId === "hachiware") {
    return { id: "hachiware", ink, body: "#FFFFFF", blue: "#89A8BD", pink: "#F3A1AD", shade: "rgba(122, 150, 174, 0.12)" };
  }
  return { id: "chiikawa", ink, body: "#FFFFFF", pink: "#F3A1AD", shade: "rgba(196, 150, 162, 0.11)" };
}

function _getCkAnimRig(rigId, x, y, nowMs) {
  let r = _ckAnimRigs[rigId];
  if (!r) {
    r = {
      lastMs: nowMs,
      prevX: x,
      prevY: y,
      vx: 0,
      vy: 0,
      prevVx: 0,
      prevVy: 0,
      // Lò xo toàn thân + trục 3D (Yaw xoay đầu trái/phải, Pitch ngẩng/cúi, Roll nghiêng, TurnAngle 0..PI quay lưng 3D)
      squash: 0,
      squashVel: 0,
      tilt: 0,
      tiltVel: 0,
      yaw: 0,
      yawVel: 0,
      pitch: 0,
      pitchVel: 0,
      bobY: 0,
      turnAngle: 0,      // 0 = mặt trước, PI = quay lưng mở/lau tủ (xoay 3D thật qua PI/2!)
      rollMix: 0,        // 0 = đứng thẳng -> 1 = nằm ngửa làm nũng (lộn 3D 1 mạch!)
      // Khớp 2 tay & 2 chân (có độ vươn + góc + chiều sâu Z)
      armLAng: 0,
      armRAng: 0,
      armLStr: 1,
      armRStr: 1,
      legLAng: 0,
      legRAng: 0,
      legLY: 0,
      legRY: 0,
      legLX: 0,
      legRX: 0,
      stridePhase: 0,
      // Chuyển động phụ trễ pha (secondary motion): đuôi bông Momonga & tai dài Usagi
      tailAng: 0,
      tailVel: 0,
      earLAng: 0,
      earRAng: 0,
      earVel: 0,
      // Trạng thái chuyển cảnh
      prevExpr: "normal",
      prevArmMode: "idle",
      exprAge: 0,
    };
    _ckAnimRigs[rigId] = r;
  }
  return r;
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
    lookY = 0,
    gait = 0,
    moveMix = 0,
    earDroop = 0,
    clock = 0,
    backView = false,
    expr = "normal",
    blink = false,
    armMode = "idle",
    armSide = 1,
    armTargetX = 0,
    armTargetY = 0,
    armPhase = 0,
    showShadow = false,
    showHearts = false,
    heartAlpha = 1,
    sweatSide = 0,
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

  const cid = CHIIKAWA_RIG_SPRITES[charId] ? charId : "chiikawa";
  const p = getChiikawaExactPalette(cid);
  const ink = p.ink;
  const assets = getChiikawaRigAssets(cid);

  // -------------------------------------------------------------------------
  // 1. ĐỘNG CƠ LÒ XO 2.5D LIVE2D LIÊN KẾT (Anticipation -> Action -> Overshoot -> Settle)
  // -------------------------------------------------------------------------
  const nowMs = typeof performance !== "undefined" ? performance.now() : clock * 1000;
  const rid = rigId || cid;
  const rig = _getCkAnimRig(rid, x, y, nowMs);
  const rawDt = (nowMs - rig.lastMs) / 1000;
  const dt = rawDt > 0.25 || rawDt <= 0 ? 0.016 : Math.min(0.045, Math.max(0.004, rawDt));
  rig.lastMs = nowMs;

  if (rawDt > 0.25) {
    rig.prevX = x;
    rig.prevY = y;
    rig.vx = 0;
    rig.vy = 0;
  } else {
    const instVx = (x - rig.prevX) / dt;
    const instVy = (y - rig.prevY) / dt;
    const vAlpha = 1 - Math.exp(-16 * dt);
    rig.prevVx = rig.vx;
    rig.prevVy = rig.vy;
    rig.vx += (instVx - rig.vx) * vAlpha;
    rig.vy += (instVy - rig.vy) * vAlpha;
    rig.prevX = x;
    rig.prevY = y;
  }

  const damp = (cur, tgt, speed) => cur + (tgt - cur) * (1 - Math.exp(-speed * dt));

  // Xung đàn hồi khi chuyển biểu cảm / hành động
  if (expr !== rig.prevExpr || armMode !== rig.prevArmMode) {
    if (expr === "gasp" || expr === "startled") {
      rig.squashVel += 2.7;
      rig.pitchVel -= 3.2;
      rig.tailVel += 6.8;
      rig.earVel -= 5.6;
    } else if (expr === "love" || expr === "happy" || expr === "celebrate" || expr === "sparkle") {
      rig.squashVel += 1.65;
      rig.pitchVel -= 1.8;
      rig.earVel -= 3.6;
    } else if (expr === "pet") {
      rig.squashVel -= 1.7;
      rig.pitchVel += 2.0;
    } else if (expr === "pout") {
      rig.squashVel -= 1.4;
      rig.yawVel += (Math.sin(clock * 7) >= 0 ? 1 : -1) * 3.2;
    } else if (rig.prevArmMode === "grab" && armMode === "idle") {
      rig.tiltVel += 2.8;
      rig.squashVel -= 1.6;
      rig.tailVel -= 5.8;
    }
    rig.prevExpr = expr;
    rig.prevArmMode = armMode;
    rig.exprAge = 0;
  } else {
    rig.exprAge += dt;
  }

  // Quán tính phanh dừng & tiếp đất thực tế
  const speedNow = Math.abs(rig.vx);
  const prevSpeed = Math.abs(rig.prevVx);
  if (prevSpeed > 40 && speedNow < 18) {
    const stopDir = Math.sign(rig.prevVx) || 1;
    rig.tiltVel += stopDir * 2.1;
    rig.yawVel += stopDir * 2.4;
    rig.squashVel -= 1.3;
    rig.tailVel -= stopDir * 5.6;
    rig.earVel += stopDir * 4.2;
  }
  if (rig.prevVy > 22 && rig.vy <= 6) {
    rig.squashVel -= Math.min(2.8, rig.prevVy * 0.048);
    rig.pitchVel += Math.min(3.0, rig.prevVy * 0.05);
    rig.earVel += 5.0;
    rig.tailVel += 4.5;
  }

  // Góc xoay 3D mặt trước <-> mặt sau (0 -> PI mượt mà qua trục cầu!)
  const tgtTurnAngle = backView ? Math.PI : 0;
  rig.turnAngle = damp(rig.turnAngle, tgtTurnAngle, 12.5);
  const cosTurn = Math.cos(rig.turnAngle);
  const sinTurn = Math.sin(rig.turnAngle);
  const showBackNow = cosTurn < -0.04;

  // Lộn ngửa 3D mượt 1 mạch (0 -> 1 -> 0)
  rig.rollMix = damp(rig.rollMix, Math.max(0, Math.min(1, bellyMix || 0)), 11.5);

  // Chu kỳ bước chân 4 nhịp đồng bộ vận tốc
  const moveAmp = Math.max(0, Math.min(1, moveMix || (speedNow > 12 ? Math.min(1, speedNow / 90) : 0)));
  if (moveAmp > 0.03) {
    rig.stridePhase += dt * (11.2 + Math.min(8.5, speedNow * 0.055));
  }

  // Hô hấp hữu cơ + vi chuyển động sống động lúc đứng yên
  const breath = Math.sin(clock * 2.4) + 0.18 * Math.sin(clock * 4.8 + 0.7);
  const breathLag = Math.sin(clock * 2.4 - 0.55);
  const idleGlance = Math.sin(clock * 0.68) * Math.pow(Math.max(0, Math.sin(clock * 0.34 + 0.8)), 2) * 0.36;

  // -------------------------------------------------------------------------
  // 2. BIÊN ĐẠO TƯ THẾ ĐÍCH (TAY · CHÂN · THÂN · YAW/PITCH 3D · ĐUÔI · TAI)
  // -------------------------------------------------------------------------
  let tgtArmL = 0.03 + breathLag * 0.045;
  let tgtArmR = -0.03 - breathLag * 0.045;
  let tgtArmLStr = 1.0;
  let tgtArmRStr = 1.0;

  let tgtLegLAng = 0;
  let tgtLegRAng = 0;
  let tgtLegLY = 0;
  let tgtLegRY = 0;
  let tgtLegLX = 0;
  let tgtLegRX = 0;

  let tgtSquash = breath * 0.020;
  let tgtTilt = Math.max(-0.18, Math.min(0.18, rig.vx * 0.00125));
  let tgtBobY = 0;
  let tgtYaw = Math.max(-1, Math.min(1, (faceDir || 0) * 0.88 + (rig.vx * 0.0045) + (moveAmp < 0.08 && !faceDir ? idleGlance : 0)));
  let tgtPitch = Math.max(-0.9, Math.min(0.9, (lookY || 0) * 0.85 + Math.max(-0.35, Math.min(0.35, rig.vy * 0.006))));
  let tgtTailAng = Math.sin(clock * 2.6) * 0.075 - Math.max(-0.28, Math.min(0.28, rig.vx * 0.0022));
  let tgtEarL = -0.03 - breathLag * 0.04 - earDroop * 0.28;
  let tgtEarR = 0.03 + breathLag * 0.04 + earDroop * 0.28;

  // A. BƯỚC ĐI / CHẠY 4 NHỊP HOẠT HÌNH (Contact -> Squash -> Passing -> Push-off)
  if (moveAmp > 0.04 && rig.rollMix < 0.25 && sleepMix < 0.5) {
    const sL = Math.sin(rig.stridePhase);
    const sR = Math.sin(rig.stridePhase + Math.PI);
    const liftL = Math.max(0, -Math.cos(rig.stridePhase));
    const liftR = Math.max(0, -Math.cos(rig.stridePhase + Math.PI));
    const doubleStep = Math.sin(rig.stridePhase * 2 - 0.35);

    tgtLegLAng = sL * 0.44 * moveAmp;
    tgtLegRAng = sR * 0.44 * moveAmp;
    tgtLegLY = -liftL * 11.8 * moveAmp;
    tgtLegRY = -liftR * 11.8 * moveAmp;
    tgtLegLX = sL * 6.8 * moveAmp;
    tgtLegRX = sR * 6.8 * moveAmp;

    // Tay vung ngược pha chân mềm mại có bậc hài hữu cơ
    tgtArmL = (0.10 - sL * 0.52 - 0.08 * Math.sin(rig.stridePhase * 2)) * moveAmp;
    tgtArmR = (-0.10 - sR * 0.52 + 0.08 * Math.sin(rig.stridePhase * 2)) * moveAmp;

    tgtSquash += doubleStep * 0.068 * moveAmp;
    tgtBobY += Math.abs(Math.sin(rig.stridePhase)) * 1.95 * moveAmp;
    tgtTilt += Math.sin(rig.stridePhase) * 0.062 * moveAmp;
    tgtPitch += doubleStep * 0.14 * moveAmp;
    tgtTailAng += Math.sin(rig.stridePhase - 0.85) * 0.17 * moveAmp;
    tgtEarL += Math.sin(rig.stridePhase * 2 - 0.7) * 0.12 * moveAmp;
    tgtEarR -= Math.sin(rig.stridePhase * 2 - 0.7) * 0.12 * moveAmp;
  }

  // B. BIÊN ĐẠO CHI TIẾT TỪNG HÀNH ĐỘNG (hài hòa giữa thân, mặt 3D, tay, chân, đuôi, tai!)
  if (rig.rollMix > 0.15) {
    const k1 = Math.sin(clock * 12.8);
    const k2 = Math.sin(clock * 12.8 + Math.PI);
    tgtLegLAng = k1 * 0.48;
    tgtLegRAng = k2 * 0.48;
    tgtLegLY = -Math.max(0, k1) * 7.5;
    tgtLegRY = -Math.max(0, k2) * 7.5;
    tgtArmL = 1.92 + Math.sin(clock * 14.2) * 0.34;
    tgtArmR = -1.92 - Math.sin(clock * 14.2 + 0.55) * 0.34;
    tgtTilt = Math.sin(clock * 7.8) * 0.085;
    tgtYaw = Math.sin(clock * 5.2) * 0.25;
    tgtEarL = -0.34 + Math.sin(clock * 10.5) * 0.12;
    tgtEarR = 0.34 - Math.sin(clock * 10.5) * 0.12;
    tgtTailAng = Math.sin(clock * 11.5) * 0.25;
  } else if (sleepMix > 0.55 || expr === "sleep") {
    const slB = Math.sin(clock * 2.0);
    tgtSquash = -0.14 + slB * 0.042;
    tgtPitch = 0.28 + slB * 0.05;
    tgtYaw = 0.08 * Math.sin(clock * 0.9);
    tgtLegLY = -9.5;
    tgtLegRY = -9.5;
    tgtLegLAng = 0.22;
    tgtLegRAng = -0.22;
    tgtArmL = -0.18 + slB * 0.04;
    tgtArmR = 0.18 - slB * 0.04;
    tgtEarL = -0.38 - slB * 0.04;
    tgtEarR = 0.38 + slB * 0.04;
    tgtTailAng = 0.14 + slB * 0.05;
  } else if (expr === "pet") {
    const sway = Math.sin(clock * 5.8);
    tgtSquash = -0.115 + Math.sin(clock * 2.9) * 0.026;
    tgtTilt = sway * 0.068;
    tgtYaw = sway * 0.32;
    tgtPitch = 0.18 + Math.sin(clock * 5.8) * 0.08;
    tgtArmL = 0.38 + Math.sin(clock * 8.6) * 0.16;
    tgtArmR = -0.38 - Math.sin(clock * 8.6 + 0.7) * 0.16;
    tgtLegLY = -Math.max(0, Math.sin(clock * 7.8)) * 3.0;
    tgtLegRY = -Math.max(0, Math.sin(clock * 7.8 + Math.PI)) * 3.0;
    tgtTailAng = Math.sin(clock * 8.5) * 0.24;
    tgtEarL = -0.26 + sway * 0.09;
    tgtEarR = 0.26 + sway * 0.09;
  } else if (armMode === "wave" || expr === "celebrate" || expr === "love" || expr === "happy") {
    const bw = Math.sin(clock * 10.8);
    tgtArmL = 2.02 + Math.sin(clock * 13.8) * 0.34 + 0.08 * Math.sin(clock * 27.6);
    tgtArmR = -2.02 - Math.sin(clock * 13.8 + 0.62) * 0.34 - 0.08 * Math.sin(clock * 27.6 + 0.62);
    tgtArmLStr = 1.08;
    tgtArmRStr = 1.08;
    tgtSquash = bw * 0.064;
    tgtBobY += Math.max(0, bw) * 2.1;
    tgtTilt = Math.sin(clock * 6.8) * 0.072;
    tgtYaw = Math.sin(clock * 5.4) * 0.34;
    tgtPitch = -0.14 - Math.max(0, bw) * 0.12;
    tgtLegLAng = Math.max(0, bw) * 0.16;
    tgtLegRAng = -Math.max(0, bw) * 0.16;
    tgtLegLY = -Math.max(0, bw) * 4.4;
    tgtLegRY = -Math.max(0, bw) * 4.4;
    tgtTailAng = Math.sin(clock * 12.2) * 0.26;
    tgtEarL = -0.10 + Math.sin(clock * 10.8 - 0.5) * 0.16;
    tgtEarR = 0.10 - Math.sin(clock * 10.8 - 0.5) * 0.16;
  } else if (armMode === "open") {
    const pushP = Math.sin(Math.min(1, armPhase / 0.32) * Math.PI);
    tgtArmL = 2.35 + pushP * 0.28;
    tgtArmR = -2.35 - pushP * 0.28;
    tgtArmLStr = 1.12 + pushP * 0.16;
    tgtArmRStr = 1.12 + pushP * 0.16;
    tgtSquash = pushP * 0.09 - 0.03;
    tgtTailAng = Math.sin(clock * 15.0) * 0.30;
  } else if (armMode === "wipe") {
    const ws = armSide || 1;
    const sc = Math.cos(clock * 10.2);
    const ss = Math.sin(clock * 10.2);
    if (ws >= 0) {
      tgtArmR = -2.25 + sc * 0.44;
      tgtArmRStr = 1.16 + ss * 0.10;
      tgtArmL = 0.28 + ss * 0.10;
    } else {
      tgtArmL = 2.25 - sc * 0.44;
      tgtArmLStr = 1.16 + ss * 0.10;
      tgtArmR = -0.28 - ss * 0.10;
    }
    tgtTilt = ws * sc * 0.082;
    tgtSquash = ss * 0.04;
    tgtTailAng = -ws * sc * 0.28;
  } else if (armMode === "grab") {
    const heave = 0.5 + 0.5 * Math.sin(clock * 7.4);
    const tx = Math.max(58, Math.min(130, (armTargetX || 18) / scale));
    const ty = (armTargetY || -12.4) / scale;
    const dxA = tx - 52.0;
    const dyA = ty - (-56.5);
    const aimAng = Math.atan2(dyA, dxA) - Math.PI * 0.5;
    tgtArmR = Math.max(-2.35, Math.min(-0.65, aimAng));
    tgtArmRStr = Math.min(1.40, Math.max(1.08, Math.hypot(dxA, dyA) / 26.0));
    tgtArmL = 0.65 + heave * 0.34;
    tgtLegLAng = -0.28 - heave * 0.14;
    tgtLegRAng = 0.24 + heave * 0.10;
    tgtSquash = -0.05 - heave * 0.04;
    tgtYaw = (faceDir || 0.7) * 0.72;
    tgtTailAng = -0.22 - heave * 0.16;
  } else if (armMode === "pounce") {
    if (pounceCrouch > 0.02) {
      const wiggle = Math.sin(armPhase * 32);
      tgtSquash = -0.20 * pounceCrouch;
      tgtPitch = -0.45 * pounceCrouch;
      tgtYaw = (armSide || -1) * 0.58 * pounceCrouch;
      tgtArmL = 0.52 * pounceCrouch;
      tgtArmR = -0.52 * pounceCrouch;
      tgtLegLAng = -0.24 * pounceCrouch;
      tgtLegRAng = 0.24 * pounceCrouch;
      tgtTilt = wiggle * 0.065 * pounceCrouch;
      tgtTailAng = wiggle * 0.38 * pounceCrouch;
    } else if (pounceJump > 0.05) {
      const swat = Math.sin(armPhase * 30) * 0.42;
      const ms = armSide || -1;
      tgtSquash = 0.14 * pounceJump;
      tgtPitch = -0.55 * pounceJump;
      tgtYaw = ms * 0.68 * pounceJump;
      tgtArmL = (ms < 0 ? 2.42 + swat : 1.72 - swat * 0.55);
      tgtArmR = (ms > 0 ? -2.42 - swat : -1.72 + swat * 0.55);
      tgtArmLStr = 1.22;
      tgtArmRStr = 1.22;
      tgtLegLAng = 0.30 * pounceJump;
      tgtLegRAng = -0.30 * pounceJump;
      tgtLegLY = 4.5 * pounceJump;
      tgtLegRY = 4.5 * pounceJump;
      tgtTailAng = -ms * 0.32;
    } else if (pounceLand > 0.02) {
      tgtSquash = -0.16 * pounceLand;
      tgtPitch = 0.25 * pounceLand;
      tgtArmL = 0.45 * pounceLand;
      tgtArmR = -0.45 * pounceLand;
    }
  } else if (armMode === "push" || armMode === "pull") {
    const heave = Math.pow(0.5 + 0.5 * Math.sin(clock * 4.6), 1.3);
    const step = Math.sin(clock * 9.2);
    if (armMode === "push") {
      tgtArmL = 1.38 + heave * 0.20;
      tgtArmR = 0.95 + heave * 0.18;
      tgtArmLStr = 1.24 + heave * 0.10;
      tgtArmRStr = 1.15;
      tgtYaw = -0.68;
    } else {
      tgtArmR = -1.38 - heave * 0.20;
      tgtArmL = -0.95 - heave * 0.18;
      tgtArmRStr = 1.24 + heave * 0.10;
      tgtArmLStr = 1.15;
      tgtYaw = 0.68;
    }
    tgtLegLAng = -0.26 + step * 0.22;
    tgtLegRAng = 0.26 - step * 0.22;
    tgtLegLY = -Math.max(0, step) * 6.5;
    tgtLegRY = -Math.max(0, -step) * 6.5;
    tgtSquash = -0.05 - heave * 0.05;
    tgtPitch = 0.18 + heave * 0.12;
  } else if (armMode === "type") {
    const lSlap = Math.sin(armPhase) > 0 ? 1 : 0;
    const rSlap = lSlap ? 0 : 1;
    if (yawnOpen > 0.2) {
      tgtArmL = 1.25 * yawnOpen;
      tgtArmR = -1.25 * yawnOpen;
      tgtSquash = 0.07 * yawnOpen;
      tgtTilt = -0.08 * yawnOpen;
      tgtPitch = -0.35 * yawnOpen;
    } else {
      tgtArmR = -1.18 - rSlap * 0.40;
      tgtArmRStr = 1.18;
      tgtArmL = 0.45 + lSlap * 0.46;
      tgtArmLStr = 1.12;
      tgtSquash = (lSlap ? 0.025 : -0.02);
      tgtTilt = 0.05 + (lSlap - rSlap) * 0.032;
      tgtYaw = 0.56;
      tgtPitch = 0.20;
    }
  } else if (armMode === "count") {
    const fl = Math.sin(armPhase * 15.0);
    tgtArmR = -1.35 + fl * 0.40;
    tgtArmRStr = 1.16;
    tgtArmL = 0.55 - fl * 0.12;
    tgtSquash = Math.abs(fl) * 0.052 - 0.02;
    tgtTilt = fl * 0.045;
    tgtYaw = 0.36 + fl * 0.12;
    tgtEarL = -0.08 + Math.sin(armPhase * 15.0 - 0.6) * 0.18;
    tgtEarR = 0.08 - Math.sin(armPhase * 15.0 - 0.6) * 0.18;
  } else if (armMode === "noodle") {
    const cs = armSide || -1;
    const slurp = slurpLift || 0;
    const chew = Math.sin(clock * 12.5);
    if (cs < 0) {
      tgtArmL = 1.15 + slurp * 0.45;
      tgtArmR = 0.55 + slurp * 0.30;
    } else {
      tgtArmR = -1.15 - slurp * 0.45;
      tgtArmL = -0.55 - slurp * 0.30;
    }
    tgtSquash = -0.05 + slurp * 0.07 + chew * 0.02;
    tgtTilt = cs * (0.07 + slurp * 0.06);
    tgtYaw = cs * 0.45;
    tgtPitch = 0.28 - slurp * 0.42;
  } else if (armMode === "wallet") {
    const sh = Math.sin(armPhase * 25);
    tgtArmL = 1.48 + sh * 0.32;
    tgtArmLStr = 1.22;
    tgtArmR = 0.85 + sh * 0.24;
    tgtSquash = Math.abs(sh) * 0.048 - 0.04;
    tgtTilt = -0.10 + sh * 0.052;
    tgtYaw = -0.62;
  } else if (expr === "startled" || expr === "gasp") {
    tgtSquash = 0.12;
    tgtPitch = -0.25;
    tgtArmL = 1.55;
    tgtArmR = -1.55;
    tgtLegLAng = 0.22;
    tgtLegRAng = -0.22;
    tgtTailAng = -0.35;
    tgtEarL = 0.10;
    tgtEarR = -0.10;
  } else if (expr === "dizzy") {
    const sw = Math.sin(clock * 10.2);
    tgtTilt = dizzyShake ? Math.sin(clock * 46) * 0.14 : sw * 0.13;
    tgtYaw = sw * 0.42;
    tgtArmL = 1.15 + sw * 0.34;
    tgtArmR = -1.15 + sw * 0.34;
    tgtTailAng = -sw * 0.28;
  } else if (expr === "blep") {
    tgtTilt = 0.08;
    tgtYaw = 0.24;
    tgtArmL = 0.95 + Math.sin(clock * 7.2) * 0.14;
    tgtArmR = -0.35;
    tgtSquash = 0.03;
  } else if (expr === "pout") {
    tgtSquash = -0.065;
    tgtYaw = -0.32;
    tgtPitch = 0.16;
    tgtArmL = -0.24;
    tgtArmR = 0.24;
    tgtTilt = Math.sin(clock * 5.0) * 0.03;
  } else if (expr === "chew") {
    const ch = Math.sin(clock * 13.0);
    tgtArmL = 0.85 + ch * 0.12;
    tgtArmR = -0.85 - ch * 0.12;
    tgtSquash = -0.03 + ch * 0.035;
    tgtPitch = 0.10 + ch * 0.06;
  } else if (expr === "sparkle") {
    const sp = Math.sin(clock * 8.5);
    tgtSquash = 0.05 + sp * 0.025;
    tgtPitch = -0.18;
    tgtArmL = 1.35 + sp * 0.20;
    tgtArmR = -1.35 - sp * 0.20;
  } else if (expr === "tired") {
    const pt = Math.sin(clock * 5.5);
    tgtSquash = -0.10 + pt * 0.045;
    tgtPitch = 0.32 + pt * 0.08;
    tgtArmL = -0.15 + pt * 0.08;
    tgtArmR = 0.15 - pt * 0.08;
    tgtEarL = -0.35;
    tgtEarR = 0.35;
  } else if (expr === "teary") {
    const shv = Math.sin(clock * 22) * 0.018;
    tgtSquash = -0.06 + Math.sin(clock * 3.2) * 0.025;
    tgtPitch = 0.22;
    tgtTilt = shv;
    tgtArmL = 0.25;
    tgtArmR = -0.25;
    tgtEarL = -0.26;
    tgtEarR = 0.26;
  }

  // -------------------------------------------------------------------------
  // 3. TÍCH PHÂN LÒ XO 3D MỀM CHO TẤT CẢ CÁC TRỤC & KHỚP
  // -------------------------------------------------------------------------
  const kSq = 155, dSq = 15.5;
  rig.squashVel += ((tgtSquash + squash - rig.squash) * kSq - rig.squashVel * dSq) * dt;
  rig.squash = Math.max(-0.26, Math.min(0.24, rig.squash + rig.squashVel * dt));

  const kTl = 140, dTl = 16.5;
  rig.tiltVel += ((tgtTilt + tilt - rig.tilt) * kTl - rig.tiltVel * dTl) * dt;
  rig.tilt = Math.max(-0.36, Math.min(0.36, rig.tilt + rig.tiltVel * dt));

  const kYw = 115, dYw = 15.0;
  rig.yawVel += ((tgtYaw - rig.yaw) * kYw - rig.yawVel * dYw) * dt;
  rig.yaw = Math.max(-1.05, Math.min(1.05, rig.yaw + rig.yawVel * dt));

  const kPt = 120, dPt = 15.5;
  rig.pitchVel += ((tgtPitch - rig.pitch) * kPt - rig.pitchVel * dPt) * dt;
  rig.pitch = Math.max(-0.95, Math.min(0.95, rig.pitch + rig.pitchVel * dt));

  rig.bobY = damp(rig.bobY, tgtBobY, 18);

  const kTa = 110, dTa = 10.5;
  rig.tailVel += ((tgtTailAng - rig.tailAng) * kTa - rig.tailVel * dTa) * dt;
  rig.tailAng = Math.max(-0.58, Math.min(0.58, rig.tailAng + rig.tailVel * dt));

  const kEa = 125, dEa = 11.0;
  const earAvgTgt = (tgtEarR - tgtEarL) * 0.5;
  const earAvgCur = (rig.earRAng - rig.earLAng) * 0.5;
  rig.earVel += ((earAvgTgt - earAvgCur) * kEa - rig.earVel * dEa) * dt;
  rig.earLAng = damp(rig.earLAng, tgtEarL - rig.earVel * 0.035, 16);
  rig.earRAng = damp(rig.earRAng, tgtEarR + rig.earVel * 0.035, 16);

  rig.armLAng = damp(rig.armLAng, tgtArmL, 17);
  rig.armRAng = damp(rig.armRAng, tgtArmR, 17);
  rig.armLStr = damp(rig.armLStr, tgtArmLStr, 15);
  rig.armRStr = damp(rig.armRStr, tgtArmRStr, 15);
  rig.legLAng = damp(rig.legLAng, tgtLegLAng, 19);
  rig.legRAng = damp(rig.legRAng, tgtLegRAng, 19);
  rig.legLY = damp(rig.legLY, tgtLegLY, 19);
  rig.legRY = damp(rig.legRY, tgtLegRY, 19);
  rig.legLX = damp(rig.legLX, tgtLegLX, 19);
  rig.legRX = damp(rig.legRX, tgtLegRX, 19);

  // Bảo toàn thể tích mochi + chiều sâu phối cảnh khi xoay 3D
  const syDyn = Math.max(0.72, 1 + rig.squash);
  const sxDyn = 1 / Math.sqrt(syDyn);
  // Khi đang quay lưng (turnAngle gần PI/2), thân mochi tròn chỉ hơi thu ngang rất nhẹ (0.86) chứ không bị ép thành tờ giấy 2D!
  const turnBodyWidth = 1 - Math.abs(sinTurn) * 0.14;
  const effSx = scaleX * sxDyn * turnBodyWidth;
  const effSy = scaleY * syDyn;

  const rollAngle = rig.rollMix * Math.PI;
  const rollArcLift = Math.sin(rig.rollMix * Math.PI) * 5.2;

  ctx.save();
  ctx.translate(x, y - rig.bobY - rollArcLift);

  // Bóng tiếp xúc 3D co giãn & mờ tự nhiên theo độ cao nhảy
  if (showShadow) {
    const liftTot = Math.max(0, rig.bobY + rollArcLift);
    const shScale = Math.max(0.55, 1 - liftTot * 0.025) * sxDyn;
    const shAlpha = Math.max(0.08, 0.22 - liftTot * 0.008);
    ctx.fillStyle = `rgba(54, 42, 41, ${shAlpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(rig.yaw * 1.2, 1.5 + liftTot * 0.45, 14.5 * Math.abs(scaleX) * shScale, 2.3 * shScale, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  if (rig.rollMix > 0.005) {
    ctx.translate(0, -16.5);
    ctx.rotate(rollAngle + rig.tilt);
    ctx.translate(0, 16.5);
  } else {
    ctx.rotate(rig.tilt);
  }
  ctx.scale(scale * effSx, scale * effSy);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.imageSmoothingEnabled = true;
  if ("imageSmoothingQuality" in ctx) ctx.imageSmoothingQuality = "high";

  const drawRigPart = (rec, ox, oy, ang = 0, sx = 1, sy = 1) => {
    if (!rec || !rec.ready || !rec.img.naturalWidth) return;
    const m = rec.meta;
    ctx.save();
    ctx.translate(ox, oy);
    if (ang) ctx.rotate(ang);
    if (sx !== 1 || sy !== 1) ctx.scale(sx, sy);
    ctx.drawImage(rec.img, -m.px, -m.py, m.w, m.h);
    ctx.restore();
  };

  // Tham số 3D Parallax theo trục Yaw (trái/phải) & Pitch (ngẩng/cúi)
  const y3 = rig.yaw;
  const p3 = rig.pitch;
  const leftDepth = 1 - y3 * 0.085;   // Khi quay phải (y3>0): bên trái lùi ra xa (-Z), bên phải tiến gần camera (+Z)
  const rightDepth = 1 + y3 * 0.085;
  const armPushBehindL = y3 > 0.45 && rig.armLAng < 0.8;
  const armPushBehindR = y3 < -0.45 && rig.armRAng < 0.8;

  // -------------------------------------------------------------------------
  // 4. PHÂN LỚP 2.5D LIVE2D (Back-Z -> Body + 3D Volume Shading -> Ears -> Front-Z Limbs -> 3D Face)
  // -------------------------------------------------------------------------
  // Lớp 1 (-Z): Đuôi bông xanh Momonga (trượt parallax ngược yaw khi nhìn trước!)
  if (!showBackNow && assets.tail) {
    const tm = assets.tail.meta;
    const tailShiftX = -y3 * 9.0 - sinTurn * 36.0;
    const tailShiftY = -p3 * 4.0;
    drawRigPart(assets.tail, tm.ox + tailShiftX, tm.oy + tailShiftY, rig.tailAng - y3 * 0.12, 1 - Math.abs(y3) * 0.06, 1);
  }

  // Lớp 1b (-Z): Tay ở phía xa camera khi xoay đầu mạnh
  if (assets.armL && armPushBehindL) {
    const aL = assets.armL.meta;
    drawRigPart(assets.armL, aL.ox + y3 * 6.5, aL.oy + p3 * 2.5, rig.armLAng, leftDepth, rig.armLStr * leftDepth);
  }
  if (assets.armR && armPushBehindR) {
    const aR = assets.armR.meta;
    drawRigPart(assets.armR, aR.ox + y3 * 6.5, aR.oy + p3 * 2.5, rig.armRAng, rightDepth, rig.armRStr * rightDepth);
  }

  // Lớp 2: Hai chân ngắn bước so le có phối cảnh 3D gần/xa
  if (assets.legL && assets.legR) {
    const lL = assets.legL.meta;
    const lR = assets.legR.meta;
    const drawLegL = () => drawRigPart(assets.legL, lL.ox + rig.legLX - y3 * 3.5, lL.oy + rig.legLY, rig.legLAng, leftDepth, leftDepth);
    const drawLegR = () => drawRigPart(assets.legR, lR.ox + rig.legRX - y3 * 3.5, lR.oy + rig.legRY, rig.legRAng, rightDepth, rightDepth);
    if (y3 >= 0) { drawLegL(); drawLegR(); } else { drawLegR(); drawLegL(); }
  }

  // Lớp 3: Thân + Đầu mochi trống (nguyên bản 100% đường viền gốc)
  if (assets.body && assets.body.ready && assets.body.img.naturalWidth) {
    const bm = assets.body.meta;
    ctx.drawImage(assets.body.img, -bm.ax, -bm.ay, bm.w, bm.h);

    // Đổ bóng khối cầu mochi 3D cực nhẹ theo góc xoay yaw/pitch (tạo cảm giác tròn nổi 3D mà không bẩn nét vẽ!)
    if (Math.abs(y3) > 0.08 || Math.abs(p3) > 0.08 || Math.abs(sinTurn) > 0.1) {
      ctx.save();
      const shadeX = -(y3 * 26 + sinTurn * 22);
      const shadeY = -88 + p3 * 16;
      const g3d = ctx.createRadialGradient(shadeX, shadeY, 10, shadeX * 0.4, -92, 74);
      g3d.addColorStop(0, "rgba(255, 255, 255, 0)");
      g3d.addColorStop(0.65, "rgba(255, 255, 255, 0)");
      g3d.addColorStop(1, p.shade);
      ctx.fillStyle = g3d;
      ctx.beginPath();
      ctx.ellipse(0, -96, 68, 56, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Lớp 3b: Hai tai dài Usagi trượt parallax ngược chiều đầu + lò xo nảy 3D!
  if (assets.earL && assets.earR) {
    const eL = assets.earL.meta;
    const eR = assets.earR.meta;
    const earShiftX = -y3 * 5.2;
    const earShiftY = -p3 * 4.5;
    const earPitchSq = Math.max(0.84, 1 - Math.abs(p3) * 0.14);
    drawRigPart(assets.earL, eL.ox + earShiftX, eL.oy + earShiftY, rig.earLAng - y3 * 0.09, leftDepth, earPitchSq);
    drawRigPart(assets.earR, eR.ox + earShiftX, eR.oy + earShiftY, rig.earRAng - y3 * 0.09, rightDepth, earPitchSq);
  }

  // Lớp 4 (+Z): Hai tay ngắn ở phía gần camera (không bị đẩy ra sau)
  if (assets.armL && !armPushBehindL) {
    const aL = assets.armL.meta;
    drawRigPart(assets.armL, aL.ox + y3 * 4.5, aL.oy + p3 * 2.5, rig.armLAng, leftDepth, rig.armLStr * leftDepth);
  }
  if (assets.armR && !armPushBehindR) {
    const aR = assets.armR.meta;
    drawRigPart(assets.armR, aR.ox + y3 * 4.5, aR.oy + p3 * 2.5, rig.armRAng, rightDepth, rig.armRStr * rightDepth);
  }

  // Mũ ngủ ban đêm nhỏ xinh nếu ngủ sau 23h (trượt 3D theo đầu)
  if (showNightCap) {
    ctx.save();
    const capY = (cid === "usagi" ? -156 : -154) + p3 * 4;
    ctx.translate(-8 + y3 * 5, capY);
    ctx.rotate(-0.18 + y3 * 0.08);
    ctx.fillStyle = "#89A8BD";
    ctx.strokeStyle = ink;
    ctx.lineWidth = 5.2;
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

  // Quay lưng 3D (Momonga mở tủ / lau kính): body vốn đã sạch mặt, chỉ cần ẩn lớp mặt và trượt đuôi bông ra giữa lưng!
  if (showBackNow) {
    if (cid === "momonga" && assets.tail && assets.tail.ready) {
      const tm = assets.tail.meta;
      const backDepth = Math.min(1, Math.abs(cosTurn));
      ctx.save();
      ctx.translate(-6 + sinTurn * 30, -34);
      ctx.rotate(rig.tailAng * 1.2 - 0.30);
      ctx.scale(0.92 * (0.7 + 0.3 * backDepth), 0.92);
      ctx.drawImage(assets.tail.img, -tm.px - 18, -tm.py + 12, tm.w, tm.h);
      ctx.restore();
    }
    ctx.restore();
    return;
  }

  // Trái tim bay 2 bên khi tung tim (love)
  if (showHearts && typeof drawNoriHeart === "function") {
    ctx.save();
    ctx.scale(1 / scale, 1 / scale);
    const hWave = Math.sin(clock * 16) * 1.6;
    drawNoriHeart(ctx, -16.5, -20 + hWave, 3.0, ink, heartAlpha);
    drawNoriHeart(ctx, 16.5, -20 - hWave, 3.0, ink, heartAlpha);
    ctx.restore();
  }

  // -------------------------------------------------------------------------
  // 5. LỚP MẶT NỔI 3D PARALLAX (+Z trên mặt cầu mochi: xoay trái/phải/lên/xuống & co phối cảnh thật!)
  // -------------------------------------------------------------------------
  const faceVisScaleX = Math.max(0.08, cosTurn) * Math.cos(y3 * 0.34);
  const faceVisScaleY = Math.cos(p3 * 0.24);
  const faceShiftX = y3 * 11.5 + sinTurn * 38.0;
  const faceShiftY = p3 * 7.2;

  ctx.save();
  // Biến đổi tọa độ quanh tâm mặt (0, -102) để giữ nguyên 100% hệ tọa độ biểu cảm CK_FG!
  ctx.translate(faceShiftX, -102.0 + faceShiftY);
  ctx.scale(faceVisScaleX, faceVisScaleY);
  ctx.translate(0, 102.0);

  // Vẽ nguyên bản lớp mặt tách từ ảnh gốc 100% sắc nét
  if (assets.face && assets.face.ready && assets.face.img.naturalWidth) {
    const fm = assets.face.meta;
    ctx.drawImage(assets.face.img, fm.ox - fm.px, fm.oy - fm.py, fm.w, fm.h);
  }

// 3. BIỂU CẢM ĐỘNG ĐỒNG BỘ 100% NÉT VẼ TAY NAGANO (cùng độ mảnh 3.8–4.2px, màu mực #362A29 & màu hồng phấn #F3A1AD)
  // Trạng thái "normal" (không chớp mắt) giữ 100% pixel gốc nguyên bản!
  const CK_FG = {"chiikawa":{"lx":-22.5,"ly":-109.5,"lrx":10.8,"lry":10.6,"rx":24.0,"ry":-109.0,"rrx":10.4,"rry":10.4,"mx":0.5,"my":-91.0,"mrx":13.5,"mry":7.4,"cx":1.0,"cy":-81.0,"crx":6.0,"cry":3.8,"brows":[[-27.5,-128.5,12.5,6.2],[15.5,-127.5,13.0,6.2]]},"momonga":{"lx":-25.0,"ly":-108.0,"lrx":13.8,"lry":12.6,"rx":24.5,"ry":-108.0,"rrx":13.2,"rry":12.6,"mx":0.2,"my":-92.0,"mrx":12.8,"mry":6.4,"cx":1.0,"cy":-82.0,"crx":6.5,"cry":3.8,"brows":[[-18.5,-124.5,7.2,5.8],[11.0,-123.5,7.2,5.8]]},"usagi":{"lx":-21.5,"ly":-110.0,"lrx":9.6,"lry":9.6,"rx":22.5,"ry":-110.0,"rrx":9.6,"rry":9.6,"mx":0.5,"my":-91.0,"mrx":13.0,"mry":7.2,"cx":0.5,"cy":-80.5,"crx":6.0,"cry":3.8,"brows":[[-45.0,-142.5,25.0,24.0],[22.0,-141.5,26.0,26.0]]},"hachiware":{"lx":-22.0,"ly":-109.0,"lrx":10.8,"lry":10.4,"rx":25.0,"ry":-108.5,"rrx":10.8,"rry":10.8,"mx":1.5,"my":-91.0,"mrx":13.0,"mry":7.2,"cx":2.0,"cy":-81.0,"crx":6.0,"cry":3.8,"brows":[[-24.0,-128.5,7.2,5.2],[20.0,-127.0,6.8,4.8]]}};
  const fg = CK_FG[cid] || CK_FG.chiikawa;
  const mouthPink = "#F3A1AD";
  const eyeLw = 4.1;
  const mouthLw = 3.9;
  const browLw = 3.7;

  // Khử vùng chính xác tuyệt đối theo từng nhân vật (0px sót nét cũ, 0px lẹm má hồng //// hay đốm mũi xanh Momonga)
  const clearLeftEye = () => {
    ctx.fillStyle = p.body;
    ctx.beginPath();
    ctx.ellipse(fg.lx, fg.ly, fg.lrx, fg.lry, 0, 0, Math.PI * 2);
    ctx.fill();
  };
  const clearRightEye = () => {
    ctx.fillStyle = p.body;
    ctx.beginPath();
    ctx.ellipse(fg.rx, fg.ry, fg.rrx, fg.rry, 0, 0, Math.PI * 2);
    ctx.fill();
  };
  const clearEyesOnly = () => {
    clearLeftEye();
    clearRightEye();
  };
  const clearBrowsOnly = () => {
    ctx.fillStyle = p.body;
    fg.brows.forEach(([bx, by0, bw, bh]) => {
      ctx.fillRect(bx, by0, bw, bh);
    });
  };
  const clearChinOnly = () => {
    ctx.fillStyle = p.body;
    ctx.beginPath();
    ctx.ellipse(fg.cx, fg.cy, fg.crx, fg.cry, 0, 0, Math.PI * 2);
    ctx.fill();
  };
  const clearMouthZone = () => {
    ctx.fillStyle = p.body;
    ctx.beginPath();
    ctx.ellipse(fg.mx, fg.my, fg.mrx, fg.mry, 0, 0, Math.PI * 2);
    ctx.ellipse(fg.cx, fg.cy, fg.crx, fg.cry, 0, 0, Math.PI * 2);
    ctx.fill();
  };

  // Tăng ửng hồng má nhẹ kiểu Nagano (không đè lên nét gạch //// gốc)
  const boostCheekBlush = (alpha = 0.24) => {
    ctx.save();
    ctx.fillStyle = "#F59DAE";
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.ellipse(-41, -93, 14, 7.5, 0, 0, Math.PI * 2);
    ctx.ellipse(41, -93, 14, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  // Miệng ω chuẩn nét vẽ tay Nagano (mảnh 3.9px, có nét nối giữa + gạch cằm bé xíu y hệt ảnh gốc)
  const drawNaganoMouthW = (my = -94, openSmile = false, skipChin = false) => {
    const mx = fg.mx;
    ctx.strokeStyle = ink;
    if (openSmile) {
      // Khoang miệng cười nhỏ xinh bo tròn màu hồng phấn ấm #F3A1AD (chuẩn tỷ lệ manga Chiikawa)
      ctx.fillStyle = mouthPink;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(mx - 6.6, my + 4.8);
      ctx.bezierCurveTo(mx - 6.4, my + 14.8, mx + 6.4, my + 14.8, mx + 6.6, my + 4.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.lineWidth = mouthLw;
    ctx.beginPath();
    ctx.moveTo(mx, my - 2.6);
    ctx.lineTo(mx, my + 1.4);
    ctx.moveTo(mx - 10.6, my + 2.2);
    ctx.bezierCurveTo(mx - 9.8, my + 9.4, mx - 1.5, my + 9.2, mx, my + 1.4);
    ctx.bezierCurveTo(mx + 1.5, my + 9.2, mx + 9.8, my + 9.4, mx + 10.6, my + 2.2);
    ctx.stroke();
    if (!openSmile && !skipChin) {
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(mx - 2.6, my + 12.6);
      ctx.quadraticCurveTo(mx, my + 13.8, mx + 2.6, my + 12.6);
      ctx.stroke();
    }
  };

  // Mắt cong mềm > < kiểu vẽ tay Nagano (2 nét uốn cong nhẹ bo đỉnh, KHÔNG cứng đơ kiểu chữ V thẳng)
  const drawSoftSquintEye = (cx0, cy0, side, size = 1.0) => {
    const w = 6.2 * size;
    const h = 5.4 * size;
    ctx.strokeStyle = ink;
    ctx.lineWidth = eyeLw;
    ctx.beginPath();
    ctx.moveTo(cx0 + side * w, cy0 - h);
    ctx.quadraticCurveTo(cx0 - side * (w * 0.2), cy0 - h * 0.35, cx0 - side * w, cy0);
    ctx.quadraticCurveTo(cx0 - side * (w * 0.2), cy0 + h * 0.35, cx0 + side * w, cy0 + h);
    ctx.stroke();
  };

  // Mắt cười vòng cung mềm ⌒ ⌒ kiểu Nagano (nhẹ nhàng, không tròn cao quá đà)
  const drawSoftHappyEye = (cx0, cy0, rx0 = 8.4, archH = 5.4) => {
    ctx.strokeStyle = ink;
    ctx.lineWidth = eyeLw;
    ctx.beginPath();
    ctx.moveTo(cx0 - rx0, cy0 + archH * 0.35);
    ctx.quadraticCurveTo(cx0, cy0 - archH, cx0 + rx0, cy0 + archH * 0.35);
    ctx.stroke();
  };

  // Mắt nhắm lim dim thư giãn ◡ ◡ kiểu Nagano (nét mềm nhẹ ngay tầm mắt)
  const drawSoftRelaxEye = (cx0, cy0, rx0 = 8.2, dipH = 4.6) => {
    ctx.strokeStyle = ink;
    ctx.lineWidth = eyeLw;
    ctx.beginPath();
    ctx.moveTo(cx0 - rx0, cy0 - dipH * 0.25);
    ctx.quadraticCurveTo(cx0, cy0 + dipH, cx0 + rx0, cy0 - dipH * 0.25);
    ctx.stroke();
  };

  // Lông mày lo lắng / rưng rưng gợn sóng nhẹ kiểu Chiikawa kinh điển (／ ＼)
  const drawWorriedNaganoBrows = () => {
    ctx.strokeStyle = ink;
    ctx.lineWidth = browLw;
    if (cid === "usagi") {
      ctx.beginPath();
      ctx.moveTo(-40, -124);
      ctx.quadraticCurveTo(-29, -128, -19, -135);
      ctx.moveTo(19, -135);
      ctx.quadraticCurveTo(29, -128, 40, -124);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(fg.lx - 7, fg.ly - 13);
      ctx.bezierCurveTo(fg.lx - 2, fg.ly - 13, fg.lx + 2, fg.ly - 17, fg.lx + 7, fg.ly - 17);
      ctx.moveTo(fg.rx + 7, fg.ry - 13);
      ctx.bezierCurveTo(fg.rx + 2, fg.ry - 13, fg.rx - 2, fg.ry - 17, fg.rx - 7, fg.ry - 17);
      ctx.stroke();
    }
  };

  // Miệng run ﹏ nhỏ gọn chuẩn nét Nagano
  const drawNaganoWavyMouth = (my = -88, halfW = 8.5, amp = 2.6) => {
    const mx = fg.mx;
    ctx.strokeStyle = ink;
    ctx.lineWidth = mouthLw;
    ctx.beginPath();
    ctx.moveTo(mx - halfW, my + 0.5);
    ctx.quadraticCurveTo(mx - halfW * 0.5, my - amp, mx, my + 0.2);
    ctx.quadraticCurveTo(mx + halfW * 0.5, my + amp, mx + halfW, my - 0.5);
    ctx.stroke();
  };

  // Giọt mồ hôi chữ U / giọt nước trong trẻo kiểu manga Nagano
  const drawNaganoSweat = (sx, sy) => {
    ctx.save();
    ctx.fillStyle = "#E6F5FF";
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 8.5);
    ctx.bezierCurveTo(sx - 6.5, sy + 1.5, sx - 5.5, sy + 7.5, sx, sy + 7.5);
    ctx.bezierCurveTo(sx + 5.5, sy + 7.5, sx + 6.5, sy + 1.5, sx, sy - 8.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };

  if (expr === "pet") {
    // XOA ĐẦU: giữ lông mày thư giãn (chỉ nâng rất nhẹ), mắt nhắm lim dim ◡ ◡ mảnh mềm + miệng ω hạ gọn xuống dưới mắt!
    clearEyesOnly();
    clearMouthZone();
    boostCheekBlush(0.24);
    drawSoftRelaxEye(fg.lx, fg.ly + 0.5, cid === "momonga" ? 9.4 : 8.2, 4.8);
    drawSoftRelaxEye(fg.rx, fg.ry + 0.5, cid === "momonga" ? 9.4 : 8.2, 4.8);
    drawNaganoMouthW(-89.5, false, false);
  } else if (expr === "sleep") {
    // NGỦ: mắt nhắm thanh thản + miệng tròn nhỏ thở đều + bong bóng mũi trong suốt nét mảnh Nagano
    clearEyesOnly();
    if (cid !== "usagi") clearBrowsOnly();
    clearMouthZone();
    drawSoftRelaxEye(fg.lx, fg.ly + 1.5, cid === "momonga" ? 9.0 : 8.0, 3.6);
    drawSoftRelaxEye(fg.rx, fg.ry + 1.5, cid === "momonga" ? 9.0 : 8.0, 3.6);
    const breathR = 3.6 + Math.sin(clock * 2.4) * 0.6;
    ctx.fillStyle = mouthPink;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.ellipse(fg.mx, -88.5, breathR, breathR * 1.08, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    const bubR = 7.8 + (Math.sin(clock * 2.4) * 0.5 + 0.5) * 8.2;
    ctx.fillStyle = "rgba(202, 236, 255, 0.72)";
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3.1;
    ctx.beginPath();
    ctx.arc(fg.mx + 14.5, -90, bubR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "rgba(255, 255, 255, 0.88)";
    ctx.beginPath();
    ctx.arc(fg.mx + 14.5 - bubR * 0.32, -90 - bubR * 0.32, bubR * 0.25, 0, Math.PI * 2);
    ctx.fill();
  } else if (expr === "love") {
    // TUNG TIM: mắt > < cong mềm ấm áp + má ửng hồng + miệng ω cười mở nhỏ xinh
    clearEyesOnly();
    clearMouthZone();
    boostCheekBlush(0.28);
    drawSoftSquintEye(fg.lx, fg.ly, -1, cid === "momonga" ? 1.08 : 0.96);
    drawSoftSquintEye(fg.rx, fg.ry, 1, cid === "momonga" ? 1.08 : 0.96);
    drawNaganoMouthW(-94.5, true);
  } else if (expr === "happy" || expr === "proud" || expr === "celebrate") {
    // VUI / ĂN MỪNG: mắt cười vòng cung mềm ⌒ ⌒ + miệng ω mở cười hồng phấn nhỏ gọn chuẩn Chiikawa
    clearEyesOnly();
    clearMouthZone();
    boostCheekBlush(0.2);
    drawSoftHappyEye(fg.lx, fg.ly + 0.5, cid === "momonga" ? 9.6 : 8.4, 5.2);
    drawSoftHappyEye(fg.rx, fg.ry + 0.5, cid === "momonga" ? 9.6 : 8.4, 5.2);
    drawNaganoMouthW(-94.5, true);
  } else if (expr === "sparkle") {
    // LẤP LÁNH: giữ nguyên 100% đôi mắt gốc, thêm tia sao trắng nhỏ tinh tế trong mắt + miệng cười ω mở
    clearMouthZone();
    boostCheekBlush(0.18);
    [ [fg.lx, fg.ly], [fg.rx, fg.ry] ].forEach(([sx, sy]) => {
      const px = sx - 2.2, py = sy - 3.2;
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.moveTo(px, py - 3.6);
      ctx.quadraticCurveTo(px + 0.7, py - 0.7, px + 3.6, py);
      ctx.quadraticCurveTo(px + 0.7, py + 0.7, px, py + 3.6);
      ctx.quadraticCurveTo(px - 0.7, py + 0.7, px - 3.6, py);
      ctx.quadraticCurveTo(px - 0.7, py - 0.7, px, py - 3.6);
      ctx.closePath();
      ctx.fill();
    });
    drawNaganoMouthW(-94.5, true);
  } else if (expr === "blep") {
    // LÈ LƯỠI NHÁY MẮT: giữ nguyên mắt phải + lông mày + miệng ω gốc! Chỉ nháy mắt trái cong mềm > và lè chiếc lưỡi nhỏ xinh
    clearLeftEye();
    clearChinOnly();
    drawSoftSquintEye(fg.lx, fg.ly, -1, cid === "momonga" ? 1.04 : 0.94);
    const lick = Math.sin(clock * 14) * 1.2;
    const tx = fg.mx + 4.8 + lick;
    const ty = -85.2;
    ctx.fillStyle = mouthPink;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(tx - 4.2, ty - 2.6);
    ctx.bezierCurveTo(tx - 4.6, ty + 5.6, tx + 4.8, ty + 5.8, tx + 4.6, ty - 2.0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Vạch giữa lưỡi mảnh siêu cute
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(tx + 0.2, ty - 1.5);
    ctx.lineTo(tx + 0.4, ty + 1.8);
    ctx.stroke();
  } else if (expr === "pout") {
    // DỖI: giữ nguyên đôi mắt gốc! Đổi lông mày cau nhẹ vào trong + miệng mím へ nhỏ nhắn kiểu Chiikawa hờn dỗi
    clearBrowsOnly();
    clearMouthZone();
    boostCheekBlush(0.22);
    ctx.strokeStyle = ink;
    ctx.lineWidth = browLw;
    if (cid === "usagi") {
      ctx.beginPath();
      ctx.moveTo(-40, -133);
      ctx.quadraticCurveTo(-29, -130, -19, -123);
      ctx.moveTo(19, -123);
      ctx.quadraticCurveTo(29, -130, 40, -133);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(fg.lx - 6.5, fg.ly - 17.5);
      ctx.quadraticCurveTo(fg.lx, fg.ly - 15.5, fg.lx + 6.5, fg.ly - 13.0);
      ctx.moveTo(fg.rx + 6.5, fg.ry - 17.5);
      ctx.quadraticCurveTo(fg.rx, fg.ry - 15.5, fg.rx - 6.5, fg.ry - 13.0);
      ctx.stroke();
    }
    ctx.lineWidth = mouthLw;
    ctx.beginPath();
    ctx.moveTo(fg.mx - 6.8, -86.5);
    ctx.quadraticCurveTo(fg.mx, -92.5, fg.mx + 6.8, -86.5);
    ctx.stroke();
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(fg.mx - 2.2, -80.5);
    ctx.quadraticCurveTo(fg.mx, -79.4, fg.mx + 2.2, -80.5);
    ctx.stroke();
  } else if (expr === "gasp" || expr === "startled") {
    // GIẬT MÌNH / NGẠC NHIÊN: giữ nguyên đôi mắt gốc, nhướng nhẹ lông mày + miệng 'o' tròn nhỏ hồng phấn chuẩn Nagano
    clearMouthZone();
    if (cid !== "usagi") {
      clearBrowsOnly();
      ctx.strokeStyle = ink;
      ctx.lineWidth = browLw;
      ctx.beginPath();
      ctx.moveTo(fg.lx - 5.2, fg.ly - 17.5);
      ctx.quadraticCurveTo(fg.lx, fg.ly - 20.0, fg.lx + 5.2, fg.ly - 17.5);
      ctx.moveTo(fg.rx - 5.2, fg.ry - 17.5);
      ctx.quadraticCurveTo(fg.rx, fg.ry - 20.0, fg.rx + 5.2, fg.ry - 17.5);
      ctx.stroke();
    }
    ctx.fillStyle = mouthPink;
    ctx.strokeStyle = ink;
    ctx.lineWidth = mouthLw;
    ctx.beginPath();
    ctx.ellipse(fg.mx, -89.0, 5.4, 6.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (expr === "tired") {
    // MỆT / NGÁP NGỦ: nét mảnh tự nhiên kiểu Nagano
    clearEyesOnly();
    clearMouthZone();
    if (yawnOpen > 0.05) {
      if (yawnOpen > 0.35) {
        drawSoftSquintEye(fg.lx, fg.ly, -1, 0.92);
        drawSoftSquintEye(fg.rx, fg.ry, 1, 0.92);
      } else {
        drawSoftRelaxEye(fg.lx, fg.ly + 1, 8.0, 4.0);
        drawSoftRelaxEye(fg.rx, fg.ry + 1, 8.0, 4.0);
      }
      // Giọt nước mắt ngáp nhỏ xíu ở khóe mắt trái
      if (yawnOpen > 0.42) {
        ctx.fillStyle = "#C6EBFF";
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(fg.lx - 9.2, fg.ly + 4.5, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = mouthPink;
      ctx.strokeStyle = ink;
      ctx.lineWidth = mouthLw;
      ctx.beginPath();
      ctx.ellipse(fg.mx, -87.5 + yawnOpen * 1.5, 4.8 + yawnOpen * 4.4, 3.6 + yawnOpen * 6.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      clearBrowsOnly();
      drawWorriedNaganoBrows();
      // Mắt nhắm hụt hơi cong mềm + miệng thở nhẹ + giọt mồ hôi Nagano
      drawSoftSquintEye(fg.lx, fg.ly + 0.5, -1, 0.88);
      drawSoftSquintEye(fg.rx, fg.ry + 0.5, 1, 0.88);
      const pant = Math.abs(Math.sin(clock * 11));
      ctx.fillStyle = mouthPink;
      ctx.strokeStyle = ink;
      ctx.lineWidth = mouthLw;
      ctx.beginPath();
      ctx.ellipse(fg.mx, -87.0 + pant * 2.4, 6.2, 5.2 + pant * 2.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawNaganoSweat(46, -124 + ((clock * 22) % 12));
    }
  } else if (expr === "dizzy") {
    // CHÓNG MẶT: vòng xoáy mảnh gọn nằm lọt trong hốc mắt + miệng run nhỏ chuẩn Nagano
    clearEyesOnly();
    clearBrowsOnly();
    clearMouthZone();
    if (dizzyShake) {
      drawSoftSquintEye(fg.lx, fg.ly, -1, 0.96);
      drawSoftSquintEye(fg.rx, fg.ry, 1, 0.96);
    } else {
      const spinA = clock * 11;
      [ [fg.lx, fg.ly, 1], [fg.rx, fg.ry, -1] ].forEach(([ex, ey, dir]) => {
        ctx.save();
        ctx.translate(ex, ey);
        ctx.rotate(dir * spinA);
        ctx.strokeStyle = ink;
        ctx.lineWidth = 3.1;
        ctx.beginPath();
        for (let a = 0; a <= Math.PI * 3.0; a += 0.35) {
          const rr = 1.0 + (a / (Math.PI * 3.0)) * 7.4;
          const px = Math.cos(a) * rr, py = Math.sin(a) * rr;
          if (a === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.restore();
      });
    }
    drawNaganoWavyMouth(-88.5, 8.8, 2.8);
  } else if (expr === "strain") {
    // GỒNG SỨC: mắt nhắm tít > < uốn cong mềm + miệng mím gắng sức nhỏ gọn
    clearEyesOnly();
    clearBrowsOnly();
    clearMouthZone();
    boostCheekBlush(0.24);
    drawSoftSquintEye(fg.lx, fg.ly, -1, 0.98);
    drawSoftSquintEye(fg.rx, fg.ry, 1, 0.98);
    ctx.strokeStyle = ink;
    ctx.lineWidth = mouthLw;
    ctx.beginPath();
    ctx.moveTo(fg.mx - 7.6, -86.2);
    ctx.quadraticCurveTo(fg.mx, -92.6, fg.mx + 7.6, -86.2);
    ctx.stroke();
  } else if (expr === "frugal") {
    // HƠI RÉN / LO LẮNG: giữ nguyên mắt gốc + lông mày lo lắng gợn sóng Chiikawa + miệng run nhỏ + mồ hôi
    clearBrowsOnly();
    clearMouthZone();
    drawWorriedNaganoBrows();
    drawNaganoWavyMouth(-88.5, 8.2, 2.5);
    drawNaganoSweat(48, -124 + ((clock * 20) % 14));
  } else if (expr === "teary") {
    // KHÓC NHÈ / RƯNG RƯNG KINH ĐIỂN CHIIKAWA: giữ nguyên mắt gốc + phủ lớp nước mắt long lanh dưới mí + lông mày gợn sóng + miệng mếu run!
    clearBrowsOnly();
    clearMouthZone();
    drawWorriedNaganoBrows();
    [ [fg.lx, fg.ly, fg.lrx - 2.2, -1], [fg.rx, fg.ry, fg.rrx - 2.2, 1] ].forEach(([ex, ey, rE, s]) => {
      // Lớp nước mắt trong xanh nhạt đọng ở nửa dưới lòng mắt
      ctx.save();
      ctx.fillStyle = "rgba(182, 228, 255, 0.85)";
      ctx.beginPath();
      ctx.ellipse(ex, ey + rE * 0.56, rE * 0.82, rE * 0.38, 0, 0, Math.PI * 2);
      ctx.fill();
      // Chấm sáng bóng trong giọt nước mắt
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.arc(ex - s * 1.8, ey + rE * 0.44, 2.2, 0, Math.PI * 2);
      ctx.fill();
      // Giọt nước mắt rưng rưng tràn nhẹ ở khóe ngoài
      const tearDrop = 0.5 + 0.5 * Math.sin(clock * 4.5 + (s > 0 ? 1.2 : 0));
      ctx.fillStyle = "#CBEBFF";
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(ex + s * (rE * 0.88), ey + rE * 0.62 + tearDrop * 1.4, 3.2, 3.6, s * 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });
    // Miệng mếu run kiểu Chiikawa sắp khóc
    ctx.strokeStyle = ink;
    ctx.lineWidth = mouthLw;
    ctx.beginPath();
    ctx.moveTo(fg.mx - 8.2, -85.5);
    ctx.quadraticCurveTo(fg.mx - 4.0, -91.5, fg.mx, -87.8);
    ctx.quadraticCurveTo(fg.mx + 4.0, -91.5, fg.mx + 8.2, -85.5);
    ctx.stroke();
    ctx.lineWidth = 3.0;
    ctx.beginPath();
    ctx.moveTo(fg.mx - 2.2, -80.2);
    ctx.quadraticCurveTo(fg.mx, -79.2, fg.mx + 2.2, -80.2);
    ctx.stroke();
  } else if (expr === "chew") {
    // NHAI NHÓP NHÉP: giữ nguyên mắt & lông mày gốc, miệng ω nhún nhẹ + má hơi ửng
    clearMouthZone();
    boostCheekBlush(0.16);
    const chY = Math.sin(clock * 14) * 2.2;
    drawNaganoMouthW(-94.0 + chY, false, false);
  } else if (expr === "curious") {
    // TÒ MÒ: giữ nguyên mắt & lông mày gốc, miệng 'o' rỗng bé xíu chuẩn Nagano
    clearMouthZone();
    ctx.strokeStyle = ink;
    ctx.lineWidth = mouthLw;
    ctx.beginPath();
    ctx.ellipse(fg.mx, -89.0, 4.3, 5.0, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (blink) {
    // CHỚP MẮT: chỉ thay đúng 2 tròng mắt bằng nét mí khép cong mềm (giữ nguyên 100% lông mày, má hồng & miệng gốc!)
    clearEyesOnly();
    drawSoftRelaxEye(fg.lx, fg.ly + 1.2, cid === "momonga" ? 9.0 : 8.0, 2.2);
    drawSoftRelaxEye(fg.rx, fg.ry + 1.2, cid === "momonga" ? 9.0 : 8.0, 2.2);
  }

  if (sweatSide) {
    drawNaganoSweat(sweatSide * 50, -124 + ((clock * 26) % 16));
  }

  ctx.restore(); // end 3D face layer
  ctx.restore(); // end character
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
/* tusach-nori-v87 */
