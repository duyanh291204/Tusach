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
  // 0D. PHONG CÁCH CHIIKAWA v140 — TRANH MÀU NƯỚC GOUACHE & BÚT CHÌ MÀU ĐA BỐI CẢNH (DOGA KOBO / NAGANO)
  //     4 thế giới riêng biệt hoàn toàn về bố cục, kiến trúc & mặt sàn (không lặp khung, không góc nhọn, không clipart):
  //     - light (Chiikawa)  : Con Đường Làng Đồng Cỏ — Nhà Trúng Thưởng Sữa Chua Muri-ya nép dưới sồi cổ thụ,
  //                           đường đất chữ S, hàng rào trắng, bảng Việc Làm (労働), chĩa hồng, túi gấu & giỏ nhổ cỏ
  //     - sand  (Usagi)     : Xứ Sở Đồ Ăn Khổng Lồ Hoàng Hôn — Núi Cơm Trắng & Đồi Melonpan xa, Quán Ramen 郎 ấm đèn,
  //                           Đồi Pudding Khổng Lồ có thang gỗ leo & thìa gỗ, Tháp Hotcake mật ong + gậy Usagi
  //     - ice   (Momonga)   : Rừng Suối Sương Sớm & Hoa Anh Đào — Thác đá rêu xa, suối pha lê uốn ra tận sàn tủ,
  //                           cầu gỗ cong, đèn đá rêu, cây đào rủ tán cọ màu nước + chuông gió, đá picnic Onigiri & Dango
  //     - dark/mid (Hachiware): Đêm Sao Trăng & Hang Đá Hachiware Ấm Đèn — Dải Ngân Hà, làng xa, suối trăng,
  //                           nội thất hang đá ấm cúng & bãi cắm trại đèn lồng, đàn guitar, nấm rừng phát sáng dịu
  // =========================================================================
  if (surf === "chiikawa") {
    const cx = w * 0.5;
    const isCkDark = isDark || isMid;
    const isCkSand = key === "sand";
    const isCkIce = key === "ice";
    const sc = Math.min(w / 375, fy / 285, 1.32);

    // Bộ sinh số giả ngẫu nhiên cố định theo từng cảnh -> vân cọ & lá cây tự nhiên, ổn định
    let rngSeed = (isCkDark ? 0x48414348 : isCkSand ? 0x55534147 : isCkIce ? 0x4d4f4d4f : 0x43484949) ^ (w * 41 + h * 23);
    const rand = () => {
      rngSeed = (rngSeed + 0x6D2B79F5) >>> 0;
      let t = Math.imul(rngSeed ^ (rngSeed >>> 15), 1 | rngSeed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const jit = (amt = 1.0) => (rand() - 0.5) * 2 * amt;

    // Màu nét bút chì ấm mảnh kiểu Nagano (chỉ dùng cho đạo cụ/công trình cận cảnh; hậu cảnh 100% lineless gouache!)
    const pencil = isCkDark ? "rgba(22, 36, 62, 0.78)" : isCkSand ? "rgba(96, 60, 38, 0.64)" : "rgba(86, 64, 52, 0.60)";
    const pencilSoft = isCkDark ? "rgba(34, 54, 86, 0.44)" : "rgba(104, 78, 62, 0.32)";

    // --- Helper 1: Đường đồi sóng mượt liên tục C-infinity (0 góc nhọn chữ V!) ---
    const makeSmoothHill = (baseFrac, a1, f1, p1, a2, f2, p2) => (x) => {
      const u = x / Math.max(1, w);
      return fy * (baseFrac + a1 * Math.sin(u * Math.PI * f1 + p1) + a2 * Math.cos(u * Math.PI * f2 + p2));
    };

    const fillSmoothHill = (hillFn, fillStyle, crestLight = null, crestW = 2.4, bottomY = fy + 2) => {
      const steps = Math.max(36, Math.round(w / 10));
      ctx.beginPath();
      ctx.moveTo(-2, bottomY);
      for (let i = 0; i <= steps; i++) {
        const px = (i / steps) * (w + 4) - 2;
        ctx.lineTo(px, hillFn(px));
      }
      ctx.lineTo(w + 2, bottomY);
      ctx.closePath();
      ctx.fillStyle = fillStyle;
      ctx.fill();

      if (crestLight) {
        ctx.save();
        ctx.strokeStyle = crestLight;
        ctx.lineWidth = crestW;
        ctx.lineCap = "round";
        ctx.beginPath();
        for (let i = 0; i <= steps; i++) {
          const px = (i / steps) * (w + 4) - 2;
          const py = hillFn(px) + crestW * 0.4;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.restore();
      }
    };

    // --- Helper 2: Nét chì vẽ tay hai lượt mềm (Nagano colored-pencil feel) ---
    const strokeSoftCurve = (x1, y1, x2, y2, col, lw = 1.2, bend = 0.45) => {
      const mx = (x1 + x2) * 0.5 + jit(bend);
      const my = (y1 + y2) * 0.5 + jit(bend);
      ctx.save();
      ctx.strokeStyle = col;
      ctx.lineWidth = lw;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo(mx, my, x2, y2);
      ctx.stroke();
      ctx.restore();
    };

    const strokeNagano = (lw = 1.15, col = pencil) => {
      ctx.strokeStyle = col;
      ctx.lineWidth = lw;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.stroke();
    };

    // --- Helper 3: Loang màu nước & dải sương khí quyển giữa các lớp chiều sâu ---
    const dabWatercolor = (x, y, rx0, ry0, rgbaStr, count = 4, rot = 0) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.fillStyle = rgbaStr;
      for (let i = 0; i < count; i++) {
        const ox = jit(rx0 * 0.24);
        const oy = jit(ry0 * 0.24);
        const rxi = rx0 * (0.72 + rand() * 0.44);
        const ryi = ry0 * (0.72 + rand() * 0.44);
        ctx.beginPath();
        ctx.ellipse(ox, oy, rxi, ryi, jit(0.28), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    };

    const paintValleyMistBand = (yCenter, halfH, rgbaMid, alpha = 0.42) => {
      ctx.save();
      const g = ctx.createLinearGradient(0, yCenter - halfH, 0, yCenter + halfH);
      g.addColorStop(0, "rgba(255,255,255,0)");
      g.addColorStop(0.45, rgbaMid.replace("ALPHA", String(alpha)));
      g.addColorStop(0.75, rgbaMid.replace("ALPHA", (alpha * 0.55).toFixed(2)));
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, yCenter - halfH, w, halfH * 2);
      ctx.restore();
    };

    const drawSoftSunbeams = (originX, originY, beams, rgbStr) => {
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      beams.forEach(([targetX, halfW, alpha]) => {
        const g = ctx.createLinearGradient(originX, originY, targetX, fy);
        g.addColorStop(0, `rgba(${rgbStr}, 0)`);
        g.addColorStop(0.24, `rgba(${rgbStr}, ${alpha})`);
        g.addColorStop(0.72, `rgba(${rgbStr}, ${(alpha * 0.42).toFixed(3)})`);
        g.addColorStop(1, `rgba(${rgbStr}, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(originX - halfW * 0.16, originY);
        ctx.lineTo(originX + halfW * 0.16, originY);
        ctx.lineTo(targetX + halfW, fy);
        ctx.lineTo(targetX - halfW, fy);
        ctx.closePath();
        ctx.fill();
      });
      ctx.restore();
    };

    // --- Helper 4: Mây Gouache Anime hữu cơ (24+ nhát cọ mềm, bóng đáy phẳng, đỉnh bắt nắng — KHÔNG bong bóng!) ---
    const paintGouacheCloud = (clx, cly, scC, litCol, midCol, shadeCol, flip = 1) => {
      ctx.save();
      ctx.translate(clx, cly);
      ctx.scale(scC * flip, scC);

      // Xương sống bất đối xứng của cụm mây
      const cores = [
        [-38, 9, 15, 7.2], [-22, 2, 18, 11.2], [-5, -10, 21, 15.0],
        [13, -3, 17, 11.8], [28, 6, 15, 8.2], [41, 10, 10, 5.2], [-49, 11, 10, 5.0],
      ];

      // Lớp 1: Màn mờ chân mây hòa không khí
      ctx.fillStyle = shadeCol;
      cores.forEach(([px, py, rx0, ry0]) => {
        for (let k = 0; k < 2; k++) {
          ctx.beginPath();
          ctx.ellipse(px + jit(3.2), py + 3.6 + jit(1.4), rx0 * (0.88 + rand() * 0.24), ry0 * (0.72 + rand() * 0.20), jit(0.14), 0, Math.PI * 2);
          ctx.fill();
        }
      });

      // Lớp 2: Thân mây chấm cọ gouache chồng mềm
      ctx.fillStyle = midCol;
      cores.forEach(([px, py, rx0, ry0]) => {
        for (let k = 0; k < 3; k++) {
          ctx.beginPath();
          ctx.ellipse(px + jit(3.6), py + jit(2.4), rx0 * (0.70 + rand() * 0.34), ry0 * (0.72 + rand() * 0.30), jit(0.18), 0, Math.PI * 2);
          ctx.fill();
        }
      });

      // Lớp 3: Đỉnh mây bắt nắng sắc sáng tinh khôi (chỉ dọc gờ trên trái!)
      ctx.fillStyle = litCol;
      [[-24, -4, 12, 7.2], [-7, -16, 15, 9.6], [10, -8, 11, 6.8], [-37, 5, 9, 4.8], [-15, -11, 10, 6.5]].forEach(([px, py, rx0, ry0]) => {
        for (let k = 0; k < 2; k++) {
          ctx.beginPath();
          ctx.ellipse(px + jit(2.2), py + jit(1.6), rx0 * (0.76 + rand() * 0.26), ry0 * (0.74 + rand() * 0.24), jit(0.14), 0, Math.PI * 2);
          ctx.fill();
        }
      });
      ctx.restore();
    };

    // --- Helper 5: Cây vẽ cọ Gouache nhiều lớp lá (35+ nhát cọ tán lá mềm, thân uốn cong tự nhiên, CẮM CHẶT +7px vào đất!) ---
    const paintStorybookTree = (tx, groundYPos, scT, palTree, lean = 0.04, variant = "oak") => {
      const { deepShadow, midLeaf, sunlitLeaf, rimLeaf, trunkDark, trunkLit } = palTree;
      ctx.save();
      ctx.translate(tx, groundYPos);
      ctx.scale(scT, scT);

      // Bóng đổ mềm nghiêng nhẹ trên sườn cỏ
      ctx.fillStyle = isCkDark ? "rgba(5, 11, 24, 0.40)" : "rgba(44, 68, 32, 0.22)";
      ctx.beginPath();
      ctx.ellipse(5.0, 3.2, variant === "birch" ? 15 : 21, 4.8, 0.04, 0, Math.PI * 2);
      ctx.fill();

      // Thân cây uốn cong mượt bằng Bezier (0 đoạn gấp khúc nhọn!) + rễ cắm sâu +6.5px xuống đồi
      ctx.save();
      ctx.rotate(lean);
      const twBase = variant === "birch" ? 3.8 : 5.8;
      const twTop = variant === "birch" ? 2.4 : 3.4;
      const trH = variant === "birch" ? -28 : -22;
      ctx.fillStyle = trunkDark;
      ctx.beginPath();
      ctx.moveTo(-twBase, 6.5);
      ctx.quadraticCurveTo(-twBase * 0.52, trH * 0.45, -twTop, trH);
      ctx.lineTo(twTop, trH);
      ctx.quadraticCurveTo(twBase * 0.55, trH * 0.45, twBase, 6.5);
      ctx.quadraticCurveTo(0, 8.2, -twBase, 6.5);
      ctx.closePath();
      ctx.fill();

      // 2 cành cong mượt vươn vào tán lá
      ctx.strokeStyle = trunkDark;
      ctx.lineCap = "round";
      ctx.lineWidth = variant === "birch" ? 2.2 : 3.2;
      ctx.beginPath();
      ctx.moveTo(-1.2, trH + 2); ctx.quadraticCurveTo(-6.5, trH - 6, -11.5, trH - 11);
      ctx.moveTo(1.2, trH + 3); ctx.quadraticCurveTo(6.0, trH - 5, 10.5, trH - 10);
      ctx.stroke();

      // Mảng sáng mặt vỏ thân cây bên trái
      ctx.fillStyle = trunkLit;
      ctx.beginPath();
      ctx.moveTo(-twBase * 0.78, 5.5);
      ctx.quadraticCurveTo(-twBase * 0.36, trH * 0.45, -twTop * 0.80, trH);
      ctx.lineTo(-twTop * 0.10, trH);
      ctx.quadraticCurveTo(-twBase * 0.14, trH * 0.45, -twBase * 0.22, 6.2);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Vùng tán lá hữu cơ theo từng loài cây
      const anchors = variant === "birch"
        ? [[-11, -31, 10, 9], [10, -30, 10, 9], [0, -40, 12, 11], [-7, -45, 9, 8], [7, -43, 9, 8], [0, -28, 11, 8]]
        : [
            [-17, -25, 12, 9.5], [16, -24, 12, 9.5], [0, -22, 15, 10],
            [-20, -34, 11.5, 9.5], [18, -33, 11.5, 9.5], [-7, -36, 14, 11],
            [8, -36, 13.5, 10.5], [0, -45, 13.5, 10.5], [-12, -43, 10.5, 8.5], [11, -42, 10, 8.5],
          ];

      // Lớp 1: Tán bóng râm sâu dưới bụng tán lá (chấm cọ mềm nhiều mảnh nhỏ)
      ctx.fillStyle = deepShadow;
      anchors.forEach(([bx, by, rx0, ry0]) => {
        for (let k = 0; k < 2; k++) {
          ctx.beginPath();
          ctx.ellipse(bx + 2.2 + jit(3.2), by + 3.0 + jit(2.2), rx0 * (0.72 + rand() * 0.34), ry0 * (0.72 + rand() * 0.30), jit(0.35), 0, Math.PI * 2);
          ctx.fill();
        }
      });

      // Lớp 2: Thân tán lá chính (cọ gouache chồng tán hữu cơ)
      ctx.fillStyle = midLeaf;
      anchors.forEach(([bx, by, rx0, ry0]) => {
        for (let k = 0; k < 3; k++) {
          ctx.beginPath();
          ctx.ellipse(bx + jit(4.0), by + jit(3.0), rx0 * (0.58 + rand() * 0.38), ry0 * (0.58 + rand() * 0.36), jit(0.42), 0, Math.PI * 2);
          ctx.fill();
        }
      });

      // Lớp 3: Mảng lá đón ánh sáng chếch trên-trái
      ctx.fillStyle = sunlitLeaf;
      anchors.slice(3).forEach(([bx, by, rx0, ry0]) => {
        for (let k = 0; k < 2; k++) {
          ctx.beginPath();
          ctx.ellipse(bx - 2.4 + jit(3.2), by - 2.2 + jit(2.4), rx0 * (0.52 + rand() * 0.32), ry0 * (0.50 + rand() * 0.30), jit(0.35), 0, Math.PI * 2);
          ctx.fill();
        }
      });

      // Lớp 4: Chấm tỉa lá non sáng ngọn tán (tạo hạt cọ gouache cực tự nhiên!)
      ctx.fillStyle = rimLeaf;
      for (let i = 0; i < 12; i++) {
        const a = anchors[3 + (i % (anchors.length - 3))];
        const lx0 = a[0] - 2.5 + jit(a[2] * 0.72);
        const ly0 = a[1] - 3.0 + jit(a[3] * 0.62);
        ctx.beginPath();
        ctx.ellipse(lx0, ly0, 2.8 + rand() * 2.8, 2.0 + rand() * 1.9, jit(0.6), 0, Math.PI * 2);
        ctx.fill();
      }

      // Cỏ ôm chân gốc cây
      ctx.fillStyle = deepShadow;
      ctx.beginPath();
      ctx.ellipse(-4.8, 5.0, 5.5, 2.8, 0, 0, Math.PI * 2);
      ctx.ellipse(5.4, 5.2, 5.2, 2.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    // Bụi cây vẽ cọ mềm ôm sườn đồi (lineless gouache)
    const paintPainterlyBush = (bx, groundYPos, scB, deepCol, midCol, hiCol, dotCol = null) => {
      ctx.save();
      ctx.translate(bx, groundYPos + 3);
      ctx.scale(scB, scB);
      const cores = [[-12, -2, 9.5, 7.0], [-2, -7, 11.8, 8.8], [10, -2.5, 9.5, 7.0], [3, -1, 10.5, 6.6]];
      ctx.fillStyle = deepCol;
      cores.forEach(([px, py, rx0, ry0]) => {
        ctx.beginPath(); ctx.ellipse(px + 1.5, py + 2.0, rx0, ry0, jit(0.18), 0, Math.PI * 2); ctx.fill();
      });
      ctx.fillStyle = midCol;
      cores.forEach(([px, py, rx0, ry0]) => {
        for (let k = 0; k < 2; k++) {
          ctx.beginPath(); ctx.ellipse(px + jit(2.4), py + jit(1.8), rx0 * (0.72 + rand() * 0.28), ry0 * (0.72 + rand() * 0.26), jit(0.25), 0, Math.PI * 2); ctx.fill();
        }
      });
      ctx.fillStyle = hiCol;
      [[-5, -10, 6.2, 4.0], [5, -7.5, 5.2, 3.5], [-11, -5.5, 4.8, 3.2]].forEach(([px, py, rx0, ry0]) => {
        ctx.beginPath(); ctx.ellipse(px + jit(1.4), py + jit(1.0), rx0, ry0, jit(0.2), 0, Math.PI * 2); ctx.fill();
      });
      if (dotCol) {
        ctx.fillStyle = dotCol;
        [[-9, -5], [-3, -11], [4, -8], [11, -4], [0, -4], [-6, -2]].forEach(([dx, dy]) => {
          ctx.beginPath(); ctx.arc(dx + jit(0.8), dy + jit(0.8), 1.55, 0, Math.PI * 2); ctx.fill();
        });
      }
      ctx.restore();
    };

    // Cụm cỏ mềm tự nhiên ven bờ & tiền cảnh (thay thế hoàn toàn mấy nét móng vuốt cứng ở góc!)
    const drawSoftGrassTuft = (gx, gy, scG, colDark, colLit = null) => {
      ctx.save();
      ctx.translate(gx, gy);
      ctx.scale(scG, scG);
      ctx.lineCap = "round";
      const blades = [
        [-4.5, 0.5, -6.8, -5.8, -5.2, -3.2],
        [-1.8, 0.5, -2.8, -8.2, -2.0, -4.4],
        [0.8, 0.5, 1.4, -7.4, 1.2, -3.8],
        [3.6, 0.5, 6.2, -5.4, 4.8, -2.8],
      ];
      ctx.strokeStyle = colDark;
      ctx.lineWidth = 1.45;
      blades.forEach(([x0, y0, x1, y1, cx0, cy0]) => {
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.quadraticCurveTo(cx0 + jit(0.5), cy0, x1 + jit(0.7), y1 + jit(0.6));
        ctx.stroke();
      });
      if (colLit) {
        ctx.strokeStyle = colLit;
        ctx.lineWidth = 1.05;
        ctx.beginPath();
        ctx.moveTo(-0.5, 0.4); ctx.quadraticCurveTo(-0.2, -4.2, -1.0, -7.2);
        ctx.moveTo(2.4, 0.4); ctx.quadraticCurveTo(3.4, -3.5, 4.6, -5.6);
        ctx.stroke();
      }
      ctx.restore();
    };

    const drawWildflower = (fx, fy0, scF, petalCol, centerCol) => {
      ctx.save();
      ctx.translate(fx, fy0);
      ctx.scale(scF, scF);
      ctx.fillStyle = petalCol;
      for (let i = 0; i < 5; i++) {
        const ang = (i * Math.PI * 2) / 5;
        ctx.beginPath();
        ctx.ellipse(Math.cos(ang) * 2.3, Math.sin(ang) * 1.9, 1.8, 1.4, ang, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = centerCol;
      ctx.beginPath(); ctx.arc(0, 0, 1.3, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    };

    const drawSmoothStone = (px, py, rx0, ry0, fillCol, shadeCol, lineCol) => {
      ctx.save();
      ctx.translate(px, py);
      ctx.fillStyle = isCkDark ? "rgba(6, 12, 24, 0.34)" : "rgba(54, 70, 44, 0.17)";
      ctx.beginPath(); ctx.ellipse(1.2, 2.0, rx0 * 1.04, ry0 * 0.88, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = fillCol;
      ctx.beginPath(); ctx.ellipse(0, 0, rx0, ry0, -0.04, 0, Math.PI * 2); ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.fillStyle = shadeCol;
      ctx.beginPath(); ctx.ellipse(rx0 * 0.16, ry0 * 0.48, rx0 * 1.06, ry0 * 0.72, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      if (lineCol) {
        ctx.strokeStyle = lineCol; ctx.lineWidth = 0.85;
        ctx.beginPath(); ctx.ellipse(0, 0, rx0, ry0, -0.04, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();
    };

    const drawSoftMushroom = (mx0, my0, scM, capCol, spotCol = "rgba(255,252,244,0.88)", glowRgb = null) => {
      ctx.save();
      ctx.translate(mx0, my0);
      ctx.scale(scM, scM);
      if (glowRgb) {
        const g = ctx.createRadialGradient(0, -6, 1, 0, -6, 18);
        g.addColorStop(0, `rgba(${glowRgb}, 0.44)`);
        g.addColorStop(0.55, `rgba(${glowRgb}, 0.14)`);
        g.addColorStop(1, `rgba(${glowRgb}, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(0, -6, 18, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = "#FFF7EC";
      ctx.beginPath(); ctx.roundRect(-2.4, -6.2, 4.8, 7.4, 2.2); ctx.fill(); strokeNagano(0.95);
      ctx.fillStyle = capCol;
      ctx.beginPath();
      ctx.ellipse(0, -5.8, 6.8, 5.0, 0, Math.PI, 0);
      ctx.quadraticCurveTo(6.8, -3.5, 0, -3.8);
      ctx.quadraticCurveTo(-6.8, -3.5, -6.8, -5.8);
      ctx.closePath();
      ctx.fill(); strokeNagano(0.95);
      ctx.fillStyle = spotCol;
      ctx.beginPath();
      ctx.arc(-2.6, -7.8, 1.25, 0, Math.PI * 2);
      ctx.arc(2.2, -7.4, 1.05, 0, Math.PI * 2);
      ctx.arc(0.1, -9.2, 0.85, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const drawSasumata = (sx, sy, scS, tiltAng, shaftCol, tipCol) => {
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(tiltAng);
      ctx.scale(scS, scS);
      strokeSoftCurve(0, 14, 0, -15, pencil, 3.6, 0.22);
      strokeSoftCurve(0, 14, 0, -15, shaftCol, 2.1, 0.18);
      ctx.lineCap = "round"; ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(-4.8, -23.0);
      ctx.quadraticCurveTo(-5.4, -15.5, 0, -15.2);
      ctx.quadraticCurveTo(5.4, -15.5, 4.8, -23.0);
      ctx.strokeStyle = pencil; ctx.lineWidth = 3.6; ctx.stroke();
      ctx.strokeStyle = tipCol; ctx.lineWidth = 2.0; ctx.stroke();
      ctx.restore();
    };

    // --- Helper 6: Vân giấy màu nước lạnh (Cold-Press Watercolor Paper Grain) phủ thật toàn bức tranh ---
    const paintAuthenticPaperFinish = (isNight) => {
      ctx.save();
      const tile = document.createElement("canvas");
      tile.width = 96;
      tile.height = 96;
      const tctx = tile.getContext("2d");
      let pSeed = 0x50415045;
      const prand = () => {
        pSeed = (pSeed + 0x6D2B79F5) >>> 0;
        let t = Math.imul(pSeed ^ (pSeed >>> 15), 1 | pSeed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
      // Sợi giấy vẽ màu nước mảnh + hạt nhám nhỏ li ti
      for (let i = 0; i < 420; i++) {
        const px = prand() * 96;
        const py = prand() * 96;
        const r = 0.55 + prand() * 1.35;
        tctx.fillStyle = i % 2 === 0
          ? (isNight ? "rgba(255, 250, 238, 0.032)" : "rgba(255, 252, 242, 0.12)")
          : (isNight ? "rgba(4, 10, 22, 0.055)" : "rgba(118, 96, 74, 0.048)");
        tctx.beginPath();
        tctx.arc(px, py, r, 0, Math.PI * 2);
        tctx.fill();
      }
      // Vân sợi chéo mờ của giấy vẽ thủ công
      tctx.strokeStyle = isNight ? "rgba(255, 250, 238, 0.018)" : "rgba(128, 106, 82, 0.030)";
      tctx.lineWidth = 0.7;
      for (let i = 0; i < 28; i++) {
        const sx = prand() * 96;
        const sy = prand() * 96;
        const len = 4 + prand() * 9;
        const ang = prand() * Math.PI;
        tctx.beginPath();
        tctx.moveTo(sx, sy);
        tctx.lineTo(sx + Math.cos(ang) * len, sy + Math.sin(ang) * len);
        tctx.stroke();
      }
      const pat = ctx.createPattern(tile, "repeat");
      if (pat) {
        ctx.fillStyle = pat;
        ctx.fillRect(0, 0, w, h);
      }
      releaseCanvas(tile);

      // Vignette dịu 4 góc giúp chủ thể 3D trong tủ kính nổi bật mà không tối bết tranh
      const vigG = ctx.createRadialGradient(cx, h * 0.48, Math.min(w, h) * 0.36, cx, h * 0.50, Math.max(w, h) * 0.75);
      vigG.addColorStop(0, "rgba(0,0,0,0)");
      vigG.addColorStop(1, isNight ? "rgba(5, 10, 22, 0.36)" : "rgba(74, 58, 42, 0.14)");
      ctx.fillStyle = vigG;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    };

    if (isCkDark) {
      // =====================================================================
      // 4. HACHIWARE (dark/midnight) — ĐÊM SAO TRĂNG, HANG ĐÁ ẤM ĐÈN & BÃI CẮM TRẠI GUITAR
      // =====================================================================
      const skyG = ctx.createLinearGradient(0, 0, 0, fy);
      skyG.addColorStop(0, "#0A1429");
      skyG.addColorStop(0.34, "#15294C");
      skyG.addColorStop(0.70, "#244374");
      skyG.addColorStop(1, "#3A6094");
      ctx.fillStyle = skyG;
      ctx.fillRect(0, 0, w, fy);

      ctx.save();
      ctx.translate(cx, fy * 0.28);
      ctx.rotate(-0.22);
      const mwG = ctx.createRadialGradient(0, 0, 8, 0, 0, w * 0.52);
      mwG.addColorStop(0, "rgba(176, 214, 255, 0.16)");
      mwG.addColorStop(0.45, "rgba(146, 178, 242, 0.08)");
      mwG.addColorStop(1, "rgba(116, 162, 232, 0)");
      ctx.fillStyle = mwG;
      ctx.scale(1.6, 0.34);
      ctx.beginPath(); ctx.arc(0, 0, w * 0.36, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      for (let i = 0; i < 96; i++) {
        const sx = rand() * w;
        const sy = 8 + rand() * (fy * 0.58);
        const sr = i % 14 === 0 ? 1.65 : i % 5 === 0 ? 1.15 : 0.68;
        ctx.fillStyle = i % 4 === 0 ? "rgba(255, 244, 198, 0.90)" : "rgba(226, 242, 255, 0.76)";
        ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
      }
      [[w * 0.14, fy * 0.14, w * 0.25, fy * 0.22], [w * 0.56, fy * 0.11, w * 0.66, fy * 0.19]].forEach(([x1, y1, x2, y2]) => {
        const shG = ctx.createLinearGradient(x1, y1, x2, y2);
        shG.addColorStop(0, "rgba(255, 248, 214, 0)");
        shG.addColorStop(1, "rgba(255, 248, 214, 0.84)");
        ctx.strokeStyle = shG; ctx.lineWidth = 1.25;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      });

      const mx = cx + Math.min(w * 0.24, 180);
      const my = fy * 0.19;
      const mHalo = ctx.createRadialGradient(mx, my, 4, mx, my, 54);
      mHalo.addColorStop(0, "rgba(255, 246, 204, 0.44)");
      mHalo.addColorStop(0.48, "rgba(168, 212, 252, 0.16)");
      mHalo.addColorStop(1, "rgba(168, 212, 252, 0)");
      ctx.fillStyle = mHalo;
      ctx.beginPath(); ctx.arc(mx, my, 54, 0, Math.PI * 2); ctx.fill();

      ctx.save();
      ctx.translate(mx, my);
      ctx.rotate(-0.34);
      ctx.fillStyle = "#FFF5CA";
      ctx.beginPath();
      ctx.arc(0, 0, 14.2, 0.56, Math.PI * 2 - 0.56, false);
      ctx.quadraticCurveTo(-2.2, 0, Math.cos(0.56) * 14.2, Math.sin(0.56) * 14.2);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      paintGouacheCloud(w * 0.22, fy * 0.26, 0.86 * sc, "rgba(164, 202, 240, 0.20)", "rgba(74, 110, 158, 0.26)", "rgba(28, 48, 84, 0.24)", 1);
      paintGouacheCloud(w * 0.78, fy * 0.30, 0.80 * sc, "rgba(164, 202, 240, 0.16)", "rgba(74, 110, 158, 0.22)", "rgba(28, 48, 84, 0.22)", -1);

      const farMtnH = makeSmoothHill(0.58, 0.065, 2.2, 0.4, 0.032, 4.1, 1.2);
      fillSmoothHill(farMtnH, "rgba(38, 66, 108, 0.74)");
      paintValleyMistBand(fy * 0.67, 22, "rgba(120, 166, 216, ALPHA)", 0.18);

      const farHillH = makeSmoothHill(0.70, 0.048, 1.9, -0.5, 0.022, 3.6, 0.8);
      fillSmoothHill(farHillH, "#20395D", "rgba(156, 204, 246, 0.24)", 1.3);
      const nightTreePal = {
        deepShadow: "#0E1D34", midLeaf: "#172D4E", sunlitLeaf: "#244370", rimLeaf: "#3A6298", trunkDark: "#101D32", trunkLit: "#1E3252"
      };
      [0.10, 0.31, 0.52, 0.70, 0.89].forEach((xf, idx) => {
        const tx = w * xf;
        paintStorybookTree(tx, farHillH(tx) + 4, (0.54 + (idx % 2) * 0.12) * sc, nightTreePal, idx % 2 === 0 ? 0.04 : -0.04);
      });
      [[w * 0.57, farHillH(w * 0.57) - 3], [w * 0.60, farHillH(w * 0.60) - 2], [w * 0.625, farHillH(w * 0.625) - 3]].forEach(([lx0, ly0]) => {
        const lg = ctx.createRadialGradient(lx0, ly0, 0.3, lx0, ly0, 6.5);
        lg.addColorStop(0, "rgba(255, 234, 158, 0.94)");
        lg.addColorStop(1, "rgba(255, 214, 112, 0)");
        ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(lx0, ly0, 6.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#FFF4C4"; ctx.beginPath(); ctx.arc(lx0, ly0, 1.25, 0, Math.PI * 2); ctx.fill();
      });

      const midHillH = makeSmoothHill(0.80, 0.040, 1.8, 0.8, 0.018, 3.2, -0.4);
      fillSmoothHill(midHillH, "#192F4E", "rgba(164, 214, 255, 0.26)", 1.4);

      const brTopY = midHillH(w * 0.64) + 2;
      const strG = ctx.createLinearGradient(w * 0.56, brTopY, w * 0.72, fy);
      strG.addColorStop(0, "rgba(128, 182, 232, 0.46)");
      strG.addColorStop(1, "rgba(88, 148, 210, 0.70)");
      ctx.fillStyle = strG;
      ctx.beginPath();
      ctx.moveTo(w * 0.62, brTopY);
      ctx.quadraticCurveTo(w * 0.69, (brTopY + fy) * 0.52, w * 0.77, fy + 2);
      ctx.lineTo(w * 0.54, fy + 2);
      ctx.quadraticCurveTo(w * 0.59, (brTopY + fy) * 0.52, w * 0.62, brTopY);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(224, 242, 255, 0.48)"; ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(w * 0.60, brTopY + (fy - brTopY) * 0.42); ctx.quadraticCurveTo(w * 0.65, brTopY + (fy - brTopY) * 0.40, w * 0.69, brTopY + (fy - brTopY) * 0.43);
      ctx.moveTo(w * 0.58, brTopY + (fy - brTopY) * 0.72); ctx.quadraticCurveTo(w * 0.65, brTopY + (fy - brTopY) * 0.70, w * 0.72, brTopY + (fy - brTopY) * 0.73);
      ctx.stroke();

      paintStorybookTree(w * 0.43, midHillH(w * 0.43) + 5, 0.72 * sc, nightTreePal, -0.05);
      paintStorybookTree(w * 0.93, midHillH(w * 0.93) + 5, 0.84 * sc, nightTreePal, 0.04);
      paintPainterlyBush(w * 0.35, midHillH(w * 0.35) + 5, 0.92 * sc, "#102038", "#183050", "#264872", "rgba(184, 232, 255, 0.65)");
      paintPainterlyBush(w * 0.76, midHillH(w * 0.76) + 5, 0.95 * sc, "#102038", "#183050", "#264872", "rgba(255, 240, 178, 0.68)");

      const fgHillH = makeSmoothHill(0.955, 0.022, 1.7, -0.3, 0.010, 3.0, 0.6);
      const flDark = ctx.createLinearGradient(0, fy - 24, 0, h);
      flDark.addColorStop(0, "#152742");
      flDark.addColorStop(0.50, "#101E34");
      flDark.addColorStop(1, "#091324");
      fillSmoothHill(fgHillH, flDark, null, 0, h + 2);
      dabWatercolor(w * 0.22, fy + fh * 0.46, w * 0.24, fh * 0.30, "rgba(255, 220, 140, 0.09)", 3, -0.04);
      dabWatercolor(w * 0.78, fy + fh * 0.48, w * 0.24, fh * 0.28, "rgba(130, 182, 232, 0.09)", 3, 0.04);

      // Lối đất mềm dẫn từ hang đá Hachiware ra phía trước
      ctx.save();
      ctx.beginPath(); ctx.rect(0, fy - 18, w, fh + 20); ctx.clip();
      ctx.fillStyle = "rgba(48, 70, 102, 0.44)";
      const pTopH = fgHillH(w * 0.28) - 2;
      ctx.beginPath();
      ctx.moveTo(w * 0.24, pTopH);
      ctx.quadraticCurveTo(w * 0.36, fy + fh * 0.40, w * 0.30, h + 4);
      ctx.lineTo(w * 0.56, h + 4);
      ctx.quadraticCurveTo(w * 0.48, fy + fh * 0.40, w * 0.34, pTopH);
      ctx.closePath();
      ctx.fill();
      [[w * 0.32, fy + fh * 0.38, 7.2, 3.0], [w * 0.42, fy + fh * 0.62, 8.2, 3.3], [w * 0.54, fy + fh * 0.46, 6.8, 2.8], [w * 0.74, fy + fh * 0.56, 6.4, 2.7]].forEach(([px, py, rx0, ry0]) => {
        drawSmoothStone(px, py, rx0, ry0, "#253B5C", "#182942", "rgba(128,166,208,0.34)");
      });
      [0.06, 0.14, 0.26, 0.62, 0.78, 0.90].forEach((xf, idx) => {
        drawSoftGrassTuft(w * xf, fy + fh * (0.34 + (idx % 3) * 0.22), 0.95 + (idx % 2) * 0.16, "#223E62", "#355C8A");
      });
      [[0.12, 0.62], [0.68, 0.44], [0.85, 0.64]].forEach(([xf, yf], idx) => {
        drawWildflower(w * xf, fy + fh * yf, 0.85, idx % 2 === 0 ? "#DCEEFF" : "#FFF4C8", "#7CC8F8");
      });
      ctx.restore();

      // Hang đá Hachiware bên trái
      const hx = Math.max(82, Math.min(w * 0.21, 195));
      const hy = fgHillH(hx) - 2;
      ctx.save();
      ctx.translate(hx, hy);
      ctx.scale(1.06 * sc, 1.06 * sc);
      const leftReach = (hx / (1.06 * sc)) + 12;

      const moundG = ctx.createLinearGradient(-leftReach, -56, 56, 12);
      moundG.addColorStop(0, "#2A4264");
      moundG.addColorStop(0.55, "#203452");
      moundG.addColorStop(1, "#16263E");
      ctx.fillStyle = moundG;
      ctx.beginPath();
      ctx.moveTo(-leftReach, 12);
      ctx.lineTo(-leftReach, -44);
      ctx.quadraticCurveTo(-leftReach * 0.44, -58, -14, -50);
      ctx.quadraticCurveTo(14, -54, 34, -34);
      ctx.quadraticCurveTo(48, -18, 56, 8);
      ctx.quadraticCurveTo(58, 12, 54, 13);
      ctx.lineTo(-leftReach, 13);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(148, 186, 226, 0.36)"; ctx.lineWidth = 1.2; ctx.stroke();

      ctx.fillStyle = "#22425E";
      ctx.beginPath();
      ctx.moveTo(-leftReach, -43);
      ctx.quadraticCurveTo(-leftReach * 0.44, -57, -14, -49);
      ctx.quadraticCurveTo(14, -53, 33, -33);
      ctx.quadraticCurveTo(22, -26, 12, -31);
      ctx.quadraticCurveTo(0, -25, -12, -30);
      ctx.quadraticCurveTo(-24, -25, -36, -30);
      ctx.quadraticCurveTo(-leftReach * 0.65, -31, -leftReach, -28);
      ctx.closePath();
      ctx.fill();
      drawWildflower(-8, -44, 0.72, "#E4F2FF", "#FFE89A");
      drawWildflower(14, -41, 0.65, "#FFF6D4", "#84CCFA");

      const warmSpill = ctx.createRadialGradient(2, 2, 4, 2, 4, 52);
      warmSpill.addColorStop(0, "rgba(255, 224, 146, 0.52)");
      warmSpill.addColorStop(0.50, "rgba(244, 186, 102, 0.18)");
      warmSpill.addColorStop(1, "rgba(244, 186, 102, 0)");
      ctx.fillStyle = warmSpill;
      ctx.beginPath(); ctx.arc(2, 4, 52, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = "#122036";
      ctx.beginPath();
      ctx.moveTo(-25, 11);
      ctx.quadraticCurveTo(-27, -14, -11, -26);
      ctx.quadraticCurveTo(4, -33, 19, -23);
      ctx.quadraticCurveTo(29, -11, 27, 11);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(116, 156, 198, 0.44)"; ctx.lineWidth = 1.15; ctx.stroke();

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(-21, 11);
      ctx.quadraticCurveTo(-22, -10, -9, -21);
      ctx.quadraticCurveTo(4, -27, 16, -19);
      ctx.quadraticCurveTo(23, -9, 22, 11);
      ctx.closePath();
      const caveInG = ctx.createRadialGradient(1, -5, 2, 1, 0, 26);
      caveInG.addColorStop(0, "#FFF5CC");
      caveInG.addColorStop(0.55, "#EDBC70");
      caveInG.addColorStop(1, "#846046");
      ctx.fillStyle = caveInG;
      ctx.fill();
      ctx.clip();

      ctx.fillStyle = "#9A7456"; ctx.fillRect(-23, 6.2, 46, 7);
      ctx.fillStyle = "#D4A36E"; ctx.strokeStyle = "#6E4B32"; ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.roundRect(-6.5, 0.4, 13.5, 6.6, 1.2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-6.2, 2.5); ctx.lineTo(6.6, 2.5); ctx.stroke();
      ctx.fillStyle = "#FAF6EC";
      ctx.beginPath(); ctx.roundRect(1.5, -2.2, 3.4, 2.8, 0.8); ctx.fill();
      ctx.fillStyle = "#76B6E5";
      ctx.beginPath(); ctx.roundRect(-18, 3.0, 9.2, 4.0, 1.8); ctx.fill();
      ctx.strokeStyle = "#487AA4"; ctx.lineWidth = 0.7; ctx.stroke();
      ctx.strokeStyle = "#5B4030"; ctx.lineWidth = 0.85;
      ctx.beginPath(); ctx.moveTo(0.5, -26); ctx.lineTo(0.5, -16); ctx.stroke();
      ctx.fillStyle = "#FFFDE2";
      ctx.beginPath(); ctx.arc(0.5, -14.6, 2.4, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      drawSmoothStone(-26, 9.8, 8.6, 4.8, "#284062", "#1A2C46", "rgba(128,166,208,0.38)");
      drawSmoothStone(28, 9.8, 8.8, 5.0, "#294164", "#1B2D48", "rgba(128,166,208,0.38)");
      drawSmoothStone(38, 11.5, 5.8, 3.2, "#223654", "#17273E", "rgba(128,166,208,0.32)");
      drawSasumata(31, 0, 0.74, 0.22, "#7CC6F2", "#BCE6FF");
      ctx.restore();

      // Bãi cắm trại bờ suối bên phải
      const rcx = w - Math.max(76, Math.min(w * 0.19, 178));
      const rcy = fgHillH(rcx) + 1;
      ctx.save();
      ctx.translate(rcx, rcy);
      ctx.scale(1.06 * sc, 1.06 * sc);

      drawSmoothStone(14, 3, 18, 7.5, "#263E60", "#192B46", "rgba(128,166,208,0.36)");
      ctx.fillStyle = "#6B4E3C"; ctx.beginPath(); ctx.roundRect(-22, -10, 18, 14, [4, 4, 3, 3]); ctx.fill(); strokeNagano(1.1);
      ctx.fillStyle = "#9C765A"; ctx.beginPath(); ctx.ellipse(-13, -10, 9.2, 3.4, 0, 0, Math.PI * 2); ctx.fill(); strokeNagano(1.0);

      const lanG = ctx.createRadialGradient(-13, -19, 2, -13, -19, 34);
      lanG.addColorStop(0, "rgba(255, 232, 146, 0.62)");
      lanG.addColorStop(0.48, "rgba(255, 192, 86, 0.20)");
      lanG.addColorStop(1, "rgba(255, 192, 86, 0)");
      ctx.fillStyle = lanG; ctx.beginPath(); ctx.arc(-13, -19, 34, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#FFF4BC"; ctx.strokeStyle = "#4A3424"; ctx.lineWidth = 1.05;
      ctx.beginPath(); ctx.roundRect(-17.5, -24.5, 9.0, 11.5, 3.2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#5C789A";
      ctx.beginPath(); ctx.roundRect(-19, -26.5, 12.0, 3.2, 1.6); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.roundRect(-18.5, -13.5, 11.0, 2.8, 1.4); ctx.fill(); ctx.stroke();

      ctx.save();
      ctx.translate(10, -4); ctx.rotate(-0.46);
      ctx.fillStyle = "#D4955C"; ctx.strokeStyle = "#22344E"; ctx.lineWidth = 1.15;
      ctx.beginPath(); ctx.ellipse(-4.2, 2.0, 7.6, 6.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(4.4, 1.4, 5.4, 4.6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#5B3B28"; ctx.beginPath(); ctx.arc(0.4, 1.8, 2.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#8C5D3C"; ctx.beginPath(); ctx.roundRect(8.5, 0.1, 13.5, 2.8, 1.0); ctx.fill(); ctx.stroke();
      ctx.restore();

      drawSoftMushroom(-28, 3, 0.96, "#7EDCC4", "#FFFFFF", "134, 232, 204");
      drawSoftMushroom(29, 4, 0.78, "#94CEFA", "#FFFFFF", "146, 208, 255");
      ctx.restore();

      drawSoftMushroom(w * 0.39, fgHillH(w * 0.39) + 2, 0.72, "#7EDCC4", "#FFFFFF", "134, 232, 204");
      paintAuthenticPaperFinish(true);
    } else if (isCkSand) {
      // =====================================================================
      // 2. USAGI (sand) — XỨ SỞ ĐỒ ĂN KHỔNG LỒ HOÀNG HÔN & QUÁN RAMEN ROU (郎)
      //    Thế giới siêu thực đúng nguyên tác Nagano:
      //    - Núi Cơm Trắng Khổng Lồ (白米の山) + Đồi Melonpan xa mờ sương vàng
      //    - Quán Ramen gỗ 郎 ấm đèn lồng & màn noren xanh ở trung cảnh
      //    - Đồi Pudding Khổng Lồ (巨大プリン) có thang gỗ leo & thìa gỗ bên phải
      //    - Tháp Hotcake bơ tan, bánh su kem & gậy Usagi (討伐棒) bên trái
      // =====================================================================
      const skyG = ctx.createLinearGradient(0, 0, 0, fy);
      skyG.addColorStop(0, "#CC7854");
      skyG.addColorStop(0.28, "#EA9F5E");
      skyG.addColorStop(0.62, "#FAD48A");
      skyG.addColorStop(1, "#FFF5D4");
      ctx.fillStyle = skyG;
      ctx.fillRect(0, 0, w, fy);

      // Hoàng hôn mật ong dịu ấm bên trái-giữa + tia nắng mềm
      const sunX = w * 0.27, sunY = fy * 0.42;
      const sunG = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, Math.max(w * 0.58, 260));
      sunG.addColorStop(0, "rgba(255, 253, 232, 0.94)");
      sunG.addColorStop(0.24, "rgba(255, 228, 156, 0.56)");
      sunG.addColorStop(0.58, "rgba(246, 162, 92, 0.18)");
      sunG.addColorStop(1, "rgba(246, 162, 92, 0)");
      ctx.fillStyle = sunG;
      ctx.fillRect(0, 0, w, fy);

      ctx.fillStyle = "rgba(255, 251, 226, 0.76)";
      ctx.beginPath(); ctx.arc(sunX, sunY, 21 * sc, 0, Math.PI * 2); ctx.fill();
      drawSoftSunbeams(sunX, sunY, [[w * 0.48, w * 0.18, 0.08], [w * 0.72, w * 0.16, 0.06]], "255, 246, 206");

      paintGouacheCloud(w * 0.16, fy * 0.20, 1.02 * sc, "rgba(255, 251, 232, 0.94)", "rgba(250, 204, 152, 0.78)", "rgba(182, 114, 102, 0.40)", 1);
      paintGouacheCloud(w * 0.77, fy * 0.19, 1.20 * sc, "rgba(255, 249, 226, 0.92)", "rgba(244, 190, 140, 0.76)", "rgba(170, 102, 96, 0.42)", -1);
      paintGouacheCloud(cx + w * 0.04, fy * 0.30, 0.64 * sc, "rgba(255, 252, 234, 0.84)", "rgba(250, 212, 162, 0.60)", "rgba(190, 126, 108, 0.30)", 1);

      // Lớp 2: Dãy núi xa tím hồng hoàng hôn + NGỌN NÚI CƠM TRẮNG KHỔNG LỒ (白米の山) bốc hơi nhẹ!
      const farMtnU = makeSmoothHill(0.57, 0.056, 2.0, 0.25, 0.024, 3.6, 1.1);
      const mtnUG = ctx.createLinearGradient(0, fy * 0.46, 0, fy * 0.72);
      mtnUG.addColorStop(0, "rgba(164, 114, 114, 0.76)");
      mtnUG.addColorStop(1, "rgba(208, 154, 122, 0.52)");
      fillSmoothHill(farMtnU, mtnUG, "rgba(255, 236, 182, 0.42)", 1.3);

      // Núi Cơm Trắng khổng lồ xa bên phải-giữa (x=64%) — đặc sản nguyên tác thế giới Chiikawa!
      const rmX = w * 0.64, rmY = farMtnU(rmX) + 12;
      ctx.save(); ctx.translate(rmX, rmY); ctx.scale(1.12 * sc, 1.12 * sc);
      const riceG = ctx.createLinearGradient(-34, -36, 34, 4);
      riceG.addColorStop(0, "rgba(255, 252, 240, 0.92)");
      riceG.addColorStop(0.58, "rgba(248, 234, 204, 0.86)");
      riceG.addColorStop(1, "rgba(214, 180, 152, 0.78)");
      ctx.fillStyle = riceG;
      ctx.beginPath();
      ctx.moveTo(-40, 4);
      ctx.quadraticCurveTo(-28, -32, 0, -37);
      ctx.quadraticCurveTo(28, -32, 40, 4);
      ctx.closePath();
      ctx.fill();
      // Hạt cơm mềm chấm nhẹ trên sườn núi cơm
      ctx.fillStyle = "rgba(255, 255, 250, 0.65)";
      for (let i = 0; i < 16; i++) {
        ctx.beginPath();
        ctx.ellipse(-20 + (i % 5) * 9 + jit(2), -6 - Math.floor(i / 5) * 7 + jit(2), 2.4, 1.3, jit(0.5), 0, Math.PI * 2);
        ctx.fill();
      }
      // Làn hơi ấm mỏng bốc lên từ đỉnh núi cơm
      dabWatercolor(-4, -44, 16, 6, "rgba(255, 252, 242, 0.24)", 3, -0.1);
      ctx.restore();

      // Đồi bánh Melonpan nướng xa bên trái-giữa
      const mpX = w * 0.36, mpY = farMtnU(mpX) + 10;
      ctx.save(); ctx.translate(mpX, mpY); ctx.scale(0.96 * sc, 0.96 * sc);
      ctx.fillStyle = "rgba(222, 152, 82, 0.86)";
      ctx.beginPath(); ctx.arc(0, 0, 24, Math.PI, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "rgba(255, 238, 176, 0.44)";
      ctx.beginPath(); ctx.arc(-5, -4, 16, Math.PI * 1.08, Math.PI * 1.72); ctx.fill();
      ctx.strokeStyle = "rgba(146, 86, 42, 0.28)"; ctx.lineWidth = 0.95; ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-12, -18); ctx.quadraticCurveTo(-3, -8, 6, -1);
      ctx.moveTo(0, -23); ctx.quadraticCurveTo(8, -12, 16, -2);
      ctx.moveTo(12, -18); ctx.quadraticCurveTo(3, -8, -6, -1);
      ctx.stroke();
      ctx.restore();

      paintValleyMistBand(fy * 0.65, 20, "rgba(255, 234, 182, ALPHA)", 0.30);

      // Lớp 3: Đồi xa xanh nắng mật ong + cây vẽ cọ bất đối xứng CẮM CHẶT!
      const farHillU = makeSmoothHill(0.68, 0.042, 1.8, -0.35, 0.018, 3.3, 0.8);
      const fhUG = ctx.createLinearGradient(0, fy * 0.60, 0, fy * 0.84);
      fhUG.addColorStop(0, "#B4BE60");
      fhUG.addColorStop(1, "#90A048");
      fillSmoothHill(farHillU, fhUG, "rgba(255, 242, 184, 0.54)", 1.5);

      const usagiTreePal = {
        deepShadow: "#52662E", midLeaf: "#748E40", sunlitLeaf: "#A2BA52", rimLeaf: "#D2DE72", trunkDark: "#66442A", trunkLit: "#906440"
      };
      [[0.07, 0.62, 0.05], [0.15, 0.48, -0.04], [0.46, 0.50, 0.03], [0.88, 0.66, -0.05]].forEach(([xf, s0, ln]) => {
        const tx = w * xf;
        paintStorybookTree(tx, farHillU(tx) + 4, s0 * sc, usagiTreePal, ln);
      });

      // Lớp 4: Đồi trung cảnh xanh rêu vàng ấm + QUÁN RAMEN ROU (郎) GỖ ẤM ĐÈN LỒNG!
      const midHillU = makeSmoothHill(0.79, 0.034, 1.6, 0.55, 0.014, 3.0, -0.3);
      const mhUG = ctx.createLinearGradient(0, fy * 0.72, 0, fy);
      mhUG.addColorStop(0, "#96AA48");
      mhUG.addColorStop(1, "#748A38");
      fillSmoothHill(midHillU, mhUG, "rgba(255, 240, 174, 0.50)", 1.6);

      // Quán Ramen gỗ 郎 ấm cúng nằm chếch giữa-phải (x=52%) — thay cho dòng suối lặp lại!
      const rmx = w * 0.52, rmy = midHillU(rmx) + 5;
      ctx.save(); ctx.translate(rmx, rmy); ctx.scale(0.92 * sc, 0.92 * sc);
      ctx.fillStyle = "rgba(56, 70, 26, 0.26)";
      ctx.beginPath(); ctx.ellipse(2, 3, 30, 6.2, 0, 0, Math.PI * 2); ctx.fill();
      // Quầng sáng ấm tỏa ra từ quầy Ramen
      const rmGlow = ctx.createRadialGradient(0, -12, 3, 0, -12, 34);
      rmGlow.addColorStop(0, "rgba(255, 232, 146, 0.56)");
      rmGlow.addColorStop(1, "rgba(255, 206, 98, 0)");
      ctx.fillStyle = rmGlow; ctx.beginPath(); ctx.arc(0, -12, 34, 0, Math.PI * 2); ctx.fill();
      // Thân quán gỗ & quầy phục vụ
      ctx.fillStyle = "#FFF4DA"; ctx.beginPath(); ctx.roundRect(-22, -26, 44, 28, 3); ctx.fill(); strokeNagano(1.05);
      ctx.fillStyle = "#C68C56"; ctx.beginPath(); ctx.roundRect(-24, -10, 48, 12, 2.5); ctx.fill(); strokeNagano(1.05);
      // Mái ngói nâu mềm cong nhẹ
      ctx.fillStyle = "#8C583C";
      ctx.beginPath();
      ctx.moveTo(-28, -24); ctx.quadraticCurveTo(0, -36, 28, -24);
      ctx.quadraticCurveTo(29, -21, 26, -21); ctx.lineTo(-26, -21); ctx.quadraticCurveTo(-29, -21, -28, -24);
      ctx.closePath(); ctx.fill(); strokeNagano(1.05);
      // 3 tấm rèm Noren xanh chàm của quán Ramen 郎
      [-14, -1, 12].forEach((nx) => {
        ctx.fillStyle = "#3E5A82";
        ctx.beginPath(); ctx.roundRect(nx - 5.2, -21, 10.4, 9.5, [0, 0, 2.2, 2.2]); ctx.fill(); strokeNagano(0.85);
      });
      // 2 đèn lồng đỏ-vàng nhỏ treo 2 góc mái
      [-23, 23].forEach((lx0) => {
        ctx.fillStyle = "#F47E68";
        ctx.beginPath(); ctx.ellipse(lx0, -17.5, 3.0, 4.0, 0, 0, Math.PI * 2); ctx.fill(); strokeNagano(0.8);
        ctx.fillStyle = "#FFF5BE";
        ctx.beginPath(); ctx.arc(lx0, -17.5, 1.3, 0, Math.PI * 2); ctx.fill();
      });
      // Làn khói nấu mì bốc lên từ quán
      dabWatercolor(-8, -38, 8, 4.5, "rgba(255, 252, 242, 0.42)", 2, -0.2);
      ctx.restore();

      // Ổ bánh mì Baguette / Bánh sừng bò khổng lồ mọc bên đồi trái trung cảnh
      const brX = w * 0.32, brY = midHillU(brX) + 5;
      ctx.save(); ctx.translate(brX, brY); ctx.scale(0.88 * sc, 0.88 * sc);
      ctx.fillStyle = "rgba(56, 70, 26, 0.22)";
      ctx.beginPath(); ctx.ellipse(1, 2, 18, 4.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#DE984E";
      ctx.beginPath(); ctx.ellipse(0, -5, 16, 9, -0.14, 0, Math.PI * 2); ctx.fill(); strokeNagano(0.95);
      ctx.strokeStyle = "rgba(255, 240, 198, 0.72)"; ctx.lineWidth = 1.6; ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-7, -9); ctx.quadraticCurveTo(-4, -5, -2, -2);
      ctx.moveTo(1, -10); ctx.quadraticCurveTo(4, -6, 6, -3);
      ctx.stroke();
      ctx.restore();

      paintPainterlyBush(w * 0.25, midHillU(w * 0.25) + 6, 0.90 * sc, "#52662E", "#748E40", "#A2BA52", "#FFF2B2");
      paintPainterlyBush(w * 0.68, midHillU(w * 0.68) + 6, 0.94 * sc, "#52662E", "#748E40", "#A2BA52", "#FFBFD0");

      // Lớp 5: Mặt cỏ tiền cảnh nắng mật ong nối xuống sàn tủ kính + lối đá dẫn tới Quán Ramen
      const fgHillU = makeSmoothHill(0.948, 0.020, 1.5, 0.25, 0.009, 2.8, -0.4);
      const flUsagi = ctx.createLinearGradient(0, fy - 24, 0, h);
      flUsagi.addColorStop(0, "#7E9440");
      flUsagi.addColorStop(0.52, "#6B8034");
      flUsagi.addColorStop(1, "#556828");
      fillSmoothHill(fgHillU, flUsagi, null, 0, h + 2);
      dabWatercolor(w * 0.28, fy + fh * 0.44, w * 0.28, fh * 0.30, "rgba(255, 240, 174, 0.20)", 3, -0.04);
      dabWatercolor(w * 0.74, fy + fh * 0.52, w * 0.24, fh * 0.28, "rgba(62, 76, 28, 0.16)", 3, 0.04);

      ctx.save();
      ctx.beginPath(); ctx.rect(0, fy - 18, w, fh + 20); ctx.clip();
      ctx.fillStyle = "rgba(244, 218, 166, 0.72)";
      const pTopU = fgHillU(w * 0.52) - 2;
      ctx.beginPath();
      ctx.moveTo(w * 0.48, pTopU);
      ctx.quadraticCurveTo(w * 0.50, fy + fh * 0.44, w * 0.34, h + 4);
      ctx.lineTo(w * 0.62, h + 4);
      ctx.quadraticCurveTo(w * 0.58, fy + fh * 0.44, w * 0.56, pTopU);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(186, 150, 96, 0.36)"; ctx.lineWidth = 2.0; ctx.stroke();

      [[w * 0.40, fy + fh * 0.38, 7.4, 3.0], [w * 0.47, fy + fh * 0.64, 8.6, 3.4], [w * 0.58, fy + fh * 0.48, 7.0, 2.9], [w * 0.16, fy + fh * 0.56, 6.2, 2.6], [w * 0.84, fy + fh * 0.54, 6.6, 2.8]].forEach(([px, py, rx0, ry0]) => {
        drawSmoothStone(px, py, rx0, ry0, "#F6E6C4", "#D8C094", "rgba(104,76,46,0.34)");
      });
      [0.05, 0.13, 0.26, 0.66, 0.78, 0.91].forEach((xf, idx) => {
        drawSoftGrassTuft(w * xf, fy + fh * (0.32 + (idx % 3) * 0.22), 0.95 + (idx % 2) * 0.16, "#5C722C", "#9EB44E");
      });
      [[0.10, 0.56], [0.22, 0.42], [0.72, 0.62], [0.87, 0.44]].forEach(([xf, yf], idx) => {
        drawWildflower(w * xf, fy + fh * yf, 0.88, idx % 2 === 0 ? "#FFFDF2" : "#FFE494", "#E88A24");
      });
      ctx.restore();

      // HERO TRÁI: THÁP BÁNH HOTCAKE 4 TẦNG MẬT ONG + BÁNH SU KEM & GẬY USAGI (討伐棒)
      const lx = Math.max(76, Math.min(w * 0.19, 178));
      const ly = fgHillU(lx) + 1;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.scale(1.06 * sc, 1.06 * sc);

      ctx.fillStyle = "rgba(48, 60, 22, 0.28)";
      ctx.beginPath(); ctx.ellipse(4, 3, 42, 9.0, 0, 0, Math.PI * 2); ctx.fill();

      // Khăn picnic kẻ sọc nhỏ dưới chân tháp bánh
      ctx.fillStyle = "#FFF4DC";
      ctx.beginPath(); ctx.ellipse(-4, 2, 34, 7.2, -0.02, 0, Math.PI * 2); ctx.fill(); strokeNagano(0.9, pencilSoft);

      for (let k = 0; k < 4; k++) {
        const py0 = -k * 7.8;
        const rw = 28.5 - k * 1.4;
        ctx.fillStyle = "#FCE6A8";
        ctx.beginPath(); ctx.ellipse(jit(0.4), py0, rw, 7.6, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = k === 3 ? "#E6A652" : "#DCA04C";
        ctx.beginPath(); ctx.ellipse(jit(0.3), py0 - 2.0, rw * 0.94, 5.9, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(0, py0, rw, 7.5, 0, 0, Math.PI * 2); strokeNagano(1.1);
      }
      ctx.fillStyle = "rgba(218, 134, 34, 0.90)";
      ctx.beginPath();
      ctx.moveTo(-17, -26);
      ctx.quadraticCurveTo(-13, -15, -7, -22);
      ctx.quadraticCurveTo(0, -10, 7, -21);
      ctx.quadraticCurveTo(14, -14, 18, -25);
      ctx.quadraticCurveTo(0, -31, -17, -26);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#FFF4B2"; ctx.beginPath(); ctx.roundRect(-7, -34, 14, 7.2, 2.4); ctx.fill(); strokeNagano(1.0);
      ctx.fillStyle = "#EC6478"; ctx.beginPath(); ctx.ellipse(10, -29.5, 4.2, 3.8, 0.2, 0, Math.PI * 2); ctx.fill(); strokeNagano(1.0);
      ctx.fillStyle = "#627EC4"; ctx.beginPath(); ctx.arc(-10, -28.5, 2.8, 0, Math.PI * 2); ctx.fill(); strokeNagano(1.0);

      // Gậy 2 đầu của Usagi
      ctx.save(); ctx.translate(32, -4); ctx.rotate(0.28);
      strokeSoftCurve(0, 10, 0, -25, pencil, 3.8, 0.22);
      strokeSoftCurve(0, 10, 0, -25, "#F6E7B6", 2.2, 0.18);
      ctx.fillStyle = "#F4A6B8";
      ctx.beginPath(); ctx.roundRect(-2.2, -21, 4.4, 3.2, 1.2); ctx.fill();
      ctx.beginPath(); ctx.roundRect(-2.2, 2, 4.4, 3.2, 1.2); ctx.fill();
      ctx.restore();
      ctx.restore();

      // HERO PHẢI: ĐỒI PUDDING KHỔNG LỒ (巨大プリン) + THANG GỖ LEO LÊN ĐỈNH, KEM TƯƠI, CHERRY & THÌA GỖ!
      const rxP = w - Math.max(82, Math.min(w * 0.20, 186));
      const ryP = fgHillU(rxP) + 2;
      ctx.save();
      ctx.translate(rxP, ryP);
      ctx.scale(1.14 * sc, 1.14 * sc);

      ctx.fillStyle = "rgba(48, 60, 22, 0.28)";
      ctx.beginPath(); ctx.ellipse(3, 3, 46, 9.4, 0, 0, Math.PI * 2); ctx.fill();

      const pudG = ctx.createLinearGradient(-34, -46, 34, 0);
      pudG.addColorStop(0, "#FFF4BC");
      pudG.addColorStop(0.52, "#FCE082");
      pudG.addColorStop(1, "#DFA844");
      ctx.fillStyle = pudG;
      ctx.beginPath();
      ctx.moveTo(-38, 0);
      ctx.quadraticCurveTo(-34, -22, -24, -41);
      ctx.quadraticCurveTo(0, -50, 24, -41);
      ctx.quadraticCurveTo(35, -22, 38, 0);
      ctx.quadraticCurveTo(0, 5, -38, 0);
      ctx.closePath();
      ctx.fill();

      const carG = ctx.createLinearGradient(-24, -48, 24, -20);
      carG.addColorStop(0, "#B8672C");
      carG.addColorStop(1, "#7A3A14");
      ctx.fillStyle = carG;
      ctx.beginPath();
      ctx.moveTo(-24, -41);
      ctx.quadraticCurveTo(0, -50, 24, -41);
      ctx.lineTo(28, -27);
      ctx.quadraticCurveTo(19, -18, 12, -26);
      ctx.quadraticCurveTo(4, -14, -5, -25);
      ctx.quadraticCurveTo(-15, -17, -27, -26);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = "rgba(255, 248, 218, 0.80)"; ctx.lineWidth = 2.4; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(-14, -39); ctx.quadraticCurveTo(-4, -43, 7, -40); ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-38, 0);
      ctx.quadraticCurveTo(-34, -22, -24, -41);
      ctx.quadraticCurveTo(0, -50, 24, -41);
      ctx.quadraticCurveTo(35, -22, 38, 0);
      ctx.quadraticCurveTo(0, 5, -38, 0);
      strokeNagano(1.2);

      // Kem tươi & quả cherry đỏ mọng trên đỉnh
      ctx.fillStyle = "#FFFDF6";
      ctx.beginPath(); ctx.arc(-6, -46, 4.6, 0, Math.PI * 2); ctx.arc(6, -46, 4.6, 0, Math.PI * 2); ctx.fill(); strokeNagano(1.0);
      ctx.fillStyle = "#EE526C"; ctx.beginPath(); ctx.arc(0, -51.5, 5.4, 0, Math.PI * 2); ctx.fill(); strokeNagano(1.0);
      ctx.fillStyle = "#FFFFFF"; ctx.beginPath(); ctx.arc(-1.8, -53.2, 1.5, 0, Math.PI * 2); ctx.fill();

      // Chiếc thang gỗ nhỏ tựa lên sườn trái Đồi Pudding (chi tiết cực chất thế giới Chiikawa!)
      ctx.save();
      ctx.translate(-26, -18);
      ctx.rotate(0.32);
      strokeSoftCurve(-3.5, 19, -3.5, -16, pencil, 2.2, 0.15);
      strokeSoftCurve(3.5, 19, 3.5, -16, pencil, 2.2, 0.15);
      strokeSoftCurve(-3.5, 19, -3.5, -16, "#D8A26A", 1.1, 0.1);
      strokeSoftCurve(3.5, 19, 3.5, -16, "#D8A26A", 1.1, 0.1);
      for (let r = -11; r <= 14; r += 6) {
        strokeSoftCurve(-3.5, r, 3.5, r, pencil, 1.8, 0.1);
        strokeSoftCurve(-3.5, r, 3.5, r, "#E6B882", 0.9, 0.08);
      }
      ctx.restore();

      // Chiếc thìa gỗ nhỏ tựa sườn phải
      ctx.save();
      ctx.translate(36, -4); ctx.rotate(0.42);
      strokeSoftCurve(0, 10, 0, -10, pencil, 3.0, 0.18);
      strokeSoftCurve(0, 10, 0, -10, "#E4B882", 1.7, 0.14);
      ctx.fillStyle = "#E4B882"; ctx.beginPath(); ctx.ellipse(0, -13, 3.8, 5.2, 0, 0, Math.PI * 2); ctx.fill(); strokeNagano(1.0);
      ctx.restore();
      ctx.restore();

      paintAuthenticPaperFinish(false);
    } else if (isCkIce) {
      // =====================================================================
      // 3. MOMONGA (ice) — RỪNG SƯƠNG SỚM, THÁC ĐÁ RÊU, SUỐI PHA LÊ & HOA ANH ĐÀO RỦ
      //    Bố cục & mặt sàn hoàn toàn khác:
      //    - Thác đá rêu nhiều tầng đổ từ vách rừng bên trái-giữa xuống hồ suối trong veo
      //    - Dòng suối pha lê mở rộng chảy chéo ra tận SÀN TỦ KÍNH (nhìn thấy sỏi cuội dưới nước!)
      //    - Cầu gỗ cong + đèn đá Toro rêu phong + chòi gỗ nhỏ bên rừng bạch dương & hoa đào
      //    - Cây đào cổ thụ tán cọ màu nước rủ xuống mặt suối bên trái + tảng đá picnic Onigiri & Dango bên phải
      // =====================================================================
      const skyG = ctx.createLinearGradient(0, 0, 0, fy);
      skyG.addColorStop(0, "#6BA8D8");
      skyG.addColorStop(0.36, "#A6D4F2");
      skyG.addColorStop(0.72, "#E0EFFA");
      skyG.addColorStop(1, "#FCEBF0");
      ctx.fillStyle = skyG;
      ctx.fillRect(0, 0, w, fy);

      const sunX = w * 0.78, sunY = fy * 0.17;
      const sunG = ctx.createRadialGradient(sunX, sunY, 6, sunX, sunY, Math.max(w * 0.48, 220));
      sunG.addColorStop(0, "rgba(255, 253, 250, 0.90)");
      sunG.addColorStop(0.38, "rgba(255, 228, 238, 0.36)");
      sunG.addColorStop(1, "rgba(255, 228, 238, 0)");
      ctx.fillStyle = sunG;
      ctx.fillRect(0, 0, w, fy);
      drawSoftSunbeams(sunX, sunY, [[w * 0.56, w * 0.16, 0.08], [w * 0.34, w * 0.14, 0.06]], "255, 248, 252");

      paintGouacheCloud(w * 0.24, fy * 0.20, 1.08 * sc, "rgba(255, 255, 255, 0.96)", "rgba(238, 246, 254, 0.84)", "rgba(164, 188, 224, 0.42)", 1);
      paintGouacheCloud(w * 0.82, fy * 0.22, 0.94 * sc, "rgba(255, 254, 255, 0.94)", "rgba(248, 232, 242, 0.80)", "rgba(182, 174, 212, 0.40)", -1);

      // Lớp 2: Dãy núi lam-tím sương sớm + màn sương thung lũng mềm
      const farMtnM = makeSmoothHill(0.55, 0.064, 2.1, 0.2, 0.026, 3.8, 1.1);
      const mtnMG = ctx.createLinearGradient(0, fy * 0.45, 0, fy * 0.74);
      mtnMG.addColorStop(0, "rgba(118, 154, 200, 0.80)");
      mtnMG.addColorStop(1, "rgba(172, 202, 228, 0.58)");
      fillSmoothHill(farMtnM, mtnMG, "rgba(255, 250, 252, 0.44)", 1.3);
      paintValleyMistBand(fy * 0.64, 20, "rgba(236, 246, 254, ALPHA)", 0.38);

      // Lớp 3: Triền rừng ngọc bích xa + vách đá thác nước rêu bên trái-giữa (x=36%)
      const farHillM = makeSmoothHill(0.67, 0.044, 1.8, -0.5, 0.018, 3.4, 0.7);
      const fhMG = ctx.createLinearGradient(0, fy * 0.59, 0, fy * 0.84);
      fhMG.addColorStop(0, "#74AC96");
      fhMG.addColorStop(1, "#528A76");
      fillSmoothHill(farHillM, fhMG, "rgba(238, 252, 246, 0.48)", 1.4);

      const forestTreePal = {
        deepShadow: "#2C5C4C", midLeaf: "#467E68", sunlitLeaf: "#6CA688", rimLeaf: "#98CEAA", trunkDark: "#5E463C", trunkLit: "#846658"
      };
      const birchTreePal = {
        deepShadow: "#3B705C", midLeaf: "#5A947A", sunlitLeaf: "#82BC9C", rimLeaf: "#B2E0BE", trunkDark: "#B8B4AC", trunkLit: "#F2EFE8"
      };
      const farSakuraPal = {
        deepShadow: "#D68CA8", midLeaf: "#F4B6CE", sunlitLeaf: "#FCD6E6", rimLeaf: "#FFF4F8", trunkDark: "#6A4C44", trunkLit: "#8E6A5E"
      };
      [
        [0.06, 0.60, farSakuraPal, "oak", 0.04],
        [0.24, 0.56, forestTreePal, "oak", -0.04],
        [0.50, 0.52, farSakuraPal, "oak", 0.03],
        [0.64, 0.58, birchTreePal, "birch", -0.03],
        [0.88, 0.66, farSakuraPal, "oak", 0.05],
      ].forEach(([xf, s0, palT, v, ln]) => {
        const tx = w * xf;
        paintStorybookTree(tx, farHillM(tx) + 4, s0 * sc, palT, ln, v);
      });

      // Vách đá rêu & thác nước 2 tầng đổ xuống hồ suối (x=36%)
      const wfX = w * 0.36, wfTop = farHillM(wfX) + 2, wfBot = fy * 0.84;
      drawSmoothStone(wfX - 18 * sc, wfTop + 14 * sc, 18 * sc, 12 * sc, "#5D7D78", "#43605C", null);
      drawSmoothStone(wfX + 18 * sc, wfTop + 16 * sc, 16 * sc, 11 * sc, "#63847E", "#466460", null);
      const wfG = ctx.createLinearGradient(wfX, wfTop, wfX, wfBot);
      wfG.addColorStop(0, "rgba(255, 255, 255, 0.90)");
      wfG.addColorStop(0.55, "rgba(176, 228, 252, 0.82)");
      wfG.addColorStop(1, "rgba(236, 250, 255, 0.15)");
      ctx.fillStyle = wfG;
      ctx.beginPath();
      ctx.moveTo(wfX - 5.5 * sc, wfTop + 3);
      ctx.quadraticCurveTo(wfX - 7.5 * sc, (wfTop + wfBot) * 0.5, wfX - 12 * sc, wfBot);
      ctx.lineTo(wfX + 12 * sc, wfBot);
      ctx.quadraticCurveTo(wfX + 7.5 * sc, (wfTop + wfBot) * 0.5, wfX + 5.5 * sc, wfTop + 3);
      ctx.closePath();
      ctx.fill();
      dabWatercolor(wfX, wfBot - 2, 26 * sc, 8 * sc, "rgba(246, 252, 255, 0.54)", 3, 0);

      // Lớp 4: Đồi trung cảnh xanh rêu ngọc + chòi gỗ nghỉ chân nhỏ & đèn đá Toro rêu bên bờ phải
      const midHillM = makeSmoothHill(0.79, 0.032, 1.6, 0.65, 0.014, 3.0, -0.35);
      const mhMG = ctx.createLinearGradient(0, fy * 0.72, 0, fy);
      mhMG.addColorStop(0, "#5C967A");
      mhMG.addColorStop(1, "#417660");
      fillSmoothHill(midHillM, mhMG, "rgba(234, 252, 244, 0.44)", 1.5);

      // Đèn đá Toro nhỏ có ánh nến dịu bên bờ suối phải (x=69%)
      const ltx = w * 0.69, lty = midHillM(ltx) + 6;
      ctx.save(); ctx.translate(ltx, lty); ctx.scale(0.88 * sc, 0.88 * sc);
      ctx.fillStyle = "#B8C6C8"; ctx.beginPath(); ctx.roundRect(-2.6, -12, 5.2, 14, 1.5); ctx.fill(); strokeNagano(0.85, pencilSoft);
      ctx.fillStyle = "#FFF2B8"; ctx.beginPath(); ctx.roundRect(-4.0, -18, 8.0, 6.5, 1.5); ctx.fill(); strokeNagano(0.85, pencilSoft);
      const toroG = ctx.createRadialGradient(0, -15, 1, 0, -15, 14);
      toroG.addColorStop(0, "rgba(255, 242, 176, 0.70)"); toroG.addColorStop(1, "rgba(255, 224, 132, 0)");
      ctx.fillStyle = toroG; ctx.beginPath(); ctx.arc(0, -15, 14, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#9CAEAE";
      ctx.beginPath(); ctx.moveTo(-7.5, -17.5); ctx.quadraticCurveTo(0, -24, 7.5, -17.5); ctx.closePath(); ctx.fill(); strokeNagano(0.85, pencilSoft);
      ctx.restore();

      paintPainterlyBush(w * 0.28, midHillM(w * 0.28) + 6, 0.90 * sc, "#2C5C4C", "#467E68", "#6CA688", "#FFB2CA");
      paintPainterlyBush(w * 0.76, midHillM(w * 0.76) + 6, 0.94 * sc, "#2C5C4C", "#467E68", "#6CA688", "#FFF6FA");

      // Lớp 5: BỜ CỎ RÊU NGỌC & DÒNG SUỐI PHA LÊ RỘNG CHẢY XUYÊN XUỐNG SÀN TỦ KÍNH!
      const fgHillM = makeSmoothHill(0.948, 0.020, 1.6, -0.2, 0.009, 2.9, 0.45);
      const flMom = ctx.createLinearGradient(0, fy - 24, 0, h);
      flMom.addColorStop(0, "#4F866B");
      flMom.addColorStop(0.50, "#3F7259");
      flMom.addColorStop(1, "#305B46");
      fillSmoothHill(fgHillM, flMom, null, 0, h + 2);

      // Dòng suối pha lê uốn từ chân thác (midHillM) tràn mềm mại xuống hết đáy sàn tủ kính (h)
      const stTopY = midHillM(w * 0.36) + 2;
      const streamG = ctx.createLinearGradient(w * 0.32, stTopY, w * 0.56, h);
      streamG.addColorStop(0, "rgba(182, 232, 252, 0.88)");
      streamG.addColorStop(0.48, "rgba(128, 206, 240, 0.92)");
      streamG.addColorStop(1, "rgba(84, 170, 212, 0.96)");
      ctx.fillStyle = streamG;
      ctx.beginPath();
      ctx.moveTo(w * 0.34, stTopY);
      ctx.quadraticCurveTo(w * 0.48, (stTopY + fy) * 0.54, w * 0.62, fy - 2);
      ctx.quadraticCurveTo(w * 0.68, fy + fh * 0.50, w * 0.64, h + 4);
      ctx.lineTo(w * 0.30, h + 4);
      ctx.quadraticCurveTo(w * 0.34, fy + fh * 0.52, w * 0.40, fy - 2);
      ctx.quadraticCurveTo(w * 0.38, (stTopY + fy) * 0.54, w * 0.34, stTopY);
      ctx.closePath();
      ctx.fill();

      // Đá cuội mờ ẩn dưới làn nước trong & gợn sáng mặt suối
      ctx.save();
      ctx.beginPath(); ctx.rect(0, stTopY, w, h - stTopY); ctx.clip();
      [[w * 0.44, fy + fh * 0.36, 8.2, 3.4], [w * 0.53, fy + fh * 0.64, 9.0, 3.6], [w * 0.39, fy + fh * 0.72, 6.8, 2.8], [w * 0.58, fy + fh * 0.30, 6.5, 2.6]].forEach(([px, py, rx0, ry0]) => {
        drawSmoothStone(px, py, rx0, ry0, "rgba(218, 242, 250, 0.56)", "rgba(92, 146, 174, 0.42)", null);
      });
      ctx.strokeStyle = "rgba(255, 255, 255, 0.74)"; ctx.lineWidth = 1.15; ctx.lineCap = "round";
      [
        [w * 0.43, stTopY + (fy - stTopY) * 0.46, 16],
        [w * 0.48, stTopY + (fy - stTopY) * 0.76, 22],
        [w * 0.46, fy + fh * 0.24, 28],
        [w * 0.50, fy + fh * 0.54, 34],
        [w * 0.44, fy + fh * 0.80, 26],
      ].forEach(([rx, ry, rl]) => {
        ctx.beginPath(); ctx.moveTo(rx - rl * 0.5, ry); ctx.quadraticCurveTo(rx, ry - 1.6, rx + rl * 0.5, ry); ctx.stroke();
      });
      // Cánh hoa đào trôi nhẹ trên mặt suối
      [[w * 0.45, fy + fh * 0.42], [w * 0.54, fy + fh * 0.70], [w * 0.49, fy + fh * 0.18]].forEach(([px, py], idx) => {
        ctx.save(); ctx.translate(px, py); ctx.rotate(idx * 0.7);
        ctx.fillStyle = "rgba(255, 206, 224, 0.88)";
        ctx.beginPath(); ctx.ellipse(0, 0, 3.0, 1.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      });
      ctx.restore();

      // Cầu gỗ cong vòm bắc qua suối pha lê
      const brX = w * 0.48, brY = (stTopY + fy) * 0.52;
      ctx.save(); ctx.translate(brX, brY); ctx.scale(0.96 * sc, 0.96 * sc);
      ctx.fillStyle = "rgba(44, 88, 114, 0.24)"; ctx.beginPath(); ctx.ellipse(0, 12, 27, 4.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#D8AE86";
      ctx.beginPath();
      ctx.moveTo(-27, 5); ctx.quadraticCurveTo(0, -7, 27, 5); ctx.quadraticCurveTo(28.5, 8.5, 26.5, 11);
      ctx.quadraticCurveTo(0, -0.5, -26.5, 11); ctx.quadraticCurveTo(-28.5, 8.5, -27, 5); ctx.closePath();
      ctx.fill(); strokeNagano(1.1);
      [-21, -7, 7, 21].forEach((px0) => {
        const t = (px0 + 27) / 54;
        const deckY = (1 - t) * (1 - t) * 5 + 2 * (1 - t) * t * (-7) + t * t * 5;
        ctx.fillStyle = "#BE8E64"; ctx.beginPath(); ctx.roundRect(px0 - 1.5, deckY - 8.5, 3.0, 10.0, 1.5); ctx.fill(); strokeNagano(1.0);
      });
      ctx.strokeStyle = pencil; ctx.lineWidth = 3.0; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(-23, -3.5); ctx.quadraticCurveTo(0, -14.5, 23, -3.5); ctx.stroke();
      ctx.strokeStyle = "#BE8E64"; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.restore();

      // Cỏ & hoa ven 2 bờ trái/phải sàn
      [0.06, 0.14, 0.24, 0.72, 0.82, 0.92].forEach((xf, idx) => {
        drawSoftGrassTuft(w * xf, fy + fh * (0.34 + (idx % 3) * 0.22), 0.95 + (idx % 2) * 0.16, "#36644E", "#6CA688");
      });
      [[0.10, 0.62], [0.22, 0.44], [0.76, 0.48], [0.88, 0.64]].forEach(([xf, yf], idx) => {
        drawWildflower(w * xf, fy + fh * yf, 0.88, idx % 2 === 0 ? "#FFFDFB" : "#FAD2E0", "#F2C654");
      });

      // HERO TRÁI: CÂY HOA ĐÀO RỦ TÁN CỌ MÀU NƯỚC + CHUÔNG GIÓ FURIN & GIỎ ĐÀO CHÍN!
      const ptx = Math.max(76, Math.min(w * 0.18, 178));
      const pty = fgHillM(ptx) + 1;
      ctx.save();
      ctx.translate(ptx, pty);
      ctx.scale(1.14 * sc, 1.14 * sc);

      ctx.fillStyle = "rgba(32, 62, 48, 0.28)";
      ctx.beginPath(); ctx.ellipse(4, 4, 38, 8.0, 0, 0, Math.PI * 2); ctx.fill();

      // Thân cây đào nghiêng nhẹ sang mặt suối (uốn mượt bằng Bezier, 0 đoạn gãy!)
      ctx.fillStyle = "#6E4D40";
      ctx.beginPath();
      ctx.moveTo(-7.2, 6.0);
      ctx.quadraticCurveTo(-5.0, -12, -8.5, -31);
      ctx.lineTo(7.5, -30);
      ctx.quadraticCurveTo(4.2, -12, 8.0, 6.0);
      ctx.quadraticCurveTo(0, 7.6, -7.2, 6.0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#6E4D40"; ctx.lineWidth = 4.2; ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-4, -27); ctx.quadraticCurveTo(-12, -35, -18, -38);
      ctx.moveTo(4, -27); ctx.quadraticCurveTo(14, -36, 22, -35);
      ctx.stroke();
      ctx.fillStyle = "#966E5E";
      ctx.beginPath();
      ctx.moveTo(-5.6, 5.0); ctx.quadraticCurveTo(-3.4, -12, -6.2, -29); ctx.lineTo(-2.4, -29); ctx.quadraticCurveTo(-1.2, -12, -1.8, 5.5); ctx.closePath();
      ctx.fill();

      // Tán hoa đào vẽ hàng chục chấm cọ màu nước mềm (bỏ hẳn khối oval đặc!)
      const sAnchors = [
        [-22, -35, 16, 12], [22, -33, 16, 12], [-10, -49, 18, 14],
        [12, -46, 16, 13], [0, -35, 19, 13], [-28, -26, 11, 8.5], [29, -24, 11, 8.5], [-2, -55, 13, 9.5],
      ];
      ctx.fillStyle = "#DC8EA8";
      sAnchors.forEach(([bx, by, rx0, ry0]) => {
        for (let k = 0; k < 2; k++) {
          ctx.beginPath(); ctx.ellipse(bx + 2.0 + jit(3.0), by + 2.6 + jit(2.0), rx0 * (0.72 + rand() * 0.30), ry0 * (0.72 + rand() * 0.28), jit(0.3), 0, Math.PI * 2); ctx.fill();
        }
      });
      ctx.fillStyle = "#F6B8CE";
      sAnchors.forEach(([bx, by, rx0, ry0]) => {
        for (let k = 0; k < 3; k++) {
          ctx.beginPath(); ctx.ellipse(bx + jit(4.2), by + jit(3.2), rx0 * (0.56 + rand() * 0.36), ry0 * (0.56 + rand() * 0.34), jit(0.4), 0, Math.PI * 2); ctx.fill();
        }
      });
      ctx.fillStyle = "#FDDCE9";
      sAnchors.forEach(([bx, by, rx0, ry0]) => {
        for (let k = 0; k < 2; k++) {
          ctx.beginPath(); ctx.ellipse(bx - 2.0 + jit(3.5), by - 2.0 + jit(2.5), rx0 * (0.48 + rand() * 0.30), ry0 * (0.46 + rand() * 0.28), jit(0.35), 0, Math.PI * 2); ctx.fill();
        }
      });
      ctx.fillStyle = "#FFF7FA";
      for (let i = 0; i < 16; i++) {
        const a = sAnchors[i % sAnchors.length];
        ctx.beginPath();
        ctx.ellipse(a[0] - 2 + jit(a[2] * 0.8), a[1] - 2 + jit(a[3] * 0.7), 2.8 + rand() * 2.6, 2.0 + rand() * 1.8, jit(0.7), 0, Math.PI * 2);
        ctx.fill();
      }

      const drawSoftPeach = (px0, py0, s0) => {
        ctx.save(); ctx.translate(px0, py0); ctx.scale(s0, s0);
        ctx.fillStyle = "#FAC0D0";
        ctx.beginPath();
        ctx.moveTo(0, -8); ctx.bezierCurveTo(10, -8.5, 10, 5.5, 0, 8.5); ctx.bezierCurveTo(-10, 5.5, -10, -8.5, 0, -8);
        ctx.fill(); strokeNagano(1.05);
        ctx.fillStyle = "rgba(255, 248, 250, 0.72)"; ctx.beginPath(); ctx.ellipse(-3, -2, 2.4, 3.4, -0.3, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#72B882"; ctx.beginPath(); ctx.ellipse(4.5, -8.2, 4.2, 2.0, -0.45, 0, Math.PI * 2); ctx.fill(); strokeNagano(0.95);
        ctx.restore();
      };

      // Chuông gió thủy tinh Furin
      ctx.strokeStyle = "#7BA8CE"; ctx.lineWidth = 0.85;
      ctx.beginPath(); ctx.moveTo(27, -17); ctx.lineTo(27, -11); ctx.stroke();
      ctx.fillStyle = "rgba(220, 244, 255, 0.90)"; ctx.strokeStyle = "#6294BE"; ctx.lineWidth = 0.95;
      ctx.beginPath(); ctx.arc(27, -7.5, 4.4, Math.PI, 0); ctx.lineTo(31.4, -4.5); ctx.lineTo(22.6, -4.5); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#FFB4CC"; ctx.beginPath(); ctx.roundRect(25.2, -3.5, 3.6, 8.2, 1.0); ctx.fill();

      // Giỏ mây đầy đào chín bên gốc cây
      ctx.save(); ctx.translate(19, 1);
      drawSoftPeach(-4.5, -6, 0.56);
      drawSoftPeach(4.5, -5.5, 0.54);
      drawSoftPeach(0, -8, 0.60);
      ctx.fillStyle = "#D8A472"; ctx.beginPath(); ctx.roundRect(-10, -4.5, 20, 9.2, [2, 2, 5, 5]); ctx.fill(); strokeNagano(1.0);
      ctx.restore();
      ctx.restore();

      // HERO PHẢI: TẢNG ĐÁ PICNIC VEN SUỐI (ONIGIRI BO TRÒN, ĐÀO CHÍN, DANGO 3 MÀU & CHÉN TRÀ)
      const rmx = w - Math.max(76, Math.min(w * 0.18, 176));
      const rmy = fgHillM(rmx) + 1;
      ctx.save();
      ctx.translate(rmx, rmy);
      ctx.scale(1.08 * sc, 1.08 * sc);

      drawSmoothStone(0, 1, 34, 11.5, "#DCE8EE", "#B4C8D4", pencilSoft);
      drawSmoothStone(-27, 4.5, 11.5, 5.5, "#CEDDE4", "#A8BCC8", pencilSoft);

      ctx.fillStyle = "#FFFDF8"; ctx.beginPath(); ctx.roundRect(-21, -4.5, 42, 7.2, 3.2); ctx.fill(); strokeNagano(0.85, pencilSoft);

      ctx.save(); ctx.translate(-10, -8.5);
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.moveTo(0, -8.5); ctx.bezierCurveTo(6.5, -8.5, 9.5, 1.0, 8.2, 4.8);
      ctx.bezierCurveTo(6.8, 6.8, -6.8, 6.8, -8.2, 4.8); ctx.bezierCurveTo(-9.5, 1.0, -6.5, -8.5, 0, -8.5); ctx.closePath();
      ctx.fill(); strokeNagano(1.1);
      ctx.fillStyle = "#3E4742"; ctx.beginPath(); ctx.roundRect(-3.6, 0.6, 7.2, 5.4, 1.2); ctx.fill();
      ctx.restore();

      const drawSoftPeachR = (px0, py0, s0) => {
        ctx.save(); ctx.translate(px0, py0); ctx.scale(s0, s0);
        ctx.fillStyle = "#FAC0D0";
        ctx.beginPath();
        ctx.moveTo(0, -8); ctx.bezierCurveTo(10, -8.5, 10, 5.5, 0, 8.5); ctx.bezierCurveTo(-10, 5.5, -10, -8.5, 0, -8);
        ctx.fill(); strokeNagano(1.05);
        ctx.fillStyle = "rgba(255, 248, 250, 0.72)"; ctx.beginPath(); ctx.ellipse(-3, -2, 2.4, 3.4, -0.3, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#72B882"; ctx.beginPath(); ctx.ellipse(4.5, -8.2, 4.2, 2.0, -0.45, 0, Math.PI * 2); ctx.fill(); strokeNagano(0.95);
        ctx.restore();
      };
      drawSoftPeachR(6, -8.5, 0.92);

      ctx.save(); ctx.translate(19, -8); ctx.rotate(0.32);
      strokeSoftCurve(0, 7, 0, -10, pencil, 1.3, 0.1);
      [["#FFB8CE", -6.5], ["#FFFDF8", -2.2], ["#A8E0B4", 2.1]].forEach(([dc, dy]) => {
        ctx.fillStyle = dc; ctx.beginPath(); ctx.arc(0, dy, 2.6, 0, Math.PI * 2); ctx.fill(); strokeNagano(0.9);
      });
      ctx.restore();
      ctx.restore();

      // Cánh hoa đào rơi lưa thưa
      [[w * 0.28, fy * 0.44], [w * 0.37, fy * 0.58], [w * 0.49, fy * 0.38], [w * 0.63, fy * 0.48], [w * 0.75, fy * 0.42]].forEach(([px0, py0], idx) => {
        ctx.save(); ctx.translate(px0, py0); ctx.rotate(idx * 0.85 + 0.3);
        ctx.fillStyle = idx % 2 === 0 ? "rgba(250, 184, 206, 0.84)" : "rgba(255, 224, 236, 0.90)";
        ctx.beginPath(); ctx.ellipse(0, 0, 3.2, 1.7, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      });

      paintAuthenticPaperFinish(false);
    } else {
      // =====================================================================
      // 1. CHIIKAWA (light) — CON ĐƯỜNG LÀNG ĐỒNG CỎ & NHÀ SỮA CHUA MURI-YA DƯỚI TÁN SỒI
      //    Bố cục mở liền mạch (KHÔNG sông cắt ngang!):
      //    - Con đường đất uốn chữ S chạy từ xóm nhà xa trên đồi xuống qua hàng rào trắng giữa nhà Chiikawa & bảng Việc Làm
      //    - Ánh nắng chiều xiên loang bóng râm mây & tán cây trên đồng cỏ
      //    - Bên trái: Nhà trúng thưởng sữa chua Muri-ya có khói bếp, ghế gỗ nhỏ, hòm thư đỏ nép dưới cây sồi cổ thụ
      //    - Bên phải: Bảng tuyển việc làm (労働), biển chỉ đường làng, chĩa hồng Sasumata, túi gấu & giỏ nhổ cỏ (草むしり)
      // =====================================================================
      const skyG = ctx.createLinearGradient(0, 0, 0, fy);
      skyG.addColorStop(0, "#5F9FD6");
      skyG.addColorStop(0.36, "#9AD0F2");
      skyG.addColorStop(0.72, "#DFF1FC");
      skyG.addColorStop(1, "#FEF9E8");
      ctx.fillStyle = skyG;
      ctx.fillRect(0, 0, w, fy);

      const sunX = w * 0.78, sunY = fy * 0.16;
      const sunG = ctx.createRadialGradient(sunX, sunY, 6, sunX, sunY, Math.max(w * 0.50, 230));
      sunG.addColorStop(0, "rgba(255, 254, 236, 0.92)");
      sunG.addColorStop(0.38, "rgba(255, 238, 190, 0.38)");
      sunG.addColorStop(1, "rgba(255, 238, 190, 0)");
      ctx.fillStyle = sunG;
      ctx.fillRect(0, 0, w, fy);
      drawSoftSunbeams(sunX, sunY, [[w * 0.54, w * 0.18, 0.08], [w * 0.30, w * 0.16, 0.06]], "255, 250, 224");

      paintGouacheCloud(w * 0.22, fy * 0.19, 1.16 * sc, "rgba(255, 255, 252, 0.96)", "rgba(238, 246, 254, 0.86)", "rgba(164, 194, 226, 0.44)", 1);
      paintGouacheCloud(w * 0.80, fy * 0.22, 1.00 * sc, "rgba(255, 255, 252, 0.94)", "rgba(238, 246, 254, 0.84)", "rgba(164, 194, 226, 0.42)", -1);
      paintGouacheCloud(cx + w * 0.04, fy * 0.13, 0.66 * sc, "rgba(255, 255, 254, 0.88)", "rgba(242, 248, 255, 0.72)", "rgba(176, 204, 232, 0.32)", 1);

      // Lớp 2: Rặng núi xa lam-tím sương mờ + màn sương khí quyển
      const farMtnC = makeSmoothHill(0.55, 0.060, 2.1, 0.3, 0.025, 3.8, 1.2);
      const mtnCG = ctx.createLinearGradient(0, fy * 0.45, 0, fy * 0.74);
      mtnCG.addColorStop(0, "rgba(122, 162, 196, 0.76)");
      mtnCG.addColorStop(1, "rgba(172, 204, 224, 0.56)");
      fillSmoothHill(farMtnC, mtnCG, "rgba(255, 252, 236, 0.46)", 1.3);
      paintValleyMistBand(fy * 0.63, 20, "rgba(242, 248, 246, ALPHA)", 0.34);

      // Lớp 3: Đồi làng xa xanh cốm ấm + cụm 3 ngôi nhà nhỏ trong làng & rặng cây vẽ cọ CẮM CHẶT!
      const farHillC = makeSmoothHill(0.67, 0.042, 1.9, -0.4, 0.017, 3.4, 0.8);
      const fhCG = ctx.createLinearGradient(0, fy * 0.59, 0, fy * 0.84);
      fhCG.addColorStop(0, "#A0CA72");
      fhCG.addColorStop(1, "#80AC58");
      fillSmoothHill(farHillC, fhCG, "rgba(255, 252, 224, 0.54)", 1.5);

      const meadowTreePal = {
        deepShadow: "#46763C", midLeaf: "#669A50", sunlitLeaf: "#8EC266", rimLeaf: "#BEE288", trunkDark: "#684A36", trunkLit: "#8E684E"
      };

      // Cụm 3 ngôi nhà mái vòm pastel xa xa của xóm Chiikawa
      [[w * 0.52, 0.52, "#8EC4EC"], [w * 0.59, 0.46, "#F4B488"], [w * 0.65, 0.42, "#B4D89C"]].forEach(([vx, vs, vroof]) => {
        const vy = farHillC(vx) + 3;
        ctx.save(); ctx.translate(vx, vy); ctx.scale(vs * sc, vs * sc);
        ctx.fillStyle = "#FFF8EB"; ctx.beginPath(); ctx.roundRect(-14, -14, 28, 18, 4); ctx.fill(); strokeNagano(1.1, pencilSoft);
        ctx.fillStyle = vroof;
        ctx.beginPath(); ctx.moveTo(-18, -12); ctx.quadraticCurveTo(-17, -26, 0, -27); ctx.quadraticCurveTo(17, -26, 18, -12); ctx.closePath(); ctx.fill(); strokeNagano(1.1, pencilSoft);
        ctx.fillStyle = "#FFE89E"; ctx.beginPath(); ctx.arc(0, -5, 3.5, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      });

      [
        [0.06, 0.56, 0.04], [0.33, 0.60, -0.05], [0.46, 0.48, 0.03], [0.73, 0.62, -0.04], [0.91, 0.64, 0.05],
      ].forEach(([xf, s0, ln]) => {
        const tx = w * xf;
        paintStorybookTree(tx, farHillC(tx) + 4, s0 * sc, meadowTreePal, ln);
      });

      // Lớp 4: Đồi trung cảnh xanh cỏ đậm + CON ĐƯỜNG LÀNG UỐN CHỮ S từ đồi xa xuống tiền cảnh + hàng rào gỗ trắng!
      const midHillC = makeSmoothHill(0.79, 0.034, 1.7, 0.65, 0.015, 3.1, -0.3);
      const mhCG = ctx.createLinearGradient(0, fy * 0.72, 0, fy);
      mhCG.addColorStop(0, "#82B458");
      mhCG.addColorStop(1, "#629442");
      fillSmoothHill(midHillC, mhCG, "rgba(255, 250, 218, 0.50)", 1.6);

      // Mảng bóng râm mây mềm loang trên sườn đồi trung cảnh
      dabWatercolor(w * 0.24, midHillC(w * 0.24) + 22, w * 0.22, 18, "rgba(52, 86, 42, 0.14)", 2, -0.05);
      dabWatercolor(w * 0.76, midHillC(w * 0.76) + 24, w * 0.22, 18, "rgba(52, 86, 42, 0.14)", 2, 0.04);

      // Con đường đất làng uốn chữ S từ chân xóm xa (x=56% ở midHillC) vòng nhẹ sang trái rồi đổ ra giữa-phải sàn tủ!
      const roadTopY = midHillC(w * 0.56) + 1;
      const roadG = ctx.createLinearGradient(0, roadTopY, 0, h);
      roadG.addColorStop(0, "rgba(248, 234, 198, 0.82)");
      roadG.addColorStop(0.55, "rgba(242, 222, 178, 0.80)");
      roadG.addColorStop(1, "rgba(226, 202, 152, 0.78)");
      ctx.fillStyle = roadG;
      ctx.beginPath();
      ctx.moveTo(w * 0.55, roadTopY);
      ctx.bezierCurveTo(w * 0.52, (roadTopY + fy) * 0.48, w * 0.36, (roadTopY + fy) * 0.78, w * 0.37, fy - 4);
      ctx.lineTo(w * 0.51, fy - 4);
      ctx.bezierCurveTo(w * 0.48, (roadTopY + fy) * 0.76, w * 0.58, (roadTopY + fy) * 0.48, w * 0.575, roadTopY);
      ctx.closePath();
      ctx.fill();

      // Hàng rào gỗ trắng kem chạy uốn theo triền đồi bên trái con đường
      ctx.save();
      const fStart = w * 0.28, fEnd = w * 0.46;
      const fCount = Math.max(5, Math.round((fEnd - fStart) / 13));
      ctx.strokeStyle = pencilSoft; ctx.lineWidth = 2.6; ctx.lineCap = "round";
      ctx.beginPath();
      for (let i = 0; i <= fCount; i++) {
        const fx0 = fStart + (i / fCount) * (fEnd - fStart);
        const fy0 = midHillC(fx0) - 4;
        if (i === 0) ctx.moveTo(fx0, fy0); else ctx.lineTo(fx0, fy0);
      }
      ctx.stroke();
      ctx.strokeStyle = "#FFFBF0"; ctx.lineWidth = 1.4; ctx.stroke();
      for (let i = 0; i <= fCount; i++) {
        const fx0 = fStart + (i / fCount) * (fEnd - fStart);
        const fy0 = midHillC(fx0) + 4;
        ctx.fillStyle = "#FFFBF0"; ctx.beginPath(); ctx.roundRect(fx0 - 1.8, fy0 - 13, 3.6, 13.5, 1.8); ctx.fill(); strokeNagano(0.85, pencilSoft);
      }
      ctx.restore();

      // Biển chỉ đường gỗ nhỏ ven khúc cua con đường làng (x=61%)
      const sgX = w * 0.61, sgY = midHillC(sgX) + 12;
      ctx.save(); ctx.translate(sgX, sgY); ctx.scale(0.86 * sc, 0.86 * sc);
      ctx.fillStyle = "#B2845A"; ctx.beginPath(); ctx.roundRect(-1.8, -18, 3.6, 20, 1.2); ctx.fill(); strokeNagano(0.95);
      ctx.fillStyle = "#DFB384"; ctx.beginPath(); ctx.roundRect(-10, -16, 19, 5.2, 2.0); ctx.fill(); strokeNagano(0.9);
      ctx.fillStyle = "#CFA072"; ctx.beginPath(); ctx.roundRect(-7, -9.5, 16, 4.8, 1.8); ctx.fill(); strokeNagano(0.9);
      ctx.restore();

      paintPainterlyBush(w * 0.34, midHillC(w * 0.34) + 6, 0.90 * sc, "#46763C", "#669A50", "#92C66A", "#FFFDF6");
      paintPainterlyBush(w * 0.72, midHillC(w * 0.72) + 6, 0.94 * sc, "#46763C", "#669A50", "#92C66A", "#FFB8CC");

      // Lớp 5: Mặt cỏ tiền cảnh rich-tone xanh lá ấm nối mượt xuống sàn + nối liền đường đất làng!
      const fgHillC = makeSmoothHill(0.950, 0.020, 1.5, -0.2, 0.009, 2.9, 0.5);
      const flChi = ctx.createLinearGradient(0, fy - 24, 0, h);
      flChi.addColorStop(0, "#6BA04C");
      flChi.addColorStop(0.50, "#598E3E");
      flChi.addColorStop(1, "#477830");
      fillSmoothHill(fgHillC, flChi, null, 0, h + 2);
      dabWatercolor(w * 0.64, fy + fh * 0.44, w * 0.28, fh * 0.28, "rgba(255, 250, 212, 0.20)", 3, 0.04);
      dabWatercolor(w * 0.18, fy + fh * 0.50, w * 0.24, fh * 0.30, "rgba(44, 78, 34, 0.16)", 3, -0.04);

      // Đoạn tiếp nối con đường làng uốn xuống sàn tủ kính (nối liền khớp 100% tại x=37%..51%!)
      ctx.save();
      ctx.beginPath(); ctx.rect(0, fy - 20, w, fh + 22); ctx.clip();
      ctx.fillStyle = "rgba(244, 226, 184, 0.76)";
      const rTopY2 = fgHillC(w * 0.44) - 2;
      ctx.beginPath();
      ctx.moveTo(w * 0.37, rTopY2);
      ctx.quadraticCurveTo(w * 0.39, fy + fh * 0.46, w * 0.30, h + 4);
      ctx.lineTo(w * 0.64, h + 4);
      ctx.quadraticCurveTo(w * 0.55, fy + fh * 0.46, w * 0.51, rTopY2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(198, 174, 124, 0.38)"; ctx.lineWidth = 2.0; ctx.stroke();

      // Đá bước & sỏi tròn ven đường làng
      [[w * 0.36, fy + fh * 0.36, 7.6, 3.1], [w * 0.45, fy + fh * 0.62, 8.6, 3.4], [w * 0.56, fy + fh * 0.48, 7.2, 3.0], [w * 0.16, fy + fh * 0.54, 6.2, 2.6], [w * 0.84, fy + fh * 0.52, 6.6, 2.8]].forEach(([px, py, rx0, ry0]) => {
        drawSmoothStone(px, py, rx0, ry0, "#FAF4E4", "#DECFA8", "rgba(112,92,68,0.34)");
      });
      [0.05, 0.13, 0.25, 0.68, 0.79, 0.92].forEach((xf, idx) => {
        drawSoftGrassTuft(w * xf, fy + fh * (0.32 + (idx % 3) * 0.22), 0.96 + (idx % 2) * 0.16, "#4A7C34", "#86BC5E");
      });
      [[0.09, 0.56], [0.21, 0.40], [0.71, 0.64], [0.87, 0.44]].forEach(([xf, yf], idx) => {
        drawWildflower(w * xf, fy + fh * yf, 0.88, idx % 2 === 0 ? "#FFFFFF" : "#FFE6EE", "#F4C844");
      });
      ctx.restore();

      // HERO TRÁI: CÂY SỒI CỔ THỤ TỎA BÓNG MÁT + NGÔI NHÀ TRÚNG THƯỞNG SỮA CHUA MURI-YA CỦA CHIIKAWA
      const hx = Math.max(78, Math.min(w * 0.20, 186));
      const hy = fgHillC(hx) + 1;
      paintStorybookTree(hx - 24 * sc, hy + 2, 1.08 * sc, meadowTreePal, -0.04);

      ctx.save();
      ctx.translate(hx + 6 * sc, hy);
      ctx.scale(1.12 * sc, 1.12 * sc);

      ctx.fillStyle = "rgba(44, 72, 32, 0.26)";
      ctx.beginPath(); ctx.ellipse(2, 4, 36, 7.8, 0, 0, Math.PI * 2); ctx.fill();

      // Ống khói & làn khói tròn mềm
      ctx.fillStyle = "#E8BA92"; ctx.beginPath(); ctx.roundRect(12, -46, 8, 15, 2.2); ctx.fill(); strokeNagano(1.1);
      ctx.fillStyle = "rgba(255, 255, 255, 0.86)";
      ctx.beginPath(); ctx.arc(17, -53, 3.4, 0, Math.PI * 2); ctx.arc(22, -60, 4.4, 0, Math.PI * 2); ctx.arc(28, -67, 3.6, 0, Math.PI * 2); ctx.fill();

      // Thân nhà hộp tròn mềm trắng kem
      ctx.fillStyle = "#FFFDF6";
      ctx.beginPath(); ctx.roundRect(-24, -28, 48, 31, [6, 6, 5, 5]); ctx.fill();
      ctx.fillStyle = "rgba(206, 188, 164, 0.34)";
      ctx.beginPath(); ctx.roundRect(13, -27, 11, 29, [0, 5, 4, 0]); ctx.fill();
      ctx.beginPath(); ctx.roundRect(-24, -28, 48, 31, [6, 6, 5, 5]); strokeNagano(1.2);

      // Mái vòm đỏ hồng dâu pastel + diềm kem bo tròn
      const roofG = ctx.createLinearGradient(-28, -46, 28, -26);
      roofG.addColorStop(0, "#F2A6AA");
      roofG.addColorStop(0.65, "#E48E94");
      roofG.addColorStop(1, "#C8727A");
      ctx.fillStyle = roofG;
      ctx.beginPath(); ctx.moveTo(-29, -26); ctx.quadraticCurveTo(-28, -46, 0, -48); ctx.quadraticCurveTo(28, -46, 29, -26); ctx.closePath();
      ctx.fill(); strokeNagano(1.2);
      ctx.fillStyle = "#FFF9EC"; ctx.beginPath(); ctx.roundRect(-29.5, -28.5, 59, 4.8, 2.4); ctx.fill(); strokeNagano(1.1);

      // Cửa gỗ vòm & cửa sổ tròn ấm sáng có bồn hoa
      ctx.fillStyle = "#D29B6C"; ctx.beginPath(); ctx.roundRect(-14, -14, 13, 17, [6.5, 6.5, 1.5, 1.5]); ctx.fill(); strokeNagano(1.1);
      ctx.fillStyle = "#FBE28A"; ctx.beginPath(); ctx.arc(-4.2, -5.2, 1.3, 0, Math.PI * 2); ctx.fill();

      const wGlow = ctx.createRadialGradient(10.5, -13.5, 1, 10.5, -13.5, 12);
      wGlow.addColorStop(0, "rgba(255, 242, 176, 0.72)"); wGlow.addColorStop(1, "rgba(255, 232, 148, 0)");
      ctx.fillStyle = wGlow; ctx.beginPath(); ctx.arc(10.5, -13.5, 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#FFF3BE"; ctx.beginPath(); ctx.arc(10.5, -13.5, 5.4, 0, Math.PI * 2); ctx.fill(); strokeNagano(1.05);
      ctx.strokeStyle = pencil; ctx.lineWidth = 0.85;
      ctx.beginPath(); ctx.moveTo(10.5, -18.8); ctx.lineTo(10.5, -8.2); ctx.moveTo(5.2, -13.5); ctx.lineTo(15.8, -13.5); ctx.stroke();

      // Hòm thư nhỏ & nấm đỏ bên chân nhà
      ctx.fillStyle = "#B68862"; ctx.beginPath(); ctx.roundRect(28, -10, 2.6, 12.5, 1.2); ctx.fill();
      ctx.fillStyle = "#EC9AA0"; ctx.beginPath(); ctx.roundRect(25.5, -15, 7.8, 5.6, [2.8, 2.8, 1.4, 1.4]); ctx.fill(); strokeNagano(1.0);
      drawSoftMushroom(-28, 3, 0.78, "#F28BA4");
      ctx.restore();

      // HERO PHẢI: BẢNG TUYỂN VIỆC LÀM (労働) + CHĨA HỒNG SASUMATA + TÚI GẤU + GIỎ NHỔ CỎ (草むしり)!
      const bx = w - Math.max(78, Math.min(w * 0.19, 182));
      const by = fgHillC(bx) + 1;
      ctx.save();
      ctx.translate(bx, by);
      ctx.scale(1.08 * sc, 1.08 * sc);

      ctx.fillStyle = "rgba(44, 72, 32, 0.26)";
      ctx.beginPath(); ctx.ellipse(2, 4, 34, 7.2, 0, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = "#BA8C62";
      ctx.beginPath(); ctx.roundRect(-16, -24, 4.8, 28, 2.0); ctx.fill(); strokeNagano(1.1);
      ctx.beginPath(); ctx.roundRect(11.2, -24, 4.8, 28, 2.0); ctx.fill(); strokeNagano(1.1);

      ctx.fillStyle = "#CFA074"; ctx.beginPath(); ctx.roundRect(-24, -42, 48, 26, 4.0); ctx.fill(); strokeNagano(1.15);
      ctx.fillStyle = "#B07E52";
      ctx.beginPath();
      ctx.moveTo(-27, -40); ctx.quadraticCurveTo(0, -51, 27, -40);
      ctx.quadraticCurveTo(28.5, -38.5, 26, -37.5); ctx.quadraticCurveTo(0, -45.5, -26, -37.5);
      ctx.quadraticCurveTo(-28.5, -38.5, -27, -40); ctx.closePath();
      ctx.fill(); strokeNagano(1.1);

      [
        [-19, -37, 11, 14, "#FFFDF7", -0.05],
        [-5.5, -36, 11, 13.5, "#FFF0F3", 0.04],
        [8, -37.5, 11, 13, "#EDF7FF", -0.03],
      ].forEach(([px0, py0, pw0, ph0, pcol, rot]) => {
        ctx.save();
        ctx.translate(px0 + pw0 * 0.5, py0 + ph0 * 0.5); ctx.rotate(rot);
        ctx.fillStyle = pcol; ctx.beginPath(); ctx.roundRect(-pw0 * 0.5, -ph0 * 0.5, pw0, ph0, 1.8); ctx.fill(); strokeNagano(0.85, pencilSoft);
        ctx.fillStyle = "#EB8494"; ctx.beginPath(); ctx.arc(0, -ph0 * 0.5 + 2.2, 1.15, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "rgba(116, 92, 78, 0.44)"; ctx.lineWidth = 0.8; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(-3.0, -1.8); ctx.lineTo(3.0, -1.8); ctx.moveTo(-3.0, 1.0); ctx.lineTo(2.2, 1.0); ctx.moveTo(-3.0, 3.8); ctx.lineTo(2.8, 3.8); ctx.stroke();
        ctx.restore();
      });

      drawSasumata(-28, -8, 0.84, -0.20, "#F6A6BC", "#FFD0DE");

      // Giỏ mây nhổ cỏ (草むしり) đầy cỏ ba lá & hoa nhỏ bên trái chân bảng
      ctx.save(); ctx.translate(-17, 2);
      ctx.fillStyle = "#76B658";
      ctx.beginPath(); ctx.arc(-3, -5, 3.8, 0, Math.PI * 2); ctx.arc(3, -4.5, 3.4, 0, Math.PI * 2); ctx.arc(0, -6.5, 3.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#FBE26C"; ctx.beginPath(); ctx.arc(1.5, -7.2, 1.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#D4A06E"; ctx.beginPath(); ctx.roundRect(-7.5, -3.5, 15, 7.2, [1.8, 1.8, 4.2, 4.2]); ctx.fill(); strokeNagano(0.95);
      ctx.restore();

      // Túi gấu hồng (Kuma Pochette) bên phải cột bảng
      ctx.save(); ctx.translate(22, 0.5);
      ctx.fillStyle = "#F4A4B8";
      ctx.beginPath(); ctx.arc(-3.5, -4.5, 2.0, 0, Math.PI * 2); ctx.arc(3.5, -4.5, 2.0, 0, Math.PI * 2); ctx.fill(); strokeNagano(1.0);
      ctx.beginPath(); ctx.ellipse(0, -1, 5.4, 4.5, 0, 0, Math.PI * 2); ctx.fill(); strokeNagano(1.0);
      ctx.fillStyle = "#6B5246"; ctx.beginPath(); ctx.arc(-1.8, -1.6, 0.75, 0, Math.PI * 2); ctx.arc(1.8, -1.6, 0.75, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.restore();

      paintAuthenticPaperFinish(false);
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

const CHIIKAWA_CABINET_BG_MAP = {
  light: "./chiikawa-bg-light.webp?v=141",
  sand: "./chiikawa-bg-sand.webp?v=141",
  ice: "./chiikawa-bg-ice.webp?v=141",
  dark: "./chiikawa-bg-dark.webp?v=141",
  midnight: "./chiikawa-bg-dark.webp?v=141",
};

function getChiikawaCabinetBgUrl(themeId) {
  return CHIIKAWA_CABINET_BG_MAP[themeId] || CHIIKAWA_CABINET_BG_MAP.light;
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

  if (surfId === "chiikawa") {
    const assetUrl = getChiikawaCabinetBgUrl(themeId);
    const sig = `chiikawa_webp_${themeId}_v141`;
    if (img.dataset.bgSig === sig && img.getAttribute("src")) return;
    img.dataset.bgSig = sig;
    img.onerror = () => {
      img.onerror = null;
      img.style.opacity = "1";
      img.src = buildCabinetStaticBgUrl(themeId, sw, sh, surfId);
    };
    const hadSrc = Boolean(img.getAttribute("src"));
    if (hadSrc) {
      img.style.opacity = "0";
      img.onload = () => {
        img.onload = null;
        img.style.opacity = "1";
      };
    } else {
      img.style.opacity = "1";
    }
    img.src = assetUrl;
    if (img.complete && img.naturalWidth > 0) {
      img.style.opacity = "1";
    }
    return;
  }

  img.onerror = null;
  img.onload = null;
  img.style.opacity = "";
  const rawDpr = typeof window !== "undefined" ? (window.devicePixelRatio || 2) : 2;
  const bgDpr = Math.min(3, Math.max(2, Number(rawDpr) || 2)).toFixed(2);
  const { w, h } = getCabinetBgDims(sw, sh);
  const sig = `${surfId}_${themeId}_${w}x${h}@${bgDpr}`;
  if (img.dataset.bgSig === sig && img.getAttribute("src")) return;
  img.dataset.bgSig = sig;
  img.src = buildCabinetStaticBgUrl(themeId, sw, sh, surfId);
}
/* tusach-cabinet-scenes-v141 */
