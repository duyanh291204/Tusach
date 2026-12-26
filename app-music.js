/* =====================================================================
   FILE: app-music.js
   NỘI DUNG: Hệ thống nhạc nền 2 lớp:
     1. Phát nhạc thật (MP3 / M4A / WAV / OGG lưu IndexedDB hoặc Link trực tiếp)
     2. Bộ tạo âm học vật lý Offline (Karplus-Strong Guitar/Harp/Kalimba,
        Rhodes FM, Mưa 3 lớp nguyên tố 11s/17s/23s không lặp, Lookahead Scheduler)
     + Popover chỉnh nhanh & Hẹn giờ ngủ (Sleep Timer)
   ===================================================================== */
"use strict";

const AMBIENT_LIST = [
  { id: "off", label: "Tắt", fullLabel: "Tắt nhạc nền" },
  { id: "custom", label: "Nhạc riêng", fullLabel: "Nhạc nền tự chọn (MP3 / Link)" },
  { id: "rain", label: "Mưa đêm", fullLabel: "Mưa tự nhiên đa lớp êm dịu" },
  { id: "fireplace", label: "Guitar gỗ", fullLabel: "Guitar dây nylon ấm áp" },
  { id: "forest", label: "Đàn hạc", fullLabel: "Đàn hạc ngũ cung & gió nhẹ" },
  { id: "cafe", label: "Rhodes Lo-fi", fullLabel: "Electric Piano Rhodes & mưa hiên" },
  { id: "library", label: "Kalimba", fullLabel: "Kalimba gỗ thư giãn tĩnh lặng" },
  { id: "cosmos", label: "Mưa & Đàn", fullLabel: "Mưa đêm kết hợp Guitar & Rhodes" },
];

const CUSTOM_AUDIO_IDB_KEY = "custom_ambient_audio_v1";

let _ambActiveMode = "off";
let _ambCleanup = null;
let _ambPrimeNoiseCache = new Map();
let _ambReverbBufCache = null;
let _ksBufCache = new Map();
let _ambSleepEndAt = 0;
let _ambSleepMinutes = 0;
let _ambSleepInterval = 0;
let _ambSleepFadeTimeout = 0;
let _ambPopEl = null;
let _ambPopOutsideHandler = null;
let _ambPopKeyHandler = null;
let _ambVolSaveTimer = 0;

// Trình phát nhạc thật (HTMLAudioElement cho MP3 / M4A / WAV / Link)
let _customAudioEl = null;
let _customAudioBlobUrl = "";
let _customAudioFadeRaf = 0;
let _customAudioFadeFactor = 1;

function _getEffectiveCustomVol() {
  if (state?.soundEnabled === false) return 0;
  const mVol = Math.max(0, Math.min(1.4, Number(state?.masterVolume ?? 1.0)));
  const aVol = Math.max(0, Math.min(1.2, Number(state?.ambientVolume ?? 0.55)));
  return Math.max(0, Math.min(1, mVol * aVol * 0.78 * _customAudioFadeFactor));
}

function _syncCustomAmbientVolume() {
  if (!_customAudioEl) return;
  try {
    _customAudioEl.volume = _getEffectiveCustomVol();
  } catch {}
}

function _fadeCustomAudioFactor(fromVal, toVal, ms, onDone) {
  if (_customAudioFadeRaf) {
    cancelAnimationFrame(_customAudioFadeRaf);
    _customAudioFadeRaf = 0;
  }
  const t0 = performance.now();
  const dur = Math.max(40, ms || 300);
  const step = (now) => {
    const p = Math.min(1, (now - t0) / dur);
    _customAudioFadeFactor = fromVal + (toVal - fromVal) * p;
    _syncCustomAmbientVolume();
    if (p < 1) {
      _customAudioFadeRaf = requestAnimationFrame(step);
    } else {
      _customAudioFadeRaf = 0;
      if (typeof onDone === "function") onDone();
    }
  };
  _customAudioFadeFactor = fromVal;
  _syncCustomAmbientVolume();
  _customAudioFadeRaf = requestAnimationFrame(step);
}

function _stopCustomAudioPlayer(immediate = false) {
  if (!_customAudioEl) return;
  const el = _customAudioEl;
  _customAudioEl = null;
  if (_customAudioFadeRaf) {
    cancelAnimationFrame(_customAudioFadeRaf);
    _customAudioFadeRaf = 0;
  }
  const cleanupEl = () => {
    try { el.pause(); } catch {}
    try { el.removeAttribute("src"); el.load(); } catch {}
    if (_customAudioBlobUrl) {
      try { URL.revokeObjectURL(_customAudioBlobUrl); } catch {}
      _customAudioBlobUrl = "";
    }
  };
  if (immediate) {
    cleanupEl();
    return;
  }
  const startV = Math.max(0, el.volume || 0);
  const t0 = performance.now();
  const fadeOut = (now) => {
    const p = Math.min(1, (now - t0) / 240);
    try { el.volume = Math.max(0, startV * (1 - p)); } catch {}
    if (p < 1) requestAnimationFrame(fadeOut);
    else cleanupEl();
  };
  requestAnimationFrame(fadeOut);
}

async function saveCustomAmbientFile(file) {
  if (!file) return false;
  if (file.size > 45 * 1024 * 1024) {
    if (typeof showToast === "function") showToast("File nhạc hơi lớn (>45MB), hãy chọn bản nhẹ hơn để lưu mượt nhé.");
    return false;
  }
  try {
    if (typeof idbSet === "function") {
      await idbSet(CUSTOM_AUDIO_IDB_KEY, file);
    }
    state.customAudioName = String(file.name || "Nhạc của tôi").slice(0, 120);
    state.customAudioUrl = "";
    if (typeof saveState === "function") saveState();
    setAmbientSoundscape("custom");
    _refreshAmbientPopoverUI();
    return true;
  } catch (err) {
    console.warn("Save custom audio error:", err);
    if (typeof showToast === "function") showToast("Không lưu được file nhạc vào bộ nhớ trình duyệt.");
    return false;
  }
}

async function saveCustomAmbientUrl(url) {
  const clean = typeof sanitizeHttpUrl === "function" ? sanitizeHttpUrl(url) : String(url || "").trim();
  if (!clean) return false;
  try {
    if (typeof idbDel === "function") await idbDel(CUSTOM_AUDIO_IDB_KEY);
  } catch {}
  state.customAudioName = "";
  state.customAudioUrl = clean;
  if (typeof saveState === "function") saveState();
  setAmbientSoundscape("custom");
  _refreshAmbientPopoverUI();
  return true;
}

async function clearCustomAmbientAudio() {
  try {
    if (typeof idbDel === "function") await idbDel(CUSTOM_AUDIO_IDB_KEY);
  } catch {}
  state.customAudioName = "";
  state.customAudioUrl = "";
  if (state.ambientMode === "custom") {
    setAmbientSoundscape("off", { silent: true });
  } else if (typeof saveState === "function") {
    saveState();
  }
  _refreshAmbientPopoverUI();
}

