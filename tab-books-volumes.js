/* =====================================================================
   FILE: tab-books-volumes.js
   NỘI DUNG: Tab Tủ sách: form tập, chỉnh giá/ngày hàng loạt, gắn ảnh & Đi nhà sách 3s
   ===================================================================== */
"use strict";

// Định dạng ngày ISO (YYYY-MM-DD) sang DD/MM/YYYY dễ đọc
function fmtDateVNShort(iso) {
  if (!iso || !/^\d{4}-\d{2}-\d{2}/.test(iso)) return "—";
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
}
// Chỉnh Giá bìa & Chiết khấu CẢ LÔ (theo khoảng / tự chọn / tất cả) — sửa nhầm 15 tập trong 3 giây!
function openBatchPriceModal(seriesId, sectionId = null) {
  const s = state.series.find((x) => x.id === seriesId);
  if (!s) return;
  const sec = sectionId ? (s.sections || []).find((x) => x.id === sectionId) : null;

  const entries = [];
  if (sec) {
    [...(sec.volumes || [])]
      .sort((a, b) => (Number(a.number) || 0) - (Number(b.number) || 0))
      .forEach((v) => entries.push({ sec, vol: v }));
  } else {
    (s.sections || []).forEach((sc) => {
      [...(sc.volumes || [])]
        .sort((a, b) => (Number(a.number) || 0) - (Number(b.number) || 0))
        .forEach((v) => entries.push({ sec: sc, vol: v }));
    });
  }

  if (!entries.length) {
    showToast("Chưa có tập nào để chỉnh giá.");
    return;
  }

  const nums = entries.map((e) => Number(e.vol.number) || 0).filter((n) => Number.isFinite(n));
  const minNum = nums.length ? Math.min(...nums) : 1;
  const maxNum = nums.length ? Math.max(...nums) : 1;
  const firstCp = Math.max(0, Math.round(Number(entries[0]?.vol?.coverPrice) || 35000));
  const firstPp = Math.max(0, Math.round(Number(entries[0]?.vol?.paidPrice) || 0));
  const initDisc = Math.min(100, Math.max(0, firstCp > 0 && firstPp <= firstCp ? Math.round(((firstCp - firstPp) / firstCp) * 100) : 15));
  const curTotalCover = Math.max(0, Math.round(entries.reduce((a, e) => a + (Number(e.vol.coverPrice) || 0), 0)));
  const curTotalPaid = Math.max(0, Math.round(entries.reduce((a, e) => a + (Number(e.vol.paidPrice) || 0), 0)));

  let scope = "all"; // "all" | "range" | "pick"
  const pickedIds = new Set(entries.map((e) => e.vol.id));
  const titleStr = sec ? `${s.title} / ${sec.name} — Sửa giá / CK lô` : `${s.title} — Sửa giá / CK cả bộ`;
  const goBack = () => {
    if (sec) openSectionDetail(seriesId, sec.id);
    else openSeriesDetail(seriesId);
  };

  const html = `
    <form id="bpBatchForm" class="form-grid" style="gap:10px;" novalidate>
      <div class="small-muted">
        Cập nhật đồng loạt <strong>Giá bìa</strong> và <strong>% Chiết khấu</strong> (hoặc tổng tiền Boxset) cho nhiều tập cùng lúc.
      </div>

      <div class="field">
        <label>Áp dụng cho các tập</label>
        <div class="scope-switch-3" id="bpScopeSwitch" style="margin-bottom:0;">
          <button type="button" class="active" data-bps="all">Tất cả (${entries.length})</button>
          <button type="button" data-bps="range">Theo khoảng</button>
          <button type="button" data-bps="pick">Tự chọn</button>
        </div>
      </div>

      <div id="bpRangeBox" class="form-row-2" style="display:none;">
        <div class="field">
          <label>Từ tập</label>
          <input type="number" step="any" id="bpFromIn" value="${esc(minNum)}" />
        </div>
        <div class="field">
          <label>Đến tập</label>
          <input type="number" step="any" id="bpToIn" value="${esc(maxNum)}" />
        </div>
      </div>

      <div id="bpPickBox" style="display:none;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
          <span class="small-muted" id="bpPickCountLbl">Đã chọn ${entries.length}/${entries.length} tập</span>
          <div style="display:flex; gap:5px;">
            <button type="button" class="btn btn-sm" id="bpPickAllBtn" style="height:25px; font-size:11px;">Chọn hết</button>
            <button type="button" class="btn btn-sm" id="bpPickNoneBtn" style="height:25px; font-size:11px;">Bỏ hết</button>
          </div>
        </div>
        <div class="date-pick-grid" id="bpPickGrid">
          ${entries
            .map(({ sec: sc, vol: v }) => {
              const lbl = v.title ? v.title.slice(0, 10) : `T.${v.number}`;
              const subTitle = sec ? lbl : `${sc.name.slice(0, 8)} · ${lbl}`;
              return `<button type="button" class="date-vol-pill selected mono" data-bp-vid="${esc(v.id)}" title="${esc(subTitle)} · ${fmtMoney(v.paidPrice)}">${esc(lbl)}</button>`;
            })
            .join("")}
        </div>
      </div>

      <div class="field">
        <label>Cách cập nhật giá</label>
        <select id="bpModeSel">
          <option value="unit" selected>Đặt giá bìa / tập + % chiết khấu</option>
          <option value="ckOnly">Giữ nguyên giá bìa từng tập, chỉ áp lại % CK</option>
          <option value="total">Đặt tổng giá cả lô / Boxset (tự chia đều)</option>
        </select>
      </div>

      <div id="bpUnitWrap" class="form-row-2">
        <div class="field">
          <label>Giá bìa / tập (VNĐ)</label>
          <input type="number" min="0" step="any" id="bpUnitCoverIn" value="${esc(firstCp)}" />
        </div>
        <div class="field">
          <label>Chiết khấu (%)</label>
          <input type="number" min="0" max="100" step="any" id="bpDiscIn" value="${esc(initDisc)}" />
        </div>
      </div>

      <div id="bpCkOnlyWrap" class="field" style="display:none;">
        <label>Chiết khấu áp dụng lại trên giá bìa hiện có (%)</label>
        <input type="number" min="0" max="100" step="0.5" id="bpDiscOnlyIn" value="${esc(initDisc)}" />
      </div>

      <div id="bpTotalWrap" class="form-row-2" style="display:none;">
        <div class="field">
          <label>Tổng giá bìa cả lô (VNĐ)</label>
          <input type="number" min="0" id="bpTotalCoverIn" value="${esc(curTotalCover)}" />
        </div>
        <div class="field">
          <label>Tổng thực chi (VNĐ)</label>
          <input type="number" min="0" id="bpTotalPaidIn" value="${esc(curTotalPaid)}" />
        </div>
      </div>

      <div>
        <div class="small-muted" style="margin-bottom:3px;">Chọn nhanh % chiết khấu:</div>
        <div class="ck-row" id="bpCkRow">
          ${CK_PRESETS.map((pct) => `<button type="button" class="ck-btn mono" data-bpck="${pct}">-${pct}%</button>`).join("")}
        </div>
      </div>

      <div class="boxset-hint mono" id="bpSummaryBox"></div>

      <div class="modal-actions" style="justify-content:space-between; flex-wrap:wrap;">
        <button type="button" class="btn btn-sm" id="bpBackBtn">Quay lại</button>
        <button type="submit" class="btn btn-sm btn-primary">Lưu giá / CK cả lô</button>
      </div>
    </form>`;

  openModal(titleStr, html, (body) => {
    const form = body.querySelector("#bpBatchForm");
    const scopeSw = body.querySelector("#bpScopeSwitch");
    const rangeBox = body.querySelector("#bpRangeBox");
    const pickBox = body.querySelector("#bpPickBox");
    const fromIn = body.querySelector("#bpFromIn");
    const toIn = body.querySelector("#bpToIn");
    const pickGrid = body.querySelector("#bpPickGrid");
    const pickCountLbl = body.querySelector("#bpPickCountLbl");
    const modeSel = body.querySelector("#bpModeSel");
    const unitWrap = body.querySelector("#bpUnitWrap");
    const ckOnlyWrap = body.querySelector("#bpCkOnlyWrap");
    const totalWrap = body.querySelector("#bpTotalWrap");
    const unitCoverIn = body.querySelector("#bpUnitCoverIn");
    const discIn = body.querySelector("#bpDiscIn");
    const discOnlyIn = body.querySelector("#bpDiscOnlyIn");
    const totalCoverIn = body.querySelector("#bpTotalCoverIn");
    const totalPaidIn = body.querySelector("#bpTotalPaidIn");
    const ckRow = body.querySelector("#bpCkRow");
    const summaryBox = body.querySelector("#bpSummaryBox");

    const getTargets = () => {
      if (scope === "all") return entries.map((e) => e.vol);
      if (scope === "range") {
        const rawF = String(fromIn.value ?? "").trim();
        const rawT = String(toIn.value ?? "").trim();
        if (rawF === "" && rawT === "") return [];
        const f = rawF === "" ? Number(rawT) : Number(rawF);
        const t = rawT === "" ? f : Number(rawT);
        if (!Number.isFinite(f) || !Number.isFinite(t)) return [];
        const lo = Math.min(f, t);
        const hi = Math.max(f, t);
        return entries.filter((e) => {
          const n = Number(e.vol.number);
          return Number.isFinite(n) && n >= lo && n <= hi;
        }).map((e) => e.vol);
      }
      return entries.filter((e) => pickedIds.has(e.vol.id)).map((e) => e.vol);
    };

    const refreshPreview = () => {
      const m = modeSel.value;
      rangeBox.style.display = scope === "range" ? "grid" : "none";
      pickBox.style.display = scope === "pick" ? "block" : "none";
      unitWrap.style.display = m === "unit" ? "grid" : "none";
      ckOnlyWrap.style.display = m === "ckOnly" ? "block" : "none";
      totalWrap.style.display = m === "total" ? "grid" : "none";
      if (pickCountLbl) pickCountLbl.textContent = `Đã chọn ${pickedIds.size}/${entries.length} tập`;

      const tgts = getTargets();
      ckRow.querySelectorAll(".ck-btn").forEach((b) => {
        const p = Number(b.dataset.bpck);
        if (m === "unit") b.classList.toggle("active", Number(discIn.value) === p);
        else if (m === "ckOnly") b.classList.toggle("active", Number(discOnlyIn.value) === p);
        else {
          const tc = Math.max(0, Number(totalCoverIn.value) || 0);
          const tp = Math.max(0, Number(totalPaidIn.value) || 0);
          b.classList.toggle("active", tc > 0 && tp === Math.round(tc * (1 - p / 100)));
        }
      });

      if (!tgts.length) {
        summaryBox.textContent = "Chưa có tập nào khớp phạm vi đang chọn.";
        return;
      }
      const oldPaid = tgts.reduce((a, v) => a + (Number(v.paidPrice) || 0), 0);
      let newPaid = 0;
      if (m === "unit") {
        const cp = Math.max(0, Math.round(Number(unitCoverIn.value) || 0));
        const d = Math.min(100, Math.max(0, Number(discIn.value) || 0));
        const paidEach = Math.round(cp * (1 - d / 100));
        newPaid = paidEach * tgts.length;
        summaryBox.textContent = `${tgts.length} tập · ${fmtMoney(paidEach)}/tập · Tổng thực chi: ${fmtMoney(oldPaid)} → ${fmtMoney(newPaid)}`;
      } else if (m === "ckOnly") {
        const d = Math.min(100, Math.max(0, Number(discOnlyIn.value) || 0));
        tgts.forEach((v) => { newPaid += Math.round((Number(v.coverPrice) || 0) * (1 - d / 100)); });
        summaryBox.textContent = `${tgts.length} tập (giữ giá bìa cũ, -${d}%) · Thực chi: ${fmtMoney(oldPaid)} → ${fmtMoney(newPaid)}`;
      } else {
        newPaid = Math.max(0, Math.round(Number(totalPaidIn.value) || 0));
        const avg = Math.round(newPaid / tgts.length);
        summaryBox.textContent = `${tgts.length} tập (~${fmtMoney(avg)}/tập) · Thực chi: ${fmtMoney(oldPaid)} → ${fmtMoney(newPaid)}`;
      }
    };

    scopeSw.addEventListener("click", (e) => {
      const btn = e.target && e.target.closest ? e.target.closest("button[data-bps]") : null;
      if (!btn || btn.dataset.bps === scope) return;
      scope = btn.dataset.bps;
      scopeSw.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b === btn));
      SFX.filter();
      refreshPreview();
    });

    if (pickGrid) {
      pickGrid.addEventListener("click", (e) => {
        const pill = e.target && e.target.closest ? e.target.closest("[data-bp-vid]") : null;
        if (!pill) return;
        const vid = pill.dataset.bpVid;
        if (pickedIds.has(vid)) { pickedIds.delete(vid); pill.classList.remove("selected"); }
        else { pickedIds.add(vid); pill.classList.add("selected"); }
        SFX.filter();
        refreshPreview();
      });
    }

    body.querySelector("#bpPickAllBtn")?.addEventListener("click", () => {
      entries.forEach((e) => pickedIds.add(e.vol.id));
      pickGrid.querySelectorAll("[data-bp-vid]").forEach((p) => p.classList.add("selected"));
      SFX.filter();
      refreshPreview();
    });

    body.querySelector("#bpPickNoneBtn")?.addEventListener("click", () => {
      pickedIds.clear();
      pickGrid.querySelectorAll("[data-bp-vid]").forEach((p) => p.classList.remove("selected"));
      SFX.filter();
      refreshPreview();
    });

    ckRow.querySelectorAll(".ck-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pct = Number(btn.dataset.bpck);
        const m = modeSel.value;
        if (m === "unit") discIn.value = pct;
        else if (m === "ckOnly") discOnlyIn.value = pct;
        else {
          const tc = Math.max(0, Number(totalCoverIn.value) || 0);
          totalPaidIn.value = Math.round(tc * (1 - pct / 100));
        }
        SFX.filter();
        refreshPreview();
      });
    });

    [modeSel, fromIn, toIn, unitCoverIn, discIn, discOnlyIn, totalCoverIn, totalPaidIn].forEach((el) => {
      el.addEventListener("input", refreshPreview);
      el.addEventListener("change", refreshPreview);
    });

    body.querySelector("#bpBackBtn").addEventListener("click", goBack);

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const targets = getTargets();
      if (!targets.length) {
        SFX.error();
        showToast("Hãy chọn ít nhất 1 tập.");
        return;
      }
      const m = modeSel.value;
      pushUndo(`sửa giá/CK ${targets.length} tập (${s.title})`);
      if (m === "unit") {
        const cp = Math.max(0, Math.round(Number(unitCoverIn.value) || 0));
        const d = Math.min(100, Math.max(0, Number(discIn.value) || 0));
        const paid = Math.round(cp * (1 - d / 100));
        targets.forEach((v) => {
          v.coverPrice = cp;
          v.paidPrice = paid;
        });
      } else if (m === "ckOnly") {
        const d = Math.min(100, Math.max(0, Number(discOnlyIn.value) || 0));
        targets.forEach((v) => {
          v.paidPrice = Math.round((Number(v.coverPrice) || 0) * (1 - d / 100));
        });
      } else {
        const coverParts = splitTotalExact(totalCoverIn.value, targets.length);
        const paidParts = splitTotalExact(totalPaidIn.value, targets.length);
        targets.forEach((v, i) => {
          v.coverPrice = coverParts[i];
          v.paidPrice = paidParts[i];
        });
      }
      saveState();
      refreshBooksLight(seriesId);
      renderSpending();
      SFX.success();
      spawnCelebration(undefined, undefined, 14);
      goBack();
      showToast(`Đã cập nhật giá / CK cho ${targets.length} tập!`, { undoable: true });
    });

    refreshPreview();
  });
}
// Chỉnh ngày mua CẢ LÔ (nhiều tập) hoặc TỪNG QUYỂN — tự đồng bộ thẳng vào Kỷ niệm!
function openBatchDateModal(seriesId, sectionId = null) {
  const s = state.series.find((x) => x.id === seriesId);
  if (!s) return;
  const sec = sectionId ? (s.sections || []).find((x) => x.id === sectionId) : null;

  const entries = [];
  if (sec) {
    [...(sec.volumes || [])]
      .sort((a, b) => (Number(a.number) || 0) - (Number(b.number) || 0))
      .forEach((v) => entries.push({ sec, vol: v }));
  } else {
    (s.sections || []).forEach((sc) => {
      [...(sc.volumes || [])]
        .sort((a, b) => (Number(a.number) || 0) - (Number(b.number) || 0))
        .forEach((v) => entries.push({ sec: sc, vol: v }));
    });
  }

  if (!entries.length) {
    showToast("Chưa có tập nào để chỉnh ngày mua.");
    return;
  }

  const nums = entries.map((e) => Number(e.vol.number) || 0).filter((n) => Number.isFinite(n));
  const minNum = nums.length ? Math.min(...nums) : 1;
  const maxNum = nums.length ? Math.max(...nums) : 1;
  const defaultDate = entries[0]?.vol?.date && /^\d{4}-\d{2}-\d{2}/.test(entries[0].vol.date)
    ? entries[0].vol.date.slice(0, 10)
    : todayISO();

  const shiftDateISO = (daysDelta) => {
    const d = new Date();
    d.setDate(d.getDate() + daysDelta);
    const pad = (x) => String(x).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  };

  let tabMode = "batch"; // "batch" | "each"
  let batchScope = "all"; // "all" | "range" | "pick"
  const pickedIds = new Set(entries.map((e) => e.vol.id));

  const titleStr = sec ? `${s.title} / ${sec.name} — Ngày mua` : `${s.title} — Ngày mua cả bộ`;
  const goBack = () => {
    if (sec) openSectionDetail(seriesId, sec.id);
    else openSeriesDetail(seriesId);
  };

  const html = `
    <div class="form-grid" style="gap:10px;">
      <div class="scope-switch" id="bdModeSwitch" style="margin-bottom:0;">
        <button type="button" class="active" data-bdm="batch">Chỉnh cả lô (nhiều tập)</button>
        <button type="button" data-bdm="each">Chỉnh từng quyển (${entries.length})</button>
      </div>

      <!-- TAB 1: CHỈNH CẢ LÔ -->
      <form id="bdBatchForm" class="form-grid" style="gap:10px;" novalidate>
        <div class="small-muted">
          Đặt cùng 1 ngày mua cho cả đống tập mua chung 1 đợt — tự động gom thành mốc <strong>Hành trình</strong> & đồng bộ vào <strong>Kỷ niệm</strong>.
        </div>

        <div class="field">
          <label>Áp dụng cho các tập</label>
          <div class="scope-switch-3" id="bdScopeSwitch" style="margin-bottom:0;">
            <button type="button" class="active" data-bds="all">Tất cả (${entries.length})</button>
            <button type="button" data-bds="range">Theo khoảng</button>
            <button type="button" data-bds="pick">Tự chọn</button>
          </div>
        </div>

        <div id="bdRangeBox" class="form-row-2" style="display:none;">
          <div class="field">
            <label>Từ tập</label>
            <input type="number" step="any" id="bdFromIn" value="${esc(minNum)}" />
          </div>
          <div class="field">
            <label>Đến tập</label>
            <input type="number" step="any" id="bdToIn" value="${esc(maxNum)}" />
          </div>
        </div>

        <div id="bdPickBox" style="display:none;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
            <span class="small-muted" id="bdPickCountLbl">Đã chọn ${entries.length}/${entries.length} tập</span>
            <div style="display:flex; gap:5px;">
              <button type="button" class="btn btn-sm" id="bdPickAllBtn" style="height:25px; font-size:11px;">Chọn hết</button>
              <button type="button" class="btn btn-sm" id="bdPickNoneBtn" style="height:25px; font-size:11px;">Bỏ hết</button>
            </div>
          </div>
          <div class="date-pick-grid" id="bdPickGrid">
            ${entries
              .map(({ sec: sc, vol: v }) => {
                const lbl = v.title ? v.title.slice(0, 10) : `T.${v.number}`;
                const subTitle = sec ? lbl : `${sc.name.slice(0, 8)} · ${lbl}`;
                return `<button type="button" class="date-vol-pill selected mono" data-pick-vid="${esc(v.id)}" title="${esc(subTitle)} · ${esc(fmtDateVNShort(v.date))}">${esc(lbl)}</button>`;
              })
              .join("")}
          </div>
        </div>

        <div class="field">
          <label>Ngày mua *</label>
          <input type="date" id="bdDateIn" required value="${esc(defaultDate)}" />
          <div class="preset-chips" id="bdDatePresets">
            <button type="button" class="preset-chip" data-dshift="0">Hôm nay</button>
            <button type="button" class="preset-chip" data-dshift="-1">Hôm qua</button>
            <button type="button" class="preset-chip" data-dshift="-7">7 ngày trước</button>
            <button type="button" class="preset-chip" data-dshift="-30">1 tháng trước</button>
          </div>
        </div>

        <div class="field">
          <label>Tên kỷ niệm / Đợt mua (tuỳ chọn — hiện trong Kỷ niệm)</label>
          <input type="text" id="bdMemTagIn" placeholder="VD: Chốt full bộ, Săn ở Fes, Quà sinh nhật, Mua đợt sale..." />
        </div>

        <label class="check-inline">
          <input type="checkbox" id="bdKeepLegacyChk" />
          <span>Đánh dấu "Mua từ trước" (tách khỏi hạn mức tháng — vẫn đồng bộ Kỷ niệm theo ngày đã chọn)</span>
        </label>

        <div class="boxset-hint mono" id="bdBatchSummary"></div>

        <div class="modal-actions" style="justify-content:space-between; flex-wrap:wrap;">
          <button type="button" class="btn btn-sm" id="bdBackBtn1">Quay lại</button>
          <button type="submit" class="btn btn-sm btn-primary" id="bdBatchSaveBtn">Lưu ngày mua cả lô</button>
        </div>
      </form>

      <!-- TAB 2: CHỈNH TỪNG QUYỂN -->
      <form id="bdEachForm" class="form-grid" style="display:none; gap:10px;" novalidate>
        <div class="small-muted">
          Sửa nhanh ngày mua cho từng quyển bên dưới rồi bấm <strong>Lưu tất cả</strong> — mọi ngày đã sửa sẽ tự đồng bộ vào Kỷ niệm.
        </div>
        <div class="date-row-list" id="bdEachList">
          ${entries
            .map(({ sec: sc, vol: v }) => {
              const vDate = v.date && /^\d{4}-\d{2}-\d{2}/.test(v.date) ? v.date.slice(0, 10) : todayISO();
              const vTitle = v.title || `Tập ${v.number}`;
              const extra = !sec ? ` · ${sc.name}` : "";
              const badge = v.isLegacy ? ` · Mua từ trước` : (v.dateCustom ? ` · ✓ Kỷ niệm` : "");
              return `
                <div class="date-row-item">
                  <div style="min-width:0;">
                    <div style="font-size:12.5px; font-weight:600; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(vTitle)}</div>
                    <div class="small-muted mono" style="font-size:10.5px;">${fmtMoney(v.paidPrice)}${esc(extra)}${badge}</div>
                    ${v.isLegacy ? `<label class="check-inline" style="margin-top:3px; font-size:10.5px; padding:2px 6px;"><input type="checkbox" data-each-sync="${esc(v.id)}" /><span>Đồng bộ vào Kỷ niệm</span></label>` : ""}
                  </div>
                  <input type="date" data-each-vid="${esc(v.id)}" data-orig-date="${esc(vDate)}" value="${esc(vDate)}" />
                </div>`;
            })
            .join("")}
        </div>
        <div class="modal-actions" style="justify-content:space-between; flex-wrap:wrap;">
          <button type="button" class="btn btn-sm" id="bdBackBtn2">Quay lại</button>
          <button type="submit" class="btn btn-sm btn-primary" id="bdEachSaveBtn">Lưu ngày từng quyển</button>
        </div>
      </form>
    </div>`;

  openModal(titleStr, html, (body) => {
    const modeSwitch = body.querySelector("#bdModeSwitch");
    const batchForm = body.querySelector("#bdBatchForm");
    const eachForm = body.querySelector("#bdEachForm");
    const scopeSwitch = body.querySelector("#bdScopeSwitch");
    const rangeBox = body.querySelector("#bdRangeBox");
    const pickBox = body.querySelector("#bdPickBox");
    const fromIn = body.querySelector("#bdFromIn");
    const toIn = body.querySelector("#bdToIn");
    const pickGrid = body.querySelector("#bdPickGrid");
    const pickCountLbl = body.querySelector("#bdPickCountLbl");
    const dateIn = body.querySelector("#bdDateIn");
    const memTagIn = body.querySelector("#bdMemTagIn");
    const keepLegacyChk = body.querySelector("#bdKeepLegacyChk");
    const summaryEl = body.querySelector("#bdBatchSummary");

    const getBatchTargets = () => {
      if (batchScope === "all") return entries.map((e) => e.vol);
      if (batchScope === "range") {
        const rawF = String(fromIn.value ?? "").trim();
        const rawT = String(toIn.value ?? "").trim();
        if (rawF === "" && rawT === "") return [];
        const f = rawF === "" ? Number(rawT) : Number(rawF);
        const t = rawT === "" ? f : Number(rawT);
        if (!Number.isFinite(f) || !Number.isFinite(t)) return [];
        const lo = Math.min(f, t);
        const hi = Math.max(f, t);
        return entries.filter((e) => {
          const n = Number(e.vol.number);
          return Number.isFinite(n) && n >= lo && n <= hi;
        }).map((e) => e.vol);
      }
      return entries.filter((e) => pickedIds.has(e.vol.id)).map((e) => e.vol);
    };

    const refreshSummary = () => {
      rangeBox.style.display = batchScope === "range" ? "grid" : "none";
      pickBox.style.display = batchScope === "pick" ? "block" : "none";
      if (pickCountLbl) pickCountLbl.textContent = `Đã chọn ${pickedIds.size}/${entries.length} tập`;
      const tgts = getBatchTargets();
      const dVal = dateIn.value || todayISO();
      const keepLeg = Boolean(keepLegacyChk && keepLegacyChk.checked);
      summaryEl.textContent = tgts.length
        ? keepLeg
          ? `Cập nhật ngày ${fmtDateVNShort(dVal)} cho ${tgts.length} tập · Tách hạn mức tháng & vẫn đồng bộ vào Kỷ niệm.`
          : `Cập nhật ngày ${fmtDateVNShort(dVal)} cho ${tgts.length} tập · Tự đồng bộ vào Kỷ niệm.`
        : "Chưa có tập nào khớp phạm vi đang chọn.";
    };

    modeSwitch.addEventListener("click", (e) => {
      const btn = e.target && e.target.closest ? e.target.closest("button[data-bdm]") : null;
      if (!btn || btn.dataset.bdm === tabMode) return;
      tabMode = btn.dataset.bdm;
      modeSwitch.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b === btn));
      batchForm.style.display = tabMode === "batch" ? "grid" : "none";
      eachForm.style.display = tabMode === "each" ? "grid" : "none";
      SFX.filter();
    });

    scopeSwitch.addEventListener("click", (e) => {
      const btn = e.target && e.target.closest ? e.target.closest("button[data-bds]") : null;
      if (!btn || btn.dataset.bds === batchScope) return;
      batchScope = btn.dataset.bds;
      scopeSwitch.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b === btn));
      SFX.filter();
      refreshSummary();
    });

    [fromIn, toIn, dateIn].forEach((el) => el.addEventListener("input", refreshSummary));
    if (keepLegacyChk) keepLegacyChk.addEventListener("change", refreshSummary);

    body.querySelectorAll("#bdDatePresets [data-dshift]").forEach((btn) => {
      btn.addEventListener("click", () => {
        dateIn.value = shiftDateISO(Number(btn.dataset.dshift) || 0);
        SFX.filter();
        refreshSummary();
      });
    });

    if (pickGrid) {
      pickGrid.addEventListener("click", (e) => {
        const pill = e.target && e.target.closest ? e.target.closest("[data-pick-vid]") : null;
        if (!pill) return;
        const vid = pill.dataset.pickVid;
        if (pickedIds.has(vid)) {
          pickedIds.delete(vid);
          pill.classList.remove("selected");
        } else {
          pickedIds.add(vid);
          pill.classList.add("selected");
        }
        SFX.filter();
        refreshSummary();
      });
    }

    body.querySelector("#bdPickAllBtn")?.addEventListener("click", () => {
      entries.forEach((e) => pickedIds.add(e.vol.id));
      pickGrid.querySelectorAll("[data-pick-vid]").forEach((p) => p.classList.add("selected"));
      SFX.filter();
      refreshSummary();
    });

    body.querySelector("#bdPickNoneBtn")?.addEventListener("click", () => {
      pickedIds.clear();
      pickGrid.querySelectorAll("[data-pick-vid]").forEach((p) => p.classList.remove("selected"));
      SFX.filter();
      refreshSummary();
    });

    body.querySelector("#bdBackBtn1").addEventListener("click", goBack);
    body.querySelector("#bdBackBtn2").addEventListener("click", goBack);

    batchForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const targets = getBatchTargets();
      if (!targets.length) {
        SFX.error();
        showToast("Hãy chọn ít nhất 1 tập.");
        return;
      }
      const chosenDate = dateIn.value || todayISO();
      const tagTxt = (memTagIn.value || "").trim();
      const keepLegacy = Boolean(keepLegacyChk.checked);
      pushUndo(`chỉnh ngày mua ${targets.length} tập (${s.title})`);
      targets.forEach((v) => {
        v.date = chosenDate;
        v.dateCustom = true;
        if (tagTxt) v.memoryTag = tagTxt;
        v.isLegacy = keepLegacy;
      });
      saveState();
      refreshBooksLight(seriesId);
      renderSpending();
      SFX.success();
      spawnCelebration(undefined, undefined, 14);
      goBack();
      showToast(
        keepLegacy
          ? `Đã cập nhật ngày ${fmtDateVNShort(chosenDate)} cho ${targets.length} tập (Mua từ trước).`
          : `Đã cập nhật ngày ${fmtDateVNShort(chosenDate)} cho ${targets.length} tập & đồng bộ Kỷ niệm!`,
        { undoable: true }
      );
    });

    eachForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const inputs = [...body.querySelectorAll("#bdEachList input[data-each-vid]")];
      const byId = new Map(entries.map((x) => [x.vol.id, x.vol]));
      const changed = [];
      inputs.forEach((inp) => {
        const val = inp.value;
        const orig = inp.dataset.origDate;
        const vid = inp.dataset.eachVid;
        const v = byId.get(vid);
        const syncChk = body.querySelector(`#bdEachList input[data-each-sync="${CSS.escape(vid)}"]`);
        const forceSync = Boolean(syncChk && syncChk.checked);
        if (v && val && (val !== orig || forceSync)) {
          changed.push({ vol: v, date: val });
        }
      });
      if (!changed.length) {
        showToast("Chưa có ngày nào thay đổi.");
        return;
      }
      pushUndo(`chỉnh ngày mua ${changed.length} tập (${s.title})`);
      changed.forEach(({ vol, date }) => {
        vol.date = date;
        vol.dateCustom = true;
        vol.isLegacy = false;
      });
      saveState();
      refreshBooksLight(seriesId);
      renderSpending();
      SFX.success();
      goBack();
      showToast(`Đã lưu ngày mua cho ${changed.length} tập & đồng bộ Kỷ niệm!`, { undoable: true });
    });

    refreshSummary();
  });
}

