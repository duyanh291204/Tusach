/* cabinet-scenes.js — Vẽ nền 3D Tủ kính (Classic, Manga, Star Wars, Harry Potter, LOTR, Chiikawa) */
"use strict";

const _cabBgCache = new Map();
const CHIIKAWA_PROPS_URL = "./chiikawa-props.webp?v=142";
const CHIIKAWA_PROPS_RECTS = {
  hachiware_cave:      [8, 8, 500, 419],
  chiikawa_house:      [516, 8, 340, 317],
  usagi_pudding:       [8, 435, 400, 289],
  chiikawa_tree_fence: [416, 435, 280, 371],
  momonga_sakura:      [704, 435, 310, 355],
  usagi_pancake:       [8, 814, 310, 211],
  momonga_bridge:      [326, 814, 290, 135],
  momonga_rock:        [624, 814, 220, 146],
  cloud_day:           [8, 1033, 280, 158],
  night_moon:          [296, 1033, 160, 160],
};
let _ckPropsImg = null;
let _ckPropsState = 0; // 0=idle, 1=loading, 2=ready, -1=failed

function ensureChiikawaPropsLoaded() {
  if (_ckPropsState === 2 && _ckPropsImg && _ckPropsImg.complete && _ckPropsImg.naturalWidth > 0) {
    return _ckPropsImg;
  }
  if (_ckPropsState === 0 && typeof Image !== "undefined") {
    _ckPropsState = 1;
    const im = new Image();
    im.decoding = "async";
    im.onload = () => {
      _ckPropsState = 2;
      _ckPropsImg = im;
      // Invalidate any pre-load chiikawa bg cache entries so crisp sprites render immediately
      for (const k of Array.from(_cabBgCache.keys())) {
        if (k.startsWith("chiikawa_")) {
          const oldUrl = _cabBgCache.get(k);
          _cabBgCache.delete(k);
          if (oldUrl && oldUrl.startsWith("blob:")) {
            try { URL.revokeObjectURL(oldUrl); } catch {}
          }
        }
      }
      const bgEl = document.getElementById("cabinetStaticBg");
      if (bgEl && (bgEl.dataset.bgSig || "").startsWith("chiikawa_")) {
        bgEl.dataset.bgSig = "";
      }
      if (typeof refreshCabinetStaticBg === "function") refreshCabinetStaticBg();
    };
    im.onerror = () => {
      _ckPropsState = -1;
    };
    im.src = CHIIKAWA_PROPS_URL;
    _ckPropsImg = im;
  }
  return (_ckPropsState === 2 && _ckPropsImg && _ckPropsImg.complete && _ckPropsImg.naturalWidth > 0) ? _ckPropsImg : null;
}

const MAX_CAB_BG_CACHE = 8;

function _storeCabinetBgCache(cacheKey, canvas) {
  const rawUrl = canvas.toDataURL("image/png");
  const url = typeof dataUrlToBlobUrl === "function" ? dataUrlToBlobUrl(rawUrl) : rawUrl;
  releaseCanvas(canvas);
  if (_cabBgCache.has(cacheKey)) {
    const prev = _cabBgCache.get(cacheKey);
    if (prev && prev !== url && prev.startsWith("blob:")) {
      try { URL.revokeObjectURL(prev); } catch {}
    }
    _cabBgCache.delete(cacheKey);
  }
  while (_cabBgCache.size >= MAX_CAB_BG_CACHE) {
    const oldestKey = _cabBgCache.keys().next().value;
    if (oldestKey === undefined) break;
    const oldUrl = _cabBgCache.get(oldestKey);
    const activeImg = document.getElementById("cabinetStaticBg");
    const activeSrc = activeImg ? activeImg.getAttribute("src") : "";
    _cabBgCache.delete(oldestKey);
    if (oldUrl && oldUrl !== activeSrc && oldUrl.startsWith("blob:")) {
      try { URL.revokeObjectURL(oldUrl); } catch {}
    }
  }
  _cabBgCache.set(cacheKey, url);
  return url;
}

function getCabinetBgDims(stageW, stageH) {
  const defW = typeof window !== "undefined" && window.innerWidth >= 720 ? 900 : 368;
  const defH = typeof window !== "undefined" && window.innerWidth >= 720 ? 460 : 376;
  const rawW = Number(stageW) >= 120 ? Number(stageW) : defW;
  const rawH = Number(stageH) >= 120 ? Number(stageH) : defH;
  const w = Math.max(280, Math.min(1280, Math.round(rawW)));
  const h = Math.max(300, Math.min(600, Math.round(rawH)));
  return { w, h };
}

