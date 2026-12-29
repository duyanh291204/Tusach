/* =====================================================================
   FILE: app-settings.js
   NỘI DUNG: Bảng Cài đặt, Sao lưu JSON/CSV, Gộp tủ & quản lý dung lượng
   ===================================================================== */
"use strict";

function openMarkLegacyModal() {
  const now = new Date();
  const currentYM = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  let thisMonthCount = 0;
  let thisMonthPaid = 0;
  let allNonLegacyCount = 0;
  let legacyCount = 0;

  state.series.forEach((s) => {
    getAllSeriesVolumes(s).forEach((v) => {
      if (v.isLegacy) legacyCount++;
      else {
        allNonLegacyCount++;
        if ((v.date || "").slice(0, 7) === currentYM) {
          thisMonthCount++;
          thisMonthPaid += Number(v.paidPrice) || 0;
        }
      }
    });
  });
  state.giftGroups.forEach((g) => {
    (g.gifts || []).forEach((m) => {
      if (m.isLegacy) legacyCount++;
      else {
        allNonLegacyCount++;
        if ((m.date || "").slice(0, 7) === currentYM) {
          thisMonthCount++;
          thisMonthPaid += Number(m.price) || 0;
        }
      }
    });
  });

  const html = `
    <div class="form-grid">
      <div class="small-muted">
        Các món đánh dấu <strong>Mua từ trước</strong> vẫn được tính vào <strong>Tổng thực chi</strong>, <strong>Tổng giá bìa</strong> và <strong>Theo NXB</strong>, nhưng sẽ <strong>không cộng vào Hạn mức tháng này, Biểu đồ theo tháng & Kỷ niệm Tháng/Năm</strong> để bạn theo dõi chi tiêu mới từ hôm nay chuẩn hơn.
      </div>

      <div class="boxset-hint mono">
        Tháng ${currentYM.slice(5)}/${currentYM.slice(0, 4)} đang có: ${thisMonthCount} mục (${fmtMoney(thisMonthPaid)})<br/>
        Đang là "Mua từ trước": ${legacyCount} mục
      </div>

      <button type="button" class="btn btn-primary" id="legThisMonthBtn" ${thisMonthCount ? "" : "disabled"}>
        Chuyển ${thisMonthCount} mục tháng ${currentYM.slice(5)}/${currentYM.slice(0, 4)} → Mua từ trước
      </button>

      <button type="button" class="btn" id="legAllShelfBtn" ${allNonLegacyCount ? "" : "disabled"}>
        Chuyển toàn bộ tủ (${allNonLegacyCount} mục) → Mua từ trước
      </button>

      ${
        legacyCount
          ? `<button type="button" class="btn btn-danger" id="legResetBtn">Bỏ nhãn "Mua từ trước" (${legacyCount} mục) về lại theo ngày mua</button>`
          : ""
      }
    </div>`;

  openModal("Gom tủ cũ → Mua từ trước", html, (body) => {
    const applyLegacy = async (mode) => {
      const msg =
        mode === "month"
          ? `Chuyển ${thisMonthCount} mục tháng ${currentYM.slice(5)}/${currentYM.slice(0, 4)} sang "Mua từ trước"?`
          : mode === "all"
          ? `Chuyển toàn bộ ${allNonLegacyCount} mục trong tủ sang "Mua từ trước"?`
          : `Bỏ nhãn "Mua từ trước" của ${legacyCount} mục về lại theo ngày mua?`;
      if (!(await appConfirm(msg, { title: "Gom tủ cũ", danger: mode === "reset" }))) return;
      let changed = 0;
      const label =
        mode === "month"
          ? `chuyển tháng ${currentYM.slice(5)} sang Mua từ trước`
          : mode === "all"
          ? "chuyển toàn bộ tủ sang Mua từ trước"
          : "bỏ nhãn Mua từ trước";
      pushUndo(label);

      state.series.forEach((s) => {
        getAllSeriesVolumes(s).forEach((v) => {
          if (mode === "reset" && v.isLegacy) {
            v.isLegacy = false;
            changed++;
          } else if (mode === "all" && !v.isLegacy) {
            v.isLegacy = true;
            v.dateCustom = false;
            changed++;
          } else if (mode === "month" && !v.isLegacy && (v.date || "").slice(0, 7) === currentYM) {
            v.isLegacy = true;
            v.dateCustom = false;
            changed++;
          }
        });
      });
      state.giftGroups.forEach((g) => {
        (g.gifts || []).forEach((m) => {
          if (mode === "reset" && m.isLegacy) {
            m.isLegacy = false;
            changed++;
          } else if (mode === "all" && !m.isLegacy) {
            m.isLegacy = true;
            m.dateCustom = false;
            changed++;
          } else if (mode === "month" && !m.isLegacy && (m.date || "").slice(0, 7) === currentYM) {
            m.isLegacy = true;
            m.dateCustom = false;
            changed++;
          }
        });
      });

      saveState();
      renderSpending();
      closeModal();
      showToast(
        mode === "reset"
          ? `Đã đưa ${changed} mục về lại tính theo ngày mua.`
          : `Đã chuyển ${changed} mục sang "Mua từ trước".`,
        { undoable: true }
      );
    };

    body.querySelector("#legThisMonthBtn").addEventListener("click", () => applyLegacy("month"));
    body.querySelector("#legAllShelfBtn").addEventListener("click", () => applyLegacy("all"));
    const resetBtn = body.querySelector("#legResetBtn");
    if (resetBtn) resetBtn.addEventListener("click", () => applyLegacy("reset"));
  });
}
/* ===== settings.js ===== */

// ============================
// SETTINGS & BACKUP
// ============================
let _settingsActiveTab = "ui";
 // "ui" | "catalog" | "data"