function pickCustomAmbientFileQuick() {
  if (typeof document === "undefined") return;
  let inp = document.getElementById("tsQuickCustomAudioIn");
  if (!inp) {
    inp = document.createElement("input");
    inp.type = "file";
    inp.id = "tsQuickCustomAudioIn";
    inp.accept = "audio/*,.mp3,.m4a,.wav,.ogg";
    inp.style.display = "none";
    document.body.appendChild(inp);
    inp.addEventListener("change", async () => {
      const f = inp.files && inp.files[0];
      inp.value = "";
      if (!f) return;
      const ok = await saveCustomAmbientFile(f);
      if (ok && typeof showToast === "function") showToast(`Đang phát nhạc riêng: ${f.name}`);
    });
  }
  inp.click();
}

async function _startCustomAudioPlayback() {
  _stopCustomAudioPlayer(true);
  let srcUrl = "";
  let isBlob = false;
  try {
    if (typeof idbGet === "function") {
      const savedBlob = await idbGet(CUSTOM_AUDIO_IDB_KEY);
      if (savedBlob instanceof Blob) {
        srcUrl = URL.createObjectURL(savedBlob);
        isBlob = true;
      }
    }
  } catch {}

  if (!srcUrl && state?.customAudioUrl) {
    srcUrl = state.customAudioUrl;
  }

  if (!srcUrl) {
    // Chưa có file/link -> gợi ý chọn hoặc chuyển êm sang mưa đêm
    if (typeof showToast === "function") {
      showToast("Chưa có file nhạc riêng — bấm giữ nút ♪ hoặc vào Cài đặt để chọn file MP3!");
    }
    state.ambientMode = "off";
    _ambActiveMode = "off";
    syncAmbientButtonUI();
    _refreshAmbientPopoverUI();
    return;
  }

  if (_ambActiveMode !== "custom") {
    if (isBlob) {
      try { URL.revokeObjectURL(srcUrl); } catch {}
    }
    return;
  }

  const audio = new Audio();
  audio.loop = true;
  audio.preload = "auto";
  if (!isBlob) audio.crossOrigin = "anonymous";
  audio.src = srcUrl;
  _customAudioBlobUrl = isBlob ? srcUrl : "";
  _customAudioEl = audio;
  _customAudioFadeFactor = 0.01;
  _syncCustomAmbientVolume();

  audio.addEventListener("error", () => {
    if (_customAudioEl !== audio) return;
    _stopCustomAudioPlayer(true);
    if (typeof showToast === "function") {
      showToast("Không phát được nguồn nhạc riêng (mất mạng hoặc link chặn) — chuyển sang Mưa đêm êm dịu.");
    }
    setAmbientSoundscape("rain", { silent: true });
  });

  try {
    await audio.play();
    if (_customAudioEl === audio) {
      _fadeCustomAudioFactor(0.01, 1.0, 900);
    }
  } catch {
    // Trình duyệt chờ thao tác chạm tiếp theo để mở khoá phát nhạc
  }

  _ambCleanup = () => {
    _stopCustomAudioPlayer(false);
  };
  syncAmbientButtonUI();
}

// =========================================================================
// HẸN GIỜ TẮT NHẠC NGỦ (SLEEP TIMER) & POPOVER CHỈNH NHANH
// =========================================================================
function _getAmbientSleepRemainingMin() {
  if (!_ambSleepEndAt || Date.now() >= _ambSleepEndAt) return 0;
  return Math.max(1, Math.ceil((_ambSleepEndAt - Date.now()) / 60000));
}

function clearAmbientSleepTimer(restoreGain = false) {
  if (_ambSleepInterval) {
    clearInterval(_ambSleepInterval);
    _ambSleepInterval = 0;
  }
  if (_ambSleepFadeTimeout) {
    clearTimeout(_ambSleepFadeTimeout);
    _ambSleepFadeTimeout = 0;
  }
  _ambSleepEndAt = 0;
  _ambSleepMinutes = 0;
  _customAudioFadeFactor = 1;
  if (restoreGain) syncAudioMixerGains();
  syncAmbientButtonUI();
  _refreshAmbientPopoverUI();
}

function _tickAmbientSleepTimer() {
  if (!_ambSleepEndAt) return;
  if (Date.now() >= _ambSleepEndAt) {
    if (_ambSleepInterval) {
      clearInterval(_ambSleepInterval);
      _ambSleepInterval = 0;
    }
    _ambSleepEndAt = 0;
    _ambSleepMinutes = 0;
    if (_ambActiveMode === "custom" && _customAudioEl) {
      _fadeCustomAudioFactor(_customAudioFadeFactor, 0.001, 1250, () => {
        setAmbientSoundscape("off", { silent: true });
      });
    } else if ((state?.ambientMode || "off") !== "off" && audioCtx && ambientBus && audioCtx.state === "running") {
      try {
        const now = audioCtx.currentTime;
        ambientBus.gain.cancelScheduledValues(now);
        ambientBus.gain.setValueAtTime(Math.max(0.0001, ambientBus.gain.value || 0.01), now);
        ambientBus.gain.linearRampToValueAtTime(0.0001, now + 1.25);
      } catch {}
      _ambSleepFadeTimeout = setTimeout(() => {
        _ambSleepFadeTimeout = 0;
        setAmbientSoundscape("off", { silent: true });
      }, 1300);
    } else {
      setAmbientSoundscape("off", { silent: true });
    }
  } else {
    syncAmbientButtonUI();
    _refreshAmbientPopoverUI();
  }
}

function setAmbientSleepTimer(minutes = 0) {
  const mins = Math.max(0, Number(minutes) || 0);
  clearAmbientSleepTimer(true);
  if (mins <= 0) return 0;
  _ambSleepMinutes = mins;
  _ambSleepEndAt = Date.now() + mins * 60000;
  _ambSleepInterval = setInterval(_tickAmbientSleepTimer, 5000);
  syncAmbientButtonUI();
  _refreshAmbientPopoverUI();
  return mins;
}