function drawClassicCabinetLed(ctx, w, h, isDark, isMid) {
  // Ánh đèn LED tủ kính chuẩn bản gốc (3 lớp loang mịn)
  ctx.save();
  ctx.scale(1.38, 1.02);
  const lx = (w * 0.5) / 1.38;
  const ly = -12 / 1.02;
  const lightOuter = ctx.createRadialGradient(lx, ly, 6, lx, ly, Math.max(w * 0.72, h * 0.92));
  if (isDark) {
    lightOuter.addColorStop(0, "rgba(255,238,186,0.44)");
    lightOuter.addColorStop(0.16, "rgba(250,214,136,0.29)");
    lightOuter.addColorStop(0.32, "rgba(238,190,104,0.17)");
    lightOuter.addColorStop(0.50, "rgba(218,168,84,0.088)");
    lightOuter.addColorStop(0.68, "rgba(196,148,70,0.038)");
    lightOuter.addColorStop(0.84, "rgba(176,130,60,0.012)");
    lightOuter.addColorStop(1, "rgba(176,130,60,0)");
  } else if (isMid) {
    lightOuter.addColorStop(0, "rgba(255,255,255,0.42)");
    lightOuter.addColorStop(0.16, "rgba(236,246,255,0.27)");
    lightOuter.addColorStop(0.32, "rgba(214,232,252,0.15)");
    lightOuter.addColorStop(0.50, "rgba(190,216,246,0.075)");
    lightOuter.addColorStop(0.68, "rgba(168,198,236,0.032)");
    lightOuter.addColorStop(0.84, "rgba(150,184,226,0.01)");
    lightOuter.addColorStop(1, "rgba(150,184,226,0)");
  } else {
    lightOuter.addColorStop(0, "rgba(255,244,204,0.48)");
    lightOuter.addColorStop(0.18, "rgba(252,222,150,0.30)");
    lightOuter.addColorStop(0.36, "rgba(242,198,116,0.16)");
    lightOuter.addColorStop(0.56, "rgba(228,180,98,0.075)");
    lightOuter.addColorStop(0.78, "rgba(214,166,88,0.022)");
    lightOuter.addColorStop(1, "rgba(214,166,88,0)");
  }
  ctx.fillStyle = lightOuter;
  ctx.fillRect(0, 0, w, h * 1.2);
  ctx.restore();

  ctx.save();
  ctx.translate(w * 0.5, 4);
  ctx.scale(1.25, 0.34);
  const midGlowR = Math.min(w * 0.44, 340);
  const midGlow = ctx.createRadialGradient(0, 0, 2, 0, 0, midGlowR);
  if (isMid) {
    midGlow.addColorStop(0, "rgba(255,255,255,0.52)");
    midGlow.addColorStop(0.28, "rgba(238,248,255,0.28)");
    midGlow.addColorStop(0.62, "rgba(210,232,254,0.08)");
    midGlow.addColorStop(1, "rgba(210,232,254,0)");
  } else {
    midGlow.addColorStop(0, "rgba(255,248,220,0.56)");
    midGlow.addColorStop(0.28, "rgba(255,226,154,0.30)");
    midGlow.addColorStop(0.62, "rgba(242,194,104,0.09)");
    midGlow.addColorStop(1, "rgba(242,194,104,0)");
  }
  ctx.fillStyle = midGlow;
  ctx.beginPath();
  ctx.arc(0, 0, midGlowR, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(w * 0.5, 3);
  ctx.scale(1.0, 0.055);
  const coreGlowR = Math.min(w * 0.36, 260);
  const coreGlow = ctx.createRadialGradient(0, 0, 4, 0, 0, coreGlowR);
  if (isMid) {
    coreGlow.addColorStop(0, "rgba(255,255,255,0.92)");
    coreGlow.addColorStop(0.38, "rgba(244,250,255,0.68)");
    coreGlow.addColorStop(0.72, "rgba(222,238,255,0.22)");
    coreGlow.addColorStop(1, "rgba(222,238,255,0)");
  } else {
    coreGlow.addColorStop(0, "rgba(255,252,236,0.94)");
    coreGlow.addColorStop(0.38, "rgba(255,240,198,0.70)");
    coreGlow.addColorStop(0.72, "rgba(252,216,138,0.24)");
    coreGlow.addColorStop(1, "rgba(252,216,138,0)");
  }
  ctx.fillStyle = coreGlow;
  ctx.beginPath();
  ctx.arc(0, 0, coreGlowR, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function buildCabinetStaticBgUrl(themeId, stageW, stageH, surfaceId) {
  const key = themeId || "light";
  const rawSurf = surfaceId || (typeof getUiSurfaceId === "function" ? getUiSurfaceId() : (document.documentElement.getAttribute("data-surface") || "classic"));
  // Dập nổi (emboss) và Kính lõm (glass) dùng Y HỆT nội thất + đèn LED + ánh sáng sàn gương của bản Ban đầu (classic)
  const surf = (rawSurf === "scifi" || rawSurf === "manga" || rawSurf === "wizard" || rawSurf === "lotr" || rawSurf === "chiikawa") ? rawSurf : "classic";
  const { w, h } = getCabinetBgDims(stageW, stageH);
  const rawDpr = typeof window !== "undefined" ? (window.devicePixelRatio || 2) : 2;
  const bgDpr = Math.min(3, Math.max(2, Number(rawDpr) || 2));
  const dprTag = bgDpr.toFixed(2);
  const cacheKey = `${surf}_${key}_${w}x${h}@${dprTag}`;
  if (_cabBgCache.has(cacheKey)) {
    const hit = _cabBgCache.get(cacheKey);
    _cabBgCache.delete(cacheKey);
    _cabBgCache.set(cacheKey, hit);
    return hit;
  }
  const c = document.createElement("canvas");
  c.width = Math.round(w * bgDpr);
  c.height = Math.round(h * bgDpr);
  const ctx = c.getContext("2d");
  ctx.setTransform(bgDpr, 0, 0, bgDpr, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  const isDark = key === "dark";
  const isMid = key === "midnight";
  const fh = Math.round(Math.max(54, Math.min(64, h * 0.135)));
  const fy = h - fh;

  // =========================================================================
  // 0. PHONG CÁCH TƯƠNG LAI (DYSTOPIAN BRUTALIST — BUỒNG CÁCH LY BÊ-TÔNG & THÉP ĐẶC)
  //    Tường mảng khối kiến trúc đặc ruột + đèn máng công nghiệp + bệ thép vạch cảnh báo
  // =========================================================================
  if (surf === "scifi") {
    // Nội thất 4 Chiến tuyến STAR WARS: Death Star (dark) · Rebel Base (midnight) · Stormtrooper (light) · Tatooine (sand)
    const isSand = key === "sand";
    const swMode = isDark ? "deathstar" : isMid ? "rebel" : isSand ? "tatooine" : "stormtrooper";
    const sw =
      swMode === "deathstar"
        ? {
            tagL: "DEATH STAR // SECTOR-04", tagR: "IMPERIAL",
            wallTop: "#06080D", wallMid: "#0E121B", wallBot: "#07090F",
            panelFill: "#141923", seamCol: "#283242", hiCol: "rgba(255,255,255,0.09)",
            accHex: "#FF2E3A", accRgb: "255,46,58", coreRgb: "255,220,224",
            win0: "#020308", win1: "#090D18", win2: "#160B12",
            fl0: "#080A10", fl1: "#131823", fl2: "#05070B",
            padFill: "#1A202D", padInner: "#080B10",
            txtCol: "rgba(220,230,245,0.52)",
          }
        : swMode === "rebel"
        ? {
            tagL: "REBEL BASE // YAVIN-4", tagR: "ALLIANCE",
            wallTop: "#040915", wallMid: "#0B162C", wallBot: "#050B18",
            panelFill: "#10203C", seamCol: "#233E68", hiCol: "rgba(170,225,255,0.14)",
            accHex: "#38BDF8", accRgb: "56,189,248", coreRgb: "224,248,255",
            win0: "#020612", win1: "#08152E", win2: "#10284A",
            fl0: "#050B18", fl1: "#0F1E38", fl2: "#030710",
            padFill: "#152848", padInner: "#060F20",
            txtCol: "rgba(192,232,255,0.56)",
          }
        : swMode === "tatooine"
        ? {
            tagL: "TATOOINE // MOS EISLEY", tagR: "OUTER RIM",
            wallTop: "#3B2D1E", wallMid: "#523F2B", wallBot: "#36281A",
            panelFill: "#644D35", seamCol: "#8C6F4E", hiCol: "rgba(255,232,190,0.22)",
            accHex: "#F59E0B", accRgb: "245,158,11", coreRgb: "255,244,206",
            win0: "#6E4226", win1: "#C47A3C", win2: "#F2C078",
            fl0: "#34271A", fl1: "#4C3A27", fl2: "#261C12",
            padFill: "#5C4732", padInner: "#281D13",
            txtCol: "rgba(255,236,198,0.68)",
          }
        : {
            tagL: "TANTIVE IV // DECK-01", tagR: "STORMTROOPER",
            wallTop: "#CFD8E4", wallMid: "#E4EBF4", wallBot: "#C6D1DF",
            panelFill: "#F2F6FB", seamCol: "#8A9BB0", hiCol: "rgba(255,255,255,0.85)",
            accHex: "#D92626", accRgb: "217,38,38", coreRgb: "255,242,242",
            win0: "#141D2B", win1: "#1E2B3E", win2: "#2C3D54",
            fl0: "#AEBCCE", fl1: "#C9D5E4", fl2: "#99A9BE",
            padFill: "#222E40", padInner: "#101722",
            txtCol: "rgba(24,36,54,0.60)",
          };

    // 1. Nền khoang tàu Star Wars
    const wg = ctx.createLinearGradient(0, 0, 0, fy);
    wg.addColorStop(0, sw.wallTop);
    wg.addColorStop(0.55, sw.wallMid);
    wg.addColorStop(1, sw.wallBot);
    ctx.fillStyle = wg;
    ctx.fillRect(0, 0, w, fy);

    // 2. Hai vách hành lang vát góc 45° kiểu Star Wars + dải đèn sọc Death Star / Tantive IV!
    const sideW = Math.round(w * 0.145);
    const ch = 22;
    ctx.fillStyle = sw.panelFill;
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(sideW + ch, 0); ctx.lineTo(sideW, ch); ctx.lineTo(sideW, fy - ch); ctx.lineTo(sideW + ch, fy); ctx.lineTo(0, fy);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = sw.seamCol; ctx.lineWidth = 1.25; ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(w, 0); ctx.lineTo(w - sideW - ch, 0); ctx.lineTo(w - sideW, ch); ctx.lineTo(w - sideW, fy - ch); ctx.lineTo(w - sideW - ch, fy); ctx.lineTo(w, fy);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Ô đèn sọc hành lang Death Star / Imperial đặc trưng trên 2 vách bên
    const drawWallLightSlits = (sx) => {
      const slitW = Math.max(8, Math.round(sideW * 0.42));
      const slitH = 7;
      const startY = 34;
      const endY = fy - 28;
      for (let yy = startY; yy < endY; yy += 16) {
        ctx.fillStyle = swMode === "stormtrooper" ? "rgba(30,44,64,0.22)" : "rgba(0,0,0,0.45)";
        ctx.fillRect(sx - slitW * 0.5, yy, slitW, slitH);
        ctx.fillStyle = swMode === "tatooine" ? "rgba(255,212,130,0.42)" : swMode === "rebel" ? "rgba(120,210,255,0.42)" : swMode === "deathstar" ? "rgba(255,244,244,0.42)" : "rgba(255,255,255,0.88)";
        ctx.fillRect(sx - slitW * 0.5 + 1.5, yy + 1.5, slitW - 3, slitH - 3);
      }
    };
    drawWallLightSlits(sideW * 0.48);
    drawWallLightSlits(w - sideW * 0.48);

    // 3. Cửa sổ quan sát hình thang vát góc ở giữa khoang tàu (Viewport)
    const bx1 = sideW + 14, bx2 = w - sideW - 14, by1 = 20, by2 = fy - 12, bch = 18;
    const traceViewport = () => {
      ctx.beginPath();
      ctx.moveTo(bx1 + bch, by1); ctx.lineTo(bx2 - bch, by1);
      ctx.lineTo(bx2, by1 + bch); ctx.lineTo(bx2, by2);
      ctx.lineTo(bx1, by2); ctx.lineTo(bx1, by1 + bch);
      ctx.closePath();
    };
    ctx.save();
    traceViewport();
    const winG = ctx.createLinearGradient(0, by1, 0, by2);
    winG.addColorStop(0, sw.win0);
    winG.addColorStop(0.55, sw.win1);
    winG.addColorStop(1, sw.win2);
    ctx.fillStyle = winG;
    ctx.fill();
    ctx.clip();

    const vw = bx2 - bx1;
    const vh = by2 - by1;
    const vcx = (bx1 + bx2) * 0.5;
    const vcy = (by1 + by2) * 0.5;

    if (swMode === "tatooine") {
      // HAI MẶT TRỜI LẶN TATOOINE (BINARY SUNS) + CỒN CÁT + BÓNG TÀU MILLENNIUM FALCON!
      const sun1X = vcx - vw * 0.14, sun1Y = by1 + vh * 0.34, sun1R = Math.min(vw * 0.12, 26);
      const sun2X = vcx + vw * 0.16, sun2Y = by1 + vh * 0.50, sun2R = Math.min(vw * 0.085, 19);
      [[sun1X, sun1Y, sun1R, "#FFF4CE", "#F59E0B"], [sun2X, sun2Y, sun2R, "#FFE8B8", "#EA580C"]].forEach(([sx, sy, sr, c0, c1]) => {
        const sg = ctx.createRadialGradient(sx, sy, sr * 0.2, sx, sy, sr * 2.4);
        sg.addColorStop(0, c0);
        sg.addColorStop(0.4, c1);
        sg.addColorStop(1, "rgba(245,158,11,0)");
        ctx.fillStyle = sg;
        ctx.beginPath(); ctx.arc(sx, sy, sr * 2.4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = c0;
        ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
      });

      // Cồn cát sa mạc Tatooine 2 lớp
      ctx.fillStyle = "rgba(128, 72, 30, 0.72)";
      ctx.beginPath();
      ctx.moveTo(bx1, by2);
      ctx.quadraticCurveTo(bx1 + vw * 0.28, by2 - vh * 0.32, bx1 + vw * 0.58, by2 - vh * 0.18);
      ctx.quadraticCurveTo(bx1 + vw * 0.82, by2 - vh * 0.28, bx2, by2 - vh * 0.16);
      ctx.lineTo(bx2, by2); ctx.closePath(); ctx.fill();

      ctx.fillStyle = "rgba(74, 42, 18, 0.88)";
      ctx.beginPath();
      ctx.moveTo(bx1, by2);
      ctx.quadraticCurveTo(bx1 + vw * 0.35, by2 - vh * 0.18, bx1 + vw * 0.70, by2 - vh * 0.10);
      ctx.quadraticCurveTo(bx1 + vw * 0.88, by2 - vh * 0.16, bx2, by2 - vh * 0.08);
      ctx.lineTo(bx2, by2); ctx.closePath(); ctx.fill();

      // Bóng tàu Millennium Falcon bay nghiêng ngang bầu trời sa mạc!
      const fx = vcx + vw * 0.18, fyM = by1 + vh * 0.25;
      ctx.save();
      ctx.translate(fx, fyM);
      ctx.rotate(-0.22);
      ctx.fillStyle = "rgba(42, 22, 10, 0.82)";
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0.35, Math.PI * 2 - 0.35);
      ctx.lineTo(18, -3.5); ctx.lineTo(18, -1.2); ctx.lineTo(9, -0.8);
      ctx.lineTo(9, 0.8); ctx.lineTo(18, 1.2); ctx.lineTo(18, 3.5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#7CE8FF";
      ctx.fillRect(-13.5, -3.5, 2.5, 7);
      ctx.restore();
    } else {
      // Không gian vũ trụ đầy sao sắc nét
      let seed = 0x53544152 ^ swMode.charCodeAt(0);
      for (let i = 0; i < 66; i++) {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        const sx = bx1 + ((seed % 1000) / 1000) * vw;
        seed = (seed * 1664525 + 1013904223) >>> 0;
        const sy = by1 + ((seed % 1000) / 1000) * vh;
        const sr = i % 8 === 0 ? 1.45 : i % 3 === 0 ? 0.95 : 0.6;
        ctx.fillStyle = i % 7 === 0 ? `rgba(${sw.coreRgb},0.88)` : "rgba(225,238,255,0.68)";
        ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
      }

      if (swMode === "deathstar" || swMode === "stormtrooper") {
        // TRẠM CHIẾN ĐẤU DEATH STAR Ở GÓC TRÊN PHẢI + 2 TÀU TIE FIGHTER!
        const dsR = Math.min(vw * 0.22, vh * 0.28, 52);
        const dsX = bx2 - dsR * 1.15;
        const dsY = by1 + dsR * 1.05;
        const dsG = ctx.createRadialGradient(dsX - dsR * 0.35, dsY - dsR * 0.35, dsR * 0.1, dsX, dsY, dsR);
        dsG.addColorStop(0, swMode === "stormtrooper" ? "#9EB0C6" : "#4A566B");
        dsG.addColorStop(0.65, swMode === "stormtrooper" ? "#5A6C82" : "#222A38");
        dsG.addColorStop(1, "#0C1018");
        ctx.fillStyle = dsG;
        ctx.beginPath(); ctx.arc(dsX, dsY, dsR, 0, Math.PI * 2); ctx.fill();
        // Rãnh xích đạo Death Star
        ctx.strokeStyle = "rgba(0,0,0,0.68)";
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(dsX - dsR, dsY + 1); ctx.lineTo(dsX + dsR, dsY + 1); ctx.stroke();
        // Chảo bắn Superlaser lõm đặc trưng của Death Star!
        const dishX = dsX - dsR * 0.32, dishY = dsY - dsR * 0.34, dishR = dsR * 0.28;
        ctx.fillStyle = "rgba(8,12,20,0.58)";
        ctx.strokeStyle = "rgba(180,200,224,0.42)";
        ctx.lineWidth = 1.0;
        ctx.beginPath(); ctx.arc(dishX, dishY, dishR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(dishX, dishY, dishR * 0.42, 0, Math.PI * 2); ctx.stroke();

        // 2 phi cơ TIE Fighter cánh lục giác bay tuần tra
        const drawTie = (tx, ty, ts) => {
          ctx.save(); ctx.translate(tx, ty); ctx.scale(ts, ts);
          ctx.strokeStyle = swMode === "stormtrooper" ? "#DCE6F2" : "#9AA8BE";
          ctx.fillStyle = "#141A24";
          ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(10, 0); ctx.stroke();
          ctx.beginPath(); ctx.arc(0, 0, 3.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          [-10, 10].forEach((wx) => {
            ctx.beginPath();
            ctx.moveTo(wx, -9); ctx.lineTo(wx + (wx < 0 ? -2.2 : 2.2), -5);
            ctx.lineTo(wx + (wx < 0 ? -2.2 : 2.2), 5); ctx.lineTo(wx, 9);
            ctx.stroke();
          });
          ctx.restore();
        };
        drawTie(bx1 + vw * 0.22, by1 + vh * 0.28, 1.05);
        drawTie(bx1 + vw * 0.36, by1 + vh * 0.19, 0.72);
      } else {
        // REBEL BASE: HÀNH TINH KHÍ KHỔNG LỒ YAVIN PRIME + 2 CHIẾN ĐẤU CƠ X-WING!
        const yvR = Math.min(vw * 0.26, vh * 0.32, 62);
        const yvX = bx1 + yvR * 0.92;
        const yvY = by1 + yvR * 0.95;
        const yvG = ctx.createRadialGradient(yvX - yvR * 0.3, yvY - yvR * 0.3, 4, yvX, yvY, yvR);
        yvG.addColorStop(0, "#E07B48");
        yvG.addColorStop(0.55, "#8C3222");
        yvG.addColorStop(1, "#1C0C14");
        ctx.fillStyle = yvG;
        ctx.beginPath(); ctx.arc(yvX, yvY, yvR, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "rgba(255,204,160,0.22)";
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(yvX, yvY, yvR, 0, Math.PI * 2); ctx.stroke();

        // 2 phi cơ X-Wing sải cánh chữ X + động cơ ánh hồng cam
        const drawXWing = (xx, xy, xs) => {
          ctx.save(); ctx.translate(xx, xy); ctx.scale(xs, xs);
          ctx.strokeStyle = "#CBE8FF";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(-12, -6); ctx.lineTo(12, 6);
          ctx.moveTo(-12, 6); ctx.lineTo(12, -6);
          ctx.stroke();
          ctx.fillStyle = "#E8F6FF";
          ctx.beginPath(); ctx.ellipse(0, 0, 2.8, 3.6, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#FF6B54";
          [[-4, -2], [4, -2], [-4, 2], [4, 2]].forEach(([ex, ey]) => {
            ctx.beginPath(); ctx.arc(ex, ey, 1.3, 0, Math.PI * 2); ctx.fill();
          });
          ctx.restore();
        };
        drawXWing(bx2 - vw * 0.24, by1 + vh * 0.28, 1.1);
        drawXWing(bx2 - vw * 0.38, by1 + vh * 0.20, 0.78);
      }
    }

    // 4. HÌNH CHIẾU HOLOGRAM HUY HIỆU PHE STAR WARS NGAY GIỮA CỬA SỔ TỦ KÍNH!
    const embR = Math.min(vw * 0.24, vh * 0.30, 56);
    ctx.save();
    ctx.translate(vcx, vcy + 6);
    const eGlow = ctx.createRadialGradient(0, 0, 4, 0, 0, embR * 1.45);
    eGlow.addColorStop(0, `rgba(${sw.accRgb}, 0.26)`);
    eGlow.addColorStop(0.6, `rgba(${sw.accRgb}, 0.08)`);
    eGlow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = eGlow;
    ctx.beginPath(); ctx.arc(0, 0, embR * 1.45, 0, Math.PI * 2); ctx.fill();

    ctx.strokeStyle = `rgba(${sw.accRgb}, 0.62)`;
    ctx.fillStyle = `rgba(${sw.accRgb}, 0.24)`;
    if (swMode === "deathstar" || swMode === "stormtrooper") {
      // HUY HIỆU BÁNH RĂNG ĐẾ CHẾ (GALACTIC EMPIRE 6-SPOKE COG)
      ctx.lineWidth = 2.0;
      ctx.beginPath(); ctx.arc(0, 0, embR * 0.92, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(0, 0, embR * 0.72, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, embR * 0.24, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI * 2 * i) / 6;
        ctx.save();
        ctx.rotate(a);
        ctx.beginPath();
        ctx.moveTo(-embR * 0.13, -embR * 0.26);
        ctx.lineTo(-embR * 0.22, -embR * 0.72);
        ctx.lineTo(embR * 0.22, -embR * 0.72);
        ctx.lineTo(embR * 0.13, -embR * 0.26);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    } else if (swMode === "rebel") {
      // HUY HIỆU CHIM LỬA KHÁNG CHIẾN (REBEL ALLIANCE STARBIRD)
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.arc(0, 0, embR * 0.92, 0, Math.PI * 2);
      ctx.stroke();
      const s = embR / 44;
      ctx.save();
      ctx.scale(s, s);
      ctx.beginPath();
      ctx.moveTo(0, -34);
      ctx.lineTo(5, -20);
      ctx.lineTo(13, -24);
      ctx.lineTo(8, -8);
      ctx.bezierCurveTo(22, -16, 26, -30, 18, -36);
      ctx.bezierCurveTo(38, -24, 40, 10, 18, 28);
      ctx.bezierCurveTo(10, 34, 4, 36, 0, 36);
      ctx.bezierCurveTo(-4, 36, -10, 34, -18, 28);
      ctx.bezierCurveTo(-40, 10, -38, -24, -18, -36);
      ctx.bezierCurveTo(-26, -30, -22, -16, -8, -8);
      ctx.lineTo(-13, -24);
      ctx.lineTo(-5, -20);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else {
      // TATOOINE / MANDALORIAN MYTHOSAUR CREST
      ctx.lineWidth = 1.9;
      ctx.beginPath(); ctx.arc(0, 0, embR * 0.92, 0, Math.PI * 2); ctx.stroke();
      const s = embR / 44;
      ctx.save();
      ctx.scale(s, s);
      ctx.beginPath();
      ctx.moveTo(0, -28);
      ctx.bezierCurveTo(16, -28, 26, -18, 24, -4);
      ctx.bezierCurveTo(22, 8, 12, 14, 10, 28);
      ctx.lineTo(4, 34);
      ctx.lineTo(2, 16);
      ctx.lineTo(-2, 16);
      ctx.lineTo(-4, 34);
      ctx.lineTo(-10, 28);
      ctx.bezierCurveTo(-12, 14, -22, 8, -24, -4);
      ctx.bezierCurveTo(-26, -18, -16, -28, 0, -28);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Hốc mắt & khe mũi Mythosaur
      ctx.fillStyle = "rgba(42, 24, 12, 0.72)";
      ctx.beginPath();
      ctx.ellipse(-9, -6, 4.5, 3.2, 0.25, 0, Math.PI * 2);
      ctx.ellipse(9, -6, 4.5, 3.2, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    // Khung thanh giằng kính buồng lái Star Wars mảnh chéo 2 góc trên
    ctx.strokeStyle = sw.seamCol;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(bx1 + bch, by1); ctx.lineTo(bx1 + vw * 0.22, by2);
    ctx.moveTo(bx2 - bch, by1); ctx.lineTo(bx2 - vw * 0.22, by2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.restore();

    // Viền khung cửa sổ quan sát
    traceViewport();
    ctx.strokeStyle = sw.seamCol;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // 4 góc kẹp HUD nhắm bắn X-Wing / TIE sắc nét
    const bk = 11;
    ctx.strokeStyle = sw.accHex; ctx.globalAlpha = 0.78; ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(bx1 + 8, by1 + 22 + bk); ctx.lineTo(bx1 + 8, by1 + 22); ctx.lineTo(bx1 + 8 + bk, by1 + 22);
    ctx.moveTo(bx2 - 8 - bk, by1 + 22); ctx.lineTo(bx2 - 8, by1 + 22); ctx.lineTo(bx2 - 8, by1 + 22 + bk);
    ctx.moveTo(bx1 + 8, by2 - 10 - bk); ctx.lineTo(bx1 + 8, by2 - 10); ctx.lineTo(bx1 + 8 + bk, by2 - 10);
    ctx.moveTo(bx2 - 8 - bk, by2 - 10); ctx.lineTo(bx2 - 8, by2 - 10); ctx.lineTo(bx2 - 8, by2 - 10 - bk);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Đèn tín hiệu HUD góc trên + tên Chiến tuyến Star Wars
    ctx.fillStyle = sw.accHex;
    ctx.beginPath(); ctx.arc(14, 14, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(w - 14, 14, 2.6, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = sw.txtCol;
    ctx.font = '700 8.5px "IBM Plex Mono", monospace';
    ctx.textAlign = "left";
    ctx.fillText(sw.tagL, 22, 16.5);
    ctx.textAlign = "right";
    ctx.fillText(sw.tagR, w - 22, 16.5);

    // 5. SÀN KHOANG TÀU & BỆ PHÓNG HOLOGRAM LỤC GIÁC
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, fy, w, fh);
    ctx.clip();

    const flG = ctx.createLinearGradient(0, fy, 0, h);
    flG.addColorStop(0, sw.fl0);
    flG.addColorStop(0.5, sw.fl1);
    flG.addColorStop(1, sw.fl2);
    ctx.fillStyle = flG;
    ctx.fillRect(0, fy, w, fh);

    ctx.strokeStyle = sw.seamCol; ctx.globalAlpha = 0.6; ctx.lineWidth = 1;
    const vpX = w * 0.5, vpY = fy - fh * 1.5;
    for (let i = -4; i <= 4; i++) {
      const bx = vpX + i * (w / 6);
      const tx = vpX + (bx - vpX) * ((fy - vpY) / (h - vpY));
      ctx.beginPath();
      ctx.moveTo(tx, fy);
      ctx.lineTo(bx, h);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    const padX = w * 0.5;
    const padY = fy + fh * 0.54;
    const pw = Math.min(w * 0.44, 185);
    const ph = fh * 0.34;

    ctx.beginPath();
    ctx.moveTo(padX - pw * 0.72, padY - ph);
    ctx.lineTo(padX + pw * 0.72, padY - ph);
    ctx.lineTo(padX + pw, padY);
    ctx.lineTo(padX + pw * 0.72, padY + ph);
    ctx.lineTo(padX - pw * 0.72, padY + ph);
    ctx.lineTo(padX - pw, padY);
    ctx.closePath();
    ctx.fillStyle = sw.padFill;
    ctx.fill();
    ctx.strokeStyle = sw.accHex;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(padX - pw * 0.54, padY - ph * 0.55);
    ctx.lineTo(padX + pw * 0.54, padY - ph * 0.55);
    ctx.lineTo(padX + pw * 0.74, padY);
    ctx.lineTo(padX + pw * 0.54, padY + ph * 0.55);
    ctx.lineTo(padX - pw * 0.54, padY + ph * 0.55);
    ctx.lineTo(padX - pw * 0.74, padY);
    ctx.closePath();
    ctx.fillStyle = sw.padInner;
    ctx.fill();

    const padHalo = ctx.createRadialGradient(padX, padY, 4, padX, padY, pw * 0.96);
    padHalo.addColorStop(0, `rgba(${sw.accRgb}, 0.50)`);
    padHalo.addColorStop(0.5, `rgba(${sw.accRgb}, 0.16)`);
    padHalo.addColorStop(1, `rgba(${sw.accRgb}, 0)`);
    ctx.fillStyle = padHalo;
    ctx.fillRect(padX - pw, fy, pw * 2, fh);

    // Thanh lõi phát sáng Lightsaber giữa bệ phóng
    ctx.fillStyle = `rgba(${sw.accRgb}, 0.96)`;
    ctx.fillRect(padX - pw * 0.38, padY - 2.0, pw * 0.76, 4.0);
    ctx.fillStyle = `rgba(${sw.coreRgb}, 0.98)`;
    ctx.fillRect(padX - pw * 0.24, padY - 0.8, pw * 0.48, 1.6);
    ctx.restore();

    ctx.fillStyle = sw.seamCol;
    ctx.fillRect(0, fy, w, 1.5);
    ctx.fillStyle = sw.accHex;
    ctx.fillRect(w * 0.5 - 38, fy, 76, 1.8);

    // 6. LUỒNG SÁNG HOLOGRAM R2-D2 HẮT MỀM TỪ BỆ LÊN KHOANG
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(padX - pw * 0.76, padY - 1);
    ctx.lineTo(padX + pw * 0.76, padY - 1);
    ctx.lineTo(w * 0.90, 12);
    ctx.lineTo(w * 0.10, 12);
    ctx.closePath();
    const upBeamWide = ctx.createLinearGradient(0, padY, 0, 12);
    upBeamWide.addColorStop(0, `rgba(${sw.accRgb}, 0.28)`);
    upBeamWide.addColorStop(0.32, `rgba(${sw.accRgb}, 0.13)`);
    upBeamWide.addColorStop(0.68, `rgba(${sw.accRgb}, 0.04)`);
    upBeamWide.addColorStop(1, `rgba(${sw.accRgb}, 0)`);
    ctx.fillStyle = upBeamWide;
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(padX, padY - 4);
    ctx.scale(1.18, 0.48);
    const upBloomR = Math.min(w * 0.48, 250);
    const upBloom = ctx.createRadialGradient(0, 0, 6, 0, 0, upBloomR);
    upBloom.addColorStop(0, `rgba(${sw.coreRgb}, 0.36)`);
    upBloom.addColorStop(0.38, `rgba(${sw.accRgb}, 0.20)`);
    upBloom.addColorStop(0.76, `rgba(${sw.accRgb}, 0.045)`);
    upBloom.addColorStop(1, `rgba(${sw.accRgb}, 0)`);
    ctx.fillStyle = upBloom;
    ctx.beginPath();
    ctx.arc(0, 0, upBloomR, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    return _storeCabinetBgCache(cacheKey, c);
  }

  // =========================================================================
  // 0B. PHONG CÁCH PHÙ THỦY (HOGWARTS GREAT HALL · NẾN BAY · CHẬU TƯỞNG KÝ PENSIEVE)
  // =========================================================================

  // =========================================================================
  // 0C. PHONG CÁCH TRUNG ĐỊA v103 — MINAS TIRITH · RIVENDELL · MORDOR · ARGONATH (ANDUIN)
  // =========================================================================
  if (surf === "lotr") {
    const cx = w * 0.5;
    const isIce = key === "ice";
    const isWide = w >= 540;

    // Helper: Bóng chim / Đại bàng phương Bắc tạo cảm giác công trình khổng lồ
    const drawSoaringBird = (bx, by, sc, tilt, col, alpha) => {
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(tilt || 0);
      ctx.scale(sc, sc);
      ctx.globalAlpha = alpha ?? 0.78;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(0, 0.8);
      ctx.quadraticCurveTo(-4.8, -3.2, -10.5, -1.2);
      ctx.quadraticCurveTo(-5.2, -0.5, -1.4, 2.2);
      ctx.lineTo(0, 3.8);
      ctx.lineTo(1.4, 2.2);
      ctx.quadraticCurveTo(5.2, -0.5, 10.5, -1.2);
      ctx.quadraticCurveTo(4.8, -3.2, 0, 0.8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    // Helper: Bóng Fellbeast (Thú bay Nazgûl) trên bầu trời Mordor
    const drawFellbeast = (fx, fyPos, sc, tilt, bodyCol, rimCol) => {
      ctx.save();
      ctx.translate(fx, fyPos);
      ctx.rotate(tilt || 0);
      ctx.scale(sc, sc);
      ctx.fillStyle = bodyCol;
      ctx.beginPath();
      // Cánh trái xé rách kiểu rồng
      ctx.moveTo(-2, 0);
      ctx.quadraticCurveTo(-10, -10, -21, -5.5);
      ctx.quadraticCurveTo(-16, -2.5, -18, 1.5);
      ctx.quadraticCurveTo(-12.5, -0.8, -11.5, 3.0);
      ctx.quadraticCurveTo(-6.5, 0.5, -2.5, 2.8);
      // Đuôi roi chẻ ngọn
      ctx.quadraticCurveTo(-0.5, 8.5, 1.2, 13.5);
      ctx.lineTo(2.4, 11.2);
      ctx.quadraticCurveTo(1.6, 7.2, 2.6, 2.8);
      // Cánh phải
      ctx.quadraticCurveTo(6.5, 0.5, 11.5, 3.0);
      ctx.quadraticCurveTo(12.5, -0.8, 18, 1.5);
      ctx.quadraticCurveTo(16, -2.5, 21, -5.5);
      ctx.quadraticCurveTo(10, -10, 2, 0);
      // Cổ rắn vươn dài + đầu có sừng
      ctx.lineTo(1.6, -6.5);
      ctx.lineTo(4.6, -10.2);
      ctx.lineTo(1.8, -9.2);
      ctx.lineTo(0.2, -12.0);
      ctx.lineTo(-1.2, -8.8);
      ctx.lineTo(-1.8, -4.2);
      ctx.closePath();
      ctx.fill();
      if (rimCol) {
        ctx.strokeStyle = rimCol;
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(-20, -5.2);
        ctx.quadraticCurveTo(-10, -9.2, -2, -0.2);
        ctx.moveTo(20, -5.2);
        ctx.quadraticCurveTo(10, -9.2, 2, -0.2);
        ctx.stroke();
      }
      ctx.restore();
    };

    // -------------------------------------------------------------------------
    // SCENE A: MINAS TIRITH (ice) — BẠCH THÀNH 7 TẦNG GONDOR · BẠCH SƠN MINDOLLUIN ĐA LỚP ·
    // KIẾN TRÚC PHÁO ĐÀI CHI TIẾT · MŨI ĐÁ PROW TẠC KHỐI · THÁP ECTHELION & BẠCH THỤ (v136)
    // -------------------------------------------------------------------------
    if (isIce) {
      // 1. Bầu trời bình minh Bạch Sơn giàu chiều sâu (xanh lam sâu -> thiên thanh -> nắng sớm kem đào dịu)
      const skyG = ctx.createLinearGradient(0, 0, 0, fy);
      skyG.addColorStop(0, "#1E3A5C");
      skyG.addColorStop(0.26, "#3C6694");
      skyG.addColorStop(0.56, "#7BA6CE");
      skyG.addColorStop(0.80, "#C4DCEF");
      skyG.addColorStop(1, "#F5EBDC");
      ctx.fillStyle = skyG;
      ctx.fillRect(0, 0, w, fy);

      // Nguồn nắng bình minh từ phương Đông (góc trên trái) hắt ấm sang sườn núi & Bạch Thành
      const sunX = w * 0.14;
      const sunY = fy * 0.17;
      const sunGlow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, Math.max(w * 0.50, 240));
      sunGlow.addColorStop(0, "rgba(255, 250, 232, 0.84)");
      sunGlow.addColorStop(0.24, "rgba(255, 238, 200, 0.42)");
      sunGlow.addColorStop(0.56, "rgba(210, 232, 252, 0.16)");
      sunGlow.addColorStop(1, "rgba(210, 232, 252, 0)");
      ctx.fillStyle = sunGlow;
      ctx.fillRect(0, 0, w, fy);

      // Mây bình minh mềm nhiều tầng (dải mây có bụng râm lam & đỉnh bắt nắng kem)
      const drawDawnCloud = (clx, cly, rxC, ryC, alpha) => {
        ctx.save();
        ctx.globalAlpha = alpha;
        const cg = ctx.createLinearGradient(clx, cly - ryC, clx, cly + ryC);
        cg.addColorStop(0, "rgba(255, 251, 240, 0.92)");
        cg.addColorStop(0.55, "rgba(228, 240, 252, 0.65)");
        cg.addColorStop(1, "rgba(148, 178, 210, 0)");
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.ellipse(clx, cly, rxC, ryC, -0.02, 0, Math.PI * 2);
        ctx.ellipse(clx - rxC * 0.42, cly + ryC * 0.22, rxC * 0.62, ryC * 0.72, 0, 0, Math.PI * 2);
        ctx.ellipse(clx + rxC * 0.46, cly + ryC * 0.18, rxC * 0.58, ryC * 0.68, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };
      drawDawnCloud(w * 0.22, fy * 0.18, w * 0.16, 12, 0.56);
      drawDawnCloud(w * 0.78, fy * 0.16, w * 0.18, 11, 0.44);
      drawDawnCloud(cx + w * 0.06, fy * 0.28, w * 0.22, 13, 0.34);

      // Chùm tia nắng sớm (God Rays) xiên chéo dịu nhẹ qua Bạch Sơn
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      [-0.18, -0.02, 0.14].forEach((off, idx) => {
        const tx = sunX + w * (off * 0.4 + 0.08);
        const bx = cx + w * (off * 1.45 + 0.10);
        const bw = (idx === 1 ? 38 : 22) * (isWide ? 1.5 : 1);
        const rayG = ctx.createLinearGradient(tx, 0, bx, fy);
        rayG.addColorStop(0, "rgba(255, 248, 224, 0.16)");
        rayG.addColorStop(0.52, "rgba(246, 248, 255, 0.08)");
        rayG.addColorStop(1, "rgba(246, 248, 255, 0)");
        ctx.fillStyle = rayG;
        ctx.beginPath();
        ctx.moveTo(tx - bw * 0.22, 0);
        ctx.lineTo(tx + bw * 0.22, 0);
        ctx.lineTo(bx + bw, fy);
        ctx.lineTo(bx - bw, fy);
        ctx.closePath();
        ctx.fill();
      });
      ctx.restore();

      // 7 ngôi sao Gondor ánh bạc hình vòng cung mảnh tinh tế trên vòm trời cao
      const arcR = Math.min(w * 0.24, 126);
      for (let k = -3; k <= 3; k++) {
        const ang = -Math.PI * 0.5 + k * 0.27;
        const sx = cx + Math.cos(ang) * arcR;
        const sy = 20 + Math.sin(ang) * (arcR * 0.25) + 18;
        const sr = k === 0 ? 2.0 : 1.25;
        const sg = ctx.createRadialGradient(sx, sy, 0.2, sx, sy, sr * 4.2);
        sg.addColorStop(0, "rgba(255, 255, 255, 0.92)");
        sg.addColorStop(1, "rgba(216, 238, 255, 0)");
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(sx, sy, sr * 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(246, 251, 255, 0.78)";
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(sx - sr * 2.2, sy); ctx.lineTo(sx + sr * 2.2, sy);
        ctx.moveTo(sx, sy - sr * 2.2); ctx.lineTo(sx, sy + sr * 2.2);
        ctx.stroke();
      }

      // 2. DÃY BẠCH SƠN (WHITE MOUNTAINS / MOUNT MINDOLLUIN) — ĐỊA HÌNH GỒ GHỀ HỮU CƠ 3 LỚP (KHÔNG TAM GIÁC TRẮNG BỆCH!)
      // Lớp 2A: Rặng núi tuyết xa mờ sương khí quyển
      const farMtG = ctx.createLinearGradient(0, fy * 0.20, 0, fy * 0.85);
      farMtG.addColorStop(0, "rgba(174, 198, 222, 0.72)");
      farMtG.addColorStop(0.58, "rgba(196, 214, 232, 0.52)");
      farMtG.addColorStop(1, "rgba(232, 240, 248, 0.24)");
      ctx.fillStyle = farMtG;
      ctx.beginPath();
      ctx.moveTo(0, fy);
      [
        [0, 0.48], [0.05, 0.41], [0.10, 0.34], [0.15, 0.40], [0.21, 0.31], [0.27, 0.36],
        [0.33, 0.25], [0.39, 0.33], [0.45, 0.24], [0.51, 0.20], [0.58, 0.29], [0.64, 0.24],
        [0.71, 0.34], [0.77, 0.26], [0.84, 0.35], [0.90, 0.28], [0.96, 0.39], [1.0, 0.35],
      ].forEach(([px, py]) => ctx.lineTo(w * px, fy * py));
      ctx.lineTo(w, fy);
      ctx.closePath();
      ctx.fill();

      // Lớp 2B: Khối núi chính Mount Mindolluin & vách sườn Bạch Sơn (tạo khối sườn sáng-tối tự nhiên bằng gradient)
      const mindG = ctx.createLinearGradient(0, fy * 0.14, 0, fy);
      mindG.addColorStop(0, "#4E6A88");
      mindG.addColorStop(0.42, "#627E9E");
      mindG.addColorStop(0.76, "#88A3BE");
      mindG.addColorStop(1, "#BDD0E2");
      ctx.fillStyle = mindG;
      const mindRidge = [
        [0, 0.50], [0.04, 0.45], [0.09, 0.37], [0.13, 0.42], [0.18, 0.49], [0.24, 0.42],
        [0.30, 0.35], [0.35, 0.38], [0.41, 0.26], [0.46, 0.20], [0.50, 0.15], [0.55, 0.22],
        [0.61, 0.31], [0.67, 0.37], [0.74, 0.32], [0.80, 0.28], [0.86, 0.37], [0.93, 0.34], [1.0, 0.44],
      ];
      ctx.beginPath();
      ctx.moveTo(0, fy);
      mindRidge.forEach(([px, py]) => ctx.lineTo(w * px, fy * py));
      ctx.lineTo(w, fy);
      ctx.closePath();
      ctx.fill();

      // Mảng tuyết & đá bắt nắng sớm mềm dọc sườn trái các sống núi (fade mềm xuống chân núi, không cắt góc cứng!)
      const drawSoftRidgeHighlight = (pts, topAlpha = 0.46) => {
        const minY = Math.min(...pts.map((p) => p[1]));
        const maxY = Math.max(...pts.map((p) => p[1]));
        const hg = ctx.createLinearGradient(pts[0][0], minY, pts[0][0], maxY);
        hg.addColorStop(0, `rgba(255, 250, 238, ${topAlpha})`);
        hg.addColorStop(0.55, `rgba(226, 238, 252, ${(topAlpha * 0.48).toFixed(2)})`);
        hg.addColorStop(1, "rgba(216, 232, 248, 0)");
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k][0], pts[k][1]);
        ctx.closePath();
        ctx.fill();
      };
      drawSoftRidgeHighlight([[w * 0.09, fy * 0.37], [w * 0.04, fy * 0.45], [w * 0.01, fy * 0.64], [w * 0.11, fy * 0.62], [w * 0.10, fy * 0.46]], 0.44);
      drawSoftRidgeHighlight([[w * 0.30, fy * 0.35], [w * 0.24, fy * 0.42], [w * 0.19, fy * 0.62], [w * 0.31, fy * 0.58]], 0.40);
      drawSoftRidgeHighlight([[w * 0.50, fy * 0.15], [w * 0.46, fy * 0.20], [w * 0.41, fy * 0.26], [w * 0.36, fy * 0.50], [w * 0.48, fy * 0.48], [w * 0.50, fy * 0.30]], 0.52);
      drawSoftRidgeHighlight([[w * 0.80, fy * 0.28], [w * 0.74, fy * 0.32], [w * 0.69, fy * 0.54], [w * 0.79, fy * 0.52]], 0.42);

      // Sườn đổ bóng xanh lam sâu bên phải các sống núi tạo cảm giác đá chạm khắc 3D
      ctx.fillStyle = "rgba(38, 60, 88, 0.34)";
      [
        [[w * 0.50, fy * 0.15], [w * 0.55, fy * 0.22], [w * 0.61, fy * 0.31], [w * 0.58, fy * 0.56], [w * 0.49, fy * 0.46]],
        [[w * 0.80, fy * 0.28], [w * 0.86, fy * 0.37], [w * 0.93, fy * 0.34], [w * 0.90, fy * 0.64], [w * 0.79, fy * 0.52]],
      ].forEach((sh) => {
        ctx.beginPath();
        ctx.moveTo(sh[0][0], sh[0][1]);
        for (let k = 1; k < sh.length; k++) ctx.lineTo(sh[k][0], sh[k][1]);
        ctx.closePath();
        ctx.fill();
      });

      // Rim light ánh bình minh mảnh dọc đường đỉnh núi Mindolluin
      ctx.strokeStyle = "rgba(255, 248, 232, 0.46)";
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      mindRidge.forEach(([px, py], idx) => {
        if (idx === 0) ctx.moveTo(w * px, fy * py);
        else ctx.lineTo(w * px, fy * py);
      });
      ctx.stroke();

      // 2 Đài lửa hiệu Gondor (Beacons of Gondor) rực sáng ấm trên 2 đỉnh núi xa bên trái & phải!
      [[w * 0.09, fy * 0.37], [w * 0.80, fy * 0.28]].forEach(([bcnX, bcnY], bIdx) => {
        const bR = bIdx === 0 ? 18 : 14;
        const bcnG = ctx.createRadialGradient(bcnX, bcnY - 1, 0.6, bcnX, bcnY - 1, bR);
        bcnG.addColorStop(0, "rgba(255, 250, 212, 0.98)");
        bcnG.addColorStop(0.30, "rgba(255, 166, 54, 0.66)");
        bcnG.addColorStop(0.66, "rgba(232, 92, 24, 0.18)");
        bcnG.addColorStop(1, "rgba(232, 92, 24, 0)");
        ctx.fillStyle = bcnG;
        ctx.beginPath();
        ctx.arc(bcnX, bcnY - 1, bR, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#FFF7CC";
        ctx.beginPath();
        ctx.arc(bcnX, bcnY - 1.5, 1.8, 0, Math.PI * 2);
        ctx.fill();
      });

      // Đồi thảo nguyên Pelennor & triền núi xanh xám phía hai bên chân thành (làm nền chắc chắn cho thành)
      const hillG = ctx.createLinearGradient(0, fy * 0.60, 0, fy);
      hillG.addColorStop(0, "#6E8AA4");
      hillG.addColorStop(0.55, "#546F8A");
      hillG.addColorStop(1, "#39506A");
      ctx.fillStyle = hillG;
      ctx.beginPath();
      ctx.moveTo(0, fy);
      ctx.lineTo(0, fy * 0.64);
      ctx.quadraticCurveTo(w * 0.14, fy * 0.58, w * 0.28, fy * 0.72);
      ctx.lineTo(w * 0.72, fy * 0.72);
      ctx.quadraticCurveTo(w * 0.86, fy * 0.58, w, fy * 0.65);
      ctx.lineTo(w, fy);
      ctx.closePath();
      ctx.fill();

      // Dải sương mây mềm lượn ngang giữa chân Mindolluin và 7 tầng thành (elip loang mềm, không hộp vuông)
      ctx.save();
      ctx.translate(cx, fy * 0.56);
      ctx.scale(1.0, 0.22);
      const mistMid = ctx.createRadialGradient(0, 0, 16, 0, 0, w * 0.56);
      mistMid.addColorStop(0, "rgba(242, 248, 255, 0.42)");
      mistMid.addColorStop(0.58, "rgba(222, 236, 250, 0.18)");
      mistMid.addColorStop(1, "rgba(222, 236, 250, 0)");
      ctx.fillStyle = mistMid;
      ctx.beginPath();
      ctx.arc(0, 0, w * 0.56, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 3. BẠCH THÀNH MINAS TIRITH 7 TẦNG CHI TIẾT (MÁI NHÀ ĐÁ, THÁP CANH, ĐÈN VÀNG, TƯỜNG ĐEN NÚMENOR TẦNG 1)
      const citadelW = Math.min(w * 0.78, 470);
      const baseBottom = fy + 2;
      const topCitadelY = fy * 0.30;
      const tierCount = 7;

      // Bóng đổ rộng phía sau & dưới chân Bạch Thành
      ctx.save();
      ctx.fillStyle = "rgba(28, 44, 68, 0.24)";
      ctx.beginPath();
      ctx.moveTo(cx + citadelW * 0.12, topCitadelY + 12);
      ctx.lineTo(cx + citadelW * 0.58, baseBottom);
      ctx.lineTo(cx + citadelW * 0.36, baseBottom);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      for (let t = 0; t < tierCount; t++) {
        const frac = t / (tierCount - 1);
        const tw = citadelW * (0.26 + Math.pow(frac, 0.90) * 0.74);
        const yTop = topCitadelY + frac * (baseBottom - topCitadelY - 28);
        const tierH = (baseBottom - topCitadelY) / tierCount + 16;
        const isFirstOuterWall = t === tierCount - 1;
        const archLift = 5.0 + (1 - frac) * 3.5;

        // Cụm kiến trúc nhà đá, mái vòm & tháp nhỏ nhô lên phía sau bờ tường mỗi tầng (đặc trưng thành phố 7 tầng!)
        if (t >= 1) {
          const bldgCount = Math.max(6, Math.round(tw / 17));
          for (let b = 0; b < bldgCount; b++) {
            const u = (b + 0.5) / bldgCount;
            const bx = cx - tw * 0.45 + u * (tw * 0.90);
            if (Math.abs(bx - cx) < 16) continue;
            const curveY = yTop + 4 - 4 * u * (1 - u) * archLift;
            const bh = 6 + ((b * 7 + t * 5) % 9);
            const bw = 7 + ((b * 3 + t) % 5);
            const isRightShade = u > 0.52;
            ctx.fillStyle = isRightShade ? "#9CB2CA" : "#F3F7FC";
            ctx.fillRect(bx - bw * 0.5, curveY - bh, bw, bh + 3);
            // Mái ngói xanh lam / mái vòm Gondor
            ctx.fillStyle = isRightShade ? "#556E8A" : "#7B98B8";
            if ((b + t) % 3 === 0) {
              ctx.beginPath();
              ctx.arc(bx, curveY - bh, bw * 0.52, Math.PI, 0);
              ctx.fill();
            } else {
              ctx.beginPath();
              ctx.moveTo(bx - bw * 0.56, curveY - bh);
              ctx.lineTo(bx, curveY - bh - 4.2);
              ctx.lineTo(bx + bw * 0.56, curveY - bh);
              ctx.closePath();
              ctx.fill();
            }
          }
        }

        // Thân tường thành cong 3D: mặt trái đón nắng bình minh ấm -> mặt phải đổ bóng xanh đá lạnh
        const wallG = ctx.createLinearGradient(cx - tw * 0.5, yTop, cx + tw * 0.5, yTop);
        if (isFirstOuterWall) {
          wallG.addColorStop(0, "#46586E");
          wallG.addColorStop(0.35, "#304054");
          wallG.addColorStop(0.70, "#1E2B3B");
          wallG.addColorStop(1, "#121B28");
        } else {
          wallG.addColorStop(0, "#FFFDF8");
          wallG.addColorStop(0.34, "#ECF3FA");
          wallG.addColorStop(0.64, "#BDD0E4");
          wallG.addColorStop(1, "#6C84A0");
        }
        ctx.fillStyle = wallG;
        ctx.beginPath();
        ctx.moveTo(cx - tw * 0.5, yTop + tierH);
        ctx.lineTo(cx - tw * 0.485, yTop + 4);
        ctx.quadraticCurveTo(cx, yTop - archLift, cx + tw * 0.485, yTop + 4);
        ctx.lineTo(cx + tw * 0.5, yTop + tierH);
        ctx.closePath();
        ctx.fill();

        // Viền đỉnh tường đón sáng & đổ bóng gờ
        ctx.strokeStyle = isFirstOuterWall ? "rgba(218, 234, 252, 0.45)" : "rgba(255, 252, 244, 0.85)";
        ctx.lineWidth = 1.05;
        ctx.beginPath();
        ctx.moveTo(cx - tw * 0.485, yTop + 4);
        ctx.quadraticCurveTo(cx, yTop - archLift, cx + tw * 0.485, yTop + 4);
        ctx.stroke();

        // Mạch đá đứng & lỗ châu mai dọc bờ tường
        const merlonCount = Math.max(10, Math.round(tw / 10));
        for (let m = 0; m <= merlonCount; m++) {
          const u = m / merlonCount;
          const mx = cx - tw * 0.47 + u * (tw * 0.94);
          if (Math.abs(mx - cx) < 13) continue;
          const curveY = yTop + 4 - 4 * u * (1 - u) * (archLift + 4);
          ctx.fillStyle = isFirstOuterWall ? "#3B4D62" : (u > 0.55 ? "#8EA6C0" : "#F8FBFF");
          ctx.fillRect(mx - 1.6, curveY - 2.3, 3.2, 2.7);
        }

        // Trụ tháp canh 2 bên rìa + trụ giữa cánh thành
        if (t >= 1) {
          const bH = tierH * 0.72;
          [-1, 1].forEach((side) => {
            const bx = cx + side * (tw * 0.472);
            ctx.fillStyle = side < 0 ? (isFirstOuterWall ? "#4A5C72" : "#FFFDF8") : (isFirstOuterWall ? "#182332" : "#6F87A4");
            ctx.fillRect(bx - 4.5, yTop - 4, 9.0, bH);
            ctx.fillStyle = side < 0 ? "#8AA8C8" : "#455D7A";
            ctx.beginPath();
            ctx.moveTo(bx - 5.2, yTop - 4);
            ctx.lineTo(bx, yTop - 11.5);
            ctx.lineTo(bx + 5.2, yTop - 4);
            ctx.closePath();
            ctx.fill();
          });
        }

        // Hàng cửa sổ vòm & ánh đèn ấm rải tinh tế trong vùng đổ bóng phải
        const winN = Math.max(6, Math.round(tw / 15));
        for (let j = 1; j < winN; j++) {
          const u = j / winN;
          const wx = cx - tw * 0.44 + u * (tw * 0.88);
          if (Math.abs(wx - cx) < 16) continue;
          const wy = yTop + 7.5 - 4 * u * (1 - u) * (archLift * 0.55);
          const isLitWin = u > 0.54 && (t + j) % 3 === 0;
          ctx.fillStyle = isLitWin
            ? "rgba(255, 224, 140, 0.88)"
            : (isFirstOuterWall ? "rgba(184, 212, 240, 0.24)" : "rgba(44, 68, 96, 0.38)");
          ctx.fillRect(wx - 1.05, wy, 2.1, 4.2);
        }
      }

      // 4. MŨI ĐÁ TRẮNG KHỔNG LỒ (THE PROW OF MINAS TIRITH) — TẠC KHỐI ĐÁ SẮC SẢO, HÒA KHỐI VỚI THÀNH
      const prowTopY = topCitadelY - 6;
      const prowMidY = fy * 0.67;
      const prowFootY = baseBottom - 23;
      const prowHalfW = Math.min(22, citadelW * 0.068);

      // Mặt cắt đá bắt nắng bình minh bên trái
      const prowL = ctx.createLinearGradient(cx - prowHalfW, prowTopY, cx, prowFootY);
      prowL.addColorStop(0, "#FFFDF8");
      prowL.addColorStop(0.50, "#DFEAF6");
      prowL.addColorStop(1, "#A6BCD4");
      ctx.fillStyle = prowL;
      ctx.beginPath();
      ctx.moveTo(cx, prowTopY);
      ctx.lineTo(cx - prowHalfW * 0.65, prowTopY + (prowMidY - prowTopY) * 0.48);
      ctx.lineTo(cx - prowHalfW, prowMidY);
      ctx.lineTo(cx - prowHalfW * 0.58, prowFootY + 4);
      ctx.lineTo(cx, prowFootY);
      ctx.closePath();
      ctx.fill();

      // Mặt cắt đá đổ bóng xanh lam bên phải
      const prowR = ctx.createLinearGradient(cx, prowTopY, cx + prowHalfW, prowFootY);
      prowR.addColorStop(0, "#8BA3BE");
      prowR.addColorStop(0.55, "#5A7390");
      prowR.addColorStop(1, "#334762");
      ctx.fillStyle = prowR;
      ctx.beginPath();
      ctx.moveTo(cx, prowTopY);
      ctx.lineTo(cx + prowHalfW * 0.65, prowTopY + (prowMidY - prowTopY) * 0.48);
      ctx.lineTo(cx + prowHalfW, prowMidY);
      ctx.lineTo(cx + prowHalfW * 0.58, prowFootY + 4);
      ctx.lineTo(cx, prowFootY);
      ctx.closePath();
      ctx.fill();

      // Sống mũi đá bắt sáng vàng kem bình minh + vài đường rãnh đá tạc ngang
      ctx.strokeStyle = "rgba(255, 252, 242, 0.92)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cx, prowTopY);
      ctx.lineTo(cx, prowFootY);
      ctx.stroke();

      // Đại Cổng Minas Tirith (Great Gate) + 2 tháp cổng đá đen + đuốc canh
      ctx.fillStyle = "#1E2B3B";
      ctx.fillRect(cx - 17.5, baseBottom - 23, 6.2, 23);
      ctx.fillRect(cx + 11.3, baseBottom - 23, 6.2, 23);
      ctx.beginPath();
      ctx.moveTo(cx - 12.5, baseBottom);
      ctx.lineTo(cx - 11.5, baseBottom - 16);
      ctx.quadraticCurveTo(cx, baseBottom - 26, cx + 11.5, baseBottom - 16);
      ctx.lineTo(cx + 12.5, baseBottom);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#0B131D";
      ctx.beginPath();
      ctx.moveTo(cx - 8.2, baseBottom);
      ctx.lineTo(cx - 8.2, baseBottom - 12.5);
      ctx.quadraticCurveTo(cx, baseBottom - 21.5, cx + 8.2, baseBottom - 12.5);
      ctx.lineTo(cx + 8.2, baseBottom);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(220, 236, 252, 0.72)";
      ctx.lineWidth = 1.05;
      ctx.stroke();
      [-10.4, 10.4].forEach((dx) => {
        const tg = ctx.createRadialGradient(cx + dx, baseBottom - 9, 0.4, cx + dx, baseBottom - 9, 6.5);
        tg.addColorStop(0, "rgba(255, 238, 174, 0.96)");
        tg.addColorStop(0.48, "rgba(255, 168, 68, 0.40)");
        tg.addColorStop(1, "rgba(255, 168, 68, 0)");
        ctx.fillStyle = tg;
        ctx.beginPath();
        ctx.arc(cx + dx, baseBottom - 9, 6.5, 0, Math.PI * 2);
        ctx.fill();
      });

      // 5. THÁP TRẮNG ECTHELION & BẠCH THỤ GONDOR PHÁT SÁNG TRÊN ĐỈNH TẦNG 7
      const towerBaseY = topCitadelY - 4;
      const towerTopY = Math.max(16, topCitadelY - 68);
      const twG = ctx.createLinearGradient(cx - 12, towerTopY, cx + 12, towerBaseY);
      twG.addColorStop(0, "#FFFFFF");
      twG.addColorStop(0.45, "#EBF3FC");
      twG.addColorStop(1, "#7F99B6");
      ctx.fillStyle = twG;
      ctx.beginPath();
      ctx.moveTo(cx - 11.5, towerBaseY);
      ctx.lineTo(cx - 9.0, towerTopY + 26);
      ctx.lineTo(cx - 6.8, towerTopY + 15);
      ctx.lineTo(cx, towerTopY);
      ctx.lineTo(cx + 6.8, towerTopY + 15);
      ctx.lineTo(cx + 9.0, towerTopY + 26);
      ctx.lineTo(cx + 11.5, towerBaseY);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(56, 82, 112, 0.50)";
      ctx.lineWidth = 0.9;
      ctx.stroke();

      // 2 tháp phụ nhỏ hai bên Tháp Ecthelion
      [-15, 15].forEach((ox) => {
        ctx.fillStyle = ox < 0 ? "#F4F8FD" : "#96AEC8";
        ctx.fillRect(cx + ox - 3.2, towerBaseY - 22, 6.4, 22);
        ctx.beginPath();
        ctx.moveTo(cx + ox - 3.8, towerBaseY - 22);
        ctx.lineTo(cx + ox, towerBaseY - 31);
        ctx.lineTo(cx + ox + 3.8, towerBaseY - 22);
        ctx.closePath();
        ctx.fill();
      });

      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(cx, towerTopY);
      ctx.lineTo(cx, towerTopY - 10);
      ctx.stroke();

      // Hào quang + tán Bạch Thụ Gondor trên sân thượng
      const treeHalo = ctx.createRadialGradient(cx, towerBaseY + 1, 2, cx, towerBaseY + 1, 38);
      treeHalo.addColorStop(0, "rgba(255, 255, 255, 0.94)");
      treeHalo.addColorStop(0.42, "rgba(202, 230, 255, 0.44)");
      treeHalo.addColorStop(1, "rgba(202, 230, 255, 0)");
      ctx.fillStyle = treeHalo;
      ctx.beginPath();
      ctx.arc(cx, towerBaseY + 1, 38, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(cx, towerBaseY + 5); ctx.lineTo(cx, towerBaseY - 7);
      ctx.moveTo(cx, towerBaseY - 1); ctx.quadraticCurveTo(cx - 5.5, towerBaseY - 3, cx - 8.5, towerBaseY - 7.5);
      ctx.moveTo(cx, towerBaseY - 1); ctx.quadraticCurveTo(cx + 5.5, towerBaseY - 3, cx + 8.5, towerBaseY - 7.5);
      ctx.moveTo(cx, towerBaseY - 4); ctx.quadraticCurveTo(cx - 3.5, towerBaseY - 7, cx - 5.5, towerBaseY - 10.5);
      ctx.moveTo(cx, towerBaseY - 4); ctx.quadraticCurveTo(cx + 3.5, towerBaseY - 7, cx + 5.5, towerBaseY - 10.5);
      ctx.stroke();

      // Đại bàng phương Bắc lượn quanh Bạch Sơn & Tháp Ecthelion
      drawSoaringBird(cx - citadelW * 0.34, fy * 0.24, 0.56, -0.14, "#2B4462", 0.72);
      drawSoaringBird(cx - citadelW * 0.25, fy * 0.18, 0.38, -0.06, "#365476", 0.62);
      drawSoaringBird(cx + citadelW * 0.29, fy * 0.22, 0.48, 0.12, "#2B4462", 0.68);
      drawSoaringBird(cx + citadelW * 0.40, fy * 0.28, 0.34, 0.08, "#406084", 0.55);

      // Sương sớm dịu ở chân thành (elip mềm)
      ctx.save();
      ctx.translate(cx, fy * 0.96);
      ctx.scale(1.0, 0.18);
      const baseMist = ctx.createRadialGradient(0, 0, 12, 0, 0, w * 0.55);
      baseMist.addColorStop(0, "rgba(244, 248, 254, 0.46)");
      baseMist.addColorStop(0.65, "rgba(226, 238, 252, 0.16)");
      baseMist.addColorStop(1, "rgba(226, 238, 252, 0)");
      ctx.fillStyle = baseMist;
      ctx.beginPath();
      ctx.arc(0, 0, w * 0.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 6. SÀN CẨM THẠCH SÂN THƯỢNG GONDOR + HUY HIỆU 7 SAO KHẢM BẠC (KHÔNG LƯỚI Ô VUÔNG)
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, fy, w, fh);
      ctx.clip();
      const flG = ctx.createLinearGradient(0, fy, 0, h);
      flG.addColorStop(0, "#24354A");
      flG.addColorStop(0.46, "#374D68");
      flG.addColorStop(1, "#192636");
      ctx.fillStyle = flG;
      ctx.fillRect(0, fy, w, fh);

      const marbleSheen = ctx.createLinearGradient(0, fy, w, h);
      marbleSheen.addColorStop(0, "rgba(255, 252, 240, 0.06)");
      marbleSheen.addColorStop(0.35, "rgba(224, 240, 255, 0.12)");
      marbleSheen.addColorStop(0.68, "rgba(180, 212, 244, 0.04)");
      marbleSheen.addColorStop(1, "rgba(255, 255, 255, 0.02)");
      ctx.fillStyle = marbleSheen;
      ctx.fillRect(0, fy, w, fh);

      ctx.strokeStyle = "rgba(220, 238, 255, 0.14)";
      ctx.lineWidth = 0.85;
      [
        [cx - w * 0.34, fy + fh * 0.28, cx - w * 0.14, fy + fh * 0.44, cx + w * 0.06, fy + fh * 0.32],
        [cx - w * 0.08, fy + fh * 0.66, cx + w * 0.16, fy + fh * 0.54, cx + w * 0.36, fy + fh * 0.72],
      ].forEach(([x0, y0, x1, y1, x2, y2]) => {
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.quadraticCurveTo(x1, y1, x2, y2);
        ctx.stroke();
      });

      const medRx = Math.min(w * 0.28, 128);
      const medRy = fh * 0.34;
      const medY = fy + fh * 0.50;
      ctx.strokeStyle = "rgba(226, 240, 255, 0.42)";
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.ellipse(cx, medY, medRx, medRy, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "rgba(226, 240, 255, 0.20)";
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.ellipse(cx, medY, medRx * 0.78, medRy * 0.78, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "rgba(244, 250, 255, 0.78)";
      for (let k = -3; k <= 3; k++) {
        const ang = -Math.PI * 0.5 + k * 0.34;
        const sx = cx + Math.cos(ang) * (medRx * 0.89);
        const sy = medY + Math.sin(ang) * (medRy * 0.89);
        ctx.beginPath();
        ctx.arc(sx, sy, k === 0 ? 1.85 : 1.3, 0, Math.PI * 2);
        ctx.fill();
      }

      const pHalo = ctx.createRadialGradient(cx, fy + fh * 0.45, 6, cx, fy + fh * 0.45, Math.min(w * 0.46, 230));
      pHalo.addColorStop(0, "rgba(255, 251, 240, 0.52)");
      pHalo.addColorStop(0.52, "rgba(164, 204, 244, 0.22)");
      pHalo.addColorStop(1, "rgba(164, 204, 244, 0)");
      ctx.fillStyle = pHalo;
      ctx.fillRect(0, fy, w, fh);
      ctx.restore();

      const rimMT = ctx.createLinearGradient(0, 0, w, 0);
      rimMT.addColorStop(0, "rgba(164, 204, 244, 0.14)");
      rimMT.addColorStop(0.5, "rgba(255, 252, 242, 0.68)");
      rimMT.addColorStop(1, "rgba(164, 204, 244, 0.14)");
      ctx.fillStyle = rimMT;
      ctx.fillRect(0, fy, w, 1.35);
      return _storeCabinetBgCache(cacheKey, c);
    }

    // -------------------------------------------------------------------------
    // SCENE B: RIVENDELL (midnight) — THUNG LŨNG IMLADRIS DƯỚI TRĂNG SAO ·
    // THÁC BRUINEN NHIỀU TẦNG HỮU CƠ (BỎ SẠCH 4 CỘT THẲNG!) · CỤM ĐIỆN VÒM TIÊN ĐÈN ẤM ·
    // RỪNG THU VÀNG ĐỒNG & CẦU ĐÁ VÒM SOI BÓNG HỒ TRĂNG (v136)
    // -------------------------------------------------------------------------
    if (isMid) {
      // 1. Bầu trời đêm sâu thẳm Imladris + Dải Ngân Hà + Cực quang lam-tím siêu dịu
      const skyG = ctx.createLinearGradient(0, 0, 0, fy);
      skyG.addColorStop(0, "#020612");
      skyG.addColorStop(0.30, "#07142C");
      skyG.addColorStop(0.64, "#132B54");
      skyG.addColorStop(1, "#275084");
      ctx.fillStyle = skyG;
      ctx.fillRect(0, 0, w, fy);

      ctx.save();
      ctx.translate(cx, fy * 0.26);
      ctx.rotate(-0.20);
      const mwG = ctx.createRadialGradient(0, 0, 6, 0, 0, w * 0.48);
      mwG.addColorStop(0, "rgba(168, 218, 255, 0.16)");
      mwG.addColorStop(0.45, "rgba(136, 178, 246, 0.08)");
      mwG.addColorStop(1, "rgba(112, 174, 240, 0)");
      ctx.fillStyle = mwG;
      ctx.scale(1.6, 0.40);
      ctx.beginPath();
      ctx.arc(0, 0, w * 0.38, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Bầu trời sao Imladris nhiều cỡ (có vài ngôi sao 4 cánh lấp lánh)
      let seed = 0x52495645;
      for (let i = 0; i < 110; i++) {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        const sx = ((seed % 1000) / 1000) * w;
        seed = (seed * 1664525 + 1013904223) >>> 0;
        const sy = 8 + ((seed % 1000) / 1000) * (fy * 0.56);
        const sr = i % 13 === 0 ? 1.65 : i % 4 === 0 ? 0.98 : 0.55;
        ctx.fillStyle = i % 9 === 0 ? "rgba(255, 246, 214, 0.92)" : i % 5 === 0 ? "rgba(232, 248, 255, 0.88)" : "rgba(176, 214, 255, 0.54)";
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
        if (i % 23 === 0) {
          ctx.strokeStyle = "rgba(230, 246, 255, 0.65)";
          ctx.lineWidth = 0.65;
          ctx.beginPath();
          ctx.moveTo(sx - 4.2, sy); ctx.lineTo(sx + 4.2, sy);
          ctx.moveTo(sx, sy - 4.2); ctx.lineTo(sx, sy + 4.2);
          ctx.stroke();
        }
      }

      // Trăng lưỡi liềm bạc tỏa hào quang đa lớp + luồng ánh trăng xiên xuống hẻm thung lũng
      const moonX = cx + Math.min(w * 0.20, 128);
      const moonY = fy * 0.18;
      const mGlow = ctx.createRadialGradient(moonX, moonY, 3, moonX, moonY, 68);
      mGlow.addColorStop(0, "rgba(238, 249, 255, 0.62)");
      mGlow.addColorStop(0.36, "rgba(148, 210, 255, 0.22)");
      mGlow.addColorStop(1, "rgba(148, 210, 255, 0)");
      ctx.fillStyle = mGlow;
      ctx.beginPath();
      ctx.arc(moonX, moonY, 68, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.globalCompositeOperation = "screen";
      [0, 1].forEach((bIdx) => {
        const bx = cx + (bIdx === 0 ? -w * 0.05 : w * 0.08);
        const bw = (bIdx === 0 ? 46 : 32) * (isWide ? 1.45 : 1);
        const mRay = ctx.createLinearGradient(moonX, moonY, bx, fy);
        mRay.addColorStop(0, "rgba(206, 236, 255, 0.14)");
        mRay.addColorStop(0.6, "rgba(146, 206, 255, 0.06)");
        mRay.addColorStop(1, "rgba(146, 206, 255, 0)");
        ctx.fillStyle = mRay;
        ctx.beginPath();
        ctx.moveTo(moonX - 10, moonY);
        ctx.lineTo(moonX + 10, moonY);
        ctx.lineTo(bx + bw, fy);
        ctx.lineTo(bx - bw, fy);
        ctx.closePath();
        ctx.fill();
      });
      ctx.restore();

      ctx.save();
      ctx.translate(moonX, moonY);
      ctx.rotate(-0.36);
      ctx.fillStyle = "#F6FBFF";
      ctx.beginPath();
      ctx.arc(0, 0, 13.0, 0.56, Math.PI * 2 - 0.56, false);
      ctx.quadraticCurveTo(-1.8, 0, Math.cos(0.56) * 13.0, Math.sin(0.56) * 13.0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // 2. Dãy núi Hẻm Sương Mù (Misty Mountains) 3 tầng hữu cơ ở hậu cảnh giữa
      ctx.fillStyle = "rgba(26, 56, 98, 0.62)";
      ctx.beginPath();
      ctx.moveTo(0, fy);
      [
        [0, 0.44], [0.12, 0.34], [0.24, 0.46], [0.35, 0.36], [0.45, 0.52],
        [0.54, 0.48], [0.64, 0.34], [0.76, 0.44], [0.88, 0.32], [1.0, 0.42],
      ].forEach(([px, py]) => ctx.lineTo(w * px, fy * py));
      ctx.lineTo(w, fy);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "rgba(16, 36, 68, 0.78)";
      ctx.beginPath();
      ctx.moveTo(w * 0.16, fy);
      ctx.lineTo(w * 0.31, fy * 0.49);
      ctx.lineTo(w * 0.43, fy * 0.62);
      ctx.lineTo(cx, fy * 0.68);
      ctx.lineTo(w * 0.59, fy * 0.58);
      ctx.lineTo(w * 0.71, fy * 0.46);
      ctx.lineTo(w * 0.84, fy);
      ctx.closePath();
      ctx.fill();

      // Quầng sương trăng xanh lam ở lòng thung lũng giữa (tôn vật phẩm 3D)
      const rivGlow = ctx.createRadialGradient(cx, fy * 0.60, 10, cx, fy * 0.62, Math.min(w * 0.46, 240));
      rivGlow.addColorStop(0, "rgba(182, 226, 255, 0.30)");
      rivGlow.addColorStop(0.55, "rgba(128, 192, 248, 0.12)");
      rivGlow.addColorStop(1, "rgba(128, 192, 248, 0)");
      ctx.fillStyle = rivGlow;
      ctx.fillRect(0, 0, w, fy);

      // 3. VÁCH ĐÁ HẺM NÚI RIVENDELL 2 BÊN (ĐA TẦNG GỒ GHỀ TỰ NHIÊN + RỪNG THÔNG + CÂY THU VÀNG ĐỒNG)
      const drawOrganicCliff = (isLeft) => {
        const cliffG = ctx.createLinearGradient(0, fy * 0.18, 0, fy);
        cliffG.addColorStop(0, "#102344");
        cliffG.addColorStop(0.55, "#0B1933");
        cliffG.addColorStop(1, "#061022");
        ctx.fillStyle = cliffG;
        const pts = isLeft
          ? [[0, 0.18], [0.08, 0.21], [0.16, 0.28], [0.22, 0.32], [0.26, 0.44], [0.33, 0.52], [0.36, 0.66], [0.42, 0.78], [0.44, 1.0], [0, 1.0]]
          : [[1.0, 0.16], [0.92, 0.20], [0.84, 0.27], [0.78, 0.31], [0.74, 0.43], [0.67, 0.51], [0.64, 0.65], [0.58, 0.77], [0.56, 1.0], [1.0, 1.0]];
        ctx.beginPath();
        pts.forEach(([px, py], i) => {
          if (i === 0) ctx.moveTo(w * px, fy * py);
          else ctx.lineTo(w * px, fy * py);
        });
        ctx.closePath();
        ctx.fill();

        // Gờ đá bậc thang bắt ánh trăng bạc bên trong hẻm
        ctx.strokeStyle = "rgba(176, 220, 255, 0.32)";
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        pts.slice(0, 8).forEach(([px, py], i) => {
          if (i === 0) ctx.moveTo(w * px, fy * py);
          else ctx.lineTo(w * px, fy * py);
        });
        ctx.stroke();

        // Lớp vách đá tiền cảnh đậm hơn tạo độ sâu tầng
        ctx.fillStyle = "#071226";
        ctx.beginPath();
        if (isLeft) {
          ctx.moveTo(0, fy * 0.52);
          ctx.quadraticCurveTo(w * 0.12, fy * 0.58, w * 0.21, fy * 0.74);
          ctx.quadraticCurveTo(w * 0.28, fy * 0.84, w * 0.31, fy);
          ctx.lineTo(0, fy);
        } else {
          ctx.moveTo(w, fy * 0.50);
          ctx.quadraticCurveTo(w * 0.88, fy * 0.57, w * 0.79, fy * 0.73);
          ctx.quadraticCurveTo(w * 0.72, fy * 0.83, w * 0.69, fy);
          ctx.lineTo(w, fy);
        }
        ctx.closePath();
        ctx.fill();
      };
      drawOrganicCliff(true);
      drawOrganicCliff(false);

      // Helper: Thác Bruinen đổ tầng hữu cơ (uốn lượn theo bậc đá, xòe bọt sương mềm — TUYỆT ĐỐI KHÔNG VẼ CỘT THẲNG!)
      const drawTieredCascade = (tiers) => {
        ctx.save();
        tiers.forEach(({ x0, y0, x1, y1, wTop, wBot }) => {
          const midX = (x0 + x1) * 0.5 + (x1 >= x0 ? 3 : -3);
          const midY = (y0 + y1) * 0.5;
          // Quầng nước mờ rộng bên ngoài
          const wg = ctx.createLinearGradient(x0, y0, x1, y1);
          wg.addColorStop(0, "rgba(186, 228, 255, 0.18)");
          wg.addColorStop(0.25, "rgba(186, 228, 255, 0.42)");
          wg.addColorStop(0.75, "rgba(146, 206, 255, 0.36)");
          wg.addColorStop(1, "rgba(224, 246, 255, 0.56)");
          ctx.fillStyle = wg;
          ctx.beginPath();
          ctx.moveTo(x0 - wTop * 0.5, y0);
          ctx.quadraticCurveTo(midX - wBot * 0.42, midY, x1 - wBot * 0.5, y1);
          ctx.lineTo(x1 + wBot * 0.5, y1);
          ctx.quadraticCurveTo(midX + wBot * 0.42, midY, x0 + wTop * 0.5, y0);
          ctx.closePath();
          ctx.fill();

          // Các dải tia nước uốn cong mảnh sáng bạc bên trong dòng thác
          ctx.strokeStyle = "rgba(240, 251, 255, 0.52)";
          ctx.lineWidth = 0.9;
          [-0.24, 0.0, 0.24].forEach((f) => {
            ctx.beginPath();
            ctx.moveTo(x0 + wTop * f, y0 + 2);
            ctx.quadraticCurveTo(midX + wBot * f * 0.9, midY, x1 + wBot * f, y1 - 2);
            ctx.stroke();
          });

          // Bọt sương tung mềm tại bậc đá tiếp nước
          const splashR = Math.max(12, wBot * 1.45);
          ctx.save();
          ctx.translate(x1, y1);
          ctx.scale(1.35, 0.55);
          const spG = ctx.createRadialGradient(0, 0, 1, 0, 0, splashR);
          spG.addColorStop(0, "rgba(232, 248, 255, 0.58)");
          spG.addColorStop(0.55, "rgba(168, 218, 255, 0.20)");
          spG.addColorStop(1, "rgba(168, 218, 255, 0)");
          ctx.fillStyle = spG;
          ctx.beginPath();
          ctx.arc(0, 0, splashR, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        });
        ctx.restore();
      };

      // Thác Bruinen đổ tầng lệch bậc từ hẻm trái và hẻm phải (mềm mại, tự nhiên như tranh!)
      drawTieredCascade([
        { x0: w * 0.24, y0: fy * 0.45, x1: w * 0.28, y1: fy * 0.66, wTop: 4.5, wBot: 9.5 },
        { x0: w * 0.30, y0: fy * 0.67, x1: w * 0.35, y1: fy - 1, wTop: 7.5, wBot: 16.5 },
      ]);
      drawTieredCascade([
        { x0: w * 0.76, y0: fy * 0.44, x1: w * 0.72, y1: fy * 0.65, wTop: 5.0, wBot: 10.5 },
        { x0: w * 0.70, y0: fy * 0.66, x1: w * 0.65, y1: fy - 1, wTop: 8.0, wBot: 17.5 },
      ]);
      // Dòng suối phụ đổ nhẹ ở hẻm xa góc trái
      drawTieredCascade([
        { x0: w * 0.13, y0: fy * 0.54, x1: w * 0.16, y1: fy * 0.78, wTop: 3.2, wBot: 7.5 },
      ]);

      // Helper: Tán cây mùa thu vàng đồng (Mallorn / Beech) & rừng thông tối ôm vách đá
      const drawAutumnGrove = (gx, gy, rad, warmA = 0.46) => {
        const fg = ctx.createRadialGradient(gx, gy - rad * 0.2, 2, gx, gy, rad * 1.25);
        fg.addColorStop(0, `rgba(232, 166, 74, ${warmA})`);
        fg.addColorStop(0.55, `rgba(148, 82, 36, ${(warmA * 0.62).toFixed(2)})`);
        fg.addColorStop(1, "rgba(18, 28, 52, 0)");
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.ellipse(gx, gy, rad * 1.35, rad * 0.78, 0, 0, Math.PI * 2);
        ctx.fill();
      };
      drawAutumnGrove(w * 0.08, fy * 0.56, 26, 0.44);
      drawAutumnGrove(w * 0.21, fy * 0.66, 24, 0.40);
      drawAutumnGrove(w * 0.33, fy * 0.82, 22, 0.36);
      drawAutumnGrove(w * 0.92, fy * 0.54, 26, 0.44);
      drawAutumnGrove(w * 0.79, fy * 0.65, 24, 0.40);
      drawAutumnGrove(w * 0.67, fy * 0.81, 22, 0.36);

      // Rừng thông nhỏ rải trên đỉnh vách đá hai bên
      const drawNightPine = (px, py, sc) => {
        ctx.save(); ctx.translate(px, py); ctx.scale(sc, sc);
        ctx.fillStyle = "#081428";
        for (let k = 0; k < 3; k++) {
          const yB = -k * 6.5;
          const hw = 7.5 - k * 1.6;
          ctx.beginPath();
          ctx.moveTo(0, yB - 10);
          ctx.lineTo(hw, yB);
          ctx.lineTo(-hw, yB);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      };
      [
        [w * 0.04, fy * 0.20, 1.0], [w * 0.11, fy * 0.25, 0.85], [w * 0.19, fy * 0.32, 0.78],
        [w * 0.81, fy * 0.30, 0.78], [w * 0.89, fy * 0.24, 0.88], [w * 0.96, fy * 0.19, 1.05],
      ].forEach(([px, py, sc]) => drawNightPine(px, py, sc));

      // 4. CỤM ĐIỆN VÒM TIÊN TỘC (LAST HOMELY HOUSE) — HÀNH LANG VÒM, THÁP CHÓP CONG & ĐÈN HỔ PHÁCH ẤM
      const drawElvenSanctuary = (px, py, sc, tall = false) => {
        ctx.save();
        ctx.translate(px, py);
        ctx.scale(sc, sc);

        // Quầng ánh đèn vàng mật hắt ấm lên vách đá & tán thu xung quanh
        const ambG = ctx.createRadialGradient(0, 10, 4, 0, 10, 48);
        ambG.addColorStop(0, "rgba(255, 206, 114, 0.44)");
        ambG.addColorStop(0.55, "rgba(255, 174, 72, 0.14)");
        ambG.addColorStop(1, "rgba(255, 174, 72, 0)");
        ctx.fillStyle = ambG;
        ctx.beginPath();
        ctx.arc(0, 10, 48, 0, Math.PI * 2);
        ctx.fill();

        // Hành lang cánh trái/phải nối vào vách núi + mái vòm cong phụ
        ctx.fillStyle = "#0E2040";
        ctx.fillRect(-38, 8, 76, 18);
        ctx.strokeStyle = "rgba(180, 220, 255, 0.42)";
        ctx.lineWidth = 0.85;
        ctx.strokeRect(-38, 8, 76, 18);

        // Mái chóp cong Tiên tộc chính
        const spireH = tall ? -40 : -30;
        const roofG = ctx.createLinearGradient(0, spireH, 0, 2);
        roofG.addColorStop(0, "#244A7E");
        roofG.addColorStop(1, "#12284C");
        ctx.fillStyle = roofG;
        ctx.strokeStyle = "rgba(204, 234, 255, 0.78)";
        ctx.lineWidth = 1.05;
        ctx.beginPath();
        ctx.moveTo(-30, 1);
        ctx.quadraticCurveTo(-9, -10, 0, spireH);
        ctx.quadraticCurveTo(9, -10, 30, 1);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // 2 chóp nhỏ đối xứng hai cánh
        [-28, 28].forEach((sx) => {
          ctx.fillStyle = "#16305A";
          ctx.beginPath();
          ctx.moveTo(sx - 11, 8);
          ctx.quadraticCurveTo(sx, -10, sx + 11, 8);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        });

        // Kim đỉnh mái
        ctx.beginPath();
        ctx.moveTo(0, spireH);
        ctx.lineTo(0, spireH - 8);
        ctx.stroke();

        // Thân điện chính + lan can đá + vòm trụ đỡ cắm sâu vào vách núi
        ctx.fillStyle = "#0B1934";
        ctx.fillRect(-23, 1, 46, 26);
        ctx.fillStyle = "#14294D";
        ctx.fillRect(-40, 26, 80, 4.2);
        ctx.fillStyle = "#08142A";
        [-34, -18, 0, 18, 34].forEach((cx0) => {
          ctx.fillRect(cx0 - 2.4, 30, 4.8, 32);
        });
        ctx.strokeStyle = "rgba(164, 208, 248, 0.30)";
        ctx.lineWidth = 0.85;
        [-26, -9, 9, 26].forEach((ax0) => {
          ctx.beginPath();
          ctx.arc(ax0, 38, 6.8, Math.PI, 0, false);
          ctx.stroke();
        });

        // 5 ô cửa sổ vòm nhọn phát ánh sáng vàng ấm rực rỡ
        [-28, -12, 0, 12, 28].forEach((wx, idx) => {
          const wy = (idx === 0 || idx === 4) ? 16 : 13;
          const wg = ctx.createRadialGradient(wx, wy, 1, wx, wy, 10.5);
          wg.addColorStop(0, "rgba(255, 242, 182, 0.98)");
          wg.addColorStop(0.48, "rgba(255, 192, 88, 0.44)");
          wg.addColorStop(1, "rgba(255, 192, 88, 0)");
          ctx.fillStyle = wg;
          ctx.beginPath();
          ctx.arc(wx, wy, 10.5, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = "#FFECAE";
          ctx.beginPath();
          ctx.moveTo(wx - 3.2, wy + 9);
          ctx.lineTo(wx - 3.2, wy - 1);
          ctx.quadraticCurveTo(wx, wy - 6.8, wx + 3.2, wy - 1);
          ctx.lineTo(wx + 3.2, wy + 9);
          ctx.closePath();
          ctx.fill();
        });

        ctx.restore();
      };

      const scR = Math.min(w / 420, fy / 290, 1.18);
      drawElvenSanctuary(w * 0.14, fy * 0.46, 0.82 * scR, true);
      drawElvenSanctuary(w * 0.24, fy * 0.66, 0.98 * scR, false);
      drawElvenSanctuary(w * 0.86, fy * 0.44, 0.84 * scR, true);
      drawElvenSanctuary(w * 0.76, fy * 0.65, 0.96 * scR, false);

      // 5. CÂY CẦU ĐÁ VÒM TIÊN TỘC BẮC QUA HẺM SUỐI CHÍNH GIỮA + 4 ĐÈN LỒNG ẤM
      const bridgeSpan = Math.min(w * 0.34, 178);
      const bridgeTop = fy - 42;
      ctx.fillStyle = "#102344";
      ctx.strokeStyle = "rgba(192, 228, 255, 0.68)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cx - bridgeSpan, fy);
      ctx.quadraticCurveTo(cx, bridgeTop + 6, cx + bridgeSpan, fy);
      ctx.lineTo(cx + bridgeSpan, fy - 11);
      ctx.quadraticCurveTo(cx, bridgeTop - 8, cx - bridgeSpan, fy - 11);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Trụ lan can mảnh + 4 đèn lồng Tiên tộc ánh vàng hổ phách dọc thân cầu
      [-0.68, -0.26, 0.26, 0.68].forEach((f) => {
        const lx = cx + bridgeSpan * f;
        const tCurve = (f + 1) * 0.5;
        const archY = (1 - tCurve) * (1 - tCurve) * (fy - 11) + 2 * (1 - tCurve) * tCurve * (bridgeTop - 8) + tCurve * tCurve * (fy - 11);
        const ly = archY - 5;
        ctx.strokeStyle = "rgba(186, 224, 255, 0.55)";
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(lx, archY);
        ctx.lineTo(lx, ly);
        ctx.stroke();
        const lg = ctx.createRadialGradient(lx, ly, 0.8, lx, ly, 12);
        lg.addColorStop(0, "rgba(255, 242, 180, 0.96)");
        lg.addColorStop(0.48, "rgba(255, 192, 88, 0.40)");
        lg.addColorStop(1, "rgba(255, 192, 88, 0)");
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(lx, ly, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#FFF6D2";
        ctx.beginPath();
        ctx.arc(lx, ly, 1.7, 0, Math.PI * 2);
        ctx.fill();
      });

      drawSoaringBird(cx - w * 0.08, fy * 0.29, 0.42, -0.10, "#9CC8F4", 0.56);
      drawSoaringBird(cx + w * 0.05, fy * 0.25, 0.32, 0.08, "#B4D8FA", 0.48);

      // 6. SÀN HỒ TRĂNG BRUINEN PHẢN CHIẾU ÁNH TRĂNG BẠC & ÁNH ĐÈN VÀNG TỪ 2 BÊN ĐIỆN TIÊN
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, fy, w, fh);
      ctx.clip();
      const flG = ctx.createLinearGradient(0, fy, 0, h);
      flG.addColorStop(0, "#071429");
      flG.addColorStop(0.48, "#122B52");
      flG.addColorStop(1, "#040B18");
      ctx.fillStyle = flG;
      ctx.fillRect(0, fy, w, fh);

      // Phản chiếu ánh trăng chính giữa mặt hồ
      const refG = ctx.createRadialGradient(cx, fy + fh * 0.42, 6, cx, fy + fh * 0.42, Math.min(w * 0.44, 235));
      refG.addColorStop(0, "rgba(226, 246, 255, 0.56)");
      refG.addColorStop(0.48, "rgba(134, 198, 255, 0.22)");
      refG.addColorStop(1, "rgba(134, 198, 255, 0)");
      ctx.fillStyle = refG;
      ctx.fillRect(0, fy, w, fh);

      // Vệt phản chiếu đèn vàng ấm từ điện Tiên & đèn cầu xuống nước
      [w * 0.16, w * 0.26, w * 0.74, w * 0.84].forEach((rx) => {
        const wg = ctx.createRadialGradient(rx, fy + fh * 0.36, 2, rx, fy + fh * 0.48, 48);
        wg.addColorStop(0, "rgba(255, 214, 126, 0.38)");
        wg.addColorStop(0.55, "rgba(255, 184, 82, 0.14)");
        wg.addColorStop(1, "rgba(255, 184, 82, 0)");
        ctx.fillStyle = wg;
        ctx.fillRect(rx - 50, fy, 100, fh);
      });

      // Gợn sóng trăng bạc uốn lượn tự nhiên trên mặt hồ Bruinen
      for (let i = 0; i < 9; i++) {
        const ry = fy + 5 + i * (fh / 9.2);
        const rw = (22 + i * 14) * (isWide ? 1.35 : 1);
        const shift = i % 2 === 0 ? -8 : 8;
        ctx.strokeStyle = i % 3 === 0 ? "rgba(255, 236, 178, 0.30)" : "rgba(224, 244, 255, 0.40)";
        ctx.lineWidth = 0.95;
        ctx.beginPath();
        ctx.moveTo(cx - rw * 0.5 + shift, ry);
        ctx.quadraticCurveTo(cx + shift, ry + (i % 2 === 0 ? -1.4 : 1.4), cx + rw * 0.5 + shift, ry);
        ctx.stroke();
      }
      ctx.restore();

      const rimRV = ctx.createLinearGradient(0, 0, w, 0);
      rimRV.addColorStop(0, "rgba(120, 182, 245, 0.18)");
      rimRV.addColorStop(0.5, "rgba(216, 242, 255, 0.62)");
      rimRV.addColorStop(1, "rgba(120, 182, 245, 0.18)");
      ctx.fillStyle = rimRV;
      ctx.fillRect(0, fy, w, 1.3);
      return _storeCabinetBgCache(cacheKey, c);
    }

    // -------------------------------------------------------------------------
    // SCENE C: MORDOR (dark) — BÃO TRO ĐỎ RỰC · RẶNG EPHEL DÚATH RĂNG CƯA LIỀN MẠCH ·
    // MOUNT DOOM PHUN DUNG NHAM UỐN LƯỢN · ĐỒNG BẰNG SÔNG DUNG NHAM GORGOROTH ·
    // CỔNG ĐEN MORANNON · THÁP BARAD-DÛR GOTHIC & CON MẮT SAURON (v136)
    // -------------------------------------------------------------------------
    if (isDark) {
      // 1. Bầu trời bão tro & ánh dung nham rực lửa 5 mốc
      const skyG = ctx.createLinearGradient(0, 0, 0, fy);
      skyG.addColorStop(0, "#050203");
      skyG.addColorStop(0.24, "#1C0706");
      skyG.addColorStop(0.54, "#54160A");
      skyG.addColorStop(0.80, "#9E2E0E");
      skyG.addColorStop(1, "#DA5016");
      ctx.fillStyle = skyG;
      ctx.fillRect(0, 0, w, fy);

      // Các tầng mây bão tro cuồn cuộn trên cao có viền bụng hắt ánh lửa đỏ cam từ dưới lên!
      const drawAshCloud = (acx, acy, arx, ary, darkA, rimA) => {
        ctx.save();
        // Bụng mây hắt ánh lửa đỏ cam
        if (rimA > 0) {
          const rimG = ctx.createRadialGradient(acx, acy + ary * 0.45, 4, acx, acy + ary * 0.45, arx * 0.95);
          rimG.addColorStop(0, `rgba(255, 118, 34, ${rimA})`);
          rimG.addColorStop(0.6, `rgba(196, 46, 14, ${(rimA * 0.4).toFixed(2)})`);
          rimG.addColorStop(1, "rgba(196, 46, 14, 0)");
          ctx.fillStyle = rimG;
          ctx.beginPath();
          ctx.ellipse(acx, acy + ary * 0.42, arx * 1.05, ary * 0.72, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        // Thân mây tro đen dày
        const cg = ctx.createRadialGradient(acx, acy, 6, acx, acy, arx);
        cg.addColorStop(0, `rgba(12, 4, 4, ${darkA})`);
        cg.addColorStop(0.68, `rgba(34, 10, 7, ${(darkA * 0.62).toFixed(2)})`);
        cg.addColorStop(1, "rgba(12, 4, 4, 0)");
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.ellipse(acx, acy, arx, ary, -0.05, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };
      drawAshCloud(w * 0.16, fy * 0.14, w * 0.24, 34, 0.78, 0.28);
      drawAshCloud(w * 0.44, fy * 0.10, w * 0.30, 38, 0.82, 0.34);
      drawAshCloud(w * 0.76, fy * 0.14, w * 0.28, 34, 0.78, 0.26);
      drawAshCloud(cx, fy * 0.28, w * 0.22, 24, 0.46, 0.24);

      // 2. Dãy núi răng cưa Ephel Dúath 2 lớp nối kín từ trái sang phải (hết cảm giác trống ở giữa!)
      ctx.fillStyle = "rgba(38, 11, 8, 0.78)";
      ctx.beginPath();
      ctx.moveTo(0, fy);
      [
        [0, 0.66], [0.07, 0.56], [0.15, 0.64], [0.24, 0.52], [0.35, 0.64], [0.43, 0.54],
        [0.50, 0.62], [0.57, 0.51], [0.66, 0.63], [0.76, 0.54], [0.87, 0.62], [0.94, 0.52], [1.0, 0.64],
      ].forEach(([px, py]) => ctx.lineTo(w * px, fy * py));
      ctx.lineTo(w, fy);
      ctx.closePath();
      ctx.fill();

      // Lớp núi trung cảnh đen sẫm hơn có viền hắt sáng đỏ cam phía đỉnh
      const midCragPts = [
        [0, 0.76], [0.10, 0.66], [0.20, 0.74], [0.34, 0.78], [0.42, 0.67], [0.49, 0.74],
        [0.56, 0.65], [0.64, 0.76], [0.78, 0.70], [0.89, 0.66], [1.0, 0.76],
      ];
      ctx.fillStyle = "#180807";
      ctx.beginPath();
      ctx.moveTo(0, fy);
      midCragPts.forEach(([px, py]) => ctx.lineTo(w * px, fy * py));
      ctx.lineTo(w, fy);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 116, 36, 0.34)";
      ctx.lineWidth = 0.95;
      ctx.beginPath();
      midCragPts.forEach(([px, py], idx) => {
        if (idx === 0) ctx.moveTo(w * px, fy * py);
        else ctx.lineTo(w * px, fy * py);
      });
      ctx.stroke();

      // Pháo đài Cổng Đen (Morannon) & cầu đá vòm Hắc Ám ở trung cảnh giữa (lấp đầy chiều sâu trung tâm!)
      const mgX = cx + w * 0.01;
      const mgBaseY = fy * 0.84;
      ctx.fillStyle = "#120605";
      ctx.strokeStyle = "rgba(255, 118, 38, 0.38)";
      ctx.lineWidth = 0.9;
      // Hai tháp răng cưa Morannon
      [mgX - 38, mgX + 38].forEach((tx) => {
        ctx.beginPath();
        ctx.moveTo(tx - 11, fy);
        ctx.lineTo(tx - 7, mgBaseY - 26);
        ctx.lineTo(tx - 10, mgBaseY - 34);
        ctx.lineTo(tx - 2, mgBaseY - 24);
        ctx.lineTo(tx + 2, mgBaseY - 24);
        ctx.lineTo(tx + 10, mgBaseY - 34);
        ctx.lineTo(tx + 7, mgBaseY - 26);
        ctx.lineTo(tx + 11, fy);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      });
      // Tường Cổng Đen & vòm cầu đá nối hai tháp
      ctx.beginPath();
      ctx.moveTo(mgX - 36, fy);
      ctx.lineTo(mgX - 36, mgBaseY - 12);
      ctx.lineTo(mgX + 36, mgBaseY - 12);
      ctx.lineTo(mgX + 36, fy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Hẻm lửa rực phát sáng xuyên qua vòm Cổng Đen
      const gateG = ctx.createRadialGradient(mgX, fy - 4, 2, mgX, fy - 4, 28);
      gateG.addColorStop(0, "rgba(255, 224, 112, 0.92)");
      gateG.addColorStop(0.45, "rgba(255, 102, 24, 0.56)");
      gateG.addColorStop(1, "rgba(255, 86, 18, 0)");
      ctx.fillStyle = gateG;
      ctx.beginPath();
      ctx.arc(mgX, fy - 4, 28, 0, Math.PI * 2);
      ctx.fill();

      // Dòng sông dung nham uốn lượn sáng rực chảy ngang đồng bằng Gorgoroth nối Mount Doom -> trung tâm -> Barad-dûr
      const drawOrganicLavaRiver = (pts, outerW) => {
        ctx.save();
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        const traceCurve = () => {
          ctx.beginPath();
          ctx.moveTo(pts[0][0], pts[0][1]);
          for (let k = 1; k < pts.length - 1; k++) {
            const mx = (pts[k][0] + pts[k + 1][0]) * 0.5;
            const my = (pts[k][1] + pts[k + 1][1]) * 0.5;
            ctx.quadraticCurveTo(pts[k][0], pts[k][1], mx, my);
          }
          ctx.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]);
        };
        traceCurve();
        ctx.strokeStyle = "rgba(255, 76, 16, 0.32)";
        ctx.lineWidth = outerW * 2.5;
        ctx.stroke();
        ctx.strokeStyle = "rgba(242, 88, 18, 0.85)";
        ctx.lineWidth = outerW;
        ctx.stroke();
        ctx.strokeStyle = "rgba(255, 232, 138, 0.95)";
        ctx.lineWidth = Math.max(1.0, outerW * 0.36);
        ctx.stroke();
        ctx.restore();
      };

      drawOrganicLavaRiver([
        [w * 0.34, fy * 0.86], [w * 0.44, fy * 0.90], [cx, fy * 0.94],
        [w * 0.58, fy * 0.91], [w * 0.68, fy * 0.96], [w * 0.74, fy],
      ], 4.2);

      // 3. NÚI DIỆT VONG (MOUNT DOOM / ORODRUIN) BÊN TRÁI — DÁNG NÚI LỬA GỒ GHỀ + KHÓI CUỘN + DUNG NHAM UỐN LƯỢN
      const mdX = w * 0.25;
      const mdPeakY = fy * 0.29;
      const mdW = Math.min(w * 0.36, 225);

      // Cột khói núi lửa bốc chéo lên hòa vào tầng mây bão
      [
        [mdX + 8, mdPeakY - 16, 36, 0.68],
        [mdX + 28, mdPeakY - 40, 52, 0.64],
        [mdX + 62, mdPeakY - 62, 68, 0.56],
      ].forEach(([sx, sy, sr, sa]) => {
        const sg = ctx.createRadialGradient(sx, sy, 4, sx, sy, sr);
        sg.addColorStop(0, `rgba(14, 5, 5, ${sa})`);
        sg.addColorStop(0.58, `rgba(48, 14, 9, ${(sa * 0.5).toFixed(2)})`);
        sg.addColorStop(1, "rgba(14, 5, 5, 0)");
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      });

      // Tia chớp núi lửa phân nhánh sắc nét trong cột khói Orodruin
      ctx.strokeStyle = "rgba(255, 232, 162, 0.74)";
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(mdX + 6, mdPeakY - 6);
      ctx.lineTo(mdX + 14, mdPeakY - 21);
      ctx.lineTo(mdX + 9, mdPeakY - 31);
      ctx.lineTo(mdX + 20, mdPeakY - 48);
      ctx.moveTo(mdX + 14, mdPeakY - 21);
      ctx.lineTo(mdX + 24, mdPeakY - 28);
      ctx.stroke();

      // Thân núi lửa Mount Doom gồ ghề đa giác tự nhiên
      const mdG = ctx.createLinearGradient(mdX, mdPeakY, mdX, fy);
      mdG.addColorStop(0, "#46180E");
      mdG.addColorStop(0.38, "#220C09");
      mdG.addColorStop(0.78, "#110606");
      mdG.addColorStop(1, "#080303");
      ctx.fillStyle = mdG;
      ctx.beginPath();
      ctx.moveTo(mdX - mdW, fy);
      ctx.lineTo(mdX - mdW * 0.72, fy * 0.74);
      ctx.lineTo(mdX - mdW * 0.50, fy * 0.62);
      ctx.lineTo(mdX - mdW * 0.30, fy * 0.47);
      ctx.lineTo(mdX - 20, mdPeakY + 4);
      ctx.lineTo(mdX - 10, mdPeakY - 2);
      ctx.lineTo(mdX - 2, mdPeakY + 3);
      ctx.lineTo(mdX + 9, mdPeakY - 1);
      ctx.lineTo(mdX + 20, mdPeakY + 6);
      ctx.lineTo(mdX + mdW * 0.34, fy * 0.50);
      ctx.lineTo(mdX + mdW * 0.56, fy * 0.67);
      ctx.lineTo(mdX + mdW * 0.80, fy * 0.82);
      ctx.lineTo(mdX + mdW, fy);
      ctx.closePath();
      ctx.fill();

      // Mảng đá sườn núi bắt ánh lửa miệng núi lửa tạo khối 3D
      ctx.fillStyle = "rgba(96, 28, 14, 0.42)";
      ctx.beginPath();
      ctx.moveTo(mdX - 10, mdPeakY - 2);
      ctx.lineTo(mdX - 28, fy * 0.56);
      ctx.lineTo(mdX - 4, fy * 0.74);
      ctx.lineTo(mdX + 6, fy * 0.52);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = "rgba(255, 134, 42, 0.52)";
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.moveTo(mdX - mdW * 0.30, fy * 0.47);
      ctx.lineTo(mdX - 20, mdPeakY + 4);
      ctx.lineTo(mdX - 10, mdPeakY - 2);
      ctx.moveTo(mdX + 9, mdPeakY - 1);
      ctx.lineTo(mdX + 20, mdPeakY + 6);
      ctx.lineTo(mdX + mdW * 0.34, fy * 0.50);
      ctx.stroke();

      // Hào quang phun trào rực cháy trên miệng Mount Doom
      const craterG = ctx.createRadialGradient(mdX, mdPeakY + 2, 2, mdX, mdPeakY + 2, 54);
      craterG.addColorStop(0, "rgba(255, 252, 214, 0.98)");
      craterG.addColorStop(0.24, "rgba(255, 148, 40, 0.90)");
      craterG.addColorStop(0.56, "rgba(222, 56, 14, 0.38)");
      craterG.addColorStop(1, "rgba(222, 56, 14, 0)");
      ctx.fillStyle = craterG;
      ctx.beginPath();
      ctx.arc(mdX, mdPeakY + 2, 54, 0, Math.PI * 2);
      ctx.fill();

      // Hệ mạch dung nham uốn lượn tự nhiên theo khe núi Mount Doom (không kẻ thẳng!)
      drawOrganicLavaRiver([
        [mdX - 4, mdPeakY + 4], [mdX - 14, mdPeakY + 20], [mdX - 8, mdPeakY + 42],
        [mdX - 26, mdPeakY + 66], [mdX - 18, fy * 0.86], [mdX - 38, fy],
      ], 3.0);
      drawOrganicLavaRiver([
        [mdX + 5, mdPeakY + 4], [mdX + 16, mdPeakY + 22], [mdX + 10, mdPeakY + 46],
        [mdX + 28, mdPeakY + 72], [mdX + 46, fy * 0.88], [mdX + 68, fy],
      ], 2.8);
      drawOrganicLavaRiver([
        [mdX - 8, mdPeakY + 42], [mdX + 2, mdPeakY + 62], [mdX - 6, fy * 0.88], [mdX + 8, fy],
      ], 1.8);

      // 4. THÁP HẮC ÁM BARAD-DÛR BÊN PHẢI — PHÁO ĐÀI GOTHIC ĐỒ SỘ + CẦU ĐÁ + CON MẮT SAURON
      const bdX = w * 0.76;
      const bdTop = fy * 0.20;
      const bdScale = isWide ? 1.15 : 0.98;
      const eyeY = bdTop + 2;

      // Luồng tia quét mờ từ Con Mắt Sauron
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      const beamG = ctx.createLinearGradient(bdX, eyeY, cx - w * 0.04, fy);
      beamG.addColorStop(0, "rgba(255, 168, 56, 0.26)");
      beamG.addColorStop(0.55, "rgba(232, 86, 22, 0.09)");
      beamG.addColorStop(1, "rgba(232, 86, 22, 0)");
      ctx.fillStyle = beamG;
      ctx.beginPath();
      ctx.moveTo(bdX - 4, eyeY + 3);
      ctx.lineTo(bdX + 4, eyeY + 3);
      ctx.lineTo(cx + w * 0.06, fy);
      ctx.lineTo(cx - w * 0.14, fy);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Cầu đá bay (flying buttresses) & tháp vệ tinh hai bên Barad-dûr
      ctx.fillStyle = "#0F0706";
      ctx.strokeStyle = "rgba(255, 126, 42, 0.42)";
      ctx.lineWidth = 0.95;
      // Cầu nối sang vách núi phải
      ctx.beginPath();
      ctx.moveTo(bdX + 22 * bdScale, fy * 0.68);
      ctx.quadraticCurveTo(bdX + 58 * bdScale, fy * 0.62, w, fy * 0.66);
      ctx.lineTo(w, fy * 0.74);
      ctx.quadraticCurveTo(bdX + 58 * bdScale, fy * 0.70, bdX + 26 * bdScale, fy * 0.76);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Thân pháo đài Barad-dûr nhiều tầng bậc gai góc
      ctx.fillStyle = "#0C0605";
      ctx.beginPath();
      ctx.moveTo(bdX - 50 * bdScale, fy);
      ctx.lineTo(bdX - 38 * bdScale, fy * 0.76);
      ctx.lineTo(bdX - 43 * bdScale, fy * 0.68);
      ctx.lineTo(bdX - 28 * bdScale, fy * 0.62);
      ctx.lineTo(bdX - 24 * bdScale, fy * 0.48);
      ctx.lineTo(bdX - 29 * bdScale, fy * 0.43);
      ctx.lineTo(bdX - 18 * bdScale, fy * 0.36);
      ctx.lineTo(bdX - 14 * bdScale, bdTop + 20);
      ctx.lineTo(bdX - 20 * bdScale, bdTop - 12); // Sừng trái đỉnh Barad-dûr
      ctx.lineTo(bdX - 9 * bdScale, bdTop + 13);
      ctx.lineTo(bdX + 9 * bdScale, bdTop + 13);
      ctx.lineTo(bdX + 20 * bdScale, bdTop - 12); // Sừng phải đỉnh Barad-dûr
      ctx.lineTo(bdX + 14 * bdScale, bdTop + 20);
      ctx.lineTo(bdX + 18 * bdScale, fy * 0.36);
      ctx.lineTo(bdX + 29 * bdScale, fy * 0.43);
      ctx.lineTo(bdX + 24 * bdScale, fy * 0.48);
      ctx.lineTo(bdX + 28 * bdScale, fy * 0.62);
      ctx.lineTo(bdX + 43 * bdScale, fy * 0.68);
      ctx.lineTo(bdX + 38 * bdScale, fy * 0.76);
      ctx.lineTo(bdX + 50 * bdScale, fy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Rim Light đỏ-cam sắc bén hắt dọc sườn trái Barad-dûr (hướng đón ánh Mount Doom!)
      ctx.strokeStyle = "rgba(255, 174, 72, 0.80)";
      ctx.lineWidth = 1.35;
      ctx.beginPath();
      ctx.moveTo(bdX - 50 * bdScale, fy);
      ctx.lineTo(bdX - 38 * bdScale, fy * 0.76);
      ctx.lineTo(bdX - 43 * bdScale, fy * 0.68);
      ctx.lineTo(bdX - 28 * bdScale, fy * 0.62);
      ctx.lineTo(bdX - 24 * bdScale, fy * 0.48);
      ctx.lineTo(bdX - 29 * bdScale, fy * 0.43);
      ctx.lineTo(bdX - 18 * bdScale, fy * 0.36);
      ctx.lineTo(bdX - 14 * bdScale, bdTop + 20);
      ctx.lineTo(bdX - 20 * bdScale, bdTop - 12);
      ctx.stroke();

      // Hàng loạt khe lò lửa rực sáng dọc các tầng Barad-dûr
      ctx.fillStyle = "rgba(255, 138, 38, 0.84)";
      [
        [-8, 0.40], [7, 0.42], [-14, 0.50], [0, 0.48], [13, 0.52],
        [-20, 0.65], [-6, 0.63], [8, 0.66], [21, 0.64],
        [-28, 0.80], [-12, 0.78], [4, 0.81], [19, 0.79], [31, 0.82],
      ].forEach(([dx, yf]) => {
        ctx.fillRect(bdX + dx * bdScale - 1.0, fy * yf, 2.0, 4.2);
      });

      // Con Mắt Sauron rực cháy giữa 2 sừng tháp
      const eHalo = ctx.createRadialGradient(bdX, eyeY, 2, bdX, eyeY, 48);
      eHalo.addColorStop(0, "rgba(255, 248, 178, 0.98)");
      eHalo.addColorStop(0.28, "rgba(255, 126, 28, 0.78)");
      eHalo.addColorStop(0.64, "rgba(216, 44, 12, 0.28)");
      eHalo.addColorStop(1, "rgba(216, 44, 12, 0)");
      ctx.fillStyle = eHalo;
      ctx.beginPath();
      ctx.ellipse(bdX, eyeY, 48, 30, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#FF841A";
      ctx.beginPath();
      ctx.moveTo(bdX - 15.0, eyeY);
      ctx.quadraticCurveTo(bdX, eyeY - 8.6, bdX + 15.0, eyeY);
      ctx.quadraticCurveTo(bdX, eyeY + 8.6, bdX - 15.0, eyeY);
      ctx.fill();
      ctx.fillStyle = "#FFF08C";
      ctx.beginPath();
      ctx.ellipse(bdX, eyeY, 6.4, 5.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#0E0403";
      ctx.beginPath();
      ctx.ellipse(bdX, eyeY, 1.45, 6.4, 0, 0, Math.PI * 2);
      ctx.fill();

      // Bầy Fellbeast Nazgûl chao lượn giữa Mount Doom & Barad-dûr
      drawFellbeast(cx + w * 0.02, fy * 0.28, 0.66, -0.18, "#0B0505", "rgba(255, 138, 46, 0.64)");
      drawFellbeast(cx - w * 0.08, fy * 0.20, 0.38, 0.14, "#140807", "rgba(255, 114, 36, 0.48)");
      drawFellbeast(bdX - w * 0.15, fy * 0.38, 0.46, -0.08, "#0F0606", "rgba(255, 128, 38, 0.54)");

      // Vách đá obsidian sắc cạnh 2 bên góc tiền cảnh có viền lửa hắt
      ctx.fillStyle = "#070303";
      ctx.beginPath();
      ctx.moveTo(0, fy * 0.46);
      ctx.lineTo(w * 0.06, fy * 0.60);
      ctx.lineTo(w * 0.11, fy * 0.76);
      ctx.lineTo(w * 0.15, fy);
      ctx.lineTo(0, fy);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 122, 36, 0.44)";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(0, fy * 0.46); ctx.lineTo(w * 0.06, fy * 0.60); ctx.lineTo(w * 0.11, fy * 0.76); ctx.lineTo(w * 0.15, fy);
      ctx.stroke();

      ctx.fillStyle = "#070303";
      ctx.beginPath();
      ctx.moveTo(w, fy * 0.50);
      ctx.lineTo(w * 0.94, fy * 0.64);
      ctx.lineTo(w * 0.89, fy * 0.78);
      ctx.lineTo(w * 0.85, fy);
      ctx.lineTo(w, fy);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 122, 36, 0.44)";
      ctx.beginPath();
      ctx.moveTo(w, fy * 0.50); ctx.lineTo(w * 0.94, fy * 0.64); ctx.lineTo(w * 0.89, fy * 0.78); ctx.lineTo(w * 0.85, fy);
      ctx.stroke();

      // 5. SÀN ĐÁ OBSIDIAN NỨT MẠCH DUNG NHAM RỰC SÁNG HỮU CƠ
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, fy, w, fh);
      ctx.clip();
      const flG = ctx.createLinearGradient(0, fy, 0, h);
      flG.addColorStop(0, "#1A0907");
      flG.addColorStop(0.46, "#2C1009");
      flG.addColorStop(1, "#0B0404");
      ctx.fillStyle = flG;
      ctx.fillRect(0, fy, w, fh);

      const lavaG = ctx.createRadialGradient(cx, fy + fh * 0.48, 8, cx, fy + fh * 0.48, Math.min(w * 0.50, 250));
      lavaG.addColorStop(0, "rgba(255, 206, 92, 0.68)");
      lavaG.addColorStop(0.44, "rgba(236, 78, 18, 0.34)");
      lavaG.addColorStop(1, "rgba(236, 78, 18, 0)");
      ctx.fillStyle = lavaG;
      ctx.fillRect(0, fy, w, fh);

      drawOrganicLavaRiver([[cx - 108, h], [cx - 52, fy + fh * 0.64], [cx - 24, fy + fh * 0.34], [cx + 2, fy + 2]], 3.6);
      drawOrganicLavaRiver([[cx + 114, h], [cx + 56, fy + fh * 0.60], [cx + 28, fy + fh * 0.36], [cx + 2, fy + 2]], 3.4);
      drawOrganicLavaRiver([[cx - 52, fy + fh * 0.64], [cx - 14, fy + fh * 0.74], [cx + 22, h]], 2.2);
      drawOrganicLavaRiver([[cx + 56, fy + fh * 0.60], [cx + 96, fy + fh * 0.72], [cx + 146, h]], 2.2);
      drawOrganicLavaRiver([[w * 0.22, fy], [w * 0.18, fy + fh * 0.55], [w * 0.12, h]], 2.4);
      drawOrganicLavaRiver([[w * 0.76, fy], [w * 0.80, fy + fh * 0.55], [w * 0.86, h]], 2.2);
      ctx.restore();

      const rimMD = ctx.createLinearGradient(0, 0, w, 0);
      rimMD.addColorStop(0, "rgba(232, 78, 18, 0.24)");
      rimMD.addColorStop(0.5, "rgba(255, 168, 62, 0.74)");
      rimMD.addColorStop(1, "rgba(232, 78, 18, 0.24)");
      ctx.fillStyle = rimMD;
      ctx.fillRect(0, fy, w, 1.4);
      return _storeCabinetBgCache(cacheKey, c);
    }

    // -------------------------------------------------------------------------
    // SCENE D: SÔNG ANDUIN (light) — ARGONATH CHUẨN TOLKIEN v135
    // Bảng màu 5 mốc gradient chuẩn xác: #5A888B -> #7DA39D -> #B2BBA2 -> #D9CDA4 -> #FFE2BA
    // Loại bỏ hoàn toàn mảng sương chữ nhật & khối bệ vuông; thay bằng đá tạc vát tự nhiên,
    // gành đá sông Anduin, sương mù elip mềm và sóng nước uốn lượn.
    // -------------------------------------------------------------------------
    const pal = {
      sky0: "#5A888B", sky1: "#7DA39D", sky2: "#B2BBA2", sky3: "#D9CDA4", sky4: "#FFE2BA",
      farMt: "rgba(90, 136, 139, 0.44)", midMt: "rgba(62, 92, 94, 0.62)", deepMt: "rgba(44, 67, 70, 0.74)",
      vInk: "#2C4346", vShadow: "#3E5C5E", vDark: "#4B6E6E", vMid: "#7D9B93", vHi: "#D9CDA4", vSpec: "#FFF3DA",
      rimTop: "#FFF3DA", rimBot: "#FFE2BA", mistCore: "#D9CDA4", mistEdge: "#7DA39D",
      fl0: "#2C4346", fl1: "#3E5C5E", fl2: "#223538",
      rvEdge: "rgba(178, 187, 162, 0.44)", rvCore: "rgba(255, 226, 186, 0.88)",
      glintHi: "#FFF6E5", glintWarm: "#FFE2BA", causticA: "#FFE2BA", causticB: "#B2D8CE",
    };

    // 1. Bầu trời nắng ấm mù sương 5 mốc gradient (#5A888B -> #7DA39D -> #B2BBA2 -> #D9CDA4 -> #FFE2BA)
    const skyG = ctx.createLinearGradient(0, 0, 0, fy);
    skyG.addColorStop(0, pal.sky0);
    skyG.addColorStop(0.26, pal.sky1);
    skyG.addColorStop(0.56, pal.sky2);
    skyG.addColorStop(0.84, pal.sky3);
    skyG.addColorStop(1, pal.sky4);
    ctx.fillStyle = skyG;
    ctx.fillRect(0, 0, w, fy);

    // Quầng sáng ấm tại khe hẻm núi phía chân trời (#FFE2BA)
    const cleftGlow = ctx.createRadialGradient(cx, fy * 0.86, 6, cx, fy * 0.80, Math.max(w * 0.56, fy * 0.82));
    cleftGlow.addColorStop(0, "rgba(255, 243, 218, 0.62)");
    cleftGlow.addColorStop(0.42, "rgba(255, 226, 186, 0.28)");
    cleftGlow.addColorStop(0.78, "rgba(217, 205, 164, 0.08)");
    cleftGlow.addColorStop(1, "rgba(217, 205, 164, 0)");
    ctx.fillStyle = cleftGlow;
    ctx.fillRect(0, 0, w, fy);

    // Mây sương lơ lửng phía xa trên hẻm sông
    ctx.fillStyle = "rgba(255, 243, 218, 0.24)";
    ctx.beginPath();
    ctx.ellipse(cx + w * 0.04, fy * 0.52, w * 0.30, 10.5, -0.03, 0, Math.PI * 2);
    ctx.ellipse(cx - w * 0.08, fy * 0.38, w * 0.21, 7.0, 0.02, 0, Math.PI * 2);
    ctx.ellipse(cx + w * 0.14, fy * 0.26, w * 0.17, 5.5, -0.02, 0, Math.PI * 2);
    ctx.fill();

    // God Rays tĩnh nền dùng screen blend (tỏa từ trên cao xuống khe sáng, không cắt ngang)
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    [-0.10, 0.01, 0.11].forEach((off, bIdx) => {
      const topX = cx + w * off;
      const botX = cx + w * (off * 1.9 + 0.02);
      const halfW = (bIdx === 1 ? 24 : 14) * (isWide ? 1.35 : 1);
      const beamG = ctx.createLinearGradient(topX, 0, botX, fy);
      beamG.addColorStop(0, "rgba(217, 205, 164, 0)");
      beamG.addColorStop(0.45, "rgba(217, 205, 164, 0.06)");
      beamG.addColorStop(1, "rgba(255, 226, 186, 0.15)");
      ctx.fillStyle = beamG;
      ctx.beginPath();
      ctx.moveTo(topX - halfW * 0.25, 0);
      ctx.lineTo(topX + halfW * 0.25, 0);
      ctx.lineTo(botX + halfW, fy);
      ctx.lineTo(botX - halfW, fy);
      ctx.closePath();
      ctx.fill();
    });
    ctx.restore();

    // Dãy núi Emyn Muil 3 lớp chiều sâu mờ sương phía xa trong hẻm sông
    ctx.fillStyle = pal.farMt;
    ctx.beginPath();
    ctx.moveTo(w * 0.12, fy);
    ctx.lineTo(w * 0.29, fy * 0.50);
    ctx.lineTo(w * 0.42, fy * 0.64);
    ctx.lineTo(w * 0.56, fy * 0.58);
    ctx.lineTo(w * 0.70, fy * 0.48);
    ctx.lineTo(w * 0.88, fy);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = pal.midMt;
    ctx.beginPath();
    ctx.moveTo(w * 0.20, fy);
    ctx.lineTo(w * 0.36, fy * 0.64);
    ctx.lineTo(cx, fy * 0.79);
    ctx.lineTo(w * 0.65, fy * 0.62);
    ctx.lineTo(w * 0.84, fy);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = pal.deepMt;
    ctx.beginPath();
    ctx.moveTo(w * 0.26, fy);
    ctx.lineTo(w * 0.39, fy * 0.76);
    ctx.lineTo(cx, fy * 0.88);
    ctx.lineTo(w * 0.62, fy * 0.74);
    ctx.lineTo(w * 0.76, fy);
    ctx.closePath();
    ctx.fill();

    // Rim Light 1.2px bám mép trong vách núi Emyn Muil quay về khe sáng #FFE2BA
    const mtRimG = ctx.createLinearGradient(0, fy * 0.48, 0, fy * 0.88);
    mtRimG.addColorStop(0, "rgba(255, 243, 218, 0.48)");
    mtRimG.addColorStop(1, "rgba(255, 226, 186, 0.68)");
    ctx.strokeStyle = mtRimG;
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(w * 0.29, fy * 0.50); ctx.lineTo(w * 0.42, fy * 0.64);
    ctx.moveTo(w * 0.70, fy * 0.48); ctx.lineTo(w * 0.56, fy * 0.58);
    ctx.moveTo(w * 0.36, fy * 0.64); ctx.lineTo(cx, fy * 0.79); ctx.lineTo(w * 0.65, fy * 0.62);
    ctx.stroke();

    // Helper: Khối đá tự nhiên nhô khỏi mặt sông Anduin
    const drawRiverRock = (rx0, ry0, rw0, rh0, darkCol, litCol, rimCol) => {
      ctx.beginPath();
      ctx.moveTo(rx0 - rw0, ry0);
      ctx.lineTo(rx0 - rw0 * 0.72, ry0 - rh0 * 0.72);
      ctx.lineTo(rx0 - rw0 * 0.18, ry0 - rh0);
      ctx.lineTo(rx0 + rw0 * 0.42, ry0 - rh0 * 0.82);
      ctx.lineTo(rx0 + rw0, ry0);
      ctx.closePath();
      ctx.fillStyle = darkCol;
      ctx.fill();
      if (litCol) {
        ctx.fillStyle = litCol;
        ctx.beginPath();
        ctx.moveTo(rx0 - rw0 * 0.18, ry0 - rh0);
        ctx.lineTo(rx0 + rw0 * 0.42, ry0 - rh0 * 0.82);
        ctx.lineTo(rx0 + rw0, ry0);
        ctx.lineTo(rx0 + rw0 * 0.12, ry0);
        ctx.closePath();
        ctx.fill();
      }
      if (rimCol) {
        ctx.strokeStyle = rimCol;
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(rx0 - rw0 * 0.18, ry0 - rh0);
        ctx.lineTo(rx0 + rw0 * 0.42, ry0 - rh0 * 0.82);
        ctx.lineTo(rx0 + rw0, ry0);
        ctx.stroke();
      }
    };

    // 2. HÀM VẼ 2 TƯỢNG VUA ARGONATH CHUẨN TOLKIEN + BỆ ĐÁ VÁT TỰ NHIÊN + RIM LIGHT + CỔ NGỮ
    const drawTolkienArgonathKing = (cfg) => {
      const { x, baseY, sc, isLeftBank } = cfg;
      const litSide = isLeftBank ? 1 : -1;

      ctx.save();
      ctx.translate(x, baseY);
      ctx.scale(sc, sc);

      const rimGrad = ctx.createLinearGradient(0, -242, 0, 0);
      rimGrad.addColorStop(0, "rgba(255, 243, 218, 0.74)");
      rimGrad.addColorStop(0.55, "rgba(255, 232, 196, 0.64)");
      rimGrad.addColorStop(1, "rgba(255, 226, 186, 0.52)");

      // 2A. Bệ đá vát cạnh cổ đại nhô lên từ gành đá sông Anduin (hết dáng hộp chữ nhật vuông!)
      // Tầng móng đá ngầm vát xiên
      ctx.fillStyle = pal.vInk;
      ctx.beginPath();
      ctx.moveTo(-54, 4);
      ctx.lineTo(-47, -14);
      ctx.lineTo(47, -14);
      ctx.lineTo(54, 4);
      ctx.closePath();
      ctx.fill();

      // Tầng bệ giữa vát giật cấp
      ctx.fillStyle = pal.vShadow;
      ctx.beginPath();
      ctx.moveTo(-46, -14);
      ctx.lineTo(-41, -26);
      ctx.lineTo(41, -26);
      ctx.lineTo(46, -14);
      ctx.closePath();
      ctx.fill();

      // Tầng bệ trên vát giật cấp
      ctx.fillStyle = pal.vDark;
      ctx.beginPath();
      ctx.moveTo(-40, -26);
      ctx.lineTo(-35, -37);
      ctx.lineTo(35, -37);
      ctx.lineTo(40, -26);
      ctx.closePath();
      ctx.fill();

      // Mặt vát bắt sáng phía khe sông trên 3 tầng bệ đá
      ctx.fillStyle = pal.vHi;
      ctx.beginPath();
      if (litSide > 0) {
        ctx.moveTo(6, -37); ctx.lineTo(35, -37); ctx.lineTo(40, -26); ctx.lineTo(8, -26);
        ctx.moveTo(10, -26); ctx.lineTo(41, -26); ctx.lineTo(46, -14); ctx.lineTo(12, -14);
      } else {
        ctx.moveTo(-35, -37); ctx.lineTo(-6, -37); ctx.lineTo(-8, -26); ctx.lineTo(-40, -26);
        ctx.moveTo(-41, -26); ctx.lineTo(-10, -26); ctx.lineTo(-12, -14); ctx.lineTo(-46, -14);
      }
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = pal.vMid;
      ctx.beginPath();
      if (litSide > 0) {
        ctx.moveTo(14, -14); ctx.lineTo(47, -14); ctx.lineTo(54, 4); ctx.lineTo(16, 4);
      } else {
        ctx.moveTo(-47, -14); ctx.lineTo(-14, -14); ctx.lineTo(-16, 4); ctx.lineTo(-54, 4);
      }
      ctx.closePath();
      ctx.fill();

      // Đường khắc rãnh đá & mạch vát
      ctx.strokeStyle = pal.vInk;
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.moveTo(-35, -37); ctx.lineTo(35, -37);
      ctx.moveTo(-41, -26); ctx.lineTo(41, -26);
      ctx.moveTo(-47, -14); ctx.lineTo(47, -14);
      ctx.stroke();

      // Cổ ngữ & hoa văn Gondor khắc chìm phát sáng dịu (#A8EDE3 / #FFE2BA) trên mặt bệ đá
      ctx.save();
      const runeX = litSide > 0 ? 21 : -21;
      ctx.strokeStyle = "rgba(168, 237, 227, 0.34)";
      ctx.lineWidth = 0.95;
      ctx.beginPath();
      ctx.moveTo(runeX, -34.5); ctx.lineTo(runeX, -28.5);
      ctx.moveTo(runeX - 3, -31.5); ctx.lineTo(runeX + 3, -31.5);
      ctx.moveTo(runeX - 8, -22.5); ctx.lineTo(runeX + 8, -22.5);
      ctx.moveTo(runeX - 5.5, -19.0); ctx.lineTo(runeX + 5.5, -19.0);
      ctx.stroke();
      ctx.strokeStyle = "rgba(255, 226, 186, 0.32)";
      ctx.beginPath();
      ctx.moveTo(runeX - 10, -9.5); ctx.lineTo(runeX - 3, -9.5);
      ctx.moveTo(runeX + 3, -9.5); ctx.lineTo(runeX + 10, -9.5);
      ctx.stroke();
      ctx.restore();

      // Caustics: Ánh nước hắt ngược (#FFE2BA pha #B2D8CE, opacity 0.13) lên chân bệ đá sát mép nước
      const caustG = ctx.createLinearGradient(0, -16, 0, 2);
      caustG.addColorStop(0, "rgba(178, 216, 206, 0)");
      caustG.addColorStop(0.55, "rgba(178, 216, 206, 0.12)");
      caustG.addColorStop(1, "rgba(255, 226, 186, 0.15)");
      ctx.fillStyle = caustG;
      ctx.beginPath();
      ctx.moveTo(-53, 2); ctx.lineTo(-47, -14); ctx.lineTo(47, -14); ctx.lineTo(53, 2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 226, 186, 0.14)";
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(-44, -5); ctx.quadraticCurveTo(-22, -8, 0, -5.5); ctx.quadraticCurveTo(22, -3, 44, -6);
      ctx.stroke();

      // 2B. Thân áo choàng & giáp đá trụ đứng uy nghiêm (tạc thuôn tự nhiên, không sọc hộp vuông)
      const torsoG = ctx.createLinearGradient(litSide > 0 ? -38 : 38, -162, litSide > 0 ? 34 : -34, -36);
      torsoG.addColorStop(0, pal.vInk);
      torsoG.addColorStop(0.32, pal.vShadow);
      torsoG.addColorStop(0.68, pal.vMid);
      torsoG.addColorStop(1, pal.vHi);

      ctx.fillStyle = torsoG;
      ctx.beginPath();
      ctx.moveTo(-34, -36);
      ctx.quadraticCurveTo(-36, -92, -35, -126);
      ctx.quadraticCurveTo(-33, -162, -19, -176);
      ctx.lineTo(20, -176);
      ctx.quadraticCurveTo(34, -162, 32, -122);
      ctx.quadraticCurveTo(32, -88, 31, -36);
      ctx.closePath();
      ctx.fill();

      // Các nếp áo choàng dọc tạc thuôn nhẹ từ eo xuống chân bệ (tránh nét vuông cứng)
      [-26, -18, -10, -2, 6, 14].forEach((rx, idx) => {
        const isLitFold = litSide > 0 ? idx >= 3 : idx <= 2;
        const topW = 4.2;
        const botW = 5.6;
        ctx.fillStyle = isLitFold ? pal.vHi : pal.vShadow;
        ctx.beginPath();
        ctx.moveTo(rx, -140);
        ctx.lineTo(rx + topW, -140);
        ctx.lineTo(rx + botW, -37);
        ctx.lineTo(rx - 0.6, -37);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = pal.vInk;
        ctx.globalAlpha = 0.48;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(rx + topW, -140);
        ctx.lineTo(rx + botW, -37);
        ctx.stroke();
        ctx.globalAlpha = 1;
      });

      // Thắt lưng đá chạm khắc ngang eo
      ctx.fillStyle = pal.vMid;
      ctx.beginPath();
      ctx.moveTo(-31, -114);
      ctx.quadraticCurveTo(-4, -111.5, 22, -114);
      ctx.lineTo(22, -106.5);
      ctx.quadraticCurveTo(-4, -104, -31, -106.5);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = pal.vInk;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // 2C. TAY PHẢI (bên -X) NẮM CHẶT RÌU CHIẾN ĐÁ (STONE BATTLE-AXE)
      const axeX = -20;
      ctx.fillStyle = pal.vShadow;
      ctx.fillRect(axeX - 2.5, -166, 5.0, 129);
      ctx.fillStyle = pal.vHi;
      ctx.fillRect(axeX - 2.5, -166, 2.0, 129);

      const bladeY = -152;
      const axeG = ctx.createLinearGradient(axeX - 24, bladeY - 14, axeX + 8, bladeY + 18);
      axeG.addColorStop(0, pal.vSpec);
      axeG.addColorStop(0.48, pal.vHi);
      axeG.addColorStop(0.82, pal.vMid);
      axeG.addColorStop(1, pal.vShadow);
      ctx.fillStyle = axeG;
      ctx.beginPath();
      ctx.moveTo(axeX - 2, bladeY - 7);
      ctx.quadraticCurveTo(axeX - 15, bladeY - 10, axeX - 23, bladeY - 19);
      ctx.quadraticCurveTo(axeX - 28, bladeY + 2, axeX - 22, bladeY + 22);
      ctx.quadraticCurveTo(axeX - 14, bladeY + 13, axeX - 2, bladeY + 9);
      ctx.lineTo(axeX + 11, bladeY + 2);
      ctx.lineTo(axeX + 11, bladeY - 2);
      ctx.lineTo(axeX + 2, bladeY - 7);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = pal.vInk;
      ctx.lineWidth = 1.25;
      ctx.stroke();

      ctx.strokeStyle = rimGrad;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(axeX - 22.5, bladeY - 17);
      ctx.quadraticCurveTo(axeX - 26.5, bladeY + 2, axeX - 21.5, bladeY + 20);
      ctx.stroke();

      // Cánh tay phải gấp ngang ngực & bàn tay đá nắm chặt cán rìu chiến
      ctx.fillStyle = litSide > 0 ? pal.vMid : pal.vHi;
      ctx.beginPath();
      ctx.moveTo(-36, -138);
      ctx.quadraticCurveTo(-39, -118, -26, -112);
      ctx.lineTo(-10, -112);
      ctx.lineTo(-10, -123);
      ctx.lineTo(-24, -123);
      ctx.lineTo(-25, -142);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = pal.vShadow;
      ctx.lineWidth = 1.0;
      [-120.5, -117.5, -114.5].forEach((ky) => {
        ctx.beginPath();
        ctx.moveTo(axeX - 3, ky); ctx.lineTo(axeX + 7, ky);
        ctx.stroke();
      });

      // 2D. ĐẦU TƯỢNG + BỘ RÂU ĐÁ DÀI + MŨ GIÁP CÁNH GONDOR
      const headX = -3;
      const headY = -194;

      ctx.fillStyle = pal.vInk;
      ctx.fillRect(headX - 7.5, headY + 12, 15, 11);

      ctx.fillStyle = pal.vMid;
      ctx.beginPath();
      ctx.moveTo(headX - 10, headY - 2);
      ctx.lineTo(headX + 10, headY - 2);
      ctx.lineTo(headX + 8.5, headY + 11);
      ctx.lineTo(headX, headY + 15);
      ctx.lineTo(headX - 8.5, headY + 11);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = pal.vInk;
      ctx.beginPath();
      ctx.moveTo(headX - 10, headY - 3);
      ctx.lineTo(headX + 10, headY - 3);
      ctx.lineTo(headX + 9, headY + 4.2);
      ctx.lineTo(headX + 2.2, headY + 3.2);
      ctx.lineTo(headX, headY + 1.0);
      ctx.lineTo(headX - 2.2, headY + 3.2);
      ctx.lineTo(headX - 9, headY + 4.2);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = pal.vSpec;
      ctx.fillRect(headX - 1.1, headY + 0.5, 2.2, 6.2);

      // Bộ râu đá dài uy nghiêm
      ctx.fillStyle = pal.vMid;
      ctx.beginPath();
      ctx.moveTo(headX - 9.5, headY + 7.5);
      ctx.lineTo(headX + 9.5, headY + 7.5);
      ctx.lineTo(headX + 7.8, headY + 29);
      ctx.lineTo(headX, headY + 38);
      ctx.lineTo(headX - 7.8, headY + 29);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = pal.vHi;
      ctx.beginPath();
      if (litSide > 0) {
        ctx.moveTo(headX - 1.5, headY + 8.5);
        ctx.lineTo(headX + 7.5, headY + 8.5);
        ctx.lineTo(headX + 7.0, headY + 28);
        ctx.lineTo(headX + 0.5, headY + 36);
      } else {
        ctx.moveTo(headX - 7.5, headY + 8.5);
        ctx.lineTo(headX + 1.5, headY + 8.5);
        ctx.lineTo(headX - 0.5, headY + 36);
        ctx.lineTo(headX - 7.0, headY + 28);
      }
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = pal.vInk;
      ctx.lineWidth = 1.0;
      [-5.0, -1.8, 1.8, 5.0].forEach((bx) => {
        ctx.beginPath();
        ctx.moveTo(headX + bx, headY + 9.5);
        ctx.lineTo(headX + bx * 0.68, headY + 33);
        ctx.stroke();
      });

      // Mũ giáp có cánh Gondor
      ctx.fillStyle = litSide > 0 ? pal.vShadow : pal.vHi;
      ctx.beginPath();
      ctx.moveTo(headX - 12, headY + 2);
      ctx.lineTo(headX - 16, headY - 20);
      ctx.lineTo(headX - 11.5, headY - 12);
      ctx.lineTo(headX - 10, headY + 2);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = litSide > 0 ? pal.vHi : pal.vShadow;
      ctx.beginPath();
      ctx.moveTo(headX + 12, headY + 2);
      ctx.lineTo(headX + 16, headY - 18);
      ctx.lineTo(headX + 11.5, headY - 11);
      ctx.lineTo(headX + 10, headY + 2);
      ctx.closePath();
      ctx.fill();

      const helmG = ctx.createLinearGradient(
        litSide > 0 ? headX + 13 : headX - 13, headY - 22,
        litSide > 0 ? headX - 13 : headX + 13, headY + 4
      );
      helmG.addColorStop(0, pal.vSpec);
      helmG.addColorStop(0.45, pal.vHi);
      helmG.addColorStop(0.75, pal.vMid);
      helmG.addColorStop(1, pal.vShadow);
      ctx.fillStyle = helmG;
      ctx.beginPath();
      ctx.moveTo(headX - 13.5, headY + 12);
      ctx.lineTo(headX - 13.8, headY - 6);
      ctx.quadraticCurveTo(headX - 12, headY - 18, headX, headY - 25);
      ctx.quadraticCurveTo(headX + 12, headY - 18, headX + 13.8, headY - 6);
      ctx.lineTo(headX + 13.5, headY + 12);
      ctx.lineTo(headX + 9.2, headY + 10);
      ctx.lineTo(headX + 9.8, headY - 2.5);
      ctx.lineTo(headX, headY - 5.5);
      ctx.lineTo(headX - 9.8, headY - 2.5);
      ctx.lineTo(headX - 9.2, headY + 10);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = pal.vInk;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(headX, headY - 24.5); ctx.lineTo(headX, headY - 5.5);
      ctx.moveTo(headX - 10, headY - 2.5); ctx.lineTo(headX, headY - 5.5); ctx.lineTo(headX + 10, headY - 2.5);
      ctx.stroke();

      // 2E. TAY TRÁI (bên +X) GIƠ CAO LÒNG BÀN TAY MỞ CẢN PHƯƠNG BẮC + ỐNG TAY ÁO CỘT ĐÁ
      const ax = 23;
      const sleeveTopY = -202;
      const sleeveBotY = -36;
      const sleeveLeft = ax - 19;
      const sleeveRight = ax + 14;

      ctx.fillStyle = pal.vInk;
      ctx.beginPath();
      ctx.moveTo(sleeveLeft - 3, sleeveTopY + 14);
      ctx.lineTo(sleeveRight + 2, sleeveTopY + 8);
      ctx.lineTo(sleeveRight + 4, sleeveBotY);
      ctx.lineTo(sleeveLeft - 5, sleeveBotY);
      ctx.closePath();
      ctx.fill();

      const numPleats = 6;
      const pleatW = (sleeveRight - sleeveLeft) / numPleats;
      for (let i = 0; i < numPleats; i++) {
        const px1 = sleeveLeft + i * pleatW;
        const frac = i / (numPleats - 1);
        const pTop = sleeveTopY + 6 + (1 - frac) * 15;
        const pBot = sleeveBotY - (frac > 0.65 ? (frac - 0.65) * 22 : 0);
        const litIdx = litSide > 0 ? (numPleats - 1 - i) : i;
        ctx.fillStyle = litIdx <= 1 ? pal.vSpec : litIdx <= 3 ? pal.vHi : litIdx === 4 ? pal.vMid : pal.vShadow;
        ctx.beginPath();
        ctx.moveTo(px1, pTop);
        ctx.lineTo(px1 + pleatW * 0.72, pTop - 1.5);
        ctx.lineTo(px1 + pleatW * 0.68, pBot);
        ctx.lineTo(px1 - 1.2, pBot);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = pal.vInk;
        ctx.globalAlpha = litIdx >= 4 ? 0.72 : 0.54;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(px1 + pleatW * 0.72, pTop - 1.5);
        ctx.lineTo(px1 + pleatW * 0.68, pBot);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      ctx.fillStyle = pal.vInk;
      ctx.beginPath();
      ctx.ellipse(ax + 1, sleeveTopY + 6, 11.2, 4.6, -0.08, 0, Math.PI * 2);
      ctx.fill();

      // Cổ tay giáp đá
      const wristY = -204;
      ctx.fillStyle = pal.vMid;
      ctx.beginPath();
      ctx.roundRect(ax - 8.5, wristY - 6, 17, 11, 2);
      ctx.fill();
      ctx.fillStyle = pal.vHi;
      ctx.beginPath();
      ctx.roundRect(litSide > 0 ? ax + 1.0 : ax - 8.5, wristY - 6, 7.5, 11, 1.5);
      ctx.fill();

      // Bàn tay trái giơ cao mở thẳng lòng hướng ra trước ("HALT!")
      const palmG = ctx.createLinearGradient(
        litSide > 0 ? ax + 11 : ax - 10, wristY - 38,
        litSide > 0 ? ax - 10 : ax + 11, wristY - 6
      );
      palmG.addColorStop(0, pal.vSpec);
      palmG.addColorStop(0.45, pal.vHi);
      palmG.addColorStop(0.78, pal.vMid);
      palmG.addColorStop(1, pal.vShadow);
      ctx.fillStyle = palmG;
      ctx.beginPath();
      ctx.moveTo(ax - 8.2, wristY - 6);
      ctx.lineTo(ax - 12.6, wristY - 15.5);
      ctx.quadraticCurveTo(ax - 14.0, wristY - 23.0, ax - 10.6, wristY - 24.5);
      ctx.quadraticCurveTo(ax - 7.8, wristY - 24.0, ax - 6.8, wristY - 18.5);
      ctx.lineTo(ax - 6.6, wristY - 34.0);
      ctx.quadraticCurveTo(ax - 5.2, wristY - 37.2, ax - 3.6, wristY - 34.5);
      ctx.lineTo(ax - 3.2, wristY - 37.5);
      ctx.quadraticCurveTo(ax - 1.4, wristY - 40.5, ax + 0.5, wristY - 37.2);
      ctx.lineTo(ax + 1.0, wristY - 35.8);
      ctx.quadraticCurveTo(ax + 2.8, wristY - 38.4, ax + 4.4, wristY - 35.2);
      ctx.lineTo(ax + 4.8, wristY - 30.8);
      ctx.quadraticCurveTo(ax + 6.6, wristY - 33.2, ax + 8.0, wristY - 29.5);
      ctx.lineTo(ax + 8.4, wristY - 12.5);
      ctx.lineTo(ax + 7.4, wristY - 6);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = pal.vInk;
      ctx.lineWidth = 1.05;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(ax - 3.4, wristY - 34.5); ctx.lineTo(ax - 3.4, wristY - 20.5);
      ctx.moveTo(ax + 0.6, wristY - 36.8); ctx.lineTo(ax + 0.4, wristY - 20.5);
      ctx.moveTo(ax + 4.4, wristY - 34.5); ctx.lineTo(ax + 4.1, wristY - 20.0);
      ctx.moveTo(ax - 6.5, wristY - 19.5); ctx.quadraticCurveTo(ax, wristY - 18.2, ax + 6.5, wristY - 19.8);
      ctx.stroke();

      // 2F. RIM LIGHT (1.4-1.8px #FFF3DA -> #FFE2BA) BÁM DỌC MÉP TRONG TƯỢNG QUAY VỀ KHE SÁNG GIỮA SÔNG
      ctx.strokeStyle = rimGrad;
      ctx.lineWidth = 1.55;
      if (isLeftBank) {
        ctx.beginPath();
        ctx.moveTo(ax - 3.1, wristY - 37.4);
        ctx.quadraticCurveTo(ax - 1.4, wristY - 40.3, ax + 0.5, wristY - 37.2);
        ctx.moveTo(ax + 1.0, wristY - 35.8);
        ctx.quadraticCurveTo(ax + 2.8, wristY - 38.4, ax + 4.4, wristY - 35.2);
        ctx.lineTo(ax + 4.8, wristY - 30.8);
        ctx.quadraticCurveTo(ax + 6.6, wristY - 33.2, ax + 8.0, wristY - 29.5);
        ctx.lineTo(ax + 8.4, wristY - 12.5);
        ctx.moveTo(sleeveRight + 2, sleeveTopY + 8);
        ctx.lineTo(sleeveRight + 4, sleeveBotY);
        ctx.moveTo(headX + 16, headY - 18);
        ctx.lineTo(headX + 12, headY + 2);
        ctx.moveTo(headX + 9.2, headY + 8);
        ctx.lineTo(headX + 7.6, headY + 29);
        ctx.lineTo(headX + 0.3, headY + 37.6);
        ctx.moveTo(35, -37); ctx.lineTo(40, -26);
        ctx.moveTo(41, -26); ctx.lineTo(46, -14);
        ctx.moveTo(47, -14); ctx.lineTo(54, 4);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(ax - 12.4, wristY - 15.8);
        ctx.quadraticCurveTo(ax - 13.6, wristY - 22.8, ax - 10.6, wristY - 24.3);
        ctx.moveTo(ax - 6.4, wristY - 33.8);
        ctx.quadraticCurveTo(ax - 5.2, wristY - 37.0, ax - 3.6, wristY - 34.5);
        ctx.lineTo(ax - 3.2, wristY - 37.5);
        ctx.quadraticCurveTo(ax - 1.4, wristY - 40.5, ax + 0.4, wristY - 37.2);
        ctx.moveTo(headX - 16, headY - 20);
        ctx.lineTo(headX - 12, headY + 2);
        ctx.moveTo(headX - 9.2, headY + 8);
        ctx.lineTo(headX - 7.6, headY + 29);
        ctx.lineTo(headX - 0.3, headY + 37.6);
        ctx.moveTo(-19, -176);
        ctx.quadraticCurveTo(-33, -162, -35, -126);
        ctx.lineTo(-34, -36);
        ctx.moveTo(-35, -37); ctx.lineTo(-40, -26);
        ctx.moveTo(-41, -26); ctx.lineTo(-46, -14);
        ctx.moveTo(-47, -14); ctx.lineTo(-54, 4);
        ctx.stroke();
      }

      // 2G. Vách núi 2 bên hẻm sông Emyn Muil & gành đá chân tượng tự nhiên
      ctx.fillStyle = pal.vInk;
      if (isLeftBank) {
        ctx.beginPath();
        ctx.moveTo(-260, 14);
        ctx.lineTo(-260, -162);
        ctx.lineTo(-132, -138);
        ctx.lineTo(-60, -110);
        ctx.lineTo(-46, -54);
        ctx.lineTo(-46, 14);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = pal.vShadow;
        ctx.beginPath();
        ctx.moveTo(-132, -138);
        ctx.lineTo(-60, -110);
        ctx.lineTo(-46, -54);
        ctx.lineTo(-78, -68);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = rimGrad;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(-132, -138);
        ctx.lineTo(-60, -110);
        ctx.lineTo(-46, -54);
        ctx.stroke();
        // Mỏm đá gồ ghề ôm chân bệ tượng hòa vào sông Anduin
        drawRiverRock(-52, 2, 16, 13, pal.vInk, pal.vShadow, null);
        drawRiverRock(48, 2, 13, 9, pal.vShadow, pal.vMid, "rgba(255, 226, 186, 0.55)");
      } else {
        ctx.beginPath();
        ctx.moveTo(36, -118);
        ctx.lineTo(124, -142);
        ctx.lineTo(260, -170);
        ctx.lineTo(260, 14);
        ctx.lineTo(42, 14);
        ctx.lineTo(40, -48);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = pal.vShadow;
        ctx.beginPath();
        ctx.moveTo(36, -118);
        ctx.lineTo(124, -142);
        ctx.lineTo(84, -74);
        ctx.lineTo(40, -48);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = rimGrad;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(124, -142);
        ctx.lineTo(36, -118);
        ctx.lineTo(40, -48);
        ctx.stroke();
        drawRiverRock(50, 2, 16, 13, pal.vInk, pal.vShadow, null);
        drawRiverRock(-48, 2, 13, 9, pal.vShadow, pal.vMid, "rgba(255, 226, 186, 0.55)");
      }

      ctx.restore();
    };

    const statScale = Math.min(w / 320, fy / 260, 1.42);
    const leftX = Math.max(66, Math.min(w * 0.22, 190));
    const rightX = w - Math.max(68, Math.min(w * 0.21, 185));

    drawTolkienArgonathKing({ x: rightX, baseY: fy + 2, sc: statScale, isLeftBank: false });
    drawTolkienArgonathKing({ x: leftX, baseY: fy + 2, sc: statScale, isLeftBank: true });

    // Đàn chim sông lượn ngang vai & vương miện 2 tượng vua
    drawSoaringBird(cx - w * 0.09, fy * 0.34, 0.44, -0.12, "#2C4346", 0.72);
    drawSoaringBird(cx - w * 0.03, fy * 0.28, 0.32, 0.05, "#3E5C5E", 0.62);
    drawSoaringBird(cx + w * 0.06, fy * 0.32, 0.38, 0.11, "#2C4346", 0.68);
    drawSoaringBird(cx + w * 0.12, fy * 0.40, 0.28, -0.06, "#4B6E6E", 0.55);
    drawSoaringBird(cx - w * 0.14, fy * 0.44, 0.26, 0.09, "#3E5C5E", 0.50);

    // Sương mù hẻm núi mềm mại dạng vòm elip loang tự nhiên (không dùng fillRect cắt ngang!)
    ctx.save();
    ctx.translate(cx, fy * 0.90);
    ctx.scale(1.0, 0.24);
    const softCanyonMist = ctx.createRadialGradient(0, 0, 12, 0, 0, Math.max(w * 0.52, 240));
    softCanyonMist.addColorStop(0, "rgba(217, 205, 164, 0.46)");
    softCanyonMist.addColorStop(0.52, "rgba(178, 187, 162, 0.24)");
    softCanyonMist.addColorStop(0.82, "rgba(125, 163, 157, 0.12)");
    softCanyonMist.addColorStop(1, "rgba(125, 163, 157, 0)");
    ctx.fillStyle = softCanyonMist;
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(w * 0.52, 240), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 3. SÀN TỦ KÍNH: SÔNG ANDUIN TỰ NHIÊN + GÀNH ĐÁ VEN SÔNG + SPECULAR GLINTS + 3 THUYỀN THIÊN NGA
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, fy, w, fh);
    ctx.clip();

    const flG = ctx.createLinearGradient(0, fy, 0, h);
    flG.addColorStop(0, pal.fl0);
    flG.addColorStop(0.46, pal.fl1);
    flG.addColorStop(1, pal.fl2);
    ctx.fillStyle = flG;
    ctx.fillRect(0, fy, w, fh);

    // Bóng đổ mềm của 2 bệ đá & tượng Argonath hắt xuống hai bên mặt sông
    [leftX, rightX].forEach((sx) => {
      const shG = ctx.createLinearGradient(0, fy, 0, h);
      shG.addColorStop(0, "rgba(22, 35, 38, 0.54)");
      shG.addColorStop(1, "rgba(22, 35, 38, 0)");
      ctx.fillStyle = shG;
      ctx.beginPath();
      ctx.moveTo(sx - 44 * statScale, fy);
      ctx.lineTo(sx + 44 * statScale, fy);
      ctx.lineTo(sx + 58 * statScale, h);
      ctx.lineTo(sx - 58 * statScale, h);
      ctx.closePath();
      ctx.fill();
    });

    // Dải sáng vàng đào phản chiếu dọc lòng sông Anduin dưới khe #FFE2BA
    const riverW = Math.min(w * 0.46, 224);
    const rvG = ctx.createLinearGradient(cx - riverW, fy, cx + riverW, fy);
    rvG.addColorStop(0, "rgba(0,0,0,0)");
    rvG.addColorStop(0.24, pal.rvEdge);
    rvG.addColorStop(0.5, pal.rvCore);
    rvG.addColorStop(0.76, pal.rvEdge);
    rvG.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = rvG;
    ctx.beginPath();
    ctx.moveTo(cx - riverW * 0.36, fy);
    ctx.quadraticCurveTo(cx - riverW * 0.56, fy + fh * 0.5, cx - riverW, h);
    ctx.lineTo(cx + riverW, h);
    ctx.quadraticCurveTo(cx + riverW * 0.56, fy + fh * 0.5, cx + riverW * 0.36, fy);
    ctx.closePath();
    ctx.fill();

    // Các vệt dòng chảy uốn lượn & Specular Glints (#FFF6E5 & #FFE2BA) tự nhiên trên sông Anduin
    for (let i = 0; i < 16; i++) {
      const tRow = (i + 0.5) / 16;
      const gy = fy + 3 + tRow * (fh - 6);
      const spreadX = (10 + tRow * 48) * (isWide ? 1.35 : 1);
      const offsetX = Math.sin(i * 2.35) * spreadX * 0.62;
      const glen = (6 + (i % 4) * 4.8) * (0.7 + tRow * 0.65);
      const waveSag = (i % 2 === 0 ? 1 : -1) * (0.8 + tRow * 0.7);
      ctx.strokeStyle = i % 2 === 0 ? "rgba(255, 246, 229, 0.72)" : "rgba(255, 226, 186, 0.56)";
      ctx.lineWidth = i % 3 === 0 ? 1.25 : 0.9;
      ctx.beginPath();
      ctx.moveTo(cx + offsetX - glen * 0.5, gy);
      ctx.quadraticCurveTo(cx + offsetX, gy + waveSag, cx + offsetX + glen * 0.5, gy);
      ctx.stroke();
    }

    // Mỏm đá ngầm nhỏ nhô lên mặt sông ven hai bờ
    drawRiverRock(leftX + 34 * statScale, fy + fh * 0.28, 12, 5.5, pal.vInk, pal.vMid, "rgba(255, 226, 186, 0.36)");
    drawRiverRock(rightX - 34 * statScale, fy + fh * 0.32, 13, 6.0, pal.vInk, pal.vMid, "rgba(255, 226, 186, 0.36)");

    // 3 Thuyền thiên nga Lothlórien với rim light #FFF5E4 & vệt sóng chữ V mờ dần sau đuôi
    const drawSwanBoat = (bx, by, bs) => {
      ctx.save();
      ctx.translate(bx, by);
      ctx.scale(bs, bs);

      const wakeG = ctx.createLinearGradient(7, 0, 24, 0);
      wakeG.addColorStop(0, "rgba(255, 245, 228, 0.56)");
      wakeG.addColorStop(0.55, "rgba(255, 226, 186, 0.24)");
      wakeG.addColorStop(1, "rgba(255, 226, 186, 0)");
      ctx.strokeStyle = wakeG;
      ctx.lineWidth = 0.95;
      ctx.beginPath();
      ctx.moveTo(8, 0.4); ctx.lineTo(23, -2.8);
      ctx.moveTo(8, 1.6); ctx.lineTo(24, 5.0);
      ctx.stroke();

      ctx.fillStyle = "rgba(20, 32, 34, 0.42)";
      ctx.beginPath();
      ctx.ellipse(0, 3.2, 9.5, 1.8, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = pal.vInk;
      ctx.beginPath();
      ctx.moveTo(-9, -1.2);
      ctx.quadraticCurveTo(0, 4.2, 9, -1.2);
      ctx.quadraticCurveTo(0, 0.2, -9, -1.2);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = "#FFF5E4";
      ctx.lineWidth = 1.65;
      ctx.beginPath();
      ctx.moveTo(-8.4, -1.0);
      ctx.quadraticCurveTo(-11.6, -4.2, -9.5, -6.0);
      ctx.stroke();

      ctx.strokeStyle = "#FFF5E4";
      ctx.lineWidth = 0.95;
      ctx.beginPath();
      ctx.moveTo(-8.2, -1.2);
      ctx.quadraticCurveTo(-1.5, -2.6, 5.2, -1.4);
      ctx.stroke();

      const lantG = ctx.createRadialGradient(-9.5, -6.0, 0.3, -9.5, -6.0, 5.2);
      lantG.addColorStop(0, "rgba(255, 246, 229, 0.95)");
      lantG.addColorStop(1, "rgba(255, 226, 186, 0)");
      ctx.fillStyle = lantG;
      ctx.beginPath();
      ctx.arc(-9.5, -6.0, 5.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = pal.vInk;
      ctx.beginPath();
      ctx.arc(-3.5, -2.5, 1.5, 0, Math.PI * 2);
      ctx.arc(0, -3.0, 1.6, 0, Math.PI * 2);
      ctx.arc(3.5, -2.2, 1.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = pal.vInk;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(3, -1); ctx.lineTo(11, 3.2);
      ctx.stroke();
      ctx.restore();
    };
    drawSwanBoat(cx - 26, fy + fh * 0.36, 0.96);
    drawSwanBoat(cx + 2, fy + fh * 0.44, 1.06);
    drawSwanBoat(cx + 29, fy + fh * 0.34, 0.90);
    ctx.restore();

    // 4. Đồng bộ ánh sáng nền với Kính & Kệ tủ 3D:
    // Hắt sáng mép kệ 1px: giữa sáng #FFE2BA (opacity 0.35), nhạt dần sang #7DA39D (opacity 0.1) về 2 đầu
    const shelfRimG = ctx.createLinearGradient(0, 0, w, 0);
    shelfRimG.addColorStop(0, "rgba(125, 163, 157, 0.10)");
    shelfRimG.addColorStop(0.5, "rgba(255, 226, 186, 0.35)");
    shelfRimG.addColorStop(1, "rgba(125, 163, 157, 0.10)");
    ctx.fillStyle = shelfRimG;
    ctx.fillRect(0, fy, w, 1.2);

    // Bảo vệ chủ thể phía trước: Vignette mỏng màu #2C4346 ở 4 góc rìa
    const cornerVig = ctx.createRadialGradient(cx, h * 0.48, Math.min(w, h) * 0.34, cx, h * 0.50, Math.max(w, h) * 0.74);
    cornerVig.addColorStop(0, "rgba(44, 67, 70, 0)");
    cornerVig.addColorStop(1, "rgba(44, 67, 70, 0.36)");
    ctx.fillStyle = cornerVig;
    ctx.fillRect(0, 0, w, h);

    return _storeCabinetBgCache(cacheKey, c);
  }
  if (surf === "wizard") {
    // Nội thất 4 Nhà Hogwarts: Gryffindor (dark) · Slytherin (emerald) · Ravenclaw (midnight) · Hufflepuff (light)
    // Mỗi nhà có kiến trúc cửa sổ Gothic, cờ treo 2 bên trụ đá, Chậu Tưởng Ký Pensieve & Logo Gia huy riêng ở trung tâm!
    const houseId = key === "emerald" ? "slytherin" : key === "midnight" ? "ravenclaw" : key === "dark" ? "gryffindor" : "hufflepuff";
    const hc =
      houseId === "slytherin"
        ? {
            name: "SLYTHERIN",
            wallTop: "#05110B", wallMid: "#0C2117", wallBot: "#05100A",
            pillarFill: "#071810", pillarHi: "rgba(182,232,208,0.18)",
            stoneLine: "rgba(164,226,196,0.055)",
            archStroke: "rgba(196,220,228,0.56)", stoneBevel: "rgba(2,8,5,0.78)",
            sky0: "#030D08", sky1: "#0B261A", sky2: "#164832",
            gridStroke: "rgba(176,232,204,0.095)", mullion: "rgba(6,20,14,0.86)",
            starCol: "rgba(214,248,232,0.78)",
            magicRgb: "138,236,186", warmRgb: "38,158,104", coreCol: "rgba(232,255,244,0.92)",
            metalHex: "#C8DCE2", metalHi: "#F0FAFC", metalDark: "#5A7680",
            pri: "#16623C", priDark: "#0A331E", sec: "#D4E6EC",
            bannerA: "#16623C", bannerB: "#C8DCE2",
            fl0: "#04100A", fl1: "#0C2418", fl2: "#030A06",
          }
        : houseId === "ravenclaw"
        ? {
            name: "RAVENCLAW",
            wallTop: "#050B18", wallMid: "#0C1832", wallBot: "#060D1D",
            pillarFill: "#081226", pillarHi: "rgba(186,222,255,0.18)",
            stoneLine: "rgba(180,214,255,0.05)",
            archStroke: "rgba(218,168,94,0.56)", stoneBevel: "rgba(2,5,14,0.78)",
            sky0: "#030714", sky1: "#0C1D42", sky2: "#193870",
            gridStroke: "rgba(170,210,255,0.095)", mullion: "rgba(10,22,46,0.86)",
            starCol: "rgba(228,244,255,0.86)",
            magicRgb: "174,220,255", warmRgb: "92,154,238", coreCol: "rgba(245,252,255,0.92)",
            metalHex: "#D8A256", metalHi: "#FAE0A8", metalDark: "#7C5620",
            pri: "#1C4688", priDark: "#0D244C", sec: "#E2AE62",
            bannerA: "#1C4688", bannerB: "#D8A256",
            fl0: "#050C1C", fl1: "#0F2040", fl2: "#040814",
          }
        : houseId === "hufflepuff"
        ? {
            name: "HUFFLEPUFF",
            wallTop: "#1F180D", wallMid: "#332714", wallBot: "#1B150B",
            pillarFill: "#251D10", pillarHi: "rgba(255,224,116,0.22)",
            stoneLine: "rgba(255,226,128,0.06)",
            archStroke: "rgba(242,190,52,0.62)", stoneBevel: "rgba(14,10,4,0.74)",
            sky0: "#1D160B", sky1: "#423212", sky2: "#7A5B14",
            gridStroke: "rgba(255,224,116,0.10)", mullion: "rgba(24,18,10,0.84)",
            starCol: "rgba(255,244,184,0.72)",
            magicRgb: "255,218,86", warmRgb: "226,164,28", coreCol: "rgba(255,252,226,0.94)",
            metalHex: "#F0BC32", metalHi: "#FFF2AE", metalDark: "#8A6208",
            pri: "#EAB422", priDark: "#9E7208", sec: "#221D15",
            bannerA: "#E8B020", bannerB: "#1F1A13",
            fl0: "#19130A", fl1: "#2D2312", fl2: "#130E07",
          }
        : {
            name: "GRYFFINDOR",
            wallTop: "#160709", wallMid: "#280C10", wallBot: "#150608",
            pillarFill: "#1E090C", pillarHi: "rgba(255,212,118,0.18)",
            stoneLine: "rgba(255,216,142,0.05)",
            archStroke: "rgba(240,192,76,0.58)", stoneBevel: "rgba(10,2,3,0.78)",
            sky0: "#140609", sky1: "#3C0E14", sky2: "#6E1A1E",
            gridStroke: "rgba(255,216,134,0.095)", mullion: "rgba(24,7,9,0.86)",
            starCol: "rgba(255,238,186,0.74)",
            magicRgb: "255,204,96", warmRgb: "212,72,54", coreCol: "rgba(255,250,224,0.94)",
            metalHex: "#ECC048", metalHi: "#FFF1B2", metalDark: "#8C6014",
            pri: "#9E1C22", priDark: "#5A0D11", sec: "#F2C652",
            bannerA: "#9E1C22", bannerB: "#F0C24A",
            fl0: "#140608", fl1: "#280D11", fl2: "#0E0406",
          };

    // 1. Nền tường đá lâu đài mang sắc thái riêng của Nhà
    const wg = ctx.createLinearGradient(0, 0, 0, fy);
    wg.addColorStop(0, hc.wallTop);
    wg.addColorStop(0.55, hc.wallMid);
    wg.addColorStop(1, hc.wallBot);
    ctx.fillStyle = wg;
    ctx.fillRect(0, 0, w, fy);

    ctx.strokeStyle = hc.stoneLine;
    ctx.lineWidth = 1;
    for (let y = 26; y < fy; y += 26) {
      ctx.beginPath();
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(w, y + 0.5);
      ctx.stroke();
      const rowOff = (Math.floor(y / 26) % 2) * 28;
      for (let x = rowOff; x < w; x += 56) {
        ctx.beginPath();
        ctx.moveTo(x + 0.5, y);
        ctx.lineTo(x + 0.5, y + 26);
        ctx.stroke();
      }
    }

    // 2. Cửa sổ Vòm Nhọn Gothic ở trung tâm
    const tracePointedArch = (acx, topY, halfW, botY) => {
      const springY = topY + Math.min((botY - topY) * 0.44, halfW * 0.96);
      ctx.beginPath();
      ctx.moveTo(acx - halfW, botY);
      ctx.lineTo(acx - halfW, springY);
      ctx.quadraticCurveTo(acx - halfW, topY + (springY - topY) * 0.24, acx, topY);
      ctx.quadraticCurveTo(acx + halfW, topY + (springY - topY) * 0.24, acx + halfW, springY);
      ctx.lineTo(acx + halfW, botY);
      ctx.closePath();
    };

    const archHW = Math.min(w * 0.39, 256);
    const archTop = 14;
    ctx.save();
    tracePointedArch(w * 0.5, archTop, archHW, fy);
    const skyG = ctx.createLinearGradient(0, archTop, 0, fy);
    skyG.addColorStop(0, hc.sky0);
    skyG.addColorStop(0.52, hc.sky1);
    skyG.addColorStop(1, hc.sky2);
    ctx.fillStyle = skyG;
    ctx.fill();

    ctx.save();
    ctx.clip();

    // Bụi sao / ánh sáng hồ ngầm bên trong khung cửa sổ
    let seed = 0x484f4757 ^ houseId.charCodeAt(0);
    const starCnt = houseId === "ravenclaw" ? 68 : 44;
    for (let i = 0; i < starCnt; i++) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const sx = (w * 0.5 - archHW) + ((seed % 1000) / 1000) * (archHW * 2);
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const sy = archTop + 10 + ((seed % 1000) / 1000) * (fy * 0.68);
      const sr = i % 6 === 0 ? 1.45 : i % 3 === 0 ? 1.0 : 0.65;
      ctx.fillStyle = hc.starCol;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Lưới ô kính chì hình thoi tinh xảo
    ctx.strokeStyle = hc.gridStroke;
    ctx.lineWidth = 0.75;
    const diaStep = 18;
    for (let d = -fy; d < archHW * 2 + fy; d += diaStep) {
      ctx.beginPath();
      ctx.moveTo(w * 0.5 - archHW + d, archTop);
      ctx.lineTo(w * 0.5 - archHW + d - fy * 0.65, fy);
      ctx.moveTo(w * 0.5 - archHW + d, archTop);
      ctx.lineTo(w * 0.5 - archHW + d + fy * 0.65, fy);
      ctx.stroke();
    }

    // Thanh chia ô kính Gothic hai bên (chừa thoáng chính giữa để đặt Gia Huy Nhà Hogwarts thật nổi bật!)
    ctx.strokeStyle = hc.mullion;
    ctx.lineWidth = 3.0;
    const sideMullions = [w * 0.5 - archHW * 0.56, w * 0.5 + archHW * 0.56];
    sideMullions.forEach((mx) => {
      ctx.beginPath();
      ctx.moveTo(mx, archTop + 26);
      ctx.lineTo(mx, fy);
      ctx.stroke();
    });
    [fy * 0.80].forEach((ty) => {
      ctx.beginPath();
      ctx.moveTo(w * 0.5 - archHW, ty);
      ctx.lineTo(w * 0.5 + archHW, ty);
      ctx.stroke();
    });
    ctx.strokeStyle = hc.archStroke;
    ctx.lineWidth = 0.8;
    sideMullions.forEach((mx) => {
      ctx.beginPath();
      ctx.moveTo(mx, archTop + 26);
      ctx.lineTo(mx, fy);
      ctx.stroke();
    });
    ctx.restore();

    // Viền đá & kim loại quanh vòm nhọn
    ctx.strokeStyle = hc.stoneBevel;
    ctx.lineWidth = 5.5;
    ctx.stroke();
    ctx.strokeStyle = hc.archStroke;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    tracePointedArch(w * 0.5, archTop + 8, archHW - 8, fy);
    ctx.strokeStyle = hc.archStroke;
    ctx.lineWidth = 0.85;
    ctx.stroke();
    ctx.restore();

    // 3. Hai trụ cột đá Gothic + Cờ treo màu sắc đặc trưng của từng Nhà ở 2 bên tủ kính!
    const pilW = Math.max(16, Math.round(w * 0.055));
    ctx.fillStyle = hc.pillarFill;
    ctx.fillRect(0, 0, pilW, fy);
    ctx.fillRect(w - pilW, 0, pilW, fy);
    ctx.fillStyle = hc.pillarHi;
    ctx.fillRect(pilW - 2, 0, 2, fy);
    ctx.fillRect(w - pilW, 0, 2, fy);
    ctx.fillStyle = hc.metalHex;
    ctx.globalAlpha = 0.48;
    ctx.fillRect(0, 26, pilW, 2);
    ctx.fillRect(w - pilW, 26, pilW, 2);
    ctx.fillRect(0, fy - 14, pilW, 2);
    ctx.fillRect(w - pilW, fy - 14, pilW, 2);
    ctx.globalAlpha = 1;

    // Cờ phướn đuôi én 2 bên trái/phải mang 2 sọc màu chuẩn Nhà
    const drawSideBanner = (bx, bw, bh) => {
      ctx.save();
      ctx.translate(bx, 22);
      // Thanh treo đồng
      ctx.fillStyle = hc.metalHex;
      ctx.fillRect(-bw * 0.62, -2.5, bw * 1.24, 3);
      // Thân cờ đuôi én
      ctx.beginPath();
      ctx.moveTo(-bw * 0.5, 0);
      ctx.lineTo(bw * 0.5, 0);
      ctx.lineTo(bw * 0.5, bh);
      ctx.lineTo(0, bh - 12);
      ctx.lineTo(-bw * 0.5, bh);
      ctx.closePath();
      ctx.fillStyle = hc.bannerA;
      ctx.fill();
      // 2 sọc màu phụ dọc thân cờ
      ctx.save();
      ctx.clip();
      ctx.fillStyle = hc.bannerB;
      ctx.globalAlpha = 0.88;
      ctx.fillRect(-bw * 0.28, 0, bw * 0.14, bh);
      ctx.fillRect(bw * 0.14, 0, bw * 0.14, bh);
      // Bóng gấp nếp vải tinh tế
      const foldG = ctx.createLinearGradient(-bw * 0.5, 0, bw * 0.5, 0);
      foldG.addColorStop(0, "rgba(0,0,0,0.28)");
      foldG.addColorStop(0.5, "rgba(255,255,255,0.08)");
      foldG.addColorStop(1, "rgba(0,0,0,0.34)");
      ctx.globalAlpha = 1;
      ctx.fillStyle = foldG;
      ctx.fillRect(-bw * 0.5, 0, bw, bh);
      ctx.restore();
      // Viền chỉ kim loại
      ctx.strokeStyle = hc.metalHex;
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.restore();
    };
    const banW = Math.max(18, Math.min(34, Math.round(w * 0.056)));
    const banH = Math.min(138, Math.round(fy * 0.42));
    const banOff = Math.max(pilW + banW * 0.72, Math.round((w * 0.5 - archHW) * 0.52));
    if (w >= 340) {
      drawSideBanner(banOff, banW, banH);
      drawSideBanner(w - banOff, banW, banH);
    }

    // 4. LOGO GIA HUY NHÀ HOGWARTS (KHIÊN + LINH VẬT + CUỘN TÊN NHÀ) NGAY CHÍNH GIỮA TỦ KÍNH!
    const drawHogwartsHouseCrest = (ccx, ccy, sc) => {
      ctx.save();
      ctx.translate(ccx, ccy);
      ctx.scale(sc, sc);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      // Hào quang nền dịu sau tấm khiên
      const haloG = ctx.createRadialGradient(0, -4, 8, 0, -4, 78);
      haloG.addColorStop(0, `rgba(${hc.magicRgb}, 0.28)`);
      haloG.addColorStop(0.55, `rgba(${hc.warmRgb}, 0.12)`);
      haloG.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = haloG;
      ctx.beginPath();
      ctx.arc(0, -4, 78, 0, Math.PI * 2);
      ctx.fill();

      // Vòng hoa văn tròn mảnh bao quanh khiên
      ctx.strokeStyle = hc.archStroke;
      ctx.lineWidth = 1.0;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.arc(0, -4, 58, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Hình dáng Khiên Gia Huy (Heater Shield)
      const traceShield = (inset = 0) => {
        const hw = 42 - inset;
        const topY = -50 + inset;
        const midY = -6;
        const botY = 46 - inset * 1.25;
        ctx.beginPath();
        ctx.moveTo(0, topY - 4 + inset * 0.4);
        ctx.quadraticCurveTo(hw * 0.55, topY + 2, hw, topY + 6);
        ctx.lineTo(hw, midY);
        ctx.quadraticCurveTo(hw, botY - 12, 0, botY);
        ctx.quadraticCurveTo(-hw, botY - 12, -hw, midY);
        ctx.lineTo(-hw, topY + 6);
        ctx.quadraticCurveTo(-hw * 0.55, topY + 2, 0, topY - 4 + inset * 0.4);
        ctx.closePath();
      };

      // Bóng đổ sau khiên
      ctx.save();
      ctx.translate(0, 4);
      traceShield(0);
      ctx.fillStyle = "rgba(0,0,0,0.48)";
      ctx.fill();
      ctx.restore();

      // Nền khiên theo màu nhà + sọc huy hiệu chéo subtle
      ctx.save();
      traceShield(0);
      const shG = ctx.createLinearGradient(-42, -52, 42, 46);
      shG.addColorStop(0, hc.pri);
      shG.addColorStop(0.55, hc.priDark);
      shG.addColorStop(1, hc.priDark);
      ctx.fillStyle = shG;
      ctx.fill();

      ctx.clip();
      // Họa tiết chia 4 phần / sọc chéo quý tộc trong lòng khiên
      ctx.fillStyle = houseId === "hufflepuff" ? "rgba(30,24,16,0.16)" : "rgba(255,255,255,0.065)";
      ctx.fillRect(0, -56, 46, 52);
      ctx.fillRect(-46, -4, 46, 56);
      ctx.fillStyle = "rgba(0,0,0,0.16)";
      ctx.beginPath();
      ctx.moveTo(-44, -52); ctx.lineTo(44, -52); ctx.lineTo(44, -36); ctx.lineTo(-44, -14); ctx.closePath();
      ctx.fill();

      // LINH VẬT CHÍNH CỦA TỪNG NHÀ (VECTOR SẮC NÉT, ĐỘ TƯƠNG PHẢN CAO!)
      if (houseId === "gryffindor") {
        // SƯ TỬ GRYFFINDOR (Vàng kim rực rỡ + Vương miện nhỏ)
        ctx.fillStyle = hc.metalHex;
        ctx.strokeStyle = "#3E080B";
        ctx.lineWidth = 1.6;
        // Bờm sư tử tỏa hào quang 12 cánh
        ctx.beginPath();
        const manePts = 14;
        for (let i = 0; i < manePts * 2; i++) {
          const ang = -Math.PI * 0.5 + (i * Math.PI) / manePts;
          const rad = i % 2 === 0 ? 29 : 21.5;
          const mx = Math.cos(ang) * rad;
          const my = -4 + Math.sin(ang) * rad * 1.04;
          if (i === 0) ctx.moveTo(mx, my);
          else ctx.lineTo(mx, my);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Khuôn mặt sư tử uy nghi
        ctx.fillStyle = hc.metalHi;
        ctx.beginPath();
        ctx.moveTo(-14, -13);
        ctx.quadraticCurveTo(0, -21, 14, -13);
        ctx.lineTo(12, 5);
        ctx.quadraticCurveTo(0, 16, -12, 5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Tai tròn
        ctx.fillStyle = hc.metalHex;
        ctx.beginPath();
        ctx.arc(-13, -15, 4.2, 0, Math.PI * 2);
        ctx.arc(13, -15, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Mắt sắc, mũi tam giác & bộ ria oai vệ
        ctx.fillStyle = "#48090D";
        ctx.beginPath();
        ctx.moveTo(-10, -7); ctx.lineTo(-3.5, -4.5); ctx.lineTo(-9, -3); ctx.closePath();
        ctx.moveTo(10, -7); ctx.lineTo(3.5, -4.5); ctx.lineTo(9, -3); ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-4.5, 1); ctx.lineTo(4.5, 1); ctx.lineTo(0, 6.5); ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "#48090D";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, 6.5); ctx.lineTo(0, 9.5);
        ctx.moveTo(-6, 9.5); ctx.quadraticCurveTo(0, 13.5, 6, 9.5);
        ctx.stroke();

        // Vương miện 3 đỉnh trên đầu sư tử
        ctx.fillStyle = hc.metalHi;
        ctx.strokeStyle = "#48090D";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(-10, -27); ctx.lineTo(-8, -35); ctx.lineTo(-3, -30);
        ctx.lineTo(0, -37); ctx.lineTo(3, -30); ctx.lineTo(8, -35); ctx.lineTo(10, -27);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (houseId === "slytherin") {
        // MÃNG XÀ SLYTHERIN (Bạc sáng uốn chữ S uyển chuyển + lưỡi chẻ đôi)
        const traceSnakeBody = () => {
          ctx.beginPath();
          ctx.moveTo(11, -28);
          ctx.bezierCurveTo(-10, -36, -24, -22, -18, -10);
          ctx.bezierCurveTo(-12, 2, 20, -2, 19, 13);
          ctx.bezierCurveTo(18, 28, -6, 33, -16, 25);
          ctx.bezierCurveTo(-22, 20, -20, 12, -12, 13);
        };
        traceSnakeBody();
        ctx.strokeStyle = "#04180D";
        ctx.lineWidth = 13.5;
        ctx.stroke();

        const snG = ctx.createLinearGradient(-22, -32, 22, 30);
        snG.addColorStop(0, "#F4FCFE");
        snG.addColorStop(0.5, "#C2D8E0");
        snG.addColorStop(1, "#7F9EA8");
        traceSnakeBody();
        ctx.strokeStyle = snG;
        ctx.lineWidth = 9.2;
        ctx.stroke();

        // Sống lưng ánh bạc
        traceSnakeBody();
        ctx.strokeStyle = "rgba(255,255,255,0.72)";
        ctx.lineWidth = 1.8;
        ctx.stroke();

        // Vảy bụng rắn mảnh dọc đường cong
        ctx.strokeStyle = "rgba(8,38,22,0.42)";
        ctx.lineWidth = 1.1;
        [[-15, -17], [-6, -7], [8, -1], [15, 11], [6, 22], [-7, 25]].forEach(([vx, vy]) => {
          ctx.beginPath();
          ctx.moveTo(vx - 3, vy - 1.5);
          ctx.lineTo(vx + 3, vy + 1.5);
          ctx.stroke();
        });

        // Đầu rắn sắc sảo hướng sang phải + mắt lục bảo + lưỡi chẻ đôi
        ctx.fillStyle = "#EEF9FC";
        ctx.strokeStyle = "#04180D";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(5, -33);
        ctx.lineTo(22, -29);
        ctx.lineTo(18, -20);
        ctx.lineTo(5, -22);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#18C972";
        ctx.beginPath();
        ctx.arc(14.5, -27.5, 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#9AF8CA";
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(22, -25.5); ctx.lineTo(29, -26.5);
        ctx.moveTo(26, -26); ctx.lineTo(30, -29.5);
        ctx.moveTo(26, -26); ctx.lineTo(30, -23);
        ctx.stroke();
      } else if (houseId === "ravenclaw") {
        // ĐẠI BÀNG RAVENCLAW (Đồng ánh kim sải rộng đôi cánh & đuôi quạt)
        const egG = ctx.createLinearGradient(-32, -32, 32, 32);
        egG.addColorStop(0, "#FCE2A8");
        egG.addColorStop(0.5, "#DFA856");
        egG.addColorStop(1, "#9A6B28");
        ctx.fillStyle = egG;
        ctx.strokeStyle = "#091732";
        ctx.lineWidth = 1.5;

        // Cánh trái & cánh phải sải rộng 3 tầng lông
        ctx.beginPath();
        ctx.moveTo(0, -14);
        ctx.quadraticCurveTo(-14, -28, -32, -22);
        ctx.lineTo(-27, -12);
        ctx.lineTo(-31, -6);
        ctx.lineTo(-23, -1);
        ctx.lineTo(-26, 6);
        ctx.quadraticCurveTo(-15, 7, -7, 1);
        // Đuôi quạt 3 mũi
        ctx.lineTo(-10, 22);
        ctx.lineTo(-15, 29);
        ctx.lineTo(-5, 26);
        ctx.lineTo(0, 34);
        ctx.lineTo(5, 26);
        ctx.lineTo(15, 29);
        ctx.lineTo(10, 22);
        ctx.lineTo(7, 1);
        ctx.quadraticCurveTo(15, 7, 26, 6);
        ctx.lineTo(23, -1);
        ctx.lineTo(31, -6);
        ctx.lineTo(27, -12);
        ctx.lineTo(32, -22);
        ctx.quadraticCurveTo(14, -28, 0, -14);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Đầu đại bàng & mỏ quặp hướng phải
        ctx.fillStyle = "#FFF0C6";
        ctx.beginPath();
        ctx.moveTo(-5, -13);
        ctx.quadraticCurveTo(-3, -29, 7, -26);
        ctx.lineTo(14, -21);
        ctx.lineTo(7, -18);
        ctx.lineTo(6, -11);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#091732";
        ctx.beginPath();
        ctx.arc(4.5, -22.5, 1.5, 0, Math.PI * 2);
        ctx.fill();

        // Gân lông cánh sắc nét
        ctx.strokeStyle = "#091732";
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(-25, -15); ctx.lineTo(-10, -8);
        ctx.moveTo(-22, -6); ctx.lineTo(-9, -3);
        ctx.moveTo(25, -15); ctx.lineTo(10, -8);
        ctx.moveTo(22, -6); ctx.lineTo(9, -3);
        ctx.stroke();
      } else {
        // LỬNG HUFFLEPUFF (Sọc đen-trắng đặc trưng trên nền vàng mật ong!)
        // 2 tai tròn đen viền kem
        ctx.fillStyle = "#1E1912";
        ctx.strokeStyle = "#14100B";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(-18, -22, 7.5, 0, Math.PI * 2);
        ctx.arc(18, -22, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#FFF7DC";
        ctx.beginPath();
        ctx.arc(-18, -22, 3.6, 0, Math.PI * 2);
        ctx.arc(18, -22, 3.6, 0, Math.PI * 2);
        ctx.fill();

        // Mặt lửng hình thuôn vững chãi màu trắng kem
        ctx.fillStyle = "#FFF7DF";
        ctx.strokeStyle = "#1C1711";
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(-22, -10);
        ctx.bezierCurveTo(-22, -26, -12, -30, 0, -30);
        ctx.bezierCurveTo(12, -30, 22, -26, 22, -10);
        ctx.bezierCurveTo(22, 10, 12, 23, 0, 28);
        ctx.bezierCurveTo(-12, 23, -22, 10, -22, -10);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // 2 dải sọc đen huyền thoại chạy dọc 2 bên mặt Lửng
        ctx.fillStyle = "#1E1912";
        ctx.beginPath();
        ctx.moveTo(-18, -20);
        ctx.quadraticCurveTo(-8, -20, -6.5, -4);
        ctx.quadraticCurveTo(-7, 10, -11, 16);
        ctx.quadraticCurveTo(-20, 7, -21, -9);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(18, -20);
        ctx.quadraticCurveTo(8, -20, 6.5, -4);
        ctx.quadraticCurveTo(7, 10, 11, 16);
        ctx.quadraticCurveTo(20, 7, 21, -9);
        ctx.closePath();
        ctx.fill();

        // Đôi mắt ánh vàng sáng tinh anh + mũi đen tròn
        ctx.fillStyle = "#FFE06A";
        ctx.beginPath();
        ctx.arc(-12.2, -5.5, 2.5, 0, Math.PI * 2);
        ctx.arc(12.2, -5.5, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#1A150F";
        ctx.beginPath();
        ctx.ellipse(0, 14.5, 7.5, 5.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.38)";
        ctx.beginPath();
        ctx.ellipse(0, 12.8, 3.0, 1.3, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Khung viền kim loại 2 lớp quanh tấm khiên
      traceShield(0);
      ctx.strokeStyle = hc.metalDark;
      ctx.lineWidth = 4.2;
      ctx.stroke();
      ctx.strokeStyle = hc.metalHex;
      ctx.lineWidth = 2.2;
      ctx.stroke();

      traceShield(3.8);
      ctx.strokeStyle = hc.metalHi;
      ctx.globalAlpha = 0.52;
      ctx.lineWidth = 0.9;
      ctx.stroke();
      ctx.globalAlpha = 1;

      // Dải ruy-băng cuộn ghi TÊN NHÀ dưới chân khiên (GRYFFINDOR / SLYTHERIN / RAVENCLAW / HUFFLEPUFF)
      const rbY = 53;
      const rbW = 54;
      const rbH = 15;
      // 2 đuôi cuộn phía sau
      ctx.fillStyle = hc.priDark;
      ctx.strokeStyle = hc.metalHex;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-rbW - 8, rbY - 1); ctx.lineTo(-rbW + 4, rbY - 1); ctx.lineTo(-rbW + 4, rbY + rbH + 3);
      ctx.lineTo(-rbW - 8, rbY + rbH + 3); ctx.lineTo(-rbW - 3, rbY + rbH * 0.5 + 1); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(rbW + 8, rbY - 1); ctx.lineTo(rbW - 4, rbY - 1); ctx.lineTo(rbW - 4, rbY + rbH + 3);
      ctx.lineTo(rbW + 8, rbY + rbH + 3); ctx.lineTo(rbW + 3, rbY + rbH * 0.5 + 1); ctx.closePath();
      ctx.fill(); ctx.stroke();

      // Thân ruy-băng chính
      ctx.fillStyle = houseId === "hufflepuff" ? "#211B13" : hc.priDark;
      ctx.beginPath();
      ctx.roundRect(-rbW, rbY - 4, rbW * 2, rbH, 3);
      ctx.fill();
      ctx.strokeStyle = hc.metalHex;
      ctx.lineWidth = 1.3;
      ctx.stroke();

      ctx.fillStyle = hc.metalHi;
      ctx.font = '700 9.6px "Cormorant Garamond", Georgia, serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(hc.name, 0, rbY + 3.8);

      ctx.restore();
    };

    const crestSc = Math.min(w / 320, fy / 295, 1.28);
    drawHogwartsHouseCrest(w * 0.5, fy * 0.45, crestSc);

    // 5. BLEND ÁNH SÁNG PHÉP THUẬT 3 LỚP TỪ ĐỈNH TỦ (THEO MÀU NHÀ)
    ctx.save();
    ctx.scale(1.32, 1.0);
    const lx = (w * 0.5) / 1.32;
    const outerLight = ctx.createRadialGradient(lx, -8, 10, lx, 16, Math.max(w * 0.64, fy * 0.96));
    outerLight.addColorStop(0, `rgba(${hc.magicRgb}, 0.40)`);
    outerLight.addColorStop(0.24, `rgba(${hc.magicRgb}, 0.21)`);
    outerLight.addColorStop(0.52, `rgba(${hc.warmRgb}, 0.10)`);
    outerLight.addColorStop(0.80, `rgba(${hc.warmRgb}, 0.028)`);
    outerLight.addColorStop(1, `rgba(${hc.warmRgb}, 0)`);
    ctx.fillStyle = outerLight;
    ctx.fillRect(0, 0, w, fy);
    ctx.restore();

    ctx.save();
    ctx.translate(w * 0.5, 4);
    ctx.scale(1.22, 0.26);
    const midLightR = Math.min(w * 0.46, 360);
    const midLight = ctx.createRadialGradient(0, 0, 4, 0, 0, midLightR);
    midLight.addColorStop(0, hc.coreCol);
    midLight.addColorStop(0.38, `rgba(${hc.magicRgb}, 0.28)`);
    midLight.addColorStop(0.75, `rgba(${hc.warmRgb}, 0.08)`);
    midLight.addColorStop(1, `rgba(${hc.warmRgb}, 0)`);
    ctx.fillStyle = midLight;
    ctx.beginPath();
    ctx.arc(0, 0, midLightR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(w * 0.5, 2.5);
    ctx.scale(1.0, 0.045);
    const coreLightR = Math.min(w * 0.44, 320);
    const coreLight = ctx.createRadialGradient(0, 0, 6, 0, 0, coreLightR);
    coreLight.addColorStop(0, hc.coreCol);
    coreLight.addColorStop(0.45, `rgba(${hc.magicRgb}, 0.58)`);
    coreLight.addColorStop(0.82, `rgba(${hc.warmRgb}, 0.15)`);
    coreLight.addColorStop(1, `rgba(${hc.warmRgb}, 0)`);
    ctx.fillStyle = coreLight;
    ctx.beginPath();
    ctx.arc(0, 0, coreLightR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Vignette tối 4 góc
    const vig = ctx.createRadialGradient(w * 0.5, fy * 0.46, 26, w * 0.5, fy * 0.48, Math.max(w * 0.64, fy * 0.76));
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(0.62, "rgba(0,0,0,0.08)");
    vig.addColorStop(1, "rgba(4,2,2,0.58)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, fy);

    // 6. SÀN ĐÁ LÂU ĐÀI & CHẬU TƯỞNG KÝ (PENSIEVE) PHÁT SƯƠNG PHÉP THUẬT THEO MÀU NHÀ
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, fy, w, fh);
    ctx.clip();

    const flG = ctx.createLinearGradient(0, fy, 0, h);
    flG.addColorStop(0, hc.fl0);
    flG.addColorStop(0.48, hc.fl1);
    flG.addColorStop(1, hc.fl2);
    ctx.fillStyle = flG;
    ctx.fillRect(0, fy, w, fh);

    ctx.strokeStyle = hc.gridStroke;
    ctx.lineWidth = 1;
    const vpX = w * 0.5, vpY = fy - fh * 1.6;
    for (let i = -4; i <= 4; i++) {
      const bx = vpX + i * (w / 5.5);
      const tx = vpX + (bx - vpX) * ((fy - vpY) / (h - vpY));
      ctx.beginPath();
      ctx.moveTo(tx, fy);
      ctx.lineTo(bx, h);
      ctx.stroke();
    }

    const px = w * 0.5;
    const py = fy + fh * 0.54;
    const prx = Math.min(w * 0.40, 185);
    const pry = fh * 0.36;

    ctx.save();
    ctx.translate(px, py);
    ctx.scale(1, pry / prx);
    const penGlow = ctx.createRadialGradient(0, 0, 6, 0, 0, prx * 1.18);
    penGlow.addColorStop(0, `rgba(${hc.magicRgb}, 0.56)`);
    penGlow.addColorStop(0.45, `rgba(${hc.magicRgb}, 0.24)`);
    penGlow.addColorStop(1, `rgba(${hc.magicRgb}, 0)`);
    ctx.fillStyle = penGlow;
    ctx.beginPath();
    ctx.arc(0, 0, prx * 1.18, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = hc.metalHex;
    ctx.globalAlpha = 0.88;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, prx * 0.86, 0, Math.PI * 2);
    ctx.stroke();

    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(0, 0, prx * 0.66, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < 16; i++) {
      const a = (Math.PI * 2 * i) / 16;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * prx * 0.69, Math.sin(a) * prx * 0.69);
      ctx.lineTo(Math.cos(a) * prx * 0.83, Math.sin(a) * prx * 0.83);
      ctx.stroke();
    }
    ctx.restore();
    ctx.restore();

    ctx.fillStyle = hc.metalHex;
    ctx.globalAlpha = 0.55;
    ctx.fillRect(0, fy, w, 1.5);
    ctx.globalAlpha = 1;

    // Luồng sương phép thuật hắt mềm từ Chậu Tưởng Ký lên cụm quà 3D
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(px - prx * 0.70, py - 2);
    ctx.lineTo(px + prx * 0.70, py - 2);
    ctx.lineTo(w * 0.82, fy * 0.24);
    ctx.lineTo(w * 0.18, fy * 0.24);
    ctx.closePath();
    const penBeam = ctx.createLinearGradient(0, py, 0, fy * 0.24);
    penBeam.addColorStop(0, `rgba(${hc.magicRgb}, 0.28)`);
    penBeam.addColorStop(0.45, `rgba(${hc.magicRgb}, 0.10)`);
    penBeam.addColorStop(1, `rgba(${hc.magicRgb}, 0)`);
    ctx.fillStyle = penBeam;
    ctx.fill();
    ctx.restore();

    return _storeCabinetBgCache(cacheKey, c);
  }


  // =========================================================================
  // 0D. PHONG CÁCH CHIIKAWA v142 — HỆ LAI (RESPONSIVE NAGANO CANVAS + RGBA SPRITE ATLAS)
  //     - Nền trời, mây, đồi cỏ, suối và đường đất tự co giãn mượt theo mọi khung iPhone & PC
  //     - Vật thể chính (nhà nấm hồng, cây + hàng rào, pudding, pancake, cây hoa đào, cầu gỗ, đá,
  //       hang đá Hachiware có đệm/thùng/guitar, trăng & mây) nạp từ 1 file chiikawa-props.webp duy nhất
  //     - Mã màu trời & đồi khóa khớp 100% theo màu gốc tranh Nagano để chân vật thể hòa liền không lộ viền!
  // =========================================================================
  if (surf === "chiikawa") {
    const cx = w * 0.5;
    const isCkDark = isDark || isMid;
    const isCkSand = key === "sand";
    const isCkIce = key === "ice";
    const isWide = w >= 540;
    const propAtlas = ensureChiikawaPropsLoaded();

    let rngSeed = (isCkDark ? 0x48414348 : isCkSand ? 0x55534147 : isCkIce ? 0x4d4f4d4f : 0x43484949) ^ (w * 37 + h * 19);
    const rand = () => {
      rngSeed = (rngSeed + 0x6D2B79F5) >>> 0;
      let t = Math.imul(rngSeed ^ (rngSeed >>> 15), 1 | rngSeed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const jit = (amt = 1.0) => (rand() - 0.5) * 2 * amt;

    // Helper: vẽ 1 sprite từ chiikawa-props.webp (dx, dy là tâm đáy hoặc neo linh hoạt)
    const drawProp = (name, x, y, drawW, drawH, alpha = 1.0, flipX = false) => {
      if (!propAtlas) return false;
      const r = CHIIKAWA_PROPS_RECTS[name];
      if (!r) return false;
      ctx.save();
      ctx.globalAlpha = alpha;
      if (flipX) {
        ctx.translate(x + drawW, y);
        ctx.scale(-1, 1);
        ctx.drawImage(propAtlas, r[0], r[1], r[2], r[3], 0, 0, drawW, drawH);
      } else {
        ctx.drawImage(propAtlas, r[0], r[1], r[2], r[3], x, y, drawW, drawH);
      }
      ctx.restore();
      return true;
    };

    // Helper: Nét đồi mượt kèm đường viền chì hơi run nhẹ đặc trưng Nagano
    const fillNaganoHill = (yFn, fillStyle, strokeCol, strokeW = 1.15) => {
      const steps = Math.max(44, Math.round(w / 9));
      const pts = [];
      for (let i = 0; i <= steps; i++) {
        const px = (i / steps) * (w + 6) - 3;
        const wobble = Math.sin(i * 1.7 + 0.4) * 0.45 + Math.cos(i * 3.1) * 0.25;
        pts.push([px, yFn(px) + wobble]);
      }
      ctx.beginPath();
      ctx.moveTo(-4, h + 4);
      for (let i = 0; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.lineTo(w + 4, h + 4);
      ctx.closePath();
      ctx.fillStyle = fillStyle;
      ctx.fill();

      if (strokeCol) {
        ctx.save();
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = strokeW;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        for (let i = 0; i < pts.length; i++) {
          if (i === 0) ctx.moveTo(pts[i][0], pts[i][1]);
          else ctx.lineTo(pts[i][0], pts[i][1]);
        }
        ctx.stroke();
        ctx.restore();
      }
    };

    // Helper: Vệt màu nước/sáp loang cực nhẹ kiểu tranh Nagano (tạo chiều sâu mềm, không hạt nhiễu)
    const washSoft = (x, y, rx0, ry0, col, rot = 0) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      const g = ctx.createRadialGradient(0, 0, Math.min(rx0, ry0) * 0.1, 0, 0, Math.max(rx0, ry0));
      g.addColorStop(0, col);
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.scale(rx0 / Math.max(1, Math.max(rx0, ry0)), ry0 / Math.max(1, Math.max(rx0, ry0)));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(rx0, ry0), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    // Helper: Khóm cỏ nhỏ 3 nét mực mảnh đặc trưng tranh Nagano
    const drawNaganoTuft = (gx, gy, scG, col) => {
      ctx.save();
      ctx.translate(gx, gy);
      ctx.scale(scG, scG);
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.05;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-2.6, 0); ctx.lineTo(-4.0 + jit(0.5), -4.2);
      ctx.moveTo(0, 0); ctx.lineTo(jit(0.6), -5.4);
      ctx.moveTo(2.4, 0); ctx.lineTo(4.0 + jit(0.5), -3.8);
      ctx.stroke();
      ctx.restore();
    };

    // Helper: Bông hoa dại 5 cánh tròn viền mực mảnh Nagano
    const drawNaganoFlower = (fx, fy0, scF, petalCol, centerCol, inkCol) => {
      ctx.save();
      ctx.translate(fx, fy0);
      ctx.scale(scF, scF);
      // Cọng nhỏ
      ctx.strokeStyle = inkCol;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(0, 2); ctx.quadraticCurveTo(jit(1.0), 5.5, 0, 8.2);
      ctx.stroke();
      // 5 cánh tròn
      ctx.fillStyle = petalCol;
      ctx.strokeStyle = inkCol;
      ctx.lineWidth = 0.85;
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5 - Math.PI * 0.5;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 2.5, Math.sin(a) * 2.5, 1.75, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = centerCol;
      ctx.beginPath();
      ctx.arc(0, 0, 1.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    // Helper: Mây đêm mềm không viền nét gắt cho Hachiware
    const drawNightCloud = (cx0, cy0, scC, flip = 1) => {
      ctx.save();
      ctx.translate(cx0, cy0);
      ctx.scale(scC * flip, scC);
      const puffs = [[-22, 6, 18, 12], [-4, -4, 22, 16], [16, 4, 17, 12], [28, 9, 11, 7], [-34, 9, 11, 7]];
      ctx.fillStyle = "rgba(92, 118, 152, 0.52)";
      puffs.forEach(([px, py, rx0, ry0]) => {
        ctx.beginPath(); ctx.ellipse(px, py, rx0, ry0, 0, 0, Math.PI * 2); ctx.fill();
      });
      ctx.fillStyle = "rgba(124, 152, 188, 0.34)";
      [[-6, -7, 15, 10], [12, 0, 11, 8], [-20, 3, 12, 7]].forEach(([px, py, rx0, ry0]) => {
        ctx.beginPath(); ctx.ellipse(px, py, rx0, ry0, 0, 0, Math.PI * 2); ctx.fill();
      });
      ctx.strokeStyle = "rgba(38, 54, 78, 0.45)";
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.arc(-4, -4, 18, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
      ctx.restore();
    };

    // Tỷ lệ co giãn vật thể thông minh: giữ đẹp cân đối trên cả iPhone 368x376 lẫn PC 900x460
    const unit = Math.min(h, w * 1.05);

    if (isCkDark) {
      // =====================================================================
      // 4. HACHIWARE (dark / midnight) — ĐÊM SAO TRĂNG & HANG ĐÁ HACHIWARE
      // =====================================================================
      const skyG = ctx.createLinearGradient(0, 0, 0, h * 0.78);
      skyG.addColorStop(0, "#152033");
      skyG.addColorStop(0.36, "#233654");
      skyG.addColorStop(0.74, "#3B587A");
      skyG.addColorStop(1, "#4E6D8C");
      ctx.fillStyle = skyG;
      ctx.fillRect(0, 0, w, h);

      // Sao nhỏ li ti kiểu Nagano
      for (let i = 0; i < 42; i++) {
        const sx = 12 + rand() * (w - 24);
        const sy = 10 + rand() * (h * 0.52);
        const sr = i % 9 === 0 ? 1.55 : i % 3 === 0 ? 1.05 : 0.68;
        ctx.fillStyle = i % 4 === 0 ? "rgba(255, 248, 210, 0.90)" : "rgba(232, 244, 255, 0.72)";
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2-3 đám mây đêm mềm đặt cân đối hai bên trời
      drawNightCloud(w * 0.14, h * 0.27, Math.min(1.1, unit / 360), 1);
      drawNightCloud(w * 0.88, h * 0.37, Math.min(0.95, unit / 390), -1);
      if (isWide) drawNightCloud(w * 0.48, h * 0.19, 0.78, 1);

      // Vầng trăng lưỡi liềm vàng kem (từ sprite gốc) + hào quang mềm
      const moonSz = Math.round(unit * 0.175);
      const moonX = w * (isWide ? 0.80 : 0.76) - moonSz * 0.5;
      const moonY = h * 0.19 - moonSz * 0.5;
      const mGlow = ctx.createRadialGradient(moonX + moonSz * 0.52, moonY + moonSz * 0.5, 4, moonX + moonSz * 0.52, moonY + moonSz * 0.5, moonSz * 0.95);
      mGlow.addColorStop(0, "rgba(255, 248, 206, 0.42)");
      mGlow.addColorStop(0.55, "rgba(186, 216, 248, 0.12)");
      mGlow.addColorStop(1, "rgba(186, 216, 248, 0)");
      ctx.fillStyle = mGlow;
      ctx.beginPath();
      ctx.arc(moonX + moonSz * 0.52, moonY + moonSz * 0.5, moonSz * 0.95, 0, Math.PI * 2);
      ctx.fill();
      if (!drawProp("night_moon", moonX, moonY, moonSz, moonSz, 1.0)) {
        ctx.save();
        ctx.translate(moonX + moonSz * 0.5, moonY + moonSz * 0.5);
        ctx.rotate(-0.3);
        ctx.fillStyle = "#FDF2BF";
        ctx.beginPath();
        ctx.arc(0, 0, moonSz * 0.36, 0.52, Math.PI * 2 - 0.52, false);
        ctx.quadraticCurveTo(-3, 0, Math.cos(0.52) * moonSz * 0.36, Math.sin(0.52) * moonSz * 0.36);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Đồi xa xanh rêu đêm (khớp chuẩn #6D8B84 của tranh gốc)
      const farHillY = (x) => {
        const u = x / w;
        return h * (0.675 - 0.055 * Math.sin((u - 0.35) * Math.PI * 1.15) - 0.018 * Math.cos(u * Math.PI * 2.1));
      };
      const farG = ctx.createLinearGradient(0, h * 0.58, 0, h * 0.85);
      farG.addColorStop(0, "#708E87");
      farG.addColorStop(1, "#5C7A75");
      fillNaganoHill(farHillY, farG, "rgba(38, 52, 54, 0.72)", 1.1);

      // Đồi cỏ chính ban đêm (khớp chuẩn #9BB18F -> #8CA684 của hang Hachiware!)
      const mainHillY = (x) => {
        const u = x / w;
        return h * (0.76 + 0.024 * Math.sin(u * Math.PI * 1.5 - 0.4) - 0.012 * Math.cos(u * Math.PI * 2.4));
      };
      const mg = ctx.createLinearGradient(0, h * 0.72, 0, h);
      mg.addColorStop(0, "#9BB190");
      mg.addColorStop(0.55, "#8EA786");
      mg.addColorStop(1, "#7F997B");
      fillNaganoHill(mainHillY, mg, "rgba(42, 54, 48, 0.72)", 1.15);

      washSoft(w * 0.72, h * 0.84, w * 0.28, h * 0.12, "rgba(182, 204, 170, 0.16)");

      // Cỏ & hoa trắng nhỏ rải bên phải đồng cỏ
      const tufts = isWide ? [0.46, 0.56, 0.65, 0.76, 0.86, 0.93] : [0.54, 0.67, 0.80, 0.91];
      tufts.forEach((xf, idx) => {
        const tx = w * xf;
        const ty = mainHillY(tx) + h * (0.04 + (idx % 3) * 0.055);
        drawNaganoTuft(tx, ty, 0.92, "rgba(46, 58, 50, 0.68)");
      });
      [[0.58, 0.83], [0.68, 0.89], [0.84, 0.84], [0.91, 0.93]].forEach(([xf, yf]) => {
        if (!isWide && xf < 0.60) return;
        drawNaganoFlower(w * xf, h * yf, 0.85, "#F4F6EE", "#F4D47A", "rgba(46, 56, 50, 0.75)");
      });

      // Hang đá Hachiware (neo khít mép trái x=0, hòa màu cỏ hoàn hảo!)
      const caveW = Math.round(Math.min(w * 0.54, unit * 0.56));
      const caveH = Math.round(caveW * (419 / 500));
      const caveY = Math.round(h - caveH - h * 0.01);
      drawProp("hachiware_cave", -2, caveY, caveW, caveH, 1.0);
    } else if (isCkSand) {
      // =====================================================================
      // 2. USAGI (sand) — ĐỒI PUDDING CARAMEN & BÀN BÁNH PANCAKE MẬT ONG
      // =====================================================================
      const skyG = ctx.createLinearGradient(0, 0, w * 0.3, h * 0.75);
      skyG.addColorStop(0, "#FCF0C6");
      skyG.addColorStop(0.42, "#EDF1E2");
      skyG.addColorStop(0.76, "#FAF2D3");
      skyG.addColorStop(1, "#FDF4D7");
      ctx.fillStyle = skyG;
      ctx.fillRect(0, 0, w, h);

      washSoft(w * 0.16, h * 0.16, w * 0.36, h * 0.28, "rgba(255, 236, 174, 0.42)");
      washSoft(w * 0.84, h * 0.54, w * 0.32, h * 0.24, "rgba(255, 240, 188, 0.38)");

      // Mây kem bồng bềnh từ sprite gốc
      const clW = Math.round(unit * 0.26);
      const clH = Math.round(clW * (158 / 280));
      drawProp("cloud_day", w * 0.07, h * 0.12, clW, clH, 0.90);
      drawProp("cloud_day", w * 0.65, h * 0.09, clW * 0.88, clH * 0.88, 0.88, true);
      drawProp("cloud_day", w * 0.30, h * 0.27, clW * 0.46, clH * 0.46, 0.78);
      if (isWide) drawProp("cloud_day", w * 0.84, h * 0.25, clW * 0.54, clH * 0.54, 0.80, true);

      // 2 lớp đồi cỏ vàng bơ pastel (khớp chuẩn #F4E9A3 -> #ECE49A của tranh Usagi!)
      const farHillY = (x) => h * (0.715 - 0.018 * Math.sin((x / w) * Math.PI * 1.4));
      fillNaganoHill(farHillY, "#F4EBA9", "rgba(116, 102, 72, 0.58)", 1.0);

      const mainHillY = (x) => {
        const u = x / w;
        return h * (0.71 + 0.025 * Math.sin(u * Math.PI * 1.8 - 0.8));
      };
      const mg = ctx.createLinearGradient(0, h * 0.68, 0, h);
      mg.addColorStop(0, "#F5EAA4");
      mg.addColorStop(0.55, "#EFE79D");
      mg.addColorStop(1, "#E7DF94");
      fillNaganoHill(mainHillY, mg, "rgba(106, 92, 66, 0.64)", 1.15);

      // Hoa nhỏ & cỏ Nagano trên đồng cỏ vàng
      const tuftXs = isWide ? [0.06, 0.38, 0.47, 0.56, 0.64, 0.94] : [0.06, 0.44, 0.54, 0.93];
      tuftXs.forEach((xf, idx) => {
        const tx = w * xf;
        drawNaganoTuft(tx, mainHillY(tx) + h * (0.04 + (idx % 3) * 0.06), 0.9, "rgba(96, 84, 58, 0.62)");
      });
      [[0.07, 0.91, "#F7B5C2"], [0.46, 0.84, "#F7B5C2"], [0.57, 0.93, "#FFFDF5"], [0.88, 0.90, "#F7B5C2"], [0.83, 0.94, "#FFE17A"]].forEach(([xf, yf, col]) => {
        drawNaganoFlower(w * xf, h * yf, 0.86, col, "#F5CF62", "rgba(92, 76, 56, 0.72)");
      });

      // Hero Phải: Đồi Pudding khổng lồ + cây nhỏ (neo sát mép phải, hòa vào cỏ mượt)
      const pudW = Math.round(Math.min(w * 0.44, unit * 0.42));
      const pudH = Math.round(pudW * (289 / 400));
      const pudX = Math.round(w - pudW + 4);
      const pudY = Math.round(h * 0.855 - pudH);
      drawProp("usagi_pudding", pudX, pudY, pudW, pudH, 1.0);

      // Hero Trái: Bàn gỗ đặt tháp Pancake mật ong (full cutout sắc nét + bóng tiếp đất mềm)
      const panW = Math.round(Math.min(w * 0.34, unit * 0.33));
      const panH = Math.round(panW * (211 / 310));
      const panX = Math.round(Math.max(10, w * (isWide ? 0.07 : 0.05)));
      const panY = Math.round(h * 0.955 - panH);
      washSoft(panX + panW * 0.5, panY + panH * 0.84, panW * 0.42, panH * 0.14, "rgba(136, 126, 72, 0.22)");
      drawProp("usagi_pancake", panX, panY, panW, panH, 1.0);
    } else if (isCkIce) {
      // =====================================================================
      // 3. MOMONGA (ice) — CÂY HOA ANH ĐÀO, SUỐI XANH TRONG & CẦU GỖ
      // =====================================================================
      const skyG = ctx.createLinearGradient(0, 0, 0, h * 0.78);
      skyG.addColorStop(0, "#C9E5F1");
      skyG.addColorStop(0.45, "#DAF1F8");
      skyG.addColorStop(0.85, "#EBF5F7");
      skyG.addColorStop(1, "#F5F8F6");
      ctx.fillStyle = skyG;
      ctx.fillRect(0, 0, w, h);

      // Mây trắng bồng bềnh
      const clW = Math.round(unit * 0.27);
      const clH = Math.round(clW * (158 / 280));
      drawProp("cloud_day", w * 0.08, h * 0.11, clW, clH, 0.94);
      drawProp("cloud_day", w * 0.74, h * 0.13, clW * 0.94, clH * 0.94, 0.92, true);
      drawProp("cloud_day", w * 0.56, h * 0.30, clW * 0.78, clH * 0.78, 0.86);
      if (isWide) drawProp("cloud_day", w * 0.36, h * 0.22, clW * 0.52, clH * 0.52, 0.82, true);

      // Đồi trái & đồi phải xanh bạc hà pastel (khớp chuẩn #DDE7C2 -> #CFE0B3 của tranh Momonga!)
      const leftHillY = (x) => {
        const u = x / w;
        return h * (0.765 + 0.032 * Math.sin(u * Math.PI * 1.4 - 0.5));
      };
      const rightHillY = (x) => {
        const u = x / w;
        return h * (0.785 - 0.092 * Math.sin(Math.max(0, u - 0.34) * Math.PI * 1.12));
      };
      const lg = ctx.createLinearGradient(0, h * 0.72, 0, h);
      lg.addColorStop(0, "#E0E9C2");
      lg.addColorStop(1, "#D0DFB4");
      fillNaganoHill(leftHillY, lg, "rgba(84, 84, 74, 0.62)", 1.1);

      const rg = ctx.createLinearGradient(0, h * 0.68, 0, h);
      rg.addColorStop(0, "#DCE8C3");
      rg.addColorStop(0.6, "#D0E1B6");
      rg.addColorStop(1, "#C5D9AA");
      fillNaganoHill(rightHillY, rg, "rgba(84, 84, 74, 0.66)", 1.15);

      // Dòng suối xanh pha lê uốn lượn tự nhiên theo tỷ lệ màn hình (từ khe đồi x=42% đổ xuống đáy trái-giữa!)
      const stTopX = w * (isWide ? 0.44 : 0.40);
      const stTopY = Math.min(leftHillY(stTopX), rightHillY(stTopX)) + 1;
      const stMidX = w * (isWide ? 0.45 : 0.42);
      const stMidY = h * 0.905;
      const stBotX = w * (isWide ? 0.31 : 0.22);

      // Bờ đất cát nhạt ôm 2 mép suối
      ctx.save();
      ctx.fillStyle = "#DFC7A9";
      ctx.strokeStyle = "rgba(88, 74, 62, 0.68)";
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(stTopX - 4, stTopY);
      ctx.bezierCurveTo(stTopX + w * 0.11, h * 0.80, stMidX + w * 0.06, h * 0.88, stBotX + w * 0.14, h + 4);
      ctx.lineTo(stBotX - w * 0.09, h + 4);
      ctx.bezierCurveTo(stMidX - w * 0.05, h * 0.88, stTopX + w * 0.04, h * 0.81, stTopX - 4, stTopY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Lòng nước suối xanh pastel + vệt sóng trắng dịu
      const waterG = ctx.createLinearGradient(stTopX, stTopY, stBotX, h);
      waterG.addColorStop(0, "#D4ECF8");
      waterG.addColorStop(0.5, "#BBE0F4");
      waterG.addColorStop(1, "#A6D4EE");
      ctx.fillStyle = waterG;
      ctx.beginPath();
      ctx.moveTo(stTopX - 2, stTopY + 1);
      ctx.bezierCurveTo(stTopX + w * 0.095, h * 0.81, stMidX + w * 0.04, h * 0.89, stBotX + w * 0.11, h + 4);
      ctx.lineTo(stBotX - w * 0.05, h + 4);
      ctx.bezierCurveTo(stMidX - w * 0.03, h * 0.89, stTopX + w * 0.055, h * 0.82, stTopX - 2, stTopY + 1);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = "rgba(255, 255, 255, 0.78)";
      ctx.lineWidth = 1.15;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(stTopX + w * 0.06, h * 0.835); ctx.quadraticCurveTo(stTopX + w * 0.085, h * 0.848, stTopX + w * 0.068, h * 0.865);
      ctx.moveTo(stBotX + w * 0.02, h * 0.94); ctx.quadraticCurveTo(stBotX + w * 0.06, h * 0.935, stBotX + w * 0.08, h * 0.955);
      ctx.stroke();
      ctx.restore();

      // Khóm cỏ & hoa nhỏ ven đồi
      const tuftXs = isWide ? [0.06, 0.24, 0.56, 0.65, 0.74, 0.92] : [0.07, 0.63, 0.76, 0.92];
      tuftXs.forEach((xf, idx) => {
        const tx = w * xf;
        drawNaganoTuft(tx, Math.min(leftHillY(tx), rightHillY(tx)) + h * (0.04 + (idx % 3) * 0.055), 0.9, "rgba(74, 82, 68, 0.62)");
      });
      [[0.12, 0.92, "#FFFDF8"], [0.68, 0.88, "#FFFDF8"], [0.76, 0.92, "#FFFDF8"], [0.89, 0.93, "#FFD2DF"], [0.93, 0.90, "#FFFDF8"]].forEach(([xf, yf, col]) => {
        drawNaganoFlower(w * xf, h * yf, 0.84, col, "#F5CC5C", "rgba(76, 72, 66, 0.72)");
      });

      // Cây cầu ván gỗ bắc chính xác qua giữa dòng suối!
      const brW = Math.round(Math.min(w * 0.26, unit * 0.27));
      const brH = Math.round(brW * (135 / 290));
      drawProp("momonga_bridge", Math.round(stMidX - brW * 0.52), Math.round(stMidY - brH * 0.46), brW, brH, 1.0);

      // Cây hoa đào tán tròn hồng phấn bên trái
      const sakW = Math.round(Math.min(w * 0.30, unit * 0.30));
      const sakH = Math.round(sakW * (355 / 310));
      const sakX = Math.round(Math.max(4, w * (isWide ? 0.06 : 0.025)));
      const sakY = Math.round(h * 0.885 - sakH);
      drawProp("momonga_sakura", sakX, sakY, sakW, sakH, 1.0);

      // Hòn đá tròn dễ thương bên phải
      const rkW = Math.round(Math.min(w * 0.20, unit * 0.20));
      const rkH = Math.round(rkW * (146 / 220));
      const rkX = Math.round(w * (isWide ? 0.78 : 0.76));
      const rkY = Math.round(h * 0.905 - rkH);
      drawProp("momonga_rock", rkX, rkY, rkW, rkH, 1.0);

      // 6 cánh hoa đào nhỏ rơi lưa thưa trên trời
      [[0.22, 0.46, -0.5], [0.32, 0.69, 0.4], [0.72, 0.18, -0.3], [0.87, 0.45, 0.6], [0.77, 0.55, -0.7], [0.52, 0.42, 0.3]].forEach(([xf, yf, rot]) => {
        ctx.save();
        ctx.translate(w * xf, h * yf);
        ctx.rotate(rot);
        ctx.fillStyle = "#FCC8D6";
        ctx.strokeStyle = "rgba(92, 68, 70, 0.65)";
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(0, -3.8);
        ctx.quadraticCurveTo(3.2, 0, 0, 3.8);
        ctx.quadraticCurveTo(-2.6, 0.4, 0, -3.8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });
    } else {
      // =====================================================================
      // 1. CHIIKAWA (light) — NHÀ NẤM HỒNG, ĐƯỜNG ĐẤT UỐN & HÀNG RÀO TRẮNG
      // =====================================================================
      const skyG = ctx.createLinearGradient(0, 0, 0, h * 0.80);
      skyG.addColorStop(0, "#C2E2EF");
      skyG.addColorStop(0.42, "#CBE6F1");
      skyG.addColorStop(0.80, "#E5F1F4");
      skyG.addColorStop(1, "#F4F8F4");
      ctx.fillStyle = skyG;
      ctx.fillRect(0, 0, w, h);

      // Mây trắng bồng bềnh từ sprite gốc
      const clW = Math.round(unit * 0.28);
      const clH = Math.round(clW * (158 / 280));
      drawProp("cloud_day", w * 0.56, h * 0.13, clW, clH, 0.94);
      drawProp("cloud_day", -clW * 0.08, h * 0.21, clW * 0.95, clH * 0.95, 0.90, true);
      drawProp("cloud_day", w * 0.20, h * 0.38, clW * 0.56, clH * 0.56, 0.84);
      drawProp("cloud_day", w * 0.80, h * 0.30, clW * 0.72, clH * 0.72, 0.86, true);
      if (isWide) drawProp("cloud_day", w * 0.62, h * 0.46, clW * 0.52, clH * 0.52, 0.80);

      // Đồi xa bên phải-giữa
      const farHillY = (x) => {
        const u = x / w;
        return h * (0.81 - 0.062 * Math.sin(Math.max(0, u - 0.45) * Math.PI * 1.45));
      };
      fillNaganoHill(farHillY, "#D3E2C9", "rgba(92, 86, 74, 0.62)", 1.05);

      // Đồi cỏ chính xanh non pastel (khớp chuẩn #DDE4B5 -> #CEE0A4 của nhà Chiikawa!)
      const mainHillY = (x) => {
        const u = x / w;
        return h * (0.815 + 0.036 * Math.sin((u - 0.52) * Math.PI * 1.45));
      };
      const mg = ctx.createLinearGradient(0, h * 0.78, 0, h);
      mg.addColorStop(0, "#DFE5B8");
      mg.addColorStop(0.55, "#D4E1AA");
      mg.addColorStop(1, "#C9DAA0");
      fillNaganoHill(mainHillY, mg, "rgba(88, 78, 66, 0.66)", 1.15);

      // Con đường đất uốn cong mềm từ khe đồi (x=66%) đổ ra đáy phải-giữa (x=68%..84%)
      const rdTopX = w * (isWide ? 0.66 : 0.67);
      const rdTopY = mainHillY(rdTopX) + 1;
      const rdG = ctx.createLinearGradient(rdTopX, rdTopY, rdTopX, h);
      rdG.addColorStop(0, "#F4EAD2");
      rdG.addColorStop(1, "#EDE0BF");
      ctx.save();
      ctx.fillStyle = rdG;
      ctx.strokeStyle = "rgba(96, 80, 64, 0.66)";
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(rdTopX - 4, rdTopY);
      ctx.bezierCurveTo(rdTopX + w * 0.14, h * 0.87, rdTopX + w * 0.22, h * 0.93, rdTopX + w * 0.14, h + 4);
      ctx.lineTo(rdTopX - w * 0.14, h + 4);
      ctx.bezierCurveTo(rdTopX + w * 0.08, h * 0.92, rdTopX + w * 0.08, h * 0.87, rdTopX - 4, rdTopY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Cỏ & hoa dại 5 cánh kiểu Nagano
      const tuftXs = isWide ? [0.05, 0.36, 0.44, 0.52, 0.61] : [0.06, 0.42, 0.54];
      tuftXs.forEach((xf, idx) => {
        const tx = w * xf;
        drawNaganoTuft(tx, mainHillY(tx) + h * (0.05 + (idx % 3) * 0.05), 0.92, "rgba(84, 74, 62, 0.64)");
      });
      [[0.07, 0.91, "#F7B5C4"], [0.13, 0.94, "#FFE07E"], [0.21, 0.92, "#FFFDF5"], [0.46, 0.92, "#F7B5C4"], [0.58, 0.93, "#F7B5C4"], [0.62, 0.94, "#FFE07E"]].forEach(([xf, yf, col]) => {
        drawNaganoFlower(w * xf, h * yf, 0.86, col, "#F5CC58", "rgba(84, 72, 62, 0.72)");
      });

      // Hero Trái: Nhà mái hồng Chiikawa + hòm thư + đá bước
      const hsW = Math.round(Math.min(w * 0.34, unit * 0.33));
      const hsH = Math.round(hsW * (317 / 340));
      const hsX = Math.round(Math.max(8, w * (isWide ? 0.06 : 0.04)));
      const hsY = Math.round(h * 0.895 - hsH);
      drawProp("chiikawa_house", hsX, hsY, hsW, hsH, 1.0);

      // Hero Phải: Cây xanh tròn + hàng rào gỗ trắng (neo khít mép phải!)
      const tfW = Math.round(Math.min(w * 0.27, unit * 0.265));
      const tfH = Math.round(tfW * (371 / 280));
      const tfX = Math.round(w - tfW + 2);
      const tfY = Math.round(h * 0.94 - tfH);
      drawProp("chiikawa_tree_fence", tfX, tfY, tfW, tfH, 1.0);
    }

    return _storeCabinetBgCache(cacheKey, c);
  }

  // =========================================================================
  // 1. PHONG CÁCH BÓNG CỨNG (MANGA / COMIC FIGURE DISPLAY BOX)
  //    Nền giấy chấm bi screentone + tia sáng đồ họa + sàn kẻ lưới phối cảnh
  // =========================================================================
  if (surf === "manga") {
    const wallBg = isDark ? "#171513" : isMid ? "#0E1726" : "#F5E7C8";
    const wallDot = isDark ? "rgba(239,226,202,0.11)" : isMid ? "rgba(216,232,252,0.12)" : "rgba(44,29,17,0.10)";
    const beamCol = isDark ? "rgba(227,121,78,0.12)" : isMid ? "rgba(91,163,236,0.14)" : "rgba(255,251,241,0.58)";
    const inkCol = isDark ? "#EFE2CA" : isMid ? "#D8E8FC" : "#2C1D11";
    const gridCol = isDark ? "rgba(239,226,202,0.28)" : isMid ? "rgba(155,196,246,0.30)" : "rgba(44,29,17,0.24)";
    const floorBg = isDark ? "#23201C" : isMid ? "#16243A" : "#E8D2A4";
    const floorBot = isDark ? "#181613" : isMid ? "#0F1A2C" : "#DBBE84";
    const shadowCol = isDark ? "rgba(0,0,0,0.55)" : isMid ? "rgba(3,7,14,0.58)" : "rgba(44,29,17,0.28)";

    // Nền tường phẳng comic
    ctx.fillStyle = wallBg;
    ctx.fillRect(0, 0, w, fy);

    // Chùm sáng spotlight hình thang đồ họa từ đỉnh tủ
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(w * 0.12, 0);
    ctx.lineTo(w * 0.88, 0);
    ctx.lineTo(w * 0.98, fy);
    ctx.lineTo(w * 0.02, fy);
    ctx.closePath();
    ctx.fillStyle = beamCol;
    ctx.fill();
    ctx.restore();

    // Chấm bi halftone / screentone sắc gọn
    ctx.fillStyle = wallDot;
    const step = 11;
    for (let y = 6; y < fy - 4; y += step) {
      const shift = (Math.floor(y / step) % 2) * (step * 0.5);
      for (let x = 5 + shift; x < w - 4; x += step) {
        ctx.beginPath();
        ctx.arc(x, y, 1.35, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Khung panel comic mảnh phía sau
    ctx.strokeStyle = gridCol;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(12, 12, w - 24, fy - 22);

    // Đèn thanh comic đỉnh tủ (dài rộng hơn)
    ctx.fillStyle = isDark ? "#E3794E" : isMid ? "#5BA3EC" : "#E86A38";
    ctx.fillRect(w * 0.12, 0, w * 0.76, 5.5);
    ctx.strokeStyle = inkCol;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(w * 0.12, 0.75, w * 0.76, 5.0);

    // Sàn tủ kính: Lưới phối cảnh Comic (Perspective Grid)
    const flGrad = ctx.createLinearGradient(0, fy, 0, h);
    flGrad.addColorStop(0, floorBg);
    flGrad.addColorStop(1, floorBot);
    ctx.fillStyle = flGrad;
    ctx.fillRect(0, fy, w, fh);

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, fy, w, fh);
    ctx.clip();
    ctx.strokeStyle = gridCol;
    ctx.lineWidth = 1.15;

    // Đường kẻ ngang chia chiều sâu
    const hRows = [0.22, 0.50, 0.80];
    hRows.forEach((f) => {
      const yy = Math.round(fy + fh * f) + 0.5;
      ctx.beginPath();
      ctx.moveTo(0, yy);
      ctx.lineTo(w, yy);
      ctx.stroke();
    });

    // Đường kẻ dọc tụ về tâm phối cảnh
    const vpX = w * 0.5;
    const vpY = fy - fh * 1.45;
    const cols = Math.max(8, Math.round(w / 44));
    for (let i = -cols; i <= cols; i++) {
      const botX = vpX + i * (w / cols) * 1.15;
      const topX = vpX + (botX - vpX) * ((fy - vpY) / (h - vpY));
      ctx.beginPath();
      ctx.moveTo(topX, fy);
      ctx.lineTo(botX, h);
      ctx.stroke();
    }

    // Bóng đổ khối cứng kiểu comic dưới cụm vật phẩm
    ctx.fillStyle = shadowCol;
    ctx.beginPath();
    ctx.ellipse(w * 0.5, fy + fh * 0.52, Math.min(118, w * 0.30), fh * 0.17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Đường chân tường mực cứng 2px tách rõ vách và sàn
    ctx.fillStyle = inkCol;
    ctx.fillRect(0, fy - 1, w, 2);

    return _storeCabinetBgCache(cacheKey, c);
  }

  // =========================================================================
  // 5. PHONG CÁCH BAN ĐẦU (CLASSIC — VÁCH GỖ SỌC DỌC + VÒM ĐÈN + SÀN GƯƠNG SƠN MÀI)
  // =========================================================================
  // 1. Nền gốc khoang tủ
  const baseGrad = ctx.createLinearGradient(0, 0, 0, h);
  if (isDark) {
    baseGrad.addColorStop(0, "#1F1E1D");
    baseGrad.addColorStop(0.58, "#181716");
    baseGrad.addColorStop(1, "#121110");
  } else if (isMid) {
    baseGrad.addColorStop(0, "#162235");
    baseGrad.addColorStop(0.58, "#111B2B");
    baseGrad.addColorStop(1, "#0C1421");
  } else {
    baseGrad.addColorStop(0, "#D9B67C");
    baseGrad.addColorStop(0.58, "#C7A063");
    baseGrad.addColorStop(1, "#B2894C");
  }
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, w, h);

  // 2. Vách gỗ sọc dọc tinh tế
  for (let x = 0; x < w; x += 16) {
    ctx.fillStyle = isDark
      ? "rgba(255,255,255,0.026)"
      : isMid
      ? "rgba(200,225,255,0.036)"
      : "rgba(255,248,230,0.08)";
    ctx.fillRect(x, 0, 2, h);
    ctx.fillStyle = isDark
      ? "rgba(0,0,0,0.18)"
      : isMid
      ? "rgba(4,10,20,0.22)"
      : "rgba(120,82,34,0.10)";
    ctx.fillRect(x + 2, 0, 4, h);
  }

  // 3. Vignette viền hốc tủ
  const vig = ctx.createRadialGradient(w * 0.5, h * 0.46, 30, w * 0.5, h * 0.46, Math.max(w * 0.58, h * 0.65));
  if (isDark) {
    vig.addColorStop(0, "rgba(255,250,242,0.06)");
    vig.addColorStop(0.58, "rgba(26,25,24,0.06)");
    vig.addColorStop(1, "rgba(0,0,0,0.58)");
  } else if (isMid) {
    vig.addColorStop(0, "rgba(255,255,255,0.08)");
    vig.addColorStop(0.58, "rgba(22,34,53,0.08)");
    vig.addColorStop(1, "rgba(4,10,20,0.56)");
  } else {
    vig.addColorStop(0, "rgba(255,250,240,0.22)");
    vig.addColorStop(0.58, "rgba(188,146,84,0.08)");
    vig.addColorStop(1, "rgba(102,68,26,0.34)");
  }
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

  // 4. Hốc vòm kính phía sau
  ctx.save();
  const ax = Math.max(16, Math.round(w * 0.03)), ay = 16, aw = w - ax * 2, ah = h - 24;
  const ar = Math.min(165, Math.round(aw * 0.24), Math.round(ah * 0.42));
  ctx.beginPath();
  ctx.moveTo(ax, ay + ah);
  ctx.lineTo(ax, ay + ar);
  ctx.quadraticCurveTo(ax, ay, ax + ar, ay);
  ctx.lineTo(ax + aw - ar, ay);
  ctx.quadraticCurveTo(ax + aw, ay, ax + aw, ay + ar);
  ctx.lineTo(ax + aw, ay + ah);
  const archGrad = ctx.createRadialGradient(w * 0.5, h * 0.40, 20, w * 0.5, h * 0.42, aw * 0.64);
  if (isDark) {
    archGrad.addColorStop(0, "rgba(255,252,245,0.04)");
    archGrad.addColorStop(0.7, "rgba(26,25,24,0.22)");
    archGrad.addColorStop(1, "rgba(10,9,8,0.46)");
  } else if (isMid) {
    archGrad.addColorStop(0, "rgba(255,255,255,0.06)");
    archGrad.addColorStop(0.7, "rgba(22,34,53,0.24)");
    archGrad.addColorStop(1, "rgba(8,14,24,0.44)");
  } else {
    archGrad.addColorStop(0, "rgba(255,250,242,0.14)");
    archGrad.addColorStop(0.7, "rgba(154,114,58,0.16)");
    archGrad.addColorStop(1, "rgba(108,74,30,0.28)");
  }
  ctx.fillStyle = archGrad;
  ctx.fill();
  const archStrokeGrad = ctx.createLinearGradient(0, ay, 0, ay + ah);
  if (isDark) {
    archStrokeGrad.addColorStop(0, "rgba(255,252,244,0.015)");
    archStrokeGrad.addColorStop(0.28, "rgba(255,252,244,0.055)");
    archStrokeGrad.addColorStop(1, "rgba(255,252,244,0.03)");
  } else if (isMid) {
    archStrokeGrad.addColorStop(0, "rgba(180,210,250,0.02)");
    archStrokeGrad.addColorStop(0.28, "rgba(180,210,250,0.08)");
    archStrokeGrad.addColorStop(1, "rgba(180,210,250,0.04)");
  } else {
    archStrokeGrad.addColorStop(0, "rgba(255,248,230,0.06)");
    archStrokeGrad.addColorStop(0.28, "rgba(255,248,230,0.22)");
    archStrokeGrad.addColorStop(1, "rgba(255,248,230,0.12)");
  }
  ctx.strokeStyle = archStrokeGrad;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();

  // 6. Ánh đèn tủ kính loang cực mịn
  drawClassicCabinetLed(ctx, w, h, isDark, isMid);

  // 7. Đáy tủ kính kiểu SÀN BÓNG (gương sơn mài/kính bóng)
  const backAo = ctx.createLinearGradient(0, fy - 16, 0, fy);
  backAo.addColorStop(0, "rgba(0,0,0,0)");
  backAo.addColorStop(1, isDark ? "rgba(0,0,0,0.62)" : isMid ? "rgba(2,6,14,0.64)" : "rgba(68,42,14,0.38)");
  ctx.fillStyle = backAo;
  ctx.fillRect(0, fy - 16, w, 16);

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, fy, w, fh);
  ctx.clip();

  const fGrad = ctx.createLinearGradient(0, fy, 0, h);
  if (isDark) {
    fGrad.addColorStop(0, "#0C0B0A");
    fGrad.addColorStop(0.18, "#181614");
    fGrad.addColorStop(0.55, "#1E1B18");
    fGrad.addColorStop(0.88, "#141210");
    fGrad.addColorStop(1, "#0B0A09");
  } else if (isMid) {
    fGrad.addColorStop(0, "#070E1A");
    fGrad.addColorStop(0.18, "#111E32");
    fGrad.addColorStop(0.55, "#16263E");
    fGrad.addColorStop(0.88, "#0E1A2C");
    fGrad.addColorStop(1, "#060C16");
  } else {
    fGrad.addColorStop(0, "#7C5629");
    fGrad.addColorStop(0.18, "#A37840");
    fGrad.addColorStop(0.55, "#B5894F");
    fGrad.addColorStop(0.88, "#946A35");
    fGrad.addColorStop(1, "#724E22");
  }
  ctx.fillStyle = fGrad;
  ctx.fillRect(0, fy, w, fh);

  for (let x = 0; x < w; x += 16) {
    const slatRef = ctx.createLinearGradient(0, fy, 0, h);
    slatRef.addColorStop(
      0,
      isDark ? "rgba(255,244,220,0.065)" : isMid ? "rgba(210,232,255,0.08)" : "rgba(255,248,230,0.14)"
    );
    slatRef.addColorStop(0.65, "rgba(255,255,255,0.015)");
    slatRef.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = slatRef;
    ctx.fillRect(x, fy, 2, fh);
  }

  ctx.save();
  ctx.translate(w * 0.5, fy + fh * 0.44);
  ctx.scale(1.0, 0.28);
  const floorPool = ctx.createRadialGradient(0, 0, 8, 0, 0, w * 0.46);
  if (isDark) {
    floorPool.addColorStop(0, "rgba(255,238,184,0.36)");
    floorPool.addColorStop(0.38, "rgba(246,206,124,0.17)");
    floorPool.addColorStop(0.72, "rgba(218,168,84,0.04)");
    floorPool.addColorStop(1, "rgba(218,168,84,0)");
  } else if (isMid) {
    floorPool.addColorStop(0, "rgba(238,248,255,0.34)");
    floorPool.addColorStop(0.38, "rgba(200,226,255,0.16)");
    floorPool.addColorStop(0.72, "rgba(164,198,240,0.038)");
    floorPool.addColorStop(1, "rgba(164,198,240,0)");
  } else {
    floorPool.addColorStop(0, "rgba(255,250,226,0.52)");
    floorPool.addColorStop(0.38, "rgba(255,234,178,0.24)");
    floorPool.addColorStop(0.72, "rgba(244,204,126,0.055)");
    floorPool.addColorStop(1, "rgba(244,204,126,0)");
  }
  ctx.fillStyle = floorPool;
  ctx.beginPath();
  ctx.arc(0, 0, w * 0.46, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(w * 0.5, fy + fh * 0.34);
  ctx.scale(1.0, 0.38);
  const specStreak = ctx.createRadialGradient(0, 0, 4, 0, 0, w * 0.25);
  if (isDark) {
    specStreak.addColorStop(0, "rgba(255,248,224,0.34)");
    specStreak.addColorStop(0.45, "rgba(255,226,158,0.14)");
    specStreak.addColorStop(1, "rgba(255,226,158,0)");
  } else if (isMid) {
    specStreak.addColorStop(0, "rgba(255,255,255,0.34)");
    specStreak.addColorStop(0.45, "rgba(218,238,255,0.14)");
    specStreak.addColorStop(1, "rgba(218,238,255,0)");
  } else {
    specStreak.addColorStop(0, "rgba(255,254,244,0.46)");
    specStreak.addColorStop(0.45, "rgba(255,240,198,0.18)");
    specStreak.addColorStop(1, "rgba(255,240,198,0)");
  }
  ctx.fillStyle = specStreak;
  ctx.beginPath();
  ctx.arc(0, 0, w * 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const diagSheen = ctx.createLinearGradient(w * 0.14, fy, w * 0.72, h);
  diagSheen.addColorStop(0, "rgba(255,255,255,0)");
  diagSheen.addColorStop(0.36, "rgba(255,255,255,0)");
  diagSheen.addColorStop(0.48, isMid ? "rgba(235,246,255,0.11)" : isDark ? "rgba(255,246,220,0.095)" : "rgba(255,252,240,0.18)");
  diagSheen.addColorStop(0.56, isMid ? "rgba(235,246,255,0.04)" : isDark ? "rgba(255,246,220,0.035)" : "rgba(255,252,240,0.06)");
  diagSheen.addColorStop(0.68, "rgba(255,255,255,0)");
  diagSheen.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = diagSheen;
  ctx.fillRect(0, fy, w, fh);

  const sideFloorVig = ctx.createLinearGradient(0, 0, w, 0);
  const edgeCol = isDark ? "rgba(0,0,0,0.62)" : isMid ? "rgba(2,6,14,0.58)" : "rgba(62,38,12,0.36)";
  sideFloorVig.addColorStop(0, edgeCol);
  sideFloorVig.addColorStop(0.24, "rgba(0,0,0,0)");
  sideFloorVig.addColorStop(0.76, "rgba(0,0,0,0)");
  sideFloorVig.addColorStop(1, edgeCol);
  ctx.fillStyle = sideFloorVig;
  ctx.fillRect(0, fy, w, fh);

  ctx.save();
  ctx.translate(w * 0.5, fy + fh * 0.52);
  ctx.scale(1.0, 0.145);
  const castPenumbra = ctx.createRadialGradient(0, 0, 10, 0, 0, 146);
  castPenumbra.addColorStop(0, isDark ? "rgba(0,0,0,0.62)" : isMid ? "rgba(2,5,12,0.64)" : "rgba(54,32,10,0.44)");
  castPenumbra.addColorStop(0.46, isDark ? "rgba(0,0,0,0.32)" : isMid ? "rgba(2,5,12,0.34)" : "rgba(54,32,10,0.20)");
  castPenumbra.addColorStop(0.78, isDark ? "rgba(0,0,0,0.08)" : isMid ? "rgba(2,5,12,0.09)" : "rgba(54,32,10,0.04)");
  castPenumbra.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = castPenumbra;
  ctx.beginPath();
  ctx.arc(0, 0, 146, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.restore();

  const rimGrad = ctx.createLinearGradient(0, 0, w, 0);
  rimGrad.addColorStop(0, "rgba(255,255,255,0)");
  rimGrad.addColorStop(0.22, isMid ? "rgba(210,234,255,0.12)" : isDark ? "rgba(255,238,194,0.12)" : "rgba(255,250,232,0.22)");
  rimGrad.addColorStop(0.5, isMid ? "rgba(246,252,255,0.34)" : isDark ? "rgba(255,246,210,0.32)" : "rgba(255,254,242,0.52)");
  rimGrad.addColorStop(0.78, isMid ? "rgba(210,234,255,0.12)" : isDark ? "rgba(255,238,194,0.12)" : "rgba(255,250,232,0.22)");
  rimGrad.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = rimGrad;
  ctx.fillRect(0, fy, w, 1.5);

  ctx.fillStyle = isDark ? "rgba(0,0,0,0.55)" : isMid ? "rgba(2,6,14,0.58)" : "rgba(62,38,12,0.28)";
  ctx.fillRect(0, h - 3, w, 3);

  return _storeCabinetBgCache(cacheKey, c);
}


// =========================================================================
// CHIIKAWA 4-LAYER HYBRID CABINET ENGINE (v145)
// Layer 1: WebGL GLSL Fragment Shader (Sky gradient, drifting FBM clouds, twinkling stars, SDF crescent moon, warm hearth glow)
// Layer 2: Python-baked seamless 128x128 cold-press watercolor cotton paper grain (soft-light CSS texture)
// Layer 3: Crisp 5-tier SVG Shadowbox (tier1, tier2, heroL, heroR, tier4) with live GPU translate3d parallax
// Layer 4: CSS 3D Display-Case Depth Vignette & Dynamic Glass Reflection Sheen (NO blur — 100% crisp!)
// =========================================================================
const CK4_SVG_SCENES = {
  dark: {
    tier1: `<svg viewBox="0 0 900 400" preserveAspectRatio="xMidYMax slice" xmlns="http://www.w3.org/2000/svg">
      <defs><linearGradient id="ck4_d_t1" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#1E3352"/><stop offset="55%" stop-color="#14243B"/><stop offset="100%" stop-color="#0C1728"/></linearGradient></defs>
      <path d="M-40 420 L-40 312 Q95 282 215 300 Q345 318 465 292 Q595 266 725 295 Q825 314 940 288 L940 420 Z" fill="url(#ck4_d_t1)"/>
      <path d="M-40 312 Q95 282 215 300 Q345 318 465 292 Q595 266 725 295 Q825 314 940 288" fill="none" stroke="#5382B8" stroke-opacity="0.46" stroke-width="1.35"/>
      <path d="M-40 420 L-40 326 Q140 302 300 320 Q470 338 640 310 Q790 290 940 312 L940 420 Z" fill="#122238" fill-opacity="0.88"/>
    </svg>`,
    tier2: `<svg viewBox="0 0 900 400" preserveAspectRatio="xMidYMax slice" xmlns="http://www.w3.org/2000/svg">
      <defs><linearGradient id="ck4_d_t2" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#182D46"/><stop offset="52%" stop-color="#112136"/><stop offset="100%" stop-color="#091321"/></linearGradient></defs>
      <path d="M-40 332 Q145 316 295 335 Q465 352 625 326 Q775 300 940 324 L940 348 L-40 348 Z" fill="#050A14" fill-opacity="0.48"/>
      <path d="M-40 420 L-40 336 Q145 320 295 339 Q465 356 625 330 Q775 304 940 328 L940 420 Z" fill="url(#ck4_d_t2)"/>
      <path d="M-40 336 Q145 320 295 339 Q465 356 625 330 Q775 304 940 328" fill="none" stroke="#6496CE" stroke-opacity="0.52" stroke-width="1.35"/>
      <g fill="#0E1D30" stroke="#4D79AC" stroke-opacity="0.38" stroke-width="0.9">
        <path d="M108 330 L116 306 L124 330 Z M120 329 L131 297 L142 329 Z"/>
        <path d="M746 318 L757 288 L768 318 Z M763 317 L773 295 L783 317 Z M786 315 L799 282 L812 315 Z"/>
      </g>
    </svg>`,
    heroL: `<svg viewBox="0 0 242 198" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="ck4_d_rock" x1="0" y1="0" x2="0.8" y2="1"><stop offset="0%" stop-color="#223754"/><stop offset="55%" stop-color="#16263C"/><stop offset="100%" stop-color="#0E192A"/></linearGradient>
        <radialGradient id="ck4_d_hearth" cx="47%" cy="64%" r="60%"><stop offset="0%" stop-color="#FCE09E"/><stop offset="32%" stop-color="#E09E50"/><stop offset="68%" stop-color="#8A542C"/><stop offset="100%" stop-color="#33211B"/></radialGradient>
        <linearGradient id="ck4_d_floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#AD7846"/><stop offset="100%" stop-color="#614027"/></linearGradient>
      </defs>
      <path d="M-18 202 L-18 62 Q22 24 76 22 Q138 20 176 70 Q204 106 224 202 Z" fill="#040912" fill-opacity="0.54"/>
      <path d="M-18 202 L-18 68 Q22 30 74 28 Q134 26 172 76 Q198 110 218 202 Z" fill="url(#ck4_d_rock)" stroke="#6D9FD4" stroke-opacity="0.56" stroke-width="1.5"/>
      <path d="M-18 202 L-18 82 Q36 46 84 48 Q134 50 164 94 Q184 126 198 202 Z" fill="#15263D" stroke="#4D79AD" stroke-opacity="0.38" stroke-width="1.1"/>
      <path d="M18 46 Q52 38 92 44 M136 58 Q158 72 174 96" fill="none" stroke="#6D9FD4" stroke-opacity="0.28" stroke-width="1.1" stroke-linecap="round"/>
      <path d="M22 178 Q18 106 44 76 Q74 48 114 62 Q148 76 156 128 L160 178 Z" fill="url(#ck4_d_hearth)"/>
      <path d="M22 178 Q18 106 44 76 Q74 48 114 62 Q148 76 156 128 L148 130 Q139 86 110 74 Q76 62 51 86 Q30 112 31 178 Z" fill="#101826" fill-opacity="0.68"/>
      <path d="M22 162 Q90 151 159 162 L162 184 Q90 188 20 184 Z" fill="url(#ck4_d_floor)"/>
      <ellipse cx="92" cy="186" rx="64" ry="9" fill="#D99B52" fill-opacity="0.24"/>
      <g transform="translate(34, 128)">
        <rect x="0" y="12" width="28" height="20" rx="2" fill="#8F5E34" stroke="#362012" stroke-width="1.25"/>
        <path d="M0 12 L6 6 L34 6 L28 12 Z" fill="#B27B48" stroke="#362012" stroke-width="1.15"/>
        <path d="M28 12 L34 6 L34 26 L28 32 Z" fill="#6B4423" stroke="#362012" stroke-width="1.15"/>
        <line x1="7" y1="18" x2="21" y2="18" stroke="#5A381D" stroke-width="1"/>
        <rect x="15" y="-1" width="8" height="8" rx="1.4" fill="#EEF6FC" stroke="#362012" stroke-width="1"/>
        <path d="M23 1 Q26 1 26 3.2 Q26 5.5 23 5.5" fill="none" stroke="#362012" stroke-width="1"/>
        <circle cx="8" cy="3" r="5.5" fill="#FFE89C" fill-opacity="0.46"/>
        <rect x="6" y="2" width="4" height="5" rx="1" fill="#FFF7D6" stroke="#6E4A24" stroke-width="0.8"/>
      </g>
      <g transform="translate(66, 142)">
        <path d="M0 17 Q18 9 48 11 Q59 12 61 19 L56 26 Q26 28 0 24 Z" fill="#ECE6DA" stroke="#473022" stroke-width="1.25"/>
        <path d="M14 11 Q35 8 56 14 L52 23 Q30 24 12 20 Z" fill="#6FA4D4" stroke="#354F72" stroke-width="1.15"/>
        <path d="M22 12 L20 21 M34 12 L32 22 M46 14 L44 22" stroke="#9AC6EC" stroke-opacity="0.55" stroke-width="1.1"/>
        <ellipse cx="10" cy="13" rx="8" ry="4.6" fill="#FFFDF7" stroke="#473022" stroke-width="1.15"/>
      </g>
      <g transform="translate(128, 88) rotate(13)">
        <rect x="4.2" y="0" width="3.6" height="30" rx="1" fill="#4A2E1B" stroke="#24140B" stroke-width="0.95"/>
        <rect x="3" y="-7" width="6" height="8" rx="1.3" fill="#3B2314" stroke="#24140B" stroke-width="0.95"/>
        <circle cx="2.5" cy="-4.5" r="0.9" fill="#E8D8B8"/><circle cx="9.5" cy="-4.5" r="0.9" fill="#E8D8B8"/>
        <circle cx="2.5" cy="-1.5" r="0.9" fill="#E8D8B8"/><circle cx="9.5" cy="-1.5" r="0.9" fill="#E8D8B8"/>
        <path d="M6 28 C12.8 28 15 33.5 12.2 39 C16.6 43 17.6 52.5 11.8 57 C8 59.6 4 59.6 0.2 57 C-5.6 52.5 -4.6 43 -0.2 39 C-3 33.5 -0.8 28 6 28 Z" fill="#CF823E" stroke="#341C0E" stroke-width="1.25"/>
        <path d="M6 30 C11 30 12.6 34 10.6 38.5 C14.2 42 15 50 10.4 54" fill="none" stroke="#EAB06E" stroke-opacity="0.5" stroke-width="1"/>
        <circle cx="6" cy="39" r="3" fill="#26140B"/>
        <rect x="2.6" y="48.5" width="6.8" height="2.4" rx="0.8" fill="#341C0E"/>
        <line x1="5.2" y1="2" x2="5.2" y2="48.5" stroke="#F8E7C8" stroke-opacity="0.52" stroke-width="0.55"/>
        <line x1="6.8" y1="2" x2="6.8" y2="48.5" stroke="#F8E7C8" stroke-opacity="0.52" stroke-width="0.55"/>
      </g>
      <path d="M22 178 Q18 106 44 76 Q74 48 114 62 Q148 76 156 128 L160 178" fill="none" stroke="#6496CC" stroke-opacity="0.46" stroke-width="1.35"/>
      <g fill="#0E1B2D" stroke="#4D7AB0" stroke-opacity="0.46" stroke-width="0.9">
        <path d="M6 198 L11 174 L16 189 L21 170 L27 198 Z"/>
        <path d="M154 198 L160 173 L166 188 L172 168 L178 198 Z"/>
      </g>
    </svg>`,
    heroR: `<svg viewBox="0 0 212 148" xmlns="http://www.w3.org/2000/svg">
      <defs><linearGradient id="ck4_d_r" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#1E3550"/><stop offset="100%" stop-color="#0C1728"/></linearGradient></defs>
      <path d="M14 152 Q54 104 106 98 Q158 92 222 66 L222 152 Z" fill="#050A14" fill-opacity="0.42"/>
      <path d="M20 152 Q60 110 110 104 Q162 98 222 72 L222 152 Z" fill="url(#ck4_d_r)" stroke="#6597CE" stroke-opacity="0.52" stroke-width="1.35"/>
      <path d="M102 120 Q112 96 134 98 Q148 82 170 90 Q190 78 222 90 L222 146 L96 146 Z" fill="#12243A" stroke="#5B8DC4" stroke-opacity="0.44" stroke-width="1.2"/>
      <path d="M114 100 Q125 93 138 96 M149 86 Q162 84 174 90" fill="none" stroke="#8BC0F4" stroke-opacity="0.38" stroke-width="1.1" stroke-linecap="round"/>
      <g>
        <circle cx="76" cy="128" r="2.6" fill="#E4F1FF"/><circle cx="76" cy="128" r="1.0" fill="#F8D87C"/>
        <circle cx="118" cy="124" r="2.4" fill="#E4F1FF"/><circle cx="118" cy="124" r="0.9" fill="#F8D87C"/>
        <circle cx="158" cy="114" r="2.8" fill="#E4F1FF"/><circle cx="158" cy="114" r="1.1" fill="#F8D87C"/>
      </g>
    </svg>`,
    tier4: `<svg viewBox="0 0 900 400" preserveAspectRatio="xMidYMax slice" xmlns="http://www.w3.org/2000/svg">
      <path d="M-40 420 L-40 384 Q140 394 310 388 Q490 382 670 392 Q800 395 940 380 L940 420 Z" fill="#0B1422"/>
      <path d="M-40 384 Q140 394 310 388 Q490 382 670 392 Q800 395 940 380" fill="none" stroke="#4C78AD" stroke-opacity="0.38" stroke-width="1.1"/>
      <g fill="#0A1320">
        <path d="M275 391 L279 378 L283 389 L288 375 L292 391 Z"/>
        <path d="M510 388 L514 376 L518 386 L523 374 L527 388 Z"/>
      </g>
    </svg>`,
  },

  light: {
    tier1: `<svg viewBox="0 0 900 400" preserveAspectRatio="xMidYMax slice" xmlns="http://www.w3.org/2000/svg">
      <defs><linearGradient id="ck4_l_t1" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#CFE4C2"/><stop offset="100%" stop-color="#B4D2A4"/></linearGradient></defs>
      <path d="M-40 420 L-40 326 Q140 296 310 318 Q480 338 660 302 Q800 282 940 314 L940 420 Z" fill="url(#ck4_l_t1)"/>
      <path d="M-40 326 Q140 296 310 318 Q480 338 660 302 Q800 282 940 314" fill="none" stroke="#859E78" stroke-opacity="0.55" stroke-width="1.35"/>
    </svg>`,
    tier2: `<svg viewBox="0 0 900 400" preserveAspectRatio="xMidYMax slice" xmlns="http://www.w3.org/2000/svg">
      <defs><linearGradient id="ck4_l_t2" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#DCE6B6"/><stop offset="100%" stop-color="#C0D492"/></linearGradient></defs>
      <path d="M-40 338 Q160 324 340 340 Q520 354 710 330 Q820 316 940 332 L940 348 L-40 348 Z" fill="#6F865C" fill-opacity="0.20"/>
      <path d="M-40 420 L-40 342 Q160 328 340 344 Q520 358 710 334 Q820 320 940 336 L940 420 Z" fill="url(#ck4_l_t2)"/>
      <path d="M-40 342 Q160 328 340 344 Q520 358 710 334 Q820 320 940 336" fill="none" stroke="#7A8664" stroke-opacity="0.58" stroke-width="1.3"/>
      <path d="M565 344 Q615 362 630 378 Q640 392 615 412 L548 412 Q582 390 584 374 Q585 360 555 344 Z" fill="#F2E6C8" stroke="#9A8568" stroke-opacity="0.52" stroke-width="1.15"/>
    </svg>`,
    heroL: `<svg viewBox="0 0 192 195" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="92" cy="180" rx="70" ry="9" fill="#6E8254" fill-opacity="0.26"/>
      <rect x="116" y="42" width="16" height="28" rx="3" fill="#F29DB4" stroke="#5A423C" stroke-width="1.6"/>
      <rect x="113" y="38" width="22" height="7" rx="2.5" fill="#F7B7C8" stroke="#5A423C" stroke-width="1.5"/>
      <path d="M40 178 Q36 124 46 98 L136 98 Q146 124 142 178 Z" fill="#FFF9ED" stroke="#5A423C" stroke-width="1.8"/>
      <path d="M40 162 Q91 168 142 162 L142 178 L40 178 Z" fill="#F0E2CA"/>
      <path d="M18 106 Q16 54 91 46 Q166 54 164 106 Q142 115 118 108 Q91 116 64 108 Q40 115 18 106 Z" fill="#F28FA8" stroke="#5A423C" stroke-width="1.9"/>
      <path d="M24 94 Q50 56 91 52 Q132 56 158 94 Q130 82 91 84 Q52 82 24 94 Z" fill="#F9B2C4" fill-opacity="0.55"/>
      <ellipse cx="56" cy="78" rx="11" ry="8" fill="#FFF8EC" fill-opacity="0.90"/>
      <ellipse cx="94" cy="64" rx="13" ry="9" fill="#FFF8EC" fill-opacity="0.90"/>
      <ellipse cx="132" cy="82" rx="10" ry="7.5" fill="#FFF8EC" fill-opacity="0.90"/>
      <path d="M62 178 L62 134 Q62 120 76 120 Q90 120 90 134 L90 178 Z" fill="#C98D5B" stroke="#5A423C" stroke-width="1.6"/>
      <circle cx="83" cy="149" r="2.6" fill="#FCE59B" stroke="#5A423C" stroke-width="1.1"/>
      <circle cx="116" cy="140" r="13" fill="#FFF1BD" stroke="#5A423C" stroke-width="1.6"/>
      <path d="M116 127 V153 M103 140 H129" stroke="#5A423C" stroke-width="1.3"/>
      <path d="M20 180 Q24 161 40 165 Q48 155 58 170 L58 182 L20 182 Z" fill="#9EC47B" stroke="#5A423C" stroke-width="1.4"/>
      <path d="M126 180 Q134 160 150 165 Q160 158 168 180 Z" fill="#9EC47B" stroke="#5A423C" stroke-width="1.4"/>
    </svg>`,
    heroR: `<svg viewBox="0 0 192 186" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="122" cy="172" rx="52" ry="8" fill="#6E8254" fill-opacity="0.24"/>
      <g fill="#FFFDF8" stroke="#624C44" stroke-width="1.4">
        <rect x="20" y="144" width="112" height="5" rx="1.5"/>
        <rect x="20" y="158" width="112" height="5" rx="1.5"/>
        <path d="M28 174 V136 L33 130 L38 136 V174 Z"/>
        <path d="M50 174 V136 L55 130 L60 136 V174 Z"/>
        <path d="M72 174 V136 L77 130 L82 136 V174 Z"/>
        <path d="M94 174 V136 L99 130 L104 136 V174 Z"/>
      </g>
      <path d="M126 174 Q128 136 125 110 L141 110 Q138 136 142 174 Z" fill="#B28460" stroke="#5A423C" stroke-width="1.7"/>
      <path d="M92 94 Q84 62 112 52 Q126 32 152 46 Q178 52 176 84 Q182 110 156 116 Q132 122 108 114 Q88 110 92 94 Z" fill="#9ECA7E" stroke="#5A423C" stroke-width="1.8"/>
      <path d="M104 86 Q102 62 124 56 Q138 44 156 58 Q166 72 154 88 Q132 94 104 86 Z" fill="#BCE09E" fill-opacity="0.65"/>
      <g stroke="#5A423C" stroke-width="1">
        <circle cx="44" cy="166" r="4.2" fill="#F9BAC9"/><circle cx="44" cy="166" r="1.6" fill="#FBE07A" stroke="none"/>
        <circle cx="88" cy="169" r="3.8" fill="#FFFDF5"/><circle cx="88" cy="169" r="1.5" fill="#FBE07A" stroke="none"/>
      </g>
    </svg>`,
    tier4: `<svg viewBox="0 0 900 400" preserveAspectRatio="xMidYMax slice" xmlns="http://www.w3.org/2000/svg">
      <path d="M-40 420 L-40 384 Q150 394 310 388 Q490 382 670 392 Q800 395 940 380 L940 420 Z" fill="#B2CB86"/>
      <path d="M-40 384 Q150 394 310 388 Q490 382 670 392 Q800 395 940 380" fill="none" stroke="#75885A" stroke-opacity="0.52" stroke-width="1.2"/>
    </svg>`,
  },

  sand: {
    tier1: `<svg viewBox="0 0 900 400" preserveAspectRatio="xMidYMax slice" xmlns="http://www.w3.org/2000/svg">
      <defs><linearGradient id="ck4_s_t1" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#F2E4A0"/><stop offset="100%" stop-color="#E2CE7E"/></linearGradient></defs>
      <path d="M-40 420 L-40 324 Q150 298 330 318 Q510 336 690 306 Q810 292 940 314 L940 420 Z" fill="url(#ck4_s_t1)"/>
      <path d="M-40 324 Q150 298 330 318 Q510 336 690 306 Q810 292 940 314" fill="none" stroke="#9E8654" stroke-opacity="0.52" stroke-width="1.3"/>
    </svg>`,
    tier2: `<svg viewBox="0 0 900 400" preserveAspectRatio="xMidYMax slice" xmlns="http://www.w3.org/2000/svg">
      <defs><linearGradient id="ck4_s_t2" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#F4E69E"/><stop offset="100%" stop-color="#E4D282"/></linearGradient></defs>
      <path d="M-40 336 Q180 322 360 340 Q560 356 740 330 Q840 318 940 334 L940 348 L-40 348 Z" fill="#9E803C" fill-opacity="0.18"/>
      <path d="M-40 420 L-40 340 Q180 326 360 344 Q560 360 740 334 Q840 322 940 338 L940 420 Z" fill="url(#ck4_s_t2)"/>
      <path d="M-40 340 Q180 326 360 344 Q560 360 740 334 Q840 322 940 338" fill="none" stroke="#8C7448" stroke-opacity="0.56" stroke-width="1.3"/>
    </svg>`,
    heroL: `<svg viewBox="0 0 185 158" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="88" cy="144" rx="64" ry="8" fill="#A68A42" fill-opacity="0.26"/>
      <rect x="40" y="108" width="10" height="34" rx="2" fill="#B57B48" stroke="#5A3E2A" stroke-width="1.6"/>
      <rect x="126" y="108" width="10" height="34" rx="2" fill="#B57B48" stroke="#5A3E2A" stroke-width="1.6"/>
      <rect x="24" y="98" width="128" height="13" rx="5" fill="#D49A62" stroke="#5A3E2A" stroke-width="1.8"/>
      <ellipse cx="88" cy="98" rx="46" ry="9" fill="#FFFDF7" stroke="#5A3E2A" stroke-width="1.6"/>
      <rect x="52" y="80" width="72" height="15" rx="7" fill="#F2BE68" stroke="#5A3E2A" stroke-width="1.6"/>
      <rect x="54" y="67" width="68" height="15" rx="7" fill="#F6C876" stroke="#5A3E2A" stroke-width="1.6"/>
      <rect x="56" y="54" width="64" height="15" rx="7" fill="#FAD286" stroke="#5A3E2A" stroke-width="1.6"/>
      <path d="M62 56 Q88 51 114 56 Q118 70 112 74 Q107 76 105 66 Q98 78 92 76 Q87 74 86 64 Q78 80 72 76 Q66 72 66 64 Q60 68 62 56 Z" fill="#C9701E" fill-opacity="0.90" stroke="#5A3E2A" stroke-width="1.2"/>
      <rect x="78" y="46" width="20" height="11" rx="2.5" fill="#FFF19A" stroke="#5A3E2A" stroke-width="1.5"/>
    </svg>`,
    heroR: `<svg viewBox="0 0 212 178" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="116" cy="162" rx="82" ry="10" fill="#A68A42" fill-opacity="0.28"/>
      <path d="M38 160 L58 66 Q64 48 116 48 Q168 48 174 66 L194 160 Q116 170 38 160 Z" fill="#F8D268" stroke="#5A3E2A" stroke-width="1.9"/>
      <path d="M58 66 Q72 54 96 54 L84 158 Q60 158 46 156 Z" fill="#FFE89C" fill-opacity="0.52"/>
      <path d="M150 56 Q168 58 174 66 L192 158 Q174 161 156 161 Z" fill="#E0AE38" fill-opacity="0.45"/>
      <path d="M56 78 L60 62 Q66 46 116 46 Q166 46 172 62 L176 78 Q162 86 152 74 Q140 90 128 76 Q114 92 100 76 Q86 88 76 74 Q66 84 56 78 Z" fill="#8B451E" stroke="#4A2410" stroke-width="1.7"/>
      <ellipse cx="94" cy="58" rx="18" ry="5" fill="#FFF6D6" fill-opacity="0.42"/>
      <path d="M98 48 Q104 38 116 40 Q128 38 134 48 Q116 52 98 48 Z" fill="#FFFDF6" stroke="#5A3E2A" stroke-width="1.4"/>
      <path d="M116 39 Q122 22 135 18" fill="none" stroke="#5A3E2A" stroke-width="1.6" stroke-linecap="round"/>
      <circle cx="116" cy="36" r="9.5" fill="#E85A68" stroke="#5A3E2A" stroke-width="1.6"/>
      <circle cx="113" cy="33" r="2.6" fill="#FFE6EA"/>
    </svg>`,
    tier4: `<svg viewBox="0 0 900 400" preserveAspectRatio="xMidYMax slice" xmlns="http://www.w3.org/2000/svg">
      <path d="M-40 420 L-40 384 Q150 394 320 388 Q510 382 700 392 Q820 395 940 382 L940 420 Z" fill="#D6C272"/>
      <path d="M-40 384 Q150 394 320 388 Q510 382 700 392 Q820 395 940 382" fill="none" stroke="#8C7442" stroke-opacity="0.52" stroke-width="1.2"/>
    </svg>`,
  },

  ice: {
    tier1: `<svg viewBox="0 0 900 400" preserveAspectRatio="xMidYMax slice" xmlns="http://www.w3.org/2000/svg">
      <defs><linearGradient id="ck4_i_t1" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#D4E6C2"/><stop offset="100%" stop-color="#BBD5A6"/></linearGradient></defs>
      <path d="M-40 420 L-40 326 Q140 302 310 322 Q480 340 660 306 Q800 286 940 314 L940 420 Z" fill="url(#ck4_i_t1)"/>
      <path d="M-40 326 Q140 302 310 322 Q480 340 660 306 Q800 286 940 314" fill="none" stroke="#7A8E74" stroke-opacity="0.52" stroke-width="1.3"/>
    </svg>`,
    tier2: `<svg viewBox="0 0 900 400" preserveAspectRatio="xMidYMax slice" xmlns="http://www.w3.org/2000/svg">
      <defs><linearGradient id="ck4_i_t2" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#DCE9C2"/><stop offset="100%" stop-color="#C1D8A4"/></linearGradient></defs>
      <path d="M-40 420 L-40 342 Q170 326 350 344 Q540 356 730 330 Q830 316 940 334 L940 420 Z" fill="url(#ck4_i_t2)"/>
      <path d="M-40 342 Q170 326 350 344 Q540 356 730 330 Q830 316 940 334" fill="none" stroke="#6E8268" stroke-opacity="0.56" stroke-width="1.3"/>
      <!-- Smooth curved stream starting flush from horizon ridge (no pointy beak!) + arched wooden bridge -->
      <path d="M446 349 Q492 363 482 380 Q468 396 410 412 L326 412 Q398 394 428 377 Q446 364 438 349 Z" fill="#AEE0F6" stroke="#72A4C4" stroke-opacity="0.62" stroke-width="1.2"/>
      <path d="M448 369 Q462 373 454 380 M388 396 Q410 394 420 402" fill="none" stroke="#FFFFFF" stroke-opacity="0.85" stroke-width="1.5" stroke-linecap="round"/>
      <g transform="translate(402, 344)">
        <path d="M0 30 Q46 8 92 30 L86 40 Q46 21 6 40 Z" fill="#C9986A" stroke="#5A4236" stroke-width="1.6"/>
        <path d="M6 19 Q46 -1 86 19" fill="none" stroke="#5A4236" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M16 26 V14 M46 16 V6 M76 26 V14" stroke="#5A4236" stroke-width="1.6"/>
      </g>
    </svg>`,
    heroL: `<svg viewBox="0 0 190 198" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="86" cy="182" rx="54" ry="8" fill="#748D64" fill-opacity="0.24"/>
      <path d="M74 182 Q78 136 73 102 L94 102 Q90 136 96 182 Z" fill="#8E6854" stroke="#523C34" stroke-width="1.7"/>
      <path d="M36 92 Q24 58 58 46 Q74 22 110 34 Q146 38 148 74 Q158 104 128 114 Q96 122 62 114 Q34 110 36 92 Z" fill="#F9B8CE" stroke="#684A4E" stroke-width="1.7"/>
      <path d="M44 82 Q40 56 68 48 Q84 30 112 42 Q138 46 138 72 Q122 68 94 74 Q66 72 44 82 Z" fill="#FFDCE8" fill-opacity="0.72"/>
      <circle cx="62" cy="68" r="14" fill="#FFF0F5" fill-opacity="0.58"/>
      <circle cx="110" cy="62" r="16" fill="#FFF0F5" fill-opacity="0.52"/>
    </svg>`,
    heroR: `<svg viewBox="0 0 156 130" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="92" cy="116" rx="44" ry="7" fill="#6F865E" fill-opacity="0.24"/>
      <path d="M48 116 Q46 74 82 68 Q120 64 132 98 Q134 116 118 118 L58 118 Z" fill="#CFD9DF" stroke="#5A666E" stroke-width="1.7"/>
      <path d="M60 86 Q78 73 102 78" fill="none" stroke="#FFFFFF" stroke-opacity="0.70" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M26 118 Q30 100 46 104 Q56 96 66 118 Z" fill="#A6C886" stroke="#5E7054" stroke-width="1.3"/>
      <circle cx="38" cy="110" r="3" fill="#FFD4E2"/><circle cx="52" cy="112" r="2.6" fill="#FFFDF7"/>
    </svg>`,
    tier4: `<svg viewBox="0 0 900 400" preserveAspectRatio="xMidYMax slice" xmlns="http://www.w3.org/2000/svg">
      <path d="M-40 420 L-40 384 Q150 394 320 388 Q510 382 700 392 Q820 395 940 382 L940 420 Z" fill="#B2CC94"/>
      <path d="M-40 384 Q150 394 320 388 Q510 382 700 392 Q820 395 940 382" fill="none" stroke="#687C5C" stroke-opacity="0.50" stroke-width="1.2"/>
    </svg>`,
  },
};

const CK4_GL_VERT = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`;

const CK4_GL_FRAG = `
precision mediump float;
varying vec2 v_uv;
uniform float u_time;
uniform vec2 u_res;
uniform vec2 u_pan;
uniform float u_mode; // 0=dark(Hachiware), 1=light(Chiikawa), 2=sand(Usagi), 3=ice(Momonga)

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.52;
  mat2 m = mat2(0.80, -0.60, 0.60, 0.80);
  for (int i = 0; i < 4; i++) {
    v += a * vnoise(p);
    p = m * p * 2.04 + vec2(13.1, 7.7);
    a *= 0.48;
  }
  return v;
}

void main() {
  vec2 uv = v_uv;
  float aspect = u_res.x / max(1.0, u_res.y);
  vec2 p = vec2((uv.x - 0.5) * aspect, uv.y);

  // Subtle parallax UV for clouds & stars
  vec2 cUv = vec2(p.x * 1.45 + u_time * 0.018 + u_pan.x * 0.06, uv.y * 2.4 + u_pan.y * 0.03);
  float n1 = fbm(cUv);
  float n2 = fbm(cUv * 1.9 - vec2(u_time * 0.011, 0.0));
  float cloud = smoothstep(0.46, 0.78, n1 * 0.68 + n2 * 0.32);
  float cloudMask = smoothstep(0.24, 0.54, uv.y) * smoothstep(0.98, 0.72, uv.y);

  vec3 col = vec3(0.0);

  if (u_mode < 0.5) {
    // 0: HACHIWARE — Deep Moonlit Night Sky + Crisp SDF Crescent Moon + Twinkling Stars + Soft Cave Hearth Spill
    vec3 topC = vec3(0.031, 0.059, 0.114);
    vec3 midC = vec3(0.068, 0.125, 0.224);
    vec3 horC = vec3(0.135, 0.228, 0.365);
    col = mix(horC, midC, smoothstep(0.15, 0.58, uv.y));
    col = mix(col, topC, smoothstep(0.55, 0.98, uv.y));

    // Drifting moonlit clouds
    vec3 cloudCol = mix(vec3(0.16, 0.26, 0.41), vec3(0.29, 0.43, 0.62), smoothstep(0.45, 0.85, uv.x));
    col = mix(col, cloudCol, cloud * cloudMask * 0.36);

    // Crisp multi-layer twinkling stars (upper 65% of sky)
    if (uv.y > 0.32) {
      vec2 sg = vec2(p.x * 16.0 + u_pan.x * 0.18, uv.y * 16.0 + u_pan.y * 0.09);
      vec2 sid = floor(sg);
      vec2 sf = fract(sg) - 0.5;
      float r = hash21(sid);
      if (r > 0.74) {
        vec2 off = (vec2(hash21(sid + 11.3), hash21(sid + 27.9)) - 0.5) * 0.62;
        float d = length(sf - off);
        float tw = 0.62 + 0.38 * sin(u_time * (1.8 + r * 3.0) + r * 28.0);
        float star = smoothstep(0.068, 0.012, d) * tw * smoothstep(0.32, 0.48, uv.y);
        vec3 sCol = r > 0.90 ? vec3(1.0, 0.95, 0.78) : vec3(0.86, 0.94, 1.0);
        col += sCol * star * 0.95;
      }
    }

    // Crisp SDF Crescent Moon at top-right (independent of aspect ratio!)
    vec2 mCenter = vec2(aspect * 0.31 + u_pan.x * 0.014, 0.82 + u_pan.y * 0.010);
    vec2 mp = p - mCenter;
    float md = length(mp);
    // Atmospheric moonlight halo
    col += vec3(0.98, 0.92, 0.72) * exp(-md * 7.5) * 0.24;
    col += vec3(0.44, 0.66, 0.95) * exp(-md * 2.8) * 0.14;
    // Exact sharp crescent SDF
    float moonR = 0.064;
    float dOuter = length(mp) - moonR;
    float dInner = length(mp - vec2(0.025, 0.016)) - moonR * 0.88;
    float crescent = smoothstep(0.004, -0.003, max(dOuter, -dInner));
    vec3 moonFill = mix(vec3(0.99, 0.93, 0.72), vec3(1.0, 0.98, 0.88), smoothstep(-0.04, 0.04, mp.y));
    col = mix(col, moonFill, crescent);

    // Subtle warm hearth aura radiating behind Hachiware's cave bottom-left
    vec2 hearthPos = vec2(-aspect * 0.34, 0.18);
    float hd = length(p - hearthPos);
    float pulse = 0.88 + 0.12 * sin(u_time * 1.7);
    col += vec3(0.95, 0.66, 0.30) * exp(-hd * 3.8) * 0.20 * pulse;

  } else if (u_mode < 1.5) {
    // 1: CHIIKAWA — Crisp Pastel Morning Sky + Soft Drifting Clouds
    vec3 topC = vec3(0.71, 0.87, 0.94);
    vec3 midC = vec3(0.83, 0.93, 0.97);
    vec3 horC = vec3(0.95, 0.98, 0.96);
    col = mix(horC, midC, smoothstep(0.18, 0.60, uv.y));
    col = mix(col, topC, smoothstep(0.55, 0.98, uv.y));
    vec2 sunP = vec2(-aspect * 0.30, 0.84);
    col += vec3(1.0, 0.97, 0.86) * exp(-length(p - sunP) * 3.2) * 0.24;
    col = mix(col, vec3(1.0, 0.995, 0.98), cloud * cloudMask * 0.56);

  } else if (u_mode < 2.5) {
    // 2: USAGI — Warm Honey-Butter Afternoon Sky
    vec3 topC = vec3(0.98, 0.91, 0.72);
    vec3 midC = vec3(0.99, 0.95, 0.83);
    vec3 horC = vec3(0.99, 0.97, 0.90);
    col = mix(horC, midC, smoothstep(0.18, 0.62, uv.y));
    col = mix(col, topC, smoothstep(0.55, 0.98, uv.y));
    vec2 sunP = vec2(aspect * 0.29, 0.83);
    col += vec3(1.0, 0.95, 0.72) * exp(-length(p - sunP) * 3.0) * 0.28;
    col = mix(col, vec3(1.0, 0.99, 0.94), cloud * cloudMask * 0.48);

  } else {
    // 3: MOMONGA — Crisp Spring-Winter Sakura Sky
    vec3 topC = vec3(0.75, 0.88, 0.94);
    vec3 midC = vec3(0.86, 0.94, 0.98);
    vec3 horC = vec3(0.95, 0.98, 0.99);
    col = mix(horC, midC, smoothstep(0.18, 0.62, uv.y));
    col = mix(col, topC, smoothstep(0.55, 0.98, uv.y));
    vec2 sunP = vec2(0.0, 0.86);
    col += vec3(1.0, 0.96, 0.98) * exp(-length(p - sunP) * 2.8) * 0.22;
    col = mix(col, vec3(1.0, 0.99, 1.0), cloud * cloudMask * 0.52);
  }

  gl_FragColor = vec4(col, 1.0);
}`;

const _ck4State = {
  root: null,
  glCanvas: null,
  gl: null,
  prog: null,
  uTime: null,
  uRes: null,
  uPan: null,
  uMode: null,
  svgWrap: null,
  sheenEl: null,
  els: null,
  themeKey: "",
  active: false,
  clock: 0,
  glAccum: 0,
  smPanX: 0,
  smPanY: 0,
  lastCssX: 999,
  lastCssY: 999,
  glFailed: false,
};

function _ck4ResolveThemeKey(themeId) {
  if (themeId === "dark" || themeId === "midnight") return "dark";
  if (themeId === "sand") return "sand";
  if (themeId === "ice") return "ice";
  return "light";
}

function _ck4InitWebGL(canvas) {
  if (!canvas) return false;
  try {
    const gl = canvas.getContext("webgl", { alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false, powerPreference: "low-power" })
      || canvas.getContext("experimental-webgl", { alpha: false, antialias: false, depth: false, stencil: false });
    if (!gl) return false;
    const compile = (type, src) => {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    };
    const vs = compile(gl.VERTEX_SHADER, CK4_GL_VERT);
    const fs = compile(gl.FRAGMENT_SHADER, CK4_GL_FRAG);
    if (!vs || !fs) return false;
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(prog, "a_pos");
    gl.useProgram(prog);
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
    _ck4State.gl = gl;
    _ck4State.prog = prog;
    _ck4State.uTime = gl.getUniformLocation(prog, "u_time");
    _ck4State.uRes = gl.getUniformLocation(prog, "u_res");
    _ck4State.uPan = gl.getUniformLocation(prog, "u_pan");
    _ck4State.uMode = gl.getUniformLocation(prog, "u_mode");
    return true;
  } catch {
    return false;
  }
}

function _ck4RenderGlFrame(forceResize = false) {
  const cvs = _ck4State.glCanvas;
  if (!cvs || !cvs.isConnected) return;
  const cw = Math.max(120, Math.round(cvs.clientWidth || 320));
  const ch = Math.max(120, Math.round(cvs.clientHeight || 376));
  const dpr = Math.min(2, window.devicePixelRatio || 1.5);
  const pw = Math.round(cw * dpr);
  const ph = Math.round(ch * dpr);
  if (forceResize || cvs.width !== pw || cvs.height !== ph) {
    cvs.width = pw;
    cvs.height = ph;
  }
  const gl = _ck4State.gl;
  if (gl && _ck4State.prog) {
    const modeVal = _ck4State.themeKey === "dark" ? 0.0 : _ck4State.themeKey === "light" ? 1.0 : _ck4State.themeKey === "sand" ? 2.0 : 3.0;
    gl.viewport(0, 0, pw, ph);
    gl.useProgram(_ck4State.prog);
    gl.uniform1f(_ck4State.uTime, _ck4State.clock);
    gl.uniform2f(_ck4State.uRes, pw, ph);
    gl.uniform2f(_ck4State.uPan, _ck4State.smPanX, _ck4State.smPanY);
    gl.uniform1f(_ck4State.uMode, modeVal);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }
}

function syncChiikawaCab4Layer(themeId, isChiikawaActive) {
  const root = document.getElementById("cabinetCk4Stage");
  const bgImg = document.getElementById("cabinetStaticBg");
  if (!root) return false;
  _ck4State.active = Boolean(isChiikawaActive);
  if (!isChiikawaActive) {
    root.classList.remove("is-active");
    if (bgImg) bgImg.style.display = "";
    return false;
  }
  if (bgImg) bgImg.style.display = "none";
  root.classList.add("is-active");

  if (_ck4State.root !== root || !root.firstElementChild) {
    _ck4State.root = root;
    _ck4State.gl = null;
    _ck4State.prog = null;
    _ck4State.themeKey = "";
    _ck4State.lastCssX = 999;
    _ck4State.lastCssY = 999;
    root.innerHTML = `
      <canvas class="ck4-gl" id="cabinetCkGlCanvas" aria-hidden="true"></canvas>
      <div class="ck4-svg-wrap" id="cabinetCkSvgWrap">
        <div class="ck4-layer ck4-tier1" data-ck4-l="t1"></div>
        <div class="ck4-layer ck4-tier2" data-ck4-l="t2"></div>
        <div class="ck4-hero ck4-heroL" data-ck4-l="hl"></div>
        <div class="ck4-hero ck4-heroR" data-ck4-l="hr"></div>
        <div class="ck4-layer ck4-tier4" data-ck4-l="t4"></div>
      </div>
      <div class="ck4-grain" aria-hidden="true"></div>
      <div class="ck4-glass-sheen" id="cabinetCkGlassSheen" aria-hidden="true"></div>`;
    _ck4State.glCanvas = root.querySelector("#cabinetCkGlCanvas");
    _ck4State.svgWrap = root.querySelector("#cabinetCkSvgWrap");
    _ck4State.sheenEl = root.querySelector("#cabinetCkGlassSheen");
    _ck4State.els = {
      t1: root.querySelector('[data-ck4-l="t1"]'),
      t2: root.querySelector('[data-ck4-l="t2"]'),
      hl: root.querySelector('[data-ck4-l="hl"]'),
      hr: root.querySelector('[data-ck4-l="hr"]'),
      t4: root.querySelector('[data-ck4-l="t4"]'),
    };
    _ck4State.glFailed = !_ck4InitWebGL(_ck4State.glCanvas);
    if (_ck4State.glFailed && _ck4State.glCanvas) {
      _ck4State.glCanvas.style.display = "none";
    }
  }

  const nextKey = _ck4ResolveThemeKey(themeId);
  if (_ck4State.themeKey !== nextKey) {
    _ck4State.themeKey = nextKey;
    root.dataset.ckTheme = nextKey;
    const sc = CK4_SVG_SCENES[nextKey] || CK4_SVG_SCENES.dark;
    if (_ck4State.els) {
      if (_ck4State.els.t1) _ck4State.els.t1.innerHTML = sc.tier1;
      if (_ck4State.els.t2) _ck4State.els.t2.innerHTML = sc.tier2;
      if (_ck4State.els.hl) _ck4State.els.hl.innerHTML = sc.heroL;
      if (_ck4State.els.hr) _ck4State.els.hr.innerHTML = sc.heroR;
      if (_ck4State.els.t4) _ck4State.els.t4.innerHTML = sc.tier4;
    }
  }
  _ck4RenderGlFrame(true);
  return true;
}

function updateChiikawaCab4Layer(dt, rotY, rotX, isOpen) {
  if (!_ck4State.active || !_ck4State.root || !_ck4State.root.isConnected) return;
  // Map continuous orbit angle smoothly into bounded parallax [-1, 1] via sin
  const tgtX = Math.sin((Number(rotY) || 0) * 0.85);
  const tgtY = Math.max(-1, Math.min(1, (Number(rotX) || 0) * 0.95));
  const k = 1 - Math.exp(-8.5 * Math.min(0.05, Math.max(0.004, dt)));
  _ck4State.smPanX += (tgtX - _ck4State.smPanX) * k;
  _ck4State.smPanY += (tgtY - _ck4State.smPanY) * k;

  const px = _ck4State.smPanX;
  const py = _ck4State.smPanY;
  const moved = Math.abs(px - _ck4State.lastCssX) > 0.003 || Math.abs(py - _ck4State.lastCssY) > 0.003;
  if (moved && _ck4State.els) {
    _ck4State.lastCssX = px;
    _ck4State.lastCssY = py;
    if (_ck4State.els.t1) _ck4State.els.t1.style.transform = `translate3d(${(-px * 4.5).toFixed(2)}px, ${(py * 1.4).toFixed(2)}px, 0)`;
    if (_ck4State.els.t2) _ck4State.els.t2.style.transform = `translate3d(${(-px * 8.5).toFixed(2)}px, ${(py * 2.4).toFixed(2)}px, 0)`;
    if (_ck4State.els.hl) _ck4State.els.hl.style.transform = `translate3d(${(-px * 12.0).toFixed(2)}px, ${(py * 3.0).toFixed(2)}px, 0)`;
    if (_ck4State.els.hr) _ck4State.els.hr.style.transform = `translate3d(${(-px * 12.0).toFixed(2)}px, ${(py * 3.0).toFixed(2)}px, 0)`;
    if (_ck4State.els.t4) _ck4State.els.t4.style.transform = `translate3d(${(-px * 15.0).toFixed(2)}px, ${(py * 3.6).toFixed(2)}px, 0)`;
    if (_ck4State.sheenEl) _ck4State.sheenEl.style.transform = `translate3d(${(px * 22.0).toFixed(1)}px, 0, 0)`;
  }

  // Throttle WebGL shader to ~30fps when open (silky smooth clouds/stars, ultra light battery on iOS Safari!)
  if (isOpen && !_ck4State.glFailed) {
    _ck4State.clock += dt;
    _ck4State.glAccum += dt;
    if (_ck4State.glAccum >= 0.032 || moved) {
      _ck4State.glAccum = 0;
      _ck4RenderGlFrame(false);
    }
  }
}

function refreshCabinetStaticBg() {
  const img = document.getElementById("cabinetStaticBg");
  if (!img) return;
  const stage = document.getElementById("giftCabinetStage");
  const rect = stage ? stage.getBoundingClientRect() : null;
  const sw = (rect && rect.width >= 120) ? rect.width : (stage ? stage.clientWidth : 0);
  const sh = (rect && rect.height >= 120) ? rect.height : (stage ? stage.clientHeight : 0);
  const themeId = document.documentElement.getAttribute("data-theme") || state.theme || "light";
  const surfId = (typeof getUiSurfaceId === "function" ? getUiSurfaceId() : (document.documentElement.getAttribute("data-surface") || "classic"));
  if (surfId === "chiikawa" && typeof syncChiikawaCab4Layer === "function" && syncChiikawaCab4Layer(themeId, true)) {
    return;
  }
  if (typeof syncChiikawaCab4Layer === "function") syncChiikawaCab4Layer(themeId, false);
  const rawDpr = typeof window !== "undefined" ? (window.devicePixelRatio || 2) : 2;
  const bgDpr = Math.min(3, Math.max(2, Number(rawDpr) || 2)).toFixed(2);
  const { w, h } = getCabinetBgDims(sw, sh);
  const propsReady = surfId === "chiikawa" ? (_ckPropsState === 2 ? "1" : "0") : "";
  const sig = `${surfId}_${themeId}_${w}x${h}@${bgDpr}${propsReady}`;
  if (img.dataset.bgSig === sig && img.getAttribute("src")) return;
  img.dataset.bgSig = sig;
  img.onerror = null;
  img.onload = null;
  img.style.opacity = "";
  img.src = buildCabinetStaticBgUrl(themeId, sw, sh, surfId);
}
/* tusach-cabinet-scenes-v145 */
