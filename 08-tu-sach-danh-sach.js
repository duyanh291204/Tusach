/* =====================================================================
   FILE: 08-tu-sach-danh-sach.js
   NỘI DUNG: Tab Tủ sách: hiển thị, form bộ truyện, chi tiết Bộ & Mục
   (Tách từ books.js — thứ tự nạp trong index.html quan trọng, đừng đảo)
   ===================================================================== */
"use strict";

/* ===== books-series.js ===== */

// ============================
// TAB 1: TỦ SÁCH (Đầu sách -> Các mục -> Tập + Ảnh + Giá)
// ============================
let bookListCropEditMode = false;
function getPublisherSpineAbbr(rawPub) {
  const raw = String(rawPub || "").trim().replace(/\s+/g, " ");
  if (!raw || normVN(raw) === normVN("Khác")) return "Khác";
  if (normVN(raw) === normVN("Tự xuất bản")) return "TXB";
  const stripped = raw.replace(/^(?:nhà\s+xuất\s+bản|nha\s+xuat\s+ban|nxb)\.?\s+/i, "").trim() || raw;
  const words = stripped.split(/[\s\-_/]+/).filter(Boolean);
  if (words.length >= 2) {
    const pickInitial = (w) => {
      const m = w.match(/[\p{L}\p{N}]/u);
      const ch = m ? m[0] : w[0] || "";
      return ch
        .normalize("NFD")
        .replace(/[\u0300\u0301\u0303\u0309\u0323]/g, "")
        .normalize("NFC")
        .toLocaleUpperCase("vi");
    };
    return pickInitial(words[0]) + pickInitial(words[1]);
  }
  return stripped.slice(0, 3);
}
function getSeriesSpineLabel(s) {
  if (!s) return "Khác";
  const useDist = s.spineLabelMode === "dist" && String(s.distributor || "").trim();
  return getPublisherSpineAbbr(useDist ? s.distributor : s.publisher);
}
function formatSpineTitleHtml(rawTitle, hasThumb) {
  const title = String(rawTitle || "").trim();
  const calcVisualLen = (str) => {
    let total = 0;
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      if (ch === " ") total += 0.55;
      else if ("WMmw@#%".includes(ch)) total += 1.45;
      else if ('iltfrI1!.,:;"()[]\''.includes(ch)) total += 0.65;
      else if (ch !== ch.toLowerCase() && ch === ch.toUpperCase()) total += 1.28;
      else total += 1.0;
    }
    return total;
  };
  const limit = hasThumb ? 12.5 : 15.5;
  if (calcVisualLen(title) <= limit) {
    return `<span class="sp-title-vert"><span class="sp-title-scrim"><span class="sp-line">${esc(title)}</span></span></span>`;
  }
  const words = title.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    let bestIdx = 1;
    let bestScore = Infinity;
    for (let i = 1; i < words.length; i++) {
      const l1 = words.slice(0, i).join(" ");
      const l2 = words.slice(i).join(" ");
      const v1 = calcVisualLen(l1);
      const v2 = calcVisualLen(l2);
      const score = Math.max(v1, v2) + Math.abs(v1 - v2) * 0.25;
      if (score < bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }
    const line1 = words.slice(0, bestIdx).join(" ");
    const line2 = words.slice(bestIdx).join(" ");
    return `<span class="sp-title-vert is-two-line"><span class="sp-title-scrim"><span class="sp-line">${esc(line1)}</span><span class="sp-line">${esc(line2)}</span></span></span>`;
  }
  const half = Math.ceil(title.length / 2);
  return `<span class="sp-title-vert is-two-line"><span class="sp-title-scrim"><span class="sp-line">${esc(title.slice(0, half))}</span><span class="sp-line">${esc(title.slice(half))}</span></span></span>`;
}
// Helper tóm tắt nhanh dãy số tập & tập thiếu (dùng cho chế độ Dòng + Chi tiết bộ để đứng ở nhà sách check 1 giây!)
function formatVolRangesCompact(vols) {
  const nums = [...new Set((vols || []).map((v) => Number(v.number)).filter((n) => Number.isFinite(n)))].sort((a, b) => a - b);
  if (!nums.length) return "";
  const parts = [];
  let i = 0;
  while (i < nums.length) {
    let j = i;
    while (j + 1 < nums.length && Number.isInteger(nums[j]) && Number.isInteger(nums[j + 1]) && nums[j + 1] === nums[j] + 1) {
      j++;
    }
    if (j - i >= 2) parts.push(`${nums[i]}–${nums[j]}`);
    else if (j - i === 1) parts.push(`${nums[i]}, ${nums[j]}`);
    else parts.push(String(nums[i]));
    i = j + 1;
  }
  const joined = parts.length > 4 ? `${parts.slice(0, 3).join(", ")}… ${parts[parts.length - 1]}` : parts.join(", ");
  return `Tập ${joined}`;
}
function getSectionVolSummaryHtml(sec) {
  const vols = sec?.volumes || [];
  if (!vols.length) return "";
  const rangeTxt = formatVolRangesCompact(vols);
  const missing = isSpecialSection(sec) ? [] : findMissingVolumes(vols);
  if (!missing.length) return `<span>${esc(rangeTxt)}</span>`;
  const missTxt = missing.length <= 4 ? missing.join(", ") : `${missing.slice(0, 3).join(", ")}… (+${missing.length - 3})`;
  return `<span>${esc(rangeTxt)}</span> · <span class="vol-summary-missing">thiếu ${esc(missTxt)}</span>`;
}
function getSeriesVolSummaryHtml(s) {
  const allVols = getAllSeriesVolumes(s);
  if (!allVols.length) return "";
  const rangeTxt = formatVolRangesCompact(allVols);
  const ownedNormalSet = new Set();
  const missSet = new Set();
  (s.sections || []).forEach((sec) => {
    if (isSpecialSection(sec)) return;
    (sec.volumes || []).forEach((v) => {
      const n = Number(v.number);
      if (Number.isInteger(n) && n >= 1) ownedNormalSet.add(n);
    });
    findMissingVolumes(sec.volumes || []).forEach((n) => missSet.add(n));
  });
  const missing = [...missSet].filter((n) => !ownedNormalSet.has(n)).sort((a, b) => a - b);
  if (!missing.length) return `<span>${esc(rangeTxt)}</span>`;
  const missTxt = missing.length <= 4 ? missing.join(", ") : `${missing.slice(0, 3).join(", ")}… (+${missing.length - 3})`;
  return `<span>${esc(rangeTxt)}</span> · <span class="vol-summary-missing">thiếu ${esc(missTxt)}</span>`;
}
// Cache chỉ mục tìm kiếm sâu (tên bộ, tác giả, NXB, NPH, tên tập riêng, nhãn kỷ niệm, ghi chú từng tập) theo stateRevision
let _booksSearchCacheRev = -1;
let _booksSearchCacheMap = new Map();
function getSeriesSearchHaystack(s) {
  if (_booksSearchCacheRev !== stateRevision) {
    _booksSearchCacheRev = stateRevision;
    _booksSearchCacheMap = new Map();
  }
  const hit = _booksSearchCacheMap.get(s.id);
  if (hit !== undefined) return hit;
  const parts = [s.title, s.author || "", s.publisher, s.distributor || "", s.category, s.aliases || "", s.note || ""];
  (s.sections || []).forEach((sec) => {
    parts.push(sec.name || "", sec.note || "");
    (sec.volumes || []).forEach((v) => {
      if (v.title) parts.push(v.title);
      if (v.memoryTag) parts.push(v.memoryTag);
      if (v.note) parts.push(v.note);
      if (v.groupLabel) parts.push(v.groupLabel);
      if (v.number !== undefined && v.number !== null) parts.push(`tap ${v.number}`, `t${v.number}`);
    });
  });
  const hay = normVN(parts.join(" "));
  _booksSearchCacheMap.set(s.id, hay);
  return hay;
}
function formatCoverBadgeText(s, vols) {
  const totV = Math.round(Number(s?.totalVolumes) || 0);
  const distV = totV > 0 ? getDistinctVolumeCount(s) : vols.length;
  if (totV === 1 && distV === 1) return "1 tập";
  return totV > 0 ? `${distV}/${totV}` : `${vols.length} tập`;
}
function getFilteredSortedBooksList() {
  const q = normVN(filters.bookSearch);
  let list = state.series.filter((s) => {
    if (filters.bookGroup !== "all" && normVN(s.category) !== normVN(filters.bookGroup)) return false;
    if (filters.bookPub !== "Tất cả") {
      const pubHit = matchPublisherFilter(s.publisher, filters.bookPub);
      const distHit = filters.bookPub !== "Khác" && Boolean(s.distributor) && matchPublisherFilter(s.distributor, filters.bookPub);
      if (!pubHit && !distHit) return false;
    }
    if (q) {
      if (!getSeriesSearchHaystack(s).includes(q)) return false;
    }
    return true;
  });

  if (filters.bookSort === "name") {
    list = [...list].sort((a, b) => VI_COLLATOR.compare(a.title || "", b.title || ""));
  } else if (filters.bookSort === "vols") {
    const cntMap = new Map(list.map((x) => [x.id, getAllSeriesVolumes(x).length]));
    list = [...list].sort((a, b) => (cntMap.get(b.id) || 0) - (cntMap.get(a.id) || 0));
  } else if (filters.bookSort === "spent") {
    const spentMap = new Map(
      list.map((x) => [x.id, getAllSeriesVolumes(x).reduce((acc, v) => acc + (Number(v.paidPrice) || 0), 0)])
    );
    list = [...list].sort((a, b) => (spentMap.get(b.id) || 0) - (spentMap.get(a.id) || 0));
  }
  return list;
}
let _lastRenderedBookIdsSig = "";
let _lastRenderedBookView = "";
// Cập nhật tại chỗ 1 thẻ/dòng khi chỉ sửa tập/giá/ngày mà danh sách không đổi thứ tự -> 0 chớp ảnh, giữ nguyên vị trí cuộn!
function refreshBooksLight(seriesId = null) {
  const container = document.getElementById("booksContainer");
  if (!container) return;
  const list = getFilteredSortedBooksList();
  const idsSig = list.map((x) => x.id).join(",");
  if (
    seriesId &&
    idsSig === _lastRenderedBookIdsSig &&
    state.bookView === _lastRenderedBookView &&
    (state.bookView === "grid" || state.bookView === "list")
  ) {
    const s = list.find((x) => x.id === seriesId);
    const el = container.querySelector(`[data-id="${CSS.escape(seriesId)}"]`);
    if (s && el) {
      const vols = getAllSeriesVolumes(s);
      const secCount = (s.sections || []).length;
      const spent = vols.reduce((a, v) => a + (Number(v.paidPrice) || 0), 0);
      const totalVolsAll = list.reduce((a, x) => a + getAllSeriesVolumes(x).length, 0);
      const unitLabel = filters.bookGroup === "all" ? "bộ" : `bộ (${filters.bookGroup})`;
      const cntLbl = document.getElementById("bookCountLabel");
      if (cntLbl) cntLbl.textContent = `${list.length} ${unitLabel} · ${totalVolsAll} tập`;

      const coverSrcNow = resolveImg(s.cover);
      const isFullNow = isSeriesFull(s);
      if (state.bookView === "grid") {
        const hasTypo = Boolean(el.querySelector(".typo-cover"));
        if ((coverSrcNow && hasTypo) || (!coverSrcNow && !hasTypo)) {
          renderBooks({ skipAnim: true, preserveScroll: true });
          return;
        }
        const covEl = el.querySelector(".book-cover");
        if (covEl) {
          if (coverSrcNow) {
            const covImg = covEl.querySelector("img");
            const thumbSrcNow = typeof resolveImgThumb === "function" ? resolveImgThumb(s.cover) : coverSrcNow;
            if (covImg && thumbSrcNow && covImg.getAttribute("src") !== thumbSrcNow) {
              covImg.src = thumbSrcNow;
              covImg.alt = s.title || "";
            }
          }
          let fullTag = covEl.querySelector(".hanko-full");
          if (isFullNow && !fullTag) {
            fullTag = document.createElement("span");
            fullTag.className = "hanko-full";
            fullTag.textContent = "FULL";
            covEl.appendChild(fullTag);
          } else if (!isFullNow && fullTag) {
            fullTag.remove();
          }
        }
        const badge = el.querySelector(".cover-badge");
        if (badge) badge.textContent = formatCoverBadgeText(s, vols);
        const nameEl = el.querySelector(".book-name");
        if (nameEl) nameEl.textContent = s.title;
        const metaSpans = el.querySelectorAll(".book-meta span");
        if (metaSpans[0]) metaSpans[0].textContent = secCount ? `${secCount} mục` : s.publisher;
        if (metaSpans[1]) metaSpans[1].textContent = fmtMoney(spent);
        return;
      } else if (state.bookView === "list") {
        const hasBg = el.classList.contains("has-bg-cover");
        if (Boolean(coverSrcNow) !== hasBg) {
          renderBooks({ skipAnim: true, preserveScroll: true });
          return;
        }
        if (coverSrcNow) {
          const bgImg = el.querySelector(".row-bg-cover img");
          if (bgImg) {
            if (bgImg.getAttribute("src") !== coverSrcNow) bgImg.src = coverSrcNow;
            bgImg.style.objectPosition = `center ${getCoverPosY(s)}%`;
          }
        }
        if (!bookListCropEditMode) {
          const barLbl = container.querySelector(".list-pos-bar > span");
          if (barLbl) barLbl.textContent = `${list.length} ${unitLabel} · ${totalVolsAll} tập`;
        }
        const titleRow = el.querySelector(".row-text-scrim > div:first-child");
        if (titleRow) {
          const titleSpan = titleRow.querySelector("span:first-child");
          if (titleSpan && !titleSpan.classList.contains("hanko-inline")) {
            titleSpan.textContent = s.title;
          }
          let fullInline = titleRow.querySelector(".hanko-inline");
          if (isFullNow && !fullInline) {
            fullInline = document.createElement("span");
            fullInline.className = "hanko-inline";
            fullInline.textContent = "FULL";
            titleRow.appendChild(fullInline);
          } else if (!isFullNow && fullInline) {
            fullInline.remove();
          }
        }
        const metaEl = el.querySelector("[data-row-meta]");
        const volEl = el.querySelector("[data-row-vols]");
        const spentEl = el.querySelector("[data-row-spent]");
        const sumEl = el.querySelector("[data-row-volsum]");
        if (metaEl) metaEl.textContent = `${s.publisher}${s.distributor ? ` · ${s.distributor}` : ""} · ${s.category} · ${secCount} mục`;
        if (volEl) volEl.textContent = `${vols.length} tập`;
        if (spentEl) spentEl.textContent = fmtMoney(spent);
        if (sumEl) {
          const sumHtml = getSeriesVolSummaryHtml(s);
          sumEl.innerHTML = sumHtml;
          sumEl.style.display = sumHtml ? "" : "none";
        }
        return;
      }
    }
  }
  renderBooks({ skipAnim: true, preserveScroll: true });
}
function renderBooks(opts = {}) {
  const container = document.getElementById("booksContainer");
  const savedScrollY = opts && opts.preserveScroll ? window.scrollY : null;
  const skipAnim = Boolean(opts && opts.skipAnim);
  const shelfRowOpt = document.getElementById("shelfTitleToggleRow");
  if (shelfRowOpt) {
    shelfRowOpt.style.display = state.bookView === "shelf" ? "flex" : "none";
    const showTitleOn = state.shelfShowTitleOnCover !== false;
    shelfRowOpt.querySelectorAll("[data-stitle]").forEach((b) => {
      b.classList.toggle("active", (b.dataset.stitle === "on") === showTitleOn);
    });
  }

  const list = getFilteredSortedBooksList();
  _lastRenderedBookIdsSig = list.map((x) => x.id).join(",");
  _lastRenderedBookView = state.bookView;

  const totalVols = list.reduce((a, s) => a + getAllSeriesVolumes(s).length, 0);
  const unitLabel = filters.bookGroup === "all" ? "bộ" : `bộ (${filters.bookGroup})`;
  document.getElementById("bookCountLabel").textContent = `${list.length} ${unitLabel} · ${totalVols} tập`;

  if (!list.length) {
    const emptyHeading =
      filters.bookGroup !== "all"
        ? `Chưa có mục nào trong "${esc(filters.bookGroup)}"`
        : state.series.length
        ? "Không tìm thấy kết quả khớp bộ lọc"
        : "Tủ sách đang trống";
    const addLbl = filters.bookGroup !== "all" ? `vào "${esc(filters.bookGroup)}"` : "bộ mới";
    container.innerHTML = `
      <div class="empty">
        ${state.series.length ? '<canvas class="search-cat-canvas" data-search-cat="1" aria-hidden="true"></canvas>' : ""}
        <div class="empty-title">${emptyHeading}</div>
        <div class="empty-desc">${
          state.series.length
            ? "Bấm nút bên dưới để thêm mới, hoặc chuyển ngăn kệ khác ở thanh trên cùng."
            : "Bấm + Thêm bộ mới để tạo đầu truyện hoặc sách, sau đó tạo các mục (bản thường, Light Novel, boxset, limited...) bên trong."
        }</div>
        <button class="btn btn-primary" id="emptyAddBookBtn">+ Thêm ${addLbl}</button>
      </div>`;
    const btn = document.getElementById("emptyAddBookBtn");
    if (btn) btn.addEventListener("click", () => openSeriesForm());
    if (typeof mountSearchMagnifierCat === "function") mountSearchMagnifierCat(container);
    return;
  }

  if (state.bookView === "grid") {
    container.innerHTML = `<div class="book-grid">${list
      .map((s, idx) => {
        const vols = getAllSeriesVolumes(s);
        const secCount = (s.sections || []).length;
        const spent = vols.reduce((a, v) => a + (Number(v.paidPrice) || 0), 0);
        const coverRef = typeof s.cover === "string" && s.cover.startsWith("img:") ? s.cover.slice(4) : "";
        const coverSrc = typeof resolveImgThumb === "function" ? resolveImgThumb(s.cover) : resolveImg(s.cover);
        const isFull = isSeriesFull(s);
        const badgeTxt = formatCoverBadgeText(s, vols);
        const coverHtml = coverSrc
          ? `<img src="${esc(coverSrc)}" ${coverRef ? `data-thumb-key="${esc(coverRef)}"` : ""} alt="${esc(s.title)}" loading="lazy" decoding="async" referrerpolicy="no-referrer" />`
          : `<div class="typo-cover" style="border-left-color:${pubColorVar(s.publisher)}">
               <div class="typo-pub mono">${esc(s.publisher)}</div>
               <div class="typo-title">${esc(s.title)}</div>
               <div class="typo-cat mono">${esc(s.category)}</div>
             </div>`;
        return `
          <article class="book-card ${!skipAnim && idx < 18 ? "fx-card-in" : ""}" ${!skipAnim && idx < 18 ? `style="--stagger:${idx}"` : ""} data-id="${esc(s.id)}">
            <div class="book-cover">
              ${coverHtml}
              ${isFull ? `<span class="hanko-full">FULL</span>` : ""}
              <span class="cover-badge mono">${badgeTxt}</span>
            </div>
            <div class="book-info">
              <div class="book-name">${esc(s.title)}</div>
              <div class="book-meta">
                <span>${secCount ? `${secCount} mục` : esc(s.publisher)}</span>
                <span class="mono">${fmtMoney(spent)}</span>
              </div>
            </div>
          </article>`;
      })
      .join("")}</div>`;
    if (window._gridThumbObserver) {
      try { window._gridThumbObserver.disconnect(); } catch {}
      window._gridThumbObserver = null;
    }
    if (typeof IntersectionObserver === "function" && typeof ensureThumbForKeyAsync === "function") {
      const gridImgs = [...container.querySelectorAll(".book-grid img[data-thumb-key]")];
      if (gridImgs.length > 0) {
        const gObs = new IntersectionObserver(
          (entries) => {
            entries.forEach((en) => {
              if (!en.isIntersecting) return;
              const imgEl = en.target;
              gObs.unobserve(imgEl);
              const tKey = imgEl.dataset.thumbKey;
              if (!tKey) return;
              if (!IS_IOS_SAFARI_ENV) {
                if (imgBlobUrlCache.has(tKey)) {
                  const fullNow = imgBlobUrlCache.get(tKey);
                  if (fullNow && imgEl.src !== fullNow) imgEl.src = fullNow;
                  return;
                }
                if (typeof ensureImgKeysLoaded === "function") {
                  ensureImgKeysLoaded([tKey]).then(() => {
                    const fullUrl = imgBlobUrlCache.get(tKey);
                    if (fullUrl && imgEl.isConnected) imgEl.src = fullUrl;
                  });
                }
                return;
              }
              if (imgBlobUrlCache.has(tKey) || imgThumbBlobUrlCache.has(tKey)) return;
              ensureThumbForKeyAsync(tKey).then((thUrl) => {
                if (thUrl && imgEl.isConnected && !imgBlobUrlCache.has(tKey)) imgEl.src = thUrl;
              });
            });
          },
          { rootMargin: "500px 0px" }
        );
        window._gridThumbObserver = gObs;
        gridImgs.forEach((im) => gObs.observe(im));
      }
    }
    if (savedScrollY !== null && savedScrollY > 0) {
      requestAnimationFrame(() => window.scrollTo(0, savedScrollY));
    }
  } else if (state.bookView === "shelf") {
    const shelfAvailW = Math.max(300, Math.min(1080, (container.clientWidth || window.innerWidth - 32) - 8));
    const perShelf = shelfAvailW < 500 ? 7 : Math.max(8, Math.floor((shelfAvailW + 6) / 57));
    window._lastShelfCols = perShelf;
    if (!window._shelfThumbCache) window._shelfThumbCache = new Map();
    const getShelfThumb = (src) => {
      if (!src) return "";
      return window._shelfThumbCache.get(src) || "";
    };
    const renderBookcaseGroup = (groupTitle, items, baseOffset) => {
      if (!items.length) return "";
      const rows = [];
      for (let i = 0; i < items.length; i += perShelf) {
        rows.push(items.slice(i, i + perShelf));
      }
      const grpVolTotal = items.reduce((a, s) => a + getAllSeriesVolumes(s).length, 0);
      return `
        <div class="shelf-section-group">
          <div class="shelf-section-title">
            <span>${esc(groupTitle)}</span>
            <span class="mono">${items.length} bộ · ${grpVolTotal} tập</span>
          </div>
          <div class="shelf-bookcase">
            <div class="shelf-wrap" style="--shelf-cols:${perShelf};">${rows
              .map((rowItems, rIdx) => {
                const rowVolTotal = rowItems.reduce((a, s) => a + getAllSeriesVolumes(s).length, 0);
                const isFirstRow = rIdx === 0;
                return `
                  <div class="shelf-unit">
                    ${isFirstRow ? `<div class="shelf-plank shelf-plank-top" aria-hidden="true"></div>` : ""}
                    <div class="shelf-bay-cavity">
                      <div class="shelf-bay-meta is-floating mono">
                        <span>Tầng ${rIdx + 1}</span>
                        <span>${rowItems.length} bộ · ${rowVolTotal} tập</span>
                      </div>
                      <div class="shelf-row">
                      ${rowItems
                        .map((s, idx) => {
                          const vols = getAllSeriesVolumes(s);
                          const vCount = vols.length;
                          const coverSrc = resolveImg(s.cover);
                          const heightPx = 192;
                          const pubShort = getSeriesSpineLabel(s);
                          const cKey = coverSrc ? (coverSrc.length > 120 ? hashStringFast(coverSrc) : coverSrc) : "";
                          const cachedRgb = cKey && dominantColorCache.has(cKey) ? dominantColorCache.get(cKey) : null;
                          const pal = rgbToSpinePalette(cachedRgb || pubFallbackRGB(s.publisher));
                          return `
                            <button type="button" class="shelf-book-group" style="--sp-bg:${pal.bg}; --sp-cap:${pal.cap}; --sp-accent:${pal.accent}; --sp-pill:${pal.pill};" data-shelf-id="${esc(s.id)}" title="${esc(s.title)} (${vCount} tập)">
                              <span class="shelf-spine-main ${coverSrc && state.shelfShowTitleOnCover === false ? "is-hide-title" : ""}" style="height:${heightPx}px;">
                                <span class="sp-top-cap mono">${esc(pubShort)}</span>
                                ${
                                  coverSrc
                                    ? (() => {
                                        const thUrl = getShelfThumb(coverSrc);
                                        return thUrl
                                          ? `<span class="sp-cover-full"><img src="${esc(thUrl)}" data-orig-cov="${esc(coverSrc)}" data-thumb-ready="1" alt="" decoding="async" /></span>`
                                          : `<span class="sp-cover-full"><img data-orig-cov="${esc(coverSrc)}" alt="" decoding="async" style="visibility:hidden;" /></span>`;
                                      })()
                                    : ""
                                }
                                ${formatSpineTitleHtml(s.title, false)}
                                <span class="sp-vol-box mono">${vCount}</span>
                              </span>
                            </button>`;
                        })
                        .join("")}
                      </div>
                    </div>
                    <div class="shelf-plank"></div>
                  </div>`;
              })
              .join("")}</div>
          </div>
        </div>`;
    };

    const orderedCats = getBookCategories();
    const seenInShelf = new Set();
    const shelfGroups = orderedCats
      .map((cat) => {
        const items = list.filter((s) => normVN(s.category) === normVN(cat));
        items.forEach((s) => seenInShelf.add(s.id));
        return { title: `Kệ ${cat}`, items };
      })
      .filter((g) => g.items.length > 0);
    const leftoverItems = list.filter((s) => !seenInShelf.has(s.id));
    if (leftoverItems.length) {
      shelfGroups.push({ title: "Kệ Khác", items: leftoverItems });
    }
    let offsetAcc = 0;
    const shelfHtml = shelfGroups
      .map((g) => {
        const out = renderBookcaseGroup(g.title, g.items, offsetAcc);
        offsetAcc += g.items.length;
        return out;
      })
      .join("");
    container.innerHTML = shelfHtml;

    // Nén ảnh gáy + nhuộm màu gáy theo viewport bằng IntersectionObserver (cân mượt 200+ bộ trên iOS!)
    window._shelfShrinkGen = (window._shelfShrinkGen || 0) + 1;
    const myShrinkGen = window._shelfShrinkGen;
    if (window._shelfShrinkTimer) {
      clearTimeout(window._shelfShrinkTimer);
      window._shelfShrinkTimer = null;
    }
    if (window._shelfUnitObserver) {
      try { window._shelfUnitObserver.disconnect(); } catch {}
      window._shelfUnitObserver = null;
    }

    const seriesById = new Map(list.map((x) => [x.id, x]));
    const shrinkQueue = [];
    let shrinkDraining = false;

    const applySpineThumbUrl = (imEl, burl) => {
      const unit = imEl.closest(".shelf-unit");
      imEl.dataset.thumbReady = "1";
      if (unit && unit.dataset.detached === "1") {
        imEl.dataset.pausedSrc = burl;
        imEl.removeAttribute("src");
        imEl.style.visibility = "hidden";
      } else {
        delete imEl.dataset.pausedSrc;
        imEl.src = burl;
        imEl.style.visibility = "";
      }
    };

    const processSpineImg = (imEl) => {
      if (myShrinkGen !== window._shelfShrinkGen || !imEl.isConnected) return;
      const origSrc = imEl.dataset.origCov;
      if (!origSrc) return;
      const cached = window._shelfThumbCache.get(origSrc);
      if (cached) {
        applySpineThumbUrl(imEl, cached);
        return;
      }
      const tmp = new Image();
      tmp.decoding = "async";
      tmp.onerror = () => {
        if (myShrinkGen !== window._shelfShrinkGen || !imEl.isConnected) return;
        applySpineThumbUrl(imEl, origSrc);
      };
      tmp.onload = () => {
        if (myShrinkGen !== window._shelfShrinkGen || !imEl.isConnected) return;
        const existingCached = window._shelfThumbCache.get(origSrc);
        if (existingCached) {
          applySpineThumbUrl(imEl, existingCached);
          return;
        }
        let cvSrc = null, cvH = null, cv = null;
        try {
          const tw = 144, th = 432, pad = 4;
          const sw = tw + pad * 2, sh = th + pad * 2;
          cvSrc = document.createElement("canvas");
          cvSrc.width = sw; cvSrc.height = sh;
          const cs = cvSrc.getContext("2d");
          cs.imageSmoothingEnabled = true;
          cs.imageSmoothingQuality = "high";
          const sc = Math.max(sw / (tmp.naturalWidth || 1), sh / (tmp.naturalHeight || 1));
          const dw = tmp.naturalWidth * sc;
          const dh = tmp.naturalHeight * sc;
          cs.drawImage(tmp, (sw - dw) * 0.5, (sh - dh) * 0.22, dw, dh);

          const taps = [
            [0, 1.0],
            [-1.6, 0.4074],
            [1.6, 0.2895],
            [-3.2, 0.1364],
            [3.2, 0.12],
          ];
          cvH = document.createElement("canvas");
          cvH.width = sw; cvH.height = sh;
          const ch = cvH.getContext("2d");
          for (let k = 0; k < taps.length; k++) {
            ch.globalAlpha = taps[k][1];
            ch.drawImage(cvSrc, taps[k][0], 0);
          }
          cv = document.createElement("canvas");
          cv.width = tw; cv.height = th;
          const c2 = cv.getContext("2d");
          for (let k = 0; k < taps.length; k++) {
            c2.globalAlpha = taps[k][1];
            c2.drawImage(cvH, -pad, -pad + taps[k][0]);
          }
          c2.globalAlpha = 1;

          const hGrad = c2.createLinearGradient(0, 0, tw, 0);
          hGrad.addColorStop(0, "rgba(255,255,255,0.22)");
          hGrad.addColorStop(0.14, "rgba(255,255,255,0)");
          hGrad.addColorStop(0.86, "rgba(0,0,0,0)");
          hGrad.addColorStop(1, "rgba(0,0,0,0.28)");
          c2.fillStyle = hGrad;
          c2.fillRect(0, 0, tw, th);
          const vGrad = c2.createLinearGradient(0, 0, 0, th);
          vGrad.addColorStop(0, "rgba(12,10,8,0.14)");
          vGrad.addColorStop(0.52, "rgba(12,10,8,0.34)");
          vGrad.addColorStop(1, "rgba(12,10,8,0.48)");
          c2.fillStyle = vGrad;
          c2.fillRect(0, 0, tw, th);
          releaseCanvas(cvSrc); cvSrc = null;
          releaseCanvas(cvH); cvH = null;
          cv.toBlob((blob) => {
            releaseCanvas(cv); cv = null;
            if (myShrinkGen !== window._shelfShrinkGen || !imEl.isConnected) return;
            if (!blob) {
              applySpineThumbUrl(imEl, origSrc);
              return;
            }
            let burl = window._shelfThumbCache.get(origSrc);
            if (!burl) {
              burl = URL.createObjectURL(blob);
              setShelfThumbCache(origSrc, burl);
            }
            applySpineThumbUrl(imEl, burl);
          }, "image/jpeg", 0.88);
        } catch {
          releaseCanvas(cvSrc);
          releaseCanvas(cvH);
          releaseCanvas(cv);
          if (myShrinkGen === window._shelfShrinkGen && imEl.isConnected) {
            applySpineThumbUrl(imEl, origSrc);
          }
        }
      };
      tmp.src = origSrc;
    };

    const drainShrinkQueue = () => {
      if (myShrinkGen !== window._shelfShrinkGen) {
        shrinkDraining = false;
        return;
      }
      if (typeof nori !== "undefined" && (nori.state === "walk" || nori.state === "run")) {
        window._shelfShrinkTimer = setTimeout(drainShrinkQueue, 60);
        return;
      }
      const batchEnd = Math.min(4, shrinkQueue.length);
      for (let i = 0; i < batchEnd; i++) {
        processSpineImg(shrinkQueue.shift());
      }
      if (shrinkQueue.length > 0) {
        window._shelfShrinkTimer = setTimeout(drainShrinkQueue, 28);
      } else {
        shrinkDraining = false;
      }
    };

    const hydrateShelfUnit = (unitEl) => {
      if (!unitEl || unitEl.dataset.hydrated === "1") return;
      unitEl.dataset.hydrated = "1";
      unitEl.querySelectorAll('.sp-cover-full img[data-orig-cov]:not([data-thumb-ready="1"])').forEach((imEl) => {
        shrinkQueue.push(imEl);
      });
      if (shrinkQueue.length && !shrinkDraining) {
        shrinkDraining = true;
        window._shelfShrinkTimer = setTimeout(drainShrinkQueue, 16);
      }
      unitEl.querySelectorAll("[data-shelf-id]").forEach((el) => {
        const s = seriesById.get(el.dataset.shelfId);
        if (!s) return;
        const cSrc = resolveImg(s.cover);
        if (!cSrc) return;
        const cKey = cSrc.length > 120 ? hashStringFast(cSrc) : cSrc;
        if (!dominantColorCache.has(cKey)) {
          extractDominantColor(cSrc, s.publisher).then((rgb) => {
            if (!el.isConnected) return;
            const pal = rgbToSpinePalette(rgb);
            el.style.setProperty("--sp-bg", pal.bg);
            el.style.setProperty("--sp-cap", pal.cap);
            el.style.setProperty("--sp-accent", pal.accent);
            el.style.setProperty("--sp-pill", pal.pill);
          });
        }
      });
    };

    const dehydrateShelfUnit = (unitEl) => {
      if (!unitEl || unitEl.dataset.hydrated !== "1") return;
      unitEl.dataset.detached = "1";
      unitEl.querySelectorAll(".sp-cover-full img").forEach((imEl) => {
        if (imEl.src && !imEl.dataset.pausedSrc) {
          imEl.dataset.pausedSrc = imEl.src;
          imEl.removeAttribute("src");
          imEl.style.visibility = "hidden";
        }
      });
    };

    const rehydrateShelfUnit = (unitEl) => {
      if (!unitEl) return;
      delete unitEl.dataset.detached;
      if (unitEl.dataset.hydrated !== "1") {
        hydrateShelfUnit(unitEl);
        return;
      }
      let needDrain = false;
      unitEl.querySelectorAll(".sp-cover-full img[data-paused-src]").forEach((imEl) => {
        const ps = imEl.dataset.pausedSrc;
        delete imEl.dataset.pausedSrc;
        const origSrc = imEl.dataset.origCov || "";
        if (origSrc && ps && ps.startsWith("blob:")) {
          const liveCached = window._shelfThumbCache instanceof Map ? window._shelfThumbCache.get(origSrc) : null;
          if (liveCached) {
            imEl.src = liveCached;
            imEl.style.visibility = "";
          } else {
            delete imEl.dataset.thumbReady;
            shrinkQueue.push(imEl);
            needDrain = true;
          }
          return;
        }
        if (ps) {
          imEl.src = ps;
          imEl.style.visibility = "";
        }
      });
      if (needDrain && !shrinkDraining) {
        shrinkDraining = true;
        window._shelfShrinkTimer = setTimeout(drainShrinkQueue, 16);
      }
    };

    const shelfUnits = [...container.querySelectorAll(".shelf-unit")];
    const useVirtualDetach = shelfUnits.length > 6;
    if (typeof IntersectionObserver === "function" && shelfUnits.length > 3) {
      const obs = new IntersectionObserver(
        (entries) => {
          if (myShrinkGen !== window._shelfShrinkGen) {
            obs.disconnect();
            return;
          }
          entries.forEach((en) => {
            if (en.isIntersecting) {
              rehydrateShelfUnit(en.target);
              if (!useVirtualDetach) obs.unobserve(en.target);
            } else if (useVirtualDetach) {
              dehydrateShelfUnit(en.target);
            }
          });
        },
        { rootMargin: useVirtualDetach ? "900px 0px" : "700px 0px" }
      );
      window._shelfUnitObserver = obs;
      shelfUnits.forEach((u) => obs.observe(u));
    } else {
      shelfUnits.forEach(hydrateShelfUnit);
    }

    return;
  } else {
    const hasAnyCover = list.some((s) => Boolean(resolveImg(s.cover)));
    const editOn = bookListCropEditMode && hasAnyCover;
    const barHtml = hasAnyCover
      ? `<div class="list-pos-bar">
           <span>${editOn ? "Kéo thanh trượt từng dòng để chỉnh góc ảnh" : `${list.length} ${unitLabel} · ${totalVols} tập`}</span>
           <button type="button" class="btn btn-pos-toggle ${editOn ? "btn-primary" : ""}" id="toggleBookPosEditBtn">${editOn ? "✓ Xong" : "Chỉnh góc ảnh"}</button>
         </div>`
      : "";
    container.innerHTML = `${barHtml}<div class="book-list">${list
      .map((s, idx) => {
        const vols = getAllSeriesVolumes(s);
        const secCount = (s.sections || []).length;
        const spent = vols.reduce((a, v) => a + (Number(v.paidPrice) || 0), 0);
        const coverSrc = resolveImg(s.cover);
        const posY = getCoverPosY(s);
        const volSumHtml = getSeriesVolSummaryHtml(s);
        const rowHtml = `
          <div class="book-row ${!skipAnim && idx < 18 ? "fx-card-in" : ""} ${coverSrc ? "has-bg-cover" : ""} ${editOn && coverSrc ? "is-pos-editing" : ""}" ${!skipAnim && idx < 18 ? `style="--stagger:${idx}"` : ""} data-id="${esc(s.id)}">
            ${coverSrc ? `<div class="row-bg-cover"><img src="${esc(coverSrc)}" style="object-position:center ${posY}%;" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" /></div>` : ""}
            <div style="min-width:0;">
              <div class="row-text-scrim">
                <div style="font-weight:600; display:flex; align-items:center; gap:5px; min-width:0;"><span style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(s.title)}</span>${isSeriesFull(s) ? `<span class="hanko-inline">FULL</span>` : ""}</div>
                <div class="small-muted" style="margin-top:2px;" data-row-meta>${esc(s.publisher)}${s.distributor ? ` · ${esc(s.distributor)}` : ""} · ${esc(s.category)} · ${secCount} mục</div>
                ${volSumHtml ? `<div class="vol-summary-line mono" data-row-volsum>${volSumHtml}</div>` : `<div class="vol-summary-line mono" data-row-volsum style="display:none;"></div>`}
              </div>
            </div>
            <div class="row-text-scrim is-right" style="text-align:right; align-items:flex-end;">
              <div class="mono" style="font-size:12.5px; font-weight:600;" data-row-vols>${vols.length} tập</div>
              <div class="mono small-muted" data-row-spent>${fmtMoney(spent)}</div>
            </div>
          </div>`;
        if (editOn && coverSrc) {
          return `
            <div class="row-pos-group">
              ${rowHtml}
              <div class="row-pos-ctrl" data-pos-ctrl="1">
                <span class="row-pos-lbl mono" data-pos-val="${esc(s.id)}">${posY}%</span>
                <input type="range" class="row-pos-slider" min="0" max="100" value="${posY}" data-pos-series="${esc(s.id)}" aria-label="Chỉnh góc ảnh ${esc(s.title)}" />
                <button type="button" class="row-pos-reset" data-pos-reset="${esc(s.id)}" title="Về mặc định 25%">↺</button>
              </div>
            </div>`;
        }
        return rowHtml;
      })
      .join("")}</div>`;

    const togglePosBtn = container.querySelector("#toggleBookPosEditBtn");
    if (togglePosBtn) {
      togglePosBtn.addEventListener("click", () => {
        bookListCropEditMode = !bookListCropEditMode;
        SFX.filter();
        renderBooks();
      });
    }

    if (savedScrollY !== null && savedScrollY > 0) {
      requestAnimationFrame(() => window.scrollTo(0, savedScrollY));
    }
    if (editOn) {
      container.querySelectorAll("[data-pos-ctrl]").forEach((ctrl) => {
        ctrl.addEventListener("click", (e) => e.stopPropagation());
        ctrl.addEventListener("pointerdown", (e) => e.stopPropagation());
      });
      container.querySelectorAll("[data-pos-series]").forEach((slider) => {
        const sid = slider.dataset.posSeries;
        const grp = slider.closest(".row-pos-group");
        const img = grp ? grp.querySelector(".row-bg-cover img") : null;
        const lbl = grp ? grp.querySelector(`[data-pos-val="${sid}"]`) : null;
        slider.addEventListener("input", () => {
          const val = Math.max(0, Math.min(100, Math.round(Number(slider.value) || 0)));
          if (img) img.style.objectPosition = `center ${val}%`;
          if (lbl) lbl.textContent = `${val}%`;
        });
        slider.addEventListener("change", () => {
          const val = Math.max(0, Math.min(100, Math.round(Number(slider.value) || 0)));
          const item = state.series.find((x) => x.id === sid);
          if (item) {
            item.coverPosY = val;
            saveState();
            if (typeof renderMerch === "function") renderMerch();
            SFX.filter();
          }
        });
      });
      container.querySelectorAll("[data-pos-reset]").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          const sid = btn.dataset.posReset;
          const grp = btn.closest(".row-pos-group");
          const img = grp ? grp.querySelector(".row-bg-cover img") : null;
          const lbl = grp ? grp.querySelector(`[data-pos-val="${sid}"]`) : null;
          const slider = grp ? grp.querySelector(`[data-pos-series="${sid}"]`) : null;
          if (img) img.style.objectPosition = "center 25%";
          if (lbl) lbl.textContent = "25%";
          if (slider) slider.value = "25";
          const item = state.series.find((x) => x.id === sid);
          if (item) {
            item.coverPosY = 25;
            saveState();
            if (typeof renderMerch === "function") renderMerch();
            SFX.filter();
          }
        });
      });
    }
  }

}
(function bindBooksContainerDelegation() {
  const container = document.getElementById("booksContainer");
  if (!container || container.dataset.delegated) return;
  container.dataset.delegated = "1";
  container.addEventListener("click", (e) => {
    if (
      document.body.classList.contains("is-modal-open") ||
      modalBackdrop.classList.contains("open") ||
      modalBackdrop.classList.contains("closing") ||
      performance.now() - lastModalCloseAt < 520 ||
      performance.now() - lastModalStepAt < 380
    ) {
      return;
    }
    const shelfBtn = e.target.closest("[data-shelf-id]");
    if (shelfBtn && container.contains(shelfBtn)) {
      if (shelfBtn.classList.contains("pulled")) return;
      const sid = shelfBtn.dataset.shelfId;
      if (!sid) return;
      SFX.shelfPull();
      shelfBtn.classList.add("pulled");
      setTimeout(() => {
        if (
          document.body.classList.contains("is-modal-open") ||
          modalBackdrop.classList.contains("open") ||
          modalBackdrop.classList.contains("closing") ||
          performance.now() - lastModalCloseAt < 520
        ) {
          shelfBtn.classList.remove("pulled");
          return;
        }
        openSeriesDetail(sid);
        setTimeout(() => shelfBtn.classList.remove("pulled"), 140);
      }, 120);
      return;
    }
    const cardEl = e.target.closest("[data-id]");
    if (cardEl && container.contains(cardEl)) {
      if (state.bookView === "list" && bookListCropEditMode) return;
      SFX.openBook();
      openSeriesDetail(cardEl.dataset.id);
    }
  });
})();
// Helper đọc từng dòng khi Nhập nhanh nhiều bộ từ danh sách
// Hỗ trợ linh hoạt:
//   "Chainsaw Man"
//   "Chainsaw Man - 16 tập" / "Chainsaw Man (1-16)"
//   "Chainsaw Man | 1-16 | 45000"
//   "Chainsaw Man | Kim Đồng | 1-16 | 45000 | 15"
function parseBatchSeriesLines(rawText, defaults) {
  const lines = (rawText || "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const pubMap = {};
  const activePubs = getAllPublishers().filter((p) => normVN(p) !== normVN("Khác"));
  activePubs.forEach((p) => {
    const k = normVN(p);
    if (!k) return;
    pubMap[k] = p;
    pubMap["nxb " + k] = p;
    if (k === "kim dong") pubMap["kim"] = p;
    else if (k === "nha nam") pubMap["nn"] = p;
    else if (k === "tu xuat ban") pubMap["txb"] = p;
  });
  const parsePub = (str) => {
    const k = normVN(str);
    return pubMap[k] || null;
  };
  const parseRange = (str) => {
    const s = (str || "").trim();
    let m = s.match(/^(\d+)\s*[-–~]\s*(\d+)$/);
    if (m) {
      const a = Math.max(1, Number(m[1]));
      const b = Math.max(1, Number(m[2]));
      return { from: Math.min(a, b), to: Math.max(a, b) };
    }
    m = s.match(/^(\d+)\s*(?:tập|tap|q|quyển|quyen|vol)?$/i);
    if (m && Number(m[1]) >= 1 && Number(m[1]) <= 300) {
      return { from: 1, to: Number(m[1]) };
    }
    return null;
  };

  const parsed = [];
  for (const line of lines) {
    let title = line;
    let publisher = defaults.publisher;
    let from = defaults.defaultFrom;
    let to = defaults.defaultTo;
    let coverPrice = defaults.coverPrice;
    let discount = defaults.discount;

    if (line.includes("|")) {
      const parts = line.split("|").map((p) => p.trim()).filter(Boolean);
      title = parts[0] || "";
      let hasRangeFromLine = false;
      let hasPriceFromLine = false;
      for (let i = 1; i < parts.length; i++) {
        const p = parts[i];
        const maybePub = parsePub(p);
        if (maybePub) {
          publisher = maybePub;
          continue;
        }
        if (/^\d{1,3}\s*%$/.test(p)) {
          discount = Math.min(100, Math.max(0, Number(p.replace("%", "").trim())));
          continue;
        }
        const isExplicitRange = /[-–~]|tập|tap|q|quyển|quyen|vol/i.test(p);
        const plainNum = /^\d+$/.test(p) ? Number(p) : NaN;
        if ((hasRangeFromLine || hasPriceFromLine) && !isExplicitRange && Number.isFinite(plainNum) && plainNum <= 100) {
          discount = plainNum;
          continue;
        }
        const rng = parseRange(p);
        if (rng && (isExplicitRange || (Number.isFinite(plainNum) && plainNum <= 300))) {
          from = rng.from;
          to = Math.max(rng.from, rng.to);
          hasRangeFromLine = true;
          continue;
        }
        const digits = Number(p.replace(/[^\d]/g, ""));
        if (digits >= 1000) {
          coverPrice = digits;
          hasPriceFromLine = true;
        }
      }
    } else {
      // Cú pháp tự nhiên không cần dấu |:
      // "Chainsaw Man (1-16)", "Chainsaw Man - 16 tập", "Chainsaw Man 1-16"
      let m = line.match(/^(.*?)\s*[\(\[]\s*(\d+)\s*[-–~]\s*(\d+)\s*[\)\]]\s*$/);
      if (m) {
        title = m[1].trim();
        const a = Math.max(1, Number(m[2]));
        const b = Math.max(1, Number(m[3]));
        from = Math.min(a, b);
        to = Math.max(a, b);
      } else {
        m = line.match(/^(.*?)\s*[-–:,]?\s*(\d+)\s*[-–~]\s*(\d+)\s*(?:tập|tap|vol)?$/i);
        if (m && m[1].trim().length >= 2) {
          title = m[1].trim();
          const a = Math.max(1, Number(m[2]));
          const b = Math.max(1, Number(m[3]));
          from = Math.min(a, b);
          to = Math.max(a, b);
        } else {
          m = line.match(/^(.*?)\s*[-–:,(\s]+(\d+)\s*(?:tập|tap|quyển|quyen)\)?$/i);
          if (m && m[1].trim().length >= 2) {
            title = m[1].trim();
            from = 1;
            to = Math.max(1, Number(m[2]));
          }
        }
      }
    }

    if (!title) continue;
    const volCount = from && to && to >= from ? Math.min(150, to - from + 1) : 0;
    const paidPerVol = Math.round(coverPrice * (1 - discount / 100));
    parsed.push({
      title,
      publisher,
      from: volCount ? from : 0,
      to: volCount ? from + volCount - 1 : 0,
      volCount,
      coverPrice,
      discount,
      paidPerVol,
      totalPaid: paidPerVol * volCount,
    });
  }
  return parsed;
}
async function openSeriesForm(existingId = null, initialMode = "single") {
  const modalTok = claimModalOpenToken();
  const s = existingId ? state.series.find((x) => x.id === existingId) : null;
  if (s?.cover) {
    await ensureImgKeysLoaded([s.cover]);
    if (!isModalOpenTokenCurrent(modalTok)) return;
  }
  let currentCoverRef = s?.cover || "";
  let currentCover = resolveImg(currentCoverRef);
  let currentCoverPosY = getCoverPosY(s);
  const last = { ...DEFAULT_STATE.lastEntry, ...(state.lastEntry || {}) };
  const defCat = s
    ? findCanonicalBookCategory(s.category)
    : filters.bookGroup !== "all"
    ? findCanonicalBookCategory(filters.bookGroup)
    : findCanonicalBookCategory(last.category);
  const defPub = s ? s.publisher : getSafeDefaultPublisher();
  const defDist = s ? (s.distributor || "") : "";
  const defSecName = last.sectionName || "Bản thường";
  const isCreate = !s;

  const modeSwitchHtml = isCreate
    ? `<div class="scope-switch" id="addSeriesModeSwitch" style="margin-bottom:12px;">
         <button type="button" class="${initialMode === "single" ? "active" : ""}" data-smode="single">Nhập 1 bộ (đủ tập)</button>
         <button type="button" class="${initialMode === "batch" ? "active" : ""}" data-smode="batch">Nhập nhiều bộ nhanh</button>
       </div>`
    : "";

  const quickVolBlockHtml = isCreate
    ? `<div class="quick-box">
         <div class="quick-box-head">
           <span class="quick-box-title">Nhập luôn Mục & Tập (tuỳ chọn)</span>
           <label style="display:inline-flex; align-items:center; gap:5px; font-size:12px; margin:0; cursor:pointer;">
             <input type="checkbox" id="quickVolEnable" checked style="width:15px; height:15px;" />
             <span>Thêm tập ngay</span>
           </label>
         </div>
         <div id="quickVolFields" class="form-grid" style="gap:9px;">
           <div class="field">
             <label>Tên mục</label>
             <input name="quickSecName" id="quickSecNameInput" value="${esc(defSecName)}" placeholder="VD: Bản thường, Boxset, Limited..." />
             <div class="preset-chips" id="quickSecPresets">
               ${["Bản thường", "Light Novel", "Limited", "Boxset", "Artbook", "Bìa cứng"]
                 .map((p) => `<button type="button" class="preset-chip" data-qsec="${esc(p)}">${esc(p)}</button>`)
                 .join("")}
             </div>
           </div>
           <div class="form-row-2">
             <div class="field">
               <label>Từ tập</label>
               <input name="quickFrom" id="quickFromIn" type="number" min="1" value="1" />
             </div>
             <div class="field">
               <label>Đến tập</label>
               <input name="quickTo" id="quickToIn" type="number" min="1" value="1" />
             </div>
           </div>
           <div class="form-row-2">
             <div class="field">
               <label id="quickCoverPriceLabel">Giá bìa / tập (VNĐ)</label>
               <input name="quickCoverPrice" id="quickCoverPriceIn" type="number" min="0" value="${last.coverPrice ?? 35000}" />
             </div>
             <div class="field">
               <label>Chiết khấu (%)</label>
               <input name="quickDiscount" id="quickDiscountIn" type="number" min="0" max="100" value="${last.discount ?? 15}" />
             </div>
           </div>
           <div class="ck-row" id="quickCkRow">
             ${CK_PRESETS.map((pct) => `<button type="button" class="ck-btn mono" data-sck="${pct}">-${pct}%</button>`).join("")}
           </div>
           <div class="field">
             <label>Ngày mua (đồng bộ Kỷ niệm)</label>
             <input name="quickDate" id="quickDateIn" type="date" value="${todayISO()}" />
           </div>
           <label class="check-inline">
             <input type="checkbox" id="quickLegacyChk" />
             <span>Mua từ trước (không tính vào hạn mức tháng này)</span>
           </label>
           <div class="small-muted mono" id="quickVolSummary"></div>
         </div>
       </div>`
    : "";

  const singleFormHtml = `
    <form id="seriesForm" class="form-grid" style="${initialMode === "batch" && isCreate ? "display:none;" : ""}">
      <div class="field">
        <label>Tên bộ truyện / Đầu sách *</label>
        <input name="title" id="seriesTitleInput" required value="${esc(s?.title || "")}" placeholder="VD: Dungeon Meshi, Chainsaw Man, Rừng Na Uy..." />
      </div>
      <div class="form-row-2">
        <div class="field">
          <label>Tác giả (tuỳ chọn)</label>
          <input name="author" id="seriesAuthorInput" value="${esc(s?.author || "")}" placeholder="VD: Tatsuki Fujimoto..." />
        </div>
        <div class="field">
          <label>Danh mục / Ngăn kệ</label>
          ${renderBookCategorySelectFieldHtml({ name: "category", id: "seriesCatSel", selected: defCat })}
        </div>
      </div>
      <div class="form-row-2">
        <div class="field">
          <label>Nhà xuất bản</label>
          ${renderPublisherSelectFieldHtml({ name: "publisher", id: "seriesPubSel", selected: defPub })}
        </div>
        <div class="field">
          <label>Nhà phát hành (tuỳ chọn)</label>
          ${renderDistributorSelectFieldHtml({ name: "distributor", id: "seriesDistSel", selected: defDist })}
        </div>
      </div>
      <div class="field">
        <label>Nhãn trên gáy sách (chế độ Kệ)</label>
        <input type="hidden" name="spineLabelMode" id="seriesSpineModeIn" value="${s?.spineLabelMode === "dist" ? "dist" : "pub"}" />
        <div class="scope-switch" id="seriesSpineModeSwitch" style="margin-bottom:0;">
          <button type="button" class="${s?.spineLabelMode !== "dist" ? "active" : ""}" data-spmode="pub" id="seriesSpPubBtn">Hiện NXB</button>
          <button type="button" class="${s?.spineLabelMode === "dist" ? "active" : ""}" data-spmode="dist" id="seriesSpDistBtn">Hiện NPH</button>
        </div>
      </div>
      <div class="form-row-2">
        <div class="field">
          <label>Trạng thái theo dõi</label>
          <select name="status">
            ${["Đang theo", "Đã full", "Tạm ngưng"]
              .map((st) => `<option value="${st}" ${s?.status === st ? "selected" : ""}>${st}</option>`)
              .join("")}
          </select>
        </div>
        <div class="field">
          <label>Tổng số tập bộ (tuỳ chọn)</label>
          <input name="totalVolumes" type="number" min="0" value="${s?.totalVolumes ? esc(s.totalVolumes) : ""}" placeholder="VD: 20 (tự đóng dấu FULL)" />
        </div>
      </div>
      ${quickVolBlockHtml}
      <div class="field">
        <label>Ảnh bìa đại diện (tuỳ chọn)</label>
        <div class="cover-preview-wrap">
          <div class="cover-preview" id="coverPreviewBox">
            ${currentCover ? `<img src="${esc(currentCover)}" alt="" referrerpolicy="no-referrer" />` : "Bìa chữ"}
          </div>
          <div style="flex:1; min-width:0; display:flex; flex-direction:column; gap:6px;">
            <label class="bai-dropzone bai-dropzone-sm">
              <span class="dz-title">Kéo & thả ảnh vào đây</span>
              <span class="dz-sub">Hoặc chạm để chọn ảnh bìa</span>
              <input type="file" id="coverFileInput" accept="image/*" style="display:none;" />
            </label>
            <div style="display:flex; flex-wrap:wrap; gap:6px;">
              <button type="button" class="btn btn-sm btn-danger" id="clearCoverBtn" style="${currentCover ? "" : "display:none;"}">Xoá ảnh</button>
              <button type="button" class="btn btn-sm" id="undoCoverBtn" style="display:none;">Hoàn tác ảnh</button>
            </div>
          </div>
        </div>
        <div class="row-pos-editor" id="seriesCoverPosWrap" style="${currentCover ? "" : "display:none;"}">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:5px;">
            <span class="small-muted" style="font-size:11px; font-weight:600;">Góc ảnh khi xem dạng Dòng (kéo trực tiếp hoặc trượt)</span>
            <span class="mono small-muted" id="seriesCoverPosVal">${currentCoverPosY}%</span>
          </div>
          <div class="row-pos-preview has-bg-cover" id="seriesCoverPosPreview">
            <div class="row-bg-cover"><img id="seriesCoverPosImg" src="${esc(currentCover)}" style="object-position:center ${currentCoverPosY}%;" alt="" /></div>
            <div class="row-text-scrim" style="min-width:0;">
              <div id="seriesCoverPosTitle" style="font-weight:600; font-size:13px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(s?.title || "Tên bộ truyện")}</div>
              <div class="small-muted" style="font-size:11px;">Kéo lên/xuống để chọn góc ảnh</div>
            </div>
          </div>
          <div class="row-pos-editor-bar">
            <span class="small-muted">Trên</span>
            <input type="range" id="seriesCoverPosSlider" min="0" max="100" value="${currentCoverPosY}" />
            <span class="small-muted">Dưới</span>
            <button type="button" class="btn btn-sm" id="seriesCoverPosReset" style="height:24px; font-size:11px; padding:0 7px;">Mặc định</button>
          </div>
        </div>
      </div>
      <div class="field">
        <label>Ghi chú</label>
        <textarea name="note" placeholder="Bản in, bọc plastic, chỗ hay mua...">${esc(s?.note || "")}</textarea>
      </div>
      <div class="modal-actions" style="justify-content:space-between; flex-wrap:wrap;">
        <div>
          ${isCreate ? `<button type="button" class="btn btn-sm" id="saveAndNextSeriesBtn">Lưu & Nhập bộ tiếp</button>` : `<button type="button" class="btn btn-sm" id="cancelSeriesBtn">Huỷ</button>`}
        </div>
        <div style="display:flex; gap:8px;">
          ${isCreate ? `<button type="button" class="btn btn-sm" id="cancelSeriesBtn">Huỷ</button>` : ""}
          <button type="submit" class="btn btn-sm btn-primary">${s ? "Lưu thay đổi" : "Lưu & Mở bộ"}</button>
        </div>
      </div>
    </form>`;

  const batchFormHtml = isCreate
    ? `<form id="batchSeriesForm" class="form-grid" style="${initialMode === "batch" ? "" : "display:none;"}">
         <div class="small-muted">
           Mỗi dòng là 1 bộ truyện/sách — dán từ Ghi chú iPhone hoặc gõ nhanh. Hỗ trợ:<br/>
           <code>Chainsaw Man - 16 tập</code> · <code>Vagabond (1-12)</code> · <code>Rừng Na Uy</code><br/>
           Hoặc đủ cột: <code>Tên bộ | NXB | 1-10 | 45000 | 15</code>
         </div>
         <div class="field">
           <label>Danh sách bộ truyện / sách *</label>
           <textarea class="bulk-textarea" id="batchLinesInput" placeholder="Chainsaw Man - 16 tập&#10;Dungeon Meshi (1-14)&#10;JoJo Phần 1 | Kim Đồng | 1-3 | 120000 | 15&#10;Rừng Na Uy"></textarea>
         </div>
         <div class="form-row-2">
           <div class="field">
             <label>NXB mặc định</label>
             ${renderPublisherSelectFieldHtml({ name: "", id: "batchPubSel", selected: defPub })}
           </div>
           <div class="field">
             <label>Nhà phát hành mặc định</label>
             ${renderDistributorSelectFieldHtml({ name: "", id: "batchDistSel", selected: "" })}
           </div>
         </div>
         <div class="form-row-2">
           <div class="field">
             <label>Danh mục mặc định</label>
             ${renderBookCategorySelectFieldHtml({ name: "", id: "batchCatSel", selected: defCat })}
           </div>
           <div class="field">
             <label>Tên mục mặc định</label>
             <input id="batchSecInput" value="${esc(defSecName)}" placeholder="Bản thường" />
           </div>
         </div>
         <div class="field">
           <label>Số tập mặc định (khi dòng chỉ ghi tên)</label>
           <input id="batchDefVols" type="number" min="0" value="1" />
         </div>
         <div class="form-row-2">
           <div class="field">
             <label>Giá bìa mặc định / tập</label>
             <input id="batchDefPrice" type="number" min="0" value="${last.coverPrice ?? 35000}" />
           </div>
           <div class="field">
             <label>Chiết khấu mặc định (%)</label>
             <input id="batchDefCk" type="number" min="0" max="100" value="${last.discount ?? 15}" />
           </div>
         </div>
         <div class="ck-row" id="batchCkRow">
           ${CK_PRESETS.map((pct) => `<button type="button" class="ck-btn mono" data-batchck="${pct}">-${pct}%</button>`).join("")}
         </div>
         <div class="field">
           <label>Ngày mua mặc định (đồng bộ Kỷ niệm)</label>
           <input id="batchDateIn" type="date" value="${todayISO()}" />
         </div>
         <label class="check-inline">
           <input type="checkbox" id="batchLegacyChk" checked />
           <span>Mua từ trước (không tính vào hạn mức tháng này)</span>
         </label>
         <div class="boxset-hint mono" id="batchPreviewSummary">Gõ hoặc dán danh sách ở trên để xem trước.</div>
         <div class="modal-actions">
           <button type="button" class="btn btn-sm" id="cancelBatchBtn">Huỷ</button>
           <button type="submit" class="btn btn-sm btn-primary" id="submitBatchBtn">Nhập tất cả vào tủ</button>
         </div>
       </form>`
    : "";

  openModal(s ? "Sửa đầu sách" : "Thêm đầu sách", modeSwitchHtml + singleFormHtml + batchFormHtml, (body) => {
    const singleForm = body.querySelector("#seriesForm");
    const batchForm = body.querySelector("#batchSeriesForm");
    const spModeIn = body.querySelector("#seriesSpineModeIn");
    const spModeSwitch = body.querySelector("#seriesSpineModeSwitch");
    const spPubBtn = body.querySelector("#seriesSpPubBtn");
    const spDistBtn = body.querySelector("#seriesSpDistBtn");
    const sPubSelEl = body.querySelector("#seriesPubSel");
    const sDistSelEl = body.querySelector("#seriesDistSel");

    const syncSpineSwitchLabels = () => {
      if (!spPubBtn || !spDistBtn || !sPubSelEl || !sDistSelEl) return;
      let curPub = sPubSelEl.value;
      if (curPub === "__custom__") {
        const ci = sPubSelEl.closest("[data-pub-wrap]")?.querySelector("[data-pub-custom-input]");
        curPub = (ci?.value || "").trim() || "Khác";
      }
      let curDist = sDistSelEl.value;
      if (curDist === "__custom__") {
        const ci = sDistSelEl.closest("[data-dist-wrap]")?.querySelector("[data-dist-custom-input]");
        curDist = (ci?.value || "").trim();
      }
      spPubBtn.textContent = `Hiện NXB (${getPublisherSpineAbbr(curPub)})`;
      spDistBtn.textContent = curDist ? `Hiện NPH (${getPublisherSpineAbbr(curDist)})` : "Hiện NPH (chưa chọn)";
    };

    wirePublisherSelectField(singleForm, syncSpineSwitchLabels);
    wireDistributorSelectField(singleForm, syncSpineSwitchLabels);
    wireBookCategorySelectField(singleForm);
    const sPubCustomIn = sPubSelEl?.closest("[data-pub-wrap]")?.querySelector("[data-pub-custom-input]");
    if (sPubCustomIn) sPubCustomIn.addEventListener("input", syncSpineSwitchLabels);
    const sDistCustomIn = sDistSelEl?.closest("[data-dist-wrap]")?.querySelector("[data-dist-custom-input]");
    if (sDistCustomIn) sDistCustomIn.addEventListener("input", syncSpineSwitchLabels);
    if (spModeSwitch && spModeIn) {
      spModeSwitch.addEventListener("click", (e) => {
        const btn = e.target.closest("button[data-spmode]");
        if (!btn) return;
        const mode = btn.dataset.spmode === "dist" ? "dist" : "pub";
        spModeIn.value = mode;
        spModeSwitch.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b === btn));
        SFX.filter();
        if (mode === "dist" && sDistSelEl && !sDistSelEl.value) {
          showToast("Chọn thêm Nhà phát hành ở trên để hiện lên gáy sách nhé.");
        }
      });
    }
    syncSpineSwitchLabels();
    const previewBox = body.querySelector("#coverPreviewBox");
    const clearBtn = body.querySelector("#clearCoverBtn");

    // Mode switch (1 bộ vs Nhập nhiều bộ)
    const modeSwitch = body.querySelector("#addSeriesModeSwitch");
    if (modeSwitch) {
      modeSwitch.addEventListener("click", (e) => {
        const btn = e.target.closest("button[data-smode]");
        if (!btn) return;
        const isBatch = btn.dataset.smode === "batch";
        modeSwitch.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b === btn));
        singleForm.style.display = isBatch ? "none" : "grid";
        if (batchForm) batchForm.style.display = isBatch ? "grid" : "none";
      });
    }

    const posWrap = body.querySelector("#seriesCoverPosWrap");
    const posPreview = body.querySelector("#seriesCoverPosPreview");
    const posImg = body.querySelector("#seriesCoverPosImg");
    const posSlider = body.querySelector("#seriesCoverPosSlider");
    const posValEl = body.querySelector("#seriesCoverPosVal");
    const posTitleEl = body.querySelector("#seriesCoverPosTitle");
    const posResetBtn = body.querySelector("#seriesCoverPosReset");
    const titleInpEl = body.querySelector("#seriesTitleInput");

    const syncSeriesPosUI = (val) => {
      currentCoverPosY = Math.max(0, Math.min(100, Math.round(Number(val) || 0)));
      if (posImg) posImg.style.objectPosition = `center ${currentCoverPosY}%`;
      if (posSlider) posSlider.value = String(currentCoverPosY);
      if (posValEl) posValEl.textContent = `${currentCoverPosY}%`;
    };

    if (posSlider) {
      posSlider.addEventListener("input", () => syncSeriesPosUI(posSlider.value));
    }
    if (posResetBtn) {
      posResetBtn.addEventListener("click", () => { SFX.filter(); syncSeriesPosUI(25); });
    }
    if (titleInpEl && posTitleEl) {
      titleInpEl.addEventListener("input", () => {
        posTitleEl.textContent = titleInpEl.value.trim() || "Tên bộ truyện";
      });
    }
    if (posPreview) {
      let dragStartY = 0;
      let dragStartPos = currentCoverPosY;
      let dragging = false;
      posPreview.addEventListener("pointerdown", (e) => {
        dragging = true;
        dragStartY = e.clientY;
        dragStartPos = currentCoverPosY;
        posPreview.setPointerCapture?.(e.pointerId);
      });
      posPreview.addEventListener("pointermove", (e) => {
        if (!dragging) return;
        const dy = e.clientY - dragStartY;
        syncSeriesPosUI(dragStartPos - dy * 0.75);
      });
      const endDrag = () => { dragging = false; };
      posPreview.addEventListener("pointerup", endDrag);
      posPreview.addEventListener("pointercancel", endDrag);
    }

    const setPreview = (refOrUrl) => {
      currentCoverRef = refOrUrl || "";
      currentCover = resolveImg(currentCoverRef);
      previewBox.innerHTML = currentCover
        ? `<img src="${esc(currentCover)}" alt="" referrerpolicy="no-referrer" />`
        : "Bìa chữ";
      clearBtn.style.display = currentCover ? "" : "none";
      if (posWrap) posWrap.style.display = currentCover ? "" : "none";
      if (posImg) posImg.src = currentCover || "";
    };

    const undoCoverBtn = body.querySelector("#undoCoverBtn");
    let clearedCoverBackup = "";

    body.querySelector("#cancelSeriesBtn").addEventListener("click", async () => {
      if (!(await checkModalDiscardConfirmed())) return;
      if (s) openSeriesDetail(s.id);
      else closeModal();
    });
    clearBtn.addEventListener("click", () => {
      if (currentCoverRef) clearedCoverBackup = currentCoverRef;
      setPreview("");
      SFX.del();
      if (undoCoverBtn && clearedCoverBackup) undoCoverBtn.style.display = "";
      showToast("Đã xoá ảnh bìa — bấm 'Hoàn tác ảnh' nếu lỡ tay.");
    });

    if (undoCoverBtn) {
      undoCoverBtn.addEventListener("click", () => {
        if (!clearedCoverBackup) return;
        setPreview(clearedCoverBackup);
        clearedCoverBackup = "";
        undoCoverBtn.style.display = "none";
        SFX.undo();
        showToast("Đã khôi phục ảnh bìa.");
      });
    }

    body.querySelector("#coverFileInput").addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (!file) return;
      const cropped = await openImageCropper(file, { ratio: 2 / 3, maxW: 760, maxH: 1140, quality: 0.85, title: "Cắt ảnh bìa" });
      if (cropped) {
        setPreview(cropped);
        if (undoCoverBtn) undoCoverBtn.style.display = "none";
      }
    });

    // Quick Volume block inside Single Series Form
    const qEnable = body.querySelector("#quickVolEnable");
    const qFields = body.querySelector("#quickVolFields");
    const qSecIn = body.querySelector("#quickSecNameInput");
    const qFromIn = body.querySelector("#quickFromIn");
    const qToIn = body.querySelector("#quickToIn");
    const qPriceIn = body.querySelector("#quickCoverPriceIn");
    const qDiscIn = body.querySelector("#quickDiscountIn");
    const qCkRow = body.querySelector("#quickCkRow");
    const qDateIn = body.querySelector("#quickDateIn");
    const qSummary = body.querySelector("#quickVolSummary");
    let quickDateTouched = false;
    if (qDateIn) qDateIn.addEventListener("change", () => { quickDateTouched = true; });

    const updateQuickVolPreview = () => {
      if (!qEnable || !qFields) return;
      qFields.style.display = qEnable.checked ? "grid" : "none";
      if (!qEnable.checked) return;
      const f = Math.round(Number(qFromIn.value) || 0);
      const t = Math.round(Number(qToIn.value) || 0);
      const cp = Math.max(0, Number(qPriceIn.value) || 0);
      const d = Math.min(100, Math.max(0, Number(qDiscIn.value) || 0));
      qCkRow.querySelectorAll(".ck-btn").forEach((b) => {
        b.classList.toggle("active", Number(b.dataset.sck) === d);
      });
      const count = t - f + 1;
      if (count < 1) {
        qSummary.textContent = "Đến tập phải >= Từ tập.";
        return;
      }
      const paid = Math.round(cp * (1 - d / 100));
      qSummary.textContent = `Tạo mục "${qSecIn.value.trim() || "Bản thường"}" gồm ${count} tập · ${fmtMoney(paid)}/tập (Tổng ${fmtMoney(paid * count)})`;
    };

    if (qEnable) {
      qEnable.addEventListener("change", updateQuickVolPreview);
      [qSecIn, qFromIn, qToIn, qPriceIn, qDiscIn].forEach((el) => el.addEventListener("input", updateQuickVolPreview));
      body.querySelectorAll("#quickSecPresets [data-qsec]").forEach((btn) => {
        btn.addEventListener("click", () => {
          qSecIn.value = btn.dataset.qsec;
          updateQuickVolPreview();
        });
      });
      qCkRow.querySelectorAll(".ck-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          qDiscIn.value = btn.dataset.sck;
          updateQuickVolPreview();
        });
      });
      updateQuickVolPreview();
    }

    const handleSaveSingle = (continueAdding) => {
      if (!singleForm.reportValidity()) return;
      const fd = new FormData(singleForm);
      const title = fd.get("title").trim();
      if (!title) return;
      const publisher = resolvePublisherSelectValue(body.querySelector("#seriesPubSel"), "Khác");
      const distributor = resolveDistributorSelectValue(body.querySelector("#seriesDistSel"));
      const category = resolveBookCategorySelectValue(body.querySelector("#seriesCatSel"));

      const spineLabelMode = fd.get("spineLabelMode") === "dist" && distributor ? "dist" : "pub";

      if (s) {
        pushUndo(`sửa "${s.title}"`);
        s.title = title;
        s.author = (fd.get("author") || "").trim();
        s.publisher = publisher;
        s.distributor = distributor;
        s.spineLabelMode = spineLabelMode;
        s.category = category;
        s.status = fd.get("status");
        s.totalVolumes = Math.max(0, Math.round(Number(fd.get("totalVolumes")) || 0));
        s.note = fd.get("note").trim();
        s.cover = currentCoverRef;
        s.coverPosY = currentCoverPosY;
        saveState();
        renderBooks();
        renderMerch();
        renderNews();
        renderSpending();
        openSeriesDetail(s.id);
        showToast("Đã cập nhật đầu sách.", { undoable: true });
        return;
      }

      let quickF = 1;
      let quickT = 1;
      if (qEnable && qEnable.checked) {
        quickF = Math.round(Number(qFromIn.value));
        quickT = Math.round(Number(qToIn.value));
        if (!Number.isFinite(quickF) || !Number.isFinite(quickT) || quickF < 1 || quickT < quickF) {
          SFX.error();
          showToast("Đến tập phải lớn hơn hoặc bằng Từ tập.");
          qToIn?.focus();
          return;
        }
        if (quickT - quickF > 150) {
          SFX.error();
          showToast("Thêm nhanh tối đa 150 tập mỗi lần (hoặc bỏ tích Thêm tập ngay rồi nhập thành nhiều đợt).");
          qToIn?.focus();
          return;
        }
      }

      const chosenQuickDate = (qDateIn?.value || "").trim() || todayISO();
      const quickIsLegacy = Boolean(body.querySelector("#quickLegacyChk")?.checked);
      const newS = {
        id: uid(),
        title,
        author: (fd.get("author") || "").trim(),
        publisher,
        distributor,
        spineLabelMode,
        category,
        status: fd.get("status"),
        totalVolumes: Math.max(0, Math.round(Number(fd.get("totalVolumes")) || 0)),
        aliases: "",
        note: fd.get("note").trim(),
        cover: currentCoverRef,
        coverPosY: currentCoverPosY,
        sections: [],
        createdAt: chosenQuickDate,
      };

      let addedVols = 0;
      if (qEnable && qEnable.checked) {
        const f = quickF;
        const t = quickT;
        if (t >= f && t - f <= 150) {
          const secName = (qSecIn.value || "Bản thường").trim();
          const cp = Math.max(0, Number(qPriceIn.value) || 0);
          const disc = Math.min(100, Math.max(0, Number(qDiscIn.value) || 0));
          const sec = { id: uid(), name: secName, image: "", note: "", volumes: [] };
          addedVols = addBatchVolumesToSection(sec, {
            from: f,
            to: t,
            priceMode: "unit",
            coverInput: cp,
            paidInput: 0,
            discount: disc,
            date: chosenQuickDate,
            dateCustom: !quickIsLegacy && Boolean(quickDateTouched || chosenQuickDate !== todayISO()),
            isLegacy: quickIsLegacy,
            image: "",
            note: "",
          });
          newS.sections.push(sec);
          state.lastEntry = {
            publisher,
            category,
            sectionName: secName,
            coverPrice: cp,
            discount: disc,
          };
        }
      } else {
        state.lastEntry = { ...last, publisher, category };
      }

      pushUndo(`thêm bộ "${title}"`);
      state.series.unshift(newS);
      saveState();
      renderBooks();
      renderNews();
      renderSpending();

      SFX.success();
      spawnCelebration(undefined, undefined, 16);
      if (continueAdding) {
        showToast(`Đã lưu "${title}"${addedVols ? ` (${addedVols} tập)` : ""} — nhập tiếp bộ mới!`);
        openSeriesForm(null, "single");
        setTimeout(() => {
          const inp = document.getElementById("seriesTitleInput");
          if (inp) inp.focus();
        }, 30);
      } else {
        openSeriesDetail(newS.id);
        notifyNoriEvent("added");
        showToast(`Đã thêm "${title}"${addedVols ? ` (${addedVols} tập)` : ""}.`);
      }
    };

    singleForm.addEventListener("submit", (e) => {
      e.preventDefault();
      handleSaveSingle(false);
    });

    const saveNextBtn = body.querySelector("#saveAndNextSeriesBtn");
    if (saveNextBtn) {
      saveNextBtn.addEventListener("click", () => handleSaveSingle(true));
    }

    // Batch Multi-Series Import Form
    if (batchForm) {
      const linesIn = body.querySelector("#batchLinesInput");
      const bPub = body.querySelector("#batchPubSel");
      const bDist = body.querySelector("#batchDistSel");
      const bCat = body.querySelector("#batchCatSel");
      const bSec = body.querySelector("#batchSecInput");
      const bDefVols = body.querySelector("#batchDefVols");
      const bDefPrice = body.querySelector("#batchDefPrice");
      const bDefCk = body.querySelector("#batchDefCk");
      const bCkRow = body.querySelector("#batchCkRow");
      const bDateIn = body.querySelector("#batchDateIn");
      const bSummary = body.querySelector("#batchPreviewSummary");
      let batchDateTouched = false;
      if (bDateIn) bDateIn.addEventListener("change", () => { batchDateTouched = true; });

      const getBatchDefaults = () => {
        const dv = Math.max(0, Math.round(Number(bDefVols.value) || 0));
        let bPubVal = bPub.value;
        if (bPubVal === "__custom__") {
          const ci = bPub.closest("[data-pub-wrap]")?.querySelector("[data-pub-custom-input]");
          bPubVal = (ci?.value || "").trim().replace(/\s+/g, " ") || "Khác";
        }
        let bCatVal = bCat.value;
        if (bCatVal === "__custom__") {
          const ci = bCat.closest("[data-cat-wrap]")?.querySelector("[data-cat-custom-input]");
          bCatVal = (ci?.value || "").trim().replace(/\s+/g, " ") || getBookCategories()[0];
        }
        return {
          publisher: bPubVal,
          category: bCatVal,
          sectionName: (bSec.value || "Bản thường").trim(),
          defaultFrom: dv >= 1 ? 1 : 0,
          defaultTo: dv >= 1 ? dv : 0,
          coverPrice: Math.max(0, Number(bDefPrice.value) || 0),
          discount: Math.min(100, Math.max(0, Number(bDefCk.value) || 0)),
        };
      };

      const updateBatchPreview = () => {
        const defs = getBatchDefaults();
        bCkRow.querySelectorAll(".ck-btn").forEach((b) => {
          b.classList.toggle("active", Number(b.dataset.batchck) === defs.discount);
        });
        const items = parseBatchSeriesLines(linesIn.value, defs);
        if (!items.length) {
          bSummary.textContent = "Gõ hoặc dán danh sách ở trên để xem trước.";
          return;
        }
        const totalV = items.reduce((acc, x) => acc + x.volCount, 0);
        const totalP = items.reduce((acc, x) => acc + x.totalPaid, 0);
        bSummary.textContent = `Sẽ thêm ${items.length} bộ · ${totalV} tập · Tổng thực chi ${fmtMoney(totalP)}`;
      };

      bCkRow.querySelectorAll(".ck-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          bDefCk.value = btn.dataset.batchck;
          updateBatchPreview();
        });
      });

      wirePublisherSelectField(batchForm, () => updateBatchPreview());
      wireDistributorSelectField(batchForm);
      wireBookCategorySelectField(batchForm, () => updateBatchPreview());
      [linesIn, bPub, bCat, bSec, bDefVols, bDefPrice, bDefCk].forEach((el) =>
        el.addEventListener("input", updateBatchPreview)
      );
      const batchCustomPubIn = bPub.closest("[data-pub-wrap]")?.querySelector("[data-pub-custom-input]");
      if (batchCustomPubIn) batchCustomPubIn.addEventListener("input", updateBatchPreview);
      updateBatchPreview();

      body.querySelector("#cancelBatchBtn").addEventListener("click", requestCloseModal);
      batchForm.addEventListener("submit", (e) => {
        e.preventDefault();
        resolvePublisherSelectValue(bPub, "Khác");
        const batchDistributor = resolveDistributorSelectValue(bDist);
        resolveBookCategorySelectValue(bCat);
        const defs = getBatchDefaults();
        const items = parseBatchSeriesLines(linesIn.value, defs);
        if (!items.length) {
          showToast("Hãy nhập ít nhất 1 tên truyện/sách.");
          return;
        }
        pushUndo(`nhập nhanh ${items.length} bộ`);
        let totalCreatedVols = 0;
        const chosenBatchDate = (bDateIn?.value || "").trim() || todayISO();
        const batchIsLegacy = Boolean(body.querySelector("#batchLegacyChk")?.checked);
        // Duyệt ngược để thứ tự đầu danh sách vẫn đứng trên cùng
        for (let i = items.length - 1; i >= 0; i--) {
          const it = items[i];
          const newS = {
            id: uid(),
            title: it.title,
            author: "",
            publisher: it.publisher,
            distributor: batchDistributor,
            spineLabelMode: "pub",
            category: defs.category,
            status: "Đang theo",
            totalVolumes: 0,
            aliases: "",
            note: "",
            cover: "",
            coverPosY: 25,
            sections: [],
            createdAt: chosenBatchDate,
          };
          if (it.volCount > 0) {
            const sec = { id: uid(), name: defs.sectionName, image: "", note: "", volumes: [] };
            totalCreatedVols += addBatchVolumesToSection(sec, {
              from: it.from,
              to: it.to,
              priceMode: "unit",
              coverInput: it.coverPrice,
              paidInput: 0,
              discount: it.discount,
              date: chosenBatchDate,
              dateCustom: !batchIsLegacy && Boolean(batchDateTouched || chosenBatchDate !== todayISO()),
              isLegacy: batchIsLegacy,
              image: "",
              note: "",
            });
            newS.sections.push(sec);
          }
          state.series.unshift(newS);
        }
        state.lastEntry = {
          publisher: defs.publisher,
          category: defs.category,
          sectionName: defs.sectionName,
          coverPrice: defs.coverPrice,
          discount: defs.discount,
        };
        saveState();
        renderBooks();
        renderNews();
        renderSpending();
        closeModal({ silent: true });
        SFX.success();
        spawnCelebration(undefined, undefined, 22);
        notifyNoriEvent("added");
        showToast(`Đã nhập nhanh ${items.length} bộ (${totalCreatedVols} tập)!`);
      });
    }
  });
}
// Cấp 1 bên trong Truyện / Sách: Quản lý CÁC MỤC (Truyện tranh, Boxset, Limited, Tái bản...)