function _ensureAmbientPopoverStyle() {
  if (typeof document === "undefined" || document.getElementById("tusachAudioPopStyle")) return;
  const st = document.createElement("style");
  st.id = "tusachAudioPopStyle";
  st.textContent = `
#tusachAmbientPopover {
  position: fixed;
  z-index: 9999;
  width: min(320px, calc(100vw - 24px));
  padding: 12px;
  border-radius: 16px;
  background: var(--surface, rgba(255, 255, 255, 0.96));
  color: var(--ink, #1f2937);
  border: 1px solid var(--line-strong, rgba(128, 128, 128, 0.28));
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.24);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  font-family: inherit;
  font-size: 13px;
  user-select: none;
  -webkit-user-select: none;
  animation: tsAmbPopIn 0.16s ease-out;
}
@keyframes tsAmbPopIn {
  from { opacity: 0; transform: translateY(-6px) scale(0.97); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}
.ts-amb-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 10px;
  font-weight: 700;
  font-size: 13.5px;
}
.ts-amb-close {
  border: 0;
  background: transparent;
  color: inherit;
  opacity: 0.65;
  cursor: pointer;
  padding: 2px 6px;
  border-radius: 8px;
  font-size: 14px;
  line-height: 1;
}
.ts-amb-close:hover { opacity: 1; background: rgba(128, 128, 128, 0.14); }
.ts-amb-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
  margin-bottom: 10px;
}
.ts-amb-ch {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 8px 9px;
  border-radius: 10px;
  border: 1px solid var(--line, rgba(128, 128, 128, 0.22));
  background: rgba(128, 128, 128, 0.06);
  color: inherit;
  font: inherit;
  font-size: 12.2px;
  font-weight: 600;
  cursor: pointer;
  text-align: center;
  transition: transform 0.1s ease, background 0.15s ease, border-color 0.15s ease;
}
.ts-amb-ch:active { transform: scale(0.97); }
.ts-amb-ch.is-active {
  background: var(--accent, #9C4E24);
  border-color: var(--accent, #9C4E24);
  color: #fff;
}
.ts-amb-custom-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 6px 8px;
  border-radius: 10px;
  border: 1px dashed var(--line-strong, rgba(128,128,128,0.32));
  background: rgba(128, 128, 128, 0.05);
  margin-bottom: 9px;
  font-size: 11.5px;
}
.ts-amb-custom-name {
  min-width: 0;
  flex: 1;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  opacity: 0.82;
}
.ts-amb-mini-btn {
  padding: 4px 8px;
  border-radius: 8px;
  border: 1px solid var(--line-strong, rgba(128,128,128,0.3));
  background: var(--surface, #fff);
  color: inherit;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  flex-shrink: 0;
}
.ts-amb-sec {
  padding-top: 9px;
  margin-top: 9px;
  border-top: 1px solid var(--line, rgba(128, 128, 128, 0.18));
}
.ts-amb-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
  font-weight: 600;
  margin-bottom: 6px;
}
.ts-amb-slider {
  width: 100%;
  accent-color: var(--accent, #9C4E24);
  cursor: pointer;
  margin: 2px 0;
}
.ts-amb-timer-row {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 5px;
}
.ts-amb-tbtn {
  padding: 6px 4px;
  border-radius: 9px;
  border: 1px solid var(--line, rgba(128, 128, 128, 0.22));
  background: rgba(128, 128, 128, 0.07);
  color: inherit;
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}
.ts-amb-tbtn.is-active {
  background: var(--accent, #9C4E24);
  border-color: var(--accent, #9C4E24);
  color: #fff;
}
`;
  (document.head || document.documentElement).appendChild(st);
}

function _positionAmbientPopover(pop, anchorBtn) {
  if (!pop || !anchorBtn) return;
  const r = anchorBtn.getBoundingClientRect();
  const pr = pop.getBoundingClientRect();
  const w = pr.width || 310;
  const h = pr.height || 340;
  const top = Math.max(12, Math.min(window.innerHeight - h - 12, r.bottom + 8));
  const left = Math.max(12, Math.min(window.innerWidth - w - 12, r.right - w));
  pop.style.top = `${Math.round(top)}px`;
  pop.style.left = `${Math.round(left)}px`;
}

function _refreshAmbientPopoverUI() {
  if (!_ambPopEl) return;
  const mode = state?.ambientMode || "off";
  _ambPopEl.querySelectorAll("[data-amb-id]").forEach((el) => {
    el.classList.toggle("is-active", el.getAttribute("data-amb-id") === mode);
  });
  const cNameEl = _ambPopEl.querySelector("#tsAmbCustomName");
  if (cNameEl) {
    cNameEl.textContent = state?.customAudioName
      ? `🎵 ${state.customAudioName}`
      : state?.customAudioUrl
      ? `🔗 ${state.customAudioUrl}`
      : "Chọn file MP3 / M4A trên máy...";
  }
  const pct = Math.round(Math.max(0, Math.min(1.2, Number(state?.ambientVolume ?? 0.55))) * 100);
  const slider = _ambPopEl.querySelector("#tsAmbVolSlider");
  const valEl = _ambPopEl.querySelector("#tsAmbVolVal");
  if (slider && document.activeElement !== slider) slider.value = String(pct);
  if (valEl) valEl.textContent = `${pct}%`;

  const rem = _getAmbientSleepRemainingMin();
  const activeMins = rem > 0 ? _ambSleepMinutes : 0;
  const tStat = _ambPopEl.querySelector("#tsAmbTimerStatus");
  if (tStat) tStat.textContent = rem > 0 ? `Còn ${rem}p` : "Không hẹn";
  _ambPopEl.querySelectorAll("[data-amb-timer]").forEach((el) => {
    el.classList.toggle("is-active", Number(el.getAttribute("data-amb-timer")) === activeMins);
  });
}

function closeAmbientQuickPopover() {
  if (_ambVolSaveTimer) {
    clearTimeout(_ambVolSaveTimer);
    _ambVolSaveTimer = 0;
    if (typeof saveState === "function") saveState();
  }
  if (_ambPopOutsideHandler) {
    document.removeEventListener("pointerdown", _ambPopOutsideHandler, true);
    _ambPopOutsideHandler = null;
  }
  if (_ambPopKeyHandler) {
    document.removeEventListener("keydown", _ambPopKeyHandler);
    _ambPopKeyHandler = null;
  }
  if (_ambPopEl) {
    _ambPopEl.remove();
    _ambPopEl = null;
  }
}

