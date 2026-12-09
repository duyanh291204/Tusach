/* cabinet-scenes.js — Vẽ nền 3D Tủ kính (Classic, Manga, Star Wars, Harry Potter, LOTR, Chiikawa) */
"use strict";

const _cabBgCache = new Map();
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
  const w = Math.max(280, Math.min(1600, Math.round(rawW)));
  const h = Math.max(300, Math.min(640, Math.round(rawH)));
  return { w, h };
}

// Tọa độ & tỷ lệ chuẩn responsive cho cả 4 cảnh LOTR (dùng chung cho cả nền tĩnh & lớp 60fps -> 0 lệch trên PC/iPhone!)
function getLotrSceneMetrics(w, h) {
  const cx = w * 0.5;
  const fh = Math.round(Math.max(54, Math.min(64, h * 0.135)));
  const fy = h - fh;
  const isWide = w >= 540;
  const unit = Math.min(fy / 318, w / 350, 1.38);

  // 1. Argonath (light) — Cân đối hẻm sông Anduin trên cả mobile lẫn PC màn rộng
  const statScale = Math.min(fy / 266, w / 330, 1.44);
  const gorgeHalf = Math.min(w * 0.285, Math.max(106 * statScale, fy * 0.56));
  const leftX = cx - gorgeHalf;
  const rightX = cx + gorgeHalf;
  const riverHalfW = Math.min(w * 0.44, gorgeHalf * 1.18);

  // 2. Minas Tirith (ice) — Khóa tỷ lệ Bạch Thành theo chiều cao (không bị bẹt dẹp trên PC!)
  const mtSunX = cx - Math.min(w * 0.34, fy * 0.88);
  const mtSunY = fy * 0.16;
  const citadelH = fy * 0.72;
  const topCitadelY = fy - citadelH;
  const citadelW = Math.min(w * 0.78, citadelH * 1.48);
  const citScale = Math.max(0.78, Math.min(citadelH / 225, 1.32));
  const beaconL = [cx - Math.min(w * 0.40, fy * 1.02), fy * 0.36];
  const beaconR = [cx + Math.min(w * 0.34, fy * 0.90), fy * 0.27];

  // 3. Rivendell (midnight) — Khóa hẻm suối Bruinen, cầu đá, thác & 4 điện Tiên không bao giờ đâm vào nhau trên PC!
  const canyonHalf = Math.min(w * 0.23, fy * 0.54);
  const rvMoonX = cx + Math.min(w * 0.22, fy * 0.44);
  const rvMoonY = fy * 0.17;
  const rvSc = Math.min(fy / 285, w / 380, 1.18);
  const bridgeSpan = canyonHalf * 0.94;
  const wfLeftTopX = cx - canyonHalf * 1.06;
  const wfLeftBotX = cx - canyonHalf * 0.60;
  const wfRightTopX = cx + canyonHalf * 1.06;
  const wfRightBotX = cx + canyonHalf * 0.60;
  const sanctUL = [Math.max(44 * rvSc, cx - canyonHalf * 1.54), fy * 0.43];
  const sanctLL = [Math.max(58 * rvSc, cx - canyonHalf * 1.20), fy * 0.64];
  const sanctUR = [Math.min(w - 44 * rvSc, cx + canyonHalf * 1.54), fy * 0.42];
  const sanctLR = [Math.min(w - 58 * rvSc, cx + canyonHalf * 1.20), fy * 0.63];

  // 4. Mordor (dark) — Cân đối Mount Doom, Cổng Đen Morannon & Tháp Barad-dûr + góc tia Con Mắt Sauron khớp 100%
  const mdSpread = Math.min(w * 0.27, fy * 0.68);
  const mdX = cx - mdSpread;
  const mdPeakY = fy * 0.28;
  const mdW = Math.min(w * 0.34, fy * 0.66);
  const bdX = cx + Math.min(w * 0.28, fy * 0.72);
  const bdTop = fy * 0.19;
  const bdScale = Math.min(fy / 315, w / 360, 1.24);
  const eyeY = bdTop + 2;
  const mgX = cx + (bdX - mdX) * 0.02;
  const mgScale = Math.min(fy / 315, 1.22);
  const eyeTargetX = cx - Math.min(w * 0.05, 36);
  const eyeBaseAngle = Math.atan2(fy - eyeY, eyeTargetX - bdX) - Math.PI * 0.5;

  return {
    w, h, cx, fh, fy, isWide, unit,
    statScale, gorgeHalf, leftX, rightX, riverHalfW,
    mtSunX, mtSunY, citadelH, topCitadelY, citadelW, citScale, beaconL, beaconR,
    canyonHalf, rvMoonX, rvMoonY, rvSc, bridgeSpan,
    wfLeftTopX, wfLeftBotX, wfRightTopX, wfRightBotX,
    sanctUL, sanctLL, sanctUR, sanctLR,
    mdX, mdPeakY, mdW, bdX, bdTop, bdScale, eyeY, mgX, mgScale, eyeTargetX, eyeBaseAngle,
  };
}

// Tọa độ & tỷ lệ chuẩn responsive cho 4 Nhà Hogwarts (dùng chung cho cả nền tĩnh & lớp 60fps -> 0 lệch, 0 đè nhau trên PC/iPhone!)
function getWizardSceneMetrics(w, h) {
  const cx = w * 0.5;
  const fh = Math.round(Math.max(54, Math.min(64, h * 0.135)));
  const fy = h - fh;
  const isWide = w >= 540;
  const unit = Math.min(fy / 318, w / 350, 1.38);

  const pilW = Math.max(12, Math.round(w * 0.042));
  const archHW = Math.min(w * 0.395, fy * 0.96);
  const archTop = 10;
  const sideSpace = Math.max(18, (cx - archHW) - pilW);
  const banW = Math.max(15, Math.min(30, Math.round(Math.min(w * 0.048, sideSpace * 0.72))));
  const banH = Math.min(108, Math.round(fy * 0.33));
  const banOff = Math.round(pilW + sideSpace * 0.50);

  // Tâm bệ trưng bày trên sàn phối cảnh
  const px = cx;
  const py = fy + fh * 0.54;
  const prx = Math.min(w * 0.39, 182);
  const pry = fh * 0.36;

  // Đuốc & đèn lồng đặt GỌN DƯỚI ĐUÔI CỜ (fy * 0.62) -> 0% đè lên cờ phướn trên cả iPhone lẫn PC!
  const wallLightX = isWide ? Math.round(pilW + sideSpace * 0.24) : banOff;
  const wallLightY = Math.round(fy * 0.63);

  // 1. Gryffindor (dark) — Đại Sảnh Đường & Lâu đài Hogwarts chạng vạng + 8 Nến bay vòng cung 2 bên (chừa thoáng giữa cho Lâu đài!)
  const gSunX = cx - Math.min(w * 0.14, 88);
  const gSunY = fy * 0.38;
  const gCastleX = cx + Math.min(w * 0.02, 14);
  const gCastleBaseY = fy * 0.80;
  const gCastleSc = Math.min(fy / 290, w / 360, 1.24);
  const gTorchL = [wallLightX, wallLightY];
  const gTorchR = [w - wallLightX, wallLightY];
  const gFawkesX = cx + archHW * 0.34;
  const gFawkesY = fy * 0.27;
  const gCandleSpan = Math.min(archHW * 0.90, w * 0.38);
  const gCandles = [
    [cx - gCandleSpan * 0.80, fy * 0.30, 0.86, 0.0],
    [cx - gCandleSpan * 0.56, fy * 0.21, 0.74, 1.4],
    [cx - gCandleSpan * 0.34, fy * 0.16, 0.60, 2.7],
    [cx + gCandleSpan * 0.35, fy * 0.17, 0.62, 3.8],
    [cx + gCandleSpan * 0.57, fy * 0.22, 0.76, 4.9],
    [cx + gCandleSpan * 0.81, fy * 0.31, 0.86, 5.7],
    [cx - gCandleSpan * 0.68, fy * 0.44, 0.62, 0.9],
    [cx + gCandleSpan * 0.69, fy * 0.43, 0.64, 2.3],
  ];

  // 2. Slytherin (emerald) — Hầm đá ngầm đáy Hồ Đen & Thánh điện Phòng Chứa Bí Mật (khóa gọn 100% trong archHW!)
  const sMainHW = isWide ? Math.round(archHW * 0.57) : archHW;
  const sSideGap = isWide ? 9 : 0;
  const sSideHW = isWide ? Math.max(24, Math.floor((archHW - sMainHW - sSideGap) * 0.5)) : 0;
  const sSurfaceY = fy * 0.11;
  const sSunX = cx - Math.min(sMainHW * 0.18, 46);
  const sSquidX = cx + Math.min(sMainHW * 0.34, 88);
  const sSquidY = fy * 0.32;
  const sBasiliskX = cx + Math.min(sMainHW * 0.16, 44);
  const sBasiliskY = fy * 0.64;
  const sBrazierX = cx - Math.min(sMainHW * 0.36, 86);
  const sBrazierY = fy * 0.72;
  const sTorchL = [wallLightX, wallLightY];
  const sTorchR = [w - wallLightX, wallLightY];

  // 3. Ravenclaw (midnight) — Tháp Thiên Văn Đêm Ngân Hà & Thần Hộ Mệnh Hươu Đực
  const rMoonX = cx + Math.min(w * 0.19, 126);
  const rMoonY = fy * 0.20;
  const rScopeX = cx - Math.min(archHW * 0.62, 148);
  const rScopeY = fy * 0.78;
  const rDoeX = cx - Math.min(archHW * 0.26, 72);
  const rDoeY = fy * 0.84;

  // 4. Hufflepuff (light) — Nhà Kính Thảo Dược Học & Thung Lũng Bình Minh (Bằng mã Buckbeak · Hogwarts nắng sớm · Nhà kính Victorian)
  const hSunX = cx - Math.min(w * 0.22, 134);
  const hSunY = fy * 0.17;
  const hBuckbeakX = cx - archHW * 0.18;
  const hBuckbeakY = fy * 0.34;
  const hGlassX = cx - archHW * 0.44;
  const hGlassY = fy * 0.69;
  const hCastleX = cx + archHW * 0.34;
  const hCastleY = fy * 0.59;
  const hLanternL = [wallLightX, wallLightY - 4];
  const hLanternR = [w - wallLightX, wallLightY - 4];

  return {
    w, h, cx, fh, fy, isWide, unit,
    pilW, archHW, archTop, banW, banH, banOff,
    px, py, prx, pry,
    gSunX, gSunY, gCastleX, gCastleBaseY, gCastleSc, gTorchL, gTorchR, gCandles, gFawkesX, gFawkesY,
    sMainHW, sSideGap, sSideHW, sSurfaceY, sSunX, sSquidX, sSquidY, sBasiliskX, sBasiliskY, sBrazierX, sBrazierY, sTorchL, sTorchR,
    rMoonX, rMoonY, rScopeX, rScopeY, rDoeX, rDoeY,
    hSunX, hSunY, hBuckbeakX, hBuckbeakY, hGlassX, hGlassY, hCastleX, hCastleY, hLanternL, hLanternR,
  };
}

// Tọa độ & tỷ lệ chuẩn responsive cho thế giới Chiikawa (khóa theo unit -> 0 bị kéo dẹt hay xô lệch trên PC 900x460 & Mobile 368x376!)
function getChiikawaSceneMetrics(w, h) {
  const cx = w * 0.5;
  const fh = Math.round(Math.max(54, Math.min(64, h * 0.135)));
  const fy = h - fh;
  const isWide = w >= 540;
  const unit = Math.min(fy / 318, w / 350, 1.38);

  // Nguồn sáng bình minh chếch trên-phải, chiếu xiên mềm qua thung lũng
  const sunX = cx + Math.min(w * 0.17, fy * 0.44);
  const sunY = fy * 0.21;

  // Khóa khoảng cách 2 Hero Landmarks quanh quả cầu 3D trung tâm (chừa thoáng tuyệt đối ở cx, fy * 0.44!)
  const spread = Math.min(w * 0.305, fy * 0.72);
  const houseX = cx - spread;
  const houseY = fy * 0.855;
  const houseSc = unit * 1.12;

  const boardX = cx + spread;
  const boardY = fy * 0.87;
  const boardSc = unit * 1.06;

  // Tọa độ khớp 100% giữa nền tĩnh và lớp 60fps (cửa sổ ấm, 2 đèn lồng, ống khói, cầu gỗ, dòng suối)
  const winX = houseX + 12.2 * houseSc;
  const winY = houseY - 19.5 * houseSc;
  const chimneyX = houseX + 14.5 * houseSc;
  const chimneyY = houseY - 49.0 * houseSc;
  const lanternLX = houseX - 30.0 * houseSc;
  const lanternLY = houseY - 21.5 * houseSc;
  const lanternRX = boardX + 26.5 * boardSc;
  const lanternRY = boardY - 30.5 * boardSc;

  const bridgeX = cx;
  const bridgeY = fy * 0.865;
  const bridgeHalfW = Math.min(spread * 0.36, 44 * unit);
  const streamTopX = cx - Math.min(w * 0.025, 16);
  const streamTopY = fy * 0.72;
  const streamFloorHalfW = Math.min(w * 0.16, 72 * unit);

  return {
    w, h, cx, fh, fy, isWide, unit,
    sunX, sunY, spread,
    houseX, houseY, houseSc,
    boardX, boardY, boardSc,
    winX, winY, chimneyX, chimneyY,
    lanternLX, lanternLY, lanternRX, lanternRY,
    bridgeX, bridgeY, bridgeHalfW,
    streamTopX, streamTopY, streamFloorHalfW,
  };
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
  // 0C. PHONG CÁCH TRUNG ĐỊA v149 — CHAU CHUỐT MÂY · ÁNH SÁNG VOLUMETRIC · FIX CHUẨN PC 4 VÙNG ĐẤT
  //     (MINAS TIRITH · RIVENDELL · MORDOR · ARGONATH SÔNG ANDUIN)
  // =========================================================================
  if (surf === "lotr") {
    const M = getLotrSceneMetrics(w, h);
    const { cx, isWide, unit } = M;
    const isIce = key === "ice";

    // Helper 1: Mây Cumulus màu nước đa múi mềm + Viền sáng ngược Alpha-Offset (tỏa sáng tự nhiên, 0 chấm sâu róm, 0 boomerang cứng!)
    const drawLotrPainterlyCloud = (clx, cly, sc, opts = {}) => {
      const {
        topCol = "#FFFFFF",
        midCol = "#E8EEF5",
        botCol = "#9FB4CA",
        shadeCol = "rgba(82,110,142,0.34)",
        bounceCol = "rgba(255,232,196,0.22)",
        rimCol = "rgba(255,252,238,0.96)",
        glowRgb = "255,244,212",
        glowAlpha = 0.36,
        sunDir = 1,
        litFromBottom = false,
        alpha = 0.90,
        variant = 0,
      } = opts;

      // Bố cục múi mây bất đối xứng tự nhiên kiểu mây cuồn cuộn hội họa (mỗi múi là radial-gradient mềm)
      const puffs =
        variant === 1
          ? [
              [-54, 11, 18], [-38, 4, 24], [-18, -6, 29], [2, -11, 27],
              [22, -4, 24], [40, 5, 20], [56, 11, 15],
              [-28, 12, 22], [-4, 11, 26], [18, 12, 23], [36, 12, 18],
            ]
          : variant === 2
          ? [
              [-44, 10, 16], [-26, 2, 22], [-6, -7, 25], [14, -3, 22],
              [32, 5, 18], [46, 10, 14],
              [-16, 11, 20], [8, 11, 21], [26, 11, 17],
            ]
          : [
              [-58, 12, 18], [-40, 4, 25], [-20, -4, 28], [0, -14, 33],
              [21, -7, 27], [39, 2, 23], [55, 9, 17], [66, 13, 12],
              [-32, 13, 22], [-8, 12, 27], [16, 12, 25], [38, 13, 20],
            ];

      const cw = 260, ch = 128;
      const cx0 = cw * 0.5, cy0 = ch * 0.58;

      // Step 1: Dựng bản đồ alpha mềm của đám mây (soft feathered cumulus silhouette)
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
      // Làm phẳng nhẹ chân mây để mây bồng bềnh tự nhiên thay vì tròn xoe như cục bông
      mctx.globalCompositeOperation = "destination-in";
      const baseCut = mctx.createLinearGradient(0, -54, 0, 32);
      baseCut.addColorStop(0, "rgba(0,0,0,1)");
      baseCut.addColorStop(0.76, "rgba(0,0,0,1)");
      baseCut.addColorStop(0.92, "rgba(0,0,0,0.42)");
      baseCut.addColorStop(1, "rgba(0,0,0,0)");
      mctx.fillStyle = baseCut;
      mctx.fillRect(-cx0, -cy0, cw, ch);

      // Step 2: Tạo mặt nạ ÁNH SÁNG NGƯỢC (Alpha-Offset Backlit Rim Light) ôm khít 100% đường viền từng múi mây!
      const rimC = document.createElement("canvas");
      rimC.width = cw; rimC.height = ch;
      const rctx = rimC.getContext("2d");
      rctx.drawImage(maskC, 0, 0);
      rctx.globalCompositeOperation = "source-in";
      rctx.fillStyle = rimCol;
      rctx.fillRect(0, 0, cw, ch);
      // Đục bỏ phần lõi thân mây bằng chính maskC dịch ngược hướng nguồn sáng -> chỉ giữ lại dải viền sáng hữu cơ siêu mịn!
      rctx.globalCompositeOperation = "destination-out";
      const offX = -sunDir * 3.8;
      const offY = litFromBottom ? -5.0 : 5.4;
      rctx.drawImage(maskC, offX, offY);

      // Step 3: Tô màu & đổ khối toàn bộ thân mây trên bodyC
      const bodyC = document.createElement("canvas");
      bodyC.width = cw; bodyC.height = ch;
      const bctx = bodyC.getContext("2d");
      bctx.drawImage(maskC, 0, 0);
      bctx.globalCompositeOperation = "source-in";
      const bodyG = bctx.createLinearGradient(0, cy0 - 44, 0, cy0 + 24);
      bodyG.addColorStop(0, topCol);
      bodyG.addColorStop(0.52, midCol);
      bodyG.addColorStop(1, botCol);
      bctx.fillStyle = bodyG;
      bctx.fillRect(0, 0, cw, ch);

      // Đổ khối bóng bụng mây + ánh phản xạ mặt đất dịu
      bctx.globalCompositeOperation = "source-atop";
      const shG = bctx.createLinearGradient(0, cy0 - 12, 0, cy0 + 24);
      shG.addColorStop(0, "rgba(0,0,0,0)");
      shG.addColorStop(0.48, shadeCol);
      shG.addColorStop(0.84, shadeCol);
      shG.addColorStop(1, bounceCol);
      bctx.fillStyle = shG;
      bctx.fillRect(0, 0, cw, ch);

      // Step 4: Ghép hoàn chỉnh lên canvas chính: (1) Hào quang khí quyển phía sau -> (2) Thân mây -> (3) Viền sáng ngược rực rỡ
      const drawW = cw * sc * 0.72;
      const drawH = ch * sc * 0.72;
      const dx0 = clx - drawW * 0.5;
      const dy0 = cly - drawH * 0.56;

      ctx.save();
      ctx.globalAlpha = alpha;

      // 4A. Hào quang khí quyển mềm tỏa rộng sau lưng cụm mây hướng nguồn sáng
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      ctx.translate(clx + sunDir * 6 * sc, cly + (litFromBottom ? 8 : -7) * sc);
      ctx.scale(1.0, 0.48);
      const hgR = 72 * sc;
      const hg = ctx.createRadialGradient(0, 0, 6 * sc, 0, 0, hgR);
      hg.addColorStop(0, `rgba(${glowRgb}, ${Math.min(0.62, glowAlpha * 1.25).toFixed(3)})`);
      hg.addColorStop(0.48, `rgba(${glowRgb}, ${(glowAlpha * 0.42).toFixed(3)})`);
      hg.addColorStop(1, `rgba(${glowRgb}, 0)`);
      ctx.fillStyle = hg;
      ctx.beginPath(); ctx.arc(0, 0, hgR, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // 4B. Thân mây màu nước mềm mại
      ctx.drawImage(bodyC, dx0, dy0, drawW, drawH);

      // 4C. Lớp viền sáng ngược Alpha-Offset (tỏa bloom nhẹ + viền sáng trong trẻo trên từng múi mây!)
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      ctx.globalAlpha = alpha * 0.50;
      ctx.drawImage(rimC, dx0 - drawW * 0.025 + sunDir * 1.4, dy0 - drawH * 0.025 + (litFromBottom ? 1.5 : -1.5), drawW * 1.05, drawH * 1.05);
      ctx.globalAlpha = alpha * 0.88;
      ctx.drawImage(rimC, dx0, dy0, drawW, drawH);
      ctx.restore();

      ctx.restore();
      if (typeof releaseCanvas === "function") {
        releaseCanvas(maskC);
        releaseCanvas(rimC);
        releaseCanvas(bodyC);
      }
    };

    // Helper 2: Dải mây tầng cao / sương elip scale đúng tỷ lệ (KHÔNG BAO GIỜ bị cắt cạnh cứng!)
    const drawLotrSoftWisps = (wisps, rgb, maxA = 0.26) => {
      ctx.save();
      for (let i = 0; i < wisps.length; i++) {
        const [wx, wy, rxW, ryW, rot, mul] = wisps[i];
        ctx.save();
        ctx.translate(wx, wy);
        ctx.rotate(rot || 0);
        ctx.scale(1, ryW / Math.max(1, rxW));
        const wg = ctx.createRadialGradient(0, 0, 2, 0, 0, rxW);
        wg.addColorStop(0, `rgba(${rgb}, ${(maxA * (mul ?? 1)).toFixed(3)})`);
        wg.addColorStop(0.55, `rgba(${rgb}, ${(maxA * 0.40 * (mul ?? 1)).toFixed(3)})`);
        wg.addColorStop(1, `rgba(${rgb}, 0)`);
        ctx.fillStyle = wg;
        ctx.beginPath();
        ctx.arc(0, 0, rxW, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    };

    // Helper 3: Chùm tia sáng volumetric feather mềm 4 chiều (0 mép tam giác/hình thang cứng!)
    const drawLotrFeatheredRays = (cfg) => {
      const {
        srcX = cx,
        srcY = fy * 0.15,
        coreRgb = "255,250,232",
        midRgb = "255,232,192",
        edgeRgb = "210,232,252",
        alpha = 0.22,
        targets = [-0.24, -0.05, 0.14],
        raySpread = 0.24,
      } = cfg;
      const rayC = document.createElement("canvas");
      rayC.width = 140;
      rayC.height = 240;
      const rctx = rayC.getContext("2d");
      const vG = rctx.createLinearGradient(70, 0, 70, 240);
      vG.addColorStop(0, `rgba(${coreRgb}, 0)`);
      vG.addColorStop(0.14, `rgba(${coreRgb}, 0.90)`);
      vG.addColorStop(0.50, `rgba(${midRgb}, 0.52)`);
      vG.addColorStop(0.84, `rgba(${edgeRgb}, 0.14)`);
      vG.addColorStop(1, `rgba(${edgeRgb}, 0)`);
      rctx.fillStyle = vG;
      rctx.beginPath();
      rctx.moveTo(54, 0);
      rctx.lineTo(86, 0);
      rctx.lineTo(136, 240);
      rctx.lineTo(4, 240);
      rctx.closePath();
      rctx.fill();
      rctx.globalCompositeOperation = "destination-in";
      const hMask = rctx.createLinearGradient(0, 0, 140, 0);
      hMask.addColorStop(0, "rgba(0,0,0,0)");
      hMask.addColorStop(0.24, "rgba(0,0,0,0.84)");
      hMask.addColorStop(0.50, "rgba(0,0,0,1)");
      hMask.addColorStop(0.76, "rgba(0,0,0,0.84)");
      hMask.addColorStop(1, "rgba(0,0,0,0)");
      rctx.fillStyle = hMask;
      rctx.fillRect(0, 0, 140, 240);

      ctx.save();
      ctx.globalCompositeOperation = "screen";
      for (let i = 0; i < targets.length; i++) {
        const endX = cx + targets[i] * Math.min(w, fy * 2.15);
        const endY = fy + 20;
        const dx = endX - srcX;
        const dy = endY - srcY;
        const len = Math.hypot(dx, dy);
        const ang = Math.atan2(dy, dx) - Math.PI * 0.5;
        const rw = (i % 2 === 0 ? raySpread : raySpread * 0.78) * Math.min(w * 0.78, 420);
        ctx.save();
        ctx.translate(srcX, srcY);
        ctx.rotate(ang);
        ctx.globalAlpha = alpha * (i % 2 === 0 ? 1.0 : 0.76);
        ctx.drawImage(rayC, -rw * 0.5, -10, rw, len + 18);
        ctx.restore();
      }
      ctx.restore();
      if (typeof releaseCanvas === "function") releaseCanvas(rayC);
    };

    // Helper 4: Bóng chim / Đại bàng phương Bắc tạo cảm giác công trình khổng lồ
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

    // Helper 5: Bóng Fellbeast (Thú bay Nazgûl) trên bầu trời Mordor
    const drawFellbeast = (fx, fyPos, sc, tilt, bodyCol, rimCol) => {
      ctx.save();
      ctx.translate(fx, fyPos);
      ctx.rotate(tilt || 0);
      ctx.scale(sc, sc);
      ctx.fillStyle = bodyCol;
      ctx.beginPath();
      ctx.moveTo(-2, 0);
      ctx.quadraticCurveTo(-10, -10, -21, -5.5);
      ctx.quadraticCurveTo(-16, -2.5, -18, 1.5);
      ctx.quadraticCurveTo(-12.5, -0.8, -11.5, 3.0);
      ctx.quadraticCurveTo(-6.5, 0.5, -2.5, 2.8);
      ctx.quadraticCurveTo(-0.5, 8.5, 1.2, 13.5);
      ctx.lineTo(2.4, 11.2);
      ctx.quadraticCurveTo(1.6, 7.2, 2.6, 2.8);
      ctx.quadraticCurveTo(6.5, 0.5, 11.5, 3.0);
      ctx.quadraticCurveTo(12.5, -0.8, 18, 1.5);
      ctx.quadraticCurveTo(16, -2.5, 21, -5.5);
      ctx.quadraticCurveTo(10, -10, 2, 0);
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
    // SCENE A: MINAS TIRITH (ice) — BẠCH THÀNH 7 TẦNG CHUẨN TỶ LỆ PC & MOBILE ·
    // MÂY BÌNH MINH ĐA LỚP · TIA NẮNG VOLUMETRIC · ĐÀI LỬA HIỆU KHỚP ĐỈNH BẠCH SƠN
    // -------------------------------------------------------------------------
    if (isIce) {
      const { mtSunX, mtSunY, citadelW, topCitadelY, citScale, beaconL, beaconR } = M;

      // 1. Bầu trời bình minh Bạch Sơn 5 mốc sâu & mượt
      const skyG = ctx.createLinearGradient(0, 0, 0, fy);
      skyG.addColorStop(0, "#1A3558");
      skyG.addColorStop(0.24, "#366190");
      skyG.addColorStop(0.54, "#74A1CA");
      skyG.addColorStop(0.80, "#C2DBEE");
      skyG.addColorStop(1, "#F6ECDC");
      ctx.fillStyle = skyG;
      ctx.fillRect(0, 0, w, fy);

      // Nguồn nắng sớm phương Đông tỏa ấm sang Bạch Sơn & Bạch Thành
      const sunGlow = ctx.createRadialGradient(mtSunX, mtSunY, 4, mtSunX, mtSunY, Math.max(w * 0.48, 250));
      sunGlow.addColorStop(0, "rgba(255, 252, 236, 0.90)");
      sunGlow.addColorStop(0.22, "rgba(255, 238, 198, 0.46)");
      sunGlow.addColorStop(0.52, "rgba(212, 234, 252, 0.18)");
      sunGlow.addColorStop(1, "rgba(212, 234, 252, 0)");
      ctx.fillStyle = sunGlow;
      ctx.fillRect(0, 0, w, fy);

      // Dải mây bình minh tầng cao (cirrus) + 5 cụm mây bông đa tầng bắt nắng sớm
      drawLotrSoftWisps([
        [cx - w * 0.24, fy * 0.11, Math.min(w * 0.22, 165), 8.5, -0.04, 0.92],
        [cx + w * 0.26, fy * 0.12, Math.min(w * 0.24, 175), 8.0, 0.03, 0.78],
        [cx + w * 0.04, fy * 0.24, Math.min(w * 0.28, 200), 9.5, -0.02, 0.65],
      ], "255,250,238", 0.34);

      const mtCloudL = {
        topCol: "#FFFDF7", midCol: "#F4F7FC", botCol: "#B4CCE4",
        shadeCol: "rgba(92,126,164,0.26)", bounceCol: "rgba(255,238,208,0.28)",
        rimCol: "rgba(255,252,238,0.95)", glowRgb: "255,244,212", glowAlpha: 0.36,
        sunDir: -1, alpha: 0.90, variant: 0,
      };
      const mtCloudR = {
        topCol: "#FFFDF9", midCol: "#E6F0FA", botCol: "#9CB7D4",
        shadeCol: "rgba(74,106,144,0.28)", bounceCol: "rgba(216,234,252,0.22)",
        rimCol: "rgba(255,252,240,0.88)", glowRgb: "220,238,255", glowAlpha: 0.28,
        sunDir: -1, alpha: 0.84, variant: 1,
      };
      const mtCloudSc = Math.min(unit * 1.05, 1.32);
      drawLotrPainterlyCloud(cx - Math.min(w * 0.33, 270), fy * 0.21, 1.12 * mtCloudSc, mtCloudL);
      drawLotrPainterlyCloud(cx + Math.min(w * 0.34, 285), fy * 0.17, 1.15 * mtCloudSc, mtCloudR);
      drawLotrPainterlyCloud(cx - Math.min(w * 0.12, 110), fy * 0.14, 0.82 * mtCloudSc, { ...mtCloudL, variant: 2, alpha: 0.82 });
      drawLotrPainterlyCloud(cx + Math.min(w * 0.15, 130), fy * 0.25, 0.78 * mtCloudSc, { ...mtCloudR, variant: 2, alpha: 0.74 });
      if (isWide) {
        drawLotrPainterlyCloud(w * 0.08, fy * 0.29, 0.88 * mtCloudSc, { ...mtCloudL, variant: 1, alpha: 0.72 });
        drawLotrPainterlyCloud(w * 0.92, fy * 0.28, 0.86 * mtCloudSc, { ...mtCloudR, variant: 0, alpha: 0.70 });
      }

      // 7 ngôi sao Gondor ánh bạc hình vòng cung thanh mảnh trên vòm trời cao
      const arcR = Math.min(w * 0.22, fy * 0.42, 138);
      for (let k = -3; k <= 3; k++) {
        const ang = -Math.PI * 0.5 + k * 0.27;
        const sx = cx + Math.cos(ang) * arcR;
        const sy = 18 + Math.sin(ang) * (arcR * 0.24) + 18;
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

      // 2. DÃY BẠCH SƠN (WHITE MOUNTAINS / MOUNT MINDOLLUIN) — ĐI QUA CHÍNH XÁC TỌA ĐỘ 2 ĐÀI LỬA HIỆU!
      const farMtG = ctx.createLinearGradient(0, fy * 0.20, 0, fy * 0.86);
      farMtG.addColorStop(0, "rgba(170, 196, 222, 0.74)");
      farMtG.addColorStop(0.56, "rgba(196, 214, 234, 0.52)");
      farMtG.addColorStop(1, "rgba(234, 242, 250, 0.20)");
      ctx.fillStyle = farMtG;
      ctx.beginPath();
      ctx.moveTo(0, fy);
      [
        [0, 0.47], [0.06, 0.39], [0.13, 0.33], [0.20, 0.38], [0.27, 0.29], [0.35, 0.34],
        [0.43, 0.23], [0.50, 0.19], [0.58, 0.28], [0.66, 0.23], [0.74, 0.32], [0.82, 0.25],
        [0.90, 0.34], [0.96, 0.38], [1.0, 0.34],
      ].forEach(([px, py]) => ctx.lineTo(w * px, fy * py));
      ctx.lineTo(w, fy);
      ctx.closePath();
      ctx.fill();

      // Khối núi chính Mount Mindolluin & 2 đỉnh Bạch Sơn khóa chính xác tại beaconL & beaconR!
      const bLX = beaconL[0], bLY = beaconL[1];
      const bRX = beaconR[0], bRY = beaconR[1];
      const mindRidge = [
        [0, fy * 0.48],
        [bLX * 0.52, fy * 0.43],
        [bLX, bLY],
        [bLX + (cx - bLX) * 0.28, fy * 0.45],
        [bLX + (cx - bLX) * 0.56, fy * 0.36],
        [cx - citadelW * 0.24, fy * 0.26],
        [cx - citadelW * 0.08, fy * 0.18],
        [cx, fy * 0.14],
        [cx + citadelW * 0.10, fy * 0.21],
        [cx + citadelW * 0.26, fy * 0.32],
        [cx + (bRX - cx) * 0.64, fy * 0.36],
        [bRX, bRY],
        [bRX + (w - bRX) * 0.42, fy * 0.36],
        [bRX + (w - bRX) * 0.74, fy * 0.33],
        [w, fy * 0.43],
      ];

      const mindG = ctx.createLinearGradient(0, fy * 0.14, 0, fy);
      mindG.addColorStop(0, "#4B6888");
      mindG.addColorStop(0.42, "#607D9E");
      mindG.addColorStop(0.76, "#88A4BF");
      mindG.addColorStop(1, "#BDD0E3");
      ctx.fillStyle = mindG;
      ctx.beginPath();
      ctx.moveTo(0, fy);
      mindRidge.forEach(([px, py]) => ctx.lineTo(px, py));
      ctx.lineTo(w, fy);
      ctx.closePath();
      ctx.fill();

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
      drawSoftRidgeHighlight([[bLX, bLY], [bLX * 0.52, fy * 0.43], [bLX * 0.18, fy * 0.64], [bLX + 14, fy * 0.62]], 0.44);
      drawSoftRidgeHighlight([[cx, fy * 0.14], [cx - citadelW * 0.08, fy * 0.18], [cx - citadelW * 0.24, fy * 0.26], [cx - citadelW * 0.34, fy * 0.52], [cx - 4, fy * 0.48]], 0.54);
      drawSoftRidgeHighlight([[bRX, bRY], [cx + (bRX - cx) * 0.64, fy * 0.36], [bRX - 36, fy * 0.56], [bRX + 6, fy * 0.52]], 0.42);

      // Sườn đổ bóng xanh lam sâu bên phải tạo khối 3D
      ctx.fillStyle = "rgba(36, 58, 86, 0.34)";
      [
        [[cx, fy * 0.14], [cx + citadelW * 0.10, fy * 0.21], [cx + citadelW * 0.26, fy * 0.32], [cx + citadelW * 0.22, fy * 0.56], [cx - 2, fy * 0.46]],
        [[bRX, bRY], [bRX + (w - bRX) * 0.42, fy * 0.36], [bRX + (w - bRX) * 0.74, fy * 0.33], [bRX + (w - bRX) * 0.58, fy * 0.64], [bRX - 2, fy * 0.52]],
      ].forEach((sh) => {
        ctx.beginPath();
        ctx.moveTo(sh[0][0], sh[0][1]);
        for (let k = 1; k < sh.length; k++) ctx.lineTo(sh[k][0], sh[k][1]);
        ctx.closePath();
        ctx.fill();
      });

      // Rim light ánh bình minh dọc đường đỉnh Mindolluin
      ctx.strokeStyle = "rgba(255, 249, 234, 0.48)";
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      mindRidge.forEach(([px, py], idx) => {
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();

      // 2 Đài lửa hiệu Gondor (Beacons of Gondor) đặt ĐÚNG đỉnh núi ở beaconL & beaconR!
      [beaconL, beaconR].forEach(([bcnX, bcnY], bIdx) => {
        const bR = bIdx === 0 ? 19 : 15;
        const bcnG = ctx.createRadialGradient(bcnX, bcnY - 1, 0.6, bcnX, bcnY - 1, bR);
        bcnG.addColorStop(0, "rgba(255, 250, 212, 0.98)");
        bcnG.addColorStop(0.30, "rgba(255, 166, 54, 0.68)");
        bcnG.addColorStop(0.66, "rgba(232, 92, 24, 0.18)");
        bcnG.addColorStop(1, "rgba(232, 92, 24, 0)");
        ctx.fillStyle = bcnG;
        ctx.beginPath();
        ctx.arc(bcnX, bcnY - 1, bR, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#FFF7CC";
        ctx.beginPath();
        ctx.arc(bcnX, bcnY - 1.5, 1.85, 0, Math.PI * 2);
        ctx.fill();
      });

      // Đồi thảo nguyên Pelennor mềm mại hai bên chân Bạch Thành (không tạo gờ cắt ngang phía sau thành)
      const hillG = ctx.createLinearGradient(0, fy * 0.58, 0, fy);
      hillG.addColorStop(0, "#6E8AA6");
      hillG.addColorStop(0.55, "#536E8A");
      hillG.addColorStop(1, "#374E68");
      ctx.fillStyle = hillG;
      ctx.beginPath();
      ctx.moveTo(0, fy);
      ctx.lineTo(0, fy * 0.62);
      ctx.quadraticCurveTo(w * 0.16, fy * 0.57, cx - citadelW * 0.34, fy * 0.73);
      ctx.quadraticCurveTo(cx, fy * 0.78, cx + citadelW * 0.34, fy * 0.73);
      ctx.quadraticCurveTo(w * 0.84, fy * 0.57, w, fy * 0.63);
      ctx.lineTo(w, fy);
      ctx.closePath();
      ctx.fill();

      // Sương khí quyển tách lớp chân Mindolluin với 7 tầng thành (elip scale đúng chuẩn)
      drawLotrSoftWisps([
        [cx, fy * 0.56, Math.min(w * 0.54, 380), fy * 0.11, 0, 1.0],
        [cx - citadelW * 0.38, fy * 0.68, Math.min(w * 0.28, 190), fy * 0.08, -0.04, 0.82],
        [cx + citadelW * 0.38, fy * 0.68, Math.min(w * 0.28, 190), fy * 0.08, 0.04, 0.76],
      ], "242,248,255", 0.36);

      // 3. BẠCH THÀNH MINAS TIRITH 7 TẦNG — TỶ LỆ HÙNG VĨ CÂN ĐỐI TRÊN CẢ PC & IPHONE!
      const baseBottom = fy + 2;
      const tierCount = 7;

      ctx.save();
      ctx.fillStyle = "rgba(26, 42, 66, 0.24)";
      ctx.beginPath();
      ctx.moveTo(cx + citadelW * 0.14, topCitadelY + 14);
      ctx.lineTo(cx + citadelW * 0.58, baseBottom);
      ctx.lineTo(cx + citadelW * 0.36, baseBottom);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      for (let t = 0; t < tierCount; t++) {
        const frac = t / (tierCount - 1);
        const tw = citadelW * (0.27 + Math.pow(frac, 0.90) * 0.73);
        const yTop = topCitadelY + frac * (baseBottom - topCitadelY - 28 * citScale);
        const tierH = (baseBottom - topCitadelY) / tierCount + 16;
        const isFirstOuterWall = t === tierCount - 1;
        const archLift = (6.5 + (1 - frac) * 4.2) * citScale;

        // Kiến trúc nhà đá, mái vòm & tháp nhỏ phía sau bờ tường
        if (t >= 1) {
          const bldgCount = Math.max(6, Math.round(tw / (16 * citScale)));
          for (let b = 0; b < bldgCount; b++) {
            const u = (b + 0.5) / bldgCount;
            const bx = cx - tw * 0.45 + u * (tw * 0.90);
            if (Math.abs(bx - cx) < 17 * citScale) continue;
            const curveY = yTop + 4 - 4 * u * (1 - u) * archLift;
            const bh = (6 + ((b * 7 + t * 5) % 9)) * citScale;
            const bw = (7 + ((b * 3 + t) % 5)) * citScale;
            const isRightShade = u > 0.52;
            ctx.fillStyle = isRightShade ? "#9CB2CA" : "#F3F7FC";
            ctx.fillRect(bx - bw * 0.5, curveY - bh, bw, bh + 3);
            ctx.fillStyle = isRightShade ? "#556E8A" : "#7B98B8";
            if ((b + t) % 3 === 0) {
              ctx.beginPath();
              ctx.arc(bx, curveY - bh, bw * 0.52, Math.PI, 0);
              ctx.fill();
            } else {
              ctx.beginPath();
              ctx.moveTo(bx - bw * 0.56, curveY - bh);
              ctx.lineTo(bx, curveY - bh - 4.2 * citScale);
              ctx.lineTo(bx + bw * 0.56, curveY - bh);
              ctx.closePath();
              ctx.fill();
            }
          }
        }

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

        ctx.strokeStyle = isFirstOuterWall ? "rgba(218, 234, 252, 0.45)" : "rgba(255, 252, 244, 0.85)";
        ctx.lineWidth = 1.05;
        ctx.beginPath();
        ctx.moveTo(cx - tw * 0.485, yTop + 4);
        ctx.quadraticCurveTo(cx, yTop - archLift, cx + tw * 0.485, yTop + 4);
        ctx.stroke();

        const merlonCount = Math.max(10, Math.round(tw / (10 * citScale)));
        for (let m = 0; m <= merlonCount; m++) {
          const u = m / merlonCount;
          const mx = cx - tw * 0.47 + u * (tw * 0.94);
          if (Math.abs(mx - cx) < 14 * citScale) continue;
          const curveY = yTop + 4 - 4 * u * (1 - u) * (archLift + 3.5);
          ctx.fillStyle = isFirstOuterWall ? "#3B4D62" : (u > 0.55 ? "#8EA6C0" : "#F8FBFF");
          ctx.fillRect(mx - 1.6, curveY - 2.3, 3.2, 2.7);
        }

        if (t >= 1) {
          const bH = tierH * 0.72;
          [-1, 1].forEach((side) => {
            const bx = cx + side * (tw * 0.472);
            ctx.fillStyle = side < 0 ? (isFirstOuterWall ? "#4A5C72" : "#FFFDF8") : (isFirstOuterWall ? "#182332" : "#6F87A4");
            ctx.fillRect(bx - 4.5 * citScale, yTop - 4 * citScale, 9.0 * citScale, bH);
            ctx.fillStyle = side < 0 ? "#8AA8C8" : "#455D7A";
            ctx.beginPath();
            ctx.moveTo(bx - 5.2 * citScale, yTop - 4 * citScale);
            ctx.lineTo(bx, yTop - 11.5 * citScale);
            ctx.lineTo(bx + 5.2 * citScale, yTop - 4 * citScale);
            ctx.closePath();
            ctx.fill();
          });
        }

        const winN = Math.max(6, Math.round(tw / (15 * citScale)));
        for (let j = 1; j < winN; j++) {
          const u = j / winN;
          const wx = cx - tw * 0.44 + u * (tw * 0.88);
          if (Math.abs(wx - cx) < 17 * citScale) continue;
          const wy = yTop + 7.5 - 4 * u * (1 - u) * (archLift * 0.55);
          const isLitWin = u > 0.54 && (t + j) % 3 === 0;
          ctx.fillStyle = isLitWin
            ? "rgba(255, 224, 140, 0.90)"
            : (isFirstOuterWall ? "rgba(184, 212, 240, 0.24)" : "rgba(44, 68, 96, 0.38)");
          ctx.fillRect(wx - 1.05, wy, 2.1, 4.2);
        }
      }

      // 4. MŨI ĐÁ TRẮNG KHỔNG LỒ (THE PROW OF MINAS TIRITH) — CO GIÃN ĐỒNG BỘ THEO citScale!
      const prowTopY = topCitadelY - 6 * citScale;
      const prowMidY = fy * 0.66;
      const prowFootY = baseBottom - 23 * citScale;
      const prowHalfW = Math.min(28 * citScale, citadelW * 0.082);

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

      ctx.strokeStyle = "rgba(255, 252, 242, 0.92)";
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(cx, prowTopY);
      ctx.lineTo(cx, prowFootY);
      ctx.stroke();

      // Đại Cổng Minas Tirith co giãn chuẩn citScale
      const gS = citScale;
      ctx.fillStyle = "#1E2B3B";
      ctx.fillRect(cx - 17.5 * gS, baseBottom - 23 * gS, 6.2 * gS, 23 * gS);
      ctx.fillRect(cx + 11.3 * gS, baseBottom - 23 * gS, 6.2 * gS, 23 * gS);
      ctx.beginPath();
      ctx.moveTo(cx - 12.5 * gS, baseBottom);
      ctx.lineTo(cx - 11.5 * gS, baseBottom - 16 * gS);
      ctx.quadraticCurveTo(cx, baseBottom - 26 * gS, cx + 11.5 * gS, baseBottom - 16 * gS);
      ctx.lineTo(cx + 12.5 * gS, baseBottom);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#0B131D";
      ctx.beginPath();
      ctx.moveTo(cx - 8.2 * gS, baseBottom);
      ctx.lineTo(cx - 8.2 * gS, baseBottom - 12.5 * gS);
      ctx.quadraticCurveTo(cx, baseBottom - 21.5 * gS, cx + 8.2 * gS, baseBottom - 12.5 * gS);
      ctx.lineTo(cx + 8.2 * gS, baseBottom);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(220, 236, 252, 0.72)";
      ctx.lineWidth = 1.05;
      ctx.stroke();
      [-10.4 * gS, 10.4 * gS].forEach((dx) => {
        const tg = ctx.createRadialGradient(cx + dx, baseBottom - 9 * gS, 0.4, cx + dx, baseBottom - 9 * gS, 7.2 * gS);
        tg.addColorStop(0, "rgba(255, 238, 174, 0.96)");
        tg.addColorStop(0.48, "rgba(255, 168, 68, 0.42)");
        tg.addColorStop(1, "rgba(255, 168, 68, 0)");
        ctx.fillStyle = tg;
        ctx.beginPath();
        ctx.arc(cx + dx, baseBottom - 9 * gS, 7.2 * gS, 0, Math.PI * 2);
        ctx.fill();
      });

      // 5. THÁP TRẮNG ECTHELION & BẠCH THỤ GONDOR CO GIÃN ĐỒNG BỘ THEO citScale
      const towerBaseY = topCitadelY - 4 * gS;
      const towerTopY = Math.max(14, towerBaseY - 66 * gS);
      const twG = ctx.createLinearGradient(cx - 12 * gS, towerTopY, cx + 12 * gS, towerBaseY);
      twG.addColorStop(0, "#FFFFFF");
      twG.addColorStop(0.45, "#EBF3FC");
      twG.addColorStop(1, "#7F99B6");
      ctx.fillStyle = twG;
      ctx.beginPath();
      ctx.moveTo(cx - 11.5 * gS, towerBaseY);
      ctx.lineTo(cx - 9.0 * gS, towerTopY + 26 * gS);
      ctx.lineTo(cx - 6.8 * gS, towerTopY + 15 * gS);
      ctx.lineTo(cx, towerTopY);
      ctx.lineTo(cx + 6.8 * gS, towerTopY + 15 * gS);
      ctx.lineTo(cx + 9.0 * gS, towerTopY + 26 * gS);
      ctx.lineTo(cx + 11.5 * gS, towerBaseY);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(56, 82, 112, 0.50)";
      ctx.lineWidth = 0.9;
      ctx.stroke();

      [-15 * gS, 15 * gS].forEach((ox) => {
        ctx.fillStyle = ox < 0 ? "#F4F8FD" : "#96AEC8";
        ctx.fillRect(cx + ox - 3.2 * gS, towerBaseY - 22 * gS, 6.4 * gS, 22 * gS);
        ctx.beginPath();
        ctx.moveTo(cx + ox - 3.8 * gS, towerBaseY - 22 * gS);
        ctx.lineTo(cx + ox, towerBaseY - 31 * gS);
        ctx.lineTo(cx + ox + 3.8 * gS, towerBaseY - 22 * gS);
        ctx.closePath();
        ctx.fill();
      });

      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.moveTo(cx, towerTopY);
      ctx.lineTo(cx, Math.max(4, towerTopY - 10 * gS));
      ctx.stroke();

      const treeHalo = ctx.createRadialGradient(cx, towerBaseY + 1, 2, cx, towerBaseY + 1, 40 * gS);
      treeHalo.addColorStop(0, "rgba(255, 255, 255, 0.95)");
      treeHalo.addColorStop(0.42, "rgba(202, 230, 255, 0.45)");
      treeHalo.addColorStop(1, "rgba(202, 230, 255, 0)");
      ctx.fillStyle = treeHalo;
      ctx.beginPath();
      ctx.arc(cx, towerBaseY + 1, 40 * gS, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(cx, towerBaseY + 5 * gS); ctx.lineTo(cx, towerBaseY - 7 * gS);
      ctx.moveTo(cx, towerBaseY - 1 * gS); ctx.quadraticCurveTo(cx - 5.5 * gS, towerBaseY - 3 * gS, cx - 8.5 * gS, towerBaseY - 7.5 * gS);
      ctx.moveTo(cx, towerBaseY - 1 * gS); ctx.quadraticCurveTo(cx + 5.5 * gS, towerBaseY - 3 * gS, cx + 8.5 * gS, towerBaseY - 7.5 * gS);
      ctx.moveTo(cx, towerBaseY - 4 * gS); ctx.quadraticCurveTo(cx - 3.5 * gS, towerBaseY - 7 * gS, cx - 5.5 * gS, towerBaseY - 10.5 * gS);
      ctx.moveTo(cx, towerBaseY - 4 * gS); ctx.quadraticCurveTo(cx + 3.5 * gS, towerBaseY - 7 * gS, cx + 5.5 * gS, towerBaseY - 10.5 * gS);
      ctx.stroke();

      // Tia nắng bình minh volumetric feather 4 chiều rọi chéo từ phương Đông qua Bạch Thành!
      drawLotrFeatheredRays({
        srcX: mtSunX, srcY: mtSunY,
        coreRgb: "255,252,232", midRgb: "255,240,202", edgeRgb: "212,234,252",
        alpha: 0.22, targets: [-0.28, -0.06, 0.16, 0.36], raySpread: 0.25,
      });

      drawSoaringBird(cx - citadelW * 0.36, fy * 0.23, 0.56, -0.14, "#2B4462", 0.72);
      drawSoaringBird(cx - citadelW * 0.25, fy * 0.17, 0.38, -0.06, "#365476", 0.62);
      drawSoaringBird(cx + citadelW * 0.30, fy * 0.21, 0.48, 0.12, "#2B4462", 0.68);
      drawSoaringBird(cx + citadelW * 0.42, fy * 0.27, 0.34, 0.08, "#406084", 0.55);

      // Sương sớm chân thành mềm mại
      drawLotrSoftWisps([[cx, fy * 0.96, Math.min(w * 0.55, 360), fy * 0.08, 0, 1.0]], "244,248,254", 0.42);

      // 6. SÀN CẨM THẠCH SÂN THƯỢNG GONDOR + HUY HIỆU 7 SAO KHẢM BẠC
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

      const medRx = Math.min(w * 0.28, 138);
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

      const pHalo = ctx.createRadialGradient(cx, fy + fh * 0.45, 6, cx, fy + fh * 0.45, Math.min(w * 0.46, 240));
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
    // SCENE B: RIVENDELL (midnight) — THUNG LŨNG IMLADRIS CHUẨN PC (HẺM SUỐI, CẦU ĐÁ,
    // THÁC BRUINEN & 4 ĐIỆN TIÊN KHÓA CHẶT TỌA ĐỘ KHÔNG ĐÂM CHỒNG) + MÂY ÁNH TRĂNG
    // -------------------------------------------------------------------------
    if (isMid) {
      const {
        canyonHalf, rvMoonX, rvMoonY, rvSc, bridgeSpan,
        wfLeftTopX, wfLeftBotX, wfRightTopX, wfRightBotX,
        sanctUL, sanctLL, sanctUR, sanctLR,
      } = M;

      // 1. Bầu trời đêm sâu Imladris + Dải Ngân Hà mềm
      const skyG = ctx.createLinearGradient(0, 0, 0, fy);
      skyG.addColorStop(0, "#020612");
      skyG.addColorStop(0.30, "#07142C");
      skyG.addColorStop(0.64, "#132B54");
      skyG.addColorStop(1, "#275084");
      ctx.fillStyle = skyG;
      ctx.fillRect(0, 0, w, fy);

      ctx.save();
      ctx.translate(cx, fy * 0.25);
      ctx.rotate(-0.18);
      ctx.scale(1.6, 0.38);
      const mwG = ctx.createRadialGradient(0, 0, 6, 0, 0, Math.min(w * 0.42, 320));
      mwG.addColorStop(0, "rgba(174, 222, 255, 0.18)");
      mwG.addColorStop(0.45, "rgba(136, 178, 246, 0.08)");
      mwG.addColorStop(1, "rgba(112, 174, 240, 0)");
      ctx.fillStyle = mwG;
      ctx.beginPath();
      ctx.arc(0, 0, Math.min(w * 0.42, 320), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Bầu trời sao Imladris
      let seed = 0x52495645;
      const starTotal = isWide ? 140 : 105;
      for (let i = 0; i < starTotal; i++) {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        const sx = ((seed % 1000) / 1000) * w;
        seed = (seed * 1664525 + 1013904223) >>> 0;
        const sy = 8 + ((seed % 1000) / 1000) * (fy * 0.54);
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

      // Trăng lưỡi liềm bạc tỏa hào quang 2 tầng + Mây đêm viền bạc ánh trăng
      const mGlow = ctx.createRadialGradient(rvMoonX, rvMoonY, 3, rvMoonX, rvMoonY, 78);
      mGlow.addColorStop(0, "rgba(242, 250, 255, 0.66)");
      mGlow.addColorStop(0.36, "rgba(148, 210, 255, 0.24)");
      mGlow.addColorStop(1, "rgba(148, 210, 255, 0)");
      ctx.fillStyle = mGlow;
      ctx.beginPath();
      ctx.arc(rvMoonX, rvMoonY, 78, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(rvMoonX, rvMoonY);
      ctx.rotate(-0.36);
      ctx.fillStyle = "#F6FBFF";
      ctx.beginPath();
      ctx.arc(0, 0, 13.4, 0.56, Math.PI * 2 - 0.56, false);
      ctx.quadraticCurveTo(-1.8, 0, Math.cos(0.56) * 13.4, Math.sin(0.56) * 13.4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Mây đêm viền bạc ánh trăng & mây sương tầng cao
      drawLotrSoftWisps([
        [cx - w * 0.26, fy * 0.14, Math.min(w * 0.22, 165), 8.5, -0.04, 0.85],
        [cx + w * 0.12, fy * 0.11, Math.min(w * 0.20, 150), 7.5, 0.03, 0.72],
        [cx - w * 0.04, fy * 0.28, Math.min(w * 0.24, 180), 9.5, -0.02, 0.62],
      ], "156,210,255", 0.16);

      const rvCloudL = {
        topCol: "#305486", midCol: "#1B335B", botCol: "#0D1B36",
        shadeCol: "rgba(5,12,28,0.48)", bounceCol: "rgba(134,196,252,0.18)",
        rimCol: "rgba(232,246,255,0.74)", glowRgb: "174,224,255", glowAlpha: 0.24,
        sunDir: 1, alpha: 0.88, variant: 0,
      };
      const rvCloudR = {
        topCol: "#365D94", midCol: "#1E3863", botCol: "#0F1E3A",
        shadeCol: "rgba(5,12,28,0.44)", bounceCol: "rgba(182,226,255,0.22)",
        rimCol: "rgba(246,252,255,0.78)", glowRgb: "204,236,255", glowAlpha: 0.30,
        sunDir: -1, alpha: 0.86, variant: 1,
      };
      const rvCloudSc = Math.min(unit * 1.0, 1.24);
      drawLotrPainterlyCloud(cx - Math.min(w * 0.30, 240), fy * 0.21, 1.02 * rvCloudSc, rvCloudL);
      drawLotrPainterlyCloud(cx + Math.min(w * 0.34, 275), fy * 0.23, 1.00 * rvCloudSc, rvCloudR);
      drawLotrPainterlyCloud(cx - Math.min(w * 0.08, 70), fy * 0.17, 0.76 * rvCloudSc, { ...rvCloudL, variant: 2, alpha: 0.76 });
      if (isWide) {
        drawLotrPainterlyCloud(w * 0.08, fy * 0.14, 0.82 * rvCloudSc, { ...rvCloudL, variant: 1, alpha: 0.70 });
        drawLotrPainterlyCloud(w * 0.92, fy * 0.15, 0.82 * rvCloudSc, { ...rvCloudR, variant: 2, alpha: 0.70 });
      }

      // 2. Dãy núi Hẻm Sương Mù (Misty Mountains) 2 tầng hài hòa giữa hẻm thung lũng
      ctx.fillStyle = "rgba(26, 56, 98, 0.62)";
      ctx.beginPath();
      ctx.moveTo(0, fy);
      [
        [0, 0.44], [0.12, 0.34], [0.24, 0.46], [0.35, 0.36], [0.45, 0.50],
        [0.54, 0.48], [0.64, 0.34], [0.76, 0.44], [0.88, 0.32], [1.0, 0.42],
      ].forEach(([px, py]) => ctx.lineTo(w * px, fy * py));
      ctx.lineTo(w, fy);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "rgba(16, 36, 68, 0.80)";
      ctx.beginPath();
      ctx.moveTo(cx - canyonHalf * 1.35, fy);
      ctx.lineTo(cx - canyonHalf * 0.76, fy * 0.48);
      ctx.lineTo(cx - canyonHalf * 0.28, fy * 0.62);
      ctx.lineTo(cx, fy * 0.68);
      ctx.lineTo(cx + canyonHalf * 0.32, fy * 0.58);
      ctx.lineTo(cx + canyonHalf * 0.78, fy * 0.46);
      ctx.lineTo(cx + canyonHalf * 1.35, fy);
      ctx.closePath();
      ctx.fill();

      // Quầng sương trăng xanh lam ở lòng thung lũng giữa
      const rivGlow = ctx.createRadialGradient(cx, fy * 0.62, 10, cx, fy * 0.62, Math.max(canyonHalf * 1.5, 190));
      rivGlow.addColorStop(0, "rgba(182, 226, 255, 0.32)");
      rivGlow.addColorStop(0.55, "rgba(128, 192, 248, 0.12)");
      rivGlow.addColorStop(1, "rgba(128, 192, 248, 0)");
      ctx.fillStyle = rivGlow;
      ctx.fillRect(0, 0, w, fy);

      // 3. VÁCH ĐÁ HẺM NÚI RIVENDELL 2 BÊN — KHÓA THEO canyonHalf (ĐẸP TRÊN MỌI CHIỀU RỘNG PC!)
      const drawOrganicCliff = (isLeft) => {
        const cliffG = ctx.createLinearGradient(0, fy * 0.18, 0, fy);
        cliffG.addColorStop(0, "#102344");
        cliffG.addColorStop(0.55, "#0B1933");
        cliffG.addColorStop(1, "#061022");
        ctx.fillStyle = cliffG;
        const innerFoot = isLeft ? cx - canyonHalf * 0.82 : cx + canyonHalf * 0.82;
        const innerMid = isLeft ? cx - canyonHalf * 1.02 : cx + canyonHalf * 1.02;
        const innerTop = isLeft ? cx - canyonHalf * 1.24 : cx + canyonHalf * 1.24;
        const outerEdge = isLeft ? 0 : w;
        const outerMid = isLeft ? innerTop * 0.52 : w - (w - innerTop) * 0.52;
        const pts = isLeft
          ? [
              [0, fy * 0.22], [outerMid * 0.55, fy * 0.26], [outerMid, fy * 0.31],
              [innerTop, fy * 0.35], [innerMid, fy * 0.46], [innerMid + canyonHalf * 0.12, fy * 0.64],
              [innerFoot, fy * 0.82], [innerFoot + canyonHalf * 0.08, fy], [0, fy],
            ]
          : [
              [w, fy * 0.20], [w - (w - outerMid) * 0.55, fy * 0.25], [outerMid, fy * 0.30],
              [innerTop, fy * 0.34], [innerMid, fy * 0.45], [innerMid - canyonHalf * 0.12, fy * 0.63],
              [innerFoot, fy * 0.81], [innerFoot - canyonHalf * 0.08, fy], [w, fy],
            ];
        ctx.beginPath();
        pts.forEach(([px, py], i) => {
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.closePath();
        ctx.fill();

        // Gờ đá bắt ánh trăng bạc dọc sườn hẻm
        ctx.strokeStyle = "rgba(176, 220, 255, 0.34)";
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        pts.slice(0, 8).forEach(([px, py], i) => {
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();

        // Lớp vách tiền cảnh đậm hơn tạo chiều sâu
        ctx.fillStyle = "#071226";
        ctx.beginPath();
        if (isLeft) {
          ctx.moveTo(0, fy * 0.54);
          ctx.quadraticCurveTo(innerMid * 0.55, fy * 0.60, innerFoot - canyonHalf * 0.18, fy * 0.78);
          ctx.quadraticCurveTo(innerFoot - canyonHalf * 0.06, fy * 0.88, innerFoot - canyonHalf * 0.02, fy);
          ctx.lineTo(0, fy);
        } else {
          ctx.moveTo(w, fy * 0.52);
          ctx.quadraticCurveTo(w - (w - innerMid) * 0.55, fy * 0.59, innerFoot + canyonHalf * 0.18, fy * 0.77);
          ctx.quadraticCurveTo(innerFoot + canyonHalf * 0.06, fy * 0.88, innerFoot + canyonHalf * 0.02, fy);
          ctx.lineTo(w, fy);
        }
        ctx.closePath();
        ctx.fill();
      };
      drawOrganicCliff(true);
      drawOrganicCliff(false);

      // Thác Bruinen đổ tầng hữu cơ bám đúng sườn trong hẻm suối (KHÔNG chảy xuyên qua điện Tiên!)
      const drawTieredCascade = (tiers) => {
        ctx.save();
        tiers.forEach(({ x0, y0, x1, y1, wTop, wBot }) => {
          const midX = (x0 + x1) * 0.5 + (x1 >= x0 ? 3 : -3);
          const midY = (y0 + y1) * 0.5;
          const wg = ctx.createLinearGradient(x0, y0, x1, y1);
          wg.addColorStop(0, "rgba(186, 228, 255, 0.18)");
          wg.addColorStop(0.25, "rgba(186, 228, 255, 0.44)");
          wg.addColorStop(0.75, "rgba(146, 206, 255, 0.38)");
          wg.addColorStop(1, "rgba(224, 246, 255, 0.58)");
          ctx.fillStyle = wg;
          ctx.beginPath();
          ctx.moveTo(x0 - wTop * 0.5, y0);
          ctx.quadraticCurveTo(midX - wBot * 0.42, midY, x1 - wBot * 0.5, y1);
          ctx.lineTo(x1 + wBot * 0.5, y1);
          ctx.quadraticCurveTo(midX + wBot * 0.42, midY, x0 + wTop * 0.5, y0);
          ctx.closePath();
          ctx.fill();

          ctx.strokeStyle = "rgba(240, 251, 255, 0.54)";
          ctx.lineWidth = 0.9;
          [-0.24, 0.0, 0.24].forEach((f) => {
            ctx.beginPath();
            ctx.moveTo(x0 + wTop * f, y0 + 2);
            ctx.quadraticCurveTo(midX + wBot * f * 0.9, midY, x1 + wBot * f, y1 - 2);
            ctx.stroke();
          });

          const splashR = Math.max(13, wBot * 1.48);
          ctx.save();
          ctx.translate(x1, y1);
          ctx.scale(1.38, 0.52);
          const spG = ctx.createRadialGradient(0, 0, 1, 0, 0, splashR);
          spG.addColorStop(0, "rgba(232, 248, 255, 0.60)");
          spG.addColorStop(0.55, "rgba(168, 218, 255, 0.22)");
          spG.addColorStop(1, "rgba(168, 218, 255, 0)");
          ctx.fillStyle = spG;
          ctx.beginPath();
          ctx.arc(0, 0, splashR, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        });
        ctx.restore();
      };

      const wfMidLX = (wfLeftTopX + wfLeftBotX) * 0.5;
      const wfMidRX = (wfRightTopX + wfRightBotX) * 0.5;
      drawTieredCascade([
        { x0: wfLeftTopX, y0: fy * 0.47, x1: wfMidLX, y1: fy * 0.67, wTop: 4.8, wBot: 10.0 },
        { x0: wfMidLX + 4, y0: fy * 0.68, x1: wfLeftBotX, y1: fy - 1, wTop: 8.0, wBot: 17.5 },
      ]);
      drawTieredCascade([
        { x0: wfRightTopX, y0: fy * 0.46, x1: wfMidRX, y1: fy * 0.66, wTop: 5.0, wBot: 10.5 },
        { x0: wfMidRX - 4, y0: fy * 0.67, x1: wfRightBotX, y1: fy - 1, wTop: 8.2, wBot: 18.0 },
      ]);

      // Tán cây thu vàng đồng Mallorn (scale chuẩn elip, 0 cắt cạnh) & rừng thông đỉnh vách
      const drawAutumnGrove = (gx, gy, rad, warmA = 0.46) => {
        ctx.save();
        ctx.translate(gx, gy);
        ctx.scale(1.35, 0.78);
        const fg = ctx.createRadialGradient(0, -rad * 0.15, 2, 0, 0, rad);
        fg.addColorStop(0, `rgba(236, 170, 76, ${warmA})`);
        fg.addColorStop(0.55, `rgba(150, 84, 36, ${(warmA * 0.58).toFixed(2)})`);
        fg.addColorStop(1, "rgba(18, 28, 52, 0)");
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(0, 0, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };
      drawAutumnGrove(sanctUL[0] - 26 * rvSc, sanctUL[1] + 22 * rvSc, 28 * rvSc, 0.46);
      drawAutumnGrove(sanctLL[0] - 18 * rvSc, sanctLL[1] + 18 * rvSc, 26 * rvSc, 0.42);
      drawAutumnGrove(sanctUR[0] + 26 * rvSc, sanctUR[1] + 22 * rvSc, 28 * rvSc, 0.46);
      drawAutumnGrove(sanctLR[0] + 18 * rvSc, sanctLR[1] + 18 * rvSc, 26 * rvSc, 0.42);
      if (isWide) {
        drawAutumnGrove(w * 0.08, fy * 0.58, 34 * rvSc, 0.44);
        drawAutumnGrove(w * 0.92, fy * 0.57, 34 * rvSc, 0.44);
      }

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
        [w * 0.04, fy * 0.24, 1.05], [sanctUL[0] * 0.65, fy * 0.29, 0.88], [cx - canyonHalf * 1.22, fy * 0.36, 0.80],
        [cx + canyonHalf * 1.22, fy * 0.35, 0.80], [w - sanctUL[0] * 0.65, fy * 0.28, 0.88], [w * 0.96, fy * 0.22, 1.05],
      ].forEach(([px, py, sc]) => drawNightPine(px, py, sc));

      // 4. CỤM ĐIỆN VÒM TIÊN TỘC (LAST HOMELY HOUSE) ĐẶT GỌN TRÊN THỀM VÁCH ĐÁ NGOÀI THÁC NƯỚC
      const drawElvenSanctuary = (px, py, sc, tall = false) => {
        ctx.save();
        ctx.translate(px, py);
        ctx.scale(sc, sc);

        const ambG = ctx.createRadialGradient(0, 10, 4, 0, 10, 50);
        ambG.addColorStop(0, "rgba(255, 208, 118, 0.46)");
        ambG.addColorStop(0.55, "rgba(255, 174, 72, 0.14)");
        ambG.addColorStop(1, "rgba(255, 174, 72, 0)");
        ctx.fillStyle = ambG;
        ctx.beginPath();
        ctx.arc(0, 10, 50, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#0E2040";
        ctx.fillRect(-38, 8, 76, 18);
        ctx.strokeStyle = "rgba(180, 220, 255, 0.42)";
        ctx.lineWidth = 0.85;
        ctx.strokeRect(-38, 8, 76, 18);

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

        [-28, 28].forEach((sx) => {
          ctx.fillStyle = "#16305A";
          ctx.beginPath();
          ctx.moveTo(sx - 11, 8);
          ctx.quadraticCurveTo(sx, -10, sx + 11, 8);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        });

        ctx.beginPath();
        ctx.moveTo(0, spireH);
        ctx.lineTo(0, spireH - 8);
        ctx.stroke();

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

      drawElvenSanctuary(sanctUL[0], sanctUL[1], 0.80 * rvSc, true);
      drawElvenSanctuary(sanctLL[0], sanctLL[1], 0.96 * rvSc, false);
      drawElvenSanctuary(sanctUR[0], sanctUR[1], 0.82 * rvSc, true);
      drawElvenSanctuary(sanctLR[0], sanctLR[1], 0.94 * rvSc, false);
      // Trên màn PC rộng: thêm 2 chòi vọng gác Tiên tộc rìa thung lũng cho đầy đặn, cân đối
      if (w >= 620) {
        drawElvenSanctuary(w * 0.09, fy * 0.55, 0.72 * rvSc, true);
        drawElvenSanctuary(w * 0.91, fy * 0.54, 0.72 * rvSc, true);
      }

      // 5. CÂY CẦU ĐÁ VÒM TIÊN TỘC KHỚP CHẶT 2 BỜ HẺM SUỐI (bridgeSpan = canyonHalf * 0.94)
      const bridgeTop = fy - Math.min(46, fy * 0.13);
      ctx.fillStyle = "#102344";
      ctx.strokeStyle = "rgba(192, 228, 255, 0.70)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cx - bridgeSpan, fy);
      ctx.quadraticCurveTo(cx, bridgeTop + 6, cx + bridgeSpan, fy);
      ctx.lineTo(cx + bridgeSpan, fy - 11);
      ctx.quadraticCurveTo(cx, bridgeTop - 8, cx - bridgeSpan, fy - 11);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      [-0.68, -0.26, 0.26, 0.68].forEach((f) => {
        const lx = cx + bridgeSpan * f;
        const tCurve = (f + 1) * 0.5;
        const archY = (1 - tCurve) * (1 - tCurve) * (fy - 11) + 2 * (1 - tCurve) * tCurve * (bridgeTop - 8) + tCurve * tCurve * (fy - 11);
        const ly = archY - 5;
        ctx.strokeStyle = "rgba(186, 224, 255, 0.58)";
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(lx, archY);
        ctx.lineTo(lx, ly);
        ctx.stroke();
        const lg = ctx.createRadialGradient(lx, ly, 0.8, lx, ly, 12.5);
        lg.addColorStop(0, "rgba(255, 242, 180, 0.96)");
        lg.addColorStop(0.48, "rgba(255, 192, 88, 0.42)");
        lg.addColorStop(1, "rgba(255, 192, 88, 0)");
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(lx, ly, 12.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#FFF6D2";
        ctx.beginPath();
        ctx.arc(lx, ly, 1.7, 0, Math.PI * 2);
        ctx.fill();
      });

      // Tia ánh trăng volumetric feather 4 chiều rọi từ Trăng xuống lòng thung lũng Bruinen
      drawLotrFeatheredRays({
        srcX: rvMoonX, srcY: rvMoonY,
        coreRgb: "234,248,255", midRgb: "162,214,255", edgeRgb: "114,174,242",
        alpha: 0.17, targets: [-0.22, -0.02, 0.16], raySpread: 0.24,
      });

      drawSoaringBird(cx - canyonHalf * 0.36, fy * 0.29, 0.42, -0.10, "#9CC8F4", 0.56);
      drawSoaringBird(cx + canyonHalf * 0.22, fy * 0.25, 0.32, 0.08, "#B4D8FA", 0.48);

      // 6. SÀN HỒ TRĂNG BRUINEN PHẢN CHIẾU ÁNH TRĂNG & ĐÈN TIÊN ĐÚNG TỌA ĐỘ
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

      const refG = ctx.createRadialGradient(cx, fy + fh * 0.42, 6, cx, fy + fh * 0.42, Math.max(canyonHalf * 1.4, 180));
      refG.addColorStop(0, "rgba(226, 246, 255, 0.56)");
      refG.addColorStop(0.48, "rgba(134, 198, 255, 0.22)");
      refG.addColorStop(1, "rgba(134, 198, 255, 0)");
      ctx.fillStyle = refG;
      ctx.fillRect(0, fy, w, fh);

      [sanctUL[0], sanctLL[0], sanctLR[0], sanctUR[0]].forEach((rx) => {
        const wg = ctx.createRadialGradient(rx, fy + fh * 0.36, 2, rx, fy + fh * 0.48, 52);
        wg.addColorStop(0, "rgba(255, 214, 126, 0.38)");
        wg.addColorStop(0.55, "rgba(255, 184, 82, 0.14)");
        wg.addColorStop(1, "rgba(255, 184, 82, 0)");
        ctx.fillStyle = wg;
        ctx.fillRect(rx - 54, fy, 108, fh);
      });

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
    // SCENE C: MORDOR (dark) — MÂY TRO BÃO LỬA ĐA MÚI (0 CẮT ELIP CỨNG!) ·
    // MOUNT DOOM, CỔNG ĐEN MORANNON & BARAD-DÛR CÂN ĐỐI CHUẨN PC + DUNG NHAM NỐI MẠCH
    // -------------------------------------------------------------------------
    if (isDark) {
      const { mdX, mdPeakY, mdW, bdX, bdTop, bdScale, eyeY, mgX, mgScale, eyeTargetX } = M;

      // 1. Bầu trời bão tro & ánh dung nham rực lửa 5 mốc
      const skyG = ctx.createLinearGradient(0, 0, 0, fy);
      skyG.addColorStop(0, "#050203");
      skyG.addColorStop(0.24, "#1C0706");
      skyG.addColorStop(0.54, "#54160A");
      skyG.addColorStop(0.80, "#9E2E0E");
      skyG.addColorStop(1, "#DA5016");
      ctx.fillStyle = skyG;
      ctx.fillRect(0, 0, w, fy);

      // Mây bão tro cuồn cuộn đa múi (đỉnh tro đen obsidian, bụng hắt ánh lửa dung nham đỏ cam từ dưới lên!)
      drawLotrSoftWisps([
        [cx - w * 0.20, fy * 0.14, Math.min(w * 0.30, 240), 26, -0.04, 0.90],
        [cx + w * 0.18, fy * 0.12, Math.min(w * 0.30, 240), 24, 0.03, 0.85],
        [cx, fy * 0.25, Math.min(w * 0.36, 280), 22, -0.02, 0.68],
      ], "214,68,18", 0.22);

      const mdCloudA = {
        topCol: "#140606", midCol: "#260B08", botCol: "#56180B",
        shadeCol: "rgba(10,3,3,0.52)", bounceCol: "rgba(255,112,30,0.44)",
        rimCol: "rgba(255,156,56,0.68)", glowRgb: "242,84,22", glowAlpha: 0.32,
        sunDir: 1, litFromBottom: true, alpha: 0.90, variant: 0,
      };
      const mdCloudB = {
        ...mdCloudA, sunDir: -1, variant: 1, alpha: 0.86,
      };
      const mdCloudSc = Math.min(unit * 1.15, 1.38);
      drawLotrPainterlyCloud(cx - Math.min(w * 0.32, 260), fy * 0.15, 1.16 * mdCloudSc, mdCloudA);
      drawLotrPainterlyCloud(cx - Math.min(w * 0.05, 45), fy * 0.11, 1.24 * mdCloudSc, { ...mdCloudB, variant: 0, alpha: 0.92 });
      drawLotrPainterlyCloud(cx + Math.min(w * 0.28, 240), fy * 0.14, 1.12 * mdCloudSc, mdCloudB);
      drawLotrPainterlyCloud(cx + Math.min(w * 0.06, 55), fy * 0.24, 0.88 * mdCloudSc, { ...mdCloudA, variant: 2, alpha: 0.72 });
      if (isWide) {
        drawLotrPainterlyCloud(w * 0.07, fy * 0.22, 0.92 * mdCloudSc, { ...mdCloudA, variant: 2, alpha: 0.78 });
        drawLotrPainterlyCloud(w * 0.93, fy * 0.21, 0.92 * mdCloudSc, { ...mdCloudB, variant: 2, alpha: 0.78 });
      }

      // 2. Dãy núi răng cưa Ephel Dúath 2 lớp nối kín toàn màn hình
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

      // Pháo đài Cổng Đen Morannon co giãn chuẩn mgScale giữa Mount Doom & Barad-dûr
      const mgBaseY = fy * 0.84;
      const mgHalf = 40 * mgScale;
      ctx.fillStyle = "#120605";
      ctx.strokeStyle = "rgba(255, 118, 38, 0.42)";
      ctx.lineWidth = 0.95;
      [mgX - mgHalf, mgX + mgHalf].forEach((tx) => {
        ctx.beginPath();
        ctx.moveTo(tx - 11 * mgScale, fy);
        ctx.lineTo(tx - 7 * mgScale, mgBaseY - 26 * mgScale);
        ctx.lineTo(tx - 10 * mgScale, mgBaseY - 35 * mgScale);
        ctx.lineTo(tx - 2 * mgScale, mgBaseY - 24 * mgScale);
        ctx.lineTo(tx + 2 * mgScale, mgBaseY - 24 * mgScale);
        ctx.lineTo(tx + 10 * mgScale, mgBaseY - 35 * mgScale);
        ctx.lineTo(tx + 7 * mgScale, mgBaseY - 26 * mgScale);
        ctx.lineTo(tx + 11 * mgScale, fy);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      });
      ctx.beginPath();
      ctx.moveTo(mgX - mgHalf + 2, fy);
      ctx.lineTo(mgX - mgHalf + 2, mgBaseY - 12 * mgScale);
      ctx.lineTo(mgX + mgHalf - 2, mgBaseY - 12 * mgScale);
      ctx.lineTo(mgX + mgHalf - 2, fy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      const gateG = ctx.createRadialGradient(mgX, fy - 4, 2, mgX, fy - 4, 34 * mgScale);
      gateG.addColorStop(0, "rgba(255, 224, 112, 0.94)");
      gateG.addColorStop(0.45, "rgba(255, 102, 24, 0.56)");
      gateG.addColorStop(1, "rgba(255, 86, 18, 0)");
      ctx.fillStyle = gateG;
      ctx.beginPath();
      ctx.arc(mgX, fy - 4, 34 * mgScale, 0, Math.PI * 2);
      ctx.fill();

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
        ctx.strokeStyle = "rgba(255, 76, 16, 0.34)";
        ctx.lineWidth = outerW * 2.5;
        ctx.stroke();
        ctx.strokeStyle = "rgba(242, 88, 18, 0.86)";
        ctx.lineWidth = outerW;
        ctx.stroke();
        ctx.strokeStyle = "rgba(255, 232, 138, 0.96)";
        ctx.lineWidth = Math.max(1.0, outerW * 0.36);
        ctx.stroke();
        ctx.restore();
      };

      // Sông dung nham uốn lượn nối thẳng từ chân Mount Doom qua Cổng Đen tới Barad-dûr
      drawOrganicLavaRiver([
        [mdX + mdW * 0.34, fy * 0.87], [mgX - mgHalf * 0.6, fy * 0.91], [mgX, fy * 0.95],
        [mgX + mgHalf * 0.8, fy * 0.91], [bdX - 24 * bdScale, fy * 0.96], [bdX - 10 * bdScale, fy],
      ], 4.0);

      // 3. NÚI DIỆT VONG (MOUNT DOOM / ORODRUIN) — KHÓI PHUN HỮU CƠ + MẠCH DUNG NHAM CO GIÃN CHUẨN
      const mdH = fy - mdPeakY;
      [
        [mdX + 8, mdPeakY - 16, 38, 0.68],
        [mdX + 28, mdPeakY - 40, 54, 0.64],
        [mdX + 64, mdPeakY - 62, 72, 0.56],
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

      ctx.strokeStyle = "rgba(255, 232, 162, 0.78)";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(mdX + 6, mdPeakY - 6);
      ctx.lineTo(mdX + 14, mdPeakY - 21);
      ctx.lineTo(mdX + 9, mdPeakY - 31);
      ctx.lineTo(mdX + 20, mdPeakY - 48);
      ctx.moveTo(mdX + 14, mdPeakY - 21);
      ctx.lineTo(mdX + 24, mdPeakY - 28);
      ctx.stroke();

      const mdG = ctx.createLinearGradient(mdX, mdPeakY, mdX, fy);
      mdG.addColorStop(0, "#46180E");
      mdG.addColorStop(0.38, "#220C09");
      mdG.addColorStop(0.78, "#110606");
      mdG.addColorStop(1, "#080303");
      ctx.fillStyle = mdG;
      ctx.beginPath();
      ctx.moveTo(mdX - mdW, fy);
      ctx.lineTo(mdX - mdW * 0.72, mdPeakY + mdH * 0.64);
      ctx.lineTo(mdX - mdW * 0.50, mdPeakY + mdH * 0.47);
      ctx.lineTo(mdX - mdW * 0.30, mdPeakY + mdH * 0.25);
      ctx.lineTo(mdX - 20, mdPeakY + 4);
      ctx.lineTo(mdX - 10, mdPeakY - 2);
      ctx.lineTo(mdX - 2, mdPeakY + 3);
      ctx.lineTo(mdX + 9, mdPeakY - 1);
      ctx.lineTo(mdX + 20, mdPeakY + 6);
      ctx.lineTo(mdX + mdW * 0.34, mdPeakY + mdH * 0.29);
      ctx.lineTo(mdX + mdW * 0.56, mdPeakY + mdH * 0.53);
      ctx.lineTo(mdX + mdW * 0.80, mdPeakY + mdH * 0.75);
      ctx.lineTo(mdX + mdW, fy);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "rgba(96, 28, 14, 0.44)";
      ctx.beginPath();
      ctx.moveTo(mdX - 10, mdPeakY - 2);
      ctx.lineTo(mdX - 28, mdPeakY + mdH * 0.38);
      ctx.lineTo(mdX - 4, mdPeakY + mdH * 0.63);
      ctx.lineTo(mdX + 6, mdPeakY + mdH * 0.32);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = "rgba(255, 134, 42, 0.54)";
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.moveTo(mdX - mdW * 0.30, mdPeakY + mdH * 0.25);
      ctx.lineTo(mdX - 20, mdPeakY + 4);
      ctx.lineTo(mdX - 10, mdPeakY - 2);
      ctx.moveTo(mdX + 9, mdPeakY - 1);
      ctx.lineTo(mdX + 20, mdPeakY + 6);
      ctx.lineTo(mdX + mdW * 0.34, mdPeakY + mdH * 0.29);
      ctx.stroke();

      const craterG = ctx.createRadialGradient(mdX, mdPeakY + 2, 2, mdX, mdPeakY + 2, 58);
      craterG.addColorStop(0, "rgba(255, 252, 214, 0.98)");
      craterG.addColorStop(0.24, "rgba(255, 148, 40, 0.90)");
      craterG.addColorStop(0.56, "rgba(222, 56, 14, 0.38)");
      craterG.addColorStop(1, "rgba(222, 56, 14, 0)");
      ctx.fillStyle = craterG;
      ctx.beginPath();
      ctx.arc(mdX, mdPeakY + 2, 58, 0, Math.PI * 2);
      ctx.fill();

      // Mạch dung nham Mount Doom co giãn chuẩn tỷ lệ chiều cao mdH & đổ thẳng xuống sàn obsidian!
      const lavaOutL = mdX - mdW * 0.24;
      const lavaOutM = mdX + mdW * 0.06;
      const lavaOutR = mdX + mdW * 0.38;
      drawOrganicLavaRiver([
        [mdX - 4, mdPeakY + 4], [mdX - mdW * 0.08, mdPeakY + mdH * 0.16], [mdX - mdW * 0.05, mdPeakY + mdH * 0.36],
        [mdX - mdW * 0.16, mdPeakY + mdH * 0.58], [mdX - mdW * 0.12, mdPeakY + mdH * 0.80], [lavaOutL, fy],
      ], 3.0);
      drawOrganicLavaRiver([
        [mdX + 5, mdPeakY + 4], [mdX + mdW * 0.09, mdPeakY + mdH * 0.18], [mdX + mdW * 0.06, mdPeakY + mdH * 0.40],
        [mdX + mdW * 0.18, mdPeakY + mdH * 0.62], [mdX + mdW * 0.28, mdPeakY + mdH * 0.82], [lavaOutR, fy],
      ], 2.8);
      drawOrganicLavaRiver([
        [mdX - mdW * 0.05, mdPeakY + mdH * 0.36], [mdX + 4, mdPeakY + mdH * 0.55], [mdX - 4, mdPeakY + mdH * 0.80], [lavaOutM, fy],
      ], 1.8);

      // 4. THÁP HẮC ÁM BARAD-DÛR + MỎM ĐÁ ĐÔNG BÁM CẦU ĐÁ BAY (KHÔNG VƯƠN LƠ LỬNG QUA TRỜI TRỐNG TRÊN PC!)
      const spurX = Math.min(w, bdX + 78 * bdScale);
      ctx.fillStyle = "#0F0706";
      ctx.strokeStyle = "rgba(255, 126, 42, 0.40)";
      ctx.lineWidth = 0.95;
      // Mỏm núi đá đỡ đầu cầu phía Đông Barad-dûr
      ctx.beginPath();
      ctx.moveTo(spurX - 18 * bdScale, fy);
      ctx.lineTo(spurX - 8 * bdScale, fy * 0.58);
      ctx.lineTo(spurX + 12 * bdScale, fy * 0.52);
      ctx.lineTo(w, fy * 0.62);
      ctx.lineTo(w, fy);
      ctx.closePath();
      ctx.fill();
      // Cầu đá bay nối khít vào mỏm đá Đông
      ctx.beginPath();
      ctx.moveTo(bdX + 22 * bdScale, fy * 0.68);
      ctx.quadraticCurveTo(bdX + 48 * bdScale, fy * 0.61, spurX - 4 * bdScale, fy * 0.65);
      ctx.lineTo(spurX - 4 * bdScale, fy * 0.73);
      ctx.quadraticCurveTo(bdX + 48 * bdScale, fy * 0.69, bdX + 26 * bdScale, fy * 0.76);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Tia quét mờ tĩnh feather mềm từ Con Mắt Sauron khớp hướng với lớp live 60fps
      drawLotrFeatheredRays({
        srcX: bdX, srcY: eyeY + 2,
        coreRgb: "255,216,108", midRgb: "255,134,36", edgeRgb: "212,48,14",
        alpha: 0.22, targets: [(eyeTargetX - cx) / Math.min(w, fy * 2.15)], raySpread: 0.20,
      });

      // Thân pháo đài Barad-dûr
      ctx.fillStyle = "#0C0605";
      ctx.strokeStyle = "rgba(255, 126, 42, 0.42)";
      ctx.lineWidth = 0.95;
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
      ctx.lineTo(bdX - 9 * bdScale, bdTop + 13);
      ctx.lineTo(bdX + 9 * bdScale, bdTop + 13);
      ctx.lineTo(bdX + 20 * bdScale, bdTop - 12);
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

      ctx.strokeStyle = "rgba(255, 174, 72, 0.82)";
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

      ctx.fillStyle = "rgba(255, 138, 38, 0.84)";
      [
        [-8, 0.40], [7, 0.42], [-14, 0.50], [0, 0.48], [13, 0.52],
        [-20, 0.65], [-6, 0.63], [8, 0.66], [21, 0.64],
        [-28, 0.80], [-12, 0.78], [4, 0.81], [19, 0.79], [31, 0.82],
      ].forEach(([dx, yf]) => {
        ctx.fillRect(bdX + dx * bdScale - 1.0, fy * yf, 2.0, 4.2);
      });

      const eHalo = ctx.createRadialGradient(bdX, eyeY, 2, bdX, eyeY, 50);
      eHalo.addColorStop(0, "rgba(255, 248, 178, 0.98)");
      eHalo.addColorStop(0.28, "rgba(255, 126, 28, 0.80)");
      eHalo.addColorStop(0.64, "rgba(216, 44, 12, 0.28)");
      eHalo.addColorStop(1, "rgba(216, 44, 12, 0)");
      ctx.fillStyle = eHalo;
      ctx.beginPath();
      ctx.ellipse(bdX, eyeY, 50, 32, 0, 0, Math.PI * 2);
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
      drawFellbeast(cx + (bdX - cx) * 0.08, fy * 0.27, 0.66, -0.18, "#0B0505", "rgba(255, 138, 46, 0.64)");
      drawFellbeast(cx - (cx - mdX) * 0.28, fy * 0.19, 0.38, 0.14, "#140807", "rgba(255, 114, 36, 0.48)");
      drawFellbeast(bdX - (bdX - cx) * 0.46, fy * 0.37, 0.46, -0.08, "#0F0606", "rgba(255, 128, 38, 0.54)");

      // Vách đá obsidian 2 rìa tiền cảnh
      const cragW = Math.min(w * 0.14, 96);
      ctx.fillStyle = "#070303";
      ctx.beginPath();
      ctx.moveTo(0, fy * 0.46);
      ctx.lineTo(cragW * 0.40, fy * 0.60);
      ctx.lineTo(cragW * 0.74, fy * 0.76);
      ctx.lineTo(cragW, fy);
      ctx.lineTo(0, fy);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 122, 36, 0.44)";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(0, fy * 0.46); ctx.lineTo(cragW * 0.40, fy * 0.60); ctx.lineTo(cragW * 0.74, fy * 0.76); ctx.lineTo(cragW, fy);
      ctx.stroke();

      ctx.fillStyle = "#070303";
      ctx.beginPath();
      ctx.moveTo(w, fy * 0.50);
      ctx.lineTo(w - cragW * 0.40, fy * 0.64);
      ctx.lineTo(w - cragW * 0.74, fy * 0.78);
      ctx.lineTo(w - cragW, fy);
      ctx.lineTo(w, fy);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 122, 36, 0.44)";
      ctx.beginPath();
      ctx.moveTo(w, fy * 0.50); ctx.lineTo(w - cragW * 0.40, fy * 0.64); ctx.lineTo(w - cragW * 0.74, fy * 0.78); ctx.lineTo(w - cragW, fy);
      ctx.stroke();

      // 5. SÀN ĐÁ OBSIDIAN NỨT MẠCH DUNG NHAM NỐI THẲNG VỚI CỬA XẢ MOUNT DOOM & CỔNG ĐEN!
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

      const lavaG = ctx.createRadialGradient(cx, fy + fh * 0.48, 8, cx, fy + fh * 0.48, Math.min(w * 0.50, 270));
      lavaG.addColorStop(0, "rgba(255, 206, 92, 0.68)");
      lavaG.addColorStop(0.44, "rgba(236, 78, 18, 0.34)");
      lavaG.addColorStop(1, "rgba(236, 78, 18, 0)");
      ctx.fillStyle = lavaG;
      ctx.fillRect(0, fy, w, fh);

      const floorSpread = Math.min(w * 0.30, 190);
      drawOrganicLavaRiver([[cx - floorSpread, h], [cx - floorSpread * 0.48, fy + fh * 0.64], [cx - floorSpread * 0.22, fy + fh * 0.34], [mgX, fy + 1]], 3.6);
      drawOrganicLavaRiver([[cx + floorSpread * 1.04, h], [cx + floorSpread * 0.52, fy + fh * 0.60], [cx + floorSpread * 0.25, fy + fh * 0.36], [mgX, fy + 1]], 3.4);
      drawOrganicLavaRiver([[cx - floorSpread * 0.48, fy + fh * 0.64], [cx - 14, fy + fh * 0.74], [cx + 22, h]], 2.2);
      drawOrganicLavaRiver([[lavaOutL, fy], [lavaOutL - 12, fy + fh * 0.54], [lavaOutL - 28, h]], 2.5);
      drawOrganicLavaRiver([[lavaOutR, fy], [lavaOutR + 14, fy + fh * 0.55], [lavaOutR + 30, h]], 2.3);
      drawOrganicLavaRiver([[bdX - 10 * bdScale, fy], [bdX + 6 * bdScale, fy + fh * 0.55], [bdX + 26 * bdScale, h]], 2.2);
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
    // SCENE D: SÔNG ANDUIN (light) — ARGONATH ĐỐI XỨNG CHUẨN PC + MÂY NẮNG VÀNG +
    // TIA SÁNG FEATHER 4 CHIỀU + VÁCH NÚI EMYN MUIL PHỦ KÍN MỌI MÀN HÌNH RỘNG!
    // -------------------------------------------------------------------------
    const { statScale, gorgeHalf, leftX, rightX, riverHalfW } = M;
    const pal = {
      sky0: "#5A888B", sky1: "#7DA39D", sky2: "#B2BBA2", sky3: "#D9CDA4", sky4: "#FFE2BA",
      farMt: "rgba(90, 136, 139, 0.44)", midMt: "rgba(62, 92, 94, 0.62)", deepMt: "rgba(44, 67, 70, 0.74)",
      vInk: "#2C4346", vShadow: "#3E5C5E", vDark: "#4B6E6E", vMid: "#7D9B93", vHi: "#D9CDA4", vSpec: "#FFF3DA",
      rimTop: "#FFF3DA", rimBot: "#FFE2BA", mistCore: "#D9CDA4", mistEdge: "#7DA39D",
      fl0: "#2C4346", fl1: "#3E5C5E", fl2: "#223538",
      rvEdge: "rgba(178, 187, 162, 0.44)", rvCore: "rgba(255, 226, 186, 0.88)",
      glintHi: "#FFF6E5", glintWarm: "#FFE2BA", causticA: "#FFE2BA", causticB: "#B2D8CE",
    };

    // 1. Bầu trời nắng ấm mù sương 5 mốc gradient (#5A888B -> #FFE2BA)
    const skyG = ctx.createLinearGradient(0, 0, 0, fy);
    skyG.addColorStop(0, pal.sky0);
    skyG.addColorStop(0.26, pal.sky1);
    skyG.addColorStop(0.56, pal.sky2);
    skyG.addColorStop(0.84, pal.sky3);
    skyG.addColorStop(1, pal.sky4);
    ctx.fillStyle = skyG;
    ctx.fillRect(0, 0, w, fy);

    // Quầng sáng ấm tại khe hẻm núi phía chân trời (#FFE2BA)
    const cleftGlow = ctx.createRadialGradient(cx, fy * 0.86, 6, cx, fy * 0.80, Math.max(gorgeHalf * 2.1, fy * 0.86));
    cleftGlow.addColorStop(0, "rgba(255, 245, 222, 0.68)");
    cleftGlow.addColorStop(0.42, "rgba(255, 226, 186, 0.30)");
    cleftGlow.addColorStop(0.78, "rgba(217, 205, 164, 0.09)");
    cleftGlow.addColorStop(1, "rgba(217, 205, 164, 0)");
    ctx.fillStyle = cleftGlow;
    ctx.fillRect(0, 0, w, fy);

    // Mây hẻm núi Anduin đa múi bắt nắng vàng + dải mây cirrus tầng cao
    drawLotrSoftWisps([
      [cx - w * 0.14, fy * 0.15, Math.min(w * 0.24, 180), 8.5, -0.03, 0.85],
      [cx + w * 0.18, fy * 0.13, Math.min(w * 0.22, 165), 8.0, 0.03, 0.80],
      [cx + w * 0.02, fy * 0.34, Math.min(w * 0.28, 210), 10.0, -0.02, 0.68],
    ], "255,246,222", 0.32);

    const argCloudL = {
      topCol: "#FFFDF6", midCol: "#F5EAD2", botCol: "#A8BEB2",
      shadeCol: "rgba(90,126,122,0.28)", bounceCol: "rgba(255,232,190,0.34)",
      rimCol: "rgba(255,250,232,0.94)", glowRgb: "255,234,192", glowAlpha: 0.34,
      sunDir: 1, alpha: 0.88, variant: 0,
    };
    const argCloudR = {
      ...argCloudL, sunDir: -1, variant: 1, alpha: 0.86,
    };
    const argCloudSc = Math.min(unit * 0.96, 1.24);
    drawLotrPainterlyCloud(cx - gorgeHalf * 0.72, fy * 0.22, 1.00 * argCloudSc, argCloudL);
    drawLotrPainterlyCloud(cx + gorgeHalf * 0.76, fy * 0.20, 0.98 * argCloudSc, argCloudR);
    drawLotrPainterlyCloud(cx + gorgeHalf * 0.08, fy * 0.13, 0.74 * argCloudSc, { ...argCloudL, variant: 2, alpha: 0.78 });
    if (isWide) {
      drawLotrPainterlyCloud(w * 0.08, fy * 0.16, 0.86 * argCloudSc, { ...argCloudL, variant: 1, alpha: 0.72 });
      drawLotrPainterlyCloud(w * 0.92, fy * 0.17, 0.86 * argCloudSc, { ...argCloudR, variant: 2, alpha: 0.72 });
    }

    // Dãy núi Emyn Muil 3 lớp chiều sâu khóa theo gorgeHalf (không bị giãn mỏng trên PC!)
    ctx.fillStyle = pal.farMt;
    ctx.beginPath();
    ctx.moveTo(cx - gorgeHalf * 1.65, fy);
    ctx.lineTo(cx - gorgeHalf * 0.96, fy * 0.48);
    ctx.lineTo(cx - gorgeHalf * 0.36, fy * 0.64);
    ctx.lineTo(cx + gorgeHalf * 0.26, fy * 0.58);
    ctx.lineTo(cx + gorgeHalf * 0.94, fy * 0.46);
    ctx.lineTo(cx + gorgeHalf * 1.65, fy);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = pal.midMt;
    ctx.beginPath();
    ctx.moveTo(cx - gorgeHalf * 1.35, fy);
    ctx.lineTo(cx - gorgeHalf * 0.66, fy * 0.62);
    ctx.lineTo(cx, fy * 0.79);
    ctx.lineTo(cx + gorgeHalf * 0.68, fy * 0.60);
    ctx.lineTo(cx + gorgeHalf * 1.38, fy);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = pal.deepMt;
    ctx.beginPath();
    ctx.moveTo(cx - gorgeHalf * 1.10, fy);
    ctx.lineTo(cx - gorgeHalf * 0.48, fy * 0.75);
    ctx.lineTo(cx, fy * 0.88);
    ctx.lineTo(cx + gorgeHalf * 0.50, fy * 0.73);
    ctx.lineTo(cx + gorgeHalf * 1.12, fy);
    ctx.closePath();
    ctx.fill();

    const mtRimG = ctx.createLinearGradient(0, fy * 0.46, 0, fy * 0.88);
    mtRimG.addColorStop(0, "rgba(255, 243, 218, 0.52)");
    mtRimG.addColorStop(1, "rgba(255, 226, 186, 0.72)");
    ctx.strokeStyle = mtRimG;
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(cx - gorgeHalf * 0.96, fy * 0.48); ctx.lineTo(cx - gorgeHalf * 0.36, fy * 0.64);
    ctx.moveTo(cx + gorgeHalf * 0.94, fy * 0.46); ctx.lineTo(cx + gorgeHalf * 0.26, fy * 0.58);
    ctx.moveTo(cx - gorgeHalf * 0.66, fy * 0.62); ctx.lineTo(cx, fy * 0.79); ctx.lineTo(cx + gorgeHalf * 0.68, fy * 0.60);
    ctx.stroke();

    // Chùm tia God Rays feather 4 chiều rọi từ trên cao xuống khe sáng Anduin
    drawLotrFeatheredRays({
      srcX: cx + w * 0.02, srcY: -fy * 0.06,
      coreRgb: "255,246,222", midRgb: "255,226,186", edgeRgb: "178,187,162",
      alpha: 0.22, targets: [-0.14, 0.0, 0.14], raySpread: 0.24,
    });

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

    // 2. HÀM VẼ 2 TƯỢNG VUA ARGONATH ĐỐI XỨNG HOÀN HẢO (BÀN TAY CẢNH BÁO HƯỚNG RA SÔNG, RÌU CHIẾN ÁP VÁCH ĐÁ!)
    const drawTolkienArgonathKing = (cfg) => {
      const { x, baseY, sc, isLeftBank } = cfg;
      // Dùng phép đối xứng trục ngang cho tượng bờ phải -> bàn tay giơ cao luôn quay vào lòng sông, KHÔNG BAO GIỜ bị vách đá nuốt mất!
      const bankReach = isLeftBank ? Math.max(260, (x / sc) + 24) : Math.max(260, ((w - x) / sc) + 24);

      ctx.save();
      ctx.translate(x, baseY);
      ctx.scale(isLeftBank ? sc : -sc, sc);

      const rimGrad = ctx.createLinearGradient(0, -242, 0, 0);
      rimGrad.addColorStop(0, "rgba(255, 243, 218, 0.78)");
      rimGrad.addColorStop(0.55, "rgba(255, 232, 196, 0.66)");
      rimGrad.addColorStop(1, "rgba(255, 226, 186, 0.54)");

      // 2A. Bệ đá vát giật cấp cổ đại
      ctx.fillStyle = pal.vInk;
      ctx.beginPath(); ctx.moveTo(-54, 4); ctx.lineTo(-47, -14); ctx.lineTo(47, -14); ctx.lineTo(54, 4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = pal.vShadow;
      ctx.beginPath(); ctx.moveTo(-46, -14); ctx.lineTo(-41, -26); ctx.lineTo(41, -26); ctx.lineTo(46, -14); ctx.closePath(); ctx.fill();
      ctx.fillStyle = pal.vDark;
      ctx.beginPath(); ctx.moveTo(-40, -26); ctx.lineTo(-35, -37); ctx.lineTo(35, -37); ctx.lineTo(40, -26); ctx.closePath(); ctx.fill();

      // Mặt bắt sáng phía khe sông (+X trong tọa độ cục bộ đã đối xứng)
      ctx.fillStyle = pal.vHi;
      ctx.beginPath();
      ctx.moveTo(6, -37); ctx.lineTo(35, -37); ctx.lineTo(40, -26); ctx.lineTo(8, -26);
      ctx.moveTo(10, -26); ctx.lineTo(41, -26); ctx.lineTo(46, -14); ctx.lineTo(12, -14);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = pal.vMid;
      ctx.beginPath(); ctx.moveTo(14, -14); ctx.lineTo(47, -14); ctx.lineTo(54, 4); ctx.lineTo(16, 4); ctx.closePath(); ctx.fill();

      ctx.strokeStyle = pal.vInk;
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.moveTo(-35, -37); ctx.lineTo(35, -37);
      ctx.moveTo(-41, -26); ctx.lineTo(41, -26);
      ctx.moveTo(-47, -14); ctx.lineTo(47, -14);
      ctx.stroke();

      // Cổ ngữ Gondor phát sáng dịu phía mặt sông (+21)
      ctx.save();
      const runeX = 21;
      ctx.strokeStyle = isLeftBank ? "rgba(168, 237, 227, 0.36)" : "rgba(255, 226, 186, 0.36)";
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

      const caustG = ctx.createLinearGradient(0, -16, 0, 2);
      caustG.addColorStop(0, "rgba(178, 216, 206, 0)");
      caustG.addColorStop(0.55, "rgba(178, 216, 206, 0.12)");
      caustG.addColorStop(1, "rgba(255, 226, 186, 0.16)");
      ctx.fillStyle = caustG;
      ctx.beginPath(); ctx.moveTo(-53, 2); ctx.lineTo(-47, -14); ctx.lineTo(47, -14); ctx.lineTo(53, 2); ctx.closePath(); ctx.fill();

      // 2B. Thân áo choàng & giáp đá trụ đứng uy nghiêm
      const torsoG = ctx.createLinearGradient(-38, -162, 34, -36);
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

      [-26, -18, -10, -2, 6, 14].forEach((rx, idx) => {
        const isLitFold = idx >= 3;
        ctx.fillStyle = isLitFold ? pal.vHi : pal.vShadow;
        ctx.beginPath();
        ctx.moveTo(rx, -140); ctx.lineTo(rx + 4.2, -140); ctx.lineTo(rx + 5.6, -37); ctx.lineTo(rx - 0.6, -37);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = pal.vInk;
        ctx.globalAlpha = 0.48;
        ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.moveTo(rx + 4.2, -140); ctx.lineTo(rx + 5.6, -37); ctx.stroke();
        ctx.globalAlpha = 1;
      });

      ctx.fillStyle = pal.vMid;
      ctx.beginPath();
      ctx.moveTo(-31, -114); ctx.quadraticCurveTo(-4, -111.5, 22, -114);
      ctx.lineTo(22, -106.5); ctx.quadraticCurveTo(-4, -104, -31, -106.5);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = pal.vInk;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // 2C. Tay ngoài (-X) nắm chặt Rìu chiến đá (luôn tựa phía vách núi!)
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

      ctx.fillStyle = pal.vMid;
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
        ctx.beginPath(); ctx.moveTo(axeX - 3, ky); ctx.lineTo(axeX + 7, ky); ctx.stroke();
      });

      // 2D. Đầu tượng + Bộ râu đá dài + Mũ giáp có cánh Gondor
      const headX = -3;
      const headY = -194;
      ctx.fillStyle = pal.vInk;
      ctx.fillRect(headX - 7.5, headY + 12, 15, 11);

      ctx.fillStyle = pal.vMid;
      ctx.beginPath();
      ctx.moveTo(headX - 10, headY - 2); ctx.lineTo(headX + 10, headY - 2);
      ctx.lineTo(headX + 8.5, headY + 11); ctx.lineTo(headX, headY + 15); ctx.lineTo(headX - 8.5, headY + 11);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = pal.vInk;
      ctx.beginPath();
      ctx.moveTo(headX - 10, headY - 3); ctx.lineTo(headX + 10, headY - 3);
      ctx.lineTo(headX + 9, headY + 4.2); ctx.lineTo(headX + 2.2, headY + 3.2);
      ctx.lineTo(headX, headY + 1.0); ctx.lineTo(headX - 2.2, headY + 3.2); ctx.lineTo(headX - 9, headY + 4.2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = pal.vSpec;
      ctx.fillRect(headX - 1.1, headY + 0.5, 2.2, 6.2);

      ctx.fillStyle = pal.vMid;
      ctx.beginPath();
      ctx.moveTo(headX - 9.5, headY + 7.5); ctx.lineTo(headX + 9.5, headY + 7.5);
      ctx.lineTo(headX + 7.8, headY + 29); ctx.lineTo(headX, headY + 38); ctx.lineTo(headX - 7.8, headY + 29);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = pal.vHi;
      ctx.beginPath();
      ctx.moveTo(headX - 1.5, headY + 8.5); ctx.lineTo(headX + 7.5, headY + 8.5);
      ctx.lineTo(headX + 7.0, headY + 28); ctx.lineTo(headX + 0.5, headY + 36);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = pal.vInk;
      ctx.lineWidth = 1.0;
      [-5.0, -1.8, 1.8, 5.0].forEach((bx) => {
        ctx.beginPath(); ctx.moveTo(headX + bx, headY + 9.5); ctx.lineTo(headX + bx * 0.68, headY + 33); ctx.stroke();
      });

      ctx.fillStyle = pal.vShadow;
      ctx.beginPath();
      ctx.moveTo(headX - 12, headY + 2); ctx.lineTo(headX - 16, headY - 20); ctx.lineTo(headX - 11.5, headY - 12); ctx.lineTo(headX - 10, headY + 2);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = pal.vHi;
      ctx.beginPath();
      ctx.moveTo(headX + 12, headY + 2); ctx.lineTo(headX + 16, headY - 18); ctx.lineTo(headX + 11.5, headY - 11); ctx.lineTo(headX + 10, headY + 2);
      ctx.closePath(); ctx.fill();

      const helmG = ctx.createLinearGradient(headX + 13, headY - 22, headX - 13, headY + 4);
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

      // 2E. Tay trong (+X) giơ cao lòng bàn tay mở cảnh báo hướng về giữa sông Anduin!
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
        const litIdx = numPleats - 1 - i;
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
        ctx.beginPath(); ctx.moveTo(px1 + pleatW * 0.72, pTop - 1.5); ctx.lineTo(px1 + pleatW * 0.68, pBot); ctx.stroke();
        ctx.globalAlpha = 1;
      }

      ctx.fillStyle = pal.vInk;
      ctx.beginPath(); ctx.ellipse(ax + 1, sleeveTopY + 6, 11.2, 4.6, -0.08, 0, Math.PI * 2); ctx.fill();

      const wristY = -204;
      ctx.fillStyle = pal.vMid;
      ctx.beginPath(); ctx.roundRect(ax - 8.5, wristY - 6, 17, 11, 2); ctx.fill();
      ctx.fillStyle = pal.vHi;
      ctx.beginPath(); ctx.roundRect(ax + 1.0, wristY - 6, 7.5, 11, 1.5); ctx.fill();

      const palmG = ctx.createLinearGradient(ax + 11, wristY - 38, ax - 10, wristY - 6);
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
      ctx.beginPath();
      ctx.moveTo(ax - 3.4, wristY - 34.5); ctx.lineTo(ax - 3.4, wristY - 20.5);
      ctx.moveTo(ax + 0.6, wristY - 36.8); ctx.lineTo(ax + 0.4, wristY - 20.5);
      ctx.moveTo(ax + 4.4, wristY - 34.5); ctx.lineTo(ax + 4.1, wristY - 20.0);
      ctx.moveTo(ax - 6.5, wristY - 19.5); ctx.quadraticCurveTo(ax, wristY - 18.2, ax + 6.5, wristY - 19.8);
      ctx.stroke();

      // 2F. Rim Light ánh nắng khe sông dọc mép trong (+X) của cả 2 tượng
      ctx.strokeStyle = rimGrad;
      ctx.lineWidth = 1.55;
      ctx.beginPath();
      ctx.moveTo(ax - 3.1, wristY - 37.4);
      ctx.quadraticCurveTo(ax - 1.4, wristY - 40.3, ax + 0.5, wristY - 37.2);
      ctx.moveTo(ax + 1.0, wristY - 35.8);
      ctx.quadraticCurveTo(ax + 2.8, wristY - 38.4, ax + 4.4, wristY - 35.2);
      ctx.lineTo(ax + 4.8, wristY - 30.8);
      ctx.quadraticCurveTo(ax + 6.6, wristY - 33.2, ax + 8.0, wristY - 29.5);
      ctx.lineTo(ax + 8.4, wristY - 12.5);
      ctx.moveTo(sleeveRight + 2, sleeveTopY + 8); ctx.lineTo(sleeveRight + 4, sleeveBotY);
      ctx.moveTo(headX + 16, headY - 18); ctx.lineTo(headX + 12, headY + 2);
      ctx.moveTo(headX + 9.2, headY + 8); ctx.lineTo(headX + 7.6, headY + 29); ctx.lineTo(headX + 0.3, headY + 37.6);
      ctx.moveTo(35, -37); ctx.lineTo(40, -26);
      ctx.moveTo(41, -26); ctx.lineTo(46, -14);
      ctx.moveTo(47, -14); ctx.lineTo(54, 4);
      ctx.stroke();

      // 2G. Vách núi Emyn Muil kéo dài tự động hết mép ngoài PC (bankReach) — KHÔNG BAO GIỜ hụt mép màn rộng!
      ctx.fillStyle = pal.vInk;
      ctx.beginPath();
      ctx.moveTo(-bankReach, 14);
      ctx.lineTo(-bankReach, -172);
      ctx.lineTo(-bankReach * 0.56, -146);
      ctx.lineTo(-116, -134);
      ctx.lineTo(-60, -108);
      ctx.lineTo(-46, -54);
      ctx.lineTo(-46, 14);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = pal.vShadow;
      ctx.beginPath();
      ctx.moveTo(-116, -134);
      ctx.lineTo(-60, -108);
      ctx.lineTo(-46, -54);
      ctx.lineTo(-78, -68);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = rimGrad;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-bankReach * 0.56, -146);
      ctx.lineTo(-116, -134);
      ctx.lineTo(-60, -108);
      ctx.lineTo(-46, -54);
      ctx.stroke();
      drawRiverRock(-52, 2, 16, 13, pal.vInk, pal.vShadow, null);
      drawRiverRock(48, 2, 13, 9, pal.vShadow, pal.vMid, "rgba(255, 226, 186, 0.55)");

      ctx.restore();
    };

    drawTolkienArgonathKing({ x: rightX, baseY: fy + 2, sc: statScale, isLeftBank: false });
    drawTolkienArgonathKing({ x: leftX, baseY: fy + 2, sc: statScale, isLeftBank: true });

    // Đàn chim sông lượn trong khe giữa 2 tượng vua
    drawSoaringBird(cx - gorgeHalf * 0.34, fy * 0.34, 0.44, -0.12, "#2C4346", 0.72);
    drawSoaringBird(cx - gorgeHalf * 0.12, fy * 0.28, 0.32, 0.05, "#3E5C5E", 0.62);
    drawSoaringBird(cx + gorgeHalf * 0.22, fy * 0.32, 0.38, 0.11, "#2C4346", 0.68);
    drawSoaringBird(cx + gorgeHalf * 0.44, fy * 0.40, 0.28, -0.06, "#4B6E6E", 0.55);

    // Sương mù hẻm núi elip mềm trải đều đúng khoảng giữa 2 tượng
    drawLotrSoftWisps([
      [cx, fy * 0.90, Math.max(gorgeHalf * 1.45, 220), fy * 0.12, 0, 1.0],
      [leftX + 26 * statScale, fy * 0.92, gorgeHalf * 0.65, fy * 0.08, -0.03, 0.72],
      [rightX - 26 * statScale, fy * 0.92, gorgeHalf * 0.65, fy * 0.08, 0.03, 0.72],
    ], "217,205,164", 0.40);

    // 3. SÀN TỦ KÍNH: SÔNG ANDUIN + BÓNG ĐỔ 2 TƯỢNG + DẢI SÁNG KHỚP gorges + 3 THUYỀN THIÊN NGA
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

    const rvG = ctx.createLinearGradient(cx - riverHalfW, fy, cx + riverHalfW, fy);
    rvG.addColorStop(0, "rgba(0,0,0,0)");
    rvG.addColorStop(0.24, pal.rvEdge);
    rvG.addColorStop(0.5, pal.rvCore);
    rvG.addColorStop(0.76, pal.rvEdge);
    rvG.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = rvG;
    ctx.beginPath();
    ctx.moveTo(cx - riverHalfW * 0.36, fy);
    ctx.quadraticCurveTo(cx - riverHalfW * 0.56, fy + fh * 0.5, cx - riverHalfW, h);
    ctx.lineTo(cx + riverHalfW, h);
    ctx.quadraticCurveTo(cx + riverHalfW * 0.56, fy + fh * 0.5, cx + riverHalfW * 0.36, fy);
    ctx.closePath();
    ctx.fill();

    for (let i = 0; i < 16; i++) {
      const tRow = (i + 0.5) / 16;
      const gy = fy + 3 + tRow * (fh - 6);
      const spreadX = (14 + tRow * riverHalfW * 0.52);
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

    drawRiverRock(leftX + 34 * statScale, fy + fh * 0.28, 12, 5.5, pal.vInk, pal.vMid, "rgba(255, 226, 186, 0.36)");
    drawRiverRock(rightX - 34 * statScale, fy + fh * 0.32, 13, 6.0, pal.vInk, pal.vMid, "rgba(255, 226, 186, 0.36)");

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
      ctx.beginPath(); ctx.ellipse(0, 3.2, 9.5, 1.8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = pal.vInk;
      ctx.beginPath();
      ctx.moveTo(-9, -1.2); ctx.quadraticCurveTo(0, 4.2, 9, -1.2); ctx.quadraticCurveTo(0, 0.2, -9, -1.2);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#FFF5E4";
      ctx.lineWidth = 1.65;
      ctx.beginPath(); ctx.moveTo(-8.4, -1.0); ctx.quadraticCurveTo(-11.6, -4.2, -9.5, -6.0); ctx.stroke();
      ctx.lineWidth = 0.95;
      ctx.beginPath(); ctx.moveTo(-8.2, -1.2); ctx.quadraticCurveTo(-1.5, -2.6, 5.2, -1.4); ctx.stroke();
      const lantG = ctx.createRadialGradient(-9.5, -6.0, 0.3, -9.5, -6.0, 5.2);
      lantG.addColorStop(0, "rgba(255, 246, 229, 0.95)");
      lantG.addColorStop(1, "rgba(255, 226, 186, 0)");
      ctx.fillStyle = lantG;
      ctx.beginPath(); ctx.arc(-9.5, -6.0, 5.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = pal.vInk;
      ctx.beginPath();
      ctx.arc(-3.5, -2.5, 1.5, 0, Math.PI * 2);
      ctx.arc(0, -3.0, 1.6, 0, Math.PI * 2);
      ctx.arc(3.5, -2.2, 1.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = pal.vInk;
      ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.moveTo(3, -1); ctx.lineTo(11, 3.2); ctx.stroke();
      ctx.restore();
    };
    const boatSpread = Math.min(44, gorgeHalf * 0.24);
    drawSwanBoat(cx - boatSpread, fy + fh * 0.36, 0.96);
    drawSwanBoat(cx + 2, fy + fh * 0.45, 1.06);
    drawSwanBoat(cx + boatSpread * 1.08, fy + fh * 0.34, 0.90);
    ctx.restore();

    const shelfRimG = ctx.createLinearGradient(0, 0, w, 0);
    shelfRimG.addColorStop(0, "rgba(125, 163, 157, 0.10)");
    shelfRimG.addColorStop(0.5, "rgba(255, 226, 186, 0.35)");
    shelfRimG.addColorStop(1, "rgba(125, 163, 157, 0.10)");
    ctx.fillStyle = shelfRimG;
    ctx.fillRect(0, fy, w, 1.2);

    const cornerVig = ctx.createRadialGradient(cx, h * 0.48, Math.min(w, h) * 0.34, cx, h * 0.50, Math.max(w, h) * 0.74);
    cornerVig.addColorStop(0, "rgba(44, 67, 70, 0)");
    cornerVig.addColorStop(1, "rgba(44, 67, 70, 0.36)");
    ctx.fillStyle = cornerVig;
    ctx.fillRect(0, 0, w, h);

    return _storeCabinetBgCache(cacheKey, c);
  }
  // =========================================================================
  // 0C. PHONG CÁCH HARRY POTTER v150 — 4 BỐI CẢNH HOGWARTS ĐỘC LẬP ĐA TẦNG
  //     Phối hợp 4 kỹ thuật vẽ: Mây/Trời màu nước · Kiến trúc đa tầng & sương khí quyển
  //     Ánh sáng Volumetric Feathered · Sàn phối cảnh tụ điểm & Đạo cụ biểu tượng 4 Nhà
  //     (dark: Gryffindor · emerald: Slytherin · midnight: Ravenclaw · light: Hufflepuff)
  // =========================================================================
  if (surf === "wizard") {
    const M = getWizardSceneMetrics(w, h);
    const {
      cx, isWide, unit, pilW, archHW, archTop, banW, banH, banOff,
      px, py, prx, pry,
    } = M;
    const houseId = key === "emerald" ? "slytherin" : key === "midnight" ? "ravenclaw" : key === "dark" ? "gryffindor" : "hufflepuff";

    // Helper 1: Mây Cumulus màu nước đa múi mềm + Viền sáng ngược Alpha-Offset (tỏa sáng tự nhiên, 0 chấm sâu róm, 0 boomerang cứng!)
    const drawWzPainterlyCloud = (clx, cly, sc, opts = {}) => {
      const {
        topCol = "#FFFFFF",
        midCol = "#E8EEF5",
        botCol = "#9FB4CA",
        shadeCol = "rgba(82,110,142,0.34)",
        bounceCol = "rgba(255,232,196,0.22)",
        rimCol = "rgba(255,252,238,0.96)",
        glowRgb = "255,244,212",
        glowAlpha = 0.36,
        sunDir = 1,
        litFromBottom = false,
        alpha = 0.90,
        variant = 0,
      } = opts;

      // Bố cục múi mây bất đối xứng tự nhiên kiểu mây cuồn cuộn hội họa (mỗi múi là radial-gradient mềm)
      const puffs =
        variant === 1
          ? [
              [-54, 11, 18], [-38, 4, 24], [-18, -6, 29], [2, -11, 27],
              [22, -4, 24], [40, 5, 20], [56, 11, 15],
              [-28, 12, 22], [-4, 11, 26], [18, 12, 23], [36, 12, 18],
            ]
          : variant === 2
          ? [
              [-44, 10, 16], [-26, 2, 22], [-6, -7, 25], [14, -3, 22],
              [32, 5, 18], [46, 10, 14],
              [-16, 11, 20], [8, 11, 21], [26, 11, 17],
            ]
          : [
              [-58, 12, 18], [-40, 4, 25], [-20, -4, 28], [0, -14, 33],
              [21, -7, 27], [39, 2, 23], [55, 9, 17], [66, 13, 12],
              [-32, 13, 22], [-8, 12, 27], [16, 12, 25], [38, 13, 20],
            ];

      const cw = 260, ch = 128;
      const cx0 = cw * 0.5, cy0 = ch * 0.58;

      // Step 1: Dựng bản đồ alpha mềm của đám mây (soft feathered cumulus silhouette)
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
      // Làm phẳng nhẹ chân mây để mây bồng bềnh tự nhiên thay vì tròn xoe như cục bông
      mctx.globalCompositeOperation = "destination-in";
      const baseCut = mctx.createLinearGradient(0, -54, 0, 32);
      baseCut.addColorStop(0, "rgba(0,0,0,1)");
      baseCut.addColorStop(0.76, "rgba(0,0,0,1)");
      baseCut.addColorStop(0.92, "rgba(0,0,0,0.42)");
      baseCut.addColorStop(1, "rgba(0,0,0,0)");
      mctx.fillStyle = baseCut;
      mctx.fillRect(-cx0, -cy0, cw, ch);

      // Step 2: Tạo mặt nạ ÁNH SÁNG NGƯỢC (Alpha-Offset Backlit Rim Light) ôm khít 100% đường viền từng múi mây!
      const rimC = document.createElement("canvas");
      rimC.width = cw; rimC.height = ch;
      const rctx = rimC.getContext("2d");
      rctx.drawImage(maskC, 0, 0);
      rctx.globalCompositeOperation = "source-in";
      rctx.fillStyle = rimCol;
      rctx.fillRect(0, 0, cw, ch);
      // Đục bỏ phần lõi thân mây bằng chính maskC dịch ngược hướng nguồn sáng -> chỉ giữ lại dải viền sáng hữu cơ siêu mịn!
      rctx.globalCompositeOperation = "destination-out";
      const offX = -sunDir * 3.8;
      const offY = litFromBottom ? -5.0 : 5.4;
      rctx.drawImage(maskC, offX, offY);

      // Step 3: Tô màu & đổ khối toàn bộ thân mây trên bodyC
      const bodyC = document.createElement("canvas");
      bodyC.width = cw; bodyC.height = ch;
      const bctx = bodyC.getContext("2d");
      bctx.drawImage(maskC, 0, 0);
      bctx.globalCompositeOperation = "source-in";
      const bodyG = bctx.createLinearGradient(0, cy0 - 44, 0, cy0 + 24);
      bodyG.addColorStop(0, topCol);
      bodyG.addColorStop(0.52, midCol);
      bodyG.addColorStop(1, botCol);
      bctx.fillStyle = bodyG;
      bctx.fillRect(0, 0, cw, ch);

      // Đổ khối bóng bụng mây + ánh phản xạ mặt đất dịu
      bctx.globalCompositeOperation = "source-atop";
      const shG = bctx.createLinearGradient(0, cy0 - 12, 0, cy0 + 24);
      shG.addColorStop(0, "rgba(0,0,0,0)");
      shG.addColorStop(0.48, shadeCol);
      shG.addColorStop(0.84, shadeCol);
      shG.addColorStop(1, bounceCol);
      bctx.fillStyle = shG;
      bctx.fillRect(0, 0, cw, ch);

      // Step 4: Ghép hoàn chỉnh lên canvas chính: (1) Hào quang khí quyển phía sau -> (2) Thân mây -> (3) Viền sáng ngược rực rỡ
      const drawW = cw * sc * 0.72;
      const drawH = ch * sc * 0.72;
      const dx0 = clx - drawW * 0.5;
      const dy0 = cly - drawH * 0.56;

      ctx.save();
      ctx.globalAlpha = alpha;

      // 4A. Hào quang khí quyển mềm tỏa rộng sau lưng cụm mây hướng nguồn sáng
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      ctx.translate(clx + sunDir * 6 * sc, cly + (litFromBottom ? 8 : -7) * sc);
      ctx.scale(1.0, 0.48);
      const hgR = 72 * sc;
      const hg = ctx.createRadialGradient(0, 0, 6 * sc, 0, 0, hgR);
      hg.addColorStop(0, `rgba(${glowRgb}, ${Math.min(0.62, glowAlpha * 1.25).toFixed(3)})`);
      hg.addColorStop(0.48, `rgba(${glowRgb}, ${(glowAlpha * 0.42).toFixed(3)})`);
      hg.addColorStop(1, `rgba(${glowRgb}, 0)`);
      ctx.fillStyle = hg;
      ctx.beginPath(); ctx.arc(0, 0, hgR, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // 4B. Thân mây màu nước mềm mại
      ctx.drawImage(bodyC, dx0, dy0, drawW, drawH);

      // 4C. Lớp viền sáng ngược Alpha-Offset (tỏa bloom nhẹ + viền sáng trong trẻo trên từng múi mây!)
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      ctx.globalAlpha = alpha * 0.50;
      ctx.drawImage(rimC, dx0 - drawW * 0.025 + sunDir * 1.4, dy0 - drawH * 0.025 + (litFromBottom ? 1.5 : -1.5), drawW * 1.05, drawH * 1.05);
      ctx.globalAlpha = alpha * 0.88;
      ctx.drawImage(rimC, dx0, dy0, drawW, drawH);
      ctx.restore();

      ctx.restore();
      if (typeof releaseCanvas === "function") {
        releaseCanvas(maskC);
        releaseCanvas(rimC);
        releaseCanvas(bodyC);
      }
    };

    // ----- HELPER 2: Dải sương / mây tầng cao elip mềm -----
    const drawWzSoftWisps = (wisps, rgb, maxA = 0.24) => {
      ctx.save();
      for (let i = 0; i < wisps.length; i++) {
        const [wx, wy, rxW, ryW, rot, mul] = wisps[i];
        ctx.save();
        ctx.translate(wx, wy);
        ctx.rotate(rot || 0);
        ctx.scale(1, ryW / Math.max(1, rxW));
        const wg = ctx.createRadialGradient(0, 0, 2, 0, 0, rxW);
        wg.addColorStop(0, `rgba(${rgb}, ${(maxA * (mul ?? 1)).toFixed(3)})`);
        wg.addColorStop(0.55, `rgba(${rgb}, ${(maxA * 0.38 * (mul ?? 1)).toFixed(3)})`);
        wg.addColorStop(1, `rgba(${rgb}, 0)`);
        ctx.fillStyle = wg;
        ctx.beginPath();
        ctx.arc(0, 0, rxW, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    };

    // ----- HELPER 3: Chùm tia sáng Volumetric Feathered 4 chiều (0 mép cứng!) -----
    const drawWzFeatheredRays = (cfg) => {
      const {
        srcX = cx,
        srcY = fy * 0.14,
        coreRgb = "255,244,200",
        midRgb = "255,204,104",
        edgeRgb = "218,128,62",
        alpha = 0.22,
        targets = [-0.26, -0.06, 0.16, 0.32],
        raySpread = 0.22,
        blend = "screen",
      } = cfg;
      const rayC = document.createElement("canvas");
      rayC.width = 140;
      rayC.height = 240;
      const rctx = rayC.getContext("2d");
      const vG = rctx.createLinearGradient(70, 0, 70, 240);
      vG.addColorStop(0, `rgba(${coreRgb}, 0)`);
      vG.addColorStop(0.14, `rgba(${coreRgb}, 0.90)`);
      vG.addColorStop(0.52, `rgba(${midRgb}, 0.50)`);
      vG.addColorStop(0.84, `rgba(${edgeRgb}, 0.14)`);
      vG.addColorStop(1, `rgba(${edgeRgb}, 0)`);
      rctx.fillStyle = vG;
      rctx.beginPath();
      rctx.moveTo(54, 0);
      rctx.lineTo(86, 0);
      rctx.lineTo(136, 240);
      rctx.lineTo(4, 240);
      rctx.closePath();
      rctx.fill();
      rctx.globalCompositeOperation = "destination-in";
      const hMask = rctx.createLinearGradient(0, 0, 140, 0);
      hMask.addColorStop(0, "rgba(0,0,0,0)");
      hMask.addColorStop(0.24, "rgba(0,0,0,0.84)");
      hMask.addColorStop(0.50, "rgba(0,0,0,1)");
      hMask.addColorStop(0.76, "rgba(0,0,0,0.84)");
      hMask.addColorStop(1, "rgba(0,0,0,0)");
      rctx.fillStyle = hMask;
      rctx.fillRect(0, 0, 140, 240);

      ctx.save();
      ctx.globalCompositeOperation = blend;
      for (let i = 0; i < targets.length; i++) {
        const endX = cx + targets[i] * Math.min(w, fy * 2.15);
        const endY = fy + 22;
        const dx = endX - srcX;
        const dy = endY - srcY;
        const len = Math.hypot(dx, dy);
        const ang = Math.atan2(dy, dx) - Math.PI * 0.5;
        const rw = (i % 2 === 0 ? raySpread : raySpread * 0.76) * Math.min(w * 0.78, 420);
        ctx.save();
        ctx.translate(srcX, srcY);
        ctx.rotate(ang);
        ctx.globalAlpha = alpha * (i % 2 === 0 ? 1.0 : 0.74);
        ctx.drawImage(rayC, -rw * 0.5, -10, rw, len + 18);
        ctx.restore();
      }
      ctx.restore();
      if (typeof releaseCanvas === "function") releaseCanvas(rayC);
    };

    // ----- HELPER 4: Vòm nhọn Gothic chuẩn -----
    const tracePointedArch = (acx, topY, halfW, botY, springRatio = 0.44) => {
      const springY = topY + Math.min((botY - topY) * springRatio, halfW * 0.96);
      ctx.beginPath();
      ctx.moveTo(acx - halfW, botY);
      ctx.lineTo(acx - halfW, springY);
      ctx.quadraticCurveTo(acx - halfW, topY + (springY - topY) * 0.24, acx, topY);
      ctx.quadraticCurveTo(acx + halfW, topY + (springY - topY) * 0.24, acx + halfW, springY);
      ctx.lineTo(acx + halfW, botY);
      ctx.closePath();
    };

    // ----- HELPER 5: Khối tường đá có vân gạch + nứt nhẹ -----
    const drawStoneMasonry = (x0, y0, mw, mh, baseGradStops, lineCol, mortarDark = "rgba(0,0,0,0.22)") => {
      const wg = ctx.createLinearGradient(0, y0, 0, y0 + mh);
      baseGradStops.forEach(([stop, col]) => wg.addColorStop(stop, col));
      ctx.fillStyle = wg;
      ctx.fillRect(x0, y0, mw, mh);

      ctx.save();
      ctx.lineWidth = 1;
      for (let y = y0 + 22; y < y0 + mh; y += 22) {
        ctx.strokeStyle = mortarDark;
        ctx.beginPath(); ctx.moveTo(x0, y + 1.2); ctx.lineTo(x0 + mw, y + 1.2); ctx.stroke();
        ctx.strokeStyle = lineCol;
        ctx.beginPath(); ctx.moveTo(x0, y + 0.4); ctx.lineTo(x0 + mw, y + 0.4); ctx.stroke();
        const rowOff = (Math.floor(y / 22) % 2) * 26;
        for (let x = x0 + rowOff; x < x0 + mw; x += 52) {
          ctx.strokeStyle = lineCol;
          ctx.beginPath(); ctx.moveTo(x + 0.5, y); ctx.lineTo(x + 0.5, y + 22); ctx.stroke();
        }
      }
      ctx.restore();
    };

    // ----- HELPER 6: Cờ phướn đuôi én nếp vải mềm mang màu Nhà -----
    const drawHouseBanner = (bx, by, bw, bh, colA, colB, metalCol, trimAlpha = 0.88) => {
      ctx.save();
      ctx.translate(bx, by);
      // Bóng đổ lên tường đá
      ctx.fillStyle = "rgba(0,0,0,0.34)";
      ctx.beginPath();
      ctx.moveTo(-bw * 0.5 + 3, 2);
      ctx.lineTo(bw * 0.5 + 3, 2);
      ctx.lineTo(bw * 0.5 + 3, bh + 2);
      ctx.lineTo(3, bh - 10);
      ctx.lineTo(-bw * 0.5 + 3, bh + 2);
      ctx.closePath();
      ctx.fill();

      // Thanh ngang kim loại & 2 núm đầu
      ctx.fillStyle = metalCol;
      ctx.fillRect(-bw * 0.64, -3, bw * 1.28, 3.2);
      ctx.beginPath();
      ctx.arc(-bw * 0.65, -1.4, 2.4, 0, Math.PI * 2);
      ctx.arc(bw * 0.65, -1.4, 2.4, 0, Math.PI * 2);
      ctx.fill();

      // Thân cờ đuôi én
      ctx.beginPath();
      ctx.moveTo(-bw * 0.5, 0);
      ctx.lineTo(bw * 0.5, 0);
      ctx.lineTo(bw * 0.5, bh);
      ctx.lineTo(0, bh - 12);
      ctx.lineTo(-bw * 0.5, bh);
      ctx.closePath();
      ctx.fillStyle = colA;
      ctx.fill();

      ctx.save();
      ctx.clip();
      // 2 sọc màu phụ dọc + viền ngang đầu cờ
      ctx.fillStyle = colB;
      ctx.globalAlpha = trimAlpha;
      ctx.fillRect(-bw * 0.30, 0, bw * 0.13, bh);
      ctx.fillRect(bw * 0.17, 0, bw * 0.13, bh);
      ctx.fillRect(-bw * 0.5, bh * 0.12, bw, 2.2);
      // Biểu tượng thoi nhỏ giữa cờ
      ctx.beginPath();
      ctx.moveTo(0, bh * 0.36);
      ctx.lineTo(bw * 0.16, bh * 0.45);
      ctx.lineTo(0, bh * 0.54);
      ctx.lineTo(-bw * 0.16, bh * 0.45);
      ctx.closePath();
      ctx.fill();
      // Nếp gấp lụa 3D
      const foldG = ctx.createLinearGradient(-bw * 0.5, 0, bw * 0.5, 0);
      foldG.addColorStop(0, "rgba(0,0,0,0.34)");
      foldG.addColorStop(0.28, "rgba(255,255,255,0.12)");
      foldG.addColorStop(0.54, "rgba(0,0,0,0.14)");
      foldG.addColorStop(0.76, "rgba(255,255,255,0.08)");
      foldG.addColorStop(1, "rgba(0,0,0,0.38)");
      ctx.globalAlpha = 1;
      ctx.fillStyle = foldG;
      ctx.fillRect(-bw * 0.5, 0, bw, bh);
      ctx.restore();

      ctx.strokeStyle = metalCol;
      ctx.lineWidth = 1.15;
      ctx.stroke();
      ctx.restore();
    };

    // ----- HELPER 7: Đuốc treo tường cổ điển (Gryffindor lửa vàng / Slytherin lửa lục bảo) -----
    const drawWallSconce = (tx, ty, sc, flameCore, flameMid, glowRgb, bracketCol) => {
      ctx.save();
      ctx.translate(tx, ty);
      ctx.scale(sc, sc);
      // Hào quang lửa ấm/lục tỏa lên tường đá
      const tg = ctx.createRadialGradient(0, -14, 1, 0, -14, 42);
      tg.addColorStop(0, `rgba(${glowRgb}, 0.56)`);
      tg.addColorStop(0.38, `rgba(${glowRgb}, 0.20)`);
      tg.addColorStop(1, `rgba(${glowRgb}, 0)`);
      ctx.fillStyle = tg;
      ctx.beginPath();
      ctx.arc(0, -14, 42, 0, Math.PI * 2);
      ctx.fill();

      // Giá sắt rèn gắn tường
      ctx.strokeStyle = bracketCol;
      ctx.fillStyle = bracketCol;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, 14);
      ctx.lineTo(0, -4);
      ctx.moveTo(-5, -4);
      ctx.quadraticCurveTo(0, 3, 5, -4);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-5.5, -5.5);
      ctx.lineTo(5.5, -5.5);
      ctx.lineTo(3.2, 1.5);
      ctx.lineTo(-3.2, 1.5);
      ctx.closePath();
      ctx.fill();

      // Ngọn lửa giọt nước 2 lớp
      ctx.fillStyle = flameMid;
      ctx.beginPath();
      ctx.moveTo(0, -21);
      ctx.bezierCurveTo(6, -14, 5.5, -7, 0, -5.8);
      ctx.bezierCurveTo(-5.5, -7, -6, -14, 0, -21);
      ctx.fill();

      ctx.fillStyle = flameCore;
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.bezierCurveTo(3, -11.5, 2.8, -7.5, 0, -6.5);
      ctx.bezierCurveTo(-2.8, -7.5, -3, -11.5, 0, -16);
      ctx.fill();
      ctx.restore();
    };

    // ----- HELPER 8: Bóng cú bay / chim lượn tạo cảm giác quy mô lâu đài -----
    const drawSoaringOwl = (bx, by, sc, tilt, col, alpha) => {
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(tilt || 0);
      ctx.scale(sc, sc);
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.65;
      ctx.beginPath();
      ctx.moveTo(-10, 2);
      ctx.quadraticCurveTo(-5, -4.5, 0, 0.6);
      ctx.quadraticCurveTo(5, -4.5, 10, 2);
      ctx.stroke();
      ctx.restore();
    };

    // ----- HELPER 9: Kính Hoa Hồng Gothic (Rose Window Tracery) gắn chặt đỉnh vòm nhọn — KHÔNG bay lơ lửng! -----
    const drawApexHouseCrest = (ccx, topY, rad, mode) => {
      const ccy = topY + rad * 1.18;
      const metalCol = mode === "slytherin" ? "#C8DCE2" : mode === "ravenclaw" ? "#D8A256" : "#ECC048";
      const darkRim = mode === "slytherin" ? "#04120B" : mode === "ravenclaw" ? "#040A1A" : mode === "hufflepuff" ? "#1A1208" : "#120406";
      const bgTint = mode === "gryffindor" ? "rgba(86,16,20,0.86)" : mode === "slytherin" ? "rgba(8,42,26,0.88)" : mode === "ravenclaw" ? "rgba(12,30,68,0.88)" : "rgba(54,40,14,0.86)";
      ctx.save();
      ctx.translate(ccx, ccy);
      const r = rad;

      // Hai thanh đá Gothic uốn cong nối trực tiếp vòng tròn hoa hồng vào 2 cạnh vòm nhọn phía trên!
      ctx.strokeStyle = darkRim;
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.18); ctx.lineTo(0, -r * 0.92);
      ctx.moveTo(-r * 0.95, 0); ctx.quadraticCurveTo(-r * 1.55, r * 0.15, -r * 1.95, r * 0.72);
      ctx.moveTo(r * 0.95, 0);  ctx.quadraticCurveTo(r * 1.55, r * 0.15, r * 1.95, r * 0.72);
      ctx.stroke();
      ctx.strokeStyle = metalCol;
      ctx.globalAlpha = 0.62;
      ctx.lineWidth = 1.05;
      ctx.stroke();
      ctx.globalAlpha = 1;

      // Vòng kính hoa hồng Gothic viền kim loại cổ
      ctx.fillStyle = bgTint;
      ctx.strokeStyle = darkRim;
      ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = metalCol;
      ctx.lineWidth = 1.45;
      ctx.stroke();

      ctx.strokeStyle = metalCol;
      ctx.globalAlpha = 0.42;
      ctx.lineWidth = 0.75;
      ctx.beginPath(); ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 1;

      // Huy hiệu khắc nổi kim loại tinh tế (tối giản sang trọng, 0 mắt chấm hoạt hình!)
      ctx.scale(r / 18, r / 18);
      ctx.fillStyle = metalCol;
      ctx.strokeStyle = metalCol;
      if (mode === "gryffindor") {
        // Khiên Gothic & chữ G / Thanh gươm mảnh
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(0, -8.5); ctx.lineTo(6.8, -5.5); ctx.lineTo(6.2, 2.5);
        ctx.quadraticCurveTo(0, 8.8, -6.2, 2.5); ctx.lineTo(-6.8, -5.5); ctx.closePath();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, -6.2); ctx.lineTo(0, 5.4);
        ctx.moveTo(-3.2, -2.0); ctx.lineTo(3.2, -2.0);
        ctx.stroke();
      } else if (mode === "slytherin") {
        // Hoa văn chữ S cổ điển thanh mảnh thuôn 2 đầu
        ctx.lineWidth = 1.65;
        ctx.beginPath();
        ctx.moveTo(4.6, -6.8);
        ctx.bezierCurveTo(-4.8, -9.2, -6.4, -2.0, 0, 0);
        ctx.bezierCurveTo(6.4, 2.0, 4.8, 9.2, -4.6, 6.8);
        ctx.stroke();
      } else if (mode === "ravenclaw") {
        // Đôi cánh đại bàng mở đối xứng thanh thoát
        ctx.beginPath();
        ctx.moveTo(0, -5.2);
        ctx.quadraticCurveTo(-5.5, -8.4, -10.5, -2.6);
        ctx.quadraticCurveTo(-5.5, 0.8, -2.4, 1.0);
        ctx.lineTo(-3.2, 7.2); ctx.lineTo(0, 5.0); ctx.lineTo(3.2, 7.2);
        ctx.lineTo(2.4, 1.0);
        ctx.quadraticCurveTo(5.5, 0.8, 10.5, -2.6);
        ctx.quadraticCurveTo(5.5, -8.4, 0, -5.2);
        ctx.closePath();
        ctx.fill();
      } else {
        // Biểu tượng Cúp Hufflepuff cổ điển thanh mảnh
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(-5.4, -5.8); ctx.lineTo(5.4, -5.8);
        ctx.quadraticCurveTo(4.8, 1.6, 0, 2.6);
        ctx.quadraticCurveTo(-4.8, 1.6, -5.4, -5.8);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath(); ctx.moveTo(0, 2.6); ctx.lineTo(0, 6.8); ctx.moveTo(-3.8, 7.2); ctx.lineTo(3.8, 7.2); ctx.stroke();
      }
      ctx.restore();
    };

    // ----- HELPER 10: Bệ Chậu Tưởng Ký / Hoa văn sàn khảm kim loại sang trọng (bỏ kiểu 16 nan hoa bánh xe đạp!) -----
    const drawCenterPedestalAndBeam = (magicRgb, coreCol, metalHex, rimAlpha = 0.72, beamAlpha = 0.24) => {
      ctx.save();
      ctx.translate(px, py);
      ctx.scale(1, pry / prx);

      // Hào quang ký ức tỏa mềm trên mặt sàn
      const penGlow = ctx.createRadialGradient(0, 0, 4, 0, 0, prx * 1.15);
      penGlow.addColorStop(0, `rgba(${magicRgb}, 0.44)`);
      penGlow.addColorStop(0.48, `rgba(${magicRgb}, 0.16)`);
      penGlow.addColorStop(1, `rgba(${magicRgb}, 0)`);
      ctx.fillStyle = penGlow;
      ctx.beginPath(); ctx.arc(0, 0, prx * 1.15, 0, Math.PI * 2); ctx.fill();

      // Vòng khảm đồng/bạc tinh tế 2 lớp mảnh giống sàn cẩm thạch Minas Tirith (không kẻ nan hoa thô!)
      ctx.strokeStyle = metalHex;
      ctx.globalAlpha = rimAlpha * 0.68;
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(0, 0, prx * 0.84, 0, Math.PI * 2); ctx.stroke();

      ctx.globalAlpha = rimAlpha * 0.36;
      ctx.lineWidth = 0.9;
      ctx.setLineDash([4, 6]);
      ctx.beginPath(); ctx.arc(0, 0, prx * 0.68, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);

      // 4 chấm kim cương nhỏ ở 4 phương Đông-Tây-Nam-Bắc
      ctx.fillStyle = coreCol;
      ctx.globalAlpha = rimAlpha * 0.85;
      [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5].forEach((a) => {
        ctx.beginPath(); ctx.arc(Math.cos(a) * prx * 0.76, Math.sin(a) * prx * 0.76, 1.8, 0, Math.PI * 2); ctx.fill();
      });
      ctx.restore();

      // Luồng sáng mềm từ sàn trung tâm hắt lên cụm quà 3D
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      ctx.beginPath();
      ctx.moveTo(px - prx * 0.62, py - 2);
      ctx.lineTo(px + prx * 0.62, py - 2);
      ctx.lineTo(cx + Math.min(w * 0.32, 195), fy * 0.26);
      ctx.lineTo(cx - Math.min(w * 0.32, 195), fy * 0.26);
      ctx.closePath();
      const penBeam = ctx.createLinearGradient(0, py, 0, fy * 0.26);
      penBeam.addColorStop(0, `rgba(${magicRgb}, ${beamAlpha.toFixed(2)})`);
      penBeam.addColorStop(0.45, `rgba(${magicRgb}, ${(beamAlpha * 0.34).toFixed(2)})`);
      penBeam.addColorStop(1, `rgba(${magicRgb}, 0)`);
      ctx.fillStyle = penBeam;
      ctx.fill();
      ctx.restore();

      // Viền ranh sàn ánh kim mảnh mờ 2 đầu
      const floorRim = ctx.createLinearGradient(0, 0, w, 0);
      floorRim.addColorStop(0, `rgba(${magicRgb}, 0.12)`);
      floorRim.addColorStop(0.5, `rgba(${magicRgb}, 0.56)`);
      floorRim.addColorStop(1, `rgba(${magicRgb}, 0.12)`);
      ctx.fillStyle = floorRim;
      ctx.fillRect(0, fy, w, 1.35);
    };

    // =========================================================================
    // NHÀ 1: GRYFFINDOR (dark) v155 — KIẾN TRÚC HOGWARTS HOÀNG HÔN CHI TIẾT CAO + PHƯỢNG HOÀNG FAWKES ĐƯỜNG CONG
    //        (3 tầng núi Cao nguyên · Siêu Lâu đài Hogwarts mái chóp cong, chòi treo bartizan, hành lang corbel,
    //         Đại Sảnh Đường 7 cửa sổ vòm tỏa quầng · Cầu Viaduct 7 nhịp + tàu 5972 · Phượng hoàng Fawkes đa lớp lông vũ
    //         · Nhà thuyền Boathouse & Mặt Hồ Đen phản chiếu dọc gợn sóng + Thuyền đèn lồng năm nhất)
    // =========================================================================
    if (houseId === "gryffindor") {
      drawStoneMasonry(
        0, 0, w, fy,
        [[0, "#150608"], [0.52, "#280C10"], [1, "#140507"]],
        "rgba(255,214,136,0.055)",
        "rgba(8,2,3,0.44)"
      );

      ctx.save();
      tracePointedArch(cx, archTop, archHW, fy, 0.42);
      ctx.save();
      ctx.clip();

      // 2A. Bầu trời hoàng hôn điện ảnh 6 mốc + Quầng nắng hổ phách mượt + Mây Cumulus viền vàng ngược sáng
      const skyG = ctx.createLinearGradient(0, archTop, 0, fy);
      skyG.addColorStop(0, "#090414");
      skyG.addColorStop(0.19, "#220D24");
      skyG.addColorStop(0.41, "#5C1D24");
      skyG.addColorStop(0.63, "#A84226");
      skyG.addColorStop(0.81, "#E58B3E");
      skyG.addColorStop(1, "#F9CE7A");
      ctx.fillStyle = skyG;
      ctx.fillRect(cx - archHW, archTop, archHW * 2, fy - archTop);

      const sunHalo = ctx.createRadialGradient(M.gSunX, M.gSunY, 6, M.gSunX, M.gSunY, Math.max(archHW * 1.15, 230));
      sunHalo.addColorStop(0, "rgba(255,250,214,0.86)");
      sunHalo.addColorStop(0.22, "rgba(255,202,104,0.48)");
      sunHalo.addColorStop(0.54, "rgba(212,84,42,0.18)");
      sunHalo.addColorStop(1, "rgba(140,32,28,0)");
      ctx.fillStyle = sunHalo;
      ctx.fillRect(cx - archHW, archTop, archHW * 2, fy - archTop);

      // Sao chạng vạng tinh tế phía đỉnh vòm
      let gSeed = 0x47525946;
      for (let i = 0; i < 38; i++) {
        gSeed = (gSeed * 1664525 + 1013904223) >>> 0;
        const sx = (cx - archHW) + ((gSeed % 1000) / 1000) * (archHW * 2);
        gSeed = (gSeed * 1664525 + 1013904223) >>> 0;
        const sy = archTop + 12 + ((gSeed % 1000) / 1000) * (fy * 0.28);
        ctx.fillStyle = i % 4 === 0 ? "rgba(255,248,210,0.82)" : "rgba(255,224,180,0.42)";
        ctx.beginPath(); ctx.arc(sx, sy, i % 5 === 0 ? 1.15 : 0.65, 0, Math.PI * 2); ctx.fill();
      }

      drawWzSoftWisps([
        [cx - archHW * 0.26, fy * 0.14, archHW * 0.48, 7.5, -0.04, 0.78],
        [cx + archHW * 0.26, fy * 0.16, archHW * 0.44, 7.0, 0.03, 0.72],
      ], "255,214,148", 0.22);

      const gCloudSc = Math.min(archHW / 185, 1.24);
      const gCloudOpt = {
        topCol: "#361726", midCol: "#7A2F2C", botCol: "#CE6B38",
        shadeCol: "rgba(26,10,18,0.42)", bounceCol: "rgba(255,196,102,0.46)",
        rimCol: "rgba(255,236,158,0.92)", glowRgb: "255,180,86", glowAlpha: 0.34,
        sunDir: -1, litFromBottom: true, alpha: 0.88,
      };
      drawWzPainterlyCloud(cx - archHW * 0.48, fy * 0.24, 1.04 * gCloudSc, { ...gCloudOpt, variant: 0 });
      drawWzPainterlyCloud(cx + archHW * 0.50, fy * 0.22, 0.96 * gCloudSc, { ...gCloudOpt, variant: 1 });
      drawWzPainterlyCloud(cx + archHW * 0.04, fy * 0.16, 0.74 * gCloudSc, { ...gCloudOpt, variant: 2, alpha: 0.72 });

      // 2B. Dãy núi Cao nguyên Scotland 3 tầng địa chất sáng/tối
      ctx.fillStyle = "rgba(96,40,46,0.58)";
      ctx.beginPath();
      ctx.moveTo(cx - archHW - 4, fy);
      [
        [-1.02, 0.62], [-0.72, 0.47], [-0.42, 0.56], [-0.14, 0.45],
        [0.18, 0.54], [0.50, 0.44], [0.80, 0.52], [1.02, 0.60],
      ].forEach(([xf, yf]) => ctx.lineTo(cx + archHW * xf, fy * yf));
      ctx.lineTo(cx + archHW + 4, fy);
      ctx.closePath(); ctx.fill();

      const gMtRidge = [
        [cx - archHW * 1.04, fy * 0.66],
        [cx - archHW * 0.78, fy * 0.54],
        [cx - archHW * 0.54, fy * 0.59],
        [cx - archHW * 0.30, fy * 0.52],
        [cx - archHW * 0.06, fy * 0.64],
        [cx + archHW * 0.28, fy * 0.55],
        [cx + archHW * 0.62, fy * 0.58],
        [cx + archHW * 0.86, fy * 0.50],
        [cx + archHW * 1.04, fy * 0.62],
      ];
      const midMtG = ctx.createLinearGradient(0, fy * 0.48, 0, fy * 0.88);
      midMtG.addColorStop(0, "#4E1F28");
      midMtG.addColorStop(0.55, "#2C0E16");
      midMtG.addColorStop(1, "#16060B");
      ctx.fillStyle = midMtG;
      ctx.beginPath();
      ctx.moveTo(cx - archHW * 1.04, fy);
      gMtRidge.forEach(([px0, py0]) => ctx.lineTo(px0, py0));
      ctx.lineTo(cx + archHW * 1.04, fy);
      ctx.closePath(); ctx.fill();

      [
        [[cx - archHW * 0.78, fy * 0.54], [cx - archHW * 1.02, fy * 0.66], [cx - archHW * 0.66, fy * 0.76]],
        [[cx - archHW * 0.30, fy * 0.52], [cx - archHW * 0.54, fy * 0.59], [cx - archHW * 0.24, fy * 0.74]],
        [[cx + archHW * 0.86, fy * 0.50], [cx + archHW * 0.62, fy * 0.58], [cx + archHW * 0.78, fy * 0.76]],
      ].forEach((tri) => {
        const fg = ctx.createLinearGradient(tri[0][0], tri[0][1], tri[2][0], tri[2][1]);
        fg.addColorStop(0, "rgba(248,154,82,0.44)");
        fg.addColorStop(0.62, "rgba(156,60,42,0.18)");
        fg.addColorStop(1, "rgba(44,14,22,0)");
        ctx.fillStyle = fg;
        ctx.beginPath(); ctx.moveTo(tri[0][0], tri[0][1]); ctx.lineTo(tri[1][0], tri[1][1]); ctx.lineTo(tri[2][0], tri[2][1]); ctx.closePath(); ctx.fill();
      });

      ctx.strokeStyle = "rgba(255,208,132,0.36)"; ctx.lineWidth = 0.95;
      ctx.beginPath();
      gMtRidge.forEach(([px0, py0], idx) => { if (idx === 0) ctx.moveTo(px0, py0); else ctx.lineTo(px0, py0); });
      ctx.stroke();

      // Sương chiều màu hổ phách tách núi xa khỏi quần thể Hogwarts
      drawWzSoftWisps([
        [cx - archHW * 0.34, fy * 0.69, archHW * 0.62, 28, 0, 0.95],
        [cx + archHW * 0.36, fy * 0.68, archHW * 0.58, 26, 0, 0.88],
      ], "255,190,108", 0.36);

      // 2C. SIÊU QUẦN THỂ LÂU ĐÀI HOGWARTS — KIẾN TRÚC GOTHIC ĐA TẦNG CHI TIẾT CỰC CAO!
      //     (Mái chóp cong nhẹ ở chân mái · Hành lang corbel lồi · Chòi treo bartizan · Mái dormer · Cửa sổ vòm nhọn tỏa sáng · Vách đá đa diện · Boathouse)
      ctx.save();
      const castleY0 = M.gCastleBaseY - 7 * M.gCastleSc;
      const cSc = M.gCastleSc * 1.07;
      ctx.translate(M.gCastleX, castleY0);
      ctx.scale(cSc, cSc);

      // Hàm vẽ 1 cửa sổ vòm nhọn Gothic phát sáng ấm kèm hào quang nhỏ
      const drawGlowingLancet = (wx, wy, ww, wh, glowR = 5.5, alpha = 0.95) => {
        if (glowR > 0) {
          const lg = ctx.createRadialGradient(wx, wy - wh * 0.45, 0.4, wx, wy - wh * 0.45, glowR);
          lg.addColorStop(0, `rgba(255,232,148,${(0.46 * alpha).toFixed(2)})`);
          lg.addColorStop(1, "rgba(255,156,54,0)");
          ctx.fillStyle = lg;
          ctx.beginPath(); ctx.arc(wx, wy - wh * 0.45, glowR, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = `rgba(255,240,178,${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.moveTo(wx - ww * 0.5, wy);
        ctx.lineTo(wx - ww * 0.5, wy - wh * 0.68);
        ctx.quadraticCurveTo(wx, wy - wh * 1.12, wx + ww * 0.5, wy - wh * 0.68);
        ctx.lineTo(wx + ww * 0.5, wy);
        ctx.closePath();
        ctx.fill();
      };

      // Hàm dựng tháp lâu đài Hogwarts chuẩn kiến trúc Scotland-Gothic (KHÔNG vẽ hình chữ nhật + tam giác cứng!)
      const drawHogwartsSpire = (cfg) => {
        const {
          x, baseY, w: tw, h: th, roofH,
          litCol = "#6B2B2E", midCol = "#2E1016", shadeCol = "#130509",
          roofLit = "#4A1B24", roofShade = "#110509",
          corbel = false, bartizans = 0, dormers = false, openGallery = false,
          winRows = 2, haze = 0,
        } = cfg;
        const topY = baseY - th;
        ctx.save();
        if (haze > 0) ctx.globalAlpha = 1 - haze;

        // 1. Thân tháp trụ với gradient trụ 3D mượt (cạnh trái bắt nắng hoàng hôn -> thân giữa -> bóng phải -> phản sáng trời mờ)
        const shaftG = ctx.createLinearGradient(x - tw * 0.5, 0, x + tw * 0.5, 0);
        shaftG.addColorStop(0, litCol);
        shaftG.addColorStop(0.28, midCol);
        shaftG.addColorStop(0.84, shadeCol);
        shaftG.addColorStop(1, "#220B13");
        ctx.fillStyle = shaftG;
        ctx.beginPath();
        ctx.moveTo(x - tw * 0.54, baseY);
        ctx.lineTo(x - tw * 0.49, topY);
        ctx.lineTo(x + tw * 0.49, topY);
        ctx.lineTo(x + tw * 0.54, baseY);
        ctx.closePath();
        ctx.fill();

        // Gờ chỉ đá ngang chia tầng trên thân tháp
        ctx.strokeStyle = "rgba(255,204,126,0.22)";
        ctx.lineWidth = 0.7;
        for (let st = 1; st <= 2; st++) {
          const sy = baseY - th * (st * 0.34);
          ctx.beginPath(); ctx.moveTo(x - tw * 0.51, sy); ctx.lineTo(x + tw * 0.51, sy); ctx.stroke();
        }

        // 2. Hành lang đá loe corbel / machicolation (đặc trưng tháp Hogwarts!)
        if (corbel) {
          const cH = 5.2;
          const cW = tw * 1.24;
          const cG = ctx.createLinearGradient(x - cW * 0.5, 0, x + cW * 0.5, 0);
          cG.addColorStop(0, litCol); cG.addColorStop(0.45, midCol); cG.addColorStop(1, shadeCol);
          ctx.fillStyle = cG;
          ctx.beginPath();
          ctx.moveTo(x - tw * 0.49, topY + 3.5);
          ctx.lineTo(x - cW * 0.5, topY + 0.5);
          ctx.lineTo(x - cW * 0.5, topY - cH);
          ctx.lineTo(x + cW * 0.5, topY - cH);
          ctx.lineTo(x + cW * 0.5, topY + 0.5);
          ctx.lineTo(x + tw * 0.49, topY + 3.5);
          ctx.closePath();
          ctx.fill();
          // Răng cưa / cột đỡ hành lang (machicolation brackets)
          ctx.fillStyle = "rgba(10,3,5,0.65)";
          const brN = Math.max(3, Math.round(cW / 4.2));
          for (let bi = 0; bi < brN; bi++) {
            const bx = x - cW * 0.44 + (bi + 0.5) * ((cW * 0.88) / brN);
            ctx.fillRect(bx - 0.8, topY - cH + 1.2, 1.6, 2.8);
          }
          ctx.strokeStyle = "rgba(255,216,138,0.48)";
          ctx.lineWidth = 0.75;
          ctx.beginPath(); ctx.moveTo(x - cW * 0.5, topY - cH); ctx.lineTo(x + cW * 0.15, topY - cH); ctx.stroke();
        }

        // Hành lang vòm mở trên đỉnh Tháp Thiên Văn (Astronomy Tower Observatory Gallery)
        const roofBaseY = corbel ? topY - 4.8 : topY;
        if (openGallery) {
          const gH = 7.5;
          ctx.fillStyle = "#1E0A10";
          ctx.fillRect(x - tw * 0.52, roofBaseY - gH, tw * 1.04, gH);
          // 3 vòm sáng hắt ánh đèn bên trong đài thiên văn
          [-tw * 0.28, 0, tw * 0.28].forEach((ox) => {
            drawGlowingLancet(x + ox, roofBaseY - 0.8, tw * 0.18, gH * 0.74, 4.2, 0.85);
          });
        }

        // 3. Mái chóp đá phiến cong mềm ở chân mái (Curved-eave Witch-Hat Spire — mềm mại thanh thoát như lâu đài thật!)
        const rBase = openGallery ? roofBaseY - 7.5 : roofBaseY;
        const rHalfW = tw * (corbel ? 0.68 : 0.62);
        const rTipY = rBase - roofH;

        const rShadeG = ctx.createLinearGradient(x - rHalfW, rBase, x + rHalfW, rBase);
        rShadeG.addColorStop(0, roofLit);
        rShadeG.addColorStop(0.36, midCol);
        rShadeG.addColorStop(1, roofShade);
        ctx.fillStyle = rShadeG;
        ctx.beginPath();
        ctx.moveTo(x - rHalfW, rBase + 1.2);
        ctx.quadraticCurveTo(x - rHalfW * 0.42, rBase - roofH * 0.34, x, rTipY);
        ctx.quadraticCurveTo(x + rHalfW * 0.42, rBase - roofH * 0.34, x + rHalfW, rBase + 1.2);
        ctx.quadraticCurveTo(x, rBase - 1.2, x - rHalfW, rBase + 1.2);
        ctx.closePath();
        ctx.fill();

        // Viền sáng hoàng hôn cong mềm bám dọc mép trái mái chóp + đỉnh kim thu sét & cờ đuôi nheo nhỏ
        ctx.strokeStyle = "rgba(255,220,142,0.68)";
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(x - rHalfW, rBase + 1.0);
        ctx.quadraticCurveTo(x - rHalfW * 0.42, rBase - roofH * 0.34, x, rTipY);
        ctx.lineTo(x, rTipY - 7.5);
        ctx.stroke();
        // Lá cờ nhỏ bay trong gió chiều trên đỉnh tháp lớn
        if (roofH >= 32) {
          ctx.fillStyle = "rgba(214,68,54,0.85)";
          ctx.beginPath();
          ctx.moveTo(x, rTipY - 7.2);
          ctx.quadraticCurveTo(x + 3.5, rTipY - 8.2, x + 6.2, rTipY - 6.6);
          ctx.quadraticCurveTo(x + 3.0, rTipY - 5.8, x, rTipY - 4.8);
          ctx.closePath(); ctx.fill();
        }

        // 4. Cửa sổ mái nhọn (Dormer spire) nhô ra duyên dáng trên sườn mái chóp
        if (dormers) {
          const dx0 = x - rHalfW * 0.34;
          const dy0 = rBase - roofH * 0.24;
          ctx.fillStyle = litCol;
          ctx.fillRect(dx0 - 2.4, dy0 - 4.5, 4.8, 5.2);
          ctx.beginPath(); ctx.moveTo(dx0 - 3.2, dy0 - 4.5); ctx.lineTo(dx0, dy0 - 11.2); ctx.lineTo(dx0 + 3.2, dy0 - 4.5); ctx.closePath(); ctx.fill();
          drawGlowingLancet(dx0, dy0 + 0.2, 2.0, 3.6, 3.2, 0.90);
        }

        // 5. Chòi tháp treo bên hông (Bartizan turrets — điểm nhận diện đắt giá của Hogwarts!)
        if (bartizans !== 0) {
          const sides = bartizans === 2 ? [-1, 1] : [bartizans];
          sides.forEach((sd) => {
            const bx = x + sd * (tw * 0.56);
            const by = topY + th * 0.24;
            const bw = Math.max(4.4, tw * 0.24);
            const bh = Math.min(18, th * 0.26);
            // Đế chòi thuôn nhọn (corbel cone) dính vào tường tháp
            ctx.fillStyle = sd < 0 ? litCol : shadeCol;
            ctx.beginPath();
            ctx.moveTo(bx - bw * 0.5, by); ctx.lineTo(bx + bw * 0.5, by); ctx.lineTo(bx - sd * bw * 0.3, by + 6.5); ctx.closePath();
            ctx.fill();
            ctx.fillRect(bx - bw * 0.5, by - bh, bw, bh);
            ctx.beginPath();
            ctx.moveTo(bx - bw * 0.68, by - bh);
            ctx.quadraticCurveTo(bx - bw * 0.25, by - bh - 4.5, bx, by - bh - 12.5);
            ctx.quadraticCurveTo(bx + bw * 0.25, by - bh - 4.5, bx + bw * 0.68, by - bh);
            ctx.closePath(); ctx.fill();
            drawGlowingLancet(bx, by - bh * 0.35, 1.5, 3.2, 2.8, 0.85);
          });
        }

        // 6. Các tầng cửa sổ vòm nhọn sáng ấm trên thân tháp
        if (winRows > 0 && haze < 0.25) {
          for (let r = 0; r < winRows; r++) {
            const wy = topY + 12 + r * Math.min(16, (th - 18) / Math.max(1, winRows));
            if (wy > baseY - 6) break;
            if (tw >= 18) {
              drawGlowingLancet(x - tw * 0.22, wy, 2.2, 4.6, 4.0, r % 2 === 0 ? 0.94 : 0.72);
              drawGlowingLancet(x + tw * 0.16, wy + 1.5, 2.0, 4.2, 3.6, r % 2 === 1 ? 0.92 : 0.68);
            } else {
              drawGlowingLancet(x - tw * 0.08, wy, 2.0, 4.2, 3.6, 0.86);
            }
          }
        }
        ctx.restore();
      };

      // --- 1. VÁCH ĐÁ BAZAN ĐA DIỆN & RỪNG THÔNG BÁM SƯỜN ĐÁ ---
      ctx.fillStyle = "#120509";
      ctx.beginPath();
      ctx.moveTo(-154, 58); ctx.lineTo(-128, 16); ctx.lineTo(-96, -1); ctx.lineTo(-58, -9);
      ctx.lineTo(-18, -13); ctx.lineTo(38, -10); ctx.lineTo(82, 2); ctx.lineTo(124, 18); ctx.lineTo(154, 58);
      ctx.closePath(); ctx.fill();
      [
        [[-96, -1], [-58, -9], [-44, 24], [-88, 34], "rgba(146,60,44,0.48)"],
        [[-58, -9], [-18, -13], [-6, 22], [-44, 24], "rgba(122,46,38,0.38)"],
        [[-18, -13], [22, -10], [10, 26], [-6, 22], "rgba(86,30,30,0.34)"],
        [[38, -10], [82, 2], [66, 36], [26, 22], "rgba(68,22,26,0.32)"],
      ].forEach(([p0, p1, p2, p3, col]) => {
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.lineTo(p3[0], p3[1]); ctx.closePath(); ctx.fill();
      });

      // Con đường bậc đá uốn lượn dọc sườn vách đá xuống Nhà Thuyền (Boathouse) bên phải!
      ctx.strokeStyle = "rgba(255,198,118,0.28)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(32, -4); ctx.bezierCurveTo(54, 6, 62, 18, 86, 28);
      ctx.stroke();

      // --- 2. CẦU ĐÁ VIADUCT 7 NHỊP VÒM NHỌN GOTHIC + ĐOÀN TÀU HOGWARTS EXPRESS ---
      ctx.fillStyle = "#260E15";
      ctx.fillRect(-152, 4.5, 88, 4.6);
      ctx.fillStyle = "rgba(255,206,128,0.48)";
      ctx.fillRect(-152, 4.5, 88, 0.9);
      for (let bi = 0; bi < 7; bi++) {
        const bx0 = -149 + bi * 12.2;
        ctx.fillStyle = "#15060B";
        ctx.fillRect(bx0, 9.1, 2.8, 42);
        // Vòm nhọn cầu Viaduct
        ctx.strokeStyle = "#2C1018"; ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(bx0 + 2.8, 17);
        ctx.quadraticCurveTo(bx0 + 7.5, 8.5, bx0 + 12.2, 17);
        ctx.stroke();
        if (bi % 2 === 1) {
          const brG = ctx.createRadialGradient(bx0 + 1.4, 3.2, 0.2, bx0 + 1.4, 3.2, 4.4);
          brG.addColorStop(0, "rgba(255,244,188,0.95)"); brG.addColorStop(1, "rgba(255,176,68,0)");
          ctx.fillStyle = brG; ctx.beginPath(); ctx.arc(bx0 + 1.4, 3.2, 4.4, 0, Math.PI * 2); ctx.fill();
        }
      }
      // Bóng đoàn tàu Hogwarts Express nhỏ tinh tế lướt trên Cầu Viaduct + dải khói cong mềm tan vào hoàng hôn
      const trGlow = ctx.createRadialGradient(-78, 2.6, 0.4, -72, 2.6, 11);
      trGlow.addColorStop(0, "rgba(255,250,214,0.86)"); trGlow.addColorStop(1, "rgba(255,196,88,0)");
      ctx.fillStyle = trGlow; ctx.beginPath(); ctx.arc(-74, 2.6, 11, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#3E0D14"; ctx.fillRect(-132, 1.4, 54, 3.0);
      ctx.fillStyle = "#FFE89E";
      for (let tx0 = -129; tx0 <= -84; tx0 += 5.5) ctx.fillRect(tx0, 2.1, 2.2, 1.1);
      const smkG = ctx.createLinearGradient(-80, 0, -144, -22);
      smkG.addColorStop(0, "rgba(255,238,200,0.52)"); smkG.addColorStop(0.55, "rgba(255,214,158,0.22)"); smkG.addColorStop(1, "rgba(255,200,140,0)");
      ctx.strokeStyle = smkG; ctx.lineWidth = 4.0;
      ctx.beginPath(); ctx.moveTo(-80, 0.2); ctx.bezierCurveTo(-96, -8, -118, -13, -144, -20); ctx.stroke();
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(-80, 0.2); ctx.bezierCurveTo(-98, -6, -116, -15, -138, -22); ctx.stroke();

      // --- 3. LỚP HẬU CẢNH LÂU ĐÀI (BELL TOWERS & OWLERY — PHỦ SƯƠNG NHẸ TẠO CHIỀU SÂU!) ---
      drawHogwartsSpire({ x: -50, baseY: -12, w: 12, h: 56, roofH: 26, litCol: "#56232A", midCol: "#2A0F17", shadeCol: "#18080E", corbel: false, winRows: 1, haze: 0.26 });
      drawHogwartsSpire({ x: -2,  baseY: -12, w: 14, h: 72, roofH: 34, litCol: "#5C262C", midCol: "#2C1018", shadeCol: "#17070D", corbel: true,  winRows: 2, haze: 0.22 });
      drawHogwartsSpire({ x: 24,  baseY: -10, w: 13, h: 64, roofH: 30, litCol: "#542128", midCol: "#280E16", shadeCol: "#16070C", corbel: false, winRows: 1, haze: 0.24 });

      // --- 4. TƯỜNG THÀNH RĂNG CƯA & HÀNH LANG VÒM SÂN TU VIỆN ---
      const wallG = ctx.createLinearGradient(-76, 0, 74, 0);
      wallG.addColorStop(0, "#542228"); wallG.addColorStop(0.42, "#2A0E15"); wallG.addColorStop(1, "#14060A");
      ctx.fillStyle = wallG;
      ctx.fillRect(-76, -24, 150, 26);
      for (let mx = -74; mx <= 70; mx += 5.5) {
        ctx.fillStyle = mx < -14 ? "#5E262B" : "#220B12";
        ctx.fillRect(mx, -27, 3.0, 3.0);
      }
      // Dãy vòm hành lang sân tu viện phát sáng dịu bên dưới tường thành
      for (let cx0 = -12; cx0 <= 44; cx0 += 8.5) {
        drawGlowingLancet(cx0, -5, 3.4, 7.2, 3.8, 0.70);
      }

      // --- 5. ĐẠI SẢNH ĐƯỜNG (GREAT HALL) VỚI TRỤ CHỐNG BAY, MÁI DỐC GOTHIC, ĐÈN LỒNG ĐỈNH & 7 CỬA SỔ VÒM RỰC SÁNG ---
      const ghBodyG = ctx.createLinearGradient(-68, 0, -8, 0);
      ghBodyG.addColorStop(0, "#62282C"); ghBodyG.addColorStop(0.45, "#2C1016"); ghBodyG.addColorStop(1, "#17070C");
      ctx.fillStyle = ghBodyG;
      ctx.fillRect(-68, -42, 58, 35);
      // Mái dốc Gothic cong nhẹ ở mép dưới + sống mái mạ ánh hoàng hôn
      ctx.fillStyle = "#18070C";
      ctx.beginPath();
      ctx.moveTo(-72, -41.5);
      ctx.quadraticCurveTo(-56, -49, -39, -62);
      ctx.quadraticCurveTo(-22, -49, -6, -41.5);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "rgba(255,216,138,0.62)"; ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.moveTo(-72, -41.5); ctx.quadraticCurveTo(-56, -49, -39, -62); ctx.stroke();
      // Tháp đèn lồng Gothic nhỏ vươn lên đỉnh mái Đại Sảnh Đường
      drawHogwartsSpire({ x: -39, baseY: -59, w: 6.2, h: 10, roofH: 13, litCol: "#6E2E30", midCol: "#341218", shadeCol: "#18070C", winRows: 1 });
      // 7 cửa sổ vòm cao Đại Sảnh Đường xen kẽ trụ chống đá nổi (buttresses)
      for (let wi = 0; wi < 7; wi++) {
        const wx = -62 + wi * 7.6;
        // Trụ chống đá mảnh giữa các ô cửa
        ctx.fillStyle = wi < 3 ? "#4E1E24" : "#220B11";
        ctx.fillRect(wx - 4.2, -41, 1.6, 32);
        drawGlowingLancet(wx, -15, 3.6, 17.5, 8.5, 0.96);
        // Thanh chia kính dọc tinh tế trong cửa sổ vòm
        ctx.strokeStyle = "rgba(42,14,16,0.55)"; ctx.lineWidth = 0.5;
        ctx.beginPath(); ctx.moveTo(wx, -15); ctx.lineTo(wx, -32); ctx.stroke();
      }

      // --- 6. CỤM THÁP TIỀN CẢNH HÙNG VĨ: THÁP TÂY · THÁP CHÍNH KHỔNG LỒ · THÁP GRYFFINDOR · THÁP THIÊN VĂN · THÁP ĐỒNG HỒ ---
      drawHogwartsSpire({ x: -80, baseY: -6,  w: 14, h: 58, roofH: 30, corbel: true,  bartizans: -1, dormers: false, winRows: 3 });
      drawHogwartsSpire({ x: -32, baseY: -10, w: 10, h: 66, roofH: 26, corbel: false, bartizans: 0,  dormers: false, winRows: 2 });
      drawHogwartsSpire({ x: -16, baseY: -12, w: 25, h: 96, roofH: 50, corbel: true,  bartizans: 2,  dormers: true,  winRows: 4 }); // Grand Staircase Tower
      drawHogwartsSpire({ x: 12,  baseY: -10, w: 18, h: 82, roofH: 40, corbel: true,  bartizans: 1,  dormers: true,  openGallery: true, winRows: 3 }); // Astronomy / Gryffindor Tower
      drawHogwartsSpire({ x: 34,  baseY: -8,  w: 15, h: 64, roofH: 32, corbel: true,  bartizans: 0,  dormers: false, winRows: 3 });
      drawHogwartsSpire({ x: 56,  baseY: -4,  w: 19, h: 58, roofH: 28, corbel: true,  bartizans: 0,  dormers: true,  winRows: 2 }); // Clock Tower
      drawHogwartsSpire({ x: 76,  baseY: 3,   w: 12, h: 42, roofH: 22, corbel: false, bartizans: 0,  dormers: false, winRows: 2 });

      // Mặt đồng hồ Gothic phát sáng tinh xảo trên Tháp Đồng Hồ (kèm 12 vạch giờ & kim thanh mảnh!)
      const clkX = 56, clkY = -41;
      const clkGlow = ctx.createRadialGradient(clkX, clkY, 1, clkX, clkY, 12);
      clkGlow.addColorStop(0, "rgba(255,242,178,0.74)"); clkGlow.addColorStop(1, "rgba(255,176,64,0)");
      ctx.fillStyle = clkGlow; ctx.beginPath(); ctx.arc(clkX, clkY, 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#FFECA6"; ctx.strokeStyle = "#4A1C1A"; ctx.lineWidth = 1.05;
      ctx.beginPath(); ctx.arc(clkX, clkY, 5.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "#3E1414"; ctx.lineWidth = 0.7;
      for (let ti = 0; ti < 8; ti++) {
        const a = (Math.PI * 2 * ti) / 8;
        ctx.beginPath(); ctx.moveTo(clkX + Math.cos(a) * 3.6, clkY + Math.sin(a) * 3.6); ctx.lineTo(clkX + Math.cos(a) * 4.8, clkY + Math.sin(a) * 4.8); ctx.stroke();
      }
      ctx.lineWidth = 0.95;
      ctx.beginPath(); ctx.moveTo(clkX, clkY); ctx.lineTo(clkX, clkY - 3.6); ctx.moveTo(clkX, clkY); ctx.lineTo(clkX + 2.8, clkY + 0.8); ctx.stroke();

      // Nhà Thuyền Hogwarts (Boathouse) nằm gọn ở chân vách đá sát mép Hồ Đen bên phải (#218)
      ctx.save();
      ctx.translate(88, 25);
      ctx.fillStyle = "#18070B";
      ctx.fillRect(-10, -8, 20, 11);
      ctx.beginPath(); ctx.moveTo(-12, -8); ctx.lineTo(0, -16); ctx.lineTo(12, -8); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "rgba(255,204,126,0.44)"; ctx.lineWidth = 0.75;
      ctx.beginPath(); ctx.moveTo(-12, -8); ctx.lineTo(0, -16); ctx.stroke();
      drawGlowingLancet(0, 2, 5.2, 7.0, 9.0, 0.92);
      ctx.restore();
      ctx.restore();

      // 2C-bis. PHƯỢNG HOÀNG FAWKES ĐỈNH CAO (STAG-PATRONUS LEVEL: 100% ĐƯỜNG CONG BÉZIER, LÔNG CÁNH XẾP LỚP, ĐUÔI LỤA LỬA PHÁT QUANG!)
      ctx.save();
      const fwX = M.gFawkesX;
      const fwY = M.gFawkesY;
      const fwSc = Math.min(unit * 0.98, 1.22);
      ctx.translate(fwX, fwY);
      ctx.scale(fwSc, fwSc);

      // 1. Quầng lửa Phượng Hoàng 3 lớp tỏa sáng ấm (screen blend)
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      const phAura = ctx.createRadialGradient(-2, -2, 2, -2, -2, 46);
      phAura.addColorStop(0, "rgba(255,244,186,0.72)");
      phAura.addColorStop(0.28, "rgba(255,156,54,0.38)");
      phAura.addColorStop(0.62, "rgba(220,62,32,0.14)");
      phAura.addColorStop(1, "rgba(220,62,32,0)");
      ctx.fillStyle = phAura;
      ctx.beginPath(); ctx.arc(-2, -2, 46, 0, Math.PI * 2); ctx.fill();

      // 2. Ba dải lông đuôi Phượng Hoàng uốn cong chữ S dài mềm mại + chóp lông hình giọt nước phát sáng!
      const tailPlumes = [
        { p0: [2, 3],   c1: [14, 14], c2: [24, 12], p1: [38, 26], lw: 2.2, col0: "#FFF2A6", col1: "#E84C24" },
        { p0: [1, 4],   c1: [10, 18], c2: [18, 24], p1: [30, 36], lw: 1.8, col0: "#FFD868", col1: "#D93A22" },
        { p0: [-1, 4],  c1: [4, 16],  c2: [10, 26], p1: [18, 38], lw: 1.4, col0: "#FFB848", col1: "#C4281C" },
      ];
      tailPlumes.forEach((tp) => {
        const tg = ctx.createLinearGradient(tp.p0[0], tp.p0[1], tp.p1[0], tp.p1[1]);
        tg.addColorStop(0, tp.col0);
        tg.addColorStop(0.6, tp.col1);
        tg.addColorStop(1, "rgba(255,214,92,0.85)");
        // Lớp glow mềm cho đuôi
        ctx.strokeStyle = "rgba(255,168,54,0.34)";
        ctx.lineWidth = tp.lw * 2.8;
        ctx.beginPath(); ctx.moveTo(tp.p0[0], tp.p0[1]); ctx.bezierCurveTo(tp.c1[0], tp.c1[1], tp.c2[0], tp.c2[1], tp.p1[0], tp.p1[1]); ctx.stroke();
        // Lõi lông đuôi sắc mượt
        ctx.strokeStyle = tg;
        ctx.lineWidth = tp.lw;
        ctx.beginPath(); ctx.moveTo(tp.p0[0], tp.p0[1]); ctx.bezierCurveTo(tp.c1[0], tp.c1[1], tp.c2[0], tp.c2[1], tp.p1[0], tp.p1[1]); ctx.stroke();
        // Chóp lông đuôi Phượng Hoàng hình giọt lửa nhỏ
        ctx.fillStyle = "#FFF4B2";
        ctx.beginPath(); ctx.ellipse(tp.p1[0], tp.p1[1], 2.4, 1.3, 0.72, 0, Math.PI * 2); ctx.fill();
      });
      ctx.restore();

      // 3. Cánh xa (cánh phải vươn cao phía sau — vẽ trước để tạo chiều sâu 3D!)
      const farWingG = ctx.createLinearGradient(2, -20, 22, -4);
      farWingG.addColorStop(0, "#FFE480");
      farWingG.addColorStop(0.50, "#E86424");
      farWingG.addColorStop(1, "#9E1E1A");
      ctx.fillStyle = farWingG;
      ctx.beginPath();
      ctx.moveTo(-2, -3);
      ctx.bezierCurveTo(4, -15, 14, -22, 26, -21);
      ctx.bezierCurveTo(21, -15, 16, -12, 23, -12);
      ctx.bezierCurveTo(17, -9, 12, -8, 18, -6);
      ctx.bezierCurveTo(11, -5, 6, -3, 2, 1);
      ctx.closePath();
      ctx.fill();

      // 4. Thân cong uy nghi + Cổ vươn cao + Đầu Phượng Hoàng & 3 mào lông vàng uốn mềm
      const bodyPhG = ctx.createRadialGradient(-5, -4, 1, -2, -1, 14);
      bodyPhG.addColorStop(0, "#FFF6BC");
      bodyPhG.addColorStop(0.48, "#F4942E");
      bodyPhG.addColorStop(1, "#B8241C");
      ctx.fillStyle = bodyPhG;
      ctx.beginPath();
      // Đỉnh đầu -> mỏ đại bàng cong mảnh -> cổ cong -> ức tròn -> thân thuôn về đuôi
      ctx.moveTo(-12.5, -10.8);
      ctx.bezierCurveTo(-15.2, -10.6, -17.4, -9.2, -18.4, -7.6); // Mỏ cong thanh thoát
      ctx.bezierCurveTo(-16.6, -7.8, -14.8, -7.8, -13.4, -7.2);
      ctx.bezierCurveTo(-11.8, -6.2, -10.8, -3.2, -9.4, -0.4);  // Cổ trước cong S
      ctx.bezierCurveTo(-7.6, 2.6, -3.4, 4.6, 2.8, 4.2);        // Ức & bụng cong mềm
      ctx.bezierCurveTo(0.8, 1.4, -1.6, -1.6, -4.4, -4.4);
      ctx.bezierCurveTo(-7.4, -7.2, -9.2, -10.6, -12.5, -10.8);
      ctx.closePath();
      ctx.fill();

      // 3 sợi mào lông vàng trên đỉnh đầu Phượng Hoàng uốn bay ra sau
      ctx.strokeStyle = "#FFF2A4"; ctx.lineWidth = 0.95;
      ctx.beginPath();
      ctx.moveTo(-12.0, -10.8); ctx.quadraticCurveTo(-8.4, -14.2, -5.0, -13.6);
      ctx.moveTo(-11.2, -10.2); ctx.quadraticCurveTo(-7.4, -12.4, -4.2, -11.4);
      ctx.stroke();

      // 5. Cánh gần (cánh trái sải rộng hùng tráng — 5 lông cánh sơ cấp uốn cong riêng biệt + viền sáng lửa!)
      const nearWingG = ctx.createLinearGradient(-4, -2, -28, -22);
      nearWingG.addColorStop(0, "#C4221C");
      nearWingG.addColorStop(0.45, "#F28628");
      nearWingG.addColorStop(0.82, "#FFE074");
      nearWingG.addColorStop(1, "#FFF9D2");
      ctx.fillStyle = nearWingG;
      ctx.beginPath();
      ctx.moveTo(-4, -1);
      ctx.bezierCurveTo(-12, -12, -22, -20, -34, -18); // Mép trước cánh cong mạnh
      ctx.bezierCurveTo(-28, -13, -24, -11, -31, -9.5); // Lông cánh sơ cấp 1
      ctx.bezierCurveTo(-24, -7.5, -20, -6.5, -26, -3.8); // Lông cánh sơ cấp 2
      ctx.bezierCurveTo(-19, -3.4, -15, -2.8, -20, 0.4);  // Lông cánh sơ cấp 3
      ctx.bezierCurveTo(-14, -0.2, -10, 0.2, -13.5, 3.2); // Lông cánh thứ cấp
      ctx.bezierCurveTo(-8, 2.2, -4, 1.8, 1.5, 3.2);
      ctx.closePath();
      ctx.fill();

      // Viền sáng vàng-trắng mảnh (screen blend) chạy dọc sống cánh & thân Phượng Hoàng tạo độ phát quang sống động!
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      ctx.strokeStyle = "rgba(255,248,196,0.92)";
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(-4, -1); ctx.bezierCurveTo(-12, -12, -22, -20, -34, -18);
      ctx.moveTo(-2, -3); ctx.bezierCurveTo(4, -15, 14, -22, 26, -21);
      ctx.moveTo(-12.5, -10.8); ctx.bezierCurveTo(-15.2, -10.6, -17.4, -9.2, -18.4, -7.6);
      ctx.stroke();
      ctx.restore();
      ctx.restore();

      // 2D. MẶT HỒ ĐEN PHẢN CHIẾU DỌC ÁNH ĐÈN ĐẠI SẢNH ĐƯỜNG & NHÀ THUYỀN + 3 THUYỀN NĂM NHẤT THANH MẢNH
      const lakeTopY = fy * 0.84;
      const bkLakeG = ctx.createLinearGradient(0, lakeTopY, 0, fy);
      bkLakeG.addColorStop(0, "#18080E");
      bkLakeG.addColorStop(0.36, "#3A161C");
      bkLakeG.addColorStop(0.76, "#240C12");
      bkLakeG.addColorStop(1, "#120408");
      ctx.fillStyle = bkLakeG;
      ctx.fillRect(cx - archHW, lakeTopY, archHW * 2, fy - lakeTopY);

      // Quầng phản chiếu ráng chiều rộng trên mặt nước
      const lakeRefG = ctx.createRadialGradient(cx - archHW * 0.08, lakeTopY + 8, 8, cx, lakeTopY + 18, archHW * 0.82);
      lakeRefG.addColorStop(0, "rgba(255,212,114,0.54)");
      lakeRefG.addColorStop(0.45, "rgba(224,108,48,0.22)");
      lakeRefG.addColorStop(1, "rgba(224,108,48,0)");
      ctx.fillStyle = lakeRefG;
      ctx.fillRect(cx - archHW, lakeTopY, archHW * 2, fy - lakeTopY);

      // Cột phản chiếu dọc gợn sóng khớp ĐÚNG vị trí Đại Sảnh Đường (trái), Tháp Chính (giữa) & Nhà Thuyền Boathouse (phải)!
      const lakeRefCols = [
        [M.gCastleX - 42 * cSc, 22, 0.44],
        [M.gCastleX - 16 * cSc, 14, 0.34],
        [M.gCastleX + 88 * cSc, 10, 0.48],
      ];
      lakeRefCols.forEach(([rxC, baseRw, baseA]) => {
        for (let ri = 0; ri < 7; ri++) {
          const tR = (ri + 0.5) / 7;
          const ry = lakeTopY + 2 + tR * (fy - lakeTopY - 5);
          const rw = baseRw * (0.55 + tR * 0.85) * (0.8 + 0.25 * Math.sin(ri * 2.1));
          const sx = Math.sin(ri * 3.1) * 3.5;
          ctx.strokeStyle = `rgba(255,226,142,${(baseA * (1 - tR * 0.55)).toFixed(2)})`;
          ctx.lineWidth = 1.05;
          ctx.beginPath(); ctx.moveTo(rxC + sx - rw * 0.5, ry); ctx.lineTo(rxC + sx + rw * 0.5, ry); ctx.stroke();
        }
      });

      // 3 Thuyền đèn lồng năm nhất (slender dark crescent hulls + delicate amber reflection) lướt trên mặt Hồ Đen
      [
        [cx - archHW * 0.30, fy * 0.918, 0.92],
        [cx + archHW * 0.04, fy * 0.946, 1.06],
        [cx + archHW * 0.32, fy * 0.908, 0.84],
      ].forEach(([bx, by, bs]) => {
        ctx.save(); ctx.translate(bx, by); ctx.scale(bs, bs);
        // Vệt sóng rẽ nước chữ V cực mảnh
        ctx.strokeStyle = "rgba(255,214,132,0.26)"; ctx.lineWidth = 0.7;
        ctx.beginPath(); ctx.moveTo(7, 0.4); ctx.lineTo(18, -1.6); ctx.moveTo(7, 1.2); ctx.lineTo(19, 3.2); ctx.stroke();
        // Thân thuyền cong thanh mảnh
        ctx.fillStyle = "#120408";
        ctx.beginPath();
        ctx.moveTo(-7.5, -0.6); ctx.quadraticCurveTo(0, 3.4, 7.5, -0.6); ctx.quadraticCurveTo(0, 0.5, -7.5, -0.6); ctx.closePath();
        ctx.fill();
        // Đèn lồng mũi thuyền + vệt phản chiếu xuống nước
        const lG = ctx.createRadialGradient(-6.2, -2.2, 0.2, -6.2, -2.2, 5.2);
        lG.addColorStop(0, "rgba(255,248,200,0.96)"); lG.addColorStop(1, "rgba(255,180,64,0)");
        ctx.fillStyle = lG; ctx.beginPath(); ctx.arc(-6.2, -2.2, 5.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#FFF8CC"; ctx.beginPath(); ctx.arc(-6.2, -2.2, 0.95, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "rgba(255,216,120,0.36)"; ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.moveTo(-6.2, 1.8); ctx.lineTo(-6.2, 5.4); ctx.stroke();
        ctx.restore();
      });

      // Lưới kính chì hình thoi cực nhẹ & khung mullions thanh mảnh sát rìa
      ctx.strokeStyle = "rgba(255,212,134,0.055)"; ctx.lineWidth = 0.7;
      for (let d = -fy; d < archHW * 2 + fy; d += 22) {
        ctx.beginPath();
        ctx.moveTo(cx - archHW + d, archTop); ctx.lineTo(cx - archHW + d - fy * 0.62, fy);
        ctx.moveTo(cx - archHW + d, archTop); ctx.lineTo(cx - archHW + d + fy * 0.62, fy);
        ctx.stroke();
      }
      ctx.strokeStyle = "rgba(26,8,10,0.48)"; ctx.lineWidth = 1.6;
      [cx - archHW * 0.72, cx + archHW * 0.72].forEach((mx) => {
        ctx.beginPath(); ctx.moveTo(mx, archTop + 34); ctx.lineTo(mx, fy); ctx.stroke();
      });
      ctx.strokeStyle = "rgba(240,192,76,0.22)"; ctx.lineWidth = 0.65;
      [cx - archHW * 0.72, cx + archHW * 0.72].forEach((mx) => {
        ctx.beginPath(); ctx.moveTo(mx, archTop + 34); ctx.lineTo(mx, fy); ctx.stroke();
      });

      drawWzFeatheredRays({
        srcX: M.gSunX, srcY: M.gSunY * 0.72,
        coreRgb: "255,244,200", midRgb: "255,186,86", edgeRgb: "204,72,44",
        alpha: 0.22, targets: [-0.28, -0.06, 0.16, 0.38], raySpread: 0.24,
      });

      drawWzSoftWisps([[cx, fy * 0.97, archHW * 0.95, 22, 0, 1]], "255,190,96", 0.20);
      ctx.restore();

      ctx.strokeStyle = "rgba(10,2,3,0.84)"; ctx.lineWidth = 6.0; ctx.stroke();
      ctx.strokeStyle = "rgba(238,192,76,0.68)"; ctx.lineWidth = 1.65; ctx.stroke();
      tracePointedArch(cx, archTop + 8, archHW - 8, fy, 0.42);
      ctx.strokeStyle = "rgba(238,192,76,0.38)"; ctx.lineWidth = 0.85; ctx.stroke();
      ctx.restore();

      drawApexHouseCrest(cx, archTop, Math.min(14.5, fy * 0.048), "gryffindor");

      ctx.fillStyle = "#1E090C";
      ctx.fillRect(0, 0, pilW, fy); ctx.fillRect(w - pilW, 0, pilW, fy);
      ctx.fillStyle = "rgba(255,214,126,0.20)";
      ctx.fillRect(pilW - 2, 0, 2, fy); ctx.fillRect(w - pilW, 0, 2, fy);
      ctx.fillStyle = "#ECC048"; ctx.globalAlpha = 0.55;
      ctx.fillRect(0, 24, pilW, 2); ctx.fillRect(w - pilW, 24, pilW, 2);
      ctx.fillRect(0, fy - 14, pilW, 2); ctx.fillRect(w - pilW, fy - 14, pilW, 2);
      ctx.globalAlpha = 1;

      if (w >= 330) {
        drawHouseBanner(banOff, 14, banW, banH, "#9E1C22", "#F2C44C", "#ECC048");
        drawHouseBanner(w - banOff, 14, banW, banH, "#9E1C22", "#F2C44C", "#ECC048");
      }
      drawWallSconce(M.gTorchL[0], M.gTorchL[1], 0.92 * unit, "#FFFBE0", "#FF9A2E", "255,172,54", "#3E261A");
      drawWallSconce(M.gTorchR[0], M.gTorchR[1], 0.92 * unit, "#FFFBE0", "#FF9A2E", "255,172,54", "#3E261A");

      // 8 cây Nến Bay thanh mảnh vòng cung 2 bên (chừa thoáng chính giữa khoe trọn Lâu đài & Phượng Hoàng!)
      M.gCandles.forEach(([ccx, ccy, csc]) => {
        ctx.save(); ctx.translate(ccx, ccy); ctx.scale(csc, csc);
        const cg = ctx.createRadialGradient(0, -9, 0.6, 0, -9, 15);
        cg.addColorStop(0, "rgba(255,248,204,0.68)"); cg.addColorStop(0.36, "rgba(255,186,74,0.24)"); cg.addColorStop(1, "rgba(255,140,42,0)");
        ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(0, -9, 15, 0, Math.PI * 2); ctx.fill();
        const waxG = ctx.createLinearGradient(-1.8, 0, 1.8, 0);
        waxG.addColorStop(0, "#C9AE7E"); waxG.addColorStop(0.45, "#FFF5DC"); waxG.addColorStop(1, "#9B7B4A");
        ctx.fillStyle = waxG;
        ctx.beginPath(); ctx.roundRect(-1.7, -5.2, 3.4, 14.5, 1.0); ctx.fill();
        ctx.fillStyle = "#FFA432";
        ctx.beginPath();
        ctx.moveTo(0, -12.4); ctx.bezierCurveTo(2.1, -9.4, 2.0, -5.8, 0, -5.5); ctx.bezierCurveTo(-2.0, -5.8, -2.1, -9.4, 0, -12.4); ctx.fill();
        ctx.fillStyle = "#FFFEEB"; ctx.beginPath(); ctx.arc(0, -8.0, 1.0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      });

      const gVig = ctx.createRadialGradient(cx, fy * 0.48, 30, cx, fy * 0.50, Math.max(w * 0.65, fy * 0.78));
      gVig.addColorStop(0, "rgba(0,0,0,0)"); gVig.addColorStop(0.65, "rgba(14,4,6,0.12)"); gVig.addColorStop(1, "rgba(8,2,3,0.56)");
      ctx.fillStyle = gVig; ctx.fillRect(0, 0, w, fy);

      ctx.save(); ctx.beginPath(); ctx.rect(0, fy, w, fh); ctx.clip();
      const flG = ctx.createLinearGradient(0, fy, 0, h);
      flG.addColorStop(0, "#140608"); flG.addColorStop(0.48, "#290E12"); flG.addColorStop(1, "#0E0406");
      ctx.fillStyle = flG; ctx.fillRect(0, fy, w, fh);
      ctx.strokeStyle = "rgba(255,214,132,0.09)"; ctx.lineWidth = 1;
      const vpY = fy - fh * 1.7;
      for (let i = -5; i <= 5; i++) {
        const bx = cx + i * (w / 5.4);
        const tx = cx + (bx - cx) * ((fy - vpY) / (h - vpY));
        ctx.beginPath(); ctx.moveTo(tx, fy); ctx.lineTo(bx, h); ctx.stroke();
      }
      [0.32, 0.66].forEach((r) => {
        ctx.beginPath(); ctx.moveTo(0, fy + fh * r); ctx.lineTo(w, fy + fh * r); ctx.stroke();
      });
      ctx.beginPath();
      ctx.moveTo(cx - prx * 0.74, fy); ctx.lineTo(cx + prx * 0.74, fy); ctx.lineTo(cx + prx * 1.12, h); ctx.lineTo(cx - prx * 1.12, h); ctx.closePath();
      const rugG = ctx.createLinearGradient(0, fy, 0, h);
      rugG.addColorStop(0, "rgba(116,18,24,0.85)"); rugG.addColorStop(1, "rgba(74,10,14,0.92)");
      ctx.fillStyle = rugG; ctx.fill();
      ctx.strokeStyle = "rgba(238,192,76,0.58)"; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.restore();

      drawCenterPedestalAndBeam("255,204,96", "rgba(255,250,224,0.94)", "#ECC048", 0.88, 0.28);

      return _storeCabinetBgCache(cacheKey, c);
    }

    // =========================================================================
    // NHÀ 2: SLYTHERIN (emerald) v156 — HẦM ĐÁ NGẦM ĐÁY HỒ ĐEN & THÁNH ĐIỆN PHÒNG CHỨA BÍ MẬT
    // =========================================================================
    if (houseId === "slytherin") {
      drawStoneMasonry(
        0, 0, w, fy,
        [[0, "#040E09"], [0.55, "#0A1E15"], [1, "#040D08"]],
        "rgba(162,226,196,0.055)",
        "rgba(2,7,4,0.52)"
      );

      const mainHW = M.sMainHW;
      const sideHW = M.sSideHW;
      const sideGap = M.sSideGap;

      const traceTaperedSpline = (pts, widths, closedHead = false) => {
        if (pts.length < 2) return;
        const leftPts = [];
        const rightPts = [];
        const n = pts.length;
        for (let i = 0; i < n; i++) {
          const prev = pts[Math.max(0, i - 1)];
          const next = pts[Math.min(n - 1, i + 1)];
          let tx = next[0] - prev[0];
          let ty = next[1] - prev[1];
          const len = Math.hypot(tx, ty) || 1;
          tx /= len; ty /= len;
          const nx = -ty, ny = tx;
          const hw = widths[i] * 0.5;
          leftPts.push([pts[i][0] + nx * hw, pts[i][1] + ny * hw]);
          rightPts.push([pts[i][0] - nx * hw, pts[i][1] - ny * hw]);
        }
        ctx.beginPath();
        ctx.moveTo(leftPts[0][0], leftPts[0][1]);
        for (let i = 1; i < n - 1; i++) {
          const mx = (leftPts[i][0] + leftPts[i + 1][0]) * 0.5;
          const my = (leftPts[i][1] + leftPts[i + 1][1]) * 0.5;
          ctx.quadraticCurveTo(leftPts[i][0], leftPts[i][1], mx, my);
        }
        ctx.lineTo(leftPts[n - 1][0], leftPts[n - 1][1]);
        if (closedHead) {
          ctx.lineTo(rightPts[n - 1][0], rightPts[n - 1][1]);
        } else {
          ctx.quadraticCurveTo(pts[n - 1][0], pts[n - 1][1], rightPts[n - 1][0], rightPts[n - 1][1]);
        }
        for (let i = n - 2; i >= 1; i--) {
          const mx = (rightPts[i][0] + rightPts[i - 1][0]) * 0.5;
          const my = (rightPts[i][1] + rightPts[i - 1][1]) * 0.5;
          ctx.quadraticCurveTo(rightPts[i][0], rightPts[i][1], mx, my);
        }
        ctx.lineTo(rightPts[0][0], rightPts[0][1]);
        ctx.closePath();
      };

      const sampleCubic = (p0, c1, c2, p1, steps) => {
        const out = [];
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const it = 1 - t;
          const x = it * it * it * p0[0] + 3 * it * it * t * c1[0] + 3 * it * t * t * c2[0] + t * t * t * p1[0];
          const y = it * it * it * p0[1] + 3 * it * it * t * c1[1] + 3 * it * t * t * c2[1] + t * t * t * p1[1];
          out.push([x, y]);
        }
        return out;
      };

      const drawUnderwaterLakeContent = (clipX0, clipW, isMainArch = true) => {
        const localCx = clipX0 + clipW * 0.5;

        const lakeG = ctx.createLinearGradient(0, archTop, 0, fy);
        lakeG.addColorStop(0, "#2E926E");
        lakeG.addColorStop(0.13, "#18644B");
        lakeG.addColorStop(0.36, "#0B3D2D");
        lakeG.addColorStop(0.66, "#05231A");
        lakeG.addColorStop(0.89, "#03130E");
        lakeG.addColorStop(1, "#020A07");
        ctx.fillStyle = lakeG;
        ctx.fillRect(clipX0, archTop, clipW, fy - archTop);

        const surfG = ctx.createRadialGradient(M.sSunX, M.sSurfaceY, 6, M.sSunX, M.sSurfaceY, Math.max(archHW * 1.08, 215));
        surfG.addColorStop(0, "rgba(222,255,240,0.78)");
        surfG.addColorStop(0.22, "rgba(112,238,184,0.40)");
        surfG.addColorStop(0.56, "rgba(28,138,94,0.14)");
        surfG.addColorStop(1, "rgba(6,32,22,0)");
        ctx.fillStyle = surfG;
        ctx.fillRect(clipX0, archTop, clipW, fy * 0.62);

        for (let r = 0; r < 6; r++) {
          const ry = archTop + 10 + r * 7.2;
          ctx.strokeStyle = `rgba(212,255,238,${(0.34 - r * 0.045).toFixed(3)})`;
          ctx.lineWidth = Math.max(0.6, 1.5 - r * 0.18);
          ctx.beginPath();
          ctx.moveTo(clipX0, ry);
          ctx.bezierCurveTo(clipX0 + clipW * 0.30, ry - 4.0, clipX0 + clipW * 0.68, ry + 4.0, clipX0 + clipW, ry - 1.0);
          ctx.stroke();
        }

        if (isMainArch) {
          ctx.save();
          ctx.translate(cx - mainHW * 0.36, archTop + 20);
          ctx.scale(unit * 0.78, unit * 0.78);
          ctx.globalAlpha = 0.36;
          ctx.fillStyle = "#042016";
          ctx.beginPath();
          ctx.moveTo(-36, 0); ctx.bezierCurveTo(-20, 10, 18, 10, 38, -1);
          ctx.lineTo(28, -5); ctx.lineTo(-28, -5); ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = "rgba(8,40,28,0.65)"; ctx.lineWidth = 1.15;
          ctx.setLineDash([2.4, 2.2]);
          ctx.beginPath(); ctx.moveTo(-18, 5); ctx.bezierCurveTo(-24, 28, -16, 48, -22, 74); ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }

        ctx.fillStyle = "rgba(6,40,28,0.62)";
        ctx.beginPath();
        ctx.moveTo(clipX0 - 4, fy);
        ctx.lineTo(clipX0 - 4, fy * 0.58);
        ctx.lineTo(clipX0 + clipW * 0.18, fy * 0.46);
        ctx.lineTo(clipX0 + clipW * 0.42, fy * 0.60);
        ctx.lineTo(clipX0 + clipW * 0.70, fy * 0.45);
        ctx.lineTo(clipX0 + clipW + 4, fy * 0.57);
        ctx.lineTo(clipX0 + clipW + 4, fy);
        ctx.closePath(); ctx.fill();

        if (isMainArch) {
          // Mực Khổng Lồ Hồ Đen (Tapered Splines)
          ctx.save();
          ctx.translate(M.sSquidX, M.sSquidY);
          ctx.scale(unit * 0.94, unit * 0.94);
          const tentacleCfgs = [
            { p0: [6, -5],  c1: [-16, -20], c2: [-40, -6],  p1: [-68, -14], w0: 3.4, w1: 0.4, a: 0.56, club: true },
            { p0: [5, -2],  c1: [-18, -8],  c2: [-42, 6],   p1: [-72, 2],   w0: 3.2, w1: 0.4, a: 0.54, club: true },
            { p0: [6, -7],  c1: [-12, -24], c2: [-30, -18], p1: [-50, -24], w0: 2.8, w1: 0.25, a: 0.42 },
            { p0: [5, 0],   c1: [-12, 8],   c2: [-32, 20],  p1: [-54, 24],  w0: 2.9, w1: 0.25, a: 0.50 },
            { p0: [7, 2],   c1: [-4, 15],   c2: [-20, 28],  p1: [-38, 38],  w0: 2.5, w1: 0.2,  a: 0.46 },
            { p0: [10, 2],  c1: [4, 16],    c2: [-4, 30],   p1: [-14, 44],  w0: 2.2, w1: 0.2,  a: 0.40 },
            { p0: [13, 1],  c1: [12, 14],   c2: [14, 26],   p1: [8, 38],    w0: 1.9, w1: 0.2,  a: 0.34 },
          ];
          tentacleCfgs.forEach((tc) => {
            const pts = sampleCubic(tc.p0, tc.c1, tc.c2, tc.p1, 14);
            const ws = pts.map((_, idx) => {
              const u = idx / (pts.length - 1);
              let ww = tc.w0 * Math.pow(1 - u, 1.25) + tc.w1;
              if (tc.club && u > 0.80 && u < 0.96) ww += Math.sin(((u - 0.80) / 0.16) * Math.PI) * 1.4;
              return ww;
            });
            const tg = ctx.createLinearGradient(tc.p0[0], tc.p0[1], tc.p1[0], tc.p1[1]);
            tg.addColorStop(0, `rgba(5,32,22,${(tc.a + 0.22).toFixed(2)})`);
            tg.addColorStop(0.65, `rgba(8,46,34,${tc.a.toFixed(2)})`);
            tg.addColorStop(1, "rgba(10,58,42,0.06)");
            ctx.fillStyle = tg;
            traceTaperedSpline(pts, ws, false);
            ctx.fill();
          });

          const mantG = ctx.createLinearGradient(6, -24, 44, -2);
          mantG.addColorStop(0, "rgba(22,94,68,0.72)");
          mantG.addColorStop(0.50, "rgba(7,38,27,0.78)");
          mantG.addColorStop(1, "rgba(4,22,16,0.84)");
          ctx.fillStyle = mantG;
          ctx.beginPath();
          ctx.moveTo(28, -21); ctx.bezierCurveTo(38, -28, 48, -26, 52, -19); ctx.bezierCurveTo(46, -12, 38, -9, 28, -11); ctx.closePath(); ctx.fill();
          ctx.beginPath();
          ctx.moveTo(4, -5); ctx.bezierCurveTo(10, -14, 24, -22, 46, -19); ctx.bezierCurveTo(36, -8, 22, -2, 8, 2); ctx.bezierCurveTo(3, 1, 2, -2, 4, -5); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = "rgba(176,250,218,0.44)"; ctx.lineWidth = 1.05;
          ctx.beginPath(); ctx.moveTo(6, -7); ctx.bezierCurveTo(14, -15, 28, -22, 48, -19); ctx.stroke();
          ctx.restore();

          drawWzSoftWisps([[M.sSquidX - 10, M.sSquidY + 4, mainHW * 0.56, 28, -0.06, 0.65]], "36,136,98", 0.22);

          // Thánh điện Phòng Chứa Bí Mật chìm dưới đáy hồ + Cửa khóa 7 rắn + Đài Tinh Thể Ngọc Lục Bảo
          ctx.save();
          const ruinX = M.sBrazierX;
          const ruinBaseY = fy * 0.86;
          const ruinSc = unit * 0.94;
          ctx.translate(ruinX, ruinBaseY);
          ctx.scale(ruinSc, ruinSc);

          ctx.save();
          ctx.translate(0, -34);
          const vaultG = ctx.createRadialGradient(0, 0, 4, 0, 0, 26);
          vaultG.addColorStop(0, "rgba(16,66,48,0.58)"); vaultG.addColorStop(0.75, "rgba(6,28,20,0.72)"); vaultG.addColorStop(1, "rgba(4,20,14,0)");
          ctx.fillStyle = vaultG; ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = "rgba(148,238,196,0.34)"; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.arc(0, 0, 20, 0, Math.PI * 2); ctx.stroke();
          ctx.strokeStyle = "rgba(148,238,196,0.22)"; ctx.lineWidth = 0.8;
          ctx.beginPath(); ctx.arc(0, 0, 14.5, 0, Math.PI * 2); ctx.stroke();
          for (let k = 0; k < 7; k++) {
            const a = (Math.PI * 2 * k) / 7 - Math.PI * 0.5;
            ctx.beginPath(); ctx.moveTo(Math.cos(a) * 14.5, Math.sin(a) * 14.5); ctx.lineTo(Math.cos(a) * 20, Math.sin(a) * 20); ctx.stroke();
          }
          ctx.restore();

          [[-32, -62, 11, 74], [21, -54, 11, 66]].forEach(([px0, py0, pw, ph]) => {
            const colG = ctx.createLinearGradient(px0, 0, px0 + pw, 0);
            colG.addColorStop(0, "#051B13"); colG.addColorStop(0.55, "#0B3325"); colG.addColorStop(1, "#1C6B4E");
            ctx.fillStyle = colG; ctx.fillRect(px0, py0, pw, ph);
            ctx.strokeStyle = "rgba(3,14,10,0.55)"; ctx.lineWidth = 0.8;
            ctx.beginPath();
            ctx.moveTo(px0 + pw * 0.35, py0 + 3); ctx.lineTo(px0 + pw * 0.35, py0 + ph);
            ctx.moveTo(px0 + pw * 0.68, py0 + 3); ctx.lineTo(px0 + pw * 0.68, py0 + ph);
            ctx.stroke();
            ctx.fillStyle = "#175C43"; ctx.fillRect(px0 - 2.5, py0 - 3.5, pw + 5, 4);
            ctx.strokeStyle = "rgba(176,248,216,0.44)"; ctx.lineWidth = 0.85;
            ctx.beginPath(); ctx.moveTo(px0 - 2.5, py0 - 3.5); ctx.lineTo(px0 + pw + 2.5, py0 - 3.5); ctx.stroke();
          });

          ctx.fillStyle = "#08291E";
          ctx.beginPath(); ctx.moveTo(-22, -62); ctx.quadraticCurveTo(-8, -82, 4, -76); ctx.lineTo(2, -68); ctx.quadraticCurveTo(-8, -73, -19, -56); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = "rgba(176,248,216,0.38)"; ctx.lineWidth = 0.9;
          ctx.beginPath(); ctx.moveTo(-22, -62); ctx.quadraticCurveTo(-8, -82, 4, -76); ctx.stroke();

          ctx.save(); ctx.translate(0, -10);
          ctx.fillStyle = "#072218"; ctx.strokeStyle = "rgba(154,238,200,0.36)"; ctx.lineWidth = 0.9;
          ctx.beginPath(); ctx.moveTo(-9, 14); ctx.lineTo(-5, -2); ctx.lineTo(5, -2); ctx.lineTo(9, 14); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.save(); ctx.globalCompositeOperation = "screen";
          const brHalo = ctx.createRadialGradient(0, -11, 2, 0, -11, 34);
          brHalo.addColorStop(0, "rgba(220,255,238,0.88)"); brHalo.addColorStop(0.28, "rgba(74,238,166,0.46)"); brHalo.addColorStop(0.65, "rgba(22,138,88,0.14)"); brHalo.addColorStop(1, "rgba(22,138,88,0)");
          ctx.fillStyle = brHalo; ctx.beginPath(); ctx.arc(0, -11, 34, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
          [[-4, -10, -0.25, "#36D88C"], [0, -18, 0.02, "#B8FFE0"], [4.5, -11, 0.28, "#28BC76"]].forEach(([ox, hy0, rot, col]) => {
            ctx.save(); ctx.translate(ox, -2); ctx.rotate(rot); ctx.fillStyle = col;
            ctx.beginPath(); ctx.moveTo(-2.4, 0); ctx.lineTo(-1.8, hy0 * 0.72); ctx.lineTo(0, hy0); ctx.lineTo(1.8, hy0 * 0.72); ctx.lineTo(2.4, 0); ctx.closePath(); ctx.fill();
            ctx.restore();
          });
          ctx.restore();
          ctx.restore();

          // TỬ XÀ BASILISK UỐN LƯỢN 100% ĐƯỜNG CONG BÉZIER CHUẨN TỶ LỆ
          ctx.save();
          ctx.translate(M.sBasiliskX, M.sBasiliskY);
          ctx.scale(unit * 1.02, unit * 1.02);

          ctx.save(); ctx.globalCompositeOperation = "screen";
          const bAura = ctx.createRadialGradient(-4, -12, 4, -4, -12, 58);
          bAura.addColorStop(0, "rgba(154,248,204,0.34)"); bAura.addColorStop(0.45, "rgba(48,186,126,0.16)"); bAura.addColorStop(1, "rgba(18,96,62,0)");
          ctx.fillStyle = bAura; ctx.beginPath(); ctx.arc(-4, -12, 58, 0, Math.PI * 2); ctx.fill();
          ctx.restore();

          const segTail = sampleCubic([52, 24],  [42, 34],  [24, 30],  [14, 18], 14);
          const segMid  = sampleCubic([14, 18],  [4, 6],    [28, -4],  [24, -20], 14);
          const segNeck = sampleCubic([24, -20], [20, -34], [-4, -36], [-16, -24], 14);
          const spinePts = [...segTail, ...segMid.slice(1), ...segNeck.slice(1)];
          const totalPts = spinePts.length;
          const spineWidths = spinePts.map((_, idx) => {
            const u = idx / (totalPts - 1);
            if (u < 0.55) return 1.0 + Math.pow(u / 0.55, 0.78) * 10.2;
            const t2 = (u - 0.55) / 0.45;
            return 11.2 - Math.sin(t2 * Math.PI * 0.5) * 4.4;
          });

          const bodySnkG = ctx.createLinearGradient(-22, -38, 46, 32);
          bodySnkG.addColorStop(0, "#247A58"); bodySnkG.addColorStop(0.32, "#134C36"); bodySnkG.addColorStop(0.70, "#092D20"); bodySnkG.addColorStop(1, "#04160F");
          traceTaperedSpline(spinePts, spineWidths, true);
          ctx.fillStyle = bodySnkG;
          ctx.fill();

          ctx.save();
          traceTaperedSpline(spinePts, spineWidths, true);
          ctx.clip();
          ctx.strokeStyle = "rgba(182,252,222,0.58)"; ctx.lineWidth = 2.6;
          ctx.beginPath();
          for (let i = 4; i < totalPts; i++) {
            const p = spinePts[i];
            if (i === 4) ctx.moveTo(p[0] - 2.0, p[1] - 2.6); else ctx.lineTo(p[0] - 2.0, p[1] - 2.6);
          }
          ctx.stroke();

          ctx.strokeStyle = "rgba(142,232,190,0.22)"; ctx.lineWidth = 0.75;
          for (let i = 10; i < totalPts - 2; i += 3) {
            const p = spinePts[i];
            const prev = spinePts[i - 1], next = spinePts[i + 1];
            let tx = next[0] - prev[0], ty = next[1] - prev[1];
            const len = Math.hypot(tx, ty) || 1;
            const nx = -ty / len, ny = tx / len;
            const r = spineWidths[i] * 0.44;
            ctx.beginPath();
            ctx.moveTo(p[0] - nx * r, p[1] - ny * r);
            ctx.quadraticCurveTo(p[0] + (tx / len) * 2.2, p[1] + (ty / len) * 2.2, p[0] + nx * r, p[1] + ny * r);
            ctx.stroke();
          }
          ctx.restore();

          traceTaperedSpline(spinePts, spineWidths, true);
          ctx.strokeStyle = "rgba(176,246,216,0.40)"; ctx.lineWidth = 0.85; ctx.stroke();

          // Đầu Tử xà Basilisk điêu khắc Bézier mềm
          ctx.save();
          ctx.translate(-16, -24);
          ctx.rotate(-0.22);
          ctx.fillStyle = "#124230"; ctx.strokeStyle = "rgba(176,246,216,0.48)"; ctx.lineWidth = 0.75;
          ctx.beginPath(); ctx.moveTo(1.5, -3.5); ctx.quadraticCurveTo(7.5, -8.5, 13.5, -7.2); ctx.quadraticCurveTo(8.5, -4.2, 3.2, -1.5); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(2.5, -1.2); ctx.quadraticCurveTo(8.2, -4.2, 13.2, -2.0); ctx.quadraticCurveTo(8.2, -0.5, 3.5, 0.8); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.fillStyle = "#08241A";
          ctx.beginPath(); ctx.moveTo(2.0, 2.6); ctx.bezierCurveTo(-3.5, 4.2, -10.5, 4.8, -14.8, 3.2); ctx.bezierCurveTo(-11.0, 2.2, -5.5, 1.4, 0.5, 0.6); ctx.closePath(); ctx.fill();
          ctx.fillStyle = "#EBF7F2";
          ctx.beginPath(); ctx.moveTo(-11.6, 0.6); ctx.quadraticCurveTo(-12.2, 2.6, -11.0, 3.3); ctx.quadraticCurveTo(-10.5, 2.0, -10.2, 0.6); ctx.closePath(); ctx.fill();
          const headG = ctx.createLinearGradient(-16, -5, 4, 3);
          headG.addColorStop(0, "#2A8A64"); headG.addColorStop(0.55, "#114431"); headG.addColorStop(1, "#072017");
          ctx.fillStyle = headG;
          ctx.beginPath();
          ctx.moveTo(3.5, -2.5); ctx.bezierCurveTo(-1.0, -6.2, -7.5, -5.8, -13.2, -3.2);
          ctx.bezierCurveTo(-16.2, -1.8, -17.6, -0.2, -16.8, 1.0);
          ctx.bezierCurveTo(-13.2, 1.4, -7.2, 1.2, -1.5, 1.8);
          ctx.bezierCurveTo(1.5, 2.0, 4.2, 0.5, 3.5, -2.5);
          ctx.closePath(); ctx.fill();
          ctx.strokeStyle = "rgba(202,255,232,0.68)"; ctx.lineWidth = 0.9;
          ctx.beginPath(); ctx.moveTo(2.5, -3.2); ctx.bezierCurveTo(-1.5, -6.0, -7.5, -5.6, -13.2, -3.2); ctx.bezierCurveTo(-15.6, -2.0, -17.0, -0.6, -16.6, 0.6); ctx.stroke();
          const eyeGlow = ctx.createRadialGradient(-7.2, -2.2, 0.3, -7.2, -2.2, 5.2);
          eyeGlow.addColorStop(0, "rgba(255,232,102,0.92)"); eyeGlow.addColorStop(0.45, "rgba(244,174,36,0.34)"); eyeGlow.addColorStop(1, "rgba(244,174,36,0)");
          ctx.fillStyle = eyeGlow; ctx.beginPath(); ctx.arc(-7.2, -2.2, 5.2, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#FFE86C"; ctx.beginPath(); ctx.ellipse(-7.2, -2.2, 2.1, 0.95, -0.18, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#180C04"; ctx.fillRect(-7.45, -3.05, 0.5, 1.7);
          ctx.restore();
          ctx.restore();
        }

        ctx.fillStyle = "#03140E";
        ctx.beginPath();
        ctx.moveTo(clipX0 - 4, fy);
        ctx.lineTo(clipX0 - 4, fy * 0.77);
        ctx.lineTo(clipX0 + clipW * 0.22, fy * 0.70);
        ctx.lineTo(clipX0 + clipW * 0.46, fy * 0.85);
        ctx.lineTo(clipX0 + clipW * 0.76, fy * 0.72);
        ctx.lineTo(clipX0 + clipW + 4, fy * 0.78);
        ctx.lineTo(clipX0 + clipW + 4, fy);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = "rgba(136,236,192,0.30)"; ctx.lineWidth = 0.95;
        ctx.beginPath();
        ctx.moveTo(clipX0, fy * 0.77); ctx.lineTo(clipX0 + clipW * 0.22, fy * 0.70);
        ctx.lineTo(clipX0 + clipW * 0.46, fy * 0.85); ctx.lineTo(clipX0 + clipW * 0.76, fy * 0.72);
        ctx.stroke();

        const drawSilkyKelp = (kx, kh, wBase, col, hiCol) => {
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.moveTo(kx - wBase, fy);
          ctx.bezierCurveTo(kx - wBase - 9, fy - kh * 0.35, kx + 7, fy - kh * 0.70, kx - 2, fy - kh);
          ctx.bezierCurveTo(kx + 11, fy - kh * 0.68, kx + wBase - 3, fy - kh * 0.34, kx + wBase, fy);
          ctx.closePath(); ctx.fill();
          if (hiCol) {
            ctx.strokeStyle = hiCol; ctx.lineWidth = 0.65;
            ctx.beginPath(); ctx.moveTo(kx, fy); ctx.bezierCurveTo(kx - 5, fy - kh * 0.36, kx + 5, fy - kh * 0.70, kx - 1, fy - kh * 0.94); ctx.stroke();
          }
        };
        drawSilkyKelp(clipX0 + clipW * 0.11, 94, 4.2, "rgba(8,48,34,0.84)", "rgba(116,226,174,0.22)");
        drawSilkyKelp(clipX0 + clipW * 0.19, 64, 3.0, "rgba(18,88,60,0.54)", null);
        drawSilkyKelp(clipX0 + clipW * 0.88, 98, 4.4, "rgba(8,48,34,0.84)", "rgba(116,226,174,0.22)");
        drawSilkyKelp(clipX0 + clipW * 0.80, 66, 3.0, "rgba(18,88,60,0.54)", null);

        drawWzFeatheredRays({
          srcX: M.sSunX, srcY: M.sSurfaceY,
          coreRgb: "212,255,238", midRgb: "74,222,162", edgeRgb: "16,104,72",
          alpha: 0.28, targets: [-0.34, -0.10, 0.14, 0.34], raySpread: 0.21,
        });

        ctx.strokeStyle = "rgba(176,232,208,0.065)"; ctx.lineWidth = 0.7;
        for (let d = -fy; d < clipW + fy; d += 20) {
          ctx.beginPath();
          ctx.moveTo(clipX0 + d, archTop); ctx.lineTo(clipX0 + d - fy * 0.62, fy);
          ctx.moveTo(clipX0 + d, archTop); ctx.lineTo(clipX0 + d + fy * 0.62, fy);
          ctx.stroke();
        }
        drawWzSoftWisps([[localCx, fy * 0.94, clipW * 0.54, 22, 0, 1]], "84,214,158", 0.20);
      };

      if (isWide && sideHW >= 24) {
        [cx - mainHW - sideGap - sideHW, cx + mainHW + sideGap + sideHW].forEach((scx) => {
          ctx.save();
          tracePointedArch(scx, archTop + 26, sideHW, fy, 0.44);
          ctx.save(); ctx.clip();
          drawUnderwaterLakeContent(scx - sideHW, sideHW * 2, false);
          ctx.restore();
          ctx.strokeStyle = "rgba(2,8,5,0.88)"; ctx.lineWidth = 4.5; ctx.stroke();
          ctx.strokeStyle = "rgba(186,216,224,0.46)"; ctx.lineWidth = 1.25; ctx.stroke();
          ctx.restore();
        });
      }

      ctx.save();
      tracePointedArch(cx, archTop, mainHW, fy, 0.44);
      ctx.save(); ctx.clip();
      drawUnderwaterLakeContent(cx - mainHW, mainHW * 2, true);
      ctx.strokeStyle = "rgba(5,18,12,0.44)"; ctx.lineWidth = 1.5;
      [cx - mainHW * 0.68, cx + mainHW * 0.68].forEach((mx) => {
        ctx.beginPath(); ctx.moveTo(mx, archTop + 34); ctx.lineTo(mx, fy); ctx.stroke();
      });
      ctx.strokeStyle = "rgba(196,224,232,0.22)"; ctx.lineWidth = 0.65;
      [cx - mainHW * 0.68, cx + mainHW * 0.68].forEach((mx) => {
        ctx.beginPath(); ctx.moveTo(mx, archTop + 34); ctx.lineTo(mx, fy); ctx.stroke();
      });
      ctx.restore();
      ctx.strokeStyle = "rgba(2,8,5,0.88)"; ctx.lineWidth = 6.0; ctx.stroke();
      ctx.strokeStyle = "rgba(198,224,232,0.62)"; ctx.lineWidth = 1.65; ctx.stroke();
      tracePointedArch(cx, archTop + 8, mainHW - 8, fy, 0.44);
      ctx.strokeStyle = "rgba(138,236,186,0.32)"; ctx.lineWidth = 0.85; ctx.stroke();
      ctx.restore();

      [-1, 1].forEach((side) => {
        ctx.save();
        ctx.translate(cx + side * (mainHW + 1), fy);
        ctx.scale(side * unit * 0.9, unit * 0.9);
        const plG = ctx.createLinearGradient(-8, -14, 10, 0);
        plG.addColorStop(0, "#103224"); plG.addColorStop(1, "#05140D");
        ctx.fillStyle = plG;
        ctx.strokeStyle = "rgba(182,226,214,0.34)"; ctx.lineWidth = 0.95;
        ctx.beginPath(); ctx.moveTo(-9, 0); ctx.lineTo(-7, -10); ctx.lineTo(8, -10); ctx.lineTo(10, 0); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = "rgba(196,238,224,0.28)";
        ctx.fillRect(-6, -10, 13, 1.3);
        ctx.restore();
      });

      drawApexHouseCrest(cx, archTop, Math.min(14.5, fy * 0.048), "slytherin");

      ctx.fillStyle = "#06150E";
      ctx.fillRect(0, 0, pilW, fy); ctx.fillRect(w - pilW, 0, pilW, fy);
      ctx.fillStyle = "rgba(176,232,208,0.18)";
      ctx.fillRect(pilW - 2, 0, 2, fy); ctx.fillRect(w - pilW, 0, 2, fy);
      ctx.fillStyle = "#C8DCE2"; ctx.globalAlpha = 0.50;
      ctx.fillRect(0, 24, pilW, 2); ctx.fillRect(w - pilW, 24, pilW, 2);
      ctx.fillRect(0, fy - 14, pilW, 2); ctx.fillRect(w - pilW, fy - 14, pilW, 2);
      ctx.globalAlpha = 1;

      if (w >= 330) {
        drawHouseBanner(banOff, 14, banW, banH, "#145E39", "#D4E6EC", "#C8DCE2");
        drawHouseBanner(w - banOff, 14, banW, banH, "#145E39", "#D4E6EC", "#C8DCE2");
      }
      drawWallSconce(M.sTorchL[0], M.sTorchL[1], 0.92 * unit, "#E6FFF2", "#2EE68A", "92,238,168", "#2B3E36");
      drawWallSconce(M.sTorchR[0], M.sTorchR[1], 0.92 * unit, "#E6FFF2", "#2EE68A", "92,238,168", "#2B3E36");

      const sVig = ctx.createRadialGradient(cx, fy * 0.48, 28, cx, fy * 0.50, Math.max(w * 0.65, fy * 0.78));
      sVig.addColorStop(0, "rgba(0,0,0,0)"); sVig.addColorStop(0.65, "rgba(2,10,6,0.14)"); sVig.addColorStop(1, "rgba(1,6,4,0.62)");
      ctx.fillStyle = sVig; ctx.fillRect(0, 0, w, fy);

      ctx.save(); ctx.beginPath(); ctx.rect(0, fy, w, fh); ctx.clip();
      const sFlG = ctx.createLinearGradient(0, fy, 0, h);
      sFlG.addColorStop(0, "#04110B"); sFlG.addColorStop(0.45, "#0B2418"); sFlG.addColorStop(1, "#020906");
      ctx.fillStyle = sFlG; ctx.fillRect(0, fy, w, fh);
      const reflG = ctx.createRadialGradient(cx, fy + fh * 0.25, 10, cx, fy + fh * 0.55, w * 0.48);
      reflG.addColorStop(0, "rgba(92,226,162,0.24)"); reflG.addColorStop(0.6, "rgba(32,126,84,0.10)"); reflG.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = reflG; ctx.fillRect(0, fy, w, fh);
      ctx.strokeStyle = "rgba(170,232,204,0.10)"; ctx.lineWidth = 1;
      const vpY = fy - fh * 1.65;
      for (let i = -5; i <= 5; i++) {
        const bx = cx + i * (w / 5.4);
        const tx = cx + (bx - cx) * ((fy - vpY) / (h - vpY));
        ctx.beginPath(); ctx.moveTo(tx, fy); ctx.lineTo(bx, h); ctx.stroke();
      }
      ctx.restore();

      drawCenterPedestalAndBeam("122,238,180", "rgba(232,255,244,0.92)", "#C8DCE2", 0.86, 0.26);

      return _storeCabinetBgCache(cacheKey, c);
    }

    // =========================================================================
    // NHÀ 3: RAVENCLAW (midnight) — MATTE PAINTING ĐÀI THIÊN VĂN ĐÊM NGÂN HÀ & NÚI TUYẾT ÁNH TRĂNG
    //        (Dải Ngân Hà 2 lớp · Trăng 3D & Mây viền bạc liền mạch · Núi tuyết đa diện ánh trăng · Tháp Thiên Văn & Cầu đá vòm · Hồ đóng băng phản trăng · Vòm Astrolabe đồng)
    // =========================================================================
    if (houseId === "ravenclaw") {
      drawStoneMasonry(
        0, 0, w, fy,
        [[0, "#040916"], [0.55, "#0B1630"], [1, "#050B1C"]],
        "rgba(176,212,255,0.055)",
        "rgba(2,5,14,0.52)"
      );

      ctx.save();
      tracePointedArch(cx, archTop, archHW, fy, 0.48);
      ctx.save();
      ctx.clip();

      // 2A. Bầu trời đêm sâu Ngân Hà + 2 dải tinh vân mềm
      const skyG = ctx.createLinearGradient(0, archTop, 0, fy);
      skyG.addColorStop(0, "#020512");
      skyG.addColorStop(0.28, "#071432");
      skyG.addColorStop(0.58, "#102756");
      skyG.addColorStop(0.84, "#1C3F7D");
      skyG.addColorStop(1, "#2A589C");
      ctx.fillStyle = skyG;
      ctx.fillRect(cx - archHW, archTop, archHW * 2, fy - archTop);

      ctx.save();
      ctx.translate(cx - archHW * 0.10, fy * 0.34);
      ctx.rotate(-0.34);
      ctx.scale(1, 0.26);
      const mwG = ctx.createRadialGradient(0, 0, 10, 0, 0, archHW * 1.28);
      mwG.addColorStop(0, "rgba(202,236,255,0.36)");
      mwG.addColorStop(0.32, "rgba(134,176,248,0.20)");
      mwG.addColorStop(0.66, "rgba(154,122,226,0.11)");
      mwG.addColorStop(1, "rgba(10,20,48,0)");
      ctx.fillStyle = mwG;
      ctx.beginPath(); ctx.arc(0, 0, archHW * 1.28, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // 140 ngôi sao sắc nét + chòm sao nối nét đồng cổ thanh mảnh
      let rSeed = 0x52415645;
      for (let i = 0; i < 140; i++) {
        rSeed = (rSeed * 1664525 + 1013904223) >>> 0;
        const sx = (cx - archHW) + ((rSeed % 1000) / 1000) * (archHW * 2);
        rSeed = (rSeed * 1664525 + 1013904223) >>> 0;
        const sy = archTop + 10 + ((rSeed % 1000) / 1000) * (fy * 0.64);
        const sr = i % 13 === 0 ? 1.55 : i % 3 === 0 ? 0.95 : 0.56;
        ctx.fillStyle = i % 7 === 0 ? "rgba(255,232,174,0.90)" : "rgba(232,246,255,0.86)";
        ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
        if (i % 31 === 0) {
          ctx.strokeStyle = "rgba(230,246,255,0.56)"; ctx.lineWidth = 0.6;
          ctx.beginPath(); ctx.moveTo(sx - 4, sy); ctx.lineTo(sx + 4, sy); ctx.moveTo(sx, sy - 4); ctx.lineTo(sx, sy + 4); ctx.stroke();
        }
      }

      [
        [[cx - archHW * 0.48, fy * 0.27], [cx - archHW * 0.32, fy * 0.21], [cx - archHW * 0.16, fy * 0.29], [cx - archHW * 0.26, fy * 0.39], [cx - archHW * 0.44, fy * 0.37]],
        [[cx - archHW * 0.04, fy * 0.14], [cx + archHW * 0.10, fy * 0.12], [cx + archHW * 0.22, fy * 0.16]],
      ].forEach((pts) => {
        ctx.strokeStyle = "rgba(232,190,110,0.30)"; ctx.lineWidth = 0.78;
        ctx.beginPath();
        pts.forEach(([px0, py0], idx) => { if (idx === 0) ctx.moveTo(px0, py0); else ctx.lineTo(px0, py0); });
        ctx.stroke();
        pts.forEach(([px0, py0]) => {
          ctx.fillStyle = "#FFF4D2"; ctx.beginPath(); ctx.arc(px0, py0, 1.65, 0, Math.PI * 2); ctx.fill();
        });
      });

      // 2B. Mặt Trăng tròn bạc 3D có độ nổi khối + Hào quang trăng 2 lớp + Mây đêm viền bạc liền mạch
      const moonR = 19.0;
      const moonHalo = ctx.createRadialGradient(M.rMoonX, M.rMoonY, 10, M.rMoonX, M.rMoonY, 102);
      moonHalo.addColorStop(0, "rgba(244,251,255,0.78)");
      moonHalo.addColorStop(0.30, "rgba(154,210,255,0.32)");
      moonHalo.addColorStop(0.68, "rgba(86,148,236,0.09)");
      moonHalo.addColorStop(1, "rgba(18,40,86,0)");
      ctx.fillStyle = moonHalo;
      ctx.beginPath(); ctx.arc(M.rMoonX, M.rMoonY, 102, 0, Math.PI * 2); ctx.fill();

      const moonBodyG = ctx.createRadialGradient(M.rMoonX - 4, M.rMoonY - 4, 2, M.rMoonX, M.rMoonY, moonR);
      moonBodyG.addColorStop(0, "#FFFFFF");
      moonBodyG.addColorStop(0.70, "#EAF4FF");
      moonBodyG.addColorStop(1, "#BDD6F0");
      ctx.fillStyle = moonBodyG;
      ctx.beginPath(); ctx.arc(M.rMoonX, M.rMoonY, moonR, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(136,168,208,0.24)";
      ctx.beginPath();
      ctx.arc(M.rMoonX - 5.5, M.rMoonY - 4, 5.2, 0, Math.PI * 2);
      ctx.arc(M.rMoonX + 5.5, M.rMoonY + 4.5, 4.0, 0, Math.PI * 2);
      ctx.arc(M.rMoonX + 2.0, M.rMoonY - 7.5, 2.8, 0, Math.PI * 2);
      ctx.fill();

      // Mây đêm viền bạc liên tục (tapered silver lining, 0 chấm tròn!) trôi qua mép dưới mặt trăng
      const rCloudSc = Math.min(archHW / 185, 1.20);
      const rCloudOpt = {
        topCol: "#2E548A", midCol: "#162C56", botCol: "#0A1530",
        shadeCol: "rgba(4,10,26,0.46)", bounceCol: "rgba(164,212,255,0.24)",
        rimCol: "rgba(240,250,255,0.92)", glowRgb: "178,224,255", glowAlpha: 0.28,
        sunDir: 1, litFromBottom: false, alpha: 0.86,
      };
      drawWzPainterlyCloud(cx - archHW * 0.44, fy * 0.30, 0.96 * rCloudSc, { ...rCloudOpt, variant: 1 });
      drawWzPainterlyCloud(M.rMoonX - 18, M.rMoonY + 18, 0.98 * rCloudSc, { ...rCloudOpt, variant: 0, sunDir: 1, alpha: 0.84 });
      drawWzPainterlyCloud(cx - archHW * 0.06, fy * 0.21, 0.72 * rCloudSc, { ...rCloudOpt, variant: 2, alpha: 0.72 });

      // 2C. Dãy núi đá phủ tuyết 3 tầng có mặt cắt đón ánh trăng bạc vs bóng xanh đen (chuẩn Rivendell!)
      ctx.fillStyle = "rgba(22,50,96,0.68)";
      ctx.beginPath();
      ctx.moveTo(cx - archHW - 4, fy);
      [
        [-1.02, 0.62], [-0.74, 0.48], [-0.40, 0.58], [-0.08, 0.49],
        [0.24, 0.56], [0.58, 0.45], [0.86, 0.52], [1.02, 0.60],
      ].forEach(([xf, yf]) => ctx.lineTo(cx + archHW * xf, fy * yf));
      ctx.lineTo(cx + archHW + 4, fy);
      ctx.closePath(); ctx.fill();

      const rMtRidge = [
        [cx - archHW * 1.04, fy * 0.66],
        [cx - archHW * 0.76, fy * 0.54],
        [cx - archHW * 0.42, fy * 0.64],
        [cx - archHW * 0.10, fy * 0.69],
        [cx + archHW * 0.26, fy * 0.60],
        [cx + archHW * 0.60, fy * 0.51],
        [cx + archHW * 0.88, fy * 0.58],
        [cx + archHW * 1.04, fy * 0.64],
      ];
      const rMtG = ctx.createLinearGradient(0, fy * 0.50, 0, fy * 0.86);
      rMtG.addColorStop(0, "#193568");
      rMtG.addColorStop(0.55, "#0D1E42");
      rMtG.addColorStop(1, "#060F24");
      ctx.fillStyle = rMtG;
      ctx.beginPath();
      ctx.moveTo(cx - archHW * 1.04, fy);
      rMtRidge.forEach(([px0, py0]) => ctx.lineTo(px0, py0));
      ctx.lineTo(cx + archHW * 1.04, fy);
      ctx.closePath(); ctx.fill();

      // Mặt sườn núi đón ánh trăng bạc (bên phải hướng về mặt trăng!)
      [
        [[cx - archHW * 0.76, fy * 0.54], [cx - archHW * 0.42, fy * 0.64], [cx - archHW * 0.66, fy * 0.76]],
        [[cx + archHW * 0.60, fy * 0.51], [cx + archHW * 0.88, fy * 0.58], [cx + archHW * 0.54, fy * 0.76]],
        [[cx + archHW * 0.26, fy * 0.60], [cx + archHW * 0.50, fy * 0.68], [cx + archHW * 0.22, fy * 0.78]],
      ].forEach((tri) => {
        const mg = ctx.createLinearGradient(tri[0][0], tri[0][1], tri[2][0], tri[2][1]);
        mg.addColorStop(0, "rgba(218,240,255,0.44)");
        mg.addColorStop(0.60, "rgba(126,184,242,0.18)");
        mg.addColorStop(1, "rgba(18,40,86,0)");
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.moveTo(tri[0][0], tri[0][1]); ctx.lineTo(tri[1][0], tri[1][1]); ctx.lineTo(tri[2][0], tri[2][1]);
        ctx.closePath(); ctx.fill();
      });

      ctx.strokeStyle = "rgba(214,238,255,0.46)"; ctx.lineWidth = 0.95;
      ctx.beginPath();
      rMtRidge.forEach(([px0, py0], idx) => { if (idx === 0) ctx.moveTo(px0, py0); else ctx.lineTo(px0, py0); });
      ctx.stroke();

      // 2D. QUẦN THỂ THÁP RAVENCLAW & ĐÀI THIÊN VĂN TUYẾT ÁNH TRĂNG CHUẨN KIẾN TRÚC SCOTLAND-GOTHIC (ĐỢT 3 v157)
      //     (Cầu Đá Vòm Nhọn phủ tuyết treo đèn bão · Tháp trụ 3D đón ánh trăng bên phải · Hành lang corbel ·
      //      Mái chóp cong tuyết phủ dày · Chòi treo bartizan · Đài Thiên Văn vòm mở ánh vàng · Cú tuyết Hedwig sải cánh cong!)
      const rtBaseY = fy * 0.815;

      // 1. Cú tuyết Hedwig (Snowy Owl) sải cánh cong Bézier thanh thoát bay lướt trên nền Dải Ngân Hà!
      ctx.save();
      const owlX = cx - archHW * 0.24;
      const owlY = fy * 0.34;
      const owlSc = Math.min(unit * 0.72, 0.90);
      ctx.translate(owlX, owlY);
      ctx.rotate(-0.14);
      ctx.scale(owlSc, owlSc);
      const owlAura = ctx.createRadialGradient(0, 0, 1, 0, 0, 16);
      owlAura.addColorStop(0, "rgba(232,246,255,0.44)"); owlAura.addColorStop(1, "rgba(148,204,255,0)");
      ctx.fillStyle = owlAura; ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.fill();
      // Đôi cánh cú tuyết sải cong thuôn nhọn phủ lông trắng bạc
      const owlG = ctx.createLinearGradient(-16, -6, 16, 4);
      owlG.addColorStop(0, "#D2E8FA"); owlG.addColorStop(0.5, "#FFFFFF"); owlG.addColorStop(1, "#C4E0F8");
      ctx.fillStyle = owlG;
      ctx.beginPath();
      ctx.moveTo(0, -1.8);
      ctx.bezierCurveTo(-5, -8.5, -13, -9.2, -19, -3.4); // Mép trước cánh trái
      ctx.bezierCurveTo(-13, -3.8, -8, -1.5, -2.5, 1.4);
      ctx.quadraticCurveTo(0, 4.6, 2.5, 1.4);            // Đuôi cú gọn
      ctx.bezierCurveTo(8, -1.5, 13, -3.8, 19, -3.4);    // Mép sau cánh phải
      ctx.bezierCurveTo(13, -9.2, 5, -8.5, 0, -1.8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Hàm vẽ cửa sổ vòm nhọn ấm áp tỏa quầng dịu trên nền đá đêm tuyết
      const drawMoonLancet = (wx, wy, ww, wh, glowR = 5.5, alpha = 0.92) => {
        if (glowR > 0) {
          const wg = ctx.createRadialGradient(wx, wy - wh * 0.45, 0.4, wx, wy - wh * 0.45, glowR);
          wg.addColorStop(0, `rgba(255,238,166,${(0.48 * alpha).toFixed(2)})`);
          wg.addColorStop(1, "rgba(255,186,78,0)");
          ctx.fillStyle = wg; ctx.beginPath(); ctx.arc(wx, wy - wh * 0.45, glowR, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = `rgba(255,244,192,${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.moveTo(wx - ww * 0.5, wy);
        ctx.lineTo(wx - ww * 0.5, wy - wh * 0.68);
        ctx.quadraticCurveTo(wx, wy - wh * 1.12, wx + ww * 0.5, wy - wh * 0.68);
        ctx.lineTo(wx + ww * 0.5, wy);
        ctx.closePath();
        ctx.fill();
      };

      // Hàm dựng Tháp Đêm Tuyết Ravenclaw chuẩn kiến trúc Scotland-Gothic (mặt phải đón ánh trăng bạc, tuyết bám sườn mái cong!)
      const drawSnowGothicSpire = (cfg) => {
        const {
          x, baseY, w: tw, h: th, roofH,
          corbel = false, bartizans = 0, dormers = false, observatory = false,
          winRows = 2, haze = 0,
        } = cfg;
        const topY = baseY - th;
        ctx.save();
        if (haze > 0) ctx.globalAlpha = 1 - haze;

        // 1. Thân tháp trụ 3D (trái xanh đêm thẳm -> giữa lam tối -> phải bắt ánh trăng bạc sắc nét!)
        const shG = ctx.createLinearGradient(x - tw * 0.5, 0, x + tw * 0.5, 0);
        shG.addColorStop(0, "#050D20");
        shG.addColorStop(0.54, "#0C1E42");
        shG.addColorStop(0.84, "#244A86");
        shG.addColorStop(1, "#4E7DBB");
        ctx.fillStyle = shG;
        ctx.beginPath();
        ctx.moveTo(x - tw * 0.54, baseY);
        ctx.lineTo(x - tw * 0.49, topY);
        ctx.lineTo(x + tw * 0.49, topY);
        ctx.lineTo(x + tw * 0.54, baseY);
        ctx.closePath();
        ctx.fill();

        // Gờ chỉ đá ngang phủ chút tuyết bạc mảnh
        ctx.strokeStyle = "rgba(196,228,255,0.26)"; ctx.lineWidth = 0.7;
        for (let st = 1; st <= 2; st++) {
          const sy = baseY - th * (st * 0.34);
          ctx.beginPath(); ctx.moveTo(x - tw * 0.50, sy); ctx.lineTo(x + tw * 0.50, sy); ctx.stroke();
        }

        // 2. Hành lang đá loe corbel / machicolations
        if (corbel) {
          const cH = 4.8 * unit;
          const cW = tw * 1.24;
          const cG = ctx.createLinearGradient(x - cW * 0.5, 0, x + cW * 0.5, 0);
          cG.addColorStop(0, "#061026"); cG.addColorStop(0.65, "#153264"); cG.addColorStop(1, "#4876B6");
          ctx.fillStyle = cG;
          ctx.beginPath();
          ctx.moveTo(x - tw * 0.49, topY + 3.2);
          ctx.lineTo(x - cW * 0.5, topY + 0.4);
          ctx.lineTo(x - cW * 0.5, topY - cH);
          ctx.lineTo(x + cW * 0.5, topY - cH);
          ctx.lineTo(x + cW * 0.5, topY + 0.4);
          ctx.lineTo(x + tw * 0.49, topY + 3.2);
          ctx.closePath();
          ctx.fill();
          // Răng đỡ đá dưới hành lang + viền tuyết bạc trên lan can
          ctx.fillStyle = "rgba(3,8,20,0.68)";
          const brN = Math.max(3, Math.round(cW / 4.2));
          for (let bi = 0; bi < brN; bi++) {
            const bx = x - cW * 0.44 + (bi + 0.5) * ((cW * 0.88) / brN);
            ctx.fillRect(bx - 0.75, topY - cH + 1.0, 1.5, 2.5);
          }
          ctx.strokeStyle = "rgba(226,244,255,0.66)"; ctx.lineWidth = 0.9;
          ctx.beginPath(); ctx.moveTo(x - cW * 0.20, topY - cH); ctx.lineTo(x + cW * 0.50, topY - cH); ctx.stroke();
        }

        // 3. Đài Thiên Văn vòm mở ánh vàng ấm trên đỉnh Tháp Ravenclaw chính!
        const roofBaseY = corbel ? topY - 4.4 * unit : topY;
        if (observatory) {
          const gH = 7.4 * unit;
          ctx.fillStyle = "#08142E";
          ctx.fillRect(x - tw * 0.52, roofBaseY - gH, tw * 1.04, gH);
          [-tw * 0.28, 0, tw * 0.28].forEach((ox) => {
            drawMoonLancet(x + ox, roofBaseY - 0.6, tw * 0.19, gH * 0.76, 5.2, 0.92);
          });
        }

        // 4. Mái chóp đá phiến cong mềm ở chân mái + Lớp tuyết ánh trăng bám dày mép phải!
        const rBase = observatory ? roofBaseY - 7.4 * unit : roofBaseY;
        const rHalfW = tw * (corbel ? 0.68 : 0.62);
        const rTipY = rBase - roofH;

        const rG = ctx.createLinearGradient(x - rHalfW, rBase, x + rHalfW, rBase);
        rG.addColorStop(0, "#060F24");
        rG.addColorStop(0.55, "#112854");
        rG.addColorStop(1, "#35629E");
        ctx.fillStyle = rG;
        ctx.beginPath();
        ctx.moveTo(x - rHalfW, rBase + 1.0);
        ctx.quadraticCurveTo(x - rHalfW * 0.42, rBase - roofH * 0.34, x, rTipY);
        ctx.quadraticCurveTo(x + rHalfW * 0.42, rBase - roofH * 0.34, x + rHalfW, rBase + 1.0);
        ctx.quadraticCurveTo(x, rBase - 1.2, x - rHalfW, rBase + 1.0);
        ctx.closePath();
        ctx.fill();

        // Dải tuyết ánh trăng bạc bám tự nhiên theo sườn mái phải hướng về Mặt Trăng!
        const snowG = ctx.createLinearGradient(x, rTipY, x + rHalfW, rBase);
        snowG.addColorStop(0, "rgba(244,251,255,0.92)");
        snowG.addColorStop(0.65, "rgba(198,230,255,0.72)");
        snowG.addColorStop(1, "rgba(154,204,248,0.45)");
        ctx.fillStyle = snowG;
        ctx.beginPath();
        ctx.moveTo(x, rTipY);
        ctx.quadraticCurveTo(x + rHalfW * 0.42, rBase - roofH * 0.34, x + rHalfW, rBase + 0.8);
        ctx.quadraticCurveTo(x + rHalfW * 0.45, rBase - 0.6, x + rHalfW * 0.16, rBase + 0.2);
        ctx.quadraticCurveTo(x + rHalfW * 0.16, rBase - roofH * 0.38, x, rTipY);
        ctx.closePath();
        ctx.fill();

        // Đỉnh kim thu sét mảnh ánh đồng & bạc
        ctx.strokeStyle = "rgba(232,246,255,0.84)"; ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(x, rTipY - 7.5 * unit); ctx.lineTo(x, rTipY);
        ctx.quadraticCurveTo(x + rHalfW * 0.42, rBase - roofH * 0.34, x + rHalfW, rBase + 0.8);
        ctx.stroke();

        // 5. Cửa sổ mái dormer nhọn & Chòi treo bartizan bên hông tháp
        if (dormers) {
          const dx0 = x + rHalfW * 0.32;
          const dy0 = rBase - roofH * 0.24;
          ctx.fillStyle = "#19386E";
          ctx.fillRect(dx0 - 2.2 * unit, dy0 - 4.2 * unit, 4.4 * unit, 4.8 * unit);
          ctx.beginPath(); ctx.moveTo(dx0 - 3.0 * unit, dy0 - 4.2 * unit); ctx.lineTo(dx0, dy0 - 10.2 * unit); ctx.lineTo(dx0 + 3.0 * unit, dy0 - 4.2 * unit); ctx.closePath(); ctx.fill();
          drawMoonLancet(dx0, dy0 + 0.2, 1.8 * unit, 3.4 * unit, 3.4, 0.90);
        }
        if (bartizans !== 0) {
          const sides = bartizans === 2 ? [-1, 1] : [bartizans];
          sides.forEach((sd) => {
            const bx = x + sd * (tw * 0.56);
            const by = topY + th * 0.26;
            const bw = Math.max(4.2, tw * 0.25);
            const bh = Math.min(18 * unit, th * 0.28);
            ctx.fillStyle = sd > 0 ? "#244A86" : "#07122A";
            ctx.beginPath(); ctx.moveTo(bx - bw * 0.5, by); ctx.lineTo(bx + bw * 0.5, by); ctx.lineTo(bx - sd * bw * 0.3, by + 6.0); ctx.closePath(); ctx.fill();
            ctx.fillRect(bx - bw * 0.5, by - bh, bw, bh);
            ctx.beginPath();
            ctx.moveTo(bx - bw * 0.68, by - bh);
            ctx.quadraticCurveTo(bx - bw * 0.25, by - bh - 4.2, bx, by - bh - 11.5);
            ctx.quadraticCurveTo(bx + bw * 0.25, by - bh - 4.2, bx + bw * 0.68, by - bh);
            ctx.closePath(); ctx.fill();
            drawMoonLancet(bx, by - bh * 0.35, 1.5, 3.2, 3.2, 0.88);
          });
        }

        // 6. Các tầng cửa sổ vòm nhọn sáng vàng ấm
        if (winRows > 0 && haze < 0.28) {
          for (let r = 0; r < winRows; r++) {
            const wy = topY + 12 * unit + r * Math.min(16 * unit, (th - 18 * unit) / Math.max(1, winRows));
            if (wy > baseY - 6) break;
            if (tw >= 16 * unit) {
              drawMoonLancet(x - tw * 0.20, wy, 2.1 * unit, 4.4 * unit, 4.8, r % 2 === 0 ? 0.94 : 0.72);
              drawMoonLancet(x + tw * 0.18, wy + 1.5, 2.0 * unit, 4.0 * unit, 4.4, r % 2 === 1 ? 0.92 : 0.68);
            } else {
              drawMoonLancet(x + tw * 0.05, wy, 1.9 * unit, 4.0 * unit, 4.2, 0.86);
            }
          }
        }
        ctx.restore();
      };

      // Lớp tháp xa phủ sương xanh đêm (tạo chiều sâu lâu đài rộng lớn hai bên thung lũng)
      drawSnowGothicSpire({ x: cx - archHW * 0.42, baseY: rtBaseY - 4, w: 10 * unit, h: 42 * unit, roofH: 20 * unit, winRows: 1, haze: 0.32 });
      drawSnowGothicSpire({ x: cx + archHW * 0.35, baseY: rtBaseY - 4, w: 11 * unit, h: 48 * unit, roofH: 22 * unit, corbel: true, winRows: 1, haze: 0.30 });

      // Cây Cầu Đá Vòm Nhọn Gothic phủ tuyết nối 2 cụm tháp + Đèn bão vàng ấm soi xuống sương thung lũng!
      const brTopY = fy * 0.72;
      const brL = cx - archHW * 0.56;
      const brR = cx + archHW * 0.50;
      const brG = ctx.createLinearGradient(0, brTopY, 0, brTopY + 12);
      brG.addColorStop(0, "#1A386A"); brG.addColorStop(1, "#071228");
      ctx.fillStyle = brG;
      ctx.fillRect(brL, brTopY, brR - brL, 5.2);
      // Lớp tuyết mảnh ánh trăng phủ dọc mặt trên lan can cầu
      ctx.strokeStyle = "rgba(232,246,255,0.74)"; ctx.lineWidth = 1.15;
      ctx.beginPath(); ctx.moveTo(brL, brTopY); ctx.lineTo(brR, brTopY); ctx.stroke();
      const archN = 6;
      const archStep = (brR - brL) / archN;
      for (let ai = 0; ai < archN; ai++) {
        const ax0 = brL + ai * archStep;
        // Trụ cầu đá có cạnh phải bắt ánh trăng
        ctx.fillStyle = "#071228";
        ctx.fillRect(ax0, brTopY + 5.2, 2.8, fy * 0.14);
        ctx.fillStyle = "rgba(126,184,242,0.34)";
        ctx.fillRect(ax0 + 2.0, brTopY + 5.2, 0.9, fy * 0.14);
        // Vòm nhọn Gothic giữa các nhịp trụ
        ctx.strokeStyle = "#0C1E42"; ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(ax0 + 2.8, brTopY + 13.5);
        ctx.quadraticCurveTo(ax0 + archStep * 0.5, brTopY + 4.5, ax0 + archStep, brTopY + 13.5);
        ctx.stroke();
        // Đèn bão nhỏ màu hổ phách ấm đặt trên trụ lan can cầu
        if (ai > 0 && ai < archN) {
          const lG = ctx.createRadialGradient(ax0 + 1.4, brTopY - 2.2, 0.2, ax0 + 1.4, brTopY - 2.2, 5.4);
          lG.addColorStop(0, "rgba(255,244,186,0.96)"); lG.addColorStop(1, "rgba(255,184,74,0)");
          ctx.fillStyle = lG; ctx.beginPath(); ctx.arc(ax0 + 1.4, brTopY - 2.2, 5.4, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#FFF7CC"; ctx.beginPath(); ctx.arc(ax0 + 1.4, brTopY - 2.2, 0.85, 0, Math.PI * 2); ctx.fill();
        }
      }

      // Cụm Tháp tiền cảnh hai bên: Tháp Ravenclaw & Đài Thiên Văn chính (phải) + Tháp Thư viện & Chuông (trái)
      drawSnowGothicSpire({ x: cx + archHW * 0.50, baseY: rtBaseY,     w: 19 * unit, h: 68 * unit, roofH: 34 * unit, corbel: true, bartizans: 2,  dormers: true, observatory: true, winRows: 3 });
      drawSnowGothicSpire({ x: cx + archHW * 0.68, baseY: rtBaseY + 2, w: 13 * unit, h: 48 * unit, roofH: 24 * unit, corbel: true, bartizans: 0,  dormers: false, winRows: 2 });
      drawSnowGothicSpire({ x: cx - archHW * 0.58, baseY: rtBaseY,     w: 17 * unit, h: 60 * unit, roofH: 30 * unit, corbel: true, bartizans: -1, dormers: true,  winRows: 3 });
      drawSnowGothicSpire({ x: cx - archHW * 0.74, baseY: rtBaseY + 3, w: 12 * unit, h: 42 * unit, roofH: 21 * unit, corbel: false, bartizans: 0, dormers: false, winRows: 2 });

      // 2E. Sương thung lũng bạc + Mặt Hồ Đóng Băng phản chiếu trăng + Đường chân rừng thông tự nhiên
      drawWzSoftWisps([
        [cx - archHW * 0.24, fy * 0.78, archHW * 0.58, 22, -0.04, 0.86],
        [cx + archHW * 0.26, fy * 0.79, archHW * 0.56, 20, 0.04, 0.82],
      ], "182,226,255", 0.28);

      const iceY = fy * 0.815;
      const iceG = ctx.createLinearGradient(0, iceY, 0, fy);
      iceG.addColorStop(0, "#10254C");
      iceG.addColorStop(0.48, "#1B3D74");
      iceG.addColorStop(1, "#091630");
      ctx.fillStyle = iceG;
      ctx.fillRect(cx - archHW, iceY, archHW * 2, fy - iceY);

      // Dải phản quang ánh trăng dọc mặt hồ băng lấp lánh
      const moonColX = M.rMoonX * 0.78 + cx * 0.22;
      const iceRef = ctx.createRadialGradient(moonColX, iceY + 12, 4, moonColX, iceY + 18, archHW * 0.58);
      iceRef.addColorStop(0, "rgba(232,246,255,0.62)");
      iceRef.addColorStop(0.45, "rgba(136,196,252,0.24)");
      iceRef.addColorStop(1, "rgba(136,196,252,0)");
      ctx.fillStyle = iceRef;
      ctx.fillRect(cx - archHW, iceY, archHW * 2, fy - iceY);

      for (let ri = 0; ri < 12; ri++) {
        const tR = (ri + 0.5) / 12;
        const ry = iceY + 3 + tR * (fy - iceY - 6);
        const rw = (10 + (ri % 4) * 8) * (0.65 + tR * 0.75);
        const rxOff = Math.sin(ri * 2.7) * (archHW * 0.16);
        ctx.strokeStyle = ri % 2 === 0 ? "rgba(236,248,255,0.52)" : "rgba(164,212,255,0.32)";
        ctx.lineWidth = 0.85;
        ctx.beginPath(); ctx.moveTo(moonColX + rxOff - rw * 0.5, ry); ctx.lineTo(moonColX + rxOff + rw * 0.5, ry); ctx.stroke();
      }

      // Dải rừng thông bờ hồ tự nhiên dạng đường đỉnh nhấp nhô liên tục (KHÔNG vẽ tam giác xếp chồng!)
      ctx.fillStyle = "#061024";
      ctx.beginPath();
      ctx.moveTo(cx - archHW - 4, iceY + 4);
      for (let x = cx - archHW - 4; x <= cx - archHW * 0.36; x += 5) {
        const u = (x - (cx - archHW)) / (archHW * 0.64);
        const hSpire = (6 + Math.abs(Math.sin(x * 0.42)) * 10 + Math.abs(Math.cos(x * 0.91)) * 5) * (1 - u * 0.72);
        ctx.lineTo(x, iceY + 2 - hSpire);
      }
      ctx.lineTo(cx - archHW * 0.34, iceY + 5);
      ctx.closePath(); ctx.fill();

      ctx.beginPath();
      ctx.moveTo(cx + archHW + 4, iceY + 4);
      for (let x = cx + archHW + 4; x >= cx + archHW * 0.38; x -= 5) {
        const u = ((cx + archHW) - x) / (archHW * 0.62);
        const hSpire = (6 + Math.abs(Math.sin(x * 0.38 + 1.2)) * 10 + Math.abs(Math.cos(x * 0.85)) * 5) * (1 - u * 0.72);
        ctx.lineTo(x, iceY + 2 - hSpire);
      }
      ctx.lineTo(cx + archHW * 0.36, iceY + 5);
      ctx.closePath(); ctx.fill();

      // 2E-bis. THẦN HỘ MỆNH HƯƠU ĐỰC ÁNH BẠC (SILVER STAG PATRONUS #63) — BÁN TRONG SUỐT, ĐƯỜNG CONG S MỀM MẠI NHƯ SƯƠNG KHÓI PHÉP THUẬT!
      ctx.save();
      const patX = M.rDoeX;
      const patY = M.rDoeY;
      const patSc = Math.min(unit * 1.02, 1.24);
      ctx.translate(patX, patY);
      ctx.scale(patSc, patSc);

      // 1. Quầng sáng Patronus xanh bạc tỏa rộng + Dải sương ma thuật uốn cong quanh chân & lưng hươu
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      const auraBig = ctx.createRadialGradient(4, -18, 3, 4, -18, 62);
      auraBig.addColorStop(0, "rgba(226,248,255,0.64)");
      auraBig.addColorStop(0.28, "rgba(138,210,255,0.34)");
      auraBig.addColorStop(0.64, "rgba(74,148,238,0.11)");
      auraBig.addColorStop(1, "rgba(74,148,238,0)");
      ctx.fillStyle = auraBig;
      ctx.beginPath(); ctx.arc(4, -18, 62, 0, Math.PI * 2); ctx.fill();

      // Dải sương khói bạc cong mượt cuộn từ vó hươu bay lên sau lưng
      [
        [[-28, 2],  [-14, -18], [6, -12],  [26, -24], 7.0, 0.20],
        [[-24, 3],  [-8, -10],  [10, -4],  [28, -12], 4.2, 0.28],
        [[-18, 4],  [0, -2],    [14, 2],   [26, -2],  3.2, 0.30],
      ].forEach(([p0, c1, c2, p1, lw, al]) => {
        const wg = ctx.createLinearGradient(p0[0], p0[1], p1[0], p1[1]);
        wg.addColorStop(0, "rgba(176,228,255,0)");
        wg.addColorStop(0.45, `rgba(226,246,255,${al})`);
        wg.addColorStop(1, "rgba(176,228,255,0)");
        ctx.strokeStyle = wg; ctx.lineWidth = lw;
        ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.bezierCurveTo(c1[0], c1[1], c2[0], c2[1], p1[0], p1[1]); ctx.stroke();
      });
      ctx.restore();

      // Thân Hươu Đực với giải phẫu đường cong S uyển chuyển tuyệt đối (cổ vươn cong duyên dáng, ngực tròn, lưng võng mềm, chân thon cong tự nhiên)
      const traceGracefulStagBody = () => {
        ctx.beginPath();
        ctx.moveTo(15.2, -30.2);
        ctx.bezierCurveTo(18.6, -29.4, 21.4, -27.4, 23.0, -25.6); // Sống mũi cong thanh tú
        ctx.bezierCurveTo(23.0, -24.2, 21.2, -23.8, 19.0, -24.2); // Hàm dưới thon
        ctx.bezierCurveTo(16.6, -24.4, 15.0, -21.8, 13.8, -17.8); // Cổ trước uốn cong S
        ctx.bezierCurveTo(12.8, -14.2, 13.0, -10.8, 10.4, -9.2);  // Ngực nở uy nghiêm

        // Chân trước đứng cong nhẹ mềm mại
        ctx.bezierCurveTo(9.8, -6.2, 10.6, -3.0, 11.4, 0.0);
        ctx.quadraticCurveTo(10.6, 0.6, 9.8, 0.0);
        ctx.bezierCurveTo(8.8, -3.2, 8.2, -6.4, 7.6, -9.2);

        // Đường bụng cong uốn lượn mềm lên hông
        ctx.bezierCurveTo(3.0, -8.8, -2.6, -9.0, -7.2, -10.2);

        // Đùi & chân sau cong duyên dáng kiểu hươu đang đứng giữa rừng băng
        ctx.bezierCurveTo(-8.8, -6.8, -12.0, -4.4, -12.4, 0.0);
        ctx.quadraticCurveTo(-13.2, 0.6, -13.9, 0.0);
        ctx.bezierCurveTo(-13.8, -4.8, -10.8, -7.2, -12.0, -10.6);
        ctx.bezierCurveTo(-14.2, -12.6, -14.8, -15.8, -13.4, -18.4);

        // Đuôi nhỏ mềm
        ctx.bezierCurveTo(-15.0, -18.8, -16.0, -19.8, -14.8, -20.4);
        ctx.bezierCurveTo(-13.6, -20.8, -12.6, -19.8, -12.0, -19.0);

        // Sống lưng võng mềm -> vai -> gáy vươn cong -> tai nhọn thanh thoát
        ctx.bezierCurveTo(-7.6, -19.8, -1.6, -18.8, 3.6, -19.2);
        ctx.bezierCurveTo(7.2, -19.4, 9.8, -22.6, 11.6, -27.8);
        ctx.bezierCurveTo(9.8, -29.4, 8.6, -31.4, 9.8, -32.0);
        ctx.bezierCurveTo(11.4, -32.2, 12.8, -30.8, 13.8, -29.6);
        ctx.closePath();
      };

      // Phản chiếu mờ lung linh trên mặt hồ băng bên dưới
      ctx.save();
      ctx.translate(0, 1.2);
      ctx.scale(1, -0.44);
      ctx.globalCompositeOperation = "screen";
      ctx.globalAlpha = 0.24;
      traceGracefulStagBody();
      ctx.fillStyle = "#9CD8FF";
      ctx.fill();
      ctx.restore();

      // 2 chân phía xa (bán trong suốt mềm, chân trước bước nhấc cong duyên dáng!)
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      ctx.fillStyle = "rgba(168,224,255,0.44)";
      ctx.beginPath();
      ctx.moveTo(8.6, -10.6);
      ctx.bezierCurveTo(12.4, -9.2, 15.6, -7.4, 15.0, -4.0);
      ctx.bezierCurveTo(14.6, -2.0, 13.6, -0.8, 14.2, 0.0);
      ctx.quadraticCurveTo(15.0, 0.4, 15.6, -0.2);
      ctx.bezierCurveTo(15.4, -2.2, 17.0, -6.0, 16.0, -8.6);
      ctx.bezierCurveTo(14.8, -10.8, 11.8, -11.8, 9.8, -12.6);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-8.2, -11.2);
      ctx.bezierCurveTo(-7.0, -7.0, -8.2, -3.4, -6.8, 0.0);
      ctx.quadraticCurveTo(-6.0, 0.4, -5.4, -0.2);
      ctx.bezierCurveTo(-6.4, -3.6, -5.2, -7.0, -6.0, -11.0);
      ctx.closePath();
      ctx.fill();

      // Thân chính Hươu Đực kiểu BÁN TRONG SUỐT PHÁT SÁNG MỜ ẢO (Ethereal Mist Core + Luminous Rim — KHÔNG bệt trắng đục!)
      const stagMistG = ctx.createRadialGradient(8, -18, 2, 2, -15, 25);
      stagMistG.addColorStop(0, "rgba(244,252,255,0.78)");
      stagMistG.addColorStop(0.50, "rgba(176,226,255,0.48)");
      stagMistG.addColorStop(1, "rgba(104,178,248,0.22)");
      traceGracefulStagBody();
      ctx.fillStyle = stagMistG;
      ctx.fill();

      // 2 lớp viền sáng bạc mềm (outer soft bloom + crisp delicate silver rim) tạo đúng chất Thần Hộ Mệnh phim HP!
      ctx.strokeStyle = "rgba(176,232,255,0.36)";
      ctx.lineWidth = 3.2;
      ctx.stroke();
      ctx.strokeStyle = "rgba(248,253,255,0.92)";
      ctx.lineWidth = 1.05;
      ctx.stroke();

      // Sương bạc che dịu phần móng chân hòa mượt xuống mặt hồ băng
      const hoofMist = ctx.createRadialGradient(0, 1, 2, 0, 1, 22);
      hoofMist.addColorStop(0, "rgba(218,244,255,0.46)");
      hoofMist.addColorStop(1, "rgba(136,200,252,0)");
      ctx.fillStyle = hoofMist;
      ctx.beginPath(); ctx.ellipse(0, 1, 22, 6.5, 0, 0, Math.PI * 2); ctx.fill();

      // Cặp gạc hình đàn hạc uốn cong uyển chuyển phát sáng 2 lớp
      const drawAntlerCurves = (aMul, lwMul) => {
        ctx.save();
        ctx.globalAlpha = aMul;
        ctx.strokeStyle = "#F4FAFF";
        ctx.lineWidth = 1.35 * lwMul;
        ctx.beginPath();
        ctx.moveTo(14.2, -30.2);
        ctx.bezierCurveTo(12.6, -35.2, 8.6, -38.6, 4.4, -43.0);
        ctx.stroke();
        ctx.lineWidth = 0.92 * lwMul;
        ctx.beginPath();
        ctx.moveTo(12.8, -33.6); ctx.quadraticCurveTo(15.6, -35.8, 17.4, -38.4);
        ctx.moveTo(10.2, -37.0); ctx.quadraticCurveTo(11.8, -40.6, 13.4, -43.6);
        ctx.moveTo(7.4, -40.0);  ctx.quadraticCurveTo(5.8, -43.0, 7.6, -45.6);
        ctx.stroke();

        ctx.lineWidth = 1.15 * lwMul;
        ctx.beginPath();
        ctx.moveTo(15.4, -30.0);
        ctx.bezierCurveTo(16.6, -34.6, 15.0, -39.0, 11.8, -43.2);
        ctx.stroke();
        ctx.lineWidth = 0.85 * lwMul;
        ctx.beginPath();
        ctx.moveTo(16.0, -34.0); ctx.quadraticCurveTo(18.8, -35.4, 20.8, -37.4);
        ctx.moveTo(14.8, -38.4); ctx.quadraticCurveTo(17.4, -40.6, 19.2, -43.0);
        ctx.stroke();
        ctx.restore();
      };
      drawAntlerCurves(0.32, 3.0);
      drawAntlerCurves(0.95, 1.0);
      ctx.restore();
      ctx.restore();

      // 2F. Khung sườn đồng cổ Đài Thiên Văn & Vòng Thiên Cầu Astrolabe mảnh khắc chia độ
      ctx.save();
      ctx.translate(cx, archTop + fy * 0.28);
      ctx.strokeStyle = "rgba(218,168,94,0.18)"; ctx.lineWidth = 1.05;
      const astR = Math.min(archHW * 0.66, fy * 0.26);
      ctx.beginPath(); ctx.arc(0, 0, astR, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(0, 0, astR * 0.96, astR * 0.32, -0.22, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(0, 0, astR * 0.42, astR * 0.96, 0.18, 0, Math.PI * 2); ctx.stroke();
      for (let k = 0; k < 24; k++) {
        const a = (Math.PI * 2 * k) / 24;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * astR * 0.95, Math.sin(a) * astR * 0.95);
        ctx.lineTo(Math.cos(a) * astR * 1.03, Math.sin(a) * astR * 1.03);
        ctx.stroke();
      }
      ctx.restore();

      ctx.strokeStyle = "rgba(216,164,86,0.24)"; ctx.lineWidth = 1.2;
      [-0.58, -0.26, 0.26, 0.58].forEach((f) => {
        ctx.beginPath(); ctx.moveTo(cx, archTop + 2); ctx.quadraticCurveTo(cx + archHW * f * 1.15, fy * 0.45, cx + archHW * f, fy); ctx.stroke();
      });
      [0.34, 0.64].forEach((ry) => {
        ctx.beginPath(); ctx.moveTo(cx - archHW, fy * ry); ctx.quadraticCurveTo(cx, fy * (ry - 0.08), cx + archHW, fy * ry); ctx.stroke();
      });

      drawWzFeatheredRays({
        srcX: M.rMoonX, srcY: M.rMoonY,
        coreRgb: "238,248,255", midRgb: "148,204,255", edgeRgb: "74,132,226",
        alpha: 0.23, targets: [-0.36, -0.14, 0.08, 0.26], raySpread: 0.21,
      });

      // Lan can đá chạm vòm Gothic thanh thoát ở chân cửa sổ Tháp Thiên Văn
      ctx.fillStyle = "#081228";
      ctx.fillRect(cx - archHW, fy - 12, archHW * 2, 12);
      ctx.strokeStyle = "rgba(218,168,94,0.42)"; ctx.lineWidth = 1.05;
      for (let bx = cx - archHW + 10; bx < cx + archHW - 6; bx += 16) {
        ctx.beginPath(); ctx.arc(bx, fy - 2, 5.2, Math.PI, 0); ctx.stroke();
      }
      ctx.fillStyle = "rgba(218,168,94,0.52)";
      ctx.fillRect(cx - archHW, fy - 12.5, archHW * 2, 1.5);
      ctx.restore();

      ctx.strokeStyle = "rgba(2,5,14,0.88)"; ctx.lineWidth = 6.0; ctx.stroke();
      ctx.strokeStyle = "rgba(218,168,94,0.68)"; ctx.lineWidth = 1.65; ctx.stroke();
      tracePointedArch(cx, archTop + 8, archHW - 8, fy, 0.48);
      ctx.strokeStyle = "rgba(174,218,255,0.34)"; ctx.lineWidth = 0.85; ctx.stroke();
      ctx.restore();

      drawApexHouseCrest(cx, archTop, Math.min(14.5, fy * 0.048), "ravenclaw");

      ctx.fillStyle = "#081226";
      ctx.fillRect(0, 0, pilW, fy); ctx.fillRect(w - pilW, 0, pilW, fy);
      ctx.fillStyle = "rgba(186,222,255,0.18)";
      ctx.fillRect(pilW - 2, 0, 2, fy); ctx.fillRect(w - pilW, 0, 2, fy);
      ctx.fillStyle = "#D8A256"; ctx.globalAlpha = 0.54;
      ctx.fillRect(0, 24, pilW, 2); ctx.fillRect(w - pilW, 24, pilW, 2);
      ctx.fillRect(0, fy - 14, pilW, 2); ctx.fillRect(w - pilW, fy - 14, pilW, 2);
      ctx.globalAlpha = 1;

      if (w >= 330) {
        drawHouseBanner(banOff, 14, banW, banH, "#1A4486", "#DCA65A", "#D8A256");
        drawHouseBanner(w - banOff, 14, banW, banH, "#1A4486", "#DCA65A", "#D8A256");
      }

      const rVig = ctx.createRadialGradient(cx, fy * 0.48, 30, cx, fy * 0.50, Math.max(w * 0.65, fy * 0.78));
      rVig.addColorStop(0, "rgba(0,0,0,0)"); rVig.addColorStop(0.65, "rgba(4,9,24,0.14)"); rVig.addColorStop(1, "rgba(2,5,14,0.60)");
      ctx.fillStyle = rVig; ctx.fillRect(0, 0, w, fy);

      ctx.save(); ctx.beginPath(); ctx.rect(0, fy, w, fh); ctx.clip();
      const rFlG = ctx.createLinearGradient(0, fy, 0, h);
      rFlG.addColorStop(0, "#050C1C"); rFlG.addColorStop(0.50, "#0F2142"); rFlG.addColorStop(1, "#040814");
      ctx.fillStyle = rFlG; ctx.fillRect(0, fy, w, fh);
      ctx.strokeStyle = "rgba(176,216,255,0.10)"; ctx.lineWidth = 1;
      const vpY = fy - fh * 1.65;
      for (let i = -5; i <= 5; i++) {
        const bx = cx + i * (w / 5.4);
        const tx = cx + (bx - cx) * ((fy - vpY) / (h - vpY));
        ctx.beginPath(); ctx.moveTo(tx, fy); ctx.lineTo(bx, h); ctx.stroke();
      }
      ctx.restore();

      drawCenterPedestalAndBeam("174,220,255", "rgba(245,252,255,0.94)", "#D8A256", 0.88, 0.27);

      return _storeCabinetBgCache(cacheKey, c);
    }

    // =========================================================================
    // NHÀ 4: HUFFLEPUFF (light) v158 — NHÀ KÍNH THẢO DƯỢC HỌC & THUNG LŨNG BÌNH MINH MẬT ONG
    //        (Nắng sớm Golden Hour · Mây Cumulus viền nắng · Quần thể Hogwarts bình minh chuẩn Scotland-Gothic ·
    //         Nhà kính Victorian kính vòm phát sáng · Hero Creature: Bằng mã Buckbeak sải cánh 100% đường cong Bézier ·
    //         Suối mật ong & Thung lũng sương sớm · Dây thường xuân & Hoa Chuông Nắng Thảo Dược phát quang!)
    // =========================================================================
    drawStoneMasonry(
      0, 0, w, fy,
      [[0, "#241B0E"], [0.52, "#382A14"], [1, "#1E160B"]],
      "rgba(255,222,124,0.075)",
      "rgba(14,9,4,0.44)"
    );

    ctx.save();
    tracePointedArch(cx, archTop, archHW, fy, 0.50);
    ctx.save();
    ctx.clip();

    // 2A. Bầu trời bình minh mật ong 6 mốc mượt + Mặt trời sớm tỏa quầng vàng ấm + Mây Cumulus viền nắng ngược
    const hSkyG = ctx.createLinearGradient(0, archTop, 0, fy);
    hSkyG.addColorStop(0, "#3A6E9A");
    hSkyG.addColorStop(0.22, "#7BAEB9");
    hSkyG.addColorStop(0.46, "#D4CB98");
    hSkyG.addColorStop(0.70, "#F3C96E");
    hSkyG.addColorStop(0.88, "#FAE19B");
    hSkyG.addColorStop(1, "#FEF0BD");
    ctx.fillStyle = hSkyG;
    ctx.fillRect(cx - archHW, archTop, archHW * 2, fy - archTop);

    const hSunHalo = ctx.createRadialGradient(M.hSunX, M.hSunY, 6, M.hSunX, M.hSunY, Math.max(archHW * 1.15, 230));
    hSunHalo.addColorStop(0, "rgba(255,254,242,0.98)");
    hSunHalo.addColorStop(0.22, "rgba(255,236,156,0.58)");
    hSunHalo.addColorStop(0.56, "rgba(246,192,76,0.20)");
    hSunHalo.addColorStop(1, "rgba(246,192,76,0)");
    ctx.fillStyle = hSunHalo;
    ctx.fillRect(cx - archHW, archTop, archHW * 2, fy - archTop);

    drawWzSoftWisps([
      [cx - archHW * 0.24, fy * 0.14, archHW * 0.46, 7.0, -0.04, 0.80],
      [cx + archHW * 0.30, fy * 0.13, archHW * 0.42, 6.5, 0.03, 0.76],
    ], "255,252,232", 0.32);

    const hCloudSc = Math.min(archHW / 185, 1.22);
    const hCloudOpt = {
      topCol: "#FFFDF6", midCol: "#FCF2D4", botCol: "#DABA84",
      shadeCol: "rgba(146,112,62,0.22)", bounceCol: "rgba(255,244,196,0.40)",
      rimCol: "rgba(255,254,246,0.96)", glowRgb: "255,238,166", glowAlpha: 0.34,
      sunDir: -1, litFromBottom: false, alpha: 0.90,
    };
    drawWzPainterlyCloud(cx + archHW * 0.44, fy * 0.22, 1.02 * hCloudSc, { ...hCloudOpt, variant: 0 });
    drawWzPainterlyCloud(cx - archHW * 0.44, fy * 0.27, 0.86 * hCloudSc, { ...hCloudOpt, variant: 1, sunDir: 1 });
    drawWzPainterlyCloud(cx + archHW * 0.06, fy * 0.16, 0.72 * hCloudSc, { ...hCloudOpt, variant: 2, alpha: 0.80 });

    // 2B. ĐỊA HÌNH CAO NGUYÊN SCOTLAND 4 TẦNG AERIAL PERSPECTIVE
    // Tầng 1: Rặng núi xa lam-ngọc pha ánh bình minh mật ong
    const farMtG = ctx.createLinearGradient(0, fy * 0.42, 0, fy * 0.72);
    farMtG.addColorStop(0, "rgba(116,148,136,0.68)");
    farMtG.addColorStop(1, "rgba(186,198,154,0.42)");
    ctx.fillStyle = farMtG;
    ctx.beginPath();
    ctx.moveTo(cx - archHW - 4, fy);
    [
      [-1.02, 0.58], [-0.70, 0.45], [-0.34, 0.55], [0.04, 0.47],
      [0.40, 0.43], [0.74, 0.51], [1.02, 0.45],
    ].forEach(([xf, yf]) => ctx.lineTo(cx + archHW * xf, fy * yf));
    ctx.lineTo(cx + archHW + 4, fy);
    ctx.closePath(); ctx.fill();

    // Viền nắng sớm nhẹ dọc sống núi xa bên trái
    ctx.strokeStyle = "rgba(255,248,204,0.44)"; ctx.lineWidth = 0.95;
    ctx.beginPath();
    ctx.moveTo(cx - archHW, fy * 0.58);
    ctx.lineTo(cx - archHW * 0.70, fy * 0.45);
    ctx.lineTo(cx - archHW * 0.34, fy * 0.55);
    ctx.lineTo(cx + archHW * 0.04, fy * 0.47);
    ctx.lineTo(cx + archHW * 0.40, fy * 0.43);
    ctx.stroke();

    // 2B-bis. QUẦN THỂ LÂU ĐÀI HOGWARTS BÌNH MINH CHUẨN SCOTLAND-GOTHIC TRÊN MỎM ĐÁ ĐÔNG!
    //         (Tháp trụ 3D đón nắng mật ong bên trái · Hành lang corbel · Mái chóp cong mềm · Chòi treo bartizan · Cầu đá Viaduct mờ)
    ctx.save();
    ctx.translate(M.hCastleX, M.hCastleY);
    const hcSc = Math.min(unit * 0.76, 0.96);
    ctx.scale(hcSc, hcSc);

    const drawDawnGothicSpire = (cfg) => {
      const { x, baseY, w: tw, h: th, roofH, corbel = false, bartizan = 0, haze = 0 } = cfg;
      const topY = baseY - th;
      ctx.save();
      if (haze > 0) ctx.globalAlpha = 1 - haze;
      // Thân tháp trụ 3D (trái ngập nắng vàng mật ong -> giữa đá rêu -> phải bóng xanh lam dịu)
      const shG = ctx.createLinearGradient(x - tw * 0.5, 0, x + tw * 0.5, 0);
      shG.addColorStop(0, "#EED898");
      shG.addColorStop(0.32, "#8F9F7C");
      shG.addColorStop(0.84, "#4C6458");
      shG.addColorStop(1, "#5F786C");
      ctx.fillStyle = shG;
      ctx.beginPath();
      ctx.moveTo(x - tw * 0.54, baseY); ctx.lineTo(x - tw * 0.48, topY);
      ctx.lineTo(x + tw * 0.48, topY); ctx.lineTo(x + tw * 0.54, baseY);
      ctx.closePath(); ctx.fill();

      if (corbel) {
        const cW = tw * 1.24, cH = 4.2;
        ctx.fillStyle = "#6F826A";
        ctx.beginPath();
        ctx.moveTo(x - tw * 0.48, topY + 2.5); ctx.lineTo(x - cW * 0.5, topY);
        ctx.lineTo(x - cW * 0.5, topY - cH); ctx.lineTo(x + cW * 0.5, topY - cH);
        ctx.lineTo(x + cW * 0.5, topY); ctx.lineTo(x + tw * 0.48, topY + 2.5);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = "rgba(255,248,208,0.68)"; ctx.lineWidth = 0.75;
        ctx.beginPath(); ctx.moveTo(x - cW * 0.5, topY - cH); ctx.lineTo(x + cW * 0.1, topY - cH); ctx.stroke();
      }

      const rBase = corbel ? topY - 4.0 : topY;
      const rHalfW = tw * (corbel ? 0.68 : 0.62);
      const rTipY = rBase - roofH;
      const rG = ctx.createLinearGradient(x - rHalfW, rBase, x + rHalfW, rBase);
      rG.addColorStop(0, "#9CA67A"); rG.addColorStop(0.42, "#5B7264"); rG.addColorStop(1, "#3B524C");
      ctx.fillStyle = rG;
      ctx.beginPath();
      ctx.moveTo(x - rHalfW, rBase + 1.0);
      ctx.quadraticCurveTo(x - rHalfW * 0.42, rBase - roofH * 0.34, x, rTipY);
      ctx.quadraticCurveTo(x + rHalfW * 0.42, rBase - roofH * 0.34, x + rHalfW, rBase + 1.0);
      ctx.quadraticCurveTo(x, rBase - 1.0, x - rHalfW, rBase + 1.0);
      ctx.closePath(); ctx.fill();

      // Viền nắng sớm cong mềm bám mép trái chóp mái & kim thu sét
      ctx.strokeStyle = "rgba(255,250,214,0.82)"; ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(x - rHalfW, rBase + 0.8);
      ctx.quadraticCurveTo(x - rHalfW * 0.42, rBase - roofH * 0.34, x, rTipY);
      ctx.lineTo(x, rTipY - 5.5);
      ctx.stroke();

      if (bartizan !== 0) {
        const bx = x + bartizan * (tw * 0.56);
        const by = topY + th * 0.28;
        const bw = Math.max(3.6, tw * 0.25);
        ctx.fillStyle = bartizan < 0 ? "#D6C488" : "#4A6256";
        ctx.fillRect(bx - bw * 0.5, by - 11, bw, 11);
        ctx.beginPath();
        ctx.moveTo(bx - bw * 0.65, by - 11); ctx.quadraticCurveTo(bx, by - 20, bx + bw * 0.65, by - 11); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    };

    // Vách đá phủ nắng sớm & Cầu Viaduct mờ nối sang sườn núi trái
    ctx.fillStyle = "rgba(76,98,82,0.72)";
    ctx.beginPath();
    ctx.moveTo(-66, 22); ctx.lineTo(-46, -2); ctx.lineTo(0, -8); ctx.lineTo(42, -2); ctx.lineTo(66, 22); ctx.closePath(); ctx.fill();
    // Cầu đá Viaduct 4 nhịp vòm nhỏ tan vào sương sớm bên trái lâu đài
    ctx.fillStyle = "rgba(92,110,88,0.62)";
    ctx.fillRect(-102, 0, 56, 3.4);
    for (let bi = 0; bi < 4; bi++) {
      const bx0 = -98 + bi * 13;
      ctx.fillRect(bx0, 3.4, 2.4, 18);
      ctx.strokeStyle = "rgba(92,110,88,0.62)"; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(bx0 + 7.6, 6.5, 4.6, Math.PI, 0); ctx.stroke();
    }

    // Đại Sảnh Đường & Cụm tháp Hogwarts bình minh xếp lớp hậu - tiền cảnh
    drawDawnGothicSpire({ x: -24, baseY: -4, w: 9,  h: 40, roofH: 19, haze: 0.28 });
    drawDawnGothicSpire({ x: 16,  baseY: -4, w: 10, h: 46, roofH: 21, haze: 0.25 });
    // Đại Sảnh Đường bên trái
    ctx.fillStyle = "#6B8068"; ctx.fillRect(-52, -22, 34, 20);
    ctx.fillStyle = "#D4C286"; ctx.fillRect(-52, -22, 10, 20);
    ctx.fillStyle = "#4B6258";
    ctx.beginPath(); ctx.moveTo(-54, -22); ctx.quadraticCurveTo(-35, -34, -16, -22); ctx.closePath(); ctx.fill();
    drawDawnGothicSpire({ x: -35, baseY: -31, w: 4.5, h: 6, roofH: 8 });
    // Các tháp chính tiền cảnh
    drawDawnGothicSpire({ x: -12, baseY: -6, w: 17, h: 66, roofH: 34, corbel: true, bartizan: -1 }); // Tháp chính
    drawDawnGothicSpire({ x: 8,   baseY: -5, w: 13, h: 52, roofH: 26, corbel: true, bartizan: 1 });  // Tháp Thiên Văn
    drawDawnGothicSpire({ x: 28,  baseY: -2, w: 12, h: 40, roofH: 20, corbel: true });               // Tháp Đồng Hồ
    drawDawnGothicSpire({ x: 44,  baseY: 2,  w: 9,  h: 30, roofH: 15 });
    ctx.restore();

    // Dải sương bình minh vàng ấm lướt qua chân vách đá Hogwarts
    drawWzSoftWisps([[cx, fy * 0.60, archHW * 0.98, 22, 0, 0.94]], "255,244,196", 0.38);

    // Tầng 2 (trung cảnh): Đồi xanh olive đón nắng bình minh
    const midHillG = ctx.createLinearGradient(0, fy * 0.54, 0, fy * 0.86);
    midHillG.addColorStop(0, "#83A55C");
    midHillG.addColorStop(0.55, "#5A8046");
    midHillG.addColorStop(1, "#3B5B32");
    ctx.fillStyle = midHillG;
    ctx.beginPath();
    ctx.moveTo(cx - archHW - 4, fy);
    ctx.lineTo(cx - archHW - 4, fy * 0.66);
    ctx.quadraticCurveTo(cx - archHW * 0.42, fy * 0.54, cx + archHW * 0.04, fy * 0.66);
    ctx.quadraticCurveTo(cx + archHW * 0.52, fy * 0.56, cx + archHW + 4, fy * 0.65);
    ctx.lineTo(cx + archHW + 4, fy);
    ctx.closePath(); ctx.fill();

    ctx.strokeStyle = "rgba(255,246,184,0.58)"; ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx - archHW, fy * 0.66);
    ctx.quadraticCurveTo(cx - archHW * 0.42, fy * 0.54, cx + archHW * 0.04, fy * 0.66);
    ctx.stroke();

    // 2B-ter. NHÀ KÍNH THẢO DƯỢC HỌC VICTORIAN (HERBOLOGY GLASSHOUSE CONSERVATORY #17) TRÊN ĐỒI TRÁI!
    //         (Vòm kính bán cầu trung tâm + 2 cánh mái vòm kính khung sắt rèn thanh thoát + ánh thảo dược ấm bên trong!)
    ctx.save();
    ctx.translate(M.hGlassX, M.hGlassY);
    const ghSc = Math.min(unit * 0.92, 1.12);
    ctx.scale(ghSc, ghSc);

    // Quầng phản sáng thủy tinh nắng sớm quanh mái vòm nhà kính
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    const ghGlow = ctx.createRadialGradient(0, -14, 2, 0, -14, 34);
    ghGlow.addColorStop(0, "rgba(255,252,216,0.64)");
    ghGlow.addColorStop(0.55, "rgba(246,214,116,0.22)");
    ghGlow.addColorStop(1, "rgba(246,214,116,0)");
    ctx.fillStyle = ghGlow; ctx.beginPath(); ctx.arc(0, -14, 34, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Hai cánh nhà kính vòm trụ 2 bên
    const drawGlassWing = (wx0, ww, wh) => {
      const wg = ctx.createLinearGradient(wx0, -wh - 6, wx0, 0);
      wg.addColorStop(0, "rgba(255,253,234,0.88)");
      wg.addColorStop(0.55, "rgba(216,238,196,0.72)");
      wg.addColorStop(1, "rgba(138,176,118,0.78)");
      ctx.fillStyle = wg;
      ctx.strokeStyle = "#344630"; ctx.lineWidth = 0.95;
      ctx.beginPath();
      ctx.moveTo(wx0 - ww * 0.5, 0); ctx.lineTo(wx0 - ww * 0.5, -wh * 0.55);
      ctx.quadraticCurveTo(wx0, -wh - 5, wx0 + ww * 0.5, -wh * 0.55);
      ctx.lineTo(wx0 + ww * 0.5, 0); ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Sườn sắt rèn mảnh
      ctx.strokeStyle = "rgba(44,62,40,0.52)"; ctx.lineWidth = 0.65;
      [-0.22, 0, 0.22].forEach((f) => {
        ctx.beginPath(); ctx.moveTo(wx0 + ww * f, -wh * 0.92); ctx.lineTo(wx0 + ww * f, 0); ctx.stroke();
      });
    };
    drawGlassWing(-22, 22, 13);
    drawGlassWing(22, 22, 13);

    // Mái vòm kính bán cầu trung tâm kiểu Kew Gardens / Hogwarts Conservatory!
    const domeG = ctx.createLinearGradient(-15, -28, 15, 0);
    domeG.addColorStop(0, "rgba(255,254,240,0.94)");
    domeG.addColorStop(0.45, "rgba(226,242,202,0.82)");
    domeG.addColorStop(1, "rgba(126,164,116,0.84)");
    ctx.fillStyle = domeG;
    ctx.strokeStyle = "#2E3E2A"; ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(-15, 0); ctx.lineTo(-15, -13);
    ctx.bezierCurveTo(-15, -25, -6, -29, 0, -31);
    ctx.bezierCurveTo(6, -29, 15, -25, 15, -13);
    ctx.lineTo(15, 0); ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Tán cây xanh mờ & ánh đèn thảo dược vàng dịu tỏa bên trong lồng kính
    const innerPlantG = ctx.createRadialGradient(0, -6, 1, 0, -6, 11);
    innerPlantG.addColorStop(0, "rgba(255,232,126,0.58)");
    innerPlantG.addColorStop(1, "rgba(74,132,58,0.22)");
    ctx.fillStyle = innerPlantG; ctx.beginPath(); ctx.arc(0, -6, 11, Math.PI, 0); ctx.fill();

    // Khung sườn vòm sắt rèn & chóp đồng trên đỉnh mái vòm nhà kính
    ctx.strokeStyle = "rgba(42,58,38,0.58)"; ctx.lineWidth = 0.72;
    [-7.5, 0, 7.5].forEach((ox) => {
      ctx.beginPath(); ctx.moveTo(0, -30.5); ctx.quadraticCurveTo(ox * 1.35, -16, ox, 0); ctx.stroke();
    });
    ctx.beginPath(); ctx.moveTo(-15, -13); ctx.lineTo(15, -13); ctx.stroke();
    // Vệt phản quang nắng trắng trên kính vòm trái
    ctx.strokeStyle = "rgba(255,255,248,0.86)"; ctx.lineWidth = 1.35;
    ctx.beginPath(); ctx.moveTo(-11, -15); ctx.quadraticCurveTo(-9, -23, -3, -27); ctx.stroke();
    // Chóp kim nhọn đỉnh vòm & chân tường đá thấp
    ctx.strokeStyle = "#524426"; ctx.lineWidth = 1.0;
    ctx.beginPath(); ctx.moveTo(0, -31); ctx.lineTo(0, -36); ctx.stroke();
    ctx.fillStyle = "#5A5038";
    ctx.fillRect(-34, -2.5, 68, 4.2);
    ctx.restore();

    // 2B-quater. HERO CREATURE: BẰNG MÃ BUCKBEAK (HIPPOGRIFF #49/#65) SẢI CÁNH TRONG NẮNG BÌNH MINH!
    //            100% ĐƯỜNG CONG BÉZIER UYỂN CHUYỂN NGANG TẦM HƯƠU THẦN HỘ MỆNH & PHƯỢNG HOÀNG FAWKES!
    ctx.save();
    const bkX = M.hBuckbeakX;
    const bkY = M.hBuckbeakY;
    const bkSc = Math.min(unit * 1.00, 1.24);
    ctx.translate(bkX, bkY);
    ctx.rotate(-0.08);
    ctx.scale(bkSc, bkSc);

    // 1. Quầng sáng bình minh mật ong phía sau sải cánh Buckbeak (screen blend)
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    const bkAura = ctx.createRadialGradient(-2, -6, 3, -2, -6, 48);
    bkAura.addColorStop(0, "rgba(255,254,236,0.72)");
    bkAura.addColorStop(0.36, "rgba(255,232,148,0.34)");
    bkAura.addColorStop(0.72, "rgba(246,196,86,0.10)");
    bkAura.addColorStop(1, "rgba(246,196,86,0)");
    ctx.fillStyle = bkAura; ctx.beginPath(); ctx.arc(-2, -6, 48, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // 2. Cánh xa (cánh trái vươn cao phía sau đón nắng — lông xám bạc sáng)
    const bkFarW = ctx.createLinearGradient(-4, -28, 12, -4);
    bkFarW.addColorStop(0, "#FFFDF6");
    bkFarW.addColorStop(0.45, "#CBD6DF");
    bkFarW.addColorStop(1, "#6C7C8C");
    ctx.fillStyle = bkFarW;
    ctx.beginPath();
    ctx.moveTo(2, -5);
    ctx.bezierCurveTo(-2, -18, -10, -28, -22, -31); // Mép trước cánh xa cong cao
    ctx.bezierCurveTo(-18, -24, -14, -20, -21, -19); // Lông cánh xa 1
    ctx.bezierCurveTo(-15, -16, -11, -14, -16, -11); // Lông cánh xa 2
    ctx.bezierCurveTo(-10, -10, -6, -8, -9, -4);     // Lông cánh xa 3
    ctx.quadraticCurveTo(-3, -3, 4, -1);
    ctx.closePath();
    ctx.fill();

    // 3. Thân Bằng mã (nửa sau ngựa xám bạc thon gọn + đuôi ngựa cong bay + chân sau co duyên dáng + nửa trước đại bàng oai vệ!)
    // Đuôi ngựa bạc uốn cong mềm 2 lọn bay ra sau
    const tailG = ctx.createLinearGradient(-15, 2, -34, 14);
    tailG.addColorStop(0, "#8E9BA8"); tailG.addColorStop(0.6, "#C4CFD8"); tailG.addColorStop(1, "rgba(255,248,224,0.75)");
    ctx.fillStyle = tailG;
    ctx.beginPath();
    ctx.moveTo(-16, 1.5);
    ctx.bezierCurveTo(-22, 1.0, -28, 5.5, -34, 11.5);
    ctx.bezierCurveTo(-28, 10.5, -24, 9.5, -29, 14.2);
    ctx.bezierCurveTo(-23, 11.2, -18, 7.5, -14, 4.5);
    ctx.closePath();
    ctx.fill();

    // Hai chân sau ngựa co mềm theo tư thế lướt gió + móng guốc tối mảnh
    ctx.fillStyle = "#5F6E7C";
    ctx.beginPath();
    ctx.moveTo(-12, 3.5);
    ctx.bezierCurveTo(-15, 8.2, -20, 10.6, -24, 14.2);
    ctx.lineTo(-22.2, 15.2);
    ctx.bezierCurveTo(-18, 11.6, -13, 9.8, -9, 5.4);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#7D8C9A";
    ctx.beginPath();
    ctx.moveTo(-9.5, 4.2);
    ctx.bezierCurveTo(-11.5, 9.4, -15.5, 12.2, -18.5, 16.4);
    ctx.lineTo(-16.5, 17.2);
    ctx.bezierCurveTo(-13.5, 13.0, -9.2, 10.6, -6.4, 5.6);
    ctx.closePath(); ctx.fill();

    // Cặp vuốt đại bàng (móng trước) co gọn dưới ngực ức
    ctx.strokeStyle = "#C89844"; ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.moveTo(6.5, 4.2); ctx.quadraticCurveTo(10.5, 8.2, 8.2, 11.2);
    ctx.moveTo(8.2, 11.2); ctx.lineTo(10.8, 12.2); ctx.moveTo(8.2, 11.2); ctx.lineTo(7.2, 13.2);
    ctx.stroke();

    // Khối thân liền mạch (Đầu đại bàng -> cổ lông trắng -> ngực ức nở -> eo ngựa -> mông tròn!)
    const bkBodyG = ctx.createLinearGradient(-16, -10, 22, 6);
    bkBodyG.addColorStop(0, "#6E7E8C");
    bkBodyG.addColorStop(0.45, "#A8B5C2");
    bkBodyG.addColorStop(0.78, "#E6ECF2");
    bkBodyG.addColorStop(1, "#FFFDF6");
    ctx.fillStyle = bkBodyG;
    ctx.beginPath();
    ctx.moveTo(18.5, -10.2);                                   // Đỉnh sọ đại bàng
    ctx.bezierCurveTo(16.0, -11.4, 13.4, -10.8, 11.2, -8.8);   // Gáy & chỏm lông sau đầu
    ctx.bezierCurveTo(8.8, -6.6, 5.6, -5.8, 1.5, -4.6);        // Vai
    ctx.bezierCurveTo(-4.8, -3.4, -11.8, -2.6, -16.8, 0.8);    // Sống lưng ngựa cong mềm
    ctx.bezierCurveTo(-18.2, 2.2, -16.8, 4.8, -13.2, 5.4);     // Mông tròn
    ctx.bezierCurveTo(-7.2, 5.8, -0.8, 5.4, 5.2, 5.6);         // Bụng thon
    ctx.bezierCurveTo(10.4, 5.6, 13.6, 2.8, 15.2, -1.6);       // Ức đại bàng cong tròn
    ctx.bezierCurveTo(16.2, -4.6, 18.2, -6.2, 20.6, -7.2);     // Cổ họng
    ctx.bezierCurveTo(21.2, -8.6, 20.2, -9.8, 18.5, -10.2);
    ctx.closePath();
    ctx.fill();

    // Mỏ đại bàng cong sắc màu vàng hổ phách + chấm mắt sắc sảo
    ctx.fillStyle = "#E8B03C";
    ctx.strokeStyle = "#5C3E14"; ctx.lineWidth = 0.65;
    ctx.beginPath();
    ctx.moveTo(19.6, -9.6);
    ctx.bezierCurveTo(22.8, -9.6, 24.8, -8.0, 24.4, -6.0);
    ctx.quadraticCurveTo(22.6, -7.2, 19.8, -7.0);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#2C2418";
    ctx.beginPath(); ctx.arc(18.6, -8.6, 0.85, 0, Math.PI * 2); ctx.fill();

    // 4. Cánh gần (cánh phải sải rộng hùng tráng về sau-trên với 5 lông cánh sơ cấp uốn cong mượt!)
    const bkNearW = ctx.createLinearGradient(-34, -18, 8, 4);
    bkNearW.addColorStop(0, "#FFFDF6");
    bkNearW.addColorStop(0.28, "#DCE5EE");
    bkNearW.addColorStop(0.68, "#8A9AA8");
    bkNearW.addColorStop(1, "#4E5E6E");
    ctx.fillStyle = bkNearW;
    ctx.beginPath();
    ctx.moveTo(5, -2.5);
    ctx.bezierCurveTo(-6, -11.5, -18, -19.5, -35, -19.0);  // Mép trước cánh gần sải rộng
    ctx.bezierCurveTo(-29, -14.2, -24, -12.0, -32, -10.2); // Lông sơ cấp 1
    ctx.bezierCurveTo(-25, -8.2, -20, -7.0, -27, -4.4);    // Lông sơ cấp 2
    ctx.bezierCurveTo(-20, -3.6, -15, -3.0, -21, 0.2);     // Lông sơ cấp 3
    ctx.bezierCurveTo(-14, -0.2, -9, 0.4, -14, 3.4);       // Lông thứ cấp 4
    ctx.bezierCurveTo(-7, 2.2, -1, 1.8, 5, 2.4);
    ctx.closePath();
    ctx.fill();

    // 5. Viền nắng bình minh rực sáng (`screen` blend) chạy dọc sống cánh, đầu & sống lưng Buckbeak!
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    ctx.strokeStyle = "rgba(255,252,216,0.95)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(5, -2.5); ctx.bezierCurveTo(-6, -11.5, -18, -19.5, -35, -19.0);
    ctx.moveTo(2, -5.0); ctx.bezierCurveTo(-2, -18, -10, -28, -22, -31);
    ctx.moveTo(18.5, -10.2); ctx.bezierCurveTo(16.0, -11.4, 13.4, -10.8, 11.2, -8.8);
    ctx.stroke();
    ctx.restore();
    ctx.restore();

    // Dòng suối nhỏ phản chiếu ánh nắng bình minh thuôn xa theo phối cảnh
    const strmG = ctx.createLinearGradient(cx, fy * 0.66, cx, fy * 0.94);
    strmG.addColorStop(0, "rgba(255,248,214,0.34)");
    strmG.addColorStop(0.55, "rgba(248,224,142,0.56)");
    strmG.addColorStop(1, "rgba(196,214,158,0.16)");
    ctx.fillStyle = strmG;
    ctx.beginPath();
    ctx.moveTo(cx - 2, fy * 0.65);
    ctx.bezierCurveTo(cx + 18, fy * 0.72, cx - 18, fy * 0.81, cx + 12, fy * 0.95);
    ctx.lineTo(cx - 10, fy * 0.95);
    ctx.bezierCurveTo(cx - 28, fy * 0.81, cx + 10, fy * 0.72, cx - 5, fy * 0.65);
    ctx.closePath(); ctx.fill();

    // Sương sớm vàng mật ong la đà sát mặt thung lũng
    drawWzSoftWisps([
      [cx - archHW * 0.28, fy * 0.74, archHW * 0.62, 22, 0, 0.92],
      [cx + archHW * 0.30, fy * 0.76, archHW * 0.58, 20, 0, 0.88],
    ], "255,246,198", 0.32);

    // Tầng 3 (tiền cảnh): Sườn đồi xanh rêu đậm + Tán rừng hữu cơ 2 bên
    const foreHillG = ctx.createLinearGradient(0, fy * 0.72, 0, fy);
    foreHillG.addColorStop(0, "#4B7438");
    foreHillG.addColorStop(0.55, "#345628");
    foreHillG.addColorStop(1, "#223A1C");
    ctx.fillStyle = foreHillG;
    ctx.beginPath();
    ctx.moveTo(cx - archHW - 4, fy);
    ctx.lineTo(cx - archHW - 4, fy * 0.76);
    ctx.quadraticCurveTo(cx - archHW * 0.24, fy * 0.69, cx + archHW * 0.26, fy * 0.80);
    ctx.quadraticCurveTo(cx + archHW * 0.70, fy * 0.72, cx + archHW + 4, fy * 0.78);
    ctx.lineTo(cx + archHW + 4, fy);
    ctx.closePath(); ctx.fill();

    ctx.fillStyle = "#294620";
    ctx.beginPath();
    ctx.moveTo(cx - archHW - 4, fy * 0.84);
    for (let x = cx - archHW - 4; x <= cx - archHW * 0.28; x += 6) {
      const u = (x - (cx - archHW)) / (archHW * 0.72);
      const bump = (8 + Math.abs(Math.sin(x * 0.28)) * 7 + Math.abs(Math.cos(x * 0.62)) * 4) * (1 - u * 0.76);
      ctx.lineTo(x, fy * 0.80 - bump);
    }
    ctx.lineTo(cx - archHW * 0.26, fy * 0.86);
    ctx.closePath(); ctx.fill();

    ctx.beginPath();
    ctx.moveTo(cx + archHW + 4, fy * 0.84);
    for (let x = cx + archHW + 4; x >= cx + archHW * 0.30; x -= 6) {
      const u = ((cx + archHW) - x) / (archHW * 0.70);
      const bump = (8 + Math.abs(Math.sin(x * 0.26 + 1.4)) * 7 + Math.abs(Math.cos(x * 0.58)) * 4) * (1 - u * 0.76);
      ctx.lineTo(x, fy * 0.81 - bump);
    }
    ctx.lineTo(cx + archHW * 0.28, fy * 0.86);
    ctx.closePath(); ctx.fill();

    // 2C. Khung sườn kính Nhà kính Victorian mảnh + Dây thường xuân hữu cơ & Hoa Chuông Nắng Thảo Dược phát quang!
    ctx.strokeStyle = "rgba(42,34,20,0.38)"; ctx.lineWidth = 1.5;
    [-0.64, -0.32, 0.32, 0.64].forEach((f) => {
      ctx.beginPath(); ctx.moveTo(cx, archTop + 2); ctx.quadraticCurveTo(cx + archHW * f * 1.1, fy * 0.44, cx + archHW * f, fy); ctx.stroke();
    });
    [0.32, 0.62, 0.84].forEach((ry) => {
      ctx.beginPath(); ctx.moveTo(cx - archHW, fy * ry); ctx.quadraticCurveTo(cx, fy * (ry - 0.06), cx + archHW, fy * ry); ctx.stroke();
    });

    // Helper vẽ bông Hoa Chuông Nắng Thảo Dược (Golden Sun-Bell Blossom — hình chuông cong thanh mảnh phát sáng dịu!)
    const drawSunBellFlower = (fx0, fy0, fsc = 1, tiltA = 0.15) => {
      ctx.save();
      ctx.translate(fx0, fy0);
      ctx.rotate(tiltA);
      ctx.scale(fsc, fsc);
      const fg = ctx.createRadialGradient(0, 3, 0.6, 0, 3, 9.5);
      fg.addColorStop(0, "rgba(255,248,196,0.72)");
      fg.addColorStop(0.50, "rgba(255,204,74,0.26)");
      fg.addColorStop(1, "rgba(255,204,74,0)");
      ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(0, 3, 9.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#FFE88A";
      ctx.strokeStyle = "rgba(140,86,18,0.45)"; ctx.lineWidth = 0.55;
      ctx.beginPath();
      ctx.moveTo(0, -1.5);
      ctx.bezierCurveTo(2.8, -0.5, 3.6, 3.2, 4.2, 5.4);
      ctx.quadraticCurveTo(1.8, 4.2, 0, 5.6);
      ctx.quadraticCurveTo(-1.8, 4.2, -4.2, 5.4);
      ctx.bezierCurveTo(-3.6, 3.2, -2.8, -0.5, 0, -1.5);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#FFFCE0"; ctx.beginPath(); ctx.arc(0, 4.8, 0.9, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    };

    const drawBotanicalVine = (vx, vy, len, dir) => {
      ctx.save();
      ctx.strokeStyle = "rgba(34,68,28,0.82)"; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(vx, vy); ctx.bezierCurveTo(vx + dir * 9, vy + len * 0.35, vx - dir * 7, vy + len * 0.70, vx + dir * 4, vy + len); ctx.stroke();
      for (let i = 1; i <= 9; i++) {
        const t = i / 9.5;
        const lx = vx + Math.sin(t * Math.PI * 2.2) * 4.5 * dir;
        const ly = vy + len * t;
        const sgn = i % 2 === 0 ? 1 : -1;
        ctx.fillStyle = i % 3 === 0 ? "rgba(132,182,76,0.88)" : "rgba(54,104,42,0.88)";
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.quadraticCurveTo(lx + sgn * 5.2, ly - 1.8, lx + sgn * 6.8, ly + 2.8);
        ctx.quadraticCurveTo(lx + sgn * 2.2, ly + 3.4, lx, ly);
        ctx.fill();
        if (i === 4 || i === 8) {
          drawSunBellFlower(lx + sgn * 1.6, ly + 1.5, 0.72 * unit, sgn * 0.22);
        }
      }
      ctx.restore();
    };
    drawBotanicalVine(cx - archHW * 0.76, archTop + 20, fy * 0.44, 1);
    drawBotanicalVine(cx - archHW * 0.56, archTop + 14, fy * 0.28, -1);
    drawBotanicalVine(cx + archHW * 0.76, archTop + 20, fy * 0.46, -1);
    drawBotanicalVine(cx + archHW * 0.54, archTop + 14, fy * 0.29, 1);

    // Cụm thảo dược dương xỉ & hoa chuông nắng mọc mềm 2 góc bệ cửa kính phía dưới
    [-1, 1].forEach((side) => {
      const bx0 = cx + side * archHW * 0.74;
      const by0 = fy - 11;
      ctx.save(); ctx.translate(bx0, by0);
      for (let k = -2; k <= 2; k++) {
        const ang = k * 0.28 - side * 0.2;
        const fh0 = (14 + (2 - Math.abs(k)) * 4) * unit;
        ctx.fillStyle = k % 2 === 0 ? "#4D823A" : "#345E28";
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(Math.sin(ang) * fh0 * 0.6 - 2.5, -fh0 * 0.55, Math.sin(ang) * fh0, -fh0);
        ctx.quadraticCurveTo(Math.sin(ang) * fh0 * 0.6 + 2.5, -fh0 * 0.55, 0, 0);
        ctx.fill();
      }
      drawSunBellFlower(-side * 5 * unit, -13 * unit, 0.85 * unit, -side * 0.30);
      ctx.restore();
    });

    drawWzFeatheredRays({
      srcX: M.hSunX, srcY: M.hSunY,
      coreRgb: "255,252,224", midRgb: "255,224,112", edgeRgb: "226,164,34",
      alpha: 0.27, targets: [-0.28, -0.04, 0.20, 0.42], raySpread: 0.24,
    });

    // Bệ tường đá & gỗ sồi sạch sẽ ở chân cửa kính
    ctx.fillStyle = "#3E2E18";
    ctx.fillRect(cx - archHW, fy - 11, archHW * 2, 11);
    ctx.fillStyle = "rgba(242,194,64,0.52)";
    ctx.fillRect(cx - archHW, fy - 11.5, archHW * 2, 1.4);
    ctx.restore();

    ctx.strokeStyle = "rgba(20,14,6,0.82)"; ctx.lineWidth = 6.0; ctx.stroke();
    ctx.strokeStyle = "rgba(242,190,52,0.74)"; ctx.lineWidth = 1.75; ctx.stroke();
    tracePointedArch(cx, archTop + 8, archHW - 8, fy, 0.50);
    ctx.strokeStyle = "rgba(255,232,140,0.44)"; ctx.lineWidth = 0.85; ctx.stroke();
    ctx.restore();

    drawApexHouseCrest(cx, archTop, Math.min(14.5, fy * 0.048), "hufflepuff");

    ctx.fillStyle = "#261D10";
    ctx.fillRect(0, 0, pilW, fy); ctx.fillRect(w - pilW, 0, pilW, fy);
    ctx.fillStyle = "rgba(255,226,120,0.24)";
    ctx.fillRect(pilW - 2, 0, 2, fy); ctx.fillRect(w - pilW, 0, 2, fy);
    ctx.fillStyle = "#F0BC32"; ctx.globalAlpha = 0.62;
    ctx.fillRect(0, 24, pilW, 2); ctx.fillRect(w - pilW, 24, pilW, 2);
    ctx.fillRect(0, fy - 14, pilW, 2); ctx.fillRect(w - pilW, fy - 14, pilW, 2);
    ctx.globalAlpha = 1;

    if (w >= 330) {
      drawHouseBanner(banOff, 14, banW, banH, "#EAB422", "#201B14", "#F2C440", 0.92);
      drawHouseBanner(w - banOff, 14, banW, banH, "#EAB422", "#201B14", "#F2C440", 0.92);
    }

    [M.hLanternL, M.hLanternR].forEach(([lx, ly]) => {
      ctx.save(); ctx.translate(lx, ly);
      const lg = ctx.createRadialGradient(0, 0, 2, 0, 0, 32);
      lg.addColorStop(0, "rgba(255,244,174,0.62)"); lg.addColorStop(0.45, "rgba(244,190,56,0.20)"); lg.addColorStop(1, "rgba(244,190,56,0)");
      ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(0, 0, 32, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#3A2C16"; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(0, -ly); ctx.lineTo(0, -8); ctx.stroke();
      ctx.fillStyle = "#FFF4B8"; ctx.strokeStyle = "#9C7218"; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.roundRect(-5, -7, 10, 14, 2.5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#2A2012";
      ctx.beginPath(); ctx.moveTo(-6.5, -7); ctx.lineTo(0, -11); ctx.lineTo(6.5, -7); ctx.closePath(); ctx.fill();
      ctx.restore();
    });

    const hVig = ctx.createRadialGradient(cx, fy * 0.46, 36, cx, fy * 0.48, Math.max(w * 0.68, fy * 0.80));
    hVig.addColorStop(0, "rgba(0,0,0,0)"); hVig.addColorStop(0.68, "rgba(28,20,8,0.08)"); hVig.addColorStop(1, "rgba(18,12,5,0.44)");
    ctx.fillStyle = hVig; ctx.fillRect(0, 0, w, fy);

    ctx.save(); ctx.beginPath(); ctx.rect(0, fy, w, fh); ctx.clip();
    const hFlG = ctx.createLinearGradient(0, fy, 0, h);
    hFlG.addColorStop(0, "#241B0D"); hFlG.addColorStop(0.45, "#3E2F17"); hFlG.addColorStop(1, "#1C1409");
    ctx.fillStyle = hFlG; ctx.fillRect(0, fy, w, fh);
    ctx.strokeStyle = "rgba(255,224,116,0.12)"; ctx.lineWidth = 1;
    const vpY = fy - fh * 1.65;
    for (let i = -5; i <= 5; i++) {
      const bx = cx + i * (w / 5.4);
      const tx = cx + (bx - cx) * ((fy - vpY) / (h - vpY));
      ctx.beginPath(); ctx.moveTo(tx, fy); ctx.lineTo(bx, h); ctx.stroke();
    }
    const hFloorSheen = ctx.createRadialGradient(cx, fy + fh * 0.30, 8, cx, fy + fh * 0.52, w * 0.48);
    hFloorSheen.addColorStop(0, "rgba(255,232,142,0.24)");
    hFloorSheen.addColorStop(0.6, "rgba(218,166,64,0.08)");
    hFloorSheen.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = hFloorSheen;
    ctx.fillRect(0, fy, w, fh);
    ctx.restore();

    drawCenterPedestalAndBeam("255,218,86", "rgba(255,252,226,0.94)", "#F0BC32", 0.90, 0.28);

    return _storeCabinetBgCache(cacheKey, c);
  }


  // =========================================================================
  // 0D. PHONG CÁCH CHIIKAWA v148 — KHÔI PHỤC NỀN v135 + MÂY MÀU NƯỚC & ÁNH SÁNG VOLUMETRIC PHỐI HỢP 4 THẾ GIỚI
  //     (CHIIKAWA · USAGI · MOMONGA · HACHIWARE)
  // =========================================================================
  if (surf === "chiikawa") {
    const cx = w * 0.5;
    const isCkDark = isDark || isMid;
    const isCkSand = key === "sand";
    const isCkIce = key === "ice";
    const ink = isCkDark ? "#203352" : isCkSand ? "#4D3324" : "#4A3634";

    // --- Shared Storybook Lighting, Depth & Natural Terrain Helpers ---
    const drawSparkle4 = (sx, sy, r, col = "#FFFDF0", glowRgb = "255,244,186", a = 0.92) => {
      ctx.save();
      ctx.translate(sx, sy);
      ctx.globalAlpha = a;
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 2.8);
      g.addColorStop(0, `rgba(${glowRgb}, 0.72)`);
      g.addColorStop(0.5, `rgba(${glowRgb}, 0.22)`);
      g.addColorStop(1, `rgba(${glowRgb}, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, r * 2.8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.45);
      ctx.quadraticCurveTo(r * 0.2, -r * 0.2, r * 1.45, 0);
      ctx.quadraticCurveTo(r * 0.2, r * 0.2, 0, r * 1.45);
      ctx.quadraticCurveTo(-r * 0.2, r * 0.2, -r * 1.45, 0);
      ctx.quadraticCurveTo(-r * 0.2, -r * 0.2, 0, -r * 1.45);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    // Mây bông màu nước đa múi không viền cứng (bắt sáng đúng hướng Mặt trời / Trăng & nhuốm màu khí quyển)
    const drawCkPainterlyCloud = (clx, cly, sc, opts = {}) => {
      const {
        topCol = "#FFFFFF",
        midCol = "#F8FAFF",
        botCol = "#D8E8F8",
        shadeCol = "rgba(176,204,236,0.36)",
        bounceCol = "rgba(255,244,230,0.22)",
        rimCol = "rgba(255,254,242,0.90)",
        glowRgb = "255,248,224",
        glowAlpha = 0.36,
        sunDir = 1,
        alpha = 0.96,
        variant = 0,
      } = opts;
      const puffs =
        variant === 1
          ? [
              [-30, 5.5, 11.5], [-17, -2.2, 15.8], [-1, -9.0, 18.2],
              [15, -3.5, 15.2], [29, 4.5, 11.2], [1, 5.8, 16.5],
              [-15, 6.8, 12.6], [16, 6.2, 12.6],
            ]
          : variant === 2
          ? [
              [-24, 4.8, 10.8], [-11, -4.6, 14.6], [4, -7.2, 16.4],
              [18, -1.6, 13.4], [27, 5.2, 9.6], [2, 5.8, 14.2],
              [-12, 6.2, 11.2],
            ]
          : [
              [-33, 5.8, 12.2], [-19, -3.6, 16.6], [-2, -10.8, 19.6],
              [15, -5.2, 16.2], [29, 3.0, 12.6], [37, 7.2, 9.0],
              [-13, 7.2, 13.6], [8, 7.2, 14.6], [23, 7.4, 11.6],
            ];

      ctx.save();
      ctx.translate(clx, cly);
      ctx.scale(sc, sc);
      ctx.globalAlpha = alpha;

      // 1. Quầng khí quyển mềm phía nguồn sáng sau lưng đám mây
      const hg = ctx.createRadialGradient(sunDir * 8, -11, 3, sunDir * 4, -5, 50);
      hg.addColorStop(0, `rgba(${glowRgb}, ${glowAlpha.toFixed(3)})`);
      hg.addColorStop(0.55, `rgba(${glowRgb}, ${(glowAlpha * 0.28).toFixed(3)})`);
      hg.addColorStop(1, `rgba(${glowRgb}, 0)`);
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.ellipse(sunDir * 4, -5, 50, 29, 0, 0, Math.PI * 2);
      ctx.fill();

      // 2. Đường bao đám mây liền khối mềm mại
      const traceCloudSilhouette = () => {
        ctx.beginPath();
        for (let i = 0; i < puffs.length; i++) {
          const [px, py, pr] = puffs[i];
          ctx.moveTo(px + pr, py);
          ctx.arc(px, py, pr, 0, Math.PI * 2);
        }
        ctx.ellipse(1, 9.4, variant === 2 ? 26.5 : 34, 8.6, 0, 0, Math.PI * 2);
      };

      const bodyG = ctx.createLinearGradient(0, -29, 0, 18);
      bodyG.addColorStop(0, topCol);
      bodyG.addColorStop(0.52, midCol);
      bodyG.addColorStop(1, botCol);
      traceCloudSilhouette();
      ctx.fillStyle = bodyG;
      ctx.fill();

      // 3. Đổ khối bụng mây mềm nhiều múi + ánh phản xạ mặt đất dịu (ambient bounce)
      ctx.save();
      traceCloudSilhouette();
      ctx.clip();
      const underG = ctx.createLinearGradient(0, 0, 0, 18);
      underG.addColorStop(0, "rgba(0,0,0,0)");
      underG.addColorStop(0.42, shadeCol);
      underG.addColorStop(0.84, shadeCol);
      underG.addColorStop(1, bounceCol);
      ctx.fillStyle = underG;
      ctx.beginPath();
      ctx.ellipse(-13, 11.4, 22, 9.5, -0.05, 0, Math.PI * 2);
      ctx.ellipse(11, 10.8, 24, 9.5, 0.05, 0, Math.PI * 2);
      ctx.fill();

      // 4. Viền bắt sáng rim-light mềm trên đỉnh các múi mây hướng về nguồn sáng
      const topPuffs = puffs.slice(0, 5);
      for (let i = 0; i < topPuffs.length; i++) {
        const [px, py, pr] = topPuffs[i];
        const rg = ctx.createRadialGradient(
          px + sunDir * pr * 0.25, py - pr * 0.38, 0.5,
          px + sunDir * pr * 0.12, py - pr * 0.20, pr * 0.86
        );
        rg.addColorStop(0, rimCol);
        rg.addColorStop(0.52, "rgba(255,255,255,0.12)");
        rg.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(px + sunDir * pr * 0.12, py - pr * 0.20, pr * 0.86, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      ctx.restore();
    };

    // Dải mây tầng cao mảnh (cirrus wisps) tạo độ sâu bầu trời trên cả PC rộng lẫn iPhone
    const drawCkCirrusWisps = (wisps, rgb, maxA = 0.26) => {
      ctx.save();
      for (let i = 0; i < wisps.length; i++) {
        const [wx, wy, rxW, ryW, rot, mul] = wisps[i];
        ctx.save();
        ctx.translate(wx, wy);
        ctx.rotate(rot || 0);
        ctx.scale(1, ryW / Math.max(1, rxW));
        const wg = ctx.createRadialGradient(0, 0, 2, 0, 0, rxW);
        wg.addColorStop(0, `rgba(${rgb}, ${(maxA * (mul ?? 1)).toFixed(3)})`);
        wg.addColorStop(0.55, `rgba(${rgb}, ${(maxA * 0.42 * (mul ?? 1)).toFixed(3)})`);
        wg.addColorStop(1, `rgba(${rgb}, 0)`);
        ctx.fillStyle = wg;
        ctx.beginPath();
        ctx.arc(0, 0, rxW, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    };

    // Sương khí quyển chân đồi mềm (tách lớp tầng xa - trung - gần tự nhiên)
    const drawCkValleyHaze = (yCenter, halfH, rgb, alpha = 0.24) => {
      const hg = ctx.createLinearGradient(0, yCenter - halfH, 0, yCenter + halfH);
      hg.addColorStop(0, `rgba(${rgb}, 0)`);
      hg.addColorStop(0.5, `rgba(${rgb}, ${alpha.toFixed(3)})`);
      hg.addColorStop(1, `rgba(${rgb}, 0)`);
      ctx.fillStyle = hg;
      ctx.fillRect(0, yCenter - halfH, w, halfH * 2);
    };

    // Hệ ánh sáng volumetric 4 tầng feather 4 chiều (0 mép tam giác cứng!) phối hợp đúng vị trí nguồn sáng
    const drawCkCoordinatedLight = (cfg) => {
      const {
        sunX = cx,
        sunY = fy * 0.18,
        coreRgb = "255,250,224",
        haloRgb = "255,220,170",
        beamRgb = "255,248,220",
        beamAlpha = 0.22,
        rays = [-0.30, -0.10, 0.10, 0.28],
        topGlowAlpha = 0.26,
      } = cfg;

      // Dựng 1 mẫu tia sáng feather mềm 4 cạnh trên canvas phụ nhỏ -> xoay & rọi từ nguồn sáng
      const rayC = document.createElement("canvas");
      rayC.width = 140;
      rayC.height = 240;
      const rctx = rayC.getContext("2d");
      const vGrad = rctx.createLinearGradient(70, 0, 70, 240);
      vGrad.addColorStop(0, `rgba(${coreRgb}, 0)`);
      vGrad.addColorStop(0.14, `rgba(${coreRgb}, 0.92)`);
      vGrad.addColorStop(0.46, `rgba(${beamRgb}, 0.56)`);
      vGrad.addColorStop(0.82, `rgba(${haloRgb}, 0.16)`);
      vGrad.addColorStop(1, `rgba(${haloRgb}, 0)`);
      rctx.fillStyle = vGrad;
      rctx.beginPath();
      rctx.moveTo(54, 0);
      rctx.lineTo(86, 0);
      rctx.lineTo(136, 240);
      rctx.lineTo(4, 240);
      rctx.closePath();
      rctx.fill();
      rctx.globalCompositeOperation = "destination-in";
      const hMask = rctx.createLinearGradient(0, 0, 140, 0);
      hMask.addColorStop(0, "rgba(0,0,0,0)");
      hMask.addColorStop(0.24, "rgba(0,0,0,0.84)");
      hMask.addColorStop(0.50, "rgba(0,0,0,1)");
      hMask.addColorStop(0.76, "rgba(0,0,0,0.84)");
      hMask.addColorStop(1, "rgba(0,0,0,0)");
      rctx.fillStyle = hMask;
      rctx.fillRect(0, 0, 140, 240);

      ctx.save();
      ctx.globalCompositeOperation = "screen";

      for (let i = 0; i < rays.length; i++) {
        const off = rays[i];
        const endX = sunX + off * w * 1.12;
        const endY = fy + 18;
        const dx = endX - sunX;
        const dy = endY - sunY;
        const len = Math.hypot(dx, dy);
        const ang = Math.atan2(dy, dx) - Math.PI * 0.5;
        const rayW = (i % 2 === 0 ? 0.25 : 0.19) * Math.max(w * 0.68, 260);
        ctx.save();
        ctx.translate(sunX, sunY);
        ctx.rotate(ang);
        ctx.globalAlpha = beamAlpha * (i % 2 === 0 ? 1.0 : 0.76);
        ctx.drawImage(rayC, -rayW * 0.5, -10, rayW, len + 14);
        ctx.restore();
      }
      if (typeof releaseCanvas === "function") releaseCanvas(rayC);

      // Luồng sáng đỉnh tủ loang tròn mềm hòa quyện bầu trời (bỏ thanh ngang cứng)
      ctx.globalAlpha = 1;
      const topG = ctx.createRadialGradient(cx, -10, 6, cx, 12, Math.max(w * 0.56, 230));
      topG.addColorStop(0, `rgba(${coreRgb}, ${topGlowAlpha.toFixed(3)})`);
      topG.addColorStop(0.38, `rgba(${haloRgb}, ${(topGlowAlpha * 0.45).toFixed(3)})`);
      topG.addColorStop(0.78, `rgba(${haloRgb}, ${(topGlowAlpha * 0.12).toFixed(3)})`);
      topG.addColorStop(1, `rgba(${haloRgb}, 0)`);
      ctx.fillStyle = topG;
      ctx.fillRect(0, 0, w, fy);
      ctx.restore();
    };

    const drawDaisy = (dx, dy, r = 3.2, petalCol = "#FFFFFF", centerCol = "#F8CB48") => {
      ctx.save(); ctx.translate(dx, dy);
      ctx.strokeStyle = "rgba(74,54,52,0.34)";
      ctx.lineWidth = 0.7;
      ctx.fillStyle = petalCol;
      for (let a = 0; a < 5; a++) {
        const ang = (a * Math.PI * 2) / 5 - Math.PI * 0.5;
        ctx.beginPath();
        ctx.arc(Math.cos(ang) * r, Math.sin(ang) * r, r * 0.68, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
      }
      ctx.fillStyle = centerCol;
      ctx.beginPath(); ctx.arc(0, 0, r * 0.66, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    };

    const drawTulip = (tx, ty, sc = 1, col = "#FF9EB8") => {
      ctx.save(); ctx.translate(tx, ty); ctx.scale(sc, sc);
      ctx.strokeStyle = "#5DA862";
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(1.5, -5, 0, -10); ctx.stroke();
      ctx.fillStyle = "#76BF74";
      ctx.beginPath(); ctx.ellipse(-3, -3.5, 3.2, 1.3, -0.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = col;
      ctx.strokeStyle = "rgba(74,54,52,0.45)";
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(-4.2, -13); ctx.lineTo(-2, -10.5); ctx.lineTo(0, -14); ctx.lineTo(2, -10.5); ctx.lineTo(4.2, -13);
      ctx.quadraticCurveTo(4.5, -8, 0, -8); ctx.quadraticCurveTo(-4.5, -8, -4.2, -13);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.restore();
    };

    const drawGrassTuft = (gx, gy, sc = 1, col = "#6BB856") => {
      ctx.save(); ctx.translate(gx, gy); ctx.scale(sc, sc);
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-3.5, 0); ctx.quadraticCurveTo(-5, -5.5, -6.5, -7);
      ctx.moveTo(0, 0); ctx.quadraticCurveTo(0.4, -6.5, 0, -8.5);
      ctx.moveTo(3.5, 0); ctx.quadraticCurveTo(5, -5, 6.2, -6.5);
      ctx.stroke();
      ctx.restore();
    };

    const drawPebbleStone = (sx, sy, rx, ry, rot, fillCol, hiCol, strokeCol) => {
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(rot);
      ctx.fillStyle = "rgba(44, 54, 48, 0.14)";
      ctx.beginPath(); ctx.ellipse(0, 1.6, rx * 1.03, ry * 0.96, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = fillCol;
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = 0.95;
      ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = hiCol;
      ctx.beginPath(); ctx.ellipse(-rx * 0.22, -ry * 0.25, rx * 0.48, ry * 0.34, -0.15, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    };

    const drawMiniRedShroom = (mx, my, sc = 1) => {
      ctx.save(); ctx.translate(mx, my); ctx.scale(sc, sc);
      ctx.fillStyle = "#FFF8EE"; ctx.strokeStyle = ink; ctx.lineWidth = 0.95;
      ctx.beginPath(); ctx.roundRect(-2.2, -5.5, 4.4, 6.5, 1.8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#F47B96";
      ctx.beginPath(); ctx.arc(0, -5.2, 6.5, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#FFFDF8";
      ctx.beginPath(); ctx.arc(-2.5, -8.2, 1.2, 0, Math.PI * 2); ctx.arc(2.2, -7.8, 1.0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    };

    const drawPaperLantern = (lx, ly, sc, bodyCol, glowRgb) => {
      ctx.save(); ctx.translate(lx, ly); ctx.scale(sc, sc);
      const lg = ctx.createRadialGradient(0, 2, 1, 0, 2, 19);
      lg.addColorStop(0, `rgba(${glowRgb}, 0.78)`);
      lg.addColorStop(0.5, `rgba(${glowRgb}, 0.28)`);
      lg.addColorStop(1, `rgba(${glowRgb}, 0)`);
      ctx.fillStyle = lg;
      ctx.beginPath(); ctx.arc(0, 2, 19, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.05;
      ctx.beginPath(); ctx.moveTo(0, -7); ctx.lineTo(0, -3.5); ctx.stroke();
      ctx.fillStyle = bodyCol;
      ctx.beginPath(); ctx.ellipse(0, 2, 5.2, 6.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "rgba(255,255,240,0.72)";
      ctx.beginPath(); ctx.ellipse(-1.4, 0.8, 1.6, 3.2, -0.15, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#5B4039";
      ctx.fillRect(-2.6, -4.6, 5.2, 1.8);
      ctx.fillRect(-2.2, 7.2, 4.4, 1.6);
      ctx.restore();
    };

    const drawPineTree = (tx, ty, sc, col1, col2) => {
      ctx.save(); ctx.translate(tx, ty); ctx.scale(sc, sc);
      ctx.fillStyle = col2;
      ctx.fillRect(-2.4, -4, 4.8, 10);
      ctx.fillStyle = col1;
      for (let k = 0; k < 3; k++) {
        const yB = -2 - k * 8.5;
        const hw = 11.5 - k * 2.4;
        ctx.beginPath();
        ctx.moveTo(0, yB - 13);
        ctx.quadraticCurveTo(hw * 0.65, yB - 4, hw, yB);
        ctx.quadraticCurveTo(0, yB + 2.5, -hw, yB);
        ctx.quadraticCurveTo(-hw * 0.65, yB - 4, 0, yB - 13);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    };

    // Nền mặt đất tự nhiên (cỏ, rêu, đá cuội, hoa lá) thay thế hoàn toàn nền ô vuông caro
    const drawNaturalGroundFloor = (mode) => {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, fy, w, fh);
      ctx.clip();

      const gGrad = ctx.createLinearGradient(0, fy, 0, h);
      if (mode === "hachiware") {
        gGrad.addColorStop(0, "#10203A");
        gGrad.addColorStop(0.45, "#0B1629");
        gGrad.addColorStop(1, "#060D1A");
      } else if (mode === "usagi") {
        gGrad.addColorStop(0, "#B2E274");
        gGrad.addColorStop(0.48, "#96CC56");
        gGrad.addColorStop(1, "#7CB43E");
      } else if (mode === "momonga") {
        gGrad.addColorStop(0, "#96DAB4");
        gGrad.addColorStop(0.48, "#7CC8A0");
        gGrad.addColorStop(1, "#62B28A");
      } else {
        gGrad.addColorStop(0, "#9EDB7C");
        gGrad.addColorStop(0.48, "#82C864");
        gGrad.addColorStop(1, "#68B04C");
      }
      ctx.fillStyle = gGrad;
      ctx.fillRect(0, fy, w, fh);

      // Các dải gợn đồi cỏ / rêu mềm tự nhiên tạo chiều sâu (không kẻ ô vuông)
      ctx.fillStyle = mode === "hachiware" ? "rgba(22, 44, 76, 0.42)" : "rgba(255, 255, 240, 0.16)";
      ctx.beginPath();
      ctx.ellipse(cx - w * 0.24, fy + fh * 0.34, w * 0.28, fh * 0.22, -0.05, 0, Math.PI * 2);
      ctx.ellipse(cx + w * 0.26, fy + fh * 0.42, w * 0.26, fh * 0.20, 0.06, 0, Math.PI * 2);
      ctx.fill();

      // Vầng sáng tự nhiên trên bãi cỏ ngay dưới trung tâm tủ kính
      const sunPool = ctx.createRadialGradient(cx, fy + fh * 0.48, 8, cx, fy + fh * 0.50, Math.min(w * 0.46, 200));
      if (mode === "hachiware") {
        sunPool.addColorStop(0, "rgba(116, 208, 255, 0.22)");
        sunPool.addColorStop(0.6, "rgba(116, 208, 255, 0.07)");
        sunPool.addColorStop(1, "rgba(116, 208, 255, 0)");
      } else if (mode === "momonga") {
        sunPool.addColorStop(0, "rgba(232, 248, 255, 0.36)");
        sunPool.addColorStop(0.6, "rgba(255, 224, 238, 0.14)");
        sunPool.addColorStop(1, "rgba(255, 224, 238, 0)");
      } else {
        sunPool.addColorStop(0, "rgba(255, 250, 214, 0.40)");
        sunPool.addColorStop(0.6, "rgba(255, 244, 186, 0.14)");
        sunPool.addColorStop(1, "rgba(255, 244, 186, 0)");
      }
      ctx.fillStyle = sunPool;
      ctx.fillRect(0, fy, w, fh);

      if (mode === "hachiware") {
        // Lối đá phiến đêm & rêu ánh trăng dẫn từ hang đá ra giữa bãi
        const stones = [
          [w * 0.18, fy + fh * 0.22, 11, 4.4, -0.08],
          [w * 0.25, fy + fh * 0.38, 13, 5.0, 0.05],
          [w * 0.34, fy + fh * 0.54, 14, 5.2, -0.04],
          [w * 0.45, fy + fh * 0.64, 12, 4.6, 0.06],
          [w * 0.64, fy + fh * 0.52, 11, 4.2, -0.06],
          [w * 0.78, fy + fh * 0.36, 12, 4.6, 0.08],
        ];
        stones.forEach(([sx, sy, rx, ry, rot]) => {
          drawPebbleStone(sx, sy, rx, ry, rot, "#1D3254", "rgba(154,214,255,0.28)", "#365682");
        });
        // Bụi cỏ đêm & đốm sao rơi trên rêu
        [0.09, 0.15, 0.30, 0.56, 0.71, 0.88].forEach((fx, idx) => {
          drawGrassTuft(w * fx, fy + fh * (0.30 + (idx % 3) * 0.22), 0.95, "#1E3E62");
        });
        [[w * 0.13, fy + fh * 0.48], [w * 0.53, fy + fh * 0.40], [w * 0.84, fy + fh * 0.62]].forEach(([sx, sy]) => {
          drawSparkle4(sx, sy, 1.6, "#FFFDF2", "140,224,255", 0.82);
        });
      } else if (mode === "momonga") {
        // Phiến đá tuyết trắng xanh + cánh hoa đào rụng + tinh thể nhỏ trên cỏ bạc hà
        const stones = [
          [w * 0.20, fy + fh * 0.34, 12, 4.6, -0.06],
          [w * 0.31, fy + fh * 0.54, 14, 5.2, 0.04],
          [w * 0.44, fy + fh * 0.66, 13, 4.8, -0.05],
          [w * 0.62, fy + fh * 0.58, 12, 4.5, 0.06],
          [w * 0.76, fy + fh * 0.40, 13, 4.8, -0.07],
        ];
        stones.forEach(([sx, sy, rx, ry, rot]) => {
          drawPebbleStone(sx, sy, rx, ry, rot, "#E8F6FF", "#FFFFFF", "rgba(92,148,194,0.48)");
        });
        [0.08, 0.16, 0.26, 0.52, 0.69, 0.86, 0.93].forEach((fx, idx) => {
          drawGrassTuft(w * fx, fy + fh * (0.28 + (idx % 3) * 0.24), 0.92, "#4B9C74");
        });
        // Cánh hoa đào rụng rải tự nhiên trên cỏ
        [
          [w * 0.14, fy + fh * 0.42], [w * 0.24, fy + fh * 0.68], [w * 0.38, fy + fh * 0.36],
          [w * 0.50, fy + fh * 0.52], [w * 0.58, fy + fh * 0.72], [w * 0.70, fy + fh * 0.48],
          [w * 0.83, fy + fh * 0.64], [w * 0.90, fy + fh * 0.34],
        ].forEach(([px0, py0], idx) => {
          ctx.save(); ctx.translate(px0, py0); ctx.rotate(idx * 0.75 + 0.2);
          ctx.fillStyle = idx % 2 === 0 ? "#FFB4CE" : "#FFE0EC";
          ctx.beginPath(); ctx.ellipse(0, 0, 3.8, 2.0, 0, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        });
        drawDaisy(w * 0.12, fy + fh * 0.64, 2.8, "#FFFFFF", "#F8C848");
        drawDaisy(w * 0.87, fy + fh * 0.50, 2.6, "#FFE8F2", "#F8C848");
      } else if (mode === "usagi") {
        // Đá cuội vàng kem & cỏ nắng mật ong
        const stones = [
          [w * 0.22, fy + fh * 0.34, 12, 4.6, -0.05],
          [w * 0.34, fy + fh * 0.54, 14, 5.2, 0.06],
          [w * 0.48, fy + fh * 0.66, 13, 4.8, -0.04],
          [w * 0.64, fy + fh * 0.52, 12, 4.5, 0.05],
          [w * 0.78, fy + fh * 0.36, 11, 4.2, -0.06],
        ];
        stones.forEach(([sx, sy, rx, ry, rot]) => {
          drawPebbleStone(sx, sy, rx, ry, rot, "#FFF4D4", "#FFFDF6", "rgba(164,114,42,0.44)");
        });
        [0.09, 0.17, 0.29, 0.55, 0.71, 0.85, 0.92].forEach((fx, idx) => {
          drawGrassTuft(w * fx, fy + fh * (0.28 + (idx % 3) * 0.24), 0.95, "#649C32");
        });
        drawDaisy(w * 0.14, fy + fh * 0.58, 3.0, "#FFFDF4", "#F59C2E");
        drawDaisy(w * 0.73, fy + fh * 0.66, 2.8, "#FFE8EE", "#F8C842");
        drawDaisy(w * 0.88, fy + fh * 0.48, 2.7, "#FFFDF4", "#F59C2E");
      } else {
        // Chiikawa: Lối đá cuội trắng kem uốn lượn trên thảm cỏ hoa cúc
        const stones = [
          [w * 0.21, fy + fh * 0.30, 12, 4.5, -0.06],
          [w * 0.32, fy + fh * 0.48, 14, 5.2, 0.05],
          [w * 0.45, fy + fh * 0.64, 13, 4.8, -0.04],
          [w * 0.60, fy + fh * 0.56, 13, 4.8, 0.06],
          [w * 0.74, fy + fh * 0.40, 12, 4.5, -0.05],
        ];
        stones.forEach(([sx, sy, rx, ry, rot]) => {
          drawPebbleStone(sx, sy, rx, ry, rot, "#FFF8EC", "#FFFFFF", "rgba(122,94,76,0.38)");
        });
        [0.08, 0.16, 0.27, 0.52, 0.68, 0.84, 0.92].forEach((fx, idx) => {
          drawGrassTuft(w * fx, fy + fh * (0.28 + (idx % 3) * 0.24), 0.95, "#539A3C");
        });
        drawDaisy(w * 0.13, fy + fh * 0.56, 3.0, "#FFFFFF", "#F8CB48");
        drawDaisy(w * 0.40, fy + fh * 0.34, 2.7, "#FFE8F0", "#F8CB48");
        drawDaisy(w * 0.86, fy + fh * 0.58, 3.0, "#FFFFFF", "#F8CB48");
      }
      ctx.restore();
    };

    const drawKonpeitoJar = (jx, jy, sc = 1) => {
      ctx.save(); ctx.translate(jx, jy); ctx.scale(sc, sc);
      const jg = ctx.createRadialGradient(0, -4, 1, 0, -4, 14);
      jg.addColorStop(0, "rgba(255,240,180,0.65)");
      jg.addColorStop(1, "rgba(255,240,180,0)");
      ctx.fillStyle = jg;
      ctx.beginPath(); ctx.arc(0, -4, 14, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.72)";
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.05;
      ctx.beginPath(); ctx.roundRect(-5.5, -10, 11, 11, 4); ctx.fill(); ctx.stroke();
      [[-2.2, -3.5, "#FF9EB8"], [1.8, -3.0, "#7ECBF8"], [0, -6.2, "#FFE066"], [-2.0, -7.2, "#A8EBBA"]].forEach(([kx, ky, kc]) => {
        ctx.fillStyle = kc;
        ctx.beginPath(); ctx.arc(kx, ky, 2.0, 0, Math.PI * 2); ctx.fill();
      });
      ctx.fillStyle = "#D49B6A";
      ctx.beginPath(); ctx.roundRect(-4.2, -12.8, 8.4, 3.2, 1.2); ctx.fill(); ctx.stroke();
      ctx.restore();
    };

    const drawPeachFruit = (px, py, sc = 1, glow = false) => {
      ctx.save(); ctx.translate(px, py); ctx.scale(sc, sc);
      if (glow) {
        const pg = ctx.createRadialGradient(0, 0, 2, 0, 0, 24);
        pg.addColorStop(0, "rgba(255,196,216,0.72)");
        pg.addColorStop(0.55, "rgba(255,232,200,0.28)");
        pg.addColorStop(1, "rgba(255,196,216,0)");
        ctx.fillStyle = pg;
        ctx.beginPath(); ctx.arc(0, 0, 24, 0, Math.PI * 2); ctx.fill();
      }
      const fg = ctx.createRadialGradient(-4, -5, 1, 0, 0, 16);
      fg.addColorStop(0, "#FFF2F6");
      fg.addColorStop(0.45, "#FFC2D4");
      fg.addColorStop(1, "#F48BA8");
      ctx.fillStyle = fg;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(0, -11);
      ctx.bezierCurveTo(13, -12, 14, 7, 0, 12);
      ctx.bezierCurveTo(-14, 7, -13, -12, 0, -11);
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255,0.75)";
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(-4, -3, 4.2, Math.PI * 1.1, Math.PI * 1.55); ctx.stroke();
      ctx.fillStyle = "#6FC998";
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.05;
      ctx.beginPath(); ctx.ellipse(5.5, -11.5, 5.2, 2.5, -0.45, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    };

    const drawPeachBasket = (bx, by, sc = 1) => {
      ctx.save(); ctx.translate(bx, by); ctx.scale(sc, sc);
      drawPeachFruit(-6.5, -9, 0.56, false);
      drawPeachFruit(6.0, -8.5, 0.54, false);
      drawPeachFruit(0, -11.5, 0.60, false);
      ctx.fillStyle = "#D89E66"; ctx.strokeStyle = ink; ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.moveTo(-13, -6); ctx.lineTo(13, -6); ctx.lineTo(9.5, 6); ctx.lineTo(-9.5, 6);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "#9C6638"; ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.moveTo(-11.5, -1); ctx.lineTo(11.5, -1); ctx.stroke();
      ctx.restore();
    };

    const drawPeachTree = (tx, ty, sc, withLantern = true) => {
      ctx.save(); ctx.translate(tx, ty); ctx.scale(sc, sc);
      const treeGlow = ctx.createRadialGradient(0, -34, 6, 0, -34, 50);
      treeGlow.addColorStop(0, "rgba(255,212,232,0.68)");
      treeGlow.addColorStop(0.55, "rgba(182,226,255,0.24)");
      treeGlow.addColorStop(1, "rgba(182,226,255,0)");
      ctx.fillStyle = treeGlow; ctx.beginPath(); ctx.arc(0, -34, 50, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#A26E4E"; ctx.strokeStyle = ink; ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-7.5, 16); ctx.quadraticCurveTo(-5, -10, -9, -24);
      ctx.lineTo(9, -24); ctx.quadraticCurveTo(5, -10, 8.5, 16); ctx.closePath();
      ctx.fill(); ctx.stroke();
      const canG = ctx.createRadialGradient(-4, -40, 4, 0, -32, 42);
      canG.addColorStop(0, "#FFF8FA");
      canG.addColorStop(0.52, "#FFD2E2");
      canG.addColorStop(1, "#FAAAC5");
      ctx.fillStyle = canG;
      ctx.beginPath();
      ctx.arc(-20, -28, 17, 0, Math.PI * 2);
      ctx.arc(20, -28, 17, 0, Math.PI * 2);
      ctx.arc(-8, -44, 19, 0, Math.PI * 2);
      ctx.arc(11, -41, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = ink; ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(-20, -28, 17, Math.PI * 0.55, Math.PI * 1.55);
      ctx.arc(-8, -44, 19, Math.PI * 1.05, Math.PI * 1.88);
      ctx.arc(11, -41, 17, Math.PI * 1.25, Math.PI * 1.98);
      ctx.arc(20, -28, 17, Math.PI * 1.45, Math.PI * 0.45);
      ctx.stroke();
      drawPeachFruit(-16, -24, 0.42, false);
      drawPeachFruit(12, -34, 0.40, false);
      drawPeachFruit(18, -19, 0.36, false);
      if (withLantern) {
        drawPaperLantern(26, -12, 0.72, "#FFD0E2", "255,176,210");
      }
      ctx.restore();
    };

    if (isCkDark) {
      // =====================================================================
      // 4. HACHIWARE — ĐÊM SAO BĂNG, HANG ĐÁ LỬA ẤM HOÀN CHỈNH & RỪNG NẤM PHÁT SÁNG
      // =====================================================================
      const scH = Math.min(w / 350, fy / 300, 1.28);
      const skyG = ctx.createLinearGradient(0, 0, 0, fy);
      skyG.addColorStop(0, "#050B18");
      skyG.addColorStop(0.38, "#0E1C36");
      skyG.addColorStop(0.75, "#193159");
      skyG.addColorStop(1, "#254574");
      ctx.fillStyle = skyG;
      ctx.fillRect(0, 0, w, fy);

      // Dải Ngân Hà mềm
      ctx.save();
      ctx.translate(cx, fy * 0.34);
      ctx.rotate(-0.34);
      const mwG = ctx.createLinearGradient(0, -44, 0, 44);
      mwG.addColorStop(0, "rgba(116,184,255,0)");
      mwG.addColorStop(0.35, "rgba(130,198,255,0.12)");
      mwG.addColorStop(0.5, "rgba(196,174,255,0.18)");
      mwG.addColorStop(0.7, "rgba(118,224,242,0.10)");
      mwG.addColorStop(1, "rgba(116,184,255,0)");
      ctx.fillStyle = mwG;
      ctx.fillRect(-w * 0.75, -44, w * 1.5, 88);
      ctx.restore();

      // Cực quang 2 dải sóng uốn lượn mềm trên vòm trời đêm Hachiware
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      [
        { y0: fy * 0.44, y1: fy * 0.25, y2: fy * 0.37, y3: fy * 0.21, hBand: fy * 0.25, c0: "rgba(94,234,212,0.24)", c1: "rgba(96,165,250,0.12)" },
        { y0: fy * 0.57, y1: fy * 0.40, y2: fy * 0.50, y3: fy * 0.34, hBand: fy * 0.21, c0: "rgba(167,139,250,0.19)", c1: "rgba(56,189,248,0.10)" },
      ].forEach((ab) => {
        const ag = ctx.createLinearGradient(0, ab.y1 - ab.hBand * 0.35, 0, ab.y0 + ab.hBand * 0.65);
        ag.addColorStop(0, "rgba(94,234,212,0)");
        ag.addColorStop(0.38, ab.c0);
        ag.addColorStop(0.72, ab.c1);
        ag.addColorStop(1, "rgba(138,162,255,0)");
        ctx.fillStyle = ag;
        ctx.beginPath();
        ctx.moveTo(0, ab.y0);
        ctx.bezierCurveTo(w * 0.30, ab.y1, w * 0.64, ab.y2, w, ab.y3);
        ctx.lineTo(w, ab.y3 + ab.hBand);
        ctx.bezierCurveTo(w * 0.64, ab.y2 + ab.hBand * 0.85, w * 0.30, ab.y1 + ab.hBand * 0.90, 0, ab.y0 + ab.hBand);
        ctx.closePath();
        ctx.fill();
      });
      ctx.restore();

      // 115 ngôi sao
      let sd = 0x43484949;
      for (let i = 0; i < 115; i++) {
        sd = (sd * 1664525 + 1013904223) >>> 0;
        const sx = ((sd % 1000) / 1000) * w;
        sd = (sd * 1664525 + 1013904223) >>> 0;
        const sy = 8 + ((sd % 1000) / 1000) * (fy * 0.72);
        if (i % 13 === 0) {
          drawSparkle4(sx, sy, 2.3 + (i % 3) * 0.55, "#FFFDF2", i % 2 === 0 ? "174,228,255" : "255,240,178", 0.90);
        } else {
          const sr = i % 5 === 0 ? 1.45 : i % 3 === 0 ? 0.95 : 0.55;
          ctx.fillStyle = i % 4 === 0 ? "rgba(255,242,178,0.92)" : "rgba(214,238,255,0.78)";
          ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
        }
      }

      // 4 vệt sao băng
      [
        [w * 0.10, fy * 0.15, w * 0.28, fy * 0.27],
        [w * 0.46, fy * 0.09, w * 0.60, fy * 0.19],
        [w * 0.68, fy * 0.26, w * 0.80, fy * 0.35],
        [w * 0.24, fy * 0.32, w * 0.34, fy * 0.40],
      ].forEach(([x1, y1, x2, y2], idx) => {
        const sg = ctx.createLinearGradient(x1, y1, x2, y2);
        sg.addColorStop(0, "rgba(255,248,200,0)");
        sg.addColorStop(0.55, "rgba(182,232,255,0.48)");
        sg.addColorStop(1, "rgba(255,254,230,0.98)");
        ctx.strokeStyle = sg;
        ctx.lineWidth = idx < 2 ? 1.8 : 1.25;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        drawSparkle4(x2, y2, idx < 2 ? 2.6 : 1.9, "#FFFFFF", "255,248,204", 0.95);
      });

      // Trăng lưỡi liềm vẽ đường cong sạch (không khoét tròn đè sao) + quầng trăng 2 tầng
      const mx = cx + w * 0.26, my = fy * 0.19;
      const mgOuter = ctx.createRadialGradient(mx, my, 4, mx, my, Math.max(w * 0.24, 98));
      mgOuter.addColorStop(0, "rgba(255,248,208,0.56)");
      mgOuter.addColorStop(0.28, "rgba(170,222,255,0.25)");
      mgOuter.addColorStop(0.62, "rgba(104,168,236,0.08)");
      mgOuter.addColorStop(1, "rgba(104,168,236,0)");
      ctx.fillStyle = mgOuter;
      ctx.beginPath(); ctx.arc(mx, my, Math.max(w * 0.24, 98), 0, Math.PI * 2); ctx.fill();

      ctx.save();
      ctx.translate(mx, my);
      ctx.rotate(-0.34);
      ctx.fillStyle = "#FFF7CC";
      ctx.beginPath();
      ctx.arc(0, 0, 15.2, 0.56, Math.PI * 2 - 0.56, false);
      ctx.quadraticCurveTo(-2.2, 0, Math.cos(0.56) * 15.2, Math.sin(0.56) * 15.2);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Mây đêm viền bạc ánh trăng + ánh cực quang xanh ngọc dịu (phối hợp riêng cho Hachiware)
      drawCkCirrusWisps([
        [w * 0.22, fy * 0.18, w * 0.18, 8.5, -0.05, 0.85],
        [w * 0.62, fy * 0.12, w * 0.20, 7.5, 0.04, 0.72],
        [w * 0.44, fy * 0.34, w * 0.24, 10.5, -0.03, 0.65],
      ], "148,208,252", 0.16);

      const nightCloudA = {
        topCol: "#34598A", midCol: "#1E375E", botCol: "#11203B",
        shadeCol: "rgba(7,15,32,0.48)", bounceCol: "rgba(94,214,218,0.16)",
        rimCol: "rgba(226,246,255,0.72)", glowRgb: "166,220,255", glowAlpha: 0.26,
        sunDir: 1, alpha: 0.90, variant: 0,
      };
      const nightCloudB = {
        topCol: "#3B6296", midCol: "#223D68", botCol: "#12223E",
        shadeCol: "rgba(7,15,32,0.44)", bounceCol: "rgba(148,186,255,0.18)",
        rimCol: "rgba(255,248,214,0.72)", glowRgb: "212,236,255", glowAlpha: 0.32,
        sunDir: -1, alpha: 0.88, variant: 1,
      };
      drawCkPainterlyCloud(w * 0.16, fy * 0.29, 1.04 * scH, nightCloudA);
      drawCkPainterlyCloud(w * 0.47, fy * 0.24, 0.80 * scH, { ...nightCloudA, variant: 2, alpha: 0.78 });
      drawCkPainterlyCloud(w * 0.85, fy * 0.31, 1.02 * scH, nightCloudB);
      drawCkPainterlyCloud(w * 0.68, fy * 0.40, 0.70 * scH, { ...nightCloudB, variant: 2, alpha: 0.70 });

      // Núi xa & rừng thông đêm
      ctx.fillStyle = "#142646";
      ctx.beginPath();
      ctx.moveTo(0, fy);
      ctx.quadraticCurveTo(w * 0.18, fy - 76, w * 0.40, fy - 42);
      ctx.quadraticCurveTo(w * 0.66, fy - 82, w * 0.88, fy - 46);
      ctx.quadraticCurveTo(w * 0.96, fy - 56, w, fy - 42);
      ctx.lineTo(w, fy); ctx.closePath(); ctx.fill();

      [w * 0.08, w * 0.34, w * 0.42, w * 0.62, w * 0.70, w * 0.92].forEach((px, idx) => {
        drawPineTree(px, fy - 34 - (idx % 3) * 6, 0.72 + (idx % 2) * 0.22, "#193056", "#11223E");
      });

      // Đồi trung cảnh có viền ánh trăng bạc
      ctx.fillStyle = "#172C4D";
      ctx.beginPath();
      ctx.moveTo(0, fy);
      ctx.quadraticCurveTo(w * 0.28, fy - 58, w * 0.56, fy - 24);
      ctx.quadraticCurveTo(w * 0.80, fy - 50, w, fy - 24);
      ctx.lineTo(w, fy); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "rgba(154,218,255,0.28)";
      ctx.lineWidth = 1.3;
      ctx.stroke();

      // Suối phản chiếu ánh trăng bên phải
      const rxS = w * 0.76, ryS = fy - 18;
      const rivG = ctx.createLinearGradient(rxS - 24, ryS - 8, rxS + 26, fy);
      rivG.addColorStop(0, "rgba(104,196,255,0.42)");
      rivG.addColorStop(1, "rgba(74,154,232,0.75)");
      ctx.fillStyle = rivG;
      ctx.beginPath();
      ctx.moveTo(rxS - 10, ryS - 12);
      ctx.quadraticCurveTo(rxS + 4, ryS, rxS + 26, fy);
      ctx.lineTo(rxS - 26, fy);
      ctx.quadraticCurveTo(rxS - 8, ryS, rxS - 10, ryS - 12);
      ctx.closePath();
      ctx.fill();

      // Đồi tiền cảnh tối vẽ TRƯỚC hang đá để KHÔNG BAO GIỜ cắt cụt nửa dưới hang!
      ctx.fillStyle = "#0F1D34";
      ctx.beginPath();
      ctx.moveTo(0, fy);
      ctx.lineTo(0, fy - 12);
      ctx.quadraticCurveTo(w * 0.22, fy - 10, w * 0.44, fy - 18);
      ctx.quadraticCurveTo(w * 0.66, fy - 12, w * 0.86, fy - 22);
      ctx.quadraticCurveTo(w * 0.94, fy - 18, w, fy - 12);
      ctx.lineTo(w, fy); ctx.closePath(); ctx.fill();

      // HANG ĐÁ TỰ NHIÊN HOÀN CHỈNH CỦA HACHIWARE (nằm trọn trên mặt đất tiền cảnh, lộ đủ vòm hang, đá cuội, bàn carton, đệm xanh & chĩa xanh)
      const hx = w * 0.21, hy = fy - 14;
      ctx.save(); ctx.translate(hx, hy); ctx.scale(scH, scH);
      const leftSpan = (hx / scH) + 8;

      // 1. Khối vách đá & gò đất núi nối liền từ mép trái tủ kính
      const cliffG = ctx.createLinearGradient(-leftSpan, -48, 44, 16);
      cliffG.addColorStop(0, "#243A5E");
      cliffG.addColorStop(0.55, "#1B2E4E");
      cliffG.addColorStop(1, "#12213B");
      ctx.fillStyle = cliffG;
      ctx.strokeStyle = "rgba(130, 186, 240, 0.38)";
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(-leftSpan, 14);
      ctx.lineTo(-leftSpan, -38);
      ctx.quadraticCurveTo(-leftSpan * 0.48, -50, -16, -44);
      ctx.quadraticCurveTo(8, -48, 28, -32);
      ctx.quadraticCurveTo(44, -18, 52, 6);
      ctx.quadraticCurveTo(56, 12, 60, 14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Lớp vân đá gồ ghề tạo khối vách hang
      ctx.fillStyle = "rgba(11, 22, 42, 0.44)";
      ctx.beginPath();
      ctx.moveTo(-32, -26);
      ctx.quadraticCurveTo(-18, -38, 6, -36);
      ctx.quadraticCurveTo(28, -28, 38, 10);
      ctx.lineTo(28, 12);
      ctx.quadraticCurveTo(22, -20, 2, -26);
      ctx.quadraticCurveTo(-18, -26, -28, 12);
      ctx.closePath();
      ctx.fill();

      // Thảm cỏ đêm rủ mềm trên mái vòm hang
      ctx.fillStyle = "#1E3D5A";
      ctx.beginPath();
      ctx.moveTo(-leftSpan, -37);
      ctx.quadraticCurveTo(-leftSpan * 0.48, -49, -16, -43);
      ctx.quadraticCurveTo(8, -47, 27, -31);
      ctx.quadraticCurveTo(17, -25, 10, -29);
      ctx.quadraticCurveTo(1, -22, -7, -28);
      ctx.quadraticCurveTo(-16, -22, -26, -27);
      ctx.quadraticCurveTo(-leftSpan * 0.55, -29, -leftSpan, -25);
      ctx.closePath();
      ctx.fill();

      // 2. Quầng ánh sáng lửa ấm tỏa ra từ cửa hang
      const caveSpill = ctx.createRadialGradient(2, 0, 2, 2, 0, 44);
      caveSpill.addColorStop(0, "rgba(255, 214, 122, 0.68)");
      caveSpill.addColorStop(0.45, "rgba(255, 174, 86, 0.22)");
      caveSpill.addColorStop(1, "rgba(255, 160, 72, 0)");
      ctx.fillStyle = caveSpill;
      ctx.beginPath(); ctx.arc(2, 0, 44, 0, Math.PI * 2); ctx.fill();

      // Vành đá hốc hang tối bao quanh cửa hang
      ctx.fillStyle = "#0E1A30";
      ctx.strokeStyle = "#4870A4";
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(-23, 12);
      ctx.quadraticCurveTo(-25, -13, -10, -24);
      ctx.quadraticCurveTo(3, -30, 18, -21);
      ctx.quadraticCurveTo(28, -10, 26, 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Lòng hang ấm bên trong (hiện đủ nền đất, thùng carton làm bàn, đệm xanh & bóng đèn)
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(-19, 12);
      ctx.quadraticCurveTo(-20, -9, -8, -19);
      ctx.quadraticCurveTo(3, -24, 15, -17);
      ctx.quadraticCurveTo(22, -8, 21, 12);
      ctx.closePath();
      const innerG = ctx.createRadialGradient(1, -4, 2, 1, 0, 24);
      innerG.addColorStop(0, "#FFF2BE");
      innerG.addColorStop(0.58, "#F2B864");
      innerG.addColorStop(1, "#7B5138");
      ctx.fillStyle = innerG;
      ctx.fill();
      ctx.clip();

      // Nền đất phẳng trong hang
      ctx.fillStyle = "#8C684C";
      ctx.fillRect(-21, 6.5, 44, 7);
      // Thùng carton làm bàn của Hachiware ở giữa hang
      ctx.fillStyle = "#D4A36A";
      ctx.strokeStyle = "#5D3E26";
      ctx.lineWidth = 0.9;
      ctx.fillRect(-6.5, 1.2, 12.5, 6.4);
      ctx.strokeRect(-6.5, 1.2, 12.5, 6.4);
      ctx.beginPath(); ctx.moveTo(-6.5, 3.2); ctx.lineTo(6.0, 3.2); ctx.stroke();
      // Đệm ngủ xanh pastel gấp gọn góc trái hang
      ctx.fillStyle = "#6BB6EB";
      ctx.beginPath(); ctx.roundRect(-16.5, 3.2, 8.2, 4.2, 1.8); ctx.fill();
      ctx.stroke();
      // Bóng đèn ấm treo sát trần hang
      ctx.strokeStyle = "#4A3428";
      ctx.lineWidth = 0.85;
      ctx.beginPath(); ctx.moveTo(0.5, -22); ctx.lineTo(0.5, -14.5); ctx.stroke();
      ctx.fillStyle = "#FFF9D8";
      ctx.beginPath(); ctx.arc(0.5, -13.2, 2.3, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // 3. Các tảng đá cuội chèn tự nhiên hai bên chân hang + phiến đá bước trước cửa hang
      const drawBoulder = (bx, by, rxB, ryB, col = "#243B60") => {
        ctx.fillStyle = col;
        ctx.strokeStyle = "#4C74A8";
        ctx.lineWidth = 1.05;
        ctx.beginPath();
        ctx.ellipse(bx, by, rxB, ryB, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      };
      drawBoulder(-24, 10.5, 8.2, 4.8, "#22375B");
      drawBoulder(-15, 12.5, 5.4, 3.0, "#1A2C4A");
      drawBoulder(26, 10.5, 8.6, 5.0, "#253C62");
      drawBoulder(35, 12.5, 6.0, 3.4, "#1B2E4D");
      drawBoulder(1, 13.0, 9.5, 2.6, "#28426B");

      // Chĩa xanh Sasumata của Hachiware dựng gọn bên vách đá phải (lộ trọn cán & đầu chĩa rõ ràng)
      ctx.strokeStyle = "#7BC8F6";
      ctx.lineWidth = 1.75;
      ctx.beginPath(); ctx.moveTo(27, 10); ctx.lineTo(34, -14); ctx.stroke();
      ctx.beginPath(); ctx.arc(34.8, -16.4, 3.3, 0.25, Math.PI - 0.15); ctx.stroke();
      ctx.restore();

      // Rừng nấm phát sáng sinh học dạt sang hai bên, không che cửa hang
      const drawGlowShroom = (sx, sy, sc, capCol, glowRgb) => {
        ctx.save(); ctx.translate(sx, sy); ctx.scale(sc, sc);
        const hg = ctx.createRadialGradient(0, -7, 1, 0, -7, 24);
        hg.addColorStop(0, `rgba(${glowRgb}, 0.74)`);
        hg.addColorStop(0.5, `rgba(${glowRgb}, 0.24)`);
        hg.addColorStop(1, `rgba(${glowRgb}, 0)`);
        ctx.fillStyle = hg;
        ctx.beginPath(); ctx.arc(0, -7, 24, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#DFF9F0";
        ctx.beginPath(); ctx.roundRect(-2.4, -6, 4.8, 8.5, 2); ctx.fill();
        ctx.fillStyle = capCol;
        ctx.beginPath(); ctx.arc(0, -5.5, 8.6, Math.PI, 0); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#FFFFFF";
        ctx.globalAlpha = 0.85;
        ctx.beginPath(); ctx.arc(-3.2, -9.5, 1.5, 0, Math.PI * 2); ctx.arc(2.6, -10.5, 1.2, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      };
      drawGlowShroom(w * 0.06, fy - 4, 1.05, "#8CF5CE", "140,245,206");
      drawGlowShroom(w * 0.36, fy - 5, 0.82, "#8ED6FF", "142,214,255");
      drawGlowShroom(w * 0.43, fy - 4, 0.68, "#C8B2FF", "200,178,255");
      drawGlowShroom(w * 0.78, fy - 6, 1.08, "#8CF5CE", "140,245,206");
      drawGlowShroom(w * 0.86, fy - 4, 0.82, "#8ED6FF", "142,214,255");
      drawGlowShroom(w * 0.93, fy - 3, 0.62, "#C8B2FF", "200,178,255");

      // Đom đóm phát sáng rải quanh rừng đêm
      [[w * 0.12, fy - 28], [w * 0.33, fy - 38], [w * 0.64, fy - 32], [w * 0.82, fy - 26], [w * 0.48, fy - 18]].forEach(([fx, fy0], idx) => {
        drawSparkle4(fx, fy0, 1.8 + (idx % 2) * 0.5, "#FFF9CE", idx % 2 === 0 ? "255,232,126" : "126,238,255", 0.92);
      });

      // Nền đất đá đêm + rêu & lối đá tự nhiên (bỏ nền ô vuông)
      drawNaturalGroundFloor("hachiware");

      // Đàn guitar gỗ nhỏ đặc trưng của Hachiware + lọ sao sáng đặt trên bãi rêu
      const gx = Math.max(28, cx - Math.min(w * 0.36, 148)), gy = fy + fh * 0.56;
      ctx.save(); ctx.translate(gx, gy); ctx.rotate(-0.36);
      ctx.fillStyle = "#D99559"; ctx.strokeStyle = "#2A3E5E"; ctx.lineWidth = 1.15;
      ctx.beginPath(); ctx.ellipse(-3, 2, 6.2, 5.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(3.5, 1.5, 4.4, 3.8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#5D3B26";
      ctx.beginPath(); ctx.arc(0.5, 1.8, 1.8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#8C5C3B";
      ctx.fillRect(6.5, 0.2, 9.5, 2.4); ctx.strokeRect(6.5, 0.2, 9.5, 2.4);
      ctx.restore();
      drawKonpeitoJar(Math.min(w - 28, cx + Math.min(w * 0.36, 148)), fy + fh * 0.56, 0.92);

      drawCkValleyHaze(fy * 0.76, fy * 0.14, "72,138,204", 0.14);
      drawCkCoordinatedLight({
        sunX: mx, sunY: my,
        coreRgb: "228,246,255", haloRgb: "118,188,248", beamRgb: "184,230,255",
        beamAlpha: 0.18, rays: [-0.46, -0.26, -0.06, 0.12], topGlowAlpha: 0.20,
      });
    } else if (isCkSand) {
      // =====================================================================
      // 2. USAGI — VƯƠNG QUỐC BÁNH NGỌT, LỄ HỘI ĐÈN DÂY & ĐỒI PUDDING HOÀNG HÔN MẬT ONG
      // =====================================================================
      const scU = Math.min(w / 350, fy / 300, 1.32);

      const skyG = ctx.createLinearGradient(0, 0, 0, fy);
      skyG.addColorStop(0, "#F2B650");
      skyG.addColorStop(0.32, "#FBD67C");
      skyG.addColorStop(0.68, "#FEF0BC");
      skyG.addColorStop(1, "#FFFDF0");
      ctx.fillStyle = skyG;
      ctx.fillRect(0, 0, w, fy);

      const sunX = cx + w * 0.04, sunY = fy * 0.24;
      const sunG = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, Math.max(w * 0.54, 210));
      sunG.addColorStop(0, "rgba(255,254,236,0.96)");
      sunG.addColorStop(0.24, "rgba(255,236,158,0.68)");
      sunG.addColorStop(0.55, "rgba(255,204,96,0.24)");
      sunG.addColorStop(1, "rgba(255,204,96,0)");
      ctx.fillStyle = sunG;
      ctx.fillRect(0, 0, w, fy);

      // Dải mây ráng chiều vàng mật ong tầng cao
      drawCkCirrusWisps([
        [w * 0.24, fy * 0.14, w * 0.22, 8.0, -0.04, 0.90],
        [w * 0.76, fy * 0.15, w * 0.21, 7.5, 0.03, 0.85],
        [cx + w * 0.04, fy * 0.36, w * 0.28, 10.0, -0.02, 0.72],
      ], "255,248,212", 0.34);

      // 5 cụm mây hoàng hôn mật ong viền nắng vàng rực (bỏ hẳn nét viền đen cũ)
      const sandCloudL = {
        topCol: "#FFFDF6", midCol: "#FFF2CE", botCol: "#F5C27A",
        shadeCol: "rgba(222,148,68,0.34)", bounceCol: "rgba(255,232,162,0.28)",
        rimCol: "rgba(255,254,236,0.94)", glowRgb: "255,232,148", glowAlpha: 0.46,
        sunDir: 1, alpha: 0.96, variant: 0,
      };
      const sandCloudR = {
        ...sandCloudL, sunDir: -1, variant: 1,
      };
      drawCkPainterlyCloud(w * 0.16, fy * 0.33, 1.16 * scU, sandCloudL);
      drawCkPainterlyCloud(w * 0.84, fy * 0.29, 1.12 * scU, sandCloudR);
      drawCkPainterlyCloud(cx - w * 0.08, fy * 0.20, 0.84 * scU, { ...sandCloudL, variant: 2, alpha: 0.90 });
      drawCkPainterlyCloud(w * 0.64, fy * 0.41, 0.76 * scU, { ...sandCloudR, variant: 2, alpha: 0.84 });
      drawCkPainterlyCloud(w * 0.36, fy * 0.42, 0.66 * scU, { ...sandCloudL, variant: 1, alpha: 0.76 });

      const drawHotAirBalloon = (bx, by, sc, c1, c2) => {
        ctx.save(); ctx.translate(bx, by); ctx.scale(sc, sc);
        const bg = ctx.createRadialGradient(0, -4, 2, 0, -4, 24);
        bg.addColorStop(0, "rgba(255,248,208,0.52)");
        bg.addColorStop(1, "rgba(255,248,208,0)");
        ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(0, -4, 24, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = c1; ctx.strokeStyle = ink; ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(0, -6, 12.5, Math.PI * 0.85, Math.PI * 0.15, false);
        ctx.quadraticCurveTo(8, 5, 4.5, 9);
        ctx.lineTo(-4.5, 9);
        ctx.quadraticCurveTo(-8, 5, -11.2, -0.5);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = c2;
        ctx.beginPath();
        ctx.ellipse(0, -4, 5.2, 12.2, 0, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.strokeStyle = ink; ctx.lineWidth = 0.85;
        ctx.beginPath(); ctx.moveTo(-3.2, 9); ctx.lineTo(-2.6, 13.5); ctx.moveTo(3.2, 9); ctx.lineTo(2.6, 13.5); ctx.stroke();
        ctx.fillStyle = "#C48446";
        ctx.beginPath(); ctx.roundRect(-3.8, 13.2, 7.6, 4.6, 1.2); ctx.fill(); ctx.stroke();
        ctx.restore();
      };
      drawHotAirBalloon(w * 0.27, fy * 0.25, 0.92 * scU, "#FF9EB6", "#FFF4CC");
      drawHotAirBalloon(w * 0.72, fy * 0.20, 0.78 * scU, "#86CCF8", "#FFE684");
      drawHotAirBalloon(cx + w * 0.04, fy * 0.35, 0.56 * scU, "#C8A8F8", "#FFF9DC");

      const fwX = w * 0.76, fwY = fy * 0.56, fwR = 30 * scU;
      ctx.save();
      ctx.strokeStyle = "rgba(182,118,42,0.34)"; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(fwX, fwY, fwR, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(fwX, fwY, fwR * 0.62, 0, Math.PI * 2); ctx.stroke();
      for (let i = 0; i < 10; i++) {
        const ang = (i * Math.PI * 2) / 10;
        ctx.beginPath(); ctx.moveTo(fwX, fwY); ctx.lineTo(fwX + Math.cos(ang) * fwR, fwY + Math.sin(ang) * fwR); ctx.stroke();
        ctx.fillStyle = i % 2 === 0 ? "rgba(244,146,172,0.52)" : "rgba(134,204,247,0.52)";
        ctx.beginPath(); ctx.arc(fwX + Math.cos(ang) * fwR, fwY + Math.sin(ang) * fwR, 3.2 * scU, 0, Math.PI * 2); ctx.fill();
      }
      ctx.beginPath(); ctx.moveTo(fwX - fwR * 0.45, fy); ctx.lineTo(fwX, fwY); ctx.lineTo(fwX + fwR * 0.45, fy); ctx.stroke();
      ctx.restore();

      ctx.fillStyle = "#E4EF9E";
      ctx.beginPath();
      ctx.moveTo(0, fy);
      ctx.quadraticCurveTo(w * 0.20, fy * 0.52, w * 0.48, fy * 0.68);
      ctx.quadraticCurveTo(w * 0.76, fy * 0.50, w, fy * 0.66);
      ctx.lineTo(w, fy); ctx.closePath(); ctx.fill();

      [w * 0.11, w * 0.34, w * 0.61, w * 0.90].forEach((px0, idx) => {
        drawPineTree(px0, fy * 0.65 - (idx % 2) * 10, (0.82 + (idx % 2) * 0.18) * scU, "#9BD474", "#A46B3C");
      });

      ctx.fillStyle = "#C6E786";
      ctx.beginPath();
      ctx.moveTo(0, fy);
      ctx.quadraticCurveTo(w * 0.25, fy * 0.64, w * 0.56, fy * 0.78);
      ctx.quadraticCurveTo(w * 0.82, fy * 0.64, w, fy * 0.76);
      ctx.lineTo(w, fy); ctx.closePath(); ctx.fill();

      const syG = ctx.createLinearGradient(cx - 24, fy * 0.76, cx + 28, fy);
      syG.addColorStop(0, "rgba(255,222,110,0.82)");
      syG.addColorStop(1, "rgba(240,164,46,0.92)");
      ctx.fillStyle = syG;
      ctx.beginPath();
      ctx.moveTo(cx - 10, fy * 0.76);
      ctx.quadraticCurveTo(cx + 16, fy * 0.86, cx + 30, fy);
      ctx.lineTo(cx - 24, fy);
      ctx.quadraticCurveTo(cx - 4, fy * 0.86, cx - 10, fy * 0.76);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "rgba(255,252,226,0.78)"; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(cx - 4, fy * 0.84); ctx.lineTo(cx + 8, fy * 0.84); ctx.stroke();

      const stx = w * 0.44, sty = fy * 0.77;
      ctx.save(); ctx.translate(stx, sty); ctx.scale(1.05 * scU, 1.05 * scU);
      const stallGlow = ctx.createRadialGradient(0, -8, 2, 0, -8, 28);
      stallGlow.addColorStop(0, "rgba(255,232,140,0.62)");
      stallGlow.addColorStop(1, "rgba(255,232,140,0)");
      ctx.fillStyle = stallGlow; ctx.beginPath(); ctx.arc(0, -8, 28, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#C6864C"; ctx.strokeStyle = ink; ctx.lineWidth = 1.2;
      ctx.fillRect(-19, -22, 3.2, 28); ctx.fillRect(15.8, -22, 3.2, 28);
      ctx.fillStyle = "#FFF4D8"; ctx.fillRect(-20, -4, 40, 12); ctx.strokeRect(-20, -4, 40, 12);
      for (let k = 0; k < 6; k++) {
        ctx.fillStyle = k % 2 === 0 ? "#F5AE2E" : "#FFFDF6";
        ctx.beginPath(); ctx.roundRect(-24 + k * 8, -28, 8, 10, [0, 0, 3.5, 3.5]); ctx.fill(); ctx.stroke();
      }
      drawPaperLantern(-10, -14, 0.56, "#FFE282", "255,210,88");
      drawPaperLantern(10, -14, 0.56, "#FFAEBF", "255,174,191");
      ctx.restore();

      [[w * 0.08, fy * 0.76, "#FF94B2", 1.1], [w * 0.32, fy * 0.80, "#7ECBF8", 0.92], [w * 0.62, fy * 0.80, "#CFA8F8", 0.88]].forEach(([lx, ly, lc, ls]) => {
        ctx.save(); ctx.translate(lx, ly); ctx.scale(ls * scU, ls * scU);
        ctx.strokeStyle = "#FFF9EE"; ctx.lineWidth = 3.0;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 30); ctx.stroke();
        ctx.strokeStyle = ink; ctx.lineWidth = 1.15;
        ctx.fillStyle = lc;
        ctx.beginPath(); ctx.arc(0, -7, 10.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = "#FFFFFF"; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.arc(0, -7, 6.2, 0.25, Math.PI * 1.7); ctx.stroke();
        ctx.restore();
      });

      ctx.fillStyle = "#AEE070";
      ctx.beginPath();
      ctx.moveTo(0, fy);
      ctx.quadraticCurveTo(w * 0.34, fy * 0.82, w * 0.68, fy * 0.90);
      ctx.quadraticCurveTo(w * 0.90, fy * 0.83, w, fy * 0.91);
      ctx.lineTo(w, fy); ctx.closePath(); ctx.fill();

      const dx = w * 0.20, dy = fy - 12;
      ctx.save(); ctx.translate(dx, dy); ctx.scale(1.18 * scU, 1.18 * scU);
      const pcGlow = ctx.createRadialGradient(0, -24, 4, 0, -24, 44);
      pcGlow.addColorStop(0, "rgba(255,242,174,0.58)");
      pcGlow.addColorStop(1, "rgba(255,242,174,0)");
      ctx.fillStyle = pcGlow; ctx.beginPath(); ctx.arc(0, -24, 44, 0, Math.PI * 2); ctx.fill();
      for (let k = 0; k < 4; k++) {
        const rw = 29 - k * 1.8;
        ctx.fillStyle = k % 2 === 0 ? "#F6C262" : "#E8A23C";
        ctx.strokeStyle = ink; ctx.lineWidth = 1.35;
        ctx.beginPath(); ctx.ellipse(0, -k * 8.2, rw, 7.6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      ctx.fillStyle = "#D67718";
      ctx.beginPath();
      ctx.moveTo(-18, -26); ctx.quadraticCurveTo(-12, -16, -6, -23);
      ctx.quadraticCurveTo(2, -10, 9, -22); ctx.quadraticCurveTo(17, -15, 20, -26);
      ctx.quadraticCurveTo(0, -32, -18, -26); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#FFF4A8"; ctx.strokeStyle = ink; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.roundRect(-7, -36, 14, 7.5, 2.2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#F04E68";
      ctx.beginPath(); ctx.arc(10.5, -31, 4.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#5B78C4";
      ctx.beginPath(); ctx.arc(-10.5, -30, 3.0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();

      const px = w * 0.80, py = fy - 8;
      ctx.save(); ctx.translate(px, py); ctx.scale(1.18 * scU, 1.18 * scU);
      const pug = ctx.createRadialGradient(0, -28, 5, 0, -28, 56);
      pug.addColorStop(0, "rgba(255,244,174,0.68)");
      pug.addColorStop(0.55, "rgba(255,212,102,0.24)");
      pug.addColorStop(1, "rgba(255,212,102,0)");
      ctx.fillStyle = pug; ctx.beginPath(); ctx.arc(0, -28, 56, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#FCE27E"; ctx.strokeStyle = ink; ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-40, 0); ctx.lineTo(-26, -42);
      ctx.quadraticCurveTo(0, -52, 26, -42);
      ctx.lineTo(40, 0); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#9C4A18";
      ctx.beginPath();
      ctx.moveTo(-26, -42); ctx.quadraticCurveTo(0, -52, 26, -42);
      ctx.lineTo(30, -26);
      ctx.quadraticCurveTo(20, -15, 11, -26);
      ctx.quadraticCurveTo(2, -14, -8, -26);
      ctx.quadraticCurveTo(-18, -15, -30, -26);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "rgba(255,248,218,0.82)"; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(-16, -38); ctx.quadraticCurveTo(-4, -43, 10, -39); ctx.stroke();
      ctx.fillStyle = "#FFFDF6"; ctx.strokeStyle = ink; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.arc(-6, -46, 4.8, 0, Math.PI * 2); ctx.arc(6, -46, 4.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#EE4664";
      ctx.beginPath(); ctx.arc(0, -52, 5.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#FFFFFF"; ctx.beginPath(); ctx.arc(-1.8, -53.8, 1.6, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      const drawBunting = (x0, y0, x1, y1, sag, flags) => {
        const midX = (x0 + x1) * 0.5, midY = Math.max(y0, y1) + sag;
        ctx.strokeStyle = ink; ctx.lineWidth = 1.25;
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(midX, midY, x1, y1); ctx.stroke();
        const cols = ["#F584A4", "#FAD044", "#76C8F8", "#8AD894", "#D0A6FA"];
        for (let i = 1; i <= flags; i++) {
          const t = i / (flags + 1);
          const bx = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * midX + t * t * x1;
          const by = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * midY + t * t * y1;
          ctx.fillStyle = cols[i % cols.length];
          ctx.strokeStyle = ink; ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.moveTo(bx - 7.2, by - 1); ctx.lineTo(bx + 7.2, by + 1); ctx.lineTo(bx, by + 15); ctx.closePath();
          ctx.fill(); ctx.stroke();
          const bg = ctx.createRadialGradient(bx + 7, by + 2, 0.5, bx + 7, by + 2, 13);
          bg.addColorStop(0, "rgba(255,254,224,0.98)");
          bg.addColorStop(0.42, "rgba(255,212,86,0.48)");
          bg.addColorStop(1, "rgba(255,212,86,0)");
          ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(bx + 7, by + 2, 13, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#FFFCE0"; ctx.beginPath(); ctx.arc(bx + 7, by + 2, 2.5, 0, Math.PI * 2); ctx.fill();
        }
      };
      drawBunting(0, 34, w * 0.44, 4, 24, 5);
      drawBunting(w * 0.56, 4, w, 34, 24, 5);
      drawBunting(0, 68, w * 0.25, 28, 18, 3);
      drawBunting(w * 0.75, 28, w, 68, 18, 3);

      drawDaisy(w * 0.08, fy - 10, 3.2, "#FFFDF2", "#F59C2E");
      drawTulip(w * 0.37, fy - 7, 1.0, "#FF8CA8");
      drawDaisy(w * 0.46, fy - 12, 2.9, "#FFE6EE", "#F8C842");
      drawDaisy(w * 0.58, fy - 9, 2.8, "#FFFDF2", "#F59C2E");
      drawTulip(w * 0.92, fy - 6, 0.95, "#F8C842");
      [
        [w * 0.16, fy * 0.48, 3.0], [w * 0.34, fy * 0.40, 2.4], [cx, fy * 0.30, 3.2],
        [w * 0.68, fy * 0.44, 2.6], [w * 0.85, fy * 0.46, 3.0], [w * 0.52, fy * 0.62, 2.2],
      ].forEach(([sx, sy, sr]) => drawSparkle4(sx, sy, sr, "#FFFFFF", "255,224,110", 0.94));

      // Bãi cỏ nắng mật ong & đá cuội tự nhiên (bỏ hoàn toàn nền ô vuông & thảm caro)
      drawNaturalGroundFloor("usagi");
      drawKonpeitoJar(Math.max(26, cx - Math.min(w * 0.36, 150)), fy + fh * 0.54, 0.98);
      drawPeachFruit(Math.min(w - 28, cx + Math.min(w * 0.36, 150)), fy + fh * 0.56, 0.60, false);

      drawCkValleyHaze(fy * 0.74, fy * 0.14, "255,242,190", 0.20);
      drawCkCoordinatedLight({
        sunX, sunY,
        coreRgb: "255,252,224", haloRgb: "255,212,102", beamRgb: "255,244,186",
        beamAlpha: 0.24, rays: [-0.34, -0.14, 0.06, 0.26], topGlowAlpha: 0.26,
      });
    } else if (isCkIce) {
      // =====================================================================
      // 3. MOMONGA — VƯỜN ĐÀO TUYẾT TRÙ PHÚ, CẦU VỒNG PHA LÊ, NÚI TUYẾT & ĐÌNH HOA ĐÀO
      // =====================================================================
      const scM = Math.min(w / 350, fy / 300, 1.32);

      // 1. Trời xanh pha lê chuyển sắc hồng phấn
      const skyG = ctx.createLinearGradient(0, 0, 0, fy);
      skyG.addColorStop(0, "#7ECAFD");
      skyG.addColorStop(0.36, "#BEE7FF");
      skyG.addColorStop(0.72, "#EAE8FF");
      skyG.addColorStop(1, "#FFF0F7");
      ctx.fillStyle = skyG;
      ctx.fillRect(0, 0, w, fy);

      const crystalSun = ctx.createRadialGradient(cx, fy * 0.34, 8, cx, fy * 0.34, Math.max(w * 0.52, 210));
      crystalSun.addColorStop(0, "rgba(255,255,255,0.90)");
      crystalSun.addColorStop(0.40, "rgba(220,242,255,0.44)");
      crystalSun.addColorStop(1, "rgba(220,242,255,0)");
      ctx.fillStyle = crystalSun;
      ctx.fillRect(0, 0, w, fy);

      // Cầu vồng pha lê 5 dải pastel mềm (hòa vào bầu trời tuyết bằng screen blend)
      const rbR = Math.min(w * 0.58, fy * 0.78);
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      [
        ["rgba(255,176,208,0.34)", 16, 8.5],
        ["rgba(255,216,166,0.30)", 12, 8.0],
        ["rgba(255,244,174,0.28)", 8, 7.5],
        ["rgba(162,238,210,0.30)", 4, 8.0],
        ["rgba(146,214,255,0.34)", 0, 8.5],
      ].forEach(([rc, off, lw]) => {
        ctx.strokeStyle = rc;
        ctx.lineWidth = lw;
        ctx.beginPath(); ctx.arc(cx, fy * 0.76, rbR - off * 1.15, Math.PI * 1.06, Math.PI * 1.94); ctx.stroke();
      });
      ctx.restore();

      // Dải mây tuyết mỏng tầng cao + 5 cụm mây bông pha lê-hoa đào
      drawCkCirrusWisps([
        [w * 0.28, fy * 0.14, w * 0.22, 7.5, -0.04, 0.85],
        [w * 0.74, fy * 0.15, w * 0.20, 7.0, 0.04, 0.82],
        [cx, fy * 0.36, w * 0.30, 10.0, 0, 0.68],
      ], "255,255,255", 0.38);

      const iceCloudL = {
        topCol: "#FFFFFF", midCol: "#F2F9FF", botCol: "#D8D4F8",
        shadeCol: "rgba(182,190,240,0.34)", bounceCol: "rgba(218,246,255,0.28)",
        rimCol: "rgba(255,255,255,0.96)", glowRgb: "220,244,255", glowAlpha: 0.46,
        sunDir: 1, alpha: 0.96, variant: 0,
      };
      const iceCloudR = {
        topCol: "#FFFFFF", midCol: "#FFF4F9", botCol: "#F2C8DE",
        shadeCol: "rgba(226,174,206,0.34)", bounceCol: "rgba(255,232,244,0.28)",
        rimCol: "rgba(255,255,255,0.96)", glowRgb: "255,222,238", glowAlpha: 0.44,
        sunDir: -1, alpha: 0.95, variant: 1,
      };
      drawCkPainterlyCloud(w * 0.18, fy * 0.25, 1.16 * scM, iceCloudL);
      drawCkPainterlyCloud(w * 0.82, fy * 0.24, 1.12 * scM, iceCloudR);
      drawCkPainterlyCloud(cx, fy * 0.15, 0.82 * scM, { ...iceCloudL, variant: 2, alpha: 0.90 });
      drawCkPainterlyCloud(w * 0.36, fy * 0.35, 0.70 * scM, { ...iceCloudL, variant: 1, alpha: 0.78 });
      drawCkPainterlyCloud(w * 0.66, fy * 0.34, 0.70 * scM, { ...iceCloudR, variant: 2, alpha: 0.78 });

      // 2. Dãy núi tuyết pha lê + đỉnh tuyết + thác nước
      ctx.fillStyle = "#B6DCF8";
      ctx.beginPath();
      ctx.moveTo(0, fy);
      ctx.lineTo(0, fy * 0.56);
      ctx.lineTo(w * 0.16, fy * 0.40);
      ctx.lineTo(w * 0.34, fy * 0.58);
      ctx.lineTo(w * 0.52, fy * 0.44);
      ctx.lineTo(w * 0.72, fy * 0.56);
      ctx.lineTo(w * 0.88, fy * 0.38);
      ctx.lineTo(w, fy * 0.54);
      ctx.lineTo(w, fy); ctx.closePath(); ctx.fill();

      ctx.fillStyle = "rgba(255,255,255,0.88)";
      [[w * 0.16, fy * 0.40, 22], [w * 0.52, fy * 0.44, 18], [w * 0.88, fy * 0.38, 22]].forEach(([mx0, my0, mw]) => {
        ctx.beginPath();
        ctx.moveTo(mx0, my0);
        ctx.lineTo(mx0 - mw, my0 + mw * 0.92);
        ctx.lineTo(mx0 - mw * 0.3, my0 + mw * 0.65);
        ctx.lineTo(mx0, my0 + mw * 0.88);
        ctx.lineTo(mx0 + mw * 0.35, my0 + mw * 0.62);
        ctx.lineTo(mx0 + mw, my0 + mw * 0.92);
        ctx.closePath(); ctx.fill();
      });

      const wfX = w * 0.65;
      const wfG = ctx.createLinearGradient(wfX, fy * 0.54, wfX, fy * 0.88);
      wfG.addColorStop(0, "rgba(255,255,255,0.88)");
      wfG.addColorStop(0.5, "rgba(164,224,255,0.78)");
      wfG.addColorStop(1, "rgba(220,246,255,0.92)");
      ctx.fillStyle = wfG;
      ctx.fillRect(wfX - 7 * scM, fy * 0.54, 14 * scM, fy * 0.36);
      const wfMist = ctx.createRadialGradient(wfX, fy * 0.86, 2, wfX, fy * 0.86, 28 * scM);
      wfMist.addColorStop(0, "rgba(255,255,255,0.72)");
      wfMist.addColorStop(0.55, "rgba(216,244,255,0.32)");
      wfMist.addColorStop(1, "rgba(216,244,255,0)");
      ctx.fillStyle = wfMist;
      ctx.beginPath(); ctx.ellipse(wfX, fy * 0.86, 28 * scM, 14 * scM, 0, 0, Math.PI * 2); ctx.fill();

      // Rặng cây thông tuyết & cây đào xa dọc chân núi (làm đầy tầng xa cho vườn Momonga!)
      [w * 0.06, w * 0.32, w * 0.43, w * 0.59, w * 0.92].forEach((px0, idx) => {
        drawPineTree(px0, fy * 0.68 - (idx % 2) * 8, (0.76 + (idx % 2) * 0.20) * scM, idx % 2 === 0 ? "#8CD4B8" : "#96C8EE", "#7A6254");
      });

      // Đồi trung cảnh xanh bạc hà mượt
      ctx.fillStyle = "#B4E4CC";
      ctx.beginPath();
      ctx.moveTo(0, fy);
      ctx.quadraticCurveTo(w * 0.28, fy * 0.64, w * 0.58, fy * 0.78);
      ctx.quadraticCurveTo(w * 0.84, fy * 0.64, w, fy * 0.76);
      ctx.lineTo(w, fy); ctx.closePath(); ctx.fill();

      // Cây đào tuyết tầng trung bên phải (cân đối khung cảnh hai bên mà vẫn thoáng trung tâm)
      drawPeachTree(w * 0.75, fy * 0.74, 0.82 * scM, false);

      // ĐÌNH VÒM HOA ĐÀO TRẮNG ĐÈN LỒNG HỒNG PHÁT SÁNG ở giữa vườn
      const ax = cx + w * 0.01, ay = fy * 0.74;
      ctx.save(); ctx.translate(ax, ay); ctx.scale(1.12 * scM, 1.12 * scM);
      const gzGlow = ctx.createRadialGradient(0, -4, 3, 0, -4, 34);
      gzGlow.addColorStop(0, "rgba(255,214,232,0.76)");
      gzGlow.addColorStop(0.55, "rgba(182,226,255,0.30)");
      gzGlow.addColorStop(1, "rgba(182,226,255,0)");
      ctx.fillStyle = gzGlow; ctx.beginPath(); ctx.arc(0, -4, 34, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#FFFFFF"; ctx.strokeStyle = "#76B8E6"; ctx.lineWidth = 1.4;
      ctx.fillRect(-21, -2, 3.6, 26); ctx.strokeRect(-21, -2, 3.6, 26);
      ctx.fillRect(17.4, -2, 3.6, 26); ctx.strokeRect(17.4, -2, 3.6, 26);
      ctx.beginPath(); ctx.arc(0, -2, 20, Math.PI, 0); ctx.stroke();
      ctx.fillStyle = "#FFD2E4"; ctx.strokeStyle = ink; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(-26, -12); ctx.quadraticCurveTo(0, -32, 26, -12); ctx.closePath(); ctx.fill(); ctx.stroke();
      [[-17, -11], [-8, -19], [0, -21], [9, -19], [17, -11]].forEach(([px0, py0]) => {
        ctx.fillStyle = "#FF9EB8"; ctx.beginPath(); ctx.arc(px0, py0, 4.0, 0, Math.PI * 2); ctx.fill();
      });
      drawPaperLantern(0, -11, 0.62, "#FFD2E4", "255,176,210");
      ctx.restore();

      // Hồ gương pha lê lấp lánh bên phải giữa vườn + đá cuội ven hồ
      ctx.save();
      const spG = ctx.createLinearGradient(w * 0.48, fy * 0.84, w * 0.78, fy);
      spG.addColorStop(0, "rgba(210,242,255,0.88)");
      spG.addColorStop(1, "rgba(122,202,250,0.94)");
      ctx.fillStyle = spG;
      ctx.beginPath(); ctx.ellipse(w * 0.62, fy - 12, 46 * scM, 13 * scM, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.92)"; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(w * 0.54, fy - 13); ctx.lineTo(w * 0.66, fy - 13); ctx.stroke();
      ctx.restore();
      drawPebbleStone(w * 0.52, fy - 10, 6.5, 3.6, -0.1, "#E6F4FF", "#FFFFFF", "#5C92BE");
      drawPebbleStone(w * 0.71, fy - 15, 5.5, 3.2, 0.12, "#DDF0FF", "#FFFFFF", "#5C92BE");

      // Đồi tiền cảnh xanh bạc hà
      ctx.fillStyle = "#96DAB4";
      ctx.beginPath();
      ctx.moveTo(0, fy);
      ctx.quadraticCurveTo(w * 0.34, fy * 0.82, w * 0.70, fy * 0.90);
      ctx.quadraticCurveTo(w * 0.90, fy * 0.84, w, fy * 0.92);
      ctx.lineTo(w, fy); ctx.closePath(); ctx.fill();

      // Bụi hoa đào & rặng cỏ tươi dưới chân đồi tiền cảnh cho vườn đầy sức sống
      [
        [w * 0.09, fy - 7, 1.0], [w * 0.28, fy - 8, 0.92],
        [w * 0.42, fy - 10, 0.86], [w * 0.88, fy - 6, 0.95],
      ].forEach(([bx0, by0, bs0]) => {
        ctx.save(); ctx.translate(bx0, by0); ctx.scale(bs0 * scM, bs0 * scM);
        ctx.fillStyle = "#76C89E"; ctx.strokeStyle = "rgba(74,54,52,0.34)"; ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.arc(-6, 0, 6.2, Math.PI, 0);
        ctx.arc(0, -2, 7.4, Math.PI, 0);
        ctx.arc(6, 0, 5.8, Math.PI, 0);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#FF9EB8";
        ctx.beginPath(); ctx.arc(-4, -3, 2.0, 0, Math.PI * 2); ctx.arc(3, -4, 2.2, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      });

      // 3. HERO LANDMARKS CỠ LỚN: CÂY ĐÀO TUYẾT CỔ THỤ + GIỎ ĐÀO + QUẢ ĐÀO TIÊN & CỤM PHA LÊ
      drawPeachTree(w * 0.18, fy - 18, 1.22 * scM, true);
      drawPeachBasket(w * 0.27, fy - 5, 1.05 * scM);
      drawPebbleStone(w * 0.11, fy - 3, 7.5, 4.0, -0.08, "#E6F4FF", "#FFFFFF", "#5C92BE");

      const drawCrystalCluster = (kx, ky, sc) => {
        ctx.save(); ctx.translate(kx, ky); ctx.scale(sc, sc);
        const cg = ctx.createRadialGradient(0, -10, 2, 0, -10, 28);
        cg.addColorStop(0, "rgba(174,232,255,0.82)");
        cg.addColorStop(0.55, "rgba(208,186,255,0.34)");
        cg.addColorStop(1, "rgba(208,186,255,0)");
        ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(0, -10, 28, 0, Math.PI * 2); ctx.fill();
        [[-8, -16, -0.25, "#A8E2FF"], [0, -24, 0.04, "#D6ECFF"], [9, -14, 0.28, "#D4BFFF"]].forEach(([ox, hy0, rot, col]) => {
          ctx.save(); ctx.translate(ox, 0); ctx.rotate(rot);
          ctx.fillStyle = col; ctx.strokeStyle = "#48749E"; ctx.lineWidth = 1.05;
          ctx.beginPath(); ctx.moveTo(-4.5, 0); ctx.lineTo(-3.5, hy0 * 0.72); ctx.lineTo(0, hy0); ctx.lineTo(3.5, hy0 * 0.72); ctx.lineTo(4.5, 0); ctx.closePath();
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = "rgba(255,255,255,0.65)";
          ctx.beginPath(); ctx.moveTo(-2, -2); ctx.lineTo(0, hy0 + 2); ctx.lineTo(1.5, hy0 * 0.65); ctx.closePath(); ctx.fill();
          ctx.restore();
        });
        ctx.restore();
      };
      drawCrystalCluster(w * 0.72, fy - 4, 0.98 * scM);
      drawCrystalCluster(w * 0.92, fy - 3, 0.78 * scM);
      drawPeachFruit(w * 0.82, fy - 24, 1.68 * scM, true);
      drawPeachFruit(w * 0.76, fy - 6, 0.62 * scM, false);

      // 4. KHUNG CÀNH HOA ĐÀO TUYẾT & CHUÔNG GIÓ PHA LÊ RỦ TỪ 2 GÓC TRÊN
      const drawCornerBlossomBranch = (isRight) => {
        ctx.save();
        if (isRight) { ctx.translate(w, 0); ctx.scale(-1, 1); }
        ctx.strokeStyle = "#8C5D42"; ctx.lineWidth = 3.2;
        ctx.beginPath(); ctx.moveTo(-6, 16); ctx.quadraticCurveTo(w * 0.14, 24, w * 0.28, 48); ctx.stroke();
        ctx.lineWidth = 2.0;
        ctx.beginPath(); ctx.moveTo(w * 0.10, 22); ctx.quadraticCurveTo(w * 0.16, 44, w * 0.12, 62); ctx.stroke();
        [[18, 20, 11], [42, 26, 12], [68, 34, 10], [92, 46, 8.5], [34, 46, 9], [52, 56, 7.5]].forEach(([fx0, fy0, fr], idx) => {
          ctx.fillStyle = idx % 2 === 0 ? "#FFD6E6" : "#FFF2F7";
          ctx.strokeStyle = "rgba(74,54,52,0.28)"; ctx.lineWidth = 0.9;
          ctx.beginPath(); ctx.arc(fx0 * scM, fy0 * scM, fr * scM, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = "#FF9BB8";
          ctx.beginPath(); ctx.arc(fx0 * scM, fy0 * scM, fr * 0.28 * scM, 0, Math.PI * 2); ctx.fill();
        });
        const chX = 58 * scM, chY = 48 * scM;
        ctx.strokeStyle = "#6898C4"; ctx.lineWidth = 0.9;
        ctx.beginPath(); ctx.moveTo(chX, 34 * scM); ctx.lineTo(chX, chY); ctx.stroke();
        const chG = ctx.createRadialGradient(chX, chY + 4, 1, chX, chY + 4, 14);
        chG.addColorStop(0, "rgba(216,242,255,0.92)");
        chG.addColorStop(1, "rgba(216,242,255,0)");
        ctx.fillStyle = chG; ctx.beginPath(); ctx.arc(chX, chY + 4, 14, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "rgba(214,242,255,0.88)"; ctx.strokeStyle = "#5B94C4"; ctx.lineWidth = 1.0;
        ctx.beginPath(); ctx.arc(chX, chY + 4, 5.5, Math.PI, 0); ctx.lineTo(chX + 5.5, chY + 8); ctx.lineTo(chX - 5.5, chY + 8); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#FFAAC4"; ctx.fillRect(chX - 2.2, chY + 10, 4.4, 11);
        ctx.restore();
      };
      drawCornerBlossomBranch(false);
      drawCornerBlossomBranch(true);

      // 14 cánh hoa đào bay lượn khắp không gian cho sinh động, hết hiu quạnh
      [
        [w * 0.22, fy * 0.38], [w * 0.34, fy * 0.28], [w * 0.45, fy * 0.44],
        [w * 0.56, fy * 0.32], [w * 0.67, fy * 0.40], [w * 0.79, fy * 0.46],
        [w * 0.14, fy * 0.52], [w * 0.31, fy * 0.62], [w * 0.47, fy * 0.58],
        [w * 0.62, fy * 0.60], [w * 0.85, fy * 0.56], [w * 0.39, fy * 0.72],
      ].forEach(([px0, py0], idx) => {
        ctx.save(); ctx.translate(px0, py0); ctx.rotate(idx * 0.8 + 0.3);
        ctx.fillStyle = idx % 2 === 0 ? "rgba(255,176,204,0.88)" : "rgba(255,222,236,0.92)";
        ctx.beginPath(); ctx.ellipse(0, 0, 3.8, 2.0, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      });
      [
        [w * 0.28, fy * 0.48, 3.0, "196,232,255"], [w * 0.73, fy * 0.40, 3.2, "255,196,220"],
        [cx - w * 0.08, fy * 0.28, 2.5, "255,255,255"], [w * 0.58, fy * 0.54, 2.6, "196,232,255"],
        [w * 0.14, fy * 0.56, 2.4, "255,196,220"], [w * 0.86, fy * 0.36, 2.8, "255,255,255"],
      ].forEach(([sx, sy, sr, rgb]) => drawSparkle4(sx, sy, sr, "#FFFFFF", rgb, 0.95));

      drawTulip(w * 0.07, fy - 4, 1.0, "#FF9EB8");
      drawTulip(w * 0.35, fy - 7, 0.94, "#9CD2FF");
      drawDaisy(w * 0.48, fy - 9, 2.9, "#FFFFFF", "#F8C848");
      drawDaisy(w * 0.60, fy - 7, 2.7, "#FFE6F0", "#F8C848");
      drawTulip(w * 0.94, fy - 5, 0.90, "#FF9EB8");

      // Bãi cỏ tuyết bạc hà & đá cuội pha lê tự nhiên (bỏ nền ô vuông & thảm caro)
      drawNaturalGroundFloor("momonga");
      drawPeachFruit(Math.max(26, cx - Math.min(w * 0.36, 148)), fy + fh * 0.56, 0.62, false);
      drawKonpeitoJar(Math.min(w - 28, cx + Math.min(w * 0.36, 148)), fy + fh * 0.55, 0.96);

      drawCkValleyHaze(fy * 0.72, fy * 0.14, "244,246,255", 0.22);
      drawCkCoordinatedLight({
        sunX: cx, sunY: fy * 0.26,
        coreRgb: "255,255,255", haloRgb: "184,228,255", beamRgb: "255,232,246",
        beamAlpha: 0.22, rays: [-0.32, -0.10, 0.10, 0.32], topGlowAlpha: 0.24,
      });
    } else {
      // =====================================================================
      // 1. CHIIKAWA (light) v159 — GHIBLI / ORI MATTE PAINTING LÀNG NHÀ BÁNH QUY MÁI NẤM
      //    (0 viền đen hoạt hình · 0 tam giác/đa giác gãy · 100% Bézier S-curve & Tapered Splines ·
      //     Mây Cumulus Alpha-Offset ngược sáng · 6 lớp chiều sâu kẹp sương elip ·
      //     Phản chiếu lật trục Y xuống dòng suối chảy thẳng qua sàn · Vân giấy màu nước hậu kỳ!)
      // =====================================================================
      const CM = getChiikawaSceneMetrics(w, h);
      const {
        unit, sunX, sunY, spread,
        houseX, houseY, houseSc,
        boardX, boardY, boardSc,
        winX, winY, lanternLX, lanternLY, lanternRX, lanternRY,
        bridgeX, bridgeY, bridgeHalfW,
        streamTopX, streamTopY, streamFloorHalfW,
      } = CM;

      // Seeded PRNG cho hạt vân giấy & bụi hoa hữu cơ đồng nhất mọi lần render
      let ckRngState = 0x434B3135;
      const ckRand = () => {
        ckRngState = (ckRngState * 1664525 + 1013904223) >>> 0;
        return ckRngState / 4294967296;
      };

      // Helper A: Tapered Spline tính pháp tuyến dọc đường cong Bézier (cành đào, rễ cây, dải khói, dòng nước)
      const sampleCubicCk = (p0, c1, c2, p1, steps = 16) => {
        const pts = [];
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const it = 1 - t;
          pts.push([
            it * it * it * p0[0] + 3 * it * it * t * c1[0] + 3 * it * t * t * c2[0] + t * t * t * p1[0],
            it * it * it * p0[1] + 3 * it * it * t * c1[1] + 3 * it * t * t * c2[1] + t * t * t * p1[1],
          ]);
        }
        return pts;
      };
      const traceTaperedCk = (pts, wStart, wEnd) => {
        const n = pts.length;
        const left = [], right = [];
        for (let i = 0; i < n; i++) {
          const prev = pts[Math.max(0, i - 1)];
          const next = pts[Math.min(n - 1, i + 1)];
          let tx = next[0] - prev[0], ty = next[1] - prev[1];
          const len = Math.hypot(tx, ty) || 1;
          const nx = -ty / len, ny = tx / len;
          const u = i / (n - 1);
          const hw = (wStart * (1 - u) + wEnd * u) * 0.5;
          left.push([pts[i][0] + nx * hw, pts[i][1] + ny * hw]);
          right.push([pts[i][0] - nx * hw, pts[i][1] - ny * hw]);
        }
        ctx.beginPath();
        ctx.moveTo(left[0][0], left[0][1]);
        for (let i = 1; i < n - 1; i++) {
          ctx.quadraticCurveTo(left[i][0], left[i][1], (left[i][0] + left[i + 1][0]) * 0.5, (left[i][1] + left[i + 1][1]) * 0.5);
        }
        ctx.lineTo(left[n - 1][0], left[n - 1][1]);
        ctx.lineTo(right[n - 1][0], right[n - 1][1]);
        for (let i = n - 2; i >= 1; i--) {
          ctx.quadraticCurveTo(right[i][0], right[i][1], (right[i][0] + right[i - 1][0]) * 0.5, (right[i][1] + right[i - 1][1]) * 0.5);
        }
        ctx.lineTo(right[0][0], right[0][1]);
        ctx.closePath();
      };

      // Helper B: Mây Cumulus Ghibli Offscreen + Alpha-Offset Backlit Rim Light (mềm mịn tuyệt đối, 0 viền cứng!)
      const drawCkAlphaCloud = (clx, cly, sc, opts = {}) => {
        const {
          topCol = "#FFFFFF",
          midCol = "#FFF9F0",
          botCol = "#CBDDF4",
          shadeCol = "rgba(136,174,218,0.34)",
          bounceCol = "rgba(255,232,198,0.34)",
          rimCol = "rgba(255,253,234,0.98)",
          glowRgb = "255,244,204",
          glowAlpha = 0.40,
          sunDir = 1,
          alpha = 0.94,
          variant = 0,
        } = opts;
        const puffs =
          variant === 1
            ? [[-56, 12, 18], [-38, 4, 24], [-18, -7, 30], [4, -12, 28], [24, -4, 24], [44, 6, 19], [58, 12, 14], [-24, 13, 22], [2, 12, 26], [26, 13, 22]]
            : variant === 2
            ? [[-46, 11, 16], [-26, 3, 22], [-6, -8, 26], [16, -3, 22], [34, 6, 17], [48, 11, 13], [-14, 12, 20], [10, 12, 21]]
            : [[-60, 12, 18], [-42, 4, 25], [-20, -5, 29], [2, -14, 34], [24, -7, 27], [42, 3, 22], [58, 10, 16], [-30, 13, 22], [-4, 13, 27], [22, 13, 24]];

        const cw = 260, ch = 128;
        const cx0 = cw * 0.5, cy0 = ch * 0.58;

        const maskC = document.createElement("canvas");
        maskC.width = cw; maskC.height = ch;
        const mctx = maskC.getContext("2d");
        mctx.translate(cx0, cy0);
        for (let i = 0; i < puffs.length; i++) {
          const [px0, py0, pr] = puffs[i];
          const pg = mctx.createRadialGradient(px0, py0, pr * 0.14, px0, py0, pr * 1.18);
          pg.addColorStop(0, "rgba(255,255,255,1)");
          pg.addColorStop(0.54, "rgba(255,255,255,0.92)");
          pg.addColorStop(0.82, "rgba(255,255,255,0.42)");
          pg.addColorStop(1, "rgba(255,255,255,0)");
          mctx.fillStyle = pg;
          mctx.beginPath(); mctx.arc(px0, py0, pr * 1.18, 0, Math.PI * 2); mctx.fill();
        }
        mctx.globalCompositeOperation = "destination-in";
        const cutG = mctx.createLinearGradient(0, -54, 0, 32);
        cutG.addColorStop(0, "rgba(0,0,0,1)");
        cutG.addColorStop(0.75, "rgba(0,0,0,1)");
        cutG.addColorStop(0.92, "rgba(0,0,0,0.40)");
        cutG.addColorStop(1, "rgba(0,0,0,0)");
        mctx.fillStyle = cutG;
        mctx.fillRect(-cx0, -cy0, cw, ch);

        const rimC = document.createElement("canvas");
        rimC.width = cw; rimC.height = ch;
        const rctx = rimC.getContext("2d");
        rctx.drawImage(maskC, 0, 0);
        rctx.globalCompositeOperation = "source-in";
        rctx.fillStyle = rimCol;
        rctx.fillRect(0, 0, cw, ch);
        rctx.globalCompositeOperation = "destination-out";
        rctx.drawImage(maskC, -sunDir * 4.2, 5.2);

        const bodyC = document.createElement("canvas");
        bodyC.width = cw; bodyC.height = ch;
        const bctx = bodyC.getContext("2d");
        bctx.drawImage(maskC, 0, 0);
        bctx.globalCompositeOperation = "source-in";
        const bG = bctx.createLinearGradient(0, cy0 - 44, 0, cy0 + 24);
        bG.addColorStop(0, topCol);
        bG.addColorStop(0.54, midCol);
        bG.addColorStop(1, botCol);
        bctx.fillStyle = bG;
        bctx.fillRect(0, 0, cw, ch);
        bctx.globalCompositeOperation = "source-atop";
        const shG = bctx.createLinearGradient(0, cy0 - 10, 0, cy0 + 24);
        shG.addColorStop(0, "rgba(0,0,0,0)");
        shG.addColorStop(0.52, shadeCol);
        shG.addColorStop(0.84, shadeCol);
        shG.addColorStop(1, bounceCol);
        bctx.fillStyle = shG;
        bctx.fillRect(0, 0, cw, ch);

        const drawW = cw * sc * 0.72;
        const drawH = ch * sc * 0.72;
        const dx0 = clx - drawW * 0.5;
        const dy0 = cly - drawH * 0.56;

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        ctx.translate(clx + sunDir * 6 * sc, cly - 6 * sc);
        ctx.scale(1.0, 0.48);
        const hg = ctx.createRadialGradient(0, 0, 6 * sc, 0, 0, 74 * sc);
        hg.addColorStop(0, `rgba(${glowRgb}, ${glowAlpha.toFixed(3)})`);
        hg.addColorStop(0.50, `rgba(${glowRgb}, ${(glowAlpha * 0.36).toFixed(3)})`);
        hg.addColorStop(1, `rgba(${glowRgb}, 0)`);
        ctx.fillStyle = hg;
        ctx.beginPath(); ctx.arc(0, 0, 74 * sc, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        ctx.drawImage(bodyC, dx0, dy0, drawW, drawH);
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        ctx.globalAlpha = alpha * 0.50;
        ctx.drawImage(rimC, dx0 - drawW * 0.02 + sunDir * 1.4, dy0 - drawH * 0.02 - 1.4, drawW * 1.04, drawH * 1.04);
        ctx.globalAlpha = alpha * 0.90;
        ctx.drawImage(rimC, dx0, dy0, drawW, drawH);
        ctx.restore();
        ctx.restore();

        if (typeof releaseCanvas === "function") {
          releaseCanvas(maskC);
          releaseCanvas(rimC);
          releaseCanvas(bodyC);
        }
      };

      // Helper C: Dải sương elip kẹp giữa các tầng chiều sâu (Atmospheric Sandwiching — 0 cạnh chữ nhật!)
      const drawCkEllipMist = (mx, my, rxM, ryM, rgb, alpha) => {
        ctx.save();
        ctx.translate(mx, my);
        ctx.scale(1, ryM / Math.max(1, rxM));
        const mg = ctx.createRadialGradient(0, 0, 2, 0, 0, rxM);
        mg.addColorStop(0, `rgba(${rgb}, ${alpha.toFixed(3)})`);
        mg.addColorStop(0.55, `rgba(${rgb}, ${(alpha * 0.40).toFixed(3)})`);
        mg.addColorStop(1, `rgba(${rgb}, 0)`);
        ctx.fillStyle = mg;
        ctx.beginPath(); ctx.arc(0, 0, rxM, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      };

      // Helper D: Cây Ghibli tán bông nhiều lớp sáng/tối (CẤM vẽ tam giác!)
      const drawGhibliTree = (tx, ty, sc, palette = "meadow") => {
        ctx.save();
        ctx.translate(tx, ty);
        ctx.scale(sc, sc);
        // Thân cây uốn mềm bằng Tapered Spline (đón nắng bên phải)
        const trkPts = sampleCubicCk([0, 6], [-1.6, -4], [1.2, -13], [0, -21], 10);
        const trkG = ctx.createLinearGradient(-4, 0, 4, 0);
        trkG.addColorStop(0, palette === "far" ? "#6F8A86" : "#6D4F44");
        trkG.addColorStop(0.65, palette === "far" ? "#849E96" : "#8F6652");
        trkG.addColorStop(1, palette === "far" ? "#A6BEB0" : "#B88C6E");
        ctx.fillStyle = trkG;
        traceTaperedCk(trkPts, 5.2, 2.0);
        ctx.fill();

        const cols =
          palette === "sakura"
            ? { sh: "#D488A4", mid: "#F6B4CA", hi: "#FFEAF2", rim: "rgba(255,252,240,0.75)" }
            : palette === "far"
            ? { sh: "#7CA998", mid: "#9AC4AA", hi: "#C4DFC2", rim: "rgba(255,250,224,0.34)" }
            : { sh: "#427C56", mid: "#6EB466", hi: "#B8E27E", rim: "rgba(255,252,216,0.68)" };

        // Tán bóng râm phía dưới-trái
        ctx.fillStyle = cols.sh;
        ctx.beginPath();
        [[-10, -20, 9.5], [1, -19, 10.5], [9, -20, 8.8], [-4, -27, 9.2]].forEach(([bx, by, br]) => {
          ctx.moveTo(bx + br, by); ctx.arc(bx, by, br, 0, Math.PI * 2);
        });
        ctx.fill();
        // Tán giữa mềm mại
        ctx.fillStyle = cols.mid;
        ctx.beginPath();
        [[-8, -24, 8.8], [3, -24, 9.8], [10, -23, 7.6], [0, -31, 9.4]].forEach(([bx, by, br]) => {
          ctx.moveTo(bx + br, by); ctx.arc(bx, by, br, 0, Math.PI * 2);
        });
        ctx.fill();
        // Chỏm tán đón nắng bình minh bên phải-trên
        ctx.fillStyle = cols.hi;
        ctx.beginPath();
        [[2, -32, 7.2], [9, -26, 6.4], [-3, -29, 5.4]].forEach(([bx, by, br]) => {
          ctx.moveTo(bx + br, by); ctx.arc(bx, by, br, 0, Math.PI * 2);
        });
        ctx.fill();
        // Light wrap mảnh viền phải tán cây
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        ctx.strokeStyle = cols.rim; ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.arc(3, -31, 7.6, -1.1, 0.25); ctx.stroke();
        ctx.beginPath(); ctx.arc(10, -25, 6.6, -0.8, 0.5); ctx.stroke();
        ctx.restore();
        ctx.restore();
      };

      // Helper E: Đèn lồng giấy Ghibli 3D bán trong suốt tỏa 2 lớp bloom (0 viền đen!)
      const drawGhibliLantern = (lx, ly, sc, tintHex = "#FFDCA0", glowRgb = "255,212,116") => {
        ctx.save();
        ctx.translate(lx, ly);
        ctx.scale(sc, sc);
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        const lg1 = ctx.createRadialGradient(0, 2, 1, 0, 2, 22);
        lg1.addColorStop(0, `rgba(${glowRgb}, 0.72)`);
        lg1.addColorStop(0.45, `rgba(${glowRgb}, 0.26)`);
        lg1.addColorStop(1, `rgba(${glowRgb}, 0)`);
        ctx.fillStyle = lg1;
        ctx.beginPath(); ctx.arc(0, 2, 22, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        // Dây treo mảnh màu đồng ấm
        ctx.strokeStyle = "rgba(112,76,58,0.75)"; ctx.lineWidth = 0.9;
        ctx.beginPath(); ctx.moveTo(0, -7.5); ctx.lineTo(0, -3.5); ctx.stroke();
        // Thân đèn giấy 3D sáng từ lõi trong
        const bG = ctx.createRadialGradient(0.8, 1.2, 0.6, 0, 2, 6.8);
        bG.addColorStop(0, "#FFFDF0");
        bG.addColorStop(0.52, tintHex);
        bG.addColorStop(1, "rgba(218,128,96,0.92)");
        ctx.fillStyle = bG;
        ctx.beginPath(); ctx.ellipse(0, 2, 5.2, 6.2, 0, 0, Math.PI * 2); ctx.fill();
        // Gân nan tre mềm ngang đèn
        ctx.strokeStyle = "rgba(166,94,64,0.26)"; ctx.lineWidth = 0.65;
        ctx.beginPath();
        ctx.ellipse(0, 0.4, 4.9, 1.2, 0, 0, Math.PI);
        ctx.ellipse(0, 3.4, 4.9, 1.2, 0, 0, Math.PI);
        ctx.stroke();
        // Nắp gỗ trên & đáy
        ctx.fillStyle = "#7A5242";
        ctx.beginPath(); ctx.roundRect(-2.6, -4.6, 5.2, 1.8, 0.8); ctx.roundRect(-2.2, 7.2, 4.4, 1.6, 0.8); ctx.fill();
        ctx.restore();
      };

      // Helper F: Hoa cúc / hoa dại mềm không viền gắt
      const drawSoftBlossom = (fx0, fy0, r, petalCol = "#FFFFFF", coreCol = "#F8CA4C") => {
        ctx.save(); ctx.translate(fx0, fy0);
        ctx.fillStyle = petalCol;
        for (let a = 0; a < 5; a++) {
          const ang = (a * Math.PI * 2) / 5 - Math.PI * 0.5;
          ctx.beginPath();
          ctx.ellipse(Math.cos(ang) * r, Math.sin(ang) * r, r * 0.66, r * 0.50, ang, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = coreCol;
        ctx.beginPath(); ctx.arc(0, 0, r * 0.58, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      };

      // =====================================================================
      // LỚP 1: BẦU TRỜI BÌNH MINH GHIBLI 6 MỐC + MẶT TRỜI 3 TẦNG + CẦU VỒNG SƯƠNG
      // =====================================================================
      const skyG = ctx.createLinearGradient(0, 0, 0, fy);
      skyG.addColorStop(0, "#4FA2E4");
      skyG.addColorStop(0.22, "#84CAF7");
      skyG.addColorStop(0.46, "#BFE7FF");
      skyG.addColorStop(0.72, "#FCECD6");
      skyG.addColorStop(0.89, "#FFE3B6");
      skyG.addColorStop(1, "#FFF8E2");
      ctx.fillStyle = skyG;
      ctx.fillRect(0, 0, w, fy);

      // Nguồn sáng mặt trời sớm 3 tầng mềm (lõi trắng -> quầng mật ong -> hào quang khí quyển)
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      const sunHalo = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, Math.max(w * 0.56, 240));
      sunHalo.addColorStop(0, "rgba(255,255,244,0.96)");
      sunHalo.addColorStop(0.18, "rgba(255,244,198,0.62)");
      sunHalo.addColorStop(0.48, "rgba(255,214,174,0.24)");
      sunHalo.addColorStop(1, "rgba(255,214,174,0)");
      ctx.fillStyle = sunHalo;
      ctx.fillRect(0, 0, w, fy);
      const sunCore = ctx.createRadialGradient(sunX, sunY, 1, sunX, sunY, 34 * unit);
      sunCore.addColorStop(0, "rgba(255,255,252,0.92)");
      sunCore.addColorStop(0.45, "rgba(255,248,208,0.38)");
      sunCore.addColorStop(1, "rgba(255,248,208,0)");
      ctx.fillStyle = sunCore;
      ctx.beginPath(); ctx.arc(sunX, sunY, 34 * unit, 0, Math.PI * 2); ctx.fill();

      // Cầu vồng sương bình minh cực nhẹ (khoảng thở sau quả cầu 3D, không chọi mắt!)
      const rbR = Math.min(w * 0.48, fy * 0.72);
      [
        ["rgba(255,188,208,0.22)", 10, 6.5],
        ["rgba(255,238,174,0.20)", 5, 6.0],
        ["rgba(168,232,255,0.22)", 0, 6.5],
      ].forEach(([rc, off, lw]) => {
        ctx.strokeStyle = rc; ctx.lineWidth = lw;
        ctx.beginPath(); ctx.arc(cx - spread * 0.08, fy * 0.78, rbR - off, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
      });
      ctx.restore();

      // =====================================================================
      // LỚP 2: MÂY CIRRUS TẦNG CAO & MÂY CUMULUS ALPHA-OFFSET NGƯỢC SÁNG
      // =====================================================================
      drawCkCirrusWisps([
        [cx - spread * 0.80, fy * 0.13, Math.min(w * 0.24, 170), 7.0, -0.04, 0.85],
        [cx + spread * 0.75, fy * 0.12, Math.min(w * 0.22, 160), 6.5, 0.03, 0.88],
        [cx, fy * 0.34, Math.min(w * 0.30, 210), 9.0, -0.02, 0.62],
      ], "255,252,240", 0.34);

      const clSc = Math.min(unit * 1.04, 1.32);
      const ckCloudLeft = {
        topCol: "#FFFFFF", midCol: "#FFFDF8", botCol: "#CADFF5",
        shadeCol: "rgba(132,174,222,0.32)", bounceCol: "rgba(255,238,208,0.34)",
        rimCol: "rgba(255,253,236,0.96)", glowRgb: "255,244,202", glowAlpha: 0.42,
        sunDir: 1, alpha: 0.94, variant: 0,
      };
      const ckCloudRight = {
        topCol: "#FFFFFF", midCol: "#FFF6F2", botCol: "#F2CEDB",
        shadeCol: "rgba(218,166,188,0.28)", bounceCol: "rgba(255,236,204,0.36)",
        rimCol: "rgba(255,254,238,0.98)", glowRgb: "255,238,192", glowAlpha: 0.46,
        sunDir: -1, alpha: 0.94, variant: 1,
      };
      // Đặt mây ôm 2 bên, chừa khoảng thở sáng trong cho vùng tâm quả cầu 3D!
      drawCkAlphaCloud(cx - spread * 0.96, fy * 0.24, 1.12 * clSc, ckCloudLeft);
      drawCkAlphaCloud(cx + spread * 0.98, fy * 0.23, 1.06 * clSc, ckCloudRight);
      drawCkAlphaCloud(cx - spread * 0.28, fy * 0.15, 0.74 * clSc, { ...ckCloudLeft, variant: 2, alpha: 0.86 });
      if (CM.isWide) {
        drawCkAlphaCloud(w * 0.07, fy * 0.31, 0.86 * clSc, { ...ckCloudLeft, variant: 1, alpha: 0.78 });
        drawCkAlphaCloud(w * 0.93, fy * 0.30, 0.84 * clSc, { ...ckCloudRight, variant: 2, alpha: 0.78 });
      }

      // Đàn chim nhỏ từ xa tạo cảm giác quy mô bầu trời (silhouette cực mảnh)
      [
        [cx - spread * 0.32, fy * 0.25, 0.82],
        [cx - spread * 0.18, fy * 0.21, 0.64],
        [cx + spread * 0.26, fy * 0.27, 0.72],
      ].forEach(([bx0, by0, bs0]) => {
        ctx.save(); ctx.translate(bx0, by0); ctx.scale(bs0 * unit, bs0 * unit);
        ctx.strokeStyle = "rgba(92,118,142,0.52)"; ctx.lineWidth = 1.15;
        ctx.beginPath(); ctx.moveTo(-6, 1); ctx.quadraticCurveTo(-3, -2.8, 0, 0.2); ctx.quadraticCurveTo(3, -2.8, 6, 1); ctx.stroke();
        ctx.restore();
      });

      // =====================================================================
      // LỚP 3: RẶNG NÚI XA HÒA 65% SƯƠNG CHÂN TRỜI + LÀNG NẤM XA + SƯƠNG KẸP TẦNG 1
      // =====================================================================
      const farMtG = ctx.createLinearGradient(0, fy * 0.44, 0, fy * 0.76);
      farMtG.addColorStop(0, "rgba(134,186,214,0.64)");
      farMtG.addColorStop(0.55, "rgba(176,214,210,0.52)");
      farMtG.addColorStop(1, "rgba(232,242,226,0.22)");
      ctx.fillStyle = farMtG;
      ctx.beginPath();
      ctx.moveTo(0, fy);
      ctx.lineTo(0, fy * 0.60);
      ctx.bezierCurveTo(w * 0.14, fy * 0.47, w * 0.28, fy * 0.52, cx - spread * 0.22, fy * 0.63);
      ctx.bezierCurveTo(cx + spread * 0.10, fy * 0.66, w * 0.68, fy * 0.46, w * 0.86, fy * 0.54);
      ctx.quadraticCurveTo(w * 0.94, fy * 0.57, w, fy * 0.54);
      ctx.lineTo(w, fy); ctx.closePath(); ctx.fill();

      // Viền nắng sớm mảnh bám sườn núi xa bên phải
      ctx.strokeStyle = "rgba(255,252,232,0.48)"; ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(cx + spread * 0.10, fy * 0.64);
      ctx.bezierCurveTo(w * 0.68, fy * 0.46, w * 0.86, fy * 0.54, w, fy * 0.54);
      ctx.stroke();

      // Đồi xa xanh mint mượt + cụm cây xa soft-focus + mái nấm xa nhỏ
      const farHillG = ctx.createLinearGradient(0, fy * 0.56, 0, fy * 0.84);
      farHillG.addColorStop(0, "#B8E2AE");
      farHillG.addColorStop(0.55, "#94CC96");
      farHillG.addColorStop(1, "#72B284");
      ctx.fillStyle = farHillG;
      ctx.beginPath();
      ctx.moveTo(0, fy);
      ctx.lineTo(0, fy * 0.64);
      ctx.bezierCurveTo(w * 0.20, fy * 0.55, cx - spread * 0.30, fy * 0.67, cx, fy * 0.72);
      ctx.bezierCurveTo(cx + spread * 0.35, fy * 0.69, w * 0.82, fy * 0.57, w, fy * 0.66);
      ctx.lineTo(w, fy); ctx.closePath(); ctx.fill();

      [cx - spread * 0.88, cx - spread * 0.44, cx + spread * 0.42, cx + spread * 0.88].forEach((tx0, idx) => {
        drawGhibliTree(tx0, fy * 0.69 - (idx % 2) * 5 * unit, (0.64 + (idx % 2) * 0.12) * unit, "far");
      });

      // Ngôi nhà nấm xanh nhỏ từ xa phía sườn đồi phải (chấm nét kể chuyện, hòa sương nhẹ)
      ctx.save();
      const d2x = cx + spread * 0.56, d2y = fy * 0.675;
      ctx.translate(d2x, d2y); ctx.scale(0.54 * unit, 0.54 * unit);
      ctx.globalAlpha = 0.78;
      ctx.fillStyle = "#F5EBD8";
      ctx.beginPath(); ctx.roundRect(-12, -8, 24, 18, 4); ctx.fill();
      const d2Cap = ctx.createLinearGradient(-18, -16, 18, -8);
      d2Cap.addColorStop(0, "#6EB2DC"); d2Cap.addColorStop(0.65, "#94D2F4"); d2Cap.addColorStop(1, "#DDF4FF");
      ctx.fillStyle = d2Cap;
      ctx.beginPath(); ctx.moveTo(-19, -7); ctx.bezierCurveTo(-18, -24, 18, -24, 19, -7); ctx.quadraticCurveTo(0, -3, -19, -7); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#FFF7E2"; ctx.beginPath(); ctx.arc(-6, -15, 2.4, 0, Math.PI * 2); ctx.arc(7, -14, 2.0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#FFE794"; ctx.beginPath(); ctx.arc(0, -1, 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // Lớp sương khí quyển elip 1 kẹp giữa tầng xa & trung cảnh
      drawCkEllipMist(cx, fy * 0.69, Math.max(w * 0.54, 320), fy * 0.09, "255,250,234", 0.42);

      // =====================================================================
      // LỚP 4: TRUNG CẢNH ĐỒI NẮNG · SUỐI UỐN LƯỢN · CẦU GỖ VÒM · HERO NHÀ NẤM & BẢNG NHIỆM VỤ
      // =====================================================================
      const midHillG = ctx.createLinearGradient(0, fy * 0.65, 0, fy);
      midHillG.addColorStop(0, "#BCE682");
      midHillG.addColorStop(0.45, "#8AD072");
      midHillG.addColorStop(1, "#559C5A");
      ctx.fillStyle = midHillG;
      ctx.beginPath();
      ctx.moveTo(0, fy);
      ctx.lineTo(0, fy * 0.72);
      ctx.bezierCurveTo(cx - spread * 0.82, fy * 0.64, cx - spread * 0.25, fy * 0.75, cx, fy * 0.77);
      ctx.bezierCurveTo(cx + spread * 0.30, fy * 0.76, cx + spread * 0.85, fy * 0.65, w, fy * 0.74);
      ctx.lineTo(w, fy); ctx.closePath(); ctx.fill();

      // Viền nắng vàng chanh ấm chạy dọc đỉnh sống đồi trung cảnh
      ctx.strokeStyle = "rgba(255,252,204,0.64)"; ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, fy * 0.72);
      ctx.bezierCurveTo(cx - spread * 0.82, fy * 0.64, cx - spread * 0.25, fy * 0.75, cx, fy * 0.77);
      ctx.bezierCurveTo(cx + spread * 0.30, fy * 0.76, cx + spread * 0.85, fy * 0.65, w, fy * 0.74);
      ctx.stroke();

      // Dòng suối nắng uốn cong Bézier S-curve từ khe đồi giữa mở rộng ra đến đúng mép sàn fy!
      const stLTop = streamTopX - 6 * unit;
      const stRTop = streamTopX + 6 * unit;
      const stLBot = cx - streamFloorHalfW * 0.56;
      const stRBot = cx + streamFloorHalfW * 0.56;
      const streamG = ctx.createLinearGradient(cx, streamTopY, cx, fy);
      streamG.addColorStop(0, "#E4F6FF");
      streamG.addColorStop(0.32, "#A6E2FF");
      streamG.addColorStop(0.70, "#7ECBF5");
      streamG.addColorStop(1, "#62B5EA");
      ctx.fillStyle = streamG;
      ctx.beginPath();
      ctx.moveTo(stLTop, streamTopY);
      ctx.bezierCurveTo(cx - 18 * unit, fy * 0.80, cx + 12 * unit, fy * 0.88, stLBot, fy + 2);
      ctx.lineTo(stRBot, fy + 2);
      ctx.bezierCurveTo(cx + 26 * unit, fy * 0.88, cx + 6 * unit, fy * 0.80, stRTop, streamTopY);
      ctx.closePath();
      ctx.fill();

      // Bờ cỏ mềm ánh vàng nắng dọc 2 mép suối & dải phản sáng bầu trời giữa lòng suối
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      const stSheen = ctx.createLinearGradient(cx, streamTopY, cx, fy);
      stSheen.addColorStop(0, "rgba(255,252,224,0.68)");
      stSheen.addColorStop(0.55, "rgba(255,244,196,0.44)");
      stSheen.addColorStop(1, "rgba(255,240,180,0.28)");
      ctx.fillStyle = stSheen;
      ctx.beginPath();
      ctx.moveTo(streamTopX - 3 * unit, streamTopY + 2);
      ctx.bezierCurveTo(cx - 8 * unit, fy * 0.80, cx + 10 * unit, fy * 0.88, cx - streamFloorHalfW * 0.24, fy);
      ctx.lineTo(cx + streamFloorHalfW * 0.24, fy);
      ctx.bezierCurveTo(cx + 16 * unit, fy * 0.88, cx + 4 * unit, fy * 0.80, streamTopX + 3 * unit, streamTopY + 2);
      ctx.closePath(); ctx.fill();
      ctx.restore();

      // Bóng phản chiếu mờ của vòm cầu trên mặt suối trung cảnh + Cây Cầu Gỗ Vòm Cong 3D
      ctx.save();
      ctx.translate(bridgeX, bridgeY);
      const bw = bridgeHalfW;
      // Bóng phản chiếu vòm cầu xuống mặt nước ngay bên dưới
      ctx.fillStyle = "rgba(52,118,142,0.34)";
      ctx.beginPath();
      ctx.ellipse(0, 12 * unit, bw * 0.78, 5.5 * unit, 0, 0, Math.PI * 2);
      ctx.fill();
      // Thân vòm cầu gỗ 3D (mặt trái râm mát -> mặt phải ấm nắng)
      const brWoodG = ctx.createLinearGradient(-bw, 0, bw, 0);
      brWoodG.addColorStop(0, "#9A6949");
      brWoodG.addColorStop(0.55, "#C78E5D");
      brWoodG.addColorStop(1, "#E8B986");
      ctx.fillStyle = brWoodG;
      ctx.beginPath();
      ctx.moveTo(-bw, 7 * unit);
      ctx.quadraticCurveTo(0, -7 * unit, bw, 7 * unit);
      ctx.lineTo(bw, 12.5 * unit);
      ctx.quadraticCurveTo(0, -0.5 * unit, -bw, 12.5 * unit);
      ctx.closePath(); ctx.fill();
      // Lan can cong mảnh + 4 trụ gỗ bắt nắng phải
      ctx.strokeStyle = "#B67D52"; ctx.lineWidth = 1.6 * unit;
      ctx.beginPath(); ctx.moveTo(-bw * 0.94, 1.5 * unit); ctx.quadraticCurveTo(0, -12.5 * unit, bw * 0.94, 1.5 * unit); ctx.stroke();
      ctx.strokeStyle = "rgba(255,244,208,0.68)"; ctx.lineWidth = 0.85 * unit;
      ctx.beginPath(); ctx.moveTo(-bw * 0.15, -5.2 * unit); ctx.quadraticCurveTo(bw * 0.45, -5.0 * unit, bw * 0.94, 1.2 * unit); ctx.stroke();
      [-0.82, -0.30, 0.30, 0.82].forEach((f) => {
        const px0 = bw * f;
        const pyBot = 7 * unit - (1 - f * f) * 7 * unit;
        ctx.fillStyle = f > 0 ? "#D8A270" : "#9E6C4C";
        ctx.fillRect(px0 - 1.3 * unit, pyBot - 6.2 * unit, 2.6 * unit, 7.5 * unit);
      });
      ctx.restore();

      // Cây tán bông & tán hoa anh đào ôm 2 bên nhà nấm & bảng nhiệm vụ
      drawGhibliTree(houseX - 38 * houseSc, houseY + 2, 0.96 * unit, "meadow");
      drawGhibliTree(boardX + 36 * boardSc, boardY + 2, 0.98 * unit, "sakura");
      if (CM.isWide) {
        drawGhibliTree(houseX - 88 * unit, fy * 0.86, 0.88 * unit, "sakura");
        drawGhibliTree(boardX + 86 * unit, fy * 0.85, 0.90 * unit, "meadow");
      }

      // ---- HERO 1 (TRÁI 1/3): NGÔI NHÀ BÁNH QUY MÁI NẤM CHIIKAWA (GHIBLI 3D PAINTERLY, 0 VIỀN ĐEN!) ----
      ctx.save();
      ctx.translate(houseX, houseY);
      ctx.scale(houseSc, houseSc);

      // Bóng tiếp đất màu xanh lục râm mát (KHÔNG dùng đen!)
      ctx.fillStyle = "rgba(42,96,68,0.34)";
      ctx.beginPath(); ctx.ellipse(-2, 11.5, 29, 6.2, 0, 0, Math.PI * 2); ctx.fill();

      // Dải khói ống khói uốn S-curve bán trong suốt tan vào bầu trời nắng sớm
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      const smkPts = sampleCubicCk([14, -44], [19, -54], [14, -64], [25, -75], 12);
      const smkG = ctx.createLinearGradient(14, -44, 25, -75);
      smkG.addColorStop(0, "rgba(255,252,240,0.68)");
      smkG.addColorStop(0.55, "rgba(255,248,236,0.34)");
      smkG.addColorStop(1, "rgba(255,248,236,0)");
      ctx.fillStyle = smkG;
      traceTaperedCk(smkPts, 3.6, 11.5);
      ctx.fill();
      ctx.restore();

      // Ống khói gạch kem tròn khối 3D (trái râm hồng nâu -> phải nắng kem)
      const chmG = ctx.createLinearGradient(10, 0, 18, 0);
      chmG.addColorStop(0, "#B88464"); chmG.addColorStop(0.55, "#E2B28A"); chmG.addColorStop(1, "#FBE0BE");
      ctx.fillStyle = chmG;
      ctx.beginPath(); ctx.roundRect(10.5, -45, 7.6, 17, 2.2); ctx.fill();
      ctx.fillStyle = "#C68B66";
      ctx.beginPath(); ctx.roundRect(9.5, -46.8, 9.6, 3.0, 1.2); ctx.fill();

      // Thân nhà bánh quy hình trụ hơi phình hữu cơ (3D shading: trái râm ấm -> phải bắt nắng kem mật ong)
      const wallG = ctx.createLinearGradient(-23, 0, 23, 0);
      wallG.addColorStop(0, "#D4BDA6");
      wallG.addColorStop(0.32, "#F2DFC2");
      wallG.addColorStop(0.75, "#FFF4DD");
      wallG.addColorStop(1, "#FFFDF2");
      ctx.fillStyle = wallG;
      ctx.beginPath();
      ctx.moveTo(-21, -18);
      ctx.bezierCurveTo(-23.5, -4, -23.0, 8, -18.5, 11.5);
      ctx.quadraticCurveTo(0, 14.2, 18.5, 11.5);
      ctx.bezierCurveTo(23.0, 8, 23.5, -4, 21, -18);
      ctx.closePath();
      ctx.fill();

      // Bóng đổ cong của vành mái nấm hắt xuống mặt tường (màu tím hồng ấm, không dùng đen!)
      ctx.fillStyle = "rgba(148,92,108,0.28)";
      ctx.beginPath();
      ctx.moveTo(-22, -16);
      ctx.quadraticCurveTo(0, -10.5, 22, -16);
      ctx.lineTo(22.5, -8.5);
      ctx.quadraticCurveTo(0, -4.5, -22.5, -8.5);
      ctx.closePath(); ctx.fill();

      // Mặt dưới vành mái nấm màu kem xếp nan (mushroom gills) tạo độ dày 3D thật sự!
      ctx.fillStyle = "#F4DFC4";
      ctx.beginPath();
      ctx.ellipse(0, -15.5, 29.5, 7.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(186,126,118,0.34)"; ctx.lineWidth = 0.7;
      for (let gi = -5; gi <= 5; gi++) {
        ctx.beginPath(); ctx.moveTo(gi * 2.2, -15.5); ctx.lineTo(gi * 5.2, -12.5); ctx.stroke();
      }

      // Mái nấm hồng dâu cong lượn hữu cơ (Curved-Eave Mushroom Dome) đổ khối 3D mượt
      const capG = ctx.createRadialGradient(11, -36, 3, -2, -26, 36);
      capG.addColorStop(0, "#FFC8D8");
      capG.addColorStop(0.36, "#F68BA8");
      capG.addColorStop(0.76, "#DD6282");
      capG.addColorStop(1, "#B84768");
      ctx.fillStyle = capG;
      ctx.beginPath();
      ctx.moveTo(-31.5, -16.2);
      ctx.bezierCurveTo(-32.5, -28.5, -20.5, -44.5, 0, -45.2);
      ctx.bezierCurveTo(20.5, -44.5, 32.5, -28.5, 31.5, -16.2);
      ctx.bezierCurveTo(18, -11.8, -18, -11.8, -31.5, -16.2);
      ctx.closePath();
      ctx.fill();

      // Chấm kem nổi khối 3D trên mái nấm (có bóng nhẹ bên dưới-trái, sáng kem trên-phải)
      [
        [-15, -25.5, 4.6, 3.8, -0.32],
        [4.5, -34.0, 5.0, 3.8, 0.14],
        [18.5, -23.5, 3.8, 3.2, 0.36],
        [-3.5, -21.5, 3.0, 2.4, -0.10],
      ].forEach(([sx0, sy0, rx0, ry0, rot0]) => {
        ctx.save(); ctx.translate(sx0, sy0); ctx.rotate(rot0);
        ctx.fillStyle = "rgba(164,56,88,0.28)";
        ctx.beginPath(); ctx.ellipse(-0.6, 0.9, rx0, ry0, 0, 0, Math.PI * 2); ctx.fill();
        const spG = ctx.createRadialGradient(rx0 * 0.3, -ry0 * 0.3, 0.3, 0, 0, rx0 * 1.1);
        spG.addColorStop(0, "#FFFFFF"); spG.addColorStop(0.65, "#FFF5E4"); spG.addColorStop(1, "#EAD4B8");
        ctx.fillStyle = spG;
        ctx.beginPath(); ctx.ellipse(0, 0, rx0, ry0, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      });

      // Light Wrap 2 lớp (`screen` blend) chạy dọc mép phải mái nấm đón ánh mặt trời bình minh!
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      ctx.strokeStyle = "rgba(255,244,202,0.34)"; ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.moveTo(2, -45.0); ctx.bezierCurveTo(20.5, -44.2, 32.2, -28.2, 31.2, -16.4); ctx.stroke();
      ctx.strokeStyle = "rgba(255,253,234,0.88)"; ctx.lineWidth = 1.05;
      ctx.beginPath(); ctx.moveTo(2, -45.0); ctx.bezierCurveTo(20.5, -44.2, 32.2, -28.2, 31.2, -16.4); ctx.stroke();
      ctx.restore();

      // Cửa gỗ vòm lõm sâu ấm áp + tay nắm đồng phát sáng
      ctx.fillStyle = "#8C583E";
      ctx.beginPath(); ctx.roundRect(-13.8, -4.5, 13.4, 16.5, [6.7, 6.7, 1.5, 1.5]); ctx.fill();
      const doorG = ctx.createLinearGradient(-12.5, -3, -2, 11);
      doorG.addColorStop(0, "#B87850"); doorG.addColorStop(0.6, "#D89A68"); doorG.addColorStop(1, "#C28458");
      ctx.fillStyle = doorG;
      ctx.beginPath(); ctx.roundRect(-12.5, -3.2, 11.2, 15.0, [5.6, 5.6, 1.0, 1.0]); ctx.fill();
      ctx.fillStyle = "#FFE892"; ctx.beginPath(); ctx.arc(-3.6, 4.8, 1.35, 0, Math.PI * 2); ctx.fill();

      // Cửa sổ tròn phát quang 3 tầng `screen` blend (tỏa ấm áp mà không bị bệt vàng)
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      const winBloom = ctx.createRadialGradient(11.0, -2.5, 1.5, 11.0, -2.5, 18.5);
      winBloom.addColorStop(0, "rgba(255,248,196,0.92)");
      winBloom.addColorStop(0.42, "rgba(255,212,108,0.38)");
      winBloom.addColorStop(1, "rgba(255,196,92,0)");
      ctx.fillStyle = winBloom; ctx.beginPath(); ctx.arc(11.0, -2.5, 18.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.fillStyle = "#A46B4C";
      ctx.beginPath(); ctx.arc(11.0, -2.5, 5.8, 0, Math.PI * 2); ctx.fill();
      const wCoreG = ctx.createRadialGradient(11.0, -3.0, 0.5, 11.0, -2.5, 4.9);
      wCoreG.addColorStop(0, "#FFFDF0"); wCoreG.addColorStop(0.65, "#FFE894"); wCoreG.addColorStop(1, "#F4BA58");
      ctx.fillStyle = wCoreG;
      ctx.beginPath(); ctx.arc(11.0, -2.5, 4.7, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#A46B4C"; ctx.lineWidth = 0.95;
      ctx.beginPath(); ctx.moveTo(11.0, -7.2); ctx.lineTo(11.0, 2.2); ctx.moveTo(6.3, -2.5); ctx.lineTo(15.7, -2.5); ctx.stroke();

      // Cành móc gỗ uốn cong treo đèn lồng giấy bên mái trái
      ctx.strokeStyle = "#8C5D44"; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(-21.5, -16); ctx.quadraticCurveTo(-26, -21, -26.8, -13); ctx.stroke();
      drawGhibliLantern(-26.8, -7.5, 0.68, "#FFE4A2", "255,214,116");
      ctx.restore();

      // ---- HERO 2 (PHẢI 1/3): BẢNG NHIỆM VỤ THẢO PHẠT GỖ 3D & CHĨA HỒNG SASUMATA ----
      ctx.save();
      ctx.translate(boardX, boardY);
      ctx.scale(boardSc, boardSc);
      // Bóng tiếp đất râm mát
      ctx.fillStyle = "rgba(42,96,68,0.30)";
      ctx.beginPath(); ctx.ellipse(-2, 11, 28, 5.2, 0, 0, Math.PI * 2); ctx.fill();

      // 2 trụ gỗ 3D
      [-15.5, 11.5].forEach((px0) => {
        const pg = ctx.createLinearGradient(px0, 0, px0 + 4.4, 0);
        pg.addColorStop(0, "#8A5B40"); pg.addColorStop(0.6, "#BA8258"); pg.addColorStop(1, "#DFAC7C");
        ctx.fillStyle = pg;
        ctx.beginPath(); ctx.roundRect(px0, -10, 4.4, 21.5, 1.2); ctx.fill();
      });
      // Thân bảng gỗ ấm có độ sâu khung
      const bdG = ctx.createLinearGradient(-24, -30, 24, -6);
      bdG.addColorStop(0, "#A46C48"); bdG.addColorStop(0.55, "#CC9260"); bdG.addColorStop(1, "#E4B27E");
      ctx.fillStyle = bdG;
      ctx.beginPath(); ctx.roundRect(-24, -32, 48, 25, 3.8); ctx.fill();
      ctx.fillStyle = "#8F5A3B";
      ctx.beginPath(); ctx.roundRect(-21, -29.5, 42, 20, 2.4); ctx.fill();

      // 3 tờ giấy nhiệm vụ hơi cong mềm bay gió (màu kem, hồng phấn, xanh trời — 0 khung đen!)
      [
        [-18.5, -27.5, 11, 14.5, "#FFFDF5", -0.05],
        [-5.2, -26.8, 11, 14.0, "#FFE8F0", 0.03],
        [8.2, -27.5, 10.5, 13.0, "#E4F4FF", -0.03],
      ].forEach(([qx, qy, qw, qh, qc, qrot]) => {
        ctx.save(); ctx.translate(qx + qw * 0.5, qy + qh * 0.5); ctx.rotate(qrot);
        ctx.fillStyle = "rgba(62,34,22,0.22)";
        ctx.beginPath(); ctx.roundRect(-qw * 0.5 + 0.8, -qh * 0.5 + 1.0, qw, qh, 1.4); ctx.fill();
        ctx.fillStyle = qc;
        ctx.beginPath(); ctx.roundRect(-qw * 0.5, -qh * 0.5, qw, qh, 1.4); ctx.fill();
        ctx.fillStyle = "#E87A96"; ctx.beginPath(); ctx.arc(0, -qh * 0.5 + 1.8, 1.1, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "rgba(128,96,84,0.34)"; ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(-qw * 0.30, -1.2); ctx.lineTo(qw * 0.30, -1.2);
        ctx.moveTo(-qw * 0.30, 1.6); ctx.lineTo(qw * 0.18, 1.6);
        ctx.stroke();
        ctx.restore();
      });

      // Mái che cong mềm (curved-eave roof) đón nắng bình minh bên phải
      const rfG = ctx.createLinearGradient(-29, -42, 29, -30);
      rfG.addColorStop(0, "#8B563A"); rfG.addColorStop(0.55, "#B2754C"); rfG.addColorStop(1, "#DC9F6E");
      ctx.fillStyle = rfG;
      ctx.beginPath();
      ctx.moveTo(-30, -30.5);
      ctx.quadraticCurveTo(-12, -35.5, 0, -42.5);
      ctx.quadraticCurveTo(12, -35.5, 30, -30.5);
      ctx.quadraticCurveTo(0, -28.5, -30, -30.5);
      ctx.closePath(); ctx.fill();
      ctx.save(); ctx.globalCompositeOperation = "screen";
      ctx.strokeStyle = "rgba(255,248,214,0.78)"; ctx.lineWidth = 1.05;
      ctx.beginPath(); ctx.moveTo(0, -42.3); ctx.quadraticCurveTo(12, -35.3, 29.8, -30.5); ctx.stroke();
      ctx.restore();

      // Cây chĩa hồng Sasumata của Chiikawa dựng nghiêng mượt có specular highlight
      ctx.strokeStyle = "#E67294"; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(-25.5, 11); ctx.lineTo(-31.2, -16); ctx.stroke();
      ctx.strokeStyle = "rgba(255,242,248,0.72)"; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(-25.0, 10); ctx.lineTo(-30.6, -15.5); ctx.stroke();
      ctx.strokeStyle = "#E67294"; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(-32.0, -19.2, 4.2, 0.25, Math.PI - 0.12); ctx.stroke();

      // Đèn lồng hồng đào treo đầu mái phải
      drawGhibliLantern(25.0, -24.5, 0.66, "#FFD0E0", "255,182,210");
      ctx.restore();

      // Lớp sương khí quyển elip 2 kẹp mềm phía trước đồi trung cảnh
      drawCkEllipMist(cx, fy * 0.87, Math.max(w * 0.56, 330), fy * 0.08, "255,248,224", 0.30);

      // =====================================================================
      // LỚP 5: TIỀN CẢNH KHUNG CÀNH HOA ĐÀO TAPERED SPLINE + BỜ CỎ & SÀN PHẢN CHIẾU LẬT TRỤC Y
      // =====================================================================
      // 2 sườn cỏ tiền cảnh râm mát uốn cong 2 bên dòng suối (chừa lối mở cho dòng suối chảy thẳng qua fy!)
      const fgHillG = ctx.createLinearGradient(0, fy * 0.86, 0, fy);
      fgHillG.addColorStop(0, "#7AC666");
      fgHillG.addColorStop(1, "#529B54");
      ctx.fillStyle = fgHillG;
      ctx.beginPath();
      ctx.moveTo(0, fy + 2);
      ctx.lineTo(0, fy * 0.89);
      ctx.bezierCurveTo(w * 0.16, fy * 0.85, cx - streamFloorHalfW * 0.96, fy * 0.90, stLBot + 2, fy + 2);
      ctx.closePath(); ctx.fill();

      ctx.beginPath();
      ctx.moveTo(w, fy + 2);
      ctx.lineTo(w, fy * 0.90);
      ctx.bezierCurveTo(w * 0.84, fy * 0.85, cx + streamFloorHalfW * 0.96, fy * 0.90, stRBot - 2, fy + 2);
      ctx.closePath(); ctx.fill();

      // Hoa dại & nấm nhỏ mềm dọc bờ cỏ tiền cảnh
      drawSoftBlossom(w * 0.08, fy - 7, 3.0, "#FFFFFF", "#F8CA48");
      drawSoftBlossom(w * 0.15, fy - 4, 2.5, "#FFE4EE", "#F8CA48");
      drawSoftBlossom(cx - streamFloorHalfW * 0.82, fy - 5, 2.6, "#FFFFFF", "#F8CA48");
      drawSoftBlossom(cx + streamFloorHalfW * 0.82, fy - 6, 2.8, "#FFE6F0", "#F8CA48");
      drawSoftBlossom(w * 0.90, fy - 6, 2.9, "#FFFFFF", "#F8CA48");

      // Cành Hoa Đào Tiền Cảnh 2 Góc Trên (Tapered Splines + Chùm hoa nhiều lớp sáng ngược — 0 vòng tròn đều!)
      const drawPainterlySakuraBough = (isRight) => {
        ctx.save();
        if (isRight) { ctx.translate(w, 0); ctx.scale(-1, 1); }
        const bSpan = Math.min(w * 0.27, 138 * unit);
        const mainPts = sampleCubicCk([-6, 16 * unit], [bSpan * 0.34, 18 * unit], [bSpan * 0.68, 30 * unit], [bSpan, 46 * unit], 14);
        const subPts = sampleCubicCk([bSpan * 0.36, 20 * unit], [bSpan * 0.44, 34 * unit], [bSpan * 0.40, 46 * unit], [bSpan * 0.52, 56 * unit], 10);

        const brG = ctx.createLinearGradient(0, 12 * unit, bSpan, 50 * unit);
        brG.addColorStop(0, "#6E4638"); brG.addColorStop(0.6, "#8D5E4A"); brG.addColorStop(1, "#A8745B");
        ctx.fillStyle = brG;
        traceTaperedCk(mainPts, 6.2 * unit, 1.4 * unit); ctx.fill();
        traceTaperedCk(subPts, 3.4 * unit, 1.0 * unit); ctx.fill();

        // Chùm hoa 3 lớp (bóng hồng trầm -> thân hồng phấn -> chỏm ngược sáng kem trắng)
        const clusters = [
          [bSpan * 0.14, 16 * unit, 13.5 * unit],
          [bSpan * 0.36, 22 * unit, 14.5 * unit],
          [bSpan * 0.62, 31 * unit, 12.2 * unit],
          [bSpan * 0.86, 42 * unit, 9.6 * unit],
          [bSpan * 0.44, 44 * unit, 10.5 * unit],
        ];
        clusters.forEach(([fx0, fy0, fr]) => {
          ctx.fillStyle = "rgba(226,136,164,0.78)";
          ctx.beginPath(); ctx.ellipse(fx0 - fr * 0.12, fy0 + fr * 0.14, fr * 0.96, fr * 0.72, -0.18, 0, Math.PI * 2); ctx.fill();
          const cg = ctx.createRadialGradient(fx0 + fr * 0.22, fy0 - fr * 0.24, fr * 0.1, fx0, fy0, fr);
          cg.addColorStop(0, "#FFF9FA");
          cg.addColorStop(0.50, "#FFD4E3");
          cg.addColorStop(1, "#F49EB9");
          ctx.fillStyle = cg;
          ctx.beginPath();
          ctx.arc(fx0 - fr * 0.32, fy0 + fr * 0.08, fr * 0.56, 0, Math.PI * 2);
          ctx.arc(fx0 + fr * 0.24, fy0 - fr * 0.10, fr * 0.62, 0, Math.PI * 2);
          ctx.arc(fx0, fy0 - fr * 0.28, fr * 0.52, 0, Math.PI * 2);
          ctx.fill();
          // Backlit light wrap trên chùm hoa đào
          ctx.save(); ctx.globalCompositeOperation = "screen";
          ctx.fillStyle = "rgba(255,252,238,0.52)";
          ctx.beginPath(); ctx.arc(fx0 + fr * 0.26, fy0 - fr * 0.24, fr * 0.34, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        });
        drawGhibliLantern(bSpan * 0.50, 50 * unit, 0.68 * unit, "#FFE4A6", "255,214,118");
        ctx.restore();
      };
      drawPainterlySakuraBough(false);
      drawPainterlySakuraBough(true);

      // ---- MẶT SÀN PHỐI CẢNH (fy -> h): THẢM CỎ TỤ PHỐI CẢNH + DÒNG SUỐI PHẢN CHIẾU LẬT TRỤC Y ----
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, fy, w, fh);
      ctx.clip();

      // Nền cỏ mặt sàn chuyển sắc sâu tự nhiên (bóng râm xanh mát 2 mép -> sáng ấm giữa)
      const flGrassG = ctx.createLinearGradient(0, fy, 0, h);
      flGrassG.addColorStop(0, "#8CD26E");
      flGrassG.addColorStop(0.48, "#6BB85C");
      flGrassG.addColorStop(1, "#4B8F4E");
      ctx.fillStyle = flGrassG;
      ctx.fillRect(0, fy, w, fh);

      // Gợn đồi cỏ & đường tụ phối cảnh nhẹ bằng các dải cỏ sáng/râm mềm
      ctx.fillStyle = "rgba(255,252,224,0.18)";
      ctx.beginPath();
      ctx.ellipse(cx - spread * 0.72, fy + fh * 0.36, spread * 0.56, fh * 0.24, -0.06, 0, Math.PI * 2);
      ctx.ellipse(cx + spread * 0.72, fy + fh * 0.42, spread * 0.56, fh * 0.22, 0.06, 0, Math.PI * 2);
      ctx.fill();

      // DÒNG SUỐI MỞ RỘNG THEO PHỐI CẢNH TRÊN SÀN (CHỨA PHẢN CHIẾU LẬT TRỤC Y!)
      const flTopHalf = streamFloorHalfW * 0.56;
      const flBotHalf = streamFloorHalfW * 1.48;
      const traceFloorStream = () => {
        ctx.beginPath();
        ctx.moveTo(cx - flTopHalf, fy - 1);
        ctx.bezierCurveTo(cx - flTopHalf * 1.35, fy + fh * 0.48, cx - flBotHalf * 0.92, fy + fh * 0.80, cx - flBotHalf, h + 2);
        ctx.lineTo(cx + flBotHalf, h + 2);
        ctx.bezierCurveTo(cx + flBotHalf * 0.92, fy + fh * 0.80, cx + flTopHalf * 1.35, fy + fh * 0.48, cx + flTopHalf, fy - 1);
        ctx.closePath();
      };

      ctx.save();
      traceFloorStream();
      const flWaterG = ctx.createLinearGradient(0, fy, 0, h);
      flWaterG.addColorStop(0, "#62B5EA");
      flWaterG.addColorStop(0.45, "#8AD6FB");
      flWaterG.addColorStop(1, "#52A2DA");
      ctx.fillStyle = flWaterG;
      ctx.fill();
      ctx.clip();

      // PHẢN CHIẾU LẬT TRỤC Y (`scale(1, -0.45)`) CỦA BẦU TRỜI BÌNH MINH, CẦU GỖ & ÁNH ĐÈN NHÀ NẤM!
      ctx.save();
      ctx.translate(cx, fy);
      ctx.scale(1, -0.45);
      // Bầu trời vàng ấm phản chiếu giữa dòng suối
      const refSky = ctx.createRadialGradient(sunX - cx, -65, 6, 0, -45, flBotHalf * 1.4);
      refSky.addColorStop(0, "rgba(255,252,218,0.72)");
      refSky.addColorStop(0.55, "rgba(255,232,172,0.34)");
      refSky.addColorStop(1, "rgba(255,232,172,0)");
      ctx.fillStyle = refSky;
      ctx.fillRect(-flBotHalf * 1.5, -180, flBotHalf * 3, 180);
      // Bóng phản chiếu vòm cầu gỗ lật ngược
      ctx.fillStyle = "rgba(156,102,68,0.28)";
      ctx.beginPath();
      ctx.moveTo(-bridgeHalfW, -18);
      ctx.quadraticCurveTo(0, -46, bridgeHalfW, -18);
      ctx.lineTo(bridgeHalfW, -6);
      ctx.quadraticCurveTo(0, -30, -bridgeHalfW, -6);
      ctx.closePath(); ctx.fill();
      // Phản chiếu hồng mái nấm (bên trái dòng) & ánh đèn lồng hồng (bên phải dòng)
      const refCap = ctx.createRadialGradient(-flTopHalf * 0.65, -42, 2, -flTopHalf * 0.65, -42, 34);
      refCap.addColorStop(0, "rgba(244,136,168,0.38)"); refCap.addColorStop(1, "rgba(244,136,168,0)");
      ctx.fillStyle = refCap; ctx.beginPath(); ctx.arc(-flTopHalf * 0.65, -42, 34, 0, Math.PI * 2); ctx.fill();
      const refWin = ctx.createRadialGradient(-flTopHalf * 0.35, -24, 1, -flTopHalf * 0.35, -24, 24);
      refWin.addColorStop(0, "rgba(255,236,142,0.52)"); refWin.addColorStop(1, "rgba(255,236,142,0)");
      ctx.fillStyle = refWin; ctx.beginPath(); ctx.arc(-flTopHalf * 0.35, -24, 24, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // Các vệt gợn sóng ngang mảnh bẻ nhẹ mặt nước phản chiếu
      for (let ri = 0; ri < 11; ri++) {
        const tR = (ri + 0.5) / 11;
        const ry = fy + 4 + tR * (fh - 8);
        const rw = (14 + (ri % 3) * 10) * (0.65 + tR * 0.85);
        const rxOff = Math.sin(ri * 2.5) * flTopHalf * (0.4 + tR * 0.5);
        ctx.strokeStyle = ri % 2 === 0 ? "rgba(255,254,238,0.58)" : "rgba(218,246,255,0.44)";
        ctx.lineWidth = ri % 3 === 0 ? 1.15 : 0.85;
        ctx.beginPath();
        ctx.moveTo(cx + rxOff - rw * 0.5, ry);
        ctx.quadraticCurveTo(cx + rxOff, ry + (ri % 2 === 0 ? 1.1 : -1.1), cx + rxOff + rw * 0.5, ry);
        ctx.stroke();
      }
      ctx.restore();

      // Mép bờ suối mềm sáng 2 bên (không vạch nét cứng)
      ctx.strokeStyle = "rgba(255,252,226,0.48)"; ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx - flTopHalf, fy); ctx.bezierCurveTo(cx - flTopHalf * 1.35, fy + fh * 0.48, cx - flBotHalf * 0.92, fy + fh * 0.80, cx - flBotHalf, h);
      ctx.moveTo(cx + flTopHalf, fy); ctx.bezierCurveTo(cx + flTopHalf * 1.35, fy + fh * 0.48, cx + flBotHalf * 0.92, fy + fh * 0.80, cx + flBotHalf, h);
      ctx.stroke();

      // Phiến đá cuội 3D (0 viền đen) tụ phối cảnh 2 bờ cỏ + Lọ Konpeito & Quả đào hồng
      [
        [cx - flTopHalf - 28 * unit, fy + fh * 0.28, 10.5, 4.0, -0.10],
        [cx - flBotHalf - 18 * unit, fy + fh * 0.64, 13.0, 4.8, 0.06],
        [cx + flTopHalf + 26 * unit, fy + fh * 0.30, 10.0, 3.8, 0.08],
        [cx + flBotHalf + 20 * unit, fy + fh * 0.66, 12.5, 4.6, -0.05],
      ].forEach(([sx, sy, rxS, ryS, rotS]) => {
        ctx.save(); ctx.translate(sx, sy); ctx.rotate(rotS);
        ctx.fillStyle = "rgba(42,92,62,0.22)";
        ctx.beginPath(); ctx.ellipse(-1, 1.8, rxS * 1.04, ryS * 0.96, 0, 0, Math.PI * 2); ctx.fill();
        const sg = ctx.createRadialGradient(rxS * 0.25, -ryS * 0.3, 0.8, 0, 0, rxS);
        sg.addColorStop(0, "#FFFFFF"); sg.addColorStop(0.65, "#F6ECDC"); sg.addColorStop(1, "#D6C5B0");
        ctx.fillStyle = sg;
        ctx.beginPath(); ctx.ellipse(0, 0, rxS, ryS, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      });

      // Cụm lá cỏ & hoa cúc nhỏ trên sàn cỏ 2 bên bờ suối
      [0.07, 0.14, 0.24, 0.76, 0.86, 0.93].forEach((fx0, idx) => {
        drawGrassTuft(w * fx0, fy + fh * (0.34 + (idx % 3) * 0.22), 0.92, "#46894A");
      });
      drawSoftBlossom(w * 0.11, fy + fh * 0.56, 2.8, "#FFFFFF", "#F8CB48");
      drawSoftBlossom(w * 0.88, fy + fh * 0.58, 2.8, "#FFE6F0", "#F8CB48");

      drawPeachFruit(Math.max(26, cx - Math.min(w * 0.37, spread * 1.15)), fy + fh * 0.54, 0.56, false);
      drawKonpeitoJar(Math.min(w - 28, cx + Math.min(w * 0.37, spread * 1.15)), fy + fh * 0.54, 0.92);

      // Luồng phản quang dịu ở giữa mặt nước nâng cụm vật phẩm 3D
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      const floorPool = ctx.createRadialGradient(cx, fy + fh * 0.45, 6, cx, fy + fh * 0.48, Math.min(w * 0.36, 175));
      floorPool.addColorStop(0, "rgba(255,252,222,0.44)");
      floorPool.addColorStop(0.55, "rgba(255,240,186,0.16)");
      floorPool.addColorStop(1, "rgba(255,240,186,0)");
      ctx.fillStyle = floorPool;
      ctx.fillRect(0, fy, w, fh);
      ctx.restore();
      ctx.restore();

      // =====================================================================
      // LỚP 6: CHÙM TIA NẮNG VOLUMETRIC FEATHER 4 CHIỀU + VÂN GIẤY MÀU NƯỚC HẬU KỲ
      // =====================================================================
      drawCkCoordinatedLight({
        sunX, sunY,
        coreRgb: "255,253,230", haloRgb: "255,220,196", beamRgb: "255,248,214",
        beamAlpha: 0.21, rays: [-0.46, -0.24, -0.04, 0.16], topGlowAlpha: 0.22,
      });

      // Hạt sao phấn nắng lấp lánh nhẹ 2 bên (tránh làm rối trung tâm)
      [
        [cx - spread * 0.66, fy * 0.44, 2.5, "255,232,164"],
        [cx + spread * 0.68, fy * 0.42, 2.7, "255,204,220"],
        [cx - spread * 0.22, fy * 0.29, 2.0, "255,248,200"],
        [cx + spread * 0.28, fy * 0.52, 2.2, "255,232,164"],
      ].forEach(([sx, sy, sr, rgb]) => drawSparkle4(sx, sy, sr, "#FFFFFF", rgb, 0.90));

      // Lớp vân giấy màu nước (128x128 Procedural Grain Tile phủ `overlay` 0.045 -> khử cảm giác nhựa vector!)
      const gTile = document.createElement("canvas");
      gTile.width = 128; gTile.height = 128;
      const gctx = gTile.getContext("2d");
      const gImg = gctx.createImageData(128, 128);
      const gd = gImg.data;
      for (let gi = 0; gi < gd.length; gi += 4) {
        const v = Math.floor(110 + ckRand() * 36);
        gd[gi] = v + 4;
        gd[gi + 1] = v + 2;
        gd[gi + 2] = v - 2;
        gd[gi + 3] = 255;
      }
      gctx.putImageData(gImg, 0, 0);
      ctx.save();
      ctx.globalCompositeOperation = "overlay";
      ctx.globalAlpha = 0.048;
      const gPat = ctx.createPattern(gTile, "repeat");
      if (gPat) {
        ctx.fillStyle = gPat;
        ctx.fillRect(0, 0, w, h);
      }
      ctx.restore();
      if (typeof releaseCanvas === "function") releaseCanvas(gTile);
    }

    // Viền chân tường tự nhiên + vignette chiều sâu mềm quanh rìa tủ kính
    ctx.fillStyle = ink;
    ctx.globalAlpha = isCkDark ? 0.36 : 0.22;
    ctx.fillRect(0, fy - 0.5, w, 1.2);
    ctx.globalAlpha = 1;

    const vigG = ctx.createRadialGradient(cx, h * 0.48, Math.min(w, h) * 0.34, cx, h * 0.50, Math.max(w, h) * 0.72);
    vigG.addColorStop(0, "rgba(0,0,0,0)");
    vigG.addColorStop(1, isCkDark ? "rgba(4,10,24,0.42)" : "rgba(74,48,38,0.14)");
    ctx.fillStyle = vigG;
    ctx.fillRect(0, 0, w, h);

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


function refreshCabinetStaticBg() {
  const img = document.getElementById("cabinetStaticBg");
  if (!img) return;
  const stage = document.getElementById("giftCabinetStage");
  const rect = stage ? stage.getBoundingClientRect() : null;
  const sw = (rect && rect.width >= 120) ? rect.width : (stage ? stage.clientWidth : 0);
  const sh = (rect && rect.height >= 120) ? rect.height : (stage ? stage.clientHeight : 0);
  const themeId = document.documentElement.getAttribute("data-theme") || state.theme || "light";
  const surfId = (typeof getUiSurfaceId === "function" ? getUiSurfaceId() : (document.documentElement.getAttribute("data-surface") || "classic"));
  const rawDpr = typeof window !== "undefined" ? (window.devicePixelRatio || 2) : 2;
  const maxDpr = sw >= 920 ? 2 : 3;
  const bgDpr = Math.min(maxDpr, Math.max(2, Number(rawDpr) || 2)).toFixed(2);
  const { w, h } = getCabinetBgDims(sw, sh);
  const sig = `${surfId}_${themeId}_${w}x${h}@${bgDpr}`;
  if (img.dataset.bgSig === sig && img.getAttribute("src")) return;
  img.dataset.bgSig = sig;
  img.onerror = null;
  img.onload = null;
  img.style.opacity = "";
  img.src = buildCabinetStaticBgUrl(themeId, sw, sh, surfId);
}

if (typeof window !== "undefined" && !window._tusachCabResizeBound) {
  window._tusachCabResizeBound = true;
  let _cabResizeTimer = null;
  window.addEventListener("resize", () => {
    clearTimeout(_cabResizeTimer);
    _cabResizeTimer = setTimeout(() => {
      const st = document.getElementById("giftCabinetStage");
      if (st && st.clientWidth >= 120) {
        if (typeof cabinetStageW !== "undefined") {
          cabinetStageW = st.clientWidth;
          cabinetStageH = st.clientHeight || 376;
          cabinetNeedsLayout = true;
        }
        refreshCabinetStaticBg();
        if (typeof syncCabinetDustSize === "function") syncCabinetDustSize(true);
        if (typeof syncCabinetCatSize === "function") syncCabinetCatSize(true);
      }
    }, 140);
  });
}
/* tusach-cabinet-scenes-v159 */
