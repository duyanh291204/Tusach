/* =====================================================================
   FILE: 10-tu-kinh-3d.js
   NỘI DUNG: Tủ kính 3D: vẽ nền (Manga, Ban đầu), xoay, mở cửa, bụi lấp lánh, mèo quản gia
   (Tách từ cabinet-scenes.js, merch.js — thứ tự nạp trong index.html quan trọng, đừng đảo)
   ===================================================================== */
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

  // 1. Argonath (light) v180 — ĐỢT 1 ULTRA MATTE PAINTING (Phản chiếu nước thật cắt lát theo sóng · Vân đá granite & vệt nước mưa · Điêu khắc giáp vai/mặt/cánh mũ/rãnh ngón · Thác Emyn Muil xa · Sóng nổi khối 3D & Dòng chảy Anduin 60fps!)
  const statScale = Math.min(fy / 270, w / 340, 1.38);
  const gorgeHalf = Math.min(w * 0.305, Math.max(108 * statScale, fy * 0.58));
  const leftX = cx - gorgeHalf;
  const rightX = Math.min(w - 40 * statScale, cx + gorgeHalf);
  const riverHalfW = Math.min(w * 0.45, gorgeHalf * 1.18);
  const argWaterlineY = fy * 0.875;
  const argBoatSpread = Math.min(46 * unit, gorgeHalf * 0.28);
  const argBoats = [
    [cx - argBoatSpread, fy + fh * 0.32, 0.96, 3],
    [cx + 2 * unit, fy + fh * 0.48, 1.06, 3],
    [Math.min(w - 74 * unit, cx + argBoatSpread * 1.06), fy + fh * 0.30, 0.90, 2],
  ];

  // 2. Minas Tirith (ice) v181 — ĐỢT 2 ULTRA MATTE PAINTING (Vân đá cẩm thạch & đá đen Orthanc · Trụ chống 7 tầng thành & kiến trúc vòm Gondor · Mũi đá Prow đa diện có đài vọng · Bạch Thụ & Đài Phun Nước · Phản chiếu sàn cẩm thạch thật & Khói đài lửa/Chim bay 60fps!)
  const mtSunX = cx - Math.min(w * 0.34, fy * 0.88);
  const mtSunY = fy * 0.15;
  const citadelH = fy * 0.68;
  const topCitadelY = fy - citadelH;
  const citadelW = Math.min(w * 0.76, citadelH * 1.48);
  const citScale = Math.max(0.76, Math.min(citadelH / 225, 1.28));
  const b1x = Math.min(w - 14, cx + Math.max(citadelW * 0.36, Math.min(w * 0.27, fy * 0.68)));
  const b1y = fy * 0.285;
  const b2x = Math.min(w - 10, b1x + Math.max(24 * unit, (w - b1x) * 0.44));
  const b2y = fy * 0.335;
  const b3x = Math.min(w - 6, b2x + Math.max(18 * unit, (w - b2x) * 0.58));
  const b3y = fy * 0.385;
  const mtBeacons = [
    [b1x, b1y, 1.0],
    [b2x, b2y, 0.72],
    [b3x, b3y, 0.48],
  ];
  const beaconL = [b1x, b1y];
  const beaconR = [b2x, b2y];

  // 3. Rivendell (midnight) v182 — ĐỢT 3 ULTRA MATTE PAINTING (Phản chiếu nước thật cắt lát theo sóng dòng xiết Bruinen · Vân đá phiến hẻm núi & Điện Tiên Art Nouveau nhiều tầng · Rừng sồi-dẻ gai lá thu & thông núi hữu cơ · Đá ngầm/Cặp sóng xiết 3D · Lá thu rơi 3D & Sao băng 60fps!)
  const canyonHalf = Math.min(w * 0.23, fy * 0.54);
  const rvMoonX = cx + Math.min(w * 0.22, fy * 0.44);
  const rvMoonY = fy * 0.165;
  const rvSc = Math.min(fy / 285, w / 380, 1.18);
  const bridgeSpan = canyonHalf * 0.94;
  const wfLeftTopX = cx - canyonHalf * 1.06;
  const wfLeftBotX = cx - canyonHalf * 0.60;
  const wfRightTopX = cx + canyonHalf * 1.06;
  const wfRightBotX = cx + canyonHalf * 0.60;
  const sanctUL = [Math.max(44 * rvSc, cx - canyonHalf * 1.56), fy * 0.43];
  const sanctLL = [Math.max(56 * rvSc, cx - canyonHalf * 1.22), fy * 0.64];
  const sanctUR = [Math.min(w - 44 * rvSc, cx + canyonHalf * 1.56), fy * 0.42];
  const sanctLR = [Math.min(w - 56 * rvSc, cx + canyonHalf * 1.22), fy * 0.63];
  const rvRapidRocks = [
    [cx - canyonHalf * 0.48, fy + fh * 0.44, 1.0],
    [cx + canyonHalf * 0.18, fy + fh * 0.62, 0.88],
    [cx + canyonHalf * 0.62, fy + fh * 0.36, 0.80],
  ];

  // 4. Mordor (dark) v183 — ĐỢT 4 ULTRA MATTE PAINTING (Vân đá bazan/obsidian procedural · Orodruin & Sammath Naur điêu khắc sâu · Barad-dûr trụ chống bay Gothic & Con Mắt Sauron corona đa lớp · Cao nguyên Gorgoroth & Thềm đá bazan cột · Fellbeast bay, Sét núi lửa & Bão tro 60fps!)
  const mdSpread = Math.min(w * 0.295, fy * 0.74);
  const mdX = cx - mdSpread;
  const mdPeakY = fy * 0.26;
  const mdW = Math.min(w * 0.35, fy * 0.68);
  const bdSpread = Math.min(w * 0.305, fy * 0.76);
  const bdX = cx + bdSpread;
  const bdTop = fy * 0.175;
  const bdScale = Math.min(fy / 308, w / 355, 1.26);
  const eyeY = bdTop + 1 * bdScale;
  const sammathX = mdX + mdW * 0.34;
  const sammathY = mdPeakY + (fy - mdPeakY) * 0.44;
  const mgX = cx - (bdX - mdX) * 0.04; // Tâm cụm hố lò rèn Orc trên cao nguyên Gorgoroth (giữ tên key mgX tương thích)
  const mgScale = Math.min(fy / 315, 1.20);
  const gorgHorizonY = fy * 0.77;
  const eyeTargetX = cx - Math.min(w * 0.08, 48);
  const eyeBaseAngle = Math.atan2(fy - eyeY, eyeTargetX - bdX) - Math.PI * 0.5;

  return {
    w, h, cx, fh, fy, isWide, unit,
    statScale, gorgeHalf, leftX, rightX, riverHalfW, argWaterlineY, argBoats,
    mtSunX, mtSunY, citadelH, topCitadelY, citadelW, citScale, mtBeacons, beaconL, beaconR,
    canyonHalf, rvMoonX, rvMoonY, rvSc, bridgeSpan,
    wfLeftTopX, wfLeftBotX, wfRightTopX, wfRightBotX,
    sanctUL, sanctLL, sanctUR, sanctLR, rvRapidRocks,
    mdX, mdPeakY, mdW, bdX, bdTop, bdScale, eyeY, sammathX, sammathY, gorgHorizonY, mgX, mgScale, eyeTargetX, eyeBaseAngle,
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
  const gCastleDrawSc = gCastleSc * 1.07;
  const gTrainSmokeX = gCastleX - 80 * gCastleDrawSc;
  const gTrainSmokeY = (gCastleBaseY - 7 * gCastleSc) + 0.2 * gCastleDrawSc;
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
  const rScopeX = cx + Math.min(archHW * 0.74, 176);
  const rScopeY = fy - 11;
  const rDoeX = cx - Math.min(archHW * 0.26, 72);
  const rDoeY = fy * 0.892;
  const rLanternL = [wallLightX, wallLightY - 2];
  const rLanternR = [w - wallLightX, wallLightY - 2];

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
    gSunX, gSunY, gCastleX, gCastleBaseY, gCastleSc, gTorchL, gTorchR, gCandles, gFawkesX, gFawkesY, gTrainSmokeX, gTrainSmokeY,
    sMainHW, sSideGap, sSideHW, sSurfaceY, sSunX, sSquidX, sSquidY, sBasiliskX, sBasiliskY, sBrazierX, sBrazierY, sTorchL, sTorchR,
    rMoonX, rMoonY, rScopeX, rScopeY, rDoeX, rDoeY, rLanternL, rLanternR,
    hSunX, hSunY, hBuckbeakX, hBuckbeakY, hGlassX, hGlassY, hCastleX, hCastleY, hLanternL, hLanternR,
  };
}
// Tọa độ & tỷ lệ chuẩn responsive cho 4 thế giới Chiikawa (khóa theo unit -> khớp từng pixel giữa cabinet-scenes.js & merch.js trên PC 900x460 & Mobile 368x376!)
function getChiikawaSceneMetrics(w, h) {
  const cx = w * 0.5;
  const fh = Math.round(Math.max(54, Math.min(64, h * 0.135)));
  const fy = h - fh;
  const isWide = w >= 540;
  const unit = Math.min(fy / 318, w / 350, 1.38);

  // --- ĐỢT 1: CHIIKAWA (light) v174 — CẢNH XA GIÀU CHI TIẾT (LÀNG VÒM · SUỐI BẠC · RẶNG ĐÀO · RÀO ĐỒNG CỎ) · HỒ NƯỚC TO TRONG VẮT CÓ LÁ SEN & ĐÁ CUỘI · MƯA HOA ĐÀO 3D & LẤP LÁNH 60FPS! ---
  const spread = Math.min(w * 0.335, fy * 0.82);
  const sunX = cx + Math.min(w * 0.22, fy * 0.50);
  const sunY = fy * 0.165;

  // Tầng xa giữa-phải: Cối xay gió đồng cỏ đặt gọn trong khoảng trời thoáng GIỮA cây đào & nhà vòm (0% giao cắt tán cây trên cả Mobile & PC!)
  const windmillSc = unit * 0.64;
  const windmillX = cx + spread * 0.06;
  const windmillY = fy * 0.555;

  // Hero 1 (Phải): Nhà Vòm Trắng Muchau-ma Yogurt (Tập 24) trên đỉnh gò cỏ phải + hàng rào & lùm cây ôm chân đồi
  const domeSc = Math.min(unit * 1.15, w / 302, 1.38);
  const domeX = Math.min(w - 49 * domeSc, cx + spread * 0.88);
  const domeY = fy * 0.780;
  const winX = domeX - 10.0 * domeSc;
  const winY = domeY - 19.0 * domeSc;
  const chimneyX = domeX + 20.0 * domeSc;
  const chimneyY = domeY - 46.0 * domeSc;

  // Hero 2 (Trái): Cây Hoa Anh Đào Cổ Thụ tán cụm Ghibli sắc nét ôm gọn khung góc trái (tán tối đa tới treeX + 86*treeSc -> cách cánh quạt >= 40px!)
  const treeSc = Math.min(unit * 1.00, 1.24);
  const treeX = Math.max(12 * unit, cx - spread * 1.18);
  const treeBaseY = fy + 4;

  // Cụm 1 (Tiền cảnh Trái dưới tán đào): Bảng 労働 + Sasumata hồng + Túi Gấu Hồng (Tập 28) + Sách Cấp 5 (5級) gọn tỷ lệ
  const boardSc = Math.min(unit * 0.66, 0.84);
  const boardX = Math.max(38 * unit, cx - spread * 0.86);
  const boardY = fy * 0.918;

  // Cụm 2 (Trung cảnh trái-giữa): Tháp Bánh Hotcake 3 tầng bơ chảy mật ong (Tập 1) gọn tỷ lệ
  const hotcakeSc = Math.min(unit * 0.64, 0.82);
  const hotcakeX = Math.min(Math.max(boardX + 42 * unit, cx - spread * 0.36), cx - 22 * unit);
  const hotcakeY = fy * 0.935;

  // Mặt sàn liền mạch (fy -> h): Nới nhẹ 2 cụm góc để HỒ NƯỚC SƯƠNG MỞ RỘNG GẤP ĐÔI (>150px Mobile / >285px PC), trong vắt soi mây trời!
  const picnicSc = Math.min(unit * 0.65, 0.82);
  const picnicX = Math.max(36 * unit, cx - spread * 0.84);
  const picnicY = fy + fh * 0.58;
  const cPicnicHalfW = 36 * picnicSc;

  const pierrotSc = Math.min(unit * 0.66, 0.84);
  const pierrotX = Math.min(w - 52 * unit, cx + spread * 0.84);
  const pierrotY = fy + fh * 0.60;
  const cPierrotHalfW = 22 * pierrotSc;

  const cPudLeftMin = picnicX + cPicnicHalfW + 6 * unit;
  const cPudRightMax = pierrotX - cPierrotHalfW - 6 * unit;
  const cAvailPudW = Math.max(66 * unit, cPudRightMax - cPudLeftMin);
  const puddleX = (cPudLeftMin + cPudRightMax) * 0.5;
  const puddleY = fy + fh * 0.43;
  const puddleRx = Math.min(cAvailPudW * 0.48, 114 * unit);
  const puddleRy = fh * 0.44;

  // --- ĐỢT 2: USAGI (sand) v175 — PHỐ CHỢ HOÀNG HÔN GHIBLI GIÀU CẢNH XA (NÚI TÍM · PHỐ CỔ · BẬC ĐÁ ĐỀN TORII · ĐÈN TŌRŌ) · PHỐ ĐÁ LIỀN MẠCH (0 CẮT fy!) · HỒ NƯỚC MƯA CHIỀU MỞ RỘNG & LÁ THU BAY 3D 60FPS! ---
  const uSunX = cx;
  const uSunY = fy * 0.41;
  const uAlleyHalf = Math.min(w * 0.25, fy * 0.56);

  // Vách trái: Quán Mì Ramen Rou (郎) chuẩn tỷ lệ thoáng hẻm (0 che Torii hay tâm quả cầu!)
  const uRouSc = Math.min(unit * 0.90, 1.12);
  const uRouX = Math.max(38 * uRouSc, cx - spread * 1.00);
  const uRouY = fy * 0.885;
  const uSignX = uRouX + 4 * uRouSc;
  const uSignY = uRouY - 82 * uRouSc;
  const uRamenX = uRouX + 18 * uRouSc;
  const uRamenY = uRouY - 26 * uRouSc;
  const uLanternLX = uRouX + 34 * uRouSc;
  const uLanternLY = uRouY - 62 * uRouSc;

  // Vách phải: Quầy Ăn Vặt & Kho Báu Usagi chuẩn tỷ lệ thoáng hẻm
  const uFeastSc = Math.min(unit * 0.88, 1.10);
  const uFeastX = Math.min(w - 40 * uFeastSc, cx + spread * 0.98);
  const uFeastY = fy * 0.895;
  const uPuddingX = uFeastX + 8 * uFeastSc;
  const uPuddingY = uFeastY - 2 * uFeastSc;
  const uCookerX = uFeastX - 38 * uFeastSc;
  const uCookerY = uFeastY + 2 * uFeastSc;
  const uChestX = uFeastX - 24 * uFeastSc;
  const uChestY = uFeastY - 24 * uFeastSc;
  const uStaffTip1X = uFeastX + 30 * uFeastSc;
  const uStaffTip1Y = uFeastY - 68 * uFeastSc;
  const uStaffTip2X = uFeastX + 14 * uFeastSc;
  const uStaffTip2Y = uFeastY + 2 * uFeastSc;
  const uLanternRX = uFeastX - 28 * uFeastSc;
  const uLanternRY = uFeastY - 68 * uFeastSc;

  // Mặt phố đá liền mạch (fy -> h): Thu gọn chuẩn tỷ lệ Khay Dango/Pizza/Yakult (~68%) & Tảng Đá Nóng (~68%, né gọn Momonga!) để mở rộng HỒ NƯỚC MƯA HOÀNG HÔN GẤP ĐÔI!
  const uDngSc = Math.min(unit * 0.68, 0.86);
  const uDngX = Math.max(36 * unit, cx - spread * 0.86);
  const uPizzaX = uDngX + 9 * uDngSc;
  const uPizzaY = fy + fh * 0.50;
  const uDngHalfW = 28 * uDngSc;

  const uRockSc = Math.min(unit * 0.68, 0.86);
  const uRockX = Math.min(w - 54 * unit, cx + spread * 0.82);
  const uRockY = fy + fh * 0.56;
  const uRockHalfW = 24 * uRockSc;

  const uPudLeftMin = uDngX + uDngHalfW + 6 * unit;
  const uPudRightMax = uRockX - uRockHalfW - 6 * unit;
  const uAvailPudW = Math.max(66 * unit, uPudRightMax - uPudLeftMin);
  const uPuddleX = (uPudLeftMin + uPudRightMax) * 0.5;
  const uPuddleY = fy + fh * 0.43;
  const uPuddleRx = Math.min(uAvailPudW * 0.48, 116 * unit);
  const uPuddleRy = fh * 0.44;

  // --- ĐỢT 3: MOMONGA (ice) v176 — BÌA RỪNG HOA ĐÀO SƯƠNG SỚM GHIBLI GIÀU CẢNH XA (NÚI TUYẾT LAM · RỪNG ĐÀO MỜ · CẦU GỖ SUỐI RỪNG · DEKATSUYO) · CỎ RÊU LIỀN MẠCH (0 CẮT fy!) · HỒ SUỐI TO TRONG VẮT & MƯA HOA ĐÀO 3D 60FPS! ---
  const mSunX = cx - Math.min(w * 0.18, fy * 0.44);
  const mSunY = fy * 0.17;
  const mPillarW = Math.max(18 * unit, Math.min(32 * unit, w * 0.058));
  const mRailY = fy;
  const mIsleLX = cx - spread * 0.62;
  const mIsleLY = fy * 0.56;
  const mIsleRX = cx + spread * 0.60;
  const mIsleRY = fy * 0.55;

  // Bóng sừng Dekatsuyo (Tập 27/330) ẩn trong màn sương sâu giữa các thân cây rừng xa bên phải + Chuông gió Furin nhánh đào phải
  const mDekaX = cx + spread * 0.42;
  const mDekaY = fy * 0.635;
  const mChimeX = w - Math.min(w * 0.17, 90 * unit);
  const mChimeY = 46 * unit;

  // Tiền cảnh Trái (chuẩn tỷ lệ thoáng rừng, bám đất cứng): Sạp Sách Cũ 古本 Kani-chan + Đèn lồng hồng + Sách Cấp 4/5 + Kính Lúp + Cài Càng Cua + Cơm Cà Ri Nấm!
  const mShopSc = Math.min(unit * 0.88, 1.10);
  const mShopX = Math.max(38 * mShopSc, cx - spread * 0.98);
  const mShopY = fy - 1 * unit;
  const mLanternX = mShopX + 34 * mShopSc;
  const mLanternY = mShopY - 56 * mShopSc;
  const mCurryX = mShopX + 18 * mShopSc;
  const mCurryY = mShopY - 29 * mShopSc;
  const mLoupeX = mShopX - 6 * mShopSc;
  const mLoupeY = mShopY - 27 * mShopSc;

  // Tiền cảnh Phải (chuẩn tỷ lệ thoáng rừng, bám đất cứng): Gốc Cây Rêu bày Kem Tươi Arasan (Tập 158/333) + Trái Đào & Onigiri + Gương Bạc + Nấm Phát Sáng Đêm!
  const mCreamSc = Math.min(unit * 0.90, 1.12);
  const mCreamX = Math.min(w - 44 * mCreamSc, cx + spread * 0.96);
  const mCreamY = fy - 1 * unit;
  const mGlassX = mCreamX - 24 * mCreamSc;
  const mGlassY = mCreamY - 11 * mCreamSc;
  const mTeaX = mCreamX + 18 * mCreamSc;
  const mTeaY = mCreamY - 26 * mCreamSc;
  const mShroomX = Math.min(w - 18 * unit, mCreamX + 34 * mCreamSc);
  const mShroomY = fy + 1;

  // Mặt Rừng liền mạch (fy -> h): Nới rộng HỒ SUỐI BÌA RỪNG GẤP ĐÔI (~174px Mobile / ~295px PC), né gọn thềm gỗ trái & Momonga góc phải!
  const mDeckW = Math.min(w * 0.27, mShopX + 26 * mShopSc);
  const mRightBankX = Math.min(w - 52 * unit, cx + spread * 0.84);
  const mMirrorLeftMin = mDeckW + 6 * unit;
  const mMirrorRightMax = mRightBankX - 14 * unit;
  const mAvailMirW = Math.max(68 * unit, mMirrorRightMax - mMirrorLeftMin);
  const mMirrorX = (mMirrorLeftMin + mMirrorRightMax) * 0.5;
  const mMirrorY = fy + fh * 0.43;
  const mMirrorRx = Math.min(mAvailMirW * 0.48, 118 * unit);
  const mMirrorRy = fh * 0.44;

  // --- ĐỢT 4: HACHIWARE (dark/midnight) v177 — HANG ĐÁ ẤM ĐÈN DÂY TÓC · THUNG LŨNG ĐÊM CỰC QUANG & LÀNG NHÀ VÒM XA · NỀN ĐẤT LIỀN MẠCH (0 CẮT fy!) · HỒ ĐÊM SAO BĂNG TO TRONG VẮT & ĐOM ĐÓM 60FPS! ---
  const hMoonX = cx + Math.min(w * 0.16, fy * 0.36);
  const hMoonY = fy * 0.20;
  const hCaveOpenHW = Math.min(w * 0.365, spread * 0.98);
  const hCaveLeftX = cx - hCaveOpenHW;
  const hCaveRightX = cx + hCaveOpenHW;
  const hCaveTopY = 25 * unit;

  // Vách trái ấm áp: Bóng đèn dây tóc · Bàn thùng carton đặt Mì Charimera (Tập 35) & Máy ảnh (Tập 114) · Đàn Guitar & Sasumata xanh · Sách Cấp 5
  const hBulbX = hCaveLeftX + 16 * unit;
  const hBulbY = fy * 0.27;
  const hTableSc = Math.min(unit * 0.90, 1.12);
  const hTableX = Math.max(44 * hTableSc, hCaveLeftX + 12 * unit);
  const hTableY = fy * 0.925;
  const hRamenX = hTableX + 4 * hTableSc;
  const hRamenY = hTableY - 21 * hTableSc;
  const hCamX = hTableX - 18 * hTableSc;
  const hCamY = hTableY - 19 * hTableSc;
  const hGuitarX = Math.max(18 * unit, hTableX - 38 * hTableSc);
  const hGuitarY = fy * 0.905;

  // Vách phải phép màu đêm: Dải Ruy-băng Xanh da trời (Tập 137–139) · Đèn lồng giấy mini · Cụm Nấm phát sáng sinh học
  const hRibbonX = hCaveRightX - 14 * unit;
  const hRibbonY = fy * 0.65;
  const hLanternRX = hCaveRightX - 4 * unit;
  const hLanternRY = fy * 0.44;
  const hShroomX = Math.min(w - 22 * unit, hCaveRightX + 4 * unit);
  const hShroomY = fy * 0.935;

  // Mặt sàn liền mạch (fy -> h): Đệm xanh + Gối & Bánh quy chia đôi (trái) · Nới rộng HỒ ĐÊM SAO BĂNG (~197px Mobile / ~305px PC) · Lọ Konpeito (phải, né gọn Momonga!)
  const hMatSc = Math.min(unit * 0.74, 0.92);
  const hMatX = Math.max(32 * unit, hCaveLeftX - 4 * unit);
  const hJarSc = Math.min(unit * 0.82, 1.02);
  const hJarX = Math.min(w - 64 * unit, hCaveRightX + 10 * unit);
  const hJarY = fy + fh * 0.56;
  const hMatRight = hMatX + 24 * hMatSc;
  const hJarLeft = hJarX - 10 * hJarSc;
  const hAvailLakeW = Math.max(68 * unit, (hJarLeft - 6 * unit) - (hMatRight + 6 * unit));
  const hLakeX = (hMatRight + 6 * unit + hJarLeft - 6 * unit) * 0.5;
  const hLakeY = fy + fh * 0.43;
  const hLakeRx = Math.min(hAvailLakeW * 0.48, 122 * unit);
  const hLakeRy = fh * 0.44;

  return {
    w, h, cx, fh, fy, isWide, unit,
    sunX, sunY, spread,
    windmillX, windmillY, windmillSc,
    domeX, domeY, domeSc, winX, winY, chimneyX, chimneyY,
    treeX, treeBaseY, treeSc,
    boardX, boardY, boardSc,
    hotcakeX, hotcakeY, hotcakeSc,
    picnicX, picnicY, picnicSc,
    puddleX, puddleY, puddleRx, puddleRy,
    pierrotX, pierrotY, pierrotSc,
    uSunX, uSunY, uAlleyHalf,
    uRouX, uRouY, uRouSc, uSignX, uSignY, uRamenX, uRamenY, uLanternLX, uLanternLY,
    uFeastX, uFeastY, uFeastSc, uPuddingX, uPuddingY, uCookerX, uCookerY, uChestX, uChestY, uRockX, uRockY,
    uStaffTip1X, uStaffTip1Y, uStaffTip2X, uStaffTip2Y, uLanternRX, uLanternRY,
    uDngX, uDngSc, uRockSc, uPizzaX, uPizzaY, uPuddleX, uPuddleY, uPuddleRx, uPuddleRy,
    // --- ĐỢT 3: MOMONGA (ice) v166 — BAN CÔNG ĐÁ PHA LÊ TRÊN BIỂN MÂY & ĐẢO HOA ĐÀO BAY ---
    mSunX, mSunY, mPillarW, mRailY, mIsleLX, mIsleLY, mIsleRX, mIsleRY,
    mShopX, mShopY, mShopSc, mGlassX, mGlassY, mLanternX, mLanternY, mCurryX, mCurryY, mTeaX, mTeaY, mLoupeX, mLoupeY,
    mCreamX, mCreamY, mCreamSc, mShroomX, mShroomY,
    mDekaX, mDekaY, mChimeX, mChimeY,
    mDeckW, mRightBankX, mMirrorX, mMirrorY, mMirrorRx, mMirrorRy,
    // --- ĐỢT 4: HACHIWARE (dark/midnight) v166 — HANG ĐÁ ẤM ĐÈN DÂY TÓC & HỒ ĐÊM SAO BĂNG ---
    hMoonX, hMoonY, hCaveOpenHW, hCaveLeftX, hCaveRightX, hCaveTopY,
    hBulbX, hBulbY, hTableX, hTableY, hTableSc, hRamenX, hRamenY, hCamX, hCamY, hGuitarX, hGuitarY,
    hLanternRX, hLanternRY, hShroomX, hShroomY, hRibbonX, hRibbonY, hMatX, hMatSc,
    hLakeX, hLakeY, hLakeRx, hLakeRy, hJarX, hJarY, hJarSc,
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
// =========================================================================
// 1. PHONG CÁCH BÓNG CỨNG (MANGA / COMIC FIGURE DISPLAY BOX)
//    Nền giấy chấm bi screentone + tia sáng đồ họa + sàn kẻ lưới phối cảnh
// =========================================================================

function veNenTu_Manga(S) {
  let { w, h, cacheKey, c, ctx, isDark, isMid, fh, fy } = S;
  const wallTop = isDark ? "#181614" : isMid ? "#101928" : "#F6E9CE";
  const wallBot = isDark ? "#1F1D1A" : isMid ? "#162235" : "#FFFBF1";
  const wallDot = isDark ? "rgba(242,226,198,0.095)" : isMid ? "rgba(196,220,255,0.105)" : "rgba(68,44,22,0.09)";
  const beamCol = isDark ? "rgba(227,121,78,0.11)" : isMid ? "rgba(91,163,236,0.13)" : "rgba(255,255,255,0.62)";
  const inkCol = isDark ? "#EFE2CA" : isMid ? "#D8E8FC" : "#2C1D11";
  const subInkCol = isDark ? "rgba(239,226,202,0.22)" : isMid ? "rgba(155,196,246,0.24)" : "rgba(44,29,17,0.18)";
  const gridCol = isDark ? "rgba(239,226,202,0.24)" : isMid ? "rgba(155,196,246,0.26)" : "rgba(44,29,17,0.20)";
  const floorBg = isDark ? "#2A2723" : isMid ? "#1E2E47" : "#F6E9CE";
  const floorBot = isDark ? "#1A1815" : isMid ? "#101A2B" : "#EBD8B2";
  const shadowCol = isDark ? "rgba(0,0,0,0.52)" : isMid ? "rgba(3,7,14,0.56)" : "rgba(44,29,17,0.20)";
  const accentCol = isDark ? "#E3794E" : isMid ? "#5BA3EC" : "#E86A38";
  const ledCoreCol = isDark ? "#FFEAB8" : isMid ? "#EFF8FF" : "#FFF8C9";

  // Nền tường giấy truyện tranh hài hòa với --mg-sub & --mg-bg
  const wallGrad = ctx.createLinearGradient(0, 0, 0, fy);
  wallGrad.addColorStop(0, wallTop);
  wallGrad.addColorStop(1, wallBot);
  ctx.fillStyle = wallGrad;
  ctx.fillRect(0, 0, w, fy);

  // Chùm sáng spotlight hình thang đồ họa từ đỉnh tủ
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(w * 0.14, 0);
  ctx.lineTo(w * 0.86, 0);
  ctx.lineTo(w * 0.96, fy);
  ctx.lineTo(w * 0.04, fy);
  ctx.closePath();
  ctx.fillStyle = beamCol;
  ctx.fill();
  ctx.restore();

  // Chấm bi halftone / screentone chuyển sắc tinh tế (thưa ở tâm để tôn quà 3D)
  ctx.fillStyle = wallDot;
  const step = 11;
  for (let y = 7; y < fy - 6; y += step) {
    const shift = (Math.floor(y / step) % 2) * (step * 0.5);
    const yNorm = y / Math.max(1, fy);
    for (let x = 6 + shift; x < w - 6; x += step) {
      const xDist = Math.abs(x - w * 0.5) / Math.max(1, w * 0.5);
      const tone = Math.max(0.28, 1 - yNorm * 0.45 + xDist * 0.25);
      const rad = 0.85 + Math.min(0.6, tone * 0.5);
      ctx.beginPath();
      ctx.arc(x, y, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Khung panel comic sắc nét + viền chỉ mảnh bên trong
  ctx.strokeStyle = inkCol;
  ctx.lineWidth = 2;
  ctx.strokeRect(10, 10, w - 20, fy - 18);
  ctx.strokeStyle = subInkCol;
  ctx.lineWidth = 1;
  ctx.strokeRect(14, 14, w - 28, fy - 26);

  // Đèn thanh comic đỉnh tủ
  const barW = w * 0.72;
  const barX = (w - barW) * 0.5;
  ctx.fillStyle = accentCol;
  ctx.fillRect(barX, 0, barW, 6.5);
  ctx.fillStyle = ledCoreCol;
  ctx.fillRect(barX + 8, 1.2, barW - 16, 2.2);
  ctx.strokeStyle = inkCol;
  ctx.lineWidth = 1.6;
  ctx.strokeRect(barX, 0.8, barW, 5.8);

  // Sàn tủ kính: Lưới phối cảnh Comic khớp tông giấy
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
  ctx.lineWidth = 1.1;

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

function veNenTu_Glass(S) {
  let { w, h, cacheKey, c, ctx, isDark, isMid, fh, fy } = S;

  // 1. Vách kính lõm quang học khớp 100% --gl-card-bg của 06-phong-cach-kinh-lom.css
  const wallGrad = ctx.createLinearGradient(0, 0, 0, fy);
  if (isDark) {
    wallGrad.addColorStop(0, "#131211");
    wallGrad.addColorStop(0.48, "#1B1917");
    wallGrad.addColorStop(1, "#23201D");
  } else if (isMid) {
    wallGrad.addColorStop(0, "#0D1523");
    wallGrad.addColorStop(0.48, "#131F32");
    wallGrad.addColorStop(1, "#1B2B44");
  } else {
    wallGrad.addColorStop(0, "#EFE1C4");
    wallGrad.addColorStop(0.48, "#FAF3E2");
    wallGrad.addColorStop(1, "#FFFDF8");
  }
  ctx.fillStyle = wallGrad;
  ctx.fillRect(0, 0, w, fy);

  // 2. Quầng khúc xạ studio đồng bộ --gl-orb-1 & --gl-orb-2
  const orb1 = ctx.createRadialGradient(w * 0.24, fy * 0.30, 4, w * 0.24, fy * 0.30, w * 0.48);
  orb1.addColorStop(0, isDark ? "rgba(255, 232, 186, 0.11)" : isMid ? "rgba(124, 186, 255, 0.18)" : "rgba(255, 252, 240, 0.72)");
  orb1.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = orb1;
  ctx.fillRect(0, 0, w, fy);

  const orb2 = ctx.createRadialGradient(w * 0.78, fy * 0.62, 4, w * 0.78, fy * 0.62, w * 0.44);
  orb2.addColorStop(0, isDark ? "rgba(206, 130, 82, 0.09)" : isMid ? "rgba(95, 179, 156, 0.13)" : "rgba(235, 198, 134, 0.24)");
  orb2.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = orb2;
  ctx.fillRect(0, 0, w, fy);

  // 3. Độ sâu lòng kính lõm phía trên & vầng tụ sáng (caustic crescent) mép dưới kính
  const topRecess = ctx.createLinearGradient(0, 0, 0, 26);
  topRecess.addColorStop(0, isDark ? "rgba(0,0,0,0.42)" : isMid ? "rgba(3,8,18,0.46)" : "rgba(136,98,46,0.12)");
  topRecess.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = topRecess;
  ctx.fillRect(0, 0, w, 26);

  ctx.save();
  ctx.translate(w * 0.5, fy + 4);
  ctx.scale(1.0, 0.46);
  const causticR = Math.max(w * 0.46, 180);
  const causticCrescent = ctx.createRadialGradient(0, 0, 8, 0, 0, causticR);
  causticCrescent.addColorStop(0, isDark ? "rgba(255, 242, 210, 0.13)" : isMid ? "rgba(216, 238, 255, 0.15)" : "rgba(255, 254, 248, 0.90)");
  causticCrescent.addColorStop(0.65, isDark ? "rgba(255, 242, 210, 0.04)" : isMid ? "rgba(216, 238, 255, 0.05)" : "rgba(255, 252, 240, 0.32)");
  causticCrescent.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = causticCrescent;
  ctx.beginPath();
  ctx.arc(0, 0, causticR, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 4. Khung vách kính mờ & các thanh chia khoang tinh tế
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(14, 14, w - 28, fy - 24, 16);
  ctx.strokeStyle = isDark ? "rgba(255,244,214,0.14)" : isMid ? "rgba(220,238,255,0.17)" : "rgba(182,142,82,0.30)";
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.beginPath();
  ctx.roundRect(15.2, 15.2, w - 30.4, fy - 26.4, 15);
  ctx.strokeStyle = isDark ? "rgba(255,248,228,0.07)" : isMid ? "rgba(240,248,255,0.08)" : "rgba(255,255,255,0.86)";
  ctx.lineWidth = 1;
  ctx.stroke();

  for (let i = 1; i <= 3; i++) {
    const rx = Math.round((w / 4) * i) + 0.5;
    ctx.beginPath();
    ctx.moveTo(rx, 18);
    ctx.lineTo(rx, fy - 14);
    ctx.strokeStyle = isDark ? "rgba(255,244,214,0.055)" : isMid ? "rgba(210,232,255,0.07)" : "rgba(255,255,255,0.52)";
    ctx.lineWidth = 1.2;
    ctx.stroke();
    if (!isDark && !isMid) {
      ctx.beginPath();
      ctx.moveTo(rx + 1.2, 18);
      ctx.lineTo(rx + 1.2, fy - 14);
      ctx.strokeStyle = "rgba(182,142,82,0.12)";
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }
  }
  ctx.restore();

  // 5. Thanh đèn quang học mảnh đỉnh tủ
  const ledG = ctx.createLinearGradient(w * 0.16, 0, w * 0.84, 0);
  ledG.addColorStop(0, "rgba(255,255,255,0)");
  ledG.addColorStop(0.22, isDark ? "rgba(255,244,214,0.72)" : isMid ? "rgba(210,236,255,0.85)" : "rgba(255,254,246,0.96)");
  ledG.addColorStop(0.78, isDark ? "rgba(255,244,214,0.72)" : isMid ? "rgba(210,236,255,0.85)" : "rgba(255,254,246,0.96)");
  ledG.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = ledG;
  ctx.fillRect(w * 0.15, 2, w * 0.7, 3.2);

  // 6. Sàn kính phản quang (Alabaster-glass / Smoked Obsidian / Sapphire)
  const flG = ctx.createLinearGradient(0, fy, 0, h);
  if (isDark) {
    flG.addColorStop(0, "#211E1B");
    flG.addColorStop(0.45, "#161412");
    flG.addColorStop(1, "#100F0E");
  } else if (isMid) {
    flG.addColorStop(0, "#1A2B45");
    flG.addColorStop(0.45, "#111E32");
    flG.addColorStop(1, "#0B121E");
  } else {
    flG.addColorStop(0, "#FBF5E6");
    flG.addColorStop(0.38, "#F2E5CA");
    flG.addColorStop(1, "#E4D1AE");
  }
  ctx.fillStyle = flG;
  ctx.fillRect(0, fy, w, fh);

  // Đổ bóng tiếp xúc nhẹ + quầng phản quang elip mềm dưới tâm vật phẩm
  const poolG = ctx.createRadialGradient(w * 0.5, fy + fh * 0.45, 4, w * 0.5, fy + fh * 0.45, w * 0.36);
  poolG.addColorStop(0, isDark ? "rgba(255,236,196,0.14)" : isMid ? "rgba(164,214,255,0.18)" : "rgba(255,252,242,0.75)");
  poolG.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = poolG;
  ctx.fillRect(0, fy, w, fh);

  if (!isDark && !isMid) {
    ctx.save();
    ctx.translate(w * 0.5, fy + fh * 0.52);
    ctx.scale(1.0, 0.16);
    const contactG = ctx.createRadialGradient(0, 0, 8, 0, 0, Math.min(130, w * 0.32));
    contactG.addColorStop(0, "rgba(138,100,48,0.14)");
    contactG.addColorStop(0.6, "rgba(138,100,48,0.05)");
    contactG.addColorStop(1, "rgba(138,100,48,0)");
    ctx.fillStyle = contactG;
    ctx.beginPath();
    ctx.arc(0, 0, Math.min(130, w * 0.32), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Viền mép kính sáng tại chân tường
  if (!isDark && !isMid) {
    ctx.fillStyle = "rgba(182,142,82,0.24)";
    ctx.fillRect(0, fy - 1, w, 1);
  }
  ctx.fillStyle = isDark ? "rgba(255,244,214,0.28)" : isMid ? "rgba(220,238,255,0.36)" : "rgba(255,255,255,0.94)";
  ctx.fillRect(0, fy, w, 1.5);
  return _storeCabinetBgCache(cacheKey, c);
}

function veNenTu_Emboss(S) {
  let { w, h, cacheKey, c, ctx, isDark, isMid, fh, fy } = S;
  const bgCol = isDark ? "#1A1816" : isMid ? "#111C2D" : "#F4ECE0";
  const insetCol = isDark ? "#131210" : isMid ? "#0C1421" : "#EAE0D0";
  const hiLine = isDark ? "rgba(255,246,228,0.085)" : isMid ? "rgba(196,224,255,0.10)" : "rgba(255,254,250,0.92)";
  const shLine = isDark ? "rgba(0,0,0,0.68)" : isMid ? "rgba(3,8,16,0.74)" : "rgba(126,90,44,0.24)";
  const accentMark = isDark ? "#D6AE68" : isMid ? "#9ABCE0" : "#9C4E24";

  ctx.fillStyle = bgCol;
  ctx.fillRect(0, 0, w, fy);

  // Hốc trưng bày Passe-Partout dập chìm 2 tầng
  const pad = 14;
  const innerW = w - pad * 2;
  const innerH = fy - pad - 10;
  ctx.fillStyle = insetCol;
  ctx.beginPath();
  ctx.roundRect(pad, pad, innerW, innerH, 10);
  ctx.fill();

  // Viền rãnh dập chìm đôi bo góc khớp khít
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(pad + 0.5, pad + 0.5, innerW - 1, innerH - 1, 10);
  ctx.strokeStyle = shLine;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.beginPath();
  ctx.roundRect(pad + 2, pad + 2, innerW - 4, innerH - 4, 8.5);
  ctx.strokeStyle = hiLine;
  ctx.lineWidth = 1.1;
  ctx.stroke();

  // Rãnh phụ tầng thứ 2 mảnh tinh tế
  ctx.beginPath();
  ctx.roundRect(pad + 5.5, pad + 5.5, innerW - 11, innerH - 11, 6.5);
  ctx.strokeStyle = isDark ? "rgba(255,244,224,0.035)" : isMid ? "rgba(196,224,255,0.045)" : "rgba(126,90,44,0.10)";
  ctx.lineWidth = 0.8;
  ctx.stroke();
  ctx.restore();

  // Vân giấy cotton dệt mịn hai chiều (khớp --em-grain-a & --em-grain-b)
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(pad + 2, pad + 2, innerW - 4, innerH - 4, 8.5);
  ctx.clip();
  ctx.strokeStyle = isDark ? "rgba(255,244,224,0.018)" : isMid ? "rgba(196,222,255,0.022)" : "rgba(128,92,48,0.028)";
  ctx.lineWidth = 1;
  for (let y = pad + 6; y < fy - 12; y += 6) {
    ctx.beginPath();
    ctx.moveTo(pad + 3, y);
    ctx.lineTo(w - pad - 3, y);
    ctx.stroke();
  }
  ctx.strokeStyle = isDark ? "rgba(0,0,0,0.08)" : isMid ? "rgba(3,8,16,0.09)" : "rgba(255,254,248,0.18)";
  for (let x = pad + 6; x < w - pad - 4; x += 6) {
    ctx.beginPath();
    ctx.moveTo(x, pad + 3);
    ctx.lineTo(x, fy - 12);
    ctx.stroke();
  }
  ctx.restore();

  // 4 Khuy góc in chìm tinh gọn (Terracotta / Champagne Brass / Pewter Silver)
  const corners = [
    [pad + 10, pad + 10, 1, 1],
    [w - pad - 10, pad + 10, -1, 1],
    [pad + 10, fy - 20, 1, -1],
    [w - pad - 10, fy - 20, -1, -1],
  ];
  ctx.strokeStyle = accentMark;
  ctx.lineWidth = 1.35;
  corners.forEach(([cx, cy, dx, dy]) => {
    ctx.beginPath();
    ctx.moveTo(cx, cy + dy * 8);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + dx * 8, cy);
    ctx.stroke();
    ctx.fillStyle = accentMark;
    ctx.beginPath();
    ctx.arc(cx + dx * 3.5, cy + dy * 3.5, 1.25, 0, Math.PI * 2);
    ctx.fill();
  });

  // Đèn rọi bảo tàng dịu nhẹ từ đỉnh hốc
  const wash = ctx.createRadialGradient(w * 0.5, pad, 8, w * 0.5, fy * 0.45, w * 0.56);
  wash.addColorStop(0, isDark ? "rgba(242,216,167,0.11)" : isMid ? "rgba(182,216,252,0.12)" : "rgba(255,253,246,0.56)");
  wash.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = wash;
  ctx.fillRect(pad, pad, innerW, innerH);

  // Sàn bệ giấy bảo tàng / chữ nổi lì khớp --em-plank
  const flG = ctx.createLinearGradient(0, fy, 0, h);
  flG.addColorStop(0, isDark ? "#23201D" : isMid ? "#1A2940" : "#F3E7D2");
  flG.addColorStop(1, isDark ? "#171513" : isMid ? "#101A2B" : "#E4D3B5");
  ctx.fillStyle = flG;
  ctx.fillRect(0, fy, w, fh);

  // Bóng tiếp xúc rất mềm dưới tâm cụm vật phẩm
  ctx.save();
  ctx.translate(w * 0.5, fy + fh * 0.52);
  ctx.scale(1.0, 0.16);
  const flShadow = ctx.createRadialGradient(0, 0, 8, 0, 0, Math.min(136, w * 0.34));
  flShadow.addColorStop(0, isDark ? "rgba(0,0,0,0.42)" : isMid ? "rgba(2,6,14,0.46)" : "rgba(126,90,44,0.16)");
  flShadow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = flShadow;
  ctx.beginPath();
  ctx.arc(0, 0, Math.min(136, w * 0.34), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = hiLine;
  ctx.fillRect(0, fy, w, 1.5);
  ctx.fillStyle = shLine;
  ctx.fillRect(0, fy - 1.2, w, 1.2);
  return _storeCabinetBgCache(cacheKey, c);
}
// =========================================================================
// 5. PHONG CÁCH BAN ĐẦU (CLASSIC — VÁCH GỖ SỌC DỌC + VÒM ĐÈN + SÀN GƯƠNG SƠN MÀI)
// =========================================================================
// 1. Nền gốc khoang tủ

function veNenTu_CoDien(S) {
  let { w, h, cacheKey, c, ctx, isDark, isMid, fh, fy } = S;
  {
  const baseGrad = ctx.createLinearGradient(0, 0, 0, h);
  if (isDark) {
    baseGrad.addColorStop(0, "#211E1B");
    baseGrad.addColorStop(0.58, "#1A1816");
    baseGrad.addColorStop(1, "#141312");
  } else if (isMid) {
    baseGrad.addColorStop(0, "#162336");
    baseGrad.addColorStop(0.58, "#121C2C");
    baseGrad.addColorStop(1, "#0D1522");
  } else {
    baseGrad.addColorStop(0, "#F6ECD6");
    baseGrad.addColorStop(0.58, "#EFE2C6");
    baseGrad.addColorStop(1, "#E3CFA8");
  }
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, w, h);

  // 2. Vách gỗ sọc dọc tinh tế (honey-oak sáng ấm / walnut / slate-wood)
  for (let x = 0; x < w; x += 16) {
    ctx.fillStyle = isDark
      ? "rgba(255,246,228,0.032)"
      : isMid
      ? "rgba(196,224,255,0.04)"
      : "rgba(255,252,244,0.28)";
    ctx.fillRect(x, 0, 2, h);
    ctx.fillStyle = isDark
      ? "rgba(0,0,0,0.22)"
      : isMid
      ? "rgba(4,10,20,0.24)"
      : "rgba(156,118,68,0.08)";
    ctx.fillRect(x + 2, 0, 4, h);
  }

  // 3. Vignette viền hốc tủ
  const vig = ctx.createRadialGradient(w * 0.5, h * 0.46, 30, w * 0.5, h * 0.46, Math.max(w * 0.58, h * 0.65));
  if (isDark) {
    vig.addColorStop(0, "rgba(255,246,228,0.055)");
    vig.addColorStop(0.58, "rgba(28,26,24,0.06)");
    vig.addColorStop(1, "rgba(8,7,6,0.56)");
  } else if (isMid) {
    vig.addColorStop(0, "rgba(220,238,255,0.07)");
    vig.addColorStop(0.58, "rgba(18,28,44,0.08)");
    vig.addColorStop(1, "rgba(4,10,20,0.56)");
  } else {
    vig.addColorStop(0, "rgba(255,253,246,0.42)");
    vig.addColorStop(0.58, "rgba(235,216,178,0.08)");
    vig.addColorStop(1, "rgba(166,128,74,0.22)");
  }
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

  // 4. Hốc vòm kính phía sau + chỉ viền đồng thau ấm nhẹ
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
    archGrad.addColorStop(0, "rgba(255,248,232,0.045)");
    archGrad.addColorStop(0.7, "rgba(26,24,22,0.22)");
    archGrad.addColorStop(1, "rgba(10,9,8,0.46)");
  } else if (isMid) {
    archGrad.addColorStop(0, "rgba(220,238,255,0.06)");
    archGrad.addColorStop(0.7, "rgba(16,26,42,0.24)");
    archGrad.addColorStop(1, "rgba(7,13,24,0.46)");
  } else {
    archGrad.addColorStop(0, "rgba(255,253,246,0.34)");
    archGrad.addColorStop(0.7, "rgba(228,208,170,0.14)");
    archGrad.addColorStop(1, "rgba(192,158,104,0.20)");
  }
  ctx.fillStyle = archGrad;
  ctx.fill();
  const archStrokeGrad = ctx.createLinearGradient(0, ay, 0, ay + ah);
  if (isDark) {
    archStrokeGrad.addColorStop(0, "rgba(218,176,104,0.04)");
    archStrokeGrad.addColorStop(0.28, "rgba(218,176,104,0.14)");
    archStrokeGrad.addColorStop(1, "rgba(218,176,104,0.05)");
  } else if (isMid) {
    archStrokeGrad.addColorStop(0, "rgba(164,204,248,0.05)");
    archStrokeGrad.addColorStop(0.28, "rgba(164,204,248,0.16)");
    archStrokeGrad.addColorStop(1, "rgba(164,204,248,0.06)");
  } else {
    archStrokeGrad.addColorStop(0, "rgba(188,148,88,0.14)");
    archStrokeGrad.addColorStop(0.28, "rgba(255,252,242,0.55)");
    archStrokeGrad.addColorStop(1, "rgba(188,148,88,0.24)");
  }
  ctx.strokeStyle = archStrokeGrad;
  ctx.lineWidth = 1.1;
  ctx.stroke();
  ctx.restore();

  // 6. Ánh đèn tủ kính loang cực mịn
  drawClassicCabinetLed(ctx, w, h, isDark, isMid);

  // 7. Đáy tủ kính kiểu SÀN BÓNG (gỗ ngà sáng / walnut / midnight slate-wood)
  const backAo = ctx.createLinearGradient(0, fy - 16, 0, fy);
  backAo.addColorStop(0, "rgba(0,0,0,0)");
  backAo.addColorStop(1, isDark ? "rgba(0,0,0,0.58)" : isMid ? "rgba(2,6,14,0.60)" : "rgba(138,104,58,0.18)");
  ctx.fillStyle = backAo;
  ctx.fillRect(0, fy - 16, w, 16);

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, fy, w, fh);
  ctx.clip();

  const fGrad = ctx.createLinearGradient(0, fy, 0, h);
  if (isDark) {
    fGrad.addColorStop(0, "#0E0D0C");
    fGrad.addColorStop(0.18, "#191715");
    fGrad.addColorStop(0.55, "#211E1B");
    fGrad.addColorStop(0.88, "#161412");
    fGrad.addColorStop(1, "#0D0C0B");
  } else if (isMid) {
    fGrad.addColorStop(0, "#09111D");
    fGrad.addColorStop(0.18, "#121E31");
    fGrad.addColorStop(0.55, "#182740");
    fGrad.addColorStop(0.88, "#101B2D");
    fGrad.addColorStop(1, "#080F1A");
  } else {
    fGrad.addColorStop(0, "#D8C198");
    fGrad.addColorStop(0.18, "#EFE2C8");
    fGrad.addColorStop(0.55, "#F7EEDC");
    fGrad.addColorStop(0.88, "#E8D4AE");
    fGrad.addColorStop(1, "#D2B88C");
  }
  ctx.fillStyle = fGrad;
  ctx.fillRect(0, fy, w, fh);

  for (let x = 0; x < w; x += 16) {
    const slatRef = ctx.createLinearGradient(0, fy, 0, h);
    slatRef.addColorStop(
      0,
      isDark ? "rgba(255,244,220,0.065)" : isMid ? "rgba(210,232,255,0.08)" : "rgba(255,252,242,0.28)"
    );
    slatRef.addColorStop(0.65, "rgba(255,255,255,0.02)");
    slatRef.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = slatRef;
    ctx.fillRect(x, fy, 2, fh);
  }

  ctx.save();
  ctx.translate(w * 0.5, fy + fh * 0.44);
  ctx.scale(1.0, 0.28);
  const floorPool = ctx.createRadialGradient(0, 0, 8, 0, 0, w * 0.46);
  if (isDark) {
    floorPool.addColorStop(0, "rgba(255,238,184,0.34)");
    floorPool.addColorStop(0.38, "rgba(246,206,124,0.16)");
    floorPool.addColorStop(0.72, "rgba(218,168,84,0.04)");
    floorPool.addColorStop(1, "rgba(218,168,84,0)");
  } else if (isMid) {
    floorPool.addColorStop(0, "rgba(238,248,255,0.32)");
    floorPool.addColorStop(0.38, "rgba(200,226,255,0.15)");
    floorPool.addColorStop(0.72, "rgba(164,198,240,0.038)");
    floorPool.addColorStop(1, "rgba(164,198,240,0)");
  } else {
    floorPool.addColorStop(0, "rgba(255,253,242,0.68)");
    floorPool.addColorStop(0.38, "rgba(255,244,210,0.30)");
    floorPool.addColorStop(0.72, "rgba(235,204,142,0.08)");
    floorPool.addColorStop(1, "rgba(235,204,142,0)");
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
    specStreak.addColorStop(0, "rgba(255,248,224,0.32)");
    specStreak.addColorStop(0.45, "rgba(255,226,158,0.13)");
    specStreak.addColorStop(1, "rgba(255,226,158,0)");
  } else if (isMid) {
    specStreak.addColorStop(0, "rgba(255,255,255,0.32)");
    specStreak.addColorStop(0.45, "rgba(218,238,255,0.13)");
    specStreak.addColorStop(1, "rgba(218,238,255,0)");
  } else {
    specStreak.addColorStop(0, "rgba(255,255,250,0.58)");
    specStreak.addColorStop(0.45, "rgba(255,246,216,0.22)");
    specStreak.addColorStop(1, "rgba(255,246,216,0)");
  }
  ctx.fillStyle = specStreak;
  ctx.beginPath();
  ctx.arc(0, 0, w * 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const diagSheen = ctx.createLinearGradient(w * 0.14, fy, w * 0.72, h);
  diagSheen.addColorStop(0, "rgba(255,255,255,0)");
  diagSheen.addColorStop(0.36, "rgba(255,255,255,0)");
  diagSheen.addColorStop(0.48, isMid ? "rgba(235,246,255,0.11)" : isDark ? "rgba(255,246,220,0.095)" : "rgba(255,254,248,0.24)");
  diagSheen.addColorStop(0.56, isMid ? "rgba(235,246,255,0.04)" : isDark ? "rgba(255,246,220,0.035)" : "rgba(255,254,248,0.08)");
  diagSheen.addColorStop(0.68, "rgba(255,255,255,0)");
  diagSheen.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = diagSheen;
  ctx.fillRect(0, fy, w, fh);

  const sideFloorVig = ctx.createLinearGradient(0, 0, w, 0);
  const edgeCol = isDark ? "rgba(0,0,0,0.58)" : isMid ? "rgba(2,6,14,0.56)" : "rgba(148,112,62,0.20)";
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
  castPenumbra.addColorStop(0, isDark ? "rgba(0,0,0,0.60)" : isMid ? "rgba(2,5,12,0.62)" : "rgba(116,84,42,0.26)");
  castPenumbra.addColorStop(0.46, isDark ? "rgba(0,0,0,0.30)" : isMid ? "rgba(2,5,12,0.32)" : "rgba(116,84,42,0.12)");
  castPenumbra.addColorStop(0.78, isDark ? "rgba(0,0,0,0.08)" : isMid ? "rgba(2,5,12,0.09)" : "rgba(116,84,42,0.03)");
  castPenumbra.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = castPenumbra;
  ctx.beginPath();
  ctx.arc(0, 0, 146, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.restore();

  const rimGrad = ctx.createLinearGradient(0, 0, w, 0);
  rimGrad.addColorStop(0, "rgba(255,255,255,0)");
  rimGrad.addColorStop(0.22, isMid ? "rgba(210,234,255,0.12)" : isDark ? "rgba(255,238,194,0.14)" : "rgba(255,252,240,0.34)");
  rimGrad.addColorStop(0.5, isMid ? "rgba(246,252,255,0.34)" : isDark ? "rgba(255,246,210,0.34)" : "rgba(255,254,248,0.68)");
  rimGrad.addColorStop(0.78, isMid ? "rgba(210,234,255,0.12)" : isDark ? "rgba(255,238,194,0.14)" : "rgba(255,252,240,0.34)");
  rimGrad.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = rimGrad;
  ctx.fillRect(0, fy, w, 1.5);

  ctx.fillStyle = isDark ? "rgba(0,0,0,0.55)" : isMid ? "rgba(2,6,14,0.58)" : "rgba(138,104,58,0.18)";
  ctx.fillRect(0, h - 3, w, 3);

  return _storeCabinetBgCache(cacheKey, c);
  }
}
function buildCabinetStaticBgUrl(themeId, stageW, stageH, surfaceId) {
  const key = themeId || "light";
  const rawSurf = surfaceId || (typeof getUiSurfaceId === "function" ? getUiSurfaceId() : (document.documentElement.getAttribute("data-surface") || "classic"));
  const surf = (rawSurf === "scifi" || rawSurf === "manga" || rawSurf === "wizard" || rawSurf === "lotr" || rawSurf === "chiikawa" || rawSurf === "glass" || rawSurf === "emboss") ? rawSurf : "classic";
  const { w, h } = getCabinetBgDims(stageW, stageH);
  const rawDpr = typeof window !== "undefined" ? (window.devicePixelRatio || 2) : 2;
  const maxDpr = w >= 920 ? 2 : 3;
  const bgDpr = Math.min(maxDpr, Math.max(2, Number(rawDpr) || 2));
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

  // Gom các biến dùng chung để chuyển sang hàm vẽ của từng phong cách (mỗi phong cách nằm ở 1 file riêng)
  const S = { themeId, stageW, stageH, surfaceId, key, rawSurf, surf, w, h, rawDpr, bgDpr, dprTag, cacheKey, c, ctx, isDark, isMid, fh, fy };

  if (surf === "scifi") return veNenTu_StarWars(S); // → xem file vẽ nền StarWars

  if (surf === "lotr") return veNenTu_TrungDia(S); // → xem file vẽ nền TrungDia

  if (surf === "wizard") return veNenTu_HarryPotter(S); // → xem file vẽ nền HarryPotter

  if (surf === "chiikawa") return veNenTu_Chiikawa(S); // → xem file vẽ nền Chiikawa

  if (surf === "manga") return veNenTu_Manga(S); // → xem file vẽ nền Manga

  if (surf === "glass") return veNenTu_Glass(S); // → Tủ bảo tàng pha lê Kính lõm

  if (surf === "emboss") return veNenTu_Emboss(S); // → Hộp trưng bày Passe-Partout Dập nổi

  return veNenTu_CoDien(S); // → phong cách Ban đầu (classic)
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
  const { w, h } = getCabinetBgDims(sw, sh);
  const rawDpr = typeof window !== "undefined" ? (window.devicePixelRatio || 2) : 2;
  const maxDpr = w >= 920 ? 2 : 3;
  const bgDpr = Math.min(maxDpr, Math.max(2, Number(rawDpr) || 2)).toFixed(2);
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
  let lineEl = cabinetSelectedEl && cabinetSelectedEl.isConnected ? cabinetSelectedEl : document.getElementById("cabinetSelectedLine");
  if (!lineEl || !lineEl.isConnected) {
    cabinetSelectedEl = null;
    return;
  }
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
function drawSciFiAtmosphereOverlay(ctx, w, h, baseKey, clock) {
  ctx.save();
  const isImp = baseKey === "dark";
  const isReb = baseKey === "mid";
  const isTat = baseKey === "sand";
  const accent = isImp ? "232, 40, 46" : isReb ? "56, 189, 248" : isTat ? "245, 158, 11" : "148, 163, 184";

  // Dải quét Hologram mảnh chạy dọc khoang chỉ huy
  const scanY = ((clock * 38) % (h + 40)) - 20;
  const scanG = ctx.createLinearGradient(0, scanY - 16, 0, scanY + 16);
  scanG.addColorStop(0, `rgba(${accent}, 0)`);
  scanG.addColorStop(0.5, `rgba(${accent}, ${isImp || isReb ? "0.11" : "0.07"})`);
  scanG.addColorStop(1, `rgba(${accent}, 0)`);
  ctx.fillStyle = scanG;
  ctx.fillRect(0, Math.max(0, scanY - 16), w, 32);

  // Vệt sao Hyperspace lướt nhẹ phía xa (cho Death Star & Rebel Base)
  if (isImp || isReb) {
    ctx.strokeStyle = isReb ? "rgba(186, 230, 255, 0.32)" : "rgba(255, 220, 225, 0.24)";
    ctx.lineWidth = 1.1;
    for (let i = 0; i < 7; i++) {
      const p = ((clock * (0.22 + (i % 3) * 0.08)) + i * 0.17) % 1;
      const sy = 22 + ((i * 47) % Math.max(60, h * 0.68));
      const sx = isReb ? p * (w + 40) - 20 : w + 20 - p * (w + 40);
      const len = 10 + (i % 4) * 6;
      ctx.globalAlpha = Math.sin(p * Math.PI) * 0.75;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + (isReb ? -len : len), sy);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  // Bóng phi thuyền TIE Fighter / X-Wing lướt tuần tra từ xa mỗi ~7 giây
  const shipCycle = (clock * 0.14) % 1;
  if (shipCycle < 0.65) {
    const sp = shipCycle / 0.65;
    const dir = isReb ? 1 : -1;
    const sx = dir > 0 ? -24 + sp * (w + 48) : w + 24 - sp * (w + 48);
    const sy = h * 0.24 + Math.sin(sp * Math.PI * 2) * 9;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.globalAlpha = Math.sin(sp * Math.PI) * (isImp || isReb ? 0.42 : 0.24);
    ctx.strokeStyle = `rgb(${accent})`;
    ctx.fillStyle = `rgb(${accent})`;
    ctx.lineWidth = 1.2;
    if (isReb) {
      // X-Wing silhouette + engine glow
      ctx.beginPath();
      ctx.moveTo(-7, -3.5); ctx.lineTo(5, 0); ctx.lineTo(-7, 3.5);
      ctx.moveTo(-5, 3.5); ctx.lineTo(5, 0); ctx.lineTo(-5, -3.5);
      ctx.stroke();
      ctx.fillStyle = "#38BDF8";
      ctx.beginPath(); ctx.arc(-6, 0, 1.8, 0, Math.PI * 2); ctx.fill();
    } else {
      // TIE Fighter hex wing silhouette
      ctx.beginPath();
      ctx.moveTo(-5, -5); ctx.lineTo(-5, 5);
      ctx.moveTo(5, -5); ctx.lineTo(5, 5);
      ctx.moveTo(-5, 0); ctx.lineTo(5, 0);
      ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 2.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();
}

function drawMangaAtmosphereOverlay(ctx, w, h, baseKey, clock) {
  ctx.save();
  const isDk = baseKey === "dark";
  const isMd = baseKey === "mid";
  const lineCol = isDk ? "rgba(239,226,202,0.075)" : isMd ? "rgba(186,222,255,0.085)" : "rgba(44,29,17,0.065)";
  ctx.strokeStyle = lineCol;
  ctx.lineWidth = 1.0;
  const cx = w * 0.5;
  const cy = h * 0.46;
  const rOuter = Math.hypot(w, h) * 0.62;
  const rInner = Math.min(w, h) * 0.37;
  for (let i = 0; i < 16; i++) {
    const ang = (i / 16) * Math.PI * 2 + Math.sin(clock * 0.8 + i) * 0.015;
    const pulse = 0.88 + 0.12 * Math.sin(clock * 3.2 + i * 1.7);
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(ang) * (rInner / pulse), cy + Math.sin(ang) * (rInner / pulse));
    ctx.lineTo(cx + Math.cos(ang) * rOuter, cy + Math.sin(ang) * rOuter);
    ctx.stroke();
  }
  // Sao 4 cánh manga ✦ lấp lánh đồng bộ màu nhấn --mg-accent-bg
  const starPts = [[w * 0.14, h * 0.2], [w * 0.86, h * 0.22], [w * 0.16, h * 0.72], [w * 0.84, h * 0.68]];
  const glintCol = isDk ? "#E3794E" : isMd ? "#5BA3EC" : "#E86A38";
  const coreCol = isDk ? "#FFEAB8" : isMd ? "#EFF8FF" : "#FFF8C9";
  starPts.forEach(([sx, sy], idx) => {
    const sc = 0.42 + 0.58 * Math.abs(Math.sin(clock * 2.2 + idx * 1.3));
    const r = 4.4 * sc;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.globalAlpha = 0.30 + sc * 0.42;
    ctx.fillStyle = glintCol;
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.quadraticCurveTo(0, 0, r, 0);
    ctx.quadraticCurveTo(0, 0, 0, r);
    ctx.quadraticCurveTo(0, 0, -r, 0);
    ctx.quadraticCurveTo(0, 0, 0, -r);
    ctx.fill();
    ctx.fillStyle = coreCol;
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(0.7, r * 0.22), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
  ctx.restore();
}

function drawGlassAtmosphereOverlay(ctx, w, h, baseKey, clock) {
  ctx.save();
  const isDk = baseKey === "dark";
  const isMd = baseKey === "mid";
  const shift = Math.sin(clock * 0.55) * w * 0.12;
  const g = ctx.createLinearGradient(w * 0.15 + shift, 0, w * 0.85 - shift, h * 0.85);
  g.addColorStop(0, "rgba(255,255,255,0)");
  if (isDk) {
    g.addColorStop(0.42, "rgba(255, 242, 210, 0.065)");
    g.addColorStop(0.54, "rgba(235, 192, 134, 0.045)");
  } else if (isMd) {
    g.addColorStop(0.42, "rgba(210, 234, 255, 0.075)");
    g.addColorStop(0.54, "rgba(140, 202, 255, 0.055)");
  } else {
    g.addColorStop(0.42, "rgba(255, 254, 248, 0.34)");
    g.addColorStop(0.54, "rgba(246, 224, 176, 0.20)");
  }
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Hạt ánh sáng thấu kính dịu nhẹ đồng bộ từng mode
  const moteRgb = isMd ? "214, 238, 255" : isDk ? "255, 240, 204" : "255, 252, 240";
  const rimGlowRgb = isMd ? "156, 212, 255" : isDk ? "244, 214, 158" : "235, 198, 134";
  for (let i = 0; i < 10; i++) {
    const t = ((clock * (0.025 + (i % 3) * 0.008)) + i * 0.11) % 1;
    const vFade = Math.sin(t * Math.PI);
    const pulse = 0.45 + 0.55 * Math.sin(clock * (1.3 + (i % 3) * 0.4) + i * 1.7);
    const alpha = vFade * pulse * (isDk || isMd ? 0.38 : 0.48);
    if (alpha < 0.04) continue;
    const px = w * (0.16 + ((i * 0.17) % 0.68)) + Math.sin(clock * 0.6 + i * 1.3) * 10;
    const py = h * 0.14 + t * (h * 0.68);
    const r = 1.0 + (i % 3) * 0.4;
    ctx.globalAlpha = alpha * 0.35;
    ctx.fillStyle = `rgb(${rimGlowRgb})`;
    ctx.beginPath();
    ctx.arc(px, py, r * 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = `rgb(${moteRgb})`;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawEmbossAtmosphereOverlay(ctx, w, h, baseKey, clock) {
  ctx.save();
  const isDk = baseKey === "dark";
  const isMd = baseKey === "mid";
  const fh = Math.round(Math.max(54, Math.min(64, h * 0.135)));
  const fy = h - fh;
  const pad = 14;
  const brassRgb = isMd ? "176, 206, 238" : isDk ? "232, 194, 126" : "202, 152, 86";
  const moteRgb = isMd ? "204, 226, 250" : isDk ? "248, 226, 178" : "242, 214, 162";

  // 1. Ánh lướt cực dịu ngang khung Passe-Partout bảo tàng
  const sweepProg = (clock * 0.16) % 1;
  const sx0 = -w * 0.45 + sweepProg * (w * 1.9);
  const glint = ctx.createLinearGradient(sx0, 0, sx0 + w * 0.34, fy);
  glint.addColorStop(0, `rgba(${brassRgb}, 0)`);
  glint.addColorStop(0.44, `rgba(${brassRgb}, ${isDk || isMd ? "0.045" : "0.065"})`);
  glint.addColorStop(0.52, `rgba(255, 252, 244, ${isDk || isMd ? "0.065" : "0.12"})`);
  glint.addColorStop(0.60, `rgba(${brassRgb}, ${isDk || isMd ? "0.04" : "0.055"})`);
  glint.addColorStop(1, `rgba(${brassRgb}, 0)`);
  ctx.fillStyle = glint;
  ctx.fillRect(pad, pad, Math.max(0, w - pad * 2), Math.max(0, fy - pad - 10));

  // Lấp lánh rất nhẹ ở 4 khuy góc
  const cornerPts = [
    [pad + 13.5, pad + 13.5],
    [w - pad - 13.5, pad + 13.5],
    [pad + 13.5, fy - 23.5],
    [w - pad - 13.5, fy - 23.5],
  ];
  for (let i = 0; i < cornerPts.length; i++) {
    const [cx0, cy0] = cornerPts[i];
    const tw = Math.pow(Math.max(0, Math.sin(clock * 1.25 + i * 1.65)), 6);
    if (tw < 0.08) continue;
    ctx.globalAlpha = tw * (isDk || isMd ? 0.42 : 0.48);
    ctx.fillStyle = `rgb(${brassRgb})`;
    ctx.beginPath();
    ctx.arc(cx0, cy0, 1.4 + tw * 1.1, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. Hạt bụi giấy & ánh nắng bảo tàng thanh thoát trong vùng rọi
  for (let i = 0; i < 14; i++) {
    const t = ((clock * (0.020 + (i % 4) * 0.005)) + i * 0.071) % 1;
    const vFade = Math.sin(t * Math.PI);
    const pulse = 0.45 + 0.55 * Math.sin(clock * (1.3 + (i % 3) * 0.4) + i * 1.9);
    const alpha = vFade * pulse * (isDk || isMd ? 0.38 : 0.42);
    if (alpha < 0.04) continue;
    const spread = Math.sin(i * 2.47) * 0.42;
    const px = w * 0.5 + spread * w * (0.45 + t * 0.35) + Math.sin(clock * 0.65 + i * 1.4) * 7;
    const py = pad + 10 + t * Math.max(40, fy - pad - 24);
    const r = 0.95 + (i % 3) * 0.35;
    ctx.globalAlpha = alpha * 0.28;
    ctx.fillStyle = `rgb(${moteRgb})`;
    ctx.beginPath();
    ctx.arc(px, py, r * 3.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = isMd ? "#EAF3FE" : "#FFFDF6";
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawLotrShireDandelionMotes(ctx, w, h, clock) {
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  for (let i = 0; i < 16; i++) {
    const cycle = ((clock * (0.030 + (i % 4) * 0.008)) + i * 0.071) % 1;
    const vFade = Math.sin(cycle * Math.PI);
    const pulse = Math.pow(0.5 + 0.5 * Math.sin(clock * (1.6 + (i % 3) * 0.5) + i * 2.1), 1.7);
    const alpha = vFade * (0.28 + 0.62 * pulse);
    if (alpha < 0.05) continue;

    const px = ((w * (0.08 + ((i * 0.13) % 0.84)) + cycle * w * 0.24 + Math.sin(clock * 0.85 + i * 1.7) * 14) % (w + 16)) - 8;
    const py = h * 0.88 - cycle * (h * 0.76) + Math.cos(clock * 1.1 + i * 1.3) * 6;
    const isSeed = i % 3 === 0;
    const coreR = isSeed ? 1.55 : 1.9 + (i % 2) * 0.55;

    ctx.globalAlpha = alpha * 0.34;
    ctx.fillStyle = i % 4 === 0 ? "#FFE48A" : "#FFD366";
    ctx.beginPath();
    ctx.arc(px, py, coreR * 4.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = alpha * 0.92;
    ctx.fillStyle = "#FFF8D4";
    ctx.beginPath();
    ctx.arc(px, py, coreR, 0, Math.PI * 2);
    ctx.fill();

    if (isSeed) {
      ctx.globalAlpha = alpha * 0.68;
      ctx.strokeStyle = "#FFF6CC";
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      ctx.moveTo(px - 3.6, py - 2.2);
      ctx.lineTo(px + 3.6, py + 2.2);
      ctx.moveTo(px + 3.4, py - 2.4);
      ctx.lineTo(px - 3.4, py + 2.4);
      ctx.moveTo(px, py - 3.8);
      ctx.lineTo(px, py + 3.8);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawCabinetCustomSpotlight(ctx, w, h, mode, clock) {
  if (!mode || mode === "auto") return;
  ctx.save();
  let col = "255, 214, 140";
  let alpha = 0.16;
  if (mode === "cool") {
    col = "135, 212, 255";
    alpha = 0.16;
  } else if (mode === "rainbow") {
    const hue = Math.round((clock * 34) % 360);
    const rg = ctx.createRadialGradient(w * 0.5, 0, 8, w * 0.5, h * 0.45, w * 0.65);
    rg.addColorStop(0, `hsla(${hue}, 88%, 68%, 0.20)`);
    rg.addColorStop(0.55, `hsla(${(hue + 90) % 360}, 85%, 65%, 0.09)`);
    rg.addColorStop(1, "hsla(0, 0%, 100%, 0)");
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
    return;
  }
  const sp = ctx.createRadialGradient(w * 0.5, 0, 6, w * 0.5, h * 0.44, w * 0.62);
  sp.addColorStop(0, `rgba(${col}, ${alpha})`);
  sp.addColorStop(1, `rgba(${col}, 0)`);
  ctx.fillStyle = sp;
  ctx.fillRect(0, 0, w, h);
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
    drawLotrShireDandelionMotes(ctx, cabDust.w, cabDust.h, cabDust.clock);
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
  if (isSciFiCab) {
    drawSciFiAtmosphereOverlay(ctx, cabDust.w, cabDust.h, baseKey, cabDust.clock);
  } else if (curSurfAttr === "manga") {
    drawMangaAtmosphereOverlay(ctx, cabDust.w, cabDust.h, baseKey, cabDust.clock);
  } else if (curSurfAttr === "glass") {
    drawGlassAtmosphereOverlay(ctx, cabDust.w, cabDust.h, baseKey, cabDust.clock);
  } else if (curSurfAttr === "emboss") {
    drawEmbossAtmosphereOverlay(ctx, cabDust.w, cabDust.h, baseKey, cabDust.clock);
  }
  if (state?.cabinetLightMode && state.cabinetLightMode !== "auto") {
    drawCabinetCustomSpotlight(ctx, cabDust.w, cabDust.h, state.cabinetLightMode, cabDust.clock);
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
  if (state.catEnabled === false) {
    ctx.setTransform(cabCat.dpr, 0, 0, cabCat.dpr, 0, 0);
    ctx.clearRect(0, 0, cabCat.w, cabCat.h);
    return;
  }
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
        const damp = Math.pow(0.91, dt * 60);
        p.vx *= damp;
        p.vy *= damp;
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
      const gazeDecay = Math.pow(0.92, dt * 60);
      const tgtWatchDir = Math.abs(cabinetVelY) > 0.15 ? Math.max(-1, Math.min(1, cabinetVelY * 0.42)) : cabCat.watchDir * gazeDecay;
      const tgtWatchY = Math.abs(cabinetVelX) > 0.15 ? Math.max(-1, Math.min(1, -cabinetVelX * 0.48)) : cabCat.watchY * gazeDecay;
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
  const runSpeed = (typeof isChiikawaSurface === "function" && isChiikawaSurface())
    ? Math.min(240, Math.max(150, cabCat.w * 0.42))
    : Math.max(190, cabCat.w * 0.56);
  const pullSpeed = Math.max(112, cabCat.w * 0.30);

  const isCkCabGait = typeof isChiikawaSurface === "function" && isChiikawaSurface();
  const stepCabGait = (inc, isFast = false) => {
    const effInc = isCkCabGait && cabCat.phase !== "pullClose" ? Math.min(inc, dt * (isFast ? 13.8 : 13.0)) : inc;
    const prev = Math.floor(cabCat.gait / 2.6);
    cabCat.gait += effInc;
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
      const _effortChar = typeof isLotrSurface === "function" && isLotrSurface() && typeof getLotrCharForSlot === "function" ? getLotrCharForSlot("cabinet") : (typeof isChiikawaSurface === "function" && isChiikawaSurface() ? "momonga" : "");
      SFX.catMeow("effort", _effortChar);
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
      lotrChar: lotrCabRole,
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
      lotrChar: lotrCabRole,
      wizardChar: wzCabRole,
    });
    drawCabGearOverlay(cabCat.h - 4, 0);
    drawCabCatParticles(ctx, outlineNow, false);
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
    ? (isMomongaCab ? Math.pow(Math.abs(Math.sin(cabCat.gait)), 0.76) * 2.5 : Math.abs(Math.sin(cabCat.gait)) * 2.2)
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
    ? (isMomongaCab ? cabCat.dir * 0.05 + Math.sin(cabCat.gait) * 0.04 : cabCat.dir * 0.07)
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
    ? -Math.cos(cabCat.gait * 2) * 0.048
    : isMomoTantrum
    ? -Math.cos(cabCat.clock * 44) * 0.068
    : isMomoCuteBeg
    ? Math.sin(cabCat.clock * 12.4) * 0.036
    : 0;

  // Khóa tọa độ bàn tay theo công thức hình học (tránh gọi getBoundingClientRect() mỗi frame gây forced reflow trên iOS!)
  const realDoorEdgeX = Math.max(cabCat.w * 0.5, Math.min(cabCat.w - 0.5, cabCat.x + pawReachX));

  const momoWobbleX = isMomoTantrum ? Math.sin(cabCat.clock * 32) * 1.05 : 0;
  if (isMomongaCab) {
    // Bóng cố định trên mặt gỗ tủ (không bị xoay nghiêng / co giãn theo thân lúc Momonga nhảy!)
    ctx.fillStyle = "rgba(0,0,0,0.30)";
    ctx.beginPath();
    const shRxM = Math.max(11.5, (isRunning ? 15.6 - bounce * 0.45 : 16.2));
    ctx.ellipse(cabCat.x + pullShake + momoWobbleX, groundY + 1.5, shRxM, 2.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.save();
  ctx.translate(cabCat.x + pullShake + momoWobbleX, groundY - bounce);
  ctx.rotate(tilt);
  const fluffPop = isMomongaCab && cabCat.fluffTimer > 0
    ? Math.sin(Math.min(1, cabCat.fluffTimer / 1.5) * Math.PI) * 0.13
    : 0;
  const cabSqXRatio = isMomongaCab && isRunning ? 0.45 : 0.72;
  if (cabSquash !== 0 || fluffPop > 0.002) {
    ctx.scale((1 - cabSquash * cabSqXRatio) * (1 + fluffPop), (1 + cabSquash) * (1 + fluffPop * 0.75));
  }
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Bóng mờ dưới chân trên thanh gỗ (theme thường; Momonga đã vẽ cố định trên mặt gỗ ở trên)
  if (!isMomongaCab) {
    ctx.fillStyle = "rgba(0,0,0,0.34)";
    ctx.beginPath();
    ctx.ellipse(0, 1.5 + bounce * 0.35, isRunning || isPulling ? 15.5 : 16.5, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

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
        if (mode === "fill" && lotrCabRole && typeof fillNoriLotrClippedSleeve === "function") {
          fillNoriLotrClippedSleeve(ctx, lotrCabRole, 2.3, 3.8, "y");
        }
        if (mode === "fill" && wzCabRole && typeof fillNoriWizardClippedSleeve === "function") {
          fillNoriWizardClippedSleeve(ctx, wzCabRole, 2.3, 3.8, "y");
        }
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
      const armRx = Math.max(3.4, armLen * 0.5 - 1.5);
      ctx.save();
      ctx.translate(armMidX, armMidY);
      ctx.rotate(armAng);
      ctx.beginPath();
      ctx.ellipse(0, 0, armRx, 2.55, 0, 0, Math.PI * 2);
      apply();
      if (mode === "fill" && lotrCabRole && typeof fillNoriLotrClippedSleeve === "function") {
        fillNoriLotrClippedSleeve(ctx, lotrCabRole, armRx, 2.55, "x");
      }
      if (mode === "fill" && wzCabRole && typeof fillNoriWizardClippedSleeve === "function") {
        fillNoriWizardClippedSleeve(ctx, wzCabRole, armRx, 2.55, "x");
      }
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
      // Tay lau kính lúc tủ đóng (bọc tay áo LOTR liền mạch bằng clip!)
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
        if (mode === "fill" && lotrCabRole && typeof fillNoriLotrClippedSleeve === "function") {
          fillNoriLotrClippedSleeve(ctx, lotrCabRole, 2.35, 4.3, "y");
        }
        if (mode === "fill" && wzCabRole && typeof fillNoriWizardClippedSleeve === "function") {
          fillNoriWizardClippedSleeve(ctx, wzCabRole, 2.35, 4.3, "y");
        }
        ctx.restore();
      }
      // Hai tay giơ vồ hạt bụi sáng khi nhảy (bọc tay áo LOTR liền mạch bằng clip!)
      if (isPouncing && pJump > 0.12) {
        const mSide = cabCat.pounceMoteSide || -1;
        const swat = Math.sin(pT * 32) * 1.8;
        ctx.save();
        ctx.translate(mSide * (rx * 0.88), -ry * 1.38 - pJump * 2.5 + swat);
        ctx.rotate(mSide * 0.72);
        ctx.beginPath();
        ctx.ellipse(0, 0, 2.3, 4.4, 0, 0, Math.PI * 2);
        apply();
        if (mode === "fill" && lotrCabRole && typeof fillNoriLotrClippedSleeve === "function") {
          fillNoriLotrClippedSleeve(ctx, lotrCabRole, 2.3, 4.4, "y");
        }
        if (mode === "fill" && wzCabRole && typeof fillNoriWizardClippedSleeve === "function") {
          fillNoriWizardClippedSleeve(ctx, wzCabRole, 2.3, 4.4, "y");
        }
        ctx.restore();
        ctx.save();
        ctx.translate(-mSide * (rx * 0.72), -ry * 1.12 - pJump * 1.8 - swat);
        ctx.rotate(-mSide * 0.55);
        ctx.beginPath();
        ctx.ellipse(0, 0, 2.15, 3.8, 0, 0, Math.PI * 2);
        apply();
        if (mode === "fill" && lotrCabRole && typeof fillNoriLotrClippedSleeve === "function") {
          fillNoriLotrClippedSleeve(ctx, lotrCabRole, 2.15, 3.8, "y");
        }
        if (mode === "fill" && wzCabRole && typeof fillNoriWizardClippedSleeve === "function") {
          fillNoriWizardClippedSleeve(ctx, wzCabRole, 2.15, 3.8, "y");
        }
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
      // Giơ 2 tay vẫy vui vẻ / tung tim (bọc tay áo LOTR liền khối bằng clip!)
      if (cabCat.phase === "sit" && !isDizzy && cabCat.watchMix < 0.18 && (cabCat.mood === "love" || cabCat.mood === "happy")) {
        const armWave = Math.sin(cabCat.clock * 16) * 1.6;
        ctx.beginPath();
        ctx.moveTo(-rx * 0.76, -ry * 0.46);
        ctx.quadraticCurveTo(-rx * 1.24, -ry * 0.84 + armWave, -rx * 1.0, -ry * 1.12 + armWave);
        ctx.quadraticCurveTo(-rx * 0.8, -ry * 0.96 + armWave, -rx * 0.66, -ry * 0.6);
        ctx.closePath();
        apply();
        if (mode === "fill" && lotrCabRole && typeof fillNoriLotrWaveArmSleeve === "function") {
          fillNoriLotrWaveArmSleeve(ctx, lotrCabRole, rx, ry, armWave, -1);
        }
        if (mode === "fill" && wzCabRole && typeof fillNoriWizardWaveArmSleeve === "function") {
          fillNoriWizardWaveArmSleeve(ctx, wzCabRole, rx, ry, armWave, -1);
        }

        ctx.beginPath();
        ctx.moveTo(rx * 0.76, -ry * 0.46);
        ctx.quadraticCurveTo(rx * 1.24, -ry * 0.84 - armWave, rx * 1.0, -ry * 1.12 - armWave);
        ctx.quadraticCurveTo(rx * 0.8, -ry * 0.96 - armWave, rx * 0.66, -ry * 0.6);
        ctx.closePath();
        apply();
        if (mode === "fill" && lotrCabRole && typeof fillNoriLotrWaveArmSleeve === "function") {
          fillNoriLotrWaveArmSleeve(ctx, lotrCabRole, rx, ry, armWave, 1);
        }
        if (mode === "fill" && wzCabRole && typeof fillNoriWizardWaveArmSleeve === "function") {
          fillNoriWizardWaveArmSleeve(ctx, wzCabRole, rx, ry, armWave, 1);
        }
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
        // Mordor: Quả cầu obsidian Palantír rực lửa Con Mắt quét kính
        const fg = ctx.createRadialGradient(0, 0, 0.6, 0, 0, 8.0);
        fg.addColorStop(0, "rgba(255, 240, 146, 0.96)");
        fg.addColorStop(0.48, "rgba(255, 104, 24, 0.56)");
        fg.addColorStop(1, "rgba(255, 86, 18, 0)");
        ctx.fillStyle = fg;
        ctx.beginPath(); ctx.arc(0, 0, 8.0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#180A09";
        ctx.strokeStyle = "#E47A26";
        ctx.lineWidth = 1.05;
        ctx.beginPath(); ctx.arc(0, 0, 3.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#FF701E";
        ctx.beginPath(); ctx.ellipse(0, 0, 2.2, 1.35, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#FFF094";
        ctx.beginPath(); ctx.arc(0, 0, 0.95, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#120604";
        ctx.fillRect(-0.28, -1.25, 0.56, 2.5);
      } else {
        // Shire / Minas Tirith / Rivendell: Lọ ánh sáng Galadriel pha lê cổ bạc phát sao Eärendil!
        const phG = ctx.createRadialGradient(0, 0.2, 0.5, 0, 0.2, 8.2);
        phG.addColorStop(0, "rgba(248, 253, 255, 0.96)");
        phG.addColorStop(0.45, "rgba(164, 224, 255, 0.45)");
        phG.addColorStop(1, "rgba(164, 224, 255, 0)");
        ctx.fillStyle = phG;
        ctx.beginPath(); ctx.arc(0, 0.2, 8.2, 0, Math.PI * 2); ctx.fill();

        const bG = ctx.createLinearGradient(-3.0, -4.5, 3.0, 5.0);
        bG.addColorStop(0, "#FFFFFF");
        bG.addColorStop(0.5, "#D6F2FF");
        bG.addColorStop(1, "#8FC4E8");
        ctx.fillStyle = bG;
        ctx.strokeStyle = outlineCol;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(0, -4.8);
        ctx.quadraticCurveTo(3.4, -1.0, 2.3, 3.6);
        ctx.quadraticCurveTo(0, 5.4, -2.3, 3.6);
        ctx.quadraticCurveTo(-3.4, -1.0, 0, -4.8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Cổ bạc & nút pha lê
        ctx.fillStyle = "#C6DCF0";
        ctx.fillRect(-1.2, -5.8, 2.4, 1.4);
        ctx.strokeStyle = "rgba(255, 255, 255, 0.92)";
        ctx.lineWidth = 0.7;
        ctx.beginPath(); ctx.moveTo(-1.3, -1.2); ctx.quadraticCurveTo(-1.8, 1.0, -1.1, 2.6); ctx.stroke();

        // VFX sao Silmaril Eärendil đa lớp sắc nét bên trong Lọ Galadriel
        if (typeof _drawLotrMagicVfx === "function") {
          _drawLotrMagicVfx(ctx, 0, 0.3, "164, 224, 255", cabCat.clock, { scale: 0.70, alert: true, style: "white" });
        } else if (typeof drawNoriSparkle === "function") {
          drawNoriSparkle(ctx, ws * 3.8, -3.2, 3.5, 0.95);
        }
      }
    } else if (typeof isWizardSurface === "function" && isWizardSurface()) {
      const wp = getWizardPropPalette();
      ctx.rotate(ws * (0.45 + Math.sin(cabCat.timer * 10.5) * 0.34));
      // Đũa phép chạm khắc đồng + vòng phép Scourgify đa lớp sắc nét!
      ctx.strokeStyle = "#18100C";
      ctx.lineWidth = 2.9;
      ctx.beginPath();
      ctx.moveTo(-ws * 4.4, 3.4);
      ctx.lineTo(ws * 4.8, -3.7);
      ctx.stroke();
      ctx.strokeStyle = wp.wandHi || wp.wand;
      ctx.lineWidth = 1.65;
      ctx.stroke();
      ctx.strokeStyle = wp.gold;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(-ws * 4.2, 3.2);
      ctx.lineTo(-ws * 2.4, 1.8);
      ctx.stroke();
      if (typeof _drawWizardMagicVfx === "function") {
        _drawWizardMagicVfx(ctx, ws * 5.2, -4.0, wp.magicRgb, cabCat.clock, { scale: 0.76, alert: true });
      } else if (typeof drawNoriSparkle === "function") {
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
  const _ltCabBackRig = lotrCabRole ? {
    dir: cabCat.dir || 1,
    faceDir: isRunning ? cabCat.dir : isGrabbing ? 0.9 : isPulling ? -0.9 : (cabCat.phase === "sit" && cabCat.watchMix > 0.05 ? cabCat.watchDir * cabCat.watchMix : 0),
    faceShift: isRunning ? cabCat.dir * 3.4 : isGrabbing ? 3.0 : isPulling ? -3.0 : (cabCat.phase === "sit" && cabCat.watchMix > 0.05 ? cabCat.watchDir * 3.5 * cabCat.watchMix : 0),
    moveMix: isRunning ? 1 : isPulling ? 0.6 : 0,
    hopY: -bounce,
    gait: cabCat.gait,
    isPetting: cabCat.isPetting,
    isSleeping: false,
    isAlert: isPouncing || isStartled,
  } : null;
  if (lotrCabRole && typeof drawNoriLotrBackProp === "function") {
    drawNoriLotrBackProp(ctx, lotrCabRole, rx, ry, outlineCol, cabCat.clock, cabCat.dir || 1, isOpening || isWiping, _ltCabBackRig);
  }
  const _wzCabBackRig = wzCabRole ? {
    dir: cabCat.dir || 1,
    faceDir: isRunning ? cabCat.dir : isGrabbing ? 0.9 : isPulling ? -0.9 : (cabCat.phase === "sit" && cabCat.watchMix > 0.05 ? cabCat.watchDir * cabCat.watchMix : 0),
    faceShift: isRunning ? cabCat.dir * 3.4 : isGrabbing ? 3.0 : isPulling ? -3.0 : (cabCat.phase === "sit" && cabCat.watchMix > 0.05 ? cabCat.watchDir * 3.5 * cabCat.watchMix : 0),
    moveMix: isRunning ? 1 : isPulling ? 0.6 : 0,
    hopY: -bounce,
    gait: cabCat.gait,
    isPetting: cabCat.isPetting,
    isSleeping: false,
    isAlert: isPouncing || isStartled,
  } : null;
  if (wzCabRole && typeof drawNoriWizardBackProp === "function") {
    drawNoriWizardBackProp(ctx, wzCabRole, rx, ry, outlineCol, cabCat.clock, cabCat.dir || 1, isOpening || isWiping, _wzCabBackRig);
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
    if (wzCabRole && typeof drawNoriWizardScarf === "function") {
      drawNoriWizardScarf(ctx, rx, ry, 0, outlineCol, cabCat.clock, true, wzCabRole, _wzCabBackRig);
    }
    if (typeof drawNoriLotrCloak === "function") {
      drawNoriLotrCloak(ctx, rx, ry, 0, outlineCol, cabCat.clock, true, lotrCabRole, _ltCabBackRig);
    }

    if (typeof drawNoriDarthVaderSuit === "function") {
      drawNoriDarthVaderSuit(ctx, rx, ry, 0, outlineCol, cabCat.clock, true, isVaderFullCab);
    }
    if (wzCabRole && !cabGearDetached && typeof drawNoriWizardHat === "function") {
      drawNoriWizardHat(ctx, rx, ry, outlineCol, cabCat.clock, 0, wzCabRole, { faceDir: 0, faceShift: 0, moveMix: 0 });
    }
    if ((!cabGearDetached || lotrCabRole === "balrog") && typeof drawNoriLotrHeadgear === "function") {
      drawNoriLotrHeadgear(ctx, lotrCabRole, rx, ry, outlineCol, cabCat.clock, 0, { faceDir: 0, faceShift: 0, moveMix: 0 });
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

    const _wzCabFrontRig = wzCabRole ? {
      dir: cabCat.dir || 1,
      faceDir: Math.max(-1, Math.min(1, lookX / 3.4)),
      faceShift: lookX,
      lookY,
      vx: isRunning ? cabCat.dir * 200 : 0,
      moveMix: isRunning ? 1 : isPulling ? 0.6 : 0,
      hopY: -bounce,
      gait: cabCat.gait,
      isPetting: cabCat.isPetting,
      isSleeping: false,
      isAlert: isPouncing || isStartled,
    } : null;
    if (wzCabRole && typeof drawNoriWizardScarf === "function") {
      drawNoriWizardScarf(ctx, rx, ry, lookX, outlineCol, cabCat.clock, false, wzCabRole, _wzCabFrontRig);
    }
    if (wzCabRole && typeof drawNoriWizardFaceFraming === "function") {
      drawNoriWizardFaceFraming(ctx, wzCabRole, rx, ry, outlineCol, cabCat.clock, _wzCabFrontRig);
    }
    if (wzCabRole && typeof drawNoriWizardBounceLight === "function") {
      const _cabWzBlSide = isGrabbing || isPulling ? -1 : isPouncing ? (cabCat.pounceMoteSide || -1) : isRunning ? cabCat.dir : (lookX > 0.6 ? 1 : -1);
      drawNoriWizardBounceLight(ctx, wzCabRole, rx, ry, _cabWzBlSide, cabCat.clock, _wzCabFrontRig);
    }
    const _ltCabFrontRig = lotrCabRole ? {
      dir: cabCat.dir || 1,
      faceDir: Math.max(-1, Math.min(1, lookX / 3.4)),
      faceShift: lookX,
      lookY,
      vx: isRunning ? cabCat.dir * 200 : 0,
      moveMix: isRunning ? 1 : isPulling ? 0.6 : 0,
      hopY: -bounce,
      gait: cabCat.gait,
      isPetting: cabCat.isPetting,
      isSleeping: false,
      isAlert: isPouncing || isStartled,
    } : null;
    if (lotrCabRole && typeof drawNoriLotrCloak === "function") {
      drawNoriLotrCloak(ctx, rx, ry, lookX, outlineCol, cabCat.clock, false, lotrCabRole, _ltCabFrontRig);
    }
    if (lotrCabRole && typeof drawNoriLotrFaceFraming === "function") {
      drawNoriLotrFaceFraming(ctx, lotrCabRole, rx, ry, outlineCol, cabCat.clock, _ltCabFrontRig);
    }
    if (lotrCabRole && typeof drawNoriLotrBounceLight === "function") {
      const _cabBlSide = isGrabbing || isPulling ? -1 : isPouncing ? (cabCat.pounceMoteSide || -1) : isRunning ? cabCat.dir : (lookX > 0.6 ? 1 : -1);
      drawNoriLotrBounceLight(ctx, lotrCabRole, rx, ry, _cabBlSide, cabCat.clock, _ltCabFrontRig);
    }
    if (isMomongaCab && typeof drawChiikawaHeadMarkings === "function") {
      drawChiikawaHeadMarkings(ctx, "momonga", ckCabD.rx, ckCabD.ry, 0, outlineCol, earDroop, false);
    }
    if (typeof drawNoriDarthVaderSuit === "function") {
      drawNoriDarthVaderSuit(ctx, rx, ry, lookX, outlineCol, cabCat.clock, false, isVaderFullCab);
    }
    if (wzCabRole && !cabGearDetached && typeof drawNoriWizardHat === "function") {
      drawNoriWizardHat(ctx, rx, ry, outlineCol, cabCat.clock, 0, wzCabRole, _wzCabFrontRig);
    }
    if ((!cabGearDetached || lotrCabRole === "balrog") && typeof drawNoriLotrHeadgear === "function") {
      drawNoriLotrHeadgear(ctx, lotrCabRole, rx, ry, outlineCol, cabCat.clock, 0, _ltCabFrontRig);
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

    const _cabHasLotrBeard = Boolean(lotrCabRole && typeof hasLotrBeard === "function" && hasLotrBeard(lotrCabRole));
    const _cabHasWzBeard = Boolean(wzCabRole && typeof hasWizardBeard === "function" && hasWizardBeard(wzCabRole));
    const _cabHasBeard = _cabHasLotrBeard || _cabHasWzBeard;
    // Miệng Nori gốc mềm rộng (giữ riêng miệng ω nhỏ tròn Nagano cho Momonga ở theme Chiikawa)
    const drawCabMouthW = (my = 0.75, spread = 2.75, openSmile = false) => {
      if (_cabHasBeard) return;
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
      drawPettingHappyFace(ctx, pal, outlineCol, _cabHasBeard);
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
      if (!_cabHasBeard) {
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
      if (!_cabHasBeard) {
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

      if (!_cabHasBeard) {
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

      if (!_cabHasBeard) {
        const lick = Math.sin(cabCat.clock * 14) * (isMomongaCab ? 0.3 : 0.4);
        ctx.fillStyle = pal.pink || "#FF7B89";
        ctx.strokeStyle = pal.mouthLine;
        ctx.lineWidth = isMomongaCab ? 1.18 : 1.3;
        ctx.beginPath();
        ctx.ellipse((isMomongaCab ? 1.45 : 2.0) + lick, isMomongaCab ? 2.0 : 2.5, isMomongaCab ? 1.25 : 1.7, isMomongaCab ? 1.55 : 2.0, 0.22, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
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

      if (!_cabHasBeard) {
        const yawnR = 1.35 + Math.abs(Math.sin(cabCat.clock * 2.1)) * 0.85;
        ctx.fillStyle = pal.pink || "#FF7B89";
        ctx.beginPath();
        ctx.ellipse(0, 2.1, yawnR * 0.9, yawnR, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 1.3;
        ctx.stroke();
      }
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
        if (!_cabHasBeard) {
          ctx.beginPath();
          ctx.arc(0, 1.8, 1.35, 0, Math.PI * 2);
          ctx.stroke();
        }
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
    if (wzCabRole && typeof drawNoriWizardFaceGear === "function") {
      drawNoriWizardFaceGear(ctx, pal, cabCat.clock, wzCabRole, Math.max(-1, Math.min(1, lookX / 3.4)), lookY);
    }
    if (wzCabRole && !cabCat.isPetting && !isDizzy && !isPulling && cabCat.blinkDur <= 0 && mood !== "love" && mood !== "happy" && mood !== "proud" && mood !== "sleepy" && typeof drawNoriWizardCreatureEyes === "function") {
      drawNoriWizardCreatureEyes(ctx, wzCabRole, Math.max(-1, Math.min(1, lookX / 3.4)), cabCat.clock, lookY);
    }
    if (lotrCabRole && !cabCat.isPetting && !isDizzy && !isPulling && cabCat.blinkDur <= 0 && mood !== "love" && mood !== "happy" && mood !== "proud" && mood !== "sleepy" && typeof drawNoriLotrCreatureEyes === "function") {
      drawNoriLotrCreatureEyes(ctx, lotrCabRole, Math.max(-1, Math.min(1, lookX / 3.4)), cabCat.clock, lookY);
    }
    if (_cabHasLotrBeard && typeof drawNoriLotrFaceBeard === "function") {
      const _cabOpenM = isStartled || mood === "love" || mood === "happy" || mood === "proud" || mood === "sleepy";
      const _cabMouthY = cabCat.isPetting ? 1.75 : (isSit && !isWatching && mood === "love" ? 0.65 : 0.8);
      drawNoriLotrFaceBeard(ctx, lotrCabRole, pal, outlineCol, { clock: cabCat.clock, vx: isRunning ? cabCat.dir * 180 : 0, openMouth: _cabOpenM, mouthY: _cabMouthY });
    }
    if (_cabHasWzBeard && typeof drawNoriWizardFaceBeard === "function") {
      const _cabOpenM = isStartled || mood === "love" || mood === "happy" || mood === "proud" || mood === "sleepy";
      const _cabMouthY = cabCat.isPetting ? 1.75 : (isSit && !isWatching && mood === "love" ? 0.65 : 0.8);
      drawNoriWizardFaceBeard(ctx, wzCabRole, pal, outlineCol, { clock: cabCat.clock, vx: isRunning ? cabCat.dir * 180 : 0, openMouth: _cabOpenM, mouthY: _cabMouthY });
    }
    ctx.restore();
    }

    if (!cabGearDetached && typeof drawNoriDarthVaderHelmet === "function") {
      drawNoriDarthVaderHelmet(ctx, lookX, ry, cabCat.clock, false);
    }

    // Cờ chống lỗi 3 tay dùng chung (ẩn vũ khí cầm tay lúc giơ cả 2 tay vồ Snitch/sao hoặc vẫy tim!)
    const _cabTwoHandsBusy = (isPouncing && pJump > 0.12) || (isSit && !isDizzy && cabCat.watchMix < 0.18 && (mood === "love" || mood === "happy"));

    // Đũa phép & Đạo cụ Harry Potter cầm tay cho Nori Tủ Kính (ẩn khi _cabTwoHandsBusy -> luôn đúng 2 tay!)
    if (wzCabRole && !_cabTwoHandsBusy && typeof drawNoriWizardWeapon === "function") {
      const wzCabSide = isGrabbing || isPulling ? -1 : isPouncing ? (cabCat.pounceMoteSide || -1) : isRunning ? cabCat.dir : (lookX > 0.8 ? 1 : -1);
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
        vx: isRunning ? cabCat.dir * 200 : 0,
        alert: isPouncing || isStartled || mood === "sparkle",
        pawColor: pal.body,
        outlineCol,
      });
    }
    if (lotrCabRole && !_cabTwoHandsBusy && typeof drawNoriLotrWeapon === "function") {
      const ltCabSide = isGrabbing || isPulling ? -1 : isPouncing ? (cabCat.pounceMoteSide || -1) : isRunning ? cabCat.dir : (lookX > 0.8 ? 1 : -1);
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
        vx: isRunning ? cabCat.dir * 200 : 0,
        alert: isPouncing || isStartled || mood === "sparkle",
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
          // Mordor: Đốm lửa tàn tro 3 lớp uốn theo gió + 2 tàn lửa xoay quanh trêu Balrog-Nori!
          const flk = Math.sin(cabCat.clock * 24) * 1.1;
          const mg = ctx.createRadialGradient(mx, my, 0.5, mx, my, 10.2);
          mg.addColorStop(0, "rgba(255, 244, 158, 0.96)");
          mg.addColorStop(0.45, "rgba(255, 102, 24, 0.50)");
          mg.addColorStop(1, "rgba(255, 86, 18, 0)");
          ctx.fillStyle = mg;
          ctx.beginPath(); ctx.arc(mx, my, 10.2, 0, Math.PI * 2); ctx.fill();

          // Lớp lửa đỏ sẫm ngoài
          ctx.fillStyle = "#D83A12";
          ctx.beginPath();
          ctx.moveTo(mx + flk * 0.6, my - 6.0 - flk * 0.4);
          ctx.quadraticCurveTo(mx + 4.4, my + 0.4, mx, my + 4.0);
          ctx.quadraticCurveTo(mx - 4.4, my + 0.4, mx + flk * 0.6, my - 6.0 - flk * 0.4);
          ctx.fill();
          // Lớp lửa cam sáng
          ctx.fillStyle = "#FF8620";
          ctx.beginPath();
          ctx.moveTo(mx + flk * 0.3, my - 4.0);
          ctx.quadraticCurveTo(mx + 2.8, my + 0.8, mx, my + 3.2);
          ctx.quadraticCurveTo(mx - 2.8, my + 0.8, mx + flk * 0.3, my - 4.0);
          ctx.fill();
          // Lõi vàng trắng
          ctx.fillStyle = "#FFF4A8";
          ctx.beginPath(); ctx.arc(mx, my + 0.8, 1.45, 0, Math.PI * 2); ctx.fill();
          // 2 tàn lửa nhỏ xoay quanh
          ctx.fillStyle = "#FFD668";
          ctx.beginPath();
          ctx.arc(mx + Math.cos(cabCat.clock * 9) * 5.2, my + Math.sin(cabCat.clock * 9) * 3.0, 0.85, 0, Math.PI * 2);
          ctx.arc(mx - Math.cos(cabCat.clock * 9) * 4.6, my - Math.sin(cabCat.clock * 9) * 2.8, 0.7, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Shire / Minas Tirith / Rivendell: Bướm đêm 4 cánh bán trong suốt có gân & râu cong của Gandalf!
          const flap = Math.sin(cabCat.clock * 32) * 0.55;
          const mg = ctx.createRadialGradient(mx, my, 0.5, mx, my, 10.2);
          mg.addColorStop(0, "rgba(238, 250, 255, 0.94)");
          mg.addColorStop(0.45, "rgba(154, 214, 255, 0.38)");
          mg.addColorStop(1, "rgba(154, 214, 255, 0)");
          ctx.fillStyle = mg;
          ctx.beginPath();
          ctx.arc(mx, my, 10.2, 0, Math.PI * 2);
          ctx.fill();
          [-1, 1].forEach((side) => {
            ctx.save();
            ctx.translate(mx + side * 1.2, my);
            ctx.rotate(side * (-0.22 + flap));
            // Cánh dưới nhỏ hơn
            ctx.fillStyle = "rgba(226, 242, 255, 0.86)";
            ctx.strokeStyle = "rgba(92, 130, 174, 0.65)";
            ctx.lineWidth = 0.62;
            ctx.beginPath();
            ctx.ellipse(side * 2.6, 1.5, 2.5, 1.5, side * 0.28, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            // Cánh trên lớn + gân cánh & đốm ánh trăng
            ctx.fillStyle = "rgba(248, 253, 255, 0.95)";
            ctx.strokeStyle = "rgba(86, 124, 168, 0.74)";
            ctx.lineWidth = 0.68;
            ctx.beginPath();
            ctx.ellipse(side * 3.6, -1.0, 4.1, 2.25, side * -0.24, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.strokeStyle = "rgba(134, 172, 212, 0.58)";
            ctx.lineWidth = 0.45;
            ctx.beginPath();
            ctx.moveTo(side * 0.6, -0.4); ctx.lineTo(side * 6.2, -1.6);
            ctx.stroke();
            ctx.fillStyle = "rgba(164, 212, 252, 0.72)";
            ctx.beginPath(); ctx.arc(side * 4.4, -1.2, 0.75, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
          });
          // Thân bướm & 2 râu cong nhỏ
          ctx.strokeStyle = "#5B6A7A";
          ctx.lineWidth = 0.6;
          ctx.beginPath();
          ctx.moveTo(mx - 0.5, my - 2.0); ctx.quadraticCurveTo(mx - 1.8, my - 3.8, mx - 2.6, my - 3.6);
          ctx.moveTo(mx + 0.5, my - 2.0); ctx.quadraticCurveTo(mx + 1.8, my - 3.8, mx + 2.6, my - 3.6);
          ctx.stroke();
          ctx.fillStyle = "#526273";
          ctx.beginPath();
          ctx.ellipse(mx, my + 0.4, 1.1, 2.5, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (typeof isWizardSurface === "function" && isWizardSurface()) {
        // Trái bóng Golden Snitch Ultra 3D: đôi cánh lông bạc tỉa khía vỗ nhanh + cầu vàng khắc rãnh & bụi sao vàng!
        const flap = Math.sin(cabCat.clock * 38) * 0.56;
        const mg = ctx.createRadialGradient(mx, my, 0.5, mx, my, 9.2);
        mg.addColorStop(0, "rgba(255, 252, 214, 0.92)");
        mg.addColorStop(0.42, "rgba(255, 212, 82, 0.36)");
        mg.addColorStop(1, "rgba(255, 200, 62, 0)");
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.arc(mx, my, 9.2, 0, Math.PI * 2);
        ctx.fill();

        // Đôi cánh bạc tỉa 2 lớp lông mảnh vỗ nhanh 2 bên bóng Snitch
        [-1, 1].forEach((side) => {
          ctx.save();
          ctx.translate(mx + side * 2.2, my - 0.5);
          ctx.rotate(side * (-0.34 + flap));
          const wg = ctx.createLinearGradient(0, -2, side * 8.2, 1.5);
          wg.addColorStop(0, "#FFFDF6");
          wg.addColorStop(0.65, "#E8F0F8");
          wg.addColorStop(1, "#B6C6D8");
          ctx.fillStyle = wg;
          ctx.strokeStyle = "rgba(116, 90, 42, 0.72)";
          ctx.lineWidth = 0.68;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(side * 4.2, -2.5, side * 8.2, -1.2);
          ctx.lineTo(side * 6.4, 0.2);
          ctx.lineTo(side * 7.4, 1.0);
          ctx.quadraticCurveTo(side * 3.8, 1.8, 0, 0.8);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.strokeStyle = "rgba(255, 255, 255, 0.88)";
          ctx.lineWidth = 0.5;
          ctx.beginPath(); ctx.moveTo(side * 0.6, -0.2); ctx.lineTo(side * 6.5, -0.9); ctx.stroke();
          ctx.restore();
        });

        // Thân bóng vàng Snitch 3 sắc độ khắc rãnh + điểm phản quang trắng
        const sg = ctx.createRadialGradient(mx - 0.9, my - 0.9, 0.3, mx, my, 3.0);
        sg.addColorStop(0, "#FFFEE4");
        sg.addColorStop(0.45, "#F6C840");
        sg.addColorStop(1, "#9A640E");
        ctx.fillStyle = sg;
        ctx.strokeStyle = "#4A300C";
        ctx.lineWidth = 0.82;
        ctx.beginPath();
        ctx.arc(mx, my, 2.85, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = "rgba(118, 72, 10, 0.65)";
        ctx.lineWidth = 0.55;
        ctx.beginPath();
        ctx.arc(mx, my, 2.1, -0.5, 1.3);
        ctx.moveTo(mx - 2.2, my + 0.5); ctx.quadraticCurveTo(mx, my - 0.8, mx + 2.2, my + 0.5);
        ctx.stroke();
        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath(); ctx.arc(mx - 0.95, my - 0.95, 0.6, 0, Math.PI * 2); ctx.fill();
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