function openAmbientQuickPopover(anchorBtn) {
  if (typeof document === "undefined") return;
  const btn = anchorBtn || document.getElementById("ambientQuickBtn");
  if (!btn) return;
  _ensureAmbientPopoverStyle();
  closeAmbientQuickPopover();

  const pop = document.createElement("div");
  pop.id = "tusachAmbientPopover";
  pop.setAttribute("role", "dialog");
  pop.setAttribute("aria-label", "Menu Không Gian Đọc Sách");

  const chHtml = AMBIENT_LIST.map(
    (item) => `<button type="button" class="ts-amb-ch" data-amb-id="${item.id}">${item.label}</button>`
  ).join("");
  const timerOpts = [
    { min: 0, label: "Tắt hẹn" },
    { min: 15, label: "15p" },
    { min: 30, label: "30p" },
    { min: 60, label: "60p" },
  ];
  const tHtml = timerOpts
    .map((t) => `<button type="button" class="ts-amb-tbtn" data-amb-timer="${t.min}">${t.label}</button>`)
    .join("");

  const pct = Math.round(Math.max(0, Math.min(1.2, Number(state?.ambientVolume ?? 0.55))) * 100);
  pop.innerHTML = `
    <div class="ts-amb-head">
      <span>Không Gian Đọc Sách</span>
      <button type="button" class="ts-amb-close" aria-label="Đóng">✕</button>
    </div>
    <div class="ts-amb-grid">${chHtml}</div>
    <div class="ts-amb-custom-bar">
      <span class="ts-amb-custom-name" id="tsAmbCustomName">Chọn file MP3 / M4A trên máy...</span>
      <button type="button" class="ts-amb-mini-btn" id="tsAmbPickMp3Btn">Chọn MP3</button>
    </div>
    <div class="ts-amb-sec">
      <div class="ts-amb-row">
        <label for="tsAmbVolSlider">Âm lượng nhạc nền</label>
        <span id="tsAmbVolVal">${pct}%</span>
      </div>
      <input id="tsAmbVolSlider" class="ts-amb-slider" type="range" min="0" max="120" step="1" value="${pct}">
    </div>
    <div class="ts-amb-sec">
      <div class="ts-amb-row">
        <span>Hẹn giờ tắt</span>
        <span id="tsAmbTimerStatus">Không hẹn</span>
      </div>
      <div class="ts-amb-timer-row">${tHtml}</div>
    </div>
  `;

  document.body.appendChild(pop);
  _ambPopEl = pop;
  _refreshAmbientPopoverUI();
  _positionAmbientPopover(pop, btn);

  pop.querySelector(".ts-amb-close")?.addEventListener("click", () => {
    SFX.tap();
    closeAmbientQuickPopover();
  });

  pop.querySelector("#tsAmbPickMp3Btn")?.addEventListener("click", () => {
    SFX.tap();
    pickCustomAmbientFileQuick();
  });

  pop.querySelectorAll("[data-amb-id]").forEach((el) => {
    el.addEventListener("click", () => {
      const id = el.getAttribute("data-amb-id") || "off";
      if (id === "custom" && !state?.customAudioName && !state?.customAudioUrl) {
        pickCustomAmbientFileQuick();
        return;
      }
      setAmbientSoundscape(id);
      _refreshAmbientPopoverUI();
    });
  });

  const slider = pop.querySelector("#tsAmbVolSlider");
  const valEl = pop.querySelector("#tsAmbVolVal");
  if (slider) {
    slider.addEventListener("input", () => {
      const raw = Math.max(0, Math.min(120, Number(slider.value) || 0));
      state.ambientVolume = raw / 100;
      if (valEl) valEl.textContent = `${Math.round(raw)}%`;
      syncAudioMixerGains();
      SFX.sliderTick();
      if (_ambVolSaveTimer) clearTimeout(_ambVolSaveTimer);
      _ambVolSaveTimer = setTimeout(() => {
        _ambVolSaveTimer = 0;
        if (typeof saveState === "function") saveState();
      }, 160);
    });
    slider.addEventListener("change", () => {
      if (_ambVolSaveTimer) {
        clearTimeout(_ambVolSaveTimer);
        _ambVolSaveTimer = 0;
      }
      if (typeof saveState === "function") saveState();
    });
  }

  pop.querySelectorAll("[data-amb-timer]").forEach((el) => {
    el.addEventListener("click", () => {
      const mins = Number(el.getAttribute("data-amb-timer")) || 0;
      SFX.tap();
      setAmbientSleepTimer(mins);
    });
  });

  _ambPopOutsideHandler = (e) => {
    if (!pop.contains(e.target) && !btn.contains(e.target)) {
      closeAmbientQuickPopover();
    }
  };
  _ambPopKeyHandler = (e) => {
    if (e.key === "Escape") closeAmbientQuickPopover();
  };
  document.addEventListener("pointerdown", _ambPopOutsideHandler, true);
  document.addEventListener("keydown", _ambPopKeyHandler);
}

function toggleAmbientQuickPopover(anchorBtn) {
  if (_ambPopEl) closeAmbientQuickPopover();
  else openAmbientQuickPopover(anchorBtn);
}

function _bindAmbientQuickPopover(btn) {
  if (!btn || btn.dataset.ambPopBound === "1") return;
  btn.dataset.ambPopBound = "1";

  let lpTimer = 0;
  let lpTriggered = false;
  let suppressClickUntil = 0;
  let startX = 0;
  let startY = 0;

  const clearLp = () => {
    if (lpTimer) {
      clearTimeout(lpTimer);
      lpTimer = 0;
    }
  };

  btn.addEventListener("contextmenu", (e) => {
    e.preventDefault();
    e.stopPropagation();
    toggleAmbientQuickPopover(btn);
  });

  btn.addEventListener("touchstart", (e) => {
    clearLp();
    lpTriggered = false;
    const t = e.touches && e.touches[0];
    startX = t ? t.clientX : 0;
    startY = t ? t.clientY : 0;
    lpTimer = setTimeout(() => {
      lpTimer = 0;
      lpTriggered = true;
      suppressClickUntil = performance.now() + 650;
      triggerHaptic("medium");
      openAmbientQuickPopover(btn);
    }, 420);
  }, { passive: true });

  btn.addEventListener("touchmove", (e) => {
    if (!lpTimer) return;
    const t = e.touches && e.touches[0];
    if (!t) return;
    if (Math.hypot(t.clientX - startX, t.clientY - startY) > 10) clearLp();
  }, { passive: true });

  btn.addEventListener("touchend", clearLp, { passive: true });
  btn.addEventListener("touchcancel", clearLp, { passive: true });

  btn.addEventListener("click", (e) => {
    if (lpTriggered || performance.now() < suppressClickUntil) {
      lpTriggered = false;
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
    }
  }, true);
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      _bindAmbientQuickPopover(document.getElementById("ambientQuickBtn"));
    });
  } else {
    _bindAmbientQuickPopover(document.getElementById("ambientQuickBtn"));
  }
}

// =========================================================================
// LỚP 2: BỘ TẠO ÂM HỌC VẬT LÝ OFFLINE
// - Mưa 3 lớp độ dài nguyên tố (11s, 17s, 23s) chạy lệch pha -> 71 phút không lặp!
// - Mô hình dây rung vật lý Karplus-Strong cho Guitar gỗ, Đàn hạc, Kalimba
// - Rhodes FM ấm kiểu Mark I (tuyệt đối KHÔNG dùng sine/triangle pad ù tai!)
// - Lookahead Scheduler chính xác theo ctx.currentTime + Humanize ±15ms
// =========================================================================

// Tạo buffer tiếng mưa hồng-nâu tự nhiên độ dài nguyên tố (11s / 17s / 23s) có crossfade 0.6s
function _getPrimeNaturalNoiseBuffer(ctx, secs, seedBase) {
  const key = `${ctx.sampleRate}_${secs}_${seedBase}`;
  if (_ambPrimeNoiseCache.has(key)) return _ambPrimeNoiseCache.get(key);
  const sr = ctx.sampleRate;
  const len = Math.floor(sr * secs);
  const buf = ctx.createBuffer(2, len, sr);

  for (let chIdx = 0; chIdx < 2; chIdx++) {
    const ch = buf.getChannelData(chIdx);
    let seed = ((seedBase + chIdx * 0x9e3779b9) >>> 0) || 1;
    // Paul Kellet Pink Noise + nhẹ Brown tilt cho chất mưa ngoài hiên tự nhiên
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    let brown = 0;
    for (let i = 0; i < len; i++) {
      seed = (seed + 0x6d2b79f5) >>> 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      const white = (((t ^ (t >>> 14)) >>> 0) / 4294967296) * 2 - 1;

      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.036;
      b6 = white * 0.115926;

      brown = (brown + 0.025 * white) / 1.025;
      // Thêm rất nhẹ các vi hạt mưa tự nhiên để âm thanh có độ tơi thật
      const microDrop = (t & 0xfff) === 0 ? white * 0.065 : 0;
      ch[i] = Math.max(-0.9, Math.min(0.9, pink * 0.65 + brown * 0.55 + microDrop));
    }
    const cf = Math.floor(sr * 0.6);
    for (let i = 0; i < cf; i++) {
      const a = 0.5 - 0.5 * Math.cos((Math.PI * i) / cf);
      ch[i] = ch[i] * a + ch[len - cf + i] * (1 - a);
    }
  }
  if (_ambPrimeNoiseCache.size > 8) _ambPrimeNoiseCache.clear();
  _ambPrimeNoiseCache.set(key, buf);
  return buf;
}

