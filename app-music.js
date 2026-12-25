/* =====================================================================
   FILE: app-music.js
   NỘI DUNG: 7 kênh nhạc nền không gian Reverb Lo-fi offline & Popover hẹn giờ ngủ
   ===================================================================== */
"use strict";

const AMBIENT_LIST = [
  { id: "off", label: "Tắt", fullLabel: "Tắt nhạc nền", icon: "♪" },
  { id: "rain", label: "Mưa đêm", fullLabel: "Mưa ngoài hiên & Piano êm", icon: "🌧" },
  { id: "cafe", label: "Lo-fi", fullLabel: "Piano Lo-fi Chill êm dịu", icon: "☕" },
  { id: "library", label: "Thư viện", fullLabel: "Piano chậm kiểu Satie yên tĩnh", icon: "🕰" },
  { id: "fireplace", label: "Acoustic", fullLabel: "Guitar gỗ đêm ấm áp", icon: "🔥" },
  { id: "forest", label: "Vườn thiền", fullLabel: "Đàn hạc & Chuông thiền êm", icon: "🍃" },
  { id: "cosmos", label: "Đêm sao", fullLabel: "Hợp âm mơ màng & Hộp nhạc", icon: "✦" },
  { id: "magic", label: "Hộp nhạc", fullLabel: "Hộp nhạc ru ngủ & Đàn hạc", icon: "✨" },
];