// Sửa cả đợt (hợp nhất Phạm vi + Giá/CK + Ngày mua/Kỷ niệm + Đọc/Ghi chú) cho nhiều tập cùng lúc
function openBatchEditModal(seriesId, sectionId, preselectedIds = null) {
  const s = state.series.find((x) => x.id === seriesId);
  if (!s) return;
  const sec = sectionId ? (s.sections || []).find((x) => x.id === sectionId) : null;

  const entries = [];
  if (sec) {
    [...(sec.volumes || [])]
      .sort((a, b) => (Number(a.number) || 0) - (Number(b.number) || 0))
      .forEach((v) => entries.push({ sec, vol: v }));
  } else {
    (s.sections || []).forEach((sc) => {
      [...(sc.volumes || [])]
        .sort((a, b) => (Number(a.number) || 0) - (Number(b.number) || 0))
        .forEach((v) => entries.push({ sec: sc, vol: v }));
    });
  }

  if (!entries.length) {
    showToast("Chưa có tập nào để sửa.");
    return;
  }

  const validIds = new Set(entries.map((e) => e.vol.id));
  const preSet = new Set(
    Array.isArray(preselectedIds) ? preselectedIds.filter((id) => validIds.has(id)) : []
  );
  const hasPreselected = preSet.size > 0;

  let scope = hasPreselected ? "pick" : "all"; // "all" | "range" | "pick"
  const pickedIds = hasPreselected ? preSet : new Set(entries.map((e) => e.vol.id));

  const initialVols = hasPreselected
    ? entries.filter((e) => preSet.has(e.vol.id)).map((e) => e.vol)
    : entries.map((e) => e.vol);

  const nums = entries.map((e) => Number(e.vol.number) || 0).filter((n) => Number.isFinite(n));
  const minNum = nums.length ? Math.min(...nums) : 1;
  const maxNum = nums.length ? Math.max(...nums) : 1;
  const firstCp = Math.max(0, Math.round(Number(initialVols[0]?.coverPrice) || 35000));
  const firstPp = Math.max(0, Math.round(Number(initialVols[0]?.paidPrice) || 0));
  const initDisc = Math.min(
    100,
    Math.max(0, firstCp > 0 && firstPp <= firstCp ? Math.round(((firstCp - firstPp) / firstCp) * 100) : 15)
  );
  const curTotalCover = Math.max(0, Math.round(initialVols.reduce((a, v) => a + (Number(v.coverPrice) || 0), 0)));
  const curTotalPaid = Math.max(0, Math.round(initialVols.reduce((a, v) => a + (Number(v.paidPrice) || 0), 0)));
  const defaultBatchDate = (() => {
    const raw = initialVols[0]?.date || "";
    if (typeof normalizeDateISO === "function") return normalizeDateISO(raw, todayISO());
    return /^\d{4}-\d{2}-\d{2}/.test(raw) ? raw.slice(0, 10) : todayISO();
  })();
  const shiftBeDateISO = (daysDelta) => {
    const d = new Date();
    d.setDate(d.getDate() + daysDelta);
    const pad = (x) => String(x).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  };

  const beCkPresets = [0, 10, 15, 20, 25, 30];
  const titleStr = sec ? `${s.title} / ${sec.name} — Sửa cả đợt` : `${s.title} — Sửa cả đợt`;
  const goBack = () => {
    if (sec) openSectionDetail(seriesId, sec.id);
    else openSeriesDetail(seriesId);
  };

  const html = `
    <form id="beBatchForm" class="form-grid" style="gap:10px;" novalidate>
      <div class="field">
        <label>Phạm vi áp dụng</label>
        <div class="scope-switch-3" id="beScopeSeg" style="margin-bottom:0;">
          <button type="button" class="${scope === "all" ? "active" : ""}" data-bes="all">Tất cả (${entries.length})</button>
          <button type="button" class="${scope === "range" ? "active" : ""}" data-bes="range">Khoảng tập</button>
          <button type="button" class="${scope === "pick" ? "active" : ""}" data-bes="pick">Tự chọn</button>
        </div>
      </div>

      <div id="beRangeBox" class="form-row-2" style="display:none;">
        <div class="field">
          <label>Từ tập</label>
          <input type="number" step="any" id="beFromIn" value="${esc(minNum)}" />
        </div>
        <div class="field">
          <label>Đến tập</label>
          <input type="number" step="any" id="beToIn" value="${esc(maxNum)}" />
        </div>
      </div>

      <div id="bePickBox" style="display:${scope === "pick" ? "block" : "none"};">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
          <span class="small-muted" id="bePickCountLbl">Đã chọn ${pickedIds.size}/${entries.length} tập</span>
          <div style="display:flex; gap:5px;">
            <button type="button" class="btn btn-sm" id="bePickAllBtn" style="height:25px; font-size:11px;">Chọn hết</button>
            <button type="button" class="btn btn-sm" id="bePickNoneBtn" style="height:25px; font-size:11px;">Bỏ chọn</button>
          </div>
        </div>
        <div class="date-pick-grid" id="bePickGrid">
          ${entries
            .map(({ sec: sc, vol: v }) => {
              const lbl = v.title ? v.title.slice(0, 10) : `T.${v.number}`;
              const subTitle = sec ? lbl : `${sc.name.slice(0, 8)} · ${lbl}`;
              const selCls = pickedIds.has(v.id) ? "selected" : "";
              return `<button type="button" class="date-vol-pill ${selCls} mono" data-be-vid="${esc(v.id)}" title="${esc(subTitle)} · ${fmtMoney(v.paidPrice)} · ${esc(fmtDateVNShort(v.date))}${v.isLegacy ? " · Mua từ trước" : ""}">${esc(lbl)}</button>`;
            })
            .join("")}
        </div>
      </div>

      <div class="divider"></div>
      <div class="small-muted">
        Chỉ điền hoặc chọn mục bạn muốn đổi — các mục để trống / Giữ nguyên sẽ không bị ghi đè.
      </div>

      <!-- A. GIÁ BÌA & THỰC CHI -->
      <div class="field">
        <label>Giá bìa &amp; Thực chi</label>
        <select id="bePriceModeSel">
          <option value="keep" selected>Giữ nguyên giá hiện tại</option>
          <option value="unit">Đặt giá cho TỪNG tập</option>
          <option value="discount">Giữ nguyên giá bìa, tính lại theo % CK</option>
          <option value="total">Chia đều TỔNG tiền cả đợt / Boxset</option>
        </select>
      </div>

      <div id="bePriceUnitWrap" class="form-row-2" style="display:none;">
        <div class="field">
          <label>Giá bìa / tập (VNĐ)</label>
          <input type="number" min="0" step="any" id="beUnitCoverIn" value="${esc(firstCp)}" />
        </div>
        <div class="field">
          <label>Thực chi / tập (VNĐ)</label>
          <input type="number" min="0" step="any" id="beUnitPaidIn" value="${esc(firstPp)}" />
        </div>
      </div>

      <div id="bePriceDiscWrap" class="field" style="display:none;">
        <label>% chiết khấu áp trên giá bìa hiện có</label>
        <input type="number" min="0" max="100" step="any" id="beDiscIn" value="${esc(initDisc)}" />
      </div>

      <div id="bePriceTotalWrap" class="form-row-2" style="display:none;">
        <div class="field">
          <label>Tổng giá bìa (VNĐ)</label>
          <input type="number" min="0" step="any" id="beTotalCoverIn" value="${esc(curTotalCover)}" />
        </div>
        <div class="field">
          <label>Tổng thực chi (VNĐ)</label>
          <input type="number" min="0" step="any" id="beTotalPaidIn" value="${esc(curTotalPaid)}" />
        </div>
      </div>

      <div id="beCkWrap" style="display:none;">
        <div class="small-muted" style="margin-bottom:3px;">Chọn nhanh % chiết khấu:</div>
        <div class="ck-row" id="beCkRow">
          ${beCkPresets.map((pct) => `<button type="button" class="ck-btn mono" data-beck="${pct}">-${pct}%</button>`).join("")}
        </div>
      </div>

      <!-- B. NGÀY MUA & ĐỒNG BỘ KỶ NIỆM -->
      <div class="field">
        <label style="margin-bottom:4px;">Ngày mua cả đợt</label>
        <label class="check-inline" style="margin-bottom:6px; font-weight:600;">
          <input type="checkbox" id="beChangeDateChk" />
          <span>Áp dụng ngày mua bên dưới cho cả đợt (tự đồng bộ Kỷ niệm)</span>
        </label>
        <input type="date" id="beDateIn" value="${esc(defaultBatchDate)}" />
        <div class="preset-chips" id="beDatePresets" style="margin-top:5px;">
          <button type="button" class="preset-chip" data-bedshift="0">Hôm nay</button>
          <button type="button" class="preset-chip" data-bedshift="-1">Hôm qua</button>
          <button type="button" class="preset-chip" data-bedshift="-7">7 ngày trước</button>
          <button type="button" class="preset-chip" data-bedshift="-30">1 tháng trước</button>
          <button type="button" class="preset-chip" id="beDateClearBtn">Không đổi ngày</button>
        </div>
      </div>

      <div class="field">
        <label>Đồng bộ Kỷ niệm / Mua từ trước</label>
        <div class="small-muted" id="beLegacyStatusHint" style="margin-bottom:4px;"></div>
        <select id="beLegacySel">
          <option value="keep" selected>Giữ nguyên (tự đồng bộ Kỷ niệm nếu đổi ngày / đặt tên đợt)</option>
          <option value="false">✓ Đồng bộ vào Kỷ niệm &amp; chi tiêu tháng (bỏ "Mua từ trước")</option>
          <option value="true">Đánh dấu "Mua từ trước" (tách khỏi Kỷ niệm &amp; hạn mức tháng)</option>
        </select>
      </div>

      <div class="field">
        <label>Tên đợt mua / Kỷ niệm</label>
        <input type="text" id="beMemTagIn" placeholder="Để trống = giữ nguyên (VD: Săn Fes, Boxset sinh nhật...)" />
        <label class="check-inline" style="margin-top:4px;">
          <input type="checkbox" id="beClearMemChk" />
          <span>Xoá nhãn kỷ niệm cũ</span>
        </label>
      </div>

      <!-- C. TRẠNG THÁI ĐỌC & GHI CHÚ -->
      <div class="form-row-2">
        <div class="field">
          <label>Trạng thái đọc</label>
          <select id="beReadSel">
            <option value="keep" selected>Giữ nguyên</option>
            <option value="read">Đánh dấu Đã đọc</option>
            <option value="unread">Đánh dấu Chưa đọc</option>
          </select>
        </div>
        <div class="field">
          <label>Ghi chú</label>
          <input type="text" id="beNoteIn" placeholder="Để trống = giữ nguyên ghi chú cũ" />
          <label class="check-inline" style="margin-top:4px;">
            <input type="checkbox" id="beClearNoteChk" />
            <span>Xoá ghi chú cũ</span>
          </label>
        </div>
      </div>

      <div class="boxset-hint mono" id="beSummaryBox"></div>

      <div class="modal-actions" style="justify-content:space-between; flex-wrap:wrap;">
        <button type="button" class="btn btn-sm" id="beBackBtn">Quay lại</button>
        <button type="submit" class="btn btn-sm btn-primary" id="beSubmitBtn">Lưu thay đổi cả đợt</button>
      </div>
    </form>`;

  openModal(titleStr, html, (body) => {
    const form = body.querySelector("#beBatchForm");
    const scopeSeg = body.querySelector("#beScopeSeg");
    const rangeBox = body.querySelector("#beRangeBox");
    const pickBox = body.querySelector("#bePickBox");
    const fromIn = body.querySelector("#beFromIn");
    const toIn = body.querySelector("#beToIn");
    const pickGrid = body.querySelector("#bePickGrid");
    const pickCountLbl = body.querySelector("#bePickCountLbl");

    const priceModeSel = body.querySelector("#bePriceModeSel");
    const priceUnitWrap = body.querySelector("#bePriceUnitWrap");
    const priceDiscWrap = body.querySelector("#bePriceDiscWrap");
    const priceTotalWrap = body.querySelector("#bePriceTotalWrap");
    const ckWrap = body.querySelector("#beCkWrap");
    const ckRow = body.querySelector("#beCkRow");
    const unitCoverIn = body.querySelector("#beUnitCoverIn");
    const unitPaidIn = body.querySelector("#beUnitPaidIn");
    const discIn = body.querySelector("#beDiscIn");
    const totalCoverIn = body.querySelector("#beTotalCoverIn");
    const totalPaidIn = body.querySelector("#beTotalPaidIn");

    const changeDateChk = body.querySelector("#beChangeDateChk");
    const dateIn = body.querySelector("#beDateIn");
    const legacySel = body.querySelector("#beLegacySel");
    const legacyStatusHint = body.querySelector("#beLegacyStatusHint");
    const memTagIn = body.querySelector("#beMemTagIn");
    const clearMemChk = body.querySelector("#beClearMemChk");
    const readSel = body.querySelector("#beReadSel");
    const noteIn = body.querySelector("#beNoteIn");
    const clearNoteChk = body.querySelector("#beClearNoteChk");
    const summaryBox = body.querySelector("#beSummaryBox");

    const getTargets = () => {
      if (scope === "all") return entries.map((e) => e.vol);
      if (scope === "range") {
        const rawF = String(fromIn.value ?? "").trim();
        const rawT = String(toIn.value ?? "").trim();
        if (rawF === "" && rawT === "") return [];
        const f = rawF === "" ? Number(rawT) : Number(rawF);
        const t = rawT === "" ? f : Number(rawT);
        if (!Number.isFinite(f) || !Number.isFinite(t)) return [];
        const lo = Math.min(f, t);
        const hi = Math.max(f, t);
        return entries
          .filter((e) => {
            const n = Number(e.vol.number);
            return Number.isFinite(n) && n >= lo && n <= hi;
          })
          .map((e) => e.vol);
      }
      return entries.filter((e) => pickedIds.has(e.vol.id)).map((e) => e.vol);
    };

    const collectChanges = (tgts) => {
      const pm = priceModeSel.value;
      const applyDate = Boolean(changeDateChk && changeDateChk.checked);
      const rawDate = String(dateIn.value || "").trim();
      const newDate = applyDate
        ? (typeof normalizeDateISO === "function" ? normalizeDateISO(rawDate, todayISO()) : (rawDate || todayISO()))
        : "";
      const legacyMode = legacySel.value;
      const clearMem = Boolean(clearMemChk.checked);
      const trimmedTag = clearMem ? "" : (memTagIn.value || "").trim();
      const readMode = readSel.value;
      const clearNote = Boolean(clearNoteChk.checked);
      const trimmedNote = clearNote ? "" : (noteIn.value || "").trim();

      const parts = [];
      if (pm === "unit") {
        const cp = Math.max(0, Math.round(Number(unitCoverIn.value) || 0));
        const pp = Math.max(0, Math.round(Number(unitPaidIn.value) || 0));
        parts.push(`Giá ${fmtMoney(cp)}/tập · Thực chi ${fmtMoney(pp)}/tập (tổng ${fmtMoney(pp * tgts.length)})`);
      } else if (pm === "discount") {
        const d = Math.min(100, Math.max(0, Number(discIn.value) || 0));
        let sumPaid = 0;
        tgts.forEach((v) => { sumPaid += Math.round((Number(v.coverPrice) || 0) * (1 - d / 100)); });
        parts.push(`CK -${d}% (Thực chi tổng ${fmtMoney(sumPaid)})`);
      } else if (pm === "total") {
        const tc = Math.max(0, Math.round(Number(totalCoverIn.value) || 0));
        const tp = Math.max(0, Math.round(Number(totalPaidIn.value) || 0));
        parts.push(`Giá bìa tổng ${fmtMoney(tc)} · Thực chi tổng ${fmtMoney(tp)}`);
      }
      if (newDate) {
        parts.push(
          legacyMode === "true"
            ? `Ngày mua: ${fmtDateVNShort(newDate)} (Mua từ trước)`
            : `Ngày mua: ${fmtDateVNShort(newDate)} (đồng bộ Kỷ niệm)`
        );
      }
      if (legacyMode === "false") parts.push("Đồng bộ Kỷ niệm & chi tiêu tháng");
      else if (legacyMode === "true") parts.push('Đánh dấu "Mua từ trước"');
      if (clearMem) parts.push("Xoá nhãn kỷ niệm");
      else if (trimmedTag) parts.push(`Đợt: "${trimmedTag}"${legacyMode !== "true" ? " (đồng bộ Kỷ niệm)" : ""}`);
      if (readMode === "read") parts.push("Đã đọc");
      else if (readMode === "unread") parts.push("Chưa đọc");
      if (clearNote) parts.push("Xoá ghi chú");
      else if (trimmedNote) parts.push("Ghi chú mới");

      return { pm, applyDate, newDate, legacyMode, clearMem, trimmedTag, readMode, clearNote, trimmedNote, parts };
    };

    const refreshPreview = () => {
      const pm = priceModeSel.value;
      rangeBox.style.display = scope === "range" ? "grid" : "none";
      pickBox.style.display = scope === "pick" ? "block" : "none";
      priceUnitWrap.style.display = pm === "unit" ? "grid" : "none";
      priceDiscWrap.style.display = pm === "discount" ? "block" : "none";
      priceTotalWrap.style.display = pm === "total" ? "grid" : "none";
      ckWrap.style.display = pm === "keep" ? "none" : "block";
      if (pickCountLbl) pickCountLbl.textContent = `Đã chọn ${pickedIds.size}/${entries.length} tập`;

      ckRow.querySelectorAll(".ck-btn").forEach((b) => {
        const p = Number(b.dataset.beck);
        if (pm === "unit") {
          const cp = Math.max(0, Math.round(Number(unitCoverIn.value) || 0));
          const pp = Math.max(0, Math.round(Number(unitPaidIn.value) || 0));
          b.classList.toggle("active", cp > 0 && pp === Math.round(cp * (1 - p / 100)));
        } else if (pm === "discount") {
          b.classList.toggle("active", Number(discIn.value) === p);
        } else if (pm === "total") {
          const tc = Math.max(0, Math.round(Number(totalCoverIn.value) || 0));
          const tp = Math.max(0, Math.round(Number(totalPaidIn.value) || 0));
          b.classList.toggle("active", tc > 0 && tp === Math.round(tc * (1 - p / 100)));
        } else {
          b.classList.remove("active");
        }
      });

      const tgts = getTargets();
      if (legacyStatusHint) {
        if (!tgts.length) {
          legacyStatusHint.textContent = "";
        } else {
          const legCnt = tgts.filter((v) => v.isLegacy).length;
          const hiddenLegCnt = tgts.filter((v) => v.isLegacy && !v.dateCustom && !(v.memoryTag || "").trim()).length;
          if (hiddenLegCnt > 0) {
            legacyStatusHint.textContent = `Đang có ${legCnt}/${tgts.length} tập "Mua từ trước" (${hiddenLegCnt} tập chưa đặt ngày riêng nên chưa vào Kỷ niệm).`;
          } else if (legCnt > 0) {
            legacyStatusHint.textContent = `Đang có ${legCnt}/${tgts.length} tập "Mua từ trước" (tách hạn mức tháng, đã có ngày mua đồng bộ Kỷ niệm).`;
          } else {
            legacyStatusHint.textContent = `Cả ${tgts.length} tập đang được đồng bộ vào Kỷ niệm & chi tiêu tháng.`;
          }
        }
      }
      if (!tgts.length) {
        summaryBox.textContent = "Chưa có tập nào khớp phạm vi đang chọn.";
        return;
      }
      const { parts } = collectChanges(tgts);
      summaryBox.textContent = parts.length
        ? `Áp dụng cho ${tgts.length} tập · ${parts.join(" · ")}`
        : "Chưa chọn thay đổi nào — hãy tích đổi ngày mua, chọn đồng bộ Kỷ niệm, hoặc sửa giá/ghi chú ở trên.";
    };

    scopeSeg.addEventListener("click", (e) => {
      const btn = e.target && e.target.closest ? e.target.closest("button[data-bes]") : null;
      if (!btn || btn.dataset.bes === scope) return;
      scope = btn.dataset.bes;
      scopeSeg.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b === btn));
      SFX.filter();
      refreshPreview();
    });

    if (pickGrid) {
      pickGrid.addEventListener("click", (e) => {
        const pill = e.target && e.target.closest ? e.target.closest("[data-be-vid]") : null;
        if (!pill) return;
        const vid = pill.dataset.beVid;
        if (pickedIds.has(vid)) {
          pickedIds.delete(vid);
          pill.classList.remove("selected");
        } else {
          pickedIds.add(vid);
          pill.classList.add("selected");
        }
        SFX.filter();
        refreshPreview();
      });
    }

    body.querySelector("#bePickAllBtn")?.addEventListener("click", () => {
      entries.forEach((e) => pickedIds.add(e.vol.id));
      pickGrid.querySelectorAll("[data-be-vid]").forEach((p) => p.classList.add("selected"));
      SFX.filter();
      refreshPreview();
    });

    body.querySelector("#bePickNoneBtn")?.addEventListener("click", () => {
      pickedIds.clear();
      pickGrid.querySelectorAll("[data-be-vid]").forEach((p) => p.classList.remove("selected"));
      SFX.filter();
      refreshPreview();
    });

    ckRow.querySelectorAll(".ck-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pct = Number(btn.dataset.beck);
        const pm = priceModeSel.value;
        if (pm === "unit") {
          const cp = Math.max(0, Math.round(Number(unitCoverIn.value) || 0));
          unitPaidIn.value = Math.round(cp * (1 - pct / 100));
        } else if (pm === "discount") {
          discIn.value = pct;
        } else if (pm === "total") {
          const tc = Math.max(0, Math.round(Number(totalCoverIn.value) || 0));
          totalPaidIn.value = Math.round(tc * (1 - pct / 100));
        }
        SFX.filter();
        refreshPreview();
      });
    });

    body.querySelectorAll("#beDatePresets [data-bedshift]").forEach((btn) => {
      btn.addEventListener("click", () => {
        dateIn.value = shiftBeDateISO(Number(btn.dataset.bedshift) || 0);
        if (changeDateChk) changeDateChk.checked = true;
        SFX.filter();
        refreshPreview();
      });
    });
    body.querySelector("#beDateClearBtn")?.addEventListener("click", () => {
      if (changeDateChk) changeDateChk.checked = false;
      SFX.filter();
      refreshPreview();
    });
    const markDateChanged = () => {
      if (changeDateChk && String(dateIn.value || "").trim()) {
        changeDateChk.checked = true;
      }
      refreshPreview();
    };
    dateIn.addEventListener("input", markDateChanged);
    dateIn.addEventListener("change", markDateChanged);
    if (changeDateChk) changeDateChk.addEventListener("change", refreshPreview);

    clearMemChk.addEventListener("change", () => {
      memTagIn.disabled = clearMemChk.checked;
      refreshPreview();
    });
    memTagIn.addEventListener("input", () => {
      if (memTagIn.value.trim() && clearMemChk.checked) clearMemChk.checked = false;
      refreshPreview();
    });

    clearNoteChk.addEventListener("change", () => {
      noteIn.disabled = clearNoteChk.checked;
      refreshPreview();
    });
    noteIn.addEventListener("input", () => {
      if (noteIn.value.trim() && clearNoteChk.checked) clearNoteChk.checked = false;
      refreshPreview();
    });

    [
      fromIn, toIn, priceModeSel, unitCoverIn, unitPaidIn, discIn,
      totalCoverIn, totalPaidIn, legacySel, readSel
    ].forEach((el) => {
      el.addEventListener("input", refreshPreview);
      el.addEventListener("change", refreshPreview);
    });

    body.querySelector("#beBackBtn").addEventListener("click", goBack);

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const targets = getTargets();
      if (!targets.length) {
        SFX.error();
        showToast("Hãy chọn ít nhất 1 tập.");
        return;
      }
      const { pm, newDate, legacyMode, clearMem, trimmedTag, readMode, clearNote, trimmedNote, parts } = collectChanges(targets);
      if (!parts.length) {
        SFX.error();
        showToast("Bạn chưa chọn thay đổi nào để lưu.");
        return;
      }

      pushUndo(`sửa cả đợt ${targets.length} tập (${s.title})`);

      if (pm === "unit") {
        const cp = Math.max(0, Math.round(Number(unitCoverIn.value) || 0));
        const pp = Math.max(0, Math.round(Number(unitPaidIn.value) || 0));
        targets.forEach((v) => {
          v.coverPrice = cp;
          v.paidPrice = pp;
        });
      } else if (pm === "discount") {
        const d = Math.min(100, Math.max(0, Number(discIn.value) || 0));
        targets.forEach((v) => {
          v.paidPrice = Math.round((Number(v.coverPrice) || 0) * (1 - d / 100));
        });
      } else if (pm === "total") {
        const coverParts = splitTotalExact(totalCoverIn.value, targets.length);
        const paidParts = splitTotalExact(totalPaidIn.value, targets.length);
        targets.forEach((v, i) => {
          v.coverPrice = coverParts[i];
          v.paidPrice = paidParts[i];
        });
      }

      const dNow = todayISO();
      const fallbackDate = typeof normalizeDateISO === "function"
        ? normalizeDateISO(s.createdAt, dNow)
        : (s.createdAt || dNow);
      let syncedToMem = false;

      targets.forEach((v) => {
        if (newDate) {
          v.date = newDate;
          v.dateCustom = true;
          syncedToMem = true;
          if (legacyMode === "true") {
            v.isLegacy = true;
          } else if (legacyMode === "false") {
            v.isLegacy = false;
          }
        }
        if (legacyMode === "true") {
          v.isLegacy = true;
          if (!newDate) v.dateCustom = false;
        } else if (legacyMode === "false") {
          v.isLegacy = false;
          v.date = typeof normalizeDateISO === "function"
            ? normalizeDateISO(newDate || v.date, fallbackDate)
            : (newDate || v.date || fallbackDate);
          v.dateCustom = true;
          syncedToMem = true;
        }
        if (clearMem) {
          v.memoryTag = "";
        } else if (trimmedTag) {
          v.memoryTag = trimmedTag;
          v.date = typeof normalizeDateISO === "function"
            ? normalizeDateISO(newDate || v.date, fallbackDate)
            : (newDate || v.date || fallbackDate);
          v.dateCustom = true;
          syncedToMem = true;
        }

        if (readMode === "read") {
          v.isRead = true;
          v.readDate = v.readDate || dNow;
        } else if (readMode === "unread") {
          v.isRead = false;
          v.readDate = "";
        }

        if (clearNote) v.note = "";
        else if (trimmedNote) v.note = trimmedNote;
      });

      saveState();
      refreshBooksLight(seriesId);
      if (typeof renderSpending === "function") renderSpending();
      if (typeof renderNews === "function") renderNews();
      if (typeof updateTimelapseBtnLabel === "function") updateTimelapseBtnLabel();
      SFX.success();
      const toastExtra = [
        newDate ? `ngày ${fmtDateVNShort(newDate)}` : "",
        syncedToMem ? "đã đồng bộ Kỷ niệm" : (legacyMode === "true" ? "đã đánh dấu Mua từ trước" : ""),
      ].filter(Boolean).join(" · ");
      showToast(
        toastExtra
          ? `Đã cập nhật cả đợt ${targets.length} tập (${toastExtra})!`
          : `Đã cập nhật cả đợt ${targets.length} tập!`,
        { undoable: true }
      );
      goBack();
    });

    refreshPreview();
  });
}
// Thêm / sửa 1 tập trong Mục (Tính giá theo CK 0–30% + Ảnh riêng + Lưu & Tập tiếp)
async function openVolumeForm(seriesId, sectionId, volId = null, prefillVolNum = null) {
  const modalTok = claimModalOpenToken();
  const s = state.series.find((x) => x.id === seriesId);
  const sec = s ? (s.sections || []).find((x) => x.id === sectionId) : null;
  if (!s || !sec) return;
  const v = volId ? (sec.volumes || []).find((x) => x.id === volId) : null;
  if (v?.image) {
    await ensureImgKeysLoaded([v.image]);
    if (!isModalOpenTokenCurrent(modalTok)) return;
  }
  const maxNum = (sec.volumes || []).reduce((m, x) => Math.max(m, Number(x.number) || 0), 0);
  const lastVol = (sec.volumes || [])[(sec.volumes || []).length - 1];
  const groupSiblings = v?.groupId
    ? (sec.volumes || []).filter((x) => x.groupId === v.groupId)
    : [];
  let currentImg = resolveImg(v?.image || "");
  const defaultNum = v ? v.number : prefillVolNum ?? maxNum + 1;

  const html = `
    <form id="volForm" class="form-grid">
      <div class="form-row-2">
        <div class="field">
          <label>Số thứ tự / Số tập *</label>
          <input name="number" type="number" step="0.5" required value="${esc(defaultNum)}" />
        </div>
        <div class="field">
          <label>Ngày mua (đồng bộ Kỷ niệm)</label>
          <input name="date" id="volDateInput" type="date" value="${esc(v?.date || todayISO())}" />
        </div>
      </div>
      <div class="field">
        <label>Tên tập / Tên cuốn (tuỳ chọn — nếu không đặt theo số tập)</label>
        <input name="volTitle" value="${esc(v?.title || "")}" placeholder="VD: Journal 3, Ngoại truyện, Tập đặc biệt, Quyển Thượng..." />
      </div>

      <div class="field">
        <label>Ảnh tập truyện / sách (tuỳ chọn)</label>
        <div class="cover-preview-wrap">
          <div class="cover-preview" id="volImgPreview" style="cursor:${currentImg ? "zoom-in" : "default"};">
            ${currentImg ? `<img src="${esc(currentImg)}" alt="" />` : "Chưa có"}
          </div>
          <div style="flex:1; min-width:0; display:flex; flex-direction:column; gap:6px;">
            <label class="bai-dropzone bai-dropzone-sm">
              <span class="dz-title">Kéo & thả ảnh vào đây</span>
              <span class="dz-sub">Hoặc chạm để chọn ảnh tập</span>
              <input type="file" id="volImgInput" accept="image/*" style="display:none;" />
            </label>
            <div style="display:flex; flex-wrap:wrap; gap:6px;">
              <button type="button" class="btn btn-sm btn-danger" id="clearVolImgBtn" style="${currentImg ? "" : "display:none;"}">Xoá ảnh</button>
              <button type="button" class="btn btn-sm" id="undoVolImgBtn" style="display:none;">Hoàn tác ảnh</button>
            </div>
          </div>
        </div>
      </div>

      <div class="field">
        <div class="form-row-2">
          <div>
            <label>Giá bìa (VNĐ)</label>
            <input name="coverPrice" id="volCoverInput" type="number" min="0" value="${v ? v.coverPrice : lastVol?.coverPrice ?? 35000}" />
          </div>
          <div>
            <label>Thực chi (VNĐ)</label>
            <input name="paidPrice" id="volPaidInput" type="number" min="0" value="${v ? v.paidPrice : lastVol?.paidPrice ?? 30000}" />
          </div>
        </div>
        <div style="margin-top:7px;">
          <label style="margin-bottom:2px;">Tính nhanh theo chiết khấu (CK):</label>
          <div class="ck-row" id="volCkRow">
            ${CK_PRESETS.map((pct) => `<button type="button" class="ck-btn mono" data-ck="${pct}">-${pct}%</button>`).join("")}
          </div>
          <div class="ck-meta mono" id="volCkMeta"></div>
        </div>
      </div>


      <div style="display:flex; flex-wrap:wrap; gap:12px;">
        <label class="check-inline">
          <input type="checkbox" name="isRead" id="volReadChk" ${v?.isRead ? "checked" : ""} />
          <span><strong>Đã đọc xong</strong> tập này</span>
        </label>
        <label class="check-inline">
          <input type="checkbox" name="isLegacy" id="volLegacyChk" ${v?.isLegacy ? "checked" : ""} />
          <span>Mua từ trước (tách khỏi hạn mức tháng)</span>
        </label>
        ${
          groupSiblings.length > 1
            ? `<label class="check-inline" style="width:100%;">
                 <input type="checkbox" id="volApplyGroupDateChk" />
                 <span>Áp dụng ngày mua &amp; trạng thái "Mua từ trước" cho cả đợt (${groupSiblings.length} tập)</span>
               </label>`
            : ""
        }
      </div>

      <div class="form-row-2">
        <div class="field">
          <label>Nhãn kỷ niệm đợt mua (tuỳ chọn)</label>
          <input name="memoryTag" value="${esc(v?.memoryTag || "")}" placeholder="VD: Săn ở Fes, Quà sinh nhật..." />
        </div>
        <div class="field">
          <label>Ghi chú (Obi, nơi mua...)</label>
          <input name="note" value="${esc(v?.note || "")}" placeholder="VD: Kèm obi + postcard..." />
        </div>
      </div>

      <div class="modal-actions" style="justify-content:space-between; flex-wrap:wrap;">
        <div style="display:flex; gap:6px; flex-wrap:wrap;">
          ${v ? `<button type="button" class="btn btn-sm btn-danger" id="delVolBtn">Xoá tập</button>` : `<button type="button" class="btn btn-sm" id="saveAndNextVolBtn">Lưu & Tập tiếp</button>`}
          ${
            groupSiblings.length > 1
              ? `<button type="button" class="btn btn-sm btn-danger" id="delVolGroupBtn">Xoá cả đợt (${groupSiblings.length} tập)</button>`
              : ""
          }
        </div>
        <div style="display:flex; gap:8px;">
          <button type="button" class="btn btn-sm" id="backSecBtn">Quay lại</button>
          <button type="submit" class="btn btn-sm btn-primary">${v ? "Lưu" : "Thêm tập"}</button>
        </div>
      </div>
    </form>`;

  openModal(`${sec.name} — ${v ? `Tập ${v.number}` : `Thêm tập ${defaultNum}`}`, html, (body) => {
    const form = body.querySelector("#volForm");
    const previewEl = body.querySelector("#volImgPreview");
    const clearBtn = body.querySelector("#clearVolImgBtn");
    const coverIn = body.querySelector("#volCoverInput");
    const paidIn = body.querySelector("#volPaidInput");
    const ckRow = body.querySelector("#volCkRow");
    const ckMeta = body.querySelector("#volCkMeta");
    let activeCk = null;

    const refreshCkInfo = () => {
      const cp = Math.max(0, Number(coverIn.value) || 0);
      const pp = Math.max(0, Number(paidIn.value) || 0);
      ckRow.querySelectorAll(".ck-btn").forEach((b) => {
        const p = Number(b.dataset.ck);
        const expected = Math.round(cp * (1 - p / 100));
        b.classList.toggle("active", cp > 0 && pp === expected);
      });
      if (cp > 0 && pp <= cp) {
        const saved = cp - pp;
        const pct = ((saved / cp) * 100).toFixed(1).replace(/\.0$/, "");
        ckMeta.style.color = "var(--forest)";
        ckMeta.textContent = saved > 0 ? `Đang giảm ${pct}% (tiết kiệm ${fmtMoney(saved)})` : "Mua đúng giá bìa (0%)";
      } else if (cp > 0 && pp > cp) {
        ckMeta.style.color = "var(--accent)";
        ckMeta.textContent = `Chênh cao hơn giá bìa +${fmtMoney(pp - cp)}`;
      } else {
        ckMeta.textContent = "";
      }
    };

    ckRow.querySelectorAll(".ck-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pct = Number(btn.dataset.ck);
        activeCk = pct;
        const cp = Math.max(0, Number(coverIn.value) || 0);
        paidIn.value = Math.round(cp * (1 - pct / 100));
        refreshCkInfo();
      });
    });

    coverIn.addEventListener("input", () => {
      if (activeCk !== null) {
        const cp = Math.max(0, Number(coverIn.value) || 0);
        paidIn.value = Math.round(cp * (1 - activeCk / 100));
      }
      refreshCkInfo();
    });

    paidIn.addEventListener("input", () => {
      activeCk = null;
      refreshCkInfo();
    });
    refreshCkInfo();

    const setVolPreview = (url) => {
      currentImg = url || "";
      previewEl.innerHTML = currentImg ? `<img src="${esc(currentImg)}" alt="" />` : "Chưa có";
      previewEl.style.cursor = currentImg ? "zoom-in" : "default";
      clearBtn.style.display = currentImg ? "" : "none";
    };

    previewEl.addEventListener("click", () => {
      if (!currentImg) return;
      openFormImgOverlay(currentImg);
    });

    const undoVolImgBtn = body.querySelector("#undoVolImgBtn");
    const volLegacyChk = body.querySelector("#volLegacyChk");
    const volDateInput = body.querySelector("#volDateInput");
    let clearedVolImgBackup = "";

    let volDateTouched = false;
    if (volDateInput) {
      volDateInput.addEventListener("change", () => {
        volDateTouched = true;
      });
    }

    clearBtn.addEventListener("click", () => {
      if (currentImg) clearedVolImgBackup = currentImg;
      setVolPreview("");
      SFX.del();
      if (undoVolImgBtn && clearedVolImgBackup) undoVolImgBtn.style.display = "";
      showToast("Đã xoá ảnh tập — bấm 'Hoàn tác ảnh' nếu lỡ tay.");
    });

    if (undoVolImgBtn) {
      undoVolImgBtn.addEventListener("click", () => {
        if (!clearedVolImgBackup) return;
        setVolPreview(clearedVolImgBackup);
        clearedVolImgBackup = "";
        undoVolImgBtn.style.display = "none";
        SFX.undo();
        showToast("Đã khôi phục ảnh tập.");
      });
    }

    body.querySelector("#volImgInput").addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (!file) return;
      const cropped = await openImageCropper(file, { ratio: 2 / 3, maxW: 760, maxH: 1140, quality: 0.85, title: `Cắt ảnh tập ${defaultNum}` });
      if (cropped) {
        setVolPreview(cropped);
        if (undoVolImgBtn) undoVolImgBtn.style.display = "none";
      }
    });

    body.querySelector("#backSecBtn").addEventListener("click", () => openSectionDetail(seriesId, sectionId));

    const delBtn = body.querySelector("#delVolBtn");
    if (delBtn) {
      delBtn.addEventListener("click", async () => {
        if (!(await appConfirm(`Xoá Tập ${v.number} (${s.title})?`, { danger: true }))) return;
        pushUndo(`xoá tập ${v.number} (${s.title})`);
        sec.volumes = (sec.volumes || []).filter((x) => x.id !== volId);
        saveState();
        refreshBooksLight(seriesId);
        renderNews();
        renderSpending();
        openSectionDetail(seriesId, sectionId);
        SFX.del();
        showToast(`Đã xoá tập ${v.number}.`, { undoable: true });
      });
    }

    const delGrpBtn = body.querySelector("#delVolGroupBtn");
    if (delGrpBtn && v?.groupId) {
      delGrpBtn.addEventListener("click", async () => {
        if (!(await appConfirm(`Xoá toàn bộ ${groupSiblings.length} tập thuộc ${v.groupLabel || "đợt này"}?`, { danger: true }))) return;
        pushUndo(`xoá đợt ${groupSiblings.length} tập (${s.title})`);
        sec.volumes = (sec.volumes || []).filter((x) => x.groupId !== v.groupId);
        saveState();
        refreshBooksLight(seriesId);
        renderNews();
        renderSpending();
        openSectionDetail(seriesId, sectionId);
        SFX.del();
        showToast(`Đã xoá ${groupSiblings.length} tập.`, { undoable: true });
      });
    }

    const commitVol = async (addAnother) => {
      if (!form.reportValidity()) return;
      const fd = new FormData(form);
      const chosenDate = fd.get("date") || todayISO();
      const baselineDate = v ? (v.date || "") : todayISO();
      const isLegacyVal = Boolean(volLegacyChk && volLegacyChk.checked);
      const volReadChk = body.querySelector("#volReadChk");
      const isReadVal = Boolean(volReadChk && volReadChk.checked);
      const parsedVolNum = Number(fd.get("number"));
      if (!Number.isFinite(parsedVolNum) || parsedVolNum < 0) {
        SFX.error();
        showToast("Số tập không hợp lệ.");
        return;
      }
      const rec = {
        id: v?.id || uid(),
        number: parsedVolNum,
        title: (fd.get("volTitle") || "").trim(),
        coverPrice: Math.max(0, Number(fd.get("coverPrice")) || 0),
        paidPrice: Math.max(0, Number(fd.get("paidPrice")) || 0),
        date: chosenDate,
        dateCustom: Boolean(volDateTouched || v?.dateCustom || (chosenDate !== baselineDate) || (chosenDate !== todayISO())),
        memoryTag: (fd.get("memoryTag") || "").trim(),
        isLegacy: isLegacyVal,
        isRead: isReadVal,
        readDate: isReadVal ? (v?.readDate || todayISO()) : "",
        image: currentImg,
        note: (fd.get("note") || "").trim(),
        groupId: v?.groupId || "",
        groupLabel: v?.groupLabel || "",
      };
      const applyGroupDate = Boolean(body.querySelector("#volApplyGroupDateChk")?.checked);
      sec.volumes = sec.volumes || [];
      if (!v && sec.volumes.some((x) => Number(x.number) === rec.number)) {
        if (!(await appConfirm(`Mục "${sec.name}" đã có Tập ${rec.number}. Bạn vẫn muốn thêm 1 cuốn Tập ${rec.number} nữa?`, { title: "Trùng số tập" }))) return;
      }
      if (v) {
        pushUndo(`sửa tập ${v.number} (${s.title})`);
        const idx = sec.volumes.findIndex((x) => x.id === volId);
        if (idx >= 0) sec.volumes[idx] = rec;
        else sec.volumes.push(rec);
        if (applyGroupDate && v.groupId) {
          sec.volumes.forEach((sib) => {
            if (sib.id !== rec.id && sib.groupId === v.groupId) {
              sib.date = rec.date;
              sib.dateCustom = true;
              sib.isLegacy = rec.isLegacy;
              if (rec.memoryTag) sib.memoryTag = rec.memoryTag;
            }
          });
        }
      } else {
        pushUndo(`thêm tập ${rec.number} (${s.title})`);
        sec.volumes.push(rec);
      }
      saveState();
      refreshBooksLight(seriesId);
      renderNews();
      renderSpending();
      if (addAnother) {
        const nextN = Math.floor(rec.number) + 1;
        showToast(`Đã lưu Tập ${rec.number} — nhập tiếp Tập ${nextN}!`);
        openVolumeForm(seriesId, sectionId, null, nextN);
      } else {
        openSectionDetail(seriesId, sectionId);
        showToast(
          v
            ? (applyGroupDate && groupSiblings.length > 1
                ? `Đã lưu Tập ${rec.number} & đồng bộ ngày mua cho cả đợt (${groupSiblings.length} tập)!`
                : "Đã lưu tập & đồng bộ Kỷ niệm.")
            : `Đã thêm tập ${rec.number}.`
        );
      }
    };

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      commitVol(false);
    });

    const nextVolBtn = body.querySelector("#saveAndNextVolBtn");
    if (nextVolBtn) {
      nextVolBtn.addEventListener("click", () => commitVol(true));
    }
  });
}
// Thêm nhiều tập / Boxset vào trong 1 Mục (hỗ trợ nút CK 0–30% cho cả 2 chế độ giá!)
function openBulkVolumeForm(seriesId, sectionId) {
  const s = state.series.find((x) => x.id === seriesId);
  const sec = s ? (s.sections || []).find((x) => x.id === sectionId) : null;
  if (!s || !sec) return;
  const maxNum = (sec.volumes || []).reduce((m, x) => Math.max(m, Number(x.number) || 0), 0);
  const looksLikeBox = /box|set|combo|hộp/i.test(sec.name);
  let sharedImg = "";

  const html = `
    <form id="bulkVolForm" class="form-grid">
      <div class="form-row-2">
        <div class="field">
          <label>Từ tập *</label>
          <input name="from" type="number" min="0" required value="${maxNum + 1}" />
        </div>
        <div class="field">
          <label>Đến tập *</label>
          <input name="to" type="number" min="0" required value="${maxNum + (looksLikeBox ? 5 : 10)}" />
        </div>
      </div>

      <div class="field">
        <label>Cách nhập giá</label>
        <select name="priceMode" id="bulkPriceModeSel">
          <option value="total" ${looksLikeBox ? "selected" : ""}>Tổng giá cả đợt / Boxset (tự chia đều)</option>
          <option value="unit" ${!looksLikeBox ? "selected" : ""}>Giá từng tập + % chiết khấu</option>
        </select>
      </div>

      <div class="form-row-2" id="bulkTotalPrices" style="${looksLikeBox ? "" : "display:none;"}">
        <div class="field">
          <label>Tổng giá bìa cả bộ (VNĐ)</label>
          <input name="totalCover" type="number" min="0" value="250000" />
        </div>
        <div class="field">
          <label>Tổng thực chi (VNĐ)</label>
          <input name="totalPaid" type="number" min="0" value="212500" />
        </div>
      </div>

      <div class="form-row-2" id="bulkUnitPrices" style="${!looksLikeBox ? "" : "display:none;"}">
        <div class="field">
          <label>Giá bìa / tập (VNĐ)</label>
          <input name="unitCover" type="number" min="0" value="35000" />
        </div>
        <div class="field">
          <label>Chiết khấu (%)</label>
          <input name="discount" type="number" min="0" max="100" value="15" />
        </div>
      </div>

      <div>
        <div class="small-muted" style="margin-bottom:3px;">Chọn nhanh % chiết khấu:</div>
        <div class="ck-row" id="bulkCkRow">
          ${CK_PRESETS.map((pct) => `<button type="button" class="ck-btn mono" data-bck="${pct}">-${pct}%</button>`).join("")}
        </div>
      </div>

      <div class="boxset-hint mono" id="bulkPreview"></div>

      <div class="field">
        <label>Ảnh chung cho đợt / hộp Boxset (tuỳ chọn)</label>
        <div class="cover-preview-wrap">
          <div class="cover-preview" id="bulkImgPreview">Chưa có</div>
          <div style="flex:1; min-width:0; display:flex; flex-direction:column; gap:6px;">
            <label class="bai-dropzone bai-dropzone-sm">
              <span class="dz-title">Kéo & thả ảnh vào đây</span>
              <span class="dz-sub">Hoặc chạm để chọn ảnh chung</span>
              <input type="file" id="bulkImgInput" accept="image/*" style="display:none;" />
            </label>
            <div style="display:flex; flex-wrap:wrap; gap:6px;">
              <button type="button" class="btn btn-sm btn-danger" id="clearBulkImgBtn" style="display:none;">Xoá ảnh</button>
              <button type="button" class="btn btn-sm" id="undoBulkImgBtn" style="display:none;">Hoàn tác ảnh</button>
            </div>
          </div>
        </div>
      </div>

      <div class="form-row-2">
        <div class="field">
          <label>Ngày mua (đồng bộ Kỷ niệm)</label>
          <input name="date" id="bulkDateInput" type="date" value="${todayISO()}" />
        </div>
        <div class="field">
          <label>Nhãn kỷ niệm đợt mua (tuỳ chọn)</label>
          <input name="memoryTag" placeholder="VD: Chốt boxset, Săn ở Fes..." />
        </div>
      </div>
      <div class="field">
        <label>Ghi chú</label>
        <input name="note" placeholder="VD: Box cứng + postcard..." />
      </div>
      <label class="check-inline">
        <input type="checkbox" id="bulkLegacyChk" />
        <span>Mua từ trước (không tính vào hạn mức tháng & Kỷ niệm Tháng/Năm)</span>
      </label>

      <div class="modal-actions" style="justify-content:space-between;">
        <button type="button" class="btn btn-sm" id="undoBulkActionBtn" ${typeof undoStack !== "undefined" && undoStack.length ? "" : "disabled"}>Hoàn tác</button>
        <div style="display:flex; gap:8px;">
          <button type="button" class="btn btn-sm" id="backBulkBtn">Quay lại</button>
          <button type="submit" class="btn btn-sm btn-primary">Thêm hàng loạt</button>
        </div>
      </div>
    </form>`;

  openModal(`${sec.name} — Thêm nhiều tập`, html, (body) => {
    const form = body.querySelector("#bulkVolForm");
    const modeSel = body.querySelector("#bulkPriceModeSel");
    const totalWrap = body.querySelector("#bulkTotalPrices");
    const unitWrap = body.querySelector("#bulkUnitPrices");
    const preview = body.querySelector("#bulkPreview");
    const imgPrev = body.querySelector("#bulkImgPreview");
    const clearImgBtn = body.querySelector("#clearBulkImgBtn");
    const bulkCkRow = body.querySelector("#bulkCkRow");
    const bulkDateIn = body.querySelector("#bulkDateInput");
    const bulkLegChkEl = body.querySelector("#bulkLegacyChk");
    let bulkDateTouched = false;
    if (bulkDateIn) {
      bulkDateIn.addEventListener("change", () => {
        bulkDateTouched = true;
        if (bulkLegChkEl && bulkLegChkEl.checked) {
          bulkLegChkEl.checked = false;
          showToast("Đã bỏ 'Mua từ trước' để đồng bộ ngày mới vào Kỷ niệm.");
        }
      });
    }

    const updateUI = () => {
      const isTotal = modeSel.value === "total";
      totalWrap.style.display = isTotal ? "grid" : "none";
      unitWrap.style.display = isTotal ? "none" : "grid";
      const rawF = String(form.from.value ?? "").trim();
      const rawT = String(form.to.value ?? "").trim();
      const f = rawF === "" ? NaN : Math.round(Number(rawF));
      const t = rawT === "" ? NaN : Math.round(Number(rawT));
      const count = Number.isFinite(f) && Number.isFinite(t) ? t - f + 1 : 0;

      // Highlight matching CK chip
      bulkCkRow.querySelectorAll(".ck-btn").forEach((b) => {
        const p = Number(b.dataset.bck);
        if (isTotal) {
          const tc = Math.max(0, Number(form.totalCover.value) || 0);
          const tp = Math.max(0, Number(form.totalPaid.value) || 0);
          b.classList.toggle("active", tc > 0 && tp === Math.round(tc * (1 - p / 100)));
        } else {
          b.classList.toggle("active", Number(form.discount.value) === p);
        }
      });

      if (!Number.isFinite(f) || !Number.isFinite(t) || f < 0 || count < 1) {
        preview.textContent = "Đến tập phải lớn hơn hoặc bằng Từ tập (và >= 0).";
        return;
      }
      if (isTotal) {
        const tc = Math.max(0, Number(form.totalCover.value) || 0);
        const tp = Math.max(0, Number(form.totalPaid.value) || 0);
        const avg = Math.round(tp / count);
        preview.textContent = `${count} tập (Tập ${f}–${t}) · Tổng ${fmtMoney(tp)} (~${fmtMoney(avg)}/tập)` +
          (tc > tp ? ` · Tiết kiệm ${fmtMoney(tc - tp)}` : "");
      } else {
        const cp = Math.max(0, Number(form.unitCover.value) || 0);
        const d = Math.min(100, Math.max(0, Number(form.discount.value) || 0));
        const paid = Math.round(cp * (1 - d / 100));
        preview.textContent = `${count} tập (Tập ${f}–${t}) · ${fmtMoney(paid)}/tập (Tổng ${fmtMoney(paid * count)})`;
      }
    };

    bulkCkRow.querySelectorAll(".ck-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pct = Number(btn.dataset.bck);
        if (modeSel.value === "total") {
          const tc = Math.max(0, Number(form.totalCover.value) || 0);
          form.totalPaid.value = Math.round(tc * (1 - pct / 100));
        } else {
          form.discount.value = pct;
        }
        updateUI();
      });
    });

    modeSel.addEventListener("change", updateUI);
    form.addEventListener("input", updateUI);
    updateUI();

    const undoBulkImgBtn = body.querySelector("#undoBulkImgBtn");
    let clearedBulkImgBackup = "";

    clearImgBtn.addEventListener("click", () => {
      if (sharedImg) clearedBulkImgBackup = sharedImg;
      sharedImg = "";
      imgPrev.innerHTML = "Chưa có";
      clearImgBtn.style.display = "none";
      SFX.del();
      if (undoBulkImgBtn && clearedBulkImgBackup) undoBulkImgBtn.style.display = "";
    });

    if (undoBulkImgBtn) {
      undoBulkImgBtn.addEventListener("click", () => {
        if (!clearedBulkImgBackup) return;
        sharedImg = clearedBulkImgBackup;
        clearedBulkImgBackup = "";
        imgPrev.innerHTML = `<img src="${esc(sharedImg)}" alt="" />`;
        clearImgBtn.style.display = "";
        undoBulkImgBtn.style.display = "none";
        SFX.undo();
        showToast("Đã khôi phục ảnh.");
      });
    }

    body.querySelector("#bulkImgInput").addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (!file) return;
      const cropped = await openImageCropper(file, { ratio: looksLikeBox ? 4 / 3 : 2 / 3, maxW: 760, maxH: 1140, quality: 0.85, title: "Cắt ảnh đợt tập / Boxset" });
      if (cropped) {
        sharedImg = cropped;
        imgPrev.innerHTML = `<img src="${esc(sharedImg)}" alt="" />`;
        clearImgBtn.style.display = "";
        if (undoBulkImgBtn) undoBulkImgBtn.style.display = "none";
      }
    });

    body.querySelector("#backBulkBtn").addEventListener("click", () => openSectionDetail(seriesId, sectionId));
    const undoBulkBtn = body.querySelector("#undoBulkActionBtn");
    if (undoBulkBtn) {
      undoBulkBtn.addEventListener("click", () => {
        if (typeof performUndo === "function" && performUndo({ skipClose: true })) {
          const stillS = state.series.find((x) => x.id === seriesId);
          const stillSec = stillS && (stillS.sections || []).find((x) => x.id === sectionId);
          if (stillSec) openSectionDetail(seriesId, sectionId);
          else if (stillS) openSeriesDetail(seriesId);
          else closeModal();
        }
      });
    }

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const f = Math.round(Number(form.from.value));
      const t = Math.round(Number(form.to.value));
      if (!Number.isFinite(f) || !Number.isFinite(t) || f < 0 || t < f || t - f > 150) {
        showToast("Khoảng tập không hợp lệ (tối đa 150 tập/lần).");
        return;
      }
      const dupNums = [];
      const existSet = new Set((sec.volumes || []).map((x) => Number(x.number)));
      for (let n = f; n <= t; n++) {
        if (existSet.has(n)) dupNums.push(n);
      }
      if (dupNums.length) {
        const previewDup = dupNums.slice(0, 6).join(", ") + (dupNums.length > 6 ? `… (+${dupNums.length - 6})` : "");
        if (!(await appConfirm(`Mục "${sec.name}" đã có sẵn Tập ${previewDup}. Vẫn muốn thêm trùng?`, { title: "Trùng số tập" }))) return;
      }
      const isTotal = modeSel.value === "total";
      pushUndo(`thêm tập ${f}–${t} (${s.title})`);
      const chosenBulkDate = form.date.value || todayISO();
      const bulkIsLegacy = Boolean(body.querySelector("#bulkLegacyChk")?.checked);
      const count = addBatchVolumesToSection(sec, {
        from: f,
        to: t,
        priceMode: isTotal ? "total" : "unit",
        coverInput: isTotal ? form.totalCover.value : form.unitCover.value,
        paidInput: form.totalPaid.value,
        discount: form.discount.value,
        date: chosenBulkDate,
        dateCustom: Boolean(bulkDateTouched || chosenBulkDate !== todayISO()),
        memoryTag: (form.memoryTag?.value || "").trim(),
        isLegacy: bulkIsLegacy,
        image: sharedImg,
        note: form.note.value.trim(),
      });
      saveState();
      renderBooks();
      renderNews();
      renderSpending();
      openSectionDetail(seriesId, sectionId);
      showToast(`Đã thêm ${count} tập vào "${sec.name}".`, { undoable: true });
    });
  });
}
// Gắn nhiều ảnh cùng lúc vào các tập trong Mục theo thứ tự (giữ 100% chất lượng ảnh gốc)
function openBatchAttachImagesModal(seriesId, sectionId) {
  const s = state.series.find((x) => x.id === seriesId);
  const sec = s ? (s.sections || []).find((x) => x.id === sectionId) : null;
  if (!s || !sec) return;

  const sortedVols = [...(sec.volumes || [])].sort((a, b) => (Number(a.number) || 0) - (Number(b.number) || 0));
  const noImgVols = sortedVols.filter((v) => !v.image);
  const firstNum = sortedVols.length ? sortedVols[0].number : 1;

  let pickedItems = []; // [{ file, url }]
  let isBusy = false;
  let isClosed = false;
  let dragFromIdx = -1;

  const revokeAllUrls = () => {
    pickedItems.forEach((it) => {
      try { URL.revokeObjectURL(it.url); } catch {}
    });
    pickedItems = [];
  };

  const html = `
    <div class="form-grid" id="baiModalRoot">
      <div class="small-muted">
        Kéo thả ảnh từ máy vào khung bên dưới hoặc chọn nhiều ảnh → gắn lần lượt đúng theo thứ tự bạn kéo vào mục <strong>${esc(sec.name)}</strong> (nét căng · siêu nhẹ).
      </div>

      <div class="field">
        <label>Cách gắn ảnh</label>
        <select id="baiModeSel">
          <option value="missing" ${noImgVols.length ? "selected" : ""}>Gắn vào các tập CHƯA CÓ ẢNH (${noImgVols.length} tập trống)</option>
          <option value="fromNum" ${!noImgVols.length ? "selected" : ""}>Gắn từ tập số X trở đi (ghi đè ảnh cũ nếu có)</option>
        </select>
      </div>

      <div id="baiFromWrap" class="form-grid" style="${noImgVols.length ? "display:none;" : ""} gap:8px;">
        <div class="field">
          <label>Bắt đầu từ tập số</label>
          <input id="baiStartNumIn" type="number" min="0" value="${esc(firstNum)}" />
        </div>
      </div>

      <label class="check-inline">
        <input type="checkbox" id="baiAutoCreateChk" checked />
        <span>Tự tạo thêm tập mới nếu số ảnh chọn nhiều hơn số tập hiện có</span>
      </label>

      <div class="bai-dropzone" id="baiDropzone">
        <div style="font-weight:600; color:var(--ink); margin-bottom:2px;">Kéo & thả ảnh vào đây</div>
        <div style="font-size:11px;">Thả từng ảnh theo đúng thứ tự tập, hoặc thả nhiều ảnh rồi kéo đổi vị trí bên dưới</div>
      </div>

      <input type="file" id="baiFileInput" accept="image/*" multiple style="display:none;" />
      <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
        <button type="button" class="btn btn-sm" id="baiBatchCropBtn" style="display:none;" title="Cắt mẫu 1 ảnh rồi tự áp dụng khung cắt đó cho toàn bộ danh sách">Cắt 1 loạt</button>
        <button type="button" class="btn btn-sm" id="baiReverseBtn" style="display:none;">Đảo ngược thứ tự</button>
        <button type="button" class="btn btn-sm btn-danger" id="baiClearAllBtn" style="display:none;">Xoá hết</button>
      </div>

      <div class="boxset-hint mono" id="baiSummaryBox">Chưa chọn ảnh nào.</div>
      <div class="bai-grid" id="baiPreviewGrid" style="display:none;"></div>

      <div class="modal-actions" style="justify-content:space-between;">
        <button type="button" class="btn btn-sm" id="baiBackBtn">Quay lại</button>
        <button type="button" class="btn btn-sm btn-primary" id="baiApplyBtn" disabled>Gắn ảnh vào tập</button>
      </div>
    </div>`;

  openModal(
    `${s.title} / ${sec.name} — Gắn nhiều ảnh`,
    html,
    (body) => {
      const rootEl = body.querySelector("#baiModalRoot");
      const dropzone = body.querySelector("#baiDropzone");
      const modeSel = body.querySelector("#baiModeSel");
      const fromWrap = body.querySelector("#baiFromWrap");
      const startNumIn = body.querySelector("#baiStartNumIn");
      const autoCreateChk = body.querySelector("#baiAutoCreateChk");
      const fileIn = body.querySelector("#baiFileInput");
      const batchCropBtn = body.querySelector("#baiBatchCropBtn");
      const revBtn = body.querySelector("#baiReverseBtn");
      const clearBtn = body.querySelector("#baiClearAllBtn");
      const summaryBox = body.querySelector("#baiSummaryBox");
      const gridEl = body.querySelector("#baiPreviewGrid");
      const applyBtn = body.querySelector("#baiApplyBtn");

      const appendFiles = (fileList) => {
        if (isBusy) return;
        const files = [...(fileList || [])].filter((f) => f && (!f.type || f.type.startsWith("image/")));
        if (!files.length) return;
        files.forEach((f) => {
          pickedItems.push({ file: f, url: URL.createObjectURL(f) });
        });
        SFX.pop();
        renderPreview();
      };

      const computePlan = () => {
        const mode = modeSel.value;
        const autoCreate = autoCreateChk.checked;
        const targets = [];

        if (mode === "missing") {
          noImgVols.forEach((v) => targets.push({ existingVol: v, number: v.number, isNew: false }));
          if (autoCreate && pickedItems.length > targets.length) {
            let nextN = sortedVols.reduce((m, x) => Math.max(m, Math.floor(Number(x.number) || 0)), 0) + 1;
            while (targets.length < pickedItems.length) {
              targets.push({ existingVol: null, number: nextN++, isNew: true });
            }
          }
        } else {
          const rawStartN = Number(startNumIn.value);
      const startN = Number.isFinite(rawStartN) ? Math.max(0, Math.round(rawStartN)) : 1;
          const byNum = new Map();
          sortedVols.forEach((v) => byNum.set(Number(v.number), v));
          for (let i = 0; i < pickedItems.length; i++) {
            const n = startN + i;
            const ex = byNum.get(n) || null;
            if (ex) targets.push({ existingVol: ex, number: n, isNew: false });
            else if (autoCreate) targets.push({ existingVol: null, number: n, isNew: true });
          }
        }
        return targets;
      };

      const renderPreview = () => {
        fromWrap.style.display = modeSel.value === "fromNum" ? "grid" : "none";
        const has = pickedItems.length > 0;
        batchCropBtn.style.display = has && !isBusy ? "" : "none";
        revBtn.style.display = pickedItems.length > 1 && !isBusy ? "" : "none";
        clearBtn.style.display = has && !isBusy ? "" : "none";
        applyBtn.disabled = !has || isBusy;

        if (!has) {
          summaryBox.textContent = "Chưa có ảnh nào. Kéo thả hoặc chạm vào khung trên để chọn ảnh.";
          gridEl.style.display = "none";
          gridEl.innerHTML = "";
          return;
        }

        const plan = computePlan();
        const assignCount = Math.min(pickedItems.length, plan.length);
        const newCount = plan.slice(0, assignCount).filter((x) => x.isNew).length;
        const skipCount = Math.max(0, pickedItems.length - assignCount);

        summaryBox.textContent =
          `Đã chọn ${pickedItems.length} ảnh → Sẽ gắn ${assignCount} tập` +
          (newCount ? ` (tạo mới ${newCount} tập)` : "") +
          (skipCount ? ` · Bỏ qua ${skipCount} ảnh dư` : "") +
          (pickedItems.length > 1 ? " · Bấm ‹ › (hoặc kéo) để đổi thứ tự" : "");

        gridEl.style.display = "grid";
        gridEl.innerHTML = pickedItems
          .map((it, idx) => {
            const tgt = plan[idx];
            const lbl = tgt ? (tgt.isNew ? `+T.${tgt.number}` : `T.${tgt.number}`) : "Dư";
            const srcShow = it.croppedDataUrl || it.url;
            const showArrows = !isBusy && pickedItems.length > 1;
            return `
              <div class="bai-item" draggable="${!isBusy ? "true" : "false"}" data-bai-idx="${idx}" title="Kéo hoặc bấm ‹ › để đổi vị trí">
                <div class="bai-thumb-wrap">
                  <img class="bai-thumb" src="${esc(srcShow)}" alt="" draggable="false" />
                  ${!isBusy ? `<button type="button" class="bai-crop-btn ${it.croppedDataUrl ? "is-cropped" : ""}" data-bai-crop="${idx}" title="Cắt ảnh này">${it.croppedDataUrl ? "Đã cắt" : "Cắt"}</button>` : ""}
                  ${!isBusy ? `<button type="button" class="bai-rm" data-bai-rm="${idx}" title="Bỏ ảnh này">×</button>` : ""}
                </div>
                <div class="bai-tag-row">
                  ${showArrows ? `<button type="button" class="bai-move-btn" data-bai-move="${idx}:-1" ${idx === 0 ? "disabled" : ""} aria-label="Đẩy sang trái">‹</button>` : ""}
                  <div class="bai-tag mono" style="${tgt ? (tgt.isNew ? "color:var(--accent);" : "") : "opacity:0.45;"}">${esc(lbl)}</div>
                  ${showArrows ? `<button type="button" class="bai-move-btn" data-bai-move="${idx}:1" ${idx === pickedItems.length - 1 ? "disabled" : ""} aria-label="Đẩy sang phải">›</button>` : ""}
                </div>
              </div>`;
          })
          .join("");

        gridEl.querySelectorAll("[data-bai-crop]").forEach((btn) => {
          btn.addEventListener("click", async (e) => {
            e.stopPropagation();
            if (isBusy) return;
            const idx = Number(btn.dataset.baiCrop);
            const it = pickedItems[idx];
            if (!it || !it.file) return;
            const tgt = plan[idx];
            const cropped = await openImageCropper(it.file, {
              ratio: 2 / 3,
              maxW: 760,
              maxH: 1140,
              quality: 0.85,
              title: tgt ? `Cắt ảnh Tập ${tgt.number}` : `Cắt ảnh #${idx + 1}`,
            });
            if (cropped) {
              it.croppedDataUrl = cropped;
              SFX.pop();
              renderPreview();
            }
          });
        });

        gridEl.querySelectorAll("[data-bai-move]").forEach((btn) => {
          btn.addEventListener("click", (e) => {
            e.stopPropagation();
            if (isBusy) return;
            const [idxStr, deltaStr] = btn.dataset.baiMove.split(":");
            const fromI = Number(idxStr);
            const toI = fromI + Number(deltaStr);
            if (toI < 0 || toI >= pickedItems.length) return;
            const tmp = pickedItems[fromI];
            pickedItems[fromI] = pickedItems[toI];
            pickedItems[toI] = tmp;
            SFX.filter();
            renderPreview();
          });
        });

        gridEl.querySelectorAll("[data-bai-rm]").forEach((btn) => {
          btn.addEventListener("click", (e) => {
            e.stopPropagation();
            const idx = Number(btn.dataset.baiRm);
            const removed = pickedItems.splice(idx, 1);
            if (removed[0]) {
              try { URL.revokeObjectURL(removed[0].url); } catch {}
            }
            renderPreview();
          });
        });

        // Kéo thả đổi thứ tự các ảnh đã chọn ngay trong lưới preview
        gridEl.querySelectorAll(".bai-item").forEach((card) => {
          card.addEventListener("dragstart", (e) => {
            if (isBusy) return;
            dragFromIdx = Number(card.dataset.baiIdx);
            card.classList.add("is-dragging");
            if (e.dataTransfer) {
              e.dataTransfer.effectAllowed = "move";
              e.dataTransfer.setData("text/plain", String(dragFromIdx));
            }
          });
          card.addEventListener("dragend", () => {
            dragFromIdx = -1;
            gridEl.querySelectorAll(".bai-item").forEach((el) => {
              el.classList.remove("is-dragging", "is-drag-target");
            });
          });
          card.addEventListener("dragover", (e) => {
            if (dragFromIdx === -1) return;
            e.preventDefault();
            e.stopPropagation();
            if (e.dataTransfer) e.dataTransfer.dropEffect = "move";
            const toIdx = Number(card.dataset.baiIdx);
            if (toIdx !== dragFromIdx) card.classList.add("is-drag-target");
          });
          card.addEventListener("dragleave", () => {
            card.classList.remove("is-drag-target");
          });
          card.addEventListener("drop", (e) => {
            if (dragFromIdx === -1) return;
            e.preventDefault();
            e.stopPropagation();
            const toIdx = Number(card.dataset.baiIdx);
            card.classList.remove("is-drag-target");
            if (toIdx !== dragFromIdx && dragFromIdx >= 0 && toIdx >= 0) {
              const [moved] = pickedItems.splice(dragFromIdx, 1);
              pickedItems.splice(toIdx, 0, moved);
              SFX.filter();
              dragFromIdx = -1;
              renderPreview();
            }
          });
        });
      };

      // Kéo thả file ảnh từ máy tính vào khung dropzone hoặc bất kỳ đâu trong modal
      let dragDepth = 0;
      const isFileDrag = (e) => {
        if (dragFromIdx !== -1) return false;
        const types = e.dataTransfer?.types;
        return Boolean(types && [...types].includes("Files"));
      };

      dropzone.addEventListener("click", () => {
        if (!isBusy) fileIn.click();
      });

      rootEl.addEventListener("dragenter", (e) => {
        if (!isFileDrag(e)) return;
        e.preventDefault();
        dragDepth++;
        dropzone.classList.add("is-dragover");
      });
      rootEl.addEventListener("dragover", (e) => {
        if (!isFileDrag(e)) return;
        e.preventDefault();
        if (e.dataTransfer) e.dataTransfer.dropEffect = "copy";
        dropzone.classList.add("is-dragover");
      });
      rootEl.addEventListener("dragleave", (e) => {
        if (!isFileDrag(e)) return;
        dragDepth = Math.max(0, dragDepth - 1);
        if (dragDepth === 0) dropzone.classList.remove("is-dragover");
      });
      rootEl.addEventListener("drop", (e) => {
        if (!isFileDrag(e)) return;
        e.preventDefault();
        dragDepth = 0;
        dropzone.classList.remove("is-dragover");
        if (e.dataTransfer?.files?.length) {
          appendFiles(e.dataTransfer.files);
        }
      });

      modeSel.addEventListener("change", renderPreview);
      startNumIn.addEventListener("input", renderPreview);
      autoCreateChk.addEventListener("change", renderPreview);

      fileIn.addEventListener("change", (e) => {
        const files = [...(e.target.files || [])];
        e.target.value = "";
        appendFiles(files);
      });

      batchCropBtn.addEventListener("click", async () => {
        if (isBusy || !pickedItems.length) return;
        const res = await openImageCropper(pickedItems[0].file, {
          ratio: 2 / 3,
          maxW: 760,
          maxH: 1140,
          quality: 0.85,
          returnMeta: true,
          title: `Cắt mẫu áp dụng cho cả ${pickedItems.length} ảnh`,
        });
        if (!res || !res.dataUrl) return;
        if (!res.cropMeta) {
          // Người dùng bấm "Dùng ảnh gốc" -> bỏ cắt toàn bộ
          pickedItems.forEach((it) => { it.croppedDataUrl = ""; });
          renderPreview();
          showToast("Đã đặt lại dùng ảnh gốc cho toàn bộ.");
          return;
        }
        isBusy = true;
        applyBtn.disabled = true;
        batchCropBtn.disabled = true;
        pickedItems[0].croppedDataUrl = res.dataUrl;
        for (let i = 1; i < pickedItems.length; i++) {
          if (isClosed) break;
          if (summaryBox.isConnected) summaryBox.textContent = `Đang cắt hàng loạt ${i + 1}/${pickedItems.length}...`;
          const cutUrl = await applyCropParamsToFile(pickedItems[i].file, res.cropMeta);
          if (isClosed) break;
          if (cutUrl) pickedItems[i].croppedDataUrl = cutUrl;
        }
        isBusy = false;
        if (isClosed) {
          revokeAllUrls();
          return;
        }
        batchCropBtn.disabled = false;
        SFX.success();
        renderPreview();
        showToast(`Đã cắt đồng loạt xong ${pickedItems.length} ảnh!`);
      });

      revBtn.addEventListener("click", () => {
        pickedItems.reverse();
        SFX.filter();
        renderPreview();
      });

      setModalDirtyGuard(() =>
        pickedItems.length ? `Đóng bảng sẽ bỏ ${pickedItems.length} ảnh đã chọn. Tiếp tục?` : ""
      );

      clearBtn.addEventListener("click", async () => {
        if (pickedItems.length && !(await appConfirm(`Xoá hết ${pickedItems.length} ảnh khỏi danh sách?`, { danger: true }))) return;
        revokeAllUrls();
        renderPreview();
      });

      body.querySelector("#baiBackBtn").addEventListener("click", async () => {
        if (pickedItems.length && !(await appConfirm(`Quay lại sẽ bỏ ${pickedItems.length} ảnh vừa chọn. Tiếp tục?`, { title: "Bỏ ảnh đã chọn?", danger: true }))) return;
        openSectionDetail(seriesId, sectionId);
      });

      applyBtn.addEventListener("click", async () => {
        if (isBusy || isClosed || !pickedItems.length) return;
        const plan = computePlan();
        const count = Math.min(pickedItems.length, plan.length);
        if (!count) {
          SFX.error();
          showToast("Không có tập nào khớp để gắn (hãy bật 'Tự tạo thêm tập mới' hoặc đổi chế độ).");
          return;
        }
        isBusy = true;
        applyBtn.disabled = true;
        const workItems = pickedItems.slice(0, count);
        pushUndo(`gắn ${count} ảnh vào "${sec.name}"`);

        const lastVol = sortedVols[sortedVols.length - 1];
        const last = { ...DEFAULT_STATE.lastEntry, ...(state.lastEntry || {}) };
        const defCp = lastVol ? Number(lastVol.coverPrice) || 0 : Number(last.coverPrice) || 35000;
        const defPp = lastVol
          ? Number(lastVol.paidPrice) || 0
          : Math.round(defCp * (1 - (Number(last.discount) || 0) / 100));

        sec.volumes = sec.volumes || [];
        let okCount = 0;

        for (let i = 0; i < count; i++) {
          if (isClosed) break;
          if (applyBtn.isConnected) applyBtn.textContent = `Đang nạp ${i + 1}/${count}...`;
          try {
            const item = workItems[i];
            const dataUrl = item.croppedDataUrl || (await compressImageFile(item.file, 760, 1140, 0.85));
            if (isClosed) break;
            const tgt = plan[i];
            if (tgt.existingVol) {
              tgt.existingVol.image = dataUrl;
            } else {
              sec.volumes.push({
                id: uid(),
                number: tgt.number,
                title: "",
                coverPrice: defCp,
                paidPrice: defPp,
                date: todayISO(),
                dateCustom: false,
                memoryTag: "",
                isLegacy: false,
                isRead: false,
                readDate: "",
                image: dataUrl,
                note: "",
                groupId: "",
                groupLabel: "",
              });
            }
            if (!s.cover && i === 0) s.cover = dataUrl;
            okCount++;
          } catch {}
        }

        isBusy = false;
        if (okCount > 0) {
          saveState();
          renderBooks();
          renderNews();
          renderSpending();
        }
        if (isClosed) {
          revokeAllUrls();
          return;
        }
        openSectionDetail(seriesId, sectionId);
        SFX.success();
        spawnCelebration(undefined, undefined, 18);
        showToast(`Đã gắn ${okCount} ảnh (nét căng · siêu nhẹ) vào "${sec.name}"!`, { undoable: true });
      });

      renderPreview();
    },
    () => {
      isClosed = true;
      if (!isBusy) revokeAllUrls();
    }
  );
}
// Lightbox xem ảnh to chung cho Tập & Quà
function openFormImgOverlay(imgSrc) {
  if (!imgSrc) return;
  const ov = document.createElement("div");
  ov.className = "form-img-overlay";
  ov.style.cssText = "position:fixed;inset:0;z-index:85;background:rgba(12,11,10,0.88);display:flex;align-items:center;justify-content:center;padding:16px;cursor:zoom-out;";
  ov.innerHTML = `<img src="${esc(imgSrc)}" style="max-width:100%;max-height:85dvh;object-fit:contain;border-radius:4px;box-shadow:0 12px 32px rgba(0,0,0,0.5);" />`;
  ov.addEventListener("click", () => { SFX.close(); ov.remove(); });
  SFX.openBook();
  document.body.appendChild(ov);
}
function openImageLightbox(imgSrc, caption, onBack = null, opts = null) {
  const canEdit = Boolean(opts && typeof opts.onReplace === "function");
  const editLabel = (opts && opts.editLabel) || "Sửa ảnh bìa";
  const cropRatio = opts && opts.ratio !== undefined ? opts.ratio : 2 / 3;
  const cropTitle = (opts && opts.cropTitle) || `Cắt ảnh — ${caption}`;

  const html = `
    <div class="img-zoom-wrap">
      <img id="lbZoomImg" src="${esc(imgSrc)}" alt="${esc(caption)}" />
      <div style="font-weight:600; font-size:13.5px;">${esc(caption)}</div>
      ${canEdit ? `<input type="file" id="lbPhotoInput" accept="image/*" style="display:none;" />` : ""}
      <div class="modal-actions" style="justify-content:${canEdit ? "space-between" : "flex-end"};">
        ${canEdit ? `<button type="button" class="btn btn-sm" id="lbEditImgBtn">${esc(editLabel)}</button>` : ""}
        <button type="button" class="btn btn-sm btn-primary" id="lbDoneBtn">${onBack ? "Quay lại" : "Đóng"}</button>
      </div>
    </div>`;
  openModal("Xem ảnh", html, (body) => {
    body.querySelector("#lbDoneBtn").addEventListener("click", () => {
      if (typeof onBack === "function") onBack();
      else closeModal();
    });
    if (canEdit) {
      const fileIn = body.querySelector("#lbPhotoInput");
      body.querySelector("#lbEditImgBtn").addEventListener("click", () => fileIn.click());
      fileIn.addEventListener("change", async (e) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (!file) return;
        const cropped = await openImageCropper(file, {
          ratio: cropRatio,
          maxW: 760,
          maxH: 1140,
          quality: 0.85,
          title: cropTitle,
        });
        if (!cropped) return;
        const nextSrc = await opts.onReplace(cropped);
        const imgEl = body.querySelector("#lbZoomImg");
        if (imgEl && imgEl.isConnected) {
          imgEl.src = nextSrc || cropped;
        }
      });
    }
  });
}
// ============================
// BẢNG "ĐI NHÀ SÁCH" — CHECK NHANH 3 GIÂY (ĐANG THEO · TẬP MỚI NHẤT · TẬP THIẾU)
// ============================
function collectBookstoreCheckItems() {
  const out = [];
  (state.series || []).forEach((s) => {
    const secs = s.sections || [];
    const allVols = getAllSeriesVolumes(s);
    const normalSecs = secs.filter((sec) => !isSpecialSection(sec));
    const normalVols = normalSecs.flatMap((sec) => sec.volumes || []);
    const primarySec = normalSecs[0] || secs[0] || null;

    // Tập mới nhất đang có ưu tiên tính trên các mục bản thường (nếu không có thì tính trên toàn bộ)
    const refVols = normalVols.length ? normalVols : allVols;
    let maxVol = null;
    for (let i = 0; i < refVols.length; i++) {
      const n = Number(refVols[i].number);
      if (Number.isFinite(n) && (maxVol === null || n > maxVol)) maxVol = n;
    }

    // Gom toàn bộ tập thiếu trên các mục bản thường
    const missSet = new Set();
    normalSecs.forEach((sec) => {
      findMissingVolumes(sec.volumes || []).forEach((n) => missSet.add(n));
    });
    const missing = [...missSet].sort((a, b) => a - b);

    const isFull = isSeriesFull(s);
    const isOngoing = (s.status || "Đang theo") === "Đang theo" && !isFull;
    const nextVol = maxVol !== null ? Math.floor(maxVol) + 1 : 1;

    out.push({
      series: s,
      primarySec,
      isOngoing,
      isFull,
      totalOwned: allVols.length,
      maxVol,
      nextVol,
      missing,
      searchHay: normVN(`${s.title} ${s.aliases || ""} ${s.author || ""} ${s.publisher || ""} ${s.distributor || ""}`),
    });
  });

  out.sort((a, b) => VI_COLLATOR.compare(a.series.title || "", b.series.title || ""));
  return out;
}
function openBookstoreCheckModal(initialTab = "ongoing") {
  let allItems = collectBookstoreCheckItems();
  let ongoingItems = allItems.filter((x) => x.isOngoing);
  let missingItems = allItems.filter((x) => x.missing.length > 0);
  const pinnedDeals = Array.isArray(state.pinned) ? state.pinned : [];
  let activeTab =
    initialTab === "wishlist" && pinnedDeals.length
      ? "wishlist"
      : initialTab === "missing" && missingItems.length
      ? "missing"
      : "ongoing";
  let activePub = "Tất cả";
  let searchQ = "";
  let basketMode = false;
  const basketMap = new Map();
  let basketCk = [0, 10, 15, 20].includes(Number(state.lastEntry?.discount)) ? Number(state.lastEntry.discount) : 15;

  const pinBySeriesId = new Map();
  pinnedDeals.forEach((p) => {
    const sid = p.linkedSeriesId || (typeof findMatchingSeriesByTitle === "function" ? findMatchingSeriesByTitle(p.linkedSeriesTitle || p.title)?.id : "");
    if (sid) {
      if (!pinBySeriesId.has(sid)) pinBySeriesId.set(sid, []);
      pinBySeriesId.get(sid).push(p);
    }
  });

  const html = `
    <div class="form-grid" style="gap:9px;">
      <div class="scope-switch-3" id="bsTabSwitch" style="margin-bottom:0;">
        <button type="button" class="${activeTab === "ongoing" ? "active" : ""}" data-bstab="ongoing">Đang theo <span class="mono" id="bsCntOngoing">(${ongoingItems.length})</span></button>
        <button type="button" class="${activeTab === "missing" ? "active" : ""}" data-bstab="missing">Thiếu tập <span class="mono" id="bsCntMissing">(${missingItems.length})</span></button>
        <button type="button" class="${activeTab === "wishlist" ? "active" : ""}" data-bstab="wishlist">Kèo săn <span class="mono" id="bsCntWish">(${pinnedDeals.length})</span></button>
      </div>

      <div style="display:flex; gap:6px; align-items:center;">
        <div class="search-wrap" style="flex:1; min-width:0;">
          <svg class="search-ico" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><line x1="20" y1="20" x2="16.65" y2="16.65"/></svg>
          <input type="search" class="search-input cov-strip-search" id="bsSearchInput" placeholder="Gõ nhanh tên truyện đang cầm trên tay..." autocomplete="off" />
        </div>
        <button type="button" class="btn btn-sm" id="bsBasketModeBtn" style="height:36px; flex-shrink:0; display:${activeTab === "wishlist" ? "none" : "inline-flex"};">🛒 Chọn nhiều</button>
      </div>

      <div class="chip-row" id="bsPubChips" style="margin-bottom:0;"></div>

      <div class="small-muted mono" id="bsStatusLine" style="display:flex; justify-content:space-between; align-items:center; gap:6px;"></div>

      <div class="bs-list" id="bsListContainer"></div>
      <div class="bookstore-basket-bar" id="bsBasketBar" style="display:none;"></div>
    </div>`;

  openModal("Đi nhà sách — Check 3s", html, (body) => {
    const tabSw = body.querySelector("#bsTabSwitch");
    const searchIn = body.querySelector("#bsSearchInput");
    const basketModeBtn = body.querySelector("#bsBasketModeBtn");
    const pubRow = body.querySelector("#bsPubChips");
    const statusLine = body.querySelector("#bsStatusLine");
    const listEl = body.querySelector("#bsListContainer");
    const basketBar = body.querySelector("#bsBasketBar");

    const refreshItemPools = () => {
      allItems = collectBookstoreCheckItems();
      ongoingItems = allItems.filter((x) => x.isOngoing);
      missingItems = allItems.filter((x) => x.missing.length > 0);
      const co = body.querySelector("#bsCntOngoing");
      const cm = body.querySelector("#bsCntMissing");
      const cw = body.querySelector("#bsCntWish");
      if (co) co.textContent = `(${ongoingItems.length})`;
      if (cm) cm.textContent = `(${missingItems.length})`;
      if (cw) cw.textContent = `(${(state.pinned || []).length})`;
    };

    const getBaseList = () => (activeTab === "missing" ? missingItems : ongoingItems);

    const renderPubChips = () => {
      const pubCounts = new Map();
      if (activeTab === "wishlist") {
        (state.pinned || []).forEach((p) => {
          const pub = findCanonicalPublisher(p.publisher || "Khác");
          pubCounts.set(pub, (pubCounts.get(pub) || 0) + 1);
        });
      } else {
        getBaseList().forEach((it) => {
          const p = findCanonicalPublisher(it.series.publisher);
          pubCounts.set(p, (pubCounts.get(p) || 0) + 1);
        });
      }
      const pubs = [...pubCounts.entries()].sort((a, b) => b[1] - a[1] || VI_COLLATOR.compare(a[0], b[0]));
      if (activePub !== "Tất cả" && !pubCounts.has(activePub)) activePub = "Tất cả";
      if (pubs.length <= 1) {
        pubRow.style.display = "none";
        return;
      }
      pubRow.style.display = "flex";
      pubRow.innerHTML =
        `<button type="button" class="chip ${activePub === "Tất cả" ? "active" : ""}" data-bspub="Tất cả">Mọi NXB</button>` +
        pubs
          .map(
            ([p, cnt]) =>
              `<button type="button" class="chip ${activePub === p ? "active" : ""}" data-bspub="${esc(p)}">${esc(p)} <span class="mono" style="opacity:0.75;">(${cnt})</span></button>`
          )
          .join("");
    };

    const renderRows = () => {
      const q = normVN(searchQ);
      const qComp = q.replace(/\s+/g, "");

      if (activeTab === "wishlist") {
        const pins = (state.pinned || []).filter((p) => {
          if (activePub !== "Tất cả" && findCanonicalPublisher(p.publisher || "Khác") !== activePub) return false;
          if (q) {
            const hay = normVN(`${p.title} ${p.linkedSeriesTitle || ""} ${p.publisher || ""} ${p.targetVol || ""} ${p.gift || ""}`);
            if (!hay.includes(q) && !(qComp.length >= 2 && hay.replace(/\s+/g, "").includes(qComp))) return false;
          }
          return true;
        });
        const estSum = pins.reduce((a, p) => a + (Number(p.estPrice) || 0), 0);
        statusLine.innerHTML = `<span>${pins.length} kèo đang săn · Dự chi ${fmtMoney(estSum)}</span><span>Chạm Đã mua để nhập tủ</span>`;
        if (!pins.length) {
          listEl.innerHTML = `<div class="empty" style="padding:20px 14px;"><div class="empty-title" style="font-size:13px;">Chưa có kèo săn nào khớp bộ lọc</div><div class="empty-desc" style="margin-bottom:0;">Ghim kèo ở tab Săn kèo để khi đi nhà sách mở lên đối chiếu ngay tại đây!</div></div>`;
          return;
        }
        listEl.innerHTML = pins.map((p) => {
          const covSrc = resolveImg(p.image);
          const volTxt = typeof formatTargetVolList === "function" && typeof getPinTargetVols === "function"
            ? (formatTargetVolList(getPinTargetVols(p)) || p.targetVol || "")
            : (p.targetVol || "");
          return `
            <div class="bs-row" data-bs-wish="${esc(p.id)}">
              <div class="bs-cover" style="${covSrc ? "" : `border-left:3px solid ${pubColorVar(p.publisher)}`}">
                ${covSrc ? `<img src="${esc(covSrc)}" alt="" loading="lazy" />` : `<span class="mono">🎯</span>`}
              </div>
              <div class="bs-main">
                <div class="bs-title">${esc(p.title)}</div>
                <div class="bs-meta">${esc(p.publisher || "Khác")}${volTxt ? ` · Tập ${esc(volTxt)}` : ""}${p.releaseDate ? ` · ${esc(p.releaseDate)}` : ""}</div>
                ${p.gift ? `<div class="bs-ok-line">Quà: ${esc(p.gift)}</div>` : ""}
              </div>
              <div class="bs-right">
                <div class="bs-latest mono">${p.estPrice ? fmtMoney(p.estPrice) : "--"}</div>
                <button type="button" class="btn btn-sm btn-primary bs-quick-btn" data-bs-buywish="${esc(p.id)}">Đã mua →</button>
              </div>
            </div>`;
        }).join("");
        return;
      }

      const base = getBaseList();
      const filtered = base.filter((it) => {
        if (activePub !== "Tất cả" && findCanonicalPublisher(it.series.publisher) !== activePub) return false;
        if (q) {
          const hayComp = it.searchHay.replace(/\s+/g, "");
          if (!it.searchHay.includes(q) && !(qComp.length >= 2 && hayComp.includes(qComp))) return false;
        }
        return true;
      });

      const totalMissInView = filtered.reduce((a, x) => a + x.missing.length, 0);
      statusLine.innerHTML = basketMode
        ? `<span>${filtered.length} bộ${totalMissInView ? ` · ${totalMissInView} tập thiếu` : ""}</span><span>Chạm bộ truyện để thêm vào giỏ</span>`
        : `<span>${filtered.length} bộ${totalMissInView ? ` · ${totalMissInView} tập thiếu` : ""}</span><span>⚡ lưu 1 chạm · +T mở form</span>`;

      if (!filtered.length) {
        listEl.innerHTML = `
          <div class="empty" style="padding:20px 14px;">
            <div class="empty-title" style="font-size:13px;">${
              q || activePub !== "Tất cả"
                ? "Không có bộ nào khớp bộ lọc"
                : activeTab === "missing"
                ? "Không có bộ nào bị thiếu tập ở giữa!"
                : "Chưa có bộ nào ở trạng thái Đang theo"
            }</div>
            <div class="empty-desc" style="margin-bottom:0;">${
              q
                ? "Thử gõ từ khóa ngắn hơn hoặc bỏ dấu."
                : activeTab === "ongoing"
                ? "Các bộ có trạng thái 'Đang theo' (chưa FULL) sẽ tự hiện ở đây để check nhanh khi đi nhà sách."
                : "Tất cả các bộ trong tủ đều liền mạch số tập!"
            }</div>
          </div>`;
        return;
      }

      listEl.innerHTML = filtered
        .map((it) => {
          const s = it.series;
          const covSrc = resolveImg(s.cover);
          const targetAddVol = activeTab === "missing" && it.missing.length ? it.missing[0] : it.nextVol;
          const missTxt = it.missing.length
            ? it.missing.length <= 6
              ? it.missing.join(", ")
              : `${it.missing.slice(0, 5).join(", ")}… (+${it.missing.length - 5})`
            : "";
          const linkedPins = pinBySeriesId.get(s.id) || [];
          const pinNoteHtml = linkedPins.length
            ? `<div class="bs-ok-line" style="color:var(--accent);">🎯 Đang ghim ${linkedPins.length} kèo săn</div>`
            : "";
          const subStatusHtml = it.missing.length
            ? `<div class="bs-missing-line mono">Thiếu: <strong>${esc(missTxt)}</strong></div>`
            : it.maxVol !== null
            ? `<div class="bs-ok-line mono">Đủ mạch đến T.${esc(it.maxVol)} ✓</div>`
            : `<div class="small-muted" style="font-size:11px;">Chưa có tập nào</div>`;
          const maxLabel = it.maxVol !== null ? `T.${it.maxVol}` : "0 tập";
          const pubLine = `${s.publisher || "Khác"}${s.distributor ? ` · ${s.distributor}` : ""} · ${it.totalOwned} tập${
            Number(s.totalVolumes) > 1 ? `/${Math.round(Number(s.totalVolumes))}` : ""
          }`;
          const payload = `${esc(s.id)}::${esc(it.primarySec ? it.primarySec.id : "")}::${esc(targetAddVol)}`;
          const existingVols = it.primarySec ? (it.primarySec.volumes || []) : [];
          const refV = existingVols[existingVols.length - 1];
          const refCp = refV ? (Number(refV.coverPrice) || 0) : (Number(state.lastEntry?.coverPrice) || 35000);
          const isBasketSel = basketMode && basketMap.has(s.id);
          return `
            <div class="bs-row ${isBasketSel ? "is-basket-sel" : ""}" data-bs-open="${esc(s.id)}" data-bs-sec="${esc(it.primarySec ? it.primarySec.id : "")}" data-bs-vol="${esc(targetAddVol)}" data-bs-cp="${refCp}" data-bs-title="${esc(s.title)}">
              ${basketMode ? `<span class="bs-basket-check" aria-hidden="true">✓</span>` : ""}
              <div class="bs-cover" style="${covSrc ? "" : `border-left:3px solid ${pubColorVar(s.publisher)}`}">
                ${
                  covSrc
                    ? `<img src="${esc(covSrc)}" alt="" loading="lazy" decoding="async" />`
                    : `<span class="mono">${esc((s.title || "?").slice(0, 2).toUpperCase())}</span>`
                }
              </div>
              <div class="bs-main">
                <div class="bs-title">${esc(s.title)}</div>
                <div class="bs-meta">${esc(pubLine)}</div>
                ${subStatusHtml}
                ${pinNoteHtml}
              </div>
              <div class="bs-right">
                <div class="bs-latest mono" title="Tập mới nhất đang có">${esc(maxLabel)}</div>
                ${
                  basketMode
                    ? `<span class="tag tag-accent mono">+ T.${esc(targetAddVol)}</span>`
                    : `<div style="display:flex; gap:4px;">
                         ${it.primarySec ? `<button type="button" class="btn btn-sm bs-quick-btn mono" data-bs-fast="${payload}" title="Lưu tức thì Tập ${esc(targetAddVol)} theo giá tập gần nhất">⚡</button>` : ""}
                         <button type="button" class="btn btn-sm btn-primary bs-quick-btn mono" data-bs-add="${payload}" title="Mở form thêm Tập ${esc(targetAddVol)}">+ T.${esc(targetAddVol)}</button>
                       </div>`
                }
              </div>
            </div>`;
        })
        .join("");
    };

    const syncBasketBar = () => {
      if (basketModeBtn) {
        basketModeBtn.style.display = activeTab === "wishlist" ? "none" : "inline-flex";
        basketModeBtn.classList.toggle("btn-primary", basketMode);
        basketModeBtn.textContent = basketMode ? "✕ Xong" : "🛒 Chọn nhiều";
      }
      if (!basketBar) return;
      const showBar = activeTab !== "wishlist" && (basketMode || basketMap.size > 0);
      basketBar.style.display = showBar ? "flex" : "none";
      if (!showBar) return;
      const count = basketMap.size;
      let estTotal = 0;
      basketMap.forEach((item) => {
        estTotal += Math.round((Number(item.coverPrice) || 0) * (1 - basketCk / 100));
      });
      basketBar.innerHTML = `
        <div class="bookstore-basket-top">
          <span class="small-muted mono">Giỏ: <strong>${count} cuốn</strong>${count ? ` · ~${fmtMoney(estTotal)}` : ""}</span>
          <div class="bookstore-basket-ck">
            <span class="small-muted" style="font-size:11px;">CK:</span>
            ${[0, 10, 15, 20]
              .map(
                (pct) =>
                  `<button type="button" class="ck-btn mono ${basketCk === pct ? "active" : ""}" data-bsck="${pct}" style="height:24px; padding:0 7px; font-size:11px;">${pct}%</button>`
              )
              .join("")}
          </div>
        </div>
        <div class="bookstore-basket-foot">
          <button type="button" class="btn btn-sm" id="bsBasketClearBtn" ${count ? "" : "disabled"}>Bỏ chọn</button>
          <button type="button" class="btn btn-sm btn-primary" id="bsBasketCommitBtn" style="flex:1;" ${count ? "" : "disabled"}>✓ Nhập ${count} cuốn vào tủ</button>
        </div>`;
    };

    if (basketModeBtn) {
      basketModeBtn.addEventListener("click", () => {
        basketMode = !basketMode;
        SFX.filter();
        renderRows();
        syncBasketBar();
      });
    }

    if (basketBar) {
      basketBar.addEventListener("click", (e) => {
        const ckBtn = e.target && e.target.closest ? e.target.closest("[data-bsck]") : null;
        if (ckBtn) {
          basketCk = Number(ckBtn.dataset.bsck) || 0;
          SFX.filter();
          syncBasketBar();
          return;
        }
        const clearBtn = e.target && e.target.closest ? e.target.closest("#bsBasketClearBtn") : null;
        if (clearBtn) {
          basketMap.clear();
          SFX.undo();
          renderRows();
          syncBasketBar();
          return;
        }
        const commitBtn = e.target && e.target.closest ? e.target.closest("#bsBasketCommitBtn") : null;
        if (commitBtn && basketMap.size > 0) {
          pushUndo(`nhập nhanh ${basketMap.size} cuốn tại nhà sách`);
          let addedCount = 0;
          let lastSeriesId = null;
          const dNow = todayISO();
          basketMap.forEach((item) => {
            const sObj = state.series.find((x) => x.id === item.seriesId);
            if (!sObj) return;
            sObj.sections = sObj.sections || [];
            let secObj = item.secId ? sObj.sections.find((x) => x.id === item.secId) : sObj.sections[0];
            if (!secObj) {
              secObj = { id: uid(), name: "Bản thường", image: "", note: "", volumes: [] };
              sObj.sections.push(secObj);
            }
            secObj.volumes = secObj.volumes || [];
            const cp = Math.max(0, Number(item.coverPrice) || 0);
            const pp = Math.round(cp * (1 - basketCk / 100));
            secObj.volumes.push({
              id: uid(),
              number: item.nextVol,
              title: "",
              coverPrice: cp,
              paidPrice: pp,
              date: dNow,
              dateCustom: false,
              memoryTag: "Mua tại nhà sách",
              isLegacy: false,
              isRead: false,
              readDate: "",
              image: "",
              note: "",
              groupId: "",
              groupLabel: "",
            });
            lastSeriesId = sObj.id;
            addedCount++;
          });
          basketMap.clear();
          saveState();
          if (addedCount === 1 && lastSeriesId) refreshBooksLight(lastSeriesId);
          else renderBooks({ skipAnim: true, preserveScroll: true });
          renderNews();
          renderSpending();
          SFX.success();
          if (typeof spawnCelebrationFromEl === "function") spawnCelebrationFromEl(commitBtn, 18);
          refreshItemPools();
          renderRows();
          syncBasketBar();
          showToast(`✓ Đã nhập ${addedCount} cuốn vào tủ (CK ${basketCk}%)!`, { undoable: true });
        }
      });
    }

    tabSw.addEventListener("click", (e) => {
      const btn = e.target && e.target.closest ? e.target.closest("button[data-bstab]") : null;
      if (!btn || btn.dataset.bstab === activeTab) return;
      activeTab = btn.dataset.bstab;
      tabSw.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b === btn));
      SFX.filter();
      renderPubChips();
      renderRows();
      syncBasketBar();
    });

    pubRow.addEventListener("click", (e) => {
      const chip = e.target && e.target.closest ? e.target.closest("button[data-bspub]") : null;
      if (!chip) return;
      activePub = chip.dataset.bspub;
      pubRow.querySelectorAll(".chip").forEach((c) => c.classList.toggle("active", c === chip));
      SFX.filter();
      renderRows();
    });

    searchIn.addEventListener("input", () => {
      searchQ = searchIn.value || "";
      renderRows();
    });

    listEl.addEventListener("click", (e) => {
      const buyWishBtn = e.target && e.target.closest ? e.target.closest("[data-bs-buywish]") : null;
      if (buyWishBtn) {
        e.stopPropagation();
        const pinObj = (state.pinned || []).find((p) => p.id === buyWishBtn.dataset.bsBuywish);
        if (pinObj && typeof openQuickImportFromNews === "function") {
          SFX.openBook();
          openQuickImportFromNews(pinObj);
        }
        return;
      }
      const fastBtn = e.target && e.target.closest ? e.target.closest("[data-bs-fast]") : null;
      if (fastBtn) {
        e.stopPropagation();
        const [sid, secId, nextStr] = fastBtn.dataset.bsFast.split("::");
        const sObj = state.series.find((x) => x.id === sid);
        const secObj = sObj && (sObj.sections || []).find((x) => x.id === secId);
        const nextN = Number(nextStr);
        if (sObj && secObj && Number.isFinite(nextN)) {
          const existingVols = secObj.volumes || [];
          const refV = existingVols[existingVols.length - 1];
          const cp = refV ? (Number(refV.coverPrice) || 0) : (Number(state.lastEntry?.coverPrice) || 35000);
          const pp = refV ? (Number(refV.paidPrice) || 0) : Math.round(cp * (1 - (Number(state.lastEntry?.discount) || 0) / 100));
          pushUndo(`thêm nhanh Tập ${nextN} (${sObj.title})`);
          secObj.volumes = existingVols;
          secObj.volumes.push({
            id: uid(),
            number: nextN,
            title: "",
            coverPrice: cp,
            paidPrice: pp,
            date: todayISO(),
            dateCustom: false,
            memoryTag: "Mua tại nhà sách",
            isLegacy: false,
            isRead: false,
            readDate: "",
            image: "",
            note: "",
            groupId: "",
            groupLabel: "",
          });
          saveState();
          refreshBooksLight(sObj.id);
          renderNews();
          renderSpending();
          SFX.pop();
          spawnCelebrationFromEl(fastBtn, 10);
          showToast(`⚡ Đã thêm nhanh Tập ${nextN} (${sObj.title}) · ${fmtMoney(pp)}!`, { undoable: true });
          refreshItemPools();
          renderRows();
        }
        return;
      }
      const addBtn = e.target && e.target.closest ? e.target.closest("[data-bs-add]") : null;
      if (addBtn) {
        e.stopPropagation();
        const [sid, secId, nextStr] = addBtn.dataset.bsAdd.split("::");
        SFX.openBook();
        if (secId) {
          const nextN = Number(nextStr);
          openVolumeForm(sid, secId, null, Number.isFinite(nextN) ? nextN : 1);
        } else openSeriesDetail(sid);
        return;
      }
      const wishRow = e.target && e.target.closest ? e.target.closest("[data-bs-wish]") : null;
      if (wishRow) {
        const pinObj = (state.pinned || []).find((p) => p.id === wishRow.dataset.bsWish);
        if (pinObj && typeof openQuickImportFromNews === "function") {
          SFX.openBook();
          openQuickImportFromNews(pinObj);
        }
        return;
      }
      const row = e.target && e.target.closest ? e.target.closest("[data-bs-open]") : null;
      if (row) {
        if (basketMode && activeTab !== "wishlist") {
          const sid = row.dataset.bsOpen;
          if (!sid) return;
          if (basketMap.has(sid)) {
            basketMap.delete(sid);
          } else {
            basketMap.set(sid, {
              seriesId: sid,
              secId: row.dataset.bsSec || "",
              nextVol: Number(row.dataset.bsVol) || 1,
              coverPrice: Number(row.dataset.bsCp) || 35000,
              title: row.dataset.bsTitle || "",
            });
          }
          SFX.filter();
          row.classList.toggle("is-basket-sel", basketMap.has(sid));
          syncBasketBar();
          return;
        }
        SFX.openBook();
        openSeriesDetail(row.dataset.bsOpen);
      }
    });

    renderPubChips();
    renderRows();
    syncBasketBar();
  });
}
