/* =====================================================================
   FILE: theme-harry-potter.js
   NỘI DUNG: Đồ họa tủ kính 3D & trang phục mascot Harry Potter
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
        [[0, "#190709"], [0.50, "#2E0F14"], [1, "#160608"]],
        "rgba(244,200,104,0.08)",
        "rgba(10,2,4,0.44)"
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
      drawGothicArchVoussoirs(cx, archTop, archHW, fy, 0.42, "#521E23", "#260B0E", "rgba(10,2,4,0.68)", "rgba(240,196,86,0.48)");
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
          pG.addColorStop(0, "#160508"); pG.addColorStop(0.70, "#290B10"); pG.addColorStop(1, "#42161C");
        } else {
          pG.addColorStop(0, "#42161C"); pG.addColorStop(0.30, "#290B10"); pG.addColorStop(1, "#160508");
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
      gVig.addColorStop(0, "rgba(0,0,0,0)"); gVig.addColorStop(0.65, "rgba(18,5,8,0.10)"); gVig.addColorStop(1, "rgba(12,3,5,0.46)");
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
      flG.addColorStop(0, "#160608"); flG.addColorStop(0.46, "#2A0E13"); flG.addColorStop(1, "#100406");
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
        [[0, "#0A1712"], [0.52, "#142920"], [1, "#08140F"]],
        "rgba(184,218,214,0.075)",
        "rgba(3,10,7,0.52)"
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
      drawGothicArchVoussoirs(cx, archTop, mainHW, fy, 0.44, "#1E4235", "#0C2119", "rgba(3,10,7,0.78)", "rgba(184,214,224,0.48)");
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
          pG.addColorStop(0, "#091611"); pG.addColorStop(0.70, "#11261E"); pG.addColorStop(1, "#1B3A2E");
        } else {
          pG.addColorStop(0, "#1B3A2E"); pG.addColorStop(0.30, "#11261E"); pG.addColorStop(1, "#091611");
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
      sFlG.addColorStop(0, "#091610"); sFlG.addColorStop(0.46, "#122920"); sFlG.addColorStop(1, "#06100C");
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
        [[0, "#0B1529"], [0.52, "#142544"], [1, "#091224"]],
        "rgba(180,214,255,0.07)",
        "rgba(3,7,18,0.52)"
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
      drawGothicArchVoussoirs(cx, archTop, archHW, fy, 0.48, "#213E70", "#0D1C3B", "rgba(3,7,18,0.80)", "rgba(216,162,86,0.52)");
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
          pG.addColorStop(0, "#0A1426"); pG.addColorStop(0.70, "#132445"); pG.addColorStop(1, "#1E3768");
        } else {
          pG.addColorStop(0, "#1E3768"); pG.addColorStop(0.30, "#132445"); pG.addColorStop(1, "#0A1426");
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
      rFlG.addColorStop(0, "#091326"); rFlG.addColorStop(0.48, "#13264A"); rFlG.addColorStop(1, "#060D1C");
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
    const hStone = createWzStoneTile(0x48554646, [14, 8, -8], "rgba(128, 96, 36, 0.28)", 22);

    drawStoneMasonry(
      0, 0, w, fy,
      [[0, "#DFC884"], [0.50, "#EFE0A8"], [1, "#D2B76E"]],
      "rgba(255,252,232,0.45)",
      "rgba(136,98,32,0.28)"
    );
    applyWzStonePat(hStone.pat, 0, 0, w, fy, 0.20);

    // Ánh nắng bình minh ấm hắt dịu từ lòng vòm kính ra 2 vách đá sa thạch bên cạnh
    const hWallBounce = ctx.createRadialGradient(cx, fy * 0.48, archHW * 0.52, cx, fy * 0.50, w * 0.64);
    hWallBounce.addColorStop(0, "rgba(255, 246, 198, 0.34)");
    hWallBounce.addColorStop(0.55, "rgba(244, 212, 120, 0.14)");
    hWallBounce.addColorStop(1, "rgba(226, 188, 108, 0)");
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
    sillG.addColorStop(0, "#9A7434"); sillG.addColorStop(0.5, "#7A5924"); sillG.addColorStop(1, "#5C4118");
    ctx.fillStyle = sillG;
    ctx.fillRect(cx - archHW, fy - 11.5, archHW * 2, 11.5);
    ctx.fillStyle = "rgba(255,238,162,0.72)";
    ctx.fillRect(cx - archHW, fy - 12.0, archHW * 2, 1.45);
    ctx.restore();

    // 2D. KHUNG ĐÁ VÒM NAN QUẠT GOTHIC SA THẠCH ẤM (Carved Sandstone Voussoirs + Inner AO + Viền đồng vàng!)
    drawGothicArchVoussoirs(
      cx, archTop, archHW, fy, 0.50,
      "#D6B86E", "#9E7A38", "rgba(78, 54, 18, 0.45)", "rgba(255, 244, 192, 0.78)"
    );
    tracePointedArch(cx, archTop, archHW, fy, 0.50);
    ctx.strokeStyle = "rgba(194,140,16,0.82)"; ctx.lineWidth = 1.65; ctx.stroke();
    tracePointedArch(cx, archTop + 8, archHW - 8, fy, 0.50);
    ctx.strokeStyle = "rgba(255,238,166,0.52)"; ctx.lineWidth = 0.85; ctx.stroke();
    ctx.restore();

    drawApexHouseCrest(cx, archTop, Math.min(14.5, fy * 0.048), "hufflepuff");

    // 3. HAI CỘT ĐÁ SA THẠCH KHẮC KHỐI 3D + CỜ HUFFLEPUFF + 2 ĐÈN LỒNG ĐỒNG THẢO DƯỢC HỌC!
    [0, w - pilW].forEach((px0, idx) => {
      ctx.save();
      const pG = ctx.createLinearGradient(px0, 0, px0 + pilW, 0);
      if (idx === 0) {
        pG.addColorStop(0, "#B69148"); pG.addColorStop(0.70, "#D8B96E"); pG.addColorStop(1, "#EDE0AA");
      } else {
        pG.addColorStop(0, "#EDE0AA"); pG.addColorStop(0.30, "#D8B96E"); pG.addColorStop(1, "#B69148");
      }
      ctx.fillStyle = pG;
      ctx.fillRect(px0, 0, pilW, fy);
      applyWzStonePat(hStone.pat, px0, 0, pilW, fy, 0.22);
      ctx.restore();
    });
    ctx.fillStyle = "rgba(255,248,214,0.48)";
    ctx.fillRect(pilW - 2, 0, 2, fy); ctx.fillRect(w - pilW, 0, 2, fy);
    ctx.fillStyle = "#C28C10"; ctx.globalAlpha = 0.78;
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
    hVig.addColorStop(0, "rgba(0,0,0,0)"); hVig.addColorStop(0.68, "rgba(112,82,24,0.06)"); hVig.addColorStop(1, "rgba(74,52,14,0.24)");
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
    hFlG.addColorStop(0, "#C6A45C"); hFlG.addColorStop(0.45, "#DFC37C"); hFlG.addColorStop(1, "#B08C44");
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
      ctx.strokeStyle = "rgba(98, 70, 22, 0.32)"; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(tx, fy); ctx.lineTo(bx, h); ctx.stroke();
      ctx.strokeStyle = "rgba(255, 248, 214, 0.32)"; ctx.lineWidth = 0.65;
      ctx.beginPath(); ctx.moveTo(tx + 0.85, fy); ctx.lineTo(bx + 0.85, h); ctx.stroke();
    }
    [0.34, 0.68].forEach((r) => {
      const ly = fy + fh * r;
      ctx.strokeStyle = "rgba(98, 70, 22, 0.28)"; ctx.lineWidth = 1.05;
      ctx.beginPath(); ctx.moveTo(0, ly); ctx.lineTo(w, ly); ctx.stroke();
      ctx.strokeStyle = "rgba(255, 248, 214, 0.24)"; ctx.lineWidth = 0.65;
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
    ctx.fillStyle = "rgba(74, 52, 14, 0.28)";
    ctx.fill();

    ctx.save();
    traceHoneyRug(0);
    const rugG = ctx.createLinearGradient(0, fy, 0, h);
    rugG.addColorStop(0, "rgba(164, 118, 28, 0.84)");
    rugG.addColorStop(0.52, "rgba(138, 96, 20, 0.88)");
    rugG.addColorStop(1, "rgba(102, 68, 12, 0.92)");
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
  const _wzSpHost = (typeof cabDust !== "undefined" && cabDust) ? cabDust : window;
  if (_wzSpHost._wzLiveSprites) return _wzSpHost._wzLiveSprites;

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

  _wzSpHost._wzLiveSprites = {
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
  return _wzSpHost._wzLiveSprites;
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
// HỆ THỐNG MÈO BÉO NORI — PHONG CÁCH HARRY POTTER ULTRA 2.5D (28 VAI 4 NHÀ)
// - Áo choàng 3 lớp có ve áo bẻ 3D, cổ sơ mi + cà vạt sọc Nhà / gấm thêu, nếp vải 3 sắc độ
// - VFX phép thuật đa lớp sắc nét: lõi sao 4 cánh + vòng cổ ngữ xoay + dải tia uốn + hạt tách lớp
// - Mũ & Tóc 3D ôm khít đường cong đầu–má (tuyệt đối không chĩa vây ngang má)
// - 0 shadowBlur · 0 Math.random trong vòng lặp vẽ · 0 lỗi 3 tay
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
      return { main: "#231B22", hi: "#3B2E3A", shade: "#0F0B0E", trim: "#B8262E", trimHi: "#F4C954", cuff: "#2B212A", inner: "uniform", tieA: "#9C1C24", tieB: "#F2C448", scarf: true, cap: "#8F1B22", pom: "#F0C348", glowRgb: "255, 108, 72" };
    case "dumbledore":
      return { main: "#5E1E3B", hi: "#8A3359", shade: "#2E0C1C", trim: "#F2C854", trimHi: "#FFF4C4", cuff: "#6E2647", inner: "vest", underCol: "#3C1226", flare: true, cap: "#4E1932", pom: "#FFE284", glowRgb: "255, 224, 134" };
    case "weasleyTwins":
      return { main: "#462E72", hi: "#6848A3", shade: "#24153E", trim: "#F59E2E", trimHi: "#FFE084", cuff: "#533885", inner: "knit", knitLetter: "W", noCap: true, noCape: true, cap: "#8F1B22", pom: "#F5A832", glowRgb: "255, 168, 56" };
    case "weasley":
      return { main: "#82212B", hi: "#AD3340", shade: "#471016", trim: "#ECC048", trimHi: "#FFF0A8", cuff: "#922833", inner: "knit", knitLetter: "R", scarf: true, cap: "#8F1B22", pom: "#F0C348", glowRgb: "120, 224, 255" };
    case "dobby":
      return { main: "#EAE0C8", hi: "#FAF5E6", shade: "#BCAE8C", trim: "#9E8D68", trimHi: "#D8CCB0", cuff: null, inner: "pillow", noCap: true, noCape: true, glowRgb: "152, 228, 255" };
    case "hermione":
      return { main: "#241C23", hi: "#3C303A", shade: "#100C10", trim: "#B8262E", trimHi: "#F4C954", cuff: "#2D232B", inner: "uniform", tieA: "#9C1C24", tieB: "#F2C448", scarf: true, cap: "#8F1B22", pom: "#F0C348", glowRgb: "255, 220, 102" };
    case "neville":
      return { main: "#271F24", hi: "#40343B", shade: "#110D10", trim: "#D6A038", trimHi: "#FFE896", cuff: "#31272D", inner: "uniform", tieA: "#9C1C24", tieB: "#F2C448", scarf: true, cap: "#6E4A28", pom: "#F0C348", glowRgb: "245, 104, 92" };
    case "hagrid":
      return { main: "#5E3B23", hi: "#825435", shade: "#331E10", trim: "#A6764E", trimHi: "#D6A87C", cuff: "#6E472B", inner: "fur", underCol: "#3E2618", cap: "#4A2E1B", pom: "#E6B87A", glowRgb: "136, 228, 255" };

    // --- SLYTHERIN ---
    case "draco":
      return { main: "#14241D", hi: "#264236", shade: "#08100C", trim: "#D2E6EE", trimHi: "#FFFFFF", cuff: "#1C3027", inner: "uniform", tieA: "#146B40", tieB: "#DCECF2", scarf: true, cap: "#156B40", pom: "#E4F4FA", glowRgb: "74, 238, 158" };
    case "snape":
      return { main: "#121817", hi: "#263230", shade: "#060808", trim: "#B8D4DC", trimHi: "#ECF8FC", cuff: "#18211F", inner: "vest", underCol: "#0A0F0E", highCollar: true, cap: "#0F241A", pom: "#BFE4EC", glowRgb: "64, 232, 158" };
    case "lucius":
      return { main: "#0F2A1E", hi: "#1E4B37", shade: "#06130D", trim: "#E4F4FA", trimHi: "#FFFFFF", cuff: "#17392A", inner: "vest", underCol: "#0A1D15", cap: "#0F291D", pom: "#E6F6FA", glowRgb: "108, 244, 182" };
    case "slughorn":
      return { main: "#1E4D37", hi: "#327354", shade: "#0E281C", trim: "#E8C262", trimHi: "#FFF4C2", cuff: "#286146", inner: "vest", underCol: "#143424", cap: "#1B4632", pom: "#F0CC6E", glowRgb: "255, 214, 96" };
    case "voldemort":
      return { main: "#111615", hi: "#24302C", shade: "#040606", trim: "#32EC80", trimHi: "#B6FFD4", cuff: "#161D1B", inner: "ragged", ragged: true, noCap: true, glowRgb: "68, 255, 122" };
    case "bellatrix":
      return { main: "#1B141F", hi: "#34283D", shade: "#09060B", trim: "#BAB0CC", trimHi: "#ECE6F6", cuff: "#241B2A", inner: "corset", ragged: true, noCap: true, glowRgb: "194, 126, 255" };
    case "umbridge":
      return { main: "#F29CB8", hi: "#FFC2D6", shade: "#C46384", trim: "#FFF4F8", trimHi: "#FFFFFF", cuff: "#F7AEC6", inner: "cardigan", noCape: true, cap: "#B42246", pom: "#FFD8E6", glowRgb: "255, 114, 156" };

    // --- RAVENCLAW ---
    case "luna":
      return { main: "#214078", hi: "#3862AE", shade: "#102246", trim: "#DCA658", trimHi: "#FFE4A6", cuff: "#2B5091", inner: "uniform", tieA: "#1D4A92", tieB: "#DDA658", scarf: true, cap: "#1E4A8E", pom: "#E8B666", glowRgb: "148, 216, 255" };
    case "ravenclawScholar":
      return { main: "#193872", hi: "#2C59A8", shade: "#0B1D42", trim: "#E2B264", trimHi: "#FFF0B8", cuff: "#22488E", inner: "uniform", tieA: "#1D4A92", tieB: "#DDA658", scarf: true, cap: "#1A4286", pom: "#F2CE84", glowRgb: "162, 226, 255" };
    case "lockhart":
      return { main: "#E8AA50", hi: "#FFD280", shade: "#A86C20", trim: "#FFF6CC", trimHi: "#FFFFFF", cuff: "#F2BD68", inner: "vest", underCol: "#C4842E", noCap: true, cap: "#D89A42", pom: "#FFF6CC", glowRgb: "255, 238, 146" };
    case "cho":
      return { main: "#1E4486", hi: "#3468BE", shade: "#0F244D", trim: "#DCA85C", trimHi: "#FFE6AC", cuff: "#2754A2", inner: "uniform", tieA: "#1D4A92", tieB: "#DDA658", scarf: true, cap: "#1E4A8E", pom: "#E6B86C", glowRgb: "184, 232, 255" };
    case "helena":
      return { main: "rgba(186, 226, 254, 0.72)", hi: "rgba(232, 248, 255, 0.85)", shade: "rgba(108, 162, 214, 0.56)", trim: "#F0F9FF", trimHi: "#FFFFFF", cuff: "rgba(196, 232, 255, 0.68)", inner: "ghost", ghost: true, noCap: true, glowRgb: "194, 238, 255" };
    case "flitwick":
      return { main: "#19325E", hi: "#2B5090", shade: "#0C1B36", trim: "#E2B060", trimHi: "#FFECA8", cuff: "#224075", inner: "vest", underCol: "#112242", cap: "#1A3B74", pom: "#ECC072", glowRgb: "166, 220, 255" };
    case "trelawney":
      return { main: "#523A68", hi: "#785796", shade: "#291B36", trim: "#E4B86A", trimHi: "#FFF0B4", cuff: "#64487D", inner: "vest", underCol: "#3A274C", cap: "#4E3862", pom: "#F0CA7A", glowRgb: "202, 178, 255" };

    // --- HUFFLEPUFF ---
    case "newt":
      return { main: "#1F5E70", hi: "#33859B", shade: "#103540", trim: "#EAB422", trimHi: "#FFF0A2", cuff: "#297488", inner: "vest", underCol: "#B87836", cap: "#1F5D6E", pom: "#F2C446", glowRgb: "255, 218, 98" };
    case "cedric":
      return { main: "#2B241A", hi: "#463C2C", shade: "#14110C", trim: "#F2C034", trimHi: "#FFF2A8", cuff: "#362E21", inner: "uniform", tieA: "#EAB422", tieB: "#221C14", scarf: true, cap: "#EAB422", pom: "#241E16", glowRgb: "255, 224, 102" };
    case "niffler":
      return { main: "#242228", hi: "#3C3844", shade: "#100F14", trim: "#F4C648", trimHi: "#FFF4B2", cuff: null, inner: "niffler", noCap: true, noCape: true, glowRgb: "255, 222, 96" };
    case "sprout":
      return { main: "#5C4C30", hi: "#826D48", shade: "#332918", trim: "#88C85A", trimHi: "#D4F6AE", cuff: "#6E5B3A", inner: "vest", underCol: "#443620", cap: "#4C3E26", pom: "#8ED062", glowRgb: "172, 238, 112" };
    case "fatFriar":
      return { main: "rgba(250, 226, 154, 0.72)", hi: "rgba(255, 246, 206, 0.86)", shade: "rgba(182, 142, 64, 0.56)", trim: "#FFF8D4", trimHi: "#FFFFFF", cuff: "rgba(252, 230, 166, 0.68)", inner: "ghost", ghost: true, noCap: true, glowRgb: "255, 234, 138" };
    case "tonks":
      return { main: "#24222C", hi: "#3D3A4A", shade: "#0F0E14", trim: "#DCE0EC", trimHi: "#FFFFFF", cuff: "#302E3B", inner: "leather", noCap: true, noCape: true, glowRgb: "240, 102, 214" };
    default:
      return { main: "#231B22", hi: "#3B2E3A", shade: "#110D10", trim: "#EAB422", trimHi: "#FFF0A8", cuff: "#2A2126", inner: "uniform", tieA: "#9C1C24", tieB: "#F2C448", scarf: true, cap: "#241E17", pom: "#EAB422", glowRgb: "255, 214, 96" };
  }
}

function getWizardPropPalette() {
  const c = _ensureNoriSurfCache();
  if (c.wizardPal) return c.wizardPal;
  const th = c.theme || "light";
  const isMid = th === "midnight";
  const isEme = th === "emerald";
  const isDark = th === "dark";
  const isHuff = !isMid && !isEme && !isDark;
  c.wizardPal = {
    isMid,
    isEme,
    isDark,
    isHuff,
    scarfA: isEme ? "#146B40" : isMid ? "#1D4A92" : isHuff ? "#EAB422" : "#981C24",
    scarfB: isEme ? "#DCECF2" : isMid ? "#DDA658" : isHuff ? "#231D16" : "#F2C448",
    hatFill: isEme ? "#122E21" : isMid ? "#162745" : isHuff ? "#29221A" : "#301417",
    hatHi: isEme ? "#24523D" : isMid ? "#284476" : isHuff ? "#473A2B" : "#542228",
    hatShade: isEme ? "#07120D" : isMid ? "#0A1324" : isHuff ? "#14100C" : "#18080A",
    hatBand: isEme ? "#1B7E4C" : isMid ? "#D4A052" : isHuff ? "#EAB422" : "#A62028",
    gold: isEme ? "#CFE3EA" : isMid ? "#DCAE66" : isHuff ? "#ECB828" : "#F0C44C",
    goldHi: isEme ? "#F6FDFF" : isMid ? "#FFF4D6" : isHuff ? "#FFF8CC" : "#FFF8D0",
    goldDark: isEme ? "#62828C" : isMid ? "#8A6326" : isHuff ? "#966B0A" : "#946416",
    wax: isEme ? "#166E43" : isMid ? "#26529A" : isHuff ? "#2A231A" : "#B42028",
    waxHi: isEme ? "#42C280" : isMid ? "#6898EA" : isHuff ? "#5A4D38" : "#EE5258",
    parchment: isEme ? "#E6F2EC" : isMid ? "#EDE4CE" : "#FAF0D0",
    parchmentMid: isEme ? "#C8DDD2" : isMid ? "#D5C5A3" : "#E5D09D",
    parchmentEdge: isEme ? "#88AC9A" : isMid ? "#A89674" : "#B8924C",
    inkSepia: isEme ? "#173226" : isMid ? "#222E46" : "#3E2A19",
    magic: isEme ? "#9CF4C8" : isMid ? "#BCE2FF" : isHuff ? "#FFE676" : "#FFDC70",
    magicRgb: isEme ? "128, 240, 184" : isMid ? "178, 222, 255" : isHuff ? "255, 216, 78" : "255, 204, 92",
    lumos: isEme ? "#EBFFF5" : isMid ? "#ECF7FF" : "#FFF9D8",
    wand: isEme ? "#2B3832" : isMid ? "#4A3224" : "#5D371F",
    wandHi: isEme ? "#5D756A" : isMid ? "#886248" : "#9A6642",
    cauldron: isEme ? "#16241E" : isMid ? "#1C2432" : "#252120",
    cauldronHi: isEme ? "#38594A" : isMid ? "#435570" : "#544A45",
    pouch: isEme ? "#195237" : isMid ? "#273C62" : isHuff ? "#423728" : "#821E24",
    pouchDark: isEme ? "#0B291B" : isMid ? "#131F36" : isHuff ? "#1F1912" : "#4A0E12",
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
// LÕI VFX PHÉP THUẬT ĐA LỚP SẮC NÉT (DẸP SẠCH CỤC TRÒN MỜ BỆT!)
// 4 lớp rõ nét: (1) Quầng sáng mảnh gọn · (2) Vòng cổ ngữ xoay · (3) Dải tia năng lượng uốn · (4) Sao 4 cánh trắng + hạt bay
// =========================================================================
function _drawWizardMagicVfx(ctx, x, y, rgb, clock = 0, opts = null) {
  const scale = (opts && opts.scale) || 1.0;
  const alert = Boolean(opts && opts.alert);
  const style = (opts && opts.style) || "spell"; // "spell" | "phoenix" | "lightning" | "smoke" | "sparkle" | "music"
  const pulse = 0.80 + 0.20 * Math.sin(clock * (alert ? 13.0 : 5.4));
  const rBase = (alert ? 4.8 : 3.6) * scale;

  ctx.save();
  ctx.translate(x, y);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // 1. Quầng sáng lõi gọn (nhẹ, không đục mờ nền!)
  const haloR = rBase * 1.65;
  const hg = ctx.createRadialGradient(0, 0, 0.2, 0, 0, haloR);
  hg.addColorStop(0, "rgba(255, 255, 248, 0.86)");
  hg.addColorStop(0.35, `rgba(${rgb}, ${(0.46 * pulse).toFixed(3)})`);
  hg.addColorStop(1, `rgba(${rgb}, 0)`);
  ctx.fillStyle = hg;
  ctx.beginPath();
  ctx.arc(0, 0, haloR, 0, Math.PI * 2);
  ctx.fill();

  // 2. Vòng cổ ngữ mini xoay sắc nét (hoặc tia điện zig-zag / khói xoắn)
  if (style === "lightning") {
    const jitter = Math.sin(clock * 28) * 1.1;
    ctx.strokeStyle = `rgba(${rgb}, 0.92)`;
    ctx.lineWidth = 0.88 * scale;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-2.0 * scale + jitter, -2.4 * scale);
    ctx.lineTo(0.8 * scale, -4.0 * scale);
    ctx.lineTo(-1.2 * scale - jitter * 0.6, -6.2 * scale);
    ctx.moveTo(0, 0);
    ctx.lineTo(2.4 * scale - jitter * 0.7, -1.8 * scale);
    ctx.lineTo(1.2 * scale, -3.6 * scale);
    ctx.stroke();
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 0.45 * scale;
    ctx.stroke();
  } else if (style === "smoke") {
    for (let k = 0; k < 2; k++) {
      const p = ((clock * 1.15) + k * 0.5) % 1;
      const al = Math.sin(p * Math.PI) * 0.78;
      if (al < 0.05) continue;
      const sx = Math.sin(clock * 4.5 + k * 2.4) * 1.9 * scale;
      const sy = -p * 7.2 * scale;
      ctx.strokeStyle = `rgba(${rgb}, ${al.toFixed(2)})`;
      ctx.lineWidth = 0.9 * scale;
      ctx.beginPath();
      ctx.arc(sx, sy, (0.95 + p * 1.1) * scale, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else {
    // Vòng cổ ngữ mảnh xoay quanh đầu đũa
    ctx.save();
    ctx.rotate(clock * (alert ? 3.2 : 1.6));
    ctx.strokeStyle = `rgba(${rgb}, ${(0.76 * pulse).toFixed(2)})`;
    ctx.lineWidth = 0.68 * scale;
    ctx.setLineDash([1.6 * scale, 1.8 * scale]);
    ctx.beginPath();
    ctx.arc(0, 0, rBase * 0.88, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // 2 dải tia phép cong mảnh uốn quanh trục
    const sw = clock * (alert ? 4.4 : 2.2);
    ctx.strokeStyle = `rgba(255, 255, 245, ${(0.74 * pulse).toFixed(2)})`;
    ctx.lineWidth = 0.62 * scale;
    ctx.beginPath();
    ctx.arc(0, 0, rBase * 0.56, sw, sw + Math.PI * 0.75);
    ctx.stroke();
    ctx.strokeStyle = `rgba(${rgb}, ${(0.82 * pulse).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(0, 0, rBase * 1.12, -sw + 1.0, -sw + 1.0 + Math.PI * 0.6);
    ctx.stroke();
  }

  // 3. Sao 4 cánh sắc nét lõi trắng ở chính tâm
  const sr = (alert ? 3.5 : 2.6) * scale * pulse;
  const srIn = sr * 0.22;
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.moveTo(0, -sr);
  ctx.quadraticCurveTo(srIn, -srIn, sr, 0);
  ctx.quadraticCurveTo(srIn, srIn, 0, sr);
  ctx.quadraticCurveTo(-srIn, srIn, -sr, 0);
  ctx.quadraticCurveTo(-srIn, -srIn, 0, -sr);
  ctx.closePath();
  ctx.fill();

  // 4. 3 hạt sáng nhỏ tách lớp bay lượn quanh đầu đũa
  const motes = style === "phoenix" ? 4 : 3;
  for (let m = 0; m < motes; m++) {
    const mp = ((clock * (style === "phoenix" ? 1.1 : 1.4)) + m / motes) % 1;
    const al = Math.sin(mp * Math.PI);
    if (al < 0.08) continue;
    const ang = m * 2.15 + clock * 1.8;
    const dist = (1.6 + mp * (alert ? 4.8 : 3.4)) * scale;
    const mx = Math.cos(ang) * dist;
    const my = style === "phoenix" ? (-mp * 6.8 * scale + Math.sin(ang) * 1.4) : (Math.sin(ang) * dist);
    ctx.fillStyle = m % 2 === 0 ? `rgba(255, 254, 232, ${(al * 0.95).toFixed(2)})` : `rgba(${rgb}, ${(al * 0.90).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(mx, my, (0.78 - mp * 0.32) * scale, 0, Math.PI * 2);
    ctx.fill();
  }

  if (style === "music" && alert) {
    ctx.fillStyle = "#FFE88A";
    ctx.font = `700 ${(6.8 * scale).toFixed(1)}px "Be Vietnam Pro", sans-serif`;
    ctx.fillText("♪", 2.4 * scale, -2.2 * scale - ((clock * 6) % 4));
  }

  ctx.restore();
}

// =========================================================================
// 2. LỚP 2 (ÁO CHOÀNG CHIBI 2.5D ULTRA: DÁNG ÁO CHOÀNG RỦ THẬT · VE ÁO LÓT MÀU NHÀ ·
//    SƠ MI + CÀ VẠT SỌC · KHĂN LEN GỌN MỀM + ĐUÔI RỦ · ĐẶC TẢ TỪNG VAI RÕ NÉT)
// =========================================================================
function drawNoriWizardScarf(ctx, rx, ry, faceShift, outlineCol, clock = 0, backView = false, wzChar = null, rig = null) {
  if (!isWizardSurface()) return;
  const role = resolveWizardOutfitRole(wzChar);
  const st = getWizardRoleStyle(role);
  const wp = getWizardPropPalette();
  const shift = backView ? 0 : Math.max(-rx * 0.24, Math.min(rx * 0.24, faceShift * 0.52));
  const faceDir = rig && typeof rig.faceDir === "number" ? rig.faceDir : (faceShift / 3.4);
  const moveMix = rig && typeof rig.moveMix === "number" ? rig.moveMix : 0;
  const gait = rig && typeof rig.gait === "number" ? rig.gait : 0;
  const vx = rig && typeof rig.vx === "number" ? rig.vx : 0;
  const dir = rig && typeof rig.dir === "number" ? rig.dir : (faceDir < -0.1 ? -1 : 1);
  const isSleeping = Boolean(rig && rig.isSleeping);
  const sway = Math.sin(clock * 4.6) * 0.55;
  const inertia = Math.max(-0.38, Math.min(0.38, -vx * 0.0012));

  // Tỉ lệ chuẩn chibi-anime: cổ ở -ry*0.70 (hai vai -ry*0.72, võng cổ -ry*0.62), tuyệt đối không che mắt/má/miệng!
  const yNeck = -ry * 0.70;
  const yShoulder = -ry * 0.72;
  const yThroat = -ry * 0.62;
  const yHem = isSleeping ? 0.45 : 0.85;
  const strokeMain = st.ghost ? st.trim : (role === "snape" || role === "voldemort" || role === "bellatrix" ? "#0A0C0B" : outlineCol);
  const liningCol = st.tieA || st.trim || wp.gold;

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // --- MẶT SAU (BACK VIEW) ---
  if (backView) {
    if (role !== "niffler") {
      const flare = st.noCape ? 0.45 : 1.15;
      const shX = rx * 1.03;
      const hemX = rx * 1.03 + flare;
      const swOut = st.noCape ? sway * 0.18 : sway * 0.48;
      const cg = ctx.createLinearGradient(-hemX, yShoulder, hemX, yHem + 1.4);
      cg.addColorStop(0, st.shade);
      cg.addColorStop(0.24, st.main);
      cg.addColorStop(0.50, st.hi || st.main);
      cg.addColorStop(0.76, st.main);
      cg.addColorStop(1, st.shade);
      ctx.fillStyle = cg;
      ctx.strokeStyle = strokeMain;
      ctx.lineWidth = st.ghost ? 1.0 : 1.18;
      ctx.beginPath();
      ctx.moveTo(-shX, yShoulder);
      ctx.quadraticCurveTo(0, yThroat, shX, yShoulder);
      ctx.quadraticCurveTo(hemX + 0.5 + swOut * 0.4, -ry * 0.28, hemX + swOut, yHem - 0.35);
      if (st.ragged) {
        ctx.lineTo(hemX * 0.52, yHem - 0.9);
        ctx.lineTo(hemX * 0.14, yHem + 1.25);
        ctx.lineTo(-hemX * 0.24, yHem - 0.8);
        ctx.lineTo(-hemX * 0.62, yHem + 1.1);
        ctx.lineTo(-hemX + swOut * 0.7, yHem - 0.45);
      } else if (st.ghost) {
        ctx.quadraticCurveTo(hemX * 0.48, yHem + 1.35, 0, yHem + 0.45);
        ctx.quadraticCurveTo(-hemX * 0.48, yHem + 1.35, -hemX + swOut * 0.7, yHem - 0.35);
      } else {
        ctx.quadraticCurveTo(hemX * 0.72, yHem + 0.75, 0, yHem + 0.85);
        ctx.quadraticCurveTo(-hemX * 0.72, yHem + 0.75, -hemX + swOut * 0.7, yHem - 0.35);
      }
      ctx.quadraticCurveTo(-hemX - 0.5 + swOut * 0.3, -ry * 0.28, -shX, yShoulder);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Viền cổ lót màu Nhà lấp ló sau gáy
      ctx.strokeStyle = liningCol;
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(-shX * 0.74, yShoulder + 0.55);
      ctx.quadraticCurveTo(0, yThroat + 0.95, shX * 0.74, yShoulder + 0.55);
      ctx.stroke();

      // Nếp gấp vải 3D sáng-tối sau lưng
      ctx.strokeStyle = st.ghost ? "rgba(255, 255, 255, 0.34)" : "rgba(0, 0, 0, 0.26)";
      ctx.lineWidth = 0.88;
      ctx.beginPath();
      ctx.moveTo(-rx * 0.38, yThroat + 1.2); ctx.quadraticCurveTo(-rx * 0.46, -ry * 0.16, -rx * 0.40, yHem - 0.2);
      ctx.moveTo(rx * 0.38, yThroat + 1.2); ctx.quadraticCurveTo(rx * 0.46, -ry * 0.16, rx * 0.40, yHem - 0.2);
      ctx.stroke();
      ctx.strokeStyle = st.ghost ? "rgba(255, 255, 255, 0.46)" : "rgba(255, 255, 255, 0.15)";
      ctx.lineWidth = 0.62;
      ctx.beginPath();
      ctx.moveTo(-rx * 0.31, yThroat + 1.4); ctx.quadraticCurveTo(-rx * 0.37, -ry * 0.16, -rx * 0.33, yHem - 0.25);
      ctx.moveTo(rx * 0.31, yThroat + 1.4); ctx.quadraticCurveTo(rx * 0.37, -ry * 0.16, rx * 0.33, yHem - 0.25);
      ctx.stroke();

      if (st.trim && !st.ragged && !st.noCape) {
        ctx.strokeStyle = st.trim;
        ctx.lineWidth = 0.92;
        ctx.beginPath();
        ctx.moveTo(-hemX * 0.86 + swOut * 0.45, yHem - 0.45);
        ctx.quadraticCurveTo(0, yHem + 0.55, hemX * 0.86 + swOut * 0.55, yHem - 0.45);
        ctx.stroke();
      }
      if (role === "dumbledore") {
        ctx.fillStyle = "#FFE89C";
        [[-4.4, -3.5, 1.15], [4.0, -2.5, 0.95], [0.0, -4.4, 1.25]].forEach(([sx, sy, sr]) => {
          ctx.beginPath();
          ctx.moveTo(sx, sy - sr); ctx.quadraticCurveTo(sx, sy, sx + sr, sy);
          ctx.quadraticCurveTo(sx, sy, sx, sy + sr); ctx.quadraticCurveTo(sx, sy, sx - sr, sy);
          ctx.closePath(); ctx.fill();
        });
      } else if (role === "hagrid") {
        ctx.strokeStyle = "#E8D2AE";
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(-shX * 0.9, yShoulder + 0.4); ctx.quadraticCurveTo(0, yThroat + 1.2, shX * 0.9, yShoulder + 0.4);
        ctx.stroke();
        ctx.strokeStyle = "#2A180D";
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(-hemX * 0.92, -1.6); ctx.quadraticCurveTo(0, -1.1, hemX * 0.92, -1.6); ctx.stroke();
      } else if (st.inner === "knit") {
        ctx.strokeStyle = st.trim;
        ctx.lineWidth = 1.15;
        ctx.beginPath(); ctx.moveTo(-hemX * 0.88, yHem - 0.4); ctx.quadraticCurveTo(0, yHem + 0.4, hemX * 0.88, yHem - 0.4); ctx.stroke();
      }
    }
    if (st.scarf || role === "newt") {
      // Vòng khăn sau gáy + đuôi khăn rủ có tua
      if (st.scarf) {
        ctx.fillStyle = wp.scarfA;
        ctx.strokeStyle = outlineCol;
        ctx.lineWidth = 0.95;
        ctx.beginPath();
        ctx.moveTo(-rx * 0.88, yShoulder - 0.2);
        ctx.quadraticCurveTo(0, yThroat + 0.7, rx * 0.88, yShoulder - 0.2);
        ctx.lineTo(rx * 0.84, yShoulder + 1.8);
        ctx.quadraticCurveTo(0, yThroat + 2.7, -rx * 0.84, yShoulder + 1.8);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
      }
      ctx.save();
      ctx.translate(4.8, yNeck + 1.5);
      ctx.rotate(0.14 + sway * 0.08);
      ctx.fillStyle = role === "newt" ? "#EAB422" : wp.scarfA;
      ctx.strokeStyle = outlineCol;
      ctx.lineWidth = 0.95;
      ctx.beginPath();
      ctx.moveTo(-1.8, -0.3); ctx.lineTo(2.0, -0.3);
      ctx.quadraticCurveTo(2.8, 2.2, 2.4, 5.2);
      ctx.lineTo(-1.4, 5.3);
      ctx.quadraticCurveTo(-1.1, 2.4, -1.8, -0.3);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = role === "newt" ? "#231D16" : wp.scarfB;
      ctx.fillRect(-1.2, 1.4, 3.4, 1.15);
      ctx.fillRect(-1.0, 3.4, 3.2, 0.95);
      ctx.stroke();
      ctx.strokeStyle = role === "newt" ? "#231D16" : wp.scarfB;
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      ctx.moveTo(-0.7, 5.3); ctx.lineTo(-0.9, 6.4);
      ctx.moveTo(0.6, 5.3); ctx.lineTo(0.7, 6.5);
      ctx.moveTo(1.8, 5.2); ctx.lineTo(2.1, 6.3);
      ctx.stroke();
      ctx.restore();
    }
    if (typeof _drawWizardBackItem === "function") {
      _drawWizardBackItem(ctx, role, rx, ry, outlineCol, clock, dir, 0, moveMix, gait, true);
    }
    ctx.restore();
    return;
  }

  // --- MẶT TRƯỚC ---
  const shX = rx * 1.02;
  const isClosedCoat = role === "snape" || role === "dobby" || role === "hagrid" || role === "voldemort" || role === "bellatrix" || role === "umbridge" || st.inner === "knit" || st.ghost;
  const flare = role === "hagrid" ? 1.45 : st.noCape ? 0.52 : 1.15;
  const hemX = shX + flare;
  const openTop = role === "snape" || role === "voldemort" ? rx * 0.14 : role === "bellatrix" ? rx * 0.22 : rx * 0.31;
  const openBot = role === "snape" || role === "voldemort" ? rx * 0.16 : role === "bellatrix" ? rx * 0.26 : rx * 0.37;

  // 1. NIFFLER: Túi bụng nhung đen nạm viền vàng đầy Galleon & đá quý 3D
  if (role === "niffler") {
    ctx.save();
    _wizardTraceBodyPath(ctx, rx, ry);
    ctx.clip();
    const pG = ctx.createLinearGradient(-rx * 0.58, -ry * 0.58, rx * 0.58, 0.8);
    pG.addColorStop(0, "#3D3746"); pG.addColorStop(0.5, "#211E27"); pG.addColorStop(1, "#0E0C12");
    ctx.fillStyle = pG;
    ctx.strokeStyle = "#F2C446";
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(-rx * 0.55 + shift * 0.5, -ry * 0.54);
    ctx.quadraticCurveTo(shift * 0.55, -ry * 0.30, rx * 0.55 + shift * 0.5, -ry * 0.54);
    ctx.lineTo(rx * 0.46 + shift * 0.5, 0.9);
    ctx.lineTo(-rx * 0.46 + shift * 0.5, 0.9);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    [[-3.7, -ry * 0.55, "#FFD858"], [0, -ry * 0.60, "#FFF4A8"], [3.7, -ry * 0.54, "#F0B42E"]].forEach(([gx, gy, col]) => {
      ctx.fillStyle = col;
      ctx.strokeStyle = "#7A4F0C";
      ctx.lineWidth = 0.65;
      ctx.beginPath(); ctx.arc(shift * 0.52 + gx, gy, 1.85, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath(); ctx.arc(shift * 0.52 + gx - 0.5, gy - 0.5, 0.45, 0, Math.PI * 2); ctx.fill();
    });
    ctx.fillStyle = "#5CE4FF";
    ctx.beginPath(); ctx.arc(shift * 0.52 - 1.8, -ry * 0.48, 1.05, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#FF4D6D";
    ctx.beginPath(); ctx.arc(shift * 0.52 + 1.9, -ry * 0.47, 0.95, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.restore();
    return;
  }

  // 2. LỚP LÓT TRONG CHỮ V (Sơ mi + Cà vạt sọc Nhà · Áo gile / Áo gấm · Áo thun Tonks)
  if (!isClosedCoat) {
    if (st.inner === "uniform") {
      // Cổ sơ mi trắng gọn thanh lịch từ yThroat xuống -0.1
      const shW = openBot * 0.96;
      ctx.fillStyle = "#F7F5EF";
      ctx.strokeStyle = "rgba(38, 30, 26, 0.36)";
      ctx.lineWidth = 0.68;
      ctx.beginPath();
      ctx.moveTo(shift - openTop * 1.05, yThroat - 0.2);
      ctx.lineTo(shift + openTop * 1.05, yThroat - 0.2);
      ctx.lineTo(shift * 0.6 + shW, yHem - 0.45);
      ctx.quadraticCurveTo(shift * 0.6, yHem + 0.15, shift * 0.6 - shW, yHem - 0.45);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      // Cà vạt sọc chéo 2 màu Nhà rõ nét & không bị khăn đè kín!
      const tx = shift * 0.82;
      const ty = yThroat + 0.35;
      const tieBot = yHem - 0.35;
      ctx.fillStyle = st.tieA || wp.scarfA;
      ctx.beginPath();
      ctx.moveTo(tx - 1.25, ty);
      ctx.lineTo(tx + 1.25, ty);
      ctx.lineTo(tx + 1.55, tieBot - 1.2);
      ctx.lineTo(tx, tieBot);
      ctx.lineTo(tx - 1.55, tieBot - 1.2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = st.tieB || wp.scarfB;
      ctx.lineWidth = 0.78;
      ctx.beginPath();
      ctx.moveTo(tx - 1.1, ty + 1.8); ctx.lineTo(tx + 1.1, ty + 2.5);
      ctx.moveTo(tx - 1.3, ty + 3.4); ctx.lineTo(tx + 1.25, ty + 4.1);
      ctx.moveTo(tx - 1.2, ty + 5.0); ctx.lineTo(tx + 0.9, ty + 5.6);
      ctx.stroke();
      ctx.strokeStyle = "rgba(18, 12, 14, 0.72)";
      ctx.lineWidth = 0.58;
      ctx.beginPath();
      ctx.moveTo(tx - 1.25, ty); ctx.lineTo(tx + 1.25, ty);
      ctx.lineTo(tx + 1.55, tieBot - 1.2); ctx.lineTo(tx, tieBot); ctx.lineTo(tx - 1.55, tieBot - 1.2);
      ctx.closePath();
      ctx.stroke();
    } else if (st.inner === "vest" && st.underCol) {
      // Sơ mi trắng nhỏ ở cổ (Newt, Flitwick, Lockhart) + Áo gile / gấm thêu
      if (role === "newt" || role === "flitwick" || role === "lockhart") {
        ctx.fillStyle = "#F8F6F0";
        ctx.beginPath();
        ctx.moveTo(shift - openTop * 0.95, yThroat - 0.2);
        ctx.lineTo(shift + openTop * 0.95, yThroat - 0.2);
        ctx.lineTo(shift, yThroat + 2.2);
        ctx.closePath();
        ctx.fill();
      }
      const vw = openBot * 1.02;
      const vG = ctx.createLinearGradient(shift - vw, yThroat, shift + vw, yHem);
      vG.addColorStop(0, st.underCol);
      vG.addColorStop(0.5, st.underCol);
      vG.addColorStop(1, st.shade);
      ctx.fillStyle = vG;
      ctx.beginPath();
      ctx.moveTo(shift - openTop * 1.05, yThroat + 0.4);
      ctx.lineTo(shift + openTop * 1.05, yThroat + 0.4);
      ctx.lineTo(shift * 0.6 + vw, yHem - 0.4);
      ctx.quadraticCurveTo(shift * 0.6, yHem + 0.2, shift * 0.6 - vw, yHem - 0.4);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = st.trim || wp.gold;
      ctx.lineWidth = 0.62;
      ctx.beginPath(); ctx.moveTo(shift * 0.75, yThroat + 1.8); ctx.lineTo(shift * 0.65, yHem - 0.2); ctx.stroke();
      ctx.fillStyle = st.trimHi || "#FFF2B2";
      [yThroat + 3.0, yThroat + 4.9].forEach((by) => {
        ctx.beginPath(); ctx.arc(shift * 0.72, by, 0.56, 0, Math.PI * 2); ctx.fill();
      });
    } else if (st.inner === "leather") {
      // Áo thun hồng magenta bên trong áo khoác da Tonks
      ctx.fillStyle = "#DC3C94";
      ctx.beginPath();
      ctx.moveTo(shift - openTop * 1.05, yThroat - 0.2);
      ctx.lineTo(shift + openTop * 1.05, yThroat - 0.2);
      ctx.lineTo(shift * 0.6 + openBot, yHem - 0.4);
      ctx.lineTo(shift * 0.6 - openBot, yHem - 0.4);
      ctx.closePath();
      ctx.fill();
    }
  }

  // 3. THÂN ÁO CHÍNH 3D RỦ BÊN NGOÀI (KHÔNG BỊ CẮT BẸP TRONG BLOB!)
  const bodyG = ctx.createLinearGradient(-hemX, yShoulder, hemX, yHem + 0.5);
  bodyG.addColorStop(0, st.shade);
  bodyG.addColorStop(0.22, st.main);
  bodyG.addColorStop(0.42, st.hi || st.main);
  bodyG.addColorStop(0.58, st.hi || st.main);
  bodyG.addColorStop(0.78, st.main);
  bodyG.addColorStop(1, st.shade);

  if (isClosedCoat) {
    const coatHemY = role === "tonks" ? 0.25 : yHem;
    ctx.fillStyle = bodyG;
    ctx.strokeStyle = strokeMain;
    ctx.lineWidth = st.ghost ? 0.98 : 1.16;
    ctx.beginPath();
    ctx.moveTo(-shX, yShoulder);
    ctx.quadraticCurveTo(-rx * 0.52 + shift * 0.45, yThroat + 0.1, shift, yThroat + 0.35);
    ctx.quadraticCurveTo(rx * 0.52 + shift * 0.45, yThroat + 0.1, shX, yShoulder);
    ctx.quadraticCurveTo(hemX + 0.45, -ry * 0.26, hemX, coatHemY - 0.5);
    if (st.ragged) {
      ctx.quadraticCurveTo(hemX, coatHemY + 0.1, hemX * 0.68, coatHemY + 0.45);
      ctx.lineTo(hemX * 0.36, coatHemY - 0.75);
      ctx.lineTo(shift * 0.4, coatHemY + 0.95);
      ctx.lineTo(-hemX * 0.36, coatHemY - 0.7);
      ctx.lineTo(-hemX * 0.68, coatHemY + 0.55);
      ctx.quadraticCurveTo(-hemX, coatHemY + 0.1, -hemX, coatHemY - 0.5);
    } else if (st.ghost) {
      ctx.quadraticCurveTo(hemX * 0.52, coatHemY + 1.1, 0, coatHemY + 0.3);
      ctx.quadraticCurveTo(-hemX * 0.52, coatHemY + 1.1, -hemX, coatHemY - 0.5);
    } else {
      ctx.quadraticCurveTo(hemX * 0.96, coatHemY + 0.55, hemX * 0.54, coatHemY + 0.55);
      ctx.quadraticCurveTo(0, coatHemY + 0.85, -hemX * 0.54, coatHemY + 0.55);
      ctx.quadraticCurveTo(-hemX * 0.96, coatHemY + 0.55, -hemX, coatHemY - 0.5);
    }
    ctx.quadraticCurveTo(-hemX - 0.45, -ry * 0.26, -shX, yShoulder);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // Hai vạt áo choàng mở chữ V rủ mềm có góc bo tròn tự nhiên
    ctx.fillStyle = bodyG;
    ctx.strokeStyle = strokeMain;
    ctx.lineWidth = 1.15;

    // Vạt trái
    ctx.beginPath();
    ctx.moveTo(-shX, yShoulder);
    ctx.quadraticCurveTo(-rx * 0.55 + shift * 0.45, yThroat, shift - openTop, yThroat + 0.2);
    ctx.quadraticCurveTo(-rx * 0.24 + shift * 0.58, -ry * 0.24, -openBot + shift * 0.58, yHem - 0.3);
    ctx.quadraticCurveTo(-openBot + shift * 0.58 - 0.5, yHem + 0.55, -openBot + shift * 0.58 - 2.0, yHem + 0.55);
    ctx.lineTo(-hemX + 1.6, yHem + 0.55);
    ctx.quadraticCurveTo(-hemX, yHem + 0.55, -hemX, yHem - 0.65);
    ctx.quadraticCurveTo(-hemX - 0.45, -ry * 0.26, -shX, yShoulder);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Vạt phải
    ctx.beginPath();
    ctx.moveTo(shX, yShoulder);
    ctx.quadraticCurveTo(rx * 0.55 + shift * 0.45, yThroat, shift + openTop, yThroat + 0.2);
    ctx.quadraticCurveTo(rx * 0.24 + shift * 0.58, -ry * 0.24, openBot + shift * 0.58, yHem - 0.3);
    ctx.quadraticCurveTo(openBot + shift * 0.58 + 0.5, yHem + 0.55, openBot + shift * 0.58 + 2.0, yHem + 0.55);
    ctx.lineTo(hemX - 1.6, yHem + 0.55);
    ctx.quadraticCurveTo(hemX, yHem + 0.55, hemX, yHem - 0.65);
    ctx.quadraticCurveTo(hemX + 0.45, -ry * 0.26, shX, yShoulder);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Nếp vải 3D dọc hông + viền sáng vai mềm
  ctx.strokeStyle = st.ghost ? "rgba(255, 255, 255, 0.36)" : "rgba(0, 0, 0, 0.25)";
  ctx.lineWidth = 0.88;
  ctx.beginPath();
  ctx.moveTo(-rx * 0.72 + shift * 0.25, yNeck + 1.2); ctx.quadraticCurveTo(-rx * 0.80 + shift * 0.2, -ry * 0.18, -rx * 0.75 + shift * 0.18, yHem - 0.35);
  ctx.moveTo(rx * 0.72 + shift * 0.25, yNeck + 1.2); ctx.quadraticCurveTo(rx * 0.80 + shift * 0.2, -ry * 0.18, rx * 0.75 + shift * 0.18, yHem - 0.35);
  ctx.stroke();
  ctx.strokeStyle = st.ghost ? "rgba(255, 255, 255, 0.50)" : "rgba(255, 255, 255, 0.15)";
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  ctx.moveTo(-rx * 0.64 + shift * 0.25, yNeck + 1.3); ctx.quadraticCurveTo(-rx * 0.71 + shift * 0.2, -ry * 0.18, -rx * 0.66 + shift * 0.18, yHem - 0.4);
  ctx.moveTo(rx * 0.64 + shift * 0.25, yNeck + 1.3); ctx.quadraticCurveTo(rx * 0.71 + shift * 0.2, -ry * 0.18, rx * 0.66 + shift * 0.18, yHem - 0.4);
  ctx.stroke();

  // 4. VE ÁO BẺ 3D + VIỀN LỤA LÓT MÀU NHÀ
  if (!isClosedCoat) {
    [-1, 1].forEach((sd) => {
      const lxInTop = shift + sd * openTop;
      const lxOut = shift * 0.6 + sd * (rx * 0.56);
      const lxInBot = shift * 0.58 + sd * openBot;
      const lxLapBot = shift * 0.58 + sd * (openBot * 1.18);

      // Mảng lụa lót màu Nhà lấp ló dọc mép ve áo
      ctx.strokeStyle = liningCol;
      ctx.lineWidth = 1.35;
      ctx.beginPath();
      ctx.moveTo(lxInTop, yThroat + 0.35);
      ctx.quadraticCurveTo(shift * 0.58 + sd * (openBot * 0.92), -ry * 0.22, lxInBot, yHem - 0.2);
      ctx.stroke();

      // Ve áo bẻ 3D có bóng đổ mềm + đường gân nổi
      ctx.fillStyle = "rgba(0, 0, 0, 0.24)";
      ctx.beginPath();
      ctx.moveTo(lxInTop, yThroat + 0.7);
      ctx.lineTo(lxOut + sd * 0.5, yThroat + 2.2);
      ctx.lineTo(lxLapBot + sd * 0.5, yHem - 0.4);
      ctx.lineTo(lxInBot, yHem - 0.4);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = st.hi || st.main;
      ctx.strokeStyle = strokeMain;
      ctx.lineWidth = 0.78;
      ctx.beginPath();
      ctx.moveTo(lxInTop, yThroat + 0.25);
      ctx.lineTo(lxOut, yThroat + 1.55);
      ctx.lineTo(lxLapBot, yHem - 0.55);
      ctx.lineTo(lxInBot, yHem - 0.35);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });

    // Chấm huy hiệu Hogwarts / khóa vàng nhỏ gọn bên ngực trái cho học sinh đồng phục
    if (st.inner === "uniform") {
      const crestX = shift * 0.5 - rx * 0.54;
      const crestY = -2.35;
      ctx.fillStyle = st.trimHi || wp.gold;
      ctx.strokeStyle = outlineCol;
      ctx.lineWidth = 0.55;
      ctx.beginPath(); ctx.arc(crestX, crestY, 1.05, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = liningCol;
      ctx.beginPath(); ctx.arc(crestX, crestY, 0.52, 0, Math.PI * 2); ctx.fill();
    }
  }

  // 5. CHI TIẾT ĐẶC THÙ TỪNG VAI (RÕ NÉT, KHÔNG CHỒNG LẤN)
  if (st.inner === "knit") {
    // Áo len Weasley: gân đan ngang + bo cổ/gấu vàng cam + chữ R / W nổi rõ trên ngực
    ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
    ctx.lineWidth = 0.62;
    for (let ky = yThroat + 1.6; ky < yHem - 0.9; ky += 1.9) {
      ctx.beginPath();
      ctx.moveTo(-rx * 0.96, ky); ctx.quadraticCurveTo(shift * 0.5, ky + 0.6, rx * 0.96, ky);
      ctx.stroke();
    }
    ctx.strokeStyle = st.trim;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(-rx * 0.78 + shift * 0.3, yThroat + 0.4);
    ctx.quadraticCurveTo(shift, yThroat + 1.5, rx * 0.78 + shift * 0.3, yThroat + 0.4);
    ctx.moveTo(-hemX * 0.88, yHem - 0.15);
    ctx.quadraticCurveTo(0, yHem + 0.45, hemX * 0.88, yHem - 0.15);
    ctx.stroke();

    const ch = st.knitLetter || "W";
    const cxL = role === "weasley" ? shift * 0.6 - rx * 0.18 : shift * 0.65;
    const cyL = role === "weasley" ? -1.35 : -2.1;
    ctx.font = '800 5.6px "Be Vietnam Pro", sans-serif';
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(20, 10, 22, 0.72)";
    ctx.fillText(ch, cxL + 0.42, cyL + 0.45);
    ctx.fillStyle = "#FFE67A";
    ctx.fillText(ch, cxL, cyL);
  } else if (role === "dumbledore") {
    // Cổ choàng nhung viền gấm vàng + sao 4 cánh thêu 2 vạt ngoài (tránh vùng râu trắng ở giữa!)
    ctx.strokeStyle = "#F5CE58";
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(-shX * 0.88, yShoulder + 0.55);
    ctx.quadraticCurveTo(-rx * 0.52, yThroat + 1.2, -openBot - 1.2, yHem + 0.15);
    ctx.moveTo(shX * 0.88, yShoulder + 0.55);
    ctx.quadraticCurveTo(rx * 0.52, yThroat + 1.2, openBot + 1.2, yHem + 0.15);
    ctx.moveTo(-hemX * 0.88, yHem + 0.05);
    ctx.lineTo(-openBot - 1.2, yHem + 0.05);
    ctx.moveTo(openBot + 1.2, yHem + 0.05);
    ctx.lineTo(hemX * 0.88, yHem + 0.05);
    ctx.stroke();
    ctx.fillStyle = "#FFF2AA";
    [[-rx * 0.68, -3.5, 1.1], [rx * 0.68, -3.5, 1.1], [-rx * 0.80, -1.2, 0.85], [rx * 0.80, -1.2, 0.85]].forEach(([sx, sy, sr]) => {
      const x0 = shift * 0.35 + sx;
      ctx.beginPath();
      ctx.moveTo(x0, sy - sr); ctx.quadraticCurveTo(x0, sy, x0 + sr, sy);
      ctx.quadraticCurveTo(x0, sy, x0, sy + sr); ctx.quadraticCurveTo(x0, sy, x0 - sr, sy);
      ctx.closePath(); ctx.fill();
    });
  } else if (role === "snape") {
    // Hàng cúc bạc dọc thân áo thầy Độc Dược + nếp gấp vạt trước
    ctx.strokeStyle = "rgba(184, 212, 220, 0.38)";
    ctx.lineWidth = 0.72;
    ctx.beginPath(); ctx.moveTo(shift * 0.6, yThroat + 1.2); ctx.lineTo(shift * 0.5, yHem + 0.3); ctx.stroke();
    ctx.fillStyle = "#DCEEF4";
    ctx.strokeStyle = "#060808";
    ctx.lineWidth = 0.5;
    [-3.7, -1.9, -0.1].forEach((by) => {
      ctx.beginPath(); ctx.arc(shift * 0.55, by, 0.68, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    });
  } else if (role === "hagrid") {
    // Cổ lông cừu kem dày bồng bềnh + thắt lưng da & khóa đồng thau sáng
    const furPts = [-0.88, -0.58, -0.28, 0.28, 0.58, 0.88];
    ctx.fillStyle = "#E8D3B2";
    ctx.strokeStyle = "#6E4A2C";
    ctx.lineWidth = 0.75;
    furPts.forEach((f) => {
      ctx.beginPath();
      ctx.ellipse(shift * 0.35 + f * rx * 0.92, yThroat + 0.35 + (1 - Math.abs(f)) * 0.8, 2.75, 1.55, f * 0.18, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    });
    // Thắt lưng da nâu sẫm + khóa đồng thau
    ctx.fillStyle = "#2A180D";
    ctx.strokeStyle = "#120A05";
    ctx.lineWidth = 0.65;
    ctx.beginPath();
    ctx.moveTo(-hemX * 0.97, -2.1);
    ctx.quadraticCurveTo(shift * 0.5, -1.4, hemX * 0.97, -2.1);
    ctx.lineTo(hemX * 0.98, -0.75);
    ctx.quadraticCurveTo(shift * 0.5, -0.05, -hemX * 0.98, -0.75);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#F4CA58";
    ctx.strokeStyle = "#5A3A0A";
    ctx.lineWidth = 0.65;
    ctx.beginPath(); ctx.roundRect(shift * 0.5 - 1.85, -1.95, 3.7, 2.1, 0.45); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#2A180D";
    ctx.fillRect(shift * 0.5 - 0.75, -1.4, 1.5, 1.0);
  } else if (role === "dobby") {
    // Áo vỏ gối vải bố: nút buộc lệch 1 bên vai + nếp rủ chéo + đường khâu gấu áo
    ctx.strokeStyle = "rgba(128, 112, 82, 0.58)";
    ctx.lineWidth = 0.78;
    ctx.beginPath();
    ctx.moveTo(-rx * 0.55, yThroat + 0.5); ctx.quadraticCurveTo(shift * 0.4, yThroat + 2.8, rx * 0.65, yThroat + 1.6);
    ctx.moveTo(-rx * 0.65, -2.4); ctx.quadraticCurveTo(shift * 0.3, -0.8, rx * 0.55, -2.1);
    ctx.stroke();
    // Nút thắt vai vải bố bên trái
    ctx.fillStyle = "#FAF5E6";
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 0.85;
    ctx.beginPath(); ctx.ellipse(-rx * 0.56, yShoulder + 0.1, 2.1, 1.25, -0.25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-rx * 0.64, yShoulder - 0.6); ctx.lineTo(-rx * 0.82, yShoulder - 2.0);
    ctx.moveTo(-rx * 0.46, yShoulder - 0.7); ctx.lineTo(-rx * 0.34, yShoulder - 2.1);
    ctx.stroke();
    // Đường chỉ khâu thô ở gấu áo
    ctx.strokeStyle = "#8C7A58";
    ctx.lineWidth = 0.75;
    ctx.setLineDash([1.6, 1.3]);
    ctx.beginPath(); ctx.moveTo(-hemX * 0.88, yHem - 0.1); ctx.quadraticCurveTo(0, yHem + 0.45, hemX * 0.88, yHem - 0.1); ctx.stroke();
    ctx.setLineDash([]);
  } else if (role === "voldemort") {
    // Viền sáng xanh ngọc Hắc Ám dọc khe cổ chữ V + cổ dựng ma mị
    ctx.strokeStyle = "#32EC80";
    ctx.lineWidth = 0.95;
    ctx.beginPath();
    ctx.moveTo(shift - 1.6, yThroat + 0.4); ctx.lineTo(shift * 0.65, -2.0); ctx.lineTo(shift + 1.6, yThroat + 0.4);
    ctx.stroke();
  } else if (role === "bellatrix") {
    // Dây đan chéo corset bạc sắc nét + ren tối ở vai
    ctx.strokeStyle = "#D4CCE4";
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(shift - 2.1, yThroat + 1.4); ctx.lineTo(shift + 2.1, yThroat + 3.0);
    ctx.moveTo(shift + 2.1, yThroat + 1.4); ctx.lineTo(shift - 2.1, yThroat + 3.0);
    ctx.moveTo(shift - 2.0, yThroat + 3.2); ctx.lineTo(shift + 2.0, yThroat + 4.8);
    ctx.moveTo(shift + 2.0, yThroat + 3.2); ctx.lineTo(shift - 2.0, yThroat + 4.8);
    ctx.stroke();
    ctx.strokeStyle = "rgba(218, 206, 238, 0.55)";
    ctx.lineWidth = 0.72;
    ctx.setLineDash([1.2, 1.2]);
    ctx.beginPath(); ctx.moveTo(-shX * 0.88, yShoulder + 0.7); ctx.quadraticCurveTo(shift, yThroat + 1.3, shX * 0.88, yShoulder + 0.7); ctx.stroke();
    ctx.setLineDash([]);
  } else if (role === "helena" || role === "fatFriar") {
    // Cổ xếp nếp trung cổ (neck ruff) lấp lánh của hồn ma + dây thắt lưng tu sĩ (Fat Friar)
    ctx.strokeStyle = st.trim;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    for (let i = -3; i <= 3; i++) {
      const rx0 = shift * 0.5 + i * 2.1;
      const ry0 = yThroat + 0.65 + (1 - Math.abs(i) / 4) * 0.5;
      ctx.moveTo(rx0 - 0.9, ry0);
      ctx.quadraticCurveTo(rx0, ry0 + 1.25, rx0 + 0.9, ry0);
    }
    ctx.stroke();
    if (role === "fatFriar") {
      ctx.strokeStyle = "#FFF4C4";
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(-hemX * 0.85, -1.6); ctx.quadraticCurveTo(shift * 0.5, -0.7, hemX * 0.85, -1.6); ctx.stroke();
    }
  } else if (role === "tonks") {
    // Cổ áo khoác da bẻ bất đối xứng + khóa kéo bạc chéo + đinh tán kim loại
    ctx.strokeStyle = "#DCE2EE";
    ctx.lineWidth = 0.95;
    ctx.beginPath();
    ctx.moveTo(shift - 3.0, yThroat + 0.3); ctx.lineTo(shift - 1.2, -0.4);
    ctx.moveTo(shift + 3.0, yThroat + 0.3); ctx.lineTo(shift + 5.0, yThroat + 1.5); ctx.lineTo(shift + 1.6, -0.4);
    ctx.stroke();
    ctx.fillStyle = "#F0F4FC";
    [[-4.2, yThroat + 0.8], [4.2, yThroat + 0.8]].forEach(([sx, sy]) => {
      ctx.beginPath(); ctx.arc(sx, sy, 0.72, 0, Math.PI * 2); ctx.fill();
    });
  } else if (role === "umbridge") {
    // Áo len hồng phấn có cổ Peter-Pan ren trắng & hàng cúc ngọc trai
    ctx.fillStyle = "#FFF6FA";
    ctx.strokeStyle = "#C46384";
    ctx.lineWidth = 0.72;
    ctx.beginPath();
    ctx.ellipse(shift - 2.3, yThroat + 0.9, 2.5, 1.1, 0.18, 0, Math.PI * 2);
    ctx.ellipse(shift + 2.3, yThroat + 0.9, 2.5, 1.1, -0.18, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#FFFFFF";
    [-3.1, -1.3].forEach((py) => {
      ctx.beginPath(); ctx.arc(shift * 0.6, py, 0.7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    });
  } else if (role === "slughorn") {
    // Dây đồng hồ quả quýt vàng uốn cong qua áo gile + cúc vàng
    ctx.strokeStyle = "#F6D468";
    ctx.lineWidth = 0.92;
    ctx.beginPath();
    ctx.moveTo(shift * 0.6 - 3.6, -2.5);
    ctx.quadraticCurveTo(shift * 0.6, -0.8, shift * 0.6 + 3.6, -2.5);
    ctx.stroke();
    ctx.fillStyle = "#F4CE6A";
    ctx.beginPath(); ctx.arc(shift - 3.2, -2.6, 0.82, 0, Math.PI * 2); ctx.arc(shift + 3.2, -2.6, 0.82, 0, Math.PI * 2); ctx.fill();
  } else if (role === "sprout") {
    // Tạp dề làm vườn vải canvas kem + dây đeo vai + túi nhỏ có mầm cây
    ctx.fillStyle = "#D4C29A";
    ctx.strokeStyle = "#6E5A38";
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.roundRect(shift * 0.55 - 4.4, -3.5, 8.8, 3.8, 0.8);
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "#B8A274";
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(-rx * 0.58, yShoulder + 0.3); ctx.lineTo(shift * 0.55 - 3.2, -3.4);
    ctx.moveTo(rx * 0.58, yShoulder + 0.3); ctx.lineTo(shift * 0.55 + 3.2, -3.4);
    ctx.stroke();
    ctx.fillStyle = "#76C850";
    ctx.beginPath(); ctx.ellipse(shift * 0.55 + 2.0, -3.8, 0.9, 1.3, 0.3, 0, Math.PI * 2); ctx.fill();
  } else if (role === "trelawney") {
    // Khăn choàng bohemian thêu chỉ vàng có tua rua rủ ngang vai
    ctx.strokeStyle = "#ECC06A";
    ctx.lineWidth = 0.95;
    ctx.beginPath();
    ctx.moveTo(-rx * 0.92, yNeck + 0.8);
    ctx.quadraticCurveTo(shift, yNeck + 3.5, rx * 0.92, yNeck + 0.8);
    ctx.stroke();
    ctx.setLineDash([1.1, 1.3]);
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.moveTo(-rx * 0.85, yNeck + 1.9);
    ctx.quadraticCurveTo(shift, yNeck + 4.4, rx * 0.85, yNeck + 1.9);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Cổ áo dựng 2 lớp của Snape & Voldemort
  if (st.highCollar || role === "voldemort") {
    [-1, 1].forEach((sd) => {
      const cx0 = sd * rx * 0.86 + shift * 0.25;
      ctx.fillStyle = role === "voldemort" ? "#16201D" : "#17201E";
      ctx.strokeStyle = "#060908";
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(cx0 - sd * 2.0, yNeck + 0.8);
      ctx.lineTo(cx0 + sd * 2.4, yNeck - 3.6);
      ctx.lineTo(cx0 + sd * 0.5, yNeck + 1.5);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = role === "voldemort" ? "#68F4A8" : "#CBE4EC";
      ctx.lineWidth = 0.65;
      ctx.beginPath(); ctx.moveTo(cx0 + sd * 2.1, yNeck - 3.2); ctx.lineTo(cx0 + sd * 0.4, yNeck + 1.1); ctx.stroke();
    });
  }

  // 6. KHĂN QUÀNG HOGWARTS GỌN MỀM (~2.2px ĐỂ CHỪA SƠ MI/CÀ VẠT/VE ÁO RÕ NÉT BÊN DƯỚI!)
  if (st.scarf) {
    const xHalf = rx * 0.90;
    const sTop = yShoulder - 0.15;
    const sMidTop = yThroat + 0.35;
    const sThick = 2.25;

    ctx.strokeStyle = "rgba(0, 0, 0, 0.24)";
    ctx.lineWidth = 1.65;
    ctx.beginPath();
    ctx.moveTo(-xHalf * 0.90, sTop + sThick + 0.4);
    ctx.quadraticCurveTo(shift * 0.6, sMidTop + sThick + 0.8, xHalf * 0.90, sTop + sThick + 0.4);
    ctx.stroke();

    const traceScarfBand = () => {
      ctx.beginPath();
      ctx.moveTo(-xHalf, sTop);
      ctx.quadraticCurveTo(shift * 0.6, sMidTop, xHalf, sTop);
      ctx.quadraticCurveTo(xHalf * 1.02, sTop + sThick * 0.55, xHalf * 0.95, sTop + sThick);
      ctx.quadraticCurveTo(shift * 0.6, sMidTop + sThick, -xHalf * 0.95, sTop + sThick);
      ctx.quadraticCurveTo(-xHalf * 1.02, sTop + sThick * 0.55, -xHalf, sTop);
      ctx.closePath();
    };

    ctx.save();
    traceScarfBand();
    ctx.fillStyle = wp.scarfA;
    ctx.fill();

    ctx.save();
    ctx.clip();
    ctx.fillStyle = wp.scarfB;
    const bandT = [0.16, 0.36, 0.58, 0.78];
    const dtH = 0.046;
    const qx = (t, x0, x1, x2) => (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * x1 + t * t * x2;
    const qy = (t, y0, y1, y2) => (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * y1 + t * t * y2;
    for (let i = 0; i < bandT.length; i++) {
      const t1 = bandT[i] - dtH, t2 = bandT[i] + dtH;
      ctx.beginPath();
      ctx.moveTo(qx(t1, -xHalf, shift * 0.6, xHalf), qy(t1, sTop, sMidTop, sTop));
      ctx.lineTo(qx(t2, -xHalf, shift * 0.6, xHalf), qy(t2, sTop, sMidTop, sTop));
      ctx.lineTo(qx(t2, -xHalf * 0.95, shift * 0.6, xHalf * 0.95), qy(t2, sTop + sThick, sMidTop + sThick, sTop + sThick));
      ctx.lineTo(qx(t1, -xHalf * 0.95, shift * 0.6, xHalf * 0.95), qy(t1, sTop + sThick, sMidTop + sThick, sTop + sThick));
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    traceScarfBand();
    const shG = ctx.createLinearGradient(-xHalf, sTop, xHalf, sMidTop + sThick);
    shG.addColorStop(0, "rgba(0,0,0,0.30)");
    shG.addColorStop(0.28, "rgba(255,255,255,0.16)");
    shG.addColorStop(0.72, "rgba(255,255,255,0.14)");
    shG.addColorStop(1, "rgba(0,0,0,0.30)");
    ctx.fillStyle = shG;
    ctx.fill();
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 0.95;
    ctx.stroke();
    ctx.restore();

    // Đuôi khăn rủ lệch sang bên phải gọn gàng + 3 tua len
    ctx.save();
    ctx.translate(shift * 0.52 + rx * 0.36, sMidTop + 1.3);
    ctx.rotate(0.08 + sway * 0.08 + inertia);
    ctx.fillStyle = wp.scarfA;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-1.6, -0.2);
    ctx.lineTo(1.75, -0.2);
    ctx.bezierCurveTo(2.5, 1.6, 1.7, 3.2, 2.35, 4.7);
    ctx.lineTo(-1.1, 4.85);
    ctx.bezierCurveTo(-1.6, 3.3, -0.85, 1.7, -1.6, -0.2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = wp.scarfB;
    ctx.fillRect(-1.05, 1.25, 3.0, 0.95);
    ctx.fillRect(-0.9, 3.1, 2.9, 0.85);
    ctx.stroke();
    ctx.fillStyle = wp.scarfA;
    ctx.beginPath(); ctx.ellipse(0.05, -0.1, 2.0, 1.05, 0.08, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = wp.scarfB;
    ctx.lineWidth = 0.78;
    ctx.beginPath();
    ctx.moveTo(-0.6, 4.85); ctx.lineTo(-0.85, 5.95);
    ctx.moveTo(0.65, 4.85); ctx.lineTo(0.75, 6.05);
    ctx.moveTo(1.85, 4.75); ctx.lineTo(2.2, 5.85);
    ctx.stroke();
    ctx.restore();
  } else if (role === "newt") {
    ctx.save();
    ctx.translate(shift * 0.52 + rx * 0.38, yThroat + 1.0);
    ctx.rotate(0.12 + sway * 0.08 + inertia);
    ctx.fillStyle = "#EAB422";
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-1.55, -0.2); ctx.lineTo(1.75, -0.2);
    ctx.bezierCurveTo(2.4, 1.6, 1.6, 3.2, 2.25, 4.65);
    ctx.lineTo(-1.1, 4.8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#231D16";
    ctx.fillRect(-1.0, 1.25, 2.95, 1.05);
    ctx.fillRect(-0.85, 3.1, 2.85, 0.85);
    ctx.stroke();
    ctx.strokeStyle = "#231D16";
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.moveTo(-0.6, 4.8); ctx.lineTo(-0.8, 5.8);
    ctx.moveTo(0.65, 4.8); ctx.lineTo(0.75, 5.9);
    ctx.moveTo(1.8, 4.7); ctx.lineTo(2.1, 5.75);
    ctx.stroke();
    ctx.restore();
  }

  // 7. TRÂM CÀI / TIME-TURNER / KIM BĂNG / NƠ CỔ ĐẶC TRƯNG
  const bx = shift * 0.75;
  const by = st.scarf ? yThroat + 2.85 : yThroat + 1.15;
  ctx.save();
  ctx.translate(bx, by);
  if (role === "snape") {
    ctx.fillStyle = "#E6F6FA"; ctx.strokeStyle = "#0A2418"; ctx.lineWidth = 0.78;
    ctx.beginPath(); ctx.arc(0, 0, 1.9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#2AE888"; ctx.beginPath(); ctx.arc(0, 0, 1.08, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#FFFFFF"; ctx.beginPath(); ctx.arc(-0.35, -0.35, 0.36, 0, Math.PI * 2); ctx.fill();
  } else if (role === "lucius") {
    ctx.strokeStyle = "#E6F6FA"; ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.moveTo(-3.8, -0.2); ctx.quadraticCurveTo(0, 1.1, 3.8, -0.2); ctx.stroke();
    ctx.fillStyle = "#E6F4F8"; ctx.strokeStyle = "#0A2618"; ctx.lineWidth = 0.78;
    ctx.beginPath(); ctx.ellipse(0, 0.25, 1.75, 2.1, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#1FD47A"; ctx.beginPath(); ctx.arc(0, 0.25, 0.92, 0, Math.PI * 2); ctx.fill();
  } else if (role === "draco") {
    ctx.fillStyle = "#E4F4F8"; ctx.strokeStyle = "#0F3A24"; ctx.lineWidth = 0.72;
    ctx.beginPath(); ctx.moveTo(-1.55, -1.2); ctx.lineTo(1.55, -1.2); ctx.lineTo(1.3, 0.7); ctx.lineTo(0, 1.65); ctx.lineTo(-1.3, 0.7); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#1AC46E"; ctx.beginPath(); ctx.arc(0, 0.1, 0.72, 0, Math.PI * 2); ctx.fill();
  } else if (role === "hermione" || role === "ravenclawScholar") {
    const spin = clock * 2.4;
    ctx.strokeStyle = "#F4CA56"; ctx.lineWidth = 0.88;
    ctx.beginPath(); ctx.arc(0, 0.35, 2.05, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = "#FFF0A6"; ctx.lineWidth = 0.65;
    ctx.beginPath(); ctx.ellipse(0, 0.35, 1.85, Math.max(0.4, Math.abs(Math.cos(spin)) * 1.85), spin * 0.5, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, 0.35, Math.max(0.4, Math.abs(Math.sin(spin)) * 1.45), 1.45, -spin * 0.4, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#FFFBE0"; ctx.beginPath(); ctx.arc(0, 0.35, 0.68, 0, Math.PI * 2); ctx.fill();
  } else if (role === "luna") {
    ctx.fillStyle = "#D49B5C"; ctx.strokeStyle = outlineCol; ctx.lineWidth = 0.72;
    ctx.beginPath(); ctx.roundRect(-1.2, -1.0, 2.4, 2.1, 0.65); ctx.fill(); ctx.stroke();
  } else if (role === "newt" || role === "flitwick" || role === "lockhart") {
    ctx.fillStyle = role === "newt" ? "#784424" : role === "flitwick" ? "#D8A458" : "#FFF2C2";
    ctx.strokeStyle = outlineCol; ctx.lineWidth = 0.82;
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(-2.9, -1.35); ctx.lineTo(-2.9, 1.25); ctx.closePath();
    ctx.moveTo(0, 0); ctx.lineTo(2.9, -1.35); ctx.lineTo(2.9, 1.25); ctx.closePath();
    ctx.fill(); ctx.stroke();
  } else if (role === "dobby") {
    ctx.strokeStyle = "#E2EEF6"; ctx.lineWidth = 1.15;
    ctx.beginPath(); ctx.ellipse(1.1, 0.2, 2.05, 0.78, 0.28, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#FFFFFF"; ctx.beginPath(); ctx.arc(2.8, 0.72, 0.55, 0, Math.PI * 2); ctx.fill();
  } else if (role === "bellatrix") {
    ctx.fillStyle = "#DCE4EE"; ctx.strokeStyle = "#18141E"; ctx.lineWidth = 0.72;
    ctx.beginPath(); ctx.arc(0, -0.1, 1.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#18141E";
    ctx.beginPath(); ctx.arc(-0.48, -0.2, 0.32, 0, Math.PI * 2); ctx.arc(0.48, -0.2, 0.32, 0, Math.PI * 2); ctx.fill();
  } else if (role === "slughorn") {
    ctx.fillStyle = "#F0CA64"; ctx.strokeStyle = "#143826"; ctx.lineWidth = 0.75;
    ctx.beginPath(); ctx.moveTo(-2.0, -0.8); ctx.lineTo(2.0, -0.8); ctx.lineTo(1.1, 1.9); ctx.lineTo(-1.1, 1.9); ctx.closePath();
    ctx.fill(); ctx.stroke();
  }
  ctx.restore();

  ctx.restore();
}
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
    g.addColorStop(0, st.shade || st.main);
    g.addColorStop(0.48, st.main);
    g.addColorStop(1, st.hi || st.cuff);
    ctx.fillStyle = g;
    ctx.fillRect(-halfW - 2, -halfH - 2, (cutX + halfW) + 2, halfH * 2 + 4);
    ctx.fillStyle = st.tieA || st.trim || st.cuff;
    ctx.fillRect(cutX - 1.3, -halfH - 2, 1.3, halfH * 2 + 4);
    if (st.trim) {
      ctx.strokeStyle = st.trim;
      ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.moveTo(cutX, -halfH - 1); ctx.lineTo(cutX, halfH + 1); ctx.stroke();
    }
  } else {
    const cutY = -halfH * 0.16;
    const g = ctx.createLinearGradient(0, halfH, 0, cutY);
    g.addColorStop(0, st.shade || st.main);
    g.addColorStop(0.48, st.main);
    g.addColorStop(1, st.hi || st.cuff);
    ctx.fillStyle = g;
    ctx.fillRect(-halfW - 2, cutY, halfW * 2 + 4, (halfH - cutY) + 2);
    ctx.fillStyle = st.tieA || st.trim || st.cuff;
    ctx.fillRect(-halfW - 2, cutY, halfW * 2 + 4, 1.25);
    if (st.trim) {
      ctx.strokeStyle = st.trim;
      ctx.lineWidth = 0.9;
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
  g.addColorStop(0, st.shade || st.main);
  g.addColorStop(0.48, st.main);
  g.addColorStop(1, st.hi || st.cuff);
  ctx.fillStyle = g;
  ctx.fillRect(side < 0 ? -rx * 1.4 : 0, cutY, rx * 1.4, ry * 0.9);
  ctx.fillStyle = st.tieA || st.trim || st.cuff;
  ctx.fillRect(side < 0 ? -rx * 1.4 : 0, cutY, rx * 1.4, 1.2);
  if (st.trim) {
    ctx.strokeStyle = st.trim;
    ctx.lineWidth = 0.9;
    ctx.beginPath(); ctx.moveTo(side * rx * 0.62, cutY); ctx.lineTo(side * rx * 1.32, cutY); ctx.stroke();
  }
  ctx.restore();
}

// =========================================================================
// 9. BÀN PHÉP THUẬT ULTRA (BỆ GỖ SỒI KHĂN NHUNG VIỀN VÀNG · SÁCH CỔ & NẾN CHÁY ·
//    BẢN ĐỒ ĐẠO TẶC 3 CÁNH · CẦU TIÊN TRI PHA LÊ ĐẾ 3 MÓNG ĐỒNG · BÚT LÔNG TỈA SỢI · ĐŨA GÁC GIÁ)
// =========================================================================
function drawWizardSpellDesk(ctx, lx, ly, clock, leftSlap = 0, rightSlap = 0, isCeleb = false, wzChar = null, showPlantedWand = false) {
  const wp = getWizardPropPalette();
  const role = resolveWizardOutfitRole(wzChar || getWizardCharForSlot("hunter"));
  const st = getWizardRoleStyle(role);
  const pulse = 0.76 + 0.24 * Math.sin(clock * 6.8);
  const slapBoost = leftSlap > 0.25 || rightSlap > 0.25 ? 1.24 : 1.0;
  const orbRgb = st.glowRgb || wp.magicRgb;

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // 1. BỆ BÀN GỖ SỒI KHẮC NỔI + KHĂN NHUNG MÀU NHÀ VIỀN CHỈ VÀNG
  const deskG = ctx.createLinearGradient(lx - 8, ly - 5, lx + 21, ly);
  deskG.addColorStop(0, "#4B2E1A");
  deskG.addColorStop(0.5, "#362011");
  deskG.addColorStop(1, "#201209");
  ctx.fillStyle = deskG;
  ctx.strokeStyle = "#180D06";
  ctx.lineWidth = 1.05;
  ctx.beginPath();
  ctx.moveTo(lx - 8.2, ly - 0.3);
  ctx.lineTo(lx - 6.4, ly - 5.4);
  ctx.lineTo(lx + 20.4, ly - 5.4);
  ctx.lineTo(lx + 21.8, ly - 0.3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Viền đồng cổ cạnh trước bàn gỗ
  ctx.strokeStyle = wp.gold;
  ctx.lineWidth = 0.75;
  ctx.beginPath();
  ctx.moveTo(lx - 7.6, ly - 0.7); ctx.lineTo(lx + 21.2, ly - 0.7);
  ctx.stroke();

  // Khăn nhung màu Nhà phủ giữa bàn có chỉ thêu vàng
  ctx.fillStyle = wp.scarfA;
  ctx.beginPath();
  ctx.moveTo(lx - 5.2, ly - 0.6);
  ctx.lineTo(lx - 3.8, ly - 5.2);
  ctx.lineTo(lx + 11.4, ly - 5.2);
  ctx.lineTo(lx + 12.8, ly - 0.6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = wp.gold;
  ctx.lineWidth = 0.65;
  ctx.beginPath();
  ctx.moveTo(lx - 4.4, ly - 1.0); ctx.lineTo(lx + 12.0, ly - 1.0);
  ctx.stroke();

  // 2. CHỒNG 2 CUỐN SÁCH CỔ GÁY VÀNG + NGỌN NẾN SÁP CHÁY ẤM BÊN TRÁI BÀN
  ctx.save();
  ctx.translate(lx - 5.8, ly - 5.2);
  // Cuốn dưới bìa xanh/đỏ sẫm + gáy trang kem
  ctx.fillStyle = wp.isMid ? "#1C3566" : wp.isEme ? "#12422B" : "#5E1C22";
  ctx.strokeStyle = "#1D130C";
  ctx.lineWidth = 0.8;
  ctx.beginPath(); ctx.roundRect(-2.6, -2.1, 6.2, 2.1, 0.5); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#F2E5C4";
  ctx.fillRect(-1.8, -1.6, 4.6, 1.0);
  // Cuốn trên nghiêng nhẹ
  ctx.fillStyle = "#4A2A18";
  ctx.beginPath(); ctx.roundRect(-2.2, -3.9, 5.4, 1.9, 0.5); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = wp.gold;
  ctx.lineWidth = 0.55;
  ctx.beginPath(); ctx.moveTo(-1.2, -3.9); ctx.lineTo(-1.2, -2.0); ctx.moveTo(1.8, -3.9); ctx.lineTo(1.8, -2.0); ctx.stroke();
  // Cây nến sáp nhỏ trên sách + ngọn lửa ấm nhảy nhẹ
  ctx.fillStyle = "#F8EDD2";
  ctx.strokeStyle = "#6B5232";
  ctx.lineWidth = 0.55;
  ctx.fillRect(-0.6, -7.2, 1.8, 3.3);
  ctx.strokeRect(-0.6, -7.2, 1.8, 3.3);
  const flSway = Math.sin(clock * 11) * 0.35;
  const flG = ctx.createRadialGradient(0.3, -8.4, 0.2, 0.3, -8.4, 3.8);
  flG.addColorStop(0, "rgba(255, 248, 196, 0.92)");
  flG.addColorStop(0.5, "rgba(255, 174, 58, 0.38)");
  flG.addColorStop(1, "rgba(255, 140, 32, 0)");
  ctx.fillStyle = flG;
  ctx.beginPath(); ctx.arc(0.3, -8.4, 3.8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#FFAE36";
  ctx.beginPath();
  ctx.moveTo(0.3 + flSway, -9.8);
  ctx.quadraticCurveTo(1.3, -8.4, 0.3, -7.3);
  ctx.quadraticCurveTo(-0.7, -8.4, 0.3 + flSway, -9.8);
  ctx.fill();
  ctx.fillStyle = "#FFFCE8";
  ctx.beginPath(); ctx.arc(0.3, -8.1, 0.45, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // 3. BẢN ĐỒ ĐẠO TẶC (MARAUDER'S MAP) 3 CÁNH SÁNG–TỐI + DẤU CHÂN BƯỚC ĐI
  const drawMapPanel = (x0, x1, yBot0, yBot1, yTop0, yTop1, fillC) => {
    ctx.fillStyle = fillC;
    ctx.strokeStyle = wp.inkSepia;
    ctx.lineWidth = 0.72;
    ctx.beginPath();
    ctx.moveTo(x0, yBot0); ctx.lineTo(x1, yBot1);
    ctx.lineTo(x1 - 0.6, yTop1); ctx.lineTo(x0 + 0.6, yTop0);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
  };
  drawMapPanel(lx - 4.0, lx + 1.0, ly - 1.4, ly - 2.0, ly - 5.2, ly - 5.8, wp.parchmentMid);
  drawMapPanel(lx + 1.0, lx + 6.4, ly - 2.0, ly - 1.4, ly - 5.8, ly - 5.2, "#FFF7E2");
  drawMapPanel(lx + 6.4, lx + 11.4, ly - 1.4, ly - 2.0, ly - 5.2, ly - 5.8, wp.parchment);

  // Sơ đồ phòng ốc mực nâu mảnh trên Bản đồ
  ctx.strokeStyle = "rgba(104, 58, 28, 0.62)";
  ctx.lineWidth = 0.55;
  ctx.strokeRect(lx - 2.6, ly - 4.6, 2.6, 2.0);
  ctx.strokeRect(lx + 2.0, ly - 4.8, 3.2, 2.2);
  ctx.strokeRect(lx + 7.4, ly - 4.5, 2.6, 1.9);

  // Dấu chân đỏ sẫm bước đi nhịp nhàng dọc hành lang Bản đồ Đạo tặc
  for (let f = 0; f < 4; f++) {
    const fp = ((clock * 1.15) - f * 0.24) % 1;
    const normP = fp < 0 ? fp + 1 : fp;
    const fx = lx - 2.8 + normP * 12.6;
    const fy = ly - 3.3 + (f % 2 === 0 ? -0.5 : 0.5);
    const fa = Math.sin(normP * Math.PI) * 0.92;
    if (fa > 0.12) {
      ctx.fillStyle = `rgba(128, 34, 24, ${fa.toFixed(2)})`;
      ctx.beginPath(); ctx.ellipse(fx, fy, 0.85, 0.42, 0.1, 0, Math.PI * 2); ctx.fill();
    }
  }

  // 4. QUẢ CẦU TIÊN TRI PHA LÊ ĐẾ 3 MÓNG ĐỒNG CHẠM KHẮC + SƯƠNG XOÁY 2 LỚP + PHẢN QUANG THỦY TINH
  const orbX = lx + 16.8;
  const orbY = ly - 9.4;

  // Đế đồng 3 chân uốn cong chạm khắc
  const pedG = ctx.createLinearGradient(orbX - 3.6, ly - 5, orbX + 3.6, ly - 0.6);
  pedG.addColorStop(0, wp.gold);
  pedG.addColorStop(0.5, wp.goldDark);
  pedG.addColorStop(1, "#2A1E12");
  ctx.fillStyle = pedG;
  ctx.strokeStyle = "#18100A";
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(orbX - 3.8, ly - 0.8);
  ctx.quadraticCurveTo(orbX - 2.2, ly - 3.6, orbX - 2.2, ly - 4.8);
  ctx.lineTo(orbX + 2.2, ly - 4.8);
  ctx.quadraticCurveTo(orbX + 2.2, ly - 3.6, orbX + 3.8, ly - 0.8);
  ctx.closePath();
  ctx.fill(); ctx.stroke();

  // 3 móng đồng ôm lấy đáy quả cầu
  ctx.strokeStyle = wp.goldHi;
  ctx.lineWidth = 0.82;
  ctx.beginPath();
  ctx.moveTo(orbX - 3.2, orbY + 2.8); ctx.quadraticCurveTo(orbX - 2.8, ly - 4.4, orbX - 1.8, ly - 4.6);
  ctx.moveTo(orbX, orbY + 3.6); ctx.lineTo(orbX, ly - 4.6);
  ctx.moveTo(orbX + 3.2, orbY + 2.8); ctx.quadraticCurveTo(orbX + 2.8, ly - 4.4, orbX + 1.8, ly - 4.6);
  ctx.stroke();

  // Ánh sáng hắt ngược mềm từ cầu tiên tri sang mèo bên trái
  const faceGlow = ctx.createLinearGradient(orbX - 4, orbY, lx - 10, orbY);
  faceGlow.addColorStop(0, `rgba(${orbRgb}, ${(0.20 * pulse * slapBoost * 0.85).toFixed(3)})`);
  faceGlow.addColorStop(1, `rgba(${orbRgb}, 0)`);
  ctx.fillStyle = faceGlow;
  ctx.beginPath();
  ctx.moveTo(orbX - 4, orbY - 5); ctx.lineTo(lx - 9, orbY - 8);
  ctx.lineTo(lx - 9, ly - 2); ctx.lineTo(orbX - 4, ly - 4);
  ctx.closePath(); ctx.fill();

  // Quầng hào quang quanh quả cầu
  const glowR = (isCeleb ? 11.0 : 8.6) * (slapBoost > 1 ? 1.08 : 1.0);
  const og = ctx.createRadialGradient(orbX, orbY, 1.0, orbX, orbY, glowR);
  og.addColorStop(0, `rgba(${orbRgb}, ${(0.44 * pulse).toFixed(3)})`);
  og.addColorStop(0.55, `rgba(${orbRgb}, ${(0.16 * pulse).toFixed(3)})`);
  og.addColorStop(1, `rgba(${orbRgb}, 0)`);
  ctx.fillStyle = og;
  ctx.beginPath(); ctx.arc(orbX, orbY, glowR, 0, Math.PI * 2); ctx.fill();

  // Khối thủy tinh pha lê sâu tương phản cao (tối viền – sáng lõi – phản quang cong)
  const ballG = ctx.createRadialGradient(orbX - 1.8, orbY - 2.0, 0.4, orbX, orbY, 5.2);
  ballG.addColorStop(0, "#FFFFFF");
  ballG.addColorStop(0.30, wp.magic);
  ballG.addColorStop(0.72, wp.isMid ? "#1C3F78" : wp.isEme ? "#104A30" : wp.isDark ? "#66281A" : "#7A5016");
  ballG.addColorStop(1, "#0C0E14");
  ctx.fillStyle = ballG;
  ctx.strokeStyle = wp.gold;
  ctx.lineWidth = 0.95;
  ctx.beginPath(); ctx.arc(orbX, orbY, 5.1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // 2 lớp sương xoáy ngược chiều bên trong quả cầu + đốm phản quang pha lê sắc nét
  const swA = clock * (2.6 + (slapBoost > 1 ? 1.8 : 0));
  ctx.strokeStyle = "rgba(255, 255, 255, 0.80)";
  ctx.lineWidth = 0.85;
  ctx.beginPath(); ctx.arc(orbX, orbY, 2.5, swA, swA + Math.PI * 1.1); ctx.stroke();
  ctx.strokeStyle = `rgba(${orbRgb}, 0.78)`;
  ctx.lineWidth = 0.7;
  ctx.beginPath(); ctx.arc(orbX, orbY, 1.5, -swA + 0.8, -swA + 0.8 + Math.PI * 1.0); ctx.stroke();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.92)";
  ctx.lineWidth = 0.85;
  ctx.beginPath(); ctx.arc(orbX, orbY, 3.8, Math.PI * 1.12, Math.PI * 1.46); ctx.stroke();
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath(); ctx.arc(orbX - 1.8, orbY - 2.1, 0.65, 0, Math.PI * 2); ctx.fill();

  // 5. BÚT LÔNG NGỖNG TỐC KÝ TỈA SỢI LÔNG VŨ NGỌC + LỌ MỰC ĐỒNG
  ctx.fillStyle = "#241E1C";
  ctx.strokeStyle = wp.gold;
  ctx.lineWidth = 0.65;
  ctx.beginPath(); ctx.roundRect(lx + 9.2, ly - 7.0, 2.6, 2.2, 0.6); ctx.fill(); ctx.stroke();

  const qBob = isCeleb
    ? Math.sin(clock * 14) * 2.0
    : (leftSlap ? -1.3 : rightSlap ? 0.5 : 0) + Math.sin(clock * 9) * 0.7;
  const qX = lx + 4.8 + Math.sin(clock * 11) * 2.0;
  const qY = ly - 4.8 + qBob * 0.5;
  ctx.save();
  ctx.translate(qX, qY);
  ctx.rotate(-0.46 + Math.sin(clock * 12) * 0.16);
  // Ngòi vàng & sống lông trắng
  ctx.strokeStyle = wp.goldHi;
  ctx.lineWidth = 1.05;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(1.3, -10.8); ctx.stroke();
  // Tán lông vũ xanh ngọc tỉa khía sắc nét
  const qG = ctx.createLinearGradient(-2.6, -13, 4.0, -2.5);
  qG.addColorStop(0, "#D4FF9C"); qG.addColorStop(0.5, "#42C45A"); qG.addColorStop(1, "#18642C");
  ctx.fillStyle = qG;
  ctx.strokeStyle = "#163820";
  ctx.lineWidth = 0.75;
  ctx.beginPath();
  ctx.moveTo(0.4, -2.8);
  ctx.quadraticCurveTo(-2.4, -5.8, -1.5, -8.2);
  ctx.lineTo(-0.4, -7.8);
  ctx.lineTo(-1.8, -9.6);
  ctx.quadraticCurveTo(-0.4, -12.0, 1.7, -13.2);
  ctx.quadraticCurveTo(3.6, -9.8, 2.4, -7.6);
  ctx.lineTo(1.4, -7.2);
  ctx.lineTo(2.6, -6.2);
  ctx.quadraticCurveTo(2.4, -4.0, 0.9, -2.8);
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  // Điểm sáng mực phép ở ngòi bút
  ctx.fillStyle = "#FFF8CC";
  ctx.beginPath(); ctx.arc(0, 0, 0.65, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // 6. ĐŨA PHÉP GÁC TRÊN GIÁ ĐỒNG (KHI MÈO ĐANG GÕ 2 TAY -> 0 LỖI 3 TAY!)
  if (showPlantedWand) {
    ctx.save();
    ctx.translate(lx - 2.6, ly - 1.2);
    ctx.rotate(0.18);
    ctx.strokeStyle = "#16100E";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    if (role === "bellatrix") {
      ctx.moveTo(0, 0); ctx.quadraticCurveTo(-2.0, -6.2, 1.3, -13.0);
    } else {
      ctx.moveTo(0, 0); ctx.lineTo(0, -13.2);
    }
    ctx.stroke();
    ctx.strokeStyle = role === "bellatrix" ? "#2E2838" : wp.wandHi;
    ctx.lineWidth = 1.25;
    ctx.stroke();
    // Khớp cầm tay chạm khắc đồng
    ctx.strokeStyle = wp.gold;
    ctx.lineWidth = 1.65;
    ctx.beginPath(); ctx.moveTo(0, -0.4); ctx.lineTo(0, -3.0); ctx.stroke();
    // Vòng phép mini sắc nét ở đầu đũa
    const tpx = role === "bellatrix" ? 1.3 : 0;
    _drawWizardMagicVfx(ctx, tpx, -13.6, orbRgb, clock, { scale: 0.72, alert: slapBoost > 1 });
    ctx.restore();
  }

  // 7. HIỆU ỨNG ĂN MỪNG CHỐT KÈO
  if (isCeleb) {
    if (role === "hermione") {
      for (let b = 0; b < 2; b++) {
        const a = clock * 5.2 + b * Math.PI;
        const bx = lx + 6 + Math.cos(a) * 6.8;
        const by = ly - 15.8 + Math.sin(a * 1.4) * 2.4;
        ctx.fillStyle = "#FFE266";
        ctx.beginPath(); ctx.arc(bx, by, 1.35, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#FFFBE0"; ctx.lineWidth = 0.85;
        const flap = Math.sin(clock * 24 + b) * 1.1;
        ctx.beginPath(); ctx.moveTo(bx - 2.4, by - 0.8 + flap); ctx.lineTo(bx, by); ctx.lineTo(bx + 2.4, by - 0.8 + flap); ctx.stroke();
      }
    } else if (role === "flitwick") {
      ctx.fillStyle = "#FFE688";
      ctx.font = '700 8px "Be Vietnam Pro", sans-serif';
      ctx.fillText("♪", lx + 1, ly - 15 - (clock * 8) % 5);
      ctx.fillText("♫", lx + 11, ly - 17 - (clock * 7 + 2) % 5);
    } else {
      _drawWizardMagicVfx(ctx, lx + 6, ly - 16, orbRgb, clock, { scale: 0.85, alert: true });
    }
  }

  ctx.restore();
}

// =========================================================================
// ĐỢT 2 — ĐỒ HỌA ULTRA 2.5D: LÕI MŨ PHÙ THỦY 3D + TRỌN BỘ 8 VAI NHÀ GRYFFINDOR
// (Harry · Dumbledore · Fred & George · Ron · Dobby · Hermione · Neville · Hagrid)
// - Tóc mai ôm sát đường cong đầu–má (dẹp sạch lỗi 2 mẩu chĩa vây ngang má!)
// - Mũ 3D tách rõ mặt dưới vành tối / mặt trên sáng + nếp gấp chóp + khóa kim loại phản sáng
// - VFX đa lớp sắc nét (_drawWizardMagicVfx), 0 shadowBlur, 0 Math.random()
// =========================================================================

// Helper dùng chung: Mũ phù thủy chóp nhọn 3D (mặt dưới vành tối, mặt trên sáng, chóp gấp 3 sắc độ, khóa kim loại nổi)
function _drawWizardPointedHat3D(ctx, opts) {
  const {
    outlineCol = "#24252C",
    fillTop = "#4B2127",
    fillMid = "#2C1216",
    fillShade = "#140709",
    brimUnder = "#0E0507",
    bandCol = "#A62028",
    bandHi = "#D83840",
    buckleCol = "#F0C44C",
    buckleHi = "#FFF8CC",
    gemCol = null,
    starCol = "#FFF6C4",
    skew = 0,
    bend = 1,
    clock = 0,
    isDropped = false,
  } = opts || {};

  const dirSign = bend < 0 ? -1 : 1;
  const bMag = Math.max(0.65, Math.min(1.0, Math.abs(bend)));

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // 1. Mặt dưới vành mũ (tạo chiều sâu vành mũ 3D thật)
  ctx.fillStyle = brimUnder;
  ctx.strokeStyle = outlineCol;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.ellipse(0, 1.35, 9.4, 2.35, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 2. Mặt trên vành mũ bắt sáng nhẹ
  const brimG = ctx.createLinearGradient(-9.2, -0.8, 9.2, 1.8);
  brimG.addColorStop(0, fillShade);
  brimG.addColorStop(0.32, fillTop);
  brimG.addColorStop(0.72, fillMid);
  brimG.addColorStop(1, fillShade);
  ctx.fillStyle = brimG;
  ctx.beginPath();
  ctx.ellipse(0, 0.72, 9.1, 2.15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Viền sáng mảnh mép trước vành mũ
  ctx.strokeStyle = "rgba(255, 245, 224, 0.24)";
  ctx.lineWidth = 0.65;
  ctx.beginPath();
  ctx.ellipse(0, 0.55, 8.2, 1.45, 0, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  // 3. Chóp mũ nhọn gấp tự nhiên 3 sắc độ sáng–tối (flip sạch theo dirSign để bend < 0 không bao giờ tự cắt!)
  ctx.save();
  ctx.scale(dirSign, 1);

  const peakX = 1.4 * bMag;
  const tipX = 6.4 * bMag;
  const coneG = ctx.createLinearGradient(-5.8, -10.4, 6.4 * bMag, 0.8);
  coneG.addColorStop(0, fillTop);
  coneG.addColorStop(0.45, fillMid);
  coneG.addColorStop(1, fillShade);
  ctx.fillStyle = coneG;
  ctx.strokeStyle = outlineCol;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(-5.8, 0.35);
  ctx.bezierCurveTo(-5.0, -3.6, -1.9 + 0.6 * bMag, -8.0, peakX, -10.1);
  ctx.quadraticCurveTo(4.2 * bMag, -10.6, 5.9 * bMag, -8.4);
  ctx.quadraticCurveTo(6.7 * bMag, -7.2, tipX - 0.6 * bMag, -6.5);
  ctx.quadraticCurveTo(4.2 * bMag, -6.6, 3.6 * bMag, -4.4);
  ctx.quadraticCurveTo(4.5 + 0.5 * bMag, -1.8, 5.8, 0.35);
  ctx.quadraticCurveTo(0, 1.55, -5.8, 0.35);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 2 nếp gấp chùng mềm đặc trưng của vải nỉ mũ phù thủy + đường sáng dọc sống chóp
  ctx.strokeStyle = "rgba(0, 0, 0, 0.34)";
  ctx.lineWidth = 0.82;
  ctx.beginPath();
  ctx.moveTo(-3.4, -3.5); ctx.quadraticCurveTo(0.2 * bMag, -2.5, 3.6 * bMag, -4.1);
  ctx.moveTo(-1.8, -6.3); ctx.quadraticCurveTo(1.0 * bMag, -5.4, 3.9 * bMag, -6.7);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255, 248, 232, 0.24)";
  ctx.lineWidth = 0.65;
  ctx.beginPath();
  ctx.moveTo(-4.1, -0.8); ctx.quadraticCurveTo(-2.4, -5.2, 1.0 * bMag, -9.0);
  ctx.stroke();

  // Ngôi sao 4 cánh nhỏ thêu ánh kim lấp lánh trên thân chóp
  if (starCol && !isDropped) {
    const sp = 0.68 + 0.32 * Math.sin(clock * 3.8);
    const sx = 0.4 * bMag;
    const sy = -5.2;
    const sr = 1.25 * sp;
    ctx.fillStyle = starCol;
    ctx.beginPath();
    ctx.moveTo(sx, sy - sr); ctx.quadraticCurveTo(sx, sy, sx + sr, sy);
    ctx.quadraticCurveTo(sx, sy, sx, sy + sr); ctx.quadraticCurveTo(sx, sy, sx - sr, sy);
    ctx.quadraticCurveTo(sx, sy, sx, sy - sr);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // 4. Dải băng nhung ôm sát chân chóp mũ + khóa kim loại 3D
  const bG = ctx.createLinearGradient(-5.6, -1.2, 5.6, -1.2);
  bG.addColorStop(0, fillShade);
  bG.addColorStop(0.28, bandCol);
  bG.addColorStop(0.55, bandHi);
  bG.addColorStop(0.82, bandCol);
  bG.addColorStop(1, fillShade);
  ctx.fillStyle = bG;
  ctx.strokeStyle = outlineCol;
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(-5.5, -0.1); ctx.quadraticCurveTo(0, 1.05, 5.5, -0.1);
  ctx.lineTo(5.0, -2.25); ctx.quadraticCurveTo(0, -1.1, -5.0, -2.25);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Khóa kim loại rỗng tâm có ánh sáng lóe nhẹ
  const bx = skew * 0.32;
  ctx.fillStyle = buckleCol;
  ctx.strokeStyle = outlineCol;
  ctx.lineWidth = 0.72;
  ctx.beginPath();
  ctx.roundRect(bx - 1.65, -2.25, 3.3, 2.35, 0.55);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = bandCol;
  ctx.fillRect(bx - 0.75, -1.65, 1.5, 1.15);
  ctx.fillStyle = buckleHi;
  ctx.fillRect(bx - 1.35, -2.0, 1.1, 0.45);

  if (gemCol) {
    ctx.fillStyle = gemCol;
    ctx.beginPath(); ctx.arc(bx, -1.08, 0.78, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath(); ctx.arc(bx - 0.25, -1.32, 0.26, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// -------------------------------------------------------------------------
// 2A. GRYFFINDOR BACK PROPS (Chổi Firebolt Harry · Tai gia tinh 3D Dobby)
// -------------------------------------------------------------------------
function _drawGryffindorBackProp(ctx, role, rx, ry, outlineCol, clock, runDir, backShiftX, moveMix, gait, onTopBack, rig) {
  const stepBob = Math.sin(gait) * 0.55 * moveMix;
  const s = onTopBack ? 1 : -runDir;
  const sway = Math.sin(clock * 4.2) * 0.045;

  if (role === "harry") {
    // Chổi đua Firebolt Ultra: thân gỗ tần bì bóng 3 sắc độ, bàn đạp đồng gập, đai vàng & bó cành bạch dương nhiều tầng!
    ctx.save();
    ctx.translate(onTopBack ? 0 : s * 2.4 + backShiftX * 0.55, -ry * 1.04 + stepBob);
    ctx.rotate((onTopBack ? -0.50 : s * 0.52) + sway);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Tia gió vàng siêu mảnh phía sau bó cành khi chạy nhanh
    if (moveMix > 0.25) {
      ctx.strokeStyle = `rgba(255, 224, 124, ${(0.55 * moveMix).toFixed(2)})`;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(18.5, -2.0); ctx.lineTo(23.5 + moveMix * 3.2, -2.5);
      ctx.moveTo(19.0, 1.5); ctx.lineTo(24.5 + moveMix * 2.5, 1.8);
      ctx.stroke();
    }

    // Thân chổi cong khí động học nhẹ + viền mảnh
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 3.3;
    ctx.beginPath(); ctx.moveTo(-14.6, 0.2); ctx.quadraticCurveTo(-2, -0.7, 13.4, 0); ctx.stroke();

    const shaftG = ctx.createLinearGradient(-14, -1.6, 13, 1.6);
    shaftG.addColorStop(0, "#C47D42");
    shaftG.addColorStop(0.45, "#8C4A1E");
    shaftG.addColorStop(1, "#45210B");
    ctx.strokeStyle = shaftG;
    ctx.lineWidth = 1.95;
    ctx.beginPath(); ctx.moveTo(-14.3, 0.2); ctx.quadraticCurveTo(-2, -0.7, 13.2, 0); ctx.stroke();

    // Đường sáng bóng vec-ni chạy dọc thân gỗ tần bì
    ctx.strokeStyle = "rgba(255, 232, 182, 0.55)";
    ctx.lineWidth = 0.58;
    ctx.beginPath(); ctx.moveTo(-12.8, -0.35); ctx.quadraticCurveTo(-2, -1.15, 8.5, -0.45); ctx.stroke();

    // Mũi bọc vàng khắc số & gờ đồng bàn đạp gập
    ctx.strokeStyle = "#F5CE62";
    ctx.lineWidth = 1.85;
    ctx.beginPath(); ctx.moveTo(-14.4, 0.2); ctx.lineTo(-11.4, -0.05); ctx.stroke();
    ctx.strokeStyle = "#D4A036";
    ctx.lineWidth = 0.95;
    ctx.beginPath(); ctx.moveTo(5.6, 0.5); ctx.lineTo(7.4, 2.7); ctx.lineTo(9.2, 2.5); ctx.stroke();

    // Bó cành bạch dương 2 lớp khí động học tỉa ngọn + 2 đai đồng buộc chặt
    const tailG = ctx.createLinearGradient(8.5, -4.4, 19.6, 4.4);
    tailG.addColorStop(0, "#DF9E52");
    tailG.addColorStop(0.55, "#A8682B");
    tailG.addColorStop(1, "#5C3512");
    ctx.fillStyle = tailG;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(8.5, -1.35);
    ctx.quadraticCurveTo(13.5, -4.6, 19.2, -3.5);
    ctx.lineTo(17.4, -1.5);
    ctx.lineTo(20.0, 0);
    ctx.lineTo(17.4, 1.5);
    ctx.lineTo(19.2, 3.5);
    ctx.quadraticCurveTo(13.5, 4.6, 8.5, 1.35);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Sợi cành sáng tỉa rõ bên trong bó chổi
    ctx.strokeStyle = "rgba(255, 236, 180, 0.56)";
    ctx.lineWidth = 0.62;
    ctx.beginPath();
    ctx.moveTo(10.4, -1.1); ctx.lineTo(18.0, -2.5);
    ctx.moveTo(10.4, 0); ctx.lineTo(19.2, 0);
    ctx.moveTo(10.4, 1.1); ctx.lineTo(18.0, 2.5);
    ctx.stroke();

    // 2 vòng đai đồng cổ sáng bóng ôm bó cành
    ctx.strokeStyle = "#F6CF5E";
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.moveTo(9.1, -1.9); ctx.lineTo(9.1, 1.9);
    ctx.moveTo(11.0, -2.3); ctx.lineTo(11.0, 2.3);
    ctx.stroke();
    ctx.restore();
    return true;
  }

  if (role === "dobby") {
    // Cặp tai gia tinh 3D có vành sụn ngoài, hốc tai hồng mềm & nhịp vẫy tinh nghịch
    const faceDir = rig && typeof rig.faceDir === "number" ? rig.faceDir : 0;
    const isSleeping = Boolean(rig && rig.isSleeping);
    const droop = isSleeping ? 0.48 : 0.22;
    [-1, 1].forEach((side) => {
      const pSc = 1 - side * faceDir * 0.14;
      const twitch = Math.sin(clock * 4.2 + side * 1.4) * 0.055;
      ctx.save();
      ctx.translate(side * (rx * 0.78) + backShiftX * 0.3, -ry * 1.44);
      ctx.rotate(side * (droop + twitch));
      const eg = ctx.createLinearGradient(0, -2.5, side * 10.5, 2.5);
      eg.addColorStop(0, "#F9E7D2");
      eg.addColorStop(0.55, "#E8C9AC");
      eg.addColorStop(1, "#C9A180");
      ctx.fillStyle = eg;
      ctx.strokeStyle = outlineCol;
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.moveTo(0, -2.1);
      ctx.bezierCurveTo(side * 4.2 * pSc, -3.2, side * 8.4 * pSc, -1.8, side * 10.8 * pSc, 1.2);
      ctx.bezierCurveTo(side * 7.2 * pSc, 3.2, side * 2.8 * pSc, 2.6, 0, 1.8);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      // Hốc tai hồng pastel mềm + viền sáng mép trên
      ctx.fillStyle = "rgba(232, 138, 142, 0.52)";
      ctx.beginPath();
      ctx.moveTo(side * 1.3 * pSc, -0.5);
      ctx.quadraticCurveTo(side * 5.6 * pSc, -1.2, side * 8.6 * pSc, 0.8);
      ctx.quadraticCurveTo(side * 5.2 * pSc, 1.8, side * 1.3 * pSc, 0.9);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 250, 242, 0.55)";
      ctx.lineWidth = 0.55;
      ctx.beginPath();
      ctx.moveTo(side * 1.2 * pSc, -1.7); ctx.quadraticCurveTo(side * 5.4 * pSc, -2.1, side * 9.0 * pSc, 0.2);
      ctx.stroke();
      ctx.restore();
    });
    return true;
  }

  return false;
}

// -------------------------------------------------------------------------
// 2B. GRYFFINDOR HEADGEAR (Mũ nhung xếp ly Dumbledore · Mũ Phân Loại 3D Neville · Mũ nhọn 3D)
// -------------------------------------------------------------------------
function _drawGryffindorHat(ctx, role, outlineCol, clock, isDropped, rig) {
  const wp = getWizardPropPalette();
  const faceDir = isDropped ? 0 : ((rig && typeof rig.faceDir === "number") ? rig.faceDir : 0);
  const skew = faceDir * 1.3;
  const bend = isDropped ? 1 : (Math.abs(faceDir) > 0.08 ? -Math.sign(faceDir) * Math.min(1, 0.48 + Math.abs(faceDir) * 0.72) : 1);

  if (role === "dumbledore") {
    // Mũ nhung xếp ly hoàng gia Dumbledore (Bỏ sạch dáng cái bát úp!) — 4 múi vải nhung + viền gấm thêu + tua rua vàng đung đưa!
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Bóng AO dưới mũ
    if (!isDropped) {
      ctx.fillStyle = "rgba(18, 6, 12, 0.28)";
      ctx.beginPath(); ctx.ellipse(0, 1.4, 7.6, 1.65, 0, 0, Math.PI * 2); ctx.fill();
    }

    // Thân mũ nhung hình trụ bầu xếp ly 3 sắc độ đỏ rượu mận
    const capG = ctx.createLinearGradient(-7.2, -7.8, 7.2, 1.8);
    capG.addColorStop(0, "#943662");
    capG.addColorStop(0.35, "#6E2246");
    capG.addColorStop(0.72, "#4B152F");
    capG.addColorStop(1, "#260816");
    ctx.fillStyle = capG;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(-6.8, 1.0);
    ctx.bezierCurveTo(-7.6, -2.8, -5.8, -6.6, -2.0 + skew * 0.35, -7.6);
    ctx.quadraticCurveTo(skew * 0.45, -8.4, 2.0 + skew * 0.35, -7.6);
    ctx.bezierCurveTo(5.8, -6.6, 7.6, -2.8, 6.8, 1.0);
    ctx.quadraticCurveTo(0, 2.5, -6.8, 1.0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 4 đường múi xếp ly vải nhung có bóng tối + viền sáng mềm tạo độ phồng!
    [-3.4, -1.1, 1.3, 3.6].forEach((px0, idx) => {
      ctx.strokeStyle = "rgba(22, 4, 12, 0.42)";
      ctx.lineWidth = 0.78;
      ctx.beginPath();
      ctx.moveTo(px0, 0.6);
      ctx.quadraticCurveTo(px0 * 0.92, -3.4, px0 * 0.38 + skew * 0.35, -7.5);
      ctx.stroke();
      if (idx < 3) {
        ctx.strokeStyle = "rgba(255, 210, 224, 0.22)";
        ctx.lineWidth = 0.55;
        ctx.beginPath();
        ctx.moveTo(px0 + 0.7, 0.4);
        ctx.quadraticCurveTo((px0 + 0.7) * 0.9, -3.4, (px0 + 0.5) * 0.38 + skew * 0.35, -7.2);
        ctx.stroke();
      }
    });

    // Dải gấm thêu vàng kim 2 viền + họa tiết trăng khuyết & sao 4 cánh sắc nét
    const bandG = ctx.createLinearGradient(-6.8, -0.6, 6.8, 1.6);
    bandG.addColorStop(0, "#A8741A");
    bandG.addColorStop(0.32, "#F6D05C");
    bandG.addColorStop(0.55, "#FFF5C4");
    bandG.addColorStop(0.80, "#E4B238");
    bandG.addColorStop(1, "#8A5B12");
    ctx.fillStyle = bandG;
    ctx.strokeStyle = "#4A2C0A";
    ctx.lineWidth = 0.72;
    ctx.beginPath();
    ctx.moveTo(-6.8, 1.0); ctx.quadraticCurveTo(0, 2.5, 6.8, 1.0);
    ctx.lineTo(6.6, -1.0); ctx.quadraticCurveTo(0, 0.5, -6.6, -1.0);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Trăng lưỡi liềm & 2 ngôi sao vàng nhỏ thêu tinh tế trên mũ
    ctx.fillStyle = "#FFF2B2";
    ctx.beginPath(); ctx.arc(-2.6, -3.8, 1.15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#682042";
    ctx.beginPath(); ctx.arc(-2.1, -4.1, 0.92, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#FFF8CC";
    [[2.4, -4.4, 1.05], [0.2, -5.6, 0.95]].forEach(([sx, sy, sr]) => {
      ctx.beginPath();
      ctx.moveTo(sx, sy - sr); ctx.quadraticCurveTo(sx, sy, sx + sr, sy);
      ctx.quadraticCurveTo(sx, sy, sx, sy + sr); ctx.quadraticCurveTo(sx, sy, sx - sr, sy);
      ctx.closePath(); ctx.fill();
    });

    // Nút đỉnh vàng & Dây tua rua bện rủ tự nhiên sang 1 bên
    const tasSide = bend >= 0 ? 1 : -1;
    const tasSw = Math.sin(clock * 4.2) * 0.75;
    ctx.fillStyle = "#FFE68A";
    ctx.strokeStyle = "#6E460E";
    ctx.lineWidth = 0.65;
    ctx.beginPath(); ctx.arc(skew * 0.4, -7.8, 1.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    ctx.strokeStyle = "#F4C84E";
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(skew * 0.4 + tasSide * 0.9, -7.6);
    ctx.bezierCurveTo(tasSide * 5.2, -6.4, tasSide * 7.6, -3.8, tasSide * 7.8 + tasSw, -0.2);
    ctx.stroke();
    // Búi tua rua hình chuông xòe 3 sợi vàng óng
    const tx = tasSide * 7.8 + tasSw;
    const ty = -0.2;
    ctx.fillStyle = "#F4C84E";
    ctx.strokeStyle = "#6E460E";
    ctx.lineWidth = 0.65;
    ctx.beginPath();
    ctx.moveTo(tx, ty - 0.8);
    ctx.lineTo(tx + 1.5, ty + 2.4);
    ctx.quadraticCurveTo(tx, ty + 3.0, tx - 1.5, ty + 2.4);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.restore();
    return true;
  }

  if (role === "neville") {
    // Mũ Phân Loại (Sorting Hat) Ultra 3D: vành da uốn lượn tự nhiên, miếng vá khâu chỉ chéo, nếp mắt & miệng khẽ mấp máy nói!
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    const talk = isDropped ? 0 : (0.5 + 0.5 * Math.sin(clock * 5.2)) * 0.55;
    const dirSign = bend < 0 ? -1 : 1;
    const bMag = Math.max(0.65, Math.min(1.0, Math.abs(bend)));

    // Mặt dưới vành da sẫm
    ctx.fillStyle = "#26150A";
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.ellipse(0, 1.4, 9.6, 2.4, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // Mặt trên vành da nhàu uốn lượn
    const brimG = ctx.createLinearGradient(-9.5, -0.5, 9.5, 2.0);
    brimG.addColorStop(0, "#462B16"); brimG.addColorStop(0.42, "#885B34"); brimG.addColorStop(0.80, "#5C3B1F"); brimG.addColorStop(1, "#321D0E");
    ctx.fillStyle = brimG;
    ctx.beginPath();
    ctx.moveTo(-9.5, 0.8);
    ctx.bezierCurveTo(-6.2, -1.6, 6.2, -1.6, 9.5, 0.8);
    ctx.bezierCurveTo(6.2, 3.0, -6.2, 3.0, -9.5, 0.8);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Chóp da nhăn đổ khối 3D + miếng vá khâu (flip sạch theo dirSign để bend < 0 không tự cắt!)
    ctx.save();
    ctx.scale(dirSign, 1);

    const shG = ctx.createLinearGradient(-6.0, -10.5, 6.5 * bMag, 1.2);
    shG.addColorStop(0, "#9E6D40"); shG.addColorStop(0.42, "#6E4725"); shG.addColorStop(0.82, "#462B14"); shG.addColorStop(1, "#2A1709");
    ctx.fillStyle = shG;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(-5.8, 0.45);
    ctx.bezierCurveTo(-5.1, -3.5, -2.2 + 0.6 * bMag, -7.8, 1.3 * bMag, -10.1);
    ctx.quadraticCurveTo(4.1 * bMag, -10.6, 5.9 * bMag, -8.3);
    ctx.quadraticCurveTo(6.6 * bMag, -7.0, 5.7 * bMag, -6.3);
    ctx.quadraticCurveTo(4.0 * bMag, -6.4, 3.6 * bMag, -4.1);
    ctx.quadraticCurveTo(4.6 + 0.5 * bMag, -1.7, 5.8, 0.45);
    ctx.quadraticCurveTo(0, 1.6, -5.8, 0.45);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Vệt sáng dọc nếp da
    ctx.strokeStyle = "rgba(255, 224, 184, 0.20)";
    ctx.lineWidth = 0.65;
    ctx.beginPath();
    ctx.moveTo(-4.1, -0.9); ctx.quadraticCurveTo(-2.5, -5.2, 0.9 * bMag, -9.0);
    ctx.stroke();

    // Miếng vá da sáng góc chóp + mũi chỉ khâu chéo rõ nét
    ctx.fillStyle = "#8C6239";
    ctx.strokeStyle = "#321D0D";
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.roundRect(-2.7, -6.6, 2.3, 1.9, 0.4);
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "#DFC398";
    ctx.lineWidth = 0.58;
    ctx.beginPath();
    ctx.moveTo(-3.0, -6.0); ctx.lineTo(-2.3, -6.0);
    ctx.moveTo(-0.7, -5.1); ctx.lineTo(-0.1, -5.1);
    ctx.moveTo(2.4 * bMag, -4.2); ctx.lineTo(3.4 * bMag, -4.7);
    ctx.stroke();
    ctx.restore();

    // Nếp nhăn "mắt cau" & "miệng" Mũ Phân Loại khẽ cử động mấp máy!
    const fx = skew * 0.25;
    ctx.strokeStyle = "#221207";
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(fx - 3.2, -4.0); ctx.quadraticCurveTo(fx - 1.4, -3.0, fx - 0.3, -3.8);
    ctx.moveTo(fx + 3.2, -4.0); ctx.quadraticCurveTo(fx + 1.4, -3.0, fx + 0.3, -3.8);
    ctx.stroke();
    // Khe miệng nếp gấp mở nhẹ theo nhịp talk
    ctx.fillStyle = "#1C0E05";
    ctx.beginPath();
    ctx.moveTo(fx - 3.5, -1.6);
    ctx.quadraticCurveTo(fx, -0.4 + talk * 1.4, fx + 3.5, -1.6);
    ctx.quadraticCurveTo(fx, -1.2 - talk * 0.4, fx - 3.5, -1.6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#221207";
    ctx.lineWidth = 0.85;
    ctx.stroke();
    ctx.restore();
    return true;
  }

  if (role === "harry" || role === "hermione" || role === "weasley" || role === "hagrid") {
    const isHagrid = role === "hagrid";
    const isRon = role === "weasley";
    _drawWizardPointedHat3D(ctx, {
      outlineCol,
      fillTop: isHagrid ? "#855836" : wp.hatHi || "#542228",
      fillMid: isHagrid ? "#5C3A21" : wp.hatFill,
      fillShade: isHagrid ? "#2E1A0D" : wp.hatShade,
      brimUnder: isHagrid ? "#1F1108" : "#120608",
      bandCol: isHagrid ? "#8C5E36" : isRon ? "#D86A24" : wp.hatBand,
      bandHi: isHagrid ? "#BD8A5A" : isRon ? "#FFA24E" : "#D6363E",
      buckleCol: wp.gold,
      buckleHi: wp.goldHi,
      gemCol: role === "harry" ? "#E8323C" : null,
      starCol: isHagrid ? null : wp.goldHi,
      skew,
      bend,
      clock,
      isDropped,
    });
    return true;
  }

  return false;
}

// -------------------------------------------------------------------------
// 2C. GRYFFINDOR FACE FRAMING (TÓC ÔM KHÍT ĐƯỜNG CONG ĐẦU–MÁ, 0 VÂY CHĨA NGANG!)
// -------------------------------------------------------------------------
function _drawGryffindorFaceFraming(ctx, role, rx, ry, outlineCol, clock, rig) {
  if (role !== "weasleyTwins") return false;
  const faceDir = rig && typeof rig.faceDir === "number" ? rig.faceDir : 0;
  const faceShift = rig && typeof rig.faceShift === "number" ? rig.faceShift : faceDir * 3.4;
  const vx = rig && typeof rig.vx === "number" ? rig.vx : 0;
  const inertia = Math.max(-1.4, Math.min(1.4, -vx * 0.0045));

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const cx0 = faceShift * 0.72;
  const topY = -ry * 1.84;
  const sw = Math.sin(clock * 3.8) * 0.32 + inertia * 0.45;
  const tG = ctx.createLinearGradient(cx0 - 5.5, topY - 3.6, cx0 + 5.5, topY + 2.4);
  tG.addColorStop(0, "#FF9A44");
  tG.addColorStop(0.45, "#E85E1E");
  tG.addColorStop(1, "#9E340E");
  ctx.fillStyle = tG;
  ctx.strokeStyle = outlineCol;
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(cx0 - 5.4, topY + 1.5);
  ctx.quadraticCurveTo(cx0 - 4.4, topY - 1.6, cx0 - 2.6 + sw * 0.3, topY - 3.0);
  ctx.quadraticCurveTo(cx0 - 1.6, topY - 1.2, cx0 - 0.6, topY - 1.4);
  ctx.quadraticCurveTo(cx0 + 0.5 + sw * 0.5, topY - 3.8, cx0 + 2.1 + sw * 0.4, topY - 2.2);
  ctx.quadraticCurveTo(cx0 + 3.8, topY - 3.0, cx0 + 4.8 + sw * 0.3, topY - 0.6);
  ctx.quadraticCurveTo(cx0 + 5.4, topY + 0.8, cx0 + 5.0, topY + 1.6);
  ctx.quadraticCurveTo(cx0 + 2.8, topY + 0.4, cx0 + 1.4, topY + 1.9);
  ctx.quadraticCurveTo(cx0 - 0.2, topY + 0.5, cx0 - 2.0, topY + 1.8);
  ctx.quadraticCurveTo(cx0 - 3.6, topY + 0.7, cx0 - 5.4, topY + 1.5);
  ctx.closePath();
  ctx.fill(); ctx.stroke();

  ctx.strokeStyle = "#FFD284";
  ctx.lineWidth = 0.58;
  ctx.beginPath();
  ctx.moveTo(cx0 - 2.5, topY - 0.8); ctx.quadraticCurveTo(cx0 + 0.2, topY - 2.2, cx0 + 2.8, topY - 0.6);
  ctx.stroke();
  ctx.restore();
  return true;
}

// -------------------------------------------------------------------------
// 2D. GRYFFINDOR BEARDS (Râu bạc dài nhiều lớp + khóa vàng Dumbledore · Râu xù rậm Hagrid)
// -------------------------------------------------------------------------
function _drawGryffindorBeard(ctx, role, pal, outlineCol, opts = null) {
  if (role !== "dumbledore" && role !== "hagrid") return false;
  const isDumbledore = role === "dumbledore";
  const clock = (opts && opts.clock) || 0;
  const vx = (opts && opts.vx) || 0;
  const isBellyUp = Boolean(opts && opts.isBellyUp);
  const my = typeof (opts && opts.mouthY) === "number" ? opts.mouthY : (isBellyUp ? 0.6 : 0.8);
  const wTop = typeof (opts && opts.spread) === "number" ? opts.spread : (isDumbledore ? 3.15 : 3.7);
  const baseLen = isDumbledore ? 7.9 : 6.1;
  const len = my > 1.3 ? baseLen - 0.7 : baseLen;
  const sway = Math.sin(clock * 3.8) * 0.36 + Math.max(-1.4, Math.min(1.4, -vx * 0.005));
  const tipX = sway * (isBellyUp ? 0.42 : 0.82);
  const tipY = my + len;

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  const bG = ctx.createLinearGradient(0, my, 0, tipY);
  if (isDumbledore) {
    bG.addColorStop(0, "#FFFFFF");
    bG.addColorStop(0.50, "#EBF2FC");
    bG.addColorStop(1, "#B9CDE2");
  } else {
    bG.addColorStop(0, "#6E462B");
    bG.addColorStop(0.52, "#462A18");
    bG.addColorStop(1, "#26150B");
  }

  ctx.fillStyle = bG;
  ctx.beginPath();
  ctx.moveTo(-wTop, my);
  ctx.quadraticCurveTo(-wTop * 0.5, my + 2.0, 0, my + 0.3);
  ctx.quadraticCurveTo(wTop * 0.5, my + 2.0, wTop, my);
  if (isDumbledore) {
    ctx.bezierCurveTo(wTop + 1.0, my + 2.1, wTop * 0.90 + sway * 0.35, my + len * 0.68, tipX, tipY);
    ctx.bezierCurveTo(-wTop * 0.90 + sway * 0.35, my + len * 0.68, -wTop - 1.0, my + 2.1, -wTop, my);
  } else {
    ctx.bezierCurveTo(wTop + 1.7, my + 1.9, wTop + 1.0, my + len * 0.80, 2.2 + tipX * 0.5, tipY - 0.5);
    ctx.quadraticCurveTo(tipX, tipY + 1.0, -2.2 + tipX * 0.5, tipY - 0.5);
    ctx.bezierCurveTo(-wTop - 1.0, my + len * 0.80, -wTop - 1.7, my + 1.9, -wTop, my);
  }
  ctx.closePath();
  ctx.fill();

  // Viền ngoài CHỈ chạy 2 bên & chóp dưới (giữ nguyên mép trên ω mịn!)
  ctx.strokeStyle = isDumbledore ? "#5D708C" : outlineCol;
  ctx.lineWidth = 0.92;
  ctx.beginPath();
  ctx.moveTo(wTop, my);
  if (isDumbledore) {
    ctx.bezierCurveTo(wTop + 1.0, my + 2.1, wTop * 0.90 + sway * 0.35, my + len * 0.68, tipX, tipY);
    ctx.bezierCurveTo(-wTop * 0.90 + sway * 0.35, my + len * 0.68, -wTop - 1.0, my + 2.1, -wTop, my);
  } else {
    ctx.bezierCurveTo(wTop + 1.7, my + 1.9, wTop + 1.0, my + len * 0.80, 2.2 + tipX * 0.5, tipY - 0.5);
    ctx.quadraticCurveTo(tipX, tipY + 1.0, -2.2 + tipX * 0.5, tipY - 0.5);
    ctx.bezierCurveTo(-wTop - 1.0, my + len * 0.80, -wTop - 1.7, my + 1.9, -wTop, my);
  }
  ctx.stroke();

  // Ria mép cong ω nổi nhẹ phía trên
  ctx.strokeStyle = isDumbledore ? "#9DB4CE" : "#805434";
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(-wTop, my);
  ctx.quadraticCurveTo(-wTop * 0.5, my + 2.0, 0, my + 0.3);
  ctx.quadraticCurveTo(wTop * 0.5, my + 2.0, wTop, my);
  ctx.stroke();

  if (isDumbledore) {
    // 3 nếp sợi râu bạc mềm + khóa vàng chạm nổi có ánh sáng trắng
    ctx.strokeStyle = "rgba(136, 162, 196, 0.55)";
    ctx.lineWidth = 0.58;
    ctx.beginPath();
    ctx.moveTo(-1.45, my + 2.2); ctx.quadraticCurveTo(-1.1 + sway * 0.2, my + len * 0.62, -0.35 + sway * 0.5, tipY - 1.2);
    ctx.moveTo(1.45, my + 2.2); ctx.quadraticCurveTo(1.1 + sway * 0.2, my + len * 0.62, 0.35 + sway * 0.5, tipY - 1.2);
    ctx.stroke();

    const cxT = sway * 0.45;
    const cyT = my + len * 0.62;
    ctx.fillStyle = "#F4CA56";
    ctx.strokeStyle = "#7D5410";
    ctx.lineWidth = 0.58;
    ctx.beginPath(); ctx.roundRect(cxT - 1.75, cyT, 3.5, 1.45, 0.55); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#FFFCE0";
    ctx.fillRect(cxT - 1.1, cyT + 0.25, 1.2, 0.45);
  } else {
    ctx.strokeStyle = "rgba(164, 114, 72, 0.54)";
    ctx.lineWidth = 0.68;
    ctx.beginPath();
    ctx.moveTo(-2.2, my + 2.1); ctx.quadraticCurveTo(-1.5, my + 3.8, -2.4, my + 4.7);
    ctx.moveTo(0, my + 1.8); ctx.quadraticCurveTo(0.6, my + 3.6, 0, my + 5.1);
    ctx.moveTo(2.2, my + 2.1); ctx.quadraticCurveTo(1.5, my + 3.8, 2.4, my + 4.7);
    ctx.stroke();
  }
  ctx.restore();
  return true;
}

// -------------------------------------------------------------------------
// 2E. GRYFFINDOR FACE GEAR (Kính Harry + Sẹo tia chớp sắc nét · Kính bán nguyệt Dumbledore)
// -------------------------------------------------------------------------
function _drawGryffindorFaceGear(ctx, role, pal, clock, faceDir, lookY) {
  const wp = getWizardPropPalette();
  const isBlackCoat = Boolean(pal && pal.isBlack);
  const ox = Math.max(-0.65, Math.min(0.65, faceDir * 0.42));
  const oy = Math.max(-0.65, Math.min(0.65, lookY * 0.28));

  if (role === "harry") {
    const frameCol = isBlackCoat ? wp.gold : "#1B181A";
    ctx.save();
    ctx.translate(ox, oy);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Vết sẹo tia chớp đỏ ánh vàng sắc gọn trên trán
    ctx.strokeStyle = isBlackCoat ? "#FFE06E" : "#D63024";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(2.7, -6.1); ctx.lineTo(1.4, -4.4); ctx.lineTo(2.9, -4.2); ctx.lineTo(1.7, -2.6);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255, 240, 182, 0.65)";
    ctx.lineWidth = 0.48;
    ctx.stroke();

    const rGlass = 3.5;
    [-5.8, 5.8].forEach((ex) => {
      const lg = ctx.createRadialGradient(ex - 1.2, -1.2, 0.4, ex, -0.15, rGlass);
      lg.addColorStop(0, "rgba(255, 255, 250, 0.34)");
      lg.addColorStop(1, "rgba(218, 232, 248, 0.08)");
      ctx.fillStyle = lg;
      ctx.beginPath(); ctx.arc(ex, -0.15, rGlass, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.78)";
      ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(ex - 2.0, -1.5); ctx.lineTo(ex - 0.8, -2.6); ctx.stroke();
      ctx.strokeStyle = frameCol;
      ctx.lineWidth = 1.22;
      ctx.beginPath(); ctx.arc(ex, -0.15, rGlass, 0, Math.PI * 2); ctx.stroke();
    });
    ctx.strokeStyle = frameCol;
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(-2.3, -0.35); ctx.quadraticCurveTo(0, -1.05, 2.3, -0.35);
    ctx.moveTo(-9.3, -0.4); ctx.lineTo(-10.5, -0.78);
    ctx.moveTo(9.3, -0.4); ctx.lineTo(10.5, -0.78);
    ctx.stroke();

    // Lóe sao 4 cánh Oculus Reparo nhỏ gọn trên cầu kính
    const rep = Math.pow(Math.max(0, Math.sin(clock * 1.15)), 12);
    if (rep > 0.14) {
      const sr = 1.9 * rep + 0.6;
      ctx.fillStyle = "#FFFDF0";
      ctx.beginPath();
      ctx.moveTo(0, -0.7 - sr); ctx.quadraticCurveTo(0, -0.7, sr, -0.7);
      ctx.quadraticCurveTo(0, -0.7, 0, -0.7 + sr); ctx.quadraticCurveTo(0, -0.7, -sr, -0.7);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    return true;
  }

  if (role === "dumbledore") {
    ctx.save();
    ctx.translate(ox, oy);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    [-5.6, 5.6].forEach((ex) => {
      ctx.fillStyle = "rgba(255, 250, 224, 0.24)";
      ctx.strokeStyle = "#F0C64E";
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.arc(ex, -0.1, 3.3, 0, Math.PI, false);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.72)";
      ctx.lineWidth = 0.62;
      ctx.beginPath(); ctx.moveTo(ex - 2.0, 0.8); ctx.lineTo(ex - 0.6, 1.9); ctx.stroke();
    });
    ctx.strokeStyle = "#F0C64E";
    ctx.lineWidth = 1.08;
    ctx.beginPath();
    ctx.moveTo(-2.3, -0.1); ctx.quadraticCurveTo(0, -0.82, 2.3, -0.1);
    ctx.moveTo(-8.9, -0.1); ctx.lineTo(-10.2, -0.5);
    ctx.moveTo(8.9, -0.1); ctx.lineTo(10.2, -0.5);
    ctx.stroke();
    ctx.restore();
    return true;
  }

  return false;
}

// -------------------------------------------------------------------------
// 2F. GRYFFINDOR WEAPONS & MULTI-LAYER VFX (Đủ 8 vai — DẸP SẠCH XÚC XÍCH ĐỎ & CỤC GLOW BỆT!)
// -------------------------------------------------------------------------
function _drawGryffindorWeapon(ctx, role, opts) {
  const { clock = 0, alert = false, outlineCol = "#24252C", st, wp } = opts;

  if (role === "dobby") {
    // Tất len sọc tự do (gót vá, cổ bo gân, mũi tất khâu) + Sóng xung kích phép Gia tinh sắc nét!
    ctx.fillStyle = "#F7EED6";
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(-2.1, -10.0); ctx.lineTo(2.3, -10.0); ctx.lineTo(2.3, -2.5);
    ctx.quadraticCurveTo(2.3, 0.1, 5.4, 0.3);
    ctx.quadraticCurveTo(6.6, 2.2, 4.4, 3.1);
    ctx.lineTo(-1.2, 2.5); ctx.quadraticCurveTo(-2.5, 1.4, -2.1, -2.0);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    // Cổ bo & sọc đỏ-vàng Gryffindor + gót & mũi vá đỏ
    ctx.fillStyle = "#B8242C";
    ctx.fillRect(-1.9, -8.3, 4.0, 1.5);
    ctx.fillStyle = "#F2C448";
    ctx.fillRect(-1.9, -6.3, 4.0, 1.4);
    ctx.fillStyle = "#C94842";
    ctx.beginPath(); ctx.arc(-0.9, 1.3, 1.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(4.8, 1.6, 1.15, 0, Math.PI * 2); ctx.fill();

    if (alert) {
      const rp = (clock * 2.2) % 1;
      const al = Math.sin(rp * Math.PI);
      ctx.strokeStyle = `rgba(164, 234, 255, ${(al * 0.92).toFixed(2)})`;
      ctx.lineWidth = 1.05;
      ctx.beginPath(); ctx.arc(0, -10.6, 2.0 + rp * 5.8, 0, Math.PI * 2); ctx.stroke();
      _drawWizardMagicVfx(ctx, 0, -10.6, "152, 228, 255", clock, { scale: 0.72, alert: true });
    }
    return true;
  }

  if (role === "hagrid") {
    // Ô hồng 3D múi dù có nan thép, đầu bọc đồng, cán gỗ sồi & chùm phép xanh-trắng bắn từ chóp ô!
    ctx.strokeStyle = "#3E2312";
    ctx.lineWidth = 2.0;
    ctx.beginPath(); ctx.moveTo(0, 3.6); ctx.lineTo(0, -14.8); ctx.stroke();
    ctx.strokeStyle = "#8C5832";
    ctx.lineWidth = 0.9;
    ctx.beginPath(); ctx.moveTo(0, 3.4); ctx.lineTo(0, -1.8); ctx.stroke();

    const ug = ctx.createLinearGradient(-3.4, -13.6, 3.4, -2.4);
    ug.addColorStop(0, "#FFC2D6");
    ug.addColorStop(0.5, "#F27DA4");
    ug.addColorStop(1, "#B8436A");
    ctx.fillStyle = ug;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(-3.2, -2.6);
    ctx.quadraticCurveTo(-1.8, -8.5, 0, -13.8);
    ctx.quadraticCurveTo(1.8, -8.5, 3.2, -2.6);
    ctx.quadraticCurveTo(1.6, -3.5, 0, -2.3);
    ctx.quadraticCurveTo(-1.6, -3.5, -3.2, -2.6);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Đường sống nan ô hồng sáng–tối
    ctx.strokeStyle = "rgba(116, 24, 56, 0.45)";
    ctx.lineWidth = 0.65;
    ctx.beginPath();
    ctx.moveTo(0, -13.6); ctx.lineTo(0, -2.5);
    ctx.moveTo(0, -13.6); ctx.lineTo(-1.6, -3.0);
    ctx.moveTo(0, -13.6); ctx.lineTo(1.6, -3.0);
    ctx.stroke();
    // Khâu đồng mũi ô
    ctx.fillStyle = "#F0C44C";
    ctx.fillRect(-0.7, -14.8, 1.4, 1.5);

    _drawWizardMagicVfx(ctx, 0, -15.4, "136, 228, 255", clock, { scale: alert ? 0.92 : 0.72, alert });
    return true;
  }

  if (role === "neville") {
    // Thanh gươm Gryffindor Ultra: lưỡi thép bạc tương phản cao, sống kiếm sắc, ánh lướt chéo & 3 hồng ngọc cắt giác!
    const swG = ctx.createLinearGradient(-1.9, -22, 1.9, -3);
    swG.addColorStop(0, "#FFFFFF");
    swG.addColorStop(0.32, "#E4EFFA");
    swG.addColorStop(0.52, "#7C93B0");
    swG.addColorStop(0.76, "#D6E6F8");
    swG.addColorStop(1, "#5A6E88");
    ctx.fillStyle = swG;
    ctx.strokeStyle = "#2E3D52";
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(0, -22.2);
    ctx.lineTo(1.85, -18.0);
    ctx.lineTo(1.4, -3.2);
    ctx.lineTo(-1.4, -3.2);
    ctx.lineTo(-1.85, -18.0);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Rãnh sống kiếm trung tâm & vệt lóe ánh thép chạy dọc lưỡi theo clock
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 0.72;
    ctx.beginPath(); ctx.moveTo(-0.35, -4.0); ctx.lineTo(-0.35, -18.2); ctx.stroke();
    const glP = (clock * 0.95) % 1;
    const glY = -4.2 - glP * 15.5;
    const glA = Math.sin(glP * Math.PI);
    if (glA > 0.12) {
      ctx.strokeStyle = `rgba(255, 255, 255, ${(glA * 0.92).toFixed(2)})`;
      ctx.lineWidth = 1.25;
      ctx.beginPath(); ctx.moveTo(-1.3, glY + 1.0); ctx.lineTo(1.3, glY - 1.2); ctx.stroke();
    }

    // Chắn kiếm cánh bạc uốn nhẹ + chuôi bọc da + 3 viên hồng ngọc cắt giác (1 ở chắn, 1 ở nắm, 1 ở chuôi!)
    ctx.fillStyle = "#EDF5FF";
    ctx.strokeStyle = "#344458";
    ctx.lineWidth = 0.78;
    ctx.beginPath();
    ctx.moveTo(-5.2, -3.6);
    ctx.quadraticCurveTo(0, -4.6, 5.2, -3.6);
    ctx.quadraticCurveTo(4.4, -2.0, 1.5, -2.2);
    ctx.lineTo(-1.5, -2.2);
    ctx.quadraticCurveTo(-4.4, -2.0, -5.2, -3.6);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = "#2E1A1E";
    ctx.fillRect(-1.1, -2.2, 2.2, 4.6);
    // 3 viên hồng ngọc máu cắt giác sáng bóng
    [[0, -3.2, 1.1], [0, 0.2, 0.72], [0, 3.0, 1.3]].forEach(([rx0, ry0, rr]) => {
      ctx.fillStyle = "#E62234";
      ctx.strokeStyle = "#5A0B14";
      ctx.lineWidth = 0.55;
      ctx.beginPath(); ctx.arc(rx0, ry0, rr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#FFC8CE";
      ctx.beginPath(); ctx.arc(rx0 - rr * 0.3, ry0 - rr * 0.3, rr * 0.32, 0, Math.PI * 2); ctx.fill();
    });
    if (alert) {
      _drawWizardMagicVfx(ctx, 0, -21.8, "255, 118, 96", clock, { scale: 0.78, alert: true });
    }
    return true;
  }

  if (role === "weasleyTwins") {
    // PHÁO HOA RỒNG LỬA TIỆM GIỠN WEASLEY ULTRA (Dẹp hẳn cục xúc xích đỏ!):
    // Ống pháo hoa hình rồng đỏ-vàng có vòng miệng đồng + chùm hoa lửa đa sắc bắn vọt thành tia hình quạt!
    const tubeG = ctx.createLinearGradient(-2.4, -9.5, 2.4, 2.0);
    tubeG.addColorStop(0, "#EE343E");
    tubeG.addColorStop(0.55, "#B01A24");
    tubeG.addColorStop(1, "#5E0B12");
    ctx.fillStyle = tubeG;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 0.95;
    ctx.beginPath();
    ctx.roundRect(-2.1, -9.4, 4.2, 11.4, 1.0);
    ctx.fill(); ctx.stroke();

    // Sọc chéo vàng kim & vòng miệng rồng bằng đồng cổ
    ctx.fillStyle = "#FFD654";
    ctx.beginPath();
    ctx.moveTo(-2.0, -7.2); ctx.lineTo(2.0, -5.8); ctx.lineTo(2.0, -4.4); ctx.lineTo(-2.0, -5.8);
    ctx.moveTo(-2.0, -3.6); ctx.lineTo(2.0, -2.2); ctx.lineTo(2.0, -0.8); ctx.lineTo(-2.0, -2.2);
    ctx.fill();
    // Vòng miệng pháo hoa loe vàng đồng + 2 tai rồng nhỏ
    ctx.fillStyle = "#F4C444";
    ctx.strokeStyle = "#6E460C";
    ctx.lineWidth = 0.68;
    ctx.beginPath(); ctx.roundRect(-2.6, -10.2, 5.2, 1.6, 0.5); ctx.fill(); ctx.stroke();

    // Chùm tia hoa lửa đa sắc bắn vọt hình quạt (Vàng · Cam · Hồng · Ngọc) + sao 4 cánh sắc nét!
    const colors = ["255, 232, 92", "255, 112, 48", "255, 86, 168", "96, 242, 198"];
    for (let k = 0; k < 5; k++) {
      const p = ((clock * 1.9) + k * 0.2) % 1;
      const al = Math.sin(p * Math.PI);
      if (al < 0.08) continue;
      const spreadA = (k - 2) * 0.36 + Math.sin(clock * 6 + k) * 0.08;
      const dist = 2.4 + p * (alert ? 8.8 : 6.4);
      const sx = Math.sin(spreadA) * dist;
      const sy = -10.4 - Math.cos(spreadA) * dist + p * p * 2.2;
      const col = colors[k % colors.length];
      // Đuôi tia bắn mảnh sắc nét
      ctx.strokeStyle = `rgba(${col}, ${(al * 0.85).toFixed(2)})`;
      ctx.lineWidth = 0.88;
      ctx.beginPath();
      ctx.moveTo(sx * 0.45, -10.4 + (sy + 10.4) * 0.45);
      ctx.lineTo(sx, sy);
      ctx.stroke();
      // Hạt sao 4 cánh nhỏ ở đầu mỗi tia pháo hoa
      const sr = (1.6 - p * 0.5) * (alert ? 1.15 : 1.0);
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.moveTo(sx, sy - sr); ctx.quadraticCurveTo(sx, sy, sx + sr, sy);
      ctx.quadraticCurveTo(sx, sy, sx, sy + sr); ctx.quadraticCurveTo(sx, sy, sx - sr, sy);
      ctx.closePath(); ctx.fill();
    }
    _drawWizardMagicVfx(ctx, 0, -11.0, "255, 168, 56", clock, { scale: 0.62, alert });
    return true;
  }

  if (role === "harry" || role === "dumbledore" || role === "weasley" || role === "hermione") {
    const isElder = role === "dumbledore";
    const isBrokenRon = role === "weasley";
    const isHermione = role === "hermione";
    const wandLen = isElder ? 15.2 : 13.4;

    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 2.85;
    ctx.beginPath();
    if (isBrokenRon) {
      ctx.moveTo(0, 3.0); ctx.lineTo(0, -5.6); ctx.lineTo(2.5, -12.8);
    } else {
      ctx.moveTo(0, 3.0); ctx.lineTo(0, -wandLen);
    }
    ctx.stroke();

    ctx.strokeStyle = isElder ? "#463126" : isHermione ? "#7A4C2C" : wp.wand;
    ctx.lineWidth = 1.65;
    ctx.stroke();
    // Vệt sáng gỗ dọc sống đũa
    ctx.strokeStyle = isElder ? "#7C5B48" : wp.wandHi;
    ctx.lineWidth = 0.55;
    ctx.beginPath();
    if (isBrokenRon) {
      ctx.moveTo(-0.3, 2.2); ctx.lineTo(-0.3, -5.2);
    } else {
      ctx.moveTo(-0.35, 2.4); ctx.lineTo(-0.35, -wandLen + 1.0);
    }
    ctx.stroke();

    // Khớp tay cầm chạm khắc / đốt Đũa Cơm Nguội 3D / dây leo đũa Hermione / băng dính Spellotape Ron
    if (isElder) {
      [-3.8, -7.4, -10.8].forEach((ny) => {
        ctx.fillStyle = "#5B4032";
        ctx.strokeStyle = "#221610";
        ctx.lineWidth = 0.6;
        ctx.beginPath(); ctx.ellipse(0, ny, 1.52, 1.15, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#A2826E";
        ctx.beginPath(); ctx.arc(-0.45, ny - 0.3, 0.38, 0, Math.PI * 2); ctx.fill();
      });
    } else if (isHermione) {
      ctx.strokeStyle = "#C69462";
      ctx.lineWidth = 0.65;
      ctx.beginPath();
      ctx.moveTo(-0.9, -2.0); ctx.quadraticCurveTo(1.1, -4.5, -0.9, -7.2); ctx.quadraticCurveTo(1.0, -9.4, -0.6, -11.2);
      ctx.stroke();
    } else if (isBrokenRon) {
      // Băng dính bạc Spellotape quấn chéo vết gãy
      ctx.fillStyle = "#EFF3F5";
      ctx.strokeStyle = "#7D8890";
      ctx.lineWidth = 0.65;
      ctx.beginPath(); ctx.roundRect(-1.7, -7.2, 3.6, 2.8, 0.5); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "rgba(96, 108, 118, 0.55)";
      ctx.lineWidth = 0.55;
      ctx.beginPath(); ctx.moveTo(-1.4, -6.5); ctx.lineTo(1.6, -5.0); ctx.moveTo(-1.4, -5.0); ctx.lineTo(1.6, -6.5); ctx.stroke();
    } else {
      // Tay cầm khắc gờ đồng cho Đũa Harry
      ctx.strokeStyle = "#D4A446";
      ctx.lineWidth = 0.72;
      ctx.beginPath(); ctx.moveTo(-0.9, -0.5); ctx.lineTo(0.9, -0.5); ctx.moveTo(-0.85, -2.2); ctx.lineTo(0.85, -2.2); ctx.stroke();
    }

    const tipX = isBrokenRon ? 2.5 : 0;
    const tipY = isBrokenRon ? -13.2 : -wandLen - 0.8;
    const vfxStyle = isElder ? "phoenix" : isBrokenRon ? "lightning" : "spell";
    _drawWizardMagicVfx(ctx, tipX, tipY, st.glowRgb || wp.magicRgb, clock, {
      scale: alert ? 1.05 : 0.84,
      alert: alert || isElder,
      style: vfxStyle,
    });
    return true;
  }

  return false;
}

// =========================================================================
// ĐỢT 3 — ĐỒ HỌA ULTRA 2.5D: TRỌN BỘ 7 VAI NHÀ SLYTHERIN
// (Draco · Snape · Lucius · Slughorn · Voldemort · Bellatrix · Umbridge)
// - Chất liệu tương phản cao: nhung đen, bạc cổ, ngọc lục bảo cắt giác, thủy tinh pha lê
// - Tóc mai ôm sát đường cong đầu–má (Snape, Lucius, Bellatrix, Umbridge), 0 vây chĩa ngang
// - VFX đa lớp sắc nét (_drawWizardMagicVfx), 0 shadowBlur, 0 Math.random()
// =========================================================================

// -------------------------------------------------------------------------
// 3A. SLYTHERIN BACK PROPS (Chổi Nimbus 2001 Draco · Khói hắc ám Voldemort)
// -------------------------------------------------------------------------
function _drawSlytherinBackProp(ctx, role, rx, ry, outlineCol, clock, runDir, backShiftX, moveMix, gait, onTopBack, rig) {
  const stepBob = Math.sin(gait) * 0.55 * moveMix;
  const s = onTopBack ? 1 : -runDir;
  const sway = Math.sin(clock * 4.2) * 0.045;

  if (role === "draco") {
    // Chổi đua Nimbus 2001 Ultra: thân gỗ mun đen bóng mũi bọc bạc sáng, bàn đạp bạc & bó cành mun-bạc khí động học!
    ctx.save();
    ctx.translate(onTopBack ? 0 : s * 2.4 + backShiftX * 0.55, -ry * 1.04 + stepBob);
    ctx.rotate((onTopBack ? -0.50 : s * 0.52) + sway);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Tia gió lục bảo–bạc sắc nét sau đuôi chổi khi lao nhanh
    if (moveMix > 0.25) {
      ctx.strokeStyle = `rgba(92, 242, 168, ${(0.58 * moveMix).toFixed(2)})`;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(18.5, -2.0); ctx.lineTo(24.0 + moveMix * 3.4, -2.5);
      ctx.moveTo(19.0, 1.6); ctx.lineTo(25.0 + moveMix * 2.6, 1.9);
      ctx.stroke();
    }

    // Thân chổi mun đen vuốt thuôn
    ctx.strokeStyle = "#060B09";
    ctx.lineWidth = 3.3;
    ctx.beginPath(); ctx.moveTo(-14.6, 0.2); ctx.quadraticCurveTo(-2, -0.65, 13.4, 0); ctx.stroke();

    const shaftG = ctx.createLinearGradient(-14, -1.6, 13, 1.6);
    shaftG.addColorStop(0, "#4A625B");
    shaftG.addColorStop(0.45, "#192420");
    shaftG.addColorStop(1, "#080D0B");
    ctx.strokeStyle = shaftG;
    ctx.lineWidth = 1.95;
    ctx.beginPath(); ctx.moveTo(-14.3, 0.2); ctx.quadraticCurveTo(-2, -0.65, 13.2, 0); ctx.stroke();

    // Đường sáng ánh thép dọc sống chổi
    ctx.strokeStyle = "rgba(222, 246, 252, 0.55)";
    ctx.lineWidth = 0.58;
    ctx.beginPath(); ctx.moveTo(-12.8, -0.35); ctx.quadraticCurveTo(-2, -1.1, 8.6, -0.4); ctx.stroke();

    // Mũi bọc bạc sáng bóng đặc trưng Nimbus 2001 + gờ bàn đạp bạc
    ctx.strokeStyle = "#EDF9FC";
    ctx.lineWidth = 1.9;
    ctx.beginPath(); ctx.moveTo(-14.4, 0.2); ctx.lineTo(-9.8, -0.1); ctx.stroke();
    ctx.strokeStyle = "#A4C6D0";
    ctx.lineWidth = 0.92;
    ctx.beginPath(); ctx.moveTo(5.6, 0.5); ctx.lineTo(7.4, 2.7); ctx.lineTo(9.2, 2.5); ctx.stroke();

    // Bó cành mun-bạc tỉa khí động học sắc cạnh + 2 đai bạc khắc lục bảo
    const tailG = ctx.createLinearGradient(8.5, -4.4, 19.6, 4.4);
    tailG.addColorStop(0, "#435952");
    tailG.addColorStop(0.55, "#1E2B27");
    tailG.addColorStop(1, "#0B1210");
    ctx.fillStyle = tailG;
    ctx.strokeStyle = "#080E0C";
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(8.5, -1.35);
    ctx.quadraticCurveTo(13.6, -4.5, 19.2, -3.4);
    ctx.lineTo(17.5, -1.4);
    ctx.lineTo(20.0, 0);
    ctx.lineTo(17.5, 1.4);
    ctx.lineTo(19.2, 3.4);
    ctx.quadraticCurveTo(13.6, 4.5, 8.5, 1.35);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Sợi cành ánh bạc tỉa mảnh
    ctx.strokeStyle = "rgba(206, 238, 246, 0.48)";
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.moveTo(10.4, -1.1); ctx.lineTo(18.0, -2.4);
    ctx.moveTo(10.4, 0); ctx.lineTo(19.2, 0);
    ctx.moveTo(10.4, 1.1); ctx.lineTo(18.0, 2.4);
    ctx.stroke();

    // 2 đai bạc ôm bó cành + điểm sáng lục bảo nhỏ
    ctx.strokeStyle = "#E6F6FA";
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.moveTo(9.1, -1.9); ctx.lineTo(9.1, 1.9);
    ctx.moveTo(11.0, -2.3); ctx.lineTo(11.0, 2.3);
    ctx.stroke();
    ctx.fillStyle = "#32EE8E";
    ctx.beginPath(); ctx.arc(10.05, 0, 0.72, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    return true;
  }

  if (role === "voldemort" && !onTopBack) {
    // 2 làn khói Tử Thần Thực Tử đen–xanh lục uốn lượn phía sau lưng (sắc nét, không mờ bệt!)
    const trailDir = -runDir;
    ctx.save();
    ctx.lineCap = "round";
    for (let k = 0; k < 2; k++) {
      const side = k === 0 ? -1 : 1;
      const p = ((clock * 0.9) + k * 0.5) % 1;
      const al = Math.sin(p * Math.PI);
      if (al < 0.08) continue;
      const x0 = side * (rx * 0.84) + backShiftX * 0.4;
      const y0 = -ry * 0.46;
      const x1 = x0 + (side * 3.8 + trailDir * (2.6 + moveMix * 5.2)) * p;
      const y1 = y0 - 7.4 * p;
      ctx.strokeStyle = `rgba(14, 24, 19, ${(al * 0.78).toFixed(2)})`;
      ctx.lineWidth = 2.0 - p * 0.8;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(x0 + side * 2.2, (y0 + y1) * 0.5, x1, y1);
      ctx.stroke();
      ctx.strokeStyle = `rgba(62, 252, 128, ${(al * 0.55).toFixed(2)})`;
      ctx.lineWidth = 0.65;
      ctx.stroke();
    }
    ctx.restore();
    return true;
  }

  return false;
}

// -------------------------------------------------------------------------
// 3B. SLYTHERIN HEADGEAR (Draco · Snape · Lucius · Slughorn · Umbridge)
// -------------------------------------------------------------------------
function _drawSlytherinHat(ctx, role, outlineCol, clock, isDropped, rig) {
  const wp = getWizardPropPalette();
  const faceDir = isDropped ? 0 : ((rig && typeof rig.faceDir === "number") ? rig.faceDir : 0);
  const skew = faceDir * 1.3;
  const bend = isDropped ? 1 : (Math.abs(faceDir) > 0.08 ? -Math.sign(faceDir) * Math.min(1, 0.48 + Math.abs(faceDir) * 0.72) : 1);

  if (role === "draco") {
    _drawWizardPointedHat3D(ctx, {
      outlineCol,
      fillTop: "#244A39",
      fillMid: "#11261C",
      fillShade: "#07120D",
      brimUnder: "#040A07",
      bandCol: "#146B40",
      bandHi: "#28A866",
      buckleCol: "#E4F4FA",
      buckleHi: "#FFFFFF",
      gemCol: "#26EE88",
      starCol: "#E8FFF5",
      skew,
      bend,
      clock,
      isDropped,
    });
    return true;
  }

  if (role === "snape") {
    // Mũ Bậc thầy Độc dược 3D: sắc tối sâu, viền chỉ bạc lạnh + ghim cài lọ độc dược thủy tinh phát sáng ngọc lục bảo!
    _drawWizardPointedHat3D(ctx, {
      outlineCol: "#080D0B",
      fillTop: "#253832",
      fillMid: "#111B18",
      fillShade: "#060A09",
      brimUnder: "#030605",
      bandCol: "#173329",
      bandHi: "#2C5848",
      buckleCol: "#C6DFE8",
      buckleHi: "#F6FDFF",
      gemCol: null,
      starCol: null,
      skew,
      bend,
      clock,
      isDropped,
    });
    // Ghim lọ độc dược mini phát sáng ngọc lục bảo thay khóa giữa băng mũ
    ctx.save();
    const gx = skew * 0.32;
    const pulse = 0.72 + 0.28 * Math.sin(clock * 4.8);
    ctx.fillStyle = `rgba(64, 244, 158, ${(0.35 * pulse).toFixed(2)})`;
    ctx.beginPath(); ctx.arc(gx, -1.2, 3.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#2AE888";
    ctx.strokeStyle = "#0A2016";
    ctx.lineWidth = 0.75;
    ctx.beginPath(); ctx.arc(gx, -1.1, 1.55, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#E8FFF5";
    ctx.beginPath(); ctx.arc(gx - 0.45, -1.55, 0.48, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    return true;
  }

  if (role === "lucius") {
    // Vương miện Rắn Bạc quý tộc 3D chạm khắc đối xứng + Viên Ngọc Lục Bảo cắt giác trung tâm tỏa tia sáng mảnh!
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    if (!isDropped) {
      ctx.fillStyle = "rgba(6, 16, 12, 0.28)";
      ctx.beginPath(); ctx.ellipse(0, 1.4, 7.8, 1.55, 0, 0, Math.PI * 2); ctx.fill();
    }

    const pulse = 0.75 + 0.25 * Math.sin(clock * 4.2);
    const gx = skew * 0.48;
    const halo = ctx.createRadialGradient(gx, -3.2, 0.5, gx, -3.2, 7.6);
    halo.addColorStop(0, `rgba(128, 252, 192, ${(0.58 * pulse).toFixed(2)})`);
    halo.addColorStop(1, "rgba(24, 160, 96, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(gx, -3.2, 7.6, 0, Math.PI * 2); ctx.fill();

    // Khung vương miện bạc 3 sắc độ tương phản kim loại cao
    const cG = ctx.createLinearGradient(-9.0, -7.8, 9.0, 1.8);
    cG.addColorStop(0, "#7E9CA8");
    cG.addColorStop(0.28, "#F8FEFF");
    cG.addColorStop(0.52, "#BCD6E0");
    cG.addColorStop(0.76, "#F4FCFF");
    cG.addColorStop(1, "#6C8996");
    ctx.fillStyle = cG;
    ctx.strokeStyle = "#162622";
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(-7.2, 0.9);
    ctx.lineTo(-9.0 + skew * 0.28, -5.6);
    ctx.quadraticCurveTo(-5.8 + skew * 0.35, -3.4, -4.0 + skew * 0.4, -2.0);
    ctx.lineTo(gx, -7.8);
    ctx.lineTo(4.0 + skew * 0.4, -2.0);
    ctx.quadraticCurveTo(5.8 + skew * 0.35, -3.4, 9.0 + skew * 0.28, -5.6);
    ctx.lineTo(7.2, 0.9);
    ctx.quadraticCurveTo(skew * 0.2, 2.2, -7.2, 0.9);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Đường khắc gờ đế vương miện + 2 đầu rắn bạc nhỏ chạm nổi hai bên
    ctx.strokeStyle = "#5B7884";
    ctx.lineWidth = 0.65;
    ctx.beginPath(); ctx.moveTo(-6.6, -0.1); ctx.quadraticCurveTo(0, 1.1, 6.6, -0.1); ctx.stroke();
    ctx.fillStyle = "#2AE888";
    ctx.beginPath();
    ctx.arc(-5.6 + skew * 0.3, -2.6, 0.72, 0, Math.PI * 2);
    ctx.arc(5.6 + skew * 0.3, -2.6, 0.72, 0, Math.PI * 2);
    ctx.fill();

    // Viên Ngọc Lục Bảo cắt giác hình thoi trung tâm + mặt giác phản quang trắng sắc nét
    const emG = ctx.createLinearGradient(gx - 2.0, -5.8, gx + 2.0, 0.2);
    emG.addColorStop(0, "#A8FFD4");
    emG.addColorStop(0.45, "#1DD478");
    emG.addColorStop(1, "#0B5C34");
    ctx.fillStyle = emG;
    ctx.strokeStyle = "#082416";
    ctx.lineWidth = 0.72;
    ctx.beginPath();
    ctx.moveTo(gx, -5.8); ctx.lineTo(gx + 2.1, -2.7); ctx.lineTo(gx, 0.4); ctx.lineTo(gx - 2.1, -2.7);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.78)";
    ctx.lineWidth = 0.55;
    ctx.beginPath();
    ctx.moveTo(gx - 1.0, -2.7); ctx.lineTo(gx, -4.6); ctx.lineTo(gx + 0.9, -2.7);
    ctx.stroke();
    ctx.restore();
    return true;
  }

  if (role === "slughorn") {
    // Mũ nhung quý tộc thấp (Velvet Smoking Cap) 4 múi nhung lục bảo + dải gấm vàng kim + nút đỉnh vàng!
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    if (!isDropped) {
      ctx.fillStyle = "rgba(8, 20, 14, 0.26)";
      ctx.beginPath(); ctx.ellipse(0, 1.3, 7.6, 1.55, 0, 0, Math.PI * 2); ctx.fill();
    }

    const sg = ctx.createLinearGradient(-7.0, -6.4, 7.0, 1.6);
    sg.addColorStop(0, "#3A8461");
    sg.addColorStop(0.45, "#1E4E38");
    sg.addColorStop(1, "#0D2419");
    ctx.fillStyle = sg;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-6.6, 0.9);
    ctx.bezierCurveTo(-7.0, -2.6, -5.2, -5.6, skew * 0.35, -6.2);
    ctx.bezierCurveTo(5.2, -5.6, 7.0, -2.6, 6.6, 0.9);
    ctx.quadraticCurveTo(0, 2.2, -6.6, 0.9);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Đường múi nhung mềm + dải gấm vàng kim
    ctx.strokeStyle = "rgba(8, 22, 14, 0.36)";
    ctx.lineWidth = 0.75;
    [-2.8, 0.2, 3.0].forEach((mx) => {
      ctx.beginPath(); ctx.moveTo(mx, 0.5); ctx.quadraticCurveTo(mx * 0.85, -3.0, mx * 0.35 + skew * 0.35, -6.0); ctx.stroke();
    });
    const bg = ctx.createLinearGradient(-6.6, -0.5, 6.6, 1.2);
    bg.addColorStop(0, "#A07622"); bg.addColorStop(0.45, "#F6D468"); bg.addColorStop(1, "#8A6218");
    ctx.fillStyle = bg;
    ctx.strokeStyle = "#48320A";
    ctx.lineWidth = 0.68;
    ctx.beginPath();
    ctx.moveTo(-6.6, 0.9); ctx.quadraticCurveTo(0, 2.2, 6.6, 0.9);
    ctx.lineTo(6.4, -0.8); ctx.quadraticCurveTo(0, 0.45, -6.4, -0.8);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Nút đỉnh vàng sáng bóng
    ctx.fillStyle = "#FFE68A";
    ctx.strokeStyle = "#6E4A10";
    ctx.lineWidth = 0.62;
    ctx.beginPath(); ctx.arc(skew * 0.35, -6.4, 1.15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
    return true;
  }

  if (role === "umbridge") {
    // Nơ nhung đỏ đô 2 tầng 3D bồng bềnh (có nếp nhăn lụa, bóng đổ & 2 đuôi nơ nhỏ mềm)
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // 2 đuôi nơ rủ ngắn phía sau
    ctx.fillStyle = "#921436";
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 0.95;
    ctx.beginPath();
    ctx.moveTo(-1.0, 0.2); ctx.lineTo(-4.8, 3.2); ctx.lineTo(-3.0, 3.6); ctx.lineTo(-0.4, 0.8);
    ctx.moveTo(1.0, 0.2); ctx.lineTo(4.8, 3.2); ctx.lineTo(3.0, 3.6); ctx.lineTo(0.4, 0.8);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // 2 cánh nơ bồng có chuyển sắc nhung đỏ-hồng
    const bowG = ctx.createLinearGradient(-7.2, -4.5, 7.2, 2.6);
    bowG.addColorStop(0, "#F24672");
    bowG.addColorStop(0.5, "#BE1E48");
    bowG.addColorStop(1, "#7A0D2A");
    ctx.fillStyle = bowG;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(0, -0.9); ctx.bezierCurveTo(-4.6, -5.4, -8.0, -3.4, -7.2, -0.1); ctx.bezierCurveTo(-6.4, 2.8, -3.4, 2.4, 0, 0.4);
    ctx.moveTo(0, -0.9); ctx.bezierCurveTo(4.6, -5.4, 8.0, -3.4, 7.2, -0.1); ctx.bezierCurveTo(6.4, 2.8, 3.4, 2.4, 0, 0.4);
    ctx.fill(); ctx.stroke();

    // Nếp nhún bên trong 2 cánh nơ + highlight mềm
    ctx.strokeStyle = "rgba(84, 6, 26, 0.55)";
    ctx.lineWidth = 0.72;
    ctx.beginPath();
    ctx.moveTo(-1.4, -0.2); ctx.lineTo(-4.6, -0.9);
    ctx.moveTo(1.4, -0.2); ctx.lineTo(4.6, -0.9);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255, 206, 222, 0.52)";
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.moveTo(-2.2, -2.1); ctx.quadraticCurveTo(-4.8, -2.8, -5.8, -1.2);
    ctx.moveTo(2.2, -2.1); ctx.quadraticCurveTo(4.8, -2.8, 5.8, -1.2);
    ctx.stroke();

    // Nút thắt giữa hình chữ nhật bo tròn nổi bóng
    ctx.fillStyle = "#E63864";
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 0.95;
    ctx.beginPath(); ctx.roundRect(-1.55, -1.5, 3.1, 2.7, 0.9); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#FFC4D4";
    ctx.beginPath(); ctx.arc(-0.45, -0.6, 0.52, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    return true;
  }

  return false;
}

// -------------------------------------------------------------------------
// 3C. SLYTHERIN FACE FRAMING (TÓC ÔM SÁT ĐƯỜNG CONG ĐẦU–MÁ, 0 VÂY CHĨA NGANG!)
// -------------------------------------------------------------------------
function _drawSlytherinFaceFraming(ctx, role, rx, ry, outlineCol, clock, rig) {
  // Giữ khuôn mặt tròn sạch sẽ của Nori (bỏ toàn bộ mảng tóc mai/mũ trùm 2 bên má)
  return false;
}

// -------------------------------------------------------------------------
// 3D. SLYTHERIN CREATURE EYES (Mắt rắn đỏ khe dọc sâu khối cho Voldemort)
// -------------------------------------------------------------------------
function _drawSlytherinCreatureEyes(ctx, role, faceDir = 0, clock = 0, lookY = 0) {
  if (role !== "voldemort") return false;
  const pulse = 0.80 + 0.20 * Math.sin(clock * 6.4);
  const tx = Math.max(-0.55, Math.min(0.55, faceDir * 0.38));
  const ty = Math.max(-0.48, Math.min(0.48, lookY * 0.25));
  ctx.save();
  [-5.8, 5.8].forEach((ex) => {
    const ey = -0.22 + ty * 0.45;
    const g = ctx.createRadialGradient(ex, ey, 0.4, ex, ey, 3.8);
    g.addColorStop(0, `rgba(255, 56, 48, ${(0.56 * pulse).toFixed(2)})`);
    g.addColorStop(1, "rgba(180, 20, 24, 0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(ex, ey, 3.8, 0, Math.PI * 2); ctx.fill();

    // Viền hốc mắt rắn tối + tròng đỏ lửa chuyển sắc
    const irG = ctx.createRadialGradient(ex + tx * 0.3, ey + ty * 0.2, 0.3, ex, ey, 2.3);
    irG.addColorStop(0, "#FF9A6A");
    irG.addColorStop(0.52, "#E0262A");
    irG.addColorStop(1, "#6A0C12");
    ctx.fillStyle = irG;
    ctx.strokeStyle = "#140608";
    ctx.lineWidth = 0.88;
    ctx.beginPath(); ctx.ellipse(ex, ey, 2.3, 2.3, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // Đồng tử khe dọc sắc như lưỡi dao + điểm phản quang trắng mảnh
    ctx.fillStyle = "#080304";
    ctx.beginPath();
    ctx.moveTo(ex + tx, ey - 1.75);
    ctx.quadraticCurveTo(ex + tx + 0.52, ey, ex + tx, ey + 1.75);
    ctx.quadraticCurveTo(ex + tx - 0.52, ey, ex + tx, ey - 1.75);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
    ctx.beginPath(); ctx.arc(ex - 0.72, ey - 0.82, 0.48, 0, Math.PI * 2); ctx.fill();
  });
  ctx.restore();
  return true;
}

// -------------------------------------------------------------------------
// 3E. SLYTHERIN WEAPONS & MULTI-LAYER VFX (Đủ 7 vai Ultra!)
// -------------------------------------------------------------------------
function _drawSlytherinWeapon(ctx, role, opts) {
  const { clock = 0, alert = false, outlineCol = "#24252C", st, wp } = opts;

  if (role === "lucius") {
    // Cây gậy Đầu Rắn Bạc 3D điêu khắc + mắt Ngọc Lục Bảo phát sáng + vòng cổ ngữ nhỏ!
    ctx.strokeStyle = "#0A0E12";
    ctx.lineWidth = 3.1;
    ctx.beginPath(); ctx.moveTo(0, 4.6); ctx.lineTo(0, -13.2); ctx.stroke();
    ctx.strokeStyle = "#202830";
    ctx.lineWidth = 1.65;
    ctx.stroke();
    // Khâu bạc nối cổ gậy
    ctx.strokeStyle = "#E8F6FA";
    ctx.lineWidth = 2.0;
    ctx.beginPath(); ctx.moveTo(0, -10.8); ctx.lineTo(0, -12.6); ctx.stroke();

    // Đầu rắn hổ mang điêu khắc bạc 3 sắc độ + vảy sống mũi + hàm hơi há
    const sg = ctx.createLinearGradient(-3.0, -17.6, 4.2, -11.4);
    sg.addColorStop(0, "#FFFFFF");
    sg.addColorStop(0.48, "#D4E8F0");
    sg.addColorStop(1, "#6C8998");
    ctx.fillStyle = sg;
    ctx.strokeStyle = "#162422";
    ctx.lineWidth = 0.95;
    ctx.beginPath();
    ctx.moveTo(-2.6, -12.2);
    ctx.bezierCurveTo(-2.8, -16.2, 0.8, -18.0, 4.2, -14.8);
    ctx.lineTo(2.4, -13.6);
    ctx.lineTo(3.6, -12.8);
    ctx.quadraticCurveTo(1.6, -11.2, -2.6, -12.2);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Đường khắc gờ vảy & mắt ngọc lục bảo lấp lánh
    ctx.strokeStyle = "rgba(84, 114, 126, 0.65)";
    ctx.lineWidth = 0.55;
    ctx.beginPath(); ctx.moveTo(-1.2, -14.2); ctx.quadraticCurveTo(0.8, -15.4, 2.4, -14.6); ctx.stroke();
    ctx.fillStyle = "#26F08A";
    ctx.strokeStyle = "#082416";
    ctx.lineWidth = 0.45;
    ctx.beginPath(); ctx.arc(1.25, -14.5, 0.92, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath(); ctx.arc(1.0, -14.8, 0.3, 0, Math.PI * 2); ctx.fill();

    if (alert) {
      _drawWizardMagicVfx(ctx, 1.5, -15.2, "108, 244, 182", clock, { scale: 0.72, alert: true });
    }
    return true;
  }

  if (role === "slughorn") {
    // Lọ Phúc Lạc Dược (Felix Felicis) pha lê đồng hồ cát 3D + phản quang thủy tinh + bọt vàng bay lên!
    const pulse = 0.76 + 0.24 * Math.sin(clock * 5.2);
    const halo = ctx.createRadialGradient(0, -6.6, 0.6, 0, -6.6, 7.0);
    halo.addColorStop(0, `rgba(255, 250, 188, ${(0.72 * pulse).toFixed(2)})`);
    halo.addColorStop(0.55, `rgba(255, 198, 56, ${(0.28 * pulse).toFixed(2)})`);
    halo.addColorStop(1, "rgba(255, 180, 32, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(0, -6.6, 7.0, 0, Math.PI * 2); ctx.fill();

    // Chất lỏng Phúc Lạc Dược vàng óng chuyển sắc bên trong bình đồng hồ cát
    const flG = ctx.createLinearGradient(-2.8, -10.5, 2.8, -2.5);
    flG.addColorStop(0, "#FFFBC8");
    flG.addColorStop(0.45, "#FFD94C");
    flG.addColorStop(1, "#C88412");
    ctx.fillStyle = flG;
    ctx.strokeStyle = "#6E4A10";
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-2.5, -2.6);
    ctx.quadraticCurveTo(-3.0, -5.2, -1.0, -6.7);
    ctx.quadraticCurveTo(-2.6, -8.4, -2.0, -10.4);
    ctx.lineTo(2.0, -10.4);
    ctx.quadraticCurveTo(2.6, -8.4, 1.0, -6.7);
    ctx.quadraticCurveTo(3.0, -5.2, 2.5, -2.6);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Đường phản quang thủy tinh trắng cong sắc nét + nút bần gỗ
    ctx.strokeStyle = "rgba(255, 255, 255, 0.88)";
    ctx.lineWidth = 0.72;
    ctx.beginPath();
    ctx.moveTo(-1.5, -3.5); ctx.quadraticCurveTo(-1.9, -4.8, -1.0, -5.8);
    ctx.moveTo(-1.2, -8.0); ctx.lineTo(-1.2, -9.6);
    ctx.stroke();

    ctx.fillStyle = "#B87C44";
    ctx.strokeStyle = "#4A2C12";
    ctx.lineWidth = 0.65;
    ctx.beginPath(); ctx.roundRect(-1.2, -11.9, 2.4, 1.7, 0.45); ctx.fill(); ctx.stroke();

    // 2 hạt ánh sáng vàng may mắn bay lượn quanh miệng lọ
    for (let k = 0; k < 2; k++) {
      const mp = ((clock * 1.2) + k * 0.5) % 1;
      const al = Math.sin(mp * Math.PI);
      if (al > 0.1) {
        ctx.fillStyle = `rgba(255, 252, 212, ${al.toFixed(2)})`;
        ctx.beginPath(); ctx.arc(Math.sin(clock * 4 + k * 2.5) * 2.4, -11.5 - mp * 4.5, 0.75, 0, Math.PI * 2); ctx.fill();
      }
    }
    return true;
  }

  if (role === "umbridge") {
    // Bút Lông Ngỗng Máu 3D: tán lông vũ hồng-đỏ tỉa khía từng sợi, sống lông bạc & giọt mực đỏ nhỏ ở ngòi!
    ctx.strokeStyle = "#2E0C14";
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(0, 2.4); ctx.lineTo(0.4, -12.6); ctx.stroke();
    ctx.strokeStyle = "#F4D4DC";
    ctx.lineWidth = 0.65;
    ctx.beginPath(); ctx.moveTo(0.1, 0.4); ctx.lineTo(0.4, -12.4); ctx.stroke();

    const qG = ctx.createLinearGradient(-3.4, -14.8, 3.6, -4.2);
    qG.addColorStop(0, "#FFC2D4");
    qG.addColorStop(0.5, "#E84472");
    qG.addColorStop(1, "#8A1236");
    ctx.fillStyle = qG;
    ctx.strokeStyle = "#4A0E22";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(0.1, -4.2);
    ctx.quadraticCurveTo(-3.2, -7.2, -2.2, -9.8);
    ctx.lineTo(-0.8, -9.4);
    ctx.lineTo(-2.4, -11.4);
    ctx.quadraticCurveTo(-0.8, -13.8, 0.6, -15.0);
    ctx.quadraticCurveTo(3.4, -11.6, 2.2, -9.0);
    ctx.lineTo(1.1, -8.8);
    ctx.lineTo(2.4, -7.4);
    ctx.quadraticCurveTo(2.2, -5.2, 0.4, -4.2);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Ngòi thép & giọt mực đỏ thẫm
    ctx.fillStyle = "#E81C32";
    ctx.strokeStyle = "#5A0812";
    ctx.lineWidth = 0.55;
    ctx.beginPath();
    ctx.moveTo(0, 1.4); ctx.quadraticCurveTo(1.3, 3.2, 0, 3.8); ctx.quadraticCurveTo(-1.3, 3.2, 0, 1.4);
    ctx.fill(); ctx.stroke();
    if (alert) {
      _drawWizardMagicVfx(ctx, 0.5, -15.2, "255, 114, 156", clock, { scale: 0.72, alert: true });
    }
    return true;
  }

  if (role === "draco" || role === "snape" || role === "voldemort" || role === "bellatrix") {
    const isVoldy = role === "voldemort";
    const isBella = role === "bellatrix";
    const isSnape = role === "snape";
    const wandLen = isVoldy ? 15.2 : 13.6;

    ctx.strokeStyle = "#080B0A";
    ctx.lineWidth = 2.85;
    ctx.beginPath();
    if (isBella) {
      ctx.moveTo(0, 3.0); ctx.quadraticCurveTo(-2.8, -5.2, 1.5, -13.4);
    } else {
      ctx.moveTo(0, 3.0); ctx.lineTo(0, -wandLen);
    }
    ctx.stroke();

    ctx.strokeStyle = isVoldy ? "#E4DAC6" : isBella ? "#2D2434" : "#1D2622";
    ctx.lineWidth = 1.65;
    ctx.stroke();
    ctx.strokeStyle = isVoldy ? "#FFFFFF" : isBella ? "#6E5A7E" : "#567066";
    ctx.lineWidth = 0.55;
    ctx.beginPath();
    if (isBella) {
      ctx.moveTo(-0.35, 2.4); ctx.quadraticCurveTo(-3.0, -5.2, 1.2, -12.8);
    } else {
      ctx.moveTo(-0.35, 2.4); ctx.lineTo(-0.35, -wandLen + 1.0);
    }
    ctx.stroke();

    if (isVoldy) {
      // 3 đốt xương nổi 3D trên Đũa Cơm Nguội Hắc Ám
      [-3.8, -7.4, -10.8].forEach((ny) => {
        ctx.fillStyle = "#CFC5B2";
        ctx.strokeStyle = "#3E382E";
        ctx.lineWidth = 0.6;
        ctx.beginPath(); ctx.ellipse(0, ny, 1.52, 1.15, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath(); ctx.arc(-0.45, ny - 0.3, 0.36, 0, Math.PI * 2); ctx.fill();
      });
    } else if (role === "draco" || isSnape) {
      // Khớp bạc chạm khắc cổ ở tay cầm
      ctx.strokeStyle = "#DCEEF4";
      ctx.lineWidth = 0.78;
      ctx.beginPath(); ctx.moveTo(-0.95, -0.6); ctx.lineTo(0.95, -0.6); ctx.moveTo(-0.9, -2.3); ctx.lineTo(0.9, -2.3); ctx.stroke();
    }

    const tipX = isBella ? 1.5 : 0;
    const tipY = isBella ? -13.8 : -wandLen - 0.8;
    const vfxStyle = isVoldy || isBella ? "lightning" : isSnape ? "smoke" : "spell";
    _drawWizardMagicVfx(ctx, tipX, tipY, st.glowRgb || wp.magicRgb, clock, {
      scale: alert || isVoldy ? 1.02 : 0.84,
      alert: alert || isVoldy,
      style: vfxStyle,
    });
    return true;
  }

  return false;
}

// =========================================================================
// ĐỢT 4 — ĐỒ HỌA ULTRA 2.5D: TRỌN BỘ 7 VAI NHÀ RAVENCLAW
// (Luna · Học giả Ravenclaw · Lockhart · Cho Chang · Helena · Flitwick · Trelawney)
// - Chất liệu tương phản cao: lụa sapphire, đồng cổ, bạc ánh trăng, thủy tinh Spectrespecs, sương hồn ma
// - Tóc mai & khăn choàng ôm sát đường cong đầu–má (0 vây chĩa ngang)
// - VFX đa lớp sắc nét (_drawWizardMagicVfx), 0 shadowBlur, 0 Math.random()
// =========================================================================

// -------------------------------------------------------------------------
// 4A. RAVENCLAW BACK PROPS (Sương hồn ma Helena · Dải ruy-băng lụa Cho Chang)
// -------------------------------------------------------------------------
function _drawRavenclawBackProp(ctx, role, rx, ry, outlineCol, clock, runDir, backShiftX, moveMix, gait, onTopBack, rig) {
  const stepBob = Math.sin(gait) * 0.55 * moveMix;
  const trailDir = -runDir;

  if (role === "helena" && !onTopBack) {
    // Dải sương hồn ma xanh băng bán trong suốt uốn lượn mềm sau lưng Bà Xám
    ctx.save();
    ctx.lineCap = "round";
    for (let k = 0; k < 2; k++) {
      const side = k === 0 ? -1 : 1;
      const p = ((clock * 0.72) + k * 0.5) % 1;
      const al = Math.sin(p * Math.PI);
      if (al < 0.08) continue;
      const x0 = side * (rx * 0.80) + backShiftX * 0.4;
      const y0 = -ry * 0.50;
      const x1 = x0 + (side * 3.4 + trailDir * (2.2 + moveMix * 4.8)) * p;
      const y1 = y0 - 7.8 * p;
      ctx.strokeStyle = `rgba(196, 238, 255, ${(al * 0.62).toFixed(2)})`;
      ctx.lineWidth = 2.2 - p * 0.9;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(x0 + side * 2.0, (y0 + y1) * 0.5, x1, y1);
      ctx.stroke();
      ctx.strokeStyle = `rgba(255, 255, 255, ${(al * 0.72).toFixed(2)})`;
      ctx.lineWidth = 0.6;
      ctx.stroke();
    }
    ctx.restore();
    return true;
  }

  if (role === "cho" && onTopBack) {
    // 2 dải đuôi nơ lụa xanh sapphire viền đồng mềm bay phía sau đầu khi quay lưng
    const sw = Math.sin(clock * 4.4) * 1.1;
    ctx.save();
    ctx.translate(0, -ry * 1.62 + stepBob);
    ctx.lineCap = "round";
    [-1, 1].forEach((side) => {
      ctx.strokeStyle = "#1E4C96";
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(side * 1.2, 0);
      ctx.quadraticCurveTo(side * 4.2 + sw * 0.4, 3.2, side * 3.2 + sw, 6.4);
      ctx.stroke();
      ctx.strokeStyle = "#E6B666";
      ctx.lineWidth = 0.55;
      ctx.stroke();
    });
    ctx.restore();
    return true;
  }

  return false;
}

// -------------------------------------------------------------------------
// 4B. RAVENCLAW HEADGEAR (Luna · Ravenclaw Scholar · Cho Chang · Flitwick · Trelawney)
// -------------------------------------------------------------------------
function _drawRavenclawHat(ctx, role, outlineCol, clock, isDropped, rig) {
  const wp = getWizardPropPalette();
  const faceDir = isDropped ? 0 : ((rig && typeof rig.faceDir === "number") ? rig.faceDir : 0);
  const skew = faceDir * 1.3;
  const bend = isDropped ? 1 : (Math.abs(faceDir) > 0.08 ? -Math.sign(faceDir) * Math.min(1, 0.48 + Math.abs(faceDir) * 0.72) : 1);

  if (role === "ravenclawScholar") {
    // Vương miện Diadem của Rowena Ravenclaw 3D: đôi cánh đại bàng bạc chạm khắc + viên Sapphire cắt giác phát tia sao!
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    if (!isDropped) {
      ctx.fillStyle = "rgba(8, 16, 36, 0.28)";
      ctx.beginPath(); ctx.ellipse(0, 1.4, 7.8, 1.5, 0, 0, Math.PI * 2); ctx.fill();
    }

    const pulse = 0.76 + 0.24 * Math.sin(clock * 4.6);
    const gx = skew * 0.48;
    const halo = ctx.createRadialGradient(gx, -3.4, 0.5, gx, -3.4, 8.0);
    halo.addColorStop(0, `rgba(184, 236, 255, ${(0.64 * pulse).toFixed(2)})`);
    halo.addColorStop(0.55, `rgba(74, 166, 255, ${(0.24 * pulse).toFixed(2)})`);
    halo.addColorStop(1, "rgba(56, 134, 240, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(gx, -3.4, 8.0, 0, Math.PI * 2); ctx.fill();

    // Khung vương miện bạc đôi cánh đại bàng giang rộng 3 sắc độ
    const dg = ctx.createLinearGradient(-8.4, -7.2, 8.4, 1.8);
    dg.addColorStop(0, "#7C9EC4");
    dg.addColorStop(0.28, "#F8FCFF");
    dg.addColorStop(0.50, "#B8D4F0");
    dg.addColorStop(0.75, "#F2F8FF");
    dg.addColorStop(1, "#6C8DB4");
    ctx.fillStyle = dg;
    ctx.strokeStyle = "#162A4C";
    ctx.lineWidth = 1.02;
    ctx.beginPath();
    ctx.moveTo(-8.0, 1.2);
    ctx.bezierCurveTo(-7.2, -3.0, -4.6, -5.8, gx, -7.2);
    ctx.bezierCurveTo(4.6, -5.8, 7.2, -3.0, 8.0, 1.2);
    ctx.quadraticCurveTo(4.0, -0.6, gx, 0.4);
    ctx.quadraticCurveTo(-4.0, -0.6, -8.0, 1.2);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Nét khắc lông cánh đại bàng đối xứng 2 bên vương miện
    ctx.strokeStyle = "rgba(44, 78, 128, 0.58)";
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.moveTo(-6.2, -0.4); ctx.quadraticCurveTo(-4.4, -2.8, -2.4, -3.6);
    ctx.moveTo(-5.0, -0.1); ctx.quadraticCurveTo(-3.4, -1.8, -1.8, -2.2);
    ctx.moveTo(6.2, -0.4); ctx.quadraticCurveTo(4.4, -2.8, 2.4, -3.6);
    ctx.moveTo(5.0, -0.1); ctx.quadraticCurveTo(3.4, -1.8, 1.8, -2.2);
    ctx.stroke();

    // Viên đá Sapphire cắt giác đa diện trung tâm + vệt sáng trắng
    const spG = ctx.createLinearGradient(gx - 2.0, -5.6, gx + 2.0, 0.0);
    spG.addColorStop(0, "#D8F4FF");
    spG.addColorStop(0.45, "#289EFF");
    spG.addColorStop(1, "#0E3C8C");
    ctx.fillStyle = spG;
    ctx.strokeStyle = "#123268";
    ctx.lineWidth = 0.72;
    ctx.beginPath();
    ctx.moveTo(gx, -5.6); ctx.lineTo(gx + 2.0, -2.7); ctx.lineTo(gx, 0.2); ctx.lineTo(gx - 2.0, -2.7);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
    ctx.lineWidth = 0.55;
    ctx.beginPath();
    ctx.moveTo(gx - 0.9, -2.8); ctx.lineTo(gx, -4.5); ctx.lineTo(gx + 0.85, -2.8);
    ctx.stroke();
    ctx.restore();
    return true;
  }

  if (role === "luna") {
    // Mũ Đầu Sư Tử Quidditch Ultra 3D: 2 tầng bờm cam–nâu tỉa từng múi rực rỡ, tai tròn, mũi đỏ & miệng sư tử khẽ gầm!
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const cx0 = skew * 0.35;
    const roar = isDropped ? 0 : Math.pow(Math.max(0, Math.sin(clock * 2.4)), 6) * 0.85;

    if (!isDropped) {
      ctx.fillStyle = "rgba(26, 16, 10, 0.24)";
      ctx.beginPath(); ctx.ellipse(0, 1.3, 7.6, 1.5, 0, 0, Math.PI * 2); ctx.fill();
    }

    // Lớp bờm ngoài đậm 14 múi bồng bềnh
    const mOutG = ctx.createRadialGradient(cx0, -3.6, 2.0, cx0, -3.6, 7.6);
    mOutG.addColorStop(0, "#E88424"); mOutG.addColorStop(0.65, "#BA5412"); mOutG.addColorStop(1, "#722C08");
    ctx.fillStyle = mOutG;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    for (let i = 0; i < 14; i++) {
      const a = (Math.PI * 2 * i) / 14;
      const r = i % 2 === 0 ? 7.3 : 5.2;
      const px = cx0 + Math.cos(a) * r;
      const py = -3.6 + Math.sin(a) * r * 0.84;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Lớp bờm trong sáng vàng-cam tạo độ dày 2 tầng
    ctx.fillStyle = "#F5A638";
    ctx.beginPath();
    for (let i = 0; i < 14; i++) {
      const a = (Math.PI * 2 * i) / 14 + Math.PI / 14;
      const r = i % 2 === 0 ? 5.6 : 4.2;
      const px = cx0 + Math.cos(a) * r;
      const py = -3.6 + Math.sin(a) * r * 0.84;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();

    // 2 tai sư tử tròn nhỏ + mặt sư tử vàng kem 3 sắc độ
    [-3.1, 3.1].forEach((ex) => {
      ctx.fillStyle = "#F8CE6C"; ctx.strokeStyle = outlineCol; ctx.lineWidth = 0.85;
      ctx.beginPath(); ctx.arc(cx0 + ex, -6.2, 1.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    });
    const fG = ctx.createRadialGradient(cx0 - 1.0, -4.4, 0.6, cx0, -3.4, 4.2);
    fG.addColorStop(0, "#FFF4C4"); fG.addColorStop(0.6, "#F8CB64"); fG.addColorStop(1, "#C9902E");
    ctx.fillStyle = fG;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 0.95;
    ctx.beginPath(); ctx.arc(cx0, -3.5, 3.65, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // Mắt, mũi đỏ và miệng sư tử khẽ há gầm cổ vũ
    ctx.fillStyle = "#261A12";
    ctx.beginPath();
    ctx.arc(cx0 - 1.25, -4.0, 0.62, 0, Math.PI * 2);
    ctx.arc(cx0 + 1.25, -4.0, 0.62, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.arc(cx0 - 1.4, -4.2, 0.22, 0, Math.PI * 2);
    ctx.arc(cx0 + 1.1, -4.2, 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#B82E26";
    ctx.beginPath(); ctx.ellipse(cx0, -2.9, 0.85, 0.6, 0, 0, Math.PI * 2); ctx.fill();
    if (roar > 0.15) {
      ctx.fillStyle = "#8C1C22";
      ctx.beginPath(); ctx.ellipse(cx0, -1.7, 1.15, 0.55 + roar * 0.75, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    return true;
  }

  if (role === "cho") {
    // Nơ lụa xanh sapphire Ravenclaw 2 tầng 3D viền chỉ đồng cổ + 2 đuôi lụa mềm bay nhẹ!
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const sw = isDropped ? 0 : Math.sin(clock * 3.8) * 0.55;

    // 2 đuôi nơ lụa mềm viền đồng
    ctx.fillStyle = "#163B7A";
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-1.0, 0.2); ctx.quadraticCurveTo(-3.4, 2.2, -5.0 + sw * 0.5, 3.8); ctx.lineTo(-3.0 + sw * 0.5, 4.0); ctx.lineTo(-0.4, 0.8);
    ctx.moveTo(1.0, 0.2); ctx.quadraticCurveTo(3.4, 2.2, 5.0 + sw * 0.5, 3.8); ctx.lineTo(3.0 + sw * 0.5, 4.0); ctx.lineTo(0.4, 0.8);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // 2 cánh nơ lụa ánh xanh sapphire 3 sắc độ
    const cg = ctx.createLinearGradient(-7.0, -4.4, 7.0, 2.4);
    cg.addColorStop(0, "#4C8CE6");
    cg.addColorStop(0.45, "#1E4D98");
    cg.addColorStop(1, "#0E295A");
    ctx.fillStyle = cg;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(0, -0.7); ctx.bezierCurveTo(-4.4, -5.2, -7.8, -3.2, -7.0, -0.1); ctx.bezierCurveTo(-6.2, 2.6, -3.2, 2.2, 0, 0.35);
    ctx.moveTo(0, -0.7); ctx.bezierCurveTo(4.4, -5.2, 7.8, -3.2, 7.0, -0.1); ctx.bezierCurveTo(6.2, 2.6, 3.2, 2.2, 0, 0.35);
    ctx.fill(); ctx.stroke();

    // Viền chỉ đồng mảnh dọc cánh nơ + nút thắt đồng cổ
    ctx.strokeStyle = "#ECC070";
    ctx.lineWidth = 0.65;
    ctx.beginPath();
    ctx.moveTo(-2.0, -2.0); ctx.quadraticCurveTo(-4.6, -2.8, -5.6, -1.0);
    ctx.moveTo(2.0, -2.0); ctx.quadraticCurveTo(4.6, -2.8, 5.6, -1.0);
    ctx.stroke();

    ctx.fillStyle = "#E6B462";
    ctx.strokeStyle = "#5C3C12";
    ctx.lineWidth = 0.78;
    ctx.beginPath(); ctx.roundRect(-1.5, -1.35, 3.0, 2.5, 0.85); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#FFF4CE";
    ctx.beginPath(); ctx.arc(-0.4, -0.5, 0.48, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    return true;
  }

  if (role === "trelawney") {
    // Khăn quấn đầu Tiên tri (Turban) xếp nếp 3 tầng tím–đồng cổ + viên Thạch Anh Tím cắt giác & lông chim công mini!
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    if (!isDropped) {
      ctx.fillStyle = "rgba(20, 12, 32, 0.26)";
      ctx.beginPath(); ctx.ellipse(0, 1.3, 7.8, 1.55, 0, 0, Math.PI * 2); ctx.fill();
    }

    // Lông chim công nhỏ cài chéo góc trên phải turban
    const pSide = bend >= 0 ? 1 : -1;
    ctx.save();
    ctx.translate(pSide * 3.8, -4.4);
    ctx.rotate(pSide * (0.36 + Math.sin(clock * 3.4) * 0.05));
    ctx.fillStyle = "#2A8C7A";
    ctx.strokeStyle = "#163E38";
    ctx.lineWidth = 0.65;
    ctx.beginPath(); ctx.ellipse(0, -2.6, 1.65, 3.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#3E62C4";
    ctx.beginPath(); ctx.ellipse(0, -3.2, 0.9, 1.35, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#FFE47A";
    ctx.beginPath(); ctx.arc(0, -3.4, 0.45, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Thân turban xếp nếp 3 tầng tím mận
    const tg = ctx.createLinearGradient(-7.2, -6.2, 7.2, 1.8);
    tg.addColorStop(0, "#8662AB");
    tg.addColorStop(0.50, "#52386E");
    tg.addColorStop(1, "#2A1B3B");
    ctx.fillStyle = tg;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.ellipse(0, -1.7, 7.2, 4.0, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // 3 dải vải chéo xếp nếp + chỉ thêu đồng cổ
    ctx.strokeStyle = "rgba(26, 12, 40, 0.45)";
    ctx.lineWidth = 0.95;
    ctx.beginPath();
    ctx.moveTo(-6.2, -0.4); ctx.quadraticCurveTo(0, -4.4, 5.8, -0.8);
    ctx.moveTo(-5.8, -2.8); ctx.quadraticCurveTo(0, 0.4, 5.8, -2.8);
    ctx.stroke();
    ctx.strokeStyle = "#ECC06E";
    ctx.lineWidth = 0.72;
    ctx.beginPath();
    ctx.moveTo(-5.8, -0.8); ctx.quadraticCurveTo(0, -4.0, 5.4, -1.2);
    ctx.stroke();

    // Ghim đá Thạch Anh Tím (Amethyst) viền vàng ở chính tâm
    const gx = skew * 0.35;
    ctx.fillStyle = "#B890FF";
    ctx.strokeStyle = "#F4CC68";
    ctx.lineWidth = 0.85;
    ctx.beginPath(); ctx.ellipse(gx, -1.9, 1.45, 1.85, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath(); ctx.arc(gx - 0.45, -2.4, 0.45, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    return true;
  }

  if (role === "flitwick") {
    _drawWizardPointedHat3D(ctx, {
      outlineCol,
      fillTop: "#325EA8",
      fillMid: "#19366E",
      fillShade: "#0B1B3B",
      brimUnder: "#071126",
      bandCol: "#C89444",
      bandHi: "#F6CE7E",
      buckleCol: "#F6CE7E",
      buckleHi: "#FFF6D4",
      gemCol: "#5CC2FF",
      starCol: "#FFF4CC",
      skew,
      bend,
      clock,
      isDropped,
    });
    return true;
  }

  return false;
}

// -------------------------------------------------------------------------
// 4C. RAVENCLAW FACE FRAMING (TÓC ÔM KHÍT ĐẦU–MÁ, 0 VÂY CHĨA NGANG!)
// -------------------------------------------------------------------------
function _drawRavenclawFaceFraming(ctx, role, rx, ry, outlineCol, clock, rig) {
  if (role !== "lockhart") return false;
  const faceDir = rig && typeof rig.faceDir === "number" ? rig.faceDir : 0;
  const faceShift = rig && typeof rig.faceShift === "number" ? rig.faceShift : faceDir * 3.4;
  const vx = rig && typeof rig.vx === "number" ? rig.vx : 0;
  const inertia = Math.max(-1.4, Math.min(1.4, -vx * 0.0045));

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const cx0 = faceShift * 0.72;
  const topY = -ry * 1.84;
  const sw = Math.sin(clock * 3.4) * 0.28 + inertia * 0.45;
  const lG = ctx.createLinearGradient(cx0 - 5.8, topY - 3.8, cx0 + 5.8, topY + 2.2);
  lG.addColorStop(0, "#FFF6B8");
  lG.addColorStop(0.45, "#F2C652");
  lG.addColorStop(1, "#AE7A1E");
  ctx.fillStyle = lG;
  ctx.strokeStyle = "#5C3E0E";
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(cx0 - 5.6, topY + 1.4);
  ctx.bezierCurveTo(cx0 - 5.0, topY - 2.6, cx0 - 1.4, topY - 4.2, cx0 + 1.2 + sw * 0.4, topY - 3.4);
  ctx.bezierCurveTo(cx0 + 3.8, topY - 4.0, cx0 + 5.8, topY - 1.6, cx0 + 5.4, topY + 1.5);
  ctx.quadraticCurveTo(cx0 + 2.4, topY + 0.3, cx0 + 0.4, topY + 1.8);
  ctx.quadraticCurveTo(cx0 - 2.2, topY + 0.4, cx0 - 5.6, topY + 1.4);
  ctx.closePath();
  ctx.fill(); ctx.stroke();

  ctx.strokeStyle = "#FFFCE2";
  ctx.lineWidth = 0.65;
  ctx.beginPath();
  ctx.moveTo(cx0 - 3.4, topY - 0.8); ctx.quadraticCurveTo(cx0 - 0.4, topY - 2.6, cx0 + 2.8, topY - 1.2);
  ctx.moveTo(cx0 - 2.2, topY + 0.1); ctx.quadraticCurveTo(cx0 + 0.6, topY - 1.1, cx0 + 3.6, topY + 0.1);
  ctx.stroke();

  const gl = Math.pow(Math.max(0, Math.sin(clock * 2.2)), 10);
  if (gl > 0.12) {
    const gx = cx0 + 2.4;
    const gy = topY - 2.2;
    const sr = 2.6 * gl + 0.5;
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.moveTo(gx, gy - sr); ctx.quadraticCurveTo(gx, gy, gx + sr, gy);
    ctx.quadraticCurveTo(gx, gy, gx, gy + sr); ctx.quadraticCurveTo(gx, gy, gx - sr, gy);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  return true;
}

// -------------------------------------------------------------------------
// 4D. RAVENCLAW FACE GEAR (Spectrespecs 3D Luna · Kính cận siêu dày Trelawney · Diadem ma Helena)
// -------------------------------------------------------------------------
function _drawRavenclawFaceGear(ctx, role, pal, clock, faceDir, lookY) {
  const ox = Math.max(-0.65, Math.min(0.65, faceDir * 0.42));
  const oy = Math.max(-0.65, Math.min(0.65, lookY * 0.28));

  if (role === "luna") {
    // Kính Spectrespecs 3D cánh bướm 2 màu Xanh–Hồng phản quang + Đôi bông tai củ cải đỏ đung đưa có lá xanh!
    const bob = Math.sin(clock * 4.5) * 0.5;
    ctx.save();
    ctx.translate(ox, oy);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Gọng cánh bướm hồng rực ngoài 2 tròng kính
    [-1, 1].forEach((side) => {
      const ex = side * 5.8;
      const tint = side < 0 ? "rgba(56, 214, 255, 0.42)" : "rgba(255, 86, 148, 0.42)";
      // Cánh bướm ngoài gọng
      ctx.fillStyle = "#F04A92";
      ctx.strokeStyle = "#5C1438";
      ctx.lineWidth = 0.72;
      ctx.beginPath();
      ctx.moveTo(ex + side * 2.8, -1.6);
      ctx.quadraticCurveTo(ex + side * 5.4, -3.4, ex + side * 4.8, -0.4);
      ctx.quadraticCurveTo(ex + side * 4.2, 1.6, ex + side * 2.6, 1.2);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      // Tròng kính màu + vệt phản quang chéo sáng
      ctx.fillStyle = tint;
      ctx.strokeStyle = "#EE4E96";
      ctx.lineWidth = 1.45;
      ctx.beginPath(); ctx.arc(ex, -0.15, 3.65, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.82)";
      ctx.lineWidth = 0.78;
      ctx.beginPath(); ctx.moveTo(ex - 2.0, -1.6); ctx.lineTo(ex - 0.7, -2.7); ctx.stroke();
    });

    // Cầu kính hồng
    ctx.strokeStyle = "#EE4E96";
    ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(-2.15, -0.2); ctx.quadraticCurveTo(0, -1.1, 2.15, -0.2); ctx.stroke();

    // Đôi bông tai củ cải đỏ 3D có chỏm lá xanh & đốm sáng trắng đung đưa ngược nhịp
    [-11.4, 11.4].forEach((rx0, idx) => {
      const sy = 2.4 + (idx === 0 ? bob : -bob);
      ctx.fillStyle = "#56C852";
      ctx.strokeStyle = "#1E5820";
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.ellipse(rx0 - 0.7, sy - 1.8, 0.9, 0.55, -0.5, 0, Math.PI * 2);
      ctx.ellipse(rx0 + 0.7, sy - 1.8, 0.9, 0.55, 0.5, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      const rg = ctx.createRadialGradient(rx0 - 0.4, sy - 0.2, 0.3, rx0, sy + 0.5, 2.2);
      rg.addColorStop(0, "#FF8A92"); rg.addColorStop(0.55, "#E23846"); rg.addColorStop(1, "#8A141E");
      ctx.fillStyle = rg;
      ctx.strokeStyle = "#3A1016";
      ctx.lineWidth = 0.65;
      ctx.beginPath();
      ctx.moveTo(rx0 - 1.45, sy - 0.8);
      ctx.quadraticCurveTo(rx0, sy + 2.7, rx0 + 1.45, sy - 0.8);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    });
    ctx.restore();
    return true;
  }

  if (role === "trelawney") {
    // Cặp kính cận siêu dày gọng đồi mồi 3D + 2 vòng xoáy đồng tâm phóng đại mắt!
    ctx.save();
    ctx.translate(ox, oy);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    [-5.7, 5.7].forEach((ex) => {
      const lg = ctx.createRadialGradient(ex - 1.2, -1.2, 0.5, ex, -0.15, 4.0);
      lg.addColorStop(0, "rgba(232, 242, 255, 0.38)");
      lg.addColorStop(1, "rgba(156, 178, 224, 0.14)");
      ctx.fillStyle = lg;
      ctx.strokeStyle = "#52351C";
      ctx.lineWidth = 1.75;
      ctx.beginPath(); ctx.arc(ex, -0.15, 3.9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Vòng kính cận đồng tâm bên trong + phản quang kính cong
      ctx.strokeStyle = "rgba(218, 232, 255, 0.46)";
      ctx.lineWidth = 0.62;
      ctx.beginPath(); ctx.arc(ex, -0.15, 2.75, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.82)";
      ctx.lineWidth = 0.82;
      ctx.beginPath(); ctx.arc(ex, -0.15, 2.9, Math.PI * 1.06, Math.PI * 1.48); ctx.stroke();
    });
    ctx.strokeStyle = "#52351C";
    ctx.lineWidth = 1.35;
    ctx.beginPath(); ctx.moveTo(-1.8, -0.2); ctx.quadraticCurveTo(0, -0.95, 1.8, -0.2); ctx.stroke();
    ctx.restore();
    return true;
  }

  if (role === "helena") {
    // Bóng Vương miện Diadem hồn ma xanh bạc lơ lửng phía trên trán kèm hào quang sao mảnh
    const gP = 0.62 + 0.38 * Math.sin(clock * 3.2);
    const fy = -5.7 + Math.sin(clock * 2.5) * 0.35;
    ctx.save();
    ctx.translate(ox * 0.6, fy);
    ctx.strokeStyle = `rgba(218, 246, 255, ${(0.84 * gP).toFixed(2)})`;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-5.2, 0.7); ctx.quadraticCurveTo(-2.4, -1.6, 0, -2.2); ctx.quadraticCurveTo(2.4, -1.6, 5.2, 0.7);
    ctx.stroke();
    ctx.fillStyle = `rgba(248, 254, 255, ${(0.95 * gP).toFixed(2)})`;
    ctx.beginPath(); ctx.moveTo(0, -2.5); ctx.lineTo(1.1, -0.8); ctx.lineTo(0, 0.6); ctx.lineTo(-1.1, -0.8); ctx.closePath(); ctx.fill();
    ctx.restore();
    return true;
  }

  return false;
}

// -------------------------------------------------------------------------
// 4E. RAVENCLAW WEAPONS & MULTI-LAYER VFX (Đủ 7 vai Ultra!)
// -------------------------------------------------------------------------
function _drawRavenclawWeapon(ctx, role, opts) {
  const { clock = 0, alert = false, outlineCol = "#24252C", st, wp } = opts;

  if (role === "flitwick") {
    // Đũa chỉ huy hợp xướng thanh mảnh có chuôi đồng chạm khắc + Nốt nhạc ♪ ♫ bay lên theo nhịp!
    ctx.strokeStyle = "#161B26";
    ctx.lineWidth = 2.55;
    ctx.beginPath(); ctx.moveTo(0, 3.0); ctx.lineTo(0, -13.8); ctx.stroke();
    ctx.strokeStyle = "#6C462A";
    ctx.lineWidth = 1.4;
    ctx.stroke();
    // Tay cầm chạm đồng & đầu đũa bọc bạc
    ctx.strokeStyle = "#E8B666";
    ctx.lineWidth = 1.9;
    ctx.beginPath(); ctx.moveTo(0, 2.8); ctx.lineTo(0, -1.2); ctx.stroke();
    ctx.strokeStyle = "#F0F8FF";
    ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(0, -12.0); ctx.lineTo(0, -13.8); ctx.stroke();

    _drawWizardMagicVfx(ctx, 0, -14.4, st.glowRgb || "166, 220, 255", clock, {
      scale: alert ? 0.98 : 0.78,
      alert: true,
      style: "music",
    });
    return true;
  }

  if (role === "lockhart") {
    // Đũa phép chuôi mạ vàng bóng lộn của Lockhart bắn vòng lóe sáng Obliviate chói lòa!
    ctx.strokeStyle = "#2E1E0A";
    ctx.lineWidth = 2.85;
    ctx.beginPath(); ctx.moveTo(0, 3.0); ctx.lineTo(0, -13.6); ctx.stroke();
    ctx.strokeStyle = "#A46B2E";
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // Tay cầm mạ vàng rực rỡ
    ctx.strokeStyle = "#FFE27A";
    ctx.lineWidth = 2.05;
    ctx.beginPath(); ctx.moveTo(0, 2.6); ctx.lineTo(0, -2.2); ctx.stroke();

    _drawWizardMagicVfx(ctx, 0, -14.2, "255, 238, 146", clock, {
      scale: alert ? 1.12 : 0.92,
      alert: true,
      style: "phoenix",
    });
    return true;
  }

  if (role === "luna" || role === "ravenclawScholar" || role === "cho" || role === "helena" || role === "trelawney") {
    const isHelena = role === "helena";
    const isTrelawney = role === "trelawney";
    const isCho = role === "cho";
    const isLuna = role === "luna";
    const wandLen = 13.6;

    ctx.strokeStyle = isHelena ? "rgba(154, 212, 248, 0.85)" : outlineCol;
    ctx.lineWidth = isHelena ? 2.4 : 2.8;
    ctx.beginPath(); ctx.moveTo(0, 3.0); ctx.lineTo(0, -wandLen); ctx.stroke();

    ctx.strokeStyle = isHelena ? "#E6F8FF" : isLuna ? "#9C6B42" : isCho ? "#5A3828" : "#4A3022";
    ctx.lineWidth = 1.55;
    ctx.stroke();
    ctx.strokeStyle = isHelena ? "#FFFFFF" : "#C89866";
    ctx.lineWidth = 0.55;
    ctx.beginPath(); ctx.moveTo(-0.35, 2.2); ctx.lineTo(-0.35, -wandLen + 1.0); ctx.stroke();

    // Khớp chạm đồng cổ ở tay cầm
    ctx.strokeStyle = isHelena ? "#FFFFFF" : "#E4B262";
    ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.moveTo(-0.9, -0.5); ctx.lineTo(0.9, -0.5); ctx.moveTo(-0.85, -2.2); ctx.lineTo(0.85, -2.2); ctx.stroke();

    const tipY = -wandLen - 0.8;
    const vfxStyle = isTrelawney ? "smoke" : "spell";
    _drawWizardMagicVfx(ctx, 0, tipY, st.glowRgb || wp.magicRgb, clock, {
      scale: alert ? 1.02 : 0.82,
      alert: alert || isHelena,
      style: vfxStyle,
    });

    // Cho Chang: Dải lụa ánh bạc Thần Hộ Mệnh Thiên Nga uốn quanh đầu đũa
    if (isCho) {
      const sw = clock * 3.0;
      ctx.strokeStyle = "rgba(232, 248, 255, 0.82)";
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(0, tipY);
      ctx.bezierCurveTo(Math.cos(sw) * 4.5, tipY - 2.6, Math.sin(sw) * 4.5, tipY - 5.2, Math.cos(sw + 1.4) * 3.2, tipY - 6.8);
      ctx.stroke();
    } else if (isLuna) {
      // Luna: 2 hạt Wrackspurt hồng–xanh bay lơ lửng tinh nghịch quanh đầu đũa
      const ang = clock * 2.4;
      ctx.fillStyle = "rgba(255, 118, 178, 0.88)";
      ctx.beginPath(); ctx.arc(Math.cos(ang) * 4.6, tipY + Math.sin(ang) * 2.6, 0.9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(88, 224, 255, 0.88)";
      ctx.beginPath(); ctx.arc(-Math.cos(ang) * 4.2, tipY - Math.sin(ang) * 2.4, 0.85, 0, Math.PI * 2); ctx.fill();
    }
    return true;
  }

  return false;
}

// =========================================================================
// ĐỢT 5 — ĐỒ HỌA ULTRA 2.5D: TRỌN BỘ 6 VAI NHÀ HUFFLEPUFF + BỘ DISPATCHER 28 VAI
// (Newt · Cedric · Niffler · Sprout · Fat Friar · Tonks)
// - Va-li Newt hé ánh vàng sinh vật huyền bí, Trứng Vàng Tam Pháp Thuật Cedric khắc rãnh sáng
// - Niffler mỏ vịt 3D & Galleon cắt sao, Sprout bịt tai lông dày + mầm Mandrake 3 lá
// - Fat Friar hồn ma ánh vàng ấm, Tonks tóc gai 5 tép chuyển sắc tím ↔ đỏ mượt theo clock
// - 0 shadowBlur · 0 Math.random() trong hàm vẽ (chỉ 1 lần duy nhất ở stepNoriGearDrop)
// =========================================================================

// -------------------------------------------------------------------------
// 5A. HUFFLEPUFF BACK PROPS (Va-li Newt · Trứng Vàng Cedric · Sương vàng Fat Friar)
// -------------------------------------------------------------------------
function _drawHufflepuffBackProp(ctx, role, rx, ry, outlineCol, clock, runDir, backShiftX, moveMix, gait, onTopBack, rig) {
  const stepBob = Math.sin(gait) * 0.55 * moveMix;
  const s = onTopBack ? 1 : -runDir;
  const trailDir = -runDir;
  const sway = Math.sin(clock * 4.2) * 0.045;

  if (role === "newt") {
    // Va-li da cổ Newt Scamander Ultra 3D: bo góc đồng, 2 đai da cài khóa, nắp hé tia sáng vàng sinh vật huyền bí + hạt sáng bay!
    const lidPulse = 0.68 + 0.32 * Math.sin(clock * 4.2);
    ctx.save();
    ctx.translate(onTopBack ? 0 : s * rx * 0.68 + backShiftX * 0.5, -ry * (onTopBack ? 0.80 : 0.74) + stepBob);
    ctx.rotate(onTopBack ? 0 : s * 0.16);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Quầng sáng vàng ấm hắt ra quanh khe nắp va-li
    const halo = ctx.createRadialGradient(0, -1.8, 0.8, 0, -1.8, 9.2);
    halo.addColorStop(0, `rgba(255, 236, 134, ${(0.52 * lidPulse).toFixed(2)})`);
    halo.addColorStop(1, "rgba(255, 198, 62, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(0, -1.8, 9.2, 0, Math.PI * 2); ctx.fill();

    // Tay xách da trên đỉnh va-li
    ctx.strokeStyle = "#4A2610";
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.moveTo(-2.4, -4.4); ctx.quadraticCurveTo(0, -6.8, 2.4, -4.4);
    ctx.stroke();

    // Thân va-li da nâu 3 sắc độ + 4 ốp góc đồng cổ
    const cg = ctx.createLinearGradient(-7.0, -4.6, 7.0, 4.8);
    cg.addColorStop(0, "#B4703E");
    cg.addColorStop(0.50, "#7C4520");
    cg.addColorStop(1, "#44220D");
    ctx.fillStyle = cg;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.05;
    ctx.beginPath(); ctx.roundRect(-6.8, -4.5, 13.6, 9.2, 1.8); ctx.fill(); ctx.stroke();

    // 4 ốp góc đồng chạm sáng
    ctx.fillStyle = "#E8B638";
    [[-6.7, -4.4], [5.1, -4.4], [-6.7, 3.1], [5.1, 3.1]].forEach(([cx0, cy0]) => {
      ctx.fillRect(cx0, cy0, 1.6, 1.5);
    });

    // Khe nắp hé sáng rực vàng phép thuật
    ctx.strokeStyle = `rgba(255, 250, 196, ${(0.94 * lidPulse).toFixed(2)})`;
    ctx.lineWidth = 1.35;
    ctx.beginPath(); ctx.moveTo(-6.0, -1.6); ctx.lineTo(6.0, -1.6); ctx.stroke();

    // 2 đai da sẫm & khóa đồng cài sáng
    ctx.fillStyle = "#4C2812";
    ctx.fillRect(-4.1, -4.4, 1.5, 9.0);
    ctx.fillRect(2.6, -4.4, 1.5, 9.0);
    ctx.fillStyle = "#FFE684";
    ctx.strokeStyle = "#724C0E";
    ctx.lineWidth = 0.5;
    ctx.fillRect(-4.3, -2.3, 1.9, 1.4); ctx.strokeRect(-4.3, -2.3, 1.9, 1.4);
    ctx.fillRect(2.4, -2.3, 1.9, 1.4); ctx.strokeRect(2.4, -2.3, 1.9, 1.4);

    // 2 hạt ánh sáng sinh vật nhỏ bay ra từ khe va-li
    for (let k = 0; k < 2; k++) {
      const mp = ((clock * 1.1) + k * 0.5) % 1;
      const al = Math.sin(mp * Math.PI);
      if (al > 0.1) {
        ctx.fillStyle = `rgba(255, 248, 184, ${al.toFixed(2)})`;
        ctx.beginPath(); ctx.arc((k === 0 ? -2.2 : 2.4) + Math.sin(clock * 4 + k) * 1.4, -2.4 - mp * 5.2, 0.78, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
    return true;
  }

  if (role === "cedric") {
    // Quả Trứng Vàng Tam Pháp Thuật Ultra 3D: vỏ vàng kim 3 sắc độ, đường khía cánh hoa mở hé + ánh sáng vàng tỏa qua rãnh!
    const glow = 0.72 + 0.28 * Math.sin(clock * 4.6);
    ctx.save();
    ctx.translate(onTopBack ? 0 : s * rx * 0.72 + backShiftX * 0.5, -ry * 0.88 + stepBob);
    ctx.rotate(onTopBack ? 0 : s * 0.22 + sway);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    const halo = ctx.createRadialGradient(0, 0, 1.0, 0, 0, 8.8);
    halo.addColorStop(0, `rgba(255, 248, 178, ${(0.58 * glow).toFixed(2)})`);
    halo.addColorStop(0.55, `rgba(248, 198, 56, ${(0.22 * glow).toFixed(2)})`);
    halo.addColorStop(1, "rgba(240, 180, 32, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(0, 0, 8.8, 0, Math.PI * 2); ctx.fill();

    // Thân Trứng Vàng hình bầu dục nhọn đỉnh 3 sắc độ kim loại
    const eg = ctx.createRadialGradient(-1.7, -2.5, 0.5, 0, 0, 6.6);
    eg.addColorStop(0, "#FFFEE6");
    eg.addColorStop(0.38, "#F8CE4C");
    eg.addColorStop(0.78, "#C68B16");
    eg.addColorStop(1, "#6C4606");
    ctx.fillStyle = eg;
    ctx.strokeStyle = "#4A2E08";
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(0, -6.2);
    ctx.bezierCurveTo(3.8, -5.8, 4.9, -1.2, 4.4, 2.4);
    ctx.quadraticCurveTo(3.6, 5.8, 0, 5.9);
    ctx.quadraticCurveTo(-3.6, 5.8, -4.4, 2.4);
    ctx.bezierCurveTo(-4.9, -1.2, -3.8, -5.8, 0, -6.2);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Đường khía rãnh tam giác & vòng xích đạo khắc cổ phát sáng trắng-vàng
    ctx.strokeStyle = `rgba(255, 254, 224, ${(0.88 * glow).toFixed(2)})`;
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(-4.2, -0.4); ctx.quadraticCurveTo(0, 1.4, 4.2, -0.4);
    ctx.moveTo(0, -5.8); ctx.lineTo(0, 0.5);
    ctx.moveTo(-2.4, -4.4); ctx.lineTo(-1.4, 0.2);
    ctx.moveTo(2.4, -4.4); ctx.lineTo(1.4, 0.2);
    ctx.stroke();

    // Vệt phản quang kim loại trắng góc trên trái
    ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
    ctx.beginPath(); ctx.ellipse(-1.8, -2.8, 0.8, 1.5, 0.35, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    return true;
  }

  if (role === "fatFriar" && !onTopBack) {
    // Dải sương hồn ma vàng mật ong ấm áp uốn lượn sau lưng Thầy Tu Béo
    ctx.save();
    ctx.lineCap = "round";
    for (let k = 0; k < 2; k++) {
      const side = k === 0 ? -1 : 1;
      const p = ((clock * 0.72) + k * 0.5) % 1;
      const al = Math.sin(p * Math.PI);
      if (al < 0.08) continue;
      const x0 = side * (rx * 0.80) + backShiftX * 0.4;
      const y0 = -ry * 0.50;
      const x1 = x0 + (side * 3.4 + trailDir * (2.2 + moveMix * 4.8)) * p;
      const y1 = y0 - 7.4 * p;
      ctx.strokeStyle = `rgba(255, 234, 148, ${(al * 0.62).toFixed(2)})`;
      ctx.lineWidth = 2.2 - p * 0.9;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(x0 + side * 2.0, (y0 + y1) * 0.5, x1, y1);
      ctx.stroke();
      ctx.strokeStyle = `rgba(255, 254, 232, ${(al * 0.72).toFixed(2)})`;
      ctx.lineWidth = 0.6;
      ctx.stroke();
    }
    ctx.restore();
    return true;
  }

  return false;
}

// -------------------------------------------------------------------------
// 5B. HUFFLEPUFF HEADGEAR (Sprout · Newt · Cedric)
// -------------------------------------------------------------------------
function _drawHufflepuffHat(ctx, role, outlineCol, clock, isDropped, rig) {
  const wp = getWizardPropPalette();
  const faceDir = isDropped ? 0 : ((rig && typeof rig.faceDir === "number") ? rig.faceDir : 0);
  const skew = faceDir * 1.3;
  const bend = isDropped ? 1 : (Math.abs(faceDir) > 0.08 ? -Math.sign(faceDir) * Math.min(1, 0.48 + Math.abs(faceDir) * 0.72) : 1);

  if (role === "sprout") {
    // Bịt tai lông dày nhổ Mandrake Ultra 3D: quai da nâu khâu chỉ, 2 ốp lông bông 2 lớp mềm + mầm lá Mandrake 3 lá tươi có gân!
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Quai da ôm vòng trên đỉnh đầu có ánh sáng đỉnh
    ctx.strokeStyle = "#2E1E0E";
    ctx.lineWidth = 2.8;
    ctx.beginPath(); ctx.arc(0, 5.2, 10.6, Math.PI * 1.14, Math.PI * 1.86); ctx.stroke();
    ctx.strokeStyle = "#7D5632";
    ctx.lineWidth = 1.45;
    ctx.stroke();

    // 2 ốp bịt tai lông bông vàng kem 3D mềm mịn
    [-9.2, 9.2].forEach((ex, idx) => {
      const fg = ctx.createRadialGradient(ex - 0.9, 1.0, 0.5, ex, 2.2, 4.4);
      fg.addColorStop(0, "#FFFBE6");
      fg.addColorStop(0.55, "#F6D468");
      fg.addColorStop(1, "#AE801E");
      ctx.fillStyle = fg;
      ctx.strokeStyle = outlineCol;
      ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.ellipse(ex, 2.2, 3.35, 4.05, idx === 0 ? -0.12 : 0.12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Đường viền lông xù mềm bên trong ốp tai
      ctx.strokeStyle = "rgba(255, 254, 240, 0.65)";
      ctx.lineWidth = 0.65;
      ctx.beginPath(); ctx.arc(ex - 0.4, 1.6, 2.1, Math.PI * 0.9, Math.PI * 1.6); ctx.stroke();
    });

    // Mầm cây Mandrake 3 lá xanh mướt có gân lá & chồi giữa khẽ đung đưa trên đỉnh quai!
    const sway = isDropped ? 0 : Math.sin(clock * 3.6) * 0.08;
    ctx.save();
    ctx.translate(skew * 0.3, -5.2);
    ctx.rotate(sway);
    const drawLeaf = (ang, len, wid, c0, c1) => {
      ctx.save();
      ctx.rotate(ang);
      const lg = ctx.createLinearGradient(0, 0, 0, -len);
      lg.addColorStop(0, c0); lg.addColorStop(1, c1);
      ctx.fillStyle = lg;
      ctx.strokeStyle = "#1E4818";
      ctx.lineWidth = 0.68;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-wid, -len * 0.55, 0, -len);
      ctx.quadraticCurveTo(wid, -len * 0.55, 0, 0);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "rgba(218, 252, 174, 0.68)";
      ctx.lineWidth = 0.48;
      ctx.beginPath(); ctx.moveTo(0, -0.5); ctx.lineTo(0, -len * 0.78); ctx.stroke();
      ctx.restore();
    };
    drawLeaf(-0.78, 4.6, 1.85, "#4A9E38", "#8EE066");
    drawLeaf(0.76, 4.4, 1.8, "#4A9E38", "#8EE066");
    drawLeaf(0.02, 5.4, 1.75, "#5EB646", "#B6F482");
    ctx.restore();

    ctx.restore();
    return true;
  }

  if (role === "newt" || role === "cedric") {
    const isNewt = role === "newt";
    _drawWizardPointedHat3D(ctx, {
      outlineCol,
      fillTop: isNewt ? "#2C7E94" : "#443826",
      fillMid: isNewt ? "#195264" : "#261F15",
      fillShade: isNewt ? "#0C2B36" : "#120E0A",
      brimUnder: isNewt ? "#071B22" : "#0A0806",
      bandCol: "#EAB422",
      bandHi: "#FFE67A",
      buckleCol: "#F6D052",
      buckleHi: "#FFFCE0",
      gemCol: isNewt ? "#4EE4D8" : "#221C14",
      starCol: "#FFF4BC",
      skew,
      bend,
      clock,
      isDropped,
    });
    return true;
  }

  return false;
}

// -------------------------------------------------------------------------
// 5C. HUFFLEPUFF FACE FRAMING (Tóc gai biến hình Tonks · Tóc rối Newt · Tóc mai Sprout)
// -------------------------------------------------------------------------
function _drawHufflepuffFaceFraming(ctx, role, rx, ry, outlineCol, clock, rig) {
  if (role !== "tonks") return false;
  const faceDir = rig && typeof rig.faceDir === "number" ? rig.faceDir : 0;
  const faceShift = rig && typeof rig.faceShift === "number" ? rig.faceShift : faceDir * 3.4;
  const vx = rig && typeof rig.vx === "number" ? rig.vx : 0;
  const inertia = Math.max(-1.4, Math.min(1.4, -vx * 0.0045));

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const cx0 = faceShift * 0.72;
  const topY = -ry * 1.84;
  const sw = Math.sin(clock * 4.0) * 0.32 + inertia * 0.48;
  const m = 0.5 + 0.5 * Math.sin(clock * 1.35);
  const rC = Math.round(202 + (246 - 202) * m);
  const gC = Math.round(74 + (48 - 74) * m);
  const bC = Math.round(222 + (88 - 222) * m);
  const tMid = `rgb(${rC}, ${gC}, ${bC})`;
  const tHi = `rgb(${Math.min(255, rC + 54)}, ${Math.min(255, gC + 82)}, ${Math.min(255, bC + 52)})`;
  const tSh = `rgb(${Math.max(0, rC - 78)}, ${Math.max(0, gC - 38)}, ${Math.max(0, bC - 72)})`;

  const tG = ctx.createLinearGradient(cx0 - 5.2, topY - 4.4, cx0 + 5.2, topY + 2.0);
  tG.addColorStop(0, tHi); tG.addColorStop(0.5, tMid); tG.addColorStop(1, tSh);
  ctx.fillStyle = tG;
  ctx.strokeStyle = outlineCol;
  ctx.lineWidth = 0.88;
  ctx.beginPath();
  ctx.moveTo(cx0 - 5.2, topY + 1.3);
  ctx.lineTo(cx0 - 4.4 + sw * 0.3, topY - 2.6);
  ctx.lineTo(cx0 - 2.4, topY - 0.6);
  ctx.lineTo(cx0 - 1.4 + sw * 0.5, topY - 4.4);
  ctx.lineTo(cx0 + 0.3, topY - 1.0);
  ctx.lineTo(cx0 + 1.8 + sw * 0.6, topY - 4.2);
  ctx.lineTo(cx0 + 3.0, topY - 0.8);
  ctx.lineTo(cx0 + 4.8 + sw * 0.4, topY - 2.4);
  ctx.lineTo(cx0 + 4.8, topY + 1.4);
  ctx.quadraticCurveTo(cx0 + 2.2, topY + 0.4, cx0, topY + 1.8);
  ctx.quadraticCurveTo(cx0 - 2.2, topY + 0.4, cx0 - 5.2, topY + 1.3);
  ctx.closePath();
  ctx.fill(); ctx.stroke();

  ctx.strokeStyle = tHi;
  ctx.lineWidth = 0.62;
  ctx.beginPath();
  ctx.moveTo(cx0 - 1.4 + sw * 0.35, topY - 3.6); ctx.lineTo(cx0 - 0.8, topY - 0.4);
  ctx.moveTo(cx0 + 1.7 + sw * 0.45, topY - 3.5); ctx.lineTo(cx0 + 1.6, topY - 0.4);
  ctx.stroke();
  ctx.restore();
  return true;
}

// -------------------------------------------------------------------------
// 5D. HUFFLEPUFF FACE GEAR (Mỏ vịt Đào Mỏ 3D Niffler · Vầng hào quang ấm Fat Friar)
// -------------------------------------------------------------------------
function _drawHufflepuffFaceGear(ctx, role, pal, clock, faceDir, lookY) {
  const ox = Math.max(-0.65, Math.min(0.65, faceDir * 0.42));
  const oy = Math.max(-0.65, Math.min(0.65, lookY * 0.28));

  if (role === "niffler") {
    // Mỏ vịt Đào Mỏ 3D mềm mịn ngay vùng mũi (có vệt bóng kem & lỗ mũi nhỏ, giữ nguyên 100% mắt mèo!)
    ctx.save();
    ctx.translate(ox * 0.7, oy * 0.5);
    const bg = ctx.createRadialGradient(-0.8, 0.7, 0.3, 0, 1.35, 3.2);
    bg.addColorStop(0, "#F4DEC0");
    bg.addColorStop(0.55, "#D6B286");
    bg.addColorStop(1, "#9B754C");
    ctx.fillStyle = bg;
    ctx.strokeStyle = "#3A281A";
    ctx.lineWidth = 0.88;
    ctx.beginPath();
    ctx.ellipse(0, 1.3, 3.0, 1.55, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    // Vệt sáng mịn trên sống mỏ + 2 lỗ mũi nhỏ
    ctx.strokeStyle = "rgba(255, 250, 238, 0.65)";
    ctx.lineWidth = 0.55;
    ctx.beginPath(); ctx.moveTo(-1.3, 0.45); ctx.quadraticCurveTo(0, 0.15, 1.3, 0.45); ctx.stroke();
    ctx.fillStyle = "#4A3420";
    ctx.beginPath();
    ctx.arc(-0.95, 0.95, 0.36, 0, Math.PI * 2);
    ctx.arc(0.95, 0.95, 0.36, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return true;
  }

  if (role === "fatFriar") {
    // Vầng hào quang tu sĩ vàng ấm mảnh lơ lửng dịu phía trên đầu Thầy Tu Béo
    const gP = 0.65 + 0.35 * Math.sin(clock * 3.0);
    const fy = -5.8 + Math.sin(clock * 2.4) * 0.35;
    ctx.save();
    ctx.translate(ox * 0.5, fy);
    ctx.strokeStyle = `rgba(255, 240, 158, ${(0.88 * gP).toFixed(2)})`;
    ctx.lineWidth = 1.25;
    ctx.beginPath(); ctx.ellipse(0, 0, 5.2, 1.45, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = `rgba(255, 254, 232, ${(0.72 * gP).toFixed(2)})`;
    ctx.lineWidth = 0.55;
    ctx.beginPath(); ctx.ellipse(0, -0.2, 4.4, 0.95, 0, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    ctx.restore();
    return true;
  }

  return false;
}

// -------------------------------------------------------------------------
// 5E. HUFFLEPUFF WEAPONS & MULTI-LAYER VFX (Đủ 6 vai Ultra!)
// -------------------------------------------------------------------------
function _drawHufflepuffWeapon(ctx, role, opts) {
  const { clock = 0, alert = false, outlineCol = "#24252C", st, wp } = opts;

  if (role === "niffler") {
    // Đồng vàng Galleon cỡ lớn khắc rãnh sao 4 cánh + viên kim cương nhỏ lấp lánh ôm chặt trên tay Niffler!
    const gg = ctx.createRadialGradient(-0.9, -4.9, 0.4, 0, -4.2, 3.8);
    gg.addColorStop(0, "#FFFEE0");
    gg.addColorStop(0.45, "#F6C83E");
    gg.addColorStop(1, "#9A640E");
    ctx.fillStyle = gg;
    ctx.strokeStyle = "#4A2E08";
    ctx.lineWidth = 0.95;
    ctx.beginPath(); ctx.arc(0, -4.2, 3.55, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "rgba(128, 78, 10, 0.65)";
    ctx.lineWidth = 0.55;
    ctx.beginPath(); ctx.arc(0, -4.2, 2.45, 0, Math.PI * 2); ctx.stroke();
    // Sao 4 cánh chạm nổi trên mặt đồng xu
    ctx.fillStyle = "#FFFDF2";
    ctx.beginPath();
    ctx.moveTo(0, -5.8); ctx.quadraticCurveTo(0.3, -4.4, 1.5, -4.2);
    ctx.quadraticCurveTo(0.3, -4.0, 0, -2.6); ctx.quadraticCurveTo(-0.3, -4.0, -1.5, -4.2);
    ctx.quadraticCurveTo(-0.3, -4.4, 0, -5.8);
    ctx.closePath(); ctx.fill();

    _drawWizardMagicVfx(ctx, -1.4, -6.4, "255, 226, 98", clock, { scale: alert ? 0.72 : 0.52, alert });
    return true;
  }

  if (role === "sprout") {
    // Đũa phép gỗ cây sơn tra quấn dây leo lá xanh + bụi phấn hoa thảo mộc bay lượn!
    const wandLen = 13.4;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 2.8;
    ctx.beginPath(); ctx.moveTo(0, 3.0); ctx.lineTo(0, -wandLen); ctx.stroke();
    ctx.strokeStyle = "#6B4A28";
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // Dây leo xanh lá quấn xoắn quanh thân đũa + 2 chiếc lá nhỏ
    ctx.strokeStyle = "#6CC44A";
    ctx.lineWidth = 0.72;
    ctx.beginPath();
    ctx.moveTo(-0.9, -1.5); ctx.quadraticCurveTo(1.2, -4.4, -0.9, -7.2); ctx.quadraticCurveTo(1.1, -9.8, -0.5, -11.6);
    ctx.stroke();
    ctx.fillStyle = "#8EE064";
    ctx.beginPath();
    ctx.ellipse(1.4, -4.6, 1.35, 0.65, -0.4, 0, Math.PI * 2);
    ctx.ellipse(-1.4, -7.8, 1.25, 0.6, 0.45, 0, Math.PI * 2);
    ctx.fill();

    _drawWizardMagicVfx(ctx, 0, -wandLen - 0.8, "172, 238, 112", clock, { scale: alert ? 0.96 : 0.78, alert, style: "phoenix" });
    return true;
  }

  if (role === "newt" || role === "cedric" || role === "fatFriar" || role === "tonks") {
    const isFriar = role === "fatFriar";
    const isTonks = role === "tonks";
    const wandLen = 13.6;

    ctx.strokeStyle = isFriar ? "rgba(255, 234, 148, 0.85)" : outlineCol;
    ctx.lineWidth = isFriar ? 2.4 : 2.8;
    ctx.beginPath(); ctx.moveTo(0, 3.0); ctx.lineTo(0, -wandLen); ctx.stroke();

    ctx.strokeStyle = isFriar ? "#FFF6CC" : isTonks ? "#382838" : role === "newt" ? "#6E4A2C" : "#4E3620";
    ctx.lineWidth = 1.55;
    ctx.stroke();
    ctx.strokeStyle = isFriar ? "#FFFFFF" : "#C89A64";
    ctx.lineWidth = 0.55;
    ctx.beginPath(); ctx.moveTo(-0.35, 2.2); ctx.lineTo(-0.35, -wandLen + 1.0); ctx.stroke();

    // Khớp chạm khắc đặc trưng (Newt: vỏ ốc xà cừ ánh ngọc · Cedric: khâu vàng Hufflepuff · Tonks: đai bạc)
    ctx.strokeStyle = role === "newt" ? "#A6ECE4" : isTonks ? "#E8EDF5" : "#F2C644";
    ctx.lineWidth = 0.82;
    ctx.beginPath(); ctx.moveTo(-0.9, -0.5); ctx.lineTo(0.9, -0.5); ctx.moveTo(-0.85, -2.2); ctx.lineTo(0.85, -2.2); ctx.stroke();

    // Tonks: Màu tia phép đồng bộ tự chuyển Tím ↔ Đỏ theo tóc!
    let tipRgb = st.glowRgb || wp.magicRgb;
    if (isTonks) {
      const m = 0.5 + 0.5 * Math.sin(clock * 1.35);
      tipRgb = `${Math.round(216 + (255 - 216) * m)}, ${Math.round(92 + (78 - 92) * m)}, ${Math.round(235 + (116 - 235) * m)}`;
    }
    _drawWizardMagicVfx(ctx, 0, -wandLen - 0.8, tipRgb, clock, {
      scale: alert ? 1.04 : 0.84,
      alert: alert || isFriar,
      style: isTonks ? "lightning" : "spell",
    });
    return true;
  }

  return false;
}

// =========================================================================
// 5F. BỘ DISPATCHER TỔNG HỢP 28 VAI 4 NHÀ (NỐI TRỌN BỘ ĐỢT 1..5 SẠCH 100%)
// =========================================================================
function _drawWizardBackItem(ctx, role, rx, ry, outlineCol, clock, runDir, backShiftX, moveMix, gait, onTopBack, rig) {
  if (_drawGryffindorBackProp(ctx, role, rx, ry, outlineCol, clock, runDir, backShiftX, moveMix, gait, onTopBack, rig)) return;
  if (_drawSlytherinBackProp(ctx, role, rx, ry, outlineCol, clock, runDir, backShiftX, moveMix, gait, onTopBack, rig)) return;
  if (_drawRavenclawBackProp(ctx, role, rx, ry, outlineCol, clock, runDir, backShiftX, moveMix, gait, onTopBack, rig)) return;
  _drawHufflepuffBackProp(ctx, role, rx, ry, outlineCol, clock, runDir, backShiftX, moveMix, gait, onTopBack, rig);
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

  // 1A. Tà áo choàng bay quán tính 3 sắc độ phía sau thân mèo
  if (!st.noCape && !backView) {
    const capeTopY = -ry * 0.86;
    const capeBotY = isSleeping ? -0.4 : (0.6 - Math.min(2.4, Math.abs(hopY) * 0.15));
    const leftEdge = -rx * 1.05 + backShiftX * 0.55 + (trailDir < 0 ? -billow : moveMix * 0.8);
    const rightEdge = rx * 1.05 + backShiftX * 0.55 + (trailDir > 0 ? billow : -moveMix * 0.8);

    const cpG = ctx.createLinearGradient(0, capeTopY, 0, capeBotY + 2);
    cpG.addColorStop(0, st.hi || st.main);
    cpG.addColorStop(0.45, st.main);
    cpG.addColorStop(1, st.shade);
    ctx.fillStyle = cpG;
    ctx.strokeStyle = st.ghost ? st.trim : (role === "voldemort" || role === "bellatrix" ? "#26322D" : outlineCol);
    ctx.lineWidth = st.ghost ? 1.0 : 1.3;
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
      ctx.lineWidth = 0.82;
      ctx.beginPath();
      ctx.moveTo(leftEdge + 1.6 + wave * 0.35, capeBotY - 1.0);
      ctx.quadraticCurveTo(backShiftX + trailDir * billow * 0.42, capeBotY + 0.6 + wave * 0.2, rightEdge - 1.6 + wave * 0.35, capeBotY - 1.0);
      ctx.stroke();
    }
  }

  // 1B. Đạo cụ sau lưng đặc thù từng Nhà (chổi Firebolt/Nimbus, tai Dobby, va-li Newt, Trứng Vàng Cedric, khói ma/Hắc Ám)
  if (role === "dobby" || (!backView && !isSleeping)) {
    _drawWizardBackItem(ctx, role, rx, ry, outlineCol, clock, runDir, backShiftX, moveMix, gait, false, rig);
  }
  ctx.restore();
}

function drawNoriWizardFaceBeard(ctx, wzChar, pal, outlineCol, opts = null) {
  if (!hasWizardBeard(wzChar)) return;
  const role = resolveWizardOutfitRole(wzChar);
  _drawGryffindorBeard(ctx, role, pal, outlineCol, opts);
}

function drawNoriWizardFaceFraming(ctx, wzChar, rx, ry, outlineCol, clock = 0, rig = null) {
  if (!isWizardSurface()) return;
  const role = resolveWizardOutfitRole(wzChar);
  if (_drawGryffindorFaceFraming(ctx, role, rx, ry, outlineCol, clock, rig)) return;
  if (_drawSlytherinFaceFraming(ctx, role, rx, ry, outlineCol, clock, rig)) return;
  if (_drawRavenclawFaceFraming(ctx, role, rx, ry, outlineCol, clock, rig)) return;
  _drawHufflepuffFaceFraming(ctx, role, rx, ry, outlineCol, clock, rig);
}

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
      ctx.fillStyle = "#EEDAC2";
      ctx.strokeStyle = outlineCol;
      ctx.lineWidth = 1.1;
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

  const cg = ctx.createLinearGradient(-brx, -bry, brx, 2);
  cg.addColorStop(0, st.shade);
  cg.addColorStop(0.5, st.hi || st.main);
  cg.addColorStop(1, st.shade);
  ctx.fillStyle = cg;
  ctx.strokeStyle = st.ghost ? st.trim : (role === "voldemort" || role === "bellatrix" ? "#26322D" : outlineCol);
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(0, -bry * 0.45, brx * 1.06, bry * 0.62, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  if (st.trim && !st.ragged) {
    ctx.strokeStyle = st.trim;
    ctx.lineWidth = 0.82;
    ctx.beginPath();
    ctx.ellipse(0, -bry * 0.45, brx * 0.94, bry * 0.52, 0, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.stroke();
  }
  ctx.restore();
}

function drawNoriWizardBellyUpFront(ctx, wzChar, brx, bry, outlineCol, clock, traceBellyBody, pawDefs) {
  if (!isWizardSurface()) return;
  const role = resolveWizardOutfitRole(wzChar);
  const st = getWizardRoleStyle(role);
  const wp = getWizardPropPalette();
  const liningCol = st.tieA || st.trim || wp.gold;

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  ctx.save();
  traceBellyBody();
  ctx.clip();

  if (role === "niffler") {
    ctx.fillStyle = "#1E1B22";
    ctx.strokeStyle = "#F2C446";
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.ellipse(0, -bry * 1.22, brx * 0.44, bry * 0.24, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    [-2.4, 0, 2.4].forEach((gx) => {
      ctx.fillStyle = "#FFD858";
      ctx.beginPath(); ctx.arc(gx, -bry * 1.24, 1.35, 0, Math.PI * 2); ctx.fill();
    });
  } else {
    // Sơ mi trắng / lót nhỏ lộ nhẹ ở cổ chữ V khi nằm ngửa
    if (st.inner === "uniform") {
      ctx.fillStyle = "#F7F5EF";
      ctx.beginPath();
      ctx.moveTo(-brx * 0.34, -bry * 1.04);
      ctx.lineTo(brx * 0.34, -bry * 1.04);
      ctx.lineTo(0, -bry * 1.38);
      ctx.closePath();
      ctx.fill();
    }

    const cg = ctx.createLinearGradient(-brx, -bry * 1.45, brx, -bry * 0.78);
    cg.addColorStop(0, st.shade);
    cg.addColorStop(0.5, st.hi || st.main);
    cg.addColorStop(1, st.shade);
    ctx.fillStyle = cg;
    ctx.strokeStyle = st.ghost ? st.trim : outlineCol;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(-brx * 1.08, -bry * 0.96);
    ctx.quadraticCurveTo(0, -bry * 1.22, brx * 1.08, -bry * 0.96);
    ctx.lineTo(brx * 1.08, -bry * 1.48);
    ctx.quadraticCurveTo(brx * 0.56, -bry * 1.30, 0, -bry * 1.08);
    ctx.quadraticCurveTo(-brx * 0.56, -bry * 1.30, -brx * 1.08, -bry * 1.48);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Đường lụa lót màu Nhà dọc cổ áo
    ctx.strokeStyle = liningCol;
    ctx.lineWidth = 0.95;
    ctx.beginPath();
    ctx.moveTo(-brx * 0.88, -bry * 1.36);
    ctx.quadraticCurveTo(-brx * 0.44, -bry * 1.24, 0, -bry * 1.09);
    ctx.quadraticCurveTo(brx * 0.44, -bry * 1.24, brx * 0.88, -bry * 1.36);
    ctx.stroke();

    if (st.scarf) {
      ctx.strokeStyle = wp.scarfA;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-brx * 0.96, -bry * 1.04);
      ctx.quadraticCurveTo(0, -bry * 1.20, brx * 0.96, -bry * 1.04);
      ctx.stroke();
      ctx.strokeStyle = wp.scarfB;
      ctx.lineWidth = 2.3;
      ctx.setLineDash([2.2, 3.0]);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (st.trim) {
      ctx.strokeStyle = st.trim;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(-brx * 0.96, -bry * 1.04);
      ctx.quadraticCurveTo(0, -bry * 1.20, brx * 0.96, -bry * 1.04);
      ctx.stroke();
    }
  }
  ctx.restore();

  if (role !== "niffler") {
    ctx.fillStyle = role === "snape" || role === "lucius" ? "#2AE888" : role === "umbridge" ? "#FFF2F6" : wp.gold;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 0.78;
    ctx.beginPath();
    ctx.arc(0, -bry * 1.12, 1.45, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}

function drawNoriWizardHatShape(ctx, outlineCol, wzChar = null, clock = 0, isDropped = false, rig = null) {
  const role = resolveWizardOutfitRole(wzChar);
  const st = getWizardRoleStyle(role);
  if (st.noCap) return;
  if (_drawGryffindorHat(ctx, role, outlineCol, clock, isDropped, rig)) return;
  if (_drawSlytherinHat(ctx, role, outlineCol, clock, isDropped, rig)) return;
  if (_drawRavenclawHat(ctx, role, outlineCol, clock, isDropped, rig)) return;
  if (_drawHufflepuffHat(ctx, role, outlineCol, clock, isDropped, rig)) return;

  // Fallback chuẩn 3D cho bất kỳ vai mặc định nào
  const wp = getWizardPropPalette();
  const faceDir = isDropped ? 0 : ((rig && typeof rig.faceDir === "number") ? rig.faceDir : 0);
  const skew = faceDir * 1.3;
  const bend = isDropped ? 1 : (Math.abs(faceDir) > 0.08 ? -Math.sign(faceDir) * Math.min(1, 0.48 + Math.abs(faceDir) * 0.72) : 1);
  _drawWizardPointedHat3D(ctx, {
    outlineCol,
    fillTop: wp.hatHi || wp.hatFill,
    fillMid: wp.hatFill,
    fillShade: wp.hatShade,
    bandCol: wp.hatBand,
    bandHi: wp.gold,
    buckleCol: wp.gold,
    buckleHi: wp.goldHi,
    starCol: wp.goldHi,
    skew,
    bend,
    clock,
    isDropped,
  });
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
    } else if (typeof drawNoriSciFiVisor === "function") {
      drawNoriSciFiVisor(ctx, clock, { standby: true, forceVisor: true });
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

function drawNoriWizardFaceGear(ctx, pal, clock = 0, wzChar = null, faceDir = 0, lookY = 0) {
  if (!isWizardSurface()) return;
  const role = resolveWizardOutfitRole(wzChar);
  if (_drawGryffindorFaceGear(ctx, role, pal, clock, faceDir, lookY)) return;
  if (_drawRavenclawFaceGear(ctx, role, pal, clock, faceDir, lookY)) return;
  _drawHufflepuffFaceGear(ctx, role, pal, clock, faceDir, lookY);
}

function drawNoriWizardCreatureEyes(ctx, wzChar, faceDir = 0, clock = 0, lookY = 0) {
  if (!isWizardSurface()) return;
  const role = resolveWizardOutfitRole(wzChar);
  _drawSlytherinCreatureEyes(ctx, role, faceDir, clock, lookY);
}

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

  const wOpts = { clock, alert, outlineCol, st, wp };
  const drawn =
    _drawGryffindorWeapon(ctx, role, wOpts) ||
    _drawSlytherinWeapon(ctx, role, wOpts) ||
    _drawRavenclawWeapon(ctx, role, wOpts) ||
    _drawHufflepuffWeapon(ctx, role, wOpts);

  if (!drawn) {
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 2.8;
    ctx.beginPath(); ctx.moveTo(0, 3.0); ctx.lineTo(0, -13.4); ctx.stroke();
    ctx.strokeStyle = wp.wand;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    _drawWizardMagicVfx(ctx, 0, -14.0, st.glowRgb || wp.magicRgb, clock, { scale: alert ? 0.96 : 0.78, alert });
  }

  // Cổ tay áo nối liền từ vai áo ra bàn tay nắm chuôi
  if (st.cuff) {
    ctx.save();
    ctx.fillStyle = st.main;
    ctx.strokeStyle = st.ghost ? st.trim : outlineCol;
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.ellipse(-s * 2.0, 0.2, 2.4, 2.05, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    if (st.trim) {
      ctx.strokeStyle = st.trim;
      ctx.lineWidth = 0.85;
      ctx.beginPath(); ctx.moveTo(-s * 1.05, -1.6); ctx.lineTo(-s * 1.05, 1.7); ctx.stroke();
    }
    ctx.restore();
  }

  ctx.fillStyle = pawColor;
  ctx.strokeStyle = outlineCol;
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.ellipse(-s * 0.25, -0.1, 2.25, 1.9, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.restore();
}

// =========================================================================
// 0D. BẢNG GHIM SĂN KÈO HARRY POTTER ULTRA v244 — 4 NHÀ HOGWARTS ĐA TẦNG
//     Kiến trúc 3 Tầng (Gothic Diorama Crown · Recessed Board · Carved Pedestal)
//     2 Lớp Đồ Hoạ: Static Ultra Matte Painting (LRU Cached) + Live 60fps FX
//     (dark: Gryffindor · emerald: Slytherin · midnight: Ravenclaw · light: Hufflepuff)
// =========================================================================
(function initWizardBountyBoardEngine() {
  const _bbStaticCache = new Map();
  const _BB_CACHE_MAX = 14;
  let _bbResizeObs = null;
  let _bbInterObs = null;
  let _bbMutObs = null;
  let _bbObservedEl = null;
  let _bbResizeTimer = null;
  let _bbInViewport = true;
  let _bbRafId = 0;
  let _bbLastFrameTs = 0;
  let _bbClock = 0;
  let _bbLiveCanvas = null;
  let _bbLiveCtx = null;
  let _bbLiveHouse = "";
  let _bbLiveMetrics = null;

  function _hexToRgbStr(col) {
    if (!col || typeof col !== "string") return "255, 200, 100";
    const s = col.trim();
    if (/^\d+\s*,\s*\d+\s*,\s*\d+$/.test(s)) return s;
    const mRgb = s.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
    if (mRgb) return `${mRgb[1]}, ${mRgb[2]}, ${mRgb[3]}`;
    const mHex = s.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
    if (mHex) {
      let hex = mHex[1];
      if (hex.length === 3) hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
      const n = parseInt(hex, 16);
      return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
    }
    return "255, 200, 100";
  }

  function _getWzBountyHouseId() {
    const th = document.documentElement.getAttribute("data-theme") || (typeof state !== "undefined" && state.theme) || "light";
    if (th === "dark") return "gryffindor";
    if (th === "emerald") return "slytherin";
    if (th === "midnight") return "ravenclaw";
    return "hufflepuff";
  }

  function _isWzBountySurface() {
    const sf = (typeof getUiSurfaceId === "function" ? getUiSurfaceId() : (document.documentElement.getAttribute("data-surface") || "classic"));
    return sf === "wizard";
  }

  function _isWzBountyRichFx() {
    if (document.body && document.body.classList.contains("fx-lite")) return false;
    if (typeof isRichFx === "function") return !!isRichFx();
    return true;
  }

  function _isNewsViewActive() {
    const v = document.getElementById("view-news");
    if (!v) return false;
    return v.classList.contains("active") || getComputedStyle(v).display !== "none";
  }

  function _computeWzBountyMetrics(w, h) {
    const bw = Math.max(240, Math.round(w));
    const bh = Math.max(220, Math.round(h));
    const isWide = bw >= 620;
    const cx = bw * 0.5;
    const crownH = isWide ? 118 : 92;
    const baseH = isWide ? 34 : 26;
    const pillarW = isWide ? 24 : 13;
    const archHW = Math.min(bw * 0.36, isWide ? 240 : 126);
    const archTop = isWide ? 10 : 8;
    const archBot = crownH - (isWide ? 6 : 4);
    const bodyTop = crownH;
    const bodyBot = Math.max(bodyTop + 60, bh - baseH);
    const plaqueY = crownH - (isWide ? 28 : 23);
    return { w: bw, h: bh, cx, isWide, crownH, baseH, pillarW, archHW, archTop, archBot, bodyTop, bodyBot, plaqueY };
  }

  function _createWzBountyKit(M) {
    const release = (cv) => {
      if (!cv) return;
      if (typeof releaseCanvas === "function") {
        releaseCanvas(cv);
      } else {
        try { cv.width = 0; cv.height = 0; } catch {}
      }
    };

    const makePrng = (seedInit) => {
      let s = (seedInit >>> 0) || 1;
      return () => {
        s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
        return s / 4294967296;
      };
    };

    const noise = (t, off = 0) =>
      Math.sin(t * 7.1 + off) * 0.50 +
      Math.sin(t * 16.7 + off * 1.85) * 0.32 +
      Math.cos(t * 30.3 + off * 2.45) * 0.18;

    const createStoneTile = (ctx, seedVal, tint = [0, 0, 0], crackCol = "rgba(18, 10, 12, 0.38)", crackCount = 20) => {
      const rnd = makePrng(seedVal);
      const tile = document.createElement("canvas");
      tile.width = 128; tile.height = 128;
      const tctx = tile.getContext("2d");
      const img = tctx.createImageData(128, 128);
      const d = img.data;
      for (let i = 0; i < d.length; i += 4) {
        const r0 = rnd();
        const sp = r0 < 0.08 ? -44 : r0 > 0.92 ? 36 : (r0 - 0.5) * 42;
        const bv = Math.max(0, Math.min(255, Math.round(126 + sp)));
        d[i]     = Math.max(0, Math.min(255, bv + (tint[0] || 0)));
        d[i + 1] = Math.max(0, Math.min(255, bv + (tint[1] || 0)));
        d[i + 2] = Math.max(0, Math.min(255, bv + (tint[2] || 0)));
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

    const applyPattern = (ctx, pat, x0, y0, tw, th, alpha = 0.22, comp = "overlay") => {
      if (!pat) return;
      ctx.save();
      ctx.globalCompositeOperation = comp || "overlay";
      ctx.globalAlpha = alpha;
      ctx.fillStyle = pat;
      ctx.fillRect(x0, y0, tw, th);
      ctx.restore();
    };

    const drawStoneMasonry = (ctx, x0, y0, mw, mh, baseGradStops, mortarCol, stonePat, patAlpha = 0.22) => {
      const wg = ctx.createLinearGradient(0, y0, 0, y0 + mh);
      (baseGradStops || [[0, "#1c1c1c"], [1, "#101010"]]).forEach(([stop, col]) => wg.addColorStop(stop, col));
      ctx.fillStyle = wg;
      ctx.fillRect(x0, y0, mw, mh);

      ctx.save();
      ctx.lineWidth = 0.95;
      const courseH = 18;
      for (let y = y0 + courseH; y < y0 + mh; y += courseH) {
        ctx.strokeStyle = mortarCol || "rgba(0,0,0,0.34)";
        ctx.beginPath(); ctx.moveTo(x0, y + 0.8); ctx.lineTo(x0 + mw, y + 0.8); ctx.stroke();
        ctx.strokeStyle = "rgba(255,255,255,0.045)";
        ctx.beginPath(); ctx.moveTo(x0, y - 0.2); ctx.lineTo(x0 + mw, y - 0.2); ctx.stroke();
        const rowOff = (Math.floor((y - y0) / courseH) % 2) * 22;
        ctx.strokeStyle = mortarCol || "rgba(0,0,0,0.34)";
        for (let x = x0 + rowOff; x < x0 + mw; x += 44) {
          ctx.beginPath(); ctx.moveTo(x + 0.5, y - courseH); ctx.lineTo(x + 0.5, y); ctx.stroke();
        }
      }
      ctx.restore();
      if (stonePat) applyPattern(ctx, stonePat, x0, y0, mw, mh, patAlpha, "overlay");
    };

    const _traceArch = (ctx, acx, topY, halfW, botY, springRatio = 0.45) => {
      const springY = topY + Math.min((botY - topY) * springRatio, halfW * 0.96);
      ctx.beginPath();
      ctx.moveTo(acx - halfW, botY);
      ctx.lineTo(acx - halfW, springY);
      ctx.quadraticCurveTo(acx - halfW, topY + (springY - topY) * 0.24, acx, topY);
      ctx.quadraticCurveTo(acx + halfW, topY + (springY - topY) * 0.24, acx + halfW, springY);
      ctx.lineTo(acx + halfW, botY);
      ctx.closePath();
    };

    const clipGothicArch = (ctx, acx, topY, halfW, botY, springRatio = 0.45) => {
      _traceArch(ctx, acx, topY, halfW, botY, springRatio);
      ctx.clip();
    };

    const drawGothicArchVoussoirs = (ctx, acx, topY, halfW, botY, springRatio, stoneHi, stoneDark, mortarCol, rimCol) => {
      const sr = springRatio || 0.45;
      const springY = topY + Math.min((botY - topY) * sr, halfW * 0.96);
      const ringW = Math.max(5.5, Math.min(11, halfW * 0.068));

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

      ctx.strokeStyle = mortarCol;
      ctx.lineWidth = 0.95;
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
        for (let y = springY + 12; y < botY; y += 14) {
          ctx.beginPath();
          ctx.moveTo(acx + sd * halfW, y);
          ctx.lineTo(acx + sd * (halfW + ringW), y);
          ctx.stroke();
        }
      });

      // Keystone
      ctx.fillStyle = stoneHi;
      ctx.strokeStyle = mortarCol;
      ctx.lineWidth = 0.95;
      ctx.beginPath();
      ctx.moveTo(acx - 4.4, topY - ringW * 0.92);
      ctx.lineTo(acx + 4.4, topY - ringW * 0.92);
      ctx.lineTo(acx + 2.8, topY + 2.0);
      ctx.lineTo(acx - 2.8, topY + 2.0);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      // Rim highlight
      ctx.strokeStyle = rimCol;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(acx - halfW - ringW, botY);
      ctx.lineTo(acx - halfW - ringW, springY);
      ctx.quadraticCurveTo(acx - halfW - ringW, topY + (springY - topY) * 0.20, acx, topY - ringW * 0.85);
      ctx.quadraticCurveTo(acx + halfW + ringW, topY + (springY - topY) * 0.20, acx + halfW + ringW, springY);
      ctx.lineTo(acx + halfW + ringW, botY);
      ctx.stroke();

      // Inner arch shadow bevel
      ctx.strokeStyle = "rgba(0,0,0,0.42)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(acx - halfW, botY);
      ctx.lineTo(acx - halfW, springY);
      ctx.quadraticCurveTo(acx - halfW, topY + (springY - topY) * 0.24, acx, topY);
      ctx.quadraticCurveTo(acx + halfW, topY + (springY - topY) * 0.24, acx + halfW, springY);
      ctx.lineTo(acx + halfW, botY);
      ctx.stroke();
      ctx.restore();
    };

    const drawRoseWindowTracery = (ctx, acx, topY, halfW, botY, stoneCol, rimCol, glassGlowCol) => {
      const archH = Math.max(24, botY - topY);
      const rad = Math.max(8, Math.min(16, archH * 0.16, halfW * 0.14));
      const rcy = topY + rad * 1.24;

      ctx.save();
      _traceArch(ctx, acx, topY, halfW, botY, 0.46);
      ctx.clip();

      ctx.strokeStyle = stoneCol;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(acx, topY);
      ctx.lineTo(acx, rcy - rad);
      ctx.moveTo(acx - rad * 0.92, rcy + rad * 0.12);
      ctx.quadraticCurveTo(acx - halfW * 0.45, rcy + rad * 0.24, acx - halfW * 0.96, rcy + rad * 1.42);
      ctx.moveTo(acx + rad * 0.92, rcy + rad * 0.12);
      ctx.quadraticCurveTo(acx + halfW * 0.45, rcy + rad * 0.24, acx + halfW * 0.96, rcy + rad * 1.42);
      ctx.stroke();

      if (glassGlowCol) {
        const rg = ctx.createRadialGradient(acx, rcy, 1, acx, rcy, rad * 1.45);
        rg.addColorStop(0, glassGlowCol);
        rg.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = rg;
        ctx.beginPath(); ctx.arc(acx, rcy, rad * 1.45, 0, Math.PI * 2); ctx.fill();
      }

      ctx.strokeStyle = stoneCol;
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(acx, rcy, rad, 0, Math.PI * 2); ctx.stroke();

      ctx.strokeStyle = rimCol;
      ctx.lineWidth = 1.0;
      ctx.beginPath(); ctx.arc(acx, rcy, rad * 0.86, 0, Math.PI * 2); ctx.stroke();

      ctx.strokeStyle = rimCol;
      ctx.globalAlpha = 0.65;
      ctx.lineWidth = 0.75;
      for (let i = 0; i < 8; i++) {
        const ang = (i * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(acx + Math.cos(ang) * rad * 0.28, rcy + Math.sin(ang) * rad * 0.28);
        ctx.lineTo(acx + Math.cos(ang) * rad * 0.86, rcy + Math.sin(ang) * rad * 0.86);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.beginPath(); ctx.arc(acx, rcy, rad * 0.28, 0, Math.PI * 2); ctx.stroke();

      ctx.strokeStyle = stoneCol;
      ctx.globalAlpha = 0.48;
      ctx.lineWidth = 1.35;
      [-0.78, 0.78].forEach((f) => {
        const mx = acx + halfW * f;
        ctx.beginPath(); ctx.moveTo(mx, topY + archH * 0.14); ctx.lineTo(mx, botY); ctx.stroke();
      });
      ctx.strokeStyle = rimCol;
      ctx.globalAlpha = 0.30;
      ctx.lineWidth = 0.7;
      [-0.78, 0.78].forEach((f) => {
        const mx = acx + halfW * f + (f < 0 ? 1 : -1);
        ctx.beginPath(); ctx.moveTo(mx, topY + archH * 0.16); ctx.lineTo(mx, botY); ctx.stroke();
      });
      ctx.restore();
    };

    const drawPainterlyCloud = (ctx, clx, cly, sc, opts = {}) => {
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

      const puffs =
        variant === 1
          ? [[-54, 11, 18], [-38, 4, 24], [-18, -6, 29], [2, -11, 27], [22, -4, 24], [40, 5, 20], [56, 11, 15], [-28, 12, 22], [-4, 11, 26], [18, 12, 23], [36, 12, 18]]
          : variant === 2
          ? [[-44, 10, 16], [-26, 2, 22], [-6, -7, 25], [14, -3, 22], [32, 5, 18], [46, 10, 14], [-16, 11, 20], [8, 11, 21], [26, 11, 17]]
          : [[-58, 12, 18], [-40, 4, 25], [-20, -4, 28], [0, -14, 33], [21, -7, 27], [39, 2, 23], [55, 9, 17], [66, 13, 12], [-32, 13, 22], [-8, 12, 27], [16, 12, 25], [38, 13, 20]];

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
        pg.addColorStop(0.52, "rgba(255,255,255,0.92)");
        pg.addColorStop(0.80, "rgba(255,255,255,0.44)");
        pg.addColorStop(1, "rgba(255,255,255,0)");
        mctx.fillStyle = pg;
        mctx.beginPath(); mctx.arc(px0, py0, pr * 1.18, 0, Math.PI * 2); mctx.fill();
      }
      mctx.globalCompositeOperation = "destination-in";
      const baseCut = mctx.createLinearGradient(0, -54, 0, 32);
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
      rctx.drawImage(maskC, -sunDir * 3.8, litFromBottom ? -5.0 : 5.4);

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

      bctx.globalCompositeOperation = "source-atop";
      const shG = bctx.createLinearGradient(0, cy0 - 12, 0, cy0 + 24);
      shG.addColorStop(0, "rgba(0,0,0,0)");
      shG.addColorStop(0.48, shadeCol);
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

      ctx.drawImage(bodyC, dx0, dy0, drawW, drawH);

      ctx.save();
      ctx.globalCompositeOperation = "screen";
      ctx.globalAlpha = alpha * 0.50;
      ctx.drawImage(rimC, dx0 - drawW * 0.025 + sunDir * 1.4, dy0 - drawH * 0.025 + (litFromBottom ? 1.5 : -1.5), drawW * 1.05, drawH * 1.05);
      ctx.globalAlpha = alpha * 0.88;
      ctx.drawImage(rimC, dx0, dy0, drawW, drawH);
      ctx.restore();

      ctx.restore();
      release(maskC); release(rimC); release(bodyC);
    };

    const drawSoftWisps = (ctx, wisps, rgb, maxA = 0.24) => {
      if (!Array.isArray(wisps)) return;
      ctx.save();
      for (let i = 0; i < wisps.length; i++) {
        const [wx, wy, rxW, ryW, rot, mul] = wisps[i];
        ctx.save();
        ctx.translate(wx, wy);
        ctx.rotate(rot || 0);
        ctx.scale(1, ryW / Math.max(1, rxW));
        const wg = ctx.createRadialGradient(0, 0, 1.5, 0, 0, Math.max(2, rxW));
        wg.addColorStop(0, `rgba(${rgb}, ${(maxA * (mul ?? 1)).toFixed(3)})`);
        wg.addColorStop(0.55, `rgba(${rgb}, ${(maxA * 0.38 * (mul ?? 1)).toFixed(3)})`);
        wg.addColorStop(1, `rgba(${rgb}, 0)`);
        ctx.fillStyle = wg;
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(2, rxW), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    };

    const drawFeatheredRays = (ctx, cfg = {}) => {
      const {
        srcX = M.cx,
        srcY = M.archTop + 10,
        cx = M.cx,
        endY = (cfg.endY ?? cfg.fy ?? (M.archBot + 14)),
        spanW = (cfg.spanW ?? cfg.w ?? (M.archHW * 2.15)),
        coreRgb = "255,244,200",
        midRgb = "255,204,104",
        edgeRgb = "218,128,62",
        alpha = 0.22,
        targets = [-0.26, -0.06, 0.16, 0.32],
        raySpread = 0.22,
        blend = "screen",
      } = cfg;
      const rayC = document.createElement("canvas");
      rayC.width = 140; rayC.height = 240;
      const rctx = rayC.getContext("2d");
      const vG = rctx.createLinearGradient(70, 0, 70, 240);
      vG.addColorStop(0, `rgba(${coreRgb}, 0)`);
      vG.addColorStop(0.14, `rgba(${coreRgb}, 0.90)`);
      vG.addColorStop(0.52, `rgba(${midRgb}, 0.50)`);
      vG.addColorStop(0.84, `rgba(${edgeRgb}, 0.14)`);
      vG.addColorStop(1, `rgba(${edgeRgb}, 0)`);
      rctx.fillStyle = vG;
      rctx.beginPath();
      rctx.moveTo(54, 0); rctx.lineTo(86, 0); rctx.lineTo(136, 240); rctx.lineTo(4, 240); rctx.closePath();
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
      ctx.globalCompositeOperation = blend || "screen";
      for (let i = 0; i < targets.length; i++) {
        const tx = cx + targets[i] * spanW;
        const ty = endY;
        const dx = tx - srcX;
        const dy = ty - srcY;
        const len = Math.hypot(dx, dy);
        const ang = Math.atan2(dy, dx) - Math.PI * 0.5;
        const rw = (i % 2 === 0 ? raySpread : raySpread * 0.76) * Math.min(spanW * 0.95, 340);
        ctx.save();
        ctx.translate(srcX, srcY);
        ctx.rotate(ang);
        ctx.globalAlpha = alpha * (i % 2 === 0 ? 1.0 : 0.74);
        ctx.drawImage(rayC, -rw * 0.5, -8, rw, len + 14);
        ctx.restore();
      }
      ctx.restore();
      release(rayC);
    };

    const drawWallTorch = (ctx, tx, ty, sc, flameCore, flameMid, flameOuter, bracketCol) => {
      const glowRgb = _hexToRgbStr(flameOuter || flameMid);
      ctx.save();
      ctx.translate(tx, ty);
      ctx.scale(sc || 1, sc || 1);

      const tg = ctx.createRadialGradient(0, -13, 1, 0, -13, 40);
      tg.addColorStop(0, `rgba(${glowRgb}, 0.56)`);
      tg.addColorStop(0.40, `rgba(${glowRgb}, 0.20)`);
      tg.addColorStop(1, `rgba(${glowRgb}, 0)`);
      ctx.fillStyle = tg;
      ctx.beginPath(); ctx.arc(0, -13, 40, 0, Math.PI * 2); ctx.fill();

      ctx.strokeStyle = bracketCol || "#38241A";
      ctx.fillStyle = bracketCol || "#38241A";
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(0, 14); ctx.lineTo(0, -4);
      ctx.moveTo(-4.8, -4); ctx.quadraticCurveTo(0, 2.8, 4.8, -4);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-5.4, -5.4); ctx.lineTo(5.4, -5.4); ctx.lineTo(3.1, 1.5); ctx.lineTo(-3.1, 1.5); ctx.closePath();
      ctx.fill();

      ctx.fillStyle = flameOuter || flameMid;
      ctx.globalAlpha = 0.78;
      ctx.beginPath();
      ctx.moveTo(0, -22.5);
      ctx.bezierCurveTo(6.8, -14.5, 6.0, -7, 0, -5.6);
      ctx.bezierCurveTo(-6.0, -7, -6.8, -14.5, 0, -22.5);
      ctx.fill();

      ctx.globalAlpha = 1;
      ctx.fillStyle = flameMid;
      ctx.beginPath();
      ctx.moveTo(0, -19.5);
      ctx.bezierCurveTo(5.0, -13.2, 4.5, -7.2, 0, -6.0);
      ctx.bezierCurveTo(-4.5, -7.2, -5.0, -13.2, 0, -19.5);
      ctx.fill();

      ctx.fillStyle = flameCore;
      ctx.beginPath();
      ctx.moveTo(0, -15.2);
      ctx.bezierCurveTo(2.7, -11.0, 2.5, -7.6, 0, -6.6);
      ctx.bezierCurveTo(-2.5, -7.6, -2.7, -11.0, 0, -15.2);
      ctx.fill();
      ctx.restore();
    };

    const drawBrassLantern = (ctx, lx, ly, sc, glowCore, glowHalo, metalCol) => {
      const glowRgb = _hexToRgbStr(glowHalo || glowCore);
      ctx.save();
      ctx.translate(lx, ly);
      ctx.scale(sc || 1, sc || 1);

      const hg = ctx.createRadialGradient(0, 2, 1, 0, 2, 38);
      hg.addColorStop(0, `rgba(${glowRgb}, 0.56)`);
      hg.addColorStop(0.42, `rgba(${glowRgb}, 0.20)`);
      hg.addColorStop(1, `rgba(${glowRgb}, 0)`);
      ctx.fillStyle = hg;
      ctx.beginPath(); ctx.arc(0, 2, 38, 0, Math.PI * 2); ctx.fill();

      ctx.strokeStyle = metalCol || "#C89844";
      ctx.lineWidth = 1.65;
      ctx.beginPath();
      ctx.moveTo(0, -15); ctx.lineTo(0, -9);
      ctx.arc(0, -10.5, 2.2, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = metalCol || "#C89844";
      ctx.beginPath();
      ctx.moveTo(-7.2, -4.5); ctx.lineTo(0, -9.5); ctx.lineTo(7.2, -4.5); ctx.closePath();
      ctx.fill();

      const cg = ctx.createRadialGradient(0, 1.5, 0.5, 0, 1.5, 7.5);
      cg.addColorStop(0, glowCore || "#FFFDF0");
      cg.addColorStop(0.65, glowHalo || "rgba(255,214,116,0.72)");
      cg.addColorStop(1, `rgba(${glowRgb}, 0.24)`);
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.moveTo(-5.5, -4.5); ctx.lineTo(5.5, -4.5); ctx.lineTo(4.2, 8.2); ctx.lineTo(-4.2, 8.2); ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = metalCol || "#C89844";
      ctx.lineWidth = 1.15;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -4.5); ctx.lineTo(0, 8.2);
      ctx.moveTo(-5.0, 8.5); ctx.lineTo(5.0, 8.5);
      ctx.stroke();
      ctx.fillStyle = metalCol || "#C89844";
      ctx.beginPath();
      ctx.moveTo(-5.2, 8.2); ctx.lineTo(5.2, 8.2); ctx.lineTo(2.4, 11.2); ctx.lineTo(-2.4, 11.2); ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    const drawHouseBanner = (ctx, bx, by, bw, bh, cTop, cBot, trimCol, stripeCol) => {
      ctx.save();
      ctx.translate(bx, by);
      const notch = Math.min(10, bh * 0.22);

      ctx.fillStyle = "rgba(0,0,0,0.34)";
      ctx.beginPath();
      ctx.moveTo(-bw * 0.5 + 2.5, 2);
      ctx.lineTo(bw * 0.5 + 2.5, 2);
      ctx.lineTo(bw * 0.5 + 2.5, bh + 2);
      ctx.lineTo(2.5, bh - notch + 2);
      ctx.lineTo(-bw * 0.5 + 2.5, bh + 2);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = trimCol || "#E8BA44";
      ctx.fillRect(-bw * 0.64, -2.8, bw * 1.28, 2.8);
      ctx.beginPath();
      ctx.arc(-bw * 0.66, -1.4, 2.0, 0, Math.PI * 2);
      ctx.arc(bw * 0.66, -1.4, 2.0, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(-bw * 0.5, 0);
      ctx.lineTo(bw * 0.5, 0);
      ctx.lineTo(bw * 0.5, bh);
      ctx.lineTo(0, bh - notch);
      ctx.lineTo(-bw * 0.5, bh);
      ctx.closePath();
      const bg = ctx.createLinearGradient(0, 0, 0, bh);
      bg.addColorStop(0, cTop);
      bg.addColorStop(1, cBot || cTop);
      ctx.fillStyle = bg;
      ctx.fill();

      ctx.save();
      ctx.clip();
      ctx.fillStyle = stripeCol || trimCol || "#F4C852";
      ctx.globalAlpha = 0.85;
      ctx.fillRect(-bw * 0.30, 0, bw * 0.13, bh);
      ctx.fillRect(bw * 0.17, 0, bw * 0.13, bh);
      ctx.fillRect(-bw * 0.5, bh * 0.12, bw, 2.0);
      ctx.beginPath();
      ctx.moveTo(0, bh * 0.36);
      ctx.lineTo(bw * 0.16, bh * 0.46);
      ctx.lineTo(0, bh * 0.56);
      ctx.lineTo(-bw * 0.16, bh * 0.46);
      ctx.closePath();
      ctx.fill();

      const foldG = ctx.createLinearGradient(-bw * 0.5, 0, bw * 0.5, 0);
      foldG.addColorStop(0, "rgba(0,0,0,0.32)");
      foldG.addColorStop(0.28, "rgba(255,255,255,0.12)");
      foldG.addColorStop(0.54, "rgba(0,0,0,0.14)");
      foldG.addColorStop(0.76, "rgba(255,255,255,0.08)");
      foldG.addColorStop(1, "rgba(0,0,0,0.36)");
      ctx.globalAlpha = 1;
      ctx.fillStyle = foldG;
      ctx.fillRect(-bw * 0.5, 0, bw, bh);
      ctx.restore();

      ctx.strokeStyle = trimCol || "#E8BA44";
      ctx.lineWidth = 1.05;
      ctx.stroke();
      ctx.restore();
    };

    const applyFilmGrain = (ctx, gw, gh, seedVal, alpha = 0.032, tint = [2, 1, -1]) => {
      const rnd = makePrng(seedVal);
      const gr = document.createElement("canvas");
      gr.width = 128; gr.height = 128;
      const gctx = gr.getContext("2d");
      const img = gctx.createImageData(128, 128);
      const d = img.data;
      for (let i = 0; i < d.length; i += 4) {
        const v = Math.floor(110 + rnd() * 36);
        d[i] = Math.min(255, Math.max(0, v + (tint[0] || 0)));
        d[i + 1] = Math.min(255, Math.max(0, v + (tint[1] || 0)));
        d[i + 2] = Math.min(255, Math.max(0, v + (tint[2] || 0)));
        d[i + 3] = 255;
      }
      gctx.putImageData(img, 0, 0);
      ctx.save();
      ctx.globalCompositeOperation = "overlay";
      ctx.globalAlpha = alpha;
      const pat = ctx.createPattern(gr, "repeat");
      if (pat) { ctx.fillStyle = pat; ctx.fillRect(0, 0, gw, gh); }
      ctx.restore();
      release(gr);
    };

    return {
      makePrng,
      noise,
      createStoneTile,
      applyPattern,
      drawStoneMasonry,
      drawGothicArchVoussoirs,
      clipGothicArch,
      drawRoseWindowTracery,
      drawPainterlyCloud,
      drawSoftWisps,
      drawFeatheredRays,
      drawWallTorch,
      drawBrassLantern,
      drawHouseBanner,
      applyFilmGrain,
      release,
    };
  }

  function _storeBbStaticCache(cacheKey, canvasEl) {
    let url = "";
    try {
      url = canvasEl.toDataURL("image/webp", 0.92);
      if (!url || !url.startsWith("data:image/webp")) {
        url = canvasEl.toDataURL("image/png");
      }
    } catch {
      try { url = canvasEl.toDataURL("image/png"); } catch { url = ""; }
    }
    if (typeof releaseCanvas === "function") releaseCanvas(canvasEl);
    else { try { canvasEl.width = 0; canvasEl.height = 0; } catch {} }
    if (!url) return "";
    if (_bbStaticCache.size >= _BB_CACHE_MAX) {
      const firstKey = _bbStaticCache.keys().next().value;
      if (firstKey !== undefined) _bbStaticCache.delete(firstKey);
    }
    _bbStaticCache.set(cacheKey, url);
    return url;
  }

  function buildWizardBountyStaticUrl(houseId, bw, bh) {
    const M = _computeWzBountyMetrics(bw, bh);
    const rawDpr = (typeof window !== "undefined" ? Number(window.devicePixelRatio) : 2) || 2;
    const targetDpr = Math.min(M.w >= 920 ? 2 : 2.75, Math.max(1.5, rawDpr));
    const areaDprCap = Math.sqrt(8500000 / Math.max(1, M.w * M.h));
    const bgDpr = Math.max(1, Math.min(targetDpr, areaDprCap));
    const dprTag = bgDpr.toFixed(2);
    const cacheKey = `${houseId}_${M.w}x${M.h}@${dprTag}`;

    if (_bbStaticCache.has(cacheKey)) {
      const hit = _bbStaticCache.get(cacheKey);
      _bbStaticCache.delete(cacheKey);
      _bbStaticCache.set(cacheKey, hit);
      return { url: hit, sig: cacheKey, M };
    }

    const house = window._WZ_BB_HOUSES && (window._WZ_BB_HOUSES[houseId] || window._WZ_BB_HOUSES.hufflepuff);
    if (!house || typeof house.drawStatic !== "function") return { url: "", sig: "", M };

    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(M.w * bgDpr));
    c.height = Math.max(1, Math.round(M.h * bgDpr));
    const ctx = c.getContext("2d");
    ctx.setTransform(bgDpr, 0, 0, bgDpr, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.lineJoin = "round";
    ctx.lineCap = "round";

    const kit = _createWzBountyKit(M);
    try {
      house.drawStatic(ctx, M, kit);
    } catch (err) {
      console.error("[WizardBountyStatic]", houseId, err);
    }
    const url = _storeBbStaticCache(cacheKey, c);
    return { url, sig: cacheKey, M };
  }

  function _stopWizardBountyLive() {
    if (_bbRafId) {
      cancelAnimationFrame(_bbRafId);
      _bbRafId = 0;
    }
    _bbLastFrameTs = 0;
    if (_bbLiveCtx && _bbLiveCanvas) {
      try {
        _bbLiveCtx.setTransform(1, 0, 0, 1, 0, 0);
        _bbLiveCtx.clearRect(0, 0, _bbLiveCanvas.width, _bbLiveCanvas.height);
      } catch {}
    }
  }

  function _stepWizardBountyLive(ts) {
    _bbRafId = 0;
    if (
      !_bbLiveCanvas ||
      !_bbLiveCtx ||
      !_bbLiveCanvas.isConnected ||
      document.hidden ||
      !_bbInViewport ||
      !_isWzBountySurface() ||
      !_isWzBountyRichFx() ||
      !_isNewsViewActive()
    ) {
      _stopWizardBountyLive();
      return;
    }

    const dt = _bbLastFrameTs ? Math.min(0.05, Math.max(0.004, (ts - _bbLastFrameTs) / 1000)) : 0.016;
    _bbLastFrameTs = ts;
    _bbClock += dt;

    const house = window._WZ_BB_HOUSES && (window._WZ_BB_HOUSES[_bbLiveHouse] || window._WZ_BB_HOUSES.hufflepuff);
    if (house && typeof house.drawLive === "function" && _bbLiveMetrics) {
      const M = _bbLiveMetrics;
      const dpr = _bbLiveCanvas._wzDpr || 1;
      _bbLiveCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      _bbLiveCtx.clearRect(0, 0, M.w, M.h);
      try {
        const sp = typeof getWizardLiveFxSprites === "function" ? getWizardLiveFxSprites() : {};
        house.drawLive(_bbLiveCtx, M, _bbClock, sp);
      } catch (err) {
        console.error("[WizardBountyLive]", _bbLiveHouse, err);
        _stopWizardBountyLive();
        return;
      }
    }
    _bbRafId = requestAnimationFrame(_stepWizardBountyLive);
  }

  function _ensureWizardBountyLive(board, houseId, M) {
    const wrap = board.querySelector(".bb-canvas-wrap");
    if (!wrap) return;
    let cv = wrap.querySelector("canvas.bb-live-fx");
    const shouldRun = !document.hidden && _bbInViewport && _isWzBountySurface() && _isWzBountyRichFx() && _isNewsViewActive();

    if (!shouldRun) {
      _stopWizardBountyLive();
      if (cv) cv.style.display = "none";
      return;
    }

    if (!cv) {
      cv = document.createElement("canvas");
      cv.className = "bb-live-fx";
      cv.setAttribute("aria-hidden", "true");
      wrap.appendChild(cv);
    }
    cv.style.display = "block";

    const rawDpr = (typeof window !== "undefined" ? Number(window.devicePixelRatio) : 1.5) || 1.5;
    const areaCap = Math.sqrt(4200000 / Math.max(1, M.w * M.h));
    const liveDpr = Math.max(1, Math.min(2, rawDpr, areaCap));
    const pw = Math.max(1, Math.round(M.w * liveDpr));
    const ph = Math.max(1, Math.round(M.h * liveDpr));
    if (cv.width !== pw || cv.height !== ph) {
      cv.width = pw;
      cv.height = ph;
    }
    cv._wzDpr = liveDpr;
    _bbLiveCanvas = cv;
    _bbLiveCtx = cv.getContext("2d");
    _bbLiveHouse = houseId;
    _bbLiveMetrics = M;

    if (!_bbRafId) {
      _bbLastFrameTs = 0;
      _bbRafId = requestAnimationFrame(_stepWizardBountyLive);
    }
  }

  function _bindWizardBountyObservers(board) {
    if (!board || _bbObservedEl === board) return;
    _bbObservedEl = board;

    if (_bbResizeObs) { try { _bbResizeObs.disconnect(); } catch {} _bbResizeObs = null; }
    if (typeof ResizeObserver === "function") {
      _bbResizeObs = new ResizeObserver(() => {
        if (_bbResizeTimer) clearTimeout(_bbResizeTimer);
        _bbResizeTimer = setTimeout(() => {
          _bbResizeTimer = null;
          refreshWizardBountyBoardBg();
        }, 70);
      });
      _bbResizeObs.observe(board);
    }

    if (_bbInterObs) { try { _bbInterObs.disconnect(); } catch {} _bbInterObs = null; }
    if (typeof IntersectionObserver === "function") {
      _bbInterObs = new IntersectionObserver(
        (entries) => {
          const entry = entries[entries.length - 1];
          _bbInViewport = !entry || entry.isIntersecting;
          if (_bbInViewport) refreshWizardBountyBoardBg();
          else _stopWizardBountyLive();
        },
        { rootMargin: "80px 0px" }
      );
      _bbInterObs.observe(board);
    } else {
      _bbInViewport = true;
    }
  }

  function _ensureGlobalLifecycleObservers() {
    if (_bbMutObs) return;
    if (typeof MutationObserver === "function") {
      _bbMutObs = new MutationObserver(() => {
        if (_isWzBountySurface()) refreshWizardBountyBoardBg();
        else _stopWizardBountyLive();
      });
      if (document.body) {
        _bbMutObs.observe(document.body, { attributes: true, attributeFilter: ["class"] });
      }
      const newsView = document.getElementById("view-news");
      if (newsView) {
        _bbMutObs.observe(newsView, { attributes: true, attributeFilter: ["class", "style"] });
      }
    }
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) _stopWizardBountyLive();
      else if (_isWzBountySurface()) refreshWizardBountyBoardBg();
    });
  }

  function refreshWizardBountyBoardBg() {
    _ensureGlobalLifecycleObservers();
    const board = document.querySelector("#view-news .bb-board, .bb-board");
    if (!board || !_isWzBountySurface()) {
      _stopWizardBountyLive();
      if (board) {
        const oldWrap = board.querySelector(".bb-canvas-wrap");
        if (oldWrap) oldWrap.remove();
      }
      return;
    }

    _bindWizardBountyObservers(board);

    let wrap = board.querySelector(".bb-canvas-wrap");
    if (!wrap) {
      wrap = document.createElement("div");
      wrap.className = "bb-canvas-wrap";
      wrap.setAttribute("aria-hidden", "true");
      board.insertBefore(wrap, board.firstChild);
    }
    let img = wrap.querySelector("img.bb-canvas-bg");
    if (!img) {
      img = document.createElement("img");
      img.className = "bb-canvas-bg";
      img.alt = "";
      img.decoding = "async";
      img.setAttribute("aria-hidden", "true");
      wrap.insertBefore(img, wrap.firstChild);
    }

    const rect = board.getBoundingClientRect();
    const bw = Math.round((rect && rect.width >= 120) ? rect.width : (board.clientWidth || 360));
    const bh = Math.round((rect && rect.height >= 120) ? rect.height : (board.clientHeight || 320));
    if (bw < 120 || bh < 120) return;

    const houseId = _getWzBountyHouseId();
    const M = _computeWzBountyMetrics(bw, bh);
    const rawDpr = (typeof window !== "undefined" ? Number(window.devicePixelRatio) : 2) || 2;
    const targetDpr = Math.min(M.w >= 920 ? 2 : 2.75, Math.max(1.5, rawDpr));
    const areaDprCap = Math.sqrt(8500000 / Math.max(1, M.w * M.h));
    const bgDpr = Math.max(1, Math.min(targetDpr, areaDprCap)).toFixed(2);
    const sig = `${houseId}_${M.w}x${M.h}@${bgDpr}`;

    if (img.dataset.wzBbSig !== sig || !img.getAttribute("src")) {
      const built = buildWizardBountyStaticUrl(houseId, M.w, M.h);
      if (built.url) {
        img.dataset.wzBbSig = built.sig;
        img.src = built.url;
      }
    }

    _ensureWizardBountyLive(board, houseId, M);
  }

  window.refreshWizardBountyBoardBg = refreshWizardBountyBoardBg;
})();


// --- HARRY POTTER BOUNTY BOARD HOUSE: GRYFFINDOR ---
/* =====================================================================
   FILE: hp_bounty_houses/gryffindor.js
   HOUSE: GRYFFINDOR (dark · [data-theme="dark"][data-surface="wizard"])
   ROLE: Ultra Matte Painting (Great Hall Gothic Crown, Hogwarts Sunset &
         Black Lake Panorama, Sculpted Sandstone Pillars, Procedural
         Crimson Velvet Damask Notice Board, Carved Brass-Inlaid Pedestal)
         + 60fps Lightweight Live Magic (Fawkes 24-frame, Floating Candles,
         Flickering Wall Torches + Embers, Express Steam, Lake Shimmer,
         Golden Snitch)
   ===================================================================== */
"use strict";

(function () {
  window._WZ_BB_HOUSES = window._WZ_BB_HOUSES || {};

  // Local Gothic pointed arch clip path (matches kit.clipGothicArch 1:1 for drawLive)
  function clipPointedArch(ctx, acx, topY, halfW, botY, springRatio) {
    const sr = springRatio == null ? 0.44 : springRatio;
    const springY = topY + Math.min((botY - topY) * sr, halfW * 0.96);
    ctx.beginPath();
    ctx.moveTo(acx - halfW, botY);
    ctx.lineTo(acx - halfW, springY);
    ctx.quadraticCurveTo(acx - halfW, topY + (springY - topY) * 0.24, acx, topY);
    ctx.quadraticCurveTo(acx + halfW, topY + (springY - topY) * 0.24, acx + halfW, springY);
    ctx.lineTo(acx + halfW, botY);
    ctx.closePath();
    ctx.clip();
  }

  // Shared geometry anchor helper so drawStatic and drawLive stay pixel-locked
  function getGryffindorAnchors(M) {
    const { w, cx, isWide, crownH, pillarW, archHW, archTop, archBot } = M;
    const archH = Math.max(48, archBot - archTop);
    const unit = isWide ? 1 : 0.78;
    const flankLStart = pillarW;
    const flankLEnd = cx - archHW;
    const flankW = Math.max(0, flankLEnd - flankLStart);

    // Sun & castle coordinates inside the Gothic arch (framed cleanly above .bb-board-plaque)
    const sunX = cx - archHW * 0.24;
    const sunY = archTop + archH * 0.56;
    const castleBaseY = archTop + archH * 0.715;
    const castleSc = Math.min(archH / 124, archHW / 154);
    const castleX = cx + archHW * 0.05;
    const lakeTopY = archTop + archH * 0.735;

    // Viaduct Hogwarts Express steam origin (aligned with locomotive at local x=-80, y=0)
    const trainSmokeX = castleX - 80 * castleSc;
    const trainSmokeY = castleBaseY - 1.5 * castleSc;

    // Wall torches & house banners flanking the central arch
    const torchOff = flankW >= 54 ? flankLStart + flankW * 0.66 : Math.max(pillarW + 11, cx - archHW - 11);
    const torchY = archTop + archH * (isWide ? 0.52 : 0.54);
    const torchL = [torchOff, torchY];
    const torchR = [w - torchOff, torchY];

    const bannerX = flankW >= 62 ? flankLStart + flankW * 0.28 : flankLStart + flankW * 0.36;
    const bannerY = archTop + (isWide ? 8 : 6);
    const bannerW = Math.max(12, Math.min(isWide ? 24 : 15, flankW * 0.30));
    const bannerH = Math.min(crownH - bannerY - 10, isWide ? 66 : 46);

    // Floating Great Hall candles (tucked gracefully into upper arch flanks & crown corners, clear of plaque & cards)
    const candles = isWide
      ? [
          [cx - archHW * 0.80, archTop + archH * 0.32, 0.72, 0.4],
          [cx - archHW * 0.54, archTop + archH * 0.22, 0.58, 1.9],
          [cx + archHW * 0.52, archTop + archH * 0.21, 0.60, 3.2],
          [cx + archHW * 0.82, archTop + archH * 0.34, 0.74, 4.7],
          [Math.max(pillarW + 18, cx - archHW - 26), archTop + archH * 0.22, 0.64, 2.5],
          [Math.min(w - pillarW - 18, cx + archHW + 26), archTop + archH * 0.24, 0.64, 5.4],
        ]
      : [
          [cx - archHW * 0.76, archTop + archH * 0.32, 0.56, 0.6],
          [cx - archHW * 0.46, archTop + archH * 0.22, 0.48, 2.1],
          [cx + archHW * 0.48, archTop + archH * 0.22, 0.48, 3.6],
          [cx + archHW * 0.78, archTop + archH * 0.33, 0.56, 5.0],
        ];

    return {
      archH,
      unit,
      flankLStart,
      flankW,
      sunX,
      sunY,
      castleX,
      castleBaseY,
      castleSc,
      lakeTopY,
      trainSmokeX,
      trainSmokeY,
      torchL,
      torchR,
      bannerX,
      bannerY,
      bannerW,
      bannerH,
      candles,
    };
  }

  // Procedural seamless 96x96 Crimson Velvet Damask tile for the recessed notice board
  function createCrimsonDamaskTile(ctx, kit) {
    const rnd = kit.makePrng(0x47525944);
    const sz = 96;
    const tile = document.createElement("canvas");
    tile.width = sz;
    tile.height = sz;
    const tctx = tile.getContext("2d");

    // Base woven velvet micro-fiber twill noise
    const img = tctx.createImageData(sz, sz);
    const d = img.data;
    for (let y = 0; y < sz; y++) {
      for (let x = 0; x < sz; x++) {
        const idx = (y * sz + x) * 4;
        const twill = ((x + y * 2) % 4 === 0) ? 7 : ((x - y) & 3) === 0 ? -5 : 0;
        const n = (rnd() - 0.5) * 18 + twill;
        d[idx] = Math.max(0, Math.min(255, Math.round(44 + n * 0.9)));
        d[idx + 1] = Math.max(0, Math.min(255, Math.round(9 + n * 0.32)));
        d[idx + 2] = Math.max(0, Math.min(255, Math.round(14 + n * 0.38)));
        d[idx + 3] = 255;
      }
    }
    tctx.putImageData(img, 0, 0);

    // Subtle Gothic diamond damask lattice (recessed shadow + micro gold thread sheen)
    const half = sz * 0.5;
    tctx.lineWidth = 1.05;
    tctx.strokeStyle = "rgba(10, 2, 4, 0.34)";
    tctx.beginPath();
    tctx.moveTo(0, half); tctx.lineTo(half, 0); tctx.lineTo(sz, half); tctx.lineTo(half, sz); tctx.closePath();
    tctx.moveTo(0, 0); tctx.lineTo(sz, sz);
    tctx.moveTo(sz, 0); tctx.lineTo(0, sz);
    tctx.stroke();

    tctx.lineWidth = 0.7;
    tctx.strokeStyle = "rgba(235, 184, 68, 0.068)";
    tctx.beginPath();
    tctx.moveTo(0.8, half); tctx.lineTo(half, 0.8); tctx.lineTo(sz - 0.8, half); tctx.lineTo(half, sz - 0.8); tctx.closePath();
    tctx.stroke();

    // Subtle woven Tudor/Gothic quatrefoil medallions at tile center & corners
    const drawQuatrefoil = (qx, qy, r) => {
      tctx.save();
      tctx.translate(qx, qy);
      tctx.fillStyle = "rgba(86, 16, 24, 0.24)";
      tctx.strokeStyle = "rgba(235, 184, 68, 0.075)";
      tctx.lineWidth = 0.75;
      tctx.beginPath();
      for (let i = 0; i < 4; i++) {
        const a = i * Math.PI * 0.5;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        const nx = Math.cos(a + Math.PI * 0.25) * (r * 0.42);
        const ny = Math.sin(a + Math.PI * 0.25) * (r * 0.42);
        if (i === 0) tctx.moveTo(px, py);
        else tctx.lineTo(px, py);
        tctx.quadraticCurveTo(nx, ny, Math.cos(a + Math.PI * 0.5) * r, Math.sin(a + Math.PI * 0.5) * r);
      }
      tctx.closePath();
      tctx.fill();
      tctx.stroke();
      tctx.fillStyle = "rgba(244, 198, 86, 0.09)";
      tctx.beginPath();
      tctx.arc(0, 0, 1.4, 0, Math.PI * 2);
      tctx.fill();
      tctx.restore();
    };

    drawQuatrefoil(half, half, 13);
    drawQuatrefoil(0, 0, 13);
    drawQuatrefoil(sz, 0, 13);
    drawQuatrefoil(0, sz, 13);
    drawQuatrefoil(sz, sz, 13);

    return { tile, pat: ctx.createPattern(tile, "repeat") };
  }

  // Carved Gryffindor Shield & Sword Crest anchored at the apex keystone of the Gothic arch
  function drawGryffindorApexCrest(ctx, ccx, topY, rad) {
    const ccy = topY + rad * 1.12;
    ctx.save();
    ctx.translate(ccx, ccy);

    // Stone tracery arms anchoring the medallion into the pointed arch
    ctx.strokeStyle = "#120406";
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(0, -rad * 1.18); ctx.lineTo(0, -rad * 0.92);
    ctx.moveTo(-rad * 0.92, 0); ctx.quadraticCurveTo(-rad * 1.48, rad * 0.14, -rad * 1.84, rad * 0.68);
    ctx.moveTo(rad * 0.92, 0); ctx.quadraticCurveTo(rad * 1.48, rad * 0.14, rad * 1.84, rad * 0.68);
    ctx.stroke();
    ctx.strokeStyle = "rgba(238, 192, 76, 0.62)";
    ctx.lineWidth = 0.95;
    ctx.stroke();

    // Medallion ring
    ctx.fillStyle = "rgba(88, 15, 20, 0.92)";
    ctx.strokeStyle = "#120406";
    ctx.lineWidth = 2.8;
    ctx.beginPath(); ctx.arc(0, 0, rad, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "#ECC048";
    ctx.lineWidth = 1.3;
    ctx.stroke();

    ctx.strokeStyle = "rgba(255, 230, 156, 0.42)";
    ctx.lineWidth = 0.65;
    ctx.beginPath(); ctx.arc(0, 0, rad * 0.76, 0, Math.PI * 2); ctx.stroke();

    // Minimalist forged gold Gothic shield + Godric's Sword silhouette
    ctx.scale(rad / 17, rad / 17);
    ctx.strokeStyle = "#F6CF64";
    ctx.fillStyle = "#FFE292";
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(0, -8.2);
    ctx.lineTo(6.4, -5.2);
    ctx.lineTo(5.8, 2.4);
    ctx.quadraticCurveTo(0, 8.4, -5.8, 2.4);
    ctx.lineTo(-6.4, -5.2);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -6.2); ctx.lineTo(0, 5.5);
    ctx.moveTo(-3.2, -2.0); ctx.lineTo(3.2, -2.0);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -6.4, 1.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Sculpted Hogwarts Castle & 7-Arch Viaduct Panorama inside the Sunset Arch
  function drawHogwartsPanorama(ctx, A) {
    ctx.save();
    ctx.translate(A.castleX, A.castleBaseY);
    ctx.scale(A.castleSc, A.castleSc);

    const drawGlowingLancet = (wx, wy, ww, wh, glowR, alpha) => {
      const gr = glowR == null ? 5.2 : glowR;
      const al = alpha == null ? 0.94 : alpha;
      if (gr > 0) {
        const lg = ctx.createRadialGradient(wx, wy - wh * 0.45, 0.35, wx, wy - wh * 0.45, gr);
        lg.addColorStop(0, `rgba(255,232,148,${(0.46 * al).toFixed(2)})`);
        lg.addColorStop(1, "rgba(255,156,54,0)");
        ctx.fillStyle = lg;
        ctx.beginPath(); ctx.arc(wx, wy - wh * 0.45, gr, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = `rgba(255,242,184,${al.toFixed(2)})`;
      ctx.beginPath();
      ctx.moveTo(wx - ww * 0.5, wy);
      ctx.lineTo(wx - ww * 0.5, wy - wh * 0.68);
      ctx.quadraticCurveTo(wx, wy - wh * 1.12, wx + ww * 0.5, wy - wh * 0.68);
      ctx.lineTo(wx + ww * 0.5, wy);
      ctx.closePath();
      ctx.fill();
    };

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

      // 3D cylindrical sandstone tower shaft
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

      // Horizontal stringcourses
      ctx.strokeStyle = "rgba(255,204,126,0.22)";
      ctx.lineWidth = 0.7;
      for (let st = 1; st <= 2; st++) {
        const sy = baseY - th * (st * 0.34);
        ctx.beginPath(); ctx.moveTo(x - tw * 0.51, sy); ctx.lineTo(x + tw * 0.51, sy); ctx.stroke();
      }

      // Flared corbel machicolation parapet
      if (corbel) {
        const cH = 5.0;
        const cW = tw * 1.24;
        const cG = ctx.createLinearGradient(x - cW * 0.5, 0, x + cW * 0.5, 0);
        cG.addColorStop(0, litCol); cG.addColorStop(0.45, midCol); cG.addColorStop(1, shadeCol);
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
        ctx.fillStyle = "rgba(10,3,5,0.65)";
        const brN = Math.max(3, Math.round(cW / 4.2));
        for (let bi = 0; bi < brN; bi++) {
          const bx = x - cW * 0.44 + (bi + 0.5) * ((cW * 0.88) / brN);
          ctx.fillRect(bx - 0.8, topY - cH + 1.2, 1.6, 2.6);
        }
        ctx.strokeStyle = "rgba(255,216,138,0.48)";
        ctx.lineWidth = 0.75;
        ctx.beginPath(); ctx.moveTo(x - cW * 0.5, topY - cH); ctx.lineTo(x + cW * 0.15, topY - cH); ctx.stroke();
      }

      // Open observatory gallery (Astronomy / Gryffindor Tower)
      const roofBaseY = corbel ? topY - 4.6 : topY;
      if (openGallery) {
        const gH = 7.2;
        ctx.fillStyle = "#1E0A10";
        ctx.fillRect(x - tw * 0.52, roofBaseY - gH, tw * 1.04, gH);
        [-tw * 0.28, 0, tw * 0.28].forEach((ox) => {
          drawGlowingLancet(x + ox, roofBaseY - 0.8, tw * 0.18, gH * 0.72, 4.0, 0.86);
        });
      }

      // Curved-eave witch-hat slate spire
      const rBase = openGallery ? roofBaseY - 7.2 : roofBaseY;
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

      // Golden sunset rim & finial lightning rod + scarlet pennant
      ctx.strokeStyle = "rgba(255,220,142,0.68)";
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(x - rHalfW, rBase + 1.0);
      ctx.quadraticCurveTo(x - rHalfW * 0.42, rBase - roofH * 0.34, x, rTipY);
      ctx.lineTo(x, rTipY - 7.0);
      ctx.stroke();
      if (roofH >= 30) {
        ctx.fillStyle = "rgba(214,68,54,0.88)";
        ctx.beginPath();
        ctx.moveTo(x, rTipY - 6.8);
        ctx.quadraticCurveTo(x + 3.4, rTipY - 7.8, x + 6.0, rTipY - 6.2);
        ctx.quadraticCurveTo(x + 2.8, rTipY - 5.4, x, rTipY - 4.4);
        ctx.closePath(); ctx.fill();
      }

      // Dormer spire
      if (dormers) {
        const dx0 = x - rHalfW * 0.34;
        const dy0 = rBase - roofH * 0.24;
        ctx.fillStyle = litCol;
        ctx.fillRect(dx0 - 2.3, dy0 - 4.3, 4.6, 5.0);
        ctx.beginPath(); ctx.moveTo(dx0 - 3.0, dy0 - 4.3); ctx.lineTo(dx0, dy0 - 10.6); ctx.lineTo(dx0 + 3.0, dy0 - 4.3); ctx.closePath(); ctx.fill();
        drawGlowingLancet(dx0, dy0 + 0.2, 1.9, 3.4, 3.0, 0.90);
      }

      // Hanging side bartizan turrets
      if (bartizans !== 0) {
        const sides = bartizans === 2 ? [-1, 1] : [bartizans];
        sides.forEach((sd) => {
          const bx = x + sd * (tw * 0.56);
          const by = topY + th * 0.24;
          const bw = Math.max(4.2, tw * 0.24);
          const bh = Math.min(17, th * 0.26);
          ctx.fillStyle = sd < 0 ? litCol : shadeCol;
          ctx.beginPath();
          ctx.moveTo(bx - bw * 0.5, by); ctx.lineTo(bx + bw * 0.5, by); ctx.lineTo(bx - sd * bw * 0.3, by + 6.2); ctx.closePath();
          ctx.fill();
          ctx.fillRect(bx - bw * 0.5, by - bh, bw, bh);
          ctx.beginPath();
          ctx.moveTo(bx - bw * 0.68, by - bh);
          ctx.quadraticCurveTo(bx - bw * 0.25, by - bh - 4.2, bx, by - bh - 11.8);
          ctx.quadraticCurveTo(bx + bw * 0.25, by - bh - 4.2, bx + bw * 0.68, by - bh);
          ctx.closePath(); ctx.fill();
          drawGlowingLancet(bx, by - bh * 0.35, 1.5, 3.0, 2.6, 0.85);
        });
      }

      // Warm lit Gothic lancet rows
      if (winRows > 0 && haze < 0.25) {
        for (let r = 0; r < winRows; r++) {
          const wy = topY + 11 + r * Math.min(15, (th - 16) / Math.max(1, winRows));
          if (wy > baseY - 5) break;
          if (tw >= 18) {
            drawGlowingLancet(x - tw * 0.22, wy, 2.2, 4.4, 3.8, r % 2 === 0 ? 0.94 : 0.72);
            drawGlowingLancet(x + tw * 0.16, wy + 1.4, 2.0, 4.0, 3.4, r % 2 === 1 ? 0.92 : 0.68);
          } else {
            drawGlowingLancet(x - tw * 0.08, wy, 1.9, 4.0, 3.4, 0.86);
          }
        }
      }
      ctx.restore();
    };

    // 1. Multi-faceted basalt headland cliff + Highland pines + cliffside path to Boathouse
    ctx.fillStyle = "#120509";
    ctx.beginPath();
    ctx.moveTo(-158, 34); ctx.lineTo(-128, 12); ctx.lineTo(-96, -1); ctx.lineTo(-58, -9);
    ctx.lineTo(-18, -13); ctx.lineTo(38, -10); ctx.lineTo(82, 2); ctx.lineTo(124, 15); ctx.lineTo(158, 34);
    ctx.closePath(); ctx.fill();
    [
      [[-96, -1], [-58, -9], [-44, 18], [-88, 22], "rgba(146,60,44,0.48)"],
      [[-58, -9], [-18, -13], [-6, 17], [-44, 18], "rgba(122,46,38,0.38)"],
      [[-18, -13], [22, -10], [10, 20], [-6, 17], "rgba(86,30,30,0.34)"],
      [[38, -10], [82, 2], [66, 22], [26, 18], "rgba(68,22,26,0.32)"],
    ].forEach(([p0, p1, p2, p3, col]) => {
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.lineTo(p3[0], p3[1]); ctx.closePath(); ctx.fill();
    });

    ctx.fillStyle = "#0E0407";
    [[-118, 14, 0.9], [-104, 7, 1.05], [-86, 3, 0.88], [98, 12, 0.92], [112, 17, 1.05]].forEach(([px0, py0, psc]) => {
      ctx.beginPath();
      ctx.moveTo(px0, py0 - 11 * psc);
      ctx.lineTo(px0 - 5.0 * psc, py0 + 2 * psc);
      ctx.lineTo(px0 + 5.0 * psc, py0 + 2 * psc);
      ctx.closePath(); ctx.fill();
    });
    ctx.strokeStyle = "rgba(255,198,118,0.34)";
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.moveTo(32, -4); ctx.bezierCurveTo(54, 4, 64, 12, 86, 18);
    ctx.stroke();

    // 2. 7-Arch Gothic Stone Viaduct + Hogwarts Express with glowing carriage windows
    ctx.fillStyle = "#260E15";
    ctx.fillRect(-152, 2.5, 88, 4.4);
    ctx.fillStyle = "rgba(255,206,128,0.50)";
    ctx.fillRect(-152, 2.5, 88, 0.9);
    for (let bi = 0; bi < 7; bi++) {
      const bx0 = -149 + bi * 12.2;
      ctx.fillStyle = "#15060B";
      ctx.fillRect(bx0, 6.9, 2.7, 26);
      ctx.strokeStyle = "#2C1018"; ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(bx0 + 2.7, 14.5);
      ctx.quadraticCurveTo(bx0 + 7.5, 6.4, bx0 + 12.2, 14.5);
      ctx.stroke();
      if (bi % 2 === 1) {
        const brG = ctx.createRadialGradient(bx0 + 1.4, 1.4, 0.2, bx0 + 1.4, 1.4, 4.2);
        brG.addColorStop(0, "rgba(255,244,188,0.95)"); brG.addColorStop(1, "rgba(255,176,68,0)");
        ctx.fillStyle = brG; ctx.beginPath(); ctx.arc(bx0 + 1.4, 1.4, 4.2, 0, Math.PI * 2); ctx.fill();
      }
    }
    const trGlow = ctx.createRadialGradient(-78, 0.8, 0.4, -73, 0.8, 10.5);
    trGlow.addColorStop(0, "rgba(255,250,214,0.88)"); trGlow.addColorStop(1, "rgba(255,196,88,0)");
    ctx.fillStyle = trGlow; ctx.beginPath(); ctx.arc(-74, 0.8, 10.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#460E16"; ctx.fillRect(-132, -0.5, 54, 3.0);
    ctx.fillStyle = "#FFE89E";
    for (let tx0 = -129; tx0 <= -84; tx0 += 5.5) ctx.fillRect(tx0, 0.3, 2.2, 1.1);
    const smkG = ctx.createLinearGradient(-80, -2, -142, -22);
    smkG.addColorStop(0, "rgba(255,238,200,0.48)");
    smkG.addColorStop(0.55, "rgba(255,214,158,0.20)");
    smkG.addColorStop(1, "rgba(255,200,140,0)");
    ctx.strokeStyle = smkG; ctx.lineWidth = 3.8;
    ctx.beginPath(); ctx.moveTo(-80, -1.6); ctx.bezierCurveTo(-96, -9, -118, -14, -142, -20); ctx.stroke();

    // 3. Background castle spires with warm sunset haze
    drawHogwartsSpire({ x: -50, baseY: -12, w: 12, h: 50, roofH: 24, litCol: "#56232A", midCol: "#2A0F17", shadeCol: "#18080E", winRows: 1, haze: 0.26 });
    drawHogwartsSpire({ x: -2,  baseY: -12, w: 14, h: 64, roofH: 30, litCol: "#5C262C", midCol: "#2C1018", shadeCol: "#17070D", corbel: true, winRows: 2, haze: 0.22 });
    drawHogwartsSpire({ x: 24,  baseY: -10, w: 13, h: 56, roofH: 26, litCol: "#542128", midCol: "#280E16", shadeCol: "#16070C", winRows: 1, haze: 0.24 });

    // 4. Battlemented curtain wall & lit cloister arches
    const wallG = ctx.createLinearGradient(-76, 0, 74, 0);
    wallG.addColorStop(0, "#542228"); wallG.addColorStop(0.42, "#2A0E15"); wallG.addColorStop(1, "#14060A");
    ctx.fillStyle = wallG;
    ctx.fillRect(-76, -24, 150, 24);
    for (let mx = -74; mx <= 70; mx += 5.5) {
      ctx.fillStyle = mx < -14 ? "#5E262B" : "#220B12";
      ctx.fillRect(mx, -27, 3.0, 3.0);
    }
    for (let cx0 = -12; cx0 <= 44; cx0 += 8.5) {
      drawGlowingLancet(cx0, -5, 3.4, 7.0, 3.6, 0.72);
    }

    // 5. Great Hall with Gothic sloped roof, ridge lantern spire & 7 glowing tall lancets
    const ghBodyG = ctx.createLinearGradient(-68, 0, -8, 0);
    ghBodyG.addColorStop(0, "#62282C"); ghBodyG.addColorStop(0.45, "#2C1016"); ghBodyG.addColorStop(1, "#17070C");
    ctx.fillStyle = ghBodyG;
    ctx.fillRect(-68, -40, 58, 33);
    ctx.fillStyle = "#18070C";
    ctx.beginPath();
    ctx.moveTo(-72, -39.5);
    ctx.quadraticCurveTo(-56, -47, -39, -59);
    ctx.quadraticCurveTo(-22, -47, -6, -39.5);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(255,216,138,0.62)"; ctx.lineWidth = 0.9;
    ctx.beginPath(); ctx.moveTo(-72, -39.5); ctx.quadraticCurveTo(-56, -47, -39, -59); ctx.stroke();
    drawHogwartsSpire({ x: -39, baseY: -56, w: 6.2, h: 9.5, roofH: 12.5, litCol: "#6E2E30", midCol: "#341218", shadeCol: "#18070C", winRows: 1 });
    for (let wi = 0; wi < 7; wi++) {
      const wx = -62 + wi * 7.6;
      ctx.fillStyle = wi < 3 ? "#4E1E24" : "#220B11";
      ctx.fillRect(wx - 4.2, -39, 1.6, 30);
      drawGlowingLancet(wx, -14, 3.6, 16.5, 8.2, 0.96);
      ctx.strokeStyle = "rgba(42,14,16,0.55)"; ctx.lineWidth = 0.5;
      ctx.beginPath(); ctx.moveTo(wx, -14); ctx.lineTo(wx, -30); ctx.stroke();
    }

    // 6. Iconic foreground towers: West · Grand Staircase · Astronomy/Gryffindor · Clock Tower · East
    drawHogwartsSpire({ x: -80, baseY: -6,  w: 14, h: 52, roofH: 26, corbel: true,  bartizans: -1, dormers: false, winRows: 3 });
    drawHogwartsSpire({ x: -32, baseY: -10, w: 10, h: 58, roofH: 24, corbel: false, bartizans: 0,  dormers: false, winRows: 2 });
    drawHogwartsSpire({ x: -16, baseY: -12, w: 24, h: 82, roofH: 42, corbel: true,  bartizans: 2,  dormers: true,  winRows: 4 });
    drawHogwartsSpire({ x: 12,  baseY: -10, w: 18, h: 72, roofH: 35, corbel: true,  bartizans: 1,  dormers: true,  openGallery: true, winRows: 3 });
    drawHogwartsSpire({ x: 34,  baseY: -8,  w: 15, h: 56, roofH: 28, corbel: true,  bartizans: 0,  dormers: false, winRows: 3 });
    drawHogwartsSpire({ x: 56,  baseY: -4,  w: 19, h: 52, roofH: 25, corbel: true,  bartizans: 0,  dormers: true,  winRows: 2 });
    drawHogwartsSpire({ x: 76,  baseY: 2,   w: 12, h: 38, roofH: 20, corbel: false, bartizans: 0,  dormers: false, winRows: 2 });

    // Glowing Gothic Clock Dial on Clock Tower
    const clkX = 56, clkY = -36;
    const clkGlow = ctx.createRadialGradient(clkX, clkY, 1, clkX, clkY, 11.5);
    clkGlow.addColorStop(0, "rgba(255,242,178,0.78)"); clkGlow.addColorStop(1, "rgba(255,176,64,0)");
    ctx.fillStyle = clkGlow; ctx.beginPath(); ctx.arc(clkX, clkY, 11.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#FFECA6"; ctx.strokeStyle = "#4A1C1A"; ctx.lineWidth = 1.05;
    ctx.beginPath(); ctx.arc(clkX, clkY, 5.0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "#3E1414"; ctx.lineWidth = 0.7;
    for (let ti = 0; ti < 8; ti++) {
      const a = (Math.PI * 2 * ti) / 8;
      ctx.beginPath(); ctx.moveTo(clkX + Math.cos(a) * 3.4, clkY + Math.sin(a) * 3.4); ctx.lineTo(clkX + Math.cos(a) * 4.5, clkY + Math.sin(a) * 4.5); ctx.stroke();
    }
    ctx.lineWidth = 0.9;
    ctx.beginPath(); ctx.moveTo(clkX, clkY); ctx.lineTo(clkX, clkY - 3.4); ctx.moveTo(clkX, clkY); ctx.lineTo(clkX + 2.6, clkY + 0.8); ctx.stroke();

    // Hogwarts Boathouse tucked at cliff base by the Black Lake
    ctx.save();
    ctx.translate(88, 17);
    ctx.fillStyle = "#18070B";
    ctx.fillRect(-10, -8, 20, 10);
    ctx.beginPath(); ctx.moveTo(-12, -8); ctx.lineTo(0, -15.5); ctx.lineTo(12, -8); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(255,204,126,0.46)"; ctx.lineWidth = 0.75;
    ctx.beginPath(); ctx.moveTo(-12, -8); ctx.lineTo(0, -15.5); ctx.stroke();
    drawGlowingLancet(0, 1.5, 5.0, 6.6, 8.6, 0.94);
    ctx.restore();

    ctx.restore();
  }

  window._WZ_BB_HOUSES.gryffindor = {
    drawStatic(ctx, M, kit) {
      const { w, h, cx, isWide, crownH, baseH, pillarW, archHW, archTop, archBot, bodyTop, bodyBot } = M;
      const A = getGryffindorAnchors(M);
      const bodyH = Math.max(0, bodyBot - bodyTop);
      const innerW = Math.max(0, w - pillarW * 2);

      const gStone = kit.createStoneTile(ctx, 0x47525901, [7, -2, -3], "rgba(16, 4, 6, 0.46)", 24);
      const damask = createCrimsonDamaskTile(ctx, kit);

      try {
        // =====================================================================
        // 1. TẦNG ĐỈNH: GOTHIC GREAT HALL MASONRY CROWN (0 -> crownH)
        // =====================================================================
        kit.drawStoneMasonry(
          ctx, 0, 0, w, crownH,
          [[0, "#1A070A"], [0.46, "#311016"], [1, "#180609"]],
          "rgba(10, 2, 4, 0.50)",
          gStone.pat,
          0.24
        );

        // Top Gothic stone cornice molding + burnished brass hairline
        const topCornG = ctx.createLinearGradient(0, 0, 0, 8);
        topCornG.addColorStop(0, "#4B1B21");
        topCornG.addColorStop(0.55, "#280B10");
        topCornG.addColorStop(1, "rgba(10,2,4,0)");
        ctx.fillStyle = topCornG;
        ctx.fillRect(0, 0, w, 8);
        ctx.fillStyle = "rgba(244, 198, 86, 0.42)";
        ctx.fillRect(pillarW, 2, innerW, 1.1);

        // On wide PC boards, carve two recessed Gothic blind lancet niches flanking the main arch
        if (isWide && A.flankW >= 58) {
          const nicheW = Math.min(A.flankW * 0.34, 46);
          const nicheTop = archTop + 14;
          const nicheBot = archBot - 4;
          [pillarW + A.flankW * 0.28, w - pillarW - A.flankW * 0.28].forEach((ncx) => {
            ctx.save();
            kit.clipGothicArch(ctx, ncx, nicheTop, nicheW * 0.5, nicheBot, 0.46);
            const nG = ctx.createLinearGradient(0, nicheTop, 0, nicheBot);
            nG.addColorStop(0, "#0F0306");
            nG.addColorStop(0.55, "#22090D");
            nG.addColorStop(1, "#120407");
            ctx.fillStyle = nG;
            ctx.fillRect(ncx - nicheW * 0.5, nicheTop, nicheW, nicheBot - nicheTop);
            kit.applyPattern(ctx, gStone.pat, ncx - nicheW * 0.5, nicheTop, nicheW, nicheBot - nicheTop, 0.16, "overlay");
            ctx.restore();

            // Subtle carved gold-edged lancet outline around niche
            const nSpringY = nicheTop + Math.min((nicheBot - nicheTop) * 0.46, nicheW * 0.48);
            ctx.save();
            ctx.beginPath();
            ctx.moveTo(ncx - nicheW * 0.5, nicheBot);
            ctx.lineTo(ncx - nicheW * 0.5, nSpringY);
            ctx.quadraticCurveTo(ncx - nicheW * 0.5, nicheTop + (nSpringY - nicheTop) * 0.24, ncx, nicheTop);
            ctx.quadraticCurveTo(ncx + nicheW * 0.5, nicheTop + (nSpringY - nicheTop) * 0.24, ncx + nicheW * 0.5, nSpringY);
            ctx.lineTo(ncx + nicheW * 0.5, nicheBot);
            ctx.strokeStyle = "rgba(10, 2, 4, 0.72)";
            ctx.lineWidth = 2.6;
            ctx.stroke();
            ctx.strokeStyle = "rgba(235, 184, 68, 0.28)";
            ctx.lineWidth = 0.85;
            ctx.stroke();
            ctx.restore();
          });
        }

        // Warm torchlight radial pools bathing the Great Hall sandstone flanks
        [A.torchL, A.torchR].forEach(([tx, ty]) => {
          const haloR = Math.max(w * 0.19, 96);
          const twG = ctx.createRadialGradient(tx, ty - 8, 3, tx, ty - 8, haloR);
          twG.addColorStop(0, "rgba(255, 174, 62, 0.34)");
          twG.addColorStop(0.45, "rgba(204, 72, 28, 0.13)");
          twG.addColorStop(1, "rgba(120, 24, 18, 0)");
          ctx.fillStyle = twG;
          ctx.fillRect(0, 0, w, crownH);
        });

        // =====================================================================
        // 2. CENTRAL GOTHIC ARCH: HOGWARTS SUNSET & BLACK LAKE PANORAMA
        // =====================================================================
        ctx.save();
        kit.clipGothicArch(ctx, cx, archTop, archHW, archBot, 0.44);

        // 2A. 6-stop Hogwarts Cinematic Sunset Sky
        const skyG = ctx.createLinearGradient(0, archTop, 0, archBot);
        skyG.addColorStop(0, "#080314");
        skyG.addColorStop(0.18, "#220C25");
        skyG.addColorStop(0.39, "#5F1D24");
        skyG.addColorStop(0.60, "#AE4324");
        skyG.addColorStop(0.78, "#E98E3C");
        skyG.addColorStop(1, "#FCD482");
        ctx.fillStyle = skyG;
        ctx.fillRect(cx - archHW, archTop, archHW * 2, A.archH);

        // Sunset sun core glow
        const sunHalo = ctx.createRadialGradient(A.sunX, A.sunY, 4, A.sunX, A.sunY, Math.max(archHW * 1.05, 150));
        sunHalo.addColorStop(0, "rgba(255, 252, 218, 0.90)");
        sunHalo.addColorStop(0.22, "rgba(255, 204, 104, 0.52)");
        sunHalo.addColorStop(0.54, "rgba(218, 86, 40, 0.20)");
        sunHalo.addColorStop(1, "rgba(140, 32, 28, 0)");
        ctx.fillStyle = sunHalo;
        ctx.fillRect(cx - archHW, archTop, archHW * 2, A.archH);

        // Delicate twilight stars in the deep violet arch apex
        const starRnd = kit.makePrng(0x47525946);
        for (let i = 0; i < 28; i++) {
          const sx = (cx - archHW * 0.92) + starRnd() * (archHW * 1.84);
          const sy = archTop + 6 + starRnd() * (A.archH * 0.30);
          ctx.fillStyle = i % 4 === 0 ? "rgba(255, 248, 210, 0.86)" : "rgba(255, 224, 180, 0.44)";
          ctx.beginPath(); ctx.arc(sx, sy, i % 5 === 0 ? 1.05 : 0.58, 0, Math.PI * 2); ctx.fill();
        }

        // High warm cirrus wisps
        kit.drawSoftWisps(ctx, [
          [cx - archHW * 0.30, archTop + A.archH * 0.19, archHW * 0.44, 5.2, -0.04, 0.82],
          [cx + archHW * 0.28, archTop + A.archH * 0.21, archHW * 0.40, 4.8, 0.03, 0.74],
        ], "255,214,148", 0.22);

        // Backlit Painterly Cumulus Clouds
        const clSc = Math.min(archHW / 245, A.archH / 128) * 1.02;
        const clOpt = {
          topCol: "#341526", midCol: "#7E2E2B", botCol: "#D46D38",
          shadeCol: "rgba(24,8,16,0.44)", bounceCol: "rgba(255,200,104,0.48)",
          rimCol: "rgba(255,238,162,0.92)", glowRgb: "255,184,86", glowAlpha: 0.34,
          sunDir: -1, litFromBottom: true, alpha: 0.88,
        };
        kit.drawPainterlyCloud(ctx, cx - archHW * 0.52, archTop + A.archH * 0.28, 0.96 * clSc, { ...clOpt, variant: 0 });
        kit.drawPainterlyCloud(ctx, cx + archHW * 0.54, archTop + A.archH * 0.26, 0.90 * clSc, { ...clOpt, variant: 1 });
        kit.drawPainterlyCloud(ctx, cx + archHW * 0.06, archTop + A.archH * 0.20, 0.68 * clSc, { ...clOpt, variant: 2, alpha: 0.70 });

        // 2B. Multi-layer Scottish Highlands Mountains (kit.noise jagged ridges + lit sunset rock faces)
        const farSteps = 22;
        ctx.fillStyle = "rgba(96, 38, 46, 0.60)";
        ctx.beginPath();
        ctx.moveTo(cx - archHW - 4, archBot);
        for (let i = 0; i <= farSteps; i++) {
          const u = i / farSteps;
          const mx = (cx - archHW - 4) + u * (archHW * 2 + 8);
          const my = archTop + A.archH * 0.49 + Math.sin(u * Math.PI * 3.0) * (A.archH * 0.05) + kit.noise(u * 4.2, 1.3) * (A.archH * 0.036);
          ctx.lineTo(mx, my);
        }
        ctx.lineTo(cx + archHW + 4, archBot);
        ctx.closePath(); ctx.fill();

        const midSteps = 24;
        const mtRidge = [];
        for (let i = 0; i <= midSteps; i++) {
          const u = i / midSteps;
          const mx = (cx - archHW * 1.04) + u * (archHW * 2.08);
          const valleyDip = Math.exp(-Math.pow((u - 0.48) / 0.24, 2)) * (A.archH * 0.13);
          const my = archTop + A.archH * 0.52 + valleyDip + kit.noise(u * 4.5, 4.7) * (A.archH * 0.042);
          mtRidge.push([mx, my]);
        }
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(cx - archHW * 1.04, archBot);
        mtRidge.forEach(([px0, py0]) => ctx.lineTo(px0, py0));
        ctx.lineTo(cx + archHW * 1.04, archBot);
        ctx.closePath();
        const midMtG = ctx.createLinearGradient(0, archTop + A.archH * 0.46, 0, A.lakeTopY + 6);
        midMtG.addColorStop(0, "#56212B");
        midMtG.addColorStop(0.55, "#2E0E17");
        midMtG.addColorStop(1, "#16060B");
        ctx.fillStyle = midMtG;
        ctx.fill();
        ctx.clip();

        // Sunset-lit Highland facets
        for (let p = 3; p < midSteps - 3; p += 5) {
          const [pkX, pkY] = mtRidge[p];
          const [lfX, lfY] = mtRidge[Math.max(0, p - 2)];
          const fg = ctx.createLinearGradient(pkX, pkY, lfX, pkY + 24 * A.unit);
          fg.addColorStop(0, "rgba(252, 162, 86, 0.44)");
          fg.addColorStop(0.58, "rgba(164, 62, 42, 0.18)");
          fg.addColorStop(1, "rgba(44, 14, 22, 0)");
          ctx.fillStyle = fg;
          ctx.beginPath();
          ctx.moveTo(pkX, pkY); ctx.lineTo(lfX, lfY); ctx.lineTo(lfX + 6 * A.unit, pkY + 28 * A.unit); ctx.lineTo(pkX + 4 * A.unit, pkY + 20 * A.unit);
          ctx.closePath(); ctx.fill();
        }
        kit.applyPattern(ctx, gStone.pat, cx - archHW, archTop + A.archH * 0.44, archHW * 2, A.archH * 0.40, 0.14, "overlay");
        ctx.restore();

        // Crisp golden sunlit mountain crest line
        ctx.strokeStyle = "rgba(255, 212, 136, 0.40)";
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        mtRidge.forEach(([px0, py0], idx) => { if (idx === 0) ctx.moveTo(px0, py0); else ctx.lineTo(px0, py0); });
        ctx.stroke();

        // Warm amber highland valley mist behind Hogwarts
        kit.drawSoftWisps(ctx, [
          [cx - archHW * 0.34, archTop + A.archH * 0.66, archHW * 0.60, 14, 0, 0.92],
          [cx + archHW * 0.34, archTop + A.archH * 0.65, archHW * 0.56, 13, 0, 0.86],
        ], "255,190,108", 0.32);

        // 2C. Hogwarts Castle + 7-Arch Viaduct + Hogwarts Express
        drawHogwartsPanorama(ctx, A);

        // 2D. Shimmering Sunset Black Lake Strip (lakeTopY -> archBot)
        const lakeH = Math.max(12, archBot - A.lakeTopY);
        const lakeG = ctx.createLinearGradient(0, A.lakeTopY, 0, archBot);
        lakeG.addColorStop(0, "#14060B");
        lakeG.addColorStop(0.36, "#34131B");
        lakeG.addColorStop(0.76, "#200A10");
        lakeG.addColorStop(1, "#0E0306");
        ctx.fillStyle = lakeG;
        ctx.fillRect(cx - archHW, A.lakeTopY, archHW * 2, lakeH);

        // Mirrored sunset path & castle window vertical golden reflections on the lake
        const lakeSunG = ctx.createRadialGradient(A.sunX + archHW * 0.08, A.lakeTopY + 4, 4, cx, A.lakeTopY + lakeH * 0.5, archHW * 0.84);
        lakeSunG.addColorStop(0, "rgba(255, 214, 118, 0.48)");
        lakeSunG.addColorStop(0.42, "rgba(224, 108, 48, 0.20)");
        lakeSunG.addColorStop(1, "rgba(224, 108, 48, 0)");
        ctx.fillStyle = lakeSunG;
        ctx.fillRect(cx - archHW, A.lakeTopY, archHW * 2, lakeH);

        // Soft reflected streaks from Hogwarts Great Hall & Viaduct lamps
        [-0.56, -0.34, -0.18, 0.14, 0.38, 0.60].forEach((off, idx) => {
          const rx = cx + archHW * off;
          const rg = ctx.createLinearGradient(0, A.lakeTopY, 0, archBot);
          rg.addColorStop(0, idx % 2 === 0 ? "rgba(255, 232, 152, 0.34)" : "rgba(255, 196, 104, 0.24)");
          rg.addColorStop(1, "rgba(255, 172, 72, 0)");
          ctx.fillStyle = rg;
          ctx.fillRect(rx - 4, A.lakeTopY + 1, 8, lakeH - 2);
        });

        // 12 3D double-stroke sunset water ripples
        for (let i = 0; i < 12; i++) {
          const tR = (i + 0.35) / 12;
          const ry = A.lakeTopY + 1.5 + tR * (lakeH - 3.5);
          const rx = cx + Math.sin(i * 2.58) * (archHW * 0.72);
          const rw = (8 + (i % 4) * 5.8) * (0.65 + tR * 0.72);
          ctx.strokeStyle = "rgba(8, 2, 5, 0.46)";
          ctx.lineWidth = 1.15;
          ctx.beginPath(); ctx.moveTo(rx - rw * 0.5, ry + 1.0); ctx.lineTo(rx + rw * 0.5, ry + 1.0); ctx.stroke();
          ctx.strokeStyle = i % 2 === 0 ? "rgba(255, 232, 154, 0.56)" : "rgba(248, 174, 88, 0.36)";
          ctx.lineWidth = 0.82;
          ctx.beginPath(); ctx.moveTo(rx - rw * 0.5, ry); ctx.lineTo(rx + rw * 0.5, ry); ctx.stroke();
        }

        // First-year lantern boats gliding across the Black Lake (flanking the center plaque)
        const boats = isWide
          ? [[cx - archHW * 0.62, A.lakeTopY + lakeH * 0.46, 0.82], [cx + archHW * 0.60, A.lakeTopY + lakeH * 0.52, 0.86]]
          : [[cx - archHW * 0.66, A.lakeTopY + lakeH * 0.48, 0.68], [cx + archHW * 0.66, A.lakeTopY + lakeH * 0.48, 0.68]];
        boats.forEach(([bx, by, bs]) => {
          ctx.save(); ctx.translate(bx, by); ctx.scale(bs, bs);
          ctx.strokeStyle = "rgba(255,214,132,0.32)"; ctx.lineWidth = 0.75;
          ctx.beginPath(); ctx.moveTo(7, 0.4); ctx.lineTo(17, -1.4); ctx.moveTo(7, 1.2); ctx.lineTo(18, 3.0); ctx.stroke();
          ctx.fillStyle = "#100307";
          ctx.beginPath();
          ctx.moveTo(-7.2, -0.6); ctx.quadraticCurveTo(0, 3.2, 7.2, -0.6); ctx.quadraticCurveTo(0, 0.4, -7.2, -0.6); ctx.closePath();
          ctx.fill();
          const lG = ctx.createRadialGradient(-5.8, -2.0, 0.2, -5.8, -2.0, 5.2);
          lG.addColorStop(0, "rgba(255,248,200,0.96)"); lG.addColorStop(1, "rgba(255,180,64,0)");
          ctx.fillStyle = lG; ctx.beginPath(); ctx.arc(-5.8, -2.0, 5.2, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#FFF8CC"; ctx.beginPath(); ctx.arc(-5.8, -2.0, 0.9, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = "rgba(255,220,126,0.48)"; ctx.lineWidth = 0.8;
          ctx.beginPath(); ctx.moveTo(-5.8, 1.6); ctx.lineTo(-5.8, 5.4); ctx.stroke();
          ctx.restore();
        });

        // Subtle leaded diamond glass lattice & slender outer mullions
        ctx.strokeStyle = "rgba(255, 212, 134, 0.05)";
        ctx.lineWidth = 0.65;
        for (let d = -A.archH; d < archHW * 2 + A.archH; d += 20) {
          ctx.beginPath();
          ctx.moveTo(cx - archHW + d, archTop); ctx.lineTo(cx - archHW + d - A.archH * 0.58, archBot);
          ctx.moveTo(cx - archHW + d, archTop); ctx.lineTo(cx - archHW + d + A.archH * 0.58, archBot);
          ctx.stroke();
        }
        [cx - archHW * 0.72, cx + archHW * 0.72].forEach((mx) => {
          ctx.strokeStyle = "rgba(26, 8, 10, 0.48)"; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(mx, archTop + 20); ctx.lineTo(mx, archBot); ctx.stroke();
          ctx.strokeStyle = "rgba(240, 192, 76, 0.22)"; ctx.lineWidth = 0.6;
          ctx.beginPath(); ctx.moveTo(mx, archTop + 20); ctx.lineTo(mx, archBot); ctx.stroke();
        });

        // Feathered volumetric sunset god-rays spilling gently downward
        kit.drawFeatheredRays(ctx, {
          srcX: A.sunX,
          srcY: Math.max(archTop, A.sunY * 0.74),
          endY: archBot + 16,
          coreRgb: "255,244,200",
          midRgb: "255,186,86",
          edgeRgb: "204,72,44",
          alpha: 0.21,
          targets: [-0.24, -0.04, 0.16, 0.34],
          raySpread: 0.20,
          blend: "screen",
        });

        // Recessed inner arch AO shadow along top edge
        const archAoG = ctx.createLinearGradient(0, archTop, 0, archTop + 18);
        archAoG.addColorStop(0, "rgba(8, 2, 4, 0.54)");
        archAoG.addColorStop(1, "rgba(8, 2, 4, 0)");
        ctx.fillStyle = archAoG;
        ctx.fillRect(cx - archHW, archTop, archHW * 2, 18);

        ctx.restore(); // End central arch clip

        // Rose Window Tracery + Carved Gothic Arch Voussoirs + Burnished Brass Trim
        kit.drawRoseWindowTracery(
          ctx, cx, archTop, archHW, archBot,
          "#2B0C11", "rgba(242, 196, 86, 0.52)", "rgba(255, 204, 104, 0.14)"
        );
        kit.drawGothicArchVoussoirs(
          ctx, cx, archTop, archHW, archBot, 0.44,
          "#542025", "#260B0E", "rgba(10, 2, 4, 0.70)", "rgba(240, 196, 86, 0.50)"
        );

        // Double antique-gold inner arch fillet
        const innerSpringY = archTop + Math.min(A.archH * 0.44, archHW * 0.96);
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(cx - archHW, archBot);
        ctx.lineTo(cx - archHW, innerSpringY);
        ctx.quadraticCurveTo(cx - archHW, archTop + (innerSpringY - archTop) * 0.24, cx, archTop);
        ctx.quadraticCurveTo(cx + archHW, archTop + (innerSpringY - archTop) * 0.24, cx + archHW, innerSpringY);
        ctx.lineTo(cx + archHW, archBot);
        ctx.strokeStyle = "rgba(10, 2, 3, 0.84)"; ctx.lineWidth = 3.6; ctx.stroke();
        ctx.strokeStyle = "rgba(240, 194, 78, 0.76)"; ctx.lineWidth = 1.35; ctx.stroke();
        ctx.restore();

        // Anchored Gryffindor Keystone Shield & Sword Crest
        drawGryffindorApexCrest(ctx, cx, archTop, isWide ? 11.5 : 8.5);

        // =====================================================================
        // 3. FLANKING GREAT HALL PROPS: GRYFFINDOR HOUSE BANNERS & WALL TORCHES
        // =====================================================================
        if (A.flankW >= 26) {
          kit.drawHouseBanner(ctx, A.bannerX, A.bannerY, A.bannerW, A.bannerH, "#A41C24", "#660E14", "#ECC048", "#F4C852");
          kit.drawHouseBanner(ctx, w - A.bannerX, A.bannerY, A.bannerW, A.bannerH, "#A41C24", "#660E14", "#ECC048", "#F4C852");
        }
        kit.drawWallTorch(ctx, A.torchL[0], A.torchL[1], 0.86 * A.unit, "#FFFBE0", "#FF9A2E", "#FF5C1A", "#3A2018");
        kit.drawWallTorch(ctx, A.torchR[0], A.torchR[1], 0.86 * A.unit, "#FFFBE0", "#FF9A2E", "#FF5C1A", "#3A2018");

        // Crown subtle vignette to frame center diorama
        const crVig = ctx.createRadialGradient(cx, crownH * 0.48, archHW * 0.45, cx, crownH * 0.50, Math.max(w * 0.62, crownH * 1.4));
        crVig.addColorStop(0, "rgba(0,0,0,0)");
        crVig.addColorStop(0.70, "rgba(18, 4, 7, 0.12)");
        crVig.addColorStop(1, "rgba(10, 2, 4, 0.44)");
        ctx.fillStyle = crVig;
        ctx.fillRect(0, 0, w, crownH);

        // =====================================================================
        // 4. TẦNG THÂN BẢNG: RECESSED CRIMSON VELVET DAMASK BOARD (bodyTop -> bodyBot)
        // =====================================================================
        if (bodyH > 0 && innerW > 0) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(pillarW, bodyTop, innerW, bodyH);
          ctx.clip();

          // Deep wine-crimson velvet vertical base gradient
          const velBase = ctx.createLinearGradient(0, bodyTop, 0, bodyBot);
          velBase.addColorStop(0, "#2B080E");
          velBase.addColorStop(0.18, "#340C13");
          velBase.addColorStop(0.55, "#28070D");
          velBase.addColorStop(1, "#1B0408");
          ctx.fillStyle = velBase;
          ctx.fillRect(pillarW, bodyTop, innerW, bodyH);

          // Seamless procedural woven damask velvet pattern (zero stretching at any height h)
          if (damask.pat) {
            ctx.save();
            ctx.globalAlpha = 0.62;
            ctx.fillStyle = damask.pat;
            ctx.fillRect(pillarW, bodyTop, innerW, bodyH);
            ctx.restore();
          }

          // Calm velvet horizontal sheen (soft center glow + darker outer columns so cards pop cleanly)
          const velHoriz = ctx.createLinearGradient(pillarW, 0, w - pillarW, 0);
          velHoriz.addColorStop(0, "rgba(8, 1, 3, 0.42)");
          velHoriz.addColorStop(0.14, "rgba(0, 0, 0, 0)");
          velHoriz.addColorStop(0.50, "rgba(196, 48, 42, 0.08)");
          velHoriz.addColorStop(0.86, "rgba(0, 0, 0, 0)");
          velHoriz.addColorStop(1, "rgba(8, 1, 3, 0.42)");
          ctx.fillStyle = velHoriz;
          ctx.fillRect(pillarW, bodyTop, innerW, bodyH);

          // Warm golden torchlight spilling gently down from the crown onto the upper velvet
          [A.torchL[0], cx, A.torchR[0]].forEach((lx, idx) => {
            const rad = idx === 1 ? Math.min(innerW * 0.56, 280) : Math.min(innerW * 0.36, 175);
            const dropG = ctx.createRadialGradient(lx, bodyTop - 6, 6, lx, bodyTop + 18, rad);
            dropG.addColorStop(0, idx === 1 ? "rgba(255, 198, 92, 0.14)" : "rgba(255, 166, 62, 0.16)");
            dropG.addColorStop(0.55, "rgba(180, 56, 30, 0.05)");
            dropG.addColorStop(1, "rgba(120, 20, 18, 0)");
            ctx.fillStyle = dropG;
            ctx.fillRect(pillarW, bodyTop, innerW, Math.min(bodyH, rad + 24));
          });

          // Deep Recessed 4-Edge Ambient Occlusion (gives strong physical depth behind pillars & crown)
          const aoTop = ctx.createLinearGradient(0, bodyTop, 0, bodyTop + 28);
          aoTop.addColorStop(0, "rgba(5, 1, 2, 0.82)");
          aoTop.addColorStop(0.45, "rgba(8, 1, 3, 0.36)");
          aoTop.addColorStop(1, "rgba(8, 1, 3, 0)");
          ctx.fillStyle = aoTop;
          ctx.fillRect(pillarW, bodyTop, innerW, 28);

          const aoBot = ctx.createLinearGradient(0, bodyBot, 0, bodyBot - 24);
          aoBot.addColorStop(0, "rgba(5, 1, 2, 0.76)");
          aoBot.addColorStop(0.5, "rgba(8, 1, 3, 0.28)");
          aoBot.addColorStop(1, "rgba(8, 1, 3, 0)");
          ctx.fillStyle = aoBot;
          ctx.fillRect(pillarW, bodyBot - 24, innerW, 24);

          const sideAoW = isWide ? 22 : 13;
          const aoL = ctx.createLinearGradient(pillarW, 0, pillarW + sideAoW, 0);
          aoL.addColorStop(0, "rgba(5, 1, 2, 0.74)");
          aoL.addColorStop(1, "rgba(5, 1, 2, 0)");
          ctx.fillStyle = aoL;
          ctx.fillRect(pillarW, bodyTop, sideAoW, bodyH);

          const aoR = ctx.createLinearGradient(w - pillarW, 0, w - pillarW - sideAoW, 0);
          aoR.addColorStop(0, "rgba(5, 1, 2, 0.74)");
          aoR.addColorStop(1, "rgba(5, 1, 2, 0)");
          ctx.fillStyle = aoR;
          ctx.fillRect(w - pillarW - sideAoW, bodyTop, sideAoW, bodyH);

          // Thin inlaid antique-gold inner frame fillet + delicate corner brackets
          const pad = isWide ? 7 : 4.5;
          if (innerW > pad * 4 && bodyH > pad * 4) {
            ctx.strokeStyle = "rgba(235, 184, 68, 0.22)";
            ctx.lineWidth = 0.9;
            ctx.strokeRect(pillarW + pad, bodyTop + pad, innerW - pad * 2, bodyH - pad * 2);

            const crL = isWide ? 14 : 9;
            ctx.strokeStyle = "rgba(246, 206, 102, 0.50)";
            ctx.lineWidth = 1.25;
            const corners = [
              [pillarW + pad, bodyTop + pad, 1, 1],
              [w - pillarW - pad, bodyTop + pad, -1, 1],
              [pillarW + pad, bodyBot - pad, 1, -1],
              [w - pillarW - pad, bodyBot - pad, -1, -1],
            ];
            corners.forEach(([cx0, cy0, sx, sy]) => {
              ctx.beginPath();
              ctx.moveTo(cx0, cy0 + sy * crL);
              ctx.lineTo(cx0, cy0);
              ctx.lineTo(cx0 + sx * crL, cy0);
              ctx.stroke();
              ctx.fillStyle = "rgba(255, 224, 138, 0.55)";
              ctx.beginPath();
              ctx.arc(cx0 + sx * 3.2, cy0 + sy * 3.2, 1.2, 0, Math.PI * 2);
              ctx.fill();
            });
          }
          ctx.restore();
        }

        // =====================================================================
        // 5. CARVED STONE & BURNISHED BRASS CROWN LINTEL SILL (archBot -> crownH)
        // =====================================================================
        const sillY = archBot - 1;
        const sillH = Math.max(5, crownH - sillY);
        const sillG = ctx.createLinearGradient(0, sillY, 0, crownH);
        sillG.addColorStop(0, "#5B2328");
        sillG.addColorStop(0.42, "#321015");
        sillG.addColorStop(1, "#160508");
        ctx.fillStyle = sillG;
        ctx.fillRect(pillarW - 2, sillY, innerW + 4, sillH);
        kit.applyPattern(ctx, gStone.pat, pillarW - 2, sillY, innerW + 4, sillH, 0.22, "overlay");

        // Burnished gold brass lintel trim lines
        const brassRail = ctx.createLinearGradient(pillarW, 0, w - pillarW, 0);
        brassRail.addColorStop(0, "#9E6E1E");
        brassRail.addColorStop(0.22, "#F6CE6C");
        brassRail.addColorStop(0.50, "#FFE59C");
        brassRail.addColorStop(0.78, "#F6CE6C");
        brassRail.addColorStop(1, "#9E6E1E");
        ctx.fillStyle = brassRail;
        ctx.fillRect(pillarW - 1, sillY, innerW + 2, 1.45);
        ctx.fillStyle = "rgba(235, 184, 68, 0.65)";
        ctx.fillRect(pillarW - 1, crownH - 1.4, innerW + 2, 1.3);

        // =====================================================================
        // 6. LEFT & RIGHT SCULPTED GOTHIC SANDSTONE PILLARS (0..h, dynamic height!)
        // =====================================================================
        [0, w - pillarW].forEach((px0, idx) => {
          const isLeft = idx === 0;
          ctx.save();
          ctx.beginPath();
          ctx.rect(px0, 0, pillarW, h);
          ctx.clip();

          // Cylindrical sandstone shading (warm torchlit face facing inward)
          const pG = ctx.createLinearGradient(px0, 0, px0 + pillarW, 0);
          if (isLeft) {
            pG.addColorStop(0, "#120406");
            pG.addColorStop(0.28, "#260B0F");
            pG.addColorStop(0.74, "#3B1319");
            pG.addColorStop(1, "#551E24");
          } else {
            pG.addColorStop(0, "#551E24");
            pG.addColorStop(0.26, "#3B1319");
            pG.addColorStop(0.72, "#260B0F");
            pG.addColorStop(1, "#120406");
          }
          ctx.fillStyle = pG;
          ctx.fillRect(px0, 0, pillarW, h);
          kit.applyPattern(ctx, gStone.pat, px0, 0, pillarW, h, 0.28, "overlay");

          // Vertical Gothic fluted channels along pillar shaft
          const fluteXs = isWide ? [0.28, 0.52, 0.74] : [0.38, 0.66];
          fluteXs.forEach((f) => {
            const fx = px0 + pillarW * f;
            ctx.strokeStyle = "rgba(8, 2, 4, 0.44)";
            ctx.lineWidth = isWide ? 1.5 : 1.0;
            ctx.beginPath(); ctx.moveTo(fx, bodyTop + 10); ctx.lineTo(fx, bodyBot - 10); ctx.stroke();
            ctx.strokeStyle = "rgba(255, 212, 134, 0.14)";
            ctx.lineWidth = 0.7;
            ctx.beginPath(); ctx.moveTo(fx + (isLeft ? 1.1 : -1.1), bodyTop + 10); ctx.lineTo(fx + (isLeft ? 1.1 : -1.1), bodyBot - 10); ctx.stroke();
          });

          // Horizontal ashlar stone joints spaced cleanly down any board height
          for (let y = 32; y < h - baseH; y += 36) {
            ctx.strokeStyle = "rgba(8, 2, 4, 0.44)";
            ctx.lineWidth = 1.0;
            ctx.beginPath(); ctx.moveTo(px0, y); ctx.lineTo(px0 + pillarW, y); ctx.stroke();
            ctx.strokeStyle = "rgba(255, 212, 136, 0.11)";
            ctx.lineWidth = 0.65;
            ctx.beginPath(); ctx.moveTo(px0, y + 1); ctx.lineTo(px0 + pillarW, y + 1); ctx.stroke();
          }

          // Carved Gothic Pillar Capitals (at crown/bodyTop) & Plinth Bases (at bodyBot)
          const drawCollar = (cy, ch) => {
            const cg = ctx.createLinearGradient(0, cy, 0, cy + ch);
            cg.addColorStop(0, "#63262C");
            cg.addColorStop(0.45, "#361116");
            cg.addColorStop(1, "#150407");
            ctx.fillStyle = cg;
            ctx.fillRect(px0, cy, pillarW, ch);
            ctx.fillStyle = "#ECC048";
            ctx.globalAlpha = 0.78;
            ctx.fillRect(px0, cy + 1, pillarW, 1.8);
            ctx.fillRect(px0, cy + ch - 2.4, pillarW, 1.6);
            ctx.globalAlpha = 1;
          };
          drawCollar(bodyTop - 5, isWide ? 14 : 10);
          drawCollar(bodyBot - (isWide ? 10 : 7), isWide ? 12 : 9);
          // Upper crown collar
          ctx.fillStyle = "rgba(236, 192, 72, 0.64)";
          ctx.fillRect(px0, 14, pillarW, 1.8);

          // Warm torchlit rim light & inner burnished gold vertical trim
          const innerEdgeX = isLeft ? px0 + pillarW - 2 : px0;
          const rimG = ctx.createLinearGradient(0, 0, 0, h);
          rimG.addColorStop(0, "rgba(255, 224, 144, 0.54)");
          rimG.addColorStop(0.28, "rgba(244, 196, 86, 0.36)");
          rimG.addColorStop(1, "rgba(218, 158, 56, 0.22)");
          ctx.fillStyle = rimG;
          ctx.fillRect(innerEdgeX, 0, 1.8, h);
          ctx.restore();
        });

        // =====================================================================
        // 7. TẦNG ĐÁY: CARVED OAK & SANDSTONE PEDESTAL LEDGE (bodyBot -> h)
        // =====================================================================
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, bodyBot, w, baseH);
        ctx.clip();

        const pedG = ctx.createLinearGradient(0, bodyBot, 0, h);
        pedG.addColorStop(0, "#4B191E");
        pedG.addColorStop(0.18, "#331015");
        pedG.addColorStop(0.62, "#22090D");
        pedG.addColorStop(1, "#100305");
        ctx.fillStyle = pedG;
        ctx.fillRect(0, bodyBot, w, baseH);
        kit.applyPattern(ctx, gStone.pat, 0, bodyBot, w, baseH, 0.20, "overlay");

        // Subtle warm specular sheen pools reflected from the upper torches & sunset arch
        [A.torchL[0], cx, A.torchR[0]].forEach((sx, idx) => {
          const spW = idx === 1 ? Math.min(w * 0.36, 220) : Math.min(w * 0.20, 110);
          const sg = ctx.createRadialGradient(sx, bodyBot + 4, 2, sx, bodyBot + 8, spW);
          sg.addColorStop(0, idx === 1 ? "rgba(255, 222, 134, 0.20)" : "rgba(255, 184, 78, 0.16)");
          sg.addColorStop(1, "rgba(255, 184, 78, 0)");
          ctx.fillStyle = sg;
          ctx.fillRect(0, bodyBot, w, baseH);
        });

        // Carved horizontal oak/stone ledge molding
        ctx.fillStyle = "rgba(10, 2, 4, 0.65)";
        ctx.fillRect(0, bodyBot, w, 2.0);

        // Double inlaid burnished-gold brass strips
        const brassBase = ctx.createLinearGradient(0, 0, w, 0);
        brassBase.addColorStop(0, "#7C5214");
        brassBase.addColorStop(0.16, "#DFAC42");
        brassBase.addColorStop(0.50, "#FFE498");
        brassBase.addColorStop(0.84, "#DFAC42");
        brassBase.addColorStop(1, "#7C5214");

        const strip1Y = bodyBot + (isWide ? 6 : 4.5);
        const strip2Y = h - (isWide ? 7 : 5.5);
        ctx.fillStyle = brassBase;
        ctx.fillRect(pillarW * 0.4, strip1Y, w - pillarW * 0.8, isWide ? 2.4 : 1.8);
        ctx.fillStyle = "rgba(255, 248, 214, 0.46)";
        ctx.fillRect(pillarW * 0.4, strip1Y, w - pillarW * 0.8, 0.7);
        ctx.fillStyle = "rgba(10, 2, 4, 0.56)";
        ctx.fillRect(pillarW * 0.4, strip1Y + (isWide ? 2.4 : 1.8), w - pillarW * 0.8, 1.0);

        ctx.fillStyle = brassBase;
        ctx.globalAlpha = 0.72;
        ctx.fillRect(pillarW * 0.4, strip2Y, w - pillarW * 0.8, isWide ? 1.8 : 1.4);
        ctx.globalAlpha = 1;

        // Small forged brass rivets & center Gryffindor diamond medallion on pedestal
        const midPedY = (strip1Y + strip2Y) * 0.5 + 1;
        const studCount = isWide ? 7 : 5;
        for (let i = 0; i < studCount; i++) {
          const sx = pillarW + 18 + (i / (studCount - 1)) * Math.max(10, innerW - 36);
          if (Math.abs(sx - cx) < 16) continue;
          ctx.fillStyle = "#5A360A";
          ctx.beginPath(); ctx.arc(sx, midPedY + 0.6, 2.0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#F5CA62";
          ctx.beginPath(); ctx.arc(sx, midPedY, 1.6, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#FFF7D6";
          ctx.beginPath(); ctx.arc(sx - 0.5, midPedY - 0.5, 0.55, 0, Math.PI * 2); ctx.fill();
        }
        // Center miniature brass diamond clasp on pedestal
        ctx.fillStyle = "#EBB844";
        ctx.strokeStyle = "#4A1812";
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(cx, midPedY - 4.5);
        ctx.lineTo(cx + 8.5, midPedY);
        ctx.lineTo(cx, midPedY + 4.5);
        ctx.lineTo(cx - 8.5, midPedY);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#A41C24";
        ctx.beginPath(); ctx.arc(cx, midPedY, 1.9, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        // =====================================================================
        // 8. SUBTLE WARM CINEMA FILM GRAIN
        // =====================================================================
        kit.applyFilmGrain(ctx, w, h, 0x47525991, 0.032, [3, 1, -2]);
      } finally {
        kit.release(gStone.tile);
        kit.release(damask.tile);
      }
    },

    drawLive(ctx, M, t, sp) {
      if (!sp) return;
      const { cx, isWide, crownH, archHW, archTop, archBot } = M;
      const A = getGryffindorAnchors(M);
      const u = A.unit;
      const lakeH = Math.max(12, archBot - A.lakeTopY);

      ctx.save();

      // =======================================================================
      // 1. INSIDE GOTHIC ARCH WINDOW CLIP (Clouds, Express Steam, Fawkes 24f,
      //    Sunset Beam, Black Lake Golden Shimmer)
      // =======================================================================
      ctx.save();
      clipPointedArch(ctx, cx, archTop, archHW, archBot, 0.44);

      // 1A. Slow drifting twilight clouds
      if (sp.cloudTwilight) {
        ctx.globalCompositeOperation = "source-over";
        for (let i = 0; i < 2; i++) {
          const span = archHW * 2.55;
          const cx0 = (cx - archHW * 1.275) + ((t * (3.6 + i * 1.7) + i * span * 0.54) % span);
          const cy0 = archTop + A.archH * (0.20 + i * 0.10);
          const cw = (isWide ? 148 : 96);
          const ch = cw * 0.46;
          ctx.globalAlpha = 0.40;
          ctx.drawImage(sp.cloudTwilight, cx0 - cw * 0.5, cy0 - ch * 0.5, cw, ch);
        }
      }

      // 1B. Hogwarts Express steam curling gently up-left along the Viaduct
      if (sp.trainSmoke) {
        ctx.globalCompositeOperation = "source-over";
        for (let i = 0; i < 3; i++) {
          const pr = ((t * 0.25) + i * 0.333) % 1;
          const sx0 = A.trainSmokeX - pr * (38 * u) + Math.sin(t * 1.6 + i * 2.1) * 1.6;
          const sy0 = A.trainSmokeY - pr * (14 * u) - Math.sin(pr * Math.PI) * (3.2 * u);
          const sSz = (6.5 + pr * 13) * u;
          ctx.globalAlpha = Math.sin(pr * Math.PI) * 0.52;
          ctx.drawImage(sp.trainSmoke, sx0 - sSz * 0.5, sy0 - sSz * 0.5, sSz, sSz);
        }
      }

      // 1C. 24-Frame 3D-Projected Phoenix Fawkes gliding smoothly across the sunset sky
      if (sp.fawkesFrames && sp.fawkesFrames.length >= 24) {
        const passDur = 14.8;
        const passIdx = Math.floor((t + 2.8) / passDur);
        const p = ((t + 2.8) % passDur) / passDur;
        const dir = passIdx % 2 === 0 ? 1 : -1;
        const span = archHW * 2.68;
        const fwkX = dir > 0 ? (cx - span * 0.5 + p * span) : (cx + span * 0.5 - p * span);
        const fwkY = archTop + A.archH * 0.305 - Math.sin(p * Math.PI) * (A.archH * 0.055) + Math.sin(p * Math.PI * 3.0) * (A.archH * 0.022);
        const dyDp = -Math.cos(p * Math.PI) * Math.PI * (A.archH * 0.055) + Math.cos(p * Math.PI * 3.0) * Math.PI * 3.0 * (A.archH * 0.022);
        const pitch = Math.max(-0.18, Math.min(0.18, Math.atan2(dyDp, span) * 1.15));

        // 3 majestic wingbeats (62%) -> soaring dihedral glide (38%)
        const phrase = (t * 0.22) % 1;
        let fIdx;
        if (phrase < 0.62) {
          const beatU = ((phrase / 0.62) * 3) % 1;
          fIdx = Math.floor(beatU * 16) % 16;
        } else {
          const glideU = (phrase - 0.62) / 0.38;
          fIdx = 16 + (Math.floor(glideU * 8) % 8);
        }

        // Trailing golden phoenix embers
        if (sp.candleGlow) {
          ctx.save();
          ctx.globalCompositeOperation = "screen";
          for (let ei = 0; ei < 5; ei++) {
            const ep = ((t * 0.64) + ei * 0.2) % 1;
            const ex0 = fwkX - dir * (13 + ep * 28) * u + Math.sin(t * 3.1 + ei * 2.0) * 2.0;
            const ey0 = fwkY + (1.5 + ep * 9) * u + Math.cos(t * 2.5 + ei) * 1.5;
            const eSz = (5.4 - ep * 2.8) * u;
            ctx.globalAlpha = Math.sin(ep * Math.PI) * 0.64;
            ctx.drawImage(sp.candleGlow, ex0 - eSz * 0.5, ey0 - eSz * 0.5, eSz, eSz);
          }
          ctx.restore();
        }

        const fW = (isWide ? 62 : 44);
        const fH = fW * (116 / 152);
        ctx.save();
        ctx.globalCompositeOperation = "source-over";
        ctx.translate(fwkX, fwkY);
        ctx.scale(dir, 1);
        ctx.rotate(pitch);
        ctx.globalAlpha = 0.95;
        ctx.drawImage(sp.fawkesFrames[fIdx], -fW * 0.5, -fH * 0.5, fW, fH);
        ctx.restore();
      }

      // 1D. Subtle breathing volumetric sunset beam
      if (sp.beamGold) {
        ctx.globalCompositeOperation = "screen";
        const sunCycle = (t / 11.5) * Math.PI * 2;
        [-0.14, 0.14].forEach((off, idx) => {
          const pulse = 0.45 + 0.55 * Math.sin(sunCycle + idx * 2.3);
          const tx = cx + archHW * off + Math.sin(sunCycle * 0.5 + idx) * 10;
          const ang = Math.atan2(archBot - A.sunY, tx - A.sunX) - Math.PI * 0.5;
          const len = Math.hypot(tx - A.sunX, archBot - A.sunY) + 12;
          const bw = isWide ? 104 : 68;
          ctx.save();
          ctx.translate(A.sunX, A.sunY);
          ctx.rotate(ang);
          ctx.globalAlpha = pulse * 0.28;
          ctx.drawImage(sp.beamGold, -bw * 0.5, 0, bw, len);
          ctx.restore();
        });
      }

      // 1E. Golden shimmer ripples & star glints along the Black Lake strip
      ctx.globalCompositeOperation = "screen";
      for (let i = 0; i < 6; i++) {
        const tw = Math.max(0, Math.sin(t * (1.85 + (i % 3) * 0.5) + i * 2.4));
        if (tw < 0.24) continue;
        const gx = cx + Math.sin(i * 2.7 + t * 0.32) * (archHW * 0.68);
        const gy = A.lakeTopY + ((i + 0.4) / 6) * (lakeH - 2);
        ctx.globalAlpha = tw * 0.52;
        ctx.strokeStyle = "#FFE8A0";
        ctx.lineWidth = 0.85;
        ctx.beginPath(); ctx.moveTo(gx - 5.5, gy); ctx.lineTo(gx + 5.5, gy); ctx.stroke();
      }
      if (sp.wzGlintGold) {
        const glintOffs = [-0.66, -0.44, 0.56];
        for (let s = 0; s < glintOffs.length; s++) {
          const spTw = Math.pow(Math.max(0, Math.sin(t * (1.45 + s * 0.42) + s * 2.1)), 4);
          if (spTw < 0.08) continue;
          const gx = cx + archHW * glintOffs[s] + Math.sin(t * 0.55 + s) * 4;
          const gy = A.lakeTopY + lakeH * (0.28 + (s % 2) * 0.36);
          const gSz = (6.5 + spTw * 6.5) * u;
          ctx.globalAlpha = spTw * 0.86;
          ctx.drawImage(sp.wzGlintGold, gx - gSz * 0.5, gy - gSz * 0.5, gSz, gSz);
        }
      }

      ctx.restore(); // End arch window clip

      // =======================================================================
      // 2. OUTSIDE CLIP: FLICKERING WALL TORCHES + RISING GOLDEN EMBERS
      // =======================================================================
      ctx.globalCompositeOperation = "screen";
      if (sp.candleGlow) {
        [A.torchL, A.torchR].forEach(([tx, ty], idx) => {
          const flk = 0.52 + 0.30 * Math.sin(t * 6.8 + idx * 2.7) + 0.18 * Math.sin(t * 13.2 + idx * 1.4);
          const sz = (40 + flk * 16) * u;
          ctx.globalAlpha = 0.42 + flk * 0.28;
          ctx.drawImage(sp.candleGlow, tx - sz * 0.5, (ty - 11 * u) - sz * 0.5, sz, sz);

          // 4 tiny warm golden embers drifting softly upward from each torch
          for (let ei = 0; ei < 4; ei++) {
            const ep = ((t * (0.34 + (ei % 2) * 0.09)) + ei * 0.25 + idx * 0.41) % 1;
            const ex = tx + Math.sin(t * 2.4 + ei * 1.9 + idx) * (4.5 + ep * 4.0) * u;
            const ey = (ty - 13 * u) - ep * (34 * u);
            const fade = Math.sin(ep * Math.PI);
            const r = (1.15 - ep * 0.55) * u;
            ctx.globalAlpha = fade * 0.85;
            ctx.fillStyle = ei % 2 === 0 ? "#FFE694" : "#FFA83E";
            ctx.beginPath(); ctx.arc(ex, ey, Math.max(0.5, r), 0, Math.PI * 2); ctx.fill();
          }
        });
      }

      // =======================================================================
      // 3. FLOATING GREAT HALL CANDLES (4 mobile / 6 PC, clear of cards & plaque)
      // =======================================================================
      if (sp.candleWax && sp.candleFlameFrames && sp.candleGlow) {
        for (let i = 0; i < A.candles.length; i++) {
          const [ccx, ccy, csc, phase] = A.candles[i];
          const bobY = Math.sin(t * (1.18 + (i % 3) * 0.22) + phase) * (3.2 * csc);
          const swayX = Math.cos(t * (0.74 + (i % 2) * 0.16) + phase) * (1.1 * csc);
          const lx = ccx + swayX;
          const ly = ccy + bobY;
          const flk = 0.54 + 0.28 * Math.sin(t * (4.7 + (i % 3) * 1.1) + phase) + 0.18 * Math.cos(t * 2.3 + i * 1.7);
          const fIdx = Math.floor((t * (5.2 + (i % 3) * 1.3) + phase) * 4) % 4;

          ctx.globalCompositeOperation = "screen";
          const glowSz = (22 + flk * 9) * csc;
          ctx.globalAlpha = 0.44 + flk * 0.30;
          ctx.drawImage(sp.candleGlow, lx - glowSz * 0.5, (ly - 8.5 * csc) - glowSz * 0.5, glowSz, glowSz);

          ctx.save();
          ctx.globalCompositeOperation = "source-over";
          ctx.globalAlpha = 0.95;
          const wW = 13 * csc, wH = 27 * csc;
          ctx.drawImage(sp.candleWax, lx - wW * 0.5, ly - wH * 0.42, wW, wH);
          const flW = 13 * csc, flH = 16 * csc;
          ctx.drawImage(sp.candleFlameFrames[fIdx], lx - flW * 0.5, (ly - 6.8 * csc) - flH * 0.78, flW, flH);
          ctx.restore();
        }
      }

      // =======================================================================
      // 4. DARTING GOLDEN SNITCH (PC wide crown, graceful figure-8 high in arch)
      // =======================================================================
      if (isWide) {
        const snX = cx + Math.sin(t * 0.78) * (archHW * 0.56);
        const snY = archTop + A.archH * 0.34 + Math.sin(t * 1.56) * (A.archH * 0.11);
        const wingFlap = Math.sin(t * 36) * 0.46;

        if (sp.candleGlow) {
          ctx.globalCompositeOperation = "screen";
          ctx.globalAlpha = 0.56;
          ctx.drawImage(sp.candleGlow, snX - 10, snY - 10, 20, 20);
        }
        ctx.save();
        ctx.globalCompositeOperation = "source-over";
        ctx.globalAlpha = 0.92;
        [-1, 1].forEach((side) => {
          ctx.save();
          ctx.translate(snX + side * 1.5, snY - 0.3);
          ctx.rotate(side * (-0.30 + wingFlap));
          ctx.fillStyle = "rgba(255, 253, 242, 0.90)";
          ctx.beginPath(); ctx.ellipse(side * 2.6, -0.3, 2.8, 0.95, side * -0.15, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        });
        ctx.fillStyle = "#F6CA48";
        ctx.beginPath(); ctx.arc(snX, snY, 1.75, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      // =======================================================================
      // 5. SUBTLE BREATHING WARM GLOW ON THE CROWN SILL & BRASS PLAQUE RAIL
      // =======================================================================
      if (sp.candleGlow) {
        const pulse = 0.5 + 0.5 * Math.sin(t * 1.7);
        ctx.globalCompositeOperation = "screen";
        ctx.globalAlpha = 0.14 + pulse * 0.11;
        ctx.drawImage(sp.candleGlow, cx - 72 * u, crownH - 20 * u, 144 * u, 30 * u);
      }

      ctx.restore();
    },
  };
})();


// --- HARRY POTTER BOUNTY BOARD HOUSE: SLYTHERIN ---
// =============================================================================
// SLYTHERIN (emerald) — Bounty Board Ultra Matte Painting & 60fps Live FX
// Architectural DNA: Underwater Black Lake Dungeon, Sunken Chamber Ruins,
// Carved Mossy Stone Voussoirs, Serpentine Silver Filigree, Emerald Torches.
// =============================================================================
(function () {
  "use strict";

  window._WZ_BB_HOUSES = window._WZ_BB_HOUSES || {};

  // Shared deterministic geometry so drawStatic & drawLive align to subpixel precision
  function computeSlyGeometry(M) {
    const w = M.w;
    const h = M.h;
    const cx = M.cx;
    const isWide = !!M.isWide;
    const crownH = M.crownH;
    const baseH = M.baseH;
    const pillarW = M.pillarW;
    const archHW = M.archHW;
    const archTop = M.archTop;
    const archBot = M.archBot;
    const bodyTop = M.bodyTop;
    const bodyBot = M.bodyBot;
    const archH = Math.max(40, archBot - archTop);
    const unit = isWide ? 1 : 0.78;
    const sideSpace = Math.max(0, (cx - archHW) - pillarW);
    const hasSideNiches = isWide && sideSpace >= 104;

    // Flanking Torch & Banner coordinates (guaranteed zero overlap at all widths)
    let torchOffX;
    let bannerOffX;
    let sideNicheHW = 0;
    let sideNicheCxL = 0;
    let sideNicheCxR = 0;
    let sideNicheTop = archTop + 20;

    if (hasSideNiches) {
      sideNicheHW = Math.min(34, Math.max(20, sideSpace * 0.175));
      sideNicheCxL = pillarW + sideSpace * 0.50;
      sideNicheCxR = w - sideNicheCxL;
      bannerOffX = pillarW + Math.max(15, sideSpace * 0.175);
      torchOffX = cx - archHW - Math.max(22, sideSpace * 0.195);
    } else if (isWide) {
      bannerOffX = pillarW + Math.max(14, sideSpace * 0.30);
      torchOffX = cx - archHW - Math.max(17, sideSpace * 0.30);
    } else {
      bannerOffX = pillarW + Math.max(10, sideSpace * 0.28);
      torchOffX = cx - archHW - Math.max(11, sideSpace * 0.32);
    }

    const torchY = isWide ? crownH * 0.57 : crownH * 0.62;
    const torchSc = isWide ? 0.86 : 0.66;
    const bannerY = isWide ? 12 : 9;
    const bannerW = hasSideNiches
      ? Math.min(22, Math.max(16, sideSpace * 0.12))
      : isWide
      ? Math.min(18, Math.max(13, sideSpace * 0.28))
      : Math.min(13, Math.max(10, sideSpace * 0.27));
    const bannerH = isWide ? Math.min(60, crownH * 0.52) : Math.min(42, crownH * 0.46);

    const sunX = cx - archHW * 0.14;
    const surfaceY = archTop + 3;
    const shrineX = cx - archHW * 0.43;
    const shrineBaseY = archBot - Math.max(8, archH * 0.12);

    return {
      w, h, cx, isWide, crownH, baseH, pillarW, archHW, archTop, archBot,
      bodyTop, bodyBot, archH, unit, sideSpace, hasSideNiches,
      sideNicheHW, sideNicheCxL, sideNicheCxR, sideNicheTop,
      torchL: [torchOffX, torchY],
      torchR: [w - torchOffX, torchY],
      torchSc,
      bannerL: [bannerOffX, bannerY],
      bannerR: [w - bannerOffX, bannerY],
      bannerW, bannerH,
      sunX, surfaceY,
      shrineX, shrineBaseY,
    };
  }

  // Exact Gothic pointed arch path matching kit.clipGothicArch & drawGothicArchVoussoirs
  function clipPointedArch(ctx, acx, topY, halfW, botY, springRatio) {
    const springY = topY + Math.min((botY - topY) * springRatio, halfW * 0.96);
    ctx.beginPath();
    ctx.moveTo(acx - halfW, botY);
    ctx.lineTo(acx - halfW, springY);
    ctx.quadraticCurveTo(acx - halfW, topY + (springY - topY) * 0.24, acx, topY);
    ctx.quadraticCurveTo(acx + halfW, topY + (springY - topY) * 0.24, acx + halfW, springY);
    ctx.lineTo(acx + halfW, botY);
    ctx.closePath();
    ctx.clip();
  }

  function tracePointedArch(ctx, acx, topY, halfW, botY, springRatio) {
    const springY = topY + Math.min((botY - topY) * springRatio, halfW * 0.96);
    ctx.beginPath();
    ctx.moveTo(acx - halfW, botY);
    ctx.lineTo(acx - halfW, springY);
    ctx.quadraticCurveTo(acx - halfW, topY + (springY - topY) * 0.24, acx, topY);
    ctx.quadraticCurveTo(acx + halfW, topY + (springY - topY) * 0.24, acx + halfW, springY);
    ctx.lineTo(acx + halfW, botY);
    ctx.closePath();
  }

  // Procedural PRNG seamless Serpent-Scale & Woven Emerald-Silver Slate/Velvet micro-texture tile
  function createSerpentWeaveTile(ctx, kit) {
    const sz = 48;
    const cv = document.createElement("canvas");
    cv.width = sz;
    cv.height = sz;
    const tctx = cv.getContext("2d");
    const rnd = kit.makePrng(0x534C5977);

    // Subtle organic velvet-slate tonal grain
    const img = tctx.createImageData(sz, sz);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const n = (rnd() - 0.5) * 26;
      const v = Math.max(0, Math.min(255, Math.round(126 + n)));
      d[i] = Math.max(0, v - 8);
      d[i + 1] = Math.min(255, v + 6);
      d[i + 2] = v;
      d[i + 3] = 36;
    }
    tctx.putImageData(img, 0, 0);

    // Interlocking diamond serpent-scale lattice (wraps seamlessly on 48x48)
    const step = 16;
    tctx.lineWidth = 0.85;
    for (let row = -1; row <= 3; row++) {
      const y0 = row * (step * 0.75);
      const xShift = (row & 1) ? step * 0.5 : 0;
      for (let col = -1; col <= 4; col++) {
        const x0 = col * step + xShift;
        // Shadow underside of each scale
        tctx.strokeStyle = "rgba(1, 9, 5, 0.34)";
        tctx.beginPath();
        tctx.moveTo(x0 - step * 0.5, y0 + 0.8);
        tctx.quadraticCurveTo(x0, y0 + step * 0.64, x0 + step * 0.5, y0 + 0.8);
        tctx.stroke();

        // Pale jade-silver specular scale ridge
        tctx.strokeStyle = "rgba(174, 232, 210, 0.13)";
        tctx.beginPath();
        tctx.moveTo(x0 - step * 0.46, y0);
        tctx.quadraticCurveTo(x0, y0 + step * 0.54, x0 + step * 0.46, y0);
        tctx.stroke();

        // Tiny silver diamond stitch at scale apex
        tctx.fillStyle = "rgba(198, 232, 238, 0.10)";
        tctx.beginPath();
        tctx.moveTo(x0, y0 + step * 0.24);
        tctx.lineTo(x0 + 1.4, y0 + step * 0.34);
        tctx.lineTo(x0, y0 + step * 0.44);
        tctx.lineTo(x0 - 1.4, y0 + step * 0.34);
        tctx.closePath();
        tctx.fill();
      }
    }

    return { tile: cv, pat: ctx.createPattern(cv, "repeat") };
  }

  // Carved Serpentine Silver Keystone Engraving at central arch apex
  function drawSerpentKeystone(ctx, acx, topY, sc) {
    ctx.save();
    ctx.translate(acx, topY);
    ctx.scale(sc, sc);

    // Molded dark-jade keystone plate
    const ksG = ctx.createLinearGradient(0, -11, 0, 12);
    ksG.addColorStop(0, "#245240");
    ksG.addColorStop(0.5, "#113024");
    ksG.addColorStop(1, "#071A12");
    ctx.fillStyle = ksG;
    ctx.strokeStyle = "rgba(2, 10, 6, 0.88)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-8.5, -10.5);
    ctx.lineTo(8.5, -10.5);
    ctx.lineTo(6.2, 6.5);
    ctx.lineTo(0, 12.2);
    ctx.lineTo(-6.2, 6.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Brushed silver beveled inner border
    ctx.strokeStyle = "rgba(206, 232, 238, 0.72)";
    ctx.lineWidth = 0.95;
    ctx.beginPath();
    ctx.moveTo(-6.8, -8.8);
    ctx.lineTo(6.8, -8.8);
    ctx.lineTo(4.9, 5.4);
    ctx.lineTo(0, 9.8);
    ctx.lineTo(-4.9, 5.4);
    ctx.closePath();
    ctx.stroke();

    // Engraved silver serpent-scale chevrons & central S-coil motif
    ctx.strokeStyle = "rgba(222, 244, 248, 0.84)";
    ctx.lineWidth = 1.1;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(2.4, -5.8);
    ctx.bezierCurveTo(-3.2, -6.2, -3.4, -1.6, 0.2, -0.4);
    ctx.bezierCurveTo(3.8, 0.8, 3.4, 5.4, -2.2, 5.6);
    ctx.stroke();

    // Tiny faceted emerald jewel at keystone heart
    const gemG = ctx.createRadialGradient(-0.4, -0.6, 0.2, 0, 0, 2.4);
    gemG.addColorStop(0, "#E4FFF4");
    gemG.addColorStop(0.55, "#3AE696");
    gemG.addColorStop(1, "#0C643C");
    ctx.fillStyle = gemG;
    ctx.beginPath();
    ctx.moveTo(0, -2.6);
    ctx.lineTo(2.0, 0);
    ctx.lineTo(0, 2.6);
    ctx.lineTo(-2.0, 0);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  window._WZ_BB_HOUSES.slytherin = {
    // =========================================================================
    // 1. STATIC ULTRA MATTE PAINTING (Cached on offscreen static layer)
    // =========================================================================
    drawStatic(ctx, M, kit) {
      const G = computeSlyGeometry(M);
      const {
        w, h, cx, isWide, crownH, baseH, pillarW, archHW, archTop, archBot,
        bodyTop, bodyBot, archH, unit,
      } = G;

      const sStone = kit.createStoneTile(ctx, 0x534C5902, [-4, 5, 1], "rgba(2, 12, 7, 0.48)", 24);
      const weave = createSerpentWeaveTile(ctx, kit);

      // -----------------------------------------------------------------------
      // TẦNG 1: ĐỈNH HẦM ĐÁ NGẦM ĐÁY HỒ ĐEN (0 -> crownH)
      // -----------------------------------------------------------------------
      kit.drawStoneMasonry(
        ctx, 0, 0, w, crownH,
        [[0, "#091712"], [0.50, "#142B22"], [1, "#07140F"]],
        "rgba(184, 218, 214, 0.08)",
        sStone.pat,
        0.26
      );

      // Deep top-cornice ambient shadow & damp dungeon moisture streaks
      const topCorniceAO = ctx.createLinearGradient(0, 0, 0, 22);
      topCorniceAO.addColorStop(0, "rgba(1, 8, 5, 0.68)");
      topCorniceAO.addColorStop(1, "rgba(1, 8, 5, 0)");
      ctx.fillStyle = topCorniceAO;
      ctx.fillRect(0, 0, w, 22);

      // Vertical water seepage & mossy damp streaks along dungeon masonry
      ctx.save();
      const streakXs = [
        pillarW + 10,
        cx - archHW - 9,
        cx + archHW + 9,
        w - pillarW - 10,
      ];
      if (G.hasSideNiches) {
        streakXs.push(G.sideNicheCxL - G.sideNicheHW - 5, G.sideNicheCxR + G.sideNicheHW + 5);
      }
      for (let si = 0; si < streakXs.length; si++) {
        const sx = streakXs[si];
        const sLen = crownH * (0.48 + (si % 3) * 0.14);
        const stG = ctx.createLinearGradient(sx, 0, sx, sLen);
        stG.addColorStop(0, "rgba(2, 12, 7, 0.46)");
        stG.addColorStop(0.55, "rgba(6, 28, 18, 0.20)");
        stG.addColorStop(1, "rgba(6, 28, 18, 0)");
        ctx.strokeStyle = stG;
        ctx.lineWidth = 2.0 + (si % 2) * 1.1;
        ctx.beginPath();
        ctx.moveTo(sx, 0);
        ctx.lineTo(sx + (si % 2 === 0 ? 1.4 : -1.4), sLen);
        ctx.stroke();
      }
      ctx.restore();

      // Emerald wall-torch ambient glow wash onto the damp dungeon wall
      [G.torchL, G.torchR].forEach(([tx, ty]) => {
        const rad = Math.max(w * 0.16, isWide ? 105 : 68);
        const twG = ctx.createRadialGradient(tx, ty - 10 * G.torchSc, 3, tx, ty - 10 * G.torchSc, rad);
        twG.addColorStop(0, "rgba(68, 232, 156, 0.28)");
        twG.addColorStop(0.46, "rgba(22, 124, 78, 0.11)");
        twG.addColorStop(1, "rgba(6, 36, 22, 0)");
        ctx.fillStyle = twG;
        ctx.fillRect(0, 0, w, crownH);
      });

      // Helper to paint Black Lake abyssal underwater scenery inside any pointed arch
      const drawBlackLakeScene = (clipX0, clipW, topY, botY, isMainArch, seedOff) => {
        const localCx = clipX0 + clipW * 0.5;
        const winH = botY - topY;

        // 1. 6-stop Abyssal Black Lake water gradient
        const lakeG = ctx.createLinearGradient(0, topY, 0, botY);
        lakeG.addColorStop(0, "#35A47C");
        lakeG.addColorStop(0.14, "#1A6D52");
        lakeG.addColorStop(0.36, "#0B3F2F");
        lakeG.addColorStop(0.66, "#05231A");
        lakeG.addColorStop(0.88, "#03130E");
        lakeG.addColorStop(1, "#020A07");
        ctx.fillStyle = lakeG;
        ctx.fillRect(clipX0, topY, clipW, winH);

        // 2. Luminous turquoise-emerald overhead water surface bloom
        const surfOriginX = isMainArch ? G.sunX : localCx + (seedOff < 0 ? clipW * 0.18 : -clipW * 0.18);
        const surfG = ctx.createRadialGradient(
          surfOriginX, topY + 2, 4,
          surfOriginX, topY + 2, Math.max(clipW * 0.62, isMainArch ? 160 : 62)
        );
        surfG.addColorStop(0, "rgba(224, 255, 242, 0.80)");
        surfG.addColorStop(0.24, "rgba(112, 240, 186, 0.42)");
        surfG.addColorStop(0.58, "rgba(26, 138, 94, 0.15)");
        surfG.addColorStop(1, "rgba(6, 32, 22, 0)");
        ctx.fillStyle = surfG;
        ctx.fillRect(clipX0, topY, clipW, winH * 0.72);

        // 3. Delicate refracted water-surface caustic ripples
        const rippleCount = isMainArch ? 6 : 4;
        for (let r = 0; r < rippleCount; r++) {
          const ry = topY + 7 + r * (isMainArch ? 5.6 : 5.2);
          ctx.strokeStyle = `rgba(218, 255, 242, ${(0.34 - r * 0.048).toFixed(3)})`;
          ctx.lineWidth = Math.max(0.5, 1.35 - r * 0.17);
          ctx.beginPath();
          ctx.moveTo(clipX0, ry);
          ctx.bezierCurveTo(
            clipX0 + clipW * 0.28, ry - 3.2 + (r % 2) * 1.6,
            clipX0 + clipW * 0.70, ry + 3.0 - (r % 2) * 1.4,
            clipX0 + clipW, ry - 0.6
          );
          ctx.stroke();
        }

        // 4. Procedural submerged rock ledges (far horizon layer via kit.noise)
        ctx.save();
        const farSteps = isMainArch ? 20 : 10;
        ctx.beginPath();
        ctx.moveTo(clipX0 - 4, botY);
        for (let i = 0; i <= farSteps; i++) {
          const u = i / farSteps;
          const x = (clipX0 - 4) + u * (clipW + 8);
          const y = topY + winH * 0.56
            + Math.sin(u * Math.PI * 2.4 + seedOff) * (winH * 0.06)
            + kit.noise(u * 4.6, 1.8 + seedOff) * (winH * 0.042);
          ctx.lineTo(x, y);
        }
        ctx.lineTo(clipX0 + clipW + 4, botY);
        ctx.closePath();
        const farRockG = ctx.createLinearGradient(0, topY + winH * 0.44, 0, botY);
        farRockG.addColorStop(0, "rgba(11, 58, 42, 0.58)");
        farRockG.addColorStop(0.55, "rgba(5, 32, 22, 0.76)");
        farRockG.addColorStop(1, "rgba(3, 18, 12, 0.90)");
        ctx.fillStyle = farRockG;
        ctx.fill();
        ctx.clip();
        kit.applyPattern(ctx, sStone.pat, clipX0, topY + winH * 0.42, clipW, winH * 0.58, 0.14);
        ctx.restore();

        if (!isMainArch) {
          // Sunken ruined Gothic column inside each PC side niche
          ctx.save();
          ctx.globalAlpha = 0.58;
          const colX = localCx + (seedOff < 0 ? clipW * 0.10 : -clipW * 0.10);
          const colTop = topY + winH * 0.42;
          const colG = ctx.createLinearGradient(colX - 6, 0, colX + 6, 0);
          colG.addColorStop(0, "#041811");
          colG.addColorStop(0.58, "#0C3627");
          colG.addColorStop(1, "#1C644A");
          ctx.fillStyle = colG;
          ctx.beginPath();
          ctx.moveTo(colX - 5.5, botY);
          ctx.lineTo(colX - 5.0, colTop + 4);
          ctx.lineTo(colX + 1.0, colTop);
          ctx.lineTo(colX + 5.5, colTop + 6);
          ctx.lineTo(colX + 6.0, botY);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = "rgba(154, 240, 204, 0.36)";
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(colX - 5.0, colTop + 4);
          ctx.lineTo(colX + 1.0, colTop);
          ctx.lineTo(colX + 5.5, colTop + 6);
          ctx.stroke();
          ctx.restore();
        } else {
          // Faint distant First-Year boat silhouette & anchor chain on top-left surface
          if (isWide) {
            ctx.save();
            ctx.translate(cx - archHW * 0.34, topY + 14);
            ctx.scale(0.56, 0.56);
            ctx.globalAlpha = 0.34;
            ctx.fillStyle = "#042016";
            ctx.beginPath();
            ctx.moveTo(-34, 0);
            ctx.bezierCurveTo(-18, 9, 18, 9, 36, -1);
            ctx.lineTo(26, -5);
            ctx.lineTo(-26, -5);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = "rgba(8, 40, 28, 0.65)";
            ctx.lineWidth = 1.1;
            ctx.setLineDash([2.2, 2.2]);
            ctx.beginPath();
            ctx.moveTo(-16, 4);
            ctx.bezierCurveTo(-22, 22, -14, 38, -20, 56);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.restore();
          }

          // Sunken Chamber of Secrets Ruin + 7-Serpent Vault Ring + Glowing Emerald Crystal Shrine (left-mid, clear of plaque!)
          ctx.save();
          const ruinSc = (isWide ? 0.58 : 0.44);
          ctx.translate(G.shrineX, G.shrineBaseY);
          ctx.scale(ruinSc, ruinSc);

          // Recessed 7-Serpent Vault Circle
          ctx.save();
          ctx.translate(0, -34);
          const vaultG = ctx.createRadialGradient(0, 0, 3, 0, 0, 26);
          vaultG.addColorStop(0, "rgba(32, 128, 88, 0.62)");
          vaultG.addColorStop(0.68, "rgba(6, 28, 20, 0.80)");
          vaultG.addColorStop(1, "rgba(4, 20, 14, 0)");
          ctx.fillStyle = vaultG;
          ctx.beginPath();
          ctx.arc(0, 0, 26, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "rgba(2, 10, 6, 0.72)";
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(0, 0, 19.5, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = "rgba(154, 242, 200, 0.46)";
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(0, 0, 18.8, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = "rgba(148, 238, 196, 0.28)";
          ctx.lineWidth = 0.85;
          ctx.beginPath();
          ctx.arc(0, 0, 13.5, 0, Math.PI * 2);
          ctx.stroke();
          for (let k = 0; k < 7; k++) {
            const a = (Math.PI * 2 * k) / 7 - Math.PI * 0.5;
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * 13.5, Math.sin(a) * 13.5);
            ctx.lineTo(Math.cos(a) * 18.8, Math.sin(a) * 18.8);
            ctx.stroke();
            ctx.fillStyle = "rgba(186, 252, 222, 0.55)";
            ctx.beginPath();
            ctx.arc(Math.cos(a) * 16.2, Math.sin(a) * 16.2, 1.05, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();

          // Two Sunken Fluted Gothic Columns flanking the shrine
          [[-30, -58, 10.5, 70], [20, -50, 10.5, 62]].forEach(([px0, py0, pw, ph]) => {
            ctx.save();
            ctx.beginPath();
            ctx.rect(px0, py0, pw, ph);
            ctx.clip();
            const colG = ctx.createLinearGradient(px0, 0, px0 + pw, 0);
            colG.addColorStop(0, "#051B13");
            colG.addColorStop(0.55, "#0C3828");
            colG.addColorStop(1, "#1F7454");
            ctx.fillStyle = colG;
            ctx.fillRect(px0, py0, pw, ph);
            kit.applyPattern(ctx, sStone.pat, px0, py0, pw, ph, 0.22);
            ctx.strokeStyle = "rgba(3, 14, 10, 0.62)";
            ctx.lineWidth = 0.85;
            ctx.beginPath();
            ctx.moveTo(px0 + pw * 0.34, py0 + 3);
            ctx.lineTo(px0 + pw * 0.34, py0 + ph);
            ctx.moveTo(px0 + pw * 0.68, py0 + 3);
            ctx.lineTo(px0 + pw * 0.68, py0 + ph);
            ctx.stroke();
            ctx.restore();
            ctx.fillStyle = "#175C43";
            ctx.fillRect(px0 - 2.4, py0 - 3.4, pw + 4.8, 4.0);
            ctx.strokeStyle = "rgba(182, 250, 220, 0.48)";
            ctx.lineWidth = 0.85;
            ctx.beginPath();
            ctx.moveTo(px0 - 2.4, py0 - 3.4);
            ctx.lineTo(px0 + pw + 2.4, py0 - 3.4);
            ctx.stroke();
          });

          // Broken stone lintel arch piece
          ctx.fillStyle = "#092D20";
          ctx.beginPath();
          ctx.moveTo(-21, -58);
          ctx.quadraticCurveTo(-7, -76, 5, -70);
          ctx.lineTo(3, -62);
          ctx.quadraticCurveTo(-7, -67, -18, -52);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = "rgba(182, 250, 220, 0.44)";
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.moveTo(-21, -58);
          ctx.quadraticCurveTo(-7, -76, 5, -70);
          ctx.stroke();

          // Glowing Faceted Emerald Crystal Shrine Cluster
          ctx.save();
          ctx.translate(0, -8);
          ctx.fillStyle = "#072218";
          ctx.strokeStyle = "rgba(154, 238, 200, 0.45)";
          ctx.lineWidth = 0.95;
          ctx.beginPath();
          ctx.moveTo(-9.5, 13);
          ctx.lineTo(-5.2, -2);
          ctx.lineTo(5.2, -2);
          ctx.lineTo(9.5, 13);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.save();
          ctx.globalCompositeOperation = "screen";
          const brHalo = ctx.createRadialGradient(0, -11, 2, 0, -11, 38);
          brHalo.addColorStop(0, "rgba(224, 255, 240, 0.92)");
          brHalo.addColorStop(0.28, "rgba(74, 238, 166, 0.50)");
          brHalo.addColorStop(0.65, "rgba(22, 138, 88, 0.16)");
          brHalo.addColorStop(1, "rgba(22, 138, 88, 0)");
          ctx.fillStyle = brHalo;
          ctx.beginPath();
          ctx.arc(0, -11, 38, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          [
            [-4.4, -11.5, -0.24, "#36D88C", "#9CFFD0"],
            [0, -20.5, 0.02, "#78F6BC", "#E8FFF5"],
            [4.8, -12.5, 0.27, "#26B872", "#86F6C4"],
          ].forEach(([ox, hy0, rot, colA, colB]) => {
            ctx.save();
            ctx.translate(ox, -2);
            ctx.rotate(rot);
            const crG = ctx.createLinearGradient(-2.4, 0, 2.4, hy0);
            crG.addColorStop(0, colA);
            crG.addColorStop(1, colB);
            ctx.fillStyle = crG;
            ctx.beginPath();
            ctx.moveTo(-2.5, 0);
            ctx.lineTo(-1.8, hy0 * 0.72);
            ctx.lineTo(0, hy0);
            ctx.lineTo(1.8, hy0 * 0.72);
            ctx.lineTo(2.5, 0);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = "rgba(240, 255, 248, 0.68)";
            ctx.lineWidth = 0.55;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(0, hy0);
            ctx.stroke();
            ctx.restore();
          });
          ctx.restore();
          ctx.restore();

          // Right-mid Sunken Broken Gothic Colonnade (balances composition & frames right of plaque!)
          ctx.save();
          const rightRuinX = cx + archHW * 0.48;
          const rSc = isWide ? 0.60 : 0.46;
          ctx.translate(rightRuinX, G.shrineBaseY + 2);
          ctx.scale(rSc, rSc);
          [[-16, -54, 10, 64], [14, -42, 9.5, 52]].forEach(([px0, py0, pw, ph], cIdx) => {
            const cG = ctx.createLinearGradient(px0, 0, px0 + pw, 0);
            cG.addColorStop(0, "#1D6C4E");
            cG.addColorStop(0.45, "#0B3224");
            cG.addColorStop(1, "#04160F");
            ctx.fillStyle = cG;
            ctx.beginPath();
            ctx.moveTo(px0, py0 + ph);
            ctx.lineTo(px0, py0 + (cIdx === 0 ? 4 : 0));
            ctx.lineTo(px0 + pw * 0.6, py0);
            ctx.lineTo(px0 + pw, py0 + (cIdx === 0 ? 7 : 5));
            ctx.lineTo(px0 + pw, py0 + ph);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = "rgba(154, 242, 202, 0.36)";
            ctx.lineWidth = 0.85;
            ctx.beginPath();
            ctx.moveTo(px0, py0 + (cIdx === 0 ? 4 : 0));
            ctx.lineTo(px0 + pw * 0.6, py0);
            ctx.lineTo(px0 + pw, py0 + (cIdx === 0 ? 7 : 5));
            ctx.stroke();
          });
          // Faint emerald crystal shard glowing in right ruins
          ctx.save();
          ctx.globalCompositeOperation = "screen";
          const rGlow = ctx.createRadialGradient(-2, -16, 1, -2, -16, 18);
          rGlow.addColorStop(0, "rgba(160, 255, 212, 0.52)");
          rGlow.addColorStop(1, "rgba(22, 138, 88, 0)");
          ctx.fillStyle = rGlow;
          ctx.beginPath();
          ctx.arc(-2, -16, 18, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          ctx.restore();
        }

        // 5. Foreground Abyssal Lakebed Rock Ledges (kit.noise) + Caustic Rim Highlight
        const bedSteps = isMainArch ? 22 : 10;
        const bedPts = [];
        for (let i = 0; i <= bedSteps; i++) {
          const u = i / bedSteps;
          const x = (clipX0 - 4) + u * (clipW + 8);
          const dip = Math.exp(-Math.pow((u - 0.50) / 0.30, 2)) * (winH * 0.085);
          const y = topY + winH * 0.76 + dip + kit.noise(u * 4.9, 5.2 + seedOff) * (winH * 0.036);
          bedPts.push([x, y]);
        }
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(clipX0 - 4, botY);
        for (let i = 0; i < bedPts.length; i++) ctx.lineTo(bedPts[i][0], bedPts[i][1]);
        ctx.lineTo(clipX0 + clipW + 4, botY);
        ctx.closePath();
        const bedG = ctx.createLinearGradient(0, topY + winH * 0.72, 0, botY);
        bedG.addColorStop(0, "#052017");
        bedG.addColorStop(0.55, "#03150F");
        bedG.addColorStop(1, "#020B08");
        ctx.fillStyle = bedG;
        ctx.fill();
        ctx.clip();
        kit.applyPattern(ctx, sStone.pat, clipX0, topY + winH * 0.70, clipW, winH * 0.32, 0.22);
        if (isMainArch) {
          for (let p = 2; p < bedSteps - 2; p += 5) {
            const pkX = bedPts[p][0];
            const pkY = bedPts[p][1];
            const fg = ctx.createLinearGradient(pkX, pkY, pkX, pkY + 16 * unit);
            fg.addColorStop(0, "rgba(126, 236, 188, 0.24)");
            fg.addColorStop(1, "rgba(6, 32, 22, 0)");
            ctx.fillStyle = fg;
            ctx.beginPath();
            ctx.moveTo(pkX - 9 * unit, pkY + 2.5);
            ctx.lineTo(pkX, pkY);
            ctx.lineTo(pkX + 10 * unit, pkY + 3);
            ctx.lineTo(pkX + 7 * unit, pkY + 16 * unit);
            ctx.lineTo(pkX - 7 * unit, pkY + 14 * unit);
            ctx.closePath();
            ctx.fill();
          }
        }
        ctx.restore();

        ctx.strokeStyle = "rgba(148, 242, 198, 0.34)";
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        for (let i = 0; i < bedPts.length; i++) {
          if (i === 0) ctx.moveTo(bedPts[i][0], bedPts[i][1]);
          else ctx.lineTo(bedPts[i][0], bedPts[i][1]);
        }
        ctx.stroke();

        // 6. Background Deep Kelp Silhouettes
        const drawBgKelp = (kx, kh, wBase, col) => {
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.moveTo(kx - wBase, botY);
          ctx.bezierCurveTo(kx - wBase - 5, botY - kh * 0.36, kx + 4, botY - kh * 0.70, kx - 1, botY - kh);
          ctx.bezierCurveTo(kx + 6, botY - kh * 0.68, kx + wBase - 1.5, botY - kh * 0.34, kx + wBase, botY);
          ctx.closePath();
          ctx.fill();
        };
        drawBgKelp(clipX0 + clipW * 0.14, winH * 0.44, 2.2, "rgba(14, 72, 50, 0.48)");
        drawBgKelp(clipX0 + clipW * 0.86, winH * 0.46, 2.2, "rgba(14, 72, 50, 0.48)");

        // 7. Underwater Shimmering Volumetric Rays (kit.drawFeatheredRays)
        if (isMainArch) {
          kit.drawFeatheredRays(ctx, {
            srcX: G.sunX,
            srcY: G.surfaceY,
            cx,
            endY: botY + 10,
            spanW: clipW * 1.05,
            coreRgb: "212,255,238",
            midRgb: "74,222,162",
            edgeRgb: "16,104,72",
            alpha: 0.28,
            targets: [-0.34, -0.10, 0.14, 0.34],
            raySpread: 0.21,
            blend: "screen",
          });
        }

        // 8. Subtle Leaded Diamond Dungeon Window Lattice
        ctx.strokeStyle = "rgba(176, 232, 208, 0.06)";
        ctx.lineWidth = 0.65;
        for (let d = -winH; d < clipW + winH; d += 18) {
          ctx.beginPath();
          ctx.moveTo(clipX0 + d, topY);
          ctx.lineTo(clipX0 + d - winH * 0.62, botY);
          ctx.moveTo(clipX0 + d, topY);
          ctx.lineTo(clipX0 + d + winH * 0.62, botY);
          ctx.stroke();
        }

        // 9. Soft abyssal emerald mist along sill
        kit.drawSoftWisps(ctx, [[localCx, botY - 4, clipW * 0.54, 16, 0, 1]], "84,214,158", 0.20);
      };

      // Sunken Gothic Side Niches on wide PC screens
      if (G.hasSideNiches) {
        [
          [G.sideNicheCxL, -2.4],
          [G.sideNicheCxR, 2.4],
        ].forEach(([scx, seedOff]) => {
          ctx.save();
          ctx.save();
          kit.clipGothicArch(ctx, scx, G.sideNicheTop, G.sideNicheHW, archBot, 0.44);
          drawBlackLakeScene(
            scx - G.sideNicheHW, G.sideNicheHW * 2,
            G.sideNicheTop, archBot,
            false, seedOff
          );
          ctx.restore();
          kit.drawGothicArchVoussoirs(
            ctx, scx, G.sideNicheTop, G.sideNicheHW, archBot, 0.44,
            "#163829", "#07160F", "rgba(2, 8, 5, 0.78)", "rgba(164, 224, 206, 0.38)"
          );
          tracePointedArch(ctx, scx, G.sideNicheTop, G.sideNicheHW, archBot, 0.44);
          ctx.strokeStyle = "rgba(2, 8, 5, 0.86)";
          ctx.lineWidth = 3.0;
          ctx.stroke();
          ctx.strokeStyle = "rgba(186, 218, 226, 0.48)";
          ctx.lineWidth = 1.0;
          ctx.stroke();
          ctx.restore();
        });
      }

      // Central Underwater Gothic Arch Window
      ctx.save();
      ctx.save();
      kit.clipGothicArch(ctx, cx, archTop, archHW, archBot, 0.44);
      drawBlackLakeScene(cx - archHW, archHW * 2, archTop, archBot, true, 0);

      // Subtle Gothic vertical stone-and-silver mullions inside main arch
      const mulOff = archHW * 0.66;
      ctx.strokeStyle = "rgba(4, 16, 11, 0.50)";
      ctx.lineWidth = 1.8;
      [cx - mulOff, cx + mulOff].forEach((mx) => {
        ctx.beginPath();
        ctx.moveTo(mx, archTop + archH * 0.24);
        ctx.lineTo(mx, archBot);
        ctx.stroke();
      });
      ctx.strokeStyle = "rgba(196, 226, 232, 0.24)";
      ctx.lineWidth = 0.7;
      [cx - mulOff, cx + mulOff].forEach((mx) => {
        ctx.beginPath();
        ctx.moveTo(mx + 0.5, archTop + archH * 0.24);
        ctx.lineTo(mx + 0.5, archBot);
        ctx.stroke();
      });
      ctx.restore();

      // Serpentine Silver Gothic Rose Window Tracery + Carved Mossy Stone Voussoirs
      kit.drawRoseWindowTracery(
        ctx, cx, archTop, archHW, archBot,
        "#0C241A",
        "rgba(196, 226, 232, 0.44)",
        "rgba(74, 232, 162, 0.16)"
      );
      kit.drawGothicArchVoussoirs(
        ctx, cx, archTop, archHW, archBot, 0.44,
        "#1E4235", "#0C2119", "rgba(3, 10, 7, 0.78)", "rgba(184, 214, 224, 0.52)"
      );

      // Crisp inner beveled silver molding + emerald rim catchlight
      tracePointedArch(ctx, cx, archTop, archHW, archBot, 0.44);
      ctx.strokeStyle = "rgba(2, 8, 5, 0.88)";
      ctx.lineWidth = 4.0;
      ctx.stroke();
      ctx.strokeStyle = "rgba(202, 228, 234, 0.68)";
      ctx.lineWidth = 1.35;
      ctx.stroke();

      tracePointedArch(ctx, cx, archTop + 5.5, Math.max(20, archHW - 5.5), archBot, 0.44);
      ctx.strokeStyle = "rgba(138, 236, 186, 0.30)";
      ctx.lineWidth = 0.8;
      ctx.stroke();
      ctx.restore();

      // Carved stone plinth bases at left/right foot of central arch
      [-1, 1].forEach((side) => {
        ctx.save();
        ctx.translate(cx + side * (archHW + 1), archBot);
        ctx.scale(side * unit * 0.85, unit * 0.85);
        const plG = ctx.createLinearGradient(-8, -11, 8, 0);
        plG.addColorStop(0, "#143D2C");
        plG.addColorStop(1, "#05140D");
        ctx.fillStyle = plG;
        ctx.strokeStyle = "rgba(182, 226, 214, 0.40)";
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(-8, 0);
        ctx.lineTo(-6, -9);
        ctx.lineTo(7, -9);
        ctx.lineTo(9, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "rgba(204, 238, 232, 0.34)";
        ctx.fillRect(-5.5, -9, 12, 1.2);
        ctx.restore();
      });

      // Serpentine Silver Keystone Engraving at apex
      drawSerpentKeystone(ctx, cx, archTop, isWide ? 0.92 : 0.74);

      // Flanking Slytherin Swallowtail House Banners (Emerald & Silver)
      if (G.sideSpace >= 26) {
        kit.drawHouseBanner(
          ctx, G.bannerL[0], G.bannerL[1], G.bannerW, G.bannerH,
          "#166840", "#082C1B", "#C8DCE2", "#D8EAEF"
        );
        kit.drawHouseBanner(
          ctx, G.bannerR[0], G.bannerR[1], G.bannerW, G.bannerH,
          "#166840", "#082C1B", "#C8DCE2", "#D8EAEF"
        );
      }

      // Flanking Emerald-Flame Dungeon Wall Torches
      kit.drawWallTorch(ctx, G.torchL[0], G.torchL[1], G.torchSc, "#EAFFF6", "#34E890", "#148E54", "#2B3F37");
      kit.drawWallTorch(ctx, G.torchR[0], G.torchR[1], G.torchSc, "#EAFFF6", "#34E890", "#148E54", "#2B3F37");

      // -----------------------------------------------------------------------
      // TẦNG 2: THÂN BẢNG HẦM NGẦM (bodyTop -> bodyBot, stretches to ANY height!)
      // -----------------------------------------------------------------------
      const bodyH = Math.max(20, bodyBot - bodyTop);
      const innerX = pillarW;
      const innerW = Math.max(20, w - pillarW * 2);

      // Deep recessed obsidian-emerald dungeon slate & velvet surface
      const bodyG = ctx.createLinearGradient(0, bodyTop, 0, bodyBot);
      bodyG.addColorStop(0, "#061C13");
      bodyG.addColorStop(0.22, "#0B2C1E");
      bodyG.addColorStop(0.68, "#082217");
      bodyG.addColorStop(1, "#04130D");
      ctx.fillStyle = bodyG;
      ctx.fillRect(innerX, bodyTop, innerW, bodyH);

      // Subtle central moody emerald luminescence so cards pop cleanly in 3D relief
      const midGlow = ctx.createRadialGradient(
        cx, bodyTop + Math.min(bodyH * 0.36, 220), 16,
        cx, bodyTop + bodyH * 0.45, Math.max(innerW * 0.65, 220)
      );
      midGlow.addColorStop(0, "rgba(42, 168, 112, 0.14)");
      midGlow.addColorStop(0.55, "rgba(16, 86, 56, 0.06)");
      midGlow.addColorStop(1, "rgba(2, 12, 7, 0.22)");
      ctx.fillStyle = midGlow;
      ctx.fillRect(innerX, bodyTop, innerW, bodyH);

      // Seamless PRNG serpent-scale / woven emerald-silver micro-texture tile
      kit.applyPattern(ctx, weave.pat, innerX, bodyTop, innerW, bodyH, 0.72, "source-over");
      // Subtle mossy slate depth grain
      kit.applyPattern(ctx, sStone.pat, innerX, bodyTop, innerW, bodyH, 0.085, "overlay");

      // Cool underwater emerald caustic wash spilling from crown window onto top rim of board
      const causticWashH = Math.min(bodyH * 0.45, isWide ? 84 : 62);
      const cwG = ctx.createRadialGradient(
        cx, bodyTop - 4, 12,
        cx, bodyTop + 14, Math.max(archHW * 1.05, 130)
      );
      cwG.addColorStop(0, "rgba(86, 236, 170, 0.16)");
      cwG.addColorStop(0.55, "rgba(28, 136, 88, 0.06)");
      cwG.addColorStop(1, "rgba(6, 28, 18, 0)");
      ctx.fillStyle = cwG;
      ctx.fillRect(innerX, bodyTop, innerW, causticWashH);

      // Deep 4-sided recessed shadowbox AO inside pillars, crown sill & pedestal
      const topAO = ctx.createLinearGradient(0, bodyTop, 0, bodyTop + 26);
      topAO.addColorStop(0, "rgba(1, 8, 5, 0.78)");
      topAO.addColorStop(0.45, "rgba(2, 12, 7, 0.30)");
      topAO.addColorStop(1, "rgba(2, 12, 7, 0)");
      ctx.fillStyle = topAO;
      ctx.fillRect(innerX, bodyTop, innerW, 26);

      const botAO = ctx.createLinearGradient(0, bodyBot - 22, 0, bodyBot);
      botAO.addColorStop(0, "rgba(1, 8, 5, 0)");
      botAO.addColorStop(1, "rgba(1, 7, 4, 0.72)");
      ctx.fillStyle = botAO;
      ctx.fillRect(innerX, bodyBot - 22, innerW, 22);

      const leftAO = ctx.createLinearGradient(innerX, 0, innerX + 20, 0);
      leftAO.addColorStop(0, "rgba(1, 8, 5, 0.72)");
      leftAO.addColorStop(1, "rgba(1, 8, 5, 0)");
      ctx.fillStyle = leftAO;
      ctx.fillRect(innerX, bodyTop, 20, bodyH);

      const rightAO = ctx.createLinearGradient(innerX + innerW - 20, 0, innerX + innerW, 0);
      rightAO.addColorStop(0, "rgba(1, 8, 5, 0)");
      rightAO.addColorStop(1, "rgba(1, 8, 5, 0.72)");
      ctx.fillStyle = rightAO;
      ctx.fillRect(innerX + innerW - 20, bodyTop, 20, bodyH);

      // Fine recessed antique-silver & jade inner inlay frame line
      const fPad = isWide ? 7.5 : 5;
      if (innerW > fPad * 2 + 12 && bodyH > fPad * 2 + 12) {
        ctx.save();
        ctx.strokeStyle = "rgba(182, 218, 226, 0.16)";
        ctx.lineWidth = 0.9;
        ctx.strokeRect(innerX + fPad, bodyTop + fPad, innerW - fPad * 2, bodyH - fPad * 2);
        // Tiny silver diamond corner stops
        const cPts = [
          [innerX + fPad, bodyTop + fPad],
          [innerX + innerW - fPad, bodyTop + fPad],
          [innerX + fPad, bodyBot - fPad],
          [innerX + innerW - fPad, bodyBot - fPad],
        ];
        ctx.fillStyle = "rgba(202, 232, 238, 0.34)";
        for (let ci = 0; ci < cPts.length; ci++) {
          const dx = cPts[ci][0];
          const dy = cPts[ci][1];
          ctx.beginPath();
          ctx.moveTo(dx, dy - 2.6);
          ctx.lineTo(dx + 2.6, dy);
          ctx.lineTo(dx, dy + 2.6);
          ctx.lineTo(dx - 2.6, dy);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      // -----------------------------------------------------------------------
      // CARVED WET-SLATE & BRUSHED-SILVER CROWN SILL (archBot -> bodyTop)
      // -----------------------------------------------------------------------
      const sillY = archBot;
      const sillH = Math.max(5, bodyTop - archBot + 3);
      const sillG = ctx.createLinearGradient(0, sillY, 0, sillY + sillH);
      sillG.addColorStop(0, "#1D4536");
      sillG.addColorStop(0.36, "#10281F");
      sillG.addColorStop(0.82, "#07150F");
      sillG.addColorStop(1, "#030B08");
      ctx.fillStyle = sillG;
      ctx.fillRect(innerX, sillY, innerW, sillH);
      kit.applyPattern(ctx, sStone.pat, innerX, sillY, innerW, sillH, 0.22);

      // Brushed-silver top bevel catchlight & recessed jade trim along sill
      ctx.fillStyle = "rgba(210, 236, 242, 0.56)";
      ctx.fillRect(innerX, sillY, innerW, 1.2);
      ctx.fillStyle = "rgba(94, 218, 162, 0.22)";
      ctx.fillRect(innerX, sillY + 1.5, innerW, 0.9);
      ctx.fillStyle = "rgba(1, 7, 4, 0.85)";
      ctx.fillRect(innerX, sillY + sillH - 1.2, innerW, 1.4);

      // -----------------------------------------------------------------------
      // LEFT & RIGHT SCULPTED DAMP DUNGEON GOTHIC STONE PILLARS (0 -> bodyBot)
      // -----------------------------------------------------------------------
      [0, w - pillarW].forEach((px0, idx) => {
        const isLeft = idx === 0;
        ctx.save();
        ctx.beginPath();
        ctx.rect(px0, 0, pillarW, bodyBot);
        ctx.clip();

        const pG = ctx.createLinearGradient(px0, 0, px0 + pillarW, 0);
        if (isLeft) {
          pG.addColorStop(0, "#07140F");
          pG.addColorStop(0.35, "#112820");
          pG.addColorStop(0.76, "#19382C");
          pG.addColorStop(1, "#224B3B");
        } else {
          pG.addColorStop(0, "#224B3B");
          pG.addColorStop(0.24, "#19382C");
          pG.addColorStop(0.65, "#112820");
          pG.addColorStop(1, "#07140F");
        }
        ctx.fillStyle = pG;
        ctx.fillRect(px0, 0, pillarW, bodyBot);
        kit.applyPattern(ctx, sStone.pat, px0, 0, pillarW, bodyBot, 0.28);

        // Carved Gothic vertical fluting grooves + serpentine silver fillet
        const flX1 = px0 + pillarW * (isLeft ? 0.34 : 0.66);
        const flX2 = px0 + pillarW * (isLeft ? 0.62 : 0.38);
        ctx.strokeStyle = "rgba(2, 10, 6, 0.54)";
        ctx.lineWidth = isWide ? 1.4 : 1.0;
        ctx.beginPath();
        ctx.moveTo(flX1, 20);
        ctx.lineTo(flX1, bodyBot - 10);
        ctx.stroke();

        // Thin vertical silver serpentine fillet inlaid down the shaft
        ctx.strokeStyle = "rgba(196, 224, 232, 0.34)";
        ctx.lineWidth = isWide ? 1.05 : 0.75;
        ctx.beginPath();
        ctx.moveTo(flX2, 24);
        ctx.lineTo(flX2, bodyBot - 12);
        ctx.stroke();

        // Dynamic horizontal stone block joints (stretches cleanly to ANY height!)
        const jointStep = isWide ? 46 : 38;
        for (let jy = bodyTop + 26; jy < bodyBot - 16; jy += jointStep) {
          ctx.strokeStyle = "rgba(2, 10, 6, 0.56)";
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.moveTo(px0, jy);
          ctx.lineTo(px0 + pillarW, jy);
          ctx.stroke();
          ctx.strokeStyle = "rgba(176, 228, 212, 0.14)";
          ctx.lineWidth = 0.7;
          ctx.beginPath();
          ctx.moveTo(px0, jy + 1.0);
          ctx.lineTo(px0 + pillarW, jy + 1.0);
          ctx.stroke();
        }
        ctx.restore();

        // Cold emerald inner rim-light along pillar edge facing the board
        const rimX = isLeft ? pillarW - 2 : w - pillarW;
        ctx.fillStyle = "rgba(164, 236, 206, 0.28)";
        ctx.fillRect(rimX, 0, 1.8, bodyBot);
        ctx.fillStyle = "rgba(2, 9, 6, 0.78)";
        ctx.fillRect(isLeft ? pillarW : w - pillarW - 1.2, 0, 1.2, bodyBot);

        // Carved Silver Capital, Crown Collar & Base Moldings
        [18, bodyTop - 3, bodyBot - 10].forEach((by) => {
          const bh = isWide ? 5.5 : 4.0;
          const mG = ctx.createLinearGradient(0, by, 0, by + bh);
          mG.addColorStop(0, "#D8EAF0");
          mG.addColorStop(0.45, "#87A4AE");
          mG.addColorStop(1, "#2A443C");
          ctx.fillStyle = mG;
          ctx.fillRect(px0, by, pillarW, bh);
          ctx.fillStyle = "rgba(2, 10, 6, 0.72)";
          ctx.fillRect(px0, by + bh, pillarW, 1.2);
        });
      });

      // -----------------------------------------------------------------------
      // TẦNG 3: ĐÁY BỆ ĐÁ CẨM THẠCH LỤC BẢO ƯỚT KHẢM CHỈ BẠC (bodyBot -> h)
      // -----------------------------------------------------------------------
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, bodyBot, w, baseH);
      ctx.clip();

      const pedG = ctx.createLinearGradient(0, bodyBot, 0, h);
      pedG.addColorStop(0, "#102D22");
      pedG.addColorStop(0.28, "#0B2219");
      pedG.addColorStop(0.76, "#06150F");
      pedG.addColorStop(1, "#030B08");
      ctx.fillStyle = pedG;
      ctx.fillRect(0, bodyBot, w, baseH);
      kit.applyPattern(ctx, sStone.pat, 0, bodyBot, w, baseH, 0.18);

      // Subtle polished emerald-marble veining across the pedestal
      const mRnd = kit.makePrng(0x534C59B5);
      ctx.strokeStyle = "rgba(154, 232, 200, 0.085)";
      ctx.lineWidth = 0.9;
      for (let v = 0; v < 9; v++) {
        const vx0 = mRnd() * w;
        ctx.beginPath();
        ctx.moveTo(vx0, bodyBot);
        ctx.bezierCurveTo(
          vx0 + 18 + mRnd() * 24, bodyBot + baseH * 0.35,
          vx0 + 8 + mRnd() * 34, bodyBot + baseH * 0.70,
          vx0 + 36 + mRnd() * 28, h
        );
        ctx.stroke();
      }

      // Wet emerald specular reflection blooming across central pedestal marble
      const reflG = ctx.createRadialGradient(
        cx, bodyBot + baseH * 0.22, 8,
        cx, bodyBot + baseH * 0.45, Math.max(w * 0.44, 140)
      );
      reflG.addColorStop(0, "rgba(116, 242, 186, 0.24)");
      reflG.addColorStop(0.48, "rgba(38, 146, 98, 0.10)");
      reflG.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = reflG;
      ctx.fillRect(0, bodyBot, w, baseH);

      // Wet specular bevel lip along top edge of pedestal
      ctx.fillStyle = "rgba(218, 244, 248, 0.56)";
      ctx.fillRect(0, bodyBot, w, 1.3);
      ctx.fillStyle = "rgba(96, 228, 168, 0.22)";
      ctx.fillRect(0, bodyBot + 1.5, w, 1.0);

      // Double gleaming silver filigree inlay lines
      const filY1 = bodyBot + (isWide ? 7.5 : 5.5);
      const filY2 = h - (isWide ? 7.5 : 5.5);
      const filX0 = pillarW + 4;
      const filX1 = w - pillarW - 4;
      const filG = ctx.createLinearGradient(filX0, 0, filX1, 0);
      filG.addColorStop(0, "rgba(154, 186, 196, 0.36)");
      filG.addColorStop(0.25, "rgba(214, 238, 244, 0.72)");
      filG.addColorStop(0.50, "rgba(242, 252, 255, 0.88)");
      filG.addColorStop(0.75, "rgba(214, 238, 244, 0.72)");
      filG.addColorStop(1, "rgba(154, 186, 196, 0.36)");

      ctx.strokeStyle = "rgba(1, 8, 5, 0.75)";
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(filX0, filY1 + 0.9);
      ctx.lineTo(filX1, filY1 + 0.9);
      ctx.moveTo(filX0, filY2 + 0.9);
      ctx.lineTo(filX1, filY2 + 0.9);
      ctx.stroke();

      ctx.strokeStyle = filG;
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.moveTo(filX0, filY1);
      ctx.lineTo(filX1, filY1);
      ctx.moveTo(filX0, filY2);
      ctx.lineTo(filX1, filY2);
      ctx.stroke();

      // Subtle central emerald-silver diamond emblem on the pedestal ledge
      const midPedY = (filY1 + filY2) * 0.5;
      ctx.fillStyle = "#D4EBF0";
      ctx.strokeStyle = "rgba(2, 10, 6, 0.80)";
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(cx, midPedY - 4.5);
      ctx.lineTo(cx + 8.5, midPedY);
      ctx.lineTo(cx, midPedY + 4.5);
      ctx.lineTo(cx - 8.5, midPedY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#2CE28C";
      ctx.beginPath();
      ctx.moveTo(cx, midPedY - 2.1);
      ctx.lineTo(cx + 4.0, midPedY);
      ctx.lineTo(cx, midPedY + 2.1);
      ctx.lineTo(cx - 4.0, midPedY);
      ctx.closePath();
      ctx.fill();

      // Pillar plinth anchor blocks on left & right of pedestal
      [0, w - pillarW].forEach((px0) => {
        const bG = ctx.createLinearGradient(px0, bodyBot, px0 + pillarW, h);
        bG.addColorStop(0, "#1A3D2F");
        bG.addColorStop(1, "#06140E");
        ctx.fillStyle = bG;
        ctx.fillRect(px0, bodyBot, pillarW, baseH);
        ctx.strokeStyle = "rgba(196, 228, 236, 0.42)";
        ctx.lineWidth = 1.0;
        ctx.strokeRect(px0 + 2, bodyBot + 3, pillarW - 4, baseH - 6);
        // Tiny silver stud at plinth center
        ctx.fillStyle = "#DCEEF4";
        ctx.beginPath();
        ctx.arc(px0 + pillarW * 0.5, bodyBot + baseH * 0.5, isWide ? 2.1 : 1.5, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();

      // Subtle overall atmospheric edge vignette on the Crown
      const crownVig = ctx.createRadialGradient(
        cx, crownH * 0.48, 24,
        cx, crownH * 0.50, Math.max(w * 0.62, crownH * 1.1)
      );
      crownVig.addColorStop(0, "rgba(0, 0, 0, 0)");
      crownVig.addColorStop(0.68, "rgba(2, 10, 6, 0.14)");
      crownVig.addColorStop(1, "rgba(1, 6, 4, 0.54)");
      ctx.fillStyle = crownVig;
      ctx.fillRect(0, 0, w, crownH);

      // Release offscreen pattern tiles cleanly before film grain
      kit.release(weave.tile);
      kit.release(sStone.tile);

      // Cool dungeon cinema film grain across the full board
      kit.applyFilmGrain(ctx, w, h, 0x534C5992, 0.032, [-2, 2, 1]);
    },

    // =========================================================================
    // 2. LIVE 60FPS FX (Zero gradients / zero shadowBlur in rAF — lightweight!)
    // =========================================================================
    drawLive(ctx, M, t, sp) {
      if (!sp) return;
      const G = computeSlyGeometry(M);
      const {
        w, cx, isWide, archHW, archTop, archBot, bodyTop, archH, unit,
      } = G;

      // -----------------------------------------------------------------------
      // A. Side Gothic Niches live shimmer & rising bubbles (wide PC only)
      // -----------------------------------------------------------------------
      if (G.hasSideNiches && sp.beamEmerald && sp.bubble) {
        [G.sideNicheCxL, G.sideNicheCxR].forEach((scx, sIdx) => {
          ctx.save();
          clipPointedArch(ctx, scx, G.sideNicheTop, G.sideNicheHW, archBot, 0.44);
          ctx.globalCompositeOperation = "screen";
          const spP = 0.40 + 0.60 * (0.5 + 0.5 * Math.sin(t * 0.78 + sIdx * 2.1));
          ctx.globalAlpha = spP * 0.32;
          const beamW = G.sideNicheHW * 1.75;
          ctx.drawImage(
            sp.beamEmerald,
            scx - beamW * 0.5 + Math.sin(t * 0.58 + sIdx) * 5,
            G.sideNicheTop - 4,
            beamW,
            archBot - G.sideNicheTop + 8
          );
          ctx.globalCompositeOperation = "source-over";
          for (let bi = 0; bi < 2; bi++) {
            const prog = ((t * (0.068 + bi * 0.022)) + bi * 0.48 + sIdx * 0.27) % 1;
            const bx = scx + Math.sin(bi * 3.1 + sIdx) * (G.sideNicheHW * 0.48) + Math.sin(t * 1.5 + bi) * 2.2;
            const by = archBot - 5 - prog * (archBot - G.sideNicheTop - 16);
            const bSz = (3.4 + bi * 1.4) * unit;
            ctx.globalAlpha = Math.sin(prog * Math.PI) * 0.55;
            ctx.drawImage(sp.bubble, bx - bSz * 0.5, by - bSz * 0.5, bSz, bSz);
          }
          ctx.restore();
        });
      }

      // -----------------------------------------------------------------------
      // B. Central Underwater Black Lake Gothic Arch Window
      // -----------------------------------------------------------------------
      ctx.save();
      clipPointedArch(ctx, cx, archTop, archHW, archBot, 0.44);

      // 1. 3 Swaying Volumetric Underwater Emerald Beams (sp.beamEmerald)
      if (sp.beamEmerald) {
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        const cCycle = (t / 9.2) * Math.PI * 2;
        const beamOffs = isWide ? [-0.26, 0.02, 0.28] : [-0.22, 0.16];
        for (let idx = 0; idx < beamOffs.length; idx++) {
          const off = beamOffs[idx];
          const pulse = 0.36 + 0.64 * (0.5 + 0.5 * Math.sin(cCycle + idx * 1.85));
          const tx = cx + archHW * off + Math.sin(t * 0.85 + idx * 1.4) * (isWide ? 14 : 9);
          const ang = Math.atan2(archBot - G.surfaceY, tx - G.sunX) - Math.PI * 0.5;
          const len = Math.hypot(tx - G.sunX, archBot - G.surfaceY) + 12;
          const bw = isWide ? 86 : 58;
          ctx.save();
          ctx.translate(G.sunX + Math.sin(t * 0.55 + idx) * 6, G.surfaceY);
          ctx.rotate(ang);
          ctx.globalAlpha = pulse * 0.48;
          ctx.drawImage(sp.beamEmerald, -bw * 0.5, 0, bw, len);
          ctx.restore();
        }
        ctx.restore();
      }

      // 2. Drifting Caustic Ribbons shimmering across upper window (sp.causticRibbon)
      if (sp.causticRibbon) {
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        const cSpan = archHW * 2.45;
        for (let ci = 0; ci < 3; ci++) {
          const cx0 = (cx - cSpan * 0.5) + (((t * (7.2 + ci * 2.5) + ci * cSpan * 0.36) % cSpan));
          const cy0 = archTop + 10 + ci * (isWide ? 11 : 8.5) + Math.sin(t * 1.15 + ci * 1.8) * 2.4;
          const cw0 = (isWide ? 104 + ci * 18 : 68 + ci * 12);
          const ch0 = (isWide ? 15 + ci * 2.2 : 11 + ci * 1.6);
          ctx.globalAlpha = (0.36 - ci * 0.075) * (0.65 + 0.35 * Math.sin(t * 1.7 + ci * 2.1));
          ctx.drawImage(sp.causticRibbon, cx0 - cw0 * 0.5, cy0 - ch0 * 0.5, cw0, ch0);
        }
        ctx.restore();
      }

      // 3. Subtle Shadowy Undulating Basilisk Silhouette & Molten-Gold Eyes
      if (isWide && sp.basiliskHead) {
        const bDur = 28.0;
        const bTime = t + 7.2;
        const bPassIdx = Math.floor(bTime / bDur);
        const bp = (bTime % bDur) / bDur;
        const bDir = bPassIdx % 2 === 0 ? 1 : -1;

        const bodyLen = 195;
        const nPts = 28;
        const bSpan = archHW * 2.0 + bodyLen + 80;
        const bSpeed = bSpan / bDur;
        const headX = bDir > 0
          ? (cx - archHW - 40 + bp * bSpan)
          : (cx + archHW + 40 - bp * bSpan);
        const baseY = archTop + archH * 0.45; // safely above the plaque!
        const kWave = 0.048;
        const slipW = kWave * bSpeed * 0.24;
        const stepS = bodyLen / (nPts - 1);
        const rMax = 6.2;

        const bPts = new Array(nPts);
        for (let i = 0; i < nPts; i++) {
          const u = i / (nPts - 1);
          const wx = headX - bDir * (i * stepS);
          const ampY = 3.2 + 5.8 * Math.pow(u, 0.58);
          const ph = kWave * (bDir * wx) + slipW * bTime;
          const wy = baseY + Math.sin(ph) * ampY;
          let girth;
          if (u < 0.08) girth = 0.85 + 0.15 * (u / 0.08);
          else if (u < 0.72) girth = 1.0 - 0.12 * ((u - 0.08) / 0.64);
          else girth = 0.88 * Math.pow(1 - (u - 0.72) / 0.28, 1.35) + 0.05;
          bPts[i] = { x: wx, y: wy, r: rMax * girth };
        }

        const bNorms = new Array(nPts);
        for (let i = 0; i < nPts; i++) {
          const p0 = bPts[i > 0 ? i - 1 : 0];
          const p1 = bPts[i < nPts - 1 ? i + 1 : nPts - 1];
          let tx = p1.x - p0.x;
          let ty = p1.y - p0.y;
          const ln = Math.hypot(tx, ty) || 1;
          tx /= ln;
          ty /= ln;
          let nx = -ty;
          let ny = tx;
          if (ny > 0) {
            nx = -nx;
            ny = -ny;
          }
          bNorms[i] = { nx, ny };
        }

        ctx.save();
        ctx.globalCompositeOperation = "source-over";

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

        // Tasteful misty submerged silhouette (mysterious, non-distracting)
        ctx.globalAlpha = 0.56;
        fillRibbon(1.00, -1.00, "#03160F");
        fillRibbon(0.96, -0.25, "#0B3626");
        fillRibbon(0.92, 0.42, "#247C58");
        fillRibbon(0.88, 0.72, "#7AEAB6");

        // Scaled armored Basilisk head aligned to spine direction
        const hPt = bPts[0];
        const fdx = bPts[0].x - bPts[2].x;
        const fdy = bPts[0].y - bPts[2].y;
        const hAng = Math.max(-0.28, Math.min(0.28, Math.atan2(fdy, bDir * fdx) * 0.72));
        const hSc = 0.34;
        ctx.save();
        ctx.translate(hPt.x, hPt.y);
        ctx.scale(bDir, 1);
        ctx.rotate(hAng);
        ctx.globalAlpha = 0.64;
        ctx.drawImage(sp.basiliskHead, -56 * hSc, -68 * hSc, 184 * hSc, 136 * hSc);
        ctx.restore();

        // Molten-gold eye glint (zero gradient: screen-blended concentric circles or candleGlow)
        const ca = Math.cos(hAng);
        const sa = Math.sin(hAng);
        const exL = 28.5 * hSc;
        const eyL = -8.2 * hSc;
        const exW = hPt.x + bDir * (exL * ca - eyL * sa);
        const eyW = hPt.y + (exL * sa + eyL * ca);
        const eyeP = 0.45 + 0.55 * Math.sin(t * 2.8 + 1.1);
        ctx.globalCompositeOperation = "screen";
        if (sp.candleGlow) {
          const eSz = 11 + eyeP * 4.5;
          ctx.globalAlpha = 0.42 + eyeP * 0.38;
          ctx.drawImage(sp.candleGlow, exW - eSz * 0.5, eyW - eSz * 0.5, eSz, eSz);
        } else {
          ctx.globalAlpha = 0.24 + eyeP * 0.20;
          ctx.fillStyle = "#FFAE2B";
          ctx.beginPath();
          ctx.arc(exW, eyW, 4.2 + eyeP * 1.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 0.78 + eyeP * 0.22;
          ctx.fillStyle = "#FFF1A8";
          ctx.beginPath();
          ctx.arc(exW, eyW, 1.35, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      } else {
        // Mobile Easter egg: mysterious distant glowing molten-gold Basilisk eyes slowly breathing in deep right abyss
        const blinkCycle = t % 7.4;
        const blink = blinkCycle > 6.95 ? Math.abs(Math.cos(((blinkCycle - 6.95) / 0.45) * Math.PI)) : 1;
        const eyeBreath = (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 1.45))) * blink;
        if (eyeBreath > 0.05) {
          const exC = cx + archHW * 0.28 + Math.sin(t * 0.42) * 3;
          const eyC = archTop + archH * 0.43 + Math.cos(t * 0.52) * 1.5;
          ctx.save();
          ctx.globalCompositeOperation = "screen";
          [-4.2, 4.2].forEach((ox) => {
            ctx.globalAlpha = eyeBreath * 0.28;
            ctx.fillStyle = "#FFB434";
            ctx.beginPath();
            ctx.ellipse(exC + ox, eyC, 3.6, 2.2 * blink, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = eyeBreath * 0.78;
            ctx.fillStyle = "#FFF4B8";
            ctx.beginPath();
            ctx.ellipse(exC + ox, eyC, 1.4, 0.9 * blink, 0, 0, Math.PI * 2);
            ctx.fill();
          });
          ctx.restore();
        }
      }

      // 4. School of 4–5 Black Lake Fish swimming smoothly across window (wraps outside clip!)
      if (sp.lakeFishFrames && sp.lakeFishFrames.length) {
        ctx.save();
        ctx.globalCompositeOperation = "source-over";
        const schoolDur = 17.5;
        const sPassIdx = Math.floor((t + 4.2) / schoolDur);
        const sProg = ((t + 4.2) % schoolDur) / schoolDur;
        const sDir = sPassIdx % 2 === 0 ? 1 : -1;
        const fSpan = archHW * 2.65;
        const leadX = sDir > 0
          ? (cx - fSpan * 0.5 + sProg * fSpan)
          : (cx + fSpan * 0.5 - sProg * fSpan);
        const leadY = archTop + archH * 0.40 + Math.sin(sProg * Math.PI * 2.0) * (archH * 0.06);
        const fishList = isWide
          ? [
              { dx: 0, dy: 0, sc: 0.56, ph: 0.0, a: 0.78 },
              { dx: -13, dy: -7, sc: 0.44, ph: 0.22, a: 0.66 },
              { dx: -19, dy: 7, sc: 0.48, ph: 0.48, a: 0.70 },
              { dx: -32, dy: -2, sc: 0.38, ph: 0.71, a: 0.56 },
              { dx: -37, dy: 10, sc: 0.35, ph: 0.89, a: 0.50 },
            ]
          : [
              { dx: 0, dy: 0, sc: 0.46, ph: 0.0, a: 0.76 },
              { dx: -11, dy: -6, sc: 0.36, ph: 0.31, a: 0.64 },
              { dx: -17, dy: 6, sc: 0.39, ph: 0.64, a: 0.68 },
            ];
        const nFrames = sp.lakeFishFrames.length;
        for (let idx = 0; idx < fishList.length; idx++) {
          const fm = fishList[idx];
          const fx0 = leadX + sDir * fm.dx * unit;
          const fy0 = leadY + fm.dy * unit + Math.sin(t * 1.65 + idx * 1.5) * 2.0;
          const fIdx = Math.floor((t * (2.2 + (idx % 3) * 0.25) + fm.ph) * nFrames) % nFrames;
          const fW = 34 * fm.sc * unit;
          const fH = 18.5 * fm.sc * unit;
          ctx.save();
          ctx.translate(fx0, fy0);
          ctx.scale(sDir, 1);
          ctx.rotate(Math.cos(sProg * Math.PI * 2.0) * 0.08);
          ctx.globalAlpha = fm.a;
          ctx.drawImage(sp.lakeFishFrames[fIdx], -fW * 0.5, -fH * 0.5, fW, fH);
          ctx.restore();
        }
        ctx.restore();
      }

      // 5. Breathing Emerald Crystal Shrine Halo (sp.emeraldGlow)
      if (sp.emeraldGlow) {
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        const brP = 0.5 + 0.5 * Math.sin(t * 2.25);
        const brSz = (isWide ? 40 : 30) + brP * 12;
        ctx.globalAlpha = 0.30 + brP * 0.24;
        ctx.drawImage(
          sp.emeraldGlow,
          G.shrineX - brSz * 0.5,
          G.shrineBaseY - 12 * unit - brSz * 0.5,
          brSz,
          brSz
        );
        ctx.restore();
      }

      // 6. Swaying Foreground Kelp Fronds at bottom-left & bottom-right corners (sp.kelpFrames)
      if (sp.kelpFrames && sp.kelpFrames.length) {
        ctx.save();
        ctx.globalCompositeOperation = "source-over";
        const nKelp = sp.kelpFrames.length;
        const kelpCfgs = [
          { xOff: -0.82, sc: 0.62, spd: 0.22, ph: 0.00, a: 0.90 },
          { xOff: -0.68, sc: 0.46, spd: 0.26, ph: 0.38, a: 0.72 },
          { xOff: 0.81, sc: 0.64, spd: 0.20, ph: 0.62, a: 0.90 },
          { xOff: 0.67, sc: 0.48, spd: 0.25, ph: 0.19, a: 0.72 },
        ];
        for (let i = 0; i < kelpCfgs.length; i++) {
          const kp = kelpCfgs[i];
          const kIdx = Math.floor(((t * kp.spd + kp.ph) % 1) * nKelp) % nKelp;
          const kW = 50 * kp.sc * unit;
          const kH = Math.min(archH * 0.68, 92 * kp.sc * unit);
          const kx = cx + archHW * kp.xOff;
          ctx.globalAlpha = kp.a;
          ctx.drawImage(sp.kelpFrames[kIdx], kx - kW * 0.5, archBot - kH + 3, kW, kH);
        }
        ctx.restore();
      }

      // 7. Rising 2-Depth Water Bubbles (sp.bubble)
      if (sp.bubble) {
        ctx.save();
        ctx.globalCompositeOperation = "source-over";
        const bCount = isWide ? 10 : 7;
        for (let i = 0; i < bCount; i++) {
          const isNear = i >= Math.floor(bCount * 0.55);
          const spd = isNear ? (0.078 + (i % 3) * 0.018) : (0.052 + (i % 4) * 0.013);
          const prog = ((t * spd) + i * 0.113) % 1;
          const bx = cx + (Math.sin(i * 4.35) * 0.80) * archHW
            + Math.sin(t * (1.4 + (i % 3) * 0.4) + i) * (isNear ? 5.2 : 2.8);
          const by = archBot - 5 - prog * (archH - 12);
          const bSz = (isNear ? (5.2 + (i % 3) * 2.0) : (3.0 + (i % 3) * 1.2)) * unit;
          ctx.globalAlpha = Math.sin(prog * Math.PI) * (isNear ? 0.74 : 0.48);
          ctx.drawImage(sp.bubble, bx - bSz * 0.5, by - bSz * 0.5, bSz, bSz);
        }
        ctx.restore();
      }

      ctx.restore(); // end Central Arch clip

      // -----------------------------------------------------------------------
      // C. Outside Clip: Subtle Caustic Rim Reflection + Flickering Wall Torches + Jade Wisps
      // -----------------------------------------------------------------------
      ctx.save();
      ctx.globalCompositeOperation = "screen";

      // Faint caustic shimmer licking the top edge of the recessed dungeon board
      if (sp.causticRibbon) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(G.pillarW, bodyTop, Math.max(20, w - G.pillarW * 2), 22);
        ctx.clip();
        const rimSpan = Math.max(120, archHW * 1.9);
        const rimProg = ((t * 10.5) % rimSpan) / rimSpan;
        const rx0 = (cx - rimSpan * 0.5) + rimProg * rimSpan;
        const rw0 = isWide ? 116 : 78;
        const rh0 = isWide ? 14 : 10;
        ctx.globalAlpha = 0.14 * Math.sin(rimProg * Math.PI) * (0.65 + 0.35 * Math.sin(t * 1.5));
        ctx.drawImage(sp.causticRibbon, rx0 - rw0 * 0.5, bodyTop + 1, rw0, rh0);
        ctx.restore();
      }

      // 2 Organic Multi-Frequency Flickering Emerald Wall Torches + Pale-Jade Mystic Wisps
      if (sp.emeraldGlow) {
        [G.torchL, G.torchR].forEach(([tx, ty], idx) => {
          const flk = 0.52
            + 0.28 * Math.sin(t * 6.8 + idx * 2.5)
            + 0.20 * Math.sin(t * 13.4 + idx * 1.3);
          const flameY = ty - 12 * G.torchSc;
          const sz = (isWide ? 46 : 34) + flk * (isWide ? 16 : 11);
          ctx.globalAlpha = 0.40 + flk * 0.28;
          ctx.drawImage(sp.emeraldGlow, tx - sz * 0.5, flameY - sz * 0.5, sz, sz);

          // 2 delicate rising pale-jade mystic wisps per torch
          for (let wi = 0; wi < 2; wi++) {
            const wp = ((t * (0.28 + wi * 0.11)) + idx * 0.43 + wi * 0.51) % 1;
            const wx = tx + Math.sin(t * 2.4 + idx * 2 + wi * 3.1) * (3.5 + wp * 4.5);
            const wy = flameY - 6 - wp * (isWide ? 34 : 24);
            const wr = (1.6 - wp * 0.9) * unit;
            ctx.globalAlpha = Math.sin(wp * Math.PI) * 0.58;
            ctx.fillStyle = wi === 0 ? "#D8FFF0" : "#5CF0AA";
            ctx.beginPath();
            ctx.arc(wx, wy, Math.max(0.5, wr), 0, Math.PI * 2);
            ctx.fill();
          }
        });
      }

      ctx.restore();
    },
  };
})();


// --- HARRY POTTER BOUNTY BOARD HOUSE: RAVENCLAW ---
/* ============================================================================
   RAVENCLAW ("midnight") — ULTRA MATTE PAINTING & 60FPS LIVE FX FOR BOUNTY BOARD
   Visual DNA: Astronomy Tower · Milky Way Starry Night · Moonlit Frozen Lake
   Palette: Royal Sapphire (#07142E..#1C4280) · Burnished Bronze (#D8A256/#F6D896) · Silver Moonlight (#EAF6FF)
   ============================================================================ */
(function () {
  "use strict";

  window._WZ_BB_HOUSES = window._WZ_BB_HOUSES || {};

  // Shared deterministic geometry so drawStatic and drawLive align pixel-for-pixel
  function getRavenMetrics(M) {
    const { w, cx, isWide, crownH, pillarW, archHW, archTop, archBot } = M;
    const archH = Math.max(40, archBot - archTop);
    const archL = cx - archHW;
    const archR = cx + archHW;
    const sideW = Math.max(0, archL - pillarW);

    // Moon placed in upper-right quadrant (always clear of center plaque)
    const moonX = cx + archHW * 0.44;
    const moonY = archTop + archH * 0.30;
    const moonR = isWide ? 14.5 : 10.6;

    // Frozen-lake reflection strip along bottom of arch window
    const iceY = archBot - Math.max(13, archH * 0.19);

    // Flanking Observatory Lanterns & Banners positioned in stone masonry beside the arch
    const lInset = sideW >= 46
      ? Math.min(archL - (isWide ? 24 : 16), pillarW + sideW * 0.56)
      : Math.max(pillarW + 8, archL - 10);
    const lanternY = archTop + archH * (isWide ? 0.56 : 0.54);
    const lanternL = [lInset, lanternY];
    const lanternR = [w - lInset, lanternY];

    const bannerX = pillarW + sideW * 0.28;
    const hasBanners = sideW >= (isWide ? 56 : 36);
    const hasNiches = isWide && sideW >= 106;

    // Armillary / Astrolabe celestial ring center in upper arch
    const astX = cx;
    const astY = archTop + archH * 0.33;
    const astR = Math.min(archHW * 0.42, archH * 0.27);

    return {
      archH,
      archL,
      archR,
      sideW,
      moonX,
      moonY,
      moonR,
      iceY,
      lanternL,
      lanternR,
      bannerX,
      hasBanners,
      hasNiches,
      astX,
      astY,
      astR,
    };
  }

  // Exact Gothic pointed arch path helper for drawLive (mirrors kit.clipGothicArch)
  function traceGothicArch(ctx, acx, topY, halfW, botY, springRatio) {
    const sr = springRatio == null ? 0.48 : springRatio;
    const springY = topY + Math.min((botY - topY) * sr, halfW * 0.96);
    ctx.beginPath();
    ctx.moveTo(acx - halfW, botY);
    ctx.lineTo(acx - halfW, springY);
    ctx.quadraticCurveTo(acx - halfW, topY + (springY - topY) * 0.24, acx, topY);
    ctx.quadraticCurveTo(acx + halfW, topY + (springY - topY) * 0.24, acx + halfW, springY);
    ctx.lineTo(acx + halfW, botY);
    ctx.closePath();
  }

  // Procedural celestial velvet tile (128x128 PRNG twill weave + whisper-soft nap)
  function createVelvetTile(ctx, kit) {
    const cv = document.createElement("canvas");
    cv.width = 128;
    cv.height = 128;
    const vctx = cv.getContext("2d");
    const rnd = kit.makePrng(0x52415677);

    vctx.fillStyle = "#0A1A3A";
    vctx.fillRect(0, 0, 128, 128);

    const img = vctx.getImageData(0, 0, 128, 128);
    const d = img.data;
    for (let y = 0; y < 128; y++) {
      for (let x = 0; x < 128; x++) {
        const idx = (y * 128 + x) * 4;
        // Fine diagonal velvet twill + subtle soft fiber nap
        const twill = ((x + y) & 3) === 0 ? 5 : ((x - y) & 7) === 0 ? -4 : 0;
        const micro = (rnd() - 0.5) * 10;
        const delta = twill + micro;
        d[idx] = Math.max(0, Math.min(255, 11 + delta * 0.55));
        d[idx + 1] = Math.max(0, Math.min(255, 28 + delta * 0.85));
        d[idx + 2] = Math.max(0, Math.min(255, 64 + delta * 1.25));
        d[idx + 3] = 255;
      }
    }
    vctx.putImageData(img, 0, 0);

    // Whisper-faint woven crosshatch sheen
    vctx.strokeStyle = "rgba(182, 218, 255, 0.035)";
    vctx.lineWidth = 0.6;
    for (let i = -128; i < 256; i += 16) {
      vctx.beginPath();
      vctx.moveTo(i, 0);
      vctx.lineTo(i + 128, 128);
      vctx.stroke();
    }

    const pat = ctx.createPattern(cv, "repeat");
    return { tile: cv, pat };
  }

  // Draw glowing warm-amber Gothic lancet window on Ravenclaw spires
  function drawMoonLancet(ctx, wx, wy, ww, wh, glowR, alpha) {
    const a = alpha == null ? 0.92 : alpha;
    if (glowR > 0) {
      const wg = ctx.createRadialGradient(wx, wy - wh * 0.45, 0.3, wx, wy - wh * 0.45, glowR);
      wg.addColorStop(0, "rgba(255,238,166," + (0.50 * a).toFixed(2) + ")");
      wg.addColorStop(1, "rgba(255,186,78,0)");
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.arc(wx, wy - wh * 0.45, glowR, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "rgba(255,244,194," + a.toFixed(2) + ")";
    ctx.beginPath();
    ctx.moveTo(wx - ww * 0.5, wy);
    ctx.lineTo(wx - ww * 0.5, wy - wh * 0.68);
    ctx.quadraticCurveTo(wx, wy - wh * 1.12, wx + ww * 0.5, wy - wh * 0.68);
    ctx.lineTo(wx + ww * 0.5, wy);
    ctx.closePath();
    ctx.fill();
  }

  // Snow-capped Ravenclaw Gothic spire with curved eaves, corbel gallery & bronze armillary finial
  function drawSnowGothicSpire(ctx, kit, stonePat, unit, cfg) {
    const {
      x, baseY, w: tw, h: th, roofH,
      corbel = false,
      bartizans = 0,
      dormers = false,
      observatory = false,
      winRows = 2,
      haze = 0,
    } = cfg;
    const topY = baseY - th;
    ctx.save();
    if (haze > 0) ctx.globalAlpha = 1 - haze;

    // 1. Cylindrical moonlit slate tower shaft (left deep navy -> right silver-lit stone)
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x - tw * 0.54, baseY);
    ctx.lineTo(x - tw * 0.49, topY);
    ctx.lineTo(x + tw * 0.49, topY);
    ctx.lineTo(x + tw * 0.54, baseY);
    ctx.closePath();
    const shG = ctx.createLinearGradient(x - tw * 0.5, 0, x + tw * 0.5, 0);
    shG.addColorStop(0, "#050D20");
    shG.addColorStop(0.50, "#0D2046");
    shG.addColorStop(0.84, "#264F8E");
    shG.addColorStop(1, "#5888C6");
    ctx.fillStyle = shG;
    ctx.fill();
    ctx.clip();
    if (stonePat) {
      kit.applyPattern(ctx, stonePat, x - tw * 0.6, topY, tw * 1.2, th + 2, 0.22);
    }
    ctx.fillStyle = "rgba(2, 6, 16, 0.50)";
    ctx.fillRect(x - tw * 0.56, topY, tw * 1.12, 3.8 * unit);
    ctx.restore();

    // Subtle horizontal stringcourses
    ctx.strokeStyle = "rgba(198,230,255,0.26)";
    ctx.lineWidth = 0.65;
    for (let st = 1; st <= 2; st++) {
      const sy = baseY - th * (st * 0.34);
      ctx.beginPath();
      ctx.moveTo(x - tw * 0.50, sy);
      ctx.lineTo(x + tw * 0.50, sy);
      ctx.stroke();
    }

    // 2. Flared corbel machicolations
    if (corbel) {
      const cH = 3.4 * unit;
      const cW = tw * 1.24;
      const cG = ctx.createLinearGradient(x - cW * 0.5, 0, x + cW * 0.5, 0);
      cG.addColorStop(0, "#061026");
      cG.addColorStop(0.64, "#16356A");
      cG.addColorStop(1, "#5080C0");
      ctx.fillStyle = cG;
      ctx.beginPath();
      ctx.moveTo(x - tw * 0.49, topY + 2.2);
      ctx.lineTo(x - cW * 0.5, topY + 0.3);
      ctx.lineTo(x - cW * 0.5, topY - cH);
      ctx.lineTo(x + cW * 0.5, topY - cH);
      ctx.lineTo(x + cW * 0.5, topY + 0.3);
      ctx.lineTo(x + tw * 0.49, topY + 2.2);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = "rgba(232,248,255,0.72)";
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(x - cW * 0.24, topY - cH);
      ctx.lineTo(x + cW * 0.50, topY - cH);
      ctx.stroke();
    }

    // 3. Open amber-lit Observatory Gallery beneath main spire roof
    const roofBaseY = corbel ? topY - 3.2 * unit : topY;
    if (observatory) {
      const gH = 5.8 * unit;
      ctx.fillStyle = "#08142E";
      ctx.fillRect(x - tw * 0.52, roofBaseY - gH, tw * 1.04, gH);
      [-tw * 0.28, 0, tw * 0.28].forEach((ox) => {
        drawMoonLancet(ctx, x + ox, roofBaseY - 0.5, tw * 0.20, gH * 0.78, 4.6, 0.94);
      });
      ctx.fillStyle = "rgba(218, 170, 96, 0.62)";
      [-tw * 0.14, tw * 0.14].forEach((ox) => {
        ctx.fillRect(x + ox - 0.45, roofBaseY - gH, 0.9, gH);
      });
    }

    // 4. Curved-eave slate witch-hat roof + moonlit snow crust + bronze armillary finial
    const rBase = observatory ? roofBaseY - 5.8 * unit : roofBaseY;
    const rHalfW = tw * (corbel ? 0.68 : 0.62);
    const rTipY = rBase - roofH;

    const rG = ctx.createLinearGradient(x - rHalfW, rBase, x + rHalfW, rBase);
    rG.addColorStop(0, "#060F24");
    rG.addColorStop(0.54, "#122A58");
    rG.addColorStop(1, "#3A68A6");
    ctx.fillStyle = rG;
    ctx.beginPath();
    ctx.moveTo(x - rHalfW, rBase + 0.8);
    ctx.quadraticCurveTo(x - rHalfW * 0.42, rBase - roofH * 0.34, x, rTipY);
    ctx.quadraticCurveTo(x + rHalfW * 0.42, rBase - roofH * 0.34, x + rHalfW, rBase + 0.8);
    ctx.quadraticCurveTo(x, rBase - 0.9, x - rHalfW, rBase + 0.8);
    ctx.closePath();
    ctx.fill();

    // Moonlit snow blanket hugging the right roof slope
    const snowG = ctx.createLinearGradient(x, rTipY, x + rHalfW, rBase);
    snowG.addColorStop(0, "rgba(248,253,255,0.95)");
    snowG.addColorStop(0.65, "rgba(204,234,255,0.76)");
    snowG.addColorStop(1, "rgba(154,206,250,0.44)");
    ctx.fillStyle = snowG;
    ctx.beginPath();
    ctx.moveTo(x, rTipY);
    ctx.quadraticCurveTo(x + rHalfW * 0.42, rBase - roofH * 0.34, x + rHalfW, rBase + 0.7);
    ctx.quadraticCurveTo(x + rHalfW * 0.45, rBase - 0.5, x + rHalfW * 0.16, rBase + 0.2);
    ctx.quadraticCurveTo(x + rHalfW * 0.16, rBase - roofH * 0.38, x, rTipY);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "rgba(236,248,255,0.88)";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(x, rTipY - 5.6 * unit);
    ctx.lineTo(x, rTipY);
    ctx.quadraticCurveTo(x + rHalfW * 0.42, rBase - roofH * 0.34, x + rHalfW, rBase + 0.7);
    ctx.stroke();

    if (observatory) {
      ctx.strokeStyle = "rgba(236, 190, 112, 0.90)";
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.arc(x, rTipY - 3.8 * unit, 1.9 * unit, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 5. Dormer & Bartizan turrets
    if (dormers) {
      const dx0 = x + rHalfW * 0.32;
      const dy0 = rBase - roofH * 0.24;
      ctx.fillStyle = "#1B3B72";
      ctx.fillRect(dx0 - 1.7 * unit, dy0 - 3.1 * unit, 3.4 * unit, 3.6 * unit);
      ctx.beginPath();
      ctx.moveTo(dx0 - 2.3 * unit, dy0 - 3.1 * unit);
      ctx.lineTo(dx0, dy0 - 7.4 * unit);
      ctx.lineTo(dx0 + 2.3 * unit, dy0 - 3.1 * unit);
      ctx.closePath();
      ctx.fill();
      drawMoonLancet(ctx, dx0, dy0 + 0.1, 1.3 * unit, 2.5 * unit, 3.0, 0.90);
    }
    if (bartizans !== 0) {
      const sides = bartizans === 2 ? [-1, 1] : [bartizans];
      sides.forEach((sd) => {
        const bx = x + sd * (tw * 0.56);
        const by = topY + th * 0.30;
        const bw = Math.max(3.2, tw * 0.25);
        const bh = Math.min(12 * unit, th * 0.30);
        ctx.fillStyle = sd > 0 ? "#285090" : "#07122A";
        ctx.beginPath();
        ctx.moveTo(bx - bw * 0.5, by);
        ctx.lineTo(bx + bw * 0.5, by);
        ctx.lineTo(bx - sd * bw * 0.3, by + 4.2);
        ctx.closePath();
        ctx.fill();
        ctx.fillRect(bx - bw * 0.5, by - bh, bw, bh);
        ctx.beginPath();
        ctx.moveTo(bx - bw * 0.68, by - bh);
        ctx.quadraticCurveTo(bx - bw * 0.25, by - bh - 3.0, bx, by - bh - 8.2);
        ctx.quadraticCurveTo(bx + bw * 0.25, by - bh - 3.0, bx + bw * 0.68, by - bh);
        ctx.closePath();
        ctx.fill();
        drawMoonLancet(ctx, bx, by - bh * 0.35, 1.2, 2.4, 2.8, 0.86);
      });
    }

    // 6. Glowing warm-amber observatory lancet windows
    if (winRows > 0 && haze < 0.28) {
      for (let r = 0; r < winRows; r++) {
        const wy = topY + 8 * unit + r * Math.min(10.5 * unit, (th - 11 * unit) / Math.max(1, winRows));
        if (wy > baseY - 4) break;
        if (tw >= 12 * unit) {
          drawMoonLancet(ctx, x - tw * 0.20, wy, 1.7 * unit, 3.4 * unit, 4.0, r % 2 === 0 ? 0.94 : 0.72);
          drawMoonLancet(ctx, x + tw * 0.18, wy + 1.0, 1.6 * unit, 3.1 * unit, 3.6, r % 2 === 1 ? 0.92 : 0.68);
        } else {
          drawMoonLancet(ctx, x + tw * 0.04, wy, 1.5 * unit, 3.0 * unit, 3.4, 0.86);
        }
      }
    }
    ctx.restore();
  }

  // Snowy highland pine hugging lake banks
  function drawSnowyPine(ctx, px0, py0, sc, litDir) {
    ctx.save();
    ctx.translate(px0, py0);
    ctx.scale(sc, sc);
    ctx.fillStyle = "#050E22";
    ctx.fillRect(-1.0, -13, 2.0, 14);
    const boughs = [
      [-19.5, 2.8, 5.4],
      [-14.8, 4.4, 5.8],
      [-9.8, 5.8, 6.0],
      [-4.6, 7.2, 6.0],
    ];
    for (let bi = 0; bi < boughs.length; bi++) {
      const [by, hw, bh] = boughs[bi];
      const lean = bi % 2 === 0 ? 0.4 : -0.35;
      ctx.fillStyle = "#061128";
      ctx.beginPath();
      ctx.moveTo(0, by - bh);
      ctx.quadraticCurveTo(hw * 0.52, by - bh * 0.2, hw + lean, by + 1.0);
      ctx.quadraticCurveTo(hw * 0.38, by - 0.7, 0, by + 0.5);
      ctx.quadraticCurveTo(-hw * 0.38, by - 0.7, -hw + lean, by + 1.0);
      ctx.quadraticCurveTo(-hw * 0.52, by - bh * 0.2, 0, by - bh);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "rgba(216, 240, 255, 0.36)";
      ctx.beginPath();
      ctx.moveTo(0, by - bh);
      ctx.quadraticCurveTo(litDir * hw * 0.52, by - bh * 0.22, litDir * hw * 0.90 + lean, by + 0.7);
      ctx.quadraticCurveTo(litDir * hw * 0.36, by - 0.9, 0, by - 0.9);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Recessed arched Astronomy Library Niche for wide desktop masonry walls
  function drawLibraryNiche(ctx, nx, topY, nw, nh) {
    ctx.save();
    const hw = nw * 0.5;
    const botY = topY + nh;
    traceGothicArch(ctx, nx, topY, hw, botY, 0.45);
    const nG = ctx.createLinearGradient(0, topY, 0, botY);
    nG.addColorStop(0, "#040A18");
    nG.addColorStop(0.65, "#091734");
    nG.addColorStop(1, "#050D20");
    ctx.fillStyle = nG;
    ctx.fill();

    ctx.save();
    ctx.clip();
    // Subtle inner bronze-starlight ambient glow
    const ag = ctx.createRadialGradient(nx, topY + nh * 0.42, 2, nx, topY + nh * 0.42, nw * 0.85);
    ag.addColorStop(0, "rgba(148, 198, 255, 0.14)");
    ag.addColorStop(0.55, "rgba(216, 162, 86, 0.08)");
    ag.addColorStop(1, "rgba(4, 10, 24, 0)");
    ctx.fillStyle = ag;
    ctx.fillRect(nx - hw, topY, nw, nh);

    // Shelf 1: miniature bronze armillary sphere
    const sh1Y = topY + nh * 0.54;
    ctx.fillStyle = "#162A52";
    ctx.fillRect(nx - hw, sh1Y, nw, 2.4);
    ctx.fillStyle = "rgba(218, 170, 96, 0.50)";
    ctx.fillRect(nx - hw, sh1Y, nw, 0.8);

    // Miniature armillary globe sitting on upper shelf
    const ax = nx;
    const ay = sh1Y - 9.5;
    ctx.strokeStyle = "rgba(226, 180, 102, 0.72)";
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.arc(ax, ay, 5.4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(ax, ay, 5.2, 2.1, -0.35, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(ax, ay + 5.4);
    ctx.lineTo(ax, sh1Y);
    ctx.moveTo(ax - 3.6, sh1Y - 0.4);
    ctx.lineTo(ax + 3.6, sh1Y - 0.4);
    ctx.stroke();

    // Shelf 2 (bottom): neatly stacked leather star-chart grimoires
    const bookCols = ["#1A3B76", "#5E3B18", "#122C5A", "#244D92", "#472C12", "#173466"];
    const bCount = Math.max(4, Math.floor((nw - 8) / 4.8));
    const startBX = nx - (bCount * 4.5) * 0.5;
    for (let i = 0; i < bCount; i++) {
      const bh = 10 + ((i * 5) % 6);
      const bx = startBX + i * 4.5;
      ctx.fillStyle = bookCols[i % bookCols.length];
      ctx.fillRect(bx, botY - bh - 2, 3.6, bh);
      ctx.fillStyle = "rgba(232, 188, 108, 0.58)";
      ctx.fillRect(bx, botY - bh + 0.8, 3.6, 0.9);
      ctx.fillRect(bx, botY - 4.2, 3.6, 0.8);
    }

    // Inner recess AO shadow
    ctx.strokeStyle = "rgba(1, 4, 12, 0.85)";
    ctx.lineWidth = 3.2;
    traceGothicArch(ctx, nx, topY, hw, botY, 0.45);
    ctx.stroke();
    ctx.restore();

    // Fine bronze & moonlight rim around niche
    traceGothicArch(ctx, nx, topY, hw, botY, 0.45);
    ctx.strokeStyle = "rgba(216, 162, 86, 0.46)";
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.fillStyle = "#1B3360";
    ctx.fillRect(nx - hw - 3, botY, nw + 6, 2.8);
    ctx.fillStyle = "rgba(224, 180, 104, 0.62)";
    ctx.fillRect(nx - hw - 3, botY, nw + 6, 0.9);
    ctx.restore();
  }

  // Sculpted Ravenclaw Eagle-Wings Apex Crest Medallion at arch keystone
  function drawApexEagleMedallion(ctx, ccx, ccy, rad) {
    ctx.save();
    ctx.translate(ccx, ccy);

    // Connecting bronze stone spurs anchoring medallion to arch keystone
    ctx.strokeStyle = "#040A1A";
    ctx.lineWidth = 3.0;
    ctx.beginPath();
    ctx.moveTo(0, -rad * 1.15);
    ctx.lineTo(0, -rad * 0.88);
    ctx.moveTo(-rad * 0.92, 0);
    ctx.quadraticCurveTo(-rad * 1.48, rad * 0.14, -rad * 1.85, rad * 0.60);
    ctx.moveTo(rad * 0.92, 0);
    ctx.quadraticCurveTo(rad * 1.48, rad * 0.14, rad * 1.85, rad * 0.60);
    ctx.stroke();

    ctx.strokeStyle = "rgba(218, 168, 94, 0.62)";
    ctx.lineWidth = 0.95;
    ctx.stroke();

    // Sapphire medallion disc with burnished-bronze rim
    ctx.fillStyle = "rgba(11, 28, 64, 0.94)";
    ctx.strokeStyle = "#040A1A";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, rad, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = "#E4B262";
    ctx.lineWidth = 1.3;
    ctx.stroke();

    ctx.strokeStyle = "rgba(182, 222, 255, 0.42)";
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.arc(0, 0, rad * 0.76, 0, Math.PI * 2);
    ctx.stroke();

    // Symmetrical Ravenclaw Eagle Wings silhouette in burnished bronze
    const sc = rad / 15;
    ctx.scale(sc, sc);
    ctx.fillStyle = "#F4D18C";
    ctx.beginPath();
    ctx.moveTo(0, -4.6);
    ctx.quadraticCurveTo(-4.8, -7.8, -9.4, -2.4);
    ctx.quadraticCurveTo(-4.8, 0.8, -2.1, 0.9);
    ctx.lineTo(-2.9, 6.4);
    ctx.lineTo(0, 4.4);
    ctx.lineTo(2.9, 6.4);
    ctx.lineTo(2.1, 0.9);
    ctx.quadraticCurveTo(4.8, 0.8, 9.4, -2.4);
    ctx.quadraticCurveTo(4.8, -7.8, 0, -4.6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Sleek Snowy Owl (Hedwig-style) with smooth cubic Bezier wingbeats for 60fps drawLive
  function drawSnowyOwlLive(ctx, sp, x, y, sc, dir, flapPhase, bankTilt, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(bankTilt);
    ctx.scale(dir * sc, sc);

    // Subtle moonlight aura behind snowy owl (using pre-rendered silverGlow sprite)
    if (sp && sp.silverGlow) {
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      ctx.globalAlpha = 0.30 * alpha;
      ctx.drawImage(sp.silverGlow, -22, -16, 44, 32);
      ctx.restore();
    }

    // Natural wingbeat: smooth asymmetric power downstroke + graceful upstroke + soaring lift
    const wf = Math.sin(flapPhase);
    const wf2 = Math.cos(flapPhase);
    const wingLift = wf * 11.2;        // vertical tip excursion
    const wristLift = wf * 6.4;
    const tipLag = -wf2 * 2.4;

    ctx.globalAlpha = alpha;

    // 1. Far wing (slightly shaded silver-blue for 3D depth)
    ctx.fillStyle = "#B8D6F2";
    ctx.beginPath();
    ctx.moveTo(1.5, -1.2);
    ctx.bezierCurveTo(-1.0, -4.5 - wristLift * 0.85, -8.5, -5.8 - wingLift * 0.92, -14.8, -2.4 - wingLift * 0.86 + tipLag);
    ctx.bezierCurveTo(-9.5, -0.4 - wristLift * 0.45, -4.0, 0.2, -1.0, 1.0);
    ctx.closePath();
    ctx.fill();

    // 2. Fanned snowy tail feathers
    ctx.fillStyle = "#DCEEFF";
    ctx.beginPath();
    ctx.moveTo(-4.8, 0.4);
    ctx.quadraticCurveTo(-11.2, -0.2, -14.6, 2.2);
    ctx.quadraticCurveTo(-11.8, 3.8, -9.2, 3.2);
    ctx.quadraticCurveTo(-6.8, 3.6, -4.4, 2.2);
    ctx.closePath();
    ctx.fill();

    // 3. Sculpted snowy owl body & rounded head (+X direction)
    ctx.fillStyle = "#F7FBFF";
    ctx.beginPath();
    ctx.moveTo(9.4, -0.6);
    ctx.bezierCurveTo(10.6, -2.6, 8.6, -4.4, 6.2, -3.6);
    ctx.bezierCurveTo(3.2, -3.0, -1.2, -2.4, -5.8, -0.4);
    ctx.bezierCurveTo(-6.6, 1.4, -3.8, 3.2, 0.8, 3.0);
    ctx.bezierCurveTo(4.8, 2.8, 8.2, 1.8, 9.4, -0.6);
    ctx.closePath();
    ctx.fill();

    // Tiny hooked beak & dark owl eye
    ctx.fillStyle = "#203050";
    ctx.beginPath();
    ctx.moveTo(9.4, -1.2);
    ctx.lineTo(11.3, -0.3);
    ctx.lineTo(9.2, 0.4);
    ctx.closePath();
    ctx.fill();

    // 4. Near wing (luminous silver-white with delicate feather tips)
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.moveTo(3.2, -0.6);
    ctx.bezierCurveTo(0.8, -4.2 - wristLift, -7.2, -6.2 - wingLift, -17.2, -1.8 - wingLift + tipLag);
    ctx.bezierCurveTo(-12.2, 0.6 - wingLift * 0.52, -7.4, 1.4 - wristLift * 0.35, -3.2, 1.8);
    ctx.quadraticCurveTo(0.4, 2.0, 3.2, -0.6);
    ctx.closePath();
    ctx.fill();

    // Crisp moonlight rim along leading edge of near wing
    ctx.strokeStyle = "rgba(218, 240, 255, 0.88)";
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.moveTo(3.2, -0.6);
    ctx.bezierCurveTo(0.8, -4.2 - wristLift, -7.2, -6.2 - wingLift, -17.2, -1.8 - wingLift + tipLag);
    ctx.stroke();

    ctx.restore();
  }

  window._WZ_BB_HOUSES.ravenclaw = {
    drawStatic(ctx, M, kit) {
      const { w, h, cx, isWide, crownH, baseH, pillarW, archHW, archTop, archBot, bodyTop, bodyBot } = M;
      const RM = getRavenMetrics(M);
      const unit = isWide ? 1.0 : 0.78;
      const rStone = kit.createStoneTile(ctx, 0x52415603, [-3, 1, 7], "rgba(2, 6, 18, 0.48)", 24);
      const rVelvet = createVelvetTile(ctx, kit);

      try {
        const rRand = kit.makePrng(0x52415645);

        // =====================================================================
        // LAYER 1: TẦNG ĐỈNH — ASTRONOMY TOWER SLATE MASONRY (0 -> crownH)
        // =====================================================================
        kit.drawStoneMasonry(
          ctx, 0, 0, w, crownH,
          [[0, "#0A1428"], [0.50, "#142648"], [1, "#091326"]],
          "rgba(3, 7, 18, 0.54)",
          rStone.pat,
          0.24
        );

        // Crisp cool moonlight cornice gleam along top crown rim
        const topRim = ctx.createLinearGradient(0, 0, w, 0);
        topRim.addColorStop(0, "rgba(176, 218, 255, 0.08)");
        topRim.addColorStop(0.5, "rgba(214, 238, 255, 0.34)");
        topRim.addColorStop(1, "rgba(176, 218, 255, 0.08)");
        ctx.fillStyle = topRim;
        ctx.fillRect(0, 0, w, 2);

        // Warm bronze lantern halos washing across the cool midnight-blue slate walls
        [RM.lanternL, RM.lanternR].forEach(([lx, ly]) => {
          const lwG = ctx.createRadialGradient(lx, ly - 4, 3, lx, ly - 4, Math.max(w * 0.16, 78));
          lwG.addColorStop(0, "rgba(255, 214, 134, 0.28)");
          lwG.addColorStop(0.45, "rgba(116, 178, 252, 0.11)");
          lwG.addColorStop(1, "rgba(10, 22, 52, 0)");
          ctx.fillStyle = lwG;
          ctx.fillRect(0, 0, w, crownH);
        });

        // Recessed Gothic Astronomy Library Niches on wide PC masonry walls
        if (RM.hasNiches) {
          const nicheW = Math.min(44, RM.sideW * 0.34);
          const nicheH = crownH * 0.60;
          const nicheTop = archTop + 12;
          const nicheX = pillarW + RM.sideW * 0.26;
          drawLibraryNiche(ctx, nicheX, nicheTop, nicheW, nicheH);
          drawLibraryNiche(ctx, w - nicheX, nicheTop, nicheW, nicheH);
        }

        // =====================================================================
        // LAYER 2: CENTRAL ASTRONOMY GOTHIC ARCH WINDOW (MILKY WAY & FROZEN LAKE)
        // =====================================================================
        ctx.save();
        kit.clipGothicArch(ctx, cx, archTop, archHW, archBot, 0.48);

        // 2A. Deep cosmic 6-stop night sky
        const skyG = ctx.createLinearGradient(0, archTop, 0, archBot);
        skyG.addColorStop(0, "#01040E");
        skyG.addColorStop(0.20, "#06112C");
        skyG.addColorStop(0.44, "#0E2350");
        skyG.addColorStop(0.68, "#183A76");
        skyG.addColorStop(0.86, "#244F92");
        skyG.addColorStop(1, "#3266AC");
        ctx.fillStyle = skyG;
        ctx.fillRect(RM.archL, archTop, archHW * 2, RM.archH);

        // 2B. Diagonal Milky Way Nebula Band (icy-blue + astral-violet + dark dust rift)
        ctx.save();
        ctx.translate(cx - archHW * 0.06, archTop + RM.archH * 0.36);
        ctx.rotate(-0.28);
        ctx.scale(1, 0.25);
        const mwOuter = ctx.createRadialGradient(0, 0, 8, 0, 0, archHW * 1.24);
        mwOuter.addColorStop(0, "rgba(210, 240, 255, 0.36)");
        mwOuter.addColorStop(0.32, "rgba(134, 178, 250, 0.22)");
        mwOuter.addColorStop(0.64, "rgba(156, 118, 228, 0.14)");
        mwOuter.addColorStop(1, "rgba(10, 20, 48, 0)");
        ctx.fillStyle = mwOuter;
        ctx.beginPath();
        ctx.arc(0, 0, archHW * 1.24, 0, Math.PI * 2);
        ctx.fill();

        const mwCore = ctx.createRadialGradient(-archHW * 0.14, -4, 3, -archHW * 0.14, -4, archHW * 0.68);
        mwCore.addColorStop(0, "rgba(242, 251, 255, 0.30)");
        mwCore.addColorStop(0.50, "rgba(170, 214, 255, 0.14)");
        mwCore.addColorStop(1, "rgba(120, 170, 245, 0)");
        ctx.fillStyle = mwCore;
        ctx.beginPath();
        ctx.arc(-archHW * 0.14, -4, archHW * 0.68, 0, Math.PI * 2);
        ctx.fill();

        const dustRift = ctx.createRadialGradient(archHW * 0.06, 2, 2, archHW * 0.06, 2, archHW * 0.58);
        dustRift.addColorStop(0, "rgba(4, 10, 28, 0.30)");
        dustRift.addColorStop(0.55, "rgba(4, 10, 28, 0.12)");
        dustRift.addColorStop(1, "rgba(4, 10, 28, 0)");
        ctx.fillStyle = dustRift;
        ctx.beginPath();
        ctx.ellipse(archHW * 0.06, 2, archHW * 0.58, archHW * 0.13, 0.04, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Additional feathered Milky Way nebula wisps via shared kit
        kit.drawSoftWisps(ctx, [
          [cx - archHW * 0.28, archTop + RM.archH * 0.42, archHW * 0.46, RM.archH * 0.15, -0.26, 0.88],
          [cx + archHW * 0.14, archTop + RM.archH * 0.24, archHW * 0.40, RM.archH * 0.13, -0.24, 0.78],
        ], "176,222,255", 0.22);
        kit.drawSoftWisps(ctx, [
          [cx - archHW * 0.08, archTop + RM.archH * 0.32, archHW * 0.36, RM.archH * 0.11, -0.28, 0.76],
        ], "166,134,236", 0.15);

        // 2C. 136 Multi-Tier Crisp Stars + 2 Antique-Bronze Connected Constellations
        const starCount = isWide ? 148 : 124;
        for (let i = 0; i < starCount; i++) {
          let sx, sy;
          // Concentrate ~40% of stars along the diagonal Milky Way band
          if (i % 5 < 2) {
            const u = rRand() * 2 - 1;
            const spread = (rRand() - 0.5) * RM.archH * 0.28;
            sx = cx + u * archHW * 0.94;
            sy = archTop + RM.archH * (0.36 - u * 0.18) + spread;
          } else {
            sx = RM.archL + rRand() * (archHW * 2);
            sy = archTop + 4 + rRand() * (RM.archH * 0.68);
          }
          if (sy < archTop + 3 || sy > RM.iceY - 4) continue;
          const sr = i % 16 === 0 ? 1.45 : i % 4 === 0 ? 0.92 : 0.52;
          ctx.fillStyle =
            i % 9 === 0
              ? "rgba(255, 234, 178, 0.92)"
              : i % 5 === 0
              ? "rgba(236, 248, 255, 0.90)"
              : "rgba(180, 216, 255, 0.58)";
          ctx.beginPath();
          ctx.arc(sx, sy, sr, 0, Math.PI * 2);
          ctx.fill();
          if (i % 34 === 0) {
            ctx.strokeStyle = "rgba(234, 248, 255, 0.65)";
            ctx.lineWidth = 0.58;
            ctx.beginPath();
            ctx.moveTo(sx - 3.8, sy);
            ctx.lineTo(sx + 3.8, sy);
            ctx.moveTo(sx, sy - 3.8);
            ctx.lineTo(sx, sy + 3.8);
            ctx.stroke();
          }
        }

        // 2 Antique-Bronze Connected Constellations (left & upper-center sky)
        const constellations = [
          [
            [cx - archHW * 0.56, archTop + RM.archH * 0.34],
            [cx - archHW * 0.38, archTop + RM.archH * 0.24],
            [cx - archHW * 0.21, archTop + RM.archH * 0.33],
            [cx - archHW * 0.31, archTop + RM.archH * 0.46],
            [cx - archHW * 0.49, archTop + RM.archH * 0.42],
          ],
          [
            [cx - archHW * 0.08, archTop + RM.archH * 0.20],
            [cx + archHW * 0.07, archTop + RM.archH * 0.14],
            [cx + archHW * 0.20, archTop + RM.archH * 0.22],
            [cx + archHW * 0.11, archTop + RM.archH * 0.31],
          ],
        ];
        constellations.forEach((pts) => {
          ctx.strokeStyle = "rgba(232, 190, 112, 0.42)";
          ctx.lineWidth = 0.72;
          ctx.beginPath();
          pts.forEach(([px0, py0], idx) => {
            if (idx === 0) ctx.moveTo(px0, py0);
            else ctx.lineTo(px0, py0);
          });
          ctx.stroke();
          pts.forEach(([px0, py0]) => {
            const sg = ctx.createRadialGradient(px0, py0, 0.2, px0, py0, 3.8);
            sg.addColorStop(0, "rgba(255, 248, 216, 0.95)");
            sg.addColorStop(1, "rgba(232, 190, 112, 0)");
            ctx.fillStyle = sg;
            ctx.beginPath();
            ctx.arc(px0, py0, 3.8, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#FFF7DC";
            ctx.beginPath();
            ctx.arc(px0, py0, 1.35, 0, Math.PI * 2);
            ctx.fill();
          });
        });

        // 2D. Luminous Full Silver Moon with Lunar Maria Craters & 3-tier Halo
        const moonHaloR = isWide ? 76 : 54;
        const moonHalo = ctx.createRadialGradient(RM.moonX, RM.moonY, RM.moonR * 0.5, RM.moonX, RM.moonY, moonHaloR);
        moonHalo.addColorStop(0, "rgba(248, 252, 255, 0.86)");
        moonHalo.addColorStop(0.28, "rgba(164, 218, 255, 0.38)");
        moonHalo.addColorStop(0.62, "rgba(88, 150, 238, 0.12)");
        moonHalo.addColorStop(1, "rgba(18, 40, 86, 0)");
        ctx.fillStyle = moonHalo;
        ctx.beginPath();
        ctx.arc(RM.moonX, RM.moonY, moonHaloR, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.beginPath();
        ctx.arc(RM.moonX, RM.moonY, RM.moonR, 0, Math.PI * 2);
        ctx.clip();
        const moonBodyG = ctx.createRadialGradient(
          RM.moonX - RM.moonR * 0.26, RM.moonY - RM.moonR * 0.26, 1.5,
          RM.moonX, RM.moonY, RM.moonR * 1.06
        );
        moonBodyG.addColorStop(0, "#FFFFFF");
        moonBodyG.addColorStop(0.64, "#EDF6FF");
        moonBodyG.addColorStop(0.88, "#C6DCF4");
        moonBodyG.addColorStop(1, "#9BBBE0");
        ctx.fillStyle = moonBodyG;
        ctx.fillRect(RM.moonX - RM.moonR, RM.moonY - RM.moonR, RM.moonR * 2, RM.moonR * 2);

        const mSc = RM.moonR / 19.5;
        [
          [-5.8, -4.4, 5.8, 4.4, -0.3, 0.24],
          [4.8, -6.2, 3.8, 3.0, 0.4, 0.20],
          [6.2, 4.2, 4.6, 3.6, -0.2, 0.22],
          [-2.2, 6.0, 4.2, 2.8, 0.2, 0.16],
          [0.8, -1.2, 3.0, 2.4, 0.1, 0.15],
        ].forEach(([ox, oy, rxm, rym, rot, al]) => {
          ctx.fillStyle = "rgba(120,152,196," + al + ")";
          ctx.beginPath();
          ctx.ellipse(RM.moonX + ox * mSc, RM.moonY + oy * mSc, rxm * mSc, rym * mSc, rot, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.restore();
        ctx.strokeStyle = "rgba(255, 255, 255, 0.74)";
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.arc(RM.moonX, RM.moonY, RM.moonR, 0, Math.PI * 2);
        ctx.stroke();

        // 2E. Moonlit Painterly Night Clouds
        const clSc = Math.min(archHW / 245, isWide ? 0.74 : 0.56);
        const rCloudOpt = {
          topCol: "#305892",
          midCol: "#172E5A",
          botCol: "#0A1530",
          shadeCol: "rgba(4,10,26,0.46)",
          bounceCol: "rgba(170,218,255,0.26)",
          rimCol: "rgba(244,252,255,0.94)",
          glowRgb: "182,228,255",
          glowAlpha: 0.28,
          sunDir: 1,
          litFromBottom: false,
          alpha: 0.84,
        };
        kit.drawPainterlyCloud(ctx, cx - archHW * 0.50, archTop + RM.archH * 0.44, 0.84 * clSc, { ...rCloudOpt, variant: 1 });
        kit.drawPainterlyCloud(ctx, RM.moonX - 16 * unit, RM.moonY + 13 * unit, 0.86 * clSc, { ...rCloudOpt, variant: 0, alpha: 0.82 });
        if (isWide) {
          kit.drawPainterlyCloud(ctx, cx - archHW * 0.04, archTop + RM.archH * 0.28, 0.62 * clSc, { ...rCloudOpt, variant: 2, alpha: 0.66 });
        }

        // 2F. Snow-Capped Scottish Highland Mountains (2 layers with kit.noise)
        const farSteps = 26;
        ctx.fillStyle = "rgba(24, 54, 104, 0.68)";
        ctx.beginPath();
        ctx.moveTo(RM.archL - 4, archBot);
        for (let i = 0; i <= farSteps; i++) {
          const u = i / farSteps;
          const x = (RM.archL - 4) + u * (archHW * 2 + 8);
          const y = archTop + RM.archH * 0.57 + Math.sin(u * Math.PI * 3.1) * (RM.archH * 0.046) + kit.noise(u * 4.4, 1.5) * (RM.archH * 0.036);
          ctx.lineTo(x, y);
        }
        ctx.lineTo(RM.archR + 4, archBot);
        ctx.closePath();
        ctx.fill();

        const midSteps = 28;
        const mtRidge = [];
        for (let i = 0; i <= midSteps; i++) {
          const u = i / midSteps;
          const x = (cx - archHW * 1.04) + u * (archHW * 2.08);
          const valleyDip = Math.exp(-Math.pow((u - 0.48) / 0.26, 2)) * (RM.archH * 0.14);
          const y = archTop + RM.archH * 0.59 + valleyDip + kit.noise(u * 4.6, 5.1) * (RM.archH * 0.048);
          mtRidge.push([x, y]);
        }

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(cx - archHW * 1.04, archBot);
        mtRidge.forEach(([px0, py0]) => ctx.lineTo(px0, py0));
        ctx.lineTo(cx + archHW * 1.04, archBot);
        ctx.closePath();
        const rMtG = ctx.createLinearGradient(0, archTop + RM.archH * 0.54, 0, RM.iceY + 4);
        rMtG.addColorStop(0, "#1C3C74");
        rMtG.addColorStop(0.55, "#0E2148");
        rMtG.addColorStop(1, "#060F24");
        ctx.fillStyle = rMtG;
        ctx.fill();
        ctx.clip();

        // Moonlit right-facing snow slopes & shadowed left gullies
        for (let p = 3; p < midSteps - 3; p += 5) {
          const [pkX, pkY] = mtRidge[p];
          const [rtX, rtY] = mtRidge[Math.min(midSteps, p + 2)];
          const mg = ctx.createLinearGradient(pkX, pkY, rtX, pkY + 28 * unit);
          mg.addColorStop(0, "rgba(232, 246, 255, 0.48)");
          mg.addColorStop(0.55, "rgba(136, 194, 248, 0.20)");
          mg.addColorStop(1, "rgba(18, 40, 86, 0)");
          ctx.fillStyle = mg;
          ctx.beginPath();
          ctx.moveTo(pkX, pkY);
          ctx.lineTo(rtX, rtY);
          ctx.lineTo(rtX - 6 * unit, pkY + 30 * unit);
          ctx.lineTo(pkX - 7 * unit, pkY + 22 * unit);
          ctx.closePath();
          ctx.fill();

          const [lfX, lfY] = mtRidge[Math.max(0, p - 2)];
          ctx.fillStyle = "rgba(4, 10, 26, 0.34)";
          ctx.beginPath();
          ctx.moveTo(pkX, pkY);
          ctx.lineTo(lfX, lfY);
          ctx.lineTo(lfX - 3 * unit, pkY + 28 * unit);
          ctx.lineTo(pkX - 6 * unit, pkY + 22 * unit);
          ctx.closePath();
          ctx.fill();
        }
        kit.applyPattern(ctx, rStone.pat, RM.archL, archTop + RM.archH * 0.50, archHW * 2, RM.archH * 0.42, 0.14);
        ctx.restore();

        // Silver moonlight rim on mountain ridge
        ctx.strokeStyle = "rgba(224, 244, 255, 0.54)";
        ctx.lineWidth = 0.88;
        ctx.beginPath();
        mtRidge.forEach(([px0, py0], idx) => {
          if (idx === 0) ctx.moveTo(px0, py0);
          else ctx.lineTo(px0, py0);
        });
        ctx.stroke();

        // 2G. Snow-Capped Ravenclaw Tower Complex & Miniature Arched Stone Bridge
        // Background hazy towers
        drawSnowGothicSpire(ctx, kit, rStone.pat, unit, {
          x: cx - archHW * 0.44, baseY: RM.iceY - 2, w: 7.5 * unit, h: 25 * unit, roofH: 13 * unit, winRows: 1, haze: 0.34,
        });
        drawSnowGothicSpire(ctx, kit, rStone.pat, unit, {
          x: cx + archHW * 0.39, baseY: RM.iceY - 2, w: 8.2 * unit, h: 29 * unit, roofH: 14 * unit, corbel: true, winRows: 1, haze: 0.30,
        });

        // Miniature Arched Gothic Stone Bridge connecting the two tower clusters
        const brTopY = RM.iceY - RM.archH * 0.11;
        const brL = cx - archHW * 0.58;
        const brR = cx + archHW * 0.56;
        ctx.save();
        const brG = ctx.createLinearGradient(0, brTopY, 0, brTopY + 9);
        brG.addColorStop(0, "#1D3E74");
        brG.addColorStop(1, "#071228");
        ctx.fillStyle = brG;
        ctx.fillRect(brL, brTopY, brR - brL, 3.6);
        ctx.strokeStyle = "rgba(238, 250, 255, 0.82)";
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(brL, brTopY);
        ctx.lineTo(brR, brTopY);
        ctx.stroke();

        const archN = isWide ? 7 : 5;
        const archStep = (brR - brL) / archN;
        for (let ai = 0; ai < archN; ai++) {
          const ax0 = brL + ai * archStep;
          ctx.fillStyle = "#071228";
          ctx.fillRect(ax0, brTopY + 3.6, 2.2, RM.iceY - brTopY);
          ctx.fillStyle = "rgba(136, 194, 250, 0.38)";
          ctx.fillRect(ax0 + 1.5, brTopY + 3.6, 0.7, RM.iceY - brTopY);
          ctx.strokeStyle = "#0E234A";
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(ax0 + 2.2, brTopY + 9.2);
          ctx.quadraticCurveTo(ax0 + archStep * 0.5, brTopY + 2.8, ax0 + archStep, brTopY + 9.2);
          ctx.stroke();
          if (ai > 0 && ai < archN) {
            const lG = ctx.createRadialGradient(ax0 + 1.1, brTopY - 1.6, 0.2, ax0 + 1.1, brTopY - 1.6, 4.6);
            lG.addColorStop(0, "rgba(255, 244, 186, 0.96)");
            lG.addColorStop(0.5, "rgba(255, 190, 82, 0.36)");
            lG.addColorStop(1, "rgba(255, 184, 74, 0)");
            ctx.fillStyle = lG;
            ctx.beginPath();
            ctx.arc(ax0 + 1.1, brTopY - 1.6, 4.6, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#FFF8D0";
            ctx.beginPath();
            ctx.arc(ax0 + 1.1, brTopY - 1.6, 0.75, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();

        // Foreground Ravenclaw Observatory Tower (right flank) & West Spire (left flank)
        // Flanking the center plaque so both silhouettes stand tall & clear!
        drawSnowGothicSpire(ctx, kit, rStone.pat, unit, {
          x: cx + archHW * 0.56, baseY: RM.iceY + 1, w: 14.5 * unit, h: 42 * unit, roofH: 22 * unit,
          corbel: true, bartizans: 2, dormers: true, observatory: true, winRows: 3,
        });
        drawSnowGothicSpire(ctx, kit, rStone.pat, unit, {
          x: cx + archHW * 0.74, baseY: RM.iceY + 2, w: 10.2 * unit, h: 30 * unit, roofH: 15 * unit,
          corbel: true, bartizans: 0, dormers: false, winRows: 2,
        });
        drawSnowGothicSpire(ctx, kit, rStone.pat, unit, {
          x: cx - archHW * 0.58, baseY: RM.iceY + 1, w: 13.0 * unit, h: 37 * unit, roofH: 19 * unit,
          corbel: true, bartizans: -1, dormers: true, winRows: 2,
        });
        drawSnowGothicSpire(ctx, kit, rStone.pat, unit, {
          x: cx - archHW * 0.75, baseY: RM.iceY + 2, w: 9.2 * unit, h: 26 * unit, roofH: 14 * unit,
          corbel: false, bartizans: 0, dormers: false, winRows: 2,
        });

        // Snowy pines hugging the outer lake banks
        [
          [cx - archHW * 0.92, RM.iceY + 2, 0.80 * unit, 1],
          [cx - archHW * 0.80, RM.iceY + 2, 0.66 * unit, 1],
          [cx - archHW * 0.68, RM.iceY + 2, 0.52 * unit, 1],
          [cx + archHW * 0.92, RM.iceY + 2, 0.80 * unit, -1],
          [cx + archHW * 0.81, RM.iceY + 2, 0.64 * unit, -1],
          [cx + archHW * 0.69, RM.iceY + 2, 0.50 * unit, -1],
        ].forEach(([tx0, ty0, tsc, ldir]) => drawSnowyPine(ctx, tx0, ty0, tsc, ldir));

        // Valley silver mist along mountain foot & lake edge
        kit.drawSoftWisps(ctx, [
          [cx - archHW * 0.28, RM.iceY - 2, archHW * 0.54, 12, -0.03, 0.80],
          [cx + archHW * 0.28, RM.iceY - 1, archHW * 0.52, 11, 0.03, 0.78],
        ], "184,228,255", 0.24);

        // 2H. Thin Moonlit Frozen-Lake Reflection Strip at the sill (iceY -> archBot)
        const iceH = Math.max(12, archBot - RM.iceY);
        const iceG = ctx.createLinearGradient(0, RM.iceY, 0, archBot);
        iceG.addColorStop(0, "#0B1E42");
        iceG.addColorStop(0.48, "#183B74");
        iceG.addColorStop(1, "#07132B");
        ctx.fillStyle = iceG;
        ctx.fillRect(RM.archL, RM.iceY, archHW * 2, iceH);

        // Moonlight reflection pool on frozen ice beneath moon
        const moonColX = RM.moonX * 0.82 + cx * 0.18;
        const iceRef = ctx.createRadialGradient(moonColX, RM.iceY + iceH * 0.35, 2, moonColX, RM.iceY + iceH * 0.45, archHW * 0.48);
        iceRef.addColorStop(0, "rgba(236, 248, 255, 0.56)");
        iceRef.addColorStop(0.45, "rgba(136, 196, 252, 0.24)");
        iceRef.addColorStop(1, "rgba(136, 196, 252, 0)");
        ctx.fillStyle = iceRef;
        ctx.fillRect(RM.archL, RM.iceY, archHW * 2, iceH);

        // Subtle reflected warm amber window columns on the left/right frozen lake
        [cx - archHW * 0.58, cx + archHW * 0.56].forEach((rx0) => {
          const wr = ctx.createRadialGradient(rx0, RM.iceY + iceH * 0.4, 1, rx0, RM.iceY + iceH * 0.45, 22 * unit);
          wr.addColorStop(0, "rgba(255, 224, 148, 0.34)");
          wr.addColorStop(1, "rgba(255, 190, 92, 0)");
          ctx.fillStyle = wr;
          ctx.fillRect(rx0 - 22 * unit, RM.iceY, 44 * unit, iceH);
        });

        // Crystalline ice fracture lines & frosted horizontal moonlight shimmers
        ctx.strokeStyle = "rgba(220, 244, 255, 0.24)";
        ctx.lineWidth = 0.65;
        [
          [[cx - archHW * 0.72, RM.iceY + iceH * 0.26], [cx - archHW * 0.48, RM.iceY + iceH * 0.52], [cx - archHW * 0.32, RM.iceY + iceH * 0.38]],
          [[cx + archHW * 0.70, RM.iceY + iceH * 0.24], [cx + archHW * 0.46, RM.iceY + iceH * 0.56], [cx + archHW * 0.28, RM.iceY + iceH * 0.76]],
        ].forEach((pts) => {
          ctx.beginPath();
          pts.forEach(([px0, py0], idx) => {
            if (idx === 0) ctx.moveTo(px0, py0);
            else ctx.lineTo(px0, py0);
          });
          ctx.stroke();
        });
        for (let ri = 0; ri < 8; ri++) {
          const tR = (ri + 0.5) / 8;
          const ry = RM.iceY + 2 + tR * (iceH - 5);
          const rw = (8 + (ri % 3) * 6) * (0.7 + tR * 0.6);
          const rxOff = Math.sin(ri * 2.5) * (archHW * 0.14);
          ctx.strokeStyle = ri % 2 === 0 ? "rgba(238, 250, 255, 0.48)" : "rgba(164, 212, 255, 0.28)";
          ctx.lineWidth = 0.78;
          ctx.beginPath();
          ctx.moveTo(moonColX + rxOff - rw * 0.5, ry);
          ctx.lineTo(moonColX + rxOff + rw * 0.5, ry);
          ctx.stroke();
        }

        // 2I. Subtle Antique-Bronze Astrolabe Meridians & Feathered Moonlight Shafts
        ctx.save();
        ctx.translate(RM.astX, RM.astY);
        ctx.strokeStyle = "rgba(218, 168, 94, 0.22)";
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.arc(0, 0, RM.astR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(0, 0, RM.astR * 0.96, RM.astR * 0.30, -0.22, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(0, 0, RM.astR * 0.38, RM.astR * 0.96, 0.18, 0, Math.PI * 2);
        ctx.stroke();
        for (let k = 0; k < 24; k++) {
          const a = (Math.PI * 2 * k) / 24;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * RM.astR * 0.94, Math.sin(a) * RM.astR * 0.94);
          ctx.lineTo(Math.cos(a) * RM.astR * 1.04, Math.sin(a) * RM.astR * 1.04);
          ctx.stroke();
        }
        ctx.restore();

        // Delicate silver-blue moonlight shafts spilling down across the arch
        kit.drawFeatheredRays(ctx, {
          srcX: RM.moonX,
          srcY: RM.moonY,
          cx: cx,
          w: archHW * 2,
          fy: archBot,
          endY: archBot + 10,
          coreRgb: "238,248,255",
          midRgb: "148,204,255",
          edgeRgb: "74,132,226",
          alpha: 0.19,
          targets: [-0.34, -0.10, 0.14],
          raySpread: 0.20,
          blend: "screen",
        });

        // Miniature Antique-Bronze Astronomy Telescope on right balcony corner (wide mode)
        if (isWide) {
          ctx.save();
          const scX = cx + archHW * 0.84;
          const scY = archBot - 2;
          ctx.translate(scX, scY);
          ctx.scale(0.68, 0.68);
          ctx.strokeStyle = "#142240";
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(0, -13); ctx.lineTo(-8, 1);
          ctx.moveTo(0, -13); ctx.lineTo(1, 1);
          ctx.moveTo(0, -13); ctx.lineTo(8, 1);
          ctx.stroke();
          ctx.save();
          ctx.translate(0, -14.5);
          ctx.rotate(-0.48);
          const tubG = ctx.createLinearGradient(0, -3.2, 0, 3.2);
          tubG.addColorStop(0, "#F4CE82");
          tubG.addColorStop(0.48, "#B8823A");
          tubG.addColorStop(1, "#4E3214");
          ctx.fillStyle = tubG;
          ctx.beginPath();
          ctx.moveTo(-15, -3.1);
          ctx.lineTo(10, -1.5);
          ctx.lineTo(10, 1.5);
          ctx.lineTo(-15, 3.1);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = "#F2CA7A";
          ctx.fillRect(-15.5, -3.6, 2.4, 7.2);
          ctx.fillRect(-5, -2.7, 1.6, 5.4);
          ctx.fillStyle = "#CBEAFF";
          ctx.beginPath();
          ctx.ellipse(-15.5, 0, 1.1, 2.9, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          ctx.restore();
        }

        ctx.restore(); // End Gothic arch window clip

        // =====================================================================
        // LAYER 3: VOUSSOIRS · DOUBLE ASTRAL ROSE TRACERY · BANNERS · LANTERNS
        // =====================================================================
        kit.drawGothicArchVoussoirs(
          ctx, cx, archTop, archHW, archBot, 0.48,
          "#24447A", "#0D1C3B", "rgba(3,7,18,0.84)", "rgba(218,168,94,0.58)"
        );

        kit.drawRoseWindowTracery(
          ctx, cx, archTop, archHW, archBot,
          "#13264C", "rgba(224,176,102,0.68)", "rgba(176,222,255,0.20)"
        );

        // Double antique-bronze & moonlit-silver inner arch bead
        ctx.save();
        traceGothicArch(ctx, cx, archTop, archHW, archBot, 0.48);
        ctx.strokeStyle = "rgba(2, 5, 14, 0.88)";
        ctx.lineWidth = 3.6;
        ctx.stroke();
        ctx.strokeStyle = "rgba(222, 174, 100, 0.82)";
        ctx.lineWidth = 1.4;
        ctx.stroke();

        traceGothicArch(ctx, cx, archTop + 5, archHW - 5, archBot, 0.48);
        ctx.strokeStyle = "rgba(184, 224, 255, 0.34)";
        ctx.lineWidth = 0.78;
        ctx.stroke();
        ctx.restore();

        // Ravenclaw Eagle-Wings Crest Medallion anchored at the arch keystone
        drawApexEagleMedallion(ctx, cx, archTop + (isWide ? 11 : 8.5), isWide ? 10.5 : 8.2);

        // 2 Flanking Ravenclaw Swallowtail Sapphire & Bronze House Banners
        if (RM.hasBanners) {
          const banW = isWide ? Math.min(24, RM.sideW * 0.24) : Math.min(16, RM.sideW * 0.34);
          const banH = isWide ? 64 : 46;
          const banTop = isWide ? 13 : 11;
          const bx = RM.hasNiches ? pillarW + RM.sideW * 0.64 : RM.bannerX;
          kit.drawHouseBanner(ctx, bx, banTop, banW, banH, "#1D4A92", "#0D2452", "#DCA65A", "#E8BE70");
          kit.drawHouseBanner(ctx, w - bx, banTop, banW, banH, "#1D4A92", "#0D2452", "#DCA65A", "#E8BE70");
        }

        // 2 Antique-Bronze Observatory Wall Lanterns flanking the arch
        const lanSc = isWide ? 0.88 : 0.68;
        kit.drawBrassLantern(
          ctx, RM.lanternL[0], RM.lanternL[1], lanSc,
          "#FFFDF0", "rgba(255, 212, 126, 0.65)", "#D8A256"
        );
        kit.drawBrassLantern(
          ctx, RM.lanternR[0], RM.lanternR[1], lanSc,
          "#FFFDF0", "rgba(255, 212, 126, 0.65)", "#D8A256"
        );

        // Subtle crown vignette grounding the stone arch
        const cVig = ctx.createRadialGradient(cx, crownH * 0.45, archHW * 0.4, cx, crownH * 0.5, Math.max(w * 0.62, crownH * 1.1));
        cVig.addColorStop(0, "rgba(0,0,0,0)");
        cVig.addColorStop(0.72, "rgba(4,9,24,0.14)");
        cVig.addColorStop(1, "rgba(2,5,14,0.52)");
        ctx.fillStyle = cVig;
        ctx.fillRect(0, 0, w, crownH);

        // =====================================================================
        // LAYER 4: TẦNG THÂN BẢNG (bodyTop -> bodyBot, DYNAMIC HEIGHT!)
        // =====================================================================
        const boardX = pillarW;
        const boardW = Math.max(10, w - pillarW * 2);
        const boardH = Math.max(10, bodyBot - bodyTop);

        // 4A. Recessed Royal-Sapphire Astronomical Velvet Board
        ctx.save();
        ctx.beginPath();
        ctx.rect(boardX, bodyTop, boardW, boardH);
        ctx.clip();

        const velG = ctx.createLinearGradient(0, bodyTop, 0, bodyBot);
        velG.addColorStop(0, "#07142E");
        velG.addColorStop(0.28, "#0D2047");
        velG.addColorStop(0.72, "#0A1A3B");
        velG.addColorStop(1, "#050E22");
        ctx.fillStyle = velG;
        ctx.fillRect(boardX, bodyTop, boardW, boardH);

        // Procedural PRNG velvet twill weave texture
        if (rVelvet.pat) {
          kit.applyPattern(ctx, rVelvet.pat, boardX, bodyTop, boardW, boardH, 0.34, "overlay");
        }

        // Soft Silver-Moonlight Pool drifting down from the Astronomy Crown arch onto the velvet
        const moonPool = ctx.createRadialGradient(
          cx, bodyTop + 14, 12,
          cx, bodyTop + Math.min(boardH * 0.38, 170), Math.max(boardW * 0.56, 220)
        );
        moonPool.addColorStop(0, "rgba(176, 222, 255, 0.20)");
        moonPool.addColorStop(0.40, "rgba(96, 158, 240, 0.09)");
        moonPool.addColorStop(1, "rgba(7, 20, 46, 0)");
        ctx.fillStyle = moonPool;
        ctx.fillRect(boardX, bodyTop, boardW, Math.min(boardH, 360));

        // Faint antique-bronze star-chart meridians & dust stars along OUTER MARGINS ONLY (calm behind cards!)
        const mPad = isWide ? 10 : 6;
        const mx0 = boardX + mPad;
        const mx1 = boardX + boardW - mPad;
        const my0 = bodyTop + mPad;
        const my1 = bodyBot - mPad;

        ctx.strokeStyle = "rgba(216, 162, 86, 0.22)";
        ctx.lineWidth = 0.85;
        ctx.strokeRect(mx0, my0, mx1 - mx0, my1 - my0);

        ctx.strokeStyle = "rgba(176, 214, 255, 0.11)";
        ctx.lineWidth = 0.65;
        ctx.strokeRect(mx0 + 3.5, my0 + 3.5, Math.max(0, mx1 - mx0 - 7), Math.max(0, my1 - my0 - 7));

        // Subtle astrolabe degree ticks along the left & right velvet perimeter rails
        ctx.strokeStyle = "rgba(216, 162, 86, 0.24)";
        ctx.lineWidth = 0.7;
        for (let ty = my0 + 18; ty < my1 - 14; ty += 26) {
          const tickLen = (Math.floor((ty - my0) / 26) % 2 === 0) ? 5.5 : 3.2;
          ctx.beginPath();
          ctx.moveTo(mx0, ty);
          ctx.lineTo(mx0 + tickLen, ty);
          ctx.moveTo(mx1, ty);
          ctx.lineTo(mx1 - tickLen, ty);
          ctx.stroke();
        }

        // Refined celestial corner arcs & star ornaments at the 4 corners of the velvet field
        const cR = isWide ? 16 : 11;
        [
          [mx0, my0, 0, Math.PI * 0.5],
          [mx1, my0, Math.PI * 0.5, Math.PI],
          [mx1, my1, Math.PI, Math.PI * 1.5],
          [mx0, my1, Math.PI * 1.5, Math.PI * 2],
        ].forEach(([cx0, cy0, sa, ea]) => {
          ctx.strokeStyle = "rgba(222, 174, 98, 0.36)";
          ctx.lineWidth = 0.95;
          ctx.beginPath();
          ctx.arc(cx0, cy0, cR, sa, ea);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(cx0, cy0, cR * 0.64, sa, ea);
          ctx.stroke();
        });

        // Whisper-faint dust stars strictly in the outer 16px margin bands
        const mStarRand = kit.makePrng(0x52415688);
        const mStarCount = Math.min(64, Math.max(18, Math.floor(boardH / 16)));
        for (let i = 0; i < mStarCount; i++) {
          const side = i % 2 === 0 ? 0 : 1;
          const sx = side === 0
            ? boardX + 3 + mStarRand() * (isWide ? 16 : 9)
            : boardX + boardW - 3 - mStarRand() * (isWide ? 16 : 9);
          const sy = bodyTop + 10 + mStarRand() * Math.max(10, boardH - 20);
          ctx.fillStyle = i % 3 === 0 ? "rgba(244, 214, 146, 0.34)" : "rgba(206, 232, 255, 0.28)";
          ctx.beginPath();
          ctx.arc(sx, sy, i % 4 === 0 ? 1.05 : 0.65, 0, Math.PI * 2);
          ctx.fill();
        }

        // Deep 4-sided Inner Ambient Occlusion (AO) Shadow recessing the velvet board
        const topAO = ctx.createLinearGradient(0, bodyTop, 0, bodyTop + 20);
        topAO.addColorStop(0, "rgba(1, 4, 12, 0.86)");
        topAO.addColorStop(0.45, "rgba(2, 6, 18, 0.40)");
        topAO.addColorStop(1, "rgba(2, 6, 18, 0)");
        ctx.fillStyle = topAO;
        ctx.fillRect(boardX, bodyTop, boardW, 20);

        const botAO = ctx.createLinearGradient(0, bodyBot - 16, 0, bodyBot);
        botAO.addColorStop(0, "rgba(2, 6, 18, 0)");
        botAO.addColorStop(1, "rgba(1, 4, 12, 0.78)");
        ctx.fillStyle = botAO;
        ctx.fillRect(boardX, bodyBot - 16, boardW, 16);

        const leftAO = ctx.createLinearGradient(boardX, 0, boardX + 16, 0);
        leftAO.addColorStop(0, "rgba(1, 4, 12, 0.78)");
        leftAO.addColorStop(1, "rgba(1, 4, 12, 0)");
        ctx.fillStyle = leftAO;
        ctx.fillRect(boardX, bodyTop, 16, boardH);

        const rightAO = ctx.createLinearGradient(boardX + boardW - 16, 0, boardX + boardW, 0);
        rightAO.addColorStop(0, "rgba(1, 4, 12, 0)");
        rightAO.addColorStop(1, "rgba(1, 4, 12, 0.78)");
        ctx.fillStyle = rightAO;
        ctx.fillRect(boardX + boardW - 16, bodyTop, 16, boardH);
        ctx.restore();

        // =====================================================================
        // CARVED SAPPHIRE-SLATE & BURNISHED-BRONZE CROWN SILL (archBot..crownH)
        // =====================================================================
        const sillY = archBot - 2;
        const sillH = crownH - sillY + 2;
        ctx.save();
        const sillG = ctx.createLinearGradient(0, sillY, 0, crownH + 2);
        sillG.addColorStop(0, "#244478");
        sillG.addColorStop(0.32, "#13264B");
        sillG.addColorStop(0.80, "#0A1530");
        sillG.addColorStop(1, "#040A1A");
        ctx.fillStyle = sillG;
        ctx.fillRect(0, sillY, w, sillH);
        kit.applyPattern(ctx, rStone.pat, 0, sillY, w, sillH, 0.24);

        // Moonlight top lip + burnished-bronze double astragal molding
        ctx.fillStyle = "rgba(218, 240, 255, 0.42)";
        ctx.fillRect(pillarW, sillY, boardW, 1.0);
        ctx.fillStyle = "rgba(222, 174, 98, 0.80)";
        ctx.fillRect(pillarW, sillY + 1.2, boardW, 1.4);
        ctx.fillStyle = "rgba(216, 162, 86, 0.48)";
        ctx.fillRect(pillarW, crownH - 1.2, boardW, 1.1);
        ctx.restore();

        // =====================================================================
        // 4B. SCULPTED MIDNIGHT-SLATE GOTHIC PILLARS (LEFT & RIGHT, 0..bodyBot)
        // =====================================================================
        [0, w - pillarW].forEach((px0, idx) => {
          const isLeft = idx === 0;
          ctx.save();
          ctx.beginPath();
          ctx.rect(px0, 0, pillarW, bodyBot);
          ctx.clip();

          // Cylindrical midnight-slate pillar shading
          const pG = ctx.createLinearGradient(px0, 0, px0 + pillarW, 0);
          if (isLeft) {
            pG.addColorStop(0, "#070F20");
            pG.addColorStop(0.42, "#132548");
            pG.addColorStop(0.80, "#1E3B6E");
            pG.addColorStop(1, "#2A4E8C");
          } else {
            pG.addColorStop(0, "#2A4E8C");
            pG.addColorStop(0.20, "#1E3B6E");
            pG.addColorStop(0.58, "#132548");
            pG.addColorStop(1, "#070F20");
          }
          ctx.fillStyle = pG;
          ctx.fillRect(px0, 0, pillarW, bodyBot);
          kit.applyPattern(ctx, rStone.pat, px0, 0, pillarW, bodyBot, 0.28);

          // Fluted vertical recess shadow along center of pillar shaft
          if (isWide) {
            ctx.fillStyle = "rgba(2, 6, 16, 0.36)";
            ctx.fillRect(px0 + pillarW * 0.36, bodyTop + 8, pillarW * 0.28, Math.max(0, bodyBot - bodyTop - 22));
          }

          // Double antique-bronze vertical inlays running full shaft height
          const inA = px0 + pillarW * 0.28;
          const inB = px0 + pillarW * 0.72;
          ctx.fillStyle = "rgba(218, 170, 96, 0.56)";
          ctx.fillRect(inA, bodyTop + 6, 1.0, Math.max(0, bodyBot - bodyTop - 16));
          if (isWide) {
            ctx.fillRect(inB - 1.0, bodyTop + 6, 1.0, Math.max(0, bodyBot - bodyTop - 16));
          }

          // Sculpted Gothic Capitals & Base Collars with bronze bands
          const bandYs = [16, crownH - 4, crownH + 5, bodyBot - 12, bodyBot - 3];
          bandYs.forEach((by, bi) => {
            if (by < 0 || by > bodyBot) return;
            ctx.fillStyle = "rgba(2, 6, 16, 0.65)";
            ctx.fillRect(px0, by + 2.0, pillarW, 2.2);
            ctx.fillStyle = bi === 1 || bi === 4 ? "#E4B262" : "rgba(216, 162, 86, 0.74)";
            ctx.fillRect(px0, by, pillarW, 2.0);
            ctx.fillStyle = "rgba(220, 242, 255, 0.34)";
            ctx.fillRect(px0, by - 0.8, pillarW, 0.8);
          });

          // Subtle segmented horizontal masonry joints along tall pillars
          ctx.strokeStyle = "rgba(3, 8, 20, 0.44)";
          ctx.lineWidth = 0.9;
          for (let jy = bodyTop + 44; jy < bodyBot - 18; jy += 46) {
            ctx.beginPath();
            ctx.moveTo(px0, jy);
            ctx.lineTo(px0 + pillarW, jy);
            ctx.stroke();
          }

          // Cool moonlight edge specular highlight on inner face of each pillar
          ctx.fillStyle = "rgba(196, 230, 255, 0.32)";
          ctx.fillRect(isLeft ? px0 + pillarW - 1.5 : px0, 0, 1.5, bodyBot);
          ctx.restore();
        });

        // =====================================================================
        // LAYER 5: TẦNG ĐÁY — POLISHED MIDNIGHT-SAPPHIRE MARBLE PEDESTAL LEDGE
        // =====================================================================
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, bodyBot, w, baseH);
        ctx.clip();

        const pedG = ctx.createLinearGradient(0, bodyBot, 0, h);
        pedG.addColorStop(0, "#1D3A6E");
        pedG.addColorStop(0.16, "#12264D");
        pedG.addColorStop(0.68, "#0A1734");
        pedG.addColorStop(1, "#040A1A");
        ctx.fillStyle = pedG;
        ctx.fillRect(0, bodyBot, w, baseH);

        // Marble veining via stone pattern + subtle moonlight specular sheen
        kit.applyPattern(ctx, rStone.pat, 0, bodyBot, w, baseH, 0.22);

        const pedSheen = ctx.createLinearGradient(0, bodyBot, w, bodyBot);
        pedSheen.addColorStop(0, "rgba(0,0,0,0.30)");
        pedSheen.addColorStop(0.28, "rgba(156, 208, 255, 0.12)");
        pedSheen.addColorStop(0.50, "rgba(232, 246, 255, 0.22)");
        pedSheen.addColorStop(0.72, "rgba(156, 208, 255, 0.12)");
        pedSheen.addColorStop(1, "rgba(0,0,0,0.30)");
        ctx.fillStyle = pedSheen;
        ctx.fillRect(0, bodyBot, w, baseH);

        // Crisp moonlight top lip reflection along pedestal edge
        const lipG = ctx.createLinearGradient(0, 0, w, 0);
        lipG.addColorStop(0, "rgba(176, 218, 255, 0.14)");
        lipG.addColorStop(0.5, "rgba(236, 248, 255, 0.56)");
        lipG.addColorStop(1, "rgba(176, 218, 255, 0.14)");
        ctx.fillStyle = lipG;
        ctx.fillRect(0, bodyBot, w, 1.5);

        // Double burnished-bronze astrolabe inlay lines across the pedestal ledge
        const line1Y = bodyBot + Math.round(baseH * 0.36);
        const line2Y = bodyBot + Math.round(baseH * 0.72);
        const inlayPad = pillarW * 0.6;

        ctx.strokeStyle = "rgba(224, 178, 102, 0.72)";
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.moveTo(inlayPad, line1Y);
        ctx.lineTo(w - inlayPad, line1Y);
        ctx.stroke();

        ctx.strokeStyle = "rgba(216, 162, 86, 0.44)";
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(inlayPad, line2Y);
        ctx.lineTo(w - inlayPad, line2Y);
        ctx.stroke();

        // Astrolabe degree ticks between the double bronze lines
        ctx.strokeStyle = "rgba(222, 176, 100, 0.34)";
        ctx.lineWidth = 0.75;
        const tickStep = isWide ? 24 : 18;
        for (let tx = cx - Math.floor((w * 0.42) / tickStep) * tickStep; tx <= cx + w * 0.42; tx += tickStep) {
          if (Math.abs(tx - cx) < 16) continue;
          ctx.beginPath();
          ctx.moveTo(tx, line1Y + 1.5);
          ctx.lineTo(tx, line2Y - 1.5);
          ctx.stroke();
        }

        // Centered miniature bronze compass-star medallion on pedestal
        const medY = (line1Y + line2Y) * 0.5;
        const medR = Math.max(4.5, (line2Y - line1Y) * 0.62);
        ctx.fillStyle = "#08142E";
        ctx.strokeStyle = "#E6B666";
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(cx, medY, medR, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // 4-point astral star inside pedestal medallion
        ctx.fillStyle = "#F8DE9C";
        ctx.beginPath();
        ctx.moveTo(cx, medY - medR * 0.72);
        ctx.lineTo(cx + medR * 0.22, medY - medR * 0.22);
        ctx.lineTo(cx + medR * 0.72, medY);
        ctx.lineTo(cx + medR * 0.22, medY + medR * 0.22);
        ctx.lineTo(cx, medY + medR * 0.72);
        ctx.lineTo(cx - medR * 0.22, medY + medR * 0.22);
        ctx.lineTo(cx - medR * 0.72, medY);
        ctx.lineTo(cx - medR * 0.22, medY - medR * 0.22);
        ctx.closePath();
        ctx.fill();

        // Pedestal pillar plinth blocks at left & right ends
        [0, w - pillarW].forEach((px0) => {
          ctx.fillStyle = "rgba(4, 10, 24, 0.38)";
          ctx.fillRect(px0, bodyBot, pillarW, baseH);
          ctx.strokeStyle = "rgba(216, 162, 86, 0.46)";
          ctx.lineWidth = 0.9;
          ctx.strokeRect(px0 + 2, bodyBot + 3, pillarW - 4, baseH - 6);
        });
        ctx.restore();

        // =====================================================================
        // LAYER 6: SUBTLE COOL CELESTIAL FILM GRAIN
        // =====================================================================
        kit.applyFilmGrain(ctx, w, h, 0x52415693, 0.030, [-1, 0, 3]);
      } finally {
        kit.release(rStone.tile);
        kit.release(rVelvet.tile);
      }
    },

    drawLive(ctx, M, t, sp) {
      if (!sp) return;
      const { w, cx, isWide, crownH, pillarW, archHW, archTop, archBot } = M;
      const RM = getRavenMetrics(M);
      const unit = isWide ? 1.0 : 0.78;

      // =======================================================================
      // 1. INSIDE ASTRONOMY GOTHIC ARCH WINDOW (CLIPPED)
      // =======================================================================
      ctx.save();
      traceGothicArch(ctx, cx, archTop, archHW, archBot, 0.48);
      ctx.clip();

      // 1A. Slow drifting moonlit night clouds (sp.cloudNight)
      if (sp.cloudNight) {
        ctx.globalCompositeOperation = "source-over";
        for (let i = 0; i < 2; i++) {
          const span = archHW * 2.7;
          const cx0 = (cx - archHW * 1.35) + ((t * (2.6 + i * 1.2) + i * span * 0.48) % span);
          const cy0 = archTop + RM.archH * (0.24 + i * 0.14);
          const cw = (isWide ? 144 : 104) * (1 - i * 0.14);
          const ch = cw * 0.44;
          ctx.globalAlpha = i === 0 ? 0.42 : 0.32;
          ctx.drawImage(sp.cloudNight, cx0 - cw * 0.5, cy0 - ch * 0.5, cw, ch);
        }
      }

      // 1B. Soft breathing moonlight shaft (sp.beamMoon)
      if (sp.beamMoon) {
        const mCycle = (t / 13.0) * Math.PI * 2;
        const mtx = cx + Math.sin(mCycle * 0.5) * (archHW * 0.18);
        const mang = Math.atan2(archBot - RM.moonY, mtx - RM.moonX) - Math.PI * 0.5;
        const mlen = Math.hypot(mtx - RM.moonX, archBot - RM.moonY) + 12;
        const bw = isWide ? 116 : 82;
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        ctx.translate(RM.moonX, RM.moonY);
        ctx.rotate(mang);
        ctx.globalAlpha = 0.22 + 0.16 * (0.5 + 0.5 * Math.sin(mCycle));
        ctx.drawImage(sp.beamMoon, -bw * 0.5, 0, bw, mlen);
        ctx.restore();
      }

      // 1C. Rotating Antique-Bronze Armillary / Celestial Ring at upper apex
      ctx.save();
      ctx.translate(RM.astX, RM.astY);
      ctx.globalCompositeOperation = "screen";
      ctx.save();
      ctx.rotate(t * 0.11);
      ctx.strokeStyle = "rgba(236, 194, 118, 0.26)";
      ctx.lineWidth = 0.85;
      ctx.setLineDash([4, 7]);
      ctx.beginPath();
      ctx.arc(0, 0, RM.astR * 0.86, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // 2 delicate orbiting celestial planets along inclined astrolabe rings
      const orbs = [
        { rx: RM.astR * 0.96, ry: RM.astR * 0.30, tilt: -0.22, spd: 0.32, ph: 0.5, col: "#FFE8AC", r: 1.55 },
        { rx: RM.astR * 0.38, ry: RM.astR * 0.96, tilt: 0.18, spd: -0.24, ph: 2.6, col: "#CBEBFF", r: 1.30 },
      ];
      for (let oi = 0; oi < orbs.length; oi++) {
        const orb = orbs[oi];
        const ang = t * orb.spd + orb.ph;
        const lx = Math.cos(ang) * orb.rx;
        const ly = Math.sin(ang) * orb.ry;
        const ct = Math.cos(orb.tilt);
        const st = Math.sin(orb.tilt);
        const ox = lx * ct - ly * st;
        const oy = lx * st + ly * ct;
        if (sp.silverGlow) {
          ctx.globalAlpha = 0.52;
          ctx.drawImage(sp.silverGlow, ox - 6, oy - 6, 12, 12);
        }
        ctx.globalAlpha = 0.92;
        ctx.fillStyle = orb.col;
        ctx.beginPath();
        ctx.arc(ox, oy, orb.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // 1D. Twinkling Multi-Tier Stars across the Milky Way sky
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      const twCount = isWide ? 18 : 14;
      for (let i = 0; i < twCount; i++) {
        const tw = Math.max(0, Math.sin(t * (1.5 + (i % 4) * 0.55) + i * 2.37));
        if (tw < 0.22) continue;
        const fx = Math.sin(i * 12.9898) * 43758.5453;
        const fy0 = Math.sin(i * 78.233 + 1.3) * 19234.321;
        const u = fx - Math.floor(fx);
        const v = fy0 - Math.floor(fy0);
        const sx = RM.archL + (0.08 + u * 0.84) * (archHW * 2);
        const sy = archTop + (0.08 + v * 0.52) * RM.archH;
        const a = (tw - 0.22) / 0.78;
        ctx.globalAlpha = a * 0.86;
        ctx.fillStyle = i % 3 === 0 ? "#FFF0BC" : "#EAF8FF";
        ctx.beginPath();
        ctx.arc(sx, sy, 0.85 + a * 0.55, 0, Math.PI * 2);
        ctx.fill();
        if (i % 3 === 0) {
          const arm = 2.6 + a * 2.2;
          ctx.strokeStyle = i % 6 === 0 ? "#FFE8A4" : "#DCF4FF";
          ctx.lineWidth = 0.6;
          ctx.beginPath();
          ctx.moveTo(sx - arm, sy);
          ctx.lineTo(sx + arm, sy);
          ctx.moveTo(sx, sy - arm);
          ctx.lineTo(sx, sy + arm);
          ctx.stroke();
        }
      }
      ctx.restore();

      // 1E. Graceful Periodic Shooting Star streaking cleanly across the Milky Way
      if (sp.shootingStar) {
        const shootCycle = 6.8;
        const shootIdx = Math.floor(t / shootCycle);
        const shootT = t % shootCycle;
        if (shootT < 0.88) {
          const p = shootT / 0.88;
          const alt = shootIdx % 2 === 1;
          const x0 = alt ? (cx + archHW * 0.42) : (cx - archHW * 0.56);
          const x1 = alt ? (cx - archHW * 0.48) : (cx + archHW * 0.44);
          const y0 = archTop + RM.archH * (alt ? 0.14 : 0.18);
          const y1 = archTop + RM.archH * (alt ? 0.44 : 0.46);
          const sx1 = x0 + (x1 - x0) * p;
          const sy1 = y0 + (y1 - y0) * p;
          const sAng = Math.atan2(y1 - y0, x1 - x0);
          const sW = (28 + Math.sin(p * Math.PI) * 34) * unit;
          const sH = 12 * unit;

          ctx.save();
          ctx.translate(sx1, sy1);
          ctx.rotate(sAng);
          ctx.globalCompositeOperation = "screen";
          ctx.globalAlpha = Math.sin(p * Math.PI) * 0.94;
          ctx.drawImage(sp.shootingStar, -sW * 0.88, -sH * 0.5, sW, sH);
          ctx.restore();
        }
      }

      // 1F. Snowy Owl (Hedwig-style) gliding majestically across the Milky Way window
      {
        const passDur = 15.5;
        const passTime = t + 4.2; // Visible shortly after opening!
        const passIdx = Math.floor(passTime / passDur);
        const p = (passTime % passDur) / passDur;
        const dir = passIdx % 2 === 0 ? 1 : -1;

        // Starts and finishes cleanly outside the Gothic arch clip (zero pop-in!)
        const margin = archHW + 34;
        const owlX = cx - dir * margin + dir * (margin * 2) * p;
        const baseOwlY = archTop + RM.archH * (passIdx % 2 === 0 ? 0.34 : 0.40);
        const arcY = -Math.sin(p * Math.PI) * (RM.archH * 0.10) + Math.sin(t * 2.2) * 1.4;
        const owlY = baseOwlY + arcY;

        // Natural rhythm: graceful wingbeats alternating with brief soaring glides
        const beatMod = (t * 0.55) % 1;
        const flapPhase = beatMod < 0.72
          ? t * 6.4
          : Math.sin(t * 1.6) * 0.22 + 0.35;
        const slope = -Math.cos(p * Math.PI) * 0.14 * dir;
        const owlSc = (isWide ? 0.78 : 0.62);
        const fade = Math.min(1, Math.min(p * 8, (1 - p) * 8));

        if (fade > 0.02) {
          drawSnowyOwlLive(ctx, sp, owlX, owlY, owlSc, dir, flapPhase, slope, 0.94 * fade);
        }
      }

      // 1G. Gentle Moonlit Snowfall (15 soft snowflakes at 2 depth tiers)
      {
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        const snowN = isWide ? 16 : 12;
        for (let i = 0; i < snowN; i++) {
          const isNear = i >= snowN * 0.55;
          const spd = isNear ? (0.078 + (i % 3) * 0.015) : (0.048 + (i % 4) * 0.011);
          const prog = ((t * spd) + i * 0.137) % 1;
          const baseU = ((i * 0.6180339) % 1);
          const sway = Math.sin(t * (0.85 + (i % 3) * 0.25) + i * 1.9) * (isNear ? 7.5 : 4.0);
          const fx = RM.archL + baseU * (archHW * 2) + sway;
          const fy = archTop + 4 + prog * (RM.archH - 8);
          const fadeY = Math.sin(prog * Math.PI);
          const r = (isNear ? (1.35 + (i % 2) * 0.45) : (0.85 + (i % 2) * 0.25)) * unit;

          ctx.globalAlpha = fadeY * (isNear ? 0.76 : 0.46);
          ctx.fillStyle = isNear ? "#F2FAFF" : "#BCDFFF";
          ctx.beginPath();
          ctx.arc(fx, fy, r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 1H. Shimmering moonlight glints on the frozen-lake reflection strip
      {
        const moonColX = RM.moonX * 0.82 + cx * 0.18;
        const iceH = Math.max(12, archBot - RM.iceY);
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        for (let i = 0; i < 5; i++) {
          const tw = Math.max(0, Math.sin(t * (1.8 + (i % 3) * 0.55) + i * 2.1));
          if (tw < 0.24) continue;
          const gx = moonColX + Math.sin(i * 2.4) * (archHW * 0.16);
          const gy = RM.iceY + 2 + ((i + 0.45) / 5) * (iceH - 4);
          ctx.globalAlpha = tw * 0.58;
          ctx.strokeStyle = "#E8F7FF";
          ctx.lineWidth = 0.85;
          ctx.beginPath();
          ctx.moveTo(gx - 5.5, gy);
          ctx.lineTo(gx + 5.5, gy);
          ctx.stroke();
        }
        ctx.restore();
      }

      ctx.restore(); // End arch window clip

      // =======================================================================
      // 2. OUTSIDE CLIP ON THE CROWN & TOP RIM (WARM LANTERNS + STARLIGHT)
      // =======================================================================
      ctx.save();
      ctx.globalCompositeOperation = "screen";

      // 2A. 2 Warm Breathing Antique-Bronze Observatory Lanterns
      [RM.lanternL, RM.lanternR].forEach(([lx, ly], idx) => {
        const flk = 0.50 + 0.30 * Math.sin(t * 3.4 + idx * 2.1) + 0.20 * Math.sin(t * 7.2 + idx * 1.3);
        if (sp.candleGlow) {
          const sz = (isWide ? 48 : 34) + flk * 12;
          ctx.globalAlpha = 0.42 + flk * 0.28;
          ctx.drawImage(sp.candleGlow, lx - sz * 0.5, (ly - 4) - sz * 0.5, sz, sz);
        }
        if (sp.wzGlintGold) {
          const gsz = (isWide ? 14 : 11) + flk * 4;
          ctx.globalAlpha = 0.36 + flk * 0.32;
          ctx.drawImage(sp.wzGlintGold, lx - gsz * 0.5, (ly - 4) - gsz * 0.5, gsz, gsz);
        }
      });

      // 2B. Subtle silver moonlight aura breathing at the arch keystone crest
      if (sp.silverGlow) {
        const pulse = 0.5 + 0.5 * Math.sin(t * 1.7);
        const cSz = (isWide ? 44 : 32) + pulse * 10;
        ctx.globalAlpha = 0.20 + pulse * 0.16;
        ctx.drawImage(sp.silverGlow, cx - cSz * 0.5, (archTop + 10) - cSz * 0.5, cSz, cSz);
      }

      // 2C. Faint bronze-starlight glints along crown sill & pillar capitals
      if (sp.wzGlintGold) {
        const glintPts = [
          [pillarW * 0.5, crownH - 3],
          [w - pillarW * 0.5, crownH - 3],
          [cx - archHW * 0.82, archBot],
          [cx + archHW * 0.82, archBot],
        ];
        for (let gi = 0; gi < glintPts.length; gi++) {
          const tw = Math.pow(Math.max(0, Math.sin(t * (1.25 + gi * 0.28) + gi * 1.7)), 3);
          if (tw < 0.08) continue;
          const [gx, gy] = glintPts[gi];
          const gsz = (isWide ? 14 : 11) * (0.7 + tw * 0.5);
          ctx.globalAlpha = tw * 0.62;
          ctx.drawImage(sp.wzGlintGold, gx - gsz * 0.5, gy - gsz * 0.5, gsz, gsz);
        }
      }

      ctx.restore();
    },
  };
})();


// --- HARRY POTTER BOUNTY BOARD HOUSE: HUFFLEPUFF ---
/* =========================================================================
   HUFFLEPUFF (light · [data-theme="light"][data-surface="wizard"])
   Bounty Board Ultra Matte Painting & 60fps Live FX
   Visual DNA: Herbology Victorian Conservatory · Honey Sunrise Valley ·
   Dawn Hogwarts · Buckbeak 24-Frame Flight · Honey-Oak & Woven Cork-Linen
   ========================================================================= */
(function () {
  "use strict";

  window._WZ_BB_HOUSES = window._WZ_BB_HOUSES || {};

  // Exact pointed-arch path shared between static painting and 60fps live clip
  function traceArchPath(ctx, acx, topY, halfW, botY, springRatio) {
    const springY = topY + Math.min((botY - topY) * springRatio, halfW * 0.96);
    ctx.beginPath();
    ctx.moveTo(acx - halfW, botY);
    ctx.lineTo(acx - halfW, springY);
    ctx.quadraticCurveTo(acx - halfW, topY + (springY - topY) * 0.24, acx, topY);
    ctx.quadraticCurveTo(acx + halfW, topY + (springY - topY) * 0.24, acx + halfW, springY);
    ctx.lineTo(acx + halfW, botY);
    ctx.closePath();
  }

  // Deterministic anchor coordinates shared identically by drawStatic & drawLive
  function computeHufflepuffAnchors(M) {
    const { w, cx, isWide, crownH, pillarW, archHW, archTop, archBot } = M;
    const archH = Math.max(40, archBot - archTop);
    const unit = isWide
      ? Math.min(1.06, Math.max(0.84, w / 860))
      : Math.min(0.84, Math.max(0.68, w / 420));

    const sunX = cx - archHW * 0.44;
    const sunY = archTop + archH * 0.34;

    const glassX = cx - archHW * 0.56;
    const glassY = archBot - (isWide ? 11 : 8);

    const castleX = cx + archHW * 0.53;
    const castleY = archBot - (isWide ? 16 : 12);

    const archLeft = cx - archHW;
    const sideW = Math.max(0, archLeft - pillarW);

    let lanternOffX;
    let bannerOffX = 0;
    let bannerW = 0;
    let bannerH = 0;
    let lanternSc;

    if (sideW >= 68) {
      // Wide PC / tablet: lantern near arch, Hufflepuff banner in mid-wall, optional herb shelf outer
      lanternOffX = archLeft - Math.min(34, sideW * 0.24);
      bannerOffX = pillarW + sideW * (sideW >= 120 ? 0.52 : 0.40);
      bannerW = Math.min(26, Math.max(16, sideW * 0.16));
      bannerH = Math.min(crownH - 28, isWide ? 66 : 52);
      lanternSc = isWide ? 0.88 : 0.72;
    } else if (sideW >= 34) {
      // Compact mobile: slim banner near pillar + cozy lantern tucked near arch
      bannerOffX = pillarW + Math.max(9, sideW * 0.26);
      bannerW = Math.min(14, Math.max(10, sideW * 0.30));
      bannerH = Math.min(crownH - 26, 48);
      lanternOffX = archLeft - Math.max(10, sideW * 0.27);
      lanternSc = 0.58;
    } else {
      // Very narrow fallback: lantern centered in side wall
      lanternOffX = pillarW + sideW * 0.5;
      lanternSc = 0.52;
    }

    const lanternY = archTop + (isWide ? 36 : 29);

    return {
      archH,
      unit,
      sunX,
      sunY,
      glassX,
      glassY,
      castleX,
      castleY,
      sideW,
      lanternL: [lanternOffX, lanternY],
      lanternR: [w - lanternOffX, lanternY],
      lanternSc,
      bannerOffX,
      bannerW,
      bannerH,
    };
  }

  // Build seamless 96×96 procedural honey-cork & botanical-linen weave tile
  function createHoneyCorkLinenTile(ctx, kit) {
    const sz = 96;
    const cv = document.createElement("canvas");
    cv.width = sz;
    cv.height = sz;
    const tctx = cv.getContext("2d");
    const rand = kit.makePrng(0x485546BB);

    tctx.clearRect(0, 0, sz, sz);

    // Subtle woven botanical linen warp & weft threads
    for (let y = 0; y < sz; y += 4) {
      const lum = (y % 8 === 0) ? "rgba(255, 240, 186, 0.11)" : "rgba(56, 36, 8, 0.10)";
      tctx.fillStyle = lum;
      tctx.fillRect(0, y, sz, 1);
    }
    for (let x = 0; x < sz; x += 4) {
      const lum = (x % 8 === 0) ? "rgba(255, 236, 174, 0.09)" : "rgba(52, 32, 6, 0.09)";
      tctx.fillStyle = lum;
      tctx.fillRect(x, 0, 1, sz);
    }

    // Faint diagonal diamond botanical jacquard micro-motif
    tctx.strokeStyle = "rgba(255, 232, 146, 0.075)";
    tctx.lineWidth = 0.8;
    const step = 24;
    for (let y = 0; y < sz; y += step) {
      for (let x = 0; x < sz; x += step) {
        tctx.beginPath();
        tctx.moveTo(x + step * 0.5, y + 2);
        tctx.lineTo(x + step - 2, y + step * 0.5);
        tctx.lineTo(x + step * 0.5, y + step - 2);
        tctx.lineTo(x + 2, y + step * 0.5);
        tctx.closePath();
        tctx.stroke();
      }
    }

    // Organic fine cork & parchment-fiber speckles (wrapped seamlessly)
    for (let i = 0; i < 240; i++) {
      const fx = rand() * sz;
      const fy = rand() * sz;
      const fw = 1.0 + rand() * 2.4;
      const fh = 0.7 + rand() * 1.4;
      const isDark = rand() < 0.56;
      tctx.fillStyle = isDark
        ? `rgba(62, 38, 8, ${(0.08 + rand() * 0.14).toFixed(3)})`
        : `rgba(255, 242, 188, ${(0.07 + rand() * 0.13).toFixed(3)})`;
      tctx.fillRect(fx, fy, fw, fh);
    }

    // Fine oak/cork fiber streaks
    for (let i = 0; i < 36; i++) {
      const sx = rand() * sz;
      const sy = rand() * sz;
      const len = 5 + rand() * 14;
      tctx.strokeStyle = i % 2 === 0 ? "rgba(74, 46, 10, 0.11)" : "rgba(255, 238, 178, 0.09)";
      tctx.lineWidth = 0.75;
      tctx.beginPath();
      tctx.moveTo(sx, sy);
      tctx.lineTo(sx + len, sy + (rand() - 0.5) * 2.2);
      tctx.stroke();
    }

    return { tile: cv, pat: ctx.createPattern(cv, "repeat") };
  }

  // Golden Sun-Bell Herbology Blossom
  function drawSunBellFlower(ctx, fx0, fy0, fsc, tiltA) {
    ctx.save();
    ctx.translate(fx0, fy0);
    ctx.rotate(tiltA || 0);
    ctx.scale(fsc, fsc);

    const fg = ctx.createRadialGradient(0, 3, 0.6, 0, 3, 9.5);
    fg.addColorStop(0, "rgba(255, 250, 200, 0.76)");
    fg.addColorStop(0.50, "rgba(255, 204, 72, 0.28)");
    fg.addColorStop(1, "rgba(255, 204, 72, 0)");
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.arc(0, 3, 9.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#FFE88A";
    ctx.strokeStyle = "rgba(136, 82, 14, 0.52)";
    ctx.lineWidth = 0.58;
    ctx.beginPath();
    ctx.moveTo(0, -1.4);
    ctx.bezierCurveTo(2.7, -0.4, 3.5, 3.0, 4.1, 5.2);
    ctx.quadraticCurveTo(1.7, 4.1, 0, 5.4);
    ctx.quadraticCurveTo(-1.7, 4.1, -4.1, 5.2);
    ctx.bezierCurveTo(-3.5, 3.0, -2.7, -0.4, 0, -1.4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#FFFDE2";
    ctx.beginPath();
    ctx.arc(0, 4.6, 0.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Organic Herbology Ivy Garland hugging the upper stone arch curve (stays strictly above sill!)
  function drawArchIvyGarland(ctx, cx, archTop, archHW, archBot, side, unit) {
    const archH = archBot - archTop;
    const springY = archTop + Math.min(archH * 0.50, archHW * 0.96);

    // Sample points along outer upper curve of pointed arch from near apex down to spring line
    const p0x = cx + side * (archHW * 0.14);
    const p0y = archTop + 3;
    const ctrlX = cx + side * (archHW * 0.98);
    const ctrlY = archTop + (springY - archTop) * 0.24;
    const p2x = cx + side * (archHW + 3);
    const p2y = Math.min(archBot - 22, springY + 6);

    const qPt = (t) => {
      const it = 1 - t;
      return [
        it * it * p0x + 2 * it * t * ctrlX + t * t * p2x,
        it * it * p0y + 2 * it * t * ctrlY + t * t * p2y,
      ];
    };

    ctx.save();
    // Subtle dark shadow beneath vine stem on sunlit sandstone
    ctx.strokeStyle = "rgba(44, 30, 8, 0.28)";
    ctx.lineWidth = 2.1 * unit;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(p0x + 1.2, p0y + 1.8);
    ctx.quadraticCurveTo(ctrlX + 1.2, ctrlY + 1.8, p2x + 1.2, p2y + 1.8);
    ctx.stroke();

    // Primary woody ivy vine stem + curling companion tendril
    ctx.strokeStyle = "#294D1E";
    ctx.lineWidth = 1.65 * unit;
    ctx.beginPath();
    ctx.moveTo(p0x, p0y);
    ctx.quadraticCurveTo(ctrlX, ctrlY, p2x, p2y);
    ctx.stroke();

    ctx.strokeStyle = "rgba(62, 114, 42, 0.78)";
    ctx.lineWidth = 0.9 * unit;
    ctx.beginPath();
    ctx.moveTo(p0x + side * 4, p0y + 2);
    ctx.quadraticCurveTo(ctrlX + side * 5, ctrlY - 3, p2x - side * 2, p2y - 6);
    ctx.stroke();

    // Layered botanical leaves along the curve (deep moss -> sage -> sunlit chartreuse)
    const leafCount = 11;
    for (let i = 0; i < leafCount; i++) {
      const u = 0.08 + (i / (leafCount - 1)) * 0.86;
      const [lx, ly] = qPt(u);
      const outDir = i % 2 === 0 ? side : -side;
      const leafSc = (0.78 + Math.sin(u * Math.PI) * 0.36) * unit;
      const ang = (side > 0 ? 0.55 : Math.PI - 0.55) + outDir * 0.62 + (i % 3 - 1) * 0.18;

      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(ang);
      ctx.scale(leafSc, leafSc);

      // Leaf drop shadow
      ctx.fillStyle = "rgba(38, 24, 6, 0.22)";
      ctx.beginPath();
      ctx.moveTo(0.8, 1.0);
      ctx.quadraticCurveTo(4.2, -2.0, 8.2, 1.0);
      ctx.quadraticCurveTo(4.2, 4.0, 0.8, 1.0);
      ctx.fill();

      // Botanical leaf blade
      ctx.fillStyle = i % 3 === 0 ? "#8BC24A" : (i % 2 === 0 ? "#4D8936" : "#2D5B22");
      ctx.strokeStyle = "rgba(24, 48, 16, 0.58)";
      ctx.lineWidth = 0.55;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(3.8, -3.2, 8.0, 0);
      ctx.quadraticCurveTo(3.8, 3.2, 0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Sunlit central leaf vein
      ctx.strokeStyle = "rgba(232, 246, 174, 0.48)";
      ctx.lineWidth = 0.45;
      ctx.beginPath();
      ctx.moveTo(1.0, 0);
      ctx.lineTo(6.4, 0);
      ctx.stroke();
      ctx.restore();

      // Tiny luminous Golden Sun-Bell blossoms perched at 3 rhythmic spots along each curve
      if (i === 2 || i === 6 || i === 9) {
        drawSunBellFlower(ctx, lx + side * 2.2 * unit, ly + 2.0 * unit, 0.72 * unit, side * 0.26);
      }
    }
    ctx.restore();
  }

  // Sculpted Hufflepuff Cup & Sun-Crest Keystone at Arch Apex
  function drawHufflepuffApexKeystone(ctx, acx, topY, rad) {
    const cy = topY + rad * 0.95;
    ctx.save();
    ctx.translate(acx, cy);

    // Stone keystone housing carved into the arch peak
    ctx.fillStyle = "rgba(44, 30, 8, 0.36)";
    ctx.beginPath();
    ctx.arc(0, 1.5, rad + 2.2, 0, Math.PI * 2);
    ctx.fill();

    const kG = ctx.createRadialGradient(-rad * 0.25, -rad * 0.3, 1, 0, 0, rad + 1.5);
    kG.addColorStop(0, "#3D3120");
    kG.addColorStop(0.70, "#211A11");
    kG.addColorStop(1, "#120E08");
    ctx.fillStyle = kG;
    ctx.strokeStyle = "#ECC048";
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.arc(0, 0, rad, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = "rgba(255, 242, 178, 0.45)";
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.arc(0, 0, rad * 0.78, 0, Math.PI * 2);
    ctx.stroke();

    // Embossed Hufflepuff Cup emblem
    ctx.scale(rad / 15, rad / 15);
    ctx.fillStyle = "#F5CC58";
    ctx.strokeStyle = "#F5CC58";
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(-4.8, -5.0);
    ctx.lineTo(4.8, -5.0);
    ctx.quadraticCurveTo(4.2, 1.5, 0, 2.4);
    ctx.quadraticCurveTo(-4.2, 1.5, -4.8, -5.0);
    ctx.closePath();
    ctx.fill();
    // Cup twin handles
    ctx.beginPath();
    ctx.arc(-4.6, -2.5, 2.1, Math.PI * 0.5, Math.PI * 1.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(4.6, -2.5, 2.1, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.stroke();
    // Stem & pedestal foot
    ctx.beginPath();
    ctx.moveTo(0, 2.4);
    ctx.lineTo(0, 6.0);
    ctx.moveTo(-3.4, 6.2);
    ctx.lineTo(3.4, 6.2);
    ctx.stroke();
    ctx.restore();
  }

  // Mini Herbology Wall Shelf with Terracotta Fern & Amber Potion Jar (PC wide flanking walls)
  function drawHerbologyWallShelf(ctx, sx, sy, side, unit) {
    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(unit, unit);

    // Wall shadow under wooden shelf
    ctx.fillStyle = "rgba(56, 38, 10, 0.30)";
    ctx.fillRect(-20, 3, 40, 5);

    // Carved honey-oak shelf plank + iron brackets
    const plG = ctx.createLinearGradient(0, 0, 0, 5);
    plG.addColorStop(0, "#B8883C");
    plG.addColorStop(0.5, "#8A6024");
    plG.addColorStop(1, "#583A12");
    ctx.fillStyle = plG;
    ctx.fillRect(-20, 0, 40, 4.4);
    ctx.fillStyle = "rgba(255, 240, 178, 0.52)";
    ctx.fillRect(-20, 0, 40, 1.0);

    ctx.strokeStyle = "#2C2214";
    ctx.lineWidth = 1.4;
    [-14, 14].forEach((bx) => {
      ctx.beginPath();
      ctx.moveTo(bx, 4.4);
      ctx.lineTo(bx, 11.5);
      ctx.moveTo(bx, 9.5);
      ctx.quadraticCurveTo(bx - Math.sign(bx) * 4, 4.4, bx - Math.sign(bx) * 6, 4.4);
      ctx.stroke();
    });

    // Potted Mandrake / Herbology Fern (positioned toward outer side)
    const potX = -side * 7;
    for (let k = -2; k <= 2; k++) {
      const ang = k * 0.30;
      const fh = 13 + (2 - Math.abs(k)) * 3.5;
      ctx.fillStyle = k % 2 === 0 ? "#4D8A38" : "#2D5B22";
      ctx.beginPath();
      ctx.moveTo(potX, -7);
      ctx.quadraticCurveTo(potX + Math.sin(ang) * fh * 0.6 - 2, -7 - fh * 0.58, potX + Math.sin(ang) * fh, -7 - fh);
      ctx.quadraticCurveTo(potX + Math.sin(ang) * fh * 0.6 + 2, -7 - fh * 0.58, potX, -7);
      ctx.fill();
    }
    const potG = ctx.createLinearGradient(potX - 6, 0, potX + 6, 0);
    potG.addColorStop(0, "#8E4822");
    potG.addColorStop(0.45, "#CA723E");
    potG.addColorStop(1, "#743818");
    ctx.fillStyle = potG;
    ctx.beginPath();
    ctx.moveTo(potX - 4.2, 0);
    ctx.lineTo(potX - 5.6, -8.5);
    ctx.lineTo(potX + 5.6, -8.5);
    ctx.lineTo(potX + 4.2, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#D47A46";
    ctx.fillRect(potX - 6.2, -10.4, 12.4, 2.2);

    // Golden honey-elixir apothecary bottle beside the pot
    const jarX = side * 9;
    ctx.fillStyle = "rgba(255, 224, 108, 0.72)";
    ctx.strokeStyle = "#483212";
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    if (typeof ctx.roundRect === "function") {
      ctx.roundRect(jarX - 3.6, -10.5, 7.2, 10.5, 2.2);
    } else {
      ctx.rect(jarX - 3.6, -10.5, 7.2, 10.5);
    }
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#8C5828";
    ctx.fillRect(jarX - 2.0, -13.0, 4.0, 2.6);
    ctx.fillStyle = "rgba(255, 255, 240, 0.72)";
    ctx.fillRect(jarX - 2.2, -9.0, 1.3, 6.2);

    ctx.restore();
  }

  window._WZ_BB_HOUSES.hufflepuff = {
    drawStatic(ctx, M, kit) {
      const { w, h, cx, isWide, crownH, baseH, pillarW, archHW, archTop, archBot, bodyTop, bodyBot } = M;
      const A = computeHufflepuffAnchors(M);
      const { archH, unit, sunX, sunY, glassX, glassY, castleX, castleY, sideW } = A;

      const hStone = kit.createStoneTile(ctx, 0x48554646, [14, 8, -8], "rgba(128, 96, 36, 0.28)", 22);
      const boardTex = createHoneyCorkLinenTile(ctx, kit);

      try {
        // =====================================================================
        // 1. TẦNG ĐỈNH — HERBOLOGY GREENHOUSE & HONEY SUNRISE CROWN (0 -> crownH)
        // =====================================================================
        kit.drawStoneMasonry(
          ctx, 0, 0, w, crownH + 4,
          [[0, "#DFC884"], [0.48, "#EFE0A8"], [1, "#CEAF62"]],
          "rgba(136, 98, 32, 0.28)",
          hStone.pat,
          0.20
        );

        // Warm sunlit honey-gold bounce glow radiating from conservatory arch onto masonry
        const wallBounce = ctx.createRadialGradient(
          cx, archTop + archH * 0.46, archHW * 0.42,
          cx, archTop + archH * 0.50, Math.max(w * 0.62, archHW * 1.9)
        );
        wallBounce.addColorStop(0, "rgba(255, 248, 204, 0.40)");
        wallBounce.addColorStop(0.55, "rgba(246, 214, 120, 0.16)");
        wallBounce.addColorStop(1, "rgba(226, 186, 102, 0)");
        ctx.fillStyle = wallBounce;
        ctx.fillRect(0, 0, w, crownH);

        // Upper carved honey-oak greenhouse cornice trim along top edge
        const cornG = ctx.createLinearGradient(0, 0, 0, 7);
        cornG.addColorStop(0, "#6E4E1B");
        cornG.addColorStop(0.45, "#A67C32");
        cornG.addColorStop(1, "#543A12");
        ctx.fillStyle = cornG;
        ctx.fillRect(0, 0, w, 6.5);
        ctx.fillStyle = "rgba(255, 240, 174, 0.58)";
        ctx.fillRect(0, 1.0, w, 1.1);
        ctx.fillStyle = "rgba(56, 36, 8, 0.30)";
        ctx.fillRect(0, 6.5, w, 2.5);

        // ---------------------------------------------------------------------
        // 1A. CENTRAL CONSERVATORY GLASS ARCH WINDOW (Clipped Diorama)
        // ---------------------------------------------------------------------
        ctx.save();
        kit.clipGothicArch(ctx, cx, archTop, archHW, archBot, 0.50);

        // 6-stop Honey Sunrise Sky (100% matching Hufflepuff 3D Cabinet DNA)
        const skyG = ctx.createLinearGradient(0, archTop, 0, archBot);
        skyG.addColorStop(0, "#326592");
        skyG.addColorStop(0.20, "#6DA4B4");
        skyG.addColorStop(0.44, "#D2C992");
        skyG.addColorStop(0.68, "#F4C86A");
        skyG.addColorStop(0.86, "#FCE29C");
        skyG.addColorStop(1, "#FFF2C2");
        ctx.fillStyle = skyG;
        ctx.fillRect(cx - archHW, archTop, archHW * 2, archH);

        // Morning Sun Radial Apricot-Gold Halo + Soft Luminous Sun Disc
        const sunHalo = ctx.createRadialGradient(
          sunX, sunY, 3,
          sunX, sunY, Math.max(archHW * 1.16, 160)
        );
        sunHalo.addColorStop(0, "rgba(255, 255, 244, 0.98)");
        sunHalo.addColorStop(0.18, "rgba(255, 238, 162, 0.68)");
        sunHalo.addColorStop(0.48, "rgba(248, 196, 82, 0.25)");
        sunHalo.addColorStop(1, "rgba(248, 196, 82, 0)");
        ctx.fillStyle = sunHalo;
        ctx.fillRect(cx - archHW, archTop, archHW * 2, archH);

        ctx.fillStyle = "rgba(255, 254, 240, 0.92)";
        ctx.beginPath();
        ctx.arc(sunX, sunY, (isWide ? 8.2 : 6.4) * unit, 0, Math.PI * 2);
        ctx.fill();

        // High-altitude sunlit dawn wisps
        kit.drawSoftWisps(ctx, [
          [cx - archHW * 0.22, archTop + archH * 0.16, archHW * 0.44, 5.2, -0.04, 0.80],
          [cx + archHW * 0.28, archTop + archH * 0.15, archHW * 0.40, 4.8, 0.03, 0.76],
        ], "255,252,232", 0.34);

        // Backlit Watercolor Morning Cumulus Clouds
        const clSc = Math.min(archHW / 245, 0.82);
        const clOpt = {
          topCol: "#FFFDF6", midCol: "#FCF2D4", botCol: "#D8B67C",
          shadeCol: "rgba(146,108,58,0.22)", bounceCol: "rgba(255,244,196,0.42)",
          rimCol: "rgba(255,254,246,0.96)", glowRgb: "255,238,166", glowAlpha: 0.36,
          sunDir: -1, litFromBottom: false, alpha: 0.90,
        };
        kit.drawPainterlyCloud(ctx, cx + archHW * 0.44, archTop + archH * 0.26, 0.92 * clSc, { ...clOpt, variant: 0 });
        kit.drawPainterlyCloud(ctx, cx - archHW * 0.46, archTop + archH * 0.24, 0.74 * clSc, { ...clOpt, variant: 1, sunDir: 1 });
        if (isWide) {
          kit.drawPainterlyCloud(ctx, cx + archHW * 0.04, archTop + archH * 0.19, 0.62 * clSc, { ...clOpt, variant: 2, alpha: 0.78 });
        }

        // Far Misty Scottish Highland Ridge (multi-frequency noise)
        const farMtG = ctx.createLinearGradient(0, archTop + archH * 0.48, 0, archBot);
        farMtG.addColorStop(0, "rgba(108, 144, 136, 0.70)");
        farMtG.addColorStop(0.55, "rgba(154, 178, 146, 0.56)");
        farMtG.addColorStop(1, "rgba(202, 208, 158, 0.38)");
        ctx.fillStyle = farMtG;
        ctx.beginPath();
        ctx.moveTo(cx - archHW - 4, archBot);
        const farPts = [];
        for (let x = cx - archHW - 4; x <= cx + archHW + 4; x += 6) {
          const u = (x - (cx - archHW)) / (archHW * 2);
          const baseY = archTop + archH * (0.60 - Math.sin(u * Math.PI) * 0.06 - Math.sin(u * Math.PI * 2.5 + 0.5) * 0.045);
          const ry = baseY + kit.noise(u * 1.6, 2.3) * 6.5 * unit;
          farPts.push([x, ry]);
          ctx.lineTo(x, ry);
        }
        ctx.lineTo(cx + archHW + 4, archBot);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = "rgba(255, 250, 212, 0.48)";
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        farPts.forEach(([x, ry], idx) => {
          if (idx === 0) ctx.moveTo(x, ry); else ctx.lineTo(x, ry);
        });
        ctx.stroke();

        // Dawn Hogwarts Castle Silhouette perched on Eastern Crag (above & right of plaque)
        ctx.save();
        ctx.translate(castleX, castleY);
        const hcSc = (isWide ? 0.52 : 0.40) * unit;
        ctx.scale(hcSc, hcSc);

        const drawDawnSpire = (x, bY, tw, th, rH, corbel, wins) => {
          const tY = bY - th;
          const shG = ctx.createLinearGradient(x - tw * 0.5, 0, x + tw * 0.5, 0);
          shG.addColorStop(0, "#F2DC9C");
          shG.addColorStop(0.35, "#8EA07B");
          shG.addColorStop(0.88, "#4A6256");
          shG.addColorStop(1, "#5C756A");
          ctx.fillStyle = shG;
          ctx.beginPath();
          ctx.moveTo(x - tw * 0.54, bY);
          ctx.lineTo(x - tw * 0.48, tY);
          ctx.lineTo(x + tw * 0.48, tY);
          ctx.lineTo(x + tw * 0.54, bY);
          ctx.closePath();
          ctx.fill();

          if (wins > 0) {
            ctx.fillStyle = "rgba(255, 246, 194, 0.74)";
            for (let wi = 0; wi < wins; wi++) {
              const wy = tY + 7 + wi * 9;
              if (wy < bY - 5) ctx.fillRect(x - 1.1, wy, 2.2, 4.0);
            }
          }
          const rB = corbel ? tY - 3.6 : tY;
          if (corbel) {
            ctx.fillStyle = "#6F826A";
            ctx.fillRect(x - tw * 0.60, rB, tw * 1.20, 3.8);
          }
          const rHW = tw * (corbel ? 0.68 : 0.62);
          ctx.fillStyle = "#4E665A";
          ctx.beginPath();
          ctx.moveTo(x - rHW, rB + 0.8);
          ctx.quadraticCurveTo(x - rHW * 0.40, rB - rH * 0.34, x, rB - rH);
          ctx.quadraticCurveTo(x + rHW * 0.40, rB - rH * 0.34, x + rHW, rB + 0.8);
          ctx.closePath();
          ctx.fill();

          ctx.strokeStyle = "rgba(255, 250, 214, 0.82)";
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.moveTo(x - rHW, rB + 0.6);
          ctx.quadraticCurveTo(x - rHW * 0.40, rB - rH * 0.34, x, rB - rH);
          ctx.lineTo(x, rB - rH - 5);
          ctx.stroke();
        };

        // Crag & Viaduct arches
        ctx.fillStyle = "rgba(74, 96, 78, 0.82)";
        ctx.beginPath();
        ctx.moveTo(-64, 20);
        ctx.lineTo(-42, -2);
        ctx.lineTo(0, -8);
        ctx.lineTo(40, -2);
        ctx.lineTo(62, 20);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = "rgba(92, 110, 88, 0.66)";
        ctx.fillRect(-96, 0, 52, 3.2);
        for (let bi = 0; bi < 4; bi++) {
          const bx0 = -92 + bi * 12.5;
          ctx.fillRect(bx0, 3.2, 2.2, 16);
        }
        // Great Hall + Main Spires
        ctx.fillStyle = "#6B8068";
        ctx.fillRect(-48, -20, 32, 18);
        ctx.fillStyle = "#DEC98C";
        ctx.fillRect(-48, -20, 10, 18);
        ctx.fillStyle = "#4B6258";
        ctx.beginPath();
        ctx.moveTo(-50, -20);
        ctx.quadraticCurveTo(-32, -31, -14, -20);
        ctx.closePath();
        ctx.fill();
        drawDawnSpire(-10, -5, 16, 56, 28, true, 3);
        drawDawnSpire(9, -4, 12, 44, 22, true, 2);
        drawDawnSpire(27, -2, 11, 34, 17, false, 1);
        drawDawnSpire(41, 2, 8.5, 24, 13, false, 1);
        ctx.restore();

        // Warm morning mist band drifting across valley
        kit.drawSoftWisps(ctx, [
          [cx, archTop + archH * 0.68, archHW * 0.96, 13, 0, 0.90],
        ], "255,244,196", 0.38);

        // Mid Rolling Sunlit Olive-Emerald Scottish Hills
        const midHillG = ctx.createLinearGradient(0, archTop + archH * 0.62, 0, archBot);
        midHillG.addColorStop(0, "#8EB060");
        midHillG.addColorStop(0.55, "#5D8648");
        midHillG.addColorStop(1, "#395A30");
        ctx.fillStyle = midHillG;
        ctx.beginPath();
        ctx.moveTo(cx - archHW - 4, archBot);
        ctx.lineTo(cx - archHW - 4, archTop + archH * 0.72);
        ctx.quadraticCurveTo(cx - archHW * 0.42, archTop + archH * 0.62, cx + archHW * 0.04, archTop + archH * 0.73);
        ctx.quadraticCurveTo(cx + archHW * 0.52, archTop + archH * 0.64, cx + archHW + 4, archTop + archH * 0.72);
        ctx.lineTo(cx + archHW + 4, archBot);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = "rgba(255, 248, 188, 0.60)";
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(cx - archHW, archTop + archH * 0.72);
        ctx.quadraticCurveTo(cx - archHW * 0.42, archTop + archH * 0.62, cx + archHW * 0.04, archTop + archH * 0.73);
        ctx.stroke();

        // Victorian Herbology Glasshouse Conservatory on the left sunlit hill!
        ctx.save();
        ctx.translate(glassX, glassY);
        const ghSc = (isWide ? 0.74 : 0.56) * unit;
        ctx.scale(ghSc, ghSc);

        ctx.save();
        ctx.globalCompositeOperation = "screen";
        const ghGlow = ctx.createRadialGradient(0, -14, 2, 0, -14, 34);
        ghGlow.addColorStop(0, "rgba(255, 252, 216, 0.66)");
        ghGlow.addColorStop(0.52, "rgba(246, 214, 116, 0.24)");
        ghGlow.addColorStop(1, "rgba(246, 214, 116, 0)");
        ctx.fillStyle = ghGlow;
        ctx.beginPath();
        ctx.arc(0, -14, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        const drawWing = (wx0, ww, wh) => {
          const wg = ctx.createLinearGradient(wx0, -wh - 5, wx0, 0);
          wg.addColorStop(0, "rgba(255, 253, 234, 0.92)");
          wg.addColorStop(0.50, "rgba(218, 240, 198, 0.78)");
          wg.addColorStop(1, "rgba(128, 168, 112, 0.84)");
          ctx.fillStyle = wg;
          ctx.strokeStyle = "#31422C";
          ctx.lineWidth = 0.95;
          ctx.beginPath();
          ctx.moveTo(wx0 - ww * 0.5, 0);
          ctx.lineTo(wx0 - ww * 0.5, -wh * 0.56);
          ctx.quadraticCurveTo(wx0, -wh - 5.0, wx0 + ww * 0.5, -wh * 0.56);
          ctx.lineTo(wx0 + ww * 0.5, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = "rgba(62, 118, 46, 0.34)";
          ctx.beginPath();
          ctx.arc(wx0 - 2.2, -3.0, 4.2, Math.PI, 0);
          ctx.arc(wx0 + 2.8, -2.5, 3.6, Math.PI, 0);
          ctx.fill();
          ctx.fillStyle = "rgba(255, 232, 126, 0.52)";
          ctx.beginPath();
          ctx.arc(wx0, -wh * 0.50, 2.0, 0, Math.PI * 2);
          ctx.fill();
        };
        drawWing(-21, 22, 13);
        drawWing(21, 22, 13);

        // Central Kew-Gardens Conservatory Dome
        const domeG = ctx.createLinearGradient(-15, -29, 15, 0);
        domeG.addColorStop(0, "rgba(255, 254, 242, 0.95)");
        domeG.addColorStop(0.45, "rgba(228, 244, 204, 0.84)");
        domeG.addColorStop(1, "rgba(122, 162, 112, 0.86)");
        ctx.fillStyle = domeG;
        ctx.strokeStyle = "#2C3B28";
        ctx.lineWidth = 1.05;
        ctx.beginPath();
        ctx.moveTo(-15, 0);
        ctx.lineTo(-15, -13);
        ctx.bezierCurveTo(-15, -25.5, -6, -29.5, 0, -31.5);
        ctx.bezierCurveTo(6, -29.5, 15, -25.5, 15, -13);
        ctx.lineTo(15, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        const innerP = ctx.createRadialGradient(0, -6.5, 1, 0, -6.5, 11.5);
        innerP.addColorStop(0, "rgba(255, 238, 136, 0.68)");
        innerP.addColorStop(0.55, "rgba(116, 174, 76, 0.34)");
        innerP.addColorStop(1, "rgba(56, 108, 42, 0.24)");
        ctx.fillStyle = innerP;
        ctx.beginPath();
        ctx.arc(0, -6, 11.5, Math.PI, 0);
        ctx.fill();

        ctx.strokeStyle = "rgba(40, 54, 36, 0.56)";
        ctx.lineWidth = 0.72;
        [-7.5, 0, 7.5].forEach((ox) => {
          ctx.beginPath();
          ctx.moveTo(0, -31.0);
          ctx.quadraticCurveTo(ox * 1.32, -16, ox, 0);
          ctx.stroke();
        });
        ctx.beginPath();
        ctx.moveTo(-15, -13);
        ctx.lineTo(15, -13);
        ctx.stroke();

        ctx.strokeStyle = "rgba(255, 255, 248, 0.88)";
        ctx.lineWidth = 1.35;
        ctx.beginPath();
        ctx.moveTo(-10.8, -14.8);
        ctx.quadraticCurveTo(-8.6, -23.0, -3.0, -27.5);
        ctx.stroke();

        ctx.strokeStyle = "#5C4822";
        ctx.lineWidth = 1.05;
        ctx.beginPath();
        ctx.moveTo(0, -31.5);
        ctx.lineTo(0, -36.5);
        ctx.stroke();
        ctx.fillStyle = "#E8BA46";
        ctx.beginPath();
        ctx.arc(0, -32.2, 1.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#625438";
        ctx.fillRect(-34, -2.2, 68, 4.2);
        ctx.restore();

        // Foreground Moss-Emerald Foliage Hills flanking left/right
        const foreHillG = ctx.createLinearGradient(0, archTop + archH * 0.78, 0, archBot);
        foreHillG.addColorStop(0, "#4F7A3A");
        foreHillG.addColorStop(0.55, "#345728");
        foreHillG.addColorStop(1, "#20381A");
        ctx.fillStyle = foreHillG;
        ctx.beginPath();
        ctx.moveTo(cx - archHW - 4, archBot);
        ctx.lineTo(cx - archHW - 4, archTop + archH * 0.82);
        ctx.quadraticCurveTo(cx - archHW * 0.25, archTop + archH * 0.76, cx + archHW * 0.24, archTop + archH * 0.85);
        ctx.quadraticCurveTo(cx + archHW * 0.72, archTop + archH * 0.78, cx + archHW + 4, archTop + archH * 0.83);
        ctx.lineTo(cx + archHW + 4, archBot);
        ctx.closePath();
        ctx.fill();

        // Victorian Conservatory Wrought-Iron Glass Mullions & Botanical Fan Tracery
        kit.drawRoseWindowTracery(
          ctx, cx, archTop, archHW, archBot,
          "rgba(52, 40, 20, 0.42)",
          "rgba(255, 242, 184, 0.34)",
          "rgba(255, 244, 192, 0.14)"
        );

        ctx.strokeStyle = "rgba(44, 34, 18, 0.36)";
        ctx.lineWidth = 1.25;
        [-0.64, -0.32, 0.32, 0.64].forEach((f) => {
          ctx.beginPath();
          ctx.moveTo(cx, archTop + 2);
          ctx.quadraticCurveTo(cx + archHW * f * 1.08, archTop + archH * 0.44, cx + archHW * f, archBot);
          ctx.stroke();
        });
        [0.36, 0.68].forEach((ry) => {
          ctx.beginPath();
          ctx.moveTo(cx - archHW, archTop + archH * ry);
          ctx.quadraticCurveTo(cx, archTop + archH * (ry - 0.065), cx + archHW, archTop + archH * ry);
          ctx.stroke();
        });

        // Subtle glass pane specular sheen
        const glassSheen = ctx.createLinearGradient(cx - archHW, archTop, cx + archHW * 0.4, archBot);
        glassSheen.addColorStop(0, "rgba(255, 255, 244, 0.16)");
        glassSheen.addColorStop(0.32, "rgba(255, 246, 208, 0.04)");
        glassSheen.addColorStop(0.52, "rgba(255, 255, 244, 0.10)");
        glassSheen.addColorStop(1, "rgba(255, 240, 180, 0)");
        ctx.fillStyle = glassSheen;
        ctx.fillRect(cx - archHW, archTop, archHW * 2, archH);

        // Terracotta Herbology Pots tucked cleanly at far left/right corners of the sill (well outside plaque)
        [-1, 1].forEach((side) => {
          const bx0 = cx + side * archHW * 0.82;
          const by0 = archBot - 6;
          ctx.save();
          ctx.translate(bx0, by0);
          for (let k = -2; k <= 2; k++) {
            const ang = k * 0.28 - side * 0.20;
            const fh0 = (11 + (2 - Math.abs(k)) * 3.0) * unit;
            ctx.fillStyle = k % 2 === 0 ? "#538B3C" : "#346028";
            ctx.beginPath();
            ctx.moveTo(0, -3 * unit);
            ctx.quadraticCurveTo(Math.sin(ang) * fh0 * 0.6 - 2.0, -fh0 * 0.58 - 3 * unit, Math.sin(ang) * fh0, -fh0 - 3 * unit);
            ctx.quadraticCurveTo(Math.sin(ang) * fh0 * 0.6 + 2.0, -fh0 * 0.58 - 3 * unit, 0, -3 * unit);
            ctx.fill();
          }
          const pw = 9.5 * unit;
          const ph = 7.4 * unit;
          const potG = ctx.createLinearGradient(-pw * 0.5, 0, pw * 0.5, 0);
          potG.addColorStop(0, side < 0 ? "#8A4624" : "#D67E4A");
          potG.addColorStop(0.5, "#B66034");
          potG.addColorStop(1, side < 0 ? "#D67E4A" : "#7A3D1E");
          ctx.fillStyle = potG;
          ctx.beginPath();
          ctx.moveTo(-pw * 0.38, 0);
          ctx.lineTo(-pw * 0.50, -ph);
          ctx.lineTo(pw * 0.50, -ph);
          ctx.lineTo(pw * 0.38, 0);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = "#C96E3C";
          ctx.fillRect(-pw * 0.56, -ph - 1.8 * unit, pw * 1.12, 2.2 * unit);
          drawSunBellFlower(ctx, -side * 4.5 * unit, -11.5 * unit, 0.68 * unit, -side * 0.28);
          ctx.restore();
        });

        // Volumetric Angled Morning Sunbeams streaming through the conservatory glass!
        kit.drawFeatheredRays(ctx, {
          srcX: sunX,
          srcY: sunY,
          endY: archBot + 10,
          cx,
          w: archHW * 2,
          fy: archBot,
          coreRgb: "255,252,224",
          midRgb: "255,224,112",
          edgeRgb: "226,164,34",
          alpha: 0.30,
          targets: [-0.26, -0.04, 0.20, 0.42],
          raySpread: 0.26,
        });

        // Inner oak & brass sill strip at bottom of glass window
        const inSillG = ctx.createLinearGradient(0, archBot - 6.5, 0, archBot);
        inSillG.addColorStop(0, "#9E7836");
        inSillG.addColorStop(0.5, "#7A5922");
        inSillG.addColorStop(1, "#543B14");
        ctx.fillStyle = inSillG;
        ctx.fillRect(cx - archHW, archBot - 6.5, archHW * 2, 6.5);
        ctx.fillStyle = "rgba(255, 240, 168, 0.76)";
        ctx.fillRect(cx - archHW, archBot - 7.0, archHW * 2, 1.2);

        ctx.restore(); // End conservatory arch clip

        // ---------------------------------------------------------------------
        // 1B. CARVED HONEY-SANDSTONE VOUSSOIRS, BOTANICAL IVY & APEX CREST
        // ---------------------------------------------------------------------
        kit.drawGothicArchVoussoirs(
          ctx, cx, archTop, archHW, archBot, 0.50,
          "#DEC276", "#9A7432", "rgba(78, 54, 18, 0.45)", "rgba(255, 246, 202, 0.80)"
        );

        // Burnished-gold filigree inner arch trim
        ctx.save();
        traceArchPath(ctx, cx, archTop, archHW, archBot, 0.50);
        ctx.strokeStyle = "rgba(194, 140, 16, 0.85)";
        ctx.lineWidth = 1.6;
        ctx.stroke();
        traceArchPath(ctx, cx, archTop + 5.5, archHW - 5.5, archBot, 0.50);
        ctx.strokeStyle = "rgba(255, 240, 174, 0.52)";
        ctx.lineWidth = 0.85;
        ctx.stroke();
        ctx.restore();

        // Hand-painted organic ivy vines & Golden Sun-Bell blossoms draping the upper arch stone curves
        drawArchIvyGarland(ctx, cx, archTop, archHW, archBot, -1, unit);
        drawArchIvyGarland(ctx, cx, archTop, archHW, archBot, 1, unit);

        // Hufflepuff Cup Keystone at arch apex
        drawHufflepuffApexKeystone(ctx, cx, archTop + 2, isWide ? 11.5 : 8.8);

        // ---------------------------------------------------------------------
        // 1C. FLANKING CROWN ELEMENTS: BANNERS, BRASS LANTERNS & HERB SHELVES
        // ---------------------------------------------------------------------
        if (A.bannerW > 0) {
          kit.drawHouseBanner(
            ctx, A.bannerOffX, 11, A.bannerW, A.bannerH,
            "#F0BC2A", "#C48A10", "#F6D462", "#201B14"
          );
          kit.drawHouseBanner(
            ctx, w - A.bannerOffX, 11, A.bannerW, A.bannerH,
            "#F0BC2A", "#C48A10", "#F6D462", "#201B14"
          );
        }

        // Wide PC Herbology wall shelves tucked gracefully near the outer sandstone walls
        if (isWide && sideW >= 118) {
          drawHerbologyWallShelf(ctx, pillarW + 28, crownH - 22, -1, unit * 0.92);
          drawHerbologyWallShelf(ctx, w - pillarW - 28, crownH - 22, 1, unit * 0.92);
        }

        // 2 Hanging Brass Herbology Lanterns suspended from the top cornice
        [A.lanternL, A.lanternR].forEach(([lx, ly]) => {
          // Forged brass hanging chain up to top oak cornice
          ctx.save();
          ctx.strokeStyle = "#3E2E14";
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.moveTo(lx, 6);
          ctx.lineTo(lx, ly - 10 * A.lanternSc);
          ctx.stroke();
          ctx.restore();

          kit.drawBrassLantern(
            ctx, lx, ly, A.lanternSc,
            "#FFFDF0", "rgba(255, 220, 88, 0.72)", "#8A6016"
          );
        });

        // =====================================================================
        // 2. TẦNG THÂN BẢNG — RECESSED HONEY-OAK & WOVEN CORK-LINEN BOARD
        //    (Stretches cleanly to ANY height h = 260..1500px+)
        // =====================================================================
        const innerX = pillarW;
        const innerW = Math.max(10, w - pillarW * 2);
        const bodyH = Math.max(20, bodyBot - bodyTop);

        // Rich warm honey-amber / oak-cork base (deeper than bright ivory cards for crisp 3D contrast!)
        const boardG = ctx.createLinearGradient(0, bodyTop, 0, bodyBot);
        boardG.addColorStop(0, "#B88C38");
        boardG.addColorStop(0.28, "#A4782A");
        boardG.addColorStop(0.76, "#936820");
        boardG.addColorStop(1, "#7F5818");
        ctx.fillStyle = boardG;
        ctx.fillRect(innerX, bodyTop, innerW, bodyH);

        // Seamless procedural PRNG woven botanical-linen & cork texture tile
        kit.applyPattern(ctx, boardTex.pat, innerX, bodyTop, innerW, bodyH, 0.44, "source-over");

        // Soft sunlit morning diagonal glow spilling gently from conservatory arch onto top of board
        const topGlowH = Math.min(bodyH * 0.65, 230);
        const sunSpill = ctx.createRadialGradient(
          cx - innerW * 0.08, bodyTop + 6, 12,
          cx, bodyTop + topGlowH * 0.35, Math.max(innerW * 0.62, topGlowH)
        );
        sunSpill.addColorStop(0, "rgba(255, 240, 172, 0.26)");
        sunSpill.addColorStop(0.50, "rgba(244, 206, 102, 0.10)");
        sunSpill.addColorStop(1, "rgba(244, 206, 102, 0)");
        ctx.fillStyle = sunSpill;
        ctx.fillRect(innerX, bodyTop, innerW, Math.min(bodyH, topGlowH * 1.4));

        // Subtle Hufflepuff Gold-and-Charcoal Woven Inner Trim Frame
        const inset = isWide ? 6 : 4;
        if (innerW > inset * 4 && bodyH > inset * 4) {
          ctx.save();
          ctx.strokeStyle = "rgba(30, 22, 10, 0.46)";
          ctx.lineWidth = 1.6;
          ctx.strokeRect(innerX + inset, bodyTop + inset, innerW - inset * 2, bodyH - inset * 2);

          ctx.strokeStyle = "rgba(248, 204, 78, 0.46)";
          ctx.lineWidth = 0.9;
          ctx.strokeRect(innerX + inset + 2.5, bodyTop + inset + 2.5, innerW - (inset + 2.5) * 2, bodyH - (inset + 2.5) * 2);

          // Tiny forged-gold corner botanical rosettes inside the well
          const corners = [
            [innerX + inset + 3, bodyTop + inset + 3],
            [innerX + innerW - inset - 3, bodyTop + inset + 3],
            [innerX + inset + 3, bodyBot - inset - 3],
            [innerX + innerW - inset - 3, bodyBot - inset - 3],
          ];
          corners.forEach(([rx, ry]) => {
            ctx.fillStyle = "#221A10";
            ctx.beginPath();
            ctx.arc(rx, ry, 3.0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#F4C950";
            ctx.beginPath();
            ctx.arc(rx, ry, 1.5, 0, Math.PI * 2);
            ctx.fill();
          });
          ctx.restore();
        }

        // Rich 4-edge Recessed Ambient Occlusion Shadows inside the notice well
        const aoTop = ctx.createLinearGradient(0, bodyTop, 0, bodyTop + 20);
        aoTop.addColorStop(0, "rgba(42, 26, 6, 0.50)");
        aoTop.addColorStop(0.45, "rgba(48, 30, 8, 0.18)");
        aoTop.addColorStop(1, "rgba(48, 30, 8, 0)");
        ctx.fillStyle = aoTop;
        ctx.fillRect(innerX, bodyTop, innerW, Math.min(20, bodyH));

        const aoBot = ctx.createLinearGradient(0, bodyBot, 0, bodyBot - 16);
        aoBot.addColorStop(0, "rgba(38, 24, 4, 0.42)");
        aoBot.addColorStop(1, "rgba(38, 24, 4, 0)");
        ctx.fillStyle = aoBot;
        ctx.fillRect(innerX, Math.max(bodyTop, bodyBot - 16), innerW, Math.min(16, bodyH));

        const aoLeft = ctx.createLinearGradient(innerX, 0, innerX + 15, 0);
        aoLeft.addColorStop(0, "rgba(42, 26, 6, 0.38)");
        aoLeft.addColorStop(1, "rgba(42, 26, 6, 0)");
        ctx.fillStyle = aoLeft;
        ctx.fillRect(innerX, bodyTop, Math.min(15, innerW * 0.5), bodyH);

        const aoRight = ctx.createLinearGradient(w - pillarW, 0, w - pillarW - 15, 0);
        aoRight.addColorStop(0, "rgba(42, 26, 6, 0.38)");
        aoRight.addColorStop(1, "rgba(42, 26, 6, 0)");
        ctx.fillStyle = aoRight;
        ctx.fillRect(Math.max(innerX, w - pillarW - 15), bodyTop, Math.min(15, innerW * 0.5), bodyH);

        // =====================================================================
        // 3. CARVED CROWN TRANSOM / SILL BAR AT crownH (Separating Crown & Board)
        // =====================================================================
        const lintelTop = crownH - (isWide ? 7 : 5);
        const lintelH = isWide ? 10 : 8;
        const lG = ctx.createLinearGradient(0, lintelTop, 0, lintelTop + lintelH);
        lG.addColorStop(0, "#EBD798");
        lG.addColorStop(0.24, "#C59E4C");
        lG.addColorStop(0.68, "#8F6A26");
        lG.addColorStop(1, "#573C12");
        ctx.fillStyle = lG;
        ctx.fillRect(pillarW - 2, lintelTop, w - pillarW * 2 + 4, lintelH);
        // Sunlit top bevel + badger-charcoal & gold accent fillet
        ctx.fillStyle = "rgba(255, 248, 206, 0.80)";
        ctx.fillRect(pillarW - 2, lintelTop, w - pillarW * 2 + 4, 1.3);
        ctx.fillStyle = "rgba(28, 22, 12, 0.65)";
        ctx.fillRect(pillarW - 2, lintelTop + lintelH - 2.6, w - pillarW * 2 + 4, 1.4);
        ctx.fillStyle = "rgba(246, 204, 78, 0.72)";
        ctx.fillRect(pillarW - 2, lintelTop + lintelH - 1.2, w - pillarW * 2 + 4, 1.0);

        // =====================================================================
        // 4. LEFT & RIGHT SCULPTED HONEY-SANDSTONE & CARVED OAK PILLARS (0 -> bodyBot)
        // =====================================================================
        [0, w - pillarW].forEach((px0, idx) => {
          const isLeft = idx === 0;
          ctx.save();
          const pG = ctx.createLinearGradient(px0, 0, px0 + pillarW, 0);
          if (isLeft) {
            pG.addColorStop(0, "#9E7834");
            pG.addColorStop(0.24, "#C7A252");
            pG.addColorStop(0.72, "#E4CB84");
            pG.addColorStop(1, "#F4E5B2");
          } else {
            pG.addColorStop(0, "#F4E5B2");
            pG.addColorStop(0.28, "#E4CB84");
            pG.addColorStop(0.76, "#C7A252");
            pG.addColorStop(1, "#9E7834");
          }
          ctx.fillStyle = pG;
          ctx.fillRect(px0, 0, pillarW, bodyBot);

          kit.applyPattern(ctx, hStone.pat, px0, 0, pillarW, bodyBot, 0.22, "overlay");

          // Vertical Badger-Charcoal & Burnished-Gold Inlay Flute
          const midX = px0 + pillarW * 0.5;
          const fluteW = Math.max(2.4, pillarW * 0.22);
          ctx.fillStyle = "rgba(28, 21, 12, 0.66)";
          ctx.fillRect(midX - fluteW * 0.5, 10, fluteW, bodyBot - 20);
          ctx.fillStyle = "rgba(246, 206, 82, 0.82)";
          ctx.fillRect(midX - 0.55, 10, 1.1, bodyBot - 20);

          // Inner sunlit highlight bevel & outer edge shadow
          ctx.fillStyle = "rgba(255, 250, 218, 0.58)";
          ctx.fillRect(isLeft ? px0 + pillarW - 2 : px0, 0, 1.8, bodyBot);
          ctx.fillStyle = "rgba(62, 42, 10, 0.34)";
          ctx.fillRect(isLeft ? px0 : px0 + pillarW - 1.8, 0, 1.8, bodyBot);

          // Carved stone capitals & brass collar bands (top, crown junction, rhythmic tall bands, base)
          const bands = [8, crownH - 6, crownH + 5, bodyBot - 11];
          if (bodyH > 380) {
            for (let by = bodyTop + 210; by < bodyBot - 120; by += 220) {
              bands.push(by);
            }
          }
          bands.forEach((by) => {
            ctx.fillStyle = "#261E12";
            ctx.fillRect(px0, by, pillarW, 3.2);
            ctx.fillStyle = "#ECC048";
            ctx.fillRect(px0 + 1, by + 0.7, pillarW - 2, 1.4);
            ctx.fillStyle = "rgba(255, 248, 202, 0.52)";
            ctx.fillRect(px0, by - 1.0, pillarW, 0.9);
          });
          ctx.restore();
        });

        // =====================================================================
        // 5. TẦNG ĐÁY — CARVED HONEY-OAK & SANDSTONE CONSERVATORY LEDGE (bodyBot -> h)
        // =====================================================================
        const baseG = ctx.createLinearGradient(0, bodyBot, 0, h);
        baseG.addColorStop(0, "#E4CA80");
        baseG.addColorStop(0.14, "#B88F3E");
        baseG.addColorStop(0.62, "#876120");
        baseG.addColorStop(1, "#573C12");
        ctx.fillStyle = baseG;
        ctx.fillRect(0, bodyBot, w, baseH);
        kit.applyPattern(ctx, hStone.pat, 0, bodyBot, w, baseH, 0.22, "overlay");

        // Warm sunlit beveled top lip of pedestal ledge
        ctx.fillStyle = "rgba(255, 250, 212, 0.82)";
        ctx.fillRect(0, bodyBot, w, 1.6);
        ctx.fillStyle = "rgba(66, 44, 12, 0.42)";
        ctx.fillRect(0, bodyBot + 3.2, w, 1.2);

        // Inlaid Hufflepuff Badger-Black & Bright-Gold Woven Band across ledge center
        const bandH = isWide ? 11 : 8;
        const bandY = bodyBot + Math.round((baseH - bandH) * 0.54);
        const bandX = pillarW + 4;
        const bandW = Math.max(20, w - (pillarW + 4) * 2);

        ctx.fillStyle = "#1D170E";
        ctx.fillRect(bandX, bandY, bandW, bandH);
        ctx.fillStyle = "#F2C442";
        ctx.fillRect(bandX, bandY - 1.2, bandW, 1.3);
        ctx.fillRect(bandX, bandY + bandH - 0.1, bandW, 1.3);

        // Subtle woven gold diamond chevrons inside the badger-charcoal band
        ctx.save();
        ctx.beginPath();
        ctx.rect(bandX + 2, bandY, bandW - 4, bandH);
        ctx.clip();
        ctx.strokeStyle = "rgba(246, 206, 84, 0.44)";
        ctx.lineWidth = 1.0;
        const chStep = isWide ? 16 : 12;
        const midBY = bandY + bandH * 0.5;
        ctx.beginPath();
        for (let x = bandX - chStep; x < bandX + bandW + chStep; x += chStep) {
          ctx.moveTo(x, midBY);
          ctx.lineTo(x + chStep * 0.5, bandY + 1.5);
          ctx.lineTo(x + chStep, midBY);
          ctx.lineTo(x + chStep * 0.5, bandY + bandH - 1.5);
          ctx.closePath();
        }
        ctx.stroke();
        ctx.restore();

        // Central brass botanical diamond medallion on the bottom ledge
        ctx.save();
        ctx.translate(cx, bandY + bandH * 0.5);
        const mR = isWide ? 7.5 : 5.6;
        ctx.fillStyle = "#1D170E";
        ctx.strokeStyle = "#F6D05C";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(0, -mR);
        ctx.lineTo(mR * 1.45, 0);
        ctx.lineTo(0, mR);
        ctx.lineTo(-mR * 1.45, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#FFF2B2";
        ctx.beginPath();
        ctx.arc(0, 0, mR * 0.28, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Corner brass plinth end-caps aligned under left & right pillars
        [0, w - pillarW].forEach((px0) => {
          ctx.fillStyle = "rgba(32, 24, 12, 0.52)";
          ctx.fillRect(px0 + 2, bandY - 1, pillarW - 4, bandH + 2);
          ctx.strokeStyle = "rgba(246, 206, 84, 0.72)";
          ctx.lineWidth = 1.0;
          ctx.strokeRect(px0 + 2.5, bandY - 0.5, pillarW - 5, bandH + 1);
        });

        // Subtle warm outer vignette for painterly cohesion
        const vig = ctx.createRadialGradient(
          cx, h * 0.42, Math.min(w, h) * 0.30,
          cx, h * 0.48, Math.max(w, h) * 0.78
        );
        vig.addColorStop(0, "rgba(0, 0, 0, 0)");
        vig.addColorStop(0.75, "rgba(72, 48, 12, 0.05)");
        vig.addColorStop(1, "rgba(48, 30, 6, 0.20)");
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, w, h);

        // Final subtle warm matte film grain
        kit.applyFilmGrain(ctx, w, h, 0x48554694, 0.030, [3, 2, -2]);
      } finally {
        kit.release(hStone.tile);
        kit.release(boardTex.tile);
      }
    },

    drawLive(ctx, M, t, sp) {
      if (!sp) return;
      const { cx, isWide, archHW, archTop, archBot } = M;
      const A = computeHufflepuffAnchors(M);
      const { archH, unit, sunX, sunY, glassX, glassY } = A;

      // =====================================================================
      // 1. CLIPPED INSIDE CONSERVATORY GLASS ARCH (0 gradients / 0 shadowBlur!)
      // =====================================================================
      ctx.save();
      traceArchPath(ctx, cx, archTop, archHW, archBot, 0.50);
      ctx.clip();

      // 1A. Slow Drifting Sunlit Morning Clouds
      if (sp.cloudMorning) {
        ctx.globalCompositeOperation = "source-over";
        const span = archHW * 2.55;
        for (let i = 0; i < 2; i++) {
          const cx0 = (cx - archHW * 1.28) + ((t * (3.2 + i * 1.5) + i * span * 0.52) % span);
          const cy0 = archTop + archH * (0.20 + i * 0.13);
          const cw = (isWide ? 148 : 104) * unit;
          const ch = cw * (104 / 220);
          ctx.globalAlpha = 0.48 - i * 0.08;
          ctx.drawImage(sp.cloudMorning, cx0 - cw * 0.5, cy0 - ch * 0.5, cw, ch);
        }
      }

      // 1B. 2–3 Softly Breathing Angled Volumetric Sunbeams sweeping conservatory panes
      if (sp.beamSun) {
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        const sCycle = (t / 14.0) * Math.PI * 2;
        const beamOffsets = isWide ? [-0.20, 0.08, 0.34] : [-0.12, 0.22];
        for (let idx = 0; idx < beamOffsets.length; idx++) {
          const off = beamOffsets[idx];
          const pulse = 0.44 + 0.56 * Math.sin(sCycle + idx * 2.05);
          const tx = cx + archHW * off + Math.sin(sCycle * 0.5 + idx * 1.3) * 14;
          const ang = Math.atan2(archBot - sunY, tx - sunX) - Math.PI * 0.5;
          const len = Math.hypot(tx - sunX, archBot - sunY) + 18;
          const bw = (isWide ? 94 : 66) * unit;
          ctx.save();
          ctx.translate(sunX, sunY);
          ctx.rotate(ang);
          ctx.globalAlpha = pulse * (idx === 1 ? 0.34 : 0.28);
          ctx.drawImage(sp.beamSun, -bw * 0.5, -6, bw, len);
          ctx.restore();
        }
        ctx.restore();
      }

      // 1C. HERO CREATURE: 24-Frame Hippogriff Buckbeak soaring across golden sunrise above plaque!
      if (sp.buckbeakFrames && sp.buckbeakFrames.length >= 24) {
        const passDur = 16.5;
        const passTime = t + 5.8; // Visible gliding immediately on open
        const passIdx = Math.floor(passTime / passDur);
        const p = (passTime % passDur) / passDur;
        const dir = passIdx % 2 === 0 ? 1 : -1;

        // Smooth wrap completely outside arch clip so reversal is never seen
        const span = archHW * 2.75;
        const bkX = dir > 0 ? (cx - span * 0.5 + p * span) : (cx + span * 0.5 - p * span);
        const bkBaseY = archTop + archH * 0.36;
        const bkY = bkBaseY - Math.sin(p * Math.PI) * (archH * 0.11) + Math.sin(p * Math.PI * 2.5) * (archH * 0.045);
        const dyDp = -Math.cos(p * Math.PI) * Math.PI * (archH * 0.11) + Math.cos(p * Math.PI * 2.5) * Math.PI * 2.5 * (archH * 0.045);
        const pitch = Math.max(-0.18, Math.min(0.18, Math.atan2(dyDp, span) * 1.15));

        // Authentic wingbeat rhythm: 3 powerful flaps (58%) -> proud wide soar (42%)
        const phrase = (t * 0.20) % 1;
        let fIdx;
        if (phrase < 0.58) {
          const beatU = ((phrase / 0.58) * 3) % 1;
          fIdx = Math.floor(beatU * 16) % 16;
        } else {
          const glideU = (phrase - 0.58) / 0.42;
          fIdx = 16 + (Math.floor(glideU * 8) % 8);
        }

        // Subtle sunlit aura & golden dust motes trailing Buckbeak's wings
        if (sp.honeyGlow) {
          ctx.save();
          ctx.globalCompositeOperation = "screen";
          const auSz = (46 + Math.sin(t * 2.2) * 8) * unit;
          ctx.globalAlpha = 0.24;
          ctx.drawImage(sp.honeyGlow, bkX - auSz * 0.5, bkY - auSz * 0.5, auSz, auSz);
          for (let pi = 0; pi < 3; pi++) {
            const pp = ((t * 0.48) + pi * 0.33) % 1;
            const px0 = bkX - dir * (14 + pp * 28) * unit + Math.sin(t * 2.4 + pi * 2.1) * 2.2;
            const py0 = bkY + (2 + pp * 6) * unit + Math.cos(t * 2.0 + pi) * 1.6;
            const pSz = (5.0 - pp * 2.4) * unit;
            ctx.globalAlpha = Math.sin(pp * Math.PI) * 0.58;
            ctx.drawImage(sp.honeyGlow, px0 - pSz * 0.5, py0 - pSz * 0.5, pSz, pSz);
          }
          ctx.restore();
        }

        const bW = (isWide ? 64 : 46) * unit;
        const bH = bW * (116 / 152);
        ctx.save();
        ctx.globalCompositeOperation = "source-over";
        ctx.translate(bkX, bkY);
        ctx.scale(dir, 1);
        ctx.rotate(pitch);
        ctx.globalAlpha = 0.98;
        ctx.drawImage(sp.buckbeakFrames[fIdx], -bW * 0.5, -bH * 0.5, bW, bH);
        ctx.restore();
      }

      // 1D. Floating Dandelion Seeds & Gentle 3D-Tumbling Herb Leaves on morning breeze
      if (sp.dandelionSeed) {
        ctx.globalCompositeOperation = "source-over";
        for (let i = 0; i < 4; i++) {
          const dp = ((t * (0.030 + (i % 3) * 0.008)) + i * 0.25) % 1;
          const dx0 = (cx - archHW) + dp * (archHW * 2.12);
          const dy0 = archTop + archH * (0.28 + (i % 3) * 0.20) + Math.sin(t * 1.3 + i * 2.1) * 7 * unit;
          const dSz = (9.2 + (i % 2) * 2.4) * unit;
          ctx.save();
          ctx.translate(dx0, dy0);
          ctx.rotate(Math.sin(t * 1.15 + i) * 0.28 + 0.20);
          ctx.globalAlpha = Math.sin(dp * Math.PI) * 0.76;
          ctx.drawImage(sp.dandelionSeed, -dSz * 0.5, -dSz * 0.5, dSz, dSz);
          ctx.restore();
        }
      }

      if (sp.herbLeaf) {
        ctx.globalCompositeOperation = "source-over";
        for (let i = 0; i < 5; i++) {
          const lp = ((t * (0.040 + (i % 3) * 0.009)) + i * 0.20) % 1;
          const lx0 = (cx - archHW * 0.95) + lp * (archHW * 2.02) + Math.sin(t * 1.35 + i * 1.8) * 8 * unit;
          const ly0 = archTop + 12 + lp * (archH - 22) + Math.cos(t * 1.5 + i) * 3.5 * unit;
          const lSz = (6.0 + (i % 3) * 1.4) * unit;
          const flipY = 0.36 + 0.64 * Math.abs(Math.cos(t * (1.7 + (i % 3) * 0.45) + i * 1.4));
          ctx.save();
          ctx.translate(lx0, ly0);
          ctx.rotate(t * (0.82 + (i % 3) * 0.30) + i * 1.1);
          ctx.scale(1, flipY);
          ctx.globalAlpha = Math.sin(lp * Math.PI) * 0.74;
          ctx.drawImage(sp.herbLeaf, -lSz * 0.5, -lSz * 0.5, lSz, lSz);
          ctx.restore();
        }
      }

      // 1E. Subtle Sunlit Pulse & Diamond Glint on Victorian Glasshouse Dome
      ctx.globalCompositeOperation = "screen";
      if (sp.honeyGlow) {
        const ghP = 0.5 + 0.5 * Math.sin(t * 2.0);
        const ghSz = (36 + ghP * 12) * unit;
        ctx.globalAlpha = 0.24 + ghP * 0.20;
        ctx.drawImage(sp.honeyGlow, glassX - ghSz * 0.5, (glassY - 11 * unit) - ghSz * 0.5, ghSz, ghSz);
      }
      if (sp.wzGlintGold) {
        const ghGlint = Math.pow(Math.max(0, Math.sin(t * 1.7 + 0.85)), 5);
        if (ghGlint > 0.08) {
          const gsz = (9.5 + ghGlint * 7.5) * unit;
          ctx.globalAlpha = ghGlint * 0.92;
          ctx.drawImage(sp.wzGlintGold, (glassX - 5 * unit) - gsz * 0.5, (glassY - 15 * unit) - gsz * 0.5, gsz, gsz);
        }
      }

      ctx.restore(); // End conservatory arch clip

      // =====================================================================
      // 2. OUTSIDE CLIP — COZY BREATHING BRASS LANTERNS & SUNLIT ARCH MOTES
      // =====================================================================
      ctx.save();
      ctx.globalCompositeOperation = "screen";

      // 2A. 2 Cozy Breathing Brass Herbology Lanterns
      if (sp.honeyGlow) {
        const lanterns = [A.lanternL, A.lanternR];
        for (let idx = 0; idx < 2; idx++) {
          const [lx, ly] = lanterns[idx];
          const flk = 0.52 + 0.30 * Math.sin(t * 3.4 + idx * 2.2) + 0.18 * Math.sin(t * 7.6 + idx);
          const sz = (44 + flk * 16) * A.lanternSc;
          ctx.globalAlpha = 0.34 + flk * 0.24;
          ctx.drawImage(sp.honeyGlow, lx - sz * 0.5, ly - sz * 0.5, sz, sz);
        }
      }

      // 2B. Warm Golden Sun-Motes drifting gently near the sunlit conservatory arch rim
      if (sp.wzGlintGold) {
        const moteCount = isWide ? 6 : 4;
        for (let m = 0; m < moteCount; m++) {
          const mp = ((t * (0.08 + (m % 3) * 0.025)) + m * 0.19) % 1;
          const side = m % 2 === 0 ? -1 : 1;
          const mx = cx + side * archHW * (0.25 + (m / moteCount) * 0.72) + Math.sin(t * 1.1 + m * 2.3) * 8;
          const my = archTop + 14 + archH * (0.14 + ((m * 0.31) % 0.68)) - mp * 10;
          const tw = Math.sin(mp * Math.PI) * (0.45 + 0.55 * Math.pow(Math.max(0, Math.sin(t * (1.8 + m * 0.35) + m * 1.7)), 2));
          if (tw < 0.06) continue;
          const mSz = (6.5 + tw * 7.5) * unit;
          ctx.globalAlpha = tw * 0.85;
          ctx.drawImage(sp.wzGlintGold, mx - mSz * 0.5, my - mSz * 0.5, mSz, mSz);
        }
      }

      ctx.restore();
    },
  };
})();