/* ===== books-volumes.js ===== */

async function openSeriesDetail(seriesId) {
  const modalTok = claimModalOpenToken();
  const s = state.series.find((x) => x.id === seriesId);
  if (!s) return;
  const sections = s.sections || [];
  const _secImgMissing = [s.cover, ...sections.map((sec) => sec.image)].filter(
    (ref) => typeof ref === "string" && ref.startsWith("img:") && !imgBlobUrlCache.has(ref.slice(4))
  );
  const allVols = getAllSeriesVolumes(s);
  const totalCover = allVols.reduce((a, v) => a + (Number(v.coverPrice) || 0), 0);
  const totalPaid = allVols.reduce((a, v) => a + (Number(v.paidPrice) || 0), 0);
  const diff = totalCover - totalPaid;

  const sectionsHtml = sections.length
    ? `<div class="section-list">${sections
        .map((sec) => {
          const vols = sec.volumes || [];
          const secPaid = vols.reduce((a, v) => a + (Number(v.paidPrice) || 0), 0);
          const imgCount = vols.filter((v) => v.image).length;
          const secImg = resolveImg(sec.image);
          return `
            <div class="section-card" data-open-sec="${esc(sec.id)}" style="cursor:pointer;">
              ${
                secImg
                  ? `<button type="button" class="sec-thumb" data-zoom-sec="${esc(sec.id)}" title="Xem ảnh mục">
                       <img src="${esc(secImg)}" alt="${esc(sec.name)}" loading="lazy" decoding="async" />
                     </button>`
                  : ""
              }
              <div style="min-width:0; flex:1;">
                <div class="section-card-title">
                  <span>${esc(sec.name)}</span>
                  <span class="tag mono">${vols.length} tập</span>
                </div>
                ${vols.length ? `<div class="vol-summary-line mono" style="margin-top:2px;">${getSectionVolSummaryHtml(sec)}</div>` : ""}
                <div class="section-card-sub mono">
                  Thực chi ${fmtMoney(secPaid)}${imgCount ? ` · ${imgCount} ảnh tập` : ""}${sec.note ? ` · ${esc(sec.note)}` : ""}
                </div>
              </div>
              <span class="section-arrow">Mở →</span>
            </div>`;
        })
        .join("")}</div>`
    : `<div class="empty" style="padding:20px 14px; margin:10px 0;">
         <div class="empty-title" style="font-size:13px;">Chưa có mục nào</div>
         <div class="empty-desc" style="margin-bottom:10px;">Tạo các mục như <strong>Truyện tranh</strong>, <strong>Boxset</strong>, <strong>Limited</strong>, <strong>Tái bản</strong>... (kèm ảnh mục) rồi bấm vào để thêm tập và giá.</div>
         <button type="button" class="btn btn-sm btn-primary" id="emptyCreateSecBtn">+ Tạo mục đầu tiên</button>
       </div>`;

  const seriesCoverSrc = resolveImg(s.cover);
  const fbRgb = pubFallbackRGB(s.publisher);
  const linkedGiftGroup = typeof findLinkedGiftGroupForSeries === "function" ? findLinkedGiftGroupForSeries(s) : null;
  const linkedGiftStats = linkedGiftGroup ? getGroupGiftStats(linkedGiftGroup) : null;
  const linkedGiftPins =
    linkedGiftGroup && typeof getPinnedGiftHuntsForGroup === "function"
      ? getPinnedGiftHuntsForGroup(linkedGiftGroup).length
      : 0;
  const giftCrossLinkHtml = linkedGiftGroup
    ? `<button type="button" class="btn btn-sm cross-link-btn" id="openLinkedGiftsBtn">
         <span class="cross-link-main">
           <svg viewBox="0 0 24 24"><rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5C11 3 12 8 12 8s1-5 4.5-5a2.5 2.5 0 0 1 0 5"/></svg>
           <span>Xem ${linkedGiftStats.qty} quà của bộ này${linkedGiftPins ? ` (+${linkedGiftPins} đang săn)` : ""}</span>
         </span>
         <span class="cross-link-arrow">→</span>
       </button>`
    : `<button type="button" class="btn btn-sm cross-link-btn is-create" id="createLinkedGiftsBtn">
         <span class="cross-link-main">
           <svg viewBox="0 0 24 24"><rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5C11 3 12 8 12 8s1-5 4.5-5a2.5 2.5 0 0 1 0 5"/></svg>
           <span>+ Thêm quà cho bộ này</span>
         </span>
         <span class="cross-link-arrow">→</span>
       </button>`;

  const html = `
    <div class="ambient-hero" id="seriesAmbientHero" style="--amb-rgb:${fbRgb.join(",")}">
      <div style="display:flex; gap:13px; align-items:flex-start;">
        <div class="ambient-cover" id="seriesHeroCover" style="${seriesCoverSrc ? "" : `border-left:3px solid ${pubColorVar(s.publisher)}`}">
          ${seriesCoverSrc ? `<img src="${esc(seriesCoverSrc)}" alt="" referrerpolicy="no-referrer" />` : `<span class="mono" style="text-align:center; padding:4px;">${esc(s.publisher)}</span>`}
          ${isSeriesFull(s) ? `<span class="hanko-full">FULL</span>` : ""}
        </div>
        <div style="flex:1; min-width:0;">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px;">
            <div style="font-size:15.5px; font-weight:700; line-height:1.3; min-width:0;">${esc(s.title)}</div>
            <div class="view-menu-wrap" id="seriesActionsWrap">
              <button type="button" class="btn btn-sm crumb-icon-btn" id="seriesActionsToggleBtn" title="Tuỳ chọn bộ sách" aria-label="Tuỳ chọn bộ sách" aria-expanded="false">
                <svg viewBox="0 0 24 24"><circle cx="12" cy="5" r="1.6" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="12" cy="19" r="1.6" fill="currentColor" stroke="none"/></svg>
              </button>
              <div class="view-pop sec-action-pop" id="seriesActionsMenu">
                <button type="button" id="editSeriesBtn">
                  <svg viewBox="0 0 24 24"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                  <span>Sửa thông tin</span>
                </button>
                ${
                  allVols.length
                    ? `<button type="button" id="seriesBatchPriceBtn">
                         <svg viewBox="0 0 24 24"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
                         <span>Giá / CK cả bộ</span>
                       </button>
                       <button type="button" id="seriesBatchDateBtn">
                         <svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                         <span>Ngày mua cả bộ</span>
                       </button>`
                    : ""
                }
                <div class="sec-pop-sep"></div>
                <button type="button" class="is-danger" id="delSeriesBtn">
                  <svg viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
                  <span>Xoá bộ này</span>
                </button>
              </div>
            </div>
          </div>
          ${s.author ? `<div class="small-muted" style="margin-top:2px;">Tác giả: ${esc(s.author)}</div>` : ""}
          <div style="display:flex; flex-wrap:wrap; gap:5px; margin-top:6px;">
            <span class="tag">${esc(s.publisher)}</span>
            ${s.distributor ? `<span class="tag">NPH: ${esc(s.distributor)}</span>` : ""}
            ${
              s.distributor
                ? `<button type="button" class="tag tag-accent" id="toggleSpineCapBtn" style="cursor:pointer;" title="Chạm để đổi nhãn trên gáy sách giữa NXB và NPH">Gáy: ${
                    s.spineLabelMode === "dist"
                      ? `NPH (${esc(getPublisherSpineAbbr(s.distributor))})`
                      : `NXB (${esc(getPublisherSpineAbbr(s.publisher))})`
                  } ⇄</button>`
                : ""
            }
            <span class="tag">${esc(s.category)}</span>
            <span class="tag">${esc(s.status || "Đang theo")}</span>
          </div>
          <div class="mono small-muted" style="margin-top:8px;">
            ${sections.length} mục · ${allVols.length} tập${Number(s.totalVolumes) > 1 ? ` (${getDistinctVolumeCount(s)}/${Math.round(Number(s.totalVolumes))} bộ)` : ""} · Thực chi ${fmtMoney(totalPaid)}<br/>
            Giá bìa ${fmtMoney(totalCover)} (${diff >= 0 ? `tiết kiệm ${fmtMoney(diff)}` : `chênh +${fmtMoney(-diff)}`})
          </div>
        </div>
      </div>
      ${s.note ? `<div class="small-muted concave-subbox" style="margin-top:8px; padding:7px 9px;">${esc(s.note)}</div>` : ""}
      ${giftCrossLinkHtml}
    </div>

    <div class="divider"></div>
    <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
      <span class="panel-title">Các mục (${sections.length})</span>
      <button type="button" class="btn btn-sm btn-primary" id="addSectionBtn">+ Tạo mục</button>
    </div>
    ${sectionsHtml}`;

  let detachGyro = null;
  let cleanupSeriesMenu = null;
  openModal(s.title, html, (body) => {
    const sActWrap = body.querySelector("#seriesActionsWrap");
    const sActBtn = body.querySelector("#seriesActionsToggleBtn");
    const sActMenu = body.querySelector("#seriesActionsMenu");
    const closeSeriesMenu = () => {
      if (sActMenu) sActMenu.classList.remove("open");
      if (sActBtn) {
        sActBtn.classList.remove("is-open");
        sActBtn.setAttribute("aria-expanded", "false");
      }
    };
    if (sActBtn && sActMenu) {
      sActBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const willOpen = !sActMenu.classList.contains("open");
        sActMenu.classList.toggle("open", willOpen);
        sActBtn.classList.toggle("is-open", willOpen);
        sActBtn.setAttribute("aria-expanded", willOpen ? "true" : "false");
        SFX.filter();
      });
      const onDocClick = (e) => {
        if (sActWrap && !sActWrap.contains(e.target)) closeSeriesMenu();
      };
      document.addEventListener("click", onDocClick);
      cleanupSeriesMenu = () => document.removeEventListener("click", onDocClick);
    }
    const heroEl = body.querySelector("#seriesAmbientHero");
    const heroCov = body.querySelector("#seriesHeroCover");
    body.classList.add("has-ambient");
    body.style.setProperty("--amb-rgb", fbRgb.join(","));
    let _heroLightboxBound = false;
    const bindHeroCoverInteractive = (covSrc) => {
      if (!covSrc) return;
      if (heroEl) {
        extractDominantColor(covSrc, s.publisher).then((rgb) => {
          if (heroEl.isConnected) {
            body.style.setProperty("--amb-rgb", rgb.join(","));
            heroEl.style.setProperty("--amb-rgb", rgb.join(","));
          }
        });
      }
      if (heroCov && !_heroLightboxBound) {
        _heroLightboxBound = true;
        heroCov.style.cursor = "zoom-in";
        heroCov.addEventListener("click", () => {
          const liveSrc = resolveImg(s.cover) || covSrc;
          openImageLightbox(liveSrc, s.title, () => openSeriesDetail(seriesId), {
            editLabel: "Sửa ảnh bìa",
            ratio: 2 / 3,
            cropTitle: `Cắt ảnh bìa — ${s.title}`,
            onReplace: (newDataUrl) => {
              pushUndo(`đổi ảnh bìa "${s.title}"`);
              s.cover = newDataUrl;
              saveState();
              renderBooks();
              renderMerch();
              SFX.success();
              showToast("Đã cập nhật ảnh bìa truyện.", { undoable: true });
              return resolveImg(s.cover);
            },
          });
        });
      }
    };
    if (heroCov) {
      detachGyro = attachHeroGyroTilt(heroCov);
    }
    if (seriesCoverSrc) {
      bindHeroCoverInteractive(seriesCoverSrc);
    }
    const openLinkedGiftsBtn = body.querySelector("#openLinkedGiftsBtn");
    if (openLinkedGiftsBtn && linkedGiftGroup) {
      openLinkedGiftsBtn.addEventListener("click", () => {
        SFX.openBook();
        openGiftGroupDetail(linkedGiftGroup.id);
      });
    }
    const createLinkedGiftsBtn = body.querySelector("#createLinkedGiftsBtn");
    if (createLinkedGiftsBtn) {
      createLinkedGiftsBtn.addEventListener("click", () => {
        SFX.openBook();
        openGiftGroupForm(null, seriesId);
      });
    }
    body.querySelector("#addSectionBtn").addEventListener("click", () => openSectionForm(seriesId));
    const emptyBtn = body.querySelector("#emptyCreateSecBtn");
    if (emptyBtn) emptyBtn.addEventListener("click", () => openSectionForm(seriesId));
    const spineCapBtn = body.querySelector("#toggleSpineCapBtn");
    if (spineCapBtn && s.distributor) {
      spineCapBtn.addEventListener("click", () => {
        s.spineLabelMode = s.spineLabelMode === "dist" ? "pub" : "dist";
        saveState();
        renderBooks();
        const isDist = s.spineLabelMode === "dist";
        const abbr = getPublisherSpineAbbr(isDist ? s.distributor : s.publisher);
        spineCapBtn.textContent = `Gáy: ${isDist ? "NPH" : "NXB"} (${abbr}) ⇄`;
        SFX.filter();
        showToast(`Gáy sách trên kệ sẽ hiển thị ${isDist ? "NPH" : "NXB"}: ${abbr}`);
      });
    }
    body.querySelector("#editSeriesBtn").addEventListener("click", () => {
      closeSeriesMenu();
      openSeriesForm(seriesId);
    });
    const sPriceBtn = body.querySelector("#seriesBatchPriceBtn");
    if (sPriceBtn) sPriceBtn.addEventListener("click", () => {
      closeSeriesMenu();
      openBatchPriceModal(seriesId, null);
    });
    const sDateBtn = body.querySelector("#seriesBatchDateBtn");
    if (sDateBtn) sDateBtn.addEventListener("click", () => {
      closeSeriesMenu();
      openBatchDateModal(seriesId, null);
    });
    body.querySelector("#delSeriesBtn").addEventListener("click", async () => {
      closeSeriesMenu();
      if (!(await appConfirm(`Xoá bộ "${s.title}" cùng toàn bộ ${sections.length} mục và ${allVols.length} tập?`, { danger: true }))) return;
      pushUndo(`xoá bộ "${s.title}"`);
      state.series = state.series.filter((x) => x.id !== seriesId);
      saveState();
      renderBooks({ skipAnim: true, preserveScroll: true });
      renderMerch();
      renderNews();
      renderSpending();
      closeModal({ silent: true });
      SFX.del();
      notifyNoriEvent("deleted");
      showToast(`Đã xoá "${s.title}".`, { undoable: true });
    });
    body.querySelectorAll("[data-zoom-sec]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const secObj = (s.sections || []).find((x) => x.id === btn.dataset.zoomSec);
        const imgUrl = resolveImg(secObj?.image);
        if (imgUrl) {
          openImageLightbox(imgUrl, `${s.title} — ${secObj.name}`, () => openSeriesDetail(seriesId));
        }
      });
    });
    let _secNavLocked = false;
    body.querySelectorAll("[data-open-sec]").forEach((el) => {
      el.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (_secNavLocked) return;
        _secNavLocked = true;
        SFX.openBook();
        openSectionDetail(seriesId, el.dataset.openSec);
      });
    });
    const _seriesMountedSeq = modalOpenSeq;
    if (_secImgMissing.length) {
      ensureImgKeysLoaded(_secImgMissing).then((loaded) => {
        if (!loaded || modalOpenSeq !== _seriesMountedSeq || !body.isConnected) return;
        const freshCover = resolveImg(s.cover);
        if (freshCover && heroCov && !heroCov.querySelector("img")) {
          heroCov.innerHTML = `<img src="${esc(freshCover)}" alt="" referrerpolicy="no-referrer" />${isSeriesFull(s) ? `<span class="hanko-full">FULL</span>` : ""}`;
          heroCov.style.borderLeft = "";
        }
        if (freshCover) bindHeroCoverInteractive(freshCover);
        sections.forEach((sec) => {
          const freshSecImg = resolveImg(sec.image);
          if (!freshSecImg) return;
          const card = body.querySelector(`[data-open-sec="${CSS.escape(sec.id)}"]`);
          if (card && !card.querySelector(".sec-thumb")) {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "sec-thumb";
            btn.dataset.zoomSec = sec.id;
            btn.title = "Xem ảnh mục";
            btn.innerHTML = `<img src="${esc(freshSecImg)}" alt="${esc(sec.name)}" loading="lazy" decoding="async" />`;
            btn.addEventListener("click", (ev) => {
              ev.stopPropagation();
              openImageLightbox(freshSecImg, `${s.title} — ${sec.name}`, () => openSeriesDetail(seriesId));
            });
            card.insertBefore(btn, card.firstChild);
          }
        });
      });
    }
  }, () => {
    if (typeof detachGyro === "function") detachGyro();
    if (typeof cleanupSeriesMenu === "function") cleanupSeriesMenu();
  });
}
// Form tạo / sửa Mục bên trong đầu sách (có thêm Ảnh đại diện mục!)
async function openSectionForm(seriesId, sectionId = null) {
  const modalTok = claimModalOpenToken();
  const s = state.series.find((x) => x.id === seriesId);
  if (!s) return;
  const sec = sectionId ? (s.sections || []).find((x) => x.id === sectionId) : null;
  if (sec?.image) {
    await ensureImgKeysLoaded([sec.image]);
    if (!isModalOpenTokenCurrent(modalTok)) return;
  }
  const presets = ["Bản thường", "Truyện tranh", "Light Novel", "Boxset", "Limited", "Tái bản", "Bìa cứng", "Artbook"];
  let currentSecImgRef = sec?.image || "";
  let currentSecImg = resolveImg(currentSecImgRef);

  const html = `
    <form id="sectionForm" class="form-grid">
      <div class="field">
        <label>Tên mục *</label>
        <input name="name" id="secNameInput" required value="${esc(sec?.name || "")}" placeholder="VD: Truyện tranh, Boxset, Limited, Tái bản..." />
        <div class="preset-chips">
          ${presets.map((p) => `<button type="button" class="preset-chip" data-preset="${esc(p)}">${esc(p)}</button>`).join("")}
        </div>
      </div>

      <div class="field">
        <label>Ảnh minh họa mục (VD: ảnh hộp Boxset, ảnh bản ĐB/tái bản...)</label>
        <div class="cover-preview-wrap">
          <div class="cover-preview" id="secImgPreview" style="cursor:${currentSecImg ? "zoom-in" : "default"};">
            ${currentSecImg ? `<img src="${esc(currentSecImg)}" alt="" />` : "Chưa có"}
          </div>
          <div style="flex:1; min-width:0; display:flex; flex-direction:column; gap:6px;">
            <label class="bai-dropzone bai-dropzone-sm">
              <span class="dz-title">Kéo & thả ảnh vào đây</span>
              <span class="dz-sub">Hoặc chạm để chọn ảnh mục</span>
              <input type="file" id="secImgInput" accept="image/*" style="display:none;" />
            </label>
            <div style="display:flex; flex-wrap:wrap; gap:6px;">
              <button type="button" class="btn btn-sm btn-danger" id="clearSecImgBtn" style="${currentSecImg ? "" : "display:none;"}">Xoá ảnh</button>
              <button type="button" class="btn btn-sm" id="undoSecImgBtn" style="display:none;">Hoàn tác ảnh</button>
            </div>
          </div>
        </div>
      </div>

      <div class="field">
        <label>Ghi chú mục (tuỳ chọn)</label>
        <input name="note" value="${esc(sec?.note || "")}" placeholder="VD: Bản có áo bọc, hộp cứng, in lần đầu..." />
      </div>
      <div class="modal-actions" style="justify-content:space-between;">
        <button type="button" class="btn btn-sm" id="backFromSecFormBtn">Quay lại</button>
        <button type="submit" class="btn btn-sm btn-primary">${sec ? "Lưu mục" : "Tạo mục"}</button>
      </div>
    </form>`;

  openModal(`${s.title} — ${sec ? "Sửa mục" : "Tạo mục mới"}`, html, (body) => {
    const nameInput = body.querySelector("#secNameInput");
    const previewEl = body.querySelector("#secImgPreview");
    const clearBtn = body.querySelector("#clearSecImgBtn");

    const setSecPreview = (refOrUrl) => {
      currentSecImgRef = refOrUrl || "";
      currentSecImg = resolveImg(currentSecImgRef);
      previewEl.innerHTML = currentSecImg ? `<img src="${esc(currentSecImg)}" alt="" />` : "Chưa có";
      previewEl.style.cursor = currentSecImg ? "zoom-in" : "default";
      clearBtn.style.display = currentSecImg ? "" : "none";
    };

    previewEl.addEventListener("click", () => {
      if (!currentSecImg) return;
      openFormImgOverlay(currentSecImg);
    });

    const undoSecImgBtn = body.querySelector("#undoSecImgBtn");
    let clearedSecImgBackup = "";

    clearBtn.addEventListener("click", () => {
      if (currentSecImgRef) clearedSecImgBackup = currentSecImgRef;
      setSecPreview("");
      SFX.del();
      if (undoSecImgBtn && clearedSecImgBackup) undoSecImgBtn.style.display = "";
      showToast("Đã xoá ảnh mục — bấm 'Hoàn tác ảnh' nếu lỡ tay.");
    });

    if (undoSecImgBtn) {
      undoSecImgBtn.addEventListener("click", () => {
        if (!clearedSecImgBackup) return;
        setSecPreview(clearedSecImgBackup);
        clearedSecImgBackup = "";
        undoSecImgBtn.style.display = "none";
        SFX.undo();
        showToast("Đã khôi phục ảnh mục.");
      });
    }

    body.querySelector("#secImgInput").addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (!file) return;
      const cropped = await openImageCropper(file, { ratio: 2 / 3, maxW: 760, maxH: 1140, quality: 0.85, title: "Cắt ảnh mục" });
      if (cropped) {
        setSecPreview(cropped);
        if (undoSecImgBtn) undoSecImgBtn.style.display = "none";
      }
    });

    body.querySelectorAll("[data-preset]").forEach((chip) => {
      chip.addEventListener("click", () => {
        nameInput.value = chip.dataset.preset;
        nameInput.focus();
      });
    });
    body.querySelector("#backFromSecFormBtn").addEventListener("click", async () => {
      if (!(await checkModalDiscardConfirmed())) return;
      if (sec) openSectionDetail(seriesId, sec.id);
      else openSeriesDetail(seriesId);
    });
    body.querySelector("#sectionForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const name = fd.get("name").trim();
      if (!name) return;
      s.sections = s.sections || [];
      if (sec) {
        pushUndo(`sửa mục "${sec.name}"`);
        sec.name = name;
        sec.image = currentSecImgRef;
        sec.note = fd.get("note").trim();
        saveState();
        renderBooks();
        renderNews();
        openSectionDetail(seriesId, sec.id);
        showToast("Đã cập nhật mục.", { undoable: true });
      } else {
        const newSec = {
          id: uid(),
          name,
          image: currentSecImgRef,
          note: fd.get("note").trim(),
          volumes: [],
        };
        pushUndo(`tạo mục "${name}"`);
        s.sections.push(newSec);
        saveState();
        renderBooks();
        renderNews();
        openSectionDetail(seriesId, newSec.id);
        showToast(`Đã tạo mục "${name}".`, { undoable: true });
      }
    });
  });
}
// Helper tìm các số tập bị thiếu ("lủng tập") trong 1 mục
function findMissingVolumes(vols) {
  const ints = [...new Set(vols.map((v) => Number(v.number)).filter((n) => Number.isInteger(n) && n >= 1))].sort(
    (a, b) => a - b
  );
  if (ints.length < 2) return [];
  const minV = ints[0];
  const maxV = ints[ints.length - 1];
  if (maxV - minV > 200) return [];
  const have = new Set(ints);
  const missing = [];
  for (let n = minV; n <= maxV; n++) {
    if (!have.has(n)) missing.push(n);
  }
  return missing;
}
// Cấp 2: Bên trong 1 Mục -> ảnh mục, + Tập tiếp 1 chạm, Thẻ ảnh / Ô gọn, phát hiện lủng tập
async function openSectionDetail(seriesId, sectionId) {
  const modalTok = claimModalOpenToken();
  const s = state.series.find((x) => x.id === seriesId);
  if (!s) return;
  const sec = (s.sections || []).find((x) => x.id === sectionId);
  if (!sec) return openSeriesDetail(seriesId);

  const vols = [...(sec.volumes || [])].sort((a, b) => (Number(a.number) || 0) - (Number(b.number) || 0));
  const _pendingVolImgKeys = [];
  const _seenPending = new Set();
  const _queueImgIfUncached = (ref) => {
    if (typeof ref === "string" && ref.startsWith("img:")) {
      const k = ref.slice(4);
      if (k && !imgBlobUrlCache.has(k) && !_seenPending.has(k)) {
        _seenPending.add(k);
        _pendingVolImgKeys.push(k);
      }
    }
  };
  _queueImgIfUncached(s.cover);
  _queueImgIfUncached(sec.image);
  if ((state.volView || "cards") !== "compact") {
    vols.forEach((v) => _queueImgIfUncached(v.image));
  }
  const totalCover = vols.reduce((a, v) => a + (Number(v.coverPrice) || 0), 0);
  const totalPaid = vols.reduce((a, v) => a + (Number(v.paidPrice) || 0), 0);
  const diff = totalCover - totalPaid;
  const missing = isSpecialSection(sec) ? [] : findMissingVolumes(vols);
  const viewMode = state.volView || "cards";
  const secImg = resolveImg(sec.image);

  const missingHtml = missing.length
    ? `<div class="missing-strip">
         <strong>Phát hiện thiếu ${missing.length} tập ở giữa</strong> (chạm để thêm nhanh):
         <div class="missing-chips">
           ${missing
             .slice(0, 14)
             .map((n) => `<button type="button" class="missing-chip mono" data-add-missing="${n}">+ Tập ${n}</button>`)
             .join("")}
           ${missing.length > 14 ? `<span class="small-muted mono">...+${missing.length - 14} tập</span>` : ""}
         </div>
       </div>`
    : "";

  let volsHtml = "";
  if (!vols.length) {
    volsHtml = `<div class="empty" style="padding:20px 14px; margin:10px 0;">
         <div class="empty-title" style="font-size:13px;">Mục "${esc(sec.name)}" chưa có tập nào</div>
         <div class="empty-desc">Bấm <strong>+ 1 tập</strong> để thêm từng tập kèm ảnh/CK%, hoặc <strong>+ Nhiều tập</strong> cho loạt tập / Boxset.</div>
       </div>`;
  } else if (viewMode === "compact") {
    volsHtml = `<div class="vol-compact-grid">${vols
      .map((v) => {
        const volLbl = v.title ? v.title : `Tập ${v.number}`;
        const kPrice = v.paidPrice >= 1000 ? `${Math.round(v.paidPrice / 1000)}k` : `${v.paidPrice}đ`;
        const specialLbl = getSpecialBadgeLabel(sec, v);
        const cellCls = specialLbl === "BOXSET" ? "is-boxset-cell" : specialLbl === "LIMITED" ? "is-limited-cell" : "";
        return `
          <button type="button" class="vol-compact-cell ${cellCls}" data-vol-id="${esc(v.id)}" title="${esc(volLbl)}">
            <span class="vol-compact-num">${esc(volLbl)}</span>
            <span class="vol-compact-price mono">${kPrice}</span>
          </button>`;
      })
      .join("")}</div>`;
  } else {
    volsHtml = `<div class="vol-card-grid">${vols
      .map((v, idx) => {
        const numStr = String(v.number).padStart(2, "0");
        const hasOwnPending = typeof v.image === "string" && v.image.startsWith("img:") && !imgBlobUrlCache.has(v.image.slice(4));
        const volImg = resolveImg(v.image) || resolveImg(s.cover);
        const specialLbl = getSpecialBadgeLabel(sec, v);
        const mediaHtml = volImg
          ? `<img src="${esc(volImg)}" alt="Tập ${esc(v.number)}" loading="lazy" decoding="async" />`
          : `<span class="vol-card-num-big mono">${esc(numStr)}</span>
             <span class="small-muted" style="font-size:10px; margin-top:2px;">Tập ${esc(v.number)}</span>`;
        const cardCls = specialLbl === "LIMITED" ? "is-limited-card" : specialLbl === "BOXSET" ? "is-boxset-card" : "";
        const pillCls = specialLbl === "BOXSET" ? "is-boxset-pill" : "";
        const lazyAttr = hasOwnPending ? ` data-lazy-vol-img="${esc(v.image.slice(4))}"` : (!volImg && typeof s.cover === "string" && s.cover.startsWith("img:") ? ` data-lazy-vol-img="${esc(s.cover.slice(4))}"` : "");
        return `
          <button type="button" class="vol-card ${idx < 12 ? "fx-card-in" : ""} ${cardCls}" ${idx < 12 ? `style="--stagger:${idx}"` : ""} data-vol-id="${esc(v.id)}">
            <div class="vol-card-media ${specialLbl === "LIMITED" ? "is-holo" : ""}"${lazyAttr}>
              ${mediaHtml}
              ${specialLbl ? `<span class="holo-pill ${pillCls} mono">${specialLbl}</span>` : ""}
            </div>
            <div class="vol-card-body">
              <div class="vol-card-label">${esc(v.title || `Tập ${v.number}`)}</div>
              <div class="vol-card-price mono">${fmtMoney(v.paidPrice)}</div>
            </div>
          </button>`;
      })
      .join("")}</div>`;
  }

  const html = `
    <div class="crumb-bar">
      <button type="button" class="btn btn-sm crumb-icon-btn" id="backToSeriesBtn" title="Quay lại ${esc(s.title)}" aria-label="Quay lại ${esc(s.title)}">
        <svg viewBox="0 0 24 24"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
      </button>
      <div class="view-menu-wrap" id="secActionsWrap">
        <button type="button" class="btn btn-sm crumb-icon-btn" id="secActionsToggleBtn" title="Chỉnh sửa & Tuỳ chọn mục" aria-label="Chỉnh sửa mục" aria-expanded="false">
          <svg viewBox="0 0 24 24"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
        </button>
        <div class="view-pop sec-action-pop" id="secActionsMenu">
          ${
            vols.length
              ? `<button type="button" id="batchPriceBtn">
                   <svg viewBox="0 0 24 24"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
                   <span>Giá / CK lô</span>
                 </button>
                 <button type="button" id="batchDateBtn">
                   <svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                   <span>Ngày mua</span>
                 </button>`
              : ""
          }
          <button type="button" id="batchAttachImgBtn">
            <svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
            <span>Gắn ảnh</span>
          </button>
          <button type="button" id="editSecBtn">
            <svg viewBox="0 0 24 24"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
            <span>Sửa mục</span>
          </button>
          <div class="sec-pop-sep"></div>
          <button type="button" class="is-danger" id="delSecBtn">
            <svg viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
            <span>Xoá mục</span>
          </button>
        </div>
      </div>
    </div>

    <div style="display:flex; align-items:flex-start; gap:11px;">
      ${
        secImg
          ? `<button type="button" class="sec-thumb" id="secDetailImgZoom" style="width:52px; height:72px;" title="Xem ảnh lớn">
               <img src="${esc(secImg)}" alt="${esc(sec.name)}" />
             </button>`
          : ""
      }
      <div style="flex:1; min-width:0;">
        <div style="font-size:15px; font-weight:700;">${esc(sec.name)}</div>
        <div class="mono small-muted" style="margin-top:3px;">
          ${vols.length} tập · Thực chi ${fmtMoney(totalPaid)} · Giá bìa ${fmtMoney(totalCover)}
          ${diff > 0 ? ` (tiết kiệm ${fmtMoney(diff)})` : ""}

        </div>
        ${sec.note ? `<div class="small-muted" style="margin-top:3px;">${esc(sec.note)}</div>` : ""}
      </div>
    </div>

    ${missingHtml}

    <div class="divider"></div>
    <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap;">
      <div class="seg" id="volViewSeg">
        <button type="button" class="${viewMode === "cards" ? "active" : ""}" data-vmode="cards">Thẻ ảnh</button>
        <button type="button" class="${viewMode === "compact" ? "active" : ""}" data-vmode="compact">Ô gọn</button>
      </div>
      <div style="display:flex; gap:5px; flex-wrap:wrap;">
        ${typeof undoStack !== "undefined" && undoStack.length ? `<button type="button" class="btn btn-sm" id="secUndoBtn" style="border-color:var(--accent); color:var(--accent); background:var(--accent-soft);" title="Hoàn tác: ${esc(undoStack[undoStack.length - 1].label)}">↺ Hoàn tác</button>` : ""}
        <button type="button" class="btn btn-sm" id="addBulkVolBtn">+ Nhiều tập</button>
        <button type="button" class="btn btn-sm btn-primary" id="addOneVolBtn">+ 1 tập</button>
      </div>
    </div>

    ${volsHtml}`;

  let cleanupSecMenu = null;
  openModal(`${s.title} / ${sec.name}`, html, (body) => {
    const actionsWrap = body.querySelector("#secActionsWrap");
    const actionsBtn = body.querySelector("#secActionsToggleBtn");
    const actionsMenu = body.querySelector("#secActionsMenu");

    const closeActionsMenu = () => {
      if (actionsMenu) actionsMenu.classList.remove("open");
      if (actionsBtn) {
        actionsBtn.classList.remove("is-open");
        actionsBtn.setAttribute("aria-expanded", "false");
      }
    };

    if (actionsBtn && actionsMenu) {
      actionsBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const willOpen = !actionsMenu.classList.contains("open");
        actionsMenu.classList.toggle("open", willOpen);
        actionsBtn.classList.toggle("is-open", willOpen);
        actionsBtn.setAttribute("aria-expanded", willOpen ? "true" : "false");
        SFX.filter();
      });
      const onDocClick = (e) => {
        if (actionsWrap && !actionsWrap.contains(e.target)) closeActionsMenu();
      };
      document.addEventListener("click", onDocClick);
      cleanupSecMenu = () => document.removeEventListener("click", onDocClick);
    }

    body.querySelector("#backToSeriesBtn").addEventListener("click", () => openSeriesDetail(seriesId));
    body.querySelector("#editSecBtn").addEventListener("click", () => {
      closeActionsMenu();
      openSectionForm(seriesId, sectionId);
    });
    const secZoom = body.querySelector("#secDetailImgZoom");
    if (secZoom && secImg) {
      secZoom.addEventListener("click", () =>
        openImageLightbox(secImg, `${s.title} — ${sec.name}`, () => openSectionDetail(seriesId, sectionId))
      );
    }
    body.querySelector("#delSecBtn").addEventListener("click", async () => {
      closeActionsMenu();
      if (!(await appConfirm(`Xoá mục "${sec.name}" cùng ${vols.length} tập bên trong?`, { danger: true }))) return;
      pushUndo(`xoá mục "${sec.name}"`);
      s.sections = (s.sections || []).filter((x) => x.id !== sectionId);
      saveState();
      refreshBooksLight(seriesId);
      renderNews();
      renderSpending();
      openSeriesDetail(seriesId);
      SFX.del();
      showToast(`Đã xoá mục "${sec.name}".`, { undoable: true });
    });
    body.querySelectorAll("#volViewSeg [data-vmode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.volView = btn.dataset.vmode;
        saveState();
        openSectionDetail(seriesId, sectionId);
      });
    });
    body.querySelectorAll("[data-add-missing]").forEach((btn) => {
      btn.addEventListener("click", () => openVolumeForm(seriesId, sectionId, null, Number(btn.dataset.addMissing)));
    });

    const secUndoBtn = body.querySelector("#secUndoBtn");
    if (secUndoBtn) {
      secUndoBtn.addEventListener("click", () => {
        if (!performUndo({ skipClose: true })) return;
        const stillS = state.series.find((x) => x.id === seriesId);
        const stillSec = stillS && (stillS.sections || []).find((x) => x.id === sectionId);
        if (stillSec) openSectionDetail(seriesId, sectionId);
        else if (stillS) openSeriesDetail(seriesId);
        else closeModal();
      });
    }
    const bpBtn = body.querySelector("#batchPriceBtn");
    if (bpBtn) {
      bpBtn.addEventListener("click", () => {
        closeActionsMenu();
        openBatchPriceModal(seriesId, sectionId);
      });
    }
    const bdBtn = body.querySelector("#batchDateBtn");
    if (bdBtn) {
      bdBtn.addEventListener("click", () => {
        closeActionsMenu();
        openBatchDateModal(seriesId, sectionId);
      });
    }
    body.querySelector("#batchAttachImgBtn").addEventListener("click", () => {
      closeActionsMenu();
      openBatchAttachImagesModal(seriesId, sectionId);
    });
    body.querySelector("#addOneVolBtn").addEventListener("click", () => openVolumeForm(seriesId, sectionId));
    body.querySelector("#addBulkVolBtn").addEventListener("click", () => openBulkVolumeForm(seriesId, sectionId));
    body.querySelectorAll("[data-vol-id]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        SFX.openBook();
        if (typeof openVolumeBookFlip === "function") openVolumeBookFlip(seriesId, sectionId, btn.dataset.volId);
        else openVolumeForm(seriesId, sectionId, btn.dataset.volId);
      });
    });

    // Nạp ảnh từng tập theo vùng nhìn bằng IntersectionObserver (tránh tràn cache Blob trên iOS khi mục có nhiều tập)
    const _secMountedSeq = modalOpenSeq;
    if (_pendingVolImgKeys.length) {
      let _abortedHydrate = false;
      let _volImgObs = null;
      const _prevClean = cleanupSecMenu;
      cleanupSecMenu = () => {
        _abortedHydrate = true;
        if (_volImgObs) {
          try { _volImgObs.disconnect(); } catch {}
          _volImgObs = null;
        }
        if (typeof _prevClean === "function") _prevClean();
      };
      const applyVolImgKey = (k) => {
        const url = imgBlobUrlCache.get(k);
        if (!url) return;
        body.querySelectorAll(`[data-lazy-vol-img="${CSS.escape(k)}"]`).forEach((box) => {
          const img = box.querySelector("img");
          if (img) {
            img.src = url;
          } else {
            const pill = box.querySelector(".holo-pill");
            box.innerHTML = `<img src="${esc(url)}" alt="" loading="lazy" decoding="async" />`;
            if (pill) box.appendChild(pill);
          }
          box.removeAttribute("data-lazy-vol-img");
        });
      };
      const lazyBoxes = [...body.querySelectorAll("[data-lazy-vol-img]")];
      if (typeof IntersectionObserver === "function" && lazyBoxes.length > 16) {
        const queueKeys = new Set();
        let flushing = false;
        const flushVisibleKeys = async () => {
          if (flushing || _abortedHydrate || !queueKeys.size) return;
          flushing = true;
          try {
            while (queueKeys.size && !_abortedHydrate && modalOpenSeq === _secMountedSeq && body.isConnected) {
              const batch = [...queueKeys].slice(0, 12);
              batch.forEach((k) => queueKeys.delete(k));
              await ensureImgKeysLoaded(batch);
              if (_abortedHydrate || modalOpenSeq !== _secMountedSeq || !body.isConnected) return;
              batch.forEach(applyVolImgKey);
              await new Promise((r) => requestAnimationFrame(r));
            }
          } finally {
            flushing = false;
          }
        };
        _volImgObs = new IntersectionObserver(
          (entries) => {
            if (_abortedHydrate || modalOpenSeq !== _secMountedSeq) return;
            entries.forEach((en) => {
              if (!en.isIntersecting) return;
              const box = en.target;
              _volImgObs.unobserve(box);
              const k = box.dataset.lazyVolImg;
              if (k) queueKeys.add(k);
            });
            if (queueKeys.size) flushVisibleKeys();
          },
          { root: modalBodyEl, rootMargin: "320px 0px" }
        );
        lazyBoxes.forEach((b) => _volImgObs.observe(b));
      } else {
        (async () => {
          const BATCH = 10;
          for (let i = 0; i < _pendingVolImgKeys.length; i += BATCH) {
            if (_abortedHydrate || modalOpenSeq !== _secMountedSeq || !body.isConnected || !modalBackdrop.classList.contains("open")) return;
            const chunk = _pendingVolImgKeys.slice(i, i + BATCH);
            await ensureImgKeysLoaded(chunk);
            if (_abortedHydrate || modalOpenSeq !== _secMountedSeq || !body.isConnected || !modalBackdrop.classList.contains("open")) return;
            chunk.forEach(applyVolImgKey);
            await new Promise((r) => requestAnimationFrame(r));
          }
        })();
      }
    }
  }, () => {
    if (typeof cleanupSecMenu === "function") cleanupSecMenu();
  });
}