// Reverb phòng gỗ stereo êm mịn 2.3s (không vang kim loại)
function _getChillReverbBuffer(ctx) {
  if (_ambReverbBufCache && _ambReverbBufCache.sampleRate === ctx.sampleRate) return _ambReverbBufCache;
  const dur = 2.3;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let chIdx = 0; chIdx < 2; chIdx++) {
    const ch = buf.getChannelData(chIdx);
    let seed = (0x52564231 + chIdx * 0x7f4a7c15) >>> 0;
    let lp = 0;
    for (let i = 0; i < len; i++) {
      seed = (seed + 0x6d2b79f5) >>> 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      const white = (((t ^ (t >>> 14)) >>> 0) / 4294967296) * 2 - 1;
      const env = Math.pow(1 - i / len, 2.9);
      lp = lp * 0.80 + white * 0.20;
      const pre = i < ctx.sampleRate * 0.02 ? i / (ctx.sampleRate * 0.02) : 1;
      ch[i] = lp * env * pre * 0.52;
    }
  }
  _ambReverbBufCache = buf;
  return buf;
}

// Mô hình dây rung vật lý Karplus-Strong (Guitar dây nylon / Đàn hạc / Kalimba gỗ thật)
function _getKarplusStringBuffer(ctx, freq, style = "guitar") {
  const fRound = Math.round(freq * 10) / 10;
  const key = `${ctx.sampleRate}_${style}_${fRound}`;
  if (_ksBufCache.has(key)) return _ksBufCache.get(key);

  const sr = ctx.sampleRate;
  const dur = style === "harp" ? 3.2 : style === "kalimba" ? 2.1 : 2.9;
  const len = Math.floor(sr * dur);
  const buf = ctx.createBuffer(1, len, sr);
  const out = buf.getChannelData(0);

  const periodF = Math.max(16, sr / Math.max(65, fRound));
  const N = Math.floor(periodF);
  const frac = periodF - N;
  const ring = new Float32Array(N + 2);

  // Kích xung gảy dây tự nhiên bằng nhiễu lọc mềm (tạo tiếng móng/ngón chạm dây thật)
  let seed = ((Math.round(fRound * 100) * 2654435761) ^ (style.charCodeAt(0) * 97)) >>> 0;
  let prevExc = 0;
  const excSmooth = style === "guitar" ? 0.72 : style === "kalimba" ? 0.82 : 0.56;
  for (let i = 0; i < N; i++) {
    seed = (seed + 0x6d2b79f5) >>> 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    const w = (((t ^ (t >>> 14)) >>> 0) / 4294967296) * 2 - 1;
    // Cửa sổ làm mượt đầu gảy + màu âm ấm
    const win = Math.sin((Math.PI * i) / N);
    prevExc = prevExc * excSmooth + w * (1 - excSmooth);
    ring[i] = prevExc * (0.45 + 0.55 * win);
  }
  // Loại bỏ DC offset trong vòng dây
  let mean = 0;
  for (let i = 0; i < N; i++) mean += ring[i];
  mean /= N;
  for (let i = 0; i < N; i++) ring[i] -= mean;

  // Hệ số suy hao & lọc tắt dần tần cao theo từng nhạc cụ thật
  const decay = style === "harp" ? 0.9968 : style === "kalimba" ? 0.9925 : 0.9958;
  const blend = style === "harp" ? 0.52 : style === "kalimba" ? 0.34 : 0.44;
  let ptr = 0;
  let apPrev = 0;
  let bodyLp = 0;
  let peak = 0.0001;

  for (let i = 0; i < len; i++) {
    const cur = ring[ptr];
    const next = ring[(ptr + 1) % N];
    // Nội suy tuyến tính chính xác cao độ + bộ lọc tắt dần dây đàn
    const interp = cur * (1 - frac) + next * frac;
    const filtered = (interp * blend + apPrev * (1 - blend)) * decay;
    apPrev = interp;
    ring[ptr] = filtered;
    ptr = (ptr + 1) % N;

    // Làm dịu attack 3ms + cộng hưởng thùng gỗ ấm
    const atk = i < sr * 0.004 ? i / (sr * 0.004) : 1;
    const tailFade = i > len - sr * 0.25 ? (len - i) / (sr * 0.25) : 1;
    bodyLp = bodyLp * 0.42 + cur * 0.58;
    const sample = (style === "kalimba" ? bodyLp : cur * 0.72 + bodyLp * 0.28) * atk * tailFade;
    out[i] = sample;
    const a = Math.abs(sample);
    if (a > peak) peak = a;
  }

  // Chuẩn hoá biên độ sạch sẽ
  const norm = 0.75 / peak;
  for (let i = 0; i < len; i++) out[i] *= norm;

  if (_ksBufCache.size >= 96) {
    const firstKey = _ksBufCache.keys().next().value;
    if (firstKey !== undefined) _ksBufCache.delete(firstKey);
  }
  _ksBufCache.set(key, buf);
  return buf;
}

function getAmbientInfo(id = state?.ambientMode) {
  return AMBIENT_LIST.find((x) => x.id === id) || AMBIENT_LIST[0];
}

function syncAmbientButtonUI() {
  const mode = state?.ambientMode || "off";
  const info = getAmbientInfo(mode);
  const btn = document.getElementById("ambientQuickBtn");
  if (!btn) return;
  _bindAmbientQuickPopover(btn);
  const active = mode !== "off";
  const rem = _getAmbientSleepRemainingMin();
  btn.classList.toggle("is-playing", active);
  btn.setAttribute("aria-pressed", String(active));
  const customSuffix = mode === "custom" && state?.customAudioName ? ` (${state.customAudioName})` : "";
  btn.title = active
    ? `Không gian đọc sách: ${info.fullLabel}${customSuffix}${rem > 0 ? ` · tắt sau ${rem}p` : ""} · Bấm đổi kênh, nhấn giữ / chuột phải để mở bảng chỉnh`
    : "Bật âm thanh không gian đọc sách (nhấn giữ / chuột phải để chọn MP3 & hẹn giờ)";
  const lbl = document.getElementById("ambientQuickLabel");
  if (lbl) {
    const shortName = mode === "custom" && state?.customAudioName
      ? state.customAudioName.replace(/\.[^.]+$/, "").slice(0, 10)
      : info.label;
    lbl.textContent = active
      ? (rem > 0 ? `${shortName} · ${rem}p` : shortName)
      : (rem > 0 ? `· ${rem}p` : "");
  }
}

