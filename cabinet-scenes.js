/* cabinet-scenes.js — Vẽ nền 3D Tủ kính (Classic, Manga, Star Wars, Harry Potter, LOTR, Chiikawa) */
"use strict";

const _cabBgCache = new Map();
const MAX_CAB_BG_CACHE = 8;

function _storeCabinetBgCache(cacheKey, canvas) {
  const rawUrl = typeof encodeCanvasOptimal === "function"
    ? encodeCanvasOptimal(canvas, 0.90)
    : canvas.toDataURL("image/jpeg", 0.90);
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
  const w = Math.max(320, Math.min(1280, Math.round(rawW / 16) * 16));
  const h = Math.max(340, Math.min(560, Math.round(rawH / 16) * 16));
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
  const isPcCab = typeof IS_IOS_SAFARI_ENV !== "undefined" ? !IS_IOS_SAFARI_ENV : (typeof window !== "undefined" && window.innerWidth >= 680);
  const bgDpr = isPcCab ? Math.min(2.5, Math.max(2, rawDpr)) : Math.min(2, Math.max(1, Math.round(rawDpr)));
  const cacheKey = `${surf}_${key}_${w}x${h}@${bgDpr}`;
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
  // 0C. PHONG CÁCH TRUNG ĐỊA — ARGONATH (PILLARS OF THE KINGS · MORDOR · ANDUIN · RIVENDELL)
  // =========================================================================
  if (surf === "lotr") {
    const cx = w * 0.5;

    // Bảng màu 4 cấp chiaroscuro (kiểu poster khắc đá screenprint cực sắc nét!)
    // Giấy ấm: chuẩn tông Poster Argonath gốc (Trời xanh cổ vịt mờ sương · Đá vôi vàng kem · Bóng mực rêu đậm)
    // Đèn bàn: Mordor (Núi lửa Mount Doom phun trào giữa hẻm · Đá obsidian · Ánh lửa hắt cam rực)
    // Xanh đêm: Rivendell (Đêm trăng bạc & 7 ngôi sao Gondor · Đá hoa cương xanh bạc)
    const pal = isDark
      ? {
          sky0: "#070405", sky1: "#1D0C0A", sky2: "#521A0D", sky3: "#9B3412", sky4: "#D4581C",
          farMt: "rgba(34, 14, 10, 0.72)", midMt: "rgba(22, 10, 8, 0.88)",
          vInk: "#090606", vDark: "#211614", vMid: "#432B23", vHi: "#864C34", vSpec: "#F29C4B",
          rim: "rgba(255, 162, 68, 0.88)", mist: "rgba(255, 114, 42, 0.30)",
          fl0: "#170907", fl1: "#2A100A", fl2: "#0E0504",
          rvEdge: "rgba(232, 72, 18, 0.52)", rvCore: "rgba(255, 224, 112, 0.92)",
          ripple: "rgba(255, 232, 148, 0.52)", grain: "rgba(255, 170, 96, 0.05)",
        }
      : isMid
      ? {
          sky0: "#030814", sky1: "#0B1730", sky2: "#183058", sky3: "#2E5488", sky4: "#668BB8",
          farMt: "rgba(20, 42, 76, 0.58)", midMt: "rgba(12, 26, 52, 0.80)",
          vInk: "#060C18", vDark: "#152540", vMid: "#334E78", vHi: "#7B9EC8", vSpec: "#CFE6FF",
          rim: "rgba(222, 242, 255, 0.84)", mist: "rgba(176, 218, 255, 0.28)",
          fl0: "#081428", fl1: "#13294B", fl2: "#050D1C",
          rvEdge: "rgba(140, 196, 252, 0.34)", rvCore: "rgba(238, 249, 255, 0.84)",
          ripple: "rgba(228, 244, 255, 0.44)", grain: "rgba(216, 238, 255, 0.045)",
        }
      : {
          sky0: "#5C898C", sky1: "#7EA39E", sky2: "#B2BBA2", sky3: "#D8CCA4", sky4: "#EEE1B8",
          farMt: "rgba(116, 134, 122, 0.42)", midMt: "rgba(68, 86, 76, 0.56)",
          vInk: "#131916", vDark: "#38433B", vMid: "#7E836E", vHi: "#C8C19F", vSpec: "#EAE2BE",
          rim: "rgba(250, 243, 212, 0.82)", mist: "rgba(236, 228, 194, 0.42)",
          fl0: "#243836", fl1: "#3E5B56", fl2: "#152321",
          rvEdge: "rgba(196, 206, 178, 0.40)", rvCore: "rgba(246, 238, 204, 0.88)",
          ripple: "rgba(244, 238, 212, 0.48)", grain: "rgba(30, 36, 28, 0.045)",
        };

    // 1. BẦU TRỜI HẺM SÔNG ANDUIN / MORDOR / RIVENDELL
    const skyG = ctx.createLinearGradient(0, 0, 0, fy);
    skyG.addColorStop(0, pal.sky0);
    skyG.addColorStop(0.28, pal.sky1);
    skyG.addColorStop(0.58, pal.sky2);
    skyG.addColorStop(0.84, pal.sky3);
    skyG.addColorStop(1, pal.sky4);
    ctx.fillStyle = skyG;
    ctx.fillRect(0, 0, w, fy);

    // Mây nhẹ / Sao trời + Chòm 7 sao Gondor / Mây tro Mordor
    if (isMid) {
      let seed = 0x4152474f;
      for (let i = 0; i < 72; i++) {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        const sx = ((seed % 1000) / 1000) * w;
        seed = (seed * 1664525 + 1013904223) >>> 0;
        const sy = 10 + ((seed % 1000) / 1000) * (fy * 0.56);
        const sr = i % 9 === 0 ? 1.45 : i % 3 === 0 ? 0.9 : 0.55;
        ctx.fillStyle = i % 9 === 0 ? "rgba(244,250,255,0.92)" : "rgba(196,226,255,0.55)";
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }
      const starArcR = Math.min(w * 0.14, 56);
      const starArcY = fy * 0.28;
      for (let k = -3; k <= 3; k++) {
        const ang = -Math.PI * 0.5 + k * 0.34;
        const sx = cx + Math.cos(ang) * starArcR;
        const sy = starArcY + Math.sin(ang) * (starArcR * 0.5) + 14;
        ctx.fillStyle = "#F2F8FF";
        ctx.beginPath();
        ctx.arc(sx, sy, k === 0 ? 1.8 : 1.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(192, 228, 255, 0.72)";
        ctx.lineWidth = 0.65;
        ctx.beginPath();
        ctx.moveTo(sx - 3, sy); ctx.lineTo(sx + 3, sy);
        ctx.moveTo(sx, sy - 3); ctx.lineTo(sx, sy + 3);
        ctx.stroke();
      }
      // Trăng lưỡi liềm bạc Rivendell / Lothlórien lơ lửng trên bầu trời sao
      const moonX = cx + Math.min(w * 0.16, 62);
      const moonY = fy * 0.19;
      const moonHalo = ctx.createRadialGradient(moonX, moonY, 2, moonX, moonY, 26);
      moonHalo.addColorStop(0, "rgba(235, 248, 255, 0.42)");
      moonHalo.addColorStop(0.5, "rgba(154, 212, 255, 0.14)");
      moonHalo.addColorStop(1, "rgba(154, 212, 255, 0)");
      ctx.fillStyle = moonHalo;
      ctx.beginPath();
      ctx.arc(moonX, moonY, 26, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(moonX, moonY);
      ctx.rotate(-0.38);
      ctx.fillStyle = "#F0F8FF";
      ctx.beginPath();
      ctx.arc(0, 0, 7.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.sky1;
      ctx.beginPath();
      ctx.arc(3.1, -1.6, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (isDark) {
      [
        { x: cx - w * 0.14, y: fy * 0.16, r: w * 0.26, a: 0.52 },
        { x: cx + w * 0.15, y: fy * 0.19, r: w * 0.24, a: 0.46 },
        { x: cx, y: fy * 0.10, r: w * 0.32, a: 0.60 },
      ].forEach((cl) => {
        const cg = ctx.createRadialGradient(cl.x, cl.y, 6, cl.x, cl.y, cl.r);
        cg.addColorStop(0, `rgba(18, 8, 8, ${cl.a})`);
        cg.addColorStop(0.65, `rgba(34, 12, 10, ${(cl.a * 0.48).toFixed(2)})`);
        cg.addColorStop(1, "rgba(34, 12, 10, 0)");
        ctx.fillStyle = cg;
        ctx.fillRect(0, 0, w, fy * 0.56);
      });
    } else {
      // Dải mây hoàng hôn ngang mảnh nhẹ & tia nắng chiều hắt qua khe hẻm Anduin
      ctx.fillStyle = "rgba(246, 238, 206, 0.26)";
      ctx.beginPath();
      ctx.ellipse(cx + w * 0.04, fy * 0.56, w * 0.32, 12, -0.03, 0, Math.PI * 2);
      ctx.ellipse(cx - w * 0.08, fy * 0.44, w * 0.22, 8, 0.02, 0, Math.PI * 2);
      ctx.fill();
    }

    // Luồng tia sáng điện ảnh (Volumetric Sunbeams / Firelight Shafts) xuyên xuống hẻm sông Anduin!
    ctx.save();
    [-0.12, 0.02, 0.14].forEach((off, bIdx) => {
      const topX = cx + w * off;
      const botX = cx + w * (off * 1.9 + 0.04);
      const halfW = (bIdx === 1 ? 26 : 16) * (w > 540 ? 1.4 : 1);
      const beamG = ctx.createLinearGradient(topX, fy * 0.12, botX, fy);
      if (isDark) {
        beamG.addColorStop(0, "rgba(255, 118, 36, 0)");
        beamG.addColorStop(0.45, "rgba(255, 128, 44, 0.08)");
        beamG.addColorStop(1, "rgba(255, 166, 72, 0.18)");
      } else if (isMid) {
        beamG.addColorStop(0, "rgba(180, 224, 255, 0)");
        beamG.addColorStop(0.45, "rgba(196, 232, 255, 0.07)");
        beamG.addColorStop(1, "rgba(222, 244, 255, 0.15)");
      } else {
        beamG.addColorStop(0, "rgba(255, 246, 206, 0)");
        beamG.addColorStop(0.45, "rgba(255, 244, 198, 0.11)");
        beamG.addColorStop(1, "rgba(255, 248, 214, 0.24)");
      }
      ctx.fillStyle = beamG;
      ctx.beginPath();
      ctx.moveTo(topX - halfW * 0.35, fy * 0.12);
      ctx.lineTo(topX + halfW * 0.35, fy * 0.12);
      ctx.lineTo(botX + halfW, fy);
      ctx.lineTo(botX - halfW, fy);
      ctx.closePath();
      ctx.fill();
    });
    ctx.restore();

    // 2. DÃY NÚI MỜ SƯƠNG PHÍA XA TRONG KHE HẺM (HOẶC MOUNT DOOM Ở MORDOR)
    if (isDark) {
      const peakY = fy * 0.40;
      const peakW = Math.min(w * 0.28, 148);
      // Cột khói tro bốc từ đỉnh Mount Doom
      [
        { x: cx, y: fy * 0.33, r: 24, a: 0.65 },
        { x: cx - 7, y: fy * 0.24, r: 32, a: 0.52 },
        { x: cx + 9, y: fy * 0.15, r: 40, a: 0.38 },
      ].forEach((p) => {
        const pg = ctx.createRadialGradient(p.x, p.y, 3, p.x, p.y, p.r);
        pg.addColorStop(0, `rgba(20, 9, 8, ${p.a})`);
        pg.addColorStop(1, "rgba(20, 9, 8, 0)");
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      });

      const mtG = ctx.createLinearGradient(cx, peakY, cx, fy);
      mtG.addColorStop(0, "#2E150F");
      mtG.addColorStop(0.5, "#1A0D0B");
      mtG.addColorStop(1, "#0E0706");
      ctx.fillStyle = mtG;
      ctx.beginPath();
      ctx.moveTo(cx - peakW, fy);
      ctx.lineTo(cx - peakW * 0.42, fy * 0.62);
      ctx.lineTo(cx - 11, peakY + 4);
      ctx.lineTo(cx - 5, peakY);
      ctx.lineTo(cx + 6, peakY + 1.5);
      ctx.lineTo(cx + 13, peakY + 5);
      ctx.lineTo(cx + peakW * 0.44, fy * 0.64);
      ctx.lineTo(cx + peakW, fy);
      ctx.closePath();
      ctx.fill();

      const craterG = ctx.createRadialGradient(cx + 1, peakY + 2, 2, cx + 1, peakY + 2, 28);
      craterG.addColorStop(0, "rgba(255, 248, 196, 0.98)");
      craterG.addColorStop(0.32, "rgba(255, 138, 42, 0.82)");
      craterG.addColorStop(0.68, "rgba(228, 64, 16, 0.30)");
      craterG.addColorStop(1, "rgba(228, 64, 16, 0)");
      ctx.fillStyle = craterG;
      ctx.beginPath();
      ctx.arc(cx + 1, peakY + 2, 28, 0, Math.PI * 2);
      ctx.fill();

      // Con Mắt Rực Lửa (Eye of Sauron) thu nhỏ lơ lửng trên đỉnh Barad-dûr phía xa
      const eyeY = peakY - 18;
      const eyeGlow = ctx.createRadialGradient(cx, eyeY, 1, cx, eyeY, 16);
      eyeGlow.addColorStop(0, "rgba(255, 232, 132, 0.92)");
      eyeGlow.addColorStop(0.45, "rgba(255, 98, 22, 0.45)");
      eyeGlow.addColorStop(1, "rgba(255, 64, 12, 0)");
      ctx.fillStyle = eyeGlow;
      ctx.beginPath();
      ctx.ellipse(cx, eyeY, 16, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#FF9A2E";
      ctx.beginPath();
      ctx.moveTo(cx - 7.5, eyeY);
      ctx.quadraticCurveTo(cx, eyeY - 4.4, cx + 7.5, eyeY);
      ctx.quadraticCurveTo(cx, eyeY + 4.4, cx - 7.5, eyeY);
      ctx.fill();
      ctx.fillStyle = "#160705";
      ctx.beginPath();
      ctx.ellipse(cx, eyeY, 1.05, 3.3, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.lineCap = "round";
      ctx.strokeStyle = "rgba(255, 108, 28, 0.78)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx - 1, peakY + 4);
      ctx.quadraticCurveTo(cx - 9, peakY + 24, cx - 16, peakY + 56);
      ctx.moveTo(cx + 3, peakY + 4);
      ctx.quadraticCurveTo(cx + 8, peakY + 26, cx + 14, peakY + 62);
      ctx.stroke();
    } else {
      // Sườn núi xa mờ sương trong khe sông Anduin y như poster gốc
      ctx.fillStyle = pal.farMt;
      ctx.beginPath();
      ctx.moveTo(w * 0.16, fy);
      ctx.lineTo(w * 0.34, fy * 0.60);
      ctx.lineTo(w * 0.48, fy * 0.72);
      ctx.lineTo(w * 0.66, fy * 0.56);
      ctx.lineTo(w * 0.86, fy);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = pal.midMt;
      ctx.beginPath();
      ctx.moveTo(w * 0.24, fy);
      ctx.lineTo(w * 0.42, fy * 0.72);
      ctx.lineTo(cx, fy * 0.82);
      ctx.lineTo(w * 0.64, fy * 0.68);
      ctx.lineTo(w * 0.82, fy);
      ctx.closePath();
      ctx.fill();
    }

    // Luồng sáng hẻm núi từ chân trời giữa 2 tượng
    const glowG = ctx.createRadialGradient(cx, fy * 0.78, 8, cx, fy * 0.72, Math.min(w * 0.36, 175));
    glowG.addColorStop(0, pal.mist);
    glowG.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glowG;
    ctx.fillRect(0, fy * 0.2, w, fy * 0.8);

    // 3. HAI BỨC TƯỢNG ARGONATH ĐỐI DIỆN THẲNG NGƯỜI XEM — GIƠ TAY TRÁI RA TRƯỚC ("DỪNG BƯỚC!")
    // Bám sát thần thái poster bản gốc:
    // - Cả 2 tượng quay mặt thẳng (hơi chếch 3/4) nhìn xuống dòng sông & người xem
    // - Đều giơ bàn tay mở thẳng đứng CAO HƠN ĐỈNH MŨ, lòng bàn tay hướng thẳng ra trước, ống tay áo choàng rủ dọc đồ sộ như cột đá!
    // - Mũ giáp Gondor có cánh ôm gọn 2 bên, hốc mắt đổ bóng đen sâu uy nghiêm, sống mũi & cằm/râu bắt sáng sắc nét
    // - Tượng trái (gần hơn, oai vệ): thân giáp thắt lưng + vách đá tiền cảnh tối cắt chéo tạo chiều sâu
    // - Tượng phải (xa hơn nhẹ, có râu dài): tay phải nắm chặt chuôi trường kiếm dựng thẳng ngay trước ngực!
    const drawFrontArgonathKing = (cfg) => {
      const { x, baseY, sc, isBearded, hasSword, hasForeCliff, armOnRight } = cfg;
      // armOnRight = true: tay giơ lên nằm ở bên +X (y hệt cả 2 tượng trong poster gốc!)
      // litDir: hướng nguồn sáng chính (từ khe sông trung tâm hắt lên tượng!)
      const s = sc;
      const litSide = x < cx ? 1 : -1;

      ctx.save();
      ctx.translate(x, baseY);
      ctx.scale(s, s);

      // 3A. Chấn đá & vách núi tự nhiên đỡ dưới chân tượng (liền khối núi đá!)
      ctx.fillStyle = pal.vDark;
      ctx.beginPath();
      ctx.moveTo(-58, 6);
      ctx.lineTo(-52, -32);
      ctx.lineTo(-34, -44);
      ctx.lineTo(32, -40);
      ctx.lineTo(44, -18);
      ctx.lineTo(52, 6);
      ctx.closePath();
      ctx.fill();

      // Mặt đá sáng trên bệ phía hướng sông
      ctx.fillStyle = pal.vMid;
      ctx.beginPath();
      ctx.moveTo(litSide > 0 ? 4 : -48, -40);
      ctx.lineTo(litSide > 0 ? 32 : -12, -38);
      ctx.lineTo(litSide > 0 ? 44 : -6, -16);
      ctx.lineTo(litSide > 0 ? 50 : -52, 6);
      ctx.lineTo(litSide > 0 ? 12 : -22, 6);
      ctx.closePath();
      ctx.fill();

      // 3B. THÂN TƯỢNG ĐỒ SỘ CHẠM KHẮC TỪ ĐÁ (y = -18 lên tới vai -180)
      const torsoG = ctx.createLinearGradient(litSide > 0 ? -42 : 42, -160, litSide > 0 ? 34 : -34, -30);
      torsoG.addColorStop(0, pal.vInk);
      torsoG.addColorStop(0.28, pal.vDark);
      torsoG.addColorStop(0.66, pal.vMid);
      torsoG.addColorStop(1, pal.vHi);

      // Khối thân + áo choàng chính (hình trụ hùng vĩ hơi thuôn lên vai)
      ctx.fillStyle = torsoG;
      ctx.beginPath();
      ctx.moveTo(-36, -16);
      ctx.lineTo(-38, -124);
      ctx.quadraticCurveTo(-36, -162, -20, -178);
      ctx.lineTo(22, -178);
      ctx.quadraticCurveTo(36, -162, 34, -118);
      ctx.lineTo(32, -16);
      ctx.closePath();
      ctx.fill();

      // Bàn chân đá đặt trên bệ đá sát mép sông (như tượng trái trong poster!)
      if (!hasSword) {
        ctx.fillStyle = pal.vMid;
        ctx.beginPath();
        ctx.moveTo(6, -18);
        ctx.lineTo(26, -18);
        ctx.quadraticCurveTo(34, -10, 32, -2);
        ctx.lineTo(6, -2);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = pal.vInk;
        ctx.fillRect(6, -5, 26, 3);
      }

      // 3C. ÁO GIÁP NGỰC, THẮT LƯNG & NẾP ÁO DỌC CHẠM KHẮC CHIAROSCURO
      if (!hasSword) {
        // Tượng trái: ngực giáp sáng nổi rõ + đai thắt lưng vuông có khóa giữa
        const chestG = ctx.createLinearGradient(-26, -168, 8, -108);
        chestG.addColorStop(0, pal.vHi);
        chestG.addColorStop(0.55, pal.vMid);
        chestG.addColorStop(1, pal.vDark);
        ctx.fillStyle = chestG;
        ctx.beginPath();
        ctx.moveTo(-24, -166);
        ctx.quadraticCurveTo(-8, -174, 8, -164);
        ctx.lineTo(4, -116);
        ctx.lineTo(-24, -116);
        ctx.closePath();
        ctx.fill();

        // Viền cổ áo giáp chữ V
        ctx.strokeStyle = pal.vDark;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-22, -162);
        ctx.quadraticCurveTo(-8, -154, 6, -162);
        ctx.stroke();

        // Thắt lưng đá bản lớn & khóa thắt lưng
        ctx.fillStyle = pal.vMid;
        ctx.fillRect(-26, -118, 30, 8.5);
        ctx.fillStyle = pal.vInk;
        ctx.fillRect(-26, -110.5, 30, 2.2);
        ctx.fillStyle = pal.vSpec;
        ctx.fillRect(-17, -117.5, 8.5, 7);
        ctx.strokeStyle = pal.vInk;
        ctx.lineWidth = 1.2;
        ctx.strokeRect(-17, -117.5, 8.5, 7);

        // Nếp váy giáp trước đùi
        ctx.fillStyle = pal.vHi;
        ctx.beginPath();
        ctx.moveTo(-23, -108);
        ctx.lineTo(0, -108);
        ctx.lineTo(-4, -52);
        ctx.lineTo(-24, -64);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = pal.vDark;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-12, -106); ctx.lineTo(-14, -58);
        ctx.moveTo(-4, -106); ctx.lineTo(-6, -54);
        ctx.stroke();
      } else {
        // Tượng phải: các nếp áo choàng dọc khắc sâu chạy thẳng từ ngực xuống chân đá
        const robeCols = [-32, -24, -16, -8, 0, 8];
        robeCols.forEach((rx, idx) => {
          ctx.fillStyle = idx % 2 === 0 ? pal.vHi : pal.vMid;
          ctx.fillRect(rx, -148, 5.5, 128);
          ctx.fillStyle = pal.vInk;
          ctx.globalAlpha = 0.68;
          ctx.fillRect(rx + 5.2, -148, 2.2, 128);
          ctx.globalAlpha = 1;
        });

        // Tay phải nắm chuôi trường kiếm dựng thẳng ngay trước ngực (cực ngầu như poster gốc!)
        // Lưỡi kiếm bản rộng chạy dọc xuống thân áo
        ctx.fillStyle = pal.vMid;
        ctx.beginPath();
        ctx.moveTo(-15.5, -102);
        ctx.lineTo(-8.5, -102);
        ctx.lineTo(-9.5, -34);
        ctx.lineTo(-12, -24);
        ctx.lineTo(-14.5, -34);
        ctx.closePath();
        ctx.fill();
        // Sống kiếm sáng 1 nửa, tối 1 nửa tạo cạnh kim loại sắc
        ctx.fillStyle = pal.vSpec;
        ctx.beginPath();
        ctx.moveTo(-15.5, -102);
        ctx.lineTo(-12, -102);
        ctx.lineTo(-12, -24);
        ctx.lineTo(-14.5, -34);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = pal.vInk;
        ctx.fillRect(-12, -102, 1.3, 74);

        // Thanh chắn tay (Crossguard) bản dày ngang ngực
        ctx.fillStyle = pal.vHi;
        ctx.beginPath();
        ctx.moveTo(-25, -105);
        ctx.lineTo(1, -105);
        ctx.lineTo(-1, -100);
        ctx.lineTo(-23, -100);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = pal.vInk;
        ctx.fillRect(-23, -100.5, 22, 2.2);

        // Chuôi kiếm + quả đấm pommel phía trên bàn tay
        ctx.fillStyle = pal.vDark;
        ctx.fillRect(-14.5, -124, 5, 19);
        ctx.fillStyle = pal.vHi;
        ctx.beginPath();
        ctx.arc(-12, -125, 3.6, 0, Math.PI * 2);
        ctx.fill();

        // Cánh tay phải gấp ngang ngực & bàn tay đá nắm chặt chuôi kiếm
        ctx.fillStyle = pal.vHi;
        ctx.beginPath();
        ctx.moveTo(-36, -138);
        ctx.quadraticCurveTo(-40, -116, -24, -110);
        ctx.lineTo(-6, -110);
        ctx.lineTo(-6, -120);
        ctx.lineTo(-22, -120);
        ctx.lineTo(-24, -142);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = pal.vInk;
        ctx.beginPath();
        ctx.moveTo(-38, -112);
        ctx.lineTo(-6, -110);
        ctx.lineTo(-6, -106);
        ctx.lineTo(-34, -106);
        ctx.closePath();
        ctx.fill();
        // Các đốt ngón tay nắm chuôi
        ctx.strokeStyle = pal.vDark;
        ctx.lineWidth = 1.0;
        [-118, -115.5, -113].forEach((ky) => {
          ctx.beginPath();
          ctx.moveTo(-16, ky); ctx.lineTo(-7, ky);
          ctx.stroke();
        });
      }

      // 3D. ĐẦU TƯỢNG & MŨ GIÁP CÁNH GONDOR NHÌN THẲNG (FRONT-FACING — MẮT ĐỔ BÓNG ĐEN SÂU!)
      const headX = -4;
      const headY = -196;

      // Cổ đá tối phía dưới cằm
      ctx.fillStyle = pal.vInk;
      ctx.fillRect(headX - 8, headY + 12, 16, 12);

      // Khuôn mặt đá (cằm / hàm / râu dài)
      ctx.fillStyle = pal.vMid;
      ctx.beginPath();
      ctx.moveTo(headX - 10, headY - 2);
      ctx.lineTo(headX + 10, headY - 2);
      ctx.lineTo(headX + 8.5, headY + 11);
      ctx.lineTo(headX, headY + 15.5);
      ctx.lineTo(headX - 8.5, headY + 11);
      ctx.closePath();
      ctx.fill();

      // Mảng sáng 1 bên má, sống mũi & môi nghiêm nghị
      ctx.fillStyle = pal.vHi;
      ctx.beginPath();
      ctx.moveTo(headX - 2, headY - 1);
      ctx.lineTo(headX + 4, headY - 1);
      ctx.lineTo(headX + 3, headY + 14);
      ctx.lineTo(headX - 6, headY + 11);
      ctx.closePath();
      ctx.fill();

      // HỐC MẮT BÓNG ĐEN SÂU ĐẶC TRƯNG TƯỢNG ĐÁ (không vẽ mắt tròn hoạt hình!)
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

      // Sống mũi thẳng & miệng tạc đá
      ctx.fillStyle = pal.vSpec;
      ctx.fillRect(headX - 1.1, headY + 0.5, 2.2, 6.2);
      ctx.fillStyle = pal.vInk;
      ctx.fillRect(headX - 3.8, headY + 9.4, 7.6, 1.3);

      // Nếu là tượng có râu (tượng phải): bộ râu đá dài chạm rãnh dọc xuống ngực!
      if (isBearded) {
        ctx.fillStyle = pal.vMid;
        ctx.beginPath();
        ctx.moveTo(headX - 9, headY + 8);
        ctx.lineTo(headX + 9, headY + 8);
        ctx.lineTo(headX + 7, headY + 26);
        ctx.lineTo(headX, headY + 33);
        ctx.lineTo(headX - 7, headY + 26);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = pal.vHi;
        ctx.beginPath();
        ctx.moveTo(headX - 7, headY + 9);
        ctx.lineTo(headX + 1, headY + 9);
        ctx.lineTo(headX - 1, headY + 31);
        ctx.lineTo(headX - 6.5, headY + 25);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = pal.vInk;
        ctx.lineWidth = 1.0;
        [-4.5, -1.5, 1.8, 4.8].forEach((bx) => {
          ctx.beginPath();
          ctx.moveTo(headX + bx, headY + 10);
          ctx.lineTo(headX + bx * 0.72, headY + 28);
          ctx.stroke();
        });
      }

      // Mũ giáp Gondor nhìn thẳng (vòm đỉnh nhọn + 2 tấm bảo vệ má + đôi cánh đá ôm 2 bên!)
      // 2 cánh đá dựng đứng sát 2 bên thái dương
      ctx.fillStyle = pal.vHi;
      ctx.beginPath();
      ctx.moveTo(headX - 12, headY + 2);
      ctx.lineTo(headX - 15.5, headY - 19);
      ctx.lineTo(headX - 11.5, headY - 12);
      ctx.lineTo(headX - 10, headY + 2);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = pal.vDark;
      ctx.beginPath();
      ctx.moveTo(headX + 12, headY + 2);
      ctx.lineTo(headX + 15.5, headY - 17);
      ctx.lineTo(headX + 11.5, headY - 11);
      ctx.lineTo(headX + 10, headY + 2);
      ctx.closePath();
      ctx.fill();

      // Vòm mũ giáp chính & sống giữa nổi khối
      const helmG = ctx.createLinearGradient(headX - 13, headY - 22, headX + 13, headY + 4);
      helmG.addColorStop(0, pal.vSpec);
      helmG.addColorStop(0.45, pal.vHi);
      helmG.addColorStop(0.75, pal.vMid);
      helmG.addColorStop(1, pal.vDark);
      ctx.fillStyle = helmG;
      ctx.beginPath();
      ctx.moveTo(headX - 13.5, headY + 13);   // đáy giáp má trái
      ctx.lineTo(headX - 13.8, headY - 6);
      ctx.quadraticCurveTo(headX - 12, headY - 18, headX, headY - 24.5); // đỉnh nhọn mũ Gondor
      ctx.quadraticCurveTo(headX + 12, headY - 18, headX + 13.8, headY - 6);
      ctx.lineTo(headX + 13.5, headY + 13);   // đáy giáp má phải
      ctx.lineTo(headX + 9.2, headY + 11);
      ctx.lineTo(headX + 9.8, headY - 2.5);
      ctx.lineTo(headX, headY - 5.5);         // mũi nhọn vòm trán chữ V
      ctx.lineTo(headX - 9.8, headY - 2.5);
      ctx.lineTo(headX - 9.2, headY + 11);
      ctx.closePath();
      ctx.fill();

      // Sống giữa mũ giáp & đường gờ bóng sắc nét
      ctx.strokeStyle = pal.vInk;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(headX, headY - 24);
      ctx.lineTo(headX, headY - 5.5);
      ctx.moveTo(headX - 10, headY - 2.5);
      ctx.lineTo(headX, headY - 5.5);
      ctx.lineTo(headX + 10, headY - 2.5);
      ctx.stroke();

      // 3E. CÁNH TAY GIƠ THẲNG RA TRƯỚC & ỐNG TAY ÁO CHOÀNG RỦ DỌC KHỔNG LỒ (ĐẶC SẢN ARGONATH!)
      // Tay đặt ở bên +X (giơ lên phía trước, lòng bàn tay đối diện người xem!)
      const ax = armOnRight ? 23 : -23;
      const aDir = armOnRight ? 1 : -1;

      // Màn vải tay áo choàng đá khổng lồ rủ THẲNG ĐỨNG từ cổ tay xuống tận gối (5-6 nếp cột đá siêu ấn tượng!)
      const sleeveTopY = -204;
      const sleeveBotY = -30;
      const sleeveLeft = ax - 20;
      const sleeveRight = ax + 14;

      // Bóng sâu nhất phía trong nếp tay áo
      ctx.fillStyle = pal.vInk;
      ctx.beginPath();
      ctx.moveTo(sleeveLeft - 3, sleeveTopY + 14);
      ctx.lineTo(sleeveRight + 2, sleeveTopY + 8);
      ctx.lineTo(sleeveRight + 4, sleeveBotY);
      ctx.lineTo(sleeveLeft - 5, sleeveBotY + 4);
      ctx.closePath();
      ctx.fill();

      // Khối cột tay áo với 6 nếp gấp dọc chiaroscuro sáng-tối đan xen (y hệt poster!)
      const numPleats = 6;
      const pleatW = (sleeveRight - sleeveLeft) / numPleats;
      for (let i = 0; i < numPleats; i++) {
        const px1 = sleeveLeft + i * pleatW;
        const frac = i / (numPleats - 1);
        const topDrop = (1 - frac) * 16;
        const pTop = sleeveTopY + 6 + topDrop;
        const pBot = sleeveBotY - (frac > 0.65 ? (frac - 0.65) * 28 : 0);

        // Nửa nếp bắt sáng -> tối dần sang mép ngoài
        ctx.fillStyle = i <= 1 ? pal.vSpec : i <= 3 ? pal.vHi : i === 4 ? pal.vMid : pal.vDark;
        ctx.beginPath();
        ctx.moveTo(px1, pTop);
        ctx.lineTo(px1 + pleatW * 0.72, pTop - 1.5);
        ctx.lineTo(px1 + pleatW * 0.68, pBot);
        ctx.lineTo(px1 - 1.2, pBot + 2);
        ctx.closePath();
        ctx.fill();

        // Rãnh bóng mực sâu tách từng nếp áo
        ctx.fillStyle = pal.vInk;
        ctx.globalAlpha = i >= 4 ? 0.88 : 0.72;
        ctx.fillRect(px1 + pleatW * 0.68, pTop, pleatW * 0.34, pBot - pTop);
        ctx.globalAlpha = 1;
      }

      // Lòng tối sâu ngay dưới ống tay áo (góc tối dưới cổ tay)
      ctx.fillStyle = pal.vInk;
      ctx.beginPath();
      ctx.ellipse(ax + 1, sleeveTopY + 6, 11.5, 4.8, -0.08, 0, Math.PI * 2);
      ctx.fill();

      // Cổ tay giáp đá (2 vòng băng chạm khắc ngang)
      const wristY = -205;
      ctx.fillStyle = pal.vMid;
      ctx.fillRect(ax - 8.5, wristY - 6, 17, 11);
      ctx.fillStyle = pal.vHi;
      ctx.fillRect(ax - 8.5, wristY - 6, 7.5, 11);
      ctx.fillStyle = pal.vInk;
      ctx.fillRect(ax - 8.5, wristY - 1.5, 17, 1.8);
      ctx.fillRect(ax - 8.5, wristY + 3.5, 17, 2.0);

      // BÀN TAY MỞ HƯỚNG THẲNG VỀ NGƯỜI XEM ("HALT!" — CAO VƯỢT ĐỈNH MŨ!)
      const palmG = ctx.createLinearGradient(ax - 10, wristY - 38, ax + 11, wristY - 6);
      palmG.addColorStop(0, pal.vSpec);
      palmG.addColorStop(0.45, pal.vHi);
      palmG.addColorStop(0.78, pal.vMid);
      palmG.addColorStop(1, pal.vDark);

      ctx.fillStyle = palmG;
      ctx.beginPath();
      // Gốc lòng bàn tay (trên cổ tay)
      ctx.moveTo(ax - 8.2, wristY - 6);
      // Ngón cái nằm phía TRONG (gần đầu tượng hơn, chuẩn giải phẫu bàn tay trái giơ lòng ra trước!)
      ctx.lineTo(ax - 12.6 * aDir, wristY - 15.5);
      ctx.quadraticCurveTo(ax - 14.0 * aDir, wristY - 23.0, ax - 10.6 * aDir, wristY - 24.5);
      ctx.quadraticCurveTo(ax - 7.8 * aDir, wristY - 24.0, ax - 6.8 * aDir, wristY - 18.5);
      // 4 ngón tay thẳng đứng khép sát uy nghi (Trỏ - Giữa cao nhất - Áp út - Út)
      ctx.lineTo(ax - 6.6 * aDir, wristY - 34.0);
      ctx.quadraticCurveTo(ax - 5.2 * aDir, wristY - 37.2, ax - 3.6 * aDir, wristY - 34.5);
      ctx.lineTo(ax - 3.2 * aDir, wristY - 37.5);
      ctx.quadraticCurveTo(ax - 1.4 * aDir, wristY - 40.5, ax + 0.5 * aDir, wristY - 37.2);
      ctx.lineTo(ax + 1.0 * aDir, wristY - 35.8);
      ctx.quadraticCurveTo(ax + 2.8 * aDir, wristY - 38.4, ax + 4.4 * aDir, wristY - 35.2);
      ctx.lineTo(ax + 4.8 * aDir, wristY - 30.8);
      ctx.quadraticCurveTo(ax + 6.6 * aDir, wristY - 33.2, ax + 8.0 * aDir, wristY - 29.5);
      // Cạnh ngoài bàn tay xuống cổ tay
      ctx.lineTo(ax + 8.4 * aDir, wristY - 12.5);
      ctx.lineTo(ax + 7.4 * aDir, wristY - 6);
      ctx.closePath();
      ctx.fill();

      // Đường khắc tách 4 ngón tay + đường chỉ lòng bàn tay & bóng cạnh ngoài bàn tay
      ctx.strokeStyle = pal.vInk;
      ctx.lineWidth = 1.05;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(ax - 3.4 * aDir, wristY - 34.5); ctx.lineTo(ax - 3.4 * aDir, wristY - 20.5);
      ctx.moveTo(ax + 0.6 * aDir, wristY - 36.8); ctx.lineTo(ax + 0.4 * aDir, wristY - 20.5);
      ctx.moveTo(ax + 4.4 * aDir, wristY - 34.5); ctx.lineTo(ax + 4.1 * aDir, wristY - 20.0);
      // Nếp gấp lòng bàn tay & gò ngón cái
      ctx.moveTo(ax - 6.5 * aDir, wristY - 19.5);
      ctx.quadraticCurveTo(ax, wristY - 18.2, ax + 6.5 * aDir, wristY - 19.8);
      ctx.moveTo(ax - 6.8 * aDir, wristY - 18.2);
      ctx.quadraticCurveTo(ax - 2.0 * aDir, wristY - 13.5, ax - 3.5 * aDir, wristY - 7.5);
      ctx.stroke();

      // Viền bóng tối dọc cạnh ngoài bàn tay & viền sáng rìa trong
      ctx.strokeStyle = pal.rim;
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.moveTo(ax - 12.4 * aDir, wristY - 15.8);
      ctx.quadraticCurveTo(ax - 13.6 * aDir, wristY - 22.8, ax - 10.6 * aDir, wristY - 24.3);
      ctx.moveTo(ax - 6.4 * aDir, wristY - 33.8);
      ctx.quadraticCurveTo(ax - 5.2 * aDir, wristY - 37.0, ax - 3.6 * aDir, wristY - 34.5);
      ctx.moveTo(ax - 3.1 * aDir, wristY - 37.4);
      ctx.quadraticCurveTo(ax - 1.4 * aDir, wristY - 40.3, ax + 0.4 * aDir, wristY - 37.2);
      ctx.stroke();

      // 3F. Vết nứt đá & chấm vân phong hóa kiểu tranh khắc poster (deterministic, sắc nét!)
      ctx.strokeStyle = pal.vInk;
      ctx.globalAlpha = 0.42;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(-26, -86); ctx.lineTo(-18, -82); ctx.lineTo(-14, -85);
      ctx.moveTo(4, -52); ctx.lineTo(14, -48); ctx.lineTo(19, -51);
      ctx.moveTo(-10, -34); ctx.lineTo(2, -28);
      ctx.stroke();
      ctx.globalAlpha = 1;

      // 3G. Tay phải tượng trái chống đốc vũ khí trên vách đá + vách núi 2 bên hẻm sông chuẩn phim LOTR
      if (hasForeCliff) {
        // Tay phải vươn nhẹ sang trái nắm đốc vũ khí cắm trên vách đá (giống cảnh Cổng Argonath trong phim!)
        ctx.fillStyle = pal.vMid;
        ctx.beginPath();
        ctx.moveTo(-34, -150);
        ctx.lineTo(-54, -122);
        ctx.lineTo(-52, -110);
        ctx.lineTo(-30, -126);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = pal.vHi;
        ctx.beginPath();
        ctx.arc(-53, -116, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = pal.vInk;
        ctx.beginPath();
        ctx.moveTo(-110, 12);
        ctx.lineTo(-110, -116);
        ctx.lineTo(-56, -112);
        ctx.lineTo(-34, -88);
        ctx.lineTo(-22, -52);
        ctx.lineTo(-28, -22);
        ctx.lineTo(-12, 12);
        ctx.closePath();
        ctx.fill();
      } else {
        // Vách núi hẻm sông ôm phía ngoài tượng phải
        ctx.fillStyle = pal.vInk;
        ctx.beginPath();
        ctx.moveTo(32, -122);
        ctx.lineTo(115, -142);
        ctx.lineTo(115, 12);
        ctx.lineTo(22, 12);
        ctx.lineTo(30, -48);
        ctx.closePath();
        ctx.fill();
      }

      ctx.restore();
    };

    // Hai tượng Vua Argonath (Isildur & Anárion) CAO BẰNG NHAU TUYỆT ĐỐI, đối xứng hai bên hẻm sông Anduin!
    const statScale = Math.min(w / 320, fy / 260, 1.44);
    const leftX = Math.max(60, Math.min(w * 0.21, 185));
    const rightX = w - Math.max(68, Math.min(w * 0.21, 185));

    drawFrontArgonathKing({
      x: rightX,
      baseY: fy + 2,
      sc: statScale,
      isBearded: true,
      hasSword: true,
      hasForeCliff: false,
      armOnRight: true,
    });

    drawFrontArgonathKing({
      x: leftX,
      baseY: fy + 2,
      sc: statScale,
      isBearded: false,
      hasSword: false,
      hasForeCliff: true,
      armOnRight: true,
    });

    // 4. Sương mù mỏng ở chân hẻm núi + hạt nhiễu giấy poster tinh tế
    const mistG = ctx.createLinearGradient(0, fy * 0.68, 0, fy);
    mistG.addColorStop(0, "rgba(0,0,0,0)");
    mistG.addColorStop(1, pal.mist);
    ctx.fillStyle = mistG;
    ctx.fillRect(0, fy * 0.68, w, fy * 0.32);

    const topVig = ctx.createLinearGradient(0, 0, 0, 28);
    topVig.addColorStop(0, isDark ? "rgba(6, 4, 4, 0.56)" : isMid ? "rgba(2, 6, 16, 0.50)" : "rgba(24, 38, 36, 0.24)");
    topVig.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = topVig;
    ctx.fillRect(0, 0, w, 28);

    // 5. SÀN TỦ KÍNH: DÒNG SÔNG ANDUIN / SÔNG LỬA MORDOR / HỒ TRĂNG RIVENDELL + THUYỀN HỘI ĐỒNG NHẪN
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, fy, w, fh);
    ctx.clip();

    const flG = ctx.createLinearGradient(0, fy, 0, h);
    flG.addColorStop(0, pal.fl0);
    flG.addColorStop(0.48, pal.fl1);
    flG.addColorStop(1, pal.fl2);
    ctx.fillStyle = flG;
    ctx.fillRect(0, fy, w, fh);

    // Dải phản chiếu ánh sáng ở giữa lòng sông
    const riverW = Math.min(w * 0.44, 210);
    const rvG = ctx.createLinearGradient(cx - riverW, fy, cx + riverW, fy);
    rvG.addColorStop(0, "rgba(0,0,0,0)");
    rvG.addColorStop(0.25, pal.rvEdge);
    rvG.addColorStop(0.5, pal.rvCore);
    rvG.addColorStop(0.75, pal.rvEdge);
    rvG.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = rvG;
    ctx.beginPath();
    ctx.moveTo(cx - riverW * 0.36, fy);
    ctx.lineTo(cx + riverW * 0.36, fy);
    ctx.lineTo(cx + riverW, h);
    ctx.lineTo(cx - riverW, h);
    ctx.closePath();
    ctx.fill();

    // Bóng đổ hai vách núi & tượng Argonath hắt xuống hai bên mặt sông
    const sideRefW = Math.max(58, Math.min(w * 0.30, 175));
    const lRef = ctx.createLinearGradient(0, fy, sideRefW, fy);
    lRef.addColorStop(0, "rgba(6, 10, 9, 0.80)");
    lRef.addColorStop(0.65, "rgba(10, 14, 13, 0.36)");
    lRef.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = lRef;
    ctx.fillRect(0, fy, sideRefW, fh);

    const rRef = ctx.createLinearGradient(w, fy, w - sideRefW, fy);
    rRef.addColorStop(0, "rgba(6, 10, 9, 0.80)");
    rRef.addColorStop(0.65, "rgba(10, 14, 13, 0.36)");
    rRef.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = rRef;
    ctx.fillRect(w - sideRefW, fy, sideRefW, fh);

    // Gợn sóng lăn tăn ngang mặt nước
    ctx.strokeStyle = pal.ripple;
    ctx.lineWidth = 1.0;
    for (let i = 0; i < 8; i++) {
      const ry = fy + 5 + i * (fh / 7.8);
      const rw = (16 + i * 12) * (w > 500 ? 1.35 : 1);
      const shift = i % 2 === 0 ? -6 : 6;
      ctx.beginPath();
      ctx.moveTo(cx - rw * 0.5 + shift, ry);
      ctx.lineTo(cx + rw * 0.5 + shift, ry);
      ctx.stroke();
    }

    // 2 chiếc thuyền của Hội Đồng Nhẫn chèo giữa dòng sông (có bóng người & mái chèo nhỏ xíu như poster!)
    const drawBoat = (bx, by, bs) => {
      ctx.save();
      ctx.translate(bx, by);
      ctx.scale(bs, bs);
      // Bóng thuyền trên mặt nước
      ctx.fillStyle = "rgba(0, 0, 0, 0.38)";
      ctx.beginPath();
      ctx.ellipse(0, 3.2, 9.5, 1.8, 0, 0, Math.PI * 2);
      ctx.fill();
      // Thân thuyền gỗ
      ctx.fillStyle = pal.vInk;
      ctx.beginPath();
      ctx.moveTo(-9, -1.2);
      ctx.quadraticCurveTo(0, 4.2, 9, -1.2);
      ctx.quadraticCurveTo(0, 0.2, -9, -1.2);
      ctx.closePath();
      ctx.fill();
      // Mũi thuyền thiên nga Tiên tộc Lothlórien uốn cong thanh thoát
      ctx.strokeStyle = pal.vInk;
      ctx.lineWidth = 1.35;
      ctx.beginPath();
      ctx.moveTo(-8.5, -1.0);
      ctx.quadraticCurveTo(-11.2, -3.8, -9.6, -5.6);
      ctx.stroke();
      // Đèn lồng sao Tiên tộc nhỏ tỏa sáng ấm ở mũi thuyền
      const lantG = ctx.createRadialGradient(-9.6, -5.6, 0.3, -9.6, -5.6, 5.2);
      lantG.addColorStop(0, isDark ? "rgba(255, 224, 130, 0.95)" : isMid ? "rgba(224, 246, 255, 0.95)" : "rgba(255, 248, 200, 0.95)");
      lantG.addColorStop(1, "rgba(255, 240, 180, 0)");
      ctx.fillStyle = lantG;
      ctx.beginPath();
      ctx.arc(-9.6, -5.6, 5.2, 0, Math.PI * 2);
      ctx.fill();
      // 3 bóng thành viên Hội Đồng Nhẫn ngồi trong thuyền
      ctx.fillStyle = pal.vInk;
      ctx.beginPath();
      ctx.arc(-3.5, -2.5, 1.5, 0, Math.PI * 2);
      ctx.arc(0, -3.0, 1.6, 0, Math.PI * 2);
      ctx.arc(3.5, -2.2, 1.4, 0, Math.PI * 2);
      ctx.fill();
      // Mái chèo chạm mặt nước
      ctx.strokeStyle = pal.vInk;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(3, -1); ctx.lineTo(11, 3.2);
      ctx.stroke();
      ctx.restore();
    };
    drawBoat(cx - 24, fy + fh * 0.36, 0.96);
    drawBoat(cx + 2, fy + fh * 0.42, 1.05);
    drawBoat(cx + 27, fy + fh * 0.34, 0.90);
    ctx.restore();

    // Đường mép nước chân hẻm núi
    ctx.fillStyle = pal.rim;
    ctx.globalAlpha = 0.55;
    ctx.fillRect(0, fy, w, 1.2);
    ctx.globalAlpha = 1;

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
  // 0D. PHONG CÁCH CHIIKAWA (2 CHẾ ĐỘ SÁNG & TỐI · TỦ KÍNH MOMONGA)
  // =========================================================================
  if (surf === "chiikawa") {
    const cx = w * 0.5;
    const isCkDark = isDark || isMid;
    const ink = isCkDark ? "#263852" : "#4A3832";

    if (isCkDark) {
      // ĐÊM SAO CHIIKAWA: BẦU TRỜI SAO + TRĂNG LƯỠI LIỀM + ĐỒI CỎ ĐÊM + ÁNH ĐÈN ẤM
      const skyG = ctx.createLinearGradient(0, 0, 0, fy);
      skyG.addColorStop(0, "#0A1222");
      skyG.addColorStop(0.55, "#14223B");
      skyG.addColorStop(1, "#1D3254");
      ctx.fillStyle = skyG;
      ctx.fillRect(0, 0, w, fy);

      let sd = 0x43484949;
      for (let i = 0; i < 68; i++) {
        sd = (sd * 1664525 + 1013904223) >>> 0;
        const sx = ((sd % 1000) / 1000) * w;
        sd = (sd * 1664525 + 1013904223) >>> 0;
        const sy = 14 + ((sd % 1000) / 1000) * (fy * 0.68);
        const sr = i % 7 === 0 ? 1.55 : i % 3 === 0 ? 1.0 : 0.6;
        ctx.fillStyle = i % 5 === 0 ? "rgba(255,242,178,0.90)" : "rgba(214,238,255,0.72)";
        ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
      }
      // Trăng lưỡi liềm dịu sáng
      const mx = cx + w * 0.22, my = fy * 0.22;
      const mg = ctx.createRadialGradient(mx, my, 4, mx, my, 42);
      mg.addColorStop(0, "rgba(255,244,186,0.42)");
      mg.addColorStop(1, "rgba(255,244,186,0)");
      ctx.fillStyle = mg;
      ctx.beginPath(); ctx.arc(mx, my, 42, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#FFF4BC";
      ctx.beginPath(); ctx.arc(mx, my, 15, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#111F38";
      ctx.beginPath(); ctx.arc(mx + 6.5, my - 3, 13, 0, Math.PI * 2); ctx.fill();

      // 2 lớp đồi cỏ đêm êm mắt
      ctx.fillStyle = "#172A46";
      ctx.beginPath();
      ctx.moveTo(0, fy);
      ctx.quadraticCurveTo(w * 0.28, fy - 58, w * 0.56, fy - 24);
      ctx.quadraticCurveTo(w * 0.80, fy - 46, w, fy - 26);
      ctx.lineTo(w, fy); ctx.closePath(); ctx.fill();

      ctx.fillStyle = "#122138";
      ctx.beginPath();
      ctx.moveTo(0, fy);
      ctx.quadraticCurveTo(w * 0.36, fy - 30, w * 0.72, fy - 14);
      ctx.quadraticCurveTo(w * 0.90, fy - 24, w, fy - 12);
      ctx.lineTo(w, fy); ctx.closePath(); ctx.fill();

      // Sàn đêm ấm cúng + tấm thảm tròn xanh lơ của Momonga
      const flG = ctx.createLinearGradient(0, fy, 0, h);
      flG.addColorStop(0, "#152236");
      flG.addColorStop(1, "#0B1321");
      ctx.fillStyle = flG;
      ctx.fillRect(0, fy, w, fh);

      ctx.fillStyle = "rgba(124, 194, 235, 0.20)";
      ctx.strokeStyle = "rgba(166, 220, 248, 0.52)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(cx, fy + fh * 0.52, Math.min(w * 0.38, 166), fh * 0.30, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();

      // Đèn hắt ấm từ đỉnh tủ
      const lg = ctx.createRadialGradient(cx, 12, 4, cx, 32, Math.min(w * 0.55, 260));
      lg.addColorStop(0, "rgba(255, 240, 186, 0.28)");
      lg.addColorStop(0.5, "rgba(104, 181, 240, 0.12)");
      lg.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = lg;
      ctx.fillRect(0, 0, w, fy);
    } else {
      // SÁNG: THẢO NGUYÊN CHIIKAWA TRỜI XANH KEM + ĐỒI CỎ + BÁNH PUDDING & QUẢ ĐÀO HỒNG CỦA MOMONGA!
      const skyG = ctx.createLinearGradient(0, 0, 0, fy);
      skyG.addColorStop(0, "#CFEAFB");
      skyG.addColorStop(0.55, "#F2F9FF");
      skyG.addColorStop(1, "#FFFBF2");
      ctx.fillStyle = skyG;
      ctx.fillRect(0, 0, w, fy);

      const drawCloud = (clx, cly, sc) => {
        ctx.save(); ctx.translate(clx, cly); ctx.scale(sc, sc);
        ctx.fillStyle = "#FFFFFF";
        ctx.strokeStyle = "rgba(74,56,50,0.28)";
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(-18, 2, 12, Math.PI * 0.5, Math.PI * 1.6);
        ctx.arc(-3, -6, 15, Math.PI * 1.05, Math.PI * 1.92);
        ctx.arc(15, -1, 13, Math.PI * 1.15, Math.PI * 0.45);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.restore();
      };
      drawCloud(w * 0.20, fy * 0.22, 1.0);
      drawCloud(w * 0.78, fy * 0.24, 0.90);

      // 2 lớp đồi cỏ màu nước tươi dịu
      ctx.fillStyle = "#C5E7AF";
      ctx.beginPath();
      ctx.moveTo(0, fy);
      ctx.quadraticCurveTo(w * 0.28, fy - 62, w * 0.58, fy - 24);
      ctx.quadraticCurveTo(w * 0.82, fy - 54, w, fy - 22);
      ctx.lineTo(w, fy); ctx.closePath(); ctx.fill();

      ctx.fillStyle = "#AFE093";
      ctx.beginPath();
      ctx.moveTo(0, fy);
      ctx.quadraticCurveTo(w * 0.34, fy - 34, w * 0.70, fy - 16);
      ctx.quadraticCurveTo(w * 0.90, fy - 28, w, fy - 14);
      ctx.lineTo(w, fy); ctx.closePath(); ctx.fill();

      // Đồi bánh Pudding khổng lồ bên phải
      const px = w * 0.78, py = fy - 10;
      ctx.save();
      ctx.translate(px, py);
      ctx.fillStyle = "#FCE38A";
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-30, 0); ctx.lineTo(-20, -29);
      ctx.quadraticCurveTo(0, -36, 20, -29);
      ctx.lineTo(30, 0); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#A25320";
      ctx.beginPath();
      ctx.moveTo(-20, -29);
      ctx.quadraticCurveTo(0, -36, 20, -29);
      ctx.lineTo(22, -19);
      ctx.quadraticCurveTo(14, -12, 8, -19);
      ctx.quadraticCurveTo(2, -12, -5, -19);
      ctx.quadraticCurveTo(-13, -12, -22, -19);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.restore();

      // Quả đào hồng chín mọng (món yêu thích Momonga) bên trái đồi!
      const fx = w * 0.19, fyP = fy - 20;
      ctx.fillStyle = "#FFB6C8";
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(fx, fyP - 15);
      ctx.bezierCurveTo(fx + 18, fyP - 16, fx + 20, fyP + 9, fx, fyP + 16);
      ctx.bezierCurveTo(fx - 20, fyP + 9, fx - 18, fyP - 16, fx, fyP - 15);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#76C99E";
      ctx.beginPath();
      ctx.ellipse(fx + 7, fyP - 16, 6.5, 3.2, -0.45, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();

      // Sàn gỗ picnic kem ấm + thảm tròn trắng-xanh lơ của Momonga
      const flG = ctx.createLinearGradient(0, fy, 0, h);
      flG.addColorStop(0, "#EED7BA");
      flG.addColorStop(1, "#DFC19C");
      ctx.fillStyle = flG;
      ctx.fillRect(0, fy, w, fh);

      ctx.fillStyle = "rgba(244,251,255,0.84)";
      ctx.strokeStyle = "#7CC2EB";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(cx, fy + fh * 0.52, Math.min(w * 0.38, 166), fh * 0.30, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }

    ctx.fillStyle = ink;
    ctx.globalAlpha = isCkDark ? 0.55 : 0.42;
    ctx.fillRect(0, fy - 0.5, w, 1.5);
    ctx.globalAlpha = 1;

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
  const sw = stage ? stage.clientWidth : 0;
  const sh = stage ? stage.clientHeight : 0;
  const themeId = document.documentElement.getAttribute("data-theme") || state.theme || "light";
  const surfId = (typeof getUiSurfaceId === "function" ? getUiSurfaceId() : (document.documentElement.getAttribute("data-surface") || "classic"));
  const { w, h } = getCabinetBgDims(sw, sh);
  const sig = `${surfId}_${themeId}_${w}x${h}`;
  if (img.dataset.bgSig === sig && img.getAttribute("src")) return;
  img.dataset.bgSig = sig;
  img.src = buildCabinetStaticBgUrl(themeId, sw, sh, surfId);
}
/* tusach-cabinet-scenes-v75 */
