/* =====================================================================
   FILE: tab-merch-list.js
   NỘI DUNG: Tab Quà & Đồ: xoay cầu 3D, ghim tâm điểm, danh sách quà, chọn nhiều & form quà
   ===================================================================== */
"use strict";

function ensureCabMemStyles() {
  if (typeof document === "undefined" || !document.head) return;
  if (document.getElementById("tusachCabMemStyle")) return;
  const st = document.createElement("style");
  st.id = "tusachCabMemStyle";
  st.textContent = `
    .cabinet-item.is-pinned-front {
      border-color: #E5B94C !important;
      box-shadow: 0 10px 24px rgba(178, 126, 30, 0.34), 0 0 0 1px rgba(255, 238, 178, 0.65) !important;
    }
    .cabinet-item-pin-badge {
      position: absolute;
      top: 4px;
      left: 4px;
      z-index: 4;
      width: 17px;
      height: 17px;
      border-radius: 99px;
      background: linear-gradient(135deg, #F8DC78 0%, #D99B26 100%);
      color: #2B1A04;
      font-size: 10px;
      font-weight: 700;
      line-height: 17px;
      text-align: center;
      border: 1px solid rgba(255, 250, 224, 0.85);
      box-shadow: 0 1px 4px rgba(0, 0, 0, 0.35);
      pointer-events: none;
    }
    .cab-pin-btn {
      cursor: pointer;
      transition: transform 0.14s ease, background-color 0.18s ease, border-color 0.18s ease;
    }
    .cab-pin-btn:active { transform: scale(0.95); }
    .cab-pin-btn.is-pinned {
      background: linear-gradient(135deg, #F7DD82 0%, #DDA438 100%);
      color: #2B1A04;
      border-color: #B9831E;
      font-weight: 700;
    }
    .gift-batch-bar {
      display: none;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      flex-wrap: wrap;
      margin-top: 8px;
      padding: 7px 9px;
      border-radius: 8px;
      border: 1px solid var(--line-strong);
      background: var(--surface-2);
    }
    .gift-batch-bar.open { display: flex; }
    .gift-batch-acts {
      display: flex;
      align-items: center;
      gap: 5px;
      flex-wrap: wrap;
    }
    .gift-batch-chk {
      display: none;
      width: 19px;
      height: 19px;
      border-radius: 5px;
      border: 1.5px solid var(--line-strong);
      background: var(--surface);
      color: transparent;
      font-size: 11.5px;
      font-weight: 700;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .merch-list.is-batch-mode .merch-card[data-gift-id] {
      cursor: pointer;
    }
    .merch-list.is-batch-mode .gift-batch-chk {
      display: inline-flex;
    }
    .merch-list.is-batch-mode .merch-card.is-batch-selected {
      border-color: var(--accent);
      background: var(--accent-soft);
    }
    .merch-list.is-batch-mode .merch-card.is-batch-selected .gift-batch-chk {
      background: var(--accent);
      border-color: var(--accent);
      color: #FFFFFF;
    }
    .mem-story-ctrl-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      flex-wrap: wrap;
    }
    .mem-story-ctrl-left {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
    }
    .mem-story-ctrl-bar .btn {
      height: 30px;
      font-size: 11.5px;
      font-weight: 600;
      padding: 0 10px;
    }
    .mem-story-ctrl-bar .btn.is-active {
      background: var(--active-bg);
      color: var(--active-ink);
      border-color: var(--active-border);
    }
    .mem-log-overlay {
      position: absolute;
      inset: 0;
      z-index: 15;
      background: rgba(20, 15, 11, 0.96);
      color: #FAF3E6;
      display: none;
      flex-direction: column;
      padding: 13px 14px;
      cursor: default;
    }
    .mem-log-overlay.open { display: flex; }
    .mem-log-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding-bottom: 8px;
      margin-bottom: 8px;
      border-bottom: 1px solid rgba(255, 244, 224, 0.16);
      flex-shrink: 0;
    }
    .mem-log-title {
      font-size: 12.5px;
      font-weight: 700;
      letter-spacing: 0.03em;
      min-width: 0;
      line-height: 1.3;
    }
    .mem-log-head-btns {
      display: flex;
      align-items: center;
      gap: 5px;
      flex-shrink: 0;
    }
    .mem-log-mini-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-height: 26px;
      padding: 3px 9px;
      border-radius: 99px;
      border: 1px solid rgba(255, 244, 224, 0.24);
      background: rgba(255, 244, 224, 0.1);
      color: #FFF4E2;
      font-size: 11px;
      font-weight: 600;
      line-height: 1.2;
      white-space: nowrap;
      flex-shrink: 0;
      cursor: pointer;
    }
    .mem-log-list {
      flex: 1;
      min-height: 0;
      overflow-y: auto;
      -webkit-overflow-scrolling: touch;
      display: flex;
      flex-direction: column;
      gap: 8px;
      padding-right: 2px;
      text-align: left;
    }
    .mem-log-entry {
      padding: 8px 10px;
      border-radius: 8px;
      background: rgba(255, 244, 224, 0.07);
      border: 1px solid rgba(255, 244, 224, 0.14);
    }
    .mem-log-entry-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-size: 11px;
      margin-bottom: 4px;
    }
    .mem-log-date {
      font-weight: 700;
      color: #FFD99B;
    }
    .mem-log-items {
      font-size: 11.5px;
      line-height: 1.42;
      color: rgba(250, 243, 230, 0.9);
    }
    .mem-log-tags {
      display: flex;
      flex-wrap: wrap;
      gap: 4px;
      margin-top: 5px;
    }
    .mem-log-tag {
      padding: 1px 6px;
      border-radius: 99px;
      font-size: 9.5px;
      background: rgba(255, 217, 155, 0.16);
      border: 1px solid rgba(255, 217, 155, 0.3);
      color: #FFE5BA;
    }
    .flip3d-stamp.is-editable {
      cursor: pointer;
      background: rgba(168, 53, 40, 0.04);
      display: inline-flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 1px;
      transition: transform 0.14s ease, background-color 0.16s ease;
    }
    .flip3d-stamp.is-editable:hover {
      background: rgba(168, 53, 40, 0.10);
      transform: rotate(-4deg) scale(1.04);
    }
    .flip3d-stamp.is-editable:active {
      transform: rotate(-4deg) scale(0.96);
    }
    .flip3d-stamp-hint {
      font-size: 7.5px;
      font-weight: 600;
      letter-spacing: 0.02em;
      text-transform: none;
      opacity: 0.78;
    }
  `;
  document.head.appendChild(st);
}
ensureCabMemStyles();

let cabinetResetTarget = null;