function stopAmbientSoundscape() {
  if (_ambCleanup) {
    const fn = _ambCleanup;
    _ambCleanup = null;
    try { fn(); } catch {}
  }
  _stopCustomAudioPlayer(true);
  _ambActiveMode = "off";
}

function startAmbientSoundscape(mode) {
  if (!mode || mode === "off") {
    stopAmbientSoundscape();
    syncAmbientButtonUI();
    return;
  }
  if (_ambActiveMode === mode && _ambCleanup) {
    syncAudioMixerGains();
    syncAmbientButtonUI();
    return;
  }
  stopAmbientSoundscape();
  _ambActiveMode = mode;

  // LỚP 1: Nhạc thật của người dùng (MP3 / M4A / WAV / Link)
  if (mode === "custom") {
    _startCustomAudioPlayback();
    return;
  }

  // LỚP 2: Bộ tạo âm học vật lý Offline
  const ctx = ensureAudioCtx(true);
  if (!ctx) return;

  const dest = getAmbientDest(ctx);

  // Chuỗi xử lý âm học ấm sạch: cắt ù trầm (<120Hz), cắt dải đục gây nặng đầu (-5dB @ 310Hz), cắt chói (>2850Hz)
  const out = ctx.createGain();
  out.gain.setValueAtTime(0.0001, ctx.currentTime);
  out.gain.linearRampToValueAtTime(1.0, ctx.currentTime + 0.9);

  const hp = ctx.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.value = 120;
  hp.Q.value = 0.65;

  const mudCut = ctx.createBiquadFilter();
  mudCut.type = "peaking";
  mudCut.frequency.value = 310;
  mudCut.Q.value = 1.1;
  mudCut.gain.value = -4.5;

  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 2850;
  lp.Q.value = 0.65;

  const dryBus = ctx.createGain();
  dryBus.gain.value = 0.68;
  const wetSend = ctx.createGain();
  wetSend.gain.value = 0.44;
  const reverb = ctx.createConvolver();
  reverb.buffer = _getChillReverbBuffer(ctx);
  const wetLp = ctx.createBiquadFilter();
  wetLp.type = "lowpass";
  wetLp.frequency.value = 1950;

  dryBus.connect(hp);
  wetSend.connect(reverb);
  reverb.connect(wetLp);
  wetLp.connect(hp);
  hp.connect(mudCut);
  mudCut.connect(lp);
  lp.connect(out);
  out.connect(dest);

  const continuousNodes = [];
  let schedTimer = 0;
  const hasPan = typeof ctx.createStereoPanner === "function";

  const routeVoice = (node, pan = 0, wet = 0.85) => {
    let target = node;
    if (hasPan && Math.abs(pan) > 0.01) {
      const p = ctx.createStereoPanner();
      p.pan.value = Math.max(-0.75, Math.min(0.75, pan));
      node.connect(p);
      target = p;
    }
    target.connect(dryBus);
    if (wet > 0.01) {
      const sg = ctx.createGain();
      sg.gain.value = wet;
      target.connect(sg);
      sg.connect(wetSend);
    }
  };

  // Mưa tự nhiên 3 lớp nguyên tố (11s + 17s + 23s) chạy lệch pha -> hoàn toàn không bao giờ nghe ra vòng lặp!
  const attachPrimeRainBed = (level = 0.14, airOnly = false) => {
    const layers = airOnly
      ? [
          { secs: 13, seed: 0x31415926, hpF: 240, lpF: 980, gain: level * 0.52, pan: -0.22 },
          { secs: 19, seed: 0x27182818, hpF: 320, lpF: 1250, gain: level * 0.48, pan: 0.24 },
        ]
      : [
          { secs: 11, seed: 0x52414901, hpF: 180, lpF: 1050, gain: level * 0.44, pan: -0.25 },
          { secs: 17, seed: 0x52414902, hpF: 360, lpF: 1850, gain: level * 0.34, pan: 0.26 },
          { secs: 23, seed: 0x52414903, hpF: 680, lpF: 2650, gain: level * 0.22, pan: 0.02 },
        ];

    const bedMix = ctx.createGain();
    bedMix.gain.value = 1.0;
    const bedMud = ctx.createBiquadFilter();
    bedMud.type = "peaking";
    bedMud.frequency.value = 300;
    bedMud.Q.value = 1.15;
    bedMud.gain.value = -5.5;
    bedMix.connect(bedMud);
    routeVoice(bedMud, 0, 0.22);

    layers.forEach((L, idx) => {
      const src = ctx.createBufferSource();
      src.buffer = _getPrimeNaturalNoiseBuffer(ctx, L.secs, L.seed);
      src.loop = true;
      const fHp = ctx.createBiquadFilter();
      fHp.type = "highpass";
      fHp.frequency.value = L.hpF;
      const fLp = ctx.createBiquadFilter();
      fLp.type = "lowpass";
      fLp.frequency.value = L.lpF;
      fLp.Q.value = 0.6;
      const g = ctx.createGain();
      g.gain.value = L.gain;

      src.connect(fHp);
      fHp.connect(fLp);
      fLp.connect(g);
      if (hasPan) {
        const p = ctx.createStereoPanner();
        p.pan.value = L.pan;
        g.connect(p);
        p.connect(bedMix);
      } else {
        g.connect(bedMix);
      }
      // Bắt đầu tại offset lệch nhau để không bao giờ đồng pha
      src.start(ctx.currentTime, (idx * 3.7) % L.secs);
      continuousNodes.push(src);
    });
  };

  // Phát nốt Karplus-Strong (Guitar dây nylon / Đàn hạc / Kalimba gỗ)
  const playStringNote = (freq, startAt, style = "guitar", vel = 0.14, pan = 0) => {
    const src = ctx.createBufferSource();
    src.buffer = _getKarplusStringBuffer(ctx, freq, style);
    const g = ctx.createGain();
    // Humanize velocity tự nhiên ±12%
    const v = Math.max(0.01, vel * (0.88 + Math.random() * 0.24));
    g.gain.setValueAtTime(v, startAt);
    src.connect(g);
    routeVoice(g, pan, style === "kalimba" ? 0.95 : 0.78);
    src.start(startAt);
  };

  // Phát nốt Electric Piano Rhodes Mark I bằng FM chỉ số thấp (ấm, có tiếng búa gõ nhẹ, không o o)
  const playRhodesNote = (freq, startAt, dur = 3.2, vel = 0.052, pan = 0) => {
    const car = ctx.createOscillator();
    const mod = ctx.createOscillator();
    const modG = ctx.createGain();
    const env = ctx.createGain();
    const toneLp = ctx.createBiquadFilter();

    car.type = "sine";
    mod.type = "sine";
    car.frequency.setValueAtTime(freq, startAt);
    mod.frequency.setValueAtTime(freq * 1.0, startAt);

    // Chỉ số FM rất nhẹ chỉ loé lên ở đầu búa gõ (0.22s) rồi về êm dịu tự nhiên
    modG.gain.setValueAtTime(freq * 0.55, startAt);
    modG.gain.exponentialRampToValueAtTime(0.01, startAt + 0.24);

    toneLp.type = "lowpass";
    toneLp.frequency.setValueAtTime(Math.min(1850, freq * 3.5), startAt);
    toneLp.frequency.exponentialRampToValueAtTime(Math.max(520, freq * 1.35), startAt + 1.1);

    const v = vel * (0.88 + Math.random() * 0.24);
    env.gain.setValueAtTime(0.0001, startAt);
    env.gain.linearRampToValueAtTime(v, startAt + 0.014);
    env.gain.exponentialRampToValueAtTime(Math.max(0.0001, v * 0.32), startAt + dur * 0.35);
    env.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);

    mod.connect(modG);
    modG.connect(car.frequency);
    car.connect(toneLp);
    toneLp.connect(env);
    routeVoice(env, pan, 0.85);

    mod.start(startAt);
    car.start(startAt);
    car.stop(startAt + dur + 0.05);
    mod.stop(startAt + 0.32);
  };

  // Web Audio Lookahead Scheduler chính xác theo ctx.currentTime (không giật nhịp, có biến tấu câu nhạc)
  const startLookahead = (beatSec, onBeat) => {
    let nextTime = ctx.currentTime + 0.12;
    let beatIdx = 0;
    const lookaheadMs = 25;
    const scheduleAheadSec = 0.14;

    schedTimer = setInterval(() => {
      if (document.hidden || !audioCtx || audioCtx.state !== "running") return;
      // Nếu vừa mở lại tab sau lúc ẩn -> đồng bộ lại đồng hồ để không dồn nốt
      if (nextTime < ctx.currentTime - 0.25) {
        nextTime = ctx.currentTime + 0.08;
      }
      while (nextTime < ctx.currentTime + scheduleAheadSec) {
        // Humanize timing ±14ms cho cảm giác tay người đánh thật
        const humanJitter = (Math.random() - 0.5) * 0.028;
        onBeat(beatIdx, Math.max(ctx.currentTime + 0.01, nextTime + humanJitter));
        beatIdx++;
        nextTime += beatSec;
      }
    }, lookaheadMs);
  };

  // =========================================================================
  // CẤU HÌNH 6 KÊNH ÂM HỌC VẬT LÝ CHILL TỰ NHIÊN
  // =========================================================================
  if (mode === "rain") {
    // Mưa tự nhiên 3 lớp nguyên tố (11s/17s/23s) + thỉnh thoảng 1 vài giọt mưa gõ mái hiên gỗ cực nhẹ
    attachPrimeRainBed(0.18, false);
    const woodDrops = [329.63, 392.0, 440.0, 493.88, 587.33];
    startLookahead(1.15, (beat, t) => {
      if (Math.random() < 0.22) {
        const f = woodDrops[(Math.random() * woodDrops.length) | 0];
        playStringNote(f, t, "kalimba", 0.042, (Math.random() - 0.5) * 0.9);
      }
    });
  } else if (mode === "fireplace") {
    // Guitar dây nylon Karplus-Strong đánh rải Fingerpicking với biến tấu ngẫu nhiên tự nhiên
    const chords = [
      [196.0, 246.94, 293.66, 369.99, 493.88], // Gmaj7
      [164.81, 246.94, 293.66, 392.0, 493.88], // Em7
      [130.81, 196.0, 246.94, 329.63, 392.0],  // Cmaj7
      [146.83, 220.0, 293.66, 369.99, 440.0],  // D6
      [164.81, 220.0, 293.66, 392.0, 440.0],   // Em11
      [130.81, 196.0, 293.66, 329.63, 440.0],  // C6/9
    ];
    let chordIdx = 0;
    const patterns = [
      [0, 2, 3, 4, 2, 3, 1, 3],
      [0, 1, 3, 2, 4, 3, 2, 1],
      [0, 2, 4, 3, 1, 3, 2, -1],
    ];
    let pat = patterns[0];
    startLookahead(0.46, (beat, t) => {
      const pos = beat % 8;
      if (pos === 0) {
        // Tiến trình biến hoá nhẹ thay vì lặp cứng 1 vòng
        chordIdx = Math.random() < 0.72 ? (chordIdx + 1) % 4 : 4 + ((Math.random() * 2) | 0);
        pat = patterns[(Math.random() * patterns.length) | 0];
      }
      const deg = pat[pos];
      if (deg < 0) return;
      const ch = chords[chordIdx];
      const f = ch[deg % ch.length];
      const vel = pos === 0 ? 0.165 : pos === 4 ? 0.12 : 0.105;
      playStringNote(f, t, "guitar", vel, (deg - 2) * 0.14);
      // Đôi khi gảy kèm nốt bass ở nhịp 0 cho dày ấm
      if (pos === 0 && Math.random() < 0.55) {
        playStringNote(ch[3], t + 0.028, "guitar", 0.085, 0.18);
      }
    });
  } else if (mode === "forest") {
    // Đàn hạc Karplus-Strong ngũ cung biến tấu theo Markov + gió nhẹ không lặp
    attachPrimeRainBed(0.045, true);
    const scale = [220.0, 246.94, 293.66, 329.63, 369.99, 440.0, 493.88, 587.33]; // D major pentatonic
    let curNote = 2;
    startLookahead(0.58, (beat, t) => {
      // Khoảng lặng tự nhiên để câu nhạc biết "thở"
      if (beat % 8 === 7 || (beat % 4 !== 0 && Math.random() < 0.34)) return;
      // Bước nhảy Markov gần nhau tạo giai điệu mượt như người gảy
      const delta = [-2, -1, -1, 1, 1, 2][(Math.random() * 6) | 0];
      curNote = Math.max(0, Math.min(scale.length - 1, curNote + delta));
      const f = scale[curNote];
      playStringNote(f, t, "harp", beat % 4 === 0 ? 0.13 : 0.095, (curNote / 7 - 0.5) * 0.75);
      if (beat % 8 === 0) {
        // Nốt trầm nền nhẹ bằng dây hạc
        const bass = scale[Math.random() < 0.5 ? 0 : 2] * 0.5;
        playStringNote(bass, t + 0.015, "harp", 0.11, -0.2);
      }
    });
  } else if (mode === "cafe") {
    // Rhodes Lo-fi Mark I ấm áp + mưa ngoài hiên rất nhẹ + biến tấu hợp âm Jazz chill
    attachPrimeRainBed(0.068, false);
    const prog = [
      { ch: [174.61, 220.0, 261.63, 329.63, 392.0], mel: [440.0, 523.25, 392.0, 329.63] }, // Fmaj9
      { ch: [164.81, 196.0, 246.94, 293.66, 392.0], mel: [493.88, 392.0, 329.63, 293.66] }, // Em7
      { ch: [146.83, 220.0, 261.63, 329.63, 349.23], mel: [440.0, 392.0, 329.63, 261.63] }, // Dm9
      { ch: [130.81, 196.0, 246.94, 293.66, 329.63], mel: [392.0, 440.0, 523.25, 392.0] },  // Cmaj9
    ];
    let bar = 0;
    startLookahead(0.54, (beat, t) => {
      const pos = beat % 8;
      if (pos === 0) {
        const p = prog[bar % prog.length];
        bar++;
        // Rải hợp âm Rhodes mềm như ngón tay đánh đàn thật
        p.ch.forEach((f, idx) => {
          playRhodesNote(f, t + idx * (0.042 + Math.random() * 0.014), 3.6, idx === 0 ? 0.046 : 0.036, (idx - 2) * 0.14);
        });
      } else if (pos === 3 || pos === 5 || pos === 6) {
        const p = prog[(bar - 1 + prog.length) % prog.length];
        if (Math.random() < 0.58) {
          const mf = p.mel[(Math.random() * p.mel.length) | 0];
          playRhodesNote(mf, t, 2.3, 0.032, (Math.random() - 0.5) * 0.55);
        }
      }
    });
  } else if (mode === "library") {
    // Kalimba gỗ Karplus-Strong mộc mạc, thưa và cực kỳ tĩnh tâm
    const kalimbaScale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];
    let idx = 3;
    startLookahead(0.66, (beat, t) => {
      if (beat % 6 === 5 || (beat % 3 !== 0 && Math.random() < 0.42)) return;
      const step = [-2, -1, 1, 1, 2][(Math.random() * 5) | 0];
      idx = Math.max(0, Math.min(kalimbaScale.length - 1, idx + step));
      playStringNote(kalimbaScale[idx], t, "kalimba", beat % 3 === 0 ? 0.145 : 0.105, (idx / 7 - 0.5) * 0.7);
      if (beat % 6 === 0 && Math.random() < 0.65) {
        const harmonyIdx = Math.max(0, idx - 2);
        playStringNote(kalimbaScale[harmonyIdx], t + 0.032, "kalimba", 0.095, -0.22);
      }
    });
  } else if (mode === "cosmos") {
    // Mưa & Đàn: Mưa 3 lớp êm dịu + nốt Guitar gỗ & Rhodes rơi thưa đầy cảm xúc
    attachPrimeRainBed(0.14, false);
    const chords = [
      [130.81, 196.0, 246.94, 329.63, 392.0],  // Cmaj9
      [220.0, 261.63, 329.63, 392.0, 493.88],  // Am9
      [174.61, 220.0, 261.63, 329.63, 440.0],  // Fmaj7
      [196.0, 246.94, 293.66, 329.63, 440.0],  // G6
    ];
    let bar = 0;
    startLookahead(0.78, (beat, t) => {
      const pos = beat % 6;
      if (pos === 0) {
        const ch = chords[bar % chords.length];
        bar++;
        playStringNote(ch[0], t, "guitar", 0.14, -0.25);
        playRhodesNote(ch[2], t + 0.08, 3.8, 0.034, 0.18);
        playRhodesNote(ch[3], t + 0.17, 3.8, 0.030, -0.14);
      } else if ((pos === 2 || pos === 4) && Math.random() < 0.68) {
        const ch = chords[(bar - 1 + chords.length) % chords.length];
        const f = ch[2 + ((Math.random() * 3) | 0)];
        playStringNote(f, t, "guitar", 0.105, (Math.random() - 0.5) * 0.65);
      }
    });
  } else if (mode === "magic") {
    // Giữ tương thích ngược nếu dữ liệu cũ lưu "magic" -> chạy Đàn hạc êm
    const scale = [246.94, 293.66, 329.63, 392.0, 440.0, 493.88, 587.33];
    let cur = 2;
    startLookahead(0.55, (beat, t) => {
      if (beat % 6 === 5) return;
      cur = Math.max(0, Math.min(scale.length - 1, cur + (Math.random() < 0.5 ? 1 : -1)));
      playStringNote(scale[cur], t, "harp", 0.115, (cur / 6 - 0.5) * 0.7);
    });
  }

  _ambCleanup = () => {
    if (schedTimer) clearInterval(schedTimer);
    try {
      const now = ctx.currentTime;
      out.gain.cancelScheduledValues(now);
      out.gain.setValueAtTime(Math.max(0.0001, out.gain.value || 0.2), now);
      out.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    } catch {}
    setTimeout(() => {
      continuousNodes.forEach((n) => {
        try { n.stop(); } catch {}
        try { n.disconnect(); } catch {}
      });
      try { dryBus.disconnect(); } catch {}
      try { wetSend.disconnect(); } catch {}
      try { reverb.disconnect(); } catch {}
      try { wetLp.disconnect(); } catch {}
      try { hp.disconnect(); } catch {}
      try { mudCut.disconnect(); } catch {}
      try { lp.disconnect(); } catch {}
      try { out.disconnect(); } catch {}
    }, 320);
  };
  syncAudioMixerGains();
  syncAmbientButtonUI();
}

