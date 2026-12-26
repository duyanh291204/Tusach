/* =====================================================================
   FILE: feat-book-flip.js
   NỘI DUNG: Lật bìa 3D từng tập sách (vuốt ngang, phóng to bìa & dấu Ex Libris cá nhân)
   ===================================================================== */
"use strict";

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