function openSettingsModal(initialTab = null) {
  if (typeof initialTab === "string" && (initialTab === "ui" || initialTab === "catalog" || initialTab === "data")) {
    _settingsActiveTab = initialTab;
  } else if (_settingsActiveTab !== "ui" && _settingsActiveTab !== "catalog" && _settingsActiveTab !== "data") {
    _settingsActiveTab = "ui";
  }
  const tab = _settingsActiveTab || "ui";
  const showSpineTitle = state.shelfShowTitleOnCover !== false;

  const html = `
    <div class="form-grid" style="gap:10px;">
      <div class="scope-switch-3" id="settingsTabSwitch" style="margin-bottom:2px;">
        <button type="button" class="${tab === "ui" ? "active" : ""}" data-stab="ui">Giao diện</button>
        <button type="button" class="${tab === "catalog" ? "active" : ""}" data-stab="catalog">Danh mục</button>
        <button type="button" class="${tab === "data" ? "active" : ""}" data-stab="data">Dữ liệu</button>
      </div>

      <!-- TAB 1: GIAO DIỆN & NORI -->
      <div class="form-grid" data-spane="ui" style="${tab === "ui" ? "" : "display:none;"}">
        <div class="field">
          <label id="themePickerLabel">${esc(typeof getThemeGroupLabel === "function" ? getThemeGroupLabel() : "Bảng màu giấy (giao diện)")}</label>
          ${(() => {
            const tList = typeof getThemeListForSurface === "function" ? getThemeListForSurface() : THEME_LIST;
            const curT = typeof getThemeInfo === "function" ? getThemeInfo().id : state.theme;
            const cols = tList.length === 4 ? 2 : 3;
            return `<div class="cat-color-row" id="themePickerRow" style="margin-top:4px; grid-template-columns:repeat(${cols}, minmax(0, 1fr));">` +
              tList.map((t) => `
                <button type="button" class="cat-color-btn ${curT === t.id ? "active" : ""}" data-themeid="${t.id}">
                  <span class="cat-swatch-dot" style="background:${t.dot || t.bg}; border-color:${t.ink};"></span>
                  <span>${esc(t.label)}</span>
                </button>`).join("") +
              `</div>`;
          })()}
        </div>

        <div class="field">
          <label>Chủ đề</label>
          <div class="surface-cols" id="surfaceSwitch">
            <div class="surface-col">
              <div class="surface-col-head">Phong cách</div>
              <div class="surface-col-list">
                ${SURFACE_LIST.filter((sf) => sf.group !== "movie").map((sf) => `
                  <button type="button" class="chip ${getUiSurfaceId() === sf.id ? "active" : ""}" data-surf="${sf.id}">
                    <span>${esc(sf.label)}</span>
                    <span class="surf-swatch-dots">${(sf.swatches || []).map((c) => `<i style="background:${c};"></i>`).join("")}</span>
                  </button>`).join("")}
              </div>
            </div>
            <div class="surface-col">
              <div class="surface-col-head">Phim ảnh</div>
              <div class="surface-col-list">
                ${SURFACE_LIST.filter((sf) => sf.group === "movie").map((sf) => `
                  <button type="button" class="chip ${getUiSurfaceId() === sf.id ? "active" : ""}" data-surf="${sf.id}">
                    <span>${esc(sf.label)}</span>
                    <span class="surf-swatch-dots">${(sf.swatches || []).map((c) => `<i style="background:${c};"></i>`).join("")}</span>
                  </button>`).join("")}
              </div>
            </div>
          </div>
        </div>

        <div class="field">
          <label>Gáy sách trên Kệ (khi đã có ảnh bìa)</label>
          <div class="scope-switch" id="shelfTitleSwitch" style="margin-bottom:0;">
            <button type="button" class="${showSpineTitle ? "active" : ""}" data-stitle="on">Hiện chữ dọc</button>
            <button type="button" class="${!showSpineTitle ? "active" : ""}" data-stitle="off">Ẩn chữ (chỉ ảnh)</button>
          </div>
        </div>

        <div class="form-row-2">
          <div class="field">
            <label>Hiệu ứng</label>
            <div class="scope-switch" id="fxLevelSwitch" style="margin-bottom:0;">
              <button type="button" class="${isRichFx() ? "active" : ""}" data-fxval="rich">Mượt</button>
              <button type="button" class="${!isRichFx() ? "active" : ""}" data-fxval="minimal">Gọn</button>
            </div>
          </div>
          <div class="field">
            <label>Âm thanh</label>
            <div class="scope-switch" id="soundSwitch" style="margin-bottom:0;">
              <button type="button" class="${isSoundOn() ? "active" : ""}" data-sndval="on">Bật</button>
              <button type="button" class="${!isSoundOn() ? "active" : ""}" data-sndval="off">Tắt</button>
            </div>
          </div>
        </div>

        <div class="field">
          <label>Phòng âm thanh & Không gian đọc sách</label>
          <div class="audio-studio-box">
            <div>
              <div class="small-muted" style="font-size:11.5px; margin-bottom:5px;">Nhạc nền không gian (âm học vật lý tự nhiên + hỗ trợ file nhạc MP3 riêng):</div>
              <div class="ambient-chip-grid" id="settingsAmbientGrid">
                ${(typeof AMBIENT_LIST !== "undefined" ? AMBIENT_LIST : []).map((a) => `
                  <button type="button" class="ambient-chip-btn ${(state.ambientMode || "off") === a.id ? "active" : ""}" data-amb="${a.id}">
                    <span>${esc(a.label)}</span>
                  </button>`).join("")}
              </div>
            </div>

            <div style="display:flex; align-items:center; justify-content:space-between; gap:6px; flex-wrap:wrap; padding:7px 8px; border-radius:var(--radius); border:1px dashed var(--line-strong); background:var(--bg);">
              <div style="min-width:0; flex:1;">
                <div style="font-size:11.5px; font-weight:600;">Nhạc nền tự chọn (MP3 / M4A / WAV / Link)</div>
                <div class="small-muted" id="customAudioStatusLbl" style="font-size:11px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                  ${state.customAudioName ? `File đã lưu: ${esc(state.customAudioName)}` : state.customAudioUrl ? `Link: ${esc(state.customAudioUrl)}` : "Chưa có — chọn file nhạc chill trên máy để nghe mượt nhất!"}
                </div>
              </div>
              <div style="display:flex; align-items:center; gap:5px; flex-shrink:0;">
                <input type="file" id="customAudioFileIn" accept="audio/*,.mp3,.m4a,.wav,.ogg" style="display:none;" />
                <button type="button" class="btn btn-sm" id="pickCustomAudioBtn" style="height:26px; font-size:11px; padding:0 8px;">Chọn file</button>
                <button type="button" class="btn btn-sm" id="linkCustomAudioBtn" style="height:26px; font-size:11px; padding:0 8px;">Link</button>
                ${(state.customAudioName || state.customAudioUrl) ? `<button type="button" class="btn btn-sm btn-danger" id="clearCustomAudioBtn" style="height:26px; font-size:11px; padding:0 7px;" title="Xoá nhạc tự chọn">×</button>` : ""}
              </div>
            </div>

            <div class="audio-slider-grid">
              <div class="audio-slider-item">
                <div class="audio-slider-head"><span>Âm lượng tổng</span><span class="mono" id="volMasterLbl">${Math.round((state.masterVolume ?? 1) * 100)}%</span></div>
                <input type="range" id="volMasterIn" min="0" max="140" step="5" value="${Math.round((state.masterVolume ?? 1) * 100)}" />
              </div>
              <div class="audio-slider-item">
                <div class="audio-slider-head"><span>Nhạc nền Chill</span><span class="mono" id="volAmbientLbl">${Math.round((state.ambientVolume ?? 0.55) * 100)}%</span></div>
                <input type="range" id="volAmbientIn" min="0" max="120" step="5" value="${Math.round((state.ambientVolume ?? 0.55) * 100)}" />
              </div>
              <div class="audio-slider-item">
                <div class="audio-slider-head"><span>Tiếng bấm UI</span><span class="mono" id="volSfxLbl">${Math.round((state.sfxVolume ?? 1) * 100)}%</span></div>
                <input type="range" id="volSfxIn" min="0" max="140" step="5" value="${Math.round((state.sfxVolume ?? 1) * 100)}" />
              </div>
              <div class="audio-slider-item">
                <div class="audio-slider-head"><span>Giọng Mascot</span><span class="mono" id="volCatLbl">${Math.round((state.catVolume ?? 1) * 100)}%</span></div>
                <input type="range" id="volCatIn" min="0" max="140" step="5" value="${Math.round((state.catVolume ?? 1) * 100)}" />
              </div>
            </div>

            <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap; padding-top:4px; border-top:1px dashed var(--line);">
              <div style="display:flex; align-items:center; gap:6px; flex:1; min-width:170px;">
                <span class="small-muted" style="font-size:11.5px; white-space:nowrap;">Gói âm:</span>
                <select class="sort-select" id="audioPackSel" style="flex:1; height:28px; font-size:12px;">
                  ${(typeof AUDIO_PACK_LIST !== "undefined" ? AUDIO_PACK_LIST : [{ id: "auto", label: "Tự động theo chủ đề" }]).map((p) => `
                    <option value="${p.id}" ${(state.audioTheme || "auto") === p.id ? "selected" : ""}>${esc(p.label)}</option>`).join("")}
                </select>
              </div>
              <div style="display:flex; align-items:center; gap:5px;">
                <span class="small-muted" style="font-size:11.5px;">Rung nhẹ:</span>
                <div class="seg" id="hapticsSeg">
                  <button type="button" class="${state.hapticsEnabled !== false ? "active" : ""}" data-hap="on">Bật</button>
                  <button type="button" class="${state.hapticsEnabled === false ? "active" : ""}" data-hap="off">Tắt</button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="field">
          <label>Mèo béo Nori</label>
          <div class="scope-switch-3" id="catEnableSwitch" style="margin-bottom:0;">
            <button type="button" class="${state.catEnabled !== false && !state.catNoSleep ? "active" : ""}" data-caten="on">Hiện Nori</button>
            <button type="button" class="${state.catEnabled !== false && state.catNoSleep ? "active" : ""}" data-caten="awake">Không ngủ</button>
            <button type="button" class="${state.catEnabled === false ? "active" : ""}" data-caten="off">Ẩn tạm</button>
          </div>
          <div class="cat-color-row" id="catColorRow">
            ${CAT_COLOR_LIST.map((c) => {
              const cur = getNoriColorKey();
              return `
                <button type="button" class="cat-color-btn ${cur === c.id ? "active" : ""}" data-catcolor="${c.id}">
                  <span class="cat-swatch-dot" style="background:${c.body}; border-color:${c.ink};"></span>
                  <span>${c.label}</span>
                </button>`;
            }).join("")}
          </div>
          <div class="concave-subbox" style="display:grid; gap:7px; margin-top:8px; padding:7px 9px;">
            <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
              <span class="small-muted" style="font-size:11.5px;">Tiếng kêu của Nori:</span>
              <div style="display:flex; align-items:center; gap:6px;">
                <div class="seg" id="catSoundSeg">
                  <button type="button" class="${state.catSoundEnabled !== false ? "active" : ""}" data-catsnd="on">Bật</button>
                  <button type="button" class="${state.catSoundEnabled === false ? "active" : ""}" data-catsnd="off">Tắt</button>
                </div>
                <button type="button" class="btn btn-sm" id="testCatSoundBtn" style="height:26px; padding:0 8px; font-size:11px;">Nghe thử</button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- TAB 2: DANH MỤC, NXB & NPH -->
      <div class="form-grid" data-spane="catalog" style="${tab === "catalog" ? "" : "display:none;"}">
        <div class="field">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:4px;">
            <label style="margin:0;">Ngăn kệ / Danh mục đầu trang</label>
            <button type="button" class="btn btn-sm" id="setResetCatsBtn" style="height:24px; font-size:11px; padding:0 7px;">↺ Mặc định</button>
          </div>
          <div style="display:flex; gap:6px;">
            <input id="setCustomCatIn" type="text" placeholder="VD: Truyện, Fiction, Light Novel..." style="flex:1;" />
            <button type="button" class="btn btn-sm btn-primary" id="setAddCustomCatBtn">+ Thêm</button>
          </div>
          <div class="cat-mgr-list" id="setCustomCatList"></div>
          <div class="small-muted" style="margin-top:5px; font-size:11px;">Gợi ý để 2–4 ngăn để thanh dưới chân Nori thoáng đẹp nhất trên điện thoại.</div>
        </div>

        <div class="divider"></div>
        <div class="field">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:4px;">
            <label style="margin:0;">Nhà xuất bản</label>
            <button type="button" class="btn btn-sm" id="setResetPubsBtn" style="height:24px; font-size:11px; padding:0 7px;">↺ Mặc định</button>
          </div>
          <div style="display:flex; gap:6px;">
            <input id="setCustomPubIn" type="text" placeholder="VD: Hội Nhà Văn, Hà Nội, Thế Giới..." style="flex:1;" />
            <button type="button" class="btn btn-sm btn-primary" id="setAddCustomPubBtn">+ Thêm</button>
          </div>
          <div class="preset-chips" id="setCustomPubList" style="margin-top:7px;"></div>
        </div>

        <div class="field">
          <label>Nhà phát hành (chỉ hiện các NPH bạn thêm)</label>
          <div style="display:flex; gap:6px;">
            <input id="setCustomDistIn" type="text" placeholder="VD: Nhã Nam, IPM, Skybooks, Amak..." style="flex:1;" />
            <button type="button" class="btn btn-sm btn-primary" id="setAddCustomDistBtn">+ Thêm</button>
          </div>
          <div class="preset-chips" id="setCustomDistList" style="margin-top:7px;"></div>
        </div>
      </div>

      <!-- TAB 3: DỮ LIỆU & SAO LƯU -->
      <div class="form-grid" data-spane="data" style="${tab === "data" ? "" : "display:none;"}">
        <div class="panel-title">Bộ nhớ & Sao lưu iPhone</div>
        <div class="boxset-hint mono" id="storageHealthBox">Đang kiểm tra dung lượng...</div>
        <div class="qc-status-box err" id="iosItpWarnBox" style="display:none; font-size:12px;">
          ⚠ Đang mở trên tab Safari thường — iOS ITP có thể tự dọn IndexedDB nếu 7 ngày không mở. Hãy dùng nút <strong>Chia sẻ → Thêm vào MH chính</strong> và mở từ icon app!
        </div>
        <div class="small-muted">Dữ liệu lưu trên <strong>IndexedDB</strong> (có Persistent Storage & Thumbnail WebP 2 độ phân giải). Nên sao lưu định kỳ mỗi 14 ngày.</div>
        <div class="small-muted mono" id="lastBackupMeta"></div>
        <div style="display:flex; flex-wrap:wrap; gap:8px;">
          <button class="btn btn-sm btn-primary" id="exportJsonBtn">Lưu đầy đủ (kèm ảnh)</button>
          <button class="btn btn-sm" id="exportLightJsonBtn" title="File siêu nhẹ chỉ vài trăm KB, lưu iCloud trong 1 giây">Backup nhanh (chỉ chữ)</button>
          <button class="btn btn-sm" id="exportCsvBtn" title="Xuất bảng thống kê Excel / Google Sheets chuẩn tiếng Việt">Xuất Excel (.csv)</button>
          <button class="btn btn-sm" id="optimizeImgsBtn" title="Nén ảnh nặng + tạo Thumbnail WebP 260px cho kệ mượt">Tối ưu ảnh & Thumb</button>
          <button class="btn btn-sm btn-danger" id="cancelOptimizeBtn" style="display:none;">Hủy nén</button>
          <button class="btn btn-sm" id="importJsonBtn">Nhập đè (.json)</button>
          <button class="btn btn-sm" id="mergeJsonBtn" title="Gộp thêm sách & quà mới từ file .json mà không xoá tủ hiện tại">Gộp thêm (.json)</button>
          <button class="btn btn-sm" id="recoverShadowBtn">Khôi phục bản chữ</button>
        </div>

        <div class="divider"></div>
        <div class="panel-title">Thử nhanh & Dọn dẹp</div>
        <div style="display:flex; flex-wrap:wrap; gap:8px;">
          <button class="btn btn-sm" id="loadSampleBtn">Nạp 3 bộ mẫu test</button>
          ${undoStack.length ? `<button class="btn btn-sm" id="settingsUndoBtn">Hoàn tác gần nhất (${undoStack.length})</button>` : ""}
          <button class="btn btn-sm btn-danger" id="wipeAllBtn">Xoá toàn bộ dữ liệu</button>
        </div>
      </div>
    </div>`;

  openModal("Cài đặt & Sao lưu", html, (body) => {
    const stabSw = body.querySelector("#settingsTabSwitch");
    if (stabSw) {
      stabSw.addEventListener("click", (e) => {
        const btn = (e.target && e.target.closest ? e.target.closest("button[data-stab]") : null);
        if (!btn) return;
        _settingsActiveTab = btn.dataset.stab;
        stabSw.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b === btn));
        body.querySelectorAll("[data-spane]").forEach((p) => {
          p.style.display = p.dataset.spane === _settingsActiveTab ? "grid" : "none";
        });
        SFX.filter();
      });
    }

    const shelfTitleSw = body.querySelector("#shelfTitleSwitch");
    if (shelfTitleSw) {
      shelfTitleSw.addEventListener("click", (e) => {
        const btn = (e.target && e.target.closest ? e.target.closest("button[data-stitle]") : null);
        if (!btn) return;
        state.shelfShowTitleOnCover = btn.dataset.stitle === "on";
        saveState();
        shelfTitleSw.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b === btn));
        if (state.bookView === "shelf") renderBooks({ skipAnim: true, preserveScroll: true });
        SFX.filter();
        showToast(state.shelfShowTitleOnCover ? "Đã bật chữ dọc trên gáy có ảnh bìa." : "Đã ẩn chữ dọc trên gáy có ảnh bìa.");
      });
    }
    const themePickerLabel = body.querySelector("#themePickerLabel");
    const themePickerRow = body.querySelector("#themePickerRow");
    const refreshSettingsThemePicker = () => {
      if (themePickerLabel && typeof getThemeGroupLabel === "function") {
        themePickerLabel.textContent = getThemeGroupLabel();
      }
      if (!themePickerRow) return;
      const list = typeof getThemeListForSurface === "function" ? getThemeListForSurface() : THEME_LIST;
      const curT = typeof getThemeInfo === "function" ? getThemeInfo().id : state.theme;
      const cols = list.length === 4 ? 2 : 3;
      themePickerRow.style.gridTemplateColumns = `repeat(${cols}, minmax(0, 1fr))`;
      themePickerRow.innerHTML = list
        .map(
          (t) => `
            <button type="button" class="cat-color-btn ${curT === t.id ? "active" : ""}" data-themeid="${t.id}">
              <span class="cat-swatch-dot" style="background:${t.dot || t.bg}; border-color:${t.ink};"></span>
              <span>${esc(t.label)}</span>
            </button>`
        )
        .join("");
    };

    if (themePickerRow) {
      themePickerRow.addEventListener("click", (e) => {
        const btn = (e.target && e.target.closest ? e.target.closest("button[data-themeid]") : null);
        if (!btn) return;
        const info = getThemeInfo(btn.dataset.themeid);
        state.theme = info.id;
        SFX.lamp(info.dark);
        triggerThemeWash(btn, info.dark);
        applyTheme();
        saveState();
        themePickerRow.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b === btn));
        showToast(typeof getThemeToastText === "function" ? getThemeToastText(info.id) : `Đã đổi bảng màu: ${info.label}`);
      });
    }

    const surfaceSw = body.querySelector("#surfaceSwitch");
    if (surfaceSw) {
      surfaceSw.addEventListener("click", (e) => {
        const btn = (e.target && e.target.closest ? e.target.closest("button[data-surf]") : null);
        if (!btn) return;
        const nextSurf = getUiSurfaceId(btn.dataset.surf);
        state.uiSurface = nextSurf;
        state.uiSurfaceExplicit = true;
        applyTheme();
        saveState();
        surfaceSw.querySelectorAll("button[data-surf]").forEach((b) => b.classList.toggle("active", b === btn));
        refreshSettingsThemePicker();
        SFX.filter();
        const label = SURFACE_LIST.find((x) => x.id === nextSurf)?.label || nextSurf;
        showToast(`Chủ đề: ${label}`);
      });
    }

    const fxSwitch = body.querySelector("#fxLevelSwitch");
    if (fxSwitch) {
      fxSwitch.addEventListener("click", (e) => {
        const btn = (e.target && e.target.closest ? e.target.closest("button[data-fxval]") : null);
        if (!btn) return;
        state.fxLevel = btn.dataset.fxval;
        applyFxLevel();
        saveState();
        fxSwitch.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b === btn));
        SFX.filter();
        if (state.fxLevel === "rich") spawnCelebrationFromEl(btn, 12);
        showToast(state.fxLevel === "rich" ? "Đã bật hiệu ứng phong phú." : "Đã chuyển sang chế độ gọn nhẹ.");
      });
    }

    const sndSwitch = body.querySelector("#soundSwitch");
    if (sndSwitch) {
      sndSwitch.addEventListener("click", (e) => {
        const btn = (e.target && e.target.closest ? e.target.closest("button[data-sndval]") : null);
        if (!btn) return;
        state.soundEnabled = btn.dataset.sndval === "on";
        if (!state.soundEnabled && typeof stopAmbientSoundscape === "function") {
          state.ambientMode = "off";
          stopAmbientSoundscape();
          syncAmbientButtonUI();
          body.querySelectorAll("#settingsAmbientGrid button[data-amb]").forEach((b) =>
            b.classList.toggle("active", b.dataset.amb === "off")
          );
        }
        if (typeof syncAudioMixerGains === "function") syncAudioMixerGains();
        saveState();
        sndSwitch.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b === btn));
        if (state.soundEnabled) SFX.pop();
        showToast(state.soundEnabled ? "Đã bật âm thanh ứng dụng." : "Đã tắt âm thanh.");
      });
    }

    const ambGrid = body.querySelector("#settingsAmbientGrid");
    const syncSettingsAmbActive = () => {
      if (!ambGrid) return;
      ambGrid.querySelectorAll("button[data-amb]").forEach((b) =>
        b.classList.toggle("active", b.dataset.amb === (state.ambientMode || "off"))
      );
      if (sndSwitch) {
        sndSwitch.querySelectorAll("button").forEach((b) =>
          b.classList.toggle("active", b.dataset.sndval === (state.soundEnabled ? "on" : "off"))
        );
      }
    };
    if (ambGrid && typeof setAmbientSoundscape === "function") {
      ambGrid.addEventListener("click", (e) => {
        const btn = e.target && e.target.closest ? e.target.closest("button[data-amb]") : null;
        if (!btn) return;
        const targetMode = btn.dataset.amb;
        if (targetMode === "custom" && !state.customAudioName && !state.customAudioUrl) {
          body.querySelector("#customAudioFileIn")?.click();
          return;
        }
        const info = setAmbientSoundscape(targetMode);
        syncSettingsAmbActive();
        showToast(info.id === "off" ? "Đã tắt nhạc nền không gian." : `Không gian đọc sách: ${info.fullLabel}`);
      });
    }

    const customAudioFileIn = body.querySelector("#customAudioFileIn");
    const customAudioStatusLbl = body.querySelector("#customAudioStatusLbl");
    body.querySelector("#pickCustomAudioBtn")?.addEventListener("click", () => {
      customAudioFileIn?.click();
    });
    if (customAudioFileIn) {
      customAudioFileIn.addEventListener("change", async () => {
        const f = customAudioFileIn.files && customAudioFileIn.files[0];
        customAudioFileIn.value = "";
        if (!f || typeof saveCustomAmbientFile !== "function") return;
        const ok = await saveCustomAmbientFile(f);
        if (ok) {
          if (customAudioStatusLbl) customAudioStatusLbl.textContent = `File đã lưu: ${f.name}`;
          syncSettingsAmbActive();
          showToast(`Đã lưu & phát nhạc nền: ${f.name}`);
        }
      });
    }
    body.querySelector("#linkCustomAudioBtn")?.addEventListener("click", async () => {
      if (typeof saveCustomAmbientUrl !== "function") return;
      const cur = state.customAudioUrl || "";
      const url = await appPrompt("Dán đường link trực tiếp file nhạc (.mp3, .m4a, .ogg hoặc radio stream):", cur, {
        title: "Nhạc nền từ Link Audio",
        placeholder: "https://.../lofi-chill.mp3",
      });
      if (url === null) return;
      const clean = sanitizeHttpUrl(url);
      if (!clean) {
        SFX.error();
        showToast("Link không hợp lệ — cần bắt đầu bằng https://");
        return;
      }
      await saveCustomAmbientUrl(clean);
      if (customAudioStatusLbl) customAudioStatusLbl.textContent = `Link: ${clean}`;
      syncSettingsAmbActive();
      showToast("Đã lưu & phát nhạc nền từ Link!");
    });
    body.querySelector("#clearCustomAudioBtn")?.addEventListener("click", async () => {
      if (typeof clearCustomAmbientAudio === "function") await clearCustomAmbientAudio();
      openSettingsModal();
      showToast("Đã xoá nhạc nền tự chọn.");
    });

    const bindVolSlider = (inSel, lblSel, stateKey) => {
      const inp = body.querySelector(inSel);
      const lbl = body.querySelector(lblSel);
      if (!inp) return;
      inp.addEventListener("input", () => {
        const pct = Math.max(0, Number(inp.value) || 0);
        state[stateKey] = Math.round(pct) / 100;
        if (lbl) lbl.textContent = `${Math.round(pct)}%`;
        if (typeof syncAudioMixerGains === "function") syncAudioMixerGains();
        if (typeof SFX.sliderTick === "function") SFX.sliderTick();
      });
      inp.addEventListener("change", () => saveState());
    };
    bindVolSlider("#volMasterIn", "#volMasterLbl", "masterVolume");
    bindVolSlider("#volAmbientIn", "#volAmbientLbl", "ambientVolume");
    bindVolSlider("#volSfxIn", "#volSfxLbl", "sfxVolume");
    bindVolSlider("#volCatIn", "#volCatLbl", "catVolume");

    const audioPackSel = body.querySelector("#audioPackSel");
    if (audioPackSel) {
      audioPackSel.addEventListener("change", () => {
        state.audioTheme = audioPackSel.value || "auto";
        saveState();
        SFX.openBook();
        const found = (typeof AUDIO_PACK_LIST !== "undefined" ? AUDIO_PACK_LIST : []).find((x) => x.id === state.audioTheme);
        showToast(`Gói âm thanh: ${found ? found.label : state.audioTheme}`);
      });
    }

    const hapticsSeg = body.querySelector("#hapticsSeg");
    if (hapticsSeg) {
      hapticsSeg.addEventListener("click", (e) => {
        const btn = (e.target && e.target.closest ? e.target.closest("button[data-hap]") : null);
        if (!btn) return;
        state.hapticsEnabled = btn.dataset.hap === "on";
        saveState();
        hapticsSeg.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b === btn));
        SFX.filter();
        showToast(state.hapticsEnabled ? "Đã bật phản hồi rung nhẹ." : "Đã tắt phản hồi rung.");
      });
    }

    const catEnSw = body.querySelector("#catEnableSwitch");
    if (catEnSw) {
      catEnSw.addEventListener("click", (e) => {
        const btn = (e.target && e.target.closest ? e.target.closest("button[data-caten]") : null);
        if (!btn) return;
        const mode = btn.dataset.caten;
        if (mode === "off") {
          state.catEnabled = false;
        } else if (mode === "awake") {
          state.catEnabled = true;
          state.catNoSleep = true;
          if (typeof nori !== "undefined" && nori.state === "sleep") {
            nori.state = "idle";
            nori.idleTimer = 0;
            nori.exprCooldown = 1.2;
          }
        } else {
          state.catEnabled = true;
          state.catNoSleep = false;
        }
        saveState();
        applyCatVisibility();
        catEnSw.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b === btn));
        if (state.catEnabled) SFX.catWake();
        showToast(
          mode === "awake"
            ? "Đã bật Không ngủ — Nori thức xuyên đêm cùng bạn!"
            : mode === "on"
            ? "Nori đã lên sân (ngủ sau 23h)!"
            : "Đã tạm ẩn Nori."
        );
      });
    }
    const catColorRow = body.querySelector("#catColorRow");
    if (catColorRow) {
      catColorRow.addEventListener("click", (e) => {
        const btn = (e.target && e.target.closest ? e.target.closest("button[data-catcolor]") : null);
        if (!btn) return;
        const colId = btn.dataset.catcolor;
        state.catCoat = colId;
        state.catEnabled = true;
        saveState();
        applyCatVisibility();
        catColorRow.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b === btn));
        if (catEnSw) {
          const activeEnKey = state.catNoSleep ? "awake" : "on";
          catEnSw.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b.dataset.caten === activeEnKey));
        }
        triggerNoriExpression("love", 1.5);
        SFX.catMeow("happy");
        const info = CAT_COLORS[colId];
        showToast(`Đã đổi màu Nori: ${info ? info.label : colId}!`);
      });
    }
    const catSndSeg = body.querySelector("#catSoundSeg");
    if (catSndSeg) {
      catSndSeg.addEventListener("click", (e) => {
        const btn = (e.target && e.target.closest ? e.target.closest("button[data-catsnd]") : null);
        if (!btn) return;
        state.catSoundEnabled = btn.dataset.catsnd === "on";
        saveState();
        catSndSeg.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b === btn));
        if (state.catSoundEnabled) {
          if (!isSoundOn()) showToast("Đang tắt âm thanh chung — bật lại ở trên để nghe tiếng Nori nhé.");
          else {
            SFX.catMeow("happy");
            showToast("Đã bật tiếng kêu của dàn Nori!");
          }
        } else {
          showToast("Đã tắt riêng tiếng Nori.");
        }
      });
    }
    const testCatSndBtn = body.querySelector("#testCatSoundBtn");
    if (testCatSndBtn) {
      testCatSndBtn.addEventListener("click", () => {
        if (!isSoundOn() || state.catSoundEnabled === false) {
          showToast("Hãy bật âm thanh & tiếng Nori trước để nghe thử nhé.");
          return;
        }
        SFX.catMeow("happy");
        setTimeout(() => SFX.catPurr(0.45), 340);
      });
    }

    const setCustomCatIn = body.querySelector("#setCustomCatIn");
    const setAddCustomCatBtn = body.querySelector("#setAddCustomCatBtn");
    const setResetCatsBtn = body.querySelector("#setResetCatsBtn");
    const setCustomCatList = body.querySelector("#setCustomCatList");

    const renderSettingsCustomCats = () => {
      if (!setCustomCatList) return;
      const cats = getBookCategories();
      setCustomCatList.innerHTML = cats
        .map((c, idx) => {
          const used = countBookCategoryUsage(c);
          return `<div class="cat-mgr-row">
            <span class="cat-mgr-name">${esc(c)} <span class="mono small-muted" style="font-weight:400;">(${used})</span></span>
            <div class="cat-mgr-actions">
              <button type="button" class="cat-mgr-btn" data-cat-move="${idx}:-1" ${idx === 0 ? "disabled" : ""} title="Đẩy sang trái">‹</button>
              <button type="button" class="cat-mgr-btn" data-cat-move="${idx}:1" ${idx === cats.length - 1 ? "disabled" : ""} title="Đẩy sang phải">›</button>
              <button type="button" class="cat-mgr-btn" data-cat-rename="${esc(c)}" title="Đổi tên ngăn">✎</button>
              <button type="button" class="cat-mgr-btn is-del" data-cat-del="${esc(c)}" ${cats.length <= 1 ? "disabled" : ""} title="Xoá ngăn">×</button>
            </div>
          </div>`;
        })
        .join("");

      setCustomCatList.querySelectorAll("[data-cat-move]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const [iStr, dStr] = btn.dataset.catMove.split(":");
          if (moveBookCategory(Number(iStr), Number(dStr))) {
            saveState();
            renderBooks();
            renderSpending();
            renderSettingsCustomCats();
            SFX.filter();
          }
        });
      });

      setCustomCatList.querySelectorAll("[data-cat-rename]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const oldName = btn.dataset.catRename;
          const nextName = await appPrompt(`Đổi tên ngăn "${oldName}" thành:`, oldName, { title: "Đổi tên ngăn kệ" });
          if (nextName === null) return;
          const clean = nextName.trim().replace(/\s+/g, " ");
          if (!clean || clean === oldName) return;
          pushUndo(`đổi tên ngăn "${oldName}" → "${clean}"`);
          const res = renameBookCategory(oldName, clean);
          if (!res.ok) {
            SFX.error();
            showToast(res.reason || "Không đổi tên được.");
            return;
          }
          saveState();
          renderAll();
          renderSettingsCustomCats();
          SFX.pop();
          showToast(
            res.merged
              ? `Đã gộp ngăn "${oldName}" vào "${res.targetName}".`
              : `Đã đổi tên thành "${res.targetName}".`,
            { undoable: true }
          );
        });
      });

      setCustomCatList.querySelectorAll("[data-cat-del]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const name = btn.dataset.catDel;
          const catsNow = getBookCategories();
          if (catsNow.length <= 1) return;
          const used = countBookCategoryUsage(name);
          const fallback = catsNow.find((c) => normVN(c) !== normVN(name)) || catsNow[0];
          if (used > 0 && !(await appConfirm(`Ngăn "${name}" đang có ${used} đầu sách. Xoá sẽ chuyển sang ngăn "${fallback}". Tiếp tục?`, { danger: true }))) {
            return;
          }
          pushUndo(`xoá ngăn "${name}"`);
          const res = removeBookCategory(name);
          if (!res.ok) return;
          saveState();
          renderAll();
          renderSettingsCustomCats();
          SFX.del();
          showToast(
            res.reassigned > 0
              ? `Đã xoá ngăn "${name}" và chuyển ${res.reassigned} đầu sách sang "${res.fallback}".`
              : `Đã xoá ngăn "${name}".`,
            { undoable: true }
          );
        });
      });
    };

    const commitSettingsCustomCat = () => {
      const raw = (setCustomCatIn?.value || "").trim().replace(/\s+/g, " ");
      const k = normVN(raw);
      if (!raw || !k || k === normVN("Tất cả") || k === "all") {
        SFX.error();
        showToast("Hãy nhập tên ngăn kệ hợp lệ trước nhé.");
        return;
      }
      if (getBookCategories().some((c) => normVN(c) === k)) {
        SFX.error();
        showToast(`Ngăn "${raw}" đã có sẵn rồi.`);
        return;
      }
      pushUndo(`thêm ngăn "${raw}"`);
      const saved = registerCustomBookCategory(raw);
      setCustomCatIn.value = "";
      saveState();
      renderAll();
      renderSettingsCustomCats();
      SFX.pop();
      showToast(`Đã thêm ngăn "${saved}" lên thanh đầu trang!`, { undoable: true });
    };

    if (setAddCustomCatBtn) setAddCustomCatBtn.addEventListener("click", commitSettingsCustomCat);
    if (setCustomCatIn) {
      setCustomCatIn.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          commitSettingsCustomCat();
        }
      });
    }
    if (setResetCatsBtn) {
      setResetCatsBtn.addEventListener("click", async () => {
        if (!(await appConfirm('Khôi phục 3 ngăn mặc định ("Truyện", "Văn học", "Kiến thức")? Các bộ đang có vẫn được giữ nguyên.', { title: "Đặt lại ngăn kệ", danger: false }))) return;
        pushUndo("đặt lại ngăn kệ mặc định");
        const extraUsed = new Set();
        (state.series || []).forEach((s) => {
          const c = String(s?.category || "").trim();
          if (c && !DEFAULT_BOOK_CATEGORIES.some((d) => normVN(d) === normVN(c))) extraUsed.add(c);
        });
        state.bookCategories = [...DEFAULT_BOOK_CATEGORIES, ...extraUsed];
        filters.bookGroup = "all";
        saveState();
        renderAll();
        renderSettingsCustomCats();
        SFX.pop();
        showToast("Đã khôi phục ngăn mặc định.", { undoable: true });
      });
    }
    renderSettingsCustomCats();

    const setCustomPubIn = body.querySelector("#setCustomPubIn");
    const setAddCustomPubBtn = body.querySelector("#setAddCustomPubBtn");
    const setResetPubsBtn = body.querySelector("#setResetPubsBtn");
    const setCustomPubList = body.querySelector("#setCustomPubList");
    const renderSettingsCustomPubs = () => {
      if (!setCustomPubList) return;
      const allManagedPubs = getAllPublishers().filter((p) => normVN(p) !== normVN("Khác"));
      if (!allManagedPubs.length) {
        setCustomPubList.innerHTML = `<span class="small-muted">Chỉ còn mục "Khác". Bấm "+ Thêm NXB" hoặc "↺ Mặc định" để khôi phục.</span>`;
        return;
      }
      setCustomPubList.innerHTML = allManagedPubs
        .map((p) => {
          const used = countCustomPublisherUsage(p);
          return `<span class="tag tag-mgr-chip">
            <span>${esc(p)}${used > 0 ? ` <span class="mono" style="opacity:0.7;">(${used})</span>` : ""}</span>
            <span class="tag-mgr-acts">
              <button type="button" class="tag-mgr-btn" data-edit-cpub="${esc(p)}" title="Sửa tên NXB">✎</button>
              <button type="button" class="tag-mgr-btn is-del" data-del-cpub="${esc(p)}" title="Xoá NXB này">×</button>
            </span>
          </span>`;
        })
        .join("");
      setCustomPubList.querySelectorAll("[data-edit-cpub]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const oldName = btn.dataset.editCpub;
          const nextName = await appPrompt(`Đổi tên NXB "${oldName}" thành:`, oldName, { title: "Sửa tên Nhà xuất bản" });
          if (nextName === null) return;
          const clean = nextName.trim().replace(/\s+/g, " ");
          if (!clean || clean === oldName) return;
          pushUndo(`đổi tên NXB "${oldName}" → "${clean}"`);
          const res = renameCustomPublisher(oldName, clean);
          if (!res.ok) {
            SFX.error();
            if (res.reason) showToast(res.reason);
            return;
          }
          saveState();
          renderAll();
          renderSettingsCustomPubs();
          SFX.pop();
          showToast(
            res.merged
              ? `Đã gộp NXB "${oldName}" vào "${res.targetName}"${res.updated ? ` (${res.updated} mục)` : ""}.`
              : `Đã đổi tên NXB thành "${res.targetName}"${res.updated ? ` (cập nhật ${res.updated} mục)` : ""}.`,
            { undoable: true }
          );
        });
      });
      setCustomPubList.querySelectorAll("[data-del-cpub]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const name = btn.dataset.delCpub;
          const used = countCustomPublisherUsage(name);
          if (used > 0 && !(await appConfirm(`NXB "${name}" đang gắn trên ${used} mục. Xoá sẽ chuyển các mục đó về "Khác". Tiếp tục?`, { danger: true }))) {
            return;
          }
          pushUndo(`xoá NXB "${name}"`);
          removeCustomPublisher(name, true);
          saveState();
          renderAll();
          renderSettingsCustomPubs();
          SFX.del();
          showToast(used > 0 ? `Đã xoá NXB "${name}" và chuyển ${used} mục về "Khác".` : `Đã xoá NXB "${name}".`, { undoable: true });
        });
      });
    };
    if (setResetPubsBtn) {
      setResetPubsBtn.addEventListener("click", async () => {
        if (!(await appConfirm("Khôi phục lại các NXB mặc định đã xoá? (Các NXB tự thêm vẫn giữ nguyên)", { title: "Khôi phục NXB", danger: false }))) return;
        pushUndo("khôi phục NXB mặc định");
        state.hiddenDefaultPublishers = [];
        saveState();
        renderAll();
        renderSettingsCustomPubs();
        SFX.pop();
        showToast("Đã khôi phục các NXB mặc định.", { undoable: true });
      });
    }

    const setCustomDistIn = body.querySelector("#setCustomDistIn");
    const setAddCustomDistBtn = body.querySelector("#setAddCustomDistBtn");
    const setCustomDistList = body.querySelector("#setCustomDistList");
    const renderSettingsCustomDists = () => {
      if (!setCustomDistList) return;
      const customList = getCustomDistributors();
      if (!customList.length) {
        setCustomDistList.innerHTML = `<span class="small-muted">Chưa có nhà phát hành nào — thêm ở trên để hiện trong mục chọn NPH.</span>`;
        return;
      }
      setCustomDistList.innerHTML = customList
        .map((d) => {
          const used = countCustomDistributorUsage(d);
          return `<span class="tag tag-mgr-chip">
            <span>${esc(d)}${used > 0 ? ` <span class="mono" style="opacity:0.7;">(${used})</span>` : ""}</span>
            <span class="tag-mgr-acts">
              <button type="button" class="tag-mgr-btn" data-edit-cdist="${esc(d)}" title="Sửa tên NPH">✎</button>
              <button type="button" class="tag-mgr-btn is-del" data-del-cdist="${esc(d)}" title="Xoá nhà phát hành này">×</button>
            </span>
          </span>`;
        })
        .join("");
      setCustomDistList.querySelectorAll("[data-edit-cdist]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const oldName = btn.dataset.editCdist;
          const nextName = await appPrompt(`Đổi tên nhà phát hành "${oldName}" thành:`, oldName, { title: "Sửa tên Nhà phát hành" });
          if (nextName === null) return;
          const clean = nextName.trim().replace(/\s+/g, " ");
          if (!clean || clean === oldName) return;
          pushUndo(`đổi tên NPH "${oldName}" → "${clean}"`);
          const res = renameCustomDistributor(oldName, clean);
          if (!res.ok) {
            SFX.error();
            if (res.reason) showToast(res.reason);
            return;
          }
          saveState();
          renderBooks();
          renderSettingsCustomDists();
          SFX.pop();
          showToast(
            res.merged
              ? `Đã gộp NPH "${oldName}" vào "${res.targetName}"${res.updated ? ` (${res.updated} bộ)` : ""}.`
              : `Đã đổi tên NPH thành "${res.targetName}"${res.updated ? ` (cập nhật ${res.updated} bộ)` : ""}.`,
            { undoable: true }
          );
        });
      });
      setCustomDistList.querySelectorAll("[data-del-cdist]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const name = btn.dataset.delCdist;
          const used = countCustomDistributorUsage(name);
          if (used > 0 && !(await appConfirm(`Nhà phát hành "${name}" đang gắn trên ${used} đầu sách. Xoá sẽ bỏ nhãn NPH ở các bộ đó. Tiếp tục?`, { danger: true }))) {
            return;
          }
          pushUndo(`xoá NPH "${name}"`);
          removeCustomDistributor(name, true);
          saveState();
          renderBooks();
          renderSettingsCustomDists();
          SFX.del();
          showToast(`Đã xoá nhà phát hành "${name}".`, { undoable: true });
        });
      });
    };
    const commitSettingsCustomDist = () => {
      const raw = (setCustomDistIn?.value || "").trim().replace(/\s+/g, " ");
      if (!raw) {
        SFX.error();
        showToast("Hãy nhập tên nhà phát hành trước nhé.");
        return;
      }
      const saved = registerCustomDistributor(raw);
      setCustomDistIn.value = "";
      saveState();
      renderSettingsCustomDists();
      SFX.pop();
      showToast(`Đã thêm nhà phát hành "${saved}"!`);
    };
    if (setAddCustomDistBtn) setAddCustomDistBtn.addEventListener("click", commitSettingsCustomDist);
    if (setCustomDistIn) {
      setCustomDistIn.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          commitSettingsCustomDist();
        }
      });
    }
    renderSettingsCustomDists();
    const commitSettingsCustomPub = () => {
      const raw = (setCustomPubIn?.value || "").trim().replace(/\s+/g, " ");
      if (!raw) {
        SFX.error();
        showToast("Hãy nhập tên NXB trước nhé.");
        return;
      }
      const saved = registerCustomPublisher(raw);
      setCustomPubIn.value = "";
      saveState();
      renderAll();
      renderSettingsCustomPubs();
      SFX.pop();
      showToast(`Đã thêm NXB "${saved}" — chọn được ở mọi mục!`);
    };
    if (setAddCustomPubBtn) setAddCustomPubBtn.addEventListener("click", commitSettingsCustomPub);
    if (setCustomPubIn) {
      setCustomPubIn.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          commitSettingsCustomPub();
        }
      });
    }
    renderSettingsCustomPubs();

    const refreshStorageHealthBox = async () => {
      const healthEl = body.querySelector("#storageHealthBox");
      if (!healthEl || !healthEl.isConnected) return;
      const imgCount = collectReferencedImgKeys(state).size;
      const [bytes, sh] = await Promise.all([
        estimateStateBytesAsync(state),
        typeof getStorageHealthDetails === "function" ? getStorageHealthDetails() : Promise.resolve({ persisted: null, usage: 0, quota: 0, isIosRegularTab: false }),
      ]);
      if (!healthEl.isConnected) return;
      const mb = (bytes / (1024 * 1024)).toFixed(2);
      const persistTxt = sh.persisted === true ? "Persistent: Đã bật" : sh.persisted === false ? "Persistent: Chưa bật" : "Persistent: --";
      const quotaTxt = sh.quota > 0 ? ` · Hạn mức ${(sh.usage / (1024 * 1024)).toFixed(1)}/${(sh.quota / (1024 * 1024)).toFixed(0)} MB` : "";
      healthEl.textContent = `Kho lưu: ${storageEngine} · ${mb} MB (${imgCount} ảnh · RAM ${imgBlobUrlCache.size} + ${imgThumbBlobUrlCache.size} thumb) · ${persistTxt}${quotaTxt}${_shadowWriteFailed ? " · ⚠ Bản chữ dự phòng đầy" : ""}`;
      const itpWarn = body.querySelector("#iosItpWarnBox");
      if (itpWarn) itpWarn.style.display = sh.isIosRegularTab ? "block" : "none";
    };
    refreshStorageHealthBox();
    const setUndoBtn = body.querySelector("#settingsUndoBtn");
    if (setUndoBtn) {
      setUndoBtn.addEventListener("click", () => performUndo());
    }

    const lastBkEl = body.querySelector("#lastBackupMeta");
    if (lastBkEl) {
      lastBkEl.textContent = state.lastBackupAt
        ? `Lần sao lưu gần nhất: ${state.lastBackupAt}`
        : "Chưa xuất file sao lưu lần nào.";
    }

    body.querySelector("#exportJsonBtn").addEventListener("click", async (ev) => {
      const expBtn = ev.currentTarget;
      expBtn.disabled = true;
      const oldLabel = expBtn.textContent;
      expBtn.textContent = "Đang đóng gói...";
      try {
      compactImagesInState(state);
      const fileName = `tusach-backup-${todayISO()}.json`;
      const parts = [];
      const metaSnap = { ...state, images: {} };
      parts.push(JSON.stringify({ __tusach_ndjson: 1, meta: { ...metaSnap, cloudUrl: "", cloudAnonKey: "" } }) + "\n");
      const refKeys = [...collectReferencedImgKeys(state)];
      const memPool = state.images || {};
      const needIdb = [];
      for (let i = 0; i < refKeys.length; i++) {
        const k = refKeys[i];
        if (memPool[k]) {
          parts.push(JSON.stringify({ __img: k, d: memPool[k] }) + "\n");
        } else {
          needIdb.push(k);
        }
      }
      for (let i = 0; i < needIdb.length; i += 20) {
        const batch = needIdb.slice(i, i + 20);
        if (expBtn.isConnected) expBtn.textContent = `Đóng gói ${Math.min(refKeys.length, i + batch.length)}/${refKeys.length}...`;
        const fetched = await idbGetImagesBatch(batch);
        for (let j = 0; j < batch.length; j++) {
          const k = batch[j];
          if (fetched[k]) parts.push(JSON.stringify({ __img: k, d: fetched[k] }) + "\n");
        }
      }
      const blob = new Blob(parts, { type: "application/json" });

      state.lastBackupAt = new Date().toLocaleString("vi-VN", { hour12: false });
      state.lastBackupTs = Date.now();
      saveState();
      if (typeof updateSettingsBackupDot === "function") updateSettingsBackupDot();
      if (lastBkEl) lastBkEl.textContent = `Lần sao lưu gần nhất: ${state.lastBackupAt}`;

      // Ưu tiên bảng Chia sẻ gốc trên iPhone để lưu thẳng vào iCloud Drive / Tệp
      try {
        const file = new File([blob], fileName, { type: "application/json" });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({ title: "Sao lưu Tủ Sách", files: [file] });
          showToast("Đã mở bảng chia sẻ lưu file.");
          return;
        }
      } catch (err) {
        if (err && err.name === "AbortError") return;
      }

      // Fallback tải file chuẩn (trì hoãn revokeObjectURL 15s để Safari iOS không cắt mất file)
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 15000);
      showToast("Đã xuất file sao lưu .json.");
      } catch (err) {
        SFX.error();
        showToast("Lỗi xuất sao lưu: " + (err?.message || "Thử lại sau."));
      } finally {
        if (expBtn.isConnected) {
          expBtn.disabled = false;
          expBtn.textContent = oldLabel;
        }
      }
    });

    body.querySelector("#exportLightJsonBtn")?.addEventListener("click", async () => {
      try {
        const fileName = `tusach-meta-${todayISO()}.json`;
        const metaOnly = {
          ...state,
          images: {},
          cloudUrl: "",
          cloudAnonKey: "",
          __tusach_meta_only: 1,
        };
        const blob = new Blob([JSON.stringify(metaOnly, null, 2)], { type: "application/json" });
        state.lastBackupAt = new Date().toLocaleString("vi-VN", { hour12: false });
        state.lastBackupTs = Date.now();
        saveState();
        if (typeof updateSettingsBackupDot === "function") updateSettingsBackupDot();
        if (lastBkEl) lastBkEl.textContent = `Lần sao lưu gần nhất: ${state.lastBackupAt}`;
        try {
          const file = new File([blob], fileName, { type: "application/json" });
          if (navigator.canShare && navigator.canShare({ files: [file] })) {
            await navigator.share({ title: "Backup nhẹ Tủ Sách", files: [file] });
            SFX.success();
            showToast("Đã mở bảng chia sẻ lưu file Backup nhẹ.");
            return;
          }
        } catch (err) {
          if (err && err.name === "AbortError") return;
        }
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 15000);
        SFX.success();
        showToast("Đã xuất Backup nhanh (.json chỉ chữ, siêu nhẹ)!");
      } catch (err) {
        SFX.error();
        showToast("Lỗi xuất Backup nhanh: " + (err?.message || "Thử lại sau."));
      }
    });

    body.querySelector("#recoverShadowBtn").addEventListener("click", async () => {
      const sh = readTextOnlyShadow();
      if (!sh || !Array.isArray(sh.series) || !sh.series.length) {
        showToast("Chưa có bản dự phòng khẩn cấp nào trên máy.");
        return;
      }
      const shCount = sh.series.length;
      const shVols = sh.series.reduce((acc, x) => acc + getAllSeriesVolumes(x).length, 0);
      if (!(await appConfirm(`Tìm thấy bản dự phòng chữ (${shCount} bộ · ${shVols} tập, không gồm ảnh). Khôi phục bản này?`, { title: "Khôi phục bản chữ", danger: true }))) {
        return;
      }
      pushUndo("khôi phục bản dự phòng chữ khẩn cấp");
      invalidateImgBlobCache();
      savedIdbImgKeys.clear();
      state = keepLocalSecrets(migrateStateData(sh));
      saveState();
      applyTheme();
      applyFxLevel();
      applyCatVisibility();
      renderAll();
      closeModal({ silent: true });
      SFX.success();
      showToast("Đã khôi phục bản dự phòng khẩn cấp.", { undoable: true });
    });
    body.querySelector("#optimizeImgsBtn")?.addEventListener("click", async (ev) => {
      const btn = ev.currentTarget;
      const cancelBtn = body.querySelector("#cancelOptimizeBtn");
      const ctrl = { cancelled: false };
      btn.disabled = true;
      if (cancelBtn) {
        cancelBtn.style.display = "";
        cancelBtn.onclick = () => {
          ctrl.cancelled = true;
          cancelBtn.textContent = "Đang dừng...";
        };
      }
      const beforeMB = ((await estimateStateBytesAsync(state)) / (1024 * 1024)).toFixed(1);
      btn.textContent = "Đang tối ưu...";
      try {
        const res = await optimizeAllImagesInState(
          state,
          (cur, tot) => {
            if (btn.isConnected) btn.textContent = `Tối ưu ${cur}/${tot}...`;
          },
          ctrl
        );
        saveState();
        renderAll();
        await refreshStorageHealthBox();
        const afterMB = ((await estimateStateBytesAsync(state)) / (1024 * 1024)).toFixed(1);
        SFX.success();
        showToast(
          (res.cancelled ? "Đã dừng giữa chừng · " : "") +
            `Nén ${res.optimizedCount} ảnh, tạo ${res.thumbsCreated || 0} thumb WebP (${beforeMB} MB → ${afterMB} MB)!`,
          { duration: 4800 }
        );
      } catch (err) {
        SFX.error();
        showToast("Lỗi tối ưu ảnh: " + (err?.message || "Thử lại sau."));
      } finally {
        if (btn.isConnected) {
          btn.disabled = false;
          btn.textContent = "Tối ưu ảnh & Thumb";
        }
        if (cancelBtn && cancelBtn.isConnected) {
          cancelBtn.style.display = "none";
          cancelBtn.textContent = "Hủy nén";
          cancelBtn.onclick = null;
        }
      }
    });
    body.querySelector("#importJsonBtn").addEventListener("click", () => {
      window._importMergeMode = false;
      document.getElementById("importFileInput")?.click();
    });
    body.querySelector("#mergeJsonBtn")?.addEventListener("click", () => {
      window._importMergeMode = true;
      document.getElementById("importFileInput")?.click();
    });
    body.querySelector("#exportCsvBtn")?.addEventListener("click", () => {
      exportLibraryToCsv();
    });
    body.querySelector("#loadSampleBtn").addEventListener("click", async () => {
      if (state.series.length && !(await appConfirm("Thêm 3 bộ mẫu vào tủ hiện tại?", { title: "Nạp bộ mẫu", danger: false }))) return;
      pushUndo("nạp 3 bộ mẫu");
      const d = todayISO();
      state.series.push(
        {
          id: uid(),
          title: "Dungeon Meshi — Mỹ Vị Hầm Ngục",
          publisher: "Kim Đồng",
          distributor: "",
          category: findCanonicalBookCategory("Truyện"),
          status: "Đã full",
          aliases: "Dungeon Meshi, Mỹ Vị Hầm Ngục",
          note: "Bản in có áo bọc",
          cover: "",
          createdAt: d,
          sections: [
            {
              id: uid(),
              name: "Truyện tranh — Bản thường",
              note: "",
              volumes: [1, 2, 3].map((n) => ({
                id: uid(),
                number: n,
                coverPrice: 40000,
                paidPrice: 34000,
                date: d,
                image: "",
                note: "",
              })),
            },
            {
              id: uid(),
              name: "Limited",
              note: "Bản đặc biệt kèm postcard",
              volumes: [
                { id: uid(), number: 4, coverPrice: 75000, paidPrice: 75000, date: d, image: "", note: "Kèm postcard" },
              ],
            },
          ],
        },
        {
          id: uid(),
          title: "JoJo's Bizarre Adventure — Phần 1",
          publisher: "Kim Đồng",
          distributor: "",
          category: findCanonicalBookCategory("Truyện"),
          status: "Đang theo",
          aliases: "JoJo, Phantom Blood",
          note: "Bìa cứng",
          cover: "",
          createdAt: d,
          sections: [
            {
              id: uid(),
              name: "Boxset",
              note: "Hộp cứng 3 tập",
              volumes: [1, 2, 3].map((n) => ({
                id: uid(),
                number: n,
                coverPrice: 120000,
                paidPrice: 102000,
                date: d,
                image: "",
                note: "Boxset tập 1–3",
              })),
            },
          ],
        },
        {
          id: uid(),
          title: "Rừng Na Uy",
          publisher: "Hội Nhà Văn",
          distributor: "Nhã Nam",
          spineLabelMode: "dist",
          category: normalizeBookCategory("Văn học"),
          status: "Đã full",
          aliases: "Norwegian Wood",
          note: "",
          cover: "",
          createdAt: d,
          sections: [
            {
              id: uid(),
              name: "Tái bản",
              note: "Bìa mới",
              volumes: [
                { id: uid(), number: 1, coverPrice: 149000, paidPrice: 118000, date: d, image: "", note: "Kèm bookmark" },
              ],
            },
          ],
        }
      );
      state.giftGroups.push({
        id: uid(),
        title: "Dungeon Meshi — Mỹ Vị Hầm Ngục",
        publisher: "Kim Đồng",
        cover: "",
        note: "Săn tại Fes & kèm bản ĐB",
        createdAt: d,
        gifts: [
          {
            id: uid(),
            name: "Standee Acrylic Marcille",
            quantity: 1,
            price: 95000,
            source: "Săn tại Fes",
            status: "Đã có",
            date: d,
            image: "",
            note: "Mua tại booth Kim Đồng",
          },
          {
            id: uid(),
            name: "Bộ Postcard bản ĐB tập 4",
            quantity: 2,
            price: 0,
            source: "Kèm bản ĐB",
            status: "Đã có",
            date: d,
            image: "",
            note: "Kèm sách",
          },
        ],
      });
      saveState();
      renderAll();
      closeModal({ silent: true });
      SFX.success();
      showToast("Đã nạp 3 bộ mẫu + bộ quà mẫu.", { undoable: true });
    });
    body.querySelector("#wipeAllBtn").addEventListener("click", async () => {
      if (!(await appConfirm("Xoá sạch toàn bộ sách, quà và mục đã ghim?", { title: "Xoá toàn bộ dữ liệu", okText: "Xoá sạch", danger: true }))) return;
      pushUndo("xoá toàn bộ tủ sách");
      invalidateImgBlobCache();
      savedIdbImgKeys.clear();
      state = keepLocalSecrets(structuredClone(DEFAULT_STATE));
      saveState();
      applyTheme();
      applyFxLevel();
      applyCatVisibility();
      renderAll();
      closeModal({ silent: true });
      SFX.del();
      showToast("Đã đặt lại sạch sẽ.", { undoable: true });
    });
  });
}
function recompressDataUrl(dataUrl, maxW = 760, maxH = 1140, quality = 0.85) {
  return new Promise((resolve) => {
    if (!dataUrl || typeof dataUrl !== "string" || !dataUrl.startsWith("data:image/")) {
      return resolve(dataUrl);
    }
    // Bỏ qua nếu ảnh đã gọn (< ~220 KB base64)
    if (dataUrl.length < 180000) return resolve(dataUrl);
    const img = new Image();
    img.onerror = () => resolve(dataUrl);
    img.onload = () => {
      let c = null;
      try {
        const ratio = Math.min(maxW / img.width, maxH / img.height, 1);
        const w = Math.max(1, Math.round(img.width * ratio));
        const h = Math.max(1, Math.round(img.height * ratio));
        c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        const ctx = c.getContext("2d");
        if (!ctx) { releaseCanvas(c); return resolve(dataUrl); }
        const keepAlpha = canEncodeWebpCanvas() && /^data:image\/(?:png|webp)/i.test(dataUrl);
        if (!keepAlpha) {
          ctx.fillStyle = "#FFFFFF";
          ctx.fillRect(0, 0, w, h);
        }
        ctx.drawImage(img, 0, 0, w, h);
        const out = encodeCanvasOptimal(c, quality);
        releaseCanvas(c);
        resolve(out.length < dataUrl.length ? out : dataUrl);
      } catch {
        releaseCanvas(c);
        resolve(dataUrl);
      }
    };
    img.src = dataUrl;
  });
}
async function optimizeAllImagesInState(targetState, onProgress = null, cancelCtrl = null) {
  compactImagesInState(targetState);
  const pool = targetState.images || (targetState.images = {});
  const keys = [...collectReferencedImgKeys(targetState)];
  const keyRemap = new Map();
  let optimizedCount = 0;
  let thumbsCreated = 0;
  const isLiveState = targetState === state;
  const topKeys = isLiveState ? collectTopLevelImgKeys(targetState) : new Set();

  for (let i = 0; i < keys.length; i++) {
    if (cancelCtrl && cancelCtrl.cancelled) break;
    const k = keys[i];
    if (typeof onProgress === "function") onProgress(i + 1, keys.length);
    const orig = pool[k] || (isLiveState ? await getImageDataUrlAsync(k) : "");
    let activeKey = k;
    let activeData = orig;
    if (isLiveState && orig) imgByteSizeMap.set(k, orig.length);
    if (orig && orig.length >= 180000) {
      const nextUrl = await recompressDataUrl(orig, 960, 1440, 0.85);
      if (nextUrl.length < orig.length) {
        const newKey = hashStringFast(nextUrl);
        if (isLiveState) {
          imgByteSizeMap.set(newKey, nextUrl.length);
          try {
            await idbSaveImagesOnly([[newKey, nextUrl]]);
            savedIdbImgKeys.add(newKey);
            delete pool[k];
            delete pool[newKey];
          } catch {
            pool[newKey] = nextUrl;
            savedIdbImgKeys.delete(newKey);
          }
          if (newKey !== k) savedIdbImgKeys.delete(k);
          invalidateImgBlobCache(k);
          if (topKeys.has(k)) {
            cacheBlobUrlForKey(newKey, nextUrl);
          }
        } else {
          pool[newKey] = nextUrl;
          if (newKey !== k) delete pool[k];
        }
        if (newKey !== k) keyRemap.set(k, newKey);
        activeKey = newKey;
        activeData = nextUrl;
        optimizedCount++;
      }
    }
    if (isLiveState && activeData && topKeys.has(k) && typeof generateThumbDataUrl === "function") {
      try {
        const hasTh = await idbGet("th2:" + activeKey);
        if (!hasTh) {
          const thData = await generateThumbDataUrl(activeData, 480, 0.88);
          if (thData) {
            await idbSet("th2:" + activeKey, thData);
            setImgThumbBlobCache(activeKey, dataUrlToBlobUrl(thData));
            thumbsCreated++;
          }
        }
      } catch {}
    }
    if ((i + 1) % 8 === 0) {
      await new Promise((r) => setTimeout(r, 40));
    }
  }
  if (keyRemap.size > 0) {
    const remapRef = (ref) => {
      if (typeof ref === "string" && ref.startsWith("img:")) {
        const mapped = keyRemap.get(ref.slice(4));
        if (mapped) return "img:" + mapped;
      }
      return ref;
    };
    (targetState.series || []).forEach((s) => {
      s.cover = remapRef(s.cover);
      (s.sections || []).forEach((sec) => {
        sec.image = remapRef(sec.image);
        (sec.volumes || []).forEach((v) => { v.image = remapRef(v.image); });
      });
    });
    (targetState.giftGroups || []).forEach((g) => {
      g.cover = remapRef(g.cover);
      (g.gifts || []).forEach((it) => { it.image = remapRef(it.image); });
    });
    (targetState.pinned || []).forEach((p) => {
      p.image = remapRef(p.image);
      if (p.volImages && typeof p.volImages === "object") {
        for (const k of Object.keys(p.volImages)) {
          p.volImages[k] = remapRef(p.volImages[k]);
        }
      }
    });
    compactImagesInState(targetState);
  }
  return { total: keys.length, optimizedCount, thumbsCreated, cancelled: Boolean(cancelCtrl && cancelCtrl.cancelled) };
}
// Đọc file sao lưu NDJSON theo từng khúc 4MB và ghi thẳng ảnh từng lô 25 tấm xuống IndexedDB (không ôm hết RAM!)
async function parseNdjsonBackupStream(file, onProgress = null) {
  const CHUNK_SIZE = 4 * 1024 * 1024;
  const totalSize = file.size || 1;
  let offset = 0;
  let carry = "";
  let metaObj = null;
  const fallbackPool = {};
  let pendingBatch = [];
  let savedDirectToIdb = true;
  let imgCount = 0;
  const decoder = new TextDecoder("utf-8");

  const flushBatch = async () => {
    if (!pendingBatch.length) return;
    const batch = pendingBatch;
    pendingBatch = [];
    if (savedDirectToIdb) {
      try {
        await idbSaveImagesOnly(batch);
        batch.forEach(([k, d]) => {
          savedIdbImgKeys.add(k);
          imgByteSizeMap.set(k, d.length);
        });
        return;
      } catch {
        savedDirectToIdb = false;
      }
    }
    batch.forEach(([k, d]) => {
      fallbackPool[k] = d;
      imgByteSizeMap.set(k, d.length);
    });
  };

  const processLine = (rawLine) => {
    const line = rawLine.trim();
    if (!line) return;
    const obj = JSON.parse(line);
    if (obj && obj.__tusach_ndjson && obj.meta) {
      metaObj = obj.meta;
    } else if (obj && obj.__img && typeof obj.d === "string") {
      pendingBatch.push([obj.__img, obj.d]);
      imgCount++;
    }
  };

  while (offset < totalSize) {
    const slice = file.slice(offset, Math.min(totalSize, offset + CHUNK_SIZE));
    const text = decoder.decode(await slice.arrayBuffer(), { stream: true });
    offset += slice.size;
    carry += text;

    let nlIdx;
    while ((nlIdx = carry.indexOf("\n")) !== -1) {
      const line = carry.slice(0, nlIdx);
      carry = carry.slice(nlIdx + 1);
      processLine(line);
      if (pendingBatch.length >= 25) {
        await flushBatch();
        if (typeof onProgress === "function") {
          onProgress(Math.min(99, Math.round((offset / totalSize) * 100)), imgCount);
        }
        await new Promise((r) => setTimeout(r, 0));
      }
    }
    await flushBatch();
    if (typeof onProgress === "function") {
      onProgress(Math.min(99, Math.round((offset / totalSize) * 100)), imgCount);
    }
    await new Promise((r) => setTimeout(r, 0));
  }

  carry += decoder.decode();
  if (carry.trim()) processLine(carry);
  await flushBatch();
  if (!metaObj || !Array.isArray(metaObj.series)) {
    throw new Error("File sao lưu NDJSON thiếu dữ liệu tủ sách.");
  }
  metaObj.images = fallbackPool;
  return { parsed: metaObj, imgCount, savedDirectToIdb };
}
function exportLibraryToCsv() {
  try {
    const csvCell = (val) => {
      const s = String(val ?? "").replace(/"/g, '""');
      return /[",\r\n]/.test(s) ? `"${s}"` : s;
    };
    const rows = [
      ["Loại", "Tên bộ", "Tác giả", "NXB", "NPH", "Danh mục", "Trạng thái bộ", "Đánh giá (Sao)", "Mục / Nhóm", "Tập / Tên món", "Số lượng", "Giá bìa", "Thực chi", "Ngày mua", "Đã đọc", "Mua từ trước", "Kỷ niệm", "Ghi chú"],
    ];
    (state.series || []).forEach((s) => {
      (s.sections || []).forEach((sec) => {
        (sec.volumes || []).forEach((v) => {
          rows.push([
            "Sách",
            s.title || "",
            s.author || "",
            s.publisher || "",
            s.distributor || "",
            s.category || "",
            s.status || "Đang theo",
            s.rating || "",
            sec.name || "",
            v.title ? `Tập ${v.number} - ${v.title}` : `Tập ${v.number}`,
            1,
            Number(v.coverPrice) || 0,
            Number(v.paidPrice) || 0,
            v.date || "",
            v.isRead ? "Đã đọc" : "Chưa đọc",
            v.isLegacy ? "Có" : "",
            v.memoryTag || "",
            v.note || "",
          ]);
        });
      });
    });
    (state.giftGroups || []).forEach((g) => {
      (g.gifts || []).forEach((it) => {
        rows.push([
          "Quà & Đồ",
          g.title || "",
          "",
          g.publisher || "",
          "",
          "Quà & Đồ",
          it.status || "Đã có",
          "",
          it.source || "",
          it.name || "",
          Math.max(1, Number(it.quantity) || 1),
          "",
          Number(it.price) || 0,
          it.date || "",
          "",
          it.isLegacy ? "Có" : "",
          "",
          it.note || "",
        ]);
      });
    });
    const csvText = "\uFEFF" + rows.map((r) => r.map(csvCell).join(",")).join("\r\n");
    const blob = new Blob([csvText], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `tu-sach-bang-ke-${todayISO()}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 12000);
    SFX.success();
    showToast(`Đã xuất bảng Excel (.csv) gồm ${rows.length - 1} dòng!`);
  } catch (err) {
    SFX.error();
    showToast("Lỗi xuất CSV: " + (err?.message || "Thử lại sau."));
  }
}

function mergeImportedStateIntoCurrent(incoming) {
  let addedSeries = 0;
  let addedVols = 0;
  let addedGifts = 0;

  if (incoming.images && typeof incoming.images === "object") {
    state.images = state.images || {};
    for (const k in incoming.images) {
      if (incoming.images[k] && !state.images[k] && !savedIdbImgKeys.has(k)) {
        state.images[k] = incoming.images[k];
      }
    }
  }

  if (!String(state.exLibrisOwner || "").trim() && String(incoming.exLibrisOwner || "").trim()) {
    state.exLibrisOwner = String(incoming.exLibrisOwner).trim().slice(0, 64);
  }
  (incoming.bookCategories || []).forEach((c) => {
    if (c && !state.bookCategories.some((x) => normVN(x) === normVN(c))) {
      state.bookCategories.push(c);
    }
  });
  (incoming.customPublishers || []).forEach((p) => {
    if (p && !state.customPublishers.some((x) => normVN(x) === normVN(p))) {
      state.customPublishers.push(p);
    }
  });
  (incoming.customDistributors || []).forEach((d) => {
    if (d && !state.customDistributors.some((x) => normVN(x) === normVN(d))) {
      state.customDistributors.push(d);
    }
  });

  (incoming.series || []).forEach((incS) => {
    const existS = (state.series || []).find(
      (s) => s.id === incS.id || (normVN(s.title) === normVN(incS.title) && normVN(s.publisher) === normVN(incS.publisher))
    );
    if (!existS) {
      const cloned = structuredClone(incS);
      if ((state.series || []).some((s) => s.id === cloned.id)) cloned.id = uid();
      state.series.push(cloned);
      addedSeries++;
      addedVols += getAllSeriesVolumes(cloned).length;
    } else {
      if (!existS.cover && incS.cover) existS.cover = incS.cover;
      if (!existS.author && incS.author) existS.author = incS.author;
      (incS.sections || []).forEach((incSec) => {
        let existSec = (existS.sections || []).find((sec) => normVN(sec.name) === normVN(incSec.name));
        if (!existSec) {
          const secCopy = structuredClone(incSec);
          secCopy.id = uid();
          existS.sections = existS.sections || [];
          existS.sections.push(secCopy);
          addedVols += (secCopy.volumes || []).length;
        } else {
          existSec.volumes = existSec.volumes || [];
          (incSec.volumes || []).forEach((incV) => {
            const existV = existSec.volumes.find((v) => Number(v.number) === Number(incV.number) && normVN(v.title) === normVN(incV.title));
            if (!existV) {
              existSec.volumes.push({ ...structuredClone(incV), id: uid() });
              addedVols++;
            } else {
              if (!existV.memoryTag && incV.memoryTag) existV.memoryTag = incV.memoryTag;
              if (!existV.note && incV.note) existV.note = incV.note;
              if (!existV.image && incV.image) existV.image = incV.image;
              if (!existV.dateCustom && incV.dateCustom && !incV.isLegacy && incV.date) {
                existV.date = incV.date;
                existV.dateCustom = true;
                existV.isLegacy = false;
              }
            }
          });
        }
      });
    }
  });

  (incoming.giftGroups || []).forEach((incG) => {
    const existG = (state.giftGroups || []).find((g) => g.id === incG.id || normVN(g.title) === normVN(incG.title));
    if (!existG) {
      const gCopy = structuredClone(incG);
      if ((state.giftGroups || []).some((g) => g.id === gCopy.id)) gCopy.id = uid();
      state.giftGroups.push(gCopy);
      addedGifts += (gCopy.gifts || []).length;
    } else {
      existG.gifts = existG.gifts || [];
      (incG.gifts || []).forEach((incIt) => {
        const existIt = existG.gifts.find((it) => normVN(it.name) === normVN(incIt.name));
        if (!existIt) {
          existG.gifts.push({ ...structuredClone(incIt), id: uid() });
          addedGifts++;
        } else {
          if (!existIt.note && incIt.note) existIt.note = incIt.note;
          if (!existIt.image && incIt.image) existIt.image = incIt.image;
          if (!existIt.dateCustom && incIt.dateCustom && !incIt.isLegacy && incIt.date) {
            existIt.date = incIt.date;
            existIt.dateCustom = true;
            existIt.isLegacy = false;
          }
        }
      });
    }
  });

  return { addedSeries, addedVols, addedGifts };
}

document.getElementById("importFileInput")?.addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  e.target.value = "";
  const isMergeMode = Boolean(window._importMergeMode);
  window._importMergeMode = false;
  if (!file) return;
  const sizeMB = file.size / (1024 * 1024);
  const curSeriesCnt = (state.series || []).length;
  const curGiftCnt = (state.giftGroups || []).length;
  if ((curSeriesCnt > 0 || curGiftCnt > 0) && !isMergeMode) {
    const okImp = await appConfirm(
      `Nhập file "${file.name}" (${sizeMB.toFixed(1)} MB) sẽ THAY THẾ toàn bộ dữ liệu hiện tại trên máy (${curSeriesCnt} bộ sách, ${curGiftCnt} bộ quà).\n\n(Mẹo: dùng nút "Gộp thêm (.json)" nếu chỉ muốn cộng thêm sách mới mà không xoá tủ cũ). Tiếp tục ghi đè?`,
      { title: "Xác nhận nhập sao lưu", okText: "Nhập & Ghi đè", danger: true }
    );
    if (!okImp) return;
  }

  try {
    const headText = await file.slice(0, 96).text();
    const isNdjson = headText.trimStart().startsWith('{"__tusach_ndjson":');

    if (isNdjson) {
      showToast(`Đang nạp sao lưu từng dòng (${sizeMB.toFixed(1)} MB)...`, { duration: 15000 });
      const { parsed, imgCount, savedDirectToIdb } = await parseNdjsonBackupStream(file, (pct, cnt) => {
        showToast(`Đang nạp sao lưu ${pct}% (${cnt} ảnh)...`, { duration: 8000 });
      });
      const migrated = keepLocalSecrets(migrateStateData(parsed));
      compactImagesInState(migrated);
      if (isMergeMode) {
        pushUndo("gộp thêm file sao lưu");
        const mRes = mergeImportedStateIntoCurrent(migrated);
        await ensureImgKeysLoaded(collectTopLevelImgKeys(state));
        saveState({ immediate: true });
        renderAll();
        closeModal({ silent: true });
        SFX.success();
        showToast(`Đã gộp thêm ${mRes.addedSeries} bộ mới, ${mRes.addedVols} tập & ${mRes.addedGifts} quà!`, { undoable: true, duration: 4500 });
        return;
      }
      pushUndo("nhập file sao lưu");
      invalidateImgBlobCache();
      if (!savedDirectToIdb) savedIdbImgKeys.clear();
      state = migrated;
      pruneUndoImageBank();
      await ensureImgKeysLoaded(collectTopLevelImgKeys(state));
      saveState({ immediate: true });
      applyTheme();
      applyFxLevel();
      applyCatVisibility();
      renderAll();
      closeModal({ silent: true });
      SFX.success();
      showToast(`Đã khôi phục mượt mà ${state.series.length} bộ & ${imgCount} ảnh nét căng!`, { duration: 4500 });
      return;
    }

    // Tương thích ngược 100% với file .json cũ
    if (sizeMB > 20) {
      showToast(`Đang đọc file cũ (${sizeMB.toFixed(1)} MB) & tự tối ưu ảnh 760×1140...`, { duration: 15000 });
    }
    const rawText = await file.text();
    const parsed = JSON.parse(rawText);
    if (!Array.isArray(parsed.series)) throw new Error("Sai định dạng");
    const isMetaOnlyBackup = Boolean(parsed.__tusach_meta_only);
    const migrated = keepLocalSecrets(migrateStateData(parsed));
    compactImagesInState(migrated);

    if (isMergeMode) {
      pushUndo("gộp thêm file sao lưu");
      const mRes = mergeImportedStateIntoCurrent(migrated);
      await ensureImgKeysLoaded(collectTopLevelImgKeys(state));
      saveState({ immediate: true });
      renderAll();
      closeModal({ silent: true });
      SFX.success();
      showToast(`Đã gộp thêm ${mRes.addedSeries} bộ mới, ${mRes.addedVols} tập & ${mRes.addedGifts} quà!`, { undoable: true, duration: 4500 });
      return;
    }
    pushUndo("nhập file sao lưu");

    let strippedMetaRefs = 0;
    if (isMetaOnlyBackup) {
      const existingLocalKeys = await getAllIdbImgKeysSet();
      const poolNow = migrated.images || {};
      const cleanDeadRef = (ref) => {
        if (typeof ref === "string" && ref.startsWith("img:")) {
          const k = ref.slice(4);
          if (!existingLocalKeys.has(k) && !poolNow[k]) {
            strippedMetaRefs++;
            return "";
          }
        }
        return ref;
      };
      (migrated.series || []).forEach((s) => {
        s.cover = cleanDeadRef(s.cover);
        (s.sections || []).forEach((sec) => {
          sec.image = cleanDeadRef(sec.image);
          (sec.volumes || []).forEach((v) => { v.image = cleanDeadRef(v.image); });
        });
      });
      (migrated.giftGroups || []).forEach((g) => {
        g.cover = cleanDeadRef(g.cover);
        (g.gifts || []).forEach((it) => { it.image = cleanDeadRef(it.image); });
      });
      (migrated.pinned || []).forEach((p) => {
        p.image = cleanDeadRef(p.image);
        if (p.volImages && typeof p.volImages === "object") {
          for (const k of Object.keys(p.volImages)) {
            const cleaned = cleanDeadRef(p.volImages[k]);
            if (cleaned) p.volImages[k] = cleaned;
            else delete p.volImages[k];
          }
        }
      });
    }

    if (sizeMB > 18) {
      const res = await optimizeAllImagesInState(migrated, (cur, tot) => {
        if (cur % 5 === 0 || cur === tot) {
          showToast(`Đang tối ưu ảnh ${cur}/${tot} (760×1140)...`, { duration: 6000 });
        }
      });
      invalidateImgBlobCache();
      savedIdbImgKeys.clear();
      state = migrated;
      pruneUndoImageBank();
      saveState({ immediate: true });
      applyTheme();
      applyFxLevel();
      applyCatVisibility();
      renderAll();
      closeModal({ silent: true });
      SFX.success();
      const newMB = (estimateStateBytes(state) / (1024 * 1024)).toFixed(1);
      showToast(`Đã khôi phục & tối ưu ${res.optimizedCount} ảnh (${sizeMB.toFixed(0)} MB → ${newMB} MB)!`, { duration: 5000 });
    } else {
      invalidateImgBlobCache();
      if (!isMetaOnlyBackup) savedIdbImgKeys.clear();
      state = migrated;
      pruneUndoImageBank();
      await ensureImgKeysLoaded(collectTopLevelImgKeys(state));
      saveState({ immediate: true });
      applyTheme();
      applyFxLevel();
      applyCatVisibility();
      renderAll();
      closeModal({ silent: true });
      SFX.success();
      showToast(
        isMetaOnlyBackup
          ? `Đã khôi phục bản Backup chỉ chữ (${state.series.length} bộ${strippedMetaRefs ? ` · bỏ ${strippedMetaRefs} ảnh chưa có trên máy` : ""}).`
          : "Đã khôi phục dữ liệu thành công."
      );
    }
  } catch (err) {
    SFX.error();
    showToast("File sao lưu không hợp lệ hoặc quá nặng với RAM trình duyệt.");
  }
});
