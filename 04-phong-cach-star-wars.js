/* =====================================================================
   FILE: 04-phong-cach-star-wars.js
   NỘI DUNG: Phong cách STAR WARS: nền tủ kính + trang phục mèo Nori
   (Tách từ cabinet-scenes.js, nori.js — thứ tự nạp trong index.html quan trọng, đừng đảo)
   ===================================================================== */
"use strict";

// =========================================================================
// 0. PHONG CÁCH TƯƠNG LAI (DYSTOPIAN BRUTALIST — BUỒNG CÁCH LY BÊ-TÔNG & THÉP ĐẶC)
//    Tường mảng khối kiến trúc đặc ruột + đèn máng công nghiệp + bệ thép vạch cảnh báo
// =========================================================================

function veNenTu_StarWars(S) {
  let { themeId, stageW, stageH, surfaceId, key, rawSurf, surf, w, h, rawDpr, bgDpr, dprTag, cacheKey, c, ctx, isDark, isMid, fh, fy } = S;
  {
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