// =========================================================================
// NHẠC NỀN KHÔNG GIAN ĐỌC SÁCH (100% WEB AUDIO OFFLINE · 0 MB · SIÊU NHẸ PIN)
// 7 kênh: Mưa hiên (rain) · Lò sưởi (fireplace) · Chuông gió (forest) · Đêm sao (cosmos)
//         Cà phê Lo-fi (cafe) · Thư viện cổ (library) · Phép thuật (magic)
// =========================================================================
let _ambActiveMode = "off";
let _ambCleanup = null;
let _ambLoopBufCache = null;
let _ambSleepEndAt = 0;
let _ambSleepMinutes = 0;
let _ambSleepInterval = 0;
let _ambSleepFadeTimeout = 0;
let _ambPopEl = null;
let _ambPopOutsideHandler = null;
let _ambPopKeyHandler = null;
let _ambVolSaveTimer = 0;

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
    if ((state?.ambientMode || "off") !== "off" && audioCtx && ambientBus && audioCtx.state === "running") {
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
  width: min(312px, calc(100vw - 24px));
  padding: 12px;
  border-radius: 16px;
  background: var(--card, rgba(255, 255, 255, 0.96));
  color: var(--text, #1f2937);
  border: 1px solid var(--border, rgba(128, 128, 128, 0.24));
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.22);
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
  margin-bottom: 11px;
}
.ts-amb-ch {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 7px 9px;
  border-radius: 10px;
  border: 1px solid var(--border, rgba(128, 128, 128, 0.22));
  background: rgba(128, 128, 128, 0.06);
  color: inherit;
  font: inherit;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  text-align: left;
  transition: transform 0.1s ease, background 0.15s ease, border-color 0.15s ease;
}
.ts-amb-ch:active { transform: scale(0.97); }
.ts-amb-ch.is-active {
  background: var(--accent, #6366f1);
  border-color: var(--accent, #6366f1);
  color: #fff;
}
.ts-amb-sec {
  padding-top: 9px;
  margin-top: 9px;
  border-top: 1px solid var(--border, rgba(128, 128, 128, 0.18));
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
  accent-color: var(--accent, #6366f1);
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
  border: 1px solid var(--border, rgba(128, 128, 128, 0.22));
  background: rgba(128, 128, 128, 0.07);
  color: inherit;
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}
.ts-amb-tbtn.is-active {
  background: var(--accent, #6366f1);
  border-color: var(--accent, #6366f1);
  color: #fff;
}
`;
  (document.head || document.documentElement).appendChild(st);
}

function _positionAmbientPopover(pop, anchorBtn) {
  if (!pop || !anchorBtn) return;
  const r = anchorBtn.getBoundingClientRect();
  const pr = pop.getBoundingClientRect();
  const w = pr.width || 300;
  const h = pr.height || 300;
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
    (item) => `<button type="button" class="ts-amb-ch" data-amb-id="${item.id}"><span>${item.icon}</span><span>${item.label}</span></button>`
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
      <span>🎧 Menu Không Gian Đọc Sách</span>
      <button type="button" class="ts-amb-close" aria-label="Đóng">✕</button>
    </div>
    <div class="ts-amb-grid">${chHtml}</div>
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

  pop.querySelectorAll("[data-amb-id]").forEach((el) => {
    el.addEventListener("click", () => {
      const id = el.getAttribute("data-amb-id") || "off";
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

function _getSoftNoiseLoopBuffer(ctx) {
  if (_ambLoopBufCache && _ambLoopBufCache.sampleRate === ctx.sampleRate) return _ambLoopBufCache;
  const secs = 6;
  const len = ctx.sampleRate * secs;
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let chIdx = 0; chIdx < 2; chIdx++) {
    const ch = buf.getChannelData(chIdx);
    let seed = (0x5241494e + chIdx * 0x9e3779b9) >>> 0;
    let last = 0;
    let lp = 0;
    for (let i = 0; i < len; i++) {
      seed = (seed + 0x6d2b79f5) >>> 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      const white = (((t ^ (t >>> 14)) >>> 0) / 4294967296) * 2 - 1;
      // Smooth velvet pink-ish noise (zero harsh high hiss, zero DC drift)
      last = (last + 0.045 * white) / 1.045;
      lp = lp * 0.72 + (last * 1.9 + white * 0.08) * 0.28;
      ch[i] = Math.max(-0.85, Math.min(0.85, lp));
    }
    const cf = Math.floor(ctx.sampleRate * 0.35);
    for (let i = 0; i < cf; i++) {
      const a = i / cf;
      const tail = ch[len - cf + i];
      ch[i] = ch[i] * a + tail * (1 - a);
    }
  }
  _ambLoopBufCache = buf;
  return buf;
}

let _ambReverbBufCache = null;
function _getChillReverbBuffer(ctx) {
  if (_ambReverbBufCache && _ambReverbBufCache.sampleRate === ctx.sampleRate) return _ambReverbBufCache;
  const dur = 2.6;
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
      const env = Math.pow(1 - i / len, 2.75);
      // Warm silky velvet hall tail (smoothed to remove metallic high ring)
      lp = lp * 0.78 + white * 0.22;
      const pre = i < ctx.sampleRate * 0.018 ? (i / (ctx.sampleRate * 0.018)) : 1;
      ch[i] = lp * env * pre * 0.55;
    }
  }
  _ambReverbBufCache = buf;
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
  btn.title = active
    ? `Không gian đọc sách: ${info.fullLabel}${rem > 0 ? ` (tắt sau ${rem}p)` : ""} · Bấm để đổi kênh, nhấn giữ / chuột phải để chỉnh`
    : "Bật âm thanh không gian đọc sách (nhấn giữ / chuột phải để mở bảng chỉnh)";
  const lbl = document.getElementById("ambientQuickLabel");
  if (lbl) {
    lbl.textContent = active
      ? (rem > 0 ? `${info.label} · ${rem}p` : info.label)
      : (rem > 0 ? `· ${rem}p` : "");
  }
}

function stopAmbientSoundscape() {
  if (_ambCleanup) {
    const fn = _ambCleanup;
    _ambCleanup = null;
    try { fn(); } catch {}
  }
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
  const ctx = ensureAudioCtx(true);
  if (!ctx) return;

  _ambActiveMode = mode;
  const dest = getAmbientDest(ctx);

  // Master studio warmth chain: loại bỏ hoàn toàn ù trầm (<105Hz) và chói gắt (>2100Hz)
  const out = ctx.createGain();
  out.gain.setValueAtTime(0.0001, ctx.currentTime);
  out.gain.linearRampToValueAtTime(1.0, ctx.currentTime + 1.0);

  const masterHp = ctx.createBiquadFilter();
  masterHp.type = "highpass";
  masterHp.frequency.value = 105;
  masterHp.Q.value = 0.65;

  const masterLp = ctx.createBiquadFilter();
  masterLp.type = "lowpass";
  masterLp.frequency.value = 2050;
  masterLp.Q.value = 0.65;

  // Bus khô + Reverb phòng gỗ stereo siêu mượt (tạo cảm giác nhạc Lo-fi / Studio thật, không bao giờ khô gắt)
  const dryBus = ctx.createGain();
  dryBus.gain.value = 0.56;
  const wetSend = ctx.createGain();
  wetSend.gain.value = 0.58;
  const reverb = ctx.createConvolver();
  reverb.buffer = _getChillReverbBuffer(ctx);
  const wetLp = ctx.createBiquadFilter();
  wetLp.type = "lowpass";
  wetLp.frequency.value = 1850;

  dryBus.connect(masterHp);
  wetSend.connect(reverb);
  reverb.connect(wetLp);
  wetLp.connect(masterHp);
  masterHp.connect(masterLp);
  masterLp.connect(out);
  out.connect(dest);

  const nodes = [];
  const timers = [];
  let intervalId = 0;
  const hasPan = typeof ctx.createStereoPanner === "function";

  const routeVoice = (node, pan = 0, reverbAmt = 1.0) => {
    let target = node;
    if (hasPan && Math.abs(pan) > 0.01) {
      const p = ctx.createStereoPanner();
      p.pan.value = Math.max(-0.75, Math.min(0.75, pan));
      node.connect(p);
      target = p;
    }
    target.connect(dryBus);
    if (reverbAmt > 0.01) {
      if (reverbAmt >= 0.99) {
        target.connect(wetSend);
      } else {
        const sg = ctx.createGain();
        sg.gain.value = reverbAmt;
        target.connect(sg);
        sg.connect(wetSend);
      }
    }
  };

  // Nhạc cụ 1: Felt Piano ấm (2 sine lệch nhẹ tạo độ dày tự nhiên + búa nỉ mềm)
  const playFeltPiano = (freq, startAt, dur = 3.8, vel = 0.032, pan = 0) => {
    const o1 = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    const oH = ctx.createOscillator();
    const g = ctx.createGain();
    const gH = ctx.createGain();
    const lp = ctx.createBiquadFilter();

    o1.type = "sine";
    o2.type = "sine";
    oH.type = "triangle";
    o1.frequency.setValueAtTime(freq, startAt);
    o2.frequency.setValueAtTime(freq * 1.0018, startAt);
    oH.frequency.setValueAtTime(freq * 2.0, startAt);

    lp.type = "lowpass";
    lp.frequency.setValueAtTime(Math.min(1750, freq * 3.4), startAt);
    lp.frequency.exponentialRampToValueAtTime(Math.max(520, freq * 1.45), startAt + Math.min(1.6, dur * 0.5));
    lp.Q.value = 0.6;

    const atk = 0.042;
    g.gain.setValueAtTime(0.0001, startAt);
    g.gain.linearRampToValueAtTime(vel, startAt + atk);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0001, vel * 0.34), startAt + dur * 0.38);
    g.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);

    gH.gain.setValueAtTime(0.0001, startAt);
    gH.gain.linearRampToValueAtTime(vel * 0.14, startAt + 0.028);
    gH.gain.exponentialRampToValueAtTime(0.0001, startAt + Math.min(0.45, dur * 0.2));

    o1.connect(lp);
    o2.connect(lp);
    oH.connect(gH);
    gH.connect(lp);
    lp.connect(g);
    routeVoice(g, pan, 1.0);

    o1.start(startAt);
    o2.start(startAt);
    oH.start(startAt);
    const stopAt = startAt + dur + 0.06;
    o1.stop(stopAt);
    o2.stop(stopAt);
    oH.stop(startAt + Math.min(0.55, dur * 0.25) + 0.05);
  };

  // Nhạc cụ 2: Guitar dây nylon / Đàn hạc êm ấm
  const playNylonPluck = (freq, startAt, dur = 2.6, vel = 0.028, pan = 0) => {
    const o1 = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    const g1 = ctx.createGain();
    const g2 = ctx.createGain();
    const lp = ctx.createBiquadFilter();

    o1.type = "sine";
    o2.type = "triangle";
    o1.frequency.setValueAtTime(freq, startAt);
    o2.frequency.setValueAtTime(freq * 2.0, startAt);

    lp.type = "lowpass";
    lp.frequency.setValueAtTime(Math.min(1650, freq * 3.8), startAt);
    lp.frequency.exponentialRampToValueAtTime(Math.max(460, freq * 1.3), startAt + 0.7);

    g1.gain.setValueAtTime(0.0001, startAt);
    g1.gain.linearRampToValueAtTime(vel, startAt + 0.018);
    g1.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);

    g2.gain.setValueAtTime(0.0001, startAt);
    g2.gain.linearRampToValueAtTime(vel * 0.18, startAt + 0.012);
    g2.gain.exponentialRampToValueAtTime(0.0001, startAt + dur * 0.32);

    o1.connect(g1);
    o2.connect(g2);
    g1.connect(lp);
    g2.connect(lp);
    routeVoice(lp, pan, 0.95);

    o1.start(startAt);
    o2.start(startAt);
    o1.stop(startAt + dur + 0.05);
    o2.stop(startAt + dur * 0.38 + 0.05);
  };

  // Nhạc cụ 3: Hộp nhạc / Kalimba ngọt dịu (tần số trung-ấm, tuyệt đối không chói)
  const playSoftBell = (freq, startAt, dur = 3.0, vel = 0.022, pan = 0) => {
    const o1 = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    const g1 = ctx.createGain();
    const g2 = ctx.createGain();
    o1.type = "sine";
    o2.type = "sine";
    o1.frequency.setValueAtTime(freq, startAt);
    o2.frequency.setValueAtTime(freq * 2.0, startAt);

    g1.gain.setValueAtTime(0.0001, startAt);
    g1.gain.linearRampToValueAtTime(vel, startAt + 0.026);
    g1.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);

    g2.gain.setValueAtTime(0.0001, startAt);
    g2.gain.linearRampToValueAtTime(vel * 0.11, startAt + 0.018);
    g2.gain.exponentialRampToValueAtTime(0.0001, startAt + dur * 0.36);

    o1.connect(g1);
    o2.connect(g2);
    routeVoice(g1, pan, 1.0);
    routeVoice(g2, pan, 1.0);

    o1.start(startAt);
    o2.start(startAt);
    o1.stop(startAt + dur + 0.05);
    o2.stop(startAt + dur * 0.4 + 0.05);
  };

  // Nhạc cụ 4: Hợp âm mây thở chậm (nở êm rồi tắt hẳn về im lặng — KHÔNG bao giờ ù liên tục!)
  const playBreathChord = (freqs, startAt, dur = 5.4, vel = 0.015) => {
    freqs.forEach((f, idx) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(f, startAt);
      g.gain.setValueAtTime(0.0001, startAt);
      g.gain.linearRampToValueAtTime(vel, startAt + dur * 0.38);
      g.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);
      o.connect(g);
      routeVoice(g, (idx - (freqs.length - 1) / 2) * 0.25, 1.0);
      o.start(startAt);
      o.stop(startAt + dur + 0.08);
    });
  };

  const sched = (fn, ms) => {
    const id = setTimeout(() => {
      if (_ambActiveMode !== mode || !audioCtx || audioCtx.state !== "running") return;
      fn();
    }, ms);
    timers.push(id);
    return id;
  };

  if (mode === "rain") {
    // Mưa ngoài hiên & Piano êm: tiếng mưa mịn nghe qua khung cửa sổ ấm áp (280–1150Hz, cực êm, 0 tiếng xì gắt, 0 tiếng ù) + hợp âm piano thoảng
    const src = ctx.createBufferSource();
    src.buffer = _getSoftNoiseLoopBuffer(ctx);
    src.loop = true;
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 280;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 1150;
    lp.Q.value = 0.55;
    const rg = ctx.createGain();
    rg.gain.value = 0.085;
    src.connect(hp);
    hp.connect(lp);
    lp.connect(rg);
    routeVoice(rg, 0, 0.35);
    src.start();
    nodes.push(src);

    const chords = [
      [220.0, 261.63, 329.63, 493.88], // Am9
      [174.61, 261.63, 329.63, 440.0], // Fmaj7
      [196.0, 261.63, 329.63, 392.0],  // C/G
      [196.0, 246.94, 329.63, 392.0],  // G6
    ];
    let step = 0;
    const playBar = () => {
      const now = ctx.currentTime + 0.04;
      const ch = chords[step++ % chords.length];
      ch.forEach((f, i) => playFeltPiano(f, now + i * 0.14, 4.8, 0.022, (i - 1.5) * 0.22));
    };
    sched(playBar, 600);
    intervalId = setInterval(() => {
      if (document.hidden || !audioCtx || audioCtx.state !== "running") return;
      playBar();
    }, 5600);
  } else if (mode === "cafe") {
    // Piano Lo-fi Chill: vòng hợp âm Studio Ghibli / Lo-fi ấm mềm + giai điệu ngũ cung chậm rãi trong phòng vang
    const prog = [
      { ch: [174.61, 261.63, 329.63, 392.0], mel: [523.25, 440.0, 392.0] },   // Fmaj9
      { ch: [164.81, 246.94, 293.66, 392.0], mel: [493.88, 392.0, 329.63] },  // Em7
      { ch: [146.83, 220.0, 261.63, 329.63], mel: [440.0, 392.0, 329.63] },   // Dm9
      { ch: [130.81, 196.0, 246.94, 329.63], mel: [392.0, 440.0, 523.25] },   // Cmaj9
    ];
    let bar = 0;
    const playCafeBar = () => {
      const now = ctx.currentTime + 0.05;
      const p = prog[bar++ % prog.length];
      p.ch.forEach((f, i) => {
        playFeltPiano(f, now + i * 0.11, 4.1, i === 0 ? 0.028 : 0.024, (i - 1.5) * 0.2);
      });
      // Giai điệu nhẹ nhàng rơi trên nhịp chậm
      playFeltPiano(p.mel[0], now + 1.05, 2.8, 0.023, 0.18);
      if (bar % 2 === 1) {
        playFeltPiano(p.mel[1], now + 2.15, 2.5, 0.019, -0.14);
        playFeltPiano(p.mel[2], now + 3.05, 2.6, 0.020, 0.12);
      } else {
        playFeltPiano(p.mel[2], now + 2.45, 2.8, 0.020, -0.12);
      }
    };
    playCafeBar();
    intervalId = setInterval(() => {
      if (document.hidden || !audioCtx || audioCtx.state !== "running") return;
      playCafeBar();
    }, 4300);
  } else if (mode === "library") {
    // Thư viện yên tĩnh: Piano chậm kiểu Gymnopédie (Erik Satie) — nhẹ tênh, lắng đọng, không đồng hồ tích tắc gây khó chịu
    const bars = [
      { bass: 196.0, chord: [293.66, 369.99, 493.88], top: 587.33 }, // Gmaj7
      { bass: 146.83, chord: [261.63, 329.63, 440.0], top: 523.25 }, // Dmaj7 color
      { bass: 164.81, chord: [246.94, 329.63, 392.0], top: 493.88 }, // Em7
      { bass: 220.0, chord: [293.66, 369.99, 440.0], top: 554.37 },  // A6
    ];
    let step = 0;
    const playSatieBar = () => {
      const now = ctx.currentTime + 0.05;
      const b = bars[step++ % bars.length];
      playFeltPiano(b.bass, now, 3.6, 0.026, -0.18);
      b.chord.forEach((f, i) => playFeltPiano(f, now + 1.12 + i * 0.04, 3.2, 0.020, (i - 1) * 0.18));
      if (step % 2 === 0) {
        playFeltPiano(b.top, now + 2.24, 3.0, 0.019, 0.22);
      }
    };
    playSatieBar();
    intervalId = setInterval(() => {
      if (document.hidden || !audioCtx || audioCtx.state !== "running") return;
      playSatieBar();
    }, 3600);
  } else if (mode === "fireplace") {
    // Guitar gỗ đêm ấm: rải dây guitar nylon chậm rãi ấm áp trong phòng gỗ (0 tiếng nổ lách tách khó chịu)
    const patterns = [
      [196.0, 246.94, 293.66, 369.99, 493.88, 369.99], // Gmaj7
      [164.81, 246.94, 293.66, 392.0, 493.88, 392.0],  // Em7
      [130.81, 196.0, 246.94, 329.63, 392.0, 329.63],  // Cmaj7
      [146.83, 220.0, 293.66, 369.99, 440.0, 369.99],  // D6
    ];
    let bar = 0;
    const playGuitarBar = () => {
      const now = ctx.currentTime + 0.05;
      const pat = patterns[bar++ % patterns.length];
      pat.forEach((f, i) => {
        playNylonPluck(f, now + i * 0.62, 2.8, i === 0 ? 0.029 : 0.022, (i - 2.5) * 0.12);
      });
    };
    playGuitarBar();
    intervalId = setInterval(() => {
      if (document.hidden || !audioCtx || audioCtx.state !== "running") return;
      playGuitarBar();
    }, 3900);
  } else if (mode === "forest") {
    // Vườn thiền: đàn hạc & kalimba ngũ cung ấm áp (293–659Hz, không tiếng chim chói gắt)
    const zenPhrases = [
      [293.66, 369.99, 440.0, 587.33],
      [329.63, 440.0, 493.88, 659.25],
      [246.94, 369.99, 440.0, 587.33],
      [293.66, 329.63, 440.0, 493.88],
    ];
    let step = 0;
    const playZenBar = () => {
      const now = ctx.currentTime + 0.05;
      const ph = zenPhrases[step++ % zenPhrases.length];
      playNylonPluck(ph[0], now, 3.4, 0.026, -0.28);
      playSoftBell(ph[1], now + 0.85, 3.2, 0.021, 0.22);
      playNylonPluck(ph[2], now + 1.85, 3.2, 0.022, -0.15);
      playSoftBell(ph[3], now + 2.85, 3.6, 0.019, 0.30);
    };
    playZenBar();
    intervalId = setInterval(() => {
      if (document.hidden || !audioCtx || audioCtx.state !== "running") return;
      playZenBar();
    }, 4400);
  } else if (mode === "cosmos") {
    // Đêm sao mơ màng: hợp âm thở nở chậm rồi lắng xuống im lặng + hộp nhạc kalimba dịu nhẹ
    const skyBars = [
      { pad: [261.63, 329.63, 392.0, 493.88], stars: [587.33, 659.25] }, // Cmaj9
      { pad: [220.0, 261.63, 329.63, 493.88], stars: [523.25, 659.25] }, // Am9
      { pad: [174.61, 261.63, 329.63, 440.0], stars: [523.25, 587.33] }, // Fmaj7
      { pad: [196.0, 293.66, 329.63, 440.0], stars: [493.88, 587.33] },  // G6sus
    ];
    let step = 0;
    const playSkyBar = () => {
      const now = ctx.currentTime + 0.06;
      const b = skyBars[step++ % skyBars.length];
      playBreathChord(b.pad, now, 5.4, 0.014);
      playSoftBell(b.stars[0], now + 1.5, 3.6, 0.019, -0.32);
      playSoftBell(b.stars[1], now + 3.1, 3.8, 0.017, 0.32);
    };
    playSkyBar();
    intervalId = setInterval(() => {
      if (document.hidden || !audioCtx || audioCtx.state !== "running") return;
      playSkyBar();
    }, 5800);
  } else if (mode === "magic") {
    // Hộp nhạc ru ngủ & Đàn hạc (nhịp valse 3/4 êm ái kiểu Ghibli, âm vực ngọt dịu 246–784Hz)
    const waltz = [
      [164.81, 246.94, 329.63, 392.0, 493.88, 659.25], // Em9
      [130.81, 196.0, 261.63, 329.63, 493.88, 587.33], // Cmaj9
      [196.0, 246.94, 293.66, 392.0, 493.88, 739.99],  // Gmaj7
      [146.83, 220.0, 293.66, 369.99, 493.88, 587.33], // D6
    ];
    let step = 0;
    const playWaltzBar = () => {
      const now = ctx.currentTime + 0.05;
      const w = waltz[step++ % waltz.length];
      playNylonPluck(w[0], now, 3.4, 0.025, -0.22);
      playNylonPluck(w[1], now + 0.58, 2.8, 0.020, 0.14);
      playNylonPluck(w[2], now + 1.16, 2.8, 0.020, -0.10);
      playSoftBell(w[4], now + 1.74, 3.0, 0.020, 0.25);
      playSoftBell(w[5], now + 2.32, 3.2, 0.018, -0.20);
      playSoftBell(w[3], now + 2.90, 2.9, 0.017, 0.12);
    };
    playWaltzBar();
    intervalId = setInterval(() => {
      if (document.hidden || !audioCtx || audioCtx.state !== "running") return;
      playWaltzBar();
    }, 3650);
  }

  _ambCleanup = () => {
    if (intervalId) clearInterval(intervalId);
    timers.forEach((id) => clearTimeout(id));
    timers.length = 0;
    try {
      const now = ctx.currentTime;
      out.gain.cancelScheduledValues(now);
      out.gain.setValueAtTime(Math.max(0.0001, out.gain.value || 0.2), now);
      out.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    } catch {}
    setTimeout(() => {
      nodes.forEach((n) => {
        try { n.stop(); } catch {}
        try { n.disconnect(); } catch {}
      });
      try { dryBus.disconnect(); } catch {}
      try { wetSend.disconnect(); } catch {}
      try { reverb.disconnect(); } catch {}
      try { masterHp.disconnect(); } catch {}
      try { masterLp.disconnect(); } catch {}
      try { out.disconnect(); } catch {}
    }, 320);
  };
  syncAudioMixerGains();
  syncAmbientButtonUI();
}

function _resumeAmbientIfNeeded() {
  const mode = state?.ambientMode || "off";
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
  if (!opts.silent) SFX.ambientToggle(valid !== "off");
  if (valid === "off") {
    stopAmbientSoundscape();
    clearAmbientSleepTimer(false);
  } else {
    startAmbientSoundscape(valid);
  }
  syncAmbientButtonUI();
  _refreshAmbientPopoverUI();
  if (typeof saveState === "function" && !opts.skipSave) saveState();
  return getAmbientInfo(valid);
}

function cycleAmbientSoundscape() {
  const cur = state?.ambientMode || "off";
  const idx = AMBIENT_LIST.findIndex((x) => x.id === cur);
  const next = AMBIENT_LIST[(idx + 1) % AMBIENT_LIST.length] || AMBIENT_LIST[0];
  return setAmbientSoundscape(next.id);
}
