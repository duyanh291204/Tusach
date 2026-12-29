/* =====================================================================
   FILE: tab-spending.js
   NỘI DUNG: Tab 4 — Chi tiêu: hạn mức tháng, quy đổi kệ vật lý, biểu đồ tháng/NXB/NPH/Danh mục & BXH
   ===================================================================== */
"use strict";

/* ===== spending.js ===== */

// ============================
// TAB 4: CHI TIÊU
// ============================

// ============================
// QUY ĐỔI VẬT LÝ
// ============================
function computePhysicalStats() {
  let totalVols = 0;
  let totalLengthCm = 0;
  let totalWeightG = 0;
  let fullSeriesCount = 0;
  let totalGiftQty = 0;

  (state.series || []).forEach((s) => {
    if (isSeriesFull(s)) fullSeriesCount++;
    const catLow = normVN(s.category || "");
    const isTextBook = !/truyen|manga|manhwa|manhua|comic|artbook|light novel/.test(catLow);
    (s.sections || []).forEach((sec) => {
      const cnt = (sec.volumes || []).length;
      if (!cnt) return;
      totalVols += cnt;
      let cmPerVol = 1.5;
      let gPerVol = 205;
      if (isTextBook) {
        cmPerVol = 2.3;
        gPerVol = 420;
      } else if (/artbook/i.test(sec.name || "")) {
        cmPerVol = 1.8;
        gPerVol = 560;
      } else if (/light novel|\bln\b/i.test(sec.name || "")) {
        cmPerVol = 2.0;
        gPerVol = 310;
      }
      totalLengthCm += cnt * cmPerVol;
      totalWeightG += cnt * gPerVol;
    });
  });

  (state.giftGroups || []).forEach((g) => {
    totalGiftQty += getGroupGiftStats(g).qty;
  });

  const lengthText =
    totalLengthCm >= 100
      ? `${(totalLengthCm / 100).toFixed(2).replace(".", ",")} m`
      : `${Math.round(totalLengthCm)} cm`;
  const weightKg = totalWeightG / 1000;
  const weightText =
    weightKg >= 1 ? `${weightKg.toFixed(1).replace(".", ",")} kg` : `${Math.round(totalWeightG)} g`;

  return {
    totalVols,
    totalLengthCm,
    lengthText,
    totalWeightG,
    weightText,
    fullSeriesCount,
    totalGiftQty,
  };
}
let spendingMonthsRange = "6"; // "6" | "12" | "all"

