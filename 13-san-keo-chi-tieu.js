/* =====================================================================
   FILE: 13-san-keo-chi-tieu.js
   NỘI DUNG: Tab Săn kèo & Tab Chi tiêu
   (Tách từ tabs-extra.js — thứ tự nạp trong index.html quan trọng, đừng đảo)
   ===================================================================== */
"use strict";

/* ===== news.js (Tab 3: Săn kèo / Wishlist & Lấp lỗ) ===== */

function countdownText(dateStr) {
  if (!dateStr) return "";
  const target = new Date(dateStr + "T00:00:00");
  if (isNaN(target.getTime())) return dateStr;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const diff = Math.round((target - now) / 86400000);
  if (diff > 0) return `${dateStr} (còn ${diff} ngày)`;
  if (diff === 0) return `${dateStr} (hôm nay)`;
  return dateStr;
}
function collectAllMissingGaps() {
  const gaps = [];
  (state.series || []).forEach((s) => {
    (s.sections || []).forEach((sec) => {
      // Chỉ đề xuất lấp lỗ cho bản thường (bỏ qua Limited / Đặc biệt / Boxset / Artbook)
      if (isSpecialSection(sec)) return;
      const missing = findMissingVolumes(sec.volumes || []);
      if (missing.length) {
        const lastVol = (sec.volumes || [])[(sec.volumes || []).length - 1];
        const estUnit = lastVol ? Number(lastVol.paidPrice) || 30000 : 30000;
        gaps.push({
          seriesId: s.id,
          sectionId: sec.id,
          title: s.title,
          sectionName: sec.name,
          publisher: s.publisher || "Khác",
          cover: resolveImg(s.cover),
          missing,
          estTotal: estUnit * missing.length,
        });
      }
    });
  });
  return gaps;
}
function renderNews() {
  const container = document.getElementById("newsContainer");
  const kpiEl = document.getElementById("wishlistSummaryKpis");
  if (!container) return;

  const q = normVN(filters.wishlistSearch || "");
  const scope = filters.newsScope || "all";
  const allGaps = collectAllMissingGaps();
  const totalMissingVols = allGaps.reduce((a, g) => a + g.missing.length, 0);
  const allWishlist = state.pinned || [];
  const totalEstWish = allWishlist.reduce((a, p) => a + (Number(p.estPrice) || 0), 0);

  if (kpiEl) {
    kpiEl.innerHTML = `
      <div class="gift-kpi">
        <div class="gift-kpi-label">Tập còn thiếu</div>
        <div class="gift-kpi-val mono">${totalMissingVols}</div>
        <div class="small-muted" style="font-size:10.5px;">${allGaps.length} mục còn thiếu</div>
      </div>
      <div class="gift-kpi">
        <div class="gift-kpi-label">Kèo Wishlist</div>
        <div class="gift-kpi-val mono">${allWishlist.length}</div>
        <div class="small-muted" style="font-size:10.5px;">Đang chờ săn</div>
      </div>
      <div class="gift-kpi">
        <div class="gift-kpi-label">Dự chi săn</div>
        <div class="gift-kpi-val mono">${fmtMoney(totalEstWish)}</div>
        <div class="small-muted" style="font-size:10.5px;">Theo Wishlist</div>
      </div>`;
  }

  const cAll = document.getElementById("scopeAllCount");
  const cMis = document.getElementById("scopeMissingCount");
  const cWis = document.getElementById("scopeWishlistCount");
  if (cAll) cAll.textContent = `(${totalMissingVols + allWishlist.length})`;
  if (cMis) cMis.textContent = `(${totalMissingVols})`;
  if (cWis) cWis.textContent = `(${allWishlist.length})`;

  const dot = document.getElementById("newsDot");
  if (dot) dot.classList.toggle("show", totalMissingVols > 0 || allWishlist.length > 0);

  const matchPub = (pub) => matchPublisherFilter(pub, filters.newsPub);

  const filteredGaps = allGaps.filter((g) => {
    if (!matchPub(g.publisher)) return false;
    if (q && !normVN(`${g.title} ${g.sectionName} ${g.publisher}`).includes(q)) return false;
    return true;
  });

  let filteredWish = allWishlist.filter((p) => {
    if (!matchPub(p.publisher || "Khác")) return false;
    if (q && !normVN(`${p.title} ${p.publisher} ${p.gift || ""} ${p.note || ""}`).includes(q)) return false;
    return true;
  });

  if (filters.newsSort === "date") {
    filteredWish = [...filteredWish].sort((a, b) => {
      const da = a.releaseDate || "9999-99-99";
      const db = b.releaseDate || "9999-99-99";
      return da.localeCompare(db);
    });
  } else if (filters.newsSort === "price") {
    filteredWish = [...filteredWish].sort((a, b) => (Number(b.estPrice) || 0) - (Number(a.estPrice) || 0));
  } else if (filters.newsSort === "name") {
    filteredWish = [...filteredWish].sort((a, b) => VI_COLLATOR.compare(a.title || "", b.title || ""));
  }

  let htmlParts = [];

  // PHẦN 1: LẤP LỖ TẬP THIẾU
  if (scope === "all" || scope === "missing") {
    if (filteredGaps.length) {
      htmlParts.push(`
        <div style="margin-bottom:14px;">
          <div class="panel-title" style="margin-bottom:8px;">Tập còn thiếu trong tủ (${filteredGaps.reduce((a, g) => a + g.missing.length, 0)} tập)</div>
          <div class="news-list">
            ${filteredGaps
              .map(
                (g, idx) => `
              <article class="news-card fx-card-in" style="--stagger:${idx}; border-left:3px solid var(--amber);">
                <div class="news-head">
                  <span class="tag" style="border-left:2px solid ${pubColorVar(g.publisher)}">${esc(g.publisher)}</span>
                  <span class="tag tag-amber">Thiếu ${g.missing.length} tập</span>
                  <button type="button" class="btn btn-sm" style="margin-left:auto; height:24px; font-size:11px;" data-open-gap-sec="${esc(g.seriesId + "::" + g.sectionId)}">Mở mục →</button>
                </div>
                <div style="font-size:14px; font-weight:600;">${esc(g.title)} <span class="small-muted" style="font-weight:400;">· ${esc(g.sectionName)}</span></div>
                <div class="missing-chips" style="margin-top:8px;">
                  ${g.missing
                    .slice(0, 18)
                    .map((n) => `<button type="button" class="missing-chip mono" data-fill-gap="${esc(g.seriesId + "::" + g.sectionId + "::" + n)}">+ Tập ${n}</button>`)
                    .join("")}
                  ${g.missing.length > 18 ? `<span class="small-muted mono">...+${g.missing.length - 18} tập</span>` : ""}
                </div>
              </article>`
              )
              .join("")}
          </div>
        </div>`);
    } else if (scope === "missing") {
      htmlParts.push(`
        <div class="empty">
          <div class="empty-title">Tủ sách không còn thiếu tập nào!</div>
          <div class="empty-desc">Tất cả các bộ trong tủ đều liền mạch số tập. Quá đỉnh!</div>
        </div>`);
    }
  }

  // PHẦN 2: WISHLIST / KÈO ĐANG SĂN
  if (scope === "all" || scope === "wishlist") {
    if (filteredWish.length) {
      htmlParts.push(`
        <div>
          <div class="panel-title" style="margin-bottom:8px;">Wishlist & Kèo đang săn (${filteredWish.length})</div>
          <div class="news-list">
            ${filteredWish
              .map((it, idx) => {
                const cd = countdownText(it.releaseDate);
                return `
                  <article class="news-card fx-card-in matched" style="--stagger:${idx}">
                    <div class="news-head">
                      <span class="tag" style="border-left:2px solid ${pubColorVar(it.publisher)}">${esc(it.publisher || "Khác")}</span>
                      <span class="tag ${typeTagClass(it.type)}">${typeLabel(it.type)}</span>
                      ${cd ? `<span class="small-muted mono" style="margin-left:auto;">${esc(cd)}</span>` : ""}
                    </div>
                    <div class="news-body">
                      ${
                        resolveImg(it.image)
                          ? `<img class="news-thumb" src="${esc(resolveImg(it.image))}" alt="${esc(it.title)}" data-zoom-wish="${esc(it.id)}" style="cursor:zoom-in; border-radius:4px;" loading="lazy" decoding="async" />`
                          : ""
                      }
                      <div class="news-text">
                        <h3 class="news-title">${esc(it.title)}</h3>
                        ${
                          it.linkedSeriesTitle || it.targetVol
                            ? `<div class="small-muted" style="margin-top:2px;">
                                 ${it.linkedSeriesTitle ? `Bộ: <strong>${esc(it.linkedSeriesTitle)}</strong>` : ""}
                                 ${it.linkedSectionName ? ` · ${esc(it.linkedSectionName)}` : ""}
                                 ${it.targetVol ? ` · Tập ${esc(it.targetVol)}` : ""}
                               </div>`
                            : ""
                        }
                        ${it.estPrice ? `<div class="mono small-muted" style="margin-top:3px;">Dự chi: <strong>${fmtMoney(it.estPrice)}</strong></div>` : ""}
                      </div>
                    </div>
                    ${it.gift ? `<div class="news-gift"><strong>Quà / Ghi chú:</strong> ${esc(it.gift)}</div>` : ""}
                    <div class="news-actions">
                      <button class="btn btn-sm btn-primary" data-import-wish="${esc(it.id)}">Đã mua → Vào tủ</button>
                      <button class="btn btn-sm" data-edit-wish="${esc(it.id)}">Sửa</button>
                      <button class="btn btn-sm btn-danger" data-del-wish="${esc(it.id)}">Xoá</button>
                      ${
                        sanitizeHttpUrl(it.url)
                          ? `<a class="btn btn-sm" href="${esc(sanitizeHttpUrl(it.url))}" target="_blank" rel="noopener noreferrer" style="margin-left:auto;">Link</a>`
                          : ""
                      }
                    </div>
                  </article>`;
              })
              .join("")}
          </div>
        </div>`);
    } else if (scope === "wishlist" || (scope === "all" && !filteredGaps.length)) {
      htmlParts.push(`
        <div class="empty">
          <div class="empty-title">Chưa có kèo săn / Wishlist nào</div>
          <div class="empty-desc">Lưu các bộ sắp ra, boxset giới hạn, kèo tái bản hoặc quà Fes bạn đang nhắm để theo dõi ngày mở bán & dự chi.</div>
          <button class="btn btn-sm btn-primary" id="emptyAddWishBtn">+ Thêm kèo săn đầu tiên</button>
        </div>`);
    }
  }

  container.innerHTML = htmlParts.join("");

  const emptyAddBtn = container.querySelector("#emptyAddWishBtn");
  if (emptyAddBtn) emptyAddBtn.addEventListener("click", () => openManualPinForm());

  container.querySelectorAll("[data-open-gap-sec]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const [sid, secId] = btn.dataset.openGapSec.split("::");
      SFX.openBook();
      openSectionDetail(sid, secId);
    });
  });

  container.querySelectorAll("[data-fill-gap]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const [sid, secId, numStr] = btn.dataset.fillGap.split("::");
      SFX.openBook();
      openVolumeForm(sid, secId, null, Number(numStr));
    });
  });

  container.querySelectorAll("[data-import-wish]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const item = state.pinned.find((x) => x.id === btn.dataset.importWish);
      if (item) {
        if (typeof triggerHunterPounce === "function") triggerHunterPounce();
        openQuickImportFromNews({
          ...item,
          price: item.estPrice || 0,
          series: item.title,
        });
      }
    });
  });

  container.querySelectorAll("[data-zoom-wish]").forEach((imgEl) => {
    imgEl.addEventListener("click", () => {
      const item = state.pinned.find((x) => x.id === imgEl.dataset.zoomWish);
      const src = resolveImg(item?.image);
      if (src) openImageLightbox(src, item.title);
    });
  });

  container.querySelectorAll("[data-edit-wish]").forEach((btn) => {
    btn.addEventListener("click", () => openManualPinForm(btn.dataset.editWish));
  });

  container.querySelectorAll("[data-del-wish]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const item = state.pinned.find((x) => x.id === btn.dataset.delWish);
      if (!item) return;
      if (!(await appConfirm(`Xoá kèo "${item.title}" khỏi Wishlist?`, { danger: true }))) return;
      pushUndo(`xoá kèo "${item.title}"`);
      state.pinned = state.pinned.filter((x) => x.id !== item.id);
      saveState();
      renderNews();
      if (typeof renderMerch === "function") renderMerch();
      renderSpending();
      SFX.del();
      showToast(`Đã xoá "${item.title}".`, { undoable: true });
    });
  });
}
async function openManualPinForm(editId = null) {
  const modalTok = claimModalOpenToken();
  const existing = editId ? state.pinned.find((x) => x.id === editId) : null;
  if (existing?.image) {
    await ensureImgKeysLoaded([existing.image]);
    if (!isModalOpenTokenCurrent(modalTok)) return;
  }
  const allSeries = [...(state.series || [])].sort((a, b) => VI_COLLATOR.compare(a.title || "", b.title || ""));
  const matchedInit = existing?.linkedSeriesId
    ? allSeries.find((s) => s.id === existing.linkedSeriesId)
    : existing?.title
    ? findMatchingSeriesByTitle(existing.title)
    : null;
  const initSeriesId = matchedInit ? matchedInit.id : "__new__";
  let currentPinImg = resolveImg(existing?.image || "");

  const html = `
    <form id="manualPinForm" class="form-grid">
      <div class="field">
        <label>Chọn ảnh bộ truyện có sẵn (hoặc Kèo mới)</label>
        <input type="hidden" name="linkedSeriesId" id="pinSeriesSel" value="${esc(initSeriesId)}" />
        <div class="search-wrap cov-strip-search-wrap">
          <svg class="search-ico" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><line x1="20" y1="20" x2="16.65" y2="16.65"/></svg>
          <input type="search" class="search-input cov-strip-search" id="pinSeriesSearchIn" placeholder="Tìm nhanh tên truyện..." autocomplete="off" />
        </div>
        <div class="pin-cover-strip" id="pinCoverStrip">
          <button type="button" class="pin-cov-item ${initSeriesId === "__new__" ? "active" : ""}" data-pinsid="__new__" data-cov-keep="1">
            <span class="pin-cov-box">+</span>
            <span class="pin-cov-lbl">Kèo mới</span>
          </button>
          ${allSeries
            .map((s) => {
              const cSrc = resolveImg(s.cover);
              const isAct = s.id === initSeriesId;
              const hay = normVN(`${s.title} ${s.aliases || ""} ${s.author || ""} ${s.publisher || ""}`);
              return `
                <button type="button" class="pin-cov-item ${isAct ? "active" : ""}" data-pinsid="${esc(s.id)}" data-cov-hay="${esc(hay)}" title="${esc(s.title)}">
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
      </div>
      <div class="field">
        <label id="pinTitleLabel">Tên bộ / Kèo cần săn *</label>
        <input name="title" id="pinTitleInput" required value="${esc(existing?.title || "")}" placeholder="VD: Naruto Boxset 4-5-6, Dungeon Meshi tập 14 ĐB..." />
      </div>
      <div class="form-row-2">
        <div class="field">
          <label>Nhà xuất bản</label>
          ${renderPublisherSelectFieldHtml({ name: "publisher", id: "pinPubSel", selected: existing?.publisher || matchedInit?.publisher || getSafeDefaultPublisher() })}
        </div>
        <div class="field">
          <label>Loại kèo</label>
          <select name="type" id="pinTypeSel">
            ${[
              ["new", "Truyện / Tập mới"],
              ["reprint", "Tái bản / Boxset"],
              ["gift", "Quà kèm / Bản ĐB"],
              ["fes", "Fes / Sự kiện"],
            ]
              .map(([val, lbl]) => `<option value="${val}" ${(existing?.type || "new") === val ? "selected" : ""}>${lbl}</option>`)
              .join("")}
          </select>
        </div>
      </div>
      <div class="form-row-2" id="pinTargetExtraRow">
        <div class="field" id="pinTargetSecWrap">
          <label>Mục trong bộ (nếu săn tập)</label>
          <select name="linkedSectionName" id="pinSecSel"></select>
        </div>
        <div class="field" id="pinTargetVolWrap">
          <label>Tập cần săn (tuỳ chọn)</label>
          <input name="targetVol" id="pinTargetVolIn" value="${esc(existing?.targetVol || "")}" placeholder="VD: 15 hoặc 15-16" />
        </div>
      </div>
      <div class="form-row-2">
        <div class="field">
          <label>Ngày mở bán / Fes (tuỳ chọn)</label>
          <input name="releaseDate" type="date" value="${esc(existing?.releaseDate || "")}" />
        </div>
        <div class="field">
          <label>Dự chi (VNĐ)</label>
          <input name="estPrice" type="number" min="0" value="${existing?.estPrice ?? 0}" />
        </div>
      </div>
      <div class="field">
        <label id="pinGiftLabel">Quà kèm / Ghi chú</label>
        <input name="gift" id="pinGiftInput" value="${esc(existing?.gift || "")}" placeholder="VD: Kèm tranh Metalize, Standee, săn trên Fahasa 0h..." />
      </div>
      <div class="field">
        <label>Ảnh truyện / quà cần săn (tuỳ chọn)</label>
        <div class="cover-preview-wrap">
          <div class="cover-preview" id="pinImgPreview" style="cursor:${currentPinImg ? "zoom-in" : "default"};">
            ${currentPinImg ? `<img src="${esc(currentPinImg)}" alt="" />` : "Chưa có"}
          </div>
          <div style="flex:1; min-width:0; display:flex; flex-direction:column; gap:6px;">
            <label class="bai-dropzone bai-dropzone-sm">
              <span class="dz-title">Kéo & thả ảnh vào đây</span>
              <span class="dz-sub">Hoặc chạm để chọn ảnh truyện / quà</span>
              <input type="file" id="pinImgInput" accept="image/*" style="display:none;" />
            </label>
            <div style="display:flex; flex-wrap:wrap; gap:6px;">
              <button type="button" class="btn btn-sm btn-danger" id="clearPinImgBtn" style="${currentPinImg ? "" : "display:none;"}">Xoá ảnh</button>
              <button type="button" class="btn btn-sm" id="undoPinImgBtn" style="display:none;">Hoàn tác ảnh</button>
            </div>
          </div>
        </div>
      </div>
      <div class="field">
        <label>Link bài Facebook / TikTok / Shopee (tuỳ chọn)</label>
        <input name="url" type="url" value="${esc(existing?.url || "")}" placeholder="https://..." />
      </div>
      <div class="modal-actions">
        <button type="button" class="btn btn-sm" id="cancelPinBtn">Huỷ</button>
        <button type="submit" class="btn btn-sm btn-primary">${existing ? "Lưu thay đổi" : "Lưu kèo săn"}</button>
      </div>
    </form>`;

  openModal(existing ? "Sửa kèo săn" : "Thêm kèo săn / Wishlist", html, (body) => {
    const serSel = body.querySelector("#pinSeriesSel");
    const covStrip = body.querySelector("#pinCoverStrip");
    const pinSearchIn = body.querySelector("#pinSeriesSearchIn");
    if (typeof wireCoverStripSearch === "function") {
      wireCoverStripSearch(pinSearchIn, covStrip);
    }
    if (covStrip && serSel) {
      covStrip.addEventListener("click", (e) => {
        const itemBtn = e.target.closest("[data-pinsid]");
        if (!itemBtn) return;
        SFX.filter();
        serSel.value = itemBtn.dataset.pinsid;
        covStrip.querySelectorAll(".pin-cov-item").forEach((el) => el.classList.toggle("active", el === itemBtn));
        syncSeriesMeta(true);
      });
    }
    const titleIn = body.querySelector("#pinTitleInput");
    const titleLbl = body.querySelector("#pinTitleLabel");
    const pubSel = body.querySelector("#pinPubSel");
    wirePublisherSelectField(body);
    const typeSel = body.querySelector("#pinTypeSel");
    const secSel = body.querySelector("#pinSecSel");
    const volIn = body.querySelector("#pinTargetVolIn");
    const targetExtraRow = body.querySelector("#pinTargetExtraRow");
    const giftLbl = body.querySelector("#pinGiftLabel");
    const giftIn = body.querySelector("#pinGiftInput");

    const syncSeriesMeta = (fromUserChange = false) => {
      const sid = serSel.value;
      const sObj = sid !== "__new__" ? state.series.find((x) => x.id === sid) : null;
      const isGiftType = typeSel.value === "gift" || typeSel.value === "fes";
      const isFesType = typeSel.value === "fes";
      if (targetExtraRow) targetExtraRow.style.display = isFesType ? "none" : "grid";

      if (sObj) {
        if (fromUserChange) {
          setPublisherSelectValue(pubSel, sObj.publisher || "Khác");
          if (!titleIn.value.trim() || titleIn.dataset.autoFilled === "1") {
            titleIn.value = sObj.title;
            titleIn.dataset.autoFilled = "1";
          }
        }
        titleLbl.textContent = "Tên kèo săn (có thể ghi rõ tập / quà) *";
        const secs = sObj.sections || [];
        const savedSec = existing?.linkedSectionName || "";
        const existingSecNorms = new Set(secs.map((x) => normVN(x.name)));
        const extraOpts = ["Limited", "Boxset", "Bản thường"]
          .filter((name) => !existingSecNorms.has(normVN(name)))
          .map((name) => `<option value="${esc(name)}" ${savedSec === name ? "selected" : ""}>${secs.length ? `+ Mục ${esc(name)}` : esc(name)}</option>`)
          .join("");
        secSel.innerHTML =
          secs
            .map((sec) => `<option value="${esc(sec.name)}" ${sec.name === savedSec ? "selected" : ""}>${esc(sec.name)} (${(sec.volumes || []).length} tập)</option>`)
            .join("") + extraOpts;

        if (fromUserChange && !volIn.value.trim() && !isGiftType) {
          const allV = getAllSeriesVolumes(sObj);
          const maxV = allV.reduce((m, v) => Math.max(m, Math.floor(Number(v.number) || 0)), 0);
          if (maxV > 0) volIn.placeholder = `Gợi ý: Tập ${maxV + 1}`;
        }
      } else {
        if (fromUserChange && titleIn.dataset.autoFilled === "1") {
          titleIn.value = "";
          delete titleIn.dataset.autoFilled;
        }
        volIn.placeholder = "VD: 15 hoặc 15-16";
        titleLbl.textContent = "Tên bộ / Kèo cần săn *";
        secSel.innerHTML = `<option value="Bản thường">Bản thường</option><option value="Limited">Limited</option><option value="Boxset">Boxset</option>`;
      }

      giftLbl.textContent = isGiftType ? "Tên món quà cần săn *" : "Quà kèm / Ghi chú";
      giftIn.required = isGiftType;
      giftIn.placeholder = isGiftType ? "VD: Standee mica, Shikishi, Card bo góc..." : "VD: Kèm tranh Metalize, săn trên Fahasa 0h...";
    };

    titleIn.addEventListener("input", () => {
      delete titleIn.dataset.autoFilled;
    });
    serSel.addEventListener("change", () => syncSeriesMeta(true));
    typeSel.addEventListener("change", () => syncSeriesMeta(false));
    syncSeriesMeta(false);

    const pinImgPrev = body.querySelector("#pinImgPreview");
    const clearPinImgBtn = body.querySelector("#clearPinImgBtn");
    const undoPinImgBtn = body.querySelector("#undoPinImgBtn");
    let clearedPinImgBackup = "";

    const setPinPreview = (url) => {
      currentPinImg = url || "";
      pinImgPrev.innerHTML = currentPinImg ? `<img src="${esc(currentPinImg)}" alt="" />` : "Chưa có";
      pinImgPrev.style.cursor = currentPinImg ? "zoom-in" : "default";
      clearPinImgBtn.style.display = currentPinImg ? "" : "none";
    };

    pinImgPrev.addEventListener("click", () => {
      if (currentPinImg) openFormImgOverlay(currentPinImg);
    });

    clearPinImgBtn.addEventListener("click", () => {
      if (currentPinImg) clearedPinImgBackup = currentPinImg;
      setPinPreview("");
      SFX.del();
      if (undoPinImgBtn && clearedPinImgBackup) undoPinImgBtn.style.display = "";
      showToast("Đã xoá ảnh kèo săn — bấm 'Hoàn tác ảnh' nếu lỡ tay.");
    });

    undoPinImgBtn.addEventListener("click", () => {
      if (!clearedPinImgBackup) return;
      setPinPreview(clearedPinImgBackup);
      clearedPinImgBackup = "";
      undoPinImgBtn.style.display = "none";
      SFX.undo();
      showToast("Đã khôi phục ảnh kèo săn.");
    });

    body.querySelector("#pinImgInput").addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (!file) return;
      const isGiftNow = typeSel.value === "gift" || typeSel.value === "fes";
      const cropped = await openImageCropper(file, {
        ratio: isGiftNow ? 1 : 2 / 3,
        maxW: 760,
        maxH: 1140,
        quality: 0.85,
        title: isGiftNow ? "Cắt ảnh quà cần săn" : "Cắt ảnh truyện cần săn",
      });
      if (cropped) {
        setPinPreview(cropped);
        undoPinImgBtn.style.display = "none";
      }
    });

    body.querySelector("#cancelPinBtn").addEventListener("click", requestCloseModal);
    body.querySelector("#manualPinForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const sid = String(fd.get("linkedSeriesId") || "__new__");
      const sObj = sid !== "__new__" ? state.series.find((x) => x.id === sid) : null;
      const targetVol = String(fd.get("targetVol") || "").trim();
      let title = String(fd.get("title") || "").trim();
      if (!title && sObj) title = sObj.title;
      if (!title) return;

      const rec = {
        id: existing?.id || "man_" + uid(),
        title,
        linkedSeriesId: sObj ? sObj.id : "",
        linkedSeriesTitle: sObj ? sObj.title : "",
        linkedSectionName: String(fd.get("linkedSectionName") || "Bản thường").trim(),
        targetVol,
        publisher: resolvePublisherSelectValue(pubSel, "Khác"),
        type: fd.get("type"),
        releaseDate: fd.get("releaseDate") || "",
        estPrice: Math.max(0, Number(fd.get("estPrice")) || 0),
        gift: String(fd.get("gift") || "").trim(),
        image: currentPinImg,
        url: sanitizeHttpUrl(fd.get("url")),
        manual: true,
      };
      pushUndo(existing ? `sửa kèo "${existing.title}"` : `thêm kèo "${rec.title}"`);
      if (existing) {
        const idx = state.pinned.findIndex((x) => x.id === existing.id);
        state.pinned[idx] = rec;
      } else {
        state.pinned.unshift(rec);
      }
      saveState();
      renderNews();
      if (typeof renderMerch === "function") renderMerch();
      renderSpending();
      closeModal({ silent: true });
      SFX.success();
      showToast(existing ? "Đã cập nhật kèo săn." : `Đã thêm "${rec.title}" vào Wishlist.`);
    });
  });
}
function openQuickImportFromNews(item) {
  const defaultTarget = item.type === "gift" || item.type === "fes" ? "merch" : "book";
  const linkedSeries = item.linkedSeriesId
    ? state.series.find((s) => s.id === item.linkedSeriesId)
    : findMatchingSeriesByTitle(item.linkedSeriesTitle || item.series || item.title);
  const defaultSeriesName = linkedSeries ? linkedSeries.title : (item.linkedSeriesTitle || item.series || item.title);
  const defaultSecName =
    item.linkedSectionName ||
    (item.type === "reprint" ? "Tái bản" : item.type === "gift" ? "Limited" : "Bản thường");

  // Tự tính số tập bắt đầu (nếu có targetVol hoặc nối tiếp tập lớn nhất của bộ cũ)
  let defFrom = 1;
  let defTo = "";
  const tvMatch = String(item.targetVol || "").match(/^(\d+(?:\.\d+)?)(?:\s*[-–~]\s*(\d+(?:\.\d+)?))?$/);
  if (tvMatch) {
    defFrom = Number(tvMatch[1]) || 1;
    if (tvMatch[2]) defTo = tvMatch[2];
  } else if (linkedSeries) {
    const allV = getAllSeriesVolumes(linkedSeries);
    const maxV = allV.reduce((m, v) => Math.max(m, Math.floor(Number(v.number) || 0)), 0);
    if (maxV > 0) defFrom = maxV + 1;
  }

  const allSeriesSorted = [...(state.series || [])].sort((a, b) => VI_COLLATOR.compare(a.title || "", b.title || ""));
  const pinImgPreviewSrc = resolveImg(item.image || "");

  const html = `
    <form id="quickImportForm" class="form-grid">
      ${
        pinImgPreviewSrc
          ? `<div class="concave-subbox" style="display:flex; align-items:center; gap:10px; padding:8px 10px;">
               <img src="${esc(pinImgPreviewSrc)}" alt="" style="width:42px; height:58px; object-fit:cover; border-radius:3px; border:1px solid var(--line-strong); flex-shrink:0;" />
               <label class="check-inline" style="flex:1; margin:0; border:none; padding:0; background:transparent;">
                 <input type="checkbox" name="carryPinImg" checked />
                 <span>Chuyển luôn ảnh kèo săn này vào mục vừa nhập</span>
               </label>
             </div>`
          : ""
      }
      <div class="form-row-2">
        <div class="field">
          <label>Nhập vào kho</label>
          <select name="target" id="qiTarget">
            <option value="book" ${defaultTarget === "book" ? "selected" : ""}>Tủ sách (Thêm tập vào bộ)</option>
            <option value="merch" ${defaultTarget === "merch" ? "selected" : ""}>Quà & Đồ (Thêm quà vào bộ)</option>
          </select>
        </div>
        <div class="field">
          <label>Ngày mua</label>
          <input name="date" type="date" value="${todayISO()}" />
        </div>
      </div>
      <div class="field">
        <label>Chọn ảnh bộ có sẵn hoặc tạo mới</label>
        <input type="hidden" name="existingSeriesId" id="qiSeriesPick" value="${linkedSeries ? esc(linkedSeries.id) : "__custom__"}" />
        <div class="search-wrap cov-strip-search-wrap">
          <svg class="search-ico" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><line x1="20" y1="20" x2="16.65" y2="16.65"/></svg>
          <input type="search" class="search-input cov-strip-search" id="qiSeriesSearchIn" placeholder="Tìm nhanh tên truyện..." autocomplete="off" />
        </div>
        <div class="pin-cover-strip" id="qiCoverStrip">
          <button type="button" class="pin-cov-item ${!linkedSeries ? "active" : ""}" data-qisid="__custom__" data-cov-keep="1">
            <span class="pin-cov-box">+</span>
            <span class="pin-cov-lbl">Bộ mới</span>
          </button>
          ${allSeriesSorted
            .map((s) => {
              const cSrc = resolveImg(s.cover);
              const isAct = linkedSeries && s.id === linkedSeries.id;
              const hay = normVN(`${s.title} ${s.aliases || ""} ${s.author || ""} ${s.publisher || ""}`);
              return `
                <button type="button" class="pin-cov-item ${isAct ? "active" : ""}" data-qisid="${esc(s.id)}" data-cov-hay="${esc(hay)}" title="${esc(s.title)}">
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
      </div>
      <div class="field" id="qiCustomNameWrap" style="${linkedSeries ? "display:none;" : ""}">
        <label id="qiNameLabel">Tên bộ truyện / sách *</label>
        <input name="name" id="qiNameIn" ${linkedSeries ? "" : "required"} value="${esc(defaultSeriesName)}" />
      </div>
      <div class="field" id="qiGiftNameWrap" style="display:none;">
        <label>Tên món quà *</label>
        <input name="giftName" id="qiGiftNameIn" value="${esc(item.gift || item.title)}" />
      </div>
      <div class="field">
        <div class="form-row-2" id="qiPriceRow">
          <div id="qiCoverCol">
            <label>Giá bìa (VNĐ)</label>
            <input name="coverPrice" id="qiCoverIn" type="number" min="0" value="${Number(item.price) || 0}" />
          </div>
          <div>
            <label id="qiPaidLabel">Thực chi (VNĐ)</label>
            <input name="paidPrice" id="qiPaidIn" type="number" min="0" value="${Number(item.price) || 0}" />
          </div>
        </div>
        <div class="ck-row" id="qiCkRow">
          ${CK_PRESETS.map((pct) => `<button type="button" class="ck-btn mono" data-qck="${pct}">-${pct}%</button>`).join("")}
        </div>
      </div>
      <label class="check-inline">
        <input type="checkbox" name="isLegacy" id="qiLegacyChk" />
        <span>Mua từ trước (không tính vào hạn mức tháng & Kỷ niệm Tháng/Năm)</span>
      </label>
      <div id="qiBookExtra" class="form-grid">
        <div class="field">
          <label>Tên mục trong bộ (VD: Bản thường, Boxset, Limited, Tái bản)</label>
          <input name="sectionName" id="qiSecNameInput" value="${esc(defaultSecName)}" />
        </div>
        <div class="form-row-2">
          <div class="field">
            <label>Từ tập</label>
            <input name="volFrom" id="qiVolFromIn" type="number" step="0.5" value="${esc(defFrom)}" />
          </div>
          <div class="field">
            <label>Đến tập (để trống nếu 1 tập)</label>
            <input name="volTo" type="number" min="1" value="${esc(defTo)}" placeholder="1 tập thì bỏ trống" />
          </div>
        </div>
        <label class="check-inline" id="qiAlsoGiftWrap">
          <input type="checkbox" name="alsoAddGift" id="qiAlsoGiftChk" ${item.gift && defaultTarget === "book" ? "checked" : ""} />
          <span>Lưu luôn quà kèm vào tab Quà & Đồ</span>
        </label>
        <div class="field" id="qiAlsoGiftNameWrap" style="${item.gift && defaultTarget === "book" ? "" : "display:none;"}">
          <label>Tên quà kèm</label>
          <input name="alsoGiftName" value="${esc(item.gift || "")}" placeholder="VD: Standee, Postcard, Bookmark..." />
        </div>
      </div>
      <div class="modal-actions">
        <button type="button" class="btn btn-sm" id="qiCancel">Huỷ</button>
        <button type="submit" class="btn btn-sm btn-primary">Xác nhận nhập kho</button>
      </div>
    </form>`;

  openModal("Đã mua → Nhập kho nhanh", html, (body) => {
    if (typeof startModalCelebrateCat === "function") startModalCelebrateCat();
    const targetSel = body.querySelector("#qiTarget");
    const seriesPick = body.querySelector("#qiSeriesPick");
    const customNameWrap = body.querySelector("#qiCustomNameWrap");
    const nameIn = body.querySelector("#qiNameIn");
    const bookExtra = body.querySelector("#qiBookExtra");
    const giftNameWrap = body.querySelector("#qiGiftNameWrap");
    const giftNameIn = body.querySelector("#qiGiftNameIn");
    const nameLabel = body.querySelector("#qiNameLabel");
    const qiPriceRow = body.querySelector("#qiPriceRow");
    const qiCoverCol = body.querySelector("#qiCoverCol");
    const qiPaidLabel = body.querySelector("#qiPaidLabel");
    const qiCkRowEl = body.querySelector("#qiCkRow");
    const alsoGiftChk = body.querySelector("#qiAlsoGiftChk");
    const alsoGiftNameWrap = body.querySelector("#qiAlsoGiftNameWrap");

    const toggleExtra = () => {
      const isBook = targetSel.value === "book";
      bookExtra.style.display = isBook ? "grid" : "none";
      giftNameWrap.style.display = isBook ? "none" : "";
      if (giftNameIn) giftNameIn.required = !isBook;
      if (qiCoverCol) qiCoverCol.style.display = isBook ? "" : "none";
      if (qiCkRowEl) qiCkRowEl.style.display = isBook ? "" : "none";
      if (qiPriceRow) qiPriceRow.style.gridTemplateColumns = isBook ? "" : "minmax(0, 1fr)";
      if (qiPaidLabel) qiPaidLabel.textContent = isBook ? "Thực chi (VNĐ)" : "Giá mua / Thực chi (VNĐ)";
      nameLabel.textContent = isBook ? "Tên bộ truyện / sách *" : "Thuộc truyện / sách có quà *";
    };
    targetSel.addEventListener("change", toggleExtra);
    toggleExtra();

    const qiStrip = body.querySelector("#qiCoverStrip");
    const qiSearchIn = body.querySelector("#qiSeriesSearchIn");
    if (typeof wireCoverStripSearch === "function") {
      wireCoverStripSearch(qiSearchIn, qiStrip);
    }
    const syncQiSeriesPick = (sid, focusCustom = false) => {
      seriesPick.value = sid;
      const sObj = sid !== "__custom__" ? state.series.find((x) => x.id === sid) : null;
      if (sObj) {
        customNameWrap.style.display = "none";
        nameIn.required = false;
        nameIn.value = sObj.title;
      } else {
        customNameWrap.style.display = "";
        nameIn.required = true;
        if (focusCustom) nameIn.focus();
      }
    };
    if (qiStrip) {
      qiStrip.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-qisid]");
        if (!btn) return;
        SFX.filter();
        qiStrip.querySelectorAll(".pin-cov-item").forEach((el) => el.classList.toggle("active", el === btn));
        syncQiSeriesPick(btn.dataset.qisid, true);
      });
    }

    if (alsoGiftChk && alsoGiftNameWrap) {
      alsoGiftChk.addEventListener("change", () => {
        alsoGiftNameWrap.style.display = alsoGiftChk.checked ? "" : "none";
      });
    }

    const qiCover = body.querySelector("#qiCoverIn");
    const qiPaid = body.querySelector("#qiPaidIn");
    body.querySelectorAll("#qiCkRow .ck-btn").forEach((b) => {
      b.addEventListener("click", () => {
        const pct = Number(b.dataset.qck);
        const cp = Math.max(0, Number(qiCover.value) || 0);
        qiPaid.value = Math.round(cp * (1 - pct / 100));
      });
    });
    body.querySelector("#qiCancel").addEventListener("click", requestCloseModal);
    body.querySelector("#quickImportForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const pickedSid = String(fd.get("existingSeriesId") || "__custom__");
      const pickedSeries = pickedSid !== "__custom__" ? state.series.find((s) => s.id === pickedSid) : null;
      const name = pickedSeries ? pickedSeries.title : fd.get("name").trim();
      if (!name) return;
      const coverPrice = Math.max(0, Number(fd.get("coverPrice")) || 0);
      const paidPrice = Math.max(0, Number(fd.get("paidPrice")) || 0);
      const isBookTarget = fd.get("target") === "book";
      const rawFromStr = String(fd.get("volFrom") ?? "").trim();
      const rawToStr = String(fd.get("volTo") ?? "").trim();
      const parsedFrom = rawFromStr === "" ? 1 : Number(rawFromStr);
      const parsedTo = rawToStr === "" ? null : Number(rawToStr);
      if (isBookTarget) {
        if (!Number.isFinite(parsedFrom)) {
          SFX.error();
          showToast("Số tập bắt đầu không hợp lệ.");
          return;
        }
        if (parsedTo !== null) {
          if (!Number.isFinite(parsedTo) || parsedTo < parsedFrom) {
            SFX.error();
            showToast("Đến tập phải lớn hơn hoặc bằng Từ tập.");
            return;
          }
          if (Math.round(parsedTo) - Math.round(parsedFrom) > 150) {
            SFX.error();
            showToast("Khoảng tập quá lớn (tối đa 150 tập/lần nhập).");
            return;
          }
        }
        const preSeries = pickedSeries || state.series.find((s) => normVN(s.title) === normVN(name));
        const preSecName = (fd.get("sectionName") || "Bản thường").trim();
        const preSec = preSeries ? (preSeries.sections || []).find((x) => normVN(x.name) === normVN(preSecName)) : null;
        if (preSec && (preSec.volumes || []).length) {
          const exSet = new Set(preSec.volumes.map((x) => Number(x.number)));
          const dupList = [];
          if (parsedTo !== null && parsedTo > parsedFrom) {
            for (let n = Math.round(parsedFrom); n <= Math.round(parsedTo); n++) {
              if (exSet.has(n)) dupList.push(n);
            }
          } else if (exSet.has(parsedFrom)) {
            dupList.push(parsedFrom);
          }
          if (dupList.length) {
            const dupTxt = dupList.slice(0, 6).join(", ") + (dupList.length > 6 ? `… (+${dupList.length - 6})` : "");
            if (!(await appConfirm(`Mục "${preSecName}" đã có sẵn Tập ${dupTxt}. Vẫn muốn nhập thêm?`, { title: "Trùng số tập" }))) return;
          }
        }
      }
      const chosenQiDate = String(fd.get("date") || "").trim() || todayISO();
      const qiIsLegacy = Boolean(fd.get("isLegacy"));
      const carriedImg = item.image && fd.get("carryPinImg") ? item.image : "";
      pushUndo(`nhập kho nhanh "${name}"`);

      if (isBookTarget) {
        let existing = pickedSeries || state.series.find((s) => normVN(s.title) === normVN(name));
        if (!existing) {
          existing = {
            id: uid(),
            title: name,
            publisher: item.publisher || "Khác",
            distributor: "",
            spineLabelMode: "pub",
            category: findCanonicalBookCategory("Truyện"),
            status: "Đang theo",
            aliases: "",
            note: "",
            cover: carriedImg,
            sections: [],
            createdAt: chosenQiDate,
          };
          state.series.unshift(existing);
        } else if (!existing.cover && carriedImg) {
          existing.cover = carriedImg;
        }
        const secName = (fd.get("sectionName") || "Bản thường").trim();
        existing.sections = existing.sections || [];
        let sec = existing.sections.find((x) => normVN(x.name) === normVN(secName));
        if (!sec) {
          sec = { id: uid(), name: secName, image: "", note: "", volumes: [] };
          existing.sections.push(sec);
        }
        const f = parsedFrom;
        const rawTo = rawToStr;
        if (parsedTo !== null && parsedTo > f) {
          addBatchVolumesToSection(sec, {
            from: f,
            to: Number(rawTo),
            priceMode: "total",
            coverInput: coverPrice,
            paidInput: paidPrice,
            discount: 0,
            date: chosenQiDate,
            dateCustom: !qiIsLegacy,
            isLegacy: qiIsLegacy,
            image: carriedImg,
            note: item.gift ? `Quà: ${item.gift}` : "",
          });
        } else {
          sec.volumes.push({
            id: uid(),
            number: f,
            coverPrice,
            paidPrice,
            date: chosenQiDate,
            dateCustom: !qiIsLegacy,
            isLegacy: qiIsLegacy,
            image: carriedImg,
            note: item.gift ? `Quà: ${item.gift}` : "",
          });
        }

        if (fd.get("alsoAddGift")) {
          const extraGift = String(fd.get("alsoGiftName") || item.gift || "").trim();
          if (extraGift) {
            let group = state.giftGroups.find((g) => normVN(g.title) === normVN(existing.title));
            if (!group) {
              group = {
                id: uid(),
                title: existing.title,
                publisher: existing.publisher || item.publisher || "Khác",
                cover: existing.cover || "",
                note: "",
                createdAt: chosenQiDate,
                gifts: [],
              };
              state.giftGroups.unshift(group);
            }
            group.gifts.unshift({
              id: uid(),
              name: extraGift,
              quantity: 1,
              price: 0,
              source: "Kèm bản ĐB",
              status: "Đã có",
              date: chosenQiDate,
              dateCustom: !qiIsLegacy,
              isLegacy: qiIsLegacy,
              image: "",
              note: `Kèm Tập ${f}`,
            });
          }
        }
        showToast(`Đã nhập "${existing.title}" (${secName}) vào Tủ sách.`);
      } else {
        let group = state.giftGroups.find((g) => normVN(g.title) === normVN(name));
        if (!group) {
          const matchedS = pickedSeries || state.series.find((s) => normVN(s.title) === normVN(name));
          group = {
            id: uid(),
            title: name,
            publisher: item.publisher || matchedS?.publisher || "Khác",
            cover: matchedS?.cover || "",
            note: "",
            createdAt: chosenQiDate,
            gifts: [],
          };
          state.giftGroups.unshift(group);
        }
        const gName = (fd.get("giftName") || item.gift || item.title).trim();
        group.gifts.unshift({
          id: uid(),
          name: gName,
          quantity: 1,
          price: paidPrice,
          source: item.type === "fes" ? "Săn tại Fes" : "Kèm bản ĐB",
          status: "Đã có",
          date: chosenQiDate,
          dateCustom: !qiIsLegacy,
          isLegacy: qiIsLegacy,
          image: carriedImg,
          note: "",
        });
        showToast(`Đã nhập quà "${gName}" vào "${name}".`);
      }
      state.pinned = state.pinned.filter((p) => p.id !== item.id);
      saveState();
      renderBooks();
      renderMerch();
      renderNews();
      renderSpending();
      closeModal({ silent: true });
      SFX.success();
    });
  }, () => {
    if (typeof stopModalCelebrateCat === "function") stopModalCelebrateCat();
  });
}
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

  state.series.forEach((s) => {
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
      } else if (/light novel|ln/i.test(sec.name || "")) {
        cmPerVol = 2.0;
        gPerVol = 310;
      }
      totalLengthCm += cnt * cmPerVol;
      totalWeightG += cnt * gPerVol;
    });
  });

  state.giftGroups.forEach((g) => {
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
let spendingMonthsRange = "6";
 // "6" | "12" | "all"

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
    (state.series || []).forEach((s) => {
      if (findCanonicalPublisher(s.publisher) !== key) return;
      const vols = getAllSeriesVolumes(s);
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
      const st = getGroupGiftStats(g);
      const linked = findLinkedSeriesForGiftGroup(g);
      totalUnitCount += st.qty;
      rows.push({
        kind: "group",
        groupId: g.id,
        title: `Quà: ${g.title}`,
        sub: `Quà & Đồ · ${st.itemCount} loại`,
        rightSub: `${st.qty} quà`,
        paid: st.spent,
        cover: st.spent,
        publisher: g.publisher,
        coverRef: (g.customCover && g.cover) || linked?.cover || g.cover || "",
        posY: getGiftGroupCoverPosY(g),
      });
    });
    rows.sort((a, b) => b.paid - a.paid);
  } else if (kind === "cat") {
    if (key === "Quà & Đồ") {
      (state.giftGroups || []).forEach((g) => {
        const st = getGroupGiftStats(g);
        const linked = findLinkedSeriesForGiftGroup(g);
        totalUnitCount += st.qty;
        rows.push({
          kind: "group",
          groupId: g.id,
          title: g.title,
          sub: `${g.publisher} · ${st.itemCount} loại quà`,
          rightSub: `${st.qty} quà`,
          paid: st.spent,
          cover: st.spent,
          publisher: g.publisher,
          coverRef: (g.customCover && g.cover) || linked?.cover || g.cover || "",
          posY: getGiftGroupCoverPosY(g),
        });
      });
    } else {
      (state.series || []).forEach((s) => {
        if (findCanonicalBookCategory(s.category) !== key) return;
        const vols = getAllSeriesVolumes(s);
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

  const prefix = kind === "month" ? "Chi tiêu" : kind === "pub" ? "NXB" : "Danh mục";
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
function renderSpending(animateSpending = false) {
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

  const now = new Date();
  const currentYM = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  allMonthTotals[currentYM] = 0;

  let legacyVols = 0;
  let legacyGifts = 0;
  let legacyPaid = 0;

  state.series.forEach((s) => {
    const pubKey = findCanonicalPublisher(s.publisher);
    if (!pubTotals.hasOwnProperty(pubKey)) pubTotals[pubKey] = 0;
    const catKey = findCanonicalBookCategory(s.category);
    if (!catTotals.hasOwnProperty(catKey)) catTotals[catKey] = 0;
    getAllSeriesVolumes(s).forEach((v) => {
      const p = Number(v.paidPrice) || 0;
      const c = Number(v.coverPrice) || 0;
      bookPaid += p;
      bookCover += c;
      if (c > 0 && p > 0) {
        saleCover += c;
        salePaid += p;
      }
      pubTotals[pubKey] += p;
      catTotals[catKey] += p;
      if (v.isLegacy) {
        legacyVols++;
        legacyPaid += p;
      } else {
        const ym = (v.date || "").slice(0, 7);
        if (/^\d{4}-\d{2}$/.test(ym)) {
          allMonthTotals[ym] = (allMonthTotals[ym] || 0) + p;
        }
      }
    });
  });

  state.giftGroups.forEach((g) => {
    const pubKey = findCanonicalPublisher(g.publisher);
    if (!pubTotals.hasOwnProperty(pubKey)) pubTotals[pubKey] = 0;
    (g.gifts || []).forEach((m) => {
      const p = Number(m.price) || 0;
      merchPaid += p;
      pubTotals[pubKey] += p;
      catTotals["Quà & Đồ"] += p;
      if (m.isLegacy) {
        legacyGifts++;
        legacyPaid += p;
      } else {
        const ym = (m.date || "").slice(0, 7);
        if (/^\d{4}-\d{2}$/.test(ym)) {
          allMonthTotals[ym] = (allMonthTotals[ym] || 0) + p;
        }
      }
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

  if (animateSpending) {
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

  // Quy đổi vật lý kệ sách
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
  document.getElementById("budgetMonthTitle").textContent = `Hạn mức tháng ${currentYM.slice(5)}/${currentYM.slice(0, 4)}`;
  document.getElementById("budgetSpentText").textContent = fmtMoney(thisMonthSpent);
  document.getElementById("budgetLimitText").textContent = `/ ${fmtMoney(limit)}`;
  const bar = document.getElementById("budgetBar");
  const isOverBudget = limit === 0 ? thisMonthSpent > 0 : thisMonthSpent >= limit;
  const isWarnBudget = !isOverBudget && limit > 0 && thisMonthSpent / limit >= 0.5;
  bar.classList.toggle("warn", isWarnBudget);
  bar.classList.toggle("over", isOverBudget);
  if (animateSpending && isRichFx()) {
    bar.style.width = "0%";
    requestAnimationFrame(() => requestAnimationFrame(() => { bar.style.width = `${pct}%`; }));
  } else {
    bar.style.width = `${pct}%`;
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
  document.getElementById("budgetNote").textContent = legacySummary
    ? `${baseBudgetTxt}${legacySummary}`
    : `${baseBudgetTxt}.`;

  // Helper for interactive bar lists (chạm vào cột để soi chi tiết từng cuốn & quà!)
  function renderBars(elId, entries, drillKind) {
    const max = Math.max(...entries.map((e) => e.val), 1);
    const wrapEl = document.getElementById(elId);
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

  renderBars(
    "chartMonths",
    displayMonths.map((ym) => ({ key: ym, label: `T${ym.slice(5)}/${ym.slice(2, 4)}`, val: monthTotals[ym] || 0 })),
    "month"
  );
  renderBars(
    "chartPublishers",
    Object.entries(pubTotals).map(([k, v]) => ({ key: k, label: k, val: v })),
    "pub"
  );
  renderBars(
    "chartCategories",
    Object.entries(catTotals).map(([k, v]) => ({ key: k, label: k, val: v })),
    "cat"
  );

  // Pinned watchlist
  document.getElementById("pinnedTotalLabel").textContent = fmtMoney(pinnedTotal);
  const pinContainer = document.getElementById("pinnedListContainer");
  if (!state.pinned.length) {
    pinContainer.innerHTML = `<div class="small-muted">Chưa có kèo nào. Vào tab Săn kèo bấm "+ Thêm kèo săn" để theo dõi.</div>`;
  } else {
    pinContainer.innerHTML = state.pinned
      .map(
        (p) => `
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; padding:8px 0; border-bottom:1px solid var(--line);">
        <div style="min-width:0;">
          <div style="font-size:13px; font-weight:500; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(p.title)}</div>
          <div class="small-muted mono">${esc(p.publisher)} ${p.releaseDate ? `· ${esc(p.releaseDate)}` : ""}</div>
        </div>
        <div style="display:flex; align-items:center; gap:6px; flex-shrink:0;">
          <button class="btn btn-sm mono" data-edit-pin-price="${esc(p.id)}">${fmtMoney(p.estPrice)}</button>
          <button class="btn btn-sm" data-unpin="${esc(p.id)}">Bỏ</button>
        </div>
      </div>`
      )
      .join("");

    pinContainer.querySelectorAll("[data-edit-pin-price]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const p = state.pinned.find((x) => x.id === btn.dataset.editPinPrice);
        if (!p) return;
        const val = await appPrompt(`Nhập số tiền dự chi (VNĐ) cho "${p.title}":`, String(p.estPrice || 0), {
          title: "Đổi tiền dự chi",
          inputMode: "numeric",
        });
        if (val === null) return;
        pushUndo(`đổi dự chi "${p.title}"`);
        p.estPrice = Math.max(0, Number(val.replace(/[^\d]/g, "")) || 0);
        saveState();
        renderSpending();
        showToast("Đã cập nhật dự chi.", { undoable: true });
      });
    });
    pinContainer.querySelectorAll("[data-unpin]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const targetPin = state.pinned.find((x) => x.id === btn.dataset.unpin);
        if (!(await appConfirm(`Bỏ "${targetPin ? targetPin.title : "mục này"}" khỏi dự chi?`, { danger: true }))) return;
        pushUndo(`bỏ ghim "${targetPin ? targetPin.title : "dự chi"}"`);
        state.pinned = state.pinned.filter((x) => x.id !== btn.dataset.unpin);
        saveState();
        renderMerch();
        renderNews();
        renderSpending();
        SFX.del();
        showToast("Đã bỏ khỏi dự chi.", { undoable: true });
      });
    });
  }
}
