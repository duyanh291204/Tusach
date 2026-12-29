/* =====================================================================
   FILE: tab-deals.js
   NỘI DUNG: Tab 3 — Săn kèo: Wishlist, Bảng Truy Nã, phát hiện thiếu tập tới Full & Giỏ săn tạm tính
   ===================================================================== */
"use strict";

/* ===== news.js (Tab 3: Săn kèo / Wishlist & Lấp lỗ) ===== */

function parseMoneyInput(raw) {
  const digits = String(raw ?? "").replace(/[^\d]/g, "");
  return digits ? Math.max(0, Number(digits) || 0) : 0;
}

function normalizeVolNum(n) {
  const num = Number(n);
  if (!Number.isFinite(num) || num < 0) return null;
  return Math.round(num * 10) / 10;
}

function parseTargetVolList(raw, maxCount = 150) {
  const out = new Set();
  const addNum = (val) => {
    const n = normalizeVolNum(val);
    if (n !== null && out.size < maxCount) out.add(n);
  };

  if (Array.isArray(raw)) {
    raw.forEach(addNum);
  } else {
    const cleaned = String(raw ?? "")
      .replace(/[–—~]/g, "-")
      .replace(/\s*(?:đến|den|tới|toi|to)\s*/gi, "-")
      .replace(/(?:tập|tap|vol\.?|#)/gi, " ")
      .replace(/\s*-\s*/g, "-")
      .trim();
    if (cleaned) {
      const tokens = cleaned.split(/[,;\s/&+]+/).filter(Boolean);
      for (const tok of tokens) {
        const rangeM = tok.match(/^(\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)$/);
        if (rangeM) {
          let a = normalizeVolNum(rangeM[1]);
          let b = normalizeVolNum(rangeM[2]);
          if (a === null || b === null) continue;
          if (a > b) [a, b] = [b, a];
          if (Number.isInteger(a) && Number.isInteger(b)) {
            const limitEnd = Math.min(b, a + maxCount - 1);
            for (let k = a; k <= limitEnd && out.size < maxCount; k++) out.add(k);
          } else {
            addNum(a);
            addNum(b);
          }
        } else {
          const singleM = tok.match(/^(\d+(?:\.\d+)?)$/);
          if (singleM) addNum(singleM[1]);
        }
      }
    }
  }
  return [...out].sort((a, b) => a - b);
}

function formatTargetVolList(volsOrRaw) {
  const nums = parseTargetVolList(volsOrRaw);
  if (!nums.length) return "";
  const parts = [];
  let start = nums[0];
  let prev = nums[0];
  for (let i = 1; i < nums.length; i++) {
    const cur = nums[i];
    if (Number.isInteger(prev) && Number.isInteger(cur) && cur === prev + 1) {
      prev = cur;
    } else {
      parts.push(start === prev ? String(start) : `${start}-${prev}`);
      start = cur;
      prev = cur;
    }
  }
  parts.push(start === prev ? String(start) : `${start}-${prev}`);
  return parts.join(", ");
}

function getPinTargetVols(item) {
  if (!item) return [];
  if (Array.isArray(item.targetVols) && item.targetVols.length) {
    return parseTargetVolList(item.targetVols);
  }
  return parseTargetVolList(item.targetVol || "");
}

function getPinVolImageMap(item) {
  const raw = item?.volImages;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out = {};
  for (const k of Object.keys(raw)) {
    const val = raw[k];
    if (typeof val === "string" && val.trim()) {
      out[String(k)] = val.trim();
    }
  }
  return out;
}

function getPinVolImageRef(item, volNum) {
  const key = String(volNum);
  const vImg = item?.volImages && typeof item.volImages === "object" ? item.volImages[key] : "";
  if (typeof vImg === "string" && vImg.trim()) return vImg.trim();
  return typeof item?.image === "string" ? item.image : "";
}

function collectPinAllImgRefs(item) {
  if (!item || typeof item !== "object") return [];
  const raw = [
    item.image,
    ...(item.volImages && typeof item.volImages === "object" ? Object.values(item.volImages) : []),
  ];
  return [...new Set(raw.filter((ref) => typeof ref === "string" && ref.trim()).map((ref) => ref.trim()))];
}

function extractSafeDealUrl(raw) {
  const s = String(raw || "").trim();
  if (!s) return "";
  const httpMatch = s.match(/https?:\/\/[^\s"'<>]+/i);
  if (httpMatch) {
    const clean = httpMatch[0].replace(/[.,;!?)\]]+$/, "");
    try {
      const u = new URL(clean);
      if (u.protocol === "http:" || u.protocol === "https:") return u.href;
    } catch {}
  }
  if (/^(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)+(?:\/[^\s"'<>]*)?$/i.test(s)) {
    try {
      const u = new URL("https://" + s);
      if (u.hostname && u.hostname.includes(".")) return u.href;
    } catch {}
  }
  return "";
}

function safeRefreshDealViews(includeBooks = false) {
  if (includeBooks && typeof renderBooks === "function") {
    try { renderBooks(); } catch (err) { console.warn("renderBooks error:", err); }
  }
  try { renderNews(); } catch (err) { console.warn("renderNews error:", err); }
  if (typeof renderMerch === "function") {
    try { renderMerch(); } catch (err) { console.warn("renderMerch error:", err); }
  }
  if (typeof renderSpending === "function") {
    try { renderSpending(); } catch (err) { console.warn("renderSpending error:", err); }
  }
}

function countdownText(dateStr) {
  if (!dateStr) return "";
  const target = new Date(dateStr + "T00:00:00");
  if (isNaN(target.getTime())) return dateStr;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const diff = Math.round((target - now) / 86400000);
  if (diff > 0) return `${dateStr} (còn ${diff} ngày)`;
  if (diff === 0) return `${dateStr} (hôm nay)`;
  return `${dateStr} (đã qua ${Math.abs(diff)} ngày)`;
}

function getBountyCountdownBadge(dateStr) {
  if (!dateStr) return null;
  const target = new Date(dateStr + "T00:00:00");
  if (isNaN(target.getTime())) return null;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const diff = Math.round((target - now) / 86400000);
  if (diff === 0) return { text: "H.NAY", cls: "is-today" };
  if (diff > 0 && diff <= 7) return { text: `CÒN ${diff}N`, cls: "is-soon" };
  if (diff > 7) return { text: `CÒN ${diff}N`, cls: "is-upcoming" };
  return { text: `QUA ${Math.abs(diff)}N`, cls: "is-past" };
}

const _NEWS_VIEW_LS_KEY = "tusach_news_view_mode";
let _bountyNewsView = null;

function getEffectiveNewsView() {
  if (_bountyNewsView === "board" || _bountyNewsView === "grid" || _bountyNewsView === "list") {
    return _bountyNewsView;
  }
  try {
    const saved = localStorage.getItem(_NEWS_VIEW_LS_KEY);
    if (saved === "board" || saved === "grid" || saved === "list") {
      _bountyNewsView = saved;
      return _bountyNewsView;
    }
  } catch {}
  _bountyNewsView = state.newsView === "list" ? "list" : state.newsView === "grid" ? "grid" : "board";
  return _bountyNewsView;
}

function setEffectiveNewsView(mode) {
  const next = mode === "list" ? "list" : mode === "grid" ? "grid" : "board";
  _bountyNewsView = next;
  try { localStorage.setItem(_NEWS_VIEW_LS_KEY, next); } catch {}
  state.newsView = next;
}

function ensureNewsBoardModeButton() {
  const seg = document.getElementById("newsViewSeg");
  if (!seg) return;
  const gridBtn = seg.querySelector('button[data-nmode="grid"]');
  if (gridBtn && gridBtn.textContent.trim() !== "Lưới") {
    gridBtn.textContent = "Lưới";
  }
  seg.querySelectorAll('button[data-nmode="board"]').forEach((el) => el.remove());

  let boardBtn = seg.querySelector('button[data-bb-mode="board"]');
  if (!boardBtn) {
    boardBtn = document.createElement("button");
    boardBtn.type = "button";
    boardBtn.dataset.bbMode = "board";
    boardBtn.textContent = "Bảng ghim";
    seg.appendChild(boardBtn);
  }

  if (seg.dataset.bbSegCapture !== "1") {
    seg.dataset.bbSegCapture = "1";
    seg.addEventListener("click", (e) => {
      const btn = e.target && e.target.closest ? e.target.closest("button") : null;
      if (!btn || !seg.contains(btn)) return;
      const mode = btn.dataset.bbMode || btn.dataset.nmode || "";
      if (mode !== "list" && mode !== "grid" && mode !== "board") return;
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      if (getEffectiveNewsView() === mode) return;
      setEffectiveNewsView(mode);
      if (typeof saveState === "function") saveState();
      renderNews();
      if (typeof SFX !== "undefined" && typeof SFX.filter === "function") SFX.filter();
    }, true);
  }
}

function getBountyCardSubLine(grp) {
  const allVols = [];
  (grp.items || []).forEach((it) => {
    const tv = getPinTargetVols(it);
    if (tv.length) allVols.push(...tv);
  });
  const pub = grp.publisher || "Khác";
  const volText = allVols.length ? formatTargetVolList(allVols) : "";
  if (volText) return `${pub} · T.${volText}`;
  if (grp.items && grp.items.length === 1 && grp.items[0].type) {
    return `${pub} · ${typeLabel(grp.items[0].type)}`;
  }
  return pub;
}

function findBountyCardByGroupKey(groupKey) {
  const container = document.getElementById("newsContainer");
  if (!container || !groupKey) return null;
  const cards = container.querySelectorAll(".bb-card[data-bb-group]");
  for (let i = 0; i < cards.length; i++) {
    if (cards[i].dataset.bbGroup === groupKey) return cards[i];
  }
  return null;
}

function playBountyCapturedFx(cardEl, opts = {}) {
  const targetTab = opts.targetTab === "merch" ? "merch" : "books";
  const flyAway = Boolean(opts.flyAway);
  const onDone = typeof opts.onDone === "function" ? opts.onDone : () => {};

  if (!cardEl || !cardEl.isConnected) {
    onDone();
    return;
  }

  try {
    cardEl.scrollIntoView({ block: "nearest", behavior: "smooth" });
  } catch {}

  cardEl.classList.remove("is-stamping");
  void cardEl.offsetWidth;
  cardEl.classList.add("is-stamping");

  if (typeof SFX !== "undefined" && typeof SFX.stamp === "function") {
    SFX.stamp();
  }

  const richFx = typeof isRichFx === "function" ? isRichFx() : true;
  if (!richFx || !flyAway) {
    setTimeout(() => {
      if (cardEl && cardEl.isConnected) cardEl.classList.remove("is-stamping");
      onDone();
    }, 560);
    return;
  }

  setTimeout(() => {
    if (!cardEl || !cardEl.isConnected) {
      onDone();
      return;
    }
    const rect = cardEl.getBoundingClientRect();
    const targetBtn = document.querySelector(`.tab-btn[data-tab="${targetTab}"]`);
    if (!targetBtn || rect.width < 10 || rect.height < 10) {
      onDone();
      return;
    }

    const tRect = targetBtn.getBoundingClientRect();
    const dx = tRect.left + tRect.width * 0.5 - (rect.left + rect.width * 0.5);
    const dy = tRect.top + tRect.height * 0.5 - (rect.top + rect.height * 0.5);

    const clone = cardEl.cloneNode(true);
    clone.classList.remove("bb-card-in", "fx-card-in", "is-stamping", "is-pressed");
    clone.classList.add("bb-fly-clone");
    clone.style.left = rect.left + "px";
    clone.style.top = rect.top + "px";
    clone.style.width = rect.width + "px";
    clone.style.height = rect.height + "px";
    document.body.appendChild(clone);

    cardEl.style.opacity = "0";
    cardEl.style.pointerEvents = "none";

    const finishFly = () => {
      if (clone.parentNode) clone.parentNode.removeChild(clone);
      targetBtn.classList.remove("bb-tab-catch");
      void targetBtn.offsetWidth;
      targetBtn.classList.add("bb-tab-catch");
      setTimeout(() => targetBtn.classList.remove("bb-tab-catch"), 420);
      onDone();
    };

    if (typeof clone.animate === "function") {
      const anim = clone.animate(
        [
          { transform: "translate3d(0px, 0px, 0) scale(1) rotate(0deg)", opacity: 1 },
          {
            transform: `translate3d(${(dx * 0.36).toFixed(1)}px, ${(dy * 0.22 - 34).toFixed(1)}px, 0) scale(0.74) rotate(-8deg)`,
            opacity: 0.96,
            offset: 0.38,
          },
          {
            transform: `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(0.14) rotate(14deg)`,
            opacity: 0.14,
          },
        ],
        { duration: 460, easing: "cubic-bezier(0.32, 0.08, 0.24, 1)", fill: "forwards" }
      );
      let doneCalled = false;
      const safeFinish = () => {
        if (doneCalled) return;
        doneCalled = true;
        finishFly();
      };
      anim.onfinish = safeFinish;
      setTimeout(safeFinish, 520);
    } else {
      clone.style.transition = "transform 0.44s cubic-bezier(0.32, 0.08, 0.24, 1), opacity 0.44s ease";
      requestAnimationFrame(() => {
        clone.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(0.14) rotate(14deg)`;
        clone.style.opacity = "0.14";
      });
      setTimeout(finishFly, 470);
    }
  }, 460);
}

function collectAllMissingGaps() {
  const gaps = [];
  (state.series || []).forEach((s) => {
    const totalVols = Number(s.totalVolumes) || 0;
    (s.sections || []).forEach((sec) => {
      // Chỉ đề xuất lấp lỗ cho bản thường (bỏ qua Limited / Đặc biệt / Boxset / Artbook)
      if (isSpecialSection(sec)) return;
      const vols = sec.volumes || [];
      const internalMissing = findMissingVolumes(vols);
      let maxNum = 0;
      vols.forEach((v) => {
        const n = Number(v.number);
        if (Number.isInteger(n) && n > maxNum) maxNum = n;
      });
      const trailingMissing = [];
      if (totalVols > 0 && maxNum > 0 && maxNum < totalVols) {
        const endNum = Math.min(totalVols, maxNum + 30);
        for (let k = maxNum + 1; k <= endNum; k++) {
          trailingMissing.push(k);
        }
      }
      const missing = [...internalMissing, ...trailingMissing];
      if (missing.length) {
        const lastVol = vols[vols.length - 1];
        const estUnit = lastVol ? Number(lastVol.paidPrice) || 30000 : 30000;
        gaps.push({
          seriesId: s.id,
          sectionId: sec.id,
          title: s.title,
          sectionName: sec.name,
          publisher: s.publisher || "Khác",
          cover: resolveImg(s.cover),
          missing,
          internalCount: internalMissing.length,
          trailingCount: trailingMissing.length,
          totalVolumes: totalVols,
          estTotal: estUnit * missing.length,
        });
      }
    });
  });
  return gaps;
}

const _expandedWishGroups = new Set();
let _lastWishlistGroupsMap = new Map();
let newsQuickFilter = "all"; // "all" | "dated" | "noprice" | "giftfes"
let wishSimActive = false;
const _wishSimSelectedIds = new Set();

function computeCurrentMonthSpent() {
  const now = new Date();
  const currentYM = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  let total = 0;
  (state.series || []).forEach((s) => {
    (s.sections || []).forEach((sec) => {
      (sec.volumes || []).forEach((v) => {
        if (!v.isLegacy && (v.date || "").slice(0, 7) === currentYM) {
          total += Number(v.paidPrice) || 0;
        }
      });
    });
  });
  (state.giftGroups || []).forEach((g) => {
    (g.gifts || []).forEach((m) => {
      if (!m.isLegacy && (m.date || "").slice(0, 7) === currentYM) {
        total += Number(m.price) || 0;
      }
    });
  });
  return total;
}

function toggleWishSimGroupSelection(groupKey) {
  const grp = _lastWishlistGroupsMap.get(groupKey) || getAllWishlistGroupByKey(groupKey);
  if (!grp || !grp.items || !grp.items.length) return;
  const allSelected = grp.items.every((it) => _wishSimSelectedIds.has(it.id));
  grp.items.forEach((it) => {
    if (allSelected) _wishSimSelectedIds.delete(it.id);
    else _wishSimSelectedIds.add(it.id);
  });
  if (typeof SFX !== "undefined" && typeof SFX.filter === "function") SFX.filter();
  renderNews();
}

function toggleWishSimItemSelection(itemId) {
  if (!itemId) return;
  if (_wishSimSelectedIds.has(itemId)) _wishSimSelectedIds.delete(itemId);
  else _wishSimSelectedIds.add(itemId);
  if (typeof SFX !== "undefined" && typeof SFX.filter === "function") SFX.filter();
  renderNews();
}

function commitWishSimBatch() {
  const selectedItems = (state.pinned || []).filter((p) => _wishSimSelectedIds.has(p.id));
  if (!selectedItems.length) return;

  if (!Array.isArray(state.series)) state.series = [];
  if (!Array.isArray(state.giftGroups)) state.giftGroups = [];

  pushUndo(`chốt nhập ${selectedItems.length} kèo Wishlist`);
  const todayStr = todayISO();
  let addedVolCount = 0;
  let addedGiftCount = 0;
  const committedIds = new Set();

  selectedItems.forEach((item) => {
    committedIds.add(item.id);
    const dealVols = getPinTargetVols(item);
    const isGiftOnly = item.type === "fes" || (item.type === "gift" && !dealVols.length);
    const linkedSeries = item.linkedSeriesId
      ? state.series.find((s) => s.id === item.linkedSeriesId)
      : typeof findMatchingSeriesByTitle === "function"
      ? findMatchingSeriesByTitle(item.linkedSeriesTitle || item.title)
      : null;
    const baseTitle = linkedSeries
      ? linkedSeries.title
      : String(item.linkedSeriesTitle || item.title || "Chưa đặt tên").trim() || "Chưa đặt tên";
    const estPrice = Number(item.estPrice) || 0;
    const carriedImg = item.image || Object.values(getPinVolImageMap(item))[0] || "";

    if (!isGiftOnly) {
      let targetSeries =
        linkedSeries || state.series.find((s) => normVN(s.title) === normVN(baseTitle)) || null;
      if (!targetSeries) {
        targetSeries = {
          id: uid(),
          title: baseTitle,
          publisher: item.publisher || "Khác",
          distributor: "",
          spineLabelMode: "pub",
          category: findCanonicalBookCategory("Truyện"),
          status: "Đang theo",
          aliases: "",
          note: "",
          cover: carriedImg,
          sections: [],
          createdAt: todayStr,
        };
        state.series.unshift(targetSeries);
      } else if (!targetSeries.cover && carriedImg) {
        targetSeries.cover = carriedImg;
      }

      const secName =
        item.linkedSectionName ||
        (item.type === "reprint" ? "Tái bản" : item.type === "gift" ? "Limited" : "Bản thường");
      targetSeries.sections = targetSeries.sections || [];
      let sec = targetSeries.sections.find((x) => normVN(x.name) === normVN(secName));
      if (!sec) {
        sec = { id: uid(), name: secName, image: "", note: "", volumes: [] };
        targetSeries.sections.push(sec);
      }

      let volsToAdd = [...dealVols];
      if (!volsToAdd.length) {
        const allV = getAllSeriesVolumes(targetSeries);
        const maxV = allV.reduce((m, v) => Math.max(m, Math.floor(Number(v.number) || 0)), 0);
        volsToAdd = [maxV > 0 ? maxV + 1 : 1];
      }

      const count = volsToAdd.length;
      const basePaid = count <= 1 ? estPrice : Math.floor(estPrice / count);
      const remPaid = count <= 1 ? 0 : estPrice - basePaid * count;

      volsToAdd.forEach((num, idx) => {
        const isLast = idx === count - 1;
        const perVolImg = (item.volImages && item.volImages[String(num)]) || carriedImg;
        sec.volumes.push({
          id: uid(),
          number: num,
          title: "",
          coverPrice: 0,
          paidPrice: basePaid + (isLast ? remPaid : 0),
          date: todayStr,
          dateCustom: true,
          memoryTag: "",
          isLegacy: false,
          isRead: false,
          readDate: "",
          image: perVolImg,
          note: item.gift ? `Quà: ${item.gift}` : "",
          groupId: "",
          groupLabel: "",
        });
        addedVolCount++;
      });

      if (item.gift && String(item.gift).trim()) {
        let group = state.giftGroups.find((g) => normVN(g.title) === normVN(targetSeries.title));
        if (!group) {
          group = {
            id: uid(),
            title: targetSeries.title,
            publisher: targetSeries.publisher || item.publisher || "Khác",
            cover: targetSeries.cover || "",
            note: "",
            createdAt: todayStr,
            gifts: [],
          };
          state.giftGroups.unshift(group);
        }
        group.gifts.unshift({
          id: uid(),
          name: String(item.gift).trim(),
          quantity: 1,
          price: 0,
          source: "Kèm bản ĐB",
          status: "Đã có",
          date: todayStr,
          dateCustom: true,
          isLegacy: false,
          image: "",
          note: `Kèm Tập ${formatTargetVolList(volsToAdd)}`,
        });
        addedGiftCount++;
      }
    } else {
      let group = state.giftGroups.find((g) => normVN(g.title) === normVN(baseTitle));
      if (!group) {
        group = {
          id: uid(),
          title: baseTitle,
          publisher: item.publisher || linkedSeries?.publisher || "Khác",
          cover: linkedSeries?.cover || carriedImg || "",
          note: "",
          createdAt: todayStr,
          gifts: [],
        };
        state.giftGroups.unshift(group);
      }
      group.gifts.unshift({
        id: uid(),
        name: String(item.gift || item.title || baseTitle).trim(),
        quantity: 1,
        price: estPrice,
        source: item.type === "fes" ? "Săn tại Fes" : "Kèm bản ĐB",
        status: "Đã có",
        date: todayStr,
        dateCustom: true,
        isLegacy: false,
        image: carriedImg,
        note: item.note || "",
      });
      addedGiftCount++;
    }
  });

  state.pinned = (state.pinned || []).filter((p) => !committedIds.has(p.id));
  _wishSimSelectedIds.clear();
  wishSimActive = false;
  saveState();
  safeRefreshDealViews(true);
  if (typeof spawnCelebration === "function") spawnCelebration();
  if (typeof SFX !== "undefined" && typeof SFX.success === "function") SFX.success();

  const parts = [];
  if (addedVolCount > 0) parts.push(`${addedVolCount} tập`);
  if (addedGiftCount > 0) parts.push(`${addedGiftCount} quà`);
  showToast(`Đã chốt nhập ${selectedItems.length} kèo (${parts.join(", ") || "hoàn tất"}) vào tủ!`, {
    undoable: true,
  });
}

function resolveWishlistGroupInfo(item) {
  const seriesList = state.series || [];
  let linked = null;
  if (item?.linkedSeriesId) {
    linked = seriesList.find((s) => s.id === item.linkedSeriesId) || null;
  }
  if (!linked && item?.linkedSeriesTitle && typeof findMatchingSeriesByTitle === "function") {
    linked = findMatchingSeriesByTitle(item.linkedSeriesTitle) || null;
  }
  if (!linked && item?.title && item.type !== "fes" && typeof findMatchingSeriesByTitle === "function") {
    linked = findMatchingSeriesByTitle(item.title) || null;
  }
  if (linked) {
    return {
      key: "sid:" + linked.id,
      seriesId: linked.id,
      title: linked.title || item.linkedSeriesTitle || item.title || "Chưa đặt tên",
      publisher: linked.publisher || item.publisher || "Khác",
      distributor: linked.distributor || "",
      seriesCoverRef: linked.cover || "",
      posY: typeof getCoverPosY === "function" ? getCoverPosY(linked) : 25,
    };
  }
  const rawBase = String(item?.linkedSeriesTitle || item?.title || "Kèo lẻ").trim() || "Kèo lẻ";
  const normKey = normVN(rawBase) || rawBase.toLowerCase();
  return {
    key: "name:" + normKey,
    seriesId: "",
    title: rawBase,
    publisher: item?.publisher || "Khác",
    distributor: "",
    seriesCoverRef: "",
    posY: 25,
  };
}

function buildWishlistGroups(items) {
  const map = new Map();
  (items || []).forEach((it) => {
    const info = resolveWishlistGroupInfo(it);
    let grp = map.get(info.key);
    if (!grp) {
      grp = {
        key: info.key,
        seriesId: info.seriesId,
        title: info.title,
        publisher: info.publisher,
        distributor: info.distributor,
        coverRef: info.seriesCoverRef || "",
        posY: info.posY,
        items: [],
        totalEst: 0,
        earliestDate: "",
      };
      map.set(info.key, grp);
    }
    grp.items.push(it);
    grp.totalEst += Number(it.estPrice) || 0;
    if (!grp.coverRef && it.image) grp.coverRef = it.image;
    if (it.releaseDate && (!grp.earliestDate || it.releaseDate < grp.earliestDate)) {
      grp.earliestDate = it.releaseDate;
    }
    if ((!grp.publisher || grp.publisher === "Khác") && it.publisher && it.publisher !== "Khác") {
      grp.publisher = it.publisher;
    }
  });

  let groups = [...map.values()];
  if (filters.newsSort === "date") {
    groups.sort((a, b) => (a.earliestDate || "9999-99-99").localeCompare(b.earliestDate || "9999-99-99"));
  } else if (filters.newsSort === "price") {
    groups.sort((a, b) => (b.totalEst || 0) - (a.totalEst || 0));
  } else if (filters.newsSort === "name") {
    groups.sort((a, b) => VI_COLLATOR.compare(a.title || "", b.title || ""));
  }
  return groups;
}

function getAllWishlistGroupByKey(groupKey) {
  if (!groupKey) return null;
  const allGroups = buildWishlistGroups(state.pinned || []);
  return allGroups.find((g) => g.key === groupKey) || null;
}

function getWishGroupRowSummary(grp) {
  const allVols = [];
  const typeSet = [];
  const secSet = [];
  (grp.items || []).forEach((it) => {
    const tv = getPinTargetVols(it);
    if (tv.length) allVols.push(...tv);
    const tl = typeLabel(it.type);
    if (tl && !typeSet.includes(tl)) typeSet.push(tl);
    if (it.linkedSectionName && !secSet.includes(it.linkedSectionName)) secSet.push(it.linkedSectionName);
  });

  const metaParts = [grp.publisher || "Khác"];
  if (grp.distributor) metaParts.push(grp.distributor);
  if (secSet.length === 1) metaParts.push(secSet[0]);
  else if (typeSet.length) metaParts.push(typeSet.slice(0, 2).join(" · "));

  let line3 = "";
  const volText = allVols.length ? formatTargetVolList(allVols) : "";
  const cd = countdownText(grp.earliestDate);
  if (volText) {
    line3 = `Tập ${volText}${cd ? ` · ${cd}` : ""}`;
  } else if (cd) {
    line3 = cd;
  } else if (grp.items.length === 1 && grp.items[0].gift) {
    line3 = grp.items[0].gift;
  } else if (grp.items.length > 1) {
    const previewNames = grp.items
      .map((x) => x.title)
      .filter((t) => t && normVN(t) !== normVN(grp.title))
      .slice(0, 2);
    if (previewNames.length) line3 = previewNames.join(" · ");
  }

  let badgeText = "";
  if (grp.earliestDate) {
    const target = new Date(grp.earliestDate + "T00:00:00");
    if (!isNaN(target.getTime())) {
      const now = new Date();
      now.setHours(0, 0, 0, 0);
      const diff = Math.round((target - now) / 86400000);
      if (diff === 0) badgeText = "HÔM NAY";
      else if (diff > 0 && diff <= 7) badgeText = `CÒN ${diff}N`;
    }
  }

  return {
    metaLine: metaParts.join(" · "),
    line3,
    badgeText,
  };
}

function renderWishSubItemHtml(it, groupTitle = "", opts = {}) {
  const cd = countdownText(it.releaseDate);
  const tVols = getPinTargetVols(it);
  const tVolDisplay = tVols.length ? formatTargetVolList(tVols) : String(it.targetVol || "").trim();
  const safeLink = extractSafeDealUrl(it.url);
  const thumbSrc = resolveImg(it.image);
  const volImgMap = getPinVolImageMap(it);
  const volImgKeys = tVols.length
    ? tVols.map((n) => String(n))
    : Object.keys(volImgMap).sort((a, b) => Number(a) - Number(b));
  const volImgEntries = volImgKeys
    .map((k) => ({ num: k, ref: volImgMap[k] || "" }))
    .filter((entry) => Boolean(entry.ref));
  const metaParts = [];
  if (it.linkedSectionName) metaParts.push(esc(it.linkedSectionName));
  if (tVolDisplay) metaParts.push(`Tập <strong class="mono">${esc(tVolDisplay)}</strong>`);
  const showSubTitle = Boolean(it.title && (!groupTitle || normVN(it.title) !== normVN(groupTitle) || !metaParts.length));
  const inModalAttr = opts.inModal ? ' data-in-wish-modal="1"' : "";

  const showSimItemChk = Boolean(wishSimActive && !opts.inModal);
  const simItemSel = showSimItemChk && _wishSimSelectedIds.has(it.id);

  return `
    <div class="wish-sub-item ${showSimItemChk ? "is-sim-mode" : ""} ${simItemSel ? "is-sim-selected" : ""}" data-wish-item-id="${esc(it.id)}">
      <div class="wish-sub-head">
        ${showSimItemChk ? `<span class="wish-sim-check mono" aria-hidden="true">${simItemSel ? "✓" : ""}</span>` : ""}
        <span class="tag ${typeTagClass(it.type)}">${typeLabel(it.type)}</span>
        ${tVols.length > 1 ? `<span class="tag tag-accent mono">${tVols.length} tập</span>` : ""}
        ${it.estPrice ? `<span class="wish-sub-price mono">${fmtMoney(it.estPrice)}</span>` : ""}
        ${cd ? `<span class="small-muted mono" style="margin-left:auto;">${esc(cd)}</span>` : ""}
      </div>
      <div class="wish-sub-body">
        ${
          thumbSrc
            ? `<img class="news-thumb wish-sub-thumb" src="${esc(thumbSrc)}" alt="${esc(it.title)}" data-zoom-wish="${esc(it.id)}" style="cursor:zoom-in;" loading="lazy" decoding="async" />`
            : ""
        }
        <div class="news-text">
          ${showSubTitle ? `<div class="wish-sub-title">${esc(it.title)}</div>` : ""}
          ${metaParts.length ? `<div class="small-muted" style="margin-top:2px;">${metaParts.join(" · ")}</div>` : ""}
          ${it.releaseDate && !cd ? `<div class="small-muted mono" style="margin-top:2px;">Ngày mở bán: ${esc(it.releaseDate)}</div>` : ""}
        </div>
      </div>
      ${
        volImgEntries.length >= 2
          ? `<div class="wish-sub-vol-thumbs">
               ${volImgEntries
                 .map((entry) => {
                   const vSrc = resolveImg(entry.ref);
                   return `
                     <button type="button" class="wish-sub-vol-chip" data-zoom-wish-vol="${esc(it.id + "::" + entry.num)}" title="Xem ảnh Tập ${esc(entry.num)}">
                       ${vSrc ? `<img src="${esc(vSrc)}" alt="Tập ${esc(entry.num)}" loading="lazy" decoding="async" />` : `<span class="wish-sub-vol-ph mono">…</span>`}
                       <span class="mono">T.${esc(entry.num)}</span>
                     </button>`;
                 })
                 .join("")}
             </div>`
          : ""
      }
      ${it.gift ? `<div class="news-gift"><strong>Quà / Ghi chú:</strong> ${esc(it.gift)}</div>` : ""}
      <div class="news-actions wish-sub-actions">
        <button type="button" class="btn btn-sm btn-primary" data-import-wish="${esc(it.id)}"${inModalAttr}>Đã mua → Vào tủ</button>
        <button type="button" class="btn btn-sm" data-edit-wish="${esc(it.id)}"${inModalAttr}>Sửa</button>
        <button type="button" class="btn btn-sm btn-danger" data-del-wish="${esc(it.id)}"${inModalAttr}>Xoá</button>
        ${
          safeLink
            ? `<a class="btn btn-sm" href="${esc(safeLink)}" target="_blank" rel="noopener noreferrer" style="margin-left:auto;">Link</a>`
            : ""
        }
      </div>
    </div>`;
}

function getGroupPrefillPayload(grp, returnGroupKey = "") {
  if (!grp) return returnGroupKey ? { returnGroupKey } : null;
  return {
    seriesId: grp.seriesId || "",
    title: grp.title || "",
    groupTitle: grp.seriesId ? "" : (grp.title || ""),
    publisher: grp.publisher || "",
    returnGroupKey: returnGroupKey || "",
  };
}

async function openWishlistGroupModal(groupKey) {
  const modalTok = claimModalOpenToken();
  let grp = _lastWishlistGroupsMap.get(groupKey) || getAllWishlistGroupByKey(groupKey);
  if (!grp || !grp.items.length) {
    closeModal({ silent: true });
    return;
  }

  const refsToLoad = [...new Set([
    grp.coverRef,
    ...grp.items.flatMap((x) => collectPinAllImgRefs(x)),
  ])].filter((ref) => typeof ref === "string" && ref.startsWith("img:") && !resolveImg(ref));
  if (refsToLoad.length) {
    await ensureImgKeysLoaded(refsToLoad);
    if (!isModalOpenTokenCurrent(modalTok)) return;
    grp = _lastWishlistGroupsMap.get(groupKey) || getAllWishlistGroupByKey(groupKey);
    if (!grp || !grp.items.length) return;
  }

  const coverSrc = resolveImg(grp.coverRef);
  const cd = countdownText(grp.earliestDate);
  const html = `
    <div class="wish-modal-wrap">
      <div class="wish-modal-head-card">
        <div class="wish-group-thumb wish-modal-thumb">
          ${
            coverSrc
              ? `<img src="${esc(coverSrc)}" alt="${esc(grp.title)}" loading="lazy" decoding="async" />`
              : `<div class="wish-typo-mini" style="border-left-color:${pubColorVar(grp.publisher)}">
                   <span class="wish-typo-mini-pub mono">${esc((grp.publisher || "Khác").slice(0, 6))}</span>
                   <span class="wish-typo-mini-title">${esc(grp.title)}</span>
                 </div>`
          }
        </div>
        <div class="wish-modal-meta">
          <div class="wish-modal-badges">
            <span class="tag" style="border-left:2px solid ${pubColorVar(grp.publisher)}">${esc(grp.publisher || "Khác")}</span>
            <span class="tag tag-accent mono">${grp.items.length} kèo</span>
            ${cd ? `<span class="small-muted mono">${esc(cd)}</span>` : ""}
          </div>
          <div class="wish-modal-est">
            <span class="small-muted">Tổng dự chi:</span>
            <strong class="mono">${grp.totalEst > 0 ? fmtMoney(grp.totalEst) : "Chưa đặt"}</strong>
          </div>
          <div style="margin-top:8px;">
            <button type="button" class="btn btn-sm btn-primary" id="wishModalAddBtn">+ Thêm kèo cho bộ này</button>
          </div>
        </div>
      </div>

      <div class="wish-modal-list" id="wishModalItemsList">
        ${grp.items.map((it) => renderWishSubItemHtml(it, grp.title, { inModal: true })).join("")}
      </div>
    </div>`;

  openModal(grp.title, html, (body) => {
    const addBtn = body.querySelector("#wishModalAddBtn");
    if (addBtn) {
      addBtn.addEventListener("click", () => {
        openManualPinForm(null, getGroupPrefillPayload(grp, groupKey));
      });
    }

    const listEl = body.querySelector("#wishModalItemsList");
    if (listEl) {
      listEl.addEventListener("click", async (e) => {
        const importBtn = (e.target && e.target.closest ? e.target.closest("[data-import-wish]") : null);
        if (importBtn) {
          const item = (state.pinned || []).find((x) => x.id === importBtn.dataset.importWish);
          if (item) {
            if (typeof triggerHunterPounce === "function") triggerHunterPounce();
            openQuickImportFromNews({
              ...item,
              price: item.estPrice || 0,
              series: item.title,
            });
          }
          return;
        }

        const zoomVolImg = (e.target && e.target.closest ? e.target.closest("[data-zoom-wish-vol]") : null);
        if (zoomVolImg) {
          const [itemId, volStr] = String(zoomVolImg.dataset.zoomWishVol || "").split("::");
          const item = (state.pinned || []).find((x) => x.id === itemId);
          if (!item) return;
          const ref = getPinVolImageRef(item, volStr);
          if (ref && ref.startsWith("img:") && !resolveImg(ref)) {
            await ensureImgKeysLoaded([ref]);
          }
          const src = resolveImg(ref);
          if (src) openImageLightbox(src, `${item.title} · Tập ${volStr}`);
          return;
        }

        const zoomImg = (e.target && e.target.closest ? e.target.closest("[data-zoom-wish]") : null);
        if (zoomImg) {
          const item = (state.pinned || []).find((x) => x.id === zoomImg.dataset.zoomWish);
          if (!item) return;
          if (item.image && !resolveImg(item.image)) {
            await ensureImgKeysLoaded([item.image]);
          }
          const src = resolveImg(item.image);
          if (src) openImageLightbox(src, item.title);
          return;
        }

        const editBtn = (e.target && e.target.closest ? e.target.closest("[data-edit-wish]") : null);
        if (editBtn) {
          openManualPinForm(editBtn.dataset.editWish, { returnGroupKey: groupKey });
          return;
        }

        const delBtn = (e.target && e.target.closest ? e.target.closest("[data-del-wish]") : null);
        if (delBtn) {
          if (delBtn.dataset.busy === "1") return;
          const item = (state.pinned || []).find((x) => x.id === delBtn.dataset.delWish);
          if (!item) return;
          delBtn.dataset.busy = "1";
          try {
            if (!(await appConfirm(`Xoá kèo "${item.title}" khỏi Wishlist?`, { danger: true }))) return;
            pushUndo(`xoá kèo "${item.title}"`);
            state.pinned = (state.pinned || []).filter((x) => x.id !== item.id);
            saveState();
            safeRefreshDealViews(false);
            SFX.del();
            showToast(`Đã xoá "${item.title}".`, { undoable: true });
            const remaining = getAllWishlistGroupByKey(groupKey);
            if (remaining && remaining.items.length) {
              openWishlistGroupModal(groupKey);
            } else {
              closeModal({ silent: true });
            }
          } finally {
            delete delBtn.dataset.busy;
          }
        }
      });
    }
  });
}

function ensureNewsContainerDelegation(container) {
  if (!container || container.dataset.newsDelegated === "1") return;
  container.dataset.newsDelegated = "1";

  container.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    const toggleHead = (e.target && e.target.closest ? e.target.closest("[data-toggle-wish-group]") : null);
    if (toggleHead) {
      e.preventDefault();
      toggleHead.click();
      return;
    }
    const openGrid = (e.target && e.target.closest ? e.target.closest("[data-open-wish-group]") : null);
    if (openGrid) {
      e.preventDefault();
      openGrid.click();
    }
  });

  container.addEventListener("click", async (e) => {
    const qFilterBtn = (e.target && e.target.closest ? e.target.closest("[data-wish-qfilter]") : null);
    if (qFilterBtn) {
      newsQuickFilter = qFilterBtn.dataset.wishQfilter || "all";
      if (typeof SFX !== "undefined" && typeof SFX.filter === "function") SFX.filter();
      renderNews();
      return;
    }

    const resetQFilterBtn = (e.target && e.target.closest ? e.target.closest("[data-reset-wish-qfilter]") : null);
    if (resetQFilterBtn) {
      newsQuickFilter = "all";
      if (typeof SFX !== "undefined" && typeof SFX.filter === "function") SFX.filter();
      renderNews();
      return;
    }

    const simToggleBtn = (e.target && e.target.closest ? e.target.closest("[data-wish-sim-toggle]") : null);
    if (simToggleBtn) {
      wishSimActive = !wishSimActive;
      if (typeof SFX !== "undefined" && typeof SFX.filter === "function") SFX.filter();
      renderNews();
      return;
    }

    const simClearBtn = (e.target && e.target.closest ? e.target.closest("[data-wish-sim-clear]") : null);
    if (simClearBtn) {
      _wishSimSelectedIds.clear();
      if (typeof SFX !== "undefined" && typeof SFX.filter === "function") SFX.filter();
      renderNews();
      return;
    }

    const simCommitBtn = (e.target && e.target.closest ? e.target.closest("[data-wish-sim-commit]") : null);
    if (simCommitBtn) {
      commitWishSimBatch();
      return;
    }

    const emptyAddBtn = (e.target && e.target.closest ? e.target.closest("#emptyAddWishBtn") : null);
    if (emptyAddBtn) {
      openManualPinForm();
      return;
    }

    const gapSecBtn = (e.target && e.target.closest ? e.target.closest("[data-open-gap-sec]") : null);
    if (gapSecBtn) {
      const [sid, secId] = (gapSecBtn.dataset.openGapSec || "").split("::");
      if (sid && secId) {
        SFX.openBook();
        openSectionDetail(sid, secId);
      }
      return;
    }

    const fillGapBtn = (e.target && e.target.closest ? e.target.closest("[data-fill-gap]") : null);
    if (fillGapBtn) {
      const [sid, secId, numStr] = (fillGapBtn.dataset.fillGap || "").split("::");
      if (sid && secId) {
        SFX.openBook();
        openVolumeForm(sid, secId, null, Number(numStr));
      }
      return;
    }

    const addGroupBtn = (e.target && e.target.closest ? e.target.closest("[data-add-wish-group]") : null);
    if (addGroupBtn) {
      e.stopPropagation();
      const gKey = addGroupBtn.dataset.addWishGroup;
      const grp = _lastWishlistGroupsMap.get(gKey) || getAllWishlistGroupByKey(gKey);
      _expandedWishGroups.add(gKey);
      openManualPinForm(null, getGroupPrefillPayload(grp));
      return;
    }

    const openGridGroup = (e.target && e.target.closest ? e.target.closest("[data-open-wish-group]") : null);
    if (openGridGroup) {
      const gKey = openGridGroup.dataset.openWishGroup;
      if (gKey) {
        if (wishSimActive) {
          toggleWishSimGroupSelection(gKey);
          return;
        }
        SFX.openBook();
        openWishlistGroupModal(gKey);
      }
      return;
    }

    const toggleGroupHead = (e.target && e.target.closest ? e.target.closest("[data-toggle-wish-group]") : null);
    if (toggleGroupHead) {
      const gKey = toggleGroupHead.dataset.toggleWishGroup;
      if (!gKey) return;
      const clickedChev = Boolean(e.target && e.target.closest && e.target.closest(".wish-row-chev"));
      if (wishSimActive && !clickedChev) {
        toggleWishSimGroupSelection(gKey);
        return;
      }
      const wrap = toggleGroupHead.closest(".wish-row-group");
      if (_expandedWishGroups.has(gKey)) {
        _expandedWishGroups.delete(gKey);
        if (wrap) wrap.classList.remove("is-open");
        toggleGroupHead.setAttribute("aria-expanded", "false");
      } else {
        _expandedWishGroups.add(gKey);
        if (wrap) wrap.classList.add("is-open");
        toggleGroupHead.setAttribute("aria-expanded", "true");
      }
      SFX.filter();
      return;
    }

    if (wishSimActive) {
      const subItemEl = (e.target && e.target.closest ? e.target.closest(".wish-sub-item[data-wish-item-id]") : null);
      const isActionControl = Boolean(
        e.target && e.target.closest && e.target.closest("button, a, [data-zoom-wish], [data-zoom-wish-vol]")
      );
      if (subItemEl && !isActionControl) {
        toggleWishSimItemSelection(subItemEl.dataset.wishItemId);
        return;
      }
    }

    const importBtn = (e.target && e.target.closest ? e.target.closest("[data-import-wish]") : null);
    if (importBtn) {
      const item = (state.pinned || []).find((x) => x.id === importBtn.dataset.importWish);
      if (item) {
        if (typeof triggerHunterPounce === "function") triggerHunterPounce();
        openQuickImportFromNews({
          ...item,
          price: item.estPrice || 0,
          series: item.title,
        });
      }
      return;
    }

    const zoomVolImg = (e.target && e.target.closest ? e.target.closest("[data-zoom-wish-vol]") : null);
    if (zoomVolImg) {
      const [itemId, volStr] = String(zoomVolImg.dataset.zoomWishVol || "").split("::");
      const item = (state.pinned || []).find((x) => x.id === itemId);
      if (!item) return;
      const ref = getPinVolImageRef(item, volStr);
      if (ref && ref.startsWith("img:") && !resolveImg(ref)) {
        await ensureImgKeysLoaded([ref]);
      }
      const src = resolveImg(ref);
      if (src) openImageLightbox(src, `${item.title} · Tập ${volStr}`);
      return;
    }

    const zoomImg = (e.target && e.target.closest ? e.target.closest("[data-zoom-wish]") : null);
    if (zoomImg) {
      const item = (state.pinned || []).find((x) => x.id === zoomImg.dataset.zoomWish);
      if (!item) return;
      if (item.image && !resolveImg(item.image)) {
        await ensureImgKeysLoaded([item.image]);
      }
      const src = resolveImg(item.image);
      if (src) openImageLightbox(src, item.title);
      return;
    }

    const editBtn = (e.target && e.target.closest ? e.target.closest("[data-edit-wish]") : null);
    if (editBtn) {
      openManualPinForm(editBtn.dataset.editWish);
      return;
    }

    const delBtn = (e.target && e.target.closest ? e.target.closest("[data-del-wish]") : null);
    if (delBtn) {
      if (delBtn.dataset.busy === "1") return;
      const item = (state.pinned || []).find((x) => x.id === delBtn.dataset.delWish);
      if (!item) return;
      delBtn.dataset.busy = "1";
      try {
        if (!(await appConfirm(`Xoá kèo "${item.title}" khỏi Wishlist?`, { danger: true }))) return;
        pushUndo(`xoá kèo "${item.title}"`);
        state.pinned = (state.pinned || []).filter((x) => x.id !== item.id);
        saveState();
        safeRefreshDealViews(false);
        SFX.del();
        showToast(`Đã xoá "${item.title}".`, { undoable: true });
      } finally {
        delete delBtn.dataset.busy;
      }
    }
  });
}

function renderNews() {
  const container = document.getElementById("newsContainer");
  const kpiEl = document.getElementById("wishlistSummaryKpis");
  if (!container) return;

  ensureNewsContainerDelegation(container);
  if (!Array.isArray(state.pinned)) state.pinned = [];
  const validPinIds = new Set(state.pinned.map((p) => p.id));
  [..._wishSimSelectedIds].forEach((id) => {
    if (!validPinIds.has(id)) _wishSimSelectedIds.delete(id);
  });

  const q = normVN(filters.wishlistSearch || "");
  const scope = filters.newsScope || "all";
  const newsView = getEffectiveNewsView();
  const allGaps = collectAllMissingGaps();
  const totalMissingVols = allGaps.reduce((a, g) => a + g.missing.length, 0);
  const allWishlist = state.pinned;
  const totalEstWish = allWishlist.reduce((a, p) => a + (Number(p.estPrice) || 0), 0);

  const missingWishImgs = [];
  allWishlist.forEach((p) => {
    collectPinAllImgRefs(p).forEach((ref) => {
      if (ref.startsWith("img:") && !resolveImg(ref)) {
        missingWishImgs.push(ref);
      }
    });
    const gInfo = resolveWishlistGroupInfo(p);
    if (gInfo.seriesCoverRef && gInfo.seriesCoverRef.startsWith("img:") && !resolveImg(gInfo.seriesCoverRef)) {
      missingWishImgs.push(gInfo.seriesCoverRef);
    }
  });
  if (missingWishImgs.length && !container._loadingWishImgs) {
    container._loadingWishImgs = true;
    ensureImgKeysLoaded(missingWishImgs)
      .then((n) => {
        container._loadingWishImgs = false;
        if (n > 0) renderNews();
      })
      .catch(() => {
        container._loadingWishImgs = false;
      });
  }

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
    if (newsQuickFilter === "dated" && !String(p.releaseDate || "").trim()) return false;
    if (newsQuickFilter === "noprice" && Number(p.estPrice) > 0) return false;
    if (
      newsQuickFilter === "giftfes" &&
      p.type !== "gift" &&
      p.type !== "fes" &&
      !String(p.gift || "").trim()
    ) {
      return false;
    }
    if (q) {
      const volStr = formatTargetVolList(getPinTargetVols(p)) || p.targetVol || "";
      const hay = normVN(
        `${p.title} ${p.publisher} ${p.linkedSeriesTitle || ""} ${p.linkedSectionName || ""} ${volStr} ${p.gift || ""} ${p.note || ""}`
      );
      if (!hay.includes(q)) return false;
    }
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

  const wishGroups = buildWishlistGroups(filteredWish);
  _lastWishlistGroupsMap = new Map(wishGroups.map((g) => [g.key, g]));

  const viewBar = document.getElementById("newsViewBar");
  const grpSummary = document.getElementById("newsGroupSummary");
  if (viewBar) {
    viewBar.style.display = scope === "missing" ? "none" : "";
  }
  if (grpSummary) {
    grpSummary.textContent = `${wishGroups.length} bộ · ${filteredWish.length} kèo`;
  }
  ensureNewsBoardModeButton();
  document.querySelectorAll("#newsViewSeg button").forEach((b) => {
    const mode = b.dataset.nmode || b.dataset.bbMode || "";
    b.classList.toggle("active", mode === newsView);
  });

  const htmlParts = [];

  if (scope === "wishlist" || scope === "all") {
    htmlParts.push(`
      <div class="wish-quick-bar">
        <div class="wish-quick-pills" role="group" aria-label="Lọc nhanh Wishlist">
          <button type="button" class="wish-qpill ${newsQuickFilter === "all" ? "active" : ""}" data-wish-qfilter="all">Tất cả</button>
          <button type="button" class="wish-qpill ${newsQuickFilter === "dated" ? "active" : ""}" data-wish-qfilter="dated">Có lịch ra</button>
          <button type="button" class="wish-qpill ${newsQuickFilter === "noprice" ? "active" : ""}" data-wish-qfilter="noprice">Chưa điền giá</button>
          <button type="button" class="wish-qpill ${newsQuickFilter === "giftfes" ? "active" : ""}" data-wish-qfilter="giftfes">Quà / Fes</button>
        </div>
        <button type="button" class="btn btn-sm wish-sim-toggle ${wishSimActive ? "btn-primary active" : ""}" data-wish-sim-toggle="1">Tính thử giỏ săn</button>
      </div>`);
  }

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
                  ${g.trailingCount > 0 ? `<span class="tag tag-accent">Tới Full: +${g.trailingCount}</span>` : ""}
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

  // PHẦN 2: WISHLIST / KÈO ĐANG SĂN (GOM THEO BỘ — DÒNG KIỂU KỆ SÁCH / LƯỚI)
  if (scope === "all" || scope === "wishlist") {
    if (wishGroups.length) {
      if (newsView === "board") {
        htmlParts.push(`
          <div>
            <div class="panel-title" style="margin-bottom:8px;">Bảng truy nã & Kèo đang săn (${wishGroups.length} bộ · ${filteredWish.length} kèo)</div>
            <div class="bb-board">
              <div class="bb-board-decor" aria-hidden="true">
                <div class="bb-board-plaque"><span class="bb-plaque-txt"></span></div>
              </div>
              <div class="bb-grid">
                ${wishGroups
                  .map((g, idx) => {
                    const coverSrc = typeof resolveImgThumb === "function" ? resolveImgThumb(g.coverRef) : resolveImg(g.coverRef);
                    const coverHtml = coverSrc
                      ? `<img src="${esc(coverSrc)}" alt="${esc(g.title)}" loading="lazy" decoding="async" referrerpolicy="no-referrer" />`
                      : `<div class="typo-cover" style="border-left-color:${pubColorVar(g.publisher)}">
                           <div class="typo-pub mono">${esc(g.publisher || "Khác")}</div>
                           <div class="typo-title">${esc(g.title)}</div>
                           <div class="typo-cat mono">${g.items.length} kèo săn</div>
                         </div>`;
                    const estText = g.totalEst > 0 ? fmtMoney(g.totalEst) : "Chưa đặt";
                    const cdBadge = getBountyCountdownBadge(g.earliestDate);
                    const subLine = getBountyCardSubLine(g);
                    const selCnt = wishSimActive ? g.items.filter((it) => _wishSimSelectedIds.has(it.id)).length : 0;
                    const simAll = wishSimActive && selCnt === g.items.length;
                    const simPart = wishSimActive && selCnt > 0 && selCnt < g.items.length;
                    const simCls = wishSimActive ? `is-sim-mode ${simAll ? "is-sim-selected" : simPart ? "is-sim-partial" : ""}` : "";
                    return `
                      <article class="bb-card bb-card-in ${simCls}" style="--stagger:${Math.min(idx, 18)}" role="button" tabindex="0" data-open-wish-group="${esc(g.key)}" data-bb-group="${esc(g.key)}">
                        <span class="bb-pin" aria-hidden="true"></span>
                        ${wishSimActive ? `<span class="wish-sim-check mono" aria-hidden="true">${simAll ? "✓" : simPart ? "•" : ""}</span>` : ""}
                        ${cdBadge ? `<span class="bb-countdown mono ${cdBadge.cls}">${esc(cdBadge.text)}</span>` : ""}
                        <div class="bb-media">
                          ${coverHtml}
                          ${g.items.length > 1 ? `<span class="bb-count-badge mono">${g.items.length} kèo</span>` : ""}
                        </div>
                        <div class="bb-body">
                          <div class="bb-title">${esc(g.title)}</div>
                          <div class="bb-sub">${esc(subLine)}</div>
                          <div class="bb-bounty">
                            <span class="bb-bounty-lbl">DỰ CHI</span>
                            <span class="bb-bounty-val mono">${estText}</span>
                          </div>
                        </div>
                        <div class="bb-stamp" aria-hidden="true"><span>ĐÃ SĂN</span></div>
                      </article>`;
                  })
                  .join("")}
              </div>
            </div>
          </div>`);
      } else if (newsView === "grid") {
        htmlParts.push(`
          <div>
            <div class="panel-title" style="margin-bottom:8px;">Wishlist & Kèo đang săn (${wishGroups.length} bộ · ${filteredWish.length} kèo)</div>
            <div class="book-grid wish-grid">
              ${wishGroups
                .map((g, idx) => {
                  const coverSrc = typeof resolveImgThumb === "function" ? resolveImgThumb(g.coverRef) : resolveImg(g.coverRef);
                  const coverHtml = coverSrc
                    ? `<img src="${esc(coverSrc)}" alt="${esc(g.title)}" loading="lazy" decoding="async" referrerpolicy="no-referrer" />`
                    : `<div class="typo-cover" style="border-left-color:${pubColorVar(g.publisher)}">
                         <div class="typo-pub mono">${esc(g.publisher || "Khác")}</div>
                         <div class="typo-title">${esc(g.title)}</div>
                         <div class="typo-cat mono">${g.items.length} kèo săn</div>
                       </div>`;
                  const estText = g.totalEst > 0 ? fmtMoney(g.totalEst) : "Chưa đặt";
                  const selCnt = wishSimActive ? g.items.filter((it) => _wishSimSelectedIds.has(it.id)).length : 0;
                  const simAll = wishSimActive && selCnt === g.items.length;
                  const simPart = wishSimActive && selCnt > 0 && selCnt < g.items.length;
                  const simCls = wishSimActive ? `is-sim-mode ${simAll ? "is-sim-selected" : simPart ? "is-sim-partial" : ""}` : "";
                  return `
                    <article class="book-card wish-grid-card fx-card-in ${simCls}" style="--stagger:${Math.min(idx, 18)}" data-open-wish-group="${esc(g.key)}">
                      <div class="book-cover wish-grid-cover">
                        ${coverHtml}
                        ${wishSimActive ? `<span class="wish-sim-check mono" aria-hidden="true">${simAll ? "✓" : simPart ? "•" : ""}</span>` : ""}
                        <span class="wish-grid-count-badge mono">${g.items.length} kèo</span>
                        <span class="cover-badge mono">${g.totalEst > 0 ? fmtMoney(g.totalEst) : esc(g.publisher || "Khác")}</span>
                      </div>
                      <div class="book-info">
                        <div class="book-name">${esc(g.title)}</div>
                        <div class="book-meta">
                          <span>${esc(g.publisher || "Khác")}</span>
                          <span class="mono">${estText}</span>
                        </div>
                      </div>
                    </article>`;
                })
                .join("")}
            </div>
          </div>`);
      } else {
        htmlParts.push(`
          <div>
            <div class="panel-title" style="margin-bottom:8px;">Wishlist & Kèo đang săn (${wishGroups.length} bộ · ${filteredWish.length} kèo)</div>
            <div class="news-list wish-row-list">
              ${wishGroups
                .map((g, idx) => {
                  const coverSrc = resolveImg(g.coverRef);
                  const isExpanded = Boolean(q) || _expandedWishGroups.has(g.key);
                  const sum = getWishGroupRowSummary(g);
                  const estLabel = g.totalEst > 0 ? fmtMoney(g.totalEst) : "Chưa đặt";
                  const noCoverAccent = !coverSrc ? `; border-left:3px solid ${pubColorVar(g.publisher)}` : "";
                  const selCnt = wishSimActive ? g.items.filter((it) => _wishSimSelectedIds.has(it.id)).length : 0;
                  const simAll = wishSimActive && selCnt === g.items.length;
                  const simPart = wishSimActive && selCnt > 0 && selCnt < g.items.length;
                  const simCls = wishSimActive ? `is-sim-mode ${simAll ? "is-sim-selected" : simPart ? "is-sim-partial" : ""}` : "";
                  return `
                    <div class="wish-row-group ${isExpanded ? "is-open" : ""}" data-wish-group-key="${esc(g.key)}">
                      <div class="book-row wish-book-row ${idx < 18 ? "fx-card-in" : ""} ${coverSrc ? "has-bg-cover" : ""} ${simCls}" style="--stagger:${Math.min(idx, 18)}${noCoverAccent}" role="button" tabindex="0" aria-expanded="${isExpanded ? "true" : "false"}" data-toggle-wish-group="${esc(g.key)}">
                        ${coverSrc ? `<div class="row-bg-cover"><img src="${esc(coverSrc)}" style="object-position:center ${g.posY}%;" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" /></div>` : ""}
                        <div style="min-width:0;">
                          <div class="row-text-scrim">
                            <div style="font-weight:600; display:flex; align-items:center; gap:5px; min-width:0;">
                              ${wishSimActive ? `<span class="wish-sim-check mono" aria-hidden="true">${simAll ? "✓" : simPart ? "•" : ""}</span>` : ""}
                              <span style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(g.title)}</span>
                              ${sum.badgeText ? `<span class="hanko-inline">${esc(sum.badgeText)}</span>` : ""}
                            </div>
                            <div class="small-muted" style="margin-top:2px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(sum.metaLine)}</div>
                            ${sum.line3 ? `<div class="vol-summary-line mono">${esc(sum.line3)}</div>` : ""}
                          </div>
                        </div>
                        <div class="row-text-scrim is-right" style="text-align:right; align-items:flex-end;">
                          <div class="mono" style="font-size:12.5px; font-weight:600; display:inline-flex; align-items:center; gap:4px;">
                            <span>${g.items.length} kèo</span>
                            <span class="wish-row-chev" aria-hidden="true">▾</span>
                          </div>
                          <div class="mono small-muted">${estLabel}</div>
                        </div>
                      </div>
                      <div class="news-card wish-row-drawer">
                        <div class="wish-drawer-list">
                          ${g.items.map((it) => renderWishSubItemHtml(it, g.title)).join("")}
                        </div>
                        <div class="wish-group-foot">
                          <button type="button" class="btn btn-sm" data-add-wish-group="${esc(g.key)}">+ Thêm kèo cho bộ này</button>
                        </div>
                      </div>
                    </div>`;
                })
                .join("")}
            </div>
          </div>`);
      }
    } else if (allWishlist.length > 0 && newsQuickFilter !== "all") {
      htmlParts.push(`
        <div class="empty">
          <div class="empty-title">Không có kèo nào khớp bộ lọc nhanh</div>
          <div class="empty-desc">Thử đổi bộ lọc khác hoặc quay về xem toàn bộ Wishlist.</div>
          <button type="button" class="btn btn-sm btn-primary" data-reset-wish-qfilter="1">Xem tất cả kèo</button>
        </div>`);
    } else if (scope === "wishlist" || (scope === "all" && !filteredGaps.length)) {
      htmlParts.push(`
        <div class="empty">
          <div class="empty-title">Chưa có kèo săn / Wishlist nào</div>
          <div class="empty-desc">Lưu các bộ sắp ra, boxset giới hạn, kèo tái bản hoặc quà Fes bạn đang nhắm để theo dõi ngày mở bán & dự chi.</div>
          <button type="button" class="btn btn-sm btn-primary" id="emptyAddWishBtn">+ Thêm kèo săn đầu tiên</button>
        </div>`);
    }
  }

  if ((scope === "wishlist" || scope === "all") && wishSimActive) {
    const selectedItems = allWishlist.filter((p) => _wishSimSelectedIds.has(p.id));
    const selectedCount = selectedItems.length;
    const selectedTotal = selectedItems.reduce((a, p) => a + (Number(p.estPrice) || 0), 0);
    const budgetLimit = typeof getMonthlyBudgetLimit === "function" ? getMonthlyBudgetLimit() : 0;
    const monthSpent = computeCurrentMonthSpent();
    const budgetDiff = budgetLimit - (monthSpent + selectedTotal);
    const budgetTxt =
      budgetDiff >= 0
        ? `Còn dư tháng ${fmtMoney(budgetDiff)}`
        : `Vượt hạn mức +${fmtMoney(Math.abs(budgetDiff))}`;
    htmlParts.push(`
      <div class="wish-sim-bar" role="region" aria-label="Giỏ săn tạm tính">
        <div class="wish-sim-info">
          <span>Đã chọn <strong class="mono">${selectedCount}</strong> kèo · Dự chi <strong class="mono">${fmtMoney(selectedTotal)}</strong></span>
          <span class="wish-sim-budget mono ${budgetDiff < 0 ? "is-over" : "is-ok"}">${budgetTxt}</span>
        </div>
        <div class="wish-sim-actions">
          ${selectedCount > 0 ? `<button type="button" class="btn btn-sm" data-wish-sim-clear="1">Bỏ chọn</button>` : ""}
          <button type="button" class="btn btn-sm btn-primary" data-wish-sim-commit="1" ${selectedCount === 0 ? "disabled" : ""}>✓ Chốt nhập lô chọn</button>
        </div>
      </div>`);
  }

  container.innerHTML = htmlParts.join("");
  if (typeof refreshWizardBountyBoardBg === "function") {
    requestAnimationFrame(() => refreshWizardBountyBoardBg());
  }
}

async function openManualPinForm(editId = null, prefill = null) {
  const modalTok = claimModalOpenToken();
  if (!Array.isArray(state.pinned)) state.pinned = [];
  const validPinIds = new Set(state.pinned.map((p) => p.id));
  [..._wishSimSelectedIds].forEach((id) => {
    if (!validPinIds.has(id)) _wishSimSelectedIds.delete(id);
  });
  const existing = editId ? state.pinned.find((x) => x.id === editId) : null;
  const returnGroupKey = prefill && typeof prefill === "object" ? String(prefill.returnGroupKey || "") : "";
  const prefillGroupTitle = !existing && prefill && typeof prefill === "object" ? String(prefill.groupTitle || "").trim() : "";
  const initRefs = collectPinAllImgRefs(existing).filter((ref) => ref.startsWith("img:") && !resolveImg(ref));
  if (initRefs.length) {
    await ensureImgKeysLoaded(initRefs);
    if (!isModalOpenTokenCurrent(modalTok)) return;
  }

  const allSeries = [...(state.series || [])].sort((a, b) => VI_COLLATOR.compare(a.title || "", b.title || ""));
  const matchedInit = existing?.linkedSeriesId
    ? allSeries.find((s) => s.id === existing.linkedSeriesId)
    : existing?.title
    ? findMatchingSeriesByTitle(existing.title)
    : prefill?.seriesId
    ? allSeries.find((s) => s.id === prefill.seriesId)
    : prefill?.title
    ? findMatchingSeriesByTitle(prefill.title)
    : null;
  const initSeriesId = matchedInit ? matchedInit.id : "__new__";
  const initTitleVal = existing?.title || (!existing && prefill?.title ? prefill.title : "");
  const initPubVal = existing?.publisher || (!existing && prefill?.publisher ? prefill.publisher : "") || matchedInit?.publisher || getSafeDefaultPublisher();
  let currentPinImgRef = existing?.image || "";
  let currentPinImgPreview = resolveImg(currentPinImgRef);
  let selectedVols = getPinTargetVols(existing);
  let volImgRefs = getPinVolImageMap(existing);
  if (selectedVols.length >= 2 && Object.keys(volImgRefs).length === 0 && existing?.image) {
    volImgRefs[String(selectedVols[0])] = existing.image;
  }

  const html = `
    <form id="manualPinForm" class="form-grid" novalidate>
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
        <input name="title" id="pinTitleInput" value="${esc(initTitleVal)}" placeholder="VD: Naruto Boxset 4-5-6, Dungeon Meshi tập 14 ĐB..." />
      </div>

      <div class="form-row-2">
        <div class="field">
          <label>Nhà xuất bản</label>
          ${renderPublisherSelectFieldHtml({ name: "publisher", id: "pinPubSel", selected: initPubVal })}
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

      <div id="pinTargetExtraBlock" class="form-grid" style="gap:10px;">
        <div class="field" id="pinTargetSecWrap">
          <label>Mục trong bộ (nếu săn tập)</label>
          <select name="linkedSectionName" id="pinSecSel"></select>
        </div>

        <div class="field" id="pinTargetVolWrap">
          <div class="vol-pick-head">
            <label style="margin:0;">Tập cần săn (chọn nhiều tập)</label>
            <div class="vol-pick-head-right">
              <span class="small-muted mono" id="pinVolCountBadge"></span>
              <button type="button" class="btn btn-sm btn-danger" id="pinVolClearBtn" style="height:22px; padding:0 7px; font-size:11px; display:none;">Xoá hết</button>
            </div>
          </div>
          <div class="quick-box vol-pick-box">
            <div class="vol-pick-selected" id="pinVolSelectedList"></div>
            <div class="vol-pick-add-row">
              <input type="text" id="pinTargetVolIn" placeholder="Gõ nhanh: 15 hoặc 2, 5, 8-10..." autocomplete="off" />
              <button type="button" class="btn btn-sm btn-primary" id="pinVolAddBtn">+ Thêm</button>
            </div>
            <div id="pinVolSuggestWrap"></div>
          </div>
        </div>
      </div>

      <div class="form-row-2">
        <div class="field">
          <label>Ngày mở bán / Fes (tuỳ chọn)</label>
          <input name="releaseDate" type="date" value="${esc(existing?.releaseDate || "")}" />
        </div>
        <div class="field">
          <label>Dự chi (VNĐ)</label>
          <input name="estPrice" id="pinEstPriceIn" type="text" inputmode="numeric" value="${existing?.estPrice ? Number(existing.estPrice) : ""}" placeholder="VD: 150000" />
        </div>
      </div>

      <div class="field">
        <label id="pinGiftLabel">Quà kèm / Ghi chú</label>
        <input name="gift" id="pinGiftInput" value="${esc(existing?.gift || "")}" placeholder="VD: Kèm tranh Metalize, Standee, săn trên Fahasa 0h..." />
      </div>

      <div class="field">
        <label id="pinImgFieldLabel">Ảnh truyện / quà cần săn (tuỳ chọn)</label>
        <div id="pinSingleImgWrap" class="cover-preview-wrap">
          <div class="cover-preview" id="pinImgPreview" style="cursor:${currentPinImgPreview ? "zoom-in" : "default"};">
            ${currentPinImgPreview ? `<img src="${esc(currentPinImgPreview)}" alt="" />` : "Chưa có"}
          </div>
          <div style="flex:1; min-width:0; display:flex; flex-direction:column; gap:6px;">
            <label class="bai-dropzone bai-dropzone-sm">
              <span class="dz-title">Kéo & thả ảnh vào đây</span>
              <span class="dz-sub">Hoặc chạm để chọn ảnh truyện / quà</span>
              <input type="file" id="pinImgInput" accept="image/*" style="display:none;" />
            </label>
            <div style="display:flex; flex-wrap:wrap; gap:6px;">
              <button type="button" class="btn btn-sm btn-danger" id="clearPinImgBtn" style="${currentPinImgPreview ? "" : "display:none;"}">Xoá ảnh</button>
              <button type="button" class="btn btn-sm" id="undoPinImgBtn" style="display:none;">Hoàn tác ảnh</button>
            </div>
          </div>
        </div>
        <div id="pinMultiVolImgWrap" style="display:none;"></div>
      </div>

      <div class="field">
        <label>Link bài Facebook / TikTok / Shopee (tuỳ chọn)</label>
        <input name="url" id="pinUrlIn" type="text" inputmode="url" value="${esc(existing?.url || "")}" placeholder="https://... (dán thẳng link Shopee/FB/TikTok)" />
      </div>

      <div class="modal-actions">
        <button type="button" class="btn btn-sm" id="cancelPinBtn">Huỷ</button>
        <button type="submit" class="btn btn-sm btn-primary" id="submitPinBtn">${existing ? "Lưu thay đổi" : "Lưu kèo săn"}</button>
      </div>
    </form>`;

  openModal(existing ? "Sửa kèo săn" : "Thêm kèo săn / Wishlist", html, (body) => {
    const formEl = body.querySelector("#manualPinForm");
    const serSel = body.querySelector("#pinSeriesSel");
    const covStrip = body.querySelector("#pinCoverStrip");
    const pinSearchIn = body.querySelector("#pinSeriesSearchIn");
    const titleIn = body.querySelector("#pinTitleInput");
    const titleLbl = body.querySelector("#pinTitleLabel");
    const pubSel = body.querySelector("#pinPubSel");
    const typeSel = body.querySelector("#pinTypeSel");
    const secSel = body.querySelector("#pinSecSel");
    const targetExtraBlock = body.querySelector("#pinTargetExtraBlock");
    const giftLbl = body.querySelector("#pinGiftLabel");
    const giftIn = body.querySelector("#pinGiftInput");

    const volCountBadge = body.querySelector("#pinVolCountBadge");
    const volClearBtn = body.querySelector("#pinVolClearBtn");
    const volSelectedList = body.querySelector("#pinVolSelectedList");
    const volAddIn = body.querySelector("#pinTargetVolIn");
    const volAddBtn = body.querySelector("#pinVolAddBtn");
    const volSuggestWrap = body.querySelector("#pinVolSuggestWrap");

    wirePublisherSelectField(body);
    if (typeof wireCoverStripSearch === "function") {
      wireCoverStripSearch(pinSearchIn, covStrip);
    }
    if (pinSearchIn) {
      pinSearchIn.addEventListener("keydown", (e) => {
        if (e.key === "Enter") e.preventDefault();
      });
    }

    let prevAutoTitle = matchedInit ? matchedInit.title : "";
    let isSubmitting = false;

    const pinImgFieldLabel = body.querySelector("#pinImgFieldLabel");
    const pinSingleImgWrap = body.querySelector("#pinSingleImgWrap");
    const pinMultiVolImgWrap = body.querySelector("#pinMultiVolImgWrap");
    const pinImgPrev = body.querySelector("#pinImgPreview");
    const clearPinImgBtn = body.querySelector("#clearPinImgBtn");
    const undoPinImgBtn = body.querySelector("#undoPinImgBtn");
    let clearedPinImgBackup = null;
    let wasMultiVolMode = Boolean(typeSel && typeSel.value !== "fes" && selectedVols.length >= 2);

    const setPinPreview = (refVal, previewUrl) => {
      currentPinImgRef = refVal || "";
      currentPinImgPreview = previewUrl || "";
      if (pinImgPrev) {
        pinImgPrev.innerHTML = currentPinImgPreview ? `<img src="${esc(currentPinImgPreview)}" alt="" />` : "Chưa có";
        pinImgPrev.style.cursor = currentPinImgPreview ? "zoom-in" : "default";
      }
      if (clearPinImgBtn) {
        clearPinImgBtn.style.display = currentPinImgPreview ? "" : "none";
      }
    };

    const handleVolSlotFile = async (volNum, file) => {
      if (!file) return;
      const isGiftNow = typeSel.value === "gift" || typeSel.value === "fes";
      const cropped = await openImageCropper(file, {
        ratio: isGiftNow ? 1 : 2 / 3,
        maxW: 760,
        maxH: 1140,
        quality: 0.85,
        title: `Cắt ảnh Tập ${volNum}`,
      });
      if (cropped) {
        volImgRefs[String(volNum)] = cropped;
        renderPinImageSlots();
      }
    };

    const renderPinImageSlots = () => {
      const isMulti = Boolean(typeSel && typeSel.value !== "fes" && selectedVols.length >= 2);
      if (isMulti) {
        if (pinImgFieldLabel) {
          pinImgFieldLabel.textContent = `Ảnh theo từng tập (${selectedVols.length} chỗ thêm ảnh — tuỳ chọn)`;
        }
        if (!wasMultiVolMode && Object.keys(volImgRefs).length === 0 && currentPinImgRef) {
          volImgRefs[String(selectedVols[0])] = currentPinImgRef;
        }
        if (pinSingleImgWrap) pinSingleImgWrap.style.display = "none";
        if (pinMultiVolImgWrap) {
          pinMultiVolImgWrap.style.display = "";
          const attachedCount = selectedVols.filter((n) => Boolean(volImgRefs[String(n)])).length;
          pinMultiVolImgWrap.innerHTML = `
            <div class="pin-vol-img-head">
              <span class="small-muted mono">Đã gắn ${attachedCount}/${selectedVols.length} tập</span>
              <div class="pin-vol-img-head-actions">
                <button type="button" class="btn btn-sm" id="pinMultiPickBtn">+ Chọn nhiều ảnh</button>
                <input type="file" id="pinMultiImgInput" accept="image/*" multiple style="display:none;" />
                ${attachedCount > 0 ? `<button type="button" class="btn btn-sm btn-danger" id="pinMultiClearBtn">Xoá hết ảnh</button>` : ""}
              </div>
            </div>
            <div class="pin-vol-img-grid">
              ${selectedVols
                .map((n) => {
                  const key = String(n);
                  const ref = volImgRefs[key] || "";
                  const src = ref ? resolveImg(ref) : "";
                  return `
                    <div class="pin-vol-img-slot" data-pin-vol-slot="${esc(key)}">
                      <span class="pin-vol-img-label mono">Tập ${esc(key)}</span>
                      <div class="pin-vol-img-thumb">
                        ${
                          src
                            ? `<img src="${esc(src)}" alt="Tập ${esc(key)}" data-pin-vol-zoom="${esc(key)}" />
                               <button type="button" class="pin-vol-img-rm" data-pin-vol-rm="${esc(key)}" title="Xoá ảnh Tập ${esc(key)}" aria-label="Xoá ảnh Tập ${esc(key)}">×</button>
                               <button type="button" class="pin-vol-img-edit" data-pin-vol-pick="${esc(key)}">Đổi</button>`
                            : `<button type="button" class="pin-vol-img-add" data-pin-vol-pick="${esc(key)}"><span>+</span><span>Thêm ảnh</span></button>`
                        }
                      </div>
                      <input type="file" accept="image/*" class="pin-vol-slot-file" data-pin-vol-file="${esc(key)}" style="display:none;" />
                    </div>`;
                })
                .join("")}
            </div>`;

          const multiPickBtn = pinMultiVolImgWrap.querySelector("#pinMultiPickBtn");
          const multiImgInput = pinMultiVolImgWrap.querySelector("#pinMultiImgInput");
          const multiClearBtn = pinMultiVolImgWrap.querySelector("#pinMultiClearBtn");

          if (multiPickBtn && multiImgInput) {
            multiPickBtn.addEventListener("click", () => multiImgInput.click());
            multiImgInput.addEventListener("change", async (e) => {
              const files = [...(e.target.files || [])].filter((f) => f && (!f.type || f.type.startsWith("image/")));
              e.target.value = "";
              if (!files.length) return;
              const emptyTargets = selectedVols.filter((n) => !volImgRefs[String(n)]);
              const targets = emptyTargets.length ? emptyTargets : [...selectedVols];
              const count = Math.min(files.length, targets.length);
              if (!count) return;
              let okCount = 0;
              for (let i = 0; i < count; i++) {
                try {
                  const dataUrl = await compressImageFile(files[i], 760, 1140, 0.85);
                  if (dataUrl) {
                    volImgRefs[String(targets[i])] = dataUrl;
                    okCount++;
                  }
                } catch {}
              }
              if (okCount > 0) {
                SFX.success();
                renderPinImageSlots();
                showToast(`Đã gắn ${okCount} ảnh vào ${okCount === 1 ? `Tập ${targets[0]}` : `${okCount} tập`}.`);
              }
            });
          }

          if (multiClearBtn) {
            multiClearBtn.addEventListener("click", () => {
              selectedVols.forEach((n) => {
                delete volImgRefs[String(n)];
              });
              setPinPreview("", "");
              SFX.del();
              renderPinImageSlots();
            });
          }

          pinMultiVolImgWrap.querySelectorAll(".pin-vol-img-slot").forEach((slotEl) => {
            const volKey = slotEl.dataset.pinVolSlot || "";
            const fileIn = slotEl.querySelector(".pin-vol-slot-file");
            if (fileIn) {
              fileIn.addEventListener("change", async (e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (!file) return;
                await handleVolSlotFile(volKey, file);
              });
            }

            const hasFiles = (e) => {
              const types = e.dataTransfer?.types;
              return Boolean(types && [...types].includes("Files"));
            };
            slotEl.addEventListener("dragenter", (e) => {
              if (!hasFiles(e)) return;
              e.preventDefault();
              e.stopPropagation();
              slotEl.classList.add("is-dragover");
            });
            slotEl.addEventListener("dragover", (e) => {
              if (!hasFiles(e)) return;
              e.preventDefault();
              e.stopPropagation();
              if (e.dataTransfer) e.dataTransfer.dropEffect = "copy";
              slotEl.classList.add("is-dragover");
            });
            slotEl.addEventListener("dragleave", (e) => {
              if (!slotEl.contains(e.relatedTarget)) {
                slotEl.classList.remove("is-dragover");
              }
            });
            slotEl.addEventListener("drop", async (e) => {
              if (!hasFiles(e)) return;
              e.preventDefault();
              e.stopPropagation();
              slotEl.classList.remove("is-dragover");
              body.classList.remove("is-img-dragover");
              const file = [...(e.dataTransfer?.files || [])].find((f) => f && (!f.type || f.type.startsWith("image/")));
              if (!file) {
                showToast("Hãy thả file ảnh (JPG, PNG, WebP...).");
                return;
              }
              await handleVolSlotFile(volKey, file);
            });
          });
        }
        wasMultiVolMode = true;
      } else {
        if (pinImgFieldLabel) {
          pinImgFieldLabel.textContent = "Ảnh truyện / quà cần săn (tuỳ chọn)";
        }
        if (selectedVols.length === 1) {
          const singleRef = volImgRefs[String(selectedVols[0])] || "";
          if ((!currentPinImgRef || wasMultiVolMode) && singleRef) {
            setPinPreview(singleRef, resolveImg(singleRef));
          }
        }
        if (pinSingleImgWrap) pinSingleImgWrap.style.display = "";
        if (pinMultiVolImgWrap) pinMultiVolImgWrap.style.display = "none";
        wasMultiVolMode = false;
      }
    };

    if (pinMultiVolImgWrap) {
      pinMultiVolImgWrap.addEventListener("click", (e) => {
        const pickBtn = e.target && e.target.closest ? e.target.closest("[data-pin-vol-pick]") : null;
        if (pickBtn) {
          const k = pickBtn.dataset.pinVolPick;
          const fileIn = pinMultiVolImgWrap.querySelector(`.pin-vol-slot-file[data-pin-vol-file="${CSS.escape(k)}"]`);
          if (fileIn) fileIn.click();
          return;
        }
        const rmBtn = e.target && e.target.closest ? e.target.closest("[data-pin-vol-rm]") : null;
        if (rmBtn) {
          const k = rmBtn.dataset.pinVolRm;
          const removedRef = volImgRefs[String(k)];
          delete volImgRefs[String(k)];
          if (removedRef && removedRef === currentPinImgRef) {
            const nextFallback = selectedVols.map((n) => volImgRefs[String(n)]).find(Boolean) || "";
            setPinPreview(nextFallback, nextFallback ? resolveImg(nextFallback) : "");
          }
          SFX.del();
          renderPinImageSlots();
          return;
        }
        const zoomEl = e.target && e.target.closest ? e.target.closest("[data-pin-vol-zoom]") : null;
        if (zoomEl) {
          const k = zoomEl.dataset.pinVolZoom;
          const src = resolveImg(volImgRefs[String(k)] || "");
          if (src) openFormImgOverlay(src);
        }
      });
    }

    const getCurrentSeriesObj = () => {
      const sid = serSel ? serSel.value : "__new__";
      return sid && sid !== "__new__" ? (state.series || []).find((x) => x.id === sid) || null : null;
    };

    const getCurrentSectionObj = (sObj) => {
      if (!sObj || !secSel) return null;
      const secName = secSel.value || "";
      return (sObj.sections || []).find((x) => normVN(x.name) === normVN(secName)) || null;
    };

    const renderVolPicker = () => {
      const sObj = getCurrentSeriesObj();
      const secObj = getCurrentSectionObj(sObj);
      const selectedSet = new Set(selectedVols);

      if (volCountBadge) {
        volCountBadge.textContent = selectedVols.length ? `Đã chọn ${selectedVols.length} tập` : "Chưa chọn";
      }
      if (volClearBtn) {
        volClearBtn.style.display = selectedVols.length ? "" : "none";
      }

      if (volSelectedList) {
        if (!selectedVols.length) {
          volSelectedList.innerHTML = `<span class="small-muted" style="font-size:11.5px;">Nhập nhiều tập cách nhau bằng dấu phẩy hoặc gạch ngang (VD: 2, 5, 8-10)</span>`;
        } else {
          volSelectedList.innerHTML = selectedVols
            .map(
              (n) =>
                `<button type="button" class="ck-btn active vol-pick-tag mono" data-rm-vol="${n}" title="Bỏ tập ${n}">Tập ${n} <span aria-hidden="true">×</span></button>`
            )
            .join("");
        }
      }

      if (!volSuggestWrap) {
        renderPinImageSlots();
        return;
      }

      const missingVols = secObj && !isSpecialSection(secObj) ? findMissingVolumes(secObj.volumes || []) : [];
      if (!missingVols.length) {
        volSuggestWrap.innerHTML = "";
        volSuggestWrap.style.display = "none";
        renderPinImageSlots();
        return;
      }

      const shownGaps = missingVols.slice(0, 30);
      const allGapsSelected = shownGaps.every((n) => selectedSet.has(n));
      volSuggestWrap.style.display = "";
      volSuggestWrap.innerHTML = `
        <div class="vol-pick-group">
          <div class="vol-pick-group-head">
            <span class="small-muted">Tập đang thiếu trong mục (${missingVols.length})</span>
            <button type="button" class="preset-chip vol-pick-mini-btn" data-toggle-all-gaps="1">${allGapsSelected ? "Bỏ hết tập thiếu" : "+ Chọn hết tập thiếu"}</button>
          </div>
          <div class="vol-pick-chips">
            ${shownGaps
              .map(
                (n) =>
                  `<button type="button" class="ck-btn vol-pick-chip is-gap mono ${selectedSet.has(n) ? "active" : ""}" data-toggle-vol="${n}">${n}</button>`
              )
              .join("")}
          </div>
        </div>`;
      renderPinImageSlots();
    };

    const addFromVolInput = (silentIfEmpty = false) => {
      if (!volAddIn) return false;
      const raw = volAddIn.value.trim();
      if (!raw) {
        if (!silentIfEmpty) {
          SFX.error();
          showToast("Nhập số tập (VD: 15 hoặc 2, 5, 8-10) trước nhé.");
          volAddIn.focus();
        }
        return false;
      }
      const parsed = parseTargetVolList(raw);
      if (!parsed.length) {
        if (!silentIfEmpty) {
          SFX.error();
          showToast("Không nhận diện được số tập hợp lệ (VD: 15 hoặc 2, 5, 8-10).");
          volAddIn.focus();
        }
        return false;
      }
      selectedVols = parseTargetVolList([...selectedVols, ...parsed]);
      volAddIn.value = "";
      renderVolPicker();
      SFX.filter();
      return true;
    };

    if (volAddBtn) {
      volAddBtn.addEventListener("click", () => addFromVolInput(false));
    }
    if (volAddIn) {
      volAddIn.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          addFromVolInput(false);
        }
      });
    }
    if (volClearBtn) {
      volClearBtn.addEventListener("click", () => {
        selectedVols = [];
        renderVolPicker();
        SFX.filter();
      });
    }
    if (volSelectedList) {
      volSelectedList.addEventListener("click", (e) => {
        const rmBtn = (e.target && e.target.closest ? e.target.closest("[data-rm-vol]") : null);
        if (!rmBtn) return;
        const n = normalizeVolNum(rmBtn.dataset.rmVol);
        selectedVols = selectedVols.filter((x) => x !== n);
        renderVolPicker();
        SFX.filter();
      });
    }
    if (volSuggestWrap) {
      volSuggestWrap.addEventListener("click", (e) => {
        const allGapsBtn = (e.target && e.target.closest ? e.target.closest("[data-toggle-all-gaps]") : null);
        if (allGapsBtn) {
          const sObj = getCurrentSeriesObj();
          const secObj = getCurrentSectionObj(sObj);
          const gaps = secObj && !isSpecialSection(secObj) ? findMissingVolumes(secObj.volumes || []).slice(0, 30) : [];
          if (!gaps.length) return;
          const set = new Set(selectedVols);
          const allIn = gaps.every((n) => set.has(n));
          if (allIn) {
            gaps.forEach((n) => set.delete(n));
          } else {
            gaps.forEach((n) => set.add(n));
          }
          selectedVols = parseTargetVolList([...set]);
          renderVolPicker();
          SFX.filter();
          return;
        }
        const chipBtn = (e.target && e.target.closest ? e.target.closest("[data-toggle-vol]") : null);
        if (chipBtn) {
          const n = normalizeVolNum(chipBtn.dataset.toggleVol);
          if (n === null) return;
          if (selectedVols.includes(n)) {
            selectedVols = selectedVols.filter((x) => x !== n);
          } else {
            selectedVols = parseTargetVolList([...selectedVols, n]);
          }
          renderVolPicker();
          SFX.filter();
        }
      });
    }

    const syncSeriesMeta = (fromUserChange = false) => {
      const sObj = getCurrentSeriesObj();
      const isGiftType = typeSel.value === "gift" || typeSel.value === "fes";
      const isFesType = typeSel.value === "fes";
      if (targetExtraBlock) targetExtraBlock.style.display = isFesType ? "none" : "grid";

      const curSelectedSec = fromUserChange ? "" : (secSel.value || existing?.linkedSectionName || "");

      if (sObj) {
        if (fromUserChange) {
          setPublisherSelectValue(pubSel, sObj.publisher || "Khác");
          const curTitle = titleIn.value.trim();
          const shouldAutoReplace =
            !curTitle ||
            titleIn.dataset.autoFilled === "1" ||
            (prevAutoTitle && normVN(curTitle) === normVN(prevAutoTitle));
          if (shouldAutoReplace) {
            titleIn.value = sObj.title;
            titleIn.dataset.autoFilled = "1";
          }
        }
        prevAutoTitle = sObj.title;
        titleLbl.textContent = "Tên kèo săn (có thể ghi rõ tập / quà) *";

        const secs = sObj.sections || [];
        const existingSecNorms = new Set(secs.map((x) => normVN(x.name)));
        const optList = secs.map((sec) => ({
          value: sec.name,
          label: `${sec.name} (${(sec.volumes || []).length} tập)`,
        }));
        ["Bản thường", "Limited", "Boxset"].forEach((name) => {
          if (!existingSecNorms.has(normVN(name))) {
            optList.push({ value: name, label: secs.length ? `+ Mục ${name}` : name });
          }
        });
        if (curSelectedSec && !optList.some((o) => normVN(o.value) === normVN(curSelectedSec))) {
          optList.unshift({ value: curSelectedSec, label: curSelectedSec });
        }
        const activeSecVal =
          optList.find((o) => curSelectedSec && normVN(o.value) === normVN(curSelectedSec))?.value ||
          optList[0]?.value ||
          "Bản thường";
        secSel.innerHTML = optList
          .map((o) => `<option value="${esc(o.value)}" ${o.value === activeSecVal ? "selected" : ""}>${esc(o.label)}</option>`)
          .join("");
      } else {
        if (fromUserChange) {
          const curTitle = titleIn.value.trim();
          if (titleIn.dataset.autoFilled === "1" || (prevAutoTitle && normVN(curTitle) === normVN(prevAutoTitle))) {
            titleIn.value = "";
            delete titleIn.dataset.autoFilled;
          }
        }
        prevAutoTitle = "";
        titleLbl.textContent = "Tên bộ / Kèo cần săn *";
        const baseOpts = ["Bản thường", "Limited", "Boxset"];
        if (curSelectedSec && !baseOpts.some((x) => normVN(x) === normVN(curSelectedSec))) {
          baseOpts.unshift(curSelectedSec);
        }
        const activeSecVal =
          baseOpts.find((x) => curSelectedSec && normVN(x) === normVN(curSelectedSec)) || "Bản thường";
        secSel.innerHTML = baseOpts
          .map((x) => `<option value="${esc(x)}" ${x === activeSecVal ? "selected" : ""}>${esc(x)}</option>`)
          .join("");
      }

      giftLbl.textContent = isGiftType ? "Quà kèm / Ghi chú (tuỳ chọn)" : "Quà kèm / Ghi chú";
      giftIn.required = false;
      giftIn.placeholder = isGiftType
        ? "VD: Standee mica, Shikishi, Card bo góc..."
        : "VD: Kèm tranh Metalize, săn trên Fahasa 0h...";

      renderVolPicker();
    };

    if (covStrip && serSel) {
      covStrip.addEventListener("click", (e) => {
        const itemBtn = (e.target && e.target.closest ? e.target.closest("[data-pinsid]") : null);
        if (!itemBtn) return;
        SFX.filter();
        serSel.value = itemBtn.dataset.pinsid;
        covStrip.querySelectorAll(".pin-cov-item").forEach((el) => el.classList.toggle("active", el === itemBtn));
        syncSeriesMeta(true);
      });
    }

    titleIn.addEventListener("input", () => {
      delete titleIn.dataset.autoFilled;
    });
    secSel.addEventListener("change", () => {
      renderVolPicker();
    });
    typeSel.addEventListener("change", () => syncSeriesMeta(false));
    syncSeriesMeta(false);

    pinImgPrev.addEventListener("click", () => {
      if (currentPinImgPreview) openFormImgOverlay(currentPinImgPreview);
    });

    clearPinImgBtn.addEventListener("click", () => {
      if (currentPinImgRef || currentPinImgPreview) {
        clearedPinImgBackup = { ref: currentPinImgRef, preview: currentPinImgPreview };
      }
      if (selectedVols.length === 1) {
        delete volImgRefs[String(selectedVols[0])];
      }
      setPinPreview("", "");
      SFX.del();
      if (undoPinImgBtn && clearedPinImgBackup) undoPinImgBtn.style.display = "";
      showToast("Đã xoá ảnh kèo săn — bấm 'Hoàn tác ảnh' nếu lỡ tay.");
    });

    undoPinImgBtn.addEventListener("click", () => {
      if (!clearedPinImgBackup) return;
      if (selectedVols.length === 1 && clearedPinImgBackup.ref) {
        volImgRefs[String(selectedVols[0])] = clearedPinImgBackup.ref;
      }
      setPinPreview(clearedPinImgBackup.ref, clearedPinImgBackup.preview);
      clearedPinImgBackup = null;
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
        if (selectedVols.length === 1) {
          volImgRefs[String(selectedVols[0])] = cropped;
        }
        setPinPreview(cropped, cropped);
        undoPinImgBtn.style.display = "none";
      }
    });

    body.querySelector("#cancelPinBtn").addEventListener("click", () => {
      if (returnGroupKey && getAllWishlistGroupByKey(returnGroupKey)) {
        openWishlistGroupModal(returnGroupKey);
      } else {
        requestCloseModal();
      }
    });

    formEl.addEventListener("submit", (e) => {
      e.preventDefault();
      if (isSubmitting) return;

      // Nếu người dùng gõ tập ở ô nhập nhanh mà quên bấm "+ Thêm" -> tự gộp luôn
      if (volAddIn && volAddIn.value.trim()) {
        const extra = parseTargetVolList(volAddIn.value.trim());
        if (extra.length) {
          selectedVols = parseTargetVolList([...selectedVols, ...extra]);
          volAddIn.value = "";
        }
      }

      const fd = new FormData(formEl);
      const sObj = getCurrentSeriesObj();
      let title = String(fd.get("title") || "").trim();
      if (!title && sObj) title = sObj.title;
      if (!title) {
        SFX.error();
        showToast("Hãy nhập tên bộ / kèo cần săn trước nhé.");
        titleIn.focus();
        return;
      }

      isSubmitting = true;
      try {
        const dealType = String(fd.get("type") || "new");
        const isFes = dealType === "fes";
        const finalVols = isFes ? [] : [...selectedVols];
        const finalVolText = isFes ? "" : formatTargetVolList(finalVols);
        if (!isFes && finalVols.length >= 2 && !wasMultiVolMode && Object.keys(volImgRefs).length === 0 && currentPinImgRef) {
          volImgRefs[String(finalVols[0])] = currentPinImgRef;
        }
        const finalVolImages = {};
        if (!isFes && finalVols.length >= 2) {
          finalVols.forEach((n) => {
            const ref = volImgRefs[String(n)];
            if (typeof ref === "string" && ref.trim()) {
              finalVolImages[String(n)] = ref.trim();
            }
          });
        }
        const firstVolImg = finalVols.map((n) => finalVolImages[String(n)]).find(Boolean) || "";
        const finalPrimaryImg = Object.keys(finalVolImages).length > 0
          ? firstVolImg
          : (!isFes && finalVols.length >= 2 ? "" : currentPinImgRef);
        const rawUrl = String(fd.get("url") || "").trim();
        const cleanedUrl = extractSafeDealUrl(rawUrl);

        const rec = {
          id: existing?.id || "man_" + uid(),
          title,
          linkedSeriesId: sObj ? sObj.id : "",
          linkedSeriesTitle: sObj
            ? sObj.title
            : (prefillGroupTitle || (existing && !existing.linkedSeriesId ? existing.linkedSeriesTitle || "" : "")),
          linkedSectionName: isFes ? "" : String(fd.get("linkedSectionName") || "Bản thường").trim(),
          targetVol: finalVolText,
          targetVols: finalVols,
          publisher: resolvePublisherSelectValue(pubSel, "Khác"),
          type: dealType,
          releaseDate: String(fd.get("releaseDate") || "").trim(),
          estPrice: parseMoneyInput(fd.get("estPrice")),
          gift: String(fd.get("gift") || "").trim(),
          image: finalPrimaryImg,
          volImages: finalVolImages,
          url: cleanedUrl,
          manual: true,
        };

        if (!Array.isArray(state.pinned)) state.pinned = [];
  const validPinIds = new Set(state.pinned.map((p) => p.id));
  [..._wishSimSelectedIds].forEach((id) => {
    if (!validPinIds.has(id)) _wishSimSelectedIds.delete(id);
  });
        pushUndo(existing ? `sửa kèo "${existing.title}"` : `thêm kèo "${rec.title}"`);
        if (existing) {
          const idx = state.pinned.findIndex((x) => x.id === existing.id);
          if (idx >= 0) state.pinned[idx] = rec;
          else state.pinned.unshift(rec);
        } else {
          state.pinned.unshift(rec);
        }

        saveState();
        safeRefreshDealViews(false);
        SFX.success();
        showToast(existing ? "Đã cập nhật kèo săn." : `Đã thêm "${rec.title}" vào Wishlist.`);
        const nextGroupKey = returnGroupKey && getAllWishlistGroupByKey(returnGroupKey)
          ? returnGroupKey
          : returnGroupKey
          ? resolveWishlistGroupInfo(rec).key
          : "";
        if (nextGroupKey && getAllWishlistGroupByKey(nextGroupKey)) {
          openWishlistGroupModal(nextGroupKey);
        } else {
          closeModal({ silent: true });
        }
      } finally {
        isSubmitting = false;
      }
    });
  });
}

async function openQuickImportFromNews(item) {
  const modalTok = claimModalOpenToken();
  const itemRefsToLoad = collectPinAllImgRefs(item).filter((ref) => ref.startsWith("img:") && !resolveImg(ref));
  if (itemRefsToLoad.length) {
    await ensureImgKeysLoaded(itemRefsToLoad);
    if (!isModalOpenTokenCurrent(modalTok)) return;
  }

  const defaultTarget = item.type === "gift" || item.type === "fes" ? "merch" : "book";
  const linkedSeries = item.linkedSeriesId
    ? (state.series || []).find((s) => s.id === item.linkedSeriesId)
    : findMatchingSeriesByTitle(item.linkedSeriesTitle || item.series || item.title);
  const defaultSeriesName = linkedSeries ? linkedSeries.title : (item.linkedSeriesTitle || item.series || item.title);
  const defaultSecName =
    item.linkedSectionName ||
    (item.type === "reprint" ? "Tái bản" : item.type === "gift" ? "Limited" : "Bản thường");

  const dealVols = getPinTargetVols(item);
  let initVols = [...dealVols];
  if (!initVols.length) {
    if (linkedSeries) {
      const allV = getAllSeriesVolumes(linkedSeries);
      const maxV = allV.reduce((m, v) => Math.max(m, Math.floor(Number(v.number) || 0)), 0);
      initVols = [maxV > 0 ? maxV + 1 : 1];
    } else {
      initVols = [1];
    }
  }

  const allSeriesSorted = [...(state.series || [])].sort((a, b) => VI_COLLATOR.compare(a.title || "", b.title || ""));
  const itemVolImgMap = getPinVolImageMap(item);
  const itemVolImgEntries = (dealVols.length ? dealVols.map((n) => String(n)) : Object.keys(itemVolImgMap).sort((a, b) => Number(a) - Number(b)))
    .map((k) => ({ num: k, src: resolveImg(itemVolImgMap[k] || "") }))
    .filter((e) => Boolean(e.src));
  const pinImgPreviewSrc = resolveImg(item.image || "");
  const hasAnyPinPreview = itemVolImgEntries.length > 0 || Boolean(pinImgPreviewSrc);

  const html = `
    <form id="quickImportForm" class="form-grid" novalidate>
      ${
        hasAnyPinPreview
          ? `<div class="concave-subbox" style="display:flex; align-items:center; gap:10px; padding:8px 10px;">
               ${
                 itemVolImgEntries.length > 0
                   ? `<div class="qi-multi-img-strip">
                        ${itemVolImgEntries
                          .slice(0, 4)
                          .map((e) => `<img src="${esc(e.src)}" alt="Tập ${esc(e.num)}" />`)
                          .join("")}
                        ${itemVolImgEntries.length > 4 ? `<span class="qi-multi-img-more mono">+${itemVolImgEntries.length - 4}</span>` : ""}
                      </div>`
                   : `<img src="${esc(pinImgPreviewSrc)}" alt="" style="width:42px; height:58px; object-fit:cover; border-radius:3px; border:1px solid var(--line-strong); flex-shrink:0;" />`
               }
               <label class="check-inline" style="flex:1; margin:0; border:none; padding:0; background:transparent;">
                 <input type="checkbox" name="carryPinImg" checked />
                 <span>${itemVolImgEntries.length > 0 ? "Chuyển luôn ảnh theo từng tập vừa nhập" : "Chuyển luôn ảnh kèo săn này vào mục vừa nhập"}</span>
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
        <input name="name" id="qiNameIn" value="${esc(defaultSeriesName)}" />
      </div>

      <div class="field" id="qiGiftNameWrap" style="display:none;">
        <label>Tên món quà *</label>
        <input name="giftName" id="qiGiftNameIn" value="${esc(item.gift || item.title)}" />
      </div>

      <div id="qiBookExtra" class="form-grid">
        <div class="field">
          <label>Tên mục trong bộ (VD: Bản thường, Boxset, Limited, Tái bản)</label>
          <input name="sectionName" id="qiSecNameInput" value="${esc(defaultSecName)}" />
          <div class="preset-chips" id="qiSecPresets"></div>
        </div>

        <div class="field">
          <label>Tập đã mua (hỗ trợ nhiều tập: 2, 5, 8-10)</label>
          ${
            dealVols.length > 1
              ? `<div class="vol-pick-chips" id="qiDealVolChips" style="margin-bottom:7px;">
                   ${dealVols
                     .map(
                       (n) =>
                         `<button type="button" class="ck-btn vol-pick-chip mono active" data-qi-vol="${n}">Tập ${n}</button>`
                     )
                     .join("")}
                 </div>`
              : ""
          }
          <input name="volList" id="qiVolListIn" type="text" value="${esc(formatTargetVolList(initVols))}" placeholder="VD: 15 hoặc 2, 5, 8-10" autocomplete="off" />
          <div class="small-muted mono" id="qiVolSummary" style="margin-top:4px; font-size:11.5px;"></div>
        </div>
      </div>

      <div class="field">
        <div id="qiPriceModeWrap" style="display:none; margin-bottom:8px;">
          <label>Cách tính tiền khi nhập nhiều tập</label>
          <select name="priceMode" id="qiPriceModeSel">
            <option value="total" selected>Tổng tiền cả cụm (tự chia đều cho từng tập)</option>
            <option value="each">Giá của mỗi tập (áp dụng cho từng tập)</option>
          </select>
        </div>
        <div class="form-row-2" id="qiPriceRow">
          <div id="qiCoverCol">
            <label>Giá bìa (VNĐ)</label>
            <input name="coverPrice" id="qiCoverIn" type="text" inputmode="numeric" value="${Number(item.price) || ""}" placeholder="0" />
          </div>
          <div>
            <label id="qiPaidLabel">Thực chi (VNĐ)</label>
            <input name="paidPrice" id="qiPaidIn" type="text" inputmode="numeric" value="${Number(item.price) || ""}" placeholder="0" />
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

      <div id="qiBookGiftBlock" class="form-grid">
        <label class="check-inline" id="qiAlsoGiftWrap">
          <input type="checkbox" name="alsoAddGift" id="qiAlsoGiftChk" ${item.gift && defaultTarget === "book" ? "checked" : ""} />
          <span>Lưu luôn quà kèm vào tab Quà & Đồ</span>
        </label>
        <div class="field" id="qiAlsoGiftNameWrap" style="${item.gift && defaultTarget === "book" ? "" : "display:none;"}">
          <label>Tên quà kèm</label>
          <input name="alsoGiftName" value="${esc(item.gift || "")}" placeholder="VD: Standee, Postcard, Bookmark..." />
        </div>
      </div>

      <label class="check-inline" id="qiRemoveDealWrap">
        <input type="checkbox" name="removeFromWishlist" id="qiRemoveDealChk" checked />
        <span id="qiRemoveDealText">Xoá kèo này khỏi Wishlist sau khi nhập</span>
      </label>

      <div class="modal-actions">
        <button type="button" class="btn btn-sm" id="qiCancel">Huỷ</button>
        <button type="submit" class="btn btn-sm btn-primary" id="qiSubmitBtn">Xác nhận nhập kho</button>
      </div>
    </form>`;

  openModal("Đã mua → Nhập kho nhanh", html, (body) => {
    if (typeof startModalCelebrateCat === "function") startModalCelebrateCat();

    const formEl = body.querySelector("#quickImportForm");
    const targetSel = body.querySelector("#qiTarget");
    const seriesPick = body.querySelector("#qiSeriesPick");
    const customNameWrap = body.querySelector("#qiCustomNameWrap");
    const nameIn = body.querySelector("#qiNameIn");
    const bookExtra = body.querySelector("#qiBookExtra");
    const bookGiftBlock = body.querySelector("#qiBookGiftBlock");
    const giftNameWrap = body.querySelector("#qiGiftNameWrap");
    const giftNameIn = body.querySelector("#qiGiftNameIn");
    const nameLabel = body.querySelector("#qiNameLabel");
    const qiPriceRow = body.querySelector("#qiPriceRow");
    const qiCoverCol = body.querySelector("#qiCoverCol");
    const qiPaidLabel = body.querySelector("#qiPaidLabel");
    const qiCkRowEl = body.querySelector("#qiCkRow");
    const qiPriceModeWrap = body.querySelector("#qiPriceModeWrap");
    const alsoGiftChk = body.querySelector("#qiAlsoGiftChk");
    const alsoGiftNameWrap = body.querySelector("#qiAlsoGiftNameWrap");
    const secNameIn = body.querySelector("#qiSecNameInput");
    const secPresetsWrap = body.querySelector("#qiSecPresets");
    const volListIn = body.querySelector("#qiVolListIn");
    const volSummaryEl = body.querySelector("#qiVolSummary");
    const dealVolChipsWrap = body.querySelector("#qiDealVolChips");
    const removeDealChk = body.querySelector("#qiRemoveDealChk");
    const removeDealText = body.querySelector("#qiRemoveDealText");

    let userTouchedRemoveChk = false;
    let isSubmitting = false;

    const renderSecPresets = (sObj) => {
      if (!secPresetsWrap) return;
      const names = [];
      const seen = new Set();
      const addName = (n) => {
        const clean = String(n || "").trim();
        const k = normVN(clean);
        if (!clean || !k || seen.has(k)) return;
        seen.add(k);
        names.push(clean);
      };
      (sObj?.sections || []).forEach((sec) => addName(sec.name));
      ["Bản thường", "Limited", "Boxset", "Tái bản"].forEach(addName);
      secPresetsWrap.innerHTML = names
        .map((n) => `<button type="button" class="preset-chip" data-qi-sec="${esc(n)}">${esc(n)}</button>`)
        .join("");
    };

    if (secPresetsWrap) {
      secPresetsWrap.addEventListener("click", (e) => {
        const btn = (e.target && e.target.closest ? e.target.closest("[data-qi-sec]") : null);
        if (!btn || !secNameIn) return;
        secNameIn.value = btn.dataset.qiSec;
        SFX.filter();
      });
    }

    const syncVolUiState = () => {
      const isBook = targetSel.value === "book";
      const parsed = parseTargetVolList(volListIn ? volListIn.value : "");
      if (volSummaryEl) {
        volSummaryEl.textContent = parsed.length
          ? `Sẽ nhập ${parsed.length} tập: ${formatTargetVolList(parsed)}`
          : "Nhập ít nhất 1 số tập hợp lệ (VD: 15 hoặc 2, 5, 8-10)";
      }
      if (qiPriceModeWrap) {
        qiPriceModeWrap.style.display = isBook && parsed.length > 1 ? "" : "none";
      }
      if (dealVolChipsWrap) {
        const set = new Set(parsed);
        dealVolChipsWrap.querySelectorAll("[data-qi-vol]").forEach((btn) => {
          btn.classList.toggle("active", set.has(normalizeVolNum(btn.dataset.qiVol)));
        });
      }
      if (removeDealChk && removeDealText && isBook && dealVols.length > 1) {
        const boughtSet = new Set(parsed);
        const remaining = dealVols.filter((n) => !boughtSet.has(n));
        if (remaining.length > 0 && remaining.length < dealVols.length) {
          if (!userTouchedRemoveChk) removeDealChk.checked = false;
          removeDealText.textContent = `Xoá hẳn kèo (bỏ tick để giữ lại Tập ${formatTargetVolList(remaining)} trong Wishlist)`;
        } else {
          if (!userTouchedRemoveChk) removeDealChk.checked = true;
          removeDealText.textContent = "Xoá kèo này khỏi Wishlist sau khi nhập";
        }
      } else if (removeDealText) {
        removeDealText.textContent = "Xoá kèo này khỏi Wishlist sau khi nhập";
      }
    };

    if (removeDealChk) {
      removeDealChk.addEventListener("change", () => {
        userTouchedRemoveChk = true;
      });
    }

    if (dealVolChipsWrap && volListIn) {
      dealVolChipsWrap.addEventListener("click", (e) => {
        const btn = (e.target && e.target.closest ? e.target.closest("[data-qi-vol]") : null);
        if (!btn) return;
        const n = normalizeVolNum(btn.dataset.qiVol);
        if (n === null) return;
        const cur = parseTargetVolList(volListIn.value);
        const next = cur.includes(n) ? cur.filter((x) => x !== n) : parseTargetVolList([...cur, n]);
        volListIn.value = formatTargetVolList(next);
        syncVolUiState();
        SFX.filter();
      });
    }

    if (volListIn) {
      volListIn.addEventListener("input", syncVolUiState);
    }

    const toggleExtra = () => {
      const isBook = targetSel.value === "book";
      bookExtra.style.display = isBook ? "grid" : "none";
      if (bookGiftBlock) bookGiftBlock.style.display = isBook ? "grid" : "none";
      giftNameWrap.style.display = isBook ? "none" : "";
      if (qiCoverCol) qiCoverCol.style.display = isBook ? "" : "none";
      if (qiCkRowEl) qiCkRowEl.style.display = isBook ? "" : "none";
      if (qiPriceRow) qiPriceRow.style.gridTemplateColumns = isBook ? "" : "minmax(0, 1fr)";
      if (qiPaidLabel) qiPaidLabel.textContent = isBook ? "Thực chi (VNĐ)" : "Giá mua / Thực chi (VNĐ)";
      nameLabel.textContent = isBook ? "Tên bộ truyện / sách *" : "Thuộc truyện / sách có quà *";
      syncVolUiState();
    };
    targetSel.addEventListener("change", toggleExtra);
    renderSecPresets(linkedSeries);
    toggleExtra();

    const qiStrip = body.querySelector("#qiCoverStrip");
    const qiSearchIn = body.querySelector("#qiSeriesSearchIn");
    if (typeof wireCoverStripSearch === "function") {
      wireCoverStripSearch(qiSearchIn, qiStrip);
    }
    if (qiSearchIn) {
      qiSearchIn.addEventListener("keydown", (e) => {
        if (e.key === "Enter") e.preventDefault();
      });
    }

    const syncQiSeriesPick = (sid, focusCustom = false) => {
      seriesPick.value = sid;
      const sObj = sid !== "__custom__" ? (state.series || []).find((x) => x.id === sid) : null;
      renderSecPresets(sObj);
      if (sObj) {
        customNameWrap.style.display = "none";
        nameIn.value = sObj.title;
        if (!dealVols.length && volListIn) {
          const allV = getAllSeriesVolumes(sObj);
          const maxV = allV.reduce((m, v) => Math.max(m, Math.floor(Number(v.number) || 0)), 0);
          volListIn.value = String(maxV > 0 ? maxV + 1 : 1);
          syncVolUiState();
        }
      } else {
        customNameWrap.style.display = "";
        if (focusCustom) nameIn.focus();
      }
    };

    if (qiStrip) {
      qiStrip.addEventListener("click", (e) => {
        const btn = (e.target && e.target.closest ? e.target.closest("[data-qisid]") : null);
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
        const cp = parseMoneyInput(qiCover.value);
        qiPaid.value = String(Math.round(cp * (1 - pct / 100)));
        body.querySelectorAll("#qiCkRow .ck-btn").forEach((x) => x.classList.toggle("active", x === b));
      });
    });

    body.querySelector("#qiCancel").addEventListener("click", requestCloseModal);

    formEl.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (isSubmitting) return;

      const fd = new FormData(formEl);
      const pickedSid = String(fd.get("existingSeriesId") || "__custom__");
      const pickedSeries = pickedSid !== "__custom__" ? (state.series || []).find((s) => s.id === pickedSid) : null;
      const name = pickedSeries ? pickedSeries.title : String(fd.get("name") || "").trim();
      const isBookTarget = fd.get("target") === "book";

      if (!name) {
        SFX.error();
        showToast(isBookTarget ? "Hãy nhập tên bộ truyện / sách." : "Hãy nhập tên bộ truyện có quà.");
        nameIn.focus();
        return;
      }

      if (!isBookTarget) {
        const gNameCheck = String(fd.get("giftName") || "").trim();
        if (!gNameCheck) {
          SFX.error();
          showToast("Hãy nhập tên món quà.");
          giftNameIn.focus();
          return;
        }
      }

      const coverPrice = parseMoneyInput(fd.get("coverPrice"));
      const paidPrice = parseMoneyInput(fd.get("paidPrice"));
      const parsedVols = isBookTarget ? parseTargetVolList(fd.get("volList") || "", 151) : [];

      if (isBookTarget) {
        if (!parsedVols.length) {
          SFX.error();
          showToast("Hãy nhập ít nhất 1 số tập hợp lệ (VD: 15 hoặc 2, 5, 8-10).");
          if (volListIn) volListIn.focus();
          return;
        }
        if (parsedVols.length > 150) {
          SFX.error();
          showToast("Tối đa 150 tập/lần nhập.");
          if (volListIn) volListIn.focus();
          return;
        }
      }

      isSubmitting = true;
      try {
        if (isBookTarget) {
          const preSeries = pickedSeries || (state.series || []).find((s) => normVN(s.title) === normVN(name));
          const preSecName = String(fd.get("sectionName") || "Bản thường").trim() || "Bản thường";
          const preSec = preSeries ? (preSeries.sections || []).find((x) => normVN(x.name) === normVN(preSecName)) : null;
          if (preSec && (preSec.volumes || []).length) {
            const exSet = new Set(preSec.volumes.map((x) => Number(x.number)));
            const dupList = parsedVols.filter((n) => exSet.has(n));
            if (dupList.length) {
              const dupTxt = dupList.slice(0, 6).join(", ") + (dupList.length > 6 ? `… (+${dupList.length - 6})` : "");
              if (!(await appConfirm(`Mục "${preSecName}" đã có sẵn Tập ${dupTxt}. Vẫn muốn nhập thêm?`, { title: "Trùng số tập" }))) {
                return;
              }
            }
          }
        }

        const chosenQiDate = String(fd.get("date") || "").trim() || todayISO();
        const qiIsLegacy = Boolean(fd.get("isLegacy"));
        const carryPinImg = Boolean(fd.get("carryPinImg"));
        const carriedImg = carryPinImg ? (item.image || Object.values(itemVolImgMap)[0] || "") : "";
        const priceMode = String(fd.get("priceMode") || "total");
        const removeFromWishlist = Boolean(fd.get("removeFromWishlist"));

        const capturedGroupKey = resolveWishlistGroupInfo(item).key;
        const capturedCardEl = findBountyCardByGroupKey(capturedGroupKey);
        pushUndo(`nhập kho nhanh "${name}"`);

        let toastMsg = "";
        if (isBookTarget) {
          let existing = pickedSeries || (state.series || []).find((s) => normVN(s.title) === normVN(name));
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

          const secName = String(fd.get("sectionName") || "Bản thường").trim() || "Bản thường";
          existing.sections = existing.sections || [];
          let sec = existing.sections.find((x) => normVN(x.name) === normVN(secName));
          if (!sec) {
            sec = { id: uid(), name: secName, image: "", note: "", volumes: [] };
            existing.sections.push(sec);
          }

          const count = parsedVols.length;
          const baseCover = priceMode === "each" || count <= 1 ? coverPrice : Math.floor(coverPrice / count);
          const remCover = priceMode === "each" || count <= 1 ? 0 : coverPrice - baseCover * count;
          const basePaid = priceMode === "each" || count <= 1 ? paidPrice : Math.floor(paidPrice / count);
          const remPaid = priceMode === "each" || count <= 1 ? 0 : paidPrice - basePaid * count;

          parsedVols.forEach((num, idx) => {
            const isLast = idx === count - 1;
            const perVolImg = fd.get("carryPinImg")
              ? ((item.volImages && item.volImages[String(num)]) || carriedImg)
              : "";
            sec.volumes.push({
              id: uid(),
              number: num,
              title: "",
              coverPrice: baseCover + (isLast ? remCover : 0),
              paidPrice: basePaid + (isLast ? remPaid : 0),
              date: chosenQiDate,
              dateCustom: !qiIsLegacy,
              memoryTag: "",
              isLegacy: qiIsLegacy,
              isRead: false,
              readDate: "",
              image: perVolImg,
              note: item.gift ? `Quà: ${item.gift}` : "",
              groupId: "",
              groupLabel: "",
            });
          });

          if (fd.get("alsoAddGift")) {
            const extraGift = String(fd.get("alsoGiftName") || item.gift || "").trim();
            if (extraGift) {
              let group = (state.giftGroups || []).find((g) => normVN(g.title) === normVN(existing.title));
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
                note: `Kèm Tập ${formatTargetVolList(parsedVols)}`,
              });
            }
          }

          const boughtSet = new Set(parsedVols);
          const remainingVols = dealVols.filter((n) => !boughtSet.has(n));
          if (removeFromWishlist || !remainingVols.length) {
            state.pinned = (state.pinned || []).filter((p) => p.id !== item.id);
            toastMsg = `Đã nhập ${count} tập (${formatTargetVolList(parsedVols)}) của "${existing.title}" vào Tủ sách.`;
          } else {
            const targetPin = (state.pinned || []).find((p) => p.id === item.id);
            if (targetPin) {
              targetPin.targetVols = remainingVols;
              targetPin.targetVol = formatTargetVolList(remainingVols);
              if (targetPin.volImages && typeof targetPin.volImages === "object") {
                const nextVolImgs = {};
                remainingVols.forEach((n) => {
                  const k = String(n);
                  if (targetPin.volImages[k]) nextVolImgs[k] = targetPin.volImages[k];
                });
                targetPin.volImages = nextVolImgs;
                const firstRemImg = remainingVols.map((n) => nextVolImgs[String(n)]).find(Boolean);
                if (firstRemImg) {
                  targetPin.image = firstRemImg;
                }
              }
            }
            toastMsg = `Đã nhập Tập ${formatTargetVolList(parsedVols)} — giữ lại Tập ${formatTargetVolList(remainingVols)} trong Wishlist.`;
          }
        } else {
          let group = (state.giftGroups || []).find((g) => normVN(g.title) === normVN(name));
          if (!group) {
            const matchedS = pickedSeries || (state.series || []).find((s) => normVN(s.title) === normVN(name));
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
          const gName = String(fd.get("giftName") || item.gift || item.title).trim();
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
          if (removeFromWishlist) {
            state.pinned = (state.pinned || []).filter((p) => p.id !== item.id);
          }
          toastMsg = `Đã nhập quà "${gName}" vào "${name}".`;
        }

        saveState();
        closeModal({ silent: true });

        if (capturedCardEl && capturedCardEl.isConnected) {
          if (typeof renderBooks === "function") {
            try { renderBooks(); } catch (err) { console.warn("renderBooks error:", err); }
          }
          if (typeof renderMerch === "function") {
            try { renderMerch(); } catch (err) { console.warn("renderMerch error:", err); }
          }
          if (typeof renderSpending === "function") {
            try { renderSpending(); } catch (err) { console.warn("renderSpending error:", err); }
          }
          const postGroups = buildWishlistGroups(state.pinned || []);
          const stillHasGroup = postGroups.some(
            (g) => g.key === capturedGroupKey || (item.linkedSeriesId && g.seriesId === item.linkedSeriesId)
          );
          setTimeout(() => {
            playBountyCapturedFx(capturedCardEl, {
              targetTab: isBookTarget ? "books" : "merch",
              flyAway: !stillHasGroup,
              onDone: () => {
                try { renderNews(); } catch (err) { console.warn("renderNews error:", err); }
                SFX.success();
                showToast(toastMsg);
              },
            });
          }, 110);
        } else {
          safeRefreshDealViews(true);
          SFX.success();
          showToast(toastMsg);
        }
      } finally {
        isSubmitting = false;
      }
    });
  }, () => {
    if (typeof stopModalCelebrateCat === "function") stopModalCelebrateCat();
  });
}