function resumeCabinetOrbitIfVisible() {
  if (cabinetAnimId !== null) return;
  if (!cabinetActiveStage || !cabinetActiveStage.isConnected || !cabinetActiveSpecs.length) return;
  if ((state.merchView || "list") !== "gallery") return;
  if (!isCabinetViewActive()) return;

  const stageEl = cabinetActiveStage;
  const specs = cabinetActiveSpecs;
  cabinetStageW = stageEl.clientWidth || 320;
  cabinetStageH = stageEl.clientHeight || 376;
  cabinetNeedsLayout = true;
  try { refreshCabinetStaticBg(); } catch (err) { console.error('[CabinetBG]', err); }
  syncCabinetCatSize();
  let lastTs = performance.now();

  const tick = (now) => {
    if (!stageEl.isConnected || !isCabinetViewActive()) {
      cabinetAnimId = null;
      return;
    }
    const isIdleClosed =
      !cabinetIsOpen &&
      !cabinetDragging &&
      !cabinetNeedsLayout &&
      Math.abs(cabinetVelY) < 0.001 &&
      Math.abs(cabinetVelX) < 0.001 &&
      cabCat.phase === "sit" &&
      !cabCat.isPetting &&
      cabCat.bellyTimer <= 0 &&
      cabCat.dizzyTimer <= 0 &&
      cabCat.evalNod <= 0 &&
      !cabCat.ptrActive &&
      cabCat.watchMix < 0.02 &&
      cabCat.mood === "normal" &&
      (!cabCat.gearDrop || cabCat.gearDrop.mix <= 0.005 || (cabCat.gearDrop.mix >= 0.995 && (cabCat.gearDrop.bounceT <= 0 || cabCat.gearDrop.bounceT >= 1))) &&
      (!cabCat.particles || cabCat.particles.length === 0);
    if (isIdleClosed && now - lastTs < 48) {
      cabCat._wasIdleClosed = true;
      cabinetAnimId = requestAnimationFrame(tick);
      return;
    }
    const rawDt = (now - lastTs) / 1000;
    const capDt = cabCat._resetDt || (!isIdleClosed && cabCat._wasIdleClosed) ? 0.016 : (isIdleClosed ? 0.055 : 0.033);
    const dt = Math.min(capDt, Math.max(0.004, rawDt));
    cabCat._resetDt = false;
    cabCat._wasIdleClosed = isIdleClosed;
    lastTs = now;

    // Tự động xoay bàn trưng bày 3D (Auto-Orbit Turntable) mượt mà khi bật công tắc
    if (cabinetResetTarget) {
      const k = 1 - Math.exp(-10 * dt);
      cabinetRotY += (cabinetResetTarget.y - cabinetRotY) * k;
      cabinetRotX += (cabinetResetTarget.x - cabinetRotX) * k;
      if (Math.abs(cabinetRotY - cabinetResetTarget.y) < 0.004 && Math.abs(cabinetRotX - cabinetResetTarget.x) < 0.004) {
        cabinetRotY = cabinetResetTarget.y;
        cabinetRotX = cabinetResetTarget.x;
        cabinetResetTarget = null;
      }
      cabinetNeedsLayout = true;
    } else if (cabinetIsOpen && state.cabinetAutoOrbit && !cabinetDragging && Math.abs(cabinetVelY) < 0.08 && Math.abs(cabinetVelX) < 0.08) {
      cabinetRotY += 0.34 * dt;
      cabinetNeedsLayout = true;
    }

    // Chỉ cập nhật 17 thẻ 3D khi đang kéo hoặc có quán tính -> siêu mượt 60fps trên iPhone!
    if (!cabinetDragging && (Math.abs(cabinetVelY) > 0.001 || Math.abs(cabinetVelX) > 0.001)) {
      cabinetRotY += cabinetVelY * dt;
      cabinetRotX = Math.max(-1.18, Math.min(1.18, cabinetRotX + cabinetVelX * dt));
      const damp = Math.exp(-5.6 * dt);
      cabinetVelY *= damp;
      cabinetVelX *= damp;
      if (Math.abs(cabinetVelY) < 0.004) cabinetVelY = 0;
      if (Math.abs(cabinetVelX) < 0.004) cabinetVelX = 0;
      cabinetNeedsLayout = true;
    }

    if (cabinetNeedsLayout) {
      layoutCabinetItems(stageEl, specs);
      cabinetNeedsLayout = false;
    }

    updateAndDrawCabinetDust(dt);
    updateAndDrawCabinetCat(dt);
    cabinetAnimId = requestAnimationFrame(tick);
  };
  cabinetAnimId = requestAnimationFrame(tick);
}
function startCabinetOrbit(stageEl, itemEls) {
  stopCabinetOrbit();
  cabinetActiveStage = null;
  cabinetActiveSpecs = [];
  if (!stageEl || !itemEls.length) return;
  const n = itemEls.length;
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));

  const pinnedIndices = [];
  const otherIndices = [];
  itemEls.forEach((el, idx) => {
    if (el.dataset.cabPinned === "1") pinnedIndices.push(idx);
    else otherIndices.push(idx);
  });

  const coords = new Array(n);
  const pCount = pinnedIndices.length;
  const oCount = otherIndices.length;

  if (pCount === 0) {
    // Xếp các món quà đều quanh mặt cầu 3D (Fibonacci Sphere)
    for (let i = 0; i < n; i++) {
      let ux = 0;
      let uy = 0;
      let uz = 0.35;
      if (n === 1) {
        ux = 0; uy = 0; uz = 0.35;
      } else if (n === 2) {
        const side = i === 0 ? -1 : 1;
        ux = side * 0.78;
        uy = side * 0.1;
        uz = -side * 0.56;
      } else {
        const y = 1 - ((i + 0.5) * 2) / n;
        const r = Math.sqrt(Math.max(0, 1 - y * y));
        const theta = goldenAngle * i;
        ux = Math.cos(theta) * r;
        uy = y * 0.92;
        uz = Math.sin(theta) * r;
      }
      coords[i] = { ux, uy, uz };
    }
  } else {
    // Đặt các món "Ghim tâm điểm" ở vùng trung tâm mặt trước (uz gần +1)
    for (let k = 0; k < pCount; k++) {
      const idx = pinnedIndices[k];
      if (k === 0) {
        coords[idx] = { ux: 0, uy: 0, uz: 0.98 };
      } else {
        const cosPhi = Math.max(0.62, 0.90 - (k / Math.max(4, pCount + 1)) * 0.28);
        const sinPhi = Math.sqrt(Math.max(0, 1 - cosPhi * cosPhi));
        const ang = ((k - 1) / Math.max(1, pCount - 1)) * Math.PI * 2 - Math.PI * 0.4;
        coords[idx] = {
          ux: Math.cos(ang) * sinPhi,
          uy: Math.sin(ang) * sinPhi * 0.85,
          uz: cosPhi,
        };
      }
    }
    // Các món còn lại chia đều quanh phần cầu bên hông & phía sau để nhường tâm điểm
    const zMin = -0.96;
    const zMax = pCount >= 4 ? 0.35 : 0.55;
    for (let j = 0; j < oCount; j++) {
      const idx = otherIndices[j];
      if (oCount === 1) {
        coords[idx] = { ux: 0.68, uy: 0.12, uz: -0.72 };
      } else {
        const frac = j / (oCount - 1);
        const uz = zMin + frac * (zMax - zMin);
        const r = Math.sqrt(Math.max(0.04, 1 - uz * uz));
        const theta = goldenAngle * (j + 1);
        coords[idx] = {
          ux: Math.cos(theta) * r,
          uy: Math.sin(theta) * r * 0.90,
          uz,
        };
      }
    }
  }

  const specs = itemEls.map((el, i) => ({
    el,
    cabKey: el.dataset.cabItem || "",
    itemName: el.dataset.cabName || "",
    groupTitle: el.dataset.cabGroup || "",
    price: Number(el.dataset.cabPrice) || 0,
    qty: Math.max(1, Number(el.dataset.cabQty) || 1),
    status: el.dataset.cabStatus || "Đã có",
    ux: coords[i].ux,
    uy: coords[i].uy,
    uz: coords[i].uz,
    phase: i * 1.15,
    bobFreq: 1.35 + (i % 3) * 0.22,
  }));

  cabinetActiveStage = stageEl;
  cabinetActiveSpecs = specs;
  cabinetStageW = stageEl.clientWidth || 320;
  cabinetStageH = stageEl.clientHeight || 376;
  try { refreshCabinetStaticBg(); } catch (err) { console.error('[CabinetBG]', err); }
  layoutCabinetItems(stageEl, specs);
  cabinetNeedsLayout = false;
  resumeCabinetOrbitIfVisible();
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stopCabinetOrbit();
  else resumeCabinetOrbitIfVisible();
});
function findLinkedSeriesForGiftGroup(g) {
  if (!g || !g.title) return null;
  if (typeof findMatchingSeriesByTitle === "function") {
    return findMatchingSeriesByTitle(g.title);
  }
  const clean = normVN(g.title);
  const compact = clean.replace(/\s+/g, "");
  return (state.series || []).find((s) => {
    const st = normVN(s.title);
    return st === clean || st.replace(/\s+/g, "") === compact;
  }) || null;
}
function findLinkedGiftGroupForSeries(s) {
  if (!s || !s.title) return null;
  const sNorm = normVN(s.title);
  const sComp = sNorm.replace(/\s+/g, "");
  const aliasNorms = (s.aliases || "")
    .split(",")
    .map((a) => normVN(a))
    .filter(Boolean);
  let hit = (state.giftGroups || []).find((g) => {
    const gNorm = normVN(g.title);
    const gComp = gNorm.replace(/\s+/g, "");
    if (gNorm === sNorm || gComp === sComp) return true;
    return aliasNorms.some((a) => a === gNorm || a.replace(/\s+/g, "") === gComp);
  });
  if (hit) return hit;
  return (state.giftGroups || []).find((g) => findLinkedSeriesForGiftGroup(g)?.id === s.id) || null;
}
function getGiftGroupCoverSrc(g) {
  if (!g) return "";
  if (g.customCover) {
    const custom = resolveImg(g.cover);
    if (custom) return custom;
  }
  const linked = findLinkedSeriesForGiftGroup(g);
  const seriesCover = linked ? resolveImg(linked.cover) : "";
  if (seriesCover) return seriesCover;
  const ownCover = resolveImg(g.cover);
  if (ownCover) return ownCover;
  const firstGiftImg = (g.gifts || []).find((x) => resolveImg(x.image))?.image || "";
  return resolveImg(firstGiftImg);
}
function getGiftGroupCoverPosY(g) {
  if (!g) return 25;
  if (g.customPosY) return getCoverPosY(g);
  const linked = findLinkedSeriesForGiftGroup(g);
  if (linked && resolveImg(linked.cover)) return getCoverPosY(linked);
  return getCoverPosY(g);
}
function getPinnedGiftHunts() {
  return (state.pinned || []).filter((p) => p && (p.type === "gift" || p.type === "fes"));
}
function getPinnedGiftHuntsForGroup(g) {
  if (!g) return [];
  const linked = findLinkedSeriesForGiftGroup(g);
  const gNorm = normVN(g.title);
  const gComp = gNorm.replace(/\s+/g, "");
  return getPinnedGiftHunts().filter((p) => {
    if (linked && p.linkedSeriesId && p.linkedSeriesId === linked.id) return true;
    const refTitle = p.linkedSeriesTitle || p.title || "";
    const pNorm = normVN(refTitle);
    const pComp = pNorm.replace(/\s+/g, "");
    if (!pComp || !gComp) return false;
    if (pNorm === gNorm || pComp === gComp) return true;
    const minL = Math.min(pComp.length, gComp.length);
    const maxL = Math.max(pComp.length, gComp.length);
    if (minL < 5 || minL / maxL < 0.78) return false;
    const shorter = pNorm.length <= gNorm.length ? pNorm : gNorm;
    const longer = pNorm.length <= gNorm.length ? gNorm : pNorm;
    return (` ${longer} `).includes(` ${shorter} `);
  });
}
function renderMerch() {
  const kpiEl = document.getElementById("giftSummaryKpis");
  const container = document.getElementById("merchContainer");
  if (!kpiEl || !container) return;
  const q = normVN(filters.merchSearch);

  // Thống kê tổng toàn bộ quà (đồng bộ cả quà đang săn từ tab Săn kèo)
  let totalQtyAll = 0;
  let totalTypesAll = 0;
  let totalSpentAll = 0;
  let totalOwnedAll = 0;
  let totalHuntAll = 0;

  state.giftGroups.forEach((g) => {
    const st = getGroupGiftStats(g);
    totalQtyAll += st.qty;
    totalTypesAll += st.itemCount;
    totalSpentAll += st.spent;
    totalOwnedAll += st.owned;
    totalHuntAll += st.hunting;
  });

  const pinnedGiftHunts = getPinnedGiftHunts();
  totalHuntAll += pinnedGiftHunts.length;

  kpiEl.innerHTML = `
    <div class="gift-kpi">
      <div class="gift-kpi-label">Tổng số quà</div>
      <div class="gift-kpi-val mono">${totalQtyAll}</div>
      <div class="small-muted" style="font-size:10.5px;">${totalTypesAll} loại món</div>
    </div>
    <div class="gift-kpi">
      <div class="gift-kpi-label">Bộ có quà</div>
      <div class="gift-kpi-val mono">${state.giftGroups.length}</div>
      <div class="small-muted" style="font-size:10.5px;">Truyện & sách</div>
    </div>
    <div class="gift-kpi">
      <div class="gift-kpi-label">Tiền quà</div>
      <div class="gift-kpi-val mono">${fmtMoney(totalSpentAll)}</div>
      <div class="small-muted" style="font-size:10.5px;">Tổng đã chi</div>
    </div>`;

  const merchStatusEl = document.getElementById("merchStatusSummary");
  if (merchStatusEl) merchStatusEl.textContent = `Đã có ${totalOwnedAll} · Săn ${totalHuntAll}`;

  let list = state.giftGroups.filter((g) => {
    if (filters.merchPub !== "Tất cả" && !matchPublisherFilter(g.publisher, filters.merchPub)) {
      return false;
    }
    if (q) {
      const giftNames = (g.gifts || []).map((it) => `${it.name} ${it.note || ""}`).join(" ");
      const hay = normVN(`${g.title} ${g.publisher} ${g.note || ""} ${giftNames}`);
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (filters.merchSort === "name") {
    list = [...list].sort((a, b) => VI_COLLATOR.compare(a.title || "", b.title || ""));
  } else if (filters.merchSort === "qty") {
    const qtyMap = new Map(list.map((g) => [g.id, getGroupGiftStats(g).qty]));
    list = [...list].sort((a, b) => (qtyMap.get(b.id) || 0) - (qtyMap.get(a.id) || 0));
  } else if (filters.merchSort === "spent") {
    const spMap = new Map(list.map((g) => [g.id, getGroupGiftStats(g).spent]));
    list = [...list].sort((a, b) => (spMap.get(b.id) || 0) - (spMap.get(a.id) || 0));
  }

  const filteredQty = list.reduce((a, g) => a + getGroupGiftStats(g).qty, 0);
  const merchCountEl = document.getElementById("merchCountLabel");
  if (merchCountEl) merchCountEl.textContent = `${list.length} bộ có quà · ${filteredQty} quà`;

  stopCabinetOrbit();
  cabinetActiveStage = null;
  cabinetActiveSpecs = [];

  if (!list.length) {
    container.innerHTML = `
      <div class="empty">
        ${state.giftGroups.length ? '<canvas class="search-cat-canvas" data-search-cat="1" aria-hidden="true"></canvas>' : ""}
        <div class="empty-title">${state.giftGroups.length ? "Không tìm thấy truyện/quà phù hợp" : "Chưa có truyện tranh hay sách có quà nào"}</div>
        <div class="empty-desc">Tạo từng đầu truyện tranh/sách có quà, rồi bấm vào để thêm tên quà, ảnh quà, số lượng và giá tiền.</div>
        ${state.giftGroups.length ? "" : `<button class="btn btn-primary" id="emptyAddGiftGroupBtn">+ Tạo truyện có quà đầu tiên</button>`}
      </div>`;
    const btn = document.getElementById("emptyAddGiftGroupBtn");
    if (btn) btn.addEventListener("click", () => openGiftGroupForm());
    if (typeof mountSearchMagnifierCat === "function") mountSearchMagnifierCat(container);
    return;
  }

  const merchMode = state.merchView || "list";
  document.querySelectorAll("#merchViewSeg button").forEach((b) =>
    b.classList.toggle("active", b.dataset.mmode === merchMode)
  );

  if (merchMode === "gallery") {
    const cabFilter = state.cabinetStatusFilter || "all";
    let ownedCabCount = 0;
    let huntingCabCount = 0;
    const rawAllCards = [];
    list.forEach((g) => {
      (g.gifts || []).forEach((it) => {
        if (q) {
          const hay = normVN(`${g.title} ${g.publisher} ${it.name} ${it.note || ""} ${it.source || ""}`);
          if (!hay.includes(q)) return;
        }
        if ((it.status || "Đã có") === "Đã có") ownedCabCount++;
        else huntingCabCount++;
        rawAllCards.push({ g, it });
      });
    });

    const allCards = rawAllCards.filter(({ it }) => {
      const st = it.status || "Đã có";
      if (cabFilter === "owned") return st === "Đã có";
      if (cabFilter === "hunting") return st !== "Đã có";
      return true;
    });

    const lightLabels = { auto: "Đèn: Chuẩn", warm: "Đèn: Vàng ấm", cool: "Đèn: Băng", rainbow: "Đèn: Holo" };
    const curLight = state.cabinetLightMode || "auto";
    const cabToolbarHtml = `
      <div class="cabinet-ctrl-bar" id="cabinetCtrlBar">
        <div class="seg cab-status-seg" id="cabStatusSeg">
          <button type="button" class="${cabFilter === "all" ? "active" : ""}" data-cabst="all">Tất cả (${rawAllCards.length})</button>
          <button type="button" class="${cabFilter === "owned" ? "active" : ""}" data-cabst="owned">Đã có (${ownedCabCount})</button>
          <button type="button" class="${cabFilter === "hunting" ? "active" : ""}" data-cabst="hunting">Săn (${huntingCabCount})</button>
        </div>
        <div class="cab-ctrl-right">
          <button type="button" class="btn btn-sm cab-tool-pill" id="cabResetViewBtn" title="Xoay tủ kính về góc nhìn chuẩn chính diện">↺ Góc chuẩn</button>
          <button type="button" class="btn btn-sm cab-tool-pill ${state.cabinetAutoOrbit ? "active" : ""}" id="cabAutoOrbitBtn" title="Bật/tắt bàn xoay tự động 360°">⟳ ${state.cabinetAutoOrbit ? "Đang xoay" : "Tự xoay"}</button>
          <button type="button" class="btn btn-sm cab-tool-pill ${curLight !== "auto" ? "active" : ""}" id="cabLightModeBtn" title="Đổi ánh sáng đèn rọi trong tủ kính">${lightLabels[curLight] || "Đèn: Chuẩn"}</button>
        </div>
      </div>`;

    if (!allCards.length) {
      container.innerHTML = `
        ${rawAllCards.length ? cabToolbarHtml : ""}
        <div class="empty">
          <div class="empty-title">${rawAllCards.length ? "Không có món quà nào ở mục lọc này" : "Tủ kính chưa có món quà nào"}</div>
          <div class="empty-desc">${rawAllCards.length ? "Đổi bộ lọc ở thanh trên để xem các món khác trong tủ kính nhé." : "Bấm vào từng bộ ở chế độ Danh sách hoặc tạo mới để thêm ảnh standee, postcard, shikishi vào trưng bày nhé."}</div>
          <button class="btn btn-sm btn-primary" id="switchBackMerchListBtn">${rawAllCards.length ? "Hiện tất cả quà" : "Về Danh sách bộ"}</button>
        </div>`;
      const sb = container.querySelector("#switchBackMerchListBtn");
      if (sb) {
        sb.addEventListener("click", () => {
          if (rawAllCards.length) {
            state.cabinetStatusFilter = "all";
          } else {
            state.merchView = "list";
          }
          saveState();
          renderMerch();
        });
      }
      container.querySelector("#cabStatusSeg")?.addEventListener("click", (e) => {
        const b = e.target && e.target.closest ? e.target.closest("button[data-cabst]") : null;
        if (!b) return;
        state.cabinetStatusFilter = b.dataset.cabst;
        cabinetPage = 0;
        saveState();
        SFX.filter();
        renderMerch();
      });
      return;
    }

    const totalCabPages = Math.max(1, Math.ceil(allCards.length / CAB_PAGE_SIZE));
    if (cabinetPage >= totalCabPages) cabinetPage = totalCabPages - 1;
    if (cabinetPage < 0) cabinetPage = 0;
    const pageStart = cabinetPage * CAB_PAGE_SIZE;
    const pageCards = allCards.slice(pageStart, pageStart + CAB_PAGE_SIZE);
    const cabItemSz = pageCards.length >= 29 ? 56 : pageCards.length >= 19 ? 64 : 74;
    cabinetItemHalf = cabItemSz * 0.5;

    const missingCabRefs = [];
    pageCards.forEach(({ g, it }) => {
      if (it.image && typeof it.image === "string" && it.image.startsWith("img:") && !resolveImg(it.image)) {
        missingCabRefs.push(it.image);
      }
      if (g.cover && typeof g.cover === "string" && g.cover.startsWith("img:") && !resolveImg(g.cover)) {
        missingCabRefs.push(g.cover);
      }
    });
    if (missingCabRefs.length) {
      window._cabImgLoadGen = (window._cabImgLoadGen || 0) + 1;
      const myGen = window._cabImgLoadGen;
      ensureImgKeysLoaded(missingCabRefs).then((loaded) => {
        if (loaded > 0 && myGen === window._cabImgLoadGen && (state.merchView || "list") === "gallery") {
          renderMerch();
        }
      });
    }

    const itemsHtml = pageCards
      .map(({ g, it }) => {
        const imgSrc = resolveImg(it.image) || getGiftGroupCoverSrc(g);
        const qty = Math.max(1, Number(it.quantity) || 1);
        const isPinnedFront = Boolean(it.pinnedFront);
        return `
          <button type="button" class="cabinet-item${isPinnedFront ? " is-pinned-front" : ""}" data-cab-item="${esc(g.id + "::" + it.id)}" data-cab-name="${esc(it.name)}" data-cab-group="${esc(g.title)}" data-cab-price="${Number(it.price) || 0}" data-cab-qty="${qty}" data-cab-status="${esc(it.status || "Đã có")}" ${isPinnedFront ? 'data-cab-pinned="1"' : ""} title="${esc(it.name)} — ${esc(g.title)}">
            <span class="cabinet-item-media">
              ${
                imgSrc
                  ? `<img src="${esc(imgSrc)}" alt="${esc(it.name)}" loading="lazy" decoding="async" />`
                  : `<span class="cabinet-item-fallback">${esc(it.name)}</span>`
              }
              ${isPinnedFront ? `<span class="cabinet-item-pin-badge" aria-label="Ghim tâm điểm">★</span>` : ""}
              ${qty > 1 ? `<span class="cabinet-item-qty mono">x${qty}</span>` : ""}
            </span>
          </button>`;
      })
      .join("");

    const getCabinetHintText = () => {
      if (cabinetIsOpen) {
        return state.catEnabled === false
          ? "Vuốt giữa để xoay 3D · Kéo mép cửa vào trong để đóng"
          : "Vuốt để xoay quả cầu 3D · Chạm Nori để đóng";
      }
      return state.catEnabled === false
        ? "Tủ đang đóng · Kéo cửa ra hoặc chạm vào tủ để mở"
        : "Tủ đang đóng · Chạm kính hoặc Nori để mở";
    };

    const cabPagerHtml =
      totalCabPages > 1
        ? `<div class="cab-pager">
             <button type="button" class="btn btn-sm" id="cabPrevPageBtn" style="height:26px;" ${cabinetPage <= 0 ? "disabled" : ""}>‹ Tủ trước</button>
             <span class="mono small-muted">Tủ ${cabinetPage + 1}/${totalCabPages} · ${pageCards.length}/${allCards.length} món</span>
             <button type="button" class="btn btn-sm" id="cabNextPageBtn" style="height:26px;" ${cabinetPage >= totalCabPages - 1 ? "disabled" : ""}>Tủ sau ›</button>
           </div>`
        : "";

    container.innerHTML = `
      ${cabToolbarHtml}
      <div class="cabinet-wrap" style="--cab-item-sz:${cabItemSz}px;">
        <div class="cabinet-frame ${cabinetIsOpen ? "is-open" : ""} ${state.catEnabled === false ? "no-cat" : ""}" id="giftCabinetFrame">
          <div class="cabinet-stage" id="giftCabinetStage">
            <img class="cabinet-static-bg" id="cabinetStaticBg" src="" alt="" decoding="async" />
            <canvas class="cabinet-dust-canvas" id="cabinetDustCanvas" aria-hidden="true"></canvas>
            ${itemsHtml}
            <div class="cabinet-doors" id="giftCabinetDoors">
              <div class="cabinet-door cabinet-door-left"><span class="cabinet-handle"></span></div>
              <div class="cabinet-door cabinet-door-right"><span class="cabinet-handle"></span></div>
            </div>
            <div class="cabinet-edge-grip cabinet-edge-grip-left" data-edge-grip="left" aria-hidden="true"><span></span></div>
            <div class="cabinet-edge-grip cabinet-edge-grip-right" data-edge-grip="right" aria-hidden="true"><span></span></div>
          </div>
          <canvas class="cabinet-cat-canvas" id="cabinetCatCanvas" aria-hidden="true"></canvas>
          <button type="button" class="cabinet-cat-hit" id="cabinetCatHit" aria-label="Chạm Nori để mở hoặc đóng tủ kính" style="${state.catEnabled === false ? "display:none;" : ""}"></button>
        </div>
        <div class="cabinet-selected-line ${cabinetIsOpen ? "" : "is-hidden"}" id="cabinetSelectedLine"></div>
        ${cabPagerHtml}
        <div class="cabinet-sub-tip small-muted" id="cabinetStateHint">${getCabinetHintText()}</div>
      </div>`;

    const frameEl = container.querySelector("#giftCabinetFrame");
    const stageEl = container.querySelector("#giftCabinetStage");
    const catHitEl = container.querySelector("#cabinetCatHit");
    const stateHint = container.querySelector("#cabinetStateHint");
    const selLineEl = container.querySelector("#cabinetSelectedLine");
    cabinetSelectedEl = selLineEl;
    cabinetLastSelKey = "";

    const syncDoorUI = () => {
      frameEl.classList.toggle("is-open", cabinetIsOpen);
      frameEl.classList.toggle("no-cat", state.catEnabled === false);
      if (!cabinetIsOpen) {
        cabinetDragging = false;
        cabinetVelY = 0;
        cabinetVelX = 0;
        stageEl.classList.remove("is-dragging");
      }
      stateHint.textContent = getCabinetHintText();
      cabinetLastSelKey = "";
      cabinetNeedsLayout = true;
      if (cabinetActiveSpecs.length) {
        const curSel = cabinetActiveSpecs.find((sp) => sp._lastSel) || cabinetActiveSpecs[0];
        updateCabinetSelectedLine(curSel);
      }
    };

    if (selLineEl) {
      selLineEl.addEventListener("click", () => {
        if (!cabinetIsOpen || !selLineEl.dataset.cabItem) return;
        const [gid, iid] = selLineEl.dataset.cabItem.split("::");
        const g = state.giftGroups.find((x) => x.id === gid);
        const it = g && (g.gifts || []).find((x) => x.id === iid);
        if (g && it) {
          SFX.openBook();
          openCabinetGiftShowcase(gid, iid);
        }
      });
    }

    container.querySelector("#cabStatusSeg")?.addEventListener("click", (e) => {
      const b = e.target && e.target.closest ? e.target.closest("button[data-cabst]") : null;
      if (!b) return;
      state.cabinetStatusFilter = b.dataset.cabst;
      cabinetPage = 0;
      saveState();
      SFX.filter();
      renderMerch();
    });
    container.querySelector("#cabResetViewBtn")?.addEventListener("click", () => {
      SFX.filter();
      if (!cabinetIsOpen) setCabinetOpen(true);
      cabinetVelY = 0;
      cabinetVelX = 0;
      const twoPi = Math.PI * 2;
      cabinetRotY = ((cabinetRotY % twoPi) + twoPi + Math.PI) % twoPi - Math.PI;
      if (typeof isRichFx === "function" && !isRichFx()) {
        cabinetResetTarget = null;
        cabinetRotY = 0;
        cabinetRotX = 0;
      } else {
        cabinetResetTarget = { y: 0, x: 0 };
      }
      cabinetNeedsLayout = true;
      resumeCabinetOrbitIfVisible();
    });
    container.querySelector("#cabAutoOrbitBtn")?.addEventListener("click", (e) => {
      state.cabinetAutoOrbit = !state.cabinetAutoOrbit;
      saveState();
      SFX.filter();
      const btn = e.currentTarget;
      btn.classList.toggle("active", state.cabinetAutoOrbit);
      btn.textContent = `⟳ ${state.cabinetAutoOrbit ? "Đang xoay" : "Tự xoay"}`;
      if (state.cabinetAutoOrbit && !cabinetIsOpen) {
        setCabinetOpen(true);
      }
      resumeCabinetOrbitIfVisible();
    });
    container.querySelector("#cabLightModeBtn")?.addEventListener("click", (e) => {
      const modes = ["auto", "warm", "cool", "rainbow"];
      const idx = modes.indexOf(state.cabinetLightMode || "auto");
      const next = modes[(idx + 1) % modes.length];
      state.cabinetLightMode = next;
      saveState();
      SFX.lamp(next === "cool");
      const btn = e.currentTarget;
      btn.classList.toggle("active", next !== "auto");
      btn.textContent = lightLabels[next] || "Đèn: Chuẩn";
    });

    initCabinetDust(container.querySelector("#cabinetDustCanvas"));
    initCabinetCat(container.querySelector("#cabinetCatCanvas"), catHitEl, frameEl);

    const setCabinetOpen = (openVal, opts = {}) => {
      if (cabinetIsOpen === openVal) return;
      if (openVal) {
        const act = opts.fromKnock ? "knockOpen" : "open";
        triggerCabinetCatAction(
          act,
          () => {
            cabinetIsOpen = true;
            cabCat.lastEvalKey = "";
            cabCat.pounceCD = 5.0 + Math.random() * 4.5;
            if (state.catEnabled !== false && isCatSoundOn()) SFX.catGlassOpen();
            else SFX.openBook();
            syncDoorUI();
          },
          opts
        );
      } else {
        triggerCabinetCatAction("close", () => {
          cabinetIsOpen = false;
          cabCat.lastEvalKey = "";
          cabCat.dizzyTimer = 0;
          cabCat.spinAccum = 0;
          cabCat.ptrActive = false;
          cabCat.wipeCD = 8.5 + Math.random() * 6.0;
          if (state.catEnabled !== false && isCatSoundOn()) SFX.catGlassClose();
          else SFX.close();
          syncDoorUI();
        });
      }
    };

    if (catHitEl) {
      let lastCatTapTs = 0;
      bindUniversalCatPetting(catHitEl, {
        charId: () => (typeof isLotrSurface === "function" && isLotrSurface() && typeof getLotrCharForSlot === "function" ? getLotrCharForSlot("cabinet") : "momonga"),
        stopProp: true,
        onTap: () => {
          const now = performance.now();
          if (now - lastCatTapTs < 260) return;
          lastCatTapTs = now;
          setCabinetOpen(!cabinetIsOpen);
        },
        onPetStart: () => {
          if (cabCat.phase === "toWipe" || cabCat.phase === "wiping" || cabCat.phase === "toPounce" || cabCat.phase === "pounceDust") {
            cabCat.phase = "sit";
            cabCat.timer = 0;
          }
          cabCat.dizzyTimer = 0;
          cabCat.isPetting = true;
          cabCat.bellyTimer = 0;
          cabCat.fxCD = 0.06;
          spawnCabCatParticle("heart", cabCat.x, 14, { vx: 0, vy: -15, life: 0.9, size: 4.8 });
          resumeCabinetOrbitIfVisible();
        },
        onPetEnd: () => {
          cabCat.isPetting = false;
          cabCat.bellyTimer = 3.4;
          if (typeof isChiikawaSurface === "function" && isChiikawaSurface()) {
            cabCat.fluffTimer = 1.5;
            if (typeof SFX.catSquirrelFx === "function") SFX.catSquirrelFx("cuteBeg");
          }
          cabCat.fxCD = 0.25;
          spawnCabCatParticle("heart", cabCat.x - 10, 16, { vx: -7, vy: -15, life: 0.95, size: 4.5 });
          spawnCabCatParticle("heart", cabCat.x + 10, 14, { vx: 7, vy: -17, life: 1.0, size: 4.8 });
          spawnCabCatParticle("star", cabCat.x, 12, { vx: 0, vy: -13, life: 0.88, size: 3.9 });
        },
      });
    }

    // Kéo tay xoay khối cầu 3D (có quán tính) + khi ẩn Nori cho phép kéo trực tiếp 2 cánh cửa kính đóng/mở bằng tay!
    let activePtrId = null;
    let startX = 0;
    let startY = 0;
    let lastX = 0;
    let lastY = 0;
    let lastMoveTs = 0;
    let didDrag = false;
    let downTarget = null;
    let doorDragMode = ""; // "" | "close" | "open"
    let doorDragSide = ""; // "left" | "right"
    let doorDragPendingSide = "";
    let doorStageRect = null;
    let doorCurAng = 0;
    let doorLastVelX = 0;

    const releaseManualDoor = (targetOpen) => {
      // Gỡ class is-pulling-close trước khi xoá inline transform để Safari tự chạy transition đóng/mở mượt từ góc tay đang cầm!
      if (cabCat.frameEl) {
        cabCat.frameEl.classList.remove("is-pulling-close");
        void cabCat.frameEl.offsetWidth;
      }
      if (cabCat.doorL) {
        cabCat.doorL.style.transform = "";
        cabCat.doorL.style.opacity = "";
      }
      if (cabCat.doorR) {
        cabCat.doorR.style.transform = "";
        cabCat.doorR.style.opacity = "";
      }
      const changed = cabinetIsOpen !== targetOpen;
      cabinetIsOpen = targetOpen;
      if (changed) {
        if (targetOpen) SFX.openBook();
        else SFX.close();
      }
      syncDoorUI();
    };

    let knockPtrId = null;
    let knockStartX = 0;
    let knockStartY = 0;
    let knockRelX = 0;
    let knockRelY = 0;

    const spawnGlassKnockRing = (rx, ry) => {
      const ring = document.createElement("span");
      ring.className = "cabinet-knock-ring";
      ring.style.left = `${Math.round(rx)}px`;
      ring.style.top = `${Math.round(ry)}px`;
      stageEl.appendChild(ring);
      setTimeout(() => { try { ring.remove(); } catch {} }, 540);
    };

    const syncCabCatPointer = (clientX, clientY, rectOverride = null) => {
      if (state.catEnabled === false) return;
      if (cabCat.phase === "toPounce" || cabCat.phase === "pounceDust") return;
      const rect = rectOverride || doorStageRect || stageEl.getBoundingClientRect();
      const sw = Math.max(1, rect.width);
      const sh = Math.max(1, rect.height);
      const relX = clientX - rect.left;
      const relY = clientY - rect.top;
      const catX = cabCat.w >= 40 ? cabCat.x : sw - 44;
      const midY = sh * 0.50;
      const rawY = relY < midY
        ? (relY - midY) / Math.max(60, midY)
        : (relY - midY) / Math.max(50, sh * 0.40);
      cabCat.ptrActive = true;
      cabCat.ptrNormX = Math.max(-1, Math.min(1, (relX - catX) / Math.max(85, sw * 0.35)));
      cabCat.ptrNormY = Math.max(-1, Math.min(1, rawY));
    };

    stageEl.addEventListener("pointerdown", (e) => {
      if (activePtrId !== null) return;
      const rect = stageEl.getBoundingClientRect();
      const relX = e.clientX - rect.left;
      const relY = e.clientY - rect.top;
      const sw = Math.max(1, rect.width);
      if (state.catEnabled !== false) {
        syncCabCatPointer(e.clientX, e.clientY, rect);
      }

      if (!cabinetIsOpen) {
        // Khi tủ đóng & có Nori: ghi nhận cú chạm nhẹ (gõ kính) mà vẫn giữ nguyên vuốt dọc cuộn trang!
        if (state.catEnabled !== false) {
          knockPtrId = e.pointerId;
          knockStartX = e.clientX;
          knockStartY = e.clientY;
          knockRelX = relX;
          knockRelY = relY;
          return;
        }
        activePtrId = e.pointerId;
        startX = lastX = e.clientX;
        startY = lastY = e.clientY;
        lastMoveTs = performance.now();
        didDrag = false;
        doorDragMode = "";
        doorDragSide = relX < sw * 0.5 ? "left" : "right";
        doorDragPendingSide = "";
        doorStageRect = rect;
        doorCurAng = 0;
        doorLastVelX = 0;
        return;
      }

      activePtrId = e.pointerId;
      startX = lastX = e.clientX;
      startY = lastY = e.clientY;
      lastMoveTs = performance.now();
      didDrag = false;
      downTarget = e.target;
      doorDragMode = "";
      doorDragSide = "";
      doorDragPendingSide = "";
      doorStageRect = rect;
      doorLastVelX = 0;
      cabinetResetTarget = null;
      cabinetVelY = 0;
      cabinetVelX = 0;

      // Khi ẩn Nori & tủ đang mở: chạm mép trái/phải hoặc tay nắm mép cửa để kéo đóng tủ kính!
      if (state.catEnabled === false) {
        const gripEl = e.target && e.target.closest ? e.target.closest("[data-edge-grip]") : null;
        if (gripEl) {
          doorDragMode = "close";
          doorDragSide = gripEl.dataset.edgeGrip === "left" ? "left" : "right";
          doorCurAng = getCabinetEdgeAngleDeg(sw);
          setDoorAngleDeg(doorCurAng);
        } else if (relX <= 36) {
          doorDragPendingSide = "left";
        } else if (relX >= sw - 36) {
          doorDragPendingSide = "right";
        }
      }
      stageEl.setPointerCapture?.(e.pointerId);
    });

    stageEl.addEventListener("pointermove", (e) => {
      if (state.catEnabled !== false) {
        if (e.pointerId === activePtrId || e.pointerId === knockPtrId || e.pointerType === "mouse") {
          syncCabCatPointer(e.clientX, e.clientY, e.pointerId === activePtrId ? doorStageRect : null);
        }
      }
      if (e.pointerId !== activePtrId) return;
      const now = performance.now();
      const dt = Math.max(0.008, (now - lastMoveTs) / 1000);
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      const totalDx = e.clientX - startX;
      const totalDy = e.clientY - startY;
      const totalDist = Math.hypot(totalDx, totalDy);

      if (!cabinetIsOpen) {
        if (!doorDragMode && totalDist > 8) {
          if (Math.abs(totalDx) > Math.abs(totalDy) * 1.15) {
            doorDragMode = "open";
            doorDragSide = totalDx < 0 ? "left" : "right";
            didDrag = true;
            stageEl.setPointerCapture?.(e.pointerId);
          } else {
            // Vuốt dọc để cuộn trang bình thường
            didDrag = true;
            return;
          }
        }
        if (doorDragMode === "open" && doorStageRect) {
          e.preventDefault();
          const sw = Math.max(1, doorStageRect.width);
          const relX = e.clientX - doorStageRect.left;
          const handX = doorDragSide === "right" ? relX : (sw - relX);
          doorCurAng = setDoorAngleFromHand(handX, sw);
          doorLastVelX = dx / dt;
          lastMoveTs = now;
          lastX = e.clientX;
          lastY = e.clientY;
        }
        return;
      }

      // Kiểm tra nếu người dùng bắt đầu kéo từ sát mép trái/phải vào giữa để đóng cửa (khi ẩn Nori)
      if (!didDrag && doorDragPendingSide && totalDist > 6) {
        const inward = (doorDragPendingSide === "right" && totalDx < -4) || (doorDragPendingSide === "left" && totalDx > 4);
        if (inward && Math.abs(totalDx) >= Math.abs(totalDy) * 0.85) {
          doorDragMode = "close";
          doorDragSide = doorDragPendingSide;
          didDrag = true;
        }
        doorDragPendingSide = "";
      }

      if (doorDragMode === "close" && doorStageRect) {
        e.preventDefault();
        didDrag = true;
        const sw = Math.max(1, doorStageRect.width);
        const relX = e.clientX - doorStageRect.left;
        const handX = doorDragSide === "right" ? relX : (sw - relX);
        doorCurAng = setDoorAngleFromHand(handX, sw);
        doorLastVelX = dx / dt;
        lastMoveTs = now;
        lastX = e.clientX;
        lastY = e.clientY;
        return;
      }

      if (!didDrag && totalDist > 6) {
        didDrag = true;
        cabinetDragging = true;
        stageEl.classList.add("is-dragging");
      }
      if (!didDrag) return;
      e.preventDefault();

      lastMoveTs = now;
      lastX = e.clientX;
      lastY = e.clientY;

      const dRotY = dx * 0.0092;
      const dRotX = -dy * 0.0082;
      cabinetRotY += dRotY;
      cabinetRotX = Math.max(-1.18, Math.min(1.18, cabinetRotX + dRotX));
      cabinetVelY = Math.max(-6, Math.min(6, dRotY / dt));
      cabinetVelX = Math.max(-5, Math.min(5, dRotX / dt));

      cabinetNeedsLayout = true;
    });

    const finishDrag = (e, isCancel) => {
      if (e.pointerId !== activePtrId) return;
      activePtrId = null;
      cabinetDragging = false;
      stageEl.classList.remove("is-dragging");
      if (performance.now() - lastMoveTs > 90) {
        cabinetVelY = 0;
        cabinetVelX = 0;
        doorLastVelX = 0;
      }

      if (doorDragMode === "close") {
        const sw = (doorStageRect && doorStageRect.width) || cabinetStageW || 320;
        const edgeAng = Math.max(20, getCabinetEdgeAngleDeg(sw));
        const closedRatio = 1 - doorCurAng / edgeAng;
        const inwardFlick = (doorDragSide === "right" && doorLastVelX < -240) || (doorDragSide === "left" && doorLastVelX > 240);
        const shouldClose = !isCancel && (closedRatio >= 0.3 || (closedRatio > 0.1 && inwardFlick));
        doorDragMode = "";
        doorDragSide = "";
        doorDragPendingSide = "";
        doorStageRect = null;
        downTarget = null;
        releaseManualDoor(!shouldClose);
        return;
      }

      if (doorDragMode === "open") {
        const sw = (doorStageRect && doorStageRect.width) || cabinetStageW || 320;
        const edgeAng = Math.max(20, getCabinetEdgeAngleDeg(sw));
        const openRatio = doorCurAng / edgeAng;
        const outwardFlick = (doorDragSide === "right" && doorLastVelX > 240) || (doorDragSide === "left" && doorLastVelX < -240);
        const shouldOpen = !isCancel && (openRatio >= 0.28 || (openRatio > 0.08 && outwardFlick));
        doorDragMode = "";
        doorDragSide = "";
        doorDragPendingSide = "";
        doorStageRect = null;
        downTarget = null;
        releaseManualDoor(shouldOpen);
        return;
      }

      doorDragPendingSide = "";
      doorStageRect = null;

      if (!didDrag && !isCancel) {
        if (!cabinetIsOpen) {
          if (state.catEnabled === false) setCabinetOpen(true);
        } else {
          const itemBtn = downTarget && downTarget.closest ? downTarget.closest(".cabinet-item") : null;
          if (itemBtn && itemBtn.dataset.cabItem) {
            const [gid, iid] = itemBtn.dataset.cabItem.split("::");
            const g = state.giftGroups.find((x) => x.id === gid);
            const it = g && (g.gifts || []).find((x) => x.id === iid);
            if (g && it) {
              SFX.openBook();
              openCabinetGiftShowcase(gid, iid);
            }
          }
        }
      }
      downTarget = null;
    };

    stageEl.addEventListener("pointerup", (e) => {
      if (e.pointerType !== "mouse") cabCat.ptrActive = false;
      if (knockPtrId !== null && e.pointerId === knockPtrId) {
        knockPtrId = null;
        if (!cabinetIsOpen && state.catEnabled !== false) {
          const moved = Math.hypot(e.clientX - knockStartX, e.clientY - knockStartY);
          if (moved < 10) {
            ensureAudioCtx();
            spawnGlassKnockRing(knockRelX, knockRelY);
            setCabinetOpen(true, { fromKnock: true, knockX: knockRelX });
          }
        }
        return;
      }
      finishDrag(e, false);
    });
    stageEl.addEventListener("pointercancel", (e) => {
      cabCat.ptrActive = false;
      if (knockPtrId !== null && e.pointerId === knockPtrId) {
        knockPtrId = null;
        return;
      }
      finishDrag(e, true);
    });
    stageEl.addEventListener("pointerleave", (e) => {
      if (activePtrId === null && knockPtrId === null) {
        cabCat.ptrActive = false;
      }
    });
    stageEl.addEventListener(
      "wheel",
      (e) => {
        if (!cabinetIsOpen) return;
        e.preventDefault();
        const dx = Math.abs(e.deltaX) > 0.5 ? e.deltaX : e.shiftKey ? e.deltaY : e.deltaY * 0.85;
        const dy = Math.abs(e.deltaX) > 0.5 ? e.deltaY * 0.55 : 0;
        cabinetVelY = Math.max(-5.5, Math.min(5.5, cabinetVelY + dx * 0.012));
        cabinetVelX = Math.max(-4.5, Math.min(4.5, cabinetVelX - dy * 0.01));
        cabinetNeedsLayout = true;
        resumeCabinetOrbitIfVisible();
      },
      { passive: false }
    );

    const prevCabBtn = container.querySelector("#cabPrevPageBtn");
    if (prevCabBtn) {
      prevCabBtn.addEventListener("click", () => {
        if (cabinetPage <= 0) return;
        cabinetPage--;
        SFX.filter();
        renderMerch();
      });
    }
    const nextCabBtn = container.querySelector("#cabNextPageBtn");
    if (nextCabBtn) {
      nextCabBtn.addEventListener("click", () => {
        if (cabinetPage >= totalCabPages - 1) return;
        cabinetPage++;
        SFX.filter();
        renderMerch();
      });
    }

    const itemEls = [...stageEl.querySelectorAll(".cabinet-item")];
    startCabinetOrbit(stageEl, itemEls);
    return;
  }

  const hasAnyGiftCover = list.some((g) => Boolean(getGiftGroupCoverSrc(g)));
  const editGiftPos = Boolean(window._merchListCropEditMode) && hasAnyGiftCover;
  const giftPosBarHtml = hasAnyGiftCover
    ? `<div class="list-pos-bar">
         <span>${editGiftPos ? "Kéo thanh trượt từng dòng để chỉnh góc ảnh" : `${list.length} bộ có quà`}</span>
         <button type="button" class="btn btn-pos-toggle ${editGiftPos ? "btn-primary" : ""}" id="toggleMerchPosEditBtn">${editGiftPos ? "✓ Xong" : "Chỉnh góc ảnh"}</button>
       </div>`
    : "";

  container.innerHTML = `${giftPosBarHtml}<div class="merch-list">${list
    .map((g, idx) => {
      const st = getGroupGiftStats(g);
      const groupPinnedHunts = getPinnedGiftHuntsForGroup(g);
      const groupHuntTotal = st.hunting + groupPinnedHunts.length;
      const thumbSrc = getGiftGroupCoverSrc(g);
      const posY = getGiftGroupCoverPosY(g);
      const cardHtml = `
        <div class="gift-group-card ${idx < 18 ? "fx-card-in" : ""} ${thumbSrc ? "has-bg-cover" : ""} ${editGiftPos && thumbSrc ? "is-pos-editing" : ""}" ${idx < 18 ? `style="--stagger:${idx}"` : ""} data-open-group="${esc(g.id)}">
          ${thumbSrc ? `<div class="row-bg-cover"><img src="${esc(thumbSrc)}" style="object-position:center ${posY}%;" alt="" loading="lazy" decoding="async" /></div>` : ""}
          <div style="flex:1; min-width:0;">
            <div class="row-text-scrim">
              <div style="font-size:13.5px; font-weight:600; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(g.title)}</div>
              <div class="small-muted" style="margin-top:2px;">${esc(g.publisher)} · ${st.qty} quà${groupHuntTotal ? ` · Đang săn ${groupHuntTotal}` : ""}</div>
            </div>
          </div>
          <div class="row-text-scrim is-right" style="text-align:right; align-items:flex-end; flex-shrink:0;">
            <div class="mono" style="font-size:13px; font-weight:600;">${fmtMoney(st.spent)}</div>
            <div class="small-muted" style="margin-top:2px;">Mở →</div>
          </div>
        </div>`;
      if (editGiftPos && thumbSrc) {
        return `
          <div class="row-pos-group">
            ${cardHtml}
            <div class="row-pos-ctrl" data-mpos-ctrl="1">
              <span class="row-pos-lbl mono" data-mpos-val="${esc(g.id)}">${posY}%</span>
              <input type="range" class="row-pos-slider" min="0" max="100" value="${posY}" data-mpos-group="${esc(g.id)}" aria-label="Chỉnh góc ảnh ${esc(g.title)}" />
              <button type="button" class="row-pos-reset" data-mpos-reset="${esc(g.id)}" title="Đồng bộ lại góc ảnh bộ truyện">↺</button>
            </div>
          </div>`;
      }
      return cardHtml;
    })
    .join("")}</div>`;

  const toggleMerchPosBtn = container.querySelector("#toggleMerchPosEditBtn");
  if (toggleMerchPosBtn) {
    toggleMerchPosBtn.addEventListener("click", () => {
      window._merchListCropEditMode = !window._merchListCropEditMode;
      SFX.filter();
      renderMerch();
    });
  }

  if (editGiftPos) {
    container.querySelectorAll("[data-mpos-ctrl]").forEach((ctrl) => {
      ctrl.addEventListener("click", (e) => e.stopPropagation());
      ctrl.addEventListener("pointerdown", (e) => e.stopPropagation());
    });
    container.querySelectorAll("[data-mpos-group]").forEach((slider) => {
      const gid = slider.dataset.mposGroup;
      const grp = slider.closest(".row-pos-group");
      const img = grp ? grp.querySelector(".row-bg-cover img") : null;
      const lbl = grp ? grp.querySelector(`[data-mpos-val="${CSS.escape(gid)}"]`) : null;
      slider.addEventListener("input", () => {
        const val = Math.max(0, Math.min(100, Math.round(Number(slider.value) || 0)));
        if (img) img.style.objectPosition = `center ${val}%`;
        if (lbl) lbl.textContent = `${val}%`;
      });
      slider.addEventListener("change", () => {
        const val = Math.max(0, Math.min(100, Math.round(Number(slider.value) || 0)));
        const item = state.giftGroups.find((x) => x.id === gid);
        if (item) {
          item.coverPosY = val;
          item.customPosY = true;
          saveState();
          SFX.filter();
        }
      });
    });
    container.querySelectorAll("[data-mpos-reset]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const gid = btn.dataset.mposReset;
        const item = state.giftGroups.find((x) => x.id === gid);
        if (item) {
          item.customPosY = false;
          const syncedPos = getGiftGroupCoverPosY(item);
          item.coverPosY = syncedPos;
          const grp = btn.closest(".row-pos-group");
          const img = grp ? grp.querySelector(".row-bg-cover img") : null;
          const lbl = grp ? grp.querySelector(`[data-mpos-val="${CSS.escape(gid)}"]`) : null;
          const slider = grp ? grp.querySelector(`[data-mpos-group="${CSS.escape(gid)}"]`) : null;
          if (img) img.style.objectPosition = `center ${syncedPos}%`;
          if (lbl) lbl.textContent = `${syncedPos}%`;
          if (slider) slider.value = String(syncedPos);
          saveState();
          SFX.filter();
        }
      });
    });
  }

  container.querySelectorAll("[data-open-group]").forEach((el) => {
    el.addEventListener("click", () => {
      if (window._merchListCropEditMode) return;
      SFX.openBook();
      openGiftGroupDetail(el.dataset.openGroup);
    });
  });
}
function openCabinetGiftShowcase(groupId, itemId) {
  const g = state.giftGroups.find((x) => x.id === groupId);
  if (!g) return;
  const it = (g.gifts || []).find((x) => x.id === itemId);
  if (!it) return;
  const imgSrc = resolveImg(it.image) || getGiftGroupCoverSrc(g);
  const qty = Math.max(1, Number(it.quantity) || 1);
  const isOwned = (it.status || "Đã có") === "Đã có";
  const linkedSeries = findLinkedSeriesForGiftGroup(g);

  const html = `
    <div class="cab-showcase-card">
      <div class="cab-showcase-media ambient-cover is-holo" id="cabShowcaseMedia" style="${imgSrc ? "cursor:zoom-in;" : ""}">
        ${
          imgSrc
            ? `<img src="${esc(imgSrc)}" alt="${esc(it.name)}" />`
            : `<div class="cab-showcase-empty">${esc(it.name)}</div>`
        }
        ${qty > 1 ? `<span class="cab-showcase-qty mono">×${qty}</span>` : ""}
      </div>
      <div class="cab-showcase-meta">
        <div class="cab-showcase-badges">
          <button type="button" class="tag status-cycle ${isOwned ? "is-owned" : "is-hunting"}" id="cabQuickToggleStatusBtn" title="Bấm để đổi nhanh trạng thái">
            ${isOwned ? "✓ Đã có" : "◎ Đang săn"}
          </button>
          <button type="button" class="tag cab-pin-btn ${it.pinnedFront ? "is-pinned" : ""}" id="cabPinFrontBtn" aria-pressed="${Boolean(it.pinnedFront)}" title="Ghim món này ra mặt trước tâm điểm của tủ kính 3D">
            ${it.pinnedFront ? "★ Đã ghim tâm điểm" : "★ Ghim tâm điểm"}
          </button>
          <span class="tag">${esc(it.source || "Kèm bản ĐB")}</span>
          ${it.price > 0 ? `<span class="tag mono">${fmtMoney(it.price)}</span>` : `<span class="tag">Quà tặng kèm</span>`}
          ${it.date ? `<span class="tag mono">${esc(it.date)}</span>` : ""}
        </div>
        <div class="cab-showcase-group">
          Thuộc bộ: <strong>${esc(g.title)}</strong> <span class="small-muted">(${esc(g.publisher || "Khác")})</span>
        </div>
        ${it.note ? `<div class="cab-showcase-note">${esc(it.note)}</div>` : ""}
      </div>
      <div style="display:flex; gap:8px; flex-wrap:wrap; justify-content:space-between; padding-top:8px; border-top:1px solid var(--line);">
        <div style="display:flex; gap:6px;">
          <button type="button" class="btn btn-sm" id="cabOpenGroupBtn">Xem bộ quà</button>
          ${linkedSeries ? `<button type="button" class="btn btn-sm" id="cabOpenSeriesBtn">Tới bộ truyện</button>` : ""}
        </div>
        <button type="button" class="btn btn-sm btn-primary" id="cabEditGiftBtn">✎ Chỉnh sửa</button>
      </div>
    </div>`;

  openModal(it.name || "Trưng bày quà", html, (body) => {
    const mediaEl = body.querySelector("#cabShowcaseMedia");
    if (mediaEl && imgSrc && typeof openImageLightbox === "function") {
      mediaEl.addEventListener("click", () => {
        openImageLightbox(imgSrc, `${it.name} — ${g.title}`);
      });
    }
    body.querySelector("#cabQuickToggleStatusBtn")?.addEventListener("click", (e) => {
      pushUndo(`đổi trạng thái quà "${it.name}"`);
      it.status = (it.status || "Đã có") === "Đã có" ? "Đang săn" : "Đã có";
      saveState();
      SFX.status(it.status === "Đã có" ? 1 : 0);
      if (it.status === "Đã có" && typeof spawnCelebrationFromEl === "function") {
        spawnCelebrationFromEl(e.currentTarget, 12);
      }
      renderMerch();
      openCabinetGiftShowcase(groupId, itemId);
    });
    body.querySelector("#cabPinFrontBtn")?.addEventListener("click", (e) => {
      pushUndo(`${it.pinnedFront ? "bỏ ghim" : "ghim"} "${it.name}" tâm điểm tủ kính`);
      it.pinnedFront = !it.pinnedFront;
      saveState();
      if (it.pinnedFront) {
        SFX.pop();
        if (typeof spawnCelebrationFromEl === "function") spawnCelebrationFromEl(e.currentTarget, 10);
      } else {
        SFX.filter();
      }
      renderMerch();
      openCabinetGiftShowcase(groupId, itemId);
      showToast(it.pinnedFront ? `Đã ghim "${it.name}" ra tâm điểm tủ kính!` : `Đã bỏ ghim "${it.name}".`);
    });
    body.querySelector("#cabOpenGroupBtn")?.addEventListener("click", () => {
      SFX.openBook();
      openGiftGroupDetail(groupId);
    });
    body.querySelector("#cabOpenSeriesBtn")?.addEventListener("click", () => {
      if (linkedSeries && typeof openSeriesDetail === "function") {
        SFX.openBook();
        openSeriesDetail(linkedSeries.id);
      }
    });
    body.querySelector("#cabEditGiftBtn")?.addEventListener("click", () => {
      SFX.tap();
      openGiftItemForm(groupId, itemId);
    });
  });
}