function _resumeAmbientIfNeeded() {
  const mode = state?.ambientMode || "off";
  if (mode === "custom" && _customAudioEl && _customAudioEl.paused) {
    _customAudioEl.play().catch(() => {});
    return;
  }
  if (mode !== "off" && !_ambCleanup) {
    startAmbientSoundscape(mode);
  }
}

function setAmbientSoundscape(nextMode, opts = {}) {
  const valid = AMBIENT_LIST.some((x) => x.id === nextMode) ? nextMode : "off";
  if (_ambSleepFadeTimeout) {
    clearTimeout(_ambSleepFadeTimeout);
    _ambSleepFadeTimeout = 0;
    syncAudioMixerGains();
  }
  state.ambientMode = valid;
  if (valid !== "off" && state.soundEnabled === false) {
    state.soundEnabled = true;
  }
  if (valid === "off") clearAmbientSleepTimer(true);
  if (!opts.silent && typeof SFX !== "undefined" && typeof SFX.ambientToggle === "function") {
    SFX.ambientToggle(valid !== "off");
  }
  if (valid === "off") stopAmbientSoundscape();
  else startAmbientSoundscape(valid);
  syncAmbientButtonUI();
  _refreshAmbientPopoverUI();
  if (typeof saveState === "function" && !opts.skipSave) saveState();
  return getAmbientInfo(valid);
}

function cycleAmbientSoundscape() {
  const cur = state?.ambientMode || "off";
  // Nếu chưa cài file nhạc riêng thì khi bấm vòng tròn bỏ qua mục "custom" cho tiện
  const hasCustom = Boolean(state?.customAudioName || state?.customAudioUrl);
  const list = hasCustom ? AMBIENT_LIST : AMBIENT_LIST.filter((x) => x.id !== "custom");
  const idx = list.findIndex((x) => x.id === cur);
  const next = list[(idx + 1) % list.length] || list[0];
  return setAmbientSoundscape(next.id);
}
