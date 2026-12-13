/* =====================================================================
   FILE: 06-phong-cach-harry-potter.js
   NỘI DUNG: Phong cách HARRY POTTER: nền tủ kính + hiệu ứng động + trang phục mèo Nori
   (Tách từ cabinet-scenes.js, merch.js, nori.js — thứ tự nạp trong index.html quan trọng, đừng đảo)
   ===================================================================== */
"use strict";

// =========================================================================
// 0C. PHONG CÁCH HARRY POTTER v150 — 4 BỐI CẢNH HOGWARTS ĐỘC LẬP ĐA TẦNG
//     Phối hợp 4 kỹ thuật vẽ: Mây/Trời màu nước · Kiến trúc đa tầng & sương khí quyển
//     Ánh sáng Volumetric Feathered · Sàn phối cảnh tụ điểm & Đạo cụ biểu tượng 4 Nhà
//     (dark: Gryffindor · emerald: Slytherin · midnight: Ravenclaw · light: Hufflepuff)
// =========================================================================

function veNenTu_HarryPotter(S) {
  let { themeId, stageW, stageH, surfaceId, key, rawSurf, surf, w, h, rawDpr, bgDpr, dprTag, cacheKey, c, ctx, isDark, isMid, fh, fy } = S;
  {
    const M = getWizardSceneMetrics(w, h);
    const {
      cx, isWide, unit, pilW, archHW, archTop, banW, banH, banOff,
      px, py, prx, pry,
    } = M;
    const houseId = key === "emerald" ? "slytherin" : key === "midnight" ? "ravenclaw" : key === "dark" ? "gryffindor" : "hufflepuff";

    // ----- WIZARD ULTRA v185 SHARED TOOLKIT (Vân đá cổ PRNG 128×128 · Nhiễu đa tần · Đá vòm nan quạt Gothic · Film Grain) -----
    const makeWzPrng = (seedInit) => {
      let s = seedInit >>> 0;
      return () => {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
      };
    };
    const wzNoise = (t, off = 0) =>
      Math.sin(t * 7.1 + off) * 0.50 +
      Math.sin(t * 16.7 + off * 1.85) * 0.32 +
      Math.cos(t * 30.3 + off * 2.45) * 0.18;

    const createWzStoneTile = (seedVal, tint = [0, 0, 0], crackCol = "rgba(18, 10, 12, 0.38)", crackCount = 20) => {
      const rnd = makeWzPrng(seedVal);
      const tile = document.createElement("canvas");
      tile.width = 128; tile.height = 128;
      const tctx = tile.getContext("2d");
      const img = tctx.createImageData(128, 128);
      const d = img.data;
      for (let i = 0; i < d.length; i += 4) {
        const r0 = rnd();
        const sp = r0 < 0.08 ? -44 : r0 > 0.92 ? 36 : (r0 - 0.5) * 42;
        const bv = Math.max(0, Math.min(255, Math.round(126 + sp)));
        d[i]     = Math.max(0, Math.min(255, bv + tint[0]));
        d[i + 1] = Math.max(0, Math.min(255, bv + tint[1]));
        d[i + 2] = Math.max(0, Math.min(255, bv + tint[2]));
        d[i + 3] = 255;
      }
      tctx.putImageData(img, 0, 0);
      tctx.strokeStyle = crackCol;
      tctx.lineWidth = 0.8;
      for (let ci = 0; ci < crackCount; ci++) {
        const sx = rnd() * 128, sy = rnd() * 128;
        tctx.beginPath();
        tctx.moveTo(sx, sy);
        tctx.lineTo(sx + (rnd() - 0.5) * 20, sy + 4 + rnd() * 13);
        tctx.stroke();
      }
      return { tile, pat: ctx.createPattern(tile, "repeat") };
    };

    const applyWzStonePat = (pat, x0, y0, tw, th, alpha = 0.22) => {
      if (!pat) return;
      ctx.save();
      ctx.globalCompositeOperation = "overlay";
      ctx.globalAlpha = alpha;
      ctx.fillStyle = pat;
      ctx.fillRect(x0, y0, tw, th);
      ctx.restore();
    };

    // Khung đá vòm nan quạt Gothic (Carved Stone Voussoirs) + Bóng sâu lòng vòm AO
    const drawGothicArchVoussoirs = (acx, topY, halfW, botY, springRatio, stoneHi, stoneDark, mortarCol, rimCol) => {
      const springY = topY + Math.min((botY - topY) * springRatio, halfW * 0.96);
      const ringW = Math.max(7, Math.min(13, halfW * 0.068));

      const evalArchPt = (side, u) => {
        const x0 = acx + side * halfW, y0 = springY;
        const x1 = acx + side * halfW, y1 = topY + (springY - topY) * 0.24;
        const x2 = acx, y2 = topY;
        const iu = 1 - u;
        return [
          iu * iu * x0 + 2 * iu * u * x1 + u * u * x2,
          iu * iu * y0 + 2 * iu * u * y1 + u * u * y2,
        ];
      };

      ctx.save();
      // Viền đá vòm dày đục khối ngoài
      ctx.beginPath();
      ctx.moveTo(acx - halfW - ringW, botY);
      ctx.lineTo(acx - halfW - ringW, springY);
      ctx.quadraticCurveTo(acx - halfW - ringW, topY + (springY - topY) * 0.20, acx, topY - ringW * 0.85);
      ctx.quadraticCurveTo(acx + halfW + ringW, topY + (springY - topY) * 0.20, acx + halfW + ringW, springY);
      ctx.lineTo(acx + halfW + ringW, botY);
      ctx.lineTo(acx + halfW, botY);
      ctx.lineTo(acx + halfW, springY);
      ctx.quadraticCurveTo(acx + halfW, topY + (springY - topY) * 0.24, acx, topY);
      ctx.quadraticCurveTo(acx - halfW, topY + (springY - topY) * 0.24, acx - halfW, springY);
      ctx.lineTo(acx - halfW, botY);
      ctx.closePath();
      const vG = ctx.createLinearGradient(acx - halfW, topY, acx + halfW, botY);
      vG.addColorStop(0, stoneHi);
      vG.addColorStop(0.5, stoneDark);
      vG.addColorStop(1, stoneHi);
      ctx.fillStyle = vG;
      ctx.fill();

      // Các đường mạch chẻ nan quạt (voussoir joints) dọc 2 bên vòm & 2 trụ đứng
      ctx.strokeStyle = mortarCol;
      ctx.lineWidth = 1.05;
      [-1, 1].forEach((sd) => {
        for (let k = 1; k <= 7; k++) {
          const u = k / 8;
          const [ix, iy] = evalArchPt(sd, u);
          const [ix2, iy2] = evalArchPt(sd, Math.min(1, u + 0.04));
          const tx = ix2 - ix, ty = iy2 - iy;
          const tLen = Math.hypot(tx, ty) || 1;
          const nx = sd < 0 ? ty / tLen : -ty / tLen;
          const ny = sd < 0 ? -tx / tLen : tx / tLen;
          ctx.beginPath();
          ctx.moveTo(ix, iy);
          ctx.lineTo(ix + nx * ringW, iy + ny * ringW);
          ctx.stroke();
        }
        // Mạch đá ngang trên 2 trụ đứng vòm
        for (let y = springY + 14; y < botY; y += 16) {
          ctx.beginPath();
          ctx.moveTo(acx + sd * halfW, y);
          ctx.lineTo(acx + sd * (halfW + ringW), y);
          ctx.stroke();
        }
      });

      // Khóa vòm đỉnh (Keystone) nổi khối ở chính giữa đỉnh vòm nhọn
      ctx.fillStyle = stoneHi;
      ctx.strokeStyle = mortarCol;
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(acx - 4.8, topY - ringW * 0.92);
      ctx.lineTo(acx + 4.8, topY - ringW * 0.92);
      ctx.lineTo(acx + 3.0, topY + 2.2);
      ctx.lineTo(acx - 3.0, topY + 2.2);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      // Rim ánh sáng viền ngoài khối đá vòm
      ctx.strokeStyle = rimCol;
      ctx.lineWidth = 0.95;
      ctx.beginPath();
      ctx.moveTo(acx - halfW - ringW, botY);
      ctx.lineTo(acx - halfW - ringW, springY);
      ctx.quadraticCurveTo(acx - halfW - ringW, topY + (springY - topY) * 0.20, acx, topY - ringW * 0.85);
      ctx.quadraticCurveTo(acx + halfW + ringW, topY + (springY - topY) * 0.20, acx + halfW + ringW, springY);
      ctx.lineTo(acx + halfW + ringW, botY);
      ctx.stroke();
      ctx.restore();
    };

    const applyWzFilmGrain = (seedVal, alpha = 0.036, tint = [2, 1, -1]) => {
      const rnd = makeWzPrng(seedVal);
      const gr = document.createElement("canvas");
      gr.width = 128; gr.height = 128;
      const gctx = gr.getContext("2d");
      const img = gctx.createImageData(128, 128);
      const d = img.data;
      for (let i = 0; i < d.length; i += 4) {
        const v = Math.floor(110 + rnd() * 36);
        d[i] = Math.min(255, v + tint[0]);
        d[i + 1] = Math.min(255, v + tint[1]);
        d[i + 2] = Math.max(0, v + tint[2]);
        d[i + 3] = 255;
      }
      gctx.putImageData(img, 0, 0);
      ctx.save();
      ctx.globalCompositeOperation = "overlay";
      ctx.globalAlpha = alpha;
      const pat = ctx.createPattern(gr, "repeat");
      if (pat) { ctx.fillStyle = pat; ctx.fillRect(0, 0, w, h); }
      ctx.restore();
      if (typeof releaseCanvas === "function") releaseCanvas(gr);
    };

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
    // NHÀ 1: GRYFFINDOR (dark) v185 — ĐỢT 1 ULTRA MATTE PAINTING (ĐẠI SẢNH ĐƯỜNG & HOGWARTS HOÀNG HÔN)
    //   • Tường đá cổ & trụ cột phủ vân đá procedural (128×128 PRNG) + Đá vòm nan quạt Gothic (Voussoirs) + Bóng AO
    //   • Địa hình Cao nguyên Scotland đa tần phá cạnh + Siêu Lâu đài Hogwarts + Cầu Viaduct 7 nhịp + Tàu Express
    //   • PHẢN CHIẾU THẬT CẮT LÁT THEO SÓNG (Wave-Displaced Real Reflection) trên mặt Hồ Đen + Thuyền đèn lồng năm nhất
    //   • Phượng hoàng Fawkes 8-frame, 8 Nến bay bồng bềnh & Khói tàu Express chạy sống động 60fps ở merch.js!
    //   • Sàn Đại Sảnh Đường có phản chiếu thật mờ + vân đá lát + Thảm nhung đỏ Gryffindor viền gấm vàng & Film Grain!
    // =========================================================================
    if (houseId === "gryffindor") {
      const gStone = createWzStoneTile(0x47525901, [6, -2, -3], "rgba(18, 5, 7, 0.44)", 24);

      // 1. Tường đá cổ Đại Sảnh Đường + Vân đá sa thạch procedural + Ánh đuốc hắt ấm lên tường
      drawStoneMasonry(
        0, 0, w, fy,
        [[0, "#140507"], [0.50, "#2B0D11"], [1, "#120406"]],
        "rgba(255,214,136,0.06)",
        "rgba(6,1,2,0.48)"
      );
      applyWzStonePat(gStone.pat, 0, 0, w, fy, 0.24);
      // Hào quang đuốc ấm hắt rộng 2 bên vách tường đá
      [M.gTorchL, M.gTorchR].forEach(([tx, ty]) => {
        const twG = ctx.createRadialGradient(tx, ty - 10, 4, tx, ty - 10, Math.max(w * 0.22, 110));
        twG.addColorStop(0, "rgba(255, 168, 58, 0.28)");
        twG.addColorStop(0.50, "rgba(196, 68, 28, 0.10)");
        twG.addColorStop(1, "rgba(120, 24, 18, 0)");
        ctx.fillStyle = twG;
        ctx.fillRect(0, 0, w, fy);
      });

      // 2. CỬA SỔ VÒM NHỌN GOTHIC KHỔNG LỒ MỞ RA HOÀNG HÔN HOGWARTS & HỒ ĐEN
      const lakeTopY = fy * 0.84;

      ctx.save();
      tracePointedArch(cx, archTop, archHW, fy, 0.42);
      ctx.save();
      ctx.clip();

      // 2A. Bầu trời hoàng hôn điện ảnh 6 mốc (Tím thẫm đỉnh vòm -> Đỏ rượu -> Hổ phách lửa) + Quầng nắng
      const skyG = ctx.createLinearGradient(0, archTop, 0, fy);
      skyG.addColorStop(0, "#080314");
      skyG.addColorStop(0.18, "#220C25");
      skyG.addColorStop(0.40, "#5F1D24");
      skyG.addColorStop(0.62, "#AE4324");
      skyG.addColorStop(0.80, "#E98E3C");
      skyG.addColorStop(1, "#FCD482");
      ctx.fillStyle = skyG;
      ctx.fillRect(cx - archHW, archTop, archHW * 2, fy - archTop);

      const sunHalo = ctx.createRadialGradient(M.gSunX, M.gSunY, 6, M.gSunX, M.gSunY, Math.max(archHW * 1.18, 240));
      sunHalo.addColorStop(0, "rgba(255,252,218,0.90)");
      sunHalo.addColorStop(0.22, "rgba(255,204,104,0.52)");
      sunHalo.addColorStop(0.54, "rgba(218,86,40,0.20)");
      sunHalo.addColorStop(1, "rgba(140,32,28,0)");
      ctx.fillStyle = sunHalo;
      ctx.fillRect(cx - archHW, archTop, archHW * 2, fy - archTop);

      // Sao chạng vạng tinh tế phía đỉnh vòm tím thẫm
      const gStarRand = makeWzPrng(0x47525946);
      for (let i = 0; i < 42; i++) {
        const sx = (cx - archHW) + gStarRand() * (archHW * 2);
        const sy = archTop + 12 + gStarRand() * (fy * 0.28);
        ctx.fillStyle = i % 4 === 0 ? "rgba(255,248,210,0.86)" : "rgba(255,224,180,0.44)";
        ctx.beginPath(); ctx.arc(sx, sy, i % 5 === 0 ? 1.2 : 0.65, 0, Math.PI * 2); ctx.fill();
      }

      drawWzSoftWisps([
        [cx - archHW * 0.26, fy * 0.14, archHW * 0.48, 7.5, -0.04, 0.80],
        [cx + archHW * 0.26, fy * 0.16, archHW * 0.44, 7.0, 0.03, 0.74],
      ], "255,214,148", 0.24);

      const gCloudSc = Math.min(archHW / 185, 1.24);
      const gCloudOpt = {
        topCol: "#341526", midCol: "#7E2E2B", botCol: "#D46D38",
        shadeCol: "rgba(24,8,16,0.44)", bounceCol: "rgba(255,200,104,0.50)",
        rimCol: "rgba(255,238,162,0.94)", glowRgb: "255,184,86", glowAlpha: 0.36,
        sunDir: -1, litFromBottom: true, alpha: 0.90,
      };
      drawWzPainterlyCloud(cx - archHW * 0.48, fy * 0.24, 1.04 * gCloudSc, { ...gCloudOpt, variant: 0 });
      drawWzPainterlyCloud(cx + archHW * 0.50, fy * 0.22, 0.96 * gCloudSc, { ...gCloudOpt, variant: 1 });
      drawWzPainterlyCloud(cx + archHW * 0.04, fy * 0.16, 0.74 * gCloudSc, { ...gCloudOpt, variant: 2, alpha: 0.74 });

      // 2B. Dãy núi Cao nguyên Scotland 3 tầng PHÁ CẠNH ĐA TẦN (`wzNoise`) + Vân đá & Diện bắt nắng hoàng hôn!
      const farGSteps = 26;
      ctx.fillStyle = "rgba(96, 38, 46, 0.60)";
      ctx.beginPath();
      ctx.moveTo(cx - archHW - 4, fy);
      for (let i = 0; i <= farGSteps; i++) {
        const u = i / farGSteps;
        const x = (cx - archHW - 4) + u * (archHW * 2 + 8);
        const y = fy * 0.51 + Math.sin(u * Math.PI * 3.0) * (fy * 0.045) + wzNoise(u * 4.2, 1.3) * (fy * 0.032);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(cx + archHW + 4, fy);
      ctx.closePath(); ctx.fill();

      const midGSteps = 28;
      const gMtRidge = [];
      for (let i = 0; i <= midGSteps; i++) {
        const u = i / midGSteps;
        const x = (cx - archHW * 1.04) + u * (archHW * 2.08);
        const valleyDip = Math.exp(-Math.pow((u - 0.46) / 0.22, 2)) * (fy * 0.12);
        const y = fy * 0.54 + valleyDip + wzNoise(u * 4.5, 4.7) * (fy * 0.042);
        gMtRidge.push([x, y]);
      }
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cx - archHW * 1.04, fy);
      gMtRidge.forEach(([px0, py0]) => ctx.lineTo(px0, py0));
      ctx.lineTo(cx + archHW * 1.04, fy);
      ctx.closePath();
      const midMtG = ctx.createLinearGradient(0, fy * 0.48, 0, fy * 0.88);
      midMtG.addColorStop(0, "#54212B");
      midMtG.addColorStop(0.55, "#2E0E17");
      midMtG.addColorStop(1, "#16060B");
      ctx.fillStyle = midMtG;
      ctx.fill();
      ctx.clip();

      // Diện núi bắt nắng hoàng hôn hướng về mặt trời trái (`gSunX`) + phủ vân đá procedural
      for (let p = 3; p < midGSteps - 3; p += 5) {
        const [pkX, pkY] = gMtRidge[p];
        const [lfX, lfY] = gMtRidge[Math.max(0, p - 2)];
        const fg = ctx.createLinearGradient(pkX, pkY, lfX, pkY + 42 * unit);
        fg.addColorStop(0, "rgba(252, 162, 86, 0.44)");
        fg.addColorStop(0.58, "rgba(164, 62, 42, 0.18)");
        fg.addColorStop(1, "rgba(44, 14, 22, 0)");
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.moveTo(pkX, pkY); ctx.lineTo(lfX, lfY); ctx.lineTo(lfX + 8 * unit, pkY + 46 * unit); ctx.lineTo(pkX + 6 * unit, pkY + 34 * unit);
        ctx.closePath(); ctx.fill();
      }
      applyWzStonePat(gStone.pat, cx - archHW, fy * 0.46, archHW * 2, fy * 0.44, 0.16);
      ctx.restore();

      ctx.strokeStyle = "rgba(255,212,136,0.42)"; ctx.lineWidth = 0.95;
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

      // Rừng thông tối ôm dọc sườn vách đá Hogwarts & con đường bậc đá xuống Nhà Thuyền Boathouse
      ctx.fillStyle = "#0E0407";
      [[-118, 18, 0.9], [-104, 8, 1.05], [-86, 4, 0.88], [98, 14, 0.92], [112, 22, 1.05]].forEach(([px0, py0, psc]) => {
        ctx.beginPath();
        ctx.moveTo(px0, py0 - 12 * psc);
        ctx.lineTo(px0 - 5.2 * psc, py0 + 2 * psc);
        ctx.lineTo(px0 + 5.2 * psc, py0 + 2 * psc);
        ctx.closePath(); ctx.fill();
      });
      ctx.strokeStyle = "rgba(255,198,118,0.34)";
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


      // (Phượng hoàng Fawkes 24-frame 3D-projected sải cánh & Khói tàu Express vẽ 60fps trong merch.js!)

      // 2D. MẶT HỒ ĐEN — PHẢN CHIẾU THẬT CẮT LÁT THEO SÓNG (WAVE-DISPLACED REAL REFLECTION!) + 3 THUYỀN NĂM NHẤT
      const lkSnapH_px = Math.max(4, Math.round(Math.min(h, lakeTopY + 2) * bgDpr));
      const lkRefC = document.createElement("canvas");
      lkRefC.width = c.width;
      lkRefC.height = lkSnapH_px;
      const lrctx = lkRefC.getContext("2d");
      lrctx.translate(0, lkSnapH_px);
      lrctx.scale(1, -1);
      lrctx.drawImage(c, 0, 0, c.width, lkSnapH_px, 0, 0, c.width, lkSnapH_px);

      const lakeH = Math.max(20, fy - lakeTopY);
      const bkLakeG = ctx.createLinearGradient(0, lakeTopY, 0, fy);
      bkLakeG.addColorStop(0, "#14060B");
      bkLakeG.addColorStop(0.36, "#321218");
      bkLakeG.addColorStop(0.76, "#200A10");
      bkLakeG.addColorStop(1, "#0E0306");
      ctx.fillStyle = bkLakeG;
      ctx.fillRect(cx - archHW, lakeTopY, archHW * 2, lakeH);

      // Cắt lát 1.5px lật Y dịch lệch sóng thật (toàn bộ Lâu đài, 7 ô cửa Đại Sảnh Đường, Cầu Viaduct & Trời hoàng hôn in bóng xuống Hồ Đen!)
      const lkStrip = 1.5;
      const lkScale = (lakeTopY * 0.62) / Math.max(24, lakeH);
      for (let dy = 0; dy < lakeH; dy += lkStrip) {
        const tF = dy / lakeH;
        const srcY_px = Math.min(lkSnapH_px - 2, Math.max(0, dy * lkScale * bgDpr));
        const srcH_px = Math.max(1, Math.min(lkSnapH_px - srcY_px, lkStrip * lkScale * bgDpr));
        const dispX = Math.sin(dy * 0.68 + 0.5) * (1.2 + tF * 4.8) + Math.cos(dy * 1.75) * (0.6 + tF * 1.8);
        ctx.globalAlpha = 0.64 - tF * 0.28;
        ctx.drawImage(lkRefC, 0, srcY_px, c.width, srcH_px, dispX - 8, lakeTopY + dy, w + 16, lkStrip + 0.6);
      }
      ctx.globalAlpha = 1;
      if (typeof releaseCanvas === "function") releaseCanvas(lkRefC);

      // Lớp nước tối hấp thụ nhẹ + Quầng phản chiếu ráng chiều
      const lkTintG = ctx.createLinearGradient(0, lakeTopY, 0, fy);
      lkTintG.addColorStop(0, "rgba(18, 6, 10, 0.26)");
      lkTintG.addColorStop(0.55, "rgba(28, 10, 14, 0.38)");
      lkTintG.addColorStop(1, "rgba(12, 4, 7, 0.62)");
      ctx.fillStyle = lkTintG;
      ctx.fillRect(cx - archHW, lakeTopY, archHW * 2, lakeH);

      const lakeRefG = ctx.createRadialGradient(cx - archHW * 0.08, lakeTopY + 8, 8, cx, lakeTopY + 18, archHW * 0.82);
      lakeRefG.addColorStop(0, "rgba(255,212,114,0.42)");
      lakeRefG.addColorStop(0.45, "rgba(224,108,48,0.18)");
      lakeRefG.addColorStop(1, "rgba(224,108,48,0)");
      ctx.fillStyle = lakeRefG;
      ctx.fillRect(cx - archHW, lakeTopY, archHW * 2, lakeH);

      // 14 Cặp sóng nổi khối 3D (bụng sóng tối + đỉnh sóng hổ phách) trên mặt Hồ Đen
      for (let i = 0; i < 14; i++) {
        const tR = (i + 0.4) / 14;
        const ry = lakeTopY + 2 + tR * (lakeH - 5);
        const rx = cx + Math.sin(i * 2.58) * (archHW * 0.64);
        const rw = (9 + (i % 4) * 6.5) * (0.65 + tR * 0.72);
        ctx.strokeStyle = "rgba(8, 2, 5, 0.45)";
        ctx.lineWidth = 1.25;
        ctx.beginPath(); ctx.moveTo(rx - rw * 0.5, ry + 1.1); ctx.lineTo(rx + rw * 0.5, ry + 1.1); ctx.stroke();
        ctx.strokeStyle = i % 2 === 0 ? "rgba(255, 232, 154, 0.56)" : "rgba(248, 174, 88, 0.36)";
        ctx.lineWidth = 0.88;
        ctx.beginPath(); ctx.moveTo(rx - rw * 0.5, ry); ctx.lineTo(rx + rw * 0.5, ry); ctx.stroke();
      }

      // 3 Thuyền đèn lồng năm nhất lướt trên mặt Hồ Đen hướng về Nhà Thuyền Boathouse
      [
        [cx - archHW * 0.30, fy * 0.918, 0.92],
        [cx + archHW * 0.04, fy * 0.946, 1.06],
        [cx + archHW * 0.32, fy * 0.908, 0.84],
      ].forEach(([bx, by, bs]) => {
        ctx.save(); ctx.translate(bx, by); ctx.scale(bs, bs);
        ctx.strokeStyle = "rgba(255,214,132,0.30)"; ctx.lineWidth = 0.75;
        ctx.beginPath(); ctx.moveTo(7, 0.4); ctx.lineTo(19, -1.6); ctx.moveTo(7, 1.2); ctx.lineTo(20, 3.4); ctx.stroke();
        ctx.fillStyle = "#100307";
        ctx.beginPath();
        ctx.moveTo(-7.5, -0.6); ctx.quadraticCurveTo(0, 3.4, 7.5, -0.6); ctx.quadraticCurveTo(0, 0.5, -7.5, -0.6); ctx.closePath();
        ctx.fill();
        const lG = ctx.createRadialGradient(-6.2, -2.2, 0.2, -6.2, -2.2, 5.6);
        lG.addColorStop(0, "rgba(255,248,200,0.96)"); lG.addColorStop(1, "rgba(255,180,64,0)");
        ctx.fillStyle = lG; ctx.beginPath(); ctx.arc(-6.2, -2.2, 5.6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#FFF8CC"; ctx.beginPath(); ctx.arc(-6.2, -2.2, 0.95, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "rgba(255,220,126,0.46)"; ctx.lineWidth = 0.85;
        ctx.beginPath(); ctx.moveTo(-6.2, 1.8); ctx.lineTo(-6.2, 6.0); ctx.stroke();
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

      // Khung đá vòm nan quạt Gothic (Carved Stone Voussoirs) + viền đồng cổ sâu khối!
      drawGothicArchVoussoirs(cx, archTop, archHW, fy, 0.42, "#461A1E", "#1F090C", "rgba(8,2,3,0.72)", "rgba(240,196,86,0.42)");
      ctx.strokeStyle = "rgba(10,2,3,0.86)"; ctx.lineWidth = 4.6; ctx.stroke();
      ctx.strokeStyle = "rgba(238,192,76,0.74)"; ctx.lineWidth = 1.55; ctx.stroke();
      tracePointedArch(cx, archTop + 8, archHW - 8, fy, 0.42);
      ctx.strokeStyle = "rgba(238,192,76,0.36)"; ctx.lineWidth = 0.85; ctx.stroke();
      ctx.restore();

      drawApexHouseCrest(cx, archTop, Math.min(14.5, fy * 0.048), "gryffindor");

      // 3. Hai trụ đá chạm khắc Gothic 2 bên (phủ vân đá + gờ đầu cột & chân cột + viền ánh lửa ấm)
      [0, w - pilW].forEach((px0, idx) => {
        ctx.save();
        ctx.beginPath(); ctx.rect(px0, 0, pilW, fy); ctx.clip();
        const pG = ctx.createLinearGradient(px0, 0, px0 + pilW, 0);
        if (idx === 0) {
          pG.addColorStop(0, "#120406"); pG.addColorStop(0.70, "#240A0D"); pG.addColorStop(1, "#3A1317");
        } else {
          pG.addColorStop(0, "#3A1317"); pG.addColorStop(0.30, "#240A0D"); pG.addColorStop(1, "#120406");
        }
        ctx.fillStyle = pG;
        ctx.fillRect(px0, 0, pilW, fy);
        applyWzStonePat(gStone.pat, px0, 0, pilW, fy, 0.28);
        ctx.restore();
      });
      ctx.fillStyle = "rgba(255,214,126,0.24)";
      ctx.fillRect(pilW - 2, 0, 2, fy); ctx.fillRect(w - pilW, 0, 2, fy);
      ctx.fillStyle = "#ECC048"; ctx.globalAlpha = 0.60;
      ctx.fillRect(0, 24, pilW, 2.2); ctx.fillRect(w - pilW, 24, pilW, 2.2);
      ctx.fillRect(0, fy - 14, pilW, 2.2); ctx.fillRect(w - pilW, fy - 14, pilW, 2.2);
      ctx.globalAlpha = 1;

      if (w >= 330) {
        drawHouseBanner(banOff, 14, banW, banH, "#9E1C22", "#F2C44C", "#ECC048");
        drawHouseBanner(w - banOff, 14, banW, banH, "#9E1C22", "#F2C44C", "#ECC048");
      }
      drawWallSconce(M.gTorchL[0], M.gTorchL[1], 0.92 * unit, "#FFFBE0", "#FF9A2E", "255,172,54", "#3E261A");
      drawWallSconce(M.gTorchR[0], M.gTorchR[1], 0.92 * unit, "#FFFBE0", "#FF9A2E", "255,172,54", "#3E261A");

      // (8 cây Nến Bay Đại Sảnh Đường được vẽ bồng bềnh nổi thật 60fps trong merch.js!)

      const gVig = ctx.createRadialGradient(cx, fy * 0.48, 30, cx, fy * 0.50, Math.max(w * 0.65, fy * 0.78));
      gVig.addColorStop(0, "rgba(0,0,0,0)"); gVig.addColorStop(0.65, "rgba(14,4,6,0.12)"); gVig.addColorStop(1, "rgba(8,2,3,0.56)");
      ctx.fillStyle = gVig; ctx.fillRect(0, 0, w, fy);

      // 4. SÀN ĐẠI SẢNH ĐƯỜNG (fy -> h): PHẢN CHIẾU THẬT MỜ + ĐÁ LÁT CỔ VÂN PROCEDURAL + THẢM NHUNG ĐỎ GẤM VÀNG!
      const flSnapH_px = Math.max(4, Math.round(Math.min(h, fy) * bgDpr));
      const flRefC = document.createElement("canvas");
      flRefC.width = c.width; flRefC.height = flSnapH_px;
      const frctx = flRefC.getContext("2d");
      frctx.translate(0, flSnapH_px); frctx.scale(1, -1);
      frctx.drawImage(c, 0, 0, c.width, flSnapH_px, 0, 0, c.width, flSnapH_px);

      ctx.save(); ctx.beginPath(); ctx.rect(0, fy, w, fh); ctx.clip();
      const flG = ctx.createLinearGradient(0, fy, 0, h);
      flG.addColorStop(0, "#140508"); flG.addColorStop(0.46, "#280D11"); flG.addColorStop(1, "#0C0305");
      ctx.fillStyle = flG; ctx.fillRect(0, fy, w, fh);

      // Phản chiếu mờ của vòm cửa hoàng hôn & 2 đuốc treo lên mặt phiến đá bóng
      const fStrip = 2;
      const fScale = (fy * 0.52) / Math.max(36, fh);
      for (let dy = 0; dy < fh; dy += fStrip) {
        const tF = dy / fh;
        const srcY_px = Math.min(flSnapH_px - 2, Math.max(0, dy * fScale * bgDpr));
        const srcH_px = Math.max(1, Math.min(flSnapH_px - srcY_px, fStrip * fScale * bgDpr));
        ctx.globalAlpha = 0.22 * (1 - tF * 0.68);
        ctx.drawImage(flRefC, 0, srcY_px, c.width, srcH_px, 0, fy + dy, w, fStrip + 0.5);
      }
      ctx.globalAlpha = 1;
      if (typeof releaseCanvas === "function") releaseCanvas(flRefC);

      // Vân đá lát cổ + Đường ron tụ điểm có bóng tối & viền bắt sáng
      applyWzStonePat(gStone.pat, 0, fy, w, fh, 0.18);
      const vpY = fy - fh * 1.7;
      for (let i = -5; i <= 5; i++) {
        const bx = cx + i * (w / 5.4);
        const tx = cx + (bx - cx) * ((fy - vpY) / (h - vpY));
        ctx.strokeStyle = "rgba(8,2,3,0.46)"; ctx.lineWidth = 1.25;
        ctx.beginPath(); ctx.moveTo(tx, fy); ctx.lineTo(bx, h); ctx.stroke();
        ctx.strokeStyle = "rgba(255,214,132,0.11)"; ctx.lineWidth = 0.65;
        ctx.beginPath(); ctx.moveTo(tx + 0.85, fy); ctx.lineTo(bx + 0.85, h); ctx.stroke();
      }
      [0.32, 0.66].forEach((r) => {
        const ly = fy + fh * r;
        ctx.strokeStyle = "rgba(8,2,3,0.40)"; ctx.lineWidth = 1.05;
        ctx.beginPath(); ctx.moveTo(0, ly); ctx.lineTo(w, ly); ctx.stroke();
        ctx.strokeStyle = "rgba(255,214,132,0.09)"; ctx.lineWidth = 0.65;
        ctx.beginPath(); ctx.moveTo(0, ly + 0.85); ctx.lineTo(w, ly + 0.85); ctx.stroke();
      });

      // Thảm nhung đỏ Gryffindor trải giữa Đại Sảnh Đường (có bóng đổ cạnh thảm + 2 viền gấm vàng + họa tiết thoi!)
      const traceRug = (pad = 0) => {
        ctx.beginPath();
        ctx.moveTo(cx - prx * 0.74 - pad, fy);
        ctx.lineTo(cx + prx * 0.74 + pad, fy);
        ctx.lineTo(cx + prx * 1.12 + pad * 1.4, h);
        ctx.lineTo(cx - prx * 1.12 - pad * 1.4, h);
        ctx.closePath();
      };
      traceRug(3.5);
      ctx.fillStyle = "rgba(6, 1, 2, 0.56)";
      ctx.fill();

      ctx.save();
      traceRug(0);
      const rugG = ctx.createLinearGradient(0, fy, 0, h);
      rugG.addColorStop(0, "rgba(128, 20, 26, 0.90)");
      rugG.addColorStop(0.50, "rgba(104, 15, 20, 0.94)");
      rugG.addColorStop(1, "rgba(68, 9, 13, 0.96)");
      ctx.fillStyle = rugG;
      ctx.fill();
      ctx.clip();
      // Hiệu ứng ánh nhung dệt dọc thân thảm
      const velvetG = ctx.createLinearGradient(cx - prx, fy, cx + prx, fy);
      velvetG.addColorStop(0, "rgba(0,0,0,0.28)");
      velvetG.addColorStop(0.28, "rgba(255,214,132,0.10)");
      velvetG.addColorStop(0.50, "rgba(255,236,178,0.14)");
      velvetG.addColorStop(0.72, "rgba(255,214,132,0.10)");
      velvetG.addColorStop(1, "rgba(0,0,0,0.28)");
      ctx.fillStyle = velvetG;
      ctx.fillRect(cx - prx * 1.2, fy, prx * 2.4, fh);
      // Viền gấm vàng kép & họa tiết thoi dọc 2 biên thảm
      [-1, 1].forEach((sd) => {
        ctx.strokeStyle = "rgba(244, 198, 86, 0.62)";
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(cx + sd * prx * 0.68, fy);
        ctx.lineTo(cx + sd * prx * 1.03, h);
        ctx.stroke();
      });
      ctx.restore();
      traceRug(0);
      ctx.strokeStyle = "rgba(238,192,76,0.68)"; ctx.lineWidth = 1.65; ctx.stroke();
      ctx.restore();

      drawCenterPedestalAndBeam("255,204,96", "rgba(255,250,224,0.94)", "#ECC048", 0.88, 0.28);

      if (typeof releaseCanvas === "function") releaseCanvas(gStone.tile);
      applyWzFilmGrain(0x47525999, 0.036, [3, 1, -1]);

      return _storeCabinetBgCache(cacheKey, c);
    }

    // =========================================================================
    // NHÀ 2: SLYTHERIN (emerald) v189 — ĐỢT 2 ULTRA MATTE PAINTING (HẦM ĐÁ NGẦM ĐÁY HỒ ĐEN & PHÒNG CHỨA BÍ MẬT)
    //   • Tường đá hầm ngầm phủ vân đá rêu procedural (128×128 PRNG) + vệt ẩm rỉ nước + ánh đuốc lục bảo hắt tường
    //   • Đá vòm nan quạt Gothic (Carved Stone Voussoirs) cho cả vòm chính & 2 vòm phụ PC + bệ đá chạm gân rắn
    //   • Đáy Hồ Đen đa tầng địa hình đá ngầm `wzNoise` + vân đá + caustic rim + di tích cột chìm ở vòm phụ
    //   • Giữ nguyên giải phẫu chuẩn của Mực Khổng Lồ & Tử xà Basilisk — nâng chất liệu vảy kim cương, giác hút & chiều sâu nước
    //   • Sàn hầm đá ướt (fy -> h): PHẢN CHIẾU THẬT CẮT LÁT GỢN ƯỚT + vân đá ướt + lối khảm đá lục bảo viền bạc + Film Grain!
    // =========================================================================
    if (houseId === "slytherin") {
      const sStone = createWzStoneTile(0x534C5902, [-4, 5, 1], "rgba(2, 12, 7, 0.48)", 24);

      // 1. Tường đá hầm ngầm Slytherin + Vân đá rêu ẩm procedural + Ánh đuốc lục bảo hắt tường + Vệt rỉ nước ẩm
      drawStoneMasonry(
        0, 0, w, fy,
        [[0, "#040E09"], [0.52, "#0B2117"], [1, "#040C08"]],
        "rgba(162,226,196,0.06)",
        "rgba(2,7,4,0.56)"
      );
      applyWzStonePat(sStone.pat, 0, 0, w, fy, 0.24);

      [M.sTorchL, M.sTorchR].forEach(([tx, ty]) => {
        const twG = ctx.createRadialGradient(tx, ty - 10, 4, tx, ty - 10, Math.max(w * 0.22, 112));
        twG.addColorStop(0, "rgba(74, 232, 158, 0.24)");
        twG.addColorStop(0.50, "rgba(24, 124, 78, 0.09)");
        twG.addColorStop(1, "rgba(6, 36, 22, 0)");
        ctx.fillStyle = twG;
        ctx.fillRect(0, 0, w, fy);
      });

      // Vệt ẩm & rêu đá hầm ngầm rỉ dọc từ gờ tường trên
      ctx.save();
      [pilW + 10, cx - archHW - 6, cx + archHW + 6, w - pilW - 10].forEach((sx, si) => {
        const stG = ctx.createLinearGradient(sx, 0, sx, fy * 0.55);
        stG.addColorStop(0, "rgba(2, 12, 7, 0.42)");
        stG.addColorStop(0.6, "rgba(6, 26, 17, 0.16)");
        stG.addColorStop(1, "rgba(6, 26, 17, 0)");
        ctx.strokeStyle = stG;
        ctx.lineWidth = 2.4 + (si % 2) * 1.1;
        ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx + (si % 2 === 0 ? 1.5 : -1.5), fy * 0.52); ctx.stroke();
      });
      ctx.restore();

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

      const drawUnderwaterLakeContent = (clipX0, clipW, isMainArch = true, archSeedOff = 0) => {
        const localCx = clipX0 + clipW * 0.5;

        // 2A. Lớp nước Hồ Đen 6 mốc sâu thẳm (Ngọc sáng mặt nước -> Rêu đậm -> Đáy vực huyền bí)
        const lakeG = ctx.createLinearGradient(0, archTop, 0, fy);
        lakeG.addColorStop(0, "#329D76");
        lakeG.addColorStop(0.13, "#196A50");
        lakeG.addColorStop(0.36, "#0B3E2E");
        lakeG.addColorStop(0.66, "#05231A");
        lakeG.addColorStop(0.89, "#03130E");
        lakeG.addColorStop(1, "#020907");
        ctx.fillStyle = lakeG;
        ctx.fillRect(clipX0, archTop, clipW, fy - archTop);

        const surfG = ctx.createRadialGradient(M.sSunX, M.sSurfaceY, 6, M.sSunX, M.sSurfaceY, Math.max(archHW * 1.12, 220));
        surfG.addColorStop(0, "rgba(226,255,242,0.82)");
        surfG.addColorStop(0.22, "rgba(116,242,188,0.42)");
        surfG.addColorStop(0.56, "rgba(28,142,96,0.15)");
        surfG.addColorStop(1, "rgba(6,32,22,0)");
        ctx.fillStyle = surfG;
        ctx.fillRect(clipX0, archTop, clipW, fy * 0.64);

        // Mặt sóng khúc xạ ánh sáng mặt hồ (nhiều dải gợn caustic mảnh tự nhiên)
        for (let r = 0; r < 7; r++) {
          const ry = archTop + 9 + r * 6.8;
          ctx.strokeStyle = `rgba(216,255,240,${(0.36 - r * 0.044).toFixed(3)})`;
          ctx.lineWidth = Math.max(0.55, 1.55 - r * 0.17);
          ctx.beginPath();
          ctx.moveTo(clipX0, ry);
          ctx.bezierCurveTo(
            clipX0 + clipW * 0.28, ry - 4.2 + (r % 2) * 1.8,
            clipX0 + clipW * 0.68, ry + 4.0 - (r % 2) * 1.6,
            clipX0 + clipW, ry - 0.8
          );
          ctx.stroke();
        }

        if (isMainArch) {
          // Bóng thuyền năm nhất & dây neo lơ lửng dưới mặt Hồ Đen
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

        // 2B. Vách đá đáy hồ tầng xa PHÁ CẠNH ĐA TẦN (`wzNoise`) + Cột đá cổ chìm (tăng chiều sâu 2 vòm phụ PC!)
        ctx.save();
        const farSteps = 18;
        ctx.beginPath();
        ctx.moveTo(clipX0 - 4, fy);
        for (let i = 0; i <= farSteps; i++) {
          const u = i / farSteps;
          const x = (clipX0 - 4) + u * (clipW + 8);
          const y = fy * 0.54 + Math.sin(u * Math.PI * 2.5 + archSeedOff) * (fy * 0.055) + wzNoise(u * 4.4, 1.8 + archSeedOff) * (fy * 0.036);
          ctx.lineTo(x, y);
        }
        ctx.lineTo(clipX0 + clipW + 4, fy);
        ctx.closePath();
        const farLakeRockG = ctx.createLinearGradient(0, fy * 0.44, 0, fy);
        farLakeRockG.addColorStop(0, "rgba(10, 56, 40, 0.54)");
        farLakeRockG.addColorStop(0.55, "rgba(5, 32, 22, 0.72)");
        farLakeRockG.addColorStop(1, "rgba(3, 18, 12, 0.86)");
        ctx.fillStyle = farLakeRockG;
        ctx.fill();
        ctx.clip();
        applyWzStonePat(sStone.pat, clipX0, fy * 0.42, clipW, fy * 0.58, 0.14);
        ctx.restore();

        // Ở 2 vòm phụ PC: dựng thêm bóng cột đá cổ đổ nát mờ dưới nước để tạo chiều sâu hành lang đáy hồ
        if (!isMainArch) {
          ctx.save();
          ctx.globalAlpha = 0.48;
          const colX = localCx + (archSeedOff > 0 ? -clipW * 0.12 : clipW * 0.12);
          const colG = ctx.createLinearGradient(colX - 8, 0, colX + 8, 0);
          colG.addColorStop(0, "#041811"); colG.addColorStop(0.6, "#0B3325"); colG.addColorStop(1, "#185A42");
          ctx.fillStyle = colG;
          ctx.beginPath();
          ctx.moveTo(colX - 6, fy); ctx.lineTo(colX - 5.5, fy * 0.54);
          ctx.lineTo(colX + 1.5, fy * 0.50); ctx.lineTo(colX + 6, fy * 0.56);
          ctx.lineTo(colX + 6.5, fy); ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = "rgba(154,240,204,0.34)"; ctx.lineWidth = 0.85;
          ctx.beginPath(); ctx.moveTo(colX - 5.5, fy * 0.54); ctx.lineTo(colX + 1.5, fy * 0.50); ctx.lineTo(colX + 6, fy * 0.56); ctx.stroke();
          ctx.restore();
        }

        if (isMainArch) {
          // 2C. MỰC KHỔNG LỒ HỒ ĐEN (Giữ nguyên giải phẫu chuẩn Tapered Splines + thêm giác hút tinh tế & rim sáng!)
          ctx.save();
          ctx.translate(M.sSquidX, M.sSquidY);
          ctx.scale(unit * 0.94, unit * 0.94);
          const tentacleCfgs = [
            { p0: [6, -5],  c1: [-16, -20], c2: [-40, -6],  p1: [-68, -14], w0: 3.4, w1: 0.4, a: 0.56, club: true, suckers: true },
            { p0: [5, -2],  c1: [-18, -8],  c2: [-42, 6],   p1: [-72, 2],   w0: 3.2, w1: 0.4, a: 0.54, club: true, suckers: true },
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
            tg.addColorStop(1, "rgba(10,58,42,0.08)");
            ctx.fillStyle = tg;
            traceTaperedSpline(pts, ws, false);
            ctx.fill();

            // Giác hút nhỏ bắt sáng nhẹ dọc mặt dưới 2 xúc tu săn mồi dài
            if (tc.suckers) {
              ctx.fillStyle = "rgba(136, 232, 194, 0.24)";
              for (let si = 3; si < pts.length - 2; si += 2) {
                ctx.beginPath();
                ctx.arc(pts[si][0], pts[si][1] + ws[si] * 0.42, Math.max(0.45, ws[si] * 0.26), 0, Math.PI * 2);
                ctx.fill();
              }
            }
          });

          const mantG = ctx.createLinearGradient(6, -24, 44, -2);
          mantG.addColorStop(0, "rgba(26,104,76,0.74)");
          mantG.addColorStop(0.50, "rgba(7,38,27,0.80)");
          mantG.addColorStop(1, "rgba(4,22,16,0.86)");
          ctx.fillStyle = mantG;
          ctx.beginPath();
          ctx.moveTo(28, -21); ctx.bezierCurveTo(38, -28, 48, -26, 52, -19); ctx.bezierCurveTo(46, -12, 38, -9, 28, -11); ctx.closePath(); ctx.fill();
          ctx.beginPath();
          ctx.moveTo(4, -5); ctx.bezierCurveTo(10, -14, 24, -22, 46, -19); ctx.bezierCurveTo(36, -8, 22, -2, 8, 2); ctx.bezierCurveTo(3, 1, 2, -2, 4, -5); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = "rgba(182,252,222,0.52)"; ctx.lineWidth = 1.1;
          ctx.beginPath(); ctx.moveTo(6, -7); ctx.bezierCurveTo(14, -15, 28, -22, 48, -19); ctx.stroke();
          ctx.restore();

          drawWzSoftWisps([[M.sSquidX - 10, M.sSquidY + 4, mainHW * 0.56, 28, -0.06, 0.65]], "36,136,98", 0.22);

          // 2D. THÁNH ĐIỆN PHÒNG CHỨA BÍ MẬT CHÌM DƯỚI ĐÁY HỒ + VÂN ĐÁ + CỬA KHÓA 7 RẮN + ĐÀI TINH THỂ NGỌC LỤC BẢO
          ctx.save();
          const ruinX = M.sBrazierX;
          const ruinBaseY = fy * 0.86;
          const ruinSc = unit * 0.94;
          ctx.translate(ruinX, ruinBaseY);
          ctx.scale(ruinSc, ruinSc);

          // Cửa khóa 7 rắn tròn sâu khối (recessed AO + tia sáng lục bảo rò nhẹ từ kẽ cửa!)
          ctx.save();
          ctx.translate(0, -34);
          const vaultG = ctx.createRadialGradient(0, 0, 3, 0, 0, 27);
          vaultG.addColorStop(0, "rgba(28,112,78,0.62)");
          vaultG.addColorStop(0.68, "rgba(6,28,20,0.78)");
          vaultG.addColorStop(1, "rgba(4,20,14,0)");
          ctx.fillStyle = vaultG; ctx.beginPath(); ctx.arc(0, 0, 27, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = "rgba(2, 10, 6, 0.72)"; ctx.lineWidth = 2.6;
          ctx.beginPath(); ctx.arc(0, 0, 20.8, 0, Math.PI * 2); ctx.stroke();
          ctx.strokeStyle = "rgba(154,242,200,0.42)"; ctx.lineWidth = 1.25;
          ctx.beginPath(); ctx.arc(0, 0, 20, 0, Math.PI * 2); ctx.stroke();
          ctx.strokeStyle = "rgba(148,238,196,0.26)"; ctx.lineWidth = 0.85;
          ctx.beginPath(); ctx.arc(0, 0, 14.5, 0, Math.PI * 2); ctx.stroke();
          ctx.beginPath(); ctx.arc(0, 0, 7.2, 0, Math.PI * 2); ctx.stroke();
          for (let k = 0; k < 7; k++) {
            const a = (Math.PI * 2 * k) / 7 - Math.PI * 0.5;
            ctx.beginPath(); ctx.moveTo(Math.cos(a) * 14.5, Math.sin(a) * 14.5); ctx.lineTo(Math.cos(a) * 20, Math.sin(a) * 20); ctx.stroke();
            ctx.fillStyle = "rgba(182, 250, 218, 0.50)";
            ctx.beginPath(); ctx.arc(Math.cos(a) * 17.2, Math.sin(a) * 17.2, 1.05, 0, Math.PI * 2); ctx.fill();
          }
          ctx.restore();

          // Hai cột đá xẻ rãnh (fluted columns) phủ vân đá + nứt phong hóa + rêu rủ
          [[-32, -62, 11, 74], [21, -54, 11, 66]].forEach(([px0, py0, pw, ph]) => {
            ctx.save();
            ctx.beginPath(); ctx.rect(px0, py0, pw, ph); ctx.clip();
            const colG = ctx.createLinearGradient(px0, 0, px0 + pw, 0);
            colG.addColorStop(0, "#051B13"); colG.addColorStop(0.55, "#0C3828"); colG.addColorStop(1, "#1F7454");
            ctx.fillStyle = colG; ctx.fillRect(px0, py0, pw, ph);
            applyWzStonePat(sStone.pat, px0, py0, pw, ph, 0.24);
            ctx.strokeStyle = "rgba(3,14,10,0.60)"; ctx.lineWidth = 0.85;
            ctx.beginPath();
            ctx.moveTo(px0 + pw * 0.34, py0 + 3); ctx.lineTo(px0 + pw * 0.34, py0 + ph);
            ctx.moveTo(px0 + pw * 0.68, py0 + 3); ctx.lineTo(px0 + pw * 0.68, py0 + ph);
            ctx.stroke();
            ctx.restore();
            ctx.fillStyle = "#175C43"; ctx.fillRect(px0 - 2.6, py0 - 3.6, pw + 5.2, 4.2);
            ctx.strokeStyle = "rgba(182,250,220,0.48)"; ctx.lineWidth = 0.85;
            ctx.beginPath(); ctx.moveTo(px0 - 2.6, py0 - 3.6); ctx.lineTo(px0 + pw + 2.6, py0 - 3.6); ctx.stroke();
          });

          // Vòm đá gãy đổ phủ vân & rêu rủ mềm
          ctx.save();
          ctx.beginPath(); ctx.moveTo(-22, -62); ctx.quadraticCurveTo(-8, -82, 4, -76); ctx.lineTo(2, -68); ctx.quadraticCurveTo(-8, -73, -19, -56); ctx.closePath();
          ctx.fillStyle = "#092D20"; ctx.fill();
          ctx.clip();
          applyWzStonePat(sStone.pat, -24, -84, 30, 30, 0.22);
          ctx.restore();
          ctx.strokeStyle = "rgba(182,250,220,0.44)"; ctx.lineWidth = 0.9;
          ctx.beginPath(); ctx.moveTo(-22, -62); ctx.quadraticCurveTo(-8, -82, 4, -76); ctx.stroke();

          // Đài tinh thể Ngọc Lục Bảo đa diện phát quang
          ctx.save(); ctx.translate(0, -10);
          ctx.fillStyle = "#072218"; ctx.strokeStyle = "rgba(154,238,200,0.42)"; ctx.lineWidth = 0.9;
          ctx.beginPath(); ctx.moveTo(-9.5, 14); ctx.lineTo(-5.2, -2); ctx.lineTo(5.2, -2); ctx.lineTo(9.5, 14); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.save(); ctx.globalCompositeOperation = "screen";
          const brHalo = ctx.createRadialGradient(0, -11, 2, 0, -11, 36);
          brHalo.addColorStop(0, "rgba(224,255,240,0.90)"); brHalo.addColorStop(0.28, "rgba(74,238,166,0.48)"); brHalo.addColorStop(0.65, "rgba(22,138,88,0.14)"); brHalo.addColorStop(1, "rgba(22,138,88,0)");
          ctx.fillStyle = brHalo; ctx.beginPath(); ctx.arc(0, -11, 36, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
          [[-4.2, -10.5, -0.25, "#36D88C", "#9CFFD0"], [0, -19.0, 0.02, "#78F6BC", "#E8FFF5"], [4.6, -11.5, 0.28, "#26B872", "#86F6C4"]].forEach(([ox, hy0, rot, colA, colB]) => {
            ctx.save(); ctx.translate(ox, -2); ctx.rotate(rot);
            const crG = ctx.createLinearGradient(-2.4, 0, 2.4, hy0);
            crG.addColorStop(0, colA); crG.addColorStop(1, colB);
            ctx.fillStyle = crG;
            ctx.beginPath(); ctx.moveTo(-2.5, 0); ctx.lineTo(-1.8, hy0 * 0.72); ctx.lineTo(0, hy0); ctx.lineTo(1.8, hy0 * 0.72); ctx.lineTo(2.5, 0); ctx.closePath(); ctx.fill();
            ctx.strokeStyle = "rgba(240,255,248,0.65)"; ctx.lineWidth = 0.55;
            ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, hy0); ctx.stroke();
            ctx.restore();
          });
          ctx.restore();
          ctx.restore();

          // (Tử xà Basilisk 24-frame bơi uốn lượn 60fps trong merch.js!)
        }

        // 2F. Đáy Hồ Đen tiền cảnh PHÁ CẠNH ĐA TẦN (`wzNoise`) + Vân đá + Caustic rim ánh ngọc!
        const bedSteps = 22;
        const bedPts = [];
        for (let i = 0; i <= bedSteps; i++) {
          const u = i / bedSteps;
          const x = (clipX0 - 4) + u * (clipW + 8);
          const dip = Math.exp(-Math.pow((u - 0.48) / 0.28, 2)) * (fy * 0.09);
          const y = fy * 0.74 + dip + wzNoise(u * 4.8, 5.2 + archSeedOff) * (fy * 0.032);
          bedPts.push([x, y]);
        }
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(clipX0 - 4, fy);
        bedPts.forEach(([px0, py0]) => ctx.lineTo(px0, py0));
        ctx.lineTo(clipX0 + clipW + 4, fy);
        ctx.closePath();
        const bedG = ctx.createLinearGradient(0, fy * 0.70, 0, fy);
        bedG.addColorStop(0, "#052017");
        bedG.addColorStop(0.55, "#03150F");
        bedG.addColorStop(1, "#020B08");
        ctx.fillStyle = bedG;
        ctx.fill();
        ctx.clip();
        applyWzStonePat(sStone.pat, clipX0, fy * 0.68, clipW, fy * 0.34, 0.22);
        // Diện đá ngầm bắt ánh caustic sáng phía trên
        for (let p = 2; p < bedSteps - 2; p += 5) {
          const [pkX, pkY] = bedPts[p];
          const fg = ctx.createLinearGradient(pkX, pkY, pkX, pkY + 26 * unit);
          fg.addColorStop(0, "rgba(126, 236, 188, 0.24)");
          fg.addColorStop(1, "rgba(6, 32, 22, 0)");
          ctx.fillStyle = fg;
          ctx.beginPath();
          ctx.moveTo(pkX - 10 * unit, pkY + 3); ctx.lineTo(pkX, pkY); ctx.lineTo(pkX + 12 * unit, pkY + 4); ctx.lineTo(pkX + 8 * unit, pkY + 26 * unit); ctx.lineTo(pkX - 8 * unit, pkY + 24 * unit);
          ctx.closePath(); ctx.fill();
        }
        ctx.restore();

        ctx.strokeStyle = "rgba(148,242,198,0.36)"; ctx.lineWidth = 0.98;
        ctx.beginPath();
        bedPts.forEach(([px0, py0], idx) => { if (idx === 0) ctx.moveTo(px0, py0); else ctx.lineTo(px0, py0); });
        ctx.stroke();

        // Rong biển hậu cảnh mờ sâu (rong biển tiền cảnh uốn lượn 12-frame sống động 60fps ở merch.js!)
        const drawBgKelp = (kx, kh, wBase, col) => {
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.moveTo(kx - wBase, fy);
          ctx.bezierCurveTo(kx - wBase - 7, fy - kh * 0.35, kx + 5, fy - kh * 0.70, kx - 1, fy - kh);
          ctx.bezierCurveTo(kx + 8, fy - kh * 0.68, kx + wBase - 2, fy - kh * 0.34, kx + wBase, fy);
          ctx.closePath(); ctx.fill();
        };
        drawBgKelp(clipX0 + clipW * 0.19, 64, 2.8, "rgba(14,72,50,0.44)");
        drawBgKelp(clipX0 + clipW * 0.80, 66, 2.8, "rgba(14,72,50,0.44)");

        drawWzFeatheredRays({
          srcX: M.sSunX, srcY: M.sSurfaceY,
          coreRgb: "212,255,238", midRgb: "74,222,162", edgeRgb: "16,104,72",
          alpha: 0.28, targets: [-0.34, -0.10, 0.14, 0.34], raySpread: 0.21,
        });

        // Lưới kính chì hình thoi cực nhẹ
        ctx.strokeStyle = "rgba(176,232,208,0.065)"; ctx.lineWidth = 0.7;
        for (let d = -fy; d < clipW + fy; d += 20) {
          ctx.beginPath();
          ctx.moveTo(clipX0 + d, archTop); ctx.lineTo(clipX0 + d - fy * 0.62, fy);
          ctx.moveTo(clipX0 + d, archTop); ctx.lineTo(clipX0 + d + fy * 0.62, fy);
          ctx.stroke();
        }
        drawWzSoftWisps([[localCx, fy * 0.94, clipW * 0.54, 22, 0, 1]], "84,214,158", 0.20);
      };

      // 2G. Hai vòm phụ PC (nếu wide) + Đá vòm nan quạt Gothic (Voussoirs)
      if (isWide && sideHW >= 24) {
        [cx - mainHW - sideGap - sideHW, cx + mainHW + sideGap + sideHW].forEach((scx, sIdx) => {
          ctx.save();
          tracePointedArch(scx, archTop + 26, sideHW, fy, 0.44);
          ctx.save(); ctx.clip();
          drawUnderwaterLakeContent(scx - sideHW, sideHW * 2, false, sIdx === 0 ? -2.4 : 2.4);
          ctx.restore();
          drawGothicArchVoussoirs(scx, archTop + 26, sideHW, fy, 0.44, "#153829", "#06160E", "rgba(2,8,5,0.78)", "rgba(156,226,204,0.34)");
          ctx.strokeStyle = "rgba(2,8,5,0.88)"; ctx.lineWidth = 3.6; ctx.stroke();
          ctx.strokeStyle = "rgba(186,216,224,0.48)"; ctx.lineWidth = 1.2; ctx.stroke();
          ctx.restore();
        });
      }

      // 2H. Vòm chính trung tâm + Đá vòm nan quạt Gothic (Voussoirs) sâu khối!
      ctx.save();
      tracePointedArch(cx, archTop, mainHW, fy, 0.44);
      ctx.save(); ctx.clip();
      drawUnderwaterLakeContent(cx - mainHW, mainHW * 2, true, 0);
      ctx.strokeStyle = "rgba(5,18,12,0.44)"; ctx.lineWidth = 1.5;
      [cx - mainHW * 0.68, cx + mainHW * 0.68].forEach((mx) => {
        ctx.beginPath(); ctx.moveTo(mx, archTop + 34); ctx.lineTo(mx, fy); ctx.stroke();
      });
      ctx.strokeStyle = "rgba(196,224,232,0.22)"; ctx.lineWidth = 0.65;
      [cx - mainHW * 0.68, cx + mainHW * 0.68].forEach((mx) => {
        ctx.beginPath(); ctx.moveTo(mx, archTop + 34); ctx.lineTo(mx, fy); ctx.stroke();
      });
      ctx.restore();
      drawGothicArchVoussoirs(cx, archTop, mainHW, fy, 0.44, "#1B4634", "#081C13", "rgba(2,9,5,0.82)", "rgba(186,232,220,0.46)");
      ctx.strokeStyle = "rgba(2,8,5,0.88)"; ctx.lineWidth = 4.6; ctx.stroke();
      ctx.strokeStyle = "rgba(198,224,232,0.68)"; ctx.lineWidth = 1.55; ctx.stroke();
      tracePointedArch(cx, archTop + 8, mainHW - 8, fy, 0.44);
      ctx.strokeStyle = "rgba(138,236,186,0.34)"; ctx.lineWidth = 0.85; ctx.stroke();
      ctx.restore();

      // Bệ đá chân vòm phủ vân đá
      [-1, 1].forEach((side) => {
        ctx.save();
        ctx.translate(cx + side * (mainHW + 1), fy);
        ctx.scale(side * unit * 0.9, unit * 0.9);
        const plG = ctx.createLinearGradient(-8, -14, 10, 0);
        plG.addColorStop(0, "#123A2A"); plG.addColorStop(1, "#05140D");
        ctx.fillStyle = plG;
        ctx.strokeStyle = "rgba(182,226,214,0.38)"; ctx.lineWidth = 0.95;
        ctx.beginPath(); ctx.moveTo(-9, 0); ctx.lineTo(-7, -10); ctx.lineTo(8, -10); ctx.lineTo(10, 0); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = "rgba(196,238,224,0.30)";
        ctx.fillRect(-6, -10, 13, 1.3);
        ctx.restore();
      });

      drawApexHouseCrest(cx, archTop, Math.min(14.5, fy * 0.048), "slytherin");

      // 3. Hai trụ đá chạm khắc Gothic 2 bên (phủ vân đá rêu ẩm + chỉ bạc cổ)
      [0, w - pilW].forEach((px0, idx) => {
        ctx.save();
        ctx.beginPath(); ctx.rect(px0, 0, pilW, fy); ctx.clip();
        const pG = ctx.createLinearGradient(px0, 0, px0 + pilW, 0);
        if (idx === 0) {
          pG.addColorStop(0, "#040F0A"); pG.addColorStop(0.70, "#0A2016"); pG.addColorStop(1, "#143828");
        } else {
          pG.addColorStop(0, "#143828"); pG.addColorStop(0.30, "#0A2016"); pG.addColorStop(1, "#040F0A");
        }
        ctx.fillStyle = pG;
        ctx.fillRect(px0, 0, pilW, fy);
        applyWzStonePat(sStone.pat, px0, 0, pilW, fy, 0.28);
        ctx.restore();
      });
      ctx.fillStyle = "rgba(176,232,208,0.22)";
      ctx.fillRect(pilW - 2, 0, 2, fy); ctx.fillRect(w - pilW, 0, 2, fy);
      ctx.fillStyle = "#C8DCE2"; ctx.globalAlpha = 0.56;
      ctx.fillRect(0, 24, pilW, 2.2); ctx.fillRect(w - pilW, 24, pilW, 2.2);
      ctx.fillRect(0, fy - 14, pilW, 2.2); ctx.fillRect(w - pilW, fy - 14, pilW, 2.2);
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

      // 4. SÀN HẦM ĐÁ ƯỚT SLYTHERIN (fy -> h): PHẢN CHIẾU THẬT CẮT LÁT GỢN ƯỚT + ĐÁ LÁT CỔ VÂN PROCEDURAL + LỐI ĐÁ LỤC BẢO VIỀN BẠC!
      const sFlSnapH_px = Math.max(4, Math.round(Math.min(h, fy) * bgDpr));
      const sFlRefC = document.createElement("canvas");
      sFlRefC.width = c.width; sFlRefC.height = sFlSnapH_px;
      const sfrctx = sFlRefC.getContext("2d");
      sfrctx.translate(0, sFlSnapH_px); sfrctx.scale(1, -1);
      sfrctx.drawImage(c, 0, 0, c.width, sFlSnapH_px, 0, 0, c.width, sFlSnapH_px);

      ctx.save(); ctx.beginPath(); ctx.rect(0, fy, w, fh); ctx.clip();
      const sFlG = ctx.createLinearGradient(0, fy, 0, h);
      sFlG.addColorStop(0, "#04110B"); sFlG.addColorStop(0.46, "#0B2418"); sFlG.addColorStop(1, "#020906");
      ctx.fillStyle = sFlG; ctx.fillRect(0, fy, w, fh);

      // Phản chiếu thật của các vòm kính Hồ Đen & đuốc lửa xanh trên phiến đá ẩm ướt
      const sfStrip = 2;
      const sfScale = (fy * 0.56) / Math.max(36, fh);
      for (let dy = 0; dy < fh; dy += sfStrip) {
        const tF = dy / fh;
        const srcY_px = Math.min(sFlSnapH_px - 2, Math.max(0, dy * sfScale * bgDpr));
        const srcH_px = Math.max(1, Math.min(sFlSnapH_px - srcY_px, sfStrip * sfScale * bgDpr));
        const dampShift = Math.sin(dy * 0.48) * (0.8 + tF * 2.0);
        ctx.globalAlpha = 0.28 * (1 - tF * 0.64);
        ctx.drawImage(sFlRefC, 0, srcY_px, c.width, srcH_px, dampShift - 4, fy + dy, w + 8, sfStrip + 0.5);
      }
      ctx.globalAlpha = 1;
      if (typeof releaseCanvas === "function") releaseCanvas(sFlRefC);

      // Vân đá phiến ướt + Đường ron tụ điểm sâu khối (rãnh tối + mép bắt sáng bạc)
      applyWzStonePat(sStone.pat, 0, fy, w, fh, 0.18);
      const vpY = fy - fh * 1.65;
      for (let i = -5; i <= 5; i++) {
        const bx = cx + i * (w / 5.4);
        const tx = cx + (bx - cx) * ((fy - vpY) / (h - vpY));
        ctx.strokeStyle = "rgba(1, 7, 4, 0.52)"; ctx.lineWidth = 1.25;
        ctx.beginPath(); ctx.moveTo(tx, fy); ctx.lineTo(bx, h); ctx.stroke();
        ctx.strokeStyle = "rgba(176, 236, 208, 0.12)"; ctx.lineWidth = 0.65;
        ctx.beginPath(); ctx.moveTo(tx + 0.85, fy); ctx.lineTo(bx + 0.85, h); ctx.stroke();
      }
      [0.32, 0.66].forEach((r) => {
        const ly = fy + fh * r;
        ctx.strokeStyle = "rgba(1, 7, 4, 0.44)"; ctx.lineWidth = 1.05;
        ctx.beginPath(); ctx.moveTo(0, ly); ctx.lineTo(w, ly); ctx.stroke();
        ctx.strokeStyle = "rgba(176, 236, 208, 0.10)"; ctx.lineWidth = 0.65;
        ctx.beginPath(); ctx.moveTo(0, ly + 0.85); ctx.lineTo(w, ly + 0.85); ctx.stroke();
      });

      // Lối hành lang đá cẩm thạch lục bảo đánh bóng viền khảm bạc chính giữa hầm Slytherin
      const traceAisle = (pad = 0) => {
        ctx.beginPath();
        ctx.moveTo(cx - prx * 0.74 - pad, fy);
        ctx.lineTo(cx + prx * 0.74 + pad, fy);
        ctx.lineTo(cx + prx * 1.12 + pad * 1.4, h);
        ctx.lineTo(cx - prx * 1.12 - pad * 1.4, h);
        ctx.closePath();
      };
      traceAisle(3.2);
      ctx.fillStyle = "rgba(1, 6, 4, 0.52)";
      ctx.fill();

      ctx.save();
      traceAisle(0);
      const aisleG = ctx.createLinearGradient(0, fy, 0, h);
      aisleG.addColorStop(0, "rgba(10, 44, 29, 0.76)");
      aisleG.addColorStop(0.50, "rgba(8, 36, 24, 0.82)");
      aisleG.addColorStop(1, "rgba(4, 20, 14, 0.90)");
      ctx.fillStyle = aisleG;
      ctx.fill();
      ctx.clip();
      const sheenG = ctx.createLinearGradient(cx - prx, fy, cx + prx, fy);
      sheenG.addColorStop(0, "rgba(0,0,0,0.26)");
      sheenG.addColorStop(0.30, "rgba(148,242,196,0.12)");
      sheenG.addColorStop(0.50, "rgba(218,255,238,0.18)");
      sheenG.addColorStop(0.70, "rgba(148,242,196,0.12)");
      sheenG.addColorStop(1, "rgba(0,0,0,0.26)");
      ctx.fillStyle = sheenG;
      ctx.fillRect(cx - prx * 1.2, fy, prx * 2.4, fh);
      [-1, 1].forEach((sd) => {
        ctx.strokeStyle = "rgba(204, 232, 238, 0.54)";
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.moveTo(cx + sd * prx * 0.68, fy);
        ctx.lineTo(cx + sd * prx * 1.03, h);
        ctx.stroke();
      });
      ctx.restore();
      traceAisle(0);
      ctx.strokeStyle = "rgba(198,226,232,0.58)"; ctx.lineWidth = 1.45; ctx.stroke();

      const reflG = ctx.createRadialGradient(cx, fy + fh * 0.25, 10, cx, fy + fh * 0.55, w * 0.48);
      reflG.addColorStop(0, "rgba(92,226,162,0.26)"); reflG.addColorStop(0.6, "rgba(32,126,84,0.10)"); reflG.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = reflG; ctx.fillRect(0, fy, w, fh);
      ctx.restore();

      drawCenterPedestalAndBeam("122,238,180", "rgba(232,255,244,0.92)", "#C8DCE2", 0.86, 0.26);

      if (typeof releaseCanvas === "function") releaseCanvas(sStone.tile);
      applyWzFilmGrain(0x534C5999, 0.036, [-1, 3, 1]);

      return _storeCabinetBgCache(cacheKey, c);
    }

    // =========================================================================
    // NHÀ 3: RAVENCLAW (midnight) v194 ULTRA MATTE PAINTING — ĐÀI THIÊN VĂN ĐÊM NGÂN HÀ & HỒ ĐÓNG BĂNG ÁNH TRĂNG
    //   • Tường đá cổ & trụ Gothic phủ vân đá phiến xanh đêm procedural (128×128 PRNG) + Đá vòm nan quạt Gothic (Voussoirs)
    //   • 2 Đèn lồng tường đồng cổ Đài Thiên Văn hắt ánh sao ấm đối lập chất đá xanh đêm
    //   • Bầu trời Ngân Hà 2 lớp tinh vân + 170 sao đa cấp & 2 chòm sao đồng cổ + Trăng 3D có biển tối (lunar maria)
    //   • Núi tuyết Cao nguyên Scotland 3 tầng phá cạnh đa tần (`wzNoise`) + sườn tuyết ánh trăng + rãnh băng + vân đá
    //   • Quần thể Tháp Ravenclaw & Cầu Đá Vòm Nhọn tuyết phủ + Kính viễn vọng đồng cổ trên ban công Đài Thiên Văn
    //   • Mặt Hồ Đóng Băng có PHẢN CHIẾU THẬT LẬT TRỤC Y + vết nứt băng pha lê + rừng thông tuyết 2 bờ (chừa thoáng sân khấu cho Hươu Đực 60fps!)
    //   • Sàn cẩm thạch xanh đêm có phản chiếu thật mờ + lối cẩm thạch viền đồng cổ kép + Film Grain!
    // =========================================================================
    if (houseId === "ravenclaw") {
      const rStone = createWzStoneTile(0x52415603, [-3, 1, 7], "rgba(2, 6, 18, 0.48)", 24);
      const rRand = makeWzPrng(0x52415645);

      // 1. Tường đá Tháp Thiên Văn + Vân đá phiến procedural + Quầng đèn lồng tường đồng cổ hắt ấm
      drawStoneMasonry(
        0, 0, w, fy,
        [[0, "#030815"], [0.52, "#0B1733"], [1, "#040A1A"]],
        "rgba(176,214,255,0.06)",
        "rgba(2,5,14,0.56)"
      );
      applyWzStonePat(rStone.pat, 0, 0, w, fy, 0.24);

      [M.rLanternL, M.rLanternR].forEach(([lx, ly]) => {
        const lwG = ctx.createRadialGradient(lx, ly - 6, 4, lx, ly - 6, Math.max(w * 0.22, 108));
        lwG.addColorStop(0, "rgba(255, 212, 130, 0.22)");
        lwG.addColorStop(0.45, "rgba(116, 178, 252, 0.10)");
        lwG.addColorStop(1, "rgba(10, 22, 52, 0)");
        ctx.fillStyle = lwG;
        ctx.fillRect(0, 0, w, fy);
      });

      const iceY = fy * 0.815;

      // 2. CỬA SỔ VÒM NHỌN ĐÀI THIÊN VĂN MỞ RA ĐÊM NGÂN HÀ & HỒ ĐÓNG BĂNG
      ctx.save();
      tracePointedArch(cx, archTop, archHW, fy, 0.48);
      ctx.save();
      ctx.clip();

      // 2A. Bầu trời đêm sâu 6 mốc + Dải Ngân Hà 2 lớp tinh vân (băng lam & tím thiên hà) + đường bụi tối giữa sống Ngân Hà
      const skyG = ctx.createLinearGradient(0, archTop, 0, fy);
      skyG.addColorStop(0, "#01040E");
      skyG.addColorStop(0.20, "#06112C");
      skyG.addColorStop(0.44, "#0E2350");
      skyG.addColorStop(0.68, "#183A76");
      skyG.addColorStop(0.86, "#255194");
      skyG.addColorStop(1, "#3469B0");
      ctx.fillStyle = skyG;
      ctx.fillRect(cx - archHW, archTop, archHW * 2, fy - archTop);

      ctx.save();
      ctx.translate(cx - archHW * 0.08, fy * 0.34);
      ctx.rotate(-0.34);
      ctx.scale(1, 0.27);
      const mwOuter = ctx.createRadialGradient(0, 0, 12, 0, 0, archHW * 1.32);
      mwOuter.addColorStop(0, "rgba(208,238,255,0.34)");
      mwOuter.addColorStop(0.32, "rgba(134,178,250,0.20)");
      mwOuter.addColorStop(0.64, "rgba(156,118,228,0.12)");
      mwOuter.addColorStop(1, "rgba(10,20,48,0)");
      ctx.fillStyle = mwOuter;
      ctx.beginPath(); ctx.arc(0, 0, archHW * 1.32, 0, Math.PI * 2); ctx.fill();

      const mwCore = ctx.createRadialGradient(-archHW * 0.16, -8, 4, -archHW * 0.16, -8, archHW * 0.72);
      mwCore.addColorStop(0, "rgba(240,250,255,0.28)");
      mwCore.addColorStop(0.50, "rgba(170,214,255,0.12)");
      mwCore.addColorStop(1, "rgba(120,170,245,0)");
      ctx.fillStyle = mwCore;
      ctx.beginPath(); ctx.arc(-archHW * 0.16, -8, archHW * 0.72, 0, Math.PI * 2); ctx.fill();

      // Dải bụi vũ trụ tối mảnh cắt nhẹ tạo chiều sâu thiên văn thật
      const dustRift = ctx.createRadialGradient(archHW * 0.05, 4, 2, archHW * 0.05, 4, archHW * 0.64);
      dustRift.addColorStop(0, "rgba(4,10,28,0.28)");
      dustRift.addColorStop(0.55, "rgba(4,10,28,0.10)");
      dustRift.addColorStop(1, "rgba(4,10,28,0)");
      ctx.fillStyle = dustRift;
      ctx.beginPath(); ctx.ellipse(archHW * 0.05, 4, archHW * 0.64, archHW * 0.14, 0.04, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // 170 ngôi sao sắc nét đa cấp độ + 2 chòm sao Ravenclaw nối nét đồng cổ thanh mảnh
      for (let i = 0; i < 170; i++) {
        const sx = (cx - archHW) + rRand() * (archHW * 2);
        const sy = archTop + 8 + rRand() * (fy * 0.62);
        const sr = i % 15 === 0 ? 1.55 : i % 4 === 0 ? 0.96 : 0.54;
        ctx.fillStyle = i % 8 === 0 ? "rgba(255,234,178,0.92)" : i % 5 === 0 ? "rgba(234,248,255,0.88)" : "rgba(182,218,255,0.58)";
        ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
        if (i % 34 === 0) {
          ctx.strokeStyle = "rgba(234,248,255,0.62)"; ctx.lineWidth = 0.62;
          ctx.beginPath(); ctx.moveTo(sx - 4.4, sy); ctx.lineTo(sx + 4.4, sy); ctx.moveTo(sx, sy - 4.4); ctx.lineTo(sx, sy + 4.4); ctx.stroke();
        }
      }

      [
        [[cx - archHW * 0.50, fy * 0.27], [cx - archHW * 0.34, fy * 0.20], [cx - archHW * 0.16, fy * 0.28], [cx - archHW * 0.26, fy * 0.39], [cx - archHW * 0.45, fy * 0.36]],
        [[cx - archHW * 0.06, fy * 0.15], [cx + archHW * 0.08, fy * 0.12], [cx + archHW * 0.21, fy * 0.17], [cx + archHW * 0.14, fy * 0.24]],
      ].forEach((pts) => {
        ctx.strokeStyle = "rgba(232,190,112,0.34)"; ctx.lineWidth = 0.78;
        ctx.beginPath();
        pts.forEach(([px0, py0], idx) => { if (idx === 0) ctx.moveTo(px0, py0); else ctx.lineTo(px0, py0); });
        ctx.stroke();
        pts.forEach(([px0, py0]) => {
          const sg = ctx.createRadialGradient(px0, py0, 0.3, px0, py0, 4.4);
          sg.addColorStop(0, "rgba(255,248,216,0.95)"); sg.addColorStop(1, "rgba(232,190,112,0)");
          ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(px0, py0, 4.4, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#FFF6D8"; ctx.beginPath(); ctx.arc(px0, py0, 1.55, 0, Math.PI * 2); ctx.fill();
        });
      });

      // 2B. Mặt Trăng Tròn 3D sắc nét (vành sáng bạc + biển mặt trăng lunar maria nhiều lớp + hào quang 3 tầng) + Mây đêm viền bạc
      const moonR = 19.5;
      const moonHalo = ctx.createRadialGradient(M.rMoonX, M.rMoonY, 9, M.rMoonX, M.rMoonY, 112);
      moonHalo.addColorStop(0, "rgba(248,252,255,0.84)");
      moonHalo.addColorStop(0.26, "rgba(164,218,255,0.36)");
      moonHalo.addColorStop(0.62, "rgba(88,150,238,0.11)");
      moonHalo.addColorStop(1, "rgba(18,40,86,0)");
      ctx.fillStyle = moonHalo;
      ctx.beginPath(); ctx.arc(M.rMoonX, M.rMoonY, 112, 0, Math.PI * 2); ctx.fill();

      ctx.save();
      ctx.beginPath(); ctx.arc(M.rMoonX, M.rMoonY, moonR, 0, Math.PI * 2); ctx.clip();
      const moonBodyG = ctx.createRadialGradient(M.rMoonX - 5, M.rMoonY - 5, 2, M.rMoonX, M.rMoonY, moonR * 1.05);
      moonBodyG.addColorStop(0, "#FFFFFF");
      moonBodyG.addColorStop(0.64, "#EDF6FF");
      moonBodyG.addColorStop(0.88, "#C6DCF4");
      moonBodyG.addColorStop(1, "#9BBBE0");
      ctx.fillStyle = moonBodyG;
      ctx.fillRect(M.rMoonX - moonR, M.rMoonY - moonR, moonR * 2, moonR * 2);
      // Các vùng biển tối (lunar maria) mềm tự nhiên
      [
        [-5.8, -4.4, 5.8, 4.4, -0.3, 0.24],
        [4.8, -6.2, 3.8, 3.0, 0.4, 0.20],
        [6.2, 4.2, 4.6, 3.6, -0.2, 0.22],
        [-2.2, 6.0, 4.2, 2.8, 0.2, 0.16],
        [0.8, -1.2, 3.0, 2.4, 0.1, 0.15],
      ].forEach(([ox, oy, rxm, rym, rot, al]) => {
        ctx.fillStyle = `rgba(120,152,196,${al})`;
        ctx.beginPath(); ctx.ellipse(M.rMoonX + ox, M.rMoonY + oy, rxm, rym, rot, 0, Math.PI * 2); ctx.fill();
      });
      ctx.restore();
      ctx.strokeStyle = "rgba(255,255,255,0.72)"; ctx.lineWidth = 0.85;
      ctx.beginPath(); ctx.arc(M.rMoonX, M.rMoonY, moonR, 0, Math.PI * 2); ctx.stroke();

      drawWzSoftWisps([
        [cx - archHW * 0.30, fy * 0.16, archHW * 0.44, 7.2, -0.05, 0.84],
        [cx + archHW * 0.16, fy * 0.12, archHW * 0.38, 6.4, -0.02, 0.72],
      ], "176,222,255", 0.20);

      const rCloudSc = Math.min(archHW / 185, 1.20);
      const rCloudOpt = {
        topCol: "#305892", midCol: "#172E5A", botCol: "#0A1530",
        shadeCol: "rgba(4,10,26,0.46)", bounceCol: "rgba(170,218,255,0.26)",
        rimCol: "rgba(244,252,255,0.94)", glowRgb: "182,228,255", glowAlpha: 0.30,
        sunDir: 1, litFromBottom: false, alpha: 0.86,
      };
      drawWzPainterlyCloud(cx - archHW * 0.44, fy * 0.30, 0.96 * rCloudSc, { ...rCloudOpt, variant: 1 });
      drawWzPainterlyCloud(M.rMoonX - 18, M.rMoonY + 18, 0.98 * rCloudSc, { ...rCloudOpt, variant: 0, sunDir: 1, alpha: 0.84 });
      drawWzPainterlyCloud(cx - archHW * 0.06, fy * 0.21, 0.72 * rCloudSc, { ...rCloudOpt, variant: 2, alpha: 0.72 });

      // 2C. DÃY NÚI TUYẾT CAO NGUYÊN SCOTLAND 3 TẦNG PHÁ CẠNH ĐA TẦN (`wzNoise`) + VÂN ĐÁ + RÃNH TUYẾT ÁNH TRĂNG!
      const farRSteps = 28;
      ctx.fillStyle = "rgba(24,54,104,0.68)";
      ctx.beginPath();
      ctx.moveTo(cx - archHW - 4, fy);
      for (let i = 0; i <= farRSteps; i++) {
        const u = i / farRSteps;
        const x = (cx - archHW - 4) + u * (archHW * 2 + 8);
        const y = fy * 0.51 + Math.sin(u * Math.PI * 3.2) * (fy * 0.044) + wzNoise(u * 4.4, 1.5) * (fy * 0.036);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(cx + archHW + 4, fy);
      ctx.closePath(); ctx.fill();

      drawWzSoftWisps([[cx, fy * 0.58, archHW * 0.88, 22, 0, 0.78]], "146,198,248", 0.22);

      const midRSteps = 30;
      const rMtRidge = [];
      for (let i = 0; i <= midRSteps; i++) {
        const u = i / midRSteps;
        const x = (cx - archHW * 1.04) + u * (archHW * 2.08);
        const valleyDip = Math.exp(-Math.pow((u - 0.46) / 0.24, 2)) * (fy * 0.14);
        const y = fy * 0.53 + valleyDip + wzNoise(u * 4.6, 5.1) * (fy * 0.046);
        rMtRidge.push([x, y]);
      }

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cx - archHW * 1.04, fy);
      rMtRidge.forEach(([px0, py0]) => ctx.lineTo(px0, py0));
      ctx.lineTo(cx + archHW * 1.04, fy);
      ctx.closePath();
      const rMtG = ctx.createLinearGradient(0, fy * 0.48, 0, fy * 0.86);
      rMtG.addColorStop(0, "#1C3C74");
      rMtG.addColorStop(0.54, "#0E2148");
      rMtG.addColorStop(1, "#060F24");
      ctx.fillStyle = rMtG;
      ctx.fill();
      ctx.clip();

      // Các diện sườn núi tuyết đón ánh trăng bạc (sườn hướng về Mặt Trăng bên phải!) + rãnh băng tuyết couloirs
      for (let p = 3; p < midRSteps - 3; p += 5) {
        const [pkX, pkY] = rMtRidge[p];
        const [rtX, rtY] = rMtRidge[Math.min(midRSteps, p + 2)];
        const mg = ctx.createLinearGradient(pkX, pkY, rtX, pkY + 46 * unit);
        mg.addColorStop(0, "rgba(232,246,255,0.48)");
        mg.addColorStop(0.52, "rgba(136,194,248,0.20)");
        mg.addColorStop(1, "rgba(18,40,86,0)");
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.moveTo(pkX, pkY); ctx.lineTo(rtX, rtY); ctx.lineTo(rtX - 8 * unit, pkY + 48 * unit); ctx.lineTo(pkX - 10 * unit, pkY + 34 * unit);
        ctx.closePath(); ctx.fill();

        // Khe bóng lam đậm bên sườn trái khuất trăng tạo khối đá núi tuyết
        const [lfX, lfY] = rMtRidge[Math.max(0, p - 2)];
        ctx.fillStyle = "rgba(4, 10, 26, 0.34)";
        ctx.beginPath();
        ctx.moveTo(pkX, pkY); ctx.lineTo(lfX, lfY); ctx.lineTo(lfX - 4 * unit, pkY + 44 * unit); ctx.lineTo(pkX - 8 * unit, pkY + 36 * unit);
        ctx.closePath(); ctx.fill();
      }
      applyWzStonePat(rStone.pat, cx - archHW, fy * 0.45, archHW * 2, fy * 0.44, 0.16);
      ctx.restore();

      ctx.strokeStyle = "rgba(224,244,255,0.54)"; ctx.lineWidth = 1.0;
      ctx.beginPath();
      rMtRidge.forEach(([px0, py0], idx) => { if (idx === 0) ctx.moveTo(px0, py0); else ctx.lineTo(px0, py0); });
      ctx.stroke();

      // 2D. QUẦN THỂ THÁP RAVENCLAW & ĐÀI THIÊN VĂN TUYẾT ÁNH TRĂNG + CẦU ĐÁ VÒM NHỌN + CÚ TUYẾT HEDWIG!
      const rtBaseY = iceY;

      // 1. Cú tuyết Hedwig sải cánh cong Bézier tinh tế bay lướt trên nền Dải Ngân Hà
      ctx.save();
      const owlX = cx - archHW * 0.24;
      const owlY = fy * 0.34;
      const owlSc = Math.min(unit * 0.72, 0.90);
      ctx.translate(owlX, owlY);
      ctx.rotate(-0.14);
      ctx.scale(owlSc, owlSc);
      const owlAura = ctx.createRadialGradient(0, 0, 1, 0, 0, 17);
      owlAura.addColorStop(0, "rgba(236,248,255,0.48)"); owlAura.addColorStop(1, "rgba(148,204,255,0)");
      ctx.fillStyle = owlAura; ctx.beginPath(); ctx.arc(0, 0, 17, 0, Math.PI * 2); ctx.fill();
      const owlG = ctx.createLinearGradient(-16, -6, 16, 4);
      owlG.addColorStop(0, "#CEE6FA"); owlG.addColorStop(0.5, "#FFFFFF"); owlG.addColorStop(1, "#C2DEF8");
      ctx.fillStyle = owlG;
      ctx.beginPath();
      ctx.moveTo(0, -1.8);
      ctx.bezierCurveTo(-5, -8.8, -13, -9.4, -19.5, -3.2);
      ctx.bezierCurveTo(-13, -3.8, -8, -1.5, -2.5, 1.4);
      ctx.quadraticCurveTo(0, 4.8, 2.5, 1.4);
      ctx.bezierCurveTo(8, -1.5, 13, -3.8, 19.5, -3.2);
      ctx.bezierCurveTo(13, -9.4, 5, -8.8, 0, -1.8);
      ctx.closePath(); ctx.fill();
      ctx.restore();

      const drawMoonLancet = (wx, wy, ww, wh, glowR = 5.5, alpha = 0.92) => {
        if (glowR > 0) {
          const wg = ctx.createRadialGradient(wx, wy - wh * 0.45, 0.4, wx, wy - wh * 0.45, glowR);
          wg.addColorStop(0, `rgba(255,238,166,${(0.50 * alpha).toFixed(2)})`);
          wg.addColorStop(1, "rgba(255,186,78,0)");
          ctx.fillStyle = wg; ctx.beginPath(); ctx.arc(wx, wy - wh * 0.45, glowR, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = `rgba(255,244,194,${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.moveTo(wx - ww * 0.5, wy);
        ctx.lineTo(wx - ww * 0.5, wy - wh * 0.68);
        ctx.quadraticCurveTo(wx, wy - wh * 1.12, wx + ww * 0.5, wy - wh * 0.68);
        ctx.lineTo(wx + ww * 0.5, wy);
        ctx.closePath(); ctx.fill();
      };

      const drawSnowGothicSpire = (cfg) => {
        const {
          x, baseY, w: tw, h: th, roofH,
          corbel = false, bartizans = 0, dormers = false, observatory = false,
          winRows = 2, haze = 0,
        } = cfg;
        const topY = baseY - th;
        ctx.save();
        if (haze > 0) ctx.globalAlpha = 1 - haze;

        // 1. Thân tháp trụ 3D có vân đá phiến procedural (trái tối sâu -> phải bắt ánh trăng bạc!)
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(x - tw * 0.54, baseY);
        ctx.lineTo(x - tw * 0.49, topY);
        ctx.lineTo(x + tw * 0.49, topY);
        ctx.lineTo(x + tw * 0.54, baseY);
        ctx.closePath();
        const shG = ctx.createLinearGradient(x - tw * 0.5, 0, x + tw * 0.5, 0);
        shG.addColorStop(0, "#050D20");
        shG.addColorStop(0.52, "#0D2046");
        shG.addColorStop(0.84, "#264F8E");
        shG.addColorStop(1, "#5888C6");
        ctx.fillStyle = shG;
        ctx.fill();
        ctx.clip();
        applyWzStonePat(rStone.pat, x - tw * 0.6, topY, tw * 1.2, th + 2, 0.22);
        // Bóng AO ngay dưới hành lang corbel/mái
        ctx.fillStyle = "rgba(2, 6, 16, 0.52)";
        ctx.fillRect(x - tw * 0.56, topY, tw * 1.12, 5.2 * unit);
        ctx.restore();

        ctx.strokeStyle = "rgba(198,230,255,0.28)"; ctx.lineWidth = 0.72;
        for (let st = 1; st <= 2; st++) {
          const sy = baseY - th * (st * 0.34);
          ctx.beginPath(); ctx.moveTo(x - tw * 0.50, sy); ctx.lineTo(x + tw * 0.50, sy); ctx.stroke();
        }

        // 2. Hành lang đá loe corbel / machicolations
        if (corbel) {
          const cH = 4.8 * unit;
          const cW = tw * 1.24;
          const cG = ctx.createLinearGradient(x - cW * 0.5, 0, x + cW * 0.5, 0);
          cG.addColorStop(0, "#061026"); cG.addColorStop(0.64, "#16356A"); cG.addColorStop(1, "#5080C0");
          ctx.fillStyle = cG;
          ctx.beginPath();
          ctx.moveTo(x - tw * 0.49, topY + 3.2);
          ctx.lineTo(x - cW * 0.5, topY + 0.4);
          ctx.lineTo(x - cW * 0.5, topY - cH);
          ctx.lineTo(x + cW * 0.5, topY - cH);
          ctx.lineTo(x + cW * 0.5, topY + 0.4);
          ctx.lineTo(x + tw * 0.49, topY + 3.2);
          ctx.closePath(); ctx.fill();
          ctx.fillStyle = "rgba(3,8,20,0.68)";
          const brN = Math.max(3, Math.round(cW / 4.2));
          for (let bi = 0; bi < brN; bi++) {
            const bx = x - cW * 0.44 + (bi + 0.5) * ((cW * 0.88) / brN);
            ctx.fillRect(bx - 0.75, topY - cH + 1.0, 1.5, 2.5);
          }
          ctx.strokeStyle = "rgba(232,248,255,0.74)"; ctx.lineWidth = 1.0;
          ctx.beginPath(); ctx.moveTo(x - cW * 0.24, topY - cH); ctx.lineTo(x + cW * 0.50, topY - cH); ctx.stroke();
        }

        // 3. Đài Thiên Văn vòm mở ánh vàng ấm trên đỉnh Tháp Ravenclaw chính
        const roofBaseY = corbel ? topY - 4.4 * unit : topY;
        if (observatory) {
          const gH = 7.8 * unit;
          ctx.fillStyle = "#08142E";
          ctx.fillRect(x - tw * 0.52, roofBaseY - gH, tw * 1.04, gH);
          [-tw * 0.28, 0, tw * 0.28].forEach((ox) => {
            drawMoonLancet(x + ox, roofBaseY - 0.6, tw * 0.19, gH * 0.76, 5.8, 0.94);
          });
          // Cột đồng mảnh chia vòm Đài Thiên Văn
          ctx.fillStyle = "rgba(218, 170, 96, 0.58)";
          [-tw * 0.14, tw * 0.14].forEach((ox) => {
            ctx.fillRect(x + ox - 0.5, roofBaseY - gH, 1.0, gH);
          });
        }

        // 4. Mái chóp đá phiến cong mềm + Lớp tuyết ánh trăng bám dày mép phải + Chóp vòng đồng thiên văn!
        const rBase = observatory ? roofBaseY - 7.8 * unit : roofBaseY;
        const rHalfW = tw * (corbel ? 0.68 : 0.62);
        const rTipY = rBase - roofH;

        const rG = ctx.createLinearGradient(x - rHalfW, rBase, x + rHalfW, rBase);
        rG.addColorStop(0, "#060F24");
        rG.addColorStop(0.54, "#122A58");
        rG.addColorStop(1, "#3A68A6");
        ctx.fillStyle = rG;
        ctx.beginPath();
        ctx.moveTo(x - rHalfW, rBase + 1.0);
        ctx.quadraticCurveTo(x - rHalfW * 0.42, rBase - roofH * 0.34, x, rTipY);
        ctx.quadraticCurveTo(x + rHalfW * 0.42, rBase - roofH * 0.34, x + rHalfW, rBase + 1.0);
        ctx.quadraticCurveTo(x, rBase - 1.2, x - rHalfW, rBase + 1.0);
        ctx.closePath(); ctx.fill();

        const snowG = ctx.createLinearGradient(x, rTipY, x + rHalfW, rBase);
        snowG.addColorStop(0, "rgba(248,253,255,0.95)");
        snowG.addColorStop(0.65, "rgba(204,234,255,0.74)");
        snowG.addColorStop(1, "rgba(154,206,250,0.46)");
        ctx.fillStyle = snowG;
        ctx.beginPath();
        ctx.moveTo(x, rTipY);
        ctx.quadraticCurveTo(x + rHalfW * 0.42, rBase - roofH * 0.34, x + rHalfW, rBase + 0.8);
        ctx.quadraticCurveTo(x + rHalfW * 0.45, rBase - 0.6, x + rHalfW * 0.16, rBase + 0.2);
        ctx.quadraticCurveTo(x + rHalfW * 0.16, rBase - roofH * 0.38, x, rTipY);
        ctx.closePath(); ctx.fill();

        ctx.strokeStyle = "rgba(236,248,255,0.88)"; ctx.lineWidth = 0.88;
        ctx.beginPath();
        ctx.moveTo(x, rTipY - 8.2 * unit); ctx.lineTo(x, rTipY);
        ctx.quadraticCurveTo(x + rHalfW * 0.42, rBase - roofH * 0.34, x + rHalfW, rBase + 0.8);
        ctx.stroke();

        // Vòng hỗn thiên cầu đồng nhỏ (armillary finial) trên đỉnh Tháp Đài Thiên Văn
        if (observatory) {
          ctx.strokeStyle = "rgba(232, 186, 108, 0.86)"; ctx.lineWidth = 0.85;
          ctx.beginPath(); ctx.arc(x, rTipY - 5.2 * unit, 2.4 * unit, 0, Math.PI * 2); ctx.stroke();
        }

        // 5. Cửa sổ mái dormer nhọn & Chòi treo bartizan bên hông tháp
        if (dormers) {
          const dx0 = x + rHalfW * 0.32;
          const dy0 = rBase - roofH * 0.24;
          ctx.fillStyle = "#1B3B72";
          ctx.fillRect(dx0 - 2.2 * unit, dy0 - 4.2 * unit, 4.4 * unit, 4.8 * unit);
          ctx.beginPath(); ctx.moveTo(dx0 - 3.0 * unit, dy0 - 4.2 * unit); ctx.lineTo(dx0, dy0 - 10.2 * unit); ctx.lineTo(dx0 + 3.0 * unit, dy0 - 4.2 * unit); ctx.closePath(); ctx.fill();
          drawMoonLancet(dx0, dy0 + 0.2, 1.8 * unit, 3.4 * unit, 3.6, 0.92);
        }
        if (bartizans !== 0) {
          const sides = bartizans === 2 ? [-1, 1] : [bartizans];
          sides.forEach((sd) => {
            const bx = x + sd * (tw * 0.56);
            const by = topY + th * 0.26;
            const bw = Math.max(4.2, tw * 0.25);
            const bh = Math.min(18 * unit, th * 0.28);
            ctx.fillStyle = sd > 0 ? "#285090" : "#07122A";
            ctx.beginPath(); ctx.moveTo(bx - bw * 0.5, by); ctx.lineTo(bx + bw * 0.5, by); ctx.lineTo(bx - sd * bw * 0.3, by + 6.0); ctx.closePath(); ctx.fill();
            ctx.fillRect(bx - bw * 0.5, by - bh, bw, bh);
            ctx.beginPath();
            ctx.moveTo(bx - bw * 0.68, by - bh);
            ctx.quadraticCurveTo(bx - bw * 0.25, by - bh - 4.2, bx, by - bh - 11.5);
            ctx.quadraticCurveTo(bx + bw * 0.25, by - bh - 4.2, bx + bw * 0.68, by - bh);
            ctx.closePath(); ctx.fill();
            drawMoonLancet(bx, by - bh * 0.35, 1.5, 3.2, 3.4, 0.88);
          });
        }

        // 6. Các tầng cửa sổ vòm nhọn sáng vàng ấm
        if (winRows > 0 && haze < 0.28) {
          for (let r = 0; r < winRows; r++) {
            const wy = topY + 12 * unit + r * Math.min(16 * unit, (th - 18 * unit) / Math.max(1, winRows));
            if (wy > baseY - 6) break;
            if (tw >= 16 * unit) {
              drawMoonLancet(x - tw * 0.20, wy, 2.1 * unit, 4.4 * unit, 5.0, r % 2 === 0 ? 0.94 : 0.72);
              drawMoonLancet(x + tw * 0.18, wy + 1.5, 2.0 * unit, 4.0 * unit, 4.6, r % 2 === 1 ? 0.92 : 0.68);
            } else {
              drawMoonLancet(x + tw * 0.05, wy, 1.9 * unit, 4.0 * unit, 4.4, 0.86);
            }
          }
        }
        ctx.restore();
      };

      // Lớp tháp xa phủ sương xanh đêm
      drawSnowGothicSpire({ x: cx - archHW * 0.42, baseY: rtBaseY - 4, w: 10 * unit, h: 42 * unit, roofH: 20 * unit, winRows: 1, haze: 0.34 });
      drawSnowGothicSpire({ x: cx + archHW * 0.35, baseY: rtBaseY - 4, w: 11 * unit, h: 48 * unit, roofH: 22 * unit, corbel: true, winRows: 1, haze: 0.30 });

      // Cây Cầu Đá Vòm Nhọn Gothic phủ tuyết nối 2 cụm tháp + Đèn bão vàng ấm soi xuống sương thung lũng
      const brTopY = fy * 0.72;
      const brL = cx - archHW * 0.56;
      const brR = cx + archHW * 0.50;
      ctx.save();
      const brG = ctx.createLinearGradient(0, brTopY, 0, brTopY + 12);
      brG.addColorStop(0, "#1D3E74"); brG.addColorStop(1, "#071228");
      ctx.fillStyle = brG;
      ctx.fillRect(brL, brTopY, brR - brL, 5.4);
      ctx.strokeStyle = "rgba(238,250,255,0.82)"; ctx.lineWidth = 1.25;
      ctx.beginPath(); ctx.moveTo(brL, brTopY); ctx.lineTo(brR, brTopY); ctx.stroke();
      const archN = 6;
      const archStep = (brR - brL) / archN;
      for (let ai = 0; ai < archN; ai++) {
        const ax0 = brL + ai * archStep;
        ctx.fillStyle = "#071228";
        ctx.fillRect(ax0, brTopY + 5.4, 2.9, fy * 0.14);
        ctx.fillStyle = "rgba(136,194,250,0.38)";
        ctx.fillRect(ax0 + 2.0, brTopY + 5.4, 0.9, fy * 0.14);
        ctx.strokeStyle = "#0E234A"; ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(ax0 + 2.9, brTopY + 13.8);
        ctx.quadraticCurveTo(ax0 + archStep * 0.5, brTopY + 4.4, ax0 + archStep, brTopY + 13.8);
        ctx.stroke();
        if (ai > 0 && ai < archN) {
          const lG = ctx.createRadialGradient(ax0 + 1.4, brTopY - 2.2, 0.2, ax0 + 1.4, brTopY - 2.2, 6.2);
          lG.addColorStop(0, "rgba(255,244,186,0.98)"); lG.addColorStop(0.5, "rgba(255,190,82,0.38)"); lG.addColorStop(1, "rgba(255,184,74,0)");
          ctx.fillStyle = lG; ctx.beginPath(); ctx.arc(ax0 + 1.4, brTopY - 2.2, 6.2, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#FFF8D0"; ctx.beginPath(); ctx.arc(ax0 + 1.4, brTopY - 2.2, 0.9, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.restore();

      // Cụm Tháp tiền cảnh hai bên
      drawSnowGothicSpire({ x: cx + archHW * 0.50, baseY: rtBaseY,     w: 19 * unit, h: 68 * unit, roofH: 34 * unit, corbel: true, bartizans: 2,  dormers: true, observatory: true, winRows: 3 });
      drawSnowGothicSpire({ x: cx + archHW * 0.68, baseY: rtBaseY + 2, w: 13 * unit, h: 48 * unit, roofH: 24 * unit, corbel: true, bartizans: 0,  dormers: false, winRows: 2 });
      drawSnowGothicSpire({ x: cx - archHW * 0.58, baseY: rtBaseY,     w: 17 * unit, h: 60 * unit, roofH: 30 * unit, corbel: true, bartizans: -1, dormers: true,  winRows: 3 });
      drawSnowGothicSpire({ x: cx - archHW * 0.74, baseY: rtBaseY + 3, w: 12 * unit, h: 42 * unit, roofH: 21 * unit, corbel: false, bartizans: 0, dormers: false, winRows: 2 });

      // Rừng thông tuyết hữu cơ đa tầng ôm 2 bờ Hồ Đóng Băng (mở thoáng toàn bộ mặt hồ băng ở giữa cho Hươu Đực 60fps!)
      const drawSnowyLakePine = (px0, py0, sc, litDir = 1) => {
        ctx.save();
        ctx.translate(px0, py0);
        ctx.scale(sc, sc);
        ctx.fillStyle = "#050E22";
        ctx.fillRect(-1.2, -16, 2.4, 18);
        [
          [-23.5, 3.2, 6.4], [-18.2, 5.0, 6.8], [-12.6, 6.8, 7.0], [-6.8, 8.4, 7.0], [-1.5, 9.6, 6.8],
        ].forEach(([by, hw, bh], bi) => {
          const lean = bi % 2 === 0 ? 0.5 : -0.4;
          ctx.fillStyle = "#061128";
          ctx.beginPath();
          ctx.moveTo(0, by - bh);
          ctx.quadraticCurveTo(hw * 0.52, by - bh * 0.2, hw + lean, by + 1.2);
          ctx.quadraticCurveTo(hw * 0.38, by - 0.8, 0, by + 0.6);
          ctx.quadraticCurveTo(-hw * 0.38, by - 0.8, -hw + lean, by + 1.2);
          ctx.quadraticCurveTo(-hw * 0.52, by - bh * 0.2, 0, by - bh);
          ctx.closePath(); ctx.fill();
          // Tuyết ánh trăng bạc phủ trên mép cành hướng về mặt trăng
          ctx.fillStyle = "rgba(216, 240, 255, 0.34)";
          ctx.beginPath();
          ctx.moveTo(0, by - bh);
          ctx.quadraticCurveTo(litDir * hw * 0.52, by - bh * 0.22, litDir * hw * 0.92 + lean, by + 0.8);
          ctx.quadraticCurveTo(litDir * hw * 0.36, by - 1.0, 0, by - 1.0);
          ctx.closePath(); ctx.fill();
        });
        ctx.restore();
      };

      [
        [cx - archHW * 0.92, iceY + 3, 1.02 * unit, 1],
        [cx - archHW * 0.78, iceY + 2, 0.88 * unit, 1],
        [cx - archHW * 0.64, iceY + 2, 0.70 * unit, 1],
        [cx - archHW * 0.52, iceY + 3, 0.54 * unit, 1],
        [cx + archHW * 0.92, iceY + 3, 1.02 * unit, -1],
        [cx + archHW * 0.79, iceY + 2, 0.86 * unit, -1],
        [cx + archHW * 0.66, iceY + 2, 0.68 * unit, -1],
        [cx + archHW * 0.54, iceY + 3, 0.52 * unit, -1],
      ].forEach(([tx0, ty0, tsc, ldir]) => drawSnowyLakePine(tx0, ty0, tsc, ldir));

      // Sương thung lũng bạc mờ nhẹ dọc chân núi & bờ hồ
      drawWzSoftWisps([
        [cx - archHW * 0.24, fy * 0.79, archHW * 0.58, 20, -0.04, 0.84],
        [cx + archHW * 0.26, fy * 0.80, archHW * 0.56, 18, 0.04, 0.80],
      ], "184,228,255", 0.26);

      // 2E. MẶT HỒ ĐÓNG BĂNG — PHẢN CHIẾU THẬT LẬT TRỤC Y (FROSTED ICE REAL REFLECTION!) + VẾT NỨT BĂNG PHA LÊ
      const iceSnapH_px = Math.max(4, Math.round(Math.min(h, iceY + 2) * bgDpr));
      const iceRefC = document.createElement("canvas");
      iceRefC.width = c.width; iceRefC.height = iceSnapH_px;
      const irctx = iceRefC.getContext("2d");
      irctx.translate(0, iceSnapH_px); irctx.scale(1, -1);
      irctx.drawImage(c, 0, 0, c.width, iceSnapH_px, 0, 0, c.width, iceSnapH_px);

      const iceH = Math.max(20, fy - iceY);
      const iceG = ctx.createLinearGradient(0, iceY, 0, fy);
      iceG.addColorStop(0, "#0C2046");
      iceG.addColorStop(0.45, "#193A72");
      iceG.addColorStop(1, "#08142C");
      ctx.fillStyle = iceG;
      ctx.fillRect(cx - archHW, iceY, archHW * 2, iceH);

      // Ghép ảnh phản chiếu thật của Trăng, Tháp Ravenclaw, Cầu Đá & Đèn bão lật xuống mặt băng (nhòe nhẹ kiểu mặt băng mờ!)
      const iStrip = 1.5;
      const iScale = (iceY * 0.64) / Math.max(24, iceH);
      for (let dy = 0; dy < iceH; dy += iStrip) {
        const tF = dy / iceH;
        const srcY_px = Math.min(iceSnapH_px - 2, Math.max(0, dy * iScale * bgDpr));
        const srcH_px = Math.max(1, Math.min(iceSnapH_px - srcY_px, iStrip * iScale * bgDpr));
        const frostShift = Math.sin(dy * 0.52) * (0.8 + tF * 2.4);
        ctx.globalAlpha = 0.58 - tF * 0.26;
        ctx.drawImage(iceRefC, 0, srcY_px, c.width, srcH_px, frostShift - 6, iceY + dy, w + 12, iStrip + 0.6);
      }
      ctx.globalAlpha = 1;
      if (typeof releaseCanvas === "function") releaseCanvas(iceRefC);

      // Lớp sương băng lam trong mờ + Dải phản quang ánh trăng dọc mặt hồ băng
      const iceTintG = ctx.createLinearGradient(0, iceY, 0, fy);
      iceTintG.addColorStop(0, "rgba(14, 34, 72, 0.22)");
      iceTintG.addColorStop(0.55, "rgba(24, 58, 112, 0.30)");
      iceTintG.addColorStop(1, "rgba(8, 18, 42, 0.56)");
      ctx.fillStyle = iceTintG;
      ctx.fillRect(cx - archHW, iceY, archHW * 2, iceH);

      const moonColX = M.rMoonX * 0.78 + cx * 0.22;
      const iceRef = ctx.createRadialGradient(moonColX, iceY + 12, 4, moonColX, iceY + 18, archHW * 0.62);
      iceRef.addColorStop(0, "rgba(236,248,255,0.52)");
      iceRef.addColorStop(0.45, "rgba(136,196,252,0.22)");
      iceRef.addColorStop(1, "rgba(136,196,252,0)");
      ctx.fillStyle = iceRef;
      ctx.fillRect(cx - archHW, iceY, archHW * 2, iceH);

      // Các vết nứt băng pha lê tinh tế (crystalline ice fracture lines) & gợn tuyết xốp trên mặt hồ đóng băng
      ctx.strokeStyle = "rgba(220, 244, 255, 0.22)";
      ctx.lineWidth = 0.72;
      [
        [[cx - archHW * 0.44, iceY + iceH * 0.26], [cx - archHW * 0.20, iceY + iceH * 0.42], [cx - archHW * 0.06, iceY + iceH * 0.36], [cx + archHW * 0.14, iceY + iceH * 0.56]],
        [[cx + archHW * 0.48, iceY + iceH * 0.30], [cx + archHW * 0.24, iceY + iceH * 0.48], [cx + archHW * 0.08, iceY + iceH * 0.68]],
        [[cx - archHW * 0.20, iceY + iceH * 0.42], [cx - archHW * 0.30, iceY + iceH * 0.70]],
      ].forEach((pts) => {
        ctx.beginPath();
        pts.forEach(([px0, py0], idx) => { if (idx === 0) ctx.moveTo(px0, py0); else ctx.lineTo(px0, py0); });
        ctx.stroke();
      });

      for (let ri = 0; ri < 12; ri++) {
        const tR = (ri + 0.5) / 12;
        const ry = iceY + 3 + tR * (iceH - 12);
        const rw = (10 + (ri % 4) * 8) * (0.65 + tR * 0.75);
        const rxOff = Math.sin(ri * 2.7) * (archHW * 0.16);
        ctx.strokeStyle = ri % 2 === 0 ? "rgba(238,250,255,0.48)" : "rgba(164,212,255,0.28)";
        ctx.lineWidth = 0.85;
        ctx.beginPath(); ctx.moveTo(moonColX + rxOff - rw * 0.5, ry); ctx.lineTo(moonColX + rxOff + rw * 0.5, ry); ctx.stroke();
      }

      // (Thần Hộ Mệnh Hươu Đực Silver Stag Patronus sẽ được vẽ nâng cấp + chuyển động 60fps ở Đợt nhỏ 2 trong merch.js — nền mặt hồ băng sạch 100% không trùng bóng!)

      // 2F. Khung sườn đồng cổ Đài Thiên Văn & Vòng Thiên Cầu Astrolabe mảnh khắc chia độ
      ctx.save();
      ctx.translate(cx, archTop + fy * 0.28);
      ctx.strokeStyle = "rgba(218,168,94,0.20)"; ctx.lineWidth = 1.05;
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

      ctx.strokeStyle = "rgba(216,164,86,0.22)"; ctx.lineWidth = 1.15;
      [-0.58, -0.26, 0.26, 0.58].forEach((f) => {
        ctx.beginPath(); ctx.moveTo(cx, archTop + 2); ctx.quadraticCurveTo(cx + archHW * f * 1.15, fy * 0.45, cx + archHW * f, fy); ctx.stroke();
      });
      [0.34, 0.64].forEach((ry) => {
        ctx.beginPath(); ctx.moveTo(cx - archHW, fy * ry); ctx.quadraticCurveTo(cx, fy * (ry - 0.08), cx + archHW, fy * ry); ctx.stroke();
      });

      drawWzFeatheredRays({
        srcX: M.rMoonX, srcY: M.rMoonY,
        coreRgb: "238,248,255", midRgb: "148,204,255", edgeRgb: "74,132,226",
        alpha: 0.22, targets: [-0.36, -0.14, 0.08, 0.26], raySpread: 0.21,
      });

      // Kính viễn vọng đồng cổ Đài Thiên Văn (Antique Brass Astronomy Telescope) đặt gọn gờ phải ban công, chĩa lên bầu trời sao
      ctx.save();
      const scX = Math.min(cx + archHW - 22 * unit, M.rScopeX);
      const scY = fy - 11;
      const scS = Math.min(unit * 0.82, 1.0);
      ctx.translate(scX, scY);
      ctx.scale(scS, scS);
      // Chân tripod gỗ-đồng chắc chắn đứng trên ban công đá
      ctx.strokeStyle = "#162442"; ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(0, -14); ctx.lineTo(-9, 1);
      ctx.moveTo(0, -14); ctx.lineTo(1, 1);
      ctx.moveTo(0, -14); ctx.lineTo(9, 1);
      ctx.stroke();
      ctx.strokeStyle = "rgba(218, 170, 96, 0.62)"; ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(0, -14); ctx.lineTo(-8.5, 0);
      ctx.moveTo(0, -14); ctx.lineTo(8.5, 0);
      ctx.stroke();
      // Khớp xoay đồng & ống kính viễn vọng nhiều đốt đồng cổ hướng lên-trái ngắm bầu trời
      ctx.save();
      ctx.translate(0, -15.5);
      ctx.rotate(-0.46);
      const tubG = ctx.createLinearGradient(0, -3.6, 0, 3.6);
      tubG.addColorStop(0, "#F4CE82"); tubG.addColorStop(0.45, "#B8823A"); tubG.addColorStop(1, "#4E3214");
      ctx.fillStyle = tubG;
      ctx.beginPath();
      ctx.moveTo(-16, -3.4); ctx.lineTo(11, -1.7); ctx.lineTo(11, 1.7); ctx.lineTo(-16, 3.4);
      ctx.closePath(); ctx.fill();
      // Đai đồng & thấu kính ánh trăng xanh lóe nhẹ ở đầu ống kính
      ctx.fillStyle = "#F2CA7A";
      ctx.fillRect(-16.5, -3.9, 2.6, 7.8);
      ctx.fillRect(-6, -3.0, 1.8, 6.0);
      ctx.fillRect(4, -2.3, 1.6, 4.6);
      ctx.fillStyle = "#CBEAFF";
      ctx.beginPath(); ctx.ellipse(-16.5, 0, 1.2, 3.2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.restore();

      // Lan can đá chạm vòm Gothic phủ sương tuyết & chỉ đồng cổ ở chân cửa sổ Tháp Thiên Văn
      ctx.save();
      ctx.beginPath(); ctx.rect(cx - archHW, fy - 12.5, archHW * 2, 13); ctx.clip();
      const balG = ctx.createLinearGradient(0, fy - 12.5, 0, fy);
      balG.addColorStop(0, "#12244A"); balG.addColorStop(1, "#050B1C");
      ctx.fillStyle = balG;
      ctx.fillRect(cx - archHW, fy - 12.5, archHW * 2, 13);
      applyWzStonePat(rStone.pat, cx - archHW, fy - 12.5, archHW * 2, 13, 0.24);
      ctx.strokeStyle = "rgba(218,168,94,0.48)"; ctx.lineWidth = 1.05;
      for (let bx = cx - archHW + 10; bx < cx + archHW - 6; bx += 16) {
        ctx.beginPath(); ctx.arc(bx, fy - 2, 5.2, Math.PI, 0); ctx.stroke();
        ctx.beginPath(); ctx.arc(bx, fy - 6.6, 1.2, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();
      ctx.fillStyle = "rgba(224,180,104,0.68)";
      ctx.fillRect(cx - archHW, fy - 12.8, archHW * 2, 1.5);
      ctx.fillStyle = "rgba(220,242,255,0.44)";
      ctx.fillRect(cx - archHW, fy - 13.4, archHW * 2, 0.8);
      ctx.restore();

      // Khung Đá Vòm Nan Quạt Gothic (Carved Stone Voussoirs) + Viền đồng cổ & bạc ánh trăng!
      drawGothicArchVoussoirs(cx, archTop, archHW, fy, 0.48, "#1E3A6C", "#08142C", "rgba(2,5,14,0.84)", "rgba(218,168,94,0.46)");
      ctx.strokeStyle = "rgba(2,5,14,0.88)"; ctx.lineWidth = 4.6; ctx.stroke();
      ctx.strokeStyle = "rgba(218,168,94,0.72)"; ctx.lineWidth = 1.55; ctx.stroke();
      tracePointedArch(cx, archTop + 8, archHW - 8, fy, 0.48);
      ctx.strokeStyle = "rgba(176,220,255,0.36)"; ctx.lineWidth = 0.85; ctx.stroke();
      ctx.restore();

      drawApexHouseCrest(cx, archTop, Math.min(14.5, fy * 0.048), "ravenclaw");

      // 3. Hai trụ đá chạm khắc Gothic 2 bên phủ vân đá phiến xanh đêm + chỉ đồng cổ
      [0, w - pilW].forEach((px0, idx) => {
        ctx.save();
        ctx.beginPath(); ctx.rect(px0, 0, pilW, fy); ctx.clip();
        const pG = ctx.createLinearGradient(px0, 0, px0 + pilW, 0);
        if (idx === 0) {
          pG.addColorStop(0, "#040916"); pG.addColorStop(0.70, "#0A1732"); pG.addColorStop(1, "#182F5E");
        } else {
          pG.addColorStop(0, "#182F5E"); pG.addColorStop(0.30, "#0A1732"); pG.addColorStop(1, "#040916");
        }
        ctx.fillStyle = pG;
        ctx.fillRect(px0, 0, pilW, fy);
        applyWzStonePat(rStone.pat, px0, 0, pilW, fy, 0.28);
        ctx.restore();
      });
      ctx.fillStyle = "rgba(186,224,255,0.22)";
      ctx.fillRect(pilW - 2, 0, 2, fy); ctx.fillRect(w - pilW, 0, 2, fy);
      ctx.fillStyle = "#D8A256"; ctx.globalAlpha = 0.58;
      ctx.fillRect(0, 24, pilW, 2.2); ctx.fillRect(w - pilW, 24, pilW, 2.2);
      ctx.fillRect(0, fy - 14, pilW, 2.2); ctx.fillRect(w - pilW, fy - 14, pilW, 2.2);
      ctx.globalAlpha = 1;

      if (w >= 330) {
        drawHouseBanner(banOff, 14, banW, banH, "#1A4486", "#DCA65A", "#D8A256");
        drawHouseBanner(w - banOff, 14, banW, banH, "#1A4486", "#DCA65A", "#D8A256");
      }

      // 2 Đèn lồng treo tường đồng cổ Đài Thiên Văn (Observatory Brass Starlight Lanterns)
      const drawObservatoryLantern = (lx, ly, sc) => {
        ctx.save();
        ctx.translate(lx, ly);
        ctx.scale(sc, sc);
        const lg = ctx.createRadialGradient(0, -4, 1, 0, -4, 34);
        lg.addColorStop(0, "rgba(255, 244, 192, 0.70)");
        lg.addColorStop(0.38, "rgba(232, 184, 96, 0.24)");
        lg.addColorStop(0.72, "rgba(148, 206, 255, 0.08)");
        lg.addColorStop(1, "rgba(10, 22, 52, 0)");
        ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(0, -4, 34, 0, Math.PI * 2); ctx.fill();
        // Giá đỡ đồng uốn
        ctx.strokeStyle = "#B88440"; ctx.lineWidth = 1.65;
        ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(0, -11); ctx.stroke();
        // Mái chóp lồng đèn
        ctx.fillStyle = "#3E2C1A"; ctx.strokeStyle = "#DDA95E"; ctx.lineWidth = 0.9;
        ctx.beginPath(); ctx.moveTo(-6, -9); ctx.lineTo(0, -14.5); ctx.lineTo(6, -9); ctx.closePath(); ctx.fill(); ctx.stroke();
        // Thân kính lục giác sáng ấm sao trời
        const glassG = ctx.createRadialGradient(0, -4, 0.8, 0, -4, 6.2);
        glassG.addColorStop(0, "#FFFDF0"); glassG.addColorStop(0.55, "#FFE18E"); glassG.addColorStop(1, "#C48A3E");
        ctx.fillStyle = glassG;
        ctx.beginPath(); ctx.moveTo(-4.8, -9); ctx.lineTo(4.8, -9); ctx.lineTo(3.8, 1.5); ctx.lineTo(-3.8, 1.5); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(0, 1.5); ctx.stroke();
        // Đế đồng nhọn dưới lồng đèn
        ctx.fillStyle = "#5C4022";
        ctx.beginPath(); ctx.moveTo(-4.5, 1.5); ctx.lineTo(4.5, 1.5); ctx.lineTo(0, 5.2); ctx.closePath(); ctx.fill();
        ctx.restore();
      };
      drawObservatoryLantern(M.rLanternL[0], M.rLanternL[1], 0.92 * unit);
      drawObservatoryLantern(M.rLanternR[0], M.rLanternR[1], 0.92 * unit);

      const rVig = ctx.createRadialGradient(cx, fy * 0.48, 30, cx, fy * 0.50, Math.max(w * 0.65, fy * 0.78));
      rVig.addColorStop(0, "rgba(0,0,0,0)"); rVig.addColorStop(0.65, "rgba(4,9,24,0.14)"); rVig.addColorStop(1, "rgba(2,5,14,0.60)");
      ctx.fillStyle = rVig; ctx.fillRect(0, 0, w, fy);

      // 4. SÀN ĐÀI THIÊN VĂN CẨM THẠCH XANH ĐÊM (fy -> h): PHẢN CHIẾU THẬT MỜ + VÂN ĐÁ + LỐI CẨM THẠCH RAVENCLAW VIỀN ĐỒNG CỔ!
      const rFlSnapH_px = Math.max(4, Math.round(Math.min(h, fy) * bgDpr));
      const rFlRefC = document.createElement("canvas");
      rFlRefC.width = c.width; rFlRefC.height = rFlSnapH_px;
      const rfrctx = rFlRefC.getContext("2d");
      rfrctx.translate(0, rFlSnapH_px); rfrctx.scale(1, -1);
      rfrctx.drawImage(c, 0, 0, c.width, rFlSnapH_px, 0, 0, c.width, rFlSnapH_px);

      ctx.save(); ctx.beginPath(); ctx.rect(0, fy, w, fh); ctx.clip();
      const rFlG = ctx.createLinearGradient(0, fy, 0, h);
      rFlG.addColorStop(0, "#050C1E"); rFlG.addColorStop(0.48, "#0F2246"); rFlG.addColorStop(1, "#030814");
      ctx.fillStyle = rFlG; ctx.fillRect(0, fy, w, fh);

      // Phản chiếu mờ của vòm cửa đêm trăng & 2 đèn lồng đồng lên mặt sàn cẩm thạch đánh bóng
      const rfStrip = 2;
      const rfScale = (fy * 0.54) / Math.max(36, fh);
      for (let dy = 0; dy < fh; dy += rfStrip) {
        const tF = dy / fh;
        const srcY_px = Math.min(rFlSnapH_px - 2, Math.max(0, dy * rfScale * bgDpr));
        const srcH_px = Math.max(1, Math.min(rFlSnapH_px - srcY_px, rfStrip * rfScale * bgDpr));
        ctx.globalAlpha = 0.24 * (1 - tF * 0.66);
        ctx.drawImage(rFlRefC, 0, srcY_px, c.width, srcH_px, 0, fy + dy, w, rfStrip + 0.5);
      }
      ctx.globalAlpha = 1;
      if (typeof releaseCanvas === "function") releaseCanvas(rFlRefC);

      // Vân đá cẩm thạch xanh đêm + Đường ron tụ điểm sâu khối (khe tối + mép sáng bạc)
      applyWzStonePat(rStone.pat, 0, fy, w, fh, 0.18);
      const vpY = fy - fh * 1.65;
      for (let i = -5; i <= 5; i++) {
        const bx = cx + i * (w / 5.4);
        const tx = cx + (bx - cx) * ((fy - vpY) / (h - vpY));
        ctx.strokeStyle = "rgba(2, 5, 14, 0.50)"; ctx.lineWidth = 1.25;
        ctx.beginPath(); ctx.moveTo(tx, fy); ctx.lineTo(bx, h); ctx.stroke();
        ctx.strokeStyle = "rgba(186, 224, 255, 0.12)"; ctx.lineWidth = 0.65;
        ctx.beginPath(); ctx.moveTo(tx + 0.85, fy); ctx.lineTo(bx + 0.85, h); ctx.stroke();
      }
      [0.32, 0.66].forEach((r) => {
        const ly = fy + fh * r;
        ctx.strokeStyle = "rgba(2, 5, 14, 0.44)"; ctx.lineWidth = 1.05;
        ctx.beginPath(); ctx.moveTo(0, ly); ctx.lineTo(w, ly); ctx.stroke();
        ctx.strokeStyle = "rgba(186, 224, 255, 0.10)"; ctx.lineWidth = 0.65;
        ctx.beginPath(); ctx.moveTo(0, ly + 0.85); ctx.lineTo(w, ly + 0.85); ctx.stroke();
      });

      // Lối hành lang cẩm thạch xanh sapphire Ravenclaw khảm viền đồng cổ kép chính giữa Đài Thiên Văn
      const traceCelestialAisle = (pad = 0) => {
        ctx.beginPath();
        ctx.moveTo(cx - prx * 0.74 - pad, fy);
        ctx.lineTo(cx + prx * 0.74 + pad, fy);
        ctx.lineTo(cx + prx * 1.12 + pad * 1.4, h);
        ctx.lineTo(cx - prx * 1.12 - pad * 1.4, h);
        ctx.closePath();
      };
      traceCelestialAisle(3.2);
      ctx.fillStyle = "rgba(2, 5, 14, 0.54)";
      ctx.fill();

      ctx.save();
      traceCelestialAisle(0);
      const aisleG = ctx.createLinearGradient(0, fy, 0, h);
      aisleG.addColorStop(0, "rgba(16, 39, 86, 0.82)");
      aisleG.addColorStop(0.50, "rgba(12, 31, 70, 0.88)");
      aisleG.addColorStop(1, "rgba(6, 17, 42, 0.94)");
      ctx.fillStyle = aisleG;
      ctx.fill();
      ctx.clip();
      const sheenG = ctx.createLinearGradient(cx - prx, fy, cx + prx, fy);
      sheenG.addColorStop(0, "rgba(0,0,0,0.26)");
      sheenG.addColorStop(0.30, "rgba(164,214,255,0.12)");
      sheenG.addColorStop(0.50, "rgba(232,246,255,0.18)");
      sheenG.addColorStop(0.70, "rgba(164,214,255,0.12)");
      sheenG.addColorStop(1, "rgba(0,0,0,0.26)");
      ctx.fillStyle = sheenG;
      ctx.fillRect(cx - prx * 1.2, fy, prx * 2.4, fh);
      [-1, 1].forEach((sd) => {
        ctx.strokeStyle = "rgba(222, 176, 102, 0.58)";
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.moveTo(cx + sd * prx * 0.68, fy);
        ctx.lineTo(cx + sd * prx * 1.03, h);
        ctx.stroke();
      });
      ctx.restore();
      traceCelestialAisle(0);
      ctx.strokeStyle = "rgba(218,168,94,0.66)"; ctx.lineWidth = 1.50; ctx.stroke();
      ctx.restore();

      drawCenterPedestalAndBeam("174,220,255", "rgba(245,252,255,0.94)", "#D8A256", 0.88, 0.27);

      if (typeof releaseCanvas === "function") releaseCanvas(rStone.tile);
      applyWzFilmGrain(0x52415699, 0.036, [-1, 1, 3]);

      return _storeCabinetBgCache(cacheKey, c);
    }

    // =========================================================================
    // NHÀ 4: HUFFLEPUFF (light) v198 ULTRA — NHÀ KÍNH THẢO DƯỢC HỌC & THUNG LŨNG BÌNH MINH MẬT ONG
    //        (Vân đá sa thạch ấm PRNG 128×128 + Khung vòm nan quạt Gothic chạm nổi ·
    //         Nắng sớm Golden Hour 6 mốc + Mây Cumulus viền nắng · Quần thể Hogwarts bình minh chuẩn Scotland-Gothic ·
    //         Nhà kính Thảo Dược Victorian 3 mái vòm kính tỏa sáng thảo mộc bên trong ·
    //         Suối mật ong & Thung lũng sương sớm · Bụi cây thảo dược + Chậu đất nung Mandrake + Thường xuân Hoa Chuông Nắng ·
    //         Sàn đá sa thạch & gỗ sồi phản chiếu thật lật trục Y + Lối thảm dệt vàng-đen Hufflepuff + Film Grain!)
    //        (Hero Creature: Bằng mã Buckbeak 24-frame 3D bay vỗ cánh & lượn 60fps được vẽ ở merch.js -> nền sạch 100% không trùng bóng!)
    // =========================================================================
    const hStone = createWzStoneTile(0x48554646, [12, 6, -6], "rgba(26, 16, 6, 0.42)", 22);

    drawStoneMasonry(
      0, 0, w, fy,
      [[0, "#23190D"], [0.50, "#3A2B14"], [1, "#1D1409"]],
      "rgba(255,226,132,0.085)",
      "rgba(14,8,3,0.48)"
    );
    applyWzStonePat(hStone.pat, 0, 0, w, fy, 0.24);

    // Ánh nắng bình minh ấm hắt dịu từ lòng vòm kính ra 2 vách đá sa thạch bên cạnh
    const hWallBounce = ctx.createRadialGradient(cx, fy * 0.48, archHW * 0.52, cx, fy * 0.50, w * 0.64);
    hWallBounce.addColorStop(0, "rgba(255, 226, 128, 0.16)");
    hWallBounce.addColorStop(0.55, "rgba(226, 174, 72, 0.06)");
    hWallBounce.addColorStop(1, "rgba(28, 18, 8, 0)");
    ctx.fillStyle = hWallBounce;
    ctx.fillRect(0, 0, w, fy);

    ctx.save();
    tracePointedArch(cx, archTop, archHW, fy, 0.50);
    ctx.save();
    ctx.clip();

    // 2A. Bầu trời bình minh mật ong 6 mốc mượt + Mặt trời sớm tỏa quầng vàng ấm + Mây Cumulus viền nắng ngược
    const hSkyG = ctx.createLinearGradient(0, archTop, 0, fy);
    hSkyG.addColorStop(0, "#326592");
    hSkyG.addColorStop(0.20, "#6DA4B4");
    hSkyG.addColorStop(0.44, "#D2C992");
    hSkyG.addColorStop(0.68, "#F4C86A");
    hSkyG.addColorStop(0.86, "#FCE29C");
    hSkyG.addColorStop(1, "#FFF2C2");
    ctx.fillStyle = hSkyG;
    ctx.fillRect(cx - archHW, archTop, archHW * 2, fy - archTop);

    const hSunHalo = ctx.createRadialGradient(M.hSunX, M.hSunY, 5, M.hSunX, M.hSunY, Math.max(archHW * 1.22, 240));
    hSunHalo.addColorStop(0, "rgba(255,255,244,0.99)");
    hSunHalo.addColorStop(0.18, "rgba(255,238,162,0.66)");
    hSunHalo.addColorStop(0.48, "rgba(248,196,82,0.24)");
    hSunHalo.addColorStop(1, "rgba(248,196,82,0)");
    ctx.fillStyle = hSunHalo;
    ctx.fillRect(cx - archHW, archTop, archHW * 2, fy - archTop);

    // Đĩa mặt trời sớm dịu nhẹ pha sương bình minh
    ctx.fillStyle = "rgba(255, 254, 238, 0.90)";
    ctx.beginPath(); ctx.arc(M.hSunX, M.hSunY, 10.5 * unit, 0, Math.PI * 2); ctx.fill();

    drawWzSoftWisps([
      [cx - archHW * 0.24, fy * 0.14, archHW * 0.48, 7.2, -0.04, 0.82],
      [cx + archHW * 0.30, fy * 0.13, archHW * 0.44, 6.6, 0.03, 0.78],
      [cx + archHW * 0.04, fy * 0.24, archHW * 0.38, 5.4, -0.02, 0.64],
    ], "255,252,232", 0.34);

    const hCloudSc = Math.min(archHW / 185, 1.24);
    const hCloudOpt = {
      topCol: "#FFFDF6", midCol: "#FCF2D4", botCol: "#D8B67C",
      shadeCol: "rgba(146,108,58,0.22)", bounceCol: "rgba(255,244,196,0.42)",
      rimCol: "rgba(255,254,246,0.96)", glowRgb: "255,238,166", glowAlpha: 0.36,
      sunDir: -1, litFromBottom: false, alpha: 0.92,
    };
    drawWzPainterlyCloud(cx + archHW * 0.46, fy * 0.22, 1.04 * hCloudSc, { ...hCloudOpt, variant: 0 });
    drawWzPainterlyCloud(cx - archHW * 0.46, fy * 0.28, 0.86 * hCloudSc, { ...hCloudOpt, variant: 1, sunDir: 1 });
    drawWzPainterlyCloud(cx + archHW * 0.06, fy * 0.16, 0.72 * hCloudSc, { ...hCloudOpt, variant: 2, alpha: 0.82 });

    // 2B. ĐỊA HÌNH CAO NGUYÊN SCOTLAND 4 TẦNG AERIAL PERSPECTIVE (Nhiễu đa tần tự nhiên)
    // Tầng 1: Rặng núi xa lam-ngọc pha ánh bình minh mật ong
    const farMtG = ctx.createLinearGradient(0, fy * 0.40, 0, fy * 0.72);
    farMtG.addColorStop(0, "rgba(108,144,136,0.72)");
    farMtG.addColorStop(0.55, "rgba(154,178,146,0.58)");
    farMtG.addColorStop(1, "rgba(202,208,158,0.40)");
    ctx.fillStyle = farMtG;
    ctx.beginPath();
    ctx.moveTo(cx - archHW - 4, fy);
    const farRidgePts = [];
    for (let x = cx - archHW - 4; x <= cx + archHW + 4; x += 6) {
      const u = (x - (cx - archHW)) / (archHW * 2);
      const baseH = fy * (0.54 - Math.sin(u * Math.PI) * 0.06 - Math.sin(u * Math.PI * 2.6 + 0.6) * 0.045);
      const ry = baseH + wzNoise(u * 1.4, 2.3) * 11 * unit;
      farRidgePts.push([x, ry]);
      ctx.lineTo(x, ry);
    }
    ctx.lineTo(cx + archHW + 4, fy);
    ctx.closePath(); ctx.fill();

    // Viền nắng bình minh mịn chạy dọc sống núi xa bên đón nắng
    ctx.strokeStyle = "rgba(255,250,210,0.48)"; ctx.lineWidth = 1.0;
    ctx.beginPath();
    farRidgePts.forEach(([x, ry], idx) => { if (idx === 0) ctx.moveTo(x, ry); else ctx.lineTo(x, ry); });
    ctx.stroke();

    // 2B-bis. QUẦN THỂ LÂU ĐÀI HOGWARTS BÌNH MINH CHUẨN SCOTLAND-GOTHIC TRÊN MỎM ĐÁ ĐÔNG!
    ctx.save();
    ctx.translate(M.hCastleX, M.hCastleY);
    const hcSc = Math.min(unit * 0.80, 1.00);
    ctx.scale(hcSc, hcSc);

    const drawDawnGothicSpire = (cfg) => {
      const { x, baseY, w: tw, h: th, roofH, corbel = false, bartizan = 0, haze = 0, wins = 0 } = cfg;
      const topY = baseY - th;
      ctx.save();
      if (haze > 0) ctx.globalAlpha = 1 - haze;
      const shG = ctx.createLinearGradient(x - tw * 0.5, 0, x + tw * 0.5, 0);
      shG.addColorStop(0, "#F2DC9C");
      shG.addColorStop(0.32, "#92A37E");
      shG.addColorStop(0.84, "#4A6256");
      shG.addColorStop(1, "#5C756A");
      ctx.fillStyle = shG;
      ctx.beginPath();
      ctx.moveTo(x - tw * 0.54, baseY); ctx.lineTo(x - tw * 0.48, topY);
      ctx.lineTo(x + tw * 0.48, topY); ctx.lineTo(x + tw * 0.54, baseY);
      ctx.closePath(); ctx.fill();

      if (wins > 0) {
        ctx.fillStyle = "rgba(255, 246, 194, 0.72)";
        for (let wi = 0; wi < wins; wi++) {
          const wy = topY + 8 + wi * 9.5;
          if (wy < baseY - 6) ctx.fillRect(x - 1.1, wy, 2.2, 4.2);
        }
      }

      if (corbel) {
        const cW = tw * 1.24, cH = 4.2;
        ctx.fillStyle = "#6F826A";
        ctx.beginPath();
        ctx.moveTo(x - tw * 0.48, topY + 2.5); ctx.lineTo(x - cW * 0.5, topY);
        ctx.lineTo(x - cW * 0.5, topY - cH); ctx.lineTo(x + cW * 0.5, topY - cH);
        ctx.lineTo(x + cW * 0.5, topY); ctx.lineTo(x + tw * 0.48, topY + 2.5);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = "rgba(255,248,208,0.70)"; ctx.lineWidth = 0.75;
        ctx.beginPath(); ctx.moveTo(x - cW * 0.5, topY - cH); ctx.lineTo(x + cW * 0.1, topY - cH); ctx.stroke();
      }

      const rBase = corbel ? topY - 4.0 : topY;
      const rHalfW = tw * (corbel ? 0.68 : 0.62);
      const rTipY = rBase - roofH;
      const rG = ctx.createLinearGradient(x - rHalfW, rBase, x + rHalfW, rBase);
      rG.addColorStop(0, "#A4AD80"); rG.addColorStop(0.42, "#5B7264"); rG.addColorStop(1, "#39504A");
      ctx.fillStyle = rG;
      ctx.beginPath();
      ctx.moveTo(x - rHalfW, rBase + 1.0);
      ctx.quadraticCurveTo(x - rHalfW * 0.42, rBase - roofH * 0.34, x, rTipY);
      ctx.quadraticCurveTo(x + rHalfW * 0.42, rBase - roofH * 0.34, x + rHalfW, rBase + 1.0);
      ctx.quadraticCurveTo(x, rBase - 1.0, x - rHalfW, rBase + 1.0);
      ctx.closePath(); ctx.fill();

      ctx.strokeStyle = "rgba(255,250,214,0.85)"; ctx.lineWidth = 0.88;
      ctx.beginPath();
      ctx.moveTo(x - rHalfW, rBase + 0.8);
      ctx.quadraticCurveTo(x - rHalfW * 0.42, rBase - roofH * 0.34, x, rTipY);
      ctx.lineTo(x, rTipY - 5.5);
      ctx.stroke();

      if (bartizan !== 0) {
        const bx = x + bartizan * (tw * 0.56);
        const by = topY + th * 0.28;
        const bw = Math.max(3.6, tw * 0.25);
        ctx.fillStyle = bartizan < 0 ? "#DEC98E" : "#4A6256";
        ctx.fillRect(bx - bw * 0.5, by - 11, bw, 11);
        ctx.beginPath();
        ctx.moveTo(bx - bw * 0.65, by - 11); ctx.quadraticCurveTo(bx, by - 20, bx + bw * 0.65, by - 11); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    };

    // Vách đá phủ nắng sớm & Cầu Viaduct 4 nhịp vòm đá nối sang sườn núi trái
    const cragG = ctx.createLinearGradient(-64, -8, 66, 22);
    cragG.addColorStop(0, "rgba(116,136,96,0.82)");
    cragG.addColorStop(0.5, "rgba(74,96,78,0.82)");
    cragG.addColorStop(1, "rgba(52,70,62,0.78)");
    ctx.fillStyle = cragG;
    ctx.beginPath();
    ctx.moveTo(-66, 22); ctx.lineTo(-46, -2); ctx.lineTo(0, -8); ctx.lineTo(42, -2); ctx.lineTo(66, 22); ctx.closePath(); ctx.fill();

    ctx.fillStyle = "rgba(92,110,88,0.68)";
    ctx.fillRect(-104, 0, 58, 3.6);
    for (let bi = 0; bi < 4; bi++) {
      const bx0 = -100 + bi * 13.5;
      ctx.fillRect(bx0, 3.6, 2.5, 19);
      ctx.strokeStyle = "rgba(92,110,88,0.68)"; ctx.lineWidth = 1.65;
      ctx.beginPath(); ctx.arc(bx0 + 7.8, 6.8, 4.7, Math.PI, 0); ctx.stroke();
    }

    drawDawnGothicSpire({ x: -24, baseY: -4, w: 9,  h: 40, roofH: 19, haze: 0.28 });
    drawDawnGothicSpire({ x: 16,  baseY: -4, w: 10, h: 46, roofH: 21, haze: 0.24 });
    // Đại Sảnh Đường đón nắng sớm bên trái
    ctx.fillStyle = "#6B8068"; ctx.fillRect(-52, -22, 34, 20);
    ctx.fillStyle = "#DEC98C"; ctx.fillRect(-52, -22, 11, 20);
    ctx.fillStyle = "rgba(255, 246, 192, 0.72)";
    for (let wi = 0; wi < 4; wi++) ctx.fillRect(-46 + wi * 6.5, -16, 2.2, 6.5);
    ctx.fillStyle = "#4B6258";
    ctx.beginPath(); ctx.moveTo(-54, -22); ctx.quadraticCurveTo(-35, -34, -16, -22); ctx.closePath(); ctx.fill();
    drawDawnGothicSpire({ x: -35, baseY: -31, w: 4.5, h: 6, roofH: 8 });
    // Các tháp chính tiền cảnh
    drawDawnGothicSpire({ x: -12, baseY: -6, w: 17, h: 66, roofH: 34, corbel: true, bartizan: -1, wins: 3 });
    drawDawnGothicSpire({ x: 8,   baseY: -5, w: 13, h: 52, roofH: 26, corbel: true, bartizan: 1, wins: 2 });
    drawDawnGothicSpire({ x: 28,  baseY: -2, w: 12, h: 40, roofH: 20, corbel: true, wins: 2 });
    drawDawnGothicSpire({ x: 44,  baseY: 2,  w: 9,  h: 30, roofH: 15, wins: 1 });
    ctx.restore();

    // Dải sương bình minh vàng ấm lướt qua chân vách đá Hogwarts
    drawWzSoftWisps([[cx, fy * 0.60, archHW * 0.98, 22, 0, 0.94]], "255,244,196", 0.40);

    // Tầng 2 (trung cảnh): Đồi xanh olive đón nắng bình minh + hàng cây thông/sồi xa mềm mại
    const midHillG = ctx.createLinearGradient(0, fy * 0.54, 0, fy * 0.86);
    midHillG.addColorStop(0, "#8EB060");
    midHillG.addColorStop(0.52, "#5D8648");
    midHillG.addColorStop(1, "#395A30");
    ctx.fillStyle = midHillG;
    ctx.beginPath();
    ctx.moveTo(cx - archHW - 4, fy);
    ctx.lineTo(cx - archHW - 4, fy * 0.66);
    ctx.quadraticCurveTo(cx - archHW * 0.42, fy * 0.54, cx + archHW * 0.04, fy * 0.66);
    ctx.quadraticCurveTo(cx + archHW * 0.52, fy * 0.56, cx + archHW + 4, fy * 0.65);
    ctx.lineTo(cx + archHW + 4, fy);
    ctx.closePath(); ctx.fill();

    ctx.strokeStyle = "rgba(255,248,188,0.62)"; ctx.lineWidth = 1.65;
    ctx.beginPath();
    ctx.moveTo(cx - archHW, fy * 0.66);
    ctx.quadraticCurveTo(cx - archHW * 0.42, fy * 0.54, cx + archHW * 0.04, fy * 0.66);
    ctx.stroke();

    // 2B-ter. NHÀ KÍNH THẢO DƯỢC HỌC VICTORIAN ULTRA (HERBOLOGY GLASSHOUSE CONSERVATORY) TRÊN ĐỒI TRÁI!
    //         (Vòm kính bán cầu trung tâm + 2 cánh mái vòm phụ + tán cây & đèn thảo dược ấm áp bên trong + bậc tường đá!)
    ctx.save();
    ctx.translate(M.hGlassX, M.hGlassY);
    const ghSc = Math.min(unit * 0.98, 1.18);
    ctx.scale(ghSc, ghSc);

    // Quầng phản sáng thủy tinh nắng sớm quanh mái vòm nhà kính
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    const ghGlow = ctx.createRadialGradient(0, -15, 2, 0, -15, 38);
    ghGlow.addColorStop(0, "rgba(255,252,216,0.68)");
    ghGlow.addColorStop(0.52, "rgba(246,214,116,0.24)");
    ghGlow.addColorStop(1, "rgba(246,214,116,0)");
    ctx.fillStyle = ghGlow; ctx.beginPath(); ctx.arc(0, -15, 38, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    const drawGlassWing = (wx0, ww, wh) => {
      const wg = ctx.createLinearGradient(wx0, -wh - 6, wx0, 0);
      wg.addColorStop(0, "rgba(255,253,234,0.92)");
      wg.addColorStop(0.50, "rgba(218,240,198,0.78)");
      wg.addColorStop(1, "rgba(128,168,112,0.84)");
      ctx.fillStyle = wg;
      ctx.strokeStyle = "#31422C"; ctx.lineWidth = 0.95;
      ctx.beginPath();
      ctx.moveTo(wx0 - ww * 0.5, 0); ctx.lineTo(wx0 - ww * 0.5, -wh * 0.56);
      ctx.quadraticCurveTo(wx0, -wh - 5.5, wx0 + ww * 0.5, -wh * 0.56);
      ctx.lineTo(wx0 + ww * 0.5, 0); ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Bóng tán cây & đèn vàng ấm mờ bên trong cánh nhà kính
      ctx.fillStyle = "rgba(62,118,46,0.34)";
      ctx.beginPath(); ctx.arc(wx0 - 2.5, -3.2, 4.6, Math.PI, 0); ctx.arc(wx0 + 3.2, -2.8, 3.8, Math.PI, 0); ctx.fill();
      ctx.fillStyle = "rgba(255,232,126,0.48)";
      ctx.beginPath(); ctx.arc(wx0, -wh * 0.52, 2.2, 0, Math.PI * 2); ctx.fill();
      // Sườn sắt rèn mảnh + vệt nắng trắng
      ctx.strokeStyle = "rgba(42,58,38,0.52)"; ctx.lineWidth = 0.65;
      [-0.24, 0, 0.24].forEach((f) => {
        ctx.beginPath(); ctx.moveTo(wx0 + ww * f, -wh * 0.92); ctx.lineTo(wx0 + ww * f, 0); ctx.stroke();
      });
      ctx.strokeStyle = "rgba(255,255,244,0.76)"; ctx.lineWidth = 0.85;
      ctx.beginPath(); ctx.moveTo(wx0 - ww * 0.36, -wh * 0.55); ctx.quadraticCurveTo(wx0 - ww * 0.14, -wh * 0.84, wx0, -wh * 0.92); ctx.stroke();
    };
    drawGlassWing(-23, 24, 14);
    drawGlassWing(23, 24, 14);

    // Mái vòm kính bán cầu trung tâm kiểu Kew Gardens / Hogwarts Conservatory
    const domeG = ctx.createLinearGradient(-16, -30, 16, 0);
    domeG.addColorStop(0, "rgba(255,254,242,0.95)");
    domeG.addColorStop(0.44, "rgba(228,244,204,0.84)");
    domeG.addColorStop(1, "rgba(122,162,112,0.86)");
    ctx.fillStyle = domeG;
    ctx.strokeStyle = "#2C3B28"; ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(-16, 0); ctx.lineTo(-16, -13.5);
    ctx.bezierCurveTo(-16, -26.5, -6.5, -30.5, 0, -32.5);
    ctx.bezierCurveTo(6.5, -30.5, 16, -26.5, 16, -13.5);
    ctx.lineTo(16, 0); ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Tán thảo dược xanh & ánh đèn vàng dịu tỏa bên trong lồng kính trung tâm
    const innerPlantG = ctx.createRadialGradient(0, -7, 1, 0, -7, 12.5);
    innerPlantG.addColorStop(0, "rgba(255,238,136,0.68)");
    innerPlantG.addColorStop(0.55, "rgba(116,174,76,0.34)");
    innerPlantG.addColorStop(1, "rgba(56,108,42,0.24)");
    ctx.fillStyle = innerPlantG; ctx.beginPath(); ctx.arc(0, -6.5, 12.5, Math.PI, 0); ctx.fill();

    // Khung sườn vòm sắt rèn, cửa vòm chính & chóp đồng trên đỉnh mái vòm nhà kính
    ctx.strokeStyle = "rgba(40,54,36,0.58)"; ctx.lineWidth = 0.72;
    [-8.0, 0, 8.0].forEach((ox) => {
      ctx.beginPath(); ctx.moveTo(0, -32.0); ctx.quadraticCurveTo(ox * 1.35, -17, ox, 0); ctx.stroke();
    });
    ctx.beginPath(); ctx.moveTo(-16, -13.5); ctx.lineTo(16, -13.5); ctx.stroke();
    // Cửa vòm chính sáng ấm
    ctx.fillStyle = "rgba(255, 240, 166, 0.76)";
    ctx.strokeStyle = "#2C3B28"; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.moveTo(-3.8, 0); ctx.lineTo(-3.8, -6.5); ctx.arc(0, -6.5, 3.8, Math.PI, 0); ctx.lineTo(3.8, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    // Vệt phản quang nắng trắng trên kính vòm trái
    ctx.strokeStyle = "rgba(255,255,248,0.88)"; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(-11.5, -15.5); ctx.quadraticCurveTo(-9.2, -24, -3.2, -28.5); ctx.stroke();
    // Chóp kim nhọn đỉnh vòm & bậc tường đá sa thạch dưới nhà kính
    ctx.strokeStyle = "#5C4822"; ctx.lineWidth = 1.05;
    ctx.beginPath(); ctx.moveTo(0, -32.5); ctx.lineTo(0, -38.0); ctx.stroke();
    ctx.fillStyle = "#E8BA46"; ctx.beginPath(); ctx.arc(0, -33.2, 1.35, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#625438";
    ctx.fillRect(-36, -2.5, 72, 4.6);
    ctx.fillStyle = "rgba(255, 236, 162, 0.42)";
    ctx.fillRect(-36, -2.5, 72, 1.1);
    ctx.restore();

    // (Bằng mã Buckbeak 24-frame 3D được vẽ bay & lượn sống động 60fps trong merch.js — bầu trời bình minh ở đây sạch 100% không trùng bóng!)

    // Dòng suối mật ong phản chiếu ánh nắng bình minh thuôn xa theo phối cảnh
    const strmG = ctx.createLinearGradient(cx, fy * 0.65, cx, fy * 0.96);
    strmG.addColorStop(0, "rgba(255,250,218,0.42)");
    strmG.addColorStop(0.50, "rgba(252,226,140,0.68)");
    strmG.addColorStop(1, "rgba(182,208,148,0.22)");
    ctx.fillStyle = strmG;
    ctx.beginPath();
    ctx.moveTo(cx - 2, fy * 0.65);
    ctx.bezierCurveTo(cx + 20, fy * 0.72, cx - 18, fy * 0.81, cx + 14, fy * 0.96);
    ctx.lineTo(cx - 12, fy * 0.96);
    ctx.bezierCurveTo(cx - 28, fy * 0.81, cx + 10, fy * 0.72, cx - 5, fy * 0.65);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(255, 254, 232, 0.56)"; ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(cx - 3.5, fy * 0.65);
    ctx.bezierCurveTo(cx + 15, fy * 0.72, cx - 22, fy * 0.81, cx + 2, fy * 0.95);
    ctx.stroke();

    // Sương sớm vàng mật ong la đà sát mặt thung lũng
    drawWzSoftWisps([
      [cx - archHW * 0.28, fy * 0.74, archHW * 0.64, 22, 0, 0.92],
      [cx + archHW * 0.30, fy * 0.76, archHW * 0.60, 20, 0, 0.88],
    ], "255,246,198", 0.34);

    // Tầng 3 (tiền cảnh): Sườn đồi xanh rêu đậm + Tán rừng hữu cơ đón nắng 2 bên
    const foreHillG = ctx.createLinearGradient(0, fy * 0.72, 0, fy);
    foreHillG.addColorStop(0, "#4F7A3A");
    foreHillG.addColorStop(0.55, "#345728");
    foreHillG.addColorStop(1, "#20381A");
    ctx.fillStyle = foreHillG;
    ctx.beginPath();
    ctx.moveTo(cx - archHW - 4, fy);
    ctx.lineTo(cx - archHW - 4, fy * 0.76);
    ctx.quadraticCurveTo(cx - archHW * 0.24, fy * 0.69, cx + archHW * 0.26, fy * 0.80);
    ctx.quadraticCurveTo(cx + archHW * 0.70, fy * 0.72, cx + archHW + 4, fy * 0.78);
    ctx.lineTo(cx + archHW + 4, fy);
    ctx.closePath(); ctx.fill();

    // Tán rừng thảo mộc 2 bên (2 lớp sâu + viền lá sáng đón nắng sớm)
    [-1, 1].forEach((side) => {
      ctx.fillStyle = "#26441E";
      ctx.beginPath();
      const xStart = side < 0 ? cx - archHW - 4 : cx + archHW + 4;
      const xEnd = side < 0 ? cx - archHW * 0.26 : cx + archHW * 0.28;
      ctx.moveTo(xStart, fy * 0.85);
      const steps = 16;
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const x = xStart + (xEnd - xStart) * u;
        const bump = (9 + Math.abs(Math.sin(x * 0.26 + side)) * 7.5 + Math.abs(Math.cos(x * 0.58)) * 4.2) * (1 - u * 0.76);
        ctx.lineTo(x, fy * 0.805 - bump);
      }
      ctx.lineTo(xEnd, fy * 0.87);
      ctx.closePath(); ctx.fill();
    });

    // 2C. Khung sườn kính Nhà kính Victorian mảnh + Dây thường xuân hữu cơ & Hoa Chuông Nắng Thảo Dược + Chậu đất nung Mandrake!
    ctx.strokeStyle = "rgba(42,34,20,0.36)"; ctx.lineWidth = 1.45;
    [-0.64, -0.32, 0.32, 0.64].forEach((f) => {
      ctx.beginPath(); ctx.moveTo(cx, archTop + 2); ctx.quadraticCurveTo(cx + archHW * f * 1.1, fy * 0.44, cx + archHW * f, fy); ctx.stroke();
    });
    [0.32, 0.62, 0.84].forEach((ry) => {
      ctx.beginPath(); ctx.moveTo(cx - archHW, fy * ry); ctx.quadraticCurveTo(cx, fy * (ry - 0.06), cx + archHW, fy * ry); ctx.stroke();
    });

    // Helper vẽ bông Hoa Chuông Nắng Thảo Dược (Golden Sun-Bell Blossom)
    const drawSunBellFlower = (fx0, fy0, fsc = 1, tiltA = 0.15) => {
      ctx.save();
      ctx.translate(fx0, fy0);
      ctx.rotate(tiltA);
      ctx.scale(fsc, fsc);
      const fg = ctx.createRadialGradient(0, 3, 0.6, 0, 3, 10.0);
      fg.addColorStop(0, "rgba(255,248,196,0.78)");
      fg.addColorStop(0.50, "rgba(255,204,74,0.28)");
      fg.addColorStop(1, "rgba(255,204,74,0)");
      ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(0, 3, 10.0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#FFE88A";
      ctx.strokeStyle = "rgba(140,86,18,0.48)"; ctx.lineWidth = 0.55;
      ctx.beginPath();
      ctx.moveTo(0, -1.5);
      ctx.bezierCurveTo(2.8, -0.5, 3.6, 3.2, 4.2, 5.4);
      ctx.quadraticCurveTo(1.8, 4.2, 0, 5.6);
      ctx.quadraticCurveTo(-1.8, 4.2, -4.2, 5.4);
      ctx.bezierCurveTo(-3.6, 3.2, -2.8, -0.5, 0, -1.5);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#FFFCE0"; ctx.beginPath(); ctx.arc(0, 4.8, 0.95, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    };

    const drawBotanicalVine = (vx, vy, len, dir) => {
      ctx.save();
      ctx.strokeStyle = "rgba(32,66,26,0.84)"; ctx.lineWidth = 1.25;
      ctx.beginPath(); ctx.moveTo(vx, vy); ctx.bezierCurveTo(vx + dir * 9, vy + len * 0.35, vx - dir * 7, vy + len * 0.70, vx + dir * 4, vy + len); ctx.stroke();
      for (let i = 1; i <= 9; i++) {
        const tv = i / 9.5;
        const lx = vx + Math.sin(tv * Math.PI * 2.2) * 4.5 * dir;
        const ly = vy + len * tv;
        const sgn = i % 2 === 0 ? 1 : -1;
        ctx.fillStyle = i % 3 === 0 ? "rgba(142,194,80,0.90)" : "rgba(54,106,42,0.90)";
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.quadraticCurveTo(lx + sgn * 5.2, ly - 1.8, lx + sgn * 6.8, ly + 2.8);
        ctx.quadraticCurveTo(lx + sgn * 2.2, ly + 3.4, lx, ly);
        ctx.fill();
        if (i === 4 || i === 8) {
          drawSunBellFlower(lx + sgn * 1.6, ly + 1.5, 0.76 * unit, sgn * 0.22);
        }
      }
      ctx.restore();
    };
    drawBotanicalVine(cx - archHW * 0.76, archTop + 20, fy * 0.44, 1);
    drawBotanicalVine(cx - archHW * 0.56, archTop + 14, fy * 0.28, -1);
    drawBotanicalVine(cx + archHW * 0.76, archTop + 20, fy * 0.46, -1);
    drawBotanicalVine(cx + archHW * 0.54, archTop + 14, fy * 0.29, 1);

    // Chậu đất nung Thảo Dược Học (Terracotta Herbology Pots với lá Mandrake & Hoa Chuông Nắng) ở 2 góc bệ cửa kính!
    [-1, 1].forEach((side) => {
      const bx0 = cx + side * archHW * 0.74;
      const by0 = fy - 11;
      ctx.save(); ctx.translate(bx0, by0);
      // Tán lá dương xỉ & thảo mộc sau chậu
      for (let k = -2; k <= 2; k++) {
        const ang = k * 0.28 - side * 0.20;
        const fh0 = (16 + (2 - Math.abs(k)) * 4.5) * unit;
        ctx.fillStyle = k % 2 === 0 ? "#538B3C" : "#346028";
        ctx.beginPath();
        ctx.moveTo(0, -4 * unit);
        ctx.quadraticCurveTo(Math.sin(ang) * fh0 * 0.6 - 2.6, -fh0 * 0.58 - 4 * unit, Math.sin(ang) * fh0, -fh0 - 4 * unit);
        ctx.quadraticCurveTo(Math.sin(ang) * fh0 * 0.6 + 2.6, -fh0 * 0.58 - 4 * unit, 0, -4 * unit);
        ctx.fill();
      }
      // Chậu gốm đất nung terracotta 3D (đón nắng ấm ở mặt hướng vào tâm)
      const pw = 11.5 * unit, ph = 9.2 * unit;
      const potG = ctx.createLinearGradient(-pw * 0.5, 0, pw * 0.5, 0);
      potG.addColorStop(0, side < 0 ? "#8A4624" : "#D67E4A");
      potG.addColorStop(0.5, "#B66034");
      potG.addColorStop(1, side < 0 ? "#D67E4A" : "#7A3D1E");
      ctx.fillStyle = potG;
      ctx.beginPath();
      ctx.moveTo(-pw * 0.38, 0); ctx.lineTo(-pw * 0.50, -ph);
      ctx.lineTo(pw * 0.50, -ph); ctx.lineTo(pw * 0.38, 0);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#C96E3C";
      ctx.fillRect(-pw * 0.56, -ph - 2.2 * unit, pw * 1.12, 2.6 * unit);
      ctx.strokeStyle = "rgba(255,232,166,0.42)"; ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.moveTo(-pw * 0.54, -ph - 2.1 * unit); ctx.lineTo(pw * 0.54, -ph - 2.1 * unit); ctx.stroke();

      drawSunBellFlower(-side * 6 * unit, -16 * unit, 0.88 * unit, -side * 0.30);
      ctx.restore();
    });

    drawWzFeatheredRays({
      srcX: M.hSunX, srcY: M.hSunY,
      coreRgb: "255,252,224", midRgb: "255,224,112", edgeRgb: "226,164,34",
      alpha: 0.28, targets: [-0.28, -0.04, 0.20, 0.42], raySpread: 0.24,
    });

    // Bệ tường gỗ sồi & đá sa thạch ở chân cửa kính (có phào chỉ vàng đồng)
    const sillG = ctx.createLinearGradient(0, fy - 12, 0, fy);
    sillG.addColorStop(0, "#543E1E"); sillG.addColorStop(0.5, "#3E2D16"); sillG.addColorStop(1, "#261B0D");
    ctx.fillStyle = sillG;
    ctx.fillRect(cx - archHW, fy - 11.5, archHW * 2, 11.5);
    ctx.fillStyle = "rgba(255,220,108,0.62)";
    ctx.fillRect(cx - archHW, fy - 12.0, archHW * 2, 1.45);
    ctx.restore();

    // 2D. KHUNG ĐÁ VÒM NAN QUẠT GOTHIC SA THẠCH ẤM (Carved Sandstone Voussoirs + Inner AO + Viền đồng vàng!)
    drawGothicArchVoussoirs(
      cx, archTop, archHW, fy, 0.50,
      "#6B522A", "#2C200F", "rgba(16, 10, 4, 0.74)", "rgba(255, 224, 118, 0.68)"
    );
    tracePointedArch(cx, archTop, archHW, fy, 0.50);
    ctx.strokeStyle = "rgba(242,190,52,0.78)"; ctx.lineWidth = 1.65; ctx.stroke();
    tracePointedArch(cx, archTop + 8, archHW - 8, fy, 0.50);
    ctx.strokeStyle = "rgba(255,232,140,0.44)"; ctx.lineWidth = 0.85; ctx.stroke();
    ctx.restore();

    drawApexHouseCrest(cx, archTop, Math.min(14.5, fy * 0.048), "hufflepuff");

    // 3. HAI CỘT ĐÁ SA THẠCH KHẮC KHỐI 3D + CỜ HUFFLEPUFF + 2 ĐÈN LỒNG ĐỒNG THẢO DƯỢC HỌC!
    [0, w - pilW].forEach((px0, idx) => {
      ctx.save();
      const pG = ctx.createLinearGradient(px0, 0, px0 + pilW, 0);
      if (idx === 0) {
        pG.addColorStop(0, "#1A1208"); pG.addColorStop(0.70, "#382812"); pG.addColorStop(1, "#624922");
      } else {
        pG.addColorStop(0, "#624922"); pG.addColorStop(0.30, "#382812"); pG.addColorStop(1, "#1A1208");
      }
      ctx.fillStyle = pG;
      ctx.fillRect(px0, 0, pilW, fy);
      applyWzStonePat(hStone.pat, px0, 0, pilW, fy, 0.28);
      ctx.restore();
    });
    ctx.fillStyle = "rgba(255,228,130,0.28)";
    ctx.fillRect(pilW - 2, 0, 2, fy); ctx.fillRect(w - pilW, 0, 2, fy);
    ctx.fillStyle = "#F0BC32"; ctx.globalAlpha = 0.66;
    ctx.fillRect(0, 24, pilW, 2.2); ctx.fillRect(w - pilW, 24, pilW, 2.2);
    ctx.fillRect(0, fy - 14, pilW, 2.2); ctx.fillRect(w - pilW, fy - 14, pilW, 2.2);
    ctx.globalAlpha = 1;

    if (w >= 330) {
      drawHouseBanner(banOff, 14, banW, banH, "#EAB422", "#201B14", "#F2C440", 0.92);
      drawHouseBanner(w - banOff, 14, banW, banH, "#EAB422", "#201B14", "#F2C440", 0.92);
    }

    // 2 Đèn lồng đồng Thảo Dược Học treo xích (Brass Conservatory Lanterns)
    [M.hLanternL, M.hLanternR].forEach(([lx, ly]) => {
      ctx.save(); ctx.translate(lx, ly);
      const lg = ctx.createRadialGradient(0, 0, 2, 0, 0, 36);
      lg.addColorStop(0, "rgba(255,248,186,0.72)");
      lg.addColorStop(0.42, "rgba(246,196,62,0.24)");
      lg.addColorStop(1, "rgba(246,196,62,0)");
      ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(0, 0, 36, 0, Math.PI * 2); ctx.fill();
      // Xích treo đồng cổ
      ctx.strokeStyle = "#4A3618"; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(0, -ly); ctx.lineTo(0, -10); ctx.stroke();
      // Khung lồng kính lục giác mật ong
      const lGlass = ctx.createRadialGradient(0, 0, 0.8, 0, 0, 7.5);
      lGlass.addColorStop(0, "#FFFDF0"); lGlass.addColorStop(0.58, "#FFE68A"); lGlass.addColorStop(1, "#C68D24");
      ctx.fillStyle = lGlass; ctx.strokeStyle = "#8C6318"; ctx.lineWidth = 1.35;
      ctx.beginPath(); ctx.roundRect(-5.4, -7.5, 10.8, 15, 2.6); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "rgba(116,78,20,0.65)"; ctx.lineWidth = 0.85;
      ctx.beginPath(); ctx.moveTo(0, -7.5); ctx.lineTo(0, 7.5); ctx.stroke();
      // Mái chóp & đế đồng
      ctx.fillStyle = "#2E2212";
      ctx.beginPath(); ctx.moveTo(-7.0, -7.2); ctx.lineTo(0, -12.0); ctx.lineTo(7.0, -7.2); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-4.8, 7.5); ctx.lineTo(4.8, 7.5); ctx.lineTo(0, 10.8); ctx.closePath(); ctx.fill();
      ctx.restore();
    });

    const hVig = ctx.createRadialGradient(cx, fy * 0.46, 36, cx, fy * 0.48, Math.max(w * 0.68, fy * 0.80));
    hVig.addColorStop(0, "rgba(0,0,0,0)"); hVig.addColorStop(0.68, "rgba(28,20,8,0.08)"); hVig.addColorStop(1, "rgba(18,12,5,0.46)");
    ctx.fillStyle = hVig; ctx.fillRect(0, 0, w, fy);

    // 4. SÀN ĐÁ SA THẠCH & GỖ SỒI NHÀ KÍNH PHẢN CHIẾU THẬT LẬT TRỤC Y + THẢM DỆT VÀNG-ĐEN HUFFLEPUFF!
    const hFlSnapH_px = Math.max(4, Math.round(Math.min(h, fy) * bgDpr));
    const hFlRefC = document.createElement("canvas");
    hFlRefC.width = c.width; hFlRefC.height = hFlSnapH_px;
    const hfrctx = hFlRefC.getContext("2d");
    hfrctx.translate(0, hFlSnapH_px); hfrctx.scale(1, -1);
    hfrctx.drawImage(c, 0, 0, c.width, hFlSnapH_px, 0, 0, c.width, hFlSnapH_px);

    ctx.save(); ctx.beginPath(); ctx.rect(0, fy, w, fh); ctx.clip();
    const hFlG = ctx.createLinearGradient(0, fy, 0, h);
    hFlG.addColorStop(0, "#22190B"); hFlG.addColorStop(0.45, "#423217"); hFlG.addColorStop(1, "#1C1308");
    ctx.fillStyle = hFlG; ctx.fillRect(0, fy, w, fh);

    // Phản chiếu nắng sớm mềm từ vòm kính Nhà kính lên mặt sàn đá đánh bóng
    const hfStrip = 2;
    const hfScale = (fy * 0.54) / Math.max(36, fh);
    for (let dy = 0; dy < fh; dy += hfStrip) {
      const tF = dy / fh;
      const srcY_px = Math.min(hFlSnapH_px - 2, Math.max(0, dy * hfScale * bgDpr));
      const srcH_px = Math.max(1, Math.min(hFlSnapH_px - srcY_px, hfStrip * hfScale * bgDpr));
      ctx.globalAlpha = 0.22 * (1 - tF * 0.66);
      ctx.drawImage(hFlRefC, 0, srcY_px, c.width, srcH_px, 0, fy + dy, w, hfStrip + 0.5);
    }
    ctx.globalAlpha = 1;
    if (typeof releaseCanvas === "function") releaseCanvas(hFlRefC);

    applyWzStonePat(hStone.pat, 0, fy, w, fh, 0.20);
    const vpY = fy - fh * 1.65;
    for (let i = -5; i <= 5; i++) {
      const bx = cx + i * (w / 5.4);
      const tx = cx + (bx - cx) * ((fy - vpY) / (h - vpY));
      ctx.strokeStyle = "rgba(18, 12, 5, 0.48)"; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(tx, fy); ctx.lineTo(bx, h); ctx.stroke();
      ctx.strokeStyle = "rgba(255, 226, 124, 0.14)"; ctx.lineWidth = 0.65;
      ctx.beginPath(); ctx.moveTo(tx + 0.85, fy); ctx.lineTo(bx + 0.85, h); ctx.stroke();
    }
    [0.34, 0.68].forEach((r) => {
      const ly = fy + fh * r;
      ctx.strokeStyle = "rgba(18, 12, 5, 0.42)"; ctx.lineWidth = 1.05;
      ctx.beginPath(); ctx.moveTo(0, ly); ctx.lineTo(w, ly); ctx.stroke();
      ctx.strokeStyle = "rgba(255, 226, 124, 0.11)"; ctx.lineWidth = 0.65;
      ctx.beginPath(); ctx.moveTo(0, ly + 0.85); ctx.lineTo(w, ly + 0.85); ctx.stroke();
    });

    // Lối thảm dệt Hufflepuff màu nâu mật ong viền vàng-đen kép dẫn tới bệ trung tâm
    const traceHoneyRug = (pad = 0) => {
      ctx.beginPath();
      ctx.moveTo(cx - prx * 0.72 - pad, fy);
      ctx.lineTo(cx + prx * 0.72 + pad, fy);
      ctx.lineTo(cx + prx * 1.10 + pad * 1.4, h);
      ctx.lineTo(cx - prx * 1.10 - pad * 1.4, h);
      ctx.closePath();
    };
    traceHoneyRug(3.0);
    ctx.fillStyle = "rgba(12, 8, 3, 0.48)";
    ctx.fill();

    ctx.save();
    traceHoneyRug(0);
    const rugG = ctx.createLinearGradient(0, fy, 0, h);
    rugG.addColorStop(0, "rgba(128, 92, 22, 0.86)");
    rugG.addColorStop(0.52, "rgba(104, 72, 18, 0.90)");
    rugG.addColorStop(1, "rgba(66, 44, 12, 0.94)");
    ctx.fillStyle = rugG;
    ctx.fill();
    ctx.clip();
    const rugSheen = ctx.createLinearGradient(cx - prx, fy, cx + prx, fy);
    rugSheen.addColorStop(0, "rgba(0,0,0,0.22)");
    rugSheen.addColorStop(0.32, "rgba(255,226,118,0.16)");
    rugSheen.addColorStop(0.50, "rgba(255,246,196,0.24)");
    rugSheen.addColorStop(0.68, "rgba(255,226,118,0.16)");
    rugSheen.addColorStop(1, "rgba(0,0,0,0.22)");
    ctx.fillStyle = rugSheen;
    ctx.fillRect(cx - prx * 1.2, fy, prx * 2.4, fh);
    // Dải sọc đen & vàng Hufflepuff tinh tế 2 mép thảm
    [-1, 1].forEach((sd) => {
      ctx.strokeStyle = "rgba(24, 18, 10, 0.72)"; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(cx + sd * prx * 0.64, fy); ctx.lineTo(cx + sd * prx * 0.98, h); ctx.stroke();
      ctx.strokeStyle = "rgba(250, 206, 72, 0.84)"; ctx.lineWidth = 1.15;
      ctx.beginPath(); ctx.moveTo(cx + sd * prx * 0.59, fy); ctx.lineTo(cx + sd * prx * 0.90, h); ctx.stroke();
    });
    ctx.restore();
    traceHoneyRug(0);
    ctx.strokeStyle = "rgba(244,194,58,0.78)"; ctx.lineWidth = 1.5; ctx.stroke();

    const hFloorSheen = ctx.createRadialGradient(cx, fy + fh * 0.30, 8, cx, fy + fh * 0.52, w * 0.48);
    hFloorSheen.addColorStop(0, "rgba(255,236,154,0.24)");
    hFloorSheen.addColorStop(0.6, "rgba(222,170,66,0.08)");
    hFloorSheen.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = hFloorSheen;
    ctx.fillRect(0, fy, w, fh);
    ctx.restore();

    drawCenterPedestalAndBeam("255,218,86", "rgba(255,252,226,0.94)", "#F0BC32", 0.90, 0.28);

    if (typeof releaseCanvas === "function") releaseCanvas(hStone.tile);
    applyWzFilmGrain(0x48554698, 0.034, [2, 1, -2]);

    return _storeCabinetBgCache(cacheKey, c);
  }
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
function isWizardSurface() {
  return _ensureNoriSurfCache().surf === "wizard";
}
function getWizardHouseId() {
  const th = _ensureNoriSurfCache().theme || "light";
  if (th === "emerald") return "slytherin";
  if (th === "midnight") return "ravenclaw";
  if (th === "dark") return "gryffindor";
  return "hufflepuff";
}

// =========================================================================
// HỆ THỐNG MÈO BÉO NORI — PHONG CÁCH HARRY POTTER 2.5D RIGGING (28 VAI 4 NHÀ)
// - Giữ 100% khung mèo Nori gốc (lông người dùng chọn, tai mèo, 4 chân, mặt ω)
// - Áo choàng 3 lớp ôm khối bằng ctx.clip(traceNoriLoaf) + tà bay quán tính + tay áo liền vai
// - Râu Dumbledore & Hagrid vẽ trong hệ tọa độ mặt bám khít đường cong ω (tắt sạch miệng đen)
// - Tư thế nằm ngửa giữ nguyên áo/khăn/râu/kính, chỉ rơi mũ rời; 0 lỗi 3 tay; 0 shadowBlur; 0 Math.random trong rAF
// =========================================================================
function getWizardCharForSlot(slot = "main", ratio = 0) {
  const house = getWizardHouseId();
  if (slot === "cabinet") {
    if (house === "slytherin") return "snape";
    if (house === "ravenclaw") return "ravenclawScholar";
    if (house === "hufflepuff") return "cedric";
    return "dumbledore";
  }
  if (slot === "budget") {
    if (ratio < 0.5) {
      if (house === "slytherin") return "lucius";
      if (house === "ravenclaw") return "lockhart";
      if (house === "hufflepuff") return "niffler";
      return "weasleyTwins";
    }
    if (ratio < 1.0) {
      if (house === "slytherin") return "slughorn";
      if (house === "ravenclaw") return "cho";
      if (house === "hufflepuff") return "sprout";
      return "weasley";
    }
    if (house === "slytherin") return "voldemort";
    if (house === "ravenclaw") return "helena";
    if (house === "hufflepuff") return "fatFriar";
    return "dobby";
  }
  if (slot === "hunter") {
    if (house === "slytherin") return "bellatrix";
    if (house === "ravenclaw") return "flitwick";
    if (house === "hufflepuff") return "tonks";
    return "hermione";
  }
  if (slot === "modal") {
    if (house === "slytherin") return "bellatrix";
    if (house === "ravenclaw") return "flitwick";
    if (house === "hufflepuff") return "tonks";
    return "neville";
  }
  if (slot === "search") {
    if (house === "slytherin") return "umbridge";
    if (house === "ravenclaw") return "trelawney";
    if (house === "hufflepuff") return "sprout";
    return "hagrid";
  }
  // slot === "main" (Tab 1 Tủ sách)
  if (house === "slytherin") return "draco";
  if (house === "ravenclaw") return "luna";
  if (house === "hufflepuff") return "newt";
  return "harry";
}

function resolveWizardOutfitRole(wzChar) {
  return wzChar || getWizardCharForSlot("main");
}

function hasWizardBeard(wzChar) {
  if (!isWizardSurface()) return false;
  const role = resolveWizardOutfitRole(wzChar);
  return role === "dumbledore" || role === "hagrid";
}

function getWizardRoleStyle(role) {
  switch (role) {
    // --- GRYFFINDOR ---
    case "harry":
      return { main: "#231B20", shade: "#110D10", trim: "#B5242C", cuff: "#292026", scarf: true, house: "gryffindor", cap: "#8F1B22", pom: "#F0C348", glowRgb: "255, 98, 74" };
    case "dumbledore":
      return { main: "#5C1E38", shade: "#361020", trim: "#F0C44C", cuff: "#6B2442", flare: true, cap: "#4E1932", pom: "#FFE284", glowRgb: "255, 224, 138" };
    case "weasleyTwins":
      return { main: "#3E2A64", shade: "#25183E", trim: "#F5982E", cuff: "#4E357A", noCap: true, noCape: true, cap: "#8F1B22", pom: "#F5A832", glowRgb: "255, 166, 62" };
    case "weasley":
      return { main: "#7E2028", shade: "#4E1217", trim: "#ECC048", cuff: "#8E262F", scarf: true, cap: "#8F1B22", pom: "#F0C348", glowRgb: "126, 226, 255" };
    case "dobby":
      return { main: "#E8DEC4", shade: "#C4B48E", trim: "#A99872", cuff: null, noCap: true, noCape: true, glowRgb: "164, 232, 255" };
    case "hermione":
      return { main: "#241C21", shade: "#120E11", trim: "#B5242C", cuff: "#2B2228", scarf: true, cap: "#8F1B22", pom: "#F0C348", glowRgb: "255, 220, 108" };
    case "neville":
      return { main: "#261E22", shade: "#130F12", trim: "#D69E36", cuff: "#2E2429", scarf: true, cap: "#6E4A28", pom: "#F0C348", glowRgb: "242, 108, 96" };
    case "hagrid":
      return { main: "#5C3A22", shade: "#382112", trim: "#9A6B46", cuff: "#6B452A", cap: "#4A2E1B", pom: "#E6B87A", glowRgb: "138, 226, 255" };

    // --- SLYTHERIN ---
    case "draco":
      return { main: "#15231D", shade: "#09110E", trim: "#CFE4EC", cuff: "#1C2E26", scarf: true, cap: "#156B40", pom: "#E4F4FA", glowRgb: "74, 232, 152" };
    case "snape":
      return { main: "#131817", shade: "#070909", trim: "#B8D4DC", cuff: "#18201E", highCollar: true, cap: "#0F241A", pom: "#BFE4EC", glowRgb: "64, 226, 154" };
    case "lucius":
      return { main: "#10281C", shade: "#07140E", trim: "#E2F2F8", cuff: "#173626", cap: "#0F291D", pom: "#E6F6FA", glowRgb: "110, 240, 178" };
    case "slughorn":
      return { main: "#1E4B36", shade: "#102B1F", trim: "#E4BE5E", cuff: "#265C43", cap: "#1B4632", pom: "#F0CC6E", glowRgb: "255, 214, 96" };
    case "voldemort":
      return { main: "#121514", shade: "#050707", trim: "#2EE67A", cuff: "#161B19", ragged: true, noCap: true, glowRgb: "68, 255, 118" };
    case "bellatrix":
      return { main: "#1A141D", shade: "#0A070C", trim: "#B2A8C2", cuff: "#231B28", ragged: true, noCap: true, glowRgb: "184, 126, 255" };
    case "umbridge":
      return { main: "#F29CB8", shade: "#C96A8B", trim: "#FFF2F6", cuff: "#F6ADC5", noCape: true, cap: "#B42246", pom: "#FFD8E6", glowRgb: "255, 112, 152" };

    // --- RAVENCLAW ---
    case "luna":
      return { main: "#223F74", shade: "#122446", trim: "#D8A254", cuff: "#2B4D8A", scarf: true, cap: "#1E4A8E", pom: "#E8B666", glowRgb: "148, 214, 255" };
    case "ravenclawScholar":
      return { main: "#1A3870", shade: "#0D1E42", trim: "#DFB062", cuff: "#22468A", scarf: true, cap: "#1A4286", pom: "#F2CE84", glowRgb: "162, 224, 255" };
    case "lockhart":
      return { main: "#E6A852", shade: "#B27528", trim: "#FFF4C4", cuff: "#F2BC6C", noCap: true, cap: "#D89A42", pom: "#FFF6CC", glowRgb: "255, 236, 146" };
    case "cho":
      return { main: "#1E4282", shade: "#10264E", trim: "#D8A458", cuff: "#26519C", scarf: true, cap: "#1E4A8E", pom: "#E6B86C", glowRgb: "184, 232, 255" };
    case "helena":
      return { main: "rgba(186, 224, 252, 0.72)", shade: "rgba(116, 166, 214, 0.56)", trim: "#EEF8FF", cuff: "rgba(196, 230, 255, 0.66)", ghost: true, noCap: true, glowRgb: "194, 236, 255" };
    case "flitwick":
      return { main: "#1A325C", shade: "#0E1C36", trim: "#E0AF60", cuff: "#223E70", cap: "#1A3B74", pom: "#ECC072", glowRgb: "166, 218, 255" };
    case "trelawney":
      return { main: "#4E3862", shade: "#2B1E38", trim: "#DFB468", cuff: "#5F4676", cap: "#4E3862", pom: "#F0CA7A", glowRgb: "198, 178, 255" };

    // --- HUFFLEPUFF ---
    case "newt":
      return { main: "#1F5D6E", shade: "#113844", trim: "#EAB422", cuff: "#287084", cap: "#1F5D6E", pom: "#F2C446", glowRgb: "255, 216, 98" };
    case "cedric":
      return { main: "#2A241A", shade: "#16120C", trim: "#F0BE32", cuff: "#342C1F", scarf: true, cap: "#EAB422", pom: "#241E16", glowRgb: "255, 224, 102" };
    case "niffler":
      return { main: "#232126", shade: "#111014", trim: "#F4C648", cuff: null, noCap: true, noCape: true, glowRgb: "255, 220, 96" };
    case "sprout":
      return { main: "#5A4A2E", shade: "#382D1B", trim: "#84C258", cuff: "#6B5838", cap: "#4C3E26", pom: "#8ED062", glowRgb: "172, 236, 112" };
    case "fatFriar":
      return { main: "rgba(248, 224, 152, 0.72)", shade: "rgba(186, 146, 68, 0.56)", trim: "#FFF6CE", cuff: "rgba(250, 228, 162, 0.66)", ghost: true, noCap: true, glowRgb: "255, 232, 138" };
    case "tonks":
      return { main: "#23222A", shade: "#100F14", trim: "#D8DCE6", cuff: "#2E2D38", noCap: true, noCape: true, glowRgb: "238, 102, 214" };
    default:
      return { main: "#231B20", shade: "#110D10", trim: "#EAB422", cuff: "#2A2126", scarf: true, cap: "#241E17", pom: "#EAB422", glowRgb: "255, 214, 96" };
  }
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
    scarfA: isEme ? "#156B40" : isMid ? "#1E4A8E" : isHuff ? "#EAB422" : "#8F1B22",
    scarfB: isEme ? "#DCECF2" : isMid ? "#D8A254" : isHuff ? "#231D16" : "#F0C348",
    hatFill: isEme ? "#0F291D" : isMid ? "#14223B" : isHuff ? "#241E17" : "#2E1315",
    hatShade: isEme ? "#08140E" : isMid ? "#0B1424" : isHuff ? "#14100C" : "#1A0A0B",
    hatBand: isEme ? "#1B7E4C" : isMid ? "#CE9C50" : isHuff ? "#E8B224" : "#9E1F26",
    gold: isEme ? "#CFE3EA" : isMid ? "#D8AE64" : isHuff ? "#EAB626" : "#ECC048",
    goldHi: isEme ? "#F4FCFF" : isMid ? "#FFF2D2" : isHuff ? "#FFF6C8" : "#FFF6CC",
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

function _wizardTraceBodyPath(ctx, rx, ry) {
  if (typeof traceNoriLoaf === "function") {
    traceNoriLoaf(ctx, rx, ry);
    return;
  }
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(rx * 0.9, 0, rx * 1.12, -ry * 0.24, rx * 1.02, -ry * 0.96);
  ctx.bezierCurveTo(rx * 0.92, -ry * 1.66, rx * 0.55, -ry * 1.92, 0, -ry * 1.92);
  ctx.bezierCurveTo(-rx * 0.55, -ry * 1.92, -rx * 0.92, -ry * 1.66, -rx * 1.02, -ry * 0.96);
  ctx.bezierCurveTo(-rx * 1.12, -ry * 0.24, -rx * 0.9, 0, 0, 0);
  ctx.closePath();
}

// =========================================================================
// 1. LỚP 1 (SAU LƯNG): TÀ ÁO CHOÀNG QUÁN TÍNH + ĐẠO CỤ SAU LƯNG 3D
// =========================================================================
function _drawWizardBackItem(ctx, role, rx, ry, outlineCol, clock, runDir, backShiftX, moveMix, gait, onTopBack) {
  const stepBob = Math.sin(gait) * 0.55 * moveMix;
  const s = onTopBack ? 1 : -runDir;
  const sway = Math.sin(clock * 4.2) * 0.045;

  if (role === "harry" || role === "draco") {
    // Chổi đua Firebolt (Harry: gỗ bóng 3 sắc độ + đai đồng) & Nimbus 2001 (Draco: đen bóng mũi bạc)
    const isDraco = role === "draco";
    ctx.save();
    ctx.translate(onTopBack ? 0 : s * 2.4 + backShiftX * 0.55, -ry * 1.02 + stepBob);
    ctx.rotate((onTopBack ? -0.50 : s * 0.54) + sway);
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(-14.0, 0); ctx.lineTo(13.5, 0); ctx.stroke();

    const shaftG = ctx.createLinearGradient(-14, -1.5, 13, 1.5);
    if (isDraco) {
      shaftG.addColorStop(0, "#384A44"); shaftG.addColorStop(0.5, "#141D1A"); shaftG.addColorStop(1, "#090E0C");
    } else {
      shaftG.addColorStop(0, "#A86634"); shaftG.addColorStop(0.5, "#6E3C1A"); shaftG.addColorStop(1, "#3E200C");
    }
    ctx.strokeStyle = shaftG;
    ctx.lineWidth = 2.0;
    ctx.beginPath(); ctx.moveTo(-13.6, 0); ctx.lineTo(13.2, 0); ctx.stroke();

    // Mũi bạc sáng Nimbus 2001 hoặc đầu đồng Firebolt
    ctx.strokeStyle = isDraco ? "#EDF8FC" : "#F2CA66";
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(-13.6, 0); ctx.lineTo(isDraco ? -9.4 : -11.4, 0); ctx.stroke();

    // Bó cành đuôi chổi tỉa nét 3D
    const tailG = ctx.createLinearGradient(8.5, -4, 18.5, 4);
    if (isDraco) {
      tailG.addColorStop(0, "#2C3E38"); tailG.addColorStop(1, "#121A18");
    } else {
      tailG.addColorStop(0, "#C48844"); tailG.addColorStop(1, "#6A421A");
    }
    ctx.fillStyle = tailG;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(8.5, -1.4);
    ctx.lineTo(18.0, -4.3);
    ctx.quadraticCurveTo(19.4, 0, 18.0, 4.3);
    ctx.lineTo(8.5, 1.4);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    ctx.strokeStyle = isDraco ? "rgba(214,238,246,0.45)" : "rgba(255,226,162,0.45)";
    ctx.lineWidth = 0.65;
    ctx.beginPath();
    ctx.moveTo(10.5, -1.2); ctx.lineTo(17.2, -2.4);
    ctx.moveTo(10.5, 0); ctx.lineTo(18.0, 0);
    ctx.moveTo(10.5, 1.2); ctx.lineTo(17.2, 2.4);
    ctx.stroke();

    ctx.strokeStyle = isDraco ? "#E2F4FA" : "#F4C954";
    ctx.lineWidth = 1.55;
    ctx.beginPath(); ctx.moveTo(9.4, -2.0); ctx.lineTo(9.4, 2.0); ctx.stroke();
    ctx.restore();
  } else if (role === "newt") {
    // Va-li da sinh vật huyền bí khóa đồng hé tia sáng vàng ấm
    const lidPulse = 0.65 + 0.35 * Math.sin(clock * 4.0);
    ctx.save();
    ctx.translate(onTopBack ? 0 : s * rx * 0.66 + backShiftX * 0.5, -ry * (onTopBack ? 0.80 : 0.74) + stepBob);
    ctx.rotate(onTopBack ? 0 : s * 0.16);
    const cg = ctx.createLinearGradient(-6.5, -4.5, 6.5, 4.5);
    cg.addColorStop(0, "#9E6034"); cg.addColorStop(0.55, "#74411E"); cg.addColorStop(1, "#482610");
    ctx.fillStyle = cg;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.roundRect(-6.6, -4.5, 13.2, 9.0, 1.8); ctx.fill(); ctx.stroke();
    // Khe hé sáng vàng bên trong va-li
    ctx.strokeStyle = `rgba(255, 232, 128, ${(0.88 * lidPulse).toFixed(2)})`;
    ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.moveTo(-5.8, -1.6); ctx.lineTo(5.8, -1.6); ctx.stroke();
    // 2 đai da & khóa đồng
    ctx.strokeStyle = "#EAB626";
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(-3.3, -4.4); ctx.lineTo(-3.3, 4.4);
    ctx.moveTo(3.3, -4.4); ctx.lineTo(3.3, 4.4);
    ctx.stroke();
    ctx.fillStyle = "#FFF2B2";
    ctx.fillRect(-1.3, -5.2, 2.6, 1.9);
    ctx.restore();
  } else if (role === "cedric") {
    // Quả Trứng Vàng Tam Pháp Thuật khắc rãnh gân phát sáng
    const glow = 0.68 + 0.32 * Math.sin(clock * 4.6);
    ctx.save();
    ctx.translate(onTopBack ? 0 : s * rx * 0.72 + backShiftX * 0.5, -ry * 0.88 + stepBob);
    ctx.rotate(onTopBack ? 0 : s * 0.22 + sway);
    const halo = ctx.createRadialGradient(0, 0, 1, 0, 0, 8.2);
    halo.addColorStop(0, `rgba(255, 238, 146, ${(0.55 * glow).toFixed(2)})`);
    halo.addColorStop(1, "rgba(255, 204, 72, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(0, 0, 8.2, 0, Math.PI * 2); ctx.fill();

    const eg = ctx.createRadialGradient(-1.6, -2.5, 0.5, 0, 0, 6.2);
    eg.addColorStop(0, "#FFFCE0"); eg.addColorStop(0.5, "#F2BE36"); eg.addColorStop(1, "#8A5E0A");
    ctx.fillStyle = eg;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.15;
    ctx.beginPath(); ctx.ellipse(0, 0, 4.5, 5.9, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = `rgba(255, 250, 210, ${(0.82 * glow).toFixed(2)})`;
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.moveTo(-3.8, -0.5); ctx.quadraticCurveTo(0, 1.3, 3.8, -0.5);
    ctx.moveTo(0, -5.5); ctx.lineTo(0, 0.5);
    ctx.stroke();
    ctx.restore();
  }
}

function drawNoriWizardBackProp(ctx, wzChar, rx, ry, outlineCol, clock = 0, dir = 1, backView = false, rig = null) {
  if (!isWizardSurface()) return;
  const role = resolveWizardOutfitRole(wzChar);
  const st = getWizardRoleStyle(role);
  const faceDir = rig && typeof rig.faceDir === "number" ? rig.faceDir : 0;
  const faceShift = rig && typeof rig.faceShift === "number" ? rig.faceShift : faceDir * 3.4;
  const moveMix = rig && typeof rig.moveMix === "number" ? rig.moveMix : 0;
  const hopY = rig && typeof rig.hopY === "number" ? rig.hopY : 0;
  const gait = rig && typeof rig.gait === "number" ? rig.gait : 0;
  const isSleeping = Boolean(rig && rig.isSleeping);
  const backShiftX = backView ? 0 : -faceShift * 0.52;
  const runDir = dir >= 0 ? 1 : -1;
  const trailDir = -runDir;
  const billow = moveMix * (3.4 + Math.abs(Math.sin(gait)) * 2.0) + Math.min(2.8, Math.abs(hopY) * 0.20);
  const wave = Math.sin(clock * (4.2 + moveMix * 7.2)) * (0.7 + moveMix * 1.15);

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // 1A. Tà áo choàng bay phía sau theo vận tốc vx / moveMix (trừ vai không mặc áo choàng dài)
  if (!st.noCape && !backView) {
    const capeTopY = -ry * 0.86;
    const capeBotY = isSleeping ? -0.4 : (0.6 - Math.min(2.4, Math.abs(hopY) * 0.15));
    const leftEdge = -rx * 1.05 + backShiftX * 0.55 + (trailDir < 0 ? -billow : moveMix * 0.8);
    const rightEdge = rx * 1.05 + backShiftX * 0.55 + (trailDir > 0 ? billow : -moveMix * 0.8);

    const cpG = ctx.createLinearGradient(0, capeTopY, 0, capeBotY + 2);
    cpG.addColorStop(0, st.main);
    cpG.addColorStop(1, st.shade);
    ctx.fillStyle = cpG;
    ctx.strokeStyle = st.ghost ? st.trim : (role === "voldemort" || role === "bellatrix" ? "#26322D" : outlineCol);
    ctx.lineWidth = st.ghost ? 1.05 : 1.4;
    ctx.beginPath();
    ctx.moveTo(-rx * 0.84 + backShiftX * 0.35, capeTopY);
    ctx.lineTo(rx * 0.84 + backShiftX * 0.35, capeTopY);
    ctx.quadraticCurveTo(rightEdge + 1.1, (capeTopY + capeBotY) * 0.55, rightEdge + wave * 0.45, capeBotY - (st.ragged ? 1.1 : 0));
    if (st.ragged) {
      const spanW = rightEdge - leftEdge;
      ctx.lineTo(leftEdge + spanW * 0.72, capeBotY + 1.4);
      ctx.lineTo(leftEdge + spanW * 0.50, capeBotY - 1.2);
      ctx.lineTo(leftEdge + spanW * 0.26, capeBotY + 1.3);
      ctx.lineTo(leftEdge + wave * 0.45, capeBotY - 0.8);
    } else {
      ctx.quadraticCurveTo(backShiftX + trailDir * billow * 0.45, capeBotY + 1.8 + wave * 0.25, leftEdge + wave * 0.45, capeBotY);
    }
    ctx.quadraticCurveTo(leftEdge - 1.1, (capeTopY + capeBotY) * 0.55, -rx * 0.84 + backShiftX * 0.35, capeTopY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (st.trim && !st.ragged) {
      ctx.strokeStyle = st.trim;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(leftEdge + 1.6 + wave * 0.35, capeBotY - 1.0);
      ctx.quadraticCurveTo(backShiftX + trailDir * billow * 0.42, capeBotY + 0.6 + wave * 0.2, rightEdge - 1.6 + wave * 0.35, capeBotY - 1.0);
      ctx.stroke();
    }

    // Làn khói đen bay nhẹ quanh gấu áo Voldemort / khói bạc mờ quanh hồn ma Helena & Fat Friar
    if (role === "voldemort" || st.ghost) {
      for (let k = 0; k < 2; k++) {
        const pr = ((clock * 0.85) + k * 0.5) % 1;
        const al = Math.sin(pr * Math.PI) * 0.55;
        if (al <= 0.04) continue;
        const side = k === 0 ? -1 : 1;
        const px = side * (rx * 0.88) + backShiftX + trailDir * pr * (3.5 + moveMix * 5.5);
        const py = -ry * 0.42 - pr * 6.5;
        ctx.fillStyle = role === "voldemort"
          ? `rgba(18, 28, 22, ${al.toFixed(2)})`
          : `rgba(${st.glowRgb}, ${(al * 0.8).toFixed(2)})`;
        ctx.beginPath(); ctx.arc(px, py, 2.0 - pr * 0.7, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  // 1B. Cặp tai gia tinh nhọn có gân hồng sau tai mèo cho Dobby
  if (role === "dobby") {
    const droop = isSleeping ? 0.46 : 0.24;
    [-1, 1].forEach((side) => {
      const pSc = 1 - side * faceDir * 0.14;
      ctx.save();
      ctx.translate(side * (rx * 0.78) + backShiftX * 0.3, -ry * 1.44);
      ctx.rotate(side * (droop + Math.sin(clock * 3.8 + side) * 0.04));
      const eg = ctx.createLinearGradient(0, -2, side * 10, 2);
      eg.addColorStop(0, "#F2DEC8"); eg.addColorStop(1, "#D8B99B");
      ctx.fillStyle = eg;
      ctx.strokeStyle = outlineCol;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, -1.9);
      ctx.quadraticCurveTo(side * 6.8 * pSc, -2.5, side * 10.2 * pSc, 1.3);
      ctx.quadraticCurveTo(side * 4.8 * pSc, 2.7, 0, 1.8);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Gân hồng bên trong tai gia tinh
      ctx.strokeStyle = "rgba(218, 132, 138, 0.65)";
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(side * 1.5 * pSc, 0);
      ctx.quadraticCurveTo(side * 5.2 * pSc, -0.4, side * 7.6 * pSc, 0.8);
      ctx.stroke();
      ctx.restore();
    });
  } else if (!backView && !isSleeping) {
    _drawWizardBackItem(ctx, role, rx, ry, outlineCol, clock, runDir, backShiftX, moveMix, gait, false);
  }

  ctx.restore();
}

// =========================================================================
// 2. LỚP 2 (THÂN ÁO ÔM KHỐI BẰNG CLIP) + KHĂN NHÀ BAY QUÁN TÍNH + LỚP 3 (TAY ÁO CLIP)
// =========================================================================
function drawNoriWizardScarf(ctx, rx, ry, faceShift, outlineCol, clock = 0, backView = false, wzChar = null, rig = null) {
  if (!isWizardSurface()) return;
  const role = resolveWizardOutfitRole(wzChar);
  const st = getWizardRoleStyle(role);
  const wp = getWizardPropPalette();
  const shift = backView ? 0 : faceShift * 0.56;
  const faceDir = rig && typeof rig.faceDir === "number" ? rig.faceDir : (faceShift / 3.4);
  const moveMix = rig && typeof rig.moveMix === "number" ? rig.moveMix : 0;
  const gait = rig && typeof rig.gait === "number" ? rig.gait : 0;
  const vx = rig && typeof rig.vx === "number" ? rig.vx : 0;
  const dir = rig && typeof rig.dir === "number" ? rig.dir : (faceDir < -0.1 ? -1 : 1);
  const sway = Math.sin(clock * 4.6) * 0.65;
  const inertia = Math.max(-0.42, Math.min(0.42, -vx * 0.0014));
  const yNeck = -ry * 0.56;

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // --- MẶT SAU (BACK VIEW: mở tủ kính / lau kính) ---
  if (backView) {
    if (!st.noCape) {
      const cg = ctx.createLinearGradient(0, -ry * 0.84, 0, 2.2);
      cg.addColorStop(0, st.main);
      cg.addColorStop(1, st.shade);
      ctx.fillStyle = cg;
      ctx.strokeStyle = st.ghost ? st.trim : (role === "voldemort" || role === "bellatrix" ? "#2E3A34" : outlineCol);
      ctx.lineWidth = st.ghost ? 1.05 : 1.3;
      ctx.beginPath();
      ctx.moveTo(-rx * 0.94, -ry * 0.72);
      ctx.quadraticCurveTo(0, -ry * 0.44, rx * 0.94, -ry * 0.72);
      ctx.quadraticCurveTo(rx * 1.08 + sway * 0.5, -ry * 0.18, rx * 0.90 + sway * 0.55, 0.8);
      if (st.ragged) {
        ctx.lineTo(rx * 0.44, -0.6);
        ctx.lineTo(rx * 0.08, 2.0);
        ctx.lineTo(-rx * 0.24, -0.5);
        ctx.lineTo(-rx * 0.60, 1.8);
        ctx.lineTo(-rx * 0.90 + sway * 0.4, 0.2);
      } else {
        ctx.quadraticCurveTo(0, 2.2, -rx * 0.90 + sway * 0.4, 0.8);
      }
      ctx.quadraticCurveTo(-rx * 1.08 + sway * 0.3, -ry * 0.18, -rx * 0.94, -ry * 0.72);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Nếp gấp dọc 3D sau lưng
      ctx.strokeStyle = "rgba(0, 0, 0, 0.22)";
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(-rx * 0.35, -ry * 0.52); ctx.quadraticCurveTo(-rx * 0.42, -ry * 0.12, -rx * 0.36, 0.4);
      ctx.moveTo(rx * 0.35, -ry * 0.52); ctx.quadraticCurveTo(rx * 0.42, -ry * 0.12, rx * 0.36, 0.4);
      ctx.stroke();

      if (st.trim && !st.ragged) {
        ctx.strokeStyle = st.trim;
        ctx.lineWidth = 0.88;
        ctx.beginPath();
        ctx.moveTo(-rx * 0.76 + sway * 0.35, -0.2);
        ctx.quadraticCurveTo(0, 1.2, rx * 0.76 + sway * 0.45, -0.2);
        ctx.stroke();
      }
      if (role === "dumbledore") {
        // Sao nhỏ thêu sau lưng áo choàng Dumbledore
        ctx.fillStyle = "#FFE694";
        ctx.beginPath();
        ctx.arc(-3.8, -3.2, 0.75, 0, Math.PI * 2);
        ctx.arc(3.4, -2.0, 0.7, 0, Math.PI * 2);
        ctx.arc(0.2, -4.6, 0.85, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (st.scarf || role === "newt") {
      // Đuôi khăn vắt sau lưng khi quay lưng
      ctx.save();
      ctx.translate(4.8, yNeck + 2.6);
      ctx.rotate(0.14 + sway * 0.08);
      ctx.fillStyle = wp.scarfA;
      ctx.strokeStyle = outlineCol;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-2.1, -0.4); ctx.lineTo(2.3, -0.4); ctx.lineTo(2.9, 5.2); ctx.lineTo(-1.5, 5.4); ctx.closePath();
      ctx.fill();
      ctx.fillStyle = wp.scarfB;
      ctx.fillRect(-1.4, 1.5, 4.0, 1.5);
      ctx.stroke();
      ctx.restore();
    }
    _drawWizardBackItem(ctx, role, rx, ry, outlineCol, clock, dir, 0, moveMix, gait, true);
    ctx.restore();
    return;
  }

  // --- MẶT TRƯỚC: THÂN ÁO ÔM KHÍT ĐƯỜNG CONG THÂN MÈO BẰNG CLIP() ---
  ctx.save();
  _wizardTraceBodyPath(ctx, rx, ry);
  ctx.clip();

  const bodyTop = -ry * 0.76;
  const openHalf = role === "dobby" ? rx * 0.42 : role === "niffler" ? rx * 0.48 : role === "snape" || role === "voldemort" ? rx * 0.27 : rx * 0.36;
  const bodyG = ctx.createLinearGradient(-rx, bodyTop, rx, 1);
  bodyG.addColorStop(0, st.shade);
  bodyG.addColorStop(0.28, st.main);
  bodyG.addColorStop(0.72, st.main);
  bodyG.addColorStop(1, st.shade);

  if (role === "niffler") {
    // Niffler: Túi bụng đầy đồng vàng Galleon & viên ngọc lấp lánh ôm sát bụng dưới!
    const pG = ctx.createLinearGradient(-rx * 0.55, -ry * 0.52, rx * 0.55, 1);
    pG.addColorStop(0, "#2E2A32"); pG.addColorStop(0.5, "#1E1B22"); pG.addColorStop(1, "#121016");
    ctx.fillStyle = pG;
    ctx.strokeStyle = "#EAB626";
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-rx * 0.54 + shift * 0.5, -ry * 0.48);
    ctx.quadraticCurveTo(shift * 0.55, -ry * 0.28, rx * 0.54 + shift * 0.5, -ry * 0.48);
    ctx.lineTo(rx * 0.46 + shift * 0.5, 1.0);
    ctx.lineTo(-rx * 0.46 + shift * 0.5, 1.0);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    // Đồng vàng Galleon & viên hồng ngọc thò ra khỏi miệng túi
    [[-3.6, -ry * 0.48, "#FFD658"], [0, -ry * 0.52, "#FFF09E"], [3.5, -ry * 0.47, "#F2B632"]].forEach(([gx, gy, col]) => {
      ctx.fillStyle = col;
      ctx.strokeStyle = "#8C5D12";
      ctx.lineWidth = 0.65;
      ctx.beginPath(); ctx.arc(shift * 0.52 + gx, gy, 1.75, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    });
    ctx.fillStyle = "#5CE0FF";
    ctx.beginPath(); ctx.arc(shift * 0.52 - 1.6, -ry * 0.44, 1.0, 0, Math.PI * 2); ctx.fill();
  } else {
    // Áo choàng / áo khoác / áo len / cardigan ôm khít 2 bên sườn mèo, mở chữ V ngược khoe bụng trắng!
    ctx.fillStyle = bodyG;
    ctx.strokeStyle = st.ghost ? st.trim : (role === "snape" || role === "voldemort" ? "#0A0C0B" : outlineCol);
    ctx.lineWidth = 0.95;

    // Vạt trái (liền ra sát vai để khớp 100% với tay áo clip!)
    ctx.beginPath();
    ctx.moveTo(-rx * 1.16, bodyTop - 0.6);
    ctx.quadraticCurveTo(-rx * 0.54 + shift * 0.5, yNeck + 1.0, shift + 0.4, yNeck + 1.5);
    ctx.quadraticCurveTo(-rx * 0.18 + shift * 0.65, -ry * 0.22, -openHalf + shift * 0.55, 1.0);
    ctx.lineTo(-rx * 1.18, 1.0);
    ctx.closePath();
    ctx.fill();

    // Vạt phải
    ctx.beginPath();
    ctx.moveTo(rx * 1.16, bodyTop - 0.6);
    ctx.quadraticCurveTo(rx * 0.54 + shift * 0.5, yNeck + 1.0, shift - 0.4, yNeck + 1.5);
    ctx.quadraticCurveTo(rx * 0.18 + shift * 0.65, -ry * 0.22, openHalf + shift * 0.55, 1.0);
    ctx.lineTo(rx * 1.18, 1.0);
    ctx.closePath();
    ctx.fill();

    // Viền cổ áo & 2 mép vạt trong
    ctx.beginPath();
    ctx.moveTo(-rx * 1.06, bodyTop - 0.4);
    ctx.quadraticCurveTo(-rx * 0.54 + shift * 0.5, yNeck + 1.0, shift, yNeck + 1.5);
    ctx.quadraticCurveTo(rx * 0.54 + shift * 0.5, yNeck + 1.0, rx * 1.06, bodyTop - 0.4);
    ctx.moveTo(shift, yNeck + 1.5);
    ctx.quadraticCurveTo(-rx * 0.18 + shift * 0.65, -ry * 0.22, -openHalf + shift * 0.55, 1.0);
    ctx.moveTo(shift, yNeck + 1.5);
    ctx.quadraticCurveTo(rx * 0.18 + shift * 0.65, -ry * 0.22, openHalf + shift * 0.55, 1.0);
    ctx.stroke();

    // Bóng tụ AO mềm phía trên vành cổ áo
    if (!st.ghost) {
      ctx.strokeStyle = "rgba(0, 0, 0, 0.24)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-rx * 0.96, bodyTop + 0.8);
      ctx.quadraticCurveTo(shift, yNeck + 2.4, rx * 0.96, bodyTop + 0.8);
      ctx.stroke();
    }

    // Nếp gấp vải dọc 2 bên sườn áo tạo khối 3D
    ctx.strokeStyle = st.ghost ? "rgba(255, 255, 255, 0.28)" : "rgba(0, 0, 0, 0.22)";
    ctx.lineWidth = 0.88;
    ctx.beginPath();
    ctx.moveTo(-rx * 0.64 + shift * 0.3, yNeck + 1.8); ctx.quadraticCurveTo(-rx * 0.72 + shift * 0.25, -ry * 0.22, -rx * 0.68 + shift * 0.2, 0.6);
    ctx.moveTo(rx * 0.64 + shift * 0.3, yNeck + 1.8); ctx.quadraticCurveTo(rx * 0.72 + shift * 0.25, -ry * 0.22, rx * 0.68 + shift * 0.2, 0.6);
    ctx.stroke();

    // Viền thêu / chỉ kim loại chạy dọc mép vạt áo
    if (st.trim) {
      ctx.strokeStyle = st.trim;
      ctx.lineWidth = role === "dumbledore" || role === "lockhart" ? 1.0 : 0.82;
      ctx.beginPath();
      ctx.moveTo(shift - 0.8, yNeck + 1.8);
      ctx.quadraticCurveTo(-rx * 0.20 + shift * 0.62, -ry * 0.22, -openHalf + shift * 0.55 - 0.4, 0.6);
      ctx.moveTo(shift + 0.8, yNeck + 1.8);
      ctx.quadraticCurveTo(rx * 0.20 + shift * 0.62, -ry * 0.22, openHalf + shift * 0.55 + 0.4, 0.6);
      ctx.stroke();
    }

    // Chi tiết chất liệu đặc thù trên thân áo
    if (role === "umbridge") {
      // Sọc ngang len hồng cardigan + cúc ngọc trai
      ctx.strokeStyle = "rgba(255, 236, 244, 0.55)";
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(-rx * 0.95, yNeck + 3.2); ctx.lineTo(-rx * 0.35 + shift * 0.5, yNeck + 3.2);
      ctx.moveTo(rx * 0.35 + shift * 0.5, yNeck + 3.2); ctx.lineTo(rx * 0.95, yNeck + 3.2);
      ctx.stroke();
      ctx.fillStyle = "#FFF8FA";
      ctx.beginPath();
      ctx.arc(shift - 2.6, yNeck + 3.1, 0.72, 0, Math.PI * 2);
      ctx.arc(shift + 2.6, yNeck + 3.1, 0.72, 0, Math.PI * 2);
      ctx.fill();
    } else if (role === "tonks") {
      // Ve áo khoác da bẻ chéo + cúc bạc cá tính
      ctx.fillStyle = "#343342";
      ctx.beginPath();
      ctx.moveTo(shift - 1.2, yNeck + 1.6); ctx.lineTo(-rx * 0.56 + shift * 0.4, yNeck + 0.6); ctx.lineTo(-rx * 0.42 + shift * 0.4, yNeck + 3.4); ctx.closePath();
      ctx.moveTo(shift + 1.2, yNeck + 1.6); ctx.lineTo(rx * 0.56 + shift * 0.4, yNeck + 0.6); ctx.lineTo(rx * 0.42 + shift * 0.4, yNeck + 3.4); ctx.closePath();
      ctx.fill();
    } else if (role === "hagrid" || role === "slughorn") {
      // Hàng cúc gỗ/đồng dọc vạt áo
      ctx.fillStyle = role === "hagrid" ? "#B88652" : "#F2CC66";
      ctx.beginPath();
      ctx.arc(shift - 2.4, yNeck + 3.0, 0.85, 0, Math.PI * 2);
      ctx.arc(shift + 2.4, yNeck + 3.0, 0.85, 0, Math.PI * 2);
      ctx.fill();
    } else if (role === "sprout") {
      // Dây đeo tạp dề Thảo dược học
      ctx.strokeStyle = "#8C764C";
      ctx.lineWidth = 1.45;
      ctx.beginPath();
      ctx.moveTo(-rx * 0.62, yNeck - 0.3); ctx.lineTo(-rx * 0.48 + shift * 0.4, 0.8);
      ctx.moveTo(rx * 0.62, yNeck - 0.3); ctx.lineTo(rx * 0.48 + shift * 0.4, 0.8);
      ctx.stroke();
    } else if (role === "fatFriar") {
      // Dây thừng tu sĩ buộc ngang eo
      ctx.strokeStyle = "#FFF4C4";
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.moveTo(-rx * 0.85, -ry * 0.16);
      ctx.quadraticCurveTo(shift * 0.5, -ry * 0.04, rx * 0.85, -ry * 0.16);
      ctx.stroke();
    } else if (role === "weasleyTwins" || role === "weasley") {
      // Chữ "W" (Fred & George) / "R" (Ron) nhỏ sắc nét thêu trên ngực áo len
      ctx.fillStyle = "#FFE278";
      ctx.font = '700 4.8px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText(role === "weasleyTwins" ? "W" : "R", shift - 4.8, yNeck + 4.4);
    } else if (role === "trelawney") {
      // Hoa văn khăn choàng xếp lớp tua rua
      ctx.strokeStyle = "#E8BC66";
      ctx.lineWidth = 0.85;
      ctx.setLineDash([1.6, 1.4]);
      ctx.beginPath();
      ctx.moveTo(-rx * 0.92, yNeck + 2.2);
      ctx.quadraticCurveTo(shift, yNeck + 4.2, rx * 0.92, yNeck + 2.2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  ctx.restore(); // end clip(_wizardTraceBodyPath)

  // Cổ áo dựng sắc cạnh ngoài vai của Bậc thầy Độc dược Snape
  if (st.highCollar) {
    [-1, 1].forEach((sd) => {
      const cx0 = sd * rx * 0.86 + shift * 0.25;
      ctx.fillStyle = "#161E1C";
      ctx.strokeStyle = "#080B0A";
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(cx0 - sd * 2.0, yNeck + 1.2);
      ctx.lineTo(cx0 + sd * 2.2, yNeck - 3.6);
      ctx.lineTo(cx0 + sd * 0.6, yNeck + 1.8);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "#B8D4DC";
      ctx.lineWidth = 0.65;
      ctx.beginPath(); ctx.moveTo(cx0 + sd * 2.0, yNeck - 3.3); ctx.lineTo(cx0 + sd * 0.5, yNeck + 1.5); ctx.stroke();
    });
  }

  // --- KHĂN QUÀNG SỌC NHÀ HOGWARTS (ÔM MỀM QUANH CỔ + ĐUÔI BAY QUÁN TÍNH) ---
  if (st.scarf) {
    const xHalf = rx * 0.89;
    const sY = yNeck + 0.2;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-xHalf, sY - 1.3);
    ctx.quadraticCurveTo(shift, sY + 2.3, xHalf, sY - 1.3);
    ctx.lineTo(xHalf * 0.96, sY + 2.2);
    ctx.quadraticCurveTo(shift, sY + 5.4, -xHalf * 0.96, sY + 2.2);
    ctx.closePath();
    const scG = ctx.createLinearGradient(-xHalf, sY, xHalf, sY);
    scG.addColorStop(0, wp.scarfA); scG.addColorStop(0.5, wp.scarfA); scG.addColorStop(1, wp.scarfA);
    ctx.fillStyle = scG;
    ctx.fill();

    // 4 sọc màu phụ uốn theo độ cong khăn
    ctx.fillStyle = wp.scarfB;
    const bandT = [0.16, 0.36, 0.56, 0.76];
    const dtHalf = 0.055;
    for (let i = 0; i < bandT.length; i++) {
      const t1 = bandT[i] - dtHalf;
      const t2 = bandT[i] + dtHalf;
      const qx = (t, x0, x1, x2) => (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * x1 + t * t * x2;
      const qy = (t, y0, y1, y2) => (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * y1 + t * t * y2;
      ctx.beginPath();
      ctx.moveTo(qx(t1, -xHalf, shift, xHalf), qy(t1, sY - 1.3, sY + 2.3, sY - 1.3));
      ctx.lineTo(qx(t2, -xHalf, shift, xHalf), qy(t2, sY - 1.3, sY + 2.3, sY - 1.3));
      ctx.lineTo(qx(t2, -xHalf * 0.96, shift, xHalf * 0.96), qy(t2, sY + 2.2, sY + 5.4, sY + 2.2));
      ctx.lineTo(qx(t1, -xHalf * 0.96, shift, xHalf * 0.96), qy(t1, sY + 2.2, sY + 5.4, sY + 2.2));
      ctx.closePath();
      ctx.fill();
    }

    // Bóng khối 3D mềm 2 mép khăn
    const shG = ctx.createLinearGradient(-xHalf, sY, xHalf, sY);
    shG.addColorStop(0, "rgba(0,0,0,0.28)");
    shG.addColorStop(0.26, "rgba(255,255,255,0.08)");
    shG.addColorStop(0.74, "rgba(255,255,255,0.08)");
    shG.addColorStop(1, "rgba(0,0,0,0.28)");
    ctx.fillStyle = shG;
    ctx.beginPath();
    ctx.moveTo(-xHalf, sY - 1.3);
    ctx.quadraticCurveTo(shift, sY + 2.3, xHalf, sY - 1.3);
    ctx.lineTo(xHalf * 0.96, sY + 2.2);
    ctx.quadraticCurveTo(shift, sY + 5.4, -xHalf * 0.96, sY + 2.2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.18;
    ctx.stroke();
    ctx.restore();

    // Đuôi khăn bay quán tính theo vx + tua rua
    ctx.save();
    ctx.translate(shift + 5.4, sY + 2.6);
    ctx.rotate(0.14 + sway * 0.08 + inertia);
    ctx.fillStyle = wp.scarfA;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-2.0, -0.4); ctx.lineTo(2.2, -0.4); ctx.lineTo(2.8, 5.0); ctx.lineTo(-1.4, 5.2); ctx.closePath();
    ctx.fill();
    ctx.fillStyle = wp.scarfB;
    ctx.fillRect(-1.3, 1.5, 3.8, 1.45);
    ctx.stroke();
    ctx.strokeStyle = wp.scarfB;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-0.6, 5.2); ctx.lineTo(-0.8, 6.6);
    ctx.moveTo(0.8, 5.2); ctx.lineTo(0.8, 6.7);
    ctx.moveTo(2.1, 5.1); ctx.lineTo(2.3, 6.5);
    ctx.stroke();
    ctx.restore();
  } else if (role === "newt") {
    // Đuôi khăn vàng-đen Hufflepuff thò ra từ cổ áo xanh mòng két Newt
    ctx.save();
    ctx.translate(shift + 5.4, yNeck + 2.4);
    ctx.rotate(0.16 + sway * 0.08 + inertia);
    ctx.fillStyle = "#EAB422";
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(-1.9, -0.4); ctx.lineTo(2.1, -0.4); ctx.lineTo(2.6, 5.0); ctx.lineTo(-1.4, 5.2); ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#231D16";
    ctx.fillRect(-1.3, 1.5, 3.6, 1.45);
    ctx.stroke();
    ctx.restore();
  }

  // --- TRÂM CÀI / DÂY CHUYỀN / NƠ CỔ ĐẶC TRƯNG NGAY CHÍNH GIỮA CỔ ÁO ---
  const bx = shift;
  const by = st.scarf ? yNeck + 4.4 : yNeck + 2.4;
  ctx.save();
  ctx.translate(bx, by);
  if (role === "snape") {
    ctx.fillStyle = "#E6F6FA";
    ctx.strokeStyle = "#0A2418";
    ctx.lineWidth = 0.85;
    ctx.beginPath(); ctx.arc(0, 0, 2.25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#2AE888";
    ctx.beginPath(); ctx.arc(0, 0, 1.25, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath(); ctx.arc(-0.4, -0.4, 0.42, 0, Math.PI * 2); ctx.fill();
  } else if (role === "lucius") {
    // Khóa cặp rắn bạc khảm ngọc xanh lục
    ctx.strokeStyle = "#E6F6FA";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-3.6, -0.3); ctx.quadraticCurveTo(0, 1.2, 3.6, -0.3);
    ctx.stroke();
    ctx.fillStyle = "#E6F4F8";
    ctx.strokeStyle = "#0A2618";
    ctx.lineWidth = 0.85;
    ctx.beginPath(); ctx.ellipse(0, 0.2, 2.0, 2.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#1AC46E";
    ctx.beginPath(); ctx.arc(0, 0.2, 1.05, 0, Math.PI * 2); ctx.fill();
  } else if (role === "draco") {
    // Huy hiệu khiên bạc Huynh trưởng Slytherin
    ctx.fillStyle = "#E4F4F8";
    ctx.strokeStyle = "#0F3A24";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(-1.8, -1.4); ctx.lineTo(1.8, -1.4); ctx.lineTo(1.5, 0.8); ctx.lineTo(0, 1.9); ctx.lineTo(-1.5, 0.8);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#1AC46E";
    ctx.beginPath(); ctx.arc(0, 0.1, 0.82, 0, Math.PI * 2); ctx.fill();
  } else if (role === "hermione" || role === "ravenclawScholar") {
    // Dây chuyền Time-Turner đồng hồ cát 2 vòng vàng xoay ngược nhau theo clock!
    const spin = clock * 2.2;
    ctx.strokeStyle = "#F4CA56";
    ctx.lineWidth = 0.95;
    ctx.beginPath(); ctx.arc(0, 0.2, 2.35, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = "#FFE896";
    ctx.lineWidth = 0.72;
    ctx.beginPath(); ctx.ellipse(0, 0.2, 2.1, Math.max(0.5, Math.abs(Math.cos(spin)) * 2.1), spin * 0.4, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#FFF8CC";
    ctx.beginPath(); ctx.arc(0, 0.2, 0.85, 0, Math.PI * 2); ctx.fill();
  } else if (role === "luna") {
    // Vòng cổ nút chai bia bơ
    ctx.fillStyle = "#D49B5C";
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 0.78;
    ctx.beginPath(); ctx.roundRect(-1.4, -1.2, 2.8, 2.5, 0.75); ctx.fill(); ctx.stroke();
  } else if (role === "newt" || role === "flitwick" || role === "lockhart") {
    // Nơ cổ bướm (nâu cho Newt, đồng cổ cho Flitwick, vàng kem lụa cho Lockhart)
    ctx.fillStyle = role === "newt" ? "#784424" : role === "flitwick" ? "#D8A458" : "#FFF2C2";
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 0.88;
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(-3.2, -1.5); ctx.lineTo(-3.2, 1.4); ctx.closePath();
    ctx.moveTo(0, 0); ctx.lineTo(3.2, -1.5); ctx.lineTo(3.2, 1.4); ctx.closePath();
    ctx.fill(); ctx.stroke();
  } else if (role === "dobby") {
    // Kim băng bạc cài cổ áo vỏ gối
    ctx.strokeStyle = "#B8CAD6";
    ctx.lineWidth = 1.05;
    ctx.beginPath(); ctx.ellipse(1.2, 0, 2.1, 0.82, 0.32, 0, Math.PI * 2); ctx.stroke();
  } else if (role === "bellatrix") {
    // Mặt dây chuyền đầu lâu bạc nhỏ
    ctx.fillStyle = "#D8E0EA";
    ctx.strokeStyle = "#18141E";
    ctx.lineWidth = 0.75;
    ctx.beginPath(); ctx.arc(0, -0.2, 1.65, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#18141E";
    ctx.beginPath();
    ctx.arc(-0.55, -0.3, 0.36, 0, Math.PI * 2);
    ctx.arc(0.55, -0.3, 0.36, 0, Math.PI * 2);
    ctx.fill();
  } else if (role === "tonks") {
    // Vòng cổ da gắn 3 đinh tán bạc
    ctx.strokeStyle = "#121116";
    ctx.lineWidth = 1.7;
    ctx.beginPath(); ctx.moveTo(-4.8, -0.8); ctx.quadraticCurveTo(0, 0.8, 4.8, -0.8); ctx.stroke();
    ctx.fillStyle = "#E8F0F8";
    [-2.8, 0, 2.8].forEach((dx) => {
      ctx.beginPath(); ctx.arc(dx, dx === 0 ? 0.1 : -0.3, 0.75, 0, Math.PI * 2); ctx.fill();
    });
  } else if (role === "slughorn") {
    // Khăn lụa cổ vàng-xanh quý tộc
    ctx.fillStyle = "#F0CA64";
    ctx.strokeStyle = "#143826";
    ctx.lineWidth = 0.78;
    ctx.beginPath(); ctx.moveTo(-2.2, -1.0); ctx.lineTo(2.2, -1.0); ctx.lineTo(1.2, 2.2); ctx.lineTo(-1.2, 2.2); ctx.closePath();
    ctx.fill(); ctx.stroke();
  }
  ctx.restore();

  ctx.restore();
}
// Alias chuẩn tên mới cho đồng bộ với pipeline Trung Địa
const drawNoriWizardCloak = drawNoriWizardScarf;

// LỚP 3: TAY ÁO LIỀN VAI BẰNG CLIP TRỰC TIẾP LÊN PATH CÁNH TAY MÈO
function fillNoriWizardClippedSleeve(ctx, wzChar, halfW, halfH, axis = "y") {
  if (!isWizardSurface()) return;
  const role = resolveWizardOutfitRole(wzChar);
  const st = getWizardRoleStyle(role);
  if (!st.cuff) return;

  ctx.save();
  ctx.clip();
  ctx.lineCap = "round";

  if (axis === "x") {
    const cutX = halfW * 0.24;
    const g = ctx.createLinearGradient(-halfW, 0, cutX, 0);
    g.addColorStop(0, st.main);
    g.addColorStop(1, st.cuff);
    ctx.fillStyle = g;
    ctx.fillRect(-halfW - 2, -halfH - 2, (cutX + halfW) + 2, halfH * 2 + 4);
    if (st.trim) {
      ctx.strokeStyle = st.trim;
      ctx.lineWidth = 0.88;
      ctx.beginPath(); ctx.moveTo(cutX, -halfH - 1); ctx.lineTo(cutX, halfH + 1); ctx.stroke();
    }
  } else {
    const cutY = -halfH * 0.16;
    const g = ctx.createLinearGradient(0, halfH, 0, cutY);
    g.addColorStop(0, st.main);
    g.addColorStop(1, st.cuff);
    ctx.fillStyle = g;
    ctx.fillRect(-halfW - 2, cutY, halfW * 2 + 4, (halfH - cutY) + 2);
    if (st.trim) {
      ctx.strokeStyle = st.trim;
      ctx.lineWidth = 0.88;
      ctx.beginPath(); ctx.moveTo(-halfW - 1, cutY); ctx.lineTo(halfW + 1, cutY); ctx.stroke();
    }
  }
  ctx.restore();
}

function fillNoriWizardWaveArmSleeve(ctx, wzChar, rx, ry, armWave, side) {
  if (!isWizardSurface()) return;
  const role = resolveWizardOutfitRole(wzChar);
  const st = getWizardRoleStyle(role);
  if (!st.cuff) return;

  const wy = side < 0 ? armWave : -armWave;
  const cutY = -ry * 0.86 + wy * 0.72;
  ctx.save();
  ctx.clip();
  const g = ctx.createLinearGradient(0, -ry * 0.40, 0, cutY);
  g.addColorStop(0, st.main);
  g.addColorStop(1, st.cuff);
  ctx.fillStyle = g;
  ctx.fillRect(side < 0 ? -rx * 1.4 : 0, cutY, rx * 1.4, ry * 0.9);
  if (st.trim) {
    ctx.strokeStyle = st.trim;
    ctx.lineWidth = 0.88;
    ctx.beginPath(); ctx.moveTo(side * rx * 0.62, cutY); ctx.lineTo(side * rx * 1.32, cutY); ctx.stroke();
  }
  ctx.restore();
}

// =========================================================================
// 3. RÂU (DUMBLEDORE · HAGRID) DÍNH KHÍT ĐƯỜNG CONG ω TRONG HỆ TỌA ĐỘ MẶT
//    + KHUNG TÓC/MŨ TRÙM ÔM MÁ 3/4 VIEW (drawNoriWizardFaceFraming)
// =========================================================================
function drawNoriWizardFaceBeard(ctx, wzChar, pal, outlineCol, opts = null) {
  if (!hasWizardBeard(wzChar)) return;
  const role = resolveWizardOutfitRole(wzChar);
  const isDumbledore = role === "dumbledore";
  const clock = (opts && opts.clock) || 0;
  const vx = (opts && opts.vx) || 0;
  const isBellyUp = Boolean(opts && opts.isBellyUp);
  const my = typeof (opts && opts.mouthY) === "number" ? opts.mouthY : (isBellyUp ? 0.6 : 0.8);
  const wTop = typeof (opts && opts.spread) === "number" ? opts.spread : (isDumbledore ? 3.05 : 3.55);
  const baseLen = isDumbledore ? 7.4 : 5.8;
  const len = my > 1.3 ? baseLen - 0.7 : baseLen;
  const sway = Math.sin(clock * 4.0) * 0.38 + Math.max(-1.4, Math.min(1.4, -vx * 0.005));
  const tipX = sway * (isBellyUp ? 0.45 : 0.82);
  const tipY = my + len;

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  const bG = ctx.createLinearGradient(0, my, 0, tipY);
  if (isDumbledore) {
    bG.addColorStop(0, "#FFFFFF");
    bG.addColorStop(0.56, "#E6EFFA");
    bG.addColorStop(1, "#C0D2E6");
  } else {
    // Hagrid: râu nâu rậm xù
    bG.addColorStop(0, "#5B3B24");
    bG.addColorStop(0.55, "#3E2616");
    bG.addColorStop(1, "#26160C");
  }

  ctx.fillStyle = bG;
  ctx.beginPath();
  ctx.moveTo(-wTop, my);
  ctx.quadraticCurveTo(-wTop * 0.5, my + 2.0, 0, my + 0.3);
  ctx.quadraticCurveTo(wTop * 0.5, my + 2.0, wTop, my);
  if (isDumbledore) {
    ctx.bezierCurveTo(wTop + 0.85, my + 2.0, wTop * 0.88 + sway * 0.35, my + len * 0.66, tipX, tipY);
    ctx.bezierCurveTo(-wTop * 0.88 + sway * 0.35, my + len * 0.66, -wTop - 0.85, my + 2.0, -wTop, my);
  } else {
    // Dáng râu xù 3 múi đầy đặn cho Hagrid
    ctx.bezierCurveTo(wTop + 1.5, my + 1.8, wTop + 0.9, my + len * 0.78, 2.0 + tipX * 0.5, tipY - 0.5);
    ctx.quadraticCurveTo(tipX, tipY + 0.9, -2.0 + tipX * 0.5, tipY - 0.5);
    ctx.bezierCurveTo(-wTop - 0.9, my + len * 0.78, -wTop - 1.5, my + 1.8, -wTop, my);
  }
  ctx.closePath();
  ctx.fill();

  // Viền đen CHỈ chạy 2 cạnh dưới & chóp râu (KHÔNG vẽ viền đen cắt ngang mặt trên mép ω!)
  ctx.strokeStyle = outlineCol;
  ctx.lineWidth = 0.95;
  ctx.beginPath();
  ctx.moveTo(wTop, my);
  if (isDumbledore) {
    ctx.bezierCurveTo(wTop + 0.85, my + 2.0, wTop * 0.88 + sway * 0.35, my + len * 0.66, tipX, tipY);
    ctx.bezierCurveTo(-wTop * 0.88 + sway * 0.35, my + len * 0.66, -wTop - 0.85, my + 2.0, -wTop, my);
  } else {
    ctx.bezierCurveTo(wTop + 1.5, my + 1.8, wTop + 0.9, my + len * 0.78, 2.0 + tipX * 0.5, tipY - 0.5);
    ctx.quadraticCurveTo(tipX, tipY + 0.9, -2.0 + tipX * 0.5, tipY - 0.5);
    ctx.bezierCurveTo(-wTop - 0.9, my + len * 0.78, -wTop - 1.5, my + 1.8, -wTop, my);
  }
  ctx.stroke();

  // Mép trên cong ω tô nét mảnh dịu theo màu lông râu
  ctx.strokeStyle = isDumbledore ? "#9DB4CE" : "#6E4A2E";
  ctx.lineWidth = 0.78;
  ctx.beginPath();
  ctx.moveTo(-wTop, my);
  ctx.quadraticCurveTo(-wTop * 0.5, my + 2.0, 0, my + 0.3);
  ctx.quadraticCurveTo(wTop * 0.5, my + 2.0, wTop, my);
  ctx.stroke();

  if (isDumbledore) {
    // Sợi râu bạc & dây nơ vàng buộc ngang đuôi râu
    ctx.strokeStyle = "rgba(136, 162, 194, 0.50)";
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.moveTo(-1.3, my + 2.3); ctx.quadraticCurveTo(-1.0 + sway * 0.2, my + len * 0.62, -0.35 + sway * 0.5, tipY - 1.1);
    ctx.moveTo(1.3, my + 2.3); ctx.quadraticCurveTo(1.0 + sway * 0.2, my + len * 0.62, 0.35 + sway * 0.5, tipY - 1.1);
    ctx.stroke();
    ctx.fillStyle = "#F0C44C";
    ctx.strokeStyle = "#8C6214";
    ctx.lineWidth = 0.55;
    ctx.beginPath();
    ctx.roundRect(-1.55 + sway * 0.45, my + len * 0.64, 3.1, 1.35, 0.5);
    ctx.fill(); ctx.stroke();
  } else {
    // Sợi xoăn xù màu nâu sáng nhẹ trong râu Hagrid
    ctx.strokeStyle = "rgba(138, 96, 62, 0.48)";
    ctx.lineWidth = 0.65;
    ctx.beginPath();
    ctx.moveTo(-2.0, my + 2.2); ctx.quadraticCurveTo(-1.4, my + 3.8, -2.2, my + 4.4);
    ctx.moveTo(2.0, my + 2.2); ctx.quadraticCurveTo(1.4, my + 3.8, 2.2, my + 4.4);
    ctx.stroke();
  }
  ctx.restore();
}

function drawNoriWizardFaceFraming(ctx, wzChar, rx, ry, outlineCol, clock = 0, rig = null) {
  if (!isWizardSurface()) return;
  const role = resolveWizardOutfitRole(wzChar);
  const faceDir = rig && typeof rig.faceDir === "number" ? rig.faceDir : 0;
  const faceShift = rig && typeof rig.faceShift === "number" ? rig.faceShift : faceDir * 3.4;
  const vx = rig && typeof rig.vx === "number" ? rig.vx : 0;
  const inertia = Math.max(-1.6, Math.min(1.6, -vx * 0.005));

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (role === "snape" || role === "lucius" || role === "dumbledore" || role === "hermione" || role === "helena") {
    // 2 lọn tóc mảnh ôm sát rìa má 3/4 view (tuyệt đối không che mắt/tai mèo!)
    const hairSw = Math.sin(clock * 3.5) * 0.38 + inertia * 0.65;
    const isWavy = role === "hermione" || role === "helena";
    const fillCol =
      role === "snape" ? "#16181D" :
      role === "lucius" ? "#F4F6FA" :
      role === "dumbledore" ? "#E8EFF8" :
      role === "helena" ? "rgba(216, 240, 255, 0.72)" :
      "#78482A";
    const hiCol =
      role === "snape" ? "#454D5C" :
      role === "lucius" ? "#FFFFFF" :
      role === "dumbledore" ? "#FFFFFF" :
      role === "helena" ? "#FFFFFF" :
      "#B2784E";
    const strokeC = role === "helena" ? "#7CB6E6" : outlineCol;

    [-1, 1].forEach((side) => {
      const sSc = Math.max(0.55, Math.min(1.25, 1 - side * faceDir * 0.34));
      const bx = side * (rx * 0.89) + faceShift * 0.34;
      const outX = bx + side * ((isWavy ? 3.1 : 2.5) * sSc);
      ctx.fillStyle = fillCol;
      ctx.strokeStyle = strokeC;
      ctx.lineWidth = 0.78;
      ctx.beginPath();
      ctx.moveTo(bx, -ry * 1.24);
      if (isWavy) {
        ctx.bezierCurveTo(outX + side * 0.6, -ry * 1.0, bx + side * 0.6, -ry * 0.76, outX + hairSw, -ry * 0.48);
        ctx.quadraticCurveTo(bx - side * 0.4, -ry * 0.72, bx - side * (0.9 * sSc), -ry * 1.12);
      } else {
        ctx.quadraticCurveTo(outX, -ry * 0.84, bx + side * (1.2 * sSc) + hairSw, -ry * 0.44);
        ctx.quadraticCurveTo(bx - side * 0.4, -ry * 0.74, bx - side * (0.8 * sSc), -ry * 1.12);
      }
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      ctx.strokeStyle = hiCol;
      ctx.lineWidth = 0.52;
      ctx.beginPath();
      ctx.moveTo(bx + side * 0.4, -ry * 1.12);
      ctx.quadraticCurveTo(outX - side * 0.7, -ry * 0.84, bx + side * 0.7 + hairSw * 0.7, -ry * 0.56);
      ctx.stroke();
    });
  } else if (role === "bellatrix") {
    // Khung tóc xoăn đen xù ôm gọn 2 bên má (không đè tai mèo!)
    const sw = Math.sin(clock * 4.2) * 0.4 + inertia * 0.6;
    [-1, 1].forEach((side) => {
      const sSc = Math.max(0.58, Math.min(1.22, 1 - side * faceDir * 0.30));
      const bx = side * (rx * 0.90) + faceShift * 0.32;
      ctx.fillStyle = "#17131B";
      ctx.strokeStyle = "#08060A";
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.arc(bx + side * (1.2 * sSc), -ry * 1.04, 2.0 * sSc, 0, Math.PI * 2);
      ctx.arc(bx + side * (1.8 * sSc) + sw * 0.5, -ry * 0.78, 2.15 * sSc, 0, Math.PI * 2);
      ctx.arc(bx + side * (1.2 * sSc) + sw, -ry * 0.52, 1.85 * sSc, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "rgba(182, 168, 206, 0.45)";
      ctx.lineWidth = 0.55;
      ctx.beginPath();
      ctx.arc(bx + side * (1.5 * sSc), -ry * 0.80, 1.1 * sSc, 0.2, Math.PI * 1.1);
      ctx.stroke();
    });
  } else if (role === "voldemort") {
    // Viền mũ trùm tối 2 bên rìa mặt (chừa trọn mặt, mắt & tai mèo)
    [-1, 1].forEach((side) => {
      const sSc = Math.max(0.55, Math.min(1.25, 1 - side * faceDir * 0.32));
      const bx = side * (rx * 0.90) + faceShift * 0.25;
      const outX = bx + side * (2.5 * sSc);
      ctx.fillStyle = "rgba(14, 18, 16, 0.92)";
      ctx.strokeStyle = "#20342A";
      ctx.lineWidth = 0.88;
      ctx.beginPath();
      ctx.moveTo(bx, -ry * 1.14);
      ctx.quadraticCurveTo(outX, -ry * 0.78, bx + side * (0.9 * sSc), -ry * 0.38);
      ctx.lineTo(bx - side * (1.3 * sSc), -ry * 0.46);
      ctx.quadraticCurveTo(bx + side * (0.4 * sSc), -ry * 0.75, bx - side * (1.0 * sSc), -ry * 1.06);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    });
  } else if (role === "trelawney") {
    // Khăn choàng ren tím-vàng ôm rìa 2 bên má
    [-1, 1].forEach((side) => {
      const sSc = Math.max(0.58, Math.min(1.22, 1 - side * faceDir * 0.30));
      const bx = side * (rx * 0.88) + faceShift * 0.30;
      ctx.fillStyle = "#563D6B";
      ctx.strokeStyle = "#DFB468";
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      ctx.moveTo(bx, -ry * 1.18);
      ctx.quadraticCurveTo(bx + side * (2.8 * sSc), -ry * 0.82, bx + side * (1.4 * sSc), -ry * 0.44);
      ctx.lineTo(bx - side * (0.9 * sSc), -ry * 0.56);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    });
  } else if (role === "weasleyTwins" || role === "lockhart" || role === "tonks" || role === "draco") {
    // Chỏm tóc mái gọn trên trán (không đè tai mèo!) — Riêng Tonks tự chuyển sắc Tím hồng <-> Đỏ rực theo clock!
    const cx0 = faceShift * 0.74;
    const topY = -ry * 1.84;
    const sw = Math.sin(clock * 3.8) * 0.35 + inertia * 0.55;
    let tCol = "#E86A28";
    let tHi = "#FFB06A";
    if (role === "lockhart") { tCol = "#F0C458"; tHi = "#FFF4B2"; }
    else if (role === "draco") { tCol = "#EEF2F6"; tHi = "#FFFFFF"; }
    else if (role === "tonks") {
      // Morph mượt màu tóc Biến hình sư Tonks giữa Tím (#C852D8) và Đỏ rực (#F03852)
      const m = 0.5 + 0.5 * Math.sin(clock * 1.35);
      const rC = Math.round(200 + (242 - 200) * m);
      const gC = Math.round(78 + (52 - 78) * m);
      const bC = Math.round(218 + (84 - 218) * m);
      tCol = `rgb(${rC}, ${gC}, ${bC})`;
      tHi = `rgb(${Math.min(255, rC + 45)}, ${Math.min(255, gC + 68)}, ${Math.min(255, bC + 45)})`;
    }
    ctx.fillStyle = tCol;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 0.88;
    ctx.beginPath();
    if (role === "tonks") {
      // Chỏm tóc gai cá tính
      ctx.moveTo(cx0 - 3.6, topY + 0.6);
      ctx.lineTo(cx0 - 2.6 + sw * 0.5, topY - 3.4);
      ctx.lineTo(cx0 - 0.5, topY - 0.9);
      ctx.lineTo(cx0 + 0.8 + sw * 0.7, topY - 4.0);
      ctx.lineTo(cx0 + 2.2, topY - 0.8);
      ctx.lineTo(cx0 + 4.0 + sw * 0.5, topY - 2.6);
      ctx.lineTo(cx0 + 3.4, topY + 0.8);
      ctx.quadraticCurveTo(cx0, topY + 1.4, cx0 - 3.6, topY + 0.6);
    } else if (role === "draco") {
      // Lọn tóc bạch kim vuốt ngược gọn ngay mép dưới vành mũ
      ctx.moveTo(cx0 - 3.8, topY + 1.4);
      ctx.quadraticCurveTo(cx0 - 0.5, topY - 0.2, cx0 + 4.2, topY + 1.8);
      ctx.quadraticCurveTo(cx0 + 0.6, topY + 2.5, cx0 - 3.8, topY + 1.4);
    } else {
      // Chỏm tóc bồng gọn cho Fred & George / Lockhart
      ctx.moveTo(cx0 - 4.0, topY + 0.8);
      ctx.quadraticCurveTo(cx0 - 2.2 + sw * 0.5, topY - 3.6, cx0 + 0.6 + sw * 0.6, topY - 2.4);
      ctx.quadraticCurveTo(cx0 + 3.2 + sw * 0.5, topY - 3.4, cx0 + 4.2, topY + 0.7);
      ctx.quadraticCurveTo(cx0, topY + 1.6, cx0 - 4.0, topY + 0.8);
    }
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = tHi;
    ctx.lineWidth = 0.62;
    ctx.beginPath();
    ctx.moveTo(cx0 - 1.8, topY - 0.4); ctx.quadraticCurveTo(cx0 + 0.4, topY - 1.6, cx0 + 2.2, topY - 0.3);
    ctx.stroke();
  }

  ctx.restore();
}

// =========================================================================
// 4. BOUNCE LIGHT (ÁNH HẮT PHÉP THUẬT LÊN LÔNG MÈO BẰNG CLIP)
// =========================================================================
function drawNoriWizardBounceLight(ctx, wzChar, rx, ry, side = 1, clock = 0, rig = null) {
  if (!isWizardSurface()) return;
  const role = resolveWizardOutfitRole(wzChar);
  const st = getWizardRoleStyle(role);
  if (rig && rig.isSleeping) return;
  if (!st.glowRgb) return;

  const isPetting = Boolean(rig && rig.isPetting);
  const isAlert = Boolean(rig && rig.isAlert);
  const pulse = 0.76 + 0.24 * Math.sin(clock * 6.2);
  const baseA = st.ghost ? 0.22 : (role === "voldemort" || role === "dumbledore" ? 0.22 : 0.16);
  const alpha = (isPetting ? baseA * 0.45 : isAlert ? baseA * 1.25 : baseA) * pulse;
  const lx = st.ghost ? 0 : side * rx * 0.86;
  const ly = st.ghost ? -ry * 1.05 : -ry * 0.92;
  const rad = st.ghost ? rx * 1.18 : rx * 0.96;

  ctx.save();
  _wizardTraceBodyPath(ctx, rx, ry);
  ctx.clip();
  const g = ctx.createRadialGradient(lx, ly, 1.0, lx, ly, rad);
  g.addColorStop(0, `rgba(${st.glowRgb}, ${alpha.toFixed(3)})`);
  g.addColorStop(1, `rgba(${st.glowRgb}, 0)`);
  ctx.fillStyle = g;
  ctx.fillRect(-rx * 1.2, -ry * 2.0, rx * 2.4, ry * 2.1);
  ctx.restore();
}

// =========================================================================
// 5. TƯ THẾ NẰM NGỬA (BELLY-UP): GIỮ ÁO/KHĂN ÔM CỔ & LƯNG, KHÔNG GẮN TAY ÁO LÊN 4 CHÂN NGẮN!
// =========================================================================
function drawNoriWizardBellyUpBack(ctx, wzChar, brx, bry, outlineCol, clock = 0) {
  if (!isWizardSurface()) return;
  const role = resolveWizardOutfitRole(wzChar);
  const st = getWizardRoleStyle(role);

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (role === "dobby") {
    [-1, 1].forEach((side) => {
      ctx.save();
      ctx.translate(side * brx * 0.82, -bry * 0.35);
      ctx.rotate(side * (0.28 + Math.sin(clock * 4.5 + side) * 0.05));
      ctx.fillStyle = "#EAD4BC";
      ctx.strokeStyle = outlineCol;
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.moveTo(0, -1.6);
      ctx.quadraticCurveTo(side * 6.0, -2.0, side * 9.0, 1.0);
      ctx.quadraticCurveTo(side * 4.5, 2.2, 0, 1.5);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.restore();
    });
    ctx.restore();
    return;
  }

  if (st.noCape) {
    ctx.restore();
    return;
  }

  // Tà áo choàng lót gọn bo tròn mềm ngay dưới lưng mèo
  const cg = ctx.createLinearGradient(-brx, -bry, brx, 2);
  cg.addColorStop(0, st.shade);
  cg.addColorStop(0.5, st.main);
  cg.addColorStop(1, st.shade);
  ctx.fillStyle = cg;
  ctx.strokeStyle = st.ghost ? st.trim : (role === "voldemort" || role === "bellatrix" ? "#26322D" : outlineCol);
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.ellipse(0, -bry * 0.45, brx * 1.05, bry * 0.60, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawNoriWizardBellyUpFront(ctx, wzChar, brx, bry, outlineCol, clock, traceBellyBody, pawDefs) {
  if (!isWizardSurface()) return;
  const role = resolveWizardOutfitRole(wzChar);
  const st = getWizardRoleStyle(role);
  const wp = getWizardPropPalette();

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  ctx.save();
  traceBellyBody();
  ctx.clip();

  if (role === "niffler") {
    // Túi vàng lấp ló trên bụng ngửa Niffler
    ctx.fillStyle = "#1E1B22";
    ctx.strokeStyle = "#EAB626";
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.ellipse(0, -bry * 1.22, brx * 0.44, bry * 0.24, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    [-2.4, 0, 2.4].forEach((gx) => {
      ctx.fillStyle = "#FFD658";
      ctx.beginPath(); ctx.arc(gx, -bry * 1.24, 1.3, 0, Math.PI * 2); ctx.fill();
    });
  } else {
    // Dải cổ áo/khăn ôm gọn ngang ranh cổ–bụng (KHÔNG gắn tay áo lên 4 chân ngắn đang giơ trời!)
    const cg = ctx.createLinearGradient(-brx, -bry * 1.4, brx, -bry * 0.8);
    cg.addColorStop(0, st.shade);
    cg.addColorStop(0.5, st.main);
    cg.addColorStop(1, st.shade);
    ctx.fillStyle = cg;
    ctx.strokeStyle = st.ghost ? st.trim : outlineCol;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(-brx * 1.08, -bry * 1.02);
    ctx.quadraticCurveTo(0, -bry * 1.24, brx * 1.08, -bry * 1.02);
    ctx.lineTo(brx * 1.08, -bry * 1.44);
    ctx.quadraticCurveTo(brx * 0.62, -bry * 1.28, 0, -bry * 1.06);
    ctx.quadraticCurveTo(-brx * 0.62, -bry * 1.28, -brx * 1.08, -bry * 1.44);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (st.scarf) {
      ctx.strokeStyle = wp.scarfA;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-brx * 0.96, -bry * 1.06);
      ctx.quadraticCurveTo(0, -bry * 1.22, brx * 0.96, -bry * 1.06);
      ctx.stroke();
      ctx.strokeStyle = wp.scarfB;
      ctx.lineWidth = 1.1;
      ctx.setLineDash([2.8, 3.2]);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (st.trim) {
      ctx.strokeStyle = st.trim;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(-brx * 0.96, -bry * 1.06);
      ctx.quadraticCurveTo(0, -bry * 1.22, brx * 0.96, -bry * 1.06);
      ctx.stroke();
    }
  }
  ctx.restore();

  // Trâm cài gọn ngay cổ khi nằm ngửa
  if (role !== "niffler") {
    ctx.fillStyle = role === "snape" || role === "lucius" ? "#2AE888" : role === "umbridge" ? "#FFF2F6" : wp.gold;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 0.78;
    ctx.beginPath();
    ctx.arc(0, -bry * 1.14, 1.55, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  }

  ctx.restore();
}

// =========================================================================
// 6. MŨ / VƯƠNG MIỆN / PHỤ KIỆN ĐỈNH ĐẦU (TỰ ĐẢO CHIỀU THEO faceDir + PARALLAX + AO)
// =========================================================================
function drawNoriWizardHatShape(ctx, outlineCol, wzChar = null, clock = 0, isDropped = false, rig = null) {
  const role = resolveWizardOutfitRole(wzChar);
  const st = getWizardRoleStyle(role);
  if (st.noCap) return;
  const wp = getWizardPropPalette();
  const faceDir = isDropped ? 0 : ((rig && typeof rig.faceDir === "number") ? rig.faceDir : 0);
  const skew = faceDir * 1.3;
  // Mũ chóp tự đảo chiều gập mượt ngược chiều chạy/nhìn!
  const bend = isDropped ? 1 : (Math.abs(faceDir) > 0.08 ? -Math.sign(faceDir) * Math.min(1, 0.48 + Math.abs(faceDir) * 0.72) : 1);

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Bóng đổ tiếp xúc (AO) dưới vành mũ khi đang đội trên đầu
  if (!isDropped) {
    ctx.fillStyle = "rgba(14, 10, 14, 0.24)";
    ctx.beginPath(); ctx.ellipse(0, 1.4, 8.2, 1.75, 0, 0, Math.PI * 2); ctx.fill();
  }

  // 1. DUMBLEDORE: Mũ nhung đỏ mận thêu trăng sao + tua rua vàng lắc nhẹ
  if (role === "dumbledore") {
    const hatG = ctx.createLinearGradient(-6, -7, 6, 2);
    hatG.addColorStop(0, "#74264A"); hatG.addColorStop(0.55, "#4E1932"); hatG.addColorStop(1, "#2A0B1A");
    ctx.fillStyle = hatG;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.moveTo(-6.3, 1.0);
    ctx.quadraticCurveTo(-6.0, -5.6, skew * 0.4, -7.4);
    ctx.quadraticCurveTo(6.0, -5.6, 6.3, 1.0);
    ctx.quadraticCurveTo(0, 2.4, -6.3, 1.0);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    ctx.strokeStyle = "#F4CA56";
    ctx.lineWidth = 1.45;
    ctx.beginPath(); ctx.moveTo(-5.9, -0.2); ctx.quadraticCurveTo(0, 1.2, 5.9, -0.2); ctx.stroke();

    const tasSide = bend >= 0 ? 1 : -1;
    const tasSw = Math.sin(clock * 4.4) * 0.65;
    ctx.strokeStyle = "#F4CA56";
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(tasSide * 1.1, -7.1);
    ctx.quadraticCurveTo(tasSide * 5.8, -5.4, tasSide * 7.6 + tasSw, -0.8);
    ctx.stroke();
    ctx.fillStyle = "#FFE896";
    ctx.beginPath();
    ctx.arc(tasSide * 7.8 + tasSw, -0.2, 1.55, 0, Math.PI * 2);
    ctx.arc(-2.1, -3.5, 0.9, 0, Math.PI * 2);
    ctx.arc(2.2, -4.1, 0.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  // 2. NEVILLE: Chiếc Mũ Phân Loại (Sorting Hat) da nâu khâu vá nhăn nheo
  if (role === "neville") {
    const shG = ctx.createLinearGradient(-7, -10, 7, 2);
    shG.addColorStop(0, "#8A5E36"); shG.addColorStop(0.55, "#5B3B20"); shG.addColorStop(1, "#331F0E");
    ctx.fillStyle = shG;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.38;
    ctx.beginPath();
    ctx.ellipse(0, 0.9, 9.2, 2.35, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    const tipX = 5.6 * bend;
    ctx.beginPath();
    ctx.moveTo(-5.6, 0.4);
    ctx.quadraticCurveTo(-4.2, -5.0, 1.2 * bend, -9.8);
    ctx.quadraticCurveTo(tipX * 0.9, -10.2, tipX, -6.8);
    ctx.quadraticCurveTo(2.4 * bend, -5.2, 4.2, -2.0);
    ctx.quadraticCurveTo(5.0, -0.4, 5.6, 0.4);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    // Nếp nhăn & chỉ khâu vá đặc trưng Mũ Phân loại
    ctx.strokeStyle = "#2A180B";
    ctx.lineWidth = 0.95;
    ctx.beginPath();
    ctx.moveTo(-3.2, -2.6); ctx.quadraticCurveTo(0, -1.3, 3.2, -2.6);
    ctx.moveTo(-2.4, -4.8); ctx.quadraticCurveTo(0, -3.9, 2.0, -4.9);
    ctx.stroke();
    ctx.strokeStyle = "#C8A678";
    ctx.lineWidth = 0.65;
    ctx.beginPath();
    ctx.moveTo(-2.6, -1.1); ctx.lineTo(-1.4, -2.0);
    ctx.moveTo(1.8, -3.2); ctx.lineTo(2.8, -4.0);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // 3. LUCIUS MALFOY: Vương miện rắn bạc 3 sắc độ khảm Ngọc Lục Bảo
  if (role === "lucius") {
    const pulse = 0.72 + 0.28 * Math.sin(clock * 4.2);
    const eg = ctx.createRadialGradient(skew * 0.4, -3.0, 0.5, skew * 0.4, -3.0, 7.6);
    eg.addColorStop(0, `rgba(116,246,184,${(0.72 * pulse).toFixed(2)})`);
    eg.addColorStop(1, "rgba(24,158,92,0)");
    ctx.fillStyle = eg;
    ctx.beginPath(); ctx.arc(skew * 0.4, -3.0, 7.6, 0, Math.PI * 2); ctx.fill();

    const cG = ctx.createLinearGradient(-8.5, -7, 8.5, 1.5);
    cG.addColorStop(0, "#A4BFC9"); cG.addColorStop(0.45, "#F4FCFF"); cG.addColorStop(1, "#8CAAB6");
    ctx.fillStyle = cG;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.22;
    ctx.beginPath();
    ctx.moveTo(-7.0, 0.8);
    ctx.lineTo(-8.8 + skew * 0.3, -5.4);
    ctx.lineTo(-3.8 + skew * 0.4, -2.0);
    ctx.lineTo(skew * 0.6, -7.4);
    ctx.lineTo(3.8 + skew * 0.4, -2.0);
    ctx.lineTo(8.8 + skew * 0.3, -5.4);
    ctx.lineTo(7.0, 0.8);
    ctx.quadraticCurveTo(skew * 0.2, 2.0, -7.0, 0.8);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = "#1FD47A";
    ctx.strokeStyle = "#082416";
    ctx.lineWidth = 0.72;
    ctx.beginPath();
    ctx.moveTo(skew * 0.5, -5.2); ctx.lineTo(1.8 + skew * 0.5, -2.5); ctx.lineTo(skew * 0.5, 0.2); ctx.lineTo(-1.8 + skew * 0.5, -2.5);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#E8FFF3";
    ctx.beginPath(); ctx.arc(-0.4 + skew * 0.5, -3.1, 0.52, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    return;
  }

  // 4. SNAPE: Mũ Bậc thầy Độc dược đen ánh lục + ghim lọ độc dược phát sáng
  if (role === "snape") {
    const hatG = ctx.createLinearGradient(-6, -10, 6, 2);
    hatG.addColorStop(0, "#22342C"); hatG.addColorStop(0.55, "#101A16"); hatG.addColorStop(1, "#070C0A");
    ctx.fillStyle = hatG;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.ellipse(0, 0.9, 9.2, 2.35, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    const tipX = 5.4 * bend;
    ctx.beginPath();
    ctx.moveTo(-5.5, 0.4);
    ctx.quadraticCurveTo(-3.4 + bend * 0.5, -5.8, 1.4 * bend, -9.8);
    ctx.quadraticCurveTo(tipX * 0.85, -10.0, tipX, -7.6);
    ctx.quadraticCurveTo(2.4 * bend, -6.8, 3.6 * bend + (bend < 0 ? 1.5 : 0.2), -3.2);
    ctx.quadraticCurveTo(4.7, -1.0, 5.5, 0.4);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = "#264638";
    ctx.beginPath();
    ctx.moveTo(-5.0, -0.4); ctx.quadraticCurveTo(0, 0.7, 5.0, -0.4);
    ctx.lineTo(4.6, -2.3); ctx.quadraticCurveTo(0, -1.2, -4.6, -2.3);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#C8E0E8";
    ctx.lineWidth = 0.75;
    ctx.beginPath(); ctx.moveTo(-4.7, -2.2); ctx.quadraticCurveTo(0, -1.2, 4.7, -2.2); ctx.stroke();

    ctx.fillStyle = "#36EE92";
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 0.82;
    ctx.beginPath(); ctx.arc(skew * 0.3, -1.2, 1.65, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath(); ctx.arc(-0.45 + skew * 0.3, -1.65, 0.48, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    return;
  }

  // 5. SLUGHORN: Mũ nhung quý tộc thấp tông xanh lục-vàng đồng
  if (role === "slughorn") {
    const sg = ctx.createLinearGradient(-7, -6, 7, 2);
    sg.addColorStop(0, "#2C6B4D"); sg.addColorStop(0.55, "#1A4230"); sg.addColorStop(1, "#0E261B");
    ctx.fillStyle = sg;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.ellipse(0, 0.8, 8.2, 2.1, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-5.6, 0.4);
    ctx.quadraticCurveTo(-5.2, -4.8, skew * 0.3, -5.6);
    ctx.quadraticCurveTo(5.2, -4.8, 5.6, 0.4);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "#F0CC68";
    ctx.lineWidth = 1.35;
    ctx.beginPath(); ctx.moveTo(-5.4, -0.5); ctx.quadraticCurveTo(0, 0.7, 5.4, -0.5); ctx.stroke();
    ctx.restore();
    return;
  }

  // 6. UMBRIDGE: Nơ nhung đỏ đô bồng 2 cánh trên đỉnh đầu
  if (role === "umbridge") {
    const bg = ctx.createLinearGradient(-6, -4, 6, 2);
    bg.addColorStop(0, "#E03862"); bg.addColorStop(0.5, "#B01E44"); bg.addColorStop(1, "#78102A");
    ctx.fillStyle = bg;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.22;
    ctx.beginPath();
    ctx.moveTo(0, -0.8); ctx.quadraticCurveTo(-6.2, -5.2, -7.0, -0.2); ctx.quadraticCurveTo(-5.2, 2.8, 0, 0.3);
    ctx.moveTo(0, -0.8); ctx.quadraticCurveTo(6.2, -5.2, 7.0, -0.2); ctx.quadraticCurveTo(5.2, 2.8, 0, 0.3);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#FF86A6";
    ctx.beginPath(); ctx.arc(0, -0.2, 1.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
    return;
  }

  // 7. RAVENCLAW SCHOLAR: Vương miện Diadem cánh đại bàng nạm Sapphire phát sáng
  if (role === "ravenclawScholar") {
    const pulse = 0.72 + 0.28 * Math.sin(clock * 4.5);
    const sg = ctx.createRadialGradient(skew * 0.4, -3.2, 0.5, skew * 0.4, -3.2, 7.6);
    sg.addColorStop(0, `rgba(176,232,255,${(0.75 * pulse).toFixed(2)})`);
    sg.addColorStop(1, "rgba(84,164,255,0)");
    ctx.fillStyle = sg;
    ctx.beginPath(); ctx.arc(skew * 0.4, -3.2, 7.6, 0, Math.PI * 2); ctx.fill();

    const dg = ctx.createLinearGradient(-7, -6, 7, 1.5);
    dg.addColorStop(0, "#A4C2E2"); dg.addColorStop(0.5, "#F2F8FF"); dg.addColorStop(1, "#8AAACC");
    ctx.fillStyle = dg;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-7.2, 1.4);
    ctx.quadraticCurveTo(-4.8, -4.8, skew * 0.5, -6.6);
    ctx.quadraticCurveTo(4.8, -4.8, 7.2, 1.4);
    ctx.quadraticCurveTo(0, -0.5, -7.2, 1.4);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#36AEFF";
    ctx.strokeStyle = "#164478";
    ctx.lineWidth = 0.65;
    ctx.beginPath();
    ctx.moveTo(skew * 0.4, -5.0); ctx.lineTo(1.8 + skew * 0.4, -2.6); ctx.lineTo(skew * 0.4, -0.3); ctx.lineTo(-1.8 + skew * 0.4, -2.6);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath(); ctx.arc(-0.4 + skew * 0.4, -3.2, 0.52, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    return;
  }

  // 8. LUNA LOVEGOOD: Mũ Đầu Sư Tử mini 2 lớp bờm xù cổ vũ Quidditch
  if (role === "luna") {
    ctx.fillStyle = "#C96A18";
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let i = 0; i < 12; i++) {
      const a = (Math.PI * 2 * i) / 12;
      const r = i % 2 === 0 ? 6.6 : 4.7;
      const px = Math.cos(a) * r + skew * 0.3, py = -3.4 + Math.sin(a) * r * 0.85;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = "#F8CE6C";
    ctx.beginPath(); ctx.arc(skew * 0.3, -3.4, 3.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = outlineCol;
    ctx.beginPath();
    ctx.arc(-1.15 + skew * 0.3, -3.8, 0.62, 0, Math.PI * 2);
    ctx.arc(1.15 + skew * 0.3, -3.8, 0.62, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#B83428";
    ctx.beginPath(); ctx.arc(skew * 0.3, -2.5, 0.82, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    return;
  }

  // 9. CHO CHANG: Nơ lụa xanh Ravenclaw 2 cánh viền đồng
  if (role === "cho") {
    const cg = ctx.createLinearGradient(-6, -4, 6, 2);
    cg.addColorStop(0, "#3A78D4"); cg.addColorStop(0.5, "#1E4C96"); cg.addColorStop(1, "#122F62");
    ctx.fillStyle = cg;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, -0.6); ctx.quadraticCurveTo(-5.8, -4.6, -6.6, -0.2); ctx.quadraticCurveTo(-4.8, 2.5, 0, 0.2);
    ctx.moveTo(0, -0.6); ctx.quadraticCurveTo(5.8, -4.6, 6.6, -0.2); ctx.quadraticCurveTo(4.8, 2.5, 0, 0.2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#E8B666";
    ctx.beginPath(); ctx.arc(0, -0.2, 1.45, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
    return;
  }

  // 10. TRELAWNEY: Khăn quấn đầu Tiên tri (Turban tím-vàng đồng đính ngọc)
  if (role === "trelawney") {
    const tg = ctx.createLinearGradient(-6, -6, 6, 2);
    tg.addColorStop(0, "#6E4F8C"); tg.addColorStop(0.55, "#4A3462"); tg.addColorStop(1, "#2A1C3A");
    ctx.fillStyle = tg;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.28;
    ctx.beginPath();
    ctx.ellipse(0, -1.8, 6.8, 3.8, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "#DFB468";
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(-5.6, -0.5); ctx.quadraticCurveTo(0, -3.8, 5.4, -0.8);
    ctx.moveTo(-5.2, -2.6); ctx.quadraticCurveTo(0, 0.2, 5.2, -2.6);
    ctx.stroke();
    ctx.fillStyle = "#9C84FF";
    ctx.strokeStyle = "#FFE294";
    ctx.lineWidth = 0.7;
    ctx.beginPath(); ctx.arc(skew * 0.3, -1.8, 1.45, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
    return;
  }

  // 11. SPROUT: Bịt tai lông dày nhổ Mandrake + mầm lá thảo mộc xanh mướt
  if (role === "sprout") {
    ctx.strokeStyle = "#3E2C16";
    ctx.lineWidth = 2.15;
    ctx.beginPath(); ctx.arc(0, 5.2, 10.6, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    [-9.2, 9.2].forEach((ex) => {
      const fg = ctx.createRadialGradient(ex - 0.8, 1.2, 0.5, ex, 2.2, 4.0);
      fg.addColorStop(0, "#FFF6D4"); fg.addColorStop(0.6, "#F4D064"); fg.addColorStop(1, "#BA8E26");
      ctx.fillStyle = fg;
      ctx.strokeStyle = outlineCol;
      ctx.lineWidth = 1.25;
      ctx.beginPath(); ctx.ellipse(ex, 2.2, 3.2, 3.9, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    });
    // Mầm lá thảo mộc Mandrake 2 lá tươi
    ctx.fillStyle = "#5CB446";
    ctx.strokeStyle = "#26521E";
    ctx.lineWidth = 0.72;
    ctx.beginPath(); ctx.ellipse(-1.4, -5.4, 2.8, 1.4, -0.45, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(1.6, -5.2, 2.5, 1.3, 0.42, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
    return;
  }

  // 12. MẶC ĐỊNH: MŨ PHÙ THỦY NHỌN HOGWARTS 3 SẮC ĐỘ + TỰ ĐẢO CHIỀU GẬP THEO faceDir!
  //     (Harry · Draco · Hermione · Ron · Newt · Cedric · Hagrid · Flitwick)
  const hFillA = role === "hagrid" ? "#6B452A" : role === "flitwick" ? "#264C8C" : wp.hatFill;
  const hFillB = role === "hagrid" ? "#3A2212" : role === "flitwick" ? "#112448" : wp.hatShade;
  const hatG = ctx.createLinearGradient(-7, -10, 7, 2);
  hatG.addColorStop(0, hFillA); hatG.addColorStop(1, hFillB);
  ctx.fillStyle = hatG;
  ctx.strokeStyle = outlineCol;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(0, 0.8, 8.8, 2.35, 0, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  const tipX = 5.6 * bend;
  const midX = 1.6 * bend;
  ctx.beginPath();
  ctx.moveTo(-5.4, 0.4);
  ctx.quadraticCurveTo(-3.2 + midX * 0.3, -5.6, midX, -9.5);
  ctx.quadraticCurveTo(tipX * 0.85, -9.8, tipX, -7.2);
  ctx.quadraticCurveTo(midX + bend * 1.1, -6.5, 3.6 * bend + (bend < 0 ? 1.5 : 0.2), -3.2);
  ctx.quadraticCurveTo(4.6, -1.0, 5.4, 0.4);
  ctx.closePath();
  ctx.fill(); ctx.stroke();

  // Dải băng màu nhà
  ctx.fillStyle = role === "weasley" ? "#E87A2E" : role === "hagrid" ? "#8E5E36" : wp.hatBand;
  ctx.beginPath();
  ctx.moveTo(-4.9, -0.4); ctx.quadraticCurveTo(0, 0.7, 4.9, -0.4);
  ctx.lineTo(4.5, -2.2); ctx.quadraticCurveTo(0, -1.2, -4.5, -2.2);
  ctx.closePath();
  ctx.fill();

  // Khóa đồng/bạc trên băng mũ
  ctx.fillStyle = wp.gold;
  ctx.strokeStyle = outlineCol;
  ctx.lineWidth = 0.78;
  ctx.fillRect(-1.4 + skew * 0.3, -2.1, 2.8, 2.1);
  ctx.strokeRect(-1.4 + skew * 0.3, -2.1, 2.8, 2.1);

  if (role === "draco") {
    ctx.fillStyle = "#2AE888";
    ctx.beginPath(); ctx.arc(skew * 0.3, -1.05, 0.75, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = wp.goldHi;
  ctx.beginPath(); ctx.arc(0.4 * bend, -5.0, 0.82, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawNoriWizardHat(ctx, rx, ry, outlineCol, clock = 0, tiltExtra = 0, wzChar = null, rig = null) {
  if (!isWizardSurface()) return;
  const role = resolveWizardOutfitRole(wzChar);
  const st = getWizardRoleStyle(role);
  if (st.noCap) return;
  const faceDir = rig && typeof rig.faceDir === "number" ? rig.faceDir : 0;
  const faceShift = rig && typeof rig.faceShift === "number" ? rig.faceShift : faceDir * 3.4;
  const isCentered = role === "lucius" || role === "sprout" || role === "ravenclawScholar" || role === "cho" || role === "umbridge" || role === "trelawney" || role === "slughorn";
  const sway = isCentered ? 0 : Math.sin(clock * 2.6) * 0.035;
  const dirTilt = isCentered ? faceDir * 0.05 : (-faceDir * 0.06 - (Math.abs(faceDir) < 0.08 ? 0.08 : 0));

  ctx.save();
  ctx.translate(faceShift * 0.68 - (isCentered || Math.abs(faceShift) > 0.2 ? 0 : 0.45), isCentered ? -ry * 1.76 : -ry * 1.84);
  ctx.rotate(dirTilt + sway + tiltExtra);
  drawNoriWizardHatShape(ctx, outlineCol, role, clock, false, rig);
  ctx.restore();
}

function stepNoriGearDrop(gear, shouldDrop, dt, catX, canvasW) {
  if (!gear) return;
  if (shouldDrop) {
    if (gear.mix <= 0.001) {
      const w = Math.max(120, canvasW || 320);
      gear.dir = catX > w * 0.62 ? -1 : catX < w * 0.38 ? 1 : (Math.random() < 0.5 ? 1 : -1);
      gear.bounceT = 0;
    }
    gear.returning = false;
    const prevMix = gear.mix;
    gear.mix = Math.min(1, gear.mix + dt / 0.34);
    if (prevMix < 1 && gear.mix >= 1) gear.bounceT = 0.001;
    if (gear.bounceT > 0 && gear.bounceT < 1) {
      gear.bounceT = Math.min(1, gear.bounceT + dt / 0.36);
    }
  } else if (gear.mix > 0) {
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
  const bHop = b > 0 ? Math.abs(Math.sin(b * Math.PI * 2)) * (1 - b) * 3.4 : 0;
  const bWobble = b > 0 ? Math.sin(b * Math.PI * 4) * (1 - b) * 0.16 * dir : 0;

  if (isSf) {
    const sx = faceX;
    const sy = faceY - 1.1;
    const ex = Math.max(15, Math.min(canvasW - 15, catX + dir * 25.5));
    const ey = groundY - 2.3;
    const restRot = dir * 0.22;
    const px = returning ? sx + (ex - sx) * smoothU : sx + (ex - sx) * t;
    const py = returning
      ? sy + (ey - sy) * smoothU - Math.sin(smoothU * Math.PI) * 7.2
      : sy + (ey - sy) * (t * t) - Math.sin(t * Math.PI) * 8.4 - bHop;
    const rot = returning
      ? restRot * smoothU - Math.sin(smoothU * Math.PI) * dir * 0.25
      : restRot * t + Math.sin(t * Math.PI) * dir * 0.38 + bWobble;

    if (t > 0.25) {
      ctx.save();
      ctx.fillStyle = `rgba(0, 0, 0, ${(0.26 * Math.min(1, (t - 0.25) / 0.75)).toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(px, groundY + 0.6, 8.6 * (0.65 + 0.35 * t), 1.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(rot);
    if (isDarthVaderNori()) {
      drawNoriDarthVaderHelmetShape(ctx, clock, false);
    } else {
      drawNoriSciFiVisorShape(ctx, clock);
    }
    ctx.restore();
    return;
  }

  if (isWz) {
    const wzDropRole = (opts && opts.wizardChar) || getWizardCharForSlot("main");
    const wzDropSt = getWizardRoleStyle(resolveWizardOutfitRole(wzDropRole));
    if (wzDropSt && wzDropSt.noCap) return;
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
    drawNoriWizardHatShape(ctx, outlineCol, wzDropRole, clock, true);
    ctx.restore();
    return;
  }

  if (isLt) {
    const ltDropRole = (opts && opts.lotrChar) || getLotrCharForSlot("main");
    if (ltDropRole === "balrog" || ltDropRole === "sam" || ltDropRole === "gollum") return;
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
    drawNoriLotrHeadgearShape(ctx, (opts && opts.lotrChar) || getLotrCharForSlot("main"), outlineCol, clock, true);
    ctx.restore();
  }
}

// =========================================================================
// 7. PHỤ KIỆN MẶT (2D EYE TRACKING) & MẮT ĐẶC TRƯNG (VOLDEMORT)
// =========================================================================
function drawNoriWizardFaceGear(ctx, pal, clock = 0, wzChar = null, faceDir = 0, lookY = 0) {
  if (!isWizardSurface()) return;
  const role = resolveWizardOutfitRole(wzChar);
  const wp = getWizardPropPalette();
  const isBlackCoat = Boolean(pal && pal.isBlack);
  const ox = Math.max(-0.65, Math.min(0.65, faceDir * 0.42));
  const oy = Math.max(-0.65, Math.min(0.65, lookY * 0.28));

  if (role === "harry") {
    const frameCol = isBlackCoat ? wp.gold : "#1E1B1A";
    ctx.save();
    ctx.translate(ox, oy);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Vết sẹo tia chớp sắc nét trên trán
    ctx.strokeStyle = isBlackCoat ? "#FFD45E" : "#C93326";
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(2.6, -5.9); ctx.lineTo(1.5, -4.4); ctx.lineTo(2.9, -4.2); ctx.lineTo(1.8, -2.7);
    ctx.stroke();

    const rGlass = 3.48;
    [-5.8, 5.8].forEach((ex) => {
      ctx.fillStyle = "rgba(255, 250, 232, 0.16)";
      ctx.beginPath(); ctx.arc(ex, -0.15, rGlass, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.62)";
      ctx.lineWidth = 0.78;
      ctx.beginPath(); ctx.moveTo(ex - 1.9, -1.6); ctx.lineTo(ex - 0.8, -2.5); ctx.stroke();
      ctx.strokeStyle = frameCol;
      ctx.lineWidth = 1.25;
      ctx.beginPath(); ctx.arc(ex, -0.15, rGlass, 0, Math.PI * 2); ctx.stroke();
    });
    ctx.strokeStyle = frameCol;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-2.32, -0.35); ctx.quadraticCurveTo(0, -1.05, 2.32, -0.35);
    ctx.moveTo(-9.28, -0.4); ctx.lineTo(-10.4, -0.75);
    ctx.moveTo(9.28, -0.4); ctx.lineTo(10.4, -0.75);
    ctx.stroke();

    // Lóe sáng Oculus Reparo mảnh theo chu kỳ trên cầu kính
    const rep = Math.pow(Math.max(0, Math.sin(clock * 1.1)), 12);
    if (rep > 0.12 && typeof drawNoriSparkle === "function") {
      drawNoriSparkle(ctx, 0, -0.7, 1.9 * rep + 0.6, rep * 0.9);
    }
    ctx.restore();
    return;
  }

  if (role === "dumbledore") {
    ctx.save();
    ctx.translate(ox, oy);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    [-5.6, 5.6].forEach((ex) => {
      ctx.fillStyle = "rgba(255, 248, 214, 0.18)";
      ctx.strokeStyle = "#ECC048";
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.arc(ex, -0.1, 3.25, 0, Math.PI, false);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    });
    ctx.strokeStyle = "#ECC048";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-2.35, -0.1); ctx.quadraticCurveTo(0, -0.8, 2.35, -0.1);
    ctx.moveTo(-8.85, -0.1); ctx.lineTo(-10.1, -0.5);
    ctx.moveTo(8.85, -0.1); ctx.lineTo(10.1, -0.5);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (role === "luna") {
    const bob = Math.sin(clock * 4.5) * 0.45;
    ctx.save();
    ctx.translate(ox, oy);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    [[-5.8, "rgba(72, 214, 255, 0.36)"], [5.8, "rgba(255, 92, 146, 0.36)"]].forEach(([ex, tint]) => {
      ctx.fillStyle = tint;
      ctx.strokeStyle = "#E85696";
      ctx.lineWidth = 1.35;
      ctx.beginPath(); ctx.arc(ex, -0.15, 3.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255,0.68)";
      ctx.lineWidth = 0.72;
      ctx.beginPath(); ctx.moveTo(ex - 1.8, -1.6); ctx.lineTo(ex - 0.7, -2.5); ctx.stroke();
    });
    ctx.strokeStyle = "#E85696";
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(-2.2, -0.2); ctx.quadraticCurveTo(0, -1.0, 2.2, -0.2);
    ctx.moveTo(-9.4, -0.4); ctx.lineTo(-10.7, -1.2);
    ctx.moveTo(9.4, -0.4); ctx.lineTo(10.7, -1.2);
    ctx.stroke();

    // Đôi bông tai củ cải đỏ đung đưa
    [-11.2, 11.2].forEach((rx0, idx) => {
      const sy = 2.4 + (idx === 0 ? bob : -bob);
      ctx.fillStyle = "#5EC45A";
      ctx.beginPath(); ctx.arc(rx0, sy - 1.6, 0.9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#E64652";
      ctx.strokeStyle = "#2A1E24";
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(rx0 - 1.4, sy - 0.8);
      ctx.quadraticCurveTo(rx0, sy + 2.4, rx0 + 1.4, sy - 0.8);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    });
    ctx.restore();
    return;
  }

  if (role === "trelawney") {
    // Cặp kính cận dày cộp gọng lớn đặc trưng Giáo sư Tiên tri
    ctx.save();
    ctx.translate(ox, oy);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    [-5.7, 5.7].forEach((ex) => {
      ctx.fillStyle = "rgba(218, 232, 255, 0.24)";
      ctx.strokeStyle = "#5C4026";
      ctx.lineWidth = 1.65;
      ctx.beginPath(); ctx.arc(ex, -0.15, 3.85, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255,0.68)";
      ctx.lineWidth = 0.85;
      ctx.beginPath(); ctx.arc(ex, -0.15, 2.55, Math.PI * 1.05, Math.PI * 1.48); ctx.stroke();
    });
    ctx.strokeStyle = "#5C4026";
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-1.85, -0.2); ctx.quadraticCurveTo(0, -0.9, 1.85, -0.2);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (role === "niffler") {
    // Mỏ vịt Đào Mỏ mini đáng yêu nằm gọn ở vùng mũi (giữ nguyên 100% mắt mèo!)
    ctx.save();
    ctx.translate(ox * 0.7, oy * 0.5);
    const bg = ctx.createLinearGradient(-2.8, -0.4, 2.8, 2.6);
    bg.addColorStop(0, "#E0C49E"); bg.addColorStop(1, "#B89368");
    ctx.fillStyle = bg;
    ctx.strokeStyle = "#3E2D1E";
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.ellipse(0, 1.25, 2.85, 1.45, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#5A422C";
    ctx.beginPath();
    ctx.arc(-0.9, 0.9, 0.35, 0, Math.PI * 2);
    ctx.arc(0.9, 0.9, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (role === "helena") {
    // Ánh vương miện ma mờ lơ lửng ngay trên trán Bà Xám
    const gP = 0.55 + 0.35 * Math.sin(clock * 3.2);
    ctx.save();
    ctx.translate(ox * 0.6, -5.6 + Math.sin(clock * 2.5) * 0.3);
    ctx.strokeStyle = `rgba(218, 244, 255, ${(0.78 * gP).toFixed(2)})`;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(-4.8, 0.6); ctx.quadraticCurveTo(0, -1.8, 4.8, 0.6);
    ctx.stroke();
    ctx.fillStyle = `rgba(240, 252, 255, ${(0.92 * gP).toFixed(2)})`;
    ctx.beginPath(); ctx.arc(0, -0.7, 0.95, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

function drawNoriWizardCreatureEyes(ctx, wzChar, faceDir = 0, clock = 0, lookY = 0) {
  if (!isWizardSurface()) return;
  const role = resolveWizardOutfitRole(wzChar);
  if (role !== "voldemort") return;

  // Mắt rắn đỏ khe dọc cực tiết chế (tự tắt lúc nhắm mắt/cười/xoa đầu/ngủ)
  const pulse = 0.78 + 0.22 * Math.sin(clock * 6.4);
  const tx = Math.max(-0.55, Math.min(0.55, faceDir * 0.38));
  const ty = Math.max(-0.48, Math.min(0.48, lookY * 0.25));
  ctx.save();
  [-5.8, 5.8].forEach((ex) => {
    const ey = -0.22 + ty * 0.45;
    const g = ctx.createRadialGradient(ex, ey, 0.4, ex, ey, 3.6);
    g.addColorStop(0, `rgba(235, 52, 48, ${(0.52 * pulse).toFixed(2)})`);
    g.addColorStop(1, "rgba(180, 24, 28, 0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(ex, ey, 3.6, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = "#C92428";
    ctx.strokeStyle = "#180A0C";
    ctx.lineWidth = 0.85;
    ctx.beginPath(); ctx.ellipse(ex, ey, 2.25, 2.25, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    ctx.fillStyle = "#FF6E64";
    ctx.beginPath(); ctx.ellipse(ex + tx * 0.4, ey + ty * 0.3, 1.45, 1.55, 0, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = "#080405";
    ctx.beginPath();
    ctx.moveTo(ex + tx, ey - 1.55);
    ctx.quadraticCurveTo(ex + tx + 0.55, ey, ex + tx, ey + 1.55);
    ctx.quadraticCurveTo(ex + tx - 0.55, ey, ex + tx, ey - 1.55);
    ctx.closePath();
    ctx.fill();
  });
  ctx.restore();
}

// =========================================================================
// 8. ĐŨA PHÉP, BẢO BỐI & ĐẠO CỤ CẦM TAY 2.5D (KÈM CỔ TAY ÁO LIỀN MẠCH)
// =========================================================================
function drawNoriWizardWeapon(ctx, opts = null) {
  if (!isWizardSurface()) return;
  const {
    wizardChar = "",
    rx = 16.6,
    ry = 9.7,
    side = 1,
    clock = 0,
    swing = 0,
    moveMix = 0,
    alert = false,
    pawColor = "#DDE4EE",
    outlineCol = "#24252C",
    vx = 0,
  } = opts || {};

  const role = resolveWizardOutfitRole(wizardChar);
  const st = getWizardRoleStyle(role);
  const wp = getWizardPropPalette();
  const s = side >= 0 ? 1 : -1;
  const inertiaTilt = Math.max(-0.18, Math.min(0.18, -vx * 0.0005));
  const idleSway = Math.sin(clock * 3.4) * 0.045;
  const baseAng = s * (0.42 + moveMix * 0.16) + idleSway + swing + inertiaTilt;
  const handX = s * (rx * 0.88);
  const handY = -ry * 0.50;

  ctx.save();
  ctx.translate(handX, handY);
  ctx.rotate(baseAng);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (role === "dobby") {
    // Chiếc tất sọc đỏ-vàng tự do + vòng sóng xung kích xanh trắng khi búng tay
    ctx.fillStyle = "#F4EAD2";
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(-2.0, -9.8); ctx.lineTo(2.2, -9.8); ctx.lineTo(2.2, -2.5);
    ctx.quadraticCurveTo(2.2, 0.2, 5.2, 0.4);
    ctx.quadraticCurveTo(6.4, 2.2, 4.4, 3.0);
    ctx.lineTo(-1.2, 2.4); ctx.quadraticCurveTo(-2.4, 1.4, -2.0, -2.0);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#B8242C"; ctx.fillRect(-1.8, -8.0, 3.8, 1.5);
    ctx.fillStyle = "#F0C248"; ctx.fillRect(-1.8, -6.0, 3.8, 1.4);
    if (alert) {
      const rp = (clock * 2.4) % 1;
      ctx.strokeStyle = `rgba(164, 232, 255, ${(Math.sin(rp * Math.PI) * 0.88).toFixed(2)})`;
      ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.arc(0, -10.2, 2.2 + rp * 5.2, 0, Math.PI * 2); ctx.stroke();
    }
  } else if (role === "hagrid") {
    // Chiếc ô màu hồng bắn tia phép xanh-trắng
    ctx.strokeStyle = "#4A2C1A"; ctx.lineWidth = 1.75;
    ctx.beginPath(); ctx.moveTo(0, 3.4); ctx.lineTo(0, -14.0); ctx.stroke();
    const ug = ctx.createLinearGradient(-2.6, -13, 2.6, -2.5);
    ug.addColorStop(0, "#FFA8C2"); ug.addColorStop(1, "#D8688C");
    ctx.fillStyle = ug; ctx.strokeStyle = outlineCol; ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.moveTo(-2.6, -2.5); ctx.lineTo(0, -13.4); ctx.lineTo(2.6, -2.5); ctx.closePath();
    ctx.fill(); ctx.stroke();
    const pg = ctx.createRadialGradient(0, -14.2, 0.4, 0, -14.2, 5.8);
    pg.addColorStop(0, "rgba(232,252,255,0.96)"); pg.addColorStop(0.5, "rgba(116,220,255,0.48)"); pg.addColorStop(1, "rgba(116,220,255,0)");
    ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(0, -14.2, 5.8, 0, Math.PI * 2); ctx.fill();
  } else if (role === "neville") {
    // Thanh gươm Gryffindor lưỡi bạc 3 sắc độ + vệt sáng lướt + chuôi nạm hồng ngọc đỏ
    const gleam = 0.68 + 0.32 * Math.sin(clock * 5.6);
    const swG = ctx.createLinearGradient(-1.7, -21, 1.7, -3);
    swG.addColorStop(0, "#FFFFFF"); swG.addColorStop(0.5, "#DDEAF8"); swG.addColorStop(1, "#8CA2BC");
    ctx.fillStyle = swG; ctx.strokeStyle = "#40546C"; ctx.lineWidth = 0.88;
    ctx.beginPath();
    ctx.moveTo(0, -21.2); ctx.lineTo(1.65, -17.4); ctx.lineTo(1.3, -3.0); ctx.lineTo(-1.3, -3.0); ctx.lineTo(-1.65, -17.4);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = `rgba(255, 255, 255, ${(0.85 * gleam).toFixed(2)})`;
    ctx.lineWidth = 0.7;
    ctx.beginPath(); ctx.moveTo(0, -4.0); ctx.lineTo(0, -17.5); ctx.stroke();
    // Chắn kiếm bạc + chuôi nạm 3 viên hồng ngọc đỏ
    ctx.fillStyle = "#E6EFFA"; ctx.strokeStyle = "#3E4E62"; ctx.lineWidth = 0.72;
    ctx.beginPath(); ctx.roundRect(-4.6, -3.8, 9.2, 1.65, 0.7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#2E1C20"; ctx.fillRect(-1.05, -2.1, 2.1, 4.4);
    ctx.fillStyle = "#E82C3C";
    ctx.beginPath();
    ctx.arc(0, -3.0, 1.0, 0, Math.PI * 2);
    ctx.arc(0, 2.9, 1.25, 0, Math.PI * 2);
    ctx.fill();
  } else if (role === "lucius") {
    // Cây gậy đầu rắn bạc mắt ngọc lục bảo
    ctx.strokeStyle = outlineCol; ctx.lineWidth = 3.0;
    ctx.beginPath(); ctx.moveTo(0, 4.4); ctx.lineTo(0, -13.2); ctx.stroke();
    ctx.strokeStyle = "#161A20"; ctx.lineWidth = 1.65;
    ctx.beginPath(); ctx.moveTo(0, 4.2); ctx.lineTo(0, -13.0); ctx.stroke();
    const sg = ctx.createLinearGradient(-2.5, -16.8, 3.5, -11.4);
    sg.addColorStop(0, "#FFFFFF"); sg.addColorStop(0.6, "#CFE4EE"); sg.addColorStop(1, "#7B98A8");
    ctx.fillStyle = sg; ctx.strokeStyle = outlineCol; ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(-2.4, -12.4); ctx.quadraticCurveTo(0, -17.2, 3.6, -14.4); ctx.lineTo(1.8, -11.4);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#2EE68A";
    ctx.beginPath(); ctx.arc(1.2, -14.0, 0.9, 0, Math.PI * 2); ctx.fill();
  } else if (role === "slughorn") {
    // Lọ Phúc Lạc Dược (Felix Felicis) hình đồng hồ cát vàng óng
    const pulse = 0.72 + 0.28 * Math.sin(clock * 5.2);
    const fg = ctx.createRadialGradient(0, -6.5, 0.6, 0, -6.5, 6.8);
    fg.addColorStop(0, `rgba(255, 248, 178, ${(0.88 * pulse).toFixed(2)})`);
    fg.addColorStop(1, "rgba(255, 194, 52, 0)");
    ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(0, -6.5, 6.8, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = "#FFE066";
    ctx.strokeStyle = "#8C6214";
    ctx.lineWidth = 0.95;
    ctx.beginPath();
    ctx.moveTo(-2.4, -2.6); ctx.quadraticCurveTo(-2.8, -5.2, -1.0, -6.6);
    ctx.quadraticCurveTo(-2.4, -8.2, -1.8, -10.2); ctx.lineTo(1.8, -10.2);
    ctx.quadraticCurveTo(2.4, -8.2, 1.0, -6.6); ctx.quadraticCurveTo(2.8, -5.2, 2.4, -2.6);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#A46B38"; ctx.fillRect(-1.1, -11.4, 2.2, 1.4);
  } else if (role === "umbridge") {
    // Bút Lông Ngỗng Máu đỏ thẫm
    ctx.strokeStyle = "#3E121A"; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(0, 2.0); ctx.lineTo(0, -11.8); ctx.stroke();
    ctx.fillStyle = "#E8486C"; ctx.strokeStyle = "#5C1428"; ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(0, -4.5); ctx.quadraticCurveTo(-3.2, -9.2, 0.4, -14.2); ctx.quadraticCurveTo(3.4, -9.5, 0, -4.5);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#FF2E44";
    ctx.beginPath(); ctx.arc(0, 2.2, 1.15, 0, Math.PI * 2); ctx.fill();
  } else if (role === "weasleyTwins") {
    // Pháo hoa rồng lửa tiệm giỡn bắn chùm tia cam-vàng-hồng
    ctx.fillStyle = "#C82632"; ctx.strokeStyle = outlineCol; ctx.lineWidth = 1.05;
    ctx.beginPath(); ctx.roundRect(-1.8, -9.2, 3.6, 11.2, 1.0); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#FFD24C"; ctx.fillRect(-1.7, -6.5, 3.4, 1.8); ctx.fillRect(-1.7, -2.8, 3.4, 1.8);
    const pulse = 0.72 + 0.28 * Math.sin(clock * 12);
    const fg = ctx.createRadialGradient(0, -11.0, 0.6, 0, -11.0, 7.2 * pulse);
    fg.addColorStop(0, "rgba(255,252,210,0.98)"); fg.addColorStop(0.45, "rgba(255,134,42,0.65)"); fg.addColorStop(1, "rgba(255,84,142,0)");
    ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(0, -11.0, 7.2 * pulse, 0, Math.PI * 2); ctx.fill();
    if (typeof drawNoriSparkle === "function") {
      drawNoriSparkle(ctx, Math.sin(clock * 14) * 2.4, -12.4, 2.6, 0.92);
    }
  } else if (role === "niffler") {
    // Đồng vàng Galleon lấp lánh ôm chặt trên tay Niffler
    const gg = ctx.createRadialGradient(-0.8, -4.6, 0.4, 0, -4.0, 3.4);
    gg.addColorStop(0, "#FFFBD2"); gg.addColorStop(0.55, "#F2C038"); gg.addColorStop(1, "#9E6A10");
    ctx.fillStyle = gg; ctx.strokeStyle = outlineCol; ctx.lineWidth = 1.0;
    ctx.beginPath(); ctx.arc(0, -4.0, 3.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    if (typeof drawNoriSparkle === "function") {
      drawNoriSparkle(ctx, -1.2, -5.6, 2.0, 0.90);
    }
  } else {
    // ĐŨA PHÉP ĐẶC TRƯNG THEO TỪNG NHÂN VẬT
    const isElder = role === "dumbledore" || role === "voldemort";
    const isBrokenRon = role === "weasley";
    const isCurvedBella = role === "bellatrix";
    const wandLen = isElder ? 14.8 : 13.0;

    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 3.0;
    ctx.beginPath();
    if (isBrokenRon) {
      ctx.moveTo(0, 3.0); ctx.lineTo(0, -5.5); ctx.lineTo(2.4, -12.6);
    } else if (isCurvedBella) {
      ctx.moveTo(0, 3.0); ctx.quadraticCurveTo(-2.6, -5.2, 1.4, -13.2);
    } else {
      ctx.moveTo(0, 3.0); ctx.lineTo(0, -wandLen);
    }
    ctx.stroke();

    ctx.strokeStyle =
      role === "voldemort" ? "#DDD4C2" :
      role === "dumbledore" ? "#422E24" :
      (role === "draco" || role === "snape" || isCurvedBella) ? "#202A26" :
      wp.wand;
    ctx.lineWidth = 1.65;
    ctx.stroke();

    if (isElder) {
      ctx.fillStyle = role === "voldemort" ? "#C2B8A4" : "#5E4335";
      [-4.2, -7.8, -11.2].forEach((ny) => {
        ctx.beginPath(); ctx.arc(0, ny, 1.48, 0, Math.PI * 2); ctx.fill();
      });
    } else if (isBrokenRon) {
      // Băng dính phép thuật Spellotape quấn giữa vết gãy!
      ctx.fillStyle = "#EAECE8";
      ctx.strokeStyle = "#8C9296";
      ctx.lineWidth = 0.65;
      ctx.beginPath(); ctx.roundRect(-1.6, -7.0, 3.4, 2.6, 0.6); ctx.fill(); ctx.stroke();
    }

    const tipX = isBrokenRon ? 2.4 : isCurvedBella ? 1.4 : 0;
    const tipY = isBrokenRon ? -13.0 : isCurvedBella ? -13.6 : -wandLen - 0.6;
    const tipRgb = st.glowRgb || wp.magicRgb;
    const pulse = isBrokenRon
      ? (0.45 + 0.55 * Math.abs(Math.sin(clock * 19) * Math.cos(clock * 7.3)))
      : (0.72 + 0.28 * Math.sin(clock * (alert ? 14 : 6.2)));
    const glowR = (alert ? 7.8 : 5.6) * pulse;
    const tg = ctx.createRadialGradient(tipX, tipY, 0.4, tipX, tipY, glowR);
    tg.addColorStop(0, "rgba(255,255,250,0.98)");
    tg.addColorStop(0.42, `rgba(${tipRgb}, 0.66)`);
    tg.addColorStop(1, `rgba(${tipRgb}, 0)`);
    ctx.fillStyle = tg;
    ctx.beginPath(); ctx.arc(tipX, tipY, glowR, 0, Math.PI * 2); ctx.fill();

    // Hiệu ứng phụ trên đầu đũa theo vai (khói độc dược Snape / nốt nhạc Flitwick / tàn lửa Fawkes Dumbledore)
    if (role === "snape") {
      const bp = (clock * 1.4) % 1;
      ctx.strokeStyle = `rgba(116, 246, 184, ${(Math.sin(bp * Math.PI) * 0.78).toFixed(2)})`;
      ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.arc(tipX + Math.sin(clock * 5) * 1.4, tipY - bp * 5.2, 1.2 + bp * 0.8, 0, Math.PI * 2); ctx.stroke();
    } else if (role === "flitwick" && alert) {
      ctx.fillStyle = "#FFE688";
      ctx.font = '700 7.5px "Be Vietnam Pro", sans-serif';
      ctx.fillText("♪", tipX + 2.0, tipY - 2.2);
    } else if (alert && typeof drawNoriSparkle === "function") {
      drawNoriSparkle(ctx, tipX, tipY, 3.2, 0.95);
    }
  }

  // Cổ tay áo nối liền từ vai áo ra bàn tay nắm chuôi (đồng bộ 100% với LOTR)
  if (st.cuff) {
    ctx.save();
    ctx.fillStyle = st.main;
    ctx.strokeStyle = st.ghost ? st.trim : outlineCol;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(-s * 2.0, 0.2, 2.4, 2.05, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    if (st.trim) {
      ctx.strokeStyle = st.trim;
      ctx.lineWidth = 0.82;
      ctx.beginPath(); ctx.moveTo(-s * 1.05, -1.6); ctx.lineTo(-s * 1.05, 1.7); ctx.stroke();
    }
    ctx.restore();
  }

  ctx.fillStyle = pawColor;
  ctx.strokeStyle = outlineCol;
  ctx.lineWidth = 1.25;
  ctx.beginPath(); ctx.ellipse(-s * 0.25, -0.1, 2.25, 1.9, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.restore();
}

// =========================================================================
// 9. BÀN PHÉP THUẬT NÂNG CẤP (BẢN ĐỒ ĐẠO TẶC CÓ DẤU CHÂN ĐI + BÚT LÔNG XANH TỐC KÝ + CẦU TIÊN TRI + CẮM ĐŨA)
// =========================================================================
function drawWizardSpellDesk(ctx, lx, ly, clock, leftSlap = 0, rightSlap = 0, isCeleb = false, wzChar = null, showPlantedWand = false) {
  const wp = getWizardPropPalette();
  const role = resolveWizardOutfitRole(wzChar || getWizardCharForSlot("hunter"));
  const st = getWizardRoleStyle(role);
  const pulse = 0.75 + 0.25 * Math.sin(clock * 7.2);
  const slapBoost = leftSlap > 0.25 || rightSlap > 0.25 ? 1.24 : 1.0;

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // 1. Bản đồ Đạo tặc (Marauder's Map) mở rộng nhiều nếp gấp trên mặt bàn
  ctx.fillStyle = wp.scarfA;
  ctx.strokeStyle = "#1F1714";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(lx - 7.0, ly - 0.5);
  ctx.lineTo(lx - 5.0, ly - 5.4);
  ctx.lineTo(lx + 11.6, ly - 5.4);
  ctx.lineTo(lx + 13.6, ly - 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Trang giấy da cổ gấp 3 cánh
  const pG = ctx.createLinearGradient(lx - 5.8, ly - 6.0, lx + 12.2, ly - 1.0);
  pG.addColorStop(0, wp.parchment);
  pG.addColorStop(0.5, "#FFF6DE");
  pG.addColorStop(1, wp.parchment);
  ctx.fillStyle = pG;
  ctx.strokeStyle = wp.parchmentEdge;
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(lx - 5.8, ly - 1.3);
  ctx.quadraticCurveTo(lx - 1.2, ly - 3.0, lx + 3.2, ly - 1.5);
  ctx.quadraticCurveTo(lx + 7.6, ly - 3.0, lx + 12.2, ly - 1.3);
  ctx.lineTo(lx + 10.8, ly - 5.1);
  ctx.quadraticCurveTo(lx + 7.0, ly - 6.4, lx + 3.2, ly - 5.0);
  ctx.quadraticCurveTo(lx - 0.6, ly - 6.4, lx - 4.4, ly - 5.1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Đường nếp gấp & sơ đồ hành lang Hogwarts mực nâu trên Bản đồ Đạo tặc
  ctx.strokeStyle = wp.goldDark;
  ctx.lineWidth = 0.78;
  ctx.beginPath();
  ctx.moveTo(lx + 3.2, ly - 5.0); ctx.lineTo(lx + 3.2, ly - 1.5);
  ctx.stroke();

  ctx.strokeStyle = "rgba(104, 58, 28, 0.55)";
  ctx.lineWidth = 0.65;
  ctx.strokeRect(lx - 3.6, ly - 4.4, 5.2, 2.2);
  ctx.strokeRect(lx + 4.8, ly - 4.4, 4.8, 2.2);

  // Dấu chân nhỏ nhấp nháy bước đi dọc hành lang Bản đồ Đạo tặc!
  for (let f = 0; f < 4; f++) {
    const fp = ((clock * 1.15) - f * 0.24) % 1;
    const normP = fp < 0 ? fp + 1 : fp;
    const fx = lx - 3.4 + normP * 12.4;
    const fy = ly - 3.2 + (f % 2 === 0 ? -0.55 : 0.55);
    const fa = Math.sin(normP * Math.PI) * 0.88;
    if (fa > 0.1) {
      ctx.fillStyle = `rgba(116, 36, 26, ${fa.toFixed(2)})`;
      ctx.beginPath(); ctx.ellipse(fx, fy, 0.9, 0.45, 0.1, 0, Math.PI * 2); ctx.fill();
    }
  }

  // 2. Quả cầu tiên tri pha lê (Crystal Ball) trên đế đồng 3 chân + sương khói xoáy bên trong
  const orbX = lx + 16.6;
  const orbY = ly - 8.8;
  ctx.fillStyle = wp.goldDark;
  ctx.strokeStyle = "#1F1714";
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.moveTo(orbX - 3.5, ly - 0.6);
  ctx.lineTo(orbX - 2.0, ly - 4.2);
  ctx.lineTo(orbX + 2.0, ly - 4.2);
  ctx.lineTo(orbX + 3.5, ly - 0.6);
  ctx.closePath();
  ctx.fill(); ctx.stroke();

  const orbRgb = st.glowRgb || wp.magicRgb;
  const glowR = (isCeleb ? 11.4 : 9.2) * (slapBoost > 1 ? 1.1 : 1.0);
  const og = ctx.createRadialGradient(orbX, orbY, 1, orbX, orbY, glowR);
  og.addColorStop(0, `rgba(${orbRgb}, ${(0.56 * pulse).toFixed(3)})`);
  og.addColorStop(0.55, `rgba(${orbRgb}, ${(0.22 * pulse).toFixed(3)})`);
  og.addColorStop(1, `rgba(${orbRgb}, 0)`);
  ctx.fillStyle = og;
  ctx.beginPath(); ctx.arc(orbX, orbY, glowR, 0, Math.PI * 2); ctx.fill();

  // Ánh sáng hắt dịu từ quả cầu sang mặt mèo khi đang gõ bàn phép
  const hGlow = ctx.createLinearGradient(orbX - 4, orbY, lx - 10, orbY);
  hGlow.addColorStop(0, `rgba(${orbRgb}, ${(0.18 * pulse * slapBoost * 0.85).toFixed(3)})`);
  hGlow.addColorStop(1, `rgba(${orbRgb}, 0)`);
  ctx.fillStyle = hGlow;
  ctx.beginPath();
  ctx.moveTo(orbX - 4, orbY - 5); ctx.lineTo(lx - 9, orbY - 8); ctx.lineTo(lx - 9, ly - 2); ctx.lineTo(orbX - 4, ly - 4);
  ctx.closePath(); ctx.fill();

  const ballG = ctx.createRadialGradient(orbX - 1.6, orbY - 1.8, 0.5, orbX, orbY, 5.2);
  ballG.addColorStop(0, "#FFFFFF");
  ballG.addColorStop(0.45, wp.magic);
  ballG.addColorStop(1, wp.isMid ? "#28589E" : wp.isEme ? "#166E44" : "#9E6420");
  ctx.fillStyle = ballG;
  ctx.strokeStyle = wp.gold;
  ctx.lineWidth = 1.1;
  ctx.beginPath(); ctx.arc(orbX, orbY, 5.0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // Sương khói xoáy bên trong quả cầu + phản quang thủy tinh
  const swA = clock * (2.8 + (slapBoost > 1 ? 1.8 : 0));
  ctx.strokeStyle = "rgba(255, 255, 255, 0.72)";
  ctx.lineWidth = 0.9;
  ctx.beginPath(); ctx.arc(orbX, orbY, 2.3, swA, swA + Math.PI * 1.2); ctx.stroke();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.82)";
  ctx.lineWidth = 0.8;
  ctx.beginPath(); ctx.arc(orbX, orbY, 3.6, Math.PI * 1.12, Math.PI * 1.48); ctx.stroke();

  // 3. Bút Lông Ngỗng Tốc Ký màu xanh lá (Quick-Quotes Quill) tự bay ngoáy trên Bản đồ!
  const qBob = isCeleb
    ? Math.sin(clock * 14) * 2.2
    : (leftSlap ? -1.4 : rightSlap ? 0.6 : 0) + Math.sin(clock * 9) * 0.8;
  const qX = lx + 6.0 + Math.sin(clock * 11) * 1.9;
  const qY = ly - 5.2 + qBob * 0.55;
  ctx.save();
  ctx.translate(qX, qY);
  ctx.rotate(-0.42 + Math.sin(clock * 12) * 0.16);
  ctx.strokeStyle = wp.gold;
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(1.2, -9.8); ctx.stroke();
  const qG = ctx.createLinearGradient(-2.5, -12, 4.0, -2.5);
  qG.addColorStop(0, "#B8FF86"); qG.addColorStop(0.55, "#4CC458"); qG.addColorStop(1, "#247634");
  ctx.fillStyle = qG;
  ctx.strokeStyle = "#1E3A24";
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(0.4, -2.5);
  ctx.quadraticCurveTo(-2.6, -7.2, 1.4, -12.4);
  ctx.quadraticCurveTo(4.2, -7.8, 0.9, -2.5);
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.restore();

  // 4. Đũa phép cắm dựng gọn cạnh bàn phép khi mèo đang gõ 2 tay (chống lỗi 3 tay!)
  if (showPlantedWand) {
    ctx.save();
    ctx.translate(lx - 4.2, ly - 0.8);
    ctx.rotate(0.14);
    ctx.strokeStyle = "#1A1412";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    if (role === "bellatrix") {
      ctx.moveTo(0, 0); ctx.quadraticCurveTo(-2.2, -6.5, 1.2, -13.6);
    } else {
      ctx.moveTo(0, 0); ctx.lineTo(0, -13.8);
    }
    ctx.stroke();
    ctx.strokeStyle = role === "bellatrix" ? "#26222E" : wp.wand;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    const tpx = role === "bellatrix" ? 1.2 : 0;
    const wg = ctx.createRadialGradient(tpx, -14.2, 0.4, tpx, -14.2, 5.2);
    wg.addColorStop(0, "rgba(255,255,250,0.96)");
    wg.addColorStop(0.48, `rgba(${orbRgb}, ${(0.56 * pulse).toFixed(2)})`);
    wg.addColorStop(1, `rgba(${orbRgb}, 0)`);
    ctx.fillStyle = wg;
    ctx.beginPath(); ctx.arc(tpx, -14.2, 5.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // Hiệu ứng ăn mừng riêng (chim hoàng yến vàng Hermione / nốt nhạc Flitwick / tia sao phép)
  if (isCeleb) {
    if (role === "hermione") {
      // 2 đốm chim hoàng yến vàng nhỏ bay vòng trên bàn phép
      for (let b = 0; b < 2; b++) {
        const a = clock * 5.2 + b * Math.PI;
        const bx = lx + 6 + Math.cos(a) * 6.5;
        const by = ly - 15.5 + Math.sin(a * 1.4) * 2.4;
        ctx.fillStyle = "#FFE066";
        ctx.beginPath(); ctx.arc(bx, by, 1.45, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#FFF8C8"; ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.moveTo(bx - 2.2, by - 0.8); ctx.lineTo(bx, by); ctx.lineTo(bx + 2.2, by - 0.8); ctx.stroke();
      }
    } else if (role === "flitwick") {
      ctx.fillStyle = "#FFE47A";
      ctx.font = '700 8px "Be Vietnam Pro", sans-serif';
      ctx.fillText("♪", lx + 1, ly - 15 - (clock * 8) % 5);
      ctx.fillText("♫", lx + 11, ly - 17 - (clock * 7 + 2) % 5);
    } else if (typeof drawNoriSparkle === "function") {
      drawNoriSparkle(ctx, lx + 2, ly - 15 - (clock * 8) % 6, 2.8, 0.92);
      drawNoriSparkle(ctx, lx + 12, ly - 18 - (clock * 7 + 3) % 6, 2.3, 0.85);
    }
  }

  ctx.restore();
}