// Tạo / Sửa đầu Truyện tranh / Sách có quà
async function openGiftGroupForm(groupId = null, prefillSeriesId = null) {
  const modalTok = claimModalOpenToken();
  const g = groupId ? state.giftGroups.find((x) => x.id === groupId) : null;
  const prefillS = !g && prefillSeriesId ? (state.series || []).find((x) => x.id === prefillSeriesId) : null;
  if (g) {
    const linked = findLinkedSeriesForGiftGroup(g);
    await ensureImgKeysLoaded([g.cover, linked?.cover]);
    if (!isModalOpenTokenCurrent(modalTok)) return;
  } else if (prefillS?.cover) {
    await ensureImgKeysLoaded([prefillS.cover]);
    if (!isModalOpenTokenCurrent(modalTok)) return;
  }
  let currentCover = g ? getGiftGroupCoverSrc(g) : (prefillS ? resolveImg(prefillS.cover) : "");
  let currentCoverPosY = g ? getGiftGroupCoverPosY(g) : (prefillS ? getCoverPosY(prefillS) : 25);
  let isCustomCover = Boolean(g?.customCover);
  let isCustomPosY = Boolean(g?.customPosY);

  // Chọn nhanh bằng ảnh bìa truyện giống bên Săn kèo (ưu tiên bộ chưa có bên tab Quà)
  const existingTitles = new Set(state.giftGroups.map((x) => normVN(x.title)));
  const shelfSuggestions = !g
    ? [...(state.series || [])]
        .filter((s) => !existingTitles.has(normVN(s.title)) || (prefillS && s.id === prefillS.id))
        .sort((a, b) => VI_COLLATOR.compare(a.title || "", b.title || ""))
    : [];

  const html = `
    <form id="giftGroupForm" class="form-grid">
      ${
        shelfSuggestions.length
          ? `<div class="field">
               <label>Chọn ảnh bộ truyện có sẵn (hoặc Bộ mới)</label>
               <div class="search-wrap cov-strip-search-wrap">
                 <svg class="search-ico" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><line x1="20" y1="20" x2="16.65" y2="16.65"/></svg>
                 <input type="search" class="search-input cov-strip-search" id="ggSeriesSearchIn" placeholder="Tìm nhanh tên truyện..." autocomplete="off" />
               </div>
               <div class="pin-cover-strip" id="ggCoverStrip">
                 <button type="button" class="pin-cov-item ${!prefillS ? "active" : ""}" data-pick-shelf="__new__" data-cov-keep="1">
                   <span class="pin-cov-box">+</span>
                   <span class="pin-cov-lbl">Bộ mới</span>
                 </button>
                 ${shelfSuggestions
                   .map((s) => {
                     const cSrc = resolveImg(s.cover);
                     const isAct = prefillS && s.id === prefillS.id;
                     const hay = normVN(`${s.title} ${s.aliases || ""} ${s.author || ""} ${s.publisher || ""}`);
                     return `
                       <button type="button" class="pin-cov-item ${isAct ? "active" : ""}" data-pick-shelf="${esc(s.id)}" data-cov-hay="${esc(hay)}" title="${esc(s.title)}">
                         <span class="pin-cov-box">${
                           cSrc
                             ? `<img src="${esc(cSrc)}" alt="" loading="lazy" decoding="async" />`
                             : `<span class="mono">${esc((s.title || "?").slice(0, 2).toUpperCase())}</span>`
                         }</span>
                         <span class="pin-cov-lbl">${esc(s.title)}</span>
                       </button>`;
                   })
                   .join("")}
               </div>
             </div>`
          : ""
      }
      <div class="field">
        <label>Tên truyện tranh / sách có quà *</label>
        <input name="title" id="ggTitleInput" required value="${esc(g?.title || prefillS?.title || "")}" placeholder="VD: Dungeon Meshi, Chainsaw Man, Rừng Na Uy..." />
      </div>
      <div class="form-row-2">
        <div class="field">
          <label>Nhà xuất bản</label>
          ${renderPublisherSelectFieldHtml({ name: "publisher", id: "ggPubSelect", selected: g?.publisher || prefillS?.publisher || getSafeDefaultPublisher() })}
        </div>
        <div class="field">
          <label>Ngày mua / nhận</label>
          <input name="date" id="ggDateInput" type="date" value="${esc(g?.createdAt || todayISO())}" />
        </div>
      </div>
      <div class="field">
        <label>Ảnh đại diện bộ (tuỳ chọn)</label>
        <div class="cover-preview-wrap">
          <div class="cover-preview" id="ggCoverPreview">
            ${currentCover ? `<img src="${esc(currentCover)}" alt="" />` : "Chưa có"}
          </div>
          <div style="flex:1; min-width:0; display:flex; flex-direction:column; gap:6px;">
            <label class="bai-dropzone bai-dropzone-sm">
              <span class="dz-title">Kéo & thả ảnh vào đây</span>
              <span class="dz-sub">Hoặc chạm để chọn ảnh bìa</span>
              <input type="file" id="ggCoverInput" accept="image/*" style="display:none;" />
            </label>
            <div style="display:flex; flex-wrap:wrap; gap:6px;">
              <button type="button" class="btn btn-sm btn-danger" id="clearGgCoverBtn" style="${currentCover ? "" : "display:none;"}">Xoá ảnh</button>
              <button type="button" class="btn btn-sm" id="undoGgCoverBtn" style="display:none;">Hoàn tác ảnh</button>
            </div>
          </div>
        </div>
        <div class="row-pos-editor" id="ggCoverPosWrap" style="${currentCover ? "" : "display:none;"}">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:5px;">
            <span class="small-muted" style="font-size:11px; font-weight:600;">Góc ảnh khi xem dạng Danh sách (kéo hoặc trượt)</span>
            <span class="mono small-muted" id="ggCoverPosVal">${currentCoverPosY}%</span>
          </div>
          <div class="row-pos-preview has-bg-cover" id="ggCoverPosPreview">
            <div class="row-bg-cover"><img id="ggCoverPosImg" src="${esc(currentCover)}" style="object-position:center ${currentCoverPosY}%;" alt="" /></div>
            <div class="row-text-scrim" style="min-width:0;">
              <div id="ggCoverPosTitle" style="font-weight:600; font-size:13px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(g?.title || "Tên bộ có quà")}</div>
              <div class="small-muted" style="font-size:11px;">Kéo lên/xuống để chọn góc ảnh</div>
            </div>
          </div>
          <div class="row-pos-editor-bar">
            <span class="small-muted">Trên</span>
            <input type="range" id="ggCoverPosSlider" min="0" max="100" value="${currentCoverPosY}" />
            <span class="small-muted">Dưới</span>
            <button type="button" class="btn btn-sm" id="ggCoverPosReset" style="height:24px; font-size:11px; padding:0 7px;">Mặc định</button>
          </div>
        </div>
      </div>
      <div class="field">
        <label>Ghi chú</label>
        <input name="note" value="${esc(g?.note || "")}" placeholder="VD: Bộ săn nhiều standee & postcard Fes..." />
      </div>
      <div class="modal-actions">
        <button type="button" class="btn btn-sm" id="cancelGgBtn">Huỷ</button>
        <button type="submit" class="btn btn-sm btn-primary">${g ? "Lưu thay đổi" : "Tạo & thêm quà"}</button>
      </div>
    </form>`;

  openModal(g ? "Sửa truyện/sách có quà" : "Tạo truyện tranh / sách có quà", html, (body) => {
    const titleInput = body.querySelector("#ggTitleInput");
    const pubSel = body.querySelector("#ggPubSelect");
    wirePublisherSelectField(body);
    const previewEl = body.querySelector("#ggCoverPreview");
    const clearBtn = body.querySelector("#clearGgCoverBtn");

    const ggPosWrap = body.querySelector("#ggCoverPosWrap");
    const ggPosPreview = body.querySelector("#ggCoverPosPreview");
    const ggPosImg = body.querySelector("#ggCoverPosImg");
    const ggPosSlider = body.querySelector("#ggCoverPosSlider");
    const ggPosValEl = body.querySelector("#ggCoverPosVal");
    const ggPosTitleEl = body.querySelector("#ggCoverPosTitle");
    const ggPosResetBtn = body.querySelector("#ggCoverPosReset");

    const syncGgPosUI = (val) => {
      currentCoverPosY = Math.max(0, Math.min(100, Math.round(Number(val) || 0)));
      if (ggPosImg) ggPosImg.style.objectPosition = `center ${currentCoverPosY}%`;
      if (ggPosSlider) ggPosSlider.value = String(currentCoverPosY);
      if (ggPosValEl) ggPosValEl.textContent = `${currentCoverPosY}%`;
    };

    if (ggPosSlider) {
      ggPosSlider.addEventListener("input", () => {
        isCustomPosY = true;
        syncGgPosUI(ggPosSlider.value);
      });
    }
    if (ggPosResetBtn) {
      ggPosResetBtn.addEventListener("click", () => {
        isCustomPosY = false;
        const linked = g ? findLinkedSeriesForGiftGroup(g) : null;
        SFX.filter();
        syncGgPosUI(linked && resolveImg(linked.cover) ? getCoverPosY(linked) : 25);
      });
    }
    if (titleInput && ggPosTitleEl) {
      titleInput.addEventListener("input", () => {
        ggPosTitleEl.textContent = titleInput.value.trim() || "Tên bộ có quà";
      });
    }
    if (ggPosPreview) {
      let dragStartY = 0;
      let dragStartPos = currentCoverPosY;
      let dragging = false;
      ggPosPreview.addEventListener("pointerdown", (e) => {
        dragging = true;
        dragStartY = e.clientY;
        dragStartPos = currentCoverPosY;
        ggPosPreview.setPointerCapture?.(e.pointerId);
      });
      ggPosPreview.addEventListener("pointermove", (e) => {
        if (!dragging) return;
        isCustomPosY = true;
        const dy = e.clientY - dragStartY;
        syncGgPosUI(dragStartPos - dy * 0.75);
      });
      const endDrag = () => { dragging = false; };
      ggPosPreview.addEventListener("pointerup", endDrag);
      ggPosPreview.addEventListener("pointercancel", endDrag);
    }

    const setGgPreview = (url) => {
      currentCover = url || "";
      previewEl.innerHTML = currentCover ? `<img src="${esc(currentCover)}" alt="" />` : "Chưa có";
      clearBtn.style.display = currentCover ? "" : "none";
      if (ggPosWrap) ggPosWrap.style.display = currentCover ? "" : "none";
      if (ggPosImg) ggPosImg.src = currentCover || "";
    };

    const ggCoverStrip = body.querySelector("#ggCoverStrip");
    const ggSearchIn = body.querySelector("#ggSeriesSearchIn");
    if (typeof wireCoverStripSearch === "function") {
      wireCoverStripSearch(ggSearchIn, ggCoverStrip);
    }
    if (titleInput) {
      if (prefillS) titleInput.dataset.autoFilled = "1";
      titleInput.addEventListener("input", () => {
        delete titleInput.dataset.autoFilled;
      });
    }
    if (ggCoverStrip) {
      ggCoverStrip.addEventListener("click", (e) => {
        const btn = e.target && e.target.closest ? e.target.closest("[data-pick-shelf]") : null;
        if (!btn) return;
        SFX.filter();
        ggCoverStrip.querySelectorAll(".pin-cov-item").forEach((el) => el.classList.toggle("active", el === btn));
        const sid = btn.dataset.pickShelf;
        if (sid === "__new__") {
          if (titleInput.dataset.autoFilled === "1") {
            titleInput.value = "";
            delete titleInput.dataset.autoFilled;
            if (ggPosTitleEl) ggPosTitleEl.textContent = "Tên bộ có quà";
          }
          if (!isCustomCover) setGgPreview("");
          titleInput.focus();
          return;
        }
        const s = state.series.find((x) => x.id === sid);
        if (!s) return;
        titleInput.value = s.title;
        titleInput.dataset.autoFilled = "1";
        if (ggPosTitleEl) ggPosTitleEl.textContent = s.title;
        setPublisherSelectValue(pubSel, s.publisher || "Khác");
        isCustomCover = false;
        isCustomPosY = false;
        if (s.cover) {
          syncGgPosUI(getCoverPosY(s));
          setGgPreview(resolveImg(s.cover));
        } else {
          setGgPreview("");
        }
        showToast(`Đã chọn từ Tủ sách: ${s.title}`);
      });
    }

    const undoGgCoverBtn = body.querySelector("#undoGgCoverBtn");
    let clearedGgBackup = "";
    let clearedGgWasCustom = false;

    clearBtn.addEventListener("click", () => {
      if (currentCover) {
        clearedGgBackup = currentCover;
        clearedGgWasCustom = isCustomCover;
      }
      isCustomCover = false;
      setGgPreview("");
      SFX.del();
      if (undoGgCoverBtn && clearedGgBackup) undoGgCoverBtn.style.display = "";
      showToast("Đã xoá ảnh riêng — sẽ tự đồng bộ theo ảnh bộ truyện nếu có.");
    });

    if (undoGgCoverBtn) {
      undoGgCoverBtn.addEventListener("click", () => {
        if (!clearedGgBackup) return;
        isCustomCover = clearedGgWasCustom;
        setGgPreview(clearedGgBackup);
        clearedGgBackup = "";
        clearedGgWasCustom = false;
        undoGgCoverBtn.style.display = "none";
        SFX.undo();
        showToast("Đã khôi phục ảnh.");
      });
    }

    body.querySelector("#ggCoverInput").addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (!file) return;
      const cropped = await openImageCropper(file, { ratio: 2 / 3, maxW: 760, maxH: 1140, quality: 0.85, title: "Cắt ảnh đại diện bộ quà" });
      if (cropped) {
        isCustomCover = true;
        setGgPreview(cropped);
        if (undoGgCoverBtn) undoGgCoverBtn.style.display = "none";
      }
    });

    body.querySelector("#cancelGgBtn").addEventListener("click", async () => {
      if (typeof checkModalDiscardConfirmed === "function" && !(await checkModalDiscardConfirmed())) return;
      if (g) openGiftGroupDetail(g.id);
      else closeModal();
    });

    body.querySelector("#giftGroupForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const title = fd.get("title").trim();
      if (!title) return;
      const resolvedPub = resolvePublisherSelectValue(pubSel, "Khác");
      const chosenGgDate = String(fd.get("date") || "").trim() || todayISO();
      if (g) {
        pushUndo(`sửa bộ quà "${g.title}"`);
        g.title = title;
        g.publisher = resolvedPub;
        g.note = fd.get("note").trim();
        g.createdAt = chosenGgDate;
        g.cover = isCustomCover ? currentCover : "";
        g.customCover = isCustomCover && Boolean(currentCover);
        g.coverPosY = currentCoverPosY;
        g.customPosY = isCustomPosY;
        saveState();
        renderMerch();
        renderSpending();
        openGiftGroupDetail(g.id);
        showToast("Đã cập nhật.", { undoable: true });
      } else {
        pushUndo(`tạo bộ quà "${title}"`);
        const newG = {
          id: uid(),
          title,
          publisher: resolvedPub,
          cover: isCustomCover ? currentCover : "",
          customCover: isCustomCover && Boolean(currentCover),
          coverPosY: currentCoverPosY,
          customPosY: isCustomPosY,
          note: fd.get("note").trim(),
          createdAt: chosenGgDate,
          gifts: [],
        };
        state.giftGroups.unshift(newG);
        saveState();
        renderMerch();
        openGiftItemForm(newG.id);
        showToast(`Đã tạo "${title}" — nhập luôn món quà đầu tiên nhé.`, { undoable: true });
      }
    });
  });
}
// Chi tiết 1 Truyện tranh / Sách có quà: Thống kê số lượng quà + danh sách quà + thêm/sửa quà
async function openGiftGroupDetail(groupId, filterStatus = "Tất cả") {
  const modalTok = claimModalOpenToken();
  const g = state.giftGroups.find((x) => x.id === groupId);
  if (!g) return;
  const linkedPinnedHunts = getPinnedGiftHuntsForGroup(g);
  const linkedSeries = findLinkedSeriesForGiftGroup(g);
  await ensureImgKeysLoaded([
    g.cover,
    linkedSeries?.cover,
    ...(g.gifts || []).map((it) => it.image),
    ...linkedPinnedHunts.map((p) => p.image),
  ]);
  if (!isModalOpenTokenCurrent(modalTok)) return;
  const st = getGroupGiftStats(g);
  const totalGroupHunt = st.hunting + linkedPinnedHunts.length;
  const shownGifts = (g.gifts || []).filter((it) => filterStatus === "Tất cả" || it.status === filterStatus);
  const showPinnedHunts = (filterStatus === "Tất cả" || filterStatus === "Đang săn") ? linkedPinnedHunts : [];
  const syncedCoverSrc = getGiftGroupCoverSrc(g);

  const pinnedHuntCardsHtml = showPinnedHunts
    .map((p) => {
      const pImg = resolveImg(p.image);
      return `
        <div class="merch-card" style="border-left:3px solid var(--accent);">
          ${
            pImg
              ? `<div class="merch-thumb" style="cursor:default;"><img src="${esc(pImg)}" alt="${esc(p.title)}" loading="lazy" decoding="async" /></div>`
              : ""
          }
          <div class="merch-main">
            <div class="merch-title">${esc(p.gift || p.title)}</div>
            ${p.gift && p.title && p.gift !== p.title ? `<div class="merch-sub">${esc(p.title)}</div>` : ""}
            <div class="merch-meta">
              <span class="tag tag-accent">Từ Săn kèo</span>
              ${p.releaseDate ? `<span class="small-muted mono">${esc(p.releaseDate)}</span>` : ""}
            </div>
          </div>
          <div class="merch-right">
            <button type="button" class="btn btn-sm btn-primary" style="height:24px; font-size:11px; padding:0 8px;" data-import-group-pin="${esc(p.id)}">Đã mua →</button>
            <div class="mono" style="font-size:12.5px; font-weight:600;">${fmtMoney(p.estPrice || 0)}</div>
          </div>
        </div>`;
    })
    .join("");

  const listHtml = shownGifts.length || showPinnedHunts.length
    ? `<div class="merch-list" style="margin-top:8px;">${shownGifts
        .map((it) => {
          const qty = Math.max(1, Number(it.quantity) || 1);
          return `
            <div class="merch-card" data-gift-id="${esc(it.id)}">
              <span class="gift-batch-chk" aria-hidden="true">✓</span>
              ${
                resolveImg(it.image)
                  ? `<button type="button" class="merch-thumb" data-zoom-gift="${esc(it.id)}" title="Xem ảnh lớn">
                       <img src="${esc(resolveImg(it.image))}" alt="${esc(it.name)}" loading="lazy" decoding="async" />
                     </button>`
                  : ""
              }
              <div class="merch-main" data-edit-gift="${esc(it.id)}" style="cursor:pointer;">
                <div class="merch-title">
                  ${esc(it.name)}
                  ${qty > 1 ? `<span class="tag tag-accent mono" style="margin-left:4px;">x${qty}</span>` : ""}
                </div>
                ${it.note ? `<div class="merch-sub">${esc(it.note)}</div>` : ""}
                <div class="merch-meta">
                  <span class="tag">${esc(it.source)}</span>
                  <span class="small-muted mono">${esc(it.date || "")}</span>
                </div>
              </div>
              <div class="merch-right">
                <button type="button" class="status-cycle" data-cycle-gift="${esc(it.id)}" data-status="${esc(it.status)}">${esc(it.status)}</button>
                <div class="mono" style="font-size:13px; font-weight:600;">${fmtMoney(it.price)}</div>
              </div>
            </div>`;
        })
        .join("")}${pinnedHuntCardsHtml}</div>`
    : `<div class="empty" style="padding:18px; margin-top:8px;">
         <div class="empty-title" style="font-size:13px;">${(g.gifts || []).length || linkedPinnedHunts.length ? "Không có quà ở trạng thái này" : "Chưa thêm món quà nào"}</div>
         <div class="empty-desc" style="margin-bottom:0;">Bấm <strong>+ Thêm quà</strong> để lưu tên quà, ảnh quà, số lượng và giá tiền.</div>
       </div>`;

  const html = `
    <div style="display:flex; gap:12px; align-items:flex-start;">
      <div class="cover-preview" style="width:56px; height:82px; border-left:3px solid ${pubColorVar(g.publisher)}">
        ${syncedCoverSrc ? `<img src="${esc(syncedCoverSrc)}" alt="" />` : `<span class="mono" style="text-align:center; padding:3px;">${esc(g.publisher)}</span>`}
      </div>
      <div style="flex:1; min-width:0;">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px;">
          <div style="font-size:15px; font-weight:700; line-height:1.3; min-width:0;">${esc(g.title)}</div>
          <div class="view-menu-wrap" id="giftGroupActionsWrap">
            <button type="button" class="btn btn-sm crumb-icon-btn" id="giftGroupActionsToggleBtn" title="Tuỳ chọn bộ quà" aria-label="Tuỳ chọn bộ quà" aria-expanded="false">
              <svg viewBox="0 0 24 24"><circle cx="12" cy="5" r="1.6" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="12" cy="19" r="1.6" fill="currentColor" stroke="none"/></svg>
            </button>
            <div class="view-pop sec-action-pop" id="giftGroupActionsMenu">
              <button type="button" id="editGiftGroupBtn">
                <svg viewBox="0 0 24 24"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                <span>Sửa thông tin</span>
              </button>
              <div class="sec-pop-sep"></div>
              <button type="button" class="is-danger" id="delGiftGroupBtn">
                <svg viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
                <span>Xoá bộ quà</span>
              </button>
            </div>
          </div>
        </div>
        <div style="display:flex; flex-wrap:wrap; gap:5px; margin-top:5px;">
          <span class="tag">${esc(g.publisher)}</span>
          <span class="tag tag-accent mono">${st.qty} quà (${st.itemCount} loại)</span>
          ${linkedPinnedHunts.length ? `<span class="tag mono">Săn kèo +${linkedPinnedHunts.length}</span>` : ""}
        </div>
        <div class="mono small-muted" style="margin-top:6px;">
          Tổng tiền quà: <strong>${fmtMoney(st.spent)}</strong><br/>
          Đã có ${st.owned} · Đang săn ${totalGroupHunt}
        </div>
      </div>
    </div>
    ${g.note ? `<div class="small-muted concave-subbox" style="margin-top:8px; padding:7px 9px;">${esc(g.note)}</div>` : ""}
    ${
      linkedSeries
        ? `<button type="button" class="btn btn-sm cross-link-btn" id="openLinkedSeriesBtn">
             <span class="cross-link-main">
               <svg viewBox="0 0 24 24"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
               <span>Mở bộ truyện (${getAllSeriesVolumes(linkedSeries).length} tập)</span>
             </span>
             <span class="cross-link-arrow">→</span>
           </button>`
        : ""
    }

    <div class="divider"></div>
    <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:8px;">
      <span class="panel-title">Danh sách quà</span>
      <div style="display:flex; align-items:center; gap:6px;">
        ${(g.gifts || []).length >= 2 ? `<button type="button" class="btn btn-sm" id="toggleGiftBatchBtn">☑ Chọn nhiều</button>` : ""}
        <button type="button" class="btn btn-sm btn-primary" id="addGiftItemBtn">+ Thêm quà</button>
      </div>
    </div>

    ${
      (g.gifts || []).length >= 4
        ? `<div class="search-wrap cov-strip-search-wrap" style="margin-bottom:8px;">
             <svg class="search-ico" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><line x1="20" y1="20" x2="16.65" y2="16.65"/></svg>
             <input type="search" class="search-input cov-strip-search" id="giftDetailSearchIn" placeholder="Tìm nhanh tên quà trong bộ này..." autocomplete="off" />
           </div>`
        : ""
    }

    <div class="chip-row" id="groupStatusChips">
      ${["Tất cả", "Đã có", "Đang săn"]
        .map((stLabel) => `<button type="button" class="chip ${filterStatus === stLabel ? "active" : ""}" data-gs="${stLabel}">${stLabel}</button>`)
        .join("")}
    </div>

    <div class="gift-batch-bar" id="giftBatchBar">
      <span class="small-muted">Đã chọn <strong class="mono" id="giftBatchCount">0</strong></span>
      <div class="gift-batch-acts">
        <button type="button" class="btn btn-sm" id="giftBatchSelectAllBtn">Chọn tất cả</button>
        <button type="button" class="btn btn-sm" id="giftBatchOwnedBtn">✓ Đã có</button>
        <button type="button" class="btn btn-sm" id="giftBatchHuntBtn">◎ Đang săn</button>
        <button type="button" class="btn btn-sm btn-danger" id="giftBatchDelBtn">Xoá</button>
      </div>
    </div>

    ${listHtml}`;

  let cleanupGgMenu = null;
  openModal(`Quà — ${g.title}`, html, (body) => {
    const ggActWrap = body.querySelector("#giftGroupActionsWrap");
    const ggActBtn = body.querySelector("#giftGroupActionsToggleBtn");
    const ggActMenu = body.querySelector("#giftGroupActionsMenu");
    const closeGgMenu = () => {
      if (ggActMenu) ggActMenu.classList.remove("open");
      if (ggActBtn) {
        ggActBtn.classList.remove("is-open");
        ggActBtn.setAttribute("aria-expanded", "false");
      }
    };
    if (ggActBtn && ggActMenu) {
      ggActBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const willOpen = !ggActMenu.classList.contains("open");
        ggActMenu.classList.toggle("open", willOpen);
        ggActBtn.classList.toggle("is-open", willOpen);
        ggActBtn.setAttribute("aria-expanded", willOpen ? "true" : "false");
        SFX.filter();
      });
      const onDocClick = (e) => {
        if (ggActWrap && !ggActWrap.contains(e.target)) closeGgMenu();
      };
      document.addEventListener("click", onDocClick);
      cleanupGgMenu = () => document.removeEventListener("click", onDocClick);
    }

    const ggAmbSrc = syncedCoverSrc;
    const ggFbRgb = pubFallbackRGB(g.publisher);
    body.classList.add("has-ambient");
    body.style.setProperty("--amb-rgb", ggFbRgb.join(","));
    if (ggAmbSrc) {
      extractDominantColor(ggAmbSrc, g.publisher).then((rgb) => {
        if (body.isConnected) body.style.setProperty("--amb-rgb", rgb.join(","));
      });
    }
    const openLinkedSeriesBtn = body.querySelector("#openLinkedSeriesBtn");
    if (openLinkedSeriesBtn && linkedSeries) {
      openLinkedSeriesBtn.addEventListener("click", () => {
        SFX.openBook();
        openSeriesDetail(linkedSeries.id);
      });
    }
    const giftDetSearch = body.querySelector("#giftDetailSearchIn");
    if (giftDetSearch) {
      giftDetSearch.addEventListener("input", () => {
        const q = normVN(giftDetSearch.value || "");
        body.querySelectorAll(".merch-list .merch-card").forEach((card) => {
          const hay = normVN(card.textContent || "");
          card.style.display = !q || hay.includes(q) ? "" : "none";
        });
      });
    }
    body.querySelector("#addGiftItemBtn").addEventListener("click", () => openGiftItemForm(groupId));
    body.querySelector("#editGiftGroupBtn").addEventListener("click", () => {
      closeGgMenu();
      openGiftGroupForm(groupId);
    });
    body.querySelector("#delGiftGroupBtn").addEventListener("click", async () => {
      closeGgMenu();
      if (!(await appConfirm(`Xoá "${g.title}" cùng toàn bộ ${st.qty} quà bên trong?`, { danger: true }))) return;
      pushUndo(`xoá bộ quà "${g.title}"`);
      state.giftGroups = state.giftGroups.filter((x) => x.id !== groupId);
      saveState();
      renderMerch();
      renderSpending();
      closeModal({ silent: true });
      SFX.del();
      showToast(`Đã xoá bộ quà "${g.title}".`, { undoable: true });
    });

    body.querySelectorAll("#groupStatusChips [data-gs]").forEach((chip) => {
      chip.addEventListener("click", () => openGiftGroupDetail(groupId, chip.dataset.gs));
    });

    body.querySelectorAll("[data-zoom-gift]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        if (batchMode) return;
        e.stopPropagation();
        const it = (g.gifts || []).find((x) => x.id === btn.dataset.zoomGift);
        if (resolveImg(it?.image)) {
          openImageLightbox(resolveImg(it.image), `${it.name} (${g.title}) · ${fmtMoney(it.price)}`, () =>
            openGiftGroupDetail(groupId, filterStatus)
          );
        }
      });
    });

    body.querySelectorAll("[data-cycle-gift]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        if (batchMode) return;
        e.stopPropagation();
        const it = (g.gifts || []).find((x) => x.id === btn.dataset.cycleGift);
        if (!it) return;
        const nextIdx = (MERCH_STATUSES.indexOf(it.status) + 1) % MERCH_STATUSES.length;
        it.status = MERCH_STATUSES[nextIdx];
        SFX.status(nextIdx);
        saveState();
        renderMerch();
        openGiftGroupDetail(groupId, filterStatus);
        showToast(`Đổi trạng thái -> ${it.status}`);
      });
    });

    body.querySelectorAll("[data-edit-gift]").forEach((el) => {
      el.addEventListener("click", () => {
        if (batchMode) return;
        openGiftItemForm(groupId, el.dataset.editGift);
      });
    });

    let batchMode = false;
    const selectedBatchIds = new Set();
    const merchListEl = body.querySelector(".merch-list");
    const toggleBatchBtn = body.querySelector("#toggleGiftBatchBtn");
    const batchBar = body.querySelector("#giftBatchBar");
    const batchCountEl = body.querySelector("#giftBatchCount");
    const batchSelAllBtn = body.querySelector("#giftBatchSelectAllBtn");

    const getVisibleBatchCards = () =>
      [...body.querySelectorAll(".merch-list .merch-card[data-gift-id]")].filter((c) => c.style.display !== "none");

    const syncBatchUI = () => {
      if (merchListEl) merchListEl.classList.toggle("is-batch-mode", batchMode);
      if (batchBar) batchBar.classList.toggle("open", batchMode);
      if (toggleBatchBtn) {
        toggleBatchBtn.classList.toggle("btn-primary", batchMode);
        toggleBatchBtn.textContent = batchMode ? "✕ Huỷ chọn" : "☑ Chọn nhiều";
      }
      body.querySelectorAll(".merch-list .merch-card[data-gift-id]").forEach((card) => {
        card.classList.toggle("is-batch-selected", batchMode && selectedBatchIds.has(card.dataset.giftId));
      });
      if (batchCountEl) batchCountEl.textContent = String(selectedBatchIds.size);
      if (batchSelAllBtn) {
        const vis = getVisibleBatchCards();
        const allVisSel = vis.length > 0 && vis.every((c) => selectedBatchIds.has(c.dataset.giftId));
        batchSelAllBtn.textContent = allVisSel ? "Bỏ chọn hết" : "Chọn tất cả";
      }
    };

    if (toggleBatchBtn) {
      toggleBatchBtn.addEventListener("click", () => {
        batchMode = !batchMode;
        if (!batchMode) selectedBatchIds.clear();
        SFX.filter();
        syncBatchUI();
      });
    }

    body.querySelectorAll(".merch-list .merch-card[data-gift-id]").forEach((card) => {
      card.addEventListener("click", () => {
        if (!batchMode) return;
        const id = card.dataset.giftId;
        if (!id) return;
        if (selectedBatchIds.has(id)) selectedBatchIds.delete(id);
        else selectedBatchIds.add(id);
        SFX.tap();
        syncBatchUI();
      });
    });

    batchSelAllBtn?.addEventListener("click", () => {
      const vis = getVisibleBatchCards();
      const allVisSel = vis.length > 0 && vis.every((c) => selectedBatchIds.has(c.dataset.giftId));
      if (allVisSel) {
        vis.forEach((c) => selectedBatchIds.delete(c.dataset.giftId));
      } else {
        vis.forEach((c) => selectedBatchIds.add(c.dataset.giftId));
      }
      SFX.filter();
      syncBatchUI();
    });

    const applyBatchStatus = (nextStatus) => {
      const targets = (g.gifts || []).filter((x) => selectedBatchIds.has(x.id));
      if (!targets.length) {
        showToast("Chưa chọn món quà nào!");
        return;
      }
      pushUndo(`đổi ${targets.length} quà sang ${nextStatus} (${g.title})`);
      targets.forEach((it) => { it.status = nextStatus; });
      saveState();
      SFX.status(nextStatus === "Đã có" ? 1 : 0);
      renderMerch();
      renderSpending();
      openGiftGroupDetail(groupId, filterStatus);
      showToast(`Đã cập nhật ${targets.length} quà -> ${nextStatus}.`, { undoable: true });
    };

    body.querySelector("#giftBatchOwnedBtn")?.addEventListener("click", () => applyBatchStatus("Đã có"));
    body.querySelector("#giftBatchHuntBtn")?.addEventListener("click", () => applyBatchStatus("Đang săn"));
    body.querySelector("#giftBatchDelBtn")?.addEventListener("click", async () => {
      const targets = (g.gifts || []).filter((x) => selectedBatchIds.has(x.id));
      if (!targets.length) {
        showToast("Chưa chọn món quà nào!");
        return;
      }
      if (!(await appConfirm(`Xoá ${targets.length} món quà đã chọn khỏi "${g.title}"?`, { danger: true }))) return;
      pushUndo(`xoá ${targets.length} quà (${g.title})`);
      g.gifts = (g.gifts || []).filter((x) => !selectedBatchIds.has(x.id));
      saveState();
      SFX.del();
      renderMerch();
      renderSpending();
      openGiftGroupDetail(groupId, filterStatus);
      showToast(`Đã xoá ${targets.length} món quà.`, { undoable: true });
    });
    body.querySelectorAll("[data-import-group-pin]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pinItem = (state.pinned || []).find((x) => x.id === btn.dataset.importGroupPin);
        if (pinItem && typeof openQuickImportFromNews === "function") {
          openQuickImportFromNews({ ...pinItem, price: pinItem.estPrice || 0, series: pinItem.title });
        }
      });
    });
  }, () => {
    if (typeof cleanupGgMenu === "function") cleanupGgMenu();
  });
}
// Thêm / Sửa từng món quà trong Truyện tranh/Sách có quà
async function openGiftItemForm(groupId, giftId = null) {
  const modalTok = claimModalOpenToken();
  const g = state.giftGroups.find((x) => x.id === groupId);
  if (!g) return;
  const it = giftId ? (g.gifts || []).find((x) => x.id === giftId) : null;
  await ensureImgKeysLoaded([it?.image, g.cover]);
  if (!isModalOpenTokenCurrent(modalTok)) return;
  let currentImage = resolveImg(it?.image || "");

  const html = `
    <form id="giftItemForm" class="form-grid">
      <div class="field">
        <label>Tên quà *</label>
        <input name="name" required value="${esc(it?.name || "")}" placeholder="VD: Standee Acrylic Laios, Shikishi Fes, Bookmark PVC..." />
      </div>

      <div class="field">
        <label>Ảnh quà (chọn từ ảnh iPhone — tự nén nhẹ)</label>
        <div class="cover-preview-wrap">
          <div class="merch-preview" id="giftImgPreview" style="cursor:${currentImage ? "zoom-in" : "default"};">
            ${currentImage ? `<img src="${esc(currentImage)}" alt="" />` : "Chưa có"}
          </div>
          <div style="flex:1; min-width:0; display:flex; flex-direction:column; gap:6px;">
            <label class="bai-dropzone bai-dropzone-sm">
              <span class="dz-title">Kéo & thả ảnh vào đây</span>
              <span class="dz-sub">Hoặc chạm để chọn ảnh quà</span>
              <input type="file" id="giftImgInput" accept="image/*" style="display:none;" />
            </label>
            <div style="display:flex; flex-wrap:wrap; gap:6px;">
              <button type="button" class="btn btn-sm btn-danger" id="clearGiftImgBtn" style="${currentImage ? "" : "display:none;"}">Xoá ảnh</button>
              <button type="button" class="btn btn-sm" id="undoGiftImgBtn" style="display:none;">Hoàn tác ảnh</button>
            </div>
          </div>
        </div>
      </div>

      <div class="form-row-2">
        <div class="field">
          <label>Số lượng *</label>
          <input name="quantity" type="number" min="1" required value="${it?.quantity ?? 1}" />
        </div>
        <div class="field">
          <label>Giá tiền (VNĐ, 0 nếu kèm sách)</label>
          <input name="price" type="number" min="0" value="${it?.price ?? 0}" />
        </div>
      </div>

      <div class="form-row-2">
        <div class="field">
          <label>Nguồn gốc</label>
          <select name="source">
            ${["Kèm bản ĐB", "Mua thêm / Pass", "Săn tại Fes"]
              .map((sc) => `<option value="${sc}" ${it?.source === sc ? "selected" : ""}>${sc}</option>`)
              .join("")}
          </select>
        </div>
        <div class="field">
          <label>Trạng thái</label>
          <select name="status">
            ${MERCH_STATUSES.map((st) => `<option value="${st}" ${it?.status === st ? "selected" : ""}>${st}</option>`).join("")}
          </select>
        </div>
      </div>

      <div class="field">
        <label>Ngày mua / nhận (đồng bộ Kỷ niệm)</label>
        <input name="date" id="giftDateInput" type="date" value="${esc(it?.date || (!(g.gifts || []).length && g.createdAt ? g.createdAt : todayISO()))}" />
      </div>
      <label class="check-inline">
        <input type="checkbox" id="giftLegacyChk" ${it?.isLegacy ? "checked" : ""} />
        <span>Mua / nhận từ trước (không tính vào hạn mức tháng & Kỷ niệm Tháng/Năm)</span>
      </label>

      <div class="field">
        <label>Ghi chú</label>
        <input name="note" value="${esc(it?.note || "")}" placeholder="Tình trạng, shop mua, kèm tập mấy, sự kiện Fes..." />
      </div>

      <div class="modal-actions" style="justify-content:space-between;">
        <div>
          ${it ? `<button type="button" class="btn btn-sm btn-danger" id="delGiftItemBtn">Xoá quà</button>` : ""}
        </div>
        <div style="display:flex; gap:8px;">
          <button type="button" class="btn btn-sm" id="backGiftGroupBtn">Quay lại</button>
          <button type="submit" class="btn btn-sm btn-primary">${it ? "Lưu" : "Thêm quà"}</button>
        </div>
      </div>
    </form>`;

  openModal(`${g.title} — ${it ? "Sửa quà" : "Thêm quà mới"}`, html, (body) => {
    const previewEl = body.querySelector("#giftImgPreview");
    const clearBtn = body.querySelector("#clearGiftImgBtn");

    const applyGiftItemAmbient = (imgUrl) => {
      const fbRgb = pubFallbackRGB(g.publisher);
      body.classList.add("has-ambient");
      body.style.setProperty("--amb-rgb", fbRgb.join(","));
      const src = imgUrl || resolveImg(g.cover);
      if (src) {
        extractDominantColor(src, g.publisher).then((rgb) => {
          if (body.isConnected) body.style.setProperty("--amb-rgb", rgb.join(","));
        });
      }
    };
    applyGiftItemAmbient(currentImage);

    const setGiftPreview = (url) => {
      currentImage = url || "";
      previewEl.innerHTML = currentImage ? `<img src="${esc(currentImage)}" alt="" />` : "Chưa có";
      previewEl.style.cursor = currentImage ? "zoom-in" : "default";
      clearBtn.style.display = currentImage ? "" : "none";
      applyGiftItemAmbient(currentImage);
    };

    previewEl.addEventListener("click", () => {
      if (!currentImage) return;
      openFormImgOverlay(currentImage);
    });

    const undoGiftImgBtn = body.querySelector("#undoGiftImgBtn");
    const giftLegacyChk = body.querySelector("#giftLegacyChk");
    const giftDateInput = body.querySelector("#giftDateInput");
    let clearedGiftImgBackup = "";

    let giftDateTouched = false;
    if (giftDateInput) {
      giftDateInput.addEventListener("change", () => {
        giftDateTouched = true;
        if (giftLegacyChk && giftLegacyChk.checked) {
          giftLegacyChk.checked = false;
          showToast("Đã bỏ 'Mua từ trước' để đồng bộ ngày mới vào Kỷ niệm.");
        }
      });
    }

    clearBtn.addEventListener("click", () => {
      if (currentImage) clearedGiftImgBackup = currentImage;
      setGiftPreview("");
      SFX.del();
      if (undoGiftImgBtn && clearedGiftImgBackup) undoGiftImgBtn.style.display = "";
      showToast("Đã xoá ảnh quà — bấm 'Hoàn tác ảnh' nếu lỡ tay.");
    });

    if (undoGiftImgBtn) {
      undoGiftImgBtn.addEventListener("click", () => {
        if (!clearedGiftImgBackup) return;
        setGiftPreview(clearedGiftImgBackup);
        clearedGiftImgBackup = "";
        undoGiftImgBtn.style.display = "none";
        SFX.undo();
        showToast("Đã khôi phục ảnh quà.");
      });
    }

    body.querySelector("#giftImgInput").addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (!file) return;
      const cropped = await openImageCropper(file, { ratio: 1, maxW: 760, maxH: 760, quality: 0.85, title: "Cắt ảnh quà" });
      if (cropped) {
        setGiftPreview(cropped);
        if (undoGiftImgBtn) undoGiftImgBtn.style.display = "none";
      }
    });

    body.querySelector("#backGiftGroupBtn").addEventListener("click", () => openGiftGroupDetail(groupId));

    const delBtn = body.querySelector("#delGiftItemBtn");
    if (delBtn) {
      delBtn.addEventListener("click", async () => {
        if (!(await appConfirm(`Xoá quà "${it.name}"?`, { danger: true }))) return;
        pushUndo(`xoá quà "${it.name}"`);
        g.gifts = (g.gifts || []).filter((x) => x.id !== giftId);
        saveState();
        renderMerch();
        renderSpending();
        openGiftGroupDetail(groupId);
        SFX.del();
      showToast(`Đã xoá "${it.name}".`, { undoable: true });
      });
    }

    body.querySelector("#giftItemForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const chosenGiftDate = fd.get("date") || todayISO();
      const baselineGiftDate = it ? (it.date || "") : todayISO();
      const giftIsLegacyVal = Boolean(giftLegacyChk && giftLegacyChk.checked);
      const rec = {
        id: it?.id || uid(),
        name: fd.get("name").trim(),
        quantity: Math.max(1, Math.round(Number(fd.get("quantity")) || 1)),
        price: Math.max(0, Number(fd.get("price")) || 0),
        source: fd.get("source"),
        status: fd.get("status"),
        date: chosenGiftDate,
        dateCustom: Boolean(giftDateTouched || it?.dateCustom || (chosenGiftDate !== baselineGiftDate) || (chosenGiftDate !== todayISO())),
        isLegacy: giftIsLegacyVal,
        image: currentImage,
        note: fd.get("note").trim(),
      };
      if (!rec.name) return;
      g.gifts = g.gifts || [];
      if (it) {
        pushUndo(`sửa quà "${it.name}"`);
        const idx = g.gifts.findIndex((x) => x.id === giftId);
        if (idx >= 0) g.gifts[idx] = rec;
        else g.gifts.unshift(rec);
      } else {
        pushUndo(`thêm quà "${rec.name}"`);
        g.gifts.unshift(rec);
      }
      saveState();
      renderMerch();
      renderSpending();
      openGiftGroupDetail(groupId);
      if (!it) { SFX.success(); spawnCelebration(undefined, undefined, 14); } else SFX.pop();
      showToast(it ? "Đã cập nhật quà." : `Đã thêm "${rec.name}".`);
    });
  });
}
