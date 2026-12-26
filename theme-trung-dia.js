/* =====================================================================
   FILE: theme-trung-dia.js
   NỘI DUNG: Đồ họa tủ kính 3D & trang phục mascot Trung Địa (LOTR)
   ===================================================================== */
"use strict";

// =========================================================================
// 0C. PHONG CÁCH TRUNG ĐỊA v180 — CHAU CHUỐT MÂY · ÁNH SÁNG VOLUMETRIC · FIX CHUẨN PC 4 VÙNG ĐẤT
//     (MINAS TIRITH · RIVENDELL · MORDOR · ARGONATH SÔNG ANDUIN)
// =========================================================================

function veNenTu_TrungDia(S) {
  let { key, w, h, bgDpr, cacheKey, c, ctx, isDark, isMid, fh, fy } = S;
  {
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

    // -------------------------------------------------------------------------
    // SCENE A: MINAS TIRITH (ice) v181 — ĐỢT 2 ULTRA MATTE PAINTING (ALAN LEE × JOHN HOWE)
    //   • Canon 100%: Tường tầng 1 ngoài cùng bằng ĐÁ ĐEN BẤT HOẠI (chất liệu Orthanc), 6 tầng trên cẩm thạch trắng!
    //   • 1) Chất liệu đá cẩm thạch & vách núi Mindolluin procedural (128×128 PRNG) phủ overlay bên trong clip() + vệt rỉ nước mưa phong hóa
    //   • 2) Dãy Bạch Sơn Ered Nimrais & Mount Mindolluin đa tần + rãnh tuyết băng giá (snow couloirs) bắt nắng bình minh ấm vs bóng lam lạnh
    //   • 3) Bạch Thành 7 tầng điêu khắc sâu: trụ chống tường cong (buttresses), bóng AO dưới gờ tường, nhà vòm/tháp chuông Gondor, Đại Cổng & đường đá Pelennor
    //   • 4) Mũi Đá Prow đa diện nứt vỉa + đài vọng tầng 7 · Tháp Ecthelion nhiều tầng + Bạch Thụ Gondor thân cổ thụ & Đài Phun Nước (0 đèn pha giả!)
    //   • 5) Sàn cẩm thạch sân thượng (fy -> h) có PHẢN CHIẾU THẬT LẬT TRỤC Y của toàn cảnh Bạch Thành + vân đá cẩm thạch + Huy hiệu 7 Sao & Vương miện khảm bạc!
    // -------------------------------------------------------------------------
    if (isIce) {
      const { mtSunX, mtSunY, citadelW, topCitadelY, citScale, mtBeacons } = M;

      // PRNG cố định & nhiễu địa chất đa tần phá cạnh thẳng vector (0 Math.random!)
      let mtSeed = 0x4D494E41;
      const mtRand = () => {
        mtSeed = (mtSeed * 1664525 + 1013904223) >>> 0;
        return mtSeed / 4294967296;
      };
      const mtNoise = (t, off = 0) =>
        Math.sin(t * 7.1 + off) * 0.50 +
        Math.sin(t * 16.7 + off * 1.9) * 0.32 +
        Math.cos(t * 30.3 + off * 2.5) * 0.18;

      // Procedural Limestone & Marble Tile (128×128 PRNG) — vân đá vôi, hạt khoáng & mạch ghép xóa phẳng vector
      const mtStoneTile = document.createElement("canvas");
      mtStoneTile.width = 128; mtStoneTile.height = 128;
      const mstCtx = mtStoneTile.getContext("2d");
      const mstImg = mstCtx.createImageData(128, 128);
      const mstd = mstImg.data;
      for (let gi = 0; gi < mstd.length; gi += 4) {
        const r0 = mtRand();
        const speck = r0 < 0.07 ? -38 : r0 > 0.93 ? 34 : (r0 - 0.5) * 38;
        const bv = Math.max(0, Math.min(255, Math.round(128 + speck)));
        mstd[gi] = bv;
        mstd[gi + 1] = Math.min(255, bv + 1);
        mstd[gi + 2] = Math.min(255, bv + 3);
        mstd[gi + 3] = 255;
      }
      mstCtx.putImageData(mstImg, 0, 0);
      // Mạch đá vôi & vết phong hóa chéo mảnh trên tile
      mstCtx.strokeStyle = "rgba(48, 66, 92, 0.28)";
      mstCtx.lineWidth = 0.75;
      for (let ci = 0; ci < 20; ci++) {
        const sx = mtRand() * 128, sy = mtRand() * 128;
        mstCtx.beginPath();
        mstCtx.moveTo(sx, sy);
        mstCtx.lineTo(sx + (mtRand() - 0.5) * 20, sy + 4 + mtRand() * 12);
        mstCtx.stroke();
      }
      const mtStonePat = ctx.createPattern(mtStoneTile, "repeat");

      const applyMtStoneTex = (x0, y0, tw, th, alpha = 0.18) => {
        if (!mtStonePat) return;
        ctx.save();
        ctx.globalCompositeOperation = "overlay";
        ctx.globalAlpha = alpha;
        ctx.fillStyle = mtStonePat;
        ctx.fillRect(x0, y0, tw, th);
        ctx.restore();
      };

      // =====================================================================
      // LỚP 1: BẦU TRỜI BÌNH MINH BẠCH SƠN 6 MỐC SÂU & TRONG TRẺO (0 SAO TREO BAN NGÀY!)
      // =====================================================================
      const skyG = ctx.createLinearGradient(0, 0, 0, fy);
      skyG.addColorStop(0, "#2A4A72");
      skyG.addColorStop(0.20, "#4873A2");
      skyG.addColorStop(0.45, "#7AA3CB");
      skyG.addColorStop(0.70, "#B4CFE7");
      skyG.addColorStop(0.88, "#E3ECF4");
      skyG.addColorStop(1, "#F5EDE0");
      ctx.fillStyle = skyG;
      ctx.fillRect(0, 0, w, fy);

      // Nguồn nắng bình minh phương Đông (trên-trái) tỏa ấm sang Bạch Sơn & Bạch Thành
      const sunGlow = ctx.createRadialGradient(mtSunX, mtSunY, 4, mtSunX, mtSunY, Math.max(w * 0.54, 280));
      sunGlow.addColorStop(0, "rgba(255, 253, 242, 0.94)");
      sunGlow.addColorStop(0.20, "rgba(255, 238, 198, 0.52)");
      sunGlow.addColorStop(0.52, "rgba(212, 234, 252, 0.18)");
      sunGlow.addColorStop(1, "rgba(212, 234, 252, 0)");
      ctx.fillStyle = sunGlow;
      ctx.fillRect(0, 0, w, fy);

      // =====================================================================
      // LỚP 2: MÂY BÌNH MINH OFFSCREEN ALPHA-OFFSET (ĐÓN NẮNG SỚM TỪ TRÁI, GIÓ windDir = +1)
      // =====================================================================
      drawLotrSoftWisps([
        [cx - w * 0.24, fy * 0.10, Math.min(w * 0.22, 165), 8.2, -0.04, 0.90],
        [cx + w * 0.24, fy * 0.11, Math.min(w * 0.24, 175), 7.8, -0.02, 0.76],
        [cx + w * 0.04, fy * 0.23, Math.min(w * 0.28, 200), 9.0, -0.02, 0.62],
      ], "255,251,240", 0.34);

      const mtCloudL = {
        topCol: "#FFFDF8", midCol: "#F2F6FB", botCol: "#B0C8E2",
        shadeCol: "rgba(86,120,160,0.26)", bounceCol: "rgba(255,238,206,0.32)",
        rimCol: "rgba(255,253,240,0.96)", glowRgb: "255,244,212", glowAlpha: 0.36,
        sunDir: -1, alpha: 0.90, variant: 0,
      };
      const mtCloudR = {
        topCol: "#FFFDF9", midCol: "#E4EFFA", botCol: "#96B3D2",
        shadeCol: "rgba(70,102,142,0.28)", bounceCol: "rgba(216,234,252,0.24)",
        rimCol: "rgba(255,252,240,0.88)", glowRgb: "220,238,255", glowAlpha: 0.28,
        sunDir: -1, alpha: 0.84, variant: 1,
      };
      const mtCloudSc = Math.min(unit * 1.04, 1.30);
      drawLotrPainterlyCloud(cx - Math.min(w * 0.33, 270), fy * 0.20, 1.10 * mtCloudSc, mtCloudL);
      drawLotrPainterlyCloud(cx + Math.min(w * 0.34, 285), fy * 0.16, 1.12 * mtCloudSc, mtCloudR);
      drawLotrPainterlyCloud(cx - Math.min(w * 0.12, 110), fy * 0.13, 0.80 * mtCloudSc, { ...mtCloudL, variant: 2, alpha: 0.80 });
      drawLotrPainterlyCloud(cx + Math.min(w * 0.15, 130), fy * 0.24, 0.76 * mtCloudSc, { ...mtCloudR, variant: 2, alpha: 0.72 });
      if (isWide) {
        drawLotrPainterlyCloud(w * 0.08, fy * 0.28, 0.86 * mtCloudSc, { ...mtCloudL, variant: 1, alpha: 0.72 });
        drawLotrPainterlyCloud(w * 0.92, fy * 0.26, 0.84 * mtCloudSc, { ...mtCloudR, variant: 0, alpha: 0.70 });
      }

      // =====================================================================
      // LỚP 3: DÃY BẠCH SƠN ERED NIMRAIS & MOUNT MINDOLLUIN (NHIỄU ĐA TẦN + VÂN ĐÁ + RÃNH TUYẾT BĂNG)
      //        + TUYẾN 3 ĐÀI LỬA BÁO HIỆU GONDOR VỀ TÂY BẮC (PHẢI)!
      // =====================================================================
      const [b1, b2, b3] = mtBeacons;

      // 3A. Rặng núi xa Ered Nimrais lùi dần về Tây Bắc (bên phải mang đỉnh Eilenach `b2` và Nardol `b3`)
      const farMtG = ctx.createLinearGradient(0, fy * 0.18, 0, fy * 0.84);
      farMtG.addColorStop(0, "rgba(148, 178, 210, 0.78)");
      farMtG.addColorStop(0.55, "rgba(184, 206, 228, 0.58)");
      farMtG.addColorStop(1, "rgba(232, 240, 248, 0.16)");
      ctx.fillStyle = farMtG;
      ctx.beginPath();
      ctx.moveTo(0, fy);
      const farChain = [
        [0, fy * 0.45],
        [w * 0.14, fy * 0.34 + mtNoise(0.2, 1.2) * 10],
        [w * 0.28, fy * 0.31 + mtNoise(0.5, 1.2) * 9],
        [cx - citadelW * 0.14, fy * 0.21],
        [cx + citadelW * 0.16, fy * 0.24],
        [(b1[0] + b2[0]) * 0.5, fy * 0.37],
        [b2[0], b2[1]],
        [(b2[0] + b3[0]) * 0.52, fy * 0.41],
        [b3[0], b3[1]],
        [w, fy * 0.44],
      ];
      farChain.forEach(([px0, py0]) => ctx.lineTo(px0, py0));
      ctx.lineTo(w, fy);
      ctx.closePath();
      ctx.fill();

      // Dải sương bình minh mỏng tách dãy Ered Nimrais xa (b2, b3) với khối Mount Mindolluin & Amon Dîn phía trước
      drawLotrSoftWisps([
        [b2[0], b2[1] + 22 * unit, Math.max(w * 0.24, 150), fy * 0.08, 0.05, 0.84],
        [cx - w * 0.26, fy * 0.46, Math.max(w * 0.28, 170), fy * 0.09, -0.04, 0.70],
      ], "236,244,252", 0.36);

      // 3B. Khối núi đá vôi khổng lồ Mount Mindolluin (sau lưng thành) + Đỉnh Amon Dîn (`b1`) bên sườn phải Tây Bắc
      const mindPeakX = cx - citadelW * 0.03;
      const mindPeakY = fy * 0.132;
      const mindPts = [
        [0, fy * 0.49],
        [w * 0.06, fy * 0.44 + mtNoise(0.15, 3.1) * 6],
        [w * 0.13, fy * 0.40 + mtNoise(0.35, 3.1) * 7],
        [w * 0.19, fy * 0.355 + mtNoise(0.55, 3.1) * 8],
        [w * 0.27, fy * 0.385 + mtNoise(0.75, 3.1) * 7],
        [cx - citadelW * 0.29, fy * 0.29],
        [cx - citadelW * 0.18, fy * 0.23],
        [cx - citadelW * 0.09, fy * 0.185],
        [mindPeakX, mindPeakY],
        [cx + citadelW * 0.08, fy * 0.205],
        [cx + citadelW * 0.17, fy * 0.265],
        [cx + citadelW * 0.26, fy * 0.335],
        [cx + (b1[0] - cx) * 0.72, fy * 0.365],
        [b1[0], b1[1]],
        [b1[0] + (b2[0] - b1[0]) * 0.56, fy * 0.42],
        [b2[0] + (b3[0] - b2[0]) * 0.40, fy * 0.48],
        [w, fy * 0.52],
      ];

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, fy);
      mindPts.forEach(([px0, py0]) => ctx.lineTo(px0, py0));
      ctx.lineTo(w, fy);
      ctx.closePath();
      const mindG = ctx.createLinearGradient(0, mindPeakY, 0, fy);
      mindG.addColorStop(0, "#426082");
      mindG.addColorStop(0.36, "#58779A");
      mindG.addColorStop(0.72, "#84A1BD");
      mindG.addColorStop(1, "#BDD0E3");
      ctx.fillStyle = mindG;
      ctx.fill();
      ctx.clip();

      // Diện tuyết & vách đá vôi đón nắng bình minh (sườn TRÁI hướng mặt trời!) vs bóng xanh lam sâu (sườn PHẢI!)
      const drawRidgeFacet = (pts, topCol, botCol) => {
        const minY = Math.min(...pts.map((p) => p[1]));
        const maxY = Math.max(...pts.map((p) => p[1]));
        const fg = ctx.createLinearGradient(pts[0][0], minY, pts[0][0], maxY);
        fg.addColorStop(0, topCol);
        fg.addColorStop(1, botCol);
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k][0], pts[k][1]);
        ctx.closePath();
        ctx.fill();
      };
      // Sườn tuyết sáng đón bình minh (vàng kem ấm -> trắng tuyết)
      drawRidgeFacet([[mindPeakX, mindPeakY], [cx - citadelW * 0.09, fy * 0.185], [cx - citadelW * 0.29, fy * 0.29], [cx - citadelW * 0.36, fy * 0.55], [mindPeakX - 4, fy * 0.48]], "rgba(255, 251, 240, 0.66)", "rgba(218, 232, 248, 0)");
      drawRidgeFacet([[w * 0.19, fy * 0.355], [w * 0.06, fy * 0.44], [w * 0.01, fy * 0.64], [w * 0.22, fy * 0.58]], "rgba(255, 249, 236, 0.50)", "rgba(214, 230, 246, 0)");
      drawRidgeFacet([[b1[0], b1[1]], [cx + (b1[0] - cx) * 0.72, fy * 0.365], [b1[0] - 30 * unit, fy * 0.56], [b1[0] + 4, fy * 0.52]], "rgba(255, 249, 236, 0.48)", "rgba(214, 230, 246, 0)");
      // Sườn đổ bóng xanh lam sâu phía phải
      drawRidgeFacet([[mindPeakX, mindPeakY], [cx + citadelW * 0.08, fy * 0.205], [cx + citadelW * 0.26, fy * 0.335], [cx + citadelW * 0.22, fy * 0.56], [mindPeakX - 4, fy * 0.48]], "rgba(28, 48, 78, 0.48)", "rgba(44, 68, 98, 0.05)");
      drawRidgeFacet([[b1[0], b1[1]], [b1[0] + (b2[0] - b1[0]) * 0.56, fy * 0.42], [b1[0] + 24 * unit, fy * 0.62], [b1[0] - 2, fy * 0.52]], "rgba(28, 46, 74, 0.42)", "rgba(44, 68, 98, 0.04)");

      // Rãnh tuyết & vỉa đá băng (alpine snow couloirs) bám dọc sườn Mount Mindolluin
      ctx.strokeStyle = "rgba(255, 253, 245, 0.44)";
      ctx.lineWidth = 1.6 * unit;
      [
        [[mindPeakX - 3 * unit, mindPeakY + 4], [mindPeakX - 24 * unit, fy * 0.28], [mindPeakX - 54 * unit, fy * 0.45]],
        [[mindPeakX - 18 * unit, fy * 0.21], [mindPeakX - 42 * unit, fy * 0.35], [mindPeakX - 72 * unit, fy * 0.50]],
        [[w * 0.19, fy * 0.36], [w * 0.14, fy * 0.46], [w * 0.08, fy * 0.56]],
      ].forEach(([p0, p1, p2]) => {
        ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.quadraticCurveTo(p1[0], p1[1], p2[0], p2[1]); ctx.stroke();
      });
      // Khe đá tối chẻ dọc sườn bóng phải tạo chất núi đá vôi thật
      ctx.strokeStyle = "rgba(22, 38, 64, 0.34)";
      ctx.lineWidth = 1.15;
      [
        [[mindPeakX + 4 * unit, mindPeakY + 6], [mindPeakX + 26 * unit, fy * 0.29], [mindPeakX + 48 * unit, fy * 0.47]],
        [[b1[0] + 2, b1[1] + 4], [b1[0] + 18 * unit, fy * 0.43], [b1[0] + 32 * unit, fy * 0.56]],
      ].forEach(([p0, p1, p2]) => {
        ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.quadraticCurveTo(p1[0], p1[1], p2[0], p2[1]); ctx.stroke();
      });

      // Phủ vân đá vôi procedural lên toàn bộ Mount Mindolluin
      applyMtStoneTex(0, mindPeakY - 4, w, fy - mindPeakY + 6, 0.16);
      ctx.restore();

      // Rim light ánh bình minh dọc sống núi
      ctx.strokeStyle = "rgba(255, 250, 236, 0.58)";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      mindPts.forEach(([px0, py0], idx) => { if (idx === 0) ctx.moveTo(px0, py0); else ctx.lineTo(px0, py0); });
      ctx.stroke();

      // 3C. CHUỖI 3 ĐÀI LỬA BÁO HIỆU GONDOR CHẠY VỀ HƯỚNG TÂY BẮC (PHẢI): Amon Dîn -> Eilenach -> Nardol (cột khói windDir = +1!)
      mtBeacons.forEach(([bcnX, bcnY, bSc]) => {
        ctx.save();
        const smG = ctx.createLinearGradient(bcnX, bcnY - 2, bcnX + 28 * bSc * unit, bcnY - 15 * bSc * unit);
        smG.addColorStop(0, `rgba(92, 104, 122, ${(0.46 * bSc).toFixed(2)})`);
        smG.addColorStop(0.55, `rgba(176, 188, 204, ${(0.24 * bSc).toFixed(2)})`);
        smG.addColorStop(1, "rgba(218, 228, 240, 0)");
        ctx.strokeStyle = smG;
        ctx.lineWidth = Math.max(1.2, 3.4 * bSc * unit);
        ctx.beginPath();
        ctx.moveTo(bcnX, bcnY - 2);
        ctx.quadraticCurveTo(bcnX + 11 * bSc * unit, bcnY - 10 * bSc * unit, bcnX + 28 * bSc * unit, bcnY - 14 * bSc * unit);
        ctx.stroke();
        ctx.restore();

        const bR = (18 * bSc + 3) * unit;
        const bcnG = ctx.createRadialGradient(bcnX, bcnY - 1.5, 0.5, bcnX, bcnY - 1.5, bR);
        bcnG.addColorStop(0, `rgba(255, 250, 212, ${(0.96 * bSc + 0.04).toFixed(2)})`);
        bcnG.addColorStop(0.32, `rgba(255, 162, 48, ${(0.66 * bSc).toFixed(2)})`);
        bcnG.addColorStop(0.68, `rgba(228, 86, 22, ${(0.18 * bSc).toFixed(2)})`);
        bcnG.addColorStop(1, "rgba(228, 86, 22, 0)");
        ctx.fillStyle = bcnG;
        ctx.beginPath(); ctx.arc(bcnX, bcnY - 1.5, bR, 0, Math.PI * 2); ctx.fill();

        ctx.fillStyle = "#2A3E58";
        ctx.fillRect(bcnX - 2.4 * bSc, bcnY - 0.5, 4.8 * bSc, 2.4 * bSc);
        ctx.fillStyle = "#FFF7CC";
        ctx.beginPath(); ctx.arc(bcnX, bcnY - 1.8 * bSc, Math.max(1.05, 1.9 * bSc), 0, Math.PI * 2); ctx.fill();
      });

      // 3D. Đồi thảo nguyên Pelennor nhiều tầng & Con đường Đá lớn (Great Road) dẫn tới Đại Cổng + Sương bình minh tách lớp
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, fy);
      ctx.lineTo(0, fy * 0.61);
      ctx.quadraticCurveTo(w * 0.16, fy * 0.56, cx - citadelW * 0.34, fy * 0.72);
      ctx.quadraticCurveTo(cx, fy * 0.77, cx + citadelW * 0.34, fy * 0.72);
      ctx.quadraticCurveTo(w * 0.84, fy * 0.56, w, fy * 0.62);
      ctx.lineTo(w, fy);
      ctx.closePath();
      const hillG = ctx.createLinearGradient(0, fy * 0.57, 0, fy);
      hillG.addColorStop(0, "#7594AE");
      hillG.addColorStop(0.48, "#56748F");
      hillG.addColorStop(1, "#38506A");
      ctx.fillStyle = hillG;
      ctx.fill();
      ctx.clip();
      // Dải nắng sớm lướt ngang thảo nguyên Pelennor phía trái
      const pelSun = ctx.createLinearGradient(0, fy * 0.58, w * 0.55, fy * 0.85);
      pelSun.addColorStop(0, "rgba(255, 242, 204, 0.24)");
      pelSun.addColorStop(1, "rgba(255, 242, 204, 0)");
      ctx.fillStyle = pelSun;
      ctx.fillRect(0, fy * 0.56, w * 0.6, fy * 0.44);
      // Ánh sông Anduin / Osgiliath lấp lánh xa phía Đông (trái) trong sương sớm Pelennor
      const osgG = ctx.createLinearGradient(0, fy * 0.68, w * 0.28, fy * 0.84);
      osgG.addColorStop(0, "rgba(255, 246, 218, 0.46)");
      osgG.addColorStop(0.55, "rgba(202, 224, 244, 0.26)");
      osgG.addColorStop(1, "rgba(140, 176, 210, 0)");
      ctx.strokeStyle = osgG;
      ctx.lineWidth = 3.2 * unit;
      ctx.beginPath();
      ctx.moveTo(0, fy * 0.70);
      ctx.bezierCurveTo(w * 0.09, fy * 0.72, w * 0.16, fy * 0.77, w * 0.26, fy * 0.81);
      ctx.stroke();

      // Bóng rừng rậm nhỏ & đồi bậc chân thành Pelennor
      ctx.fillStyle = "rgba(28, 44, 62, 0.40)";
      ctx.beginPath();
      ctx.moveTo(0, fy);
      ctx.quadraticCurveTo(w * 0.18, fy * 0.74, cx - citadelW * 0.44, fy * 0.86);
      ctx.lineTo(cx - citadelW * 0.44, fy);
      ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(w, fy);
      ctx.quadraticCurveTo(w * 0.82, fy * 0.73, cx + citadelW * 0.44, fy * 0.86);
      ctx.lineTo(cx + citadelW * 0.44, fy);
      ctx.closePath(); ctx.fill();

      // Con đường Đá lớn (Great Road of Gondor) uốn lượn từ cánh đồng Pelennor hướng thẳng vào Đại Cổng
      ctx.strokeStyle = "rgba(22, 34, 52, 0.45)";
      ctx.lineWidth = 7.0 * unit;
      ctx.beginPath();
      ctx.moveTo(cx - citadelW * 0.62, fy + 2);
      ctx.quadraticCurveTo(cx - citadelW * 0.30, fy * 0.89, cx, fy + 2);
      ctx.stroke();
      ctx.strokeStyle = "rgba(226, 232, 238, 0.38)";
      ctx.lineWidth = 3.2 * unit;
      ctx.stroke();
      ctx.restore();

      drawLotrSoftWisps([
        [cx, fy * 0.55, Math.min(w * 0.54, 380), fy * 0.10, 0, 1.0],
        [cx - citadelW * 0.38, fy * 0.68, Math.min(w * 0.28, 190), fy * 0.08, -0.04, 0.82],
        [cx + citadelW * 0.38, fy * 0.68, Math.min(w * 0.28, 190), fy * 0.08, 0.04, 0.76],
      ], "242,248,255", 0.38);

      // =====================================================================
      // LỚP 4A (HERO TRUNG TÂM): BẠCH THÀNH MINAS TIRITH 7 TẦNG ĐIÊU KHẮC SÂU
      //   • Tầng 1 ngoài cùng: ĐÁ ĐEN BẤT HOẠI (chất Orthanc) có trụ chống, chỉ đá & Đại Cổng sắt!
      //   • 6 tầng trên: Cẩm thạch trắng có vân đá, trụ chống đứng (buttresses), bóng AO, nhà vòm & tháp chuông Gondor!
      // =====================================================================
      const baseBottom = fy + 2;
      const tierCount = 7;
      const gS = citScale;

      // Cast shadow đổ xéo về bên phải (ngược hướng nắng bình minh trên-trái)
      ctx.save();
      ctx.fillStyle = "rgba(22, 38, 62, 0.30)";
      ctx.beginPath();
      ctx.moveTo(cx + citadelW * 0.14, topCitadelY + 14);
      ctx.lineTo(cx + citadelW * 0.60, baseBottom);
      ctx.lineTo(cx + citadelW * 0.36, baseBottom);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      for (let t = 0; t < tierCount; t++) {
        const frac = t / (tierCount - 1);
        const tw = citadelW * (0.27 + Math.pow(frac, 0.90) * 0.73);
        const yTop = topCitadelY + frac * (baseBottom - topCitadelY - 28 * gS);
        const tierH = (baseBottom - topCitadelY) / tierCount + 17;
        const isFirstOuterWall = t === tierCount - 1; // Tầng 1 ngoài cùng = tường đá đen bất hoại (Canon sách!)
        const archLift = (6.5 + (1 - frac) * 4.2) * gS;

        // 1. Kiến trúc nhà vòm, điện sảnh, hành lang vòm & tháp chuông Gondor đa tầng phía sau từng vòng tường
        if (t >= 1) {
          const bldgCount = Math.max(9, Math.round(tw / (11.5 * gS)));
          for (let b = 0; b < bldgCount; b++) {
            const u = (b + 0.5) / bldgCount;
            const bx = cx - tw * 0.465 + u * (tw * 0.93);
            if (Math.abs(bx - cx) < 16.5 * gS) continue;
            const curveY = yTop + 4 - 2 * u * (1 - u) * (archLift + 4);
            const isTower = (b + t * 2) % 5 === 0;
            const isDomeHall = !isTower && (b + t) % 3 === 0;
            const bh = (isTower ? (14.5 + (b % 4) * 2.1) : isDomeHall ? (8.5 + (b % 3) * 1.8) : (6.8 + ((b * 7 + t * 5) % 7))) * gS;
            const bw = (isTower ? 5.0 : isDomeHall ? 8.6 : (6.6 + ((b * 3 + t) % 4.0))) * gS;
            const isRightShade = u > 0.52;

            // Khối nhà 2 mặt sáng/tối tách rõ ánh nắng bình minh ấm vs bóng lam
            ctx.fillStyle = isRightShade ? "#9BB3CE" : "#FFFDF8";
            ctx.fillRect(bx - bw * 0.5, curveY - bh, bw * 0.52, bh + 3.5);
            ctx.fillStyle = isRightShade ? "#6A84A2" : "#C4D6E8";
            ctx.fillRect(bx + bw * 0.02, curveY - bh, bw * 0.48, bh + 3.5);

            // Cửa sổ vòm nhỏ trên tháp & điện sảnh tạo cảm giác thành phố sống động
            if (isTower || isDomeHall) {
              ctx.fillStyle = isRightShade ? "rgba(255, 224, 146, 0.72)" : "rgba(42, 66, 96, 0.48)";
              ctx.fillRect(bx - 0.8 * gS, curveY - bh + 2.4 * gS, 1.5 * gS, 3.2 * gS);
            }

            // Mái vòm tròn có đỉnh nhọn / mái chóp đá phiến xanh-lam Gondor
            ctx.fillStyle = isRightShade ? "#445E7C" : "#6C8DB0";
            if (isDomeHall) {
              ctx.beginPath(); ctx.arc(bx, curveY - bh, bw * 0.50, Math.PI, 0); ctx.fill();
              ctx.strokeStyle = "rgba(255, 252, 240, 0.58)"; ctx.lineWidth = 0.65;
              ctx.beginPath(); ctx.arc(bx, curveY - bh, bw * 0.48, Math.PI, Math.PI * 1.48); ctx.stroke();
              // Chóp nhọn nhỏ trên đỉnh mái vòm
              ctx.beginPath(); ctx.moveTo(bx, curveY - bh - bw * 0.50); ctx.lineTo(bx, curveY - bh - bw * 0.50 - 2.6 * gS); ctx.stroke();
            } else {
              const spireH = (isTower ? 8.2 : 4.4) * gS;
              ctx.beginPath();
              ctx.moveTo(bx - bw * 0.58, curveY - bh);
              ctx.lineTo(bx, curveY - bh - spireH);
              ctx.lineTo(bx + bw * 0.58, curveY - bh);
              ctx.closePath(); ctx.fill();
              // Viền nắng sớm dọc cạnh trái chóp mái
              ctx.strokeStyle = "rgba(255, 252, 242, 0.52)"; ctx.lineWidth = 0.6;
              ctx.beginPath(); ctx.moveTo(bx - bw * 0.56, curveY - bh); ctx.lineTo(bx, curveY - bh - spireH); ctx.stroke();
            }
          }
        }

        // 2. Thân tường cong theo vòng cung thành + Vân đá procedural + Trụ chống đứng (buttresses) + Bóng AO
        const traceWall = () => {
          ctx.beginPath();
          ctx.moveTo(cx - tw * 0.5, yTop + tierH);
          ctx.lineTo(cx - tw * 0.485, yTop + 4);
          ctx.quadraticCurveTo(cx, yTop - archLift, cx + tw * 0.485, yTop + 4);
          ctx.lineTo(cx + tw * 0.5, yTop + tierH);
          ctx.closePath();
        };

        ctx.save();
        traceWall();
        const wallG = ctx.createLinearGradient(cx - tw * 0.5, yTop, cx + tw * 0.5, yTop);
        if (isFirstOuterWall) {
          // Đá đen bất hoại (chất liệu Orthanc — bóng ánh thép-lam bên trái bắt nắng, sâu thẳm bên phải!)
          wallG.addColorStop(0, "#4B5D74");
          wallG.addColorStop(0.24, "#314257");
          wallG.addColorStop(0.58, "#1C2838");
          wallG.addColorStop(0.86, "#121B28");
          wallG.addColorStop(1, "#0B121C");
        } else {
          // Cẩm thạch trắng đón nắng bình minh ấm bên trái -> bóng lam lạnh bên phải + phản sáng nhẹ mép xa
          wallG.addColorStop(0, "#FFFDF6");
          wallG.addColorStop(0.26, "#F2F7FC");
          wallG.addColorStop(0.56, "#C2D5E8");
          wallG.addColorStop(0.86, "#728CA8");
          wallG.addColorStop(1, "#556E8C");
        }
        ctx.fillStyle = wallG;
        ctx.fill();
        ctx.clip();

        // Phủ vân đá cẩm thạch / đá đen procedural lên tường thành
        applyMtStoneTex(cx - tw * 0.52, yTop - archLift - 2, tw * 1.04, tierH + archLift + 4, isFirstOuterWall ? 0.24 : 0.16);

        // Bóng tụ AO ngay dưới gờ mép tường trên (tạo độ dày khối kiến trúc!)
        ctx.strokeStyle = isFirstOuterWall ? "rgba(6, 10, 18, 0.55)" : "rgba(44, 68, 98, 0.34)";
        ctx.lineWidth = 2.6 * gS;
        ctx.beginPath();
        ctx.moveTo(cx - tw * 0.49, yTop + 6.2);
        ctx.quadraticCurveTo(cx, yTop - archLift + 2.4, cx + tw * 0.49, yTop + 6.2);
        ctx.stroke();

        // Chỉ đá ngang chia tầng gạch xây
        ctx.strokeStyle = isFirstOuterWall ? "rgba(186, 212, 240, 0.16)" : "rgba(58, 84, 114, 0.18)";
        ctx.lineWidth = 0.78;
        ctx.beginPath();
        ctx.moveTo(cx - tw * 0.49, yTop + 11.5 * gS);
        ctx.quadraticCurveTo(cx, yTop - archLift + 9.2 * gS, cx + tw * 0.49, yTop + 11.5 * gS);
        ctx.stroke();

        // Trụ chống tường đứng (stone buttresses) cách đều dọc vòng tường, có cạnh sáng bên trái & khe bóng bên phải!
        const buttCount = Math.max(5, Math.round(tw / (26 * gS)));
        for (let bi = 1; bi < buttCount; bi++) {
          const u = bi / buttCount;
          const bx = cx - tw * 0.46 + u * (tw * 0.92);
          if (Math.abs(bx - cx) < 18 * gS) continue;
          const bTopY = yTop + 4 - 2 * u * (1 - u) * (archLift + 4);
          const bW = (isFirstOuterWall ? 3.0 : 2.4) * gS;
          ctx.fillStyle = isFirstOuterWall
            ? (u < 0.5 ? "rgba(104, 126, 152, 0.34)" : "rgba(12, 18, 28, 0.52)")
            : (u < 0.5 ? "rgba(255, 253, 246, 0.44)" : "rgba(68, 92, 122, 0.32)");
          ctx.fillRect(bx - bW * 0.5, bTopY + 1, bW, tierH);
          ctx.fillStyle = isFirstOuterWall ? "rgba(6, 10, 16, 0.48)" : "rgba(46, 70, 98, 0.24)";
          ctx.fillRect(bx + bW * 0.5, bTopY + 2, 1.3 * gS, tierH);
        }

        // Bóng đổ của tầng trên xuống chân tường + vệt phong hóa nước mưa nhẹ
        const botAoG = ctx.createLinearGradient(0, yTop + tierH - 12 * gS, 0, yTop + tierH);
        botAoG.addColorStop(0, "rgba(20, 34, 54, 0)");
        botAoG.addColorStop(1, isFirstOuterWall ? "rgba(6, 10, 18, 0.48)" : "rgba(38, 60, 88, 0.28)");
        ctx.fillStyle = botAoG;
        ctx.fillRect(cx - tw * 0.5, yTop + tierH - 12 * gS, tw, 12 * gS);
        ctx.restore();

        // Rim light bình minh dọc mép trên tường thành
        ctx.strokeStyle = isFirstOuterWall ? "rgba(218, 234, 252, 0.48)" : "rgba(255, 252, 244, 0.92)";
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(cx - tw * 0.485, yTop + 4);
        ctx.quadraticCurveTo(cx, yTop - archLift, cx + tw * 0.485, yTop + 4);
        ctx.stroke();

        // Tường răng cưa (merlons) sắc nét
        const merlonCount = Math.max(10, Math.round(tw / (9.5 * gS)));
        for (let m = 0; m <= merlonCount; m++) {
          const u = m / merlonCount;
          const mx = cx - tw * 0.47 + u * (tw * 0.94);
          if (Math.abs(mx - cx) < 14 * gS) continue;
          const curveY = yTop + 4 - 2 * u * (1 - u) * (archLift + 4);
          ctx.fillStyle = isFirstOuterWall ? (u < 0.5 ? "#495B72" : "#223042") : (u > 0.55 ? "#829CB8" : "#FFFDF8");
          ctx.fillRect(mx - 1.5, curveY - 2.3, 3.0, 2.7);
        }

        // Tháp góc 2 đầu mỗi vòng tường (2 diện sáng/tối + mũ chóp đá)
        if (t >= 1) {
          const bH = tierH * 0.74;
          [-1, 1].forEach((side) => {
            const bx = cx + side * (tw * 0.472);
            const bw0 = 9.0 * gS;
            ctx.fillStyle = side < 0 ? (isFirstOuterWall ? "#4A5C72" : "#FFFDF8") : (isFirstOuterWall ? "#1C2838" : "#8AA2BE");
            ctx.fillRect(bx - bw0 * 0.5, yTop - 4 * gS, bw0 * 0.55, bH);
            ctx.fillStyle = side < 0 ? (isFirstOuterWall ? "#2A394C" : "#C6D8EA") : (isFirstOuterWall ? "#101824" : "#556E8C");
            ctx.fillRect(bx + bw0 * 0.05, yTop - 4 * gS, bw0 * 0.45, bH);
            ctx.fillStyle = side < 0 ? "#86A4C4" : "#3E5674";
            ctx.beginPath();
            ctx.moveTo(bx - bw0 * 0.58, yTop - 4 * gS);
            ctx.lineTo(bx, yTop - 11.8 * gS);
            ctx.lineTo(bx + bw0 * 0.58, yTop - 4 * gS);
            ctx.closePath(); ctx.fill();
            // Viền nắng chóp tháp góc
            ctx.strokeStyle = "rgba(255, 251, 240, 0.52)"; ctx.lineWidth = 0.7;
            ctx.beginPath(); ctx.moveTo(bx - bw0 * 0.56, yTop - 4 * gS); ctx.lineTo(bx, yTop - 11.8 * gS); ctx.stroke();
          });
        }

        // Cửa sổ vòm nhỏ sáng/tối bất đối xứng
        const winN = Math.max(7, Math.round(tw / (14 * gS)));
        for (let j = 1; j < winN; j++) {
          const u = j / winN;
          const wx = cx - tw * 0.44 + u * (tw * 0.88);
          if (Math.abs(wx - cx) < 17 * gS) continue;
          const wy = yTop + 7.5 - 2 * u * (1 - u) * (archLift + 4);
          const isLitWin = u > 0.54 && (t * 3 + j) % 4 === 0;
          ctx.fillStyle = isLitWin
            ? "rgba(255, 224, 142, 0.90)"
            : (isFirstOuterWall ? "rgba(184, 212, 240, 0.24)" : "rgba(38, 62, 90, 0.42)");
          ctx.fillRect(wx - 1.0, wy, 2.0, 4.2);
        }
      }

      // =====================================================================
      // LỚP 4B: MŨI ĐÁ TRẮNG KHỔNG LỒ (THE PROW OF MINAS TIRITH) ĐA DIỆN NỨT VỈA + ĐÀI VỌNG & ĐẠI CỔNG
      // =====================================================================
      const prowTopY = topCitadelY - 5 * gS;
      const prowMidY = fy * 0.66;
      const prowFootY = baseBottom - 23 * gS;
      const prowHalfW = Math.min(28 * gS, citadelW * 0.082);

      // Contact AO sâu 2 bên sườn nơi Mũi đá chẻ xuyên 7 tầng thành (mạnh hơn ở bên phải khuất nắng!)
      ctx.fillStyle = "rgba(20, 36, 58, 0.34)";
      ctx.beginPath();
      ctx.moveTo(cx + prowHalfW * 0.62, prowTopY + (prowMidY - prowTopY) * 0.42);
      ctx.lineTo(cx + prowHalfW * 1.28, prowMidY + 8);
      ctx.lineTo(cx + prowHalfW * 0.82, prowFootY + 4);
      ctx.lineTo(cx, prowFootY);
      ctx.closePath();
      ctx.fill();

      // Nửa trái Mũi đá bắt nắng bình minh (có vân đá vôi & vỉa đá bậc!)
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cx, prowTopY);
      ctx.lineTo(cx - prowHalfW * 0.65, prowTopY + (prowMidY - prowTopY) * 0.48);
      ctx.lineTo(cx - prowHalfW, prowMidY);
      ctx.lineTo(cx - prowHalfW * 0.58, prowFootY + 4);
      ctx.lineTo(cx, prowFootY);
      ctx.closePath();
      const prowL = ctx.createLinearGradient(cx - prowHalfW, prowTopY, cx, prowFootY);
      prowL.addColorStop(0, "#FFFDF8");
      prowL.addColorStop(0.46, "#E4EEF8");
      prowL.addColorStop(1, "#9BB3CE");
      ctx.fillStyle = prowL;
      ctx.fill();
      ctx.clip();
      applyMtStoneTex(cx - prowHalfW - 2, prowTopY, prowHalfW + 4, prowFootY - prowTopY + 6, 0.22);
      // Diện vỉa đá thứ cấp tạo khối điêu khắc
      ctx.fillStyle = "rgba(136, 164, 194, 0.28)";
      ctx.beginPath();
      ctx.moveTo(cx - prowHalfW * 0.65, prowTopY + (prowMidY - prowTopY) * 0.48);
      ctx.lineTo(cx - prowHalfW * 0.22, prowMidY - 8 * gS);
      ctx.lineTo(cx - prowHalfW * 0.58, prowFootY + 4);
      ctx.lineTo(cx - prowHalfW, prowMidY);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "rgba(62, 86, 114, 0.26)"; ctx.lineWidth = 0.8;
      for (let f = 0.22; f <= 0.82; f += 0.20) {
        const yy = prowTopY + (prowFootY - prowTopY) * f;
        ctx.beginPath(); ctx.moveTo(cx, yy); ctx.lineTo(cx - prowHalfW * 0.85, yy + 7 * gS); ctx.stroke();
      }
      ctx.restore();

      // Nửa phải Mũi đá đổ bóng xanh lam sâu (có vân đá & phản sáng trời lam lạnh!)
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cx, prowTopY);
      ctx.lineTo(cx + prowHalfW * 0.65, prowTopY + (prowMidY - prowTopY) * 0.48);
      ctx.lineTo(cx + prowHalfW, prowMidY);
      ctx.lineTo(cx + prowHalfW * 0.58, prowFootY + 4);
      ctx.lineTo(cx, prowFootY);
      ctx.closePath();
      const prowR = ctx.createLinearGradient(cx, prowTopY, cx + prowHalfW, prowFootY);
      prowR.addColorStop(0, "#7E9AB8");
      prowR.addColorStop(0.52, "#4F6988");
      prowR.addColorStop(1, "#2A3E58");
      ctx.fillStyle = prowR;
      ctx.fill();
      ctx.clip();
      applyMtStoneTex(cx - 2, prowTopY, prowHalfW + 4, prowFootY - prowTopY + 6, 0.24);
      ctx.fillStyle = "rgba(22, 36, 56, 0.34)";
      ctx.beginPath();
      ctx.moveTo(cx, prowTopY + (prowMidY - prowTopY) * 0.32);
      ctx.lineTo(cx + prowHalfW * 0.48, prowMidY + 4);
      ctx.lineTo(cx + prowHalfW * 0.58, prowFootY + 4);
      ctx.lineTo(cx, prowFootY);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "rgba(18, 30, 48, 0.34)"; ctx.lineWidth = 0.8;
      for (let f = 0.20; f <= 0.80; f += 0.20) {
        const yy = prowTopY + (prowFootY - prowTopY) * f;
        ctx.beginPath(); ctx.moveTo(cx, yy); ctx.lineTo(cx + prowHalfW * 0.85, yy + 8 * gS); ctx.stroke();
      }
      ctx.restore();

      // Sống đá sắc nét chính giữa Mũi đá đón nắng bình minh + Lan can đài vọng tầng 7 trên đỉnh Mũi đá!
      ctx.strokeStyle = "rgba(255, 253, 244, 0.95)";
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(cx, prowTopY); ctx.lineTo(cx, prowFootY);
      ctx.stroke();
      // Đài vọng mũi tàu (citadel lookout parapet)
      ctx.fillStyle = "#F4F8FD";
      ctx.fillRect(cx - 5.2 * gS, prowTopY - 1.5 * gS, 5.2 * gS, 2.4 * gS);
      ctx.fillStyle = "#7A94B2";
      ctx.fillRect(cx, prowTopY - 1.5 * gS, 5.2 * gS, 2.4 * gS);

      // Đại Cổng Minas Tirith (2 tháp trống gác cổng & vòm sắt đen chạm khóa vòm giữa tường tầng 1 đen!)
      ctx.fillStyle = "#26364A";
      ctx.fillRect(cx - 18.2 * gS, baseBottom - 24 * gS, 6.6 * gS, 24 * gS);
      ctx.fillStyle = "#142030";
      ctx.fillRect(cx + 11.6 * gS, baseBottom - 24 * gS, 6.6 * gS, 24 * gS);
      // Răng cưa trên đỉnh 2 tháp cổng
      [-18.2, -15.4, 11.6, 14.4].forEach((ox) => {
        ctx.fillStyle = ox < 0 ? "#3E5066" : "#1C293B";
        ctx.fillRect(cx + ox * gS, baseBottom - 26.2 * gS, 2.2 * gS, 2.4 * gS);
      });
      ctx.fillStyle = "#192636";
      ctx.beginPath();
      ctx.moveTo(cx - 12.8 * gS, baseBottom);
      ctx.lineTo(cx - 11.8 * gS, baseBottom - 16.5 * gS);
      ctx.quadraticCurveTo(cx, baseBottom - 26.8 * gS, cx + 11.8 * gS, baseBottom - 16.5 * gS);
      ctx.lineTo(cx + 12.8 * gS, baseBottom);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#09101A";
      ctx.beginPath();
      ctx.moveTo(cx - 8.4 * gS, baseBottom);
      ctx.lineTo(cx - 8.4 * gS, baseBottom - 12.8 * gS);
      ctx.quadraticCurveTo(cx, baseBottom - 21.8 * gS, cx + 8.4 * gS, baseBottom - 12.8 * gS);
      ctx.lineTo(cx + 8.4 * gS, baseBottom);
      ctx.closePath(); ctx.fill();
      // Cánh cổng sắt Gondor có hoa văn đinh tán & vòm bạc mảnh
      ctx.strokeStyle = "rgba(218, 234, 252, 0.72)";
      ctx.lineWidth = 1.05; ctx.stroke();
      ctx.strokeStyle = "rgba(182, 208, 238, 0.32)";
      ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.moveTo(cx, baseBottom - 17 * gS); ctx.lineTo(cx, baseBottom); ctx.stroke();
      // Đuốc gác cổng 2 bên
      [-10.6 * gS, 10.6 * gS].forEach((dx) => {
        const tg = ctx.createRadialGradient(cx + dx, baseBottom - 9.2 * gS, 0.4, cx + dx, baseBottom - 9.2 * gS, 7.2 * gS);
        tg.addColorStop(0, "rgba(255, 240, 178, 0.94)");
        tg.addColorStop(0.48, "rgba(255, 166, 66, 0.38)");
        tg.addColorStop(1, "rgba(255, 166, 66, 0)");
        ctx.fillStyle = tg;
        ctx.beginPath(); ctx.arc(cx + dx, baseBottom - 9.2 * gS, 7.2 * gS, 0, Math.PI * 2); ctx.fill();
      });

      // =====================================================================
      // LỚP 4C: THÁP TRẮNG ECTHELION (ĐA TẦNG TRỤ CHỐNG & CỬA SỔ VÒM) & BẠCH THỤ GONDOR CỔ THỤ (0 ĐÈN PHA GIẢ!)
      // =====================================================================
      const towerBaseY = topCitadelY - 3 * gS;
      const towerTopY = Math.max(15, towerBaseY - 64 * gS);

      // 2 cặp tháp phụ & trụ chống bay Gothic ôm chân Sân Đài Phun Nước
      [[-17.5 * gS, 24], [17.5 * gS, 24], [-11.5 * gS, 32], [11.5 * gS, 32]].forEach(([ox, h0], idx) => {
        const bw0 = (idx < 2 ? 3.2 : 2.2) * gS;
        ctx.fillStyle = ox < 0 ? "#F8FBFF" : "#96B0CC";
        ctx.fillRect(cx + ox - bw0, towerBaseY - h0 * gS, bw0 * 1.05, h0 * gS);
        ctx.fillStyle = ox < 0 ? "#C4D6E8" : "#5E7896";
        ctx.fillRect(cx + ox + bw0 * 0.05, towerBaseY - h0 * gS, bw0 * 0.95, h0 * gS);
        ctx.fillStyle = ox < 0 ? "#82A0C2" : "#455F7E";
        ctx.beginPath();
        ctx.moveTo(cx + ox - bw0 * 1.2, towerBaseY - h0 * gS);
        ctx.lineTo(cx + ox, towerBaseY - (h0 + (idx < 2 ? 9.5 : 8.0)) * gS);
        ctx.lineTo(cx + ox + bw0 * 1.2, towerBaseY - h0 * gS);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = "rgba(255, 253, 245, 0.56)"; ctx.lineWidth = 0.65;
        ctx.beginPath();
        ctx.moveTo(cx + ox - bw0 * 1.15, towerBaseY - h0 * gS);
        ctx.lineTo(cx + ox, towerBaseY - (h0 + (idx < 2 ? 9.5 : 8.0)) * gS);
        ctx.stroke();
      });

      // Tháp Trắng Ecthelion 2 diện sáng/tối + vân đá cẩm thạch + gờ vòng đá & cửa sổ lancet bắt nắng!
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cx - 12.2 * gS, towerBaseY);
      ctx.lineTo(cx - 9.0 * gS, towerTopY + 26 * gS);
      ctx.lineTo(cx - 6.8 * gS, towerTopY + 14 * gS);
      ctx.lineTo(cx, towerTopY);
      ctx.lineTo(cx + 6.8 * gS, towerTopY + 14 * gS);
      ctx.lineTo(cx + 9.0 * gS, towerTopY + 26 * gS);
      ctx.lineTo(cx + 12.2 * gS, towerBaseY);
      ctx.closePath();
      ctx.clip();

      const twL = ctx.createLinearGradient(cx - 12 * gS, towerTopY, cx, towerBaseY);
      twL.addColorStop(0, "#FFFDF9"); twL.addColorStop(0.6, "#ECF4FB"); twL.addColorStop(1, "#D4E4F2");
      ctx.fillStyle = twL;
      ctx.fillRect(cx - 13 * gS, towerTopY, 13 * gS, towerBaseY - towerTopY + 2);

      const twR = ctx.createLinearGradient(cx, towerTopY, cx + 12 * gS, towerBaseY);
      twR.addColorStop(0, "#B8CCE2"); twR.addColorStop(0.55, "#829CB8"); twR.addColorStop(1, "#5C7694");
      ctx.fillStyle = twR;
      ctx.fillRect(cx, towerTopY, 13 * gS, towerBaseY - towerTopY + 2);

      applyMtStoneTex(cx - 13 * gS, towerTopY, 26 * gS, towerBaseY - towerTopY + 2, 0.16);

      // Chỉ đá vòng đai tháp & 3 tầng cửa sổ vòm lancet thanh mảnh
      ctx.strokeStyle = "rgba(56, 82, 114, 0.34)";
      ctx.lineWidth = 0.8;
      [0.34, 0.56, 0.78].forEach((f) => {
        const ry = towerTopY + (towerBaseY - towerTopY) * f;
        ctx.beginPath(); ctx.moveTo(cx - 12 * gS, ry); ctx.lineTo(cx + 12 * gS, ry); ctx.stroke();
      });
      [0.42, 0.64, 0.84].forEach((f, wi) => {
        const wy = towerTopY + (towerBaseY - towerTopY) * f;
        ctx.fillStyle = wi === 0 ? "rgba(255, 232, 158, 0.88)" : "rgba(42, 66, 96, 0.54)";
        ctx.fillRect(cx - 4.4 * gS, wy, 1.8 * gS, 5.2 * gS);
        ctx.fillRect(cx + 2.6 * gS, wy, 1.8 * gS, 5.2 * gS);
      });
      ctx.restore();

      // Sống cạnh giữa sáng & đường viền kiến trúc Tháp Ecthelion
      ctx.strokeStyle = "rgba(255, 253, 245, 0.88)";
      ctx.lineWidth = 0.95;
      ctx.beginPath(); ctx.moveTo(cx, towerTopY); ctx.lineTo(cx, towerBaseY); ctx.stroke();
      ctx.strokeStyle = "rgba(54, 80, 110, 0.44)";
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(cx - 12.2 * gS, towerBaseY);
      ctx.lineTo(cx - 9.0 * gS, towerTopY + 26 * gS);
      ctx.lineTo(cx - 6.8 * gS, towerTopY + 14 * gS);
      ctx.lineTo(cx, towerTopY);
      ctx.lineTo(cx + 6.8 * gS, towerTopY + 14 * gS);
      ctx.lineTo(cx + 9.0 * gS, towerTopY + 26 * gS);
      ctx.lineTo(cx + 12.2 * gS, towerBaseY);
      ctx.stroke();

      // Cột cờ & cờ vương triều Gondor bay theo windDir = +1 trên đỉnh Tháp Ecthelion
      const flagTop = Math.max(5, towerTopY - 10.5 * gS);
      ctx.strokeStyle = "#F4F8FC";
      ctx.lineWidth = 1.05;
      ctx.beginPath(); ctx.moveTo(cx, towerTopY); ctx.lineTo(cx, flagTop); ctx.stroke();
      ctx.fillStyle = "#162436";
      ctx.beginPath();
      ctx.moveTo(cx, flagTop);
      ctx.quadraticCurveTo(cx + 4.8 * gS, flagTop + 0.8 * gS, cx + 9.2 * gS, flagTop + 1.9 * gS);
      ctx.quadraticCurveTo(cx + 4.4 * gS, flagTop + 3.2 * gS, cx, flagTop + 3.8 * gS);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#F2F7FC";
      ctx.beginPath(); ctx.arc(cx + 3.2 * gS, flagTop + 1.9 * gS, 0.65 * gS, 0, Math.PI * 2); ctx.fill();

      // BẠCH THỤ GONDOR & ĐÀI PHUN NƯỚC TẦNG 7 (Cây thật thân cổ thụ uốn lượn, tán hoa trắng bạc nhiều lớp bắt nắng sớm — 0 đèn pha!)
      const treeY = towerBaseY + 4 * gS;
      ctx.save();
      // Bệ đá Đài Phun Nước (Court of the Fountain basin)
      ctx.fillStyle = "#DCE8F4";
      ctx.beginPath(); ctx.ellipse(cx, treeY + 0.8 * gS, 9.2 * gS, 2.2 * gS, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#6C98BE";
      ctx.beginPath(); ctx.ellipse(cx, treeY + 0.6 * gS, 7.2 * gS, 1.35 * gS, 0, 0, Math.PI * 2); ctx.fill();
      // Thân cây bạc sẫm cổ thụ & rễ ôm đài đá
      ctx.strokeStyle = "#364B64";
      ctx.lineWidth = 1.75 * gS;
      ctx.beginPath();
      ctx.moveTo(cx - 0.8 * gS, treeY + 0.4 * gS);
      ctx.quadraticCurveTo(cx + 0.6 * gS, treeY - 4.5 * gS, cx, treeY - 9.2 * gS);
      ctx.stroke();
      ctx.strokeStyle = "#4D6684";
      ctx.lineWidth = 1.0 * gS;
      ctx.beginPath();
      ctx.moveTo(cx, treeY - 4.8 * gS); ctx.quadraticCurveTo(cx - 4.8 * gS, treeY - 6.8 * gS, cx - 8.6 * gS, treeY - 10.8 * gS);
      ctx.moveTo(cx, treeY - 4.8 * gS); ctx.quadraticCurveTo(cx + 4.8 * gS, treeY - 6.8 * gS, cx + 8.6 * gS, treeY - 10.8 * gS);
      ctx.moveTo(cx, treeY - 7.4 * gS); ctx.quadraticCurveTo(cx - 3.6 * gS, treeY - 10.6 * gS, cx - 5.8 * gS, treeY - 13.8 * gS);
      ctx.moveTo(cx, treeY - 7.4 * gS); ctx.quadraticCurveTo(cx + 3.6 * gS, treeY - 10.6 * gS, cx + 5.8 * gS, treeY - 13.8 * gS);
      ctx.stroke();
      // Tán hoa trắng bạc 2 lớp (bóng lam dịu dưới tán + chùm hoa trắng ấm đón bình minh ở mặt trên-trái!)
      [
        [0, -12.2, 4.2, "#C4D6E8"], [-5.8, -10.8, 3.4, "#B8CCE0"], [5.8, -10.6, 3.4, "#A6BCD4"],
        [-8.0, -9.2, 2.6, "#B8CCE0"], [8.0, -9.0, 2.6, "#9EB6D0"],
        [0, -13.6, 3.8, "#FFFDF9"], [-5.4, -12.4, 3.1, "#FFFDF9"], [5.4, -12.0, 2.9, "#EDF4FB"],
        [-7.8, -10.2, 2.3, "#FFFDF9"], [7.6, -9.9, 2.2, "#E2EEF8"], [-2.8, -11.8, 3.0, "#FFFDF9"], [2.9, -11.5, 2.8, "#F2F7FC"],
      ].forEach(([bx, by, br, col]) => {
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.arc(cx + bx * gS, treeY + by * gS, br * gS, 0, Math.PI * 2); ctx.fill();
      });
      ctx.restore();

      // Tia nắng bình minh volumetric feather 4 chiều rọi chéo từ phương Đông qua Bạch Thành!
      drawLotrFeatheredRays({
        srcX: mtSunX, srcY: mtSunY,
        coreRgb: "255,252,232", midRgb: "255,240,202", edgeRgb: "212,234,252",
        alpha: 0.22, targets: [-0.28, -0.06, 0.16, 0.36], raySpread: 0.24,
      });

      // Bầy chim / Đại bàng phương Bắc bay 6-frame sống động ở merch.js!

      // Sương sớm chân tường đen Pelennor
      drawLotrSoftWisps([[cx, fy * 0.96, Math.min(w * 0.55, 360), fy * 0.08, 0, 1.0]], "244,248,254", 0.40);

      // =====================================================================
      // LỚP 5: SÀN CẨM THẠCH SÂN THƯỢNG GONDOR (fy -> h)
      //   • PHẢN CHIẾU THẬT LẬT TRỤC Y của Bạch Thành & Bầu trời bình minh in bóng mờ sang trọng trên phiến cẩm thạch ướt sương!
      //   • Vân đá cẩm thạch chéo + Mạch gạch phối cảnh + Huy hiệu 7 Sao & Vương miện Gondor khảm bạc nổi khối!
      // =====================================================================
      const mtSnapH_px = Math.max(4, Math.round(Math.min(h, fy) * bgDpr));
      const mtRefC = document.createElement("canvas");
      mtRefC.width = c.width;
      mtRefC.height = mtSnapH_px;
      const mrc = mtRefC.getContext("2d");
      mrc.translate(0, mtSnapH_px);
      mrc.scale(1, -1);
      mrc.drawImage(c, 0, 0, c.width, mtSnapH_px, 0, 0, c.width, mtSnapH_px);

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, fy, w, fh);
      ctx.clip();

      const flG = ctx.createLinearGradient(0, fy, 0, h);
      flG.addColorStop(0, "#334459");
      flG.addColorStop(0.46, "#465B75");
      flG.addColorStop(1, "#28374A");
      ctx.fillStyle = flG;
      ctx.fillRect(0, fy, w, fh);

      // Ghép bóng phản chiếu thật của Minas Tirith lên mặt cẩm thạch (mờ dần về tiền cảnh!)
      const mStrip = 2;
      const mScaleR = (fy * 0.56) / Math.max(36, fh);
      for (let dy = 0; dy < fh; dy += mStrip) {
        const tF = dy / fh;
        const srcY_px = Math.min(mtSnapH_px - 2, Math.max(0, dy * mScaleR * bgDpr));
        const srcH_px = Math.max(1, Math.min(mtSnapH_px - srcY_px, mStrip * mScaleR * bgDpr));
        ctx.globalAlpha = 0.24 * (1 - tF * 0.72);
        ctx.drawImage(mtRefC, 0, srcY_px, c.width, srcH_px, 0, fy + dy, w, mStrip + 0.5);
      }
      ctx.globalAlpha = 1;

      // Vân đá cẩm thạch tự nhiên (diagonal marble veins) + phủ hạt đá mịn
      applyMtStoneTex(0, fy, w, fh, 0.14);
      ctx.strokeStyle = "rgba(226, 240, 255, 0.11)";
      ctx.lineWidth = 0.85;
      for (let vi = 0; vi < 6; vi++) {
        const vx0 = (vi * 0.20 - 0.05) * w;
        ctx.beginPath();
        ctx.moveTo(vx0, fy);
        ctx.bezierCurveTo(vx0 + 28 * unit, fy + fh * 0.36, vx0 - 14 * unit, fy + fh * 0.68, vx0 + 46 * unit, h);
        ctx.stroke();
      }

      // Đường mạch cẩm thạch tụ điểm (có khe tối & mép bắt sáng mảnh tạo cảm giác phiến đá thật)
      const vpY = fy - fh * 1.65;
      for (let i = -5; i <= 5; i++) {
        const bx = cx + i * (w / 5.4);
        const tx = cx + (bx - cx) * ((fy - vpY) / (h - vpY));
        ctx.strokeStyle = "rgba(12, 20, 34, 0.34)";
        ctx.lineWidth = 1.25;
        ctx.beginPath(); ctx.moveTo(tx, fy); ctx.lineTo(bx, h); ctx.stroke();
        ctx.strokeStyle = "rgba(226, 240, 255, 0.12)";
        ctx.lineWidth = 0.7;
        ctx.beginPath(); ctx.moveTo(tx + 0.9, fy); ctx.lineTo(bx + 0.9, h); ctx.stroke();
      }
      [0.34, 0.68].forEach((rf) => {
        const ly = fy + fh * rf;
        ctx.strokeStyle = "rgba(12, 20, 34, 0.28)"; ctx.lineWidth = 1.0;
        ctx.beginPath(); ctx.moveTo(0, ly); ctx.lineTo(w, ly); ctx.stroke();
        ctx.strokeStyle = "rgba(226, 240, 255, 0.10)"; ctx.lineWidth = 0.7;
        ctx.beginPath(); ctx.moveTo(0, ly + 0.9); ctx.lineTo(w, ly + 0.9); ctx.stroke();
      });

      const marbleSheen = ctx.createLinearGradient(0, fy, w, h);
      marbleSheen.addColorStop(0, "rgba(255, 252, 240, 0.10)");
      marbleSheen.addColorStop(0.35, "rgba(224, 240, 255, 0.14)");
      marbleSheen.addColorStop(0.68, "rgba(180, 212, 244, 0.04)");
      marbleSheen.addColorStop(1, "rgba(255, 255, 255, 0.02)");
      ctx.fillStyle = marbleSheen;
      ctx.fillRect(0, fy, w, fh);

      // Huy hiệu 7 ngôi sao Gondor khảm bạc-vàng nổi khối tinh tế trên nền đá cẩm thạch (đúng vị trí Canon!)
      const medRx = Math.min(w * 0.29, 142);
      const medRy = fh * 0.35;
      const medY = fy + fh * 0.50;
      ctx.strokeStyle = "rgba(12, 20, 32, 0.42)";
      ctx.lineWidth = 2.0;
      ctx.beginPath(); ctx.ellipse(cx, medY + 1.0, medRx, medRy, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = "rgba(232, 244, 255, 0.48)";
      ctx.lineWidth = 1.15;
      ctx.beginPath(); ctx.ellipse(cx, medY, medRx, medRy, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = "rgba(232, 244, 255, 0.22)";
      ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.ellipse(cx, medY, medRx * 0.78, medRy * 0.78, 0, 0, Math.PI * 2); ctx.stroke();
      // 7 ngôi sao 4 cánh khảm bạc chạy vòng cung trên huy hiệu
      for (let k = -3; k <= 3; k++) {
        const ang = -Math.PI * 0.5 + k * 0.34;
        const sx = cx + Math.cos(ang) * (medRx * 0.89);
        const sy = medY + Math.sin(ang) * (medRy * 0.89);
        const sr = k === 0 ? 3.2 : 2.2;
        ctx.fillStyle = k === 0 ? "rgba(255, 248, 224, 0.94)" : "rgba(238, 248, 255, 0.84)";
        ctx.beginPath();
        ctx.moveTo(sx, sy - sr); ctx.lineTo(sx + sr * 0.28, sy - sr * 0.28);
        ctx.lineTo(sx + sr, sy); ctx.lineTo(sx + sr * 0.28, sy + sr * 0.28);
        ctx.lineTo(sx, sy + sr); ctx.lineTo(sx - sr * 0.28, sy + sr * 0.28);
        ctx.lineTo(sx - sr, sy); ctx.lineTo(sx - sr * 0.28, sy - sr * 0.28);
        ctx.closePath(); ctx.fill();
      }

      const pHalo = ctx.createRadialGradient(cx, fy + fh * 0.45, 6, cx, fy + fh * 0.45, Math.min(w * 0.44, 230));
      pHalo.addColorStop(0, "rgba(255, 251, 240, 0.44)");
      pHalo.addColorStop(0.52, "rgba(164, 204, 244, 0.18)");
      pHalo.addColorStop(1, "rgba(164, 204, 244, 0)");
      ctx.fillStyle = pHalo;
      ctx.fillRect(0, fy, w, fh);
      ctx.restore();
      if (typeof releaseCanvas === "function") releaseCanvas(mtRefC);

      const rimMT = ctx.createLinearGradient(0, 0, w, 0);
      rimMT.addColorStop(0, "rgba(164, 204, 244, 0.14)");
      rimMT.addColorStop(0.5, "rgba(255, 252, 242, 0.68)");
      rimMT.addColorStop(1, "rgba(164, 204, 244, 0.14)");
      ctx.fillStyle = rimMT;
      ctx.fillRect(0, fy, w, 1.3);

      // =====================================================================
      // LỚP 6: HẬU KỲ — VÂN GIẤY MÀU NƯỚC / FILM GRAIN 128×128 (SEED CỐ ĐỊNH) + VIGNETTE DỊU
      // =====================================================================
      if (typeof releaseCanvas === "function") releaseCanvas(mtStoneTile);

      const mtGrain = document.createElement("canvas");
      mtGrain.width = 128; mtGrain.height = 128;
      const gctx = mtGrain.getContext("2d");
      const gImg = gctx.createImageData(128, 128);
      const gd = gImg.data;
      for (let gi = 0; gi < gd.length; gi += 4) {
        const v = Math.floor(110 + mtRand() * 36);
        gd[gi] = v;
        gd[gi + 1] = v + 1;
        gd[gi + 2] = v + 2;
        gd[gi + 3] = 255;
      }
      gctx.putImageData(gImg, 0, 0);
      ctx.save();
      ctx.globalCompositeOperation = "overlay";
      ctx.globalAlpha = 0.036;
      const gPat = ctx.createPattern(mtGrain, "repeat");
      if (gPat) {
        ctx.fillStyle = gPat;
        ctx.fillRect(0, 0, w, h);
      }
      ctx.restore();
      if (typeof releaseCanvas === "function") releaseCanvas(mtGrain);

      const mtVig = ctx.createRadialGradient(cx, h * 0.48, Math.min(w, h) * 0.36, cx, h * 0.50, Math.max(w, h) * 0.78);
      mtVig.addColorStop(0, "rgba(26, 40, 62, 0)");
      mtVig.addColorStop(1, "rgba(26, 40, 62, 0.24)");
      ctx.fillStyle = mtVig;
      ctx.fillRect(0, 0, w, h);

      return _storeCabinetBgCache(cacheKey, c);
    }

    // -------------------------------------------------------------------------
    // SCENE B: RIVENDELL (midnight) v182 — ĐỢT 3 ULTRA MATTE PAINTING (ALAN LEE WATERCOLOR × ART NOUVEAU)
    //   • Canon 100%: Rừng SỒI & DẺ GAI LÁ THU (Oak & Beech) + THÔNG / LINH SAM NÚI CAO (0 Mallorn tròn!) · Dòng suối xiết BRUINEN (Loudwater) có ghềnh đá bọt trắng!
    //   • 1) Phản chiếu nước thật cắt lát theo sóng xiết (Wave-Displaced Real Reflection): chụp toàn bộ Trăng, Hẻm Sương Mù, Rừng sồi, Thác, Điện Tiên & Cầu Vòm rồi cắt lát 1.5px uốn sóng mạnh dọc Bruinen!
    //   • 2) Chất liệu đá phiến hẻm núi & đá kiến trúc Tiên procedural (128×128 PRNG) phủ overlay trong clip() + vệt rêu ẩm quanh chân thác
    //   • 3) Kiến trúc Art Nouveau Điện Vòm Tiên Tộc (Last Homely House) điêu khắc sâu: mái cong sống trăng bạc, đố kính cửa sổ vòm, lan can vòm chạm thủng, bóng AO dưới mái hiên & ánh đèn ấm hắt lên gầm mái
    //   • 4) Dãy Hẻm Sương Mù (Misty Mountains) có diện tuyết bắt trăng bạc bên sườn phải vs bóng lam sâu + Thác Bruinen nhiều gờ đá bắn bọt trắng
    //   • 5) Dòng suối xiết Bruinen có đá ngầm ven bờ, cặp sóng chảy xiết 3D (bụng tối + đỉnh bọt bạc), ghềnh đá rẽ bọt chữ V & bờ đá rêu phủ vân đá!
    // -------------------------------------------------------------------------
    if (isMid) {
      const {
        canyonHalf, rvMoonX, rvMoonY, rvSc, bridgeSpan,
        wfLeftTopX, wfLeftBotX, wfRightTopX, wfRightBotX,
        sanctUL, sanctLL, sanctUR, sanctLR, rvRapidRocks,
      } = M;

      // PRNG cố định & nhiễu địa chất đa tần phá cạnh thẳng vector (0 Math.random!)
      let rvSeed = 0x52495645;
      const rvRand = () => {
        rvSeed = (rvSeed * 1664525 + 1013904223) >>> 0;
        return rvSeed / 4294967296;
      };
      const rvNoise = (t, off = 0) =>
        Math.sin(t * 7.2 + off) * 0.50 +
        Math.sin(t * 16.9 + off * 1.8) * 0.32 +
        Math.cos(t * 31.1 + off * 2.4) * 0.18;

      // Procedural Slate & Elven Stone Tile (128×128 PRNG) — hạt đá phiến xanh-xám & thớ nứt xóa sạch mảng bệt vector
      const rvStoneTile = document.createElement("canvas");
      rvStoneTile.width = 128; rvStoneTile.height = 128;
      const rstCtx = rvStoneTile.getContext("2d");
      const rstImg = rstCtx.createImageData(128, 128);
      const rstd = rstImg.data;
      for (let gi = 0; gi < rstd.length; gi += 4) {
        const r0 = rvRand();
        const speck = r0 < 0.08 ? -40 : r0 > 0.92 ? 34 : (r0 - 0.5) * 40;
        const bv = Math.max(0, Math.min(255, Math.round(126 + speck)));
        rstd[gi] = Math.max(0, bv - 3);
        rstd[gi + 1] = bv;
        rstd[gi + 2] = Math.min(255, bv + 5);
        rstd[gi + 3] = 255;
      }
      rstCtx.putImageData(rstImg, 0, 0);
      rstCtx.strokeStyle = "rgba(18, 36, 66, 0.34)";
      rstCtx.lineWidth = 0.78;
      for (let ci = 0; ci < 20; ci++) {
        const sx = rvRand() * 128, sy = rvRand() * 128;
        rstCtx.beginPath();
        rstCtx.moveTo(sx, sy);
        rstCtx.lineTo(sx + (rvRand() - 0.5) * 22, sy + 4 + rvRand() * 12);
        rstCtx.stroke();
      }
      const rvStonePat = ctx.createPattern(rvStoneTile, "repeat");

      const applyRvStoneTex = (x0, y0, tw, th, alpha = 0.20) => {
        if (!rvStonePat) return;
        ctx.save();
        ctx.globalCompositeOperation = "overlay";
        ctx.globalAlpha = alpha;
        ctx.fillStyle = rvStonePat;
        ctx.fillRect(x0, y0, tw, th);
        ctx.restore();
      };

      // =====================================================================
      // LỚP 1: BẦU TRỜI ĐÊM IMLADRIS 6 MỐC + DẢI NGÂN HÀ KÉP + TRĂNG LƯỠI LIỀM BẠC
      // =====================================================================
      const skyG = ctx.createLinearGradient(0, 0, 0, fy);
      skyG.addColorStop(0, "#050B18");
      skyG.addColorStop(0.22, "#0B162C");
      skyG.addColorStop(0.46, "#122648");
      skyG.addColorStop(0.70, "#1B3A68");
      skyG.addColorStop(0.88, "#264F82");
      skyG.addColorStop(1, "#35669A");
      ctx.fillStyle = skyG;
      ctx.fillRect(0, 0, w, fy);

      ctx.save();
      ctx.translate(cx - w * 0.04, fy * 0.25);
      ctx.rotate(-0.20);
      ctx.scale(1.65, 0.36);
      const mwR = Math.min(w * 0.44, 320);
      const mwG = ctx.createRadialGradient(0, 0, 6, 0, 0, mwR);
      mwG.addColorStop(0, "rgba(196, 232, 255, 0.24)");
      mwG.addColorStop(0.42, "rgba(136, 178, 246, 0.11)");
      mwG.addColorStop(1, "rgba(112, 174, 240, 0)");
      ctx.fillStyle = mwG;
      ctx.beginPath(); ctx.arc(0, 0, mwR, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      const starTotal = isWide ? 156 : 112;
      for (let i = 0; i < starTotal; i++) {
        const sx = rvRand() * w;
        const sy = 7 + rvRand() * (fy * 0.54);
        const sr = i % 13 === 0 ? 1.62 : i % 4 === 0 ? 0.96 : 0.54;
        ctx.fillStyle = i % 9 === 0 ? "rgba(255, 246, 214, 0.94)" : i % 5 === 0 ? "rgba(232, 248, 255, 0.90)" : "rgba(176, 214, 255, 0.56)";
        ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
        if (i % 25 === 0) {
          ctx.strokeStyle = "rgba(230, 246, 255, 0.66)";
          ctx.lineWidth = 0.65;
          ctx.beginPath();
          ctx.moveTo(sx - 4.2, sy); ctx.lineTo(sx + 4.2, sy);
          ctx.moveTo(sx, sy - 4.2); ctx.lineTo(sx, sy + 4.2);
          ctx.stroke();
        }
      }

      // Trăng lưỡi liềm bạc tỏa hào quang 2 tầng + ánh sáng tro (earthshine) mờ phần đĩa tối
      const mGlow = ctx.createRadialGradient(rvMoonX, rvMoonY, 3, rvMoonX, rvMoonY, 86);
      mGlow.addColorStop(0, "rgba(244, 251, 255, 0.72)");
      mGlow.addColorStop(0.36, "rgba(148, 210, 255, 0.26)");
      mGlow.addColorStop(1, "rgba(148, 210, 255, 0)");
      ctx.fillStyle = mGlow;
      ctx.beginPath(); ctx.arc(rvMoonX, rvMoonY, 86, 0, Math.PI * 2); ctx.fill();

      ctx.save();
      ctx.translate(rvMoonX, rvMoonY);
      ctx.rotate(-0.36);
      ctx.fillStyle = "rgba(128, 174, 224, 0.12)";
      ctx.beginPath(); ctx.arc(0, 0, 13.0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#F8FCFF";
      ctx.beginPath();
      ctx.arc(0, 0, 13.4, 0.56, Math.PI * 2 - 0.56, false);
      ctx.quadraticCurveTo(-1.8, 0, Math.cos(0.56) * 13.4, Math.sin(0.56) * 13.4);
      ctx.closePath(); ctx.fill();
      ctx.restore();

      // =====================================================================
      // LỚP 2: MÂY ĐÊM VIỀN BẠC ALPHA-OFFSET (ĐÓN TRĂNG PHÍA PHẢI, GIÓ windDir = +1)
      // =====================================================================
      drawLotrSoftWisps([
        [cx - w * 0.26, fy * 0.14, Math.min(w * 0.22, 165), 8.4, -0.04, 0.85],
        [cx + w * 0.12, fy * 0.11, Math.min(w * 0.20, 150), 7.5, -0.02, 0.72],
        [cx - w * 0.04, fy * 0.28, Math.min(w * 0.24, 180), 9.4, -0.02, 0.62],
      ], "156,210,255", 0.16);

      const rvCloudL = {
        topCol: "#305486", midCol: "#1B335B", botCol: "#0D1B36",
        shadeCol: "rgba(5,12,28,0.48)", bounceCol: "rgba(134,196,252,0.18)",
        rimCol: "rgba(232,246,255,0.78)", glowRgb: "174,224,255", glowAlpha: 0.24,
        sunDir: 1, alpha: 0.88, variant: 0,
      };
      const rvCloudR = {
        topCol: "#365D94", midCol: "#1E3863", botCol: "#0F1E3A",
        shadeCol: "rgba(5,12,28,0.44)", bounceCol: "rgba(182,226,255,0.22)",
        rimCol: "rgba(246,252,255,0.82)", glowRgb: "204,236,255", glowAlpha: 0.30,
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

      // =====================================================================
      // LỚP 3: DÃY HẺM SƯƠNG MÙ (MISTY MOUNTAINS) ĐA DIỆN TUYẾT TRĂNG BẠC + VÁCH ĐÁ HẺM NÚI IMLADRIS & THÁC BRUINEN
      // =====================================================================
      const farMistyPts = [];
      const mSteps = 32;
      for (let i = 0; i <= mSteps; i++) {
        const u = i / mSteps;
        const dip = Math.exp(-Math.pow((u - 0.50) / 0.20, 2)) * (fy * 0.14);
        const py0 = fy * 0.36 + dip + rvNoise(u * 4.5, 1.4) * (fy * 0.068);
        farMistyPts.push([u * w, py0]);
      }
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, fy);
      farMistyPts.forEach(([px0, py0]) => ctx.lineTo(px0, py0));
      ctx.lineTo(w, fy); ctx.closePath();
      const farMG = ctx.createLinearGradient(0, fy * 0.28, 0, fy * 0.82);
      farMG.addColorStop(0, "rgba(44, 82, 134, 0.78)");
      farMG.addColorStop(0.52, "rgba(24, 50, 90, 0.82)");
      farMG.addColorStop(1, "rgba(18, 38, 70, 0.44)");
      ctx.fillStyle = farMG;
      ctx.fill();
      ctx.clip();

      // Diện tuyết bắt ánh trăng bạc bên sườn hướng về `rvMoonX` & rãnh đá bóng tối trên dãy Misty Mountains
      for (let p = 3; p < mSteps - 3; p += 5) {
        const [pkX, pkY] = farMistyPts[p];
        const [rtX, rtY] = farMistyPts[p + 2];
        const snowG = ctx.createLinearGradient(pkX, pkY, rtX, pkY + 46 * unit);
        snowG.addColorStop(0, "rgba(222, 242, 255, 0.34)");
        snowG.addColorStop(0.55, "rgba(150, 202, 248, 0.12)");
        snowG.addColorStop(1, "rgba(24, 50, 90, 0)");
        ctx.fillStyle = snowG;
        ctx.beginPath();
        ctx.moveTo(pkX, pkY); ctx.lineTo(rtX, rtY); ctx.lineTo(rtX - 10 * unit, pkY + 48 * unit); ctx.lineTo(pkX - 6 * unit, pkY + 34 * unit);
        ctx.closePath(); ctx.fill();
      }
      applyRvStoneTex(0, fy * 0.26, w, fy * 0.56, 0.12);
      ctx.restore();

      // Viền tuyết ánh trăng bạc mảnh dọc đỉnh núi Hẻm Sương Mù
      ctx.strokeStyle = "rgba(216, 240, 255, 0.42)";
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      farMistyPts.forEach(([px0, py0], idx) => { if (idx === 0) ctx.moveTo(px0, py0); else ctx.lineTo(px0, py0); });
      ctx.stroke();

      // Tầng núi trung cảnh ôm lấy cửa khe thung lũng + vân đá phiến
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cx - canyonHalf * 1.42, fy);
      ctx.lineTo(cx - canyonHalf * 0.82, fy * 0.48 + rvNoise(0.2, 3.2) * 7);
      ctx.lineTo(cx - canyonHalf * 0.30, fy * 0.62 + rvNoise(0.5, 3.2) * 5);
      ctx.lineTo(cx, fy * 0.69);
      ctx.lineTo(cx + canyonHalf * 0.32, fy * 0.58 + rvNoise(0.8, 3.2) * 6);
      ctx.lineTo(cx + canyonHalf * 0.84, fy * 0.45 + rvNoise(1.1, 3.2) * 7);
      ctx.lineTo(cx + canyonHalf * 1.42, fy);
      ctx.closePath();
      ctx.fillStyle = "rgba(14, 32, 64, 0.88)";
      ctx.fill();
      ctx.clip();
      applyRvStoneTex(cx - canyonHalf * 1.42, fy * 0.44, canyonHalf * 2.84, fy * 0.56, 0.16);
      ctx.restore();

      // Quầng sương trăng xanh lam bồng bềnh trong lòng khe thung lũng (Center Safe Zone êm dịu!)
      const rivGlow = ctx.createRadialGradient(cx, fy * 0.62, 10, cx, fy * 0.62, Math.max(canyonHalf * 1.55, 195));
      rivGlow.addColorStop(0, "rgba(186, 228, 255, 0.34)");
      rivGlow.addColorStop(0.55, "rgba(128, 192, 248, 0.13)");
      rivGlow.addColorStop(1, "rgba(128, 192, 248, 0)");
      ctx.fillStyle = rivGlow;
      ctx.fillRect(0, 0, w, fy);

      // 3B. Vách đá hẻm núi Rivendell 2 bên (phá cạnh đa tần + vân đá phiến + thớ địa chất + rêu ẩm ven thác!)
      const drawOrganicCliff = (isLeft) => {
        const innerFoot = isLeft ? cx - canyonHalf * 0.82 : cx + canyonHalf * 0.82;
        const innerMid = isLeft ? cx - canyonHalf * 1.02 : cx + canyonHalf * 1.02;
        const innerTop = isLeft ? cx - canyonHalf * 1.24 : cx + canyonHalf * 1.24;
        const outerMid = isLeft ? innerTop * 0.52 : w - (w - innerTop) * 0.52;
        const sOff = isLeft ? 1.7 : 5.3;
        const pts = isLeft
          ? [
              [0, fy * 0.22], [outerMid * 0.55, fy * 0.26 + rvNoise(0.3, sOff) * 5], [outerMid, fy * 0.31 + rvNoise(0.6, sOff) * 5],
              [innerTop, fy * 0.35], [innerMid, fy * 0.46 + rvNoise(0.9, sOff) * 4], [innerMid + canyonHalf * 0.12, fy * 0.64],
              [innerFoot, fy * 0.82], [innerFoot + canyonHalf * 0.08, fy], [0, fy],
            ]
          : [
              [w, fy * 0.20], [w - (w - outerMid) * 0.55, fy * 0.25 + rvNoise(0.3, sOff) * 5], [outerMid, fy * 0.30 + rvNoise(0.6, sOff) * 5],
              [innerTop, fy * 0.34], [innerMid, fy * 0.45 + rvNoise(0.9, sOff) * 4], [innerMid - canyonHalf * 0.12, fy * 0.63],
              [innerFoot, fy * 0.81], [innerFoot - canyonHalf * 0.08, fy], [w, fy],
            ];
        ctx.save();
        ctx.beginPath();
        pts.forEach(([px0, py0], i) => { if (i === 0) ctx.moveTo(px0, py0); else ctx.lineTo(px0, py0); });
        ctx.closePath();
        const cliffG = ctx.createLinearGradient(0, fy * 0.18, 0, fy);
        cliffG.addColorStop(0, "#12264A");
        cliffG.addColorStop(0.52, "#0B1934");
        cliffG.addColorStop(1, "#061022");
        ctx.fillStyle = cliffG;
        ctx.fill();
        ctx.clip();

        // Diện vách bắt ánh trăng lam dịu & ánh đèn vàng hắt nhẹ từ các Điện Tiên
        const warmWallG = ctx.createRadialGradient(
          isLeft ? sanctLL[0] : sanctLR[0], isLeft ? sanctLL[1] + 10 : sanctLR[1] + 10, 6,
          isLeft ? sanctLL[0] : sanctLR[0], isLeft ? sanctLL[1] + 10 : sanctLR[1] + 10, 68 * rvSc
        );
        warmWallG.addColorStop(0, "rgba(255, 198, 108, 0.22)");
        warmWallG.addColorStop(0.6, "rgba(182, 118, 62, 0.08)");
        warmWallG.addColorStop(1, "rgba(10, 22, 46, 0)");
        ctx.fillStyle = warmWallG;
        ctx.fillRect(isLeft ? 0 : innerTop - 40, fy * 0.20, isLeft ? innerFoot + 30 : w - innerTop + 50, fy * 0.82);

        // Vân đá phiến procedural & thớ đá phân tầng
        applyRvStoneTex(isLeft ? 0 : innerTop - 40, fy * 0.20, isLeft ? innerFoot + 30 : w - innerTop + 50, fy * 0.82, 0.22);
        ctx.strokeStyle = isLeft ? "rgba(182, 224, 255, 0.16)" : "rgba(154, 204, 248, 0.13)";
        ctx.lineWidth = 0.95;
        for (let k = 0; k < 6; k++) {
          const ly = fy * (0.31 + k * 0.12);
          ctx.beginPath();
          ctx.moveTo(isLeft ? 0 : innerFoot - 12, ly);
          ctx.quadraticCurveTo(isLeft ? innerTop * 0.5 : w - (w - innerTop) * 0.5, ly + (isLeft ? 8 : -7), isLeft ? innerFoot + 12 : w, ly + 4);
          ctx.stroke();
        }
        // Rêu đêm ẩm ướt bám trên sườn đá hẻm núi
        ctx.fillStyle = "rgba(18, 56, 52, 0.34)";
        ctx.beginPath();
        ctx.ellipse(isLeft ? innerMid - 10 : innerMid + 10, fy * 0.58, 22 * rvSc, 7 * rvSc, isLeft ? 0.3 : -0.3, 0, Math.PI * 2);
        ctx.ellipse(isLeft ? innerFoot - 14 : innerFoot + 14, fy * 0.84, 24 * rvSc, 8 * rvSc, isLeft ? 0.2 : -0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Gờ đá bắt ánh trăng bạc dọc sườn hẻm
        ctx.strokeStyle = isLeft ? "rgba(198, 234, 255, 0.46)" : "rgba(164, 210, 250, 0.32)";
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        pts.slice(0, 8).forEach(([px0, py0], i) => { if (i === 0) ctx.moveTo(px0, py0); else ctx.lineTo(px0, py0); });
        ctx.stroke();

        // Lớp vách tiền cảnh đậm hơn có vân đá tạo chiều sâu
        ctx.save();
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
        ctx.fillStyle = "#071226";
        ctx.fill();
        ctx.clip();
        applyRvStoneTex(isLeft ? 0 : innerFoot - 30, fy * 0.50, isLeft ? innerFoot + 10 : w - innerFoot + 30, fy * 0.52, 0.18);
        ctx.restore();
      };
      drawOrganicCliff(true);
      drawOrganicCliff(false);

      // 3C. Thác Bruinen đổ tầng hữu cơ nhiều gờ đá bắn bọt trắng bạc + sương chân thác
      const drawTieredCascade = (tiers) => {
        ctx.save();
        tiers.forEach(({ x0, y0, x1, y1, wTop, wBot }) => {
          const midX = (x0 + x1) * 0.5 + (x1 >= x0 ? 3 : -3);
          const midY = (y0 + y1) * 0.5;
          // Quầng nước tối ẩm trên vách đá phía sau thác (wet rock shadow)
          ctx.fillStyle = "rgba(4, 12, 26, 0.42)";
          ctx.beginPath();
          ctx.moveTo(x0 - wTop * 0.85, y0);
          ctx.quadraticCurveTo(midX - wBot * 0.68, midY, x1 - wBot * 0.75, y1);
          ctx.lineTo(x1 + wBot * 0.75, y1);
          ctx.quadraticCurveTo(midX + wBot * 0.68, midY, x0 + wTop * 0.85, y0);
          ctx.closePath(); ctx.fill();

          const wg = ctx.createLinearGradient(x0, y0, x1, y1);
          wg.addColorStop(0, "rgba(206, 238, 255, 0.24)");
          wg.addColorStop(0.22, "rgba(196, 234, 255, 0.54)");
          wg.addColorStop(0.74, "rgba(154, 214, 255, 0.48)");
          wg.addColorStop(1, "rgba(236, 250, 255, 0.72)");
          ctx.fillStyle = wg;
          ctx.beginPath();
          ctx.moveTo(x0 - wTop * 0.5, y0);
          ctx.quadraticCurveTo(midX - wBot * 0.42, midY, x1 - wBot * 0.5, y1);
          ctx.lineTo(x1 + wBot * 0.5, y1);
          ctx.quadraticCurveTo(midX + wBot * 0.42, midY, x0 + wTop * 0.5, y0);
          ctx.closePath(); ctx.fill();

          // Các sợi tia nước mảnh đổ vỡ theo chiều cao thác
          ctx.strokeStyle = "rgba(246, 252, 255, 0.70)";
          ctx.lineWidth = 0.92;
          [-0.28, -0.06, 0.14, 0.30].forEach((f, fi) => {
            ctx.beginPath();
            ctx.moveTo(x0 + wTop * f, y0 + 1.5);
            ctx.quadraticCurveTo(midX + wBot * f * 0.88 + (fi % 2 === 0 ? 1.2 : -1.2), midY, x1 + wBot * f, y1 - 2);
            ctx.stroke();
          });

          // Đệm bọt trắng nổi tại gờ đá giữa tầng thác & chân thác
          const midFoam = ctx.createRadialGradient(midX, midY, 1, midX, midY, wBot * 0.72);
          midFoam.addColorStop(0, "rgba(244, 252, 255, 0.54)");
          midFoam.addColorStop(1, "rgba(182, 224, 255, 0)");
          ctx.fillStyle = midFoam;
          ctx.beginPath(); ctx.ellipse(midX, midY, wBot * 0.72, 3.2, 0, 0, Math.PI * 2); ctx.fill();

          const splashR = Math.max(15, wBot * 1.62);
          ctx.save();
          ctx.translate(x1, y1);
          ctx.scale(1.46, 0.50);
          const spG = ctx.createRadialGradient(0, 0, 1, 0, 0, splashR);
          spG.addColorStop(0, "rgba(242, 251, 255, 0.74)");
          spG.addColorStop(0.55, "rgba(174, 222, 255, 0.28)");
          spG.addColorStop(1, "rgba(174, 222, 255, 0)");
          ctx.fillStyle = spG;
          ctx.beginPath(); ctx.arc(0, 0, splashR, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        });
        ctx.restore();
      };

      const wfMidLX = (wfLeftTopX + wfLeftBotX) * 0.5;
      const wfMidRX = (wfRightTopX + wfRightBotX) * 0.5;
      drawTieredCascade([
        { x0: wfLeftTopX, y0: fy * 0.47, x1: wfMidLX, y1: fy * 0.67, wTop: 4.8, wBot: 10.6 },
        { x0: wfMidLX + 4, y0: fy * 0.68, x1: wfLeftBotX, y1: fy - 1, wTop: 8.4, wBot: 18.6 },
      ]);
      drawTieredCascade([
        { x0: wfRightTopX, y0: fy * 0.46, x1: wfMidRX, y1: fy * 0.66, wTop: 5.0, wBot: 11.0 },
        { x0: wfMidRX - 4, y0: fy * 0.67, x1: wfRightBotX, y1: fy - 1, wTop: 8.6, wBot: 19.0 },
      ]);

      // =====================================================================
      // LỚP 3D (CANON 100% IMLADRIS): RỪNG SỒI & DẺ GAI LÁ THU (OAK & BEECH) + THÔNG / LINH SAM HỮU CƠ (0 MALLORN TRÒN!)
      // =====================================================================
      const drawImladrisPine = (px0, py0, sc) => {
        ctx.save();
        ctx.translate(px0, py0);
        ctx.scale(sc, sc);
        ctx.fillStyle = "#061124";
        ctx.fillRect(-1.4, -19, 2.8, 21);
        const tiers = [
          { y: -27.5, hw: 3.8, h: 7.5, lean: 0.4 },
          { y: -22.0, hw: 5.8, h: 7.8, lean: -0.5 },
          { y: -16.0, hw: 7.6, h: 7.8, lean: 0.6 },
          { y: -10.0, hw: 9.2, h: 7.6, lean: -0.4 },
          { y: -4.2,  hw: 10.6, h: 7.4, lean: 0.5 },
        ];
        tiers.forEach((tr) => {
          ctx.fillStyle = "#08172E";
          ctx.beginPath();
          ctx.moveTo(0, tr.y - tr.h);
          ctx.quadraticCurveTo(tr.hw * 0.52, tr.y - tr.h * 0.25, tr.hw + tr.lean, tr.y + 1.4);
          ctx.quadraticCurveTo(tr.hw * 0.40, tr.y - 1.0, 0, tr.y + 0.7);
          ctx.quadraticCurveTo(-tr.hw * 0.40, tr.y - 1.0, -tr.hw + tr.lean, tr.y + 1.4);
          ctx.quadraticCurveTo(-tr.hw * 0.52, tr.y - tr.h * 0.25, 0, tr.y - tr.h);
          ctx.closePath(); ctx.fill();
          // Mép cành bên phải bắt ánh trăng bạc thanh thoát
          ctx.fillStyle = "rgba(176, 220, 255, 0.22)";
          ctx.beginPath();
          ctx.moveTo(0, tr.y - tr.h);
          ctx.quadraticCurveTo(tr.hw * 0.50, tr.y - tr.h * 0.28, tr.hw * 0.94 + tr.lean, tr.y + 1.0);
          ctx.quadraticCurveTo(tr.hw * 0.38, tr.y - 0.8, 0, tr.y - 0.8);
          ctx.closePath(); ctx.fill();
        });
        ctx.restore();
      };

      const drawAutumnOakBeech = (tx, ty, sc, warmSide = 1, seedIdx = 0) => {
        ctx.save();
        ctx.translate(tx, ty);
        ctx.scale(sc, sc);

        // Thân & các cành cổ thụ uốn cong tự nhiên kiểu sồi/dẻ gai già Imladris
        ctx.strokeStyle = "#1D1314";
        ctx.lineWidth = 3.0;
        ctx.beginPath();
        ctx.moveTo(0, 12);
        ctx.quadraticCurveTo(warmSide * 2.0, 2, 0, -8.5);
        ctx.stroke();
        ctx.strokeStyle = "rgba(182, 132, 84, 0.34)";
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(warmSide * 1.1, 10);
        ctx.quadraticCurveTo(warmSide * 2.5, 2, warmSide * 0.8, -8);
        ctx.stroke();

        ctx.strokeStyle = "#1D1314";
        ctx.lineWidth = 1.55;
        ctx.beginPath();
        ctx.moveTo(0, -4); ctx.quadraticCurveTo(-8.5, -10.5, -13.5, -15.5);
        ctx.moveTo(0, -5); ctx.quadraticCurveTo(7.5, -11, 12.5, -16.5);
        ctx.moveTo(0, -7); ctx.quadraticCurveTo(warmSide * 2.2, -14.5, warmSide * 3.2, -22);
        ctx.stroke();

        // Tán lá đa cụm phân tầng (8 cụm bất đối xứng: nền bóng sâu -> lá thu đồng đỏ/russet -> bắt đèn Tiên ấm -> viền trăng bạc)
        const clusters = [
          [-13.5, -15.2, 11.2, 6.8],
          [11.5, -16.2, 10.8, 6.8],
          [-1.0, -23.0, 13.0, 8.2],
          [5.5, -20.5, 9.6, 6.2],
          [-7.5, -11.2, 10.4, 6.0],
          [7.2, -11.8, 10.0, 5.8],
          [seedIdx % 2 === 0 ? -15.8 : 14.8, -9.2, 8.0, 5.0],
          [seedIdx % 2 === 0 ? 13.5 : -13.5, -12.5, 7.6, 4.8],
        ];
        ctx.fillStyle = "#1A1220";
        clusters.forEach(([cx0, cy0, rx0, ry0]) => {
          ctx.beginPath(); ctx.ellipse(cx0, cy0 + 2.0, rx0 * 1.05, ry0 * 1.02, 0, 0, Math.PI * 2); ctx.fill();
        });
        clusters.forEach(([cx0, cy0, rx0, ry0], ci) => {
          const isWarmEdge = (warmSide > 0 && cx0 >= -2) || (warmSide < 0 && cx0 <= 2);
          const cg = ctx.createRadialGradient(
            cx0 + warmSide * rx0 * 0.28, cy0 + (isWarmEdge ? 1.4 : -1.4), 1,
            cx0, cy0, rx0
          );
          if (isWarmEdge) {
            cg.addColorStop(0, ci % 2 === 0 ? "rgba(226, 142, 60, 0.90)" : "rgba(202, 104, 42, 0.86)");
            cg.addColorStop(0.56, "rgba(126, 56, 30, 0.80)");
            cg.addColorStop(1, "rgba(34, 20, 28, 0.88)");
          } else {
            cg.addColorStop(0, "rgba(142, 70, 44, 0.80)");
            cg.addColorStop(0.58, "rgba(66, 34, 38, 0.84)");
            cg.addColorStop(1, "rgba(18, 22, 44, 0.90)");
          }
          ctx.fillStyle = cg;
          ctx.beginPath(); ctx.ellipse(cx0, cy0, rx0, ry0, (ci - 3) * 0.07, 0, Math.PI * 2); ctx.fill();
        });
        // Đốm lá thu bắt ánh đèn Tiên rực ấm ở mặt trong tán
        ctx.fillStyle = "rgba(248, 190, 96, 0.60)";
        [[warmSide * 7.5, -14.2, 4.4, 2.6], [warmSide * 2.4, -19.5, 5.0, 2.7], [warmSide * 10.5, -10.2, 3.6, 2.2], [warmSide * 4.5, -11.4, 3.4, 2.0]].forEach(([lx, ly, rlx, rly]) => {
          ctx.beginPath(); ctx.ellipse(lx, ly, rlx, rly, warmSide * 0.15, 0, Math.PI * 2); ctx.fill();
        });
        // Rim ánh trăng bạc mảnh trên đỉnh tán lá
        ctx.strokeStyle = "rgba(202, 234, 255, 0.38)";
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.arc(-1, -23, 12.2, -Math.PI * 0.82, -Math.PI * 0.14);
        ctx.stroke();
        ctx.restore();
      };

      // Rừng thông & linh sam bám dọc đỉnh vách đá hẻm núi
      [
        [w * 0.04, fy * 0.25, 1.04 * rvSc], [sanctUL[0] * 0.62, fy * 0.30, 0.90 * rvSc], [cx - canyonHalf * 1.24, fy * 0.37, 0.82 * rvSc],
        [cx + canyonHalf * 1.24, fy * 0.36, 0.82 * rvSc], [w - sanctUL[0] * 0.62, fy * 0.29, 0.90 * rvSc], [w * 0.96, fy * 0.23, 1.04 * rvSc],
      ].forEach(([px0, py0, sc]) => drawImladrisPine(px0, py0, sc));

      // Rừng sồi & dẻ gai lá thu ôm sát các thềm vách đá xung quanh Điện Tiên
      drawAutumnOakBeech(sanctUL[0] - 26 * rvSc, sanctUL[1] + 24 * rvSc, 0.94 * rvSc, 1, 0);
      drawAutumnOakBeech(sanctLL[0] - 22 * rvSc, sanctLL[1] + 22 * rvSc, 1.02 * rvSc, 1, 1);
      drawAutumnOakBeech(sanctUR[0] + 26 * rvSc, sanctUR[1] + 24 * rvSc, 0.94 * rvSc, -1, 2);
      drawAutumnOakBeech(sanctLR[0] + 22 * rvSc, sanctLR[1] + 22 * rvSc, 1.02 * rvSc, -1, 3);
      if (isWide) {
        drawAutumnOakBeech(w * 0.08, fy * 0.62, 1.12 * rvSc, 1, 4);
        drawAutumnOakBeech(w * 0.92, fy * 0.61, 1.12 * rvSc, -1, 5);
        drawImladrisPine(w * 0.14, fy * 0.44, 0.96 * rvSc);
        drawImladrisPine(w * 0.86, fy * 0.43, 0.96 * rvSc);
      }

      // =====================================================================
      // LỚP 4A (HERO): CỤM ĐIỆN VÒM TIÊN TỘC (LAST HOMELY HOUSE — ART NOUVEAU / ALAN LEE ĐIÊU KHẮC SÂU!)
      // =====================================================================
      const drawElvenSanctuary = (px0, py0, sc, tall = false) => {
        ctx.save();
        ctx.translate(px0, py0);
        ctx.scale(sc, sc);

        // Quầng ánh đèn Tiên ấm lan ra không khí đêm xung quanh sảnh
        const ambG = ctx.createRadialGradient(0, 11, 4, 0, 11, 56);
        ambG.addColorStop(0, "rgba(255, 212, 122, 0.52)");
        ambG.addColorStop(0.54, "rgba(255, 174, 72, 0.16)");
        ambG.addColorStop(1, "rgba(255, 174, 72, 0)");
        ctx.fillStyle = ambG;
        ctx.beginPath(); ctx.arc(0, 11, 56, 0, Math.PI * 2); ctx.fill();

        // Hai cánh hành lang bên + vân đá kiến trúc
        ctx.save();
        ctx.fillStyle = "#0F2244";
        ctx.fillRect(-39, 8, 78, 19);
        ctx.beginPath(); ctx.rect(-39, 8, 78, 19); ctx.clip();
        applyRvStoneTex(-40, 8, 80, 20, 0.18);
        ctx.restore();
        ctx.strokeStyle = "rgba(186, 224, 255, 0.46)";
        ctx.lineWidth = 0.85;
        ctx.strokeRect(-39, 8, 78, 19);

        // Mái chóp cong Art Nouveau nhiều lớp (sườn phải bắt trăng bạc, sườn trái tối lam + gân sống mái!)
        const spireH = tall ? -43 : -32;
        const roofG = ctx.createLinearGradient(-30, spireH, 30, 2);
        roofG.addColorStop(0, "#102446");
        roofG.addColorStop(0.52, "#1E4276");
        roofG.addColorStop(1, "#3B6EA8");
        ctx.fillStyle = roofG;
        ctx.strokeStyle = "rgba(214, 240, 255, 0.84)";
        ctx.lineWidth = 1.05;
        ctx.beginPath();
        ctx.moveTo(-33, 2);
        ctx.quadraticCurveTo(-10, -11, 0, spireH);
        ctx.quadraticCurveTo(10, -11, 33, 2);
        ctx.closePath(); ctx.fill(); ctx.stroke();

        // Gân sống mái cong thanh thoát & chóp đỉnh vương miện Tiên
        ctx.strokeStyle = "rgba(196, 232, 255, 0.42)";
        ctx.lineWidth = 0.72;
        ctx.beginPath();
        ctx.moveTo(0, spireH); ctx.lineTo(0, 1);
        ctx.moveTo(0, spireH); ctx.quadraticCurveTo(-5, -8, -16, 1.5);
        ctx.moveTo(0, spireH); ctx.quadraticCurveTo(5, -8, 16, 1.5);
        ctx.stroke();

        // 2 mái vòm tháp nhỏ hai cánh
        [-29, 29].forEach((sx) => {
          ctx.fillStyle = sx > 0 ? "#244A80" : "#142B52";
          ctx.beginPath();
          ctx.moveTo(sx - 11.5, 8);
          ctx.quadraticCurveTo(sx, -11, sx + 11.5, 8);
          ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(sx, -5); ctx.lineTo(sx, -9.5); ctx.stroke();
        });

        ctx.strokeStyle = "rgba(222, 244, 255, 0.86)";
        ctx.lineWidth = 1.0;
        ctx.beginPath(); ctx.moveTo(0, spireH); ctx.lineTo(0, spireH - 9.5); ctx.stroke();

        // Thân chính sảnh đá + bóng AO dưới gầm mái & ánh đèn hắt ấm nhẹ lên gờ hiên!
        ctx.save();
        ctx.beginPath(); ctx.rect(-24, 1, 48, 26); ctx.clip();
        const wallG = ctx.createLinearGradient(-24, 1, 24, 1);
        wallG.addColorStop(0, "#0A1832"); wallG.addColorStop(0.55, "#11254A"); wallG.addColorStop(1, "#1D3B6C");
        ctx.fillStyle = wallG;
        ctx.fillRect(-24, 1, 48, 26);
        applyRvStoneTex(-24, 1, 48, 26, 0.18);
        ctx.fillStyle = "rgba(4, 10, 22, 0.56)";
        ctx.fillRect(-24, 1, 48, 3.2);
        ctx.restore();

        // Ban công đá & hàng cột vòm chạm hoa văn Tiên tộc (Elven arcade) đỡ sảnh trên vách đá!
        ctx.fillStyle = "#162E56";
        ctx.fillRect(-41, 26, 82, 4.4);
        ctx.strokeStyle = "rgba(210, 236, 255, 0.50)";
        ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.moveTo(-41, 26); ctx.lineTo(41, 26); ctx.stroke();

        ctx.fillStyle = "#08142A";
        [-35, -18, 0, 18, 35].forEach((cx0) => {
          ctx.fillRect(cx0 - 2.4, 30.4, 4.8, 34);
          ctx.fillStyle = "rgba(182, 222, 255, 0.24)";
          ctx.fillRect(cx0 + 1.2, 30.4, 1.0, 34);
          ctx.fillStyle = "#08142A";
        });
        ctx.strokeStyle = "rgba(182, 222, 255, 0.42)";
        ctx.lineWidth = 0.9;
        [-26.5, -9, 9, 26.5].forEach((ax0) => {
          ctx.beginPath(); ctx.arc(ax0, 38.5, 7.0, Math.PI, 0, false); ctx.stroke();
          ctx.beginPath(); ctx.arc(ax0, 38.5, 4.4, Math.PI, 0, false); ctx.stroke();
        });

        // 5 cửa sổ vòm nhọn Art Nouveau sáng vàng ấm + đố kính mảnh kiểu Rivendell!
        [-29, -12.5, 0, 12.5, 29].forEach((wx, idx) => {
          const wy = (idx === 0 || idx === 4) ? 16 : 13;
          const wg = ctx.createRadialGradient(wx, wy, 1, wx, wy, 11.5);
          wg.addColorStop(0, "rgba(255, 246, 196, 0.98)");
          wg.addColorStop(0.48, "rgba(255, 194, 88, 0.46)");
          wg.addColorStop(1, "rgba(255, 194, 88, 0)");
          ctx.fillStyle = wg;
          ctx.beginPath(); ctx.arc(wx, wy, 11.5, 0, Math.PI * 2); ctx.fill();

          ctx.fillStyle = "#FFEEB6";
          ctx.beginPath();
          ctx.moveTo(wx - 3.3, wy + 9.2);
          ctx.lineTo(wx - 3.3, wy - 1);
          ctx.quadraticCurveTo(wx, wy - 7.2, wx + 3.3, wy - 1);
          ctx.lineTo(wx + 3.3, wy + 9.2);
          ctx.closePath(); ctx.fill();
          // Đố kính Art Nouveau mảnh bên trong cửa sổ sáng
          ctx.strokeStyle = "rgba(96, 62, 28, 0.56)";
          ctx.lineWidth = 0.55;
          ctx.beginPath();
          ctx.moveTo(wx, wy - 5.2); ctx.lineTo(wx, wy + 9.0);
          ctx.moveTo(wx - 3.0, wy + 2.2); ctx.lineTo(wx + 3.0, wy + 2.2);
          ctx.stroke();
        });
        ctx.restore();
      };

      drawElvenSanctuary(sanctUL[0], sanctUL[1], 0.80 * rvSc, true);
      drawElvenSanctuary(sanctLL[0], sanctLL[1], 0.96 * rvSc, false);
      drawElvenSanctuary(sanctUR[0], sanctUR[1], 0.82 * rvSc, true);
      drawElvenSanctuary(sanctLR[0], sanctLR[1], 0.94 * rvSc, false);
      if (w >= 620) {
        drawElvenSanctuary(w * 0.09, fy * 0.55, 0.72 * rvSc, true);
        drawElvenSanctuary(w * 0.91, fy * 0.54, 0.72 * rvSc, true);
      }

      // 2 cụm tán dẻ gai thu tiền cảnh thấp 2 rìa dưới tạo lớp chồng sâu
      drawAutumnOakBeech(Math.max(18, sanctLL[0] - 32 * rvSc), fy - 6 * rvSc, 0.86 * rvSc, 1, 6);
      drawAutumnOakBeech(Math.min(w - 18, sanctLR[0] + 32 * rvSc), fy - 6 * rvSc, 0.86 * rvSc, -1, 7);

      // =====================================================================
      // LỚP 4B: CÂY CẦU ĐÁ VÒM TIÊN TỘC (VÂN ĐÁ + LAN CAN CHẠM VÒM + TRỤ ĐÈN UỐN CONG)
      // =====================================================================
      const bridgeTop = fy - Math.min(46, fy * 0.13);
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cx - bridgeSpan, fy + 2);
      ctx.quadraticCurveTo(cx, bridgeTop + 6, cx + bridgeSpan, fy + 2);
      ctx.lineTo(cx + bridgeSpan, fy - 11.5);
      ctx.quadraticCurveTo(cx, bridgeTop - 8.5, cx - bridgeSpan, fy - 11.5);
      ctx.closePath();
      const brG = ctx.createLinearGradient(cx - bridgeSpan, fy, cx + bridgeSpan, fy);
      brG.addColorStop(0, "#0C1C3A");
      brG.addColorStop(0.50, "#17315C");
      brG.addColorStop(1, "#0E2142");
      ctx.fillStyle = brG;
      ctx.fill();
      ctx.save();
      ctx.clip();
      applyRvStoneTex(cx - bridgeSpan, bridgeTop - 10, bridgeSpan * 2, fy - bridgeTop + 14, 0.22);
      // Bóng tối sâu dọc mép trong vòm gầm cầu (arch soffit shadow)
      ctx.strokeStyle = "rgba(4, 10, 24, 0.72)";
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(cx - bridgeSpan, fy + 1);
      ctx.quadraticCurveTo(cx, bridgeTop + 5.5, cx + bridgeSpan, fy + 1);
      ctx.stroke();
      ctx.restore();

      ctx.strokeStyle = "rgba(206, 236, 255, 0.78)";
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Hoa văn lan can vòm nhỏ dọc thân cầu đá Tiên tộc
      ctx.strokeStyle = "rgba(176, 218, 252, 0.40)";
      ctx.lineWidth = 0.78;
      ctx.beginPath();
      ctx.moveTo(cx - bridgeSpan * 0.94, fy - 5.5);
      ctx.quadraticCurveTo(cx, bridgeTop - 1.2, cx + bridgeSpan * 0.94, fy - 5.5);
      ctx.stroke();
      for (let bi = -5; bi <= 5; bi++) {
        const u = (bi + 5.5) / 11;
        const bx = cx - bridgeSpan * 0.88 + u * (bridgeSpan * 1.76);
        const topY = (1 - u) * (1 - u) * (fy - 11.5) + 2 * (1 - u) * u * (bridgeTop - 8.5) + u * u * (fy - 11.5);
        ctx.beginPath();
        ctx.moveTo(bx, topY + 0.8); ctx.lineTo(bx, topY + 6.2);
        ctx.stroke();
      }
      ctx.restore();

      const bridgeLanternXs = [];
      [-0.68, -0.26, 0.26, 0.68].forEach((f) => {
        const lx = cx + bridgeSpan * f;
        bridgeLanternXs.push(lx);
        const tCurve = (f + 1) * 0.5;
        const archY = (1 - tCurve) * (1 - tCurve) * (fy - 11.5) + 2 * (1 - tCurve) * tCurve * (bridgeTop - 8.5) + tCurve * tCurve * (fy - 11.5);
        const ly = archY - 6.0;
        ctx.strokeStyle = "rgba(196, 232, 255, 0.68)";
        ctx.lineWidth = 1.05;
        ctx.beginPath();
        ctx.moveTo(lx, archY);
        ctx.quadraticCurveTo(lx + (f < 0 ? -1.8 : 1.8), archY - 3.5, lx, ly);
        ctx.stroke();
        const lg = ctx.createRadialGradient(lx, ly, 0.8, lx, ly, 13.5);
        lg.addColorStop(0, "rgba(255, 244, 186, 0.98)");
        lg.addColorStop(0.48, "rgba(255, 192, 88, 0.44)");
        lg.addColorStop(1, "rgba(255, 192, 88, 0)");
        ctx.fillStyle = lg;
        ctx.beginPath(); ctx.arc(lx, ly, 13.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#FFF8DA";
        ctx.beginPath(); ctx.arc(lx, ly, 1.8, 0, Math.PI * 2); ctx.fill();
      });

      // Tia ánh trăng volumetric feather 4 chiều rọi từ Trăng xuống lòng hẻm Bruinen
      drawLotrFeatheredRays({
        srcX: rvMoonX, srcY: rvMoonY,
        coreRgb: "234,248,255", midRgb: "162,214,255", edgeRgb: "114,174,242",
        alpha: 0.18, targets: [-0.22, -0.02, 0.16], raySpread: 0.24,
      });

      drawSoaringBird(cx - canyonHalf * 0.36, fy * 0.29, 0.42, -0.10, "#9CC8F4", 0.56);
      drawSoaringBird(cx + canyonHalf * 0.22, fy * 0.25, 0.32, 0.08, "#B4D8FA", 0.48);

      // =====================================================================
      // LỚP 5 (CANON 100% ULTRA): DÒNG SUỐI XIẾT BRUINEN (LOUDWATER, fy -> h)
      //   • PHẢN CHIẾU THẬT CẮT LÁT THEO SÓNG XIẾT (Wave-Displaced Real Reflection): chụp toàn bộ cảnh phía trên
      //     (Cầu vòm, 4 đèn cầu vàng, Điện Tiên, Rừng sồi thu, Thác & Trăng) lật Y uốn sóng mạnh dọc mặt suối xiết!
      //   • Đá ngầm ven bờ · Cặp sóng chảy xiết 3D (bụng tối + đỉnh sáng) · Ghềnh đá bọt trắng chữ V phủ vân đá phiến!
      // =====================================================================
      const rvSnapH_px = Math.max(4, Math.round(Math.min(h, fy + 2) * bgDpr));
      const rvRefC = document.createElement("canvas");
      rvRefC.width = c.width;
      rvRefC.height = rvSnapH_px;
      const rrctx = rvRefC.getContext("2d");
      rrctx.translate(0, rvSnapH_px);
      rrctx.scale(1, -1);
      rrctx.drawImage(c, 0, 0, c.width, rvSnapH_px, 0, 0, c.width, rvSnapH_px);

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, fy, w, fh);
      ctx.clip();

      const flG = ctx.createLinearGradient(0, fy, 0, h);
      flG.addColorStop(0, "#081224");
      flG.addColorStop(0.46, "#12294C");
      flG.addColorStop(1, "#060D1A");
      ctx.fillStyle = flG;
      ctx.fillRect(0, fy, w, fh);

      // Ghép phản chiếu thật cắt lát 1.5px dịch sóng xiết mạnh (đặc trưng suối chảy xiết Loudwater!)
      const rStripH = 1.5;
      const rScaleRatio = (fy * 0.68) / Math.max(36, fh);
      for (let dy = 0; dy < fh; dy += rStripH) {
        const t = dy / fh;
        const srcY_px = Math.min(rvSnapH_px - 2, Math.max(0, dy * rScaleRatio * bgDpr));
        const srcH_px = Math.max(1, Math.min(rvSnapH_px - srcY_px, rStripH * rScaleRatio * bgDpr));
        const dispX = Math.sin(dy * 0.72 + 0.4) * (1.8 + t * 6.8) + Math.cos(dy * 1.92) * (0.9 + t * 2.6);
        ctx.globalAlpha = 0.62 - t * 0.30;
        ctx.drawImage(rvRefC, 0, srcY_px, c.width, srcH_px, dispX - 10, fy + dy, w + 20, rStripH + 0.6);
      }
      ctx.globalAlpha = 1;

      // Lớp nước xanh đêm hấp thụ nhẹ + bóng tối gầm cầu đổ xuống đầu nguồn suối
      const rvTintG = ctx.createLinearGradient(0, fy, 0, h);
      rvTintG.addColorStop(0, "rgba(4, 12, 28, 0.36)");
      rvTintG.addColorStop(0.42, "rgba(10, 26, 54, 0.32)");
      rvTintG.addColorStop(1, "rgba(4, 10, 24, 0.58)");
      ctx.fillStyle = rvTintG;
      ctx.fillRect(0, fy, w, fh);

      // Đá cuội ngầm ẩn mờ dưới làn nước đêm ven bờ suối Bruinen
      [
        [cx - canyonHalf * 0.74, fy + fh * 0.28, 16 * unit, 4.4 * unit],
        [cx - canyonHalf * 0.30, fy + fh * 0.74, 18 * unit, 4.8 * unit],
        [cx + canyonHalf * 0.44, fy + fh * 0.76, 17 * unit, 4.6 * unit],
        [cx + canyonHalf * 0.78, fy + fh * 0.30, 15 * unit, 4.2 * unit],
      ].forEach(([sx, sy, srx, sry]) => {
        const sg = ctx.createRadialGradient(sx, sy, 2, sx, sy, srx);
        sg.addColorStop(0, "rgba(4, 12, 26, 0.56)");
        sg.addColorStop(0.65, "rgba(14, 34, 66, 0.24)");
        sg.addColorStop(1, "rgba(14, 34, 66, 0)");
        ctx.fillStyle = sg;
        ctx.beginPath(); ctx.ellipse(sx, sy, srx, sry, -0.08, 0, Math.PI * 2); ctx.fill();
      });

      // Vệt sáng ĐÈN TIÊN (4 đèn cầu + 2 điện Tiên thấp) vỡ thành dải lấp lánh đè nhẹ trên phản chiếu thật
      const warmRefSources = [
        ...bridgeLanternXs.map((x) => [x, 0.90]),
        [sanctLL[0], 0.68],
        [sanctLR[0], 0.68],
      ];
      warmRefSources.forEach(([rx, strength], sIdx) => {
        for (let k = 0; k < 5; k++) {
          const frac = (k + 0.45) / 5.4;
          const ry = fy + 4 + frac * (fh - 9);
          const drift = Math.sin(k * 2.3 + sIdx * 1.7) * (4 + frac * 7);
          const len = (5 + frac * 11) * strength;
          ctx.strokeStyle = k % 2 === 0
            ? `rgba(255, 240, 178, ${(0.58 * (1 - frac * 0.45) * strength).toFixed(2)})`
            : `rgba(255, 202, 108, ${(0.40 * (1 - frac * 0.45) * strength).toFixed(2)})`;
          ctx.lineWidth = 0.88 + frac * 0.55;
          ctx.beginPath();
          ctx.moveTo(rx + drift - len * 0.5, ry);
          ctx.quadraticCurveTo(rx + drift, ry + (k % 2 === 0 ? 1.1 : -1.1), rx + drift + len * 0.5, ry);
          ctx.stroke();
        }
      });

      // Các dải dòng chảy xiết (Bruinen rushing current streamlines) cong từ 2 chân thác & gầm cầu đổ ra tiền cảnh
      const drawCurrentStreak = (xTop, xBot, curveDx, alpha, lw, colRgb = "224,244,255") => {
        const cg = ctx.createLinearGradient(xTop, fy, xBot, h);
        cg.addColorStop(0, `rgba(${colRgb}, ${(alpha * 0.76).toFixed(2)})`);
        cg.addColorStop(0.50, `rgba(${colRgb}, ${alpha.toFixed(2)})`);
        cg.addColorStop(1, `rgba(${colRgb}, ${(alpha * 0.22).toFixed(2)})`);
        ctx.strokeStyle = cg;
        ctx.lineWidth = lw;
        ctx.beginPath();
        ctx.moveTo(xTop, fy + 1);
        ctx.quadraticCurveTo((xTop + xBot) * 0.5 + curveDx, fy + fh * 0.50, xBot, h);
        ctx.stroke();
      };

      drawCurrentStreak(wfLeftBotX, cx - canyonHalf * 0.96, 10, 0.54, 1.50);
      drawCurrentStreak(wfLeftBotX + 12, cx - canyonHalf * 0.56, 8, 0.42, 1.08);
      drawCurrentStreak(cx - canyonHalf * 0.22, cx - canyonHalf * 0.34, -8, 0.46, 1.22);
      drawCurrentStreak(cx + 4, cx + canyonHalf * 0.08, 12, 0.50, 1.28);
      drawCurrentStreak(wfRightBotX - 10, cx + canyonHalf * 0.52, -8, 0.42, 1.08);
      drawCurrentStreak(wfRightBotX, cx + canyonHalf * 0.94, -10, 0.54, 1.50);

      // 16 CẶP SÓNG CHẢY XIẾT 3D (BỤNG SÓNG TỐI + ĐỈNH BỌT BẠC SÁNG) dọc dòng Bruinen
      for (let i = 0; i < 16; i++) {
        const tR = (i + 0.35) / 16;
        const ry = fy + 4 + tR * (fh - 8);
        const rxOff = Math.sin(i * 2.65) * Math.min(w * 0.36, canyonHalf * 1.42);
        const glen = (8 + (i % 4) * 5.2) * (0.72 + tR * 0.58);
        const sag = i % 2 === 0 ? -1.4 : 1.4;
        ctx.strokeStyle = `rgba(3, 10, 24, ${(0.42 + tR * 0.22).toFixed(2)})`;
        ctx.lineWidth = (i % 3 === 0 ? 1.55 : 1.15);
        ctx.beginPath();
        ctx.moveTo(cx + rxOff - glen * 0.52, ry + 1.35);
        ctx.quadraticCurveTo(cx + rxOff, ry + 1.35 + sag, cx + rxOff + glen * 0.52, ry + 1.85);
        ctx.stroke();

        ctx.strokeStyle = i % 3 === 0 ? "rgba(244, 252, 255, 0.64)" : "rgba(186, 228, 255, 0.42)";
        ctx.lineWidth = i % 3 === 0 ? 1.15 : 0.84;
        ctx.beginPath();
        ctx.moveTo(cx + rxOff - glen * 0.5, ry);
        ctx.quadraticCurveTo(cx + rxOff, ry + sag, cx + rxOff + glen * 0.5, ry + 0.6);
        ctx.stroke();
      }

      // GHỀNH ĐÁ GIỮA DÒNG SUỐI XIẾT PHỦ VÂN ĐÁ PHIẾN + VỆT BỌT TRẮNG RẼ NƯỚC CHỮ V (WHITEWATER FOAM WAKES!)
      const drawRapidBoulder = (bx, by, sc) => {
        ctx.save();
        ctx.translate(bx, by);
        ctx.scale(sc, sc);

        const wakeG = ctx.createLinearGradient(0, -4, 0, 24);
        wakeG.addColorStop(0, "rgba(246, 252, 255, 0.84)");
        wakeG.addColorStop(0.50, "rgba(196, 232, 255, 0.46)");
        wakeG.addColorStop(1, "rgba(176, 220, 252, 0)");
        ctx.strokeStyle = wakeG;
        ctx.lineWidth = 1.75;
        ctx.beginPath();
        ctx.moveTo(-9.2, -1); ctx.quadraticCurveTo(-15.5, 7, -22, 19);
        ctx.moveTo(9.2, -1);  ctx.quadraticCurveTo(15.5, 7, 22, 19);
        ctx.stroke();

        const foamG = ctx.createRadialGradient(0, -1, 2, 0, 1, 17);
        foamG.addColorStop(0, "rgba(246, 252, 255, 0.70)");
        foamG.addColorStop(0.55, "rgba(192, 230, 255, 0.26)");
        foamG.addColorStop(1, "rgba(192, 230, 255, 0)");
        ctx.fillStyle = foamG;
        ctx.beginPath(); ctx.ellipse(0, 1.2, 17, 6.4, 0, 0, Math.PI * 2); ctx.fill();

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(-11.5, 2.5);
        ctx.lineTo(-8.2, -4.4);
        ctx.lineTo(-1, -7.2);
        ctx.lineTo(7.2, -4.6);
        ctx.lineTo(11.5, 2.5);
        ctx.quadraticCurveTo(0, 4.6, -11.5, 2.5);
        ctx.closePath();
        const rockG = ctx.createLinearGradient(-11.5, -7, 11.5, 4);
        rockG.addColorStop(0, "#081428");
        rockG.addColorStop(0.55, "#193258");
        rockG.addColorStop(1, "#3E6696");
        ctx.fillStyle = rockG;
        ctx.fill();
        ctx.clip();
        applyRvStoneTex(-12, -8, 24, 14, 0.28);
        ctx.restore();

        ctx.strokeStyle = "rgba(232, 246, 255, 0.74)";
        ctx.lineWidth = 0.95;
        ctx.beginPath();
        ctx.moveTo(-1, -7.2); ctx.lineTo(7.2, -4.6); ctx.lineTo(10.8, 1.5);
        ctx.stroke();
        ctx.strokeStyle = "rgba(248, 253, 255, 0.84)";
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(-11.8, 2.4); ctx.quadraticCurveTo(0, 5.0, 11.8, 2.4);
        ctx.stroke();
        ctx.restore();
      };

      (rvRapidRocks || []).forEach(([rx0, ry0, rsc]) => drawRapidBoulder(rx0, ry0, rsc * unit));

      // Bờ đá rêu 2 góc tiền cảnh phủ vân đá đóng khung dòng chảy Bruinen
      const bankRockW = Math.min(w * 0.145, 76);
      [true, false].forEach((isL) => {
        ctx.save();
        ctx.beginPath();
        if (isL) {
          ctx.moveTo(-2, h + 2); ctx.lineTo(-2, fy + fh * 0.18);
          ctx.quadraticCurveTo(bankRockW * 0.54, fy + fh * 0.44, bankRockW, h + 2);
        } else {
          ctx.moveTo(w + 2, h + 2); ctx.lineTo(w + 2, fy + fh * 0.20);
          ctx.quadraticCurveTo(w - bankRockW * 0.54, fy + fh * 0.45, w - bankRockW, h + 2);
        }
        ctx.closePath();
        ctx.fillStyle = "#050E1E";
        ctx.fill();
        ctx.clip();
        applyRvStoneTex(isL ? 0 : w - bankRockW, fy, bankRockW + 4, fh + 4, 0.22);
        ctx.restore();
      });
      ctx.restore();
      if (typeof releaseCanvas === "function") releaseCanvas(rvRefC);

      const rimRV = ctx.createLinearGradient(0, 0, w, 0);
      rimRV.addColorStop(0, "rgba(120, 182, 245, 0.16)");
      rimRV.addColorStop(0.5, "rgba(216, 242, 255, 0.62)");
      rimRV.addColorStop(1, "rgba(120, 182, 245, 0.16)");
      ctx.fillStyle = rimRV;
      ctx.fillRect(0, fy, w, 1.25);

      // =====================================================================
      // LỚP 6: HẬU KỲ — VÂN GIẤY MÀU NƯỚC / FILM GRAIN 128×128 (SEED CỐ ĐỊNH) + VIGNETTE ĐÊM DỊU
      // =====================================================================
      if (typeof releaseCanvas === "function") releaseCanvas(rvStoneTile);

      const rvGrain = document.createElement("canvas");
      rvGrain.width = 128; rvGrain.height = 128;
      const rgctx = rvGrain.getContext("2d");
      const rgImg = rgctx.createImageData(128, 128);
      const rgd = rgImg.data;
      for (let gi = 0; gi < rgd.length; gi += 4) {
        const v = Math.floor(110 + rvRand() * 36);
        rgd[gi] = v - 1;
        rgd[gi + 1] = v;
        rgd[gi + 2] = v + 3;
        rgd[gi + 3] = 255;
      }
      rgctx.putImageData(rgImg, 0, 0);
      ctx.save();
      ctx.globalCompositeOperation = "overlay";
      ctx.globalAlpha = 0.038;
      const rgPat = ctx.createPattern(rvGrain, "repeat");
      if (rgPat) {
        ctx.fillStyle = rgPat;
        ctx.fillRect(0, 0, w, h);
      }
      ctx.restore();
      if (typeof releaseCanvas === "function") releaseCanvas(rvGrain);

      const rvVig = ctx.createRadialGradient(cx, h * 0.48, Math.min(w, h) * 0.35, cx, h * 0.50, Math.max(w, h) * 0.78);
      rvVig.addColorStop(0, "rgba(4, 10, 24, 0)");
      rvVig.addColorStop(1, "rgba(3, 8, 20, 0.40)");
      ctx.fillStyle = rvVig;
      ctx.fillRect(0, 0, w, h);

      return _storeCabinetBgCache(cacheKey, c);
    }

    // -------------------------------------------------------------------------
    // SCENE C: MORDOR (dark) v183 — ĐỢT 4 ULTRA MATTE PAINTING (ALAN LEE × JOHN HOWE)
    //   • Canon 100%: Mount Doom (Orodruin) + Sammath Naur · Cao nguyên tro bụi Gorgoroth & Sauron's Road · Tháp Barad-dûr & Con Mắt Sauron (0 Cổng Đen đặt sai chỗ, 0 sông dung nham nối 2 tháp!)
    //   • 1) Chất liệu đá Bazan & Obsidian procedural (128×128 PRNG) phủ overlay trong clip() lên Orodruin, Gorgoroth, Barad-dûr, vách obsidian & thềm đá tiền cảnh
    //   • 2) Núi Diệt Vong Orodruin đa diện nứt vỉa + khe dung nham nguội dần khu trú trên sườn núi + bậc đá dẫn vào cửa hang Sammath Naur rực lửa
    //   • 3) Tháp Hắc Ám Barad-dûr điêu khắc sâu: vòm trụ chống bay Gothic (flying buttresses), tầng hành lang gai sắt, vòm cổng Tây nối Sauron's Road & Con Mắt Sauron corona đa lớp
    //   • 4) Cao nguyên Gorgoroth & Thềm đá bazan liền mạch (fy -> h): cột đá bazan vỡ bậc, bóng đổ dài của đá obsidian, vệt gió tro & khe địa nhiệt khu trú!
    // -------------------------------------------------------------------------
    if (isDark) {
      const { mdX, mdPeakY, mdW, bdX, bdTop, bdScale, eyeY, sammathX, sammathY, gorgHorizonY, mgX, mgScale, eyeTargetX } = M;

      // PRNG cố định cho nhiễu địa chất & vân hạt hậu kỳ (0 Math.random -> không nhấp nháy!)
      let mSeed = 0x4D4F5244;
      const mRand = () => {
        mSeed = (mSeed * 1664525 + 1013904223) >>> 0;
        return mSeed / 4294967296;
      };
      // Nhiễu đa tần phá cạnh thẳng vector cho sống núi & vách đá obsidian
      const rockNoise = (t, seedOff = 0) =>
        Math.sin(t * 7.3 + seedOff) * 0.52 +
        Math.sin(t * 17.9 + seedOff * 1.7) * 0.30 +
        Math.cos(t * 31.4 + seedOff * 2.3) * 0.18;

      // Procedural Volcanic Basalt & Forged Iron Tile (128×128 PRNG) — hạt tro xỉ & vết rạn đá núi lửa xóa mảng tối bệt
      const mdStoneTile = document.createElement("canvas");
      mdStoneTile.width = 128; mdStoneTile.height = 128;
      const mdstCtx = mdStoneTile.getContext("2d");
      const mdstImg = mdstCtx.createImageData(128, 128);
      const mdstd = mdstImg.data;
      for (let gi = 0; gi < mdstd.length; gi += 4) {
        const r0 = mRand();
        const speck = r0 < 0.09 ? -46 : r0 > 0.92 ? 38 : (r0 - 0.5) * 44;
        const bv = Math.max(0, Math.min(255, Math.round(124 + speck)));
        mdstd[gi] = Math.min(255, bv + 4);
        mdstd[gi + 1] = bv;
        mdstd[gi + 2] = Math.max(0, bv - 2);
        mdstd[gi + 3] = 255;
      }
      mdstCtx.putImageData(mdstImg, 0, 0);
      mdstCtx.strokeStyle = "rgba(22, 8, 10, 0.42)";
      mdstCtx.lineWidth = 0.85;
      for (let ci = 0; ci < 22; ci++) {
        const sx = mRand() * 128, sy = mRand() * 128;
        mdstCtx.beginPath();
        mdstCtx.moveTo(sx, sy);
        mdstCtx.lineTo(sx + (mRand() - 0.5) * 20, sy + 5 + mRand() * 14);
        mdstCtx.stroke();
      }
      const mdStonePat = ctx.createPattern(mdStoneTile, "repeat");

      const applyMdStoneTex = (x0, y0, tw, th, alpha = 0.24) => {
        if (!mdStonePat) return;
        ctx.save();
        ctx.globalCompositeOperation = "overlay";
        ctx.globalAlpha = alpha;
        ctx.fillStyle = mdStonePat;
        ctx.fillRect(x0, y0, tw, th);
        ctx.restore();
      };

      // Helper: Khe dung nham nguội dần từ tâm nóng -> vỏ đỏ sẫm (KHÔNG dùng để nối sang Barad-dûr!)
      const drawCoolingLavaFissure = (pts, outerW, fadeTail = true) => {
        ctx.save();
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        const pFirst = pts[0];
        const pLast = pts[pts.length - 1];
        const tracePath = () => {
          ctx.beginPath();
          ctx.moveTo(pFirst[0], pFirst[1]);
          for (let k = 1; k < pts.length - 1; k++) {
            const mx = (pts[k][0] + pts[k + 1][0]) * 0.5;
            const my = (pts[k][1] + pts[k + 1][1]) * 0.5;
            ctx.quadraticCurveTo(pts[k][0], pts[k][1], mx, my);
          }
          ctx.lineTo(pLast[0], pLast[1]);
        };

        const glowG = ctx.createLinearGradient(pFirst[0], pFirst[1], pLast[0], pLast[1]);
        glowG.addColorStop(0, "rgba(255, 114, 30, 0.46)");
        glowG.addColorStop(0.55, "rgba(218, 52, 14, 0.26)");
        glowG.addColorStop(1, fadeTail ? "rgba(130, 22, 8, 0.02)" : "rgba(186, 42, 12, 0.18)");
        tracePath();
        ctx.strokeStyle = glowG;
        ctx.lineWidth = outerW * 2.9;
        ctx.stroke();

        const bodyG = ctx.createLinearGradient(pFirst[0], pFirst[1], pLast[0], pLast[1]);
        bodyG.addColorStop(0, "rgba(255, 146, 36, 0.96)");
        bodyG.addColorStop(0.52, "rgba(224, 62, 16, 0.86)");
        bodyG.addColorStop(1, fadeTail ? "rgba(104, 20, 10, 0.26)" : "rgba(176, 40, 14, 0.74)");
        ctx.strokeStyle = bodyG;
        ctx.lineWidth = outerW;
        ctx.stroke();

        const coreG = ctx.createLinearGradient(pFirst[0], pFirst[1], pLast[0], pLast[1]);
        coreG.addColorStop(0, "rgba(255, 248, 188, 0.98)");
        coreG.addColorStop(0.42, "rgba(255, 202, 88, 0.84)");
        coreG.addColorStop(1, fadeTail ? "rgba(220, 74, 20, 0)" : "rgba(255, 172, 62, 0.58)");
        ctx.strokeStyle = coreG;
        ctx.lineWidth = Math.max(0.85, outerW * 0.36);
        ctx.stroke();
        ctx.restore();
      };

      // =====================================================================
      // LỚP 1: BẦU TRỜI BÃO TRO MORDOR 6 MỐC (TÍM-THAN LẠNH TRÊN CAO -> ĐỎ SẪM CHÂN TRỜI) + QUẦNG LỬA KÉP
      // =====================================================================
      const skyG = ctx.createLinearGradient(0, 0, 0, fy);
      skyG.addColorStop(0, "#090708");
      skyG.addColorStop(0.18, "#130E0E");
      skyG.addColorStop(0.40, "#1F1614");
      skyG.addColorStop(0.64, "#331E18");
      skyG.addColorStop(0.84, "#562B1A");
      skyG.addColorStop(1, "#7D3B19");
      ctx.fillStyle = skyG;
      ctx.fillRect(0, 0, w, fy);

      // Quầng lửa dung nham bốc lên từ miệng Orodruin hắt vào vòm tro (nguồn sáng chính trái)
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      const doomSkyGlow = ctx.createRadialGradient(mdX, mdPeakY + 8, 6, mdX + 18, mdPeakY - 12, Math.max(w * 0.44, 240));
      doomSkyGlow.addColorStop(0, "rgba(255, 178, 68, 0.64)");
      doomSkyGlow.addColorStop(0.28, "rgba(232, 78, 22, 0.32)");
      doomSkyGlow.addColorStop(0.62, "rgba(148, 30, 12, 0.10)");
      doomSkyGlow.addColorStop(1, "rgba(148, 30, 12, 0)");
      ctx.fillStyle = doomSkyGlow;
      ctx.fillRect(0, 0, w, fy);

      // Quầng lửa hắc ám quanh đỉnh Barad-dûr (nguồn sáng phụ phải)
      const eyeSkyGlow = ctx.createRadialGradient(bdX, eyeY, 4, bdX, eyeY, Math.max(w * 0.32, 170));
      eyeSkyGlow.addColorStop(0, "rgba(255, 154, 50, 0.46)");
      eyeSkyGlow.addColorStop(0.38, "rgba(196, 52, 16, 0.19)");
      eyeSkyGlow.addColorStop(1, "rgba(140, 24, 10, 0)");
      ctx.fillStyle = eyeSkyGlow;
      ctx.fillRect(0, 0, w, fy);
      ctx.restore();

      // =====================================================================
      // LỚP 2: MÂY BÃO TRO OFFSCREEN ALPHA-OFFSET (ĐỈNH THAN TÍM LẠNH · BỤNG HẮT LỬA DUNG NHAM · GIÓ windDir = +1)
      // =====================================================================
      drawLotrSoftWisps([
        [cx - w * 0.16, fy * 0.13, Math.min(w * 0.32, 260), 22, -0.05, 0.86],
        [cx + w * 0.20, fy * 0.11, Math.min(w * 0.30, 240), 20, -0.03, 0.80],
        [cx + w * 0.02, fy * 0.26, Math.min(w * 0.38, 300), 18, -0.02, 0.58],
      ], "204,64,20", 0.20);

      const mdCloudL = {
        topCol: "#11080B", midCol: "#250E0E", botCol: "#5E1F10",
        shadeCol: "rgba(9,4,7,0.56)", bounceCol: "rgba(255,126,38,0.52)",
        rimCol: "rgba(255,182,78,0.78)", glowRgb: "242,92,24", glowAlpha: 0.30,
        sunDir: -1, litFromBottom: true, alpha: 0.90, variant: 0,
      };
      const mdCloudR = {
        topCol: "#0E070B", midCol: "#210C0D", botCol: "#521A0E",
        shadeCol: "rgba(8,3,6,0.58)", bounceCol: "rgba(255,112,32,0.46)",
        rimCol: "rgba(255,166,64,0.72)", glowRgb: "228,78,20", glowAlpha: 0.26,
        sunDir: 1, litFromBottom: true, alpha: 0.86, variant: 1,
      };
      const mdCloudSc = Math.min(unit * 1.14, 1.36);
      drawLotrPainterlyCloud(cx - Math.min(w * 0.30, 250), fy * 0.13, 1.18 * mdCloudSc, mdCloudL);
      drawLotrPainterlyCloud(cx - Math.min(w * 0.03, 28), fy * 0.09, 1.26 * mdCloudSc, { ...mdCloudL, variant: 1, alpha: 0.92 });
      drawLotrPainterlyCloud(cx + Math.min(w * 0.28, 240), fy * 0.12, 1.12 * mdCloudSc, mdCloudR);
      drawLotrPainterlyCloud(cx + Math.min(w * 0.08, 68), fy * 0.22, 0.86 * mdCloudSc, { ...mdCloudR, variant: 2, alpha: 0.72 });
      if (isWide) {
        drawLotrPainterlyCloud(w * 0.07, fy * 0.20, 0.94 * mdCloudSc, { ...mdCloudL, variant: 2, alpha: 0.80 });
        drawLotrPainterlyCloud(w * 0.93, fy * 0.19, 0.92 * mdCloudSc, { ...mdCloudR, variant: 2, alpha: 0.78 });
      }

      // =====================================================================
      // LỚP 3: DÃY NÚI TRO ERED LITHUI (XA) & CAO NGUYÊN GORGOROTH + CON ĐƯỜNG SAURON'S ROAD (CANON 100%!)
      // =====================================================================
      const farSteps = 34;
      const farRidgePts = [];
      for (let i = 0; i <= farSteps; i++) {
        const u = i / farSteps;
        const valleyDip = Math.exp(-Math.pow((u - 0.50) / 0.24, 2)) * (fy * 0.16);
        const ridgeY = fy * 0.51 + valleyDip + rockNoise(u * 4.2, 1.1) * (fy * 0.075);
        farRidgePts.push([u * w, ridgeY]);
      }
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, fy);
      farRidgePts.forEach(([px0, py0]) => ctx.lineTo(px0, py0));
      ctx.lineTo(w, fy);
      ctx.closePath();
      const farAshG = ctx.createLinearGradient(0, fy * 0.44, 0, gorgHorizonY + 12);
      farAshG.addColorStop(0, "rgba(44, 34, 32, 0.78)");
      farAshG.addColorStop(0.58, "rgba(28, 21, 20, 0.88)");
      farAshG.addColorStop(1, "rgba(18, 14, 13, 0.95)");
      ctx.fillStyle = farAshG;
      ctx.fill();
      ctx.clip();
      applyMdStoneTex(0, fy * 0.42, w, fy * 0.58, 0.14);
      ctx.restore();

      // Viền lửa mờ dọc sống núi xa Ered Lithui
      ctx.strokeStyle = "rgba(255, 146, 62, 0.26)";
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      farRidgePts.forEach(([px0, py0], idx) => { if (idx === 0) ctx.moveTo(px0, py0); else ctx.lineTo(px0, py0); });
      ctx.stroke();

      // Lớp sương tro hồng-đỏ kẹp giữa dãy núi xa và cao nguyên Gorgoroth
      drawLotrSoftWisps([
        [cx, gorgHorizonY - 12 * unit, Math.max(w * 0.56, 320), fy * 0.11, 0, 0.92],
        [cx - w * 0.24, gorgHorizonY - 4 * unit, Math.max(w * 0.30, 180), fy * 0.08, -0.02, 0.72],
        [cx + w * 0.24, gorgHorizonY - 6 * unit, Math.max(w * 0.30, 180), fy * 0.08, 0.02, 0.68],
      ], "214,76,26", 0.28);

      // 3B. Cao nguyên tro bụi Gorgoroth trải dài xuống liền tới sàn `fy + 4` + vân đá tro núi lửa!
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, fy + 4);
      const plainSteps = 26;
      for (let i = 0; i <= plainSteps; i++) {
        const u = i / plainSteps;
        const py0 = gorgHorizonY + rockNoise(u * 3.0, 4.7) * (8 * unit) - Math.abs(u - 0.5) * (14 * unit);
        ctx.lineTo(u * w, py0);
      }
      ctx.lineTo(w, fy + 4);
      ctx.closePath();
      const gorgG = ctx.createLinearGradient(0, gorgHorizonY - 6, 0, fy + 4);
      gorgG.addColorStop(0, "#211715");
      gorgG.addColorStop(0.38, "#151110");
      gorgG.addColorStop(0.76, "#0F0B0B");
      gorgG.addColorStop(1, "#0A0808");
      ctx.fillStyle = gorgG;
      ctx.fill();
      ctx.clip();

      // Các sống đồi tro bậc thang mờ + phủ vân đá bazan xỉ tạo chiều sâu mênh mông của Gorgoroth
      for (let r = 0; r < 3; r++) {
        const ryBase = gorgHorizonY + (r + 1) * ((fy - gorgHorizonY) * 0.26);
        ctx.fillStyle = r === 0 ? "rgba(32, 24, 22, 0.62)" : r === 1 ? "rgba(20, 15, 14, 0.74)" : "rgba(13, 10, 9, 0.84)";
        ctx.beginPath();
        ctx.moveTo(0, fy + 2);
        for (let i = 0; i <= 20; i++) {
          const u = i / 20;
          const yy = ryBase + rockNoise(u * 3.4 + r * 2.1, 8.3 + r) * (5.5 * unit);
          ctx.lineTo(u * w, yy);
        }
        ctx.lineTo(w, fy + 2);
        ctx.closePath();
        ctx.fill();
      }
      applyMdStoneTex(0, gorgHorizonY - 16, w, fy - gorgHorizonY + 24, 0.22);
      ctx.restore();

      // 3C. Hố lò rèn & trại binh Orc xa xăm trên cao nguyên Gorgoroth (Micro-Storytelling tạo cảm giác mênh mông!)
      const forgeClusters = [
        [mgX - 36 * mgScale, gorgHorizonY + (fy - gorgHorizonY) * 0.28, 18 * mgScale, 0.65],
        [mgX + 4 * mgScale,  gorgHorizonY + (fy - gorgHorizonY) * 0.42, 24 * mgScale, 0.78],
        [mgX + 46 * mgScale, gorgHorizonY + (fy - gorgHorizonY) * 0.32, 16 * mgScale, 0.58],
      ];
      forgeClusters.forEach(([fx0, fy0, fr, fa]) => {
        ctx.save();
        ctx.translate(fx0, fy0);
        ctx.scale(1.5, 0.48);
        const fg = ctx.createRadialGradient(0, 0, 1, 0, 0, fr);
        fg.addColorStop(0, `rgba(255, 198, 92, ${(fa * 0.74).toFixed(2)})`);
        fg.addColorStop(0.45, `rgba(232, 78, 22, ${(fa * 0.36).toFixed(2)})`);
        fg.addColorStop(1, "rgba(180, 38, 12, 0)");
        ctx.fillStyle = fg;
        ctx.beginPath(); ctx.arc(0, 0, fr, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        [[-4, 0.5], [1.5, -0.8], [5.2, 0.6]].forEach(([ox, oy], k) => {
          ctx.fillStyle = k === 1 ? "rgba(255,234,152,0.90)" : "rgba(255,146,54,0.74)";
          ctx.beginPath(); ctx.arc(fx0 + ox * mgScale, fy0 + oy * mgScale, (k === 1 ? 1.15 : 0.8), 0, Math.PI * 2); ctx.fill();
        });
      });

      // 3D. CON ĐƯỜNG ĐÁ SAURON'S ROAD UỐN LƯỢN QUA GORGOROTH NỐI TỪ CẦU TÂY BARAD-DÛR LÊN SƯỜN MOUNT DOOM!
      ctx.save();
      const rdStartX = bdX - 42 * bdScale;
      const rdStartY = fy * 0.855;
      const rdMid1X = cx + (bdX - cx) * 0.20;
      const rdMid1Y = fy * 0.925;
      const rdMid2X = cx - (cx - mdX) * 0.18;
      const rdMid2Y = fy * 0.885;
      const rdFootX = mdX + mdW * 0.54;
      const rdFootY = fy * 0.835;

      ctx.strokeStyle = "rgba(8, 3, 5, 0.84)";
      ctx.lineWidth = 5.6 * unit;
      ctx.beginPath();
      ctx.moveTo(rdStartX, rdStartY);
      ctx.bezierCurveTo(rdMid1X, rdMid1Y, rdMid2X, rdMid2Y, rdFootX, rdFootY);
      ctx.stroke();

      const roadG = ctx.createLinearGradient(rdFootX, rdFootY, rdStartX, rdStartY);
      roadG.addColorStop(0, "rgba(88, 42, 28, 0.76)");
      roadG.addColorStop(0.5, "rgba(58, 28, 22, 0.68)");
      roadG.addColorStop(1, "rgba(78, 36, 24, 0.76)");
      ctx.strokeStyle = roadG;
      ctx.lineWidth = 2.7 * unit;
      ctx.stroke();

      for (let bi = 1; bi <= 5; bi++) {
        const u = bi / 6;
        const it = 1 - u;
        const bx0 = it*it*it*rdStartX + 3*it*it*u*rdMid1X + 3*it*u*u*rdMid2X + u*u*u*rdFootX;
        const by0 = it*it*it*rdStartY + 3*it*it*u*rdMid1Y + 3*it*u*u*rdMid2Y + u*u*u*rdFootY - 1.4 * unit;
        const brG = ctx.createRadialGradient(bx0, by0, 0.3, bx0, by0, 5.4 * unit);
        brG.addColorStop(0, "rgba(255, 232, 138, 0.92)");
        brG.addColorStop(0.5, "rgba(255, 112, 28, 0.38)");
        brG.addColorStop(1, "rgba(255, 92, 20, 0)");
        ctx.fillStyle = brG;
        ctx.beginPath(); ctx.arc(bx0, by0, 5.4 * unit, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();

      // =====================================================================
      // LỚP 4A (HERO TRÁI): NÚI DIỆT VONG (MOUNT DOOM / ORODRUIN) + CỬA HANG SAMMATH NAUR + KHÓI TRO & SÉT NÚI LỬA!
      // =====================================================================
      const mdH = fy - mdPeakY;

      // 1. Cột khói tro khổng lồ bốc từ miệng Orodruin cuốn theo đúng windDir = +1 (từ trái sang phải!)
      [
        [mdX + 4 * unit,  mdPeakY - 12 * unit, 36 * unit, 0.76, "rgba(44,14,10,0.46)"],
        [mdX + 28 * unit, mdPeakY - 34 * unit, 52 * unit, 0.70, "rgba(58,16,10,0.38)"],
        [mdX + 64 * unit, mdPeakY - 52 * unit, 68 * unit, 0.56, "rgba(44,13,10,0.28)"],
        [mdX + 106 * unit, mdPeakY - 62 * unit, 82 * unit, 0.40, "rgba(28,9,9,0.20)"],
      ].forEach(([sx, sy, sr, sa, midCol]) => {
        ctx.save();
        ctx.translate(sx, sy);
        ctx.scale(1.28, 0.74);
        const sg = ctx.createRadialGradient(0, 0, 4, 0, 0, sr);
        sg.addColorStop(0, `rgba(14, 5, 7, ${sa})`);
        sg.addColorStop(0.56, midCol);
        sg.addColorStop(1, "rgba(14, 5, 7, 0)");
        ctx.fillStyle = sg;
        ctx.beginPath(); ctx.arc(0, 0, sr, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      });

      // Tia sét núi lửa mảnh phân nhánh xé ngang trong cột tro dày
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      const boltPts = [
        [mdX + 8 * unit, mdPeakY - 6 * unit],
        [mdX + 16 * unit, mdPeakY - 19 * unit],
        [mdX + 12 * unit, mdPeakY - 28 * unit],
        [mdX + 24 * unit, mdPeakY - 42 * unit],
        [mdX + 34 * unit, mdPeakY - 49 * unit],
      ];
      ctx.strokeStyle = "rgba(255, 146, 56, 0.44)"; ctx.lineWidth = 3.2;
      ctx.beginPath();
      boltPts.forEach(([bx, by], i) => { if (i === 0) ctx.moveTo(bx, by); else ctx.lineTo(bx, by); });
      ctx.stroke();
      ctx.strokeStyle = "rgba(255, 244, 192, 0.90)"; ctx.lineWidth = 0.95;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(boltPts[1][0], boltPts[1][1]);
      ctx.lineTo(boltPts[1][0] + 10 * unit, boltPts[1][1] - 5 * unit);
      ctx.lineTo(boltPts[1][0] + 16 * unit, boltPts[1][1] - 3 * unit);
      ctx.moveTo(boltPts[2][0], boltPts[2][1]);
      ctx.lineTo(boltPts[2][0] - 8 * unit, boltPts[2][1] - 7 * unit);
      ctx.stroke();
      ctx.restore();

      // 2. Thân Núi Diệt Vong bất đối xứng với vách đá vỡ đa tần + Vân đá Bazan procedural + Shading 5 bước bên trong clip()!
      const mdLeftReach = Math.max(mdW * 1.18, mdX + 18);
      const traceMountDoom = () => {
        ctx.beginPath();
        ctx.moveTo(mdX - mdLeftReach, fy + 4);
        const lPts = 10;
        for (let i = 0; i <= lPts; i++) {
          const u = i / lPts;
          const x = (mdX - mdLeftReach * (1 - u * 0.86)) - (1 - u) * 8;
          const y = (fy + 4) - Math.pow(u, 0.88) * (mdH - 6) + rockNoise(u * 4.5, 2.2) * (6 * unit) * (1 - u * 0.4);
          ctx.lineTo(x, y);
        }
        ctx.lineTo(mdX - 18 * unit, mdPeakY + 3 * unit);
        ctx.lineTo(mdX - 10 * unit, mdPeakY - 2.5 * unit);
        ctx.lineTo(mdX - 2 * unit,  mdPeakY + 3.5 * unit);
        ctx.lineTo(mdX + 9 * unit,  mdPeakY - 1.5 * unit);
        ctx.lineTo(mdX + 19 * unit, mdPeakY + 5 * unit);
        const rPts = 10;
        for (let i = 1; i <= rPts; i++) {
          const u = i / rPts;
          const x = mdX + 19 * unit + u * (mdW * 0.98 - 19 * unit);
          const y = (mdPeakY + 5 * unit) + Math.pow(u, 1.06) * (fy + 4 - (mdPeakY + 5 * unit)) + rockNoise(u * 4.8, 5.9) * (6.5 * unit) * Math.sin(u * Math.PI);
          ctx.lineTo(x, y);
        }
        ctx.lineTo(mdX + mdW * 1.02, fy + 4);
        ctx.closePath();
      };

      ctx.save();
      traceMountDoom();
      const mdBodyG = ctx.createLinearGradient(mdX - mdW * 0.3, mdPeakY, mdX + mdW * 0.4, fy);
      mdBodyG.addColorStop(0, "#2E1C18");
      mdBodyG.addColorStop(0.28, "#1D1412");
      mdBodyG.addColorStop(0.68, "#120D0C");
      mdBodyG.addColorStop(1, "#0B0808");
      ctx.fillStyle = mdBodyG;
      ctx.fill();
      ctx.clip();

      // (a) Các mảng diện đá bazan bắt ánh lửa miệng núi lửa
      [
        [[mdX - 10 * unit, mdPeakY - 2 * unit], [mdX - mdW * 0.42, mdPeakY + mdH * 0.46], [mdX - mdW * 0.08, mdPeakY + mdH * 0.66], [mdX + 2 * unit, mdPeakY + mdH * 0.28], "rgba(124, 42, 20, 0.46)"],
        [[mdX + 9 * unit,  mdPeakY - 1 * unit], [mdX + mdW * 0.36, mdPeakY + mdH * 0.40], [mdX + mdW * 0.14, mdPeakY + mdH * 0.64], [mdX + 2 * unit, mdPeakY + mdH * 0.28], "rgba(104, 32, 16, 0.42)"],
        [[mdX + mdW * 0.32, mdPeakY + mdH * 0.42], [mdX + mdW * 0.72, mdPeakY + mdH * 0.78], [mdX + mdW * 0.42, fy], [mdX + mdW * 0.18, mdPeakY + mdH * 0.68], "rgba(78, 26, 16, 0.36)"],
      ].forEach(([p0, p1, p2, p3, col]) => {
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.lineTo(p3[0], p3[1]); ctx.closePath(); ctx.fill();
      });
      // (b) Hốc đá tối sâu (AO) & gờ đá vỡ dọc sườn núi lửa
      ctx.fillStyle = "rgba(5, 2, 4, 0.66)";
      ctx.beginPath();
      ctx.moveTo(mdX - 18 * unit, mdPeakY + 8 * unit);
      ctx.lineTo(mdX - mdW * 0.56, mdPeakY + mdH * 0.56);
      ctx.lineTo(mdX - mdW * 0.28, fy + 4);
      ctx.lineTo(mdX - mdW * 0.14, mdPeakY + mdH * 0.48);
      ctx.closePath(); ctx.fill();
      // Rãnh khe đá núi lửa ăn sâu từ miệng xuống sườn
      ctx.strokeStyle = "rgba(6, 2, 4, 0.58)";
      ctx.lineWidth = 1.25;
      [
        [[mdX - 10 * unit, mdPeakY + 6 * unit], [mdX - mdW * 0.24, mdPeakY + mdH * 0.44], [mdX - mdW * 0.42, fy]],
        [[mdX + 12 * unit, mdPeakY + 8 * unit], [mdX + mdW * 0.26, mdPeakY + mdH * 0.42], [mdX + mdW * 0.48, fy]],
      ].forEach(([p0, p1, p2]) => {
        ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.quadraticCurveTo(p1[0], p1[1], p2[0], p2[1]); ctx.stroke();
      });
      // (c) Vân đá bazan procedural + Ánh hắt rực từ miệng núi lửa phủ xuống đỉnh nón
      applyMdStoneTex(mdX - mdLeftReach, mdPeakY - 6, mdLeftReach + mdW * 1.1, mdH + 14, 0.26);
      const rimBounceG = ctx.createRadialGradient(mdX, mdPeakY + 2 * unit, 4, mdX, mdPeakY + 12 * unit, mdW * 0.52);
      rimBounceG.addColorStop(0, "rgba(255, 182, 68, 0.58)");
      rimBounceG.addColorStop(0.45, "rgba(220, 72, 18, 0.24)");
      rimBounceG.addColorStop(1, "rgba(220, 72, 18, 0)");
      ctx.fillStyle = rimBounceG;
      ctx.fillRect(mdX - mdW, mdPeakY - 10, mdW * 2, mdH * 0.65);

      // (d) Nhánh dốc đá bậc thang nối từ chân Sauron's Road leo chéo lên cửa hang Sammath Naur!
      ctx.strokeStyle = "rgba(8, 3, 4, 0.72)";
      ctx.lineWidth = 4.2 * unit;
      ctx.beginPath();
      ctx.moveTo(rdFootX, rdFootY);
      ctx.quadraticCurveTo(mdX + mdW * 0.46, mdPeakY + mdH * 0.62, sammathX, sammathY + 2 * unit);
      ctx.stroke();
      ctx.strokeStyle = "rgba(104, 46, 28, 0.72)";
      ctx.lineWidth = 2.0 * unit;
      ctx.stroke();
      ctx.restore();

      // Viền sáng ngược mảnh dọc miệng & sườn đón lửa Orodruin
      ctx.strokeStyle = "rgba(255, 168, 64, 0.64)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(mdX - mdW * 0.34, mdPeakY + mdH * 0.26);
      ctx.lineTo(mdX - 18 * unit, mdPeakY + 3 * unit);
      ctx.lineTo(mdX - 10 * unit, mdPeakY - 2.5 * unit);
      ctx.moveTo(mdX + 9 * unit, mdPeakY - 1.5 * unit);
      ctx.lineTo(mdX + 19 * unit, mdPeakY + 5 * unit);
      ctx.lineTo(mdX + mdW * 0.36, mdPeakY + mdH * 0.30);
      ctx.stroke();

      // 3. Quầng miệng núi lửa rực rỡ + 2 khe dung nham KHU TRÚ TRÊN SƯỜN MOUNT DOOM (nguội dần trước khi tới bình nguyên!)
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      const craterG = ctx.createRadialGradient(mdX, mdPeakY + 2 * unit, 2, mdX, mdPeakY + 2 * unit, 54 * unit);
      craterG.addColorStop(0, "rgba(255, 250, 206, 0.96)");
      craterG.addColorStop(0.24, "rgba(255, 142, 36, 0.84)");
      craterG.addColorStop(0.56, "rgba(214, 52, 14, 0.32)");
      craterG.addColorStop(1, "rgba(214, 52, 14, 0)");
      ctx.fillStyle = craterG;
      ctx.beginPath(); ctx.arc(mdX, mdPeakY + 2 * unit, 54 * unit, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      const lavaTalusL = mdX - mdW * 0.22;
      drawCoolingLavaFissure([
        [mdX - 3 * unit, mdPeakY + 4 * unit],
        [mdX - mdW * 0.09, mdPeakY + mdH * 0.22],
        [mdX - mdW * 0.06, mdPeakY + mdH * 0.44],
        [mdX - mdW * 0.17, mdPeakY + mdH * 0.68],
        [lavaTalusL, fy],
      ], 2.5 * unit, false);
      drawCoolingLavaFissure([
        [mdX + 5 * unit, mdPeakY + 4 * unit],
        [mdX + mdW * 0.11, mdPeakY + mdH * 0.20],
        [mdX + mdW * 0.08, mdPeakY + mdH * 0.42],
        [mdX + mdW * 0.18, mdPeakY + mdH * 0.66],
      ], 2.1 * unit, true);

      // 4. CỬA HANG SAMMATH NAUR (CRACKS OF DOOM — nơi Frodo & Gollum hủy Nhẫn Chúa!) có khung vòm đá & ánh lửa rực hắt ra bậc đá
      ctx.save();
      ctx.translate(sammathX, sammathY);
      ctx.save(); ctx.globalCompositeOperation = "screen";
      const snGlow = ctx.createRadialGradient(0, 0, 1, 0, 0, 20 * unit);
      snGlow.addColorStop(0, "rgba(255, 236, 146, 0.96)");
      snGlow.addColorStop(0.42, "rgba(255, 112, 26, 0.48)");
      snGlow.addColorStop(1, "rgba(210, 44, 12, 0)");
      ctx.fillStyle = snGlow;
      ctx.beginPath(); ctx.arc(0, 0, 20 * unit, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.fillStyle = "#160707";
      ctx.beginPath();
      ctx.moveTo(-5.4 * unit, 3.4 * unit);
      ctx.lineTo(-4.4 * unit, -2.8 * unit);
      ctx.quadraticCurveTo(0, -6.8 * unit, 4.4 * unit, -2.8 * unit);
      ctx.lineTo(5.4 * unit, 3.4 * unit);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "rgba(255, 166, 68, 0.56)"; ctx.lineWidth = 0.85; ctx.stroke();
      ctx.fillStyle = "#FFE896";
      ctx.beginPath();
      ctx.moveTo(-2.5 * unit, 2.9 * unit);
      ctx.lineTo(-2.1 * unit, -1.7 * unit);
      ctx.quadraticCurveTo(0, -4.3 * unit, 2.1 * unit, -1.7 * unit);
      ctx.lineTo(2.5 * unit, 2.9 * unit);
      ctx.closePath(); ctx.fill();
      ctx.restore();

      // =====================================================================
      // LỚP 4B (HERO PHẢI): THÁP HẮC ÁM BARAD-DÛR (TRỤ CHỐNG BAY GOTHIC-SẮT ĐEN & VÂN ĐÁ RÈN) & CON MẮT SAURON!
      // =====================================================================
      const spurX = Math.min(w, bdX + 74 * bdScale);

      // 1. Mỏm núi đá đen Ered Lithui đỡ phía Đông (có vân đá) & Cầu đá bay nối khít vào thân tháp (0 hở mép PC!)
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(spurX - 20 * bdScale, fy + 4);
      ctx.lineTo(spurX - 10 * bdScale, fy * 0.56);
      ctx.lineTo(spurX + 10 * bdScale, fy * 0.48);
      ctx.lineTo(w + 2, fy * 0.58);
      ctx.lineTo(w + 2, fy + 4);
      ctx.closePath();
      ctx.fillStyle = "#0E0708";
      ctx.fill();
      ctx.clip();
      applyMdStoneTex(spurX - 24 * bdScale, fy * 0.46, w - spurX + 30 * bdScale, fy * 0.56, 0.24);
      ctx.restore();

      // Cầu đá bay phía Đông Barad-dûr (có gân vòm đỡ bên dưới)
      ctx.fillStyle = "#0B0506";
      ctx.beginPath();
      ctx.moveTo(bdX + 20 * bdScale, fy * 0.66);
      ctx.quadraticCurveTo(bdX + 46 * bdScale, fy * 0.59, spurX - 4 * bdScale, fy * 0.63);
      ctx.lineTo(spurX - 4 * bdScale, fy * 0.72);
      ctx.quadraticCurveTo(bdX + 46 * bdScale, fy * 0.67, bdX + 24 * bdScale, fy * 0.75);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "rgba(255, 134, 48, 0.24)"; ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(bdX + 20 * bdScale, fy * 0.66);
      ctx.quadraticCurveTo(bdX + 46 * bdScale, fy * 0.59, spurX - 4 * bdScale, fy * 0.63);
      ctx.stroke();

      // Cầu đá & cổng Tây Barad-dûr nối trực tiếp xuống Sauron's Road trên Gorgoroth!
      ctx.fillStyle = "#0B0506";
      ctx.beginPath();
      ctx.moveTo(bdX - 24 * bdScale, fy * 0.75);
      ctx.quadraticCurveTo(bdX - 42 * bdScale, fy * 0.78, rdStartX - 2 * unit, rdStartY + 1);
      ctx.lineTo(rdStartX + 4 * unit, rdStartY + 5 * unit);
      ctx.quadraticCurveTo(bdX - 38 * bdScale, fy * 0.85, bdX - 28 * bdScale, fy * 0.86);
      ctx.closePath(); ctx.fill();

      // 2. Chùm tia quét volumetric feather 4 chiều từ Con Mắt Sauron rọi xuống Gorgoroth
      drawLotrFeatheredRays({
        srcX: bdX, srcY: eyeY + 2,
        coreRgb: "255,222,116", midRgb: "255,134,36", edgeRgb: "212,48,14",
        alpha: 0.24, targets: [(eyeTargetX - cx) / Math.min(w, fy * 2.15)], raySpread: 0.22,
      });

      // 3. Trụ chống bay Gothic (flying buttress arches) vươn ra 2 bên sườn Barad-dûr (đậm chất John Howe!)
      [[-1, 0.64, 44, 24], [1, 0.64, 44, 24], [-1, 0.50, 34, 18], [1, 0.50, 34, 18]].forEach(([sd, yf, outX, inX]) => {
        ctx.strokeStyle = sd < 0 ? "#240F0D" : "#0B0609";
        ctx.lineWidth = 2.8 * bdScale;
        ctx.beginPath();
        ctx.moveTo(bdX + sd * inX * bdScale, fy * (yf - 0.05));
        ctx.quadraticCurveTo(bdX + sd * ((inX + outX) * 0.52) * bdScale, fy * (yf - 0.04), bdX + sd * outX * bdScale, fy * (yf + 0.06));
        ctx.stroke();
        if (sd < 0) {
          ctx.strokeStyle = "rgba(255, 152, 60, 0.42)";
          ctx.lineWidth = 0.8;
          ctx.stroke();
        }
      });

      // 4. Thân Pháo đài Barad-dûr đa tầng + Vân đá rèn procedural + Shading 5 bước bên trong clip()!
      const traceBaradDur = () => {
        ctx.beginPath();
        ctx.moveTo(bdX - 56 * bdScale, fy + 4);
        ctx.lineTo(bdX - 45 * bdScale, fy * 0.81);
        ctx.lineTo(bdX - 49 * bdScale, fy * 0.74);
        ctx.lineTo(bdX - 33 * bdScale, fy * 0.68);
        ctx.lineTo(bdX - 36 * bdScale, fy * 0.60);
        ctx.lineTo(bdX - 25 * bdScale, fy * 0.54);
        ctx.lineTo(bdX - 29 * bdScale, fy * 0.45);
        ctx.lineTo(bdX - 19 * bdScale, fy * 0.37);
        ctx.lineTo(bdX - 15 * bdScale, bdTop + 21 * bdScale);
        // Sừng trái uốn cong sắc nhọn kiểu John Howe
        ctx.quadraticCurveTo(bdX - 22 * bdScale, bdTop + 4 * bdScale, bdX - 19.5 * bdScale, bdTop - 13 * bdScale);
        ctx.quadraticCurveTo(bdX - 13 * bdScale, bdTop + 3 * bdScale, bdX - 9.5 * bdScale, bdTop + 12 * bdScale);
        ctx.lineTo(bdX + 9.5 * bdScale, bdTop + 12 * bdScale);
        // Sừng phải đối xứng
        ctx.quadraticCurveTo(bdX + 13 * bdScale, bdTop + 3 * bdScale, bdX + 19.5 * bdScale, bdTop - 13 * bdScale);
        ctx.quadraticCurveTo(bdX + 22 * bdScale, bdTop + 4 * bdScale, bdX + 15 * bdScale, bdTop + 21 * bdScale);
        ctx.lineTo(bdX + 19 * bdScale, fy * 0.37);
        ctx.lineTo(bdX + 29 * bdScale, fy * 0.45);
        ctx.lineTo(bdX + 25 * bdScale, fy * 0.54);
        ctx.lineTo(bdX + 36 * bdScale, fy * 0.60);
        ctx.lineTo(bdX + 33 * bdScale, fy * 0.68);
        ctx.lineTo(bdX + 49 * bdScale, fy * 0.74);
        ctx.lineTo(bdX + 45 * bdScale, fy * 0.81);
        ctx.lineTo(bdX + 56 * bdScale, fy + 4);
        ctx.closePath();
      };

      ctx.save();
      traceBaradDur();
      const bdBodyG = ctx.createLinearGradient(bdX - 48 * bdScale, fy * 0.5, bdX + 48 * bdScale, fy * 0.5);
      bdBodyG.addColorStop(0, "#32140F");
      bdBodyG.addColorStop(0.28, "#180A0B");
      bdBodyG.addColorStop(0.72, "#0B0609");
      bdBodyG.addColorStop(1, "#07060C");
      ctx.fillStyle = bdBodyG;
      ctx.fill();
      ctx.clip();

      applyMdStoneTex(bdX - 60 * bdScale, bdTop - 16 * bdScale, 120 * bdScale, fy - bdTop + 24, 0.24);

      const bdTopGlow = ctx.createRadialGradient(bdX, eyeY + 8 * bdScale, 2, bdX, eyeY + 24 * bdScale, 78 * bdScale);
      bdTopGlow.addColorStop(0, "rgba(255, 168, 60, 0.56)");
      bdTopGlow.addColorStop(0.45, "rgba(210, 62, 18, 0.22)");
      bdTopGlow.addColorStop(1, "rgba(180, 42, 14, 0)");
      ctx.fillStyle = bdTopGlow;
      ctx.fillRect(bdX - 60 * bdScale, bdTop - 16 * bdScale, 120 * bdScale, fy - bdTop + 20);

      // Các gân trụ chống Gothic dọc thân tháp (sáng ấm ở cạnh trái, tối sâu ở khe rãnh)
      [-26, -15, -5, 6, 16, 26].forEach((ox, idx) => {
        const rx0 = bdX + ox * bdScale;
        ctx.strokeStyle = idx < 3 ? "rgba(255, 148, 58, 0.28)" : "rgba(4, 2, 6, 0.76)";
        ctx.lineWidth = (idx === 2 || idx === 3 ? 2.1 : 1.35) * bdScale;
        ctx.beginPath();
        ctx.moveTo(rx0 * 0.35 + bdX * 0.65, bdTop + 22 * bdScale);
        ctx.lineTo(rx0, fy);
        ctx.stroke();
      });
      // Đai sắt ngang phân tầng kiến trúc pháo đài + bóng AO ngay dưới mỗi đai
      [0.39, 0.54, 0.69, 0.82].forEach((yf) => {
        ctx.fillStyle = "rgba(4, 2, 5, 0.58)";
        ctx.fillRect(bdX - 56 * bdScale, fy * yf + 1, 112 * bdScale, 2.4 * bdScale);
        ctx.strokeStyle = "rgba(255, 140, 52, 0.24)";
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(bdX - 54 * bdScale, fy * yf);
        ctx.lineTo(bdX + 54 * bdScale, fy * yf);
        ctx.stroke();
      });

      // Vòm Cổng Tây sâu thẳm ở chân Barad-dûr (nơi Sauron's Road đâm thẳng vào!)
      ctx.fillStyle = "#040204";
      ctx.beginPath();
      ctx.moveTo(bdX - 24 * bdScale, fy + 2);
      ctx.lineTo(bdX - 23 * bdScale, fy * 0.85);
      ctx.quadraticCurveTo(bdX - 15 * bdScale, fy * 0.78, bdX - 7 * bdScale, fy * 0.85);
      ctx.lineTo(bdX - 6 * bdScale, fy + 2);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "rgba(255, 142, 48, 0.42)"; ctx.lineWidth = 0.9; ctx.stroke();
      ctx.restore();

      // Gai kiến trúc sắt nhọn phụ (barbed iron pinnacles) vươn lên từ các tầng tường Barad-dûr
      [[-36, 0.60, 11], [36, 0.60, 10], [-29, 0.45, 9], [29, 0.45, 9], [-49, 0.74, 12], [49, 0.74, 11]].forEach(([ox, yf, sh]) => {
        ctx.fillStyle = ox < 0 ? "#220D0B" : "#0A0609";
        ctx.beginPath();
        ctx.moveTo(bdX + (ox - 2.3) * bdScale, fy * yf + 2);
        ctx.lineTo(bdX + ox * bdScale, fy * yf - sh * bdScale);
        ctx.lineTo(bdX + (ox + 2.3) * bdScale, fy * yf + 2);
        ctx.closePath(); ctx.fill();
        if (ox < 0) {
          ctx.strokeStyle = "rgba(255, 162, 64, 0.48)"; ctx.lineWidth = 0.75;
          ctx.beginPath();
          ctx.moveTo(bdX + (ox - 2.2) * bdScale, fy * yf + 1);
          ctx.lineTo(bdX + ox * bdScale, fy * yf - sh * bdScale);
          ctx.stroke();
        }
      });

      // Rim Light nóng rực dọc mép trái (hướng về Orodruin) & mặt trong 2 sừng
      ctx.strokeStyle = "rgba(255, 182, 78, 0.84)";
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(bdX - 56 * bdScale, fy);
      ctx.lineTo(bdX - 45 * bdScale, fy * 0.81);
      ctx.lineTo(bdX - 49 * bdScale, fy * 0.74);
      ctx.lineTo(bdX - 33 * bdScale, fy * 0.68);
      ctx.lineTo(bdX - 36 * bdScale, fy * 0.60);
      ctx.lineTo(bdX - 25 * bdScale, fy * 0.54);
      ctx.lineTo(bdX - 29 * bdScale, fy * 0.45);
      ctx.lineTo(bdX - 19 * bdScale, fy * 0.37);
      ctx.lineTo(bdX - 15 * bdScale, bdTop + 21 * bdScale);
      ctx.quadraticCurveTo(bdX - 22 * bdScale, bdTop + 4 * bdScale, bdX - 19.5 * bdScale, bdTop - 13 * bdScale);
      ctx.stroke();

      // Khe cửa sổ lò rèn nhỏ sáng bất đối xứng (KHÔNG xếp lưới đều!)
      [
        [-8, 0.36, 1.0], [5, 0.40, 0.7], [-14, 0.49, 0.9], [-2, 0.47, 0.6], [11, 0.51, 0.8],
        [-22, 0.63, 0.95], [-9, 0.62, 0.65], [7, 0.65, 0.85], [19, 0.63, 0.55],
        [-31, 0.78, 0.9], [-16, 0.76, 0.7], [-1, 0.80, 0.85], [16, 0.78, 0.6], [30, 0.82, 0.75],
      ].forEach(([dx, yf, al]) => {
        ctx.fillStyle = `rgba(255, 166, 56, ${(al * 0.88).toFixed(2)})`;
        ctx.fillRect(bdX + dx * bdScale - 0.9, fy * yf, 1.8, 3.8 * bdScale);
      });

      // 5. CON MẮT SAURON RỰC LỬA GIỮA 2 SỪNG THÁP (VÀNH CORONA ĐA LỚP + TIA MỐNG MẮT + CON NGƯƠI KHE ĐỨNG SẮC LẠNH)
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      const eHalo = ctx.createRadialGradient(bdX, eyeY, 2, bdX, eyeY, 56 * bdScale);
      eHalo.addColorStop(0, "rgba(255, 252, 196, 0.98)");
      eHalo.addColorStop(0.24, "rgba(255, 138, 28, 0.84)");
      eHalo.addColorStop(0.58, "rgba(214, 42, 12, 0.30)");
      eHalo.addColorStop(1, "rgba(214, 42, 12, 0)");
      ctx.fillStyle = eHalo;
      ctx.beginPath(); ctx.ellipse(bdX, eyeY, 56 * bdScale, 34 * bdScale, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      const eyeW = 15.6 * bdScale;
      const eyeH = 8.6 * bdScale;
      // Vành lửa corona ngoài vươn liếm nhẹ quanh viền mắt
      ctx.strokeStyle = "rgba(255, 152, 42, 0.62)";
      ctx.lineWidth = 1.6 * bdScale;
      ctx.beginPath();
      ctx.moveTo(bdX - eyeW * 1.12, eyeY);
      ctx.quadraticCurveTo(bdX, eyeY - eyeH * 1.15, bdX + eyeW * 1.12, eyeY);
      ctx.quadraticCurveTo(bdX, eyeY + eyeH * 1.15, bdX - eyeW * 1.12, eyeY);
      ctx.closePath(); ctx.stroke();

      const irisG = ctx.createRadialGradient(bdX, eyeY, 1, bdX, eyeY, eyeW);
      irisG.addColorStop(0, "#FFFBC8");
      irisG.addColorStop(0.42, "#FFB42A");
      irisG.addColorStop(0.78, "#EA4C14");
      irisG.addColorStop(1, "#9E1B0A");
      ctx.fillStyle = irisG;
      ctx.beginPath();
      ctx.moveTo(bdX - eyeW, eyeY);
      ctx.quadraticCurveTo(bdX, eyeY - eyeH, bdX + eyeW, eyeY);
      ctx.quadraticCurveTo(bdX, eyeY + eyeH, bdX - eyeW, eyeY);
      ctx.closePath(); ctx.fill();

      // 14 tia lửa mảnh mống mắt tỏa đều quanh con ngươi
      ctx.strokeStyle = "rgba(255, 236, 144, 0.72)";
      ctx.lineWidth = 0.7;
      for (let k = 0; k < 14; k++) {
        const a = (k * Math.PI * 2) / 14;
        ctx.beginPath();
        ctx.moveTo(bdX + Math.cos(a) * 3.0 * bdScale, eyeY + Math.sin(a) * 2.2 * bdScale);
        ctx.lineTo(bdX + Math.cos(a) * 11.8 * bdScale, eyeY + Math.sin(a) * 5.8 * bdScale);
        ctx.stroke();
      }
      // Con ngươi khe đứng đen tuyền có viền lửa sáng mảnh sát mép
      ctx.fillStyle = "#060203";
      ctx.strokeStyle = "rgba(255, 246, 178, 0.85)";
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(bdX, eyeY - eyeH * 0.82);
      ctx.quadraticCurveTo(bdX + 2.35 * bdScale, eyeY, bdX, eyeY + eyeH * 0.82);
      ctx.quadraticCurveTo(bdX - 2.35 * bdScale, eyeY, bdX, eyeY - eyeH * 0.82);
      ctx.closePath(); ctx.fill(); ctx.stroke();

      // =====================================================================
      // LỚP 4C: VÁCH ĐÁ OBSIDIAN PHỦ VÂN ĐÓNG KHUNG TIỀN CẢNH (Toàn bộ bầy Fellbeast bay sống động 8-frame ở merch.js!)
      // =====================================================================

      const cragW = Math.min(w * 0.135, 92);
      [true, false].forEach((isL) => {
        ctx.save();
        ctx.beginPath();
        if (isL) {
          ctx.moveTo(-2, fy + 4); ctx.lineTo(-2, fy * 0.48);
          ctx.lineTo(cragW * 0.36, fy * 0.60); ctx.lineTo(cragW * 0.68, fy * 0.76); ctx.lineTo(cragW * 1.04, fy + 4);
        } else {
          ctx.moveTo(w + 2, fy + 4); ctx.lineTo(w + 2, fy * 0.51);
          ctx.lineTo(w - cragW * 0.36, fy * 0.63); ctx.lineTo(w - cragW * 0.68, fy * 0.77); ctx.lineTo(w - cragW * 1.04, fy + 4);
        }
        ctx.closePath();
        ctx.fillStyle = "#060305";
        ctx.fill();
        ctx.clip();
        applyMdStoneTex(isL ? 0 : w - cragW * 1.1, fy * 0.46, cragW * 1.15, fy * 0.56, 0.22);
        ctx.restore();

        ctx.strokeStyle = "rgba(255, 136, 44, 0.52)"; ctx.lineWidth = 1.1;
        ctx.beginPath();
        if (isL) {
          ctx.moveTo(0, fy * 0.48); ctx.lineTo(cragW * 0.36, fy * 0.60); ctx.lineTo(cragW * 0.68, fy * 0.76); ctx.lineTo(cragW * 1.02, fy);
        } else {
          ctx.moveTo(w, fy * 0.51); ctx.lineTo(w - cragW * 0.36, fy * 0.63); ctx.lineTo(w - cragW * 0.68, fy * 0.77); ctx.lineTo(w - cragW * 1.02, fy);
        }
        ctx.stroke();
      });

      // =====================================================================
      // LỚP 5: MẶT SÀN LIỀN MẠCH (fy -> h): THỀM ĐÁ BAZAN VỠ BẬC & TRO TÀN GORGOROTH + KHE ĐỊA NHIỆT KHU TRÚ
      // =====================================================================
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, fy, w, fh);
      ctx.clip();

      const flG = ctx.createLinearGradient(0, fy, 0, h);
      flG.addColorStop(0, "#151110");
      flG.addColorStop(0.44, "#211715");
      flG.addColorStop(1, "#0C0908");
      ctx.fillStyle = flG;
      ctx.fillRect(0, fy, w, fh);

      // Phủ chất liệu đá bazan xỉ lên toàn bộ mặt đất tiền cảnh
      applyMdStoneTex(0, fy, w, fh, 0.24);

      // Các bậc thềm đá bazan-tro nối phối cảnh tụ điểm (KHÔNG phẳng bệt!)
      ctx.fillStyle = "rgba(10, 5, 7, 0.72)";
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, fy + fh * 0.32);
      ctx.lineTo(w * 0.24, fy + fh * 0.42);
      ctx.lineTo(w * 0.40, fy + fh * 0.76);
      ctx.lineTo(w * 0.68, fy + fh * 0.68);
      ctx.lineTo(w * 0.86, fy + fh * 0.34);
      ctx.lineTo(w, fy + fh * 0.28);
      ctx.lineTo(w, h);
      ctx.closePath(); ctx.fill();

      // Vết nứt bazan nguội (dark cooled basalt fractures) tỏa phối cảnh trên nền sàn
      ctx.strokeStyle = "rgba(4, 2, 4, 0.68)";
      ctx.lineWidth = 1.05;
      [
        [[w * 0.16, fy + 2], [w * 0.24, fy + fh * 0.46], [w * 0.18, h]],
        [[w * 0.62, fy + 3], [w * 0.56, fy + fh * 0.54], [w * 0.66, h]],
        [[w * 0.82, fy + 2], [w * 0.78, fy + fh * 0.48], [w * 0.88, h]],
      ].forEach(([p0, p1, p2]) => {
        ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.stroke();
      });

      // Ánh hắt ấm của Con Mắt Sauron & Orodruin phản nhẹ trên các phiến đá obsidian
      const obsidianGlow = ctx.createRadialGradient(cx, fy + fh * 0.40, 8, cx, fy + fh * 0.44, Math.min(w * 0.46, 250));
      obsidianGlow.addColorStop(0, "rgba(255, 176, 76, 0.34)");
      obsidianGlow.addColorStop(0.48, "rgba(228, 104, 34, 0.16)");
      obsidianGlow.addColorStop(1, "rgba(228, 104, 34, 0)");
      ctx.fillStyle = obsidianGlow;
      ctx.fillRect(0, fy, w, fh);

      // Khe dung nham khu trú bên trái (tiếp nối đúng từ chân talus Mount Doom) + 1 khe nứt địa nhiệt sâu giữa-trái
      drawCoolingLavaFissure([
        [lavaTalusL, fy],
        [lavaTalusL - 10 * unit, fy + fh * 0.48],
        [lavaTalusL - 26 * unit, h],
      ], 2.4 * unit, true);

      const fissSpread = Math.min(w * 0.22, 145);
      drawCoolingLavaFissure([
        [cx - fissSpread * 0.58, h],
        [cx - fissSpread * 0.22, fy + fh * 0.58],
        [cx + fissSpread * 0.08, fy + fh * 0.42],
        [cx + fissSpread * 0.34, fy + fh * 0.68],
      ], 2.2 * unit, true);

      // Đá vỡ obsidian góc cạnh có bóng đổ & viền lửa ấm hắt từ phía nguồn sáng!
      [
        [w * 0.12, fy + fh * 0.64, 15 * unit, 6.0 * unit, 1],
        [w * 0.28, fy + fh * 0.80, 10.5 * unit, 4.2 * unit, 1],
        [w * 0.74, fy + fh * 0.76, 12.5 * unit, 5.0 * unit, -1],
        [w * 0.88, fy + fh * 0.58, 16 * unit, 6.2 * unit, -1],
      ].forEach(([rx0, ry0, rw0, rh0, litD]) => {
        // Bóng đổ dài của tảng đá obsidian
        ctx.fillStyle = "rgba(3, 1, 3, 0.72)";
        ctx.beginPath();
        ctx.ellipse(rx0 - litD * rw0 * 0.35, ry0 + 1.2, rw0 * 1.15, rh0 * 0.32, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(rx0 - rw0, ry0);
        ctx.lineTo(rx0 - rw0 * 0.45, ry0 - rh0);
        ctx.lineTo(rx0 + rw0 * 0.38, ry0 - rh0 * 0.72);
        ctx.lineTo(rx0 + rw0, ry0);
        ctx.closePath();
        ctx.fillStyle = "#080406";
        ctx.fill();
        ctx.clip();
        // Mặt vát đá bắt ánh lửa nhẹ
        ctx.fillStyle = "rgba(74, 28, 18, 0.45)";
        ctx.beginPath();
        ctx.moveTo(rx0 - rw0 * 0.45, ry0 - rh0);
        ctx.lineTo(rx0 + rw0 * 0.38, ry0 - rh0 * 0.72);
        ctx.lineTo(rx0 + litD * rw0 * 0.6, ry0);
        ctx.lineTo(rx0 - litD * rw0 * 0.1, ry0);
        ctx.closePath(); ctx.fill();
        applyMdStoneTex(rx0 - rw0, ry0 - rh0, rw0 * 2, rh0 + 2, 0.22);
        ctx.restore();

        ctx.strokeStyle = "rgba(255, 142, 48, 0.34)"; ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(rx0 - rw0 * 0.45, ry0 - rh0);
        ctx.lineTo(rx0 + rw0 * 0.38, ry0 - rh0 * 0.72);
        ctx.stroke();
      });
      ctx.restore();

      const rimMD = ctx.createLinearGradient(0, 0, w, 0);
      rimMD.addColorStop(0, "rgba(218, 72, 18, 0.14)");
      rimMD.addColorStop(0.5, "rgba(255, 158, 60, 0.50)");
      rimMD.addColorStop(1, "rgba(218, 72, 18, 0.14)");
      ctx.fillStyle = rimMD;
      ctx.fillRect(0, fy, w, 1.15);

      // =====================================================================
      // LỚP 6: HẬU KỲ — VÂN HẠT TRO FILM GRAIN 128×128 (SEED CỐ ĐỊNH) + VIGNETTE TỐI GÓC
      // =====================================================================
      if (typeof releaseCanvas === "function") releaseCanvas(mdStoneTile);

      const mdGrain = document.createElement("canvas");
      mdGrain.width = 128; mdGrain.height = 128;
      const mgctx = mdGrain.getContext("2d");
      const mgImg = mgctx.createImageData(128, 128);
      const mgd = mgImg.data;
      for (let gi = 0; gi < mgd.length; gi += 4) {
        const v = Math.floor(108 + mRand() * 40);
        mgd[gi] = v + 4;
        mgd[gi + 1] = v;
        mgd[gi + 2] = v - 2;
        mgd[gi + 3] = 255;
      }
      mgctx.putImageData(mgImg, 0, 0);
      ctx.save();
      ctx.globalCompositeOperation = "overlay";
      ctx.globalAlpha = 0.042;
      const mgPat = ctx.createPattern(mdGrain, "repeat");
      if (mgPat) {
        ctx.fillStyle = mgPat;
        ctx.fillRect(0, 0, w, h);
      }
      ctx.restore();
      if (typeof releaseCanvas === "function") releaseCanvas(mdGrain);

      const mdVig = ctx.createRadialGradient(cx, h * 0.48, Math.min(w, h) * 0.34, cx, h * 0.50, Math.max(w, h) * 0.76);
      mdVig.addColorStop(0, "rgba(8, 3, 5, 0)");
      mdVig.addColorStop(1, "rgba(6, 2, 4, 0.44)");
      ctx.fillStyle = mdVig;
      ctx.fillRect(0, 0, w, h);

      return _storeCabinetBgCache(cacheKey, c);
    }

    // -------------------------------------------------------------------------
    // SCENE D: SÔNG ANDUIN & ARGONATH (light) v180 — ĐỢT 1 ULTRA MATTE PAINTING (ALAN LEE × JOHN HOWE)
    //   • Canon 100%: CẢ 2 TƯỢNG ISILDUR (trái) & ANÁRION (phải) ĐỀU GIƠ TAY TRÁI (+X), CẦM RÌU CHIẾN TAY PHẢI (-X) (0 lật gương, 0 rune LED!)
    //   • 1) Phản chiếu nước thật cắt lát theo sóng (Wave-Displaced Real Reflection): chụp toàn bộ trời, Tol Brandir, Emyn Muil & 2 tượng rồi cắt lát 1.5px lật Y uốn sóng
    //   • 2) Chất liệu đá Granite procedural (128×128 PRNG) + vệt ố nước mưa chảy dọc từ vành mũ, cầu vai, đai giáp & bậc bệ đá (xóa phẳng gradient!)
    //   • 3) Điêu khắc sâu Warm Light / Cool Shadow: cầu vai giáp xếp lớp, gờ mày/gò má/cánh mũ khắc rãnh lông, đốt ngón tay, vách Emyn Muil phá cạnh đa tần + thác xa + thông cành hữu cơ
    //   • 4) Sông Anduin liền mạch 0 cắt `fy`: đá ngầm dưới nước nông, cặp sóng nổi khối 3D (bụng tối + đỉnh lóe sáng), bọt trắng ôm chân bệ & 3 xuồng gỗ xám Lothlórien
    // -------------------------------------------------------------------------
    const { statScale, gorgeHalf, leftX, rightX, riverHalfW, argWaterlineY, argBoats } = M;

    // PRNG cố định + nhiễu đa tần phá cạnh thẳng vector
    let aSeed = 0x41524750;
    const aRand = () => {
      aSeed = (aSeed * 1664525 + 1013904223) >>> 0;
      return aSeed / 4294967296;
    };
    const argNoise = (t, off = 0) =>
      Math.sin(t * 6.9 + off) * 0.50 +
      Math.sin(t * 16.3 + off * 1.8) * 0.32 +
      Math.cos(t * 29.7 + off * 2.4) * 0.18;

    const pal = {
      sky0: "#547B6A", sky1: "#7CA188", sky2: "#B3C3A0", sky3: "#DFD4AC", sky4: "#F3E1B2", sky5: "#FFF2CE",
      farMt: "rgba(86, 118, 98, 0.42)", midMt: "rgba(52, 82, 64, 0.66)", deepMt: "rgba(33, 56, 42, 0.86)",
      vInk: "#1D2C23", vShadow: "#32493A", vCool: "#425F4B", vDark: "#536E56", vMid: "#899A7E", vHi: "#E5D8B2", vSpec: "#FFF7E2",
      mossDark: "rgba(37, 84, 56, 0.72)", mossLit: "rgba(116, 152, 88, 0.58)",
      fl0: "#1D3228", fl1: "#2A4738", fl2: "#14221B",
      rvEdge: "rgba(184, 204, 172, 0.42)", rvCore: "rgba(255, 236, 194, 0.86)",
    };

    // Procedural Granite Stone Tile (128×128) — hạt khoáng + khe nứt vi mô phá sạch bề mặt vector phẳng
    const stoneTile = document.createElement("canvas");
    stoneTile.width = 128; stoneTile.height = 128;
    const stCtx = stoneTile.getContext("2d");
    const stImg = stCtx.createImageData(128, 128);
    const std = stImg.data;
    for (let gi = 0; gi < std.length; gi += 4) {
      const r1 = aRand();
      const speck = r1 < 0.08 ? -42 : r1 > 0.92 ? 36 : (r1 - 0.5) * 44;
      const baseV = Math.max(0, Math.min(255, Math.round(126 + speck)));
      std[gi] = Math.min(255, baseV + 3);
      std[gi + 1] = Math.min(255, baseV + 2);
      std[gi + 2] = Math.max(0, baseV - 3);
      std[gi + 3] = 255;
    }
    stCtx.putImageData(stImg, 0, 0);
    // Thêm các vết rỗ phong hóa & mạch nứt nhỏ trên tile đá
    stCtx.strokeStyle = "rgba(42, 54, 56, 0.36)";
    stCtx.lineWidth = 0.8;
    for (let ci = 0; ci < 18; ci++) {
      const sx = aRand() * 128, sy = aRand() * 128;
      stCtx.beginPath();
      stCtx.moveTo(sx, sy);
      stCtx.lineTo(sx + (aRand() - 0.5) * 18, sy + 5 + aRand() * 14);
      stCtx.stroke();
    }
    const stonePat = ctx.createPattern(stoneTile, "repeat");

    const applyStoneTexture = (x0, y0, tw, th, alpha = 0.22) => {
      if (!stonePat) return;
      ctx.save();
      ctx.globalCompositeOperation = "overlay";
      ctx.globalAlpha = alpha;
      ctx.fillStyle = stonePat;
      ctx.fillRect(x0, y0, tw, th);
      ctx.restore();
    };

    // Vệt ố nước mưa chảy dọc từ các gờ đá (weathering streaks)
    const drawWeatheringStreaks = (xs, yStart, len, alpha = 0.24) => {
      ctx.save();
      xs.forEach((sx, idx) => {
        const l0 = len * (0.65 + (idx % 3) * 0.22);
        const sg = ctx.createLinearGradient(sx, yStart, sx, yStart + l0);
        sg.addColorStop(0, `rgba(18, 30, 34, ${alpha.toFixed(2)})`);
        sg.addColorStop(0.55, `rgba(22, 36, 40, ${(alpha * 0.45).toFixed(2)})`);
        sg.addColorStop(1, "rgba(22, 36, 40, 0)");
        ctx.strokeStyle = sg;
        ctx.lineWidth = 1.2 + (idx % 2) * 0.7;
        ctx.beginPath();
        ctx.moveTo(sx, yStart);
        ctx.quadraticCurveTo(sx + (idx % 2 === 0 ? 0.8 : -0.8), yStart + l0 * 0.5, sx, yStart + l0);
        ctx.stroke();
      });
      ctx.restore();
    };

    // Thông núi Emyn Muil hữu cơ nhiều tầng cành bất đối xứng + viền nắng ấm phía khe sông (bỏ tam giác icon!)
    const drawGorgePine = (px0, py0, sc, litDir = 1, darkCol = "#1F3438", rimCol = "rgba(182, 198, 152, 0.52)") => {
      ctx.save();
      ctx.translate(px0, py0);
      ctx.scale(sc, sc);
      ctx.strokeStyle = "#1B2C30";
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(0, 3.2); ctx.lineTo(0, -15.5); ctx.stroke();
      const boughs = [
        [-15.2, 2.2, 1.5], [-12.0, 4.0, 2.6], [-8.8, 5.4, 3.4], [-5.2, 6.6, 4.1], [-1.5, 7.6, 4.4],
      ];
      boughs.forEach(([by, bw, bh], bi) => {
        const lean = (bi % 2 === 0 ? 0.6 : -0.5);
        ctx.fillStyle = darkCol;
        ctx.beginPath();
        ctx.moveTo(0, by - bh * 0.75);
        ctx.quadraticCurveTo(-bw * 0.58, by + bh * 0.15, -bw + lean, by + bh * 0.55);
        ctx.quadraticCurveTo(-bw * 0.32, by + bh * 0.25, 0, by + bh * 0.52);
        ctx.quadraticCurveTo(bw * 0.35, by + bh * 0.25, bw + lean, by + bh * 0.48);
        ctx.quadraticCurveTo(bw * 0.55, by + bh * 0.10, 0, by - bh * 0.75);
        ctx.closePath();
        ctx.fill();
        // Mép cành hướng ra khe sông bắt ánh nắng sớm
        ctx.fillStyle = rimCol;
        ctx.beginPath();
        ctx.moveTo(0, by - bh * 0.72);
        ctx.quadraticCurveTo(litDir * bw * 0.54, by + bh * 0.08, litDir * bw * 0.92, by + bh * 0.42);
        ctx.quadraticCurveTo(litDir * bw * 0.36, by + bh * 0.14, 0, by + bh * 0.18);
        ctx.closePath();
        ctx.fill();
      });
      ctx.restore();
    };

    // Dây leo & rêu rủ mềm trên vách đá và vai/bệ tượng cổ đại
    const drawHangingVine = (vx, vy, len, sway, darkCol, litCol) => {
      ctx.save();
      ctx.strokeStyle = darkCol;
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(vx, vy);
      ctx.quadraticCurveTo(vx + sway, vy + len * 0.52, vx - sway * 0.45, vy + len);
      ctx.stroke();
      const leaves = Math.max(3, Math.round(len / 5.2));
      for (let li = 1; li <= leaves; li++) {
        const u = li / (leaves + 0.5);
        const lx = vx + sway * (2 * u * (1 - u)) - sway * 0.45 * u * u;
        const ly = vy + len * u;
        const side = li % 2 === 0 ? 1 : -1;
        ctx.fillStyle = li % 2 === 0 ? litCol : darkCol;
        ctx.beginPath();
        ctx.ellipse(lx + side * 1.9, ly, 2.2, 1.05, side * 0.45, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    };

    // =====================================================================
    // PASS A: BẦU TRỜI · MÂY · TOL BRANDIR · EMYN MUIL 3 TẦNG + THÁC XA · GOD RAYS
    // =====================================================================
    const skyG = ctx.createLinearGradient(0, 0, 0, argWaterlineY + 22);
    skyG.addColorStop(0, pal.sky0);
    skyG.addColorStop(0.20, pal.sky1);
    skyG.addColorStop(0.46, pal.sky2);
    skyG.addColorStop(0.72, pal.sky3);
    skyG.addColorStop(0.89, pal.sky4);
    skyG.addColorStop(1, pal.sky5);
    ctx.fillStyle = skyG;
    ctx.fillRect(0, 0, w, argWaterlineY + 26);

    const cleftGlow = ctx.createRadialGradient(cx, fy * 0.80, 6, cx, fy * 0.74, Math.max(gorgeHalf * 2.18, fy * 0.90));
    cleftGlow.addColorStop(0, "rgba(255, 250, 232, 0.82)");
    cleftGlow.addColorStop(0.36, "rgba(255, 229, 186, 0.38)");
    cleftGlow.addColorStop(0.74, "rgba(214, 203, 162, 0.12)");
    cleftGlow.addColorStop(1, "rgba(214, 203, 162, 0)");
    ctx.fillStyle = cleftGlow;
    ctx.fillRect(0, 0, w, argWaterlineY + 26);

    // Mây hẻm núi Anduin Offscreen Alpha-Offset (gió windDir = +1)
    drawLotrSoftWisps([
      [cx - w * 0.14, fy * 0.14, Math.min(w * 0.24, 180), 8.2, -0.03, 0.85],
      [cx + w * 0.18, fy * 0.12, Math.min(w * 0.22, 165), 7.8, -0.02, 0.80],
      [cx + w * 0.02, fy * 0.33, Math.min(w * 0.28, 210), 9.6, -0.02, 0.66],
    ], "255,248,224", 0.34);

    const argCloudL = {
      topCol: "#FFFDF6", midCol: "#F5EAD2", botCol: "#A4BAB0",
      shadeCol: "rgba(80,118,116,0.28)", bounceCol: "rgba(255,234,192,0.38)",
      rimCol: "rgba(255,252,234,0.96)", glowRgb: "255,236,194", glowAlpha: 0.36,
      sunDir: 1, alpha: 0.88, variant: 0,
    };
    const argCloudR = { ...argCloudL, sunDir: -1, variant: 1, alpha: 0.86 };
    const argCloudSc = Math.min(unit * 0.96, 1.24);
    drawLotrPainterlyCloud(cx - gorgeHalf * 0.72, fy * 0.21, 1.00 * argCloudSc, argCloudL);
    drawLotrPainterlyCloud(cx + gorgeHalf * 0.76, fy * 0.19, 0.96 * argCloudSc, argCloudR);
    drawLotrPainterlyCloud(cx + gorgeHalf * 0.08, fy * 0.12, 0.74 * argCloudSc, { ...argCloudL, variant: 2, alpha: 0.78 });
    if (isWide) {
      drawLotrPainterlyCloud(w * 0.08, fy * 0.16, 0.84 * argCloudSc, { ...argCloudL, variant: 1, alpha: 0.72 });
      drawLotrPainterlyCloud(w * 0.92, fy * 0.17, 0.84 * argCloudSc, { ...argCloudR, variant: 2, alpha: 0.72 });
    }

    // ĐỈNH TOL BRANDIR (TINDROCK) — đa diện sáng/tối nhẹ trong sương xa (giữ thoáng Center Safe Zone!)
    const tolX = cx + gorgeHalf * 0.03;
    const tolTopY = fy * 0.42;
    const tolBaseY = argWaterlineY + 8;
    const tolHW = Math.min(28 * unit, gorgeHalf * 0.21);
    const tolG = ctx.createLinearGradient(tolX, tolTopY, tolX, tolBaseY);
    tolG.addColorStop(0, "rgba(104, 140, 136, 0.50)");
    tolG.addColorStop(0.55, "rgba(148, 170, 152, 0.36)");
    tolG.addColorStop(1, "rgba(232, 220, 186, 0.06)");
    ctx.fillStyle = tolG;
    ctx.beginPath();
    ctx.moveTo(tolX - tolHW, tolBaseY);
    ctx.lineTo(tolX - tolHW * 0.72, tolTopY + (tolBaseY - tolTopY) * 0.40);
    ctx.lineTo(tolX - tolHW * 0.36, tolTopY + (tolBaseY - tolTopY) * 0.14);
    ctx.lineTo(tolX - tolHW * 0.05, tolTopY);
    ctx.lineTo(tolX + tolHW * 0.25, tolTopY + (tolBaseY - tolTopY) * 0.19);
    ctx.lineTo(tolX + tolHW * 0.58, tolTopY + (tolBaseY - tolTopY) * 0.35);
    ctx.lineTo(tolX + tolHW * 1.06, tolBaseY);
    ctx.closePath();
    ctx.fill();
    // Diện bắt nắng sớm vs sườn tối lạnh trên đỉnh Tol Brandir
    ctx.fillStyle = "rgba(255, 244, 214, 0.26)";
    ctx.beginPath();
    ctx.moveTo(tolX - tolHW * 0.05, tolTopY);
    ctx.lineTo(tolX + tolHW * 0.25, tolTopY + (tolBaseY - tolTopY) * 0.19);
    ctx.lineTo(tolX + tolHW * 0.12, tolTopY + (tolBaseY - tolTopY) * 0.58);
    ctx.lineTo(tolX - tolHW * 0.16, tolTopY + (tolBaseY - tolTopY) * 0.50);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(62, 92, 96, 0.22)";
    ctx.beginPath();
    ctx.moveTo(tolX - tolHW * 0.05, tolTopY);
    ctx.lineTo(tolX - tolHW * 0.36, tolTopY + (tolBaseY - tolTopY) * 0.14);
    ctx.lineTo(tolX - tolHW * 0.56, tolTopY + (tolBaseY - tolTopY) * 0.64);
    ctx.lineTo(tolX - tolHW * 0.16, tolTopY + (tolBaseY - tolTopY) * 0.50);
    ctx.closePath();
    ctx.fill();

    // Helper: Dải thác nước mảnh mờ sương đổ từ vách núi Emyn Muil xa xuống khe sông
    const drawDistantWaterfall = (wx, wy0, wy1, wTop, wBot, alpha = 0.42) => {
      const wg = ctx.createLinearGradient(wx, wy0, wx, wy1);
      wg.addColorStop(0, `rgba(248, 246, 232, ${(alpha * 0.55).toFixed(2)})`);
      wg.addColorStop(0.55, `rgba(224, 238, 232, ${alpha.toFixed(2)})`);
      wg.addColorStop(1, "rgba(218, 230, 216, 0)");
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.moveTo(wx - wTop * 0.5, wy0);
      ctx.lineTo(wx + wTop * 0.5, wy0);
      ctx.lineTo(wx + wBot * 0.5, wy1);
      ctx.lineTo(wx - wBot * 0.5, wy1);
      ctx.closePath();
      ctx.fill();
      // Bụi nước mờ dưới chân thác
      const spG = ctx.createRadialGradient(wx, wy1 - 2, 1, wx, wy1 - 2, wBot * 3.8);
      spG.addColorStop(0, `rgba(244, 242, 224, ${(alpha * 0.68).toFixed(2)})`);
      spG.addColorStop(1, "rgba(218, 228, 214, 0)");
      ctx.fillStyle = spG;
      ctx.beginPath(); ctx.ellipse(wx, wy1 - 2, wBot * 3.8, wBot * 1.6, 0, 0, Math.PI * 2); ctx.fill();
    };

    // Dãy Emyn Muil 3 tầng phá cạnh đa tần + thớ đá phân tầng + thác xa + thông cành hữu cơ
    const drawNoisyGorgeRidge = (spanMul, baseFrac, dipFrac, noiseAmp, seedOff, fillCol, rimAlpha, opts = {}) => {
      const { withPines = false, pineCol = "#264042", pineRim = "rgba(176, 194, 152, 0.42)", withWaterfall = false, texAlpha = 0.14 } = opts;
      const xStart = cx - gorgeHalf * spanMul;
      const xEnd = cx + gorgeHalf * spanMul;
      const steps = 30;
      const pts = [];
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const x = xStart + u * (xEnd - xStart);
        const valley = Math.exp(-Math.pow((u - 0.5) / 0.23, 2)) * (fy * dipFrac);
        const y = fy * baseFrac + valley + argNoise(u * 4.6, seedOff) * (fy * noiseAmp);
        pts.push([x, y]);
      }
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(xStart, argWaterlineY + 14);
      pts.forEach(([x, y]) => ctx.lineTo(x, y));
      ctx.lineTo(xEnd, argWaterlineY + 14);
      ctx.closePath();
      ctx.fillStyle = fillCol;
      ctx.fill();
      ctx.clip();

      // Diện vách bắt nắng khe sông + vân đá granite + thớ đá nghiêng địa chất
      const facetG = ctx.createRadialGradient(cx, fy * 0.78, 6, cx, fy * 0.78, gorgeHalf * spanMul * 0.88);
      facetG.addColorStop(0, "rgba(255, 238, 198, 0.28)");
      facetG.addColorStop(0.55, "rgba(182, 198, 174, 0.10)");
      facetG.addColorStop(1, "rgba(32, 52, 58, 0)");
      ctx.fillStyle = facetG;
      ctx.fillRect(xStart, fy * 0.34, xEnd - xStart, argWaterlineY - fy * 0.24);

      applyStoneTexture(xStart, fy * 0.34, xEnd - xStart, argWaterlineY - fy * 0.20, texAlpha);

      // Thớ đá cắt chéo tạo khối vách núi thực thay vì mảng màu bệt
      ctx.strokeStyle = "rgba(18, 32, 36, 0.24)";
      ctx.lineWidth = 0.9;
      for (let s = 3; s < steps - 3; s += 4) {
        const [px0, py0] = pts[s];
        const dir = px0 < cx ? 1 : -1;
        ctx.beginPath();
        ctx.moveTo(px0, py0);
        ctx.lineTo(px0 + dir * 18 * unit, py0 + 26 * unit);
        ctx.stroke();
      }
      ctx.restore();

      if (rimAlpha > 0) {
        ctx.strokeStyle = `rgba(255, 242, 208, ${rimAlpha.toFixed(2)})`;
        ctx.lineWidth = 1.05;
        ctx.beginPath();
        pts.forEach(([x, y], idx) => { if (idx === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
        ctx.stroke();
      }

      if (withWaterfall) {
        const [wlx, wly] = pts[10];
        const [wrx, wry] = pts[20];
        drawDistantWaterfall(wlx + 3 * unit, wly + 6 * unit, argWaterlineY + 2, 1.5 * unit, 3.6 * unit, 0.44);
        drawDistantWaterfall(wrx - 3 * unit, wry + 8 * unit, argWaterlineY + 2, 1.3 * unit, 3.0 * unit, 0.36);
      }

      if (withPines) {
        [4, 6, 8, 10, 20, 22, 24, 26].forEach((pi, k) => {
          const [px0, py0] = pts[pi];
          const lDir = px0 < cx ? 1 : -1;
          drawGorgePine(px0, py0 + 2.5 * unit, (0.42 + (k % 3) * 0.14) * unit, lDir, pineCol, pineRim);
        });
      }
    };

    drawNoisyGorgeRidge(1.78, 0.47, 0.19, 0.042, 1.3, pal.farMt, 0.34, { withPines: false, texAlpha: 0.08 });
    drawLotrSoftWisps([[cx, fy * 0.65, Math.max(gorgeHalf * 1.48, 215), fy * 0.09, 0, 0.88]], "236,226,194", 0.32);
    drawNoisyGorgeRidge(1.44, 0.59, 0.21, 0.036, 4.1, pal.midMt, 0.46, { withPines: true, pineCol: "#294648", pineRim: "rgba(182, 198, 154, 0.42)", withWaterfall: true, texAlpha: 0.14 });
    drawLotrSoftWisps([[cx, fy * 0.77, Math.max(gorgeHalf * 1.24, 180), fy * 0.075, 0, 0.84]], "244,232,196", 0.30);
    drawNoisyGorgeRidge(1.18, 0.70, 0.18, 0.028, 7.6, pal.deepMt, 0.58, { withPines: true, pineCol: "#1E3438", pineRim: "rgba(196, 208, 162, 0.50)", texAlpha: 0.18 });

    // Chùm tia God Rays volumetric feather 4 chiều rọi từ trên cao xuống khe sáng Anduin
    drawLotrFeatheredRays({
      srcX: cx + w * 0.02, srcY: -fy * 0.06,
      coreRgb: "255,248,224", midRgb: "255,228,188", edgeRgb: "176,188,166",
      alpha: 0.24, targets: [-0.16, 0.0, 0.16], raySpread: 0.24,
    });

    // =====================================================================
    // PASS B: NỀN SÔNG ANDUIN LIỀN MẠCH TỪ KHE XA (`argWaterlineY`) XUỐNG TẬN ĐÁY `h` (0 CẮT NGANG `fy`!)
    //   • Vẽ lớp nền sông trước để 2 tượng vua đứng trực tiếp TRONG lòng sông, sau đó chụp thật để tạo phản chiếu cắt lát sóng!
    // =====================================================================
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-2, h + 2);
    ctx.lineTo(-2, argWaterlineY + 2);
    ctx.quadraticCurveTo(cx, argWaterlineY - 6 * unit, w + 2, argWaterlineY + 2);
    ctx.lineTo(w + 2, h + 2);
    ctx.closePath();
    const riverBaseG = ctx.createLinearGradient(0, argWaterlineY - 4, 0, h);
    riverBaseG.addColorStop(0, "#507372");
    riverBaseG.addColorStop(0.24, "#2B464A");
    riverBaseG.addColorStop(0.62, "#284348");
    riverBaseG.addColorStop(1, "#142428");
    ctx.fillStyle = riverBaseG;
    ctx.fill();
    ctx.clip();

    // Sương nước mềm hòa mượt mặt sông xa vào chân núi Tol Brandir
    const horizonMistG = ctx.createLinearGradient(0, argWaterlineY - 6, 0, argWaterlineY + 30 * unit);
    horizonMistG.addColorStop(0, "rgba(250, 232, 194, 0.62)");
    horizonMistG.addColorStop(0.48, "rgba(186, 202, 180, 0.24)");
    horizonMistG.addColorStop(1, "rgba(38, 59, 63, 0)");
    ctx.fillStyle = horizonMistG;
    ctx.fillRect(0, argWaterlineY - 6, w, 34 * unit);

    // Dải sáng phản chiếu nền ở đoạn khe sông xa (giữa 2 tượng, từ argWaterlineY -> fy + 4)
    const farRvG = ctx.createLinearGradient(cx - riverHalfW * 0.55, fy, cx + riverHalfW * 0.55, fy);
    farRvG.addColorStop(0, "rgba(0,0,0,0)");
    farRvG.addColorStop(0.28, "rgba(184, 202, 178, 0.34)");
    farRvG.addColorStop(0.50, "rgba(255, 238, 198, 0.78)");
    farRvG.addColorStop(0.72, "rgba(184, 202, 178, 0.34)");
    farRvG.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = farRvG;
    ctx.beginPath();
    ctx.moveTo(cx - riverHalfW * 0.14, argWaterlineY - 2);
    ctx.lineTo(cx - riverHalfW * 0.44, fy + 8);
    ctx.lineTo(cx + riverHalfW * 0.44, fy + 8);
    ctx.lineTo(cx + riverHalfW * 0.14, argWaterlineY - 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    const drawRiverRock = (rx0, ry0, rw0, rh0, darkCol, litCol, rimCol, withFoam = false) => {
      if (withFoam) {
        const fmG = ctx.createRadialGradient(rx0, ry0 + 1.2, rw0 * 0.22, rx0, ry0 + 1.4, rw0 * 1.42);
        fmG.addColorStop(0, "rgba(255, 250, 236, 0.52)");
        fmG.addColorStop(0.55, "rgba(196, 226, 216, 0.24)");
        fmG.addColorStop(1, "rgba(196, 226, 216, 0)");
        ctx.fillStyle = fmG;
        ctx.beginPath(); ctx.ellipse(rx0, ry0 + 1.3, rw0 * 1.42, Math.max(2.6, rh0 * 0.44), 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(rx0 - rw0, ry0);
      ctx.lineTo(rx0 - rw0 * 0.74, ry0 - rh0 * 0.70);
      ctx.lineTo(rx0 - rw0 * 0.20, ry0 - rh0);
      ctx.lineTo(rx0 + rw0 * 0.44, ry0 - rh0 * 0.82);
      ctx.lineTo(rx0 + rw0, ry0);
      ctx.closePath();
      ctx.fillStyle = darkCol;
      ctx.fill();
      ctx.clip();
      if (litCol) {
        ctx.fillStyle = litCol;
        ctx.beginPath();
        ctx.moveTo(rx0 - rw0 * 0.20, ry0 - rh0);
        ctx.lineTo(rx0 + rw0 * 0.44, ry0 - rh0 * 0.82);
        ctx.lineTo(rx0 + rw0, ry0);
        ctx.lineTo(rx0 + rw0 * 0.08, ry0);
        ctx.closePath();
        ctx.fill();
      }
      applyStoneTexture(rx0 - rw0, ry0 - rh0, rw0 * 2, rh0 + 2, 0.24);
      ctx.restore();
      if (rimCol) {
        ctx.strokeStyle = rimCol;
        ctx.lineWidth = 0.95;
        ctx.beginPath();
        ctx.moveTo(rx0 - rw0 * 0.20, ry0 - rh0);
        ctx.lineTo(rx0 + rw0 * 0.44, ry0 - rh0 * 0.82);
        ctx.lineTo(rx0 + rw0, ry0);
        ctx.stroke();
      }
      if (withFoam) {
        ctx.strokeStyle = "rgba(255, 249, 232, 0.68)";
        ctx.lineWidth = 0.92;
        ctx.beginPath();
        ctx.moveTo(rx0 - rw0 * 1.08, ry0 + 0.6);
        ctx.quadraticCurveTo(rx0, ry0 + 2.5, rx0 + rw0 * 1.08, ry0 + 0.6);
        ctx.stroke();
      }
    };

    // =====================================================================
    // PASS C: HAI TƯỢNG VUA ARGONATH — ISILDUR (TRÁI) & ANÁRION (PHẢI) ĐIÊU KHẮC ĐÁ GRANITE 3D SÂU!
    //   • KHÔNG LẬT GƯƠNG (`scale(sc, sc)` cho cả hai!) -> Cả 2 đều giơ TAY TRÁI (+X), cầm rìu TAY PHẢI (-X) chuẩn Canon Tolkien!
    //   • Vân đá granite + vệt ố nước mưa + cầu vai giáp xếp lớp + gờ mày/gò má + rãnh lông cánh mũ + khớp ngón tay + vách Emyn Muil phá cạnh đa tần!
    // =====================================================================
    const drawArgonathKing = (cfg) => {
      const { x, baseY, sc, isLeftBank } = cfg;
      const litSide = isLeftBank ? 1 : -1;
      const bankReach = isLeftBank ? Math.max(265, (x / sc) + 32) : Math.max(265, ((w - x) / sc) + 32);

      ctx.save();
      ctx.translate(x, baseY);
      ctx.scale(sc, sc);

      const rimGrad = ctx.createLinearGradient(0, -246, 0, 0);
      rimGrad.addColorStop(0, "rgba(255, 248, 226, 0.92)");
      rimGrad.addColorStop(0.55, "rgba(255, 234, 196, 0.76)");
      rimGrad.addColorStop(1, "rgba(255, 224, 182, 0.54)");

      // Warm Light / Cool Shadow gradient khối đá 3D (thêm bóng phản sáng xanh lạnh `#3E5E64` ở mép khuất sáng!)
      const makeLitGrad = (xA, xB, yRef = -100) => {
        const g = ctx.createLinearGradient(litSide > 0 ? xA : xB, yRef, litSide > 0 ? xB : xA, yRef);
        g.addColorStop(0, pal.vCool);
        g.addColorStop(0.14, pal.vInk);
        g.addColorStop(0.38, pal.vShadow);
        g.addColorStop(0.68, pal.vMid);
        g.addColorStop(0.91, pal.vHi);
        g.addColorStop(1, pal.vSpec);
        return g;
      };

      // 4A. VÁCH NÚI EMYN MUIL PHÁ CẠNH ĐA TẦN ÔM LƯNG TƯỢNG + VÂN ĐÁ + DIỆN SÁNG/TỐI + THÔNG HỮU CƠ & DÂY LEO
      ctx.save();
      const cliffDir = isLeftBank ? -1 : 1;
      const cTopOuter = isLeftBank ? -178 : -134;
      const cShoulder = isLeftBank ? -112 : -94;
      const cMid = isLeftBank ? -54 : -46;
      const cliffPts = [];
      const cSteps = 14;
      for (let ci = 0; ci <= cSteps; ci++) {
        const u = ci / cSteps;
        const cxPt = cliffDir * (bankReach * (1 - u) + 42 * u);
        const baseY0 = u < 0.45
          ? cTopOuter + (u / 0.45) * 34
          : u < 0.76
          ? (cTopOuter + 34) + ((u - 0.45) / 0.31) * (cShoulder - (cTopOuter + 34))
          : cShoulder + ((u - 0.76) / 0.24) * (cMid - cShoulder);
        const jag = argNoise(u * 3.8, isLeftBank ? 2.1 : 6.4) * 9.5;
        cliffPts.push([cxPt, baseY0 + jag]);
      }

      ctx.beginPath();
      ctx.moveTo(cliffDir * bankReach, 10);
      cliffPts.forEach(([px0, py0]) => ctx.lineTo(px0, py0));
      ctx.lineTo(cliffDir * 42, 10);
      ctx.closePath();
      const cliffG = ctx.createLinearGradient(cliffDir * bankReach, -170, cliffDir * 40, 10);
      cliffG.addColorStop(0, "#192A2F");
      cliffG.addColorStop(0.55, "#243A3F");
      cliffG.addColorStop(1, "#324D52");
      ctx.fillStyle = cliffG;
      ctx.fill();
      ctx.save();
      ctx.clip();
      // Diện vách đá bắt nắng vàng ấm vs khe hốc đá xanh lam tối
      ctx.fillStyle = "rgba(122, 151, 144, 0.34)";
      ctx.beginPath();
      ctx.moveTo(cliffPts[6][0], cliffPts[6][1]);
      ctx.lineTo(cliffPts[10][0], cliffPts[10][1]);
      ctx.lineTo(cliffPts[13][0], cliffPts[13][1]);
      ctx.lineTo(cliffDir * 78, cMid + 14);
      ctx.lineTo(cliffDir * 116, cShoulder + 28);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "rgba(16, 28, 32, 0.56)";
      ctx.beginPath();
      ctx.moveTo(cliffPts[8][0], cliffPts[8][1] + 6);
      ctx.lineTo(cliffDir * 98, -24);
      ctx.lineTo(cliffDir * 66, 10);
      ctx.lineTo(cliffDir * 44, 10);
      ctx.closePath();
      ctx.fill();
      applyStoneTexture(isLeftBank ? -bankReach : 38, -190, bankReach - 30, 205, 0.24);
      ctx.restore();

      // Thông cành hữu cơ & dây leo rủ bám gờ đá Emyn Muil
      drawGorgePine(cliffPts[5][0], cliffPts[5][1] + 2, 0.80, -cliffDir, "#1D3136", "rgba(188, 204, 158, 0.50)");
      drawGorgePine(cliffPts[9][0], cliffPts[9][1] + 2, 0.68, -cliffDir, "#243B3E", "rgba(196, 210, 164, 0.56)");
      drawHangingVine(cliffPts[11][0], cliffPts[11][1] + 2, 26, cliffDir * 3.8, "rgba(30, 58, 42, 0.78)", "rgba(104, 138, 86, 0.66)");

      ctx.strokeStyle = rimGrad;
      ctx.lineWidth = 1.35;
      ctx.beginPath();
      cliffPts.forEach(([px0, py0], i) => { if (i === 0) ctx.moveTo(px0, py0); else ctx.lineTo(px0, py0); });
      ctx.stroke();
      ctx.restore();

      // 4B. BỆ ĐÁ CỔ ĐẠI GIẬT 3 CẤP ĐỨNG TRONG SÔNG (VÂN ĐÁ GRANITE + VẾT NỨT + VỆT NƯỚC MƯA + RÊU & DÂY LEO!)
      const tracePedestal = () => {
        ctx.beginPath();
        ctx.moveTo(-54, 4); ctx.lineTo(-47, -14); ctx.lineTo(-46, -14); ctx.lineTo(-41, -26);
        ctx.lineTo(-40, -26); ctx.lineTo(-35, -37); ctx.lineTo(35, -37); ctx.lineTo(40, -26);
        ctx.lineTo(41, -26); ctx.lineTo(46, -14); ctx.lineTo(47, -14); ctx.lineTo(54, 4);
        ctx.closePath();
      };
      ctx.save();
      tracePedestal();
      ctx.clip();
      ctx.fillStyle = makeLitGrad(-54, 54, -8);
      ctx.fillRect(-56, -14, 112, 20);
      ctx.fillStyle = makeLitGrad(-46, 46, -20);
      ctx.fillRect(-48, -26, 96, 13);
      ctx.fillStyle = makeLitGrad(-40, 40, -32);
      ctx.fillRect(-42, -38, 84, 13);

      // Vân đá granite & bóng đổ dưới gờ bậc đá (AO sắc khối)
      applyStoneTexture(-56, -39, 112, 46, 0.26);
      ctx.fillStyle = "rgba(14, 24, 28, 0.44)";
      ctx.fillRect(-48, -14, 96, 2.8);
      ctx.fillRect(-42, -26, 84, 2.4);
      ctx.fillRect(-36, -37, 72, 2.2);
      // Viền đá bắt sáng trên mép từng bậc
      ctx.fillStyle = "rgba(255, 244, 214, 0.24)";
      ctx.fillRect(-47, -15.2, 94, 1.1);
      ctx.fillRect(-41, -27.1, 82, 1.0);

      // Vệt ố nước mưa chảy dọc bệ đá cổ
      drawWeatheringStreaks(isLeftBank ? [-34, -12, 16, 32] : [-30, -14, 12, 34], -36, 36, 0.28);

      // Khe mạch ghép đá cổ & vết nứt phong hóa chẻ chéo
      ctx.strokeStyle = "rgba(18, 30, 34, 0.72)";
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(-35, -37); ctx.lineTo(35, -37);
      ctx.moveTo(-41, -26); ctx.lineTo(41, -26);
      ctx.moveTo(-47, -14); ctx.lineTo(47, -14);
      (isLeftBank ? [-18, 4, 24] : [-22, -2, 19]).forEach((jx) => {
        ctx.moveTo(jx, -26); ctx.lineTo(jx + 1.5, -14);
      });
      (isLeftBank ? [-26, -6, 16, 32] : [-30, -10, 12, 28]).forEach((jx) => {
        ctx.moveTo(jx, -14); ctx.lineTo(jx + 2.0, 3);
      });
      ctx.moveTo(isLeftBank ? -10 : 12, -26); ctx.lineTo(isLeftBank ? -14 : 8, -20); ctx.lineTo(isLeftBank ? -12 : 10, -14);
      ctx.moveTo(isLeftBank ? 14 : -15, -14); ctx.lineTo(isLeftBank ? 18 : -19, -7); ctx.lineTo(isLeftBank ? 16 : -17, 1);
      ctx.stroke();

      // Ánh nước sông hắt ngược (Water Caustic Bounce Light ngọc–vàng) lên mặt dưới bệ đá ướt
      const caustG = ctx.createLinearGradient(0, -18, 0, 4);
      caustG.addColorStop(0, "rgba(168, 224, 214, 0)");
      caustG.addColorStop(0.50, "rgba(162, 226, 214, 0.24)");
      caustG.addColorStop(1, "rgba(255, 232, 186, 0.34)");
      ctx.fillStyle = caustG;
      ctx.fillRect(-55, -18, 110, 23);
      ctx.restore();

      // Mảng rêu bám ẩm ướt + dây leo rủ mềm trên các bậc bệ đá
      ctx.fillStyle = pal.mossDark;
      ctx.beginPath();
      ctx.ellipse(isLeftBank ? -26 : 24, -13, 15.5, 3.5, isLeftBank ? -0.06 : 0.08, 0, Math.PI * 2);
      ctx.ellipse(isLeftBank ? 18 : -16, -25.5, 11.8, 2.5, 0.04, 0, Math.PI * 2);
      ctx.ellipse(-litSide * 20, -36.2, 9.8, 2.1, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.mossLit;
      ctx.beginPath();
      ctx.ellipse(litSide * 22, -13.5, 9.2, 1.9, 0, 0, Math.PI * 2);
      ctx.ellipse(litSide * 14, -25.8, 6.8, 1.4, 0, 0, Math.PI * 2);
      ctx.fill();
      drawHangingVine(isLeftBank ? -32 : 30, -26, 17, isLeftBank ? -2.2 : 2.2, "rgba(30, 58, 42, 0.80)", "rgba(104, 138, 86, 0.70)");
      drawHangingVine(isLeftBank ? 24 : -24, -14, 13, isLeftBank ? 1.8 : -1.8, "rgba(32, 60, 44, 0.74)", "rgba(118, 146, 94, 0.68)");

      // 4C. THÂN ÁO CHOÀNG & GIÁP ĐÁ TRỤ ĐỨNG UY NGHIÊM (VÂN ĐÁ GRANITE + CẦU VAI GIÁP + ĐAI KHÓA + VỆT MƯA!)
      const traceTorso = () => {
        ctx.beginPath();
        ctx.moveTo(-34, -36);
        ctx.quadraticCurveTo(-36, -92, -35, -126);
        ctx.quadraticCurveTo(-33, -162, -19, -176);
        ctx.lineTo(20, -176);
        ctx.quadraticCurveTo(34, -162, 32, -122);
        ctx.quadraticCurveTo(32, -88, 31, -36);
        ctx.closePath();
      };
      ctx.save();
      traceTorso();
      ctx.fillStyle = makeLitGrad(-36, 34, -108);
      ctx.fill();
      ctx.clip();

      // Nếp gấp áo choàng tạc sâu có highlight đỉnh nếp & bóng AO rãnh sâu
      [-26, -18, -10, -2, 6, 14].forEach((rx0, idx) => {
        const isLitFold = litSide > 0 ? idx >= 3 : idx <= 2;
        ctx.fillStyle = isLitFold ? pal.vHi : pal.vShadow;
        ctx.beginPath();
        ctx.moveTo(rx0, -140); ctx.lineTo(rx0 + 4.4, -140); ctx.lineTo(rx0 + 5.8, -37); ctx.lineTo(rx0 - 0.8, -37);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = pal.vInk;
        ctx.globalAlpha = 0.56;
        ctx.lineWidth = 1.15;
        ctx.beginPath(); ctx.moveTo(rx0 + 4.4, -140); ctx.lineTo(rx0 + 5.8, -37); ctx.stroke();
        ctx.globalAlpha = 1;
      });

      // Giáp ngực đá khắc sống giữa & cầu vai Gondor xếp lớp
      ctx.fillStyle = makeLitGrad(-28, 26, -156);
      ctx.beginPath();
      ctx.moveTo(-26, -172); ctx.quadraticCurveTo(0, -168, 25, -172);
      ctx.lineTo(22, -138); ctx.quadraticCurveTo(0, -130, -24, -138);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(22, 34, 38, 0.55)"; ctx.lineWidth = 0.95; ctx.stroke();
      // Đường sống giáp giữa ngực
      ctx.strokeStyle = litSide > 0 ? "rgba(255, 244, 214, 0.42)" : "rgba(255, 244, 214, 0.34)";
      ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.moveTo(-1, -168); ctx.lineTo(-1, -134); ctx.stroke();

      // Cầu vai giáp đá 2 lớp (pauldrons)
      [-21, 18].forEach((sx, si) => {
        const isLitP = (si === 1 && litSide > 0) || (si === 0 && litSide < 0);
        ctx.fillStyle = isLitP ? pal.vHi : pal.vShadow;
        ctx.beginPath();
        ctx.ellipse(sx, -162, 13.5, 6.2, si === 0 ? -0.32 : 0.32, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = pal.vInk; ctx.lineWidth = 1.05; ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(sx, -155.5, 12.2, 4.6, si === 0 ? -0.28 : 0.28, 0, Math.PI);
        ctx.stroke();
      });

      // Đai giáp eo chạm nổi khóa giữa + đinh tán + bóng AO dưới đai
      ctx.fillStyle = "rgba(14, 24, 28, 0.46)";
      ctx.fillRect(-33, -106.5, 64, 4.2);
      ctx.fillStyle = pal.vMid;
      ctx.beginPath();
      ctx.moveTo(-32, -114); ctx.quadraticCurveTo(-4, -111.5, 24, -114);
      ctx.lineTo(24, -106.2); ctx.quadraticCurveTo(-4, -103.8, -32, -106.2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = pal.vInk; ctx.lineWidth = 1.15; ctx.stroke();
      // Khóa đai lưng hình chữ nhật vát
      ctx.fillStyle = pal.vHi;
      ctx.fillRect(-7.5, -113.5, 11, 8.2);
      ctx.strokeStyle = pal.vInk; ctx.lineWidth = 0.95; ctx.strokeRect(-7.5, -113.5, 11, 8.2);

      // Vân đá granite + vệt ố nước mưa chảy từ dưới đai giáp & vai + vết nứt ngang
      applyStoneTexture(-38, -178, 76, 145, 0.24);
      drawWeatheringStreaks([-22, -11, 3, 15], -106, 48, 0.24);
      ctx.strokeStyle = "rgba(20, 34, 38, 0.58)"; ctx.lineWidth = 0.88;
      ctx.beginPath();
      ctx.moveTo(-24, -76); ctx.lineTo(-10, -73); ctx.lineTo(4, -77);
      ctx.moveTo(8, -56); ctx.lineTo(20, -53);
      ctx.stroke();

      // Ánh nước hắt dịu gấu áo choàng
      const hemBounceG = ctx.createLinearGradient(0, -56, 0, -36);
      hemBounceG.addColorStop(0, "rgba(168, 224, 214, 0)");
      hemBounceG.addColorStop(1, "rgba(220, 234, 208, 0.20)");
      ctx.fillStyle = hemBounceG;
      ctx.fillRect(-35, -56, 70, 20);

      // Rêu phủ trên vai đá khuất sáng
      ctx.fillStyle = pal.mossDark;
      ctx.beginPath();
      ctx.ellipse(-litSide * 22, -162, 11.5, 4.9, -litSide * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.mossLit;
      ctx.beginPath();
      ctx.ellipse(-litSide * 19, -163.5, 6.4, 2.2, -litSide * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      drawHangingVine(-litSide * 24, -160, 19, -litSide * 2.0, "rgba(32, 60, 44, 0.72)", "rgba(106, 138, 86, 0.62)");

      // 4D. TAY PHẢI (-X Ở CẢ 2 TƯỢNG!): CẦM CHẶT RÌU CHIẾN ĐÁ KHỔNG LỒ (CANON 100% — KHÔNG LẬT GƯƠNG!)
      const axeX = -20;
      ctx.fillStyle = litSide < 0 ? pal.vMid : pal.vShadow;
      ctx.fillRect(axeX - 2.6, -166, 5.2, 129);
      ctx.fillStyle = litSide < 0 ? pal.vSpec : pal.vHi;
      ctx.fillRect(litSide < 0 ? axeX - 2.6 : axeX + 0.4, -166, 2.0, 129);

      const bladeY = isLeftBank ? -152 : -154;
      const axeG = ctx.createLinearGradient(litSide < 0 ? axeX - 26 : axeX + 10, bladeY - 14, litSide < 0 ? axeX + 10 : axeX - 26, bladeY + 18);
      axeG.addColorStop(0, pal.vSpec);
      axeG.addColorStop(0.45, pal.vHi);
      axeG.addColorStop(0.80, pal.vMid);
      axeG.addColorStop(1, pal.vShadow);
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(axeX - 2, bladeY - 7);
      ctx.quadraticCurveTo(axeX - 15, bladeY - 10, axeX - 23, bladeY - 19);
      ctx.quadraticCurveTo(axeX - 28, bladeY + 2, axeX - 22, bladeY + 22);
      ctx.quadraticCurveTo(axeX - 14, bladeY + 13, axeX - 2, bladeY + 9);
      ctx.lineTo(axeX + 11, bladeY + 2);
      ctx.lineTo(axeX + 11, bladeY - 2);
      ctx.lineTo(axeX + 2, bladeY - 7);
      ctx.closePath();
      ctx.fillStyle = axeG;
      ctx.fill();
      ctx.clip();
      applyStoneTexture(axeX - 30, bladeY - 22, 44, 48, 0.24);
      // Gờ vát lưỡi rìu đá & vết sứt nhỏ phong hóa
      ctx.strokeStyle = "rgba(255, 248, 224, 0.56)";
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(axeX - 20, bladeY - 15);
      ctx.quadraticCurveTo(axeX - 24, bladeY + 2, axeX - 19, bladeY + 17);
      ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = pal.vInk; ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(axeX - 2, bladeY - 7);
      ctx.quadraticCurveTo(axeX - 15, bladeY - 10, axeX - 23, bladeY - 19);
      ctx.quadraticCurveTo(axeX - 28, bladeY + 2, axeX - 22, bladeY + 22);
      ctx.quadraticCurveTo(axeX - 14, bladeY + 13, axeX - 2, bladeY + 9);
      ctx.lineTo(axeX + 11, bladeY + 2);
      ctx.lineTo(axeX + 11, bladeY - 2);
      ctx.lineTo(axeX + 2, bladeY - 7);
      ctx.closePath();
      ctx.stroke();

      // Cánh tay phải & nắm tay đá siết chặt cán rìu + bóng AO dưới khuỷu tay
      ctx.fillStyle = "rgba(14, 24, 28, 0.42)";
      ctx.beginPath(); ctx.ellipse(-22, -110.5, 14, 3.2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = litSide < 0 ? pal.vHi : pal.vMid;
      ctx.beginPath();
      ctx.moveTo(-36, -138);
      ctx.quadraticCurveTo(-39, -118, -26, -112);
      ctx.lineTo(-10, -112);
      ctx.lineTo(-10, -123);
      ctx.lineTo(-24, -123);
      ctx.lineTo(-25, -142);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = pal.vInk; ctx.lineWidth = 1.0;
      [-120.5, -117.5, -114.5].forEach((ky) => {
        ctx.beginPath(); ctx.moveTo(axeX - 3, ky); ctx.lineTo(axeX + 7, ky); ctx.stroke();
      });

      // 4E. ĐẦU TƯỢNG + KHUÔN MẶT ĐIÊU KHẮC GÒ MÁ/XƯƠNG MÀY + BỘ RÂU TẠC SÂU + MŨ GIÁP CÁNH LÔNG GONDOR!
      const headX = -2;
      const headY = -194;
      ctx.fillStyle = pal.vInk;
      ctx.fillRect(headX - 8, headY + 12, 16, 12);

      // Khuôn mặt đá 2 khối sáng/tối + gò má
      ctx.fillStyle = makeLitGrad(headX - 10, headX + 10, headY + 4);
      ctx.beginPath();
      ctx.moveTo(headX - 10, headY - 2); ctx.lineTo(headX + 10, headY - 2);
      ctx.lineTo(headX + 8.5, headY + 11); ctx.lineTo(headX, headY + 15); ctx.lineTo(headX - 8.5, headY + 11);
      ctx.closePath();
      ctx.fill();

      // Hốc mắt sâu (AO tối đậm) + gờ xương mày & sống mũi sáng sắc nét
      ctx.fillStyle = pal.vInk;
      ctx.beginPath();
      ctx.moveTo(headX - 10, headY - 3); ctx.lineTo(headX + 10, headY - 3);
      ctx.lineTo(headX + 9, headY + 4.4); ctx.lineTo(headX + 2.2, headY + 3.4);
      ctx.lineTo(headX, headY + 1.0); ctx.lineTo(headX - 2.2, headY + 3.4); ctx.lineTo(headX - 9, headY + 4.4);
      ctx.closePath();
      ctx.fill();
      // Diện gò má bắt sáng nhẹ phía khe sông
      ctx.fillStyle = "rgba(255, 244, 214, 0.34)";
      ctx.beginPath();
      ctx.ellipse(headX + litSide * 4.8, headY + 6.4, 3.0, 1.6, litSide * -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.vSpec;
      ctx.fillRect(headX - 1.15, headY + 0.4, 2.3, 6.4);

      // Bộ râu đá dài (Isildur chẻ nhọn, Anárion vuông cổ điển) + bóng AO dưới cằm & rãnh sợi tạc sâu
      const beardLen = isLeftBank ? 39 : 36;
      ctx.fillStyle = "rgba(14, 24, 28, 0.44)";
      ctx.beginPath(); ctx.ellipse(headX, headY + beardLen - 1, 7.2, 2.6, 0, 0, Math.PI * 2); ctx.fill();

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(headX - 9.5, headY + 7.5); ctx.lineTo(headX + 9.5, headY + 7.5);
      ctx.lineTo(headX + 7.8, headY + beardLen - 9); ctx.lineTo(headX, headY + beardLen); ctx.lineTo(headX - 7.8, headY + beardLen - 9);
      ctx.closePath();
      ctx.fillStyle = makeLitGrad(headX - 9.5, headX + 9.5, headY + 20);
      ctx.fill();
      ctx.clip();
      applyStoneTexture(headX - 10, headY + 7, 20, beardLen, 0.20);
      ctx.restore();

      ctx.strokeStyle = pal.vInk; ctx.lineWidth = 1.0;
      [-5.4, -2.2, 0.2, 2.6, 5.4].forEach((bx) => {
        ctx.beginPath(); ctx.moveTo(headX + bx, headY + 9.2); ctx.lineTo(headX + bx * 0.66, headY + beardLen - 4.5); ctx.stroke();
      });

      // Cánh mũ giáp Gondor 2 bên có KHẮC RÃNH LÔNG TỪNG LỚP!
      const drawHelmWing = (side) => {
        const isLitW = (side > 0 && litSide > 0) || (side < 0 && litSide < 0);
        const wTopY = headY - (isLeftBank ? (side < 0 ? 21 : 19) : (side < 0 ? 23 : 21));
        ctx.fillStyle = isLitW ? pal.vHi : pal.vShadow;
        ctx.beginPath();
        ctx.moveTo(headX + side * 11.8, headY + 2);
        ctx.lineTo(headX + side * 17.2, wTopY);
        ctx.lineTo(headX + side * 11.4, headY - 12);
        ctx.lineTo(headX + side * 9.8, headY + 2);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = pal.vInk; ctx.lineWidth = 0.85;
        [-14, -9, -4].forEach((oy) => {
          ctx.beginPath();
          ctx.moveTo(headX + side * 11.2, headY + oy + 2);
          ctx.lineTo(headX + side * 15.6, headY + oy - 1.5);
          ctx.stroke();
        });
      };
      drawHelmWing(-1);
      drawHelmWing(1);

      const helmG = ctx.createLinearGradient(headX + litSide * 13, headY - 22, headX - litSide * 13, headY + 4);
      helmG.addColorStop(0, pal.vSpec);
      helmG.addColorStop(0.45, pal.vHi);
      helmG.addColorStop(0.75, pal.vMid);
      helmG.addColorStop(1, pal.vShadow);
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(headX - 13.5, headY + 12);
      ctx.lineTo(headX - 13.8, headY - 6);
      ctx.quadraticCurveTo(headX - 12, headY - 18, headX, headY - 25.5);
      ctx.quadraticCurveTo(headX + 12, headY - 18, headX + 13.8, headY - 6);
      ctx.lineTo(headX + 13.5, headY + 12);
      ctx.lineTo(headX + 9.2, headY + 10);
      ctx.lineTo(headX + 9.8, headY - 2.5);
      ctx.lineTo(headX, headY - 5.5);
      ctx.lineTo(headX - 9.8, headY - 2.5);
      ctx.lineTo(headX - 9.2, headY + 10);
      ctx.closePath();
      ctx.fillStyle = helmG;
      ctx.fill();
      ctx.clip();
      applyStoneTexture(headX - 15, headY - 26, 30, 40, 0.22);
      ctx.restore();
      ctx.strokeStyle = pal.vInk; ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(headX, headY - 25.0); ctx.lineTo(headX, headY - 5.5);
      ctx.moveTo(headX - 10, headY - 2.5); ctx.lineTo(headX, headY - 5.5); ctx.lineTo(headX + 10, headY - 2.5);
      ctx.stroke();

      // 4F. TAY TRÁI (+X Ở CẢ 2 TƯỢNG!): GIƠ CAO LÒNG BÀN TAY MỞ CẢNH BÁO (VÂN ĐÁ + ĐỐT NGÓN TAY + NẾP ÁO SÂU!)
      const ax = 23;
      const sleeveTopY = -202;
      const sleeveBotY = -36;
      const sleeveLeft = ax - 19;
      const sleeveRight = ax + 14;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(sleeveLeft - 3, sleeveTopY + 14);
      ctx.lineTo(sleeveRight + 2, sleeveTopY + 8);
      ctx.lineTo(sleeveRight + 4, sleeveBotY);
      ctx.lineTo(sleeveLeft - 5, sleeveBotY);
      ctx.closePath();
      ctx.fillStyle = pal.vInk;
      ctx.fill();
      ctx.clip();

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
        ctx.globalAlpha = litIdx >= 4 ? 0.76 : 0.54;
        ctx.lineWidth = 1.05;
        ctx.beginPath(); ctx.moveTo(px1 + pleatW * 0.72, pTop - 1.5); ctx.lineTo(px1 + pleatW * 0.68, pBot); ctx.stroke();
        ctx.globalAlpha = 1;
      }
      applyStoneTexture(sleeveLeft - 5, sleeveTopY, 44, sleeveBotY - sleeveTopY, 0.22);
      drawWeatheringStreaks([sleeveLeft + 6, sleeveLeft + 18, sleeveLeft + 27], sleeveTopY + 26, 78, 0.22);
      ctx.restore();

      ctx.fillStyle = pal.vInk;
      ctx.beginPath(); ctx.ellipse(ax + 1, sleeveTopY + 6, 11.4, 4.7, -0.08, 0, Math.PI * 2); ctx.fill();

      // Cổ tay giáp đá chạm vòng cổ tay
      const wristY = -204;
      ctx.fillStyle = pal.vMid;
      ctx.beginPath(); ctx.roundRect(ax - 8.5, wristY - 6, 17, 11, 2); ctx.fill();
      ctx.fillStyle = pal.vHi;
      ctx.beginPath(); ctx.roundRect(litSide > 0 ? ax + 1.0 : ax - 8.5, wristY - 6, 7.5, 11, 1.5); ctx.fill();
      ctx.strokeStyle = pal.vInk; ctx.lineWidth = 0.85;
      ctx.beginPath(); ctx.moveTo(ax - 8.2, wristY - 1.5); ctx.lineTo(ax + 8.2, wristY - 1.5); ctx.stroke();

      // Bàn tay trái mở rộng (ngón cái -X, ngón út +X) có vân đá, đệm lòng bàn tay & nếp khớp đốt ngón!
      const palmG = ctx.createLinearGradient(ax + litSide * 11, wristY - 38, ax - litSide * 10, wristY - 6);
      palmG.addColorStop(0, pal.vSpec);
      palmG.addColorStop(0.45, pal.vHi);
      palmG.addColorStop(0.78, pal.vMid);
      palmG.addColorStop(1, pal.vShadow);
      ctx.save();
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
      ctx.fillStyle = palmG;
      ctx.fill();
      ctx.clip();
      applyStoneTexture(ax - 15, wristY - 42, 26, 38, 0.18);
      // Bóng hõm giữa lòng bàn tay tạo khối 3D
      ctx.fillStyle = "rgba(26, 42, 46, 0.24)";
      ctx.beginPath(); ctx.ellipse(ax - 0.5, wristY - 14.5, 4.8, 3.6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      ctx.strokeStyle = pal.vInk; ctx.lineWidth = 1.02;
      ctx.beginPath();
      ctx.moveTo(ax - 3.4, wristY - 34.5); ctx.lineTo(ax - 3.4, wristY - 20.5);
      ctx.moveTo(ax + 0.6, wristY - 36.8); ctx.lineTo(ax + 0.4, wristY - 20.5);
      ctx.moveTo(ax + 4.4, wristY - 34.5); ctx.lineTo(ax + 4.1, wristY - 20.0);
      ctx.moveTo(ax - 6.5, wristY - 19.5); ctx.quadraticCurveTo(ax, wristY - 18.2, ax + 6.5, wristY - 19.8);
      // Các nếp khớp đốt ngón tay đá tinh tế
      ctx.moveTo(ax - 6.0, wristY - 26.5); ctx.lineTo(ax - 3.8, wristY - 26.5);
      ctx.moveTo(ax - 2.6, wristY - 28.5); ctx.lineTo(ax + 0.0, wristY - 28.5);
      ctx.moveTo(ax + 1.2, wristY - 27.5); ctx.lineTo(ax + 3.8, wristY - 27.5);
      ctx.stroke();

      // 4G. RIM LIGHT ÁNH NẮNG KHE SÔNG ĐÚNG HƯỚNG 3D
      ctx.strokeStyle = rimGrad;
      ctx.lineWidth = 1.48;
      ctx.beginPath();
      if (isLeftBank) {
        ctx.moveTo(ax - 3.1, wristY - 37.4); ctx.quadraticCurveTo(ax - 1.4, wristY - 40.3, ax + 0.5, wristY - 37.2);
        ctx.moveTo(ax + 1.0, wristY - 35.8); ctx.quadraticCurveTo(ax + 2.8, wristY - 38.4, ax + 4.4, wristY - 35.2);
        ctx.lineTo(ax + 4.8, wristY - 30.8); ctx.quadraticCurveTo(ax + 6.6, wristY - 33.2, ax + 8.0, wristY - 29.5);
        ctx.lineTo(ax + 8.4, wristY - 12.5);
        ctx.moveTo(sleeveRight + 2, sleeveTopY + 8); ctx.lineTo(sleeveRight + 4, sleeveBotY);
        ctx.moveTo(headX + 17.2, headY - 19); ctx.lineTo(headX + 11.8, headY + 2);
        ctx.moveTo(35, -37); ctx.lineTo(40, -26);
        ctx.moveTo(41, -26); ctx.lineTo(46, -14);
        ctx.moveTo(47, -14); ctx.lineTo(54, 4);
      } else {
        ctx.moveTo(axeX - 23, bladeY - 19); ctx.quadraticCurveTo(axeX - 28, bladeY + 2, axeX - 22, bladeY + 22);
        ctx.moveTo(-35, -126); ctx.quadraticCurveTo(-36, -92, -34, -36);
        ctx.moveTo(headX - 17.2, headY - 23); ctx.lineTo(headX - 11.8, headY + 2);
        ctx.moveTo(ax - 12.6, wristY - 15.5); ctx.quadraticCurveTo(ax - 14.0, wristY - 23.0, ax - 10.6, wristY - 24.5);
        ctx.moveTo(ax - 6.6, wristY - 34.0); ctx.quadraticCurveTo(ax - 5.2, wristY - 37.2, ax - 3.6, wristY - 34.5);
        ctx.moveTo(-35, -37); ctx.lineTo(-40, -26);
        ctx.moveTo(-41, -26); ctx.lineTo(-46, -14);
        ctx.moveTo(-47, -14); ctx.lineTo(-54, 4);
      }
      ctx.stroke();

      // Đá bờ sông bám sát chân bệ tượng (vẽ bọt sóng trắng sau Pass D để bọt đè tự nhiên lên bóng phản chiếu!)
      drawRiverRock(cliffDir * 52, 4, 17, 13, pal.vInk, pal.vShadow, null, false);
      drawRiverRock(-cliffDir * 48, 4, 13.5, 9, pal.vShadow, pal.vMid, "rgba(255, 228, 186, 0.54)", false);

      ctx.restore();
    };

    drawArgonathKing({ x: rightX, baseY: fy + 3, sc: statScale, isLeftBank: false });
    drawArgonathKing({ x: leftX, baseY: fy + 3, sc: statScale, isLeftBank: true });

    // Sương mù hẻm núi elip mềm trải đều chân tượng (cũng được phản chiếu chân thực dưới mặt sông!)
    drawLotrSoftWisps([
      [cx, fy * 0.89, Math.max(gorgeHalf * 1.48, 220), fy * 0.11, 0, 0.96],
      [leftX + 26 * statScale, fy * 0.92, gorgeHalf * 0.64, fy * 0.08, -0.03, 0.68],
      [rightX - 26 * statScale, fy * 0.92, gorgeHalf * 0.64, fy * 0.08, 0.03, 0.68],
    ], "216,204,164", 0.34);

    // =====================================================================
    // PASS D: PHẢN CHIẾU NƯỚC THẬT CẮT LÁT THEO SÓNG (WAVE-DISPLACED REAL REFLECTION!)
    //   • Chụp đúng toàn cảnh phía trên (`0 .. fy + 4`) gồm Trời, Tol Brandir, Emyn Muil, Thác nước & 2 tượng Isildur/Anárion
    //   • Lật trục Y vào offscreen canvas rồi cắt từng lát 1.5px dịch lệch ngang theo sóng `sin(dy)` xuống lòng sông `fy + 2 .. h`!
    // =====================================================================
    const refStartY = fy + 2;
    const refH = Math.max(24, h - refStartY);
    const snapH_css = Math.min(h, fy + 4);
    const snapH_px = Math.max(4, Math.round(snapH_css * bgDpr));
    const refSnapC = document.createElement("canvas");
    refSnapC.width = c.width;
    refSnapC.height = snapH_px;
    const rctx = refSnapC.getContext("2d");
    rctx.translate(0, snapH_px);
    rctx.scale(1, -1);
    rctx.drawImage(c, 0, 0, c.width, snapH_px, 0, 0, c.width, snapH_px);

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, refStartY, w, refH);
    ctx.clip();

    const stripH = 1.5;
    const scaleRatio = (fy * 0.72) / Math.max(38, refH);
    for (let dy = 0; dy < refH; dy += stripH) {
      const t = dy / refH;
      const srcY_px = Math.min(snapH_px - 2, Math.max(0, dy * scaleRatio * bgDpr));
      const srcH_px = Math.max(1, Math.min(snapH_px - srcY_px, stripH * scaleRatio * bgDpr));
      const dispX = Math.sin(dy * 0.56 + 0.6) * (1.2 + t * 5.2) + Math.sin(dy * 1.48) * (0.55 + t * 2.0);
      ctx.globalAlpha = 0.58 - t * 0.28;
      ctx.drawImage(refSnapC, 0, srcY_px, c.width, srcH_px, dispX - 8, refStartY + dy, w + 16, stripH + 0.6);
    }
    ctx.globalAlpha = 1;

    // Lớp hấp thụ màu nước xanh sâu hòa quyện ảnh phản chiếu thật vào dòng sông Anduin
    const waterTintG = ctx.createLinearGradient(0, refStartY, 0, h);
    waterTintG.addColorStop(0, "rgba(20, 38, 29, 0.24)");
    waterTintG.addColorStop(0.55, "rgba(22, 42, 32, 0.42)");
    waterTintG.addColorStop(1, "rgba(13, 25, 19, 0.60)");
    ctx.fillStyle = waterTintG;
    ctx.fillRect(0, refStartY, w, refH);

    // Đá ngầm mờ ẩn dưới lớp nước nông gần chân 2 bệ tượng (tạo cảm giác độ trong của nước!)
    [
      [leftX + 54 * statScale, fy + fh * 0.24, 16 * unit, 4.5 * unit],
      [leftX + 26 * statScale, fy + fh * 0.56, 20 * unit, 5.2 * unit],
      [rightX - 52 * statScale, fy + fh * 0.28, 17 * unit, 4.6 * unit],
      [rightX - 24 * statScale, fy + fh * 0.60, 19 * unit, 5.0 * unit],
    ].forEach(([sx, sy, srx, sry]) => {
      const subG = ctx.createRadialGradient(sx, sy, 2, sx, sy, srx);
      subG.addColorStop(0, "rgba(14, 28, 30, 0.46)");
      subG.addColorStop(0.62, "rgba(26, 48, 48, 0.24)");
      subG.addColorStop(1, "rgba(26, 48, 48, 0)");
      ctx.fillStyle = subG;
      ctx.beginPath(); ctx.ellipse(sx, sy, srx, sry, 0.08, 0, Math.PI * 2); ctx.fill();
    });

    // Dải nắng phản chiếu chính giữa dòng chảy mở rộng mềm về tiền cảnh
    const rvG = ctx.createLinearGradient(cx - riverHalfW, fy, cx + riverHalfW, fy);
    rvG.addColorStop(0, "rgba(0,0,0,0)");
    rvG.addColorStop(0.24, pal.rvEdge);
    rvG.addColorStop(0.50, pal.rvCore);
    rvG.addColorStop(0.76, pal.rvEdge);
    rvG.addColorStop(1, "rgba(0,0,0,0)");
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    ctx.globalAlpha = 0.44;
    ctx.fillStyle = rvG;
    ctx.beginPath();
    ctx.moveTo(cx - riverHalfW * 0.32, refStartY);
    ctx.quadraticCurveTo(cx - riverHalfW * 0.62, fy + fh * 0.50, cx - riverHalfW * 1.04, h + 2);
    ctx.lineTo(cx + riverHalfW * 1.04, h + 2);
    ctx.quadraticCurveTo(cx + riverHalfW * 0.62, fy + fh * 0.50, cx + riverHalfW * 0.32, refStartY);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.restore();
    if (typeof releaseCanvas === "function") releaseCanvas(refSnapC);

    // =====================================================================
    // PASS E: BỌT SÓNG ÔM CHÂN BỆ · CẶP SÓNG NỔI KHỐI 3D (TỐI/SÁNG) · ĐÁ TIỀN CẢNH · 3 XUỒNG LOTHLÓRIEN!
    // =====================================================================
    // Vòng AO & dải bọt sóng trắng ôm sát chân 2 bệ tượng ngay ranh mặt nước (`fy + 4`)
    [leftX, rightX].forEach((bx) => {
      const fRx = 58 * statScale;
      const baseFoamG = ctx.createRadialGradient(bx, fy + 4.5, 6 * statScale, bx, fy + 4.5, fRx);
      baseFoamG.addColorStop(0, "rgba(255, 250, 236, 0.48)");
      baseFoamG.addColorStop(0.58, "rgba(202, 228, 218, 0.22)");
      baseFoamG.addColorStop(1, "rgba(202, 228, 218, 0)");
      ctx.fillStyle = baseFoamG;
      ctx.beginPath(); ctx.ellipse(bx, fy + 4.6, fRx, 5.6 * statScale, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(255, 249, 234, 0.72)";
      ctx.lineWidth = 1.15 * statScale;
      ctx.beginPath();
      ctx.moveTo(bx - 55 * statScale, fy + 4.4);
      ctx.quadraticCurveTo(bx - 22 * statScale, fy + 6.8, bx, fy + 4.8);
      ctx.quadraticCurveTo(bx + 22 * statScale, fy + 6.9, bx + 55 * statScale, fy + 4.4);
      ctx.stroke();
    });

    // 24 CẶP SÓNG NỔI KHỐI 3D (BỤNG SÓNG TỐI NGAY DƯỚI ĐỈNH SÓNG SÁNG) TỪ KHE XA XUỐNG SÁT ĐÁY `h`!
    for (let i = 0; i < 24; i++) {
      const tRow = (i + 0.35) / 24;
      const gy = argWaterlineY + 4 + tRow * (h - argWaterlineY - 8);
      const spreadX = 12 + Math.pow(tRow, 1.12) * riverHalfW * 0.72;
      const offsetX = Math.sin(i * 2.52) * spreadX * 0.70;
      const glen = (5.5 + (i % 4) * 5.0) * (0.55 + tRow * 0.88);
      const waveSag = (i % 2 === 0 ? 1 : -1) * (0.65 + tRow * 0.90);
      const lw = (i % 3 === 0 ? 1.22 : 0.86) * (0.76 + tRow * 0.38);
      // Bụng sóng tối (shadow trough) tạo độ nổi khối mặt nước
      ctx.strokeStyle = `rgba(12, 26, 30, ${(0.34 + tRow * 0.24).toFixed(2)})`;
      ctx.lineWidth = lw * 1.35;
      ctx.beginPath();
      ctx.moveTo(cx + offsetX - glen * 0.52, gy + 1.25);
      ctx.quadraticCurveTo(cx + offsetX, gy + 1.25 + waveSag, cx + offsetX + glen * 0.52, gy + 1.25);
      ctx.stroke();
      // Đỉnh sóng bắt nắng (sunlit crest)
      ctx.strokeStyle = i % 3 === 0 ? "rgba(255, 249, 234, 0.76)" : i % 3 === 1 ? "rgba(255, 232, 192, 0.60)" : "rgba(184, 224, 216, 0.44)";
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(cx + offsetX - glen * 0.5, gy);
      ctx.quadraticCurveTo(cx + offsetX, gy + waveSag, cx + offsetX + glen * 0.5, gy);
      ctx.stroke();
    }

    // Đá bờ sông tiền cảnh có bọt sóng trắng vỗ quanh
    drawRiverRock(leftX + 34 * statScale, fy + fh * 0.30, 12.8 * unit, 5.8 * unit, pal.vInk, pal.vMid, "rgba(255, 228, 186, 0.42)", true);
    drawRiverRock(rightX - 34 * statScale, fy + fh * 0.34, 13.2 * unit, 6.2 * unit, pal.vInk, pal.vMid, "rgba(255, 228, 186, 0.42)", true);

    // 3 XUỒNG GỖ XÁM LOTHLÓRIEN (CANON 100%: xuồng Tiên hình lá thấp, gỗ xám bạc, KHÔNG cổ thiên nga, KHÔNG đèn lồng ban ngày!)
    const drawLothlorienSkiff = (bx, by, bs, crewCount = 3) => {
      ctx.save();
      ctx.translate(bx, by);
      ctx.scale(bs, bs);

      // Rẽ sóng chữ V kép mềm + vòng bọt mũi xuồng
      const wakeG = ctx.createLinearGradient(7, 0, 30, 0);
      wakeG.addColorStop(0, "rgba(255, 249, 232, 0.68)");
      wakeG.addColorStop(0.55, "rgba(218, 234, 218, 0.26)");
      wakeG.addColorStop(1, "rgba(218, 234, 218, 0)");
      ctx.strokeStyle = wakeG;
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(7.2, 0.3); ctx.quadraticCurveTo(15, -1.4, 28, -3.5);
      ctx.moveTo(7.2, 1.7); ctx.quadraticCurveTo(15, 3.4, 29, 5.5);
      ctx.stroke();
      ctx.fillStyle = "rgba(255, 250, 236, 0.56)";
      ctx.beginPath(); ctx.ellipse(-9.8, 0.4, 2.8, 0.9, 0, 0, Math.PI * 2); ctx.fill();

      // Bóng phản chiếu xuồng & đoàn người dưới mặt nước
      ctx.fillStyle = "rgba(12, 24, 28, 0.52)";
      ctx.beginPath(); ctx.ellipse(0, 3.5, 10.6, 2.1, 0, 0, Math.PI * 2); ctx.fill();

      // Thân xuồng hình lá gỗ xám bạc Lothlórien (3 lớp: mạn trong tối, thân ngoài uốn cong, sống mạn sáng)
      const hullG = ctx.createLinearGradient(-10, -2, 10, 3.6);
      hullG.addColorStop(0, "#768A88");
      hullG.addColorStop(0.42, "#465C5C");
      hullG.addColorStop(1, "#223436");
      ctx.fillStyle = hullG;
      ctx.beginPath();
      ctx.moveTo(-10.8, -1.8);
      ctx.quadraticCurveTo(-5.2, 3.6, 0, 3.6);
      ctx.quadraticCurveTo(5.8, 3.6, 10.2, -1.4);
      ctx.quadraticCurveTo(0, 0.6, -10.8, -1.8);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(236, 242, 228, 0.78)";
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(-10.5, -1.8);
      ctx.quadraticCurveTo(0, 0.25, 10.0, -1.4);
      ctx.stroke();

      // Bóng các thành viên Đoàn Hộ Nhẫn choàng áo choàng Tiên xám + mái chèo lá mảnh chạm nước
      const seats = crewCount === 2 ? [-2.7, 2.5] : [-4.2, -0.2, 3.5];
      seats.forEach((sx0, idx) => {
        const isSmall = crewCount === 3 && idx > 0;
        const hr = isSmall ? 1.15 : 1.50;
        ctx.fillStyle = "#263A3E";
        ctx.beginPath();
        ctx.ellipse(sx0, -0.7, hr * 1.25, hr * 0.95, 0, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = "#1B2C30";
        ctx.beginPath();
        ctx.arc(sx0, -1.7 - hr * 0.6, hr, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.strokeStyle = "#485E5E";
      ctx.lineWidth = 0.88;
      ctx.beginPath();
      ctx.moveTo(2.4, -0.6); ctx.lineTo(11.0, 3.3);
      ctx.stroke();
      ctx.fillStyle = "rgba(255, 248, 232, 0.65)";
      ctx.beginPath(); ctx.ellipse(11.2, 3.4, 1.8, 0.65, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    };

    argBoats.forEach(([bx, by, bs, crew]) => drawLothlorienSkiff(bx, by, bs, crew));

    // =====================================================================
    // PASS F: HẬU KỲ — VÂN GIẤY MÀU NƯỚC / FILM GRAIN 128×128 + VIGNETTE ĐIỆN ẢNH
    // =====================================================================
    if (typeof releaseCanvas === "function") releaseCanvas(stoneTile);

    const argGrain = document.createElement("canvas");
    argGrain.width = 128; argGrain.height = 128;
    const agctx = argGrain.getContext("2d");
    const agImg = agctx.createImageData(128, 128);
    const agd = agImg.data;
    for (let gi = 0; gi < agd.length; gi += 4) {
      const v = Math.floor(110 + aRand() * 36);
      agd[gi] = v + 2;
      agd[gi + 1] = v + 1;
      agd[gi + 2] = v - 1;
      agd[gi + 3] = 255;
    }
    agctx.putImageData(agImg, 0, 0);
    ctx.save();
    ctx.globalCompositeOperation = "overlay";
    ctx.globalAlpha = 0.038;
    const agPat = ctx.createPattern(argGrain, "repeat");
    if (agPat) {
      ctx.fillStyle = agPat;
      ctx.fillRect(0, 0, w, h);
    }
    ctx.restore();
    if (typeof releaseCanvas === "function") releaseCanvas(argGrain);

    const cornerVig = ctx.createRadialGradient(cx, h * 0.48, Math.min(w, h) * 0.34, cx, h * 0.50, Math.max(w, h) * 0.74);
    cornerVig.addColorStop(0, "rgba(24, 38, 30, 0)");
    cornerVig.addColorStop(1, "rgba(20, 32, 24, 0.34)");
    ctx.fillStyle = cornerVig;
    ctx.fillRect(0, 0, w, h);

    return _storeCabinetBgCache(cacheKey, c);
  }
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
  const { cx, fh, fy } = M;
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
// =========================================================================
// PHỤ KIỆN, TRANG PHỤC 3 LỚP, RIGGING 2.5D & VFX TRUNG ĐỊA (LOTR — v3 ĐẠI TU TOÀN DIỆN)
// - Giữ nguyên 100% khung mèo béo Nori (lông gốc, tai mèo, 4 chân, mặt ω)
// - Râu Gandalf dính chặt trong hệ tọa độ mặt ngay dưới mồm ω
// - Quần áo ôm khối 3 lớp (clip theo traceNoriLoaf + tà bay quán tính + tay áo cử động)
// - Nằm ngửa (bellyup) giữ nguyên quần áo/tay áo/râu/sừng, chỉ rơi mũ/vương miện rời
// - 0 shadowBlur, 0 Math.random() trong vòng lặp vẽ (mượt 60fps iOS Safari & PC)
// =========================================================================
function isLotrSurface() {
  return _ensureNoriSurfCache().surf === "lotr";
}
function getLotrRealmId() {
  const th = _ensureNoriSurfCache().theme || "light";
  if (th === "dark") return "mordor";
  if (th === "midnight") return "rivendell";
  if (th === "ice") return "minas";
  return "shire";
}

// =========================================================================
// HỆ THỐNG MÈO BÉO NORI — PHONG CÁCH CHÚA TỂ NHỮNG CHIẾC NHẪN ULTRA 2.5D (11 VAI)
// - Giữ 100% khung mèo Nori gốc (lông người dùng chọn, tai mèo, 4 chân, mặt tròn sạch)
// - Áo choàng & Giáp 3 lớp cắt clip(traceNoriLoaf): lót trong chữ V (sơ mi/gile Hobbit,
//   giáp xích & Bạch Thụ Gondor, áo Tiên Rivendell, giáp tấm nứt lửa Mordor) + ve bẻ 3D + nếp vải 3 sắc độ
// - VFX Trung Địa đa lớp sắc nét: lõi sao 4 cánh + vòng cổ ngữ Tengwar / Chữ Lửa xoay + tia uốn + hạt tách lớp
// - 0 mảng tóc mai / mũ trùm chĩa 2 bên má · 0 shadowBlur · 0 Math.random trong vòng lặp vẽ · 0 lỗi 3 tay
// =========================================================================
function getLotrCharForSlot(slot = "main", ratio = 0) {
  const realm = getLotrRealmId();
  if (slot === "cabinet") {
    if (realm === "minas") return "gandalfWhite";
    if (realm === "rivendell") return "gandalf";
    if (realm === "mordor") return "balrog";
    return "bilbo";
  }
  if (slot === "budget") {
    if (ratio < 0.5) {
      if (realm === "mordor") return "mordorFlame";
      if (realm === "minas") return "aragorn";
      if (realm === "rivendell") return "legolas";
      return "bilbo";
    }
    if (ratio < 1.0) return "sam";
    return "gollum";
  }
  if (slot === "hunter" || slot === "modal") {
    if (realm === "minas") return "gandalfWhite";
    if (realm === "mordor") return "mordorMage";
    return "gandalf";
  }
  if (slot === "search") {
    if (realm === "mordor") return "gollum";
    if (realm === "minas") return "aragorn";
    if (realm === "rivendell") return "legolas";
    return "frodo";
  }
  // slot === "main" (Tab 1 Tủ sách)
  if (realm === "minas") return "aragorn";
  if (realm === "rivendell") return "legolas";
  if (realm === "mordor") return "witchking";
  return "frodo";
}

function resolveLotrOutfitRole(lotrChar) {
  const cid = lotrChar || getLotrCharForSlot("main");
  if (cid === "mordorFlame" || cid === "mordorMage") return "sauron";
  return cid;
}

function hasLotrBeard(lotrChar) {
  if (!isLotrSurface()) return false;
  const role = resolveLotrOutfitRole(lotrChar);
  return role === "gandalf" || role === "gandalfWhite";
}

function getLotrRoleStyle(role) {
  switch (role) {
    case "aragorn":
      return {
        main: "#1E3048", hi: "#37557A", shade: "#0E1724",
        trim: "#E6F1FC", trimHi: "#FFFFFF",
        cuff: "#C2D6EC", cuffDark: "#465F7C",
        inner: "gondor", underCol: "#111A26",
        isMetal: true, cap: "#20324A", pom: "#E6F1FC", glowRgb: "196, 228, 255",
      };
    case "legolas":
      return {
        main: "#1B5648", hi: "#328670", shade: "#0C2D25",
        trim: "#E2F2FC", trimHi: "#FFFFFF",
        cuff: "#256E5C", cuffDark: "#10382E",
        inner: "elf", underCol: "#173D32",
        isMetal: false, cap: "#1B5244", pom: "#E2F2FF", glowRgb: "162, 232, 255",
      };
    case "gandalf":
      return {
        main: "#5B6675", hi: "#8290A3", shade: "#2E3540",
        trim: "#CBD7E6", trimHi: "#F6FAFF",
        cuff: "#687586", cuffDark: "#38414E",
        inner: "wizard", underCol: "#3E4754",
        isMetal: false, flare: true, cap: "#525D6B", pom: "#D4DDE8", glowRgb: "186, 224, 255",
      };
    case "gandalfWhite":
      return {
        main: "#F4F7FC", hi: "#FFFFFF", shade: "#C0CFE3",
        trim: "#ECC052", trimHi: "#FFF8D4",
        cuff: "#F7FAFF", cuffDark: "#C0D1E6",
        inner: "wizard", underCol: "#E6EEF8",
        isMetal: false, flare: true, cap: "#EEF4FB", pom: "#F4CC62", glowRgb: "255, 248, 214",
      };
    case "witchking":
      return {
        main: "#191317", hi: "#32262E", shade: "#070507",
        trim: "#E47024", trimHi: "#FFD47A",
        cuff: "#1E171C", cuffDark: "#090608",
        inner: "mordor", underCol: "#0D090B",
        isMetal: false, ragged: true, cap: "#1A1214", pom: "#FF7824", glowRgb: "255, 118, 42",
      };
    case "sauron":
      return {
        main: "#262834", hi: "#50546A", shade: "#0B0A10",
        trim: "#B6C2D8", trimHi: "#FF9234",
        cuff: "#2A2B38", cuffDark: "#0C0B10",
        inner: "sauron", underCol: "#141118",
        isMetal: true, hot: true, cap: "#1C1B22", pom: "#FF7220", glowRgb: "255, 122, 38",
      };
    case "sam":
      return {
        main: "#2E5E3E", hi: "#4A885F", shade: "#173421",
        trim: "#E4B852", trimHi: "#FFF2B2",
        cuff: "#346A46", cuffDark: "#193A24",
        inner: "hobbit", vestCol: "#7B6834",
        isMetal: false, cap: "#2E5A3D", pom: "#E8C362", glowRgb: "255, 218, 116",
      };
    case "balrog":
      return {
        main: "#1C0D0B", hi: "#3D1812", shade: "#0B0404",
        trim: "#FF7E24", trimHi: "#FFF09A",
        cuff: null, cuffDark: null,
        inner: "balrog", noCloth: true, noCap: true, glowRgb: "255, 112, 28",
      };
    case "gollum":
      return {
        main: null, hi: null, shade: null, trim: null, trimHi: null,
        cuff: null, cuffDark: null,
        inner: "none", noCloth: true, noCap: true, glowRgb: "148, 224, 255",
      };
    default: // frodo, bilbo
      return {
        main: "#2A583B", hi: "#44825A", shade: "#14301E",
        trim: "#E4B852", trimHi: "#FFF2B2",
        cuff: "#306443", cuffDark: "#173723",
        inner: "hobbit", vestCol: role === "bilbo" ? "#7C2A24" : "#5A3F26",
        isMetal: false, cap: "#2B563B", pom: "#F0C14B", glowRgb: "118, 218, 255",
      };
  }
}

function getLotrPropPalette() {
  const c = _ensureNoriSurfCache();
  if (c.lotrPal) return c.lotrPal;
  const th = c.theme || "light";
  const isDark = th === "dark";        // Mordor
  const isMid = th === "midnight";     // Rivendell
  const isIce = th === "ice";          // Minas Tirith
  const isShire = !isDark && !isMid && !isIce;
  c.lotrPal = {
    isDark,
    isMid,
    isIce,
    isShire,
    cloak: isDark ? "#231518" : isMid ? "#1D4D3D" : isIce ? "#263952" : "#2D5B3E",
    cloakHi: isDark ? "#402226" : isMid ? "#31765E" : isIce ? "#3F5C82" : "#44825A",
    cloakShade: isDark ? "#0D0709" : isMid ? "#0E2920" : isIce ? "#121C29" : "#153220",
    ring: isDark ? "#FF9B38" : isMid ? "#E8C66B" : isIce ? "#F0CA5E" : "#F2C448",
    ringHi: isDark ? "#FFF4B2" : "#FFFBE0",
    goldDark: isDark ? "#8C360E" : "#8A5E14",
    silver: "#D4E4F2",
    silverHi: "#FFFFFF",
    emberRgb: isDark ? "255, 114, 34" : isMid ? "162, 224, 255" : isIce ? "214, 236, 255" : "255, 214, 96",
    parchment: isDark ? "#D9C3A3" : isMid ? "#EAE4D3" : "#F6E9C8",
    parchmentMid: isDark ? "#B89B74" : isMid ? "#CFC5AE" : "#DFC994",
    parchmentEdge: isDark ? "#7C5A3C" : isMid ? "#9A8F78" : "#B28E4E",
    inkSepia: isDark ? "#2E1710" : isMid ? "#222E44" : "#3E2A19",
    chestWood: isDark ? "#3A1C16" : "#6B4226",
    chestMetal: isDark ? "#D86A22" : isIce ? "#C8DCEE" : "#EAB844",
    chestCoin: isDark ? "#FF9A38" : "#F6C846",
    chestGem: isDark ? "#FF4A22" : "#B8ECFF",
    chestGemHi: isDark ? "#FFF0A6" : "#FFFFFF",
    lembasLeaf: isDark ? "#4A3A24" : "#2F7D4A",
    lembas: "#EAC672",
    lembasEdge: "#9E6E24",
    lembasTie: isDark ? "#D49B54" : "#E2F0F8",
    packLeather: isDark ? "#3E261E" : "#8A5A34",
    packDark: isDark ? "#1C0F0B" : "#4E2F18",
  };
  return c.lotrPal;
}

function _lotrTraceBodyPath(ctx, rx, ry) {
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
// LÕI VFX TRUNG ĐỊA ĐA LỚP SẮC NÉT (DẸP SẠCH CỤC GLOW TRÒN MỜ BỆT!)
// 4 lớp sắc nét: Quầng sáng gọn · Vòng cổ ngữ Tengwar / Chữ Lửa Mordor xoay · Tia uốn / Lửa liếm · Sao 4 cánh + hạt tách lớp
// =========================================================================
function _drawLotrMagicVfx(ctx, x, y, rgb, clock = 0, opts = null) {
  const scale = (opts && opts.scale) || 1.0;
  const alert = Boolean(opts && opts.alert);
  const style = (opts && opts.style) || "tengwar"; // "tengwar" | "blackSpeech" | "sting" | "flame" | "white"
  const pulse = 0.80 + 0.20 * Math.sin(clock * (alert ? 12.6 : 5.2));
  const rBase = (alert ? 4.8 : 3.6) * scale;

  ctx.save();
  ctx.translate(x, y);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // 1. Quầng sáng lõi gọn không làm đục nền
  const haloR = rBase * 1.68;
  const hg = ctx.createRadialGradient(0, 0, 0.2, 0, 0, haloR);
  hg.addColorStop(0, style === "blackSpeech" || style === "flame" ? "rgba(255, 248, 198, 0.90)" : "rgba(255, 255, 252, 0.90)");
  hg.addColorStop(0.36, `rgba(${rgb}, ${(0.48 * pulse).toFixed(3)})`);
  hg.addColorStop(1, `rgba(${rgb}, 0)`);
  ctx.fillStyle = hg;
  ctx.beginPath();
  ctx.arc(0, 0, haloR, 0, Math.PI * 2);
  ctx.fill();

  // 2. Vòng cổ ngữ / Chữ Lửa xoay / Ngọn lửa uốn sắc nét
  if (style === "flame") {
    const flk = Math.sin(clock * 22) * 1.15 * scale;
    ctx.fillStyle = `rgba(${rgb}, 0.88)`;
    ctx.beginPath();
    ctx.moveTo(0, 1.4 * scale);
    ctx.quadraticCurveTo(2.8 * scale, -1.2 * scale, flk, -6.2 * scale);
    ctx.quadraticCurveTo(-2.8 * scale, -1.2 * scale, 0, 1.4 * scale);
    ctx.fill();
    ctx.fillStyle = "#FFF8CC";
    ctx.beginPath();
    ctx.moveTo(0, 0.6 * scale);
    ctx.quadraticCurveTo(1.4 * scale, -1.0 * scale, flk * 0.45, -3.8 * scale);
    ctx.quadraticCurveTo(-1.4 * scale, -1.0 * scale, 0, 0.6 * scale);
    ctx.fill();
  } else {
    // Vòng cổ ngữ Tengwar / Chữ Lửa Mordor nét đứt xoay mượt
    ctx.save();
    ctx.rotate(clock * (style === "blackSpeech" ? -2.4 : alert ? 3.0 : 1.5));
    ctx.strokeStyle = `rgba(${rgb}, ${(0.82 * pulse).toFixed(2)})`;
    ctx.lineWidth = (style === "blackSpeech" ? 0.82 : 0.68) * scale;
    ctx.setLineDash(style === "blackSpeech" ? [2.1 * scale, 1.3 * scale] : [1.5 * scale, 1.8 * scale]);
    ctx.beginPath();
    ctx.arc(0, 0, rBase * 0.92, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // 2 dải tia năng lượng cong ngược chiều
    const sw = clock * (alert ? 4.2 : 2.1);
    ctx.strokeStyle = `rgba(255, 255, 245, ${(0.76 * pulse).toFixed(2)})`;
    ctx.lineWidth = 0.62 * scale;
    ctx.beginPath();
    ctx.arc(0, 0, rBase * 0.56, sw, sw + Math.PI * 0.72);
    ctx.stroke();
    ctx.strokeStyle = `rgba(${rgb}, ${(0.84 * pulse).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(0, 0, rBase * 1.14, -sw + 1.1, -sw + 1.1 + Math.PI * 0.58);
    ctx.stroke();
  }

  // 3. Sao 4 cánh sắc nét lõi trắng ở chính tâm (hiệu ứng ánh sáng Eärendil / Istari)
  const sr = (style === "white" ? 4.2 : alert ? 3.5 : 2.6) * scale * pulse;
  const srIn = sr * 0.20;
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.moveTo(0, -sr);
  ctx.quadraticCurveTo(srIn, -srIn, sr, 0);
  ctx.quadraticCurveTo(srIn, srIn, 0, sr);
  ctx.quadraticCurveTo(-srIn, srIn, -sr, 0);
  ctx.quadraticCurveTo(-srIn, -srIn, 0, -sr);
  ctx.closePath();
  ctx.fill();

  // 4. Hạt tàn lửa / đom đóm sao tách lớp bay lên
  const isRising = style === "flame" || style === "blackSpeech";
  const count = style === "white" ? 4 : 3;
  for (let m = 0; m < count; m++) {
    const mp = ((clock * (isRising ? 1.35 : 1.15)) + m / count) % 1;
    const al = Math.sin(mp * Math.PI);
    if (al < 0.08) continue;
    const ang = m * 2.15 + clock * 1.7;
    const dist = (1.6 + mp * (alert ? 5.0 : 3.5)) * scale;
    const mx = isRising ? (Math.sin(ang) * 2.6 * scale) : (Math.cos(ang) * dist);
    const my = isRising ? (-mp * 7.4 * scale) : (Math.sin(ang) * dist);
    ctx.fillStyle = m % 2 === 0
      ? `rgba(255, 254, 232, ${(al * 0.95).toFixed(2)})`
      : `rgba(${rgb}, ${(al * 0.90).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(mx, my, (0.82 - mp * 0.34) * scale, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

// =========================================================================
// 2. LỚP 2 (ÁO CHOÀNG & GIÁP TRUNG ĐỊA CHIBI-ANIME: CỔ MŨ TRÙM GẤP VAI + TÀ RỦ MỀM + GIÁP VAI + TRÂM LÓRIEN 3D)
// =========================================================================
function drawNoriLotrCloak(ctx, rx, ry, faceShift, outlineCol, clock = 0, backView = false, lotrChar = null, rig = null) {
  if (!isLotrSurface()) return;
  const role = resolveLotrOutfitRole(lotrChar);
  const st = getLotrRoleStyle(role);
  const shift = backView ? 0 : faceShift * 0.56;
  const faceDir = rig && typeof rig.faceDir === "number" ? rig.faceDir : (faceShift / 3.4);
  const moveMix = rig && typeof rig.moveMix === "number" ? rig.moveMix : 0;
  const gait = rig && typeof rig.gait === "number" ? rig.gait : 0;
  const dir = rig && typeof rig.dir === "number" ? rig.dir : (faceDir < -0.1 ? -1 : 1);
  const isSleeping = Boolean(rig && rig.isSleeping);
  const sway = Math.sin(clock * 4.4) * (0.45 + moveMix * 0.35);
  const yNeck = -ry * 0.70;
  const yShoulder = -ry * 0.72;
  const yClasp = -ry * 0.62;
  const darkInk = role === "witchking" || role === "sauron" ? "#0B090E" : outlineCol;

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Trường hợp đặc biệt: Gollum không mặc áo choàng
  if (role === "gollum") {
    ctx.restore();
    return;
  }

  // Trường hợp đặc biệt: Balrog không mặc áo vải — có khe dung nham rực cháy uốn trên ngực!
  if (role === "balrog") {
    if (!backView) {
      const pulse = 0.72 + 0.28 * Math.sin(clock * 7.6);
      ctx.save();
      _lotrTraceBodyPath(ctx, rx, ry);
      ctx.clip();
      const sg = ctx.createLinearGradient(-rx, -ry * 0.85, rx, 0);
      sg.addColorStop(0, "rgba(18, 6, 6, 0.78)");
      sg.addColorStop(0.28, "rgba(28, 10, 8, 0.28)");
      sg.addColorStop(0.72, "rgba(28, 10, 8, 0.28)");
      sg.addColorStop(1, "rgba(18, 6, 6, 0.78)");
      ctx.fillStyle = sg;
      ctx.fillRect(-rx * 1.1, -ry * 0.85, rx * 2.2, ry * 0.95);

      ctx.strokeStyle = `rgba(255, 108, 26, ${(0.92 * pulse).toFixed(2)})`;
      ctx.lineWidth = 1.75;
      ctx.beginPath();
      ctx.moveTo(shift - 4.6, yNeck + 0.8); ctx.lineTo(shift - 1.5, yNeck + 3.2); ctx.lineTo(shift - 3.8, yNeck + 5.9);
      ctx.moveTo(shift + 4.6, yNeck + 0.8); ctx.lineTo(shift + 1.5, yNeck + 3.2); ctx.lineTo(shift + 3.8, yNeck + 5.9);
      ctx.moveTo(shift - 1.5, yNeck + 3.2); ctx.lineTo(shift + 1.5, yNeck + 3.2);
      ctx.moveTo(shift, yNeck + 3.2); ctx.lineTo(shift, yNeck + 6.3);
      ctx.stroke();
      ctx.strokeStyle = `rgba(255, 244, 168, ${(0.96 * pulse).toFixed(2)})`;
      ctx.lineWidth = 0.76;
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
    return;
  }

  // --- MẶT SAU (BACK VIEW: mở tủ / lau kính) ---
  if (backView) {
    const cg = ctx.createLinearGradient(-rx, -ry * 0.84, rx, 2.2);
    cg.addColorStop(0, st.shade);
    cg.addColorStop(0.28, st.main);
    cg.addColorStop(0.50, st.hi || st.main);
    cg.addColorStop(0.74, st.main);
    cg.addColorStop(1, st.shade);
    ctx.fillStyle = cg;
    ctx.strokeStyle = role === "witchking" || role === "sauron" ? "#1E1820" : outlineCol;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-rx * 0.98, -ry * 0.78);
    ctx.quadraticCurveTo(0, -ry * 0.56, rx * 0.98, -ry * 0.78);
    ctx.quadraticCurveTo(rx * 1.14 + sway * 0.45, -ry * 0.24, rx * 0.98 + sway * 0.55, 1.0);
    if (st.ragged) {
      ctx.lineTo(rx * 0.52, -0.4);
      ctx.lineTo(rx * 0.14, 2.3);
      ctx.lineTo(-rx * 0.22, -0.4);
      ctx.lineTo(-rx * 0.58, 2.1);
      ctx.lineTo(-rx * 0.98 + sway * 0.4, 0.6);
    } else {
      ctx.quadraticCurveTo(0, 2.35, -rx * 0.98 + sway * 0.4, 1.0);
    }
    ctx.quadraticCurveTo(-rx * 1.14 + sway * 0.3, -ry * 0.24, -rx * 0.98, -ry * 0.78);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cổ mũ trùm gấp mềm sau gáy (dành cho áo choàng du hành)
    if (role !== "sauron" && role !== "aragorn") {
      ctx.fillStyle = st.hi || st.main;
      ctx.strokeStyle = role === "witchking" ? "#261E24" : outlineCol;
      ctx.lineWidth = 0.95;
      ctx.beginPath();
      ctx.moveTo(-rx * 0.78, -ry * 0.79);
      ctx.quadraticCurveTo(0, -ry * 0.96, rx * 0.78, -ry * 0.79);
      ctx.quadraticCurveTo(rx * 0.52, -ry * 0.55, 0, -ry * 0.50);
      ctx.quadraticCurveTo(-rx * 0.52, -ry * 0.55, -rx * 0.78, -ry * 0.79);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "rgba(0, 0, 0, 0.22)";
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(-rx * 0.52, -ry * 0.69);
      ctx.quadraticCurveTo(0, -ry * 0.57, rx * 0.52, -ry * 0.69);
      ctx.stroke();
    } else if (role === "aragorn" || role === "sauron") {
      // Giáp vai sau lưng cho Aragorn / Sauron
      [-1, 1].forEach((sd) => {
        ctx.fillStyle = role === "sauron" ? "#3A3D4E" : "#D4E6F8";
        ctx.strokeStyle = role === "sauron" ? "#0B0A0E" : "#22344A";
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(sd * rx * 0.48, -ry * 0.78);
        ctx.quadraticCurveTo(sd * rx * 0.96, -ry * 0.84, sd * rx * 1.08, -ry * 0.52);
        ctx.quadraticCurveTo(sd * rx * 0.82, -ry * 0.42, sd * rx * 0.48, -ry * 0.58);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
      });
    }

    // Nếp vải 3D sáng-tối sau lưng (3 nếp rủ mềm)
    ctx.strokeStyle = "rgba(0, 0, 0, 0.26)";
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-rx * 0.46, -ry * 0.52); ctx.quadraticCurveTo(-rx * 0.54, -ry * 0.12, -rx * 0.48, 0.7);
    ctx.moveTo(0, -ry * 0.46); ctx.quadraticCurveTo(sway * 0.25, -ry * 0.10, sway * 0.35, 1.0);
    ctx.moveTo(rx * 0.46, -ry * 0.52); ctx.quadraticCurveTo(rx * 0.54, -ry * 0.12, rx * 0.48, 0.7);
    ctx.stroke();
    ctx.strokeStyle = st.isMetal ? "rgba(255, 255, 255, 0.24)" : "rgba(255, 255, 255, 0.18)";
    ctx.lineWidth = 0.65;
    ctx.beginPath();
    ctx.moveTo(-rx * 0.39, -ry * 0.50); ctx.quadraticCurveTo(-rx * 0.46, -ry * 0.12, -rx * 0.40, 0.6);
    ctx.moveTo(rx * 0.39, -ry * 0.50); ctx.quadraticCurveTo(rx * 0.46, -ry * 0.12, rx * 0.40, 0.6);
    ctx.stroke();

    if (st.trim && !st.ragged) {
      ctx.strokeStyle = st.trim;
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(-rx * 0.84 + sway * 0.35, 0.1);
      ctx.quadraticCurveTo(0, 1.45, rx * 0.84 + sway * 0.45, 0.1);
      ctx.stroke();
    } else if (role === "witchking") {
      const pulse = 0.72 + 0.28 * Math.sin(clock * 6.4);
      ctx.strokeStyle = `rgba(255, 114, 34, ${(0.82 * pulse).toFixed(2)})`;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(-rx * 0.90 + sway * 0.35, 0.4);
      ctx.lineTo(-rx * 0.58, 1.9); ctx.lineTo(-rx * 0.22, -0.4);
      ctx.lineTo(rx * 0.14, 2.1); ctx.lineTo(rx * 0.52, -0.4);
      ctx.lineTo(rx * 0.90 + sway * 0.45, 0.7);
      ctx.stroke();
    }
    if (role === "aragorn") {
      // Bạch Thụ Gondor thêu bạc trên áo choàng lưng Aragorn
      ctx.strokeStyle = "#F0F8FF";
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(0, -0.4); ctx.lineTo(0, -5.0);
      ctx.moveTo(0, -3.2); ctx.lineTo(-2.4, -4.7);
      ctx.moveTo(0, -3.2); ctx.lineTo(2.4, -4.7);
      ctx.moveTo(0, -2.0); ctx.lineTo(-1.5, -3.1);
      ctx.moveTo(0, -2.0); ctx.lineTo(1.5, -3.1);
      ctx.stroke();
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath(); ctx.arc(0, -5.6, 0.65, 0, Math.PI * 2); ctx.fill();
    }
    if (typeof _drawLotrBackItem === "function") {
      _drawLotrBackItem(ctx, role, rx, ry, outlineCol, clock, dir, 0, moveMix, gait, true, rig);
    }
    ctx.restore();
    return;
  }

  // 1. VỊ TRÍ ĐẶT VAI & DÁNG ÁO CHOÀNG RỦ MỀM PHỒNG NHẸ
  const hasHoodCollar = role !== "sauron" && role !== "aragorn";
  const flare = st.ragged || role === "sauron" ? 1.85 : st.flare ? 1.65 : 1.4;
  const edgeShift = shift * 0.22;
  const lShoulderX = -rx * 1.02 + edgeShift * 0.5;
  const rShoulderX = rx * 1.02 + edgeShift * 0.5;
  const lHemX = -(rx + flare) + edgeShift + sway * 0.35;
  const rHemX = (rx + flare) + edgeShift + sway * 0.35;
  const openHalf = role === "sauron" || role === "witchking"
    ? rx * 0.24
    : role === "gandalf" || role === "gandalfWhite"
    ? rx * 0.30
    : rx * 0.34;
  const vLeftX = -openHalf + shift * 0.58;
  const vRightX = openHalf + shift * 0.58;
  const hemY = 0.85;
  const neckLeftX = shift - rx * 0.30;
  const neckRightX = shift + rx * 0.30;

  // 2. LỚP LÓT BÊN TRONG CHỮ V (Gọn giữa ngực, tôn từng nhân vật Trung Địa!)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(neckLeftX - 1.4, yClasp - 0.2);
  ctx.lineTo(neckRightX + 1.4, yClasp - 0.2);
  ctx.lineTo(vRightX + 1.4, hemY - 0.2);
  ctx.quadraticCurveTo(shift * 0.58, hemY + 0.65, vLeftX - 1.4, hemY - 0.2);
  ctx.closePath();
  ctx.clip();

  if (st.inner === "hobbit") {
    // Cổ sơ mi vải lanh kem gọn gàng + Áo gile Hobbit cài 2 cúc đồng
    const vw = rx * 0.36;
    ctx.fillStyle = "#FBF4E2";
    ctx.fillRect(shift - vw - 1, yClasp - 0.4, (vw + 1) * 2, 3.8);
    ctx.strokeStyle = "#C6B28E";
    ctx.lineWidth = 0.68;
    ctx.beginPath();
    ctx.moveTo(shift - vw * 0.72, yClasp + 0.2);
    ctx.lineTo(shift, yClasp + 2.3);
    ctx.lineTo(shift + vw * 0.72, yClasp + 0.2);
    ctx.stroke();

    // Gile Hobbit (Frodo nâu hạt dẻ · Sam xanh ô-liu ấm · Bilbo đỏ đô vương giả)
    const vestCol = st.vestCol || "#634224";
    const vg = ctx.createLinearGradient(shift - vw, yClasp + 1.4, shift + vw, hemY);
    vg.addColorStop(0, vestCol);
    vg.addColorStop(0.5, vestCol);
    vg.addColorStop(1, "#2E1C10");
    ctx.fillStyle = vg;
    ctx.strokeStyle = "#2E1D12";
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.moveTo(shift - vw, yClasp + 1.4);
    ctx.lineTo(shift, yClasp + 2.4);
    ctx.lineTo(shift + vw, yClasp + 1.4);
    ctx.lineTo(shift + vw * 0.9, hemY + 0.4);
    ctx.lineTo(shift - vw * 0.9, hemY + 0.4);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    ctx.strokeStyle = "rgba(0, 0, 0, 0.35)";
    ctx.lineWidth = 0.6;
    ctx.beginPath(); ctx.moveTo(shift, yClasp + 2.4); ctx.lineTo(shift, hemY + 0.2); ctx.stroke();

    // 2 cúc đồng sáng sắc nét
    [yClasp + 3.5, yClasp + 5.1].forEach((by0) => {
      ctx.fillStyle = "#F7D05A";
      ctx.strokeStyle = "#6B4A10";
      ctx.lineWidth = 0.48;
      ctx.beginPath(); ctx.arc(shift, by0, 0.68, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#FFFBE0";
      ctx.beginPath(); ctx.arc(shift - 0.18, by0 - 0.18, 0.22, 0, Math.PI * 2); ctx.fill();
    });
  } else if (st.inner === "gondor") {
    // Áo surcoat Gondor sẫm + giáp xích bạc cổ + Bạch Thụ Gondor nổi bật giữa ngực Aragorn
    const vw = rx * 0.38;
    const gg = ctx.createLinearGradient(shift - vw, yClasp, shift + vw, hemY);
    gg.addColorStop(0, "#101824");
    gg.addColorStop(0.5, "#1E2E42");
    gg.addColorStop(1, "#0D141E");
    ctx.fillStyle = gg;
    ctx.fillRect(shift - vw - 1, yClasp - 0.4, (vw + 1) * 2, (hemY - yClasp) + 1.2);

    ctx.strokeStyle = "rgba(210, 232, 250, 0.28)";
    ctx.lineWidth = 0.55;
    ctx.beginPath();
    ctx.moveTo(shift - 3.6, yClasp + 1.2); ctx.lineTo(shift + 3.6, yClasp + 1.2);
    ctx.moveTo(shift - 3.0, yClasp + 2.3); ctx.lineTo(shift + 3.0, yClasp + 2.3);
    ctx.stroke();

    // Bạch Thụ Gondor ánh bạc sắc nét giữa ngực
    ctx.strokeStyle = "#F4FAFF";
    ctx.lineWidth = 0.82;
    ctx.beginPath();
    ctx.moveTo(shift, yClasp + 6.1); ctx.lineTo(shift, yClasp + 2.5);
    ctx.moveTo(shift, yClasp + 4.3); ctx.lineTo(shift - 2.0, yClasp + 3.0);
    ctx.moveTo(shift, yClasp + 4.3); ctx.lineTo(shift + 2.0, yClasp + 3.0);
    ctx.moveTo(shift, yClasp + 5.2); ctx.lineTo(shift - 1.3, yClasp + 4.4);
    ctx.moveTo(shift, yClasp + 5.2); ctx.lineTo(shift + 1.3, yClasp + 4.4);
    ctx.stroke();
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath(); ctx.arc(shift, yClasp + 1.9, 0.58, 0, Math.PI * 2); ctx.fill();
  } else if (st.inner === "elf") {
    // Áo lót Tiên Rừng xanh ngọc sẫm + viền cổ chỉ bạc Rivendell
    const vw = rx * 0.38;
    const eg = ctx.createLinearGradient(shift - vw, yClasp, shift + vw, hemY);
    eg.addColorStop(0, "#123228");
    eg.addColorStop(0.5, "#255B4A");
    eg.addColorStop(1, "#0E2820");
    ctx.fillStyle = eg;
    ctx.fillRect(shift - vw - 1, yClasp - 0.4, (vw + 1) * 2, (hemY - yClasp) + 1.2);
    ctx.strokeStyle = "#DCF0FC";
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(shift - 3.2, yClasp + 1.3);
    ctx.quadraticCurveTo(shift, yClasp + 3.2, shift + 3.2, yClasp + 1.3);
    ctx.stroke();
  } else if (st.inner === "wizard") {
    // Áo dài tầng trong Pháp sư Istari (nếp dọc gọn gàng)
    const vw = rx * 0.36;
    ctx.fillStyle = st.underCol || "#3E4754";
    ctx.fillRect(shift - vw - 1, yClasp - 0.4, (vw + 1) * 2, (hemY - yClasp) + 1.2);
    ctx.strokeStyle = role === "gandalfWhite" ? "rgba(182, 198, 222, 0.65)" : "rgba(255, 255, 255, 0.22)";
    ctx.lineWidth = 0.65;
    ctx.beginPath();
    ctx.moveTo(shift - 1.6, yClasp + 1.4); ctx.lineTo(shift - 2.0, hemY);
    ctx.moveTo(shift + 1.6, yClasp + 1.4); ctx.lineTo(shift + 2.0, hemY);
    ctx.stroke();
  } else if (st.inner === "sauron" || st.inner === "mordor") {
    const vw = rx * 0.34;
    ctx.fillStyle = "#100D14";
    ctx.fillRect(shift - vw - 1, yClasp - 0.4, (vw + 1) * 2, (hemY - yClasp) + 1.2);
    const glowP = 0.72 + 0.28 * Math.sin(clock * 6.5);
    if (role === "sauron") {
      // Giáp ngực thép đen + lõi lò rèn Con Mắt/dung nham rực sáng ở tâm ngực!
      ctx.strokeStyle = "#5E6478";
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      ctx.moveTo(shift - 3.6, yClasp + 1.8); ctx.lineTo(shift, yClasp + 5.2); ctx.lineTo(shift + 3.6, yClasp + 1.8);
      ctx.stroke();
      ctx.fillStyle = `rgba(255, 110, 28, ${(0.92 * glowP).toFixed(2)})`;
      ctx.beginPath(); ctx.ellipse(shift, yClasp + 3.2, 2.1, 1.35, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#FFF096";
      ctx.beginPath(); ctx.ellipse(shift, yClasp + 3.2, 1.05, 0.72, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#0A0404";
      ctx.fillRect(shift - 0.2, yClasp + 2.35, 0.4, 1.7);
    } else {
      // Witch-king: khe giáp tối + ánh lửa âm ỉ bên trong
      ctx.strokeStyle = `rgba(255, 116, 36, ${(0.84 * glowP).toFixed(2)})`;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(shift - 2.6, yClasp + 1.6); ctx.lineTo(shift, yClasp + 4.4); ctx.lineTo(shift + 2.6, yClasp + 1.6);
      ctx.stroke();
    }
  }
  ctx.restore();

  // 3. HAI VẠT ÁO CHOÀNG / ÁO PHÁP SƯ / GIÁP RỦ TỪ VAI XUỐNG GẤU (Ôm vai & phồng nhẹ tạo dáng áo thật!)
  const bodyG = ctx.createLinearGradient(-rx, yShoulder, rx, hemY);
  bodyG.addColorStop(0, st.shade);
  bodyG.addColorStop(0.24, st.main);
  bodyG.addColorStop(0.45, st.hi || st.main);
  bodyG.addColorStop(0.75, st.main);
  bodyG.addColorStop(1, st.shade);

  const traceFlap = (sd) => {
    const shX = sd < 0 ? lShoulderX : rShoulderX;
    const hmX = sd < 0 ? lHemX : rHemX;
    const vTopX = sd < 0 ? neckLeftX : neckRightX;
    const vBotX = sd < 0 ? vLeftX : vRightX;
    ctx.beginPath();
    ctx.moveTo(shX, yShoulder);
    ctx.quadraticCurveTo(sd * rx * 0.56 + shift * 0.45, yClasp + 0.1, shift + sd * 0.4, yClasp + 0.55);
    ctx.quadraticCurveTo(vTopX * 0.5 + vBotX * 0.5, (yClasp + hemY) * 0.52, vBotX, hemY);
    if (st.ragged) {
      const midX = (vBotX + hmX) * 0.5;
      ctx.lineTo(midX - sd * 1.4, hemY - 0.8);
      ctx.lineTo(midX + sd * 0.8, hemY + 0.9);
      ctx.lineTo(hmX, hemY - 0.3);
    } else {
      ctx.quadraticCurveTo((vBotX + hmX) * 0.5, hemY + 0.65, hmX, hemY - 0.2);
    }
    ctx.quadraticCurveTo(hmX + sd * 0.45, (yShoulder + hemY) * 0.48, shX, yShoulder);
    ctx.closePath();
  };

  ctx.fillStyle = bodyG;
  ctx.strokeStyle = darkInk;
  ctx.lineWidth = 1.15;
  [-1, 1].forEach((sd) => {
    traceFlap(sd);
    ctx.fill();
    ctx.stroke();
  });

  // Nếp vải 3D dọc 2 bên vạt áo + ánh sáng viền vai (rim light)
  [-1, 1].forEach((sd) => {
    const shX = sd < 0 ? lShoulderX : rShoulderX;
    const hmX = sd < 0 ? lHemX : rHemX;
    const vBotX = sd < 0 ? vLeftX : vRightX;
    const foldXTop = shX * 0.66 + (shift + sd * 0.4) * 0.34;
    const foldXBot = hmX * 0.62 + vBotX * 0.38;

    ctx.strokeStyle = role === "gandalfWhite" ? "rgba(148, 168, 198, 0.45)" : "rgba(0, 0, 0, 0.26)";
    ctx.lineWidth = 0.88;
    ctx.beginPath();
    ctx.moveTo(foldXTop, yClasp + 0.8);
    ctx.quadraticCurveTo((foldXTop + foldXBot) * 0.5 + sd * 0.6, (yClasp + hemY) * 0.5, foldXBot, hemY - 0.3);
    ctx.stroke();

    ctx.strokeStyle = st.isMetal ? "rgba(255, 255, 255, 0.36)" : "rgba(255, 255, 255, 0.20)";
    ctx.lineWidth = 0.62;
    ctx.beginPath();
    ctx.moveTo(foldXTop - sd * 0.85, yClasp + 1.0);
    ctx.quadraticCurveTo((foldXTop + foldXBot) * 0.5 - sd * 0.25, (yClasp + hemY) * 0.5, foldXBot - sd * 0.8, hemY - 0.5);
    ctx.stroke();
  });

  // 4. CỔ MŨ TRÙM / KHĂN CHOÀNG GẤP MỀM VÒNG QUANH VAI (Nằm gọn trên mép vai, luôn thấp hơn má hồng!)
  if (hasHoodCollar) {
    const colG = ctx.createLinearGradient(-rx, yShoulder - 0.7, rx, yClasp + 1.1);
    colG.addColorStop(0, st.shade);
    colG.addColorStop(0.28, st.main);
    colG.addColorStop(0.50, st.hi || st.main);
    colG.addColorStop(0.72, st.main);
    colG.addColorStop(1, st.shade);
    ctx.fillStyle = colG;
    ctx.strokeStyle = darkInk;
    ctx.lineWidth = 1.02;
    ctx.beginPath();
    ctx.moveTo(lShoulderX - 0.35, yShoulder + 0.45);
    ctx.quadraticCurveTo(-rx * 0.62 + edgeShift, yShoulder - 0.65, shift, yClasp - 0.25);
    ctx.quadraticCurveTo(rx * 0.62 + edgeShift, yShoulder - 0.65, rShoulderX + 0.35, yShoulder + 0.45);
    ctx.quadraticCurveTo(rx * 0.56 + shift * 0.4, yClasp + 1.25, shift, yClasp + 0.95);
    ctx.quadraticCurveTo(-rx * 0.56 + shift * 0.4, yClasp + 1.25, lShoulderX - 0.35, yShoulder + 0.45);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    ctx.strokeStyle = "rgba(0, 0, 0, 0.22)";
    ctx.lineWidth = 0.68;
    ctx.beginPath();
    ctx.moveTo(-rx * 0.72 + edgeShift * 0.5, yShoulder + 0.15);
    ctx.quadraticCurveTo(shift, yClasp + 0.68, rx * 0.72 + edgeShift * 0.5, yShoulder + 0.15);
    ctx.stroke();
  }

  // 5. VIỀN GẤU ÁO, VE ÁO, ĐAI CHÉO & CHI TIẾT ĐẶC TRƯNG TỪNG NHÂN VẬT
  if (role === "frodo" || role === "sam" || role === "bilbo") {
    // Viền thêu vàng kim sắc nét dọc mép mở & gấu áo choàng Lórien
    ctx.strokeStyle = st.trim;
    ctx.lineWidth = 0.86;
    [-1, 1].forEach((sd) => {
      const hmX = sd < 0 ? lHemX : rHemX;
      const vBotX = sd < 0 ? vLeftX : vRightX;
      ctx.beginPath();
      ctx.moveTo(shift + sd * 0.6, yClasp + 0.8);
      ctx.quadraticCurveTo((shift + vBotX) * 0.5, (yClasp + hemY) * 0.52, vBotX, hemY - 0.2);
      ctx.quadraticCurveTo((vBotX + hmX) * 0.5, hemY + 0.38, hmX - sd * 0.8, hemY - 0.45);
      ctx.stroke();
    });
  } else if (role === "aragorn") {
    // Ve áo Gondor viền bạc + Giáp vai Mithril sáng bóng đúc 2 tầng trên 2 vai!
    ctx.strokeStyle = st.trim;
    ctx.lineWidth = 0.92;
    [-1, 1].forEach((sd) => {
      const vBotX = sd < 0 ? vLeftX : vRightX;
      ctx.beginPath();
      ctx.moveTo(shift + sd * 0.6, yClasp + 0.7);
      ctx.quadraticCurveTo((shift + vBotX) * 0.5, (yClasp + hemY) * 0.52, vBotX, hemY - 0.15);
      ctx.stroke();

      // Giáp vai Mithril điêu khắc nhiều tầng
      const px0 = sd < 0 ? lShoulderX : rShoulderX;
      const pG = ctx.createLinearGradient(px0 - sd * 4.5, yShoulder - 1.4, px0 + sd * 1.4, yShoulder + 3.2);
      pG.addColorStop(0, "#FFFFFF");
      pG.addColorStop(0.45, "#CFE2F6");
      pG.addColorStop(1, "#5A7696");
      ctx.fillStyle = pG;
      ctx.strokeStyle = "#1B2A3D";
      ctx.lineWidth = 0.95;
      ctx.beginPath();
      ctx.moveTo(px0 - sd * 5.2, yShoulder + 0.1);
      ctx.quadraticCurveTo(px0 - sd * 1.0, yShoulder - 1.5, px0 + sd * 1.4, yShoulder + 1.0);
      ctx.quadraticCurveTo(px0 + sd * 0.8, yShoulder + 3.0, px0 - sd * 4.4, yShoulder + 2.2);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      // Đường rãnh chia tầng giáp vai + đinh tán bạc
      ctx.strokeStyle = "rgba(32, 54, 80, 0.62)";
      ctx.lineWidth = 0.62;
      ctx.beginPath();
      ctx.moveTo(px0 - sd * 4.4, yShoulder + 1.1);
      ctx.quadraticCurveTo(px0 - sd * 0.8, yShoulder + 0.2, px0 + sd * 1.0, yShoulder + 1.8);
      ctx.stroke();
    });
  } else if (role === "legolas") {
    // Viền bạc Tiên + Đai da đeo ống tên chạy chéo ngực có khóa bạc + cầu vai chạm lá Tiên bạc!
    ctx.strokeStyle = st.trim;
    ctx.lineWidth = 0.82;
    [-1, 1].forEach((sd) => {
      const hmX = sd < 0 ? lHemX : rHemX;
      const vBotX = sd < 0 ? vLeftX : vRightX;
      ctx.beginPath();
      ctx.moveTo(shift + sd * 0.6, yClasp + 0.8);
      ctx.quadraticCurveTo((shift + vBotX) * 0.5, (yClasp + hemY) * 0.52, vBotX, hemY - 0.15);
      ctx.quadraticCurveTo((vBotX + hmX) * 0.5, hemY + 0.35, hmX - sd * 0.7, hemY - 0.45);
      ctx.stroke();

      // Trang trí lá Tiên bạc điêu khắc trên cầu vai
      const px0 = sd < 0 ? lShoulderX : rShoulderX;
      ctx.fillStyle = "#E4F3FF";
      ctx.strokeStyle = "#345878";
      ctx.lineWidth = 0.72;
      ctx.beginPath();
      ctx.moveTo(px0 - sd * 4.6, yShoulder + 0.2);
      ctx.quadraticCurveTo(px0 - sd * 1.4, yShoulder - 1.1, px0 + sd * 0.8, yShoulder + 0.8);
      ctx.quadraticCurveTo(px0 - sd * 1.8, yShoulder + 1.9, px0 - sd * 4.6, yShoulder + 0.2);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    });

    // Dây đai da đeo ống tên chạy chéo qua ngực kèm khóa bạc
    ctx.strokeStyle = "#3E2310";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-rx * 0.68 + shift * 0.3, yShoulder + 0.5);
    ctx.lineTo(rx * 0.52 + shift * 0.45, hemY - 0.1);
    ctx.stroke();
    ctx.strokeStyle = "#8C582B";
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.fillStyle = "#EEF7FF";
    ctx.strokeStyle = "#2E4C6A";
    ctx.lineWidth = 0.6;
    ctx.beginPath(); ctx.roundRect(shift + 0.8, yClasp + 2.4, 2.2, 1.8, 0.35); ctx.fill(); ctx.stroke();
  } else if (role === "gandalf" || role === "gandalfWhite") {
    const isW = role === "gandalfWhite";
    // Đường thêu viền (bạc xám cho Gandalf Xám · vàng rực cho Gandalf Trắng)
    ctx.strokeStyle = st.trim;
    ctx.lineWidth = isW ? 1.05 : 0.85;
    [-1, 1].forEach((sd) => {
      const hmX = sd < 0 ? lHemX : rHemX;
      const vBotX = sd < 0 ? vLeftX : vRightX;
      ctx.beginPath();
      ctx.moveTo(shift + sd * 0.6, yClasp + 0.8);
      ctx.quadraticCurveTo((shift + vBotX) * 0.5, (yClasp + hemY) * 0.52, vBotX, hemY - 0.15);
      ctx.quadraticCurveTo((vBotX + hmX) * 0.5, hemY + 0.38, hmX - sd * 0.7, hemY - 0.45);
      ctx.stroke();
    });

    if (isW) {
      // Gandalf Trắng: Cầu vai chỉ vàng thêu hoa văn Valinor trên 2 vai
      [-1, 1].forEach((sd) => {
        const px0 = sd < 0 ? lShoulderX : rShoulderX;
        const gG = ctx.createLinearGradient(px0 - sd * 4.5, yShoulder - 1.2, px0 + sd * 1.2, yShoulder + 2.4);
        gG.addColorStop(0, "#FFF6C8");
        gG.addColorStop(0.5, "#F2C854");
        gG.addColorStop(1, "#AE801E");
        ctx.fillStyle = gG;
        ctx.strokeStyle = "#7C5810";
        ctx.lineWidth = 0.78;
        ctx.beginPath();
        ctx.moveTo(px0 - sd * 5.0, yShoulder + 0.2);
        ctx.quadraticCurveTo(px0 - sd * 1.2, yShoulder - 1.2, px0 + sd * 1.1, yShoulder + 0.9);
        ctx.quadraticCurveTo(px0 - sd * 1.2, yShoulder + 2.3, px0 - sd * 4.4, yShoulder + 1.6);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
      });
    }

    // Dải thắt lưng / đai chéo Istari + khóa cài tinh xảo (đặt thấp tránh râu dài Gandalf!)
    const beltY = isSleeping ? -1.4 : -1.8;
    ctx.strokeStyle = isW ? "#9A6E14" : "#28303B";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-rx * 0.72 + shift * 0.35, beltY - 1.8);
    ctx.quadraticCurveTo(shift * 0.4, beltY + 0.4, rx * 0.68 + shift * 0.35, beltY + 0.6);
    ctx.stroke();
    ctx.strokeStyle = isW ? "#F6D05C" : "#96A8BE";
    ctx.lineWidth = 1.25;
    ctx.stroke();

    // Khóa đai đặt lệch nhẹ sang hông phải (thoát hoàn toàn khỏi râu dài!)
    const clX = shift + 4.2;
    const clY = beltY - 0.1;
    ctx.fillStyle = isW ? "#FFF4B0" : "#E4EFFA";
    ctx.strokeStyle = isW ? "#7A520C" : "#324052";
    ctx.lineWidth = 0.68;
    ctx.beginPath(); ctx.roundRect(clX - 1.35, clY - 1.05, 2.7, 2.1, 0.5); ctx.fill(); ctx.stroke();
  } else if (role === "witchking") {
    // Witch-king: viền lửa cam âm ỉ dọc tà rách + giáp vai sắt gai đen!
    const glowP = 0.72 + 0.28 * Math.sin(clock * 6.8);
    ctx.strokeStyle = `rgba(255, 114, 30, ${(0.86 * glowP).toFixed(2)})`;
    ctx.lineWidth = 0.88;
    [-1, 1].forEach((sd) => {
      const hmX = sd < 0 ? lHemX : rHemX;
      const vBotX = sd < 0 ? vLeftX : vRightX;
      const midX = (vBotX + hmX) * 0.5;
      ctx.beginPath();
      ctx.moveTo(shift + sd * 0.6, yClasp + 0.8);
      ctx.quadraticCurveTo((shift + vBotX) * 0.5, (yClasp + hemY) * 0.52, vBotX, hemY - 0.15);
      ctx.lineTo(midX - sd * 1.4, hemY - 0.9);
      ctx.lineTo(midX + sd * 0.8, hemY + 0.65);
      ctx.lineTo(hmX - sd * 0.4, hemY - 0.35);
      ctx.stroke();

      // Giáp vai sắt gai Witch-king
      const px0 = sd < 0 ? lShoulderX : rShoulderX;
      ctx.fillStyle = "#2A242E";
      ctx.strokeStyle = "#08060A";
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(px0 - sd * 4.8, yShoulder + 0.2);
      ctx.lineTo(px0 - sd * 2.4, yShoulder - 1.5);
      ctx.lineTo(px0 - sd * 0.4, yShoulder - 0.2);
      ctx.lineTo(px0 + sd * 1.4, yShoulder - 1.0);
      ctx.lineTo(px0 + sd * 1.0, yShoulder + 2.1);
      ctx.quadraticCurveTo(px0 - sd * 2.0, yShoulder + 2.4, px0 - sd * 4.8, yShoulder + 0.2);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "rgba(218, 226, 240, 0.42)";
      ctx.lineWidth = 0.55;
      ctx.beginPath(); ctx.moveTo(px0 - sd * 2.4, yShoulder - 1.2); ctx.lineTo(px0 - sd * 1.6, yShoulder + 1.4); ctx.stroke();
    });
  } else if (role === "sauron") {
    // Sauron: giáp vai thép gai nhọn Barad-dûr + đường phản quang thép & mạch dung nham nóng!
    const glowP = 0.72 + 0.28 * Math.sin(clock * 6.5);
    [-1, 1].forEach((sd) => {
      const px0 = sd < 0 ? lShoulderX : rShoulderX;
      const sG = ctx.createLinearGradient(px0 - sd * 5.0, yShoulder - 1.6, px0 + sd * 1.5, yShoulder + 3.0);
      sG.addColorStop(0, "#687088");
      sG.addColorStop(0.5, "#2C2E3C");
      sG.addColorStop(1, "#0C0B12");
      ctx.fillStyle = sG;
      ctx.strokeStyle = "#060508";
      ctx.lineWidth = 0.98;
      ctx.beginPath();
      ctx.moveTo(px0 - sd * 5.4, yShoulder + 0.2);
      ctx.lineTo(px0 - sd * 3.0, yShoulder - 1.8);
      ctx.lineTo(px0 - sd * 1.0, yShoulder - 0.3);
      ctx.lineTo(px0 + sd * 1.6, yShoulder - 1.5);
      ctx.lineTo(px0 + sd * 1.2, yShoulder + 2.5);
      ctx.quadraticCurveTo(px0 - sd * 2.2, yShoulder + 2.8, px0 - sd * 5.4, yShoulder + 0.2);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      // Sống thép sáng + mạch dung nham
      ctx.strokeStyle = "rgba(220, 230, 248, 0.56)";
      ctx.lineWidth = 0.65;
      ctx.beginPath();
      ctx.moveTo(px0 - sd * 2.9, yShoulder - 1.4); ctx.lineTo(px0 - sd * 2.1, yShoulder + 1.9);
      ctx.moveTo(px0 + sd * 1.3, yShoulder - 1.2); ctx.lineTo(px0 + sd * 0.6, yShoulder + 2.0);
      ctx.stroke();

      ctx.strokeStyle = `rgba(255, 114, 30, ${(0.84 * glowP).toFixed(2)})`;
      ctx.lineWidth = 0.78;
      ctx.beginPath();
      ctx.moveTo(px0 - sd * 4.0, yShoulder + 2.8);
      ctx.lineTo(shift + sd * (openHalf * 0.95), yClasp + 3.8);
      ctx.stroke();
    });
  }

  // 5. TRÂM CÀI CỔ ĐẶC TRƯNG 3D (Trâm Lá Lórien · Ngọc Elessar · Sao Istari · Con Mắt Mordor)
  const bx = shift;
  const by = yClasp + 0.9;
  ctx.save();
  ctx.translate(bx, by);
  if (role === "frodo" || role === "bilbo" || role === "sam" || role === "legolas") {
    // TRÂM LÁ TIÊN LÓRIEN 3D: khung bạc xoắn bao quanh chiếc lá ngọc lục bảo có gân lá & đốm phản sáng!
    ctx.fillStyle = "#2EA260";
    ctx.strokeStyle = "#EFF8FF";
    ctx.lineWidth = 0.92;
    ctx.beginPath();
    ctx.moveTo(0, -2.25);
    ctx.quadraticCurveTo(2.45, -0.55, 0, 2.55);
    ctx.quadraticCurveTo(-2.45, -0.55, 0, -2.25);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "#B4FAD0";
    ctx.lineWidth = 0.56;
    ctx.beginPath(); ctx.moveTo(0, -1.6); ctx.lineTo(0, 1.85); ctx.stroke();
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath(); ctx.arc(-0.55, -0.7, 0.40, 0, Math.PI * 2); ctx.fill();
  } else if (role === "aragorn") {
    ctx.fillStyle = "#ECF6FF";
    ctx.strokeStyle = "#22344C";
    ctx.lineWidth = 0.72;
    ctx.beginPath();
    ctx.moveTo(-3.3, -0.6); ctx.lineTo(0, -1.95); ctx.lineTo(3.3, -0.6); ctx.lineTo(0, 1.95);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#2AE08A";
    ctx.beginPath(); ctx.arc(0, 0, 1.08, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath(); ctx.arc(-0.35, -0.35, 0.36, 0, Math.PI * 2); ctx.fill();
  } else if (role === "gandalf" || role === "gandalfWhite") {
    const isW = role === "gandalfWhite";
    ctx.fillStyle = isW ? "#F6CE58" : "#DCE8F6";
    ctx.strokeStyle = isW ? "#7A5410" : "#3E4C5E";
    ctx.lineWidth = 0.68;
    ctx.beginPath();
    ctx.moveTo(0, -1.8); ctx.lineTo(1.65, 0); ctx.lineTo(0, 1.8); ctx.lineTo(-1.65, 0);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath(); ctx.arc(0, 0, 0.65, 0, Math.PI * 2); ctx.fill();
  } else if (role === "witchking" || role === "sauron") {
    ctx.fillStyle = "#181014";
    ctx.strokeStyle = "#B8C2D4";
    ctx.lineWidth = 0.72;
    ctx.beginPath(); ctx.ellipse(0, 0, 2.35, 1.4, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#FF6E1E";
    ctx.beginPath(); ctx.ellipse(0, 0, 1.45, 0.85, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#FFF094";
    ctx.beginPath(); ctx.arc(0, 0, 0.52, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#0A0404";
    ctx.fillRect(-0.18, -0.78, 0.36, 1.56);
  }
  ctx.restore();

  ctx.restore();
}

// LỚP 3: TAY ÁO / GIÁP TAY LIỀN VAI BẰNG CLIP TRỰC TIẾP LÊN PATH CÁNH TAY MÈO
function fillNoriLotrClippedSleeve(ctx, lotrChar, halfW, halfH, axis = "y") {
  if (!isLotrSurface()) return;
  const role = resolveLotrOutfitRole(lotrChar);
  const st = getLotrRoleStyle(role);
  if (!st.cuff) return;

  ctx.save();
  ctx.clip();
  ctx.lineCap = "round";

  if (axis === "x") {
    const cutX = halfW * 0.24;
    const g = ctx.createLinearGradient(-halfW, 0, cutX, 0);
    g.addColorStop(0, st.main);
    g.addColorStop(0.55, st.hi || st.cuff);
    g.addColorStop(1, st.cuffDark || st.cuff);
    ctx.fillStyle = g;
    ctx.fillRect(-halfW - 2, -halfH - 2, (cutX + halfW) + 2, halfH * 2 + 4);
    if (st.isMetal) {
      ctx.fillStyle = "rgba(255, 255, 255, 0.26)";
      ctx.fillRect(-halfW, -halfH * 0.45, (cutX + halfW) * 0.85, halfH * 0.38);
    }
    if (st.trim) {
      ctx.strokeStyle = st.trim;
      ctx.lineWidth = st.isMetal ? 1.15 : 0.95;
      ctx.beginPath(); ctx.moveTo(cutX, -halfH - 1); ctx.lineTo(cutX, halfH + 1); ctx.stroke();
    }
  } else {
    const cutY = -halfH * 0.16;
    const g = ctx.createLinearGradient(0, halfH, 0, cutY);
    g.addColorStop(0, st.main);
    g.addColorStop(0.55, st.hi || st.cuff);
    g.addColorStop(1, st.cuffDark || st.cuff);
    ctx.fillStyle = g;
    ctx.fillRect(-halfW - 2, cutY, halfW * 2 + 4, (halfH - cutY) + 2);
    if (st.isMetal) {
      ctx.fillStyle = "rgba(255, 255, 255, 0.26)";
      ctx.fillRect(-halfW * 0.45, cutY + 0.4, halfW * 0.42, (halfH - cutY) * 0.85);
    }
    if (st.trim) {
      ctx.strokeStyle = st.trim;
      ctx.lineWidth = st.isMetal ? 1.15 : 0.95;
      ctx.beginPath(); ctx.moveTo(-halfW - 1, cutY); ctx.lineTo(halfW + 1, cutY); ctx.stroke();
    }
  }
  ctx.restore();
}

function fillNoriLotrWaveArmSleeve(ctx, lotrChar, rx, ry, armWave, side) {
  if (!isLotrSurface()) return;
  const role = resolveLotrOutfitRole(lotrChar);
  const st = getLotrRoleStyle(role);
  if (!st.cuff) return;

  const wy = side < 0 ? armWave : -armWave;
  const cutY = -ry * 0.86 + wy * 0.72;
  ctx.save();
  ctx.clip();
  const g = ctx.createLinearGradient(0, -ry * 0.40, 0, cutY);
  g.addColorStop(0, st.main);
  g.addColorStop(0.55, st.hi || st.cuff);
  g.addColorStop(1, st.cuffDark || st.cuff);
  ctx.fillStyle = g;
  ctx.fillRect(side < 0 ? -rx * 1.4 : 0, cutY, rx * 1.4, ry * 0.9);
  if (st.isMetal) {
    ctx.fillStyle = "rgba(255, 255, 255, 0.24)";
    ctx.fillRect(side < 0 ? -rx * 1.2 : rx * 0.85, cutY + 0.4, rx * 0.35, ry * 0.4);
  }
  if (st.trim) {
    ctx.strokeStyle = st.trim;
    ctx.lineWidth = st.isMetal ? 1.15 : 0.95;
    ctx.beginPath(); ctx.moveTo(side * rx * 0.62, cutY); ctx.lineTo(side * rx * 1.32, cutY); ctx.stroke();
  }
  ctx.restore();
}

// =========================================================================
// 9. BÀN PALANTÍR TRUNG ĐỊA ULTRA (BỆ ĐÁ KHẮC CỔ NGỮ · SÁCH ĐỎ WESTMARCH & NẾN/LÒ LỬA ·
//    BẢN ĐỒ TRUNG ĐỊA 3 MẶT CÓ HÀNH TRÌNH ĐỎ · QUẢ CẦU PALANTÍR / MẮT SAURON ĐẾ 3 MÓNG · GẬY GÁC GIÁ)
// =========================================================================
function drawLotrPalantirDesk(ctx, lx, ly, clock, leftSlap = 0, rightSlap = 0, isCeleb = false, lotrChar = null, showPlantedStaff = false) {
  const lp = getLotrPropPalette();
  const role = resolveLotrOutfitRole(lotrChar || getLotrCharForSlot("hunter"));
  const st = getLotrRoleStyle(role);
  const isMordor = lp.isDark || role === "sauron" || role === "witchking";
  const pulse = 0.76 + 0.24 * Math.sin(clock * 6.4);
  const slapBoost = leftSlap > 0.25 || rightSlap > 0.25 ? 1.24 : 1.0;
  const orbRgb = isMordor ? "255, 114, 34" : (st.glowRgb || lp.emberRgb);

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // 1. BỆ ĐÁ CHẠM KHẮC (Obsidian Mordor / Cẩm thạch Minas Tirith / Gỗ sồi chạm Rivendell–Shire)
  const deskG = ctx.createLinearGradient(lx - 8, ly - 5, lx + 21, ly);
  if (isMordor) {
    deskG.addColorStop(0, "#2A1B1E"); deskG.addColorStop(0.5, "#191014"); deskG.addColorStop(1, "#0B0709");
  } else if (lp.isIce) {
    deskG.addColorStop(0, "#50647A"); deskG.addColorStop(0.5, "#364659"); deskG.addColorStop(1, "#1E2938");
  } else {
    deskG.addColorStop(0, "#4B3522"); deskG.addColorStop(0.5, "#332215"); deskG.addColorStop(1, "#1D130B");
  }
  ctx.fillStyle = deskG;
  ctx.strokeStyle = isMordor ? "#0A0607" : "#18100A";
  ctx.lineWidth = 1.05;
  ctx.beginPath();
  ctx.moveTo(lx - 8.2, ly - 0.3);
  ctx.lineTo(lx - 6.4, ly - 5.4);
  ctx.lineTo(lx + 20.4, ly - 5.4);
  ctx.lineTo(lx + 21.8, ly - 0.3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Viền kim loại khắc dọc cạnh trước bệ bàn
  ctx.strokeStyle = isMordor ? "#E47024" : lp.ring;
  ctx.lineWidth = 0.78;
  ctx.beginPath(); ctx.moveTo(lx - 7.6, ly - 0.7); ctx.lineTo(lx + 21.2, ly - 0.7); ctx.stroke();

  // Khăn lót nhung màu Vương Quốc phủ giữa bàn
  ctx.fillStyle = lp.cloak;
  ctx.beginPath();
  ctx.moveTo(lx - 5.2, ly - 0.6); ctx.lineTo(lx - 3.8, ly - 5.2);
  ctx.lineTo(lx + 11.4, ly - 5.2); ctx.lineTo(lx + 12.8, ly - 0.6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = lp.ring;
  ctx.lineWidth = 0.65;
  ctx.beginPath(); ctx.moveTo(lx - 4.4, ly - 1.0); ctx.lineTo(lx + 12.0, ly - 1.0); ctx.stroke();

  // 2. SÁCH ĐỎ WESTMARCH & NẾN SÁP (hoặc LÒ THAN LỬA MORDOR) BÊN TRÁI BÀN
  ctx.save();
  ctx.translate(lx - 5.8, ly - 5.2);
  // Cuốn Sách Đỏ Westmarch bìa da đỏ thẫm nẹp khóa đồng
  ctx.fillStyle = isMordor ? "#2A1416" : "#7A1E20";
  ctx.strokeStyle = "#1A0D0A";
  ctx.lineWidth = 0.8;
  ctx.beginPath(); ctx.roundRect(-2.6, -2.2, 6.2, 2.2, 0.5); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#F4E7C8";
  ctx.fillRect(-1.8, -1.6, 4.6, 1.0);
  ctx.strokeStyle = lp.ring;
  ctx.lineWidth = 0.58;
  ctx.beginPath(); ctx.moveTo(-1.0, -2.2); ctx.lineTo(-1.0, 0); ctx.moveTo(2.0, -2.2); ctx.lineTo(2.0, 0); ctx.stroke();

  // Cây nến sáp ong / Lò lửa Mordor trên sách
  const flSway = Math.sin(clock * 12) * 0.38;
  if (isMordor) {
    ctx.fillStyle = "#1B1316";
    ctx.strokeStyle = "#5C2A18";
    ctx.lineWidth = 0.65;
    ctx.beginPath(); ctx.moveTo(-1.6, -2.2); ctx.lineTo(-2.1, -4.6); ctx.lineTo(2.7, -4.6); ctx.lineTo(2.2, -2.2); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else {
    ctx.fillStyle = "#F8ECD0";
    ctx.strokeStyle = "#6E5536";
    ctx.lineWidth = 0.55;
    ctx.fillRect(-0.5, -5.8, 1.8, 3.6); ctx.strokeRect(-0.5, -5.8, 1.8, 3.6);
  }
  const fy0 = isMordor ? -5.6 : -7.0;
  const flG = ctx.createRadialGradient(0.4, fy0, 0.2, 0.4, fy0, 4.0);
  flG.addColorStop(0, "rgba(255, 248, 196, 0.92)");
  flG.addColorStop(0.5, isMordor ? "rgba(255, 92, 24, 0.44)" : "rgba(255, 184, 62, 0.38)");
  flG.addColorStop(1, "rgba(255, 120, 24, 0)");
  ctx.fillStyle = flG;
  ctx.beginPath(); ctx.arc(0.4, fy0, 4.0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = isMordor ? "#FF5C18" : "#FFAE36";
  ctx.beginPath();
  ctx.moveTo(0.4 + flSway, fy0 - 1.6);
  ctx.quadraticCurveTo(1.5, fy0, 0.4, fy0 + 1.1);
  ctx.quadraticCurveTo(-0.7, fy0, 0.4 + flSway, fy0 - 1.6);
  ctx.fill();
  ctx.fillStyle = "#FFFEE8";
  ctx.beginPath(); ctx.arc(0.4, fy0 + 0.2, 0.48, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // 3. BẢN ĐỒ TRUNG ĐỊA (MAP OF MIDDLE-EARTH) 3 MẶT GẤP SÁNG–TỐI + DÃY NÚI SƯƠNG MÙ + ĐƯỜNG HÀNH TRÌNH ĐỎ
  const drawMapPanel = (x0, x1, yBot0, yBot1, yTop0, yTop1, fillC) => {
    ctx.fillStyle = fillC;
    ctx.strokeStyle = lp.inkSepia;
    ctx.lineWidth = 0.72;
    ctx.beginPath();
    ctx.moveTo(x0, yBot0); ctx.lineTo(x1, yBot1);
    ctx.lineTo(x1 - 0.6, yTop1); ctx.lineTo(x0 + 0.6, yTop0);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
  };
  drawMapPanel(lx - 4.0, lx + 1.0, ly - 1.4, ly - 2.0, ly - 5.2, ly - 5.8, lp.parchmentMid);
  drawMapPanel(lx + 1.0, lx + 6.4, ly - 2.0, ly - 1.4, ly - 5.8, ly - 5.2, isMordor ? "#E6D2B2" : "#FFF8E4");
  drawMapPanel(lx + 6.4, lx + 11.4, ly - 1.4, ly - 2.0, ly - 5.2, ly - 5.8, lp.parchment);

  // Nét mực vẽ Dãy Núi Sương Mù (Misty Mountains) giữa bản đồ
  ctx.strokeStyle = "rgba(88, 56, 30, 0.68)";
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  ctx.moveTo(lx + 1.6, ly - 2.6); ctx.lineTo(lx + 2.7, ly - 4.4); ctx.lineTo(lx + 3.6, ly - 2.8);
  ctx.lineTo(lx + 4.6, ly - 4.6); ctx.lineTo(lx + 5.6, ly - 2.6);
  ctx.stroke();

  // Chấm hành trình đỏ bước đi từ Shire tới Mordor theo thời gian
  for (let f = 0; f < 4; f++) {
    const fp = ((clock * 1.1) - f * 0.24) % 1;
    const normP = fp < 0 ? fp + 1 : fp;
    const fx = lx - 2.8 + normP * 12.6;
    const fy = ly - 3.3 + Math.sin(normP * Math.PI * 2) * 0.75;
    const fa = Math.sin(normP * Math.PI) * 0.92;
    if (fa > 0.12) {
      ctx.fillStyle = isMordor ? `rgba(255, 92, 24, ${fa.toFixed(2)})` : `rgba(148, 34, 24, ${fa.toFixed(2)})`;
      ctx.beginPath(); ctx.arc(fx, fy, 0.62, 0, Math.PI * 2); ctx.fill();
    }
  }

  // 4. QUẢ CẦU PALANTÍR (SEEING-STONE) ĐẾ 3 MÓNG CHẠM KHẮC + CON MẮT SAURON / SƯƠNG XOÁY + PHẢN QUANG KÍNH!
  const orbX = lx + 16.8;
  const orbY = ly - 9.4;

  // Đế 3 chân chạm khắc sắt đen (Mordor) / đồng cổ (Đồng Minh)
  const pedG = ctx.createLinearGradient(orbX - 3.8, ly - 5, orbX + 3.8, ly - 0.6);
  if (isMordor) {
    pedG.addColorStop(0, "#463842"); pedG.addColorStop(0.5, "#1E161A"); pedG.addColorStop(1, "#090608");
  } else {
    pedG.addColorStop(0, lp.ring); pedG.addColorStop(0.5, lp.goldDark); pedG.addColorStop(1, "#24190E");
  }
  ctx.fillStyle = pedG;
  ctx.strokeStyle = "#100B0C";
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(orbX - 4.0, ly - 0.8);
  ctx.quadraticCurveTo(orbX - 2.2, ly - 3.6, orbX - 2.2, ly - 4.8);
  ctx.lineTo(orbX + 2.2, ly - 4.8);
  ctx.quadraticCurveTo(orbX + 2.2, ly - 3.6, orbX + 4.0, ly - 0.8);
  ctx.closePath();
  ctx.fill(); ctx.stroke();

  // 3 móng vuốt ôm lấy đáy quả cầu Palantír
  ctx.strokeStyle = isMordor ? "#C86A28" : lp.ringHi;
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(orbX - 3.3, orbY + 2.7); ctx.quadraticCurveTo(orbX - 2.9, ly - 4.4, orbX - 1.8, ly - 4.6);
  ctx.moveTo(orbX, orbY + 3.6); ctx.lineTo(orbX, ly - 4.6);
  ctx.moveTo(orbX + 3.3, orbY + 2.7); ctx.quadraticCurveTo(orbX + 2.9, ly - 4.4, orbX + 1.8, ly - 4.6);
  ctx.stroke();

  // Ánh sáng hắt dịu từ Palantír sang mặt mèo
  const faceGlow = ctx.createLinearGradient(orbX - 4, orbY, lx - 10, orbY);
  faceGlow.addColorStop(0, `rgba(${orbRgb}, ${(0.22 * pulse * slapBoost * 0.85).toFixed(3)})`);
  faceGlow.addColorStop(1, `rgba(${orbRgb}, 0)`);
  ctx.fillStyle = faceGlow;
  ctx.beginPath();
  ctx.moveTo(orbX - 4, orbY - 5); ctx.lineTo(lx - 9, orbY - 8);
  ctx.lineTo(lx - 9, ly - 2); ctx.lineTo(orbX - 4, ly - 4);
  ctx.closePath(); ctx.fill();

  // Quầng hào quang quanh quả cầu
  const glowR = (isCeleb ? 11.2 : 8.8) * (slapBoost > 1 ? 1.08 : 1.0);
  const og = ctx.createRadialGradient(orbX, orbY, 1.0, orbX, orbY, glowR);
  og.addColorStop(0, `rgba(${orbRgb}, ${(0.48 * pulse).toFixed(3)})`);
  og.addColorStop(0.55, `rgba(${orbRgb}, ${(0.18 * pulse).toFixed(3)})`);
  og.addColorStop(1, `rgba(${orbRgb}, 0)`);
  ctx.fillStyle = og;
  ctx.beginPath(); ctx.arc(orbX, orbY, glowR, 0, Math.PI * 2); ctx.fill();

  // Khối pha lê obsidian Palantír tương phản sâu
  const ballG = ctx.createRadialGradient(orbX - 1.8, orbY - 2.0, 0.4, orbX, orbY, 5.2);
  if (isMordor) {
    ballG.addColorStop(0, "#6E2818");
    ballG.addColorStop(0.45, "#240B0A");
    ballG.addColorStop(1, "#070304");
  } else {
    ballG.addColorStop(0, "#FFFFFF");
    ballG.addColorStop(0.32, lp.isMid ? "#9CD8FF" : lp.isIce ? "#D8EEFF" : "#FFE694");
    ballG.addColorStop(0.74, lp.isMid ? "#163664" : lp.isIce ? "#26486E" : "#384E44");
    ballG.addColorStop(1, "#080D14");
  }
  ctx.fillStyle = ballG;
  ctx.strokeStyle = isMordor ? "#E47024" : lp.ring;
  ctx.lineWidth = 0.95;
  ctx.beginPath(); ctx.arc(orbX, orbY, 5.1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  if (isMordor) {
    // Con Mắt Sauron rực lửa khẽ lia nhìn bên trong Palantír!
    const lookOff = Math.sin(clock * 2.2) * 0.7;
    ctx.fillStyle = "#E84412";
    ctx.beginPath(); ctx.ellipse(orbX + lookOff * 0.4, orbY, 3.4, 2.0, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#FFE670";
    ctx.beginPath(); ctx.ellipse(orbX + lookOff * 0.6, orbY, 1.8, 1.35, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#0C0403";
    ctx.beginPath();
    ctx.moveTo(orbX + lookOff, orbY - 1.9);
    ctx.quadraticCurveTo(orbX + lookOff + 0.55, orbY, orbX + lookOff, orbY + 1.9);
    ctx.quadraticCurveTo(orbX + lookOff - 0.55, orbY, orbX + lookOff, orbY - 1.9);
    ctx.closePath(); ctx.fill();
  } else {
    // 2 lớp sương tiên tri xoáy ngược chiều bên trong Palantír
    const swA = clock * (2.4 + (slapBoost > 1 ? 1.8 : 0));
    ctx.strokeStyle = "rgba(255, 255, 255, 0.84)";
    ctx.lineWidth = 0.85;
    ctx.beginPath(); ctx.arc(orbX, orbY, 2.5, swA, swA + Math.PI * 1.1); ctx.stroke();
    ctx.strokeStyle = `rgba(${orbRgb}, 0.78)`;
    ctx.lineWidth = 0.7;
    ctx.beginPath(); ctx.arc(orbX, orbY, 1.5, -swA + 0.8, -swA + 0.8 + Math.PI * 1.0); ctx.stroke();
  }
  // Phản quang kính pha lê cong sắc nét
  ctx.strokeStyle = "rgba(255, 255, 255, 0.88)";
  ctx.lineWidth = 0.85;
  ctx.beginPath(); ctx.arc(orbX, orbY, 3.8, Math.PI * 1.12, Math.PI * 1.46); ctx.stroke();
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath(); ctx.arc(orbX - 1.8, orbY - 2.1, 0.62, 0, Math.PI * 2); ctx.fill();

  // 5. GẬY PHÁP SƯ ISTARI / CHÙY SẮT ĐEN GÁC CẠNH BÀN (KHI MÈO ĐANG GÕ 2 TAY -> 0 LỖI 3 TAY!)
  if (showPlantedStaff) {
    ctx.save();
    ctx.translate(lx - 2.6, ly - 1.0);
    ctx.rotate(0.18);
    ctx.strokeStyle = "#16100E";
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -14.2); ctx.stroke();
    ctx.strokeStyle = role === "gandalfWhite" ? "#F4F8FF" : isMordor ? "#2E2B38" : "#6E4B2E";
    ctx.lineWidth = 1.45;
    ctx.stroke();

    if (isMordor) {
      // Đầu gậy sắt 3 gai ôm đốm lửa Mordor
      ctx.strokeStyle = "#7D869B";
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(-2.2, -13.6); ctx.lineTo(-2.6, -16.8);
      ctx.moveTo(2.2, -13.6); ctx.lineTo(2.6, -16.8);
      ctx.stroke();
      _drawLotrMagicVfx(ctx, 0, -15.4, "255, 114, 34", clock, { scale: 0.72, alert: slapBoost > 1, style: "blackSpeech" });
    } else {
      // Ngạnh gỗ/bạch kim ôm tinh thể sáng Istari
      ctx.strokeStyle = role === "gandalfWhite" ? "#E8C054" : "#8A6240";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(0, -13.2); ctx.quadraticCurveTo(-2.4, -14.4, -1.5, -16.6);
      ctx.moveTo(0, -13.2); ctx.quadraticCurveTo(2.4, -14.4, 1.5, -16.6);
      ctx.stroke();
      _drawLotrMagicVfx(ctx, 0, -15.4, orbRgb, clock, {
        scale: 0.74,
        alert: slapBoost > 1,
        style: role === "gandalfWhite" ? "white" : "tengwar",
      });
    }
    ctx.restore();
  }

  // 6. HIỆU ỨNG ĂN MỪNG CHỐT KÈO
  if (isCeleb) {
    _drawLotrMagicVfx(ctx, lx + 6, ly - 15.8, orbRgb, clock, {
      scale: 0.88,
      alert: true,
      style: isMordor ? "blackSpeech" : "white",
    });
  }

  ctx.restore();
}

// =========================================================================
// ĐỢT 2 — ĐỒ HỌA ULTRA 2.5D: NHÓM SHIRE / HOBBIT (4 VAI)
// (Frodo · Bilbo · Sam · Gollum)
// - Chiếc Nhẫn Chúa 3D lòng sâu + chữ lửa Tengwar + vệt phản quang kim loại lướt động
// - Ba-lô hành lý Shire chi tiết (Lọ Galadriel cài hông Frodo · Sách Đỏ mini Bilbo · Chảo gang + Dây thừng Tiên Sam)
// - Kiếm Sting lưỡi lá Gondolin tương phản thép–xanh lam tự bừng VFX đa lớp khi có Orc/cảnh báo/vượt hạn mức
// - Mặt mèo Nori sạch sẽ (0 tóc mai 2 bên má; Gollum chỉ giữ 3 sợi tóc đỉnh đầu + mắt xanh ám ảnh 2D tracking)
// - 0 shadowBlur · 0 Math.random()
// =========================================================================

// -------------------------------------------------------------------------
// 2A. CHIẾC NHẪN CHÚA 3D (THE ONE RING — ĐỘI TRÊN ĐẦU FRODO / BILBO & RƠI XUỐNG ĐẤT)
// -------------------------------------------------------------------------
function drawNoriLotrRingShape(ctx, outlineCol, clock = 0, isDropped = false, rig = null) {
  const lp = getLotrPropPalette();
  const moveMix = rig && typeof rig.moveMix === "number" ? rig.moveMix : 0;
  const pulse = 0.74 + 0.26 * Math.sin(clock * 4.6);
  const brightBoost = lp.isDark ? 1.0 : (moveMix > 0.2 ? 0.92 : 0.74);
  const sweepPos = ((clock * 0.52) % 1) * 14 - 7;

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // 1. Quầng hào quang dịu tỏa quanh Chiếc Nhẫn
  const glowR = isDropped ? 12.0 : 10.6;
  const rg = ctx.createRadialGradient(0, -2.3, 1.2, 0, -2.3, glowR);
  rg.addColorStop(0, `rgba(${lp.emberRgb}, ${((lp.isDark ? 0.58 : 0.42) * pulse).toFixed(2)})`);
  rg.addColorStop(0.54, `rgba(${lp.emberRgb}, ${((lp.isDark ? 0.24 : 0.16) * pulse).toFixed(2)})`);
  rg.addColorStop(1, `rgba(${lp.emberRgb}, 0)`);
  ctx.fillStyle = rg;
  ctx.beginPath();
  ctx.ellipse(0, -2.3, glowR, glowR * 0.58, 0, 0, Math.PI * 2);
  ctx.fill();

  // 2. Nửa vòng sau tối sâu tạo lòng nhẫn 3D có bề dày kim loại
  ctx.strokeStyle = "#3E2408";
  ctx.lineWidth = 4.6;
  ctx.beginPath();
  ctx.ellipse(0, -2.5, 7.8, 3.15, 0, Math.PI, Math.PI * 2);
  ctx.stroke();

  const backG = ctx.createLinearGradient(-7.8, -4.5, 7.8, -1.5);
  backG.addColorStop(0, "#523108");
  backG.addColorStop(0.35, lp.goldDark || "#8A5E14");
  backG.addColorStop(0.50, "#B88424");
  backG.addColorStop(0.65, lp.goldDark || "#8A5E14");
  backG.addColorStop(1, "#523108");
  ctx.strokeStyle = backG;
  ctx.lineWidth = 2.65;
  ctx.beginPath();
  ctx.ellipse(0, -2.5, 7.8, 3.15, 0, Math.PI, Math.PI * 2);
  ctx.stroke();

  // 3. Thân vòng trước vàng rèn 3 sắc độ tương phản cao + viền bóng trên + specular sweep
  const bandG = ctx.createLinearGradient(-8.2, -5.0, 8.2, 1.8);
  bandG.addColorStop(0, "#7C4E0C");
  bandG.addColorStop(0.22, lp.ring);
  bandG.addColorStop(0.48, "#FFFDE2");
  bandG.addColorStop(0.74, lp.ring);
  bandG.addColorStop(1, "#6C4208");

  ctx.strokeStyle = "#3E2408";
  ctx.lineWidth = 5.4;
  ctx.beginPath();
  ctx.ellipse(0, -1.75, 7.9, 3.35, 0, 0, Math.PI);
  ctx.stroke();

  ctx.strokeStyle = bandG;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.ellipse(0, -1.75, 7.9, 3.35, 0, 0, Math.PI);
  ctx.stroke();

  // Mép vát phản quang lòng trong phía trên
  ctx.strokeStyle = "#FFFCE6";
  ctx.globalAlpha = 0.86;
  ctx.lineWidth = 0.82;
  ctx.beginPath();
  ctx.ellipse(0, -2.55, 6.4, 2.2, 0, 0.18 * Math.PI, 0.82 * Math.PI);
  ctx.stroke();

  // Vệt sáng kim loại lướt động dọc thân vòng trước
  const sweepA = 0.78 * Math.max(0, 1 - Math.abs(sweepPos) / 7.5);
  if (sweepA > 0.05) {
    ctx.fillStyle = "#FFFFFF";
    ctx.globalAlpha = sweepA;
    ctx.beginPath();
    ctx.ellipse(sweepPos, -0.15 + Math.cos(sweepPos * 0.2) * 1.1, 1.45, 0.65, -0.22, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // 4. Chữ Lửa Tengwar khắc rãnh sáng uốn sóng dọc mặt trước Nhẫn Chúa
  ctx.strokeStyle = lp.isDark ? "#FF5212" : "#F59418";
  ctx.lineWidth = lp.isDark ? 1.55 : 1.15;
  ctx.globalAlpha = (0.44 + 0.36 * pulse) * brightBoost;
  ctx.beginPath();
  ctx.moveTo(-5.0, -0.35); ctx.quadraticCurveTo(-3.5, 0.88, -2.1, 0.25);
  ctx.moveTo(-1.1, 0.95); ctx.quadraticCurveTo(0.1, 1.58, 1.35, 0.85);
  ctx.moveTo(2.4, 0.25); ctx.quadraticCurveTo(3.7, 0.80, 4.9, -0.30);
  ctx.stroke();

  ctx.strokeStyle = lp.isDark ? "#FFE888" : "#FFF0A8";
  ctx.lineWidth = 0.78;
  ctx.globalAlpha = (0.72 + 0.28 * pulse) * brightBoost;
  ctx.stroke();
  ctx.globalAlpha = 1;

  // 5. Sao 4 cánh sắc nét lóe ở mép trái vòng nhẫn
  const sx = -6.3, sy = -4.4;
  const sr = 2.0 + pulse * 0.65;
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.moveTo(sx, sy - sr); ctx.quadraticCurveTo(sx + sr * 0.2, sy - sr * 0.2, sx + sr, sy);
  ctx.quadraticCurveTo(sx + sr * 0.2, sy + sr * 0.2, sx, sy + sr);
  ctx.quadraticCurveTo(sx - sr * 0.2, sy + sr * 0.2, sx - sr, sy);
  ctx.quadraticCurveTo(sx - sr * 0.2, sy - sr * 0.2, sx, sy - sr);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawNoriLotrRing(ctx, rx, ry, outlineCol, clock = 0, tiltExtra = 0, rig = null) {
  if (!isLotrSurface()) return;
  const bob = Math.sin(clock * 3.1) * 0.45;
  const sway = Math.sin(clock * 2.4) * 0.035;
  ctx.save();
  ctx.translate(-0.4, -ry * 1.88 + bob);
  ctx.rotate(-0.09 + sway + tiltExtra);
  drawNoriLotrRingShape(ctx, outlineCol, clock, false, rig);
  ctx.restore();
}

// -------------------------------------------------------------------------
// 2B. SHIRE BACK PROPS (Ba-lô hành lý Frodo/Bilbo · Chảo gang & Dây thừng Tiên Sam)
// -------------------------------------------------------------------------
function _drawShireBackProp(ctx, role, rx, ry, outlineCol, clock, runDir, backShiftX, moveMix, gait, onTopBack, rig) {
  const stepBob = Math.sin(gait) * 0.55 * moveMix;
  const pSide = onTopBack ? 1 : -runDir;

  if (role === "frodo" || role === "bilbo") {
    // Ba-lô da hành lý Shire 3D: chăn cuộn buộc 2 dây da trên đỉnh, thân túi da 3 sắc độ khâu chỉ, khóa đồng
    // + Lọ Galadriel mini phát sáng (Frodo) / Cuốn Sách Đỏ Westmarch mini bìa đỏ nẹp đồng (Bilbo)!
    const isFrodo = role === "frodo";
    ctx.save();
    ctx.translate(pSide * (rx * (onTopBack ? 0.0 : 0.78)) + backShiftX * 0.58, -ry * (onTopBack ? 0.86 : 1.02) + stepBob);
    ctx.rotate(onTopBack ? 0 : pSide * (0.22 + moveMix * 0.06));
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Cuộn chăn ngủ vải len xanh-nâu buộc phía trên đỉnh ba-lô
    const bedG = ctx.createLinearGradient(-4.2, -5.8, 4.2, -2.8);
    bedG.addColorStop(0, "#A88254");
    bedG.addColorStop(0.5, "#84613A");
    bedG.addColorStop(1, "#543B20");
    ctx.fillStyle = bedG;
    ctx.strokeStyle = "#2E1C0E";
    ctx.lineWidth = 0.95;
    ctx.beginPath(); ctx.roundRect(-4.1, -5.6, 8.2, 2.9, 1.35); ctx.fill(); ctx.stroke();

    // 2 dây đai da buộc chặt chăn cuộn
    ctx.fillStyle = "#3E2412";
    ctx.fillRect(-2.4, -5.6, 0.95, 2.9);
    ctx.fillRect(1.5, -5.6, 0.95, 2.9);

    // Thân ba-lô da nâu đổ khối 3 sắc độ + nắp gập + đường chỉ khâu tay & khóa đồng sáng
    const bpG = ctx.createLinearGradient(-3.6, -2.9, 3.6, 4.6);
    bpG.addColorStop(0, "#9B683B");
    bpG.addColorStop(0.55, "#6C4422");
    bpG.addColorStop(1, "#3E2410");
    ctx.fillStyle = bpG;
    ctx.strokeStyle = "#2A180B";
    ctx.lineWidth = 0.98;
    ctx.beginPath(); ctx.roundRect(-3.6, -2.8, 7.2, 7.2, 1.6); ctx.fill(); ctx.stroke();

    // Nắp ba-lô cong có bóng đổ dưới mép nắp
    ctx.fillStyle = "rgba(20, 10, 4, 0.34)";
    ctx.beginPath(); ctx.roundRect(-3.3, -1.6, 6.6, 2.5, 0.9); ctx.fill();
    ctx.fillStyle = "#8C5B32";
    ctx.beginPath(); ctx.roundRect(-3.5, -2.8, 7.0, 3.0, 1.2); ctx.fill(); ctx.stroke();

    // Đường chỉ khâu tay sáng mảnh + khóa đồng cổ
    ctx.strokeStyle = "rgba(255, 236, 202, 0.45)";
    ctx.lineWidth = 0.58;
    ctx.setLineDash([1.3, 1.2]);
    ctx.strokeRect(-2.5, -2.0, 5.0, 5.4);
    ctx.setLineDash([]);
    ctx.fillStyle = "#F4CA58";
    ctx.strokeStyle = "#6B4A10";
    ctx.lineWidth = 0.52;
    ctx.fillRect(-1.15, -0.7, 2.3, 1.7);
    ctx.strokeRect(-1.15, -0.7, 2.3, 1.7);

    // Phụ kiện cài hông ba-lô phân biệt Frodo & Bilbo
    if (isFrodo) {
      // Lọ pha lê Galadriel mini phát ánh sao Eärendil cài gọn bên hông
      const pPulse = 0.72 + 0.28 * Math.sin(clock * 4.8);
      const gx = pSide * 3.8;
      const gy = 1.6;
      const halo = ctx.createRadialGradient(gx, gy, 0.3, gx, gy, 3.8);
      halo.addColorStop(0, `rgba(220, 248, 255, ${(0.72 * pPulse).toFixed(2)})`);
      halo.addColorStop(1, "rgba(130, 210, 255, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath(); ctx.arc(gx, gy, 3.8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#E6F8FF";
      ctx.strokeStyle = "#48749E";
      ctx.lineWidth = 0.6;
      ctx.beginPath(); ctx.ellipse(gx, gy, 1.15, 1.65, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath(); ctx.arc(gx, gy - 0.2, 0.55, 0, Math.PI * 2); ctx.fill();
    } else {
      // Bilbo: Cuốn Sách Đỏ Westmarch mini bìa đỏ đô gáy vàng cài hông ba-lô
      const bx = pSide * 3.4;
      ctx.fillStyle = "#8C2224";
      ctx.strokeStyle = "#2E100E";
      ctx.lineWidth = 0.62;
      ctx.beginPath(); ctx.roundRect(bx - 1.4, -0.4, 2.8, 3.8, 0.5); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "#F4CA58";
      ctx.lineWidth = 0.55;
      ctx.beginPath(); ctx.moveTo(bx - 0.8, 0.5); ctx.lineTo(bx + 0.8, 0.5); ctx.moveTo(bx - 0.8, 2.4); ctx.lineTo(bx + 0.8, 2.4); ctx.stroke();
    }
    ctx.restore();
    return true;
  }

  if (role === "sam") {
    // Samwise Gamgee: Chảo gang đen 3D bóng lòng chảo + tay cầm khoét lỗ + Dây thừng Tiên Lórien xám bạc bện vòng + Hộp gia vị Shire!
    ctx.save();
    ctx.translate(pSide * (rx * (onTopBack ? 0.24 : 0.86)) + backShiftX * 0.58, -ry * 1.12 + stepBob);
    ctx.rotate(pSide * (0.44 + Math.sin(clock * 4.5) * 0.05 + moveMix * 0.06));
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Tay cầm chảo gang khoét lỗ tròn & gờ bóng thép
    ctx.strokeStyle = "#101218";
    ctx.lineWidth = 2.7;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(pSide * 7.4, -6.2); ctx.stroke();
    ctx.strokeStyle = "#485060";
    ctx.lineWidth = 1.05;
    ctx.beginPath(); ctx.moveTo(pSide * 1.0, -0.8); ctx.lineTo(pSide * 6.8, -5.6); ctx.stroke();
    ctx.fillStyle = "#EEF4FA";
    ctx.beginPath(); ctx.arc(pSide * 6.5, -5.4, 0.65, 0, Math.PI * 2); ctx.fill();

    // Mặt chảo gang 3 sắc độ có gờ thành dày & phản quang lòng chảo cong
    const panG = ctx.createRadialGradient(-pSide * 2.8, 0.4, 0.5, -pSide * 1.8, 1.6, 5.8);
    panG.addColorStop(0, "#5C6578");
    panG.addColorStop(0.52, "#2A2F3A");
    panG.addColorStop(1, "#0E1015");
    ctx.fillStyle = panG;
    ctx.strokeStyle = "#0A0C10";
    ctx.lineWidth = 1.25;
    ctx.beginPath(); ctx.arc(-pSide * 1.8, 1.6, 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // Vành lòng trong chảo + vệt phản quang sáng bóng
    ctx.strokeStyle = "rgba(18, 22, 28, 0.65)";
    ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.arc(-pSide * 1.8, 1.6, 4.1, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = "rgba(228, 240, 252, 0.72)";
    ctx.lineWidth = 0.9;
    ctx.beginPath(); ctx.arc(-pSide * 2.0, 1.2, 3.3, Math.PI * 1.05, Math.PI * 1.68); ctx.stroke();

    // Cuộn dây thừng Tiên Lórien xám bạc bện 2 vòng nổi bên cạnh chảo gang
    ctx.strokeStyle = "#5B6A7A";
    ctx.lineWidth = 2.0;
    ctx.beginPath(); ctx.ellipse(pSide * 2.2, 4.0, 2.9, 1.95, pSide * -0.25, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = "#E2ECF5";
    ctx.lineWidth = 1.25;
    ctx.beginPath(); ctx.ellipse(pSide * 2.2, 4.0, 2.9, 1.95, pSide * -0.25, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = "#8C9CAD";
    ctx.lineWidth = 0.65;
    ctx.beginPath(); ctx.ellipse(pSide * 2.2, 4.0, 1.7, 1.05, pSide * -0.25, 0, Math.PI * 2); ctx.stroke();

    // Hộp gia vị Shire nhỏ bằng gỗ có khuy đồng buộc ngay cạnh dây thừng
    ctx.fillStyle = "#8A562C";
    ctx.strokeStyle = "#3A220E";
    ctx.lineWidth = 0.62;
    ctx.beginPath(); ctx.roundRect(-pSide * 4.8 - 1.3, 4.6, 2.6, 2.2, 0.45); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#F4CA58";
    ctx.fillRect(-pSide * 4.8 - 0.4, 5.3, 0.8, 0.8);
    ctx.restore();
    return true;
  }

  return false;
}

// -------------------------------------------------------------------------
// 2C. SHIRE FACE FRAMING (CHỈ 3 SỢI TÓC ĐỈNH ĐẦU GOLLUM — 0 MẢNG TÓC 2 BÊN MÁ!)
// -------------------------------------------------------------------------
function _drawShireFaceFraming(ctx, role, rx, ry, outlineCol, clock, rig) {
  if (role !== "gollum") return false;
  const lp = getLotrPropPalette();
  const faceDir = rig && typeof rig.faceDir === "number" ? rig.faceDir : 0;
  const faceShift = rig && typeof rig.faceShift === "number" ? rig.faceShift : faceDir * 3.4;
  const vx = rig && typeof rig.vx === "number" ? rig.vx : 0;
  const inertia = Math.max(-1.6, Math.min(1.6, -vx * 0.005));
  const sway = Math.sin(clock * 3.8) * 0.45 + inertia * 0.8;
  const cx0 = faceShift * 0.76;
  const crownY = -ry * 1.88;

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = lp.isDark ? "#5E5450" : "#2B2624";
  ctx.lineWidth = 0.92;
  ctx.beginPath();
  ctx.moveTo(cx0 - 2.1, crownY + 0.4);
  ctx.quadraticCurveTo(cx0 - 3.3 + sway * 0.5, crownY - 2.6, cx0 - 1.5 + sway, crownY - 3.7);
  ctx.moveTo(cx0 + 0.1, crownY + 0.2);
  ctx.quadraticCurveTo(cx0 + 0.6 + sway * 0.6, crownY - 3.3, cx0 + 2.3 + sway, crownY - 4.2);
  ctx.moveTo(cx0 + 1.9, crownY + 0.5);
  ctx.quadraticCurveTo(cx0 + 3.4 + sway * 0.4, crownY - 2.1, cx0 + 2.8 + sway * 0.7, crownY - 3.2);
  ctx.stroke();
  ctx.restore();
  return true;
}

// -------------------------------------------------------------------------
// 2D. SHIRE CREATURE EYES (MẮT TO TRÒN XANH LAM ÁM ẢNH CỦA GOLLUM — 2D TRACKING)
// -------------------------------------------------------------------------
function _drawShireCreatureEyes(ctx, role, faceDir = 0, clock = 0, lookY = 0) {
  if (role !== "gollum") return false;
  const trackX = Math.max(-0.58, Math.min(0.58, faceDir * 0.38));
  const trackY = Math.max(-0.52, Math.min(0.52, lookY * 0.28));

  ctx.save();
  [-5.8, 5.8].forEach((ex) => {
    const ey = -0.35 + trackY * 0.35;
    // Quầng mí dưới hốc hác mảnh
    ctx.strokeStyle = "rgba(52, 68, 78, 0.36)";
    ctx.lineWidth = 0.75;
    ctx.beginPath(); ctx.arc(ex, ey + 0.72, 3.05, 0.18 * Math.PI, 0.82 * Math.PI); ctx.stroke();

    // Tròng mắt to tròn trắng xanh trong
    ctx.fillStyle = "#F2FCFF";
    ctx.strokeStyle = "#32404A";
    ctx.lineWidth = 0.92;
    ctx.beginPath(); ctx.ellipse(ex, ey, 2.9, 3.05, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // Mống mắt xanh băng 3 sắc độ sâu khối
    const ig = ctx.createRadialGradient(ex + trackX, ey + trackY * 0.5, 0.3, ex + trackX, ey + trackY * 0.5, 2.0);
    ig.addColorStop(0, "#A6ECFF");
    ig.addColorStop(0.55, "#32A8E6");
    ig.addColorStop(1, "#125486");
    ctx.fillStyle = ig;
    ctx.beginPath(); ctx.arc(ex + trackX, ey + trackY * 0.5, 1.92, 0, Math.PI * 2); ctx.fill();

    // Đồng tử sâu & 2 điểm phản quang long lanh
    ctx.fillStyle = "#0B1622";
    ctx.beginPath(); ctx.arc(ex + trackX * 1.15, ey + trackY * 0.65, 1.0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.arc(ex - 0.9, ey - 0.95, 0.84, 0, Math.PI * 2);
    ctx.arc(ex + 0.82, ey + 0.88, 0.42, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
  return true;
}

// -------------------------------------------------------------------------
// 2E. SHIRE WEAPONS & MULTI-LAYER VFX (Kiếm Sting Frodo/Bilbo · Nhẫn Chúa Gollum)
// -------------------------------------------------------------------------
function _drawShireWeapon(ctx, cid, role, opts) {
  const { clock = 0, alert = false, moveMix = 0, side = 1 } = opts;

  if (cid === "frodo" || cid === "bilbo") {
    // KIẾM STING (LÒ GONDOLIN) ULTRA 2.5D:
    // Lưỡi lá thép bạc–xanh sắc cạnh, sống kiếm nổi, chuôi gỗ sồi quấn dây bạc xoắn, chắn kiếm đồng uốn lá
    // Tự bừng sáng xanh lam & VFX đa lớp khi chạy / nhảy / cảnh báo / ban đêm / VƯỢT HẠN MỨC THÁNG!
    const budgetOver = typeof isOverMonthlyBudget === "function" && isOverMonthlyBudget();
    const isBright = alert || moveMix > 0.2 || budgetOver || (typeof isDarkTheme === "function" && isDarkTheme());
    const glowA = isBright ? (0.84 + 0.16 * Math.sin(clock * 10.5)) : (0.45 + 0.22 * Math.sin(clock * 4.5));
    const len = cid === "bilbo" ? 14.4 : 17.0;
    const tipY = -3.8 - len;

    // 1. Vầng sáng mảnh ôm lưỡi khi Sting cảnh báo có Orc (gọn, không đục nền)
    if (isBright) {
      ctx.strokeStyle = `rgba(68, 212, 255, ${(glowA * 0.34).toFixed(2)})`;
      ctx.lineWidth = 6.2;
      ctx.beginPath(); ctx.moveTo(0, -3.2); ctx.lineTo(0, tipY + 0.5); ctx.stroke();
      ctx.strokeStyle = `rgba(176, 242, 255, ${(glowA * 0.60).toFixed(2)})`;
      ctx.lineWidth = 3.4;
      ctx.stroke();
    }

    // 2. Lưỡi kiếm hình chiếc lá Gondolin 2 mặt sáng–tối sắc cạnh
    const blG = ctx.createLinearGradient(-2.1, tipY, 2.1, -3.2);
    blG.addColorStop(0, "#FFFFFF");
    blG.addColorStop(0.42, isBright ? "#C4F2FF" : "#DCEEF8");
    blG.addColorStop(1, isBright ? "#3EBDF2" : "#7AA2C0");
    ctx.fillStyle = blG;
    ctx.strokeStyle = isBright ? "#1A8CC8" : "#3A546E";
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(0, tipY);
    ctx.quadraticCurveTo(2.2, -3.2 - len * 0.48, 1.25, -3.2);
    ctx.lineTo(-1.25, -3.2);
    ctx.quadraticCurveTo(-2.2, -3.2 - len * 0.48, 0, tipY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Sống kiếm trắng sáng ở giữa + vệt bóng lướt kim loại
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 0.72;
    ctx.beginPath(); ctx.moveTo(0, -3.6); ctx.lineTo(0, tipY + 1.2); ctx.stroke();
    const swY = -4.2 - ((clock * 0.9) % 1) * (len - 2.0);
    ctx.fillStyle = "rgba(255, 255, 255, 0.86)";
    ctx.beginPath(); ctx.ellipse(0.35, swY, 0.55, 1.5, 0, 0, Math.PI * 2); ctx.fill();

    // 3. VFX đa lớp ở mũi kiếm Sting khi bừng sáng
    if (isBright) {
      _drawLotrMagicVfx(ctx, 0, tipY - 0.6, "94, 224, 255", clock, {
        scale: 0.72,
        alert: true,
        style: "tengwar",
      });
    }

    // 4. Chắn kiếm đồng uốn cong hình lá + Chuôi gỗ sồi quấn dây bạc xoắn + Chuôi nạm đá
    ctx.fillStyle = "#5E381A";
    ctx.strokeStyle = "#2A1608";
    ctx.lineWidth = 0.65;
    ctx.fillRect(-1.1, -2.8, 2.2, 4.9);
    ctx.strokeRect(-1.1, -2.8, 2.2, 4.9);
    ctx.strokeStyle = "#E4F0FA";
    ctx.lineWidth = 0.58;
    ctx.beginPath();
    ctx.moveTo(-1.0, -1.7); ctx.lineTo(1.0, -0.9);
    ctx.moveTo(-1.0, 0.0); ctx.lineTo(1.0, 0.8);
    ctx.stroke();

    const gdG = ctx.createLinearGradient(-3.9, -3.8, 3.9, -1.6);
    gdG.addColorStop(0, "#FFF0A6");
    gdG.addColorStop(0.5, "#E8BE54");
    gdG.addColorStop(1, "#8A5E14");
    ctx.fillStyle = gdG;
    ctx.strokeStyle = "#5C3C0E";
    ctx.lineWidth = 0.68;
    ctx.beginPath();
    ctx.moveTo(-3.9, -3.8);
    ctx.quadraticCurveTo(0, -2.2, 3.9, -3.8);
    ctx.lineTo(3.4, -2.4);
    ctx.quadraticCurveTo(0, -1.35, -3.4, -2.4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    return true;
  }

  if (cid === "gollum") {
    // Gollum ôm chặt Chiếc Nhẫn Chúa 3D mini tỏa vòng Chữ Lửa xoay ám ảnh ("My Precious!")
    const lp = getLotrPropPalette();
    _drawLotrMagicVfx(ctx, 0, -4.6, lp.emberRgb, clock, {
      scale: alert ? 0.84 : 0.66,
      alert,
      style: lp.isDark ? "blackSpeech" : "tengwar",
    });

    ctx.strokeStyle = "#54320A";
    ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.arc(0, -4.6, 3.15, 0, Math.PI * 2); ctx.stroke();
    const rg = ctx.createLinearGradient(-3.2, -7.8, 3.2, -1.4);
    rg.addColorStop(0, "#FFFCE0");
    rg.addColorStop(0.45, lp.ring);
    rg.addColorStop(1, "#8E5C12");
    ctx.strokeStyle = rg;
    ctx.lineWidth = 1.95;
    ctx.stroke();
    ctx.strokeStyle = lp.isDark ? "#FF5E16" : "#FFF2A4";
    ctx.lineWidth = 0.78;
    ctx.beginPath(); ctx.arc(0, -4.6, 3.15, 0.2, Math.PI * 1.15); ctx.stroke();
    return true;
  }

  return false;
}

// =========================================================================
// ĐỢT 3 — ĐỒ HỌA ULTRA 2.5D: NHÓM ĐỒNG MINH (4 VAI)
// (Aragorn · Legolas · Gandalf Xám · Gandalf Trắng)
// - Dẹp hoàn toàn tóc mai 2 bên má của Legolas -> mặt mèo Nori tròn trơn sạch sẽ
// - Vương miện cánh chim biển Gondor 3D (Aragorn) · Vòng lá Tiên Sindar bạc (Legolas)
// - Mũ nỉ 3D tách mặt trên/dưới tự gập ngược gió (Gandalf Xám) · Hào quang Valinor 2 lớp (Gandalf Trắng)
// - Râu Gandalf đa lớp siêu mượt ôm đường cong mồm ω · Vũ khí + VFX đa lớp sắc nét
// - 0 shadowBlur · 0 Math.random()
// =========================================================================

// -------------------------------------------------------------------------
// 3A. ALLIES BACK PROPS (Ống tên Rivendell 3D Legolas · Vỏ kiếm Andúril Aragorn)
// -------------------------------------------------------------------------
function _drawAlliesBackProp(ctx, role, rx, ry, outlineCol, clock, runDir, backShiftX, moveMix, gait, onTopBack, rig) {
  const stepBob = Math.sin(gait) * 0.55 * moveMix;
  const pSide = onTopBack ? 1 : -runDir;

  if (role === "legolas") {
    // Ống tên da Rivendell 3D chạm viền bạc + 3 mũi tên lông thiên nga trắng tỉa sợi & vệt gió mảnh!
    ctx.save();
    ctx.translate(pSide * (rx * (onTopBack ? 0.36 : 0.72)) + backShiftX * 0.58, -ry * 1.44 + stepBob);
    ctx.rotate(pSide * (onTopBack ? 0.52 : 0.42 + moveMix * 0.08));
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    const qg = ctx.createLinearGradient(-2.8, -3.8, 2.8, 7.2);
    qg.addColorStop(0, "#8E6238");
    qg.addColorStop(0.50, "#5F3D20");
    qg.addColorStop(1, "#321D0E");
    ctx.fillStyle = qg;
    ctx.strokeStyle = "#24140A";
    ctx.lineWidth = 1.02;
    ctx.beginPath(); ctx.roundRect(-2.6, -3.5, 5.2, 10.8, 1.4); ctx.fill(); ctx.stroke();

    // 2 đai bạc chạm khắc lá Tiên ôm miệng & thân ống tên
    const sG = ctx.createLinearGradient(-2.6, 0, 2.6, 0);
    sG.addColorStop(0, "#9BB6D0"); sG.addColorStop(0.5, "#FFFFFF"); sG.addColorStop(1, "#84A2C0");
    ctx.fillStyle = sG;
    ctx.fillRect(-2.6, -3.4, 5.2, 1.5);
    ctx.fillRect(-2.3, 1.6, 4.6, 1.0);
    ctx.strokeStyle = "rgba(52, 82, 114, 0.55)";
    ctx.lineWidth = 0.55;
    ctx.strokeRect(-2.6, -3.4, 5.2, 1.5);

    // 3 mũi tên gỗ Mallorn gắn lông vũ trắng viền xanh băng tỉa sắc nét
    [-1.5, 0, 1.5].forEach((ox, idx) => {
      const h = idx === 1 ? -9.5 : -8.0;
      ctx.strokeStyle = "#A47B46";
      ctx.lineWidth = 0.85;
      ctx.beginPath(); ctx.moveTo(ox, -3.4); ctx.lineTo(ox, h + 0.8); ctx.stroke();

      ctx.fillStyle = "#FAFDFE";
      ctx.strokeStyle = "#487098";
      ctx.lineWidth = 0.62;
      ctx.beginPath();
      ctx.moveTo(ox, h);
      ctx.lineTo(ox + 1.35, h + 1.9);
      ctx.lineTo(ox + 1.0, h + 3.8);
      ctx.lineTo(ox, h + 2.8);
      ctx.lineTo(ox - 1.0, h + 3.8);
      ctx.lineTo(ox - 1.35, h + 1.9);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Đuôi tên nạm bạc nhỏ
      ctx.fillStyle = "#8ED0FF";
      ctx.beginPath(); ctx.arc(ox, h + 0.5, 0.35, 0, Math.PI * 2); ctx.fill();
    });
    ctx.restore();
    return true;
  }

  if (role === "aragorn") {
    // Vỏ kiếm Andúril bọc da đen Gondor nẹp thép bạc 3 sắc độ đeo chéo sau lưng!
    ctx.save();
    ctx.translate(pSide * (rx * (onTopBack ? 0.24 : 0.76)) + backShiftX * 0.58, -ry * 1.22 + stepBob);
    ctx.rotate(pSide * 0.56);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    const scG = ctx.createLinearGradient(-1.6, -6, 1.6, 6);
    scG.addColorStop(0, "#344458"); scG.addColorStop(0.5, "#1B2430"); scG.addColorStop(1, "#0E131B");
    ctx.fillStyle = scG;
    ctx.strokeStyle = "#0B1016";
    ctx.lineWidth = 0.98;
    ctx.beginPath(); ctx.roundRect(-1.6, -6.0, 3.2, 11.8, 1.1); ctx.fill(); ctx.stroke();

    // Khâu miệng & mũi bọc bạc sáng bóng khắc họa tiết Gondor
    const mG = ctx.createLinearGradient(-1.6, 0, 1.6, 0);
    mG.addColorStop(0, "#9AB4CE"); mG.addColorStop(0.5, "#FFFFFF"); mG.addColorStop(1, "#7E9BB8");
    ctx.fillStyle = mG;
    ctx.fillRect(-1.6, -6.0, 3.2, 1.8);
    ctx.fillRect(-1.5, -0.6, 3.0, 0.9);
    ctx.fillRect(-1.6, 4.0, 3.2, 1.8);
    ctx.restore();
    return true;
  }

  return false;
}

// -------------------------------------------------------------------------
// 3B. ALLIES HEADGEAR (Aragorn · Legolas · Gandalf Xám 3D · Gandalf Trắng)
// -------------------------------------------------------------------------
function _drawAlliesHeadgear(ctx, role, outlineCol, clock, isDropped, rig) {
  const faceDir = isDropped ? 0 : ((rig && typeof rig.faceDir === "number") ? rig.faceDir : 0);

  if (role === "aragorn") {
    // Vương miện cánh chim biển Vua Elessar (Crown of Gondor) Ultra 3D:
    // Khung bạc Mithril 3 sắc độ tương phản cao, khắc từng rãnh lông cánh chim biển, Ngọc Lục Bảo Elessar cắt giác & 2 sao bạc!
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    if (!isDropped) {
      ctx.fillStyle = "rgba(10, 18, 30, 0.28)";
      ctx.beginPath(); ctx.ellipse(-faceDir * 0.55, 1.4, 7.8, 1.55, 0, 0, Math.PI * 2); ctx.fill();
    }
    const skew = faceDir * 1.4;
    const lScale = 1 + faceDir * 0.12;
    const rScale = 1 - faceDir * 0.12;

    const crG = ctx.createLinearGradient(-10.0, -8.4, 10.0, 1.8);
    crG.addColorStop(0, "#7C9AB8");
    crG.addColorStop(0.26, "#F8FCFF");
    crG.addColorStop(0.50, "#C4DAF0");
    crG.addColorStop(0.74, "#FFFFFF");
    crG.addColorStop(1, "#6C8AA8");
    ctx.fillStyle = crG;
    ctx.strokeStyle = "#18283B";
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(-7.2 * lScale, 0.8);
    ctx.lineTo(-10.4 * lScale, -6.6);
    ctx.lineTo(-5.0 * lScale, -3.2);
    ctx.lineTo(-3.4 * lScale + skew * 0.3, -5.8);
    ctx.lineTo(-1.8 + skew * 0.5, -3.4);
    ctx.lineTo(skew * 0.7, -8.5);
    ctx.lineTo(1.8 + skew * 0.5, -3.4);
    ctx.lineTo(3.4 * rScale + skew * 0.3, -5.8);
    ctx.lineTo(5.0 * rScale, -3.2);
    ctx.lineTo(10.4 * rScale, -6.6);
    ctx.lineTo(7.2 * rScale, 0.8);
    ctx.quadraticCurveTo(skew * 0.3, 2.1, -7.2 * lScale, 0.8);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Đường khắc rãnh lông cánh chim biển 2 bên + gờ đế vương miện
    ctx.strokeStyle = "rgba(62, 92, 126, 0.68)";
    ctx.lineWidth = 0.65;
    ctx.beginPath();
    ctx.moveTo(-6.2 * lScale, -1.1); ctx.lineTo(-9.2 * lScale, -4.6);
    ctx.moveTo(-5.6 * lScale, -0.2); ctx.lineTo(-8.0 * lScale, -2.5);
    ctx.moveTo(6.2 * rScale, -1.1); ctx.lineTo(9.2 * rScale, -4.6);
    ctx.moveTo(5.6 * rScale, -0.2); ctx.lineTo(8.0 * rScale, -2.5);
    ctx.moveTo(-6.5 * lScale, 0.0); ctx.quadraticCurveTo(skew * 0.3, 1.1, 6.5 * rScale, 0.0);
    ctx.stroke();

    // Viên Ngọc Lục Bảo Elessar cắt giác hình thoi trung tâm + phản quang trắng sắc nét + 2 sao bạc 2 bên
    const gx = skew * 0.5;
    const gemG = ctx.createLinearGradient(gx - 1.6, -4.8, gx + 1.6, -0.8);
    gemG.addColorStop(0, "#B8FFE0");
    gemG.addColorStop(0.45, "#2AD684");
    gemG.addColorStop(1, "#0E623A");
    ctx.fillStyle = gemG;
    ctx.strokeStyle = "#103E28";
    ctx.lineWidth = 0.65;
    ctx.beginPath();
    ctx.moveTo(gx, -4.7); ctx.lineTo(gx + 1.55, -2.7); ctx.lineTo(gx, -0.7); ctx.lineTo(gx - 1.55, -2.7);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.arc(gx - 0.38, -3.2, 0.42, 0, Math.PI * 2);
    ctx.arc(-3.7 * lScale + skew * 0.3, -1.6, 0.65, 0, Math.PI * 2);
    ctx.arc(3.7 * rScale + skew * 0.3, -1.6, 0.65, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return true;
  }

  if (role === "legolas") {
    // Vòng lá Tiên Sindar bạc–ánh trăng thanh mảnh chạm gân lá & sao Eärendil trên trán (0 tóc mai chĩa má!)
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const skew = faceDir * 1.1;
    const pulse = 0.78 + 0.22 * Math.sin(clock * 4.4);

    // Dây vòng bạc mảnh 2 lớp
    ctx.strokeStyle = "#2E4E70";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-8.4, 0.7); ctx.quadraticCurveTo(skew, -2.5, 8.4, 0.7);
    ctx.stroke();
    const bG = ctx.createLinearGradient(-8.4, 0, 8.4, 0);
    bG.addColorStop(0, "#A8C8E6"); bG.addColorStop(0.5, "#FFFFFF"); bG.addColorStop(1, "#A8C8E6");
    ctx.strokeStyle = bG;
    ctx.lineWidth = 1.3;
    ctx.stroke();

    // 4 chiếc lá Tiên bạc chạm gân mảnh đối xứng 2 bên ôm sát đường cong vòng bạc
    [-5.6, -2.7, 2.7, 5.6].forEach((lx) => {
      const s = lx < 0 ? -1 : 1;
      const ly = Math.abs(lx) > 4.0 ? -0.28 : -0.78;
      ctx.save();
      ctx.translate(lx + skew * 0.45, ly);
      ctx.rotate(s * 0.36);
      const lg = ctx.createLinearGradient(-2, 0, 2, 0);
      lg.addColorStop(0, "#C4E2FA"); lg.addColorStop(0.5, "#FFFFFF"); lg.addColorStop(1, "#9CC2E4");
      ctx.fillStyle = lg;
      ctx.strokeStyle = "#3E6288";
      ctx.lineWidth = 0.68;
      ctx.beginPath(); ctx.ellipse(0, 0, 2.1, 0.95, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "#78AED8";
      ctx.lineWidth = 0.48;
      ctx.beginPath(); ctx.moveTo(-1.3, 0); ctx.lineTo(1.3, 0); ctx.stroke();
      ctx.restore();
    });

    // Ngôi sao Eärendil 4 cánh sắc nét ở chính tâm vòng lá
    const sx = skew * 0.6, sy = -2.3;
    const sr = 2.6 + pulse * 0.65;
    const hg = ctx.createRadialGradient(sx, sy, 0.3, sx, sy, 4.8);
    hg.addColorStop(0, `rgba(216, 246, 255, ${(0.72 * pulse).toFixed(2)})`);
    hg.addColorStop(1, "rgba(130, 206, 255, 0)");
    ctx.fillStyle = hg;
    ctx.beginPath(); ctx.arc(sx, sy, 4.8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.moveTo(sx, sy - sr); ctx.quadraticCurveTo(sx + sr * 0.2, sy - sr * 0.2, sx + sr, sy);
    ctx.quadraticCurveTo(sx + sr * 0.2, sy + sr * 0.2, sx, sy + sr);
    ctx.quadraticCurveTo(sx - sr * 0.2, sy + sr * 0.2, sx - sr, sy);
    ctx.quadraticCurveTo(sx - sr * 0.2, sy - sr * 0.2, sx, sy - sr);
    ctx.closePath(); ctx.fill();
    ctx.restore();
    return true;
  }

  if (role === "gandalf") {
    // Mũ nhọn vải nỉ Gandalf Xám ULTRA 3D:
    // Vành mũ nỉ rộng có mặt dưới tối & mặt trên sáng kèm highlight, chóp mũ đối xứng chuẩn via ctx.scale(dirSign, 1)
    // không bao giờ tự cắt khuyết khi quay phải (bend < 0), băng mũ & cổ ngữ Cirth 'G' đứng thẳng tự nhiên!
    const skew = faceDir * 1.3;
    const bend = isDropped ? 1 : (Math.abs(faceDir) > 0.08 ? -Math.sign(faceDir) * Math.min(1, 0.55 + Math.abs(faceDir) * 0.60) : 1);
    const dirSign = bend < 0 ? -1 : 1;
    const bMag = Math.max(0.65, Math.min(1.0, Math.abs(bend)));

    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Bóng đổ tiếp xúc AO lên trán mèo
    if (!isDropped) {
      ctx.fillStyle = "rgba(16, 22, 32, 0.30)";
      ctx.beginPath(); ctx.ellipse(0, 1.5, 9.6, 2.05, 0, 0, Math.PI * 2); ctx.fill();
    }

    // Mặt dưới vành mũ tối sâu tạo độ dày 3D
    ctx.fillStyle = "#1E2530";
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.ellipse(0, 1.05, 10.2, 2.6, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // Mặt trên vành mũ có ánh sáng đỉnh (rim highlight)
    const brimG = ctx.createLinearGradient(-10.2, -1.6, 10.2, 2.4);
    brimG.addColorStop(0, "#8B9AB0");
    brimG.addColorStop(0.45, "#5A677A");
    brimG.addColorStop(1, "#2D3542");
    ctx.fillStyle = brimG;
    ctx.beginPath();
    ctx.ellipse(0, 0.45, 10.0, 2.35, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "rgba(232, 242, 255, 0.36)";
    ctx.lineWidth = 0.68;
    ctx.beginPath();
    ctx.ellipse(0, 0.45, 9.2, 1.85, 0, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();

    // Chóp mũ vải nỉ mềm uốn gập chuẩn xác cho cả hai hướng via dirSign
    ctx.save();
    ctx.scale(dirSign, 1);

    const coneG = ctx.createLinearGradient(-5.8, -10.8, 6.2, 0.4);
    coneG.addColorStop(0, "#94A4BA");
    coneG.addColorStop(0.46, "#5C697C");
    coneG.addColorStop(1, "#2A3240");
    ctx.fillStyle = coneG;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(-6.0, 0.3);
    ctx.quadraticCurveTo(-3.6, -6.6, 1.8 * bMag, -10.8);
    ctx.quadraticCurveTo(5.6 * bMag, -10.9, 6.5 * bMag, -7.6);
    ctx.quadraticCurveTo(4.6 * bMag, -6.4, 3.8 * bMag, -4.4);
    ctx.quadraticCurveTo(5.0, -1.6, 6.0, 0.3);
    ctx.quadraticCurveTo(0, 1.25, -6.0, 0.3);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // 2 nếp gấp vải nỉ sâu + đường ánh sáng sống mũ bạc-xanh dịu
    ctx.strokeStyle = "rgba(20, 26, 36, 0.56)";
    ctx.lineWidth = 0.88;
    ctx.beginPath();
    ctx.moveTo(-2.4, -4.4); ctx.quadraticCurveTo(0.8 * bMag, -3.2, 3.4 * bMag, -4.3);
    ctx.moveTo(-0.5, -7.1); ctx.quadraticCurveTo(2.0 * bMag, -6.3, 4.4 * bMag, -7.1);
    ctx.stroke();

    ctx.strokeStyle = "rgba(216, 234, 255, 0.42)";
    ctx.lineWidth = 0.72;
    ctx.beginPath();
    ctx.moveTo(-4.6, -1.4); ctx.quadraticCurveTo(-2.5, -6.0, 1.3 * bMag, -9.8);
    ctx.stroke();

    ctx.restore(); // end scale(dirSign, 1)

    // Băng ruy-băng bạc xám + ký tự cổ ngữ G (Cirth Rune) đứng thẳng, phát sáng nhẹ theo skew * 0.35
    ctx.fillStyle = "#3E4A5C";
    ctx.strokeStyle = "#B8CAE0";
    ctx.lineWidth = 0.82;
    ctx.beginPath();
    ctx.moveTo(-5.5, -0.35); ctx.quadraticCurveTo(0, 0.85, 5.5, -0.35);
    ctx.lineTo(5.0, -2.15); ctx.quadraticCurveTo(0, -1.05, -5.0, -2.15);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    const gx = skew * 0.35;
    ctx.strokeStyle = "rgba(182, 226, 255, 0.45)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(gx - 0.6, -1.7); ctx.lineTo(gx - 0.6, -0.2);
    ctx.moveTo(gx - 0.6, -1.4); ctx.lineTo(gx + 0.8, -0.7);
    ctx.stroke();
    ctx.strokeStyle = "#F0F8FF";
    ctx.lineWidth = 0.75;
    ctx.stroke();

    ctx.restore();
    return true;
  }

  if (role === "gandalfWhite") {
    // Gandalf Áo Trắng: Vòng hào quang Valinor 2 lớp (Laurelin vàng + Telperion bạc) kèm 2 sao 4 cánh quay quỹ đạo!
    const pulse = 0.76 + 0.24 * Math.sin(clock * 4.5);
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    const hg = ctx.createRadialGradient(0, -3.0, 1.2, 0, -3.0, 10.6);
    hg.addColorStop(0, `rgba(255, 252, 232, ${(0.52 * pulse).toFixed(2)})`);
    hg.addColorStop(0.54, `rgba(188, 228, 255, ${(0.28 * pulse).toFixed(2)})`);
    hg.addColorStop(1, "rgba(188, 228, 255, 0)");
    ctx.fillStyle = hg;
    ctx.beginPath(); ctx.ellipse(0, -3.0, 10.6, 4.8, 0, 0, Math.PI * 2); ctx.fill();

    // Vòng ngoài vàng Laurelin & vòng lõi trắng bạc Telperion
    ctx.strokeStyle = `rgba(248, 214, 118, ${(0.70 * pulse).toFixed(2)})`;
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.ellipse(0, -3.0, 7.6, 2.2, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = `rgba(252, 254, 255, ${(0.98 * pulse).toFixed(2)})`;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // 2 sao 4 cánh sắc nét quay ngược chiều trên quỹ đạo vòng hào quang
    const a1 = clock * 1.45;
    [0, Math.PI].forEach((off, idx) => {
      const sx = Math.cos(a1 + off) * 7.4;
      const sy = -3.0 + Math.sin(a1 + off) * 2.15;
      const sr = (idx === 0 ? 2.2 : 1.75) * (0.85 + 0.15 * pulse);
      ctx.fillStyle = idx === 0 ? "#FFFFFF" : "#FFF6CC";
      ctx.beginPath();
      ctx.moveTo(sx, sy - sr); ctx.quadraticCurveTo(sx + sr * 0.2, sy - sr * 0.2, sx + sr, sy);
      ctx.quadraticCurveTo(sx + sr * 0.2, sy + sr * 0.2, sx, sy + sr);
      ctx.quadraticCurveTo(sx - sr * 0.2, sy + sr * 0.2, sx - sr, sy);
      ctx.quadraticCurveTo(sx - sr * 0.2, sy - sr * 0.2, sx, sy - sr);
      ctx.closePath(); ctx.fill();
    });
    ctx.restore();
    return true;
  }

  return false;
}

// -------------------------------------------------------------------------
// 3C. ALLIES BEARD (RÂU GANDALF XÁM / TRẮNG ĐA LỚP SIÊU MƯỢT ÔM MỒM ω)
// -------------------------------------------------------------------------
function _drawAlliesBeard(ctx, role, pal, outlineCol, opts = null) {
  if (role !== "gandalf" && role !== "gandalfWhite") return false;
  const isWhite = role === "gandalfWhite";
  const clock = (opts && opts.clock) || 0;
  const vx = (opts && opts.vx) || 0;
  const isBellyUp = Boolean(opts && opts.isBellyUp);
  const my = typeof (opts && opts.mouthY) === "number" ? opts.mouthY : (isBellyUp ? 0.6 : 0.8);
  const wTop = typeof (opts && opts.spread) === "number" ? opts.spread : (isBellyUp ? 2.9 : 3.05);
  const baseLen = isWhite ? 7.4 : 6.4;
  const len = my > 1.3 ? baseLen - 0.7 : baseLen;
  const sway = Math.sin(clock * 4.2) * 0.42 + Math.max(-1.5, Math.min(1.5, -vx * 0.005));
  const tipX = sway * (isBellyUp ? 0.45 : 0.85);
  const tipY = my + len;

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // 1. Lớp râu bóng dưới tạo chiều sâu 2 tầng
  ctx.fillStyle = isWhite ? "#C4D6EC" : "#8B98AC";
  ctx.beginPath();
  ctx.moveTo(-wTop * 0.92, my + 0.7);
  ctx.bezierCurveTo(-wTop - 0.65, my + 2.4, -wTop * 0.80 + sway * 0.38, my + len * 0.74, tipX, tipY + 0.55);
  ctx.bezierCurveTo(wTop * 0.80 + sway * 0.38, my + len * 0.74, wTop + 0.65, my + 2.4, wTop * 0.92, my + 0.7);
  ctx.closePath();
  ctx.fill();

  // 2. Lớp râu chính 3 sắc độ mượt mà — mép trên ôm khít đường cong ω của mồm mèo (không vẽ viền đen trên miệng!)
  const bG = ctx.createLinearGradient(0, my, 0, tipY);
  bG.addColorStop(0, isWhite ? "#FFFFFF" : "#E4ECF5");
  bG.addColorStop(0.52, isWhite ? "#EBF3FC" : "#BDC8D6");
  bG.addColorStop(1, isWhite ? "#C6D8EE" : "#909EB2");

  ctx.fillStyle = bG;
  ctx.beginPath();
  ctx.moveTo(-wTop, my);
  ctx.quadraticCurveTo(-wTop * 0.5, my + 2.0, 0, my + 0.3);
  ctx.quadraticCurveTo(wTop * 0.5, my + 2.0, wTop, my);
  ctx.bezierCurveTo(wTop + 0.85, my + 1.95, wTop * 0.88 + sway * 0.38, my + len * 0.64, tipX, tipY);
  ctx.bezierCurveTo(-wTop * 0.88 + sway * 0.38, my + len * 0.64, -wTop - 0.85, my + 1.95, -wTop, my);
  ctx.closePath();
  ctx.fill();

  // Viền ngoài mảnh ở 2 cạnh dưới & chóp râu
  ctx.strokeStyle = outlineCol;
  ctx.lineWidth = 0.88;
  ctx.beginPath();
  ctx.moveTo(wTop, my);
  ctx.bezierCurveTo(wTop + 0.85, my + 1.95, wTop * 0.88 + sway * 0.38, my + len * 0.64, tipX, tipY);
  ctx.bezierCurveTo(-wTop * 0.88 + sway * 0.38, my + len * 0.64, -wTop - 0.85, my + 1.95, -wTop, my);
  ctx.stroke();

  // Mép cong ω trên cùng tô tông bạc/xám dịu tách khối nhẹ trên cả mèo trắng
  ctx.strokeStyle = isWhite ? "#9EB4CE" : "#6D7B8E";
  ctx.lineWidth = 0.75;
  ctx.beginPath();
  ctx.moveTo(-wTop, my);
  ctx.quadraticCurveTo(-wTop * 0.5, my + 2.0, 0, my + 0.3);
  ctx.quadraticCurveTo(wTop * 0.5, my + 2.0, wTop, my);
  ctx.stroke();

  // 3. Chia lọn sợi râu mượt & highlight trắng giữa chòm râu
  ctx.strokeStyle = isWhite ? "rgba(136, 164, 196, 0.52)" : "rgba(58, 68, 82, 0.48)";
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  ctx.moveTo(-1.45, my + 2.3); ctx.quadraticCurveTo(-1.1 + sway * 0.2, my + len * 0.62, -0.45 + sway * 0.5, tipY - 1.1);
  ctx.moveTo(1.45, my + 2.3); ctx.quadraticCurveTo(1.1 + sway * 0.2, my + len * 0.62, 0.45 + sway * 0.5, tipY - 1.1);
  ctx.stroke();

  ctx.strokeStyle = "rgba(255, 255, 255, 0.80)";
  ctx.lineWidth = 0.55;
  ctx.beginPath();
  ctx.moveTo(-0.35, my + 1.6); ctx.quadraticCurveTo(sway * 0.22, my + len * 0.55, tipX * 0.72, tipY - 1.4);
  ctx.stroke();

  ctx.restore();
  return true;
}

// -------------------------------------------------------------------------
// 3D. ALLIES WEAPONS & MULTI-LAYER VFX (Andúril · Cung Mallorn · Gậy Istari & Nhẫn Narya)
// -------------------------------------------------------------------------
function _drawAlliesWeapon(ctx, cid, role, opts) {
  const { clock = 0, alert = false, moveMix = 0, side = 1 } = opts;

  if (cid === "aragorn") {
    // KIẾM ANDÚRIL — NGỌN LỬA PHƯƠNG TÂY ULTRA 2.5D:
    // Lưỡi thép 2 mặt sáng–tối sắc cạnh, rãnh máu (fuller) khắc sâu, vệt bóng lướt kim loại + ánh Narsil ở mũi kiếm,
    // chắn kiếm bạc chạm vát, chuôi da đen bọc chỉ & bầu chuôi bạc Gondor!
    const gleam = 0.68 + 0.32 * Math.sin(clock * 5.2);
    const sweepY = -4.5 - ((clock * 0.78) % 1) * 16.5;

    // Quầng ánh sáng mảnh dọc lưỡi Andúril
    ctx.strokeStyle = `rgba(210, 236, 255, ${(0.36 * gleam).toFixed(2)})`;
    ctx.lineWidth = 4.6;
    ctx.beginPath(); ctx.moveTo(0, -3.4); ctx.lineTo(0, -21.8); ctx.stroke();

    // Lưỡi thép 2 mặt tương phản (trái sáng trắng, phải xám thép lạnh)
    const swG = ctx.createLinearGradient(-1.8, -22, 1.8, -3.4);
    swG.addColorStop(0, "#FFFFFF");
    swG.addColorStop(0.46, "#E8F4FE");
    swG.addColorStop(0.52, "#BDD2E6");
    swG.addColorStop(1, "#7A98B6");
    ctx.fillStyle = swG;
    ctx.strokeStyle = "#3E5874";
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(0, -23.0);
    ctx.lineTo(1.7, -18.8);
    ctx.lineTo(1.38, -3.4);
    ctx.lineTo(-1.38, -3.4);
    ctx.lineTo(-1.7, -18.8);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Rãnh máu (fuller) giữa lưỡi & vệt sáng Narsil lướt dọc sống kiếm
    ctx.strokeStyle = "rgba(62, 90, 122, 0.65)";
    ctx.lineWidth = 0.62;
    ctx.beginPath(); ctx.moveTo(0, -4.4); ctx.lineTo(0, -17.0); ctx.stroke();
    ctx.strokeStyle = `rgba(255, 220, 152, ${(0.82 * gleam).toFixed(2)})`;
    ctx.lineWidth = 0.78;
    ctx.beginPath(); ctx.moveTo(0.45, sweepY - 2.6); ctx.lineTo(0.45, sweepY + 2.6); ctx.stroke();

    if (alert) {
      _drawLotrMagicVfx(ctx, 0, -23.4, "214, 238, 255", clock, { scale: 0.68, alert: true, style: "white" });
    }

    // Chắn kiếm bạc Gondor vát cạnh + chuôi bọc da đen quấn chỉ + bầu chuôi bạc rỗng tâm
    const gdG = ctx.createLinearGradient(-5.4, -4.4, 5.4, -2.4);
    gdG.addColorStop(0, "#9EB8D2"); gdG.addColorStop(0.5, "#FFFFFF"); gdG.addColorStop(1, "#829EBC");
    ctx.fillStyle = gdG;
    ctx.strokeStyle = "#3C5672";
    ctx.lineWidth = 0.72;
    ctx.beginPath(); ctx.roundRect(-5.3, -4.3, 10.6, 1.8, 0.7); ctx.fill(); ctx.stroke();

    ctx.fillStyle = "#221D22";
    ctx.fillRect(-1.1, -2.5, 2.2, 5.1);
    ctx.strokeStyle = "#C6DCF0";
    ctx.lineWidth = 0.55;
    ctx.beginPath();
    ctx.moveTo(-1.0, -1.2); ctx.lineTo(1.0, -0.6);
    ctx.moveTo(-1.0, 0.5); ctx.lineTo(1.0, 1.1);
    ctx.stroke();

    ctx.strokeStyle = "#E8F4FC";
    ctx.lineWidth = 1.15;
    ctx.beginPath(); ctx.arc(0, 3.7, 1.5, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#32D888";
    ctx.beginPath(); ctx.arc(0, 3.7, 0.6, 0, Math.PI * 2); ctx.fill();
    return true;
  }

  if (cid === "legolas") {
    // CUNG PHẢN KHÚC GỖ MALLORN (GALADHRIM BOW) ULTRA 2.5D:
    // Cánh cung uốn cong chạm khắc vàng–nâu, đầu cánh bọc bạc, dây bạc căng động,
    // mũi tên chạm lông thiên nga trắng & mũi thép sáng kèm vệt gió Tiên khi chạy/cảnh báo!
    const s = side >= 0 ? 1 : -1;
    const drawPull = Math.sin(clock * 3.8) * 0.52 + (alert ? 0.65 : 0);

    // Thân cung gỗ Mallorn 2 sắc độ sáng–tối
    ctx.strokeStyle = "#5E3E14";
    ctx.lineWidth = 2.85;
    ctx.beginPath();
    ctx.moveTo(s * 3.6, -15.6);
    ctx.bezierCurveTo(s * 9.9, -12.8, s * 11.4, -8.8, s * 8.4, -5.5);
    ctx.bezierCurveTo(s * 11.4, -2.2, s * 9.9, 1.8, s * 3.6, 4.6);
    ctx.stroke();

    const bowG = ctx.createLinearGradient(0, -15.6, 0, 4.6);
    bowG.addColorStop(0, "#F6D47A");
    bowG.addColorStop(0.5, "#D4A042");
    bowG.addColorStop(1, "#F6D47A");
    ctx.strokeStyle = bowG;
    ctx.lineWidth = 1.55;
    ctx.stroke();

    // 2 đầu cánh cung bọc bạc chạm lá
    ctx.strokeStyle = "#EDF7FF";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(s * 3.6, -15.6); ctx.lineTo(s * 5.3, -14.5);
    ctx.moveTo(s * 3.6, 4.6); ctx.lineTo(s * 5.3, 3.5);
    ctx.stroke();

    // Dây cung bạc căng động
    ctx.strokeStyle = "rgba(232, 248, 255, 0.90)";
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(s * 3.6, -15.4);
    ctx.lineTo(s * (2.2 - drawPull), -5.5);
    ctx.lineTo(s * 3.6, 4.4);
    ctx.stroke();

    // Mũi tên gỗ chạm lông trắng & mũi thép nhọn phát ánh xanh Tiên nhẹ
    const tipX = s * (14.4 - drawPull);
    ctx.strokeStyle = "#B88C52";
    ctx.lineWidth = 0.98;
    ctx.beginPath();
    ctx.moveTo(s * (0.7 - drawPull), -5.5);
    ctx.lineTo(s * (12.8 - drawPull), -5.5);
    ctx.stroke();

    ctx.fillStyle = "#F4FAFF";
    ctx.strokeStyle = "#3E6288";
    ctx.lineWidth = 0.55;
    ctx.beginPath();
    ctx.moveTo(tipX, -5.5);
    ctx.lineTo(s * (11.7 - drawPull), -6.8);
    ctx.lineTo(s * (12.2 - drawPull), -5.5);
    ctx.lineTo(s * (11.7 - drawPull), -4.2);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Lông đuôi mũi tên trắng
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(s * (1.4 - drawPull), -5.5); ctx.lineTo(s * (-0.1 - drawPull), -6.9);
    ctx.moveTo(s * (1.4 - drawPull), -5.5); ctx.lineTo(s * (-0.1 - drawPull), -4.1);
    ctx.stroke();

    if (alert || moveMix > 0.25) {
      _drawLotrMagicVfx(ctx, tipX, -5.5, "162, 232, 255", clock, { scale: 0.62, alert: true, style: "tengwar" });
    }
    return true;
  }

  if (cid === "gandalf" || cid === "gandalfWhite") {
    // GẬY PHÁP SƯ ISTARI ULTRA 2.5D + NHẪN LỬA NARYA SÁT BÀN TAY + VFX ĐA LỚP SẮC NÉT!
    const lp = getLotrPropPalette();
    const isW = cid === "gandalfWhite";
    const isRiv = !isW && lp.isMid;

    if (isW) {
      // Gậy Bạch Kim Valinor chạm khắc 3 cánh sen ôm lõi ánh sáng trắng rực rỡ
      ctx.strokeStyle = "#6F88A6";
      ctx.lineWidth = 2.9;
      ctx.beginPath(); ctx.moveTo(0, 5.4); ctx.lineTo(0, -16.8); ctx.stroke();
      ctx.strokeStyle = "#F8FCFF";
      ctx.lineWidth = 1.85;
      ctx.stroke();
      // Khâu vòng vàng Valinor dưới đài sen
      ctx.strokeStyle = "#ECC052";
      ctx.lineWidth = 1.25;
      ctx.beginPath(); ctx.moveTo(-1.3, -15.4); ctx.lineTo(1.3, -15.4); ctx.stroke();

      // Đài sen 3 cánh bạch kim ôm lõi ánh sáng
      ctx.strokeStyle = "#DCEBFA";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, -15.8); ctx.quadraticCurveTo(-3.6, -17.6, -2.6, -21.5);
      ctx.moveTo(0, -15.8); ctx.quadraticCurveTo(3.6, -17.6, 2.6, -21.5);
      ctx.moveTo(0, -15.8); ctx.lineTo(0, -22.0);
      ctx.stroke();

      _drawLotrMagicVfx(ctx, 0, -19.5, "255, 246, 206", clock, {
        scale: alert ? 1.04 : 0.86,
        alert: true,
        style: "white",
      });
    } else {
      // Gậy gỗ sồi xoắn Gandalf Xám chạc 2 nhánh ôm viên pha lê cắt giác đa diện!
      ctx.strokeStyle = isRiv ? "#2E4058" : "#3E2614";
      ctx.lineWidth = 3.0;
      ctx.beginPath();
      ctx.moveTo(0, 5.4);
      ctx.bezierCurveTo(-1.1, -1.2, 1.2, -8.5, -0.3, -15.6);
      ctx.stroke();
      ctx.strokeStyle = isRiv ? "#6282A4" : "#8C623B";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // 2 nhánh chạc gỗ ôm viên pha lê cắt giác
      ctx.strokeStyle = isRiv ? "#466282" : "#6D492A";
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(-0.3, -15.6); ctx.quadraticCurveTo(-3.4, -17.5, -2.0, -21.4);
      ctx.moveTo(-0.3, -15.6); ctx.quadraticCurveTo(3.2, -17.8, 2.2, -21.0);
      ctx.stroke();

      // Viên pha lê cắt giác đa diện bên trong chạc gậy
      const crG = ctx.createLinearGradient(-1.9, -21.4, 1.9, -16.8);
      crG.addColorStop(0, "#FFFFFF");
      crG.addColorStop(0.5, isRiv ? "#BAE6FF" : "#FFF2B2");
      crG.addColorStop(1, isRiv ? "#5A9ED8" : "#C89228");
      ctx.fillStyle = crG;
      ctx.strokeStyle = isRiv ? "#3A6EA0" : "#8A5E18";
      ctx.lineWidth = 0.72;
      ctx.beginPath();
      ctx.moveTo(0, -21.5); ctx.lineTo(1.9, -19.1); ctx.lineTo(0, -16.8); ctx.lineTo(-1.9, -19.1);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      _drawLotrMagicVfx(ctx, 0, -19.2, isRiv ? "158, 222, 255" : "255, 224, 128", clock, {
        scale: alert ? 0.96 : 0.78,
        alert,
        style: "tengwar",
      });
    }

    // Dấu ấn Nhẫn Lửa Narya (viên hồng ngọc viền vàng) lấp lánh ngay sát bàn tay cầm gậy!
    ctx.fillStyle = "#E83446";
    ctx.strokeStyle = "#FFD668";
    ctx.lineWidth = 0.68;
    ctx.beginPath(); ctx.arc(side * 1.15, -1.6, 1.08, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#FFC4CC";
    ctx.beginPath(); ctx.arc(side * 1.15 - 0.3, -1.9, 0.35, 0, Math.PI * 2); ctx.fill();
    return true;
  }

  return false;
}

// =========================================================================
// ĐỢT 4 — ĐỒ HỌA ULTRA 2.5D: NHÓM MORDOR / HẮC ÁM + BỘ DISPATCHER 11 VAI LOTR
// (Witch-king · Sauron Chùy Chiến · Sauron Găng Tay Nhẫn · Balrog)
// - Dẹp hoàn toàn 2 mảng mũ trùm 2 bên má Witch-king -> mặt mèo tròn sạch sẽ
// - Đôi cánh khói bóng tối & gân lửa 2 lớp + sừng cong khắc khía + bờm lửa 4 tầng (Balrog)
// - Mũ giáp 6 gai thép Barad-dûr (Sauron) · Vương miện sắt hở lòng 5 gai (Witch-king)
// - Mắt lửa 2D tracking sắc khối (Witch-king · Sauron khe dọc · Balrog lõi vàng lửa)
// - Kiếm lửa 4 tầng (Witch-king) · Chùy 6 cánh lõi nhiệt & Găng tay Nhẫn Chúa (Sauron) · Roi lửa 2 nhánh (Balrog)
// - 0 shadowBlur · 0 Math.random()
// =========================================================================

// -------------------------------------------------------------------------
// 4A. MORDOR BACK PROPS (Đôi cánh khói-lửa Balrog · Khói hắc ám & tàn lửa Witch-king/Sauron)
// -------------------------------------------------------------------------
function _drawMordorBackProp(ctx, role, rx, ry, outlineCol, clock, runDir, backShiftX, moveMix, gait, onTopBack, rig) {
  const faceDir = rig && typeof rig.faceDir === "number" ? rig.faceDir : 0;
  const isSleeping = Boolean(rig && rig.isSleeping);
  const isPetting = Boolean(rig && rig.isPetting);
  const isAlert = Boolean(rig && rig.isAlert);

  if (role === "balrog" && !onTopBack) {
    // Đôi cánh khói bóng tối & khung xương lửa 2 lớp: nhịp vỗ sinh học theo trạng thái (êm dịu khi ngủ/vuốt, vỗ mạnh khi chạy/vồ!)
    const calm = isSleeping || isPetting;
    const flapFreq = calm ? 2.4 : (isAlert || moveMix > 0.2 ? 12.5 : 6.4);
    const flapAmp = calm ? 0.05 : (isAlert || moveMix > 0.2 ? 0.26 : 0.14);
    const flap = Math.sin(clock * flapFreq) * flapAmp;
    const glow = calm ? 0.42 : (0.74 + 0.26 * Math.sin(clock * 10.5));
    const wingScale = isSleeping ? 0.74 : 1.0;

    [-1, 1].forEach((side) => {
      const perspW = 1 - side * faceDir * 0.14;
      ctx.save();
      ctx.translate(side * (rx * 0.60) + backShiftX * 0.45, -ry * (isSleeping ? 0.92 : 1.12));
      ctx.rotate(side * ((calm ? 0.42 : 0.20) + flap));
      ctx.scale(wingScale * perspW, wingScale);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      // Quầng khói bóng tối gọn ở rìa cánh
      const wg = ctx.createRadialGradient(side * 8.4, 0.5, 1.4, side * 8.8, 0.5, 12.2);
      wg.addColorStop(0, "rgba(18, 7, 7, 0.92)");
      wg.addColorStop(0.64, "rgba(52, 16, 10, 0.48)");
      wg.addColorStop(1, "rgba(52, 16, 10, 0)");
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.ellipse(side * 8.4, 0.6, 11.4, 8.2, side * -0.12, 0, Math.PI * 2);
      ctx.fill();

      // Màng cánh bóng tối xé rãnh góc cạnh có chuyển sắc than–dung nham
      const mG = ctx.createLinearGradient(0, -6, side * 16.8, 6);
      mG.addColorStop(0, "#1E0B09");
      mG.addColorStop(0.55, "#0D0607");
      mG.addColorStop(1, "#060304");
      ctx.fillStyle = mG;
      ctx.strokeStyle = calm ? "#B84A16" : "#FF7C22";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(side * 6.8, -6.5);
      ctx.quadraticCurveTo(side * 12.6, -8.4, side * 17.0, -1.5);
      ctx.quadraticCurveTo(side * 11.8, 0.9, side * 13.0, 5.6);
      ctx.quadraticCurveTo(side * 8.2, 3.0, side * 7.8, 8.2);
      ctx.quadraticCurveTo(side * 4.0, 4.4, 0, 5.0);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      // Khung xương cánh & gân lửa rực 2 lớp dọc 3 nan cánh
      ctx.strokeStyle = `rgba(255, 134, 34, ${(0.84 * glow).toFixed(2)})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(side * 0.9, 0.4); ctx.lineTo(side * 6.8, -5.8); ctx.lineTo(side * 15.2, -1.6);
      ctx.moveTo(side * 6.8, -5.8); ctx.lineTo(side * 11.8, 4.7);
      ctx.moveTo(side * 6.8, -5.8); ctx.lineTo(side * 7.2, 6.8);
      ctx.stroke();
      ctx.strokeStyle = `rgba(255, 240, 148, ${(0.88 * glow).toFixed(2)})`;
      ctx.lineWidth = 0.58;
      ctx.stroke();
      ctx.restore();
    });
    return true;
  }

  if ((role === "sauron" || role === "witchking") && !onTopBack) {
    // 2 làn hắc khí + tàn lửa bay chéo ngược hướng chạy phía sau lưng (sắc nét, không mờ bệt!)
    const trailDir = -runDir;
    ctx.save();
    ctx.lineCap = "round";
    for (let k = 0; k < 2; k++) {
      const side = k === 0 ? -1 : 1;
      const pr = ((clock * 0.92) + k * 0.5) % 1;
      const al = Math.sin(pr * Math.PI);
      if (al < 0.08) continue;
      const x0 = side * (rx * 0.86) + backShiftX * 0.45;
      const y0 = -ry * 0.52;
      const x1 = x0 + (side * 3.4 + trailDir * (2.8 + moveMix * 5.6)) * pr;
      const y1 = y0 - 7.8 * pr;

      ctx.strokeStyle = `rgba(14, 9, 12, ${(al * 0.78).toFixed(2)})`;
      ctx.lineWidth = 2.0 - pr * 0.8;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(x0 + side * 2.0, (y0 + y1) * 0.5, x1, y1);
      ctx.stroke();

      ctx.strokeStyle = role === "sauron"
        ? `rgba(255, 134, 38, ${(al * 0.62).toFixed(2)})`
        : `rgba(232, 96, 34, ${(al * 0.56).toFixed(2)})`;
      ctx.lineWidth = 0.68;
      ctx.stroke();

      // Hạt tàn lửa bay tách ở đầu làn khói
      ctx.fillStyle = `rgba(255, 224, 118, ${(al * 0.92).toFixed(2)})`;
      ctx.beginPath(); ctx.arc(x1, y1 - 0.8, 0.85 - pr * 0.3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    return true;
  }

  return false;
}

// -------------------------------------------------------------------------
// 4B. MORDOR HEADGEAR (Mũ giáp 6 gai Sauron · Vương miện sắt hở 5 gai Witch-king · Bờm lửa & Sừng Balrog)
// -------------------------------------------------------------------------
function _drawMordorHeadgear(ctx, role, outlineCol, clock, isDropped, rig) {
  const faceDir = isDropped ? 0 : ((rig && typeof rig.faceDir === "number") ? rig.faceDir : 0);
  const isSleeping = Boolean(rig && rig.isSleeping);
  const isPetting = Boolean(rig && rig.isPetting);
  const moveMix = rig && typeof rig.moveMix === "number" ? rig.moveMix : 0;
  const isAlert = Boolean(rig && rig.isAlert);

  if (role === "sauron") {
    // SAURON GIÁP ĐEN: Mũ giáp thép Barad-dûr 6 mũi gai thẳng đứng 3 sắc độ tương phản kim loại cao + khe lửa dung nham!
    const pulse = isSleeping || isPetting ? 0.42 : (0.74 + 0.26 * Math.sin(clock * 5.8));
    const skew = faceDir * 1.3;
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    if (!isDropped) {
      ctx.fillStyle = "rgba(8, 4, 6, 0.36)";
      ctx.beginPath(); ctx.ellipse(0, 1.5, 8.2, 1.7, 0, 0, Math.PI * 2); ctx.fill();
    }

    const sh = ctx.createRadialGradient(skew * 0.4, -2.5, 1.0, skew * 0.4, -2.5, 10.6);
    sh.addColorStop(0, `rgba(255, 112, 30, ${(0.44 * pulse).toFixed(2)})`);
    sh.addColorStop(1, "rgba(255, 80, 18, 0)");
    ctx.fillStyle = sh;
    ctx.beginPath(); ctx.ellipse(skew * 0.4, -2.5, 10.6, 5.8, 0, 0, Math.PI * 2); ctx.fill();

    const helmG = ctx.createLinearGradient(-8.6, -11.0, 8.6, 1.6);
    helmG.addColorStop(0, "#100E14");
    helmG.addColorStop(0.28, "#3C4050");
    helmG.addColorStop(0.50, "#6E768E");
    helmG.addColorStop(0.76, "#282834");
    helmG.addColorStop(1, "#0B090E");
    ctx.fillStyle = helmG;
    ctx.strokeStyle = "#060508";
    ctx.lineWidth = 1.08;
    ctx.beginPath();
    ctx.moveTo(-7.8, 1.2);
    ctx.lineTo(-8.5 + skew * 0.3, -5.9);
    ctx.lineTo(-5.8 + skew * 0.3, -2.2);
    ctx.lineTo(-4.8 + skew * 0.5, -9.0);
    ctx.lineTo(-2.5 + skew * 0.5, -3.2);
    ctx.lineTo(-1.5 + skew * 0.7, -11.2);
    ctx.lineTo(skew * 0.7, -4.4);
    ctx.lineTo(1.5 + skew * 0.7, -11.2);
    ctx.lineTo(2.5 + skew * 0.5, -3.2);
    ctx.lineTo(4.8 + skew * 0.5, -9.0);
    ctx.lineTo(5.8 + skew * 0.3, -2.2);
    ctx.lineTo(8.5 + skew * 0.3, -5.9);
    ctx.lineTo(7.8, 1.2);
    ctx.quadraticCurveTo(skew * 0.3, 2.4, -7.8, 1.2);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Sống phản quang thép sắc cạnh dọc 4 gai chính
    ctx.strokeStyle = "rgba(218, 228, 248, 0.76)";
    ctx.lineWidth = 0.68;
    ctx.beginPath();
    ctx.moveTo(-4.8 + skew * 0.5, -8.5); ctx.lineTo(-4.2 + skew * 0.3, -1.6);
    ctx.moveTo(-1.5 + skew * 0.7, -10.6); ctx.lineTo(-1.2 + skew * 0.4, -1.2);
    ctx.moveTo(1.5 + skew * 0.7, -10.6); ctx.lineTo(1.2 + skew * 0.4, -1.2);
    ctx.moveTo(4.8 + skew * 0.5, -8.5); ctx.lineTo(4.2 + skew * 0.3, -1.6);
    ctx.stroke();

    // Mạch dung nham nóng dọc gờ trán + viên lửa sáng trung tâm
    ctx.strokeStyle = `rgba(255, 128, 38, ${(0.92 * pulse).toFixed(2)})`;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(-3.6 + skew * 0.3, 0.25); ctx.quadraticCurveTo(skew * 0.4, 1.25, 3.6 + skew * 0.3, 0.25);
    ctx.stroke();
    ctx.fillStyle = "#FFEA84";
    ctx.beginPath(); ctx.arc(skew * 0.4, -1.5, 0.95, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    return true;
  }

  if (role === "witchking") {
    // WITCH-KING OF ANGMAR: Vương miện sắt rèn hở lòng 5 mũi gai dài sắc nhọn + vành sau 3D + viền lửa cam!
    const pulse = isSleeping || isPetting ? 0.42 : (0.72 + 0.28 * Math.sin(clock * 7.0));
    const skew = faceDir * 1.3;
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Vành sau tối tạo dáng vương miện hở lòng 3D
    ctx.strokeStyle = "#161116";
    ctx.lineWidth = 1.55;
    ctx.beginPath(); ctx.ellipse(0, 0.25, 7.6, 1.65, 0, Math.PI, Math.PI * 2); ctx.stroke();

    const wg = ctx.createRadialGradient(skew * 0.4, -3.0, 0.8, skew * 0.4, -3.0, 9.0);
    wg.addColorStop(0, `rgba(255, 112, 30, ${(0.48 * pulse).toFixed(2)})`);
    wg.addColorStop(1, "rgba(255, 76, 16, 0)");
    ctx.fillStyle = wg;
    ctx.beginPath(); ctx.arc(skew * 0.4, -3.0, 9.0, 0, Math.PI * 2); ctx.fill();

    const wkG = ctx.createLinearGradient(-9.2, -11.0, 9.2, 2.0);
    wkG.addColorStop(0, "#141218");
    wkG.addColorStop(0.32, "#464B5C");
    wkG.addColorStop(0.54, "#6C748A");
    wkG.addColorStop(0.80, "#24222A");
    wkG.addColorStop(1, "#100E14");
    ctx.fillStyle = wkG;
    ctx.strokeStyle = "#E87C26";
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(-8.2, 1.0);
    ctx.lineTo(-9.7 + skew * 0.3, -6.0);
    ctx.lineTo(-5.2 + skew * 0.3, -1.8);
    ctx.lineTo(-3.6 + skew * 0.5, -9.0);
    ctx.lineTo(-1.2 + skew * 0.5, -2.4);
    ctx.lineTo(skew * 0.7, -11.2);
    ctx.lineTo(1.2 + skew * 0.5, -2.4);
    ctx.lineTo(3.6 + skew * 0.5, -9.0);
    ctx.lineTo(5.2 + skew * 0.3, -1.8);
    ctx.lineTo(9.7 + skew * 0.3, -6.0);
    ctx.lineTo(8.2, 1.0);
    ctx.quadraticCurveTo(skew * 0.3, 2.2, -8.2, 1.0);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Đường sống thép sáng trên 3 gai giữa + mắt lửa nhỏ ở tâm đế vương miện
    ctx.strokeStyle = "rgba(228, 236, 250, 0.76)";
    ctx.lineWidth = 0.68;
    ctx.beginPath();
    ctx.moveTo(skew * 0.7, -10.6); ctx.lineTo(skew * 0.4, -1.4);
    ctx.moveTo(-3.6 + skew * 0.5, -8.5); ctx.lineTo(-3.2 + skew * 0.3, -1.2);
    ctx.moveTo(3.6 + skew * 0.5, -8.5); ctx.lineTo(3.2 + skew * 0.3, -1.2);
    ctx.stroke();

    ctx.fillStyle = "#FF7022";
    ctx.beginPath(); ctx.arc(skew * 0.4, -1.2, 1.25, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#FFF09A";
    ctx.beginPath(); ctx.arc(skew * 0.4, -1.2, 0.55, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    return true;
  }

  if (role === "balrog") {
    // BALROG OF MORGOTH: Bờm lửa 4 tầng nhiệt độ biến thiên theo trạng thái + cặp sừng đen cong khắc vân khía & rãnh nóng!
    const calm = isSleeping || isPetting;
    const intensity = calm ? 0.54 : (isAlert || moveMix > 0.2 ? 1.24 : 1.0);
    const f1 = Math.sin(clock * (calm ? 5.5 : 14)) * (calm ? 0.45 : 1.15);
    const f2 = Math.cos(clock * (calm ? 6.8 : 17)) * (calm ? 0.4 : 0.95);
    const skew = faceDir * 1.1;

    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    const mg = ctx.createRadialGradient(skew * 0.3, -3.8, 1.0, skew * 0.3, -3.8, 11.2 * intensity);
    mg.addColorStop(0, `rgba(255, 172, 48, ${(0.56 * Math.min(1.1, intensity)).toFixed(2)})`);
    mg.addColorStop(0.55, `rgba(232, 62, 14, ${(0.28 * Math.min(1.1, intensity)).toFixed(2)})`);
    mg.addColorStop(1, "rgba(232, 62, 14, 0)");
    ctx.fillStyle = mg;
    ctx.beginPath(); ctx.arc(skew * 0.3, -3.8, 11.2 * intensity, 0, Math.PI * 2); ctx.fill();

    // Tầng 1: Đỏ sẫm ngoài
    ctx.fillStyle = calm ? "#8C220C" : "#D93812";
    ctx.beginPath();
    ctx.moveTo(-6.2, 1.0);
    ctx.quadraticCurveTo(-5.0, (-8.4 * intensity) - f1, -1.6 + skew * 0.3, -3.4);
    ctx.quadraticCurveTo(0.8 + skew * 0.4, (-11.2 * intensity) + f2, 3.6 + skew * 0.2, -3.0);
    ctx.quadraticCurveTo(6.6, (-7.8 * intensity) - f1 * 0.6, 6.2, 1.0);
    ctx.closePath();
    ctx.fill();

    // Tầng 2: Cam rực
    ctx.fillStyle = calm ? "#D85814" : "#FF861E";
    ctx.beginPath();
    ctx.moveTo(-4.6, 0.8);
    ctx.quadraticCurveTo(-3.2, (-6.2 * intensity) - f2 * 0.8, -0.6 + skew * 0.3, -2.4);
    ctx.quadraticCurveTo(1.0 + skew * 0.3, (-8.5 * intensity) + f1 * 0.8, 3.0, -2.2);
    ctx.quadraticCurveTo(4.8, (-5.6 * intensity), 4.6, 0.8);
    ctx.closePath();
    ctx.fill();

    // Tầng 3 & 4: Vàng sáng + lõi trắng ngà + tàn lửa bay lên
    ctx.fillStyle = calm ? "#FFB848" : "#FFF29C";
    ctx.beginPath();
    ctx.ellipse(0.3 + skew * 0.3, -2.1 - f1 * 0.25, 2.3, 2.75 * Math.min(1.1, intensity), 0, 0, Math.PI * 2);
    ctx.fill();
    if (!calm) {
      ctx.fillStyle = "#FFFDF2";
      ctx.beginPath(); ctx.arc(0.3 + skew * 0.3, -1.6, 1.08, 0, Math.PI * 2); ctx.fill();
      for (let e = 0; e < 2; e++) {
        const ep = ((clock * 1.45) + e * 0.5) % 1;
        ctx.fillStyle = `rgba(255, 224, 110, ${(Math.sin(ep * Math.PI) * 0.92).toFixed(2)})`;
        ctx.beginPath(); ctx.arc(Math.sin(clock * 6 + e * 2.4) * 2.8, -8.5 * intensity - ep * 4.4, 0.82, 0, Math.PI * 2); ctx.fill();
      }
    }

    // Cặp sừng đen cong khắc vân khía 3D & viền rực nóng
    [-1, 1].forEach((side) => {
      const hSc = 1 - side * faceDir * 0.12;
      const hornG = ctx.createLinearGradient(side * 4, -7.5, side * 12.8, 2);
      hornG.addColorStop(0, "#382420");
      hornG.addColorStop(0.52, "#1A1110");
      hornG.addColorStop(1, "#090606");
      ctx.fillStyle = hornG;
      ctx.strokeStyle = calm ? "#C45A1C" : "#FF882A";
      ctx.lineWidth = 1.08;
      ctx.beginPath();
      ctx.moveTo(side * 4.2 * hSc, 0.6);
      ctx.quadraticCurveTo(side * 12.6 * hSc, -8.6, side * 13.2 * hSc, 0.8);
      ctx.quadraticCurveTo(side * 9.8 * hSc, -2.8, side * 6.8 * hSc, 1.5);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      // 3 đường vân khía khắc nổi dọc sống sừng
      ctx.strokeStyle = "rgba(255, 178, 92, 0.55)";
      ctx.lineWidth = 0.62;
      ctx.beginPath();
      ctx.moveTo(side * 6.8 * hSc, -2.6); ctx.lineTo(side * 7.8 * hSc, -1.0);
      ctx.moveTo(side * 9.1 * hSc, -3.5); ctx.lineTo(side * 9.9 * hSc, -1.7);
      ctx.moveTo(side * 11.0 * hSc, -3.2); ctx.lineTo(side * 11.6 * hSc, -1.5);
      ctx.stroke();
    });
    ctx.restore();
    return true;
  }

  return false;
}

// -------------------------------------------------------------------------
// 4C. MORDOR CREATURE EYES (Witch-king · Sauron khe dọc · Balrog lõi lửa — 2D TRACKING)
// -------------------------------------------------------------------------
function _drawMordorCreatureEyes(ctx, role, faceDir = 0, clock = 0, lookY = 0) {
  if (role !== "witchking" && role !== "sauron" && role !== "balrog") return false;
  const trackX = Math.max(-0.58, Math.min(0.58, faceDir * 0.38));
  const trackY = Math.max(-0.52, Math.min(0.52, lookY * 0.28));

  ctx.save();
  if (role === "witchking") {
    const pulse = 0.76 + 0.24 * Math.sin(clock * 7.8);
    [-5.8, 5.8].forEach((ex) => {
      const ey = -0.25 + trackY * 0.5;
      ctx.fillStyle = "rgba(12, 7, 9, 0.96)";
      ctx.beginPath(); ctx.ellipse(ex, ey, 2.65, 2.45, 0, 0, Math.PI * 2); ctx.fill();

      const og = ctx.createRadialGradient(ex, ey, 0.3, ex, ey, 3.8);
      og.addColorStop(0, `rgba(255, 118, 34, ${(0.68 * pulse).toFixed(2)})`);
      og.addColorStop(1, "rgba(255, 72, 18, 0)");
      ctx.fillStyle = og;
      ctx.beginPath(); ctx.arc(ex, ey, 3.8, 0, Math.PI * 2); ctx.fill();

      ctx.strokeStyle = `rgba(255, 198, 96, ${(0.78 * pulse).toFixed(2)})`;
      ctx.lineWidth = 0.78;
      ctx.beginPath(); ctx.moveTo(ex - 2.65, ey); ctx.lineTo(ex + 2.65, ey); ctx.stroke();

      ctx.fillStyle = "#FFF0A2";
      ctx.beginPath(); ctx.ellipse(ex + trackX, ey + trackY * 0.35, 1.38, 0.85, 0, 0, Math.PI * 2); ctx.fill();
    });
    ctx.restore();
    return true;
  }

  if (role === "sauron") {
    const pulse = 0.78 + 0.22 * Math.sin(clock * 6.5);
    [-5.8, 5.8].forEach((ex) => {
      const ey = -0.25 + trackY * 0.45;
      const sg = ctx.createRadialGradient(ex, ey, 0.4, ex, ey, 3.9);
      sg.addColorStop(0, `rgba(255, 134, 30, ${(0.60 * pulse).toFixed(2)})`);
      sg.addColorStop(1, "rgba(218, 48, 14, 0)");
      ctx.fillStyle = sg;
      ctx.beginPath(); ctx.arc(ex, ey, 3.9, 0, Math.PI * 2); ctx.fill();

      const irG = ctx.createRadialGradient(ex + trackX * 0.3, ey + trackY * 0.2, 0.3, ex, ey, 2.35);
      irG.addColorStop(0, "#FFE26E");
      irG.addColorStop(0.55, "#EA4C14");
      irG.addColorStop(1, "#7A140A");
      ctx.fillStyle = irG;
      ctx.strokeStyle = "#180806";
      ctx.lineWidth = 0.85;
      ctx.beginPath(); ctx.ellipse(ex, ey, 2.35, 2.35, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      // Đồng tử khe đứng Con Mắt Sauron sắc lạnh
      ctx.fillStyle = "#080303";
      ctx.beginPath();
      ctx.moveTo(ex + trackX, ey - 1.72);
      ctx.quadraticCurveTo(ex + trackX + 0.58, ey, ex + trackX, ey + 1.72);
      ctx.quadraticCurveTo(ex + trackX - 0.58, ey, ex + trackX, ey - 1.72);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "rgba(255, 250, 212, 0.82)";
      ctx.beginPath(); ctx.arc(ex - 0.72, ey - 0.82, 0.45, 0, Math.PI * 2); ctx.fill();
    });
    ctx.restore();
    return true;
  }

  if (role === "balrog") {
    const pulse = 0.74 + 0.26 * Math.sin(clock * 12.2);
    [-5.8, 5.8].forEach((ex) => {
      const ey = -0.25 + trackY * 0.45;
      const bg = ctx.createRadialGradient(ex, ey, 0.4, ex, ey, 4.1);
      bg.addColorStop(0, `rgba(255, 152, 36, ${(0.64 * pulse).toFixed(2)})`);
      bg.addColorStop(0.55, `rgba(232, 64, 16, ${(0.34 * pulse).toFixed(2)})`);
      bg.addColorStop(1, "rgba(232, 64, 16, 0)");
      ctx.fillStyle = bg;
      ctx.beginPath(); ctx.arc(ex, ey, 4.1, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = "#200B08";
      ctx.beginPath(); ctx.ellipse(ex, ey, 2.55, 2.45, 0, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = "#FF801E";
      ctx.beginPath(); ctx.ellipse(ex + trackX * 0.4, ey + trackY * 0.3, 1.88, 1.58, 0, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = "#FFF7B2";
      ctx.beginPath(); ctx.ellipse(ex + trackX * 0.7, ey + trackY * 0.45, 1.08, 0.86, 0, 0, Math.PI * 2); ctx.fill();
    });
    ctx.restore();
    return true;
  }

  ctx.restore();
  return false;
}

// -------------------------------------------------------------------------
// 4D. MORDOR WEAPONS & MULTI-LAYER VFX (Kiếm lửa Witch-king · Chùy 6 cánh & Găng tay Nhẫn Sauron · Roi lửa Balrog)
// -------------------------------------------------------------------------
function _drawMordorWeapon(ctx, cid, role, opts) {
  const { clock = 0, alert = false, side = 1 } = opts;

  if (cid === "witchking") {
    // KIẾM LỬA SẮT ĐEN WITCH-KING ULTRA 2.5D:
    // Lưỡi thép đen răng nanh bốc ngọn lửa 4 tầng động + chắn kiếm gai nhọn + VFX ngọn lửa sắc nét ở mũi!
    const fPulse = 0.76 + 0.24 * Math.sin(clock * 13.5);
    const flick = Math.sin(clock * 19) * 1.25;
    const len = 19.0;

    ctx.strokeStyle = `rgba(255, 76, 18, ${(0.48 * fPulse).toFixed(2)})`;
    ctx.lineWidth = 6.8;
    ctx.beginPath(); ctx.moveTo(0, -3.2); ctx.lineTo(0, -3.2 - len); ctx.stroke();

    // Lớp lửa đỏ sẫm ngoài
    ctx.fillStyle = "#D83C12";
    ctx.beginPath();
    ctx.moveTo(0, -6.4 - len);
    ctx.quadraticCurveTo(3.9 + flick * 0.45, -3.2 - len * 0.64, 2.5, -3.2 - len * 0.22);
    ctx.lineTo(1.6, -3.2); ctx.lineTo(-1.6, -3.2); ctx.lineTo(-2.5, -3.2 - len * 0.22);
    ctx.quadraticCurveTo(-3.9 - flick * 0.45, -3.2 - len * 0.64, 0, -6.4 - len);
    ctx.closePath(); ctx.fill();

    // Lớp lửa cam sáng
    ctx.fillStyle = "#FFA22B";
    ctx.beginPath();
    ctx.moveTo(0, -4.5 - len);
    ctx.quadraticCurveTo(2.4 - flick * 0.3, -3.2 - len * 0.52, 1.5, -3.2);
    ctx.lineTo(-1.5, -3.2);
    ctx.quadraticCurveTo(-2.4 + flick * 0.3, -3.2 - len * 0.52, 0, -4.5 - len);
    ctx.closePath(); ctx.fill();

    // Lõi lưỡi thép đen viền lửa vàng chói
    ctx.fillStyle = "#1E1212";
    ctx.strokeStyle = "#FFF4AA";
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(0, -3.7 - len); ctx.lineTo(1.3, -3.0); ctx.lineTo(-1.3, -3.0);
    ctx.closePath(); ctx.fill(); ctx.stroke();

    _drawLotrMagicVfx(ctx, 0, -4.6 - len, "255, 118, 34", clock, {
      scale: alert ? 0.86 : 0.68,
      alert: true,
      style: "flame",
    });

    // Chắn kiếm sắt đen gai nhọn + chuôi bọc da tối
    ctx.fillStyle = "#1B1518";
    ctx.strokeStyle = "#E87C26";
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(-5.0, -4.9); ctx.lineTo(0, -2.6); ctx.lineTo(5.0, -4.9);
    ctx.lineTo(3.5, -2.0); ctx.lineTo(-3.5, -2.0);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#261B1A";
    ctx.fillRect(-1.1, -2.0, 2.2, 4.7);
    return { drawn: true, customPaw: false };
  }

  if (cid === "mordorFlame") {
    // SAURON (Tab Chi tiêu): CHÙY CHIẾN 6 CÁNH SẮT ĐEN BARAD-DÛR LÕI NHIỆT CAM NÓNG + VFX CHỮ LỬA!
    const heat = 0.74 + 0.26 * Math.sin(clock * 8.2);
    ctx.strokeStyle = "#08060A";
    ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.moveTo(0, 5.2); ctx.lineTo(0, -14.8); ctx.stroke();
    ctx.strokeStyle = "#565B70";
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(-0.3, 4.6); ctx.lineTo(-0.3, -14.2); ctx.stroke();

    // Đầu chùy 6 cánh thép đen tương phản 3 sắc độ + sống sáng sắc cạnh
    const maceG = ctx.createLinearGradient(-5.4, -23.2, 5.4, -11.6);
    maceG.addColorStop(0, "#121016");
    maceG.addColorStop(0.45, "#4A5064");
    maceG.addColorStop(1, "#100E14");
    ctx.fillStyle = maceG;
    ctx.strokeStyle = "#070508";
    ctx.lineWidth = 0.95;
    ctx.beginPath();
    ctx.moveTo(0, -23.2);
    ctx.lineTo(1.75, -19.8); ctx.lineTo(5.4, -19.2); ctx.lineTo(3.5, -16.4);
    ctx.lineTo(4.7, -13.4); ctx.lineTo(1.5, -13.6); ctx.lineTo(0, -11.6);
    ctx.lineTo(-1.5, -13.6); ctx.lineTo(-4.7, -13.4); ctx.lineTo(-3.5, -16.4);
    ctx.lineTo(-5.4, -19.2); ctx.lineTo(-1.75, -19.8);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    ctx.strokeStyle = "rgba(212, 224, 246, 0.76)";
    ctx.lineWidth = 0.72;
    ctx.beginPath();
    ctx.moveTo(0, -22.4); ctx.lineTo(0, -12.4);
    ctx.moveTo(-4.6, -18.8); ctx.lineTo(4.6, -18.8);
    ctx.stroke();

    // Lõi nhiệt dung nham rực nóng + VFX Chữ Lửa xoay
    ctx.fillStyle = `rgba(255, 134, 34, ${(0.92 * heat).toFixed(2)})`;
    ctx.beginPath(); ctx.ellipse(0, -16.8, 1.4, 2.3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#FFF4A8";
    ctx.beginPath(); ctx.arc(0, -16.8, 0.78, 0, Math.PI * 2); ctx.fill();
    _drawLotrMagicVfx(ctx, 0, -16.8, "255, 118, 34", clock, { scale: alert ? 0.88 : 0.68, alert, style: "blackSpeech" });
    return { drawn: true, customPaw: false };
  }

  if (cid === "mordorMage") {
    // SAURON (Tab Săn kèo & Modal): GĂNG TAY SẮT ĐEN BARAD-DÛR ĐEO CHIẾC NHẪN CHÚA PHÁT SÁNG + VÒNG CHỮ LỬA XOAY!
    _drawLotrMagicVfx(ctx, 0, -4.6, "255, 128, 36", clock, {
      scale: alert ? 0.96 : 0.78,
      alert: true,
      style: "blackSpeech",
    });

    // Găng tay giáp sắt 3 khớp bạc
    const gG = ctx.createLinearGradient(-2.8, -2.8, 2.8, 2.0);
    gG.addColorStop(0, "#464B5E"); gG.addColorStop(0.5, "#24242E"); gG.addColorStop(1, "#0C0A0F");
    ctx.fillStyle = gG;
    ctx.strokeStyle = "#060508";
    ctx.lineWidth = 1.15;
    ctx.beginPath(); ctx.roundRect(-2.7, -2.7, 5.4, 4.5, 1.4); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "#A4AEC4";
    ctx.lineWidth = 0.72;
    ctx.beginPath();
    ctx.moveTo(-1.9, -1.6); ctx.lineTo(1.9, -1.6);
    ctx.moveTo(-1.5, -0.2); ctx.lineTo(1.5, -0.2);
    ctx.stroke();

    // Chiếc Nhẫn Chúa vàng rực khắc Chữ Lửa trên ngón tay giáp
    ctx.strokeStyle = "#783E0A";
    ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.arc(0, -4.6, 3.25, 0, Math.PI * 2); ctx.stroke();
    const rG = ctx.createLinearGradient(-3.2, -7.8, 3.2, -1.4);
    rG.addColorStop(0, "#FFFCE0"); rG.addColorStop(0.45, "#FFD858"); rG.addColorStop(1, "#B86A10");
    ctx.strokeStyle = rG;
    ctx.lineWidth = 1.95;
    ctx.stroke();
    ctx.strokeStyle = "#FF5814";
    ctx.lineWidth = 0.85;
    ctx.beginPath(); ctx.arc(0, -4.6, 3.25, 0.15, Math.PI * 1.15); ctx.stroke();
    return { drawn: true, customPaw: true };
  }

  if (cid === "balrog") {
    // BALROG: ROI LỬA 2 NHÁNH (WHIP OF MANY THONGS) UỐN LƯỢN 3 LỚP NHIỆT ĐỘ + TIA LỬA TÁCH LỚP Ở ĐẦU ROI!
    const w1 = Math.sin(clock * 14.5) * 2.8;
    const w2 = Math.cos(clock * 16.5) * 2.2;
    const drawLash = (ctrlX, ctrlY, endX, endY, widthMul = 1.0) => {
      ctx.beginPath();
      ctx.moveTo(0, -1.0);
      ctx.quadraticCurveTo(ctrlX, ctrlY, endX, endY);
      ctx.strokeStyle = "rgba(232, 62, 16, 0.56)";
      ctx.lineWidth = 4.6 * widthMul;
      ctx.stroke();
      ctx.strokeStyle = "#FF8620";
      ctx.lineWidth = 2.4 * widthMul;
      ctx.stroke();
      ctx.strokeStyle = "#FFF6B2";
      ctx.lineWidth = 1.05 * widthMul;
      ctx.stroke();
    };
    const e1x = side * 13.2, e1y = -16.4 - w1 * 0.85;
    const e2x = side * 14.6, e2y = -10.8 - w2 * 0.9;
    drawLash(side * 6.8, -6.5 + w1, e1x, e1y, 1.0);
    drawLash(side * 8.6, -4.4 + w2, e2x, e2y, 0.72);

    _drawLotrMagicVfx(ctx, e1x, e1y, "255, 132, 32", clock, { scale: alert ? 0.76 : 0.58, alert: true, style: "flame" });
    ctx.fillStyle = "#FFEA84";
    ctx.beginPath();
    ctx.arc(e2x + w2 * 0.3, e2y - 0.8, 0.9, 0, Math.PI * 2);
    ctx.arc(side * 10.6 - w1 * 0.3, -9.0 + w2 * 0.4, 0.75, 0, Math.PI * 2);
    ctx.fill();
    return { drawn: true, customPaw: false };
  }

  return { drawn: false, customPaw: false };
}

// =========================================================================
// 4E. BỘ DISPATCHER TỔNG HỢP 11 VAI TRUNG ĐỊA (NỐI TRỌN BỘ ĐỢT 1..4 SẠCH 100%)
// =========================================================================
function _drawLotrBackItem(ctx, role, rx, ry, outlineCol, clock, runDir, backShiftX, moveMix, gait, onTopBack, rig) {
  if (_drawShireBackProp(ctx, role, rx, ry, outlineCol, clock, runDir, backShiftX, moveMix, gait, onTopBack, rig)) return;
  if (_drawAlliesBackProp(ctx, role, rx, ry, outlineCol, clock, runDir, backShiftX, moveMix, gait, onTopBack, rig)) return;
  _drawMordorBackProp(ctx, role, rx, ry, outlineCol, clock, runDir, backShiftX, moveMix, gait, onTopBack, rig);
}

function drawNoriLotrBackProp(ctx, lotrChar, rx, ry, outlineCol, clock = 0, dir = 1, backView = false, rig = null) {
  if (!isLotrSurface()) return;
  const role = resolveLotrOutfitRole(lotrChar);
  const st = getLotrRoleStyle(role);
  const faceDir = rig && typeof rig.faceDir === "number" ? rig.faceDir : 0;
  const faceShift = rig && typeof rig.faceShift === "number" ? rig.faceShift : faceDir * 3.4;
  const moveMix = rig && typeof rig.moveMix === "number" ? rig.moveMix : 0;
  const hopY = rig && typeof rig.hopY === "number" ? rig.hopY : 0;
  const gait = rig && typeof rig.gait === "number" ? rig.gait : 0;
  const isSleeping = Boolean(rig && rig.isSleeping);
  const backShiftX = backView ? 0 : -faceShift * 0.55;
  const runDir = dir >= 0 ? 1 : -1;
  const trailDir = -runDir;
  const billow = moveMix * (3.6 + Math.abs(Math.sin(gait)) * 2.2) + Math.min(3.0, Math.abs(hopY) * 0.22);
  const wave = Math.sin(clock * (4.2 + moveMix * 7.5)) * (0.75 + moveMix * 1.2);

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // 1A. Tà áo choàng bay quán tính 3 sắc độ phía sau thân mèo
  if (!st.noCloth && !backView) {
    const capeTopY = -ry * 0.88;
    const capeBotY = isSleeping ? -0.4 : (0.6 - Math.min(2.6, Math.abs(hopY) * 0.16));
    const leftEdge = -rx * 1.06 + backShiftX * 0.6 + (trailDir < 0 ? -billow : moveMix * 0.8);
    const rightEdge = rx * 1.06 + backShiftX * 0.6 + (trailDir > 0 ? billow : -moveMix * 0.8);

    const cpG = ctx.createLinearGradient(0, capeTopY, 0, capeBotY + 2);
    cpG.addColorStop(0, st.hi || st.main);
    cpG.addColorStop(0.45, st.main);
    cpG.addColorStop(1, st.shade);
    ctx.fillStyle = cpG;
    ctx.strokeStyle = role === "sauron" || role === "witchking" ? "#3A221A" : outlineCol;
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.moveTo(-rx * 0.84 + backShiftX * 0.35, capeTopY);
    ctx.lineTo(rx * 0.84 + backShiftX * 0.35, capeTopY);
    ctx.quadraticCurveTo(rightEdge + 1.2, (capeTopY + capeBotY) * 0.55, rightEdge + wave * 0.45, capeBotY - (st.ragged ? 1.2 : 0));
    if (st.ragged) {
      const spanW = rightEdge - leftEdge;
      ctx.lineTo(leftEdge + spanW * 0.72, capeBotY + 1.4);
      ctx.lineTo(leftEdge + spanW * 0.52, capeBotY - 1.1);
      ctx.lineTo(leftEdge + spanW * 0.28, capeBotY + 1.3);
      ctx.lineTo(leftEdge + wave * 0.45, capeBotY - 0.9);
    } else {
      ctx.quadraticCurveTo(backShiftX + trailDir * billow * 0.45, capeBotY + 1.8 + wave * 0.25, leftEdge + wave * 0.45, capeBotY);
    }
    ctx.quadraticCurveTo(leftEdge - 1.2, (capeTopY + capeBotY) * 0.55, -rx * 0.84 + backShiftX * 0.35, capeTopY);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    if (st.trim && !st.ragged) {
      ctx.strokeStyle = st.trim;
      ctx.lineWidth = 0.82;
      ctx.beginPath();
      ctx.moveTo(leftEdge + 1.6 + wave * 0.35, capeBotY - 1.0);
      ctx.quadraticCurveTo(backShiftX + trailDir * billow * 0.42, capeBotY + 0.7 + wave * 0.2, rightEdge - 1.6 + wave * 0.35, capeBotY - 1.0);
      ctx.stroke();
    }
  }

  // 1B. Đạo cụ sau lưng đặc thù từng nhóm (Balrog giữ cánh cả lúc ngủ; các vai khác vẽ khi không ngủ & nhìn trước)
  if (role === "balrog" || (!backView && !isSleeping)) {
    _drawLotrBackItem(ctx, role, rx, ry, outlineCol, clock, runDir, backShiftX, moveMix, gait, false, rig);
  }
  ctx.restore();
}

function drawNoriLotrFaceBeard(ctx, lotrChar, pal, outlineCol, opts = null) {
  if (!hasLotrBeard(lotrChar)) return;
  const role = resolveLotrOutfitRole(lotrChar);
  _drawAlliesBeard(ctx, role, pal, outlineCol, opts);
}

function drawNoriLotrFaceFraming(ctx, lotrChar, rx, ry, outlineCol, clock = 0, rig = null) {
  if (!isLotrSurface()) return;
  const role = resolveLotrOutfitRole(lotrChar);
  // Chỉ giữ đúng 3 sợi tóc đỉnh đầu của Gollum — bỏ sạch 100% mảng tóc mai / mũ trùm 2 bên má của Legolas & Witch-king!
  _drawShireFaceFraming(ctx, role, rx, ry, outlineCol, clock, rig);
}

function drawNoriLotrBellyUpBack(ctx, lotrChar, brx, bry, outlineCol, clock = 0) {
  if (!isLotrSurface()) return;
  const role = resolveLotrOutfitRole(lotrChar);
  const st = getLotrRoleStyle(role);
  if (role === "gollum") return;

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (role === "balrog") {
    const flap = Math.sin(clock * 5.2) * 0.06;
    [-1, 1].forEach((side) => {
      ctx.save();
      ctx.translate(side * brx * 0.72, -bry * 0.68);
      ctx.rotate(side * (0.48 + flap));
      ctx.fillStyle = "rgba(16, 8, 8, 0.90)";
      ctx.strokeStyle = "#E6681C";
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(side * 8.2, -4.4, side * 10.6, 1.0);
      ctx.quadraticCurveTo(side * 6.5, 4.6, 0, 3.6);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.restore();
    });
    ctx.restore();
    return;
  }

  const cg = ctx.createLinearGradient(-brx, -bry, brx, 2);
  cg.addColorStop(0, st.shade);
  cg.addColorStop(0.35, st.main);
  cg.addColorStop(0.5, st.hi || st.main);
  cg.addColorStop(0.65, st.main);
  cg.addColorStop(1, st.shade);
  ctx.fillStyle = cg;
  ctx.strokeStyle = role === "sauron" || role === "witchking" ? "#1E1820" : outlineCol;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  if (st.ragged) {
    ctx.moveTo(-brx * 1.05, -bry * 0.68);
    ctx.quadraticCurveTo(0, -bry * 0.86, brx * 1.05, -bry * 0.68);
    ctx.quadraticCurveTo(brx * 1.12, -bry * 0.15, brx * 0.94, 0.8);
    ctx.lineTo(brx * 0.52, -0.2);
    ctx.lineTo(0, 1.8);
    ctx.lineTo(-brx * 0.52, -0.2);
    ctx.lineTo(-brx * 0.94, 0.8);
    ctx.quadraticCurveTo(-brx * 1.12, -bry * 0.15, -brx * 1.05, -bry * 0.68);
  } else {
    ctx.ellipse(0, -bry * 0.45, brx * 1.08, bry * 0.64, 0, 0, Math.PI * 2);
  }
  ctx.closePath();
  ctx.fill(); ctx.stroke();

  if (st.trim && !st.ragged) {
    ctx.strokeStyle = st.trim;
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.ellipse(0, -bry * 0.45, brx * 0.96, bry * 0.53, 0, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }
  ctx.restore();
}

function drawNoriLotrBellyUpFront(ctx, lotrChar, brx, bry, outlineCol, clock, traceBellyBody, pawDefs) {
  if (!isLotrSurface()) return;
  const lp = getLotrPropPalette();
  const role = resolveLotrOutfitRole(lotrChar);
  const st = getLotrRoleStyle(role);

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (role === "balrog") {
    ctx.save();
    traceBellyBody();
    ctx.clip();
    const pulse = 0.65 + 0.25 * Math.sin(clock * 7.5);
    ctx.strokeStyle = `rgba(255, 110, 26, ${(0.72 * pulse).toFixed(2)})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-brx * 0.84, -bry * 0.92); ctx.lineTo(-brx * 0.42, -bry * 1.12);
    ctx.moveTo(brx * 0.84, -bry * 0.92); ctx.lineTo(brx * 0.42, -bry * 1.12);
    ctx.stroke();
    ctx.strokeStyle = "#FFE88A";
    ctx.lineWidth = 0.55;
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.translate(0, 0.2);
    ctx.scale(0.92, -0.82);
    drawNoriLotrHeadgearShape(ctx, "balrog", outlineCol, clock, false, { faceDir: 0, isPetting: true });
    ctx.restore();
  } else if (role === "gollum") {
    ctx.strokeStyle = lp.isDark ? "#5E5450" : "#2B2624";
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-1.8, 0.2); ctx.quadraticCurveTo(-3.0, 2.2, -1.6, 3.2);
    ctx.moveTo(0.2, 0.3); ctx.quadraticCurveTo(0.8, 2.5, 2.1, 3.3);
    ctx.moveTo(2.0, 0.1); ctx.quadraticCurveTo(3.2, 1.8, 2.4, 2.8);
    ctx.stroke();
  } else if (!st.noCloth) {
    ctx.save();
    traceBellyBody();
    ctx.clip();

    // Lớp áo lót / gile / giáp ngực khi nằm ngửa
    if (st.inner === "hobbit") {
      ctx.fillStyle = st.vestCol || "#634224";
      ctx.beginPath();
      ctx.ellipse(0, -bry * 1.32, brx * 0.36, bry * 0.28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#F7D05A";
      ctx.beginPath(); ctx.arc(0, -bry * 1.34, 0.6, 0, Math.PI * 2); ctx.fill();
    } else if (st.inner === "gondor") {
      ctx.fillStyle = "#162230";
      ctx.beginPath();
      ctx.ellipse(0, -bry * 1.30, brx * 0.36, bry * 0.26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#F0F8FF";
      ctx.lineWidth = 0.72;
      ctx.beginPath();
      ctx.moveTo(0, -bry * 1.18); ctx.lineTo(0, -bry * 1.44);
      ctx.moveTo(0, -bry * 1.30); ctx.lineTo(-1.4, -bry * 1.38);
      ctx.moveTo(0, -bry * 1.30); ctx.lineTo(1.4, -bry * 1.38);
      ctx.stroke();
    }

    const cg = ctx.createLinearGradient(-brx, -bry * 1.45, brx, -bry * 0.85);
    cg.addColorStop(0, st.shade);
    cg.addColorStop(0.32, st.main);
    cg.addColorStop(0.5, st.hi || st.main);
    cg.addColorStop(0.68, st.main);
    cg.addColorStop(1, st.shade);
    ctx.fillStyle = cg;
    ctx.strokeStyle = role === "sauron" || role === "witchking" ? "#0A0709" : outlineCol;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(-brx * 1.10, -bry * 0.98);
    ctx.quadraticCurveTo(0, -bry * 1.24, brx * 1.10, -bry * 0.98);
    ctx.lineTo(brx * 1.10, -bry * 1.50);
    ctx.quadraticCurveTo(brx * 0.56, -bry * 1.34, 0, -bry * 1.04);
    ctx.quadraticCurveTo(-brx * 0.56, -bry * 1.34, -brx * 1.10, -bry * 1.50);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    if (role === "legolas") {
      ctx.strokeStyle = "#7C4D24";
      ctx.lineWidth = 1.55;
      ctx.beginPath();
      ctx.moveTo(-brx * 0.68, -bry * 1.12);
      ctx.lineTo(brx * 0.48, -bry * 1.48);
      ctx.stroke();
    }

    if (st.trim) {
      ctx.strokeStyle = st.trim;
      ctx.lineWidth = 0.88;
      ctx.beginPath();
      ctx.moveTo(-brx * 0.98, -bry * 1.04);
      ctx.quadraticCurveTo(0, -bry * 1.22, brx * 0.98, -bry * 1.04);
      ctx.stroke();
    }
    ctx.restore();

    if (role === "frodo" || role === "bilbo" || role === "sam" || role === "legolas") {
      ctx.save();
      ctx.translate(0, -bry * 1.12);
      ctx.fillStyle = "#2EA260";
      ctx.strokeStyle = "#EFF8FF";
      ctx.lineWidth = 0.82;
      ctx.beginPath();
      ctx.moveTo(0, -1.75);
      ctx.quadraticCurveTo(1.9, -0.4, 0, 1.95);
      ctx.quadraticCurveTo(-1.9, -0.4, 0, -1.75);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.restore();
    } else {
      ctx.fillStyle = role === "sauron" || role === "witchking" ? "#FF6E1E" : role === "aragorn" ? "#2EE08C" : role === "gandalfWhite" ? "#F6CE58" : "#DCE8F6";
      ctx.strokeStyle = st.trim || outlineCol;
      ctx.lineWidth = 0.78;
      ctx.beginPath();
      ctx.arc(0, -bry * 1.12, 1.65, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }
  }

  ctx.restore();
}

function drawNoriLotrHeadgearShape(ctx, lotrChar, outlineCol, clock = 0, isDropped = false, rig = null) {
  const cid = lotrChar || getLotrCharForSlot("main");
  const role = resolveLotrOutfitRole(cid);
  if (isDropped && (role === "balrog" || role === "sam" || role === "gollum")) return;
  if (_drawAlliesHeadgear(ctx, role, outlineCol, clock, isDropped, rig)) return;
  if (_drawMordorHeadgear(ctx, role, outlineCol, clock, isDropped, rig)) return;
  drawNoriLotrRingShape(ctx, outlineCol, clock, isDropped, rig);
}

function drawNoriLotrHeadgear(ctx, lotrChar, rx, ry, outlineCol, clock = 0, tiltExtra = 0, rig = null) {
  if (!isLotrSurface()) return;
  const cid = lotrChar || getLotrCharForSlot("main");
  if (cid === "sam" || cid === "gollum") return;
  const faceDir = rig && typeof rig.faceDir === "number" ? rig.faceDir : 0;
  const faceShift = rig && typeof rig.faceShift === "number" ? rig.faceShift : faceDir * 3.4;
  const bob = cid === "frodo" || cid === "bilbo" || cid === "gandalfWhite" ? Math.sin(clock * 3.1) * 0.45 : 0;
  const sway = cid === "gandalf" || cid === "frodo" || cid === "bilbo" ? Math.sin(clock * 2.4) * 0.035 : 0;
  const ringDirTilt = (cid === "frodo" || cid === "bilbo") ? (Math.abs(faceDir) > 0.12 ? faceDir * 0.14 : -0.09) : 0;
  const baseTilt = cid === "gandalf" ? (-faceDir * 0.06) : ringDirTilt + faceDir * 0.06;
  const idleOffset = (cid === "frodo" || cid === "bilbo") && Math.abs(faceShift) < 0.2 ? 0.35 : 0;

  ctx.save();
  ctx.translate(faceShift * 0.72 - idleOffset, -ry * 1.88 + bob);
  ctx.rotate(baseTilt + sway + tiltExtra);
  drawNoriLotrHeadgearShape(ctx, cid, outlineCol, clock, false, rig);
  ctx.restore();
}

function drawNoriLotrCreatureEyes(ctx, lotrChar, faceDir = 0, clock = 0, lookY = 0) {
  if (!isLotrSurface()) return;
  const role = resolveLotrOutfitRole(lotrChar);
  if (_drawShireCreatureEyes(ctx, role, faceDir, clock, lookY)) return;
  _drawMordorCreatureEyes(ctx, role, faceDir, clock, lookY);
}

function drawNoriLotrBounceLight(ctx, lotrChar, rx, ry, side = 1, clock = 0, opts = null) {
  if (!isLotrSurface()) return;
  const cid = lotrChar || getLotrCharForSlot("main");
  const role = resolveLotrOutfitRole(cid);
  const isSleeping = Boolean(opts && opts.isSleeping);
  const isPetting = Boolean(opts && opts.isPetting);
  if (isSleeping) return;

  let rgb = null;
  let alpha = 0;
  let lx = side * rx * 0.85;
  let ly = -ry * 0.95;
  let rad = rx * 0.95;
  const pulse = 0.78 + 0.22 * Math.sin(clock * 6.5);

  if (role === "frodo" || role === "bilbo") {
    const budgetOver = typeof isOverMonthlyBudget === "function" && isOverMonthlyBudget();
    const isBright = Boolean((opts && opts.alert) || (opts && opts.moveMix > 0.2) || budgetOver || (typeof isDarkTheme === "function" && isDarkTheme()));
    rgb = "90, 214, 255";
    alpha = (isBright ? 0.24 : 0.11) * pulse;
  } else if (role === "witchking" || role === "sauron" || role === "balrog") {
    rgb = "255, 118, 36";
    alpha = (isPetting ? 0.10 : 0.24) * pulse;
    if (role === "balrog") { lx = 0; ly = -ry * 1.65; rad = rx * 1.15; }
  } else if (role === "gandalfWhite") {
    rgb = "255, 242, 194";
    alpha = 0.16 * pulse;
  } else if (role === "gollum") {
    rgb = "255, 206, 92";
    alpha = 0.18 * pulse;
  }
  if (!rgb || alpha <= 0.02) return;

  ctx.save();
  _lotrTraceBodyPath(ctx, rx, ry);
  ctx.clip();
  const g = ctx.createRadialGradient(lx, ly, 1.0, lx, ly, rad);
  g.addColorStop(0, `rgba(${rgb}, ${alpha.toFixed(3)})`);
  g.addColorStop(1, `rgba(${rgb}, 0)`);
  ctx.fillStyle = g;
  ctx.fillRect(-rx * 1.2, -ry * 2.0, rx * 2.4, ry * 2.1);
  ctx.restore();
}

function drawNoriLotrWeapon(ctx, opts = null) {
  if (!isLotrSurface()) return;
  const {
    lotrChar = "",
    rx = 16.6,
    ry = 9.7,
    side = 1,
    clock = 0,
    swing = 0,
    moveMix = 0,
    alert = false,
    pawColor = null,
    outlineCol = "#24252C",
    vx = 0,
  } = opts || {};

  const cid = lotrChar || getLotrCharForSlot("main");
  const role = resolveLotrOutfitRole(cid);
  if (cid === "sam") return;

  const inertiaTilt = Math.max(-0.18, Math.min(0.18, -vx * 0.0005));
  const idleSway = Math.sin(clock * 3.4) * 0.045;
  const baseAng = side * (0.40 + moveMix * 0.18) + idleSway + swing + inertiaTilt;
  const hx = side * (rx * 0.92);
  const hy = -ry * 0.62;
  let customPaw = false;

  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(baseAng);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  const wOpts = { clock, alert, moveMix, side, outlineCol };
  if (!_drawShireWeapon(ctx, cid, role, wOpts) && !_drawAlliesWeapon(ctx, cid, role, wOpts)) {
    const mRes = _drawMordorWeapon(ctx, cid, role, wOpts);
    if (mRes && mRes.customPaw) customPaw = true;
  }

  // Cổ tay áo nối mượt từ vai áo ra bàn tay nắm chuôi
  if (!customPaw) {
    const stW = getLotrRoleStyle(role);
    if (stW.cuff) {
      ctx.save();
      ctx.fillStyle = stW.main;
      ctx.strokeStyle = role === "sauron" || role === "witchking" ? "#0A0709" : outlineCol;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(-side * 2.1, 0.1, 2.5, 2.15, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      if (stW.trim) {
        ctx.strokeStyle = stW.trim;
        ctx.lineWidth = 0.85;
        ctx.beginPath(); ctx.moveTo(-side * 1.1, -1.7); ctx.lineTo(-side * 1.1, 1.8); ctx.stroke();
      }
      ctx.restore();
    }
    ctx.fillStyle = pawColor || "#59CBF0";
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.ellipse(-side * 0.35, -0.35, 2.3, 1.9, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  }

  ctx.restore();
}
