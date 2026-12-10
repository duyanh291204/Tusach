/* merch.js — Tab 2: Quà & Đồ, Quả cầu 3D & Mèo quản gia Tủ kính */
"use strict";

/* ===== merch.js ===== */

// ============================
// TAB 2: QUÀ & ĐỒ (Truyện tranh/Sách có quà -> Thống kê số lượng quà -> Tên, ảnh, giá...)
// ============================
const MERCH_STATUSES = ["Đã có", "Đang săn"];

let cabinetAnimId = null;
let cabinetIsOpen = false;
let cabinetRotY = 0.28;
let cabinetRotX = -0.14;
let cabinetVelY = 0;
let cabinetVelX = 0;
let cabinetDragging = false;
let cabinetActiveStage = null;
let cabinetActiveSpecs = [];
let cabinetPage = 0;
let cabinetItemHalf = 37;
const CAB_PAGE_SIZE = 36;

function isCabinetViewActive() {
  if (document.hidden) return false;
  if (typeof modalBackdrop !== "undefined" && modalBackdrop && modalBackdrop.classList.contains("open")) return false;
  const merchView = document.getElementById("view-merch");
  return Boolean(merchView && merchView.classList.contains("active"));
}

function stopCabinetOrbit() {
  if (cabinetAnimId !== null) {
    cancelAnimationFrame(cabinetAnimId);
    cabinetAnimId = null;
  }
}

let cabinetStageW = 320;
let cabinetStageH = 376;
let cabinetNeedsLayout = true;
let cabinetSelectedEl = null;
let cabinetLastSelKey = "";
let cabinetCurrentSelectedSpec = null;

function updateCabinetSelectedLine(bestSp) {
  const lineEl = cabinetSelectedEl || document.getElementById("cabinetSelectedLine");
  if (!lineEl || !lineEl.isConnected) return;
  cabinetSelectedEl = lineEl;
  if (!cabinetIsOpen || !bestSp) {
    lineEl.classList.add("is-hidden");
    lineEl.classList.remove("is-clickable");
    lineEl.innerHTML = "";
    lineEl.dataset.cabItem = "";
    cabinetLastSelKey = cabinetIsOpen ? "" : "__closed__";
    return;
  }
  const key = `${bestSp.cabKey || ""}|1`;
  if (cabinetLastSelKey === key) return;
  cabinetLastSelKey = key;
  lineEl.classList.remove("is-hidden");
  lineEl.classList.add("is-clickable");
  lineEl.dataset.cabItem = bestSp.cabKey || "";
  lineEl.innerHTML = `Đang chọn: <span class="cab-sel-name">${esc(bestSp.itemName || "")}</span>${
    bestSp.groupTitle ? ` — <span>${esc(bestSp.groupTitle)}</span>` : ""
  }`;
}

function layoutCabinetItems(stageEl, specs) {
  const sw = cabinetStageW || 320;
  const sh = cabinetStageH || 376;
  const cx = sw * 0.5;
  const cy = sh * 0.47;
  const isWide = sw >= 540;
  const radiusY = isWide
    ? Math.max(122, Math.min(sh * 0.35, 162))
    : Math.max(78, Math.min(sw * 0.34, sh * 0.32, 124));
  const radiusX = isWide
    ? Math.max(radiusY * 1.15, Math.min(sw * 0.34, 275))
    : radiusY;
  const radiusZ = isWide ? Math.min(185, radiusX * 0.72) : radiusY;
  const perspDist = isWide ? 680 : 460;
  const cosY = Math.cos(cabinetRotY);
  const sinY = Math.sin(cabinetRotY);
  const cosX = Math.cos(cabinetRotX);
  const sinX = Math.sin(cabinetRotX);

  let bestIdx = -1;
  let bestZ = -Infinity;

  for (let i = 0; i < specs.length; i++) {
    const sp = specs[i];
    const x1 = sp.ux * cosY + sp.uz * sinY;
    const z1 = -sp.ux * sinY + sp.uz * cosY;
    const y2 = sp.uy * cosX - z1 * sinX;
    const z2 = sp.uy * sinX + z1 * cosX;

    if (z2 > bestZ) {
      bestZ = z2;
      bestIdx = i;
    }

    const depth = (z2 + 1) * 0.5;
    const persp = perspDist / (perspDist - z2 * radiusZ);
    const px = cx + x1 * radiusX * persp;
    const py = cy + y2 * radiusY * persp;
    const scale = isWide ? 0.68 + depth * 0.54 : 0.62 + depth * 0.46;
    const alpha = (0.42 + depth * 0.58).toFixed(2);
    const zIdx = 10 + Math.round(depth * 90);

    const snapX = cabinetDragging ? (px - cabinetItemHalf).toFixed(1) : Math.round(px - cabinetItemHalf);
    const snapY = cabinetDragging ? (py - cabinetItemHalf).toFixed(1) : Math.round(py - cabinetItemHalf);
    sp.el.style.transform = `translate3d(${snapX}px, ${snapY}px, 0) scale(${scale.toFixed(3)})`;
    if (sp._lastZ !== zIdx) {
      sp._lastZ = zIdx;
      sp.el.style.zIndex = String(zIdx);
    }
    if (sp._lastA !== alpha) {
      sp._lastA = alpha;
      sp.el.style.opacity = alpha;
    }
    const isFront = depth > 0.76;
    if (sp._lastFront !== isFront) {
      sp._lastFront = isFront;
      sp.el.classList.toggle("is-front", isFront);
    }
  }

  for (let i = 0; i < specs.length; i++) {
    const isSel = i === bestIdx;
    if (specs[i]._lastSel !== isSel) {
      specs[i]._lastSel = isSel;
      specs[i].el.classList.toggle("is-selected", isSel);
    }
  }
  cabinetCurrentSelectedSpec = bestIdx >= 0 ? specs[bestIdx] : null;
  updateCabinetSelectedLine(cabinetCurrentSelectedSpec);
}

// Mèo Nori quản gia đi trên thanh gỗ đáy tủ kính
// - Mở tủ: chạy ra giữa, quay lưng vẫy đuôi đẩy 2 cánh cửa mở rồi quay về chỗ ngồi
// - Đóng tủ: chạy sang mép phải nắm lấy cánh cửa kính, rồi dùng 1 tay kéo lê dần về giữa (cánh cửa bám khít đúng tay mèo theo công thức arccos!)
const cabCat = {
  canvas: null,
  ctx: null,
  hitEl: null,
  frameEl: null,
  doorL: null,
  doorR: null,
  w: 0,
  h: 50,
  dpr: 1,
  x: 0,
  dir: -1,
  phase: "sit", // "sit" | "toCenter" | "openAct" | "toRightEdge" | "grabPause" | "pullClose" | "closeRest" | "return"
  timer: 0,
  gait: 0,
  clock: 0,
  blinkT: 2.4,
  blinkDur: 0,
  mood: "normal", // "normal" | "happy" | "curious" | "sparkle" | "sleepy" | "proud"
  moodTimer: 5.5,
  lookDir: 0,
  onActionCb: null,
  acted: false,
  isPetting: false,
  bellyTimer: 0,
  fxCD: 0,
  dustCD: 0,
  sweatCD: 0,
  dizzyTimer: 0,
  spinAccum: 0,
  watchDir: 0,
  watchY: 0,
  watchMix: 0,
  ptrActive: false,
  ptrNormX: 0,
  ptrNormY: 0,
  evalNod: 0,
  evalCD: 0,
  lastEvalKey: "",
  wipeCD: 8.0,
  wipeTargetX: 0,
  wipeSide: 1,
  wipeYOff: 0,
  wipeDuration: 1.95,
  wipeSqueakCount: 0,
  fluffTimer: 0,
  pounceCD: 2.6,
  pounceTargetX: 0,
  pounceMoteSide: -1,
  pounceBackView: false,
  pounceRunTime: 0,
  knockLookDir: 0,
  gearDrop: { mix: 0, dir: -1, bounceT: 0, returning: false },
  particles: [],
  _lastHitX: -1,
  _safetyTimer: null,
};

function spawnCabCatParticle(kind, x, y, extra = {}) {
  if (!Array.isArray(cabCat.particles)) cabCat.particles = [];
  if (cabCat.particles.length > 22) cabCat.particles.shift();
  cabCat.particles.push({
    kind,
    x,
    y,
    vx: extra.vx || 0,
    vy: extra.vy || 0,
    age: 0,
    life: extra.life || 0.88,
    size: extra.size || 4.2,
    text: extra.text || "",
    color: extra.color || "",
  });
}

function drawCabCatParticles(ctx, outlineCol, onlyDust = false) {
  const list = cabCat.particles || [];
  if (!list.length) return;
  const isDark = typeof isDarkTheme === "function" && isDarkTheme();
  for (let i = 0; i < list.length; i++) {
    const p = list[i];
    if (onlyDust ? p.kind !== "dust" : p.kind === "dust") continue;
    const a = Math.max(0, 1 - p.age / p.life);
    if (a <= 0.02) continue;
    if (p.kind === "dust") {
      if (typeof isSciFiSurface === "function" && isSciFiSurface()) {
        const sp = getSciFiPropPalette();
        const sz = p.size * (0.58 + (1 - a) * 0.42);
        ctx.fillStyle = `rgba(${sp.saberRgb || sp.ledRgb}, ${(a * 0.72).toFixed(2)})`;
        ctx.fillRect(p.x - sz * 0.5, p.y - sz * 0.5, sz, sz);
      } else if (typeof isChiikawaSurface === "function" && isChiikawaSurface()) {
        const cp = getChiikawaPropPalette();
        ctx.fillStyle = `rgba(${cp.sparkRgb}, ${(a * 0.72).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.55 + (1 - a) * 0.45), 0, Math.PI * 2);
        ctx.fill();
        if (a > 0.35 && typeof drawNoriSparkle === "function") {
          drawNoriSparkle(ctx, p.x, p.y - 1, p.size * 0.72, a * 0.88);
        }

    } else if (typeof isLotrSurface === "function" && isLotrSurface()) {
        const lp = getLotrPropPalette();
        ctx.fillStyle = `rgba(${lp.emberRgb}, ${(a * 0.72).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.52 + (1 - a) * 0.45), 0, Math.PI * 2);
        ctx.fill();
        if (a > 0.38 && typeof drawNoriSparkle === "function") {
          drawNoriSparkle(ctx, p.x, p.y - 1, p.size * 0.65, a * 0.82);
        }
      } else if (typeof isWizardSurface === "function" && isWizardSurface()) {
        const wp = getWizardPropPalette();
        ctx.fillStyle = `rgba(${wp.magicRgb}, ${(a * 0.62).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.55 + (1 - a) * 0.45), 0, Math.PI * 2);
        ctx.fill();
        if (a > 0.35 && typeof drawNoriSparkle === "function") {
          drawNoriSparkle(ctx, p.x, p.y - 1, p.size * 0.7, a * 0.85);
        }
      } else {
        ctx.fillStyle = isDark
          ? `rgba(225, 220, 212, ${(a * 0.34).toFixed(2)})`
          : `rgba(140, 130, 118, ${(a * 0.34).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.7 + (1 - a) * 0.7), 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (p.kind === "heart") {
      if (typeof drawNoriHeart === "function") {
        drawNoriHeart(ctx, p.x, p.y, p.size * (0.85 + (1 - a) * 0.25), outlineCol, a);
      }
    } else if (p.kind === "star") {
      if (typeof drawNoriSparkle === "function") {
        drawNoriSparkle(ctx, p.x, p.y, p.size * (0.72 + Math.sin(p.age * 14) * 0.25), a);
      }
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
      ctx.font = p.kind === "exclaim" ? '700 11px "Be Vietnam Pro", sans-serif' : '700 10.5px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText(p.text || "♪", p.x, p.y);
      ctx.restore();
    } else if (p.kind === "peach") {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.globalAlpha = a;
      const ps = p.size * (0.78 + (1 - a) * 0.26);
      ctx.fillStyle = "#FFB6C8";
      ctx.strokeStyle = outlineCol;
      ctx.lineWidth = 0.95;
      ctx.beginPath();
      ctx.moveTo(0, -ps * 0.78);
      ctx.bezierCurveTo(ps * 0.98, -ps * 0.82, ps * 1.0, ps * 0.60, 0, ps * 0.86);
      ctx.bezierCurveTo(-ps * 1.0, ps * 0.60, -ps * 0.98, -ps * 0.82, 0, -ps * 0.78);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#6FC998";
      ctx.beginPath();
      ctx.ellipse(ps * 0.44, -ps * 0.84, ps * 0.45, ps * 0.22, -0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (p.kind === "glint") {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.globalAlpha = Math.sin(Math.min(1, p.age / p.life) * Math.PI) * 0.95;
      const gs = p.size * (0.7 + 0.5 * Math.sin((p.age / p.life) * Math.PI));
      ctx.strokeStyle = "#FFFDF4";
      ctx.lineWidth = 1.45;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(0, -gs);
      ctx.lineTo(0, gs);
      ctx.moveTo(-gs, 0);
      ctx.lineTo(gs, 0);
      ctx.stroke();
      ctx.restore();
    }
  }
}

function clearDoorPullInline() {
  if (cabCat.frameEl) cabCat.frameEl.classList.remove("is-pulling-close");
  if (cabCat.doorL) {
    cabCat.doorL.style.transform = "";
    cabCat.doorL.style.opacity = "";
  }
  if (cabCat.doorR) {
    cabCat.doorR.style.transform = "";
    cabCat.doorR.style.opacity = "";
  }
}

function setDoorAngleDeg(angDeg) {
  const ang = Math.max(0, Math.min(104, angDeg));
  const op = 0.35 + 0.65 * (1 - ang / 104);
  if (cabCat.frameEl) cabCat.frameEl.classList.add("is-pulling-close");
  if (cabCat.doorL) {
    cabCat.doorL.style.transform = `rotateY(${(-ang).toFixed(2)}deg)`;
    cabCat.doorL.style.opacity = op.toFixed(2);
  }
  if (cabCat.doorR) {
    cabCat.doorR.style.transform = `rotateY(${ang.toFixed(2)}deg)`;
    cabCat.doorR.style.opacity = op.toFixed(2);
  }
}

// Tính góc cửa khi mép cửa phải chạm chính xác mép phải tủ (W) có tính phối cảnh CSS perspective: 980px
function getCabinetEdgeAngleDeg(stageWOverride = 0) {
  const w = stageWOverride || cabCat.w || cabinetStageW || 320;
  const halfW = Math.max(1, w * 0.5);
  return (Math.atan2(980, halfW) * 180) / Math.PI;
}

// Khóa mép cánh cửa phải bám CHÍNH XÁC từng pixel theo tọa độ bàn tay (handX) trên cả Mobile lẫn PC rộng!
function setDoorAngleFromHand(handX, stageWOverride = 0) {
  const P = 980;
  const w = stageWOverride || cabCat.w || cabinetStageW || 320;
  const halfW = Math.max(1, w * 0.5);
  const u = Math.max(0, Math.min(1, (handX - halfW) / halfW));
  const A = P;
  const B = u * halfW;
  const C = P * (1 - u);
  const R = Math.hypot(A, B);
  const phi = Math.atan2(B, A);
  const th = Math.acos(Math.max(-1, Math.min(1, C / R))) - phi;
  const angDeg = Math.max(0, (th * 180) / Math.PI);
  setDoorAngleDeg(angDeg);
  return angDeg;
}

function fireCabCatCallbackOnce() {
  if (cabCat._safetyTimer) {
    clearTimeout(cabCat._safetyTimer);
    cabCat._safetyTimer = null;
  }
  if (cabCat.acted) return;
  cabCat.acted = true;
  clearDoorPullInline();
  if (typeof cabCat.onActionCb === "function") {
    const cb = cabCat.onActionCb;
    cabCat.onActionCb = null;
    cb();
  }
}

function syncCabinetCatSize(force = false) {
  if (!cabCat.canvas) return false;
  if (!force && cabCat.w >= 40) return true;
  const cw = Math.round(cabCat.canvas.clientWidth || 0);
  if (cw < 40) return false;
  const dpr = typeof getAppRenderDpr === "function" ? getAppRenderDpr(3) : Math.min(window.devicePixelRatio || 1, 2);
  if (cw === cabCat.w && cabCat.dpr === dpr && cabCat.canvas.width === Math.round(cw * dpr)) {
    return true;
  }
  const prevW = cabCat.w;
  const wasHome = cabCat.phase === "sit" || prevW < 40;
  cabCat.w = cw;
  cabCat.h = 50;
  cabCat.dpr = dpr;
  cabCat.canvas.width = Math.round(cw * dpr);
  cabCat.canvas.height = Math.round(50 * dpr);
  if (wasHome) {
    cabCat.x = cw - 44;
  } else {
    cabCat.x = Math.max(20, Math.min(cw - 16, (cabCat.x / prevW) * cw));
  }
  cabCat._lastHitX = -1;
  syncCabinetCatHit();
  return true;
}

function syncCabinetCatHit() {
  if (!cabCat.hitEl || cabCat.w < 40) return;
  const hx = Math.max(0, Math.min(cabCat.w - 72, Math.round(cabCat.x - 36)));
  if (cabCat._lastHitX !== hx) {
    cabCat._lastHitX = hx;
    cabCat.hitEl.style.transform = `translate3d(${hx}px, 0, 0)`;
  }
}

// Hạt bụi lấp lánh tối ưu GPU (pre-render sprite 1 lần, 0 createRadialGradient trong rAF, tự tắt khi tủ đóng!)
const cabDust = {
  canvas: null,
  ctx: null,
  w: 0,
  h: 0,
  dpr: 1,
  clock: 0,
  accum: 0,
  motes: [],
  sprites: {},
};

function getDustSprite(key, isStar = false) {
  const ck = key + (isStar ? "_s" : "");
  if (cabDust.sprites[ck]) return cabDust.sprites[ck];
  const sc = document.createElement("canvas");
  sc.width = 28;
  sc.height = 28;
  const sctx = sc.getContext("2d");

  if (key === "light") {
    // Tone Giấy ấm: hạt sáng kim sa & ngôi sao 4 cánh trắng-vàng nắng trong trẻo (không pha nâu đục)
    if (isStar) {
      // Quầng nắng vàng tươi mềm dịu
      const g = sctx.createRadialGradient(14, 14, 0, 14, 14, 12.5);
      g.addColorStop(0, "rgba(255,255,255,0.98)");
      g.addColorStop(0.32, "rgba(255,242,168,0.68)");
      g.addColorStop(0.68, "rgba(255,220,96,0.22)");
      g.addColorStop(1, "rgba(255,220,96,0)");
      sctx.fillStyle = g;
      sctx.fillRect(0, 0, 28, 28);

      // Ngôi sao 4 cánh ✦ thanh mảnh sắc gọn (lõi trắng tinh + viền ánh vàng tươi rực sáng)
      sctx.save();
      sctx.translate(14, 14);
      sctx.beginPath();
      sctx.moveTo(0, -11.5);
      sctx.quadraticCurveTo(0.8, -0.8, 11.5, 0);
      sctx.quadraticCurveTo(0.8, 0.8, 0, 11.5);
      sctx.quadraticCurveTo(-0.8, 0.8, -11.5, 0);
      sctx.quadraticCurveTo(-0.8, -0.8, 0, -11.5);
      sctx.closePath();
      sctx.fillStyle = "#FFFFFF";
      sctx.fill();
      sctx.strokeStyle = "rgba(255,204,58,0.85)";
      sctx.lineWidth = 1.05;
      sctx.stroke();
      sctx.restore();
    } else {
      // Hạt kim sa nhỏ trong veo: lõi trắng sáng + hào quang vàng nắng nhẹ, cực sạch
      const g = sctx.createRadialGradient(14, 14, 0, 14, 14, 11.5);
      g.addColorStop(0, "rgba(255,255,255,0.98)");
      g.addColorStop(0.28, "rgba(255,244,180,0.78)");
      g.addColorStop(0.58, "rgba(255,214,82,0.34)");
      g.addColorStop(1, "rgba(255,214,82,0)");
      sctx.fillStyle = g;
      sctx.fillRect(0, 0, 28, 28);

      // Chấm sáng trắng tinh ở tâm
      sctx.fillStyle = "#FFFFFF";
      sctx.beginPath();
      sctx.arc(14, 14, 2.2, 0, Math.PI * 2);
      sctx.fill();
    }
    cabDust.sprites[ck] = sc;
    return sc;
  }

  if (key.startsWith("scifi_")) {
    const isScifiLight = key === "scifi_light" || key === "scifi_sand";
    const rgb = key === "scifi_mid" ? "56,189,248" : key === "scifi_dark" ? "255,46,58" : key === "scifi_sand" ? "245,158,11" : "217,38,38";
    const g = sctx.createRadialGradient(14, 14, 0, 14, 14, 12.5);
    g.addColorStop(0, "rgba(255,255,255,0.96)");
    g.addColorStop(0.28, `rgba(${rgb},${isScifiLight ? 0.78 : 0.68})`);
    g.addColorStop(0.65, `rgba(${rgb},0.20)`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    sctx.fillStyle = g;
    sctx.fillRect(0, 0, 28, 28);
    if (isStar) {
      // Hạt năng lượng hình thoi/chữ thập sắc kiểu Hologram
      sctx.strokeStyle = isScifiLight ? `rgba(${rgb},0.92)` : "rgba(255,255,255,0.88)";
      sctx.lineWidth = 1.3;
      sctx.beginPath();
      sctx.moveTo(14, 5); sctx.lineTo(14, 23);
      sctx.moveTo(5, 14); sctx.lineTo(23, 14);
      sctx.stroke();
    } else {
      sctx.fillStyle = "#FFFFFF";
      sctx.fillRect(12.5, 12.5, 3, 3);
    }
    cabDust.sprites[ck] = sc;
    return sc;
  }

  if (key.startsWith("chiikawa_")) {
    const isCkDark = key === "chiikawa_dark" || key === "chiikawa_mid";
    const isCkSand = key === "chiikawa_sand";
    const isCkIce = key === "chiikawa_ice";
    const rgb = isCkDark ? "132,216,255" : isCkSand ? "246,192,64" : isCkIce ? "140,210,252" : "248,154,182";
    const g = sctx.createRadialGradient(14, 14, 0, 14, 14, 12.5);
    g.addColorStop(0, "rgba(255,255,255,0.98)");
    g.addColorStop(0.34, `rgba(${rgb},0.82)`);
    g.addColorStop(0.70, `rgba(${rgb},0.22)`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    sctx.fillStyle = g;
    sctx.fillRect(0, 0, 28, 28);
    if ((isCkIce || (!isCkDark && !isCkSand)) && isStar) {
      // Cánh hoa anh đào (Chiikawa) & hoa đào tuyết (Momonga) bay mềm
      sctx.save();
      sctx.translate(14, 14);
      sctx.rotate(isCkIce ? -0.45 : 0.35);
      sctx.fillStyle = isCkIce ? "#FFC6D8" : "#FFB4CB";
      sctx.strokeStyle = isCkIce ? "rgba(210,112,146,0.48)" : "rgba(218,108,138,0.48)";
      sctx.lineWidth = 0.8;
      sctx.beginPath();
      sctx.moveTo(0, -6.2);
      sctx.quadraticCurveTo(4.6, -1.0, 0, 6.2);
      sctx.quadraticCurveTo(-4.6, -1.0, 0, -6.2);
      sctx.closePath();
      sctx.fill();
      sctx.stroke();
      sctx.restore();
    } else if (isStar) {
      // Ngôi sao 4 cánh mật ong (Usagi) & sao đêm cực quang (Hachiware)
      sctx.save();
      sctx.translate(14, 14);
      sctx.beginPath();
      sctx.moveTo(0, -10.5);
      sctx.quadraticCurveTo(1.2, -1.2, 10.5, 0);
      sctx.quadraticCurveTo(1.2, 1.2, 0, 10.5);
      sctx.quadraticCurveTo(-1.2, 1.2, -10.5, 0);
      sctx.quadraticCurveTo(-1.2, -1.2, 0, -10.5);
      sctx.closePath();
      sctx.fillStyle = isCkSand ? "#FFF8CC" : "#F0FAFF";
      sctx.fill();
      sctx.strokeStyle = `rgba(${rgb},0.85)`;
      sctx.lineWidth = 1.0;
      sctx.stroke();
      sctx.restore();
    } else {
      // Hạt sáng nắng (Chiikawa), phấn mật ong (Usagi), tinh thể tuyết (Momonga), đom đóm ấm (Hachiware)
      sctx.fillStyle = isCkDark ? "#FFF2B2" : isCkSand ? "#FFF4B8" : "#FFFFFF";
      sctx.beginPath();
      sctx.arc(14, 14, isCkDark ? 2.6 : 2.35, 0, Math.PI * 2);
      sctx.fill();
      if (!isCkDark) {
        sctx.strokeStyle = `rgba(${rgb},0.50)`;
        sctx.lineWidth = 0.65;
        sctx.stroke();
      }
    }
    cabDust.sprites[ck] = sc;
    return sc;
  }

  if (key.startsWith("lotr_")) {
    const isLtDark = key === "lotr_dark";
    const isLtMid = key === "lotr_mid";
    const isLtIce = key === "lotr_ice";
    // Chất hạt chuẩn nghệ thuật cho từng vùng Trung Địa (v104):
    // - Mordor (dark): tàn lửa than hồng dài xéo (ember streak) — KHÔNG dùng hình ngôi sao!
    // - Rivendell (mid): đom đóm xanh trăng Ithildin (dot) xen lẫn ánh đèn vàng ấm (star)
    // - Minas Tirith (ice): cánh hoa Bạch Thụ / bông tuyết trắng viền xanh lam mảnh nổi trên trời sáng
    // - Anduin (light): hạt bụi nắng mật ong ấm có hào quang hổ phách rõ trên nền hẻm sông
    if (isLtDark) {
      const g = sctx.createRadialGradient(14, 14, 0, 14, 14, 13);
      g.addColorStop(0, "rgba(255,244,182,0.96)");
      g.addColorStop(0.30, "rgba(255,112,28,0.82)");
      g.addColorStop(0.68, "rgba(218,48,12,0.24)");
      g.addColorStop(1, "rgba(218,48,12,0)");
      sctx.fillStyle = g;
      sctx.fillRect(0, 0, 28, 28);
      sctx.save();
      sctx.translate(14, 14);
      sctx.rotate(isStar ? -0.42 : 0.28);
      sctx.fillStyle = isStar ? "#FFF2B2" : "#FFD078";
      sctx.beginPath();
      sctx.ellipse(0, 0, isStar ? 1.5 : 1.7, isStar ? 5.8 : 3.4, 0, 0, Math.PI * 2);
      sctx.fill();
      sctx.restore();
      cabDust.sprites[ck] = sc;
      return sc;
    }

    const rgb = isLtIce ? "118,162,214" : isLtMid ? (isStar ? "255,204,112" : "182,226,255") : "216,158,44";
    const g = sctx.createRadialGradient(14, 14, 0, 14, 14, 13);
    if (isLtIce) {
      g.addColorStop(0, "rgba(255,255,255,0.98)");
      g.addColorStop(0.36, "rgba(222,240,255,0.88)");
      g.addColorStop(0.70, "rgba(110,152,204,0.34)");
      g.addColorStop(1, "rgba(110,152,204,0)");
    } else if (!isLtMid) {
      g.addColorStop(0, "rgba(255,250,224,0.98)");
      g.addColorStop(0.34, "rgba(244,196,80,0.88)");
      g.addColorStop(0.70, "rgba(192,132,32,0.32)");
      g.addColorStop(1, "rgba(192,132,32,0)");
    } else {
      g.addColorStop(0, isStar ? "rgba(255,248,214,0.98)" : "rgba(255,255,254,0.98)");
      g.addColorStop(0.34, `rgba(${rgb},0.84)`);
      g.addColorStop(0.70, `rgba(${rgb},0.26)`);
      g.addColorStop(1, `rgba(${rgb},0)`);
    }
    sctx.fillStyle = g;
    sctx.fillRect(0, 0, 28, 28);

    if (isLtIce && isStar) {
      // Cánh hoa Bạch Thụ Gondor mềm mại
      sctx.save();
      sctx.translate(14, 14);
      sctx.rotate(-0.48);
      sctx.fillStyle = "#FFFFFF";
      sctx.strokeStyle = "rgba(74,110,154,0.44)";
      sctx.lineWidth = 0.75;
      sctx.beginPath();
      sctx.moveTo(0, -6.2);
      sctx.quadraticCurveTo(3.8, -1.2, 0, 6.2);
      sctx.quadraticCurveTo(-3.8, -1.2, 0, -6.2);
      sctx.closePath();
      sctx.fill();
      sctx.stroke();
      sctx.restore();
    } else if (isStar) {
      sctx.save();
      sctx.translate(14, 14);
      sctx.beginPath();
      sctx.moveTo(0, -9.8);
      sctx.quadraticCurveTo(1.0, -1.0, 9.8, 0);
      sctx.quadraticCurveTo(1.0, 1.0, 0, 9.8);
      sctx.quadraticCurveTo(-1.0, 1.0, -9.8, 0);
      sctx.quadraticCurveTo(-1.0, -1.0, 0, -9.8);
      sctx.closePath();
      sctx.fillStyle = isLtMid ? "#FFF0BC" : "#FFF5C8";
      sctx.fill();
      if (!isLtMid) {
        sctx.strokeStyle = "rgba(164,114,24,0.38)";
        sctx.lineWidth = 0.7;
        sctx.stroke();
      }
      sctx.restore();
    } else {
      sctx.fillStyle = isLtIce ? "#FFFFFF" : isLtMid ? "#F0FAFF" : "#FFF6CC";
      sctx.beginPath();
      sctx.arc(14, 14, isLtIce ? 2.5 : 2.3, 0, Math.PI * 2);
      sctx.fill();
      if (isLtIce) {
        sctx.strokeStyle = "rgba(86,126,174,0.44)";
        sctx.lineWidth = 0.65;
        sctx.stroke();
      }
    }
    cabDust.sprites[ck] = sc;
    return sc;
  }

  if (key.startsWith("wizard_")) {
    const isWzMid = key === "wizard_mid";
    const isWzEme = key === "wizard_emerald";
    const isWzDark = key === "wizard_dark";
    if (isWzEme && !isStar) {
      const bg = sctx.createRadialGradient(14, 14, 1, 14, 14, 12);
      bg.addColorStop(0, "rgba(186,255,224,0.16)");
      bg.addColorStop(0.65, "rgba(116,236,178,0.42)");
      bg.addColorStop(1, "rgba(64,196,136,0)");
      sctx.fillStyle = bg;
      sctx.beginPath(); sctx.arc(14, 14, 12, 0, Math.PI * 2); sctx.fill();
      sctx.strokeStyle = "rgba(218,255,238,0.88)";
      sctx.lineWidth = 1.35;
      sctx.beginPath(); sctx.arc(14, 14, 6.4, 0, Math.PI * 2); sctx.stroke();
      sctx.fillStyle = "rgba(255,255,255,0.92)";
      sctx.beginPath(); sctx.arc(11.6, 11.6, 1.85, 0, Math.PI * 2); sctx.fill();
      cabDust.sprites[ck] = sc;
      return sc;
    }
    const rgb = isWzEme ? "128,242,184" : isWzMid ? "178,224,255" : isWzDark ? "255,186,74" : "255,216,74";
    const g = sctx.createRadialGradient(14, 14, 0, 14, 14, 13.5);
    g.addColorStop(0, isWzDark ? "rgba(255,250,218,0.98)" : "rgba(255,255,252,0.98)");
    g.addColorStop(0.32, `rgba(${rgb},0.80)`);
    g.addColorStop(0.68, `rgba(${rgb},0.22)`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    sctx.fillStyle = g;
    sctx.fillRect(0, 0, 28, 28);
    if (isStar) {
      sctx.save();
      sctx.translate(14, 14);
      sctx.beginPath();
      sctx.moveTo(0, -11.8);
      sctx.quadraticCurveTo(1.2, -1.2, 11.8, 0);
      sctx.quadraticCurveTo(1.2, 1.2, 0, 11.8);
      sctx.quadraticCurveTo(-1.2, 1.2, -11.8, 0);
      sctx.quadraticCurveTo(-1.2, -1.2, 0, -11.8);
      sctx.closePath();
      sctx.fillStyle = isWzDark ? "#FFF8DC" : "#FFFFFF";
      sctx.fill();
      sctx.restore();
    } else if (isWzDark) {
      sctx.fillStyle = "#FFF5CC";
      sctx.beginPath(); sctx.ellipse(14, 14, 2.2, 3.0, 0.25, 0, Math.PI * 2); sctx.fill();
    } else if (!isWzMid) {
      sctx.fillStyle = "#FFFBE2";
      sctx.beginPath(); sctx.ellipse(14, 14, 2.6, 1.8, -0.35, 0, Math.PI * 2); sctx.fill();
    } else {
      sctx.fillStyle = "#F4FAFF";
      sctx.beginPath(); sctx.arc(14, 14, 2.1, 0, Math.PI * 2); sctx.fill();
    }
    cabDust.sprites[ck] = sc;
    return sc;
  }

  const g = sctx.createRadialGradient(14, 14, 0, 14, 14, 13.5);
  const rgb = key === "mid" ? "238,248,255" : "255,238,186";
  // Hạt bụi mờ ảo kiểu bokeh mềm nhẹ (bỏ lõi trắng gắt)
  g.addColorStop(0, "rgba(255,255,255,0.72)");
  g.addColorStop(0.24, `rgba(${rgb},0.42)`);
  g.addColorStop(0.54, `rgba(${rgb},0.16)`);
  g.addColorStop(0.82, `rgba(${rgb},0.04)`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  sctx.fillStyle = g;
  sctx.fillRect(0, 0, 28, 28);
  if (isStar) {
    // Tia sáng dịu mềm thay vì vạch chữ thập sắc cứng
    const hg = sctx.createLinearGradient(4, 14, 24, 14);
    hg.addColorStop(0, `rgba(${rgb},0)`);
    hg.addColorStop(0.5, "rgba(255,255,255,0.48)");
    hg.addColorStop(1, `rgba(${rgb},0)`);
    sctx.fillStyle = hg;
    sctx.fillRect(4, 13.2, 20, 1.6);
    const vg = sctx.createLinearGradient(14, 4, 14, 24);
    vg.addColorStop(0, `rgba(${rgb},0)`);
    vg.addColorStop(0.5, "rgba(255,255,255,0.48)");
    vg.addColorStop(1, `rgba(${rgb},0)`);
    sctx.fillStyle = vg;
    sctx.fillRect(13.2, 4, 1.6, 20);
  }
  cabDust.sprites[ck] = sc;
  return sc;
}

function getArgonathFxSprites() {
  if (cabDust._argSprites) return cabDust._argSprites;
  const makeDot = (coreCol, midCol, edgeCol) => {
    const sc = document.createElement("canvas");
    sc.width = 24;
    sc.height = 24;
    const sctx = sc.getContext("2d");
    const g = sctx.createRadialGradient(12, 12, 0, 12, 12, 11);
    g.addColorStop(0, coreCol);
    g.addColorStop(0.38, midCol);
    g.addColorStop(1, edgeCol);
    sctx.fillStyle = g;
    sctx.fillRect(0, 0, 24, 24);
    return sc;
  };

  // Lớp xa (bụi nắng #FFF3DB) & Lớp gần (70% vàng ấm #FFE2BA, 30% xanh ngọc dịu #A8E6DC)
  const farDust = makeDot("rgba(255,243,219,0.95)", "rgba(255,243,219,0.34)", "rgba(255,243,219,0)");
  const nearGold = makeDot("rgba(255,246,229,0.98)", "rgba(255,226,186,0.46)", "rgba(255,226,186,0)");
  const nearTeal = makeDot("rgba(232,252,248,0.96)", "rgba(168,230,220,0.44)", "rgba(168,230,220,0)");

  // Pre-render sao kim cương 4 cánh ánh nắng lóe trên mặt sông Anduin
  const sparkleGold4 = document.createElement("canvas");
  sparkleGold4.width = 28; sparkleGold4.height = 28;
  const sgctx = sparkleGold4.getContext("2d");
  sgctx.translate(14, 14);
  const sgg = sgctx.createRadialGradient(0, 0, 0.5, 0, 0, 13);
  sgg.addColorStop(0, "rgba(255,253,242,0.96)");
  sgg.addColorStop(0.30, "rgba(255,232,172,0.60)");
  sgg.addColorStop(0.68, "rgba(226,192,118,0.18)");
  sgg.addColorStop(1, "rgba(226,192,118,0)");
  sgctx.fillStyle = sgg; sgctx.beginPath(); sgctx.arc(0, 0, 13, 0, Math.PI * 2); sgctx.fill();
  sgctx.fillStyle = "#FFFDF4";
  sgctx.beginPath();
  sgctx.moveTo(0, -11.0); sgctx.quadraticCurveTo(1.1, -1.1, 11.0, 0);
  sgctx.quadraticCurveTo(1.1, 1.1, 0, 11.0); sgctx.quadraticCurveTo(-1.1, 1.1, -11.0, 0);
  sgctx.quadraticCurveTo(-1.1, -1.1, 0, -11.0); sgctx.closePath(); sgctx.fill();

  // Pre-render bóng đại bàng / chim sông sải cánh bay lướt qua hẻm núi Emyn Muil
  const eagleSprite = document.createElement("canvas");
  eagleSprite.width = 32; eagleSprite.height = 16;
  const ectx = eagleSprite.getContext("2d");
  ectx.translate(16, 8);
  ectx.fillStyle = "#263C40";
  ectx.beginPath();
  ectx.moveTo(0, 0.8);
  ectx.quadraticCurveTo(-5.8, -4.4, -14.0, -1.8);
  ectx.quadraticCurveTo(-6.8, -0.6, -1.8, 2.4);
  ectx.lineTo(0, 4.4);
  ectx.lineTo(1.8, 2.4);
  ectx.quadraticCurveTo(6.8, -0.6, 14.0, -1.8);
  ectx.quadraticCurveTo(5.8, -4.4, 0, 0.8);
  ectx.closePath();
  ectx.fill();

  // Pre-render dải bọt sóng trắng & nước hắt sáng quanh chân bệ đá tượng Argonath
  const foamSheen = document.createElement("canvas");
  foamSheen.width = 140; foamSheen.height = 24;
  const fctx = foamSheen.getContext("2d");
  fctx.save();
  fctx.translate(70, 12);
  fctx.scale(1, 12 / 70);
  const fg = fctx.createRadialGradient(0, 0, 6, 0, 0, 68);
  fg.addColorStop(0, "rgba(255, 250, 234, 0.70)");
  fg.addColorStop(0.55, "rgba(182, 224, 214, 0.28)");
  fg.addColorStop(1, "rgba(182, 224, 214, 0)");
  fctx.fillStyle = fg;
  fctx.beginPath(); fctx.arc(0, 0, 68, 0, Math.PI * 2); fctx.fill();
  fctx.restore();

  // Pre-render vệt dòng chảy sông Anduin (trượt mượt từ khe xa về tiền cảnh 60fps!)
  const currentRibbon = document.createElement("canvas");
  currentRibbon.width = 72; currentRibbon.height = 14;
  const crctx = currentRibbon.getContext("2d");
  const crg = crctx.createLinearGradient(0, 7, 72, 7);
  crg.addColorStop(0, "rgba(255, 246, 224, 0)");
  crg.addColorStop(0.28, "rgba(255, 244, 214, 0.44)");
  crg.addColorStop(0.50, "rgba(255, 252, 238, 0.78)");
  crg.addColorStop(0.72, "rgba(188, 228, 220, 0.42)");
  crg.addColorStop(1, "rgba(188, 228, 220, 0)");
  crctx.fillStyle = crg;
  crctx.beginPath();
  crctx.ellipse(36, 7, 34, 2.2, 0, 0, Math.PI * 2);
  crctx.fill();

  // Pre-render bọt nước mũi xuồng Lothlórien nhấp nhô 60fps
  const bowFoam = document.createElement("canvas");
  bowFoam.width = 40; bowFoam.height = 14;
  const bfctx = bowFoam.getContext("2d");
  bfctx.save();
  bfctx.translate(20, 7);
  bfctx.scale(1, 7 / 20);
  const bfg = bfctx.createRadialGradient(0, 0, 2, 0, 0, 19);
  bfg.addColorStop(0, "rgba(255, 252, 238, 0.76)");
  bfg.addColorStop(0.55, "rgba(216, 238, 228, 0.30)");
  bfg.addColorStop(1, "rgba(216, 238, 228, 0)");
  bfctx.fillStyle = bfg;
  bfctx.beginPath(); bfctx.arc(0, 0, 19, 0, Math.PI * 2); bfctx.fill();
  bfctx.restore();

  // Pre-render chùm tia God Ray xiên mềm (feather 4 chiều -> 0 để không bao giờ lộ cạnh chữ nhật!)
  const rayCanvas = document.createElement("canvas");
  rayCanvas.width = 160;
  rayCanvas.height = 260;
  const rctx = rayCanvas.getContext("2d");
  const rg = rctx.createLinearGradient(80, 0, 80, 260);
  rg.addColorStop(0, "rgba(255, 226, 186, 0)");
  rg.addColorStop(0.24, "rgba(255, 226, 186, 0.22)");
  rg.addColorStop(0.66, "rgba(217, 205, 164, 0.06)");
  rg.addColorStop(1, "rgba(217, 205, 164, 0)");
  rctx.fillStyle = rg;
  rctx.beginPath();
  rctx.moveTo(64, 0);
  rctx.lineTo(96, 0);
  rctx.lineTo(154, 260);
  rctx.lineTo(6, 260);
  rctx.closePath();
  rctx.fill();
  rctx.globalCompositeOperation = "destination-in";
  const rhg = rctx.createLinearGradient(0, 0, 160, 0);
  rhg.addColorStop(0, "rgba(0,0,0,0)");
  rhg.addColorStop(0.22, "rgba(0,0,0,0.85)");
  rhg.addColorStop(0.50, "rgba(0,0,0,1)");
  rhg.addColorStop(0.78, "rgba(0,0,0,0.85)");
  rhg.addColorStop(1, "rgba(0,0,0,0)");
  rctx.fillStyle = rhg;
  rctx.fillRect(0, 0, 160, 260);

  // Pre-render dải sương mù hẻm núi hình elip loang mềm (#D9CDA4 giữa khe sáng -> #7DA39D hai bên)
  const mistCanvas = document.createElement("canvas");
  mistCanvas.width = 320;
  mistCanvas.height = 84;
  const mctx = mistCanvas.getContext("2d");
  const mhg = mctx.createLinearGradient(0, 42, 320, 42);
  mhg.addColorStop(0, "rgba(125, 163, 157, 0)");
  mhg.addColorStop(0.24, "rgba(125, 163, 157, 0.26)");
  mhg.addColorStop(0.50, "rgba(217, 205, 164, 0.42)");
  mhg.addColorStop(0.76, "rgba(125, 163, 157, 0.26)");
  mhg.addColorStop(1, "rgba(125, 163, 157, 0)");
  mctx.fillStyle = mhg;
  mctx.fillRect(0, 0, 320, 84);
  mctx.globalCompositeOperation = "destination-in";
  mctx.save();
  mctx.translate(160, 42);
  mctx.scale(1.0, 42 / 160);
  const mrad = mctx.createRadialGradient(0, 0, 10, 0, 0, 158);
  mrad.addColorStop(0, "rgba(0,0,0,1)");
  mrad.addColorStop(0.62, "rgba(0,0,0,0.55)");
  mrad.addColorStop(1, "rgba(0,0,0,0)");
  mctx.fillStyle = mrad;
  mctx.beginPath();
  mctx.arc(0, 0, 158, 0, Math.PI * 2);
  mctx.fill();
  mctx.restore();

  cabDust._argSprites = { farDust, nearGold, nearTeal, sparkleGold4, eagleSprite, foamSheen, currentRibbon, bowFoam, rayCanvas, mistCanvas };
  return cabDust._argSprites;
}

function initCabinetDust(canvasEl) {
  cabDust.canvas = canvasEl || null;
  cabDust.ctx = canvasEl ? canvasEl.getContext("2d") : null;
  cabDust.w = 0;
  cabDust.h = 0;
  cabDust.clock = 0;
  cabDust.accum = 0;
  cabDust.motes = [];
  cabDust.argFarMotes = [];
  cabDust.argNearMotes = [];
  cabDust.argGlints = [];
  if (!canvasEl) return;

  const count = 96;
  for (let i = 0; i < count; i++) {
    cabDust.motes.push({
      t: Math.random(),
      spread: (Math.random() * 2 - 1) * 0.98,
      speed: 0.012 + Math.random() * 0.025,
      swayPhase: Math.random() * Math.PI * 2,
      swayFreq: 0.45 + Math.random() * 0.95,
      swayAmp: 4 + Math.random() * 9,
      twinklePhase: Math.random() * Math.PI * 2,
      twinkleFreq: 1.6 + Math.random() * 2.8,
      r: 0.72 + Math.random() * 1.15,
      isStar: i % 3 === 0,
    });
  }

  // Lớp xa (bụi nắng): 28 hạt 0.8-1.5px màu #FFF3DB bay chậm trong vùng tia nắng
  for (let i = 0; i < 28; i++) {
    cabDust.argFarMotes.push({
      t: Math.random(),
      spread: (Math.random() * 2 - 1) * 0.44,
      speed: 0.008 + Math.random() * 0.014,
      swayPhase: Math.random() * Math.PI * 2,
      swayFreq: 0.35 + Math.random() * 0.55,
      swayAmp: 3 + Math.random() * 6,
      twinklePhase: Math.random() * Math.PI * 2,
      twinkleFreq: 0.9 + Math.random() * 1.4,
      pxSize: 0.8 + Math.random() * 0.7,
    });
  }

  // Lớp gần (đom đóm / hạt phép): 15 hạt (12-18) cỡ 1.5-2.8px, 70% #FFE2BA & 30% #A8E6DC
  for (let i = 0; i < 15; i++) {
    cabDust.argNearMotes.push({
      xNorm: 0.14 + Math.random() * 0.72,
      yNorm: 0.16 + Math.random() * 0.72,
      vx: (Math.random() * 2 - 1) * 0.012,
      vy: -0.006 - Math.random() * 0.010,
      swayPhase: Math.random() * Math.PI * 2,
      swayFreq: 0.45 + Math.random() * 0.75,
      swayAmp: 6 + Math.random() * 12,
      fadePhase: Math.random() * Math.PI * 2,
      fadeFreq: 0.65 + Math.random() * 1.15,
      pxSize: 1.5 + Math.random() * 1.3,
      isTeal: i % 10 >= 7, // 70% vàng ấm #FFE2BA, 30% xanh ngọc dịu #A8E6DC
    });
  }

  // Specular glints lệch pha dọc dải sáng giữa lòng sông Anduin
  for (let i = 0; i < 14; i++) {
    cabDust.argGlints.push({
      rowFrac: (i + 0.4) / 14,
      xOff: (Math.random() * 2 - 1) * 0.56,
      len: 7 + Math.random() * 11,
      phase: Math.random() * Math.PI * 2,
      freq: 1.4 + Math.random() * 2.2,
      isHi: i % 2 === 0,
    });
  }

  syncCabinetDustSize(true);
}

function syncCabinetDustSize(force = false) {
  if (!cabDust.canvas) return false;
  if (!force && cabDust.w >= 40 && cabDust.h >= 40) return true;
  const cw = Math.round(cabDust.canvas.clientWidth || 0);
  const ch = Math.round(cabDust.canvas.clientHeight || 0);
  if (cw < 40 || ch < 40) return false;
  const dpr = typeof getAppRenderDpr === "function" ? getAppRenderDpr(2.5) : Math.min(window.devicePixelRatio || 1, 1.5);
  if (cw === cabDust.w && ch === cabDust.h && cabDust.dpr === dpr) return true;
  cabDust.w = cw;
  cabDust.h = ch;
  cabDust.dpr = dpr;
  cabDust.canvas.width = Math.round(cw * dpr);
  cabDust.canvas.height = Math.round(ch * dpr);
  return true;
}

function getLotrCloudSprites() {
  if (cabDust._lotrCloudSprites) return cabDust._lotrCloudSprites;
  const makeCloud = (topCol, botCol, rimCol, glowRgb, litBottom = false) => {
    const cw = 260, ch = 118;
    const cx0 = cw * 0.5, cy0 = ch * 0.58;
    const puffs = [
      [-64, 11, 18], [-44, 3, 25], [-20, -6, 30], [4, -12, 32],
      [28, -5, 27], [48, 4, 22], [66, 11, 16],
      [-32, 13, 24], [-4, 12, 27], [22, 12, 24], [44, 13, 19],
    ];

    const maskC = document.createElement("canvas");
    maskC.width = cw; maskC.height = ch;
    const mctx = maskC.getContext("2d");
    mctx.translate(cx0, cy0);
    for (let i = 0; i < puffs.length; i++) {
      const [px0, py0, pr] = puffs[i];
      const pg = mctx.createRadialGradient(px0, py0, pr * 0.14, px0, py0, pr * 1.18);
      pg.addColorStop(0, "rgba(255,255,255,1)");
      pg.addColorStop(0.52, "rgba(255,255,255,0.92)");
      pg.addColorStop(0.80, "rgba(255,255,255,0.44)");
      pg.addColorStop(1, "rgba(255,255,255,0)");
      mctx.fillStyle = pg;
      mctx.beginPath(); mctx.arc(px0, py0, pr * 1.18, 0, Math.PI * 2); mctx.fill();
    }
    mctx.globalCompositeOperation = "destination-in";
    const baseCut = mctx.createLinearGradient(0, -52, 0, 30);
    baseCut.addColorStop(0, "rgba(0,0,0,1)");
    baseCut.addColorStop(0.76, "rgba(0,0,0,1)");
    baseCut.addColorStop(0.92, "rgba(0,0,0,0.42)");
    baseCut.addColorStop(1, "rgba(0,0,0,0)");
    mctx.fillStyle = baseCut;
    mctx.fillRect(-cx0, -cy0, cw, ch);

    const rimC = document.createElement("canvas");
    rimC.width = cw; rimC.height = ch;
    const rctx = rimC.getContext("2d");
    rctx.drawImage(maskC, 0, 0);
    rctx.globalCompositeOperation = "source-in";
    rctx.fillStyle = rimCol;
    rctx.fillRect(0, 0, cw, ch);
    rctx.globalCompositeOperation = "destination-out";
    rctx.drawImage(maskC, 0, litBottom ? -5.0 : 5.4);

    const bodyC = document.createElement("canvas");
    bodyC.width = cw; bodyC.height = ch;
    const bctx = bodyC.getContext("2d");
    bctx.drawImage(maskC, 0, 0);
    bctx.globalCompositeOperation = "source-in";
    const bg = bctx.createLinearGradient(0, cy0 - 44, 0, cy0 + 22);
    bg.addColorStop(0, topCol);
    bg.addColorStop(0.55, topCol);
    bg.addColorStop(1, botCol);
    bctx.fillStyle = bg;
    bctx.fillRect(0, 0, cw, ch);

    const sc = document.createElement("canvas");
    sc.width = cw; sc.height = ch;
    const c = sc.getContext("2d");

    // Soft atmospheric glow behind drifting cloud
    c.save();
    c.translate(cx0, cy0 + (litBottom ? 8 : -7));
    c.scale(1.0, 0.45);
    const hg = c.createRadialGradient(0, 0, 8, 0, 0, 82);
    hg.addColorStop(0, `rgba(${glowRgb}, 0.34)`);
    hg.addColorStop(0.52, `rgba(${glowRgb}, 0.12)`);
    hg.addColorStop(1, `rgba(${glowRgb}, 0)`);
    c.fillStyle = hg;
    c.beginPath(); c.arc(0, 0, 82, 0, Math.PI * 2); c.fill();
    c.restore();

    c.drawImage(bodyC, 0, 0);
    c.save();
    c.globalCompositeOperation = "screen";
    c.globalAlpha = 0.85;
    c.drawImage(rimC, 0, 0);
    c.restore();

    if (typeof releaseCanvas === "function") {
      releaseCanvas(maskC);
      releaseCanvas(rimC);
      releaseCanvas(bodyC);
    }
    return sc;
  };

  cabDust._lotrCloudSprites = {
    argonath: makeCloud("rgba(255,252,238,0.82)", "rgba(176,196,184,0.46)", "rgba(255,252,232,0.96)", "255,236,188", false),
    minas:    makeCloud("rgba(255,253,246,0.86)", "rgba(178,204,230,0.48)", "rgba(255,254,240,0.96)", "255,244,210", false),
    rivendell:makeCloud("rgba(46,82,134,0.54)",   "rgba(14,28,56,0.34)",    "rgba(238,250,255,0.92)", "174,224,255", false),
    mordor:   makeCloud("rgba(18,6,6,0.78)",      "rgba(72,20,10,0.58)",    "rgba(255,176,78,0.92)",  "255,112,34",  true),
  };
  return cabDust._lotrCloudSprites;
}

function drawLotrDriftingClouds(ctx, w, fy, t, mode) {
  const csp = getLotrCloudSprites();
  const isWide = w >= 540;
  const sprite = mode === "dark" ? csp.mordor : mode === "mid" ? csp.rivendell : mode === "ice" ? csp.minas : csp.argonath;
  const specs =
    mode === "dark"
      ? [
          { seed: 0.14, y: fy * 0.07, cw: isWide ? 220 : 128, spd: 4.8, a: 0.42 },
          { seed: 0.62, y: fy * 0.18, cw: isWide ? 185 : 108, spd: 3.1, a: 0.34 },
        ]
      : mode === "mid"
      ? [
          { seed: 0.10, y: fy * 0.08, cw: isWide ? 196 : 114, spd: 3.0, a: 0.36 },
          { seed: 0.58, y: fy * 0.21, cw: isWide ? 162 : 96,  spd: 2.1, a: 0.28 },
        ]
      : [
          { seed: 0.08, y: fy * 0.07, cw: isWide ? 210 : 122, spd: 3.8, a: 0.36 },
          { seed: 0.54, y: fy * 0.19, cw: isWide ? 174 : 104, spd: 2.5, a: 0.28 },
          { seed: 0.82, y: fy * 0.12, cw: isWide ? 148 : 88,  spd: 4.5, a: 0.22 },
        ];
  ctx.save();
  for (let i = 0; i < specs.length; i++) {
    const cl = specs[i];
    const span = w + cl.cw * 1.45;
    const px = ((cl.seed * span + t * cl.spd) % span) - cl.cw * 0.72;
    const ch = cl.cw * (112 / 260);
    const bob = Math.sin(t * 0.42 + i * 2.1) * 2.0;
    ctx.globalAlpha = cl.a;
    ctx.drawImage(sprite, px, cl.y + bob, cl.cw, ch);
  }
  ctx.restore();
}

function updateAndDrawArgonathLiveFx(ctx, w, h, stepDt) {
  const sp = getArgonathFxSprites();
  const M = typeof getLotrSceneMetrics === "function"
    ? getLotrSceneMetrics(w, h)
    : {
        cx: w * 0.5, fh: Math.round(Math.max(54, Math.min(64, h * 0.135))), fy: h - Math.round(Math.max(54, Math.min(64, h * 0.135))),
        unit: Math.min((h - 58) / 318, w / 350, 1.38),
        statScale: Math.min(w / 320, (h - 58) / 260, 1.42), gorgeHalf: w * 0.28,
        leftX: w * 0.22, rightX: w * 0.78, riverHalfW: Math.min(w * 0.44, 224),
        argWaterlineY: (h - 58) * 0.875,
        argBoats: [[w * 0.38, h - 38, 0.96, 3], [w * 0.50, h - 28, 1.06, 3], [w * 0.62, h - 39, 0.90, 2]],
      };
  const { cx, fh, fy, unit, statScale, gorgeHalf, leftX, rightX, riverHalfW, argWaterlineY, argBoats } = M;
  const wlY = argWaterlineY || (fy * 0.875);
  const uA = unit || 1;
  const t = cabDust.clock;

  // 0. Mây hẻm núi Anduin trôi siêu chậm phía tầng cao
  drawLotrDriftingClouds(ctx, w, fy, t, "light");

  // 1. 3 Đại bàng phương Bắc / chim sông sải cánh bay lượn chậm qua khe nắng Emyn Muil
  ctx.save();
  [
    { seed: 0.12, yF: 0.26, spd: 8.5, sc: 0.56, flapSpd: 3.8, a: 0.72 },
    { seed: 0.52, yF: 0.33, spd: 6.4, sc: 0.42, flapSpd: 4.5, a: 0.58 },
    { seed: 0.80, yF: 0.21, spd: 5.2, sc: 0.34, flapSpd: 4.1, a: 0.48 },
  ].forEach((bd, idx) => {
    const span = gorgeHalf * 2.15;
    const bx = (cx - span * 0.5) + ((bd.seed * span + t * bd.spd) % span);
    const by = fy * bd.yF + Math.sin(t * 0.72 + idx * 2.2) * 5.5 * uA;
    const flapY = 0.45 + 0.55 * Math.abs(Math.cos(t * bd.flapSpd + idx * 1.7));
    const bw = 26 * bd.sc * uA;
    const bh = 13 * bd.sc * uA;
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(Math.cos(t * 0.72 + idx * 2.2) * 0.08);
    ctx.scale(1, flapY);
    ctx.globalAlpha = bd.a * Math.sin(((bx - (cx - span * 0.5)) / span) * Math.PI);
    ctx.drawImage(sp.eagleSprite, -bw * 0.5, -bh * 0.5, bw, bh);
    ctx.restore();
  });
  ctx.restore();

  // 2. God Rays (screen blend) quét ngang & thở nhịp chậm trải rộng đều theo gorgeHalf
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  const rayCycle = (t / 14.0) * Math.PI * 2;
  const rayConfigs = [
    { baseOff: -0.34, sweep: 12, scaleX: 1.08, phase: 0 },
    { baseOff: 0.04,  sweep: 15, scaleX: 1.36, phase: 2.1 },
    { baseOff: 0.36,  sweep: 10, scaleX: 0.96, phase: 4.2 },
  ];
  for (let i = 0; i < rayConfigs.length; i++) {
    const rc = rayConfigs[i];
    const pulse = 0.5 + 0.5 * Math.sin(rayCycle + rc.phase);
    const alpha = 0.36 + 0.64 * pulse;
    const dx = cx + gorgeHalf * rc.baseOff + Math.sin(rayCycle * 0.5 + rc.phase) * rc.sweep;
    const rw = Math.min(gorgeHalf * 0.95, 195) * rc.scaleX;
    ctx.globalAlpha = alpha;
    ctx.drawImage(sp.rayCanvas, dx - rw * 0.5, 0, rw, fy * 1.02);
  }
  ctx.restore();

  // 3. Ánh nước sông hắt ngược (Water Caustic Bounce) & Bọt sóng trắng vỗ nhịp quanh chân bệ đá ướt của 2 tượng vua
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  [leftX, rightX].forEach((bx, idx) => {
    const wave = 0.52 + 0.28 * Math.sin(t * 1.9 + idx * 2.1) + 0.20 * Math.sin(t * 4.3 + idx * 1.3);
    const cw = 88 * statScale;
    const ch = 18 * statScale;
    ctx.globalAlpha = 0.16 + wave * 0.18;
    ctx.drawImage(sp.mistCanvas, bx - cw * 0.5, fy - ch * 0.72, cw, ch);
    const fw = (110 + wave * 14) * statScale;
    const fh0 = (14 + wave * 3) * statScale;
    ctx.globalAlpha = 0.26 + wave * 0.22;
    ctx.drawImage(sp.foamSheen, bx - fw * 0.5, fy + 2 - fh0 * 0.45, fw, fh0);
  });
  ctx.restore();

  // 4. Sương hẻm núi 2 tầng trôi ngang siêu chậm phía trên đường giao mặt nước `wlY`
  const mistShift1 = Math.sin(t * 0.16) * 18;
  const mistShift2 = Math.cos(t * 0.12) * 14;
  const mistW = Math.min(w * 0.94, Math.max(gorgeHalf * 2.55, 360));
  ctx.save();
  ctx.globalAlpha = 0.50;
  ctx.drawImage(sp.mistCanvas, cx - mistW * 0.5 + mistShift1, wlY - 26, mistW, 48);
  ctx.globalAlpha = 0.32;
  ctx.drawImage(sp.mistCanvas, cx - mistW * 0.44 + mistShift2, wlY - 10, mistW * 0.88, 34);
  ctx.restore();

  // 5. DÒNG CHẢY SÔNG ANDUIN 60FPS: 10 vệt sáng mặt nước chảy xuôi dòng từ khe xa (`wlY`) nở rộng dần về tiền cảnh (`h`)!
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  const waterSpanH = Math.max(36, h - wlY - 4);
  for (let i = 0; i < 10; i++) {
    const pr = ((t * (0.14 + (i % 3) * 0.032)) + i * 0.103) % 1;
    const persp = pr * pr * 0.65 + pr * 0.35;
    const lane = Math.sin(i * 2.38) * 0.62;
    const rx0 = cx + lane * riverHalfW * (0.16 + persp * 0.86) + Math.sin(t * 0.9 + i) * 2.4;
    const ry0 = wlY + 3 + persp * waterSpanH;
    const rw0 = (16 + persp * 42) * uA;
    const rh0 = (3.2 + persp * 6.0) * uA;
    ctx.globalAlpha = Math.sin(pr * Math.PI) * (0.34 + (i % 2) * 0.14);
    ctx.drawImage(sp.currentRibbon, rx0 - rw0 * 0.5, ry0 - rh0 * 0.5, rw0, rh0);
  }
  ctx.restore();

  // 6. Vòng gợn sóng mái chèo mở rộng đồng tâm & bọt sóng mũi xuồng quanh 3 xuồng Lothlórien (`argBoats`)!
  ctx.save();
  const boats = argBoats || [];
  for (let bi = 0; bi < boats.length; bi++) {
    const [bx, by, bs] = boats[bi];
    const rp = ((t * 0.36) + bi * 0.333) % 1;
    const rRx = (6.5 + rp * 17.5) * bs;
    const rRy = (1.8 + rp * 5.2) * bs;
    ctx.globalAlpha = Math.sin(rp * Math.PI) * (1 - rp * 0.32) * 0.54;
    ctx.strokeStyle = "#FFF4D8";
    ctx.lineWidth = 0.85 * uA;
    ctx.beginPath();
    ctx.ellipse(bx + 7 * bs, by + 2.5 * bs, rRx, rRy, 0, 0, Math.PI * 2);
    ctx.stroke();

    const bowPulse = 0.5 + 0.5 * Math.sin(t * 2.6 + bi * 2.1);
    const bw = (18 + bowPulse * 5) * bs;
    const bh = (6.5 + bowPulse * 1.8) * bs;
    ctx.globalAlpha = 0.28 + bowPulse * 0.26;
    ctx.drawImage(sp.bowFoam, bx - 9.5 * bs - bw * 0.5, by + 1.2 * bs - bh * 0.5, bw, bh);
  }
  ctx.restore();

  // 7. Specular Glints lấp lánh lệch pha + 4 đốm sao kim cương 4 cánh (`sparkleGold4`) trên dải nắng giữa lòng sông Anduin!
  ctx.save();
  for (let i = 0; i < cabDust.argGlints.length; i++) {
    const gl = cabDust.argGlints[i];
    const twinkle = Math.max(0, Math.sin(t * gl.freq + gl.phase));
    if (twinkle < 0.12) continue;
    const gy = wlY + 4 + gl.rowFrac * (waterSpanH - 4);
    const halfBand = riverHalfW * (0.20 + gl.rowFrac * 0.54);
    const gx = cx + gl.xOff * halfBand + Math.sin(t * 0.7 + gl.phase) * 3.5;
    ctx.globalAlpha = twinkle * 0.86;
    ctx.strokeStyle = gl.isHi ? "#FFF6E5" : "#FFE2BA";
    ctx.lineWidth = gl.isHi ? 1.25 : 0.95;
    ctx.beginPath();
    ctx.moveTo(gx - gl.len * 0.5, gy);
    ctx.lineTo(gx + gl.len * 0.5, gy);
    ctx.stroke();
  }
  ctx.globalCompositeOperation = "screen";
  for (let s = 0; s < 4; s++) {
    const spTw = Math.pow(Math.max(0, Math.sin(t * (1.55 + s * 0.37) + s * 1.95)), 4);
    if (spTw < 0.08) continue;
    const rowF = 0.22 + s * 0.20;
    const sx = cx + (s - 1.5) * riverHalfW * 0.22 + Math.sin(t * 0.65 + s) * 5;
    const sy = wlY + rowF * (waterSpanH - 4);
    const sSz = (8.5 + spTw * 9.0) * uA;
    ctx.globalAlpha = spTw * 0.92;
    ctx.drawImage(sp.sparkleGold4, sx - sSz * 0.5, sy - sSz * 0.5, sSz, sSz);
  }
  ctx.restore();

  // 8. Hạt phát sáng 2 lớp (Dual-depth Particles — 100% pre-rendered sprites)
  ctx.save();
  for (let i = 0; i < cabDust.argFarMotes.length; i++) {
    const m = cabDust.argFarMotes[i];
    m.t += m.speed * stepDt;
    if (m.t > 1) {
      m.t -= 1;
      m.spread = (Math.random() * 2 - 1) * 0.44;
    }
    const vFade = Math.sin(m.t * Math.PI);
    const pulse = 0.45 + 0.55 * Math.sin(t * m.twinkleFreq + m.twinklePhase);
    const alpha = vFade * pulse * 0.76;
    if (alpha < 0.04) continue;
    const px = cx + m.spread * (gorgeHalf * 1.65) + Math.sin(t * m.swayFreq + m.swayPhase) * m.swayAmp;
    const py = fy * 0.12 + m.t * (fy * 0.82);
    const drawSz = m.pxSize * 5.2;
    ctx.globalAlpha = alpha;
    ctx.drawImage(sp.farDust, px - drawSz * 0.5, py - drawSz * 0.5, drawSz, drawSz);
  }

  ctx.globalCompositeOperation = "screen";
  for (let i = 0; i < cabDust.argNearMotes.length; i++) {
    const m = cabDust.argNearMotes[i];
    m.xNorm += m.vx * stepDt;
    m.yNorm += m.vy * stepDt;
    if (m.yNorm < 0.08) {
      m.yNorm = 0.88;
      m.xNorm = 0.14 + Math.random() * 0.72;
    }
    if (m.xNorm < 0.08 || m.xNorm > 0.92) m.vx = -m.vx;
    const rawWave = 0.5 + 0.5 * Math.sin(t * m.fadeFreq + m.fadePhase);
    const alpha = Math.pow(rawWave, 1.6) * 0.88;
    if (alpha < 0.05) continue;
    const px = m.xNorm * w + Math.sin(t * m.swayFreq + m.swayPhase) * m.swayAmp;
    const py = m.yNorm * h;
    const drawSz = m.pxSize * 6.4;
    ctx.globalAlpha = alpha;
    ctx.drawImage(m.isTeal ? sp.nearTeal : sp.nearGold, px - drawSz * 0.5, py - drawSz * 0.5, drawSz, drawSz);
  }
  ctx.restore();
}

function getLotrExtraFxSprites() {
  if (cabDust._lotrExtraSprites) return cabDust._lotrExtraSprites;
  const makeSoftGlow = (r, stops) => {
    const sc = document.createElement("canvas");
    sc.width = r * 2;
    sc.height = r * 2;
    const sctx = sc.getContext("2d");
    const g = sctx.createRadialGradient(r, r, 1, r, r, r);
    stops.forEach(([pos, col]) => g.addColorStop(pos, col));
    sctx.fillStyle = g;
    sctx.fillRect(0, 0, r * 2, r * 2);
    return sc;
  };
  const makeBeam = (stops) => {
    const sc = document.createElement("canvas");
    sc.width = 160;
    sc.height = 240;
    const sctx = sc.getContext("2d");
    const g = sctx.createLinearGradient(80, 0, 80, 240);
    stops.forEach(([pos, col]) => g.addColorStop(pos, col));
    sctx.fillStyle = g;
    sctx.beginPath();
    sctx.moveTo(64, 0); sctx.lineTo(96, 0); sctx.lineTo(154, 240); sctx.lineTo(6, 240);
    sctx.closePath();
    sctx.fill();
    sctx.globalCompositeOperation = "destination-in";
    const hg = sctx.createLinearGradient(0, 0, 160, 0);
    hg.addColorStop(0, "rgba(0,0,0,0)");
    hg.addColorStop(0.24, "rgba(0,0,0,0.85)");
    hg.addColorStop(0.5, "rgba(0,0,0,1)");
    hg.addColorStop(0.76, "rgba(0,0,0,0.85)");
    hg.addColorStop(1, "rgba(0,0,0,0)");
    sctx.fillStyle = hg;
    sctx.fillRect(0, 0, 160, 240);
    return sc;
  };
  cabDust._lotrExtraSprites = {
    mtBeam: makeBeam([
      [0, "rgba(255, 250, 232, 0)"],
      [0.24, "rgba(255, 248, 224, 0.22)"],
      [0.68, "rgba(220, 238, 255, 0.07)"],
      [1, "rgba(220, 238, 255, 0)"],
    ]),
    rvBeam: makeBeam([
      [0, "rgba(232, 248, 255, 0)"],
      [0.22, "rgba(182, 226, 255, 0.18)"],
      [0.66, "rgba(130, 190, 248, 0.06)"],
      [1, "rgba(130, 190, 248, 0)"],
    ]),
    rvMist: makeSoftGlow(64, [
      [0, "rgba(218, 242, 255, 0.36)"],
      [0.55, "rgba(148, 206, 255, 0.13)"],
      [1, "rgba(148, 206, 255, 0)"],
    ]),
    warmHalo: makeSoftGlow(64, [
      [0, "rgba(255, 238, 174, 0.44)"],
      [0.48, "rgba(255, 192, 92, 0.18)"],
      [1, "rgba(255, 192, 92, 0)"],
    ]),
    mdFireGlow: makeSoftGlow(64, [
      [0, "rgba(255, 226, 128, 0.44)"],
      [0.38, "rgba(255, 108, 24, 0.25)"],
      [0.75, "rgba(204, 42, 12, 0.08)"],
      [1, "rgba(204, 42, 12, 0)"],
    ]),
    mdEyeBeam: makeBeam([
      [0, "rgba(255, 184, 68, 0)"],
      [0.18, "rgba(255, 164, 52, 0.28)"],
      [0.62, "rgba(232, 78, 18, 0.10)"],
      [1, "rgba(232, 78, 18, 0)"],
    ]),
    mdAshPlume: makeSoftGlow(48, [
      [0, "rgba(22, 8, 9, 0.66)"],
      [0.45, "rgba(54, 18, 13, 0.34)"],
      [1, "rgba(22, 8, 9, 0)"],
    ]),
    mtSmokePuff: makeSoftGlow(36, [
      [0, "rgba(182, 196, 214, 0.42)"],
      [0.52, "rgba(214, 226, 240, 0.18)"],
      [1, "rgba(214, 226, 240, 0)"],
    ]),
    mtBirdFrames: (() => {
      const frames = [];
      for (let f = 0; f < 6; f++) {
        const ph = (f / 6) * Math.PI * 2;
        const flap = Math.sin(ph);
        const bc = document.createElement("canvas");
        bc.width = 32; bc.height = 24;
        const c = bc.getContext("2d");
        c.translate(16, 12);
        // Far wing (slightly behind & phase-offset)
        const fTipY = -Math.sin(ph - 0.35) * 8.5 - 1.5;
        c.fillStyle = "#3A587A";
        c.beginPath();
        c.moveTo(1, -0.8);
        c.quadraticCurveTo(-2, fTipY * 0.7 - 1, -7.5, fTipY);
        c.quadraticCurveTo(-3, fTipY * 0.35 + 0.5, -1.5, 0.4);
        c.closePath(); c.fill();
        // Body + head + tail (side-profile flying right +X)
        c.fillStyle = "#1E3450";
        c.beginPath();
        c.moveTo(7.5, -0.4);
        c.quadraticCurveTo(3.5, -2.0, -2.0, -0.6);
        c.lineTo(-8.5, 1.4);
        c.lineTo(-7.2, 2.6);
        c.quadraticCurveTo(-1.0, 1.8, 4.2, 1.2);
        c.closePath(); c.fill();
        // Near wing (articulated sweep)
        const nElbowY = -flap * 4.2 - 0.6;
        const nTipY = -Math.sin(ph + 0.25) * 9.8;
        const nTipX = -3.5 - Math.cos(ph) * 2.2;
        c.fillStyle = "#243B58";
        c.beginPath();
        c.moveTo(2.2, 0.0);
        c.quadraticCurveTo(0.2, nElbowY, nTipX, nTipY);
        c.quadraticCurveTo(-3.2, nElbowY * 0.55 + 1.8, -2.6, 0.8);
        c.closePath(); c.fill();
        frames.push(bc);
      }
      return frames;
    })(),
    mtBlossomPetal: (() => {
      const pc = document.createElement("canvas");
      pc.width = 14; pc.height = 14;
      const c = pc.getContext("2d");
      c.translate(7, 7);
      c.rotate(0.4);
      c.fillStyle = "#FFFDF8";
      c.beginPath();
      c.moveTo(0, -4.5);
      c.bezierCurveTo(2.8, -1.8, 2.6, 2.2, 0, 4.5);
      c.bezierCurveTo(-2.6, 2.2, -2.8, -1.8, 0, -4.5);
      c.closePath(); c.fill();
      return pc;
    })(),
    mtGlint4: (() => {
      const sc = document.createElement("canvas");
      sc.width = 24; sc.height = 24;
      const gctx = sc.getContext("2d");
      gctx.translate(12, 12);
      const gg = gctx.createRadialGradient(0, 0, 0.5, 0, 0, 11);
      gg.addColorStop(0, "rgba(255,254,246,0.96)");
      gg.addColorStop(0.32, "rgba(222,240,255,0.58)");
      gg.addColorStop(1, "rgba(180,214,248,0)");
      gctx.fillStyle = gg; gctx.beginPath(); gctx.arc(0, 0, 11, 0, Math.PI * 2); gctx.fill();
      gctx.fillStyle = "#FFFFFF";
      gctx.beginPath();
      gctx.moveTo(0, -9.5); gctx.quadraticCurveTo(0.9, -0.9, 9.5, 0);
      gctx.quadraticCurveTo(0.9, 0.9, 0, 9.5); gctx.quadraticCurveTo(-0.9, 0.9, -9.5, 0);
      gctx.quadraticCurveTo(-0.9, -0.9, 0, -9.5); gctx.closePath(); gctx.fill();
      return sc;
    })(),
    rvLeafAmber: (() => {
      const lc = document.createElement("canvas");
      lc.width = 18; lc.height = 18;
      const c = lc.getContext("2d");
      c.translate(9, 9);
      c.rotate(0.32);
      const g = c.createLinearGradient(0, -6, 0, 6);
      g.addColorStop(0, "#FFE498");
      g.addColorStop(0.55, "#E08B3C");
      g.addColorStop(1, "#8A3E22");
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(0, -6.2);
      c.bezierCurveTo(3.8, -2.5, 4.0, 2.5, 0, 6.2);
      c.bezierCurveTo(-4.0, 2.5, -3.8, -2.5, 0, -6.2);
      c.closePath();
      c.fill();
      return lc;
    })(),
    rvLeafRusset: (() => {
      const lc = document.createElement("canvas");
      lc.width = 18; lc.height = 18;
      const c = lc.getContext("2d");
      c.translate(9, 9);
      c.rotate(-0.26);
      const g = c.createLinearGradient(0, -6, 0, 6);
      g.addColorStop(0, "#F6B46A");
      g.addColorStop(0.55, "#B84C2C");
      g.addColorStop(1, "#5C2224");
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(0, -6.0);
      c.bezierCurveTo(4.2, -2.8, 3.8, 2.8, 0, 6.0);
      c.bezierCurveTo(-3.8, 2.8, -4.2, -2.8, 0, -6.0);
      c.closePath();
      c.fill();
      return lc;
    })(),
    rvRapidRibbon: (() => {
      const sc = document.createElement("canvas");
      sc.width = 64; sc.height = 12;
      const c = sc.getContext("2d");
      const g = c.createLinearGradient(0, 6, 64, 6);
      g.addColorStop(0, "rgba(206, 236, 255, 0)");
      g.addColorStop(0.30, "rgba(218, 244, 255, 0.48)");
      g.addColorStop(0.52, "rgba(255, 255, 255, 0.84)");
      g.addColorStop(0.76, "rgba(182, 224, 255, 0.42)");
      g.addColorStop(1, "rgba(182, 224, 255, 0)");
      c.fillStyle = g;
      c.beginPath(); c.ellipse(32, 6, 30, 1.9, 0, 0, Math.PI * 2); c.fill();
      return sc;
    })(),
    rvMeteor: (() => {
      const mc = document.createElement("canvas");
      mc.width = 64; mc.height = 12;
      const c = mc.getContext("2d");
      const g = c.createLinearGradient(0, 6, 62, 6);
      g.addColorStop(0, "rgba(164,218,255,0)");
      g.addColorStop(0.62, "rgba(196,236,255,0.52)");
      g.addColorStop(1, "rgba(255,254,242,0.98)");
      c.strokeStyle = g;
      c.lineWidth = 1.8;
      c.lineCap = "round";
      c.beginPath(); c.moveTo(2, 6); c.lineTo(59, 6); c.stroke();
      c.fillStyle = "#FFFFFF";
      c.beginPath(); c.arc(59, 6, 1.6, 0, Math.PI * 2); c.fill();
      return mc;
    })(),
    mdFellbeastFrames: (() => {
      // 8-frame true side-profile / 3/4 Nazgûl Fellbeast flying right (+X) with articulated bat wings, serpentine neck, rider & whipping tail!
      const frames = [];
      for (let f = 0; f < 8; f++) {
        const ph = (f / 8) * Math.PI * 2;
        const flap = Math.sin(ph);           // +1 = upstroke, -1 = downstroke
        const sweep = Math.cos(ph);          // forward/back wing sweep
        const bodyBob = -flap * 2.2;         // body rises on downstroke, dips on upstroke
        const fc = document.createElement("canvas");
        fc.width = 76; fc.height = 64;
        const c = fc.getContext("2d");
        c.translate(38, 34 + bodyBob);
        c.lineCap = "round"; c.lineJoin = "round";

        // 1. FAR WING (darker silhouette, slightly behind & phase-delayed)
        const fPh = ph - 0.32;
        const fElbowX = 5 + Math.cos(fPh) * 3.0;
        const fElbowY = -4 - Math.sin(fPh) * 11.5;
        const fTipX = -6 + Math.cos(fPh) * 6.5;
        const fTipY = -3 - Math.sin(fPh + 0.35) * 21.5;
        c.fillStyle = "#1A090B";
        c.beginPath();
        c.moveTo(4, -2);
        c.quadraticCurveTo(fElbowX, fElbowY, fTipX, fTipY);
        c.quadraticCurveTo(fTipX - 4, fTipY * 0.52 + 2, -4, -1);
        c.closePath();
        c.fill();

        // 2. WHIPPING TAIL (-X) with travelling wave
        const t1y = 2.5 + Math.sin(ph - 1.0) * 3.8;
        const t2y = 3.5 + Math.sin(ph - 2.2) * 5.8;
        c.strokeStyle = "#0B0406";
        c.lineWidth = 2.4;
        c.beginPath();
        c.moveTo(-6, 1.5);
        c.quadraticCurveTo(-17, t1y, -31, t2y);
        c.stroke();
        c.strokeStyle = "rgba(255, 132, 42, 0.42)";
        c.lineWidth = 0.7;
        c.beginPath();
        c.moveTo(-6, 2.3);
        c.quadraticCurveTo(-17, t1y + 0.9, -29, t2y + 0.6);
        c.stroke();

        // 3. BODY + SERPENTINE NECK + HORNED HEAD (+X) + NAZGÛL RIDER
        const neckY = -3.0 + Math.sin(ph + 0.5) * 1.6;
        c.fillStyle = "#0A0406";
        c.beginPath();
        c.moveTo(-8, 1.8);
        c.quadraticCurveTo(-2, -3.2, 6, -2.6);
        // Long arched neck stretching forward
        c.quadraticCurveTo(13, -6.2 + neckY * 0.5, 21, -4.5 + neckY);
        // Horned reptilian head & open jaws
        c.lineTo(27.5, -2.5 + neckY);
        c.lineTo(23.5, -1.2 + neckY);
        c.lineTo(26.2, 0.2 + neckY);
        c.lineTo(20.5, -0.4 + neckY);
        c.quadraticCurveTo(13, -1.8 + neckY * 0.5, 6, 2.2);
        c.quadraticCurveTo(-1, 4.2, -8, 1.8);
        c.closePath();
        c.fill();

        // Cloaked Nazgûl rider hunched on the shoulders
        c.fillStyle = "#060204";
        c.beginPath();
        c.moveTo(1, -2.5);
        c.lineTo(3.5, -9.2);
        c.lineTo(7.2, -7.8);
        c.lineTo(6.2, -2.2);
        c.closePath();
        c.fill();

        // 4. NEAR WING (articulated leathery bat wing with 3 scalloped bays & fiery under-rim!)
        const nElbowX = 2.5 + sweep * 4.2;
        const nElbowY = -1.5 - flap * 13.5;
        const nTipX = -11.5 + sweep * 8.5;
        const nTipY = -1.0 - Math.sin(ph + 0.42) * 25.5;
        const nMid1X = (nTipX + nElbowX) * 0.45 - 6.5;
        const nMid1Y = nTipY * 0.62 + 4.5;
        const nMid2X = -9.5 + sweep * 2.5;
        const nMid2Y = nTipY * 0.30 + 6.0;

        c.fillStyle = "#0E0507";
        c.beginPath();
        c.moveTo(4.5, -0.5);
        c.quadraticCurveTo(nElbowX, nElbowY, nTipX, nTipY);
        // Scalloped bat-wing trailing edge
        c.quadraticCurveTo(nTipX - 1.5, (nTipY + nMid1Y) * 0.55, nMid1X, nMid1Y);
        c.quadraticCurveTo((nMid1X + nMid2X) * 0.5, (nMid1Y + nMid2Y) * 0.5 - 2.2, nMid2X, nMid2Y);
        c.quadraticCurveTo(-6.5, nMid2Y * 0.5 + 1.5, -4.5, 1.8);
        c.closePath();
        c.fill();

        // Subtle wing finger struts & fiery orange under-rim from Mount Doom lava below
        c.strokeStyle = "rgba(255, 146, 52, 0.72)";
        c.lineWidth = 0.95;
        c.beginPath();
        c.moveTo(4.5, 2.2);
        c.quadraticCurveTo(13, -1.2 + neckY * 0.5, 24.5, -0.2 + neckY);
        c.moveTo(4.0, -0.2);
        c.quadraticCurveTo(nElbowX, nElbowY + 0.8, nTipX, nTipY);
        c.stroke();

        c.strokeStyle = "rgba(255, 110, 34, 0.36)";
        c.lineWidth = 0.65;
        c.beginPath();
        c.moveTo(nElbowX, nElbowY); c.lineTo(nMid1X, nMid1Y);
        c.moveTo(nElbowX, nElbowY); c.lineTo(nMid2X, nMid2Y);
        c.stroke();

        frames.push(fc);
      }
      return frames;
    })(),
    mdAshStreak: (() => {
      const ac = document.createElement("canvas");
      ac.width = 72; ac.height = 10;
      const c = ac.getContext("2d");
      const g = c.createLinearGradient(0, 5, 72, 5);
      g.addColorStop(0, "rgba(180, 62, 22, 0)");
      g.addColorStop(0.35, "rgba(232, 106, 36, 0.34)");
      g.addColorStop(0.60, "rgba(255, 198, 96, 0.52)");
      g.addColorStop(1, "rgba(180, 62, 22, 0)");
      c.fillStyle = g;
      c.beginPath(); c.ellipse(36, 5, 34, 1.4, 0, 0, Math.PI * 2); c.fill();
      return ac;
    })(),
    mdBoltSprite: (() => {
      const bc = document.createElement("canvas");
      bc.width = 48; bc.height = 56;
      const c = bc.getContext("2d");
      const pts = [[10, 50], [18, 36], [14, 27], [26, 13], [38, 6]];
      c.lineCap = "round"; c.lineJoin = "round";
      c.strokeStyle = "rgba(255, 142, 44, 0.45)";
      c.lineWidth = 4.2;
      c.beginPath();
      pts.forEach(([x, y], i) => { if (i === 0) c.moveTo(x, y); else c.lineTo(x, y); });
      c.stroke();
      c.strokeStyle = "rgba(255, 248, 206, 0.96)";
      c.lineWidth = 1.25;
      c.stroke();
      c.beginPath();
      c.moveTo(18, 36); c.lineTo(30, 31); c.lineTo(37, 33);
      c.moveTo(14, 27); c.lineTo(6, 19);
      c.stroke();
      return bc;
    })(),
  };
  return cabDust._lotrExtraSprites;
}

function drawLotrAtmosphereOverlay(ctx, w, h, baseKey) {
  const sp = getLotrExtraFxSprites();
  const M = typeof getLotrSceneMetrics === "function"
    ? getLotrSceneMetrics(w, h)
    : { cx: w * 0.5, fh: Math.round(Math.max(54, Math.min(64, h * 0.135))), fy: h - Math.round(Math.max(54, Math.min(64, h * 0.135))), isWide: w >= 540, mtSunX: w * 0.14, mtSunY: h * 0.14, beaconL: [w * 0.09, h * 0.32], beaconR: [w * 0.80, h * 0.24], topCitadelY: h * 0.26, citScale: 1, rvMoonX: w * 0.70, rvMoonY: h * 0.15, wfLeftBotX: w * 0.35, wfRightBotX: w * 0.65, canyonHalf: w * 0.24, sanctLL: [w * 0.24, h * 0.56], sanctLR: [w * 0.76, h * 0.56], mdX: w * 0.25, mdPeakY: h * 0.24, bdX: w * 0.76, eyeY: h * 0.18, sammathX: w * 0.34, sammathY: h * 0.48, gorgHorizonY: h * 0.66, mgX: w * 0.48, unit: 1, eyeBaseAngle: 0.46 };
  const { cx, fh, fy, isWide } = M;
  const t = cabDust.clock;

  // 0. Mây trôi chậm tầng cao đồng bộ màu cho Minas Tirith / Rivendell / Mordor
  drawLotrDriftingClouds(ctx, w, fy, t, baseKey);

  ctx.save();
  ctx.globalCompositeOperation = "screen";
  if (baseKey === "ice") {
    // MINAS TIRITH v181 ULTRA (Canon): Tia nắng bình minh + 3 Đại bàng/Chim biển bay lượn + Chuỗi 3 đài lửa hiệu Gondor có khói bay windDir = +1 + Sương sớm Pelennor & Ánh lóe cẩm thạch (0 đèn pha quanh Bạch Thụ!)
    const uI = M.unit || 1;
    const cycle = (t / 13.5) * Math.PI * 2;
    [-0.14, 0.08].forEach((off, idx) => {
      const pulse = 0.45 + 0.55 * Math.sin(cycle + idx * 2.3);
      const rw = Math.min(w * 0.36, 195);
      const tx = cx + w * off + Math.sin(cycle * 0.5 + idx) * 14;
      const ang = Math.atan2(fy - M.mtSunY, tx - M.mtSunX) - Math.PI * 0.5;
      const len = Math.hypot(tx - M.mtSunX, fy - M.mtSunY);
      ctx.save();
      ctx.translate(M.mtSunX, M.mtSunY);
      ctx.rotate(ang);
      ctx.globalAlpha = pulse * 0.64;
      ctx.drawImage(sp.mtBeam, -rw * 0.5, 0, rw, len);
      ctx.restore();
    });

    // 3 Đại bàng phương Bắc sải cánh 6-frame thực tế qua bầu trời bình minh Bạch Sơn
    ctx.save();
    ctx.globalCompositeOperation = "source-over";
    [
      { seed: 0.14, yF: 0.21, spd: 11.5, sc: 0.68, flapHz: 1.55, a: 0.76 },
      { seed: 0.58, yF: 0.15, spd: 8.8,  sc: 0.48, flapHz: 1.85, a: 0.60 },
      { seed: 0.82, yF: 0.27, spd: 7.4,  sc: 0.42, flapHz: 1.70, a: 0.50 },
    ].forEach((bd, idx) => {
      const bx = ((bd.seed * (w + 48) + t * bd.spd) % (w + 48)) - 24;
      const by = fy * bd.yF + Math.sin(t * 0.68 + idx * 2.1) * 5.5 * uI;
      const fIdx = Math.floor((t * bd.flapHz + idx * 0.37) * 6) % 6;
      const bw = 28 * bd.sc * uI;
      const bh = 21 * bd.sc * uI;
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(Math.cos(t * 0.68 + idx * 2.1) * 0.08);
      ctx.globalAlpha = bd.a * Math.sin(Math.max(0, Math.min(1, (bx + 24) / (w + 48))) * Math.PI);
      ctx.drawImage(sp.mtBirdFrames[fIdx], -bw * 0.5, -bh * 0.5, bw, bh);
      ctx.restore();
    });
    // 8 cánh hoa Bạch Thụ trắng bạc bay nhẹ theo gió sớm (windDir = +1)
    for (let i = 0; i < 8; i++) {
      const pr = ((t * (0.042 + (i % 3) * 0.011)) + i * 0.131) % 1;
      const px0 = ((w * (0.05 + i * 0.12) + pr * w * 0.42 + Math.sin(t * 1.3 + i * 1.9) * 12) % (w + 20)) - 10;
      const py0 = fy * 0.14 + pr * (fy * 0.82) + Math.cos(t * 1.5 + i) * 4;
      const pSz = (5.2 + (i % 3) * 1.4) * uI;
      ctx.save();
      ctx.translate(px0, py0);
      ctx.rotate(t * (0.9 + (i % 3) * 0.3) + i);
      ctx.globalAlpha = Math.sin(pr * Math.PI) * 0.68;
      ctx.drawImage(sp.mtBlossomPetal, -pSz * 0.5, -pSz * 0.5, pSz, pSz);
      ctx.restore();
    }
    ctx.restore();

    // Chuỗi 3 đài lửa báo hiệu Gondor (Amon Dîn -> Eilenach -> Nardol): khói bay chéo windDir = +1 + lửa lập lòe tự nhiên
    const bList = M.mtBeacons || [[M.beaconL[0], M.beaconL[1], 1.0], [M.beaconR[0], M.beaconR[1], 0.72]];
    ctx.save();
    ctx.globalCompositeOperation = "source-over";
    bList.forEach(([bx, by, bSc], idx) => {
      for (let si = 0; si < 2; si++) {
        const pr = ((t * (0.20 + idx * 0.03)) + si * 0.5 + idx * 0.27) % 1;
        const sx0 = bx + pr * (28 * bSc * uI);
        const sy0 = (by - 2) - pr * (16 * bSc * uI) + Math.sin(t * 1.4 + si * 3 + idx) * 1.6;
        const sSz = (9 + pr * 18) * bSc * uI;
        ctx.globalAlpha = Math.sin(pr * Math.PI) * 0.44 * bSc;
        ctx.drawImage(sp.mtSmokePuff, sx0 - sSz * 0.5, sy0 - sSz * 0.5, sSz, sSz);
      }
    });
    ctx.restore();

    bList.forEach(([bx, by, bSc], idx) => {
      const flk = 0.52 + 0.28 * Math.sin(t * 3.1 + idx * 1.7) + 0.14 * Math.sin(t * 7.3 + idx * 2.9) + 0.06 * Math.sin(t * 13.1 + idx);
      const sz = (24 * bSc + 6 + flk * 10 * bSc) * uI;
      ctx.globalAlpha = (0.38 + flk * 0.42) * bSc;
      ctx.drawImage(sp.mdFireGlow, bx - sz * 0.5, by - sz * 0.5, sz, sz);
    });

    // Dải sương bình minh trôi rất chậm dọc chân thành Pelennor & sườn Mindolluin
    const mistDrift = Math.sin(t * 0.28) * 18;
    const mW = Math.min(w * 0.72, 420);
    ctx.globalAlpha = 0.26;
    ctx.drawImage(sp.rvMist, cx - mW * 0.5 + mistDrift, fy - 34, mW, 44);

    // 4 điểm sáng bình minh lóe dịu trên huy hiệu 7 sao khảm bạc & sàn cẩm thạch sân thượng Gondor
    for (let s = 0; s < 4; s++) {
      const spTw = Math.pow(Math.max(0, Math.sin(t * (1.35 + s * 0.34) + s * 2.1)), 5);
      if (spTw < 0.08) continue;
      const gx = cx + (s - 1.5) * Math.min(w * 0.15, 76);
      const gy = fy + fh * (0.28 + (s % 2) * 0.34);
      const gSz = (8.0 + spTw * 8.5) * uI;
      ctx.globalAlpha = spTw * 0.86;
      ctx.drawImage(sp.mtGlint4, gx - gSz * 0.5, gy - gSz * 0.5, gSz, gSz);
    }
  } else if (baseKey === "mid") {
    // RIVENDELL v182 ULTRA (Canon): Ánh trăng thở từ rvMoonX + Sao băng & Sao kim cương đêm Imladris + Sương thác Bruinen + Đèn Điện Tiên ấm + Lá sồi/dẻ gai thu lật 3D + DÒNG SUỐI XIẾT BRUINEN (0 gradient/shadowBlur trong rAF!)
    const uR = M.unit || 1;
    const cycle = (t / 14.5) * Math.PI * 2;
    const rw = Math.min(w * 0.34, 180);
    const tx = cx + Math.sin(cycle * 0.5) * 18;
    const ang = Math.atan2(fy - M.rvMoonY, tx - M.rvMoonX) - Math.PI * 0.5;
    const len = Math.hypot(tx - M.rvMoonX, fy - M.rvMoonY);
    ctx.save();
    ctx.translate(M.rvMoonX, M.rvMoonY);
    ctx.rotate(ang);
    ctx.globalAlpha = 0.42 + 0.32 * (0.5 + 0.5 * Math.sin(cycle));
    ctx.drawImage(sp.rvBeam, -rw * 0.5, 0, rw, len);
    ctx.restore();

    // 1. 6 ngôi sao kim cương nhấp nháy & 1 chu kỳ sao băng mảnh lướt qua đỉnh Hẻm Sương Mù
    for (let s = 0; s < 6; s++) {
      const spTw = Math.pow(Math.max(0, Math.sin(t * (1.2 + s * 0.31) + s * 2.15)), 5);
      if (spTw < 0.08) continue;
      const sx = w * (0.10 + ((s * 0.167) % 0.80));
      const sy = fy * (0.09 + ((s * 0.11) % 0.28));
      const sSz = (7.2 + spTw * 7.8) * uR;
      ctx.globalAlpha = spTw * 0.88;
      ctx.drawImage(sp.mtGlint4, sx - sSz * 0.5, sy - sSz * 0.5, sSz, sSz);
    }
    const metT = (t + 2.4) % 9.5;
    if (metT < 0.78) {
      const mp = metT / 0.78;
      const mx0 = (cx - w * 0.24) + mp * (w * 0.46);
      const my0 = fy * 0.09 + mp * (fy * 0.16);
      const mAng = Math.atan2(fy * 0.16, w * 0.46);
      const mW = 46 * uR;
      const mH = 9.5 * uR;
      ctx.save();
      ctx.translate(mx0, my0);
      ctx.rotate(mAng);
      ctx.globalAlpha = Math.sin(mp * Math.PI) * 0.92;
      ctx.drawImage(sp.rvMeteor, -mW, -mH * 0.5, mW, mH);
      ctx.restore();
    }

    // 2. Bụi nước sương thác Bruinen trôi nhẹ theo gió
    const drift1 = Math.sin(t * 0.42) * 12;
    const drift2 = Math.cos(t * 0.36) * 10;
    ctx.globalAlpha = 0.56;
    ctx.drawImage(sp.rvMist, M.wfLeftBotX - 72 + drift1, fy - 38, 144, 46);
    ctx.drawImage(sp.rvMist, M.wfRightBotX - 72 - drift2, fy - 38, 144, 46);
    ctx.globalAlpha = 0.38;
    const midMistW = Math.min(w * 0.62, M.canyonHalf * 2.4);
    ctx.drawImage(sp.rvMist, cx - midMistW * 0.5 + drift2 * 0.6, fy - 24, midMistW, 38);

    // 3. Ánh đèn ấm thở hữu cơ ở các Điện Tiên (Last Homely House)
    const warmP = 0.5 + 0.34 * Math.sin(t * 1.55) + 0.16 * Math.sin(t * 3.7 + 0.8);
    ctx.globalAlpha = 0.22 + warmP * 0.15;
    ctx.drawImage(sp.warmHalo, M.sanctLL[0] - 46, M.sanctLL[1] - 32, 92, 92);
    ctx.globalAlpha = 0.22 + (1 - warmP) * 0.15;
    ctx.drawImage(sp.warmHalo, M.sanctLR[0] - 46, M.sanctLR[1] - 32, 92, 92);

    // 4. 10 chiếc lá sồi/dẻ gai mùa thu Imladris lật 3D bay chéo êm theo gió đêm (windDir = +1)
    ctx.save();
    ctx.globalCompositeOperation = "source-over";
    for (let i = 0; i < 10; i++) {
      const prog = ((t * (0.036 + (i % 4) * 0.009)) + i * 0.107) % 1;
      const lx0 = ((w * (0.03 + i * 0.098) + prog * w * 0.38 + Math.sin(t * (1.1 + (i % 3) * 0.3) + i * 1.9) * 14) % (w + 24)) - 12;
      const ly0 = fy * 0.18 + prog * (h - fy * 0.20) + Math.cos(t * 1.4 + i) * 5;
      const lSz = (6.4 + (i % 3) * 1.8) * uR;
      const flipY = 0.36 + 0.64 * Math.abs(Math.cos(t * (1.6 + (i % 3) * 0.5) + i * 1.3));
      ctx.save();
      ctx.translate(lx0, ly0);
      ctx.rotate(t * (0.75 + (i % 3) * 0.32) + i * 1.2);
      ctx.scale(1, flipY);
      ctx.globalAlpha = Math.sin(prog * Math.PI) * 0.78;
      ctx.drawImage(i % 2 === 0 ? sp.rvLeafAmber : sp.rvLeafRusset, -lSz * 0.5, -lSz * 0.5, lSz, lSz);
      ctx.restore();
    }
    ctx.restore();

    // 5. Bọt trắng sủi nhịp nhanh quanh các ghềnh đá trên dòng suối xiết Bruinen
    const rRocks = M.rvRapidRocks || [];
    for (let ri = 0; ri < rRocks.length; ri++) {
      const [rx0, ry0, rsc] = rRocks[ri];
      const foamP = 0.5 + 0.32 * Math.sin(t * 4.2 + ri * 2.1) + 0.18 * Math.sin(t * 9.5 + ri);
      const fw = (28 + foamP * 10) * rsc * uR;
      const fh0 = (12 + foamP * 4) * rsc * uR;
      ctx.globalAlpha = 0.22 + foamP * 0.24;
      ctx.drawImage(sp.rvMist, rx0 - fw * 0.5, ry0 - fh0 * 0.35, fw, fh0);
    }

    // 6. Dòng chảy xiết Bruinen: 8 vệt bọt pre-render (rvRapidRibbon) + 14 nét sóng bọt bạc & đèn Tiên vàng vỡ chảy xuôi dòng (fy -> h)!
    const streamSpan = Math.min(w * 0.38, M.canyonHalf * 1.48);
    for (let i = 0; i < 8; i++) {
      const pr = ((t * (0.24 + (i % 3) * 0.05)) + i * 0.129) % 1;
      const persp = pr * pr * 0.55 + pr * 0.45;
      const lane = Math.sin(i * 2.31) * 0.76;
      const rx0 = cx + lane * streamSpan * (0.34 + persp * 0.72) + Math.sin(t * 2.4 + i) * 2.8;
      const ry0 = fy + 4 + persp * (fh - 8);
      const rw0 = (14 + persp * 30) * uR;
      const rh0 = (2.8 + persp * 4.4) * uR;
      ctx.globalAlpha = Math.sin(pr * Math.PI) * 0.46;
      ctx.drawImage(sp.rvRapidRibbon, rx0 - rw0 * 0.5, ry0 - rh0 * 0.5, rw0, rh0);
    }
    for (let i = 0; i < 14; i++) {
      const pr = ((t * (0.30 + (i % 4) * 0.06)) + i * 0.071) % 1;
      const gy = fy + 3 + pr * (fh - 6);
      const lane = Math.sin(i * 2.55);
      const gx = cx + lane * streamSpan * (0.42 + pr * 0.68) + Math.sin(t * 2.8 + i * 1.7) * (2.5 + pr * 3.5);
      const segLen = (5.5 + pr * 11.5) * (i % 3 === 0 ? 1.0 : 0.85);
      const fade = Math.sin(pr * Math.PI);
      const tw = 0.55 + 0.45 * Math.sin(t * (3.2 + (i % 3) * 1.1) + i * 2.1);
      ctx.globalAlpha = fade * tw * (i % 3 === 0 ? 0.78 : 0.62);
      ctx.strokeStyle = i % 3 === 0 ? "#FFE49C" : "#E4F5FF";
      ctx.lineWidth = i % 3 === 0 ? 1.15 : 0.95;
      ctx.beginPath();
      ctx.moveTo(gx - segLen * 0.5, gy);
      ctx.quadraticCurveTo(gx, gy + (i % 2 === 0 ? 1.2 : -1.2), gx + segLen * 0.5, gy + 0.4);
      ctx.stroke();
    }
  } else if (baseKey === "dark") {
    // MORDOR v183 ULTRA (Canon): Cột khói tro bay windDir = +1 + Chớp sét núi lửa phân nhánh + 2 Fellbeast Nazgûl vỗ cánh tuần tra + Nhịp thở Orodruin/Sammath Naur/Lò rèn Gorgoroth + Con Mắt Sauron quét + Gió bão tro lướt sàn (0 gradient/shadowBlur trong rAF!)
    const uM = M.unit || 1;
    const fireFlicker = 0.52 + 0.28 * Math.sin(t * 2.1) + 0.14 * Math.sin(t * 5.3 + 0.7) + 0.06 * Math.sin(t * 11.7);
    const eyeFlicker = 0.54 + 0.26 * Math.sin(t * 1.7 + 1.1) + 0.14 * Math.sin(t * 4.7 + 2.3) + 0.06 * Math.sin(t * 9.9);

    // 1. Cột khói tro núi lửa cuộn chậm từ miệng Mount Doom bay về bên phải (windDir = +1)
    ctx.save();
    ctx.globalCompositeOperation = "source-over";
    for (let i = 0; i < 4; i++) {
      const pr = ((t * 0.085) + i * 0.25) % 1;
      const sx0 = M.mdX + pr * (112 * uM) + Math.sin(t * 0.8 + i * 1.9) * 5;
      const sy0 = (M.mdPeakY - 6 * uM) - pr * (58 * uM);
      const sW = (42 + pr * 78) * uM;
      const sH = sW * 0.62;
      ctx.globalAlpha = Math.sin(pr * Math.PI) * 0.44;
      ctx.drawImage(sp.mdAshPlume, sx0 - sW * 0.5, sy0 - sH * 0.5, sW, sH);
    }

    // 2. 3 Fellbeast (Thú bay Nazgûl) bay tuần tra 8-frame vỗ cánh thực tế 3 tầng chiều sâu giữa Orodruin & Barad-dûr!
    [
      { seed: 0.14, yF: 0.26, spd: 14.5, dir: 1,  sc: 0.72, flapHz: 1.05, a: 0.90 },
      { seed: 0.64, yF: 0.35, spd: 11.2, dir: -1, sc: 0.52, flapHz: 1.25, a: 0.74 },
      { seed: 0.42, yF: 0.18, spd: 8.6,  dir: 1,  sc: 0.36, flapHz: 1.40, a: 0.56 },
    ].forEach((fb, idx) => {
      const span = w + 96;
      const rawProg = ((fb.seed + (t * fb.spd) / span) % 1 + 1) % 1;
      const fx0 = fb.dir > 0 ? (-48 + rawProg * span) : (w + 48 - rawProg * span);
      const glideWave = Math.sin(t * 0.62 + idx * 2.3);
      const fy0 = fy * fb.yF + glideWave * 7.5 * uM;
      const fIdx = Math.floor((t * fb.flapHz + idx * 0.31) * 8) % 8;
      const pitch = Math.cos(t * 0.62 + idx * 2.3) * 0.11;
      const fw = 68 * fb.sc * uM;
      const fh0 = 57 * fb.sc * uM;
      ctx.save();
      ctx.translate(fx0, fy0);
      ctx.scale(fb.dir, 1);
      ctx.rotate(pitch);
      ctx.globalAlpha = fb.a * Math.sin(rawProg * Math.PI);
      ctx.drawImage(sp.mdFellbeastFrames[fIdx], -fw * 0.5, -fh0 * 0.5, fw, fh0);
      ctx.restore();
    });
    ctx.restore();

    // 3. Nhịp thở rực nóng miệng Mount Doom + chớp sét núi lửa phân nhánh thoáng qua trong cột tro
    const mdSz = (108 + fireFlicker * 28) * uM;
    ctx.globalAlpha = 0.46 + fireFlicker * 0.36;
    ctx.drawImage(sp.mdFireGlow, M.mdX - mdSz * 0.5, M.mdPeakY - mdSz * 0.5, mdSz, mdSz);

    const flashPhase = (t * 0.38) % 1;
    if (flashPhase > 0.91 && flashPhase < 0.965) {
      const fA = Math.sin(((flashPhase - 0.91) / 0.055) * Math.PI);
      const flSz = 78 * uM;
      ctx.globalAlpha = fA * 0.52;
      ctx.drawImage(sp.warmHalo, (M.mdX + 20 * uM) - flSz * 0.5, (M.mdPeakY - 26 * uM) - flSz * 0.5, flSz, flSz);
      const bW = 42 * uM;
      const bH = 48 * uM;
      ctx.globalAlpha = fA * 0.92;
      ctx.drawImage(sp.mdBoltSprite, (M.mdX + 2 * uM), (M.mdPeakY - bH), bW, bH);
    }

    // 4. Cửa hang Sammath Naur (Cracks of Doom) & hố lò rèn Orc mờ xa trên cao nguyên Gorgoroth
    const snSz = (34 + fireFlicker * 11) * uM;
    ctx.globalAlpha = 0.38 + fireFlicker * 0.30;
    ctx.drawImage(sp.mdFireGlow, M.sammathX - snSz * 0.5, M.sammathY - snSz * 0.5, snSz, snSz);

    const fPitY = (M.gorgHorizonY || fy * 0.77) + (fy - (M.gorgHorizonY || fy * 0.77)) * 0.40;
    const fpSz = (54 + (1 - fireFlicker) * 14) * uM;
    ctx.globalAlpha = 0.22 + (1 - fireFlicker) * 0.16;
    ctx.drawImage(sp.mdFireGlow, M.mgX - fpSz * 0.5, fPitY - fpSz * 0.36, fpSz, fpSz * 0.72);

    // 5. Con Mắt Sauron & chùm tia quét chậm xoay quanh eyeBaseAngle qua bình nguyên Gorgoroth
    const eyeSz = (92 + eyeFlicker * 24) * uM;
    ctx.globalAlpha = 0.46 + eyeFlicker * 0.38;
    ctx.drawImage(sp.mdFireGlow, M.bdX - eyeSz * 0.5, M.eyeY - eyeSz * 0.5, eyeSz, eyeSz);

    ctx.save();
    ctx.translate(M.bdX, M.eyeY);
    ctx.rotate(M.eyeBaseAngle + Math.sin(t * 0.48) * 0.19 + Math.sin(t * 1.13) * 0.04);
    ctx.globalAlpha = 0.36 + eyeFlicker * 0.30;
    const beamLen = Math.hypot(M.bdX - M.eyeTargetX, fy - M.eyeY) * 1.06;
    ctx.drawImage(sp.mdEyeBeam, -76, 0, 152, beamLen);
    ctx.restore();

    // 6. Hơi địa nhiệt hắt dịu & 6 vệt gió bão tro nóng lướt ngang sát sàn bazan Gorgoroth (windDir = +1)
    const floorGlowW = Math.min(w * 0.52, 320);
    ctx.globalAlpha = 0.22 + fireFlicker * 0.16;
    ctx.drawImage(sp.mdFireGlow, cx - floorGlowW * 0.5, fy - 14, floorGlowW, fh + 22);

    for (let i = 0; i < 6; i++) {
      const pr = ((t * (0.16 + (i % 3) * 0.045)) + i * 0.173) % 1;
      const sx0 = -40 + pr * (w + 80);
      const sy0 = fy * 0.86 + (i % 3) * (fh * 0.34) + Math.sin(t * 1.6 + i * 2.1) * 3.0;
      const sw0 = (38 + (i % 3) * 20) * uM;
      const sh0 = (4.5 + (i % 2) * 2.2) * uM;
      ctx.globalAlpha = Math.sin(pr * Math.PI) * 0.38;
      ctx.drawImage(sp.mdAshStreak, sx0 - sw0 * 0.5, sy0 - sh0 * 0.5, sw0, sh0);
    }
  }
  ctx.restore();
}

function getChiikawaLiveFxSprites() {
  if (cabDust._ckLiveSprites) return cabDust._ckLiveSprites;

  // Pre-render cụm mây bông màu nước bán trong suốt (0 gradient trong rAF -> 60fps iPhone)
  const makeSoftCloud = (topCol, botCol, rimCol) => {
    const sc = document.createElement("canvas");
    sc.width = 180;
    sc.height = 76;
    const c = sc.getContext("2d");
    const puffs = [
      [44, 46, 20], [68, 34, 26], [96, 28, 28],
      [124, 36, 24], [144, 46, 17], [90, 48, 24], [64, 50, 19],
    ];
    const g = c.createLinearGradient(0, 6, 0, 66);
    g.addColorStop(0, topCol);
    g.addColorStop(0.58, topCol);
    g.addColorStop(1, botCol);
    c.fillStyle = g;
    c.beginPath();
    for (let i = 0; i < puffs.length; i++) {
      const [px, py, pr] = puffs[i];
      c.moveTo(px + pr, py);
      c.arc(px, py, pr, 0, Math.PI * 2);
    }
    c.ellipse(94, 53, 52, 13, 0, 0, Math.PI * 2);
    c.fill();

    for (let i = 1; i <= 3; i++) {
      const [px, py, pr] = puffs[i];
      const rg = c.createRadialGradient(px, py - pr * 0.35, 1, px, py - pr * 0.22, pr * 0.78);
      rg.addColorStop(0, rimCol);
      rg.addColorStop(1, "rgba(255,255,255,0)");
      c.fillStyle = rg;
      c.beginPath();
      c.arc(px, py - pr * 0.22, pr * 0.78, 0, Math.PI * 2);
      c.fill();
    }

    c.globalCompositeOperation = "destination-in";
    const mg = c.createRadialGradient(92, 42, 18, 92, 42, 84);
    mg.addColorStop(0, "rgba(0,0,0,1)");
    mg.addColorStop(0.68, "rgba(0,0,0,0.82)");
    mg.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = mg;
    c.fillRect(0, 0, 180, 76);
    return sc;
  };

  // Pre-render tia sáng volumetric feather 4 chiều
  const makeSoftRay = (rgbA, rgbB) => {
    const sc = document.createElement("canvas");
    sc.width = 160;
    sc.height = 260;
    const rctx = sc.getContext("2d");
    const rg = rctx.createLinearGradient(80, 0, 80, 260);
    rg.addColorStop(0, `rgba(${rgbA}, 0)`);
    rg.addColorStop(0.18, `rgba(${rgbA}, 0.26)`);
    rg.addColorStop(0.62, `rgba(${rgbB}, 0.09)`);
    rg.addColorStop(1, `rgba(${rgbB}, 0)`);
    rctx.fillStyle = rg;
    rctx.beginPath();
    rctx.moveTo(64, 0);
    rctx.lineTo(96, 0);
    rctx.lineTo(154, 260);
    rctx.lineTo(6, 260);
    rctx.closePath();
    rctx.fill();
    rctx.globalCompositeOperation = "destination-in";
    const hg = rctx.createLinearGradient(0, 0, 160, 0);
    hg.addColorStop(0, "rgba(0,0,0,0)");
    hg.addColorStop(0.24, "rgba(0,0,0,0.86)");
    hg.addColorStop(0.50, "rgba(0,0,0,1)");
    hg.addColorStop(0.76, "rgba(0,0,0,0.86)");
    hg.addColorStop(1, "rgba(0,0,0,0)");
    rctx.fillStyle = hg;
    rctx.fillRect(0, 0, 160, 260);
    return sc;
  };

  const makeGlow = (c0, c1, c2) => {
    const sc = document.createElement("canvas");
    sc.width = 128;
    sc.height = 128;
    const gctx = sc.getContext("2d");
    const g = gctx.createRadialGradient(64, 64, 2, 64, 64, 62);
    g.addColorStop(0, c0);
    g.addColorStop(0.45, c1);
    g.addColorStop(1, c2);
    gctx.fillStyle = g;
    gctx.fillRect(0, 0, 128, 128);
    return sc;
  };

  const aurora = document.createElement("canvas");
  aurora.width = 320;
  aurora.height = 110;
  const actx = aurora.getContext("2d");
  const ag = actx.createLinearGradient(0, 10, 320, 100);
  ag.addColorStop(0, "rgba(94,234,212,0)");
  ag.addColorStop(0.28, "rgba(94,234,212,0.28)");
  ag.addColorStop(0.58, "rgba(139,192,255,0.22)");
  ag.addColorStop(0.80, "rgba(167,139,250,0.20)");
  ag.addColorStop(1, "rgba(167,139,250,0)");
  actx.fillStyle = ag;
  actx.beginPath();
  actx.moveTo(0, 58);
  actx.bezierCurveTo(90, 16, 210, 74, 320, 26);
  actx.lineTo(320, 82);
  actx.bezierCurveTo(210, 106, 90, 62, 0, 96);
  actx.closePath();
  actx.fill();
  actx.globalCompositeOperation = "destination-in";
  const am = actx.createRadialGradient(160, 55, 18, 160, 55, 158);
  am.addColorStop(0, "rgba(0,0,0,1)");
  am.addColorStop(0.65, "rgba(0,0,0,0.65)");
  am.addColorStop(1, "rgba(0,0,0,0)");
  actx.fillStyle = am;
  actx.fillRect(0, 0, 320, 110);

  cabDust._ckLiveSprites = {
    cloudLight: makeSoftCloud("rgba(255,255,255,0.92)", "rgba(218,236,252,0.66)", "rgba(255,252,232,0.85)"),
    cloudSand:  makeSoftCloud("rgba(255,252,236,0.92)", "rgba(248,200,126,0.64)", "rgba(255,254,232,0.90)"),
    cloudIce:   makeSoftCloud("rgba(255,255,255,0.94)", "rgba(222,226,252,0.66)", "rgba(255,244,250,0.88)"),
    cloudDark:  makeSoftCloud("rgba(56,94,146,0.54)",   "rgba(18,34,64,0.34)",    "rgba(214,240,255,0.52)"),
    rayLight:   makeSoftRay("255,252,226", "255,222,216"),
    raySand:    makeSoftRay("255,250,208", "255,204,96"),
    rayIce:     makeSoftRay("255,255,255", "202,234,255"),
    rayDark:    makeSoftRay("218,242,255", "118,194,252"),
    glowWarm:   makeGlow("rgba(255,244,186,0.85)", "rgba(255,192,94,0.34)", "rgba(255,180,82,0)"),
    glowPink:   makeGlow("rgba(255,232,244,0.82)", "rgba(255,182,214,0.32)", "rgba(255,182,214,0)"),
    glowCool:   makeGlow("rgba(232,248,255,0.82)", "rgba(136,216,255,0.32)", "rgba(136,216,255,0)"),
    glowMint:   makeGlow("rgba(186,255,228,0.82)", "rgba(116,238,206,0.30)", "rgba(116,238,206,0)"),
    smokePuff:  makeGlow("rgba(255,254,246,0.68)", "rgba(255,248,236,0.28)", "rgba(255,248,236,0)"),
    emberGlow:  makeGlow("rgba(255,244,166,0.92)", "rgba(255,118,38,0.44)", "rgba(232,58,18,0)"),
    petalPink: (() => {
      const pc = document.createElement("canvas");
      pc.width = 20; pc.height = 20;
      const pctx = pc.getContext("2d");
      pctx.translate(10, 10);
      pctx.rotate(0.35);
      const pg = pctx.createLinearGradient(0, -7, 0, 7);
      pg.addColorStop(0, "#FFF6F9");
      pg.addColorStop(0.55, "#FFC2D6");
      pg.addColorStop(1, "#F48CAE");
      pctx.fillStyle = pg;
      pctx.beginPath();
      pctx.moveTo(0, -6.8);
      pctx.bezierCurveTo(4.8, -3.0, 4.4, 3.8, 0, 6.8);
      pctx.bezierCurveTo(-4.4, 3.8, -4.8, -3.0, 0, -6.8);
      pctx.closePath();
      pctx.fill();
      return pc;
    })(),
    petalSoft: (() => {
      const pc = document.createElement("canvas");
      pc.width = 20; pc.height = 20;
      const pctx = pc.getContext("2d");
      pctx.translate(10, 10);
      pctx.rotate(-0.28);
      const pg = pctx.createLinearGradient(0, -7, 0, 7);
      pg.addColorStop(0, "#FFFFFF");
      pg.addColorStop(0.58, "#FFE2EC");
      pg.addColorStop(1, "#F8AFC8");
      pctx.fillStyle = pg;
      pctx.beginPath();
      pctx.moveTo(0, -6.6);
      pctx.bezierCurveTo(4.6, -3.2, 4.2, 3.4, 0, 6.6);
      pctx.bezierCurveTo(-4.2, 3.4, -4.6, -3.2, 0, -6.6);
      pctx.closePath();
      pctx.fill();
      return pc;
    })(),
    blossom5: (() => {
      const bc = document.createElement("canvas");
      bc.width = 28; bc.height = 28;
      const b = bc.getContext("2d");
      b.translate(14, 14);
      const halo = b.createRadialGradient(0, 0, 2, 0, 0, 13);
      halo.addColorStop(0, "rgba(255,232,242,0.58)");
      halo.addColorStop(1, "rgba(255,212,230,0)");
      b.fillStyle = halo; b.beginPath(); b.arc(0, 0, 13, 0, Math.PI * 2); b.fill();
      for (let k = 0; k < 5; k++) {
        b.save();
        b.rotate((k * Math.PI * 2) / 5);
        const pg = b.createLinearGradient(0, -10, 0, -1);
        pg.addColorStop(0, "#FFF9FB");
        pg.addColorStop(0.55, "#FFC4D8");
        pg.addColorStop(1, "#F28CB0");
        b.fillStyle = pg;
        b.beginPath();
        b.moveTo(0, -1.2);
        b.bezierCurveTo(3.8, -3.6, 3.8, -8.8, 0.9, -9.8);
        b.lineTo(0, -8.2);
        b.lineTo(-0.9, -9.8);
        b.bezierCurveTo(-3.8, -8.8, -3.8, -3.6, 0, -1.2);
        b.closePath();
        b.fill();
        b.restore();
      }
      b.fillStyle = "#FFE074";
      b.beginPath(); b.arc(0, 0, 2.2, 0, Math.PI * 2); b.fill();
      return bc;
    })(),
    sparkleGold4: (() => {
      const sc = document.createElement("canvas");
      sc.width = 28; sc.height = 28;
      const c = sc.getContext("2d");
      c.translate(14, 14);
      const g = c.createRadialGradient(0, 0, 0.5, 0, 0, 13);
      g.addColorStop(0, "rgba(255,255,248,0.96)");
      g.addColorStop(0.28, "rgba(255,240,164,0.62)");
      g.addColorStop(0.65, "rgba(255,214,96,0.18)");
      g.addColorStop(1, "rgba(255,214,96,0)");
      c.fillStyle = g; c.beginPath(); c.arc(0, 0, 13, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#FFFFFF";
      c.beginPath();
      c.moveTo(0, -11.5); c.quadraticCurveTo(1.2, -1.2, 11.5, 0);
      c.quadraticCurveTo(1.2, 1.2, 0, 11.5); c.quadraticCurveTo(-1.2, 1.2, -11.5, 0);
      c.quadraticCurveTo(-1.2, -1.2, 0, -11.5); c.closePath(); c.fill();
      return sc;
    })(),
    sparklePink4: (() => {
      const sc = document.createElement("canvas");
      sc.width = 28; sc.height = 28;
      const c = sc.getContext("2d");
      c.translate(14, 14);
      const g = c.createRadialGradient(0, 0, 0.5, 0, 0, 13);
      g.addColorStop(0, "rgba(255,254,255,0.96)");
      g.addColorStop(0.32, "rgba(255,194,220,0.62)");
      g.addColorStop(0.68, "rgba(255,156,198,0.18)");
      g.addColorStop(1, "rgba(255,156,198,0)");
      c.fillStyle = g; c.beginPath(); c.arc(0, 0, 13, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#FFF8FB";
      c.beginPath();
      c.moveTo(0, -10.5); c.quadraticCurveTo(1.1, -1.1, 10.5, 0);
      c.quadraticCurveTo(1.1, 1.1, 0, 10.5); c.quadraticCurveTo(-1.1, 1.1, -10.5, 0);
      c.quadraticCurveTo(-1.1, -1.1, 0, -10.5); c.closePath(); c.fill();
      return sc;
    })(),
    sparkleIce4: (() => {
      const sc = document.createElement("canvas");
      sc.width = 28; sc.height = 28;
      const c = sc.getContext("2d");
      c.translate(14, 14);
      const g = c.createRadialGradient(0, 0, 0.5, 0, 0, 13);
      g.addColorStop(0, "rgba(255,255,255,0.98)");
      g.addColorStop(0.32, "rgba(176,232,255,0.68)");
      g.addColorStop(0.68, "rgba(126,198,252,0.20)");
      g.addColorStop(1, "rgba(126,198,252,0)");
      c.fillStyle = g; c.beginPath(); c.arc(0, 0, 13, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#FFFFFF";
      c.beginPath();
      c.moveTo(0, -11.2); c.quadraticCurveTo(1.1, -1.1, 11.2, 0);
      c.quadraticCurveTo(1.1, 1.1, 0, 11.2); c.quadraticCurveTo(-1.1, 1.1, -11.2, 0);
      c.quadraticCurveTo(-1.1, -1.1, 0, -11.2); c.closePath(); c.fill();
      return sc;
    })(),
    dandelionFluff: (() => {
      const dc = document.createElement("canvas");
      dc.width = 22; dc.height = 22;
      const d = dc.getContext("2d");
      d.translate(11, 11);
      const g = d.createRadialGradient(0, -2, 0.5, 0, -2, 9);
      g.addColorStop(0, "rgba(255,255,252,0.86)");
      g.addColorStop(0.55, "rgba(255,252,238,0.32)");
      g.addColorStop(1, "rgba(255,252,238,0)");
      d.fillStyle = g; d.beginPath(); d.arc(0, -2, 9, 0, Math.PI * 2); d.fill();
      d.strokeStyle = "rgba(255,254,248,0.88)"; d.lineWidth = 0.85;
      for (let a = -3; a <= 3; a++) {
        const ang = -Math.PI * 0.5 + a * 0.32;
        d.beginPath(); d.moveTo(0, 0); d.lineTo(Math.cos(ang) * 6.0, Math.sin(ang) * 6.0); d.stroke();
      }
      d.beginPath(); d.moveTo(0, 0); d.lineTo(0, 6.2); d.stroke();
      d.fillStyle = "#E6D2A2"; d.beginPath(); d.ellipse(0, 6.6, 1.0, 1.6, 0, 0, Math.PI * 2); d.fill();
      return dc;
    })(),
    leafGold: (() => {
      const lc = document.createElement("canvas");
      lc.width = 22; lc.height = 22;
      const c = lc.getContext("2d");
      c.translate(11, 11);
      c.rotate(0.25);
      const lg = c.createLinearGradient(0, -8, 0, 7);
      lg.addColorStop(0, "#FFF6B8");
      lg.addColorStop(0.55, "#F9C24C");
      lg.addColorStop(1, "#D8822A");
      c.fillStyle = lg;
      c.beginPath();
      c.moveTo(0, 6.8);
      c.bezierCurveTo(-5.8, 3.2, -7.4, -3.2, -2.6, -6.8);
      c.quadraticCurveTo(0, -4.6, 2.6, -6.8);
      c.bezierCurveTo(7.4, -3.2, 5.8, 3.2, 0, 6.8);
      c.closePath();
      c.fill();
      c.strokeStyle = "rgba(146, 82, 24, 0.45)"; c.lineWidth = 0.7;
      c.beginPath(); c.moveTo(0, 8.2); c.lineTo(0, -2.5); c.stroke();
      return lc;
    })(),
    leafCrimson: (() => {
      const lc = document.createElement("canvas");
      lc.width = 22; lc.height = 22;
      const c = lc.getContext("2d");
      c.translate(11, 11);
      c.rotate(-0.30);
      const lg = c.createLinearGradient(0, -8, 0, 7);
      lg.addColorStop(0, "#FFE0A4");
      lg.addColorStop(0.48, "#F27B42");
      lg.addColorStop(1, "#C43E32");
      c.fillStyle = lg;
      c.beginPath();
      c.moveTo(0, -7.2);
      c.bezierCurveTo(4.6, -3.2, 5.0, 3.2, 0, 7.0);
      c.bezierCurveTo(-5.0, 3.2, -4.6, -3.2, 0, -7.2);
      c.closePath();
      c.fill();
      c.strokeStyle = "rgba(255, 240, 194, 0.55)"; c.lineWidth = 0.65;
      c.beginPath(); c.moveTo(0, -5.2); c.lineTo(0, 6.2); c.stroke();
      return lc;
    })(),
    sparkleCoral4: (() => {
      const sc = document.createElement("canvas");
      sc.width = 28; sc.height = 28;
      const c = sc.getContext("2d");
      c.translate(14, 14);
      const g = c.createRadialGradient(0, 0, 0.5, 0, 0, 13);
      g.addColorStop(0, "rgba(255,254,244,0.96)");
      g.addColorStop(0.32, "rgba(255,186,118,0.64)");
      g.addColorStop(0.68, "rgba(242,118,74,0.20)");
      g.addColorStop(1, "rgba(242,118,74,0)");
      c.fillStyle = g; c.beginPath(); c.arc(0, 0, 13, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#FFF8EE";
      c.beginPath();
      c.moveTo(0, -10.5); c.quadraticCurveTo(1.1, -1.1, 10.5, 0);
      c.quadraticCurveTo(1.1, 1.1, 0, 10.5); c.quadraticCurveTo(-1.1, 1.1, -10.5, 0);
      c.quadraticCurveTo(-1.1, -1.1, 0, -10.5); c.closePath(); c.fill();
      return sc;
    })(),
    ufoDrone: (() => {
      const uc = document.createElement("canvas");
      uc.width = 48; uc.height = 44;
      const u = uc.getContext("2d");
      u.translate(24, 18);
      // Cánh quạt 4 cánh mảnh trên đỉnh (Tập 77/131)
      u.strokeStyle = "rgba(116, 146, 174, 0.72)";
      u.lineWidth = 1.6;
      u.beginPath(); u.moveTo(-14, -10); u.lineTo(14, -10); u.stroke();
      u.strokeStyle = "rgba(196, 224, 248, 0.55)";
      u.lineWidth = 1.0;
      u.beginPath(); u.ellipse(0, -10, 14, 2.2, 0, 0, Math.PI * 2); u.stroke();
      u.fillStyle = "#8AA6C2";
      u.fillRect(-1.2, -10, 2.4, 5);
      // Thân máy gắp tròn ánh bạc hòa sương trời xa
      const bg = u.createLinearGradient(-8, -5, 8, 5);
      bg.addColorStop(0, "#B4CCE0"); bg.addColorStop(0.55, "#E8F3FC"); bg.addColorStop(1, "#FFFFFF");
      u.fillStyle = bg;
      u.beginPath(); u.roundRect(-8, -5, 16, 8, 3.5); u.fill();
      // 3 càng gắp cong mở phía dưới
      u.strokeStyle = "rgba(112, 138, 166, 0.76)";
      u.lineWidth = 1.25;
      u.beginPath();
      u.moveTo(-4, 3); u.quadraticCurveTo(-8.5, 9, -5.5, 15);
      u.moveTo(0, 3);  u.lineTo(0, 14.5);
      u.moveTo(4, 3);  u.quadraticCurveTo(8.5, 9, 5.5, 15);
      u.stroke();
      return uc;
    })(),
    windmillSails: (() => {
      const wc = document.createElement("canvas");
      wc.width = 76; wc.height = 76;
      const wctx = wc.getContext("2d");
      wctx.translate(38, 38);
      for (let k = 0; k < 4; k++) {
        wctx.save();
        wctx.rotate((k * Math.PI) / 2);
        // Trục gỗ cong nhẹ
        wctx.strokeStyle = "#8C5A3E";
        wctx.lineWidth = 2.0;
        wctx.lineCap = "round";
        wctx.beginPath(); wctx.moveTo(0, 0); wctx.lineTo(0, -32); wctx.stroke();
        // Cánh vải kem bo mềm (0 góc nhọn!)
        const sg = wctx.createLinearGradient(0, -31, 10, -8);
        sg.addColorStop(0, "#FFFDF6"); sg.addColorStop(0.65, "#F6E8CC"); sg.addColorStop(1, "#E2C89E");
        wctx.fillStyle = sg;
        wctx.strokeStyle = "rgba(116, 78, 56, 0.44)";
        wctx.lineWidth = 0.85;
        wctx.beginPath();
        wctx.moveTo(1.2, -7);
        wctx.quadraticCurveTo(10.5, -10, 9.2, -29);
        wctx.quadraticCurveTo(5.0, -32, 1.2, -30);
        wctx.closePath();
        wctx.fill(); wctx.stroke();
        wctx.strokeStyle = "rgba(136, 92, 64, 0.26)"; wctx.lineWidth = 0.65;
        wctx.beginPath(); wctx.moveTo(1.2, -15); wctx.lineTo(8.8, -16); wctx.moveTo(1.2, -23); wctx.lineTo(8.8, -24); wctx.stroke();
        wctx.restore();
      }
      wctx.fillStyle = "#8C5A3E";
      wctx.beginPath(); wctx.arc(0, 0, 3.2, 0, Math.PI * 2); wctx.fill();
      wctx.fillStyle = "#FFEBC2";
      wctx.beginPath(); wctx.arc(-0.8, -0.8, 1.1, 0, Math.PI * 2); wctx.fill();
      return wc;
    })(),
    meteorStreak: (() => {
      const msc = document.createElement("canvas");
      msc.width = 64; msc.height = 14;
      const mctx = msc.getContext("2d");
      const mg = mctx.createLinearGradient(0, 7, 62, 7);
      mg.addColorStop(0, "rgba(182,232,255,0)");
      mg.addColorStop(0.62, "rgba(186,236,255,0.52)");
      mg.addColorStop(1, "rgba(255,254,234,0.98)");
      mctx.strokeStyle = mg;
      mctx.lineWidth = 2.0;
      mctx.lineCap = "round";
      mctx.beginPath(); mctx.moveTo(2, 7); mctx.lineTo(59, 7); mctx.stroke();
      mctx.fillStyle = "#FFFFFF";
      mctx.beginPath(); mctx.arc(59, 7, 1.8, 0, Math.PI * 2); mctx.fill();
      return msc;
    })(),
    sunsetBirdFrames: (() => {
      const frames = [];
      for (let f = 0; f < 6; f++) {
        const ph = (f / 6) * Math.PI * 2;
        const flap = Math.sin(ph);
        const bc = document.createElement("canvas");
        bc.width = 28; bc.height = 20;
        const c = bc.getContext("2d");
        c.translate(14, 10);
        // Far wing
        const fTipY = -Math.sin(ph - 0.35) * 7.2 - 1.0;
        c.fillStyle = "#8C3B40";
        c.beginPath();
        c.moveTo(0.8, -0.6);
        c.quadraticCurveTo(-2.0, fTipY * 0.7 - 0.8, -6.5, fTipY);
        c.quadraticCurveTo(-2.6, fTipY * 0.35 + 0.5, -1.2, 0.3);
        c.closePath(); c.fill();
        // Body + head + tail flying right (+X)
        c.fillStyle = "#5C2228";
        c.beginPath();
        c.moveTo(6.5, -0.3);
        c.quadraticCurveTo(3.0, -1.8, -1.8, -0.5);
        c.lineTo(-7.2, 1.2); c.lineTo(-6.0, 2.2);
        c.quadraticCurveTo(-0.8, 1.5, 3.6, 1.0);
        c.closePath(); c.fill();
        // Near articulated wing
        const nElbowY = -flap * 3.8 - 0.5;
        const nTipY = -Math.sin(ph + 0.25) * 8.4;
        const nTipX = -3.0 - Math.cos(ph) * 2.0;
        c.fillStyle = "#6C2A32";
        c.beginPath();
        c.moveTo(1.8, 0.0);
        c.quadraticCurveTo(0.2, nElbowY, nTipX, nTipY);
        c.quadraticCurveTo(-2.8, nElbowY * 0.55 + 1.6, -2.2, 0.7);
        c.closePath(); c.fill();
        frames.push(bc);
      }
      return frames;
    })(),
    chochinL: (() => {
      const lc = document.createElement("canvas");
      lc.width = 36; lc.height = 44;
      const c = lc.getContext("2d");
      c.translate(18, 10); // Hook pivot at (18, 10)
      c.strokeStyle = "#4A281A"; c.lineWidth = 1.2;
      c.beginPath(); c.moveTo(0, -4); c.lineTo(0, 2); c.stroke();
      const bG = c.createRadialGradient(0, 11, 1.0, 0, 11, 11.5);
      bG.addColorStop(0, "#FFFDF2"); bG.addColorStop(0.50, "#FFE074"); bG.addColorStop(1, "#E6522C");
      c.fillStyle = bG;
      c.beginPath(); c.ellipse(0, 11, 8.6, 10.4, 0, 0, Math.PI * 2); c.fill();
      c.strokeStyle = "rgba(116,44,24,0.32)"; c.lineWidth = 0.75;
      [5.5, 9.0, 12.6, 16.0].forEach((ry0) => {
        c.beginPath(); c.ellipse(0, ry0, 8.0, 1.6, 0, 0, Math.PI); c.stroke();
      });
      c.fillStyle = "rgba(74, 30, 18, 0.88)";
      c.font = '700 8.5px "Be Vietnam Pro", sans-serif';
      c.textAlign = "center";
      c.fillText("郎", 0, 14.2);
      c.fillStyle = "#3E2218";
      c.beginPath(); c.roundRect(-4.6, 0.2, 9.2, 2.8, 1.0); c.fill();
      c.beginPath(); c.roundRect(-4.0, 20.2, 8.0, 2.6, 1.0); c.fill();
      // Tassel swinging softly beneath
      c.strokeStyle = "#D4482A"; c.lineWidth = 1.1;
      c.beginPath(); c.moveTo(0, 22.8); c.lineTo(0, 28.5); c.stroke();
      return lc;
    })(),
    chochinR: (() => {
      const lc = document.createElement("canvas");
      lc.width = 36; lc.height = 44;
      const c = lc.getContext("2d");
      c.translate(18, 10);
      c.strokeStyle = "#4A281A"; c.lineWidth = 1.2;
      c.beginPath(); c.moveTo(0, -4); c.lineTo(0, 2); c.stroke();
      const bG = c.createRadialGradient(0, 11, 1.0, 0, 11, 11.5);
      bG.addColorStop(0, "#FFFDF4"); bG.addColorStop(0.50, "#FFF29A"); bG.addColorStop(1, "#F08C2C");
      c.fillStyle = bG;
      c.beginPath(); c.ellipse(0, 11, 8.4, 10.2, 0, 0, Math.PI * 2); c.fill();
      c.strokeStyle = "rgba(126,64,24,0.30)"; c.lineWidth = 0.75;
      [5.5, 9.0, 12.6, 16.0].forEach((ry0) => {
        c.beginPath(); c.ellipse(0, ry0, 7.8, 1.6, 0, 0, Math.PI); c.stroke();
      });
      c.fillStyle = "rgba(84, 38, 18, 0.88)";
      c.font = '700 8.5px "Be Vietnam Pro", sans-serif';
      c.textAlign = "center";
      c.fillText("う", 0, 14.2);
      c.fillStyle = "#3E2218";
      c.beginPath(); c.roundRect(-4.4, 0.2, 8.8, 2.8, 1.0); c.fill();
      c.beginPath(); c.roundRect(-3.8, 20.0, 7.6, 2.6, 1.0); c.fill();
      c.strokeStyle = "#EA8C2C"; c.lineWidth = 1.1;
      c.beginPath(); c.moveTo(0, 22.6); c.lineTo(0, 28.2); c.stroke();
      return lc;
    })(),
    iceBirdFrames: (() => {
      const frames = [];
      for (let f = 0; f < 6; f++) {
        const ph = (f / 6) * Math.PI * 2;
        const flap = Math.sin(ph);
        const bc = document.createElement("canvas");
        bc.width = 28; bc.height = 20;
        const c = bc.getContext("2d");
        c.translate(14, 10);
        // Far wing (soft lavender-blue shadow)
        const fTipY = -Math.sin(ph - 0.35) * 7.0 - 1.0;
        c.fillStyle = "#B8C8E8";
        c.beginPath();
        c.moveTo(0.8, -0.6);
        c.quadraticCurveTo(-2.0, fTipY * 0.7 - 0.8, -6.4, fTipY);
        c.quadraticCurveTo(-2.6, fTipY * 0.35 + 0.5, -1.2, 0.3);
        c.closePath(); c.fill();
        // Body + head + tail flying right (+X) in ivory-white dawn light
        c.fillStyle = "#F8FCFF";
        c.beginPath();
        c.moveTo(6.4, -0.3);
        c.quadraticCurveTo(3.0, -1.8, -1.8, -0.5);
        c.lineTo(-7.0, 1.2); c.lineTo(-5.8, 2.2);
        c.quadraticCurveTo(-0.8, 1.5, 3.6, 1.0);
        c.closePath(); c.fill();
        // Near wing (bright white with soft periwinkle underside)
        const nElbowY = -flap * 3.8 - 0.5;
        const nTipY = -Math.sin(ph + 0.25) * 8.2;
        const nTipX = -3.0 - Math.cos(ph) * 2.0;
        c.fillStyle = "#E8F2FF";
        c.strokeStyle = "rgba(116, 134, 178, 0.45)";
        c.lineWidth = 0.55;
        c.beginPath();
        c.moveTo(1.8, 0.0);
        c.quadraticCurveTo(0.2, nElbowY, nTipX, nTipY);
        c.quadraticCurveTo(-2.8, nElbowY * 0.55 + 1.6, -2.2, 0.7);
        c.closePath(); c.fill(); c.stroke();
        frames.push(bc);
      }
      return frames;
    })(),
    kaniLantern: (() => {
      const lc = document.createElement("canvas");
      lc.width = 36; lc.height = 46;
      const c = lc.getContext("2d");
      c.translate(18, 10); // Pivot at hook (18, 10)
      c.strokeStyle = "#7C5242"; c.lineWidth = 1.15;
      c.beginPath(); c.moveTo(0, -4); c.lineTo(0, 2); c.stroke();
      const bG = c.createRadialGradient(-1.5, 10, 1.0, 0, 11, 11.5);
      bG.addColorStop(0, "#FFFDFB"); bG.addColorStop(0.52, "#FFD2E4"); bG.addColorStop(1, "#EB86B0");
      c.fillStyle = bG;
      c.strokeStyle = "rgba(128, 76, 104, 0.46)"; c.lineWidth = 0.85;
      c.beginPath(); c.ellipse(0, 11, 8.2, 9.8, 0, 0, Math.PI * 2); c.fill(); c.stroke();
      c.strokeStyle = "rgba(156, 86, 118, 0.28)"; c.lineWidth = 0.7;
      [6.0, 9.4, 12.8, 16.0].forEach((ry0) => {
        c.beginPath(); c.ellipse(0, ry0, 7.6, 1.5, 0, 0, Math.PI); c.stroke();
      });
      c.fillStyle = "rgba(104, 54, 76, 0.86)";
      c.font = '700 8.2px "Be Vietnam Pro", serif';
      c.textAlign = "center";
      c.fillText("古", 0, 13.8);
      c.fillStyle = "#6C463C";
      c.beginPath(); c.roundRect(-4.4, 0.4, 8.8, 2.6, 1.0); c.fill();
      c.beginPath(); c.roundRect(-3.8, 19.6, 7.6, 2.5, 1.0); c.fill();
      // Pink silk tassel
      c.strokeStyle = "#F08CB4"; c.lineWidth = 1.15;
      c.beginPath(); c.moveTo(0, 22.2); c.lineTo(0, 28.4); c.stroke();
      c.fillStyle = "#FFC0DA";
      c.beginPath(); c.arc(0, 23.0, 1.35, 0, Math.PI * 2); c.fill();
      return lc;
    })(),
    furinBell: (() => {
      const fc = document.createElement("canvas");
      fc.width = 32; fc.height = 32;
      const c = fc.getContext("2d");
      c.translate(16, 6); // Pivot at top of bell (16, 6)
      // Translucent glass dome (ice-blue + cherry blossom reflection)
      const chG = c.createRadialGradient(-2.4, 7.2, 1.0, 0, 9.5, 9.2);
      chG.addColorStop(0, "rgba(255, 255, 255, 0.96)");
      chG.addColorStop(0.50, "rgba(176, 232, 255, 0.76)");
      chG.addColorStop(0.84, "rgba(255, 194, 226, 0.72)");
      chG.addColorStop(1, "rgba(138, 188, 236, 0.68)");
      c.fillStyle = chG;
      c.strokeStyle = "rgba(96, 136, 186, 0.68)"; c.lineWidth = 0.85;
      c.beginPath();
      c.arc(0, 9.5, 8.2, Math.PI * 0.92, Math.PI * 2.08);
      c.quadraticCurveTo(0, 15.2, -7.8, 11.6);
      c.closePath(); c.fill(); c.stroke();
      // Inner painted sakura petal motif & specular glass reflection arc
      c.fillStyle = "rgba(255, 162, 202, 0.64)";
      c.beginPath(); c.ellipse(2.6, 8.2, 2.2, 1.2, 0.4, 0, Math.PI * 2); c.fill();
      c.strokeStyle = "rgba(255, 255, 255, 0.94)"; c.lineWidth = 1.2;
      c.beginPath(); c.arc(-1.8, 8.8, 4.6, Math.PI * 1.12, Math.PI * 1.56); c.stroke();
      // Glass clapper bead inside bottom lip
      c.fillStyle = "#FFBCD8";
      c.beginPath(); c.arc(0, 14.2, 1.55, 0, Math.PI * 2); c.fill();
      return fc;
    })(),
    furinTanzaku: (() => {
      const tc = document.createElement("canvas");
      tc.width = 20; tc.height = 34;
      const c = tc.getContext("2d");
      c.translate(10, 4); // Pivot at string attachment (10, 4)
      c.strokeStyle = "rgba(104, 118, 156, 0.62)"; c.lineWidth = 0.7;
      c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 4.5); c.stroke();
      const pg = c.createLinearGradient(-3, 4, 3, 26);
      pg.addColorStop(0, "#FFF6FA"); pg.addColorStop(0.55, "#FFDCEB"); pg.addColorStop(1, "#FFB8D6");
      c.fillStyle = pg;
      c.strokeStyle = "rgba(156, 102, 134, 0.44)"; c.lineWidth = 0.7;
      c.beginPath();
      c.moveTo(-3.2, 4.2); c.lineTo(3.2, 4.2);
      c.quadraticCurveTo(3.8, 15.0, 2.8, 25.5);
      c.lineTo(-2.8, 25.5);
      c.quadraticCurveTo(-2.2, 15.0, -3.2, 4.2);
      c.closePath(); c.fill(); c.stroke();
      // Tiny painted blossom dot & calligraphic brush accent
      c.fillStyle = "#F484B0";
      c.beginPath(); c.arc(0.4, 11.2, 1.35, 0, Math.PI * 2); c.fill();
      c.strokeStyle = "rgba(116, 72, 98, 0.48)"; c.lineWidth = 0.65;
      c.beginPath(); c.moveTo(-0.4, 15.0); c.lineTo(-0.2, 21.8); c.stroke();
      return tc;
    })(),
    streamFish: (() => {
      const sc = document.createElement("canvas");
      sc.width = 24; sc.height = 12;
      const c = sc.getContext("2d");
      c.translate(12, 6);
      // Graceful little silver-mint stream minnow facing +X
      const fg = c.createLinearGradient(-8, 0, 8, 0);
      fg.addColorStop(0, "rgba(138, 206, 224, 0.45)");
      fg.addColorStop(0.45, "rgba(68, 146, 174, 0.68)");
      fg.addColorStop(1, "rgba(48, 118, 148, 0.78)");
      c.fillStyle = fg;
      c.beginPath();
      c.moveTo(8.5, 0);
      c.quadraticCurveTo(3.2, -3.2, -3.5, -1.2);
      c.lineTo(-8.8, -3.0); c.lineTo(-6.8, 0); c.lineTo(-8.8, 3.0);
      c.lineTo(-3.5, 1.2);
      c.quadraticCurveTo(3.2, 3.2, 8.5, 0);
      c.closePath(); c.fill();
      c.fillStyle = "rgba(232, 250, 255, 0.56)";
      c.beginPath(); c.ellipse(2.0, -0.7, 3.2, 0.85, 0, 0, Math.PI * 2); c.fill();
      return sc;
    })(),
    dayBirdFrames: (() => {
      const frames = [];
      for (let f = 0; f < 6; f++) {
        const ph = (f / 6) * Math.PI * 2;
        const flap = Math.sin(ph);
        const bc = document.createElement("canvas");
        bc.width = 28; bc.height = 20;
        const c = bc.getContext("2d");
        c.translate(14, 10);
        // Far wing (soft sky-blue tinted morning shadow)
        const fTipY = -Math.sin(ph - 0.35) * 7.0 - 1.0;
        c.fillStyle = "#B6D6EE";
        c.beginPath();
        c.moveTo(0.8, -0.6);
        c.quadraticCurveTo(-2.0, fTipY * 0.7 - 0.8, -6.4, fTipY);
        c.quadraticCurveTo(-2.6, fTipY * 0.35 + 0.5, -1.2, 0.3);
        c.closePath(); c.fill();
        // Sunlit warm-white dove/swallow body flying right (+X)
        c.fillStyle = "#FFFDF8";
        c.beginPath();
        c.moveTo(6.4, -0.3);
        c.quadraticCurveTo(3.0, -1.8, -1.8, -0.5);
        c.lineTo(-7.0, 1.2); c.lineTo(-5.8, 2.2);
        c.quadraticCurveTo(-0.8, 1.5, 3.6, 1.0);
        c.closePath(); c.fill();
        // Near articulated wing (bright sunlit ivory with gentle sky-grey edge)
        const nElbowY = -flap * 3.8 - 0.5;
        const nTipY = -Math.sin(ph + 0.25) * 8.2;
        const nTipX = -3.0 - Math.cos(ph) * 2.0;
        c.fillStyle = "#F4FAFF";
        c.strokeStyle = "rgba(110, 148, 184, 0.42)";
        c.lineWidth = 0.55;
        c.beginPath();
        c.moveTo(1.8, 0.0);
        c.quadraticCurveTo(0.2, nElbowY, nTipX, nTipY);
        c.quadraticCurveTo(-2.8, nElbowY * 0.55 + 1.6, -2.2, 0.7);
        c.closePath(); c.fill(); c.stroke();
        frames.push(bc);
      }
      return frames;
    })(),
    pondKoiGold: (() => {
      const kc = document.createElement("canvas");
      kc.width = 24; kc.height = 12;
      const c = kc.getContext("2d");
      c.translate(12, 6);
      // Tiny cute golden-apricot pond fish / koi minnow facing +X
      const fg = c.createLinearGradient(-8, 0, 8, 0);
      fg.addColorStop(0, "rgba(255, 206, 134, 0.48)");
      fg.addColorStop(0.45, "rgba(242, 136, 68, 0.78)");
      fg.addColorStop(1, "rgba(222, 92, 52, 0.84)");
      c.fillStyle = fg;
      c.beginPath();
      c.moveTo(8.5, 0);
      c.quadraticCurveTo(3.2, -3.2, -3.5, -1.2);
      c.lineTo(-8.8, -3.0); c.lineTo(-6.8, 0); c.lineTo(-8.8, 3.0);
      c.lineTo(-3.5, 1.2);
      c.quadraticCurveTo(3.2, 3.2, 8.5, 0);
      c.closePath(); c.fill();
      c.fillStyle = "rgba(255, 248, 224, 0.68)";
      c.beginPath(); c.ellipse(2.2, -0.6, 2.8, 0.9, 0, 0, Math.PI * 2); c.fill();
      return kc;
    })(),
    nightBirdFrames: (() => {
      const frames = [];
      for (let f = 0; f < 6; f++) {
        const ph = (f / 6) * Math.PI * 2;
        const flap = Math.sin(ph);
        const bc = document.createElement("canvas");
        bc.width = 28; bc.height = 20;
        const c = bc.getContext("2d");
        c.translate(14, 10);
        // Far wing (soft moonlit slate-blue)
        const fTipY = -Math.sin(ph - 0.35) * 6.8 - 1.0;
        c.fillStyle = "rgba(116, 174, 232, 0.72)";
        c.beginPath();
        c.moveTo(0.8, -0.6);
        c.quadraticCurveTo(-2.0, fTipY * 0.7 - 0.8, -6.4, fTipY);
        c.quadraticCurveTo(-2.6, fTipY * 0.35 + 0.5, -1.2, 0.3);
        c.closePath(); c.fill();
        // Moonlit owl/night-bird body flying right (+X)
        c.fillStyle = "#162A4C";
        c.beginPath();
        c.moveTo(6.4, -0.3);
        c.quadraticCurveTo(3.0, -1.9, -1.8, -0.5);
        c.lineTo(-7.0, 1.2); c.lineTo(-5.8, 2.2);
        c.quadraticCurveTo(-0.8, 1.5, 3.6, 1.0);
        c.closePath(); c.fill();
        // Near wing with silver moonlight top rim
        const nElbowY = -flap * 3.8 - 0.5;
        const nTipY = -Math.sin(ph + 0.25) * 8.0;
        const nTipX = -3.0 - Math.cos(ph) * 2.0;
        c.fillStyle = "#1E3A66";
        c.strokeStyle = "rgba(196, 234, 255, 0.78)";
        c.lineWidth = 0.65;
        c.beginPath();
        c.moveTo(1.8, 0.0);
        c.quadraticCurveTo(0.2, nElbowY, nTipX, nTipY);
        c.quadraticCurveTo(-2.8, nElbowY * 0.55 + 1.6, -2.2, 0.7);
        c.closePath(); c.fill(); c.stroke();
        frames.push(bc);
      }
      return frames;
    })(),
    hachiLantern: (() => {
      const lc = document.createElement("canvas");
      lc.width = 32; lc.height = 42;
      const c = lc.getContext("2d");
      c.translate(16, 8); // Pivot at top hook (16, 8)
      c.strokeStyle = "#3E5B84"; c.lineWidth = 1.1;
      c.beginPath(); c.moveTo(0, -3); c.lineTo(0, 2); c.stroke();
      const bG = c.createRadialGradient(-1, 9.5, 0.8, 0, 10, 9.5);
      bG.addColorStop(0, "#FFFDF4");
      bG.addColorStop(0.50, "#FFEC9E");
      bG.addColorStop(0.84, "#8ED6FA");
      bG.addColorStop(1, "#4E90C8");
      c.fillStyle = bG;
      c.strokeStyle = "rgba(18, 36, 68, 0.62)"; c.lineWidth = 0.8;
      c.beginPath(); c.ellipse(0, 10, 6.8, 8.2, 0, 0, Math.PI * 2); c.fill(); c.stroke();
      c.strokeStyle = "rgba(38, 72, 118, 0.28)"; c.lineWidth = 0.65;
      [6.2, 9.6, 13.0].forEach((ry0) => {
        c.beginPath(); c.ellipse(0, ry0, 6.2, 1.3, 0, 0, Math.PI); c.stroke();
      });
      c.fillStyle = "#2A4064";
      c.beginPath(); c.roundRect(-3.6, 1.2, 7.2, 2.2, 0.8); c.fill();
      c.beginPath(); c.roundRect(-3.2, 17.2, 6.4, 2.1, 0.8); c.fill();
      c.strokeStyle = "#8ED6FA"; c.lineWidth = 1.05;
      c.beginPath(); c.moveTo(0, 19.4); c.lineTo(0, 24.8); c.stroke();
      c.fillStyle = "#FFF0A6";
      c.beginPath(); c.arc(0, 20.2, 1.15, 0, Math.PI * 2); c.fill();
      return lc;
    })(),
    lakeKoiBlue: (() => {
      const kc = document.createElement("canvas");
      kc.width = 24; kc.height = 12;
      const c = kc.getContext("2d");
      c.translate(12, 6);
      // Ethereal moonlit cyan-silver night pond minnow facing +X
      const fg = c.createLinearGradient(-8, 0, 8, 0);
      fg.addColorStop(0, "rgba(116, 232, 236, 0.36)");
      fg.addColorStop(0.45, "rgba(156, 224, 255, 0.72)");
      fg.addColorStop(1, "rgba(232, 248, 255, 0.86)");
      c.fillStyle = fg;
      c.beginPath();
      c.moveTo(8.5, 0);
      c.quadraticCurveTo(3.2, -3.2, -3.5, -1.2);
      c.lineTo(-8.8, -3.0); c.lineTo(-6.8, 0); c.lineTo(-8.8, 3.0);
      c.lineTo(-3.5, 1.2);
      c.quadraticCurveTo(3.2, 3.2, 8.5, 0);
      c.closePath(); c.fill();
      c.fillStyle = "rgba(255, 252, 224, 0.64)";
      c.beginPath(); c.ellipse(2.2, -0.6, 2.8, 0.85, 0, 0, Math.PI * 2); c.fill();
      return kc;
    })(),
    aurora,
  };
  return cabDust._ckLiveSprites;
}

function drawChiikawaAtmosphereOverlay(ctx, w, h, baseKey) {
  const t = cabDust.clock;
  const isCkDark = baseKey === "dark" || baseKey === "mid";
  const isCkSand = baseKey === "sand";
  const isCkIce = baseKey === "ice";
  const sp = getChiikawaLiveFxSprites();
  const isWide = w >= 540;
  const cx = w * 0.5;
  const fh = Math.round(Math.max(54, Math.min(64, h * 0.135)));
  const fy = h - fh;
  const scLand = Math.min(w / 350, fy / 300, 1.32);

  // Helper clip riêng khẩu độ vòm hang Hachiware -> mây, cực quang, tia trăng & sao băng trôi PHÍA SAU vách đá hang!
  const HM_CLIP = isCkDark && typeof getChiikawaSceneMetrics === "function" ? getChiikawaSceneMetrics(w, h) : null;
  const clipHachiCaveMouth = () => {
    if (!HM_CLIP) return;
    const { unit: u0, hCaveOpenHW: hw0, hCaveLeftX: lX, hCaveRightX: rX, hCaveTopY: tY } = HM_CLIP;
    ctx.beginPath();
    ctx.moveTo(lX, fy + 4);
    ctx.bezierCurveTo(lX - 8 * u0, fy * 0.62, lX - 4 * u0, fy * 0.24, cx - hw0 * 0.44, tY + 6 * u0);
    ctx.bezierCurveTo(cx - hw0 * 0.10, tY - 4 * u0, cx + hw0 * 0.28, tY - 2 * u0, cx + hw0 * 0.60, tY + 12 * u0);
    ctx.bezierCurveTo(rX + 4 * u0, fy * 0.28, rX + 8 * u0, fy * 0.64, rX, fy + 4);
    ctx.closePath();
    ctx.clip();
  };

  // 1. MÂY BÔNG TẦNG CAO TRÔI SIÊU CHẬM PHỐI HỢP 4 THẾ GIỚI (Hachiware clip gọn sau vòm hang đá!)
  const cloudSprite = isCkDark ? sp.cloudDark : isCkSand ? sp.cloudSand : isCkIce ? sp.cloudIce : sp.cloudLight;
  const cloudSpecs = isCkDark
    ? [
        { seed: 0.12, y: fy * 0.15, cw: isWide ? 148 : 96, spd: 3.2, a: 0.34 },
        { seed: 0.64, y: fy * 0.28, cw: isWide ? 124 : 84, spd: 2.2, a: 0.28 },
      ]
    : [
        { seed: 0.08, y: fy * 0.10, cw: isWide ? 156 : 102, spd: 4.0, a: isCkIce ? 0.34 : 0.30 },
        { seed: 0.56, y: fy * 0.23, cw: isWide ? 132 : 88,  spd: 2.7, a: 0.25 },
        { seed: 0.84, y: fy * 0.07, cw: isWide ? 112 : 76,  spd: 4.9, a: 0.20 },
      ];
  ctx.save();
  if (isCkDark) clipHachiCaveMouth();
  for (let i = 0; i < cloudSpecs.length; i++) {
    const cl = cloudSpecs[i];
    const span = w + cl.cw * 1.4;
    const px = ((cl.seed * span + t * cl.spd) % span) - cl.cw * 0.7;
    const ch = cl.cw * (76 / 180);
    const bob = Math.sin(t * 0.45 + i * 2.1) * 2.0;
    ctx.globalAlpha = cl.a;
    ctx.drawImage(cloudSprite, px, cl.y + bob, cl.cw, ch);
  }
  ctx.restore();

  // 2. ÁNH SÁNG VOLUMETRIC, ĐÈN CẢNH VẬT & PHẢN QUANG MẶT NƯỚC KHỚP TỌA ĐỘ v135
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  const rayCycle = (t / 13.5) * Math.PI * 2;
  const pulse = 0.5 + 0.5 * Math.sin(t * 1.75);
  const pulse2 = 0.5 + 0.5 * Math.sin(t * 1.35 + 1.9);

  if (isCkDark) {
    // HACHIWARE v202 ULTRA — ĐỢT 4 (Cực Quang & 3 Sao Băng · Chim Đêm 6-Frame Sau Cửa Hang · Đèn Lồng Giấy Xanh-Vàng Đung Đưa 60fps · Cá Ánh Trăng Hồ Đêm & 16 Đom Đóm — 0 gradient/shadowBlur trong rAF!)
    const HM = typeof getChiikawaSceneMetrics === "function"
      ? getChiikawaSceneMetrics(w, h)
      : {
          unit: scLand, spread: Math.min(w * 0.335, fy * 0.82),
          hMoonX: cx + w * 0.16, hMoonY: fy * 0.20,
          hBulbX: w * 0.22, hBulbY: fy * 0.27,
          hRamenX: w * 0.20, hRamenY: fy * 0.80,
          hCamX: w * 0.14, hCamY: fy * 0.81,
          hGuitarX: w * 0.08, hGuitarY: fy * 0.905,
          hLanternRX: w * 0.82, hLanternRY: fy * 0.44,
          hShroomX: w * 0.86, hShroomY: fy * 0.935,
          hRibbonX: w * 0.76, hRibbonY: fy * 0.65,
          hLakeX: cx + w * 0.02, hLakeY: fy + fh * 0.43, hLakeRx: 108 * scLand, hLakeRy: fh * 0.44,
          hJarX: w * 0.80, hJarY: fy + fh * 0.56,
        };

    // 1. Cực quang thở mềm, ánh trăng, 2 chim đêm ánh trăng 6-frame, 3 sao băng lệch pha & 14 sao kim cương — clip gọn sau khẩu độ vòm hang đá!
    ctx.save();
    clipHachiCaveMouth();
    ctx.globalAlpha = 0.26 + 0.16 * Math.sin(t * 0.52);
    const aurW = Math.min(w * 0.88, 440);
    ctx.drawImage(sp.aurora, cx - aurW * 0.5 + Math.sin(t * 0.24) * 14, fy * 0.15, aurW, fy * 0.36);

    const mAng = Math.atan2(fy - HM.hMoonY, (cx - HM.spread * 0.10 + Math.sin(rayCycle * 0.5) * 14) - HM.hMoonX) - Math.PI * 0.5;
    const mLen = Math.hypot(cx - HM.hMoonX, fy - HM.hMoonY) * 1.05;
    const mRw = isWide ? 174 : 118;
    ctx.save();
    ctx.translate(HM.hMoonX, HM.hMoonY);
    ctx.rotate(mAng);
    ctx.globalAlpha = 0.20 + 0.14 * pulse2;
    ctx.drawImage(sp.rayDark, -mRw * 0.5, 0, mRw, mLen);
    ctx.restore();
    ctx.globalAlpha = 0.24 + 0.14 * (1 - pulse);
    ctx.drawImage(sp.glowCool, HM.hMoonX - 54, HM.hMoonY - 54, 108, 108);

    // 1B. 2 chú chim đêm / cú nhỏ ánh trăng 6-frame vỗ cánh êm đềm ngang bầu trời cực quang ngoài cửa hang
    ctx.save();
    ctx.globalCompositeOperation = "source-over";
    [
      { seed: 0.16, yF: 0.28, spd: 8.6, sc: 0.54, flapHz: 1.60, a: 0.72 },
      { seed: 0.62, yF: 0.22, spd: 7.2, sc: 0.42, flapHz: 1.78, a: 0.58 },
    ].forEach((bd, idx) => {
      const spanB = w + 48;
      const bx = ((bd.seed * spanB + t * bd.spd) % spanB) - 24;
      const by = fy * bd.yF + Math.sin(t * 0.62 + idx * 2.4) * 4.5 * HM.unit;
      const fIdx = Math.floor((t * bd.flapHz + idx * 0.41) * 6) % 6;
      const bw = 24 * bd.sc * HM.unit;
      const bh = 17.2 * bd.sc * HM.unit;
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(Math.cos(t * 0.62 + idx * 2.4) * 0.07);
      ctx.globalAlpha = bd.a * Math.sin(Math.max(0, Math.min(1, (bx + 24) / spanB)) * Math.PI);
      ctx.drawImage(sp.nightBirdFrames[fIdx], -bw * 0.5, -bh * 0.5, bw, bh);
      ctx.restore();
    });
    ctx.restore();

    // 14 ngôi sao kim cương 4 cánh nhấp nháy rực rỡ trên bầu trời đêm & cực quang ngoài cửa hang!
    for (let i = 0; i < 14; i++) {
      const tw = Math.pow(0.5 + 0.5 * Math.sin(t * (1.8 + (i % 4) * 0.55) + i * 2.15), 3);
      if (tw < 0.08) continue;
      const sx0 = cx + (((i * 0.173) % 0.86) - 0.43) * (HM.spread * 2.1);
      const sy0 = fy * (0.12 + ((i * 0.13) % 0.48));
      const sSz = (6.8 + (i % 3) * 3.0 + tw * 6.4) * HM.unit;
      ctx.globalAlpha = 0.30 + tw * 0.68;
      ctx.drawImage(i % 2 === 0 ? sp.sparkleIce4 : sp.sparkleGold4, sx0 - sSz * 0.5, sy0 - sSz * 0.5, sSz, sSz);
    }

    // 3 vệt sao băng lệch pha xẹt ngang vòm trời ngoài cửa hang (100% pre-rendered meteorStreak sprite!)
    [
      { period: 5.8, offset: 0.0, sxF: -0.46, dxF: 0.90, syF: 0.12, dyF: 0.22, wMul: 48 },
      { period: 8.6, offset: 2.9, sxF: -0.18, dxF: 0.68, syF: 0.21, dyF: 0.17, wMul: 36 },
      { period: 11.4, offset: 6.4, sxF: -0.34, dxF: 0.74, syF: 0.27, dyF: 0.16, wMul: 32 },
    ].forEach((mt) => {
      const mcT = (t + mt.offset) % mt.period;
      if (mcT < 0.82) {
        const p = mcT / 0.82;
        const fade = Math.sin(p * Math.PI);
        const x1 = (cx + HM.spread * mt.sxF) + p * (HM.spread * mt.dxF);
        const y1 = fy * mt.syF + p * (fy * mt.dyF);
        const ang = Math.atan2(fy * mt.dyF, HM.spread * mt.dxF);
        const mW = mt.wMul * HM.unit;
        const mH = 10.5 * HM.unit;
        ctx.save();
        ctx.translate(x1, y1);
        ctx.rotate(ang);
        ctx.globalAlpha = fade * 0.96;
        ctx.drawImage(sp.meteorStreak, -mW, -mH * 0.5, mW, mH);
        ctx.restore();
      }
    });
    ctx.restore();

    // 2. Bóng đèn dây tóc vàng ấm trong hang, Đèn lồng giấy mini xanh-vàng đung đưa 60fps, nấm phát sáng & lọ sao Konpeito!
    const bulbFlk = 0.52 + 0.34 * Math.sin(t * 2.2) + 0.14 * Math.sin(t * 6.8);
    const bSz = (88 + bulbFlk * 18) * HM.unit;
    ctx.globalAlpha = 0.30 + bulbFlk * 0.22;
    ctx.drawImage(sp.glowWarm, HM.hBulbX - bSz * 0.5, (HM.hBulbY + 4 * HM.unit) - bSz * 0.5, bSz, bSz);

    const swayHL = 0.03 + Math.sin(t * 1.44 + 0.8) * 0.10 + Math.sin(t * 3.15) * 0.022;
    const lrSz = (46 + pulse2 * 12) * HM.unit;
    ctx.globalAlpha = 0.26 + pulse2 * 0.18;
    ctx.drawImage(sp.glowWarm, (HM.hLanternRX - Math.sin(swayHL) * 6 * HM.unit) - lrSz * 0.5, HM.hLanternRY - lrSz * 0.5, lrSz, lrSz);

    // Vẽ Đèn lồng giấy mini xanh-vàng đung đưa khớp đúng móc treo (hLanternRX, hLanternRY - 5 * unit * 0.88)!
    ctx.save();
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 0.96;
    const hlSc = HM.unit * 0.82;
    ctx.translate(HM.hLanternRX, HM.hLanternRY - 4.4 * HM.unit);
    ctx.rotate(swayHL);
    ctx.drawImage(sp.hachiLantern, -16 * hlSc, -8 * hlSc, 32 * hlSc, 42 * hlSc);
    ctx.restore();

    const shSz = (62 + pulse * 16) * HM.unit;
    ctx.globalAlpha = 0.26 + pulse * 0.18;
    ctx.drawImage(sp.glowMint, HM.hShroomX - shSz * 0.5, (HM.hShroomY - 6 * HM.unit) - shSz * 0.5, shSz, shSz);

    const jarSz = (38 + pulse2 * 10) * HM.unit;
    ctx.globalAlpha = 0.26 + pulse2 * 0.18;
    ctx.drawImage(sp.glowWarm, HM.hJarX - jarSz * 0.5, (HM.hJarY - 4 * HM.unit) - jarSz * 0.5, jarSz, jarSz);

    // 3. Hơi nóng bốc lên đồng bộ làn gió đêm nhẹ từ Tô Mì Charimera trên thùng carton (Tập 35!)
    ctx.save();
    ctx.globalCompositeOperation = "source-over";
    for (let i = 0; i < 3; i++) {
      const pr = ((t * 0.24) + i / 3) % 1;
      const hx0 = HM.hRamenX + (i - 1) * 4.5 * HM.unit + pr * 6.5 * HM.unit + Math.sin(t * 1.7 + i * 2.1) * 2.4;
      const hy0 = (HM.hRamenY - 9 * HM.unit) - pr * 22 * HM.unit;
      const hSz = (10 + pr * 14) * HM.unit;
      ctx.globalAlpha = Math.sin(pr * Math.PI) * 0.38;
      ctx.drawImage(sp.smokePuff, hx0 - hSz * 0.5, hy0 - hSz * 0.5, hSz, hSz);
    }
    ctx.restore();

    // 4. Sao kim cương lóe định kỳ trên Ống kính Máy ảnh Hachiware (Tập 114), Dải Ruy-băng Xanh (Tập 137), Đàn Guitar & Lọ Konpeito!
    const camGlint = Math.pow(Math.max(0, Math.sin(t * 1.9)), 5);
    if (camGlint > 0.08) {
      const gsz = (10 + camGlint * 8) * HM.unit;
      ctx.globalAlpha = camGlint * 0.94;
      ctx.drawImage(sp.sparkleIce4, HM.hCamX - gsz * 0.5, (HM.hCamY - 1.5 * HM.unit) - gsz * 0.5, gsz, gsz);
    }
    const ribGlint = Math.pow(Math.max(0, Math.sin(t * 1.9 + 2.4)), 5);
    if (ribGlint > 0.08) {
      const rSz = (11 + ribGlint * 7) * HM.unit;
      ctx.globalAlpha = ribGlint * 0.90;
      ctx.drawImage(sp.sparkleIce4, HM.hRibbonX - rSz * 0.5, HM.hRibbonY - rSz * 0.5, rSz, rSz);
    }
    const gtGlint = Math.pow(Math.max(0, Math.sin(t * 1.65 + 4.2)), 5);
    if (gtGlint > 0.08) {
      const gsz = (9.5 + gtGlint * 7) * HM.unit;
      ctx.globalAlpha = gtGlint * 0.88;
      ctx.drawImage(sp.sparkleGold4, HM.hGuitarX - gsz * 0.5, (HM.hGuitarY - 12 * HM.unit) - gsz * 0.5, gsz, gsz);
    }
    const jarGlint = Math.pow(Math.max(0, Math.sin(t * 2.1 + 1.1)), 5);
    if (jarGlint > 0.08) {
      const jgSz = (10 + jarGlint * 7.5) * HM.unit;
      ctx.globalAlpha = jarGlint * 0.92;
      ctx.drawImage(sp.sparkleGold4, HM.hJarX - jgSz * 0.5, (HM.hJarY - 6 * HM.unit) - jgSz * 0.5, jgSz, jgSz);
    }

    // 5. HỒ ĐÊM SAO BĂNG SỐNG ĐỘNG: 2 chú cá ánh trăng bơi dưới mặt nước + 3 vòng gợn sóng đồng tâm + 12 vệt sóng + 4 sao kim cương!
    ctx.save();
    ctx.globalCompositeOperation = "source-over";
    ctx.beginPath();
    ctx.ellipse(HM.hLakeX, HM.hLakeY, HM.hLakeRx * 0.88, HM.hLakeRy * 0.86, 0, 0, Math.PI * 2);
    ctx.clip();
    [
      { spd: 0.38, ph: 0.8, rxF: 0.50, ryF: 0.34, sc: 0.72, yOff: 0.14 },
      { spd: 0.30, ph: 3.9, rxF: 0.42, ryF: 0.28, sc: 0.56, yOff: -0.16 },
    ].forEach((fsh) => {
      const ang = t * fsh.spd + fsh.ph;
      const fx0 = HM.hLakeX + Math.sin(ang) * HM.hLakeRx * fsh.rxF;
      const fy0 = HM.hLakeY + HM.hLakeRy * fsh.yOff + Math.sin(ang * 2) * HM.hLakeRy * fsh.ryF;
      const vx = Math.cos(ang) * HM.hLakeRx * fsh.rxF;
      const vy = 2 * Math.cos(ang * 2) * HM.hLakeRy * fsh.ryF;
      const headAng = Math.atan2(vy, vx) + Math.sin(t * 7.0 + fsh.ph) * 0.08;
      const fw = 18 * fsh.sc * HM.unit;
      const fh0 = 9 * fsh.sc * HM.unit;
      ctx.save();
      ctx.translate(fx0, fy0);
      ctx.rotate(headAng);
      ctx.globalAlpha = 0.56;
      ctx.drawImage(sp.lakeKoiBlue, -fw * 0.5, -fh0 * 0.5, fw, fh0);
      ctx.restore();
    });
    ctx.restore();

    ctx.globalAlpha = 0.18 + pulse * 0.14;
    ctx.drawImage(sp.glowCool, HM.hLakeX - HM.hLakeRx * 0.78, HM.hLakeY - HM.hLakeRy * 1.10, HM.hLakeRx * 1.56, HM.hLakeRy * 2.20);
    for (let r = 0; r < 3; r++) {
      const rp = ((t * 0.26) + r * 0.333) % 1;
      const rCx = HM.hLakeX + (r === 0 ? -0.30 : r === 1 ? 0.16 : 0.42) * HM.hLakeRx;
      const rCy = HM.hLakeY + (r === 0 ? 0.15 : r === 1 ? -0.18 : 0.22) * HM.hLakeRy;
      const rRx = (4.0 + rp * 18.5) * HM.unit;
      const rRy = (1.6 + rp * 6.8) * HM.unit;
      ctx.globalAlpha = Math.sin(rp * Math.PI) * (1 - rp * 0.35) * 0.54;
      ctx.strokeStyle = "#DDF6FF";
      ctx.lineWidth = 0.85 * HM.unit;
      ctx.beginPath(); ctx.ellipse(rCx, rCy, rRx, rRy, 0, 0, Math.PI * 2); ctx.stroke();
    }
    for (let i = 0; i < 12; i++) {
      const tw = Math.max(0, Math.sin(t * (1.85 + (i % 4) * 0.48) + i * 1.66));
      if (tw < 0.22) continue;
      const frac = (i + 0.35) / 12;
      const gx = HM.hLakeX + Math.sin(i * 2.60 + t * 0.58) * HM.hLakeRx * 0.66;
      const gy = (HM.hLakeY - HM.hLakeRy * 0.66) + frac * (HM.hLakeRy * 1.38);
      const halfL = (4.5 + frac * 6.8) * HM.unit;
      ctx.globalAlpha = tw * 0.86;
      ctx.strokeStyle = i % 3 === 0 ? "#FFF8CC" : i % 3 === 1 ? "#A4F8EC" : "#D4F2FF";
      ctx.lineWidth = (0.90 + frac * 0.42) * HM.unit;
      ctx.beginPath(); ctx.moveTo(gx - halfL, gy); ctx.lineTo(gx + halfL, gy); ctx.stroke();
    }
    for (let s = 0; s < 4; s++) {
      const spTw = Math.pow(Math.max(0, Math.sin(t * (1.56 + s * 0.37) + s * 1.9)), 4);
      if (spTw < 0.08) continue;
      const sx = HM.hLakeX + (s - 1.5) * HM.hLakeRx * 0.36 + Math.sin(t * 0.72 + s) * 4;
      const sy = HM.hLakeY + Math.cos(s * 2.1) * HM.hLakeRy * 0.42;
      const sSz = (9.5 + spTw * 9.5) * HM.unit;
      ctx.globalAlpha = spTw * 0.94;
      ctx.drawImage(s % 2 === 0 ? sp.sparkleGold4 : sp.sparkleIce4, sx - sSz * 0.5, sy - sSz * 0.5, sSz, sSz);
    }

    // 6. 16 ĐOM ĐÓM ĐÊM LẤP LÁNH (vàng mật ong & xanh ngọc cực quang) bay lượn êm đềm quanh cửa hang & trên mặt Hồ Đêm Sao Băng!
    for (let i = 0; i < 16; i++) {
      const isOverLake = i >= 10;
      const ph = t * (0.48 + (i % 4) * 0.14) + i * 1.52;
      const fx0 = isOverLake
        ? HM.hLakeX + Math.sin(ph * 1.15) * HM.hLakeRx * 0.78
        : cx + Math.sin(ph) * HM.spread * 0.72;
      const fy0 = isOverLake
        ? fy * 0.92 + Math.sin(ph * 2.1) * 14 * HM.unit
        : fy * (0.38 + (i % 4) * 0.13) + Math.cos(ph * 1.35 + i) * 14 * HM.unit;
      const tw = 0.22 + 0.78 * Math.pow(0.5 + 0.5 * Math.sin(t * (2.0 + (i % 3) * 0.65) + i * 2.1), 2);
      const dSz = (9.5 + (i % 3) * 3.8) * HM.unit;
      ctx.globalAlpha = tw * 0.84;
      ctx.drawImage(i % 3 === 0 ? sp.glowWarm : i % 3 === 1 ? sp.glowMint : sp.glowCool, fx0 - dSz * 0.5, fy0 - dSz * 0.5, dSz, dSz);
      if (tw > 0.74) {
        const starSz = (7.2 + (tw - 0.74) * 18) * HM.unit;
        ctx.globalAlpha = (tw - 0.74) * 3.2;
        ctx.drawImage(i % 2 === 0 ? sp.sparkleGold4 : sp.sparkleIce4, fx0 - starSz * 0.5, fy0 - starSz * 0.5, starSz, starSz);
      }
    }
  } else if (isCkSand) {
    // USAGI v199 ULTRA (Phố Chợ Hoàng Hôn Ghibli · Đàn Chim Chiều 6-Frame · 2 Đèn Lồng Góc Hiên Đung Đưa 60fps · Hồ Mưa Chiều Phản Chiếu Thật · Mưa Lá Thu 3D — 0 gradient/shadowBlur trong rAF!)
    const UM = typeof getChiikawaSceneMetrics === "function"
      ? getChiikawaSceneMetrics(w, h)
      : {
          unit: scLand, spread: Math.min(w * 0.335, fy * 0.82),
          uSunX: cx, uSunY: fy * 0.41,
          uSignX: w * 0.18, uSignY: fy * 0.62, uRamenX: w * 0.22, uRamenY: fy * 0.80,
          uLanternLX: w * 0.27, uLanternLY: fy * 0.68, uLanternRX: w * 0.75, uLanternRY: fy * 0.66,
          uCookerX: w * 0.68, uCookerY: fy * 0.88, uChestX: w * 0.72, uChestY: fy * 0.78,
          uRockX: w * 0.78, uRockY: fy + fh * 0.56, uRockSc: scLand * 0.68,
          uPizzaX: w * 0.22, uPizzaY: fy + fh * 0.50, uDngSc: scLand * 0.68,
          uStaffTip1X: w * 0.88, uStaffTip1Y: fy * 0.66, uStaffTip2X: w * 0.84, uStaffTip2Y: fy * 0.88,
          uPuddleX: cx, uPuddleY: fy + fh * 0.43, uPuddleRx: 96 * scLand, uPuddleRy: fh * 0.44,
          uRouSc: scLand * 0.90, uFeastSc: scLand * 0.88,
        };
    const rSc = UM.uRockSc || (UM.unit * 0.68);
    const dSc = UM.uDngSc || (UM.unit * 0.68);
    const rouSc = UM.uRouSc || (UM.unit * 0.90);
    const feastSc = UM.uFeastSc || (UM.unit * 0.88);

    // 0. Đàn 5 con chim chiều 6-frame vỗ cánh bay lượn ngang bầu trời hoàng hôn qua mặt trời lặn!
    ctx.save();
    ctx.globalCompositeOperation = "source-over";
    [
      { seed: 0.12, yF: 0.25, spd: 11.2, sc: 0.64, flapHz: 1.85, a: 0.78 },
      { seed: 0.19, yF: 0.22, spd: 10.6, sc: 0.52, flapHz: 2.05, a: 0.68 },
      { seed: 0.56, yF: 0.29, spd: 8.8,  sc: 0.56, flapHz: 1.95, a: 0.70 },
      { seed: 0.64, yF: 0.26, spd: 8.4,  sc: 0.44, flapHz: 2.15, a: 0.58 },
      { seed: 0.84, yF: 0.31, spd: 7.2,  sc: 0.38, flapHz: 2.00, a: 0.52 },
    ].forEach((bd, idx) => {
      const spanB = w + 48;
      const bx = ((bd.seed * spanB + t * bd.spd) % spanB) - 24;
      const by = fy * bd.yF + Math.sin(t * 0.72 + idx * 2.0) * 4.8 * UM.unit;
      const fIdx = Math.floor((t * bd.flapHz + idx * 0.37) * 6) % 6;
      const bw = 24 * bd.sc * UM.unit;
      const bh = 17.2 * bd.sc * UM.unit;
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(Math.cos(t * 0.72 + idx * 2.0) * 0.08);
      ctx.globalAlpha = bd.a * Math.sin(Math.max(0, Math.min(1, (bx + 24) / spanB)) * Math.PI);
      ctx.drawImage(sp.sunsetBirdFrames[fIdx], -bw * 0.5, -bh * 0.5, bw, bh);
      ctx.restore();
    });
    ctx.restore();

    // 1. 3 Tia nắng hoàng hôn mật ong Volumetric thở & quét nhẹ từ Mặt trời lặn giữa hẻm (uSunX, uSunY)
    [-0.28, 0.02, 0.26].forEach((off, idx) => {
      const pRay = 0.44 + 0.56 * Math.sin(rayCycle + idx * 2.1);
      const tx = cx + UM.spread * off * 1.42 + Math.sin(rayCycle * 0.48 + idx) * 14;
      const ang = Math.atan2(fy - UM.uSunY, tx - UM.uSunX) - Math.PI * 0.5;
      const len = Math.hypot(tx - UM.uSunX, fy - UM.uSunY);
      const rw = (isWide ? 174 : 122) * (idx === 1 ? 1.04 : 0.84);
      ctx.save();
      ctx.translate(UM.uSunX, UM.uSunY);
      ctx.rotate(ang);
      ctx.globalAlpha = pRay * (idx === 1 ? 0.30 : 0.22);
      ctx.drawImage(sp.raySand, -rw * 0.5, 0, rw, len);
      ctx.restore();
    });

    // 2. Nhịp thở ấm hữu cơ: Bảng hiệu vàng 郎, 4 đèn dây lễ hội, 2 đèn lồng góc hiên đung đưa 60fps, Rương kho báu & Tảng Đá Nóng!
    const warmWave = 0.50 + 0.32 * Math.sin(t * 1.52) + 0.18 * Math.sin(t * 3.45 + 0.9);
    const sSz = (68 + warmWave * 16) * UM.unit;
    ctx.globalAlpha = 0.24 + warmWave * 0.18;
    ctx.drawImage(sp.glowWarm, UM.uSignX - sSz * 0.5, UM.uSignY - sSz * 0.5, sSz, sSz);

    // 4 đèn lồng dây lễ hội trên cao thở sáng lệch pha
    const strMidY = fy * 0.22;
    [0.12, 0.25, 0.75, 0.88].forEach((tf, idx) => {
      const lx0 = w * tf;
      const ly0 = (1 - tf) * (1 - tf) * (fy * 0.13) + 2 * (1 - tf) * tf * strMidY + tf * tf * (fy * 0.13) + 5 * UM.unit;
      const lp = 0.5 + 0.5 * Math.sin(t * 2.2 + idx * 1.7);
      const szL = (26 + lp * 10) * UM.unit;
      ctx.globalAlpha = 0.20 + lp * 0.18;
      ctx.drawImage(idx % 2 === 0 ? sp.glowWarm : sp.emberGlow, lx0 - szL * 0.5, ly0 - szL * 0.5, szL, szL);
    });

    // 2 Đèn lồng Chōchin góc hiên đung đưa theo gió chiều 60fps + hào quang ấm bám khớp!
    const swayL = Math.sin(t * 1.55) * 0.10 + Math.sin(t * 3.4) * 0.025;
    const swayR = Math.sin(t * 1.42 + 1.6) * 0.095 + Math.cos(t * 3.1) * 0.022;
    const lSz = (54 + pulse2 * 14) * UM.unit;
    ctx.globalAlpha = 0.28 + pulse2 * 0.18;
    ctx.drawImage(sp.emberGlow, (UM.uLanternLX - Math.sin(swayL) * 8) - lSz * 0.5, UM.uLanternLY - lSz * 0.5, lSz, lSz);
    ctx.globalAlpha = 0.26 + (1 - warmWave) * 0.18;
    ctx.drawImage(sp.glowWarm, (UM.uLanternRX - Math.sin(swayR) * 8) - lSz * 0.5, UM.uLanternRY - lSz * 0.5, lSz, lSz);

    ctx.save();
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 0.96;
    const chLSc = 0.74 * rouSc;
    ctx.save();
    ctx.translate(UM.uLanternLX, UM.uLanternLY - 6 * rouSc);
    ctx.rotate(swayL);
    ctx.drawImage(sp.chochinL, -18 * chLSc, -10 * chLSc, 36 * chLSc, 44 * chLSc);
    ctx.restore();

    const chRSc = 0.70 * feastSc;
    ctx.save();
    ctx.translate(UM.uLanternRX, UM.uLanternRY - 5 * feastSc);
    ctx.rotate(swayR);
    ctx.drawImage(sp.chochinR, -18 * chRSc, -10 * chRSc, 36 * chRSc, 44 * chRSc);
    ctx.restore();
    ctx.restore();

    const chSz = (36 + pulse * 12) * UM.unit;
    ctx.globalAlpha = 0.28 + pulse * 0.22;
    ctx.drawImage(sp.glowWarm, UM.uChestX - chSz * 0.5, UM.uChestY - chSz * 0.5, chSz, chSz);
    const chGlint = Math.pow(Math.max(0, Math.sin(t * 2.2 + 0.6)), 5);
    if (chGlint > 0.08) {
      const cgSz = (11 + chGlint * 8) * UM.unit;
      ctx.globalAlpha = chGlint * 0.94;
      ctx.drawImage(sp.sparkleGold4, UM.uChestX - cgSz * 0.5, (UM.uChestY - 4 * UM.unit) - cgSz * 0.5, cgSz, cgSz);
    }

    const rockFlk = 0.5 + 0.35 * Math.sin(t * 3.8) + 0.15 * Math.sin(t * 9.2);
    const rSz = (48 + rockFlk * 14) * rSc;
    ctx.globalAlpha = 0.30 + rockFlk * 0.22;
    ctx.drawImage(sp.emberGlow, UM.uRockX - rSz * 0.5, UM.uRockY - rSz * 0.5, rSz, rSz);

    // 3. Tia lửa nổ lách tách ở 2 đầu trắng của Cây Gậy Usagi (Tập 55!)
    const spk1 = Math.pow(Math.max(0, Math.sin(t * 3.4)), 4);
    const spk2 = Math.pow(Math.max(0, Math.sin(t * 3.4 + 2.4)), 4);
    if (spk1 > 0.08) {
      const sz1 = (16 + spk1 * 16) * UM.unit;
      ctx.globalAlpha = spk1 * 0.84;
      ctx.drawImage(sp.emberGlow, UM.uStaffTip1X - sz1 * 0.5, UM.uStaffTip1Y - sz1 * 0.5, sz1, sz1);
      ctx.drawImage(sp.sparkleGold4, UM.uStaffTip1X - sz1 * 0.42, UM.uStaffTip1Y - sz1 * 0.42, sz1 * 0.84, sz1 * 0.84);
    }
    if (spk2 > 0.08) {
      const sz2 = (13 + spk2 * 13) * UM.unit;
      ctx.globalAlpha = spk2 * 0.70;
      ctx.drawImage(sp.emberGlow, UM.uStaffTip2X - sz2 * 0.5, UM.uStaffTip2Y - sz2 * 0.5, sz2, sz2);
    }

    // 4. Hơi nóng bay đồng bộ windDir = +1 từ Bát Mì Rou, Nồi cơm điện EEEE, Bánh bao Pizza & Tảng Đá Nóng!
    ctx.save();
    ctx.globalCompositeOperation = "source-over";
    for (let i = 0; i < 3; i++) {
      const pr1 = ((t * 0.24) + i / 3) % 1;
      const rx0 = UM.uRamenX + (i - 1) * 5.0 * UM.unit + pr1 * 10 * UM.unit + Math.sin(t * 1.8 + i * 2.0) * 2.4;
      const ry0 = (UM.uRamenY - 22 * UM.unit) - pr1 * 26 * UM.unit;
      const szR = (10 + pr1 * 16) * UM.unit;
      ctx.globalAlpha = Math.sin(pr1 * Math.PI) * 0.42;
      ctx.drawImage(sp.smokePuff, rx0 - szR * 0.5, ry0 - szR * 0.5, szR, szR);
    }
    for (let i = 0; i < 2; i++) {
      const pr2 = ((t * 0.22) + i * 0.5) % 1;
      const cx0 = UM.uCookerX + (i - 0.5) * 5.5 * UM.unit + pr2 * 8 * UM.unit + Math.cos(t * 1.6 + i) * 2.2;
      const cy0 = (UM.uCookerY - 11 * UM.unit) - pr2 * 22 * UM.unit;
      const szC = (9 + pr2 * 14) * UM.unit;
      ctx.globalAlpha = Math.sin(pr2 * Math.PI) * 0.36;
      ctx.drawImage(sp.smokePuff, cx0 - szC * 0.5, cy0 - szC * 0.5, szC, szC);
    }
    const pr3 = (t * 0.30) % 1;
    const szK = (9 + pr3 * 12) * rSc;
    ctx.globalAlpha = Math.sin(pr3 * Math.PI) * 0.32;
    ctx.drawImage(sp.smokePuff, (UM.uRockX + pr3 * 7 * UM.unit) - szK * 0.5, (UM.uRockY - 11 * rSc - pr3 * 15 * UM.unit) - szK * 0.5, szK, szK);

    const pr4 = ((t * 0.26) + 0.4) % 1;
    const szPz = (8 + pr4 * 11) * dSc;
    ctx.globalAlpha = Math.sin(pr4 * Math.PI) * 0.30;
    ctx.drawImage(sp.smokePuff, (UM.uPizzaX + pr4 * 6 * UM.unit) - szPz * 0.5, (UM.uPizzaY - 7 * dSc - pr4 * 13 * UM.unit) - szPz * 0.5, szPz, szPz);
    ctx.restore();

    // 5. HỒ NƯỚC MƯA CHIỀU SỐNG ĐỘNG: 3 vòng gợn sóng đồng tâm mở rộng chậm + 12 vệt sóng vàng-san hô + 4 sao kim cương lóe trên mặt nước!
    for (let r = 0; r < 3; r++) {
      const rp = ((t * 0.26) + r * 0.333) % 1;
      const rCx = UM.uPuddleX + (r === 0 ? -0.32 : r === 1 ? 0.14 : 0.44) * UM.uPuddleRx;
      const rCy = UM.uPuddleY + (r === 0 ? 0.16 : r === 1 ? -0.18 : 0.20) * UM.uPuddleRy;
      const rRx = (4.0 + rp * 19.0) * UM.unit;
      const rRy = (1.6 + rp * 7.0) * UM.unit;
      ctx.globalAlpha = Math.sin(rp * Math.PI) * (1 - rp * 0.35) * 0.54;
      ctx.strokeStyle = "#FFF7D2";
      ctx.lineWidth = 0.85 * UM.unit;
      ctx.beginPath(); ctx.ellipse(rCx, rCy, rRx, rRy, 0, 0, Math.PI * 2); ctx.stroke();
    }
    for (let i = 0; i < 12; i++) {
      const tw = Math.max(0, Math.sin(t * (1.85 + (i % 4) * 0.48) + i * 1.66));
      if (tw < 0.22) continue;
      const frac = (i + 0.35) / 12;
      const gx = UM.uPuddleX + Math.sin(i * 2.60 + t * 0.58) * UM.uPuddleRx * 0.66;
      const gy = (UM.uPuddleY - UM.uPuddleRy * 0.66) + frac * (UM.uPuddleRy * 1.38);
      const halfL = (4.5 + frac * 6.8) * UM.unit;
      ctx.globalAlpha = tw * 0.84;
      ctx.strokeStyle = i % 3 === 0 ? "#FFFCE0" : i % 3 === 1 ? "#FFE292" : "#FFBC88";
      ctx.lineWidth = (0.90 + frac * 0.42) * UM.unit;
      ctx.beginPath(); ctx.moveTo(gx - halfL, gy); ctx.lineTo(gx + halfL, gy); ctx.stroke();
    }
    for (let s = 0; s < 4; s++) {
      const spTw = Math.pow(Math.max(0, Math.sin(t * (1.55 + s * 0.39) + s * 1.85)), 4);
      if (spTw < 0.08) continue;
      const sx = UM.uPuddleX + (s - 1.5) * UM.uPuddleRx * 0.36 + Math.sin(t * 0.72 + s) * 4;
      const sy = UM.uPuddleY + Math.cos(s * 2.1) * UM.uPuddleRy * 0.42;
      const sSz = (9.5 + spTw * 9.5) * UM.unit;
      ctx.globalAlpha = spTw * 0.92;
      ctx.drawImage(s % 2 === 0 ? sp.sparkleGold4 : sp.sparkleCoral4, sx - sSz * 0.5, sy - sSz * 0.5, sSz, sSz);
    }

    // 6. HIỆU ỨNG LẤP LÁNH RÁNG CHIỀU: 14 ngôi sao 4 cánh (vàng mật ong & san hô ấm) + 2 đốm sáng hoàng hôn lượn số 8!
    for (let i = 0; i < 14; i++) {
      const mPr = ((t * (0.034 + (i % 4) * 0.010)) + i * 0.079) % 1;
      const laneX = ((i * 0.141 + 0.06) % 0.88) * w + Math.sin(t * 0.95 + i * 1.7) * 14 * UM.unit;
      const laneY = fy * (0.16 + ((i * 0.19) % 0.76)) - mPr * 24 * UM.unit + Math.cos(t * 1.1 + i) * 6;
      const tw = Math.pow(0.5 + 0.5 * Math.sin(t * (2.0 + (i % 4) * 0.55) + i * 2.3), 3);
      if (tw < 0.08) continue;
      const sSz = (7.5 + (i % 3) * 3.4 + tw * 7.2) * UM.unit;
      ctx.globalAlpha = Math.sin(mPr * Math.PI) * (0.34 + tw * 0.64);
      ctx.drawImage(i % 3 === 1 ? sp.sparkleCoral4 : sp.sparkleGold4, laneX - sSz * 0.5, laneY - sSz * 0.5, sSz, sSz);
    }
    [
      { cx0: UM.uPuddleX + UM.uPuddleRx * 0.22, cy0: fy * 0.90, rx: 32 * UM.unit, ry: 12 * UM.unit, spd: 0.68, ph: 0.5 },
      { cx0: cx - UM.spread * 0.20,             cy0: fy * 0.78, rx: 28 * UM.unit, ry: 11 * UM.unit, spd: 0.56, ph: 3.2 },
    ].forEach((fm, idx) => {
      const ang = t * fm.spd + fm.ph;
      const fx0 = fm.cx0 + Math.sin(ang) * fm.rx;
      const fy0 = fm.cy0 + Math.sin(ang * 2) * fm.ry * 0.55;
      const tw = 0.55 + 0.45 * Math.sin(t * 4.2 + fm.ph);
      const fSz = (12 + tw * 6) * UM.unit;
      ctx.globalAlpha = 0.45 + tw * 0.48;
      ctx.drawImage(idx === 0 ? sp.sparkleGold4 : sp.sparkleCoral4, fx0 - fSz * 0.5, fy0 - fSz * 0.5, fSz, fSz);
    });

    // 7. MƯA LÁ THU VÀNG-ĐỎ ĐA TẦNG 3D (16 chiếc lá ngân hạnh & lá phong lật 3D bay chéo theo gió chiều windDir = +1!)
    ctx.save();
    ctx.globalCompositeOperation = "source-over";
    for (let i = 0; i < 16; i++) {
      const isFar = i < 6;
      const spd = isFar ? (0.032 + (i % 3) * 0.008) : (0.048 + (i % 4) * 0.012);
      const prog = ((t * spd) + i * 0.067) % 1;
      const startX = isFar ? w * (0.04 + i * 0.16) : w * (0.01 + ((i - 6) * 0.095));
      const driftX = isFar ? w * 0.34 : w * 0.48;
      const px0 = ((startX + prog * driftX + Math.sin(t * (1.2 + (i % 3) * 0.35) + i * 1.9) * (isFar ? 10 : 18)) % (w + 28)) - 14;
      const py0 = (isFar ? 12 : 18) + prog * (h - 24) + Math.cos(t * 1.7 + i) * (isFar ? 4 : 7);
      const pSz = (isFar ? (5.8 + (i % 2) * 1.6) : (8.4 + (i % 3) * 2.4)) * UM.unit;
      const flipY = 0.34 + 0.66 * Math.abs(Math.cos(t * (1.7 + (i % 3) * 0.6) + i * 1.4));
      ctx.save();
      ctx.translate(px0, py0);
      ctx.rotate(t * (0.85 + (i % 3) * 0.38) + i * 1.3);
      ctx.scale(1, flipY);
      ctx.globalAlpha = Math.sin(prog * Math.PI) * (isFar ? 0.62 : 0.88);
      ctx.drawImage(i % 2 === 0 ? sp.leafGold : sp.leafCrimson, -pSz * 0.5, -pSz * 0.5, pSz, pSz);
      ctx.restore();
    }
    ctx.restore();
  } else if (isCkIce) {
    // MOMONGA v200 ULTRA — ĐỢT 2 (Chim Rừng Sương Sớm 6-Frame · Đèn Lồng 古 Sạp Kani-chan Đung Đưa · Chuông Gió Furin Con Lắc Kép · Cá Suối Bơi & Mưa Hoa Đào 3D Đồng Bộ windDir = +1 — 0 gradient/shadowBlur trong rAF!)
    const MM = typeof getChiikawaSceneMetrics === "function"
      ? getChiikawaSceneMetrics(w, h)
      : {
          unit: scLand, spread: Math.min(w * 0.335, fy * 0.82),
          mSunX: cx - w * 0.18, mSunY: fy * 0.17,
          mGlassX: w * 0.72, mGlassY: fy * 0.92,
          mShopSc: scLand * 0.88,
          mLanternX: w * 0.24, mLanternY: fy * 0.78,
          mCurryX: w * 0.22, mCurryY: fy * 0.88,
          mLoupeX: w * 0.14, mLoupeY: fy * 0.89,
          mCreamX: w * 0.80, mCreamY: fy - 1, mCreamSc: scLand * 0.90,
          mShroomX: w * 0.90, mShroomY: fy + 1,
          mDekaX: cx + w * 0.16, mDekaY: fy * 0.635,
          mChimeX: w * 0.84, mChimeY: 46 * scLand,
          mMirrorX: cx + w * 0.02, mMirrorY: fy + fh * 0.43, mMirrorRx: 102 * scLand, mMirrorRy: fh * 0.44,
        };
    const mShopSc = MM.mShopSc || (MM.unit * 0.88);
    const mCreamSc = MM.mCreamSc || (MM.unit * 0.90);

    // 0. Đàn 5 con chim trắng-oải hương rừng sương sớm (6-frame vỗ cánh) bay lượn êm ngang bầu trời bình minh (windDir = +1!)
    ctx.save();
    ctx.globalCompositeOperation = "source-over";
    [
      { seed: 0.10, yF: 0.24, spd: 10.4, sc: 0.62, flapHz: 1.80, a: 0.82 },
      { seed: 0.18, yF: 0.21, spd: 9.8,  sc: 0.50, flapHz: 2.00, a: 0.72 },
      { seed: 0.52, yF: 0.27, spd: 8.4,  sc: 0.54, flapHz: 1.92, a: 0.74 },
      { seed: 0.60, yF: 0.24, spd: 7.9,  sc: 0.42, flapHz: 2.12, a: 0.62 },
      { seed: 0.82, yF: 0.29, spd: 6.8,  sc: 0.36, flapHz: 1.98, a: 0.54 },
    ].forEach((bd, idx) => {
      const spanB = w + 48;
      const bx = ((bd.seed * spanB + t * bd.spd) % spanB) - 24;
      const by = fy * bd.yF + Math.sin(t * 0.68 + idx * 2.1) * 4.5 * MM.unit;
      const fIdx = Math.floor((t * bd.flapHz + idx * 0.37) * 6) % 6;
      const bw = 24 * bd.sc * MM.unit;
      const bh = 17.2 * bd.sc * MM.unit;
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(Math.cos(t * 0.68 + idx * 2.1) * 0.07);
      ctx.globalAlpha = bd.a * Math.sin(Math.max(0, Math.min(1, (bx + 24) / spanB)) * Math.PI);
      ctx.drawImage(sp.iceBirdFrames[fIdx], -bw * 0.5, -bh * 0.5, bw, bh);
      ctx.restore();
    });
    ctx.restore();

    // 1. 3 Luồng tia nắng sớm xuyên kẽ tán rừng xoay chậm từ (mSunX, mSunY)
    [-0.12, 0.12, 0.34].forEach((off, idx) => {
      const pRay = 0.44 + 0.56 * Math.sin(rayCycle + idx * 2.1);
      const tx = cx + MM.spread * off * 1.40 + Math.sin(rayCycle * 0.48 + idx) * 14;
      const ang = Math.atan2(fy - MM.mSunY, tx - MM.mSunX) - Math.PI * 0.5;
      const len = Math.hypot(tx - MM.mSunX, fy - MM.mSunY);
      const rw = (isWide ? 174 : 118) * (idx === 1 ? 1.04 : 0.82);
      ctx.save();
      ctx.translate(MM.mSunX, MM.mSunY);
      ctx.rotate(ang);
      ctx.globalAlpha = pRay * (idx === 1 ? 0.30 : 0.21);
      ctx.drawImage(idx === 1 ? sp.rayLight : sp.rayIce, -rw * 0.5, 0, rw, len);
      ctx.restore();
    });

    // 2. Nhịp thở hữu cơ & Đèn lồng hồng "古" sạp Kani-chan đung đưa 60fps + Chuông gió Furin con lắc kép!
    const swayKani = 0.035 + Math.sin(t * 1.48) * 0.095 + Math.sin(t * 3.15) * 0.022;
    const lnSz = (52 + pulse * 14) * MM.unit;
    ctx.globalAlpha = 0.28 + pulse * 0.18;
    ctx.drawImage(sp.glowPink, (MM.mLanternX - Math.sin(swayKani) * 7 * mShopSc) - lnSz * 0.5, MM.mLanternY - lnSz * 0.5, lnSz, lnSz);

    const shSz = (54 + pulse2 * 14) * MM.unit;
    ctx.globalAlpha = 0.30 + pulse2 * 0.18;
    ctx.drawImage(sp.glowMint, MM.mShroomX - shSz * 0.5, (MM.mShroomY - 6 * MM.unit) - shSz * 0.5, shSz, shSz);

    // Con lắc kép Chuông gió thủy tinh Furin (chuông xoay theo gió sớm + thẻ giấy tanzaku trễ pha tự nhiên!)
    const chimeBellAng = -0.04 + Math.sin(t * 1.72 + 0.4) * 0.11 + Math.sin(t * 3.85) * 0.032;
    const chimePaperAng = -0.09 + Math.sin(t * 1.72 - 0.55) * 0.22 + Math.sin(t * 4.40) * 0.065;
    const chSz = (38 + (1 - pulse) * 10) * MM.unit;
    ctx.globalAlpha = 0.24 + (1 - pulse) * 0.16;
    ctx.drawImage(sp.glowCool, MM.mChimeX - chSz * 0.5, (MM.mChimeY + 3 * MM.unit) - chSz * 0.5, chSz, chSz);

    // Vẽ Đèn lồng hồng Kani-chan & Chuông gió thủy tinh Furin trên nền source-over sắc nét!
    ctx.save();
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 0.96;
    // (a) Đèn lồng hồng "古" gắn đúng móc (mLanternX, mLanternY - 5 * mShopSc)
    const klSc = 0.68 * mShopSc;
    ctx.save();
    ctx.translate(MM.mLanternX, MM.mLanternY - 5 * mShopSc);
    ctx.rotate(swayKani);
    ctx.drawImage(sp.kaniLantern, -18 * klSc, -10 * klSc, 36 * klSc, 46 * klSc);
    ctx.restore();

    // (b) Chuông gió thủy tinh Furin + Thẻ giấy Tanzaku gắn đúng móc nhánh đào (mChimeX, mChimeY - 7.5 * unit)
    const chSc = MM.unit * 0.96;
    ctx.save();
    ctx.translate(MM.mChimeX, MM.mChimeY - 7.5 * chSc);
    ctx.rotate(chimeBellAng);
    ctx.drawImage(sp.furinBell, -16 * chSc, -6 * chSc, 32 * chSc, 32 * chSc);
    // Thẻ giấy tanzaku gắn đáy chuông xoay trễ pha (true coupled pendulum!)
    ctx.translate(0, 14.2 * chSc);
    ctx.rotate(chimePaperAng - chimeBellAng * 0.45);
    ctx.drawImage(sp.furinTanzaku, -10 * chSc, -4 * chSc, 20 * chSc, 34 * chSc);
    ctx.restore();
    ctx.restore();

    // Lóe sáng tinh khiết trên chuông thủy tinh Furin mỗi khi làn gió đẩy chuông nghiêng qua đỉnh
    const chimeGlint = Math.pow(Math.max(0, Math.sin(t * 1.72 + 0.4)), 6);
    if (chimeGlint > 0.10) {
      const cgSz = (9 + chimeGlint * 7) * MM.unit;
      ctx.globalAlpha = chimeGlint * 0.88;
      ctx.drawImage(sp.sparkleIce4, (MM.mChimeX - 3 * MM.unit) - cgSz * 0.5, (MM.mChimeY + 1 * MM.unit) - cgSz * 0.5, cgSz, cgSz);
    }

    // Ánh mắt mơ hồ của Dekatsuyo khẽ ánh lên chu kỳ chậm trong sương rừng sâu bên phải
    const dekaPulse = Math.pow(Math.max(0, Math.sin(t * 0.58)), 4);
    if (dekaPulse > 0.08) {
      const dkSz = 26 * MM.unit;
      ctx.globalAlpha = dekaPulse * 0.24;
      ctx.drawImage(sp.glowWarm, MM.mDekaX - dkSz * 0.5, (MM.mDekaY - 9 * MM.unit) - dkSz * 0.5, dkSz, dkSz);
    }

    // 3. Hơi nóng bay đồng bộ theo gió sớm (windDir = +1) từ Đĩa cơm chiên cà ri nấm Kani-chan (Tập 337)
    ctx.save();
    ctx.globalCompositeOperation = "source-over";
    for (let i = 0; i < 3; i++) {
      const pr = ((t * 0.24) + i / 3) % 1;
      const hx0 = MM.mCurryX + (i - 1) * 3.8 * MM.unit + pr * 8.5 * MM.unit + Math.sin(t * 1.7 + i * 2.2) * 2.0;
      const hy0 = (MM.mCurryY - 4 * MM.unit) - pr * 21 * MM.unit;
      const hSz = (8.5 + pr * 13) * MM.unit;
      ctx.globalAlpha = Math.sin(pr * Math.PI) * 0.36;
      ctx.drawImage(sp.smokePuff, hx0 - hSz * 0.5, hy0 - hSz * 0.5, hSz, hSz);
    }
    ctx.restore();

    // 4. Sao kim cương lóe định kỳ trên Gương soi viền bạc, Kính Lúp Kani-chan & Kẹo bi bạc Arasan trên chóp kem tươi!
    const glMir = Math.pow(Math.max(0, Math.sin(t * 1.85)), 5);
    if (glMir > 0.08) {
      const gsz = (11 + glMir * 8) * MM.unit;
      ctx.globalAlpha = glMir * 0.94;
      ctx.drawImage(sp.sparkleIce4, MM.mGlassX - gsz * 0.5, MM.mGlassY - gsz * 0.5, gsz, gsz);
    }
    const gl1 = Math.pow(Math.max(0, Math.sin(t * 2.1 + 1.2)), 5);
    if (gl1 > 0.08) {
      const gsz = (10 + gl1 * 7) * MM.unit;
      ctx.globalAlpha = gl1 * 0.90;
      ctx.drawImage(sp.sparkleIce4, MM.mLoupeX - gsz * 0.5, MM.mLoupeY - gsz * 0.5, gsz, gsz);
    }
    const gl2 = Math.pow(Math.max(0, Math.sin(t * 2.1 + 2.6)), 5);
    if (gl2 > 0.08) {
      const ax0 = MM.mCreamX - 2 * mCreamSc;
      const ay0 = MM.mCreamY - 44 * mCreamSc;
      const gsz = (11 + gl2 * 8) * MM.unit;
      ctx.globalAlpha = gl2 * 0.94;
      ctx.drawImage(sp.sparklePink4, ax0 - gsz * 0.5, ay0 - gsz * 0.5, gsz, gsz);
    }

    // 5. HỒ SUỐI BÌA RỪNG SỐNG ĐỘNG: 2 chú cá suối bạc-bạc hà bơi lượn dưới làn nước + 3 vòng gợn sóng đồng tâm + 12 vệt sóng + 4 sao kim cương!
    ctx.save();
    ctx.globalCompositeOperation = "source-over";
    ctx.beginPath();
    ctx.ellipse(MM.mMirrorX, MM.mMirrorY, MM.mMirrorRx * 0.88, MM.mMirrorRy * 0.86, 0, 0, Math.PI * 2);
    ctx.clip();
    [
      { spd: 0.42, ph: 0.4, rxF: 0.52, ryF: 0.34, sc: 0.72, yOff: 0.14 },
      { spd: 0.34, ph: 3.6, rxF: 0.44, ryF: 0.30, sc: 0.56, yOff: -0.16 },
    ].forEach((fsh) => {
      const ang = t * fsh.spd + fsh.ph;
      const fx0 = MM.mMirrorX + Math.sin(ang) * MM.mMirrorRx * fsh.rxF;
      const fy0 = MM.mMirrorY + MM.mMirrorRy * fsh.yOff + Math.sin(ang * 2) * MM.mMirrorRy * fsh.ryF;
      const vx = Math.cos(ang) * MM.mMirrorRx * fsh.rxF;
      const vy = 2 * Math.cos(ang * 2) * MM.mMirrorRy * fsh.ryF;
      const headAng = Math.atan2(vy, vx) + Math.sin(t * 7.5 + fsh.ph) * 0.08;
      const fw = 18 * fsh.sc * MM.unit;
      const fh0 = 9 * fsh.sc * MM.unit;
      ctx.save();
      ctx.translate(fx0, fy0);
      ctx.rotate(headAng);
      ctx.globalAlpha = 0.58;
      ctx.drawImage(sp.streamFish, -fw * 0.5, -fh0 * 0.5, fw, fh0);
      ctx.restore();
    });
    ctx.restore();

    for (let r = 0; r < 3; r++) {
      const rp = ((t * 0.27) + r * 0.333) % 1;
      const rCx = MM.mMirrorX + (r === 0 ? -0.30 : r === 1 ? 0.14 : 0.42) * MM.mMirrorRx;
      const rCy = MM.mMirrorY + (r === 0 ? 0.15 : r === 1 ? -0.18 : 0.22) * MM.mMirrorRy;
      const rRx = (4.0 + rp * 18.5) * MM.unit;
      const rRy = (1.6 + rp * 6.8) * MM.unit;
      ctx.globalAlpha = Math.sin(rp * Math.PI) * (1 - rp * 0.35) * 0.56;
      ctx.strokeStyle = "#F6FCFF";
      ctx.lineWidth = 0.85 * MM.unit;
      ctx.beginPath(); ctx.ellipse(rCx, rCy, rRx, rRy, 0, 0, Math.PI * 2); ctx.stroke();
    }
    for (let i = 0; i < 12; i++) {
      const tw = Math.max(0, Math.sin(t * (1.85 + (i % 4) * 0.48) + i * 1.66));
      if (tw < 0.22) continue;
      const frac = (i + 0.35) / 12;
      const gx = MM.mMirrorX + Math.sin(i * 2.60 + t * 0.58) * MM.mMirrorRx * 0.66;
      const gy = (MM.mMirrorY - MM.mMirrorRy * 0.66) + frac * (MM.mMirrorRy * 1.38);
      const halfL = (4.5 + frac * 6.6) * MM.unit;
      ctx.globalAlpha = tw * 0.84;
      ctx.strokeStyle = i % 3 === 0 ? "#FFFFFF" : i % 3 === 1 ? "#FFE0EE" : "#D6F4FF";
      ctx.lineWidth = (0.90 + frac * 0.42) * MM.unit;
      ctx.beginPath(); ctx.moveTo(gx - halfL, gy); ctx.lineTo(gx + halfL, gy); ctx.stroke();
    }
    for (let s = 0; s < 4; s++) {
      const spTw = Math.pow(Math.max(0, Math.sin(t * (1.58 + s * 0.37) + s * 1.9)), 4);
      if (spTw < 0.08) continue;
      const sx = MM.mMirrorX + (s - 1.5) * MM.mMirrorRx * 0.36 + Math.sin(t * 0.7 + s) * 4;
      const sy = MM.mMirrorY + Math.cos(s * 2.1) * MM.mMirrorRy * 0.42;
      const sSz = (9.5 + spTw * 9.5) * MM.unit;
      ctx.globalAlpha = spTw * 0.92;
      ctx.drawImage(s % 2 === 0 ? sp.sparkleIce4 : sp.sparklePink4, sx - sSz * 0.5, sy - sSz * 0.5, sSz, sSz);
    }

    // 6. HIỆU ỨNG LẤP LÁNH BĂNG-ĐÀO: 14 ngôi sao kim cương 4 cánh (xanh băng & hồng đào) nhấp nháy trong sương rừng & tia nắng!
    for (let i = 0; i < 14; i++) {
      const mPr = ((t * (0.032 + (i % 4) * 0.010)) + i * 0.077) % 1;
      const laneX = ((i * 0.139 + 0.06) % 0.88) * w + Math.sin(t * 0.92 + i * 1.7) * 14 * MM.unit;
      const laneY = fy * (0.14 + ((i * 0.19) % 0.78)) - mPr * 22 * MM.unit + Math.cos(t * 1.1 + i) * 6;
      const tw = Math.pow(0.5 + 0.5 * Math.sin(t * (2.1 + (i % 4) * 0.55) + i * 2.3), 3);
      if (tw < 0.08) continue;
      const sSz = (7.5 + (i % 3) * 3.4 + tw * 7.2) * MM.unit;
      ctx.globalAlpha = Math.sin(mPr * Math.PI) * (0.34 + tw * 0.64);
      ctx.drawImage(i % 2 === 0 ? sp.sparkleIce4 : sp.sparklePink4, laneX - sSz * 0.5, laneY - sSz * 0.5, sSz, sSz);
    }

    // 7. MƯA HOA ĐÀO RỪNG ĐA TẦNG 3D ĐỒNG BỘ GIÓ SỚM windDir = +1 (16 cánh hoa lật 3D + 4 bông hoa 5 cánh + 5 hạt bồ công anh + 2 bướm rừng!)
    ctx.save();
    ctx.globalCompositeOperation = "source-over";
    // 7A. 5 hạt bông bồ công anh / tơ sương trắng lững lờ qua khe rừng theo windDir = +1
    for (let i = 0; i < 5; i++) {
      const dPr = ((t * (0.028 + (i % 3) * 0.008)) + i * 0.21) % 1;
      const dx0 = ((w * (0.04 + i * 0.19) + dPr * w * 0.52) % (w + 28)) - 14;
      const dy0 = fy * (0.34 + (i % 3) * 0.18) + Math.sin(t * 1.25 + i * 2.3) * 14 * MM.unit;
      const dSz = (10.2 + (i % 2) * 3.0) * MM.unit;
      ctx.save();
      ctx.translate(dx0, dy0);
      ctx.rotate(Math.sin(t * 1.2 + i) * 0.28 + 0.20);
      ctx.globalAlpha = Math.sin(dPr * Math.PI) * 0.78;
      ctx.drawImage(sp.dandelionFluff, -dSz * 0.5, -dSz * 0.5, dSz, dSz);
      ctx.restore();
    }
    // 7B. 16 cánh hoa đào rừng 2 tầng chiều sâu lật 3D bay chéo theo đúng gió sớm windDir = +1!
    for (let i = 0; i < 16; i++) {
      const isFar = i < 6;
      const spd = isFar ? (0.032 + (i % 3) * 0.008) : (0.048 + (i % 4) * 0.012);
      const prog = ((t * spd) + i * 0.067) % 1;
      const startX = isFar ? w * (0.04 + i * 0.15) : w * (0.02 + ((i - 6) * 0.095));
      const driftX = isFar ? w * 0.34 : w * 0.46;
      const rawX = startX + prog * driftX + Math.sin(t * (1.2 + (i % 3) * 0.35) + i * 1.9) * (isFar ? 10 : 18);
      const px0 = ((rawX % (w + 28)) + (w + 28)) % (w + 28) - 14;
      const py0 = (isFar ? 10 : 16) + prog * (h - 24) + Math.cos(t * 1.7 + i) * (isFar ? 4 : 7);
      const pSz = (isFar ? (5.4 + (i % 2) * 1.6) : (7.8 + (i % 3) * 2.4)) * MM.unit;
      const flipY = 0.36 + 0.64 * Math.abs(Math.cos(t * (1.8 + (i % 3) * 0.6) + i * 1.5));
      ctx.save();
      ctx.translate(px0, py0);
      ctx.rotate(t * (0.85 + (i % 3) * 0.38) + i * 1.3);
      ctx.scale(1, flipY);
      ctx.globalAlpha = Math.sin(prog * Math.PI) * (isFar ? 0.62 : 0.88);
      ctx.drawImage(i % 2 === 0 ? sp.petalPink : sp.petalSoft, -pSz * 0.5, -pSz * 0.5, pSz, pSz);
      ctx.restore();
    }
    // 7C. 4 bông hoa đào 5 cánh nguyên bông xoay êm ái theo windDir = +1
    for (let i = 0; i < 4; i++) {
      const prog = ((t * (0.036 + i * 0.007)) + i * 0.26) % 1;
      const rawX = w * (0.06 + i * 0.22) + prog * w * 0.42 + Math.sin(t * 1.15 + i * 2.3) * 16;
      const bx0 = ((rawX % (w + 32)) + (w + 32)) % (w + 32) - 16;
      const by0 = 18 + prog * (fy - 10) + Math.cos(t * 1.4 + i) * 6;
      const bSz = (12.0 + (i % 2) * 3.2) * MM.unit;
      ctx.save();
      ctx.translate(bx0, by0);
      ctx.rotate(t * (0.65 + (i % 2) * 0.35) + i * 1.8);
      ctx.globalAlpha = Math.sin(prog * Math.PI) * 0.88;
      ctx.drawImage(sp.blossom5, -bSz * 0.5, -bSz * 0.5, bSz, bSz);
      ctx.restore();
    }
    // 7D. 2 chú bướm rừng (xanh băng & hồng đào pastel) vỗ cánh 60fps lượn số 8 trên mặt hồ suối!
    [
      { cx0: MM.mMirrorX - MM.mMirrorRx * 0.18, cy0: fy * 0.89, rx: 32 * MM.unit, ry: 12 * MM.unit, spd: 0.70, ph: 0.6, col: "#D4F2FF", edge: "#7BBEE8" },
      { cx0: cx + MM.spread * 0.20,             cy0: fy * 0.79, rx: 28 * MM.unit, ry: 11 * MM.unit, spd: 0.58, ph: 3.4, col: "#FFD8EA", edge: "#E48AB6" },
    ].forEach((bf) => {
      const ang = t * bf.spd + bf.ph;
      const bx = bf.cx0 + Math.sin(ang) * bf.rx;
      const by = bf.cy0 + Math.sin(ang * 2) * bf.ry * 0.55;
      const dir = Math.cos(ang) >= 0 ? 1 : -1;
      const flap = 0.28 + 0.72 * Math.abs(Math.sin(t * 12.2 + bf.ph));
      ctx.save();
      ctx.translate(bx, by);
      ctx.scale(dir * MM.unit, MM.unit);
      ctx.globalAlpha = 0.88;
      ctx.fillStyle = bf.col;
      ctx.strokeStyle = bf.edge;
      ctx.lineWidth = 0.65;
      ctx.beginPath(); ctx.ellipse(-1.4, -2.0 * flap, 3.2, 2.3 * flap, -0.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(1.4, -1.6 * flap, 2.5, 1.8 * flap, 0.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#5B4862";
      ctx.beginPath(); ctx.ellipse(0, 0.2, 0.6, 1.8, 0.25, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });
    ctx.restore();
  } else {
    // CHIIKAWA v201 ULTRA — ĐỢT 3 (Đàn Chim Đồng Quê 6-Frame · Máy Gắp UFO Canon Tập 77 · Cối Xay Gió Xoay · Cá Koi Vàng Hồ Sương · Mưa Hoa Anh Đào 3D & Bướm Đồng Cỏ 60fps — 0 gradient/shadowBlur trong rAF!)
    const CM = typeof getChiikawaSceneMetrics === "function"
      ? getChiikawaSceneMetrics(w, h)
      : {
          unit: scLand, sunX: cx + w * 0.22, sunY: fy * 0.165, spread: Math.min(w * 0.335, fy * 0.82),
          windmillX: cx + w * 0.02, windmillY: fy * 0.555, windmillSc: scLand * 0.64,
          winX: w * 0.78, winY: fy * 0.70, chimneyX: w * 0.85, chimneyY: fy * 0.60,
          hotcakeX: w * 0.38, hotcakeY: fy * 0.935, hotcakeSc: scLand * 0.64,
          picnicX: w * 0.22, picnicY: fy + fh * 0.58, picnicSc: scLand * 0.65,
          puddleX: cx, puddleY: fy + fh * 0.43, puddleRx: 92 * scLand, puddleRy: fh * 0.44,
          pierrotX: w * 0.80, pierrotY: fy + fh * 0.60, pierrotSc: scLand * 0.66,
        };
    const pSc = CM.picnicSc || (CM.unit * 0.65);
    const prSc = CM.pierrotSc || (CM.unit * 0.66);

    // 0. Đàn 5 con chim trắng đồng quê (6-frame vỗ cánh) bay lượn êm ngang bầu trời bình minh (windDir = +1!)
    ctx.save();
    ctx.globalCompositeOperation = "source-over";
    [
      { seed: 0.08, yF: 0.23, spd: 10.6, sc: 0.60, flapHz: 1.85, a: 0.84 },
      { seed: 0.16, yF: 0.20, spd: 10.0, sc: 0.48, flapHz: 2.05, a: 0.74 },
      { seed: 0.50, yF: 0.26, spd: 8.6,  sc: 0.52, flapHz: 1.95, a: 0.74 },
      { seed: 0.58, yF: 0.23, spd: 8.1,  sc: 0.40, flapHz: 2.12, a: 0.62 },
      { seed: 0.80, yF: 0.28, spd: 7.0,  sc: 0.35, flapHz: 2.00, a: 0.54 },
    ].forEach((bd, idx) => {
      const spanB = w + 48;
      const bx = ((bd.seed * spanB + t * bd.spd) % spanB) - 24;
      const by = fy * bd.yF + Math.sin(t * 0.70 + idx * 2.0) * 4.6 * CM.unit;
      const fIdx = Math.floor((t * bd.flapHz + idx * 0.37) * 6) % 6;
      const bw = 24 * bd.sc * CM.unit;
      const bh = 17.2 * bd.sc * CM.unit;
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(Math.cos(t * 0.70 + idx * 2.0) * 0.07);
      ctx.globalAlpha = bd.a * Math.sin(Math.max(0, Math.min(1, (bx + 24) / spanB)) * Math.PI);
      ctx.drawImage(sp.dayBirdFrames[fIdx], -bw * 0.5, -bh * 0.5, bw, bh);
      ctx.restore();
    });

    // 0B. Cameo Canon tinh tế: Máy gắp UFO trời xa (Tập 77/131) lững lờ trôi ngang trời cao mỗi chu kỳ 26s (mờ sương, 0 rối bố cục!)
    const ufoCycle = (t + 5.0) % 26.0;
    if (ufoCycle < 14.5) {
      const uPr = ufoCycle / 14.5;
      const uX = (cx - CM.spread * 0.85) + uPr * (CM.spread * 1.45);
      const uY = fy * 0.145 + Math.sin(t * 1.45) * 3.8 * CM.unit;
      const uSc = 0.52 * CM.unit;
      ctx.save();
      ctx.translate(uX, uY);
      ctx.rotate(Math.sin(t * 1.1) * 0.06);
      ctx.globalAlpha = Math.sin(uPr * Math.PI) * 0.46;
      ctx.drawImage(sp.ufoDrone, -24 * uSc, -22 * uSc, 48 * uSc, 44 * uSc);
      ctx.restore();
    }
    ctx.restore();

    // 1. Cánh Cối Xay Gió đồng cỏ xoay chậm 60fps (thoáng 100% giữa cây đào & nhà vòm!)
    ctx.save();
    ctx.globalCompositeOperation = "source-over";
    const wmHubX = CM.windmillX;
    const wmHubY = CM.windmillY - 27.5 * CM.windmillSc;
    const wmSz = 56 * CM.windmillSc;
    ctx.translate(wmHubX, wmHubY);
    ctx.rotate(t * 0.38);
    ctx.globalAlpha = 0.88;
    ctx.drawImage(sp.windmillSails, -wmSz * 0.5, -wmSz * 0.5, wmSz, wmSz);
    ctx.restore();

    // 2. 3 Tia nắng bình minh Volumetric thở & quét góc nhẹ từ (sunX, sunY)
    [-0.44, -0.18, 0.04].forEach((off, idx) => {
      const pRay = 0.44 + 0.56 * Math.sin(rayCycle + idx * 2.1);
      const tx = cx + CM.spread * off * 1.38 + Math.sin(rayCycle * 0.48 + idx) * 14;
      const ang = Math.atan2(fy - CM.sunY, tx - CM.sunX) - Math.PI * 0.5;
      const len = Math.hypot(tx - CM.sunX, fy - CM.sunY);
      const rw = (isWide ? 174 : 122) * (idx === 1 ? 1.04 : 0.82);
      ctx.save();
      ctx.translate(CM.sunX, CM.sunY);
      ctx.rotate(ang);
      ctx.globalAlpha = pRay * (idx === 1 ? 0.30 : 0.21);
      ctx.drawImage(sp.rayLight, -rw * 0.5, 0, rw, len);
      ctx.restore();
    });

    // 3. Nhịp thở ấm cho Cửa Sổ 4 Ô Nhà Vòm + Khúc Xạ Pha Lê Pierrot
    const warmBreath = 0.50 + 0.32 * Math.sin(t * 1.47) + 0.18 * Math.sin(t * 3.37 + 1.1);
    const wSz = (72 + warmBreath * 18) * CM.unit;
    ctx.globalAlpha = 0.30 + warmBreath * 0.22;
    ctx.drawImage(sp.glowWarm, CM.winX - wSz * 0.5, CM.winY - wSz * 0.5, wSz, wSz);

    const prCoolSz = (44 + pulse2 * 12) * prSc;
    const prPinkSz = (34 + (1 - pulse2) * 10) * prSc;
    const prCenterX = CM.pierrotX + 4.5 * prSc;
    const prCenterY = CM.pierrotY - 15.0 * prSc;
    ctx.globalAlpha = 0.28 + pulse2 * 0.22;
    ctx.drawImage(sp.glowCool, prCenterX - prCoolSz * 0.5, prCenterY - prCoolSz * 0.5, prCoolSz, prCoolSz);
    ctx.globalAlpha = 0.20 + (1 - pulse2) * 0.18;
    ctx.drawImage(sp.glowPink, (prCenterX - 3 * prSc) - prPinkSz * 0.5, (prCenterY + 2 * prSc) - prPinkSz * 0.5, prPinkSz, prPinkSz);

    const prGlint = Math.pow(Math.max(0, Math.sin(t * 2.15 + 0.8)), 5);
    if (prGlint > 0.08) {
      const gx0 = CM.pierrotX + 8.9 * prSc;
      const gy0 = CM.pierrotY - 33.6 * prSc;
      const gsz = (12 + prGlint * 8) * prSc;
      ctx.globalAlpha = prGlint * 0.96;
      ctx.drawImage(sp.sparkleGold4, gx0 - gsz * 0.5, gy0 - gsz * 0.5, gsz, gsz);
    }

    // 4. Khói bếp & hơi nóng bay đồng bộ theo windDir = +1 từ Ống Khói, Tháp Hotcake & Ly mì Butamen!
    ctx.save();
    ctx.globalCompositeOperation = "source-over";
    for (let i = 0; i < 3; i++) {
      const cPr = ((t * 0.19) + i / 3) % 1;
      const cx0 = CM.chimneyX + cPr * 22 * CM.unit + Math.sin(t * 1.4 + i * 2.0) * 2.6;
      const cy0 = CM.chimneyY - cPr * 30 * CM.unit;
      const cSz = (10 + cPr * 18) * CM.unit;
      ctx.globalAlpha = Math.sin(cPr * Math.PI) * 0.44;
      ctx.drawImage(sp.smokePuff, cx0 - cSz * 0.5, cy0 - cSz * 0.5, cSz, cSz);
    }
    for (let i = 0; i < 2; i++) {
      const prog = ((t * 0.22) + i * 0.5) % 1;
      const hx0 = CM.hotcakeX + (i - 0.5) * 6 * CM.hotcakeSc + prog * 11 * CM.unit + Math.sin(t * 1.6 + i * 2.1) * 2.0;
      const hy0 = (CM.hotcakeY - 32 * CM.hotcakeSc) - prog * 22 * CM.unit;
      const hSz = (9 + prog * 12) * CM.unit;
      ctx.globalAlpha = Math.sin(prog * Math.PI) * 0.34;
      ctx.drawImage(sp.smokePuff, hx0 - hSz * 0.5, hy0 - hSz * 0.5, hSz, hSz);
    }
    const btProg = (t * 0.27) % 1;
    const btSz = (8 + btProg * 11) * CM.unit;
    ctx.globalAlpha = Math.sin(btProg * Math.PI) * 0.34;
    ctx.drawImage(sp.smokePuff, (CM.picnicX - 16.5 * pSc + btProg * 8 * CM.unit) - btSz * 0.5, (CM.picnicY - 19 * pSc - btProg * 13 * CM.unit) - btSz * 0.5, btSz, btSz);
    ctx.restore();

    // 5. HỒ NƯỚC SƯƠNG SỐNG ĐỘNG: 2 chú cá vàng mini bơi lượn dưới mặt nước + 3 vòng gợn sóng đồng tâm + 12 vệt sóng & 4 sao kim cương lóe!
    ctx.save();
    ctx.globalCompositeOperation = "source-over";
    ctx.beginPath();
    ctx.ellipse(CM.puddleX, CM.puddleY, CM.puddleRx * 0.88, CM.puddleRy * 0.86, 0, 0, Math.PI * 2);
    ctx.clip();
    [
      { spd: 0.40, ph: 0.6, rxF: 0.50, ryF: 0.32, sc: 0.72, yOff: 0.14 },
      { spd: 0.32, ph: 3.9, rxF: 0.42, ryF: 0.28, sc: 0.56, yOff: -0.16 },
    ].forEach((fsh) => {
      const ang = t * fsh.spd + fsh.ph;
      const fx0 = CM.puddleX + Math.sin(ang) * CM.puddleRx * fsh.rxF;
      const fy0 = CM.puddleY + CM.puddleRy * fsh.yOff + Math.sin(ang * 2) * CM.puddleRy * fsh.ryF;
      const vx = Math.cos(ang) * CM.puddleRx * fsh.rxF;
      const vy = 2 * Math.cos(ang * 2) * CM.puddleRy * fsh.ryF;
      const headAng = Math.atan2(vy, vx) + Math.sin(t * 7.2 + fsh.ph) * 0.08;
      const fw = 18 * fsh.sc * CM.unit;
      const fh0 = 9 * fsh.sc * CM.unit;
      ctx.save();
      ctx.translate(fx0, fy0);
      ctx.rotate(headAng);
      ctx.globalAlpha = 0.62;
      ctx.drawImage(sp.pondKoiGold, -fw * 0.5, -fh0 * 0.5, fw, fh0);
      ctx.restore();
    });
    ctx.restore();

    for (let r = 0; r < 3; r++) {
      const rp = ((t * 0.28) + r * 0.333) % 1;
      const rCx = CM.puddleX + (r === 0 ? -0.26 : r === 1 ? 0.16 : 0.42) * CM.puddleRx;
      const rCy = CM.puddleY + (r === 0 ? 0.14 : r === 1 ? -0.18 : 0.22) * CM.puddleRy;
      const rRx = (4.0 + rp * 18.0) * CM.unit;
      const rRy = (1.6 + rp * 6.8) * CM.unit;
      ctx.globalAlpha = Math.sin(rp * Math.PI) * (1 - rp * 0.35) * 0.55;
      ctx.strokeStyle = "#F4FCFF";
      ctx.lineWidth = 0.85 * CM.unit;
      ctx.beginPath(); ctx.ellipse(rCx, rCy, rRx, rRy, 0, 0, Math.PI * 2); ctx.stroke();
    }
    for (let i = 0; i < 12; i++) {
      const tw = Math.max(0, Math.sin(t * (1.85 + (i % 4) * 0.48) + i * 1.68));
      if (tw < 0.22) continue;
      const frac = (i + 0.35) / 12;
      const gx = CM.puddleX + Math.sin(i * 2.65 + t * 0.58) * CM.puddleRx * 0.66;
      const gy = (CM.puddleY - CM.puddleRy * 0.66) + frac * (CM.puddleRy * 1.38);
      const halfL = (4.5 + frac * 6.5) * CM.unit;
      ctx.globalAlpha = tw * 0.82;
      ctx.strokeStyle = i % 3 === 0 ? "#FFF4C2" : i % 3 === 1 ? "#FFFFFF" : "#D6F4FF";
      ctx.lineWidth = (0.90 + frac * 0.42) * CM.unit;
      ctx.beginPath(); ctx.moveTo(gx - halfL, gy); ctx.lineTo(gx + halfL, gy); ctx.stroke();
    }
    for (let s = 0; s < 4; s++) {
      const spTw = Math.pow(Math.max(0, Math.sin(t * (1.6 + s * 0.37) + s * 1.9)), 4);
      if (spTw < 0.08) continue;
      const sx = CM.puddleX + (s - 1.5) * CM.puddleRx * 0.36 + Math.sin(t * 0.7 + s) * 4;
      const sy = CM.puddleY + Math.cos(s * 2.1) * CM.puddleRy * 0.42;
      const sSz = (9.5 + spTw * 9.5) * CM.unit;
      ctx.globalAlpha = spTw * 0.92;
      ctx.drawImage(sp.sparkleGold4, sx - sSz * 0.5, sy - sSz * 0.5, sSz, sSz);
    }

    // 6. HIỆU ỨNG LẤP LÁNH RỰC RỠ: 14 ngôi sao 4 cánh (vàng nắng & hồng đào) nhấp nháy trong tia nắng, quanh tán đào & trên thảm cỏ!
    for (let i = 0; i < 14; i++) {
      const mPr = ((t * (0.032 + (i % 4) * 0.010)) + i * 0.077) % 1;
      const laneX = ((i * 0.137 + 0.06) % 0.88) * w + Math.sin(t * 0.9 + i * 1.7) * 14 * CM.unit;
      const laneY = fy * (0.14 + ((i * 0.19) % 0.78)) - mPr * 22 * CM.unit + Math.cos(t * 1.1 + i) * 6;
      const tw = Math.pow(0.5 + 0.5 * Math.sin(t * (2.1 + (i % 4) * 0.55) + i * 2.3), 3);
      if (tw < 0.08) continue;
      const sSz = (7.5 + (i % 3) * 3.4 + tw * 7.2) * CM.unit;
      ctx.globalAlpha = Math.sin(mPr * Math.PI) * (0.34 + tw * 0.64);
      ctx.drawImage(i % 3 === 1 ? sp.sparklePink4 : sp.sparkleGold4, laneX - sSz * 0.5, laneY - sSz * 0.5, sSz, sSz);
    }

    // 7. MƯA HOA ANH ĐÀO ĐA TẦNG 3D (16 cánh hoa lật 3D + 4 bông hoa 5 cánh nguyên bông) + 5 bông bồ công anh + 2 chú bướm đồng cỏ!
    ctx.save();
    ctx.globalCompositeOperation = "source-over";
    for (let i = 0; i < 5; i++) {
      const dPr = ((t * (0.028 + (i % 3) * 0.008)) + i * 0.21) % 1;
      const dx0 = ((w * (0.04 + i * 0.19) + dPr * w * 0.55) % (w + 28)) - 14;
      const dy0 = fy * (0.36 + (i % 3) * 0.18) + Math.sin(t * 1.3 + i * 2.4) * 14 * CM.unit;
      const dSz = (10.5 + (i % 2) * 3.0) * CM.unit;
      ctx.save();
      ctx.translate(dx0, dy0);
      ctx.rotate(Math.sin(t * 1.2 + i) * 0.28 + 0.22);
      ctx.globalAlpha = Math.sin(dPr * Math.PI) * 0.78;
      ctx.drawImage(sp.dandelionFluff, -dSz * 0.5, -dSz * 0.5, dSz, dSz);
      ctx.restore();
    }
    for (let i = 0; i < 16; i++) {
      const isFar = i < 6;
      const spd = isFar ? (0.032 + (i % 3) * 0.008) : (0.048 + (i % 4) * 0.012);
      const prog = ((t * spd) + i * 0.067) % 1;
      const startX = isFar ? w * (0.04 + i * 0.16) : w * (0.01 + ((i - 6) * 0.095));
      const driftX = isFar ? w * 0.34 : w * 0.48;
      const px0 = ((startX + prog * driftX + Math.sin(t * (1.2 + (i % 3) * 0.35) + i * 1.9) * (isFar ? 10 : 18)) % (w + 28)) - 14;
      const py0 = (isFar ? 10 : 16) + prog * (h - 24) + Math.cos(t * 1.7 + i) * (isFar ? 4 : 7);
      const pSz = (isFar ? (5.4 + (i % 2) * 1.6) : (7.8 + (i % 3) * 2.4)) * CM.unit;
      const flipY = 0.36 + 0.64 * Math.abs(Math.cos(t * (1.8 + (i % 3) * 0.6) + i * 1.5));
      ctx.save();
      ctx.translate(px0, py0);
      ctx.rotate(t * (0.85 + (i % 3) * 0.38) + i * 1.3);
      ctx.scale(1, flipY);
      ctx.globalAlpha = Math.sin(prog * Math.PI) * (isFar ? 0.60 : 0.88);
      ctx.drawImage(i % 2 === 0 ? sp.petalPink : sp.petalSoft, -pSz * 0.5, -pSz * 0.5, pSz, pSz);
      ctx.restore();
    }
    for (let i = 0; i < 4; i++) {
      const prog = ((t * (0.036 + i * 0.007)) + i * 0.26) % 1;
      const bx0 = ((w * (0.06 + i * 0.22) + prog * w * 0.44 + Math.sin(t * 1.15 + i * 2.3) * 16) % (w + 32)) - 16;
      const by0 = 18 + prog * (fy - 10) + Math.cos(t * 1.4 + i) * 6;
      const bSz = (12.0 + (i % 2) * 3.2) * CM.unit;
      ctx.save();
      ctx.translate(bx0, by0);
      ctx.rotate(t * (0.65 + (i % 2) * 0.35) + i * 1.8);
      ctx.globalAlpha = Math.sin(prog * Math.PI) * 0.88;
      ctx.drawImage(sp.blossom5, -bSz * 0.5, -bSz * 0.5, bSz, bSz);
      ctx.restore();
    }
    [
      { cx0: CM.puddleX + CM.puddleRx * 0.25, cy0: fy * 0.90, rx: 32 * CM.unit, ry: 12 * CM.unit, spd: 0.72, ph: 0.4, col: "#FFF3AE", edge: "#E4B24C" },
      { cx0: cx - CM.spread * 0.24,           cy0: fy * 0.80, rx: 28 * CM.unit, ry: 11 * CM.unit, spd: 0.58, ph: 3.1, col: "#D4F0FF", edge: "#7BBEE8" },
    ].forEach((bf) => {
      const ang = t * bf.spd + bf.ph;
      const bx = bf.cx0 + Math.sin(ang) * bf.rx;
      const by = bf.cy0 + Math.sin(ang * 2) * bf.ry * 0.55;
      const dir = Math.cos(ang) >= 0 ? 1 : -1;
      const flap = 0.28 + 0.72 * Math.abs(Math.sin(t * 12.5 + bf.ph));
      ctx.save();
      ctx.translate(bx, by);
      ctx.scale(dir * CM.unit, CM.unit);
      ctx.globalAlpha = 0.88;
      ctx.fillStyle = bf.col;
      ctx.strokeStyle = bf.edge;
      ctx.lineWidth = 0.65;
      ctx.beginPath(); ctx.ellipse(-1.4, -2.0 * flap, 3.2, 2.3 * flap, -0.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(1.4, -1.6 * flap, 2.5, 1.8 * flap, 0.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#5B4438";
      ctx.beginPath(); ctx.ellipse(0, 0.2, 0.6, 1.8, 0.25, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });
    ctx.restore();
  }
  ctx.restore();
}

function getWizardLiveFxSprites() {
  if (cabDust._wzLiveSprites) return cabDust._wzLiveSprites;

  const makeGlow = (sz, c0, c1, c2) => {
    const cv = document.createElement("canvas");
    cv.width = sz; cv.height = sz;
    const x = cv.getContext("2d");
    const r = sz * 0.5;
    const g = x.createRadialGradient(r, r, 1, r, r, r);
    g.addColorStop(0, c0);
    g.addColorStop(0.45, c1);
    g.addColorStop(1, c2);
    x.fillStyle = g;
    x.fillRect(0, 0, sz, sz);
    return cv;
  };

  const makeBeam = (rgb0, rgb1) => {
    const cv = document.createElement("canvas");
    cv.width = 120; cv.height = 220;
    const x = cv.getContext("2d");
    const g = x.createLinearGradient(60, 0, 60, 220);
    g.addColorStop(0, `rgba(${rgb0}, 0)`);
    g.addColorStop(0.16, `rgba(${rgb0}, 0.42)`);
    g.addColorStop(0.58, `rgba(${rgb1}, 0.16)`);
    g.addColorStop(1, `rgba(${rgb1}, 0)`);
    x.fillStyle = g;
    x.beginPath();
    x.moveTo(46, 0); x.lineTo(74, 0); x.lineTo(116, 220); x.lineTo(4, 220); x.closePath();
    x.fill();
    x.globalCompositeOperation = "destination-in";
    const hm = x.createLinearGradient(0, 0, 120, 0);
    hm.addColorStop(0, "rgba(0,0,0,0)");
    hm.addColorStop(0.25, "rgba(0,0,0,0.86)");
    hm.addColorStop(0.50, "rgba(0,0,0,1)");
    hm.addColorStop(0.75, "rgba(0,0,0,0.86)");
    hm.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = hm;
    x.fillRect(0, 0, 120, 220);
    return cv;
  };

  const makeCloud = (topC, botC, rimC = "rgba(255,252,236,0.95)", glowRgb = "255,232,168", litBot = false) => {
    const cw = 220, ch = 104;
    const cx0 = cw * 0.5, cy0 = ch * 0.58;
    const puffs = [
      [-52, 9, 15], [-34, 2, 22], [-12, -7, 26], [10, -10, 26],
      [30, -3, 22], [48, 5, 17], [60, 10, 12],
      [-24, 11, 20], [0, 10, 23], [24, 11, 20],
    ];
    const maskC = document.createElement("canvas");
    maskC.width = cw; maskC.height = ch;
    const mctx = maskC.getContext("2d");
    mctx.translate(cx0, cy0);
    for (let i = 0; i < puffs.length; i++) {
      const [px0, py0, pr] = puffs[i];
      const pg = mctx.createRadialGradient(px0, py0, pr * 0.14, px0, py0, pr * 1.18);
      pg.addColorStop(0, "rgba(255,255,255,1)");
      pg.addColorStop(0.52, "rgba(255,255,255,0.92)");
      pg.addColorStop(0.80, "rgba(255,255,255,0.44)");
      pg.addColorStop(1, "rgba(255,255,255,0)");
      mctx.fillStyle = pg;
      mctx.beginPath(); mctx.arc(px0, py0, pr * 1.18, 0, Math.PI * 2); mctx.fill();
    }
    mctx.globalCompositeOperation = "destination-in";
    const baseCut = mctx.createLinearGradient(0, -46, 0, 26);
    baseCut.addColorStop(0, "rgba(0,0,0,1)");
    baseCut.addColorStop(0.76, "rgba(0,0,0,1)");
    baseCut.addColorStop(0.92, "rgba(0,0,0,0.40)");
    baseCut.addColorStop(1, "rgba(0,0,0,0)");
    mctx.fillStyle = baseCut;
    mctx.fillRect(-cx0, -cy0, cw, ch);

    const rimCvs = document.createElement("canvas");
    rimCvs.width = cw; rimCvs.height = ch;
    const rctx = rimCvs.getContext("2d");
    rctx.drawImage(maskC, 0, 0);
    rctx.globalCompositeOperation = "source-in";
    rctx.fillStyle = rimC;
    rctx.fillRect(0, 0, cw, ch);
    rctx.globalCompositeOperation = "destination-out";
    rctx.drawImage(maskC, 0, litBot ? -4.4 : 4.8);

    const bodyC = document.createElement("canvas");
    bodyC.width = cw; bodyC.height = ch;
    const bctx = bodyC.getContext("2d");
    bctx.drawImage(maskC, 0, 0);
    bctx.globalCompositeOperation = "source-in";
    const bg = bctx.createLinearGradient(0, cy0 - 38, 0, cy0 + 20);
    bg.addColorStop(0, topC);
    bg.addColorStop(1, botC);
    bctx.fillStyle = bg;
    bctx.fillRect(0, 0, cw, ch);

    const cv = document.createElement("canvas");
    cv.width = cw; cv.height = ch;
    const x = cv.getContext("2d");
    x.save();
    x.translate(cx0, cy0 + (litBot ? 6 : -6));
    x.scale(1.0, 0.46);
    const hg = x.createRadialGradient(0, 0, 6, 0, 0, 72);
    hg.addColorStop(0, `rgba(${glowRgb}, 0.34)`);
    hg.addColorStop(0.52, `rgba(${glowRgb}, 0.12)`);
    hg.addColorStop(1, `rgba(${glowRgb}, 0)`);
    x.fillStyle = hg;
    x.beginPath(); x.arc(0, 0, 72, 0, Math.PI * 2); x.fill();
    x.restore();

    x.drawImage(bodyC, 0, 0);
    x.save();
    x.globalCompositeOperation = "screen";
    x.globalAlpha = 0.86;
    x.drawImage(rimCvs, 0, 0);
    x.restore();

    if (typeof releaseCanvas === "function") {
      releaseCanvas(maskC);
      releaseCanvas(rimCvs);
      releaseCanvas(bodyC);
    }
    return cv;
  };

  const makeBubble = () => {
    const cv = document.createElement("canvas");
    cv.width = 24; cv.height = 24;
    const x = cv.getContext("2d");
    const g = x.createRadialGradient(12, 12, 1, 12, 12, 9);
    g.addColorStop(0, "rgba(180,255,224,0.08)");
    g.addColorStop(0.75, "rgba(138,242,190,0.34)");
    g.addColorStop(1, "rgba(138,242,190,0)");
    x.fillStyle = g;
    x.beginPath(); x.arc(12, 12, 9, 0, Math.PI * 2); x.fill();
    x.strokeStyle = "rgba(218,255,238,0.72)";
    x.lineWidth = 1.1;
    x.beginPath(); x.arc(12, 12, 6.2, 0, Math.PI * 2); x.stroke();
    x.fillStyle = "rgba(255,255,255,0.9)";
    x.beginPath(); x.arc(9.8, 9.8, 1.5, 0, Math.PI * 2); x.fill();
    return cv;
  };

  cabDust._wzLiveSprites = {
    candleGlow: makeGlow(64, "rgba(255,248,204,0.88)", "rgba(255,178,64,0.34)", "rgba(255,140,36,0)"),
    emeraldGlow: makeGlow(72, "rgba(216,255,236,0.82)", "rgba(74,224,154,0.32)", "rgba(24,128,82,0)"),
    silverGlow: makeGlow(72, "rgba(240,250,255,0.88)", "rgba(148,208,255,0.34)", "rgba(78,136,226,0)"),
    honeyGlow: makeGlow(72, "rgba(255,252,216,0.88)", "rgba(248,202,76,0.34)", "rgba(226,164,34,0)"),
    beamGold: makeBeam("255,236,174", "242,158,64"),
    beamEmerald: makeBeam("184,255,226", "52,196,138"),
    beamMoon: makeBeam("236,248,255", "134,194,252"),
    beamSun: makeBeam("255,252,216", "248,208,92"),
    cloudTwilight: makeCloud("rgba(86,30,40,0.44)", "rgba(218,112,56,0.32)", "rgba(255,238,168,0.98)", "255,184,84", true),
    cloudNight: makeCloud("rgba(38,74,128,0.44)", "rgba(12,26,56,0.26)", "rgba(240,250,255,0.98)", "174,224,255", false),
    cloudMorning: makeCloud("rgba(255,253,244,0.56)", "rgba(232,198,132,0.26)", "rgba(255,255,248,0.98)", "255,238,166", false),
    bubble: makeBubble(),
    shootingStar: (() => {
      const sc = document.createElement("canvas");
      sc.width = 76; sc.height = 18;
      const c = sc.getContext("2d");
      const g = c.createLinearGradient(2, 9, 68, 9);
      g.addColorStop(0, "rgba(148, 210, 255, 0)");
      g.addColorStop(0.55, "rgba(196, 236, 255, 0.48)");
      g.addColorStop(0.88, "rgba(244, 251, 255, 0.92)");
      g.addColorStop(1, "rgba(255, 255, 255, 1)");
      c.strokeStyle = g;
      c.lineWidth = 2.0;
      c.lineCap = "round";
      c.beginPath(); c.moveTo(4, 9); c.lineTo(66, 9); c.stroke();
      const hg = c.createRadialGradient(66, 9, 0.5, 66, 9, 7.5);
      hg.addColorStop(0, "rgba(255, 255, 255, 1)");
      hg.addColorStop(0.42, "rgba(182, 230, 255, 0.55)");
      hg.addColorStop(1, "rgba(148, 210, 255, 0)");
      c.fillStyle = hg;
      c.beginPath(); c.arc(66, 9, 7.5, 0, Math.PI * 2); c.fill();
      return sc;
    })(),
    fawkesFrames: (() => {
      // 24-frame 3D-projected Phoenix Fawkes (152x116):
      //   True 3/4 oblique camera projection -> trailing edge ALWAYS behind leading edge (0 self-intersection, 0 flat-line collapse!)
      //   Frames 0..15: Asymmetric large-bird wingbeat (power downstroke + wrist-led recovery upstroke)
      //   Frames 16..23: Majestic soaring glide with individual splayed golden primary feathers & plush flame-silk tail ribbons
      const frames = [];
      const proj = (x, y, z) => [x - 0.34 * z, -y + 0.24 * z];

      for (let f = 0; f < 24; f++) {
        const isGlide = f >= 16;
        let elev, tipFlex, bend, sweep, ph;
        if (!isGlide) {
          const u = f / 16;
          ph = u * Math.PI * 2;
          if (u < 0.44) {
            const s = u / 0.44;
            const e = 0.5 - 0.5 * Math.cos(s * Math.PI);
            elev = 0.78 - e * 1.38;                  // High upstroke (+0.78) -> Deep power downstroke (-0.60)
            tipFlex = 0.32 * Math.sin(s * Math.PI);  // Primaries flex UP under aerodynamic lift load
            bend = 0.04 * (1 - Math.sin(s * Math.PI));
            sweep = -0.25 + e * 0.65;
          } else {
            const s = (u - 0.44) / 0.56;
            const e = 0.5 - 0.5 * Math.cos(s * Math.PI);
            elev = -0.60 + e * 1.38;                 // Wrist leads upward recovery
            tipFlex = -0.44 * Math.sin(s * Math.PI); // Outer primaries trail gracefully downward
            bend = 0.38 * Math.sin(s * Math.PI);
            sweep = 0.40 - e * 0.65;
          }
        } else {
          const g = (f - 16) / 8;
          ph = g * Math.PI * 2;
          elev = 0.18 + 0.045 * Math.sin(ph);
          tipFlex = 0.14 + 0.035 * Math.cos(ph);
          bend = 0.04;
          sweep = 0.08 + 0.03 * Math.sin(ph);
        }

        const bob = isGlide ? Math.sin(ph) * 0.8 : -Math.sin(elev) * 2.2;
        const fc = document.createElement("canvas");
        fc.width = 152; fc.height = 116;
        const c = fc.getContext("2d");
        c.translate(78, 60 + bob);
        c.lineCap = "round"; c.lineJoin = "round";

        // Soft warm fire aura behind Fawkes
        const au = c.createRadialGradient(2, -2, 3, 2, -2, 46);
        au.addColorStop(0, "rgba(255, 244, 182, 0.52)");
        au.addColorStop(0.44, "rgba(255, 146, 44, 0.20)");
        au.addColorStop(1, "rgba(218, 48, 20, 0)");
        c.fillStyle = au;
        c.beginPath(); c.arc(2, -2, 46, 0, Math.PI * 2); c.fill();

        const drawWing3D = (side) => {
          const isNear = side > 0;
          const sh3 = [5.0, 1.5, side * 3.0];
          const L1 = 20.0;
          const wr3 = [
            sh3[0] + 2.0 + sweep * 4.5,
            sh3[1] + Math.sin(elev) * L1,
            sh3[2] + side * Math.cos(elev) * L1,
          ];
          const L2 = 25.0 * (1 - bend * 0.22);
          const oElev = elev + tipFlex;
          const tip3 = [
            wr3[0] - 9.5 - bend * 7.5 + sweep * 2.5,
            wr3[1] + Math.sin(oElev) * L2,
            wr3[2] + side * Math.cos(oElev) * L2,
          ];
          const rootB3 = [-10.0, -0.5, side * 2.5];
          const midB3 = [wr3[0] - 16.5, wr3[1] - 1.5, wr3[2] * 0.88];

          const [shX, shY] = proj(sh3[0], sh3[1], sh3[2]);
          const [wrX, wrY] = proj(wr3[0], wr3[1], wr3[2]);
          const [tipX, tipY] = proj(tip3[0], tip3[1], tip3[2]);
          const [rbX, rbY] = proj(rootB3[0], rootB3[1], rootB3[2]);
          const [mbX, mbY] = proj(midB3[0], midB3[1], midB3[2]);

          // A. 6 Individual splayed primary flight feathers (outer -> inner) with luminous gold tips
          const nPrim = 6;
          for (let i = nPrim - 1; i >= 0; i--) {
            const u = i / (nPrim - 1);
            const bx3 = wr3[0] - 1.8 - u * 6.5;
            const by3 = wr3[1] - u * 1.2;
            const bz3 = wr3[2] * (1 - u * 0.14);
            const flen = L2 * (1.02 - u * 0.25);
            const felev = oElev - u * 0.14 * (elev >= 0 ? 1.0 : -0.5);
            const fx3 = wr3[0] - 9.5 - bend * 7.5 - u * 11.5 + sweep * (2.5 - u * 1.5);
            const fy3 = wr3[1] + Math.sin(felev) * flen * (1 - u * 0.16);
            const fz3 = wr3[2] + side * Math.cos(felev) * flen * (1 - u * 0.24);

            const [pbX, pbY] = proj(bx3, by3, bz3);
            const [pfX, pfY] = proj(fx3, fy3, fz3);
            const dx = pfX - pbX, dy = pfY - pbY;
            const ln = Math.hypot(dx, dy) || 1;
            const nx = -dy / ln, ny = dx / ln;
            const fw = (isNear ? 2.75 : 2.35) - u * 0.22;

            const fg = c.createLinearGradient(pbX, pbY, pfX, pfY);
            if (isNear) {
              fg.addColorStop(0, "#B8221A");
              fg.addColorStop(0.44, "#EF7B24");
              fg.addColorStop(0.80, "#FFE072");
              fg.addColorStop(1, "#FFFBE0");
            } else {
              fg.addColorStop(0, "#8A1614");
              fg.addColorStop(0.55, "#CE5420");
              fg.addColorStop(1, "#F8D274");
            }
            c.fillStyle = fg;
            c.beginPath();
            c.moveTo(pbX + nx * fw * 0.45, pbY + ny * fw * 0.45);
            c.quadraticCurveTo(pbX + dx * 0.56 + nx * fw, pbY + dy * 0.56 + ny * fw, pfX, pfY);
            c.quadraticCurveTo(pbX + dx * 0.56 - nx * fw, pbY + dy * 0.56 - ny * fw, pbX - nx * fw * 0.45, pbY - ny * fw * 0.45);
            c.closePath();
            c.fill();
          }

          // B. Inner wing deck & layered crimson-orange secondary coverts
          const deckG = c.createLinearGradient(shX, shY, mbX, mbY);
          if (isNear) {
            deckG.addColorStop(0, "#9E1A18");
            deckG.addColorStop(0.48, "#DC5820");
            deckG.addColorStop(1, "#F6A63C");
          } else {
            deckG.addColorStop(0, "#761212");
            deckG.addColorStop(0.58, "#B43C1C");
            deckG.addColorStop(1, "#DE8234");
          }
          c.fillStyle = deckG;
          c.beginPath();
          c.moveTo(shX, shY);
          c.quadraticCurveTo((shX + wrX) * 0.5 + 1.5, (shY + wrY) * 0.5 - 1.5, wrX, wrY);
          c.quadraticCurveTo((wrX + mbX) * 0.5, (wrY + mbY) * 0.5, mbX, mbY);
          c.quadraticCurveTo((mbX + rbX) * 0.5, (mbY + rbY) * 0.5 + 1.5, rbX, rbY);
          c.closePath();
          c.fill();

          // C. Secondary scalloped feather row along trailing inner edge (near wing)
          if (isNear) {
            c.strokeStyle = "rgba(124, 18, 16, 0.34)";
            c.lineWidth = 0.85;
            c.beginPath();
            c.moveTo(shX - 2, shY + 1.2);
            c.quadraticCurveTo((shX + wrX) * 0.5 - 3, (shY + wrY) * 0.5 + 2.5, (wrX + mbX) * 0.5, (wrY + mbY) * 0.5);
            c.stroke();

            // Luminous golden leading edge from shoulder -> wrist -> outer primary tip
            c.strokeStyle = "rgba(255, 250, 212, 0.92)";
            c.lineWidth = 1.2;
            c.beginPath();
            c.moveTo(shX, shY);
            c.quadraticCurveTo((shX + wrX) * 0.5 + 1.5, (shY + wrY) * 0.5 - 1.5, wrX, wrY);
            c.quadraticCurveTo((wrX + tipX) * 0.5, (wrY + tipY) * 0.5 - 0.8, tipX, tipY);
            c.stroke();
          }
        };

        // 1. FAR WING (drawn behind body)
        drawWing3D(-1);

        // 2. TAIL COVERTS FAN + 3 PLUSH SILK-FLAME PHOENIX TAIL RIBBONS (-X)
        const tailBaseG = c.createLinearGradient(-6, 1, -22, 5);
        tailBaseG.addColorStop(0, "#B8221A"); tailBaseG.addColorStop(1, "#F28B28");
        c.fillStyle = tailBaseG;
        c.beginPath();
        c.moveTo(-7, -0.5);
        c.quadraticCurveTo(-15, -1.5, -23, 1.5);
        c.quadraticCurveTo(-17, 5.2, -19, 7.2);
        c.quadraticCurveTo(-11, 5.5, -6, 3.8);
        c.closePath();
        c.fill();

        [
          { y0: 1.4, len: 52, amp: 4.5, lag: 0.0,  w0: 3.1, c0: "#FFF4AC", c1: "#E84C24" },
          { y0: 3.0, len: 43, amp: 5.2, lag: 0.85, w0: 2.4, c0: "#FFD464", c1: "#D4361E" },
          { y0: 4.4, len: 33, amp: 4.0, lag: 1.70, w0: 1.85, c0: "#FFB446", c1: "#B82418" },
        ].forEach((tp) => {
          const wAmp = isGlide ? tp.amp * 0.55 : tp.amp;
          const y1 = tp.y0 + 1.0 + Math.sin(ph - 1.1 - tp.lag) * wAmp * 0.6;
          const y2 = tp.y0 + 2.8 + Math.sin(ph - 2.3 - tp.lag) * wAmp;
          const tg = c.createLinearGradient(-7, tp.y0, -tp.len, y2);
          tg.addColorStop(0, tp.c0); tg.addColorStop(0.56, tp.c1); tg.addColorStop(1, "#FFE47A");
          c.fillStyle = tg;
          c.beginPath();
          c.moveTo(-7, tp.y0 - tp.w0 * 0.48);
          c.quadraticCurveTo(-tp.len * 0.52, y1 - tp.w0 * 0.30, -tp.len, y2);
          c.quadraticCurveTo(-tp.len * 0.52, y1 + tp.w0 * 0.36, -7, tp.y0 + tp.w0 * 0.48);
          c.closePath();
          c.fill();
          // Ornate peacock-fire teardrop plume tip (outer crimson halo + glowing cream-gold eye)
          c.fillStyle = "rgba(232, 76, 32, 0.82)";
          c.beginPath(); c.ellipse(-tp.len - 1.0, y2, 3.8, 2.0, -0.22, 0, Math.PI * 2); c.fill();
          c.fillStyle = "#FFF8CA";
          c.beginPath(); c.ellipse(-tp.len - 0.5, y2, 2.1, 1.05, -0.22, 0, Math.PI * 2); c.fill();
        });

        // 3. SCULPTED BODY, TUCKED GOLDEN TALONS, ARCHED NECK, EAGLE HEAD & FLOWING CREST (+X)
        const nkY = isGlide ? -0.6 : -1.4 + Math.sin(ph + 0.55) * 1.0;

        // Tucked golden talons under belly
        c.strokeStyle = "#F4C24C"; c.lineWidth = 1.1;
        c.beginPath();
        c.moveTo(-2, 4.2); c.lineTo(-5.5, 6.2); c.lineTo(-7.2, 5.4);
        c.moveTo(-5.5, 6.2); c.lineTo(-6.6, 7.2);
        c.stroke();

        const bG = c.createRadialGradient(8, -2, 1.5, 4, 0, 18);
        bG.addColorStop(0, "#FFF7C6"); bG.addColorStop(0.45, "#F28B2A"); bG.addColorStop(1, "#A81E18");
        c.fillStyle = bG;
        c.beginPath();
        c.moveTo(-11, 2.4);
        c.quadraticCurveTo(-2, -3.8, 8.5, -3.4);
        c.bezierCurveTo(13.2, -6.5 + nkY * 0.5, 16.8, -10.0 + nkY, 21.0, -9.0 + nkY);
        c.bezierCurveTo(23.8, -8.3 + nkY, 25.6, -6.6 + nkY, 26.8, -4.8 + nkY); // Hooked upper eagle beak
        c.bezierCurveTo(24.6, -5.6 + nkY, 22.8, -5.4 + nkY, 21.4, -4.8 + nkY);
        c.lineTo(23.6, -4.2 + nkY);                                            // Lower mandible
        c.bezierCurveTo(21.4, -3.6 + nkY, 19.4, -3.6 + nkY, 17.6, -2.4 + nkY * 0.6);
        c.bezierCurveTo(15.2, -0.6 + nkY * 0.3, 13.8, 2.2, 10.2, 4.0);
        c.quadraticCurveTo(1.5, 6.2, -11, 2.4);
        c.closePath();
        c.fill();

        // Sharp golden eye + hooked beak rim highlight
        c.fillStyle = "#5A100C";
        c.beginPath(); c.arc(20.6, -7.2 + nkY, 1.05, 0, Math.PI * 2); c.fill();
        c.fillStyle = "#FFF7B8";
        c.beginPath(); c.arc(20.8, -7.3 + nkY, 0.55, 0, Math.PI * 2); c.fill();

        // 3 Sweeping golden crest plumes streaming behind crown
        const cw = Math.sin(ph - 0.8) * 1.1;
        c.strokeStyle = "#FFF6B6"; c.lineWidth = 1.1;
        c.beginPath();
        c.moveTo(19.6, -9.2 + nkY); c.quadraticCurveTo(14.5, -13.6 + nkY + cw * 0.5, 9.2, -12.4 + nkY + cw);
        c.moveTo(18.6, -8.5 + nkY); c.quadraticCurveTo(13.8, -11.4 + nkY + cw * 0.4, 8.8, -10.0 + nkY + cw * 0.85);
        c.moveTo(17.8, -7.8 + nkY); c.quadraticCurveTo(13.2, -9.6 + nkY + cw * 0.3, 9.4, -8.2 + nkY + cw * 0.7);
        c.stroke();

        // 4. NEAR WING (drawn in front of body)
        drawWing3D(+1);

        // Luminous beak & throat highlight
        c.strokeStyle = "rgba(255, 250, 210, 0.90)";
        c.lineWidth = 0.95;
        c.beginPath();
        c.moveTo(21.0, -9.0 + nkY);
        c.quadraticCurveTo(24.2, -8.0 + nkY, 26.8, -4.8 + nkY);
        c.stroke();

        frames.push(fc);
      }
      return frames;
    })(),
    candleWax: (() => {
      const cc = document.createElement("canvas");
      cc.width = 16; cc.height = 36;
      const c = cc.getContext("2d");
      c.translate(8, 18);
      const wg = c.createLinearGradient(-2.4, 0, 2.4, 0);
      wg.addColorStop(0, "#C4A672"); wg.addColorStop(0.45, "#FFF7DF"); wg.addColorStop(1, "#8D6D3E");
      c.fillStyle = wg;
      c.beginPath(); c.roundRect(-2.1, -4, 4.2, 18, 1.2); c.fill();
      // Wax drip detail
      c.fillStyle = "#FFF3D2";
      c.beginPath(); c.ellipse(-1.4, -0.5, 0.85, 2.6, 0, 0, Math.PI * 2); c.fill();
      c.strokeStyle = "#3E2A1A"; c.lineWidth = 0.7;
      c.beginPath(); c.moveTo(0, -4); c.lineTo(0, -6.2); c.stroke();
      return cc;
    })(),
    candleFlameFrames: (() => {
      const frames = [];
      for (let f = 0; f < 4; f++) {
        const sway = Math.sin((f / 4) * Math.PI * 2) * 1.1;
        const stretch = 1 + Math.cos((f / 4) * Math.PI * 2) * 0.12;
        const fc = document.createElement("canvas");
        fc.width = 18; fc.height = 22;
        const c = fc.getContext("2d");
        c.translate(9, 16);
        c.fillStyle = "#FF9E2C";
        c.beginPath();
        c.moveTo(sway, -10.5 * stretch);
        c.bezierCurveTo(3.2 + sway * 0.4, -6.2, 2.8, -1.0, 0, 0);
        c.bezierCurveTo(-2.8, -1.0, -3.2 + sway * 0.4, -6.2, sway, -10.5 * stretch);
        c.fill();
        c.fillStyle = "#FFFEEB";
        c.beginPath(); c.ellipse(sway * 0.3, -3.2, 1.25, 2.2 * stretch, sway * 0.08, 0, Math.PI * 2); c.fill();
        frames.push(fc);
      }
      return frames;
    })(),
    trainSmoke: makeGlow(40, "rgba(255, 236, 198, 0.56)", "rgba(248, 194, 134, 0.24)", "rgba(220, 134, 86, 0)"),
    wzGlintGold: (() => {
      const sc = document.createElement("canvas");
      sc.width = 24; sc.height = 24;
      const c = sc.getContext("2d");
      c.translate(12, 12);
      const g = c.createRadialGradient(0, 0, 0.4, 0, 0, 11);
      g.addColorStop(0, "rgba(255,254,240,0.96)");
      g.addColorStop(0.32, "rgba(255,222,126,0.58)");
      g.addColorStop(1, "rgba(255,180,72,0)");
      c.fillStyle = g; c.beginPath(); c.arc(0, 0, 11, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#FFFDF2";
      c.beginPath();
      c.moveTo(0, -9.5); c.quadraticCurveTo(0.9, -0.9, 9.5, 0);
      c.quadraticCurveTo(0.9, 0.9, 0, 9.5); c.quadraticCurveTo(-0.9, 0.9, -9.5, 0);
      c.quadraticCurveTo(-0.9, -0.9, 0, -9.5); c.closePath(); c.fill();
      return sc;
    })(),
    basiliskHead: (() => {
      // Brutal Armored King-of-Serpents Giant Basilisk Head (184x136, facing RIGHT +X, neck anchor at (56, 68)):
      //   Flat wedge predator skull (0 round forehead!), razor-sharp swept dragon-crown horns,
      //   wide-open abyssal jaws with strong protruding armored chin (0 weak overbite!),
      //   huge recurved venom fangs + serrated teeth & deeply recessed molten-gold vertical-slit killer eye!
      const hc = document.createElement("canvas");
      hc.width = 184; hc.height = 136;
      const c = hc.getContext("2d");
      c.translate(56, 68);
      c.lineCap = "round"; c.lineJoin = "round";

      // Subtle underwater emerald menace aura behind head
      const au = c.createRadialGradient(22, -4, 6, 22, -4, 62);
      au.addColorStop(0, "rgba(96, 238, 178, 0.22)");
      au.addColorStop(0.55, "rgba(20, 118, 78, 0.08)");
      au.addColorStop(1, "rgba(5, 32, 22, 0)");
      c.fillStyle = au;
      c.beginPath(); c.arc(22, -4, 62, 0, Math.PI * 2); c.fill();

      // 1. Razor-sharp swept-back dragon-crown horns & jaw-angle bone spurs
      const drawBladeHorn = (p0, c1, tip, c2, p1, col0, col1, rimA) => {
        const g = c.createLinearGradient(p0[0], p0[1], tip[0], tip[1]);
        g.addColorStop(0, col0); g.addColorStop(1, col1);
        c.fillStyle = g;
        c.beginPath();
        c.moveTo(p0[0], p0[1]);
        c.quadraticCurveTo(c1[0], c1[1], tip[0], tip[1]);
        c.quadraticCurveTo(c2[0], c2[1], p1[0], p1[1]);
        c.closePath();
        c.fill();
        if (rimA > 0) {
          c.strokeStyle = `rgba(186, 252, 222, ${rimA.toFixed(2)})`;
          c.lineWidth = 1.15;
          c.beginPath();
          c.moveTo(p0[0], p0[1]);
          c.quadraticCurveTo(c1[0], c1[1], tip[0], tip[1]);
          c.stroke();
        }
      };
      drawBladeHorn([10, -14], [-14, -34], [-44, -38], [-20, -20], [-6, -10], "#14563C", "#051C14", 0.45);
      drawBladeHorn([12, -13], [-16, -32], [-52, -31], [-24, -14], [-8, -6],  "#2A8C64", "#08241A", 0.86);
      drawBladeHorn([4, -6],   [-20, -17], [-48, -14], [-22, -5],  [-10, 0],  "#207251", "#061F15", 0.66);
      drawBladeHorn([0, 11],   [-18, 22],  [-42, 22],  [-18, 12],  [-8, 5],   "#124A34", "#04160F", 0.36);

      // 2. Dark cavernous abyssal maw (cleanly bounded between upper & lower jaws!) + jaw hinge muscle tendon
      c.fillStyle = "#030D09";
      c.beginPath();
      c.moveTo(-6, 1);
      c.lineTo(62, -1);
      c.lineTo(66, 20);
      c.quadraticCurveTo(36, 22, 2, 13);
      c.lineTo(-10, 7);
      c.closePath();
      c.fill();

      // Dark crimson-shadow stretched jaw-hinge tendon deep inside mouth corner
      c.fillStyle = "rgba(58, 14, 18, 0.92)";
      c.beginPath();
      c.moveTo(-2, 3);
      c.bezierCurveTo(14, 6.5, 16, 13, 21, 18);
      c.lineTo(4, 15);
      c.bezierCurveTo(-2, 11, -4, 7, -2, 3);
      c.closePath();
      c.fill();

      // Helper for recurved lethal viper fangs & serrated teeth
      const drawFang = (fx, fy, dxTip, dyTip, baseW, col0 = "#FFFFF6", col1 = "#C2E6D8") => {
        const fg = c.createLinearGradient(fx, fy, fx + dxTip, fy + dyTip);
        fg.addColorStop(0, col0); fg.addColorStop(1, col1);
        c.fillStyle = fg;
        c.beginPath();
        c.moveTo(fx - baseW * 0.5, fy);
        c.bezierCurveTo(
          fx - baseW * 0.45, fy + dyTip * 0.55,
          fx + dxTip * 0.72, fy + dyTip * 0.86,
          fx + dxTip, fy + dyTip
        );
        c.bezierCurveTo(
          fx + baseW * 0.35 + dxTip * 0.28, fy + dyTip * 0.58,
          fx + baseW * 0.50, fy + dyTip * 0.18,
          fx + baseW * 0.50, fy
        );
        c.closePath();
        c.fill();
      };

      // Far-side depth fangs inside the dark maw
      drawFang(56.0, 2.0, -3.5, 11.5, 3.6, "#88B4A4", "#588272");
      drawFang(44.0, 3.0, -2.5, 7.5,  2.8, "#7AA696", "#4C7466");
      drawFang(54.0, 21.0, -1.5, -7.5, 3.0, "#78A494", "#4A7062");

      // 3. Heavy Armored Hinged Lower Jaw (strong protruding spiked chin — ZERO weak overbite!)
      const traceLowerJaw = () => {
        c.beginPath();
        c.moveTo(-14, 9);
        c.bezierCurveTo(4, 24, 30, 31, 62, 27.5);
        c.lineTo(72, 23.5);
        c.lineTo(69, 18.5);
        c.bezierCurveTo(50, 21.5, 24, 17.5, 2, 11.5);
        c.lineTo(-10, 6.5);
        c.closePath();
      };
      const jg = c.createLinearGradient(0, 12, 0, 31);
      jg.addColorStop(0, "#227455");
      jg.addColorStop(0.45, "#0F402E");
      jg.addColorStop(1, "#051912");
      traceLowerJaw();
      c.fillStyle = jg;
      c.fill();
      c.strokeStyle = "rgba(166, 242, 210, 0.44)";
      c.lineWidth = 1.0;
      c.beginPath();
      c.moveTo(18, 24); c.lineTo(36, 26.2); c.lineTo(54, 26); c.lineTo(71, 23.2);
      c.stroke();

      // Gleaming lower jagged teeth curving upward
      drawFang(63.5, 20.5, 1.5,  -8.4, 3.4);
      drawFang(51.5, 20.8, -1.2, -6.5, 2.8);
      drawFang(41.0, 19.6, -1.6, -5.5, 2.5);
      drawFang(31.5, 18.0, -1.6, -4.6, 2.3);

      // 4. Massive Razor-Curved Near Upper Venom Fangs + Serrated Predator Teeth
      drawFang(64.5, 1.0, -5.4, 16.8, 4.9); // Signature giant Basilisk venom fang!
      drawFang(51.0, 2.0, -3.5, 10.6, 3.4); // Secondary venom fang
      drawFang(39.5, 2.6, -2.8, 7.6,  2.8);
      drawFang(30.5, 3.0, -2.2, 6.4,  2.5);
      drawFang(22.5, 3.6, -1.8, 5.2,  2.2);

      // 5. BRUTAL ANGULAR VIPER-DRAGON UPPER SKULL (Flat predatory wedge, chiseled beak-snout, snarling upper lip!)
      const traceSkull = () => {
        c.beginPath();
        c.moveTo(-18, -10.5);
        c.lineTo(6, -16.8);
        c.lineTo(25, -19.0);
        c.lineTo(41, -12.5);
        c.lineTo(64, -9.8);
        c.lineTo(76, -5.2);
        c.lineTo(77.5, -0.5);
        c.lineTo(70, 3.5);
        c.bezierCurveTo(56, 1.2, 42, 4.8, 24, 4.2);
        c.bezierCurveTo(10, 3.8, -4, 11.5, -18, 9.5);
        c.closePath();
      };

      const skG = c.createLinearGradient(0, -19, 0, 10);
      skG.addColorStop(0, "#4CC890");
      skG.addColorStop(0.26, "#20805B");
      skG.addColorStop(0.65, "#0D4230");
      skG.addColorStop(1, "#051C14");
      traceSkull();
      c.fillStyle = skG;
      c.fill();

      c.save();
      traceSkull();
      c.clip();
      // Top caustic-lit armor bevel along crown & snout bridge
      c.fillStyle = "rgba(176, 252, 220, 0.34)";
      c.beginPath();
      c.moveTo(-12, -10.5); c.lineTo(25, -18.6); c.lineTo(41, -12.2); c.lineTo(66, -9.2);
      c.lineTo(58, -5.8); c.lineTo(35, -7.8); c.lineTo(14, -10.5);
      c.closePath(); c.fill();

      // Deep shadow under cheekbone & snarling upper lip
      c.fillStyle = "rgba(3, 18, 12, 0.58)";
      c.beginPath();
      c.moveTo(-18, 1); c.lineTo(16, -2.5); c.lineTo(52, -0.5); c.lineTo(78, 1); c.lineTo(78, 11); c.lineTo(-18, 12);
      c.closePath(); c.fill();

      // Heavy angular viper-dragon head armor scutes
      c.strokeStyle = "rgba(168, 248, 214, 0.36)";
      c.lineWidth = 1.0;
      c.beginPath();
      c.moveTo(6, -15);  c.lineTo(-2, -3); c.lineTo(10, 4);
      c.moveTo(16, -16); c.lineTo(11, -6); c.lineTo(24, -1);
      c.moveTo(41, -12); c.lineTo(48, -5); c.lineTo(64, -3);
      c.stroke();

      // Fierce flared slit nostril near chiseled snout tip
      c.fillStyle = "#03100B";
      c.beginPath();
      c.moveTo(62, -6.2); c.lineTo(68.5, -5.4); c.lineTo(65.5, -3.2); c.lineTo(60.5, -4.4);
      c.closePath(); c.fill();
      c.strokeStyle = "rgba(194, 252, 226, 0.68)";
      c.lineWidth = 0.85;
      c.beginPath(); c.moveTo(61, -6.8); c.lineTo(69, -5.8); c.stroke();
      c.restore();

      // Wet specular emerald-white ridge highlight along skull & snout crest
      c.strokeStyle = "rgba(210, 255, 236, 0.90)";
      c.lineWidth = 1.45;
      c.beginPath();
      c.moveTo(-16, -10.2); c.lineTo(6, -16.7); c.lineTo(25, -18.9);
      c.lineTo(41, -12.4); c.lineTo(64, -9.7); c.lineTo(75.8, -5.1);
      c.stroke();

      // 6. KILLER MOLTEN-GOLD VERTICAL-SLIT EYE UNDER A BRUTAL ANGRY SLANTED BROW RIDGE!
      const ex = 28.5, ey = -8.2;
      const eHalo = c.createRadialGradient(ex, ey, 1.0, ex, ey, 14.5);
      eHalo.addColorStop(0, "rgba(255, 238, 96, 0.96)");
      eHalo.addColorStop(0.40, "rgba(250, 144, 22, 0.50)");
      eHalo.addColorStop(1, "rgba(224, 72, 6, 0)");
      c.fillStyle = eHalo;
      c.beginPath(); c.arc(ex, ey, 14.5, 0, Math.PI * 2); c.fill();

      // Deep black angular recessed eye socket slanted AGGRESSIVELY DOWNWARD toward nose!
      c.fillStyle = "#030B08";
      c.beginPath();
      c.moveTo(ex - 8.5, ey - 3.6);
      c.lineTo(ex + 8.0, ey + 1.4);
      c.lineTo(ex + 2.5, ey + 4.4);
      c.lineTo(ex - 6.8, ey + 2.2);
      c.closePath(); c.fill();

      // Burning molten amber-gold predator iris + razor-thin vertical killer slit pupil
      c.save();
      c.beginPath();
      c.moveTo(ex - 6.8, ey - 2.4);
      c.lineTo(ex + 6.4, ey + 1.2);
      c.lineTo(ex + 1.8, ey + 3.4);
      c.lineTo(ex - 5.2, ey + 1.4);
      c.closePath();
      const irG = c.createRadialGradient(ex, ey + 0.2, 0.6, ex, ey + 0.2, 6.2);
      irG.addColorStop(0, "#FFFBB8");
      irG.addColorStop(0.48, "#FFC824");
      irG.addColorStop(1, "#D85208");
      c.fillStyle = irG;
      c.fill();
      c.clip();
      c.fillStyle = "#0A0300";
      c.beginPath();
      c.moveTo(ex + 0.4, ey - 3.2);
      c.quadraticCurveTo(ex + 1.6, ey + 0.2, ex + 0.4, ey + 3.8);
      c.quadraticCurveTo(ex - 0.8, ey + 0.2, ex + 0.4, ey - 3.2);
      c.closePath(); c.fill();
      c.restore();

      // Heavy protruding jagged armored brow-horn shelf slamming down over the eye!
      c.fillStyle = "#165C42";
      c.beginPath();
      c.moveTo(ex - 11.5, ey - 5.8);
      c.lineTo(ex - 2.0, ey - 4.4);
      c.lineTo(ex + 9.2, ey + 0.8);
      c.lineTo(ex + 6.5, ey + 2.2);
      c.lineTo(ex - 9.8, ey - 2.8);
      c.closePath(); c.fill();
      c.strokeStyle = "rgba(204, 255, 232, 0.90)";
      c.lineWidth = 1.2;
      c.beginPath();
      c.moveTo(ex - 11.2, ey - 5.6); c.lineTo(ex - 2.0, ey - 4.3); c.lineTo(ex + 9.0, ey + 0.7);
      c.stroke();

      return hc;
    })(),
    kelpFrames: (() => {
      // 12-frame undulating underwater kelp ribbon (52x110) — anchored cleanly at bottom center
      const frames = [];
      for (let f = 0; f < 12; f++) {
        const ph = (f / 12) * Math.PI * 2;
        const kc = document.createElement("canvas");
        kc.width = 52; kc.height = 110;
        const c = kc.getContext("2d");
        const cx0 = 26, by = 109, kh = 96;
        const steps = 16;
        const lPts = [], rPts = [], mPts = [];
        for (let i = 0; i <= steps; i++) {
          const u = i / steps;
          const sway = Math.sin(ph - u * 2.4) * (u * u * 11.5) + Math.sin(ph * 2 - u * 1.4) * (u * u * 2.2);
          const px = cx0 + sway;
          const py = by - u * kh;
          const hw = (1 - u) * (4.1 + 2.3 * Math.sin(u * Math.PI)) + 0.35;
          mPts.push([px, py]);
          lPts.push([px - hw, py]);
          rPts.push([px + hw, py]);
        }
        const kg = c.createLinearGradient(cx0, by, cx0, by - kh);
        kg.addColorStop(0, "rgba(5, 36, 25, 0.90)");
        kg.addColorStop(0.55, "rgba(12, 66, 46, 0.84)");
        kg.addColorStop(1, "rgba(38, 138, 96, 0.68)");
        c.fillStyle = kg;
        c.beginPath();
        c.moveTo(lPts[0][0], lPts[0][1]);
        for (let i = 1; i <= steps; i++) c.lineTo(lPts[i][0], lPts[i][1]);
        for (let i = steps; i >= 0; i--) c.lineTo(rPts[i][0], rPts[i][1]);
        c.closePath();
        c.fill();
        // Luminous aqua central midrib catching underwater sunbeams
        c.strokeStyle = "rgba(136, 238, 192, 0.34)";
        c.lineWidth = 0.85;
        c.beginPath();
        c.moveTo(mPts[0][0], mPts[0][1]);
        for (let i = 1; i <= steps; i++) c.lineTo(mPts[i][0], mPts[i][1]);
        c.stroke();
        frames.push(kc);
      }
      return frames;
    })(),
    lakeFishFrames: (() => {
      // 8-frame sleek Black Lake silver-emerald fish swimming right (+X)
      const frames = [];
      for (let f = 0; f < 8; f++) {
        const ph = (f / 8) * Math.PI * 2;
        const fc = document.createElement("canvas");
        fc.width = 44; fc.height = 24;
        const c = fc.getContext("2d");
        const cx0 = 22, cy0 = 12;
        const pts = [], ws = [];
        for (let i = 0; i <= 10; i++) {
          const u = i / 10;
          const x = 12.0 - u * 23.0;
          const y = Math.sin(ph - u * 3.2) * (u * u * 2.8);
          const hw = Math.sin(Math.pow(u, 0.72) * Math.PI) * 3.3 + (1 - u) * 0.55;
          pts.push([cx0 + x, cy0 + y]);
          ws.push(Math.max(0.65, hw));
        }
        // Dorsal fin
        const dx = pts[4][0], dy = pts[4][1];
        c.fillStyle = "rgba(72, 186, 140, 0.62)";
        c.beginPath();
        c.moveTo(dx + 2.0, dy - 2.6);
        c.lineTo(dx - 3.6, dy - 6.0);
        c.lineTo(dx - 5.2, dy - 2.0);
        c.closePath(); c.fill();
        // Forked caudal tail fin
        const tx = pts[10][0], ty = pts[10][1];
        const tSway = Math.sin(ph - 3.6) * 3.6;
        c.fillStyle = "rgba(116, 224, 178, 0.66)";
        c.beginPath();
        c.moveTo(tx + 0.5, ty);
        c.lineTo(tx - 6.6, ty - 4.0 + tSway * 0.5);
        c.lineTo(tx - 3.8, ty + tSway * 0.35);
        c.lineTo(tx - 6.6, ty + 4.0 + tSway * 0.5);
        c.closePath(); c.fill();
        // Streamlined silver-emerald fish body
        const bg = c.createLinearGradient(cx0, cy0 - 3.5, cx0, cy0 + 3.5);
        bg.addColorStop(0, "rgba(182, 250, 222, 0.84)");
        bg.addColorStop(0.50, "rgba(56, 152, 114, 0.82)");
        bg.addColorStop(1, "rgba(14, 62, 44, 0.86)");
        c.fillStyle = bg;
        c.beginPath();
        c.moveTo(pts[0][0], pts[0][1] - ws[0] * 0.3);
        for (let i = 1; i <= 10; i++) c.lineTo(pts[i][0], pts[i][1] - ws[i]);
        for (let i = 10; i >= 0; i--) c.lineTo(pts[i][0], pts[i][1] + ws[i]);
        c.closePath(); c.fill();
        // Subtle silver flank highlight
        c.strokeStyle = "rgba(226, 255, 244, 0.58)";
        c.lineWidth = 0.7;
        c.beginPath();
        c.moveTo(pts[1][0], pts[1][1] - 0.8);
        c.lineTo(pts[6][0], pts[6][1] - 0.6);
        c.stroke();
        frames.push(fc);
      }
      return frames;
    })(),
    buckbeakFrames: (() => {
      // 24-frame 3D-projected Hippogriff Buckbeak (188x140, facing RIGHT +X):
      //   ZERO seagull vibes: massive storm-slate dappled horse hindquarters (muscular thigh, hock, black hooves & thick waving horse tail),
      //   layered feathered silver-white eagle chest & neck-ruff hackles, swept-back Hippogriff ear-tufts, steep hooked amber eagle beak,
      //   scaled ochre eagle forelegs with curved black talons, and broad barred dark-slate & silver raptor wings (7 slotted primaries)!
      //   Frames 0..15: Powerful asymmetric eagle-hippogriff wingbeat; Frames 16..23: Majestic dihedral soaring glide!
      const frames = [];
      const proj = (x, y, z) => [x - 0.32 * z, -y + 0.25 * z];

      for (let f = 0; f < 24; f++) {
        const isGlide = f >= 16;
        let elev, tipFlex, bend, sweep, ph;
        if (!isGlide) {
          const u = f / 16;
          ph = u * Math.PI * 2;
          if (u < 0.45) {
            const s = u / 0.45;
            const e = 0.5 - 0.5 * Math.cos(s * Math.PI);
            elev = 0.74 - e * 1.32;
            tipFlex = 0.30 * Math.sin(s * Math.PI);
            bend = 0.05 * (1 - Math.sin(s * Math.PI));
            sweep = -0.22 + e * 0.58;
          } else {
            const s = (u - 0.45) / 0.55;
            const e = 0.5 - 0.5 * Math.cos(s * Math.PI);
            elev = -0.58 + e * 1.32;
            tipFlex = -0.42 * Math.sin(s * Math.PI);
            bend = 0.36 * Math.sin(s * Math.PI);
            sweep = 0.36 - e * 0.58;
          }
        } else {
          const g = (f - 16) / 8;
          ph = g * Math.PI * 2;
          elev = 0.20 + 0.04 * Math.sin(ph);
          tipFlex = 0.14 + 0.03 * Math.cos(ph);
          bend = 0.04;
          sweep = 0.06 + 0.025 * Math.sin(ph);
        }

        const bob = isGlide ? Math.sin(ph) * 0.7 : -Math.sin(elev) * 2.1;
        const fc = document.createElement("canvas");
        fc.width = 188; fc.height = 140;
        const c = fc.getContext("2d");
        c.translate(96, 74 + bob);
        c.lineCap = "round"; c.lineJoin = "round";

        // Soft golden morning backlight aura behind Buckbeak
        const au = c.createRadialGradient(2, -4, 4, 2, -4, 58);
        au.addColorStop(0, "rgba(255, 252, 224, 0.38)");
        au.addColorStop(0.50, "rgba(255, 226, 134, 0.14)");
        au.addColorStop(1, "rgba(246, 194, 82, 0)");
        c.fillStyle = au;
        c.beginPath(); c.arc(2, -4, 58, 0, Math.PI * 2); c.fill();

        const drawRaptorWing = (side) => {
          const isNear = side > 0;
          const sh3 = [7.5, 4.5, side * 5.0];
          const L1 = 23.0;
          const wr3 = [
            sh3[0] + 1.5 + sweep * 4.5,
            sh3[1] + Math.sin(elev) * L1,
            sh3[2] + side * Math.cos(elev) * L1,
          ];
          const L2 = 29.0 * (1 - bend * 0.20);
          const oElev = elev + tipFlex;
          const tip3 = [
            wr3[0] - 10.5 - bend * 7.5 + sweep * 2.5,
            wr3[1] + Math.sin(oElev) * L2,
            wr3[2] + side * Math.cos(oElev) * L2,
          ];
          const rootB3 = [-13.0, 2.0, side * 4.2];
          const midB3 = [wr3[0] - 19.5, wr3[1] - 2.2, wr3[2] * 0.86];

          const [shX, shY] = proj(sh3[0], sh3[1], sh3[2]);
          const [wrX, wrY] = proj(wr3[0], wr3[1], wr3[2]);
          const [tipX, tipY] = proj(tip3[0], tip3[1], tip3[2]);
          const [rbX, rbY] = proj(rootB3[0], rootB3[1], rootB3[2]);
          const [mbX, mbY] = proj(midB3[0], midB3[1], midB3[2]);

          // A. 7 Broad slotted eagle primary flight feathers (silver base -> storm grey -> dark charcoal tips!)
          const nPrim = 7;
          for (let i = nPrim - 1; i >= 0; i--) {
            const u = i / (nPrim - 1);
            const bx3 = wr3[0] - 1.5 - u * 8.5;
            const by3 = wr3[1] - u * 1.4;
            const bz3 = wr3[2] * (1 - u * 0.14);
            const flen = L2 * (1.03 - u * 0.28);
            const felev = oElev - u * 0.14 * (elev >= 0 ? 1.0 : -0.45);
            const fx3 = wr3[0] - 10.5 - bend * 7.5 - u * 13.5 + sweep * (2.5 - u * 1.6);
            const fy3 = wr3[1] + Math.sin(felev) * flen * (1 - u * 0.16);
            const fz3 = wr3[2] + side * Math.cos(felev) * flen * (1 - u * 0.24);

            const [pbX, pbY] = proj(bx3, by3, bz3);
            const [pfX, pfY] = proj(fx3, fy3, fz3);
            const dx = pfX - pbX, dy = pfY - pbY;
            const ln = Math.hypot(dx, dy) || 1;
            const nx = -dy / ln, ny = dx / ln;
            const fw = (isNear ? 3.45 : 2.90) - u * 0.26;

            const fg = c.createLinearGradient(pbX, pbY, pfX, pfY);
            if (isNear) {
              fg.addColorStop(0.0, "#D6DFE6");
              fg.addColorStop(0.42, "#73808F");
              fg.addColorStop(0.82, "#38424F");
              fg.addColorStop(1.0, "#232A35");
            } else {
              fg.addColorStop(0.0, "#A3B0BC");
              fg.addColorStop(0.55, "#546170");
              fg.addColorStop(1.0, "#262E3A");
            }
            c.fillStyle = fg;
            c.beginPath();
            c.moveTo(pbX + nx * fw * 0.48, pbY + ny * fw * 0.48);
            c.quadraticCurveTo(pbX + dx * 0.55 + nx * fw, pbY + dy * 0.55 + ny * fw, pfX, pfY);
            c.quadraticCurveTo(pbX + dx * 0.55 - nx * fw, pbY + dy * 0.55 - ny * fw, pbX - nx * fw * 0.48, pbY - ny * fw * 0.48);
            c.closePath();
            c.fill();
          }

          // B. Broad dark-slate & silver raptor wing deck (heavy coverts, zero flat gull triangle!)
          const dg = c.createLinearGradient(shX, shY, mbX, mbY);
          if (isNear) {
            dg.addColorStop(0.0, "#EDF1F4");
            dg.addColorStop(0.40, "#8B98A8");
            dg.addColorStop(1.0, "#3F4B5A");
          } else {
            dg.addColorStop(0.0, "#B8C3CE");
            dg.addColorStop(0.50, "#606E7E");
            dg.addColorStop(1.0, "#303A48");
          }
          c.fillStyle = dg;
          c.beginPath();
          c.moveTo(shX, shY);
          c.quadraticCurveTo((shX + wrX) * 0.5 + 1.5, (shY + wrY) * 0.5 - 1.5, wrX, wrY);
          c.quadraticCurveTo((wrX + mbX) * 0.5, (wrY + mbY) * 0.5, mbX, mbY);
          c.quadraticCurveTo((mbX + rbX) * 0.5, (mbY + rbY) * 0.5 + 2.0, rbX, rbY);
          c.closePath();
          c.fill();

          if (isNear) {
            // Subtle darker raptor covert barring
            c.strokeStyle = "rgba(32, 40, 50, 0.36)";
            c.lineWidth = 1.0;
            c.beginPath();
            c.moveTo(shX - 3, shY + 2.2);
            c.quadraticCurveTo((shX + wrX) * 0.5 - 4, (shY + wrY) * 0.5 + 3.2, (wrX + mbX) * 0.5, (wrY + mbY) * 0.5);
            c.stroke();
            // Warm dawn sunlight rim along leading wing edge
            c.strokeStyle = "rgba(255, 250, 214, 0.94)";
            c.lineWidth = 1.3;
            c.beginPath();
            c.moveTo(shX, shY);
            c.quadraticCurveTo((shX + wrX) * 0.5 + 1.5, (shY + wrY) * 0.5 - 1.5, wrX, wrY);
            c.quadraticCurveTo((wrX + tipX) * 0.5, (wrY + tipY) * 0.5 - 0.8, tipX, tipY);
            c.stroke();
          }
        };

        // 1. FAR WING (behind body)
        drawRaptorWing(-1);

        // 2. THICK FLOWING EQUINE HORSE TAIL (waving smoothly behind muscular rump!)
        const tw1 = Math.sin(ph - 1.0) * 3.0;
        const tw2 = Math.sin(ph - 2.2) * 4.6;
        const tailG = c.createLinearGradient(-22, 2, -52, 16);
        tailG.addColorStop(0, "#4B5664"); tailG.addColorStop(0.55, "#788594"); tailG.addColorStop(1, "#D0D9E2");
        c.fillStyle = tailG;
        c.beginPath();
        c.moveTo(-23, 1.2);
        c.bezierCurveTo(-33, 0.4 + tw1 * 0.4, -44, 6.2 + tw1, -52, 14.8 + tw2);
        c.bezierCurveTo(-43, 13.8 + tw2 * 0.8, -38, 11.8 + tw1, -44, 18.6 + tw2);
        c.bezierCurveTo(-35, 14.5 + tw1 * 0.8, -29, 9.8 + tw1 * 0.5, -21, 6.4);
        c.closePath();
        c.fill();

        // 3. FAR HIND HORSE LEG + BLACK HOOF
        const legSw = Math.sin(ph) * (1.2 ? (isGlide ? 1.2 : 2.6) : 2.6);
        c.fillStyle = "#505C6B";
        c.beginPath();
        c.moveTo(-17, 4.5);
        c.bezierCurveTo(-20, 10.6, -27, 13.6, -31 + legSw * 0.6, 18.8);
        c.lineTo(-36 + legSw, 23.0);
        c.lineTo(-33.0 + legSw, 24.6);
        c.lineTo(-27.2 + legSw * 0.6, 19.8);
        c.bezierCurveTo(-22.5, 14.6, -14.5, 11.6, -11.0, 6.2);
        c.closePath(); c.fill();
        c.fillStyle = "#1B1E24";
        c.beginPath();
        c.moveTo(-34.4 + legSw, 21.8); c.lineTo(-37.2 + legSw, 23.2);
        c.lineTo(-34.0 + legSw, 25.1); c.lineTo(-32.0 + legSw, 23.5);
        c.closePath(); c.fill();

        // 4. FAR EAGLE FORELEG (golden-ochre scaled leg tucked under chest)
        c.fillStyle = "#AC7B2E";
        c.beginPath();
        c.moveTo(11, 4.5); c.lineTo(16.2, 11.5); c.lineTo(13.6, 16.6);
        c.lineTo(10.8, 15.6); c.lineTo(12.8, 11.2); c.lineTo(8.0, 5.5);
        c.closePath(); c.fill();

        // 5. TWO-TONE HIPPOGRIFF BODY: Muscular storm-grey dappled horse rear + proud silver-white feathered eagle front!
        const nkY = isGlide ? -0.8 : -1.5 + Math.sin(ph + 0.5) * 1.1;
        const bodyG = c.createLinearGradient(-25, -4, 32, 4);
        bodyG.addColorStop(0.0, "#5B6978");
        bodyG.addColorStop(0.46, "#8391A0");
        bodyG.addColorStop(0.65, "#DDE5EC");
        bodyG.addColorStop(1.0, "#FDFBF2");
        c.fillStyle = bodyG;
        c.beginPath();
        c.moveTo(-24.0, 2.4);
        c.bezierCurveTo(-26.0, -2.6, -19.5, -6.8, -10.5, -6.0);
        c.bezierCurveTo(-3.2, -5.2, 3.5, -6.2, 9.2, -8.6);
        c.bezierCurveTo(15.2, -11.6 + nkY * 0.5, 19.6, -17.0 + nkY, 25.6, -16.0 + nkY);
        // Distinctive swept-back Buckbeak Hippogriff ear-tufts!
        c.lineTo(18.0, -19.6 + nkY);
        c.lineTo(22.4, -15.0 + nkY);
        c.bezierCurveTo(26.6, -15.4 + nkY, 30.0, -14.2 + nkY, 32.0, -11.8 + nkY);
        c.bezierCurveTo(30.0, -9.2 + nkY, 27.0, -8.2 + nkY, 23.6, -7.2 + nkY);
        c.bezierCurveTo(21.6, -4.0 + nkY * 0.5, 22.0, 1.6, 18.0, 6.0);
        c.bezierCurveTo(12.2, 9.4, 4.4, 9.0, -4.0, 8.0);
        c.bezierCurveTo(-11.8, 7.4, -19.8, 8.4, -24.0, 2.4);
        c.closePath();
        c.fill();

        // Layered feathered eagle neck-ruff collar separating silver eagle front from grey dappled horse barrel!
        c.fillStyle = "rgba(244, 248, 252, 0.88)";
        c.beginPath();
        c.moveTo(11.5, -7.8 + nkY * 0.3);
        c.lineTo(6.2, -4.2); c.lineTo(9.4, -1.6); c.lineTo(4.6, 1.8);
        c.lineTo(8.8, 3.8);  c.lineTo(5.6, 7.2); c.lineTo(13.8, 6.8);
        c.bezierCurveTo(17.2, 3.5, 18.0, -2.5, 15.5, -7.0 + nkY * 0.3);
        c.closePath();
        c.fill();

        // Subtle dappled-grey horse flank spots (classic Buckbeak grey-dapple coat!)
        c.fillStyle = "rgba(224, 232, 240, 0.30)";
        [[-14, -1.5, 2.2], [-18, 2.2, 2.0], [-10, 2.6, 1.8], [-6, -1.0, 1.7]].forEach(([dx0, dy0, dr]) => {
          c.beginPath(); c.arc(dx0, dy0, dr, 0, Math.PI * 2); c.fill();
        });

        // Heavy steep-hooked golden-amber eagle beak + fierce orange-amber raptor eye
        c.fillStyle = "#E4A632";
        c.strokeStyle = "#3B2810"; c.lineWidth = 0.85;
        c.beginPath();
        c.moveTo(29.6, -13.8 + nkY);
        c.bezierCurveTo(35.0, -14.0 + nkY, 38.6, -11.4 + nkY, 38.0, -7.4 + nkY);
        c.bezierCurveTo(35.2, -9.2 + nkY, 32.2, -9.2 + nkY, 29.4, -9.0 + nkY);
        c.closePath();
        c.fill(); c.stroke();
        // Fierce orange-amber eye under dark eagle brow
        c.fillStyle = "#F58E18";
        c.beginPath(); c.arc(27.2, -12.1 + nkY, 1.48, 0, Math.PI * 2); c.fill();
        c.fillStyle = "#160E08";
        c.beginPath(); c.arc(27.4, -12.1 + nkY, 0.72, 0, Math.PI * 2); c.fill();
        c.strokeStyle = "#4A525C"; c.lineWidth = 0.85;
        c.beginPath(); c.moveTo(24.8, -13.4 + nkY); c.lineTo(29.2, -12.8 + nkY); c.stroke();

        // 6. NEAR HIND HORSE LEG + CRISP HOCK + BLACK EQUINE HOOF
        c.fillStyle = "#728090";
        c.beginPath();
        c.moveTo(-14.5, 4.2);
        c.bezierCurveTo(-16.5, 11.4, -22.5, 15.0, -25.5 - legSw * 0.5, 20.8);
        c.lineTo(-30.4 - legSw * 0.8, 26.2);
        c.lineTo(-27.2 - legSw * 0.8, 27.8);
        c.lineTo(-21.0 - legSw * 0.5, 21.8);
        c.bezierCurveTo(-16.8, 16.2, -10.0, 12.2, -7.2, 5.8);
        c.closePath(); c.fill();
        c.fillStyle = "#171A20";
        c.beginPath();
        c.moveTo(-29.0 - legSw * 0.8, 24.8); c.lineTo(-31.8 - legSw * 0.8, 26.4);
        c.lineTo(-28.6 - legSw * 0.8, 28.4); c.lineTo(-26.4 - legSw * 0.8, 26.6);
        c.closePath(); c.fill();

        // 7. NEAR EAGLE FORELEG + 3 SPREAD CURVED BLACK TALONS!
        c.fillStyle = "#DDA23C";
        c.beginPath();
        c.moveTo(8.8, 5.2); c.lineTo(14.0, 13.0); c.lineTo(11.2, 18.8);
        c.lineTo(8.2, 17.8); c.lineTo(10.5, 12.6); c.lineTo(5.6, 6.2);
        c.closePath(); c.fill();
        c.strokeStyle = "#1E1914"; c.lineWidth = 1.25;
        [[15.6, 19.8], [12.0, 22.0], [7.6, 20.6]].forEach(([tx, ty]) => {
          c.beginPath();
          c.moveTo(10.0, 18.0);
          c.quadraticCurveTo((10.0 + tx) * 0.5, (18.0 + ty) * 0.5 - 1.1, tx, ty);
          c.stroke();
        });

        // 8. NEAR RAPTOR WING (foreground)
        drawRaptorWing(+1);

        // Dawn sun rim highlight across eagle crown & horse back
        c.strokeStyle = "rgba(255, 252, 216, 0.86)";
        c.lineWidth = 1.05;
        c.beginPath();
        c.moveTo(22.4, -15.0 + nkY);
        c.quadraticCurveTo(27.2, -15.6 + nkY, 31.8, -12.0 + nkY);
        c.stroke();

        frames.push(fc);
      }
      return frames;
    })(),
    herbLeaf: (() => {
      const lc = document.createElement("canvas");
      lc.width = 18; lc.height = 18;
      const c = lc.getContext("2d");
      c.translate(9, 9);
      c.rotate(0.35);
      const lg = c.createLinearGradient(0, -6.5, 0, 6.5);
      lg.addColorStop(0, "#D6EE84"); lg.addColorStop(0.55, "#74A842"); lg.addColorStop(1, "#3A6424");
      c.fillStyle = lg;
      c.beginPath();
      c.moveTo(0, -6.5);
      c.bezierCurveTo(4.0, -2.5, 4.0, 2.5, 0, 6.5);
      c.bezierCurveTo(-4.0, 2.5, -4.0, -2.5, 0, -6.5);
      c.closePath(); c.fill();
      c.strokeStyle = "rgba(255, 250, 198, 0.58)"; c.lineWidth = 0.65;
      c.beginPath(); c.moveTo(0, -5.0); c.lineTo(0, 5.5); c.stroke();
      return lc;
    })(),
    dandelionSeed: (() => {
      const dc = document.createElement("canvas");
      dc.width = 20; dc.height = 20;
      const c = dc.getContext("2d");
      c.translate(10, 10);
      const g = c.createRadialGradient(0, -2, 0.4, 0, -2, 8.5);
      g.addColorStop(0, "rgba(255,254,238,0.88)");
      g.addColorStop(0.55, "rgba(255,240,168,0.34)");
      g.addColorStop(1, "rgba(255,240,168,0)");
      c.fillStyle = g; c.beginPath(); c.arc(0, -2, 8.5, 0, Math.PI * 2); c.fill();
      c.strokeStyle = "rgba(255,253,240,0.90)"; c.lineWidth = 0.8;
      for (let a = -3; a <= 3; a++) {
        const ang = -Math.PI * 0.5 + a * 0.34;
        c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(ang) * 5.6, Math.sin(ang) * 5.6); c.stroke();
      }
      c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 5.6); c.stroke();
      c.fillStyle = "#D6B25E"; c.beginPath(); c.ellipse(0, 6.0, 0.9, 1.4, 0, 0, Math.PI * 2); c.fill();
      return dc;
    })(),
    causticRibbon: (() => {
      const cc = document.createElement("canvas");
      cc.width = 160; cc.height = 30;
      const c = cc.getContext("2d");
      const rg = c.createLinearGradient(0, 15, 160, 15);
      rg.addColorStop(0, "rgba(170, 255, 224, 0)");
      rg.addColorStop(0.28, "rgba(182, 255, 228, 0.38)");
      rg.addColorStop(0.52, "rgba(232, 255, 246, 0.62)");
      rg.addColorStop(0.76, "rgba(146, 246, 206, 0.34)");
      rg.addColorStop(1, "rgba(146, 246, 206, 0)");
      c.strokeStyle = rg;
      c.lineWidth = 2.1;
      c.beginPath();
      c.moveTo(6, 16);
      c.bezierCurveTo(46, 6, 114, 24, 154, 14);
      c.stroke();
      c.lineWidth = 1.1;
      c.beginPath();
      c.moveTo(16, 19);
      c.bezierCurveTo(58, 25, 102, 7, 144, 17);
      c.stroke();
      return cc;
    })(),
  };
  return cabDust._wzLiveSprites;
}

function drawWizardAtmosphereOverlay(ctx, w, h, baseKey) {
  const sp = getWizardLiveFxSprites();
  const M = typeof getWizardSceneMetrics === "function"
    ? getWizardSceneMetrics(w, h)
    : {
        cx: w * 0.5, fh: 58, fy: h - 58, archHW: w * 0.40, archTop: 10, px: w * 0.5, py: h - 28,
        gSunX: w * 0.36, gSunY: h * 0.32, gTorchL: [26, h * 0.38], gTorchR: [w - 26, h * 0.38], gCandles: [],
        sSurfaceY: h * 0.10, sSunX: w * 0.42, sTorchL: [26, h * 0.40], sTorchR: [w - 26, h * 0.40],
        rMoonX: w * 0.68, rMoonY: h * 0.18, rDoeX: w * 0.35, rDoeY: h * 0.62,
        hSunX: w * 0.30, hSunY: h * 0.15, hLanternL: [42, h * 0.26], hLanternR: [w - 42, h * 0.26],
      };
  const { cx, fh, fy, archHW, archTop, px, py } = M;
  const t = cabDust.clock;

  const clipWindowArch = (springRatio = 0.45) => {
    const springY = archTop + Math.min((fy - archTop) * springRatio, archHW * 0.96);
    ctx.beginPath();
    ctx.moveTo(cx - archHW, fy);
    ctx.lineTo(cx - archHW, springY);
    ctx.quadraticCurveTo(cx - archHW, archTop + (springY - archTop) * 0.24, cx, archTop);
    ctx.quadraticCurveTo(cx + archHW, archTop + (springY - archTop) * 0.24, cx + archHW, springY);
    ctx.lineTo(cx + archHW, fy);
    ctx.closePath();
    ctx.clip();
  };

  ctx.save();
  ctx.globalCompositeOperation = "screen";

  if (baseKey === "dark") {
    // GRYFFINDOR v185 ULTRA (0 gradient/shadowBlur trong rAF!):
    //   • Mây hoàng hôn trôi trong khung vòm + Khói tàu Hogwarts Express cuộn bay trên Cầu Viaduct
    //   • Phượng hoàng Fawkes 8-frame vỗ cánh lượn thật + Tia nắng ráng chiều + 8 Nến Bay bồng bềnh nổi thật + Golden Snitch + Sóng vàng Hồ Đen!
    const uG = M.unit || 1;
    ctx.save();
    clipWindowArch(0.42);
    ctx.globalCompositeOperation = "source-over";
    for (let i = 0; i < 2; i++) {
      const span = archHW * 2.5;
      const cx0 = (cx - archHW * 1.25) + (((t * (4.2 + i * 2.0) + i * span * 0.54) % span));
      const cy0 = fy * (0.17 + i * 0.11);
      ctx.globalAlpha = 0.54;
      ctx.drawImage(sp.cloudTwilight, cx0 - 94, cy0 - 38, 188, 82);
    }

    // 1. Khói tàu Hogwarts Express cuộn bay ngược về bên trái dọc Cầu Viaduct!
    if (M.gTrainSmokeX && M.gTrainSmokeY) {
      for (let i = 0; i < 4; i++) {
        const pr = ((t * 0.24) + i * 0.25) % 1;
        const sx0 = M.gTrainSmokeX - pr * (64 * uG) + Math.sin(t * 1.5 + i * 2.1) * 2.2;
        const sy0 = M.gTrainSmokeY - pr * (22 * uG) - Math.sin(pr * Math.PI) * (5 * uG);
        const sSz = (9 + pr * 22) * uG;
        ctx.globalAlpha = Math.sin(pr * Math.PI) * 0.58;
        ctx.drawImage(sp.trainSmoke, sx0 - sSz * 0.5, sy0 - sSz * 0.5, sSz, sSz);
      }
    }

    // 2. Phượng hoàng Fawkes 24-frame (3D-projected sải cánh & lượn mượt qua vòm hoàng hôn Hogwarts, đổi chiều ngoài khung clip không giật lật!)
    {
      const passDur = 15.5;
      const passIdx = Math.floor((t + 3.2) / passDur);
      const p = ((t + 3.2) % passDur) / passDur;
      const dir = passIdx % 2 === 0 ? 1 : -1;
      const span = archHW * 2.52;
      const fwkX = dir > 0 ? (cx - span * 0.5 + p * span) : (cx + span * 0.5 - p * span);
      const fwkY = fy * 0.255 - Math.sin(p * Math.PI) * (fy * 0.042) + Math.sin(p * Math.PI * 3.0) * (fy * 0.020);
      const dyDp = -Math.cos(p * Math.PI) * Math.PI * (fy * 0.042) + Math.cos(p * Math.PI * 3.0) * Math.PI * 3.0 * (fy * 0.020);
      const pitch = Math.max(-0.20, Math.min(0.20, Math.atan2(dyDp, span) * 1.15));

      // Cadence: 3 smooth majestic wingbeats (62%) -> soaring dihedral glide (38%)
      const phrase = (t * 0.21) % 1;
      let fIdx;
      if (phrase < 0.62) {
        const beatU = ((phrase / 0.62) * 3) % 1;
        fIdx = Math.floor(beatU * 16) % 16;
      } else {
        const glideU = (phrase - 0.62) / 0.38;
        fIdx = 16 + (Math.floor(glideU * 8) % 8);
      }

      // 6 glowing phoenix ember sparks trailing softly behind the tail ribbons
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      for (let ei = 0; ei < 6; ei++) {
        const ep = ((t * 0.62) + ei * 0.1667) % 1;
        const ex0 = fwkX - dir * (18 + ep * 38) * uG + Math.sin(t * 3.0 + ei * 2.1) * 2.8;
        const ey0 = fwkY + (2 + ep * 12) * uG + Math.cos(t * 2.5 + ei) * 2.0;
        const eSz = (6.8 - ep * 3.6) * uG;
        ctx.globalAlpha = Math.sin(ep * Math.PI) * 0.66;
        ctx.drawImage(sp.candleGlow, ex0 - eSz * 0.5, ey0 - eSz * 0.5, eSz, eSz);
      }
      ctx.restore();

      const fW = 90 * uG;
      const fH = 68.7 * uG;
      ctx.save();
      ctx.translate(fwkX, fwkY);
      ctx.scale(dir, 1);
      ctx.rotate(pitch);
      ctx.globalAlpha = 0.96;
      ctx.drawImage(sp.fawkesFrames[fIdx], -fW * 0.5, -fH * 0.5, fW, fH);
      ctx.restore();
    }

    // 3. Đốm phản quang vàng lấp lánh trên mặt Hồ Đen (nhấp nhô khớp sóng thật!)
    ctx.globalCompositeOperation = "screen";
    for (let i = 0; i < 8; i++) {
      const tw = Math.max(0, Math.sin(t * (1.8 + (i % 3) * 0.55) + i * 2.3));
      if (tw < 0.22) continue;
      const gx = cx + Math.sin(i * 2.6 + t * 0.35) * (archHW * 0.48);
      const gy = fy * 0.855 + ((i + 0.45) / 8) * (fy * 0.125);
      ctx.globalAlpha = tw * 0.56;
      ctx.strokeStyle = "#FFE8A0";
      ctx.lineWidth = 0.95;
      ctx.beginPath(); ctx.moveTo(gx - 7, gy); ctx.lineTo(gx + 7, gy); ctx.stroke();
    }
    for (let s = 0; s < 3; s++) {
      const spTw = Math.pow(Math.max(0, Math.sin(t * (1.5 + s * 0.42) + s * 2.0)), 4);
      if (spTw < 0.08) continue;
      const gx = cx + (s - 1) * (archHW * 0.26) + Math.sin(t * 0.6 + s) * 6;
      const gy = fy * 0.875 + (s % 2) * (fy * 0.06);
      const gSz = (8 + spTw * 8) * uG;
      ctx.globalAlpha = spTw * 0.88;
      ctx.drawImage(sp.wzGlintGold, gx - gSz * 0.5, gy - gSz * 0.5, gSz, gSz);
    }
    ctx.restore();

    // 4. Tia nắng hoàng hôn Volumetric thở nhịp
    const sunCycle = (t / 12.0) * Math.PI * 2;
    [-0.14, 0.12].forEach((off, idx) => {
      const pulse = 0.45 + 0.55 * Math.sin(sunCycle + idx * 2.4);
      const tx = cx + archHW * off + Math.sin(sunCycle * 0.5 + idx) * 14;
      const ang = Math.atan2(fy - M.gSunY, tx - M.gSunX) - Math.PI * 0.5;
      const len = Math.hypot(tx - M.gSunX, fy - M.gSunY);
      ctx.save();
      ctx.translate(M.gSunX, M.gSunY);
      ctx.rotate(ang);
      ctx.globalAlpha = pulse * 0.44;
      ctx.drawImage(sp.beamGold, -76, 0, 152, len);
      ctx.restore();
    });

    // 5. 8 CÂY NẾN BAY ĐẠI SẢNH ĐƯỜNG BỒNG BỀNH NỔI THẬT 60FPS (thân nến + ngọn lửa 4-frame + hào quang bất đối xứng!)
    const candles = M.gCandles || [];
    for (let i = 0; i < candles.length; i++) {
      const [ccx, ccy, csc, phase] = candles[i];
      const bobY = Math.sin(t * (1.15 + (i % 3) * 0.24) + phase) * (4.2 * csc);
      const swayX = Math.cos(t * (0.72 + (i % 2) * 0.18) + phase) * (1.4 * csc);
      const lx = ccx + swayX;
      const ly = ccy + bobY;
      const flk = 0.54 + 0.28 * Math.sin(t * (4.8 + (i % 3) * 1.1) + phase) + 0.18 * Math.cos(t * 2.3 + i * 1.7);
      const fIdx = Math.floor((t * (5.2 + (i % 3) * 1.3) + phase) * 4) % 4;

      // Hào quang lửa (screen blend)
      const glowSz = (26 + flk * 11) * csc;
      ctx.globalAlpha = 0.46 + flk * 0.34;
      ctx.drawImage(sp.candleGlow, lx - glowSz * 0.5, (ly - 9.2 * csc) - glowSz * 0.5, glowSz, glowSz);

      // Thân nến & ngọn lửa 4-frame (source-over)
      ctx.save();
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 0.96;
      const wW = 14 * csc, wH = 31 * csc;
      ctx.drawImage(sp.candleWax, lx - wW * 0.5, ly - wH * 0.42, wW, wH);
      const flW = 14 * csc, flH = 17 * csc;
      ctx.drawImage(sp.candleFlameFrames[fIdx], lx - flW * 0.5, (ly - 7.5 * csc) - flH * 0.78, flW, flH);
      ctx.restore();
    }

    // 6. Hai ngọn đuốc tường Đại Sảnh Đường lập lòe hữu cơ
    [M.gTorchL, M.gTorchR].forEach(([tx, ty], idx) => {
      const flk = 0.52 + 0.30 * Math.sin(t * 6.9 + idx * 2.7) + 0.18 * Math.sin(t * 13.4 + idx);
      const sz = 56 + flk * 20;
      ctx.globalAlpha = 0.44 + flk * 0.30;
      ctx.drawImage(sp.candleGlow, tx - sz * 0.5, (ty - 13) - sz * 0.5, sz, sz);
    });

    // 7. Trái bóng Golden Snitch vàng lượn số 8 nhanh nhẹn
    const snX = cx + Math.sin(t * 0.72) * (archHW * 0.62);
    const snY = fy * 0.38 + Math.sin(t * 1.44) * (fy * 0.11);
    const wingFlap = Math.sin(t * 36) * 0.45;
    ctx.globalAlpha = 0.58;
    ctx.drawImage(sp.candleGlow, snX - 11, snY - 11, 22, 22);
    ctx.save();
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 0.92;
    [-1, 1].forEach((side) => {
      ctx.save();
      ctx.translate(snX + side * 1.6, snY - 0.3);
      ctx.rotate(side * (-0.30 + wingFlap));
      ctx.fillStyle = "rgba(255,253,242,0.90)";
      ctx.beginPath(); ctx.ellipse(side * 2.8, -0.4, 3.0, 1.05, side * -0.15, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });
    ctx.fillStyle = "#F6CA48";
    ctx.beginPath(); ctx.arc(snX, snY, 1.9, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // 8. Hào quang ấm thở dịu trên bệ sàn & thảm nhung Gryffindor
    const pPulse = 0.5 + 0.5 * Math.sin(t * 1.8);
    ctx.globalAlpha = 0.24 + pPulse * 0.18;
    ctx.drawImage(sp.candleGlow, px - 68, py - 24, 136, 48);
  } else if (baseKey === "emerald") {
    // SLYTHERIN v189 ULTRA (0 gradient/shadowBlur trong rAF!):
    //   • Tia nắng khúc xạ lục bảo Volumetric trong cả vòm chính & 2 vòm phụ PC
    //   • Dải Caustics mặt hồ & đáy hồ trôi nhịp sóng + Đàn cá Hồ Đen 8-frame bơi chéo lượn mượt (quay đầu ngoài clip!)
    //   • 4 bụi rong biển tiền cảnh 12-frame uốn lượn mềm + 14 bong bóng nước 2 tầng chiều sâu
    //   • Đuốc lửa lục bảo lập lòe hữu cơ + Mắt Tử xà Basilisk & Đài Tinh Thể thở sáng + Gợn caustic trên sàn đá ướt!
    const uS = M.unit || 1;
    const sMainHW = M.sMainHW || archHW;
    const clipSlyArch = (acx, topY, halfW) => {
      const springY = topY + Math.min((fy - topY) * 0.44, halfW * 0.96);
      ctx.beginPath();
      ctx.moveTo(acx - halfW, fy);
      ctx.lineTo(acx - halfW, springY);
      ctx.quadraticCurveTo(acx - halfW, topY + (springY - topY) * 0.24, acx, topY);
      ctx.quadraticCurveTo(acx + halfW, topY + (springY - topY) * 0.24, acx + halfW, springY);
      ctx.lineTo(acx + halfW, fy);
      ctx.closePath();
      ctx.clip();
    };

    // A. Hiệu ứng tinh tế trong 2 vòm phụ PC (khi màn hình rộng)
    if (M.isWide && M.sSideHW >= 24) {
      const sideArchXs = [cx - sMainHW - M.sSideGap - M.sSideHW, cx + sMainHW + M.sSideGap + M.sSideHW];
      sideArchXs.forEach((scx, sIdx) => {
        ctx.save();
        clipSlyArch(scx, archTop + 26, M.sSideHW);
        const spP = 0.42 + 0.58 * (0.5 + 0.5 * Math.sin(t * 0.72 + sIdx * 2.1));
        ctx.globalAlpha = spP * 0.36;
        ctx.drawImage(sp.beamEmerald, scx - 42 + Math.sin(t * 0.55 + sIdx) * 8, archTop + 20, 84, fy - archTop - 16);
        ctx.globalCompositeOperation = "source-over";
        for (let bi = 0; bi < 3; bi++) {
          const prog = ((t * (0.055 + bi * 0.016)) + bi * 0.33 + sIdx * 0.21) % 1;
          const bx = scx + Math.sin(bi * 3.4 + sIdx) * (M.sSideHW * 0.56) + Math.sin(t * 1.4 + bi) * 3;
          const by = fy - 8 - prog * (fy - archTop - 36);
          const bSz = (4.2 + bi * 1.8) * uS;
          ctx.globalAlpha = Math.sin(prog * Math.PI) * 0.58;
          ctx.drawImage(sp.bubble, bx - bSz * 0.5, by - bSz * 0.5, bSz, bSz);
        }
        ctx.restore();
      });
    }

    // B. Vòm chính Hồ Đen
    ctx.save();
    clipSlyArch(cx, archTop, sMainHW);

    // 1. 4 Chùm tia nắng khúc xạ ngọc lục bảo đung đưa dưới nước
    const cCycle = (t / 9.5) * Math.PI * 2;
    [-0.26, -0.06, 0.14, 0.30].forEach((off, idx) => {
      const pulse = 0.38 + 0.62 * (0.5 + 0.5 * Math.sin(cCycle + idx * 1.7));
      const tx = cx + sMainHW * off + Math.sin(t * 0.85 + idx * 1.3) * 16;
      const ang = Math.atan2(fy - M.sSurfaceY, tx - M.sSunX) - Math.PI * 0.5;
      const len = Math.hypot(tx - M.sSunX, fy - M.sSurfaceY);
      ctx.save();
      ctx.translate(M.sSunX + Math.sin(t * 0.6 + idx) * 8, M.sSurfaceY);
      ctx.rotate(ang);
      ctx.globalAlpha = pulse * 0.52;
      ctx.drawImage(sp.beamEmerald, -64, 0, 128, len);
      ctx.restore();
    });

    // 2. Dải sóng Caustics khúc xạ trôi lững lờ gần mặt hồ & nhảy nhẹ quanh Thánh điện chìm
    for (let ci = 0; ci < 3; ci++) {
      const cSpan = sMainHW * 2.4;
      const cx0 = (cx - cSpan * 0.5) + (((t * (7.5 + ci * 2.4) + ci * cSpan * 0.37) % cSpan));
      const cy0 = archTop + 14 + ci * 14 + Math.sin(t * 1.1 + ci * 1.8) * 3.0;
      const cw0 = (118 + ci * 22) * uS;
      const ch0 = (18 + ci * 3) * uS;
      ctx.globalAlpha = (0.38 - ci * 0.08) * (0.65 + 0.35 * Math.sin(t * 1.7 + ci * 2.1));
      ctx.drawImage(sp.causticRibbon, cx0 - cw0 * 0.5, cy0 - ch0 * 0.5, cw0, ch0);
    }

    // 3. Đàn 5 con cá Hồ Đen 8-frame bơi chéo lượn thành cụm (đổi hướng ngoài khung clip không giật lật!)
    ctx.save();
    ctx.globalCompositeOperation = "source-over";
    const schoolDur = 18.0;
    const sPassIdx = Math.floor((t + 4.5) / schoolDur);
    const sProg = ((t + 4.5) % schoolDur) / schoolDur;
    const sDir = sPassIdx % 2 === 0 ? 1 : -1;
    const fSpan = sMainHW * 2.65;
    const leadX = sDir > 0 ? (cx - fSpan * 0.5 + sProg * fSpan) : (cx + fSpan * 0.5 - sProg * fSpan);
    const leadY = fy * 0.44 + Math.sin(sProg * Math.PI * 2.0) * (fy * 0.045);
    [
      { dx: 0,    dy: 0,    sc: 0.72, ph: 0.0, a: 0.78 },
      { dx: -16,  dy: -9,   sc: 0.56, ph: 0.22, a: 0.66 },
      { dx: -22,  dy: 8,    sc: 0.62, ph: 0.48, a: 0.70 },
      { dx: -38,  dy: -3,   sc: 0.48, ph: 0.71, a: 0.56 },
      { dx: -44,  dy: 13,   sc: 0.44, ph: 0.89, a: 0.50 },
    ].forEach((fm, idx) => {
      const fx0 = leadX + sDir * fm.dx * uS;
      const fy0 = leadY + fm.dy * uS + Math.sin(t * 1.6 + idx * 1.5) * 2.5;
      const fIdx = Math.floor((t * (2.2 + (idx % 3) * 0.25) + fm.ph) * 8) % 8;
      const fW = 34 * fm.sc * uS;
      const fH = 18.5 * fm.sc * uS;
      ctx.save();
      ctx.translate(fx0, fy0);
      ctx.scale(sDir, 1);
      ctx.rotate(Math.cos(sProg * Math.PI * 2.0) * 0.09);
      ctx.globalAlpha = fm.a;
      ctx.drawImage(sp.lakeFishFrames[fIdx], -fW * 0.5, -fH * 0.5, fW, fH);
      ctx.restore();
    });
    ctx.restore();

    // 4. Hào quang thở của Đài Tinh Thể Ngọc Lục Bảo & Mắt hổ phách Tử xà Basilisk
    const brP = 0.5 + 0.5 * Math.sin(t * 2.3);
    const brX = M.sBrazierX || (cx - sMainHW * 0.36);
    const brY = fy * 0.86 - 20 * uS;
    const brSz = (58 + brP * 18) * uS;
    ctx.globalAlpha = 0.34 + brP * 0.28;
    ctx.drawImage(sp.emeraldGlow, brX - brSz * 0.5, brY - brSz * 0.5, brSz, brSz);

    // 4B. TỬ XÀ BASILISK KHỔNG LỒ (bodyLen = 430*uS — dài chuẩn 1.5× bản gốc, thân cuộn sóng S-curve lực lưỡng + đầu rồng rắn dữ tợn 184x136, 0 gradient trong rAF!)
    {
      const bDur = 26.5;
      const bTime = t + 8.6; // Mở tủ là thấy đầu Tử xà gầm gừ giữa-phải vòm Hồ Đen kéo theo 430px thân giáp cuộn sóng phía sau!
      const bPassIdx = Math.floor(bTime / bDur);
      const bp = (bTime % bDur) / bDur;
      const bDir = bPassIdx % 2 === 0 ? 1 : -1;

      const bodyLen = 430 * uS; // Chuẩn 1.5× bản cũ (285 -> 430), vừa vắt ngang đầy khung vòm mà đuôi không lê thê quá lâu!
      const nPts = 64;
      const bSpan = sMainHW * 2.0 + bodyLen + 120 * uS;
      const bSpeed = bSpan / bDur;
      const headX = bDir > 0
        ? (cx - sMainHW - 60 * uS + bp * bSpan)
        : (cx + sMainHW + 60 * uS - bp * bSpan);
      const baseY = fy * 0.61;
      const kWave = 0.031 / uS;            // Bước sóng đại xà uy lực (~2.15 vòng uốn S-curve dọc 430px thân!)
      const slipW = kWave * bSpeed * 0.22; // Sóng khóa theo tọa độ nước + trượt đẩy nước 22% tự nhiên
      const stepS = bodyLen / (nPts - 1);
      const rMax = 14.8 * uS;              // Thân to bệ vệ lực lưỡng (~30-36px đường kính), giữ dày suốt 76% chiều dài rồi thuôn đuôi roi!

      // 1. Dựng đường xương sống đại xà 64 đốt uốn sóng mượt
      const bPts = new Array(nPts);
      for (let i = 0; i < nPts; i++) {
        const u = i / (nPts - 1); // 0 = cổ, 1 = chóp đuôi roi
        const wx = headX - bDir * (i * stepS);
        const ampY = (6.6 + 13.0 * Math.pow(u, 0.58)) * uS;
        const ph = kWave * (bDir * wx) + slipW * bTime;
        const wy = baseY + Math.sin(ph) * ampY;

        let girth;
        if (u < 0.06) {
          girth = 0.86 + 0.14 * (u / 0.06);
        } else if (u < 0.76) {
          girth = 1.00 - 0.09 * ((u - 0.06) / 0.70);
        } else {
          const t2 = (u - 0.76) / 0.24;
          girth = 0.91 * Math.pow(1 - t2, 1.36) + 0.04;
        }
        bPts[i] = { x: wx, y: wy, r: rMax * girth, u };
      }

      // 2. Tính pháp tuyến hướng LƯNG (-Y) mượt dọc thân
      const bNorms = new Array(nPts);
      for (let i = 0; i < nPts; i++) {
        const p0 = bPts[i > 0 ? i - 1 : 0];
        const p1 = bPts[i < nPts - 1 ? i + 1 : nPts - 1];
        let tx = p1.x - p0.x, ty = p1.y - p0.y;
        const ln = Math.hypot(tx, ty) || 1;
        tx /= ln; ty /= ln;
        let nx = -ty, ny = tx;
        if (ny > 0) { nx = -nx; ny = -ny; }
        bNorms[i] = { nx, ny, tx, ty };
      }

      ctx.save();
      ctx.globalCompositeOperation = "source-over";

      // 3. 5 bong bóng nước cuộn nổi dọc các khúc thân đại xà rẽ nước qua
      for (let wi = 0; wi < 5; wi++) {
        const refIdx = Math.min(nPts - 4, 7 + wi * 11);
        const refPt = bPts[refIdx];
        const wp = ((t * 0.38) + wi * 0.20) % 1;
        const wx0 = refPt.x - bDir * (wp * 24 * uS) + Math.sin(t * 2.1 + wi * 1.9) * 3.0;
        const wy0 = refPt.y - wp * (24 * uS) + Math.cos(t * 1.7 + wi) * 2.2;
        const wSz = (5.0 - wp * 2.0) * uS;
        ctx.globalAlpha = Math.sin(wp * Math.PI) * 0.56;
        ctx.drawImage(sp.bubble, wx0 - wSz * 0.5, wy0 - wSz * 0.5, wSz, wSz);
      }

      // 4. Hàng gai sống lưng rồng sắc nhọn vuốt ngược dọc sống lưng đại xà
      ctx.globalAlpha = 0.92;
      for (let i = 2; i <= nPts - 8; i += 2) {
        const p0 = bPts[i], p1 = bPts[i + 1];
        const n0 = bNorms[i], n1 = bNorms[i + 1];
        const spH = (8.4 * Math.pow(1 - p0.u, 0.66) + 1.5) * uS;
        const bx0 = p0.x + n0.nx * p0.r * 0.76, by0 = p0.y + n0.ny * p0.r * 0.76;
        const bx1 = p1.x + n1.nx * p1.r * 0.76, by1 = p1.y + n1.ny * p1.r * 0.76;
        const tipX = bx0 + n0.nx * spH + n0.tx * (spH * 1.26);
        const tipY = by0 + n0.ny * spH + n0.ty * (spH * 1.26);
        ctx.fillStyle = "#082D20";
        ctx.beginPath();
        ctx.moveTo(bx0, by0); ctx.lineTo(tipX, tipY); ctx.lineTo(bx1, by1);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = "rgba(154, 248, 206, 0.70)";
        ctx.lineWidth = 0.92 * uS;
        ctx.beginPath(); ctx.moveTo(bx0, by0); ctx.lineTo(tipX, tipY); ctx.stroke();
      }

      // 5. Vẽ thân Tử xà LIỀN KHỐI mượt mà bằng 5 dải trụ giáp dọc (0 vết nối, 0 đứt khúc, 0 đốt giun!)
      const fillRibbon = (fTop, fBot, col) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(bPts[0].x + bNorms[0].nx * bPts[0].r * fTop, bPts[0].y + bNorms[0].ny * bPts[0].r * fTop);
        for (let i = 1; i < nPts; i++) {
          ctx.lineTo(bPts[i].x + bNorms[i].nx * bPts[i].r * fTop, bPts[i].y + bNorms[i].ny * bPts[i].r * fTop);
        }
        for (let i = nPts - 1; i >= 0; i--) {
          ctx.lineTo(bPts[i].x + bNorms[i].nx * bPts[i].r * fBot, bPts[i].y + bNorms[i].ny * bPts[i].r * fBot);
        }
        ctx.closePath();
        ctx.fill();
      };

      ctx.globalAlpha = 0.92;
      fillRibbon(1.00, -1.00, "#041610");
      fillRibbon(0.98, -0.52, "#0A2E21");
      fillRibbon(0.96, -0.10, "#145A41");
      fillRibbon(0.94,  0.34, "#2D9468");
      fillRibbon(0.91,  0.66, "#9CF6CE");

      // 6. Hai hàng vảy giáp kim cương so le sắc nét dọc hông đại xà
      ctx.fillStyle = "rgba(162, 248, 210, 0.44)";
      for (let i = 2; i <= nPts - 10; i++) {
        const p0 = bPts[i], p1 = bPts[i + 1];
        const n0 = bNorms[i];
        const fRow = (i & 1) === 0 ? 0.46 : 0.10;
        const rMid = 0.5 * (p0.r + p1.r);
        const mx = 0.5 * (p0.x + p1.x) + n0.nx * (rMid * fRow);
        const my = 0.5 * (p0.y + p1.y) + n0.ny * (rMid * fRow);
        const sl = 4.0 * uS;
        const sw = 1.45 * uS;
        ctx.beginPath();
        ctx.moveTo(mx - n0.tx * sl, my - n0.ty * sl);
        ctx.lineTo(mx + n0.nx * sw, my + n0.ny * sw);
        ctx.lineTo(mx + n0.tx * sl, my + n0.ty * sl);
        ctx.lineTo(mx - n0.nx * sw, my - n0.ny * sw);
        ctx.closePath();
        ctx.fill();
      }

      // 7. Đầu Tử xà Basilisk rồng rắn dữ tợn (184x136) khớp khít cổ giáp & xoay mượt theo hướng sóng đầu!
      const hPt = bPts[0];
      const fdx = bPts[0].x - bPts[2].x;
      const fdy = bPts[0].y - bPts[2].y;
      const hAng = Math.max(-0.30, Math.min(0.30, Math.atan2(fdy, bDir * fdx) * 0.72));
      const hSc = 0.80 * uS;
      ctx.save();
      ctx.translate(hPt.x, hPt.y);
      ctx.scale(bDir, 1);
      ctx.rotate(hAng);
      ctx.globalAlpha = 0.96;
      ctx.drawImage(sp.basiliskHead, -56 * hSc, -68 * hSc, 184 * hSc, 136 * hSc);
      ctx.restore();
      ctx.restore();

      // 8. Hào quang mắt vàng-cam sát khí lóe nhịp thở bám chính xác con ngươi Tử xà (screen blend)
      const ca = Math.cos(hAng), sa = Math.sin(hAng);
      const exL = 28.5 * hSc, eyL = -8.2 * hSc;
      const exWorld = hPt.x + bDir * (exL * ca - eyL * sa);
      const eyWorld = hPt.y + (exL * sa + eyL * ca);
      const eyeP = 0.45 + 0.55 * Math.sin(t * 2.8 + 1.1);
      const eyeSz = (20 + eyeP * 7) * uS;
      ctx.globalAlpha = 0.38 + eyeP * 0.42;
      ctx.drawImage(sp.candleGlow, exWorld - eyeSz * 0.5, eyWorld - eyeSz * 0.5, eyeSz, eyeSz);
    }

    // 5. 4 bụi rong biển tiền cảnh 12-frame uốn lượn mềm theo dòng nước (anchor sát đáy fy!)
    ctx.save();
    ctx.globalCompositeOperation = "source-over";
    [
      { xOff: -0.78, sc: 0.96, spd: 0.22, ph: 0.0, a: 0.92 },
      { xOff: -0.62, sc: 0.72, spd: 0.26, ph: 0.38, a: 0.74 },
      { xOff: 0.76,  sc: 1.00, spd: 0.20, ph: 0.62, a: 0.92 },
      { xOff: 0.60,  sc: 0.74, spd: 0.25, ph: 0.19, a: 0.74 },
    ].forEach((kp) => {
      const kIdx = Math.floor(((t * kp.spd + kp.ph) % 1) * 12) % 12;
      const kW = 50 * kp.sc * uS;
      const kH = 104 * kp.sc * uS;
      const kx = cx + sMainHW * kp.xOff;
      ctx.globalAlpha = kp.a;
      ctx.drawImage(sp.kelpFrames[kIdx], kx - kW * 0.5, fy - kH + 2, kW, kH);
    });

    // 6. 14 bong bóng nước 2 tầng chiều sâu nổi từ đáy hồ & quanh Đài Tinh Thể
    for (let i = 0; i < 14; i++) {
      const isNear = i >= 8;
      const spd = isNear ? (0.072 + (i % 3) * 0.018) : (0.048 + (i % 4) * 0.012);
      const prog = ((t * spd) + i * 0.097) % 1;
      const bx = cx + (Math.sin(i * 4.35) * 0.78) * sMainHW + Math.sin(t * (1.4 + (i % 3) * 0.4) + i) * (isNear ? 6.5 : 3.5);
      const by = fy - 8 - prog * (fy - archTop - 20);
      const bSz = (isNear ? (6.8 + (i % 3) * 2.8) : (3.8 + (i % 3) * 1.6)) * uS;
      ctx.globalAlpha = Math.sin(prog * Math.PI) * (isNear ? 0.78 : 0.52);
      ctx.drawImage(sp.bubble, bx - bSz * 0.5, by - bSz * 0.5, bSz, bSz);
    }
    ctx.restore();
    ctx.restore();

    // 7. Đuốc lửa lục bảo tường hầm lập lòe hữu cơ đa tần
    [M.sTorchL, M.sTorchR].forEach(([tx, ty], idx) => {
      const flk = 0.52 + 0.30 * Math.sin(t * 6.8 + idx * 2.5) + 0.18 * Math.sin(t * 13.2 + idx);
      const sz = 58 + flk * 20;
      ctx.globalAlpha = 0.44 + flk * 0.30;
      ctx.drawImage(sp.emeraldGlow, tx - sz * 0.5, (ty - 13) - sz * 0.5, sz, sz);
    });

    // 8. Hào quang bệ trung tâm & gợn sáng caustic nhảy lấp lánh trên sàn hầm đá ướt!
    const cdP = 0.5 + 0.5 * Math.sin(t * 2.1);
    ctx.globalAlpha = 0.24 + cdP * 0.18;
    ctx.drawImage(sp.emeraldGlow, px - 72, py - 26, 144, 52);

    for (let i = 0; i < 9; i++) {
      const tw = Math.max(0, Math.sin(t * (1.6 + (i % 3) * 0.55) + i * 2.1));
      if (tw < 0.18) continue;
      const gx = cx + Math.sin(i * 2.8 + t * 0.32) * Math.min(w * 0.30, 142);
      const gy = fy + 6 + ((i + 0.45) / 9) * (fh - 10);
      ctx.globalAlpha = tw * 0.52;
      ctx.strokeStyle = i % 2 === 0 ? "#B8FFE0" : "#74E8B2";
      ctx.lineWidth = 1.0;
      ctx.beginPath(); ctx.moveTo(gx - 8, gy); ctx.lineTo(gx + 8, gy); ctx.stroke();
    }
  } else if (baseKey === "mid") {
    // RAVENCLAW v194 ULTRA (0 gradient/shadowBlur trong rAF!):
    //   • Mây đêm viền bạc trôi + Sao băng pre-rendered + Vòng Thiên Cầu Astrolabe xoay chậm với 3 hành tinh phát sáng
    //   • Thần Hộ Mệnh Hươu Đực Ánh Bạc 24-frame (Silver Stag Patronus) phi nước đại & dừng bước kiêu hãnh trên mặt Hồ Đóng Băng!
    //   • Phản chiếu lật trục Y thật trên mặt băng + Vòng gợn sương băng dưới vó hươu + Bụi sao phép thuật bay theo!
    const uR = M.unit || 1;
    ctx.save();
    clipWindowArch(0.48);
    ctx.globalCompositeOperation = "source-over";
    for (let i = 0; i < 2; i++) {
      const span = archHW * 2.5;
      const cx0 = (cx - archHW * 1.25) + (((t * (3.6 + i * 1.7) + i * span * 0.48) % span));
      const cy0 = fy * (0.20 + i * 0.13);
      ctx.globalAlpha = 0.54;
      ctx.drawImage(sp.cloudNight, cx0 - 90, cy0 - 36, 180, 78);
    }

    // 1. Sao băng pre-rendered lướt chéo bên ngoài vòm Đài Thiên Văn (0 gradient trong rAF!)
    const shootT = t % 6.5;
    if (shootT < 0.85) {
      const p = shootT / 0.85;
      const sx1 = (cx - archHW * 0.52) + p * (archHW * 0.96);
      const sy1 = (archTop + 26) + p * (fy * 0.34);
      const sAng = Math.atan2(fy * 0.34, archHW * 0.96);
      const sW = (32 + Math.sin(p * Math.PI) * 38) * uR;
      const sH = 14 * uR;
      ctx.save();
      ctx.translate(sx1, sy1);
      ctx.rotate(sAng);
      ctx.globalCompositeOperation = "screen";
      ctx.globalAlpha = Math.sin(p * Math.PI) * 0.94;
      ctx.drawImage(sp.shootingStar, -sW * 0.88, -sH * 0.5, sW, sH);
      ctx.restore();
    }

    // 2. Vòng Thiên Cầu Astrolabe đồng cổ xoay chậm 60fps cùng 3 hành tinh phát sáng quanh quỹ đạo
    ctx.save();
    ctx.translate(cx, archTop + fy * 0.28);
    ctx.globalCompositeOperation = "screen";
    const astR = Math.min(archHW * 0.66, fy * 0.26);
    ctx.save();
    ctx.rotate(t * 0.08);
    ctx.strokeStyle = "rgba(232,190,112,0.22)";
    ctx.lineWidth = 0.9;
    ctx.setLineDash([5, 9]);
    ctx.beginPath(); ctx.arc(0, 0, astR * 0.86, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    [
      { rx: astR * 0.96, ry: astR * 0.32, tilt: -0.22, spd: 0.28, ph: 0.4, col: "#FFE6A4", r: 1.8 },
      { rx: astR * 0.42, ry: astR * 0.96, tilt: 0.18,  spd: -0.21, ph: 2.2, col: "#C8EAFF", r: 1.5 },
      { rx: astR * 0.86, ry: astR * 0.86, tilt: 0.0,   spd: 0.14, ph: 4.1, col: "#FFF4CE", r: 1.4 },
    ].forEach((orb) => {
      const ang = t * orb.spd + orb.ph;
      const lx = Math.cos(ang) * orb.rx;
      const ly = Math.sin(ang) * orb.ry;
      const ct = Math.cos(orb.tilt), st = Math.sin(orb.tilt);
      const px0 = lx * ct - ly * st;
      const py0 = lx * st + ly * ct;
      ctx.globalAlpha = 0.62;
      ctx.drawImage(sp.silverGlow, px0 - 7, py0 - 7, 14, 14);
      ctx.globalAlpha = 0.92;
      ctx.fillStyle = orb.col;
      ctx.beginPath(); ctx.arc(px0, py0, orb.r, 0, Math.PI * 2); ctx.fill();
    });
    ctx.restore();

    // 3. Đốm phản quang trăng bạc lấp lánh trên mặt hồ đóng băng
    const moonColX = M.rMoonX * 0.78 + cx * 0.22;
    for (let i = 0; i < 6; i++) {
      const tw = Math.max(0, Math.sin(t * (1.7 + (i % 3) * 0.6) + i * 2.2));
      if (tw < 0.25) continue;
      const gx = moonColX + Math.sin(i * 2.5) * (archHW * 0.18);
      const gy = fy * 0.84 + ((i + 0.5) / 6) * (fy * 0.13);
      ctx.globalAlpha = tw * 0.58;
      ctx.strokeStyle = "#E6F6FF";
      ctx.lineWidth = 0.95;
      ctx.beginPath(); ctx.moveTo(gx - 6, gy); ctx.lineTo(gx + 6, gy); ctx.stroke();
    }

    // 4. THẦN HỘ MỆNH HƯƠU ĐỰC ÁNH BẠC 60FPS ALL-BÉZIER (SILVER STAG PATRONUS v197 — KẾ THỪA TRỌN VẸN DÁNG MỀM CŨ + CHUYỂN ĐỘNG MƯỢT 60FPS, 0 GRADIENT/SHADOWBLUR!)
    //    Chu kỳ 22s mượt mà kiểu phim Prisoner of Azkaban (KHÔNG bẹp giấy lật mặt tại chỗ!):
    //      • 0.00..0.24 (5.3s): Hiện hình từ sương bạc bên rìa hồ, phi bước nhảy đường cong Bézier uyển chuyển vào khoảng trống giữa hồ băng
    //      • 0.24..0.72 (10.5s): Chuyển mượt (runMix 1->0) về ĐÚNG dáng đứng kiêu hãnh cổ S mềm mại của bản cũ — thở ngực, ngẩng gạc nhẹ, nhấp móng trước khẽ gợn sương băng & dải khói bạc cuộn quanh thân!
    //      • 0.72..1.00 (6.2s): Chuyển mượt (runMix 0->1) cất vó phi nước đại nhẹ nhàng sang phía đối diện rồi tan êm vào sương bạc (lượt sau xuất hiện từ bờ đối diện)!
    {
      const passDur = 22.0;
      const passTime = t + 7.2; // Mở tủ là thấy Hươu Đực đang dừng bước kiêu hãnh ngay khoảng sáng giữa hồ băng!
      const passIdx = Math.floor(passTime / passDur);
      const p = (passTime % passDur) / passDur;
      const dir = passIdx % 2 === 0 ? 1 : -1;

      const smooth01 = (v) => {
        const cl = Math.max(0, Math.min(1, v));
        return cl * cl * (3 - 2 * cl);
      };

      const startX = cx - dir * (archHW * 0.72);
      const stopX  = cx - dir * (archHW * 0.14);
      const endX   = cx + dir * (archHW * 0.76);

      let stagX, runMix, fadeAlpha;
      if (p < 0.24) {
        const u = p / 0.24;
        const easeOut = 1 - Math.pow(1 - u, 2.3);
        stagX = startX + (stopX - startX) * easeOut;
        runMix = 1 - smooth01((u - 0.56) / 0.44);
        fadeAlpha = smooth01(u / 0.26);
      } else if (p < 0.72) {
        stagX = stopX;
        runMix = 0;
        fadeAlpha = 1;
      } else {
        const u = (p - 0.72) / 0.28;
        const easeIn = Math.pow(u, 2.15);
        stagX = stopX + (endX - stopX) * easeIn;
        runMix = smooth01(u / 0.34);
        fadeAlpha = 1 - smooth01((u - 0.72) / 0.28);
      }

      if (fadeAlpha > 0.02) {
        const stagY = M.rDoeY || (fy * 0.892);
        const patSc = Math.min(uR * 1.12, 1.32);

        const stride = t * 5.6;
        const breath = Math.sin(t * 1.85);
        const paw = Math.sin(t * 1.42) * (1 - runMix);
        const earTw = Math.pow(Math.max(0, Math.sin(t * 1.65 + 1.1)), 12) * 0.85;
        const headNod = (Math.sin(t * 0.90) * 0.048) * (1 - runMix) + Math.cos(stride) * 0.024 * runMix;
        const spineFlex = breath * 0.34 * (1 - runMix) + Math.sin(stride) * 1.48 * runMix;
        const leapY = (-2.2 + Math.sin(stride - 0.55) * 2.45) * runMix + breath * 0.20 * (1 - runMix);
        const bodyPitch = Math.cos(stride - 0.45) * 0.072 * runMix - 0.012 * (1 - runMix);

        // Chuyển đổi mượt giữa dáng chân cong v193 thanh thoát & bước phi đường cong Bézier (0 đoạn thẳng cứng!)
        const lerpPt = (a, b, m) => [a[0] + (b[0] - a[0]) * m, a[1] + (b[1] - a[1]) * m];
        const evalForeCurve = (ph, isFar) => {
          let stC1, stC2, stHf, stB1, stB2;
          if (!isFar) {
            stC1 = [9.8, -6.2]; stC2 = [10.6, -3.0]; stHf = [11.4, 0.0]; stB1 = [8.8, -3.2]; stB2 = [8.2, -6.4];
          } else {
            const pLift = Math.max(0, paw);
            stC1 = [12.8 + paw * 0.9, -9.0 - pLift * 1.2];
            stC2 = [15.6 + paw * 1.2, -5.8 - pLift * 1.6];
            stHf = [14.4 + paw * 1.4, -0.7 - pLift * 2.3];
            stB1 = [16.4 + paw * 1.2, -5.6 - pLift * 1.6];
            stB2 = [14.4 + paw * 0.8, -9.8 - pLift * 0.8];
          }
          const sw = Math.sin(ph);
          const lf = Math.max(0, Math.cos(ph));
          const rnHf = [9.2 + sw * 8.4 - lf * 4.4, -0.2 - lf * 5.6 - Math.max(0, sw) * 1.4];
          const knX = 9.4 + sw * 4.6 + lf * 3.6;
          const knY = -5.2 - lf * 2.5;
          const rnC1 = [9.8 + sw * 2.3 + lf * 1.5, -7.2 - lf * 1.2];
          const rnC2 = [knX + 0.9, knY];
          const rnB1 = [knX - 1.1, knY + 0.3];
          const rnB2 = [8.0 + sw * 1.7 + lf * 0.8, -7.6 - lf * 0.8];
          return [
            lerpPt(stC1, rnC1, runMix),
            lerpPt(stC2, rnC2, runMix),
            lerpPt(stHf, rnHf, runMix),
            lerpPt(stB1, rnB1, runMix),
            lerpPt(stB2, rnB2, runMix),
          ];
        };

        const evalHindCurve = (ph, isFar) => {
          let stC1, stC2, stHf, stB1, stB2;
          if (!isFar) {
            stC1 = [-8.8, -6.8]; stC2 = [-12.0, -4.4]; stHf = [-12.4, 0.0]; stB1 = [-13.8, -4.8]; stB2 = [-10.8, -7.2];
          } else {
            stC1 = [-7.0, -7.0]; stC2 = [-8.2, -3.4]; stHf = [-6.8, 0.0]; stB1 = [-6.4, -3.6]; stB2 = [-5.2, -7.0];
          }
          const sw = Math.sin(ph);
          const lf = Math.max(0, Math.cos(ph));
          const rnHf = [-11.8 + sw * 9.5, -0.2 - lf * 4.5 - Math.max(0, -sw) * 2.1];
          const hkX = -12.6 + sw * 5.0 - 1.5;
          const hkY = -5.6 - lf * 1.9;
          const rnC1 = [-8.6 + sw * 3.3, -7.4 - lf * 1.0];
          const rnC2 = [hkX + 1.0, hkY];
          const rnB1 = [hkX - 1.4, hkY + 0.2];
          const rnB2 = [-11.6 + sw * 2.5, -8.2 - lf * 0.8];
          return [
            lerpPt(stC1, rnC1, runMix),
            lerpPt(stC2, rnC2, runMix),
            lerpPt(stHf, rnHf, runMix),
            lerpPt(stB1, rnB1, runMix),
            lerpPt(stB2, rnB2, runMix),
          ];
        };

        const nf = evalForeCurve(stride, false);
        const ff = evalForeCurve(stride + 1.05, true);
        const nh = evalHindCurve(stride + 3.05, false);
        const fh = evalHindCurve(stride + 4.10, true);

        const hnX = 13.2, hnY = -26.0;
        const cn = Math.cos(headNod), sn = Math.sin(headNod);
        const hdx = (x, y) => hnX + (x - hnX) * cn - (y - hnY) * sn;
        const hdy = (x, y) => hnY + (x - hnX) * sn + (y - hnY) * cn;

        const traceStagSilhouette = () => {
          ctx.beginPath();
          ctx.moveTo(hdx(15.2, -30.2), hdy(15.2, -30.2));
          ctx.bezierCurveTo(hdx(18.6, -29.4), hdy(18.6, -29.4), hdx(21.4, -27.4), hdy(21.4, -27.4), hdx(23.0, -25.6), hdy(23.0, -25.6));
          ctx.bezierCurveTo(hdx(23.0, -24.2), hdy(23.0, -24.2), hdx(21.2, -23.8), hdy(21.2, -23.8), hdx(19.0, -24.2), hdy(19.0, -24.2));
          ctx.bezierCurveTo(hdx(16.6, -24.4), hdy(16.6, -24.4), 15.0, -21.8, 13.8, -17.8);
          ctx.bezierCurveTo(12.8, -14.2, 13.0, -10.8, 10.4, -9.2);

          // Chân trước gần (100% đường cong Bézier mềm!)
          ctx.bezierCurveTo(nf[0][0], nf[0][1], nf[1][0], nf[1][1], nf[2][0], nf[2][1]);
          ctx.quadraticCurveTo(nf[2][0] - 0.8, nf[2][1] + 0.55, nf[2][0] - 1.5, nf[2][1]);
          ctx.bezierCurveTo(nf[3][0], nf[3][1], nf[4][0], nf[4][1], 7.6, -9.2);

          // Đường bụng uốn mềm lên hông
          ctx.bezierCurveTo(3.0, -8.8 - spineFlex * 0.35, -2.6, -9.0 - spineFlex * 0.45, -7.2, -10.2);

          // Đùi & chân sau gần
          ctx.bezierCurveTo(nh[0][0], nh[0][1], nh[1][0], nh[1][1], nh[2][0], nh[2][1]);
          ctx.quadraticCurveTo(nh[2][0] - 0.8, nh[2][1] + 0.55, nh[2][0] - 1.5, nh[2][1]);
          ctx.bezierCurveTo(nh[3][0], nh[3][1], nh[4][0], nh[4][1], -12.0, -10.6);
          ctx.bezierCurveTo(-14.2, -12.6, -14.8, -15.8, -13.4, -18.4);

          // Đuôi nhỏ mềm
          ctx.bezierCurveTo(-15.0, -18.8, -16.0, -19.8, -14.8, -20.4);
          ctx.bezierCurveTo(-13.6, -20.8, -12.6, -19.8, -12.0, -19.0);

          // Sống lưng võng mềm -> vai -> gáy vươn cong S -> tai nhọn thanh thoát khẽ vểnh
          ctx.bezierCurveTo(-7.6, -19.8 - spineFlex * 0.4, -1.6, -18.8 - spineFlex * 0.7, 3.6, -19.2 - spineFlex * 0.25);
          ctx.bezierCurveTo(7.2, -19.4, 9.8, -22.6, hdx(11.6, -27.8), hdy(11.6, -27.8));
          ctx.bezierCurveTo(hdx(9.8 - earTw, -29.4), hdy(9.8 - earTw, -29.4), hdx(8.6 - earTw, -31.4), hdy(8.6 - earTw, -31.4), hdx(9.8 - earTw * 0.7, -32.0), hdy(9.8 - earTw * 0.7, -32.0));
          ctx.bezierCurveTo(hdx(11.4, -32.2), hdy(11.4, -32.2), hdx(12.8, -30.8), hdy(12.8, -30.8), hdx(13.8, -29.6), hdy(13.8, -29.6));
          ctx.closePath();
        };

        const drawFarLegs = () => {
          ctx.beginPath();
          ctx.moveTo(8.6, -10.6);
          ctx.bezierCurveTo(ff[0][0], ff[0][1], ff[1][0], ff[1][1], ff[2][0], ff[2][1]);
          ctx.quadraticCurveTo(ff[2][0] + 0.8, ff[2][1] + 0.4, ff[2][0] + 1.3, ff[2][1] - 0.2);
          ctx.bezierCurveTo(ff[3][0], ff[3][1], ff[4][0], ff[4][1], 10.2, -12.2);
          ctx.closePath(); ctx.fill();

          ctx.beginPath();
          ctx.moveTo(-8.2, -11.2);
          ctx.bezierCurveTo(fh[0][0], fh[0][1], fh[1][0], fh[1][1], fh[2][0], fh[2][1]);
          ctx.quadraticCurveTo(fh[2][0] + 0.7, fh[2][1] + 0.4, fh[2][0] + 1.3, fh[2][1] - 0.2);
          ctx.bezierCurveTo(fh[3][0], fh[3][1], fh[4][0], fh[4][1], -6.2, -11.0);
          ctx.closePath(); ctx.fill();
        };

        const drawLyreAntlers = (aMul, lwMul) => {
          ctx.save();
          ctx.globalAlpha *= aMul;
          ctx.strokeStyle = "#F4FAFF";
          ctx.lineCap = "round"; ctx.lineJoin = "round";
          // Cành gạc gần hình đàn hạc thanh thoát
          ctx.lineWidth = 1.35 * lwMul;
          ctx.beginPath();
          ctx.moveTo(hdx(14.2, -30.2), hdy(14.2, -30.2));
          ctx.bezierCurveTo(hdx(12.6, -35.2), hdy(12.6, -35.2), hdx(8.6, -38.6), hdy(8.6, -38.6), hdx(4.4, -43.0), hdy(4.4, -43.0));
          ctx.stroke();
          ctx.lineWidth = 0.92 * lwMul;
          ctx.beginPath();
          ctx.moveTo(hdx(12.8, -33.6), hdy(12.8, -33.6)); ctx.quadraticCurveTo(hdx(15.6, -35.8), hdy(15.6, -35.8), hdx(17.4, -38.4), hdy(17.4, -38.4));
          ctx.moveTo(hdx(10.2, -37.0), hdy(10.2, -37.0)); ctx.quadraticCurveTo(hdx(11.8, -40.6), hdy(11.8, -40.6), hdx(13.4, -43.6), hdy(13.4, -43.6));
          ctx.moveTo(hdx(7.4, -40.0),  hdy(7.4, -40.0));  ctx.quadraticCurveTo(hdx(5.8, -43.0),  hdy(5.8, -43.0),  hdx(7.6, -45.6),  hdy(7.6, -45.6));
          ctx.stroke();
          // Cành gạc xa tạo chiều sâu 3D mềm mại
          ctx.lineWidth = 1.15 * lwMul;
          ctx.beginPath();
          ctx.moveTo(hdx(15.4, -30.0), hdy(15.4, -30.0));
          ctx.bezierCurveTo(hdx(16.6, -34.6), hdy(16.6, -34.6), hdx(15.0, -39.0), hdy(15.0, -39.0), hdx(11.8, -43.2), hdy(11.8, -43.2));
          ctx.stroke();
          ctx.lineWidth = 0.85 * lwMul;
          ctx.beginPath();
          ctx.moveTo(hdx(16.0, -34.0), hdy(16.0, -34.0)); ctx.quadraticCurveTo(hdx(18.8, -35.4), hdy(18.8, -35.4), hdx(20.8, -37.4), hdy(20.8, -37.4));
          ctx.moveTo(hdx(14.8, -38.4), hdy(14.8, -38.4)); ctx.quadraticCurveTo(hdx(17.4, -40.6), hdy(17.4, -40.6), hdx(19.2, -43.0), hdy(19.2, -43.0));
          ctx.stroke();
          ctx.restore();
        };

        ctx.save();
        ctx.globalCompositeOperation = "screen";
        ctx.translate(stagX, stagY);
        ctx.scale(dir * patSc, patSc);
        ctx.lineCap = "round"; ctx.lineJoin = "round";

        // 4A. Quầng sáng Patronus xanh bạc tỏa rộng + Dải sương khói bạc cuộn mượt quanh vó & lưng hươu
        const pBreath = 0.5 + 0.5 * Math.sin(t * 2.0);
        const auraSz = 96 + pBreath * 18;
        ctx.globalAlpha = (0.44 + pBreath * 0.22) * fadeAlpha;
        ctx.drawImage(sp.silverGlow, 4 - auraSz * 0.5, -18 - auraSz * 0.5, auraSz, auraSz);

        // 3 dải sương khói phép thuật uốn lượn mềm mại liên tục 60fps
        [
          { y0: 2, y1: -18, y2: -12, y3: -24, lw: 6.4, al: 0.16, ph: 0.0 },
          { y0: 3, y1: -10, y2: -4,  y3: -12, lw: 3.8, al: 0.24, ph: 1.4 },
          { y0: 4, y1: -2,  y2: 2,   y3: -2,  lw: 2.8, al: 0.26, ph: 2.8 },
        ].forEach((rb) => {
          const wv1 = Math.sin(t * 1.45 + rb.ph) * 2.6;
          const wv2 = Math.cos(t * 1.25 + rb.ph) * 2.4;
          ctx.globalAlpha = rb.al * fadeAlpha;
          ctx.strokeStyle = "#D8F2FF";
          ctx.lineWidth = rb.lw;
          ctx.beginPath();
          ctx.moveTo(-28, rb.y0 + wv1 * 0.4);
          ctx.bezierCurveTo(-14, rb.y1 + wv1, 6, rb.y2 + wv2, 26, rb.y3 - wv1 * 0.5);
          ctx.stroke();
        });

        // 4B. Vòng gợn sương băng lan tỏa dưới vó hươu trên mặt hồ băng
        for (let ri = 0; ri < 2; ri++) {
          const rp = ((t * (runMix > 0.3 ? 0.85 : 0.38)) + ri * 0.5) % 1;
          const rx0 = (runMix > 0.3 ? 2 - rp * 16 : 11 - rp * 4);
          ctx.globalAlpha = Math.sin(rp * Math.PI) * 0.42 * fadeAlpha;
          ctx.strokeStyle = "#E2F6FF";
          ctx.lineWidth = 0.85;
          ctx.beginPath(); ctx.ellipse(rx0, 1.0, 5 + rp * 18, 1.4 + rp * 4.2, 0, 0, Math.PI * 2); ctx.stroke();
        }

        // 4C. Phản chiếu thật 60fps lật trục Y lung linh trên mặt hồ băng!
        ctx.save();
        ctx.translate(0, 1.4);
        ctx.scale(1, -0.40);
        ctx.translate(0, leapY);
        ctx.rotate(bodyPitch);
        ctx.globalAlpha = 0.26 * fadeAlpha;
        ctx.fillStyle = "#9CD8FF";
        drawFarLegs();
        traceStagSilhouette();
        ctx.fill();
        drawLyreAntlers(0.85, 1.0);
        ctx.restore();

        // 4D. 8 hạt bụi sao phép thuật Patronus trôi nhẹ sau vó & cặp gạc hươu
        for (let mi = 0; mi < 8; mi++) {
          const mp = ((t * 0.48) + mi * 0.125) % 1;
          const mx0 = -(6 + mp * 34) + Math.sin(t * 2.2 + mi * 1.9) * 2.5;
          const my0 = -(5 + (mi % 4) * 9.5 + mp * 10) + Math.cos(t * 1.9 + mi) * 1.8;
          const mSz = 6.2 - mp * 3.2;
          ctx.globalAlpha = Math.sin(mp * Math.PI) * 0.72 * fadeAlpha;
          ctx.drawImage(sp.silverGlow, mx0 - mSz * 0.5, my0 - mSz * 0.5, mSz, mSz);
        }

        // 4E. THÂN CHÍNH HƯƠU ĐỰC ÁNH BẠC (Bán trong suốt phát sáng mềm + Lõi sáng ngực + 2 lớp viền bạc đồng đều + Cặp gạc đàn hạc!)
        ctx.save();
        ctx.translate(0, leapY);
        ctx.rotate(bodyPitch);

        // Hai chân phía xa bán trong suốt mềm mại
        ctx.globalAlpha = 0.44 * fadeAlpha;
        ctx.fillStyle = "#A8E0FF";
        drawFarLegs();

        // Thân chính bán trong suốt với lõi phát sáng mượt ở ngực (dùng sp.silverGlow trong clip -> 0 gradient trong rAF!)
        traceStagSilhouette();
        ctx.globalAlpha = 0.40 * fadeAlpha;
        ctx.fillStyle = "#88CCF8";
        ctx.fill();

        ctx.save();
        traceStagSilhouette();
        ctx.clip();
        ctx.globalAlpha = 0.86 * fadeAlpha;
        ctx.drawImage(sp.silverGlow, 8 - 25, -18 - 25, 50, 50);
        // Sợi sáng nội khối mềm uốn dọc cổ và lưng hươu
        ctx.globalAlpha = 0.28 * fadeAlpha;
        ctx.strokeStyle = "#F4FBFF";
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(13.2, -25.5); ctx.bezierCurveTo(11.4, -19.5, 10.6, -14.2, 8.8, -10.5);
        ctx.moveTo(9.2, -16.5);  ctx.bezierCurveTo(2.4, -17.2, -4.5, -15.8, -11.5, -16.2);
        ctx.stroke();
        // Đốm mắt sao trắng thanh tú
        ctx.globalAlpha = 0.94 * fadeAlpha;
        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath(); ctx.arc(hdx(17.4, -27.4), hdy(17.4, -27.4), 0.72, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        // 2 lớp viền sáng bạc mềm đồng đều quanh toàn bộ thân (chuẩn phim Harry Potter!)
        traceStagSilhouette();
        ctx.globalAlpha = 0.38 * fadeAlpha;
        ctx.strokeStyle = "#A4DCFF";
        ctx.lineWidth = 3.2;
        ctx.stroke();
        ctx.globalAlpha = 0.94 * fadeAlpha;
        ctx.strokeStyle = "#F8FDFF";
        ctx.lineWidth = 1.05;
        ctx.stroke();

        // Cặp gạc hình đàn hạc phát sáng 2 lớp + 4 đốm sao lóe nhẹ đầu nhánh gạc
        ctx.globalAlpha = fadeAlpha;
        drawLyreAntlers(0.32, 3.0);
        drawLyreAntlers(0.96, 1.0);
        [
          [4.4, -43.0], [7.6, -45.6], [13.4, -43.6], [19.2, -43.0],
        ].forEach(([tx, ty], ti) => {
          const tw = 0.50 + 0.50 * Math.sin(t * 2.8 + ti * 1.7);
          ctx.globalAlpha = (0.45 + tw * 0.55) * fadeAlpha;
          ctx.fillStyle = "#FFFFFF";
          ctx.beginPath(); ctx.arc(hdx(tx, ty), hdy(tx, ty), 0.58 + tw * 0.36, 0, Math.PI * 2); ctx.fill();
        });
        ctx.restore();

        // 4F. Sương bạc che dịu chân móng hòa mượt xuống mặt hồ đóng băng
        ctx.globalAlpha = (0.42 + pBreath * 0.14) * fadeAlpha;
        ctx.drawImage(sp.silverGlow, -26, -6.5, 52, 14.5);

        ctx.restore();
      }
    }
    ctx.restore();

    const mCycle = (t / 14.0) * Math.PI * 2;
    const mtx = cx + Math.sin(mCycle * 0.5) * 26;
    const mang = Math.atan2(fy - M.rMoonY, mtx - M.rMoonX) - Math.PI * 0.5;
    const mlen = Math.hypot(mtx - M.rMoonX, fy - M.rMoonY);
    ctx.save();
    ctx.translate(M.rMoonX, M.rMoonY);
    ctx.rotate(mang);
    ctx.globalAlpha = 0.36 + 0.26 * (0.5 + 0.5 * Math.sin(mCycle));
    ctx.drawImage(sp.beamMoon, -74, 0, 148, mlen);
    ctx.restore();

    const pP = 0.5 + 0.5 * Math.sin(t * 2.1);
    ctx.globalAlpha = 0.24 + pP * 0.16;
    ctx.drawImage(sp.silverGlow, px - 68, py - 24, 136, 48);
  } else {
    // HUFFLEPUFF v198 ULTRA (0 gradient/shadowBlur trong rAF!):
    //   • Mây bình minh trôi + Bằng mã Buckbeak 24-frame 3D (thân ngựa xám vằn 4 chân guốc/vuốt + đầu đại bàng có mào tai + cánh chim săn mồi xòe 7 lông) bay lượn 60fps!
    //   • Đốm sáng Nhà kính Victorian + Sóng nắng lấp lánh dọc Suối mật ong + Lá thảo mộc 3D & Bông bồ công anh trôi trong gió sớm
    //   • Tia nắng Volumetric + 2 Đèn lồng đồng Thảo Dược Học lập lòe ấm & Hào quang bệ trung tâm!
    const uH = M.unit || 1;
    ctx.save();
    clipWindowArch(0.50);
    ctx.globalCompositeOperation = "source-over";
    for (let i = 0; i < 2; i++) {
      const span = archHW * 2.5;
      const cx0 = (cx - archHW * 1.25) + (((t * (3.8 + i * 1.7) + i * span * 0.50) % span));
      const cy0 = fy * (0.19 + i * 0.12);
      ctx.globalAlpha = 0.56;
      ctx.drawImage(sp.cloudMorning, cx0 - 92, cy0 - 36, 184, 80);
    }

    // 1. HERO CREATURE: BẰNG MÃ BUCKBEAK 24-FRAME 3D BAY VỖ CÁNH & LƯỢN BÌNH MINH (đổi chiều ngoài khung clip không giật lật!)
    {
      const passDur = 17.5;
      const passTime = t + 6.4; // Mở tủ là thấy Buckbeak đang sải cánh oai vệ ngang bầu trời mật ong!
      const passIdx = Math.floor(passTime / passDur);
      const p = (passTime % passDur) / passDur;
      const dir = passIdx % 2 === 0 ? 1 : -1;
      const span = archHW * 2.65;
      const bkX = dir > 0 ? (cx - span * 0.5 + p * span) : (cx + span * 0.5 - p * span);
      const bkY = fy * 0.305 - Math.sin(p * Math.PI) * (fy * 0.048) + Math.sin(p * Math.PI * 2.6) * (fy * 0.020);
      const dyDp = -Math.cos(p * Math.PI) * Math.PI * (fy * 0.048) + Math.cos(p * Math.PI * 2.6) * Math.PI * 2.6 * (fy * 0.020);
      const pitch = Math.max(-0.18, Math.min(0.18, Math.atan2(dyDp, span) * 1.15));

      // Nhịp bay Bằng mã: 3 sải cánh nặng uy lực (58%) -> lướt gió sải rộng kiêu hãnh (42%)
      const phrase = (t * 0.19) % 1;
      let fIdx;
      if (phrase < 0.58) {
        const beatU = ((phrase / 0.58) * 3) % 1;
        fIdx = Math.floor(beatU * 16) % 16;
      } else {
        const glideU = (phrase - 0.58) / 0.42;
        fIdx = 16 + (Math.floor(glideU * 8) % 8);
      }

      // Quầng nắng sớm & 5 đốm phấn sáng trôi nhẹ theo sải cánh Buckbeak (screen blend)
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      const bkAuSz = (72 + Math.sin(t * 2.1) * 12) * uH;
      ctx.globalAlpha = 0.26;
      ctx.drawImage(sp.honeyGlow, bkX - bkAuSz * 0.5, bkY - bkAuSz * 0.5, bkAuSz, bkAuSz);
      for (let pi = 0; pi < 5; pi++) {
        const pp = ((t * 0.50) + pi * 0.20) % 1;
        const px0 = bkX - dir * (22 + pp * 40) * uH + Math.sin(t * 2.6 + pi * 1.9) * 3.0;
        const py0 = bkY + (3 + pp * 10) * uH + Math.cos(t * 2.1 + pi) * 2.2;
        const pSz = (6.2 - pp * 3.2) * uH;
        ctx.globalAlpha = Math.sin(pp * Math.PI) * 0.62;
        ctx.drawImage(sp.honeyGlow, px0 - pSz * 0.5, py0 - pSz * 0.5, pSz, pSz);
      }
      ctx.restore();

      const bW = 104 * uH;
      const bH = 77.4 * uH;
      ctx.save();
      ctx.translate(bkX, bkY);
      ctx.scale(dir, 1);
      ctx.rotate(pitch);
      ctx.globalAlpha = 0.98;
      ctx.drawImage(sp.buckbeakFrames[fIdx], -bW * 0.5, -bH * 0.5, bW, bH);
      ctx.restore();
    }

    // 2. 5 Hạt bồ công anh & 7 lá thảo mộc xanh-vàng lật 3D bay chéo êm theo gió bình minh (windDir = +1)
    for (let i = 0; i < 5; i++) {
      const dp = ((t * (0.032 + (i % 3) * 0.008)) + i * 0.21) % 1;
      const dx0 = (cx - archHW) + dp * (archHW * 2.15);
      const dy0 = fy * (0.34 + (i % 3) * 0.19) + Math.sin(t * 1.35 + i * 2.2) * 12 * uH;
      const dSz = (10.2 + (i % 2) * 2.8) * uH;
      ctx.save();
      ctx.translate(dx0, dy0);
      ctx.rotate(Math.sin(t * 1.2 + i) * 0.28 + 0.22);
      ctx.globalAlpha = Math.sin(dp * Math.PI) * 0.78;
      ctx.drawImage(sp.dandelionSeed, -dSz * 0.5, -dSz * 0.5, dSz, dSz);
      ctx.restore();
    }
    for (let i = 0; i < 7; i++) {
      const lp = ((t * (0.042 + (i % 3) * 0.010)) + i * 0.143) % 1;
      const lx0 = (cx - archHW * 0.95) + lp * (archHW * 2.05) + Math.sin(t * 1.4 + i * 1.9) * 12 * uH;
      const ly0 = archTop + 20 + lp * (fy - archTop - 32) + Math.cos(t * 1.6 + i) * 5 * uH;
      const lSz = (6.6 + (i % 3) * 1.8) * uH;
      const flipY = 0.36 + 0.64 * Math.abs(Math.cos(t * (1.8 + (i % 3) * 0.5) + i * 1.4));
      ctx.save();
      ctx.translate(lx0, ly0);
      ctx.rotate(t * (0.85 + (i % 3) * 0.32) + i * 1.2);
      ctx.scale(1, flipY);
      ctx.globalAlpha = Math.sin(lp * Math.PI) * 0.76;
      ctx.drawImage(sp.herbLeaf, -lSz * 0.5, -lSz * 0.5, lSz, lSz);
      ctx.restore();
    }

    // 3. Hào quang & lóe nắng trên mái vòm Nhà kính Victorian + Sóng nắng lấp lánh chạy dọc Suối mật ong!
    ctx.globalCompositeOperation = "screen";
    const ghP = 0.5 + 0.5 * Math.sin(t * 2.1);
    const ghX = M.hGlassX || (cx - archHW * 0.44);
    const ghY = (M.hGlassY || fy * 0.69) - 16 * uH;
    const ghSz = (52 + ghP * 16) * uH;
    ctx.globalAlpha = 0.28 + ghP * 0.24;
    ctx.drawImage(sp.honeyGlow, ghX - ghSz * 0.5, ghY - ghSz * 0.5, ghSz, ghSz);

    const ghGlint = Math.pow(Math.max(0, Math.sin(t * 1.75 + 0.9)), 5);
    if (ghGlint > 0.08) {
      const gsz = (11 + ghGlint * 9) * uH;
      ctx.globalAlpha = ghGlint * 0.94;
      ctx.drawImage(sp.wzGlintGold, (ghX - 7 * uH) - gsz * 0.5, (ghY - 8 * uH) - gsz * 0.5, gsz, gsz);
    }

    // Dòng suối mật ong lấp lánh + 3 đốm sao kim cương nắng sớm
    for (let i = 0; i < 8; i++) {
      const tw = Math.max(0, Math.sin(t * (1.9 + (i % 3) * 0.55) + i * 2.1));
      if (tw < 0.20) continue;
      const frac = (i + 0.35) / 8;
      const gx = cx + Math.sin(frac * Math.PI * 2.2) * 11;
      const gy = fy * 0.67 + frac * (fy * 0.26);
      ctx.globalAlpha = tw * 0.62;
      ctx.strokeStyle = "#FFFEE6";
      ctx.lineWidth = 1.0;
      ctx.beginPath(); ctx.moveTo(gx - 5.5 - frac * 2.5, gy); ctx.lineTo(gx + 5.5 + frac * 2.5, gy); ctx.stroke();
    }
    for (let s = 0; s < 3; s++) {
      const spTw = Math.pow(Math.max(0, Math.sin(t * (1.55 + s * 0.38) + s * 2.1)), 4);
      if (spTw < 0.08) continue;
      const sf = 0.24 + s * 0.26;
      const sx = cx + Math.sin(sf * Math.PI * 2.2) * 10;
      const sy = fy * 0.67 + sf * (fy * 0.26);
      const sSz = (7.5 + spTw * 8.0) * uH;
      ctx.globalAlpha = spTw * 0.90;
      ctx.drawImage(sp.wzGlintGold, sx - sSz * 0.5, sy - sSz * 0.5, sSz, sSz);
    }
    ctx.restore();

    // 4. Tia nắng bình minh Volumetric quét nhẹ từ Mặt trời sớm (hSunX, hSunY)
    const sCycle = (t / 13.5) * Math.PI * 2;
    [-0.12, 0.16].forEach((off, idx) => {
      const pulse = 0.42 + 0.58 * Math.sin(sCycle + idx * 2.2);
      const tx = cx + archHW * off + Math.sin(sCycle * 0.5 + idx) * 16;
      const ang = Math.atan2(fy - M.hSunY, tx - M.hSunX) - Math.PI * 0.5;
      const len = Math.hypot(tx - M.hSunX, fy - M.hSunY);
      ctx.save();
      ctx.translate(M.hSunX, M.hSunY);
      ctx.rotate(ang);
      ctx.globalAlpha = pulse * 0.44;
      ctx.drawImage(sp.beamSun, -78, 0, 156, len);
      ctx.restore();
    });

    // 5. 2 Đèn lồng đồng Thảo Dược Học lập lòe ấm & Hào quang bệ trung tâm
    [M.hLanternL, M.hLanternR].forEach(([lx, ly], idx) => {
      const flk = 0.52 + 0.30 * Math.sin(t * 3.6 + idx * 2.2) + 0.18 * Math.sin(t * 8.2 + idx);
      const sz = 54 + flk * 18;
      ctx.globalAlpha = 0.38 + flk * 0.26;
      ctx.drawImage(sp.honeyGlow, lx - sz * 0.5, ly - sz * 0.5, sz, sz);
    });

    const cpP = 0.5 + 0.5 * Math.sin(t * 2.2);
    ctx.globalAlpha = 0.24 + cpP * 0.18;
    ctx.drawImage(sp.honeyGlow, px - 68, py - 24, 136, 48);
  }
  ctx.restore();
}

function updateAndDrawCabinetDust(dt) {
  if (!cabinetIsOpen) return;
  const canvas = cabDust.canvas;
  const ctx = cabDust.ctx;
  if (!canvas || !ctx || !canvas.isConnected) return;
  if (typeof isRichFx === "function" && !isRichFx()) return;
  if (!syncCabinetDustSize(false)) return;

  cabDust.accum += dt;
  if (cabDust.accum < 0.016) return;
  const stepDt = cabDust.accum;
  cabDust.accum = 0;

  cabDust.clock += stepDt;
  ctx.setTransform(cabDust.dpr, 0, 0, cabDust.dpr, 0, 0);
  ctx.clearRect(0, 0, cabDust.w, cabDust.h);

  const curThemeAttr = document.documentElement.getAttribute("data-theme");
  const curSurfAttr = document.documentElement.getAttribute("data-surface");
  const isSciFiCab = curSurfAttr === "scifi";
  const isWizardCab = curSurfAttr === "wizard";
  const isLotrCab = curSurfAttr === "lotr";
  const isChiikawaCab = curSurfAttr === "chiikawa";
  const baseKey = curThemeAttr === "emerald" ? "emerald" : curThemeAttr === "sand" ? "sand" : curThemeAttr === "ice" ? "ice" : curThemeAttr === "midnight" ? "mid" : curThemeAttr === "dark" ? "dark" : "light";

  // LOTR Argonath (light): chạy hệ hiệu ứng Canvas 2D chuyên biệt 60fps
  if (isLotrCab && baseKey === "light") {
    updateAndDrawArgonathLiveFx(ctx, cabDust.w, cabDust.h, stepDt);
    return;
  }
  // LOTR Minas Tirith / Rivendell / Mordor: phủ lớp ánh sáng & sương/lửa sống động 60fps trước khi vẽ hạt
  if (isLotrCab) {
    drawLotrAtmosphereOverlay(ctx, cabDust.w, cabDust.h, baseKey);
  }
  // Chiikawa v148: mây trôi, ánh sáng volumetric & phản quang mặt nước 4 thế giới 60fps trước khi vẽ hạt
  if (isChiikawaCab) {
    drawChiikawaAtmosphereOverlay(ctx, cabDust.w, cabDust.h, baseKey);
  }
  // Harry Potter v150: nến bay, caustics Hồ Đen, sao băng Thiên Văn & tia nắng Nhà kính 60fps
  if (isWizardCab) {
    drawWizardAtmosphereOverlay(ctx, cabDust.w, cabDust.h, baseKey);
  }

  const spriteKey = isSciFiCab ? `scifi_${baseKey}` : isWizardCab ? `wizard_${baseKey}` : isLotrCab ? `lotr_${baseKey}` : isChiikawaCab ? `chiikawa_${baseKey}` : baseKey;
  const spriteDot = getDustSprite(spriteKey, false);
  const spriteStar = getDustSprite(spriteKey, true);
  const w = cabDust.w;
  const h = cabDust.h;

  const isLotrDark = isLotrCab && baseKey === "dark";
  const isLotrMid = isLotrCab && baseKey === "mid";
  const isLotrIce = isLotrCab && baseKey === "ice";
  const isLotrLight = isLotrCab && !isLotrDark && !isLotrMid && !isLotrIce;
  const isLightDust = ((baseKey === "light" || baseKey === "sand" || baseKey === "ice") && !isWizardCab && !isLotrCab) || isLotrIce || isLotrLight;
  ctx.save();
  ctx.globalCompositeOperation = isLightDust ? "source-over" : "lighter";
  for (let i = 0; i < cabDust.motes.length; i++) {
    if (isChiikawaCab && i % 3 === 2) continue;
    const m = cabDust.motes[i];
    const speedMul = isLotrDark ? 1.55 : isLotrMid ? 0.68 : isLotrIce ? 0.82 : isLotrLight ? 0.66 : isSciFiCab ? 1.45 : (isWizardCab && baseKey === "dark") ? 1.18 : (isWizardCab && baseKey === "emerald") ? 0.88 : (isWizardCab && baseKey === "light") ? 0.78 : 1.0;
    m.t += m.speed * speedMul * stepDt;
    if (m.t > 1) {
      m.t -= 1;
      m.spread = (Math.random() * 2 - 1) * 0.98;
    }

    const isCkRise = isChiikawaCab && (baseKey === "dark" || baseKey === "mid");
    const riseUp = isSciFiCab || (isWizardCab && baseKey !== "light") || isLotrDark || isLotrMid || isCkRise;
    const coneHalfW = riseUp ? w * (0.24 + m.t * 0.26) : w * (0.37 + m.t * 0.14);
    const swayMul = isSciFiCab ? 0.55 : isLotrMid ? 1.25 : isLotrDark ? 1.15 : 1.0;
    const sway = Math.sin(cabDust.clock * m.swayFreq + m.swayPhase) * (m.swayAmp * swayMul);
    const windDrift = isLotrIce ? (m.t - 0.5) * w * 0.22 : isLotrDark ? (m.t - 0.5) * w * 0.24 : isLotrLight ? (m.t - 0.5) * w * 0.14 : (isChiikawaCab && (baseKey === "ice" || baseKey === "light")) ? (m.t - 0.5) * w * 0.16 : 0;
    const px = w * 0.5 + m.spread * coneHalfW + sway + windDrift;
    const py = riseUp ? h * 0.90 - m.t * (h * 0.84) : 6 + m.t * (h * 0.86);

    const vFade = Math.sin(Math.min(1, m.t) * Math.PI);
    const rawPulse = 0.5 + 0.5 * Math.sin(cabDust.clock * m.twinkleFreq + m.twinklePhase);
    const alpha = isLightDust
      ? Math.min(0.95, vFade * (0.34 + 0.62 * rawPulse * rawPulse))
      : Math.min(0.68, vFade * (0.24 + 0.44 * rawPulse));
    if (alpha < 0.04) continue;

    const useStar = m.isStar && rawPulse > (isLightDust ? 0.44 : 0.62);
    const sz = isLightDust
      ? m.r * (useStar ? 8.8 + rawPulse * 4.2 : 4.2 + rawPulse * 2.4)
      : m.r * (useStar ? 8.2 + rawPulse * 3.2 : 6.0 + rawPulse * 3.0);
    ctx.globalAlpha = alpha;
    ctx.drawImage(useStar ? spriteStar : spriteDot, px - sz * 0.5, py - sz * 0.5, sz, sz);
  }
  ctx.restore();
}

function initCabinetCat(canvasEl, hitEl, frameEl) {
  if (cabCat._safetyTimer) {
    clearTimeout(cabCat._safetyTimer);
    cabCat._safetyTimer = null;
  }
  cabCat.canvas = canvasEl || null;
  cabCat.ctx = canvasEl ? canvasEl.getContext("2d") : null;
  cabCat.hitEl = hitEl || null;
  cabCat.frameEl = frameEl || null;
  cabCat.doorL = frameEl ? frameEl.querySelector(".cabinet-door-left") : null;
  cabCat.doorR = frameEl ? frameEl.querySelector(".cabinet-door-right") : null;
  cabCat.phase = "sit";
  cabCat.timer = 0;
  cabCat.mood = "normal";
  cabCat.moodTimer = 5.5 + Math.random() * 3.0;
  cabCat.lookDir = 0;
  cabCat.acted = false;
  cabCat.onActionCb = null;
  cabCat._lastHitX = -1;
  cabCat.w = 0;
  cabCat.x = 0;
  cabCat.dir = -1;
  cabCat.fxCD = 0.25;
  cabCat.dustCD = 0;
  cabCat.sweatCD = 0;
  cabCat.dizzyTimer = 0;
  cabCat.spinAccum = 0;
  cabCat.watchDir = 0;
  cabCat.watchY = 0;
  cabCat.watchMix = 0;
  cabCat.ptrActive = false;
  cabCat.ptrNormX = 0;
  cabCat.ptrNormY = 0;
  cabCat.evalNod = 0;
  cabCat.evalCD = 0;
  cabCat.lastEvalKey = "";
  cabCat.wipeCD = 6.5 + Math.random() * 4.0;
  cabCat.wipeTargetX = 0;
  cabCat.wipeSide = 1;
  cabCat.wipeYOff = 0;
  cabCat.wipeSqueakCount = 0;
  cabCat.fluffTimer = 0;
  cabCat.pounceCD = 6.5 + Math.random() * 5.0;
  cabCat.pounceTargetX = 0;
  cabCat.pounceMoteSide = -1;
  cabCat.pounceBackView = false;
  cabCat.pounceRunTime = 0;
  cabCat.knockLookDir = 0;
  cabCat.gearDrop = { mix: 0, dir: -1, bounceT: 0, returning: false };
  cabCat.particles = [];
  clearDoorPullInline();
  if (canvasEl) syncCabinetCatSize(true);
}

function triggerCabinetCatAction(actionType, onAct, extra = {}) {
  if (!cabCat.canvas || state.catEnabled === false) {
    if (typeof onAct === "function") onAct();
    return;
  }
  syncCabinetCatSize(true);
  if (cabCat.w < 40) {
    if (typeof onAct === "function") onAct();
    return;
  }
  const interruptible =
    cabCat.phase === "sit" ||
    cabCat.phase === "return" ||
    cabCat.phase === "toWipe" ||
    cabCat.phase === "wiping" ||
    cabCat.phase === "toPounce" ||
    cabCat.phase === "pounceDust";
  if (!interruptible) {
    return;
  }
  cabCat.isPetting = false;
  cabCat.bellyTimer = 0;
  cabCat.dizzyTimer = 0;
  cabCat.spinAccum = 0;
  cabCat.timer = 0;
  cabCat.acted = false;
  cabCat._resetDt = true;
  cabCat.onActionCb = onAct;

  if (actionType === "close") {
    // Đóng tủ: chạy sang sát mép phải lấy cánh cửa trước rồi mới kéo về giữa!
    cabCat.phase = "toRightEdge";
    SFX.catStep(false);
  } else if (actionType === "knockOpen") {
    // Chạm mặt kính lúc tủ đóng -> giật mình quay phắt đầu rồi chạy ra mở tủ luôn!
    const knockX = typeof extra.knockX === "number" ? extra.knockX : cabCat.w * 0.5;
    cabCat.knockLookDir = knockX < cabCat.x - 4 ? -1 : knockX > cabCat.x + 4 ? 1 : -1;
    cabCat.phase = "knockStartle";
    spawnCabCatParticle("exclaim", cabCat.x, 11, { vx: 0, vy: -9, life: 0.65, text: "?!", color: "#FF6874" });
    if (typeof SFX.catKnock === "function") SFX.catKnock();
    else SFX.catMeow("question");
  } else {
    // Mở tủ: chạy ra giữa rồi quay lưng đẩy mở
    cabCat.phase = "toCenter";
    SFX.catStep(false);
  }

  resumeCabinetOrbitIfVisible();
  if (cabCat._safetyTimer) clearTimeout(cabCat._safetyTimer);
  cabCat._safetyTimer = setTimeout(() => {
    if (!cabCat.acted) {
      fireCabCatCallbackOnce();
      cabCat.phase = "sit";
      cabCat.x = cabCat.w - 44;
      syncCabinetCatHit();
    }
  }, 5400);
}

function updateAndDrawCabinetCat(dt) {
  const canvas = cabCat.canvas;
  const ctx = cabCat.ctx;
  if (!canvas || !ctx || !canvas.isConnected) return;
  if (!syncCabinetCatSize(false)) return;
  const hasCabParticles = Array.isArray(cabCat.particles) && cabCat.particles.length > 0;
  const isSpinActive = cabinetIsOpen && (cabinetDragging || Math.abs(cabinetVelY) > 0.08 || Math.abs(cabinetVelX) > 0.08);
  const cabGearMoving = Boolean(
    cabCat.gearDrop &&
    ((cabCat.gearDrop.mix > 0.005 && cabCat.gearDrop.mix < 0.995) ||
      (cabCat.gearDrop.bounceT > 0 && cabCat.gearDrop.bounceT < 1))
  );
  const isIdleSit =
    cabCat.phase === "sit" &&
    cabCat.fluffTimer <= 0 &&
    !cabCat.isPetting &&
    cabCat.bellyTimer <= 0 &&
    cabCat.dizzyTimer <= 0 &&
    cabCat.evalNod <= 0 &&
    !cabCat.ptrActive &&
    cabCat.watchMix < 0.02 &&
    !isSpinActive &&
    !hasCabParticles &&
    !cabGearMoving &&
    cabCat.mood === "normal";
  if (isIdleSit) {
    cabCat._idleAcc = (cabCat._idleAcc || 0) + dt;
    if (cabCat._idleAcc < 0.04) return;
    dt = cabCat._idleAcc;
    cabCat._idleAcc = 0;
  } else {
    cabCat._idleAcc = 0;
  }
  if (state.catEnabled === false) {
    ctx.setTransform(cabCat.dpr, 0, 0, cabCat.dpr, 0, 0);
    ctx.clearRect(0, 0, cabCat.w, cabCat.h);
    return;
  }

  cabCat.clock += dt;
  if (cabCat.bellyTimer > 0 && !cabCat.isPetting) {
    cabCat.bellyTimer = Math.max(0, cabCat.bellyTimer - dt);
  }
  cabCat.blinkT -= dt;
  if (cabCat.blinkT <= 0) {
    cabCat.blinkDur = 0.13;
    cabCat.blinkT = 2.4 + Math.random() * 2.6;
  }
  if (cabCat.blinkDur > 0) cabCat.blinkDur -= dt;

  // Cập nhật vật lý hạt sao / tim / nốt nhạc / bụi chạy / mồ hôi y hệt mèo kệ sách
  if (Array.isArray(cabCat.particles)) {
    for (let i = cabCat.particles.length - 1; i >= 0; i--) {
      const p = cabCat.particles[i];
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === "sweat") p.vy += 120 * dt;
      if (p.kind === "dust") {
        p.vx *= 0.91;
        p.vy *= 0.91;
      }
      if (p.age >= p.life) cabCat.particles.splice(i, 1);
    }
  }

  if (cabCat.evalNod > 0) cabCat.evalNod = Math.max(0, cabCat.evalNod - dt);
  if (cabCat.evalCD > 0) cabCat.evalCD = Math.max(0, cabCat.evalCD - dt);
  if (cabCat.dizzyTimer > 0) cabCat.dizzyTimer = Math.max(0, cabCat.dizzyTimer - dt);
  if (cabCat.fluffTimer > 0) cabCat.fluffTimer = Math.max(0, cabCat.fluffTimer - dt);

  const smoothCab = (cur, tgt, spd) => cur + (tgt - cur) * (1 - Math.exp(-spd * dt));

  // Chu kỳ đổi biểu cảm dịu nhẹ, đồng bộ mắt theo tay lên/xuống/trái/phải, đánh giá món, lau kính random & vồ bụi sáng!
  const isNightCabSleep = cabCat.phase === "sit" && !cabCat.isPetting && cabCat.bellyTimer <= 0 && typeof isLateNightHour === "function" && isLateNightHour();
  const shouldCabDropGear =
    (cabCat.phase === "sit" && !cabCat.isPetting && cabCat.bellyTimer > 0.28) ||
    isNightCabSleep ||
    (cabCat.phase === "sit" && cabCat.isPetting && typeof isDarthVaderNori === "function" && isDarthVaderNori());
  if (typeof stepNoriGearDrop === "function") {
    stepNoriGearDrop(cabCat.gearDrop, shouldCabDropGear, dt, cabCat.x, cabCat.w);
  }
  const cabGearDetached = Boolean(cabCat.gearDrop && cabCat.gearDrop.mix > 0.005);
  if (cabCat.phase === "sit" && !cabCat.isPetting && cabCat.bellyTimer <= 0 && !isNightCabSleep) {
    // 1. Theo dõi chính xác vị trí tay/con trỏ (cả lên cao lẫn xuống thấp!) + chóng mặt @_@ nếu xoay quá nhanh!
    const spinSpeed = Math.abs(cabinetVelY) + Math.abs(cabinetVelX) * 0.45;
    if (cabCat.ptrActive) {
      cabCat.watchMix = smoothCab(cabCat.watchMix, 1, 14);
      cabCat.watchDir = smoothCab(cabCat.watchDir, cabCat.ptrNormX, 16);
      cabCat.watchY = smoothCab(cabCat.watchY, cabCat.ptrNormY, 16);
    } else if (cabinetIsOpen && spinSpeed > 0.35) {
      cabCat.watchMix = smoothCab(cabCat.watchMix, 1, 10);
      const tgtWatchDir = Math.abs(cabinetVelY) > 0.15 ? Math.max(-1, Math.min(1, cabinetVelY * 0.42)) : cabCat.watchDir * 0.92;
      const tgtWatchY = Math.abs(cabinetVelX) > 0.15 ? Math.max(-1, Math.min(1, -cabinetVelX * 0.48)) : cabCat.watchY * 0.92;
      cabCat.watchDir = smoothCab(cabCat.watchDir, tgtWatchDir, 10);
      cabCat.watchY = smoothCab(cabCat.watchY, tgtWatchY, 10);
    } else if (cabCat.evalNod > 0) {
      cabCat.watchMix = smoothCab(cabCat.watchMix, 0.72, 9);
      cabCat.watchDir = smoothCab(cabCat.watchDir, -0.45, 9);
      cabCat.watchY = smoothCab(cabCat.watchY, -0.62, 9);
    } else {
      cabCat.watchMix = smoothCab(cabCat.watchMix, 0, 7);
      cabCat.watchDir = smoothCab(cabCat.watchDir, 0, 7);
      cabCat.watchY = smoothCab(cabCat.watchY, 0, 7);
    }

    if (cabinetIsOpen && (cabinetDragging || spinSpeed > 0.35)) {
      if (spinSpeed > 3.6) {
        cabCat.spinAccum += (spinSpeed - 3.2) * dt;
      } else {
        cabCat.spinAccum = Math.max(0, cabCat.spinAccum - dt * 2.4);
      }
      if (cabCat.spinAccum >= 7.5 && cabCat.dizzyTimer <= 0) {
        cabCat.dizzyTimer = 2.15;
        cabCat.spinAccum = 0;
        cabCat.mood = "normal";
        cabCat.moodTimer = 5.5;
        if (typeof SFX.catDizzy === "function") SFX.catDizzy();
      }
    } else {
      cabCat.spinAccum = Math.max(0, cabCat.spinAccum - dt * 3.8);
    }

    // 2. Đánh giá món quà đang đứng trước mặt khi dừng xoay quả cầu 3D (có nhịp nghỉ để không spam)
    if (
      cabinetIsOpen &&
      cabCat.dizzyTimer <= 0 &&
      cabCat.evalCD <= 0 &&
      !cabinetDragging &&
      Math.abs(cabinetVelY) < 0.08 &&
      Math.abs(cabinetVelX) < 0.08 &&
      cabinetCurrentSelectedSpec &&
      cabinetCurrentSelectedSpec.cabKey &&
      cabinetCurrentSelectedSpec.cabKey !== cabCat.lastEvalKey
    ) {
      cabCat.lastEvalKey = cabinetCurrentSelectedSpec.cabKey;
      cabCat.evalCD = 2.4;
      const evPrice = Number(cabinetCurrentSelectedSpec.price) || 0;
      const evQty = Number(cabinetCurrentSelectedSpec.qty) || 1;
      const evStatus = cabinetCurrentSelectedSpec.status || "Đã có";
      cabCat.evalNod = 0.34;
      cabCat.fxCD = 0.5;
      if (evStatus === "Đang săn") {
        cabCat.mood = "curious";
        cabCat.lookDir = -1;
        cabCat.moodTimer = 2.4;
      } else if (evPrice >= 200000 || evQty >= 3) {
        cabCat.mood = "love";
        cabCat.lookDir = -1;
        cabCat.moodTimer = 2.7;
        spawnCabCatParticle("heart", cabCat.x, 13, { vx: 0, vy: -15, life: 0.95, size: 4.8 });
        spawnCabCatParticle("star", cabCat.x - 14, 15, { vx: -7, vy: -12, life: 0.85, size: 4.1 });
        spawnCabCatParticle("star", cabCat.x + 14, 15, { vx: 7, vy: -12, life: 0.85, size: 4.1 });
      } else if (evPrice >= 80000 || evQty >= 2) {
        cabCat.mood = "sparkle";
        cabCat.lookDir = -1;
        cabCat.moodTimer = 2.5;
        spawnCabCatParticle("star", cabCat.x - 15, 16, { vx: -6, vy: -12, life: 0.88, size: 4.2 });
        spawnCabCatParticle("star", cabCat.x + 15, 15, { vx: 6, vy: -13, life: 0.9, size: 4.4 });
      } else {
        cabCat.mood = "happy";
        cabCat.lookDir = -1;
        cabCat.moodTimer = 2.1;
        spawnCabCatParticle("note", cabCat.x - 13, 16, { vx: -6, vy: -12, life: 0.9, text: "♪", color: "#FF7B89" });
        spawnCabCatParticle("star", cabCat.x + 14, 16, { vx: 5, vy: -11, life: 0.82, size: 3.6 });
      }
    }

    // 3. Tự đi lau kính ở 1 vị trí NGẪU NHIÊN trong tầm với (khắp chiều ngang tủ, cao/thấp ngẫu nhiên)
    if (!cabinetIsOpen && !cabCat.ptrActive && cabCat.w >= 110) {
      cabCat.wipeCD -= dt;
      if (cabCat.wipeCD <= 0) {
        cabCat.wipeCD = 14 + Math.random() * 10;
        const minWX = 28;
        const maxWX = Math.max(minWX, cabCat.w - 28);
        let pickX = minWX + Math.random() * (maxWX - minWX);
        for (let tries = 0; tries < 6 && maxWX - minWX > 70; tries++) {
          if (Math.abs(pickX - cabCat.x) >= 34) break;
          pickX = minWX + Math.random() * (maxWX - minWX);
        }
        cabCat.wipeTargetX = pickX;
        cabCat.wipeSide = pickX < 54 ? 1 : pickX > cabCat.w - 54 ? -1 : (Math.random() < 0.5 ? -1 : 1);
        cabCat.wipeYOff = -3.2 + Math.random() * 5.2;
        cabCat.phase = "toWipe";
        cabCat.timer = 0;
        cabCat.mood = "normal";
      }
    }

    // 4. Đuổi bắt sao sáng ngẫu nhiên trong tầm với khi tủ đang mở (tần suất cao, random quay mặt/lưng, không nhìn theo tay!)
    if (cabinetIsOpen && cabCat.dizzyTimer <= 0 && !cabinetDragging && Math.abs(cabinetVelY) < 0.35 && Math.abs(cabinetVelX) < 0.35 && cabCat.evalNod <= 0) {
      cabCat.pounceCD -= dt;
      if (cabCat.pounceCD <= 0) {
        cabCat.pounceCD = 8.0 + Math.random() * 6.5;
        const minPX = 34;
        const maxPX = Math.max(minPX, cabCat.w - 34);
        let pickX = cabCat.x;
        if (maxPX - minPX > 24 && Math.random() < 0.82) {
          pickX = minPX + Math.random() * (maxPX - minPX);
          for (let tries = 0; tries < 6 && maxPX - minPX > 70; tries++) {
            if (Math.abs(pickX - cabCat.x) >= 32) break;
            pickX = minPX + Math.random() * (maxPX - minPX);
          }
        }
        cabCat.pounceTargetX = Math.max(minPX, Math.min(maxPX, pickX));
        cabCat.pounceMoteSide =
          cabCat.pounceTargetX < 56
            ? 1
            : cabCat.pounceTargetX > cabCat.w - 56
            ? -1
            : Math.random() < 0.5
            ? -1
            : 1;
        cabCat.pounceBackView = false;
        cabCat.pounceRunTime = 0;
        cabCat.ptrActive = false;
        cabCat.watchMix = 0;
        cabCat.watchDir = 0;
        cabCat.watchY = 0;
        cabCat.timer = 0;
        cabCat.mood = "normal";
        cabCat.phase = Math.abs(cabCat.pounceTargetX - cabCat.x) > 10 ? "toPounce" : "pounceDust";
      }
    }

    // 5. Biểu cảm rảnh: giữ nghỉ "normal" lâu hơn giữa mỗi lần đổi biểu cảm, giữ nguyên số lượng hạt tim & sao!
    if (cabCat.phase === "sit" && cabCat.dizzyTimer <= 0 && !isSpinActive && !cabCat.ptrActive) {
      cabCat.moodTimer -= dt;
      if (cabCat.moodTimer <= 0) {
        if (cabCat.mood !== "normal") {
          cabCat.mood = "normal";
          cabCat.lookDir = 0;
          cabCat.moodTimer = 5.5 + Math.random() * 4.5;
        } else {
          const isCkCabMood = typeof isChiikawaSurface === "function" && isChiikawaSurface();
          const moods = isCkCabMood
            ? (cabinetIsOpen
                ? ["cuteBeg", "smug", "happy", "joy", "love", "cozy", "cheeky", "sparkle", "curious", "proud", "tantrum"]
                : ["cuteBeg", "smug", "happy", "joy", "love", "cozy", "cheeky", "sparkle", "proud", "tantrum"])
            : (cabinetIsOpen
                ? ["love", "sparkle", "happy", "curious", "blep"]
                : ["sparkle", "love", "happy", "curious", "blep", "sleepy"]);
          const nextMood = moods[Math.floor(Math.random() * moods.length)];
          cabCat.mood = nextMood;
          cabCat.lookDir = nextMood === "curious" ? (Math.random() < 0.5 ? -1 : 1) : 0;
          cabCat.moodTimer = 2.5 + Math.random() * 1.9;
          cabCat.fxCD = 0.45;
          if (nextMood === "love") {
            spawnCabCatParticle("heart", cabCat.x, 14, { vx: 0, vy: -14, life: 0.92, size: 4.8 });
          } else if (nextMood === "sparkle") {
            spawnCabCatParticle("star", cabCat.x - 15, 16, { vx: -6, vy: -11, life: 0.85, size: 3.9 });
            spawnCabCatParticle("star", cabCat.x + 15, 15, { vx: 6, vy: -13, life: 0.9, size: 4.4 });
          } else if (nextMood === "happy") {
            spawnCabCatParticle("note", cabCat.x + 14, 17, { vx: 7, vy: -13, life: 0.95, text: "♪", color: "#FF7B89" });
            spawnCabCatParticle("star", cabCat.x - 14, 16, { vx: -5, vy: -11, life: 0.82, size: 3.7 });
          } else if (nextMood === "blep") {
            spawnCabCatParticle("star", cabCat.x + 14, 16, { vx: 5, vy: -10, life: 0.8, size: 3.6 });
          } else if (nextMood === "cuteBeg") {
            cabCat.moodTimer = 3.0 + Math.random() * 1.4;
            spawnCabCatParticle("star", cabCat.x - 16, 14, { vx: -6, vy: -12, life: 0.9, size: 4.3 });
            spawnCabCatParticle(Math.random() < 0.55 ? "peach" : "heart", cabCat.x + 15, 13, { vx: 6, vy: -14, life: 1.0, size: 4.5 });
          } else if (nextMood === "tantrum") {
            cabCat.moodTimer = 2.4 + Math.random() * 1.1;
            if (Math.random() < 0.6) {
              spawnCabCatParticle("peach", cabCat.x - 14, 15, { vx: -9, vy: -13, life: 0.92, size: 4.2 });
            }
          } else if (nextMood === "snuggle") {
            cabCat.moodTimer = 4.2 + Math.random() * 1.8;
          }
        }
      }
      cabCat.fxCD -= dt;
      if (cabCat.fxCD <= 0) {
        if (cabCat.mood === "love") {
          cabCat.fxCD = 0.55;
          spawnCabCatParticle("heart", cabCat.x + (Math.random() - 0.5) * 18, 15, { vx: (Math.random() - 0.5) * 9, vy: -14, life: 0.85, size: 4.3 });
        } else if (cabCat.mood === "sparkle") {
          cabCat.fxCD = 0.52;
          spawnCabCatParticle("star", cabCat.x + (Math.random() - 0.5) * 24, 17, { vx: (Math.random() - 0.5) * 8, vy: -11, life: 0.82, size: 3.9 });
        } else if (cabCat.mood === "happy") {
          cabCat.fxCD = 0.56;
          if (Math.random() < 0.62) {
            spawnCabCatParticle("note", cabCat.x + (Math.random() > 0.5 ? 14 : -14), 17, { vx: (Math.random() - 0.5) * 8, vy: -12, life: 0.88, text: "♪", color: "#FF7B89" });
          } else {
            spawnCabCatParticle("star", cabCat.x + (Math.random() - 0.5) * 22, 16, { vx: (Math.random() - 0.5) * 7, vy: -11, life: 0.82, size: 3.7 });
          }
        } else if (cabCat.mood === "proud" || cabCat.mood === "cuteBeg") {
          cabCat.fxCD = 0.44;
          spawnCabCatParticle(Math.random() < 0.55 ? "star" : "heart", cabCat.x + (Math.random() - 0.5) * 22, 15, { vx: (Math.random() - 0.5) * 9, vy: -13, life: 0.88, size: 4.2 });
        } else {
          cabCat.fxCD = 0.4;
        }
      }
    }
  } else if (cabCat.phase === "sit" && (cabCat.isPetting || cabCat.bellyTimer > 0)) {
    cabCat.fxCD -= dt;
    if (cabCat.fxCD <= 0) {
      if (cabCat.isPetting) {
        cabCat.fxCD = 0.32;
        spawnCabCatParticle(Math.random() < 0.72 ? "heart" : "star", cabCat.x + (Math.random() - 0.5) * 20, 15, {
          vx: (Math.random() - 0.5) * 11,
          vy: -14,
          life: 0.86,
          size: 4.4,
        });
      } else {
        cabCat.fxCD = 0.46;
        if (Math.random() < 0.65) {
          spawnCabCatParticle("heart", cabCat.x + (Math.random() - 0.5) * 22, 16, { vx: (Math.random() - 0.5) * 10, vy: -14, life: 0.88, size: 4.3 });
        } else {
          spawnCabCatParticle("star", cabCat.x + (Math.random() - 0.5) * 24, 17, { vx: (Math.random() - 0.5) * 8, vy: -12, life: 0.82, size: 3.8 });
        }
      }
    }
  } else if (cabCat.phase === "closeRest") {
    cabCat.mood = "proud";
    cabCat.moodTimer = 2.6;
  } else if (cabCat.phase === "openAct") {
    cabCat.mood = "sparkle";
    cabCat.moodTimer = 3.0;
  }

  const homeX = cabCat.w - 44;
  const pawReachX = 19; // Khớp đúng đầu bàn tay phải khi nghiêng người kéo (-0.18 rad)
  const grabX = cabCat.w - pawReachX; // Đứng sát mép phải sao cho tay vừa chạm đúng mép cửa ở W
  const pullEndX = cabCat.w * 0.5 - pawReachX; // Kéo đến khi bàn tay phải (x + pawReachX) chạm đúng tâm W/2
  const midX = cabCat.w * 0.5;
  const runSpeed = Math.max(190, cabCat.w * 0.56);
  const pullSpeed = Math.max(112, cabCat.w * 0.30);

  const stepCabGait = (inc, isFast = false) => {
    const prev = Math.floor(cabCat.gait / 2.6);
    cabCat.gait += inc;
    if (Math.floor(cabCat.gait / 2.6) > prev) {
      SFX.catRunStep(Boolean(isFast));
    }
  };

  if (cabCat.phase === "sit" && !cabCat.isPetting && cabCat.bellyTimer <= 0 && Math.abs(cabCat.x - homeX) > 6) {
    cabCat.phase = "return";
    cabCat.timer = 0;
  }

  if (cabCat.phase === "knockStartle") {
    cabCat.timer += dt;
    if (cabCat.timer >= 0.36) {
      cabCat.phase = "toCenter";
      cabCat.timer = 0;
      SFX.catStep(false);
    }
  } else if (cabCat.phase === "toWipe") {
    const dx = cabCat.wipeTargetX - cabCat.x;
    cabCat.dir = dx >= 0 ? 1 : -1;
    const step = runSpeed * 0.72 * dt;
    stepCabGait(dt * 14);
    if (Math.abs(dx) <= step) {
      cabCat.x = cabCat.wipeTargetX;
      cabCat.phase = "wiping";
      cabCat.timer = 0;
      cabCat.wipeDuration = 1.95;
      cabCat.wipeSqueakCount = 0;
    } else {
      cabCat.x += cabCat.dir * step;
    }
  } else if (cabCat.phase === "wiping") {
    cabCat.timer += dt;
    const ws = cabCat.wipeSide || 1;
    const wyOff = cabCat.wipeYOff || 0;
    if (cabCat.wipeSqueakCount === 0 && cabCat.timer >= 0.34) {
      cabCat.wipeSqueakCount = 1;
      if (typeof SFX.catGlassSqueak === "function") SFX.catGlassSqueak();
      spawnCabCatParticle("glint", cabCat.x + ws * 13, 25 + wyOff, { vx: 0, vy: -3, life: 0.55, size: 4.5 });
    } else if (cabCat.wipeSqueakCount === 1 && cabCat.timer >= 1.15) {
      cabCat.wipeSqueakCount = 2;
      if (typeof SFX.catGlassSqueak === "function") SFX.catGlassSqueak();
      spawnCabCatParticle("glint", cabCat.x + ws * 16, 29 + wyOff, { vx: 0, vy: -3, life: 0.55, size: 4.2 });
    }
    if (cabCat.timer >= cabCat.wipeDuration) {
      spawnCabCatParticle("star", cabCat.x - 13, 15, { vx: -7, vy: -12, life: 0.85, size: 4.0 });
      spawnCabCatParticle("star", cabCat.x + 15, 14, { vx: 7, vy: -13, life: 0.88, size: 4.3 });
      if (typeof isChiikawaSurface === "function" && isChiikawaSurface()) {
        cabCat.fluffTimer = 1.65;
        spawnCabCatParticle("star", cabCat.x, 10, { vx: 0, vy: -14, life: 0.95, size: 4.5 });
      }
      cabCat.mood = "proud";
      cabCat.moodTimer = 2.6;
      cabCat.phase = "return";
      cabCat.timer = 0;
    }
  } else if (cabCat.phase === "toPounce") {
    cabCat.watchMix = 0;
    cabCat.watchDir = 0;
    cabCat.watchY = 0;
    cabCat.pounceRunTime += dt;
    const dx = cabCat.pounceTargetX - cabCat.x;
    cabCat.dir = dx >= 0 ? 1 : -1;
    const step = runSpeed * 0.92 * dt;
    stepCabGait(dt * 17);
    if (Math.abs(dx) <= step) {
      cabCat.x = cabCat.pounceTargetX;
      cabCat.phase = "pounceDust";
      cabCat.timer = 0;
    } else {
      cabCat.x += cabCat.dir * step;
    }
  } else if (cabCat.phase === "pounceDust") {
    cabCat.watchMix = 0;
    cabCat.watchDir = 0;
    cabCat.watchY = 0;
    const prevT = cabCat.timer;
    cabCat.timer += dt;
    if (prevT < 0.32 && cabCat.timer >= 0.32) {
      if (typeof isChiikawaSurface === "function" && isChiikawaSurface() && typeof SFX.catSquirrelFx === "function") {
        SFX.catSquirrelFx("pounce");
      } else {
        SFX.catStep(false);
      }
    }
    if (prevT < 0.56 && cabCat.timer >= 0.56) {
      const mSide = cabCat.pounceMoteSide || -1;
      spawnCabCatParticle("star", cabCat.x + mSide * 16, 15, { vx: mSide * 12, vy: -14, life: 0.72, size: 3.5 });
    }
    if (cabCat.timer >= 1.42) {
      cabCat.timer = 0;
      cabCat.mood = "cheeky";
      cabCat.moodTimer = 1.8;
      cabCat.phase = Math.abs(cabCat.x - homeX) > 10 ? "return" : "sit";
    }
  } else if (cabCat.phase === "toCenter") {
    const dx = midX - cabCat.x;
    cabCat.dir = dx >= 0 ? 1 : -1;
    const step = runSpeed * dt;
    stepCabGait(dt * 18);
    if (Math.abs(dx) <= step) {
      cabCat.x = midX;
      cabCat.phase = "openAct";
      cabCat.timer = 0;
    } else {
      cabCat.x += cabCat.dir * step;
    }
  } else if (cabCat.phase === "openAct") {
    cabCat.timer += dt;
    if (!cabCat.acted && cabCat.timer >= 0.16) {
      fireCabCatCallbackOnce();
      spawnCabCatParticle("star", cabCat.x - 16, 15, { vx: -12, vy: -14, life: 0.9, size: 4.5 });
      spawnCabCatParticle("star", cabCat.x + 16, 15, { vx: 12, vy: -14, life: 0.9, size: 4.5 });
      spawnCabCatParticle("heart", cabCat.x, 12, { vx: 0, vy: -16, life: 0.95, size: 4.8 });
    }
    if (cabCat.timer >= 0.46) {
      cabCat.phase = "return";
      cabCat.timer = 0;
    }
  } else if (cabCat.phase === "toRightEdge") {
    // BƯỚC 1: Đi sang bên phải để lấy cánh cửa kính
    const dx = grabX - cabCat.x;
    cabCat.dir = dx >= 0 ? 1 : -1;
    const step = runSpeed * dt;
    stepCabGait(dt * 18, true);
    if (Math.abs(dx) <= step) {
      cabCat.x = grabX;
      cabCat.dir = 1;
      cabCat.phase = "grabPause";
      cabCat.timer = 0;
    } else {
      cabCat.x += cabCat.dir * step;
    }
  } else if (cabCat.phase === "grabPause") {
    // BƯỚC 2: Vươn tay bám khít đúng mép cánh cửa kính ở vách phải rồi bắt đầu kéo
    cabCat.timer += dt;
    const p = Math.min(1, cabCat.timer / 0.18);
    const edgeAng = getCabinetEdgeAngleDeg();
    setDoorAngleDeg(edgeAng + 4 * (1 - p));
    if (cabCat.timer >= 0.18) {
      setDoorAngleDeg(edgeAng);
      cabCat.phase = "pullClose";
      cabCat.timer = 0;
      cabCat.sweatCD = 0.15;
      SFX.catMeow("effort", typeof isLotrSurface === "function" && isLotrSurface() && typeof getLotrCharForSlot === "function" ? getLotrCharForSlot("cabinet") : "momonga");
    }
  } else if (cabCat.phase === "pullClose") {
    // BƯỚC 3: Kéo cánh tủ từ mép phải về giữa bằng 1 tay — cánh cửa bám chặt đúng tọa độ bàn tay!
    cabCat.timer += dt;
    cabCat.dir = -1;
    const tugFactor = 0.72 + Math.abs(Math.sin(cabCat.timer * 7.5)) * 0.56;
    const step = pullSpeed * tugFactor * dt;
    stepCabGait(dt * 12, false);
    cabCat.sweatCD -= dt;
    if (cabCat.sweatCD <= 0) {
      cabCat.sweatCD = 0.42;
      spawnCabCatParticle("sweat", cabCat.x - 12, 22, { vx: -16, vy: -24, life: 0.58, size: 2.5 });
    }

    if (cabCat.x - step <= pullEndX) {
      cabCat.x = pullEndX;
      setDoorAngleDeg(0);
      fireCabCatCallbackOnce();
      cabCat.phase = "closeRest";
      cabCat.timer = 0;
      spawnCabCatParticle("star", cabCat.x - 14, 15, { vx: -9, vy: -13, life: 0.88, size: 4.2 });
      spawnCabCatParticle("heart", cabCat.x + 12, 13, { vx: 8, vy: -15, life: 0.92, size: 4.5 });
    } else {
      cabCat.x -= step;
      setDoorAngleFromHand(cabCat.x + pawReachX);
    }
  } else if (cabCat.phase === "closeRest") {
    cabCat.timer += dt;
    if (cabCat.timer >= 0.22) {
      cabCat.phase = "return";
      cabCat.timer = 0;
    }
  } else if (cabCat.phase === "return") {
    const dx = homeX - cabCat.x;
    cabCat.dir = dx >= 0 ? 1 : -1;
    const step = runSpeed * 0.94 * dt;
    stepCabGait(dt * 16, true);
    if (Math.abs(dx) <= step) {
      cabCat.x = homeX;
      cabCat.dir = -1;
      cabCat.phase = "sit";
      cabCat.timer = 0;
    } else {
      cabCat.x += cabCat.dir * step;
    }
  }

  syncCabinetCatHit();

  ctx.setTransform(cabCat.dpr, 0, 0, cabCat.dpr, 0, 0);
  ctx.clearRect(0, 0, cabCat.w, cabCat.h);

  const palNow = (typeof CAT_COLORS !== "undefined" && typeof getNoriColorKey === "function" && CAT_COLORS[getNoriColorKey()]) || {
    body: "#59CBF0",
    belly: "#FFFFFF",
    ink: "#363740",
    eye: "#2C2D35",
    eyeShine: "#FFFFFF",
    mouthLine: "#2C2D35",
    pink: "#FF7B89",
    cheek: "#FF9AA6",
    isBlack: false,
  };
  const outlineNow = (typeof isDarkTheme === "function" && isDarkTheme() && palNow.inkDark) ? palNow.inkDark : palNow.ink;

  // Bụi chạy nhẹ phía sau khi Nori chạy mở/đóng tủ hoặc đi lau kính
  if (cabCat.phase === "toCenter" || cabCat.phase === "toRightEdge" || cabCat.phase === "return" || cabCat.phase === "toWipe" || cabCat.phase === "toPounce") {
    cabCat.dustCD -= dt;
    if (cabCat.dustCD <= 0) {
      cabCat.dustCD = 0.14;
      spawnCabCatParticle("dust", cabCat.x - cabCat.dir * 14, cabCat.h - 5, {
        vx: -cabCat.dir * (18 + Math.random() * 10),
        vy: -6 - Math.random() * 5,
        life: 0.34,
        size: 2.3 + Math.random() * 1.1,
      });
    }
  }

  drawCabCatParticles(ctx, outlineNow, true);

  const lotrCabRole = (typeof isLotrSurface === "function" && isLotrSurface() && typeof getLotrCharForSlot === "function") ? getLotrCharForSlot("cabinet") : null;
  const wzCabRole = (typeof isWizardSurface === "function" && isWizardSurface() && typeof getWizardCharForSlot === "function") ? getWizardCharForSlot("cabinet") : null;
  const drawCabGearOverlay = (anchorY = cabCat.h - 4, faceShiftX = 0) => {
    if (!cabGearDetached || typeof drawNoriDroppedGear !== "function") return;
    drawNoriDroppedGear(ctx, {
      gear: cabCat.gearDrop,
      lotrChar: lotrCabRole,
      wizardChar: wzCabRole,
      catX: cabCat.x,
      groundY: cabCat.h - 4,
      headX: cabCat.x - 0.6,
      headY: anchorY - 9.7 * 1.84,
      faceX: cabCat.x + faceShiftX,
      faceY: anchorY - 9.7 * 1.14,
      clock: cabCat.clock,
      outlineCol: outlineNow,
      canvasW: cabCat.w,
    });
  };

  // Đang xoa đầu -> bê nguyên nhịp lắc lư hưởng thụ + tim/sao viền nét y hệt con kệ sách
  if (cabCat.phase === "sit" && cabCat.isPetting && typeof drawExactNoriBase === "function") {
    const petSq = -0.1 + Math.sin(cabCat.clock * 3.0) * 0.022;
    const petTilt = Math.sin(cabCat.clock * 6.8) * 0.055;
    drawExactNoriBase(ctx, {
      x: cabCat.x,
      y: cabCat.h - 4,
      faceDir: 0,
      squash: petSq,
      tilt: petTilt,
      earDroop: 0.22,
      showShadow: true,
      skipHat: cabGearDetached && lotrCabRole !== "balrog",
      skipVisor: cabGearDetached,
      chiikawaChar: "momonga",
      lotrChar: lotrCabRole,
      wizardChar: wzCabRole,
      lotrPetting: true,
      faceDraw: drawPettingHappyFace,
    });
    drawCabGearOverlay(cabCat.h - 4, 0);
    drawCabCatParticles(ctx, outlineNow, false);
    return;
  }
  if (cabCat.phase === "sit" && cabCat.bellyTimer > 0 && typeof drawExactBellyUpNori === "function") {
    const bElapsed = Math.max(0, 3.4 - cabCat.bellyTimer);
    const bIn = Math.min(1, bElapsed / 0.26);
    const bOut = Math.min(1, cabCat.bellyTimer / 0.30);
    const bEnv = bIn * bOut;
    drawExactBellyUpNori(ctx, {
      x: cabCat.x,
      y: cabCat.h - 4,
      clock: cabCat.clock,
      isPetting: false,
      scaleX: 1 + (1 - bEnv) * 0.12,
      scaleY: 0.88 + bEnv * 0.12,
      chiikawaChar: "momonga",
      wizardChar: wzCabRole,
    });
    drawCabGearOverlay(cabCat.h - 4, 0);
    drawCabCatParticles(ctx, outlineNow, false);
    return;
  }

  // Sau 23h (hoặc khi Momonga bật chế độ rúc đuôi ngủ gà ban ngày "snuggle"): cuộn tròn rúc mặt vào đuôi bông!
  const isMomongaSnuggleNow =
    cabCat.phase === "sit" &&
    !cabCat.isPetting &&
    cabCat.dizzyTimer <= 0 &&
    cabCat.watchMix < 0.14 &&
    cabCat.mood === "snuggle" &&
    typeof isChiikawaSurface === "function" &&
    isChiikawaSurface();
  if (
    cabCat.phase === "sit" &&
    (isMomongaSnuggleNow || (typeof isLateNightHour === "function" && isLateNightHour())) &&
    typeof drawExactSleepingNori === "function"
  ) {
    const _isCkCabSlp = typeof isChiikawaSurface === "function" && isChiikawaSurface();
    drawExactSleepingNori(ctx, {
      x: cabCat.x,
      y: _isCkCabSlp ? cabCat.h - 0.5 : cabCat.h - 4,
      clock: cabCat.clock,
      showShadow: !_isCkCabSlp,
      zColor: "255, 245, 220",
      chiikawaChar: "momonga",
    });
    drawCabGearOverlay(cabCat.h - 4, 0);
    return;
  }

  const isMomongaCab = typeof isChiikawaSurface === "function" && isChiikawaSurface() && typeof getChiikawaCharPalette === "function";
  const pal = isMomongaCab ? getChiikawaCharPalette("momonga") : palNow;
  const outlineCol = isMomongaCab ? pal.ink : outlineNow;
  const groundY = cabCat.h - 4;
  const isRunning = cabCat.phase === "toCenter" || cabCat.phase === "toRightEdge" || cabCat.phase === "return" || cabCat.phase === "toWipe" || cabCat.phase === "toPounce";
  const isOpening = cabCat.phase === "openAct";
  const isGrabbing = cabCat.phase === "grabPause";
  const isPulling = cabCat.phase === "pullClose";
  const isWiping = cabCat.phase === "wiping";
  const isPouncing = cabCat.phase === "pounceDust";

  const isStartled = cabCat.phase === "knockStartle";
  const isDizzy = cabCat.phase === "sit" && cabCat.dizzyTimer > 0;
  const isDizzyShake = isDizzy && cabCat.dizzyTimer <= 0.36;

  // Nhịp vồ quả đào tự nhiên (0..0.32 nhún lấy đà mắt dõi theo, 0.32..0.82 bật chéo mềm tới quả đào, 0.82..1.45 tiếp đất êm)
  const pT = isPouncing ? cabCat.timer : 0;
  const pCrouch = isPouncing && pT < 0.32 ? Math.sin((pT / 0.32) * Math.PI * 0.5) : 0;
  const pJump = isPouncing && pT >= 0.32 && pT <= 0.82 ? Math.sin(((pT - 0.32) / 0.50) * Math.PI) : 0;
  const pLand = isPouncing && pT > 0.82 && pT < 1.08 ? Math.sin(((pT - 0.82) / 0.26) * Math.PI) : 0;
  const startleHop = isStartled ? Math.sin(Math.min(1, cabCat.timer / 0.30) * Math.PI) * 8.2 : 0;
  const evalNodHop = cabCat.phase === "sit" && cabCat.evalNod > 0 ? Math.sin((cabCat.evalNod / 0.34) * Math.PI) * 2.2 : 0;

  const pullShake = isPulling
    ? Math.sin(cabCat.timer * 44) * 0.65
    : isDizzyShake
    ? Math.sin(cabCat.dizzyTimer * 56) * 2.1
    : isPouncing && pJump > 0
    ? (cabCat.pounceMoteSide || -1) * pJump * 5.6
    : 0;
  const isMomoTantrum = isMomongaCab && cabCat.phase === "sit" && (cabCat.mood === "tantrum" || cabCat.mood === "wail") && cabCat.watchMix < 0.18;
  const isMomoCuteBeg = isMomongaCab && cabCat.phase === "sit" && cabCat.mood === "cuteBeg" && cabCat.watchMix < 0.18;
  const isMomoJoy = isMomongaCab && cabCat.phase === "sit" && (cabCat.mood === "joy" || cabCat.mood === "happy" || cabCat.mood === "proud") && cabCat.watchMix < 0.18;
  const bounce = isRunning
    ? (isMomongaCab ? Math.abs(Math.sin(cabCat.gait)) * 1.45 : Math.abs(Math.sin(cabCat.gait)) * 2.2)
    : isOpening
    ? Math.sin(Math.min(1, cabCat.timer / 0.35) * Math.PI) * (isMomongaCab ? 4.2 : 2.2)
    : isPulling
    ? Math.abs(Math.sin(cabCat.gait)) * 1.0
    : isStartled
    ? startleHop
    : isPouncing
    ? pJump * (isMomongaCab ? 8.6 : 11.2)
    : isWiping
    ? Math.abs(Math.sin(cabCat.timer * 9.5)) * 0.85
    : isMomoTantrum
    ? Math.pow(Math.abs(Math.sin(cabCat.clock * 22)), 0.8) * 2.7
    : isMomoCuteBeg
    ? Math.abs(Math.sin(cabCat.clock * 6.2)) * 1.45
    : isMomoJoy
    ? Math.abs(Math.sin(cabCat.clock * 7.8)) * 1.85
    : evalNodHop + Math.sin(cabCat.clock * 2.8) * 0.4;
  const grabP = isGrabbing ? Math.min(1, cabCat.timer / 0.18) : 0;
  const tilt = isRunning
    ? cabCat.dir * 0.07
    : isOpening && isMomongaCab
    ? Math.sin(cabCat.clock * 14) * 0.11
    : isPulling
    ? -0.18
    : isGrabbing
    ? -0.18 * grabP
    : isWiping
    ? Math.sin(cabCat.timer * 9.5) * 0.085
    : isPouncing
    ? (pJump > 0 ? (cabCat.pounceMoteSide || -1) * 0.16 * pJump : 0)
    : isDizzy && !isDizzyShake
    ? Math.sin(cabCat.clock * 12) * 0.12
    : isMomoCuteBeg
    ? Math.sin(cabCat.clock * 6.2) * 0.115
    : isMomoTantrum
    ? Math.sin(cabCat.clock * 22) * 0.095
    : isMomoJoy
    ? Math.sin(cabCat.clock * 7.8) * 0.075
    : cabCat.phase === "sit" && cabCat.watchMix > 0.05
    ? cabCat.watchDir * 0.09 * cabCat.watchMix
    : 0;
  const cabSquash = isPouncing
    ? (isMomongaCab ? (-0.09 * pCrouch + 0.08 * pJump - 0.08 * pLand) : (-0.16 * pCrouch + 0.14 * pJump - 0.15 * pLand))
    : isStartled
    ? Math.sin(Math.min(1, cabCat.timer / 0.30) * Math.PI) * 0.13
    : isMomongaCab && isRunning
    ? 0
    : isMomoTantrum
    ? -Math.cos(cabCat.clock * 44) * 0.068
    : isMomoCuteBeg
    ? Math.sin(cabCat.clock * 12.4) * 0.036
    : 0;

  // Khóa tọa độ bàn tay theo công thức hình học (tránh gọi getBoundingClientRect() mỗi frame gây forced reflow trên iOS!)
  const realDoorEdgeX = Math.max(cabCat.w * 0.5, Math.min(cabCat.w - 0.5, cabCat.x + pawReachX));

  ctx.save();
  const momoWobbleX = isMomoTantrum ? Math.sin(cabCat.clock * 32) * 1.05 : 0;
  ctx.translate(cabCat.x + pullShake + momoWobbleX, groundY - bounce);
  ctx.rotate(tilt);
  const fluffPop = isMomongaCab && cabCat.fluffTimer > 0
    ? Math.sin(Math.min(1, cabCat.fluffTimer / 1.5) * Math.PI) * 0.13
    : 0;
  if (cabSquash !== 0 || fluffPop > 0.002) {
    ctx.scale((1 - cabSquash * 0.72) * (1 + fluffPop), (1 + cabSquash) * (1 + fluffPop * 0.75));
  }
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Bóng mờ dưới chân trên thanh gỗ
  ctx.fillStyle = "rgba(0,0,0,0.34)";
  ctx.beginPath();
  ctx.ellipse(0, 1.5 + bounce * 0.35, isRunning || isPulling ? 15.5 : 16.5, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();

  if (isMomongaCab && typeof drawChiikawaSprite === "function") {
    const _mSit = cabCat.phase === "sit";
    const _mMood = cabCat.mood || "normal";
    const _mWatching = _mSit && !isDizzy && cabCat.watchMix > 0.14;
    let _mExpr = "normal";
    if (cabCat.isPetting) _mExpr = "pet";
    else if (isStartled) _mExpr = "gasp";
    else if (isDizzy) _mExpr = "dizzy";
    else if (isPouncing) _mExpr = pT < 0.32 ? "gasp" : (pT < 0.85 ? "joy" : "cheeky");
    else if (isPulling || isGrabbing) _mExpr = "strain";
    else if (isOpening || isWiping) _mExpr = "happy";
    else if (cabCat.blinkDur > 0) _mExpr = "blink";
    else if (_mSit && !_mWatching && _mMood === "love") _mExpr = "love";
    else if (_mSit && !_mWatching && _mMood === "blep") _mExpr = "blep";
    else if (((_mSit && !_mWatching) || cabCat.phase === "closeRest") && (_mMood === "happy" || _mMood === "proud")) _mExpr = "happy";
    else if (_mSit && !_mWatching && (_mMood === "cuteBeg" || _mMood === "tantrum" || _mMood === "wail" || _mMood === "smug" || _mMood === "pout" || _mMood === "cozy" || _mMood === "joy" || _mMood === "cheeky")) _mExpr = _mMood;
    else if (_mSit && !_mWatching && _mMood === "sleepy") _mExpr = "tired";
    else if (_mSit && !_mWatching && _mMood === "sparkle") _mExpr = "sparkle";
    else if (_mSit && !_mWatching && _mMood === "curious") _mExpr = "curious";

    // Trong sprite gốc momonga, đuôi bông xanh nằm bên PHẢI -> khi chạy sang phải (dir > 0) HOẶC nắm/kéo cửa kính bên phải phải flipX = true để đuôi bay về phía sau (trái), tay phải chạm kính mượt không xuyên qua đuôi!
    const _mFlip = isRunning
      ? cabCat.dir > 0
      : (isGrabbing || isPulling)
      ? true
      : isPouncing
      ? (cabCat.pounceMoteSide || -1) > 0
      : false;
    const _mYawn = _mExpr === "tired" ? Math.abs(Math.sin(cabCat.clock * 2.1)) * 0.72 : 0;
    const _mArmMode = isWiping
      ? "wipe"
      : isPulling
      ? "pullDoor"
      : isGrabbing
      ? "grab"
      : isPouncing && pJump > 0.1
      ? "pounce"
      : isMomoCuteBeg
      ? "cuteBeg"
      : isMomoTantrum
      ? "tantrum"
      : (isOpening || isMomoJoy)
      ? "celebrate"
      : "";
    const _mUseBack = (isWiping || isOpening) && typeof drawChiikawaSpriteBack === "function";
    const _mDrawnOk = _mUseBack
      ? drawChiikawaSpriteBack(ctx, "momonga", {
          targetBodyW: 34.5,
          clock: cabCat.clock,
          armMode: isWiping ? "wipe" : "open",
          wipeSide: cabCat.wipeSide || 1,
          wipeYOff: cabCat.wipeYOff || 0,
          wipeT: cabCat.timer,
          openT: cabCat.timer,
        })
      : drawChiikawaSprite(ctx, "momonga", {
          targetBodyW: 34.5,
          yOffset: 1.4,
          flipX: _mFlip,
          expr: _mExpr,
          faceDir: isRunning ? cabCat.dir * 0.55 : (isPouncing ? (cabCat.pounceMoteSide || -1) * 0.68 : (_mWatching ? cabCat.watchDir * cabCat.watchMix * 0.85 : 0)),
          lookY: isPouncing && pT < 0.85 ? -0.48 : (_mWatching ? cabCat.watchY * cabCat.watchMix * 0.65 : 0),
          clock: cabCat.clock,
          gait: cabCat.gait,
          moveMix: isRunning ? 1 : (isPulling ? 0.65 : 0),
          armMode: _mArmMode,
          wipeSide: cabCat.wipeSide || 1,
          wipeYOff: cabCat.wipeYOff || 0,
          wipeT: cabCat.timer,
          pounceSide: cabCat.pounceMoteSide || -1,
          yawnOpen: _mYawn,
          dizzyShake: isDizzyShake,
          sweatSide: -1,
        });
    if (_mDrawnOk) {
      // Xù lông bông "Fuwa-fuwa!" quanh đuôi khi Momonga tự hào
      if (fluffPop > 0.02) {
        ctx.save();
        ctx.fillStyle = "rgba(218, 240, 255, 0.85)";
        ctx.strokeStyle = "#6CA8D6";
        ctx.lineWidth = 0.7;
        for (let ft = 0; ft < 4; ft++) {
          const ang = cabCat.clock * 4 + ft * (Math.PI * 0.5);
          const fx = Math.cos(ang) * (17 + fluffPop * 32);
          const fy = -13 + Math.sin(ang) * (11 + fluffPop * 18);
          ctx.beginPath();
          ctx.arc(fx, fy, 1.9 * (0.6 + fluffPop * 3), 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
        }
        ctx.restore();
      }
      // Hào quang lấp lánh khi Momonga làm nũng "Khen ta đi!" (Tập 25 & 118)
      if (isMomoCuteBeg && typeof drawNoriSparkle === "function") {
        const spA = 0.58 + 0.38 * Math.sin(cabCat.clock * 9);
        drawNoriSparkle(ctx, -16.5, -22 + Math.sin(cabCat.clock * 6) * 1.4, 2.9, spA);
        drawNoriSparkle(ctx, 16.5, -20 + Math.cos(cabCat.clock * 6) * 1.4, 2.5, spA * 0.9);
      }
      ctx.restore(); // Đóng đúng 1 lần ctx.save() ở đầu drawCabinetCat!

      if (isDizzy && !isDizzyShake && typeof drawNoriSparkle === "function") {
        for (let s = 0; s < 2; s++) {
          const ang = cabCat.clock * 7.5 + s * Math.PI;
          const sx = cabCat.x + Math.cos(ang) * 14.5;
          const sy = groundY - 31 + Math.sin(ang) * 3.4;
          drawNoriSparkle(ctx, sx, sy, 3.5 + Math.sin(ang) * 0.6, 0.92);
        }
      }

      // Quả đào hồng chín mọng bay trêu Momonga khi chạy tới (toPounce) & lúc vồ (pounceDust)!
      const isToPounceM = cabCat.phase === "toPounce";
      if (isToPounceM || (isPouncing && pT < 0.86)) {
        const mSide = cabCat.pounceMoteSide || -1;
        const anchorX = isToPounceM ? cabCat.pounceTargetX : cabCat.x;
        let mx = anchorX + mSide * 15 + Math.sin(cabCat.clock * 8) * 2.2;
        let my = isToPounceM
          ? 7 + Math.min(1, cabCat.pounceRunTime / 0.55) * 6 + Math.cos(cabCat.clock * 6) * 1.4
          : 13 + Math.min(1, pT / 0.45) * 7 + Math.cos(cabCat.clock * 6) * 1.4;
        let mAlpha = isToPounceM
          ? Math.min(0.95, 0.25 + cabCat.pounceRunTime * 2.4)
          : cabCat.pounceRunTime > 0
          ? 0.95
          : Math.min(0.95, 0.25 + pT * 5);
        if (isPouncing && pT > 0.56) {
          const escP = (pT - 0.56) / 0.30;
          mx += mSide * escP * 24;
          my -= escP * 18;
          mAlpha = Math.max(0, 1 - escP);
        }
        if (mAlpha > 0.04) {
          const cp = typeof getChiikawaPropPalette === "function" ? getChiikawaPropPalette() : { sparkRgb: "242,140,163" };
          ctx.save();
          ctx.globalAlpha = mAlpha;
          const mg = ctx.createRadialGradient(mx, my, 0.5, mx, my, 9.0);
          mg.addColorStop(0, "rgba(255,255,255,0.94)");
          mg.addColorStop(0.5, `rgba(${cp.sparkRgb},0.36)`);
          mg.addColorStop(1, `rgba(${cp.sparkRgb},0)`);
          ctx.fillStyle = mg;
          ctx.beginPath(); ctx.arc(mx, my, 9.0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#FFB6C8";
          ctx.strokeStyle = outlineCol;
          ctx.lineWidth = 0.95;
          ctx.beginPath();
          ctx.moveTo(mx, my - 3.8);
          ctx.bezierCurveTo(mx + 4.8, my - 4.0, mx + 4.8, my + 3.0, mx, my + 4.2);
          ctx.bezierCurveTo(mx - 4.8, my + 3.0, mx - 4.8, my - 4.0, mx, my - 3.8);
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = "#6FC998";
          ctx.beginPath(); ctx.ellipse(mx + 2.0, my - 4.0, 2.2, 1.1, -0.45, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
      }

      drawCabCatParticles(ctx, outlineCol);
      return;
    }
  }

  // TỶ LỆ, TAI, VÒNG LÔNG BỤNG & MẮT BÊ NGUYÊN 100% TỪ CON MÈO BÊN TỦ SÁCH!
  const rx = isRunning || isPulling ? 17.6 : 16.6;
  const ry = isOpening ? 10.2 : isPulling ? 9.5 : 9.7;
  const watchEar = cabCat.phase === "sit" && !isDizzy && cabCat.watchMix > 0.05
    ? (cabCat.watchY > 0 ? cabCat.watchY * 0.14 : cabCat.watchY * 0.05) * cabCat.watchMix
    : 0;
  const earDroop = isPulling ? 0.35 : isDizzy ? 0.30 : isStartled ? -0.14 : isRunning ? 0.18 : watchEar;

  const ckCabD = isMomongaCab && typeof getChiikawaRoundDims === "function"
    ? getChiikawaRoundDims(rx, ry)
    : { rx: rx * 0.904, ry: ry * 1.134 };
  const traceBody = () => {
    if (isMomongaCab && typeof traceChiikawaBody === "function") {
      traceChiikawaBody(ctx, "momonga", ckCabD.rx, ckCabD.ry);
      return;
    }
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(rx * 0.9, 0, rx * 1.12, -ry * 0.24, rx * 1.02, -ry * 0.96);
    ctx.bezierCurveTo(rx * 0.92, -ry * 1.66, rx * 0.55, -ry * 1.92, 0, -ry * 1.92);
    ctx.bezierCurveTo(-rx * 0.55, -ry * 1.92, -rx * 0.92, -ry * 1.66, -rx * 1.02, -ry * 0.96);
    ctx.bezierCurveTo(-rx * 1.12, -ry * 0.24, -rx * 0.9, 0, 0, 0);
    ctx.closePath();
  };

  const traceEar = (side) => {
    if (isMomongaCab && typeof traceChiikawaEar === "function") {
      const mTw = typeof getChiikawaEarTwitch === "function" ? getChiikawaEarTwitch("momonga", side, cabCat.clock) : 0;
      traceChiikawaEar(ctx, "momonga", side, ckCabD.rx, ckCabD.ry, earDroop + mTw);
      return;
    }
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

  const isVaderFullCab = !isMomongaCab && typeof isDarthVaderNori === "function" && isDarthVaderNori() && !cabGearDetached;
  const paintPass = (mode) => {
    const apply = () => {
      if (mode === "outline") {
        const oCol = isVaderFullCab ? "#4A556B" : outlineCol;
        ctx.fillStyle = oCol;
        ctx.strokeStyle = oCol;
        ctx.lineWidth = isMomongaCab ? 3.2 : 4.2;
        ctx.stroke();
        ctx.fill();
      } else {
        ctx.fillStyle = isVaderFullCab ? "#11141C" : pal.body;
        ctx.fill();
      }
    };

    if (!isVaderFullCab) {
      traceEar(-1);
      apply();
      traceEar(1);
      apply();
    }

    if (isRunning) {
      const s1 = Math.sin(cabCat.gait) * 2.2;
      const s2 = Math.sin(cabCat.gait + Math.PI) * 2.2;
      if (isMomongaCab) {
        [
          { x: -4.6 + s1 * 0.85, y: 0.1 - Math.max(0, s1) * 0.75 },
          { x: 4.6 + s2 * 0.85, y: 0.1 - Math.max(0, s2) * 0.75 },
        ].forEach((p) => {
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, 2.25, 1.75, 0, 0, Math.PI * 2);
          apply();
        });
      } else {
        [
          { x: -9.2 + s1 * 0.55, y: -0.9 - Math.max(0, s1) * 0.8 },
          { x: -4.4 + s2 * 0.55, y: -0.9 - Math.max(0, s2) * 0.8 },
          { x: 4.4 + s1 * 0.55, y: -0.9 - Math.max(0, s1) * 0.8 },
          { x: 9.2 + s2 * 0.55, y: -0.9 - Math.max(0, s2) * 0.8 },
        ].forEach((p) => {
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, 2.2, 2.7, 0, 0, Math.PI * 2);
          apply();
        });
      }
    } else if (isOpening) {
      const reach = Math.sin(Math.min(1, cabCat.timer / 0.3) * Math.PI) * 3.8;
      [-1, 1].forEach((side) => {
        ctx.save();
        ctx.translate(side * (rx * 0.82 + reach * 0.55), -ry * 1.35 - reach * 0.45);
        ctx.rotate(side * 0.6);
        ctx.beginPath();
        ctx.ellipse(0, 0, 2.3, 3.8, 0, 0, Math.PI * 2);
        apply();
        ctx.restore();
      });
    } else if (isGrabbing || isPulling) {
      // Bàn tay phải khóa chặt đúng tọa độ mép cánh cửa kính thực tế (realDoorEdgeX), tự quy đổi qua góc nghiêng thân!
      const relWx = realDoorEdgeX - (cabCat.x + pullShake);
      const relWy = -12.4;
      const cosNT = Math.cos(-tilt);
      const sinNT = Math.sin(-tilt);
      const localTipX = Math.max(12.0, Math.min(26.5, relWx * cosNT - relWy * sinNT));
      const localTipY = relWx * sinNT + relWy * cosNT;
      const armBaseX = rx * 0.62;
      const armBaseY = -ry * 0.96;
      const armMidX = (armBaseX + localTipX) * 0.5;
      const armMidY = (armBaseY + localTipY) * 0.5;
      const armLen = Math.max(6.2, Math.hypot(localTipX - armBaseX, localTipY - armBaseY));
      const armAng = Math.atan2(localTipY - armBaseY, localTipX - armBaseX);
      ctx.save();
      ctx.translate(armMidX, armMidY);
      ctx.rotate(armAng);
      ctx.beginPath();
      ctx.ellipse(0, 0, Math.max(3.4, armLen * 0.5 - 1.5), 2.55, 0, 0, Math.PI * 2);
      apply();
      ctx.restore();
      if (isMomongaCab) {
        [-1, 1].forEach((side, k) => {
          const sx = isPulling ? Math.sin(cabCat.gait + k * Math.PI) * 1.6 : 0;
          ctx.beginPath();
          ctx.ellipse(side * 4.6 + sx, 0.1, 2.25, 1.75, 0, 0, Math.PI * 2);
          apply();
        });
      } else {
        for (let k = 0; k < 4; k++) {
          const frac = (k / 3) * 2 - 1;
          const ph = cabCat.gait + k * 1.45;
          const sx = isPulling ? Math.sin(ph) * 1.8 : 0;
          ctx.beginPath();
          ctx.ellipse(frac * (rx * 0.62) + sx, 0.35, 2.25, 2.75, 0, 0, Math.PI * 2);
          apply();
        }
      }
    } else {
      if (isMomongaCab) {
        [-4.6, 4.6].forEach((fx) => {
          ctx.beginPath();
          ctx.ellipse(fx, 0.1, 2.25, 1.75, 0, 0, Math.PI * 2);
          apply();
        });
      } else {
        for (let k = 0; k < 4; k++) {
          const frac = (k / 3) * 2 - 1;
          ctx.beginPath();
          ctx.ellipse(frac * (rx * 0.62), 0.35, 2.25, 2.75, 0, 0, Math.PI * 2);
          apply();
        }
      }
      // Tay lau kính lúc tủ đóng (tự xoay trái/phải & tầm cao/thấp theo vị trí ngẫu nhiên)
      if (isWiping) {
        const ws = cabCat.wipeSide || 1;
        const wyOff = cabCat.wipeYOff || 0;
        const scrubX = ws * (rx * 0.76 + Math.cos(cabCat.timer * 10.5) * 4.2);
        const scrubY = -ry * 1.12 + wyOff + Math.sin(cabCat.timer * 10.5) * 2.9;
        ctx.save();
        ctx.translate(scrubX, scrubY);
        ctx.rotate(ws * (0.65 + Math.cos(cabCat.timer * 10.5) * 0.32));
        ctx.beginPath();
        ctx.ellipse(0, 0, 2.35, 4.3, 0, 0, Math.PI * 2);
        apply();
        ctx.restore();
      }
      // Hai tay giơ vồ hạt bụi sáng khi nhảy
      if (isPouncing && pJump > 0.12) {
        const mSide = cabCat.pounceMoteSide || -1;
        const swat = Math.sin(pT * 32) * 1.8;
        ctx.save();
        ctx.translate(mSide * (rx * 0.88), -ry * 1.38 - pJump * 2.5 + swat);
        ctx.rotate(mSide * 0.72);
        ctx.beginPath();
        ctx.ellipse(0, 0, 2.3, 4.4, 0, 0, Math.PI * 2);
        apply();
        ctx.restore();
        ctx.save();
        ctx.translate(-mSide * (rx * 0.72), -ry * 1.12 - pJump * 1.8 - swat);
        ctx.rotate(-mSide * 0.55);
        ctx.beginPath();
        ctx.ellipse(0, 0, 2.15, 3.8, 0, 0, Math.PI * 2);
        apply();
        ctx.restore();
      }
      // Momonga "Hãy khen ta đi!" (Tập 25 & 118): đúng 1 đôi tay nhỏ cong úp sát 2 bên má làm nũng!
      if (isMomongaCab && cabCat.phase === "sit" && !isDizzy && cabCat.watchMix < 0.18 && cabCat.mood === "cuteBeg") {
        const flut = Math.sin(cabCat.clock * 14) * 0.85;
        [-1, 1].forEach((s) => {
          ctx.save();
          ctx.translate(s * ckCabD.rx * 0.84, -ckCabD.ry * 0.80 + (s < 0 ? flut : -flut));
          ctx.rotate(s * -0.50);
          ctx.beginPath();
          ctx.ellipse(0, 0, 2.2, 3.3, 0, 0, Math.PI * 2);
          apply();
          ctx.restore();
        });
      }
      // Momonga ăn vạ ("Iya da!"): giơ 2 tay đập nhịp bành bạch!
      if (isMomongaCab && cabCat.phase === "sit" && !isDizzy && cabCat.watchMix < 0.18 && cabCat.mood === "tantrum") {
        const flail = Math.sin(cabCat.clock * 26) * 2.0;
        [-1, 1].forEach((side) => {
          ctx.beginPath();
          ctx.moveTo(side * ckCabD.rx * 0.78, -ckCabD.ry * 0.56);
          ctx.quadraticCurveTo(side * ckCabD.rx * 1.28, -ckCabD.ry * 0.94 + side * flail, side * ckCabD.rx * 1.06, -ckCabD.ry * 1.20 + side * flail);
          ctx.quadraticCurveTo(side * ckCabD.rx * 0.82, -ckCabD.ry * 0.98 + side * flail, side * ckCabD.rx * 0.70, -ckCabD.ry * 0.68);
          ctx.closePath();
          apply();
        });
      }
      // Giơ 2 tay vẫy vui vẻ / tung tim y hệt mèo kệ sách!
      if (cabCat.phase === "sit" && !isDizzy && cabCat.watchMix < 0.18 && (cabCat.mood === "love" || cabCat.mood === "happy")) {
        const armWave = Math.sin(cabCat.clock * 16) * 1.6;
        ctx.beginPath();
        ctx.moveTo(-rx * 0.76, -ry * 0.46);
        ctx.quadraticCurveTo(-rx * 1.24, -ry * 0.84 + armWave, -rx * 1.0, -ry * 1.12 + armWave);
        ctx.quadraticCurveTo(-rx * 0.8, -ry * 0.96 + armWave, -rx * 0.66, -ry * 0.6);
        ctx.closePath();
        apply();

        ctx.beginPath();
        ctx.moveTo(rx * 0.76, -ry * 0.46);
        ctx.quadraticCurveTo(rx * 1.24, -ry * 0.84 - armWave, rx * 1.0, -ry * 1.12 - armWave);
        ctx.quadraticCurveTo(rx * 0.8, -ry * 0.96 - armWave, rx * 0.66, -ry * 0.6);
        ctx.closePath();
        apply();
      }
    }

    traceBody();
    apply();
  };

  // Khăn lau kính (hoặc Đũa phép làm phép Scourgify bắn tia sao ở theme Phù thủy!)
  if (isWiping) {
    const ws = cabCat.wipeSide || 1;
    const wyOff = cabCat.wipeYOff || 0;
    const clothX = ws * (rx * 0.98 + Math.cos(cabCat.timer * 10.5) * 4.4);
    const clothY = -ry * 1.36 + wyOff + Math.sin(cabCat.timer * 10.5) * 3.0;
    ctx.save();
    ctx.translate(clothX, clothY);
    if (typeof isSciFiSurface === "function" && isSciFiSurface()) {
      // Quẹt kiếm Laser Lightsaber phát sáng cùng màu theme Star Wars!
      const sp = getSciFiPropPalette();
      ctx.rotate(ws * (0.48 + Math.sin(cabCat.timer * 10.5) * 0.34));
      ctx.strokeStyle = sp.metalDark;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-ws * 4.4, 3.6);
      ctx.lineTo(-ws * 1.4, 1.2);
      ctx.stroke();
      ctx.strokeStyle = sp.rim;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.strokeStyle = `rgba(${sp.saberRgb || sp.ledRgb}, 0.50)`;
      ctx.lineWidth = 5.0;
      ctx.beginPath();
      ctx.moveTo(-ws * 1.2, 1.0);
      ctx.lineTo(ws * 7.4, -6.0);
      ctx.stroke();
      ctx.strokeStyle = sp.saber || sp.led;
      ctx.lineWidth = 2.6;
      ctx.stroke();
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 1.1;
      ctx.stroke();
    } else if (typeof isLotrSurface === "function" && isLotrSurface()) {
      const lpCab = typeof getLotrPropPalette === "function" ? getLotrPropPalette() : null;
      ctx.rotate(ws * (0.35 + Math.sin(cabCat.timer * 10.5) * 0.25));
      if (lpCab && lpCab.isDark) {
        // Mordor: Quả cầu lửa dung nham cam đỏ quét kính (không dùng lọ xanh ở núi lửa!)
        const fg = ctx.createRadialGradient(0, 0, 0.5, 0, 0, 7.2);
        fg.addColorStop(0, "rgba(255, 240, 146, 0.96)");
        fg.addColorStop(0.5, "rgba(255, 108, 28, 0.52)");
        fg.addColorStop(1, "rgba(255, 92, 20, 0)");
        ctx.fillStyle = fg;
        ctx.beginPath(); ctx.arc(0, 0, 7.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#FF701E";
        ctx.strokeStyle = "#4A2012";
        ctx.lineWidth = 1.05;
        ctx.beginPath(); ctx.arc(0, 0, 3.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#FFF094";
        ctx.beginPath(); ctx.arc(-0.6, -0.6, 1.2, 0, Math.PI * 2); ctx.fill();
      } else {
        // Shire / Minas Tirith / Rivendell: Lọ ánh sáng Galadriel phát sáng sao Eärendil!
        ctx.fillStyle = "#D8F2FF";
        ctx.strokeStyle = outlineCol;
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.moveTo(0, -4.6);
        ctx.quadraticCurveTo(3.2, -1.0, 2.2, 3.6);
        ctx.quadraticCurveTo(0, 5.2, -2.2, 3.6);
        ctx.quadraticCurveTo(-3.2, -1.0, 0, -4.6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath();
        ctx.arc(0, 0.2, 1.5, 0, Math.PI * 2);
        ctx.fill();
        if (typeof drawNoriSparkle === "function") {
          drawNoriSparkle(ctx, ws * 3.8, -3.2, 3.5, 0.95);
        }
      }
    } else if (typeof isWizardSurface === "function" && isWizardSurface()) {
      const wp = getWizardPropPalette();
      ctx.rotate(ws * (0.45 + Math.sin(cabCat.timer * 10.5) * 0.34));
      // Đũa phép gỗ sồi chạm khắc + đầu đũa lóe bùa Scourgify
      ctx.strokeStyle = wp.wand;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(-ws * 4.2, 3.2);
      ctx.lineTo(ws * 4.6, -3.6);
      ctx.stroke();
      ctx.fillStyle = wp.lumos;
      ctx.beginPath();
      ctx.arc(ws * 4.8, -3.8, 2.0, 0, Math.PI * 2);
      ctx.fill();
      if (typeof drawNoriSparkle === "function") {
        drawNoriSparkle(ctx, ws * 5.2, -4.0, 3.4, 0.95);
      }
    } else {
      ctx.rotate(ws * Math.sin(cabCat.timer * 10.5) * 0.28);
      ctx.fillStyle = "#FFF8E4";
      ctx.strokeStyle = outlineCol;
      ctx.lineWidth = 1.45;
      ctx.beginPath();
      ctx.roundRect(-5.0, -3.6, 10.0, 7.2, 2.2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = "#E6B87A";
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(-2.7, -1.2);
      ctx.lineTo(2.7, -1.2);
      ctx.moveTo(-2.1, 1.2);
      ctx.lineTo(2.1, 1.2);
      ctx.stroke();
    }
    ctx.restore();
  }

  if (isMomongaCab && !isOpening && !isWiping && typeof drawChiikawaBackLayer === "function") {
    const tailClk = (cabCat.mood === "cuteBeg" || cabCat.mood === "tantrum") ? cabCat.clock * 2.7 : cabCat.clock;
    drawChiikawaBackLayer(ctx, "momonga", ckCabD.rx, ckCabD.ry, outlineCol, tailClk, cabCat.dir || 1, false);
  }
  if (lotrCabRole && typeof drawNoriLotrBackProp === "function") {
    drawNoriLotrBackProp(ctx, lotrCabRole, rx, ry, outlineCol, cabCat.clock, cabCat.dir || 1, isOpening || isWiping);
  }
  if (wzCabRole && typeof drawNoriWizardBackProp === "function") {
    drawNoriWizardBackProp(ctx, wzCabRole, rx, ry, outlineCol, cabCat.clock, cabCat.dir || 1, isOpening || isWiping);
  }
  paintPass("outline");
  paintPass("fill");


  // 2 trái tim nhỏ trên 2 tay khi tung tim ("love") y hệt mèo kệ sách!
  if (cabCat.phase === "sit" && !isDizzy && cabCat.watchMix < 0.18 && cabCat.mood === "love" && typeof drawNoriHeart === "function") {
    const armWave = Math.sin(cabCat.clock * 16) * 1.6;
    const ha = Math.min(1, cabCat.moodTimer * 1.5);
    drawNoriHeart(ctx, -rx * 1.15, -ry * 1.24 + armWave, 3.1, outlineCol, ha);
    drawNoriHeart(ctx, rx * 1.15, -ry * 1.24 - armWave, 3.1, outlineCol, ha);
  }

  if (isOpening || isWiping) {
    if (typeof drawNoriWizardScarf === "function") {
      drawNoriWizardScarf(ctx, rx, ry, 0, outlineCol, cabCat.clock, true, wzCabRole);
    }
    if (typeof drawNoriLotrCloak === "function") {
      drawNoriLotrCloak(ctx, rx, ry, 0, outlineCol, cabCat.clock, true);
    }

    if (typeof drawNoriDarthVaderSuit === "function") {
      drawNoriDarthVaderSuit(ctx, rx, ry, 0, outlineCol, cabCat.clock, true, isVaderFullCab);
    }
    if (!cabGearDetached && typeof drawNoriWizardHat === "function") {
      drawNoriWizardHat(ctx, rx, ry, outlineCol, cabCat.clock, 0, wzCabRole);
    }
    if ((!cabGearDetached || lotrCabRole === "balrog") && typeof drawNoriLotrHeadgear === "function") {
      drawNoriLotrHeadgear(ctx, lotrCabRole, rx, ry, outlineCol, cabCat.clock, 0);
    }
    if (!cabGearDetached && typeof drawNoriDarthVaderHelmet === "function") {
      drawNoriDarthVaderHelmet(ctx, 0, ry, cabCat.clock, true);
    }
    // Quay lưng về phía màn hình: Momonga vẫy đuôi bông; Vader áo choàng trùm kín không lòi đuôi mèo
    if (isMomongaCab && typeof drawChiikawaBackLayer === "function") {
      drawChiikawaBackLayer(ctx, "momonga", ckCabD.rx, ckCabD.ry, outlineCol, cabCat.clock, 1, true);
    } else if (!isVaderFullCab) {
      const wag = isOpening
        ? Math.sin(cabCat.timer * 24) * 0.38
        : Math.sin(cabCat.timer * 10.5) * 0.32;
      ctx.save();
      ctx.translate(0, -3.2);
      ctx.rotate(wag);
      ctx.fillStyle = pal.body;
      ctx.strokeStyle = outlineCol;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.ellipse(0, 1.5, 2.4, 4.1, 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    if (isOpening && cabCat.acted) {
      const a = Math.max(0, 1 - (cabCat.timer - 0.16) / 0.3);
      ctx.strokeStyle = "#FFE8A3";
      ctx.globalAlpha = a;
      ctx.lineWidth = 1.6;
      [-1, 1].forEach((side) => {
        const sx = side * 20;
        const sy = -ry * 1.75;
        ctx.beginPath();
        ctx.moveTo(sx, sy - 4);
        ctx.lineTo(sx, sy + 4);
        ctx.moveTo(sx - 4, sy);
        ctx.lineTo(sx + 4, sy);
        ctx.stroke();
      });
    }
  } else {
    const isSit = cabCat.phase === "sit";
    const mood = cabCat.mood || "normal";
    const isWatching = isSit && !isDizzy && cabCat.watchMix > 0.14;
    const lookX = isRunning
      ? cabCat.dir * 3.4
      : isGrabbing
      ? 3.0
      : isPulling
      ? -3.0
      : isStartled
      ? cabCat.knockLookDir * 3.2
      : isPouncing
      ? (pT < 0.95 ? (cabCat.pounceMoteSide || -1) * 2.8 : 0)
      : isSit && cabCat.watchMix > 0.05
      ? cabCat.watchDir * 3.5 * cabCat.watchMix
      : isSit && mood === "curious"
      ? cabCat.lookDir * 2.4
      : 0;
    const lookY = isPouncing && pT < 0.92
      ? -1.6 - pJump * 0.8
      : isSit && cabCat.watchMix > 0.05
      ? cabCat.watchY * 2.6 * cabCat.watchMix
      : 0;

    // VÒNG LÔNG BỤNG KHÁC MÀU Y HỆT BÊN TỦ SÁCH (ẩn khi giáp Darth Vader hoặc Momonga đã có bóng mochi riêng)
    if (!isVaderFullCab && !isMomongaCab) {
      ctx.fillStyle = pal.belly;
      ctx.beginPath();
      ctx.ellipse(lookX * 0.55, 0, rx * 0.45, ry * 0.55, 0, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
    }

    if (typeof drawNoriWizardScarf === "function") {
      drawNoriWizardScarf(ctx, rx, ry, lookX, outlineCol, cabCat.clock, false, wzCabRole);
    }
    if (typeof drawNoriLotrCloak === "function") {
      drawNoriLotrCloak(ctx, rx, ry, lookX, outlineCol, cabCat.clock, false);
    }
    if (isMomongaCab && typeof drawChiikawaHeadMarkings === "function") {
      drawChiikawaHeadMarkings(ctx, "momonga", ckCabD.rx, ckCabD.ry, 0, outlineCol, earDroop, false);
    }
    if (typeof drawNoriDarthVaderSuit === "function") {
      drawNoriDarthVaderSuit(ctx, rx, ry, lookX, outlineCol, cabCat.clock, false, isVaderFullCab);
    }
    if (!cabGearDetached && typeof drawNoriWizardHat === "function") {
      drawNoriWizardHat(ctx, rx, ry, outlineCol, cabCat.clock, 0, wzCabRole);
    }
    if ((!cabGearDetached || lotrCabRole === "balrog") && typeof drawNoriLotrHeadgear === "function") {
      drawNoriLotrHeadgear(ctx, lotrCabRole, rx, ry, outlineCol, cabCat.clock, 0);
    }

    // KHUÔN MẶT Y HỆT BÊN TỦ SÁCH (ẩn khi mặt nạ giáp Darth Vader trùm kín)
    if (!isVaderFullCab) {
    ctx.save();
    ctx.translate(isMomongaCab ? 0 : lookX, isMomongaCab ? -ckCabD.ry * 0.90 : -ry * 1.14 + lookY);

    // Má hồng ửng nhẹ (thêm nét gạch /// & lông mày chuẩn Momonga!)
    if (isMomongaCab && typeof drawChiikawaCheeks === "function") {
      drawChiikawaCheeks(ctx, isPulling || mood === "cuteBeg" ? 0.92 : 0.76, 1, "momonga");
      if (!isPulling && !isDizzy && typeof drawChiikawaBrows === "function") drawChiikawaBrows(ctx, "momonga", outlineCol);
    } else {
      ctx.fillStyle = pal.cheek;
      ctx.globalAlpha = isPulling ? 0.85 : 0.48;
      ctx.beginPath();
      ctx.ellipse(-8.4, 1.6, isPulling ? 2.4 : 2.0, 1.2, 0, 0, Math.PI * 2);
      ctx.ellipse(8.4, 1.6, isPulling ? 2.4 : 2.0, 1.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    ctx.strokeStyle = pal.mouthLine;
    ctx.fillStyle = pal.eye;
    ctx.lineWidth = 1.65;

    // Miệng Nori gốc mềm rộng (giữ riêng miệng ω nhỏ tròn Nagano cho Momonga ở theme Chiikawa)
    const drawCabMouthW = (my = 0.75, spread = 2.75, openSmile = false) => {
      ctx.strokeStyle = pal.mouthLine;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      if (isMomongaCab && typeof drawChiikawaMouth === "function") {
        drawChiikawaMouth(ctx, pal, {
          type: "w",
          my,
          w: Math.min(spread, openSmile ? 2.25 : 2.05),
          openSmile,
          withChin: false,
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

    if (cabCat.isPetting) {
      drawPettingHappyFace(ctx, pal);
    } else if (isStartled) {
      // GIẬT MÌNH KHI NGƯỜI DÙNG GÕ KÍNH: mắt tròn mở to + miệng 'o' ngỡ ngàng!
      [-5.8, 5.8].forEach((ex) => {
        ctx.fillStyle = pal.isBlack ? "#FFFDF7" : pal.eye;
        ctx.beginPath();
        ctx.ellipse(ex, -0.4, 2.35, 2.65, 0, 0, Math.PI * 2);
        ctx.fill();
        if (pal.isBlack) {
          ctx.fillStyle = "#1D1F28";
          ctx.beginPath();
          ctx.ellipse(ex + cabCat.knockLookDir * 0.35, -0.4, 1.45, 1.65, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath();
        ctx.arc(ex - 0.75, -1.25, 0.9, 0, Math.PI * 2);
        ctx.fill();
      });
      if (isMomongaCab && typeof drawChiikawaMouth === "function") {
        drawChiikawaMouth(ctx, pal, { type: "o", my: 0.5 });
      } else {
        ctx.fillStyle = pal.pink || "#FF7B89";
        ctx.strokeStyle = pal.mouthLine;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(0, 2.0, 2.1, 2.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    } else if (isDizzy) {
      // CHÓNG MẶT KHI XOAY QUẢ CẦU 3D QUÁ NHANH: mắt xoáy @_@ rồi lắc đầu > < tỉnh lại!
      ctx.strokeStyle = pal.mouthLine;
      if (isDizzyShake) {
        ctx.lineWidth = 1.75;
        ctx.beginPath();
        ctx.moveTo(-7.4, -1.6); ctx.lineTo(-4.4, -0.1); ctx.lineTo(-7.4, 1.4);
        ctx.moveTo(7.4, -1.6); ctx.lineTo(4.4, -0.1); ctx.lineTo(7.4, 1.4);
        ctx.stroke();
      } else {
        const spinA = cabCat.clock * 12;
        [-5.8, 5.8].forEach((ex, idx) => {
          ctx.save();
          ctx.translate(ex, -0.2);
          ctx.rotate(idx === 0 ? spinA : -spinA);
          ctx.lineWidth = 1.35;
          ctx.beginPath();
          for (let a = 0; a <= Math.PI * 3.1; a += 0.35) {
            const rr = 0.28 + (a / (Math.PI * 3.1)) * 2.15;
            const px = Math.cos(a) * rr;
            const py = Math.sin(a) * rr;
            if (a === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
          ctx.restore();
        });
      }
      if (isMomongaCab && typeof drawChiikawaMouth === "function") {
        drawChiikawaMouth(ctx, pal, { type: "wavy", my: 0.65 });
      } else {
        ctx.lineWidth = 1.45;
        ctx.beginPath();
        ctx.moveTo(-3.0, 2.1);
        ctx.quadraticCurveTo(-1.5, 1.0, 0, 2.0);
        ctx.quadraticCurveTo(1.5, 3.0, 3.0, 1.9);
        ctx.stroke();
      }
    } else if (isPouncing && pT < 0.95) {
      // SĂN HẠT BỤI SÁNG: mắt mở to long lanh tập trung + miệng w nhỏ
      const mSide = cabCat.pounceMoteSide || -1;
      [-5.8, 5.8].forEach((ex) => {
        const ey = -0.35;
        if (isMomongaCab && typeof drawChiikawaExactEye === "function") {
          const pEx = ex < 0 ? -4.9 : 4.9;
          drawChiikawaExactEye(ctx, pal, pEx, -0.95, 2.22, 2.28, true);
          return;
        }
        if (pal.isBlack) {
          ctx.fillStyle = "#FFFDF7";
          ctx.beginPath();
          ctx.ellipse(ex, ey, 2.4, 2.65, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#1D1F28";
          ctx.beginPath();
          ctx.ellipse(ex + mSide * 0.45, ey - 0.3, 1.5, 1.68, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = pal.eye;
          ctx.beginPath();
          ctx.ellipse(ex, ey, 2.35, 2.6, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath();
        ctx.arc(ex - 0.7, ey - 0.9, 0.92, 0, Math.PI * 2);
        ctx.arc(ex + 0.65, ey + 0.7, 0.45, 0, Math.PI * 2);
        ctx.fill();
      });
      drawCabMouthW(isMomongaCab ? 0.55 : 0.75, isMomongaCab ? 2.25 : 2.65);
    } else if (isPulling) {
      // BIỂU CẢM GỒNG KÉO NẶNG RÕ NÉT
      ctx.beginPath();
      ctx.moveTo(-7.6, -2.0);
      ctx.lineTo(-4.4, -0.3);
      ctx.lineTo(-7.6, 1.4);
      ctx.moveTo(7.6, -2.0);
      ctx.lineTo(4.4, -0.3);
      ctx.lineTo(7.6, 1.4);
      ctx.stroke();

      if (isMomongaCab && typeof drawChiikawaMouth === "function") {
        drawChiikawaMouth(ctx, pal, { type: "wavy", my: 0.65 });
      } else {
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-3.1, 2.2);
        ctx.quadraticCurveTo(-1.5, 0.8, 0, 2.0);
        ctx.quadraticCurveTo(1.5, 3.2, 3.1, 1.8);
        ctx.stroke();
      }

      const swY = -5.8 + ((cabCat.timer * 9) % 4.5);
      ctx.fillStyle = "#6ED0FF";
      ctx.strokeStyle = "#266899";
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(-11.2, swY - 3.0);
      ctx.quadraticCurveTo(-13.6, swY + 1.2, -11.2, swY + 2.4);
      ctx.quadraticCurveTo(-8.8, swY + 1.2, -11.2, swY - 3.0);
      ctx.fill();
      ctx.stroke();
    } else if (cabCat.blinkDur > 0) {
      ctx.strokeStyle = pal.mouthLine;
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(-7.4, 0);
      ctx.lineTo(-4.2, 0);
      ctx.moveTo(4.2, 0);
      ctx.lineTo(7.4, 0);
      ctx.stroke();
      drawCabMouthW(isMomongaCab ? 0.55 : 0.8, isMomongaCab ? 2.25 : 2.75);
    } else if (isSit && !isWatching && mood === "love") {
      // TUNG TIM: mắt > < cười tít + miệng cười hồng rạng rỡ y hệt mèo kệ sách!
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

      drawCabMouthW(isMomongaCab ? 0.55 : 0.65, isMomongaCab ? 2.3 : 2.7, true);
    } else if (isSit && !isWatching && mood === "blep") {
      // LÈ LƯỠI NHÁY MẮT (> o) y hệt mèo kệ sách!
      ctx.strokeStyle = pal.mouthLine;
      ctx.lineWidth = 1.75;
      ctx.beginPath();
      ctx.moveTo(-7.4, -1.4);
      ctx.lineTo(-4.7, -0.1);
      ctx.lineTo(-7.4, 1.2);
      ctx.stroke();

      if (pal.isBlack) {
        ctx.fillStyle = "#FFFDF7";
        ctx.beginPath();
        ctx.ellipse(5.8, -0.2, 2.15, 2.4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#1D1F28";
        ctx.beginPath();
        ctx.ellipse(5.8, -0.2, 1.33, 1.56, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath();
        ctx.arc(5.1, -0.98, 0.65, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = pal.eye;
        ctx.beginPath();
        ctx.ellipse(5.8, -0.2, 2.05, 2.3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = pal.eyeShine || "#FFFFFF";
        ctx.beginPath();
        ctx.arc(5.14, -0.98, 0.65, 0, Math.PI * 2);
        ctx.fill();
      }

      drawCabMouthW(isMomongaCab ? 0.5 : 0.45, isMomongaCab ? 2.25 : 2.8);

      const lick = Math.sin(cabCat.clock * 14) * (isMomongaCab ? 0.3 : 0.4);
      ctx.fillStyle = pal.pink || "#FF7B89";
      ctx.strokeStyle = pal.mouthLine;
      ctx.lineWidth = isMomongaCab ? 1.18 : 1.3;
      ctx.beginPath();
      ctx.ellipse((isMomongaCab ? 1.45 : 2.0) + lick, isMomongaCab ? 2.0 : 2.5, isMomongaCab ? 1.25 : 1.7, isMomongaCab ? 1.55 : 2.0, 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (((isSit && !isWatching) || cabCat.phase === "closeRest") && (mood === "happy" || mood === "proud")) {
      // MẮT CƯỜI VUI VẺ / TỰ HÀO (^ ^) + MIỆNG CƯỜI HÁ NHẸ
      ctx.strokeStyle = pal.mouthLine;
      ctx.lineWidth = 1.85;
      ctx.beginPath();
      ctx.arc(-5.8, 0.6, 2.3, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(5.8, 0.6, 2.3, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();

      drawCabMouthW(isMomongaCab ? 0.6 : 0.75, isMomongaCab ? 2.28 : 2.7, true);
    } else if (isMomongaCab && isSit && !isWatching && mood === "cuteBeg") {
      // MẶT LÀM NŨNG "ĐÁNG YÊU TỰ NHIÊN" (Tập 25, 68, 118): mắt sao 4 cánh lấp lánh ngay trong con ngươi + miệng cười ω nhỏ xinh!
      [-4.90, 4.90].forEach((ex) => {
        if (typeof drawChiikawaExactEye === "function") {
          drawChiikawaExactEye(ctx, pal, ex, -0.95, 2.24, 2.30, true, true);
          return;
        }
        ctx.fillStyle = pal.eye;
        ctx.beginPath();
        ctx.ellipse(ex, -0.25, 2.35, 2.55, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath();
        ctx.arc(ex - 0.72, -1.02, 0.92, 0, Math.PI * 2);
        ctx.arc(ex + 0.62, 0.58, 0.48, 0, Math.PI * 2);
        ctx.fill();
      });
      drawCabMouthW(0.55, 2.2, true);
    } else if (isMomongaCab && isSit && !isWatching && mood === "tantrum") {
      // MẶT ĂN VẠ ĐANH ĐÁ ("Iya da!"): mắt híp cau có sắc cạnh + miệng mím dỗi + dấu gân cáu đỏ nhịp đập!
      [-4.95, 4.95].forEach((ex, idx) => {
        const s = idx === 0 ? -1 : 1;
        ctx.fillStyle = pal.eye;
        ctx.beginPath();
        ctx.ellipse(ex, -0.65, 1.90, 1.78, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath();
        ctx.arc(ex - 0.35, -1.15, 0.58, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = pal.body;
        ctx.beginPath();
        ctx.moveTo(ex - s * 2.4, -2.7);
        ctx.lineTo(ex + s * 2.4, -2.7);
        ctx.lineTo(ex - s * 2.4, -1.05);
        ctx.closePath();
        ctx.fill();
      });
      ctx.strokeStyle = pal.mouthLine;
      ctx.lineWidth = 0.68;
      ctx.beginPath();
      ctx.moveTo(-6.2, -3.5);
      ctx.lineTo(-3.4, -2.2);
      ctx.moveTo(6.2, -3.5);
      ctx.lineTo(3.4, -2.2);
      ctx.stroke();
      if (typeof drawChiikawaMouth === "function") {
        drawChiikawaMouth(ctx, pal, { type: "frown", my: 0.65 });
      }
      if (typeof drawAngerMark === "function") {
        drawAngerMark(ctx, 11.8, -6.2, 3.2, 0.92);
      }
    } else if (isSit && !isWatching && mood === "sleepy") {
      // MẮT LIM DIM + NGÁP NHẸ BUỒN NGỦ
      ctx.strokeStyle = pal.mouthLine;
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.arc(-5.8, -0.4, 2.1, Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(5.8, -0.4, 2.1, Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();

      const yawnR = 1.35 + Math.abs(Math.sin(cabCat.clock * 2.1)) * 0.85;
      ctx.fillStyle = pal.pink || "#FF7B89";
      ctx.beginPath();
      ctx.ellipse(0, 2.1, yawnR * 0.9, yawnR, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 1.3;
      ctx.stroke();
    } else {
      // MẮT TRÒN (đồng bộ di chuyển 2D lên/xuống/trái/phải theo tay người dùng!)
      const isSparkle = (isSit && !isWatching && mood === "sparkle") || isRunning;
      const rX = isSparkle ? 2.2 : 2.05;
      const rY = isSparkle ? 2.45 : 2.3;
      const fDir = isRunning
        ? cabCat.dir
        : isGrabbing
        ? 1
        : isWatching
        ? cabCat.watchDir * cabCat.watchMix
        : (isSit && mood === "curious" ? cabCat.lookDir : 0);
      const fDirY = isWatching ? cabCat.watchY * cabCat.watchMix : 0;
      [-5.8, 5.8].forEach((ex) => {
        const ey = -0.25;
        if (isMomongaCab && typeof drawChiikawaExactEye === "function") {
          const mEx = ex < 0 ? -4.90 : 4.90;
          drawChiikawaExactEye(ctx, pal, mEx, -0.95, isSparkle ? 2.32 : 2.25, isSparkle ? 2.40 : 2.32, isSparkle);
          return;
        }
        if (pal.isBlack) {
          ctx.fillStyle = "#FFFDF7";
          ctx.beginPath();
          ctx.ellipse(ex, ey, rX * 1.05, rY * 1.05, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#1D1F28";
          ctx.beginPath();
          ctx.ellipse(ex + fDir * 0.58, ey + fDirY * 0.68, rX * 0.65, rY * 0.68, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#FFFFFF";
          ctx.beginPath();
          ctx.arc(ex - rX * 0.28 + fDir * 0.42, ey - rY * 0.28 + fDirY * 0.52, isSparkle ? 0.85 : 0.65, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const eShiftX = fDir * 0.48;
          const eShiftY = fDirY * 0.65;
          ctx.fillStyle = pal.eye;
          ctx.beginPath();
          ctx.ellipse(ex + eShiftX, ey + eShiftY, rX, rY, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = pal.eyeShine || "#FFFFFF";
          ctx.beginPath();
          ctx.arc(ex + eShiftX - rX * 0.28 + fDir * 0.28, ey + eShiftY - rY * 0.28 + fDirY * 0.34, isSparkle ? 0.85 : 0.65, 0, Math.PI * 2);
          ctx.fill();
          if (isSparkle) {
            ctx.beginPath();
            ctx.arc(ex + eShiftX + rX * 0.28, ey + eShiftY + rY * 0.32, 0.45, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      });

      ctx.strokeStyle = pal.mouthLine;
      ctx.lineWidth = 1.55;
      if (isSit && !isWatching && mood === "curious") {
        // Miệng "o" nhỏ ngơ ngác + dấu ? nhỏ
        ctx.beginPath();
        ctx.arc(0, 1.8, 1.35, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = "#FFE8A3";
        ctx.font = "bold 9px sans-serif";
        ctx.fillText("?", cabCat.lookDir >= 0 ? 11 : -15, -7.5);
      } else {
        drawCabMouthW(isMomongaCab ? 0.55 : 0.8, isMomongaCab ? 2.25 : 2.75);
      }
    }
    if (!cabGearDetached && typeof drawNoriSciFiVisor === "function") {
      drawNoriSciFiVisor(ctx, cabCat.clock);
    }
    if (typeof drawNoriWizardFaceGear === "function") {
      drawNoriWizardFaceGear(ctx, pal, cabCat.clock, wzCabRole);
    }
    if (lotrCabRole && !cabCat.isPetting && !isDizzy && !isPulling && cabCat.blinkDur <= 0 && mood !== "love" && mood !== "happy" && mood !== "proud" && mood !== "sleepy" && typeof drawNoriLotrCreatureEyes === "function") {
      drawNoriLotrCreatureEyes(ctx, lotrCabRole, lookX * 0.25, cabCat.clock);
    }
    ctx.restore();
    }

    if (!cabGearDetached && typeof drawNoriDarthVaderHelmet === "function") {
      drawNoriDarthVaderHelmet(ctx, lookX, ry, cabCat.clock, false);
    }

    // Đũa phép & Đạo cụ Harry Potter cầm tay cho Nori Tủ Kính (Đũa Cơm Nguội · Đũa Snape · Đũa Ravenclaw · Đũa Cedric)
    if (wzCabRole && typeof drawNoriWizardWeapon === "function") {
      const wzCabSide = isGrabbing || isPulling ? -1 : isPouncing ? (cabCat.pounceMoteSide || -1) : isRunning ? cabCat.dir : -1;
      const wzCabSwing =
        isPouncing && pJump > 0.1
          ? wzCabSide * (-0.38 + Math.sin(pT * 26) * 0.22)
          : isSit && (mood === "love" || mood === "happy" || mood === "proud")
          ? Math.sin(cabCat.clock * 14) * 0.24
          : 0;
      drawNoriWizardWeapon(ctx, {
        wizardChar: wzCabRole,
        rx,
        ry,
        side: wzCabSide,
        clock: cabCat.clock,
        swing: wzCabSwing,
        moveMix: isRunning ? 1 : 0,
        alert: isPouncing || mood === "happy" || mood === "love",
        pawColor: pal.body,
        outlineCol,
      });
    }

    // Đạo cụ Trung Địa cầm tay cho Nori Tủ Kính (Sting · Gậy Gandalf Xám/Trắng · Roi lửa Balrog)
    if (lotrCabRole && typeof drawNoriLotrWeapon === "function") {
      const ltCabSide = isGrabbing || isPulling ? -1 : isPouncing ? (cabCat.pounceMoteSide || -1) : isRunning ? cabCat.dir : -1;
      const ltCabSwing =
        isPouncing && pJump > 0.1
          ? ltCabSide * (-0.38 + Math.sin(pT * 26) * 0.22)
          : isSit && (mood === "love" || mood === "happy" || mood === "proud")
          ? Math.sin(cabCat.clock * 14) * 0.24
          : 0;
      drawNoriLotrWeapon(ctx, {
        lotrChar: lotrCabRole,
        rx,
        ry,
        side: ltCabSide,
        clock: cabCat.clock,
        swing: ltCabSwing,
        moveMix: isRunning ? 1 : 0,
        pawColor: pal.body,
        outlineCol,
      });
    }

    // Kiếm Laser Lightsaber cùng màu theme Star Wars trên tay Nori Tủ Kính!
    if (typeof drawNoriLightsaber === "function" && typeof isSciFiSurface === "function" && isSciFiSurface()) {
      // Khi đang nắm mép cửa kính bên phải để kéo đóng -> chuyển kiếm sang tay trái (-1) để khỏi đụng cửa!
      const sSide =
        isGrabbing || isPulling
          ? -1
          : isPouncing
          ? (cabCat.pounceMoteSide || -1)
          : isRunning
          ? cabCat.dir
          : -1;
      const sSwing =
        isPouncing && pJump > 0.1
          ? sSide * (-0.42 + Math.sin(pT * 28) * 0.25)
          : isSit && (mood === "love" || mood === "happy" || mood === "proud")
          ? Math.sin(cabCat.clock * 14) * 0.26
          : 0;
      drawNoriLightsaber(ctx, {
        rx,
        ry,
        side: sSide,
        clock: cabCat.clock,
        swing: sSwing,
        length: 17.0,
        moveMix: isRunning ? 1 : 0,
        pawColor: pal.body,
        outlineCol,
      });
    }

  }

  ctx.restore();

  // 2 ngôi sao vàng xoay vòng trên đầu lúc Nori chóng mặt @_@
  if (isDizzy && !isDizzyShake && typeof drawNoriSparkle === "function") {
    for (let s = 0; s < 2; s++) {
      const ang = cabCat.clock * 7.5 + s * Math.PI;
      const sx = cabCat.x + Math.cos(ang) * 14.5;
      const sy = groundY - 29 + Math.sin(ang) * 3.4;
      drawNoriSparkle(ctx, sx, sy, 3.5 + Math.sin(ang) * 0.6, 0.92);
    }
  }

  // Hạt sao sáng vàng lơ lửng trêu Nori khi chạy tới (toPounce) & lúc vồ sao (pounceDust)
  const isToPounce = cabCat.phase === "toPounce";
  if (isToPounce || (isPouncing && pT < 0.86)) {
    const mSide = cabCat.pounceMoteSide || -1;
    const anchorX = isToPounce ? cabCat.pounceTargetX : cabCat.x;
    let mx = anchorX + mSide * 15 + Math.sin(cabCat.clock * 8) * 2.2;
    let my = isToPounce
      ? 7 + Math.min(1, cabCat.pounceRunTime / 0.55) * 6 + Math.cos(cabCat.clock * 6) * 1.4
      : 13 + Math.min(1, pT / 0.45) * 7 + Math.cos(cabCat.clock * 6) * 1.4;
    let mAlpha = isToPounce
      ? Math.min(0.95, 0.25 + cabCat.pounceRunTime * 2.4)
      : cabCat.pounceRunTime > 0
      ? 0.95
      : Math.min(0.95, 0.25 + pT * 5);
    if (isPouncing && pT > 0.56) {
      const escP = (pT - 0.56) / 0.30;
      mx += mSide * escP * 24;
      my -= escP * 18;
      mAlpha = Math.max(0, 1 - escP);
    }
    if (mAlpha > 0.04) {
      ctx.save();
      ctx.globalAlpha = mAlpha;
      if (typeof isSciFiSurface === "function" && isSciFiSurface()) {
        // Quả cầu tập huấn Jedi Training Remote (Marksman-H) bay lơ lửng trêu Nori!
        const sp = getSciFiPropPalette();
        const mg = ctx.createRadialGradient(mx, my, 0.5, mx, my, 9.0);
        mg.addColorStop(0, `rgba(${sp.coreRgb || "255, 255, 255"}, 0.85)`);
        mg.addColorStop(0.45, `rgba(${sp.ledRgb}, 0.36)`);
        mg.addColorStop(1, `rgba(${sp.ledRgb}, 0)`);
        ctx.fillStyle = mg;
        ctx.beginPath(); ctx.arc(mx, my, 9.0, 0, Math.PI * 2); ctx.fill();

        const sg = ctx.createRadialGradient(mx - 1.2, my - 1.2, 0.4, mx, my, 3.8);
        sg.addColorStop(0, "#E4ECF6");
        sg.addColorStop(0.6, "#8899AE");
        sg.addColorStop(1, "#394658");
        ctx.fillStyle = sg;
        ctx.strokeStyle = "#141C28";
        ctx.lineWidth = 0.85;
        ctx.beginPath(); ctx.arc(mx, my, 3.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // Rãnh xích đạo & các mắt bắn laser đỏ/xanh đặc trưng
        ctx.strokeStyle = "rgba(20,28,40,0.65)";
        ctx.lineWidth = 0.7;
        ctx.beginPath(); ctx.moveTo(mx - 3.4, my); ctx.lineTo(mx + 3.4, my); ctx.stroke();
        ctx.fillStyle = sp.led;
        ctx.beginPath();
        ctx.arc(mx - 1.3, my - 1.3, 0.9, 0, Math.PI * 2);
        ctx.arc(mx + 1.5, my + 1.1, 0.85, 0, Math.PI * 2);
        ctx.fill();
      } else if (typeof isChiikawaSurface === "function" && isChiikawaSurface()) {
        const cp = getChiikawaPropPalette();
        const mg = ctx.createRadialGradient(mx, my, 0.5, mx, my, 9.0);
        mg.addColorStop(0, "rgba(255,255,255,0.94)");
        mg.addColorStop(0.5, `rgba(${cp.sparkRgb},0.36)`);
        mg.addColorStop(1, `rgba(${cp.sparkRgb},0)`);
        ctx.fillStyle = mg;
        ctx.beginPath(); ctx.arc(mx, my, 9.0, 0, Math.PI * 2); ctx.fill();
        // Quả đào hồng chín mọng bay trêu Momonga!
        ctx.fillStyle = "#FFB6C8";
        ctx.strokeStyle = outlineCol;
        ctx.lineWidth = 0.95;
        ctx.beginPath();
        ctx.moveTo(mx, my - 3.8);
        ctx.bezierCurveTo(mx + 4.8, my - 4.0, mx + 4.8, my + 3.0, mx, my + 4.2);
        ctx.bezierCurveTo(mx - 4.8, my + 3.0, mx - 4.8, my - 4.0, mx, my - 3.8);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#6FC998";
        ctx.beginPath(); ctx.ellipse(mx + 2.0, my - 4.0, 2.2, 1.1, -0.45, 0, Math.PI * 2); ctx.fill();
      } else if (typeof isLotrSurface === "function" && isLotrSurface()) {
        const lpPnc = typeof getLotrPropPalette === "function" ? getLotrPropPalette() : null;
        if (lpPnc && lpPnc.isDark) {
          // Mordor: Đốm lửa tàn tro bập bùng trêu Balrog-Nori!
          const flk = Math.sin(cabCat.clock * 24) * 1.0;
          const mg = ctx.createRadialGradient(mx, my, 0.5, mx, my, 9.2);
          mg.addColorStop(0, "rgba(255, 242, 152, 0.96)");
          mg.addColorStop(0.48, "rgba(255, 102, 24, 0.46)");
          mg.addColorStop(1, "rgba(255, 86, 18, 0)");
          ctx.fillStyle = mg;
          ctx.beginPath(); ctx.arc(mx, my, 9.2, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#FF6E1A";
          ctx.beginPath();
          ctx.moveTo(mx, my - 5.2 - flk * 0.5);
          ctx.quadraticCurveTo(mx + 3.8, my + 0.5, mx, my + 3.6);
          ctx.quadraticCurveTo(mx - 3.8, my + 0.5, mx, my - 5.2 - flk * 0.5);
          ctx.fill();
          ctx.fillStyle = "#FFF09A";
          ctx.beginPath(); ctx.arc(mx, my + 0.6, 1.5, 0, Math.PI * 2); ctx.fill();
        } else {
          // Shire / Minas Tirith / Rivendell: Con bướm đêm trắng phát sáng của Gandalf vỗ cánh trêu Nori!
          const flap = Math.sin(cabCat.clock * 32) * 0.55;
          const mg = ctx.createRadialGradient(mx, my, 0.5, mx, my, 9.0);
          mg.addColorStop(0, "rgba(232, 248, 255, 0.92)");
          mg.addColorStop(0.48, "rgba(154, 214, 255, 0.36)");
          mg.addColorStop(1, "rgba(154, 214, 255, 0)");
          ctx.fillStyle = mg;
          ctx.beginPath();
          ctx.arc(mx, my, 9.0, 0, Math.PI * 2);
          ctx.fill();
          [-1, 1].forEach((side) => {
            ctx.save();
            ctx.translate(mx + side * 1.4, my);
            ctx.rotate(side * (-0.25 + flap));
            ctx.fillStyle = "rgba(244, 250, 255, 0.94)";
            ctx.strokeStyle = "rgba(96, 134, 178, 0.72)";
            ctx.lineWidth = 0.7;
            ctx.beginPath();
            ctx.ellipse(side * 3.4, -1.0, 3.8, 2.2, side * -0.22, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          });
          ctx.fillStyle = "#5B6A7A";
          ctx.beginPath();
          ctx.ellipse(mx, my + 0.4, 1.1, 2.5, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (typeof isWizardSurface === "function" && isWizardSurface()) {
        // Trái bóng Golden Snitch vàng có đôi cánh trắng vỗ phành phạch trêu Nori!
        const flap = Math.sin(cabCat.clock * 38) * 0.55;
        const mg = ctx.createRadialGradient(mx, my, 0.5, mx, my, 8.5);
        mg.addColorStop(0, "rgba(255, 248, 200, 0.92)");
        mg.addColorStop(0.45, "rgba(255, 208, 86, 0.36)");
        mg.addColorStop(1, "rgba(255, 208, 86, 0)");
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.arc(mx, my, 8.5, 0, Math.PI * 2);
        ctx.fill();

        // 2 cánh trắng mảnh vỗ nhanh 2 bên bóng Snitch
        [-1, 1].forEach((side) => {
          ctx.save();
          ctx.translate(mx + side * 2.2, my - 0.5);
          ctx.rotate(side * (-0.35 + flap));
          ctx.fillStyle = "rgba(255, 253, 248, 0.92)";
          ctx.strokeStyle = "rgba(120, 92, 42, 0.72)";
          ctx.lineWidth = 0.75;
          ctx.beginPath();
          ctx.ellipse(side * 3.8, -0.6, 4.1, 1.55, side * -0.18, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        });

        // Thân bóng vàng Snitch
        const sg = ctx.createRadialGradient(mx - 0.8, my - 0.8, 0.3, mx, my, 2.9);
        sg.addColorStop(0, "#FFF9D6");
        sg.addColorStop(0.55, "#F2BE3E");
        sg.addColorStop(1, "#A87416");
        ctx.fillStyle = sg;
        ctx.strokeStyle = "#4A3210";
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.arc(mx, my, 2.7, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        const mg = ctx.createRadialGradient(mx, my, 0.5, mx, my, 7.5);
        mg.addColorStop(0, "rgba(255, 255, 245, 0.98)");
        mg.addColorStop(0.35, "rgba(255, 232, 145, 0.72)");
        mg.addColorStop(1, "rgba(255, 220, 120, 0)");
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.arc(mx, my, 7.5, 0, Math.PI * 2);
        ctx.fill();
        if (typeof drawNoriSparkle === "function") {
          drawNoriSparkle(ctx, mx, my, 3.0, mAlpha);
        }
      }
      ctx.restore();
    }
  }

  drawCabGearOverlay(groundY - bounce, 0);
  drawCabCatParticles(ctx, outlineCol, false);
}

function resumeCabinetOrbitIfVisible() {
  if (cabinetAnimId !== null) return;
  if (!cabinetActiveStage || !cabinetActiveStage.isConnected || !cabinetActiveSpecs.length) return;
  if ((state.merchView || "list") !== "gallery") return;
  if (!isCabinetViewActive()) return;

  const stageEl = cabinetActiveStage;
  const specs = cabinetActiveSpecs;
  cabinetStageW = stageEl.clientWidth || 320;
  cabinetStageH = stageEl.clientHeight || 376;
  cabinetNeedsLayout = true;
  try { refreshCabinetStaticBg(); } catch (err) { console.error('[CabinetBG]', err); }
  syncCabinetCatSize();
  let lastTs = performance.now();

  const tick = (now) => {
    if (!stageEl.isConnected || !isCabinetViewActive()) {
      cabinetAnimId = null;
      return;
    }
    const isIdleClosed =
      !cabinetIsOpen &&
      !cabinetDragging &&
      !cabinetNeedsLayout &&
      Math.abs(cabinetVelY) < 0.001 &&
      Math.abs(cabinetVelX) < 0.001 &&
      cabCat.phase === "sit" &&
      !cabCat.isPetting &&
      cabCat.bellyTimer <= 0 &&
      cabCat.dizzyTimer <= 0 &&
      cabCat.evalNod <= 0 &&
      !cabCat.ptrActive &&
      cabCat.watchMix < 0.02 &&
      cabCat.mood === "normal" &&
      (!cabCat.gearDrop || cabCat.gearDrop.mix <= 0.005 || (cabCat.gearDrop.mix >= 0.995 && (cabCat.gearDrop.bounceT <= 0 || cabCat.gearDrop.bounceT >= 1))) &&
      (!cabCat.particles || cabCat.particles.length === 0);
    if (isIdleClosed && now - lastTs < 48) {
      cabCat._wasIdleClosed = true;
      cabinetAnimId = requestAnimationFrame(tick);
      return;
    }
    const rawDt = (now - lastTs) / 1000;
    const capDt = cabCat._resetDt || (!isIdleClosed && cabCat._wasIdleClosed) ? 0.016 : (isIdleClosed ? 0.055 : 0.033);
    const dt = Math.min(capDt, Math.max(0.004, rawDt));
    cabCat._resetDt = false;
    cabCat._wasIdleClosed = isIdleClosed;
    lastTs = now;

    // Chỉ cập nhật 17 thẻ 3D khi đang kéo hoặc có quán tính -> siêu mượt 60fps trên iPhone!
    if (!cabinetDragging && (Math.abs(cabinetVelY) > 0.001 || Math.abs(cabinetVelX) > 0.001)) {
      cabinetRotY += cabinetVelY * dt;
      cabinetRotX = Math.max(-1.18, Math.min(1.18, cabinetRotX + cabinetVelX * dt));
      const damp = Math.exp(-5.6 * dt);
      cabinetVelY *= damp;
      cabinetVelX *= damp;
      if (Math.abs(cabinetVelY) < 0.004) cabinetVelY = 0;
      if (Math.abs(cabinetVelX) < 0.004) cabinetVelX = 0;
      cabinetNeedsLayout = true;
    }

    if (cabinetNeedsLayout) {
      layoutCabinetItems(stageEl, specs);
      cabinetNeedsLayout = false;
    }

    updateAndDrawCabinetDust(dt);
    updateAndDrawCabinetCat(dt);
    cabinetAnimId = requestAnimationFrame(tick);
  };
  cabinetAnimId = requestAnimationFrame(tick);
}

function startCabinetOrbit(stageEl, itemEls) {
  stopCabinetOrbit();
  cabinetActiveStage = null;
  cabinetActiveSpecs = [];
  if (!stageEl || !itemEls.length) return;
  const n = itemEls.length;
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));

  // Xếp các món quà đều quanh mặt cầu 3D (Fibonacci Sphere)
  const specs = itemEls.map((el, i) => {
    let ux = 0;
    let uy = 0;
    let uz = 0.35;
    if (n === 1) {
      ux = 0; uy = 0; uz = 0.35;
    } else if (n === 2) {
      const side = i === 0 ? -1 : 1;
      ux = side * 0.78;
      uy = side * 0.1;
      uz = -side * 0.56;
    } else {
      const y = 1 - ((i + 0.5) * 2) / n;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * i;
      ux = Math.cos(theta) * r;
      uy = y * 0.92;
      uz = Math.sin(theta) * r;
    }
    return {
      el,
      cabKey: el.dataset.cabItem || "",
      itemName: el.dataset.cabName || "",
      groupTitle: el.dataset.cabGroup || "",
      price: Number(el.dataset.cabPrice) || 0,
      qty: Math.max(1, Number(el.dataset.cabQty) || 1),
      status: el.dataset.cabStatus || "Đã có",
      ux,
      uy,
      uz,
      phase: i * 1.15,
      bobFreq: 1.35 + (i % 3) * 0.22,
    };
  });

  cabinetActiveStage = stageEl;
  cabinetActiveSpecs = specs;
  cabinetStageW = stageEl.clientWidth || 320;
  cabinetStageH = stageEl.clientHeight || 376;
  try { refreshCabinetStaticBg(); } catch (err) { console.error('[CabinetBG]', err); }
  layoutCabinetItems(stageEl, specs);
  cabinetNeedsLayout = false;
  resumeCabinetOrbitIfVisible();
}

document.addEventListener("visibilitychange", () => {
  if (document.hidden) stopCabinetOrbit();
  else resumeCabinetOrbitIfVisible();
});

function findLinkedSeriesForGiftGroup(g) {
  if (!g || !g.title) return null;
  if (typeof findMatchingSeriesByTitle === "function") {
    return findMatchingSeriesByTitle(g.title);
  }
  const clean = normVN(g.title);
  const compact = clean.replace(/\s+/g, "");
  return (state.series || []).find((s) => {
    const st = normVN(s.title);
    return st === clean || st.replace(/\s+/g, "") === compact;
  }) || null;
}

function findLinkedGiftGroupForSeries(s) {
  if (!s || !s.title) return null;
  const sNorm = normVN(s.title);
  const sComp = sNorm.replace(/\s+/g, "");
  const aliasNorms = (s.aliases || "")
    .split(",")
    .map((a) => normVN(a))
    .filter(Boolean);
  let hit = (state.giftGroups || []).find((g) => {
    const gNorm = normVN(g.title);
    const gComp = gNorm.replace(/\s+/g, "");
    if (gNorm === sNorm || gComp === sComp) return true;
    return aliasNorms.some((a) => a === gNorm || a.replace(/\s+/g, "") === gComp);
  });
  if (hit) return hit;
  return (state.giftGroups || []).find((g) => findLinkedSeriesForGiftGroup(g)?.id === s.id) || null;
}

function getGiftGroupCoverSrc(g) {
  if (!g) return "";
  if (g.customCover) {
    const custom = resolveImg(g.cover);
    if (custom) return custom;
  }
  const linked = findLinkedSeriesForGiftGroup(g);
  const seriesCover = linked ? resolveImg(linked.cover) : "";
  if (seriesCover) return seriesCover;
  const ownCover = resolveImg(g.cover);
  if (ownCover) return ownCover;
  const firstGiftImg = (g.gifts || []).find((x) => resolveImg(x.image))?.image || "";
  return resolveImg(firstGiftImg);
}

function getGiftGroupCoverPosY(g) {
  if (!g) return 25;
  if (g.customPosY) return getCoverPosY(g);
  const linked = findLinkedSeriesForGiftGroup(g);
  if (linked && resolveImg(linked.cover)) return getCoverPosY(linked);
  return getCoverPosY(g);
}

function getPinnedGiftHunts() {
  return (state.pinned || []).filter((p) => p && (p.type === "gift" || p.type === "fes"));
}

function getPinnedGiftHuntsForGroup(g) {
  if (!g) return [];
  const linked = findLinkedSeriesForGiftGroup(g);
  const gNorm = normVN(g.title);
  const gComp = gNorm.replace(/\s+/g, "");
  return getPinnedGiftHunts().filter((p) => {
    if (linked && p.linkedSeriesId && p.linkedSeriesId === linked.id) return true;
    const refTitle = p.linkedSeriesTitle || p.title || "";
    const pNorm = normVN(refTitle);
    const pComp = pNorm.replace(/\s+/g, "");
    if (!pComp || !gComp) return false;
    if (pNorm === gNorm || pComp === gComp) return true;
    const minL = Math.min(pComp.length, gComp.length);
    const maxL = Math.max(pComp.length, gComp.length);
    if (minL < 5 || minL / maxL < 0.78) return false;
    const shorter = pNorm.length <= gNorm.length ? pNorm : gNorm;
    const longer = pNorm.length <= gNorm.length ? gNorm : pNorm;
    return (` ${longer} `).includes(` ${shorter} `);
  });
}

function renderMerch() {
  const kpiEl = document.getElementById("giftSummaryKpis");
  const container = document.getElementById("merchContainer");
  const q = normVN(filters.merchSearch);

  // Thống kê tổng toàn bộ quà (đồng bộ cả quà đang săn từ tab Săn kèo)
  let totalQtyAll = 0;
  let totalTypesAll = 0;
  let totalSpentAll = 0;
  let totalOwnedAll = 0;
  let totalHuntAll = 0;

  state.giftGroups.forEach((g) => {
    const st = getGroupGiftStats(g);
    totalQtyAll += st.qty;
    totalTypesAll += st.itemCount;
    totalSpentAll += st.spent;
    totalOwnedAll += st.owned;
    totalHuntAll += st.hunting;
  });

  const pinnedGiftHunts = getPinnedGiftHunts();
  totalHuntAll += pinnedGiftHunts.length;

  kpiEl.innerHTML = `
    <div class="gift-kpi">
      <div class="gift-kpi-label">Tổng số quà</div>
      <div class="gift-kpi-val mono">${totalQtyAll}</div>
      <div class="small-muted" style="font-size:10.5px;">${totalTypesAll} loại món</div>
    </div>
    <div class="gift-kpi">
      <div class="gift-kpi-label">Bộ có quà</div>
      <div class="gift-kpi-val mono">${state.giftGroups.length}</div>
      <div class="small-muted" style="font-size:10.5px;">Truyện & sách</div>
    </div>
    <div class="gift-kpi">
      <div class="gift-kpi-label">Tiền quà</div>
      <div class="gift-kpi-val mono">${fmtMoney(totalSpentAll)}</div>
      <div class="small-muted" style="font-size:10.5px;">Tổng đã chi</div>
    </div>`;

  document.getElementById("merchStatusSummary").textContent =
    `Đã có ${totalOwnedAll} · Săn ${totalHuntAll}`;

  let list = state.giftGroups.filter((g) => {
    if (filters.merchPub !== "Tất cả" && !matchPublisherFilter(g.publisher, filters.merchPub)) {
      return false;
    }
    if (q) {
      const giftNames = (g.gifts || []).map((it) => `${it.name} ${it.note || ""}`).join(" ");
      const hay = normVN(`${g.title} ${g.publisher} ${g.note || ""} ${giftNames}`);
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (filters.merchSort === "name") {
    list = [...list].sort((a, b) => VI_COLLATOR.compare(a.title || "", b.title || ""));
  } else if (filters.merchSort === "qty") {
    const qtyMap = new Map(list.map((g) => [g.id, getGroupGiftStats(g).qty]));
    list = [...list].sort((a, b) => (qtyMap.get(b.id) || 0) - (qtyMap.get(a.id) || 0));
  } else if (filters.merchSort === "spent") {
    const spMap = new Map(list.map((g) => [g.id, getGroupGiftStats(g).spent]));
    list = [...list].sort((a, b) => (spMap.get(b.id) || 0) - (spMap.get(a.id) || 0));
  }

  const filteredQty = list.reduce((a, g) => a + getGroupGiftStats(g).qty, 0);
  document.getElementById("merchCountLabel").textContent = `${list.length} bộ có quà · ${filteredQty} quà`;

  stopCabinetOrbit();
  cabinetActiveStage = null;
  cabinetActiveSpecs = [];

  if (!list.length) {
    container.innerHTML = `
      <div class="empty">
        ${state.giftGroups.length ? '<canvas class="search-cat-canvas" data-search-cat="1" aria-hidden="true"></canvas>' : ""}
        <div class="empty-title">${state.giftGroups.length ? "Không tìm thấy truyện/quà phù hợp" : "Chưa có truyện tranh hay sách có quà nào"}</div>
        <div class="empty-desc">Tạo từng đầu truyện tranh/sách có quà, rồi bấm vào để thêm tên quà, ảnh quà, số lượng và giá tiền.</div>
        ${state.giftGroups.length ? "" : `<button class="btn btn-primary" id="emptyAddGiftGroupBtn">+ Tạo truyện có quà đầu tiên</button>`}
      </div>`;
    const btn = document.getElementById("emptyAddGiftGroupBtn");
    if (btn) btn.addEventListener("click", () => openGiftGroupForm());
    if (typeof mountSearchMagnifierCat === "function") mountSearchMagnifierCat(container);
    return;
  }

  const merchMode = state.merchView || "list";
  document.querySelectorAll("#merchViewSeg button").forEach((b) =>
    b.classList.toggle("active", b.dataset.mmode === merchMode)
  );

  if (merchMode === "gallery") {
    const allCards = [];
    list.forEach((g) => {
      (g.gifts || []).forEach((it) => {
        if (q) {
          const hay = normVN(`${g.title} ${g.publisher} ${it.name} ${it.note || ""} ${it.source || ""}`);
          if (!hay.includes(q)) return;
        }
        allCards.push({ g, it });
      });
    });

    if (!allCards.length) {
      container.innerHTML = `
        <div class="empty">
          <div class="empty-title">Tủ kính chưa có món quà nào</div>
          <div class="empty-desc">Bấm vào từng bộ ở chế độ Danh sách hoặc tạo mới để thêm ảnh standee, postcard, shikishi vào trưng bày nhé.</div>
          <button class="btn btn-sm btn-primary" id="switchBackMerchListBtn">Về Danh sách bộ</button>
        </div>`;
      const sb = container.querySelector("#switchBackMerchListBtn");
      if (sb) {
        sb.addEventListener("click", () => {
          state.merchView = "list";
          saveState();
          renderMerch();
        });
      }
      return;
    }

    const totalCabPages = Math.max(1, Math.ceil(allCards.length / CAB_PAGE_SIZE));
    if (cabinetPage >= totalCabPages) cabinetPage = totalCabPages - 1;
    if (cabinetPage < 0) cabinetPage = 0;
    const pageStart = cabinetPage * CAB_PAGE_SIZE;
    const pageCards = allCards.slice(pageStart, pageStart + CAB_PAGE_SIZE);
    const cabItemSz = pageCards.length >= 29 ? 56 : pageCards.length >= 19 ? 64 : 74;
    cabinetItemHalf = cabItemSz * 0.5;

    const missingCabRefs = [];
    pageCards.forEach(({ g, it }) => {
      if (it.image && typeof it.image === "string" && it.image.startsWith("img:") && !resolveImg(it.image)) {
        missingCabRefs.push(it.image);
      }
      if (g.cover && typeof g.cover === "string" && g.cover.startsWith("img:") && !resolveImg(g.cover)) {
        missingCabRefs.push(g.cover);
      }
    });
    if (missingCabRefs.length) {
      window._cabImgLoadGen = (window._cabImgLoadGen || 0) + 1;
      const myGen = window._cabImgLoadGen;
      ensureImgKeysLoaded(missingCabRefs).then((loaded) => {
        if (loaded > 0 && myGen === window._cabImgLoadGen && (state.merchView || "list") === "gallery") {
          renderMerch();
        }
      });
    }

    const itemsHtml = pageCards
      .map(({ g, it }) => {
        const imgSrc = resolveImg(it.image) || getGiftGroupCoverSrc(g);
        const qty = Math.max(1, Number(it.quantity) || 1);
        return `
          <button type="button" class="cabinet-item" data-cab-item="${esc(g.id + "::" + it.id)}" data-cab-name="${esc(it.name)}" data-cab-group="${esc(g.title)}" data-cab-price="${Number(it.price) || 0}" data-cab-qty="${qty}" data-cab-status="${esc(it.status || "Đã có")}" title="${esc(it.name)} — ${esc(g.title)}">
            <span class="cabinet-item-media">
              ${
                imgSrc
                  ? `<img src="${esc(imgSrc)}" alt="${esc(it.name)}" loading="lazy" decoding="async" />`
                  : `<span class="cabinet-item-fallback">${esc(it.name)}</span>`
              }
              ${qty > 1 ? `<span class="cabinet-item-qty mono">x${qty}</span>` : ""}
            </span>
          </button>`;
      })
      .join("");

    const getCabinetHintText = () => {
      if (cabinetIsOpen) {
        return state.catEnabled === false
          ? "Vuốt giữa để xoay 3D · Kéo mép cửa vào trong để đóng"
          : "Vuốt để xoay quả cầu 3D · Chạm Nori để đóng";
      }
      return state.catEnabled === false
        ? "Tủ đang đóng · Kéo cửa ra hoặc chạm vào tủ để mở"
        : "Tủ đang đóng · Chạm kính hoặc Nori để mở";
    };

    const cabPagerHtml =
      totalCabPages > 1
        ? `<div class="cab-pager">
             <button type="button" class="btn btn-sm" id="cabPrevPageBtn" style="height:26px;" ${cabinetPage <= 0 ? "disabled" : ""}>‹ Tủ trước</button>
             <span class="mono small-muted">Tủ ${cabinetPage + 1}/${totalCabPages} · ${pageCards.length}/${allCards.length} món</span>
             <button type="button" class="btn btn-sm" id="cabNextPageBtn" style="height:26px;" ${cabinetPage >= totalCabPages - 1 ? "disabled" : ""}>Tủ sau ›</button>
           </div>`
        : "";

    container.innerHTML = `
      <div class="cabinet-wrap" style="--cab-item-sz:${cabItemSz}px;">
        <div class="cabinet-frame ${cabinetIsOpen ? "is-open" : ""} ${state.catEnabled === false ? "no-cat" : ""}" id="giftCabinetFrame">
          <div class="cabinet-stage" id="giftCabinetStage">
            <img class="cabinet-static-bg" id="cabinetStaticBg" src="" alt="" decoding="async" />
            <canvas class="cabinet-dust-canvas" id="cabinetDustCanvas" aria-hidden="true"></canvas>
            ${itemsHtml}
            <div class="cabinet-doors" id="giftCabinetDoors">
              <div class="cabinet-door cabinet-door-left"><span class="cabinet-handle"></span></div>
              <div class="cabinet-door cabinet-door-right"><span class="cabinet-handle"></span></div>
            </div>
            <div class="cabinet-edge-grip cabinet-edge-grip-left" data-edge-grip="left" aria-hidden="true"><span></span></div>
            <div class="cabinet-edge-grip cabinet-edge-grip-right" data-edge-grip="right" aria-hidden="true"><span></span></div>
          </div>
          <canvas class="cabinet-cat-canvas" id="cabinetCatCanvas" aria-hidden="true"></canvas>
          <button type="button" class="cabinet-cat-hit" id="cabinetCatHit" aria-label="Chạm Nori để mở hoặc đóng tủ kính" style="${state.catEnabled === false ? "display:none;" : ""}"></button>
        </div>
        <div class="cabinet-selected-line ${cabinetIsOpen ? "" : "is-hidden"}" id="cabinetSelectedLine"></div>
        ${cabPagerHtml}
        <div class="cabinet-sub-tip small-muted" id="cabinetStateHint">${getCabinetHintText()}</div>
      </div>`;

    const frameEl = container.querySelector("#giftCabinetFrame");
    const stageEl = container.querySelector("#giftCabinetStage");
    const catHitEl = container.querySelector("#cabinetCatHit");
    const stateHint = container.querySelector("#cabinetStateHint");
    const selLineEl = container.querySelector("#cabinetSelectedLine");
    cabinetSelectedEl = selLineEl;
    cabinetLastSelKey = "";

    const syncDoorUI = () => {
      frameEl.classList.toggle("is-open", cabinetIsOpen);
      frameEl.classList.toggle("no-cat", state.catEnabled === false);
      if (!cabinetIsOpen) {
        cabinetDragging = false;
        cabinetVelY = 0;
        cabinetVelX = 0;
        stageEl.classList.remove("is-dragging");
      }
      stateHint.textContent = getCabinetHintText();
      cabinetLastSelKey = "";
      cabinetNeedsLayout = true;
      if (cabinetActiveSpecs.length) {
        const curSel = cabinetActiveSpecs.find((sp) => sp._lastSel) || cabinetActiveSpecs[0];
        updateCabinetSelectedLine(curSel);
      }
    };

    if (selLineEl) {
      selLineEl.addEventListener("click", () => {
        if (!cabinetIsOpen || !selLineEl.dataset.cabItem) return;
        const [gid, iid] = selLineEl.dataset.cabItem.split("::");
        const g = state.giftGroups.find((x) => x.id === gid);
        const it = g && (g.gifts || []).find((x) => x.id === iid);
        if (g && it) {
          SFX.openBook();
          openGiftItemForm(gid, iid);
        }
      });
    }

    initCabinetDust(container.querySelector("#cabinetDustCanvas"));
    initCabinetCat(container.querySelector("#cabinetCatCanvas"), catHitEl, frameEl);

    const setCabinetOpen = (openVal, opts = {}) => {
      if (cabinetIsOpen === openVal) return;
      if (openVal) {
        const act = opts.fromKnock ? "knockOpen" : "open";
        triggerCabinetCatAction(
          act,
          () => {
            cabinetIsOpen = true;
            cabCat.lastEvalKey = "";
            cabCat.pounceCD = 5.0 + Math.random() * 4.5;
            if (state.catEnabled !== false && isCatSoundOn()) SFX.catGlassOpen();
            else SFX.openBook();
            syncDoorUI();
          },
          opts
        );
      } else {
        triggerCabinetCatAction("close", () => {
          cabinetIsOpen = false;
          cabCat.lastEvalKey = "";
          cabCat.dizzyTimer = 0;
          cabCat.spinAccum = 0;
          cabCat.ptrActive = false;
          cabCat.wipeCD = 8.5 + Math.random() * 6.0;
          if (state.catEnabled !== false && isCatSoundOn()) SFX.catGlassClose();
          else SFX.close();
          syncDoorUI();
        });
      }
    };

    if (catHitEl) {
      let lastCatTapTs = 0;
      bindUniversalCatPetting(catHitEl, {
        charId: () => (typeof isLotrSurface === "function" && isLotrSurface() && typeof getLotrCharForSlot === "function" ? getLotrCharForSlot("cabinet") : "momonga"),
        stopProp: true,
        onTap: () => {
          const now = performance.now();
          if (now - lastCatTapTs < 260) return;
          lastCatTapTs = now;
          setCabinetOpen(!cabinetIsOpen);
        },
        onPetStart: () => {
          if (cabCat.phase === "toWipe" || cabCat.phase === "wiping" || cabCat.phase === "toPounce" || cabCat.phase === "pounceDust") {
            cabCat.phase = "sit";
            cabCat.timer = 0;
          }
          cabCat.dizzyTimer = 0;
          cabCat.isPetting = true;
          cabCat.bellyTimer = 0;
          cabCat.fxCD = 0.06;
          spawnCabCatParticle("heart", cabCat.x, 14, { vx: 0, vy: -15, life: 0.9, size: 4.8 });
          resumeCabinetOrbitIfVisible();
        },
        onPetEnd: () => {
          cabCat.isPetting = false;
          cabCat.bellyTimer = 3.4;
          if (typeof isChiikawaSurface === "function" && isChiikawaSurface()) {
            cabCat.fluffTimer = 1.5;
            if (typeof SFX.catSquirrelFx === "function") SFX.catSquirrelFx("cuteBeg");
          }
          cabCat.fxCD = 0.25;
          spawnCabCatParticle("heart", cabCat.x - 10, 16, { vx: -7, vy: -15, life: 0.95, size: 4.5 });
          spawnCabCatParticle("heart", cabCat.x + 10, 14, { vx: 7, vy: -17, life: 1.0, size: 4.8 });
          spawnCabCatParticle("star", cabCat.x, 12, { vx: 0, vy: -13, life: 0.88, size: 3.9 });
        },
      });
    }

    // Kéo tay xoay khối cầu 3D (có quán tính) + khi ẩn Nori cho phép kéo trực tiếp 2 cánh cửa kính đóng/mở bằng tay!
    let activePtrId = null;
    let startX = 0;
    let startY = 0;
    let lastX = 0;
    let lastY = 0;
    let lastMoveTs = 0;
    let didDrag = false;
    let downTarget = null;
    let doorDragMode = ""; // "" | "close" | "open"
    let doorDragSide = ""; // "left" | "right"
    let doorDragPendingSide = "";
    let doorStageRect = null;
    let doorCurAng = 0;
    let doorLastVelX = 0;

    const releaseManualDoor = (targetOpen) => {
      // Gỡ class is-pulling-close trước khi xoá inline transform để Safari tự chạy transition đóng/mở mượt từ góc tay đang cầm!
      if (cabCat.frameEl) {
        cabCat.frameEl.classList.remove("is-pulling-close");
        void cabCat.frameEl.offsetWidth;
      }
      if (cabCat.doorL) {
        cabCat.doorL.style.transform = "";
        cabCat.doorL.style.opacity = "";
      }
      if (cabCat.doorR) {
        cabCat.doorR.style.transform = "";
        cabCat.doorR.style.opacity = "";
      }
      const changed = cabinetIsOpen !== targetOpen;
      cabinetIsOpen = targetOpen;
      if (changed) {
        if (targetOpen) SFX.openBook();
        else SFX.close();
      }
      syncDoorUI();
    };

    let knockPtrId = null;
    let knockStartX = 0;
    let knockStartY = 0;
    let knockRelX = 0;
    let knockRelY = 0;

    const spawnGlassKnockRing = (rx, ry) => {
      const ring = document.createElement("span");
      ring.className = "cabinet-knock-ring";
      ring.style.left = `${Math.round(rx)}px`;
      ring.style.top = `${Math.round(ry)}px`;
      stageEl.appendChild(ring);
      setTimeout(() => { try { ring.remove(); } catch {} }, 540);
    };

    const syncCabCatPointer = (clientX, clientY, rectOverride = null) => {
      if (state.catEnabled === false) return;
      if (cabCat.phase === "toPounce" || cabCat.phase === "pounceDust") return;
      const rect = rectOverride || doorStageRect || stageEl.getBoundingClientRect();
      const sw = Math.max(1, rect.width);
      const sh = Math.max(1, rect.height);
      const relX = clientX - rect.left;
      const relY = clientY - rect.top;
      const catX = cabCat.w >= 40 ? cabCat.x : sw - 44;
      const midY = sh * 0.50;
      const rawY = relY < midY
        ? (relY - midY) / Math.max(60, midY)
        : (relY - midY) / Math.max(50, sh * 0.40);
      cabCat.ptrActive = true;
      cabCat.ptrNormX = Math.max(-1, Math.min(1, (relX - catX) / Math.max(85, sw * 0.35)));
      cabCat.ptrNormY = Math.max(-1, Math.min(1, rawY));
    };

    stageEl.addEventListener("pointerdown", (e) => {
      if (activePtrId !== null) return;
      const rect = stageEl.getBoundingClientRect();
      const relX = e.clientX - rect.left;
      const relY = e.clientY - rect.top;
      const sw = Math.max(1, rect.width);
      if (state.catEnabled !== false) {
        syncCabCatPointer(e.clientX, e.clientY, rect);
      }

      if (!cabinetIsOpen) {
        // Khi tủ đóng & có Nori: ghi nhận cú chạm nhẹ (gõ kính) mà vẫn giữ nguyên vuốt dọc cuộn trang!
        if (state.catEnabled !== false) {
          knockPtrId = e.pointerId;
          knockStartX = e.clientX;
          knockStartY = e.clientY;
          knockRelX = relX;
          knockRelY = relY;
          return;
        }
        activePtrId = e.pointerId;
        startX = lastX = e.clientX;
        startY = lastY = e.clientY;
        lastMoveTs = performance.now();
        didDrag = false;
        doorDragMode = "";
        doorDragSide = relX < sw * 0.5 ? "left" : "right";
        doorDragPendingSide = "";
        doorStageRect = rect;
        doorCurAng = 0;
        doorLastVelX = 0;
        return;
      }

      activePtrId = e.pointerId;
      startX = lastX = e.clientX;
      startY = lastY = e.clientY;
      lastMoveTs = performance.now();
      didDrag = false;
      downTarget = e.target;
      doorDragMode = "";
      doorDragSide = "";
      doorDragPendingSide = "";
      doorStageRect = rect;
      doorLastVelX = 0;
      cabinetVelY = 0;
      cabinetVelX = 0;

      // Khi ẩn Nori & tủ đang mở: chạm mép trái/phải hoặc tay nắm mép cửa để kéo đóng tủ kính!
      if (state.catEnabled === false) {
        const gripEl = e.target && e.target.closest ? e.target.closest("[data-edge-grip]") : null;
        if (gripEl) {
          doorDragMode = "close";
          doorDragSide = gripEl.dataset.edgeGrip === "left" ? "left" : "right";
          doorCurAng = getCabinetEdgeAngleDeg(sw);
          setDoorAngleDeg(doorCurAng);
        } else if (relX <= 36) {
          doorDragPendingSide = "left";
        } else if (relX >= sw - 36) {
          doorDragPendingSide = "right";
        }
      }
      stageEl.setPointerCapture?.(e.pointerId);
    });

    stageEl.addEventListener("pointermove", (e) => {
      if (state.catEnabled !== false) {
        if (e.pointerId === activePtrId || e.pointerId === knockPtrId || e.pointerType === "mouse") {
          syncCabCatPointer(e.clientX, e.clientY, e.pointerId === activePtrId ? doorStageRect : null);
        }
      }
      if (e.pointerId !== activePtrId) return;
      const now = performance.now();
      const dt = Math.max(0.008, (now - lastMoveTs) / 1000);
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      const totalDx = e.clientX - startX;
      const totalDy = e.clientY - startY;
      const totalDist = Math.hypot(totalDx, totalDy);

      if (!cabinetIsOpen) {
        if (!doorDragMode && totalDist > 8) {
          if (Math.abs(totalDx) > Math.abs(totalDy) * 1.15) {
            doorDragMode = "open";
            doorDragSide = totalDx < 0 ? "left" : "right";
            didDrag = true;
            stageEl.setPointerCapture?.(e.pointerId);
          } else {
            // Vuốt dọc để cuộn trang bình thường
            didDrag = true;
            return;
          }
        }
        if (doorDragMode === "open" && doorStageRect) {
          e.preventDefault();
          const sw = Math.max(1, doorStageRect.width);
          const relX = e.clientX - doorStageRect.left;
          const handX = doorDragSide === "right" ? relX : (sw - relX);
          doorCurAng = setDoorAngleFromHand(handX, sw);
          doorLastVelX = dx / dt;
          lastMoveTs = now;
          lastX = e.clientX;
          lastY = e.clientY;
        }
        return;
      }

      // Kiểm tra nếu người dùng bắt đầu kéo từ sát mép trái/phải vào giữa để đóng cửa (khi ẩn Nori)
      if (!didDrag && doorDragPendingSide && totalDist > 6) {
        const inward = (doorDragPendingSide === "right" && totalDx < -4) || (doorDragPendingSide === "left" && totalDx > 4);
        if (inward && Math.abs(totalDx) >= Math.abs(totalDy) * 0.85) {
          doorDragMode = "close";
          doorDragSide = doorDragPendingSide;
          didDrag = true;
        }
        doorDragPendingSide = "";
      }

      if (doorDragMode === "close" && doorStageRect) {
        e.preventDefault();
        didDrag = true;
        const sw = Math.max(1, doorStageRect.width);
        const relX = e.clientX - doorStageRect.left;
        const handX = doorDragSide === "right" ? relX : (sw - relX);
        doorCurAng = setDoorAngleFromHand(handX, sw);
        doorLastVelX = dx / dt;
        lastMoveTs = now;
        lastX = e.clientX;
        lastY = e.clientY;
        return;
      }

      if (!didDrag && totalDist > 6) {
        didDrag = true;
        cabinetDragging = true;
        stageEl.classList.add("is-dragging");
      }
      if (!didDrag) return;
      e.preventDefault();

      lastMoveTs = now;
      lastX = e.clientX;
      lastY = e.clientY;

      const dRotY = dx * 0.0092;
      const dRotX = -dy * 0.0082;
      cabinetRotY += dRotY;
      cabinetRotX = Math.max(-1.18, Math.min(1.18, cabinetRotX + dRotX));
      cabinetVelY = Math.max(-6, Math.min(6, dRotY / dt));
      cabinetVelX = Math.max(-5, Math.min(5, dRotX / dt));

      cabinetNeedsLayout = true;
    });

    const finishDrag = (e, isCancel) => {
      if (e.pointerId !== activePtrId) return;
      activePtrId = null;
      cabinetDragging = false;
      stageEl.classList.remove("is-dragging");
      if (performance.now() - lastMoveTs > 90) {
        cabinetVelY = 0;
        cabinetVelX = 0;
        doorLastVelX = 0;
      }

      if (doorDragMode === "close") {
        const sw = (doorStageRect && doorStageRect.width) || cabinetStageW || 320;
        const edgeAng = Math.max(20, getCabinetEdgeAngleDeg(sw));
        const closedRatio = 1 - doorCurAng / edgeAng;
        const inwardFlick = (doorDragSide === "right" && doorLastVelX < -240) || (doorDragSide === "left" && doorLastVelX > 240);
        const shouldClose = !isCancel && (closedRatio >= 0.3 || (closedRatio > 0.1 && inwardFlick));
        doorDragMode = "";
        doorDragSide = "";
        doorDragPendingSide = "";
        doorStageRect = null;
        downTarget = null;
        releaseManualDoor(!shouldClose);
        return;
      }

      if (doorDragMode === "open") {
        const sw = (doorStageRect && doorStageRect.width) || cabinetStageW || 320;
        const edgeAng = Math.max(20, getCabinetEdgeAngleDeg(sw));
        const openRatio = doorCurAng / edgeAng;
        const outwardFlick = (doorDragSide === "right" && doorLastVelX > 240) || (doorDragSide === "left" && doorLastVelX < -240);
        const shouldOpen = !isCancel && (openRatio >= 0.28 || (openRatio > 0.08 && outwardFlick));
        doorDragMode = "";
        doorDragSide = "";
        doorDragPendingSide = "";
        doorStageRect = null;
        downTarget = null;
        releaseManualDoor(shouldOpen);
        return;
      }

      doorDragPendingSide = "";
      doorStageRect = null;

      if (!didDrag && !isCancel) {
        if (!cabinetIsOpen) {
          if (state.catEnabled === false) setCabinetOpen(true);
        } else {
          const itemBtn = downTarget && downTarget.closest ? downTarget.closest(".cabinet-item") : null;
          if (itemBtn && itemBtn.dataset.cabItem) {
            const [gid, iid] = itemBtn.dataset.cabItem.split("::");
            const g = state.giftGroups.find((x) => x.id === gid);
            const it = g && (g.gifts || []).find((x) => x.id === iid);
            if (g && it) {
              SFX.openBook();
              openGiftItemForm(gid, iid);
            }
          }
        }
      }
      downTarget = null;
    };

    stageEl.addEventListener("pointerup", (e) => {
      if (e.pointerType !== "mouse") cabCat.ptrActive = false;
      if (knockPtrId !== null && e.pointerId === knockPtrId) {
        knockPtrId = null;
        if (!cabinetIsOpen && state.catEnabled !== false) {
          const moved = Math.hypot(e.clientX - knockStartX, e.clientY - knockStartY);
          if (moved < 10) {
            ensureAudioCtx();
            spawnGlassKnockRing(knockRelX, knockRelY);
            setCabinetOpen(true, { fromKnock: true, knockX: knockRelX });
          }
        }
        return;
      }
      finishDrag(e, false);
    });
    stageEl.addEventListener("pointercancel", (e) => {
      cabCat.ptrActive = false;
      if (knockPtrId !== null && e.pointerId === knockPtrId) {
        knockPtrId = null;
        return;
      }
      finishDrag(e, true);
    });
    stageEl.addEventListener("pointerleave", (e) => {
      if (activePtrId === null && knockPtrId === null) {
        cabCat.ptrActive = false;
      }
    });
    stageEl.addEventListener(
      "wheel",
      (e) => {
        if (!cabinetIsOpen) return;
        e.preventDefault();
        const dx = Math.abs(e.deltaX) > 0.5 ? e.deltaX : e.shiftKey ? e.deltaY : e.deltaY * 0.85;
        const dy = Math.abs(e.deltaX) > 0.5 ? e.deltaY * 0.55 : 0;
        cabinetVelY = Math.max(-5.5, Math.min(5.5, cabinetVelY + dx * 0.012));
        cabinetVelX = Math.max(-4.5, Math.min(4.5, cabinetVelX - dy * 0.01));
        cabinetNeedsLayout = true;
        resumeCabinetOrbitIfVisible();
      },
      { passive: false }
    );

    const prevCabBtn = container.querySelector("#cabPrevPageBtn");
    if (prevCabBtn) {
      prevCabBtn.addEventListener("click", () => {
        if (cabinetPage <= 0) return;
        cabinetPage--;
        SFX.filter();
        renderMerch();
      });
    }
    const nextCabBtn = container.querySelector("#cabNextPageBtn");
    if (nextCabBtn) {
      nextCabBtn.addEventListener("click", () => {
        if (cabinetPage >= totalCabPages - 1) return;
        cabinetPage++;
        SFX.filter();
        renderMerch();
      });
    }

    const itemEls = [...stageEl.querySelectorAll(".cabinet-item")];
    startCabinetOrbit(stageEl, itemEls);
    return;
  }

  const hasAnyGiftCover = list.some((g) => Boolean(getGiftGroupCoverSrc(g)));
  const editGiftPos = Boolean(window._merchListCropEditMode) && hasAnyGiftCover;
  const giftPosBarHtml = hasAnyGiftCover
    ? `<div class="list-pos-bar">
         <span>${editGiftPos ? "Kéo thanh trượt từng dòng để chỉnh góc ảnh" : `${list.length} bộ có quà`}</span>
         <button type="button" class="btn btn-pos-toggle ${editGiftPos ? "btn-primary" : ""}" id="toggleMerchPosEditBtn">${editGiftPos ? "✓ Xong" : "Chỉnh góc ảnh"}</button>
       </div>`
    : "";

  container.innerHTML = `${giftPosBarHtml}<div class="merch-list">${list
    .map((g, idx) => {
      const st = getGroupGiftStats(g);
      const groupPinnedHunts = getPinnedGiftHuntsForGroup(g);
      const groupHuntTotal = st.hunting + groupPinnedHunts.length;
      const thumbSrc = getGiftGroupCoverSrc(g);
      const posY = getGiftGroupCoverPosY(g);
      const cardHtml = `
        <div class="gift-group-card ${idx < 18 ? "fx-card-in" : ""} ${thumbSrc ? "has-bg-cover" : ""} ${editGiftPos && thumbSrc ? "is-pos-editing" : ""}" ${idx < 18 ? `style="--stagger:${idx}"` : ""} data-open-group="${esc(g.id)}">
          ${thumbSrc ? `<div class="row-bg-cover"><img src="${esc(thumbSrc)}" style="object-position:center ${posY}%;" alt="" loading="lazy" decoding="async" /></div>` : ""}
          <div style="flex:1; min-width:0;">
            <div class="row-text-scrim">
              <div style="font-size:13.5px; font-weight:600; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(g.title)}</div>
              <div class="small-muted" style="margin-top:2px;">${esc(g.publisher)} · ${st.qty} quà${groupHuntTotal ? ` · Đang săn ${groupHuntTotal}` : ""}</div>
            </div>
          </div>
          <div class="row-text-scrim is-right" style="text-align:right; align-items:flex-end; flex-shrink:0;">
            <div class="mono" style="font-size:13px; font-weight:600;">${fmtMoney(st.spent)}</div>
            <div class="small-muted" style="margin-top:2px;">Mở →</div>
          </div>
        </div>`;
      if (editGiftPos && thumbSrc) {
        return `
          <div class="row-pos-group">
            ${cardHtml}
            <div class="row-pos-ctrl" data-mpos-ctrl="1">
              <span class="row-pos-lbl mono" data-mpos-val="${esc(g.id)}">${posY}%</span>
              <input type="range" class="row-pos-slider" min="0" max="100" value="${posY}" data-mpos-group="${esc(g.id)}" aria-label="Chỉnh góc ảnh ${esc(g.title)}" />
              <button type="button" class="row-pos-reset" data-mpos-reset="${esc(g.id)}" title="Đồng bộ lại góc ảnh bộ truyện">↺</button>
            </div>
          </div>`;
      }
      return cardHtml;
    })
    .join("")}</div>`;

  const toggleMerchPosBtn = container.querySelector("#toggleMerchPosEditBtn");
  if (toggleMerchPosBtn) {
    toggleMerchPosBtn.addEventListener("click", () => {
      window._merchListCropEditMode = !window._merchListCropEditMode;
      SFX.filter();
      renderMerch();
    });
  }

  if (editGiftPos) {
    container.querySelectorAll("[data-mpos-ctrl]").forEach((ctrl) => {
      ctrl.addEventListener("click", (e) => e.stopPropagation());
      ctrl.addEventListener("pointerdown", (e) => e.stopPropagation());
    });
    container.querySelectorAll("[data-mpos-group]").forEach((slider) => {
      const gid = slider.dataset.mposGroup;
      const grp = slider.closest(".row-pos-group");
      const img = grp ? grp.querySelector(".row-bg-cover img") : null;
      const lbl = grp ? grp.querySelector(`[data-mpos-val="${gid}"]`) : null;
      slider.addEventListener("input", () => {
        const val = Math.max(0, Math.min(100, Math.round(Number(slider.value) || 0)));
        if (img) img.style.objectPosition = `center ${val}%`;
        if (lbl) lbl.textContent = `${val}%`;
      });
      slider.addEventListener("change", () => {
        const val = Math.max(0, Math.min(100, Math.round(Number(slider.value) || 0)));
        const item = state.giftGroups.find((x) => x.id === gid);
        if (item) {
          item.coverPosY = val;
          item.customPosY = true;
          saveState();
          SFX.filter();
        }
      });
    });
    container.querySelectorAll("[data-mpos-reset]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const gid = btn.dataset.mposReset;
        const item = state.giftGroups.find((x) => x.id === gid);
        if (item) {
          item.customPosY = false;
          const syncedPos = getGiftGroupCoverPosY(item);
          item.coverPosY = syncedPos;
          const grp = btn.closest(".row-pos-group");
          const img = grp ? grp.querySelector(".row-bg-cover img") : null;
          const lbl = grp ? grp.querySelector(`[data-mpos-val="${gid}"]`) : null;
          const slider = grp ? grp.querySelector(`[data-mpos-group="${gid}"]`) : null;
          if (img) img.style.objectPosition = `center ${syncedPos}%`;
          if (lbl) lbl.textContent = `${syncedPos}%`;
          if (slider) slider.value = String(syncedPos);
          saveState();
          SFX.filter();
        }
      });
    });
  }

  container.querySelectorAll("[data-open-group]").forEach((el) => {
    el.addEventListener("click", () => {
      if (window._merchListCropEditMode) return;
      SFX.openBook();
      openGiftGroupDetail(el.dataset.openGroup);
    });
  });
}

// Tạo / Sửa đầu Truyện tranh / Sách có quà
async function openGiftGroupForm(groupId = null, prefillSeriesId = null) {
  const modalTok = claimModalOpenToken();
  const g = groupId ? state.giftGroups.find((x) => x.id === groupId) : null;
  const prefillS = !g && prefillSeriesId ? (state.series || []).find((x) => x.id === prefillSeriesId) : null;
  if (g) {
    const linked = findLinkedSeriesForGiftGroup(g);
    await ensureImgKeysLoaded([g.cover, linked?.cover]);
    if (!isModalOpenTokenCurrent(modalTok)) return;
  } else if (prefillS?.cover) {
    await ensureImgKeysLoaded([prefillS.cover]);
    if (!isModalOpenTokenCurrent(modalTok)) return;
  }
  let currentCover = g ? getGiftGroupCoverSrc(g) : (prefillS ? resolveImg(prefillS.cover) : "");
  let currentCoverPosY = g ? getGiftGroupCoverPosY(g) : (prefillS ? getCoverPosY(prefillS) : 25);
  let isCustomCover = Boolean(g?.customCover);
  let isCustomPosY = Boolean(g?.customPosY);

  // Chọn nhanh bằng ảnh bìa truyện giống bên Săn kèo (ưu tiên bộ chưa có bên tab Quà)
  const existingTitles = new Set(state.giftGroups.map((x) => normVN(x.title)));
  const shelfSuggestions = !g
    ? [...(state.series || [])]
        .filter((s) => !existingTitles.has(normVN(s.title)) || (prefillS && s.id === prefillS.id))
        .sort((a, b) => VI_COLLATOR.compare(a.title || "", b.title || ""))
    : [];

  const html = `
    <form id="giftGroupForm" class="form-grid">
      ${
        shelfSuggestions.length
          ? `<div class="field">
               <label>Chọn ảnh bộ truyện có sẵn (hoặc Bộ mới)</label>
               <div class="search-wrap cov-strip-search-wrap">
                 <svg class="search-ico" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><line x1="20" y1="20" x2="16.65" y2="16.65"/></svg>
                 <input type="search" class="search-input cov-strip-search" id="ggSeriesSearchIn" placeholder="Tìm nhanh tên truyện..." autocomplete="off" />
               </div>
               <div class="pin-cover-strip" id="ggCoverStrip">
                 <button type="button" class="pin-cov-item ${!prefillS ? "active" : ""}" data-pick-shelf="__new__" data-cov-keep="1">
                   <span class="pin-cov-box">+</span>
                   <span class="pin-cov-lbl">Bộ mới</span>
                 </button>
                 ${shelfSuggestions
                   .map((s) => {
                     const cSrc = resolveImg(s.cover);
                     const isAct = prefillS && s.id === prefillS.id;
                     const hay = normVN(`${s.title} ${s.aliases || ""} ${s.author || ""} ${s.publisher || ""}`);
                     return `
                       <button type="button" class="pin-cov-item ${isAct ? "active" : ""}" data-pick-shelf="${esc(s.id)}" data-cov-hay="${esc(hay)}" title="${esc(s.title)}">
                         <span class="pin-cov-box">${
                           cSrc
                             ? `<img src="${esc(cSrc)}" alt="" loading="lazy" decoding="async" />`
                             : `<span class="mono">${esc((s.title || "?").slice(0, 2).toUpperCase())}</span>`
                         }</span>
                         <span class="pin-cov-lbl">${esc(s.title)}</span>
                       </button>`;
                   })
                   .join("")}
               </div>
             </div>`
          : ""
      }
      <div class="field">
        <label>Tên truyện tranh / sách có quà *</label>
        <input name="title" id="ggTitleInput" required value="${esc(g?.title || prefillS?.title || "")}" placeholder="VD: Dungeon Meshi, Chainsaw Man, Rừng Na Uy..." />
      </div>
      <div class="form-row-2">
        <div class="field">
          <label>Nhà xuất bản</label>
          ${renderPublisherSelectFieldHtml({ name: "publisher", id: "ggPubSelect", selected: g?.publisher || prefillS?.publisher || getSafeDefaultPublisher() })}
        </div>
        <div class="field">
          <label>Ngày mua / nhận</label>
          <input name="date" id="ggDateInput" type="date" value="${esc(g?.createdAt || todayISO())}" />
        </div>
      </div>
      <div class="field">
        <label>Ảnh đại diện bộ (tuỳ chọn)</label>
        <div class="cover-preview-wrap">
          <div class="cover-preview" id="ggCoverPreview">
            ${currentCover ? `<img src="${esc(currentCover)}" alt="" />` : "Chưa có"}
          </div>
          <div style="flex:1; min-width:0; display:flex; flex-direction:column; gap:6px;">
            <label class="bai-dropzone bai-dropzone-sm">
              <span class="dz-title">Kéo & thả ảnh vào đây</span>
              <span class="dz-sub">Hoặc chạm để chọn ảnh bìa</span>
              <input type="file" id="ggCoverInput" accept="image/*" style="display:none;" />
            </label>
            <div style="display:flex; flex-wrap:wrap; gap:6px;">
              <button type="button" class="btn btn-sm btn-danger" id="clearGgCoverBtn" style="${currentCover ? "" : "display:none;"}">Xoá ảnh</button>
              <button type="button" class="btn btn-sm" id="undoGgCoverBtn" style="display:none;">Hoàn tác ảnh</button>
            </div>
          </div>
        </div>
        <div class="row-pos-editor" id="ggCoverPosWrap" style="${currentCover ? "" : "display:none;"}">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:5px;">
            <span class="small-muted" style="font-size:11px; font-weight:600;">Góc ảnh khi xem dạng Danh sách (kéo hoặc trượt)</span>
            <span class="mono small-muted" id="ggCoverPosVal">${currentCoverPosY}%</span>
          </div>
          <div class="row-pos-preview has-bg-cover" id="ggCoverPosPreview">
            <div class="row-bg-cover"><img id="ggCoverPosImg" src="${esc(currentCover)}" style="object-position:center ${currentCoverPosY}%;" alt="" /></div>
            <div class="row-text-scrim" style="min-width:0;">
              <div id="ggCoverPosTitle" style="font-weight:600; font-size:13px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(g?.title || "Tên bộ có quà")}</div>
              <div class="small-muted" style="font-size:11px;">Kéo lên/xuống để chọn góc ảnh</div>
            </div>
          </div>
          <div class="row-pos-editor-bar">
            <span class="small-muted">Trên</span>
            <input type="range" id="ggCoverPosSlider" min="0" max="100" value="${currentCoverPosY}" />
            <span class="small-muted">Dưới</span>
            <button type="button" class="btn btn-sm" id="ggCoverPosReset" style="height:24px; font-size:11px; padding:0 7px;">Mặc định</button>
          </div>
        </div>
      </div>
      <div class="field">
        <label>Ghi chú</label>
        <input name="note" value="${esc(g?.note || "")}" placeholder="VD: Bộ săn nhiều standee & postcard Fes..." />
      </div>
      <div class="modal-actions">
        <button type="button" class="btn btn-sm" id="cancelGgBtn">Huỷ</button>
        <button type="submit" class="btn btn-sm btn-primary">${g ? "Lưu thay đổi" : "Tạo & thêm quà"}</button>
      </div>
    </form>`;

  openModal(g ? "Sửa truyện/sách có quà" : "Tạo truyện tranh / sách có quà", html, (body) => {
    const titleInput = body.querySelector("#ggTitleInput");
    const pubSel = body.querySelector("#ggPubSelect");
    wirePublisherSelectField(body);
    const previewEl = body.querySelector("#ggCoverPreview");
    const clearBtn = body.querySelector("#clearGgCoverBtn");

    const ggPosWrap = body.querySelector("#ggCoverPosWrap");
    const ggPosPreview = body.querySelector("#ggCoverPosPreview");
    const ggPosImg = body.querySelector("#ggCoverPosImg");
    const ggPosSlider = body.querySelector("#ggCoverPosSlider");
    const ggPosValEl = body.querySelector("#ggCoverPosVal");
    const ggPosTitleEl = body.querySelector("#ggCoverPosTitle");
    const ggPosResetBtn = body.querySelector("#ggCoverPosReset");

    const syncGgPosUI = (val) => {
      currentCoverPosY = Math.max(0, Math.min(100, Math.round(Number(val) || 0)));
      if (ggPosImg) ggPosImg.style.objectPosition = `center ${currentCoverPosY}%`;
      if (ggPosSlider) ggPosSlider.value = String(currentCoverPosY);
      if (ggPosValEl) ggPosValEl.textContent = `${currentCoverPosY}%`;
    };

    if (ggPosSlider) {
      ggPosSlider.addEventListener("input", () => {
        isCustomPosY = true;
        syncGgPosUI(ggPosSlider.value);
      });
    }
    if (ggPosResetBtn) {
      ggPosResetBtn.addEventListener("click", () => {
        isCustomPosY = false;
        const linked = g ? findLinkedSeriesForGiftGroup(g) : null;
        SFX.filter();
        syncGgPosUI(linked && resolveImg(linked.cover) ? getCoverPosY(linked) : 25);
      });
    }
    if (titleInput && ggPosTitleEl) {
      titleInput.addEventListener("input", () => {
        ggPosTitleEl.textContent = titleInput.value.trim() || "Tên bộ có quà";
      });
    }
    if (ggPosPreview) {
      let dragStartY = 0;
      let dragStartPos = currentCoverPosY;
      let dragging = false;
      ggPosPreview.addEventListener("pointerdown", (e) => {
        dragging = true;
        dragStartY = e.clientY;
        dragStartPos = currentCoverPosY;
        ggPosPreview.setPointerCapture?.(e.pointerId);
      });
      ggPosPreview.addEventListener("pointermove", (e) => {
        if (!dragging) return;
        isCustomPosY = true;
        const dy = e.clientY - dragStartY;
        syncGgPosUI(dragStartPos - dy * 0.75);
      });
      const endDrag = () => { dragging = false; };
      ggPosPreview.addEventListener("pointerup", endDrag);
      ggPosPreview.addEventListener("pointercancel", endDrag);
    }

    const setGgPreview = (url) => {
      currentCover = url || "";
      previewEl.innerHTML = currentCover ? `<img src="${esc(currentCover)}" alt="" />` : "Chưa có";
      clearBtn.style.display = currentCover ? "" : "none";
      if (ggPosWrap) ggPosWrap.style.display = currentCover ? "" : "none";
      if (ggPosImg) ggPosImg.src = currentCover || "";
    };

    const ggCoverStrip = body.querySelector("#ggCoverStrip");
    const ggSearchIn = body.querySelector("#ggSeriesSearchIn");
    if (typeof wireCoverStripSearch === "function") {
      wireCoverStripSearch(ggSearchIn, ggCoverStrip);
    }
    if (titleInput) {
      if (prefillS) titleInput.dataset.autoFilled = "1";
      titleInput.addEventListener("input", () => {
        delete titleInput.dataset.autoFilled;
      });
    }
    if (ggCoverStrip) {
      ggCoverStrip.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-pick-shelf]");
        if (!btn) return;
        SFX.filter();
        ggCoverStrip.querySelectorAll(".pin-cov-item").forEach((el) => el.classList.toggle("active", el === btn));
        const sid = btn.dataset.pickShelf;
        if (sid === "__new__") {
          if (titleInput.dataset.autoFilled === "1") {
            titleInput.value = "";
            delete titleInput.dataset.autoFilled;
            if (ggPosTitleEl) ggPosTitleEl.textContent = "Tên bộ có quà";
          }
          if (!isCustomCover) setGgPreview("");
          titleInput.focus();
          return;
        }
        const s = state.series.find((x) => x.id === sid);
        if (!s) return;
        titleInput.value = s.title;
        titleInput.dataset.autoFilled = "1";
        if (ggPosTitleEl) ggPosTitleEl.textContent = s.title;
        setPublisherSelectValue(pubSel, s.publisher || "Khác");
        isCustomCover = false;
        isCustomPosY = false;
        if (s.cover) {
          syncGgPosUI(getCoverPosY(s));
          setGgPreview(resolveImg(s.cover));
        } else {
          setGgPreview("");
        }
        showToast(`Đã chọn từ Tủ sách: ${s.title}`);
      });
    }

    const undoGgCoverBtn = body.querySelector("#undoGgCoverBtn");
    let clearedGgBackup = "";
    let clearedGgWasCustom = false;

    clearBtn.addEventListener("click", () => {
      if (currentCover) {
        clearedGgBackup = currentCover;
        clearedGgWasCustom = isCustomCover;
      }
      isCustomCover = false;
      setGgPreview("");
      SFX.del();
      if (undoGgCoverBtn && clearedGgBackup) undoGgCoverBtn.style.display = "";
      showToast("Đã xoá ảnh riêng — sẽ tự đồng bộ theo ảnh bộ truyện nếu có.");
    });

    if (undoGgCoverBtn) {
      undoGgCoverBtn.addEventListener("click", () => {
        if (!clearedGgBackup) return;
        isCustomCover = clearedGgWasCustom;
        setGgPreview(clearedGgBackup);
        clearedGgBackup = "";
        clearedGgWasCustom = false;
        undoGgCoverBtn.style.display = "none";
        SFX.undo();
        showToast("Đã khôi phục ảnh.");
      });
    }

    body.querySelector("#ggCoverInput").addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (!file) return;
      const cropped = await openImageCropper(file, { ratio: 2 / 3, maxW: 760, maxH: 1140, quality: 0.85, title: "Cắt ảnh đại diện bộ quà" });
      if (cropped) {
        isCustomCover = true;
        setGgPreview(cropped);
        if (undoGgCoverBtn) undoGgCoverBtn.style.display = "none";
      }
    });

    body.querySelector("#cancelGgBtn").addEventListener("click", async () => {
      if (typeof checkModalDiscardConfirmed === "function" && !(await checkModalDiscardConfirmed())) return;
      if (g) openGiftGroupDetail(g.id);
      else closeModal();
    });

    body.querySelector("#giftGroupForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const title = fd.get("title").trim();
      if (!title) return;
      const resolvedPub = resolvePublisherSelectValue(pubSel, "Khác");
      const chosenGgDate = String(fd.get("date") || "").trim() || todayISO();
      if (g) {
        pushUndo(`sửa bộ quà "${g.title}"`);
        g.title = title;
        g.publisher = resolvedPub;
        g.note = fd.get("note").trim();
        g.createdAt = chosenGgDate;
        g.cover = isCustomCover ? currentCover : "";
        g.customCover = isCustomCover && Boolean(currentCover);
        g.coverPosY = currentCoverPosY;
        g.customPosY = isCustomPosY;
        saveState();
        renderMerch();
        renderSpending();
        openGiftGroupDetail(g.id);
        showToast("Đã cập nhật.", { undoable: true });
      } else {
        pushUndo(`tạo bộ quà "${title}"`);
        const newG = {
          id: uid(),
          title,
          publisher: resolvedPub,
          cover: isCustomCover ? currentCover : "",
          customCover: isCustomCover && Boolean(currentCover),
          coverPosY: currentCoverPosY,
          customPosY: isCustomPosY,
          note: fd.get("note").trim(),
          createdAt: chosenGgDate,
          gifts: [],
        };
        state.giftGroups.unshift(newG);
        saveState();
        renderMerch();
        openGiftItemForm(newG.id);
        showToast(`Đã tạo "${title}" — nhập luôn món quà đầu tiên nhé.`, { undoable: true });
      }
    });
  });
}

// Chi tiết 1 Truyện tranh / Sách có quà: Thống kê số lượng quà + danh sách quà + thêm/sửa quà
async function openGiftGroupDetail(groupId, filterStatus = "Tất cả") {
  const modalTok = claimModalOpenToken();
  const g = state.giftGroups.find((x) => x.id === groupId);
  if (!g) return;
  const linkedPinnedHunts = getPinnedGiftHuntsForGroup(g);
  const linkedSeries = findLinkedSeriesForGiftGroup(g);
  await ensureImgKeysLoaded([
    g.cover,
    linkedSeries?.cover,
    ...(g.gifts || []).map((it) => it.image),
    ...linkedPinnedHunts.map((p) => p.image),
  ]);
  if (!isModalOpenTokenCurrent(modalTok)) return;
  const st = getGroupGiftStats(g);
  const totalGroupHunt = st.hunting + linkedPinnedHunts.length;
  const shownGifts = (g.gifts || []).filter((it) => filterStatus === "Tất cả" || it.status === filterStatus);
  const showPinnedHunts = (filterStatus === "Tất cả" || filterStatus === "Đang săn") ? linkedPinnedHunts : [];
  const syncedCoverSrc = getGiftGroupCoverSrc(g);

  const pinnedHuntCardsHtml = showPinnedHunts
    .map((p) => {
      const pImg = resolveImg(p.image);
      return `
        <div class="merch-card" style="border-left:3px solid var(--accent);">
          ${
            pImg
              ? `<div class="merch-thumb" style="cursor:default;"><img src="${esc(pImg)}" alt="${esc(p.title)}" loading="lazy" decoding="async" /></div>`
              : ""
          }
          <div class="merch-main">
            <div class="merch-title">${esc(p.gift || p.title)}</div>
            ${p.gift && p.title && p.gift !== p.title ? `<div class="merch-sub">${esc(p.title)}</div>` : ""}
            <div class="merch-meta">
              <span class="tag tag-accent">Từ Săn kèo</span>
              ${p.releaseDate ? `<span class="small-muted mono">${esc(p.releaseDate)}</span>` : ""}
            </div>
          </div>
          <div class="merch-right">
            <button type="button" class="btn btn-sm btn-primary" style="height:24px; font-size:11px; padding:0 8px;" data-import-group-pin="${esc(p.id)}">Đã mua →</button>
            <div class="mono" style="font-size:12.5px; font-weight:600;">${fmtMoney(p.estPrice || 0)}</div>
          </div>
        </div>`;
    })
    .join("");

  const listHtml = shownGifts.length || showPinnedHunts.length
    ? `<div class="merch-list" style="margin-top:8px;">${shownGifts
        .map((it) => {
          const qty = Math.max(1, Number(it.quantity) || 1);
          return `
            <div class="merch-card">
              ${
                resolveImg(it.image)
                  ? `<button type="button" class="merch-thumb" data-zoom-gift="${esc(it.id)}" title="Xem ảnh lớn">
                       <img src="${esc(resolveImg(it.image))}" alt="${esc(it.name)}" loading="lazy" decoding="async" />
                     </button>`
                  : ""
              }
              <div class="merch-main" data-edit-gift="${esc(it.id)}" style="cursor:pointer;">
                <div class="merch-title">
                  ${esc(it.name)}
                  ${qty > 1 ? `<span class="tag tag-accent mono" style="margin-left:4px;">x${qty}</span>` : ""}
                </div>
                ${it.note ? `<div class="merch-sub">${esc(it.note)}</div>` : ""}
                <div class="merch-meta">
                  <span class="tag">${esc(it.source)}</span>
                  <span class="small-muted mono">${esc(it.date || "")}</span>
                </div>
              </div>
              <div class="merch-right">
                <button type="button" class="status-cycle" data-cycle-gift="${esc(it.id)}" data-status="${esc(it.status)}">${esc(it.status)}</button>
                <div class="mono" style="font-size:13px; font-weight:600;">${fmtMoney(it.price)}</div>
              </div>
            </div>`;
        })
        .join("")}${pinnedHuntCardsHtml}</div>`
    : `<div class="empty" style="padding:18px; margin-top:8px;">
         <div class="empty-title" style="font-size:13px;">${(g.gifts || []).length || linkedPinnedHunts.length ? "Không có quà ở trạng thái này" : "Chưa thêm món quà nào"}</div>
         <div class="empty-desc" style="margin-bottom:0;">Bấm <strong>+ Thêm quà</strong> để lưu tên quà, ảnh quà, số lượng và giá tiền.</div>
       </div>`;

  const html = `
    <div style="display:flex; gap:12px; align-items:flex-start;">
      <div class="cover-preview" style="width:56px; height:82px; border-left:3px solid ${pubColorVar(g.publisher)}">
        ${syncedCoverSrc ? `<img src="${esc(syncedCoverSrc)}" alt="" />` : `<span class="mono" style="text-align:center; padding:3px;">${esc(g.publisher)}</span>`}
      </div>
      <div style="flex:1; min-width:0;">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px;">
          <div style="font-size:15px; font-weight:700; line-height:1.3; min-width:0;">${esc(g.title)}</div>
          <div class="view-menu-wrap" id="giftGroupActionsWrap">
            <button type="button" class="btn btn-sm crumb-icon-btn" id="giftGroupActionsToggleBtn" title="Tuỳ chọn bộ quà" aria-label="Tuỳ chọn bộ quà" aria-expanded="false">
              <svg viewBox="0 0 24 24"><circle cx="12" cy="5" r="1.6" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="12" cy="19" r="1.6" fill="currentColor" stroke="none"/></svg>
            </button>
            <div class="view-pop sec-action-pop" id="giftGroupActionsMenu">
              <button type="button" id="editGiftGroupBtn">
                <svg viewBox="0 0 24 24"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                <span>Sửa thông tin</span>
              </button>
              <div class="sec-pop-sep"></div>
              <button type="button" class="is-danger" id="delGiftGroupBtn">
                <svg viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
                <span>Xoá bộ quà</span>
              </button>
            </div>
          </div>
        </div>
        <div style="display:flex; flex-wrap:wrap; gap:5px; margin-top:5px;">
          <span class="tag">${esc(g.publisher)}</span>
          <span class="tag tag-accent mono">${st.qty} quà (${st.itemCount} loại)</span>
          ${linkedPinnedHunts.length ? `<span class="tag mono">Săn kèo +${linkedPinnedHunts.length}</span>` : ""}
        </div>
        <div class="mono small-muted" style="margin-top:6px;">
          Tổng tiền quà: <strong>${fmtMoney(st.spent)}</strong><br/>
          Đã có ${st.owned} · Đang săn ${totalGroupHunt}
        </div>
      </div>
    </div>
    ${g.note ? `<div class="small-muted concave-subbox" style="margin-top:8px; padding:7px 9px;">${esc(g.note)}</div>` : ""}
    ${
      linkedSeries
        ? `<button type="button" class="btn btn-sm cross-link-btn" id="openLinkedSeriesBtn">
             <span class="cross-link-main">
               <svg viewBox="0 0 24 24"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
               <span>Mở bộ truyện (${getAllSeriesVolumes(linkedSeries).length} tập)</span>
             </span>
             <span class="cross-link-arrow">→</span>
           </button>`
        : ""
    }

    <div class="divider"></div>
    <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:8px;">
      <span class="panel-title">Danh sách quà</span>
      <button type="button" class="btn btn-sm btn-primary" id="addGiftItemBtn">+ Thêm quà</button>
    </div>

    ${
      (g.gifts || []).length >= 4
        ? `<div class="search-wrap cov-strip-search-wrap" style="margin-bottom:8px;">
             <svg class="search-ico" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><line x1="20" y1="20" x2="16.65" y2="16.65"/></svg>
             <input type="search" class="search-input cov-strip-search" id="giftDetailSearchIn" placeholder="Tìm nhanh tên quà trong bộ này..." autocomplete="off" />
           </div>`
        : ""
    }

    <div class="chip-row" id="groupStatusChips">
      ${["Tất cả", "Đã có", "Đang săn"]
        .map((stLabel) => `<button type="button" class="chip ${filterStatus === stLabel ? "active" : ""}" data-gs="${stLabel}">${stLabel}</button>`)
        .join("")}
    </div>

    ${listHtml}`;

  let cleanupGgMenu = null;
  openModal(`Quà — ${g.title}`, html, (body) => {
    const ggActWrap = body.querySelector("#giftGroupActionsWrap");
    const ggActBtn = body.querySelector("#giftGroupActionsToggleBtn");
    const ggActMenu = body.querySelector("#giftGroupActionsMenu");
    const closeGgMenu = () => {
      if (ggActMenu) ggActMenu.classList.remove("open");
      if (ggActBtn) {
        ggActBtn.classList.remove("is-open");
        ggActBtn.setAttribute("aria-expanded", "false");
      }
    };
    if (ggActBtn && ggActMenu) {
      ggActBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const willOpen = !ggActMenu.classList.contains("open");
        ggActMenu.classList.toggle("open", willOpen);
        ggActBtn.classList.toggle("is-open", willOpen);
        ggActBtn.setAttribute("aria-expanded", willOpen ? "true" : "false");
        SFX.filter();
      });
      const onDocClick = (e) => {
        if (ggActWrap && !ggActWrap.contains(e.target)) closeGgMenu();
      };
      document.addEventListener("click", onDocClick);
      cleanupGgMenu = () => document.removeEventListener("click", onDocClick);
    }

    const ggAmbSrc = syncedCoverSrc;
    const ggFbRgb = pubFallbackRGB(g.publisher);
    body.classList.add("has-ambient");
    body.style.setProperty("--amb-rgb", ggFbRgb.join(","));
    if (ggAmbSrc) {
      extractDominantColor(ggAmbSrc, g.publisher).then((rgb) => {
        if (body.isConnected) body.style.setProperty("--amb-rgb", rgb.join(","));
      });
    }
    const openLinkedSeriesBtn = body.querySelector("#openLinkedSeriesBtn");
    if (openLinkedSeriesBtn && linkedSeries) {
      openLinkedSeriesBtn.addEventListener("click", () => {
        SFX.openBook();
        openSeriesDetail(linkedSeries.id);
      });
    }
    const giftDetSearch = body.querySelector("#giftDetailSearchIn");
    if (giftDetSearch) {
      giftDetSearch.addEventListener("input", () => {
        const q = normVN(giftDetSearch.value || "");
        body.querySelectorAll(".merch-list .merch-card").forEach((card) => {
          const hay = normVN(card.textContent || "");
          card.style.display = !q || hay.includes(q) ? "" : "none";
        });
      });
    }
    body.querySelector("#addGiftItemBtn").addEventListener("click", () => openGiftItemForm(groupId));
    body.querySelector("#editGiftGroupBtn").addEventListener("click", () => {
      closeGgMenu();
      openGiftGroupForm(groupId);
    });
    body.querySelector("#delGiftGroupBtn").addEventListener("click", async () => {
      closeGgMenu();
      if (!(await appConfirm(`Xoá "${g.title}" cùng toàn bộ ${st.qty} quà bên trong?`, { danger: true }))) return;
      pushUndo(`xoá bộ quà "${g.title}"`);
      state.giftGroups = state.giftGroups.filter((x) => x.id !== groupId);
      saveState();
      renderMerch();
      renderSpending();
      closeModal({ silent: true });
      SFX.del();
      showToast(`Đã xoá bộ quà "${g.title}".`, { undoable: true });
    });

    body.querySelectorAll("#groupStatusChips [data-gs]").forEach((chip) => {
      chip.addEventListener("click", () => openGiftGroupDetail(groupId, chip.dataset.gs));
    });

    body.querySelectorAll("[data-zoom-gift]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const it = (g.gifts || []).find((x) => x.id === btn.dataset.zoomGift);
        if (resolveImg(it?.image)) {
          openImageLightbox(resolveImg(it.image), `${it.name} (${g.title}) · ${fmtMoney(it.price)}`, () =>
            openGiftGroupDetail(groupId, filterStatus)
          );
        }
      });
    });

    body.querySelectorAll("[data-cycle-gift]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const it = (g.gifts || []).find((x) => x.id === btn.dataset.cycleGift);
        if (!it) return;
        const nextIdx = (MERCH_STATUSES.indexOf(it.status) + 1) % MERCH_STATUSES.length;
        it.status = MERCH_STATUSES[nextIdx];
        SFX.status(nextIdx);
        saveState();
        renderMerch();
        openGiftGroupDetail(groupId, filterStatus);
        showToast(`Đổi trạng thái -> ${it.status}`);
      });
    });

    body.querySelectorAll("[data-edit-gift]").forEach((el) => {
      el.addEventListener("click", () => openGiftItemForm(groupId, el.dataset.editGift));
    });
    body.querySelectorAll("[data-import-group-pin]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pinItem = (state.pinned || []).find((x) => x.id === btn.dataset.importGroupPin);
        if (pinItem && typeof openQuickImportFromNews === "function") {
          openQuickImportFromNews({ ...pinItem, price: pinItem.estPrice || 0, series: pinItem.title });
        }
      });
    });
  }, () => {
    if (typeof cleanupGgMenu === "function") cleanupGgMenu();
  });
}

// Thêm / Sửa từng món quà trong Truyện tranh/Sách có quà
async function openGiftItemForm(groupId, giftId = null) {
  const modalTok = claimModalOpenToken();
  const g = state.giftGroups.find((x) => x.id === groupId);
  if (!g) return;
  const it = giftId ? (g.gifts || []).find((x) => x.id === giftId) : null;
  await ensureImgKeysLoaded([it?.image, g.cover]);
  if (!isModalOpenTokenCurrent(modalTok)) return;
  let currentImage = resolveImg(it?.image || "");

  const html = `
    <form id="giftItemForm" class="form-grid">
      <div class="field">
        <label>Tên quà *</label>
        <input name="name" required value="${esc(it?.name || "")}" placeholder="VD: Standee Acrylic Laios, Shikishi Fes, Bookmark PVC..." />
      </div>

      <div class="field">
        <label>Ảnh quà (chọn từ ảnh iPhone — tự nén nhẹ)</label>
        <div class="cover-preview-wrap">
          <div class="merch-preview" id="giftImgPreview" style="cursor:${currentImage ? "zoom-in" : "default"};">
            ${currentImage ? `<img src="${esc(currentImage)}" alt="" />` : "Chưa có"}
          </div>
          <div style="flex:1; min-width:0; display:flex; flex-direction:column; gap:6px;">
            <label class="bai-dropzone bai-dropzone-sm">
              <span class="dz-title">Kéo & thả ảnh vào đây</span>
              <span class="dz-sub">Hoặc chạm để chọn ảnh quà</span>
              <input type="file" id="giftImgInput" accept="image/*" style="display:none;" />
            </label>
            <div style="display:flex; flex-wrap:wrap; gap:6px;">
              <button type="button" class="btn btn-sm btn-danger" id="clearGiftImgBtn" style="${currentImage ? "" : "display:none;"}">Xoá ảnh</button>
              <button type="button" class="btn btn-sm" id="undoGiftImgBtn" style="display:none;">Hoàn tác ảnh</button>
            </div>
          </div>
        </div>
      </div>

      <div class="form-row-2">
        <div class="field">
          <label>Số lượng *</label>
          <input name="quantity" type="number" min="1" required value="${it?.quantity ?? 1}" />
        </div>
        <div class="field">
          <label>Giá tiền (VNĐ, 0 nếu kèm sách)</label>
          <input name="price" type="number" min="0" value="${it?.price ?? 0}" />
        </div>
      </div>

      <div class="form-row-2">
        <div class="field">
          <label>Nguồn gốc</label>
          <select name="source">
            ${["Kèm bản ĐB", "Mua thêm / Pass", "Săn tại Fes"]
              .map((sc) => `<option value="${sc}" ${it?.source === sc ? "selected" : ""}>${sc}</option>`)
              .join("")}
          </select>
        </div>
        <div class="field">
          <label>Trạng thái</label>
          <select name="status">
            ${MERCH_STATUSES.map((st) => `<option value="${st}" ${it?.status === st ? "selected" : ""}>${st}</option>`).join("")}
          </select>
        </div>
      </div>

      <div class="field">
        <label>Ngày mua / nhận (đồng bộ Kỷ niệm)</label>
        <input name="date" id="giftDateInput" type="date" value="${esc(it?.date || (!(g.gifts || []).length && g.createdAt ? g.createdAt : todayISO()))}" />
      </div>
      <label class="check-inline">
        <input type="checkbox" id="giftLegacyChk" ${it?.isLegacy ? "checked" : ""} />
        <span>Mua / nhận từ trước (không tính vào hạn mức tháng & Kỷ niệm Tháng/Năm)</span>
      </label>

      <div class="field">
        <label>Ghi chú</label>
        <input name="note" value="${esc(it?.note || "")}" placeholder="Tình trạng, shop mua, kèm tập mấy, sự kiện Fes..." />
      </div>

      <div class="modal-actions" style="justify-content:space-between;">
        <div>
          ${it ? `<button type="button" class="btn btn-sm btn-danger" id="delGiftItemBtn">Xoá quà</button>` : ""}
        </div>
        <div style="display:flex; gap:8px;">
          <button type="button" class="btn btn-sm" id="backGiftGroupBtn">Quay lại</button>
          <button type="submit" class="btn btn-sm btn-primary">${it ? "Lưu" : "Thêm quà"}</button>
        </div>
      </div>
    </form>`;

  openModal(`${g.title} — ${it ? "Sửa quà" : "Thêm quà mới"}`, html, (body) => {
    const previewEl = body.querySelector("#giftImgPreview");
    const clearBtn = body.querySelector("#clearGiftImgBtn");

    const applyGiftItemAmbient = (imgUrl) => {
      const fbRgb = pubFallbackRGB(g.publisher);
      body.classList.add("has-ambient");
      body.style.setProperty("--amb-rgb", fbRgb.join(","));
      const src = imgUrl || resolveImg(g.cover);
      if (src) {
        extractDominantColor(src, g.publisher).then((rgb) => {
          if (body.isConnected) body.style.setProperty("--amb-rgb", rgb.join(","));
        });
      }
    };
    applyGiftItemAmbient(currentImage);

    const setGiftPreview = (url) => {
      currentImage = url || "";
      previewEl.innerHTML = currentImage ? `<img src="${esc(currentImage)}" alt="" />` : "Chưa có";
      previewEl.style.cursor = currentImage ? "zoom-in" : "default";
      clearBtn.style.display = currentImage ? "" : "none";
      applyGiftItemAmbient(currentImage);
    };

    previewEl.addEventListener("click", () => {
      if (!currentImage) return;
      openFormImgOverlay(currentImage);
    });

    const undoGiftImgBtn = body.querySelector("#undoGiftImgBtn");
    const giftLegacyChk = body.querySelector("#giftLegacyChk");
    const giftDateInput = body.querySelector("#giftDateInput");
    let clearedGiftImgBackup = "";

    let giftDateTouched = false;
    if (giftDateInput) {
      giftDateInput.addEventListener("change", () => { giftDateTouched = true; });
    }

    clearBtn.addEventListener("click", () => {
      if (currentImage) clearedGiftImgBackup = currentImage;
      setGiftPreview("");
      SFX.del();
      if (undoGiftImgBtn && clearedGiftImgBackup) undoGiftImgBtn.style.display = "";
      showToast("Đã xoá ảnh quà — bấm 'Hoàn tác ảnh' nếu lỡ tay.");
    });

    if (undoGiftImgBtn) {
      undoGiftImgBtn.addEventListener("click", () => {
        if (!clearedGiftImgBackup) return;
        setGiftPreview(clearedGiftImgBackup);
        clearedGiftImgBackup = "";
        undoGiftImgBtn.style.display = "none";
        SFX.undo();
        showToast("Đã khôi phục ảnh quà.");
      });
    }

    body.querySelector("#giftImgInput").addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (!file) return;
      const cropped = await openImageCropper(file, { ratio: 1, maxW: 760, maxH: 760, quality: 0.85, title: "Cắt ảnh quà" });
      if (cropped) {
        setGiftPreview(cropped);
        if (undoGiftImgBtn) undoGiftImgBtn.style.display = "none";
      }
    });

    body.querySelector("#backGiftGroupBtn").addEventListener("click", () => openGiftGroupDetail(groupId));

    const delBtn = body.querySelector("#delGiftItemBtn");
    if (delBtn) {
      delBtn.addEventListener("click", async () => {
        if (!(await appConfirm(`Xoá quà "${it.name}"?`, { danger: true }))) return;
        pushUndo(`xoá quà "${it.name}"`);
        g.gifts = (g.gifts || []).filter((x) => x.id !== giftId);
        saveState();
        renderMerch();
        renderSpending();
        openGiftGroupDetail(groupId);
        SFX.del();
      showToast(`Đã xoá "${it.name}".`, { undoable: true });
      });
    }

    body.querySelector("#giftItemForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const chosenGiftDate = fd.get("date") || todayISO();
      const baselineGiftDate = it ? (it.date || "") : todayISO();
      const giftIsLegacyVal = Boolean(giftLegacyChk && giftLegacyChk.checked);
      const rec = {
        id: it?.id || uid(),
        name: fd.get("name").trim(),
        quantity: Math.max(1, Math.round(Number(fd.get("quantity")) || 1)),
        price: Math.max(0, Number(fd.get("price")) || 0),
        source: fd.get("source"),
        status: fd.get("status"),
        date: chosenGiftDate,
        dateCustom: !giftIsLegacyVal && Boolean(giftDateTouched || it?.dateCustom || (chosenGiftDate !== baselineGiftDate)),
        isLegacy: giftIsLegacyVal,
        image: currentImage,
        note: fd.get("note").trim(),
      };
      if (!rec.name) return;
      g.gifts = g.gifts || [];
      if (it) {
        pushUndo(`sửa quà "${it.name}"`);
        const idx = g.gifts.findIndex((x) => x.id === giftId);
        g.gifts[idx] = rec;
      } else {
        pushUndo(`thêm quà "${rec.name}"`);
        g.gifts.unshift(rec);
      }
      saveState();
      renderMerch();
      renderSpending();
      openGiftGroupDetail(groupId);
      if (!it) { SFX.success(); spawnCelebration(undefined, undefined, 14); } else SFX.pop();
      showToast(it ? "Đã cập nhật quà." : `Đã thêm "${rec.name}".`);
    });
  });
}
/* tusach-merch-v193 */
