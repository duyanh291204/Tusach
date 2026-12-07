/* books.js — Tab 1: Tủ sách (Bộ → Mục → Tập, Kệ gỗ, Gắn ảnh hàng loạt) */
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
  const missSet = new Set();
  (s.sections || []).forEach((sec) => {
    if (isSpecialSection(sec)) return;
    findMissingVolumes(sec.volumes || []).forEach((n) => missSet.add(n));
  });
  const missing = [...missSet].sort((a, b) => a - b);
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
        const titleRow = el.querySelector(".row-text-scrim > div:first-child");
        if (titleRow) {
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
                                          ? `<span class="sp-cover-full"><img src="${esc(thUrl)}" alt="" decoding="async" /></span>`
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

    const processSpineImg = (imEl) => {
      if (myShrinkGen !== window._shelfShrinkGen || !imEl.isConnected) return;
      const origSrc = imEl.dataset.origCov;
      if (!origSrc) return;
      const cached = window._shelfThumbCache.get(origSrc);
      if (cached) {
        imEl.src = cached;
        imEl.style.visibility = "";
        imEl.removeAttribute("data-orig-cov");
        return;
      }
      const tmp = new Image();
      tmp.decoding = "async";
      tmp.onload = () => {
        if (myShrinkGen !== window._shelfShrinkGen || !imEl.isConnected) return;
        const existingCached = window._shelfThumbCache.get(origSrc);
        if (existingCached) {
          imEl.src = existingCached;
          imEl.style.visibility = "";
          imEl.removeAttribute("data-orig-cov");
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
            if (!blob) return;
            let burl = window._shelfThumbCache.get(origSrc);
            if (!burl) {
              burl = URL.createObjectURL(blob);
              setShelfThumbCache(origSrc, burl);
            }
            if (myShrinkGen === window._shelfShrinkGen && imEl.isConnected) {
              imEl.src = burl;
              imEl.style.visibility = "";
              imEl.removeAttribute("data-orig-cov");
            }
          }, "image/jpeg", 0.88);
        } catch {
          releaseCanvas(cvSrc);
          releaseCanvas(cvH);
          releaseCanvas(cv);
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
      unitEl.querySelectorAll(".sp-cover-full img[data-orig-cov]").forEach((imEl) => {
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
      if (unitEl.dataset.hydrated !== "1") {
        hydrateShelfUnit(unitEl);
        return;
      }
      unitEl.querySelectorAll(".sp-cover-full img[data-paused-src]").forEach((imEl) => {
        const ps = imEl.dataset.pausedSrc;
        delete imEl.dataset.pausedSrc;
        if (ps) {
          imEl.src = ps;
          imEl.style.visibility = "";
        }
      });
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
    if (m) return { from: Math.max(1, Number(m[1])), to: Math.max(1, Number(m[2])) };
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
        if (hasRangeFromLine && !isExplicitRange && Number.isFinite(plainNum) && plainNum <= 100) {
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
        } else if (digits > 0 && digits <= 100 && p.match(/^\d+$/)) {
          discount = digits;
        }
      }
    } else {
      // Cú pháp tự nhiên không cần dấu |:
      // "Chainsaw Man (1-16)", "Chainsaw Man - 16 tập", "Chainsaw Man 1-16"
      let m = line.match(/^(.*?)\s*[\(\[]\s*(\d+)\s*[-–~]\s*(\d+)\s*[\)\]]\s*$/);
      if (m) {
        title = m[1].trim();
        from = Math.max(1, Number(m[2]));
        to = Math.max(from, Number(m[3]));
      } else {
        m = line.match(/^(.*?)\s*[-–:,]?\s*(\d+)\s*[-–~]\s*(\d+)\s*(?:tập|tap|vol)?$/i);
        if (m && m[1].trim().length >= 2) {
          title = m[1].trim();
          from = Math.max(1, Number(m[2]));
          to = Math.max(from, Number(m[3]));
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
  let currentCover = resolveImg(s?.cover || "");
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

    const setPreview = (url) => {
      currentCover = url || "";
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
      if (currentCover) clearedCoverBackup = currentCover;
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
        s.cover = currentCover;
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
        cover: currentCover,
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
            publisher: it.publisher,
            distributor: batchDistributor,
            spineLabelMode: "pub",
            category: defs.category,
            status: "Đang theo",
            aliases: "",
            note: "",
            cover: "",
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
  let currentSecImg = resolveImg(sec?.image || "");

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

    const setSecPreview = (url) => {
      currentSecImg = url || "";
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
      if (currentSecImg) clearedSecImgBackup = currentSecImg;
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
    body.querySelector("#backFromSecFormBtn").addEventListener("click", () => {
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
        sec.image = currentSecImg;
        sec.note = fd.get("note").trim();
        saveState();
        renderBooks();
        renderNews();
        openSectionDetail(seriesId, sec.id);
        showToast("Đã cập nhật mục.");
      } else {
        const newSec = {
          id: uid(),
          name,
          image: currentSecImg,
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
  const firstCp = Number(entries[0]?.vol?.coverPrice) || 35000;
  const firstPp = Number(entries[0]?.vol?.paidPrice) || 0;
  const initDisc = firstCp > 0 && firstPp <= firstCp ? Math.round(((firstCp - firstPp) / firstCp) * 100) : 15;
  const curTotalCover = entries.reduce((a, e) => a + (Number(e.vol.coverPrice) || 0), 0);
  const curTotalPaid = entries.reduce((a, e) => a + (Number(e.vol.paidPrice) || 0), 0);

  let scope = "all"; // "all" | "range" | "pick"
  const pickedIds = new Set(entries.map((e) => e.vol.id));
  const titleStr = sec ? `${s.title} / ${sec.name} — Sửa giá / CK lô` : `${s.title} — Sửa giá / CK cả bộ`;
  const goBack = () => {
    if (sec) openSectionDetail(seriesId, sec.id);
    else openSeriesDetail(seriesId);
  };

  const html = `
    <form id="bpBatchForm" class="form-grid" style="gap:10px;">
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
          <input type="number" step="0.5" id="bpFromIn" value="${esc(minNum)}" />
        </div>
        <div class="field">
          <label>Đến tập</label>
          <input type="number" step="0.5" id="bpToIn" value="${esc(maxNum)}" />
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
          <input type="number" min="0" id="bpUnitCoverIn" value="${esc(firstCp)}" />
        </div>
        <div class="field">
          <label>Chiết khấu (%)</label>
          <input type="number" min="0" max="100" step="0.5" id="bpDiscIn" value="${esc(initDisc)}" />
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
      const btn = e.target.closest("button[data-bps]");
      if (!btn || btn.dataset.bps === scope) return;
      scope = btn.dataset.bps;
      scopeSw.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b === btn));
      SFX.filter();
      refreshPreview();
    });

    if (pickGrid) {
      pickGrid.addEventListener("click", (e) => {
        const pill = e.target.closest("[data-bp-vid]");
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
      <form id="bdBatchForm" class="form-grid" style="gap:10px;">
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
            <input type="number" step="0.5" id="bdFromIn" value="${esc(minNum)}" />
          </div>
          <div class="field">
            <label>Đến tập</label>
            <input type="number" step="0.5" id="bdToIn" value="${esc(maxNum)}" />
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
          <span>Đánh dấu "Mua từ trước" (bỏ khỏi hạn mức tháng & Kỷ niệm Tháng/Năm)</span>
        </label>

        <div class="boxset-hint mono" id="bdBatchSummary"></div>

        <div class="modal-actions" style="justify-content:space-between; flex-wrap:wrap;">
          <button type="button" class="btn btn-sm" id="bdBackBtn1">Quay lại</button>
          <button type="submit" class="btn btn-sm btn-primary" id="bdBatchSaveBtn">Lưu ngày mua cả lô</button>
        </div>
      </form>

      <!-- TAB 2: CHỈNH TỪNG QUYỂN -->
      <form id="bdEachForm" class="form-grid" style="display:none; gap:10px;">
        <div class="small-muted">
          Sửa nhanh ngày mua cho từng quyển bên dưới rồi bấm <strong>Lưu tất cả</strong> — mọi ngày đã sửa sẽ tự đồng bộ vào Kỷ niệm.
        </div>
        <div class="date-row-list" id="bdEachList">
          ${entries
            .map(({ sec: sc, vol: v }) => {
              const vDate = v.date && /^\d{4}-\d{2}-\d{2}/.test(v.date) ? v.date.slice(0, 10) : todayISO();
              const vTitle = v.title || `Tập ${v.number}`;
              const extra = !sec ? ` · ${sc.name}` : "";
              const badge = v.dateCustom ? ` · ✓` : "";
              return `
                <div class="date-row-item">
                  <div style="min-width:0;">
                    <div style="font-size:12.5px; font-weight:600; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(vTitle)}</div>
                    <div class="small-muted mono" style="font-size:10.5px;">${fmtMoney(v.paidPrice)}${esc(extra)}${badge}</div>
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
      summaryEl.textContent = tgts.length
        ? `Cập nhật ngày ${fmtDateVNShort(dVal)} cho ${tgts.length} tập · Tự đồng bộ vào Kỷ niệm.`
        : "Chưa có tập nào khớp phạm vi đang chọn.";
    };

    modeSwitch.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-bdm]");
      if (!btn || btn.dataset.bdm === tabMode) return;
      tabMode = btn.dataset.bdm;
      modeSwitch.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b === btn));
      batchForm.style.display = tabMode === "batch" ? "grid" : "none";
      eachForm.style.display = tabMode === "each" ? "grid" : "none";
      SFX.filter();
    });

    scopeSwitch.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-bds]");
      if (!btn || btn.dataset.bds === batchScope) return;
      batchScope = btn.dataset.bds;
      scopeSwitch.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b === btn));
      SFX.filter();
      refreshSummary();
    });

    [fromIn, toIn, dateIn].forEach((el) => el.addEventListener("input", refreshSummary));

    body.querySelectorAll("#bdDatePresets [data-dshift]").forEach((btn) => {
      btn.addEventListener("click", () => {
        dateIn.value = shiftDateISO(Number(btn.dataset.dshift) || 0);
        SFX.filter();
        refreshSummary();
      });
    });

    if (pickGrid) {
      pickGrid.addEventListener("click", (e) => {
        const pill = e.target.closest("[data-pick-vid]");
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
        v.dateCustom = !keepLegacy;
        if (tagTxt) v.memoryTag = tagTxt;
        v.isLegacy = keepLegacy;
      });
      saveState();
      refreshBooksLight(seriesId);
      renderSpending();
      SFX.success();
      spawnCelebration(undefined, undefined, 14);
      goBack();
      showToast(`Đã cập nhật ngày ${fmtDateVNShort(chosenDate)} cho ${targets.length} tập & đồng bộ Kỷ niệm!`, { undoable: true });
    });

    eachForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const inputs = [...body.querySelectorAll("#bdEachList input[data-each-vid]")];
      const byId = new Map(entries.map((x) => [x.vol.id, x.vol]));
      const changed = [];
      inputs.forEach((inp) => {
        const val = inp.value;
        const orig = inp.dataset.origDate;
        const v = byId.get(inp.dataset.eachVid);
        if (v && val && val !== orig) {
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


      <label class="check-inline">
        <input type="checkbox" name="isLegacy" id="volLegacyChk" ${v?.isLegacy ? "checked" : ""} />
        <span>Mua từ trước (không tính vào hạn mức tháng & Kỷ niệm Tháng/Năm)</span>
      </label>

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
      volDateInput.addEventListener("change", () => { volDateTouched = true; });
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
      const rec = {
        id: v?.id || uid(),
        number: Number(fd.get("number")),
        title: (fd.get("volTitle") || "").trim(),
        coverPrice: Math.max(0, Number(fd.get("coverPrice")) || 0),
        paidPrice: Math.max(0, Number(fd.get("paidPrice")) || 0),
        date: chosenDate,
        dateCustom: !isLegacyVal && Boolean(volDateTouched || v?.dateCustom || (chosenDate !== baselineDate)),
        memoryTag: (fd.get("memoryTag") || "").trim(),
        isLegacy: isLegacyVal,
        image: currentImg,
        note: (fd.get("note") || "").trim(),
        groupId: v?.groupId || "",
        groupLabel: v?.groupLabel || "",
      };
      sec.volumes = sec.volumes || [];
      if (!v && sec.volumes.some((x) => Number(x.number) === rec.number)) {
        if (!(await appConfirm(`Mục "${sec.name}" đã có Tập ${rec.number}. Bạn vẫn muốn thêm 1 cuốn Tập ${rec.number} nữa?`, { title: "Trùng số tập" }))) return;
      }
      if (v) {
        pushUndo(`sửa tập ${v.number} (${s.title})`);
        const idx = sec.volumes.findIndex((x) => x.id === volId);
        if (idx >= 0) sec.volumes[idx] = rec;
        else sec.volumes.push(rec);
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
        showToast(v ? "Đã lưu tập." : `Đã thêm tập ${rec.number}.`);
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
          <input name="from" type="number" min="1" required value="${maxNum + 1}" />
        </div>
        <div class="field">
          <label>Đến tập *</label>
          <input name="to" type="number" min="1" required value="${maxNum + (looksLikeBox ? 5 : 10)}" />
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
    let bulkDateTouched = false;
    if (bulkDateIn) bulkDateIn.addEventListener("change", () => { bulkDateTouched = true; });

    const updateUI = () => {
      const isTotal = modeSel.value === "total";
      totalWrap.style.display = isTotal ? "grid" : "none";
      unitWrap.style.display = isTotal ? "none" : "grid";
      const f = Math.round(Number(form.from.value) || 0);
      const t = Math.round(Number(form.to.value) || 0);
      const count = t - f + 1;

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

      if (count < 1) {
        preview.textContent = "Đến tập phải lớn hơn hoặc bằng Từ tập.";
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
      if (!Number.isFinite(f) || !Number.isFinite(t) || t < f || t - f > 150) {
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
        dateCustom: !bulkIsLegacy && Boolean(bulkDateTouched || chosenBulkDate !== todayISO()),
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
          <input id="baiStartNumIn" type="number" min="1" value="${esc(firstNum)}" />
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
          const startN = Math.max(1, Math.round(Number(startNumIn.value) || 1));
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
                isLegacy: false,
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
  const allItems = collectBookstoreCheckItems();
  const ongoingItems = allItems.filter((x) => x.isOngoing);
  const missingItems = allItems.filter((x) => x.missing.length > 0);
  let activeTab = initialTab === "missing" && missingItems.length ? "missing" : "ongoing";
  let activePub = "Tất cả";
  let searchQ = "";

  const html = `
    <div class="form-grid" style="gap:9px;">
      <div class="scope-switch" id="bsTabSwitch" style="margin-bottom:0;">
        <button type="button" class="${activeTab === "ongoing" ? "active" : ""}" data-bstab="ongoing">Đang theo <span class="mono">(${ongoingItems.length})</span></button>
        <button type="button" class="${activeTab === "missing" ? "active" : ""}" data-bstab="missing">Đang thiếu <span class="mono">(${missingItems.length})</span></button>
      </div>

      <div class="search-wrap">
        <svg class="search-ico" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><line x1="20" y1="20" x2="16.65" y2="16.65"/></svg>
        <input type="search" class="search-input cov-strip-search" id="bsSearchInput" placeholder="Gõ nhanh tên truyện đang cầm trên tay..." autocomplete="off" />
      </div>

      <div class="chip-row" id="bsPubChips" style="margin-bottom:0;"></div>

      <div class="small-muted mono" id="bsStatusLine" style="display:flex; justify-content:space-between; align-items:center; gap:6px;"></div>

      <div class="bs-list" id="bsListContainer"></div>
    </div>`;

  openModal("Đi nhà sách — Check 3s", html, (body) => {
    const tabSw = body.querySelector("#bsTabSwitch");
    const searchIn = body.querySelector("#bsSearchInput");
    const pubRow = body.querySelector("#bsPubChips");
    const statusLine = body.querySelector("#bsStatusLine");
    const listEl = body.querySelector("#bsListContainer");

    const getBaseList = () => (activeTab === "missing" ? missingItems : ongoingItems);

    const renderPubChips = () => {
      const base = getBaseList();
      const pubCounts = new Map();
      base.forEach((it) => {
        const p = findCanonicalPublisher(it.series.publisher);
        pubCounts.set(p, (pubCounts.get(p) || 0) + 1);
      });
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
      const base = getBaseList();
      const q = normVN(searchQ);
      const qComp = q.replace(/\s+/g, "");
      const filtered = base.filter((it) => {
        if (activePub !== "Tất cả" && findCanonicalPublisher(it.series.publisher) !== activePub) return false;
        if (q) {
          const hayComp = it.searchHay.replace(/\s+/g, "");
          if (!it.searchHay.includes(q) && !(qComp.length >= 2 && hayComp.includes(qComp))) return false;
        }
        return true;
      });

      const totalMissInView = filtered.reduce((a, x) => a + x.missing.length, 0);
      statusLine.innerHTML = `<span>${filtered.length} bộ${totalMissInView ? ` · ${totalMissInView} tập thiếu` : ""}</span><span>Chạm bộ để mở · +T để thêm</span>`;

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
          const missTxt = it.missing.length
            ? it.missing.length <= 6
              ? it.missing.join(", ")
              : `${it.missing.slice(0, 5).join(", ")}… (+${it.missing.length - 5})`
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
          return `
            <div class="bs-row" data-bs-open="${esc(s.id)}">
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
              </div>
              <div class="bs-right">
                <div class="bs-latest mono" title="Tập mới nhất đang có">${esc(maxLabel)}</div>
                <button type="button" class="btn btn-sm btn-primary bs-quick-btn mono" data-bs-add="${esc(s.id)}::${esc(it.primarySec ? it.primarySec.id : "")}::${esc(it.nextVol)}" title="Thêm nhanh Tập ${esc(it.nextVol)}">+ T.${esc(it.nextVol)}</button>
              </div>
            </div>`;
        })
        .join("");
    };

    tabSw.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-bstab]");
      if (!btn || btn.dataset.bstab === activeTab) return;
      activeTab = btn.dataset.bstab;
      tabSw.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b === btn));
      SFX.filter();
      renderPubChips();
      renderRows();
    });

    pubRow.addEventListener("click", (e) => {
      const chip = e.target.closest("button[data-bspub]");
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
      const addBtn = e.target.closest("[data-bs-add]");
      if (addBtn) {
        e.stopPropagation();
        const [sid, secId, nextStr] = addBtn.dataset.bsAdd.split("::");
        SFX.openBook();
        if (secId) openVolumeForm(sid, secId, null, Number(nextStr) || 1);
        else openSeriesDetail(sid);
        return;
      }
      const row = e.target.closest("[data-bs-open]");
      if (row) {
        SFX.openBook();
        openSeriesDetail(row.dataset.bsOpen);
      }
    });

    renderPubChips();
    renderRows();
  });
}

/* tusach-books-v75 */
