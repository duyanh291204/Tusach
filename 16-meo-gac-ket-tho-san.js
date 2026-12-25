/* =====================================================================
   FILE: 16-meo-gac-ket-tho-san.js
   NỘI DUNG: Mèo gác két (Chi tiêu), mèo thợ săn, mèo kính lúp + khởi động mèo
   (Tách từ nori.js — thứ tự nạp trong index.html quan trọng, đừng đảo)
   ===================================================================== */
"use strict";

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
    // Đồng vàng Người Lùn Erebor Ultra 3D: viền dập dày, đỉnh Cô Sơn khắc nổi & sao 4 cánh Arkenstone
    ctx.save();
    ctx.translate(x, y);
    const rimInk = "#4A2E08";
    ctx.fillStyle = "#8C5B0E";
    ctx.strokeStyle = rimInk;
    ctx.lineWidth = Math.max(0.82, r * 0.19);
    ctx.beginPath();
    ctx.ellipse(0, r * 0.26, r, r * flatY, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const grad = ctx.createLinearGradient(-r, -r, r, r);
    grad.addColorStop(0, "#FFFBD6");
    grad.addColorStop(0.35, "#F6CA4E");
    grad.addColorStop(0.74, "#C48618");
    grad.addColorStop(1, "#82500A");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, 0, r, r * flatY, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = "rgba(116, 68, 8, 0.72)";
    ctx.lineWidth = Math.max(0.55, r * 0.13);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.72, r * 0.72 * flatY, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Đỉnh Cô Sơn dập nổi + sao Arkenstone sáng trắng & vệt phản quang chéo
    ctx.strokeStyle = "rgba(112, 64, 8, 0.88)";
    ctx.lineWidth = Math.max(0.72, r * 0.17);
    ctx.beginPath();
    ctx.moveTo(-r * 0.44, r * 0.28 * flatY);
    ctx.lineTo(0, -r * 0.34 * flatY);
    ctx.lineTo(r * 0.44, r * 0.28 * flatY);
    ctx.stroke();
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.arc(0, -r * 0.48 * flatY, Math.max(0.52, r * 0.17), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255, 255, 255, 0.80)";
    ctx.beginPath();
    ctx.ellipse(-r * 0.36, -r * 0.28 * flatY, r * 0.19, r * 0.10, -0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }
  if (isWizardSurface()) {
    // Đồng vàng Galleon Gringotts 3D: viền dập dày, rãnh cổ ngữ, sao 4 cánh & vệt phản quang chéo
    ctx.save();
    ctx.translate(x, y);
    const rimInk = "#4A2E08";
    ctx.fillStyle = "#8C5B0E";
    ctx.strokeStyle = rimInk;
    ctx.lineWidth = Math.max(0.82, r * 0.19);
    ctx.beginPath();
    ctx.ellipse(0, r * 0.26, r, r * flatY, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const grad = ctx.createLinearGradient(-r, -r, r, r);
    grad.addColorStop(0, "#FFF9D2");
    grad.addColorStop(0.32, "#F6CA52");
    grad.addColorStop(0.72, "#C98D1C");
    grad.addColorStop(1, "#8A560C");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, 0, r, r * flatY, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Vòng khắc cổ ngữ kép + chấm nổi quanh biên đồng Galleon
    ctx.strokeStyle = "rgba(116, 68, 8, 0.75)";
    ctx.lineWidth = Math.max(0.55, r * 0.13);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.70, r * 0.70 * flatY, 0, 0, Math.PI * 2);
    ctx.stroke();

    const sr = Math.max(0.95, r * 0.42);
    ctx.fillStyle = "#FFFDF0";
    ctx.beginPath();
    ctx.moveTo(0, -sr);
    ctx.quadraticCurveTo(sr * 0.18, -sr * 0.18, sr, 0);
    ctx.quadraticCurveTo(sr * 0.18, sr * 0.18, 0, sr);
    ctx.quadraticCurveTo(-sr * 0.18, sr * 0.18, -sr, 0);
    ctx.quadraticCurveTo(-sr * 0.18, -sr * 0.18, 0, -sr);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(255, 255, 255, 0.82)";
    ctx.beginPath();
    ctx.ellipse(-r * 0.36, -r * 0.30 * flatY, r * 0.20, r * 0.11, -0.45, 0, Math.PI * 2);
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
    // Bản đồ Thrór / Khế ước Erebor Ultra: giấy da 3 sắc độ, viền mực nâu mảnh, Cô Sơn, vòng Nhẫn & dấu sáp nổi 3D!
    const lp = getLotrPropPalette();
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(rot);
    const hw = w * 0.5, hh = h * 0.5;
    const pg = ctx.createLinearGradient(-hw, -hh, hw, hh);
    pg.addColorStop(0, "#FFF9E4");
    pg.addColorStop(0.55, lp.parchment);
    pg.addColorStop(1, lp.parchmentMid || lp.parchmentEdge);
    ctx.fillStyle = pg;
    ctx.strokeStyle = lp.inkSepia || "#3E2A19";
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.roundRect(-hw, -hh, w, h, 1.3);
    ctx.fill();
    ctx.stroke();

    // Nét Cô Sơn mực cổ bên trái + vòng Nhẫn ánh kim
    ctx.strokeStyle = "rgba(92, 60, 28, 0.75)";
    ctx.lineWidth = 0.65;
    ctx.beginPath();
    ctx.moveTo(-hw * 0.74, hh * 0.38);
    ctx.lineTo(-hw * 0.44, -hh * 0.40);
    ctx.lineTo(-hw * 0.14, hh * 0.38);
    ctx.stroke();
    ctx.strokeStyle = lp.ring;
    ctx.lineWidth = 0.98;
    ctx.beginPath();
    ctx.arc(hw * 0.22, 0, Math.min(1.85, hh * 0.52), 0, Math.PI * 2);
    ctx.stroke();
    // Dấu sáp đỏ nổi 3D góc phải
    const wr = Math.min(1.15, hh * 0.35);
    ctx.fillStyle = lp.isDark ? "#FF5E1A" : "#B82622";
    ctx.beginPath(); ctx.arc(hw * 0.66, hh * 0.36, wr, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#FF9E8A";
    ctx.beginPath(); ctx.arc(hw * 0.66 - wr * 0.3, hh * 0.36 - wr * 0.3, wr * 0.35, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    return;
  }
  if (isWizardSurface()) {
    // Thư cú Hogwarts Ultra: giấy da cừu 3 sắc độ, viền mực nâu mảnh, nắp gấp có bóng đổ & sáp chảy nổi 3D
    const wp = getWizardPropPalette();
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(rot);
    const hw = w * 0.5, hh = h * 0.5;
    const pg = ctx.createLinearGradient(-hw, -hh, hw, hh);
    pg.addColorStop(0, "#FFF9E6");
    pg.addColorStop(0.55, wp.parchment);
    pg.addColorStop(1, wp.parchmentMid || wp.parchmentEdge);
    ctx.fillStyle = pg;
    ctx.strokeStyle = wp.inkSepia || "#3E2A19";
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.roundRect(-hw, -hh, w, h, 1.3);
    ctx.fill();
    ctx.stroke();

    // Bóng đổ mềm dưới nắp phong bì + nếp gấp sắc nét
    ctx.fillStyle = "rgba(86, 56, 26, 0.16)";
    ctx.beginPath();
    ctx.moveTo(-hw + 0.6, -hh + 0.6);
    ctx.lineTo(0, 1.0);
    ctx.lineTo(hw - 0.6, -hh + 0.6);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = wp.parchmentEdge;
    ctx.lineWidth = 0.72;
    ctx.beginPath();
    ctx.moveTo(-hw + 0.7, -hh + 0.6);
    ctx.lineTo(0, 0.45);
    ctx.lineTo(hw - 0.7, -hh + 0.6);
    ctx.stroke();

    // Dấu sáp niêm phong nổi 3D viền chảy
    const wr = Math.min(1.8, hh * 0.52);
    ctx.fillStyle = wp.wax;
    ctx.strokeStyle = "rgba(42, 10, 10, 0.72)";
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.arc(0, 0.35, wr, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = wp.waxHi;
    ctx.beginPath();
    ctx.arc(-wr * 0.28, 0.35 - wr * 0.28, wr * 0.36, 0, Math.PI * 2);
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
    // Rương kho báu Erebor Ultra 3D: bóng đáy mềm, nắp gỗ cong đai sắt, đống vàng nổi khối, Arkenstone cắt giác & 2 đồng vàng rơi cạnh!
    const lp = getLotrPropPalette();
    const ink = lp.isDark ? "#4A2012" : (lp.inkSepia || "#2E1C10");
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(scale, scale);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Bóng đổ mềm dưới đáy rương
    ctx.fillStyle = "rgba(0, 0, 0, 0.26)";
    ctx.beginPath(); ctx.ellipse(0, 5.2, 10.4, 1.8, 0, 0, Math.PI * 2); ctx.fill();

    // Nắp rương cong mở hé tạo chiều sâu lòng rương
    const lidG = ctx.createLinearGradient(0, -8.6, 0, -2.4);
    lidG.addColorStop(0, lp.isDark ? "#281210" : "#4A2D18");
    lidG.addColorStop(1, "#120907");
    ctx.fillStyle = lidG;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(-8.5, -2.6);
    ctx.quadraticCurveTo(-8.2, -8.0, 0, -8.5);
    ctx.quadraticCurveTo(8.2, -8.0, 8.5, -2.6);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Hào quang ấm hắt lên từ lòng kho báu
    const chGlow = ctx.createRadialGradient(0, -4.6, 0.8, 0, -4.6, 9.2);
    chGlow.addColorStop(0, `rgba(${lp.emberRgb}, 0.62)`);
    chGlow.addColorStop(1, `rgba(${lp.emberRgb}, 0)`);
    ctx.fillStyle = chGlow;
    ctx.beginPath(); ctx.arc(0, -4.6, 9.2, 0, Math.PI * 2); ctx.fill();

    // Đống vàng xu xếp gò 3D có ánh sáng đỉnh
    [[-4.6, -3.2, 2.45], [4.6, -3.1, 2.35], [-1.9, -4.2, 2.35], [2.1, -4.0, 2.3]].forEach(([cx0, cy0, cr]) => {
      const cg = ctx.createRadialGradient(cx0 - 0.7, cy0 - 0.8, 0.3, cx0, cy0, cr);
      cg.addColorStop(0, "#FFFCE0"); cg.addColorStop(0.5, lp.chestCoin); cg.addColorStop(1, "#8C540C");
      ctx.fillStyle = cg;
      ctx.strokeStyle = "#5C3608";
      ctx.lineWidth = 0.65;
      ctx.beginPath(); ctx.arc(cx0, cy0, cr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    });

    // Viên Arkenstone (hoặc Ngọc Lửa Ruby ở Mordor) cắt giác đa diện sắc nét
    const gemG = ctx.createLinearGradient(-2.8, -8.0, 2.8, -1.8);
    gemG.addColorStop(0, lp.chestGemHi);
    gemG.addColorStop(0.48, lp.chestGem);
    gemG.addColorStop(1, lp.isDark ? "#8E1608" : "#5690C8");
    ctx.fillStyle = gemG;
    ctx.strokeStyle = lp.isDark ? "#4A0C06" : "#285482";
    ctx.lineWidth = 0.78;
    ctx.beginPath();
    ctx.moveTo(0, -8.1); ctx.lineTo(2.9, -4.7); ctx.lineTo(0, -1.8); ctx.lineTo(-2.9, -4.7);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.moveTo(-1.7, -4.7); ctx.lineTo(0, -6.9); ctx.lineTo(1.7, -4.7);
    ctx.moveTo(-1.5, -4.7); ctx.lineTo(1.5, -4.7);
    ctx.stroke();

    // Thân rương gỗ sồi 3 sắc độ có khe ván ngang, 2 đai nẹp đồng/thép tán đinh & ổ khóa chạm nổi!
    const boxG = ctx.createLinearGradient(-8.8, -2.8, 8.8, 5.0);
    boxG.addColorStop(0, lp.chestWood);
    boxG.addColorStop(0.45, lp.isDark ? "#4A221A" : "#845432");
    boxG.addColorStop(1, lp.isDark ? "#120908" : "#341F10");
    ctx.fillStyle = boxG;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.05;
    ctx.beginPath(); ctx.roundRect(-8.8, -2.8, 17.6, 7.6, 1.7); ctx.fill(); ctx.stroke();

    // Đường vân ván gỗ ngang
    ctx.strokeStyle = "rgba(0, 0, 0, 0.28)";
    ctx.lineWidth = 0.65;
    ctx.beginPath(); ctx.moveTo(-8.2, 1.0); ctx.lineTo(8.2, 1.0); ctx.stroke();

    // 2 đai nẹp kim loại & đinh tán sáng
    ctx.fillStyle = lp.chestMetal;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.6;
    ctx.fillRect(-6.0, -2.7, 2.0, 7.4); ctx.strokeRect(-6.0, -2.7, 2.0, 7.4);
    ctx.fillRect(4.0, -2.7, 2.0, 7.4); ctx.strokeRect(4.0, -2.7, 2.0, 7.4);
    ctx.fillStyle = "#FFFCE0";
    [[-5.0, -1.2], [-5.0, 3.0], [5.0, -1.2], [5.0, 3.0]].forEach(([rx0, ry0]) => {
      ctx.beginPath(); ctx.arc(rx0, ry0, 0.55, 0, Math.PI * 2); ctx.fill();
    });

    // Ổ khóa khiên giữa rương
    ctx.fillStyle = lp.chestMetal;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.78;
    ctx.beginPath(); ctx.roundRect(-2.0, -2.3, 4.0, 3.6, 0.6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#18100C";
    ctx.beginPath(); ctx.arc(0, -0.6, 0.68, 0, Math.PI * 2); ctx.fill();

    // 2 đồng vàng Erebor rơi tựa góc phải rương
    drawGoldCoinMini(ctx, 8.6, 4.0, 2.3, ink, 0.78);
    drawGoldCoinMini(ctx, 11.0, 4.6, 1.9, ink, 0.72);
    if (typeof drawNoriSparkle === "function") {
      drawNoriSparkle(ctx, 2.6, -7.6, 2.4, 0.94);
    }
    ctx.restore();
    return;
  }
  if (isWizardSurface()) {
    // Xấp thư nhập học Hogwarts Ultra: giấy da cừu 3 sắc độ viền nâu mảnh, ruy-băng thắt nơ 2 cánh, lông cú trắng & 2 Galleon!
    const wp = getWizardPropPalette();
    const ink = wp.inkSepia || "#3E2A19";
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(scale, scale);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Bóng đổ mềm dưới đáy xấp thư
    ctx.fillStyle = "rgba(0, 0, 0, 0.24)";
    ctx.beginPath();
    ctx.ellipse(0, 5.0, 10.6, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Lông cú trắng cài chéo phía sau xấp thư
    ctx.save();
    ctx.translate(5.8, -5.8);
    ctx.rotate(0.55);
    ctx.fillStyle = "#FAF8F2";
    ctx.strokeStyle = "#8C8274";
    ctx.lineWidth = 0.65;
    ctx.beginPath();
    ctx.moveTo(0, 3.6);
    ctx.quadraticCurveTo(-2.2, -0.5, 0, -5.2);
    ctx.quadraticCurveTo(2.2, -0.5, 0, 3.6);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "#C8B89C";
    ctx.lineWidth = 0.55;
    ctx.beginPath(); ctx.moveTo(0, 3.4); ctx.lineTo(0, -4.4); ctx.stroke();
    ctx.restore();

    // Khối đáy chồng phong bì đổ khối sâu
    const stackG = ctx.createLinearGradient(0, -1.6, 0, 4.8);
    stackG.addColorStop(0, wp.parchmentMid || wp.parchmentEdge);
    stackG.addColorStop(1, wp.parchmentEdge);
    ctx.fillStyle = stackG;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.roundRect(-9.2, -1.4, 18.4, 6.0, 1.5);
    ctx.fill();
    ctx.stroke();

    // 3 lớp mép giấy xếp chồng xen kẽ sáng-tối
    ctx.strokeStyle = "rgba(74, 48, 22, 0.50)";
    ctx.lineWidth = 0.65;
    ctx.beginPath();
    ctx.moveTo(-8.2, 0.9); ctx.lineTo(8.2, 0.9);
    ctx.moveTo(-8.2, 2.7); ctx.lineTo(8.2, 2.7);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255, 250, 232, 0.55)";
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.moveTo(-8.0, 1.5); ctx.lineTo(8.0, 1.5);
    ctx.stroke();

    // Phong bì trên cùng giấy da cừu 3 sắc độ sáng ấm
    const topG = ctx.createLinearGradient(-9, -6, 9, 0.4);
    topG.addColorStop(0, "#FFFBE8");
    topG.addColorStop(0.5, wp.parchment);
    topG.addColorStop(1, wp.parchmentMid || wp.parchmentEdge);
    ctx.fillStyle = topG;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.roundRect(-9.2, -5.8, 18.4, 6.0, 1.5);
    ctx.fill();
    ctx.stroke();

    // Nếp gấp chữ V có bóng đổ mềm + nét chữ mực xanh lá mờ
    ctx.fillStyle = "rgba(104, 68, 30, 0.14)";
    ctx.beginPath();
    ctx.moveTo(-8.4, -5.2); ctx.lineTo(0, -1.3); ctx.lineTo(8.4, -5.2); ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = wp.parchmentEdge;
    ctx.lineWidth = 0.78;
    ctx.beginPath();
    ctx.moveTo(-8.3, -5.2); ctx.lineTo(0, -1.8); ctx.lineTo(8.3, -5.2);
    ctx.stroke();

    // Dải ruy-băng 2 màu Nhà buộc giữa + nơ 2 cánh phía trên + con dấu sáp nổi 3D!
    ctx.fillStyle = wp.scarfA;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.82;
    ctx.fillRect(-2.3, -5.9, 4.6, 10.6);
    ctx.fillStyle = wp.scarfB;
    ctx.fillRect(-0.75, -5.8, 1.5, 10.4);
    ctx.strokeRect(-2.3, -5.9, 4.6, 10.6);

    // 2 cánh nơ ruy-băng mềm nổi trên đỉnh xấp thư
    ctx.fillStyle = wp.scarfA;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.78;
    ctx.beginPath();
    ctx.moveTo(0, -5.8); ctx.quadraticCurveTo(-4.4, -8.4, -4.0, -5.6); ctx.quadraticCurveTo(-2.2, -4.8, 0, -5.6);
    ctx.moveTo(0, -5.8); ctx.quadraticCurveTo(4.4, -8.4, 4.0, -5.6); ctx.quadraticCurveTo(2.2, -4.8, 0, -5.6);
    ctx.fill(); ctx.stroke();

    // Con dấu sáp chảy nổi 3D + chấm vàng chữ H
    ctx.fillStyle = wp.wax;
    ctx.strokeStyle = "#340D0E";
    ctx.lineWidth = 0.72;
    ctx.beginPath();
    ctx.arc(0, -2.2, 2.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = wp.waxHi;
    ctx.lineWidth = 0.65;
    ctx.beginPath(); ctx.arc(0, -2.2, 1.55, Math.PI * 1.0, Math.PI * 1.75); ctx.stroke();
    ctx.fillStyle = wp.goldHi;
    ctx.beginPath(); ctx.arc(0, -2.2, 0.72, 0, Math.PI * 2); ctx.fill();

    // 2 đồng Galleon vàng lấp lánh tựa ngay góc dưới bên phải xấp thư
    drawGoldCoinMini(ctx, 8.6, 3.8, 2.4, ink, 0.78);
    drawGoldCoinMini(ctx, 11.0, 4.4, 2.0, ink, 0.72);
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
    // Ví da gập mini rỗng tuếch của Hachiware đặt trên đầu (>= 100% hạn mức!)
    const cp = getChiikawaPropPalette();
    const inkW = "#5B4039";
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(effScale, effScale);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    // Thân ví gập bo tròn mềm tông pastel đồng bộ theme Chiikawa
    ctx.fillStyle = cp.pouch;
    ctx.strokeStyle = inkW;
    ctx.lineWidth = 1.25;
    ctx.beginPath(); ctx.roundRect(-7.2, -4.6, 14.4, 9.2, 2.8); ctx.fill(); ctx.stroke();
    // Đường chỉ may tinh tế trên mép ví
    ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
    ctx.lineWidth = 0.75;
    ctx.setLineDash([1.6, 1.4]);
    ctx.beginPath(); ctx.roundRect(-5.7, -3.2, 11.4, 6.4, 1.8); ctx.stroke();
    ctx.setLineDash([]);
    // Nắp khóa gài ngang + cúc bấm kem sáng ở giữa
    ctx.fillStyle = cp.weaponHi || "#FFF6F8";
    ctx.strokeStyle = inkW;
    ctx.lineWidth = 1.05;
    ctx.beginPath(); ctx.roundRect(1.8, -1.7, 5.8, 3.4, 1.4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = inkW;
    ctx.beginPath(); ctx.arc(4.2, 0, 0.85, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    return;
  }
  if (isLotrSurface()) {
    // Túi hành lý da Hobbit Ultra 3D: chất da đổ khối sáng–tối, đường chỉ khâu tay, nếp nhăn xẹp & 2 khóa đồng sáng!
    const lp = getLotrPropPalette();
    const ink = lp.inkSepia || "#2B1B12";
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(effScale, effScale);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Nắp túi da mở rỗng lòng sâu
    ctx.fillStyle = lp.packDark;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(-7.6, -4.4);
    ctx.lineTo(-9.4, -8.5);
    ctx.quadraticCurveTo(0, -6.5, 9.4, -8.5);
    ctx.lineTo(7.6, -4.4);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Thân túi da đổ khối 3 sắc độ
    const pkG = ctx.createRadialGradient(-2.8, -1.6, 1.2, 0, 0.6, 11.2);
    pkG.addColorStop(0, lp.isDark ? "#5E392C" : "#A87246");
    pkG.addColorStop(0.55, lp.packLeather);
    pkG.addColorStop(1, lp.packDark);
    ctx.fillStyle = pkG;
    ctx.beginPath(); ctx.roundRect(-8.6, -4.6, 17.2, 9.4, 3.0); ctx.fill(); ctx.stroke();

    // Đường chỉ khâu tay & 2 nếp nhăn xẹp giữa thân túi
    if (effScale >= 0.55) {
      ctx.strokeStyle = "rgba(255, 236, 204, 0.48)";
      ctx.lineWidth = 0.65;
      ctx.setLineDash([1.7, 1.5]);
      ctx.beginPath(); ctx.roundRect(-7.2, -3.4, 14.4, 7.0, 2.0); ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.strokeStyle = "rgba(18, 10, 6, 0.48)";
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(-2.6, 1.6); ctx.quadraticCurveTo(0, 0.2, 2.6, 1.6);
    ctx.moveTo(-1.8, -1.5); ctx.quadraticCurveTo(0, -0.5, 1.8, -1.5);
    ctx.stroke();

    // Hai dây đai da & khóa đồng nổi bóng có thanh kim cài
    ctx.fillStyle = lp.packDark;
    ctx.fillRect(-5.6, -4.4, 2.2, 8.8);
    ctx.fillRect(3.4, -4.4, 2.2, 8.8);
    ctx.strokeStyle = lp.ring;
    ctx.lineWidth = 1.15;
    ctx.strokeRect(-5.8, -0.6, 2.6, 2.2);
    ctx.strokeRect(3.2, -0.6, 2.6, 2.2);
    ctx.fillStyle = lp.ringHi;
    ctx.fillRect(-4.8, -0.3, 0.6, 1.6);
    ctx.fillRect(4.2, -0.3, 0.6, 1.6);
    ctx.restore();
    return;
  }
  if (isWizardSurface()) {
    // Túi da rút dây Gringotts Ultra: chất da đổ khối 3D, nếp nhăn miệng túi, dây rút đồng & dấu G chạm nổi!
    const wp = getWizardPropPalette();
    const ink = wp.inkSepia || "#2B1B12";
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(effScale, effScale);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Miệng túi nhún xếp ly mở rỗng
    ctx.fillStyle = wp.pouchDark;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-6.2, -5.4);
    ctx.lineTo(-8.4, -8.8);
    ctx.quadraticCurveTo(-3.2, -7.2, 0, -8.2);
    ctx.quadraticCurveTo(3.2, -7.2, 8.4, -8.8);
    ctx.lineTo(6.2, -5.4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Thân túi da bầu đổ khối sáng–tối + đường khâu biên
    const pg = ctx.createRadialGradient(-3.0, -1.0, 1.2, 0, 1.0, 11.5);
    pg.addColorStop(0, wp.pouch);
    pg.addColorStop(0.65, wp.pouchDark);
    pg.addColorStop(1, "#0B0808");
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.moveTo(-6.2, -5.2);
    ctx.quadraticCurveTo(-11.4, 0.6, -7.8, 4.5);
    ctx.quadraticCurveTo(0, 6.4, 7.8, 4.5);
    ctx.quadraticCurveTo(11.4, 0.6, 6.2, -5.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Nếp nhăn rủ từ dây rút xuống thân túi
    ctx.strokeStyle = "rgba(0, 0, 0, 0.34)";
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(-3.6, -4.0); ctx.quadraticCurveTo(-5.2, -0.5, -4.2, 2.8);
    ctx.moveTo(3.6, -4.0); ctx.quadraticCurveTo(5.2, -0.5, 4.2, 2.8);
    ctx.stroke();

    // Dây rút vàng đồng bện + đầu bọc đồng bóng
    ctx.strokeStyle = wp.gold;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-6.4, -4.9);
    ctx.quadraticCurveTo(0, -3.4, 6.4, -4.9);
    ctx.stroke();
    ctx.strokeStyle = wp.goldHi;
    ctx.lineWidth = 0.65;
    ctx.beginPath();
    ctx.moveTo(-4.8, -4.7); ctx.quadraticCurveTo(0, -3.7, 4.8, -4.7);
    ctx.stroke();
    ctx.strokeStyle = wp.gold;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(0, -4.1); ctx.lineTo(-2.7, -1.0);
    ctx.moveTo(0, -4.1); ctx.lineTo(2.6, -0.7);
    ctx.stroke();
    ctx.fillStyle = wp.goldHi;
    ctx.beginPath();
    ctx.arc(-2.8, -0.9, 0.72, 0, Math.PI * 2);
    ctx.arc(2.7, -0.6, 0.72, 0, Math.PI * 2);
    ctx.fill();

    // Huy hiệu G Gringotts ánh kim mờ
    ctx.strokeStyle = "rgba(255, 232, 168, 0.66)";
    ctx.lineWidth = 0.95;
    ctx.beginPath();
    ctx.arc(0, 1.5, 2.1, 0.25 * Math.PI, 1.75 * Math.PI);
    ctx.lineTo(0.2, 1.5);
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
    // Gói bánh mì Tiên Lembas bọc lá Mallorn có gân lá bạc-xanh & góc bánh nướng vàng (50%–99%)
    const lp = getLotrPropPalette();
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(effScale, effScale);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Lá Mallorn bọc bánh có chuyển sắc & gân lá mảnh
    const lfG = ctx.createLinearGradient(-8.8, -4.0, 8.8, 4.0);
    lfG.addColorStop(0, lp.lembasLeaf);
    lfG.addColorStop(0.5, lp.isDark ? "#735834" : "#49A86A");
    lfG.addColorStop(1, lp.lembasLeaf);
    ctx.fillStyle = lfG;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-8.8, 0.2 + flap * 0.35);
    ctx.quadraticCurveTo(-4.0, -4.5, 0, -4.0);
    ctx.quadraticCurveTo(4.0, -4.5, 8.8, 0.2 - flap * 0.35);
    ctx.quadraticCurveTo(4.0, 4.5, 0, 4.0);
    ctx.quadraticCurveTo(-4.0, 4.5, -8.8, 0.2 + flap * 0.35);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Gân lá Mallorn chéo mảnh
    ctx.strokeStyle = "rgba(232, 250, 240, 0.45)";
    ctx.lineWidth = 0.65;
    ctx.beginPath();
    ctx.moveTo(-7.2, 0.1 + flap * 0.25); ctx.lineTo(-3.8, -1.6);
    ctx.moveTo(-7.2, 0.1 + flap * 0.25); ctx.lineTo(-3.8, 1.8);
    ctx.moveTo(7.2, 0.1 - flap * 0.25); ctx.lineTo(3.8, -1.6);
    ctx.moveTo(7.2, 0.1 - flap * 0.25); ctx.lineTo(3.8, 1.8);
    ctx.stroke();

    // Góc bánh Lembas vàng mật ong khắc chữ X ló nhẹ
    ctx.fillStyle = lp.lembas;
    ctx.strokeStyle = lp.lembasEdge;
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.moveTo(-3.7, -2.5);
    ctx.lineTo(3.7, -2.5);
    ctx.lineTo(2.9, 1.5);
    ctx.lineTo(-2.9, 1.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Dây lụa bạc buộc chéo gói bánh + nút thắt giữa
    ctx.strokeStyle = lp.lembasTie;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(-4.8, -2.8); ctx.lineTo(4.8, 2.8);
    ctx.moveTo(4.8, -2.8); ctx.lineTo(-4.8, 2.8);
    ctx.stroke();
    ctx.fillStyle = lp.lembasTie;
    ctx.beginPath(); ctx.arc(0, 0, 0.95, 0, Math.PI * 2); ctx.fill();

    ctx.restore();
    return;
  }
  if (isWizardSurface()) {
    // Cuộn thư da cừu mỏng phất phơ 3 sắc độ + nét chữ mực cổ + con dấu sáp nổi 3D
    const wp = getWizardPropPalette();
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(effScale, effScale);
    const pg = ctx.createLinearGradient(-8, -3, 8, 3);
    pg.addColorStop(0, "#FFF9E4");
    pg.addColorStop(0.55, wp.parchment);
    pg.addColorStop(1, wp.parchmentMid || wp.parchmentEdge);
    ctx.fillStyle = pg;
    ctx.strokeStyle = wp.inkSepia || "#3E2A19";
    ctx.lineWidth = 0.95;
    ctx.beginPath();
    ctx.moveTo(-8.2, -2.4);
    ctx.quadraticCurveTo(0, -3.2 + flap * 0.55, 8.2, -2.0 - flap * 0.45);
    ctx.lineTo(7.8, 2.6 - flap * 0.45);
    ctx.quadraticCurveTo(0, 1.8 + flap * 0.55, -8.4, 2.4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Dòng chữ mờ & dấu sáp nổi
    ctx.strokeStyle = "rgba(96, 62, 28, 0.45)";
    ctx.lineWidth = 0.55;
    ctx.beginPath();
    ctx.moveTo(-5.8, -0.8); ctx.lineTo(-2.4, -0.8 + flap * 0.2);
    ctx.moveTo(2.4, -0.5); ctx.lineTo(5.8, -0.6 - flap * 0.2);
    ctx.stroke();

    ctx.fillStyle = wp.wax;
    ctx.strokeStyle = "#340D0E";
    ctx.lineWidth = 0.55;
    ctx.beginPath();
    ctx.arc(0, 0.1 + flap * 0.18, 1.65, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = wp.waxHi;
    ctx.beginPath();
    ctx.arc(-0.45, -0.35 + flap * 0.18, 0.52, 0, Math.PI * 2);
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
    const cp = getChiikawaPropPalette();
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(effScale, effScale);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (let s = 0; s < 2; s++) {
      const sp = ((clock * 0.95) + s * 0.5) % 1;
      const sx = (s === 0 ? -2.8 : 2.6) + Math.sin(sp * Math.PI * 2 + s) * 1.1;
      const sy = -5.4 - sp * 8.5;
      const sa = Math.sin(sp * Math.PI) * 0.68;
      if (sa > 0.04) {
        ctx.strokeStyle = cp.isDark ? `rgba(232,244,255,${sa.toFixed(2)})` : `rgba(128,108,96,${sa.toFixed(2)})`;
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(sx, sy + 2.4);
        ctx.quadraticCurveTo(sx - 1.2, sy, sx + 0.6, sy - 2.2);
        ctx.stroke();
      }
    }
    ctx.fillStyle = cp.isDark ? "#5CB3F8" : "#E85B5B";
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.25;
    ctx.beginPath(); ctx.arc(0, -1.0, 7.0, 0, Math.PI); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#FCE39A";
    ctx.beginPath(); ctx.ellipse(0, -1.0, 7.0, 2.3, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath(); ctx.arc(-2.6, -1.2, 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#F48BA3";
    ctx.beginPath(); ctx.arc(-2.6, -1.2, 0.7, 0, Math.PI * 2); ctx.fill();
    const liftY = -6.8 - slurpLift * 2.2;
    ctx.strokeStyle = "#F2BC3D";
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(0.2, -1.4); ctx.quadraticCurveTo(noodleDir * 1.4, liftY * 0.6, noodleDir * 2.2, liftY);
    ctx.moveTo(2.0, -1.4); ctx.quadraticCurveTo(noodleDir * 2.8, liftY * 0.6, noodleDir * 2.5, liftY);
    ctx.stroke();
    ctx.strokeStyle = "#8A5628";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-0.5, liftY + 1.2); ctx.lineTo(noodleDir * 7.2, liftY - 2.4);
    ctx.moveTo(-0.2, liftY + 2.6); ctx.lineTo(noodleDir * 7.4, liftY - 0.6);
    ctx.stroke();
    ctx.restore();
    return;
  }
  if (isLotrSurface()) {
    // Gói bánh mì Tiên Lembas mở lá Mallorn có gân lá & viền bánh nướng mật ong!
    const lp = getLotrPropPalette();
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(effScale, effScale);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Lá gói Mallorn mở xòe nhún nhẹ theo nhịp gặm
    const leafBob = slurpLift * 0.45;
    ctx.fillStyle = lp.lembasLeaf;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(-9.0, 2.2 + leafBob);
    ctx.quadraticCurveTo(-5.8, -4.8, 0, -2.8);
    ctx.quadraticCurveTo(5.8, -4.8, 9.0, 2.2 + leafBob);
    ctx.quadraticCurveTo(0, 6.4, -9.0, 2.2 + leafBob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = "rgba(232, 250, 240, 0.42)";
    ctx.lineWidth = 0.65;
    ctx.beginPath();
    ctx.moveTo(-7.2, 2.2); ctx.quadraticCurveTo(-2.5, 3.6, 0, 3.8);
    ctx.moveTo(7.2, 2.2); ctx.quadraticCurveTo(2.5, 3.6, 0, 3.8);
    ctx.stroke();

    // Miếng bánh Lembas nướng vàng mật ong viền sém giòn
    const biteY = -slurpLift * 2.4;
    ctx.save();
    ctx.translate(0, biteY);
    const lmG = ctx.createLinearGradient(-5.2, -5.6, 5.2, 2.0);
    lmG.addColorStop(0, "#F6DE9C");
    lmG.addColorStop(0.55, lp.lembas);
    lmG.addColorStop(1, lp.lembasEdge);
    ctx.fillStyle = lmG;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(-5.2, -5.6, 10.4, 7.6, 1.6);
    ctx.fill();
    ctx.stroke();

    // Đường khắc chữ X truyền thống & viền nướng bên trong
    ctx.strokeStyle = lp.lembasEdge;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-3.6, -4.2); ctx.lineTo(3.6, 0.6);
    ctx.moveTo(3.6, -4.2); ctx.lineTo(-3.6, 0.6);
    ctx.stroke();
    ctx.restore();

    // Vụn bánh vàng bay nhẹ khi gặm
    const cr = (clock * 3.2) % 1;
    ctx.fillStyle = "#F5D98E";
    ctx.beginPath();
    ctx.arc(noodleDir * (3.2 + cr * 2.5), -2.5 - cr * 3.1, 0.9, 0, Math.PI * 2);
    ctx.arc(noodleDir * (1.4 + cr * 1.6), -4.2 - cr * 2.3, 0.68, 0, Math.PI * 2);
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

    // Vành miệng vạc dày 3D & nước dùng Phúc Lạc Dược vàng óng sủi bọt
    ctx.fillStyle = wp.cauldronHi;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.ellipse(0, -4.4, 6.2, 2.55, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    const brothG = ctx.createRadialGradient(-1.2, -4.8, 0.5, 0, -4.4, 5.2);
    brothG.addColorStop(0, "#FFF6B2");
    brothG.addColorStop(0.55, "#FFD654");
    brothG.addColorStop(1, "#D6941E");
    ctx.fillStyle = brothG;
    ctx.beginPath();
    ctx.ellipse(0, -4.4, 5.1, 1.85, 0, 0, Math.PI * 2);
    ctx.fill();
    // 2 bọt sủi nhỏ trên mặt nước dùng
    const bRad = 0.7 + 0.35 * Math.sin(clock * 6.4);
    ctx.fillStyle = "rgba(255, 254, 232, 0.85)";
    ctx.beginPath();
    ctx.arc(-2.1, -4.5, bRad, 0, Math.PI * 2);
    ctx.arc(2.2, -4.1, 0.65, 0, Math.PI * 2);
    ctx.fill();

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

    // Phản quang gang bóng + huy hiệu sao 4 cánh đồng cổ trên thân vạc
    ctx.strokeStyle = "rgba(255, 255, 255, 0.24)";
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-4.6, -2.0);
    ctx.quadraticCurveTo(-5.2, 1.2, -3.2, 3.8);
    ctx.stroke();

    ctx.fillStyle = wp.gold;
    ctx.beginPath();
    ctx.moveTo(0, -0.5); ctx.quadraticCurveTo(0.35, 1.1, 1.8, 1.3);
    ctx.quadraticCurveTo(0.35, 1.5, 0, 3.0); ctx.quadraticCurveTo(-0.35, 1.5, -1.8, 1.3);
    ctx.quadraticCurveTo(-0.35, 1.1, 0, -0.5);
    ctx.closePath();
    ctx.fill();

    // Vành miệng vạc bằng sắt đúc có 2 đinh tán đồng
    ctx.fillStyle = wp.cauldronHi;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.roundRect(-6.8, -5.2, 13.6, 1.8, 0.9);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = wp.gold;
    ctx.beginPath();
    ctx.arc(-4.6, -4.3, 0.55, 0, Math.PI * 2);
    ctx.arc(4.6, -4.3, 0.55, 0, Math.PI * 2);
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
  const nextTier = budgetCat.ratio < 0.5 ? 0 : budgetCat.ratio < 1.0 ? 1 : 2;
  const prevTier = budgetCat._prevTier;
  budgetCat._prevTier = nextTier;
  if (prevTier !== undefined && prevTier !== nextTier) {
    budgetCat.hopTimer = 0.48;
    budgetCat.wakeTimer = Math.max(budgetCat.wakeTimer || 0, 6.0);
  }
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
        charId: () => (isLotrSurface() ? getLotrCharForSlot("budget", budgetCat.ratio) : (budgetCat.ratio < 0.5 ? "usagi" : budgetCat.ratio < 1.0 ? "chiikawa" : "hachiware")),
        onTap: () => {
          budgetCat.wakeTimer = 8.5;
          budgetCat.bellyTimer = 0;
          budgetCat.hopTimer = 0.24;
          if (budgetCat.ratio < 0.5) {
            budgetCat.tapAction = "countMoney";
            budgetCat.tapDuration = 3.6;
            budgetCat.tapTimer = 3.6;
            SFX.catCoin(isLotrSurface() ? getLotrCharForSlot("budget", budgetCat.ratio) : "usagi");
          } else if (budgetCat.ratio < 1.0) {
            budgetCat.tapAction = "eatNoodle";
            budgetCat.tapDuration = 4.2;
            budgetCat.tapTimer = 4.2;
            SFX.catMeow("sad", isLotrSurface() ? "sam" : "chiikawa");
          } else {
            budgetCat.tapAction = "shakeWallet";
            budgetCat.tapDuration = 3.8;
            budgetCat.tapTimer = 3.8;
            SFX.catMeow("sad", isLotrSurface() ? "gollum" : "hachiware");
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
          if (budgetCat.ratio < 0.5) SFX.catMeow("happy", isLotrSurface() ? getLotrCharForSlot("budget", budgetCat.ratio) : "usagi");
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
      const ch = 50;
      const dpr = typeof getAppRenderDpr === "function" ? getAppRenderDpr(3) : Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
        canvas.width = Math.round(cw * dpr);
        canvas.height = Math.round(ch * dpr);
      }
      const ctx = canvas.getContext("2d");
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cw, ch);

      const r = budgetCat.ratio;
      const budgetCkChar = r < 0.5 ? "usagi" : r < 1.0 ? "chiikawa" : "hachiware";
      const budgetLotrChar = getLotrCharForSlot("budget", r);
      const budgetWzChar = getWizardCharForSlot("budget", r);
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

      const _isCkB = isChiikawaSurface();
      const baseGroundY = _isCkB ? 48.6 : 44.6;
      const pushGroundY = _isCkB ? 48.6 : 44.2;
      const pullGroundY = _isCkB ? 48.4 : 43.2;

      const strainTiltVal = isPullMode ? pullTiltVal : isPushMode ? pushTiltVal : 0;
      const strainSqVal = isPullMode ? pullSqVal : isPushMode ? pushSqVal : 0;
      const strainEarVal = isPullMode ? pullEarVal : isPushMode ? pushEarVal : 0.2;
      const strainShiftX = isPullMode ? pullShiftX : isPushMode ? pushShiftX : 0;
      const strainGroundY = isPullMode ? pullGroundY : isPushMode ? pushGroundY : baseGroundY;
      const strainFaceDir = isPullMode ? 0.78 : isPushMode ? -0.82 : 0;
      const strainIntensity = isPullMode ? pullHeave : isPushMode ? pushPulse : 0;

      const minSafeIdleX = (isLotrSurface() || isWizardSurface()) && r < 0.5 ? 38 : 26;
      const baseIdleX = r >= 1.0
        ? Math.max(44, cw - 28)
        : isPullMode
        ? Math.max(26, rawEdgeX - 19.6)
        : isPushMode
        ? Math.min(cw - 24, Math.max(26, rawEdgeX + 21.4))
        : Math.max(minSafeIdleX, Math.min(cw - 26, rawEdgeX + (rawEdgeX > 12 ? 20 : 0)));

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

      const isNightSleep = typeof isLateNightHour === "function" && isLateNightHour() && budgetCat.wakeTimer <= 0;
      if (isChiikawaSurface() && r < 0.5 && !isNightSleep && !budgetCat.isPetting && budgetCat.bellyTimer <= 0 && budgetCat.tapTimer <= 0) {
        budgetCat._usagiShoutCd = (budgetCat._usagiShoutCd ?? 3.2) - dt;
        if (budgetCat._usagiShoutCd <= 0) {
          budgetCat._usagiShoutCd = 5.4 + Math.random() * 2.6;
          budgetCat.hopTimer = 0.24;
          SFX.catMeow("normal", "usagi");
        }
      }
      const wakeHop = budgetCat.hopTimer > 0 ? Math.sin((budgetCat.hopTimer / 0.24) * Math.PI) * 2.4 : 0;
      const groundY = baseGroundY - wakeHop;
      const { outlineCol: propInk } = getExactNoriPalette();

      const drawRichHappyFace = (c, pal, isChaoticGrin = false) => {
        if (pal && pal.id === "usagi") {
          [-4.45, 4.45].forEach((ex) => {
            drawChiikawaExactEye(c, pal, ex, -0.95, 2.02, 2.12, false);
          });
          drawChiikawaMouth(c, pal, isChaoticGrin
            ? { type: "usagiGrin", my: 0.48, w: 2.25 }
            : { type: "w", my: 0.56, w: 1.95 });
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
        const isCkFrugal = pal && pal.id === "chiikawa";
        if (!isChiikawaSurface()) {
          c.fillStyle = pal.cheek;
          c.globalAlpha = 0.62;
          c.beginPath();
          c.ellipse(-8.4, 1.7, 2.05, 1.2, 0, 0, Math.PI * 2);
          c.ellipse(8.4, 1.7, 2.05, 1.2, 0, 0, Math.PI * 2);
          c.fill();
          c.globalAlpha = 1;
        }

        const rX = isCkFrugal ? 2.15 : 2.0;
        const rY = isCkFrugal ? 2.22 : 2.2;
        [isCkFrugal ? -4.90 : -5.7, isCkFrugal ? 4.90 : 5.7].forEach((ex) => {
          const ey = isCkFrugal ? -0.95 : -0.15;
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
        if (!isChiikawaSurface()) {
          c.fillStyle = pal.cheek;
          c.globalAlpha = 0.55;
          c.beginPath();
          c.ellipse(-8.4, 1.8, 2.0, 1.2, 0, 0, Math.PI * 2);
          c.ellipse(8.4, 1.8, 2.0, 1.2, 0, 0, Math.PI * 2);
          c.fill();
          c.globalAlpha = 1;
        } else if (pal && pal.id === "hachiware") {
          // Sọc xanh lo lắng đổ bóng trên trán Hachiware khi hết sạch tiền (>=100%)!
          drawChiikawaGloomLines(c, 0, -5.0, 0.92);
        }
        if (isChiikawaSurface()) {
          [-4.90, 4.90].forEach((ex) => {
            drawChiikawaExactEye(c, pal, ex, -0.95, 2.12, 2.20, false);
            c.fillStyle = "rgba(148, 222, 255, 0.92)";
            c.beginPath();
            c.ellipse(ex, 1.25, 1.55, 0.72, 0, 0, Math.PI * 2);
            c.fill();
          });
        } else {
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
        }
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
        if (!isChiikawaSurface()) {
          c.fillStyle = pal.cheek;
          c.globalAlpha = 0.78;
          c.beginPath();
          c.ellipse(-8.4, 1.65, 2.25, 1.25, 0, 0, Math.PI * 2);
          c.ellipse(8.4, 1.65, 2.25, 1.25, 0, 0, Math.PI * 2);
          c.fill();
          c.globalAlpha = 1;
        }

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
            if (isLotrSurface() && typeof fillNoriLotrClippedSleeve === "function") {
              fillNoriLotrClippedSleeve(ctx, budgetLotrChar, p.rw, p.rh, "y");
            }
            if (isWizardSurface() && typeof fillNoriWizardClippedSleeve === "function") {
              fillNoriWizardClippedSleeve(ctx, budgetWzChar, p.rw, p.rh, "y");
            }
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
          chiikawaExpr: (r >= 1.0 && isChiikawaSurface()) ? "sadWet" : (pm > 0.25 ? "pet" : (isStrainMode ? "strain" : "frugal")),
          chiikawaClock: budgetCat.clock,
          chiikawaSweatSide: isPullMode ? -1 : 1,
          lotrChar: budgetLotrChar,
          wizardChar: budgetWzChar,
          x: petX,
          y: petY,
          faceDir: strainFaceDir * strainRem,
          squash: petSq,
          tilt: petTilt,
          earDroop: 0.22 * pm + strainEarVal * (1 - pm),
          skipHat: pm > 0.35,
          skipVisor: pm > 0.35,
          lotrSkipEyes: pm > 0.25,
          showShadow: false,
          extraPass: strainRem > 0.05 ? (mode, pal, outlineCol, rx, ry) => drawStrainPaws(mode, pal, outlineCol, rx, ry, strainRem) : null,
          faceDraw: pm > 0.25 ? drawPettingHappyFace : (c, pal) => (isStrainMode ? drawStrainEffortFace(c, pal, isPullMode ? -1 : 1) : drawFrugalFace(c, pal)),
        });
        if (r < 0.5) {
          if (isChiikawaSurface()) {
            drawCashBundleMini(ctx, Math.min(cw - 14, petX + 22), petY - 5.0, 0, propInk, 0.92, 1.0);
          } else if (isLotrSurface() || isWizardSurface()) {
            drawCashBundleMini(ctx, Math.max(14, petX - 22), petY - 3.6, 0, propInk, 0.92, 1.0);
          } else {
            drawCashBundleMini(ctx, petX + Math.sin(petTilt) * 21.5, petY - Math.cos(petTilt) * 23.8 + pm * 2.1, petTilt * 0.95, propInk, 1.0, 1.0);
          }
          drawMoneyPileBed(ctx, petX, 48.2, pm, propInk, budgetCat.clock, "front");
        } else if (r < 1.0) {
          drawThinCashMini(ctx, petX + Math.sin(petTilt) * 21.5, petY - Math.cos(petTilt) * 22.8 + pm * 2.1, petTilt * 0.95, propInk, 1.0, 1.0, budgetCat.clock * 4.2);
          drawSparseBillsBed(ctx, petX, 48.2, pm, propInk, budgetCat.clock, "front");
        } else {
          const wDist = _isCkB ? 27.6 : 21.5;
          const wx = petX + Math.sin(petTilt) * (_isCkB ? 26.8 : 20.5);
          const wy = petY - Math.cos(petTilt) * wDist + pm * 2.1;
          drawLeatherWalletMini(ctx, wx, wy, petTilt * 0.95, propInk, _isCkB ? 0.92 : 1.0, 1.0);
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
            lotrChar: budgetLotrChar,
            wizardChar: budgetWzChar,
            x: cx,
            y: _isCkB ? 48.2 : (r < 0.5 ? 46.2 - 5.0 * richPileMix : r < 1.0 ? 46.2 - 1.6 * sparseBedMix : 46.2),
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
            chiikawaExpr: (r >= 1.0 && isChiikawaSurface()) ? "sadWet" : (!isExitingBelly ? "pet" : (r < 0.5 ? "happy" : (isStrainMode ? "strain" : "frugal"))),
            chiikawaClock: budgetCat.clock,
            lotrChar: budgetLotrChar,
          wizardChar: budgetWzChar,
            lotrSkipEyes: !isExitingBelly,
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
          if (isLotrSurface() || isWizardSurface()) {
            const sideX = Math.max(14, cx - 22);
            const sideY = baseGroundY - 3.8 * richPileMix - 3.6;
            const px = sideX;
            const py = sideY + (42.6 - sideY) * propBesideMix;
            drawCashBundleMini(ctx, px, py, -0.12 * propBesideMix, propInk, 0.92, 1.0);
          } else {
            const headY = baseGroundY - 3.8 * richPileMix - 23.8;
            const restX = Math.max(15, Math.min(cw - 15, cx + fallDir * 24));
            const restY = 42.6;
            const px = cx + (restX - cx) * propBesideMix;
            const py = headY + (restY - headY) * propBesideMix - arcLift - landingBounce;
            const pRot = fallDir * 0.22 * propBesideMix;
            drawCashBundleMini(ctx, px, py, pRot, propInk, 0.94, 1.0);
          }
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
          chiikawaExpr: activeCount > 0.25 ? "usagiGrin" : "happy",
          chiikawaClock: budgetCat.clock,
          chiikawaArmMode: blend > 0.2 ? "countMoney" : "",
          lotrChar: budgetLotrChar,
          wizardChar: budgetWzChar,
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
              if (isLotrSurface() && typeof fillNoriLotrClippedSleeve === "function") {
                fillNoriLotrClippedSleeve(ctx, budgetLotrChar, 2.2 * blend, 4.4 * blend, "y");
              }
              if (isWizardSurface() && typeof fillNoriWizardClippedSleeve === "function") {
                fillNoriWizardClippedSleeve(ctx, budgetWzChar, 2.2 * blend, 4.4 * blend, "y");
              }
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

        const _isSideBundle = isLotrSurface() || isWizardSurface();
        const headX = _isSideBundle ? Math.max(14, cx - 22) : cx;
        const headY = _isSideBundle ? baseGroundY - 3.6 : baseGroundY - 23.8;
        const handX = cx + 19;
        const handY = 39.2 - bob * 0.4;
        const arcLift = Math.sin(blend * Math.PI) * (_isSideBundle ? 4.2 : 7.5);
        const bx = headX + (handX - headX) * blend;
        const by = headY + (handY - headY) * blend - arcLift;
        const bRot = (-0.12 + flick * 0.14) * blend;
        drawCashBundleMini(ctx, bx, by, bRot, propInk, (_isSideBundle ? 0.92 : 1) - 0.08 * blend, 1);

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
          chiikawaExpr: blend > 0.3 ? "chew" : "frugal",
          chiikawaClock: budgetCat.clock,
          chiikawaArmMode: blend > 0.2 ? "eatNoodle" : "",
          chiikawaCupSide: cupSide,
          lotrChar: budgetLotrChar,
          wizardChar: budgetWzChar,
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
                if (isLotrSurface() && typeof fillNoriLotrClippedSleeve === "function") {
                  fillNoriLotrClippedSleeve(ctx, budgetLotrChar, rw, rh, "y");
                }
                if (isWizardSurface() && typeof fillNoriWizardClippedSleeve === "function") {
                  fillNoriWizardClippedSleeve(ctx, budgetWzChar, rw, rh, "y");
                }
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
          chiikawaExpr: "sadWet",
          chiikawaClock: budgetCat.clock,
          chiikawaArmMode: holdMix > 0.15 ? "shakeWallet" : "",
          lotrChar: budgetLotrChar,
          wizardChar: budgetWzChar,
          lotrSkipEyes: shakeEnv > 0.35,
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
                if (isLotrSurface() && typeof fillNoriLotrClippedSleeve === "function") {
                  fillNoriLotrClippedSleeve(ctx, budgetLotrChar, p.rw, p.rh, "y");
                }
                if (isWizardSurface() && typeof fillNoriWizardClippedSleeve === "function") {
                  fillNoriWizardClippedSleeve(ctx, budgetWzChar, p.rw, p.rh, "y");
                }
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
        const idleWy = _isCkB ? baseGroundY - 27.8 : baseGroundY - 21.5;
        const leftWx = cx - 24.5;
        const leftWy = _isCkB ? 33.6 : 30.8;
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
            } else if (isChiikawaSurface()) {
              // Ví rỗng tuếch -> CHỈ rơi bụi xám & sợi bụi tơ bay lơ lửng (KHÔNG rơi tiền xu!)
              ctx.save();
              ctx.globalAlpha = dAlpha;
              if (d === 1) {
                // Cụm bông bụi xám nhỏ bay lơ lửng
                ctx.fillStyle = "rgba(176, 170, 162, 0.86)";
                ctx.strokeStyle = "rgba(112, 104, 98, 0.65)";
                ctx.lineWidth = 0.65;
                ctx.beginPath();
                ctx.arc(dx - 1.1, dy, 1.35, 0, Math.PI * 2);
                ctx.arc(dx + 1.0, dy - 0.5, 1.2, 0, Math.PI * 2);
                ctx.arc(dx + 0.2, dy + 0.9, 1.15, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
              } else {
                // Hạt bụi xám mịn rơi lất phất
                ctx.fillStyle = d % 2 === 0 ? "rgba(160, 152, 144, 0.88)" : "rgba(192, 185, 176, 0.82)";
                ctx.beginPath();
                ctx.arc(dx, dy, d % 2 === 0 ? 1.45 : 1.05, 0, Math.PI * 2);
                ctx.fill();
              }
              ctx.restore();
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
          lotrChar: budgetLotrChar,
          wizardChar: budgetWzChar,
          x: cx,
          y: _isCkB ? 49.6 : 46.8,
          clock: budgetCat.clock,
          showShadow: false,
        });
      } else if (r < 0.5) {
        // Usagi chuẩn anime: đứng sát đáy khung 50px + nhảy double-hop "Yaha!" gọn trong dòng (không bao giờ bay khỏi khung!)
        const usagiCycle = isChiikawaSurface() ? (budgetCat.clock % 6.2) : 99;
        let usagiDeadpanHop = 0;
        let usagiSq = 0;
        let usagiTilt = 0;
        let usagiJitterX = 0;
        if (isChiikawaSurface()) {
          if (usagiCycle < 0.34) {
            const p = usagiCycle / 0.34;
            usagiDeadpanHop = Math.sin(p * Math.PI) * 3.2;
            usagiSq = Math.sin(p * Math.PI) * 0.075 - (p > 0.84 ? (p - 0.84) * 0.45 : 0);
            usagiTilt = Math.sin(p * Math.PI) * 0.09;
          } else if (usagiCycle >= 0.38 && usagiCycle < 0.72) {
            const p = (usagiCycle - 0.38) / 0.34;
            usagiDeadpanHop = Math.sin(p * Math.PI) * 2.4;
            usagiSq = Math.sin(p * Math.PI) * 0.06 - (p > 0.84 ? (p - 0.84) * 0.40 : 0);
            usagiTilt = -Math.sin(p * Math.PI) * 0.085;
          } else if (usagiCycle >= 3.2 && usagiCycle < 4.5) {
            // Nhún lắc tự đắc "Fufufu"
            usagiTilt = Math.sin(budgetCat.clock * 7.4) * 0.08;
            usagiDeadpanHop = Math.abs(Math.sin(budgetCat.clock * 7.4)) * 1.1;
          } else if (usagiCycle >= 5.2 && usagiCycle < 5.7) {
            // Rung tăng động năng lượng vô cực kiểu Usagi!
            usagiJitterX = Math.sin(budgetCat.clock * 54) * 1.1;
            usagiSq = -0.04;
          }
        }
        const catY = isChiikawaSurface()
          ? (baseGroundY - wakeHop * 0.45 - usagiDeadpanHop)
          : (groundY - usagiDeadpanHop);
        const usagiSmug = isChiikawaSurface() && usagiDeadpanHop < 0.8 && (budgetCat.clock % 6.2) >= 2.8 && (budgetCat.clock % 6.2) < 4.8;
        drawExactNoriBase(ctx, {
          chiikawaChar: budgetCkChar,
          chiikawaExpr: (() => {
            if (usagiDeadpanHop > 1.2 || budgetCat.hopTimer > 0.04) return "usagiGrin";
            const uSlot = Math.floor(budgetCat.clock / 3.4) % 6;
            if (uSlot === 1) return "happyOpen";
            if (uSlot === 2) return "smug";
            if (uSlot === 3) return "whistle";
            if (uSlot === 4) return "crownSmug";
            if (uSlot === 5) return "usagiGrin";
            return usagiSmug ? "smug" : "normal";
          })(),
          chiikawaClock: budgetCat.clock,
          lotrChar: budgetLotrChar,
          wizardChar: budgetWzChar,
          x: cx + usagiJitterX,
          y: catY,
          faceDir: 0,
          squash: usagiSq,
          tilt: usagiTilt,
          earDroop: usagiDeadpanHop > 1 ? -0.16 : 0,
          showShadow: false,
          showSaber: true,
          saberSide: 1,
          faceDraw: (c, pal) => {
            const usagiGrinNow = usagiDeadpanHop > 1.2 || budgetCat.hopTimer > 0.04;
            drawRichHappyFace(c, pal, usagiGrinNow);
            if (usagiSmug && pal && pal.id === "usagi") {
              c.strokeStyle = pal.mouthLine;
              c.lineWidth = 1.45;
              c.lineCap = "round";
              c.beginPath();
              c.moveTo(-4.8, 5.2);
              c.quadraticCurveTo(0, 6.9, 4.4, 5.0);
              c.moveTo(4.8, 5.4);
              c.quadraticCurveTo(0, 7.1, -4.4, 5.4);
              c.stroke();
            }
          },
        });
        if (isChiikawaSurface()) {
          drawCashBundleMini(ctx, Math.min(cw - 14, cx + 22), groundY - 5.0, 0, propInk, 0.92, 1);
        } else if (isLotrSurface() || isWizardSurface()) {
          drawCashBundleMini(ctx, Math.max(14, cx - 22), catY - 3.6, 0, propInk, 0.92, 1);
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
          chiikawaExpr: pullHeave > 0.45 ? "strain" : "grimace",
          chiikawaClock: budgetCat.clock,
          chiikawaArmMode: "pull",
          chiikawaSweatSide: -1,
          lotrChar: budgetLotrChar,
          wizardChar: budgetWzChar,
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
        const billY = catY - Math.cos(pullTiltVal) * (isChiikawaSurface() ? 24.4 : 22.8) - pullSqVal * 12;
        drawThinCashMini(ctx, billX, billY, pullTiltVal * 0.92 + pullHeave * 0.05, propInk, 1.0, 1.0, budgetCat.clock * 5.2);
      } else if (isPushMode) {
        // 50%–~84%: Nori đứng ngay bên phải mép thanh hạn mức, tì cả 2 tay thẳng vào thành thanh đẩy ngược về bên trái, trên đầu vẫn đội tờ tiền mỏng!
        const catX = cx + pushShiftX;
        const catY = pushGroundY - wakeHop;
        drawStrainMarks(catX, catY, 1, pushPulse, 1.0);
        drawExactNoriBase(ctx, {
          chiikawaChar: budgetCkChar,
          chiikawaExpr: pushPulse > 0.45 ? "strain" : "grimace",
          chiikawaClock: budgetCat.clock,
          chiikawaArmMode: "push",
          chiikawaSweatSide: 1,
          lotrChar: budgetLotrChar,
          wizardChar: budgetWzChar,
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
        const billY = catY - Math.cos(pushTiltVal) * (isChiikawaSurface() ? 24.4 : 22.8) - pushSqVal * 12;
        drawThinCashMini(ctx, billX, billY, pushTiltVal * 0.92 - pushPulse * 0.04, propInk, 1.0, 1.0, budgetCat.clock * 4.8);
      } else {
        // >= 100%: Hachiware CHỈ giữ đúng 1 biểu cảm buồn rưng rưng (sad wet cat) bên chiếc ví rỗng!
        const brokeSigh = isChiikawaSurface() ? Math.sin(budgetCat.clock * 1.9) : 0;
        drawExactNoriBase(ctx, {
          chiikawaChar: budgetCkChar,
          chiikawaExpr: "sadWet",
          chiikawaClock: budgetCat.clock,
          lotrChar: budgetLotrChar,
          wizardChar: budgetWzChar,
          x: cx,
          y: groundY,
          squash: isChiikawaSurface() ? -0.03 + brokeSigh * 0.02 : 0,
          tilt: isChiikawaSurface() ? -0.03 + brokeSigh * 0.02 : 0,
          earDroop: 0.45,
          showShadow: false,
          showSaber: true,
          saberSide: -1,
          faceDraw: drawTearyBrokeFace,
        });
        if (isChiikawaSurface()) {
          const hwTilt = -0.03 + brokeSigh * 0.02;
          const hwSq = -0.03 + brokeSigh * 0.02;
          const wx = cx + Math.sin(hwTilt) * 27.2;
          const wy = groundY - Math.cos(hwTilt) * (27.8 + hwSq * 18);
          drawLeatherWalletMini(ctx, wx, wy, hwTilt * 0.95, propInk, 0.92, 1);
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
      charId: () => (isLotrSurface() ? getLotrCharForSlot("hunter") : "hachiware"),
      shouldIgnore: (e) => Boolean(e.target && e.target.closest && e.target.closest(".toolbar")),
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
      const dpr = typeof getAppRenderDpr === "function" ? getAppRenderDpr(3) : Math.min(window.devicePixelRatio || 1, 2);
      const _hCh = isChiikawaSurface() ? 46 : 40;
      const _hStage = document.getElementById("hunterCatStage");
      if (_hStage && state.catEnabled !== false) _hStage.style.paddingTop = isChiikawaSurface() ? "39px" : "34px";
      if (canvas.style.height !== _hCh + "px") canvas.style.height = _hCh + "px";
      if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(_hCh * dpr)) {
        canvas.width = Math.round(cw * dpr);
        canvas.height = Math.round(_hCh * dpr);
      }
      const ctx = canvas.getContext("2d");
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cw, _hCh);

      const cx = Math.max(42, Math.min(cw - 130, cw * 0.28));
      const groundY = isChiikawaSurface() ? 43.8 : 35.5;
      const isPet = hunterCat.isPetting;
      const isCeleb = !isPet && hunterCat.phase === "celebrate";
      const isCkHunt = isChiikawaSurface();
      const isNightSleepy = typeof isLateNightHour === "function" && isLateNightHour();
      const isTapYawn = !isPet && !isCeleb && hunterCat.phase === "tired";
      const isCkNightDoze = isCkHunt && !isPet && !isCeleb && !isTapYawn && isNightSleepy;
      const isTired = isTapYawn || (!isCkHunt && !isPet && !isCeleb && isNightSleepy);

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

      // Sau 23h: Hachiware vừa nhắm mắt lim dim (nightDoze) vừa đánh máy đều tay; CHỈ khi bấm vào (isTapYawn) mới ngáp!
      const tapCycle = hunterCat.clock * ((isTired || isCkNightDoze) ? 12.5 : 22);
      const leftSlap = Math.sin(tapCycle) > 0 ? 1 : 0;
      const rightSlap = leftSlap ? 0 : 1;
      const yawnWave = isTapYawn
        ? Math.max(0, Math.sin(hunterCat.timer * 2.2))
        : (!isCkHunt && isNightSleepy ? Math.max(0, Math.sin(hunterCat.clock * 1.15) - 0.35) / 0.65 : 0);
      const yawnOpen = isTired ? Math.pow(yawnWave, 0.75) : 0;
      const hopY = isPet
        ? 0
        : isCeleb
        ? Math.pow(Math.abs(Math.sin(hunterCat.timer * 10.5)), 0.78) * (isCkHunt ? 4.4 : 5.5)
        : isTired
        ? -0.4 + yawnOpen * 0.8
        : isCkNightDoze
        ? 0
        : Math.abs(Math.sin(tapCycle * 0.5)) * 0.55;

      drawExactNoriBase(ctx, {
        chiikawaChar: "hachiware",
        chiikawaExpr: (() => {
          if (isPet) return "gentleSmile";
          if (isTapYawn) return "sleepyPajama";
          if (isCkNightDoze) return "nightDoze";
          if (isCeleb) return Math.floor(hunterCat.clock * 1.4) % 3 === 0 ? "bigLaugh" : Math.floor(hunterCat.clock * 1.4) % 3 === 1 ? "openCheer" : "joyTongue";
          const hSlot = Math.floor(hunterCat.clock / 3.8) % 6;
          if (hSlot === 1) return "lickFocus";
          if (hSlot === 2) return "focusBlep";
          if (hSlot === 3) return "gentleSmile";
          if (hSlot === 4) return "shy";
          if (hSlot === 5) return "sweatNervous";
          return "normal";
        })(),
        chiikawaClock: hunterCat.clock,
        chiikawaArmMode: isPet ? "" : (isCeleb ? "celebrate" : (isTapYawn && isCkHunt && yawnOpen > 0.32 ? "sleepyStretch" : "type")),
        chiikawaLeftSlap: leftSlap,
        chiikawaRightSlap: rightSlap,
        chiikawaYawn: yawnOpen,
        ry: isCkHunt ? 9.1 : 9.7,
        lotrChar: getLotrCharForSlot("hunter"),
        wizardChar: getWizardCharForSlot("hunter"),
        lotrPetting: isPet,
        lotrOpenMouth: isTired || isCeleb,
        lotrMouthY: isPet ? 1.75 : 0.8,
        x: cx,
        y: groundY - hopY,
        faceDir: isPet || isCeleb || (isCkHunt && isTapYawn) ? 0 : (isCkHunt ? (isCkNightDoze ? 1.0 : 0.92) : 0.65),
        chiikawaLookY: isPet || isCeleb || (isCkHunt && isTapYawn) ? 0 : (isCkNightDoze ? 0.42 : 0.34),
        skipHat: isPet,
        skipVisor: isPet,
        showSaber: isCeleb,
        saberSide: -1,
        saberSwing: Math.sin(hunterCat.timer * 18) * 0.32,
        squash: isPet ? -0.1 + Math.sin(hunterCat.clock * 3.0) * 0.022 : isTired ? (isCkHunt ? Math.sin(hunterCat.clock * 3.2) * 0.018 : yawnOpen * 0.08) : isCkNightDoze ? 0 : (isCkHunt ? (isCeleb ? Math.cos(hunterCat.timer * 21) * 0.06 : -Math.abs(Math.sin(tapCycle * 0.5)) * 0.032) : 0),
        earDroop: isPet ? 0.22 : isTired ? (isCkHunt ? 0.08 : 0.28 + yawnOpen * 0.22) : 0,
        tilt: isPet ? Math.sin(hunterCat.clock * 6.8) * 0.055 : isTired ? (isCkHunt ? Math.sin(hunterCat.clock * 2.8) * 0.045 : -0.05 * yawnOpen) : isCkNightDoze ? (0.088 + Math.sin(hunterCat.clock * 2.2) * 0.024) : (isCkHunt ? (isCeleb ? Math.sin(hunterCat.timer * 10.5) * 0.12 : 0.065 + Math.sin(tapCycle * 0.5) * 0.016) : 0),
        showShadow: false,
        extraPass: (mode, pal, outlineCol, rx, ry) => {
          const applyShape = (rw0, rh0) => {
            if (mode === "outline") {
              ctx.fillStyle = outlineCol;
              ctx.strokeStyle = outlineCol;
              ctx.lineWidth = isChiikawaSurface() ? 3.2 : 4.2;
              ctx.stroke();
              ctx.fill();
            } else {
              ctx.fillStyle = pal.body;
              ctx.fill();
              if (isLotrSurface() && typeof fillNoriLotrClippedSleeve === "function") {
                fillNoriLotrClippedSleeve(ctx, getLotrCharForSlot("hunter"), rw0, rh0, "y");
              }
              if (isWizardSurface() && typeof fillNoriWizardClippedSleeve === "function") {
                fillNoriWizardClippedSleeve(ctx, getWizardCharForSlot("hunter"), rw0, rh0, "y");
              }
            }
          };

          if (isCeleb) {
            // Giơ tay ăn mừng (nếu tay trái đang cầm gậy/đũa phép LOTR/Wizard thì chỉ giơ tay phải -> đúng 2 tay!)
            const wave = Math.sin(hunterCat.timer * 18) * 0.25;
            const celebSides = (isLotrSurface() || isWizardSurface()) ? [1] : [-1, 1];
            celebSides.forEach((side) => {
              ctx.save();
              ctx.translate(side * (rx * 0.88), -ry * 1.15);
              ctx.rotate(side * (0.65 + wave));
              ctx.beginPath();
              ctx.ellipse(0, 0, 2.3, 4.4, 0, 0, Math.PI * 2);
              applyShape(2.3, 4.4);
              ctx.restore();
            });
          } else {
            // Vẫn vỗ phím đánh máy liên tục về phía bàn (2 tay thật, tay áo liền vai!)
            ctx.save();
            ctx.translate(rx * 0.86, -ry * 0.72 + leftSlap * 2.2);
            ctx.rotate(1.15 - leftSlap * 0.32);
            ctx.beginPath();
            ctx.ellipse(0, 0, 2.1, 4.0, 0, 0, Math.PI * 2);
            applyShape(2.1, 4.0);
            ctx.restore();

            ctx.save();
            ctx.translate(rx * 0.98, -ry * 0.52 + rightSlap * 2.2);
            ctx.rotate(1.22 - rightSlap * 0.32);
            ctx.beginPath();
            ctx.ellipse(0, 0, 2.1, 4.0, 0, 0, Math.PI * 2);
            applyShape(2.1, 4.0);
            ctx.restore();
          }
        },
        faceDraw: (c, pal, _oCol, skipMouth) => {
          if (isPet) {
            drawPettingHappyFace(c, pal, _oCol, skipMouth);
            return;
          }
          if (isTired) {
            if (isChiikawaSurface()) {
              drawChiikawaGloomLines(c, 0, -5.0, 0.90);
            } else {
              c.fillStyle = pal.cheek;
              c.globalAlpha = 0.65;
              c.beginPath();
              c.ellipse(-8.4, 1.8, 2.0, 1.15, 0, 0, Math.PI * 2);
              c.ellipse(8.4, 1.8, 2.0, 1.15, 0, 0, Math.PI * 2);
              c.fill();
              c.globalAlpha = 1;
            }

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

            if (!skipMouth) {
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
            }
            return;
          }

          if (!isChiikawaSurface()) {
            c.fillStyle = pal.cheek;
            c.globalAlpha = 0.68;
            c.beginPath();
            c.ellipse(-8.4, 1.6, 2.0, 1.2, 0, 0, Math.PI * 2);
            c.ellipse(8.4, 1.6, 2.0, 1.2, 0, 0, Math.PI * 2);
            c.fill();
            c.globalAlpha = 1;
          }

          if (isCeleb) {
            const hEx = isChiikawaSurface() ? 5.0 : 5.6;
            c.strokeStyle = pal.mouthLine;
            c.lineWidth = 1.7;
            c.beginPath();
            c.arc(-hEx, 0.5, 2.05, 1.15 * Math.PI, 1.85 * Math.PI);
            c.stroke();
            c.beginPath();
            c.arc(hEx, 0.5, 2.05, 1.15 * Math.PI, 1.85 * Math.PI);
            c.stroke();
            if (!skipMouth) {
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
            }
          } else {
            // Mắt tập trung sáng rực canh 0h (Hachiware thỉnh thoảng thè lưỡi bé xíu tập trung kiểu Tập 95 & 336!)
            drawExactNoriDefaultFace(c, pal, 0.75, false, null, false, skipMouth);
            if (isChiikawaSurface() && (hunterCat.clock % 6.2) > 4.1) {
              c.fillStyle = pal.pink || "#F68FA2";
              c.strokeStyle = pal.mouthLine;
              c.lineWidth = 1.05;
              c.beginPath();
              c.ellipse(1.2, 2.35, 1.15, 1.35, 0.18, 0, Math.PI * 2);
              c.fill();
              c.stroke();
            }
          }
        },
      });

      // Laptop mini (hoặc Bàn phím + Màn hình Hologram LED đỏ bay lơ lửng khi ở theme Phi thuyền)
      const lx = isChiikawaSurface() ? cx + 14.0 : cx + 22;
      const ly = isChiikawaSurface() ? groundY + 0.8 : groundY + 3.2;
      ctx.save();
      if (isSciFiSurface()) {
        drawSciFiHoloTerminal(ctx, lx, ly, hunterCat.clock, leftSlap, rightSlap, isCeleb);
      } else if (isWizardSurface()) {
        drawWizardSpellDesk(ctx, lx, ly, hunterCat.clock, leftSlap, rightSlap, isCeleb, getWizardCharForSlot("hunter"), !isCeleb);
      } else if (isLotrSurface()) {
        drawLotrPalantirDesk(ctx, lx, ly, hunterCat.clock, leftSlap, rightSlap, isCeleb, getLotrCharForSlot("hunter"), !isCeleb);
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
  if (!cvs._tapBound) {
    cvs._tapBound = true;
    cvs.addEventListener("click", (e) => {
      e.stopPropagation();
      cvs._extraHop = 7.5;
      SFX.catMeow("celebrate", isLotrSurface() ? getLotrCharForSlot("modal") : "hachiware");
      if (typeof spawnCelebrationFromEl === "function") spawnCelebrationFromEl(cvs, 16);
    });
  }
  setTimeout(() => SFX.catMeow("happy", isLotrSurface() ? getLotrCharForSlot("modal") : "hachiware"), 120);
  const dpr = typeof getAppRenderDpr === "function" ? getAppRenderDpr(3) : Math.min(window.devicePixelRatio || 1, 2);
  cvs.width = Math.round(144 * dpr);
  cvs.height = Math.round(44 * dpr);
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
    ctx.clearRect(0, 0, 144, 44);

    if (cvs._extraHop > 0) cvs._extraHop = Math.max(0, cvs._extraHop - dt * 18);
    const hop = Math.abs(Math.sin(clock * 7.5)) * 4.5 + (cvs._extraHop || 0);
    const groundY = 39.2;
    const catX = 56;

    drawExactNoriBase(ctx, {
      chiikawaChar: "hachiware",
      chiikawaExpr: Math.floor(clock * 1.6) % 2 === 0 ? "bigLaugh" : "openCheer",
      chiikawaArmMode: "celebrate",
      chiikawaClock: clock,
      lotrChar: getLotrCharForSlot("modal"),
      wizardChar: getWizardCharForSlot("modal"),
      x: catX,
      y: groundY - hop,
      faceDir: 0,
      showShadow: false,
      showSaber: true,
      saberSide: -1,
      saberSwing: Math.sin(clock * 14) * 0.30,
      extraPass: (mode, pal, outlineCol, rx, ry) => {
        const wave = Math.sin(clock * 15) * 0.28;
        const modalSides = (isLotrSurface() || isWizardSurface()) ? [1] : [-1, 1];
        modalSides.forEach((side) => {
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
            if (isLotrSurface() && typeof fillNoriLotrClippedSleeve === "function") {
              fillNoriLotrClippedSleeve(ctx, getLotrCharForSlot("modal"), 2.3, 4.4, "y");
            }
            if (isWizardSurface() && typeof fillNoriWizardClippedSleeve === "function") {
              fillNoriWizardClippedSleeve(ctx, getWizardCharForSlot("modal"), 2.3, 4.4, "y");
            }
          }
          ctx.restore();
        });
      },
      faceDraw: (c, pal, _oCol, skipMouth) => {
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
        if (!skipMouth) {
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
        }
      },
    });

    // Laptop mini (hoặc Hologram LED đỏ bay ở theme Phi thuyền) đặt ngay bên cạnh lúc ăn mừng!
    const lx = isChiikawaSurface() ? catX + 17.2 : catX + 24;
    const ly = groundY + 3.0;
    ctx.save();
    if (isSciFiSurface()) {
      drawSciFiHoloTerminal(ctx, lx, ly, clock, 1, 1, true);
    } else if (isWizardSurface()) {
      drawWizardSpellDesk(ctx, lx, ly, clock, 1, 1, true, getWizardCharForSlot("modal"), false);
    } else if (isLotrSurface()) {
      drawLotrPalantirDesk(ctx, lx, ly, clock, 1, 1, true, getLotrCharForSlot("modal"));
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

  const dpr = typeof getAppRenderDpr === "function" ? getAppRenderDpr(3) : Math.min(window.devicePixelRatio || 1, 2);
  const initCh = isChiikawaSurface() ? 66 : 54;
  canvas.width = Math.round(220 * dpr);
  canvas.height = Math.round(initCh * dpr);
  canvas.style.height = initCh + "px";
  const ctx = canvas.getContext("2d");

  let x = 110;
  let dir = 1;
  let gait = 0;
  let clock = 0;
  let pauseT = 0;
  let pounceT = 0;
  let wakeT = 0;
  let isPetting = false;
  let lastTs = performance.now();

  bindUniversalCatPetting(canvas, {
    charId: () => (isLotrSurface() ? getLotrCharForSlot("search") : "anoko"),
    onTap: () => {
      const wasNightSleep = typeof isLateNightHour === "function" && isLateNightHour() && wakeT <= 0;
      if (wasNightSleep) wakeT = 4.5;
      pauseT = 1.6;
      if (isChiikawaSurface()) pounceT = 0.44;
      SFX.catMeow(wasNightSleep ? "sleepy" : "question", isLotrSurface() ? getLotrCharForSlot("search") : "anoko");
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

    if (wakeT > 0) wakeT = Math.max(0, wakeT - dt);
    const isNightSleep = typeof isLateNightHour === "function" && isLateNightHour() && wakeT <= 0 && !isPetting;
    let moveMix = 0;
    if (isPetting || isNightSleep) {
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

    const isCkSearch = isChiikawaSurface();
    const searchCh = isCkSearch ? 66 : 54;
    if (canvas.style.height !== searchCh + "px") canvas.style.height = searchCh + "px";
    if (canvas.width !== Math.round(220 * dpr) || canvas.height !== Math.round(searchCh * dpr)) {
      canvas.width = Math.round(220 * dpr);
      canvas.height = Math.round(searchCh * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, 220, searchCh);

    if (pounceT > 0) pounceT = Math.max(0, pounceT - dt);
    const pounceP = pounceT > 0 ? 1 - pounceT / 0.44 : 0;
    const pounceArc = pounceT > 0 ? (pounceP < 0.18 ? 0 : Math.sin(((pounceP - 0.18) / 0.82) * Math.PI)) : 0;
    const pounceSq = pounceT > 0 ? (pounceP < 0.18 ? -0.14 * (pounceP / 0.18) : pounceArc * 0.13 - (pounceP > 0.88 ? (pounceP - 0.88) * 1.1 : 0)) : 0;
    const lookDir = isPetting || (pauseT > 0 && pounceT <= 0) ? 0 : (pounceT > 0 ? 0.9 : dir * 0.85);
    const isBlink = (clock % 3.6) > 3.47;
    const bounce = moveMix ? Math.abs(Math.sin(gait)) * 1.8 : 0;
    if (isCkSearch) {
      drawAnokoSearchCharacter(ctx, { x: isNightSleep ? x : x + pounceArc * 6.5, y: isNightSleep ? 61 : 61 - pounceArc * 8.5, dir, gait: pounceT > 0 ? clock * 24 : gait, moveMix: isNightSleep ? 0 : (pounceT > 0 ? 1 : moveMix), lookDir, clock, isPetting, isBlink, isQuestion: !isNightSleep && pauseT > 0 && !isPetting, isSleeping: isNightSleep, extraSq: isNightSleep ? 0 : pounceSq, tailSide: pauseT > 0 ? -1 : -dir });
    } else if (isNightSleep && typeof drawExactSleepingNori === "function") {
      drawExactSleepingNori(ctx, {
        x,
        y: 48,
        clock,
        showShadow: false,
        lotrChar: getLotrCharForSlot("search"),
        wizardChar: getWizardCharForSlot("search"),
      });
    } else {
      drawExactNoriBase(ctx, {
        lotrChar: getLotrCharForSlot("search"),
        wizardChar: getWizardCharForSlot("search"),
        lotrPetting: isPetting,
        lotrSkipEyes: isPetting || isBlink,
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
          : (c, pal, _oCol, skipMouth) => drawExactNoriDefaultFace(c, pal, lookDir, isBlink, pal.id === "blue" ? "#1F9BB5" : "#45CCE2", true, skipMouth),
      });
    }
    if (isPetting) {
      drawPettingHeartsOverlay(ctx, x, isCkSearch ? 16 : 20, clock);
    }

    if (isNightSleep) {
      searchCatRafId = requestAnimationFrame(tick);
      return;
    }

    // Kính lúp (hoặc Máy quét Radar Hologram LED đỏ khi ở theme Phi thuyền)
    const gx = x + (isCkSearch ? (pauseT > 0 ? 25 : dir * 25) : (pauseT > 0 ? 18 : dir * 21));
    const gy = (isCkSearch ? 43 : 34) + Math.sin(clock * 4) * 1.2;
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
      const lp = getLotrPropPalette();
      const glow = 0.78 + 0.22 * Math.sin(clock * 6.0);
      if (lp.isDark) {
        // Mordor Ultra: Quả cầu obsidian Palantír Con Mắt Sauron + vòng Chữ Lửa xoay sắc nét!
        const obG = ctx.createRadialGradient(-2.0, -2.0, 0.6, 0, 0, 6.2);
        obG.addColorStop(0, "#5C2218");
        obG.addColorStop(0.52, "#180908");
        obG.addColorStop(1, "#070304");
        ctx.fillStyle = obG;
        ctx.strokeStyle = "#E47A26";
        ctx.lineWidth = 1.35;
        ctx.beginPath(); ctx.arc(0, 0, 6.0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

        // Vòng Chữ Lửa Mordor xoay ngoài viền quả cầu
        ctx.save();
        ctx.rotate(-clock * 1.6);
        ctx.strokeStyle = `rgba(255, 134, 42, ${(0.72 * glow).toFixed(2)})`;
        ctx.lineWidth = 0.78;
        ctx.setLineDash([2.2, 1.8]);
        ctx.beginPath(); ctx.arc(0, 0, 7.6, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        ctx.fillStyle = "#E64614";
        ctx.beginPath(); ctx.ellipse(0, 0, 3.8, 2.3, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#FFE676";
        ctx.beginPath(); ctx.ellipse(0, 0, 2.0, 1.55, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#0F0504";
        ctx.beginPath();
        ctx.moveTo(0, -2.15); ctx.quadraticCurveTo(0.65, 0, 0, 2.15); ctx.quadraticCurveTo(-0.65, 0, 0, -2.15);
        ctx.closePath(); ctx.fill();

        ctx.strokeStyle = "rgba(255, 255, 255, 0.72)";
        ctx.lineWidth = 0.9;
        ctx.beginPath(); ctx.arc(0, 0, 4.4, Math.PI * 1.12, Math.PI * 1.48); ctx.stroke();
      } else {
        // Shire / Minas Tirith / Rivendell Ultra: Lọ pha lê Galadriel cắt giác cổ bạc + VFX sao Silmaril Eärendil đa lớp!
        const flG = ctx.createLinearGradient(-4.5, -6.5, 4.5, 6.5);
        flG.addColorStop(0, "#FFFFFF");
        flG.addColorStop(0.45, "#DAF4FF");
        flG.addColorStop(1, "#7BB4DF");
        ctx.fillStyle = flG;
        ctx.strokeStyle = "#3A5B80";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(0, -6.6);
        ctx.quadraticCurveTo(5.0, -1.2, 3.4, 4.8);
        ctx.quadraticCurveTo(0, 7.0, -3.4, 4.8);
        ctx.quadraticCurveTo(-5.0, -1.2, 0, -6.6);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        // Cổ bạc chạm khắc + nút pha lê + phản quang cong
        ctx.fillStyle = "#D4E6F6";
        ctx.strokeStyle = "#3A5B80";
        ctx.lineWidth = 0.88;
        ctx.beginPath(); ctx.roundRect(-1.7, -8.2, 3.4, 2.1, 0.5); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = "rgba(255, 255, 255, 0.94)";
        ctx.lineWidth = 0.92;
        ctx.beginPath(); ctx.moveTo(-2.0, -1.8); ctx.quadraticCurveTo(-2.8, 1.2, -1.6, 3.6); ctx.stroke();

        if (typeof _drawLotrMagicVfx === "function") {
          _drawLotrMagicVfx(ctx, 0, 0.4, "164, 224, 255", clock, { scale: 0.78, alert: true, style: "white" });
        } else if (typeof drawNoriSparkle === "function") {
          drawNoriSparkle(ctx, 0, 0.2, 3.3, 0.96);
        }
      }
    } else if (isWizardSurface()) {
      const wp = getWizardPropPalette();
      // Kính lúp cổ ngữ đồng chạm khắc + Tay cầm gỗ bọc khâu đồng + Thấu kính Lumos đa lớp!
      ctx.strokeStyle = "#1E140E";
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(dir * 3.2, 4.2);
      ctx.lineTo(dir * 7.8, 10.6);
      ctx.stroke();
      ctx.strokeStyle = wp.wandHi || wp.wand;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      // Khâu đồng nối tay cầm
      ctx.strokeStyle = wp.goldHi;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(dir * 3.2, 4.2);
      ctx.lineTo(dir * 4.4, 5.8);
      ctx.stroke();

      // Thấu kính pha lê có phản quang cong & vành đồng 2 lớp
      const lg = ctx.createRadialGradient(-1.8, -1.8, 0.5, 0, 0, 6.4);
      lg.addColorStop(0, "rgba(255, 254, 240, 0.78)");
      lg.addColorStop(0.50, `rgba(${wp.magicRgb}, 0.28)`);
      lg.addColorStop(1, "rgba(18, 22, 34, 0.16)");
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(0, 0, 6.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "#3A2610";
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.strokeStyle = wp.gold;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.arc(0, 0, 4.8, Math.PI * 1.12, Math.PI * 1.48);
      ctx.stroke();

      // Vòng cổ ngữ xoay sắc nét + lõi sao Lumos 4 cánh
      ctx.save();
      ctx.rotate(clock * 1.4);
      ctx.strokeStyle = `rgba(${wp.magicRgb}, 0.75)`;
      ctx.lineWidth = 0.75;
      ctx.setLineDash([1.9, 2.4]);
      ctx.beginPath();
      ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      if (typeof _drawWizardMagicVfx === "function") {
        _drawWizardMagicVfx(ctx, Math.sin(clock * 3.6) * 1.4, Math.cos(clock * 3.6) * 1.2, wp.magicRgb, clock, { scale: 0.65, alert: true });
      } else if (typeof drawNoriSparkle === "function") {
        drawNoriSparkle(ctx, Math.sin(clock * 4) * 1.8, Math.cos(clock * 4) * 1.4, 2.8, 0.92);
      }
    } else if (typeof isMangaSurface === "function" && isMangaSurface()) {
      // Kính lúp mực comic nét đậm (Manga Studio)
      ctx.strokeStyle = "#18181B";
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(dir * 3.0, 4.0);
      ctx.lineTo(dir * 7.6, 10.4);
      ctx.stroke();
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(dir * 3.8, 5.1);
      ctx.lineTo(dir * 6.4, 8.6);
      ctx.stroke();

      ctx.fillStyle = "rgba(255, 253, 245, 0.86)";
      ctx.strokeStyle = "#18181B";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = "#D94330";
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = "#18181B";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-2.6, -2.2);
      ctx.lineTo(-0.8, -4.0);
      ctx.moveTo(-3.2, -0.4);
      ctx.lineTo(-0.4, -3.2);
      ctx.stroke();
    } else if (typeof isGlassSurface === "function" && isGlassSurface()) {
      // Thấu kính quang học Kính Lõm đồng bộ 3 chế độ (vàng kem ấm / obsidian khói / sapphire đêm)
      const th = typeof getNoriSurfaceTheme === "function"
        ? getNoriSurfaceTheme()
        : (window._cachedTheme || document.documentElement.getAttribute("data-theme") || "light");
      const glPal = th === "midnight"
        ? {
            handleOut: "#152338",
            handleIn: "#9BB8D8",
            rimOut: "#3C587E",
            rimIn: "rgba(220, 238, 255, 0.80)",
            lensA: "rgba(248, 251, 255, 0.56)",
            lensB: "rgba(182, 214, 248, 0.36)",
            lensC: "rgba(15, 26, 44, 0.52)",
            glint: "rgba(248, 251, 255, 0.94)",
          }
        : th === "dark"
        ? {
            handleOut: "#1C1A17",
            handleIn: "#D8CCB8",
            rimOut: "#5E564B",
            rimIn: "rgba(255, 244, 214, 0.72)",
            lensA: "rgba(255, 248, 228, 0.48)",
            lensB: "rgba(221, 210, 190, 0.28)",
            lensC: "rgba(26, 24, 22, 0.56)",
            glint: "rgba(255, 248, 228, 0.90)",
          }
        : {
            handleOut: "#7A5727",
            handleIn: "#E8C484",
            rimOut: "#9C7034",
            rimIn: "#FFF7E4",
            lensA: "rgba(255, 253, 247, 0.88)",
            lensB: "rgba(249, 240, 220, 0.62)",
            lensC: "rgba(226, 190, 126, 0.42)",
            glint: "rgba(255, 255, 255, 0.96)",
          };
      ctx.strokeStyle = glPal.handleOut;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(dir * 3.3, 4.3);
      ctx.lineTo(dir * 7.4, 9.9);
      ctx.stroke();
      ctx.strokeStyle = glPal.handleIn;
      ctx.lineWidth = 1.15;
      ctx.stroke();

      const gl = ctx.createRadialGradient(-1.7, -1.7, 0.4, 0, 0, 6.1);
      gl.addColorStop(0, glPal.lensA);
      gl.addColorStop(0.55, glPal.lensB);
      gl.addColorStop(1, glPal.lensC);
      ctx.fillStyle = gl;
      ctx.beginPath();
      ctx.arc(0, 0, 6.0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = glPal.rimOut;
      ctx.lineWidth = 1.65;
      ctx.stroke();
      ctx.strokeStyle = glPal.rimIn;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.arc(0, 0, 5.2, 0, Math.PI * 2);
      ctx.stroke();

      const sweep = Math.sin(clock * 2.0) * 0.14;
      ctx.strokeStyle = glPal.glint;
      ctx.lineWidth = 0.95;
      ctx.beginPath();
      ctx.arc(0, 0, 4.3, Math.PI * 1.08 + sweep, Math.PI * 1.50 + sweep);
      ctx.stroke();
    } else if (typeof isEmbossSurface === "function" && isEmbossSurface()) {
      // Kính đọc chữ mảnh dẻ phong cách Letterpress / Giấy Dập Nổi (đồng bộ light / dark / midnight)
      const th = typeof getNoriSurfaceTheme === "function"
        ? getNoriSurfaceTheme()
        : (window._cachedTheme || document.documentElement.getAttribute("data-theme") || "light");
      const emPal = th === "midnight"
        ? {
            handleOut: "#121D2E",
            handleIn: "#4E688C",
            rimOut: "#2A3E5C",
            rimIn: "#9BB8D8",
            ferrule: "#C6DAF0",
            lens: "rgba(196, 224, 255, 0.22)",
            glint: "rgba(235, 246, 255, 0.88)",
          }
        : th === "dark"
        ? {
            handleOut: "#171513",
            handleIn: "#3E372E",
            rimOut: "#4F4028",
            rimIn: "#D2AF76",
            ferrule: "#E8CF9F",
            lens: "rgba(242, 216, 167, 0.22)",
            glint: "rgba(255, 246, 228, 0.86)",
          }
        : {
            handleOut: "#4D2612",
            handleIn: "#9C4E24",
            rimOut: "#6B4A1B",
            rimIn: "#B58842",
            ferrule: "#E2BE79",
            lens: "rgba(244, 236, 224, 0.56)",
            glint: "rgba(255, 253, 248, 0.90)",
          };
      ctx.strokeStyle = emPal.handleOut;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(dir * 3.3, 4.3);
      ctx.lineTo(dir * 7.4, 9.9);
      ctx.stroke();
      ctx.strokeStyle = emPal.handleIn;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.fillStyle = emPal.lens;
      ctx.beginPath();
      ctx.arc(0, 0, 5.9, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = emPal.rimOut;
      ctx.lineWidth = 1.85;
      ctx.stroke();
      ctx.strokeStyle = emPal.rimIn;
      ctx.lineWidth = 1.0;
      ctx.stroke();

      ctx.strokeStyle = emPal.glint;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.arc(0, 0, 4.4, Math.PI * 1.14, Math.PI * 1.48);
      ctx.stroke();
      ctx.fillStyle = emPal.ferrule;
      ctx.strokeStyle = emPal.rimOut;
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      ctx.arc(dir * 3.4, 4.4, 1.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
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
      ctx.translate(x, (isCkSearch ? 13 : 15) + Math.sin(clock * 8) * 1.4);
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
  const tabBtn = e.target && e.target.closest ? e.target.closest(".tab-btn[data-tab]") : null;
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