async function openSpendingDrilldown(kind, key, label) {
  const modalTok = claimModalOpenToken();
  const rows = [];
  let totalUnitCount = 0;

  if (kind === "month") {
    const seriesMap = new Map();
    (state.series || []).forEach((s) => {
      (s.sections || []).forEach((sec) => {
        (sec.volumes || []).forEach((v) => {
          if (!v.isLegacy && (v.date || "").slice(0, 7) === key) {
            let rec = seriesMap.get(s.id);
            if (!rec) {
              rec = {
                kind: "series",
                series: s,
                seriesId: s.id,
                vols: [],
                secNames: new Set(),
                paid: 0,
                cover: 0,
                saleCover: 0,
                salePaid: 0,
                lastDate: "",
                fallbackImg: "",
              };
              seriesMap.set(s.id, rec);
            }
            rec.vols.push(v);
            if (sec.name) rec.secNames.add(sec.name);
            const vp = Number(v.paidPrice) || 0;
            const vc = Number(v.coverPrice) || 0;
            rec.paid += vp;
            rec.cover += vc;
            if (vc > 0 && vp > 0) {
              rec.saleCover += vc;
              rec.salePaid += vp;
            }
            if ((v.date || "") > rec.lastDate) rec.lastDate = v.date || "";
            if (!rec.fallbackImg && v.image) rec.fallbackImg = v.image;
          }
        });
      });
    });

    seriesMap.forEach((rec) => {
      const s = rec.series;
      const rangeTxt = formatVolRangesCompact(rec.vols);
      const secPart = rec.secNames.size === 1 ? [...rec.secNames][0] : `${rec.secNames.size} mục`;
      totalUnitCount += rec.vols.length;
      rows.push({
        kind: "series",
        seriesId: s.id,
        title: s.title,
        sub: `${s.publisher} · ${secPart}${rangeTxt ? ` · ${rangeTxt}` : ""}`,
        rightSub: `${rec.vols.length} tập`,
        paid: rec.paid,
        cover: rec.cover,
        saleCover: rec.saleCover,
        salePaid: rec.salePaid,
        date: rec.lastDate,
        publisher: s.publisher,
        coverRef: s.cover || rec.fallbackImg || "",
        posY: getCoverPosY(s),
      });
    });

    const giftMap = new Map();
    (state.giftGroups || []).forEach((g) => {
      (g.gifts || []).forEach((m) => {
        if (!m.isLegacy && (m.date || "").slice(0, 7) === key) {
          let rec = giftMap.get(g.id);
          if (!rec) {
            rec = {
              kind: "group",
              group: g,
              groupId: g.id,
              qty: 0,
              names: [],
              paid: 0,
              lastDate: "",
              fallbackImg: "",
            };
            giftMap.set(g.id, rec);
          }
          rec.qty += Math.max(1, Number(m.quantity) || 1);
          if (m.name && rec.names.length < 3) rec.names.push(m.name);
          rec.paid += Number(m.price) || 0;
          if ((m.date || "") > rec.lastDate) rec.lastDate = m.date || "";
          if (!rec.fallbackImg && m.image) rec.fallbackImg = m.image;
        }
      });
    });

    giftMap.forEach((rec) => {
      const g = rec.group;
      const linked = findLinkedSeriesForGiftGroup(g);
      totalUnitCount += rec.qty;
      rows.push({
        kind: "group",
        groupId: g.id,
        title: `Quà: ${g.title}`,
        sub: `Quà & Đồ · ${g.publisher}${rec.names.length ? ` · ${rec.names.join(", ")}` : ""}`,
        rightSub: `${rec.qty} quà`,
        paid: rec.paid,
        cover: rec.paid,
        date: rec.lastDate,
        publisher: g.publisher,
        coverRef: (g.customCover && g.cover) || linked?.cover || g.cover || rec.fallbackImg || "",
        posY: getGiftGroupCoverPosY(g),
      });
    });

    rows.sort((a, b) => b.paid - a.paid || (b.date || "").localeCompare(a.date || ""));
  } else if (kind === "pub") {
    const excludeLegacy = Boolean(state.spendingExcludeLegacy);
    (state.series || []).forEach((s) => {
      if (findCanonicalPublisher(s.publisher) !== key) return;
      const vols = getAllSeriesVolumes(s).filter((v) => !(excludeLegacy && v.isLegacy));
      if (excludeLegacy && !vols.length) return;
      let spent = 0, cover = 0, saleCover = 0, salePaid = 0;
      vols.forEach((v) => {
        const vp = Number(v.paidPrice) || 0;
        const vc = Number(v.coverPrice) || 0;
        spent += vp;
        cover += vc;
        if (vc > 0 && vp > 0) { saleCover += vc; salePaid += vp; }
      });
      totalUnitCount += vols.length;
      rows.push({
        kind: "series",
        seriesId: s.id,
        title: s.title,
        sub: `${s.category} · ${(s.sections || []).length} mục`,
        rightSub: `${vols.length} tập`,
        paid: spent,
        cover,
        saleCover,
        salePaid,
        publisher: s.publisher,
        coverRef: s.cover || "",
        posY: getCoverPosY(s),
      });
    });
    (state.giftGroups || []).forEach((g) => {
      if (findCanonicalPublisher(g.publisher) !== key) return;
      const gList = (g.gifts || []).filter((it) => !(excludeLegacy && it.isLegacy));
      if (excludeLegacy && !gList.length) return;
      const qty = gList.reduce((sum, it) => sum + Math.max(1, Number(it.quantity) || 1), 0);
      const spent = gList.reduce((sum, it) => sum + Math.max(0, Number(it.price) || 0), 0);
      const linked = findLinkedSeriesForGiftGroup(g);
      totalUnitCount += qty;
      rows.push({
        kind: "group",
        groupId: g.id,
        title: `Quà: ${g.title}`,
        sub: `Quà & Đồ · ${gList.length} loại`,
        rightSub: `${qty} quà`,
        paid: spent,
        cover: spent,
        publisher: g.publisher,
        coverRef: (g.customCover && g.cover) || linked?.cover || g.cover || "",
        posY: getGiftGroupCoverPosY(g),
      });
    });
    rows.sort((a, b) => b.paid - a.paid);
  } else if (kind === "dist") {
    const excludeLegacy = Boolean(state.spendingExcludeLegacy);
    (state.series || []).forEach((s) => {
      if (String(s.distributor || "").trim() !== key) return;
      const vols = getAllSeriesVolumes(s).filter((v) => !(excludeLegacy && v.isLegacy));
      let spent = 0, cover = 0, saleCover = 0, salePaid = 0;
      vols.forEach((v) => {
        const vp = Number(v.paidPrice) || 0;
        const vc = Number(v.coverPrice) || 0;
        spent += vp;
        cover += vc;
        if (vc > 0 && vp > 0) { saleCover += vc; salePaid += vp; }
      });
      totalUnitCount += vols.length;
      rows.push({
        kind: "series",
        seriesId: s.id,
        title: s.title,
        sub: `${s.publisher || "Khác"} · ${(s.sections || []).length} mục`,
        rightSub: `${vols.length} tập`,
        paid: spent,
        cover,
        saleCover,
        salePaid,
        publisher: s.publisher,
        coverRef: s.cover || "",
        posY: getCoverPosY(s),
      });
    });
    rows.sort((a, b) => b.paid - a.paid);
  } else if (kind === "cat") {
    const excludeLegacy = Boolean(state.spendingExcludeLegacy);
    if (key === "Quà & Đồ") {
      (state.giftGroups || []).forEach((g) => {
        const gList = (g.gifts || []).filter((it) => !(excludeLegacy && it.isLegacy));
        if (excludeLegacy && !gList.length) return;
        const qty = gList.reduce((sum, it) => sum + Math.max(1, Number(it.quantity) || 1), 0);
        const spent = gList.reduce((sum, it) => sum + Math.max(0, Number(it.price) || 0), 0);
        const linked = findLinkedSeriesForGiftGroup(g);
        totalUnitCount += qty;
        rows.push({
          kind: "group",
          groupId: g.id,
          title: g.title,
          sub: `${g.publisher} · ${gList.length} loại quà`,
          rightSub: `${qty} quà`,
          paid: spent,
          cover: spent,
          publisher: g.publisher,
          coverRef: (g.customCover && g.cover) || linked?.cover || g.cover || "",
          posY: getGiftGroupCoverPosY(g),
        });
      });
    } else {
      (state.series || []).forEach((s) => {
        if (findCanonicalBookCategory(s.category) !== key) return;
        const vols = getAllSeriesVolumes(s).filter((v) => !(excludeLegacy && v.isLegacy));
        if (excludeLegacy && !vols.length) return;
        let spent = 0, cover = 0, saleCover = 0, salePaid = 0;
        vols.forEach((v) => {
          const vp = Number(v.paidPrice) || 0;
          const vc = Number(v.coverPrice) || 0;
          spent += vp;
          cover += vc;
          if (vc > 0 && vp > 0) { saleCover += vc; salePaid += vp; }
        });
        totalUnitCount += vols.length;
        rows.push({
          kind: "series",
          seriesId: s.id,
          title: s.title,
          sub: `${s.publisher} · ${(s.sections || []).length} mục`,
          rightSub: `${vols.length} tập`,
          paid: spent,
          cover,
          saleCover,
          salePaid,
          publisher: s.publisher,
          coverRef: s.cover || "",
          posY: getCoverPosY(s),
        });
      });
    }
    rows.sort((a, b) => b.paid - a.paid);
  }

  const refsToLoad = rows.map((r) => r.coverRef).filter(Boolean);
  if (refsToLoad.length) {
    await ensureImgKeysLoaded(refsToLoad);
    if (!isModalOpenTokenCurrent(modalTok)) return;
  }

  const totalPaid = rows.reduce((a, r) => a + r.paid, 0);
  const totalSaleCover = rows.reduce((a, r) => a + (r.saleCover || 0), 0);
  const totalSalePaid = rows.reduce((a, r) => a + (r.salePaid || 0), 0);
  const saved = totalSaleCover - totalSalePaid;

  const listHtml = rows.length
    ? `<div class="drill-list">${rows
        .map((r, idx) => {
          const imgSrc = resolveImg(r.coverRef);
          const posY = typeof r.posY === "number" ? r.posY : 25;
          const borderAccent = !imgSrc && r.publisher ? `style="border-left:3px solid ${pubColorVar(r.publisher)}"` : "";
          return `
          <button type="button" class="drill-item ${imgSrc ? "has-bg-cover" : ""}" ${borderAccent} data-drill-idx="${idx}">
            ${imgSrc ? `<div class="row-bg-cover"><img src="${esc(imgSrc)}" style="object-position:center ${posY}%;" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" /></div>` : ""}
            <div style="min-width:0; flex:1;">
              <div class="row-text-scrim">
                <div style="font-size:13.5px; font-weight:600; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(r.title)}</div>
                <div class="small-muted" style="font-size:11px; margin-top:2px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(r.sub)}</div>
              </div>
            </div>
            <div class="row-text-scrim is-right" style="text-align:right; align-items:flex-end; flex-shrink:0;">
              <div class="mono" style="font-size:13px; font-weight:600;">${fmtMoney(r.paid)}</div>
              ${r.rightSub ? `<div class="small-muted mono" style="font-size:10.5px; margin-top:2px;">${esc(r.rightSub)}</div>` : ""}
            </div>
          </button>`;
        })
        .join("")}</div>`
    : `<div class="empty" style="padding:20px;">
         <div class="empty-title" style="font-size:13px;">Chưa có khoản chi nào</div>
         <div class="empty-desc" style="margin-bottom:0;">Không tìm thấy sách hoặc quà nào trong mục này.</div>
       </div>`;

  const html = `
    <div class="form-grid" style="gap:10px;">
      <div class="boxset-hint mono">
        ${rows.length} bộ (${totalUnitCount} tập/món) · Tổng thực chi <strong>${fmtMoney(totalPaid)}</strong>${
          saved > 0 ? ` · Tiết kiệm ${fmtMoney(saved)}` : ""
        }
      </div>
      ${listHtml}
    </div>`;

  const prefix = kind === "month" ? "Chi tiêu" : kind === "pub" ? "NXB" : kind === "dist" ? "Nhà phát hành" : "Danh mục";
  openModal(`${prefix}: ${label}`, html, (body) => {
    body.querySelectorAll("[data-drill-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const r = rows[Number(btn.dataset.drillIdx)];
        if (!r) return;
        SFX.openBook();
        if (r.kind === "series") {
          openSeriesDetail(r.seriesId);
        } else if (r.kind === "group") {
          openGiftGroupDetail(r.groupId);
        }
      });
    });
  });
}

