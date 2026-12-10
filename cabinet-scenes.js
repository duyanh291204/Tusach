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
  // 0C. PHONG CÁCH TRUNG ĐỊA v180 — CHAU CHUỐT MÂY · ÁNH SÁNG VOLUMETRIC · FIX CHUẨN PC 4 VÙNG ĐẤT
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
      skyG.addColorStop(0, "#152C4C");
      skyG.addColorStop(0.20, "#2B5484");
      skyG.addColorStop(0.45, "#5B8BB9");
      skyG.addColorStop(0.70, "#9BC0DE");
      skyG.addColorStop(0.88, "#D8E5EE");
      skyG.addColorStop(1, "#F8ECDA");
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
      hillG.addColorStop(0, "#6E8DA6");
      hillG.addColorStop(0.48, "#4E6C86");
      hillG.addColorStop(1, "#2F4760");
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
            const curveY = yTop + 4 - 4 * u * (1 - u) * archLift;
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
          const bTopY = yTop + 4 - 4 * u * (1 - u) * archLift;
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
          const curveY = yTop + 4 - 4 * u * (1 - u) * (archLift + 3.5);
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
          const wy = yTop + 7.5 - 4 * u * (1 - u) * (archLift * 0.55);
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
      flG.addColorStop(0, "#1E2E42");
      flG.addColorStop(0.46, "#2E435E");
      flG.addColorStop(1, "#142030");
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
      mtVig.addColorStop(0, "rgba(24, 44, 70, 0)");
      mtVig.addColorStop(1, "rgba(20, 36, 58, 0.30)");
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
      skyG.addColorStop(0, "#020612");
      skyG.addColorStop(0.22, "#061229");
      skyG.addColorStop(0.46, "#0F2448");
      skyG.addColorStop(0.70, "#1A3A6A");
      skyG.addColorStop(0.88, "#264F84");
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
      flG.addColorStop(0, "#051024");
      flG.addColorStop(0.46, "#0E264A");
      flG.addColorStop(1, "#040B1A");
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
      skyG.addColorStop(0, "#050306");
      skyG.addColorStop(0.18, "#14080C");
      skyG.addColorStop(0.40, "#320F0E");
      skyG.addColorStop(0.64, "#611D11");
      skyG.addColorStop(0.84, "#922E13");
      skyG.addColorStop(1, "#BA4417");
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
      farAshG.addColorStop(0, "rgba(66, 26, 21, 0.74)");
      farAshG.addColorStop(0.58, "rgba(42, 15, 14, 0.84)");
      farAshG.addColorStop(1, "rgba(28, 11, 11, 0.94)");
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
      gorgG.addColorStop(0, "#2B1310");
      gorgG.addColorStop(0.38, "#1B0C0B");
      gorgG.addColorStop(0.76, "#120809");
      gorgG.addColorStop(1, "#0C0506");
      ctx.fillStyle = gorgG;
      ctx.fill();
      ctx.clip();

      // Các sống đồi tro bậc thang mờ + phủ vân đá bazan xỉ tạo chiều sâu mênh mông của Gorgoroth
      for (let r = 0; r < 3; r++) {
        const ryBase = gorgHorizonY + (r + 1) * ((fy - gorgHorizonY) * 0.26);
        ctx.fillStyle = r === 0 ? "rgba(40, 17, 14, 0.58)" : r === 1 ? "rgba(24, 10, 10, 0.70)" : "rgba(15, 7, 8, 0.80)";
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
      mdBodyG.addColorStop(0, "#3E170F");
      mdBodyG.addColorStop(0.28, "#230C0B");
      mdBodyG.addColorStop(0.68, "#130708");
      mdBodyG.addColorStop(1, "#090405");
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
      flG.addColorStop(0, "#120708");
      flG.addColorStop(0.44, "#1F0D0B");
      flG.addColorStop(1, "#080406");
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
      obsidianGlow.addColorStop(0, "rgba(255, 170, 68, 0.38)");
      obsidianGlow.addColorStop(0.48, "rgba(214, 68, 20, 0.16)");
      obsidianGlow.addColorStop(1, "rgba(180, 42, 12, 0)");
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
      sky0: "#426E76", sky1: "#6A9590", sky2: "#A0B39C", sky3: "#D6C99E", sky4: "#F4D7A6", sky5: "#FFEBC4",
      farMt: "rgba(82, 124, 126, 0.44)", midMt: "rgba(52, 82, 86, 0.68)", deepMt: "rgba(33, 55, 60, 0.86)",
      vInk: "#1D2F34", vShadow: "#2E484D", vCool: "#3E5E64", vDark: "#466668", vMid: "#7A9790", vHi: "#DACCA4", vSpec: "#FFF6E2",
      mossDark: "rgba(34, 62, 44, 0.68)", mossLit: "rgba(112, 142, 88, 0.54)",
      fl0: "#20363B", fl1: "#2E4D52", fl2: "#152529",
      rvEdge: "rgba(174, 192, 170, 0.40)", rvCore: "rgba(255, 234, 192, 0.84)",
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
    waterTintG.addColorStop(0, "rgba(22, 42, 46, 0.24)");
    waterTintG.addColorStop(0.55, "rgba(20, 38, 42, 0.42)");
    waterTintG.addColorStop(1, "rgba(12, 24, 28, 0.62)");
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
    cornerVig.addColorStop(0, "rgba(32, 52, 56, 0)");
    cornerVig.addColorStop(1, "rgba(22, 38, 42, 0.38)");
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


  // =========================================================================
  // 0D. PHONG CÁCH CHIIKAWA v178 — HỆ B STORYBOOK ILLUSTRATION (PROMPT V3.1: ĐẦY ĐẶN CANON · CHUNKY PROPS >= 22px · LIỀN MẠCH!)
  //     (CHIIKAWA · USAGI · MOMONGA · HACHIWARE)
  // =========================================================================
  if (surf === "chiikawa") {
    const cx = w * 0.5;
    const isCkDark = isDark || isMid;
    const isCkSand = key === "sand";
    const isCkIce = key === "ice";
    const ink = isCkDark ? "#203352" : isCkSand ? "#4D3324" : "#4A3634";

    // ----- CHIIKAWA ULTRA v199 SHARED TOOLKIT (PRNG · Multi-octave Noise · Procedural Watercolor/Wood/Stone Tile · Film Grain) -----
    const makeCkPrng = (seedInit) => {
      let s = seedInit >>> 0;
      return () => {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
      };
    };
    const ckNoise = (t, off = 0) =>
      Math.sin(t * 6.4 + off) * 0.52 +
      Math.sin(t * 15.1 + off * 1.85) * 0.30 +
      Math.cos(t * 27.9 + off * 2.45) * 0.18;
    const createCkTexTile = (seedVal, tint = [0, 0, 0], streakCol = "rgba(74, 38, 24, 0.22)", streakCount = 16) => {
      const rnd = makeCkPrng(seedVal);
      const tile = document.createElement("canvas");
      tile.width = 128; tile.height = 128;
      const tctx = tile.getContext("2d");
      const img = tctx.createImageData(128, 128);
      const d = img.data;
      for (let i = 0; i < d.length; i += 4) {
        const r0 = rnd();
        const sp = r0 < 0.08 ? -36 : r0 > 0.92 ? 32 : (r0 - 0.5) * 34;
        const bv = Math.max(0, Math.min(255, Math.round(128 + sp)));
        d[i]     = Math.max(0, Math.min(255, bv + tint[0]));
        d[i + 1] = Math.max(0, Math.min(255, bv + tint[1]));
        d[i + 2] = Math.max(0, Math.min(255, bv + tint[2]));
        d[i + 3] = 255;
      }
      tctx.putImageData(img, 0, 0);
      if (streakCount > 0) {
        tctx.strokeStyle = streakCol;
        tctx.lineWidth = 0.75;
        for (let ci = 0; ci < streakCount; ci++) {
          const sx = rnd() * 128, sy = rnd() * 128;
          tctx.beginPath();
          tctx.moveTo(sx, sy);
          tctx.lineTo(sx + (rnd() - 0.5) * 22, sy + 4 + rnd() * 12);
          tctx.stroke();
        }
      }
      return { tile, pat: ctx.createPattern(tile, "repeat") };
    };
    const applyCkTexPat = (pat, x0, y0, tw, th, alpha = 0.18) => {
      if (!pat) return;
      ctx.save();
      ctx.globalCompositeOperation = "overlay";
      ctx.globalAlpha = alpha;
      ctx.fillStyle = pat;
      ctx.fillRect(x0, y0, tw, th);
      ctx.restore();
    };
    const applyCkWatercolorGrain = (seedVal, alpha = 0.044, tint = [5, 2, -3]) => {
      const rnd = makeCkPrng(seedVal);
      const gr = document.createElement("canvas");
      gr.width = 128; gr.height = 128;
      const gctx = gr.getContext("2d");
      const img = gctx.createImageData(128, 128);
      const d = img.data;
      for (let i = 0; i < d.length; i += 4) {
        const v = Math.floor(110 + rnd() * 36);
        d[i]     = Math.max(0, Math.min(255, v + tint[0]));
        d[i + 1] = Math.max(0, Math.min(255, v + tint[1]));
        d[i + 2] = Math.max(0, Math.min(255, v + tint[2]));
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

    const drawCkCoordinatedLight = (cfg) => {
      const {
        sunX = cx,
        sunY = fy * 0.18,
        coreRgb = "255,250,224",
        haloRgb = "255,220,170",
        beamRgb = "255,248,220",
        beamAlpha = 0.22,
        rays = [-0.30, -0.10, 0.10, 0.28],
        topGlowAlpha = 0.24,
      } = cfg;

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

    const drawDaisy = (dx, dy, r = 3.2, petalCol = "#FFFDF8", centerCol = "#F8CB48") => {
      ctx.save(); ctx.translate(dx, dy);
      ctx.strokeStyle = "rgba(104,76,66,0.28)";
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

    if (isCkDark) {
      // =====================================================================
      // 4. HACHIWARE (dark/midnight) v202 ULTRA — ĐỢT 4 CANON GHIBLI (VÂN ĐÁ HANG PRNG · ĐÈN LỒNG ĐUNG ĐƯA 60FPS · TỜ LỜI HÁT HITORI GOTSU · PHẢN CHIẾU THẬT CẮT LÁT SÓNG!) (THUNG LŨNG ĐÊM CỰC QUANG · LÀNG NHÀ VÒM XA · SUỐI TRĂNG · NỀN ĐẤT LIỀN MẠCH 0 CẮT fy · HỒ ĐÊM SAO BĂNG TO TRONG VẮT!)
      //    (Framing tự nhiên từ trong hang đá nhìn ra bầu trời Cực Quang, Ngân Hà, Trăng lưỡi liềm & Sao băng — chừa thoáng 100% tâm cầu 3D ·
      //     100% đường cong hữu cơ bo phồng traceHPuffyBox + bezierCurveTo — 0 hộp cứng góc cạnh ·
      //     Tương phản Ấm trong hang (bóng đèn dây tóc vàng) vs Lạnh ngoài cửa hang (ánh trăng bạc, cực quang & mây Alpha-Offset) ·
      //     Vách trái: Bàn thùng carton clip vân sóng & băng dính đặt Tô Mì Charimera (チャリメラ, Tập 35), Máy ảnh tích cóp (Tập 114),
      //     Chậu mầm xanh nhỏ · Sách ôn thi Cấp 5 & sổ chép lời hát · Đàn Guitar gỗ ("Hitori Gotsu", Tập 11/61) & Chĩa xanh Sasumata ·
      //     Vách phải: Cành đêm treo Dải Ruy-băng Xanh da trời thắt nơ (Tập 137–139), Đèn lồng giấy mini & Cụm Nấm phát sáng sinh học 3 màu ·
      //     Mặt sàn: Đệm ngủ xanh pastel bo phồng + gối + đĩa bánh quy chia đôi (trái) · Hồ Đêm Sao Băng phản chiếu lật trục Y (giữa) ·
      //     Lọ kẹo sao Konpeito phát sáng (phải) + Chùm ánh trăng feather 4 cạnh + Vân giấy màu nước!)
      // =====================================================================
      const HM = getChiikawaSceneMetrics(w, h);
      const {
        unit, spread, hMoonX, hMoonY, hCaveOpenHW, hCaveLeftX, hCaveRightX, hCaveTopY,
        hBulbX, hBulbY, hTableX, hTableY, hTableSc,
        hGuitarX, hGuitarY, hLanternRX, hLanternRY, hShroomX, hShroomY, hRibbonX, hRibbonY, hMatX, hMatSc,
        hLakeX, hLakeY, hLakeRx, hLakeRy, hJarX, hJarY, hJarSc,
      } = HM;

      let hRng = 0x48414348;
      const hRand = () => {
        hRng = (hRng * 1664525 + 1013904223) >>> 0;
        return hRng / 4294967296;
      };

      const holdNight = "rgba(10, 20, 42, 0.54)";
      const holdWarmD = "rgba(74, 42, 24, 0.44)";
      const holdWarmSoft = "rgba(108, 64, 38, 0.28)";
      const hTex = createCkTexTile(0x48414399, [-3, 1, 6], "rgba(8, 16, 36, 0.32)", 20);
      const hNoise = (t, off = 0) =>
        Math.sin(t * 5.8 + off) * 0.52 + Math.sin(t * 13.7 + off * 1.9) * 0.30 + Math.cos(t * 24.5 + off * 2.3) * 0.18;

      // Helper 1: Hình khối bo phồng kiểu vẽ tay Doga Kobo × Ghibli (0 hình chữ nhật góc cứng!)
      const traceHPuffyBox = (x, y, bw, bh, bulge = 0.08) => {
        const bx = bw * bulge;
        const by = bh * bulge;
        const r = Math.min(bw, bh) * 0.22;
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.quadraticCurveTo(x + bw * 0.5, y - by, x + bw - r, y);
        ctx.quadraticCurveTo(x + bw + bx * 0.35, y, x + bw, y + r);
        ctx.quadraticCurveTo(x + bw + bx, y + bh * 0.5, x + bw, y + bh - r);
        ctx.quadraticCurveTo(x + bw + bx * 0.35, y + bh, x + bw - r, y + bh);
        ctx.quadraticCurveTo(x + bw * 0.5, y + bh + by, x + r, y + bh);
        ctx.quadraticCurveTo(x - bx * 0.35, y + bh, x, y + bh - r);
        ctx.quadraticCurveTo(x - bx, y + bh * 0.5, x, y + r);
        ctx.quadraticCurveTo(x - bx * 0.35, y, x + r, y);
        ctx.closePath();
      };

      // Helper 2: Sương đêm elip mềm tách tầng chiều sâu
      const drawNightMist = (mx0, my0, rxM, ryM, rgb, alpha) => {
        ctx.save();
        ctx.translate(mx0, my0);
        ctx.scale(1, ryM / Math.max(1, rxM));
        const mg = ctx.createRadialGradient(0, 0, 2, 0, 0, rxM);
        mg.addColorStop(0, `rgba(${rgb}, ${alpha.toFixed(3)})`);
        mg.addColorStop(0.55, `rgba(${rgb}, ${(alpha * 0.36).toFixed(3)})`);
        mg.addColorStop(1, `rgba(${rgb}, 0)`);
        ctx.fillStyle = mg;
        ctx.beginPath(); ctx.arc(0, 0, rxM, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      };

      // Helper 3: Đổ bóng 3 lớp trong hang đá (Contact AO nâu-tím đậm + Cast Shadow kéo chéo phải-dưới từ bóng đèn trần)
      const drawCaveShadow3 = (sx, sy, rxB, ryB, castDx = 12) => {
        ctx.save();
        ctx.translate(sx + castDx * 0.48, sy + ryB * 0.34);
        const cG = ctx.createRadialGradient(0, 0, rxB * 0.14, 0, 0, rxB + Math.abs(castDx) * 0.72);
        cG.addColorStop(0, "rgba(8, 12, 26, 0.46)");
        cG.addColorStop(0.56, "rgba(12, 18, 36, 0.22)");
        cG.addColorStop(1, "rgba(12, 18, 36, 0)");
        ctx.fillStyle = cG;
        ctx.beginPath(); ctx.ellipse(0, 0, rxB + Math.abs(castDx) * 0.65, ryB * 1.24, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        const aoG = ctx.createRadialGradient(sx, sy, rxB * 0.10, sx, sy, rxB * 1.04);
        aoG.addColorStop(0, "rgba(5, 8, 18, 0.70)");
        aoG.addColorStop(0.62, "rgba(10, 14, 28, 0.34)");
        aoG.addColorStop(1, "rgba(10, 14, 28, 0)");
        ctx.fillStyle = aoG;
        ctx.beginPath(); ctx.ellipse(sx, sy + 0.6, rxB * 1.04, ryB * 0.66, 0, 0, Math.PI * 2); ctx.fill();
      };

      // Helper 4: Mây đêm Cumulus Offscreen + Alpha-Offset Backlit Rim Light (ánh trăng bạc trên đỉnh + phản cực quang dưới bụng!)
      const drawNightAlphaCloud = (clx, cly, sc, variant = 0, sunDir = 1, alpha = 0.84) => {
        const puffs =
          variant === 1
            ? [[-56, 12, 18], [-38, 4, 24], [-18, -7, 30], [4, -12, 28], [24, -4, 24], [44, 6, 19], [58, 12, 14], [-24, 13, 22], [2, 12, 26], [26, 13, 22]]
            : variant === 2
            ? [[-46, 11, 16], [-26, 3, 22], [-6, -8, 26], [16, -3, 22], [34, 6, 17], [48, 11, 13], [-14, 12, 20], [10, 12, 21]]
            : [[-60, 12, 18], [-42, 4, 25], [-20, -5, 29], [2, -14, 34], [24, -7, 27], [42, 3, 22], [58, 10, 16], [-30, 13, 22], [-4, 13, 27], [22, 13, 24]];
        const cw = 260, ch = 128, cx0 = 130, cy0 = 74;

        const maskC = document.createElement("canvas");
        maskC.width = cw; maskC.height = ch;
        const mctx = maskC.getContext("2d");
        mctx.translate(cx0, cy0);
        for (let i = 0; i < puffs.length; i++) {
          const [px0, py0, pr] = puffs[i];
          const pg = mctx.createRadialGradient(px0, py0, pr * 0.14, px0, py0, pr * 1.18);
          pg.addColorStop(0, "rgba(255,255,255,1)"); pg.addColorStop(0.54, "rgba(255,255,255,0.92)");
          pg.addColorStop(0.82, "rgba(255,255,255,0.42)"); pg.addColorStop(1, "rgba(255,255,255,0)");
          mctx.fillStyle = pg; mctx.beginPath(); mctx.arc(px0, py0, pr * 1.18, 0, Math.PI * 2); mctx.fill();
        }
        mctx.globalCompositeOperation = "destination-in";
        const cutG = mctx.createLinearGradient(0, -54, 0, 32);
        cutG.addColorStop(0, "rgba(0,0,0,1)"); cutG.addColorStop(0.76, "rgba(0,0,0,1)");
        cutG.addColorStop(0.92, "rgba(0,0,0,0.40)"); cutG.addColorStop(1, "rgba(0,0,0,0)");
        mctx.fillStyle = cutG; mctx.fillRect(-cx0, -cy0, cw, ch);

        const rimC = document.createElement("canvas");
        rimC.width = cw; rimC.height = ch;
        const rctx = rimC.getContext("2d");
        rctx.drawImage(maskC, 0, 0);
        rctx.globalCompositeOperation = "source-in";
        rctx.fillStyle = "rgba(226, 246, 255, 0.94)";
        rctx.fillRect(0, 0, cw, ch);
        rctx.globalCompositeOperation = "destination-out";
        rctx.drawImage(maskC, -sunDir * 3.8, 4.8);

        const bodyC = document.createElement("canvas");
        bodyC.width = cw; bodyC.height = ch;
        const bctx = bodyC.getContext("2d");
        bctx.drawImage(maskC, 0, 0);
        bctx.globalCompositeOperation = "source-in";
        const bG = bctx.createLinearGradient(0, cy0 - 44, 0, cy0 + 24);
        bG.addColorStop(0, "#2F568B");
        bG.addColorStop(0.50, "#1A335C");
        bG.addColorStop(0.86, "#102140");
        bG.addColorStop(1, "#19405E"); // Phản cực quang ngọc dịu ở chân mây
        bctx.fillStyle = bG; bctx.fillRect(0, 0, cw, ch);

        bctx.globalCompositeOperation = "source-atop";
        const nBel = bctx.createLinearGradient(0, cy0 - 10, 0, cy0 + 24);
        nBel.addColorStop(0, "rgba(8, 16, 38, 0)");
        nBel.addColorStop(0.55, "rgba(8, 18, 44, 0.32)");
        nBel.addColorStop(1, "rgba(64, 182, 188, 0.22)");
        bctx.fillStyle = nBel; bctx.fillRect(0, 0, cw, ch);

        const drawW = cw * sc * 0.72, drawH = ch * sc * 0.72;
        const dx0 = clx - drawW * 0.5, dy0 = cly - drawH * 0.56;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        ctx.translate(clx + sunDir * 5 * sc, cly - 5 * sc);
        ctx.scale(1.0, 0.46);
        const cgH = ctx.createRadialGradient(0, 0, 4 * sc, 0, 0, 68 * sc);
        cgH.addColorStop(0, "rgba(182, 224, 255, 0.26)");
        cgH.addColorStop(0.55, "rgba(104, 166, 236, 0.10)");
        cgH.addColorStop(1, "rgba(104, 166, 236, 0)");
        ctx.fillStyle = cgH; ctx.beginPath(); ctx.arc(0, 0, 68 * sc, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        ctx.drawImage(bodyC, dx0, dy0, drawW, drawH);
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        ctx.globalAlpha = alpha * 0.44;
        ctx.drawImage(rimC, dx0 - drawW * 0.02 + sunDir * 1.2, dy0 - drawH * 0.02 - 1.2, drawW * 1.04, drawH * 1.04);
        ctx.globalAlpha = alpha * 0.82;
        ctx.drawImage(rimC, dx0, dy0, drawW, drawH);
        ctx.restore();
        ctx.restore();
        if (typeof releaseCanvas === "function") {
          releaseCanvas(maskC); releaseCanvas(rimC); releaseCanvas(bodyC);
        }
      };

      // =====================================================================
      // LỚP 1: BẦU TRỜI ĐÊM SAO BĂNG 6 MỐC + DẢI NGÂN HÀ + CỰC QUANG 2 TẦNG + TRĂNG LƯỠI LIỀM
      // =====================================================================
      const skyG = ctx.createLinearGradient(0, 0, 0, fy);
      skyG.addColorStop(0, "#030714");
      skyG.addColorStop(0.22, "#0A1732");
      skyG.addColorStop(0.46, "#122B56");
      skyG.addColorStop(0.70, "#1C4278");
      skyG.addColorStop(0.88, "#285792");
      skyG.addColorStop(1, "#366EA8");
      ctx.fillStyle = skyG;
      ctx.fillRect(0, 0, w, fy);

      // Dải Ngân Hà mềm chéo góc trời đêm
      ctx.save();
      ctx.translate(cx, fy * 0.34);
      ctx.rotate(-0.32);
      const mwG = ctx.createLinearGradient(0, -48, 0, 48);
      mwG.addColorStop(0, "rgba(116,184,255,0)");
      mwG.addColorStop(0.32, "rgba(130,198,255,0.15)");
      mwG.addColorStop(0.50, "rgba(202,178,255,0.24)");
      mwG.addColorStop(0.72, "rgba(118,228,242,0.13)");
      mwG.addColorStop(1, "rgba(116,184,255,0)");
      ctx.fillStyle = mwG;
      ctx.fillRect(-w * 0.78, -48, w * 1.56, 96);
      ctx.restore();

      // 2 dải Cực Quang mềm (ngọc lục bảo -> xanh trời -> tím oải hương)
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      [
        { y0: fy * 0.42, y1: fy * 0.22, y2: fy * 0.35, y3: fy * 0.19, hb: fy * 0.24, c0: "rgba(94,234,212,0.28)", c1: "rgba(96,165,250,0.13)" },
        { y0: fy * 0.56, y1: fy * 0.38, y2: fy * 0.48, y3: fy * 0.32, hb: fy * 0.20, c0: "rgba(167,139,250,0.22)", c1: "rgba(56,189,248,0.11)" },
      ].forEach((ab) => {
        const ag = ctx.createLinearGradient(0, ab.y1 - ab.hb * 0.35, 0, ab.y0 + ab.hb * 0.65);
        ag.addColorStop(0, "rgba(94,234,212,0)");
        ag.addColorStop(0.38, ab.c0);
        ag.addColorStop(0.74, ab.c1);
        ag.addColorStop(1, "rgba(138,162,255,0)");
        ctx.fillStyle = ag;
        ctx.beginPath();
        ctx.moveTo(0, ab.y0);
        ctx.bezierCurveTo(w * 0.30, ab.y1, w * 0.64, ab.y2, w, ab.y3);
        ctx.lineTo(w, ab.y3 + ab.hb);
        ctx.bezierCurveTo(w * 0.64, ab.y2 + ab.hb * 0.85, w * 0.30, ab.y1 + ab.hb * 0.90, 0, ab.y0 + ab.hb);
        ctx.closePath(); ctx.fill();
      });
      ctx.restore();

      // 120 ngôi sao sắc gọn & 3 vệt sao băng mềm trong khung cửa hang
      for (let i = 0; i < 120; i++) {
        const sx = hRand() * w;
        const sy = 8 + hRand() * (fy * 0.66);
        if (i % 14 === 0) {
          drawSparkle4(sx, sy, 2.0 + (i % 3) * 0.48, "#FFFDF2", i % 2 === 0 ? "174,228,255" : "255,240,178", 0.90);
        } else {
          const sr = i % 5 === 0 ? 1.35 : i % 3 === 0 ? 0.9 : 0.55;
          ctx.fillStyle = i % 4 === 0 ? "rgba(255,242,178,0.92)" : "rgba(214,238,255,0.80)";
          ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
        }
      }
      [
        [cx - spread * 0.42, fy * 0.14, cx - spread * 0.10, fy * 0.25],
        [cx + spread * 0.04, fy * 0.11, cx + spread * 0.34, fy * 0.21],
        [cx - spread * 0.16, fy * 0.30, cx + spread * 0.08, fy * 0.38],
      ].forEach(([x1, y1, x2, y2], idx) => {
        const sg = ctx.createLinearGradient(x1, y1, x2, y2);
        sg.addColorStop(0, "rgba(255,248,200,0)");
        sg.addColorStop(0.58, "rgba(182,232,255,0.50)");
        sg.addColorStop(1, "rgba(255,254,230,0.98)");
        ctx.strokeStyle = sg; ctx.lineWidth = idx < 2 ? 1.65 : 1.15;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        drawSparkle4(x2, y2, idx < 2 ? 2.4 : 1.7, "#FFFFFF", "255,248,204", 0.95);
      });

      // Trăng lưỡi liềm vàng kem + quầng trăng 2 tầng
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      const mgOuter = ctx.createRadialGradient(hMoonX, hMoonY, 4, hMoonX, hMoonY, Math.max(w * 0.24, 98));
      mgOuter.addColorStop(0, "rgba(255,248,208,0.66)");
      mgOuter.addColorStop(0.28, "rgba(170,222,255,0.30)");
      mgOuter.addColorStop(0.62, "rgba(104,168,236,0.09)");
      mgOuter.addColorStop(1, "rgba(104,168,236,0)");
      ctx.fillStyle = mgOuter;
      ctx.beginPath(); ctx.arc(hMoonX, hMoonY, Math.max(w * 0.24, 98), 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.translate(hMoonX, hMoonY);
      ctx.rotate(-0.34);
      ctx.fillStyle = "#FFF8CE";
      ctx.beginPath();
      ctx.arc(0, 0, 14.2 * Math.min(unit, 1.18), 0.56, Math.PI * 2 - 0.56, false);
      ctx.quadraticCurveTo(-2.0 * unit, 0, Math.cos(0.56) * 14.2 * Math.min(unit, 1.18), Math.sin(0.56) * 14.2 * Math.min(unit, 1.18));
      ctx.closePath(); ctx.fill();
      ctx.restore();

      // =====================================================================
      // LỚP 2: MÂY ĐÊM ALPHA-OFFSET VIỀN TRĂNG · 2 DÃY NÚI ĐÊM ÁNH BẠC · LÀNG NHÀ VÒM XA · RỪNG THÔNG & SUỐI TRĂNG CHẢY XUỐNG HỒ!
      // =====================================================================
      const hClSc = Math.min(unit * 0.96, 1.24);
      drawNightAlphaCloud(cx - spread * 0.42, fy * 0.25, 0.96 * hClSc, 0, 1, 0.80);
      drawNightAlphaCloud(cx + spread * 0.48, fy * 0.29, 0.90 * hClSc, 1, -1, 0.78);
      drawNightAlphaCloud(cx + spread * 0.04, fy * 0.16, 0.68 * hClSc, 2, 1, 0.70);

      // 2A. Rặng núi cao xa nhất (núi tuyết ánh trăng bạc xanh thẫm, phá cạnh đa tần!)
      const farAlpsG = ctx.createLinearGradient(0, fy * 0.44, 0, fy * 0.76);
      farAlpsG.addColorStop(0, "rgba(38, 72, 126, 0.74)");
      farAlpsG.addColorStop(0.55, "rgba(24, 48, 92, 0.76)");
      farAlpsG.addColorStop(1, "rgba(16, 32, 64, 0.32)");
      ctx.fillStyle = farAlpsG;
      ctx.beginPath();
      ctx.moveTo(0, fy);
      const farAlpPts = [];
      for (let i = 0; i <= 26; i++) {
        const u = i / 26;
        const dip = Math.exp(-Math.pow((u - 0.50) / 0.24, 2)) * (fy * 0.068);
        const py0 = fy * 0.50 + dip + hNoise(u * 4.5, 1.4) * (fy * 0.048);
        farAlpPts.push([u * w, py0]);
        ctx.lineTo(u * w, py0);
      }
      ctx.lineTo(w, fy); ctx.closePath(); ctx.fill();

      // Diện tuyết bắt ánh trăng bạc sườn hướng về Trăng (`hMoonX`) & vân đá đêm trên dãy núi xa!
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, fy);
      farAlpPts.forEach(([px0, py0]) => ctx.lineTo(px0, py0));
      ctx.lineTo(w, fy); ctx.closePath();
      ctx.clip();
      applyCkTexPat(hTex.pat, 0, fy * 0.44, w, fy * 0.34, 0.14);
      for (let pi = 2; pi <= 24; pi++) {
        const [pkX, pkY] = farAlpPts[pi];
        if (pkY > farAlpPts[pi - 1][1] || pkY > farAlpPts[pi + 1][1]) continue;
        const [rtX, rtY] = farAlpPts[Math.min(26, pi + 3)];
        const litS = ctx.createLinearGradient(pkX, pkY, rtX, pkY + 42 * unit);
        litS.addColorStop(0, "rgba(218, 240, 255, 0.28)");
        litS.addColorStop(0.55, "rgba(134, 186, 242, 0.10)");
        litS.addColorStop(1, "rgba(24, 48, 92, 0)");
        ctx.fillStyle = litS;
        ctx.beginPath();
        ctx.moveTo(pkX, pkY);
        ctx.lineTo(rtX, rtY);
        ctx.lineTo(rtX + 10 * unit, pkY + 46 * unit);
        ctx.quadraticCurveTo(pkX - 4 * unit, pkY + 22 * unit, pkX - 14 * unit, pkY + 42 * unit);
        ctx.closePath(); ctx.fill();
      }
      ctx.restore();

            // Diện tuyết bắt ánh trăng bạc sườn phải trên rặng núi xa
      ctx.strokeStyle = "rgba(194, 232, 255, 0.34)"; ctx.lineWidth = 0.95;
      ctx.beginPath();
      farAlpPts.forEach(([px0, py0], idx) => { if (idx === 0) ctx.moveTo(px0, py0); else ctx.lineTo(px0, py0); });
      ctx.stroke();

      // Lớp sương đêm bạc mỏng kẹp giữa núi xa và đồi thông trung cảnh
      drawNightMist(cx, fy * 0.65, Math.max(w * 0.52, 280), fy * 0.075, "138,202,255", 0.26);

      // 2B. Đồi núi trung cảnh thẫm + Cụm LÀNG NHÀ VÒM XA sáng đèn vàng ấm áp trong thung lũng (nhà Chiikawa & hàng xóm!)
      const midHillG = ctx.createLinearGradient(0, fy * 0.58, 0, fy * 0.84);
      midHillG.addColorStop(0, "rgba(22, 46, 86, 0.90)");
      midHillG.addColorStop(0.58, "rgba(15, 32, 62, 0.92)");
      midHillG.addColorStop(1, "rgba(11, 23, 46, 0.94)");
      ctx.fillStyle = midHillG;
      ctx.beginPath();
      ctx.moveTo(0, fy);
      ctx.lineTo(0, fy * 0.68);
      ctx.bezierCurveTo(w * 0.22, fy * 0.59, cx - spread * 0.22, fy * 0.70, cx + spread * 0.04, fy * 0.67);
      ctx.bezierCurveTo(cx + spread * 0.44, fy * 0.58, w * 0.80, fy * 0.66, w, fy * 0.64);
      ctx.lineTo(w, fy); ctx.closePath(); ctx.fill();

      // 3 ngôi nhà vòm nhỏ xíu ấm áp ở thung lũng xa (đốm đèn cửa sổ vàng cam tỏa quầng dịu giữa trời đêm lam!)
      const drawFarNightDome = (vx, vy, sc) => {
        ctx.save(); ctx.translate(vx, vy); ctx.scale(sc, sc);
        const vg = ctx.createRadialGradient(0, -3, 1, 0, -3, 15);
        vg.addColorStop(0, "rgba(255, 224, 132, 0.58)");
        vg.addColorStop(0.55, "rgba(246, 178, 86, 0.20)");
        vg.addColorStop(1, "rgba(246, 178, 86, 0)");
        ctx.fillStyle = vg; ctx.beginPath(); ctx.arc(0, -3, 15, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#162B4E";
        ctx.beginPath(); ctx.arc(0, 0, 7.2, Math.PI, 0); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = "rgba(176, 222, 255, 0.36)"; ctx.lineWidth = 0.7; ctx.stroke();
        ctx.fillStyle = "#FFF0A6";
        ctx.beginPath(); ctx.roundRect(-2.4, -4.6, 4.8, 3.4, 1.0); ctx.fill();
        ctx.restore();
      };
      drawFarNightDome(cx - spread * 0.14, fy * 0.705, 0.78 * unit);
      drawFarNightDome(cx + spread * 0.05, fy * 0.692, 0.66 * unit);
      drawFarNightDome(cx + spread * 0.24, fy * 0.680, 0.60 * unit);

      // Rừng thông đêm 2 tầng đứng quanh thung lũng xa
      [
        [cx - spread * 0.46, 0.755, 0.74],
        [cx - spread * 0.30, 0.742, 0.64],
        [cx - spread * 0.04, 0.735, 0.56],
        [cx + spread * 0.16, 0.740, 0.66],
        [cx + spread * 0.35, 0.748, 0.72],
        [cx + spread * 0.50, 0.755, 0.78],
      ].forEach(([px0, yf, sc]) => {
        drawPineTree(px0, fy * yf, sc * unit, "#102446", "#08142C");
      });

      // Sương bạc elip kẹp giữa rừng thông xa và thảm cỏ đêm cửa hang
      drawNightMist(cx, fy * 0.765, Math.max(w * 0.54, 300), fy * 0.075, "148,208,255", 0.30);

      // =====================================================================
      // LỚP 3A: MẶT ĐẤT ĐÊM & NỀN HANG CHẠY LIỀN MẠCH XUỐNG TẬN ĐÁY h (0 CẮT fy!) + DÒNG SUỐI ÁNH TRĂNG DẪN VÀO HỒ ĐÊM!
      // =====================================================================
      const nightBankY = (px) => {
        const u = px / Math.max(1, w);
        return fy * 0.775 + Math.sin(u * Math.PI * 2.0 - 0.5) * (fy * 0.014);
      };
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, h + 2);
      for (let i = 0; i <= 34; i++) {
        const px0 = (i / 34) * w;
        ctx.lineTo(px0, nightBankY(px0));
      }
      ctx.lineTo(w, h + 2);
      ctx.closePath();
      // Gradient đất đêm-rêu liền 1 mạch từ bờ cỏ ngoài cửa hang (fy*0.77) xuống tận đáy tiền cảnh h!
      const seamlessNightG = ctx.createLinearGradient(0, fy * 0.76, 0, h);
      seamlessNightG.addColorStop(0, "#173056");
      seamlessNightG.addColorStop(0.36, "#122646");
      seamlessNightG.addColorStop(0.72, "#0E1D38");
      seamlessNightG.addColorStop(1, "#081224");
      ctx.fillStyle = seamlessNightG;
      ctx.fill();
      ctx.clip();
      applyCkTexPat(hTex.pat, 0, fy * 0.75, w, h - fy * 0.75, 0.16);

      // Dòng suối nhỏ ánh trăng bạc uốn chữ S từ thung lũng xa chảy thẳng vào Hồ Đêm Sao Băng ở tiền cảnh!
      const upNightStrm = ctx.createLinearGradient(cx + spread * 0.06, fy * 0.77, hLakeX, hLakeY - hLakeRy * 0.85);
      upNightStrm.addColorStop(0, "rgba(136, 212, 255, 0.50)");
      upNightStrm.addColorStop(0.50, "rgba(92, 186, 240, 0.64)");
      upNightStrm.addColorStop(1, "rgba(44, 118, 192, 0.44)");
      ctx.fillStyle = upNightStrm;
      ctx.beginPath();
      ctx.moveTo(cx + spread * 0.02, fy * 0.77);
      ctx.bezierCurveTo(cx - 12 * unit, fy * 0.85, hLakeX + 20 * unit, fy * 0.92, hLakeX - 22 * unit, hLakeY - hLakeRy * 0.80);
      ctx.lineTo(hLakeX + 22 * unit, hLakeY - hLakeRy * 0.80);
      ctx.bezierCurveTo(hLakeX + 34 * unit, fy * 0.92, cx + 10 * unit, fy * 0.85, cx + spread * 0.10, fy * 0.77);
      ctx.closePath(); ctx.fill();
      // Vệt sáng bạc lăn tăn giữa dòng suối trăng
      ctx.strokeStyle = "rgba(226, 246, 255, 0.56)"; ctx.lineWidth = 0.95;
      ctx.beginPath();
      ctx.moveTo(cx + spread * 0.06, fy * 0.775);
      ctx.bezierCurveTo(cx - 2 * unit, fy * 0.85, hLakeX + 24 * unit, fy * 0.92, hLakeX, hLakeY - hLakeRy * 0.84);
      ctx.stroke();

      // Nền đất ấm nâu-mật ong của lòng hang trái tỏa lan tự nhiên từ vách trái xuống tận đáy h (hòa mềm vào nền đêm, 0 ranh giới cứng!)
      const warmFloorSpread = ctx.createRadialGradient(hTableX - 6 * unit, fy * 0.94, 8, hTableX + 6 * unit, fy + fh * 0.16, Math.max(w * 0.34, 150));
      warmFloorSpread.addColorStop(0, "rgba(116, 78, 52, 0.92)");
      warmFloorSpread.addColorStop(0.42, "rgba(86, 56, 42, 0.72)");
      warmFloorSpread.addColorStop(0.76, "rgba(48, 36, 46, 0.36)");
      warmFloorSpread.addColorStop(1, "rgba(18, 34, 62, 0)");
      ctx.fillStyle = warmFloorSpread;
      ctx.fillRect(0, fy * 0.76, w * 0.68, h - fy * 0.76);

      // Vầng sáng đèn dây tóc vàng ấm hắt xuống thềm đất & đệm ngủ bên trái
      const floorWarm = ctx.createRadialGradient(hTableX, fy + fh * 0.14, 6, hTableX, fy + fh * 0.24, Math.max(w * 0.30, 136));
      floorWarm.addColorStop(0, "rgba(255, 206, 114, 0.42)");
      floorWarm.addColorStop(0.55, "rgba(218, 134, 62, 0.16)");
      floorWarm.addColorStop(1, "rgba(218, 134, 62, 0)");
      ctx.fillStyle = floorWarm;
      ctx.fillRect(0, fy * 0.80, w * 0.65, h - fy * 0.80);

      // Cỏ đêm ánh bạc & đốm rêu phát quang li ti rải nhẹ trên nền đất cửa hang (tránh lòng Hồ Đêm!)
      for (let i = 0; i < 38; i++) {
        const gx = hRand() * w;
        const gy = nightBankY(gx) + 6 + hRand() * (h - fy * 0.78);
        if (Math.hypot((gx - hLakeX) / Math.max(1, hLakeRx), (gy - hLakeY) / Math.max(1, hLakeRy)) < 1.10) continue;
        const dF = Math.max(0.4, Math.min(1.1, (gy - fy * 0.78) / (h - fy * 0.78)));
        ctx.strokeStyle = i % 3 === 0 ? "rgba(136, 206, 236, 0.24)" : "rgba(28, 62, 98, 0.42)";
        ctx.lineWidth = (0.7 + hRand() * 0.45) * dF;
        ctx.beginPath();
        ctx.moveTo(gx, gy);
        ctx.quadraticCurveTo(gx + (hRand() - 0.5) * 4, gy - 4 * unit * dF, gx + (hRand() - 0.3) * 5, gy - 6.5 * unit * dF);
        ctx.stroke();
      }
      ctx.restore();

      // =====================================================================
      // LỚP 3B: KHUNG VÒM HANG ĐÁ TỰ NHIÊN CỦA HACHIWARE + DÂY LEO RÊU ĐÊM + THỀM ĐÁ ẤM/RÊU ÔM CHÂN VÁCH (0 CẮT fy!)
      // =====================================================================
      const archTopY = hCaveTopY;
      const leftInnerX = hCaveLeftX;
      const rightInnerX = hCaveRightX;

      const traceCaveFrame = () => {
        ctx.beginPath();
        ctx.moveTo(-2, -2); ctx.lineTo(w + 2, -2); ctx.lineTo(w + 2, h + 2); ctx.lineTo(-2, h + 2); ctx.closePath();
        // Khẩu độ hang mở rộng tự nhiên ở chân vách ra 2 góc đáy để nền sàn nối liền mượt!
        ctx.moveTo(Math.max(-2, leftInnerX - 24 * unit), h + 2);
        ctx.quadraticCurveTo(leftInnerX - 10 * unit, fy + 6 * unit, leftInnerX, fy - 4 * unit);
        ctx.bezierCurveTo(leftInnerX - 8 * unit, fy * 0.60, leftInnerX - 4 * unit, fy * 0.24, cx - hCaveOpenHW * 0.44, archTopY + 6 * unit);
        ctx.bezierCurveTo(cx - hCaveOpenHW * 0.10, archTopY - 4 * unit, cx + hCaveOpenHW * 0.28, archTopY - 2 * unit, cx + hCaveOpenHW * 0.60, archTopY + 12 * unit);
        ctx.bezierCurveTo(rightInnerX + 4 * unit, fy * 0.28, rightInnerX + 8 * unit, fy * 0.62, rightInnerX, fy - 4 * unit);
        ctx.quadraticCurveTo(rightInnerX + 12 * unit, fy + 6 * unit, Math.min(w + 2, rightInnerX + 26 * unit), h + 2);
        ctx.closePath();
      };

      // Thân đá hang chuyển sắc: ấm nâu mật ong bên trái (đèn hang) vs xanh đá lam lạnh bên phải (ánh trăng)!
      const caveRockG = ctx.createLinearGradient(0, 0, w, h);
      caveRockG.addColorStop(0, "#1E1B2B");
      caveRockG.addColorStop(0.28, "#312735");
      caveRockG.addColorStop(0.68, "#16223A");
      caveRockG.addColorStop(1, "#0B1324");
      ctx.save();
      traceCaveFrame();
      ctx.fillStyle = caveRockG;
      ctx.fill("evenodd");

      ctx.clip("evenodd");
      // Phủ vân đá hang tự nhiên PRNG & khe thớ đá kiến tạo lên toàn bộ khung vòm hang
      applyCkTexPat(hTex.pat, 0, 0, w, h, 0.24);
      ctx.strokeStyle = "rgba(6, 10, 22, 0.34)";
      ctx.lineWidth = 1.05;
      [
        [[0, fy * 0.30], [leftInnerX * 0.58, fy * 0.36], [leftInnerX * 0.92, fy * 0.44]],
        [[0, fy * 0.62], [leftInnerX * 0.44, fy * 0.68], [leftInnerX * 0.88, fy * 0.74]],
        [[w, fy * 0.34], [rightInnerX + (w - rightInnerX) * 0.42, fy * 0.42], [rightInnerX + 4 * unit, fy * 0.49]],
        [[w, fy * 0.66], [rightInnerX + (w - rightInnerX) * 0.50, fy * 0.72], [rightInnerX + 2 * unit, fy * 0.78]],
      ].forEach(([p0, p1, p2]) => {
        ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.quadraticCurveTo(p1[0], p1[1], p2[0], p2[1]); ctx.stroke();
      });
      const warmBounce = ctx.createRadialGradient(hBulbX, hBulbY, 8, hBulbX, hBulbY, Math.max(w * 0.46, 230));
      warmBounce.addColorStop(0, "rgba(255, 214, 120, 0.82)");
      warmBounce.addColorStop(0.42, "rgba(218, 136, 62, 0.38)");
      warmBounce.addColorStop(1, "rgba(180, 92, 42, 0)");
      ctx.fillStyle = warmBounce;
      ctx.fillRect(0, 0, w, h);

      const moonBounce = ctx.createRadialGradient(hCaveRightX, fy * 0.24, 6, hCaveRightX, fy * 0.28, Math.max(w * 0.34, 150));
      moonBounce.addColorStop(0, "rgba(126, 188, 244, 0.26)");
      moonBounce.addColorStop(0.50, "rgba(64, 114, 182, 0.10)");
      moonBounce.addColorStop(1, "rgba(24, 48, 92, 0)");
      ctx.fillStyle = moonBounce;
      ctx.fillRect(0, 0, w, h);

      const outerVignetteL = ctx.createLinearGradient(0, 0, leftInnerX + 18 * unit, 0);
      outerVignetteL.addColorStop(0, "rgba(7, 8, 16, 0.62)");
      outerVignetteL.addColorStop(0.68, "rgba(18, 14, 24, 0.18)");
      outerVignetteL.addColorStop(1, "rgba(18, 14, 24, 0)");
      ctx.fillStyle = outerVignetteL;
      ctx.fillRect(0, 0, leftInnerX + 22 * unit, h);

      const outerVignetteR = ctx.createLinearGradient(w, 0, rightInnerX - 18 * unit, 0);
      outerVignetteR.addColorStop(0, "rgba(4, 9, 20, 0.66)");
      outerVignetteR.addColorStop(0.68, "rgba(10, 20, 42, 0.22)");
      outerVignetteR.addColorStop(1, "rgba(10, 20, 42, 0)");
      ctx.fillStyle = outerVignetteR;
      ctx.fillRect(rightInnerX - 22 * unit, 0, w - (rightInnerX - 22 * unit), h);

      ctx.fillStyle = "rgba(6, 10, 22, 0.20)";
      ctx.beginPath();
      ctx.moveTo(0, fy * 0.16); ctx.lineTo(leftInnerX * 0.72, fy * 0.34); ctx.lineTo(leftInnerX * 0.42, fy * 0.66); ctx.lineTo(0, fy * 0.58);
      ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(w, fy * 0.22); ctx.lineTo(rightInnerX + (w - rightInnerX) * 0.28, fy * 0.46); ctx.lineTo(rightInnerX + (w - rightInnerX) * 0.54, fy * 0.78); ctx.lineTo(w, fy * 0.70);
      ctx.closePath(); ctx.fill();

      const mossTopG = ctx.createLinearGradient(0, 0, 0, archTopY + 18 * unit);
      mossTopG.addColorStop(0, "rgba(24, 62, 78, 0)");
      mossTopG.addColorStop(0.65, "rgba(38, 92, 108, 0.34)");
      mossTopG.addColorStop(1, "rgba(54, 128, 134, 0.42)");
      ctx.fillStyle = mossTopG;
      ctx.beginPath();
      ctx.moveTo(leftInnerX - 10 * unit, 0);
      ctx.lineTo(rightInnerX + 10 * unit, 0);
      ctx.lineTo(rightInnerX + 10 * unit, archTopY + 14 * unit);
      ctx.bezierCurveTo(cx + hCaveOpenHW * 0.42, archTopY + 6 * unit, cx, archTopY + 15 * unit, cx - hCaveOpenHW * 0.42, archTopY + 8 * unit);
      ctx.quadraticCurveTo(leftInnerX, archTopY + 16 * unit, leftInnerX - 10 * unit, archTopY + 10 * unit);
      ctx.closePath(); ctx.fill();
      ctx.restore();

      // Trên màn PC rộng: ghim tờ giấy chép lời bài hát "Hitori Gotsu" (♪) ấm áp lên vách hang trái & cụm tinh thể đá lấp lánh trên vách phải!
      if (leftInnerX > 82 * unit) {
        const noteX = Math.max(24 * unit, leftInnerX * 0.44);
        const noteY = fy * 0.52;
        ctx.save();
        ctx.translate(noteX, noteY);
        ctx.rotate(-0.08);
        ctx.scale(unit * 0.96, unit * 0.96);
        ctx.fillStyle = "rgba(22, 12, 16, 0.36)";
        traceHPuffyBox(-9.5, -11.5, 20, 24, 0.06); ctx.fill();
        const ntG = ctx.createLinearGradient(-10, -12, 10, 12);
        ntG.addColorStop(0, "#FFF6DE"); ntG.addColorStop(1, "#E8D0A4");
        ctx.fillStyle = ntG; ctx.strokeStyle = holdWarmSoft; ctx.lineWidth = 0.75;
        traceHPuffyBox(-10, -12, 20, 24, 0.06); ctx.fill(); ctx.stroke();
        // Miếng băng dính giấy trên đỉnh tờ lời hát
        ctx.fillStyle = "rgba(244, 220, 168, 0.78)";
        ctx.fillRect(-4.2, -13.5, 8.4, 3.2);
        // Dòng chép lời & nốt nhạc nhỏ
        ctx.strokeStyle = "rgba(96, 62, 42, 0.44)"; ctx.lineWidth = 0.7;
        [-4.5, -0.5, 3.5, 7.2].forEach((ly, li) => {
          ctx.beginPath(); ctx.moveTo(-6.5, ly); ctx.lineTo(li === 3 ? 2.5 : 6.2, ly); ctx.stroke();
        });
        ctx.fillStyle = "#5B8EC6";
        ctx.font = '700 7.2px "Be Vietnam Pro", sans-serif';
        ctx.textAlign = "center";
        ctx.fillText("♪", 4.8, -6.5);
        ctx.restore();
      }
      if (w - rightInnerX > 82 * unit) {
        // Cụm tinh thể thạch anh lam nhỏ phát sáng dịu trên vách hang lạnh bên phải
        const crX = Math.min(w - 22 * unit, rightInnerX + (w - rightInnerX) * 0.52);
        const crY = fy * 0.56;
        ctx.save();
        ctx.translate(crX, crY);
        ctx.scale(unit * 0.92, unit * 0.92);
        ctx.save(); ctx.globalCompositeOperation = "screen";
        const cg = ctx.createRadialGradient(0, -4, 1, 0, -4, 18);
        cg.addColorStop(0, "rgba(136, 224, 255, 0.42)"); cg.addColorStop(1, "rgba(136, 224, 255, 0)");
        ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(0, -4, 18, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        [[-4, -10, -0.28, "#7CCAF8"], [0, -14, 0.04, "#B8ECFF"], [4.5, -9, 0.30, "#68B4E8"]].forEach(([ox, hy0, rot, col]) => {
          ctx.save(); ctx.translate(ox, 2); ctx.rotate(rot);
          ctx.fillStyle = col;
          ctx.beginPath(); ctx.moveTo(-2.2, 0); ctx.lineTo(-1.4, hy0 * 0.72); ctx.lineTo(0, hy0); ctx.lineTo(1.4, hy0 * 0.72); ctx.lineTo(2.2, 0); ctx.closePath(); ctx.fill();
          ctx.restore();
        });
        ctx.restore();
      }

      // Dây rêu & nhành leo mềm rủ nhẹ dọc đỉnh vòm hang (chừa thoáng tâm cầu 3D!)
      [cx - hCaveOpenHW * 0.32, cx + hCaveOpenHW * 0.24, cx + hCaveOpenHW * 0.48].forEach((vx, vi) => {
        const vy0 = archTopY + (vi === 0 ? 4 : vi === 1 ? 2 : 9) * unit;
        const vLen = (14 + (vi % 2) * 8) * unit;
        ctx.strokeStyle = vi === 0 ? "rgba(92, 132, 98, 0.56)" : "rgba(72, 142, 152, 0.52)";
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.moveTo(vx, vy0);
        ctx.quadraticCurveTo(vx + (vi % 2 === 0 ? 4 : -4) * unit, vy0 + vLen * 0.55, vx + (vi % 2 === 0 ? -2 : 2) * unit, vy0 + vLen);
        ctx.stroke();
        ctx.fillStyle = vi === 0 ? "rgba(132, 182, 128, 0.65)" : "rgba(112, 206, 202, 0.60)";
        for (let li = 1; li <= 3; li++) {
          const ly = vy0 + (vLen * li) / 3.4;
          ctx.beginPath(); ctx.ellipse(vx + (li % 2 === 0 ? 2.5 : -2.5) * unit, ly, 2.4 * unit, 1.3 * unit, li * 0.4, 0, Math.PI * 2); ctx.fill();
        }
      });

      // Viền sáng ngược ấm (vách trái) và viền ánh trăng bạc (vách phải) dọc mép cửa hang!
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      ctx.strokeStyle = "rgba(255, 214, 134, 0.58)"; ctx.lineWidth = 1.65;
      ctx.beginPath();
      ctx.moveTo(leftInnerX, fy - 4 * unit);
      ctx.bezierCurveTo(leftInnerX - 8 * unit, fy * 0.60, leftInnerX - 4 * unit, fy * 0.24, cx - hCaveOpenHW * 0.44, archTopY + 6 * unit);
      ctx.stroke();
      ctx.strokeStyle = "rgba(164, 218, 255, 0.48)"; ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(cx + hCaveOpenHW * 0.60, archTopY + 12 * unit);
      ctx.bezierCurveTo(rightInnerX + 4 * unit, fy * 0.28, rightInnerX + 8 * unit, fy * 0.62, rightInnerX, fy - 4 * unit);
      ctx.stroke();
      ctx.restore();

      // THỀM SÀN ĐẤT ẤM TRONG HANG BÊN TRÁI (nối mềm xuống tận đáy h, 0 cắt ngang tại fy!)
      const leftFloorEnd = hTableX + 40 * hTableSc;
      const lfG = ctx.createLinearGradient(0, fy * 0.85, leftFloorEnd, fy + fh * 0.38);
      lfG.addColorStop(0, "#463024");
      lfG.addColorStop(0.58, "#563C2B");
      lfG.addColorStop(1, "rgba(42, 34, 52, 0)");
      ctx.fillStyle = lfG;
      ctx.beginPath();
      ctx.moveTo(0, fy + fh * 0.55);
      ctx.lineTo(0, fy * 0.84);
      ctx.bezierCurveTo(leftInnerX * 0.65, fy * 0.85, hTableX + 14 * hTableSc, fy * 0.87, leftFloorEnd, fy + fh * 0.20);
      ctx.quadraticCurveTo(leftFloorEnd - 12 * unit, fy + fh * 0.45, 0, fy + fh * 0.55);
      ctx.closePath(); ctx.fill();

      // MỎM ĐÁ RÊU CỬA HANG BÊN PHẢI (nối mềm xuống bờ phải, đỡ cụm nấm phát sáng sinh học!)
      const rightLedgeStart = rightInnerX - 22 * unit;
      const rlG = ctx.createLinearGradient(rightLedgeStart, fy * 0.88, w, fy + fh * 0.32);
      rlG.addColorStop(0, "rgba(20, 38, 66, 0.88)");
      rlG.addColorStop(0.58, "#1A3252");
      rlG.addColorStop(1, "#0B1528");
      ctx.fillStyle = rlG;
      ctx.beginPath();
      ctx.moveTo(rightLedgeStart, fy + fh * 0.18);
      ctx.bezierCurveTo(rightInnerX - 4 * unit, fy * 0.88, rightInnerX + 26 * unit, fy * 0.86, w, fy * 0.85);
      ctx.lineTo(w, fy + fh * 0.38);
      ctx.quadraticCurveTo(rightInnerX + 12 * unit, fy + fh * 0.34, rightLedgeStart, fy + fh * 0.18);
      ctx.closePath(); ctx.fill();

            // =====================================================================
      // LỚP 4A (TRONG HANG BÊN TRÁI — ẤM ÁP): BÓNG ĐÈN DÂY TÓC · THÙNG CARTON BO PHỒNG · MÌ CHARIMERA · MÁY ẢNH · MẦM XANH · SÁCH CẤP 5 · GUITAR & SASUMATA!
      // =====================================================================
      // 1. Bóng đèn dây tóc vàng ấm treo thả từ trần vòm hang bên trái (chao đèn nhỏ bo mềm)
      ctx.save();
      ctx.translate(hBulbX, hBulbY);
      ctx.strokeStyle = "#3E2E26"; ctx.lineWidth = 1.25;
      ctx.beginPath(); ctx.moveTo(0, -hBulbY); ctx.lineTo(0, -5 * unit); ctx.stroke();
      ctx.save(); ctx.globalCompositeOperation = "screen";
      const bHalo = ctx.createRadialGradient(0, 4 * unit, 1, 0, 4 * unit, 56 * unit);
      bHalo.addColorStop(0, "rgba(255,252,216,0.96)");
      bHalo.addColorStop(0.28, "rgba(255,204,104,0.54)");
      bHalo.addColorStop(0.65, "rgba(232,134,52,0.16)");
      bHalo.addColorStop(1, "rgba(232,134,52,0)");
      ctx.fillStyle = bHalo; ctx.beginPath(); ctx.arc(0, 4 * unit, 56 * unit, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.fillStyle = "#5E4636";
      traceHPuffyBox(-3.0 * unit, -5.5 * unit, 6.0 * unit, 4.4 * unit, 0.14); ctx.fill();
      ctx.fillStyle = "#FFFAD8";
      ctx.beginPath(); ctx.arc(0, 3.6 * unit, 4.6 * unit, 0, Math.PI * 2); ctx.fill();
      // Dây tóc hình tim mảnh bên trong bóng đèn
      ctx.strokeStyle = "rgba(238,148,44,0.72)"; ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.moveTo(-1.2 * unit, 1.8 * unit); ctx.quadraticCurveTo(0, 5.2 * unit, 1.2 * unit, 1.8 * unit); ctx.stroke();
      ctx.restore();

      // 2. Cây đàn Guitar gỗ ("Hitori Gotsu" — Tập 11/61) & Cây Chĩa Xanh Sasumata dựng gọn sát vách hang trái
      ctx.save();
      ctx.translate(hGuitarX, hGuitarY);
      ctx.scale(hTableSc, hTableSc);
      // Cây Chĩa xanh Sasumata của Hachiware dựng nghiêng phía sau đàn guitar
      ctx.save();
      ctx.translate(10, 6); ctx.rotate(0.16);
      ctx.strokeStyle = "#6CC6F6"; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(0, 4); ctx.lineTo(0, -46); ctx.stroke();
      ctx.strokeStyle = "#D4F2FF"; ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.moveTo(-0.7, 2); ctx.lineTo(-0.7, -45); ctx.stroke();
      ctx.strokeStyle = "#7ED2FF"; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(0, -51, 5.6, 0.25, Math.PI - 0.25); ctx.stroke();
      ctx.restore();

      // Cây đàn Guitar gỗ acoustic dựng tựa vách hang (Terminator gỗ mật ong -> nâu trầm + clipped vân gỗ + dây đàn mảnh!)
      ctx.save();
      ctx.rotate(-0.18);
      drawCaveShadow3(0, 12, 12, 3.6, 8);
      const gtG = ctx.createLinearGradient(-11, -12, 11, 12);
      gtG.addColorStop(0, "#F6C276"); gtG.addColorStop(0.52, "#CC8440"); gtG.addColorStop(1, "#7B4620");
      ctx.fillStyle = gtG; ctx.strokeStyle = holdWarmD; ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.ellipse(0, 4.5, 10.6, 8.8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(0, -7.2, 7.8, 6.6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#4A2614"; ctx.beginPath(); ctx.arc(0, -3.4, 2.9, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(255,228,176,0.52)"; ctx.lineWidth = 0.65;
      ctx.beginPath(); ctx.arc(0, -3.4, 3.7, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = "#6B3E22";
      traceHPuffyBox(-2.0, -32, 4.0, 20, 0.06); ctx.fill();
      ctx.fillStyle = "#522E18";
      traceHPuffyBox(-3.2, -37.5, 6.4, 5.8, 0.14); ctx.fill();
      ctx.strokeStyle = "rgba(255,244,218,0.68)"; ctx.lineWidth = 0.48;
      // Ngựa đàn gỗ sẫm & chốt vặn dây trên đầu cần đàn
      ctx.fillStyle = "#4A2614";
      ctx.fillRect(-4.2, 4.6, 8.4, 2.2);
      ctx.fillStyle = "#E8D2A4";
      [-3.8, 3.8].forEach((tx) => {
        [-36.2, -34.2, -32.2].forEach((ty) => {
          ctx.beginPath(); ctx.arc(tx, ty, 0.65, 0, Math.PI * 2); ctx.fill();
        });
      });
      ctx.strokeStyle = "rgba(255,244,218,0.72)"; ctx.lineWidth = 0.48;
      [-0.85, 0, 0.85].forEach((dx0) => {
        ctx.beginPath(); ctx.moveTo(dx0, -34); ctx.lineTo(dx0, 5.4); ctx.stroke();
      });
      ctx.restore();
      ctx.restore();

      // 3. THÙNG CARTON BO PHỒNG LÀM BÀN ĂN CỦA HACHIWARE + TÔ MÌ CHARIMERA (Tập 35) + MÁY ẢNH (Tập 114) + CHẬU MẦM XANH + SÁCH CẤP 5!
      ctx.save();
      ctx.translate(hTableX, hTableY);
      ctx.scale(hTableSc, hTableSc);

      drawCaveShadow3(2, 10, 38, 7.6, 14);

      // Mặt trên thùng carton sáng vàng từ đèn trần
      const boxTopG = ctx.createLinearGradient(-30, -24, 30, -14);
      boxTopG.addColorStop(0, "#EFC280"); boxTopG.addColorStop(1, "#D2A262");
      ctx.fillStyle = boxTopG;
      ctx.beginPath();
      ctx.moveTo(-29, -16);
      ctx.quadraticCurveTo(-26, -21, -22, -23.5);
      ctx.quadraticCurveTo(2, -24.5, 25, -23.5);
      ctx.quadraticCurveTo(29, -21, 31, -16);
      ctx.closePath(); ctx.fill();

      // Thân thùng carton bo phồng mềm (Clipped vân sóng bìa carton + băng dính giấy mờ!)
      const boxFrontG = ctx.createLinearGradient(-29, -16, 31, 10);
      boxFrontG.addColorStop(0, "#CC9858"); boxFrontG.addColorStop(0.52, "#A8743E"); boxFrontG.addColorStop(1, "#724A24");
      traceHPuffyBox(-29, -16, 60, 26.5, 0.06);
      ctx.fillStyle = boxFrontG; ctx.fill();
      ctx.save();
      traceHPuffyBox(-29, -16, 60, 26.5, 0.06);
      ctx.clip();
      applyCkTexPat(hTex.pat, -30, -17, 62, 28, 0.22);
      ctx.strokeStyle = "rgba(74, 42, 20, 0.16)"; ctx.lineWidth = 0.7;
      for (let cy0 = -12; cy0 < 10; cy0 += 4.2) {
        ctx.beginPath(); ctx.moveTo(-30, cy0); ctx.lineTo(32, cy0); ctx.stroke();
      }
      ctx.fillStyle = "rgba(244, 220, 172, 0.44)";
      ctx.fillRect(-4.6, -17, 9.2, 28);
      ctx.strokeStyle = "rgba(74, 42, 20, 0.34)"; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(-29, -10.8); ctx.quadraticCurveTo(1, -9.8, 31, -10.8); ctx.stroke();
      ctx.restore();
      traceHPuffyBox(-29, -16, 60, 26.5, 0.06);
      ctx.strokeStyle = holdWarmD; ctx.lineWidth = 0.9; ctx.stroke();

      // Sách ôn thi Nhổ Cỏ Cấp 5 (bìa xanh lá) & Sổ tay chép lời hát đặt gọn sát chân phải thùng carton!
      ctx.save();
      ctx.translate(28, 7.5);
      ctx.fillStyle = "#72BE6A"; ctx.strokeStyle = holdNight; ctx.lineWidth = 0.75;
      traceHPuffyBox(-8.5, -1.5, 17, 5.2, 0.14); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#FFFDF6"; ctx.fillRect(-6.8, 0.4, 13.5, 1.6);
      ctx.fillStyle = "#76C4F4";
      traceHPuffyBox(-7.2, -6.2, 14.5, 4.8, 0.14); ctx.fill(); ctx.stroke();
      ctx.restore();

      // (a) TÔ MÌ CHARIMERA NÓNG HỔI (チャリメラ — Tập 35! Tô sứ trắng viền đỏ cổ điển + trứng + chả cá Naruto + đũa!)
      ctx.save();
      ctx.translate(4, -21);
      ctx.fillStyle = "rgba(74, 38, 18, 0.40)";
      ctx.beginPath(); ctx.ellipse(0, 2.2, 14.4, 3.8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#F4BE52";
      ctx.beginPath(); ctx.ellipse(0, -8.0, 12.6, 4.0, 0, 0, Math.PI * 2); ctx.fill();
      // Lát chả cá Naruto xoáy hồng + nửa trứng lòng đào + hành lá xanh
      ctx.fillStyle = "#FFFDF8";
      ctx.beginPath(); ctx.ellipse(-4.6, -8.4, 3.6, 2.1, -0.1, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#F28CA4"; ctx.lineWidth = 0.75;
      ctx.beginPath(); ctx.arc(-4.6, -8.4, 1.5, 0, Math.PI * 1.6); ctx.stroke();
      ctx.fillStyle = "#FFF8DC";
      ctx.beginPath(); ctx.ellipse(4.6, -8.2, 3.4, 1.9, 0.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#F49A28"; ctx.beginPath(); ctx.arc(4.9, -8.2, 1.3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#5EC268";
      ctx.beginPath(); ctx.arc(0, -7.6, 1.15, 0, Math.PI * 2); ctx.arc(-1.2, -9.2, 0.95, 0, Math.PI * 2); ctx.fill();
      // Thân tô sứ trắng viền đỏ cổ điển bo mềm
      const cBowlG = ctx.createLinearGradient(-13.5, -8, 13.5, 2.5);
      cBowlG.addColorStop(0, "#FFFDF6"); cBowlG.addColorStop(0.58, "#ECE2D2"); cBowlG.addColorStop(1, "#BAA894");
      ctx.fillStyle = cBowlG;
      ctx.beginPath();
      ctx.moveTo(-13.6, -8.0); ctx.bezierCurveTo(-12.6, 0.6, -6.8, 2.5, 0, 2.5);
      ctx.bezierCurveTo(6.8, 2.5, 12.6, 0.6, 13.6, -8.0); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#D84238"; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(-12.8, -5.6); ctx.quadraticCurveTo(0, -4.6, 12.8, -5.6); ctx.stroke();
      ctx.strokeStyle = "#D8A662"; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(-15.5, -9.4); ctx.lineTo(14.5, -7.4); ctx.stroke();
      ctx.restore();

      // (b) CHIẾC MÁY ẢNH HACHIWARE TÍCH CÓP MUA ĐƯỢC (Canon Tập 114!) bo mềm bên trái bàn carton
      ctx.save();
      ctx.translate(-18, -19);
      ctx.fillStyle = "rgba(64, 34, 16, 0.42)";
      ctx.beginPath(); ctx.ellipse(0, 2.2, 8.6, 2.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#E0E8F2"; ctx.strokeStyle = holdNight; ctx.lineWidth = 0.85;
      traceHPuffyBox(-7.4, -6.6, 14.8, 9.0, 0.12); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#364860";
      traceHPuffyBox(-7.2, -3.4, 14.4, 4.4, 0.06); ctx.fill();
      ctx.fillStyle = "#1E2C42"; ctx.beginPath(); ctx.arc(0, -1.6, 3.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#76C6F8"; ctx.beginPath(); ctx.arc(-0.6, -2.0, 1.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#FFFFFF"; ctx.beginPath(); ctx.arc(-1.1, -2.6, 0.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#BCCADE";
      traceHPuffyBox(-3.2, -8.4, 6.4, 2.0, 0.14); ctx.fill();
      ctx.restore();

      // (c) Chậu mầm hoa nhỏ trang trí trên góc phải bàn carton (nét chăm chút ấm áp của Hachiware!)
      ctx.save();
      ctx.translate(22, -19.5);
      ctx.fillStyle = "#D47A52"; ctx.strokeStyle = holdWarmSoft; ctx.lineWidth = 0.7;
      traceHPuffyBox(-3.6, -3.8, 7.2, 5.4, 0.14); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "#62B86A"; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(0, -3.8); ctx.quadraticCurveTo(0.8, -7.2, 0, -9.8); ctx.stroke();
      ctx.fillStyle = "#88DA82";
      ctx.beginPath(); ctx.ellipse(-2.8, -8.2, 2.8, 1.5, -0.45, 0, Math.PI * 2); ctx.ellipse(2.8, -8.4, 2.8, 1.5, 0.45, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.restore();

      // =====================================================================
      // LỚP 4B (RÌA CỬA HANG BÊN PHẢI — PHÉP MÀU ĐÊM): ĐÈN LỒNG MINI · DẢI RUY-BĂNG XANH (Tập 137–139) · NẤM PHÁT SÁNG SINH HỌC!
      // =====================================================================
      // 1. Móc dây treo Đèn lồng giấy mini xanh-vàng trên mỏm đá phải cửa hang (Đèn lồng đung đưa 60fps mượt trong merch.js!)
      ctx.save();
      ctx.translate(hLanternRX, hLanternRY);
      ctx.scale(unit * 0.88, unit * 0.88);
      ctx.strokeStyle = "#3E5B84"; ctx.lineWidth = 1.15;
      ctx.beginPath(); ctx.moveTo(0, -15); ctx.lineTo(0, -5); ctx.stroke();
      ctx.fillStyle = "#6C8CB8"; ctx.beginPath(); ctx.arc(0, -5, 1.25, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // 2. Dải Ruy-băng Xanh da trời thắt nơ mềm (quà Hachiware tặng Chiikawa — Tập 137–139!) buộc trên cành nhánh rìa phải cửa hang
      ctx.save();
      ctx.translate(hRibbonX, hRibbonY);
      ctx.scale(unit * 1.04, unit * 1.04);
      ctx.strokeStyle = "#2B4466"; ctx.lineWidth = 2.0;
      ctx.beginPath(); ctx.moveTo(34, -8); ctx.quadraticCurveTo(14, -4, -6, 4); ctx.stroke();
      ctx.strokeStyle = "rgba(164, 218, 255, 0.36)"; ctx.lineWidth = 0.75;
      ctx.beginPath(); ctx.moveTo(32, -8.5); ctx.quadraticCurveTo(14, -4.5, -5, 3.2); ctx.stroke();
      ctx.save(); ctx.globalCompositeOperation = "screen";
      const rGlow = ctx.createRadialGradient(0, 1, 1, 0, 1, 17);
      rGlow.addColorStop(0, "rgba(138, 214, 255, 0.48)"); rGlow.addColorStop(1, "rgba(138, 214, 255, 0)");
      ctx.fillStyle = rGlow; ctx.beginPath(); ctx.arc(0, 1, 17, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.fillStyle = "#7CCCF8"; ctx.strokeStyle = "#26527E"; ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.bezierCurveTo(-7.2, -5.8, -10.5, 1.6, -2, 2.4); ctx.closePath();
      ctx.moveTo(0, 0); ctx.bezierCurveTo(7.2, -5.8, 10.5, 1.6, 2, 2.4); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "#9CE0FF"; ctx.lineWidth = 1.75;
      ctx.beginPath();
      ctx.moveTo(-1, 2); ctx.quadraticCurveTo(-5, 9, -8.2, 15.5);
      ctx.moveTo(1, 2);  ctx.quadraticCurveTo(3, 10, 6.2, 16.2);
      ctx.stroke();
      ctx.fillStyle = "#DFF6FF"; ctx.beginPath(); ctx.arc(0, 0.8, 1.9, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // 3. Cụm nấm phát sáng sinh học 3 màu bo phồng mềm mọc trên mỏm đá rìa phải cửa hang
      ctx.save();
      ctx.translate(hShroomX, hShroomY);
      ctx.scale(unit * 1.04, unit * 1.04);
      [[-12, 3, 0.86, "#8CF5CE", "140,245,206"], [0, 0, 1.14, "#8ED6FF", "142,214,255"], [12, 5, 0.74, "#C8B2FF", "200,178,255"]].forEach(([ox, oy, sc0, col, rgb]) => {
        ctx.save(); ctx.translate(ox, oy); ctx.scale(sc0, sc0);
        ctx.save(); ctx.globalCompositeOperation = "screen";
        const hg = ctx.createRadialGradient(0, -7, 1, 0, -7, 22);
        hg.addColorStop(0, `rgba(${rgb}, 0.80)`); hg.addColorStop(0.5, `rgba(${rgb}, 0.25)`); hg.addColorStop(1, `rgba(${rgb}, 0)`);
        ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(0, -7, 22, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        ctx.fillStyle = "#DFF9F0";
        traceHPuffyBox(-2.3, -6.2, 4.6, 8.4, 0.16); ctx.fill();
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.arc(0, -5.6, 8.4, Math.PI, 0); ctx.quadraticCurveTo(0, -4.0, -8.4, -5.6); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = "rgba(255, 255, 255, 0.76)"; ctx.lineWidth = 0.85;
        ctx.beginPath(); ctx.moveTo(-6.0, -5.1); ctx.quadraticCurveTo(0, -4.0, 6.0, -5.1); ctx.stroke();
        ctx.fillStyle = "#FFFFFF"; ctx.beginPath(); ctx.arc(-2.8, -9.2, 1.3, 0, Math.PI * 2); ctx.arc(2.4, -10.0, 1.0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      });
      ctx.restore();

      // =====================================================================
      // LỚP 5: TIỀN CẢNH LIỀN MẠCH (0 CẮT fy!) — ĐỆM XANH BO PHỒNG & BÁNH QUY CHIA ĐÔI (trái) · HỒ ĐÊM SAO BĂNG TO TRONG VẮT (giữa) · LỌ KONPEITO (phải)!
      // =====================================================================
      // 5A. Góc Sàn Trái: Tấm đệm ngủ xanh pastel bo phồng + gối tròn nhỏ + đĩa bánh quy chia đôi!
      ctx.save();
      ctx.translate(hMatX, fy + fh * 0.54);
      ctx.scale(hMatSc, hMatSc);
      drawCaveShadow3(0, 5.5, 25, 5.4, 6);
      const matG = ctx.createLinearGradient(-23, -6, 23, 6);
      matG.addColorStop(0, "#94DCFF"); matG.addColorStop(0.55, "#62B4E8"); matG.addColorStop(1, "#3C82B8");
      ctx.fillStyle = matG; ctx.strokeStyle = holdNight; ctx.lineWidth = 0.85;
      traceHPuffyBox(-22.5, -5.8, 45, 11.6, 0.16); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255,0.44)"; ctx.lineWidth = 0.85;
      ctx.beginPath(); ctx.moveTo(-15, -2.4); ctx.quadraticCurveTo(0, -3.2, 15, -2.4); ctx.stroke();
      // Gối tròn nhỏ trắng-kem góc trái đệm
      ctx.fillStyle = "#FFF8EC"; ctx.strokeStyle = holdNight; ctx.lineWidth = 0.7;
      traceHPuffyBox(-19.5, -8.2, 12.5, 5.8, 0.22); ctx.fill(); ctx.stroke();
      // Đĩa bánh quy chia đôi bên góc phải đệm (Hachiware luôn chia phần cho Chiikawa!)
      ctx.fillStyle = "#FFFDF6";
      ctx.beginPath(); ctx.ellipse(15.5, 3.2, 5.8, 2.4, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#E4A858";
      ctx.beginPath(); ctx.arc(14.0, 2.4, 2.0, 0, Math.PI * 2); ctx.arc(17.2, 2.6, 1.8, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // 5B. HỒ ĐÊM SAO BĂNG MỞ RỘNG TRONG VẮT (4 MỐC CHÀM-NGỌC · 5 SỎI CHÌM ĐÁY · PHẢN CHIẾU CỰC QUANG, TRĂNG, ĐÈN HANG & VỆT SAO BĂNG · 3 LÁ SEN & HOA SEN ĐÊM PHÁT SÁNG!)
      const traceNightLake = () => {
        ctx.beginPath();
        ctx.moveTo(hLakeX - hLakeRx, hLakeY + hLakeRy * 0.04);
        ctx.bezierCurveTo(
          hLakeX - hLakeRx * 0.96, hLakeY - hLakeRy * 0.98,
          hLakeX - hLakeRx * 0.26, hLakeY - hLakeRy * 1.12,
          hLakeX + hLakeRx * 0.16, hLakeY - hLakeRy * 0.96
        );
        ctx.bezierCurveTo(
          hLakeX + hLakeRx * 0.64, hLakeY - hLakeRy * 1.14,
          hLakeX + hLakeRx * 1.04, hLakeY - hLakeRy * 0.46,
          hLakeX + hLakeRx * 0.98, hLakeY + hLakeRy * 0.18
        );
        ctx.bezierCurveTo(
          hLakeX + hLakeRx * 0.92, hLakeY + hLakeRy * 0.96,
          hLakeX + hLakeRx * 0.18, hLakeY + hLakeRy * 1.08,
          hLakeX - hLakeRx * 0.34, hLakeY + hLakeRy * 0.96
        );
        ctx.bezierCurveTo(
          hLakeX - hLakeRx * 0.88, hLakeY + hLakeRy * 0.98,
          hLakeX - hLakeRx * 1.04, hLakeY + hLakeRy * 0.48,
          hLakeX - hLakeRx, hLakeY + hLakeRy * 0.04
        );
        ctx.closePath();
      };

      // Chụp toàn cảnh phía trên (Bầu trời Cực Quang, Ngân Hà, Trăng lưỡi liềm, Làng nhà vòm sáng đèn, Vòm hang đá & Bóng đèn vàng) làm PHẢN CHIẾU THẬT CẮT LÁT SÓNG!
      const hPudTopY = hLakeY - hLakeRy * 1.12;
      const hPudBotY = hLakeY + hLakeRy * 1.10;
      const hPudH = Math.max(18, hPudBotY - hPudTopY);
      const hSnapH_px = Math.max(4, Math.round(Math.min(h, Math.max(40, fy + 2)) * bgDpr));
      const hRefC = document.createElement("canvas");
      hRefC.width = c.width;
      hRefC.height = hSnapH_px;
      const hrctx = hRefC.getContext("2d");
      hrctx.translate(0, hSnapH_px);
      hrctx.scale(1, -1);
      hrctx.drawImage(c, 0, 0, c.width, hSnapH_px, 0, 0, c.width, hSnapH_px);

      // Viền bờ rêu đêm lõm tự nhiên quanh mặt hồ (KHÔNG kẻ viền sáng cứng giả tạo!)
      ctx.save();
      traceNightLake();
      ctx.strokeStyle = "rgba(5, 14, 30, 0.72)";
      ctx.lineWidth = 4.6;
      ctx.stroke();
      ctx.strokeStyle = "rgba(98, 166, 218, 0.24)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.clip();
      // (1) Gradient mặt hồ đêm 4 mốc trong sâu: chàm đêm thẳm -> xanh dương sâu -> xanh lam ánh trăng -> ngọc lam nông
      const lkG = ctx.createLinearGradient(hLakeX, hLakeY - hLakeRy, hLakeX, hLakeY + hLakeRy);
      lkG.addColorStop(0, "#071530");
      lkG.addColorStop(0.32, "#102C5C");
      lkG.addColorStop(0.68, "#1B4682");
      lkG.addColorStop(1, "#265E96");
      ctx.fillStyle = lkG;
      ctx.fillRect(hLakeX - hLakeRx * 1.25, hLakeY - hLakeRy * 1.25, hLakeRx * 2.5, hLakeRy * 2.5);

      // Mép nước nông ánh ngọc cực quang dịu
      const hShallowG = ctx.createRadialGradient(hLakeX, hLakeY - hLakeRy * 0.05, hLakeRx * 0.32, hLakeX, hLakeY, hLakeRx * 1.06);
      hShallowG.addColorStop(0, "rgba(72, 206, 204, 0)");
      hShallowG.addColorStop(0.72, "rgba(74, 198, 210, 0.16)");
      hShallowG.addColorStop(1, "rgba(94, 224, 212, 0.32)");
      ctx.fillStyle = hShallowG;
      ctx.fillRect(hLakeX - hLakeRx * 1.25, hLakeY - hLakeRy * 1.25, hLakeRx * 2.5, hLakeRy * 2.5);

      // 5 viên sỏi bóng đêm chìm dưới đáy nước nông
      [
        [hLakeX - hLakeRx * 0.60, hLakeY + hLakeRy * 0.42, 6.2 * unit, 2.7 * unit, -0.18],
        [hLakeX - hLakeRx * 0.40, hLakeY + hLakeRy * 0.66, 4.4 * unit, 2.0 * unit, 0.22],
        [hLakeX + hLakeRx * 0.56, hLakeY + hLakeRy * 0.50, 5.8 * unit, 2.5 * unit, 0.14],
        [hLakeX + hLakeRx * 0.32, hLakeY + hLakeRy * 0.68, 3.8 * unit, 1.7 * unit, -0.12],
        [hLakeX + hLakeRx * 0.64, hLakeY - hLakeRy * 0.22, 4.5 * unit, 2.0 * unit, 0.28],
      ].forEach(([sx0, sy0, rx0, ry0, rot]) => {
        ctx.save(); ctx.translate(sx0, sy0); ctx.rotate(rot);
        ctx.fillStyle = "rgba(4, 12, 28, 0.42)";
        ctx.beginPath(); ctx.ellipse(0, 0.8, rx0 * 1.05, ry0, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "rgba(84, 148, 202, 0.36)";
        ctx.beginPath(); ctx.ellipse(0, 0, rx0, ry0, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      });

      // Bóng bờ đá lõm phía trên đổ xuống mép nước hồ đêm
      const hBankDepthG = ctx.createLinearGradient(0, hLakeY - hLakeRy * 1.12, 0, hLakeY - hLakeRy * 0.16);
      hBankDepthG.addColorStop(0, "rgba(4, 10, 24, 0.66)");
      hBankDepthG.addColorStop(0.55, "rgba(8, 18, 40, 0.24)");
      hBankDepthG.addColorStop(1, "rgba(8, 18, 40, 0)");
      ctx.fillStyle = hBankDepthG;
      ctx.fillRect(hLakeX - hLakeRx * 1.2, hLakeY - hLakeRy * 1.2, hLakeRx * 2.4, hLakeRy * 1.12);

      // (2) PHẢN CHIẾU THẬT CẮT LÁT THEO SÓNG 1.5px (Wave-Displaced Real Reflection): Cực quang, Trăng lưỡi liềm, Làng nhà vòm & Đèn hang in bóng thật!
      const hStrip = 1.5;
      const hScaleR = (fy * 0.74) / Math.max(24, hPudH);
      for (let dy = 0; dy < hPudH; dy += hStrip) {
        const tF = dy / hPudH;
        const srcY_px = Math.min(hSnapH_px - 2, Math.max(0, dy * hScaleR * bgDpr));
        const srcH_px = Math.max(1, Math.min(hSnapH_px - srcY_px, hStrip * hScaleR * bgDpr));
        const waveShift = Math.sin(dy * 0.56 + 0.3) * (1.2 + tF * 4.0) + Math.cos(dy * 1.48) * (0.48 + tF * 1.3);
        ctx.globalAlpha = 0.72 - tF * 0.24;
        ctx.drawImage(hRefC, 0, srcY_px, c.width, srcH_px, waveShift - 6, hPudTopY + dy, w + 12, hStrip + 0.6);
      }
      ctx.globalAlpha = 1;
      if (typeof releaseCanvas === "function") releaseCanvas(hRefC);

      // (3) 12 cặp gợn sóng nổi khối 3D (bụng sóng chàm đêm sâu ngay dưới đỉnh sóng ánh trăng & cực quang!)
      for (let ri = 0; ri < 12; ri++) {
        const tR = (ri + 0.35) / 12;
        const ry0 = hLakeY - hLakeRy * 0.74 + tR * (hLakeRy * 1.50);
        const rw0 = (6.8 + tR * 15.8) * unit;
        const rxOff = Math.sin(ri * 2.45) * hLakeRx * 0.54;
        const sag = ri % 2 === 0 ? 0.9 : -0.9;
        ctx.strokeStyle = "rgba(4, 12, 28, 0.42)";
        ctx.lineWidth = (0.88 + tR * 0.44) * unit;
        ctx.beginPath();
        ctx.moveTo(hLakeX + rxOff - rw0 * 0.5, ry0 + 0.95);
        ctx.quadraticCurveTo(hLakeX + rxOff, ry0 + 0.95 + sag, hLakeX + rxOff + rw0 * 0.5, ry0 + 0.95);
        ctx.stroke();

        ctx.strokeStyle = ri % 3 === 0 ? "rgba(255,248,202,0.78)" : ri % 3 === 1 ? "rgba(136,242,226,0.58)" : "rgba(182,232,255,0.62)";
        ctx.lineWidth = (0.65 + tR * 0.42) * unit;
        ctx.beginPath();
        ctx.moveTo(hLakeX + rxOff - rw0 * 0.5, ry0);
        ctx.quadraticCurveTo(hLakeX + rxOff, ry0 + sag, hLakeX + rxOff + rw0 * 0.5, ry0);
        ctx.stroke();
      }

      // (4) 3 LÁ SEN ĐÊM ÁNH NGỌC + 1 BÔNG HOA SEN TRĂNG PHÁT SÁNG DỊU NỔI TRÊN MẶT HỒ!
      const drawNightLilyPad = (lx, ly, rx0, ry0, notchAng) => {
        ctx.save(); ctx.translate(lx, ly);
        ctx.fillStyle = "rgba(4, 14, 30, 0.48)";
        ctx.beginPath(); ctx.ellipse(0, 1.8, rx0 * 1.02, ry0 * 1.02, 0, 0, Math.PI * 2); ctx.fill();
        const lg = ctx.createLinearGradient(-rx0, -ry0, rx0, ry0);
        lg.addColorStop(0, "#123850"); lg.addColorStop(0.55, "#1E5C72"); lg.addColorStop(1, "#3A8EA0");
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.ellipse(0, 0, rx0, ry0, 0, notchAng + 0.24, notchAng + Math.PI * 2 - 0.24);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = "rgba(154, 242, 234, 0.36)"; ctx.lineWidth = 0.65;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-rx0 * 0.55, -ry0 * 0.3); ctx.moveTo(0, 0); ctx.lineTo(rx0 * 0.5, ry0 * 0.35); ctx.stroke();
        ctx.restore();
      };
      const nlp1X = hLakeX + hLakeRx * 0.58, nlp1Y = hLakeY - hLakeRy * 0.14;
      const nlp2X = hLakeX + hLakeRx * 0.42, nlp2Y = hLakeY - hLakeRy * 0.42;
      const nlp3X = hLakeX - hLakeRx * 0.60, nlp3Y = hLakeY + hLakeRy * 0.24;
      drawNightLilyPad(nlp1X, nlp1Y, 9.0 * unit, 4.2 * unit, 2.65);
      drawNightLilyPad(nlp2X, nlp2Y, 6.2 * unit, 2.9 * unit, 0.55);
      drawNightLilyPad(nlp3X, nlp3Y, 8.2 * unit, 3.8 * unit, 0.42);
      // Bông hoa sen đêm trắng-lam phát sáng dịu trên lá sen phải
      ctx.save(); ctx.translate(nlp1X - 1.2 * unit, nlp1Y - 1.2 * unit);
      const lotGlow = ctx.createRadialGradient(0, 0, 0.5, 0, 0, 9.5 * unit);
      lotGlow.addColorStop(0, "rgba(218, 248, 255, 0.64)"); lotGlow.addColorStop(1, "rgba(116, 212, 252, 0)");
      ctx.fillStyle = lotGlow; ctx.beginPath(); ctx.arc(0, 0, 9.5 * unit, 0, Math.PI * 2); ctx.fill();
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2 - 0.2;
        ctx.fillStyle = p % 2 === 0 ? "#F2FAFF" : "#AEE4FF";
        ctx.beginPath(); ctx.ellipse(Math.cos(a) * 2.5 * unit, Math.sin(a) * 1.5 * unit, 2.3 * unit, 1.25 * unit, a, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = "#FFF4A6"; ctx.beginPath(); ctx.arc(0, 0, 1.3 * unit, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.restore();

      // Sỏi đêm ánh trăng & cụm cỏ rêu ôm sát bờ Hồ Đêm (hòa 100% vào sàn hang!)
      drawPebbleStone(hLakeX - hLakeRx * 0.84, hLakeY - hLakeRy * 0.46, 4.6 * unit, 2.2 * unit, -0.20, "#1D3254", "rgba(154,214,255,0.28)", "#365682");
      drawPebbleStone(hLakeX + hLakeRx * 0.84, hLakeY + hLakeRy * 0.48, 4.4 * unit, 2.1 * unit, 0.18, "#1A2E4E", "rgba(154,214,255,0.28)", "#365682");
      drawGrassTuft(hLakeX - hLakeRx * 0.92, hLakeY + hLakeRy * 0.40, 0.78 * unit, "#285872");
      drawGrassTuft(hLakeX + hLakeRx * 0.92, hLakeY - hLakeRy * 0.32, 0.74 * unit, "#2D647E");

      // 5C. Góc Sàn Phải (né gọn Momonga!): Lọ kẹo sao Konpeito phát sáng ấm đặt bên sỏi rêu đêm
      drawPebbleStone(hJarX - 9 * unit, hJarY + 2 * unit, 5.6 * unit, 2.5 * unit, -0.1, "#1D3254", "rgba(154,214,255,0.28)", "#365682");
      drawKonpeitoJar(hJarX, hJarY, hJarSc);

            // =====================================================================
      // LỚP 6: CHÙM ÁNH TRĂNG FEATHER 4 CẠNH RỌI QUA KHẨU ĐỘ HANG + VÂN GIẤY MÀU NƯỚC HẬU KỲ
      // =====================================================================
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(leftInnerX, fy + 4);
      ctx.bezierCurveTo(leftInnerX - 8 * unit, fy * 0.62, leftInnerX - 4 * unit, fy * 0.24, cx - hCaveOpenHW * 0.44, archTopY + 6 * unit);
      ctx.bezierCurveTo(cx - hCaveOpenHW * 0.10, archTopY - 4 * unit, cx + hCaveOpenHW * 0.28, archTopY - 2 * unit, cx + hCaveOpenHW * 0.60, archTopY + 12 * unit);
      ctx.bezierCurveTo(rightInnerX + 4 * unit, fy * 0.28, rightInnerX + 8 * unit, fy * 0.64, rightInnerX, fy + 4);
      ctx.closePath();
      ctx.clip();
      drawCkCoordinatedLight({
        sunX: hMoonX, sunY: hMoonY,
        coreRgb: "228,246,255", haloRgb: "118,188,248", beamRgb: "184,230,255",
        beamAlpha: 0.20, rays: [-0.36, -0.16, 0.04, 0.20], topGlowAlpha: 0.14,
      });
      ctx.restore();

      if (typeof releaseCanvas === "function") releaseCanvas(hTex.tile);
      applyCkWatercolorGrain(0x48414399, 0.044, [-2, 0, 6]);
    } else if (isCkSand) {
      // =====================================================================
      // 2. USAGI (sand) v199 ULTRA — ĐỢT 1 CHIIKAWA ULTRA MATTE PAINTING (PHỐ CHỢ HOÀNG HÔN GHIBLI)
      //    • FIX DỨT ĐIỂM DÃN PHÈ CỬA TIỆM: Bỏ sạch leftWallReach/rightReach kéo bệt tường!
      //      - Quán Mì Rou (郎) đóng khung chuẩn kiến trúc Nhật (-46..+44) đủ 2 cột hồi, mái ngói Kawara khớp 100%, cửa Shoji sáng ấm, 2 ghế đẩu gỗ & Bát Mì Rou khổng lồ!
      //      - Quầy Ăn Vặt & Kho Báu Usagi đóng khung chuẩn (-42..+42) đủ 2 cột hồi + thanh giằng, bảng gỗ "ヤハ!", Pudding Caramel, Xúc xích bạch tuộc, Nồi cơm EEEE, Rương vàng & Gậy Tập 55!
      //      - Trên màn PC rộng: Khoảng trống 2 bên rìa được lấp bằng Nhà Phố Cổ Machiya kế bên (cửa lưới Kōshi sáng đèn ấm, mái ngói dốc, cây phong đỏ & ngân hạnh vàng, cột đèn gỗ cổ)!
      //    • PHẢN CHIẾU NƯỚC THẬT CẮT LÁT THEO SÓNG (`Wave-Displaced Real Reflection`): Hồ Mưa Chiều chụp thật toàn cảnh phía trên (Mặt trời, Torii, Mây, Dây đèn, 2 Quán) lật Y uốn sóng 1.5px!
      //    • Vân đá & gỗ màu nước procedural PRNG 128×128 + Chim chiều 6-frame & 2 đèn lồng góc hiên đung đưa 60fps ở merch.js!
      // =====================================================================
      const UM = getChiikawaSceneMetrics(w, h);
      const {
        unit, spread, uSunX, uSunY,
        uRouX, uRouY, uRouSc,
        uFeastX, uFeastY, uFeastSc,
        uRockX, uRockY, uRockSc, uDngX, uDngSc,
        uPuddleX, uPuddleY, uPuddleRx, uPuddleRy,
      } = UM;

      const uRand = makeCkPrng(0x55534147);
      const uTex = createCkTexTile(0x55534199, [8, 3, -5], "rgba(68, 32, 20, 0.28)", 20);
      const holdWarm = "rgba(88, 42, 24, 0.46)";
      const holdSoft = "rgba(116, 62, 36, 0.28)";

      const strokeUsagiLightWrap = (traceFn, bloomW, crispW, bloomCol = "rgba(255,236,162,0.32)", crispCol = "rgba(255,252,226,0.90)") => {
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        ctx.lineCap = "round"; ctx.lineJoin = "round";
        traceFn();
        ctx.strokeStyle = bloomCol; ctx.lineWidth = bloomW; ctx.stroke();
        ctx.strokeStyle = crispCol; ctx.lineWidth = crispW; ctx.stroke();
        ctx.restore();
      };

      const traceUPuffyBox = (x, y, bw, bh, bulge = 0.07) => {
        const bx = bw * bulge;
        const by = bh * bulge;
        const r = Math.min(bw, bh) * 0.20;
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.quadraticCurveTo(x + bw * 0.5, y - by, x + bw - r, y);
        ctx.quadraticCurveTo(x + bw + bx * 0.35, y, x + bw, y + r);
        ctx.quadraticCurveTo(x + bw + bx, y + bh * 0.5, x + bw, y + bh - r);
        ctx.quadraticCurveTo(x + bw + bx * 0.35, y + bh, x + bw - r, y + bh);
        ctx.quadraticCurveTo(x + bw * 0.5, y + bh + by, x + r, y + bh);
        ctx.quadraticCurveTo(x - bx * 0.35, y + bh, x, y + bh - r);
        ctx.quadraticCurveTo(x - bx, y + bh * 0.5, x, y + r);
        ctx.quadraticCurveTo(x - bx * 0.35, y, x + r, y);
        ctx.closePath();
      };

      const drawSunsetShadow3 = (sx, sy, rxB, ryB, dxCast = 0, dyCast = 6) => {
        ctx.save();
        ctx.translate(sx + dxCast, sy + dyCast);
        const cG = ctx.createRadialGradient(0, 0, rxB * 0.14, 0, 0, rxB * 1.48);
        cG.addColorStop(0, "rgba(82, 32, 30, 0.40)");
        cG.addColorStop(0.58, "rgba(96, 40, 32, 0.16)");
        cG.addColorStop(1, "rgba(96, 40, 32, 0)");
        ctx.fillStyle = cG;
        ctx.beginPath(); ctx.ellipse(0, 0, rxB * 1.42, ryB * 1.38, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        const aoG = ctx.createRadialGradient(sx, sy, rxB * 0.10, sx, sy, rxB * 1.04);
        aoG.addColorStop(0, "rgba(54, 20, 22, 0.62)");
        aoG.addColorStop(0.62, "rgba(74, 28, 24, 0.30)");
        aoG.addColorStop(1, "rgba(74, 28, 24, 0)");
        ctx.fillStyle = aoG;
        ctx.beginPath(); ctx.ellipse(sx, sy + 0.8, rxB * 1.04, ryB * 0.68, 0, 0, Math.PI * 2); ctx.fill();
      };

      const drawUsagiMist = (mx, my, rxM, ryM, rgb, alpha) => {
        ctx.save();
        ctx.translate(mx, my);
        ctx.scale(1, ryM / Math.max(1, rxM));
        const mg = ctx.createRadialGradient(0, 0, 2, 0, 0, rxM);
        mg.addColorStop(0, `rgba(${rgb}, ${alpha.toFixed(3)})`);
        mg.addColorStop(0.55, `rgba(${rgb}, ${(alpha * 0.38).toFixed(3)})`);
        mg.addColorStop(1, `rgba(${rgb}, 0)`);
        ctx.fillStyle = mg;
        ctx.beginPath(); ctx.arc(0, 0, rxM, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      };

      // Mây ráng chiều Cumulus Offscreen + Alpha-Offset Backlit Rim Light hắt vàng mật ong từ mặt trời lặn bên dưới!
      const drawSunsetAlphaCloud = (clx, cly, sc, variant = 0, sunDir = 1, alpha = 0.92) => {
        const puffs =
          variant === 1
            ? [[-56, 12, 18], [-38, 4, 24], [-18, -7, 30], [4, -12, 28], [24, -4, 24], [44, 6, 19], [58, 12, 14], [-24, 13, 22], [2, 12, 26], [26, 13, 22]]
            : variant === 2
            ? [[-46, 11, 16], [-26, 3, 22], [-6, -8, 26], [16, -3, 22], [34, 6, 17], [48, 11, 13], [-14, 12, 20], [10, 12, 21]]
            : [[-60, 12, 18], [-42, 4, 25], [-20, -5, 29], [2, -14, 34], [24, -7, 27], [42, 3, 22], [58, 10, 16], [-30, 13, 22], [-4, 13, 27], [22, 13, 24]];
        const cw = 260, ch = 128, cx0 = 130, cy0 = 74;

        const maskC = document.createElement("canvas");
        maskC.width = cw; maskC.height = ch;
        const mctx = maskC.getContext("2d");
        mctx.translate(cx0, cy0);
        for (let i = 0; i < puffs.length; i++) {
          const [px0, py0, pr] = puffs[i];
          const pg = mctx.createRadialGradient(px0, py0, pr * 0.14, px0, py0, pr * 1.18);
          pg.addColorStop(0, "rgba(255,255,255,1)"); pg.addColorStop(0.54, "rgba(255,255,255,0.92)");
          pg.addColorStop(0.82, "rgba(255,255,255,0.42)"); pg.addColorStop(1, "rgba(255,255,255,0)");
          mctx.fillStyle = pg; mctx.beginPath(); mctx.arc(px0, py0, pr * 1.18, 0, Math.PI * 2); mctx.fill();
        }
        mctx.globalCompositeOperation = "destination-in";
        const cutG = mctx.createLinearGradient(0, -54, 0, 32);
        cutG.addColorStop(0, "rgba(0,0,0,1)"); cutG.addColorStop(0.76, "rgba(0,0,0,1)");
        cutG.addColorStop(0.92, "rgba(0,0,0,0.40)"); cutG.addColorStop(1, "rgba(0,0,0,0)");
        mctx.fillStyle = cutG; mctx.fillRect(-cx0, -cy0, cw, ch);

        const rimC = document.createElement("canvas");
        rimC.width = cw; rimC.height = ch;
        const rctx = rimC.getContext("2d");
        rctx.drawImage(maskC, 0, 0);
        rctx.globalCompositeOperation = "source-in";
        rctx.fillStyle = "rgba(255, 250, 208, 0.98)";
        rctx.fillRect(0, 0, cw, ch);
        rctx.globalCompositeOperation = "destination-out";
        rctx.drawImage(maskC, -sunDir * 3.8, -5.0);

        const bodyC = document.createElement("canvas");
        bodyC.width = cw; bodyC.height = ch;
        const bctx = bodyC.getContext("2d");
        bctx.drawImage(maskC, 0, 0);
        bctx.globalCompositeOperation = "source-in";
        const bG = bctx.createLinearGradient(0, cy0 - 44, 0, cy0 + 24);
        bG.addColorStop(0, "#A0526C");
        bG.addColorStop(0.42, "#E4865E");
        bG.addColorStop(0.80, "#FCD27E");
        bG.addColorStop(1, "#FFF6CA");
        bctx.fillStyle = bG; bctx.fillRect(0, 0, cw, ch);

        const drawW = cw * sc * 0.72, drawH = ch * sc * 0.72;
        const dx0 = clx - drawW * 0.5, dy0 = cly - drawH * 0.56;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        ctx.translate(clx + sunDir * 5 * sc, cly + 6 * sc);
        ctx.scale(1, 0.48);
        const hg = ctx.createRadialGradient(0, 0, 6 * sc, 0, 0, 74 * sc);
        hg.addColorStop(0, "rgba(255,222,124,0.48)"); hg.addColorStop(0.55, "rgba(255,172,78,0.16)"); hg.addColorStop(1, "rgba(255,172,78,0)");
        ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(0, 0, 74 * sc, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        ctx.drawImage(bodyC, dx0, dy0, drawW, drawH);
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        ctx.globalAlpha = alpha * 0.52;
        ctx.drawImage(rimC, dx0 - drawW * 0.02 + sunDir * 1.2, dy0 - drawH * 0.02 + 1.4, drawW * 1.04, drawH * 1.04);
        ctx.globalAlpha = alpha * 0.90;
        ctx.drawImage(rimC, dx0, dy0, drawW, drawH);
        ctx.restore();
        ctx.restore();

        if (typeof releaseCanvas === "function") {
          releaseCanvas(maskC); releaseCanvas(rimC); releaseCanvas(bodyC);
        }
      };

      // Đèn lồng Chōchin giấy xuyên sáng SSS 2 tầng + nan tre mảnh
      const drawChochin = (lx, ly, sc, bodyCol = "#FFE07C", edgeCol = "#E85D3E", glowRgb = "255,204,88", kanji = "") => {
        ctx.save();
        ctx.translate(lx, ly);
        ctx.scale(sc, sc);
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        const lg = ctx.createRadialGradient(0, 2, 1, 0, 2, 26);
        lg.addColorStop(0, `rgba(${glowRgb}, 0.80)`);
        lg.addColorStop(0.45, `rgba(${glowRgb}, 0.28)`);
        lg.addColorStop(1, `rgba(${glowRgb}, 0)`);
        ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(0, 2, 26, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        ctx.strokeStyle = "#4A281A"; ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.moveTo(0, -9.2); ctx.lineTo(0, -4.8); ctx.stroke();
        const bG = ctx.createRadialGradient(0, 1.5, 0.8, 0, 2, 9.0);
        bG.addColorStop(0, "#FFFDF2"); bG.addColorStop(0.48, bodyCol); bG.addColorStop(1, edgeCol);
        ctx.fillStyle = bG;
        ctx.beginPath(); ctx.ellipse(0, 2, 6.8, 8.2, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "rgba(116,44,24,0.28)"; ctx.lineWidth = 0.7;
        [-2.5, 0.4, 3.2, 5.8].forEach((ry0) => {
          ctx.beginPath(); ctx.ellipse(0, ry0, 6.3, 1.3, 0, 0, Math.PI); ctx.stroke();
        });
        if (kanji) {
          ctx.fillStyle = "rgba(74, 30, 18, 0.86)";
          ctx.font = '700 6.8px "Be Vietnam Pro", sans-serif';
          ctx.textAlign = "center";
          ctx.fillText(kanji, 0, 4.5);
        }
        ctx.fillStyle = "#3E2218";
        traceUPuffyBox(-3.6, -6.8, 7.2, 2.2, 0.16); ctx.fill();
        traceUPuffyBox(-3.2, 9.0, 6.4, 2.0, 0.16); ctx.fill();
        ctx.restore();
      };

      // Tán cây phong đỏ / ngân hạnh vàng Ghibli nhiều tầng lá sáng-tối hữu cơ
      const drawSunsetTreeCanopy = (gx0, gy0, gsc, cShadow, cMid, cLit, withTrunk = false) => {
        ctx.save(); ctx.translate(gx0, gy0); ctx.scale(gsc, gsc);
        if (withTrunk) {
          ctx.strokeStyle = "#4C281E"; ctx.lineWidth = 4.2; ctx.lineCap = "round";
          ctx.beginPath(); ctx.moveTo(0, 28); ctx.quadraticCurveTo(-2, 12, 0, -4); ctx.stroke();
          ctx.lineWidth = 2.2;
          ctx.beginPath(); ctx.moveTo(0, 4); ctx.quadraticCurveTo(-8, -2, -13, -7); ctx.moveTo(0, 2); ctx.quadraticCurveTo(8, -3, 12, -8); ctx.stroke();
        }
        [[-10.5, 1.5, 8.4], [10.0, 1.0, 8.2], [-4.5, -5.8, 10.2], [5.2, -5.2, 9.6], [0, -10.5, 9.2]].forEach(([ox, oy, rr]) => {
          ctx.fillStyle = cShadow; ctx.beginPath(); ctx.arc(ox, oy + 1.4, rr * 1.04, 0, Math.PI * 2); ctx.fill();
        });
        [[-10.2, 0.8, 7.8], [9.8, 0.4, 7.6], [-4.2, -6.2, 9.5], [4.8, -5.6, 9.0], [0, -10.8, 8.6]].forEach(([ox, oy, rr]) => {
          ctx.fillStyle = cMid; ctx.beginPath(); ctx.arc(ox, oy, rr, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = cLit; ctx.beginPath(); ctx.arc(ox + (gx0 < cx ? rr * 0.26 : -rr * 0.26), oy - rr * 0.22, rr * 0.56, 0, Math.PI * 2); ctx.fill();
        });
        ctx.restore();
      };

      // =====================================================================
      // LỚP 1: BẦU TRỜI RÁNG CHIỀU GHIBLI 6 MỐC + MẶT TRỜI LẶN + MÂY ALPHA-OFFSET (Chim chiều bay 6-frame ở merch.js!)
      // =====================================================================
      const skyG = ctx.createLinearGradient(0, 0, 0, fy * 0.90);
      skyG.addColorStop(0, "#763454");
      skyG.addColorStop(0.18, "#BA5248");
      skyG.addColorStop(0.40, "#EA8B4A");
      skyG.addColorStop(0.66, "#F9C466");
      skyG.addColorStop(0.86, "#FEE59E");
      skyG.addColorStop(1, "#FFF6D2");
      ctx.fillStyle = skyG;
      ctx.fillRect(0, 0, w, fy + 2);

      ctx.save();
      ctx.globalCompositeOperation = "screen";
      const sunHalo = ctx.createRadialGradient(uSunX, uSunY, 8, uSunX, uSunY, Math.max(w * 0.56, 250));
      sunHalo.addColorStop(0, "rgba(255,253,236,0.98)");
      sunHalo.addColorStop(0.18, "rgba(255,234,154,0.68)");
      sunHalo.addColorStop(0.46, "rgba(246,158,72,0.26)");
      sunHalo.addColorStop(1, "rgba(226,94,54,0)");
      ctx.fillStyle = sunHalo;
      ctx.fillRect(0, 0, w, fy);
      const sunDisc = ctx.createRadialGradient(uSunX, uSunY, 2, uSunX, uSunY, 34 * unit);
      sunDisc.addColorStop(0, "rgba(255,255,248,0.98)");
      sunDisc.addColorStop(0.54, "rgba(255,244,188,0.54)");
      sunDisc.addColorStop(1, "rgba(255,244,188,0)");
      ctx.fillStyle = sunDisc;
      ctx.beginPath(); ctx.arc(uSunX, uSunY, 34 * unit, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      drawCkCirrusWisps([
        [cx - spread * 0.70, fy * 0.11, Math.min(w * 0.24, 175), 6.8, -0.04, 0.86],
        [cx + spread * 0.72, fy * 0.12, Math.min(w * 0.22, 165), 6.4, 0.04, 0.84],
        [cx, fy * 0.26, Math.min(w * 0.30, 210), 8.2, 0, 0.58],
      ], "255,238,188", 0.32);

      // Toàn bộ mây dùng kỹ thuật Alpha-Offset Backlit Rim đồng bộ chuẩn Ultra!
      const uClSc = Math.min(unit * 0.96, 1.24);
      drawSunsetAlphaCloud(cx - spread * 0.78, fy * 0.21, 1.04 * uClSc, 0, 1, 0.92);
      drawSunsetAlphaCloud(cx + spread * 0.80, fy * 0.20, 1.00 * uClSc, 1, -1, 0.92);
      drawSunsetAlphaCloud(cx - spread * 0.14, fy * 0.11, 0.72 * uClSc, 2, 1, 0.80);
      if (UM.isWide) {
        drawSunsetAlphaCloud(w * 0.09, fy * 0.28, 0.86 * uClSc, 1, 1, 0.82);
        drawSunsetAlphaCloud(w * 0.91, fy * 0.27, 0.86 * uClSc, 2, -1, 0.82);
      }

      // =====================================================================
      // LỚP 3: CẢNH XA PHỐ CỔ HOÀNG HÔN (NÚI 2 TẦNG ĐA TẦN + THÁP CHÙA & MÁI PHỐ + RẶNG PHONG + ĐỀN TORII + ĐÈN ĐÁ TŌRŌ + PHỐ ĐÁ LIỀN MẠCH!)
      // =====================================================================
      const ultraMtG = ctx.createLinearGradient(0, fy * 0.38, 0, fy * 0.70);
      ultraMtG.addColorStop(0, "rgba(148, 80, 102, 0.58)");
      ultraMtG.addColorStop(0.55, "rgba(196, 118, 98, 0.44)");
      ultraMtG.addColorStop(1, "rgba(248, 194, 126, 0.14)");
      ctx.fillStyle = ultraMtG;
      ctx.beginPath();
      ctx.moveTo(0, fy);
      for (let i = 0; i <= 26; i++) {
        const u = i / 26;
        const dip = Math.exp(-Math.pow((u - 0.50) / 0.22, 2)) * (fy * 0.085);
        const py0 = fy * 0.47 + dip + ckNoise(u * 4.5, 2.1) * (fy * 0.042);
        ctx.lineTo(u * w, py0);
      }
      ctx.lineTo(w, fy); ctx.closePath(); ctx.fill();

      const farRidgeY = (px) => {
        const u = px / Math.max(1, w);
        const valley = Math.exp(-Math.pow((u - 0.50) / 0.24, 2)) * (fy * 0.085);
        return fy * 0.575 + valley + ckNoise(u * 3.8, 0.8) * (fy * 0.036);
      };
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, fy);
      for (let i = 0; i <= 30; i++) {
        const px0 = (i / 30) * w;
        ctx.lineTo(px0, farRidgeY(px0));
      }
      ctx.lineTo(w, fy); ctx.closePath();
      const farRidgeG = ctx.createLinearGradient(0, fy * 0.52, 0, fy * 0.86);
      farRidgeG.addColorStop(0, "rgba(158, 86, 72, 0.80)");
      farRidgeG.addColorStop(0.52, "rgba(202, 126, 84, 0.62)");
      farRidgeG.addColorStop(1, "rgba(246, 196, 124, 0.24)");
      ctx.fillStyle = farRidgeG;
      ctx.fill();
      ctx.clip();
      applyCkTexPat(uTex.pat, 0, fy * 0.50, w, fy * 0.40, 0.14);
      ctx.restore();

      ctx.strokeStyle = "rgba(255, 240, 178, 0.58)"; ctx.lineWidth = 1.15;
      ctx.beginPath();
      for (let i = 0; i <= 30; i++) {
        const px0 = (i / 30) * w;
        if (i === 0) ctx.moveTo(px0, farRidgeY(px0)); else ctx.lineTo(px0, farRidgeY(px0));
      }
      ctx.stroke();

      const drawFarPagoda = (px0, py0, psc) => {
        ctx.save(); ctx.translate(px0, py0); ctx.scale(psc, psc); ctx.globalAlpha = 0.78;
        ctx.fillStyle = "#8C423C"; ctx.fillRect(-0.9, -40, 1.8, 10);
        for (let t = 0; t < 3; t++) {
          const rw = 15 - t * 3.0, ry = -10 - t * 9.5;
          ctx.fillStyle = "#9C4C40"; ctx.fillRect(-rw * 0.56, ry, rw * 1.12, 8.2);
          ctx.fillStyle = "#FFE694"; ctx.fillRect(-1.8, ry + 2.2, 3.6, 3.6);
          ctx.fillStyle = "#7D3734";
          ctx.beginPath();
          ctx.moveTo(-rw, ry + 1.5); ctx.quadraticCurveTo(0, ry - 4.8, rw, ry + 1.5);
          ctx.quadraticCurveTo(0, ry - 1.2, -rw, ry + 1.5); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = "rgba(255, 232, 162, 0.62)"; ctx.lineWidth = 0.8;
          ctx.beginPath(); ctx.moveTo(-rw, ry + 1.5); ctx.quadraticCurveTo(0, ry - 4.8, rw, ry + 1.5); ctx.stroke();
        }
        ctx.restore();
      };
      const drawFarTownHouse = (hx0, hy0, hsc, flip = 1) => {
        ctx.save(); ctx.translate(hx0, hy0); ctx.scale(hsc * flip, hsc); ctx.globalAlpha = 0.82;
        ctx.strokeStyle = "rgba(255, 242, 206, 0.44)"; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(5, -16); ctx.quadraticCurveTo(10, -22, 16, -26); ctx.stroke();
        ctx.fillStyle = "#9E5644"; ctx.fillRect(-11, -12, 22, 14);
        ctx.fillStyle = "#7A3A36";
        ctx.beginPath(); ctx.moveTo(-14, -11); ctx.quadraticCurveTo(0, -21, 14, -11); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = "rgba(255, 236, 174, 0.62)"; ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.moveTo(-14, -11); ctx.quadraticCurveTo(0, -21, 14, -11); ctx.stroke();
        ctx.fillStyle = "#FFE692";
        ctx.fillRect(-6.5, -8.5, 4.2, 4.6); ctx.fillRect(2.2, -8.5, 4.2, 4.6);
        ctx.restore();
      };

      const pagX = cx + spread * 0.44;
      drawFarPagoda(pagX, farRidgeY(pagX) + 5 * unit, 0.70 * unit);
      const th1X = cx - spread * 0.42;
      drawFarTownHouse(th1X, farRidgeY(th1X) + 8 * unit, 0.76 * unit, 1);
      const th2X = cx + spread * 0.28;
      drawFarTownHouse(th2X, farRidgeY(th2X) + 9 * unit, 0.66 * unit, -1);
      if (UM.isWide) {
        const th3X = cx - spread * 0.66;
        drawFarTownHouse(th3X, farRidgeY(th3X) + 7 * unit, 0.74 * unit, 1);
        drawFarPagoda(cx - spread * 0.54, farRidgeY(cx - spread * 0.54) + 5 * unit, 0.58 * unit);
      }
      [
        [cx - spread * 0.52, 0.76, "#88342A", "#C45838", "#F8AE56"],
        [cx - spread * 0.28, 0.64, "#9A422C", "#D4703A", "#FCD66E"],
        [cx + spread * 0.24, 0.62, "#88342A", "#C45838", "#F8AE56"],
        [cx + spread * 0.54, 0.74, "#9A422C", "#D4703A", "#FCD66E"],
      ].forEach(([gx0, gsc, c0, c1, c2]) => {
        drawSunsetTreeCanopy(gx0, farRidgeY(gx0) + 11 * unit, gsc * unit, c0, c1, c2, false);
      });

      drawUsagiMist(cx, fy * 0.71, Math.max(w * 0.56, 320), fy * 0.095, "255,232,164", 0.50);

      // 3C. CỔNG TORII GỖ ĐỎ NGƯỢC SÁNG + 2 CÂY PHONG ĐỎ + 2 ĐÈN ĐÁ TŌRŌ!
      const torX = cx, torY = fy * 0.745;
      const torSc = unit * 0.74;
      drawSunsetTreeCanopy(torX - 24 * torSc, torY - 5 * torSc, 0.86 * torSc, "#7A2A24", "#B84A32", "#FBB252", false);
      drawSunsetTreeCanopy(torX + 24 * torSc, torY - 4 * torSc, 0.82 * torSc, "#8A3626", "#C85C34", "#FDD46A", false);

      ctx.save();
      ctx.translate(torX, torY);
      ctx.scale(torSc, torSc);
      ctx.globalAlpha = 0.88;
      ctx.fillStyle = "#B43E2C";
      traceUPuffyBox(-17, -25, 4.4, 29, 0.12); ctx.fill();
      traceUPuffyBox(12.6, -25, 4.4, 29, 0.12); ctx.fill();
      traceUPuffyBox(-21.5, -20.2, 43, 3.6, 0.10); ctx.fill();
      ctx.fillStyle = "#3E201C"; ctx.fillRect(-3.4, -24.2, 6.8, 5.2);
      ctx.fillStyle = "#B43E2C";
      ctx.beginPath();
      ctx.moveTo(-26.5, -27.8); ctx.quadraticCurveTo(0, -24.0, 26.5, -27.8);
      ctx.quadraticCurveTo(25.2, -24.0, 23.6, -23.0);
      ctx.quadraticCurveTo(0, -20.8, -23.6, -23.0);
      ctx.quadraticCurveTo(-25.2, -24.0, -26.5, -27.8);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#3E201C";
      ctx.beginPath();
      ctx.moveTo(-26.5, -27.8); ctx.quadraticCurveTo(0, -24.0, 26.5, -27.8);
      ctx.lineTo(25.6, -26.0); ctx.quadraticCurveTo(0, -22.5, -25.6, -26.0);
      ctx.closePath(); ctx.fill();
      strokeUsagiLightWrap(() => {
        ctx.beginPath(); ctx.moveTo(-26.5, -27.8); ctx.quadraticCurveTo(0, -24.0, 26.5, -27.8);
      }, 2.4, 1.0, "rgba(255,232,148,0.42)", "rgba(255,252,216,0.94)");

      [-23, 23].forEach((tx0) => {
        const lg = ctx.createRadialGradient(tx0, -7, 0.5, tx0, -7, 11.5);
        lg.addColorStop(0, "rgba(255,244,174,0.88)"); lg.addColorStop(1, "rgba(255,180,74,0)");
        ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(tx0, -7, 11.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#8C6E5A"; ctx.fillRect(tx0 - 2.2, -5, 4.4, 9.0);
        ctx.fillStyle = "#FFF0A8"; ctx.fillRect(tx0 - 2.4, -9.2, 4.8, 4.2);
        ctx.fillStyle = "#765848";
        ctx.beginPath(); ctx.moveTo(tx0 - 4.6, -9.0); ctx.quadraticCurveTo(tx0, -13.2, tx0 + 4.6, -9.0); ctx.closePath(); ctx.fill();
      });
      ctx.restore();

      // 3D. ĐƯỜNG PHỐ LÁT ĐÁ CỔ HOÀNG HÔN LIỀN MẠCH (fy * 0.745 -> h) + PHỦ VÂN ĐÁ PROCEDURAL!
      const alleyRoadG = ctx.createLinearGradient(0, fy * 0.74, 0, h);
      alleyRoadG.addColorStop(0, "#EAB274");
      alleyRoadG.addColorStop(0.24, "#CF8D54");
      alleyRoadG.addColorStop(0.56, "#A66A40");
      alleyRoadG.addColorStop(0.82, "#834F34");
      alleyRoadG.addColorStop(1, "#5E3826");
      ctx.fillStyle = alleyRoadG;
      ctx.fillRect(0, fy * 0.745, w, h - fy * 0.745 + 2);
      applyCkTexPat(uTex.pat, 0, fy * 0.745, w, h - fy * 0.745 + 2, 0.16);

      for (let st = 0; st < 5; st++) {
        const tf = st / 5;
        const sy = fy * 0.750 + tf * (fy * 0.085);
        const sw = (22 + tf * 22) * unit;
        ctx.fillStyle = st % 2 === 0 ? "rgba(255, 224, 158, 0.44)" : "rgba(176, 114, 68, 0.36)";
        ctx.fillRect(cx - sw, sy, sw * 2, (2.2 + tf * 1.4) * unit);
        ctx.strokeStyle = "rgba(104, 56, 34, 0.36)"; ctx.lineWidth = 0.75;
        ctx.beginPath(); ctx.moveTo(cx - sw, sy + (2.2 + tf * 1.4) * unit); ctx.lineTo(cx + sw, sy + (2.2 + tf * 1.4) * unit); ctx.stroke();
      }

      const cobbleRows = 6;
      const cobbleStartY = fy * 0.815;
      const cobbleSpanH = h - cobbleStartY;
      for (let row = 0; row < cobbleRows; row++) {
        const t0 = Math.pow(row / cobbleRows, 1.28);
        const t1 = Math.pow((row + 1) / cobbleRows, 1.28);
        const y0 = cobbleStartY + t0 * cobbleSpanH;
        const sh0 = Math.max(4.5, (t1 - t0) * cobbleSpanH - 2.2);
        const stepX = 19 + t0 * 32;
        const alphaR = 0.16 + t0 * 0.24;
        for (let sx = -14 + (row % 2) * (stepX * 0.48); sx < w + 24; sx += stepX) {
          const sw0 = stepX - 4.2 + (uRand() * 4 - 2);
          ctx.fillStyle = (row + Math.floor(sx)) % 2 === 0
            ? `rgba(192, 132, 82, ${alphaR.toFixed(2)})`
            : `rgba(148, 92, 58, ${alphaR.toFixed(2)})`;
          ctx.strokeStyle = `rgba(74, 38, 24, ${(0.18 + t0 * 0.24).toFixed(2)})`;
          ctx.lineWidth = 0.65 + t0 * 0.35;
          traceUPuffyBox(sx, y0, sw0, sh0, 0.06); ctx.fill(); ctx.stroke();
          ctx.strokeStyle = `rgba(255, 224, 156, ${(0.14 + t0 * 0.14).toFixed(2)})`;
          ctx.lineWidth = 0.65;
          ctx.beginPath(); ctx.moveTo(sx + 3.5, y0 + 1.1); ctx.lineTo(sx + sw0 - 3.5, y0 + 1.1); ctx.stroke();
        }
      }

      ctx.save();
      ctx.globalCompositeOperation = "screen";
      const sunPathG = ctx.createLinearGradient(cx, fy * 0.745, cx, h);
      sunPathG.addColorStop(0, "rgba(255,250,208,0.58)");
      sunPathG.addColorStop(0.55, "rgba(255,218,128,0.28)");
      sunPathG.addColorStop(1, "rgba(255,196,98,0.10)");
      ctx.fillStyle = sunPathG;
      ctx.beginPath();
      ctx.moveTo(cx - 22 * unit, fy * 0.745); ctx.lineTo(cx + 22 * unit, fy * 0.745);
      ctx.lineTo(cx + uPuddleRx * 1.15, h + 2); ctx.lineTo(cx - uPuddleRx * 1.15, h + 2);
      ctx.closePath(); ctx.fill();
      ctx.restore();

      // Dây đèn lồng lễ hội mắc võng 2 tầng (tầng xa nhỏ & tầng gần sáng ấm, chừa thoáng tâm cầu 3D!)
      const farStrY = fy * 0.42;
      ctx.strokeStyle = "rgba(104, 48, 34, 0.34)"; ctx.lineWidth = 0.85;
      ctx.beginPath(); ctx.moveTo(cx - spread * 0.72, fy * 0.34); ctx.quadraticCurveTo(cx, farStrY, cx + spread * 0.72, fy * 0.34); ctx.stroke();
      [0.24, 0.40, 0.60, 0.76].forEach((tf, idx) => {
        const bx0 = (cx - spread * 0.72) + tf * (spread * 1.44);
        const by0 = (1 - tf) * (1 - tf) * (fy * 0.34) + 2 * (1 - tf) * tf * farStrY + tf * tf * (fy * 0.34);
        drawChochin(bx0, by0 + 3 * unit, 0.36 * unit, idx % 2 === 0 ? "#FFE278" : "#FFAA92", idx % 2 === 0 ? "#EA7828" : "#D63A32", idx % 2 === 0 ? "255,214,92" : "255,148,104");
      });

      const stringMidY = fy * 0.22;
      ctx.strokeStyle = "rgba(86, 42, 28, 0.52)"; ctx.lineWidth = 1.15;
      ctx.beginPath(); ctx.moveTo(0, fy * 0.13); ctx.quadraticCurveTo(cx, stringMidY, w, fy * 0.13); ctx.stroke();
      [0.12, 0.25, 0.75, 0.88].forEach((tf, idx) => {
        const bx0 = w * tf;
        const by0 = (1 - tf) * (1 - tf) * (fy * 0.13) + 2 * (1 - tf) * tf * stringMidY + tf * tf * (fy * 0.13);
        drawChochin(bx0, by0 + 5 * unit, 0.58 * unit, idx % 2 === 0 ? "#FFE278" : "#FFAA92", idx % 2 === 0 ? "#EA7828" : "#D63A32", idx % 2 === 0 ? "255,214,92" : "255,148,104");
      });

      // =====================================================================
      // LỚP 3E (CHỐNG DÃN PHÈ TRÊN PC!): NHÀ PHỐ CỔ MACHIYA & CÂY PHONG/NGÂN HẠNH LẤP ĐẦY 2 RÌA MÀN HÌNH TỰ NHIÊN!
      //    Thay vì kéo dãn Quán Mì Rou và Quầy Usagi ra tận mép màn hình, 2 bên rìa PC là dãy nhà phố cổ Kyoto
      //    (tường vữa kem-gỗ sẫm, cửa lưới Kōshi phát sáng đèn ấm, mái ngói dốc, cây phong đỏ & ngân hạnh vàng + cột đèn gỗ cổ)!
      // =====================================================================
      const rouLeftEdge = uRouX - 44 * uRouSc;
      if (rouLeftEdge > -10) {
        // Nhà phố Machiya kế bên trái Quán Mì Rou (tỷ lệ kiến trúc tự nhiên!)
        const mW = Math.max(76 * unit, rouLeftEdge + 18 * unit);
        const mTopY = uRouY - 122 * uRouSc;
        const mBotY = uRouY + 10 * uRouSc;
        ctx.save();
        // Cây phong đỏ cao rủ tán mềm phía sau mái nhà phố trái
        drawSunsetTreeCanopy(Math.max(18, rouLeftEdge - 24 * unit), mTopY + 10 * unit, 1.08 * unit, "#6E2220", "#B83C2C", "#FA9C48", true);

        // Thân nhà Machiya 2 tầng (vữa kem tầng 2 + ván gỗ sẫm tầng 1 + vân gỗ PRNG)
        const machG = ctx.createLinearGradient(0, mTopY, mW, mBotY);
        machG.addColorStop(0, "#46251D"); machG.addColorStop(0.58, "#6E3D2C"); machG.addColorStop(1, "#8C5138");
        ctx.fillStyle = machG;
        ctx.fillRect(-2, mTopY + 14 * unit, mW, mBotY - (mTopY + 14 * unit));
        // Tầng 2 tường vữa kem vàng ấm
        ctx.fillStyle = "#EAD2A8";
        ctx.fillRect(-2, mTopY + 16 * unit, mW - 6 * unit, 36 * unit);
        applyCkTexPat(uTex.pat, 0, mTopY + 14 * unit, mW, mBotY - mTopY, 0.20);

        // Cửa lưới gỗ Kōshi tầng 2 phát sáng đèn ấm
        const k2x = Math.max(12 * unit, rouLeftEdge - 48 * unit);
        const k2y = mTopY + 24 * unit;
        ctx.fillStyle = "#FFE594"; ctx.fillRect(k2x, k2y, 26 * unit, 18 * unit);
        ctx.strokeStyle = "#5A3022"; ctx.lineWidth = 1.0;
        ctx.strokeRect(k2x, k2y, 26 * unit, 18 * unit);
        for (let lx = k2x + 4.3 * unit; lx < k2x + 25 * unit; lx += 4.3 * unit) {
          ctx.beginPath(); ctx.moveTo(lx, k2y); ctx.lineTo(lx, k2y + 18 * unit); ctx.stroke();
        }
        // Cửa trượt Shoji sáng đèn ấm tầng 1
        const k1y = uRouY - 46 * uRouSc;
        ctx.fillStyle = "#FFE28A"; ctx.fillRect(k2x - 4 * unit, k1y, 32 * unit, 38 * uRouSc);
        ctx.strokeStyle = "#4A241A"; ctx.lineWidth = 1.05;
        ctx.strokeRect(k2x - 4 * unit, k1y, 32 * unit, 38 * uRouSc);
        for (let lx = k2x + 1.5 * unit; lx < k2x + 27 * unit; lx += 5.5 * unit) {
          ctx.beginPath(); ctx.moveTo(lx, k1y); ctx.lineTo(lx, k1y + 38 * uRouSc); ctx.stroke();
        }
        ctx.beginPath(); ctx.moveTo(k2x - 4 * unit, k1y + 18 * uRouSc); ctx.lineTo(k2x + 28 * unit, k1y + 18 * uRouSc); ctx.stroke();

        // Mái ngói Kawara 2 tầng dốc nghiêng khớp kiến trúc Nhật cổ
        [[mTopY + 18 * unit, mW + 6 * unit], [uRouY - 56 * uRouSc, mW + 2 * unit]].forEach(([ry0, rw0]) => {
          ctx.fillStyle = "#3E262A";
          ctx.beginPath();
          ctx.moveTo(-4, ry0 - 14 * unit); ctx.lineTo(rw0, ry0 - 4 * unit);
          ctx.lineTo(rw0 + 4 * unit, ry0 + 5 * unit); ctx.lineTo(-4, ry0 + 2 * unit);
          ctx.closePath(); ctx.fill();
          ctx.strokeStyle = "rgba(255, 224, 162, 0.44)"; ctx.lineWidth = 1.0;
          ctx.beginPath(); ctx.moveTo(-4, ry0 - 14 * unit); ctx.lineTo(rw0, ry0 - 4 * unit); ctx.stroke();
        });

        // Chồng thùng gỗ đựng sake / nguyên liệu cạnh vách trái Quán Mì Rou
        const bxS = Math.max(8 * unit, rouLeftEdge - 18 * unit);
        ctx.fillStyle = "#B88454"; ctx.strokeStyle = holdWarm; ctx.lineWidth = 0.8;
        traceUPuffyBox(bxS, uRouY - 12 * uRouSc, 15 * unit, 14 * uRouSc, 0.08); ctx.fill(); ctx.stroke();
        traceUPuffyBox(bxS + 2 * unit, uRouY - 24 * uRouSc, 12 * unit, 12 * uRouSc, 0.08); ctx.fill(); ctx.stroke();
        ctx.restore();
      }

      const feastRightEdge = uFeastX + 42 * uFeastSc;
      if (feastRightEdge < w + 10) {
        // Nhà phố Machiya + Cây Ngân Hạnh Vàng Rực + Cột đèn gỗ cổ kế bên phải Quầy Usagi!
        const mX = feastRightEdge - 10 * unit;
        const mW = Math.max(76 * unit, w - mX + 6);
        const mTopY = uFeastY - 118 * uFeastSc;
        const mBotY = uFeastY + 10 * uFeastSc;
        ctx.save();
        // Cây ngân hạnh vàng rực (Ginkgo) nở sáng bên rìa phải phố chợ
        drawSunsetTreeCanopy(Math.min(w - 20, feastRightEdge + 26 * unit), mTopY + 14 * unit, 1.12 * unit, "#A86622", "#EAB038", "#FFF092", true);

        const machRG = ctx.createLinearGradient(mX, mTopY, w, mBotY);
        machRG.addColorStop(0, "#885038"); machRG.addColorStop(0.45, "#683A2A"); machRG.addColorStop(1, "#44221C");
        ctx.fillStyle = machRG;
        ctx.fillRect(mX, mTopY + 18 * unit, mW, mBotY - (mTopY + 18 * unit));
        ctx.fillStyle = "#E8CFA4";
        ctx.fillRect(mX + 8 * unit, mTopY + 20 * unit, mW - 8 * unit, 34 * unit);
        applyCkTexPat(uTex.pat, mX, mTopY + 18 * unit, mW, mBotY - mTopY, 0.20);

        // Cửa lưới gỗ Kōshi sáng ấm tầng 2 & tầng 1 bên phải
        const kRx = Math.min(w - 34 * unit, feastRightEdge + 14 * unit);
        ctx.fillStyle = "#FFE48E"; ctx.fillRect(kRx, mTopY + 27 * unit, 24 * unit, 17 * unit);
        ctx.strokeStyle = "#5A3022"; ctx.lineWidth = 1.0;
        ctx.strokeRect(kRx, mTopY + 27 * unit, 24 * unit, 17 * unit);
        for (let lx = kRx + 4.2 * unit; lx < kRx + 23 * unit; lx += 4.2 * unit) {
          ctx.beginPath(); ctx.moveTo(lx, mTopY + 27 * unit); ctx.lineTo(lx, mTopY + 44 * unit); ctx.stroke();
        }
        // Hàng rào tre truyền thống & đèn gỗ cột thấp bên rìa phải
        const fY = uFeastY - 26 * uFeastSc;
        ctx.fillStyle = "#9C6E42"; ctx.strokeStyle = holdWarm; ctx.lineWidth = 0.75;
        for (let fx0 = feastRightEdge + 4 * unit; fx0 < w + 4; fx0 += 7.5 * unit) {
          ctx.fillRect(fx0, fY, 5.2 * unit, 34 * uFeastSc);
        }
        ctx.fillStyle = "#6E4228";
        ctx.fillRect(feastRightEdge + 2 * unit, fY + 7 * uFeastSc, mW, 2.8 * unit);
        ctx.fillRect(feastRightEdge + 2 * unit, fY + 21 * uFeastSc, mW, 2.8 * unit);

        // Mái ngói Kawara nhà phố bên phải
        [[mTopY + 20 * unit], [uFeastY - 54 * uFeastSc]].forEach(([ry0]) => {
          ctx.fillStyle = "#3E262A";
          ctx.beginPath();
          ctx.moveTo(mX - 6 * unit, ry0 - 3 * unit); ctx.lineTo(w + 4, ry0 - 13 * unit);
          ctx.lineTo(w + 4, ry0 + 3 * unit); ctx.lineTo(mX - 8 * unit, ry0 + 5 * unit);
          ctx.closePath(); ctx.fill();
          ctx.strokeStyle = "rgba(255, 224, 162, 0.44)"; ctx.lineWidth = 1.0;
          ctx.beginPath(); ctx.moveTo(mX - 6 * unit, ry0 - 3 * unit); ctx.lineTo(w + 4, ry0 - 13 * unit); ctx.stroke();
        });
        ctx.restore();
      }

      // =====================================================================
      // LỚP 4A (VÁCH TRÁI): QUÁN MÌ ROU (郎) CHUẨN KIẾN TRÚC NHẬT (KHÔNG DÃN PHÈ! ĐÓNG KHUNG CHẶT -46..+44!)
      //    (Đủ 2 cột gỗ đầu hồi · Mái ngói Kawara khớp 100% 2 đầu + hàng ngói ống tròn · Bảng vàng bo phồng 郎 ·
      //     Rèm Noren 4 tấm xuyên sáng SSS · Quầy bar đỏ vừa khít + 2 ghế đẩu gỗ tròn · Bát Mì Rou khổng lồ · Biển ニンニク!)
      // =====================================================================
      ctx.save();
      ctx.translate(uRouX, uRouY);
      ctx.scale(uRouSc, uRouSc);

      drawSunsetShadow3(0, 12, 50, 8.8, 14, 4);

      const rL = -44, rR = 40;
      const shopWallG = ctx.createLinearGradient(rL, -90, rR, 10);
      shopWallG.addColorStop(0, "#4B281C");
      shopWallG.addColorStop(0.55, "#74412A");
      shopWallG.addColorStop(1, "#A05E3C");
      ctx.fillStyle = shopWallG;
      ctx.fillRect(rL, -84, rR - rL, 94);

      // Vân gỗ sọc dọc tường quán + vân màu nước PRNG
      ctx.save();
      ctx.beginPath(); ctx.rect(rL, -84, rR - rL, 94); ctx.clip();
      ctx.strokeStyle = "rgba(44,18,12,0.24)"; ctx.lineWidth = 0.85;
      for (let gx0 = rL + 4; gx0 < rR; gx0 += 8.8) {
        ctx.beginPath(); ctx.moveTo(gx0, -84); ctx.lineTo(gx0, 10); ctx.stroke();
      }
      applyCkTexPat(uTex.pat, rL, -84, rR - rL, 94, 0.20);
      ctx.restore();

      // Ánh sáng ấm vàng hắt từ trong bếp quán mì Rou xuyên qua rèm Noren
      const kitchenGlow = ctx.createRadialGradient(-2, -38, 4, -2, -38, 44);
      kitchenGlow.addColorStop(0, "rgba(255,244,186,0.96)");
      kitchenGlow.addColorStop(0.55, "rgba(255,194,96,0.52)");
      kitchenGlow.addColorStop(1, "rgba(182,82,36,0)");
      ctx.fillStyle = kitchenGlow;
      ctx.fillRect(-38, -66, 74, 52);

      // 2 Cột gỗ đầu hồi quán (đóng khung kiến trúc chặt chẽ — KHÔNG kéo dài ra mép!)
      ctx.fillStyle = "#5B3020"; ctx.strokeStyle = holdWarm; ctx.lineWidth = 0.85;
      traceUPuffyBox(rL - 2.5, -72, 6.2, 82, 0.04); ctx.fill(); ctx.stroke();
      traceUPuffyBox(rR - 5.2, -72, 6.2, 82, 0.04); ctx.fill(); ctx.stroke();

      // Mái ngói Nhật Kawara võng cong khớp chặt 2 đầu (-50 .. +47!) + đủ hàng ngói ống tròn dọc hết mép mái!
      const traceRouRoof = () => {
        ctx.beginPath();
        ctx.moveTo(-48, -94);
        ctx.quadraticCurveTo(-4, -87, 46, -75);
        ctx.quadraticCurveTo(47.5, -68.5, 42, -64.5);
        ctx.quadraticCurveTo(-4, -69, -50, -72);
        ctx.quadraticCurveTo(-51, -83, -48, -94);
        ctx.closePath();
      };
      const roofG = ctx.createLinearGradient(-48, -94, 46, -64);
      roofG.addColorStop(0, "#3D2A2E"); roofG.addColorStop(0.55, "#624448"); roofG.addColorStop(1, "#906058");
      traceRouRoof(); ctx.fillStyle = roofG; ctx.fill();
      ctx.save();
      traceRouRoof(); ctx.clip();
      ctx.strokeStyle = "rgba(255,216,154,0.32)"; ctx.lineWidth = 0.95;
      for (let rx0 = -48; rx0 < 48; rx0 += 7.8) {
        ctx.beginPath(); ctx.moveTo(rx0, -95); ctx.quadraticCurveTo(rx0 + 3.5, -80, rx0 + 5.5, -63); ctx.stroke();
      }
      applyCkTexPat(uTex.pat, -52, -96, 102, 34, 0.16);
      ctx.restore();
      for (let ti = -45; ti <= 40; ti += 7.2) {
        ctx.fillStyle = "#52383C"; ctx.strokeStyle = "rgba(255,222,168,0.34)"; ctx.lineWidth = 0.65;
        ctx.beginPath(); ctx.arc(ti, -69.5 + (ti + 45) * 0.055, 3.1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      strokeUsagiLightWrap(() => {
        ctx.beginPath(); ctx.moveTo(-48, -94); ctx.quadraticCurveTo(-4, -87, 46, -75);
      }, 2.4, 1.15, "rgba(255,232,148,0.34)", "rgba(255,248,200,0.88)");

      // BẢNG HIỆU VÀNG BO PHỒNG ĐẶC TRƯNG QUÁN MÌ ROU ("郎" — Tập 41–43!)
      ctx.save();
      ctx.translate(2, -82);
      ctx.fillStyle = "rgba(56,22,14,0.40)";
      traceUPuffyBox(-25, -13, 52, 26, 0.08); ctx.fill();
      const signG = ctx.createLinearGradient(-25, -14, 26, 12);
      signG.addColorStop(0, "#F6C22E"); signG.addColorStop(0.52, "#FFE45E"); signG.addColorStop(1, "#FFF4A0");
      ctx.fillStyle = signG; ctx.strokeStyle = "#4A2616"; ctx.lineWidth = 1.35;
      traceUPuffyBox(-26, -14.5, 52, 26, 0.08); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "#D44A2C"; ctx.lineWidth = 0.85;
      traceUPuffyBox(-23, -11.8, 46, 20.6, 0.06); ctx.stroke();
      ctx.fillStyle = "#2E1710";
      ctx.font = '900 16.5px "Be Vietnam Pro", serif';
      ctx.textAlign = "center";
      ctx.fillText("郎", 0, 4.6);
      ctx.restore();

      // Rèm vải Noren 4 tấm mềm phấp phới + xuyên sáng SSS từ ánh bếp bên trong
      for (let ni = 0; ni < 4; ni++) {
        const nx = -32 + ni * 15.8;
        const nG = ctx.createLinearGradient(nx, -65, nx, -44);
        nG.addColorStop(0, "#C93E32");
        nG.addColorStop(0.55, "#EC5E44");
        nG.addColorStop(1, "#FFBC88");
        ctx.fillStyle = nG;
        ctx.beginPath();
        ctx.moveTo(nx, -65); ctx.lineTo(nx + 13.8, -65);
        ctx.bezierCurveTo(nx + 15.0, -56, nx + 14.4, -49, nx + 13.0, -44.5);
        ctx.quadraticCurveTo(nx + 6.5, -42.6, nx + 0.4, -45.0);
        ctx.bezierCurveTo(nx - 0.8, -51, nx - 0.6, -58, nx, -65);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = holdSoft; ctx.lineWidth = 0.65; ctx.stroke();
      }

      // Biển gỗ bo mềm treo dọc ghi khẩu lệnh "ニンニク" (Ninniku karame — Tập 42)
      ctx.fillStyle = "#FBECC8"; ctx.strokeStyle = holdWarm; ctx.lineWidth = 0.85;
      traceUPuffyBox(-42, -58, 11.4, 27, 0.10); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#4A2616"; ctx.font = '700 4.8px "Be Vietnam Pro", sans-serif'; ctx.textAlign = "center";
      ["ニ", "ン", "ニ", "ク"].forEach((ch0, ci) => ctx.fillText(ch0, -36.3, -50.8 + ci * 5.8));

      // QUẦY BAR ĐỎ BO MỀM VỪA KHÍT THÂN QUÁN (-46 .. +44) + NAN GỖ MẶT QUẦY + 2 GHẾ ĐẨU GỖ TRÒN!
      ctx.fillStyle = "#5B241A";
      ctx.fillRect(rL, -21, rR - rL, 31);
      ctx.strokeStyle = "rgba(38, 14, 10, 0.34)"; ctx.lineWidth = 0.85;
      for (let qx = rL + 5; qx < rR; qx += 7.5) {
        ctx.beginPath(); ctx.moveTo(qx, -20); ctx.lineTo(qx, 10); ctx.stroke();
      }
      const barTopG = ctx.createLinearGradient(-46, -28, 44, -19);
      barTopG.addColorStop(0, "#B42B24"); barTopG.addColorStop(0.52, "#E44638"); barTopG.addColorStop(1, "#FF7E58");
      ctx.fillStyle = barTopG;
      ctx.beginPath();
      ctx.moveTo(-46, -27.2);
      ctx.quadraticCurveTo(0, -28.6, 44, -27.2);
      ctx.quadraticCurveTo(45.5, -23.2, 41, -19.2);
      ctx.quadraticCurveTo(0, -18.5, -45, -19.4);
      ctx.closePath(); ctx.fill();
      strokeUsagiLightWrap(() => {
        ctx.beginPath(); ctx.moveTo(-45, -27.3); ctx.quadraticCurveTo(0, -28.6, 44, -27.2);
      }, 2.0, 1.0, "rgba(255,232,162,0.30)", "rgba(255,246,208,0.78)");

      // 2 ghế đẩu gỗ tròn đặc trưng quán Ramen Nhật đặt gọn trước mặt quầy đỏ
      [-22, 2].forEach((sx0) => {
        ctx.strokeStyle = "#482216"; ctx.lineWidth = 1.65;
        ctx.beginPath();
        ctx.moveTo(sx0 - 5.2, -3.5); ctx.lineTo(sx0 - 6.6, 10.5);
        ctx.moveTo(sx0 + 5.2, -3.5); ctx.lineTo(sx0 + 6.6, 10.5);
        ctx.moveTo(sx0 - 5.6, 5.2); ctx.lineTo(sx0 + 5.6, 5.2);
        ctx.stroke();
        ctx.fillStyle = "#D4884E"; ctx.strokeStyle = holdWarm; ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.ellipse(sx0, -4.0, 7.6, 2.8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      });

      // BÁT MÌ RAMEN ROU KHỔNG LỒ ĐẶT TRÊN QUẦY ĐỎ (chồng giá đỗ cao ngất + thịt Buta bóng mỡ + Naruto + đũa!)
      ctx.save();
      ctx.translate(18, -26);
      ctx.fillStyle = "rgba(74, 18, 14, 0.45)";
      ctx.beginPath(); ctx.ellipse(0, 2.2, 18.2, 4.6, 0, 0, Math.PI * 2); ctx.fill();
      const sprG = ctx.createRadialGradient(2, -18, 2, 0, -15, 15);
      sprG.addColorStop(0, "#FFFDF2"); sprG.addColorStop(0.7, "#FBE8B8"); sprG.addColorStop(1, "#DFC082");
      ctx.fillStyle = sprG;
      ctx.beginPath();
      ctx.moveTo(-13.8, -10.5); ctx.bezierCurveTo(-11.5, -26, 11.5, -26, 13.8, -10.5); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#CFA86A"; ctx.lineWidth = 0.8;
      for (let si = -9; si <= 9; si += 3.2) {
        ctx.beginPath(); ctx.moveTo(si, -11); ctx.quadraticCurveTo(si + 2.2, -17, si - 1.2, -21.5); ctx.stroke();
      }
      const butaG = ctx.createRadialGradient(7, -16, 1, 6, -15, 8.2);
      butaG.addColorStop(0, "#EA9260"); butaG.addColorStop(0.58, "#A84C28"); butaG.addColorStop(1, "#6C2B14");
      ctx.fillStyle = butaG;
      ctx.beginPath(); ctx.ellipse(7.2, -15.2, 6.8, 4.5, 0.35, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(-6.2, -14.2, 5.6, 3.8, -0.32, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#FFFDF8"; ctx.strokeStyle = holdSoft; ctx.lineWidth = 0.6;
      ctx.beginPath(); ctx.ellipse(-1.2, -13.2, 4.0, 2.8, -0.1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "#F484A4"; ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.arc(-1.2, -13.2, 1.8, 0, Math.PI * 1.65); ctx.stroke();
      ctx.strokeStyle = "#ECC07E"; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(-17.5, -12.0); ctx.lineTo(15.5, -14.2); ctx.stroke();
      const bowlG = ctx.createLinearGradient(-16, -11, 16, 2);
      bowlG.addColorStop(0, "#2A1E24"); bowlG.addColorStop(0.62, "#4C3842"); bowlG.addColorStop(1, "#785A66");
      ctx.fillStyle = bowlG;
      ctx.beginPath();
      ctx.moveTo(-16.8, -11.0); ctx.bezierCurveTo(-16.2, -0.5, -8.5, 2.2, 0, 2.2);
      ctx.bezierCurveTo(8.5, 2.2, 16.2, -0.5, 16.8, -11.0); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#F6C848"; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(-15.8, -8.6); ctx.quadraticCurveTo(0, -7.2, 15.8, -8.6); ctx.stroke();
      ctx.restore();

      // (Đèn lồng Chōchin chữ "郎" góc hiên quán Mì Rou giờ đung đưa 60fps thật trong merch.js -> vẽ sẵn dây móc trên mái hiên!)
      ctx.strokeStyle = "#4A281A"; ctx.lineWidth = 1.15;
      ctx.beginPath(); ctx.moveTo(34, -71); ctx.lineTo(34, -67); ctx.stroke();
      ctx.restore();

      // =====================================================================
      // LỚP 4B (VÁCH PHẢI): QUẦY ĂN VẶT & KHO BÁU USAGI CHUẨN TỶ LỆ (KHÔNG DÃN PHÈ! ĐÓNG KHUNG CHẶT -42..+42!)
      //    (Đủ 2 cột gỗ đầu hồi + thanh giằng · Mái hiên vải sọc cam-kem vừa khít · Biển gỗ "ヤハ!" của Usagi ·
      //     Rương kho báu hé ánh vàng · Xúc xích bạch tuộc · Pudding Caramel khổng lồ · Nồi cơm điện EEEE · Gậy Tập 55!)
      // =====================================================================
      ctx.save();
      ctx.translate(uFeastX, uFeastY);
      ctx.scale(uFeastSc, uFeastSc);

      drawSunsetShadow3(0, 12, 48, 8.6, -14, 4);

      // Vách gỗ sau quầy vừa khít (-36 .. +38) + vân gỗ PRNG + biển gỗ viết tay "ヤハ!" đặc trưng của Usagi!
      const backStallG = ctx.createLinearGradient(-36, -74, 38, 10);
      backStallG.addColorStop(0, "#7C4B30"); backStallG.addColorStop(0.55, "#603824"); backStallG.addColorStop(1, "#442619");
      ctx.fillStyle = backStallG;
      ctx.fillRect(-34, -72, 70, 82);
      ctx.save();
      ctx.beginPath(); ctx.rect(-34, -72, 70, 82); ctx.clip();
      ctx.strokeStyle = "rgba(38, 16, 10, 0.24)"; ctx.lineWidth = 0.85;
      for (let gx0 = -30; gx0 < 36; gx0 += 8.6) {
        ctx.beginPath(); ctx.moveTo(gx0, -72); ctx.lineTo(gx0, 10); ctx.stroke();
      }
      applyCkTexPat(uTex.pat, -34, -72, 70, 82, 0.20);
      ctx.restore();

      // Ánh đèn ấm hắt từ trong quầy Usagi
      const uStallGlow = ctx.createRadialGradient(2, -40, 3, 2, -40, 42);
      uStallGlow.addColorStop(0, "rgba(255, 240, 174, 0.72)");
      uStallGlow.addColorStop(0.55, "rgba(255, 186, 86, 0.26)");
      uStallGlow.addColorStop(1, "rgba(182, 82, 36, 0)");
      ctx.fillStyle = uStallGlow; ctx.fillRect(-34, -68, 70, 48);

      // Biển gỗ bo mềm treo giữa vách sau quầy ghi tiếng hét huyền thoại "ヤハ!" của Usagi!
      ctx.save();
      ctx.translate(2, -50);
      ctx.fillStyle = "#FFF4D2"; ctx.strokeStyle = holdWarm; ctx.lineWidth = 0.9;
      traceUPuffyBox(-17, -8.5, 34, 16, 0.08); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#A83622"; ctx.font = '800 8.8px "Be Vietnam Pro", sans-serif'; ctx.textAlign = "center";
      ctx.fillText("ヤハ!", 0, 2.8);
      ctx.restore();

      // Đủ 2 Cột gỗ tròn mập đỡ mái hiên (-35 & +33) kèm thanh giằng gỗ chéo (knee braces)
      const postG = ctx.createLinearGradient(-38, -74, 38, 10);
      postG.addColorStop(0, "#E0A46C"); postG.addColorStop(0.55, "#A86C42"); postG.addColorStop(1, "#6A3F26");
      ctx.fillStyle = postG; ctx.strokeStyle = holdWarm; ctx.lineWidth = 0.85;
      traceUPuffyBox(-36, -74, 6.8, 86, 0.06); ctx.fill(); ctx.stroke();
      traceUPuffyBox(31, -78, 7.4, 90, 0.06); ctx.fill(); ctx.stroke();
      // Thanh giằng gỗ chéo dưới mái hiên
      ctx.strokeStyle = "#7D482A"; ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-30, -56); ctx.lineTo(-20, -68);
      ctx.moveTo(31, -58); ctx.lineTo(20, -70);
      ctx.stroke();

      // Mái hiên vải sọc cam-kem bo sóng khớp chặt 2 đầu (-44 .. +44!) — 0 dãn phè!
      const traceAwning = () => {
        ctx.beginPath();
        ctx.moveTo(44, -92);
        ctx.quadraticCurveTo(4, -85, -42, -74);
        ctx.quadraticCurveTo(-44, -67.5, -38, -64.5);
        for (let sx = -38; sx < 44; sx += 11.7) {
          const nx = Math.min(44, sx + 11.7);
          const midx = (sx + nx) * 0.5;
          ctx.quadraticCurveTo(midx, -59.5 - (midx + 38) * 0.055, nx, -64.5 - (nx + 38) * 0.055);
        }
        ctx.quadraticCurveTo(45.5, -78, 44, -92);
        ctx.closePath();
      };
      traceAwning();
      ctx.fillStyle = "#FFF4D8"; ctx.fill();
      ctx.save();
      traceAwning(); ctx.clip();
      for (let si = -44; si < 46; si += 14.5) {
        const stG = ctx.createLinearGradient(si, -92, si + 7, -62);
        stG.addColorStop(0, "#D85A34"); stG.addColorStop(0.6, "#F27B42"); stG.addColorStop(1, "#FFA45C");
        ctx.fillStyle = stG;
        ctx.fillRect(si, -96, 7.4, 40);
      }
      ctx.restore();
      traceAwning(); ctx.strokeStyle = holdWarm; ctx.lineWidth = 0.85; ctx.stroke();
      strokeUsagiLightWrap(() => {
        ctx.beginPath(); ctx.moveTo(-42, -74); ctx.quadraticCurveTo(4, -85, 44, -92);
      }, 2.2, 1.0, "rgba(255,232,148,0.34)", "rgba(255,250,210,0.86)");

      // Dây móc đèn lồng chữ "う" góc hiên phải (đèn lồng đung đưa 60fps ở merch.js!)
      ctx.strokeStyle = "#4A281A"; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(-28, -73); ctx.lineTo(-28, -68); ctx.stroke();

      // Kệ gỗ mộc bo phồng khớp chặt thân quầy (-38 .. +38) + mặt bàn gỗ nổi khối
      const stallWallG = ctx.createLinearGradient(-38, -28, 38, 10);
      stallWallG.addColorStop(0, "#B47A4C"); stallWallG.addColorStop(0.55, "#8E5834"); stallWallG.addColorStop(1, "#5C3620");
      ctx.fillStyle = stallWallG; ctx.strokeStyle = holdWarm; ctx.lineWidth = 0.85;
      traceUPuffyBox(-38, -22, 76, 33, 0.05); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#DDA26A";
      traceUPuffyBox(-40, -25.5, 80, 6.2, 0.06); ctx.fill(); ctx.stroke();

      // 1. RƯƠNG GỖ KHO BÁU NHỎ HÉ MỞ ÁNH VÀNG LẤP LÁNH
      ctx.save();
      ctx.translate(-24, -24);
      ctx.save(); ctx.globalCompositeOperation = "screen";
      const chGlow = ctx.createRadialGradient(0, -4, 1, 0, -4, 18);
      chGlow.addColorStop(0, "rgba(255,248,176,0.92)"); chGlow.addColorStop(0.5, "rgba(255,204,74,0.36)"); chGlow.addColorStop(1, "rgba(255,196,62,0)");
      ctx.fillStyle = chGlow; ctx.beginPath(); ctx.arc(0, -4, 18, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      const chBodyG = ctx.createLinearGradient(-11, -6, 11, 5);
      chBodyG.addColorStop(0, "#C47E44"); chBodyG.addColorStop(0.6, "#965828"); chBodyG.addColorStop(1, "#6A3A18");
      ctx.fillStyle = chBodyG; ctx.strokeStyle = holdWarm; ctx.lineWidth = 0.85;
      traceUPuffyBox(-11, -4, 22, 10, 0.10); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#FFF5A8";
      ctx.beginPath(); ctx.ellipse(0, -4.5, 9.5, 2.2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.save(); ctx.translate(-10, -4.5); ctx.rotate(-0.26);
      ctx.fillStyle = "#B66E36";
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(2, -7, 18, -7, 20, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#F6C844"; ctx.fillRect(8.5, -5.2, 3.0, 5.2);
      ctx.restore();
      ctx.fillStyle = "#F6C844"; ctx.beginPath(); ctx.arc(0, -1.5, 1.8, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // 2. XÚC XÍCH BẠCH TUỘC ĐỎ KHỔNG LỒ BÓNG KÍNH (Tập 135)
      ctx.save();
      ctx.translate(20, -26);
      ctx.rotate(-0.10);
      const octG = ctx.createRadialGradient(-3, -10, 2, 0, -4, 16);
      octG.addColorStop(0, "#FF9E94"); octG.addColorStop(0.45, "#EA4C42"); octG.addColorStop(1, "#A82422");
      ctx.fillStyle = octG; ctx.strokeStyle = holdWarm; ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(-8.5, 4); ctx.bezierCurveTo(-11, -12, -6, -21, 0, -21);
      ctx.bezierCurveTo(6, -21, 11, -12, 8.5, 4);
      ctx.quadraticCurveTo(13, 8, 9.5, 10.5); ctx.quadraticCurveTo(5.5, 8.5, 3.8, 5.5);
      ctx.quadraticCurveTo(1.5, 9.5, 0, 10.2); ctx.quadraticCurveTo(-1.5, 9.5, -3.8, 5.5);
      ctx.quadraticCurveTo(-5.5, 8.5, -9.5, 10.5); ctx.quadraticCurveTo(-13, 8, -8.5, 4);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "rgba(255,248,242,0.78)"; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(-4.6, -14); ctx.quadraticCurveTo(-6.0, -7, -4.4, -2); ctx.stroke();
      ctx.strokeStyle = "#FFE056"; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(-4.5, -8.5); ctx.quadraticCurveTo(0, -11.5, 4.5, -8.0); ctx.stroke();
      ctx.restore();

      // 3. PUDDING CARAMEL KHỔNG LỒ BÓNG KÍNH (Tập 1, 206, 305)
      ctx.save();
      ctx.translate(6, -2);
      drawSunsetShadow3(-1, 10, 32, 7.6, -12, 4);
      const dpG = ctx.createLinearGradient(-32, 4, 32, 12);
      dpG.addColorStop(0, "#EEDCC8"); dpG.addColorStop(0.5, "#FFFDF8"); dpG.addColorStop(1, "#FFFFFF");
      ctx.fillStyle = dpG; ctx.strokeStyle = holdSoft; ctx.lineWidth = 0.85;
      ctx.beginPath(); ctx.ellipse(0, 8.2, 31.0, 7.8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      const uPudBodyG = ctx.createRadialGradient(-7, -10, 3, 2, -6, 30);
      uPudBodyG.addColorStop(0, "#FFFCE0"); uPudBodyG.addColorStop(0.46, "#FFE278");
      uPudBodyG.addColorStop(0.76, "#F4B444"); uPudBodyG.addColorStop(1, "#D28A2E");
      ctx.fillStyle = uPudBodyG; ctx.strokeStyle = holdSoft; ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(-25.5, 6.2); ctx.bezierCurveTo(-24.2, -10, -18.5, -24.5, -14.2, -26.5);
      ctx.quadraticCurveTo(0, -29.2, 14.2, -26.5);
      ctx.bezierCurveTo(18.5, -24.5, 24.2, -10, 25.5, 6.2);
      ctx.quadraticCurveTo(0, 12.2, -25.5, 6.2); ctx.closePath(); ctx.fill(); ctx.stroke();

      const uCarG = ctx.createRadialGradient(-4, -24, 2, 0, -20, 22);
      uCarG.addColorStop(0, "#C96A22"); uCarG.addColorStop(0.55, "#8E3A12"); uCarG.addColorStop(1, "#582008");
      ctx.fillStyle = uCarG;
      ctx.beginPath();
      ctx.moveTo(-16.2, -23.5); ctx.bezierCurveTo(-11, -30.0, 11, -30.0, 16.2, -23.5);
      ctx.bezierCurveTo(19.5, -18.0, 17.5, -9.5, 13.8, -10.5); ctx.bezierCurveTo(10.8, -11.5, 11.4, -18.0, 7.6, -16.8);
      ctx.bezierCurveTo(4.6, -15.8, 5.4, -5.5, 1.2, -5.8); ctx.bezierCurveTo(-3.0, -6.0, -1.6, -16.2, -6.5, -17.0);
      ctx.bezierCurveTo(-10.8, -17.6, -9.8, -11.0, -13.6, -11.8); ctx.bezierCurveTo(-17.4, -12.6, -18.5, -18.5, -16.2, -23.5);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "rgba(255,253,238,0.88)"; ctx.lineWidth = 1.65;
      ctx.beginPath(); ctx.moveTo(-9.5, -25.2); ctx.quadraticCurveTo(-2.5, -27.2, 6.0, -25.0); ctx.moveTo(1.2, -13.5); ctx.lineTo(1.4, -8.4); ctx.stroke();
      ctx.restore();

      // 4. NỒI CƠM ĐIỆN VÔ TẬN "EEEE" ĐẦY CƠM CÀ RI NÓNG (Tập 66–69)
      ctx.save();
      ctx.translate(-38, 2);
      drawSunsetShadow3(0, 9.5, 19, 4.8, -8, 3);
      ctx.fillStyle = "#FFFDF6"; ctx.strokeStyle = holdSoft; ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.arc(-6, -10, 6.2, 0, Math.PI * 2); ctx.arc(0, -12.5, 7.2, 0, Math.PI * 2); ctx.arc(6.5, -9.8, 5.8, 0, Math.PI * 2); ctx.fill();
      const curG = ctx.createRadialGradient(3, -11, 1, 4, -9, 10);
      curG.addColorStop(0, "#E48828"); curG.addColorStop(0.65, "#A84E14"); curG.addColorStop(1, "#72300A");
      ctx.fillStyle = curG;
      ctx.beginPath(); ctx.moveTo(-2, -12.8); ctx.bezierCurveTo(5, -14.5, 13, -11, 12.2, -6.5); ctx.quadraticCurveTo(4, -5.0, -3.5, -7.2); ctx.closePath(); ctx.fill();
      const rcG = ctx.createLinearGradient(-16, -8, 16, 10);
      rcG.addColorStop(0, "#FFFFFF"); rcG.addColorStop(0.42, "#D2DCE4"); rcG.addColorStop(0.78, "#99A8B6"); rcG.addColorStop(1, "#6E7E8E");
      ctx.fillStyle = rcG; ctx.strokeStyle = holdWarm; ctx.lineWidth = 0.85;
      traceUPuffyBox(-15.5, -7.8, 31.0, 17.5, 0.12); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#222830"; ctx.beginPath(); ctx.roundRect(-8.6, -2.5, 17.2, 7.0, 1.4); ctx.fill();
      ctx.fillStyle = "#9AF2B2"; ctx.font = '700 4.6px "IBM Plex Mono", monospace'; ctx.textAlign = "center";
      ctx.fillText("EEEE", 0, 2.7);
      ctx.fillStyle = "#C6D2DC"; ctx.strokeStyle = holdSoft; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.ellipse(-11.5, -14.5, 5.2, 8.8, -0.45, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();

      // 5. CÂY GẬY SẮT 2 ĐẦU VÀNG-CAM CỦA USAGI (Tập 55 — có vẽ mặt Usagi bằng bút lông dầu!)
      ctx.save();
      ctx.translate(18, 2);
      ctx.rotate(0.20);
      const stG = ctx.createLinearGradient(-3.2, 0, 3.2, 0);
      stG.addColorStop(0, "#FFF2A6"); stG.addColorStop(0.45, "#F6A82E"); stG.addColorStop(1, "#B85C16");
      ctx.fillStyle = stG; ctx.strokeStyle = holdWarm; ctx.lineWidth = 0.85;
      traceUPuffyBox(-3.0, -70, 6.0, 72, 0.05); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#FFFDF6";
      traceUPuffyBox(-3.4, -73, 6.8, 8.5, 0.16); ctx.fill(); ctx.stroke();
      traceUPuffyBox(-3.4, -5.5, 6.8, 8.5, 0.16); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "#3A2218"; ctx.fillStyle = "#3A2218"; ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.moveTo(-1.4, -40); ctx.lineTo(-1.8, -44); ctx.moveTo(1.4, -40); ctx.lineTo(1.8, -44); ctx.stroke();
      ctx.beginPath(); ctx.arc(-1.1, -37.2, 0.65, 0, Math.PI * 2); ctx.arc(1.1, -37.2, 0.65, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -35.4, 0.9, 0, Math.PI); ctx.stroke();
      ctx.restore();
      ctx.restore();

      drawUsagiMist(cx, fy * 0.89, Math.max(w * 0.56, 330), fy * 0.075, "255,228,158", 0.24);

      // =====================================================================
      // LỚP 5: HỒ NƯỚC MƯA CHIỀU — PHẢN CHIẾU THẬT CẮT LÁT THEO SÓNG (WAVE-DISPLACED REAL REFLECTION!)
      //   • Chụp đúng toàn cảnh phía trên (Trời ráng chiều, Mặt trời, Mây, Torii, Dây đèn, Quán Mì Rou & Quầy Usagi)
      //   • Lật trục Y vào offscreen canvas rồi cắt lát 1.5px uốn sóng thật vào lòng Hồ Mưa Chiều!
      // =====================================================================
      const pudTopY = uPuddleY - uPuddleRy * 1.12;
      const pudBotY = uPuddleY + uPuddleRy * 1.12;
      const pudH = Math.max(18, pudBotY - pudTopY);
      const uSnapH_px = Math.max(4, Math.round(Math.min(h, Math.max(40, fy + 2)) * bgDpr));
      const uRefC = document.createElement("canvas");
      uRefC.width = c.width;
      uRefC.height = uSnapH_px;
      const urctx = uRefC.getContext("2d");
      urctx.translate(0, uSnapH_px);
      urctx.scale(1, -1);
      urctx.drawImage(c, 0, 0, c.width, uSnapH_px, 0, 0, c.width, uSnapH_px);

      const traceStreetPuddle = () => {
        ctx.beginPath();
        ctx.moveTo(uPuddleX - uPuddleRx, uPuddleY + uPuddleRy * 0.05);
        ctx.bezierCurveTo(
          uPuddleX - uPuddleRx * 0.94, uPuddleY - uPuddleRy * 0.98,
          uPuddleX - uPuddleRx * 0.24, uPuddleY - uPuddleRy * 1.12,
          uPuddleX + uPuddleRx * 0.18, uPuddleY - uPuddleRy * 0.96
        );
        ctx.bezierCurveTo(
          uPuddleX + uPuddleRx * 0.68, uPuddleY - uPuddleRy * 1.12,
          uPuddleX + uPuddleRx * 1.04, uPuddleY - uPuddleRy * 0.44,
          uPuddleX + uPuddleRx * 0.98, uPuddleY + uPuddleRy * 0.20
        );
        ctx.bezierCurveTo(
          uPuddleX + uPuddleRx * 0.90, uPuddleY + uPuddleRy * 0.98,
          uPuddleX + uPuddleRx * 0.16, uPuddleY + uPuddleRy * 1.08,
          uPuddleX - uPuddleRx * 0.36, uPuddleY + uPuddleRy * 0.96
        );
        ctx.bezierCurveTo(
          uPuddleX - uPuddleRx * 0.88, uPuddleY + uPuddleRy * 0.98,
          uPuddleX - uPuddleRx * 1.04, uPuddleY + uPuddleRy * 0.48,
          uPuddleX - uPuddleRx, uPuddleY + uPuddleRy * 0.05
        );
        ctx.closePath();
      };

      ctx.save();
      traceStreetPuddle();
      ctx.strokeStyle = "rgba(62, 32, 22, 0.58)"; ctx.lineWidth = 4.2; ctx.stroke();
      ctx.strokeStyle = "rgba(188, 120, 74, 0.36)"; ctx.lineWidth = 1.6; ctx.stroke();

      ctx.clip();
      const spWaterG = ctx.createLinearGradient(uPuddleX, pudTopY, uPuddleX, pudBotY);
      spWaterG.addColorStop(0, "#6E3648");
      spWaterG.addColorStop(0.32, "#B85C42");
      spWaterG.addColorStop(0.68, "#EC9E4E");
      spWaterG.addColorStop(1, "#FAD884");
      ctx.fillStyle = spWaterG;
      ctx.fillRect(uPuddleX - uPuddleRx * 1.25, pudTopY - 4, uPuddleRx * 2.5, pudH + 8);

      // Ghép ảnh phản chiếu THẬT cắt lát 1.5px dịch sóng mượt vào lòng Hồ Mưa Chiều!
      const uStrip = 1.5;
      const uScaleR = (fy * 0.74) / Math.max(24, pudH);
      for (let dy = 0; dy < pudH; dy += uStrip) {
        const tF = dy / pudH;
        const srcY_px = Math.min(uSnapH_px - 2, Math.max(0, dy * uScaleR * bgDpr));
        const srcH_px = Math.max(1, Math.min(uSnapH_px - srcY_px, uStrip * uScaleR * bgDpr));
        const waveShift = Math.sin(dy * 0.58 + 0.5) * (1.2 + tF * 4.2) + Math.cos(dy * 1.55) * (0.5 + tF * 1.4);
        ctx.globalAlpha = 0.72 - tF * 0.24;
        ctx.drawImage(uRefC, 0, srcY_px, c.width, srcH_px, waveShift - 6, pudTopY + dy, w + 12, uStrip + 0.6);
      }
      ctx.globalAlpha = 1;
      if (typeof releaseCanvas === "function") releaseCanvas(uRefC);

      // Các phiến đá lát phố mờ thấp thoáng chìm dưới mép nước nông
      [
        [uPuddleX - uPuddleRx * 0.66, uPuddleY + uPuddleRy * 0.38, 12 * unit, 4.5 * unit],
        [uPuddleX - uPuddleRx * 0.42, uPuddleY + uPuddleRy * 0.66, 10 * unit, 3.8 * unit],
        [uPuddleX + uPuddleRx * 0.56, uPuddleY + uPuddleRy * 0.44, 11 * unit, 4.2 * unit],
        [uPuddleX + uPuddleRx * 0.32, uPuddleY + uPuddleRy * 0.72, 9.5 * unit, 3.6 * unit],
      ].forEach(([sx0, sy0, sw0, sh0]) => {
        ctx.fillStyle = "rgba(86, 42, 32, 0.24)";
        traceUPuffyBox(sx0 - sw0 * 0.5, sy0 - sh0 * 0.5, sw0, sh0, 0.08); ctx.fill();
      });

      const bankShG = ctx.createLinearGradient(0, pudTopY, 0, uPuddleY - uPuddleRy * 0.16);
      bankShG.addColorStop(0, "rgba(54, 24, 26, 0.52)");
      bankShG.addColorStop(1, "rgba(54, 24, 26, 0)");
      ctx.fillStyle = bankShG;
      ctx.fillRect(uPuddleX - uPuddleRx * 1.2, pudTopY, uPuddleRx * 2.4, uPuddleRy * 1.0);

      // 12 vệt gợn sóng mảnh bẻ ánh nắng chiều trên mặt hồ gương thật
      for (let ri = 0; ri < 12; ri++) {
        const tR = (ri + 0.35) / 12;
        const ry0 = uPuddleY - uPuddleRy * 0.72 + tR * (uPuddleRy * 1.48);
        const rw0 = (6.5 + tR * 15.5) * unit;
        const rxOff = Math.sin(ri * 2.45) * uPuddleRx * 0.52;
        ctx.strokeStyle = ri % 3 === 0 ? "rgba(255,253,226,0.74)" : "rgba(255,224,154,0.52)";
        ctx.lineWidth = (0.68 + tR * 0.44) * unit;
        ctx.beginPath();
        ctx.moveTo(uPuddleX + rxOff - rw0 * 0.5, ry0);
        ctx.quadraticCurveTo(uPuddleX + rxOff, ry0 + (ri % 2 === 0 ? 0.9 : -0.9), uPuddleX + rxOff + rw0 * 0.5, ry0);
        ctx.stroke();
      }

      // 4 chiếc lá thu trôi nhẹ trên mặt hồ kèm vòng gợn sóng mảnh
      [
        [uPuddleX - uPuddleRx * 0.46, uPuddleY - uPuddleRy * 0.16, 0.35, "#FFB948"],
        [uPuddleX + uPuddleRx * 0.34, uPuddleY - uPuddleRy * 0.24, -0.55, "#EA643C"],
        [uPuddleX - uPuddleRx * 0.18, uPuddleY + uPuddleRy * 0.34, 0.85, "#FFD464"],
        [uPuddleX + uPuddleRx * 0.56, uPuddleY + uPuddleRy * 0.22, -0.25, "#F27B42"],
      ].forEach(([lx0, ly0, rot, lCol], idx) => {
        ctx.strokeStyle = "rgba(255, 250, 218, 0.38)"; ctx.lineWidth = 0.65;
        ctx.beginPath(); ctx.ellipse(lx0, ly0 + 0.5, (6.5 + (idx % 2) * 3.0) * unit, (2.2 + (idx % 2) * 0.9) * unit, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = lCol;
        ctx.beginPath(); ctx.ellipse(lx0, ly0, 2.8 * unit, 1.45 * unit, rot, 0, Math.PI * 2); ctx.fill();
      });
      ctx.restore();

      // Viên sỏi ẩm & lá thu rụng ven mép hồ
      drawPebbleStone(uPuddleX - uPuddleRx * 0.84, uPuddleY - uPuddleRy * 0.46, 4.4 * unit, 2.1 * unit, -0.20, "#9E785C", "#E2BC96", "rgba(74,40,26,0.45)");
      drawPebbleStone(uPuddleX + uPuddleRx * 0.82, uPuddleY + uPuddleRy * 0.46, 4.0 * unit, 1.9 * unit, 0.16, "#946E54", "#DAB28C", "rgba(74,40,26,0.45)");
      [
        [uPuddleX - uPuddleRx * 0.78, uPuddleY + uPuddleRy * 0.56, 0.4, "#F2A842"],
        [uPuddleX + uPuddleRx * 0.76, uPuddleY - uPuddleRy * 0.42, -0.6, "#E6683C"],
      ].forEach(([lx0, ly0, rot, col]) => {
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.ellipse(lx0, ly0, 2.6 * unit, 1.3 * unit, rot, 0, Math.PI * 2); ctx.fill();
      });

      // ---- 5B. GÓC SÀN TRÁI: KHAY GỖ BO MỀM ĐẶT DANGO 3 MÀU (Tập 10) + BÁNH BAO PIZZA KÉO PHÔ MAI (Tập 4) + YAKULT THỦNG ĐÁY (Tập 8)! ----
      ctx.save();
      ctx.translate(uDngX, fy + fh * 0.56);
      ctx.scale(uDngSc, uDngSc);
      drawSunsetShadow3(0, 6.2, 28, 6.6, 5, 2);
      const trG = ctx.createLinearGradient(-26, -4, 26, 8);
      trG.addColorStop(0, "#E0A46C"); trG.addColorStop(0.55, "#BC7C48"); trG.addColorStop(1, "#8A522C");
      ctx.fillStyle = trG; ctx.strokeStyle = holdWarm; ctx.lineWidth = 0.85;
      traceUPuffyBox(-26.5, -2.5, 53, 11.5, 0.14); ctx.fill(); ctx.stroke();

      ctx.save();
      ctx.translate(-12, -2); ctx.rotate(-0.18);
      ctx.strokeStyle = "#C69054"; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(-11, 2.5); ctx.lineTo(13, -4.2); ctx.stroke();
      [[-5.5, 1.0, "#FFB0C4", "#D86A88"], [0.6, -0.7, "#FFFDF6", "#D4CCBE"], [6.8, -2.4, "#A6E28A", "#5CA44C"]].forEach(([dx0, dy0, cHi, cSh]) => {
        const dg = ctx.createRadialGradient(dx0 - 1.2, dy0 - 1.4, 0.6, dx0, dy0, 4.4);
        dg.addColorStop(0, "#FFFFFF"); dg.addColorStop(0.35, cHi); dg.addColorStop(1, cSh);
        ctx.fillStyle = dg; ctx.strokeStyle = holdSoft; ctx.lineWidth = 0.7;
        ctx.beginPath(); ctx.arc(dx0, dy0, 3.9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      });
      ctx.restore();

      ctx.save();
      ctx.translate(9, -3.5);
      const pzG = ctx.createRadialGradient(-2, -4, 1, 0, -1, 10);
      pzG.addColorStop(0, "#FFFDF6"); pzG.addColorStop(0.6, "#FFE6C2"); pzG.addColorStop(1, "#E2A670");
      ctx.fillStyle = pzG; ctx.strokeStyle = holdWarm; ctx.lineWidth = 0.75;
      ctx.beginPath(); ctx.arc(-5.2, 0, 5.4, Math.PI, 0); ctx.quadraticCurveTo(-5.2, 3.2, -10.6, 0); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(5.4, -0.4, 5.2, Math.PI, 0); ctx.quadraticCurveTo(5.4, 2.8, 0.2, -0.4); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#EA523E";
      ctx.beginPath(); ctx.ellipse(-1.2, -1.2, 2.2, 1.6, 0, 0, Math.PI * 2); ctx.ellipse(1.6, -1.2, 2.2, 1.6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#FFE468"; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(-2.2, -1.6); ctx.quadraticCurveTo(0, -0.4, 2.4, -1.6); ctx.moveTo(-1.8, -0.2); ctx.quadraticCurveTo(0, 1.0, 2.0, -0.2); ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.translate(21, 1.5); ctx.rotate(1.15);
      ctx.fillStyle = "#FFF4E4"; ctx.strokeStyle = holdSoft; ctx.lineWidth = 0.7;
      traceUPuffyBox(-2.6, -5.2, 5.2, 9.6, 0.14); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#EA4E5E"; ctx.fillRect(-2.6, -5.8, 5.2, 1.8); ctx.fillRect(-2.4, -1.0, 4.8, 1.6);
      ctx.fillStyle = "#7A4828"; ctx.beginPath(); ctx.arc(0, 4.2, 1.3, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.restore();

      // ---- 5C. GÓC SÀN PHẢI: TẢNG ĐÁ NÓNG NỨT THAN HỒNG (Tập 104) PHỦ VÂN ĐÁ + NƯỚNG BÁNH MÌ PHẾT MỨT ĐỎ! ----
      ctx.save();
      ctx.translate(uRockX, uRockY);
      ctx.scale(uRockSc, uRockSc);
      drawSunsetShadow3(0, 7.0, 26, 6.2, -6, 2);
      ctx.save(); ctx.globalCompositeOperation = "screen";
      const rkHalo = ctx.createRadialGradient(0, -2, 3, 0, -2, 32);
      rkHalo.addColorStop(0, "rgba(255,146,56,0.72)"); rkHalo.addColorStop(0.5, "rgba(232,68,24,0.26)"); rkHalo.addColorStop(1, "rgba(232,68,24,0)");
      ctx.fillStyle = rkHalo; ctx.beginPath(); ctx.arc(0, -2, 32, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      const traceHotRock = () => {
        ctx.beginPath();
        ctx.moveTo(-24, 5.2);
        ctx.bezierCurveTo(-24, -6.5, -12, -12.5, 0, -12.0);
        ctx.bezierCurveTo(13, -11.8, 24, -5.5, 24, 5.2);
        ctx.quadraticCurveTo(0, 9.2, -24, 5.2);
        ctx.closePath();
      };
      const rkG = ctx.createRadialGradient(-4, -6, 2, 0, 0, 26);
      rkG.addColorStop(0, "#523B38"); rkG.addColorStop(0.62, "#322424"); rkG.addColorStop(1, "#1C1416");
      traceHotRock(); ctx.fillStyle = rkG; ctx.fill();
      ctx.save(); traceHotRock(); ctx.clip();
      applyCkTexPat(uTex.pat, -26, -14, 52, 26, 0.28);
      ctx.strokeStyle = "#FF6422"; ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-16, 4); ctx.quadraticCurveTo(-8, -2, 2, 1); ctx.quadraticCurveTo(10, 3, 18, -1);
      ctx.moveTo(-4, -9); ctx.quadraticCurveTo(0, -3, -2, 6);
      ctx.stroke();
      ctx.strokeStyle = "#FFE67A"; ctx.lineWidth = 1.05;
      ctx.stroke();
      ctx.restore();
      traceHotRock(); ctx.strokeStyle = holdWarm; ctx.lineWidth = 0.85; ctx.stroke();

      ctx.save();
      ctx.translate(0, -9.8);
      ctx.fillStyle = "#D49248"; ctx.strokeStyle = holdWarm; ctx.lineWidth = 0.8;
      traceUPuffyBox(-11.5, -4.5, 23.0, 9.0, 0.16); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#FFF4D2";
      traceUPuffyBox(-9.5, -3.2, 19.0, 6.4, 0.12); ctx.fill();
      ctx.fillStyle = "#D83A52";
      ctx.beginPath(); ctx.ellipse(-1, -0.2, 6.8, 2.5, -0.06, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(255,234,240,0.75)";
      ctx.beginPath(); ctx.ellipse(-3.2, -1.0, 2.2, 0.8, -0.1, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.restore();

      // =====================================================================
      // LỚP 6: CHÙM TIA NẮNG HOÀNG HÔN VOLUMETRIC FEATHER 4 CẠNH + VÂN GIẤY MÀU NƯỚC HẬU KỲ
      // =====================================================================
      drawCkCoordinatedLight({
        sunX: uSunX, sunY: uSunY,
        coreRgb: "255,252,216", haloRgb: "255,190,88", beamRgb: "255,232,148",
        beamAlpha: 0.22, rays: [-0.36, -0.14, 0.12, 0.34], topGlowAlpha: 0.18,
      });

      if (typeof releaseCanvas === "function") releaseCanvas(uTex.tile);
      applyCkWatercolorGrain(0x55534199, 0.044, [6, 2, -4]);
    } else if (isCkIce) {
      // =====================================================================
      // 3. MOMONGA (ice) v200 ULTRA — ĐỢT 2 BÌA RỪNG HOA ĐÀO SƯƠNG SỚM GHIBLI × STUDIO PONOC
      //    (Đúng 100% bối cảnh bìa rừng hoa đào sương sớm & Sạp sách cũ Kani-chan trong Chiikawa ·
      //     • Tầng 1: Trời sương sớm 6 mốc xanh băng -> oải hương -> hồng đào · Mây Cumulus Alpha-Offset Backlit Rim có hào quang & bụng bóng oải hương ·
      //     • Tầng 2: Núi tuyết Alpine đa diện có sườn nắng kem-hồng, bóng lam-oải hương, rãnh tuyết couloir & vân đá · Rừng bạch dương mờ có vân vỏ ngang ·
      //       Bóng Dekatsuyo (Tập 27/330) ẩn hiện tinh tế sau thân cây · Cầu gỗ vòm Ghibli có ván sàn, rêu chân cầu & Đèn đá Tōrō phát sáng ấm ·
      //     • Tầng 3: Thảm cỏ rêu bạc hà liền mạch 0 cắt fy phủ vân màu nước PRNG + nắng loang kẽ lá + suối nguồn & bậc đá rêu ·
      //       2 Cây hoa đào cổ thụ Tapered Spline với vỏ có mắt ngang (lenticels), rêu gốc, cành xuyên tán 3D & tán 5 sắc độ sắc nét ·
      //       Chống dãn phè PC 2 rìa: Rìa trái hàng rào gỗ + Bụi Cẩm Tú Cầu 4 cánh chi tiết + Thùng sách gỗ "100円" · Rìa phải tảng đá rêu + dương xỉ rừng ·
      //     • Tầng 4A (Trái — KHÓA KHUNG CHUẨN -39..+35, 0 DÃN PHÈ!): Sạp Sách Cũ 古本 Kani-chan phủ vân gỗ PRNG + bóng AO dưới mái sọc hồng-kem ·
      //       Kệ sách nghiêng tự nhiên · Sách Cấp 4/5 · Kính Lúp đồng (Tập 338) · Cài Càng Cua Hồng (Tập 339–340) · Cơm Chiên Cà Ri Nấm (Tập 337) ·
      //       Móc treo đèn lồng hồng đung đưa 60fps trong merch.js ·
      //     • Tầng 4B (Phải): Gốc cây cổ thụ cắt phẳng phủ rêu & nấm mộc nhĩ · Bát Kem Tươi xoáy 3 tầng có gân bắt kem sắc nét + kẹo bi bạc Arasan (Tập 158/333) ·
      //       Trái đào chín mọng & Onigiri rong biển (Tập 265–275) · Gương soi viền bạc chạm nơ · Cụm Nấm phát sáng sinh học 3 màu (Tập 272) ·
      //     • Tầng 5: Thềm ván gỗ nối sạp sách + Hạt vỏ cứng nứt (Tập 56) + Hồ Suối Bìa Rừng PHẢN CHIẾU THẬT CẮT LÁT SÓNG 1.5px + sóng đôi 3D + lá sen & hoa nước!)
      // =====================================================================
      const MM = getChiikawaSceneMetrics(w, h);
      const {
        unit, spread, mSunX, mSunY,
        mShopX, mShopY, mShopSc, mLanternX, mLanternY,
        mCreamX, mCreamY, mCreamSc, mShroomX, mShroomY,
        mDekaX, mDekaY, mChimeX, mChimeY,
        mDeckW, mRightBankX, mMirrorX, mMirrorY, mMirrorRx, mMirrorRy,
      } = MM;

      let mRng = 0x4D4F4D4F;
      const mRand = () => {
        mRng = (mRng * 1664525 + 1013904223) >>> 0;
        return mRng / 4294967296;
      };

      const holdIce = "rgba(74, 72, 108, 0.44)";
      const holdIceSoft = "rgba(104, 102, 142, 0.26)";
      const holdWood = "rgba(92, 62, 54, 0.46)";
      const mTex = createCkTexTile(0x4D4F4D99, [-3, 2, 6], "rgba(58, 52, 88, 0.22)", 18);
      const mNoise = (t, off = 0) =>
        Math.sin(t * 5.6 + off) * 0.52 + Math.sin(t * 13.4 + off * 1.9) * 0.30 + Math.cos(t * 24.1 + off * 2.3) * 0.18;

      // Helper 1: Hình khối bo phồng kiểu vẽ tay Ghibli (0 góc cạnh vector cứng)
      const traceMPuffyBox = (x, y, bw, bh, bulge = 0.08) => {
        const bx = bw * bulge;
        const by = bh * bulge;
        const r = Math.min(bw, bh) * 0.22;
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.quadraticCurveTo(x + bw * 0.5, y - by, x + bw - r, y);
        ctx.quadraticCurveTo(x + bw + bx * 0.35, y, x + bw, y + r);
        ctx.quadraticCurveTo(x + bw + bx, y + bh * 0.5, x + bw, y + bh - r);
        ctx.quadraticCurveTo(x + bw + bx * 0.35, y + bh, x + bw - r, y + bh);
        ctx.quadraticCurveTo(x + bw * 0.5, y + bh + by, x + r, y + bh);
        ctx.quadraticCurveTo(x - bx * 0.35, y + bh, x, y + bh - r);
        ctx.quadraticCurveTo(x - bx, y + bh * 0.5, x, y + r);
        ctx.quadraticCurveTo(x - bx * 0.35, y, x + r, y);
        ctx.closePath();
      };

      // Helper 2: Tapered Spline tính vector pháp tuyến cho thân & cành hoa đào
      const mSampleCubic = (p0, c1, c2, p1, steps = 14) => {
        const pts = [];
        for (let i = 0; i <= steps; i++) {
          const t = i / steps, it = 1 - t;
          pts.push([
            it * it * it * p0[0] + 3 * it * it * t * c1[0] + 3 * it * t * t * c2[0] + t * t * t * p1[0],
            it * it * it * p0[1] + 3 * it * it * t * c1[1] + 3 * it * t * t * c2[1] + t * t * t * p1[1],
          ]);
        }
        return pts;
      };
      const mTraceTapered = (pts, wStart, wEnd) => {
        const n = pts.length;
        const left = [], right = [];
        for (let i = 0; i < n; i++) {
          const prev = pts[Math.max(0, i - 1)];
          const next = pts[Math.min(n - 1, i + 1)];
          const tx = next[0] - prev[0], ty = next[1] - prev[1];
          const len = Math.hypot(tx, ty) || 1;
          const nx = -ty / len, ny = tx / len;
          const u = i / (n - 1);
          const hw = (wStart * (1 - u) + wEnd * u) * 0.5;
          left.push([pts[i][0] + nx * hw, pts[i][1] + ny * hw]);
          right.push([pts[i][0] - nx * hw, pts[i][1] - ny * hw]);
        }
        ctx.beginPath();
        ctx.moveTo(left[0][0], left[0][1]);
        for (let i = 1; i < n; i++) ctx.lineTo(left[i][0], left[i][1]);
        for (let i = n - 1; i >= 0; i--) ctx.lineTo(right[i][0], right[i][1]);
        ctx.closePath();
      };

      // Helper 3: Bông hoa đào 5 cánh có khía chữ V mềm + nhụy vàng kem sắc nét
      const drawIceSakura = (fx, fy0, fr, rot = 0) => {
        ctx.save();
        ctx.translate(fx, fy0);
        ctx.rotate(rot);
        for (let p = 0; p < 5; p++) {
          ctx.save();
          ctx.rotate((p * Math.PI * 2) / 5);
          ctx.fillStyle = p % 2 === 0 ? "#FFD8EA" : "#FFF2F8";
          ctx.strokeStyle = "rgba(186, 108, 148, 0.34)";
          ctx.lineWidth = 0.55;
          ctx.beginPath();
          ctx.moveTo(0, -fr * 0.14);
          ctx.bezierCurveTo(-fr * 0.44, -fr * 0.44, -fr * 0.38, -fr * 1.02, -fr * 0.08, -fr * 0.96);
          ctx.lineTo(0, -fr * 0.80);
          ctx.lineTo(fr * 0.08, -fr * 0.96);
          ctx.bezierCurveTo(fr * 0.38, -fr * 1.02, fr * 0.44, -fr * 0.44, 0, -fr * 0.14);
          ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.restore();
        }
        ctx.fillStyle = "#F486A8";
        ctx.beginPath(); ctx.arc(0, 0, fr * 0.20, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#FFF4B2";
        ctx.beginPath(); ctx.arc(-fr * 0.05, -fr * 0.05, fr * 0.11, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      };

      // Helper 4: Bóng đổ 3 lớp (đổ xéo về PHẢI-DƯỚI vì nắng sớm ở TRÊN-TRÁI `mSunX, mSunY`!)
      const drawForestShadow3 = (sx, sy, rxB, ryB, castLen = 18) => {
        ctx.save();
        ctx.translate(sx + castLen * 0.34, sy + 1.5);
        ctx.scale(1, Math.max(0.22, (ryB * 1.25) / Math.max(1, rxB + castLen * 0.58)));
        const cG = ctx.createRadialGradient(0, 0, rxB * 0.14, 0, 0, rxB + castLen * 0.62);
        cG.addColorStop(0, "rgba(38, 76, 74, 0.38)");
        cG.addColorStop(0.62, "rgba(44, 86, 80, 0.14)");
        cG.addColorStop(1, "rgba(44, 86, 80, 0)");
        ctx.fillStyle = cG;
        ctx.beginPath(); ctx.arc(0, 0, rxB + castLen * 0.62, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        const aoG = ctx.createRadialGradient(sx, sy, rxB * 0.10, sx, sy, rxB * 1.04);
        aoG.addColorStop(0, "rgba(28, 60, 62, 0.48)");
        aoG.addColorStop(0.65, "rgba(34, 70, 68, 0.16)");
        aoG.addColorStop(1, "rgba(34, 70, 68, 0)");
        ctx.fillStyle = aoG;
        ctx.beginPath(); ctx.ellipse(sx, sy, rxB * 1.04, ryB * 0.94, 0, 0, Math.PI * 2); ctx.fill();

        ctx.fillStyle = "rgba(20, 46, 52, 0.50)";
        ctx.beginPath(); ctx.ellipse(sx, sy + 0.5, rxB * 0.72, ryB * 0.44, 0, 0, Math.PI * 2); ctx.fill();
      };

      const drawForestMist = (mx0, my0, rxM, ryM, rgb, alpha) => {
        ctx.save();
        ctx.translate(mx0, my0);
        ctx.scale(1, ryM / Math.max(1, rxM));
        const mg = ctx.createRadialGradient(0, 0, 2, 0, 0, rxM);
        mg.addColorStop(0, `rgba(${rgb}, ${alpha.toFixed(3)})`);
        mg.addColorStop(0.55, `rgba(${rgb}, ${(alpha * 0.38).toFixed(3)})`);
        mg.addColorStop(1, `rgba(${rgb}, 0)`);
        ctx.fillStyle = mg;
        ctx.beginPath(); ctx.arc(0, 0, rxM, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      };

      // Helper 5: Lá dương xỉ rừng Ghibli (dùng lấp rìa & ôm chân đá rêu, gốc cây!)
      const drawForestFern = (fx, fy0, sc, angle = -0.35, colDark = "#347862", colLit = "#6EC2A2") => {
        ctx.save();
        ctx.translate(fx, fy0);
        ctx.rotate(angle);
        ctx.scale(sc, sc);
        ctx.strokeStyle = colDark;
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(3, -10, 1.5, -21);
        ctx.stroke();
        for (let i = 1; i <= 6; i++) {
          const u = i / 7;
          const sy = -u * 19.5;
          const sx = Math.sin(u * Math.PI) * 1.6;
          const lw = (1 - u * 0.65) * 5.2;
          ctx.fillStyle = i >= 4 ? colLit : colDark;
          ctx.beginPath(); ctx.ellipse(sx - lw * 0.72, sy, lw, 1.45, -0.36, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.ellipse(sx + lw * 0.72, sy - 0.5, lw, 1.45, 0.36, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      };

      // =====================================================================
      // LỚP 1: BẦU TRỜI SƯƠNG SỚM BÌA RỪNG GHIBLI 6 MỐC (XANH BĂNG TRONG -> OẢI HƯƠNG -> HỒNG ĐÀO SÁNG) + MÂY ALPHA-OFFSET BACKLIT RIM
      // =====================================================================
      const skyG = ctx.createLinearGradient(0, 0, 0, fy * 0.90);
      skyG.addColorStop(0, "#6EB2EC");
      skyG.addColorStop(0.24, "#96CEF8");
      skyG.addColorStop(0.50, "#CBE8FD");
      skyG.addColorStop(0.74, "#E9ECFA");
      skyG.addColorStop(0.90, "#FCE2EE");
      skyG.addColorStop(1, "#FFF1EC");
      ctx.fillStyle = skyG;
      ctx.fillRect(0, 0, w, fy);

      // Mặt trời sương sớm dịu nhẹ phía trên-trái (nguồn sáng chính thống nhất toàn cảnh!)
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      const sunHalo = ctx.createRadialGradient(mSunX, mSunY, 6, mSunX, mSunY, Math.max(w * 0.54, 240));
      sunHalo.addColorStop(0, "rgba(255, 255, 250, 0.96)");
      sunHalo.addColorStop(0.20, "rgba(255, 246, 234, 0.60)");
      sunHalo.addColorStop(0.52, "rgba(218, 240, 255, 0.24)");
      sunHalo.addColorStop(1, "rgba(218, 240, 255, 0)");
      ctx.fillStyle = sunHalo;
      ctx.fillRect(0, 0, w, fy);
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath(); ctx.arc(mSunX, mSunY, 12.5 * Math.min(unit, 1.18), 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // Mây cirrus mảnh tầng cao
      drawCkCirrusWisps([
        [cx - spread * 0.50, fy * 0.10, Math.min(w * 0.24, 175), 6.5, -0.04, 0.84],
        [cx + spread * 0.52, fy * 0.12, Math.min(w * 0.22, 165), 6.2, 0.03, 0.78],
      ], "255,252,255", 0.36);

      // Mây sương sớm Alpha-Offset Backlit Rim (hào quang nắng sớm + bụng bóng oải hương-hồng đào + viền backlit tinh khôi!)
      const drawIceAlphaCloud = (clx, cly, sc, variant = 0, sunDir = -1, alpha = 0.92) => {
        const puffs =
          variant === 1
            ? [[-52, 11, 17], [-34, 3, 23], [-14, -7, 28], [8, -11, 26], [28, -3, 22], [46, 6, 17], [-20, 12, 21], [6, 12, 24], [28, 12, 20]]
            : variant === 2
            ? [[-44, 10, 15], [-22, 1, 21], [0, -8, 25], [20, -2, 21], [38, 6, 16], [-12, 11, 19], [12, 11, 20]]
            : [[-56, 11, 17], [-36, 3, 24], [-14, -6, 28], [6, -13, 32], [28, -5, 25], [46, 4, 20], [58, 10, 14], [-26, 12, 22], [0, 12, 26], [24, 12, 22]];
        const cw = 250, ch = 122, cx0 = 125, cy0 = 70;

        const maskC = document.createElement("canvas");
        maskC.width = cw; maskC.height = ch;
        const mctx = maskC.getContext("2d");
        mctx.translate(cx0, cy0);
        for (let i = 0; i < puffs.length; i++) {
          const [px0, py0, pr] = puffs[i];
          const pg = mctx.createRadialGradient(px0, py0, pr * 0.14, px0, py0, pr * 1.18);
          pg.addColorStop(0, "rgba(255,255,255,1)"); pg.addColorStop(0.54, "rgba(255,255,255,0.92)");
          pg.addColorStop(0.82, "rgba(255,255,255,0.42)"); pg.addColorStop(1, "rgba(255,255,255,0)");
          mctx.fillStyle = pg; mctx.beginPath(); mctx.arc(px0, py0, pr * 1.18, 0, Math.PI * 2); mctx.fill();
        }
        mctx.globalCompositeOperation = "destination-in";
        const cutG = mctx.createLinearGradient(0, -52, 0, 30);
        cutG.addColorStop(0, "rgba(0,0,0,1)"); cutG.addColorStop(0.76, "rgba(0,0,0,1)");
        cutG.addColorStop(0.92, "rgba(0,0,0,0.40)"); cutG.addColorStop(1, "rgba(0,0,0,0)");
        mctx.fillStyle = cutG; mctx.fillRect(-cx0, -cy0, cw, ch);

        const rimC = document.createElement("canvas");
        rimC.width = cw; rimC.height = ch;
        const rctx = rimC.getContext("2d");
        rctx.drawImage(maskC, 0, 0);
        rctx.globalCompositeOperation = "source-in";
        rctx.fillStyle = "rgba(255, 254, 255, 0.98)";
        rctx.fillRect(0, 0, cw, ch);
        rctx.globalCompositeOperation = "destination-out";
        rctx.drawImage(maskC, -sunDir * 3.8, 4.8);

        const bodyC = document.createElement("canvas");
        bodyC.width = cw; bodyC.height = ch;
        const bctx = bodyC.getContext("2d");
        bctx.drawImage(maskC, 0, 0);
        bctx.globalCompositeOperation = "source-in";
        const bG = bctx.createLinearGradient(0, cy0 - 44, 0, cy0 + 24);
        bG.addColorStop(0, "#FFFFFF");
        bG.addColorStop(0.46, "#F6F7FE");
        bG.addColorStop(0.78, "#D4DCFA");
        bG.addColorStop(1, "#F0CFE4");
        bctx.fillStyle = bG; bctx.fillRect(0, 0, cw, ch);

        bctx.globalCompositeOperation = "source-atop";
        const belSh = bctx.createLinearGradient(0, cy0 - 8, 0, cy0 + 24);
        belSh.addColorStop(0, "rgba(116, 126, 182, 0)");
        belSh.addColorStop(0.55, "rgba(128, 138, 196, 0.24)");
        belSh.addColorStop(1, "rgba(252, 206, 226, 0.26)");
        bctx.fillStyle = belSh; bctx.fillRect(0, 0, cw, ch);

        const drawW = cw * sc * 0.72, drawH = ch * sc * 0.72;
        const dx0 = clx - drawW * 0.5, dy0 = cly - drawH * 0.56;
        ctx.save();
        ctx.globalAlpha = alpha;
        // Hào quang sương sớm dịu sau lưng cụm mây
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        ctx.translate(clx + sunDir * 5 * sc, cly - 5 * sc);
        ctx.scale(1.0, 0.46);
        const cgH = ctx.createRadialGradient(0, 0, 4 * sc, 0, 0, 68 * sc);
        cgH.addColorStop(0, "rgba(255, 250, 254, 0.36)");
        cgH.addColorStop(0.55, "rgba(222, 240, 255, 0.14)");
        cgH.addColorStop(1, "rgba(222, 240, 255, 0)");
        ctx.fillStyle = cgH; ctx.beginPath(); ctx.arc(0, 0, 68 * sc, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        ctx.drawImage(bodyC, dx0, dy0, drawW, drawH);
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        ctx.globalAlpha = alpha * 0.88;
        ctx.drawImage(rimC, dx0, dy0, drawW, drawH);
        ctx.restore();
        ctx.restore();

        if (typeof releaseCanvas === "function") {
          releaseCanvas(maskC); releaseCanvas(rimC); releaseCanvas(bodyC);
        }
      };

      const mClSc = Math.min(unit * 0.94, 1.18);
      drawIceAlphaCloud(cx + spread * 0.18, fy * 0.19, 0.96 * mClSc, 0, -1, 0.92);
      drawIceAlphaCloud(cx - spread * 0.42, fy * 0.28, 0.88 * mClSc, 1, 1, 0.86);
      if (MM.isWide) {
        drawIceAlphaCloud(w * 0.85, fy * 0.29, 0.82 * mClSc, 2, -1, 0.82);
        drawIceAlphaCloud(w * 0.14, fy * 0.20, 0.78 * mClSc, 2, 1, 0.80);
      }
      // (Đàn chim rừng sương sớm 6-frame vỗ cánh bay 60fps mượt trong merch.js!)

      // =====================================================================
      // LỚP 2: CẢNH XA RỪNG SÂU ĐA TẦNG (NÚI TUYẾT ALPINE ĐA DIỆN · RẶNG ANH ĐÀO MỜ · RỪNG BẠCH DƯƠNG CÓ VÂN VỎ · BÓNG DEKATSUYO · CẦU GỖ & ĐÈN ĐÁ TŌRŌ!)
      // =====================================================================
      // 2A. Rặng núi Alpine băng-oải hương đa diện có sườn tuyết nắng kem-hồng, sườn bóng lam-tím, rãnh tuyết & vân đá!
      const iceMtPts = [];
      for (let i = 0; i <= 28; i++) {
        const u = i / 28;
        const dip = Math.exp(-Math.pow((u - 0.50) / 0.23, 2)) * (fy * 0.072);
        const py0 = fy * 0.355 + dip + mNoise(u * 4.5, 1.7) * (fy * 0.048);
        iceMtPts.push([u * w, py0]);
      }
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, fy);
      iceMtPts.forEach(([px0, py0]) => ctx.lineTo(px0, py0));
      ctx.lineTo(w, fy); ctx.closePath();
      const iceMtG = ctx.createLinearGradient(0, fy * 0.27, 0, fy * 0.66);
      iceMtG.addColorStop(0, "rgba(136, 168, 214, 0.74)");
      iceMtG.addColorStop(0.50, "rgba(178, 198, 234, 0.56)");
      iceMtG.addColorStop(1, "rgba(238, 240, 252, 0.16)");
      ctx.fillStyle = iceMtG;
      ctx.fill();
      ctx.clip();

      // Tìm đúng các đỉnh nhô thật (local peaks) của dãy núi tuyết & đổ diện sáng/bóng theo sống núi xiên chéo tự nhiên (0 đường sọc dọc cứng!)
      for (let pi = 2; pi <= 26; pi++) {
        const [pkX, pkY] = iceMtPts[pi];
        if (pkY > iceMtPts[pi - 1][1] || pkY > iceMtPts[pi + 1][1]) continue;
        const [lfX, lfY] = iceMtPts[Math.max(0, pi - 3)];
        const [rtX, rtY] = iceMtPts[Math.min(28, pi + 3)];
        const ridgeBotX = pkX + 14 * unit;
        const ridgeBotY = pkY + 54 * unit;

        const litF = ctx.createLinearGradient(pkX, pkY, lfX, ridgeBotY);
        litF.addColorStop(0, "rgba(255, 253, 255, 0.44)");
        litF.addColorStop(0.50, "rgba(255, 240, 248, 0.16)");
        litF.addColorStop(1, "rgba(232, 240, 252, 0)");
        ctx.fillStyle = litF;
        ctx.beginPath();
        ctx.moveTo(pkX, pkY);
        ctx.lineTo(lfX, lfY);
        ctx.lineTo(lfX - 16 * unit, ridgeBotY);
        ctx.quadraticCurveTo(pkX + 4 * unit, pkY + 26 * unit, ridgeBotX, ridgeBotY);
        ctx.closePath(); ctx.fill();

        const shF = ctx.createLinearGradient(pkX, pkY, rtX, ridgeBotY);
        shF.addColorStop(0, "rgba(104, 126, 178, 0.20)");
        shF.addColorStop(0.55, "rgba(128, 148, 198, 0.08)");
        shF.addColorStop(1, "rgba(154, 174, 214, 0)");
        ctx.fillStyle = shF;
        ctx.beginPath();
        ctx.moveTo(pkX, pkY);
        ctx.quadraticCurveTo(pkX + 4 * unit, pkY + 26 * unit, ridgeBotX, ridgeBotY);
        ctx.lineTo(rtX + 18 * unit, ridgeBotY);
        ctx.lineTo(rtX, rtY);
        ctx.closePath(); ctx.fill();
      }
      applyCkTexPat(mTex.pat, 0, fy * 0.27, w, fy * 0.40, 0.12);
      ctx.restore();

      // Viền nắng sớm mảnh chạy dọc sống núi tuyết xa
      ctx.strokeStyle = "rgba(255, 252, 255, 0.56)"; ctx.lineWidth = 0.95;
      ctx.beginPath();
      iceMtPts.forEach(([px0, py0], i) => { if (i === 0) ctx.moveTo(px0, py0); else ctx.lineTo(px0, py0); });
      ctx.stroke();

      // Dải sương chân núi tách dãy tuyết Alpine khỏi rừng xa
      drawForestMist(cx, fy * 0.50, Math.max(w * 0.58, 340), fy * 0.085, "246,248,255", 0.46);

      // 2B. Tầng rừng xa nhất (xanh oải hương mờ sương + các cụm tán anh đào hồng phấn đa lớp!)
      const farWoodG = ctx.createLinearGradient(0, fy * 0.38, 0, fy * 0.78);
      farWoodG.addColorStop(0, "rgba(132, 168, 210, 0.70)");
      farWoodG.addColorStop(0.55, "rgba(158, 190, 222, 0.54)");
      farWoodG.addColorStop(1, "rgba(216, 234, 246, 0.24)");
      ctx.fillStyle = farWoodG;
      ctx.beginPath();
      ctx.moveTo(0, fy);
      ctx.lineTo(0, fy * 0.53);
      const farSteps = 18;
      for (let i = 0; i <= farSteps; i++) {
        const fx0 = (w * i) / farSteps;
        const centerDip = Math.exp(-Math.pow((fx0 - cx) / Math.max(w * 0.22, 95), 2)) * (fy * 0.145);
        const canopyY = fy * (0.435 + (i % 2 === 0 ? -0.036 : 0.024)) + centerDip;
        ctx.quadraticCurveTo(fx0 - w / (farSteps * 2), canopyY - 11.5 * unit, fx0, canopyY);
      }
      ctx.lineTo(w, fy); ctx.closePath(); ctx.fill();

      // Cụm tán hoa đào hồng xa mờ trong sương 3 sắc độ kẹp dọc khe rừng
      const drawFarForestClump = (tx, ty, sc, cSh, cBase, cLit) => {
        ctx.save(); ctx.translate(tx, ty); ctx.scale(sc, sc);
        [[-8.5, 1.5, 7.6], [0, -3.8, 9.6], [8.5, 1.0, 7.4]].forEach(([ox, oy, rr]) => {
          ctx.fillStyle = cSh; ctx.beginPath(); ctx.arc(ox + 1.0, oy + 1.4, rr, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = cBase; ctx.beginPath(); ctx.arc(ox, oy, rr * 0.96, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = cLit; ctx.beginPath(); ctx.arc(ox - rr * 0.24, oy - rr * 0.26, rr * 0.54, 0, Math.PI * 2); ctx.fill();
        });
        ctx.restore();
      };
      [
        [cx - spread * 0.58, fy * 0.51, 0.90 * unit, "rgba(196,142,178,0.58)", "rgba(230,178,208,0.74)", "rgba(255,234,246,0.86)"],
        [cx - spread * 0.25, fy * 0.59, 0.72 * unit, "rgba(198,146,182,0.54)", "rgba(232,182,212,0.70)", "rgba(255,238,248,0.84)"],
        [cx + spread * 0.24, fy * 0.58, 0.74 * unit, "rgba(196,142,178,0.54)", "rgba(230,178,208,0.70)", "rgba(255,236,246,0.84)"],
        [cx + spread * 0.58, fy * 0.50, 0.92 * unit, "rgba(192,138,174,0.58)", "rgba(228,174,206,0.74)", "rgba(255,234,246,0.86)"],
      ].forEach(([tx, ty, tsc, c0, c1, c2]) => drawFarForestClump(tx, ty, tsc, c0, c1, c2));

      // Các tán cây anh đào & thông sương sớm hoàn chỉnh 2 bên sườn đồi xa (thân mảnh nằm GỌN DƯỚI tán lá tròn mềm, tuyệt đối KHÔNG dựng cột trọc chọc lên trời!)
      const drawMistyForestTree = (tx, baseY, sc, isPink = false) => {
        ctx.save();
        ctx.translate(tx, baseY);
        ctx.scale(sc, sc);
        // Thân cây mảnh uốn nhẹ khuất gọn dưới tán lá (cao đúng bằng tâm tán, không bao giờ lòi lên trên!)
        ctx.strokeStyle = isPink ? "rgba(118, 108, 146, 0.42)" : "rgba(92, 126, 146, 0.40)";
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(0, 2);
        ctx.quadraticCurveTo(1.2, -7, 0.4, -15);
        ctx.stroke();
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(0.6, -10); ctx.lineTo(-4.8, -15.5);
        ctx.moveTo(0.6, -11); ctx.lineTo(5.2, -16.0);
        ctx.stroke();
        // Tán cây tròn mềm 3 lớp màu nước hòa sương (bóng dịu -> thân tán -> bắt nắng sớm trên-trái)
        const cSh   = isPink ? "rgba(186, 142, 182, 0.56)" : "rgba(116, 166, 178, 0.54)";
        const cBase = isPink ? "rgba(232, 184, 214, 0.72)" : "rgba(154, 206, 202, 0.68)";
        const cLit  = isPink ? "rgba(255, 236, 248, 0.86)" : "rgba(222, 246, 240, 0.82)";
        [[-7.8, -16.5, 7.6], [7.6, -16.0, 7.2], [0, -22.0, 9.6], [-2.4, -14.8, 7.0], [3.2, -14.4, 6.8]].forEach(([ox, oy, rr]) => {
          ctx.fillStyle = cSh;   ctx.beginPath(); ctx.arc(ox + 1.1, oy + 1.5, rr, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = cBase; ctx.beginPath(); ctx.arc(ox, oy, rr * 0.95, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = cLit;  ctx.beginPath(); ctx.arc(ox - rr * 0.26, oy - rr * 0.28, rr * 0.52, 0, Math.PI * 2); ctx.fill();
        });
        ctx.restore();
      };
      [
        [cx - spread * 0.92, fy * 0.65, 0.96 * unit, true],
        [cx - spread * 0.64, fy * 0.67, 0.84 * unit, false],
        [cx - spread * 0.38, fy * 0.70, 0.72 * unit, true],
        [cx + spread * 0.34, fy * 0.70, 0.70 * unit, false],
        [cx + spread * 0.62, fy * 0.67, 0.84 * unit, true],
        [cx + spread * 0.90, fy * 0.65, 0.94 * unit, false],
      ].forEach(([tx, ty, tsc, isPk]) => drawMistyForestTree(tx, ty, tsc, isPk));

      // BÓNG SỪNG & BỜM MỜ ẢO CỦA DEKATSUYO (Canon Tập 27 & 330) ẩn hiện tinh tế sau thân cây rừng sâu bên phải!
      ctx.save();
      ctx.translate(mDekaX, mDekaY);
      ctx.scale(unit * 0.96, unit * 0.96);
      // Hào quang sương tím mờ bao quanh dáng to lớn của Dekatsuyo
      const dkAura = ctx.createRadialGradient(0, -4, 4, 0, -2, 30);
      dkAura.addColorStop(0, "rgba(136, 128, 182, 0.24)");
      dkAura.addColorStop(1, "rgba(136, 128, 182, 0)");
      ctx.fillStyle = dkAura; ctx.beginPath(); ctx.arc(0, -2, 30, 0, Math.PI * 2); ctx.fill();

      ctx.globalAlpha = 0.30;
      ctx.fillStyle = "#6C6A98";
      ctx.beginPath();
      ctx.ellipse(0, 15, 19.5, 23, 0, Math.PI, 0);
      ctx.arc(0, -8, 14.0, 0, Math.PI * 2);
      // 2 chiếc sừng cong uy nghi đặc trưng Dekatsuyo
      ctx.moveTo(-9.5, -18); ctx.quadraticCurveTo(-18, -28, -9, -34); ctx.quadraticCurveTo(-5, -25, -4, -18);
      ctx.moveTo(9.5, -18);  ctx.quadraticCurveTo(18, -28, 9, -34);  ctx.quadraticCurveTo(5, -25, 4, -18);
      ctx.fill();
      // Đôi tai tròn & bờm lông cổ xù mềm
      ctx.fillStyle = "#A89CC8";
      ctx.beginPath();
      ctx.arc(-11.5, 1.5, 5.8, 0, Math.PI * 2); ctx.arc(11.5, 1.5, 5.8, 0, Math.PI * 2);
      ctx.arc(-5.5, 5.2, 6.2, 0, Math.PI * 2); ctx.arc(5.5, 5.2, 6.2, 0, Math.PI * 2);
      ctx.arc(0, 6.5, 7.2, 0, Math.PI * 2);
      ctx.fill();
      // Đôi mắt mờ xa xăm trong sương (thở sáng nhịp chậm ở merch.js!)
      ctx.globalAlpha = 0.42;
      ctx.fillStyle = "#FFF4D6";
      ctx.beginPath(); ctx.ellipse(-4.2, -9.5, 1.5, 1.0, 0.1, 0, Math.PI * 2); ctx.ellipse(4.2, -9.5, 1.5, 1.0, -0.1, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // Lớp sương rừng elip 1 phủ dịu qua rừng xa & bóng Dekatsuyo
      drawForestMist(cx, fy * 0.67, Math.max(w * 0.58, 340), fy * 0.13, "238,246,255", 0.56);

      // Tầng rừng trung cảnh xanh ngọc – bạc hà hai bên bìa rừng có đốm tán lá tròn Ghibli (mở khe thoáng ở giữa!)
      const midCanopyG = ctx.createLinearGradient(0, fy * 0.44, 0, fy * 0.86);
      midCanopyG.addColorStop(0, "#9EDBC2");
      midCanopyG.addColorStop(0.55, "#6AB89A");
      midCanopyG.addColorStop(1, "#489078");
      ctx.fillStyle = midCanopyG;
      ctx.beginPath();
      ctx.moveTo(0, fy);
      ctx.lineTo(0, fy * 0.56);
      ctx.bezierCurveTo(w * 0.14, fy * 0.47, cx - spread * 0.58, fy * 0.57, cx - spread * 0.34, fy * 0.72);
      ctx.lineTo(cx - spread * 0.24, fy);
      ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(w, fy);
      ctx.lineTo(w, fy * 0.54);
      ctx.bezierCurveTo(w * 0.86, fy * 0.46, cx + spread * 0.58, fy * 0.57, cx + spread * 0.34, fy * 0.72);
      ctx.lineTo(cx + spread * 0.24, fy);
      ctx.closePath(); ctx.fill();

      // 2C. CÂY CẦU GỖ VÒM GHIBLI & ĐÈN ĐÁ TŌRŌ PHỦ RÊU BẮC QUA KHE SUỐI RỪNG (vẽ kỹ từng thanh ván, trụ đá, rêu & bóng gầm cầu!)
      const brgX = cx + spread * 0.02;
      const brgY = fy * 0.726;
      ctx.save();
      ctx.translate(brgX, brgY);
      ctx.scale(unit * 0.74, unit * 0.74);
      ctx.globalAlpha = 0.90;
      // Bóng gầm cầu tối đổ xuống dòng suối nguồn ngay bên dưới
      ctx.fillStyle = "rgba(28, 66, 72, 0.36)";
      ctx.beginPath(); ctx.ellipse(0, 7.5, 22, 4.2, 0, 0, Math.PI * 2); ctx.fill();
      // Mố đá rêu 2 đầu cầu
      ctx.fillStyle = "#7C8C96";
      ctx.beginPath(); ctx.roundRect(-29, 2, 7.5, 7, 2); ctx.roundRect(21.5, 2, 7.5, 7, 2); ctx.fill();
      ctx.fillStyle = "#5AA686";
      ctx.beginPath(); ctx.ellipse(-25.5, 2.2, 4.6, 1.8, -0.1, 0, Math.PI * 2); ctx.ellipse(25.0, 2.2, 4.6, 1.8, 0.1, 0, Math.PI * 2); ctx.fill();
      // Thân vòm cầu gỗ 2 sắc độ (mặt trên bắt nắng kem gỗ -> gầm vòm nâu đậm)
      const brG = ctx.createLinearGradient(0, -10, 0, 8);
      brG.addColorStop(0, "#CCA284"); brG.addColorStop(0.48, "#9C7258"); brG.addColorStop(1, "#6E4A3A");
      ctx.fillStyle = brG; ctx.strokeStyle = holdWood; ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(-27, 4); ctx.quadraticCurveTo(0, -10.5, 27, 4);
      ctx.lineTo(27, 8.2); ctx.quadraticCurveTo(0, -4.2, -27, 8.2);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      // Khe ván cầu dọc vòng cung
      ctx.strokeStyle = "rgba(74, 46, 36, 0.36)"; ctx.lineWidth = 0.75;
      for (let bi = -20; bi <= 20; bi += 5) {
        const yArc = -3.4 + (bi * bi) * 0.010;
        ctx.beginPath(); ctx.moveTo(bi, yArc); ctx.lineTo(bi, yArc + 4.2); ctx.stroke();
      }
      // Lan can gỗ 2 tầng & 5 trụ có mũ trụ tròn Giboshi
      ctx.strokeStyle = "#8C624A"; ctx.lineWidth = 1.65;
      ctx.beginPath(); ctx.moveTo(-26, -4.2); ctx.quadraticCurveTo(0, -17.5, 26, -4.2); ctx.stroke();
      ctx.lineWidth = 1.05;
      ctx.beginPath(); ctx.moveTo(-25, 0.2); ctx.quadraticCurveTo(0, -13.0, 25, 0.2); ctx.stroke();
      [-24, -12, 0, 12, 24].forEach((px0) => {
        const pyTop = -10.8 + (px0 * px0) * 0.0112;
        ctx.strokeStyle = "#7C5440"; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(px0, pyTop - 1.2); ctx.lineTo(px0, pyTop + 9.2); ctx.stroke();
        ctx.fillStyle = "#D8B488";
        ctx.beginPath(); ctx.arc(px0, pyTop - 1.8, 1.45, 0, Math.PI * 2); ctx.fill();
      });
      // Đèn đá Tōrō cổ phủ rêu phát ánh vàng ấm đứng bên đầu cầu phải
      const trG = ctx.createRadialGradient(34, -3.5, 0.5, 34, -3.5, 11);
      trG.addColorStop(0, "rgba(255, 248, 200, 0.80)");
      trG.addColorStop(0.52, "rgba(255, 224, 146, 0.28)");
      trG.addColorStop(1, "rgba(255, 224, 146, 0)");
      ctx.fillStyle = trG; ctx.beginPath(); ctx.arc(34, -3.5, 11, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#7D8898"; ctx.fillRect(32.0, -0.5, 4.0, 7.8);
      ctx.fillStyle = "#6C7788"; ctx.fillRect(30.4, 6.2, 7.2, 2.2);
      ctx.fillStyle = "#FFF4BC"; ctx.fillRect(31.6, -4.8, 4.8, 4.2);
      ctx.strokeStyle = "#6C7788"; ctx.lineWidth = 0.7; ctx.strokeRect(31.6, -4.8, 4.8, 4.2);
      ctx.fillStyle = "#727D8E";
      ctx.beginPath(); ctx.moveTo(28.4, -4.6); ctx.quadraticCurveTo(34, -8.8, 39.6, -4.6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#5EA888";
      ctx.beginPath(); ctx.ellipse(31.5, -5.8, 2.6, 1.1, -0.25, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // =====================================================================
      // LỚP 3: THẢM CỎ RÊU BẠC HÀ BÌA RỪNG CHẠY LIỀN MẠCH XUỐNG TẬN ĐÁY h (0 CẮT fy!) + SUỐI RỪNG UỐN LƯỢN + 2 CÂY HOA ĐÀO GHIBLI!
      // =====================================================================
      const forestMeadowY = (px) => {
        const u = px / Math.max(1, w);
        const sideLift = Math.pow(Math.abs(u - 0.5) * 2, 1.8) * (fy * 0.045);
        return fy * 0.745 - sideLift + Math.sin(u * Math.PI * 2.1 - 0.4) * (fy * 0.014);
      };
      const traceForestFloor = () => {
        ctx.beginPath();
        ctx.moveTo(0, h + 2);
        for (let i = 0; i <= 38; i++) {
          const px0 = (i / 38) * w;
          ctx.lineTo(px0, forestMeadowY(px0));
        }
        ctx.lineTo(w, h + 2);
        ctx.closePath();
      };

      ctx.save();
      traceForestFloor();
      const meadowG = ctx.createLinearGradient(0, fy * 0.70, 0, h);
      meadowG.addColorStop(0, "#A6E0C4");
      meadowG.addColorStop(0.32, "#7DC6A6");
      meadowG.addColorStop(0.66, "#5AA68A");
      meadowG.addColorStop(1, "#3A7C66");
      ctx.fillStyle = meadowG; ctx.fill();
      ctx.clip();

      // Phủ vân rêu màu nước PRNG mượt lên toàn bộ mặt đất rừng
      applyCkTexPat(mTex.pat, 0, fy * 0.68, w, h - fy * 0.68, 0.16);

      // Vệt nắng sớm sáng rực lọt khe giữa 2 tán đào + bóng râm tán đào dịu 2 bên rìa
      const clearLight = ctx.createRadialGradient(cx - spread * 0.08, fy * 0.78, 8, cx, fy * 0.88, Math.max(w * 0.46, 200));
      clearLight.addColorStop(0, "rgba(255, 253, 238, 0.38)");
      clearLight.addColorStop(0.55, "rgba(206, 246, 224, 0.16)");
      clearLight.addColorStop(1, "rgba(206, 246, 224, 0)");
      ctx.fillStyle = clearLight;
      ctx.fillRect(0, fy * 0.68, w, h - fy * 0.68);

      // Các đốm nắng sớm (dappled forest sunlight) mềm trên thảm rêu
      [
        [cx - spread * 0.26, fy * 0.83, 24 * unit, 6.5 * unit],
        [cx + spread * 0.24, fy * 0.85, 22 * unit, 6.0 * unit],
        [cx - spread * 0.06, fy * 0.90, 26 * unit, 7.2 * unit],
      ].forEach(([dx0, dy0, rx0, ry0]) => {
        const dpG = ctx.createRadialGradient(dx0, dy0, 1, dx0, dy0, rx0);
        dpG.addColorStop(0, "rgba(255, 254, 240, 0.30)");
        dpG.addColorStop(1, "rgba(255, 254, 240, 0)");
        ctx.fillStyle = dpG;
        ctx.beginPath(); ctx.ellipse(dx0, dy0, rx0, ry0, -0.06, 0, Math.PI * 2); ctx.fill();
      });

      // Dòng suối nguồn uốn chữ S từ dưới gầm cầu gỗ xa dẫn thẳng vào Hồ Suối tiền cảnh (có viền bờ rêu lõm & vệt nước bạc!)
      ctx.save();
      const traceUpstream = () => {
        ctx.beginPath();
        ctx.moveTo(brgX - 9.5 * unit, brgY + 4);
        ctx.bezierCurveTo(brgX - 24 * unit, fy * 0.82, mMirrorX + 18 * unit, fy * 0.90, mMirrorX - 24 * unit, mMirrorY - mMirrorRy * 0.80);
        ctx.lineTo(mMirrorX + 22 * unit, mMirrorY - mMirrorRy * 0.80);
        ctx.bezierCurveTo(mMirrorX + 34 * unit, fy * 0.90, brgX - 6 * unit, fy * 0.82, brgX + 10.5 * unit, brgY + 4);
        ctx.closePath();
      };
      traceUpstream();
      ctx.strokeStyle = "rgba(38, 86, 74, 0.42)"; ctx.lineWidth = 3.2; ctx.stroke();
      const upStrmG = ctx.createLinearGradient(brgX, brgY + 4, mMirrorX, mMirrorY - mMirrorRy * 0.85);
      upStrmG.addColorStop(0, "rgba(182, 232, 254, 0.78)");
      upStrmG.addColorStop(0.50, "rgba(128, 202, 244, 0.88)");
      upStrmG.addColorStop(1, "rgba(86, 168, 224, 0.66)");
      ctx.fillStyle = upStrmG;
      ctx.fill();
      // 2 sợi ánh sáng bạc lướt theo dòng suối nguồn
      ctx.strokeStyle = "rgba(255, 254, 255, 0.74)"; ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(brgX - 1 * unit, brgY + 5);
      ctx.bezierCurveTo(brgX - 16 * unit, fy * 0.82, mMirrorX + 23 * unit, fy * 0.90, mMirrorX - 3 * unit, mMirrorY - mMirrorRy * 0.85);
      ctx.stroke();
      ctx.strokeStyle = "rgba(255, 236, 246, 0.56)"; ctx.lineWidth = 0.75;
      ctx.beginPath();
      ctx.moveTo(brgX + 4 * unit, brgY + 7);
      ctx.bezierCurveTo(brgX - 11 * unit, fy * 0.83, mMirrorX + 27 * unit, fy * 0.90, mMirrorX + 5 * unit, mMirrorY - mMirrorRy * 0.85);
      ctx.stroke();
      ctx.restore();

      // Phiến đá bước rêu nối từ Sạp Sách Kani-chan vòng ra bờ suối & gốc cây kem
      [
        [cx - spread * 0.36, fy * 0.84, 6.2 * unit, 2.3 * unit, -0.18],
        [cx - spread * 0.24, fy * 0.89, 6.8 * unit, 2.5 * unit, -0.08],
        [cx - spread * 0.32, fy * 0.95, 7.2 * unit, 2.6 * unit, 0.12],
        [cx + spread * 0.34, fy * 0.88, 6.4 * unit, 2.3 * unit, 0.14],
      ].forEach(([sx0, sy0, rx0, ry0, rot]) => {
        ctx.save(); ctx.translate(sx0, sy0); ctx.rotate(rot);
        ctx.fillStyle = "rgba(38, 80, 68, 0.28)";
        ctx.beginPath(); ctx.ellipse(0.6, 1.1, rx0 * 1.06, ry0, 0, 0, Math.PI * 2); ctx.fill();
        const stG = ctx.createLinearGradient(-rx0, -ry0, rx0, ry0);
        stG.addColorStop(0, "#F6F4F8"); stG.addColorStop(0.65, "#DCE2EA"); stG.addColorStop(1, "#BAC6D4");
        ctx.fillStyle = stG;
        ctx.beginPath(); ctx.ellipse(0, 0, rx0, ry0, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      });

      // Cỏ rêu tự nhiên & cánh hoa đào rụng rải khắp nền rừng (tránh vùng Hồ Suối!)
      for (let i = 0; i < 64; i++) {
        const gx = mRand() * w;
        const gy = forestMeadowY(gx) + 6 + mRand() * (h - fy * 0.74);
        const dF = Math.max(0.35, Math.min(1.12, (gy - fy * 0.74) / (h - fy * 0.74)));
        ctx.strokeStyle = i % 2 === 0 ? "rgba(218, 250, 232, 0.36)" : "rgba(36, 88, 72, 0.30)";
        ctx.lineWidth = (0.75 + mRand() * 0.50) * dF;
        ctx.beginPath();
        ctx.moveTo(gx, gy);
        ctx.quadraticCurveTo(gx + (mRand() - 0.5) * 4.2, gy - 4.0 * unit * dF, gx + (mRand() - 0.3) * 5.2, gy - 6.8 * unit * dF);
        ctx.stroke();
      }
      for (let i = 0; i < 24; i++) {
        const px0 = mRand() * w;
        const py0 = fy * 0.78 + mRand() * (h - fy * 0.80);
        if (Math.hypot((px0 - mMirrorX) / Math.max(1, mMirrorRx), (py0 - mMirrorY) / Math.max(1, mMirrorRy)) < 1.12) continue;
        ctx.fillStyle = i % 2 === 0 ? "rgba(255, 194, 218, 0.78)" : "rgba(255, 236, 245, 0.84)";
        ctx.beginPath(); ctx.ellipse(px0, py0, 2.4 * unit, 1.2 * unit, mRand() * Math.PI, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();

      // Viền sáng sương sớm mảnh chạy dọc mép sống thảm cỏ rừng
      ctx.strokeStyle = "rgba(246, 252, 255, 0.46)"; ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let i = 0; i <= 38; i++) {
        const px0 = (i / 38) * w;
        if (i === 0) ctx.moveTo(px0, forestMeadowY(px0)); else ctx.lineTo(px0, forestMeadowY(px0));
      }
      ctx.stroke();

      // Lớp sương sáng elip nhẹ ngay chân cầu gỗ rừng
      drawForestMist(cx, fy * 0.74, Math.max(w * 0.38, 190), fy * 0.058, "255,248,254", 0.46);

      // Helper cụm tán hoa đào Ghibli 5 sắc độ hữu cơ (tầng sâu -> bóng mận -> hồng đào -> hồng phấn -> chỏm nắng sớm + hoa 5 cánh sắc nét!)
      const drawGhibliPeachCluster = (fx0, fy0, fr, idx, mode = "full") => {
        ctx.save();
        ctx.translate(fx0, fy0);
        if (mode === "back") {
          ctx.fillStyle = "#B86692";
          ctx.beginPath();
          ctx.arc(-fr * 0.30, fr * 0.14, fr * 0.58, 0, Math.PI * 2);
          ctx.arc(fr * 0.28, fr * 0.10, fr * 0.60, 0, Math.PI * 2);
          ctx.arc(0, -fr * 0.08, fr * 0.56, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          return;
        }
        // (1) Tầng bóng mận-tím sâu phía dưới-phải (ngược nắng trên-trái!)
        ctx.fillStyle = "#CE709E";
        ctx.beginPath();
        ctx.arc(-fr * 0.24, fr * 0.20, fr * 0.54, 0, Math.PI * 2);
        ctx.arc(fr * 0.32, fr * 0.14, fr * 0.58, 0, Math.PI * 2);
        ctx.arc(fr * 0.04, fr * 0.26, fr * 0.50, 0, Math.PI * 2);
        ctx.fill();
        // (2) Tầng trung gian hồng đào tươi
        ctx.fillStyle = "#FFAEC9";
        ctx.beginPath();
        ctx.arc(-fr * 0.32, fr * 0.04, fr * 0.54, 0, Math.PI * 2);
        ctx.arc(fr * 0.22, -fr * 0.02, fr * 0.58, 0, Math.PI * 2);
        ctx.arc(-fr * 0.02, -fr * 0.18, fr * 0.54, 0, Math.PI * 2);
        ctx.fill();
        // (3) Tầng hồng phấn sáng
        ctx.fillStyle = "#FFD6E8";
        ctx.beginPath();
        ctx.arc(-fr * 0.30, -fr * 0.08, fr * 0.44, 0, Math.PI * 2);
        ctx.arc(fr * 0.10, -fr * 0.16, fr * 0.46, 0, Math.PI * 2);
        ctx.arc(-fr * 0.08, -fr * 0.26, fr * 0.40, 0, Math.PI * 2);
        ctx.fill();
        // (4) Chỏm nắng sương sớm trắng-hồng đón ánh sáng phía trên-trái
        ctx.fillStyle = "#FFF7FA";
        ctx.beginPath();
        ctx.arc(-fr * 0.26, -fr * 0.18, fr * 0.32, 0, Math.PI * 2);
        ctx.arc(fr * 0.06, -fr * 0.28, fr * 0.28, 0, Math.PI * 2);
        ctx.fill();
        // (5) Bông hoa đào 5 cánh sắc gọn & nụ hồng treo rủ
        drawIceSakura((idx % 2 === 0 ? 4.5 : -4.5) * unit, 2 * unit, 3.9 * unit, idx * 0.8);
        drawIceSakura((idx % 2 === 0 ? -6.5 : 6.0) * unit, -4.5 * unit, 3.1 * unit, idx * 1.4);
        ctx.fillStyle = "#F488B2";
        ctx.beginPath();
        ctx.arc(fr * 0.26, fr * 0.22, 1.8 * unit, 0, Math.PI * 2);
        ctx.arc(-fr * 0.34, fr * 0.18, 1.5 * unit, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };

      // Helper vẽ thân/cành cây đào có vân mắt vỏ ngang (cherry/peach bark lenticels) + viền nắng sớm!
      const drawPeachBarkSpline = (pts, wStart, wEnd, isRightSide = false) => {
        ctx.save();
        mTraceTapered(pts, wStart, wEnd);
        const p0 = pts[0], p1 = pts[pts.length - 1];
        const bG = ctx.createLinearGradient(
          Math.min(p0[0], p1[0]) - wStart * 0.5, 0,
          Math.max(p0[0], p1[0]) + wStart * 0.5, 0
        );
        if (!isRightSide) {
          bG.addColorStop(0, "#B48A9E"); bG.addColorStop(0.38, "#8A6274"); bG.addColorStop(1, "#583C4C");
        } else {
          bG.addColorStop(0, "#BA92A4"); bG.addColorStop(0.42, "#865E72"); bG.addColorStop(1, "#543848");
        }
        ctx.fillStyle = bG;
        ctx.fill();
        ctx.clip();
        // Mắt vỏ ngang đặc trưng của cây hoa đào (lenticels)
        ctx.strokeStyle = "rgba(56, 32, 46, 0.36)";
        ctx.lineWidth = 0.85;
        for (let i = 1; i < pts.length - 1; i += 2) {
          const u = i / (pts.length - 1);
          const hw = (wStart * (1 - u) + wEnd * u) * 0.36;
          ctx.beginPath();
          ctx.moveTo(pts[i][0] - hw, pts[i][1]);
          ctx.lineTo(pts[i][0] + hw, pts[i][1] + 0.6);
          ctx.stroke();
        }
        ctx.restore();
      };

      // 2 CÂY HOA ĐÀO CỔ THỤ BÌA RỪNG (Tầng sau -> Thân & Cành xuyên tán -> Tầng hoa trước -> Móc Chuông gió Furin!)
      // Cây đào TRÁI (rìa trái)
      ctx.save();
      const lSpan = Math.min(w * 0.31, 152 * unit);
      const lClusters = [
        [14 * unit, 22 * unit, 23 * unit],
        [Math.min(w * 0.14, 70 * unit), 26 * unit, 20 * unit],
        [Math.min(w * 0.24, 120 * unit), 36 * unit, 15.5 * unit],
        [lSpan, 44 * unit, 11.5 * unit],
        [Math.min(w * 0.18, 92 * unit), 46 * unit, 11.0 * unit],
      ];
      lClusters.forEach(([fx0, fy0, fr], idx) => drawGhibliPeachCluster(fx0, fy0, fr, idx, "back"));
      const lTrunk = mSampleCubic([4 * unit, fy * 0.90], [10 * unit, fy * 0.58], [6 * unit, fy * 0.32], [22 * unit, 16 * unit], 14);
      const lBr1 = mSampleCubic([12 * unit, fy * 0.24], [w * 0.14, 24 * unit], [w * 0.22, 34 * unit], [lSpan, 44 * unit], 12);
      const lBr2 = mSampleCubic([Math.min(w * 0.13, 62 * unit), 27 * unit], [Math.min(w * 0.16, 78 * unit), 37 * unit], [Math.min(w * 0.18, 88 * unit), 44 * unit], [Math.min(w * 0.20, 98 * unit), 50 * unit], 10);
      drawPeachBarkSpline(lTrunk, 19 * unit, 5.5 * unit, false);
      drawPeachBarkSpline(lBr1, 6.4 * unit, 1.4 * unit, false);
      drawPeachBarkSpline(lBr2, 3.4 * unit, 0.8 * unit, false);
      lClusters.forEach(([fx0, fy0, fr], idx) => drawGhibliPeachCluster(fx0, fy0, fr, idx, "full"));
      ctx.restore();

      // Cây đào PHẢI (rìa phải) + Móc dây treo CHUÔNG GIÓ THỦY TINH FURIN (60fps trong merch.js!)
      ctx.save();
      const rbSpan = Math.min(w * 0.34, 174 * unit);
      const rClusters = [
        [w - rbSpan * 0.14, 18 * unit, 20.0 * unit],
        [w - rbSpan * 0.40, 24 * unit, 18.5 * unit],
        [w - rbSpan * 0.66, 34 * unit, 15.0 * unit],
        [w - rbSpan * 0.88, 44 * unit, 11.5 * unit],
        [w - rbSpan * 0.50, 50 * unit, 12.0 * unit],
      ];
      rClusters.forEach(([fx0, fy0, fr], idx) => drawGhibliPeachCluster(fx0, fy0, fr, idx + 4, "back"));
      const rTrunk = mSampleCubic([w - 4 * unit, fy * 0.90], [w - 10 * unit, fy * 0.58], [w - 8 * unit, fy * 0.30], [w - 20 * unit, 14 * unit], 14);
      const rbMain = mSampleCubic([w - 10 * unit, 20 * unit], [w - rbSpan * 0.36, 22 * unit], [w - rbSpan * 0.68, 34 * unit], [w - rbSpan, 46 * unit], 14);
      const rbSub  = mSampleCubic([w - rbSpan * 0.42, 26 * unit], [w - rbSpan * 0.52, 38 * unit], [w - rbSpan * 0.48, 48 * unit], [w - rbSpan * 0.58, 58 * unit], 10);
      drawPeachBarkSpline(rTrunk, 19 * unit, 5.5 * unit, true);
      drawPeachBarkSpline(rbMain, 6.8 * unit, 1.4 * unit, true);
      drawPeachBarkSpline(rbSub, 3.6 * unit, 0.9 * unit, true);
      rClusters.forEach(([fx0, fy0, fr], idx) => drawGhibliPeachCluster(fx0, fy0, fr, idx + 4, "full"));

      // Móc dây treo Chuông gió thủy tinh Furin trên nhánh đào phải (Chuông thủy tinh & thẻ giấy tanzaku đung đưa con lắc kép 60fps ở merch.js!)
      ctx.save();
      ctx.translate(mChimeX, mChimeY);
      ctx.scale(unit * 0.96, unit * 0.96);
      ctx.strokeStyle = holdIce; ctx.lineWidth = 0.95;
      ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(0, -7.5); ctx.stroke();
      ctx.fillStyle = "#B88464";
      ctx.beginPath(); ctx.arc(0, -13.5, 1.35, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.restore();

      // Hoa dại, dương xỉ & cỏ xanh nhỏ rải tự nhiên trên thảm cỏ bìa rừng
      [0.24, 0.36, 0.64, 0.76].forEach((xf, idx) => {
        drawGrassTuft(w * xf, fy * (0.81 + (idx % 2) * 0.08), 0.9 * unit, "#469474");
      });
      drawDaisy(cx - spread * 0.36, fy * 0.84, 2.6 * unit, "#FFFFFF", "#F8C848");
      drawDaisy(cx + spread * 0.32, fy * 0.86, 2.5 * unit, "#FFEAF2", "#F8C848");

      // =====================================================================
      // LỚP 3E (CHỐNG DÃN PHÈ & CÂN BỐ CỤC RÌA PC!):
      //   • Rìa TRÁI (bên trái Sạp Sách Cũ Kani-chan): Hàng rào gỗ rêu · Bụi Cẩm Tú Cầu 4 cánh chi tiết · Thùng gỗ sách cũ "100円"
      //   • Rìa PHẢI (bên phải Gốc Cây Kem trên màn PC rộng): Tảng đá rêu rừng · Cụm dương xỉ Ghibli · Cành đào nhỏ rơi!
      // =====================================================================
      const kShopLeftEdge = mShopX - 40 * mShopSc;
      if (kShopLeftEdge > -10) {
        ctx.save();
        // Hàng rào gỗ mộc rêu chạy gọn từ mép trái tới sát vách Sạp Sách Cũ (0 kéo bè sạp sách!)
        const fBot = mShopY + 2;
        const fTop = mShopY - 22 * mShopSc;
        ctx.fillStyle = "#9C755E"; ctx.strokeStyle = holdWood; ctx.lineWidth = 0.8;
        ctx.fillRect(-2, fTop + 4 * mShopSc, kShopLeftEdge + 8, 3.2 * mShopSc);
        ctx.fillRect(-2, fTop + 13 * mShopSc, kShopLeftEdge + 8, 3.2 * mShopSc);
        for (let px0 = 8 * unit; px0 < kShopLeftEdge + 4; px0 += 18 * unit) {
          traceMPuffyBox(px0 - 2.4 * unit, fTop, 4.8 * unit, fBot - fTop, 0.08);
          ctx.fillStyle = "#8C644E"; ctx.fill(); ctx.stroke();
        }

        // Bụi hoa Cẩm Tú Cầu (Hydrangea) Ghibli nở rộ dọc chân rào trái (lá xanh thẫm + cụm bông 4 cánh xanh băng / oải hương!)
        const hydX = Math.max(20 * unit, kShopLeftEdge - 30 * unit);
        const hydY = mShopY - 3 * unit;
        drawForestShadow3(hydX, mShopY + 2, 22 * unit, 4.4 * unit, 8);
        [[-15, -4, 10.5], [0, -10, 12.5], [14, -3, 10.5], [-8, -14, 9.2], [9, -12, 9.2]].forEach(([ox, oy, rr], li) => {
          ctx.fillStyle = li % 2 === 0 ? "#32765E" : "#448E72";
          ctx.beginPath(); ctx.arc(hydX + ox * unit, hydY + oy * unit, rr * unit, 0, Math.PI * 2); ctx.fill();
        });
        const drawHydrangeaHead = (hx, hy, hr, cDeep, cMid, cHi) => {
          ctx.save(); ctx.translate(hx, hy);
          ctx.fillStyle = cDeep; ctx.beginPath(); ctx.arc(0.6, 0.8, hr, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = cMid;  ctx.beginPath(); ctx.arc(0, 0, hr * 0.94, 0, Math.PI * 2); ctx.fill();
          // Cụm hoa nhỏ 4 cánh li ti tạo chất Cẩm Tú Cầu thật thay vì chấm tròn!
          const florets = [
            [-0.42, -0.34, cHi], [0.18, -0.44, cHi], [-0.14, -0.02, cHi],
            [0.44, -0.08, cMid], [-0.46, 0.24, cMid], [0.16, 0.36, cMid],
          ];
          florets.forEach(([fx0, fy1, fc]) => {
            const cx1 = fx0 * hr, cy1 = fy1 * hr, fr0 = hr * 0.24;
            ctx.fillStyle = fc;
            ctx.beginPath();
            ctx.arc(cx1 - fr0 * 0.55, cy1, fr0 * 0.62, 0, Math.PI * 2);
            ctx.arc(cx1 + fr0 * 0.55, cy1, fr0 * 0.62, 0, Math.PI * 2);
            ctx.arc(cx1, cy1 - fr0 * 0.55, fr0 * 0.62, 0, Math.PI * 2);
            ctx.arc(cx1, cy1 + fr0 * 0.55, fr0 * 0.62, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#FFFCE4";
            ctx.beginPath(); ctx.arc(cx1, cy1, fr0 * 0.24, 0, Math.PI * 2); ctx.fill();
          });
          ctx.restore();
        };
        drawHydrangeaHead(hydX - 10 * unit, hydY - 10 * unit, 7.6 * unit, "#64A8E0", "#9CD8FC", "#DFF4FF");
        drawHydrangeaHead(hydX + 4 * unit,  hydY - 14 * unit, 8.2 * unit, "#8E7CD6", "#C4B4FA", "#F0EAFF");
        drawHydrangeaHead(hydX + 14 * unit, hydY - 6 * unit,  6.8 * unit, "#64A8E0", "#A2DCFC", "#E4F6FF");
        drawHydrangeaHead(hydX - 2 * unit,  hydY - 4 * unit,  7.0 * unit, "#7C94DC", "#B6C8FC", "#EAEFFF");

        // Thùng gỗ đựng sách cũ & thẻ giá "100円" đặt ngay sát hông trái sạp Kani-chan!
        const crX = Math.max(14 * unit, kShopLeftEdge - 14 * mShopSc);
        const crY = mShopY;
        ctx.save(); ctx.translate(crX, crY); ctx.scale(mShopSc, mShopSc);
        drawForestShadow3(0, 2, 16, 4.2, 8);
        ["#F496B0", "#8AC8F6", "#FAD47A", "#A2DC98", "#C8A8F2"].forEach((col, bi) => {
          ctx.fillStyle = col; ctx.strokeStyle = holdIceSoft; ctx.lineWidth = 0.6;
          ctx.fillRect(-10.5 + bi * 4.2, -20.5 - (bi % 2) * 2.2, 3.8, 9.5);
          ctx.strokeRect(-10.5 + bi * 4.2, -20.5 - (bi % 2) * 2.2, 3.8, 9.5);
          ctx.fillStyle = "rgba(255,255,255,0.65)";
          ctx.fillRect(-10.0 + bi * 4.2, -18.5 - (bi % 2) * 2.2, 2.8, 1.4);
        });
        const crWoodG = ctx.createLinearGradient(-13, -14, 13, 2);
        crWoodG.addColorStop(0, "#CCA07C"); crWoodG.addColorStop(0.55, "#B0805E"); crWoodG.addColorStop(1, "#8A5E44");
        ctx.fillStyle = crWoodG; ctx.strokeStyle = holdWood; ctx.lineWidth = 0.85;
        traceMPuffyBox(-13, -13.5, 26, 15.5, 0.06); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = "rgba(86, 52, 38, 0.36)"; ctx.lineWidth = 0.75;
        ctx.beginPath(); ctx.moveTo(-12, -8.2); ctx.lineTo(12, -8.2); ctx.moveTo(-12, -3.2); ctx.lineTo(12, -3.2); ctx.stroke();
        // Thẻ giấy nhỏ "100円" dán mặt trước thùng sách cũ
        ctx.fillStyle = "#FFF8E6"; ctx.strokeStyle = "#A07858"; ctx.lineWidth = 0.6;
        ctx.fillRect(-6.8, -11.5, 13.6, 6.2); ctx.strokeRect(-6.8, -11.5, 13.6, 6.2);
        ctx.fillStyle = "#C84B5C"; ctx.font = '700 4.6px "Be Vietnam Pro", sans-serif'; ctx.textAlign = "center";
        ctx.fillText("100円", 0, -6.9);
        ctx.restore();
        ctx.restore();
      }

      // Lấp rìa PHẢI tự nhiên trên màn PC rộng (bên phải Gốc Cây Kem): Tảng đá rêu rừng & Cụm dương xỉ Ghibli!
      const kRightGap = w - (mCreamX + 38 * mCreamSc);
      if (kRightGap > 42 * unit) {
        const rbX = Math.min(w - 22 * unit, mCreamX + 56 * mCreamSc);
        const rbY = mCreamY + 1;
        ctx.save();
        drawForestFern(rbX - 10 * unit, rbY - 4 * unit, 0.85 * unit, -0.52);
        drawForestFern(rbX + 8 * unit,  rbY - 5 * unit, 0.92 * unit, 0.42);
        drawForestFern(rbX + 16 * unit, rbY - 2 * unit, 0.74 * unit, 0.68);
        drawForestShadow3(rbX, rbY + 2, 18 * unit, 4.4 * unit, 10);
        const rkG = ctx.createLinearGradient(rbX - 16 * unit, rbY - 14 * unit, rbX + 16 * unit, rbY + 2);
        rkG.addColorStop(0, "#DCE6F0"); rkG.addColorStop(0.55, "#A8BACB"); rkG.addColorStop(1, "#72869A");
        ctx.fillStyle = rkG; ctx.strokeStyle = holdIce; ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(rbX - 17 * unit, rbY + 2);
        ctx.bezierCurveTo(rbX - 16 * unit, rbY - 11 * unit, rbX - 4 * unit, rbY - 15 * unit, rbX + 6 * unit, rbY - 11 * unit);
        ctx.bezierCurveTo(rbX + 15 * unit, rbY - 8 * unit, rbX + 18 * unit, rbY - 1 * unit, rbX + 16 * unit, rbY + 2);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        // Mảng rêu bạc hà phủ đỉnh tảng đá
        ctx.fillStyle = "#6AC09E";
        ctx.beginPath(); ctx.ellipse(rbX - 3 * unit, rbY - 10.5 * unit, 9.5 * unit, 3.2 * unit, -0.15, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#9CE0C2";
        ctx.beginPath(); ctx.ellipse(rbX - 5 * unit, rbY - 11.4 * unit, 5.5 * unit, 1.6 * unit, -0.15, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      // =====================================================================
      // LỚP 4A (TIỀN CẢNH TRÁI — CHUẨN TỶ LỆ 0 DÃN PHÈ! KHÓA KHUNG -39..+35): SẠP SÁCH CŨ 古本 KANI-CHAN!
      //    (Mái vải sọc hồng pastel-kem bo phồng · Bóng AO dưới mép mái · Biển gỗ 古本 có dây treo · Kệ sách cũ 2 tầng nghiêng tự nhiên ·
      //     Quầy gỗ bo mềm có nan dọc & hốc bóng · Sách Cấp 4 đỏ & Cấp 5 xanh · Kính Lúp Tập 338 · Cài Càng Cua Tập 339–340 · Cơm Cà Ri Nấm Tập 337!)
      // =====================================================================
      ctx.save();
      ctx.translate(mShopX, mShopY);
      ctx.scale(mShopSc, mShopSc);

      drawForestShadow3(0, 2.5, 45, 7.6, 16);

      // Thân sạp gỗ đóng khung chuẩn kiến trúc (-38 .. +34) — tuyệt đối KHÔNG dãn phè!
      const wallWoodG = ctx.createLinearGradient(-38, -70, 34, 4);
      wallWoodG.addColorStop(0, "#7C5646"); wallWoodG.addColorStop(0.55, "#A87E66"); wallWoodG.addColorStop(1, "#C69E84");
      ctx.fillStyle = wallWoodG;
      ctx.fillRect(-38, -66, 72, 70);
      ctx.save();
      ctx.beginPath(); ctx.rect(-38, -66, 72, 70); ctx.clip();
      ctx.strokeStyle = "rgba(64, 38, 28, 0.22)"; ctx.lineWidth = 0.8;
      for (let gx0 = -34; gx0 < 34; gx0 += 8.2) {
        ctx.beginPath(); ctx.moveTo(gx0, -66); ctx.lineTo(gx0, 4); ctx.stroke();
      }
      applyCkTexPat(mTex.pat, -38, -66, 72, 70, 0.22);
      // Bóng AO sâu ngay dưới mép mái vải sọc đổ xuống phần trên vách gỗ
      const awnAo = ctx.createLinearGradient(0, -66, 0, -54);
      awnAo.addColorStop(0, "rgba(56, 30, 38, 0.44)");
      awnAo.addColorStop(1, "rgba(56, 30, 38, 0)");
      ctx.fillStyle = awnAo; ctx.fillRect(-38, -66, 72, 12);
      // Ánh hồng dịu từ đèn lồng hắt sang góc phải vách sạp
      const lSpill = ctx.createRadialGradient(32, -55, 2, 32, -55, 28);
      lSpill.addColorStop(0, "rgba(255, 210, 228, 0.44)");
      lSpill.addColorStop(1, "rgba(255, 210, 228, 0)");
      ctx.fillStyle = lSpill; ctx.fillRect(0, -66, 34, 44);
      ctx.restore();

      // Kệ sách cũ 2 tầng đầy gáy sách màu pastel (có cuốn nghiêng tự nhiên + vạch tựa gáy!)
      const shelfColors = ["#F08CA2", "#88C8F4", "#9AD894", "#FAD278", "#C8A8F0", "#F4A488"];
      for (let row = 0; row < 2; row++) {
        const sy = -54 + row * 14.2;
        ctx.fillStyle = "#52362C";
        ctx.fillRect(-33, sy, 62, 11.8);
        for (let bi = 0; bi < 10; bi++) {
          const bx = -31 + bi * 5.8;
          const bh = 8.0 + (bi % 3) * 1.15;
          const col = shelfColors[(bi + row * 3) % shelfColors.length];
          ctx.save();
          ctx.translate(bx + 2.3, sy + 11.2);
          if (bi === 8 && row === 0) ctx.rotate(0.18);
          if (bi === 1 && row === 1) ctx.rotate(-0.14);
          ctx.fillStyle = col;
          ctx.fillRect(-2.3, -bh, 4.6, bh);
          ctx.fillStyle = "rgba(255, 255, 255, 0.56)";
          ctx.fillRect(-1.8, -bh + 1.8, 3.6, 1.3);
          ctx.restore();
        }
        // Thanh gỗ kệ & bóng tụ ngay dưới kệ
        ctx.fillStyle = "#C29472";
        ctx.fillRect(-34, sy + 11.0, 64, 2.5);
        ctx.fillStyle = "rgba(56, 32, 24, 0.28)";
        ctx.fillRect(-33, sy + 13.5, 62, 1.5);
      }

      // 2 Cột gỗ bo mềm phía trước sạp sách nối từ mái xuống tận y = +4 + thanh giằng góc mái
      ctx.fillStyle = "#8C624C"; ctx.strokeStyle = holdWood; ctx.lineWidth = 0.8;
      traceMPuffyBox(-38, -68, 5.6, 72, 0.04); ctx.fill(); ctx.stroke();
      traceMPuffyBox(28.5, -68, 5.6, 72, 0.04); ctx.fill(); ctx.stroke();
      // Highlight nắng sớm mép trái 2 cột gỗ
      ctx.fillStyle = "rgba(255, 242, 224, 0.34)";
      ctx.fillRect(-37.2, -66, 1.4, 68); ctx.fillRect(29.3, -66, 1.4, 68);
      ctx.strokeStyle = "#7C5442"; ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(-32.5, -56); ctx.lineTo(-24, -66);
      ctx.moveTo(28.5, -56); ctx.lineTo(20, -66);
      ctx.stroke();

      // Mái vải sọc hồng pastel – trắng kem uốn sóng bo mềm khớp chặt 2 đầu (-41 .. +41) + bóng viền uốn sóng!
      ctx.fillStyle = "rgba(74, 42, 56, 0.24)";
      ctx.beginPath(); ctx.roundRect(-41, -66, 82, 5.5, 3); ctx.fill();
      for (let si = 0; si < 6; si++) {
        const sx0 = -41 + si * 13.6;
        const sw0 = 13.8;
        const sG = ctx.createLinearGradient(sx0, -82, sx0, -63);
        if (si % 2 === 0) {
          sG.addColorStop(0, "#FFA8C4"); sG.addColorStop(0.62, "#FFC8DA"); sG.addColorStop(1, "#F08CAE");
        } else {
          sG.addColorStop(0, "#FFF9FC"); sG.addColorStop(0.62, "#FFFFFF"); sG.addColorStop(1, "#E2ECF8");
        }
        ctx.fillStyle = sG;
        ctx.beginPath();
        ctx.moveTo(sx0, -80); ctx.lineTo(sx0 + sw0, -80);
        ctx.lineTo(sx0 + sw0, -65); ctx.quadraticCurveTo(sx0 + sw0 * 0.5, -60.2, sx0, -65);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = "rgba(148, 86, 112, 0.24)"; ctx.lineWidth = 0.6; ctx.stroke();
      }
      // Thanh gỗ bo đỉnh mái + viền sáng nắng sớm
      ctx.fillStyle = "#9C6E54"; ctx.fillRect(-42, -81.8, 84, 2.4);
      ctx.save(); ctx.globalCompositeOperation = "screen";
      ctx.strokeStyle = "rgba(255,255,255,0.88)"; ctx.lineWidth = 1.15;
      ctx.beginPath(); ctx.moveTo(-41, -80.4); ctx.lineTo(41, -80.4); ctx.stroke();
      ctx.restore();

      // Biển gỗ bo phồng "古本" (Sách cũ Kani-chan — Tập 304!) có 2 đinh đồng nhỏ gắn giữa mái sạp
      ctx.save();
      ctx.translate(0, -79);
      ctx.fillStyle = "rgba(74, 52, 68, 0.30)";
      traceMPuffyBox(-17.5, -8.5, 36, 17, 0.10); ctx.fill();
      ctx.fillStyle = "#FFF8EE"; ctx.strokeStyle = "#8C5E44"; ctx.lineWidth = 1.25;
      traceMPuffyBox(-18.5, -9.5, 37, 17, 0.10); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#B88456";
      ctx.beginPath(); ctx.arc(-14.5, -5.8, 1.0, 0, Math.PI * 2); ctx.arc(14.5, -5.8, 1.0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#5A3A2E"; ctx.font = '800 9.6px "Be Vietnam Pro", serif'; ctx.textAlign = "center";
      ctx.fillText("古本", 0, 2.2);
      ctx.restore();

      // Móc dây treo Đèn lồng hồng mép phải mái sạp (Đèn lồng giấy hồng "古" đung đưa 60fps mượt trong merch.js!)
      ctx.strokeStyle = holdWood; ctx.lineWidth = 1.0;
      ctx.beginPath(); ctx.moveTo(34, -66); ctx.lineTo(34, -61); ctx.stroke();
      ctx.fillStyle = "#8C5E44"; ctx.beginPath(); ctx.arc(34, -61, 1.15, 0, Math.PI * 2); ctx.fill();

      // Thân quầy gỗ dưới khớp chặt thân sạp (-39 .. +35) + nan gỗ dọc + bóng AO dưới mặt bàn + mặt bàn quầy gỗ bo mềm (-42 .. +40)!
      const underCntG = ctx.createLinearGradient(-39, -24, 35, 4);
      underCntG.addColorStop(0, "#8C624A"); underCntG.addColorStop(0.55, "#B08466"); underCntG.addColorStop(1, "#C89E7E");
      ctx.fillStyle = underCntG;
      ctx.fillRect(-39, -22, 74, 26);
      ctx.save();
      ctx.beginPath(); ctx.rect(-39, -22, 74, 26); ctx.clip();
      ctx.strokeStyle = "rgba(74, 44, 32, 0.28)"; ctx.lineWidth = 0.8;
      for (let vx = -34; vx < 34; vx += 7.4) {
        ctx.beginPath(); ctx.moveTo(vx, -22); ctx.lineTo(vx, 4); ctx.stroke();
      }
      applyCkTexPat(mTex.pat, -39, -22, 74, 26, 0.22);
      // Bóng đổ của mặt bàn quầy xuống vách quầy bên dưới
      ctx.fillStyle = "rgba(56, 30, 24, 0.34)";
      ctx.fillRect(-39, -22, 74, 4.2);
      ctx.restore();
      ctx.strokeStyle = holdWood; ctx.lineWidth = 0.8;
      ctx.strokeRect(-39, -22, 74, 26);

      const cntG = ctx.createLinearGradient(-42, -29, 40, -20);
      cntG.addColorStop(0, "#BA8C6A"); cntG.addColorStop(0.45, "#E4C6A6"); cntG.addColorStop(1, "#F6DFC6");
      ctx.fillStyle = cntG; ctx.strokeStyle = holdWood; ctx.lineWidth = 0.85;
      traceMPuffyBox(-42, -29, 82, 8.6, 0.05); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "rgba(255, 250, 242, 0.56)"; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(-39, -28.0); ctx.lineTo(38, -28.0); ctx.stroke();

      // Đạo cụ Canon 4-Pass trên quầy Kani-chan:
      // (1) Chồng sách Cấp 4 đỏ & Cấp 5 xanh (có mép trang giấy trắng!) + Cài tóc cặp càng cua hồng pastel (Tập 339–340)!
      ctx.save();
      ctx.translate(-22, -29);
      ctx.fillStyle = "rgba(62, 42, 36, 0.22)";
      ctx.beginPath(); ctx.ellipse(-1, 0.6, 11.5, 2.2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#76C870"; ctx.strokeStyle = holdIce; ctx.lineWidth = 0.7;
      traceMPuffyBox(-11, -5.0, 20.5, 5.0, 0.12); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#FFFDF6"; ctx.fillRect(-9.2, -3.5, 16.5, 1.8);
      ctx.fillStyle = "#F06E84";
      traceMPuffyBox(-10, -9.8, 18.8, 5.0, 0.12); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#FFFDF6"; ctx.fillRect(-8.4, -8.3, 15.2, 1.7);
      // Cài tóc cặp càng cua hồng pastel
      ctx.save();
      ctx.translate(-1, -12.0);
      ctx.strokeStyle = "#F484A8"; ctx.lineWidth = 1.9;
      ctx.beginPath(); ctx.arc(0, 2.8, 5.8, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
      [-4.6, 4.6].forEach((cx0, idx) => {
        const s = idx === 0 ? -1 : 1;
        ctx.fillStyle = "#FFA4C2"; ctx.strokeStyle = holdIce; ctx.lineWidth = 0.68;
        ctx.beginPath(); ctx.arc(cx0, -3.0, 3.2, 0.35, Math.PI * 2 - 0.35); ctx.lineTo(cx0 + s * 0.4, -3.0); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "rgba(255,255,255,0.68)";
        ctx.beginPath(); ctx.arc(cx0 - 0.9, -4.0, 0.9, 0, Math.PI * 2); ctx.fill();
      });
      ctx.restore();
      ctx.restore();

      // (2) Kính Lúp Kani-chan (Tập 338) tựa nghiêng giữa quầy — thấu kính xanh trong + gọng đồng sáng!
      ctx.save();
      ctx.translate(-6, -27); ctx.rotate(-0.35);
      ctx.strokeStyle = "#8C5E40"; ctx.lineWidth = 2.1;
      ctx.beginPath(); ctx.moveTo(0, 4.0); ctx.lineTo(0, 10.6); ctx.stroke();
      const lensG = ctx.createRadialGradient(-1.5, -1.5, 0.5, 0, 0, 5.0);
      lensG.addColorStop(0, "rgba(255, 255, 255, 0.92)");
      lensG.addColorStop(0.55, "rgba(206, 242, 255, 0.78)");
      lensG.addColorStop(1, "rgba(154, 214, 248, 0.72)");
      ctx.fillStyle = lensG; ctx.strokeStyle = "#C89448"; ctx.lineWidth = 1.45;
      ctx.beginPath(); ctx.arc(0, 0, 4.7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "#FFFFFF"; ctx.lineWidth = 1.0;
      ctx.beginPath(); ctx.arc(-1.1, -1.1, 2.1, Math.PI * 1.1, Math.PI * 1.6); ctx.stroke();
      ctx.restore();

      // (3) ĐĨA CƠM CHIÊN CÀ RI NẤM KÝ SINH KANI-CHAN NẤU ĐÃI MOMONGA (Tập 337 — bóng sốt cà ri + muỗng nhỏ + khói 60fps!)
      ctx.save();
      ctx.translate(18, -29);
      ctx.fillStyle = "rgba(74, 52, 48, 0.28)";
      ctx.beginPath(); ctx.ellipse(0, 1.8, 12.6, 3.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#FFFDF8"; ctx.strokeStyle = holdIceSoft; ctx.lineWidth = 0.75;
      ctx.beginPath(); ctx.ellipse(0, 0.4, 12.0, 3.7, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      const curG = ctx.createRadialGradient(-2, -2.5, 1, 0, -1.0, 9.2);
      curG.addColorStop(0, "#FFE07C"); curG.addColorStop(0.60, "#F2B644"); curG.addColorStop(1, "#C87E2C");
      ctx.fillStyle = curG;
      ctx.beginPath(); ctx.ellipse(0, -1.0, 8.8, 3.7, 0, Math.PI, 0); ctx.closePath(); ctx.fill();
      // Miếng nấm cắt lát & ánh bóng sốt cà ri
      ctx.fillStyle = "#B46838";
      ctx.beginPath(); ctx.arc(-2.8, -2.4, 1.55, 0, Math.PI * 2); ctx.arc(2.6, -2.6, 1.55, 0, Math.PI * 2); ctx.arc(0.2, -3.7, 1.25, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(255, 250, 232, 0.72)";
      ctx.beginPath(); ctx.ellipse(-2.0, -3.2, 2.2, 0.7, -0.2, 0, Math.PI * 2); ctx.fill();
      // Chiếc thìa bạc nhỏ đặt mép đĩa
      ctx.strokeStyle = "#B8C6DC"; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(6.5, 0.2); ctx.lineTo(13.2, 1.6); ctx.stroke();
      ctx.restore();
      ctx.restore();

      // =====================================================================
      // LỚP 4B (TIỀN CẢNH PHẢI — KHÓA CỨNG BÁM ĐẤT TẠI fy + 2): GỐC CÂY RÊU CHIẾN LỢI PHẨM CỦA MOMONGA!
      //    (Gốc cây cổ thụ vân vỏ PRNG + nấm mộc nhĩ + rêu bạc hà · Bát Kem Tươi xoáy 3 tầng có gân bắt kem & kẹo bi bạc Arasan Tập 158/333 ·
      //     Trái Đào chín mọng & Cơm nắm Onigiri Tập 265–275 · Gương soi viền bạc gắn nơ · Cụm Nấm phát sáng sinh học Tập 272!)
      // =====================================================================
      ctx.save();
      ctx.translate(mCreamX, mCreamY);
      ctx.scale(mCreamSc, mCreamSc);

      drawForestShadow3(0, 3.0, 45, 7.8, 16);

      // 1. GỐC CÂY CỔ THỤ CẮT PHẲNG LÀM BÀN RỪNG (rễ bám chắc chạm đất, phủ vân vỏ gỗ PRNG + nấm tai gỗ nhỏ + rêu bạc hà!)
      const traceStump = () => {
        ctx.beginPath();
        ctx.moveTo(-36, 4);
        ctx.bezierCurveTo(-32, -4, -30, -12, -29, -20);
        ctx.lineTo(29, -20);
        ctx.bezierCurveTo(30, -12, 32, -4, 37, 4);
        ctx.quadraticCurveTo(0, 6.4, -36, 4);
        ctx.closePath();
      };
      ctx.save();
      traceStump();
      const stmpG = ctx.createLinearGradient(-34, -22, 34, 4);
      stmpG.addColorStop(0, "#A67C64"); stmpG.addColorStop(0.36, "#8C624E"); stmpG.addColorStop(0.76, "#6E4B40"); stmpG.addColorStop(1, "#543832");
      ctx.fillStyle = stmpG; ctx.fill();
      ctx.clip();
      applyCkTexPat(mTex.pat, -38, -22, 76, 30, 0.24);
      // Rãnh vỏ gỗ sâu & mép nắng sáng bên trái từng rãnh
      [-20, -10, 2, 14, 23].forEach((vx) => {
        ctx.strokeStyle = "rgba(48, 28, 24, 0.40)"; ctx.lineWidth = 1.0;
        ctx.beginPath(); ctx.moveTo(vx, -18); ctx.quadraticCurveTo(vx + 2.2, -6, vx - 1.2, 3); ctx.stroke();
        ctx.strokeStyle = "rgba(232, 198, 168, 0.24)"; ctx.lineWidth = 0.7;
        ctx.beginPath(); ctx.moveTo(vx - 1.1, -18); ctx.quadraticCurveTo(vx + 1.0, -6, vx - 2.3, 3); ctx.stroke();
      });
      // Bóng AO dưới mép mặt cắt gỗ
      ctx.fillStyle = "rgba(46, 26, 22, 0.30)";
      ctx.fillRect(-32, -20, 64, 4.5);
      ctx.restore();
      traceStump();
      ctx.strokeStyle = holdWood; ctx.lineWidth = 0.9; ctx.stroke();

      // Nấm tai gỗ nhỏ (shelf fungi) mọc bên sườn phải gốc cây + đệm rêu bạc hà 2 lớp ôm rễ!
      [[24, -8.5, 4.6, 2.0], [27, -5.2, 3.6, 1.6]].forEach(([fx0, fy1, rx0, ry0]) => {
        ctx.fillStyle = "#E8C8A2"; ctx.strokeStyle = holdWood; ctx.lineWidth = 0.6;
        ctx.beginPath(); ctx.ellipse(fx0, fy1, rx0, ry0, 0.12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      });
      ctx.fillStyle = "#489878";
      ctx.beginPath(); ctx.ellipse(-28, 2.6, 10.5, 3.8, -0.1, 0, Math.PI * 2); ctx.ellipse(27, 2.8, 11.2, 4.0, 0.1, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#82D2AE";
      ctx.beginPath(); ctx.ellipse(-29, 1.5, 6.8, 2.1, -0.1, 0, Math.PI * 2); ctx.ellipse(25, 1.7, 7.2, 2.2, 0.1, 0, Math.PI * 2); ctx.fill();

      // Mặt cắt gỗ sáng vòng tuổi + vết nứt tự nhiên trên đỉnh gốc cây
      const cutG = ctx.createRadialGradient(-5, -21, 2, 0, -20, 32);
      cutG.addColorStop(0, "#FFF8EA"); cutG.addColorStop(0.62, "#E8CEAA"); cutG.addColorStop(1, "#C09A72");
      ctx.fillStyle = cutG; ctx.strokeStyle = holdWood; ctx.lineWidth = 0.85;
      ctx.beginPath(); ctx.ellipse(0, -20, 31.8, 7.8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "rgba(156, 114, 78, 0.30)"; ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.ellipse(0, -20, 23, 5.4, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(0, -20, 14, 3.2, 0, 0, Math.PI * 2); ctx.stroke();

      // 2. BÁT KEM TƯƠI XOÁY CHÓP KHỔNG LỒ RẮC KẸO BI BẠC ARASAN (Canon Tập 158 & 333 — 4-Pass bóng kem sắc nét!)
      ctx.save();
      ctx.translate(-2, -21);
      ctx.fillStyle = "rgba(74, 54, 48, 0.26)";
      ctx.beginPath(); ctx.ellipse(0, 2.2, 14.8, 4.0, 0, 0, Math.PI * 2); ctx.fill();
      const cbG = ctx.createLinearGradient(-13, -4, 13, 3);
      cbG.addColorStop(0, "#FFD4E6"); cbG.addColorStop(0.50, "#FFF5FA"); cbG.addColorStop(1, "#E29EBC");
      ctx.fillStyle = cbG; ctx.strokeStyle = holdIce; ctx.lineWidth = 0.82;
      ctx.beginPath();
      ctx.moveTo(-13.2, -5.5); ctx.bezierCurveTo(-11.8, 1.8, -5.6, 3.3, 0, 3.3);
      ctx.bezierCurveTo(5.6, 3.3, 11.8, 1.8, 13.2, -5.5); ctx.closePath(); ctx.fill(); ctx.stroke();
      // Vạch trang trí viền hồng trên bát sứ + vệt bóng sứ trắng
      ctx.strokeStyle = "rgba(232, 128, 172, 0.62)"; ctx.lineWidth = 1.05;
      ctx.beginPath(); ctx.moveTo(-12.2, -3.2); ctx.quadraticCurveTo(0, -1.2, 12.2, -3.2); ctx.stroke();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.86)"; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(-9.5, -2.0); ctx.quadraticCurveTo(-8.5, 0.8, -5.2, 1.8); ctx.stroke();

      // 3 tầng xoáy kem tươi trắng phồng bóng (có gân bắt kem nổi & bóng rãnh oải hương dịu!)
      const crmG = ctx.createRadialGradient(-4.5, -19, 2, 0, -12, 19);
      crmG.addColorStop(0, "#FFFFFF"); crmG.addColorStop(0.52, "#FFF8FB"); crmG.addColorStop(0.82, "#DFE6FA"); crmG.addColorStop(1, "#BECAE8");
      ctx.fillStyle = crmG; ctx.strokeStyle = holdIceSoft; ctx.lineWidth = 0.78;
      ctx.beginPath();
      ctx.moveTo(-12.6, -5.5);
      ctx.bezierCurveTo(-14.8, -10.5, -9.8, -13.5, -9.0, -14.5);
      ctx.bezierCurveTo(-11.4, -18.5, -5.8, -21.0, -4.5, -22.5);
      ctx.bezierCurveTo(-5.2, -26.8, -0.8, -29.8, 1.6, -32.2);
      ctx.bezierCurveTo(3.4, -27.8, 7.4, -25.0, 6.2, -21.5);
      ctx.bezierCurveTo(11.0, -19.5, 11.4, -15.5, 9.6, -13.5);
      ctx.bezierCurveTo(14.2, -11.5, 14.4, -7.8, 12.6, -5.5);
      ctx.quadraticCurveTo(0, -3.0, -12.6, -5.5);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      // Đường rãnh xoáy kem & viền bóng bắt sáng trên mỗi tầng xoáy
      ctx.strokeStyle = "rgba(156, 170, 212, 0.42)"; ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(-8.8, -13.8); ctx.quadraticCurveTo(0, -11.4, 9.2, -13.4);
      ctx.moveTo(-4.4, -21.8); ctx.quadraticCurveTo(0.8, -19.8, 6.0, -21.4);
      ctx.stroke();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.92)"; ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(-10.2, -8.5); ctx.quadraticCurveTo(-9.6, -11.2, -6.5, -12.4);
      ctx.moveTo(-6.8, -16.8); ctx.quadraticCurveTo(-5.8, -19.2, -3.0, -20.4);
      ctx.stroke();
      // 6 viên kẹo bi bạc Arasan bóng lấp lánh
      [[-4.5, -18.5], [2.2, -23.2], [5.4, -14.5], [-6.8, -10.2], [0.5, -11.8], [-1.2, -26.2]].forEach(([ax, ay]) => {
        ctx.fillStyle = "#D8ECFF"; ctx.strokeStyle = "#7694C6"; ctx.lineWidth = 0.55;
        ctx.beginPath(); ctx.arc(ax, ay, 1.55, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#FFFFFF"; ctx.beginPath(); ctx.arc(ax - 0.45, ay - 0.45, 0.58, 0, Math.PI * 2); ctx.fill();
      });
      ctx.restore();

      // 3. TRÁI ĐÀO CHÍN MỌNG + CƠM NẮM ONIGIRI RONG BIỂN (Tập 265–275) đặt trên góc phải gốc cây!
      ctx.save();
      ctx.translate(18, -22);
      drawPeachFruit(-4.5, -4.2, 0.58, true);
      ctx.save();
      ctx.translate(6.4, -2.5);
      ctx.fillStyle = "rgba(62, 46, 42, 0.20)";
      ctx.beginPath(); ctx.ellipse(0, 4.2, 5.2, 1.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#FFFFFF"; ctx.strokeStyle = holdIce; ctx.lineWidth = 0.75;
      ctx.beginPath();
      ctx.moveTo(0, -7.2); ctx.bezierCurveTo(5.4, -4.8, 6.6, 2.2, 4.4, 3.6);
      ctx.quadraticCurveTo(0, 4.6, -4.4, 3.6); ctx.bezierCurveTo(-6.6, 2.2, -5.4, -4.8, 0, -7.2);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#293C32";
      traceMPuffyBox(-3.1, -1.2, 6.2, 4.7, 0.12); ctx.fill();
      ctx.fillStyle = "rgba(255, 255, 255, 0.75)";
      ctx.beginPath(); ctx.arc(-1.8, -3.8, 0.9, 0, Math.PI * 2); ctx.arc(1.2, -4.4, 0.7, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.restore();

      // 4. CHIẾC GƯƠNG SOI VIỀN BẠC GẮN NƠ NHỎ TỰA BÊN CHÂN TRÁI GỐC CÂY (chạm đất cứng, đúng chất kiêu kỳ của Momonga!)
      ctx.save();
      ctx.translate(-24, -10);
      ctx.rotate(-0.18);
      ctx.fillStyle = "rgba(42, 54, 72, 0.24)";
      ctx.beginPath(); ctx.ellipse(1.5, 11.8, 7.6, 2.2, 0, 0, Math.PI * 2); ctx.fill();
      const mirFrG = ctx.createLinearGradient(-8, -13, 8, 13);
      mirFrG.addColorStop(0, "#FFFFFF"); mirFrG.addColorStop(0.55, "#CBD6EC"); mirFrG.addColorStop(1, "#8C9EC6");
      ctx.fillStyle = mirFrG; ctx.strokeStyle = holdIce; ctx.lineWidth = 0.85;
      ctx.beginPath(); ctx.ellipse(0, 0, 8.8, 12.8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Nơ hồng bạc nhỏ trang trí đỉnh gương
      ctx.fillStyle = "#FFA6C8"; ctx.strokeStyle = holdIceSoft; ctx.lineWidth = 0.55;
      ctx.beginPath(); ctx.ellipse(-2.6, -12.6, 2.8, 1.5, -0.25, 0, Math.PI * 2); ctx.ellipse(2.6, -12.6, 2.8, 1.5, 0.25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#FFFFFF"; ctx.beginPath(); ctx.arc(0, -12.6, 1.15, 0, Math.PI * 2); ctx.fill();
      const mirGlG = ctx.createLinearGradient(-6, -10, 6, 10);
      mirGlG.addColorStop(0, "#D8F0FF"); mirGlG.addColorStop(0.55, "#FFEAF4"); mirGlG.addColorStop(1, "#C4DEFA");
      ctx.fillStyle = mirGlG;
      ctx.beginPath(); ctx.ellipse(0, 0, 6.5, 10.2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.88)"; ctx.lineWidth = 1.45;
      ctx.beginPath(); ctx.moveTo(-4, -3); ctx.lineTo(3, -8); ctx.moveTo(-3, 4); ctx.lineTo(4, -2); ctx.stroke();
      ctx.restore();
      ctx.restore();

      // 5. CỤM NẤM PHÁT SÁNG ĐÊM SINH HỌC 3 MÀU (Tập 272) mọc thẳng từ đất rêu sát rìa phải `fy` (có ánh hắt dưới mũ nấm!)
      ctx.save();
      ctx.translate(mShroomX, mShroomY);
      ctx.scale(unit * 1.02, unit * 1.02);
      [[-10, 1, 0.86, "#9CF8D8", "156,248,216"], [0, -1, 1.12, "#A8E0FF", "168,224,255"], [10, 2, 0.74, "#E0C4FF", "224,196,255"]].forEach(([ox, oy, sc0, col, rgb]) => {
        ctx.save(); ctx.translate(ox, oy); ctx.scale(sc0, sc0);
        ctx.save(); ctx.globalCompositeOperation = "screen";
        const sg = ctx.createRadialGradient(0, -7, 1, 0, -7, 22);
        sg.addColorStop(0, `rgba(${rgb}, 0.82)`); sg.addColorStop(0.5, `rgba(${rgb}, 0.26)`); sg.addColorStop(1, `rgba(${rgb}, 0)`);
        ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(0, -7, 22, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        ctx.fillStyle = "#EFFCF8"; ctx.strokeStyle = holdIceSoft; ctx.lineWidth = 0.65;
        traceMPuffyBox(-2.4, -6.2, 4.8, 8.4, 0.16); ctx.fill(); ctx.stroke();
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.arc(0, -5.8, 8.4, Math.PI, 0); ctx.quadraticCurveTo(0, -4.0, -8.4, -5.8); ctx.closePath(); ctx.fill(); ctx.stroke();
        // Gờ sáng phát quang nhẹ dưới mũ nấm
        ctx.strokeStyle = "rgba(255, 255, 255, 0.78)"; ctx.lineWidth = 0.85;
        ctx.beginPath(); ctx.moveTo(-6.2, -5.3); ctx.quadraticCurveTo(0, -4.2, 6.2, -5.3); ctx.stroke();
        ctx.fillStyle = "#FFFFFF"; ctx.beginPath(); ctx.arc(-2.8, -9.2, 1.35, 0, Math.PI * 2); ctx.arc(2.5, -10.0, 1.05, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      });
      ctx.restore();

      // =====================================================================
      // LỚP 5: TIỀN CẢNH BÌA RỪNG LIỀN MẠCH (0 CẮT fy!) — THỀM GỖ SẠP SÁCH TRÁI · HỒ SUỐI PHẢN CHIẾU THẬT CẮT LÁT SÓNG · HẠT CỨNG ĂN VẠ (Tập 56) & ĐÀO RỤNG!
      // =====================================================================
      // 5A. Thềm ván gỗ mộc bo tròn mềm ôm chân sạp sách 古本 sang góc trái (phủ vân gỗ + đầu đinh + cỏ rêu ôm mép!)
      ctx.save();
      const traceDeck = () => {
        ctx.beginPath();
        ctx.moveTo(0, fy - 1);
        ctx.lineTo(mDeckW, fy - 1);
        ctx.quadraticCurveTo(mDeckW - 6 * unit, fy + fh * 0.56, mDeckW - 16 * unit, h + 2);
        ctx.lineTo(0, h + 2);
        ctx.closePath();
      };
      traceDeck();
      const deckG = ctx.createLinearGradient(0, fy - 2, mDeckW, h);
      deckG.addColorStop(0, "#C89C7A"); deckG.addColorStop(0.58, "#A67A5A"); deckG.addColorStop(1, "#805840");
      ctx.fillStyle = deckG; ctx.fill();
      ctx.clip();
      applyCkTexPat(mTex.pat, 0, fy - 2, mDeckW + 4, fh + 6, 0.22);
      ctx.strokeStyle = "rgba(78, 48, 34, 0.34)"; ctx.lineWidth = 0.9;
      for (let pi = 1; pi <= 3; pi++) {
        const py0 = fy + (fh * pi) / 3.8;
        ctx.beginPath(); ctx.moveTo(0, py0); ctx.lineTo(mDeckW - pi * 3.8 * unit, py0); ctx.stroke();
        ctx.fillStyle = "rgba(74, 44, 32, 0.42)";
        ctx.beginPath(); ctx.arc(mDeckW - pi * 3.8 * unit - 6 * unit, py0 - 3.5 * unit, 1.0 * unit, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
      drawGrassTuft(mDeckW - 4 * unit, fy + fh * 0.28, 0.76 * unit, "#469474");
      drawGrassTuft(mDeckW - 10 * unit, fy + fh * 0.74, 0.72 * unit, "#3E8466");

      // 5B. HỒ SUỐI BÌA RỪNG MỞ RỘNG TRONG VẮT — PHẢN CHIẾU THẬT CẮT LÁT SÓNG 1.5px + SÓNG ĐÔI 3D + SỎI ĐÁY + LÁ SEN & HOA NƯỚC!
      const traceForestStream = () => {
        ctx.beginPath();
        ctx.moveTo(mMirrorX - mMirrorRx, mMirrorY + mMirrorRy * 0.04);
        ctx.bezierCurveTo(
          mMirrorX - mMirrorRx * 0.96, mMirrorY - mMirrorRy * 0.98,
          mMirrorX - mMirrorRx * 0.26, mMirrorY - mMirrorRy * 1.12,
          mMirrorX + mMirrorRx * 0.16, mMirrorY - mMirrorRy * 0.96
        );
        ctx.bezierCurveTo(
          mMirrorX + mMirrorRx * 0.64, mMirrorY - mMirrorRy * 1.14,
          mMirrorX + mMirrorRx * 1.04, mMirrorY - mMirrorRy * 0.46,
          mMirrorX + mMirrorRx * 0.98, mMirrorY + mMirrorRy * 0.18
        );
        ctx.bezierCurveTo(
          mMirrorX + mMirrorRx * 0.92, mMirrorY + mMirrorRy * 0.96,
          mMirrorX + mMirrorRx * 0.18, mMirrorY + mMirrorRy * 1.08,
          mMirrorX - mMirrorRx * 0.34, mMirrorY + mMirrorRy * 0.96
        );
        ctx.bezierCurveTo(
          mMirrorX - mMirrorRx * 0.88, mMirrorY + mMirrorRy * 0.98,
          mMirrorX - mMirrorRx * 1.04, mMirrorY + mMirrorRy * 0.48,
          mMirrorX - mMirrorRx, mMirrorY + mMirrorRy * 0.04
        );
        ctx.closePath();
      };

      // Chụp toàn cảnh phía trên (Núi tuyết, Rừng hoa đào, Cầu gỗ, Sạp Kani-chan & Gốc cây kem) làm PHẢN CHIẾU THẬT CẮT LÁT SÓNG!
      const mPudTopY = mMirrorY - mMirrorRy * 1.12;
      const mPudBotY = mMirrorY + mMirrorRy * 1.10;
      const mPudH = Math.max(18, mPudBotY - mPudTopY);
      const mSnapH_px = Math.max(4, Math.round(Math.min(h, Math.max(40, fy + 2)) * bgDpr));
      const mRefC = document.createElement("canvas");
      mRefC.width = c.width;
      mRefC.height = mSnapH_px;
      const mrctx = mRefC.getContext("2d");
      mrctx.translate(0, mSnapH_px);
      mrctx.scale(1, -1);
      mrctx.drawImage(c, 0, 0, c.width, mSnapH_px, 0, 0, c.width, mSnapH_px);

      // Viền bờ rêu ẩm lõm sâu quanh mặt hồ suối (tuyệt đối KHÔNG vẽ viền trắng cứng!)
      ctx.save();
      traceForestStream();
      ctx.strokeStyle = "rgba(38, 86, 74, 0.56)";
      ctx.lineWidth = 4.4;
      ctx.stroke();
      ctx.strokeStyle = "rgba(176, 198, 206, 0.36)";
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.clip();
      // (1) Gradient mặt nước 4 mốc trong suốt: xanh băng sâu -> lam phấn -> xanh ngọc bích sáng
      const strmG = ctx.createLinearGradient(mMirrorX, mMirrorY - mMirrorRy, mMirrorX, mMirrorY + mMirrorRy);
      strmG.addColorStop(0, "#4B96CC");
      strmG.addColorStop(0.30, "#74BCEE");
      strmG.addColorStop(0.66, "#A6DCF8");
      strmG.addColorStop(1, "#CBF0FA");
      ctx.fillStyle = strmG;
      ctx.fillRect(mMirrorX - mMirrorRx * 1.25, mMirrorY - mMirrorRy * 1.25, mMirrorRx * 2.5, mMirrorRy * 2.5);

      // Mép nước nông ánh ngọc bích trong veo
      const mShallowG = ctx.createRadialGradient(mMirrorX, mMirrorY - mMirrorRy * 0.05, mMirrorRx * 0.32, mMirrorX, mMirrorY, mMirrorRx * 1.06);
      mShallowG.addColorStop(0, "rgba(84, 208, 204, 0)");
      mShallowG.addColorStop(0.72, "rgba(104, 214, 206, 0.24)");
      mShallowG.addColorStop(1, "rgba(128, 222, 204, 0.48)");
      ctx.fillStyle = mShallowG;
      ctx.fillRect(mMirrorX - mMirrorRx * 1.25, mMirrorY - mMirrorRy * 1.25, mMirrorRx * 2.5, mMirrorRy * 2.5);

      // 5 viên sỏi trắng-ngọc chìm dưới đáy nước nông + vân nắng caustic mờ đáy suối
      [
        [mMirrorX - mMirrorRx * 0.60, mMirrorY + mMirrorRy * 0.42, 6.2 * unit, 2.7 * unit, -0.18],
        [mMirrorX - mMirrorRx * 0.42, mMirrorY + mMirrorRy * 0.64, 4.4 * unit, 2.0 * unit, 0.22],
        [mMirrorX + mMirrorRx * 0.56, mMirrorY + mMirrorRy * 0.50, 5.8 * unit, 2.5 * unit, 0.14],
        [mMirrorX + mMirrorRx * 0.32, mMirrorY + mMirrorRy * 0.68, 3.8 * unit, 1.7 * unit, -0.12],
        [mMirrorX + mMirrorRx * 0.66, mMirrorY - mMirrorRy * 0.20, 4.5 * unit, 2.0 * unit, 0.28],
      ].forEach(([sx0, sy0, rx0, ry0, rot]) => {
        ctx.save(); ctx.translate(sx0, sy0); ctx.rotate(rot);
        ctx.fillStyle = "rgba(42, 110, 134, 0.26)";
        ctx.beginPath(); ctx.ellipse(0, 0.8, rx0 * 1.05, ry0, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "rgba(182, 230, 240, 0.50)";
        ctx.beginPath(); ctx.ellipse(0, 0, rx0, ry0, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      });

      // Bóng bờ rêu lõm phía trên đổ xuống mép nước
      const mBankDepthG = ctx.createLinearGradient(0, mMirrorY - mMirrorRy * 1.12, 0, mMirrorY - mMirrorRy * 0.16);
      mBankDepthG.addColorStop(0, "rgba(28, 72, 74, 0.54)");
      mBankDepthG.addColorStop(0.55, "rgba(38, 88, 92, 0.20)");
      mBankDepthG.addColorStop(1, "rgba(38, 88, 92, 0)");
      ctx.fillStyle = mBankDepthG;
      ctx.fillRect(mMirrorX - mMirrorRx * 1.2, mMirrorY - mMirrorRy * 1.2, mMirrorRx * 2.4, mMirrorRy * 1.12);

      // (2) PHẢN CHIẾU THẬT CẮT LÁT THEO SÓNG 1.5px (Wave-Displaced Real Reflection): Núi tuyết, Rừng đào, Cầu gỗ & Sạp Kani-chan in bóng thật!
      const mStrip = 1.5;
      const mScaleR = (fy * 0.72) / Math.max(24, mPudH);
      for (let dy = 0; dy < mPudH; dy += mStrip) {
        const tF = dy / mPudH;
        const srcY_px = Math.min(mSnapH_px - 2, Math.max(0, dy * mScaleR * bgDpr));
        const srcH_px = Math.max(1, Math.min(mSnapH_px - srcY_px, mStrip * mScaleR * bgDpr));
        const waveShift = Math.sin(dy * 0.56 + 0.4) * (1.1 + tF * 3.8) + Math.cos(dy * 1.48) * (0.45 + tF * 1.2);
        ctx.globalAlpha = 0.68 - tF * 0.24;
        ctx.drawImage(mRefC, 0, srcY_px, c.width, srcH_px, waveShift - 6, mPudTopY + dy, w + 12, mStrip + 0.6);
      }
      ctx.globalAlpha = 1;
      if (typeof releaseCanvas === "function") releaseCanvas(mRefC);

      // (3) 12 cặp gợn sóng nổi khối 3D (bụng sóng xanh mát mỏng ngay dưới đỉnh sóng sáng trắng-hồng!)
      for (let ri = 0; ri < 12; ri++) {
        const tR = (ri + 0.35) / 12;
        const ry0 = mMirrorY - mMirrorRy * 0.74 + tR * (mMirrorRy * 1.50);
        const rw0 = (6.8 + tR * 15.8) * unit;
        const rxOff = Math.sin(ri * 2.45) * mMirrorRx * 0.54;
        const sag = ri % 2 === 0 ? 0.9 : -0.9;
        ctx.strokeStyle = "rgba(44, 114, 152, 0.28)";
        ctx.lineWidth = (0.85 + tR * 0.44) * unit;
        ctx.beginPath();
        ctx.moveTo(mMirrorX + rxOff - rw0 * 0.5, ry0 + 0.95);
        ctx.quadraticCurveTo(mMirrorX + rxOff, ry0 + 0.95 + sag, mMirrorX + rxOff + rw0 * 0.5, ry0 + 0.95);
        ctx.stroke();

        ctx.strokeStyle = ri % 3 === 0 ? "rgba(255,255,255,0.78)" : "rgba(255,228,242,0.58)";
        ctx.lineWidth = (0.65 + tR * 0.42) * unit;
        ctx.beginPath();
        ctx.moveTo(mMirrorX + rxOff - rw0 * 0.5, ry0);
        ctx.quadraticCurveTo(mMirrorX + rxOff, ry0 + sag, mMirrorX + rxOff + rw0 * 0.5, ry0);
        ctx.stroke();
      }

      // (4) 3 LÁ SEN BẠC HÀ NHỎ + 1 BÔNG HOA NƯỚC HỒNG PHẤN NỔI TRÊN HỒ SUỐI!
      const drawIceLilyPad = (lx, ly, rx0, ry0, notchAng) => {
        ctx.save(); ctx.translate(lx, ly);
        ctx.fillStyle = "rgba(24, 78, 86, 0.34)";
        ctx.beginPath(); ctx.ellipse(0, 1.8, rx0 * 1.02, ry0 * 1.02, 0, 0, Math.PI * 2); ctx.fill();
        const lg = ctx.createLinearGradient(-rx0, -ry0, rx0, ry0);
        lg.addColorStop(0, "#44907C"); lg.addColorStop(0.55, "#6CC0A2"); lg.addColorStop(1, "#A0E4C6");
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.ellipse(0, 0, rx0, ry0, 0, notchAng + 0.24, notchAng + Math.PI * 2 - 0.24);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = "rgba(222, 252, 238, 0.46)"; ctx.lineWidth = 0.65;
        ctx.beginPath();
        ctx.moveTo(0, 0); ctx.lineTo(-rx0 * 0.58, -ry0 * 0.30);
        ctx.moveTo(0, 0); ctx.lineTo(rx0 * 0.52, ry0 * 0.34);
        ctx.moveTo(0, 0); ctx.lineTo(-rx0 * 0.16, ry0 * 0.56);
        ctx.stroke();
        ctx.restore();
      };
      const ilp1X = mMirrorX + mMirrorRx * 0.60, ilp1Y = mMirrorY - mMirrorRy * 0.14;
      const ilp2X = mMirrorX + mMirrorRx * 0.44, ilp2Y = mMirrorY - mMirrorRy * 0.40;
      const ilp3X = mMirrorX - mMirrorRx * 0.62, ilp3Y = mMirrorY + mMirrorRy * 0.24;
      drawIceLilyPad(ilp1X, ilp1Y, 9.0 * unit, 4.2 * unit, 2.65);
      drawIceLilyPad(ilp2X, ilp2Y, 6.2 * unit, 2.9 * unit, 0.55);
      drawIceLilyPad(ilp3X, ilp3Y, 8.2 * unit, 3.8 * unit, 0.42);
      // Bông hoa nước hồng-trắng nở xinh trên lá sen phải
      ctx.save(); ctx.translate(ilp1X - 1.2 * unit, ilp1Y - 1.2 * unit);
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2 - 0.2;
        ctx.fillStyle = p % 2 === 0 ? "#FFFFFF" : "#FFBCD8";
        ctx.beginPath(); ctx.ellipse(Math.cos(a) * 2.5 * unit, Math.sin(a) * 1.5 * unit, 2.3 * unit, 1.25 * unit, a, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = "#FFE282"; ctx.beginPath(); ctx.arc(0, 0, 1.3 * unit, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // (5) 4 cánh hoa đào trôi nhẹ trên mặt hồ suối kèm vòng gợn sóng đồng tâm mảnh!
      [
        [mMirrorX - mMirrorRx * 0.24, mMirrorY - mMirrorRy * 0.22, 0.35],
        [mMirrorX + mMirrorRx * 0.12, mMirrorY + mMirrorRy * 0.18, -0.50],
        [mMirrorX - mMirrorRx * 0.38, mMirrorY + mMirrorRy * 0.46, 0.85],
        [mMirrorX + mMirrorRx * 0.34, mMirrorY + mMirrorRy * 0.34, -0.25],
      ].forEach(([px0, py0, rot], idx) => {
        ctx.strokeStyle = "rgba(255, 255, 255, 0.40)"; ctx.lineWidth = 0.65;
        ctx.beginPath(); ctx.ellipse(px0, py0 + 0.5, (6.5 + (idx % 2) * 3.0) * unit, (2.2 + (idx % 2) * 0.9) * unit, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = idx % 2 === 0 ? "#FFC0DA" : "#FFF0F6";
        ctx.beginPath(); ctx.ellipse(px0, py0, 2.7 * unit, 1.35 * unit, rot, 0, Math.PI * 2); ctx.fill();
      });
      ctx.restore();

      // Sỏi cuội băng-trắng, bụi cỏ rêu & hoa dại ôm sát bờ hồ suối (hòa vào rừng 100%!)
      drawPebbleStone(mMirrorX - mMirrorRx * 0.82, mMirrorY - mMirrorRy * 0.48, 4.8 * unit, 2.3 * unit, -0.20, "#D4E8F2", "#FFFFFF", "rgba(76,128,162,0.44)");
      drawPebbleStone(mMirrorX + mMirrorRx * 0.84, mMirrorY + mMirrorRy * 0.48, 4.4 * unit, 2.1 * unit, 0.18, "#CCE2EE", "#F6FCFF", "rgba(76,128,162,0.44)");
      drawGrassTuft(mMirrorX - mMirrorRx * 0.92, mMirrorY + mMirrorRy * 0.40, 0.80 * unit, "#3E8466");
      drawGrassTuft(mMirrorX + mMirrorRx * 0.92, mMirrorY - mMirrorRy * 0.32, 0.76 * unit, "#4A9676");
      drawDaisy(mMirrorX - mMirrorRx * 0.86, mMirrorY + mMirrorRy * 0.24, 2.3 * unit, "#FFFFFF", "#F8C848");
      drawDaisy(mMirrorX + mMirrorRx * 0.88, mMirrorY - mMirrorRy * 0.46, 2.2 * unit, "#FFEAF2", "#F8C848");

      // 5C. Quả hạt vỏ cứng có vết nứt (Tập 56 — Momonga đập không vỡ lăn ra ăn vạ!) đặt trên thềm gỗ trái
      ctx.save();
      ctx.translate(Math.max(24 * unit, mDeckW * 0.56), fy + fh * 0.58);
      ctx.scale(unit * 0.88, unit * 0.88);
      ctx.fillStyle = "rgba(56, 36, 26, 0.34)";
      ctx.beginPath(); ctx.ellipse(1.2, 5.2, 9.0, 2.5, 0, 0, Math.PI * 2); ctx.fill();
      const nutG = ctx.createRadialGradient(-2.8, -2.8, 1, 0, 0, 8.8);
      nutG.addColorStop(0, "#EBC08A"); nutG.addColorStop(0.55, "#A86C40"); nutG.addColorStop(1, "#6A3C20");
      ctx.fillStyle = nutG; ctx.strokeStyle = holdWood; ctx.lineWidth = 0.82;
      ctx.beginPath();
      ctx.moveTo(0, -7.2); ctx.bezierCurveTo(7.8, -5.8, 8.2, 3.6, 0, 5.2);
      ctx.bezierCurveTo(-8.2, 3.6, -7.8, -5.8, 0, -7.2);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "#4A2A18"; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(-2, -3.2); ctx.lineTo(0.5, -0.5); ctx.lineTo(-1, 1.6); ctx.stroke();
      ctx.fillStyle = "rgba(255, 246, 224, 0.65)";
      ctx.beginPath(); ctx.ellipse(-3.2, -3.4, 2.0, 1.0, -0.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // 5D. Góc bờ phải (né gọn Momonga!): Đá cuội trắng-xanh & Trái đào rừng rụng trên thảm cỏ rêu
      drawPebbleStone(mRightBankX - 4 * unit, fy + fh * 0.64, 8.2 * unit, 3.4 * unit, -0.08, "#E8F6FF", "#FFFFFF", "rgba(92,148,194,0.44)");
      drawPeachFruit(mRightBankX + 6 * unit, fy + fh * 0.52, 0.52 * unit, false);

      // =====================================================================
      // LỚP 6: CHÙM TIA NẮNG SỚM LỌC QUA TÁN RỪNG + VÂN GIẤY MÀU NƯỚC HẬU KỲ
      // =====================================================================
      drawCkCoordinatedLight({
        sunX: mSunX, sunY: mSunY,
        coreRgb: "255,255,252", haloRgb: "212,236,255", beamRgb: "255,236,246",
        beamAlpha: 0.21, rays: [-0.26, -0.04, 0.18, 0.40], topGlowAlpha: 0.18,
      });

      if (typeof releaseCanvas === "function") releaseCanvas(mTex.tile);
      applyCkWatercolorGrain(0x4D4F4D99, 0.042, [-2, 1, 5]);
    } else {
      // =====================================================================
      // 1. CHIIKAWA (light) v201 ULTRA — ĐỢT 3 — CẢNH XA GIÀU CHI TIẾT (LÀNG VÒM · SUỐI BẠC · RẶNG ĐÀO · RÀO GỖ) · HỒ NƯỚC MỞ RỘNG TRONG VẮT CÓ LÁ SEN & ĐÁ CUỘI!
      //    • Áp dụng kỹ thuật dựng hình 4-Pass chuẩn Hươu Patronus:
      //      Pass 1: Chuỗi Bézier mượt liên tục & Tapered Spline ·
      //      Pass 2: Shading đa tầng trong clip() có Terminator Saturation Shift + Bounce Light + Clipped Micro-Texture ·
      //      Pass 3: Nét điêu khắc chi tiết bên trong khối (vân gỗ, thớ vỏ cây, đường khâu, mặt cắt pha lê, gân đá, thanh kính) ·
      //      Pass 4: Viền sáng 2 lớp screen (Light Wrap bloom + crisp rim) & Colored-Lineart chọn lọc (0% #000000!).
      //    • Tăng cường Đổ Bóng 3 Lớp Tinted + Quầng Sáng Cửa Sổ kiểu Đại Sảnh Đường Hogwarts + Phản Xạ Nước Lật Trục Y bẻ sóng & Caustic!
      //    • Nguồn sáng chính: Mặt trời bình minh trên-phải `(sunX, sunY)` · Hướng gió thống nhất: `windDir = +1`
      // =====================================================================
      const CM = getChiikawaSceneMetrics(w, h);
      const {
        unit, spread, isWide,
        sunX, sunY,
        windmillX, windmillY, windmillSc,
        domeX, domeY, domeSc,
        treeX, treeBaseY, treeSc,
        boardX, boardY, boardSc,
        hotcakeX, hotcakeY, hotcakeSc,
        picnicX, picnicY, picnicSc,
        puddleX, puddleY, puddleRx, puddleRy,
        pierrotX, pierrotY, pierrotSc,
      } = CM;

      let cSeed = 0x43483137;
      const cRand = () => {
        cSeed = (cSeed * 1664525 + 1013904223) >>> 0;
        return cSeed / 4294967296;
      };
      const cNoise = (t, off = 0) =>
        Math.sin(t * 5.8 + off) * 0.52 +
        Math.sin(t * 13.7 + off * 1.9) * 0.30 +
        Math.cos(t * 25.3 + off * 2.4) * 0.18;

      // Colored-lineart mảnh chọn lọc (chỉ dùng cho trung/tiền cảnh; hậu cảnh xa 0% stroke; TUYỆT ĐỐI CẤM #000000!)
      const lineWood = "rgba(104, 62, 46, 0.56)";
      const lineDome = "rgba(108, 92, 96, 0.44)";
      const cTex = createCkTexTile(0x43484999, [4, 4, -2], "rgba(68, 96, 56, 0.16)", 16);
      const linePink = "rgba(156, 68, 94, 0.50)";
      const lineWarm = "rgba(136, 68, 34, 0.52)";
      const lineStone = "rgba(78, 92, 82, 0.46)";
      const lineCrystal = "rgba(78, 146, 204, 0.58)";

      // Helper 1: Hình khối bo phồng mềm (Multi-Bezier 8 đoạn cong liên tục, 0 góc cứng)
      const traceSoftPlump = (x, y, bw, bh, bulge = 0.08) => {
        const bx = bw * bulge;
        const by = bh * bulge;
        const r = Math.min(bw, bh) * 0.24;
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.quadraticCurveTo(x + bw * 0.5, y - by, x + bw - r, y);
        ctx.quadraticCurveTo(x + bw + bx * 0.3, y, x + bw, y + r);
        ctx.quadraticCurveTo(x + bw + bx, y + bh * 0.5, x + bw, y + bh - r);
        ctx.quadraticCurveTo(x + bw + bx * 0.3, y + bh, x + bw - r, y + bh);
        ctx.quadraticCurveTo(x + bw * 0.5, y + bh + by, x + r, y + bh);
        ctx.quadraticCurveTo(x - bx * 0.3, y + bh, x, y + bh - r);
        ctx.quadraticCurveTo(x - bx, y + bh * 0.5, x, y + r);
        ctx.quadraticCurveTo(x - bx * 0.3, y, x + r, y);
        ctx.closePath();
      };

      // Helper 2: Tapered Spline tính vector pháp tuyến 2 bên cho thân/cành cây anh đào & dòng chảy
      const traceTaperedBranch = (pts, widths) => {
        const left = [], right = [], n = pts.length;
        for (let i = 0; i < n; i++) {
          const prev = pts[Math.max(0, i - 1)];
          const next = pts[Math.min(n - 1, i + 1)];
          let tx = next[0] - prev[0], ty = next[1] - prev[1];
          const len = Math.hypot(tx, ty) || 1;
          tx /= len; ty /= len;
          const nx = -ty, ny = tx;
          const hw = widths[i] * 0.5;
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

      const sampleCubic = (p0, c1, c2, p1, steps = 14) => {
        const out = [];
        for (let i = 0; i <= steps; i++) {
          const t = i / steps, it = 1 - t;
          out.push([
            it * it * it * p0[0] + 3 * it * it * t * c1[0] + 3 * it * t * t * c2[0] + t * t * t * p1[0],
            it * it * it * p0[1] + 3 * it * it * t * c1[1] + 3 * it * t * t * c2[1] + t * t * t * p1[1],
          ]);
        }
        return out;
      };

      // Helper 3: Patronus 2-Layer Screen Light Wrap (lớp ngoài bloom mềm + lớp trong mảnh sắc sáng rực!)
      const strokePatronusLightWrap = (traceFn, outerW = 3.0, innerW = 1.05, bloomCol = "rgba(255, 242, 198, 0.30)", crispCol = "rgba(255, 253, 236, 0.90)") => {
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        traceFn();
        ctx.strokeStyle = bloomCol;
        ctx.lineWidth = outerW;
        ctx.stroke();
        ctx.strokeStyle = crispCol;
        ctx.lineWidth = innerW;
        ctx.stroke();
        ctx.restore();
      };

      // Helper 4: Mây Cumulus Offscreen Alpha-Offset Backlit (hào quang nắng sớm + bụng bóng oải hương-lam + bounce cỏ + viền backlit tinh khôi!)
      const drawDayAlphaCloud = (clx, cly, sc, variant = 0, sunDir = 1, alpha = 0.94) => {
        const puffs =
          variant === 1
            ? [[-56, 12, 18], [-38, 4, 24], [-18, -7, 30], [4, -12, 28], [24, -4, 24], [44, 6, 19], [58, 12, 14], [-24, 13, 22], [2, 12, 26], [26, 13, 22]]
            : variant === 2
            ? [[-46, 11, 16], [-26, 3, 22], [-6, -8, 26], [16, -3, 22], [34, 6, 17], [48, 11, 13], [-14, 12, 20], [10, 12, 21]]
            : [[-60, 12, 18], [-42, 4, 25], [-20, -5, 29], [2, -14, 34], [24, -7, 27], [42, 3, 22], [58, 10, 16], [-30, 13, 22], [-4, 13, 27], [22, 13, 24]];
        const cw = 260, ch = 128, cx0 = 130, cy0 = 74;

        const maskC = document.createElement("canvas");
        maskC.width = cw; maskC.height = ch;
        const mctx = maskC.getContext("2d");
        mctx.translate(cx0, cy0);
        for (let i = 0; i < puffs.length; i++) {
          const [px0, py0, pr] = puffs[i];
          const pg = mctx.createRadialGradient(px0, py0, pr * 0.12, px0, py0, pr * 1.18);
          pg.addColorStop(0, "rgba(255,255,255,1)"); pg.addColorStop(0.54, "rgba(255,255,255,0.94)");
          pg.addColorStop(0.82, "rgba(255,255,255,0.44)"); pg.addColorStop(1, "rgba(255,255,255,0)");
          mctx.fillStyle = pg; mctx.beginPath(); mctx.arc(px0, py0, pr * 1.18, 0, Math.PI * 2); mctx.fill();
        }
        mctx.globalCompositeOperation = "destination-in";
        const cutG = mctx.createLinearGradient(0, -54, 0, 32);
        cutG.addColorStop(0, "rgba(0,0,0,1)"); cutG.addColorStop(0.75, "rgba(0,0,0,1)");
        cutG.addColorStop(0.92, "rgba(0,0,0,0.40)"); cutG.addColorStop(1, "rgba(0,0,0,0)");
        mctx.fillStyle = cutG; mctx.fillRect(-cx0, -cy0, cw, ch);

        const rimC = document.createElement("canvas");
        rimC.width = cw; rimC.height = ch;
        const rctx = rimC.getContext("2d");
        rctx.drawImage(maskC, 0, 0);
        rctx.globalCompositeOperation = "source-in";
        rctx.fillStyle = "rgba(255, 253, 236, 0.98)";
        rctx.fillRect(0, 0, cw, ch);
        rctx.globalCompositeOperation = "destination-out";
        rctx.drawImage(maskC, -sunDir * 4.0, 5.2);

        const bodyC = document.createElement("canvas");
        bodyC.width = cw; bodyC.height = ch;
        const bctx = bodyC.getContext("2d");
        bctx.drawImage(maskC, 0, 0);
        bctx.globalCompositeOperation = "source-in";
        const bG = bctx.createLinearGradient(0, cy0 - 46, 0, cy0 + 26);
        bG.addColorStop(0, "#FFFFFF");
        bG.addColorStop(0.46, "#F8FBFF");
        bG.addColorStop(0.78, "#C6DCF2");
        bG.addColorStop(1, "#D8E4CE"); // Bounce light xanh nắng dịu từ đồng cỏ lên bụng mây
        bctx.fillStyle = bG; bctx.fillRect(0, 0, cw, ch);

        bctx.globalCompositeOperation = "source-atop";
        const belG = bctx.createLinearGradient(0, cy0 - 10, 0, cy0 + 26);
        belG.addColorStop(0, "rgba(116, 146, 192, 0)");
        belG.addColorStop(0.56, "rgba(122, 152, 198, 0.22)");
        belG.addColorStop(1, "rgba(220, 232, 196, 0.24)");
        bctx.fillStyle = belG; bctx.fillRect(0, 0, cw, ch);

        const drawW = cw * sc * 0.70, drawH = ch * sc * 0.70;
        const dx0 = clx - drawW * 0.5, dy0 = cly - drawH * 0.56;
        ctx.save();
        ctx.globalAlpha = alpha;
        // Hào quang nắng sớm ấm phía sau lưng cụm mây hướng về mặt trời
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        ctx.translate(clx + sunDir * 6 * sc, cly - 5 * sc);
        ctx.scale(1.0, 0.46);
        const cgH = ctx.createRadialGradient(0, 0, 5 * sc, 0, 0, 70 * sc);
        cgH.addColorStop(0, "rgba(255, 250, 224, 0.36)");
        cgH.addColorStop(0.55, "rgba(255, 240, 200, 0.14)");
        cgH.addColorStop(1, "rgba(255, 240, 200, 0)");
        ctx.fillStyle = cgH; ctx.beginPath(); ctx.arc(0, 0, 70 * sc, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        ctx.drawImage(bodyC, dx0, dy0, drawW, drawH);
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        ctx.globalAlpha = alpha * 0.50;
        ctx.drawImage(rimC, dx0 - drawW * 0.025 + sunDir * 1.5, dy0 - drawH * 0.025 - 1.5, drawW * 1.05, drawH * 1.05);
        ctx.globalAlpha = alpha * 0.90;
        ctx.drawImage(rimC, dx0, dy0, drawW, drawH);
        ctx.restore();
        ctx.restore();
        if (typeof releaseCanvas === "function") {
          releaseCanvas(maskC); releaseCanvas(rimC); releaseCanvas(bodyC);
        }
      };

      // Helper 5: Hệ thống đổ bóng 3 lớp Tinted dày & sâu (Directional Cast Shadow kéo dài ngược nắng + Contact AO sắc đậm — 0% #000000!)
      const drawMeadowShadow3 = (sx, sy, rxS, ryS, castDx = -22, tint = "moss") => {
        const colDeep = tint === "stone" ? "58, 48, 62" : "34, 72, 54";
        const colMid = tint === "stone" ? "82, 68, 76" : "46, 92, 66";

        // (b) Directional Cast Shadow kéo dài chéo sang trái-dưới (ngược mặt trời trên-phải) & mờ mềm ở đuôi bóng
        ctx.save();
        ctx.translate(sx + castDx * 0.55, sy + ryS * 0.28);
        ctx.rotate(-0.06);
        const cRx = rxS + Math.abs(castDx) * 0.85;
        const cG = ctx.createRadialGradient(-castDx * 0.18, 0, rxS * 0.10, 0, 0, cRx);
        cG.addColorStop(0, `rgba(${colMid}, 0.48)`);
        cG.addColorStop(0.54, `rgba(${colMid}, 0.26)`);
        cG.addColorStop(1, `rgba(${colMid}, 0)`);
        ctx.fillStyle = cG;
        ctx.beginPath(); ctx.ellipse(0, 0, cRx, ryS * 1.18, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        // (a) Contact Shadow / Ambient Occlusion (AO) gắt, hẹp, đậm sắc lạnh sát khe tiếp xúc đất (chống dán sticker!)
        const aoG = ctx.createRadialGradient(sx, sy + 0.5, rxS * 0.08, sx, sy + 0.5, rxS * 0.98);
        aoG.addColorStop(0, `rgba(${colDeep}, 0.64)`);
        aoG.addColorStop(0.58, `rgba(${colDeep}, 0.34)`);
        aoG.addColorStop(1, `rgba(${colDeep}, 0)`);
        ctx.fillStyle = aoG;
        ctx.beginPath(); ctx.ellipse(sx, sy + 0.6, rxS * 0.98, ryS * 0.54, 0, 0, Math.PI * 2); ctx.fill();
      };

      // =====================================================================
      // LỚP 1: BẦU TRỜI BÌNH MINH GHIBLI TRONG TRẺO 6 MỐC + MẶT TRỜI SỚM TRÊN-PHẢI
      // =====================================================================
      const skyG = ctx.createLinearGradient(0, 0, 0, fy * 0.88);
      skyG.addColorStop(0, "#4E98DE");
      skyG.addColorStop(0.20, "#72BAF2");
      skyG.addColorStop(0.45, "#A5D9FA");
      skyG.addColorStop(0.70, "#D9F0FE");
      skyG.addColorStop(0.88, "#FBF3DE");
      skyG.addColorStop(1, "#FFE7C6");
      ctx.fillStyle = skyG;
      ctx.fillRect(0, 0, w, fy + 2);

      // Hào quang nắng sớm dịu nhẹ trên-phải (không làm cháy trắng nền trời)
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      const sunOuterG = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, Math.max(w * 0.46, 200));
      sunOuterG.addColorStop(0, "rgba(255, 253, 236, 0.90)");
      sunOuterG.addColorStop(0.18, "rgba(255, 241, 196, 0.48)");
      sunOuterG.addColorStop(0.48, "rgba(255, 224, 178, 0.16)");
      sunOuterG.addColorStop(1, "rgba(255, 218, 178, 0)");
      ctx.fillStyle = sunOuterG;
      ctx.fillRect(0, 0, w, fy);
      ctx.fillStyle = "#FFFDF4";
      ctx.beginPath(); ctx.arc(sunX, sunY, 13.5 * Math.min(unit, 1.20), 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // =====================================================================
      // LỚP 2: MÂY CUMULUS GHIBLI CÓ KHỐI HỘI HỌA (ĐỈNH KEM SÁNG · BỤNG OẢI HƯƠNG-LAM · 0% NHÒE BỆT!)
      // =====================================================================
      drawCkCirrusWisps([
        [cx - w * 0.14, fy * 0.09, Math.min(w * 0.24, 168), 6.4, -0.04, 0.82],
        [cx + w * 0.16, fy * 0.12, Math.min(w * 0.20, 142), 5.6, -0.02, 0.72],
      ], "255,253,246", 0.30);

      const clSc = Math.min(unit * 0.96, 1.22);
      // Cụm mây Cumulus Alpha-Offset Backlit Rim đón nắng bình minh từ trên-phải (Đàn chim đồng quê 6-frame bay 60fps ở merch.js!)
      drawDayAlphaCloud(cx + spread * 0.42, fy * 0.42, 1.06 * clSc, 0, 1, 0.92);
      drawDayAlphaCloud(cx - spread * 0.28, fy * 0.20, 0.88 * clSc, 2, 1, 0.92);
      drawDayAlphaCloud(cx + spread * 0.88, fy * 0.22, 0.80 * clSc, 1, -1, 0.84);
      if (isWide) {
        drawDayAlphaCloud(w * 0.13, fy * 0.34, 0.94 * clSc, 1, 1, 0.86);
      }

      // =====================================================================
      // LỚP 3: NÚI XA 2 TẦNG CÓ ĐỈNH NẮNG · LÀNG VÒM CHIIKAWA XA · SUỐI BẠC & CẦU GỖ NHỎ · RẶNG ANH ĐÀO & HÀNG RÀO ĐỒI!
      // =====================================================================
      // 3A-0. Rặng núi Alpine xa tít tầng sâu (hòa sương tím-lam nhạt + chỏm tuyết ánh nắng sớm!)
      const ultraMtG = ctx.createLinearGradient(0, fy * 0.29, 0, fy * 0.58);
      ultraMtG.addColorStop(0, "rgba(164, 198, 232, 0.62)");
      ultraMtG.addColorStop(0.55, "rgba(196, 222, 246, 0.44)");
      ultraMtG.addColorStop(1, "rgba(236, 246, 252, 0.12)");
      ctx.fillStyle = ultraMtG;
      ctx.beginPath();
      ctx.moveTo(0, fy);
      const ultraPts = [];
      for (let i = 0; i <= 26; i++) {
        const u = i / 26;
        const py0 = fy * 0.385 - Math.sin(u * Math.PI * 1.4 + 0.4) * (fy * 0.042) + cNoise(u * 5.1, 3.7) * (fy * 0.044);
        ultraPts.push([u * w, py0]);
        ctx.lineTo(u * w, py0);
      }
      ctx.lineTo(w, fy); ctx.closePath(); ctx.fill();

      // Vệt đỉnh núi xa bắt nắng sáng dịu
      ctx.strokeStyle = "rgba(255, 252, 238, 0.46)";
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ultraPts.forEach(([px0, py0], i) => { if (i === 0) ctx.moveTo(px0, py0); else ctx.lineTo(px0, py0); });
      ctx.stroke();

      // 3A. Dãy núi xanh-lam chính có diện nắng/bóng rõ khối
      const farMt1G = ctx.createLinearGradient(0, fy * 0.36, 0, fy * 0.65);
      farMt1G.addColorStop(0, "rgba(128, 174, 214, 0.78)");
      farMt1G.addColorStop(0.58, "rgba(168, 204, 232, 0.58)");
      farMt1G.addColorStop(1, "rgba(226, 242, 250, 0.22)");
      ctx.fillStyle = farMt1G;
      ctx.beginPath();
      ctx.moveTo(0, fy);
      const farMtPts = [];
      for (let i = 0; i <= 28; i++) {
        const u = i / 28;
        const ridge = fy * 0.455 + Math.sin(u * Math.PI * 1.15 - 0.3) * (fy * 0.044) + cNoise(u * 4.2, 1.4) * (fy * 0.046);
        farMtPts.push([u * w, ridge]);
        ctx.lineTo(u * w, ridge);
      }
      ctx.lineTo(w, fy); ctx.closePath(); ctx.fill();

      // Diện núi xa đón nắng sớm bên phải & bóng lam bên trái (tạo khối núi thật, không phẳng!)
      [
        [[w * 0.24, farMtPts[7][1]], [w * 0.34, farMtPts[10][1]], [w * 0.42, fy * 0.62], [w * 0.26, fy * 0.62], "rgba(255, 249, 224, 0.34)"],
        [[w * 0.60, farMtPts[17][1]], [w * 0.78, farMtPts[22][1]], [w * 0.85, fy * 0.62], [w * 0.65, fy * 0.62], "rgba(255, 249, 224, 0.38)"],
        [[w * 0.24, farMtPts[7][1]], [w * 0.12, farMtPts[3][1]], [w * 0.10, fy * 0.62], [w * 0.26, fy * 0.62], "rgba(88, 134, 180, 0.24)"],
        [[w * 0.60, farMtPts[17][1]], [w * 0.49, farMtPts[14][1]], [w * 0.47, fy * 0.62], [w * 0.65, fy * 0.62], "rgba(92, 138, 184, 0.20)"],
      ].forEach(([p0, p1, p2, p3, col]) => {
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.lineTo(p3[0], p3[1]); ctx.closePath(); ctx.fill();
      });

      // Rãnh tuyết nắng sớm (alpine snow veins) & vân màu nước nhẹ trên dãy núi xa
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, fy);
      farMtPts.forEach(([px0, py0]) => ctx.lineTo(px0, py0));
      ctx.lineTo(w, fy); ctx.closePath();
      ctx.clip();
      applyCkTexPat(cTex.pat, 0, fy * 0.36, w, fy * 0.30, 0.12);
      ctx.strokeStyle = "rgba(255, 253, 240, 0.44)";
      ctx.lineWidth = 1.15 * unit;
      [7, 17, 22].forEach((pi) => {
        const [pkX, pkY] = farMtPts[pi];
        ctx.beginPath();
        ctx.moveTo(pkX + 1.5 * unit, pkY + 2);
        ctx.quadraticCurveTo(pkX + 10 * unit, pkY + 14 * unit, pkX + 20 * unit, pkY + 28 * unit);
        ctx.stroke();
      });
      ctx.restore();

      // Sương sớm bình minh dịu kẹp giữa dãy núi xa và đồi đồng quê
      ctx.save();
      ctx.translate(cx, fy * 0.56);
      ctx.scale(1, (fy * 0.085) / Math.max(1, Math.min(w * 0.64, 400)));
      const mist1 = ctx.createRadialGradient(0, 0, 4, 0, 0, Math.min(w * 0.64, 400));
      mist1.addColorStop(0, "rgba(255, 251, 234, 0.64)");
      mist1.addColorStop(0.58, "rgba(224, 240, 250, 0.30)");
      mist1.addColorStop(1, "rgba(224, 240, 250, 0)");
      ctx.fillStyle = mist1;
      ctx.beginPath(); ctx.arc(0, 0, Math.min(w * 0.64, 400), 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // 3B. Đồi xa đồng quê + Rặng cây bách/anh đào xa + Làng nhà vòm Chiikawa mờ sương + Cối Xay Gió thoáng 100%!
      const farHillY = (px) => {
        const u = px / Math.max(1, w);
        const wmMound = Math.exp(-Math.pow((px - windmillX) / (115 * unit), 2)) * (fy * 0.055);
        return fy * 0.60 - Math.sin(u * Math.PI * 1.1) * (fy * 0.028) - wmMound + Math.cos(u * Math.PI * 2.2) * (fy * 0.014);
      };
      const farHillG = ctx.createLinearGradient(0, fy * 0.50, 0, fy * 0.84);
      farHillG.addColorStop(0, "#97C682");
      farHillG.addColorStop(0.45, "#7CB270");
      farHillG.addColorStop(1, "#5F9660");
      ctx.fillStyle = farHillG;
      ctx.beginPath();
      ctx.moveTo(0, fy);
      for (let i = 0; i <= 32; i++) {
        const px0 = (i / 32) * w;
        ctx.lineTo(px0, farHillY(px0));
      }
      ctx.lineTo(w, fy); ctx.closePath(); ctx.fill();

      // Viền nắng sớm mảnh chạy dọc sống đồi xa
      ctx.strokeStyle = "rgba(252, 248, 206, 0.52)";
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      for (let i = 0; i <= 32; i++) {
        const px0 = (i / 32) * w;
        if (i === 0) ctx.moveTo(px0, farHillY(px0));
        else ctx.lineTo(px0, farHillY(px0));
      }
      ctx.stroke();

      // Helper lùm cây xanh / rặng anh đào xa / cây bách đồng quê mờ sương (0% viền đen!)
      const drawDistantTreeClump = (tx, ty, sc, colBase, colLit) => {
        ctx.save(); ctx.translate(tx, ty); ctx.scale(sc, sc);
        [[-8, 0, 7.5], [0, -4.5, 9.2], [8.5, -0.5, 7.2]].forEach(([ox, oy, rr]) => {
          ctx.fillStyle = colBase;
          ctx.beginPath(); ctx.arc(ox, oy, rr, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = colLit;
          ctx.beginPath(); ctx.arc(ox + rr * 0.25, oy - rr * 0.25, rr * 0.55, 0, Math.PI * 2); ctx.fill();
        });
        ctx.restore();
      };
      const drawDistantCypress = (tx, ty, sc, col1, col2) => {
        ctx.save(); ctx.translate(tx, ty); ctx.scale(sc, sc);
        ctx.fillStyle = col1;
        ctx.beginPath();
        ctx.moveTo(0, -18);
        ctx.bezierCurveTo(3.6, -12, 4.4, -4, 3.0, 1);
        ctx.lineTo(-3.0, 1);
        ctx.bezierCurveTo(-4.4, -4, -3.6, -12, 0, -18);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = col2;
        ctx.beginPath();
        ctx.moveTo(0, -18);
        ctx.bezierCurveTo(3.0, -12, 3.6, -4, 2.2, 0.5);
        ctx.lineTo(0.2, 0.5);
        ctx.closePath(); ctx.fill();
        ctx.restore();
      };
      // Helper ngôi nhà vòm đồng quê Chiikawa nhỏ xíu mờ sương ở làng xa (hòa khí quyển 50%!)
      const drawDistantCottage = (cx0, cy0, sc, roofCol, roofLit) => {
        ctx.save(); ctx.translate(cx0, cy0); ctx.scale(sc, sc); ctx.globalAlpha = 0.86;
        // Bóng chân nhà
        ctx.fillStyle = "rgba(48, 86, 62, 0.24)";
        ctx.beginPath(); ctx.ellipse(-2.5, 1.2, 10.5, 2.4, 0, 0, Math.PI * 2); ctx.fill();
        // Khói bếp mảnh bay nghiêng theo windDir = +1
        ctx.strokeStyle = "rgba(255, 253, 246, 0.48)"; ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.moveTo(4.5, -13); ctx.quadraticCurveTo(9, -18, 15, -21); ctx.stroke();
        // Thân nhà vòm trắng-kem hòa sương
        const cg = ctx.createLinearGradient(-9, -6, 9, -6);
        cg.addColorStop(0, "#C8D6D8"); cg.addColorStop(0.55, "#F2F1E8"); cg.addColorStop(1, "#FFFDF2");
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.moveTo(-8.5, 1.2);
        ctx.bezierCurveTo(-9.0, -7.5, -5.5, -12.5, 0, -12.5);
        ctx.bezierCurveTo(5.5, -12.5, 9.0, -7.5, 8.5, 1.2);
        ctx.closePath(); ctx.fill();
        // Mái vòm pastel (hồng đào hoặc xanh bạc hà)
        const rg = ctx.createLinearGradient(-7, -14, 7, -8);
        rg.addColorStop(0, roofCol); rg.addColorStop(1, roofLit);
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.ellipse(0, -10.5, 6.8, 3.6, 0, Math.PI, 0);
        ctx.quadraticCurveTo(0, -9.2, -6.8, -10.5);
        ctx.fill();
        // 1 ô cửa sổ nhỏ phát ánh kem ấm
        ctx.fillStyle = "#FFE69C";
        ctx.beginPath(); ctx.arc(1.5, -4.5, 1.8, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      };

      // Hàng lùm cây xanh + rặng cây anh đào hồng xa xăm + hàng bách đồng quê chạy dọc đồi xa!
      [
        [windmillX - 58 * unit, 0.68, "#6A9E6A", "#A8D486"],
        [windmillX - 38 * unit, 0.54, "#D898B2", "#F8CEDD"], // Rặng anh đào xa hòa sương!
        [windmillX - 24 * unit, 0.56, "#659968", "#A0CE82"],
        [windmillX + 32 * unit, 0.64, "#689C6A", "#A4D284"],
        [windmillX + 54 * unit, 0.58, "#D898B2", "#F8CEDD"], // Rặng anh đào xa phải!
        [cx + spread * 0.54, 0.78, "#629666", "#9EC87E"],
        [cx - spread * 0.62, 0.74, "#669868", "#A2CE82"],
      ].forEach(([tx0, tsc, c1, c2]) => {
        drawDistantTreeClump(tx0, farHillY(tx0) + 1.5, tsc * unit, c1, c2);
      });
      [
        [windmillX - 29 * unit, 0.72],
        [windmillX + 26 * unit, 0.68],
        [windmillX + 62 * unit, 0.76],
      ].forEach(([cx0, csc]) => drawDistantCypress(cx0, farHillY(cx0) + 2.0, csc * unit, "#50865A", "#86BC72"));

      // Làng vòm đồng quê Chiikawa xa xăm trên sườn đồi (2 mái vòm trên Mobile, 3 mái vòm trên PC rộng!)
      const cot1X = windmillX - 48 * unit;
      drawDistantCottage(cot1X, farHillY(cot1X) + 5.5 * unit, 0.74 * unit, "#D8899C", "#F8BDCB");
      const cot2X = windmillX + 46 * unit;
      drawDistantCottage(cot2X, farHillY(cot2X) + 5.0 * unit, 0.68 * unit, "#7EB49E", "#B2DFC8");
      if (isWide) {
        const cot3X = cx - spread * 0.52;
        drawDistantCottage(cot3X, farHillY(cot3X) + 6.0 * unit, 0.70 * unit, "#DFA874", "#FAD2A2");
        drawDistantTreeClump(w * 0.88, farHillY(w * 0.88) + 2.0, 0.72 * unit, "#D898B2", "#F8CEDD");
      }

      // CỐI XAY GIÓ ĐỒNG CỎ TẦNG XA GIỮA-PHẢI (thoáng 100%, tuyệt đối không bị tán anh đào che hay cánh quạt đè cây!)
      ctx.save();
      ctx.translate(windmillX, windmillY);
      ctx.scale(windmillSc, windmillSc);
      // Bóng đổ ngược nắng trên sườn đồi xa
      ctx.fillStyle = "rgba(48, 90, 62, 0.30)";
      ctx.beginPath(); ctx.ellipse(-11, 2.2, 16, 3.8, -0.06, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(38, 74, 52, 0.40)";
      ctx.beginPath(); ctx.ellipse(-1, 2.2, 10, 2.2, 0, 0, Math.PI * 2); ctx.fill();

      const traceWmTower = () => {
        ctx.beginPath();
        ctx.moveTo(-10.8, 2.2);
        ctx.bezierCurveTo(-9.8, -9, -8.5, -19, -7.6, -28);
        ctx.lineTo(7.6, -28);
        ctx.bezierCurveTo(8.5, -19, 9.8, -9, 10.8, 2.2);
        ctx.quadraticCurveTo(0, 4.0, -10.8, 2.2);
        ctx.closePath();
      };
      ctx.save();
      traceWmTower();
      const wmG = ctx.createLinearGradient(-11, -18, 11, -18);
      wmG.addColorStop(0, "#B4C6C6");
      wmG.addColorStop(0.45, "#E8EFE9");
      wmG.addColorStop(0.76, "#FFF2D2");
      wmG.addColorStop(1, "#FFFDF6");
      ctx.fillStyle = wmG; ctx.fill();
      ctx.clip();
      ctx.fillStyle = "rgba(86, 104, 118, 0.22)";
      ctx.fillRect(-12, -28.5, 24, 4.8);
      ctx.strokeStyle = "rgba(124, 132, 126, 0.20)"; ctx.lineWidth = 0.7;
      for (let wy = -21; wy <= -3; wy += 6) {
        ctx.beginPath(); ctx.moveTo(-11, wy); ctx.quadraticCurveTo(0, wy + 1.0, 11, wy); ctx.stroke();
      }
      ctx.restore();

      // Mái vòm đỏ gạch dịu hòa sương xa
      const wmRoofG = ctx.createLinearGradient(-9.2, -39, 9.2, -27);
      wmRoofG.addColorStop(0, "#A45B62");
      wmRoofG.addColorStop(0.55, "#D27B78");
      wmRoofG.addColorStop(0.86, "#EFA886");
      wmRoofG.addColorStop(1, "#FFE2BC");
      ctx.fillStyle = wmRoofG;
      ctx.beginPath();
      ctx.moveTo(-9.2, -27.5);
      ctx.bezierCurveTo(-8.6, -38.2, 8.6, -38.2, 9.2, -27.5);
      ctx.quadraticCurveTo(0, -25.2, -9.2, -27.5);
      ctx.closePath(); ctx.fill();

      // Cửa sổ vòm nhỏ tỏa ánh ấm dịu & trục xoay
      ctx.fillStyle = "#8C644C";
      ctx.beginPath(); ctx.roundRect(-2.5, -16.8, 5.0, 7.2, [2.5, 2.5, 0.8, 0.8]); ctx.fill();
      ctx.fillStyle = "#FFEAA2";
      ctx.beginPath(); ctx.roundRect(-1.7, -15.8, 3.4, 5.4, [1.7, 1.7, 0.5, 0.5]); ctx.fill();
      ctx.fillStyle = "#FFF4CC";
      ctx.beginPath(); ctx.arc(0, -27.5, 2.6, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // 3C. Đồi trung cảnh uốn chéo S-curve + Dòng suối bạc uốn lượn từ khe đồi xa + Hàng rào gỗ nông trại & Hoa dại!
      const midHillY = (px) => {
        const u = px / Math.max(1, w);
        return fy * 0.695 - Math.sin(u * Math.PI * 1.65 + 0.35) * (fy * 0.036) + (u - 0.5) * (fy * 0.022);
      };
      const midHillG = ctx.createLinearGradient(0, fy * 0.62, 0, fy * 0.90);
      midHillG.addColorStop(0, "#8AC26E");
      midHillG.addColorStop(0.55, "#6AA458");
      midHillG.addColorStop(1, "#50864A");
      ctx.fillStyle = midHillG;
      ctx.beginPath();
      ctx.moveTo(0, fy);
      for (let i = 0; i <= 32; i++) {
        const px0 = (i / 32) * w;
        ctx.lineTo(px0, midHillY(px0));
      }
      ctx.lineTo(w, fy); ctx.closePath(); ctx.fill();

      // Dòng suối bạc uốn chữ S chảy lấp lánh từ thung lũng xa dưới chân đồi cối xay gió về phía đồng cỏ chính!
      ctx.save();
      const brkTopX = windmillX + 18 * unit;
      const brkTopY = midHillY(brkTopX) + 1.5;
      const brkBotX = cx + spread * 0.04;
      const brkBotY = fy * 0.82;
      const brookG = ctx.createLinearGradient(brkTopX, brkTopY, brkBotX, brkBotY);
      brookG.addColorStop(0, "rgba(182, 232, 250, 0.72)");
      brookG.addColorStop(0.45, "rgba(146, 212, 242, 0.82)");
      brookG.addColorStop(1, "rgba(116, 190, 228, 0.42)");
      ctx.fillStyle = brookG;
      ctx.beginPath();
      ctx.moveTo(brkTopX - 2.0 * unit, brkTopY);
      ctx.bezierCurveTo(brkTopX - 18 * unit, fy * 0.72, brkBotX + 24 * unit, fy * 0.75, brkBotX - 14 * unit, brkBotY);
      ctx.lineTo(brkBotX + 12 * unit, brkBotY);
      ctx.bezierCurveTo(brkBotX + 34 * unit, fy * 0.75, brkTopX - 12 * unit, fy * 0.72, brkTopX + 2.4 * unit, brkTopY);
      ctx.closePath(); ctx.fill();
      // Vệt nắng bạc phản sáng dọc lòng suối xa
      ctx.strokeStyle = "rgba(255, 253, 236, 0.72)";
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(brkTopX, brkTopY + 1);
      ctx.bezierCurveTo(brkTopX - 14 * unit, fy * 0.72, brkBotX + 28 * unit, fy * 0.75, brkBotX - 2 * unit, brkBotY - 2);
      ctx.stroke();
      // Cây cầu gỗ vòm nhỏ đồng quê bắc ngang dòng suối bạc xa (điểm nhấn kể chuyện Ghibli!)
      const bbX = (brkTopX + brkBotX) * 0.5 + 8 * unit;
      const bbY = fy * 0.742;
      ctx.save();
      ctx.translate(bbX, bbY);
      ctx.scale(unit * 0.50, unit * 0.50);
      ctx.globalAlpha = 0.86;
      ctx.fillStyle = "rgba(44, 84, 62, 0.30)";
      ctx.beginPath(); ctx.ellipse(0, 5.2, 16, 2.8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#B48662";
      ctx.beginPath();
      ctx.moveTo(-18, 2); ctx.quadraticCurveTo(0, -7, 18, 2);
      ctx.lineTo(18, 5.5); ctx.quadraticCurveTo(0, -2.5, -18, 5.5);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#8C6044"; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(-17, -3); ctx.quadraticCurveTo(0, -12, 17, -3); ctx.stroke();
      [-15, -7, 0, 7, 15].forEach((px0) => {
        const pyTop = -7.2 + (px0 * px0) * 0.017;
        ctx.beginPath(); ctx.moveTo(px0, pyTop); ctx.lineTo(px0, pyTop + 6.5); ctx.stroke();
      });
      ctx.restore();
      ctx.restore();

      // Hàng rào gỗ nông trại nhỏ mờ sương chạy uốn dọc sườn đồi trung cảnh bên trái-giữa!
      ctx.save();
      const fStartX = cx - spread * 0.56;
      const fEndX = cx - spread * 0.06;
      const fPosts = 7;
      ctx.strokeStyle = "rgba(232, 218, 192, 0.62)";
      ctx.lineWidth = 0.85 * unit;
      [3.4, 6.2].forEach((hOff) => {
        ctx.beginPath();
        for (let i = 0; i <= fPosts; i++) {
          const fx0 = fStartX + (i / fPosts) * (fEndX - fStartX);
          const fy0 = midHillY(fx0) - hOff * unit + 2.5 * unit;
          if (i === 0) ctx.moveTo(fx0, fy0); else ctx.lineTo(fx0, fy0);
        }
        ctx.stroke();
      });
      ctx.strokeStyle = "rgba(182, 152, 118, 0.68)";
      ctx.lineWidth = 1.15 * unit;
      for (let i = 0; i <= fPosts; i++) {
        const fx0 = fStartX + (i / fPosts) * (fEndX - fStartX);
        const fy0 = midHillY(fx0) + 2.8 * unit;
        ctx.beginPath(); ctx.moveTo(fx0, fy0); ctx.lineTo(fx0, fy0 - 8.2 * unit); ctx.stroke();
      }
      ctx.restore();

      // Chấm hoa dại li ti (cúc trắng, bồ công anh vàng, hồng phấn) rải theo lớp chiều sâu trên đồi trung cảnh!
      for (let i = 0; i < 24; i++) {
        const fx0 = w * (0.14 + cRand() * 0.76);
        const fy0 = midHillY(fx0) + 4 + cRand() * (fy * 0.08);
        ctx.fillStyle = i % 3 === 0 ? "rgba(255, 253, 240, 0.72)" : i % 3 === 1 ? "rgba(255, 232, 128, 0.70)" : "rgba(255, 204, 224, 0.68)";
        ctx.beginPath(); ctx.arc(fx0, fy0, (1.05 + cRand() * 0.75) * unit, 0, Math.PI * 2); ctx.fill();
      }

      // Dải sương vàng nắng mảnh kẹp giữa đồi trung cảnh và đồi Nhà Vòm
      ctx.save();
      ctx.translate(cx + spread * 0.10, fy * 0.70);
      ctx.scale(1, (fy * 0.068) / Math.max(1, Math.min(w * 0.52, 320)));
      const mist2 = ctx.createRadialGradient(0, 0, 4, 0, 0, Math.min(w * 0.52, 320));
      mist2.addColorStop(0, "rgba(255, 248, 212, 0.44)");
      mist2.addColorStop(0.60, "rgba(255, 242, 206, 0.14)");
      mist2.addColorStop(1, "rgba(255, 242, 206, 0)");
      ctx.fillStyle = mist2;
      ctx.beginPath(); ctx.arc(0, 0, Math.min(w * 0.52, 320), 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // 3D. THẢM ĐỒNG CỎ CHÍNH GHIBLI (XANH TỰ NHIÊN TRẦM ẤM — CHẠY LIỀN MẠCH XUỐNG TẬN h!)
      const meadowY = (px) => {
        const u = px / Math.max(1, w);
        const rightHill = Math.exp(-Math.pow((px - domeX) / (118 * unit), 2)) * (fy * 0.105);
        const leftSlope = Math.exp(-Math.pow((px - treeX) / (110 * unit), 2)) * (fy * 0.052);
        const gentleWave = Math.sin(u * Math.PI * 1.4 - 0.5) * (fy * 0.016);
        return fy * 0.802 - rightHill - leftSlope + gentleWave;
      };

      // Vài lùm cây xanh + bụi hoa anh đào ôm lưng đồi ngay phía sau Nhà Vòm trắng (hòa vào vườn cây!)
      [
        [domeX - 42 * domeSc, domeY - 2 * domeSc, 1.05 * unit, "#5E964E", "#96C86C"],
        [domeX + 38 * domeSc, domeY - 3 * domeSc, 0.96 * unit, "#548C48", "#8EC066"],
        [domeX - 54 * domeSc, domeY + 4 * domeSc, 0.72 * unit, "#D898B2", "#FAD0DF"],
      ].forEach(([bx0, by0, bsc, c1, c2]) => drawDistantTreeClump(bx0, by0, bsc, c1, c2));

      const traceMeadow = () => {
        ctx.beginPath();
        ctx.moveTo(0, h + 2);
        for (let i = 0; i <= 40; i++) {
          const px0 = (i / 40) * w;
          ctx.lineTo(px0, meadowY(px0));
        }
        ctx.lineTo(w, h + 2);
        ctx.closePath();
      };

      ctx.save();
      traceMeadow();
      const meadowG = ctx.createLinearGradient(0, fy * 0.68, 0, h);
      meadowG.addColorStop(0, "#97CA6A");
      meadowG.addColorStop(0.26, "#78B256");
      meadowG.addColorStop(0.58, "#5A9447");
      meadowG.addColorStop(0.84, "#42773C");
      meadowG.addColorStop(1, "#305E32");
      ctx.fillStyle = meadowG; ctx.fill();
      ctx.clip();
      applyCkTexPat(cTex.pat, 0, fy * 0.66, w, h - fy * 0.66, 0.16);

      // Vệt nắng vàng ấm trên sườn đồi nhà vòm + dải bóng mây xanh-lục chéo giữa đồng cỏ tạo chiều sâu!
      const sunlitSlope = ctx.createRadialGradient(domeX + 20 * unit, fy * 0.74, 8, domeX, fy * 0.82, Math.max(w * 0.42, 195));
      sunlitSlope.addColorStop(0, "rgba(255, 246, 174, 0.34)");
      sunlitSlope.addColorStop(0.55, "rgba(208, 236, 128, 0.12)");
      sunlitSlope.addColorStop(1, "rgba(208, 236, 128, 0)");
      ctx.fillStyle = sunlitSlope;
      ctx.fillRect(0, fy * 0.62, w, h - fy * 0.62);

      // Dải bóng mây lướt chéo mềm giữa đồng cỏ
      ctx.save();
      ctx.translate(cx - spread * 0.08, fy * 0.90);
      ctx.rotate(-0.12);
      ctx.scale(1, 0.24);
      const cloudShG = ctx.createRadialGradient(0, 0, 10, 0, 0, Math.max(w * 0.36, 155));
      cloudShG.addColorStop(0, "rgba(32, 74, 58, 0.22)");
      cloudShG.addColorStop(0.65, "rgba(38, 82, 60, 0.10)");
      cloudShG.addColorStop(1, "rgba(38, 82, 60, 0)");
      ctx.fillStyle = cloudShG;
      ctx.beginPath(); ctx.arc(0, 0, Math.max(w * 0.36, 155), 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // Bóng râm tán anh đào + đốm nắng lọt kẽ lá trên cỏ góc trái
      const treeCanopyShade = ctx.createRadialGradient(treeX + 42 * unit, fy * 0.95, 8, treeX + 48 * unit, fy * 0.97, 126 * unit);
      treeCanopyShade.addColorStop(0, "rgba(26, 66, 54, 0.36)");
      treeCanopyShade.addColorStop(0.60, "rgba(36, 78, 58, 0.18)");
      treeCanopyShade.addColorStop(1, "rgba(36, 78, 58, 0)");
      ctx.fillStyle = treeCanopyShade;
      ctx.fillRect(0, fy * 0.70, w * 0.56, h - fy * 0.70);

      [
        [treeX + 26 * unit, fy * 0.94, 14 * unit, 4.5 * unit],
        [treeX + 54 * unit, fy * 0.99, 17 * unit, 5.2 * unit],
        [treeX + 38 * unit, fy + fh * 0.24, 13 * unit, 4.0 * unit],
      ].forEach(([dx0, dy0, rx0, ry0]) => {
        const dpG = ctx.createRadialGradient(dx0, dy0, 1, dx0, dy0, rx0);
        dpG.addColorStop(0, "rgba(218, 244, 142, 0.30)");
        dpG.addColorStop(1, "rgba(218, 244, 142, 0)");
        ctx.fillStyle = dpG;
        ctx.beginPath(); ctx.ellipse(dx0, dy0, rx0, ry0, -0.08, 0, Math.PI * 2); ctx.fill();
      });

      // Lối mòn đất kem ấm uốn cong S-curve tự nhiên từ cửa Nhà Vòm đi vòng PHÍA SAU bờ trên của Hồ Nước rồi tan nhẹ vào cỏ!
      const pathEndX = puddleX + puddleRx * 0.08;
      const pathEndY = Math.min(fy * 0.97, puddleY - puddleRy * 1.06);
      const pathG = ctx.createLinearGradient(domeX + 12 * domeSc, domeY, pathEndX, pathEndY);
      pathG.addColorStop(0, "rgba(248, 232, 194, 0.88)");
      pathG.addColorStop(0.55, "rgba(226, 202, 158, 0.72)");
      pathG.addColorStop(1, "rgba(182, 184, 128, 0)");
      ctx.fillStyle = pathG;
      ctx.beginPath();
      ctx.moveTo(domeX + 9 * domeSc, domeY + 2);
      ctx.bezierCurveTo(domeX - 2 * domeSc, fy * 0.86, cx + spread * 0.26, fy * 0.90, pathEndX - 18 * unit, pathEndY);
      ctx.lineTo(pathEndX + 14 * unit, pathEndY + 4 * unit);
      ctx.bezierCurveTo(cx + spread * 0.36, fy * 0.92, domeX + 16 * domeSc, fy * 0.87, domeX + 22 * domeSc, domeY + 2);
      ctx.closePath(); ctx.fill();

      // 4 viên đá lát bước nhỏ tự nhiên dọc lối mòn từ cửa Nhà Vòm
      [
        [domeX + 11 * domeSc, domeY + 9 * domeSc, 5.2 * unit, 2.0 * unit, -0.15],
        [domeX + 1 * domeSc,  fy * 0.868, 6.0 * unit, 2.3 * unit, -0.22],
        [cx + spread * 0.38,  fy * 0.908, 6.4 * unit, 2.4 * unit, -0.10],
        [cx + spread * 0.18,  fy * 0.945, 6.8 * unit, 2.5 * unit, 0.08],
      ].forEach(([sx0, sy0, rx0, ry0, rot]) => {
        ctx.save(); ctx.translate(sx0, sy0); ctx.rotate(rot);
        ctx.fillStyle = "rgba(62, 92, 52, 0.26)";
        ctx.beginPath(); ctx.ellipse(0, 1.0, rx0 * 1.06, ry0 * 1.02, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#EDE2C8";
        ctx.beginPath(); ctx.ellipse(0, 0, rx0, ry0, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      });

      // Cụm cỏ, hoa dại & cánh hoa anh đào rụng rải tự nhiên trên thảm cỏ chính
      for (let i = 0; i < 60; i++) {
        const gx = cRand() * w;
        const gy = meadowY(gx) + 6 + cRand() * (h - fy * 0.72);
        const depthF = Math.max(0.35, Math.min(1.15, (gy - fy * 0.72) / (h - fy * 0.72)));
        const isSun = gx > cx - w * 0.06;
        ctx.strokeStyle = isSun ? "rgba(210, 236, 134, 0.38)" : "rgba(34, 78, 44, 0.28)";
        ctx.lineWidth = (0.75 + cRand() * 0.55) * depthF;
        ctx.beginPath();
        ctx.moveTo(gx, gy);
        ctx.quadraticCurveTo(gx + (cRand() - 0.5) * 4.5, gy - 4.2 * unit * depthF, gx + (cRand() - 0.3) * 5.5, gy - 7.0 * unit * depthF);
        ctx.stroke();
      }
      // 18 cánh hoa anh đào hồng & 12 chấm hoa cúc vàng-trắng rải tự nhiên trên cỏ (tránh đè hồ nước)
      for (let i = 0; i < 18; i++) {
        const px0 = treeX + cRand() * (w * 0.48);
        const py0 = fy * 0.85 + cRand() * (h - fy * 0.87);
        if (Math.hypot((px0 - puddleX) / Math.max(1, puddleRx), (py0 - puddleY) / Math.max(1, puddleRy)) < 1.12) continue;
        ctx.fillStyle = i % 2 === 0 ? "rgba(255, 206, 224, 0.74)" : "rgba(255, 236, 244, 0.80)";
        ctx.beginPath(); ctx.ellipse(px0, py0, 2.3 * unit, 1.15 * unit, cRand() * Math.PI, 0, Math.PI * 2); ctx.fill();
      }
      for (let i = 0; i < 12; i++) {
        const fx0 = cx + (cRand() - 0.15) * w * 0.48;
        const fy0 = fy * 0.83 + cRand() * (h - fy * 0.85);
        if (Math.hypot((fx0 - puddleX) / Math.max(1, puddleRx), (fy0 - puddleY) / Math.max(1, puddleRy)) < 1.15) continue;
        ctx.fillStyle = i % 2 === 0 ? "rgba(255, 253, 238, 0.82)" : "rgba(255, 224, 112, 0.82)";
        ctx.beginPath(); ctx.arc(fx0, fy0, (1.45 + cRand() * 0.85) * unit, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();

      // Viền nắng sớm mảnh chạy dọc đỉnh sống đồi cỏ chính
      ctx.strokeStyle = "rgba(246, 248, 192, 0.46)";
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      for (let i = 0; i <= 40; i++) {
        const px0 = (i / 40) * w;
        if (i === 0) ctx.moveTo(px0, meadowY(px0));
        else ctx.lineTo(px0, meadowY(px0));
      }
      ctx.stroke();

      // =====================================================================
      // LỚP 4A — HERO 1 (PHẢI): NHÀ VÒM TRẮNG MUCHAU-MA YOGURT (Tập 24 · 4-PASS PATRONUS + QUẦNG ĐÈN HOGWARTS!)
      // =====================================================================
      drawMeadowShadow3(domeX, domeY + 2.2 * domeSc, 47 * domeSc, 12.0 * domeSc, -26 * domeSc, "moss");

      ctx.save();
      ctx.translate(domeX, domeY);
      ctx.scale(domeSc, domeSc);

      // Hàng rào gỗ trắng-kem có vân gỗ, bóng đổ xuống cỏ & viền nắng
      const drawFencePost = (fx, fBaseY, fH) => {
        ctx.fillStyle = "rgba(38, 78, 52, 0.42)";
        ctx.beginPath(); ctx.ellipse(fx - 3.2, fBaseY + 1.2, 5.6, 1.8, -0.08, 0, Math.PI * 2); ctx.fill();
        const fpG = ctx.createLinearGradient(fx - 2.6, fBaseY - fH, fx + 2.6, fBaseY);
        fpG.addColorStop(0, "#B8845A"); fpG.addColorStop(0.55, "#DCA87C"); fpG.addColorStop(1, "#FCE0B8");
        ctx.fillStyle = fpG; ctx.strokeStyle = lineWood; ctx.lineWidth = 0.95;
        traceSoftPlump(fx - 2.4, fBaseY - fH, 4.8, fH + 3, 0.12); ctx.fill(); ctx.stroke();
        // Nét điêu khắc vân gỗ & đinh mũ nhỏ
        ctx.strokeStyle = "rgba(104, 62, 42, 0.28)"; ctx.lineWidth = 0.65;
        ctx.beginPath(); ctx.moveTo(fx - 0.6, fBaseY - fH + 3); ctx.lineTo(fx - 0.6, fBaseY + 1); ctx.stroke();
        ctx.fillStyle = "#8C5A3E"; ctx.beginPath(); ctx.arc(fx, fBaseY - 8.0, 0.75, 0, Math.PI * 2); ctx.fill();
      };
      const railG = ctx.createLinearGradient(-56, -9.5, -36, -6.5);
      railG.addColorStop(0, "#B8845A"); railG.addColorStop(0.65, "#DCA87C"); railG.addColorStop(1, "#F4CCA0");
      ctx.fillStyle = railG; ctx.strokeStyle = lineWood; ctx.lineWidth = 0.9;
      traceSoftPlump(-56, -9.2, 20, 3.2, 0.10); ctx.fill(); ctx.stroke();
      drawFencePost(-53.5, 3.6, 15.0);
      drawFencePost(-43.0, 3.1, 15.6);

      // Ống khói đá ghép gạch (4-Pass: khối cong + Clipped Brick Courses + ánh ấm bếp + viền nắng!)
      ctx.save();
      ctx.translate(16.2, -37.5);
      ctx.rotate(0.14);
      const chimG = ctx.createLinearGradient(-5.2, -10, 5.2, 6);
      chimG.addColorStop(0, "#BD9A8A"); chimG.addColorStop(0.42, "#E2C8B8"); chimG.addColorStop(0.78, "#F8E8DA"); chimG.addColorStop(1, "#FFF9F0");
      ctx.save();
      traceSoftPlump(-5.0, -9.8, 10.0, 16.0, 0.12);
      ctx.fillStyle = chimG; ctx.fill();
      ctx.clip();
      // Mạch gạch đá mảnh bên trong ống khói
      ctx.strokeStyle = "rgba(116, 76, 62, 0.30)"; ctx.lineWidth = 0.65;
      [-6, -2, 2].forEach((by, bi) => {
        ctx.beginPath(); ctx.moveTo(-6, by); ctx.lineTo(6, by); ctx.stroke();
        const vx = bi % 2 === 0 ? -1.4 : 1.8;
        ctx.beginPath(); ctx.moveTo(vx, by); ctx.lineTo(vx, by + 4); ctx.stroke();
      });
      // Bóng AO dưới cổ ống khói
      ctx.fillStyle = "rgba(86, 52, 46, 0.34)";
      ctx.fillRect(-6, -8.5, 12, 2.6);
      ctx.restore();
      traceSoftPlump(-5.0, -9.8, 10.0, 16.0, 0.12);
      ctx.strokeStyle = lineDome; ctx.lineWidth = 0.95; ctx.stroke();

      const capChimG = ctx.createLinearGradient(-6.2, -11.5, 6.2, -8);
      capChimG.addColorStop(0, "#9E7262"); capChimG.addColorStop(0.6, "#C89A84"); capChimG.addColorStop(1, "#F0CEB4");
      ctx.fillStyle = capChimG;
      traceSoftPlump(-6.2, -11.8, 12.4, 4.2, 0.15); ctx.fill(); ctx.stroke();
      ctx.restore();

      // Khói bếp ấm uốn mềm bay chéo sang phải theo windDir = +1
      [[23, -52, 6.5, 0.44], [31, -60, 9.2, 0.32], [41, -67, 11.8, 0.20]].forEach(([kx, ky, kr, ka]) => {
        const kg = ctx.createRadialGradient(kx, ky, 1, kx, ky, kr);
        kg.addColorStop(0, `rgba(255, 253, 246, ${ka})`); kg.addColorStop(1, "rgba(255, 253, 246, 0)");
        ctx.fillStyle = kg; ctx.beginPath(); ctx.arc(kx, ky, kr, 0, Math.PI * 2); ctx.fill();
      });

      // THÂN NHÀ VÒM TRẮNG MUCHAU-MA (ĐÚNG NGUYÊN TÁC VÒM TRẮNG SẠCH TINH · SHADING 5 LỚP + SELF-SHADOW MÁI + LIGHT WRAP 2 LỚP!)
      const traceDomeShell = () => {
        ctx.beginPath();
        ctx.moveTo(-40.5, 4.2);
        ctx.bezierCurveTo(-43.5, -22, -30.5, -49.5, 0, -50.5);
        ctx.bezierCurveTo(30.5, -49.5, 43.5, -22, 40.5, 4.2);
        ctx.quadraticCurveTo(0, 7.8, -40.5, 4.2);
        ctx.closePath();
      };

      ctx.save();
      traceDomeShell();
      const domeBaseG = ctx.createLinearGradient(-42, -26, 40, -14);
      domeBaseG.addColorStop(0, "#D6DDE9");    // Vùng bóng lạnh bên trái (pha lam trời)
      domeBaseG.addColorStop(0.28, "#F2EEE8"); // Chuyển sắc trung gian sạch
      domeBaseG.addColorStop(0.66, "#FFFDF8"); // Mặt trắng sáng tinh nguyên tác!
      domeBaseG.addColorStop(0.86, "#FFF5DC"); // Terminator kem nắng ấm
      domeBaseG.addColorStop(1, "#FFFDF0");
      ctx.fillStyle = domeBaseG; ctx.fill();
      ctx.clip();

      // (1) Bóng khối tròn sâu bên trái mái vòm (tăng độ nổi cầu 3D!)
      const domeShG = ctx.createRadialGradient(-33, -12, 4, -26, -14, 46);
      domeShG.addColorStop(0, "rgba(122, 146, 188, 0.44)");
      domeShG.addColorStop(0.55, "rgba(154, 174, 206, 0.20)");
      domeShG.addColorStop(1, "rgba(154, 174, 206, 0)");
      ctx.fillStyle = domeShG; ctx.fillRect(-46, -54, 92, 66);
      applyCkTexPat(cTex.pat, -46, -54, 92, 66, 0.13);

      // (2) Architectural Self-Shadow: Bóng gợn sóng của mái hồng dâu đổ xuống vách trắng ngay bên dưới!
      ctx.fillStyle = "rgba(148, 92, 118, 0.28)";
      ctx.beginPath();
      ctx.moveTo(-31, -33);
      ctx.quadraticCurveTo(-19, -27.5, -10, -30.5);
      ctx.quadraticCurveTo(0, -26.2, 10, -30.5);
      ctx.quadraticCurveTo(19, -27.5, 31, -33);
      ctx.lineTo(32, -40); ctx.lineTo(-32, -40); ctx.closePath(); ctx.fill();

      // (3) Bounce Light xanh đồng cỏ hắt ngược lên chân tường trắng + Contact AO sát chân cỏ
      const domeBounceG = ctx.createLinearGradient(0, -7, 0, 7);
      domeBounceG.addColorStop(0, "rgba(116, 178, 86, 0)");
      domeBounceG.addColorStop(0.58, "rgba(128, 188, 92, 0.28)");
      domeBounceG.addColorStop(1, "rgba(56, 104, 62, 0.46)");
      ctx.fillStyle = domeBounceG; ctx.fillRect(-45, -7, 90, 15);

      // (4) Hào quang cửa sổ ấm hắt rộng lên vách trắng xung quanh cửa sổ (Hogwarts warm light spill!)
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      const wallWarmSpill = ctx.createRadialGradient(-10.0, -19.0, 4, -10.0, -19.0, 34);
      wallWarmSpill.addColorStop(0, "rgba(255, 228, 134, 0.46)");
      wallWarmSpill.addColorStop(0.55, "rgba(255, 204, 102, 0.18)");
      wallWarmSpill.addColorStop(1, "rgba(255, 204, 102, 0)");
      ctx.fillStyle = wallWarmSpill;
      ctx.fillRect(-45, -52, 90, 62);
      ctx.restore();

      // (5) Viền sọc hồng nhạt chân đế đặc trưng hũ sữa chua Muchau-ma
      ctx.fillStyle = "rgba(244, 152, 174, 0.24)";
      ctx.beginPath(); ctx.moveTo(-42, -5.0); ctx.quadraticCurveTo(0, -1.0, 42, -5.0); ctx.lineTo(42, 6); ctx.lineTo(-42, 6); ctx.closePath(); ctx.fill();
      ctx.restore();

      // Viền mảnh sạch + Patronus 2-layer screen Light Wrap dọc toàn bộ sườn nắng phải của Nhà Vòm!
      traceDomeShell();
      ctx.strokeStyle = lineDome; ctx.lineWidth = 1.05; ctx.stroke();
      strokePatronusLightWrap(() => {
        ctx.beginPath();
        ctx.moveTo(2, -50.0);
        ctx.bezierCurveTo(29.5, -48.8, 42.6, -22, 39.8, 3.2);
      }, 3.2, 1.15, "rgba(255, 246, 202, 0.34)", "rgba(255, 254, 242, 0.94)");

      // MÁI HỒNG DÂU GỢN SÓNG MUCHAU-MA (Terminator hồng đào rực + Specular men bóng + Light Wrap!)
      const traceStrawberryCap = () => {
        ctx.beginPath();
        ctx.moveTo(-29.5, -35.0);
        ctx.bezierCurveTo(-24.5, -52.5, -10.5, -56.8, 0, -56.8);
        ctx.bezierCurveTo(10.5, -56.8, 24.5, -52.5, 29.5, -35.0);
        ctx.quadraticCurveTo(19.5, -30.2, 10.0, -33.5);
        ctx.quadraticCurveTo(0, -29.2, -10.0, -33.5);
        ctx.quadraticCurveTo(-19.5, -30.2, -29.5, -35.0);
        ctx.closePath();
      };
      ctx.save();
      traceStrawberryCap();
      const capG = ctx.createLinearGradient(-30, -55, 30, -30);
      capG.addColorStop(0, "#D8708E");
      capG.addColorStop(0.38, "#F296AE"); // Terminator hồng dâu rực
      capG.addColorStop(0.75, "#FFBCCB");
      capG.addColorStop(1, "#FFE4EC");
      ctx.fillStyle = capG; ctx.fill();
      ctx.clip();
      // Nếp bóng đổ mềm dọc các múi gợn & độ bóng men kem trên đỉnh
      ctx.fillStyle = "rgba(182, 74, 108, 0.24)";
      ctx.beginPath(); ctx.ellipse(-18, -40, 14, 16, 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(255, 252, 250, 0.44)";
      ctx.beginPath(); ctx.ellipse(11, -47, 11.5, 4.4, 0.28, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      traceStrawberryCap();
      ctx.strokeStyle = linePink; ctx.lineWidth = 1.05; ctx.stroke();
      strokePatronusLightWrap(() => {
        ctx.beginPath();
        ctx.moveTo(1.5, -55.8);
        ctx.bezierCurveTo(12.5, -54.8, 22.8, -48.5, 28.4, -35.8);
      }, 2.8, 1.05, "rgba(255, 236, 238, 0.34)", "rgba(255, 254, 250, 0.92)");

      // CỬA GỖ VÒM LÕM SÂU (Hốc cửa sâu + Từng ván gỗ có thớ + Bản lề sắt & Tay nắm đồng sáng bóng!)
      ctx.save();
      ctx.translate(14.0, 3.0);
      // Hốc vòm lõm sâu (Architectural Self-Shadow)
      ctx.fillStyle = "rgba(86, 54, 48, 0.34)";
      ctx.beginPath(); ctx.moveTo(-11.2, 1.8); ctx.lineTo(-11.2, -14.8); ctx.arc(0, -14.8, 11.2, Math.PI, 0); ctx.lineTo(11.2, 1.8); ctx.closePath(); ctx.fill();
      const traceArchDoor = () => {
        ctx.beginPath();
        ctx.moveTo(-8.8, 1.2); ctx.lineTo(-8.8, -13.6); ctx.arc(0, -13.6, 8.8, Math.PI, 0); ctx.lineTo(8.8, 1.2);
        ctx.closePath();
      };
      ctx.save();
      traceArchDoor();
      const doorG = ctx.createLinearGradient(-9, -23, 9, 2);
      doorG.addColorStop(0, "#9F6442"); doorG.addColorStop(0.45, "#C8885C"); doorG.addColorStop(0.82, "#E4A878"); doorG.addColorStop(1, "#F4C698");
      ctx.fillStyle = doorG; ctx.fill();
      ctx.clip();
      // Bóng đỉnh vòm hắt xuống cánh cửa + 3 khe ván gỗ dọc & thớ gỗ cong
      ctx.fillStyle = "rgba(74, 38, 26, 0.30)";
      ctx.fillRect(-10, -24, 20, 4.5);
      ctx.strokeStyle = "rgba(86, 46, 32, 0.38)"; ctx.lineWidth = 0.8;
      [-3.2, 3.2].forEach((vx) => {
        ctx.beginPath(); ctx.moveTo(vx, -22); ctx.lineTo(vx, 1.4); ctx.stroke();
      });
      ctx.strokeStyle = "rgba(255, 232, 198, 0.24)"; ctx.lineWidth = 0.65;
      [-2.3, 4.0].forEach((vx) => {
        ctx.beginPath(); ctx.moveTo(vx, -21); ctx.lineTo(vx, 1.0); ctx.stroke();
      });
      // Bản lề sắt nhỏ bên phải
      ctx.fillStyle = "#6B4538";
      ctx.fillRect(5.6, -13.5, 3.5, 1.6); ctx.fillRect(5.6, -4.5, 3.5, 1.6);
      ctx.restore();
      traceArchDoor(); ctx.strokeStyle = lineWood; ctx.lineWidth = 1.05; ctx.stroke();
      // Tay nắm cửa đồng vàng có specular sáng trắng
      ctx.fillStyle = "#D49836"; ctx.strokeStyle = "rgba(96, 58, 22, 0.55)"; ctx.lineWidth = 0.6;
      ctx.beginPath(); ctx.arc(-5.2, -9.2, 1.65, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#FFFBE2"; ctx.beginPath(); ctx.arc(-5.6, -9.7, 0.55, 0, Math.PI * 2); ctx.fill();
      // Bậc thềm đá trước cửa
      ctx.fillStyle = "#E8DEC8"; ctx.strokeStyle = lineStone; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.ellipse(0, 2.2, 11.2, 2.4, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();

      // CỬA SỔ TRÒN 4 Ô PHÁT SÁNG ẤM CHUẨN ĐẠI SẢNH ĐƯỜNG HOGWARTS (3 LỚP HÀO QUANG SCREEN + KÍNH PHẢN QUANG!)
      ctx.save();
      ctx.translate(-10.0, -19.0);
      // Lớp 1: Quầng hào quang rộng screen blend tỏa nắng mật ong ấm áp quanh khung cửa
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      const winAmb = ctx.createRadialGradient(0, 0, 3, 0, 0, 29);
      winAmb.addColorStop(0, "rgba(255, 242, 174, 0.86)");
      winAmb.addColorStop(0.38, "rgba(255, 206, 102, 0.42)");
      winAmb.addColorStop(0.75, "rgba(255, 176, 78, 0.12)");
      winAmb.addColorStop(1, "rgba(255, 176, 78, 0)");
      ctx.fillStyle = winAmb; ctx.beginPath(); ctx.arc(0, 0, 29, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // Bóng lõm khung cửa & kính 4 ô phát sáng ấm
      ctx.fillStyle = "rgba(88, 52, 36, 0.34)";
      ctx.beginPath(); ctx.arc(-0.8, 0.8, 9.6, 0, Math.PI * 2); ctx.fill();
      const wGlassG = ctx.createRadialGradient(-2, -2, 0.8, 0, 0, 9.2);
      wGlassG.addColorStop(0, "#FFFFEE");
      wGlassG.addColorStop(0.45, "#FFE89C");
      wGlassG.addColorStop(0.82, "#F6B954");
      wGlassG.addColorStop(1, "#DA8A34");
      ctx.fillStyle = wGlassG; ctx.strokeStyle = lineWood; ctx.lineWidth = 1.75;
      ctx.beginPath(); ctx.arc(0, 0, 8.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Ánh phản quang chéo tinh tế trên kính cửa sổ
      ctx.fillStyle = "rgba(255, 255, 252, 0.58)";
      ctx.beginPath(); ctx.ellipse(-3.2, -3.4, 3.0, 1.3, -0.65, 0, Math.PI * 2); ctx.fill();
      // Thanh chia kính 4 ô sắc gọn có viền sáng mỏng
      ctx.strokeStyle = lineWood; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(-8.6, 0); ctx.lineTo(8.6, 0); ctx.moveTo(0, -8.6); ctx.lineTo(0, 8.6); ctx.stroke();
      ctx.strokeStyle = "rgba(255, 246, 206, 0.56)"; ctx.lineWidth = 0.55;
      ctx.beginPath(); ctx.moveTo(-8.2, -0.7); ctx.lineTo(8.2, -0.7); ctx.stroke();
      // Bậu gỗ dưới cửa sổ có bóng AO & cạnh bắt sáng
      ctx.fillStyle = "rgba(82, 48, 38, 0.32)";
      ctx.beginPath(); ctx.ellipse(-0.6, 11.4, 10.6, 2.0, 0, 0, Math.PI * 2); ctx.fill();
      const sillWG = ctx.createLinearGradient(-10, 7.5, 10, 11.2);
      sillWG.addColorStop(0, "#B47A50"); sillWG.addColorStop(0.6, "#DFA474"); sillWG.addColorStop(1, "#F6CA9A");
      ctx.fillStyle = sillWG; ctx.strokeStyle = lineWood; ctx.lineWidth = 0.95;
      traceSoftPlump(-10.8, 7.6, 21.6, 3.6, 0.14); ctx.fill(); ctx.stroke();
      ctx.restore();

      // Khóm cỏ ôm chân nhà vòm (tăng cảm giác cắm rễ sâu vào mặt đất!)
      [[-34, 4.2, 9.5, 4.4, "#6EB24E"], [-18, 5.2, 8.5, 3.8, "#82C258"], [28, 4.6, 10.2, 4.6, "#78BA52"], [38, 3.8, 7.4, 3.6, "#96D264"]].forEach(([gx0, gy0, rx0, ry0, col]) => {
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.ellipse(gx0, gy0, rx0, ry0, 0, Math.PI, 0); ctx.fill();
      });
      ctx.restore();

      // Hộp thư gỗ đỏ pastel nhỏ xinh & chậu hoa tulip đất nung trước Nhà Vòm Chiikawa!
      ctx.save();
      ctx.translate(domeX - 42 * domeSc, domeY + 4 * domeSc);
      ctx.scale(domeSc * 0.94, domeSc * 0.94);
      drawMeadowShadow3(0, 2, 6.4, 2.2, -3.5, "moss");
      ctx.fillStyle = "#9C6E52"; ctx.strokeStyle = lineWood; ctx.lineWidth = 0.78;
      ctx.fillRect(-1.35, -13.0, 2.7, 15.0); ctx.strokeRect(-1.35, -13.0, 2.7, 15.0);
      const mbG = ctx.createLinearGradient(-5, -18.5, 5, -11);
      mbG.addColorStop(0, "#FF9EB4"); mbG.addColorStop(0.55, "#EE627E"); mbG.addColorStop(1, "#C2405C");
      ctx.fillStyle = mbG; ctx.strokeStyle = lineDome; ctx.lineWidth = 0.78;
      ctx.beginPath();
      ctx.moveTo(-4.9, -11.6); ctx.lineTo(-4.9, -15.8);
      ctx.arc(0, -15.8, 4.9, Math.PI, 0);
      ctx.lineTo(4.9, -11.6); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#FFF9EC"; ctx.fillRect(-2.8, -15.2, 5.6, 1.35);
      // Cờ báo có thư màu vàng kem nhỏ bên hông hộp thư
      ctx.strokeStyle = "#F4C244"; ctx.lineWidth = 1.0;
      ctx.beginPath(); ctx.moveTo(4.9, -14.2); ctx.lineTo(6.4, -18.2); ctx.stroke();
      ctx.fillStyle = "#FFE274"; ctx.beginPath(); ctx.arc(6.6, -18.2, 1.25, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // Chậu hoa tulip đất nung nhỏ đặt sát mép phải chân Nhà Vòm
      ctx.save();
      ctx.translate(domeX + 35 * domeSc, domeY + 3.5 * domeSc);
      ctx.scale(domeSc * 0.92, domeSc * 0.92);
      ctx.fillStyle = "rgba(38, 76, 52, 0.34)";
      ctx.beginPath(); ctx.ellipse(-1.2, 2.4, 5.8, 1.8, 0, 0, Math.PI * 2); ctx.fill();
      // Lá xanh & 3 nụ hoa tulip pastel
      ctx.strokeStyle = "#48924C"; ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(-1.8, -4.5); ctx.quadraticCurveTo(-4.2, -9.5, -3.5, -12.8);
      ctx.moveTo(0, -4.5); ctx.lineTo(0.2, -14.2);
      ctx.moveTo(1.8, -4.5); ctx.quadraticCurveTo(4.0, -9.2, 3.6, -12.2);
      ctx.stroke();
      [[-3.5, -13.0, "#FFA6C4"], [0.2, -14.5, "#FFE074"], [3.6, -12.4, "#FF8EA8"]].forEach(([tx, ty, tc]) => {
        ctx.fillStyle = tc; ctx.beginPath(); ctx.arc(tx, ty, 2.05, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#FFFDF6"; ctx.beginPath(); ctx.arc(tx + 0.5, ty - 0.6, 0.65, 0, Math.PI * 2); ctx.fill();
      });
      const potG = ctx.createLinearGradient(-4.5, -5, 4.5, 2);
      potG.addColorStop(0, "#B86442"); potG.addColorStop(0.55, "#DC825A"); potG.addColorStop(1, "#F4AD82");
      ctx.fillStyle = potG; ctx.strokeStyle = lineWood; ctx.lineWidth = 0.72;
      ctx.beginPath(); ctx.moveTo(-4.4, -4.6); ctx.lineTo(4.4, -4.6); ctx.lineTo(3.2, 2.2); ctx.lineTo(-3.2, 2.2); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillRect(-5.0, -6.2, 10.0, 2.0); ctx.strokeRect(-5.0, -6.2, 10.0, 2.0);
      ctx.restore();

      // Trên màn PC rộng: kéo dài hàng rào gỗ trắng-kem & bụi hoa dại sang mép phải sau Nhà Vòm cho cân bố cục!
      const rightEdgeGap = w - (domeX + 42 * domeSc);
      if (rightEdgeGap > 34 * unit) {
        ctx.save();
        const rfStart = domeX + 40 * domeSc;
        const rfY = domeY + 4 * domeSc;
        ctx.fillStyle = "#D8A478"; ctx.strokeStyle = lineWood; ctx.lineWidth = 0.8;
        ctx.fillRect(rfStart, rfY - 12 * unit, w - rfStart + 4, 2.6 * unit);
        ctx.fillRect(rfStart, rfY - 5.5 * unit, w - rfStart + 4, 2.6 * unit);
        for (let px0 = rfStart + 10 * unit; px0 < w + 4; px0 += 17 * unit) {
          traceSoftPlump(px0 - 2.1 * unit, rfY - 16 * unit, 4.2 * unit, 17.5 * unit, 0.10);
          ctx.fillStyle = "#C89266"; ctx.fill(); ctx.stroke();
        }
        drawDistantTreeClump(Math.min(w - 14 * unit, rfStart + 28 * unit), rfY + 1 * unit, 0.92 * unit, "#4B8E4A", "#8CC462");
        drawDaisy(rfStart + 18 * unit, rfY + 3 * unit, 2.6 * unit, "#FFFDF6", "#F8C842");
        drawDaisy(rfStart + 32 * unit, rfY + 1 * unit, 2.3 * unit, "#FFE8F0", "#F8C842");
        ctx.restore();
      }

      // =====================================================================
      // LỚP 4B — HERO 2 (TRÁI): CÂY HOA ANH ĐÀO CỔ THỤ TÁN CỤM GHIBLI SẮC NÉT (CÀNH XUYÊN TÁN 3D · 0 NHÒE AIRBRUSH · 0 CHẠM CỐI XAY GIÓ!)
      // =====================================================================
      drawMeadowShadow3(treeX + 8 * treeSc, fy + 2, 40 * treeSc, 10.5 * treeSc, -16 * treeSc, "moss");

      ctx.save();
      ctx.translate(treeX, treeBaseY);
      ctx.scale(treeSc, treeSc);

      // Helper vẽ cụm tán hoa anh đào nhiều thùy sắc nét (Crisp Scalloped Sakura Bough kiểu Ghibli/Shinkai — KHÔNG vẽ cục mờ blur!)
      const drawSakuraBough = (bx, by, rx0, ry0, lobes, seedOff, tier) => {
        const traceScallop = () => {
          ctx.beginPath();
          const pts = [];
          for (let i = 0; i < lobes; i++) {
            const a = (i / lobes) * Math.PI * 2;
            const bump = 0.84 + 0.24 * Math.sin(i * 2.7 + seedOff) + 0.10 * Math.cos(i * 4.3 + seedOff * 1.6);
            pts.push([bx + Math.cos(a) * rx0 * bump, by + Math.sin(a) * ry0 * bump]);
          }
          for (let i = 0; i < lobes; i++) {
            const p0 = pts[i];
            const p1 = pts[(i + 1) % lobes];
            const mx = (p0[0] + p1[0]) * 0.5;
            const my = (p0[1] + p1[1]) * 0.5;
            const outX = mx + (mx - bx) * 0.22;
            const outY = my + (my - by) * 0.22;
            if (i === 0) ctx.moveTo(p0[0], p0[1]);
            ctx.quadraticCurveTo(outX, outY, p1[0], p1[1]);
          }
          ctx.closePath();
        };

        ctx.save();
        traceScallop();
        const bg = ctx.createLinearGradient(bx - rx0 * 0.5, by + ry0 * 0.8, bx + rx0 * 0.7, by - ry0 * 0.85);
        if (tier === "back") {
          bg.addColorStop(0, "#B76B8E");
          bg.addColorStop(0.52, "#D88EAF");
          bg.addColorStop(1, "#F0B6CC");
        } else if (tier === "mid") {
          bg.addColorStop(0, "#CF7FA3");
          bg.addColorStop(0.42, "#F2A8C4");
          bg.addColorStop(0.80, "#FFD4E3");
          bg.addColorStop(1, "#FFF2F6");
        } else {
          // Sunlit front crest
          bg.addColorStop(0, "#EFA0BE");
          bg.addColorStop(0.45, "#FFD2E2");
          bg.addColorStop(0.82, "#FFF2F6");
          bg.addColorStop(1, "#FFFDF9");
        }
        ctx.fillStyle = bg;
        ctx.fill();
        ctx.clip();

        // Lớp bóng sâu dưới đáy cụm hoa (tạo khối cầu phồng chắc nịch)
        const shG = ctx.createRadialGradient(bx - rx0 * 0.25, by + ry0 * 0.55, 2, bx - rx0 * 0.18, by + ry0 * 0.42, rx0 * 0.95);
        shG.addColorStop(0, tier === "back" ? "rgba(132, 64, 102, 0.54)" : "rgba(176, 92, 132, 0.44)");
        shG.addColorStop(0.65, "rgba(176, 92, 132, 0.14)");
        shG.addColorStop(1, "rgba(176, 92, 132, 0)");
        ctx.fillStyle = shG;
        ctx.fillRect(bx - rx0 * 1.4, by - ry0 * 1.4, rx0 * 2.8, ry0 * 2.8);

        // Chùm hoa sáng sắc nét bên trong tán (Internal Foliage Clusters — không blur nhòe!)
        const subCount = tier === "back" ? 4 : 7;
        for (let k = 0; k < subCount; k++) {
          const ang = (k / subCount) * Math.PI * 1.65 - Math.PI * 0.85 + seedOff * 0.3;
          const sx = bx + Math.cos(ang) * rx0 * (0.28 + (k % 3) * 0.16) + rx0 * 0.12;
          const sy = by + Math.sin(ang) * ry0 * (0.26 + (k % 2) * 0.18) - ry0 * 0.12;
          const sr = (tier === "front" ? 5.2 : 4.4) + (k % 3) * 1.8;
          ctx.fillStyle = tier === "back"
            ? "rgba(246, 190, 212, 0.42)"
            : k % 2 === 0
            ? "rgba(255, 246, 250, 0.64)"
            : "rgba(255, 218, 232, 0.54)";
          ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();

        // Viền nắng sớm cực mảnh ở góc phải-trên cho cụm tán trước
        if (tier === "front") {
          ctx.save();
          ctx.globalCompositeOperation = "screen";
          ctx.strokeStyle = "rgba(255, 252, 240, 0.56)";
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.arc(bx + rx0 * 0.10, by - ry0 * 0.08, Math.min(rx0, ry0) * 0.86, -Math.PI * 0.58, -Math.PI * 0.05);
          ctx.stroke();
          ctx.restore();
        }
      };

      // (1) TÁN PHÍA SAU (vẽ sau thân & cành để cành gỗ luồn xuyên giữa tán 3D thật sự!)
      drawSakuraBough(-34, -158, 36, 24, 12, 0.4, "back");
      drawSakuraBough(18, -172, 42, 27, 13, 1.3, "back");
      drawSakuraBough(56, -158, 30, 20, 11, 2.2, "back");
      if (treeX > 52) drawSakuraBough(-72, -148, 34, 22, 11, 3.1, "back");

      // (2) THÂN & CÀNH CÂY ANH ĐÀO CỔ THỤ (Tapered Spline gọn trong x <= 84 -> tuyệt đối không đụng Cối Xay Gió!)
      const trunkPts = sampleCubic([0, 7], [-7, -46], [-13, -102], [-4, -162], 16);
      const trunkW = trunkPts.map((_, i) => {
        const u = i / (trunkPts.length - 1);
        const rootFlare = u < 0.16 ? Math.pow(1 - u / 0.16, 2) * 13 : 0;
        return 24 * Math.pow(1 - u, 0.65) + 6.4 + rootFlare;
      });
      const brMainPts = sampleCubic([-7, -112], [18, -134], [46, -148], [76, -146], 14);
      const brMainW = brMainPts.map((_, i) => 10.6 * Math.pow(1 - i / (brMainPts.length - 1), 0.78) + 1.8);
      const brHighPts = sampleCubic([-5, -146], [20, -168], [48, -182], [78, -184], 14);
      const brHighW = brHighPts.map((_, i) => 8.8 * Math.pow(1 - i / (brHighPts.length - 1), 0.80) + 1.4);
      const brLeftPts = sampleCubic([-9, -104], [-30, -120], [-52, -134], [-72, -132], 12);
      const brLeftW = brLeftPts.map((_, i) => 9.8 * Math.pow(1 - i / (brLeftPts.length - 1), 0.80) + 2.0);

      const barkG = ctx.createLinearGradient(-20, -118, 20, -60);
      barkG.addColorStop(0, "#553534");
      barkG.addColorStop(0.46, "#7A4F45");
      barkG.addColorStop(0.78, "#A66E58");
      barkG.addColorStop(1, "#CFA07E");

      [[brLeftPts, brLeftW], [brHighPts, brHighW], [brMainPts, brMainW], [trunkPts, trunkW]].forEach(([pts, ws], bIdx) => {
        ctx.save();
        traceTaperedBranch(pts, ws);
        ctx.fillStyle = barkG; ctx.fill();
        ctx.clip();
        // Vân vỏ cây mảnh tự nhiên + rêu xanh ẩm sát gốc
        ctx.strokeStyle = "rgba(48, 24, 24, 0.30)";
        ctx.lineWidth = bIdx === 3 ? 1.05 : 0.78;
        for (let g = -2; g <= 2; g++) {
          ctx.beginPath();
          for (let k = 0; k < pts.length; k++) {
            const ox = g * (bIdx === 3 ? 4.0 : 2.0) + Math.sin(k * 0.9 + g) * 1.2;
            if (k === 0) ctx.moveTo(pts[k][0] + ox, pts[k][1]);
            else ctx.lineTo(pts[k][0] + ox, pts[k][1]);
          }
          ctx.stroke();
        }
        if (bIdx === 3) {
          const mossBarkG = ctx.createLinearGradient(0, -22, 0, 8);
          mossBarkG.addColorStop(0, "rgba(74, 128, 62, 0)");
          mossBarkG.addColorStop(1, "rgba(62, 112, 54, 0.46)");
          ctx.fillStyle = mossBarkG; ctx.fillRect(-28, -24, 56, 34);
        }
        ctx.restore();
      });

      // Ánh nắng mềm dọc mép phải thân gỗ (dịu tự nhiên, không vẽ vạch trắng cứng!)
      ctx.strokeStyle = "rgba(255, 240, 208, 0.48)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(10.5, 2);
      ctx.bezierCurveTo(5, -44, -1, -98, 2.5, -142);
      ctx.stroke();

      // (3) TÁN GIỮA & TÁN ĐỈNH ĐÓN NẮNG SẮC NÉT (Khóa gọn trong x <= 86 -> cách cánh quạt Cối Xay Gió >= 40px!)
      drawSakuraBough(-44, -146, 32, 21, 12, 0.9, "mid");
      drawSakuraBough(-4, -176, 40, 26, 14, 1.8, "mid");
      drawSakuraBough(40, -184, 34, 23, 13, 2.7, "mid");
      drawSakuraBough(62, -162, 24, 17, 11, 3.6, "mid");
      drawSakuraBough(22, -146, 28, 17, 11, 4.2, "mid");
      if (treeX > 52) drawSakuraBough(-86, -158, 32, 21, 11, 5.1, "mid");

      // Các cụm chóp hoa đón nắng sớm trắng-hồng rực rỡ
      drawSakuraBough(8, -188, 28, 18, 12, 1.2, "front");
      drawSakuraBough(48, -190, 24, 16, 11, 2.4, "front");
      drawSakuraBough(68, -168, 17, 12, 10, 3.3, "front");
      drawSakuraBough(-24, -162, 22, 14, 10, 4.6, "front");

      // Hoa nhỏ 5 cánh & vài cánh hoa tách nhẹ quanh viền tán tạo cảm giác bay bổng tự nhiên
      const blossomTips = [
        [72, -150], [84, -166], [62, -138], [38, -132], [18, -128],
        [-12, -140], [56, -198], [26, -200], [80, -178], [46, -146],
      ];
      blossomTips.forEach(([fx0, fy0], fi) => {
        ctx.fillStyle = fi % 2 === 0 ? "#FFF4F8" : "#FFBCD4";
        ctx.beginPath(); ctx.ellipse(fx0, fy0, 2.6, 1.5, fi * 0.7, 0, Math.PI * 2); ctx.fill();
      });

      // Cỏ & hoa dại ôm gốc rễ anh đào
      [[-15, 2.5, 12, 4.8, "#4A863E"], [4, 3.2, 13.5, 5.2, "#5E9C48"], [17, 2.2, 10.0, 4.2, "#72B052"]].forEach(([gx0, gy0, rx0, ry0, col]) => {
        ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(gx0, gy0, rx0, ry0, 0, Math.PI, 0); ctx.fill();
      });
      ctx.restore();

      // =====================================================================
      // LỚP 4C — CỤM 1 (TIỀN CẢNH TRÁI): BẢNG LAO ĐỘNG 労働 + SASUMATA HỒNG + TÚI GẤU HỒNG + SÁCH CẤP 5 (4-PASS PATRONUS!)
      // =====================================================================
      drawMeadowShadow3(boardX + 4 * boardSc, boardY + 6 * boardSc, 36 * boardSc, 8.2 * boardSc, -18 * boardSc, "moss");

      ctx.save();
      ctx.translate(boardX, boardY);
      ctx.scale(boardSc, boardSc);

      // 1. Bảng Gỗ Khu Lao Động (労働) — Mái gỗ đổ bóng tự thân + Vân ván ngang + Tờ rơi ghim cong!
      [-15.5, 15.5].forEach((px0) => {
        const pG = ctx.createLinearGradient(px0 - 2.6, -20, px0 + 2.6, 4);
        pG.addColorStop(0, "#7E5038"); pG.addColorStop(0.6, "#AD744E"); pG.addColorStop(1, "#D69E72");
        ctx.fillStyle = pG; ctx.strokeStyle = lineWood; ctx.lineWidth = 1.0;
        traceSoftPlump(px0 - 2.5, -20, 5.0, 28, 0.08); ctx.fill(); ctx.stroke();
      });

      ctx.save();
      traceSoftPlump(-22.5, -43, 45, 29, 0.07);
      const bFaceG = ctx.createLinearGradient(-22, -43, 22, -14);
      bFaceG.addColorStop(0, "#B88456"); bFaceG.addColorStop(0.45, "#DFB07E"); bFaceG.addColorStop(0.85, "#F6D4A6"); bFaceG.addColorStop(1, "#FFE8C4");
      ctx.fillStyle = bFaceG; ctx.fill();
      ctx.clip();
      applyCkTexPat(cTex.pat, -24, -44, 48, 32, 0.18);
      // Architectural Self-Shadow: Bóng mái hiên bảng đổ xuống mép trên mặt bảng
      ctx.fillStyle = "rgba(86, 46, 34, 0.32)";
      ctx.fillRect(-24, -44, 48, 6.2);
      // Khe ván ngang & thớ gỗ mảnh bên trong clip()
      ctx.strokeStyle = "rgba(104, 62, 42, 0.28)"; ctx.lineWidth = 0.75;
      [-34, -24].forEach((ly) => { ctx.beginPath(); ctx.moveTo(-24, ly); ctx.lineTo(24, ly); ctx.stroke(); });
      ctx.strokeStyle = "rgba(255, 242, 214, 0.24)"; ctx.lineWidth = 0.6;
      [-33.2, -23.2].forEach((ly) => { ctx.beginPath(); ctx.moveTo(-24, ly); ctx.lineTo(24, ly); ctx.stroke(); });
      // Tờ thông báo nhổ cỏ nhỏ ghim góc phải-dưới (cong mép mềm)
      ctx.fillStyle = "rgba(255, 250, 236, 0.90)";
      ctx.beginPath();
      ctx.moveTo(9.5, -24); ctx.lineTo(19.5, -23.5); ctx.quadraticCurveTo(20.2, -18, 19.0, -15.5); ctx.lineTo(9.5, -16.0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#E66A7A"; ctx.beginPath(); ctx.arc(14.5, -22.6, 1.1, 0, Math.PI * 2); ctx.fill();
      // Đinh gỗ 4 góc bảng
      ctx.fillStyle = "#6E422E";
      [[-18, -38], [18, -38], [-18, -18]].forEach(([nx, ny]) => {
        ctx.beginPath(); ctx.arc(nx, ny, 0.95, 0, Math.PI * 2); ctx.fill();
      });
      ctx.restore();
      traceSoftPlump(-22.5, -43, 45, 29, 0.07); ctx.strokeStyle = lineWood; ctx.lineWidth = 1.05; ctx.stroke();

      // Mái gỗ che nắng đỉnh bảng có độ dày 3D & Light Wrap
      const bRoofG = ctx.createLinearGradient(-26, -49, 26, -41);
      bRoofG.addColorStop(0, "#8C5A3C"); bRoofG.addColorStop(0.55, "#BA8258"); bRoofG.addColorStop(1, "#E8B686");
      ctx.fillStyle = bRoofG; ctx.strokeStyle = lineWood; ctx.lineWidth = 1.0;
      traceSoftPlump(-25.5, -47.5, 51, 6.2, 0.14); ctx.fill(); ctx.stroke();
      strokePatronusLightWrap(() => {
        ctx.beginPath(); ctx.moveTo(-6, -47.2); ctx.quadraticCurveTo(10, -48.0, 24.5, -46.8);
      }, 2.4, 0.9, "rgba(255,244,200,0.28)", "rgba(255,253,236,0.88)");

      // Chữ 労働 sắc gọn có bóng chìm gỗ
      ctx.fillStyle = "rgba(255, 246, 224, 0.45)";
      ctx.font = '700 12px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("労働", -2.5, -27.2);
      ctx.fillStyle = "#563222";
      ctx.fillText("労働", -3.0, -28.0);

      // 2. Cây Sasumata Hồng Pastel lớn (Tập 18 — 4-Pass: Cán thuôn cong + Chĩa chữ U mềm + Quấn cán & Light Wrap kim loại!)
      ctx.save();
      ctx.translate(23.5, 5.5);
      ctx.rotate(0.18);
      // Bóng đổ thân gậy tựa lên đất
      ctx.strokeStyle = "rgba(42, 82, 56, 0.34)"; ctx.lineWidth = 4.5;
      ctx.beginPath(); ctx.moveTo(-2, 1); ctx.lineTo(-10, -44); ctx.stroke();

      const sasG = ctx.createLinearGradient(-3, -44, 3, -44);
      sasG.addColorStop(0, "#CF6C88"); sasG.addColorStop(0.42, "#F6A4BC"); sasG.addColorStop(0.82, "#FFD6E2"); sasG.addColorStop(1, "#FFF6F9");
      ctx.strokeStyle = linePink; ctx.lineWidth = 5.4; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(0, 1); ctx.lineTo(0, -44); ctx.stroke();
      ctx.strokeStyle = sasG; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(0, 1); ctx.lineTo(0, -44); ctx.stroke();
      // Nét quấn tay cầm trắng kem ở giữa cán
      ctx.strokeStyle = "rgba(255, 250, 246, 0.78)"; ctx.lineWidth = 1.1;
      [-14, -17, -20].forEach((wy) => { ctx.beginPath(); ctx.moveTo(-1.8, wy); ctx.lineTo(1.8, wy - 1.2); ctx.stroke(); });
      // Đầu chĩa chữ U uốn cong thanh thoát (2 lớp viền + 2 lớp Light Wrap!)
      const traceProng = () => {
        ctx.beginPath();
        ctx.moveTo(-10.5, -56.5);
        ctx.bezierCurveTo(-11.2, -41.5, 11.2, -41.5, 10.5, -56.5);
      };
      traceProng(); ctx.strokeStyle = linePink; ctx.lineWidth = 5.0; ctx.stroke();
      traceProng(); ctx.strokeStyle = sasG; ctx.lineWidth = 3.2; ctx.stroke();
      strokePatronusLightWrap(() => {
        ctx.beginPath(); ctx.moveTo(2, -44); ctx.bezierCurveTo(9, -45, 11, -50, 10.5, -56.5);
        ctx.moveTo(1.1, -2); ctx.lineTo(1.1, -43);
      }, 2.2, 0.85, "rgba(255,232,240,0.34)", "rgba(255,254,252,0.92)");
      ctx.restore();

      // 3. TÚI ĐEO CHÉO GẤU HỒNG POCHETTE (Tập 28 — 4-Pass: Phom gấu bông phồng Bézier + Đường chỉ may + Light Wrap!)
      ctx.save();
      ctx.translate(-22.5, 3.5);
      drawMeadowShadow3(0, 2.2, 13.5, 3.6, -7, "moss");
      // Dây đeo mềm cong tự nhiên móc vào trụ bảng
      ctx.strokeStyle = "#DA7692"; ctx.lineWidth = 2.0;
      ctx.beginPath(); ctx.moveTo(-5, -13); ctx.bezierCurveTo(-11, -26, 2, -32, 6.5, -24); ctx.stroke();
      ctx.strokeStyle = "rgba(255, 232, 240, 0.65)"; ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.moveTo(-4.5, -13.5); ctx.bezierCurveTo(-10, -25.5, 2, -31, 6, -24); ctx.stroke();

      // 2 tai gấu bông phồng có lòng tai hồng nhạt
      [-7.6, 7.6].forEach((ex) => {
        const earG = ctx.createRadialGradient(ex + 1, -17.5, 0.5, ex, -16.5, 5.2);
        earG.addColorStop(0, "#FFD4E2"); earG.addColorStop(0.65, "#F294B2"); earG.addColorStop(1, "#D26C8C");
        ctx.fillStyle = earG; ctx.strokeStyle = linePink; ctx.lineWidth = 0.95;
        ctx.beginPath(); ctx.arc(ex, -16.5, 4.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#FFE8F0"; ctx.beginPath(); ctx.arc(ex, -16.3, 2.2, 0, Math.PI * 2); ctx.fill();
      });
      // Thân mặt gấu bông phồng Bézier + Clipped Plush Shading + Đường chỉ khâu viền!
      const traceBearBag = () => {
        ctx.beginPath();
        ctx.moveTo(0, -18.2);
        ctx.bezierCurveTo(10.5, -18.2, 13.8, -12.5, 13.2, -6.2);
        ctx.bezierCurveTo(12.6, 0.2, 7.5, 3.2, 0, 3.2);
        ctx.bezierCurveTo(-7.5, 3.2, -12.6, 0.2, -13.2, -6.2);
        ctx.bezierCurveTo(-13.8, -12.5, -10.5, -18.2, 0, -18.2);
        ctx.closePath();
      };
      ctx.save();
      traceBearBag();
      const bagG = ctx.createRadialGradient(4, -12, 1.5, 0, -7, 15);
      bagG.addColorStop(0, "#FFE4EE"); bagG.addColorStop(0.48, "#F8A6C0"); bagG.addColorStop(0.84, "#DF789A"); bagG.addColorStop(1, "#BE5A7C");
      ctx.fillStyle = bagG; ctx.fill();
      ctx.clip();
      // Bounce light cỏ xanh dịu dưới đáy túi & đường chỉ may nét đứt ôm viền trong!
      const bagBounce = ctx.createLinearGradient(0, -2, 0, 4);
      bagBounce.addColorStop(0, "rgba(134, 192, 98, 0)"); bagBounce.addColorStop(1, "rgba(116, 174, 86, 0.34)");
      ctx.fillStyle = bagBounce; ctx.fillRect(-15, -2, 30, 7);
      ctx.strokeStyle = "rgba(255, 240, 246, 0.56)"; ctx.lineWidth = 0.75; ctx.setLineDash([2.0, 2.0]);
      ctx.beginPath(); ctx.ellipse(0, -7.6, 10.6, 8.6, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      traceBearBag(); ctx.strokeStyle = linePink; ctx.lineWidth = 1.0; ctx.stroke();

      // Mõm gấu bông + má hồng + mắt sáng long lanh + khóa kéo đồng
      ctx.fillStyle = "#FFF5F8"; ctx.strokeStyle = "rgba(176, 98, 120, 0.36)"; ctx.lineWidth = 0.75;
      ctx.beginPath(); ctx.ellipse(0, -5.2, 5.2, 3.8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "rgba(255, 128, 156, 0.44)";
      ctx.beginPath(); ctx.ellipse(-6.5, -6.2, 2.1, 1.2, 0, 0, Math.PI * 2); ctx.ellipse(6.5, -6.2, 2.1, 1.2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#4A2E34";
      ctx.beginPath(); ctx.arc(-4.2, -9.2, 1.35, 0, Math.PI * 2); ctx.arc(4.2, -9.2, 1.35, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath(); ctx.arc(-4.6, -9.6, 0.45, 0, Math.PI * 2); ctx.arc(3.8, -9.6, 0.45, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#5C363E"; ctx.beginPath(); ctx.ellipse(0, -6.4, 1.5, 1.0, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#5C363E"; ctx.lineWidth = 0.75;
      ctx.beginPath(); ctx.moveTo(0, -5.4); ctx.lineTo(0, -4.0); ctx.moveTo(-1.6, -3.6); ctx.quadraticCurveTo(0, -2.6, 1.6, -3.6); ctx.stroke();
      strokePatronusLightWrap(() => {
        ctx.beginPath(); ctx.moveTo(2, -17.8); ctx.bezierCurveTo(10.2, -17.2, 13.4, -12, 12.8, -5.5);
      }, 2.2, 0.85, "rgba(255,232,240,0.30)", "rgba(255,254,252,0.88)");
      ctx.restore();

      // 4. SÁCH ÔN THI NHỔ CỎ CẤP 5 (5級, Tập 57/328 — 4-Pass: Bìa cứng 3D, từng trang giấy kem mảnh & dây ruy-băng đánh dấu!)
      ctx.save();
      ctx.translate(14.5, 4.5);
      ctx.rotate(-0.10);
      drawMeadowShadow3(0, 1.8, 14.5, 3.4, -6, "moss");
      // Tập trang giấy kem dày có nét kẻ từng trang mảnh!
      ctx.fillStyle = "#FFF8E8"; ctx.strokeStyle = "rgba(132, 114, 88, 0.50)"; ctx.lineWidth = 0.85;
      traceSoftPlump(-12.2, -17.5, 24.4, 19.5, 0.05); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "rgba(156, 136, 108, 0.34)"; ctx.lineWidth = 0.55;
      [-15.5, -13.5, -11.5].forEach((py0) => { ctx.beginPath(); ctx.moveTo(9.2, py0); ctx.lineTo(11.8, py0); ctx.stroke(); });
      // Bìa sách xanh lá đậm-tươi có Terminator & góc viền vàng
      const bkG = ctx.createLinearGradient(-12, -19, 11, 0);
      bkG.addColorStop(0, "#4B944C"); bkG.addColorStop(0.50, "#70BE62"); bkG.addColorStop(0.86, "#A2DF80"); bkG.addColorStop(1, "#D2F2A8");
      ctx.fillStyle = bkG; ctx.strokeStyle = "rgba(52, 102, 54, 0.62)"; ctx.lineWidth = 1.0;
      traceSoftPlump(-12.5, -20.2, 22.8, 19.2, 0.06); ctx.fill(); ctx.stroke();
      // Gáy sách sẫm & nếp gập gáy
      ctx.fillStyle = "rgba(44, 92, 48, 0.42)"; ctx.fillRect(-12.2, -19.8, 3.6, 18.4);
      // Dây ruy-băng đỏ đánh dấu trang uốn cong S ra khỏi đáy sách
      ctx.strokeStyle = "#E85C6C"; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(3.5, -1.2); ctx.quadraticCurveTo(5.8, 2.2, 2.5, 4.4); ctx.stroke();
      // Nhãn trắng sắc gọn ghi 「5級」
      ctx.fillStyle = "#FFFDF6"; ctx.strokeStyle = "rgba(76, 128, 72, 0.40)"; ctx.lineWidth = 0.7;
      traceSoftPlump(-6.5, -16.8, 14.8, 11.4, 0.10); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#3E7A3E";
      ctx.font = '700 10.5px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("5級", 0.9, -10.8);
      strokePatronusLightWrap(() => {
        ctx.beginPath(); ctx.moveTo(-6, -20.0); ctx.lineTo(9.8, -20.0); ctx.lineTo(10.0, -3.0);
      }, 2.0, 0.8, "rgba(255,250,208,0.26)", "rgba(255,254,238,0.84)");
      ctx.restore();

      // Bụi cỏ ôm chân cụm bảng khóa bám đất 100%
      [[-24, 6.2, 8.5, 3.4, "#5FA046"], [15, 6.8, 9.5, 3.8, "#6EB24E"]].forEach(([gx0, gy0, rx0, ry0, col]) => {
        ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(gx0, gy0, rx0, ry0, 0, Math.PI, 0); ctx.fill();
      });
      ctx.restore();

      // =====================================================================
      // LỚP 4D — CỤM 2 (TRUNG CẢNH TRÁI-GIỮA): THÁP BÁNH HOTCAKE KHỔNG LỒ 3 TẦNG (Tập 1 · 4-PASS SIÊU BÓNG KÍNH!)
      // =====================================================================
      drawMeadowShadow3(hotcakeX, hotcakeY + 3.5 * hotcakeSc, 32 * hotcakeSc, 7.6 * hotcakeSc, -18 * hotcakeSc, "moss");

      ctx.save();
      ctx.translate(hotcakeX, hotcakeY);
      ctx.scale(hotcakeSc, hotcakeSc);

      // Đĩa sứ kem bóng có viền vàng-hồng & vũng mật ong óng ánh trên mặt đĩa!
      const plateG = ctx.createLinearGradient(-28, -5, 28, 3);
      plateG.addColorStop(0, "#D4D4DC"); plateG.addColorStop(0.38, "#FFFDF8"); plateG.addColorStop(0.82, "#FFF8EA"); plateG.addColorStop(1, "#E4D4BE");
      ctx.fillStyle = plateG; ctx.strokeStyle = lineDome; ctx.lineWidth = 1.05;
      ctx.beginPath(); ctx.ellipse(0, -0.5, 28.5, 6.8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "rgba(232, 134, 152, 0.46)"; ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.ellipse(0, -0.8, 22.8, 4.6, 0, 0, Math.PI * 2); ctx.stroke();
      // Vũng mật ong vàng óng đọng trên mặt đĩa quanh chân bánh
      ctx.fillStyle = "rgba(232, 146, 32, 0.56)";
      ctx.beginPath(); ctx.ellipse(1.5, -0.4, 19.2, 3.9, 0.04, 0, Math.PI * 2); ctx.fill();

      // 3 tầng bánh Hotcake phồng mềm có Terminator cam mật rực, kẽ bóng AO giữa mỗi tầng & vân xốp viền bánh!
      for (let tier = 0; tier < 3; tier++) {
        const ty = -3.8 - tier * 8.4;
        const tw = 20.8 - tier * 1.4;
        // Contact AO dưới mỗi tầng bánh
        ctx.fillStyle = "rgba(116, 48, 22, 0.42)";
        ctx.beginPath(); ctx.ellipse(-0.8, ty + 2.4, tw * 0.96, 3.8, 0, 0, Math.PI * 2); ctx.fill();

        const traceTier = () => {
          ctx.beginPath();
          ctx.moveTo(-tw, ty - 3.2);
          ctx.bezierCurveTo(-tw - 1.6, ty + 3.6, tw + 1.6, ty + 3.6, tw, ty - 3.2);
          ctx.bezierCurveTo(tw * 0.96, ty - 9.4, -tw * 0.96, ty - 9.4, -tw, ty - 3.2);
          ctx.closePath();
        };
        ctx.save();
        traceTier();
        const hcSideG = ctx.createLinearGradient(-tw, ty, tw, ty);
        hcSideG.addColorStop(0, "#C48440");
        hcSideG.addColorStop(0.38, "#F2C478");
        hcSideG.addColorStop(0.74, "#FFE8A8"); // Terminator sáng ấm rực
        hcSideG.addColorStop(1, "#FFF7D4");
        ctx.fillStyle = hcSideG; ctx.fill();
        ctx.clip();
        // Lỗ khí bánh nướng mịn (Clipped Micro-Texture)
        ctx.fillStyle = "rgba(166, 98, 36, 0.24)";
        for (let b = 0; b < 5; b++) {
          ctx.beginPath(); ctx.arc(-tw * 0.65 + b * (tw * 0.34), ty - 0.5 + (b % 2) * 1.6, 0.85, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
        traceTier(); ctx.strokeStyle = lineWarm; ctx.lineWidth = 0.95; ctx.stroke();

        // Mặt bánh nướng caramel bóng ấm (Terminator hổ phách rực)
        const hcTopG = ctx.createRadialGradient(tw * 0.26, ty - 5.6, 1.5, 0, ty - 4.4, tw * 1.04);
        hcTopG.addColorStop(0, "#F5B258");
        hcTopG.addColorStop(0.52, "#D87C2E");
        hcTopG.addColorStop(1, "#9E4D1B");
        ctx.fillStyle = hcTopG;
        ctx.beginPath(); ctx.ellipse(0, ty - 4.8, tw * 0.92, 4.0, 0, 0, Math.PI * 2); ctx.fill();
      }

      // Dòng siro mật ong hổ phách trong bóng kính chảy tràn xuống 3 tầng (Multi-Bezier + 2 lớp Specular!)
      const syrG = ctx.createLinearGradient(0, -29, 0, -4);
      syrG.addColorStop(0, "rgba(255, 214, 92, 0.94)");
      syrG.addColorStop(0.48, "rgba(234, 142, 28, 0.92)");
      syrG.addColorStop(1, "rgba(182, 82, 16, 0.90)");
      ctx.fillStyle = syrG; ctx.strokeStyle = "rgba(156, 70, 14, 0.42)"; ctx.lineWidth = 0.75;
      ctx.beginPath();
      ctx.moveTo(-11.5, -26.8);
      ctx.bezierCurveTo(-15.5, -22.5, -13.0, -14.8, -9.8, -14.8);
      ctx.bezierCurveTo(-7.2, -14.8, -7.8, -21.8, -4.4, -21.8);
      ctx.bezierCurveTo(-1.4, -21.8, -2.6, -10.5, 1.0, -10.5);
      ctx.bezierCurveTo(4.2, -10.5, 3.2, -20.8, 7.0, -20.8);
      ctx.bezierCurveTo(10.0, -20.8, 9.2, -14.2, 11.8, -14.2);
      ctx.bezierCurveTo(14.4, -14.2, 14.0, -23.0, 11.2, -26.8);
      ctx.closePath(); ctx.fill(); ctx.stroke();

      // Vệt bóng kính Specular sáng trong dọc các giọt mật ong
      ctx.fillStyle = "rgba(255, 253, 236, 0.84)";
      ctx.beginPath(); ctx.ellipse(1.2, -15.4, 1.25, 3.2, 0.08, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(11.4, -18.2, 0.95, 2.4, -0.08, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(-10.2, -18.6, 0.9, 2.0, 0.12, 0, Math.PI * 2); ctx.fill();

      // Miếng bơ vuông vàng kem tan chảy trên đỉnh bánh + Light Wrap 2 lớp screen!
      const butG = ctx.createLinearGradient(-6, -34, 6, -26);
      butG.addColorStop(0, "#FFFBD0"); butG.addColorStop(0.55, "#FFE57A"); butG.addColorStop(1, "#E5AE3C");
      ctx.fillStyle = butG; ctx.strokeStyle = "rgba(164, 108, 34, 0.50)"; ctx.lineWidth = 0.85;
      traceSoftPlump(-6.2, -33.2, 12.4, 6.8, 0.18); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "rgba(255, 255, 248, 0.90)";
      ctx.beginPath(); ctx.ellipse(1.8, -31.0, 3.2, 1.15, -0.1, 0, Math.PI * 2); ctx.fill();

      strokePatronusLightWrap(() => {
        ctx.beginPath();
        ctx.moveTo(6.0, -32.6); ctx.lineTo(6.2, -27.2);
        ctx.moveTo(18.0, -24.0); ctx.quadraticCurveTo(21.2, -15.0, 20.6, -4.2);
      }, 2.6, 0.95, "rgba(255,244,194,0.30)", "rgba(255,254,238,0.90)");
      ctx.restore();

      // =====================================================================
      // LỚP 5: MẶT SÀN LIỀN MẠCH (fy -> h):
      //   • GIỮA: Vũng Nước Sương Bình Minh phản xạ đa tầng chuẩn Hồ Đen Hogwarts (lật trục Y + bẻ sóng + Caustic!)
      //   • TRÁI: Thềm Đá Ăn Vặt (Butamen · Đồng Hồ Cát 3 Phút · Yakult — 4-Pass điêu khắc!)
      //   • PHẢI: Tượng Clear Color Pierrot pha lê chuẩn Hươu Patronus + Hũ Sữa Chua Muchau-ma!
      // =====================================================================

      // 5A. HỒ NƯỚC SƯƠNG BÌNH MINH MỞ RỘNG TRONG VẮT (3 TẦNG ĐỘ SÂU · SỎI CHÌM ĐÁY · LÁ SEN NHỎ · PHẢN CHIẾU MÂY TRỜI & CÁNH HOA ĐÀO!)
      const traceMorningPuddle = () => {
        ctx.beginPath();
        ctx.moveTo(puddleX - puddleRx, puddleY + puddleRy * 0.04);
        ctx.bezierCurveTo(
          puddleX - puddleRx * 0.96, puddleY - puddleRy * 0.98,
          puddleX - puddleRx * 0.28, puddleY - puddleRy * 1.12,
          puddleX + puddleRx * 0.14, puddleY - puddleRy * 0.96
        );
        ctx.bezierCurveTo(
          puddleX + puddleRx * 0.62, puddleY - puddleRy * 1.14,
          puddleX + puddleRx * 1.04, puddleY - puddleRy * 0.48,
          puddleX + puddleRx * 0.98, puddleY + puddleRy * 0.18
        );
        ctx.bezierCurveTo(
          puddleX + puddleRx * 0.92, puddleY + puddleRy * 0.96,
          puddleX + puddleRx * 0.18, puddleY + puddleRy * 1.08,
          puddleX - puddleRx * 0.34, puddleY + puddleRy * 0.94
        );
        ctx.bezierCurveTo(
          puddleX - puddleRx * 0.88, puddleY + puddleRy * 0.98,
          puddleX - puddleRx * 1.04, puddleY + puddleRy * 0.48,
          puddleX - puddleRx, puddleY + puddleRy * 0.04
        );
        ctx.closePath();
      };

      // Chụp toàn cảnh phía trên (Bầu trời nắng sớm, Mây Cumulus, Cối xay gió, Nhà Vòm trắng & Cây Hoa Anh Đào) làm PHẢN CHIẾU THẬT CẮT LÁT SÓNG!
      const cPudTopY = puddleY - puddleRy * 1.12;
      const cPudBotY = puddleY + puddleRy * 1.10;
      const cPudH = Math.max(18, cPudBotY - cPudTopY);
      const cSnapH_px = Math.max(4, Math.round(Math.min(h, Math.max(40, fy + 2)) * bgDpr));
      const cRefC = document.createElement("canvas");
      cRefC.width = c.width;
      cRefC.height = cSnapH_px;
      const crctx = cRefC.getContext("2d");
      crctx.translate(0, cSnapH_px);
      crctx.scale(1, -1);
      crctx.drawImage(c, 0, 0, c.width, cSnapH_px, 0, 0, c.width, cSnapH_px);

      // (0) Bờ cỏ rêu ẩm & viền đất cát ẩm cực mỏng ôm sát hồ (tạo cảm giác hồ nước trũng sâu tự nhiên, 0 viền trắng cứng!)
      ctx.save();
      traceMorningPuddle();
      ctx.strokeStyle = "rgba(30, 70, 44, 0.56)";
      ctx.lineWidth = 4.4;
      ctx.stroke();
      ctx.strokeStyle = "rgba(164, 154, 118, 0.36)";
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.clip();
      // (1) Nền nước 3 tầng trong vắt (mép nông ngọc bích -> thân xanh trời sâu -> tiền cảnh sáng trong)
      const pudBaseG = ctx.createLinearGradient(0, puddleY - puddleRy, 0, puddleY + puddleRy);
      pudBaseG.addColorStop(0, "#3D84BA");
      pudBaseG.addColorStop(0.28, "#5EA8DC");
      pudBaseG.addColorStop(0.62, "#8ACAF0");
      pudBaseG.addColorStop(0.88, "#B4E2F8");
      pudBaseG.addColorStop(1, "#C8EEF6");
      ctx.fillStyle = pudBaseG;
      ctx.fillRect(puddleX - puddleRx * 1.25, puddleY - puddleRy * 1.25, puddleRx * 2.5, puddleRy * 2.5);

      // Viền nước nông ánh xanh ngọc bích trong suốt quanh mép dưới & hai bên
      const shallowRimG = ctx.createRadialGradient(puddleX, puddleY - puddleRy * 0.05, puddleRx * 0.32, puddleX, puddleY, puddleRx * 1.06);
      shallowRimG.addColorStop(0, "rgba(74, 186, 198, 0)");
      shallowRimG.addColorStop(0.72, "rgba(92, 196, 198, 0.22)");
      shallowRimG.addColorStop(1, "rgba(116, 206, 188, 0.46)");
      ctx.fillStyle = shallowRimG;
      ctx.fillRect(puddleX - puddleRx * 1.25, puddleY - puddleRy * 1.25, puddleRx * 2.5, puddleRy * 2.5);

      // 5 viên đá cuội chìm dưới đáy nước nông (tinted teal-blue tạo độ trong suốt như tranh Shinkai!)
      [
        [puddleX - puddleRx * 0.62, puddleY + puddleRy * 0.42, 6.2 * unit, 2.8 * unit, -0.18],
        [puddleX - puddleRx * 0.46, puddleY + puddleRy * 0.62, 4.4 * unit, 2.0 * unit, 0.22],
        [puddleX + puddleRx * 0.56, puddleY + puddleRy * 0.52, 5.8 * unit, 2.5 * unit, 0.14],
        [puddleX + puddleRx * 0.34, puddleY + puddleRy * 0.66, 3.8 * unit, 1.8 * unit, -0.12],
        [puddleX + puddleRx * 0.68, puddleY - puddleRy * 0.18, 4.6 * unit, 2.0 * unit, 0.30],
      ].forEach(([sx0, sy0, rx0, ry0, rot]) => {
        ctx.save(); ctx.translate(sx0, sy0); ctx.rotate(rot);
        ctx.fillStyle = "rgba(42, 106, 128, 0.28)";
        ctx.beginPath(); ctx.ellipse(0, 0.8, rx0 * 1.05, ry0, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "rgba(128, 192, 206, 0.42)";
        ctx.beginPath(); ctx.ellipse(0, 0, rx0, ry0, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      });

      // Bóng bờ cỏ lõm sâu phía trên đổ xuống mép nước
      const bankDepthG = ctx.createLinearGradient(0, puddleY - puddleRy * 1.12, 0, puddleY - puddleRy * 0.15);
      bankDepthG.addColorStop(0, "rgba(22, 60, 52, 0.58)");
      bankDepthG.addColorStop(0.52, "rgba(28, 72, 68, 0.24)");
      bankDepthG.addColorStop(1, "rgba(28, 72, 68, 0)");
      ctx.fillStyle = bankDepthG;
      ctx.fillRect(puddleX - puddleRx * 1.2, puddleY - puddleRy * 1.2, puddleRx * 2.4, puddleRy * 1.15);

      // (2) PHẢN CHIẾU THẬT CẮT LÁT THEO SÓNG 1.5px (Wave-Displaced Real Reflection): Cây Anh Đào, Cối Xay Gió, Nhà Vòm & Mây trời in bóng thật!
      const cStrip = 1.5;
      const cScaleR = (fy * 0.72) / Math.max(24, cPudH);
      for (let dy = 0; dy < cPudH; dy += cStrip) {
        const tF = dy / cPudH;
        const srcY_px = Math.min(cSnapH_px - 2, Math.max(0, dy * cScaleR * bgDpr));
        const srcH_px = Math.max(1, Math.min(cSnapH_px - srcY_px, cStrip * cScaleR * bgDpr));
        const waveShift = Math.sin(dy * 0.56 + 0.5) * (1.1 + tF * 3.8) + Math.cos(dy * 1.50) * (0.45 + tF * 1.2);
        ctx.globalAlpha = 0.68 - tF * 0.24;
        ctx.drawImage(cRefC, 0, srcY_px, c.width, srcH_px, waveShift - 6, cPudTopY + dy, w + 12, cStrip + 0.6);
      }
      ctx.globalAlpha = 1;
      if (typeof releaseCanvas === "function") releaseCanvas(cRefC);

      // (3) 12 cặp gợn sóng nổi khối 3D (bụng sóng xanh ngọc sâu mỏng ngay dưới đỉnh sóng nắng sáng!)
      for (let i = 0; i < 12; i++) {
        const tR = (i + 0.35) / 12;
        const ry = (puddleY - puddleRy * 0.74) + tR * (puddleRy * 1.50);
        const rxOff = Math.sin(i * 2.45) * puddleRx * 0.54;
        const rLen = (6.5 + tR * 15.8) * unit;
        const sag = i % 2 === 0 ? 0.9 : -0.9;
        ctx.strokeStyle = "rgba(32, 94, 122, 0.28)";
        ctx.lineWidth = (0.85 + tR * 0.44) * unit;
        ctx.beginPath();
        ctx.moveTo(puddleX + rxOff - rLen * 0.5, ry + 0.95);
        ctx.quadraticCurveTo(puddleX + rxOff, ry + 0.95 + sag, puddleX + rxOff + rLen * 0.5, ry + 0.95);
        ctx.stroke();

        ctx.strokeStyle = i % 3 === 0 ? "rgba(255, 253, 226, 0.76)" : "rgba(236, 250, 255, 0.62)";
        ctx.lineWidth = (0.65 + tR * 0.42) * unit;
        ctx.beginPath();
        ctx.moveTo(puddleX + rxOff - rLen * 0.5, ry);
        ctx.quadraticCurveTo(puddleX + rxOff, ry + sag, puddleX + rxOff + rLen * 0.5, ry);
        ctx.stroke();
      }

      // (4) 3 LÁ SEN / LÁ BÈO XANH NHỎ (LILY PADS) + 1 BÔNG HOA SEN MINI NỔI TRÊN MẶT HỒ!
      const drawLilyPad = (lx, ly, rx0, ry0, notchAng) => {
        ctx.save(); ctx.translate(lx, ly);
        // Bóng đổ mềm xuống đáy nước
        ctx.fillStyle = "rgba(20, 68, 72, 0.34)";
        ctx.beginPath(); ctx.ellipse(0, 1.8, rx0 * 1.02, ry0 * 1.02, 0, 0, Math.PI * 2); ctx.fill();
        const lg = ctx.createLinearGradient(-rx0, -ry0, rx0, ry0);
        lg.addColorStop(0, "#4B8E4C"); lg.addColorStop(0.55, "#6BB258"); lg.addColorStop(1, "#9AD06E");
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.ellipse(0, 0, rx0, ry0, 0, notchAng + 0.24, notchAng + Math.PI * 2 - 0.24);
        ctx.closePath(); ctx.fill();
        // Gân lá mảnh bắt nắng
        ctx.strokeStyle = "rgba(210, 242, 152, 0.42)"; ctx.lineWidth = 0.65;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-rx0 * 0.6, -ry0 * 0.3); ctx.moveTo(0, 0); ctx.lineTo(rx0 * 0.5, ry0 * 0.4); ctx.stroke();
        ctx.restore();
      };
      const lp1X = puddleX - puddleRx * 0.64, lp1Y = puddleY - puddleRy * 0.16;
      const lp2X = puddleX - puddleRx * 0.48, lp2Y = puddleY - puddleRy * 0.40;
      const lp3X = puddleX + puddleRx * 0.64, lp3Y = puddleY + puddleRy * 0.24;
      drawLilyPad(lp1X, lp1Y, 9.2 * unit, 4.4 * unit, 0.45);
      drawLilyPad(lp2X, lp2Y, 6.4 * unit, 3.0 * unit, 2.35);
      drawLilyPad(lp3X, lp3Y, 8.2 * unit, 3.8 * unit, 3.60);
      // Bông hoa nước hồng-trắng nhỏ nở xinh trên lá sen trái!
      ctx.save(); ctx.translate(lp1X + 1.5 * unit, lp1Y - 1.2 * unit);
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2 - 0.3;
        ctx.fillStyle = p % 2 === 0 ? "#FFF4F8" : "#FFBCD4";
        ctx.beginPath(); ctx.ellipse(Math.cos(a) * 2.6 * unit, Math.sin(a) * 1.6 * unit, 2.4 * unit, 1.3 * unit, a, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = "#FFD86B";
      ctx.beginPath(); ctx.arc(0, 0, 1.35 * unit, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // (5) 4 cánh hoa anh đào trôi trên mặt nước kèm vòng gợn sóng đồng tâm mảnh!
      [
        [puddleX - puddleRx * 0.22, puddleY + puddleRy * 0.22, 0.3],
        [puddleX + puddleRx * 0.12, puddleY - puddleRy * 0.24, -0.5],
        [puddleX + puddleRx * 0.38, puddleY + puddleRy * 0.08, 0.9],
        [puddleX - puddleRx * 0.38, puddleY + puddleRy * 0.48, -0.2],
      ].forEach(([px0, py0, rot], idx) => {
        ctx.strokeStyle = "rgba(255, 254, 248, 0.36)"; ctx.lineWidth = 0.65;
        ctx.beginPath(); ctx.ellipse(px0, py0 + 0.5, (6.5 + (idx % 2) * 3.0) * unit, (2.2 + (idx % 2) * 0.9) * unit, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = idx % 2 === 0 ? "#FFC8DC" : "#FFF2F6";
        ctx.beginPath(); ctx.ellipse(px0, py0, 2.6 * unit, 1.35 * unit, rot, 0, Math.PI * 2); ctx.fill();
      });
      ctx.restore();

      // (6) Sỏi cuội ven bờ, cỏ xanh, cỏ lau mảnh & 3 bông hoa cúc dại ôm quanh bờ hồ (khóa chặt hồ nước hòa vào thảm cỏ 100%!)
      drawPebbleStone(puddleX - puddleRx * 0.84, puddleY - puddleRy * 0.48, 5.0 * unit, 2.5 * unit, -0.22, "#B8B0A0", "#EAE4D6", "rgba(62,82,60,0.45)");
      drawPebbleStone(puddleX - puddleRx * 0.72, puddleY - puddleRy * 0.66, 3.2 * unit, 1.7 * unit, 0.15, "#A8A296", "#E2DCD0", "rgba(62,82,60,0.42)");
      drawPebbleStone(puddleX + puddleRx * 0.82, puddleY + puddleRy * 0.48, 4.5 * unit, 2.2 * unit, 0.18, "#ACA69A", "#E6E0D4", "rgba(62,82,60,0.45)");
      drawPebbleStone(puddleX + puddleRx * 0.68, puddleY + puddleRy * 0.74, 3.0 * unit, 1.5 * unit, -0.14, "#B8B0A0", "#ECE6D8", "rgba(62,82,60,0.42)");
      drawGrassTuft(puddleX - puddleRx * 0.94, puddleY + puddleRy * 0.38, 0.82 * unit, "#3E7A3C");
      drawGrassTuft(puddleX - puddleRx * 0.68, puddleY + puddleRy * 0.84, 0.68 * unit, "#4B8B42");
      drawGrassTuft(puddleX + puddleRx * 0.94, puddleY - puddleRy * 0.34, 0.78 * unit, "#4C8A44");
      drawGrassTuft(puddleX + puddleRx * 0.54, puddleY - puddleRy * 0.88, 0.64 * unit, "#5A9B4C");
      drawDaisy(puddleX - puddleRx * 0.88, puddleY + puddleRy * 0.22, 2.4 * unit, "#FFFDF6", "#F8C842");
      drawDaisy(puddleX + puddleRx * 0.88, puddleY - puddleRy * 0.46, 2.2 * unit, "#FFF6F8", "#F8C842");
      drawDaisy(puddleX + puddleRx * 0.92, puddleY + puddleRy * 0.28, 2.0 * unit, "#FFFDF6", "#F8C842");

      // 5B. THỀM ĐÁ ĂN VẶT BÊN TRÁI (`picnicX, picnicY`): BUTAMEN + ĐỒNG HỒ CÁT 3 PHÚT + YAKULT (4-PASS PATRONUS · TỶ LỆ GỌN!)
      ctx.save();
      ctx.translate(picnicX, picnicY);
      ctx.scale(picnicSc, picnicSc);

      // Phiến đá sông dẹt tự nhiên có Clipped Mineral Veins, Contact AO sâu & Caustic mép phải hướng ra nước!
      drawMeadowShadow3(0, 6.2, 41, 12.2, -10, "moss");
      ctx.save();
      ctx.beginPath(); ctx.ellipse(0, 4.4, 40.5, 13.0, -0.02, 0, Math.PI * 2);
      const stG = ctx.createLinearGradient(-38, -6, 38, 14);
      stG.addColorStop(0, "#D4C6B0"); stG.addColorStop(0.42, "#EFE4D0"); stG.addColorStop(0.84, "#FFFBF0"); stG.addColorStop(1, "#DDF2F8"); // Caustic bounce mép phải!
      ctx.fillStyle = stG; ctx.fill();
      ctx.clip();
      // Vân đá & khe nứt mảnh tự nhiên
      ctx.strokeStyle = "rgba(116, 102, 86, 0.24)"; ctx.lineWidth = 0.75;
      ctx.beginPath(); ctx.moveTo(-28, 2); ctx.quadraticCurveTo(-8, -2, 16, 5); ctx.moveTo(4, -5); ctx.quadraticCurveTo(18, 2, 32, 0); ctx.stroke();
      ctx.fillStyle = "rgba(92, 144, 76, 0.26)";
      ctx.beginPath(); ctx.ellipse(-30, 10, 10, 4, -0.2, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = lineStone; ctx.lineWidth = 1.0;
      ctx.beginPath(); ctx.ellipse(0, 4.4, 40.5, 13.0, -0.02, 0, Math.PI * 2); ctx.stroke();
      strokePatronusLightWrap(() => {
        ctx.beginPath(); ctx.ellipse(0, 4.4, 40.0, 12.5, -0.02, -0.95, 0.35);
      }, 2.0, 0.85, "rgba(220,248,255,0.28)", "rgba(255,254,244,0.78)");

      // 1. Ly Mì Butamen Vàng-Đỏ mập tròn (Tập 9 — 4-Pass: Bóng 3 lớp + Dải đỏ chú heo vẽ kỹ + Nắp giấy mở hé + Light Wrap!)
      ctx.save();
      ctx.translate(-16.5, 2.5);
      drawMeadowShadow3(0, 1.8, 11.2, 3.0, -7, "stone");
      const traceButamen = () => {
        ctx.beginPath();
        ctx.moveTo(-9.0, 0.6);
        ctx.bezierCurveTo(-10.2, -6.0, -11.4, -12.5, -11.8, -18.8);
        ctx.lineTo(11.8, -18.8);
        ctx.bezierCurveTo(11.4, -12.5, 10.2, -6.0, 9.0, 0.6);
        ctx.quadraticCurveTo(0, 3.0, -9.0, 0.6);
        ctx.closePath();
      };
      ctx.save();
      traceButamen();
      const btG = ctx.createLinearGradient(-11.5, -10, 11.5, -10);
      btG.addColorStop(0, "#D49B26"); btG.addColorStop(0.36, "#F8D24E"); btG.addColorStop(0.76, "#FFEC84"); btG.addColorStop(1, "#FFF8C4");
      ctx.fillStyle = btG; ctx.fill();
      ctx.clip();
      // Dải băng đỏ đậm-rực + sọc trắng trang trí & mặt chú heo hồng Butamen vẽ kỹ!
      const bandG = ctx.createLinearGradient(-11, -11, 11, -11);
      bandG.addColorStop(0, "#C4362C"); bandG.addColorStop(0.55, "#EC5648"); bandG.addColorStop(1, "#FF8070");
      ctx.fillStyle = bandG; ctx.fillRect(-12, -13.8, 24, 6.6);
      ctx.fillStyle = "rgba(255, 250, 232, 0.72)";
      ctx.fillRect(-12, -14.4, 24, 0.8); ctx.fillRect(-12, -7.2, 24, 0.8);
      // Mặt heo hồng (tai + mặt tròn + mũi bầu dục + 2 lỗ mũi + mắt!)
      ctx.fillStyle = "#FFC4D0"; ctx.strokeStyle = "rgba(156, 46, 54, 0.56)"; ctx.lineWidth = 0.65;
      ctx.beginPath(); ctx.ellipse(-3.8, -13.2, 1.8, 1.5, -0.4, 0, Math.PI * 2); ctx.ellipse(3.8, -13.2, 1.8, 1.5, 0.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(0, -10.4, 5.4, 4.1, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#FF96AA"; ctx.beginPath(); ctx.ellipse(0, -9.6, 2.3, 1.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#9C2C32";
      ctx.beginPath(); ctx.arc(-0.9, -9.6, 0.45, 0, Math.PI * 2); ctx.arc(0.9, -9.6, 0.45, 0, Math.PI * 2);
      ctx.arc(-2.4, -11.4, 0.6, 0, Math.PI * 2); ctx.arc(2.4, -11.4, 0.6, 0, Math.PI * 2); ctx.fill();
      // Bóng AO dưới vành nắp
      ctx.fillStyle = "rgba(116, 66, 22, 0.28)"; ctx.fillRect(-12, -18.8, 24, 2.4);
      ctx.restore();
      traceButamen(); ctx.strokeStyle = lineWarm; ctx.lineWidth = 1.0; ctx.stroke();
      // Nắp đậy trắng kem tròn có tai kéo mở nắp
      const lidG = ctx.createLinearGradient(-12, -18.8, 12, -18.8);
      lidG.addColorStop(0, "#EDE4D4"); lidG.addColorStop(0.6, "#FFFDF6"); lidG.addColorStop(1, "#FFFFFF");
      ctx.fillStyle = lidG; ctx.strokeStyle = lineWarm; ctx.lineWidth = 0.95;
      ctx.beginPath(); ctx.ellipse(0, -18.8, 12.2, 3.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(10.8, -18.4, 3.0, 1.5, 0.25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      strokePatronusLightWrap(() => {
        ctx.beginPath(); ctx.moveTo(11.4, -18.2); ctx.bezierCurveTo(11.0, -12, 9.8, -6, 8.8, 0.2);
      }, 2.0, 0.85, "rgba(255,248,200,0.32)", "rgba(255,254,242,0.90)");
      ctx.restore();

      // 2. Đồng Hồ Cát 3 Phút Canh Mì (Tập 9 — 4-Pass: Thủy tinh trong suốt 2 lớp + Dòng cát mảnh rơi + 3 trụ đồng mảnh!)
      ctx.save();
      ctx.translate(4.5, 3.5);
      drawMeadowShadow3(0, 1.4, 7.6, 2.4, -5.5, "stone");
      // 3 thanh trụ đồng giữ 2 đế gỗ (Internal Sculpting Detail!)
      ctx.strokeStyle = "#B88446"; ctx.lineWidth = 0.95;
      [-5.8, 5.8].forEach((tx) => { ctx.beginPath(); ctx.moveTo(tx, -20.5); ctx.lineTo(tx, 0); ctx.stroke(); });
      // Bầu thủy tinh thổi cong Bézier trong suốt xanh-trắng
      const traceGlassBulb = () => {
        ctx.beginPath();
        ctx.moveTo(-5.8, -19.8);
        ctx.bezierCurveTo(-6.2, -12.4, -1.3, -11.0, -1.3, -9.8);
        ctx.bezierCurveTo(-1.3, -8.6, -6.2, -7.2, -5.8, 0);
        ctx.lineTo(5.8, 0);
        ctx.bezierCurveTo(6.2, -7.2, 1.3, -8.6, 1.3, -9.8);
        ctx.bezierCurveTo(1.3, -11.0, 6.2, -12.4, 5.8, -19.8);
        ctx.closePath();
      };
      ctx.save();
      traceGlassBulb();
      const glG = ctx.createLinearGradient(-6, -10, 6, -10);
      glG.addColorStop(0, "rgba(168, 224, 250, 0.72)"); glG.addColorStop(0.5, "rgba(242, 252, 255, 0.56)"); glG.addColorStop(1, "rgba(255, 255, 255, 0.84)");
      ctx.fillStyle = glG; ctx.fill();
      ctx.clip();
      // Cát vàng mật ở bầu trên + sợi cát mảnh đang chảy + ụ cát bầu dưới!
      const sandG = ctx.createLinearGradient(-5, -16, 5, 0);
      sandG.addColorStop(0, "#DF9E32"); sandG.addColorStop(0.6, "#F8CA5C"); sandG.addColorStop(1, "#FFE89A");
      ctx.fillStyle = sandG;
      ctx.beginPath(); ctx.moveTo(-4.2, -15.6); ctx.quadraticCurveTo(0, -14.8, 4.2, -15.6); ctx.lineTo(0.4, -10.2); ctx.lineTo(-0.4, -10.2); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-5.2, -0.4); ctx.quadraticCurveTo(0, -7.6, 5.2, -0.4); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#F8CA5C"; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(0, -10.2); ctx.lineTo(0, -4.6); ctx.stroke();
      // Vệt phản quang kính cong mềm bên trong bầu thủy tinh
      ctx.strokeStyle = "rgba(255, 255, 255, 0.88)"; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(3.4, -18.2); ctx.quadraticCurveTo(4.0, -14.6, 1.4, -11.4); ctx.moveTo(2.4, -7.6); ctx.quadraticCurveTo(4.4, -5.0, 4.0, -1.6); ctx.stroke();
      ctx.restore();
      traceGlassBulb(); ctx.strokeStyle = lineCrystal; ctx.lineWidth = 0.95; ctx.stroke();
      // Đế gỗ tiện trên & dưới có ánh sáng cạnh
      const hgWoodG = ctx.createLinearGradient(-7.8, 0, 7.8, 0);
      hgWoodG.addColorStop(0, "#9A623C"); hgWoodG.addColorStop(0.55, "#CE9060"); hgWoodG.addColorStop(1, "#F2C696");
      ctx.fillStyle = hgWoodG; ctx.strokeStyle = lineWood; ctx.lineWidth = 0.9;
      traceSoftPlump(-7.6, -22.2, 15.2, 3.0, 0.16); ctx.fill(); ctx.stroke();
      traceSoftPlump(-7.6, -0.8, 15.2, 3.0, 0.16); ctx.fill(); ctx.stroke();
      ctx.restore();

      // 3. Chai Sữa Chua Yakult Eo Thắt Nắp Đỏ (Tập 7 — 4-Pass: Phom cong thắt eo + Viền giấy bạc nếp gấp + Specular!)
      ctx.save();
      ctx.translate(21.5, 2.2);
      drawMeadowShadow3(0, 1.4, 7.2, 2.3, -5, "stone");
      const traceYakult = () => {
        ctx.beginPath();
        ctx.moveTo(-5.8, 0.5);
        ctx.bezierCurveTo(-6.7, -4.4, -3.9, -9.0, -4.6, -13.2);
        ctx.bezierCurveTo(-5.5, -16.2, -5.0, -19.2, -4.0, -20.6);
        ctx.lineTo(4.0, -20.6);
        ctx.bezierCurveTo(5.0, -19.2, 5.5, -16.2, 4.6, -13.2);
        ctx.bezierCurveTo(3.9, -9.0, 6.7, -4.4, 5.8, 0.5);
        ctx.quadraticCurveTo(0, 2.3, -5.8, 0.5);
        ctx.closePath();
      };
      ctx.save();
      traceYakult();
      const yakG = ctx.createLinearGradient(-6.5, -10, 6.5, -10);
      yakG.addColorStop(0, "#DDD0BE"); yakG.addColorStop(0.42, "#FFFDF6"); yakG.addColorStop(0.80, "#FFF9E8"); yakG.addColorStop(1, "#FFFDF8");
      ctx.fillStyle = yakG; ctx.fill();
      ctx.clip();
      // Mức sữa chua màu kem đào nhẹ bên trong + băng chữ đỏ Yakult + vệt bóng nhựa dọc
      ctx.fillStyle = "rgba(246, 224, 186, 0.56)"; ctx.fillRect(-7, -15.5, 14, 18);
      const yBandG = ctx.createLinearGradient(-6, -8, 6, -8);
      yBandG.addColorStop(0, "#C43438"); yBandG.addColorStop(0.55, "#EA4E4E"); yBandG.addColorStop(1, "#FF7C76");
      ctx.fillStyle = yBandG; ctx.fillRect(-6, -8.8, 12, 4.4);
      ctx.strokeStyle = "rgba(255, 252, 246, 0.80)"; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(-3.2, -6.6); ctx.lineTo(3.2, -6.6); ctx.stroke();
      ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
      ctx.beginPath(); ctx.ellipse(2.4, -10.5, 1.1, 7.6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      traceYakult(); ctx.strokeStyle = lineDome; ctx.lineWidth = 0.95; ctx.stroke();

      // Nắp giấy bạc đỏ có nếp gấp viền & phản quang ánh nắng
      const foilG = ctx.createLinearGradient(-5, -22.5, 5, -20);
      foilG.addColorStop(0, "#C6282E"); foilG.addColorStop(0.55, "#F24A4A"); foilG.addColorStop(1, "#FF948E");
      ctx.fillStyle = foilG; ctx.strokeStyle = "rgba(148, 32, 36, 0.56)"; ctx.lineWidth = 0.9;
      traceSoftPlump(-4.8, -23.0, 9.6, 3.4, 0.20); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "rgba(255, 232, 226, 0.74)"; ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.moveTo(-2.4, -22.0); ctx.lineTo(2.6, -22.0); ctx.stroke();
      ctx.restore();
      ctx.restore();

      // 5C. GÓC PHẢI SÀN (`pierrotX, pierrotY`): TƯỢNG CLEAR COLOR PIERROT PHA LÊ CHUẨN HƯƠU PATRONUS (Tập 160) & HŨ MUCHAU-MA (TỶ LỆ GỌN!)
      ctx.save();
      ctx.translate(pierrotX, pierrotY);
      ctx.scale(pierrotSc, pierrotSc);

      // 1. TƯỢNG CLEAR COLOR PIERROT PHA LÊ TRONG SUỐT (SHOWPIECE CHUẨN KỸ THUẬT HƯƠU PATRONUS: BÓNG KHÚC XẠ CẦU VỒNG + MẶT CẮT PHA LÊ + VIỀN SÁNG 2 LỚP SCREEN!)
      ctx.save();
      ctx.translate(4.5, 0);

      // (a) Bóng đổ khúc xạ cầu vồng pha lê (Tinted Crystal Caustic Shadow đổ dài về trái-dưới!)
      drawMeadowShadow3(0, 2.0, 11.2, 3.4, -10, "moss");
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      const prismCaustic = ctx.createRadialGradient(-9.5, 2.2, 1, -8.5, 2.2, 13.5);
      prismCaustic.addColorStop(0, "rgba(182, 244, 255, 0.62)");
      prismCaustic.addColorStop(0.45, "rgba(255, 198, 232, 0.36)");
      prismCaustic.addColorStop(0.78, "rgba(255, 242, 174, 0.22)");
      prismCaustic.addColorStop(1, "rgba(255, 242, 174, 0)");
      ctx.fillStyle = prismCaustic;
      ctx.beginPath(); ctx.ellipse(-8.5, 2.2, 13.5, 4.2, -0.06, 0, Math.PI * 2); ctx.fill();

      // Hào quang pha lê nhẹ tỏa quanh tượng
      const prAura = ctx.createRadialGradient(0, -15, 2, 0, -15, 24);
      prAura.addColorStop(0, "rgba(232, 250, 255, 0.54)");
      prAura.addColorStop(0.48, "rgba(176, 224, 255, 0.24)");
      prAura.addColorStop(0.82, "rgba(255, 206, 232, 0.12)");
      prAura.addColorStop(1, "rgba(176, 224, 255, 0)");
      ctx.fillStyle = prAura; ctx.beginPath(); ctx.arc(0, -15, 24, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // Pass 1: Phom dáng Pierrot pha lê 100% đường cong Bézier (Áo choàng chóp rủ + Cổ bèo chú hề + Đầu cầu + Mũ chóp cong!)
      const tracePierrotBody = () => {
        ctx.beginPath();
        ctx.moveTo(-9.2, 1.2);
        ctx.bezierCurveTo(-10.8, -5.8, -7.2, -11.4, -3.2, -13.2);
        ctx.quadraticCurveTo(0, -14.2, 3.2, -13.2);
        ctx.bezierCurveTo(7.2, -11.4, 10.8, -5.8, 9.2, 1.2);
        ctx.quadraticCurveTo(0, 3.6, -9.2, 1.2);
        ctx.closePath();
      };
      const tracePierrotHat = () => {
        ctx.beginPath();
        ctx.moveTo(-5.6, -22.2);
        ctx.bezierCurveTo(-4.8, -28.0, 0.4, -32.8, 4.2, -33.2);
        ctx.bezierCurveTo(4.0, -28.6, 5.4, -25.2, 5.6, -22.2);
        ctx.quadraticCurveTo(0, -20.6, -5.6, -22.2);
        ctx.closePath();
      };

      // Pass 2 & 3: Tô khối bán trong suốt pha lê + Mặt cắt khúc xạ lục giác/kim cương bên trong clip()!
      const prBodyG = ctx.createLinearGradient(-10, -28, 10, 2);
      prBodyG.addColorStop(0, "rgba(242, 252, 255, 0.90)");
      prBodyG.addColorStop(0.35, "rgba(172, 230, 255, 0.72)");
      prBodyG.addColorStop(0.68, "rgba(255, 200, 230, 0.68)");
      prBodyG.addColorStop(1, "rgba(136, 202, 250, 0.80)");

      ctx.save();
      tracePierrotBody();
      ctx.fillStyle = prBodyG; ctx.fill();
      ctx.clip();
      // Mặt cắt khúc xạ pha lê & dải quang phổ hồng-lam bên trong thân tượng!
      ctx.fillStyle = "rgba(255, 255, 255, 0.46)";
      ctx.beginPath(); ctx.moveTo(-2, -13); ctx.lineTo(5.5, -6); ctx.lineTo(2.5, 2.5); ctx.lineTo(-4.5, -2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "rgba(255, 182, 224, 0.36)";
      ctx.beginPath(); ctx.moveTo(-9, 1); ctx.lineTo(-4.5, -9); ctx.lineTo(-1.5, 2.5); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.72)"; ctx.lineWidth = 0.75;
      ctx.beginPath(); ctx.moveTo(-1, -13); ctx.lineTo(3, 2.5); ctx.moveTo(-6, -4); ctx.lineTo(6.5, -6.5); ctx.stroke();
      ctx.restore();
      tracePierrotBody(); ctx.strokeStyle = lineCrystal; ctx.lineWidth = 0.95; ctx.stroke();

      // Cổ áo bèo chú hề pha lê gợn sóng 3 múi
      ctx.fillStyle = "rgba(232, 248, 255, 0.84)"; ctx.strokeStyle = lineCrystal; ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(-6.2, -12.6);
      ctx.quadraticCurveTo(-3.2, -10.2, 0, -12.0);
      ctx.quadraticCurveTo(3.2, -10.2, 6.2, -12.6);
      ctx.quadraticCurveTo(0, -14.8, -6.2, -12.6);
      ctx.closePath(); ctx.fill(); ctx.stroke();

      // Đầu cầu pha lê trong suốt + Mũ chóp chú hề cong + Quả bông đỉnh mũ
      const prHeadG = ctx.createRadialGradient(2.2, -20.2, 0.8, 0, -18.4, 6.8);
      prHeadG.addColorStop(0, "rgba(255, 255, 255, 0.96)");
      prHeadG.addColorStop(0.45, "rgba(198, 238, 255, 0.76)");
      prHeadG.addColorStop(0.82, "rgba(255, 206, 234, 0.72)");
      prHeadG.addColorStop(1, "rgba(132, 198, 246, 0.84)");
      ctx.fillStyle = prHeadG; ctx.strokeStyle = lineCrystal; ctx.lineWidth = 0.95;
      ctx.beginPath(); ctx.arc(0, -18.4, 6.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      tracePierrotHat(); ctx.fillStyle = prBodyG; ctx.fill(); ctx.stroke();
      ctx.fillStyle = "rgba(255, 254, 252, 0.94)";
      ctx.beginPath(); ctx.arc(4.4, -33.6, 1.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      // Pass 4: Viền sáng pha lê 2 lớp chuẩn Hươu Patronus (`screen` bloom + crisp rim) + sao 4 cánh lóe trên mũ!
      strokePatronusLightWrap(() => {
        tracePierrotBody();
        ctx.moveTo(6.4, -18.4); ctx.arc(0, -18.4, 6.4, -1.1, 0.6);
        tracePierrotHat();
      }, 2.8, 1.0, "rgba(176, 236, 255, 0.36)", "rgba(255, 255, 255, 0.94)");
      drawSparkle4(4.4, -33.6, 2.2, "#FFFFFF", "196,240,255", 0.92);
      ctx.restore();

      // 2. Hũ Sữa Chua Muchau-ma Yogurt (Tập 24 — 4-Pass: Phom cong sứ bóng + Sọc hồng dâu + Nắp gợn & Light Wrap!)
      ctx.save();
      ctx.translate(-15.5, 2.2);
      drawMeadowShadow3(0, 1.6, 9.6, 2.8, -6, "moss");
      const traceYogurt = () => {
        ctx.beginPath();
        ctx.moveTo(-7.2, 0.6);
        ctx.bezierCurveTo(-8.2, -5.0, -8.8, -10.5, -9.2, -15.8);
        ctx.lineTo(9.2, -15.8);
        ctx.bezierCurveTo(8.8, -10.5, 8.2, -5.0, 7.2, 0.6);
        ctx.quadraticCurveTo(0, 2.8, -7.2, 0.6);
        ctx.closePath();
      };
      ctx.save();
      traceYogurt();
      const ygG = ctx.createLinearGradient(-9, -8, 9, -8);
      ygG.addColorStop(0, "#D8DFE8"); ygG.addColorStop(0.44, "#FFFDF9"); ygG.addColorStop(0.84, "#FFF7E6"); ygG.addColorStop(1, "#FFFFFF");
      ctx.fillStyle = ygG; ctx.fill();
      ctx.clip();
      // Dải sóng hồng dâu đặc trưng hũ Muchau-ma + bóng gầm nắp + vệt bóng sứ dọc
      ctx.fillStyle = "rgba(244, 148, 174, 0.56)";
      ctx.beginPath();
      ctx.moveTo(-10, -10.2); ctx.quadraticCurveTo(-4, -8.4, 0, -10.2); ctx.quadraticCurveTo(4, -11.8, 10, -10.0);
      ctx.lineTo(10, -5.2); ctx.lineTo(-10, -5.2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "rgba(148, 92, 114, 0.24)"; ctx.fillRect(-10, -15.8, 20, 2.4);
      ctx.fillStyle = "rgba(255, 255, 255, 0.72)"; ctx.beginPath(); ctx.ellipse(3.6, -7.5, 1.3, 6.2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      traceYogurt(); ctx.strokeStyle = lineDome; ctx.lineWidth = 0.95; ctx.stroke();

      const yLidG = ctx.createLinearGradient(-9.6, -15.8, 9.6, -15.8);
      yLidG.addColorStop(0, "#DE809A"); yLidG.addColorStop(0.55, "#F8AEC2"); yLidG.addColorStop(1, "#FFDCE6");
      ctx.fillStyle = yLidG; ctx.strokeStyle = linePink; ctx.lineWidth = 0.95;
      ctx.beginPath(); ctx.ellipse(0, -15.8, 9.8, 3.1, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      strokePatronusLightWrap(() => {
        ctx.beginPath(); ctx.moveTo(8.8, -15.2); ctx.bezierCurveTo(8.4, -10, 7.8, -5, 7.0, 0.2);
      }, 2.0, 0.85, "rgba(255,244,224,0.28)", "rgba(255,254,248,0.88)");
      ctx.restore();
      ctx.restore();

      // Vài bụi cỏ & hoa cúc tự nhiên rải bất đối xứng quanh bờ
      [
        [w * 0.11, fy + fh * 0.24, 0.96],
        [w * 0.30, fy + fh * 0.82, 1.04],
        [w * 0.74, fy + fh * 0.26, 0.94],
        [w * 0.92, fy + fh * 0.78, 1.06],
      ].forEach(([gx, gy, gsc]) => drawGrassTuft(gx, gy, gsc * unit, "#4E8E3C"));
      drawDaisy(w * 0.08, fy + fh * 0.64, 3.1 * unit, "#FFFDF8", "#F8CB48");
      drawDaisy(w * 0.78, fy + fh * 0.76, 3.2 * unit, "#FFF2F6", "#F8CB48");
      drawDaisy(w * 0.93, fy + fh * 0.32, 2.7 * unit, "#FFFDF8", "#F8CB48");

      // =====================================================================
      // LỚP 6: CHÙM TIA NẮNG BAN MAI VOLUMETRIC FEATHER 4 CẠNH + VÂN GIẤY MÀU NƯỚC 128×128
      // =====================================================================
      drawCkCoordinatedLight({
        sunX, sunY,
        coreRgb: "255,253,234", haloRgb: "255,232,196", beamRgb: "255,248,218",
        beamAlpha: 0.24, rays: [-0.46, -0.22, -0.02], topGlowAlpha: 0.20,
      });

      if (typeof releaseCanvas === "function") releaseCanvas(cTex.tile);
      applyCkWatercolorGrain(0x43484999, 0.042, [4, 2, -2]);
    }

    // Vignette chiều sâu dịu quanh rìa tủ kính (ĐÃ BỎ ĐƯỜNG CẮT CỨNG `fy - 0.5` ĐỂ NỀN & SÀN LIỀN MẠCH 100%!)
    const vigG = ctx.createRadialGradient(cx, h * 0.48, Math.min(w, h) * 0.36, cx, h * 0.50, Math.max(w, h) * 0.76);
    vigG.addColorStop(0, "rgba(0,0,0,0)");
    vigG.addColorStop(1, isCkDark ? "rgba(4,10,24,0.40)" : "rgba(74,54,44,0.12)");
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
/* tusach-cabinet-scenes-v193 */
