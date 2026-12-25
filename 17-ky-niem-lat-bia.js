/* =====================================================================
   FILE: 17-ky-niem-lat-bia.js
   NỘI DUNG: Kỷ niệm Tủ sách & Lật bìa 3D
   (Tách từ memories.js — thứ tự nạp trong index.html quan trọng, đừng đảo)
   ===================================================================== */
"use strict";

/* ===== memories-and-flip.js (Kỷ Niệm Tủ Sách & Lật Bìa 3D chống nháy) ===== */

/* ============================================================
   1. KỶ NIỆM TỦ SÁCH (MEMORY REEL STORY — KIỂU SPOTIFY WRAPPED / PHOTOS MEMORIES)
   ============================================================ */
function getRecapSeasonInfo() {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth() + 1;
  const d = now.getDate();
  const daysInMonth = new Date(y, m, 0).getDate();
  const isEndOfMonth = d >= daysInMonth - 4;
  const isEndOfYear = m === 12 && d >= 15;
  return {
    year: y,
    month: m,
    ymKey: `${y}-${String(m).padStart(2, "0")}`,
    yearKey: String(y),
    isEndOfMonth,
    isEndOfYear,
  };
}
function updateTimelapseBtnLabel() {
  const btn = document.getElementById("openTimelapseBtn");
  if (!btn) return;
  const info = getRecapSeasonInfo();
  if (info.isEndOfYear) {
    btn.textContent = `✦ Tổng kết năm ${info.year}`;
  } else if (info.isEndOfMonth) {
    btn.textContent = `✦ Tổng kết T${info.month}`;
  } else {
    btn.textContent = "✦ Kỷ niệm tủ";
  }
}
async function openTimelapseModal(initialMode = null) {
  if (typeof ensureCabMemStyles === "function") ensureCabMemStyles();
  if (!state.series.length) {
    showToast("Tủ sách chưa có bộ nào để xem kỷ niệm!");
    return;
  }
  const modalTok = claimModalOpenToken();

  // Nạp nhanh ảnh bìa & ảnh tiêu biểu từ IndexedDB trước khi dựng slide Kỷ niệm
  const memPreloadRefs = new Set();
  (state.series || []).forEach((s) => {
    if (s.cover) memPreloadRefs.add(s.cover);
    (s.sections || []).forEach((sec) => {
      if (sec.image) memPreloadRefs.add(sec.image);
      const vs = sec.volumes || [];
      if (vs[0]?.image) memPreloadRefs.add(vs[0].image);
      if (vs.length > 1 && vs[vs.length - 1]?.image) memPreloadRefs.add(vs[vs.length - 1].image);
      for (let i = 0; i < vs.length && memPreloadRefs.size < 160; i++) {
        if (vs[i].image && (!vs[i].isLegacy || isSpecialSection(sec))) {
          memPreloadRefs.add(vs[i].image);
        }
      }
    });
  });
  (state.giftGroups || []).forEach((g) => {
    if (g.cover) memPreloadRefs.add(g.cover);
    for (const it of g.gifts || []) {
      if (it.image && memPreloadRefs.size < 200) memPreloadRefs.add(it.image);
    }
  });
  await ensureImgKeysLoaded(memPreloadRefs);
  if (!isModalOpenTokenCurrent(modalTok)) return;

  const season = getRecapSeasonInfo();
  let activeMode = initialMode || (season.isEndOfYear ? "year" : season.isEndOfMonth ? "month" : "all");

  const fmtDateVN = (iso) => {
    if (!iso || !/^\d{4}-\d{2}-\d{2}/.test(iso)) return "—";
    const [y, m, d] = iso.slice(0, 10).split("-");
    return `${d}/${m}/${y}`;
  };

  const fmtMonthVN = (ym) => {
    const [y, m] = ym.split("-");
    return `Tháng ${Number(m)}/${y}`;
  };

  const formatVolNumsShort = (volsList) => {
    const nums = volsList
      .map((v) => Number(v.number))
      .filter((n) => Number.isFinite(n))
      .sort((a, b) => a - b);
    if (!nums.length) return `${volsList.length} cuốn`;
    if (nums.length === 1) return `Tập ${nums[0]}`;
    if (nums.length <= 4) return `Tập ${nums.join(", ")}`;
    return `Tập ${nums[0]}–${nums[nums.length - 1]}`;
  };

  // Tập/quà đánh dấu "Mua từ trước" (isLegacy) KHÔNG bao giờ bị tính vào Kỷ niệm Tháng / Năm / Hành trình!
  const isInMemoryTimeline = (v) => Boolean(v && !v.isLegacy);

  const allVols = [];
  const pubVols = {};
  const monthKeysSet = new Set([season.ymKey]);
  const yearKeysSet = new Set([season.yearKey]);
  let topSeries = null;
  let topSeriesCount = -1;
  let topSeriesSpent = 0;
  let totalSpentAll = 0;
  let totalCoverAll = 0;
  let saleCoverAll = 0;
  let salePaidAll = 0;

  state.series.forEach((s) => {
    const vols = getAllSeriesVolumes(s);
    const sSpent = vols.reduce((a, x) => a + (Number(x.paidPrice) || 0), 0);
    if (vols.length > topSeriesCount || (vols.length === topSeriesCount && sSpent > topSeriesSpent)) {
      topSeriesCount = vols.length;
      topSeries = s;
      topSeriesSpent = sSpent;
    }
    const pub = s.publisher || "Khác";
    pubVols[pub] = (pubVols[pub] || 0) + vols.length;
    (s.sections || []).forEach((sec) => {
      (sec.volumes || []).forEach((v) => {
        const vp = Number(v.paidPrice) || 0;
        const vc = Number(v.coverPrice) || 0;
        totalSpentAll += vp;
        totalCoverAll += vc;
        if (vc > 0 && vp > 0) {
          saleCoverAll += vc;
          salePaidAll += vp;
        }
        const dStr = v.date && /^\d{4}-\d{2}-\d{2}/.test(v.date) ? v.date.slice(0, 10) : (s.createdAt || todayISO());
        const inMem = isInMemoryTimeline(v);
        if (inMem && /^\d{4}-\d{2}/.test(dStr)) {
          monthKeysSet.add(dStr.slice(0, 7));
          yearKeysSet.add(dStr.slice(0, 4));
        }
        allVols.push({
          series: s,
          section: sec,
          vol: v,
          date: dStr,
          dateCustom: Boolean(v.dateCustom),
          memoryTag: (v.memoryTag || "").trim(),
          inMemory: inMem,
          isLegacy: Boolean(v.isLegacy),
          specialLbl: getSpecialBadgeLabel(sec, v),
        });
      });
    });
  });

  const allGifts = [];
  let totalGiftSpentAll = 0;
  let totalGiftOwnedQty = 0;
  let topGiftGroup = null;
  let topGiftGroupQty = 0;
  (state.giftGroups || []).forEach((g) => {
    const st = getGroupGiftStats(g);
    if (st.qty > topGiftGroupQty) {
      topGiftGroupQty = st.qty;
      topGiftGroup = g;
    }
    (g.gifts || []).forEach((it) => {
      const q = Math.max(1, Number(it.quantity) || 1);
      totalGiftSpentAll += Math.max(0, Number(it.price) || 0);
      if (it.status === "Đã có") totalGiftOwnedQty += q;
      const dStr = it.date && /^\d{4}-\d{2}-\d{2}/.test(it.date) ? it.date.slice(0, 10) : (g.createdAt || todayISO());
      const inMem = Boolean(!it.isLegacy);
      if (inMem && /^\d{4}-\d{2}/.test(dStr)) {
        monthKeysSet.add(dStr.slice(0, 7));
        yearKeysSet.add(dStr.slice(0, 4));
      }
      allGifts.push({ group: g, gift: it, date: dStr, inMemory: inMem, isLegacy: Boolean(it.isLegacy) });
    });
  });

  const availMonths = [...monthKeysSet].sort((a, b) => b.localeCompare(a));
  const availYears = [...yearKeysSet].sort((a, b) => b.localeCompare(a));
  let selectedMonth = availMonths[0] || season.ymKey;
  let selectedYear = availYears[0] || season.yearKey;

  // Gom các tập theo từng ngày mua thực tế (để tìm Đợt mua khủng nhất & dựng Dòng thời gian Hành trình)
  const groupHaulsByDate = (entriesList) => {
    const byDay = new Map();
    entriesList.forEach((x) => {
      if (!byDay.has(x.date)) {
        byDay.set(x.date, { date: x.date, items: [], spent: 0, cover: 0, tags: new Set(), seriesMap: new Map() });
      }
      const d = byDay.get(x.date);
      d.items.push(x);
      d.spent += Number(x.vol.paidPrice) || 0;
      d.cover += Number(x.vol.coverPrice) || 0;
      if (x.memoryTag) d.tags.add(x.memoryTag);
      const sid = x.series.id;
      if (!d.seriesMap.has(sid)) d.seriesMap.set(sid, { series: x.series, vols: [], spent: 0 });
      const sr = d.seriesMap.get(sid);
      sr.vols.push(x.vol);
      sr.spent += Number(x.vol.paidPrice) || 0;
    });
    return [...byDay.values()];
  };

  const getHaulCovers = (haul, maxCount = 3) => {
    const out = [];
    const seen = new Set();
    const ranked = [...haul.seriesMap.values()].sort((a, b) => b.vols.length - a.vols.length || b.spent - a.spent);
    ranked.forEach((r) => {
      const src = resolveImg(r.vols[0]?.image) || resolveImg(r.series.cover);
      if (src && !seen.has(src) && out.length < maxCount) {
        seen.add(src);
        out.push(src);
      }
    });
    if (out.length < maxCount) {
      haul.items.forEach((x) => {
        const src = resolveImg(x.vol.image) || resolveImg(x.series.cover);
        if (src && !seen.has(src) && out.length < maxCount) {
          seen.add(src);
          out.push(src);
        }
      });
    }
    return out;
  };

  const buildAllSlides = () => {
    const datedVols = allVols.filter((x) => x.inMemory);
    const hasDated = datedVols.length > 0;
    const sorted = [...datedVols].sort((a, b) => a.date.localeCompare(b.date));
    const firstEntry = sorted[0] || null;
    const latestEntry = sorted[sorted.length - 1] || null;

    const phys =
      typeof computePhysicalStats === "function"
        ? computePhysicalStats()
        : { totalVols: allVols.length, lengthText: "0 m", weightText: "0 kg", fullSeriesCount: 0, totalGiftQty: 0 };

    const sortedPubs = Object.entries(pubVols).sort((a, b) => b[1] - a[1]);
    const favPub = sortedPubs[0] ? sortedPubs[0][0] : "Khác";
    const favPubCnt = sortedPubs[0] ? sortedPubs[0][1] : 0;
    const favPubPct = allVols.length ? Math.round((favPubCnt / allVols.length) * 100) : 0;

    const recentCovers = state.series
      .filter((s) => resolveImg(s.cover))
      .slice(0, 3)
      .map((s) => ({ title: s.title, src: resolveImg(s.cover) }));

    const favPubCovers = state.series
      .filter((s) => s.publisher === favPub && resolveImg(s.cover))
      .slice(0, 3)
      .map((s) => ({ title: s.title, src: resolveImg(s.cover) }));

    const firstCover = firstEntry ? (resolveImg(firstEntry.vol?.image) || resolveImg(firstEntry.series?.cover)) : "";
    const topCover = resolveImg(topSeries?.cover);

    const startMs = firstEntry ? Date.parse(firstEntry.date) : NaN;
    const daysCollecting = Number.isFinite(startMs)
      ? Math.max(1, Math.floor((Date.now() - startMs) / 86400000) + 1)
      : 0;

    const slides = [
      // 1. Tổng quan toàn tủ
      {
        rgb: "214, 138, 72",
        eyebrow: "KỶ NIỆM TỦ SÁCH",
        title: `${phys.totalVols} cuốn truyện & sách đã về chung một nhà`,
        sub: hasDated
          ? `Hành trình ghi nhận từ ${fmtDateVN(firstEntry.date)} (${daysCollecting} ngày gắn bó) — đủ xếp dài ${phys.lengthText} và nặng ${phys.weightText} giấy.`
          : `Bộ sưu tập gồm ${state.series.length} đầu sách — đủ xếp dài ${phys.lengthText} và nặng ${phys.weightText} giấy.`,
        mediaHtml: recentCovers.length
          ? `<div class="mem-collage">${recentCovers
              .map((c) => `<div class="mem-collage-item"><img src="${esc(c.src)}" alt="" /></div>`)
              .join("")}</div>`
          : "",
        pills: [`${state.series.length} đầu sách`, `${phys.fullSeriesCount} bộ đã FULL`, `${phys.totalGiftQty} món quà`],
      },
    ];

    // 2. Cuốn đầu tiên mở màn hành trình (chỉ hiện nếu có cuốn không phải Mua từ trước)
    if (firstEntry) {
      slides.push({
        rgb: "110, 168, 218",
        eyebrow: "KHỞI ĐẦU HÀNH TRÌNH",
        title: firstEntry.series?.title || "Cuốn đầu tiên",
        sub: `Mốc đầu tiên ghi nhận ngày ${fmtDateVN(firstEntry.date)}${firstEntry.vol ? ` (${firstEntry.vol.title || `Tập ${firstEntry.vol.number}`})` : ""}${firstEntry.memoryTag ? ` · "${firstEntry.memoryTag}"` : ""}. Mọi tủ sách lớn đều bắt đầu từ cuốn đầu tiên này.`,
        mediaHtml: firstCover
          ? `<div class="mem-polaroid"><img src="${esc(firstCover)}" alt="" /><div class="mem-polaroid-cap mono">${esc(fmtDateVN(firstEntry.date))}</div></div>`
          : "",
        pills: [fmtDateVN(firstEntry.date), firstEntry.series?.publisher || "Tủ Sách", firstEntry.series?.category || getBookCategories()[0]],
      });
    }

    // 3. Đợt rước khủng nhất trong 1 ngày (chỉ tính các cuốn có ngày mua thực, không tính Mua từ trước)
    const allHauls = hasDated ? groupHaulsByDate(datedVols).sort((a, b) => b.items.length - a.items.length || b.spent - a.spent) : [];
    const bigHaul = allHauls[0];
    if (bigHaul && bigHaul.items.length >= 2) {
      const hSeries = [...bigHaul.seriesMap.values()].sort((a, b) => b.vols.length - a.vols.length);
      const hCovers = getHaulCovers(bigHaul, 3);
      const tagStr = [...bigHaul.tags][0] || "";
      const mainLine =
        hSeries.length === 1
          ? `Rước liền ${bigHaul.items.length} tập ${hSeries[0].series.title} (${formatVolNumsShort(hSeries[0].vols)})`
          : `Đợt rước ${bigHaul.items.length} cuốn từ ${hSeries.length} đầu sách`;
      slides.push({
        rgb: "226, 130, 88",
        eyebrow: tagStr ? `KỶ LỤC 1 NGÀY · ${tagStr.toUpperCase()}` : "NGÀY RƯỚC KHỦNG NHẤT",
        title: `${fmtDateVN(bigHaul.date)} — ${bigHaul.items.length} cuốn về tủ`,
        sub: `${mainLine} · Tổng thực chi ${fmtMoney(bigHaul.spent)}${hSeries.length > 1 ? ` (dẫn đầu là ${hSeries[0].series.title} +${hSeries[0].vols.length})` : ""}.`,
        mediaHtml:
          hCovers.length >= 2
            ? `<div class="mem-collage">${hCovers.map((u) => `<div class="mem-collage-item"><img src="${esc(u)}" alt="" /></div>`).join("")}</div>`
            : hCovers.length === 1
            ? `<div class="mem-polaroid" style="transform:rotate(-2deg);"><img src="${esc(hCovers[0])}" alt="" /><div class="mem-polaroid-cap mono">+${bigHaul.items.length} cuốn</div></div>`
            : "",
        pills: [fmtDateVN(bigHaul.date), `+${bigHaul.items.length} cuốn`, fmtMoney(bigHaul.spent)],
      });
    }

    // 4. Bộ tâm huyết nhất
    slides.push({
      rgb: "224, 112, 92",
      eyebrow: "BỘ TÂM HUYẾT NHẤT",
      title: topSeries?.title || "Bộ nhiều tập nhất",
      sub: `Bạn đã gắn bó tới ${topSeriesCount} tập cho bộ này (${fmtMoney(topSeriesSpent)}) — chiếm vị trí trang trọng nhất trên kệ.`,
      mediaHtml: topCover
        ? `<div class="mem-polaroid" style="transform:rotate(2.2deg);"><img src="${esc(topCover)}" alt="" /><div class="mem-polaroid-cap mono">${topSeriesCount} tập</div></div>`
        : "",
      pills: [`${topSeriesCount} tập`, fmtMoney(topSeriesSpent), topSeries?.publisher || ""].filter(Boolean),
    });

    // 5. Danh sách bộ đã FULL
    const fullSeriesList = state.series.filter((s) => isSeriesFull(s));
    if (fullSeriesList.length) {
      const fullCovers = fullSeriesList.map((s) => resolveImg(s.cover)).filter(Boolean).slice(0, 3);
      const fullPct = Math.round((fullSeriesList.length / Math.max(1, state.series.length)) * 100);
      slides.push({
        rgb: "95, 179, 156",
        eyebrow: "THÀNH TỰU LẤP ĐẦY KỆ",
        title: `${fullSeriesList.length} bộ đã sưu tầm FULL trọn vẹn`,
        sub: `Chiếm ${fullPct}% tổng số đầu sách trong tủ — cảm giác gáy xếp đủ không thiếu tập nào luôn là đỉnh cao nhất!`,
        mediaHtml: fullCovers.length
          ? `<div class="mem-collage">${fullCovers.map((u) => `<div class="mem-collage-item"><img src="${esc(u)}" alt="" /></div>`).join("")}</div>`
          : "",
        pills: fullSeriesList.slice(0, 3).map((s) => `✓ ${s.title.slice(0, 18)}`),
      });
    }

    // 6. Kho báu Bản Đặc Biệt / Limited / Boxset
    const specialVols = allVols.filter((x) => Boolean(x.specialLbl));
    if (specialVols.length) {
      const spSpent = specialVols.reduce((a, x) => a + (Number(x.vol.paidPrice) || 0), 0);
      const spCovers = [];
      const seenSp = new Set();
      specialVols.forEach((x) => {
        const src = resolveImg(x.vol.image) || resolveImg(x.section.image) || resolveImg(x.series.cover);
        if (src && !seenSp.has(src) && spCovers.length < 3) {
          seenSp.add(src);
          spCovers.push(src);
        }
      });
      const boxCnt = specialVols.filter((x) => x.specialLbl === "BOXSET").length;
      const limCnt = specialVols.length - boxCnt;
      slides.push({
        rgb: "218, 178, 86",
        eyebrow: "KHO BÁU BẢN ĐẶC BIỆT",
        title: `${specialVols.length} cuốn Limited & Boxset sáng giá`,
        sub: `Những ấn bản hiếm và hộp cứng giá trị nhất tủ sách với tổng đầu tư ${fmtMoney(spSpent)}.`,
        mediaHtml:
          spCovers.length >= 2
            ? `<div class="mem-collage">${spCovers.map((u) => `<div class="mem-collage-item"><img src="${esc(u)}" alt="" /></div>`).join("")}</div>`
            : spCovers.length === 1
            ? `<div class="mem-polaroid" style="transform:rotate(1.8deg);"><img src="${esc(spCovers[0])}" alt="" /><div class="mem-polaroid-cap mono">LIMITED</div></div>`
            : "",
        pills: [
          limCnt ? `${limCnt} bản Limited` : "",
          boxCnt ? `${boxCnt} cuốn Boxset` : "",
          fmtMoney(spSpent),
        ].filter(Boolean),
      });
    }

    // 7. Bậc thầy săn Sale (khớp 100% logic Tab Chi tiêu: chỉ tính tập có đủ cả giá bìa & thực chi > 0)
    const totalSavedAll = saleCoverAll - salePaidAll;
    if (saleCoverAll > 0 && totalSavedAll > 0) {
      const avgDisc = ((totalSavedAll / saleCoverAll) * 100).toFixed(1).replace(/\.0$/, "");
      const avgVolPrice = allVols.length ? Math.max(15000, Math.round(totalSpentAll / allVols.length)) : 30000;
      const freeEq = Math.max(1, Math.round(totalSavedAll / avgVolPrice));
      slides.push({
        rgb: "82, 176, 134",
        eyebrow: "BẬC THẦY SĂN SALE",
        title: `Tiết kiệm tới ${fmtMoney(totalSavedAll)} so với giá bìa`,
        sub: `Mức chiết khấu trung bình toàn tủ đạt ${avgDisc}% — số tiền lời đủ rước miễn phí thêm khoảng ${freeEq} cuốn truyện mới!`,
        mediaHtml: "",
        pills: [`-${avgDisc}% trung bình`, `Lời ${fmtMoney(totalSavedAll)}`, `≈ ${freeEq} cuốn free`],
      });
    }

    // 8. Nhà xuất bản ruột
    slides.push({
      rgb: "95, 179, 156",
      eyebrow: "NHÀ XUẤT BẢN RUỘT",
      title: `Tín đồ ${favPub}`,
      sub: `${favPub} chiếm ${favPubPct}% toàn bộ tủ sách của bạn với ${favPubCnt} tập đã sưu tầm.`,
      mediaHtml: favPubCovers.length
        ? `<div class="mem-collage">${favPubCovers
            .map((c) => `<div class="mem-collage-item"><img src="${esc(c.src)}" alt="" /></div>`)
            .join("")}</div>`
        : "",
      pills: sortedPubs.slice(0, 3).map(([p, c]) => `${p}: ${c} tập`),
    });

    // 9. Góc Quà tặng & Đồ sưu tầm (nếu có)
    if (phys.totalGiftQty > 0) {
      const giftCovers = [];
      const seenG = new Set();
      allGifts.forEach((x) => {
        const src = resolveImg(x.gift.image) || resolveImg(x.group.cover);
        if (src && !seenG.has(src) && giftCovers.length < 3) {
          seenG.add(src);
          giftCovers.push(src);
        }
      });
      slides.push({
        rgb: "184, 134, 214",
        eyebrow: "TỦ KÍNH QUÀ & MERCH",
        title: `${phys.totalGiftQty} món quà & đồ sưu tầm đồng hành`,
        sub: `Gồm ${totalGiftOwnedQty} món đã trưng bày${topGiftGroup ? ` · Bộ nhiều quà nhất là ${topGiftGroup.title} (${topGiftGroupQty} món)` : ""}${totalGiftSpentAll > 0 ? ` · Chi riêng cho quà ${fmtMoney(totalGiftSpentAll)}` : ""}.`,
        mediaHtml:
          giftCovers.length >= 2
            ? `<div class="mem-collage">${giftCovers.map((u) => `<div class="mem-collage-item"><img src="${esc(u)}" alt="" /></div>`).join("")}</div>`
            : giftCovers.length === 1
            ? `<div class="mem-polaroid" style="transform:rotate(-2deg);"><img src="${esc(giftCovers[0])}" alt="" /><div class="mem-polaroid-cap mono">${phys.totalGiftQty} món</div></div>`
            : "",
        pills: [`${phys.totalGiftQty} món quà`, `${totalGiftOwnedQty} đã có`, `${(state.giftGroups || []).length} bộ có quà`],
      });
    }

    // 9B. Hành Trình Đọc Sách & Bộ Yêu Thích
    const readVols = allVols.filter((x) => Boolean(x.vol?.isRead));
    const readCount = readVols.length;
    const readPct = allVols.length ? Math.round((readCount / allVols.length) * 100) : 0;
    const favRatedSeries = [...state.series]
      .filter((s) => Boolean(s.favorite) || (Number(s.rating) || 0) > 0)
      .sort((a, b) => (Number(b.rating) || 0) - (Number(a.rating) || 0) || (b.favorite ? 1 : 0) - (a.favorite ? 1 : 0) || getAllSeriesVolumes(b).length - getAllSeriesVolumes(a).length);
    if (readCount > 0 || favRatedSeries.length > 0) {
      const favOnlyCount = state.series.filter((s) => Boolean(s.favorite)).length;
      const topRatedS = favRatedSeries.find((s) => (Number(s.rating) || 0) > 0) || favRatedSeries[0] || null;
      const rCovers = [];
      const seenR = new Set();
      favRatedSeries.forEach((s) => {
        const src = resolveImg(s.cover);
        if (src && !seenR.has(src) && rCovers.length < 3) {
          seenR.add(src);
          rCovers.push(src);
        }
      });
      if (rCovers.length < 3) {
        readVols.forEach((x) => {
          const src = resolveImg(x.vol.image) || resolveImg(x.series.cover);
          if (src && !seenR.has(src) && rCovers.length < 3) {
            seenR.add(src);
            rCovers.push(src);
          }
        });
      }
      const favHighlights = favRatedSeries
        .slice(0, 3)
        .map((s) => `${s.title}${Number(s.rating) > 0 ? ` (${Number(s.rating)}★)` : s.favorite ? " (♥)" : ""}`)
        .join(", ");
      const rTitle =
        readCount > 0 && favRatedSeries.length > 0
          ? `Đã đọc ${readCount}/${allVols.length} cuốn · ${favRatedSeries.length} bộ yêu thích`
          : readCount > 0
          ? `Đã đọc trọn ${readCount} cuốn trên kệ (${readPct}%)`
          : `${favRatedSeries.length} bộ truyện & sách yêu thích nhất`;
      const rSub = `${readCount > 0 ? `Hoàn thành ${readPct}% tủ sách (${readCount}/${allVols.length} cuốn đã đọc). ` : ""}${
        favRatedSeries.length ? `Nổi bật nhất: ${favHighlights}.` : "Mỗi trang sách đã lật đều để lại một dấu ấn riêng."
      }`;
      slides.push({
        rgb: "218, 152, 86",
        eyebrow: "HÀNH TRÌNH ĐỌC SÁCH & BỘ YÊU THÍCH",
        title: rTitle,
        sub: rSub,
        mediaHtml:
          rCovers.length >= 2
            ? `<div class="mem-collage">${rCovers.map((u) => `<div class="mem-collage-item"><img src="${esc(u)}" alt="" /></div>`).join("")}</div>`
            : rCovers.length === 1
            ? `<div class="mem-polaroid" style="transform:rotate(-1.8deg);"><img src="${esc(rCovers[0])}" alt="" /><div class="mem-polaroid-cap mono">${readCount > 0 ? `${readCount} cuốn đã đọc` : "Yêu thích"}</div></div>`
            : "",
        pills: [
          readCount > 0 ? `✓ Đã đọc ${readCount} cuốn (${readPct}%)` : "",
          favOnlyCount > 0 ? `♥ ${favOnlyCount} bộ yêu thích` : "",
          topRatedS && Number(topRatedS.rating) > 0 ? `★ ${topRatedS.title.slice(0, 16)} (${Number(topRatedS.rating)}★)` : "",
        ].filter(Boolean),
      });
    }

    // 10. Chốt sổ & Tiếp tục viết tiếp
    const activeDaysCount = new Set(datedVols.map((x) => x.date)).size;
    const latestCover = latestEntry
      ? (resolveImg(latestEntry.vol?.image) || resolveImg(latestEntry.series?.cover))
      : (recentCovers[0]?.src || "");
    slides.push({
      rgb: "212, 170, 98",
      eyebrow: "TIẾP TỤC VIẾT TIẾP",
      title: latestEntry ? `Mới nhất: ${latestEntry.series?.title || "Tủ Sách"}` : `Tổng giá trị ${fmtMoney(totalSpentAll + totalGiftSpentAll)}`,
      sub: latestEntry
        ? `Ghi nhận gần nhất ngày ${fmtDateVN(latestEntry.date)} qua ${activeDaysCount} ngày đi săn · Tổng giá trị sưu tầm ${fmtMoney(totalSpentAll + totalGiftSpentAll)}.`
        : `Tủ hiện có ${phys.totalVols} cuốn và ${phys.totalGiftQty} món quà. Những cuốn mua mới sắp tới sẽ tự động lên dòng thời gian kỷ niệm!`,
      mediaHtml: latestCover
        ? `<div class="mem-polaroid"><img src="${esc(latestCover)}" alt="" /><div class="mem-polaroid-cap mono">${esc(latestEntry ? fmtDateVN(latestEntry.date) : `${phys.totalVols} cuốn`)}</div></div>`
        : "",
      pills: latestEntry
        ? [fmtMoney(totalSpentAll + totalGiftSpentAll), `${phys.lengthText} kệ`, `${activeDaysCount} mốc ngày`]
        : [fmtMoney(totalSpentAll + totalGiftSpentAll), `${phys.lengthText} kệ`, `${state.series.length} bộ`],
    });

    return slides;
  };

  // CHẾ ĐỘ MỚI: HÀNH TRÌNH THEO DÒNG THỜI GIAN NGÀY MUA THỰC TẾ!
  const buildTimelineSlides = () => {
    const datedVols = allVols.filter((x) => x.inMemory);
    if (!datedVols.length) {
      return [
        {
          rgb: "110, 168, 218",
          eyebrow: "HÀNH TRÌNH THEO NGÀY MUA",
          title: "Chưa có mốc ngày mua nào được ghi nhận",
          sub: "Vào bất kỳ bộ truyện nào → bấm nút 'Ngày mua' (để nhập ngày cho từng quyển hoặc cả lô) là dòng thời gian kỷ niệm sẽ tự lên hình ngay!",
          mediaHtml: "",
          pills: ["Chỉnh ngày mua từng quyển", "Hoặc chỉnh cả lô"],
        },
      ];
    }

    const hauls = groupHaulsByDate(datedVols).sort((a, b) => a.date.localeCompare(b.date));
    let selectedHauls = hauls;
    if (hauls.length > 10) {
      // Giữ mốc đầu, mốc cuối, các mốc có nhãn kỷ niệm và các đợt mua lớn nhất (tối đa 10 mốc)
      const mustKeep = new Set([hauls[0].date, hauls[hauls.length - 1].date]);
      hauls.forEach((h) => { if (h.tags.size > 0 && mustKeep.size < 8) mustKeep.add(h.date); });
      const bySize = [...hauls].sort((a, b) => b.items.length - a.items.length || b.spent - a.spent);
      for (const h of bySize) {
        if (mustKeep.size >= 10) break;
        mustKeep.add(h.date);
      }
      selectedHauls = hauls.filter((h) => mustKeep.has(h.date));
    }

    const palette = [
      "214, 138, 72",
      "110, 168, 218",
      "224, 112, 92",
      "95, 179, 156",
      "212, 170, 98",
      "184, 134, 214",
    ];

    const slides = selectedHauls.map((h, idx) => {
      const sArr = [...h.seriesMap.values()].sort((a, b) => b.vols.length - a.vols.length || b.spent - a.spent);
      const covers = getHaulCovers(h, 3);
      const tagStr = [...h.tags][0] || "";
      const savedDay = Math.max(0, h.cover - h.spent);
      const isSingleSeries = sArr.length === 1;
      const titleTxt = isSingleSeries
        ? `${sArr[0].series.title} (${formatVolNumsShort(sArr[0].vols)})`
        : `Rước ${h.items.length} cuốn từ ${sArr.length} bộ`;
      const descParts = sArr.slice(0, 3).map((r) => `${r.series.title} (${formatVolNumsShort(r.vols)})`);
      if (sArr.length > 3) descParts.push(`+${sArr.length - 3} bộ khác`);

      return {
        rgb: palette[idx % palette.length],
        eyebrow: tagStr
          ? `MỐC #${idx + 1} · ${fmtDateVN(h.date)} · ${tagStr.toUpperCase()}`
          : `MỐC #${idx + 1} · ${fmtDateVN(h.date)}`,
        title: titleTxt,
        sub: `${isSingleSeries ? `Đợt rước ${h.items.length} cuốn` : descParts.join(" · ")} · Thực chi ${fmtMoney(h.spent)}${savedDay > 0 ? ` (lời ${fmtMoney(savedDay)} so với giá bìa)` : ""}.`,
        mediaHtml:
          covers.length >= 2
            ? `<div class="mem-collage">${covers.map((u) => `<div class="mem-collage-item"><img src="${esc(u)}" alt="" /></div>`).join("")}</div>`
            : covers.length === 1
            ? `<div class="mem-polaroid" style="transform:rotate(${idx % 2 === 0 ? "-2.2" : "2.2"}deg);"><img src="${esc(covers[0])}" alt="" /><div class="mem-polaroid-cap mono">${esc(fmtDateVN(h.date))}</div></div>`
            : "",
        pills: [
          fmtDateVN(h.date),
          `+${h.items.length} tập`,
          fmtMoney(h.spent),
          isSingleSeries ? sArr[0].series.publisher || "" : `${sArr.length} bộ`,
        ].filter(Boolean),
      };
    });

    return slides;
  };

  const buildMonthSlides = (ym) => {
    const label = fmtMonthVN(ym);
    const mVols = allVols.filter((x) => x.inMemory && x.date.startsWith(ym));
    const mGifts = allGifts.filter((x) => x.inMemory && x.date.startsWith(ym));
    const giftQty = mGifts.reduce((a, x) => a + Math.max(1, Number(x.gift.quantity) || 1), 0);
    const giftSpent = mGifts.reduce((a, x) => a + (Number(x.gift.price) || 0), 0);

    if (!mVols.length && !mGifts.length) {
      return [
        {
          rgb: "110, 168, 218",
          eyebrow: `TỔNG KẾT ${label.toUpperCase()}`,
          title: `Chưa ghi nhận cuốn mới trong ${label}`,
          sub: "Tháng này chưa có cuốn nào mang ngày mua thuộc tháng này. Bấm 'Ngày mua' trong bộ truyện để đồng bộ các tập bạn mua trong tháng này nhé!",
          mediaHtml: "",
          pills: ["0 tập", "0đ thực chi"],
        },
      ];
    }

    const volSpent = mVols.reduce((a, x) => a + (Number(x.vol.paidPrice) || 0), 0);
    const mSaleCover = mVols.reduce((a, x) => a + ((Number(x.vol.coverPrice) > 0 && Number(x.vol.paidPrice) > 0) ? Number(x.vol.coverPrice) : 0), 0);
    const mSalePaid = mVols.reduce((a, x) => a + ((Number(x.vol.coverPrice) > 0 && Number(x.vol.paidPrice) > 0) ? Number(x.vol.paidPrice) : 0), 0);
    const saved = Math.max(0, mSaleCover - mSalePaid);
    const totalMonthSpent = volSpent + giftSpent;

    const bySeries = new Map();
    mVols.forEach((x) => {
      const sid = x.series.id;
      if (!bySeries.has(sid)) bySeries.set(sid, { series: x.series, vols: [], spent: 0 });
      const rec = bySeries.get(sid);
      rec.vols.push(x.vol);
      rec.spent += Number(x.vol.paidPrice) || 0;
    });
    const rankedSeries = [...bySeries.values()].sort((a, b) => b.vols.length - a.vols.length || b.spent - a.spent);
    const topM = rankedSeries[0] || null;

    const covers = [];
    const seenImg = new Set();
    mVols.forEach((x) => {
      const src = resolveImg(x.vol.image) || resolveImg(x.series.cover);
      if (src && !seenImg.has(src) && covers.length < 3) {
        seenImg.add(src);
        covers.push(src);
      }
    });

    const mGiftCovers = [];
    if (!covers.length && mGifts.length) {
      mGifts.forEach((x) => {
        const src = resolveImg(x.gift.image) || resolveImg(x.group.cover);
        if (src && !seenImg.has(src) && mGiftCovers.length < 3) {
          seenImg.add(src);
          mGiftCovers.push(src);
        }
      });
    }
    const mHeroCovers = covers.length ? covers : mGiftCovers;
    const slides = [
      {
        rgb: "214, 138, 72",
        eyebrow: `TỔNG KẾT CUỐI ${label.toUpperCase()}`,
        title: mVols.length
          ? `Rước thêm ${mVols.length} tập trong ${label}`
          : `Rước thêm ${giftQty} món quà trong ${label}`,
        sub: mVols.length
          ? `Bổ sung cho ${rankedSeries.length} đầu truyện/sách${giftQty ? ` và ${giftQty} món quà` : ""}. Tổng thực chi ${fmtMoney(totalMonthSpent)}${saved > 0 ? ` — tiết kiệm được ${fmtMoney(saved)} so với giá bìa!` : "."}`
          : `Bổ sung ${giftQty} món quà & đồ sưu tầm trong ${label}. Tổng thực chi ${fmtMoney(totalMonthSpent)}.`,
        mediaHtml: mHeroCovers.length
          ? `<div class="mem-collage">${mHeroCovers
              .map((src) => `<div class="mem-collage-item"><img src="${esc(src)}" alt="" /></div>`)
              .join("")}</div>`
          : "",
        pills: (mVols.length
          ? [`+${mVols.length} tập`, `${rankedSeries.length} bộ`, fmtMoney(totalMonthSpent)]
          : [`+${giftQty} món quà`, fmtMoney(totalMonthSpent)]).filter(Boolean),
      },
    ];

    if (topM) {
      const topImg = resolveImg(topM.vols[0]?.image) || resolveImg(topM.series.cover);
      const numDesc = formatVolNumsShort(topM.vols);
      slides.push({
        rgb: "224, 112, 92",
        eyebrow: `NGÔI SAO ${label.toUpperCase()}`,
        title: topM.series.title,
        sub: `Bộ bạn rước nhiều nhất tháng này với ${topM.vols.length} tập (${numDesc}) · Tổng chi ${fmtMoney(topM.spent)}.`,
        mediaHtml: topImg
          ? `<div class="mem-polaroid" style="transform:rotate(2deg);"><img src="${esc(topImg)}" alt="" /><div class="mem-polaroid-cap mono">+${topM.vols.length} tập</div></div>`
          : "",
        pills: [`${topM.vols.length} tập`, fmtMoney(topM.spent), topM.series.publisher || ""].filter(Boolean),
      });
    }

    // Đợt rước lớn nhất trong tháng
    const mHauls = groupHaulsByDate(mVols).sort((a, b) => b.items.length - a.items.length || b.spent - a.spent);
    if (mHauls.length && mHauls[0].items.length >= 2) {
      const mh = mHauls[0];
      const mhCovers = getHaulCovers(mh, 3);
      const tagStr = [...mh.tags][0] || "";
      slides.push({
        rgb: "218, 162, 84",
        eyebrow: tagStr ? `ĐỢT MUA ĐÁNG NHỚ · ${tagStr.toUpperCase()}` : `NGÀY BÙNG NỔ ${label.toUpperCase()}`,
        title: `${fmtDateVN(mh.date)} — rước liền ${mh.items.length} cuốn`,
        sub: `Ngày bạn mua nhiều nhất trong ${label} với tổng chi ${fmtMoney(mh.spent)} (${mh.seriesMap.size} đầu sách).`,
        mediaHtml:
          mhCovers.length >= 2
            ? `<div class="mem-collage">${mhCovers.map((u) => `<div class="mem-collage-item"><img src="${esc(u)}" alt="" /></div>`).join("")}</div>`
            : mhCovers.length === 1
            ? `<div class="mem-polaroid" style="transform:rotate(-2deg);"><img src="${esc(mhCovers[0])}" alt="" /><div class="mem-polaroid-cap mono">${esc(fmtDateVN(mh.date))}</div></div>`
            : "",
        pills: [fmtDateVN(mh.date), `+${mh.items.length} tập`, fmtMoney(mh.spent)],
      });
    }

    // Bản đặc biệt / Quà mới tháng này (nếu có)
    const mSpecials = mVols.filter((x) => Boolean(x.specialLbl));
    if (mSpecials.length || giftQty > 0) {
      slides.push({
        rgb: "184, 134, 214",
        eyebrow: `ĐIỂM NHẤN ${label.toUpperCase()}`,
        title: mSpecials.length ? `Săn được ${mSpecials.length} bản Đặc biệt / Boxset` : `Thêm ${giftQty} món quà & đồ sưu tầm`,
        sub: `${mSpecials.length ? `Gồm ${mSpecials.slice(0, 2).map((x) => `${x.series.title} T.${x.vol.number}`).join(", ")}. ` : ""}${giftQty ? `Kèm ${giftQty} món quà mới về tủ trong ${label}.` : ""}`,
        mediaHtml: "",
        pills: [
          mSpecials.length ? `${mSpecials.length} bản ĐB` : "",
          giftQty ? `+${giftQty} món quà` : "",
          saved > 0 ? `Lời ${fmtMoney(saved)}` : "",
        ].filter(Boolean),
      });
    }

    const summaryLines = rankedSeries
      .slice(0, 6)
      .map((r) => `${r.series.title} (+${r.vols.length})`);
    if (rankedSeries.length > 6) summaryLines.push(`+${rankedSeries.length - 6} bộ khác`);

    slides.push({
      rgb: "95, 179, 156",
      eyebrow: `DANH SÁCH ${label.toUpperCase()}`,
      title: `Chốt sổ ${label}`,
      sub: `Trung bình ${mVols.length ? fmtMoney(Math.round(volSpent / mVols.length)) : "0đ"}/tập${saved > 0 ? ` · Săn sale lời ${fmtMoney(saved)}` : ""}${giftQty ? ` · Kèm ${giftQty} quà` : ""}.`,
      mediaHtml: "",
      pills: summaryLines,
    });

    return slides;
  };

  const buildYearSlides = (yr) => {
    const yVols = allVols.filter((x) => x.inMemory && x.date.startsWith(yr));
    const yGifts = allGifts.filter((x) => x.inMemory && x.date.startsWith(yr));
    const giftQty = yGifts.reduce((a, x) => a + Math.max(1, Number(x.gift.quantity) || 1), 0);
    const giftSpent = yGifts.reduce((a, x) => a + (Number(x.gift.price) || 0), 0);

    if (!yVols.length && !yGifts.length) {
      return [
        {
          rgb: "110, 168, 218",
          eyebrow: `TỔNG KẾT NĂM ${yr}`,
          title: `Chưa có dữ liệu mua mới trong năm ${yr}`,
          sub: "Hãy chỉnh 'Ngày mua' trong các bộ truyện/sách thuộc năm này để tự động đồng bộ vào tổng kết năm nhé!",
          mediaHtml: "",
          pills: ["0 tập", "0đ thực chi"],
        },
      ];
    }

    const volSpent = yVols.reduce((a, x) => a + (Number(x.vol.paidPrice) || 0), 0);
    const ySaleCover = yVols.reduce((a, x) => a + ((Number(x.vol.coverPrice) > 0 && Number(x.vol.paidPrice) > 0) ? Number(x.vol.coverPrice) : 0), 0);
    const ySalePaid = yVols.reduce((a, x) => a + ((Number(x.vol.coverPrice) > 0 && Number(x.vol.paidPrice) > 0) ? Number(x.vol.paidPrice) : 0), 0);
    const saved = Math.max(0, ySaleCover - ySalePaid);
    const totalYearSpent = volSpent + giftSpent;
    const addedCm = yVols.reduce((sum, x) => {
      const catLow = normVN(x.series?.category || "");
      const isTextBook = !/truyen|manga|manhwa|manhua|comic|artbook|light novel/.test(catLow);
      let cm = 1.5;
      if (isTextBook) cm = 2.3;
      else if (/artbook/i.test(x.section?.name || "")) cm = 1.8;
      else if (/light novel| ln /i.test(x.section?.name || "")) cm = 2.0;
      return sum + cm;
    }, 0);
    const addedMeters = (addedCm / 100).toFixed(2).replace(".", ",");

    const bySeries = new Map();
    const byMonth = new Map();
    const byPub = {};
    yVols.forEach((x) => {
      const sid = x.series.id;
      if (!bySeries.has(sid)) bySeries.set(sid, { series: x.series, vols: [], spent: 0 });
      const rec = bySeries.get(sid);
      rec.vols.push(x.vol);
      rec.spent += Number(x.vol.paidPrice) || 0;

      const mk = x.date.slice(0, 7);
      if (!byMonth.has(mk)) byMonth.set(mk, { count: 0, spent: 0 });
      const mr = byMonth.get(mk);
      mr.count += 1;
      mr.spent += Number(x.vol.paidPrice) || 0;

      const pub = x.series.publisher || "Khác";
      byPub[pub] = (byPub[pub] || 0) + 1;
    });

    const rankedSeries = [...bySeries.values()].sort((a, b) => b.vols.length - a.vols.length || b.spent - a.spent);
    const rankedMonths = [...byMonth.entries()].sort((a, b) => b[1].count - a[1].count || b[1].spent - a[1].spent);
    const topMonthEntry = rankedMonths[0];
    const topPubEntry = Object.entries(byPub).sort((a, b) => b[1] - a[1])[0];

    const topCovers = rankedSeries
      .map((r) => resolveImg(r.series.cover) || resolveImg(r.vols[0]?.image))
      .filter(Boolean)
      .slice(0, 3);

    const ySorted = [...yVols].sort((a, b) => a.date.localeCompare(b.date));
    const firstY = ySorted[0];
    const lastY = ySorted[ySorted.length - 1];

    const yHeroCovers = topCovers.length
      ? topCovers
      : yGifts.map((x) => resolveImg(x.gift.image) || resolveImg(x.group.cover)).filter(Boolean).slice(0, 3);
    const slides = [
      {
        rgb: "212, 170, 98",
        eyebrow: `TỔNG KẾT CUỐI NĂM ${yr}`,
        title: yVols.length
          ? `${yVols.length} tập truyện & sách đã về tủ năm ${yr}`
          : `${giftQty} món quà & đồ sưu tầm về tủ năm ${yr}`,
        sub: yVols.length
          ? `Gồm ${rankedSeries.length} đầu sách${giftQty ? ` và ${giftQty} món quà` : ""} — nối dài thêm ~${addedMeters} m kệ với tổng thực chi ${fmtMoney(totalYearSpent)}.`
          : `Bổ sung ${giftQty} món quà & đồ sưu tầm trong năm ${yr} với tổng thực chi ${fmtMoney(totalYearSpent)}.`,
        mediaHtml: yHeroCovers.length
          ? `<div class="mem-collage">${yHeroCovers
              .map((src) => `<div class="mem-collage-item"><img src="${esc(src)}" alt="" /></div>`)
              .join("")}</div>`
          : "",
        pills: (yVols.length
          ? [`+${yVols.length} tập`, `${rankedSeries.length} bộ`, fmtMoney(totalYearSpent)]
          : [`+${giftQty} món quà`, fmtMoney(totalYearSpent)]).filter(Boolean),
      },
    ];

    if (firstY && lastY && firstY !== lastY) {
      const fImg = resolveImg(firstY.vol.image) || resolveImg(firstY.series.cover);
      slides.push({
        rgb: "110, 168, 218",
        eyebrow: `MỞ BÁT & CHỐT SỔ NĂM ${yr}`,
        title: `Từ ${fmtDateVN(firstY.date)} đến ${fmtDateVN(lastY.date)}`,
        sub: `Cuốn mở bát năm ${yr}: ${firstY.series.title} (Tập ${firstY.vol.number}). Cuốn chốt hạ năm: ${lastY.series.title} (Tập ${lastY.vol.number}).`,
        mediaHtml: fImg
          ? `<div class="mem-polaroid" style="transform:rotate(-2deg);"><img src="${esc(fImg)}" alt="" /><div class="mem-polaroid-cap mono">${esc(fmtDateVN(firstY.date))}</div></div>`
          : "",
        pills: [`Mở bát: ${firstY.series.title.slice(0, 14)}`, `Chốt năm: ${lastY.series.title.slice(0, 14)}`],
      });
    }

    if (rankedSeries.length) {
      const top1 = rankedSeries[0];
      const top1Img = resolveImg(top1.series.cover) || resolveImg(top1.vols[0]?.image);
      slides.push({
        rgb: "224, 112, 92",
        eyebrow: `TOP BỘ CỦA NĂM ${yr}`,
        title: top1.series.title,
        sub: `Dẫn đầu năm ${yr} với ${top1.vols.length} tập mới (${fmtMoney(top1.spent)})${
          rankedSeries.length > 1
            ? `. Theo sau là ${rankedSeries
                .slice(1, 3)
                .map((r) => `${r.series.title} (${r.vols.length})`)
                .join(" & ")}.`
            : "."
        }`,
        mediaHtml: top1Img
          ? `<div class="mem-polaroid" style="transform:rotate(2deg);"><img src="${esc(top1Img)}" alt="" /><div class="mem-polaroid-cap mono">${top1.vols.length} tập</div></div>`
          : "",
        pills: rankedSeries.slice(0, 3).map((r, i) => `#${i + 1} ${r.series.title.slice(0, 16)} (${r.vols.length})`),
      });
    }

    // Ngày rước khủng nhất năm
    const yHauls = groupHaulsByDate(yVols).sort((a, b) => b.items.length - a.items.length || b.spent - a.spent);
    if (yHauls.length && yHauls[0].items.length >= 2) {
      const yh = yHauls[0];
      const yhCovers = getHaulCovers(yh, 3);
      const tagStr = [...yh.tags][0] || "";
      slides.push({
        rgb: "226, 130, 88",
        eyebrow: tagStr ? `ĐỢT SĂN ĐỈNH NHẤT ${yr} · ${tagStr.toUpperCase()}` : `NGÀY CHÁY VÍ NHẤT NĂM ${yr}`,
        title: `${fmtDateVN(yh.date)} — rước ${yh.items.length} cuốn`,
        sub: `Đợt rước lớn nhất trong năm ${yr} với tổng thực chi ${fmtMoney(yh.spent)} qua ${yh.seriesMap.size} đầu sách.`,
        mediaHtml:
          yhCovers.length >= 2
            ? `<div class="mem-collage">${yhCovers.map((u) => `<div class="mem-collage-item"><img src="${esc(u)}" alt="" /></div>`).join("")}</div>`
            : yhCovers.length === 1
            ? `<div class="mem-polaroid"><img src="${esc(yhCovers[0])}" alt="" /><div class="mem-polaroid-cap mono">+${yh.items.length} cuốn</div></div>`
            : "",
        pills: [fmtDateVN(yh.date), `+${yh.items.length} cuốn`, fmtMoney(yh.spent)],
      });
    }

    if (topMonthEntry) {
      slides.push({
        rgb: "95, 179, 156",
        eyebrow: `ĐỈNH CAO SƯU TẦM ${yr}`,
        title: `${fmtMonthVN(topMonthEntry[0])} — tháng cháy ví nhất`,
        sub: `Riêng ${fmtMonthVN(topMonthEntry[0])} bạn rước ${topMonthEntry[1].count} tập (${fmtMoney(topMonthEntry[1].spent)})${
          topPubEntry ? `. Nhà xuất bản ruột năm ${yr}: ${topPubEntry[0]} (${topPubEntry[1]} tập).` : "."
        }`,
        mediaHtml: "",
        pills: [
          `${topMonthEntry[1].count} tập`,
          fmtMoney(topMonthEntry[1].spent),
          topPubEntry ? `NXB ${topPubEntry[0]}` : "",
        ].filter(Boolean),
      });
    }

    slides.push({
      rgb: "110, 168, 218",
      eyebrow: `CHỐT SỔ NĂM ${yr}`,
      title: saved > 0 ? `Săn sale lời ${fmtMoney(saved)} cả năm!` : `Khép lại năm ${yr} rực rỡ`,
      sub: yVols.length
        ? `Tổng thực chi ${fmtMoney(totalYearSpent)} trên ${yVols.length} tập${giftQty ? ` & ${giftQty} quà` : ""} qua ${byMonth.size} tháng hoạt động. Chúc năm tiếp theo săn được thật nhiều bản ĐB xịn sò!`
        : `Tổng thực chi ${fmtMoney(totalYearSpent)} cho ${giftQty} món quà trong năm ${yr}. Chúc năm tiếp theo săn được thật nhiều bản ĐB xịn sò!`,
      mediaHtml: "",
      pills: yVols.length
        ? [`${yVols.length} tập`, fmtMoney(totalYearSpent), saved > 0 ? `Tiết kiệm ${fmtMoney(saved)}` : `${rankedSeries.length} bộ`]
        : [`${giftQty} món quà`, fmtMoney(totalYearSpent)],
    });

    return slides;
  };

  const MEM_BGM_IDB_KEY = "tusach_mem_bgm_demons_v1";

  // Helper parse dữ liệu ảnh từ slide (Polaroid hoặc Collage) để vẽ Canvas xuất ảnh/video HD
  const extractSlideMedia = (sl) => {
    if (!sl || !sl.mediaHtml) return null;
    const tmp = document.createElement("div");
    tmp.innerHTML = sl.mediaHtml;
    const pol = tmp.querySelector(".mem-polaroid");
    if (pol) {
      const img = pol.querySelector("img");
      const cap = pol.querySelector(".mem-polaroid-cap");
      const st = pol.getAttribute("style") || "";
      const rotM = st.match(/rotate\(\s*([+-]?[\d.]+)deg\s*\)/i);
      return {
        type: "polaroid",
        src: img ? img.getAttribute("src") || "" : "",
        cap: cap ? cap.textContent || "" : "",
        rotDeg: rotM ? Number(rotM[1]) : -2.5,
      };
    }
    const colImgs = [...tmp.querySelectorAll(".mem-collage-item img")]
      .map((im) => im.getAttribute("src") || "")
      .filter(Boolean);
    if (colImgs.length) {
      return { type: "collage", srcs: colImgs };
    }
    return null;
  };

  // Bộ phát nhạc nền Kỷ niệm: "Demons — Imagine Dragons"
  // Dùng hoàn toàn Web Audio API (decodeAudioData + GainNode) -> chạy mượt 100% trên iPhone Safari (chỉnh âm lượng/tắt tiếng thật, lưu ArrayBuffer siêu bền vào IndexedDB, VÀ thu được luôn nhạc vào Video xuất ra!)
  const createDemonsBgmPlayer = (onStateChange) => {
    let active = false;
    let muted = false;
    let sourceLabel = "Demons · Piano";
    let mode = "none"; // "buffer" | "synth"
    let decodedBuf = null;
    let bufSource = null;
    let busGain = null;
    let recordDest = null;
    let synthTimer = null;
    let synthMaster = null;
    let synthDelay = null;
    let synthStep = 0;

    const notify = () => {
      if (typeof onStateChange === "function") {
        onStateChange({ muted, label: sourceLabel, mode, isCustom: mode === "buffer" });
      }
    };

    const ensureBus = (ctx) => {
      if (!ctx) return null;
      if (!busGain) {
        busGain = ctx.createGain();
        busGain.gain.setValueAtTime(muted ? 0.0001 : 1.0, ctx.currentTime);
        busGain.connect(ctx.destination);
        if (recordDest) {
          try { busGain.connect(recordDest); } catch {}
        }
      }
      return busGain;
    };

    const stopBufferSrc = () => {
      if (bufSource) {
        try { bufSource.stop(); } catch {}
        try { bufSource.disconnect(); } catch {}
        bufSource = null;
      }
    };

    const stopSynth = () => {
      if (synthTimer) { clearInterval(synthTimer); synthTimer = null; }
      if (synthMaster && audioCtx) {
        try {
          const now = audioCtx.currentTime;
          synthMaster.gain.cancelScheduledValues(now);
          synthMaster.gain.setTargetAtTime(0.0001, now, 0.06);
        } catch {}
      }
      const oldM = synthMaster;
      const oldD = synthDelay;
      synthMaster = null;
      synthDelay = null;
      setTimeout(() => {
        try { oldM?.disconnect(); } catch {}
        try { oldD?.disconnect(); } catch {}
      }, 280);
    };

    const playDecodedBuffer = (audioBuf, label, offsetSec = 0) => {
      if (!active || !audioBuf) return false;
      const ctx = ensureAudioCtx(true);
      if (!ctx) return false;
      stopSynth();
      stopBufferSrc();
      const bus = ensureBus(ctx);
      if (ctx.state !== "running") ctx.resume().catch(() => {});

      const src = ctx.createBufferSource();
      src.buffer = audioBuf;
      src.loop = true;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, ctx.currentTime);
      g.gain.linearRampToValueAtTime(0.75, ctx.currentTime + 0.45);
      src.connect(g);
      g.connect(bus);
      const safeOff = audioBuf.duration > 0 ? offsetSec % audioBuf.duration : 0;
      src.start(0, safeOff);

      decodedBuf = audioBuf;
      bufSource = src;
      mode = "buffer";
      sourceLabel = label;
      notify();
      return true;
    };

    const decodeArrayBufferSafe = async (ctx, rawArrBuf) => {
      // Clone buffer vì decodeAudioData sẽ detach ArrayBuffer trên Safari
      const copy = rawArrBuf.slice(0);
      return await new Promise((resolve, reject) => {
        let settled = false;
        const ok = (b) => { if (!settled) { settled = true; resolve(b); } };
        const fail = (e) => { if (!settled) { settled = true; reject(e || new Error("Decode error")); } };
        try {
          const p = ctx.decodeAudioData(copy, ok, fail);
          if (p && typeof p.then === "function") p.then(ok, fail);
        } catch (err) {
          fail(err);
        }
      });
    };

    // Bản phối felt-piano + pad + nhịp trống trầm "Demons" (Eb Major · 90 BPM · I–V–vi–IV)
    const startSynth = () => {
      if (!active) return;
      stopBufferSrc();
      stopSynth();
      mode = "synth";
      sourceLabel = "Demons · Piano";
      notify();

      const ctx = ensureAudioCtx(true);
      if (!ctx) return;
      const bus = ensureBus(ctx);

      const master = ctx.createGain();
      master.gain.setValueAtTime(0.0001, ctx.currentTime);
      master.gain.linearRampToValueAtTime(0.72, ctx.currentTime + 0.55);

      const lpMaster = ctx.createBiquadFilter();
      lpMaster.type = "lowpass";
      lpMaster.frequency.value = 3400;

      const delay = ctx.createDelay(1.0);
      delay.delayTime.value = 0.333;
      const fb = ctx.createGain();
      fb.gain.value = 0.28;
      const wet = ctx.createGain();
      wet.gain.value = 0.22;
      const delayLp = ctx.createBiquadFilter();
      delayLp.type = "lowpass";
      delayLp.frequency.value = 1850;

      lpMaster.connect(master);
      lpMaster.connect(delay);
      delay.connect(delayLp);
      delayLp.connect(fb);
      fb.connect(delay);
      delayLp.connect(wet);
      wet.connect(master);
      master.connect(bus);

      synthMaster = master;
      synthDelay = delay;

      const N = {
        Ab2: 103.83, Bb2: 116.54, C3: 130.81, Eb3: 155.56, F3: 174.61, G3: 196.0, Ab3: 207.65, Bb3: 233.08,
        C4: 261.63, D4: 293.66, Eb4: 311.13, F4: 349.23, G4: 392.0, Ab4: 415.3, Bb4: 466.16,
        C5: 523.25, D5: 587.33, Eb5: 622.25,
      };

      const chords = [
        { bass: N.Eb3, pad: [N.Eb3, N.Bb3, N.G4], arp: [N.Eb3, N.Bb3, N.Eb4, N.G4, N.Bb3, N.Eb4, N.G4, N.Bb3] },
        { bass: N.Bb2, pad: [N.Bb2, N.F3, N.D4], arp: [N.Bb2, N.F3, N.Bb3, N.D4, N.F3, N.Bb3, N.D4, N.F3] },
        { bass: N.C3,  pad: [N.C3, N.G3, N.Eb4], arp: [N.C3, N.G3, N.C4, N.Eb4, N.G3, N.C4, N.Eb4, N.G3] },
        { bass: N.Ab2, pad: [N.Ab2, N.Eb3, N.C4], arp: [N.Ab2, N.Eb3, N.Ab3, N.C4, N.Eb3, N.Ab3, N.C4, N.Eb3] },
      ];

      const melody = [
        [N.Bb4, 0.45], [N.Bb4, 0.45], [N.Bb4, 0.45], [N.G4, 0.48], [N.G4, 0.95], null, [N.G4, 0.45], [N.G4, 0.45],
        [N.G4, 0.45],  [N.F4, 0.48],  [N.F4, 1.35],  null,         null,         [N.F4, 0.45], [N.G4, 0.45], [N.G4, 0.45],
        [N.G4, 0.45],  [N.Eb4, 0.48], [N.Eb4, 1.35], null,         null,         [N.Eb4, 0.45], [N.F4, 0.45], [N.G4, 0.45],
        [N.F4, 0.45],  [N.Eb4, 0.48], [N.Eb4, 1.45], null,         null,         [N.Eb4, 0.5], [N.Ab4, 0.5], [N.Bb4, 0.5],
        [N.Bb4, 0.48], [N.Bb4, 0.48], [N.C5, 0.48],  [N.Bb4, 0.5], [N.G4, 1.05], null, [N.G4, 0.45], [N.Ab4, 0.45],
        [N.G4, 0.48],  [N.F4, 0.48],  [N.F4, 1.35],  null,         null,         [N.F4, 0.45], [N.G4, 0.45], [N.Bb4, 0.45],
        [N.G4, 0.48],  [N.Eb4, 0.5],  [N.Eb4, 1.35], null,         null,         [N.Eb4, 0.45], [N.F4, 0.45], [N.G4, 0.45],
        [N.F4, 0.48],  [N.Eb4, 0.55], [N.Eb4, 1.55], null,         null,         null, [N.G4, 0.5], [N.Ab4, 0.5],
      ];

      const playPianoNote = (freq, dur, vol, time, bright = false) => {
        if (!freq || !synthMaster) return;
        const o1 = ctx.createOscillator();
        const o2 = ctx.createOscillator();
        o1.type = "triangle";
        o2.type = "sine";
        o1.frequency.setValueAtTime(freq, time);
        o2.frequency.setValueAtTime(freq * 2, time);
        const g1 = ctx.createGain();
        const g2 = ctx.createGain();
        g1.gain.setValueAtTime(0.0001, time);
        g1.gain.linearRampToValueAtTime(vol, time + 0.012);
        g1.gain.exponentialRampToValueAtTime(vol * 0.32, time + Math.min(0.28, dur * 0.6));
        g1.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.35);

        g2.gain.setValueAtTime(0.0001, time);
        g2.gain.linearRampToValueAtTime(vol * (bright ? 0.24 : 0.14), time + 0.008);
        g2.gain.exponentialRampToValueAtTime(0.0001, time + Math.min(0.22, dur * 0.5));

        o1.connect(g1); o2.connect(g2);
        g1.connect(lpMaster); g2.connect(lpMaster);
        o1.start(time); o2.start(time);
        o1.stop(time + dur + 0.42); o2.stop(time + dur + 0.28);
      };

      const playPadChord = (freqs, dur, time) => {
        if (!synthMaster) return;
        const padLp = ctx.createBiquadFilter();
        padLp.type = "lowpass";
        padLp.frequency.value = 680;
        const pg = ctx.createGain();
        pg.gain.setValueAtTime(0.0001, time);
        pg.gain.linearRampToValueAtTime(0.055, time + 0.45);
        pg.gain.setValueAtTime(0.05, time + Math.max(0.5, dur - 0.5));
        pg.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.35);
        padLp.connect(pg);
        pg.connect(lpMaster);

        freqs.forEach((f) => {
          const osc = ctx.createOscillator();
          osc.type = "sawtooth";
          osc.frequency.setValueAtTime(f, time);
          osc.detune.value = (f % 2 === 0 ? 5 : -5);
          osc.connect(padLp);
          osc.start(time);
          osc.stop(time + dur + 0.4);
        });
      };

      const playSoftKick = (time) => {
        if (!synthMaster) return;
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = "sine";
        o.frequency.setValueAtTime(102, time);
        o.frequency.exponentialRampToValueAtTime(42, time + 0.14);
        g.gain.setValueAtTime(0.0001, time);
        g.gain.linearRampToValueAtTime(0.11, time + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, time + 0.22);
        o.connect(g);
        g.connect(lpMaster);
        o.start(time);
        o.stop(time + 0.25);
      };

      const eighthSec = 60 / 90 / 2;
      synthStep = 0;

      const scheduleStep = () => {
        if (!active || !synthMaster || document.hidden || muted) return;
        if (ctx.state !== "running") ctx.resume().catch(() => {});
        const now = ctx.currentTime + 0.03;
        const stepInLoop = synthStep % melody.length;
        const barIdx = Math.floor(stepInLoop / 8) % 4;
        const beatStep = stepInLoop % 8;
        const ch = chords[barIdx];

        if (beatStep === 0) {
          playPadChord(ch.pad, eighthSec * 8, now);
          playPianoNote(ch.bass, eighthSec * 4.2, 0.11, now, false);
        }
        if (beatStep === 0 || beatStep === 4) {
          playSoftKick(now);
        }
        const arpNote = ch.arp[beatStep];
        if (arpNote) {
          playPianoNote(arpNote, eighthSec * 1.9, beatStep % 2 === 0 ? 0.052 : 0.038, now, false);
        }
        const mel = melody[stepInLoop];
        if (mel) {
          const [freq, durBeats] = mel;
          const isPhrase2 = stepInLoop >= 32;
          playPianoNote(freq, durBeats * eighthSec * 1.95, 0.125, now, true);
          if (isPhrase2) {
            playPianoNote(freq * 2, durBeats * eighthSec * 1.4, 0.026, now, false);
          }
        }
        synthStep++;
      };

      scheduleStep();
      synthTimer = setInterval(scheduleStep, Math.round(eighthSec * 1000));
    };

    const syncBusMute = () => {
      if (busGain && audioCtx) {
        const now = audioCtx.currentTime;
        busGain.gain.cancelScheduledValues(now);
        busGain.gain.setTargetAtTime(muted ? 0.0001 : 1.0, now, 0.05);
      }
    };

    return {
      async start() {
        active = true;
        muted = !isSoundOn();
        const ctx = ensureAudioCtx(true);
        if (ctx) ensureBus(ctx);

        // 1. Nạp file MP3 gốc đã lưu trong máy (IndexedDB — hỗ trợ cả ArrayBuffer mới lẫn Blob cũ)
        if (ctx) {
          try {
            const savedRec = await idbGet(MEM_BGM_IDB_KEY);
            if (active && savedRec) {
              const rawBuf =
                savedRec.buffer instanceof ArrayBuffer
                  ? savedRec.buffer
                  : savedRec.blob && typeof savedRec.blob.arrayBuffer === "function"
                  ? await savedRec.blob.arrayBuffer()
                  : null;
              if (active && rawBuf && rawBuf.byteLength > 1000) {
                const ab = await decodeArrayBufferSafe(ctx, rawBuf);
                if (active && playDecodedBuffer(ab, savedRec.name || "Demons · MP3")) return;
              }
            }
          } catch {}

          // 2. Thử tự tải file ./demons.mp3 đặt cùng thư mục GitHub Pages
          try {
            const res = await fetchWithTimeout("./demons.mp3", { cache: "force-cache" }, 4500);
            if (active && res.ok) {
              const rawBuf = await res.arrayBuffer();
              if (active && rawBuf.byteLength > 1000) {
                const ab = await decodeArrayBufferSafe(ctx, rawBuf);
                if (active && playDecodedBuffer(ab, "Demons · Imagine Dragons")) return;
              }
            }
          } catch {}
        }

        // 3. Tự phát ngay bản phối Piano + Pad "Demons" dựng sẵn
        if (active) startSynth();
      },
      async setCustomFile(file) {
        if (!file) return false;
        const ctx = ensureAudioCtx(true);
        if (!ctx) return false;
        if (ctx.state !== "running") ctx.resume().catch(() => {});
        const cleanName = (file.name || "Demons.mp3").replace(/\.[^.]+$/, "").slice(0, 26);
        try {
          const rawBuf = await file.arrayBuffer();
          if (!rawBuf || rawBuf.byteLength < 512) return false;
          const ab = await decodeArrayBufferSafe(ctx, rawBuf);
          muted = false;
          syncBusMute();
          const ok = playDecodedBuffer(ab, cleanName);
          if (ok) {
            // Lưu bản ArrayBuffer thuần vào IndexedDB (ổn định 100% trên iPhone Safari)
            idbSet(MEM_BGM_IDB_KEY, {
              buffer: rawBuf,
              mimeType: file.type || "audio/mpeg",
              name: cleanName,
              savedAt: Date.now(),
            }).catch(() => {});
            return true;
          }
        } catch {}
        return false;
      },
      async resetToPiano() {
        try { await idbSet(MEM_BGM_IDB_KEY, null); } catch {}
        decodedBuf = null;
        muted = false;
        syncBusMute();
        startSynth();
      },
      isMuted() {
        return muted;
      },
      attachRecorderDest() {
        if (muted) return null;
        const ctx = ensureAudioCtx(true);
        if (!ctx || typeof ctx.createMediaStreamDestination !== "function") return null;
        const bus = ensureBus(ctx);
        if (!recordDest) {
          recordDest = ctx.createMediaStreamDestination();
        }
        try { bus.connect(recordDest); } catch {}
        if (mode === "buffer" && decodedBuf) {
          playDecodedBuffer(decodedBuf, sourceLabel, 0);
        } else {
          startSynth();
        }
        return recordDest.stream;
      },
      detachRecorderDest() {
        if (busGain && recordDest) {
          try { busGain.disconnect(recordDest); } catch {}
        }
        recordDest = null;
      },
      toggleMute() {
        muted = !muted;
        if (!muted && mode === "none") {
          startSynth();
        }
        if (audioCtx && audioCtx.state !== "running" && !muted) {
          audioCtx.resume().catch(() => {});
        }
        syncBusMute();
        notify();
      },
      stop() {
        active = false;
        this.detachRecorderDest();
        stopBufferSrc();
        stopSynth();
        if (busGain) {
          try { busGain.disconnect(); } catch {}
          busGain = null;
        }
      },
    };
  };

  // ==============================================================
  // BỘ VẼ CANVAS HD CHO KỶ NIỆM (XUẤT ẢNH 1080×1920 & VIDEO 720×1280)
  // ==============================================================
  const loadCanvasImgSafe = (src) =>
    new Promise((resolve) => {
      if (!src) return resolve(null);
      const im = new Image();
      if (!src.startsWith("blob:") && !src.startsWith("data:")) {
        im.crossOrigin = "anonymous";
      }
      im.onload = () => resolve(im);
      im.onerror = () => resolve(null);
      im.src = src;
    });

  const rrPath = (c, x, y, w, h, r) => {
    const rad = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + rad, y);
    c.arcTo(x + w, y, x + w, y + h, rad);
    c.arcTo(x + w, y + h, x, y + h, rad);
    c.arcTo(x, y + h, x, y, rad);
    c.arcTo(x, y, x + w, y, rad);
    c.closePath();
  };

  const drawImgCover = (c, img, x, y, w, h) => {
    if (!img || !img.naturalWidth || !img.naturalHeight) return;
    const sc = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    const dw = img.naturalWidth * sc;
    const dh = img.naturalHeight * sc;
    try {
      c.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
    } catch {}
  };

  const wrapCanvasLines = (c, text, maxW, maxLines = 4) => {
    const words = String(text || "").trim().split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    const lines = [];
    let cur = words[0];
    for (let i = 1; i < words.length; i++) {
      const test = cur + " " + words[i];
      if (c.measureText(test).width <= maxW) {
        cur = test;
      } else {
        lines.push(cur);
        cur = words[i];
        if (lines.length === maxLines - 1) {
          const rest = words.slice(i).join(" ");
          let clipped = rest;
          while (clipped.length > 3 && c.measureText(clipped + "…").width > maxW) {
            clipped = clipped.slice(0, -1);
          }
          lines.push(clipped === rest ? clipped : clipped + "…");
          return lines;
        }
      }
    }
    lines.push(cur);
    return lines;
  };

  const drawMemorySlideFrame = (ctx, W, H, slideObj, slideIndex, totalSlides, barProgress, loadedImgMap, enterAlpha = 1) => {
    const s = W / 720; // tỷ lệ chuẩn hóa cho cả 720x1280 lẫn 1080x1920
    ctx.save();

    // 1. Nền gradient đậm ấm chuẩn thẻ Kỷ niệm
    const bg = ctx.createLinearGradient(0, 0, W * 0.45, H);
    bg.addColorStop(0, "#2B211A");
    bg.addColorStop(0.58, "#17120E");
    bg.addColorStop(1, "#0E0B09");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // 2. Quầng ambient glow màu chủ đạo của slide
    const rgb = slideObj.rgb || "214, 138, 72";
    const g1 = ctx.createRadialGradient(W * 0.24, H * 0.2, 20 * s, W * 0.24, H * 0.2, W * 0.85);
    g1.addColorStop(0, `rgba(${rgb}, 0.38)`);
    g1.addColorStop(1, `rgba(${rgb}, 0)`);
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, W, H);

    const g2 = ctx.createRadialGradient(W * 0.82, H * 0.82, 20 * s, W * 0.82, H * 0.82, W * 0.78);
    g2.addColorStop(0, `rgba(${rgb}, 0.24)`);
    g2.addColorStop(1, `rgba(${rgb}, 0)`);
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, W, H);

    // 3. Thanh progress Story trên cùng
    const padX = 44 * s;
    const barY = 56 * s;
    const barGap = 10 * s;
    const barH = 6 * s;
    const totalBarW = W - padX * 2 - barGap * Math.max(0, totalSlides - 1);
    const segW = totalBarW / Math.max(1, totalSlides);
    for (let i = 0; i < totalSlides; i++) {
      const bx = padX + i * (segW + barGap);
      ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
      rrPath(ctx, bx, barY, segW, barH, 3 * s);
      ctx.fill();
      const fillRatio = i < slideIndex ? 1 : i === slideIndex ? Math.max(0, Math.min(1, barProgress)) : 0;
      if (fillRatio > 0) {
        ctx.fillStyle = "#FFF6E4";
        rrPath(ctx, bx, barY, segW * fillRatio, barH, 3 * s);
        ctx.fill();
      }
    }

    // Nhãn góc trên "TỦ SÁCH · DEMONS"
    ctx.fillStyle = "rgba(255, 240, 214, 0.72)";
    ctx.font = `600 ${Math.round(18 * s)}px "IBM Plex Mono", monospace`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("TỦ SÁCH · KỶ NIỆM", padX, barY + 34 * s);
    ctx.textAlign = "right";
    ctx.fillText(`${slideIndex + 1} / ${totalSlides}`, W - padX, barY + 34 * s);

    // 4. Phần nội dung chính (có hiệu ứng trồi nhẹ & fade-in mượt khi chuyển slide)
    const ease = 1 - Math.pow(1 - Math.max(0, Math.min(1, enterAlpha)), 3);
    const dy = (1 - ease) * 26 * s;
    ctx.globalAlpha = ease;
    ctx.translate(0, dy);

    const media = extractSlideMedia(slideObj);
    const hasMedia = Boolean(media && (media.src || (media.srcs && media.srcs.length)));

    // Đo chiều cao các khối để căn giữa dọc hoàn hảo
    const maxTextW = W - 104 * s;
    ctx.font = `700 ${Math.round(42 * s)}px "Be Vietnam Pro", -apple-system, sans-serif`;
    const titleLines = wrapCanvasLines(ctx, slideObj.title || "", maxTextW, 3);
    ctx.font = `400 ${Math.round(24 * s)}px "Be Vietnam Pro", -apple-system, sans-serif`;
    const subLines = wrapCanvasLines(ctx, slideObj.sub || "", maxTextW, 4);

    const pillsList = (slideObj.pills || []).filter(Boolean);
    const pillPadX = 20 * s;
    const pillH = 40 * s;
    const pillGap = 12 * s;
    const pillRows = [];
    if (pillsList.length) {
      ctx.font = `500 ${Math.round(20 * s)}px "IBM Plex Mono", monospace`;
      pillRows.push([]);
      let rowW = 0;
      pillsList.forEach((txt) => {
        const pw = Math.min(maxTextW, ctx.measureText(txt).width + pillPadX * 2);
        if (pillRows[pillRows.length - 1].length && rowW + pillGap + pw > maxTextW) {
          pillRows.push([]);
          rowW = 0;
        }
        pillRows[pillRows.length - 1].push({ txt, w: pw });
        rowW += (pillRows[pillRows.length - 1].length > 1 ? pillGap : 0) + pw;
      });
    }
    const visiblePillRows = pillRows.slice(0, 3);
    const eyebrowH = 26 * s;
    const titleH = titleLines.length * 54 * s;
    const mediaH = hasMedia ? (media.type === "polaroid" ? 390 * s : 320 * s) : 0;
    const subH = subLines.length * 36 * s;
    const pillsH = visiblePillRows.length ? visiblePillRows.length * pillH + (visiblePillRows.length - 1) * 12 * s : 0;
    const totalContentH =
      eyebrowH + 18 * s + titleH + (hasMedia ? 34 * s + mediaH + 34 * s : 30 * s) + subH + (pillsH ? 28 * s + pillsH : 0);

    const maxBottomY = H - 102 * s;
    let y = Math.max(140 * s, Math.min(maxBottomY - totalContentH, (H - totalContentH) * 0.48));

    // Eyebrow
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillStyle = "rgba(255, 236, 204, 0.76)";
    ctx.font = `600 ${Math.round(20 * s)}px "IBM Plex Mono", monospace`;
    ctx.fillText(String(slideObj.eyebrow || "").toUpperCase(), W / 2, y);
    y += eyebrowH + 18 * s;

    // Title
    ctx.fillStyle = "#FAF3E6";
    ctx.font = `700 ${Math.round(42 * s)}px "Be Vietnam Pro", -apple-system, sans-serif`;
    titleLines.forEach((ln) => {
      ctx.fillText(ln, W / 2, y);
      y += 54 * s;
    });

    // Media (Polaroid hoặc 3-cover Collage)
    if (hasMedia) {
      y += 30 * s;
      if (media.type === "polaroid") {
        const pw = 248 * s;
        const ph = 378 * s;
        const cx = W / 2;
        const cy = y + ph / 2;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(((media.rotDeg || -2.5) * Math.PI) / 180);
        ctx.shadowColor = "rgba(0,0,0,0.52)";
        ctx.shadowBlur = 34 * s;
        ctx.shadowOffsetY = 16 * s;
        ctx.fillStyle = "#FAF4E8";
        rrPath(ctx, -pw / 2, -ph / 2, pw, ph, 7 * s);
        ctx.fill();
        ctx.shadowColor = "transparent";

        const inset = 12 * s;
        const imgW = pw - inset * 2;
        const imgH = ph - inset - 46 * s;
        ctx.save();
        rrPath(ctx, -pw / 2 + inset, -ph / 2 + inset, imgW, imgH, 3 * s);
        ctx.clip();
        const im = loadedImgMap.get(media.src);
        if (im) drawImgCover(ctx, im, -pw / 2 + inset, -ph / 2 + inset, imgW, imgH);
        else {
          ctx.fillStyle = "#2C241E";
          ctx.fillRect(-pw / 2 + inset, -ph / 2 + inset, imgW, imgH);
        }
        ctx.restore();

        if (media.cap) {
          ctx.fillStyle = "#5C4630";
          ctx.font = `600 ${Math.round(18 * s)}px "IBM Plex Mono", monospace`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(media.cap, 0, ph / 2 - 22 * s);
        }
        ctx.restore();
        y += ph + 34 * s;
      } else if (media.type === "collage") {
        const srcs = media.srcs.slice(0, 3);
        const cw = 182 * s;
        const ch = 274 * s;
        const gap = 20 * s;
        const totalW = srcs.length * cw + (srcs.length - 1) * gap;
        const startX = (W - totalW) / 2;
        const order = srcs.length === 3 ? [0, 2, 1] : srcs.map((_, i) => i);
        order.forEach((idx) => {
          const cx = startX + idx * (cw + gap) + cw / 2;
          const isMidCard = srcs.length === 3 && idx === 1;
          const cy = y + ch / 2 + (isMidCard ? -6 * s : 10 * s);
          const rot = srcs.length === 3 ? (idx === 0 ? -6 : idx === 2 ? 6 : 0) : 0;
          const scCard = isMidCard ? 1.07 : 1.0;

          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate((rot * Math.PI) / 180);
          ctx.scale(scCard, scCard);
          ctx.shadowColor = "rgba(0,0,0,0.48)";
          ctx.shadowBlur = 24 * s;
          ctx.shadowOffsetY = 12 * s;
          ctx.fillStyle = "#FAF4E8";
          rrPath(ctx, -cw / 2 - 4 * s, -ch / 2 - 4 * s, cw + 8 * s, ch + 8 * s, 10 * s);
          ctx.fill();
          ctx.shadowColor = "transparent";

          ctx.save();
          rrPath(ctx, -cw / 2, -ch / 2, cw, ch, 7 * s);
          ctx.clip();
          const im = loadedImgMap.get(srcs[idx]);
          if (im) drawImgCover(ctx, im, -cw / 2, -ch / 2, cw, ch);
          else {
            ctx.fillStyle = "#2C241E";
            ctx.fillRect(-cw / 2, -ch / 2, cw, ch);
          }
          ctx.restore();
          ctx.restore();
        });
        y += ch + 46 * s;
      }
    } else {
      y += 28 * s;
    }

    // Subtitle
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillStyle = "rgba(250, 240, 224, 0.84)";
    ctx.font = `400 ${Math.round(24 * s)}px "Be Vietnam Pro", -apple-system, sans-serif`;
    subLines.forEach((ln) => {
      ctx.fillText(ln, W / 2, y);
      y += 36 * s;
    });

    // Pills (đã đo sẵn số hàng chuẩn để không đè footer)
    if (visiblePillRows.length) {
      y += 28 * s;
      ctx.font = `500 ${Math.round(20 * s)}px "IBM Plex Mono", monospace`;
      visiblePillRows.forEach((row) => {
        const rTotal = row.reduce((a, p) => a + p.w, 0) + pillGap * Math.max(0, row.length - 1);
        let px = (W - rTotal) / 2;
        row.forEach((p) => {
          ctx.fillStyle = "rgba(255, 244, 224, 0.13)";
          ctx.strokeStyle = "rgba(255, 244, 224, 0.26)";
          ctx.lineWidth = 1.5 * s;
          rrPath(ctx, px, y, p.w, pillH, pillH / 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "#FFF4E2";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(p.txt, px + p.w / 2, y + pillH / 2 + 1 * s);
          px += p.w + pillGap;
        });
        y += pillH + 12 * s;
      });
    }

    ctx.restore();

    // 5. Chân trang tinh tế
    ctx.save();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
    ctx.lineWidth = 1.5 * s;
    ctx.beginPath();
    ctx.moveTo(padX, H - 78 * s);
    ctx.lineTo(W - padX, H - 78 * s);
    ctx.stroke();
    ctx.fillStyle = "rgba(255, 240, 220, 0.62)";
    ctx.font = `500 ${Math.round(18 * s)}px "IBM Plex Mono", monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`TỦ SÁCH · ${todayISO()}`, W / 2, H - 44 * s);
    ctx.restore();
  };

  const preloadDeckImages = async (deck) => {
    const urls = new Set();
    deck.forEach((sl) => {
      const m = extractSlideMedia(sl);
      if (!m) return;
      if (m.src) urls.add(m.src);
      if (Array.isArray(m.srcs)) m.srcs.forEach((u) => urls.add(u));
    });
    const list = [...urls];
    const map = new Map();
    let idx = 0;
    const worker = async () => {
      while (idx < list.length) {
        const u = list[idx++];
        const im = await loadCanvasImgSafe(u);
        if (im) map.set(u, im);
      }
    };
    await Promise.all(Array.from({ length: Math.min(4, list.length) }, worker));
    return map;
  };

  const saveOrShareBlob = async (blob, fileName, mimeType) => {
    const file = new File([blob], fileName, { type: mimeType || blob.type || "application/octet-stream" });
    const isMobileLike = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent || "");
    if (isMobileLike && navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: "Kỷ niệm Tủ Sách" });
        return "shared";
      } catch (err) {
        if (err && err.name === "AbortError") return "cancelled";
      }
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => { try { URL.revokeObjectURL(url); } catch {} }, 8000);
    return "downloaded";
  };

  const html = `
    <div class="form-grid" style="gap:9px;">
      <div class="scope-switch-4" id="memModeSwitch" style="margin-bottom:0;">
        <button type="button" class="${activeMode === "all" ? "active" : ""}" data-mm="all">Toàn tủ</button>
        <button type="button" class="${activeMode === "timeline" ? "active" : ""}" data-mm="timeline">Hành trình</button>
        <button type="button" class="${activeMode === "month" ? "active" : ""}" data-mm="month">Tháng</button>
        <button type="button" class="${activeMode === "year" ? "active" : ""}" data-mm="year">Năm</button>
      </div>

      <div id="memPeriodPickerWrap" style="display:${activeMode === "month" || activeMode === "year" ? "flex" : "none"}; justify-content:space-between; align-items:center; gap:8px;">
        <span class="small-muted" id="memPeriodLabel">${activeMode === "month" ? "Chọn tháng tổng kết:" : "Chọn năm tổng kết:"}</span>
        <select class="sort-select mono" id="memMonthSel" style="display:${activeMode === "month" ? "" : "none"}; height:30px;">
          ${availMonths.map((ym) => `<option value="${esc(ym)}" ${ym === selectedMonth ? "selected" : ""}>${esc(fmtMonthVN(ym))}</option>`).join("")}
        </select>
        <select class="sort-select mono" id="memYearSel" style="display:${activeMode === "year" ? "" : "none"}; height:30px;">
          ${availYears.map((yr) => `<option value="${esc(yr)}" ${yr === selectedYear ? "selected" : ""}>Năm ${esc(yr)}</option>`).join("")}
        </select>
      </div>

      <div class="mem-card" id="memCard">
        <div class="mem-glow" id="memGlow"></div>
        <div class="mem-bars" id="memBars"></div>
        <div class="mem-bgm-bar" id="memBgmBar">
          <button type="button" class="mem-bgm-btn" id="memBgmToggleBtn" title="Bật / Tắt nhạc nền Demons">
            <span class="mem-bgm-eq" aria-hidden="true"><i></i><i></i><i></i></span>
            <span id="memBgmLabel">Demons · Piano</span>
          </button>
          <div style="display:flex; align-items:center; gap:5px; flex-shrink:0;">
            <button type="button" class="mem-bgm-upload" id="memBgmResetBtn" style="display:none;" title="Quay về bản Piano Demons">↺ Piano</button>
            <button type="button" class="mem-bgm-upload" id="memBgmPickBtn" title="Chọn file MP3 / M4A từ Tệp (Files) — lưu sẵn cho lần sau">+ Chọn MP3</button>
            <input type="file" id="memBgmFileIn" accept=".mp3,.m4a,.wav,.aac,.ogg,.flac" style="display:none;" />
          </div>
        </div>
        <div class="mem-body" id="memBody"></div>
        <div class="mem-footer">
          <span class="mono" id="memStepLabel">1 / 1</span>
          <span>Chạm trái / phải để chuyển · Giữ để dừng</span>
        </div>
        <div class="mem-log-overlay" id="memLogOverlay" aria-hidden="true">
          <div class="mem-log-head">
            <span class="mem-log-title">📜 Nhật ký mua &amp; rước sách (<span class="mono" id="memLogDateCount">0</span> mốc)</span>
            <div class="mem-log-head-btns">
              <button type="button" class="mem-log-mini-btn" id="memLogOrderBtn">↑↓ Từ đầu</button>
              <button type="button" class="mem-log-mini-btn" id="memLogCloseBtn">✕ Đóng</button>
            </div>
          </div>
          <div class="mem-log-list" id="memLogList"></div>
        </div>
      </div>

      <div class="mem-story-ctrl-bar" id="memStoryCtrlBar">
        <div class="mem-story-ctrl-left">
          <button type="button" class="btn btn-sm" id="memPlayPauseBtn" title="Phát hoặc tạm dừng trình chiếu">⏸ Tạm dừng</button>
          <button type="button" class="btn btn-sm mono" id="memSpeedBtn" title="Đổi tốc độ chuyển slide">Tốc độ: 1x</button>
        </div>
        <button type="button" class="btn btn-sm" id="memLogBtn" title="Mở nhật ký toàn bộ ngày mua &amp; đợt rước sách">📜 Nhật ký</button>
      </div>

      <div class="mem-export-status" id="memExportStatus">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
          <span class="mono" id="memExportText">Đang xử lý...</span>
          <button type="button" class="btn btn-sm" id="memExportCancelBtn" style="height:26px; font-size:11px;">Huỷ</button>
        </div>
        <div class="progress-track">
          <div class="progress-fill" id="memExportBar" style="width:0%"></div>
        </div>
        <div id="memExportReadyRow" style="display:none; gap:6px; justify-content:flex-end;">
          <button type="button" class="btn btn-sm btn-primary" id="memExportSaveNowBtn">Lưu Video về máy</button>
        </div>
      </div>

      <div class="mem-export-bar">
        <button type="button" class="btn btn-sm" id="memDownloadImgBtn">Tải ảnh slide (PNG)</button>
        <button type="button" class="btn btn-sm btn-primary" id="memDownloadVidBtn">Tải Video (có nhạc)</button>
      </div>
    </div>`;

  let rafId = null;
  let bgmPlayer = null;
  let onMemVis = null;
  let cleanupMemKey = null;
  let activeExportAbort = null;
  let readyVideoObj = null;

  openModal("Kỷ niệm & Tổng kết Tủ Sách", html, (body) => {
    const modeSwitch = body.querySelector("#memModeSwitch");
    const periodWrap = body.querySelector("#memPeriodPickerWrap");
    const periodLabel = body.querySelector("#memPeriodLabel");
    const monthSel = body.querySelector("#memMonthSel");
    const yearSel = body.querySelector("#memYearSel");
    const card = body.querySelector("#memCard");
    const barsEl = body.querySelector("#memBars");
    const bodyEl = body.querySelector("#memBody");
    const stepLbl = body.querySelector("#memStepLabel");
    const bgmBar = body.querySelector("#memBgmBar");
    const bgmToggleBtn = body.querySelector("#memBgmToggleBtn");
    const bgmLabelEl = body.querySelector("#memBgmLabel");
    const bgmPickBtn = body.querySelector("#memBgmPickBtn");
    const bgmResetBtn = body.querySelector("#memBgmResetBtn");
    const bgmFileIn = body.querySelector("#memBgmFileIn");
    const playPauseBtn = body.querySelector("#memPlayPauseBtn");
    const speedBtn = body.querySelector("#memSpeedBtn");
    const logBtn = body.querySelector("#memLogBtn");
    const logOverlay = body.querySelector("#memLogOverlay");
    const logListEl = body.querySelector("#memLogList");
    const logDateCountEl = body.querySelector("#memLogDateCount");
    const logOrderBtn = body.querySelector("#memLogOrderBtn");
    const logCloseBtn = body.querySelector("#memLogCloseBtn");

    if (logOverlay) {
      ["pointerdown", "pointerup", "click"].forEach((ev) => {
        logOverlay.addEventListener(ev, (e) => e.stopPropagation());
      });
    }

    const dlImgBtn = body.querySelector("#memDownloadImgBtn");
    const dlVidBtn = body.querySelector("#memDownloadVidBtn");
    const expStatus = body.querySelector("#memExportStatus");
    const expText = body.querySelector("#memExportText");
    const expBar = body.querySelector("#memExportBar");
    const expCancelBtn = body.querySelector("#memExportCancelBtn");
    const expReadyRow = body.querySelector("#memExportReadyRow");
    const expSaveNowBtn = body.querySelector("#memExportSaveNowBtn");

    if (bgmBar) {
      ["pointerdown", "pointerup", "click"].forEach((ev) => {
        bgmBar.addEventListener(ev, (e) => e.stopPropagation());
      });
    }

    bgmPlayer = createDemonsBgmPlayer(({ muted, label, isCustom }) => {
      if (!bgmToggleBtn || !bgmToggleBtn.isConnected) return;
      bgmToggleBtn.classList.toggle("is-muted", muted);
      if (bgmLabelEl) bgmLabelEl.textContent = muted ? "Đã tắt nhạc · Demons" : label;
      if (bgmResetBtn) bgmResetBtn.style.display = isCustom ? "" : "none";
      if (dlVidBtn && !activeExportAbort) {
        dlVidBtn.textContent = muted ? "Tải Video (im lặng)" : "Tải Video (có nhạc)";
      }
    });

    if (bgmToggleBtn) {
      bgmToggleBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        SFX.filter();
        bgmPlayer.toggleMute();
      });
    }

    if (bgmPickBtn && bgmFileIn) {
      bgmPickBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        ensureAudioCtx(true);
        SFX.tap();
        bgmFileIn.click();
      });
    }

    if (bgmResetBtn) {
      bgmResetBtn.addEventListener("click", async (e) => {
        e.stopPropagation();
        SFX.undo();
        await bgmPlayer.resetToPiano();
        showToast("Đã chuyển lại bản Piano Demons.");
      });
    }

    if (bgmFileIn) {
      bgmFileIn.addEventListener("change", async (e) => {
        const f = e.target.files?.[0];
        e.target.value = "";
        if (!f) return;
        showToast("Đang nạp file nhạc...");
        const ok = await bgmPlayer.setCustomFile(f);
        if (ok) {
          SFX.success();
          showToast("Đã ghép file MP3 gốc vào Kỷ niệm (tự lưu trên máy)!");
        } else {
          SFX.error();
          showToast("File này chưa đọc được — thử file .mp3 hoặc .m4a chuẩn nhé!");
        }
      });
    }

    bgmPlayer.start();

    let slides = [];
    let barFills = [];
    let curIdx = 0;
    let slideProg = 0;
    let userPaused = false;
    let holdPaused = false;
    let logOpen = false;
    let logDesc = false;
    let speedIdx = 0;
    const SPEED_MODES = [
      { label: "1x", mult: 1 },
      { label: "1.5x", mult: 1.5 },
      { label: "Chậm", mult: 0.6 },
    ];
    let lastTs = performance.now();
    const SLIDE_DUR = 4.6;
    const isStoryPaused = () => userPaused || holdPaused || logOpen;

    const syncPlayBtnUI = () => {
      if (!playPauseBtn) return;
      playPauseBtn.textContent = userPaused ? "▶ Phát tiếp" : "⏸ Tạm dừng";
      playPauseBtn.classList.toggle("is-active", userPaused);
    };

    const renderChronoHaulLog = () => {
      if (!logListEl) return;
      const byDay = new Map();
      const ensureDay = (dateKey) => {
        if (!byDay.has(dateKey)) {
          byDay.set(dateKey, { date: dateKey, volCount: 0, giftQty: 0, spent: 0, tags: new Set(), seriesMap: new Map(), gifts: [] });
        }
        return byDay.get(dateKey);
      };
      allVols.filter((x) => x.inMemory).forEach((x) => {
        const d = ensureDay(x.date);
        d.volCount += 1;
        d.spent += Number(x.vol.paidPrice) || 0;
        if (x.memoryTag) d.tags.add(x.memoryTag);
        const sid = x.series.id;
        if (!d.seriesMap.has(sid)) d.seriesMap.set(sid, { series: x.series, vols: [] });
        d.seriesMap.get(sid).vols.push(x.vol);
      });
      allGifts.filter((x) => x.inMemory).forEach((x) => {
        const d = ensureDay(x.date);
        const qty = Math.max(1, Number(x.gift.quantity) || 1);
        d.giftQty += qty;
        d.spent += Math.max(0, Number(x.gift.price) || 0);
        d.gifts.push({ group: x.group, gift: x.gift, qty });
      });

      const entries = [...byDay.values()].sort((a, b) =>
        logDesc ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date)
      );
      if (logDateCountEl) logDateCountEl.textContent = String(entries.length);
      if (!entries.length) {
        logListEl.innerHTML = `<div style="text-align:center; padding:26px 10px; font-size:12px; opacity:0.78;">Chưa có mốc ngày mua nào được ghi nhận (các cuốn đánh dấu "Mua từ trước" được tách riêng khỏi nhật ký hành trình).</div>`;
        return;
      }
      const legacyCount = allVols.filter((x) => !x.inMemory).length + allGifts.filter((x) => !x.inMemory).length;
      const rowsHtml = entries
        .map((d) => {
          const sLines = [...d.seriesMap.values()]
            .sort((a, b) => b.vols.length - a.vols.length)
            .map((r) => `${esc(r.series.title)} (${esc(formatVolNumsShort(r.vols))})`);
          const gLines = d.gifts.map(
            (gItem) => `🎁 ${esc(gItem.gift.name)}${gItem.qty > 1 ? ` ×${gItem.qty}` : ""} (${esc(gItem.group.title)})`
          );
          const countParts = [];
          if (d.volCount > 0) countParts.push(`+${d.volCount} cuốn`);
          if (d.giftQty > 0) countParts.push(`+${d.giftQty} quà`);
          const tagsHtml = [...d.tags].length
            ? `<div class="mem-log-tags">${[...d.tags].map((tg) => `<span class="mem-log-tag">${esc(tg)}</span>`).join("")}</div>`
            : "";
          return `
            <div class="mem-log-entry">
              <div class="mem-log-entry-top">
                <span class="mem-log-date mono">${esc(fmtDateVN(d.date))}</span>
                <span class="mono" style="opacity:0.86;">${esc(countParts.join(" · "))}${d.spent > 0 ? ` · ${fmtMoney(d.spent)}` : ""}</span>
              </div>
              <div class="mem-log-items">${[...sLines, ...gLines].join(" · ")}</div>
              ${tagsHtml}
            </div>`;
        })
        .join("");
      const legacyNote = legacyCount > 0
        ? `<div class="mono" style="font-size:10.5px; opacity:0.62; text-align:center; padding:4px 0 2px;">Ngoài ra còn ${legacyCount} cuốn/quà "Mua từ trước".</div>`
        : "";
      logListEl.innerHTML = rowsHtml + legacyNote;
    };

    const setLogOpen = (nextOpen) => {
      logOpen = Boolean(nextOpen);
      if (logOverlay) {
        logOverlay.classList.toggle("open", logOpen);
        logOverlay.setAttribute("aria-hidden", logOpen ? "false" : "true");
      }
      if (logBtn) logBtn.classList.toggle("is-active", logOpen);
      if (logOpen) {
        renderChronoHaulLog();
        stopStoryTick();
      } else {
        ensureStoryTick();
      }
    };

    const renderSlide = (idx) => {
      if (!slides.length) return;
      curIdx = Math.max(0, Math.min(slides.length - 1, idx));
      slideProg = 0;
      const sl = slides[curIdx];
      card.style.setProperty("--mem-rgb", sl.rgb);
      stepLbl.textContent = `${curIdx + 1} / ${slides.length}`;
      bodyEl.innerHTML = `
        <div class="mem-eyebrow mono">${esc(sl.eyebrow)}</div>
        <div class="mem-title">${esc(sl.title)}</div>
        ${sl.mediaHtml}
        <div class="mem-sub">${esc(sl.sub)}</div>
        <div class="mem-stat-pills">
          ${sl.pills.map((p) => `<span class="mem-pill mono">${esc(p)}</span>`).join("")}
        </div>`;
      bodyEl.style.animation = "none";
      void bodyEl.offsetWidth;
      bodyEl.style.animation = "";

      barFills.forEach((f, i) => {
        f.style.width = i < curIdx ? "100%" : "0%";
      });
    };

    const loadCurrentDeck = () => {
      periodWrap.style.display = activeMode === "month" || activeMode === "year" ? "flex" : "none";
      periodLabel.textContent = activeMode === "month" ? "Chọn tháng tổng kết:" : "Chọn năm tổng kết:";
      monthSel.style.display = activeMode === "month" ? "" : "none";
      yearSel.style.display = activeMode === "year" ? "" : "none";

      slides =
        activeMode === "timeline"
          ? buildTimelineSlides()
          : activeMode === "month"
          ? buildMonthSlides(selectedMonth)
          : activeMode === "year"
          ? buildYearSlides(selectedYear)
          : buildAllSlides();

      barsEl.innerHTML = slides.map(() => `<div class="mem-bar-track"><div class="mem-bar-fill"></div></div>`).join("");
      barFills = [...barsEl.querySelectorAll(".mem-bar-fill")];
      userPaused = false;
      holdPaused = false;
      syncPlayBtnUI();
      lastTs = performance.now();
      renderSlide(0);
    };

    // 1) Tải ảnh PNG HD (1080x1920 chuẩn Story) của slide đang xem
    if (dlImgBtn) {
      dlImgBtn.addEventListener("click", async () => {
        if (!slides.length) return;
        dlImgBtn.disabled = true;
        const oldTxt = dlImgBtn.textContent;
        dlImgBtn.textContent = "Đang tạo ảnh...";
        try {
          const sl = slides[curIdx];
          const imgMap = await preloadDeckImages([sl]);
          const cv = document.createElement("canvas");
          cv.width = 1080;
          cv.height = 1920;
          const ctx = cv.getContext("2d");
          drawMemorySlideFrame(ctx, 1080, 1920, sl, curIdx, slides.length, 1, imgMap, 1);
          const blob = await new Promise((res) => cv.toBlob(res, "image/png"));
          releaseCanvas(cv);
          if (!blob) throw new Error("Không tạo được ảnh");
          const fname = `ky-niem-tu-sach-${activeMode}-${curIdx + 1}.png`;
          const outcome = await saveOrShareBlob(blob, fname, "image/png");
          SFX.shutter();
          if (outcome === "shared") showToast("Đã mở chia sẻ / lưu ảnh vào máy!");
          else if (outcome === "downloaded") showToast(`Đã tải ảnh Story (${fname})!`);
        } catch (err) {
          SFX.error();
          showToast("Chưa xuất được ảnh: " + (err?.message || "lỗi không xác định"));
        } finally {
          dlImgBtn.disabled = false;
          dlImgBtn.textContent = oldTxt;
        }
      });
    }

    // 2) Xuất toàn bộ Kỷ niệm thành Video (720x1280 @ 30fps kèm nhạc Demons!)
    const setExportNavLocked = (locked) => {
      if (modeSwitch) modeSwitch.querySelectorAll("button").forEach((b) => { b.disabled = locked; });
      if (monthSel) monthSel.disabled = locked;
      if (yearSel) yearSel.disabled = locked;
    };
    const finishExportUI = () => {
      activeExportAbort = null;
      setExportNavLocked(false);
      if (dlVidBtn) {
        dlVidBtn.disabled = false;
        dlVidBtn.textContent = bgmPlayer && bgmPlayer.isMuted() ? "Tải Video (im lặng)" : "Tải Video (có nhạc)";
      }
      if (dlImgBtn) dlImgBtn.disabled = false;
    };

    if (expCancelBtn) {
      expCancelBtn.addEventListener("click", () => {
        if (typeof activeExportAbort === "function") {
          activeExportAbort();
        } else {
          expStatus.classList.remove("show");
          readyVideoObj = null;
        }
      });
    }

    if (expSaveNowBtn) {
      expSaveNowBtn.addEventListener("click", async () => {
        if (!readyVideoObj) return;
        const outcome = await saveOrShareBlob(readyVideoObj.blob, readyVideoObj.fileName, readyVideoObj.mimeType);
        if (outcome === "shared") showToast("Đã mở bảng Lưu Video vào Ảnh!");
        else if (outcome === "downloaded") showToast(`Đã tải ${readyVideoObj.fileName}!`);
      });
    }

    if (dlVidBtn) {
      dlVidBtn.addEventListener("click", async () => {
        if (!slides.length || activeExportAbort) return;
        if (typeof MediaRecorder === "undefined") {
          showToast("Trình duyệt máy này chưa hỗ trợ xuất Video — dùng nút Tải ảnh slide (PNG) nhé!");
          return;
        }
        const cv = document.createElement("canvas");
        cv.width = 720;
        cv.height = 1280;
        if (typeof cv.captureStream !== "function") {
          showToast("Trình duyệt chưa hỗ trợ captureStream — dùng nút Tải ảnh slide (PNG) nhé!");
          return;
        }

        const mimeCandidates = [
          "video/mp4;codecs=avc1.42E01E,mp4a.40.2",
          "video/mp4",
          "video/webm;codecs=vp9,opus",
          "video/webm;codecs=vp8,opus",
          "video/webm",
        ];
        const chosenMime = mimeCandidates.find((m) => {
          try { return MediaRecorder.isTypeSupported(m); } catch { return false; }
        }) || "";

        setExportNavLocked(true);
        dlVidBtn.disabled = true;
        dlImgBtn.disabled = true;
        dlVidBtn.textContent = "Đang xuất Video...";
        readyVideoObj = null;
        expReadyRow.style.display = "none";
        expCancelBtn.textContent = "Huỷ";
        expStatus.classList.add("show");
        expText.textContent = "Đang nạp ảnh bìa...";
        expBar.style.width = "4%";

        let aborted = false;
        let recRaf = null;
        let recorder = null;
        let vStream = null;

        activeExportAbort = () => {
          aborted = true;
          releaseCanvas(cv);
          expStatus.classList.remove("show");
          finishExportUI();
          showToast("Đã huỷ xuất Video.");
        };

        const deckSnap = [...slides];
        const imgMap = await preloadDeckImages(deckSnap);
        if (aborted || !card.isConnected) {
          releaseCanvas(cv);
          if (!aborted) {
            expStatus.classList.remove("show");
            finishExportUI();
          }
          return;
        }

        const ctx = cv.getContext("2d");
        vStream = cv.captureStream(30);
        const aStream = bgmPlayer ? bgmPlayer.attachRecorderDest() : null;
        const tracks = [...vStream.getVideoTracks()];
        if (aStream && aStream.getAudioTracks().length) {
          tracks.push(...aStream.getAudioTracks());
        }
        const combinedStream = new MediaStream(tracks);

        const chunks = [];
        try {
          recorder = chosenMime
            ? new MediaRecorder(combinedStream, { mimeType: chosenMime, videoBitsPerSecond: 3200000 })
            : new MediaRecorder(combinedStream);
        } catch {
          try {
            recorder = new MediaRecorder(combinedStream);
          } catch (err) {
            if (bgmPlayer) bgmPlayer.detachRecorderDest();
            if (vStream) vStream.getTracks().forEach((t) => { try { t.stop(); } catch {} });
            releaseCanvas(cv);
            expStatus.classList.remove("show");
            finishExportUI();
            showToast("Không khởi tạo được bộ ghi Video trên trình duyệt này.");
            return;
          }
        }

        const actualMime = recorder.mimeType || chosenMime || "video/mp4";
        const ext = actualMime.includes("mp4") ? "mp4" : "webm";
        const fileName = `ky-niem-tu-sach-${activeMode}-${todayISO()}.${ext}`;

        recorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) chunks.push(ev.data);
        };

        let recHiddenAt = 0;
        let recPausedMs = 0;
        const onRecVis = () => {
          if (aborted) return;
          if (document.hidden) {
            recHiddenAt = performance.now();
            try { if (recorder && recorder.state === "recording" && typeof recorder.pause === "function") recorder.pause(); } catch {}
          } else if (recHiddenAt > 0) {
            recPausedMs += performance.now() - recHiddenAt;
            recHiddenAt = 0;
            try { if (recorder && recorder.state === "paused" && typeof recorder.resume === "function") recorder.resume(); } catch {}
          }
        };
        document.addEventListener("visibilitychange", onRecVis);

        const cleanupTracks = () => {
          document.removeEventListener("visibilitychange", onRecVis);
          if (recRaf !== null) { cancelAnimationFrame(recRaf); recRaf = null; }
          if (bgmPlayer) bgmPlayer.detachRecorderDest();
          vStream.getTracks().forEach((t) => { try { t.stop(); } catch {} });
          releaseCanvas(cv);
        };

        activeExportAbort = () => {
          aborted = true;
          cleanupTracks();
          try { if (recorder && recorder.state !== "inactive") recorder.stop(); } catch {}
          expStatus.classList.remove("show");
          finishExportUI();
          showToast("Đã huỷ xuất Video.");
        };

        recorder.onstop = () => {
          cleanupTracks();
          if (aborted) return;
          const blob = new Blob(chunks, { type: actualMime });
          finishExportUI();
          if (!blob.size) {
            expStatus.classList.remove("show");
            showToast("Xuất Video bị rỗng — thử lại hoặc dùng Tải ảnh PNG nhé!");
            return;
          }
          readyVideoObj = { blob, fileName, mimeType: actualMime };
          const mb = (blob.size / (1024 * 1024)).toFixed(1);
          expBar.style.width = "100%";
          expText.textContent = `✓ Video đã xong (${mb} MB · ${ext.toUpperCase()})`;
          expCancelBtn.textContent = "Đóng";
          expReadyRow.style.display = "flex";
          SFX.success();
          const isMobileLike = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent || "");
          if (!isMobileLike) {
            saveOrShareBlob(blob, fileName, actualMime);
            showToast(`Đã tải Video Kỷ niệm (${fileName})!`);
          } else {
            showToast("Video đã xong — bấm nút 'Lưu Video về máy' bên dưới!");
          }
        };

        const perSlideMs = 3400;
        const totalMs = deckSnap.length * perSlideMs;
        const tStart = performance.now();
        recorder.start(250);

        const stepRec = (now) => {
          if (aborted || !card.isConnected) {
            if (!aborted && activeExportAbort) activeExportAbort();
            return;
          }
          if (document.hidden) {
            recRaf = requestAnimationFrame(stepRec);
            return;
          }
          const elapsed = Math.max(0, now - tStart - recPausedMs);
          const idx = Math.min(deckSnap.length - 1, Math.floor(elapsed / perSlideMs));
          const localMs = elapsed - idx * perSlideMs;
          const prog = Math.max(0, Math.min(1, localMs / perSlideMs));
          const enterA = Math.min(1, localMs / 420);

          drawMemorySlideFrame(ctx, 720, 1280, deckSnap[idx], idx, deckSnap.length, prog, imgMap, enterA);

          const pct = Math.min(99, Math.round((elapsed / totalMs) * 100));
          expBar.style.width = `${pct}%`;
          expText.textContent = `Đang ghi slide ${idx + 1}/${deckSnap.length} (${pct}%)...`;

          if (elapsed >= totalMs) {
            try { if (recorder && recorder.state !== "inactive") recorder.stop(); } catch {}
            return;
          }
          recRaf = requestAnimationFrame(stepRec);
        };
        recRaf = requestAnimationFrame(stepRec);
      });
    }

    modeSwitch.addEventListener("click", (e) => {
      const btn = (e.target && e.target.closest ? e.target.closest("button[data-mm]") : null);
      if (!btn || btn.dataset.mm === activeMode) return;
      activeMode = btn.dataset.mm;
      modeSwitch.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b === btn));
      SFX.filter();
      loadCurrentDeck();
    });

    monthSel.addEventListener("change", () => {
      selectedMonth = monthSel.value;
      SFX.filter();
      loadCurrentDeck();
    });

    yearSel.addEventListener("change", () => {
      selectedYear = yearSel.value;
      SFX.filter();
      loadCurrentDeck();
    });

    const stopStoryTick = () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const tick = (now) => {
      if (!card.isConnected || isStoryPaused() || document.hidden) {
        rafId = null;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.004, (now - lastTs) / 1000));
      lastTs = now;
      if (barFills[curIdx]) {
        slideProg += (dt * SPEED_MODES[speedIdx].mult) / SLIDE_DUR;
        if (slideProg >= 1) {
          if (curIdx < slides.length - 1) {
            renderSlide(curIdx + 1);
          } else {
            slideProg = 1;
            barFills[curIdx].style.width = "100%";
            userPaused = true;
            syncPlayBtnUI();
            rafId = null;
            return;
          }
        } else {
          barFills[curIdx].style.width = `${(slideProg * 100).toFixed(1)}%`;
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    const ensureStoryTick = () => {
      if (rafId !== null || isStoryPaused() || document.hidden || !card.isConnected) return;
      lastTs = performance.now();
      rafId = requestAnimationFrame(tick);
    };

    if (playPauseBtn) {
      playPauseBtn.addEventListener("click", () => {
        SFX.filter();
        if (userPaused && curIdx >= slides.length - 1 && slideProg >= 1) {
          userPaused = false;
          syncPlayBtnUI();
          renderSlide(0);
        } else {
          userPaused = !userPaused;
          syncPlayBtnUI();
        }
        if (isStoryPaused()) stopStoryTick();
        else ensureStoryTick();
      });
    }

    if (speedBtn) {
      speedBtn.addEventListener("click", () => {
        speedIdx = (speedIdx + 1) % SPEED_MODES.length;
        speedBtn.textContent = `Tốc độ: ${SPEED_MODES[speedIdx].label}`;
        SFX.filter();
      });
    }

    if (logBtn) {
      logBtn.addEventListener("click", () => {
        SFX.openBook();
        setLogOpen(!logOpen);
      });
    }
    if (logCloseBtn) {
      logCloseBtn.addEventListener("click", () => {
        SFX.close();
        setLogOpen(false);
      });
    }
    if (logOrderBtn) {
      logOrderBtn.addEventListener("click", () => {
        logDesc = !logDesc;
        logOrderBtn.textContent = logDesc ? "↑↓ Mới nhất" : "↑↓ Từ đầu";
        SFX.filter();
        renderChronoHaulLog();
      });
    }

    onMemVis = () => {
      if (document.hidden) stopStoryTick();
      else ensureStoryTick();
    };
    document.addEventListener("visibilitychange", onMemVis);

    let memDownAt = 0;
    let memDownX = 0;
    let memDownY = 0;
    let memDownId = null;

    card.addEventListener("pointerdown", (e) => {
      if (logOpen) return;
      memDownAt = performance.now();
      memDownX = e.clientX;
      memDownY = e.clientY;
      memDownId = e.pointerId;
      holdPaused = true;
      stopStoryTick();
    });
    card.addEventListener("pointerup", (e) => {
      if (logOpen) return;
      const heldMs = performance.now() - memDownAt;
      const movedDist = Math.hypot(e.clientX - memDownX, e.clientY - memDownY);
      const isQuickTap = e.pointerId === memDownId && heldMs < 250 && movedDist < 12;
      memDownId = null;
      holdPaused = false;
      if (isQuickTap) {
        const rect = card.getBoundingClientRect();
        const relX = (e.clientX - rect.left) / Math.max(1, rect.width);
        if (relX < 0.34) {
          SFX.filter();
          renderSlide(curIdx > 0 ? curIdx - 1 : 0);
        } else {
          SFX.filter();
          if (curIdx < slides.length - 1) renderSlide(curIdx + 1);
          else renderSlide(0);
        }
      }
      ensureStoryTick();
    });
    card.addEventListener("pointercancel", () => {
      memDownId = null;
      holdPaused = false;
      ensureStoryTick();
    });

    const onMemKey = (e) => {
      if (!card.isConnected) return;
      if (e.target && e.target.closest && e.target.closest("input, select, textarea")) return;
      if (e.key === "Escape" && logOpen) {
        e.preventDefault();
        e.stopPropagation();
        setLogOpen(false);
        return;
      }
      if (logOpen) return;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        SFX.filter();
        renderSlide(curIdx > 0 ? curIdx - 1 : 0);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        SFX.filter();
        if (curIdx < slides.length - 1) renderSlide(curIdx + 1);
        else renderSlide(0);
      } else if (e.key === " ") {
        e.preventDefault();
        if (userPaused && curIdx >= slides.length - 1 && slideProg >= 1) {
          userPaused = false;
          renderSlide(0);
        } else {
          userPaused = !userPaused;
        }
        syncPlayBtnUI();
        if (isStoryPaused()) stopStoryTick();
        else ensureStoryTick();
      }
    };
    document.addEventListener("keydown", onMemKey);

    modeSwitch.addEventListener("click", () => setTimeout(ensureStoryTick, 0));
    monthSel.addEventListener("change", () => setTimeout(ensureStoryTick, 0));
    yearSel.addEventListener("change", () => setTimeout(ensureStoryTick, 0));

    loadCurrentDeck();
    ensureStoryTick();
    cleanupMemKey = () => document.removeEventListener("keydown", onMemKey);
  }, () => {
    if (typeof cleanupMemKey === "function") {
      cleanupMemKey();
      cleanupMemKey = null;
    }
    if (onMemVis) {
      document.removeEventListener("visibilitychange", onMemVis);
      onMemVis = null;
    }
    if (typeof activeExportAbort === "function") activeExportAbort();
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (bgmPlayer) {
      bgmPlayer.stop();
      bgmPlayer = null;
    }
    readyVideoObj = null;
  });
}
/* ============================================================
   2. LẬT BÌA 3D NHƯ CẦM SÁCH THẬT (CHỐNG NHÁY 100% TRÊN IOS SAFARI)
   ============================================================ */
async function openVolumeBookFlip(seriesId, sectionId, volId, opts = {}) {
  if (typeof ensureCabMemStyles === "function") ensureCabMemStyles();
  const modalTok = claimModalOpenToken();
  const s = state.series.find((x) => x.id === seriesId);
  const sec = s ? (s.sections || []).find((x) => x.id === sectionId) : null;
  if (!s || !sec) return;

  const sortedVols = [...(sec.volumes || [])].sort((a, b) => (Number(a.number) || 0) - (Number(b.number) || 0));
  const curIdx = sortedVols.findIndex((x) => x.id === volId);
  const v = sortedVols[curIdx];
  if (!v) return openSectionDetail(seriesId, sectionId);

  const prevVol = curIdx > 0 ? sortedVols[curIdx - 1] : null;
  const nextVol = curIdx < sortedVols.length - 1 ? sortedVols[curIdx + 1] : null;
  await ensureImgKeysLoaded([v.image, s.cover, prevVol?.image, nextVol?.image]);
  if (!isModalOpenTokenCurrent(modalTok)) return;

  const coverImg = resolveImg(v.image) || resolveImg(s.cover);
  const specialLbl = getSpecialBadgeLabel(sec, v);
  const holo = specialLbl === "LIMITED";
  const cp = Number(v.coverPrice) || 0;
  const pp = Number(v.paidPrice) || 0;
  const discPct = cp > 0 && pp <= cp ? Math.round(((cp - pp) / cp) * 100) : 0;

  const frontHtml = coverImg
    ? `<img src="${esc(coverImg)}" alt="Tập ${esc(v.number)}" />
       ${specialLbl ? `<span class="holo-pill ${specialLbl === "BOXSET" ? "is-boxset-pill" : ""} mono">${specialLbl}</span>` : ""}`
    : `<div class="typo-cover" style="border-left-color:${pubColorVar(s.publisher)}; height:100%;">
         <div class="typo-pub mono">${esc(s.publisher)}${s.distributor ? ` · ${esc(s.distributor)}` : ""}</div>
         <div class="typo-title" style="font-size:15px;">${esc(s.title)}<br/><span class="mono" style="font-size:13px; color:var(--accent);">Tập ${esc(v.number)}</span></div>
         <div class="typo-cat mono">${esc(sec.name)}</div>
       </div>`;

  const stampName = s.spineLabelMode === "dist" && s.distributor ? s.distributor : (s.publisher || "TỦ SÁCH");
  const exOwner = (state.exLibrisOwner || "").trim();
  const startOpen = Boolean(opts && opts.startOpen);
  const html = `
    <div class="crumb-bar">
      <button type="button" class="btn btn-sm" id="flipBackSecBtn">← ${esc(sec.name.slice(0, 22))}</button>
      <div style="display:flex; gap:5px;">
        <button type="button" class="btn btn-sm" id="flipPrevBtn" ${prevVol ? "" : "disabled"}>‹ T.${prevVol ? esc(prevVol.number) : ""}</button>
        <button type="button" class="btn btn-sm" id="flipNextBtn" ${nextVol ? "" : "disabled"}>T.${nextVol ? esc(nextVol.number) : ""} ›</button>
      </div>
    </div>

    <div class="flip3d-stage">
      <div class="flip3d-book${startOpen ? " is-open" : ""}" id="flip3dBook">
        <div class="flip3d-page">
          <div>
            <div class="flip3d-colophon-head">
              <div class="flip3d-colophon-pub mono">${esc(s.publisher)} · ${esc(sec.name)}</div>
              <div class="flip3d-colophon-title">${esc(s.title)} — ${esc(v.title || `Tập ${v.number}`)}</div>
            </div>
            <div class="flip3d-colophon-rows">
              ${
                s.distributor
                  ? `<div class="flip3d-row">
                       <span>Phát hành</span>
                       <strong>${esc(s.distributor)}</strong>
                     </div>`
                  : ""
              }
              <div class="flip3d-row">
                <span>Ngày mua</span>
                <strong class="mono" id="flipColophonDate">${!v.isLegacy ? esc(fmtDateVNShort(v.date)) : "Mua từ trước"}</strong>
              </div>
              <div class="flip3d-row">
                <span>Giá bìa</span>
                <strong class="mono">${fmtMoney(cp)}</strong>
              </div>
              <div class="flip3d-row">
                <span>Thực chi</span>
                <strong class="mono">${fmtMoney(pp)}${discPct > 0 ? ` (-${discPct}%)` : ""}</strong>
              </div>
              <div class="flip3d-row">
                <span>Trạng thái đọc</span>
                <strong style="color:${v.isRead ? "var(--forest)" : "var(--muted)"};">${v.isRead ? "✓ Đã đọc" : "Chưa đọc"}</strong>
              </div>
              ${v.memoryTag ? `<div class="flip3d-row"><span>Kỷ niệm</span><strong>${esc(v.memoryTag)}</strong></div>` : ""}
            </div>
            ${v.note ? `<div class="flip3d-note-box">${esc(v.note)}</div>` : ""}
          </div>
          <button type="button" class="flip3d-stamp mono is-editable" id="flipExLibrisStampBtn" title="Chạm để đặt tên chủ nhân dấu sách Ex Libris">
            <span>${esc(stampName.toUpperCase())}</span>
            <span class="flip3d-stamp-hint">✎ ${exOwner ? esc(exOwner) : "Đặt tên Ex Libris"}</span>
          </button>
        </div>

        <div class="flip3d-cover">
          <div class="flip3d-front ${holo ? "is-holo" : ""}">${frontHtml}</div>
          <div class="flip3d-back">
            <div class="mono" style="font-size:10px; letter-spacing:0.08em; text-transform:uppercase; opacity:0.7;">EX LIBRIS</div>
            <div style="font-size:13px; font-weight:700; margin:6px 0 2px;">${esc(exOwner || "Tủ Sách")}</div>
            ${exOwner ? `<div class="mono" style="font-size:9px; opacity:0.62; margin-bottom:4px;">TỦ SÁCH</div>` : ""}
            <div style="font-size:11px; opacity:0.85;">${esc(s.title)}</div>
            <div class="mono" style="font-size:10.5px; margin-top:6px; opacity:0.75;">Tập ${esc(v.number)} · ${esc(s.publisher)}</div>
            ${s.distributor ? `<div class="mono" style="font-size:10px; margin-top:3px; opacity:0.72;">NPH: ${esc(s.distributor)}</div>` : ""}
          </div>
        </div>
      </div>
      <div class="flip3d-hint" id="flip3dHint">${startOpen ? "Chạm lần nữa để gập bìa lại ↺" : "Chạm bìa để lật mở 3D ↻ · Vuốt ngang để qua tập"}</div>
    </div>

    <div class="modal-actions" style="justify-content:space-between; flex-wrap:wrap;">
      <div style="display:flex; gap:6px; flex-wrap:wrap;">
        <label class="btn btn-sm" style="margin:0;">
          ${v.image ? "Sửa ảnh" : "Thêm ảnh"}
          <input type="file" id="flipPhotoInput" accept="image/*" style="display:none;" />
        </label>
        ${coverImg ? `<button type="button" class="btn btn-sm" id="flipZoomBtn">🔍 Phóng to</button>` : ""}
        <button type="button" class="btn btn-sm ${v.isRead ? "btn-primary" : ""}" id="flipQuickReadBtn">${v.isRead ? "✓ Đã đọc" : "○ Đánh dấu đọc"}</button>
        <button type="button" class="btn btn-sm" id="flipQuickNoteBtn">✎ Ghi chú</button>
      </div>
      <div style="display:flex; gap:6px;">
        <button type="button" class="btn btn-sm" id="flipToggleBtn">${startOpen ? "Gập bìa lại" : "Lật mở bìa"}</button>
        <button type="button" class="btn btn-sm btn-primary" id="flipEditBtn">Sửa tập</button>
      </div>
    </div>`;

  let cleanupFlipKey = null;
  openModal(`${s.title} — ${v.title || `Tập ${v.number}`}`, html, (body) => {
    const bookEl = body.querySelector("#flip3dBook");
    const hintEl = body.querySelector("#flip3dHint");
    const toggleBtn = body.querySelector("#flipToggleBtn");

    const fbRgb = pubFallbackRGB(s.publisher);
    body.classList.add("has-ambient");
    body.style.setProperty("--amb-rgb", fbRgb.join(","));
    if (coverImg) {
      extractDominantColor(coverImg, s.publisher).then((rgb) => {
        if (body.isConnected) body.style.setProperty("--amb-rgb", rgb.join(","));
      });
    }

    const setFlipped = (open) => {
      bookEl.classList.toggle("is-open", open);
      toggleBtn.textContent = open ? "Gập bìa lại" : "Lật mở bìa";
      hintEl.textContent = open ? "Chạm lần nữa để gập bìa lại ↺" : "Chạm vào bìa sách để lật mở 3D ↻";
      if (open) SFX.shelfPull();
      else SFX.close();
    };

    bookEl.addEventListener("click", () => {
      if (bookEl._swipedRecently) return;
      setFlipped(!bookEl.classList.contains("is-open"));
    });
    toggleBtn.addEventListener("click", () => setFlipped(!bookEl.classList.contains("is-open")));

    // Vuốt ngang trái/phải trên điện thoại để chuyển tập trước/sau mượt mà
    const stageEl = body.querySelector(".flip3d-stage");
    if (stageEl) {
      let sx = 0, sy = 0, tracking = false;
      stageEl.addEventListener("pointerdown", (ev) => {
        sx = ev.clientX;
        sy = ev.clientY;
        tracking = true;
      }, { passive: true });
      stageEl.addEventListener("pointerup", (ev) => {
        if (!tracking) return;
        tracking = false;
        const dx = ev.clientX - sx;
        const dy = ev.clientY - sy;
        if (Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy) * 1.35) {
          bookEl._swipedRecently = true;
          setTimeout(() => { bookEl._swipedRecently = false; }, 180);
          if (dx < 0 && nextVol) {
            if (typeof SFX.pageFlip === "function") SFX.pageFlip(); else SFX.openBook();
            openVolumeBookFlip(seriesId, sectionId, nextVol.id);
          } else if (dx > 0 && prevVol) {
            if (typeof SFX.pageFlip === "function") SFX.pageFlip(); else SFX.openBook();
            openVolumeBookFlip(seriesId, sectionId, prevVol.id);
          }
        }
      }, { passive: true });
    }

    body.querySelector("#flipZoomBtn")?.addEventListener("click", () => {
      if (!coverImg || typeof openImageLightbox !== "function") return;
      SFX.openBook();
      openImageLightbox(coverImg, `${s.title} — ${v.title || `Tập ${v.number}`}`, () =>
        openVolumeBookFlip(seriesId, sectionId, volId, { startOpen: bookEl.classList.contains("is-open") })
      );
    });

    const exStampBtn = body.querySelector("#flipExLibrisStampBtn");
    if (exStampBtn) {
      ["pointerdown", "pointerup"].forEach((ev) => exStampBtn.addEventListener(ev, (e) => e.stopPropagation()));
      exStampBtn.addEventListener("click", async (e) => {
        e.stopPropagation();
        const nextOwner = await appPrompt(
          "Nhập tên chủ sở hữu hiển thị trên trang Ex Libris của mọi cuốn sách 3D (để trống để dùng mặc định):",
          state.exLibrisOwner || "",
          { title: "Dấu sách Ex Libris" }
        );
        if (nextOwner === null) return;
        pushUndo("đổi tên dấu sách Ex Libris");
        state.exLibrisOwner = nextOwner.trim();
        saveState();
        SFX.pop();
        openVolumeBookFlip(seriesId, sectionId, volId, { startOpen: true });
        showToast(state.exLibrisOwner ? `Đã cập nhật Ex Libris: ${state.exLibrisOwner}` : "Đã đặt lại Ex Libris mặc định.");
      });
    }

    body.querySelector("#flipQuickReadBtn")?.addEventListener("click", (ev) => {
      pushUndo(`đổi trạng thái đọc Tập ${v.number} (${s.title})`);
      v.isRead = !v.isRead;
      v.readDate = v.isRead ? todayISO() : "";
      saveState();
      renderBooks({ skipAnim: true, preserveScroll: true });
      if (v.isRead) {
        SFX.pop();
        spawnCelebrationFromEl(ev.currentTarget, 10);
      } else {
        SFX.filter();
      }
      openVolumeBookFlip(seriesId, sectionId, volId);
    });

    body.querySelector("#flipQuickNoteBtn")?.addEventListener("click", async () => {
      const nextNote = await appPrompt(`Ghi chú nhanh cho Tập ${v.number} (${s.title}):`, v.note || "", { title: "Ghi chú & Kỷ niệm tập" });
      if (nextNote === null) return;
      pushUndo(`sửa ghi chú Tập ${v.number} (${s.title})`);
      v.note = nextNote.trim();
      saveState();
      SFX.pop();
      openVolumeBookFlip(seriesId, sectionId, volId);
    });

    body.querySelector("#flipBackSecBtn").addEventListener("click", () => openSectionDetail(seriesId, sectionId));
    if (prevVol) {
      body.querySelector("#flipPrevBtn").addEventListener("click", () => { SFX.openBook(); openVolumeBookFlip(seriesId, sectionId, prevVol.id); });
    }
    if (nextVol) {
      body.querySelector("#flipNextBtn").addEventListener("click", () => { SFX.openBook(); openVolumeBookFlip(seriesId, sectionId, nextVol.id); });
    }
    body.querySelector("#flipEditBtn").addEventListener("click", () => openVolumeForm(seriesId, sectionId, volId));
    body.querySelector("#flipPhotoInput").addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (!file) return;
      const cropped = await openImageCropper(file, {
        ratio: 2 / 3,
        maxW: 760,
        maxH: 1140,
        quality: 0.85,
        title: `Cắt ảnh tập ${v.number}`,
      });
      if (!cropped) return;
      pushUndo(`đổi ảnh tập ${v.number} (${s.title})`);
      v.image = cropped;
      if (!s.cover) s.cover = cropped;
      saveState();
      refreshBooksLight(seriesId);
      SFX.pop();
      openVolumeBookFlip(seriesId, sectionId, volId);
      showToast(`Đã cập nhật ảnh Tập ${v.number}!`, { undoable: true });
    });

    const onFlipKey = (e) => {
      if (!bookEl.isConnected) return;
      const cropBd = document.getElementById("cropBackdrop");
      if (cropBd && cropBd.classList.contains("open")) return;
      if (e.key === "ArrowLeft" && prevVol) {
        e.preventDefault();
        openVolumeBookFlip(seriesId, sectionId, prevVol.id);
      } else if (e.key === "ArrowRight" && nextVol) {
        e.preventDefault();
        openVolumeBookFlip(seriesId, sectionId, nextVol.id);
      } else if (e.key === " ") {
        e.preventDefault();
        setFlipped(!bookEl.classList.contains("is-open"));
      }
    };
    document.addEventListener("keydown", onFlipKey);
    cleanupFlipKey = () => document.removeEventListener("keydown", onFlipKey);
  }, () => {
    if (typeof cleanupFlipKey === "function") cleanupFlipKey();
  });
}
updateTimelapseBtnLabel();
document.getElementById("openTimelapseBtn")?.addEventListener("click", () => {
  SFX.openBook();
  openTimelapseModal();
});