function ensurePinnedListDelegation(pinContainer) {
  if (!pinContainer || pinContainer.dataset.pinListDelegated === "1") return;
  pinContainer.dataset.pinListDelegated = "1";

  pinContainer.addEventListener("click", async (e) => {
    const editPriceBtn = (e.target && e.target.closest ? e.target.closest("[data-edit-pin-price]") : null);
    if (editPriceBtn) {
      if (editPriceBtn.dataset.busy === "1") return;
      const p = (state.pinned || []).find((x) => x.id === editPriceBtn.dataset.editPinPrice);
      if (!p) return;
      editPriceBtn.dataset.busy = "1";
      try {
        const val = await appPrompt(`Nhập số tiền dự chi (VNĐ) cho "${p.title}":`, String(p.estPrice || 0), {
          title: "Đổi tiền dự chi",
          inputMode: "numeric",
        });
        if (val === null) return;
        pushUndo(`đổi dự chi "${p.title}"`);
        p.estPrice = parseMoneyInput(val);
        saveState();
        safeRefreshDealViews(false);
        showToast("Đã cập nhật dự chi.", { undoable: true });
      } finally {
        delete editPriceBtn.dataset.busy;
      }
      return;
    }

    const unpinBtn = (e.target && e.target.closest ? e.target.closest("[data-unpin]") : null);
    if (unpinBtn) {
      if (unpinBtn.dataset.busy === "1") return;
      const targetPin = (state.pinned || []).find((x) => x.id === unpinBtn.dataset.unpin);
      if (!targetPin) return;
      unpinBtn.dataset.busy = "1";
      try {
        if (!(await appConfirm(`Bỏ "${targetPin.title}" khỏi dự chi?`, { danger: true }))) return;
        pushUndo(`bỏ ghim "${targetPin.title}"`);
        state.pinned = (state.pinned || []).filter((x) => x.id !== targetPin.id);
        saveState();
        safeRefreshDealViews(false);
        SFX.del();
        showToast("Đã bỏ khỏi dự chi.", { undoable: true });
      } finally {
        delete unpinBtn.dataset.busy;
      }
    }
  });
}

function renderSpending(animateSpending = false) {
  if (!Array.isArray(state.pinned)) state.pinned = [];
  const validPinIds = new Set(state.pinned.map((p) => p.id));
  [..._wishSimSelectedIds].forEach((id) => {
    if (!validPinIds.has(id)) _wishSimSelectedIds.delete(id);
  });
  const excludeLegacy = Boolean(state.spendingExcludeLegacy);
  document.querySelectorAll("#spendLegacyScopeSeg button[data-sscope]").forEach((b) => {
    b.classList.toggle("active", (b.dataset.sscope === "new") === excludeLegacy);
  });

  let bookPaid = 0;
  let bookCover = 0;
  let saleCover = 0;
  let salePaid = 0;
  let merchPaid = 0;
  const pubTotals = {};
  getAllPublishers().forEach((p) => { pubTotals[p] = 0; });
  const catTotals = {};
  getBookCategories().forEach((c) => { catTotals[c] = 0; });
  catTotals["Quà & Đồ"] = 0;
  const allMonthTotals = {};
  const monthBookTotals = {};
  const monthMerchTotals = {};
  const distTotals = {};
  const seriesStatsList = [];

  const now = new Date();
  const currentYM = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  allMonthTotals[currentYM] = 0;
  monthBookTotals[currentYM] = 0;
  monthMerchTotals[currentYM] = 0;

  let legacyVols = 0;
  let legacyGifts = 0;
  let legacyPaid = 0;

  (state.series || []).forEach((s) => {
    const pubKey = findCanonicalPublisher(s.publisher);
    if (!pubTotals.hasOwnProperty(pubKey)) pubTotals[pubKey] = 0;
    const catKey = findCanonicalBookCategory(s.category);
    if (!catTotals.hasOwnProperty(catKey)) catTotals[catKey] = 0;
    const distName = String(s.distributor || "").trim();
    if (distName && !distTotals.hasOwnProperty(distName)) distTotals[distName] = 0;
    let sPaid = 0;
    let sSaved = 0;
    let sVolCnt = 0;
    getAllSeriesVolumes(s).forEach((v) => {
      const p = Number(v.paidPrice) || 0;
      const c = Number(v.coverPrice) || 0;
      if (v.isLegacy) {
        legacyVols++;
        legacyPaid += p;
        if (excludeLegacy) return;
      } else {
        const ym = (v.date || "").slice(0, 7);
        if (/^\d{4}-\d{2}$/.test(ym)) {
          allMonthTotals[ym] = (allMonthTotals[ym] || 0) + p;
          monthBookTotals[ym] = (monthBookTotals[ym] || 0) + p;
        }
      }
      bookPaid += p;
      bookCover += c;
      sPaid += p;
      sVolCnt++;
      if (c > 0 && p > 0) {
        saleCover += c;
        salePaid += p;
        if (c > p) sSaved += c - p;
      }
      pubTotals[pubKey] += p;
      catTotals[catKey] += p;
      if (distName) distTotals[distName] += p;
    });
    if (sPaid > 0 || sSaved > 0) {
      seriesStatsList.push({ id: s.id, title: s.title, vols: sVolCnt, paid: sPaid, saved: sSaved });
    }
  });

  (state.giftGroups || []).forEach((g) => {
    const pubKey = findCanonicalPublisher(g.publisher);
    if (!pubTotals.hasOwnProperty(pubKey)) pubTotals[pubKey] = 0;
    (g.gifts || []).forEach((m) => {
      const p = Number(m.price) || 0;
      if (m.isLegacy) {
        legacyGifts++;
        legacyPaid += p;
        if (excludeLegacy) return;
      } else {
        const ym = (m.date || "").slice(0, 7);
        if (/^\d{4}-\d{2}$/.test(ym)) {
          allMonthTotals[ym] = (allMonthTotals[ym] || 0) + p;
          monthMerchTotals[ym] = (monthMerchTotals[ym] || 0) + p;
        }
      }
      merchPaid += p;
      pubTotals[pubKey] += p;
      catTotals["Quà & Đồ"] += p;
    });
  });

  const monthTotals = allMonthTotals;
  let displayMonths = [];
  if (spendingMonthsRange === "all") {
    displayMonths = Object.keys(allMonthTotals)
      .filter((ym) => ym === currentYM || (allMonthTotals[ym] || 0) > 0)
      .sort((a, b) => b.localeCompare(a));
  } else {
    const countM = spendingMonthsRange === "12" ? 12 : 6;
    for (let i = countM - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      if (!allMonthTotals.hasOwnProperty(ym)) allMonthTotals[ym] = 0;
      displayMonths.push(ym);
    }
  }
  const mTitleEl = document.getElementById("chartMonthsTitle");
  if (mTitleEl) {
    mTitleEl.textContent =
      spendingMonthsRange === "all"
        ? `Chi tiêu toàn bộ (${displayMonths.length} tháng)`
        : spendingMonthsRange === "12"
        ? "Chi tiêu 12 tháng gần nhất"
        : "Chi tiêu 6 tháng gần nhất";
  }
  document.querySelectorAll("#spendMonthsSeg button[data-sm]").forEach((b) => {
    b.classList.toggle("active", b.dataset.sm === spendingMonthsRange);
  });

  const totalPaid = bookPaid + merchPaid;
  const savedDiff = saleCover - salePaid;
  const pinnedTotal = state.pinned.reduce((a, p) => a + (Number(p.estPrice) || 0), 0);

  const kpiWrap = document.getElementById("spendingKpis");
  if (kpiWrap) {
    kpiWrap.innerHTML = `
      <div class="kpi-card fx-card-in" style="--stagger:0">
        <div class="kpi-label">Tổng thực chi</div>
        <div class="kpi-val mono" id="kpiValTotalPaid">${fmtMoney(totalPaid)}</div>
        <div class="kpi-sub">Sách ${fmtMoney(bookPaid)} · Quà ${fmtMoney(merchPaid)}</div>
      </div>
      <div class="kpi-card fx-card-in" style="--stagger:1">
        <div class="kpi-label">Tổng giá bìa</div>
        <div class="kpi-val mono" id="kpiValBookCover">${fmtMoney(bookCover)}</div>
        <div class="kpi-sub">Chỉ tính sách & truyện</div>
      </div>
      <div class="kpi-card fx-card-in" style="--stagger:2">
        <div class="kpi-label">${savedDiff >= 0 ? "Tiết kiệm sale" : "Chênh mua hiếm"}</div>
        <div class="kpi-val mono" id="kpiValSavedDiff" style="color:${savedDiff >= 0 ? "var(--forest)" : "var(--accent)"}">
          ${savedDiff >= 0 ? "-" : "+"}${fmtMoney(Math.abs(savedDiff))}
        </div>
        <div class="kpi-sub">So với giá bìa</div>
      </div>
      <div class="kpi-card fx-card-in" style="--stagger:3">
        <div class="kpi-label">Dự chi đang ghim</div>
        <div class="kpi-val mono" id="kpiValPinned">${fmtMoney(pinnedTotal)}</div>
        <div class="kpi-sub">${state.pinned.length} mục chờ săn</div>
      </div>`;

    if (animateSpending && typeof animateCountUp === "function") {
      animateCountUp(document.getElementById("kpiValTotalPaid"), totalPaid, fmtMoney, 480);
      animateCountUp(document.getElementById("kpiValBookCover"), bookCover, fmtMoney, 520);
      animateCountUp(
        document.getElementById("kpiValSavedDiff"),
        Math.abs(savedDiff),
        (n) => (savedDiff >= 0 ? "-" : "+") + fmtMoney(n),
        560
      );
      animateCountUp(document.getElementById("kpiValPinned"), pinnedTotal, fmtMoney, 420);
    }
  }

  // Quy đổi vật lý kệ sách & cập nhật nhãn nút Kỷ niệm tủ theo ngày hiện tại
  if (typeof updateTimelapseBtnLabel === "function") updateTimelapseBtnLabel();
  const phys = computePhysicalStats();
  const physGrid = document.getElementById("physicalStatsGrid");
  const physNote = document.getElementById("physicalStatsNote");
  if (physGrid) {
    physGrid.innerHTML = `
      <div class="phys-stat">
        <div class="phys-val mono">${esc(phys.lengthText)}</div>
        <div class="phys-lbl">Chiều dài kệ</div>
      </div>
      <div class="phys-stat">
        <div class="phys-val mono">${esc(phys.weightText)}</div>
        <div class="phys-lbl">Cân nặng giấy</div>
      </div>
      <div class="phys-stat">
        <div class="phys-val mono">${phys.totalVols}</div>
        <div class="phys-lbl">Tổng số tập</div>
      </div>`;
  }
  if (physNote) {
    const shelvesNeeded = Math.max(1, Math.ceil(phys.totalLengthCm / 80));
    physNote.textContent = phys.totalVols
      ? `Ước tính chiếm khoảng ${shelvesNeeded} tầng kệ chuẩn 80cm · ${phys.fullSeriesCount} bộ đã full · ${phys.totalGiftQty} món quà.`
      : "Thêm truyện hoặc sách để xem tủ của bạn dài bao nhiêu mét và nặng mấy ký giấy!";
  }

  // Budget month (hỗ trợ cả hạn mức 0đ)
  const thisMonthSpent = monthTotals[currentYM] || 0;
  const limit = getMonthlyBudgetLimit();
  const pct = limit === 0 ? (thisMonthSpent > 0 ? 100 : 0) : Math.min(100, Math.round((thisMonthSpent / limit) * 100));
  const bMonthEl = document.getElementById("budgetMonthTitle");
  const bSpentEl = document.getElementById("budgetSpentText");
  const bLimitEl = document.getElementById("budgetLimitText");
  const bar = document.getElementById("budgetBar");
  const bNoteEl = document.getElementById("budgetNote");

  if (bMonthEl) bMonthEl.textContent = `Hạn mức tháng ${currentYM.slice(5)}/${currentYM.slice(0, 4)}`;
  if (bSpentEl) bSpentEl.textContent = fmtMoney(thisMonthSpent);
  if (bLimitEl) bLimitEl.textContent = `/ ${fmtMoney(limit)}`;
  const isOverBudget = limit === 0 ? thisMonthSpent > 0 : thisMonthSpent >= limit;
  const isWarnBudget = !isOverBudget && limit > 0 && thisMonthSpent / limit >= 0.5;
  if (bar) {
    bar.classList.toggle("warn", isWarnBudget);
    bar.classList.toggle("over", isOverBudget);
    if (animateSpending && isRichFx()) {
      bar.style.width = "0%";
      requestAnimationFrame(() => requestAnimationFrame(() => { bar.style.width = `${pct}%`; }));
    } else {
      bar.style.width = `${pct}%`;
    }
  }
  const legacySummary =
    legacyVols || legacyGifts
      ? ` · Đã tách ${legacyVols} tập${legacyGifts ? ` & ${legacyGifts} quà` : ""} mua từ trước (${fmtMoney(legacyPaid)}).`
      : "";
  const catRatio = limit === 0 ? (thisMonthSpent > 0 ? 1.2 : 0) : thisMonthSpent / limit;
  if (typeof updateBudgetVaultCat === "function") updateBudgetVaultCat(catRatio);
  const baseBudgetTxt =
    thisMonthSpent > limit
      ? `Đã vượt hạn mức tháng ${fmtMoney(thisMonthSpent - limit)}`
      : `Còn dư ${fmtMoney(limit - thisMonthSpent)} trong tháng này (${pct}%)`;
  if (bNoteEl) {
    bNoteEl.textContent = legacySummary
      ? `${baseBudgetTxt}${legacySummary}`
      : `${baseBudgetTxt}.`;
  }

  // Helper for interactive bar lists (chạm vào cột để soi chi tiết từng cuốn & quà!)
  function renderBars(elId, entries, drillKind) {
    const wrapEl = document.getElementById(elId);
    if (!wrapEl) return;
    const max = Math.max(...entries.map((e) => e.val), 1);
    wrapEl.innerHTML = entries
      .map((e, idx) => {
        const targetPct = Math.round((e.val / max) * 100);
        const initPct = animateSpending && isRichFx() ? 0 : targetPct;
        return `
      <div class="bar-row is-clickable" data-bar-idx="${idx}" title="Chạm để xem chi tiết ${esc(e.label)}">
        <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${esc(e.label)}</span>
        <div class="bar-track"><div class="bar-fill" data-target-w="${targetPct}" style="width:${initPct}%; transition-delay:${idx * 30}ms"></div></div>
        <span class="bar-val mono">${fmtMoney(e.val)}</span>
        <span class="bar-row-chev">›</span>
      </div>`;
      })
      .join("");
    wrapEl.querySelectorAll("[data-bar-idx]").forEach((rowEl) => {
      rowEl.addEventListener("click", () => {
        const entry = entries[Number(rowEl.dataset.barIdx)];
        if (!entry) return;
        SFX.openBook();
        openSpendingDrilldown(drillKind, entry.key, entry.label);
      });
    });
    if (animateSpending && isRichFx()) {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          wrapEl.querySelectorAll(".bar-fill[data-target-w]").forEach((f) => {
            f.style.width = f.dataset.targetW + "%";
          });
        });
      });
    }
  }

  const monthEntries = displayMonths.map((ym) => ({
    key: ym,
    label: `T${ym.slice(5)}/${ym.slice(2, 4)}`,
    val: monthTotals[ym] || 0,
    bookVal: monthBookTotals[ym] || 0,
    merchVal: monthMerchTotals[ym] || 0,
  }));
  const chartMonthsEl = document.getElementById("chartMonths");
  if (chartMonthsEl) {
    const maxMonth = Math.max(...monthEntries.map((e) => e.val), 1);
    const showTick = limit > 0 && limit <= maxMonth;
    const tickPct = showTick ? ((limit / maxMonth) * 100).toFixed(2) : "0";
    const rowsHtml = monthEntries
      .map((e, idx) => {
        const totalPct = e.val > 0 ? Math.min(100, Math.round((e.val / maxMonth) * 100)) : 0;
        const rawBookPct = e.bookVal > 0 ? Math.round((e.bookVal / maxMonth) * 100) : 0;
        const bookPct = Math.min(totalPct, rawBookPct);
        const merchPct = e.merchVal > 0 ? Math.max(0, totalPct - bookPct) : 0;
        const initBookPct = animateSpending && isRichFx() ? 0 : bookPct;
        const initMerchPct = animateSpending && isRichFx() ? 0 : merchPct;
        const tip = `Chạm để xem chi tiết ${e.label} · Sách: ${fmtMoney(e.bookVal)} · Quà & Đồ: ${fmtMoney(e.merchVal)}`;
        return `
      <div class="bar-row is-clickable" data-bar-idx="${idx}" title="${esc(tip)}">
        <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${esc(e.label)}</span>
        <div class="bar-track is-stacked">
          <div class="bar-fill" data-target-w="${bookPct}" style="width:${initBookPct}%; transition-delay:${idx * 30}ms"></div>
          ${merchPct > 0 ? `<div class="bar-fill-merch" data-target-w="${merchPct}" style="width:${initMerchPct}%; transition-delay:${idx * 30 + 40}ms"></div>` : ""}
          ${showTick ? `<span class="bar-budget-tick" style="left:${tickPct}%" title="Hạn mức tháng: ${esc(fmtMoney(limit))}"></span>` : ""}
        </div>
        <span class="bar-val mono">${fmtMoney(e.val)}</span>
        <span class="bar-row-chev">›</span>
      </div>`;
      })
      .join("");
    const legendHtml = `
      <div class="chart-stack-legend small-muted">
        <span><i class="chart-leg-dot is-book"></i>Sách</span>
        <span><i class="chart-leg-dot is-merch"></i>Quà &amp; Đồ</span>
        ${showTick ? `<span><i class="chart-leg-dot is-budget"></i>Hạn mức (${fmtMoney(limit)})</span>` : ""}
      </div>`;
    chartMonthsEl.innerHTML = rowsHtml + legendHtml;
    chartMonthsEl.querySelectorAll("[data-bar-idx]").forEach((rowEl) => {
      rowEl.addEventListener("click", () => {
        const entry = monthEntries[Number(rowEl.dataset.barIdx)];
        if (!entry) return;
        SFX.openBook();
        openSpendingDrilldown("month", entry.key, entry.label);
      });
    });
    if (animateSpending && isRichFx()) {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          chartMonthsEl.querySelectorAll(".bar-fill[data-target-w], .bar-fill-merch[data-target-w]").forEach((f) => {
            f.style.width = f.dataset.targetW + "%";
          });
        });
      });
    }
  }

  renderBars(
    "chartPublishers",
    Object.entries(pubTotals).map(([k, v]) => ({ key: k, label: k, val: v })),
    "pub"
  );

  const distEntries = Object.entries(distTotals)
    .map(([k, v]) => ({ key: k, label: k, val: v }))
    .sort((a, b) => b.val - a.val || VI_COLLATOR.compare(a.label, b.label));
  const pubPanel = document.getElementById("chartPublishers")?.closest(".panel");
  let distPanel = document.getElementById("spendingDistPanel");
  if (distEntries.length && pubPanel) {
    if (!distPanel) {
      distPanel = document.createElement("section");
      distPanel.className = "panel";
      distPanel.id = "spendingDistPanel";
      pubPanel.insertAdjacentElement("afterend", distPanel);
    }
    distPanel.innerHTML = `
      <div class="panel-head">
        <div class="panel-title">Theo nhà phát hành</div>
        <span class="small-muted mono">${distEntries.length} đơn vị</span>
      </div>
      <div class="bar-list" id="chartDistributors"></div>`;
    renderBars("chartDistributors", distEntries, "dist");
  } else if (distPanel) {
    distPanel.remove();
  }

  renderBars(
    "chartCategories",
    Object.entries(catTotals).map(([k, v]) => ({ key: k, label: k, val: v })),
    "cat"
  );

  // Bảng xếp hạng Đầu tư & Săn sale (Top 5)
  const avgBadge = document.getElementById("avgDiscountBadge");
  if (avgBadge) {
    if (saleCover > 0 && saleCover >= salePaid) {
      const avgPct = (((saleCover - salePaid) / saleCover) * 100).toFixed(1).replace(/\.0$/, "");
      avgBadge.textContent = `Chiết khấu TB: -${avgPct}%`;
    } else {
      avgBadge.textContent = "";
    }
  }
  const lbEl = document.getElementById("spendingLeaderboards");
  if (lbEl) {
    const topPaid = [...seriesStatsList].filter((x) => x.paid > 0).sort((a, b) => b.paid - a.paid).slice(0, 5);
    const topSaved = [...seriesStatsList].filter((x) => x.saved > 0).sort((a, b) => b.saved - a.saved).slice(0, 5);
    if (!topPaid.length) {
      lbEl.innerHTML = `<div class="small-muted">Chưa có dữ liệu chi tiêu bộ truyện để xếp hạng.</div>`;
    } else {
      const renderLbCol = (title, arr, valFn) => `
        <div>
          <div class="lb-sub-title">${esc(title)}</div>
          ${arr.length ? arr.map((it, idx) => `
            <div class="lb-row" data-lb-series="${esc(it.id)}">
              <div style="display:flex; align-items:center; gap:7px; min-width:0;">
                <span class="lb-rank mono">${idx + 1}</span>
                <span style="font-size:12.5px; font-weight:600; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${esc(it.title)}</span>
              </div>
              <span class="mono" style="font-size:12px; font-weight:700; flex-shrink:0;">${valFn(it)}</span>
            </div>`).join("") : `<div class="small-muted" style="font-size:11.5px;">Chưa có mục giảm giá.</div>`}
        </div>`;
      lbEl.innerHTML = `<div class="lb-two-cols">
        ${renderLbCol("Top 5 Bộ Đầu Tư Nhất", topPaid, (x) => fmtMoney(x.paid))}
        ${renderLbCol("Top 5 Săn Sale Lời Nhất", topSaved, (x) => "-" + fmtMoney(x.saved))}
      </div>`;
      lbEl.querySelectorAll("[data-lb-series]").forEach((r) => {
        r.addEventListener("click", () => {
          if (typeof openSeriesDetail === "function") {
            SFX.openBook();
            openSeriesDetail(r.dataset.lbSeries);
          }
        });
      });
    }
  }

  // Pinned watchlist
  const pinTotalLbl = document.getElementById("pinnedTotalLabel");
  if (pinTotalLbl) pinTotalLbl.textContent = fmtMoney(pinnedTotal);
  const pinContainer = document.getElementById("pinnedListContainer");
  if (!pinContainer) return;
  ensurePinnedListDelegation(pinContainer);

  if (!state.pinned.length) {
    pinContainer.innerHTML = `<div class="small-muted">Chưa có kèo nào. Vào tab Săn kèo bấm "+ Thêm kèo săn" để theo dõi.</div>`;
  } else {
    pinContainer.innerHTML = state.pinned
      .map((p) => {
        const volTxt = formatTargetVolList(getPinTargetVols(p)) || String(p.targetVol || "").trim();
        return `
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; padding:8px 0; border-bottom:1px solid var(--line);">
        <div style="min-width:0;">
          <div style="font-size:13px; font-weight:500; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(p.title)}</div>
          <div class="small-muted mono">${esc(p.publisher || "Khác")}${volTxt ? ` · Tập ${esc(volTxt)}` : ""}${p.releaseDate ? ` · ${esc(p.releaseDate)}` : ""}</div>
        </div>
        <div style="display:flex; align-items:center; gap:6px; flex-shrink:0;">
          <button type="button" class="btn btn-sm mono" data-edit-pin-price="${esc(p.id)}">${fmtMoney(p.estPrice)}</button>
          <button type="button" class="btn btn-sm" data-unpin="${esc(p.id)}">Bỏ</button>
        </div>
      </div>`;
      })
      .join("");
  }
}
