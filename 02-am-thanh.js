/* =====================================================================
   FILE: 02-am-thanh.js
   NỘI DUNG: Toàn bộ âm thanh (tiếng bấm, tiếng mèo, giọng nhân vật)
   (Tách từ core.js — thứ tự nạp trong index.html quan trọng, đừng đảo)
   ===================================================================== */
"use strict";

// ============================
// HỆ THỐNG ÂM THANH CỐ ĐỊNH TỪNG MỤC (100% KHÔNG RANDOM · KHÔNG CHỒNG TIẾNG)
// - Bộ đệm nhiễu cố định bằng PRNG có seed -> bấm 100 lần kêu chuẩn y hệt nhau
// - Mỗi mục (4 Tab, Mở sách, Rút kệ, Lọc chip, Lưu, Đóng, Xoá, Chụp bìa) có âm thanh riêng
// - Cố định âm sắc chuẩn xác cho từng khu vực theo FIXED_SOUND_MAP
// ============================
let audioCtx = null;
let masterBus = null;
let sfxBus = null;
let catBus = null;
let ambientBus = null;
let lastSfxAt = 0;
let lastSliderTickAt = 0;
const detBufferCache = new Map();

const AUDIO_PACK_LIST = [
  { id: "auto", label: "Tự động theo chủ đề" },
  { id: "classic", label: "Giấy & Gỗ mộc" },
  { id: "glass", label: "Pha lê & Giọt nước" },
  { id: "emboss", label: "Đồng thau & Nhung" },
  { id: "manga", label: "Mực G-Pen & Comic" },
  { id: "scifi", label: "Star Wars (Saber & Holo)" },
  { id: "wizard", label: "Hogwarts (Celesta & Đũa phép)" },
  { id: "lotr", label: "Trung Địa (Hạc Tiên & Sáo Shire)" },
  { id: "chiikawa", label: "Chiikawa (Anime Cute)" },
];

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

function getActiveAudioSurface() {
  const pref = state?.audioTheme || "auto";
  if (pref && pref !== "auto") return pref;
  return typeof getUiSurfaceId === "function" ? getUiSurfaceId() : "classic";
}
function isSciFiAudioActive() {
  return getActiveAudioSurface() === "scifi";
}
function isMangaAudioActive() {
  return getActiveAudioSurface() === "manga";
}
function isGlassAudioActive() {
  return getActiveAudioSurface() === "glass";
}
function isEmbossAudioActive() {
  return getActiveAudioSurface() === "emboss";
}
function triggerHaptic(kind = "light") {
  if (state?.hapticsEnabled === false) return;
  if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function") return;
  try {
    if (kind === "heavy") navigator.vibrate([14, 24, 12]);
    else if (kind === "medium") navigator.vibrate(11);
    else if (kind === "celebrate") navigator.vibrate([10, 18, 10, 18, 16]);
    else navigator.vibrate(6);
  } catch {}
}
function getSfxDest(ctx) {
  return sfxBus || masterBus || ctx.destination;
}
function getCatDest(ctx) {
  return catBus || masterBus || ctx.destination;
}
function getAmbientDest(ctx) {
  return ambientBus || masterBus || ctx.destination;
}
function getAudioDest(ctx, toCat = false) {
  return toCat ? getCatDest(ctx) : getSfxDest(ctx);
}
function syncAudioMixerGains() {
  if (!audioCtx) return;
  const now = audioCtx.currentTime;
  const mVol = state?.soundEnabled === false ? 0 : Math.max(0, Math.min(1.4, Number(state?.masterVolume ?? 1.0)));
  const sVol = Math.max(0, Math.min(1.4, Number(state?.sfxVolume ?? 1.0)));
  const cVol = state?.catSoundEnabled === false ? 0 : Math.max(0, Math.min(1.4, Number(state?.catVolume ?? 1.0)));
  const aVol = Math.max(0, Math.min(1.2, Number(state?.ambientVolume ?? 0.55)));
  try {
    if (masterBus) masterBus.gain.setTargetAtTime(mVol, now, 0.025);
    if (sfxBus) sfxBus.gain.setTargetAtTime(sVol, now, 0.025);
    if (catBus) catBus.gain.setTargetAtTime(cVol, now, 0.025);
    if (ambientBus) ambientBus.gain.setTargetAtTime(aVol * 0.58, now, 0.045);
  } catch {}
}
// Gán CỐ ĐỊNH 100% âm thanh cho từng thanh / khu vực (không random, không cần chỉnh tay)
const FIXED_SOUND_MAP = {
  tabs: "marble",      // 4 Tab đáy (mỗi tab 1 cao độ riêng cố định)
  group: "console",    // Thanh Tất cả / Truyện / Sách (Switch Snap siêu mượt)
  filter: "tactile",   // Thanh chip lọc loại, NXB, Lưới/Dòng/Kệ, %CK (Tactile giòn nhẹ)
  book: "marble",      // Mở thẻ sách / mục / tập
  shelf: "paper",      // Rút sách trên Kệ (lật giấy + gỗ)
  save: "marble",      // Lưu & thêm tập (+T.x)
  close: "marble",     // Đóng bảng / quay lại
  del: "tactile",      // Xoá & hoàn tác
  camera: "watch",     // Chụp bìa AI (màn trập máy ảnh)
};
function markSfx() {
  lastSfxAt = performance.now();
}
function isSoundOn() {
  return state.soundEnabled !== false;
}
function isCatSoundOn() {
  return isSoundOn() && state.catSoundEnabled !== false;
}
function runWithAudioCtx(fn) {
  const ctx = ensureAudioCtx();
  if (!ctx) return;
  if (ctx.state === "running") {
    fn(ctx);
  } else {
    ctx.resume().then(() => {
      if (ctx.state === "running") fn(ctx);
    }).catch(() => {});
  }
}
// Giọng mèo chibi siêu mềm & cute (kiểu game Neko Atsume / Animal Crossing — trong trẻo, êm tai, không bị rè điện tử)
function playCatMeowVoice(opts = {}) {
  if (!isCatSoundOn()) return;
  runWithAudioCtx((ctx) => {
    try {
      const now = ctx.currentTime + (opts.delay || 0);
      const dur = opts.dur || 0.36;
      const fStart = opts.fStart || 580;
      const fPeak = opts.fPeak || 980;
      const fEnd = opts.fEnd || 720;
      const peakAt = opts.peakAt || 0.42;
      const gain = opts.gain || 0.125;
      const tPeak = now + dur * peakAt;
      const tEnd = now + dur;

      // 2 sine mềm mại (nền + 1 hoạ âm nhẹ) -> nghe trong trẻo, ngọt, không bao giờ ra tiếng vịt/kèn
      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      o1.type = "sine";
      o2.type = "sine";

      o1.frequency.setValueAtTime(fStart, now);
      o1.frequency.exponentialRampToValueAtTime(Math.max(220, fPeak), tPeak);
      o1.frequency.exponentialRampToValueAtTime(Math.max(180, fEnd), tEnd);

      o2.frequency.setValueAtTime(fStart * 2, now);
      o2.frequency.exponentialRampToValueAtTime(Math.max(440, fPeak * 2), tPeak);
      o2.frequency.exponentialRampToValueAtTime(Math.max(360, fEnd * 2), tEnd);

      // Rung nhẹ tự nhiên ở cuối âm
      const vibDepth = opts.vibDepth ?? 7;
      if (vibDepth > 0) {
        const vib = ctx.createOscillator();
        const vibG = ctx.createGain();
        vib.type = "sine";
        vib.frequency.value = opts.vibHz ?? 6.2;
        vibG.gain.setValueAtTime(0, now);
        vibG.gain.linearRampToValueAtTime(vibDepth, tPeak);
        vibG.gain.linearRampToValueAtTime(0, tEnd);
        vib.connect(vibG);
        vibG.connect(o1.frequency);
        vib.start(now);
        vib.stop(tEnd + 0.02);
      }

      const g1 = ctx.createGain();
      g1.gain.value = 1.0;
      const g2 = ctx.createGain();
      g2.gain.value = opts.breathy ? 0.06 : 0.14;

      const outG = ctx.createGain();
      outG.gain.setValueAtTime(0.0001, now);
      outG.gain.linearRampToValueAtTime(gain, now + Math.min(0.055, dur * 0.22));
      outG.gain.setValueAtTime(gain * 0.85, now + dur * 0.65);
      outG.gain.exponentialRampToValueAtTime(0.0001, tEnd);

      o1.connect(g1);
      o2.connect(g2);
      g1.connect(outG);
      g2.connect(outG);
      outG.connect(getCatDest(ctx));

      o1.start(now);
      o2.start(now);
      o1.stop(tEnd + 0.03);
      o2.stop(tEnd + 0.03);
    } catch {}
  });
}
// Khôi phục đúng tiếng "gr gr" trầm ấm rung cổ họng lúc xoa đầu (có thêm hoạ âm nhẹ để nghe rõ trên loa iPhone)
function playCatPurrVoice(duration = 0.6, delay = 0) {
  if (!isCatSoundOn()) return;
  runWithAudioCtx((ctx) => {
    try {
      const now = ctx.currentTime + delay;
      const dur = Math.max(0.32, duration);
      const tEnd = now + dur;

      const osc = ctx.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(54, now);
      osc.frequency.linearRampToValueAtTime(48, tEnd);

      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 215;
      lp.Q.value = 1.35;

      const lfo = ctx.createOscillator();
      lfo.type = "sine";
      lfo.frequency.value = 23;
      const lfoDepth = ctx.createGain();
      lfoDepth.gain.value = 0.022;

      const amp = ctx.createGain();
      amp.gain.setValueAtTime(0.0001, now);
      amp.gain.linearRampToValueAtTime(0.042, now + 0.08);
      amp.gain.setValueAtTime(0.038, now + Math.max(0.14, dur - 0.14));
      amp.gain.exponentialRampToValueAtTime(0.0001, tEnd);

      lfo.connect(lfoDepth);
      lfoDepth.connect(amp.gain);

      osc.connect(lp);
      lp.connect(amp);
      amp.connect(getCatDest(ctx));

      osc.start(now);
      lfo.start(now);
      osc.stop(tEnd + 0.03);
      lfo.stop(tEnd + 0.03);
    } catch {}
  });
}
// =========================================================================
// ÂM THANH NHÂN VẬT ANIME CHIIKAWA (ĐƠN ÂM CHỐNG ĐÈ TIẾNG + KHÔNG TIẾNG NÓI!)
// Mọi âm thanh nhân vật chạy qua kênh đơn âm có fade-out 12ms -> không bao giờ chồng chéo/đè nhau!
// =========================================================================
function isChiikawaAudioActive() {
  return getActiveAudioSurface() === "chiikawa";
}
let _ckActiveVoices = [];
let _ckVoiceBusyUntilMs = 0;
let _lastCkTriggerKey = "";
let _lastCkTriggerAt = 0;
function _stopActiveCkVoices(ctx) {
  if (!ctx || !_ckActiveVoices.length) return;
  const now = ctx.currentTime;
  for (let i = 0; i < _ckActiveVoices.length; i++) {
    const v = _ckActiveVoices[i];
    try {
      if (v.gain && v.gain.gain) {
        v.gain.gain.cancelScheduledValues(now);
        v.gain.gain.setValueAtTime(Math.max(0.0001, v.gain.gain.value || 0.01), now);
        v.gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.012);
      }
      if (v.osc) {
        v.osc.forEach((o) => {
          try { o.stop(now + 0.015); } catch {}
        });
      }
    } catch {}
  }
  _ckActiveVoices = [];
}
function playChiikawaChirp(opts = {}) {
  if (!isCatSoundOn()) return;
  runWithAudioCtx((ctx) => {
    try {
      const delay = opts.delay || 0;
      const now = ctx.currentTime + delay;
      const dur = Math.max(0.055, opts.dur || 0.16);
      const fStart = opts.fStart || 840;
      const fPeak = opts.fPeak || 1260;
      const fEnd = opts.fEnd || 960;
      const peakAt = opts.peakAt ?? 0.42;
      const gain = opts.gain ?? 0.095;
      const tPeak = now + dur * peakAt;
      const tEnd = now + dur;

      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      o1.type = opts.wave || "sine";
      o2.type = "triangle";

      o1.frequency.setValueAtTime(fStart, now);
      o1.frequency.exponentialRampToValueAtTime(Math.max(180, fPeak), tPeak);
      o1.frequency.exponentialRampToValueAtTime(Math.max(160, fEnd), tEnd);

      o2.frequency.setValueAtTime(fStart * 2, now);
      o2.frequency.exponentialRampToValueAtTime(Math.max(360, fPeak * 2), tPeak);
      o2.frequency.exponentialRampToValueAtTime(Math.max(320, fEnd * 2), tEnd);

      const oscList = [o1, o2];
      const vibDepth = opts.vibDepth ?? 0;
      if (vibDepth > 0) {
        const vib = ctx.createOscillator();
        const vibG = ctx.createGain();
        vib.type = "sine";
        vib.frequency.value = opts.vibHz ?? 14;
        vibG.gain.setValueAtTime(0, now);
        vibG.gain.linearRampToValueAtTime(vibDepth, tPeak);
        vibG.gain.linearRampToValueAtTime(0, tEnd);
        vib.connect(vibG);
        vibG.connect(o1.frequency);
        vib.start(now);
        vib.stop(tEnd + 0.02);
        oscList.push(vib);
      }

      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = opts.lpFreq || 2450;
      lp.Q.value = 0.85;

      const g1 = ctx.createGain();
      g1.gain.value = 1.0;
      const g2 = ctx.createGain();
      g2.gain.value = opts.warmth ?? 0.12;

      const outG = ctx.createGain();
      const atk = Math.min(0.026, dur * 0.22);
      outG.gain.setValueAtTime(0.0001, now);
      outG.gain.linearRampToValueAtTime(gain, now + atk);
      outG.gain.setValueAtTime(gain * 0.82, now + dur * 0.62);
      outG.gain.exponentialRampToValueAtTime(0.0001, tEnd);

      o1.connect(g1);
      o2.connect(g2);
      g1.connect(lp);
      g2.connect(lp);
      lp.connect(outG);
      outG.connect(getCatDest(ctx));

      const entry = { osc: oscList, gain: outG };
      _ckActiveVoices.push(entry);
      o1.onended = () => {
        const idx = _ckActiveVoices.indexOf(entry);
        if (idx !== -1) _ckActiveVoices.splice(idx, 1);
      };

      o1.start(now);
      o2.start(now);
      o1.stop(tEnd + 0.02);
      o2.stop(tEnd + 0.02);
    } catch {}
  });
}
let _ckVoiceCycle = 0;
let _usagiVoiceIdx = 0;
function playChiikawaCharSound(charId = "chiikawa", mood = "normal", opts = {}) {
  if (!isCatSoundOn()) return;
  const cid = charId || "chiikawa";
  const nowMs = performance.now();
  const trigKey = `${cid}:${mood}`;
  // Chống bắn trùng 2 lần liên tiếp trong < 170ms gây đè tiếng
  if (trigKey === _lastCkTriggerKey && nowMs - _lastCkTriggerAt < 170) return;
  if (!opts.force && nowMs < _ckVoiceBusyUntilMs - 40 && nowMs - _lastCkTriggerAt < 140) return;
  _lastCkTriggerKey = trigKey;
  _lastCkTriggerAt = nowMs;

  // Ngắt êm giọng đang kêu dở (12ms fade-out) để âm mới phát ra sạch 100%, không chồng tiếng!
  if (audioCtx) _stopActiveCkVoices(audioCtx);

  const cyc = _ckVoiceCycle++;
  const lockFor = (ms) => {
    _ckVoiceBusyUntilMs = performance.now() + ms;
  };

  // 1. MOMONGA (Sóc bay lém lỉnh · tiếng kêu sóc kyui-kyui + xù đuôi bông fuwa!)
  if (cid === "momonga") {
    if (mood === "cuteBeg") {
      lockFor(390);
      playPaperBrush(1420, 0.075, 0.022, 0, 0x9201);
      playChiikawaChirp({ delay: 0.02, fStart: 900, fPeak: 1460, fEnd: 1320, dur: 0.16, peakAt: 0.52, vibHz: 24, vibDepth: 22, gain: 0.092 });
      playChiikawaChirp({ delay: 0.17, fStart: 1060, fPeak: 1620, fEnd: 1440, dur: 0.20, peakAt: 0.48, vibHz: 22, vibDepth: 18, gain: 0.090 });
      return;
    }
    if (mood === "tantrum" || mood === "pout") {
      lockFor(330);
      playChiikawaChirp({ delay: 0.0, fStart: 1220, fPeak: 1340, fEnd: 920, dur: 0.08, peakAt: 0.25, gain: 0.088 });
      playChiikawaChirp({ delay: 0.095, fStart: 1290, fPeak: 1420, fEnd: 960, dur: 0.08, peakAt: 0.25, gain: 0.090 });
      playChiikawaChirp({ delay: 0.19, fStart: 1160, fPeak: 1280, fEnd: 820, dur: 0.11, peakAt: 0.22, vibHz: 18, vibDepth: 16, gain: 0.088 });
      return;
    }
    if (mood === "snuggle" || mood === "sleepy") {
      lockFor(340);
      playPaperBrush(1120, 0.13, 0.026, 0, 0x9203);
      playChiikawaChirp({ delay: 0.05, fStart: 780, fPeak: 860, fEnd: 580, dur: 0.26, peakAt: 0.28, warmth: 0.08, gain: 0.076 });
      return;
    }
    if (mood === "knock" || mood === "gasp") {
      lockFor(170);
      playChiikawaChirp({ fStart: 880, fPeak: 1660, fEnd: 1460, dur: 0.14, peakAt: 0.58, vibHz: 28, vibDepth: 18, gain: 0.095 });
      return;
    }
    if (mood === "dizzy") {
      lockFor(360);
      playChiikawaChirp({ fStart: 940, fPeak: 660, fEnd: 820, dur: 0.16, peakAt: 0.45, vibHz: 16, vibDepth: 32, gain: 0.082 });
      playChiikawaChirp({ delay: 0.16, fStart: 800, fPeak: 540, fEnd: 620, dur: 0.18, peakAt: 0.5, vibHz: 14, vibDepth: 28, gain: 0.078 });
      return;
    }
    if (mood === "effort") {
      lockFor(280);
      playChiikawaChirp({ delay: 0.01, fStart: 840, fPeak: 960, fEnd: 660, dur: 0.24, peakAt: 0.3, vibHz: 16, vibDepth: 14, gain: 0.084 });
      return;
    }
    if (mood === "pounce") {
      lockFor(180);
      playChiikawaChirp({ fStart: 640, fPeak: 1480, fEnd: 1220, dur: 0.14, peakAt: 0.62, gain: 0.09 });
      return;
    }
    if (mood === "happy" || mood === "celebrate" || mood === "proud" || mood === "open") {
      lockFor(330);
      playChiikawaChirp({ delay: 0.0, fStart: 940, fPeak: 1480, fEnd: 1120, dur: 0.13, peakAt: 0.46, vibHz: 26, vibDepth: 20, gain: 0.092 });
      playChiikawaChirp({ delay: 0.13, fStart: 1080, fPeak: 1640, fEnd: 1280, dur: 0.17, peakAt: 0.44, vibHz: 26, vibDepth: 20, gain: 0.092 });
      return;
    }
    const mv = cyc % 3;
    if (mv === 0) {
      lockFor(300);
      playChiikawaChirp({ fStart: 960, fPeak: 1480, fEnd: 1080, dur: 0.13, peakAt: 0.46, vibHz: 28, vibDepth: 22, gain: 0.090 });
      playChiikawaChirp({ delay: 0.13, fStart: 1040, fPeak: 1580, fEnd: 1220, dur: 0.15, peakAt: 0.42, vibHz: 26, vibDepth: 18, gain: 0.090 });
    } else if (mv === 1) {
      lockFor(220);
      playPaperBrush(1380, 0.07, 0.02, 0, 0x9207);
      playChiikawaChirp({ delay: 0.02, fStart: 880, fPeak: 1380, fEnd: 1520, dur: 0.18, peakAt: 0.55, vibHz: 24, vibDepth: 18, gain: 0.090 });
    } else {
      lockFor(160);
      playChiikawaChirp({ fStart: 1020, fPeak: 1560, fEnd: 1180, dur: 0.13, peakAt: 0.45, vibHz: 30, vibDepth: 24, gain: 0.090 });
    }
    return;
  }

  // 2. USAGI (Tăng động la hét nhiều nhất phim · 7 kiểu tiếng hét / reo / hú đàn hồi không lời!)
  if (cid === "usagi") {
    if (mood === "sleepy") {
      lockFor(280);
      playChiikawaChirp({ fStart: 820, fPeak: 940, fEnd: 610, dur: 0.25, peakAt: 0.3, gain: 0.088 });
      return;
    }
    if (mood === "sad" || mood === "pout") {
      lockFor(260);
      playChiikawaChirp({ fStart: 980, fPeak: 1140, fEnd: 680, dur: 0.23, peakAt: 0.28, vibHz: 18, vibDepth: 20, gain: 0.092 });
      return;
    }
    if (mood === "question") {
      // Tiếng hú hỏi cao vút kiểu "Haa?!" đặc trưng Usagi
      lockFor(230);
      playChiikawaChirp({ fStart: 560, fPeak: 1460, fEnd: 1680, dur: 0.20, peakAt: 0.65, vibHz: 22, vibDepth: 18, gain: 0.098 });
      return;
    }
    // 7 kiểu tiếng hét/reo tăng động xoay vòng của Usagi trong phim!
    const uv = _usagiVoiceIdx++ % 7;
    if (uv === 0) {
      // 1. Tiếng reo vút lên cao ("Yaha!" contour — không lời)
      lockFor(310);
      playChiikawaChirp({ fStart: 620, fPeak: 1120, fEnd: 940, dur: 0.10, peakAt: 0.52, gain: 0.094 });
      playChiikawaChirp({ delay: 0.10, fStart: 920, fPeak: 1680, fEnd: 1360, dur: 0.19, peakAt: 0.46, vibHz: 26, vibDepth: 26, gain: 0.10 });
    } else if (uv === 1) {
      // 2. Tiếng hét phấn khích liên thanh 3 nhịp ("Ura-ura-ra!")
      lockFor(340);
      playChiikawaChirp({ delay: 0.0, fStart: 780, fPeak: 1160, fEnd: 960, dur: 0.095, peakAt: 0.45, gain: 0.092 });
      playChiikawaChirp({ delay: 0.10, fStart: 920, fPeak: 1380, fEnd: 1140, dur: 0.095, peakAt: 0.45, gain: 0.095 });
      playChiikawaChirp({ delay: 0.20, fStart: 1080, fPeak: 1660, fEnd: 1380, dur: 0.13, peakAt: 0.45, vibHz: 28, vibDepth: 22, gain: 0.098 });
    } else if (uv === 2) {
      // 3. Tiếng hú bật lò xo cao vút 1 nhịp dài
      lockFor(260);
      playChiikawaChirp({ fStart: 540, fPeak: 1620, fEnd: 1240, dur: 0.23, peakAt: 0.55, vibHz: 24, vibDepth: 28, gain: 0.098 });
    } else if (uv === 3) {
      // 4. Tiếng rung lưỡi tinh nghịch ("Prrr-ha!")
      lockFor(300);
      playChiikawaChirp({ fStart: 780, fPeak: 960, fEnd: 880, dur: 0.13, peakAt: 0.5, vibHz: 32, vibDepth: 32, gain: 0.09 });
      playChiikawaChirp({ delay: 0.13, fStart: 980, fPeak: 1600, fEnd: 1280, dur: 0.15, peakAt: 0.48, gain: 0.098 });
    } else if (uv === 4) {
      // 5. Nhịp bật nảy cao-thấp-cao ("Bura-ha!")
      lockFor(320);
      playChiikawaChirp({ delay: 0.0, fStart: 1240, fPeak: 1440, fEnd: 920, dur: 0.11, peakAt: 0.35, gain: 0.094 });
      playChiikawaChirp({ delay: 0.12, fStart: 860, fPeak: 1660, fEnd: 1340, dur: 0.18, peakAt: 0.50, vibHz: 25, vibDepth: 24, gain: 0.098 });
    } else if (uv === 5) {
      // 6. Tiếng hú hỏi ngược tông cực láo ("Haa?!")
      lockFor(230);
      playChiikawaChirp({ fStart: 600, fPeak: 1380, fEnd: 1700, dur: 0.20, peakAt: 0.62, vibHz: 22, vibDepth: 20, gain: 0.098 });
    } else {
      // 7. Reo vui 2 nốt sáng rực
      lockFor(290);
      playChiikawaChirp({ delay: 0.0, fStart: 880, fPeak: 1360, fEnd: 1180, dur: 0.12, peakAt: 0.46, gain: 0.094 });
      playChiikawaChirp({ delay: 0.12, fStart: 1120, fPeak: 1740, fEnd: 1420, dur: 0.16, peakAt: 0.44, vibHz: 26, vibDepth: 22, gain: 0.098 });
    }
    return;
  }

  // 3. HACHIWARE (Sáng trong, hăng hái & thân thiện!)
  if (cid === "hachiware") {
    if (mood === "sad" || mood === "pout") {
      lockFor(310);
      playChiikawaChirp({ fStart: 740, fPeak: 820, fEnd: 530, dur: 0.28, peakAt: 0.25, vibHz: 9, vibDepth: 10, gain: 0.090 });
      return;
    }
    if (mood === "sleepy" || mood === "tired") {
      lockFor(340);
      playChiikawaChirp({ delay: 0.01, fStart: 680, fPeak: 780, fEnd: 510, dur: 0.30, peakAt: 0.24, warmth: 0.07, gain: 0.086 });
      return;
    }
    if (mood === "happy" || mood === "celebrate") {
      lockFor(340);
      playChiikawaChirp({ fStart: 700, fPeak: 1160, fEnd: 940, dur: 0.15, peakAt: 0.48, gain: 0.092 });
      playChiikawaChirp({ delay: 0.15, fStart: 820, fPeak: 1360, fEnd: 1120, dur: 0.18, peakAt: 0.44, gain: 0.094 });
      return;
    }
    lockFor(200);
    playChiikawaChirp({ fStart: 720, fPeak: 1180, fEnd: 920, dur: 0.17, peakAt: 0.46, vibHz: 8, vibDepth: 8, gain: 0.092 });
    return;
  }

  // 4. ANOKO (Chimera trầm ấm, mềm mại & hơi bí ẩn!)
  if (cid === "anoko") {
    lockFor(290);
    playChiikawaChirp({ fStart: 420, fPeak: 660, fEnd: 590, dur: 0.26, peakAt: 0.56, vibHz: 7, vibDepth: 8, lpFreq: 1650, warmth: 0.18, gain: 0.092 });
    return;
  }

  // 5. CHIIKAWA (Bé bỏng, mềm mại, hơi nhút nhát · tiếng rít pui-pui đặc trưng!)
  if (mood === "cry" || mood === "sad" || mood === "pout") {
    lockFor(420);
    playChiikawaChirp({ fStart: 940, fPeak: 1020, fEnd: 700, dur: 0.24, peakAt: 0.24, vibHz: 14, vibDepth: 22, warmth: 0.07, gain: 0.088 });
    playChiikawaChirp({ delay: 0.21, fStart: 860, fPeak: 920, fEnd: 640, dur: 0.19, peakAt: 0.22, vibHz: 15, vibDepth: 20, warmth: 0.06, gain: 0.078 });
  } else if (mood === "dance" || mood === "happy" || mood === "celebrate") {
    lockFor(310);
    playChiikawaChirp({ fStart: 860, fPeak: 1340, fEnd: 1080, dur: 0.13, peakAt: 0.48, gain: 0.092 });
    playChiikawaChirp({ delay: 0.14, fStart: 960, fPeak: 1480, fEnd: 1200, dur: 0.15, peakAt: 0.45, gain: 0.094 });
  } else if (mood === "brave") {
    lockFor(180);
    playChiikawaChirp({ fStart: 820, fPeak: 1360, fEnd: 1240, dur: 0.14, peakAt: 0.62, gain: 0.094 });
  } else if (mood === "question") {
    lockFor(210);
    playChiikawaChirp({ fStart: 780, fPeak: 1020, fEnd: 1360, dur: 0.19, peakAt: 0.58, gain: 0.090 });
  } else if (mood === "sleepy" || mood === "tired") {
    lockFor(320);
    playChiikawaChirp({ delay: 0.01, fStart: 780, fPeak: 850, fEnd: 560, dur: 0.29, peakAt: 0.24, warmth: 0.06, gain: 0.080 });
  } else {
    const cv = cyc % 5;
    if (cv === 0) {
      lockFor(170);
      playChiikawaChirp({ fStart: 840, fPeak: 1300, fEnd: 1020, dur: 0.15, peakAt: 0.48, gain: 0.090 });
    } else if (cv === 1) {
      lockFor(260);
      playChiikawaChirp({ fStart: 860, fPeak: 1260, fEnd: 1040, dur: 0.10, peakAt: 0.48, gain: 0.086 });
      playChiikawaChirp({ delay: 0.11, fStart: 940, fPeak: 1380, fEnd: 1120, dur: 0.13, peakAt: 0.46, gain: 0.090 });
    } else if (cv === 2) {
      lockFor(200);
      playChiikawaChirp({ fStart: 780, fPeak: 1040, fEnd: 1340, dur: 0.18, peakAt: 0.56, gain: 0.088 });
    } else if (cv === 3) {
      lockFor(230);
      playChiikawaChirp({ fStart: 900, fPeak: 1240, fEnd: 880, dur: 0.21, peakAt: 0.36, vibHz: 11, vibDepth: 12, gain: 0.088 });
    } else {
      lockFor(170);
      playChiikawaChirp({ fStart: 880, fPeak: 1420, fEnd: 1140, dur: 0.14, peakAt: 0.50, gain: 0.090 });
    }
  }
}
function playChiikawaCharPurr(charId = "chiikawa", duration = 0.6) {
  if (!isCatSoundOn()) return;
  const cid = charId || "chiikawa";
  const nowMs = performance.now();
  if (nowMs < _ckVoiceBusyUntilMs - 40) return;
  if (audioCtx) _stopActiveCkVoices(audioCtx);
  _ckVoiceBusyUntilMs = nowMs + 520;

  if (cid === "momonga") {
    playPaperBrush(1280, 0.12, 0.022, 0, 0x9231);
    playChiikawaChirp({ delay: 0.03, fStart: 720, fPeak: 880, fEnd: 740, dur: 0.20, peakAt: 0.45, vibHz: 26, vibDepth: 18, lpFreq: 1800, gain: 0.060 });
    playChiikawaChirp({ delay: 0.26, fStart: 760, fPeak: 940, fEnd: 780, dur: 0.22, peakAt: 0.45, vibHz: 24, vibDepth: 16, lpFreq: 1800, gain: 0.056 });
  } else if (cid === "anoko") {
    playCatPurrVoice(duration, 0);
  } else if (cid === "usagi") {
    playChiikawaChirp({ delay: 0.02, fStart: 660, fPeak: 940, fEnd: 780, dur: 0.18, peakAt: 0.45, vibHz: 24, vibDepth: 22, lpFreq: 1950, gain: 0.060 });
    playChiikawaChirp({ delay: 0.24, fStart: 740, fPeak: 1060, fEnd: 860, dur: 0.20, peakAt: 0.45, vibHz: 24, vibDepth: 20, lpFreq: 1950, gain: 0.058 });
  } else {
    playChiikawaChirp({ delay: 0.03, fStart: 620, fPeak: 760, fEnd: 640, dur: 0.22, peakAt: 0.45, vibHz: 18, vibDepth: 14, lpFreq: 1750, gain: 0.056 });
    playChiikawaChirp({ delay: 0.28, fStart: 660, fPeak: 810, fEnd: 670, dur: 0.22, peakAt: 0.45, vibHz: 18, vibDepth: 12, lpFreq: 1750, gain: 0.052 });
  }
}
// =========================================================================
// ÂM THANH HARRY POTTER v150 (CELESTA PHÉP THUẬT · TIẾNG VUNG ĐŨA LUMOS · CHUÔNG THÁP HOGWARTS)
// =========================================================================
function isWizardAudioActive() {
  return getActiveAudioSurface() === "wizard";
}
function getWizardAudioHouse() {
  const th = (typeof window !== "undefined" && window._cachedTheme) || state?.theme || "light";
  if (th === "emerald") return "slytherin";
  if (th === "midnight") return "ravenclaw";
  if (th === "dark") return "gryffindor";
  return "hufflepuff";
}
// Tiếng đàn Celesta pha lê đặc trưng Hogwarts (tầng 1 trong trẻo + bồi âm chuông thủy tinh)
function playWizardCelesta(freq = 659.25, dur = 0.28, gain = 0.068, delay = 0, toCat = false) {
  if (!isSoundOn()) return;
  runWithAudioCtx((ctx) => {
    try {
      const now = ctx.currentTime + delay;
      const tEnd = now + dur;
      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      o1.type = "sine";
      o2.type = "triangle";
      o1.frequency.setValueAtTime(freq, now);
      o2.frequency.setValueAtTime(freq * 2.0, now);

      const g1 = ctx.createGain();
      g1.gain.setValueAtTime(0.0001, now);
      g1.gain.linearRampToValueAtTime(gain, now + 0.004);
      g1.gain.exponentialRampToValueAtTime(0.0001, tEnd);

      const g2 = ctx.createGain();
      g2.gain.setValueAtTime(0.0001, now);
      g2.gain.linearRampToValueAtTime(gain * 0.28, now + 0.002);
      g2.gain.exponentialRampToValueAtTime(0.0001, now + Math.min(0.11, dur * 0.45));

      const dest = getAudioDest(ctx, toCat);
      o1.connect(g1);
      o2.connect(g2);
      g1.connect(dest);
      g2.connect(dest);
      o1.start(now);
      o2.start(now);
      o1.stop(tEnd + 0.02);
      o2.stop(tEnd + 0.02);
    } catch {}
  });
}
// Tiếng vung đũa phép + tia sáng Lumos / Alohomora nhẹ nhàng
function playWizardWandSpark(up = true, gain = 0.052, delay = 0, toCat = false) {
  if (!isSoundOn()) return;
  const h = getWizardAudioHouse();
  const base = h === "slytherin" ? 587.33 : h === "ravenclaw" ? 659.25 : h === "hufflepuff" ? 523.25 : 622.25;
  const notes = up ? [base, base * 1.25, base * 1.5] : [base * 1.5, base * 1.18, base * 0.9];
  playPaperBrush(up ? 1950 : 1280, 0.065, 0.024, delay, 0x485001, toCat);
  notes.forEach((f, idx) => {
    playWizardCelesta(f, 0.16 + idx * 0.04, gain * (0.78 + idx * 0.10), delay + idx * 0.036, toCat);
  });
}
// =========================================================================
// ÂM THANH TRUNG ĐỊA (LORD OF THE RINGS — ĐÀN HẠC TIÊN · ĐÁ MORIA · TÙ VÀ GONDOR · GIỌNG NHÂN VẬT)
// =========================================================================
function isLotrAudioActive() {
  return getActiveAudioSurface() === "lotr";
}
function getLotrAudioRealm() {
  const th = (typeof window !== "undefined" && window._cachedTheme) || state?.theme || "light";
  if (th === "ice") return "minas";
  if (th === "midnight") return "rivendell";
  if (th === "dark") return "mordor";
  return "shire";
}
// Đàn hạc Tiên tộc (Elven Harp — Rivendell / Shire)
function playLotrHarpPluck(freq = 440, dur = 0.24, gain = 0.082, delay = 0, toCat = false) {
  if (!isSoundOn()) return;
  runWithAudioCtx((ctx) => {
    try {
      const now = ctx.currentTime + delay;
      const tEnd = now + dur;
      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      o1.type = "triangle";
      o2.type = "sine";
      o1.frequency.setValueAtTime(freq, now);
      o2.frequency.setValueAtTime(freq * 2, now);

      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(Math.min(4800, freq * 5.2), now);
      lp.frequency.exponentialRampToValueAtTime(Math.max(420, freq * 1.6), tEnd);

      const g1 = ctx.createGain();
      g1.gain.setValueAtTime(0.0001, now);
      g1.gain.linearRampToValueAtTime(gain, now + 0.005);
      g1.gain.exponentialRampToValueAtTime(0.0001, tEnd);

      const g2 = ctx.createGain();
      g2.gain.setValueAtTime(0.0001, now);
      g2.gain.linearRampToValueAtTime(gain * 0.26, now + 0.003);
      g2.gain.exponentialRampToValueAtTime(0.0001, now + Math.min(0.11, dur * 0.55));

      const dest = getAudioDest(ctx, toCat);
      o1.connect(lp);
      lp.connect(g1);
      o2.connect(g2);
      g1.connect(dest);
      g2.connect(dest);

      o1.start(now);
      o2.start(now);
      o1.stop(tEnd + 0.02);
      o2.stop(tEnd + 0.02);
    } catch {}
  });
}
// Đá cổ Moria / Khối đá Minas Tirith trầm chắc
function playLotrStoneClick(pitch = 1.0, delay = 0, gain = 0.13, toCat = false) {
  if (!isSoundOn()) return;
  playModalResonance({
    delay,
    dest: toCat ? "cat" : "sfx",
    f1: 215 * pitch,
    f2: 112 * pitch,
    bodyDur: 0.036,
    gain,
    wave: "sine",
    noiseDur: 0.018,
    decayPow: 3.0,
    seed: 0x4c4f5452,
    modes: [
      { freq: 860 * pitch, q: 4.5, amp: 0.85 },
      { freq: 1840 * pitch, q: 5.5, amp: 0.42 },
    ],
  });
}
// Tù và Gondor / Kèn đồng Trung Địa (Horn of Gondor — ấm, vang hùng tráng)
function playLotrHornNote(freq = 220, dur = 0.32, gain = 0.078, delay = 0, toCat = false) {
  if (!isSoundOn()) return;
  runWithAudioCtx((ctx) => {
    try {
      const now = ctx.currentTime + delay;
      const tEnd = now + dur;
      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      o1.type = "sawtooth";
      o2.type = "triangle";
      o1.frequency.setValueAtTime(freq * 0.985, now);
      o1.frequency.exponentialRampToValueAtTime(freq, now + 0.04);
      o2.frequency.setValueAtTime(freq * 0.5, now);

      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(620, now);
      lp.frequency.linearRampToValueAtTime(1420, now + Math.min(0.08, dur * 0.35));
      lp.frequency.exponentialRampToValueAtTime(520, tEnd);
      lp.Q.value = 1.6;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(gain, now + 0.038);
      g.gain.setValueAtTime(gain * 0.84, now + dur * 0.68);
      g.gain.exponentialRampToValueAtTime(0.0001, tEnd);

      const gSub = ctx.createGain();
      gSub.gain.value = 0.35;

      o1.connect(lp);
      o2.connect(gSub);
      gSub.connect(lp);
      lp.connect(g);
      g.connect(getAudioDest(ctx, toCat));

      o1.start(now);
      o2.start(now);
      o1.stop(tEnd + 0.025);
      o2.stop(tEnd + 0.025);
    } catch {}
  });
}
// Tiếng trống trận Moria / Mordor (Deep War Drum)
function playLotrDrumThud(freq = 92, dur = 0.16, gain = 0.14, delay = 0, toCat = false) {
  if (!isSoundOn()) return;
  runWithAudioCtx((ctx) => {
    try {
      const now = ctx.currentTime + delay;
      const tEnd = now + dur;
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(36, freq * 0.48), tEnd);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(gain, now + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, tEnd);

      osc.connect(g);
      g.connect(getAudioDest(ctx, toCat));
      osc.start(now);
      osc.stop(tEnd + 0.02);
    } catch {}
  });
}
// Tiếng sáo trúc / tin-whistle Shire êm dịu (cho Hobbit: Frodo, Bilbo, Samwise)
function playLotrShireFlute(f1 = 587.33, f2 = 659.25, dur = 0.22, gain = 0.075, delay = 0) {
  if (!isCatSoundOn()) return;
  runWithAudioCtx((ctx) => {
    try {
      const now = ctx.currentTime + delay;
      const tMid = now + dur * 0.45;
      const tEnd = now + dur;
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(f1, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(220, f2), tMid);
      osc.frequency.exponentialRampToValueAtTime(Math.max(200, f2 * 0.99), tEnd);

      const vib = ctx.createOscillator();
      const vibG = ctx.createGain();
      vib.frequency.value = 5.6;
      vibG.gain.value = 5.5;
      vib.connect(vibG);
      vibG.connect(osc.frequency);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(gain, now + 0.032);
      g.gain.setValueAtTime(gain * 0.85, now + dur * 0.7);
      g.gain.exponentialRampToValueAtTime(0.0001, tEnd);

      osc.connect(g);
      g.connect(getCatDest(ctx));
      osc.start(now);
      vib.start(now);
      osc.stop(tEnd + 0.02);
      vib.stop(tEnd + 0.02);
    } catch {}
  });
}
// Âm thanh đặc trưng từng nhân vật Trung Địa (không đè tiếng, chuẩn chất phim)
let _lotrVoiceCycle = 0;
function playLotrCharVoice(charId = "", mood = "normal") {
  if (!isCatSoundOn()) return;
  const realm = getLotrAudioRealm();
  let cid = charId || "";
  if (!cid) {
    cid = realm === "minas" ? "aragorn" : realm === "rivendell" ? "legolas" : realm === "mordor" ? "witchking" : "frodo";
  }
  const cyc = _lotrVoiceCycle++;

  if (cid === "frodo") {
    // Frodo: tiếng sáo Shire nhẹ + lấp lánh kiếm Sting xanh lam!
    if (mood === "happy" || mood === "celebrate") {
      playLotrShireFlute(587.33, 783.99, 0.2, 0.072, 0);
      playCleanChime(1174.66, 0.22, 0.055, 0.14, 2.0);
    } else if (mood === "pout" || mood === "sad" || mood === "tired") {
      playLotrShireFlute(523.25, 440.0, 0.28, 0.068, 0);
    } else if (mood === "question") {
      playLotrShireFlute(493.88, 659.25, 0.22, 0.07, 0);
      playCleanChime(1318.5, 0.16, 0.045, 0.12, 2.5);
    } else {
      const notes = [[587.33, 659.25], [659.25, 783.99], [523.25, 587.33]];
      const [a, b] = notes[cyc % notes.length];
      playLotrShireFlute(a, b, 0.22, 0.072, 0);
      playCleanChime(b * 2, 0.15, 0.036, 0.1, 2.0);
    }
    return;
  }

  if (cid === "bilbo") {
    // Bilbo Baggins: ấm cúng sáo Shire + lách tách đồng vàng Erebor
    if (mood === "happy" || mood === "open" || mood === "celebrate") {
      playLotrShireFlute(523.25, 659.25, 0.18, 0.072, 0);
      playLotrShireFlute(659.25, 783.99, 0.22, 0.074, 0.15);
    } else if (mood === "sleepy" || mood === "snuggle") {
      playLotrShireFlute(493.88, 392.0, 0.34, 0.064, 0);
    } else if (mood === "effort") {
      playLotrStoneClick(0.88, 0, 0.1);
      playLotrShireFlute(440, 392, 0.24, 0.062, 0.05);
    } else {
      playLotrShireFlute(523.25, 587.33, 0.2, 0.07, 0);
      playLotrHarpPluck(783.99, 0.2, 0.055, 0.12);
    }
    return;
  }

  if (cid === "sam") {
    // Samwise Gamgee: tiếng chảo gang "boong" vui tai + nốt sáo ấm áp
    playModalResonance({
      f1: 320, f2: 280, bodyDur: 0.09, gain: 0.11, wave: "triangle",
      noiseDur: 0.015, seed: 0x53414d01,
      modes: [{ freq: 940, q: 7.5, amp: 0.9 }, { freq: 1780, q: 8.5, amp: 0.52 }],
    });
    playLotrShireFlute(440, mood === "sad" ? 392 : 523.25, 0.22, 0.068, 0.07);
    return;
  }

  if (cid === "gollum") {
    // Gollum: tiếng rít khàn "Precious..." nhẹ + leng keng Nhẫn Chúa!
    playPaperBrush(2150, 0.15, 0.048, 0, 0x474f4c01);
    playCatMeowVoice({ delay: 0.03, fStart: 540, fPeak: 680, fEnd: 420, dur: 0.26, peakAt: 0.34, breathy: true, vibHz: 18, vibDepth: 18, gain: 0.088 });
    playCleanChime(1760, 0.24, 0.042, 0.16, 2.75);
    return;
  }

  if (cid === "legolas") {
    // Legolas: tiếng dây cung Tiên bật sắc + hợp âm đàn hạc Rivendell
    playLotrHarpPluck(659.25, 0.18, 0.076, 0);
    playLotrHarpPluck(880.0, 0.22, 0.072, 0.065);
    playLotrHarpPluck(1174.66, 0.28, 0.064, 0.13);
    return;
  }

  if (cid === "aragorn") {
    // Aragorn / Elessar: tiếng rút kiếm Andúril + quãng 5 Tù và Gondor hào hùng
    playCleanChime(1480, 0.16, 0.046, 0, 2.6);
    if (mood === "happy" || mood === "celebrate") {
      playLotrHornNote(220.0, 0.22, 0.072, 0.04);
      playLotrHornNote(329.63, 0.34, 0.078, 0.2);
    } else {
      playLotrHornNote(246.94, 0.28, 0.072, 0.05);
    }
    return;
  }

  if (cid === "gandalf" || cid === "gandalfWhite") {
    // Gandalf Xám / Trắng: tiếng gõ gậy gỗ/pha lê uy nghiêm + chuông phép Istari
    playLotrStoneClick(cid === "gandalfWhite" ? 1.18 : 0.92, 0, 0.11);
    playLotrHarpPluck(cid === "gandalfWhite" ? 587.33 : 440.0, 0.28, 0.074, 0.06);
    playCleanChime(cid === "gandalfWhite" ? 1174.66 : 880.0, 0.26, 0.055, 0.14, 2.0);
    return;
  }

  if (cid === "balrog" || cid === "witchking" || cid === "mordorFlame" || cid === "mordorMage") {
    // Balrog / Witch-king / Mordor: trống lửa trầm + tiếng rít lưỡi kiếm lửa / gậy Orthanc!
    playLotrDrumThud(cid === "balrog" ? 78 : 88, 0.22, 0.14, 0);
    playPaperBrush(cid === "balrog" ? 780 : 1950, 0.18, 0.055, 0.04, 0x4d4f5201);
    playLotrHornNote(cid === "balrog" ? 130.81 : 164.81, 0.32, 0.074, 0.06);
    return;
  }

  playLotrHarpPluck(523.25, 0.24, 0.074, 0);
  playLotrHarpPluck(659.25, 0.26, 0.068, 0.09);
}
// Ánh xạ charId (kể cả legacy Chiikawa hoặc rỗng) sang đúng nhân vật Trung Địa của vùng đất hiện tại
function resolveLotrAudioChar(charId = "") {
  const realm = getLotrAudioRealm();
  if (!charId || charId === "chiikawa") {
    return realm === "minas" ? "aragorn" : realm === "rivendell" ? "legolas" : realm === "mordor" ? "witchking" : "frodo";
  }
  if (charId === "hachiware") {
    return realm === "minas" ? "gandalfWhite" : realm === "mordor" ? "mordorMage" : "gandalf";
  }
  if (charId === "usagi") {
    return realm === "mordor" ? "mordorFlame" : realm === "minas" ? "aragorn" : realm === "rivendell" ? "legolas" : "bilbo";
  }
  if (charId === "momonga") {
    return realm === "minas" ? "gandalfWhite" : realm === "rivendell" ? "gandalf" : realm === "mordor" ? "balrog" : "bilbo";
  }
  if (charId === "anoko") {
    return realm === "mordor" ? "gollum" : realm === "minas" ? "aragorn" : realm === "rivendell" ? "legolas" : "frodo";
  }
  return charId;
}
// Âm đạo cụ Trung Địa gọn nhẹ để đệm cùng tiếng mèo Nori kêu (không đè tiếng mèo)
function playLotrPropAccent(charId = "") {
  if (!isCatSoundOn()) return;
  const cid = resolveLotrAudioChar(charId);
  if (cid === "sam") {
    playModalResonance({ dest: "cat", f1: 310, f2: 270, bodyDur: 0.08, gain: 0.075, wave: "triangle", noiseDur: 0.012, seed: 0x53414d02, modes: [{ freq: 940, q: 7.5, amp: 0.7 }] });
  } else if (cid === "aragorn") {
    playLotrHornNote(246.94, 0.22, 0.048, 0.06, true);
  } else if (cid === "legolas") {
    playLotrHarpPluck(659.25, 0.20, 0.052, 0.04, true);
  } else if (cid === "gandalf" || cid === "gandalfWhite") {
    playLotrStoneClick(cid === "gandalfWhite" ? 1.16 : 0.94, 0, 0.085, true);
    playCleanChime(cid === "gandalfWhite" ? 1174.66 : 880.0, 0.16, 0.036, 0.06, 2.0, true);
  } else if (cid === "gollum") {
    playCleanChime(1760.0, 0.18, 0.036, 0.07, 2.6, true);
  } else if (cid === "balrog" || cid === "witchking" || cid === "mordorFlame" || cid === "mordorMage") {
    playLotrDrumThud(cid === "balrog" ? 78 : 88, 0.14, 0.085, 0.02, true);
  } else {
    // Frodo / Bilbo: tiếng lấp lánh kiếm Sting / đồng vàng nhẹ
    playCleanChime(1174.66, 0.18, 0.036, 0.08, 2.0, true);
  }
}
// =========================================================================
// ÂM THANH STAR WARS (LIGHTSABER PLASMA · HOLO-TERMINAL · DROID ASTROMECH · VADER BREATH)
// + KÍNH LÕM (PHA LÊ GIỌT NƯỚC) · DẬP NỔI (ĐỒNG THAU) · MANGA (MỰC G-PEN & TAÏKO)
// =========================================================================
function getSciFiAudioFaction() {
  const th = (typeof window !== "undefined" && window._cachedTheme) || state?.theme || "light";
  if (th === "dark") return "vader";
  if (th === "midnight") return "rebel";
  if (th === "sand") return "tatooine";
  return "trooper";
}
function playSciFiSaberSwing(up = true, pitch = 1.0, dur = 0.24, gain = 0.088, delay = 0) {
  if (!isSoundOn()) return;
  runWithAudioCtx((ctx) => {
    try {
      const fac = getSciFiAudioFaction();
      const baseHz = (fac === "vader" ? 86 : fac === "rebel" ? 104 : fac === "tatooine" ? 112 : 96) * pitch;
      const now = ctx.currentTime + delay;
      const tEnd = now + dur;
      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      o1.type = "sawtooth";
      o2.type = "sawtooth";
      const fStart = up ? baseHz * 0.88 : baseHz * 1.32;
      const fPeak = up ? baseHz * 1.42 : baseHz * 0.96;
      const fEnd = up ? baseHz * 1.05 : baseHz * 0.78;
      o1.frequency.setValueAtTime(fStart, now);
      o1.frequency.exponentialRampToValueAtTime(fPeak, now + dur * 0.42);
      o1.frequency.exponentialRampToValueAtTime(fEnd, tEnd);
      o2.frequency.setValueAtTime(fStart * 1.045, now);
      o2.frequency.exponentialRampToValueAtTime(fPeak * 1.052, now + dur * 0.42);
      o2.frequency.exponentialRampToValueAtTime(fEnd * 1.04, tEnd);

      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.Q.value = 3.2;
      lp.frequency.setValueAtTime(up ? 260 : 980, now);
      lp.frequency.exponentialRampToValueAtTime(up ? 1150 : 420, now + dur * 0.46);
      lp.frequency.exponentialRampToValueAtTime(240, tEnd);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(gain, now + 0.018);
      g.gain.setValueAtTime(gain * 0.82, now + dur * 0.62);
      g.gain.exponentialRampToValueAtTime(0.0001, tEnd);

      o1.connect(lp);
      o2.connect(lp);
      lp.connect(g);
      g.connect(getSfxDest(ctx));
      o1.start(now);
      o2.start(now);
      o1.stop(tEnd + 0.02);
      o2.stop(tEnd + 0.02);
    } catch {}
  });
}
function playSciFiHoloBeep(freq = 1180, dur = 0.075, gain = 0.056, delay = 0, toCat = false) {
  if (!isSoundOn()) return;
  runWithAudioCtx((ctx) => {
    try {
      const now = ctx.currentTime + delay;
      const tEnd = now + dur;
      const car = ctx.createOscillator();
      const mod = ctx.createOscillator();
      const modG = ctx.createGain();
      car.type = "sine";
      mod.type = "triangle";
      car.frequency.setValueAtTime(freq, now);
      car.frequency.exponentialRampToValueAtTime(freq * 1.08, tEnd);
      mod.frequency.setValueAtTime(freq * 1.5, now);
      modG.gain.setValueAtTime(freq * 0.24, now);
      modG.gain.exponentialRampToValueAtTime(1, tEnd);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(gain, now + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, tEnd);

      mod.connect(modG);
      modG.connect(car.frequency);
      car.connect(g);
      g.connect(getAudioDest(ctx, toCat));
      car.start(now);
      mod.start(now);
      car.stop(tEnd + 0.015);
      mod.stop(tEnd + 0.015);
    } catch {}
  });
}
let _droidChirpIdx = 0;
function playSciFiDroidChirp(mood = "normal") {
  if (!isCatSoundOn()) return;
  const fac = getSciFiAudioFaction();
  if (fac === "vader" && (mood === "tired" || mood === "sleepy" || mood === "sad")) {
    playVaderBreath(0.42, 0.055, 0);
    return;
  }
  const cyc = _droidChirpIdx++ % 4;
  const notes =
    mood === "happy" || mood === "celebrate"
      ? [1180, 1680, 2120, 1860]
      : mood === "question"
      ? [920, 1240, 1840]
      : mood === "sad" || mood === "pout"
      ? [1120, 820, 620]
      : cyc === 0
      ? [1260, 1640, 1420]
      : cyc === 1
      ? [1480, 1120, 1760]
      : cyc === 2
      ? [1040, 1520]
      : [1320, 1880, 1560];
  runWithAudioCtx((ctx) => {
    try {
      notes.forEach((f, idx) => {
        const now = ctx.currentTime + idx * 0.058;
        const dur = 0.056;
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = "sine";
        o.frequency.setValueAtTime(f * 0.88, now);
        o.frequency.exponentialRampToValueAtTime(f * 1.12, now + dur * 0.65);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.062, now + 0.006);
        g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        o.connect(g);
        g.connect(getCatDest(ctx));
        o.start(now);
        o.stop(now + dur + 0.01);
      });
    } catch {}
  });
}
function playVaderBreath(dur = 0.38, gain = 0.052, delay = 0) {
  if (!isCatSoundOn()) return;
  runWithAudioCtx((ctx) => {
    try {
      const now = ctx.currentTime + delay;
      const buf = getDetNoiseBuffer(ctx, dur, 1.2, "arch", 0x56414452);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(520, now);
      bp.frequency.linearRampToValueAtTime(380, now + dur);
      bp.Q.value = 2.8;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(gain, now + dur * 0.32);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(bp);
      bp.connect(g);
      g.connect(getCatDest(ctx));
      src.start(now);
    } catch {}
  });
}
function playGlassDroplet(freq = 880, dur = 0.14, gain = 0.07, delay = 0, toCat = false) {
  if (!isSoundOn()) return;
  runWithAudioCtx((ctx) => {
    try {
      const now = ctx.currentTime + delay;
      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      o1.type = "sine";
      o2.type = "sine";
      o1.frequency.setValueAtTime(freq * 0.78, now);
      o1.frequency.exponentialRampToValueAtTime(freq * 1.16, now + Math.min(0.045, dur * 0.45));
      o2.frequency.setValueAtTime(freq * 2.756, now);
      const g1 = ctx.createGain();
      const g2 = ctx.createGain();
      g1.gain.setValueAtTime(0.0001, now);
      g1.gain.linearRampToValueAtTime(gain, now + 0.004);
      g1.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      g2.gain.setValueAtTime(0.0001, now);
      g2.gain.linearRampToValueAtTime(gain * 0.25, now + 0.002);
      g2.gain.exponentialRampToValueAtTime(0.0001, now + dur * 0.55);
      const dest = getAudioDest(ctx, toCat);
      o1.connect(g1);
      o2.connect(g2);
      g1.connect(dest);
      g2.connect(dest);
      o1.start(now);
      o2.start(now);
      o1.stop(now + dur + 0.015);
      o2.stop(now + dur * 0.6 + 0.015);
    } catch {}
  });
}
function playEmbossPress(pitch = 1.0, gain = 0.13, delay = 0, toCat = false) {
  if (!isSoundOn()) return;
  playModalResonance({
    delay,
    dest: toCat ? "cat" : "sfx",
    f1: 240 * pitch,
    f2: 118 * pitch,
    bodyDur: 0.042,
    gain,
    wave: "triangle",
    noiseDur: 0.014,
    decayPow: 3.1,
    seed: 0x454d4253,
    modes: [
      { freq: 780 * pitch, q: 5.2, amp: 0.76 },
      { freq: 1920 * pitch, q: 7.4, amp: 0.36 },
    ],
  });
}
function playMangaInkSnap(pitch = 1.0, gain = 0.13, delay = 0, toCat = false) {
  if (!isSoundOn()) return;
  playPaperBrush(2250 * pitch, 0.036, 0.046 * (gain / 0.13), delay, 0x4d4e4741, toCat);
  playModalResonance({
    delay: delay + 0.008,
    dest: toCat ? "cat" : "sfx",
    f1: 380 * pitch,
    f2: 145 * pitch,
    bodyDur: 0.034,
    gain,
    wave: "triangle",
    noiseDur: 0.011,
    decayPow: 3.4,
    seed: 0x4d4e4742,
    modes: [
      { freq: 1420 * pitch, q: 4.4, amp: 0.92 },
      { freq: 3100 * pitch, q: 5.8, amp: 0.46 },
    ],
  });
}
function getSectionVoice(sectionKey) {
  return FIXED_SOUND_MAP[sectionKey] || "marble";
}
function ensureAudioCtx(force = false) {
  const wantAmbient = (state?.ambientMode || "off") !== "off";
  if (!force && !isSoundOn() && !wantAmbient) return null;
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    if (!audioCtx) {
      audioCtx = new Ctor();
      masterBus = audioCtx.createGain();
      sfxBus = audioCtx.createGain();
      catBus = audioCtx.createGain();
      ambientBus = audioCtx.createGain();
      sfxBus.connect(masterBus);
      catBus.connect(masterBus);
      ambientBus.connect(masterBus);
      masterBus.connect(audioCtx.destination);
      syncAudioMixerGains();
      const runWarm = () => {
        if (typeof SFX !== "undefined" && typeof SFX._warmCatStepBufs === "function") {
          SFX._warmCatStepBufs();
        }
      };
      if (typeof requestIdleCallback === "function") {
        requestIdleCallback(runWarm, { timeout: 1200 });
      } else {
        setTimeout(runWarm, 750);
      }
    } else {
      syncAudioMixerGains();
    }
    if (audioCtx.state !== "running") {
      audioCtx.resume().then(() => {
        if (typeof _resumeAmbientIfNeeded === "function") _resumeAmbientIfNeeded();
      }).catch(() => {});
    }
    return audioCtx;
  } catch {
    return null;
  }
}
// Mở khoá AudioContext chắc chắn trên iOS Safari ngay khi chạm lần đầu và tự suspend() khi ẩn app để tiết kiệm pin
["touchstart", "touchend", "pointerdown", "click"].forEach((ev) => {
  document.addEventListener(ev, () => {
    const wantAmbient = (state?.ambientMode || "off") !== "off";
    if (!document.hidden && (isSoundOn() || wantAmbient)) {
      if (!audioCtx && wantAmbient) ensureAudioCtx(true);
      else if (audioCtx && audioCtx.state !== "running") {
        audioCtx.resume().then(() => {
          if (typeof _resumeAmbientIfNeeded === "function") _resumeAmbientIfNeeded();
        }).catch(() => {});
      } else if (audioCtx && wantAmbient && typeof _resumeAmbientIfNeeded === "function") {
        _resumeAmbientIfNeeded();
      }
    }
  }, { passive: true, capture: true });
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    if (audioCtx && audioCtx.state === "running") {
      audioCtx.suspend().catch(() => {});
    }
  } else if (audioCtx && (isSoundOn() || (state?.ambientMode || "off") !== "off")) {
    audioCtx.resume().then(() => {
      if (typeof _resumeAmbientIfNeeded === "function") _resumeAmbientIfNeeded();
    }).catch(() => {});
  }
});
// Tạo buffer nhiễu CỐ ĐỊNH (seeded PRNG + chuẩn hoá biên độ) -> không bao giờ bị biến thiên random giữa các lần bấm!
function getDetNoiseBuffer(ctx, duration, decayPow = 2.6, shape = "decay", seed = 0x54555341) {
  const samples = Math.max(16, Math.floor(ctx.sampleRate * duration));
  const key = `${ctx.sampleRate}_${samples}_${decayPow}_${shape}_${seed}`;
  if (detBufferCache.has(key)) return detBufferCache.get(key);

  const buf = ctx.createBuffer(1, samples, ctx.sampleRate);
  const ch = buf.getChannelData(0);
  let a = seed >>> 0;
  let sumSq = 0;
  for (let i = 0; i < samples; i++) {
    // Mulberry32 deterministic PRNG
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    const rnd = (((t ^ (t >>> 14)) >>> 0) / 4294967296) * 2 - 1;
    const p = i / samples;
    const env = shape === "arch" ? Math.sin(p * Math.PI) : Math.pow(1 - p, decayPow);
    const v = rnd * env;
    ch[i] = v;
    sumSq += v * v;
  }
  // Chuẩn hoá năng lượng RMS để âm lượng luôn đều tăm tắp
  const rms = Math.sqrt(sumSq / samples) || 1;
  const norm = Math.min(2.2, 0.32 / rms);
  for (let i = 0; i < samples; i++) ch[i] = Math.max(-1, Math.min(1, ch[i] * norm));

  detBufferCache.set(key, buf);
  return buf;
}
function playModalResonance(opts) {
  const ctx = ensureAudioCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime + (opts.delay || 0);
    const bodyDur = opts.bodyDur || 0.032;
    const gain = opts.gain || 0.15;
    const outDest = getAudioDest(ctx, opts.dest === "cat");

    if (opts.f1) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = opts.wave || "sine";
      osc.frequency.setValueAtTime(opts.f1, now);
      if (opts.f2 && opts.f2 !== opts.f1) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(85, opts.f2), now + bodyDur);
      }
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(gain, now + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0001, now + bodyDur);
      osc.connect(g);
      g.connect(outDest);
      osc.start(now);
      osc.stop(now + bodyDur + 0.012);
    }

    const modes = opts.modes || [];
    if (modes.length) {
      const nDur = opts.noiseDur || 0.016;
      const buf = getDetNoiseBuffer(ctx, nDur, opts.decayPow || 2.6, opts.shape || "decay", opts.seed || 0x54555341);
      modes.forEach((m) => {
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const bp = ctx.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.value = m.freq;
        bp.Q.value = m.q || 4.8;
        const mg = ctx.createGain();
        const pk = gain * (m.amp || 0.85);
        mg.gain.setValueAtTime(0.0001, now);
        mg.gain.linearRampToValueAtTime(pk, now + 0.0012);
        mg.gain.exponentialRampToValueAtTime(0.0001, now + nDur);
        src.connect(bp);
        bp.connect(mg);
        mg.connect(outDest);
        src.start(now);
      });
    }
  } catch {}
}
function playCleanChime(freq, duration = 0.13, gain = 0.085, delay = 0, overtoneRatio = 2.0, toCat = false) {
  const ctx = ensureAudioCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime + delay;
    const o1 = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    const g1 = ctx.createGain();
    const g2 = ctx.createGain();
    o1.type = "sine";
    o2.type = "triangle";
    o1.frequency.setValueAtTime(freq, now);
    o2.frequency.setValueAtTime(freq * overtoneRatio, now);
    g1.gain.setValueAtTime(0.0001, now);
    g1.gain.linearRampToValueAtTime(gain, now + 0.004);
    g1.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    g2.gain.setValueAtTime(0.0001, now);
    g2.gain.linearRampToValueAtTime(gain * 0.2, now + 0.002);
    g2.gain.exponentialRampToValueAtTime(0.0001, now + Math.min(0.032, duration * 0.4));
    const dest = getAudioDest(ctx, toCat);
    o1.connect(g1);
    o2.connect(g2);
    g1.connect(dest);
    g2.connect(dest);
    o1.start(now);
    o2.start(now);
    o1.stop(now + duration + 0.015);
    o2.stop(now + 0.045);
  } catch {}
}
function playPaperBrush(cutoff = 1250, duration = 0.052, gain = 0.048, delay = 0, seed = 0x11223344, toCat = false) {
  const ctx = ensureAudioCtx();
  if (!ctx) return;
  try {
    const buf = getDetNoiseBuffer(ctx, duration, 1.0, "arch", seed);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = cutoff;
    bp.Q.value = 1.05;
    const g = ctx.createGain();
    const now = ctx.currentTime + delay;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gain, now + duration * 0.28);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    src.connect(bp);
    bp.connect(g);
    g.connect(getAudioDest(ctx, toCat));
    src.start(now);
  } catch {}
}
// Bộ phát chất liệu âm chuẩn cho từng giọng (pitchScale giúp mỗi mục có sắc thái riêng rõ rệt)
function playVoiceStrike(voice, pitchScale = 1.0, delay = 0, gainScale = 1.0, toCat = false) {
  if (voice === "off") return;
  const ps = pitchScale;
  const gs = gainScale;
  const dest = toCat ? "cat" : "sfx";
  if (voice === "marble") {
    playModalResonance({
      delay, dest, f1: 310 * ps, f2: 165 * ps, bodyDur: 0.032, gain: 0.15 * gs, wave: "sine",
      noiseDur: 0.017, decayPow: 2.8, seed: 0x202601,
      modes: [{ freq: 1180 * ps, q: 5.5, amp: 0.92 }, { freq: 2380 * ps, q: 6.2, amp: 0.48 }],
    });
  } else if (voice === "tactile") {
    playModalResonance({
      delay, dest, f1: 500 * ps, f2: 330 * ps, bodyDur: 0.011, gain: 0.075 * gs, wave: "triangle",
      noiseDur: 0.008, seed: 0x202602, modes: [{ freq: 2450 * ps, q: 3.8, amp: 0.75 }],
    });
    playModalResonance({
      delay: delay + 0.012, dest, f1: 365 * ps, f2: 185 * ps, bodyDur: 0.032, gain: 0.15 * gs, wave: "triangle",
      noiseDur: 0.015, seed: 0x202603, modes: [{ freq: 1560 * ps, q: 4.2, amp: 0.88 }],
    });
  } else if (voice === "console") {
    playModalResonance({
      delay, dest, f1: 510 * ps, f2: 375 * ps, bodyDur: 0.024, gain: 0.12 * gs, wave: "sine",
      noiseDur: 0.01, seed: 0x202604, modes: [{ freq: 2150 * ps, q: 5.0, amp: 0.55 }],
    });
  } else if (voice === "watch") {
    playModalResonance({
      delay, dest, f1: 280 * ps, f2: 175 * ps, bodyDur: 0.015, gain: 0.12 * gs, wave: "sine",
      noiseDur: 0.007, decayPow: 3.4, seed: 0x202605,
      modes: [{ freq: 2850 * ps, q: 6.2, amp: 1.0 }, { freq: 4350 * ps, q: 6.5, amp: 0.5 }],
    });
  } else {
    // "paper" — lật giấy + gõ bìa gỗ đặc ấm
    playPaperBrush(1050 * ps, 0.048, 0.046 * gs, delay, 0x202606, toCat);
    playModalResonance({
      delay: delay + 0.014, dest, f1: 245 * ps, f2: 135 * ps, bodyDur: 0.036, gain: 0.14 * gs, wave: "sine",
      noiseDur: 0.015, decayPow: 2.5, seed: 0x202607, modes: [{ freq: 920 * ps, q: 3.2, amp: 0.72 }],
    });
  }
}
const SFX = {
  // 1. Nút bấm hành động chung
  tap() {
    const v = getSectionVoice("book");
    if (v === "off") return;
    markSfx();
    triggerHaptic("light");
    if (isSciFiAudioActive()) {
      playSciFiHoloBeep(1140, 0.068, 0.052, 0);
      return;
    }
    if (isGlassAudioActive()) {
      playGlassDroplet(920, 0.12, 0.064, 0);
      return;
    }
    if (isEmbossAudioActive()) {
      playEmbossPress(1.0, 0.125, 0);
      return;
    }
    if (isMangaAudioActive()) {
      playMangaInkSnap(1.04, 0.12, 0);
      return;
    }
    if (isWizardAudioActive()) {
      playWizardCelesta(987.77, 0.14, 0.046, 0);
      return;
    }
    if (isLotrAudioActive()) {
      playLotrStoneClick(1.04, 0, 0.12);
      return;
    }
    playVoiceStrike(v, 1.0, 0, 0.92);
  },

  // Thanh chuyển ngăn kệ đầu trang (tự chia bậc âm theo số ngăn hiện có)
  groupSwitch(idx = 0, total = 4) {
    if (!isSoundOn()) return;
    markSfx();
    triggerHaptic("light");
    const t = Math.max(2, Number(total) || 4);
    const ratio = Math.max(0, Math.min(1, idx / (t - 1)));
    if (isSciFiAudioActive()) {
      playSciFiHoloBeep(880 + ratio * 540, 0.075, 0.054, 0);
      playSciFiSaberSwing(true, 0.92 + ratio * 0.24, 0.16, 0.055, 0.01);
      return;
    }
    if (isGlassAudioActive()) {
      const scale = [659.25, 783.99, 880.0, 1046.5, 1174.66];
      const f = scale[Math.min(scale.length - 1, Math.round(ratio * (scale.length - 1)))];
      playGlassDroplet(f, 0.14, 0.068, 0);
      return;
    }
    if (isEmbossAudioActive()) {
      playEmbossPress(0.9 + ratio * 0.28, 0.13, 0);
      return;
    }
    if (isMangaAudioActive()) {
      playMangaInkSnap(0.94 + ratio * 0.30, 0.125, 0);
      return;
    }
    if (isChiikawaAudioActive()) {
      const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
      const f = scale[Math.min(scale.length - 1, Math.round(ratio * (scale.length - 1)))];
      playCleanChime(f, 0.085, 0.052, 0, 2.0);
      return;
    }
    if (isWizardAudioActive()) {
      const scale = [493.88, 659.25, 783.99, 739.99, 987.77, 1174.66];
      const f = scale[Math.min(scale.length - 1, Math.round(ratio * (scale.length - 1)))];
      playWizardCelesta(f, 0.24, 0.056, 0);
      return;
    }
    if (isLotrAudioActive()) {
      const scale = [392.0, 440.0, 523.25, 587.33, 659.25, 783.99];
      const f = scale[Math.min(scale.length - 1, Math.round(ratio * (scale.length - 1)))];
      playLotrHarpPluck(f, 0.24, 0.078, 0);
      return;
    }
    const pitch = 0.94 + ratio * 0.30;
    playVoiceStrike("console", pitch, 0, 0.92);
  },

  // 2. Thanh lọc chip / NXB / Chế độ Lưới-Dòng-Kệ / %CK (cố định Tactile giòn nhẹ)
  filter() {
    const v = getSectionVoice("filter");
    if (v === "off") return;
    markSfx();
    triggerHaptic("light");
    if (isSciFiAudioActive()) {
      playSciFiHoloBeep(1420, 0.058, 0.048, 0);
      return;
    }
    if (isGlassAudioActive()) {
      playGlassDroplet(1120, 0.10, 0.056, 0);
      return;
    }
    if (isEmbossAudioActive()) {
      playEmbossPress(1.22, 0.11, 0);
      return;
    }
    if (isMangaAudioActive()) {
      playMangaInkSnap(1.24, 0.105, 0);
      return;
    }
    if (isChiikawaAudioActive()) {
      playCleanChime(1046.5, 0.075, 0.045, 0, 2.0);
      return;
    }
    if (isWizardAudioActive()) {
      playWizardCelesta(1174.66, 0.12, 0.042, 0);
      return;
    }
    if (isLotrAudioActive()) {
      playLotrStoneClick(1.22, 0, 0.11);
      return;
    }
    playVoiceStrike(v, 1.26, 0, 0.86);
  },

  // 3. 4 Tab chính dưới đáy: MỖI TAB 1 ĐẶC TRƯNG & CAO ĐỘ RIÊNG BIỆT!
  tab(tabName = "books") {
    const v = getSectionVoice("tabs");
    if (v === "off") return;
    markSfx();
    triggerHaptic("medium");
    if (isSciFiAudioActive()) {
      const fMap = { books: 780, merch: 1020, news: 1280, spending: 1520 };
      const f = fMap[tabName] || 960;
      playSciFiSaberSwing(true, 0.88 + (f - 780) / 2200, 0.18, 0.072, 0);
      playSciFiHoloBeep(f, 0.075, 0.052, 0.025);
      return;
    }
    if (isGlassAudioActive()) {
      const fMap = { books: 659.25, merch: 783.99, news: 987.77, spending: 1174.66 };
      const f = fMap[tabName] || 783.99;
      playGlassDroplet(f, 0.15, 0.072, 0);
      playCleanChime(f * 1.5, 0.11, 0.036, 0.035, 2.756);
      return;
    }
    if (isEmbossAudioActive()) {
      const pMap = { books: 0.9, merch: 1.06, news: 1.2, spending: 1.34 };
      playEmbossPress(pMap[tabName] || 1.0, 0.14, 0);
      return;
    }
    if (isMangaAudioActive()) {
      const pMap = { books: 0.92, merch: 1.1, news: 1.25, spending: 1.4 };
      playMangaInkSnap(pMap[tabName] || 1.0, 0.135, 0);
      return;
    }
    if (isChiikawaAudioActive()) {
      const fMap = { books: 587.33, merch: 659.25, news: 783.99, spending: 880.0 };
      const f = fMap[tabName] || 659.25;
      playVoiceStrike("console", 1.06, 0, 0.45);
      playCleanChime(f, 0.09, 0.048, 0.012, 2.0);
      return;
    }
    if (isWizardAudioActive()) {
      const fMap = { books: 659.25, merch: 783.99, news: 880.0, spending: 987.77 };
      const f = fMap[tabName] || 659.25;
      playPaperBrush(1180, 0.045, 0.028, 0, 0x485002);
      playWizardCelesta(f, 0.24, 0.056, 0.008);
      if (tabName === "merch") playWizardCelesta(f * 1.5, 0.20, 0.040, 0.055);
      return;
    }
    if (isLotrAudioActive()) {
      if (tabName === "books") {
        playPaperBrush(880, 0.05, 0.04, 0, 0x4c01);
        playLotrHarpPluck(392.0, 0.26, 0.076, 0.01);
      } else if (tabName === "merch") {
        playLotrHarpPluck(523.25, 0.24, 0.072, 0);
        playCleanChime(1046.5, 0.18, 0.052, 0.05, 2.0);
      } else if (tabName === "news") {
        playPaperBrush(1420, 0.06, 0.045, 0, 0x4c02);
        playLotrHarpPluck(587.33, 0.24, 0.074, 0.015);
      } else if (tabName === "spending") {
        playLotrStoneClick(1.12, 0, 0.11);
        playLotrHornNote(261.63, 0.22, 0.064, 0.02);
      } else {
        playLotrHarpPluck(440.0, 0.22, 0.072, 0);
      }
      return;
    }
    if (tabName === "books") {
      // Tủ sách: trầm ấm chắc tay (bìa sách)
      playPaperBrush(920, 0.045, 0.036, 0, 0x3101);
      playVoiceStrike(v, 0.9, 0.01, 1.0);
    } else if (tabName === "merch") {
      // Quà & Đồ: sáng trong nhẹ (hộp quà)
      playVoiceStrike(v, 1.15, 0, 0.92);
      playCleanChime(523.25, 0.085, 0.055, 0.016, 2.0);
    } else if (tabName === "news") {
      // Săn kèo: tiếng giở trang sắc gọn
      playPaperBrush(1680, 0.055, 0.052, 0, 0x3103);
      playVoiceStrike(v, 1.28, 0.018, 0.85);
    } else if (tabName === "spending") {
      // Chi tiêu: tiếng phím tính tiền sắc rõ
      playVoiceStrike(v, 1.38, 0, 0.9);
      playVoiceStrike(v, 1.62, 0.042, 0.65);
    } else {
      playVoiceStrike(v, 1.0, 0, 0.9);
    }
  },

  // 4. Mở thẻ sách / Mở mục / Mở tập (2 nhịp lật mở đi lên)
  openBook() {
    const v = getSectionVoice("book");
    if (v === "off") return;
    markSfx();
    triggerHaptic("light");
    if (isSciFiAudioActive()) {
      playSciFiSaberSwing(true, 1.05, 0.22, 0.082, 0);
      playSciFiHoloBeep(1360, 0.07, 0.048, 0.055);
      return;
    }
    if (isGlassAudioActive()) {
      playGlassDroplet(783.99, 0.13, 0.066, 0);
      playGlassDroplet(1046.5, 0.16, 0.07, 0.048);
      return;
    }
    if (isEmbossAudioActive()) {
      playPaperBrush(1040, 0.048, 0.036, 0, 0x454d01);
      playEmbossPress(0.95, 0.12, 0.01);
      playEmbossPress(1.2, 0.11, 0.055);
      return;
    }
    if (isMangaAudioActive()) {
      playPaperBrush(1980, 0.055, 0.052, 0, 0x4d4e01);
      playMangaInkSnap(1.12, 0.125, 0.025);
      return;
    }
    if (isChiikawaAudioActive()) {
      playPaperBrush(1180, 0.042, 0.032, 0, 0x3199);
      playCleanChime(659.25, 0.075, 0.045, 0.008, 2.0);
      playCleanChime(880.0, 0.095, 0.048, 0.052, 2.0);
      return;
    }
    if (isWizardAudioActive()) {
      playPaperBrush(1060, 0.048, 0.032, 0, 0x485003);
      playWizardCelesta(659.25, 0.18, 0.052, 0);
      playWizardCelesta(987.77, 0.24, 0.056, 0.048);
      return;
    }
    if (isLotrAudioActive()) {
      playPaperBrush(960, 0.05, 0.04, 0, 0x4c03);
      playLotrHarpPluck(440.0, 0.22, 0.07, 0);
      playLotrHarpPluck(587.33, 0.26, 0.072, 0.055);
      return;
    }
    playVoiceStrike(v, 0.92, 0, 0.9);
    playVoiceStrike(v, 1.2, 0.042, 0.85);
  },

  // Mở bảng/modal chung (chỉ kêu nếu trước đó chưa có tiếng chuyên biệt như openBook / shelfPull / shutter)
  open() {
    if (performance.now() - lastSfxAt < 320) return;
    const v = getSectionVoice("book");
    if (v === "off") return;
    markSfx();
    if (isSciFiAudioActive()) {
      playSciFiHoloBeep(1080, 0.065, 0.048, 0);
      playSciFiHoloBeep(1440, 0.075, 0.052, 0.042);
      return;
    }
    if (isGlassAudioActive()) {
      playGlassDroplet(740, 0.12, 0.06, 0);
      playGlassDroplet(987.77, 0.14, 0.064, 0.045);
      return;
    }
    if (isEmbossAudioActive()) {
      playEmbossPress(0.94, 0.12, 0);
      playEmbossPress(1.18, 0.11, 0.048);
      return;
    }
    if (isMangaAudioActive()) {
      playPaperBrush(1780, 0.048, 0.045, 0, 0x4d4e10);
      playMangaInkSnap(1.08, 0.12, 0.022);
      return;
    }
    if (isChiikawaAudioActive()) {
      playCleanChime(659.25, 0.08, 0.044, 0, 2.0);
      playCleanChime(880.0, 0.10, 0.048, 0.048, 2.0);
      return;
    }
    if (isWizardAudioActive()) {
      playWizardCelesta(659.25, 0.16, 0.048, 0);
      playWizardCelesta(987.77, 0.22, 0.052, 0.045);
      return;
    }
    if (isLotrAudioActive()) {
      playLotrHarpPluck(440.0, 0.20, 0.066, 0);
      playLotrHarpPluck(587.33, 0.24, 0.068, 0.05);
      return;
    }
    playVoiceStrike(v, 0.95, 0, 0.85);
    playVoiceStrike(v, 1.18, 0.045, 0.8);
  },

  // 5. Rút sách khỏi Kệ gỗ (tiếng trượt ma sát + khấc rút riêng biệt cho chế độ Kệ)
  shelfPull() {
    const v = getSectionVoice("shelf");
    if (v === "off") return;
    markSfx();
    if (isSciFiAudioActive()) {
      playSciFiSaberSwing(true, 0.96, 0.18, 0.068, 0);
      playSciFiHoloBeep(1240, 0.065, 0.046, 0.032);
      return;
    }
    if (isGlassAudioActive()) {
      playPaperBrush(1260, 0.055, 0.032, 0, 0x4102);
      playGlassDroplet(783.99, 0.12, 0.06, 0.015);
      playGlassDroplet(1046.5, 0.14, 0.064, 0.058);
      return;
    }
    if (isEmbossAudioActive()) {
      playPaperBrush(920, 0.064, 0.046, 0, 0x4103);
      playEmbossPress(0.92, 0.125, 0.022);
      playEmbossPress(1.16, 0.115, 0.06);
      return;
    }
    if (isMangaAudioActive()) {
      playPaperBrush(1860, 0.062, 0.052, 0, 0x4104);
      playMangaInkSnap(1.0, 0.12, 0.025);
      playMangaInkSnap(1.24, 0.105, 0.062);
      return;
    }
    if (isChiikawaAudioActive()) {
      playPaperBrush(1140, 0.05, 0.034, 0, 0x4105);
      playCleanChime(587.33, 0.075, 0.044, 0.02, 2.0);
      playCleanChime(783.99, 0.09, 0.046, 0.06, 2.0);
      return;
    }
    if (isWizardAudioActive()) {
      playPaperBrush(1060, 0.056, 0.036, 0, 0x4106);
      playWizardCelesta(587.33, 0.16, 0.048, 0.02);
      playWizardCelesta(880.0, 0.20, 0.05, 0.062);
      return;
    }
    if (isLotrAudioActive()) {
      playPaperBrush(900, 0.064, 0.044, 0, 0x4107);
      playLotrHarpPluck(392.0, 0.20, 0.068, 0.02);
      playLotrHarpPluck(523.25, 0.22, 0.066, 0.062);
      return;
    }
    playPaperBrush(980, 0.072, 0.052, 0, 0x4101);
    playVoiceStrike(v, 0.94, 0.028, 0.92);
    playVoiceStrike(v, 1.22, 0.064, 0.82);
  },

  // 6. Đóng bảng / Huỷ / Quay lại (1 nhịp trầm gọn gập xuống)
  close() {
    const v = getSectionVoice("close");
    if (v === "off") return;
    markSfx();
    if (isSciFiAudioActive()) {
      playSciFiSaberSwing(false, 0.94, 0.14, 0.058, 0);
      playSciFiHoloBeep(720, 0.058, 0.042, 0.015);
      return;
    }
    if (isGlassAudioActive()) {
      playGlassDroplet(620, 0.11, 0.058, 0);
      return;
    }
    if (isEmbossAudioActive()) {
      playEmbossPress(0.78, 0.125, 0);
      return;
    }
    if (isMangaAudioActive()) {
      playMangaInkSnap(0.82, 0.12, 0);
      return;
    }
    if (isChiikawaAudioActive()) {
      playCleanChime(523.25, 0.075, 0.042, 0, 2.0);
      return;
    }
    if (isWizardAudioActive()) {
      playWizardCelesta(523.25, 0.15, 0.046, 0);
      return;
    }
    if (isLotrAudioActive()) {
      playLotrStoneClick(0.80, 0, 0.115);
      return;
    }
    playVoiceStrike(v, 0.78, 0, 0.9);
  },

  // 7. Thêm nhanh 1 tập / Gắn ảnh / Bật tiếng
  pop() {
    const v = getSectionVoice("save");
    if (v === "off") return;
    markSfx();
    if (isSciFiAudioActive()) {
      playSciFiHoloBeep(1320, 0.065, 0.052, 0);
      playSciFiHoloBeep(1760, 0.08, 0.048, 0.028);
      return;
    }
    if (isGlassAudioActive()) {
      playGlassDroplet(987.77, 0.12, 0.064, 0);
      playCleanChime(1480, 0.10, 0.04, 0.022, 2.756);
      return;
    }
    if (isEmbossAudioActive()) {
      playEmbossPress(1.14, 0.125, 0);
      playCleanChime(659.25, 0.09, 0.048, 0.02, 2.0);
      return;
    }
    if (isMangaAudioActive()) {
      playMangaInkSnap(1.18, 0.125, 0);
      playCleanChime(880.0, 0.08, 0.045, 0.02, 2.0);
      return;
    }
    if (isChiikawaAudioActive()) {
      playCleanChime(880.0, 0.08, 0.048, 0, 2.0);
      playCleanChime(1174.66, 0.10, 0.052, 0.028, 2.0);
      return;
    }
    if (isWizardAudioActive()) {
      playWizardCelesta(880.0, 0.14, 0.05, 0);
      playWizardCelesta(1174.66, 0.18, 0.048, 0.028);
      return;
    }
    if (isLotrAudioActive()) {
      playLotrHarpPluck(587.33, 0.18, 0.072, 0);
      playCleanChime(1174.66, 0.14, 0.044, 0.024, 2.0);
      return;
    }
    playVoiceStrike(v, 1.12, 0, 0.95);
    playCleanChime(587.33, 0.095, 0.065, 0.02, 2.0);
  },

  // Đổi trạng thái Quà (2 bậc rõ ràng: Đã có / Đang săn)
  status(idx = 0) {
    const v = getSectionVoice("filter");
    if (v === "off") return;
    markSfx();
    const step = Math.abs(idx | 0) % 3;
    if (isSciFiAudioActive()) {
      const fs = [920, 1220, 1520];
      playSciFiHoloBeep(fs[step], 0.07, 0.052, 0);
      return;
    }
    if (isGlassAudioActive()) {
      const fs = [740, 987.77, 1244.51];
      playGlassDroplet(fs[step], 0.13, 0.064, 0);
      return;
    }
    if (isEmbossAudioActive()) {
      const ps = [0.92, 1.08, 1.24];
      playEmbossPress(ps[step], 0.125, 0);
      return;
    }
    if (isMangaAudioActive()) {
      const ps = [0.96, 1.12, 1.30];
      playMangaInkSnap(ps[step], 0.12, 0);
      return;
    }
    if (isChiikawaAudioActive()) {
      const fs = [659.25, 783.99, 987.77];
      playCleanChime(fs[step], 0.095, 0.048, 0, 2.0);
      return;
    }
    if (isWizardAudioActive()) {
      const fs = [659.25, 783.99, 987.77];
      playWizardCelesta(fs[step], 0.18, 0.05, 0);
      return;
    }
    if (isLotrAudioActive()) {
      const fs = [440.0, 523.25, 659.25];
      playLotrHarpPluck(fs[step], 0.20, 0.07, 0);
      return;
    }
    const freqs = [392.0, 493.88, 587.33];
    playVoiceStrike(v, 1.05 + step * 0.14, 0, 0.82);
    playCleanChime(freqs[step], 0.11, 0.075, 0.014, 2.0);
  },

  // 8. Lưu thành công / Nhập nhiều bộ / AI đọc xong
  success() {
    const v = getSectionVoice("save");
    if (v === "off") return;
    markSfx();
    triggerHaptic("celebrate");
    if (isSciFiAudioActive()) {
      playSciFiSaberSwing(true, 1.0, 0.22, 0.082, 0);
      playSciFiHoloBeep(1046.5, 0.08, 0.054, 0.04);
      playSciFiHoloBeep(1318.51, 0.08, 0.056, 0.105);
      playSciFiHoloBeep(1567.98, 0.14, 0.062, 0.17);
      return;
    }
    if (isGlassAudioActive()) {
      playGlassDroplet(783.99, 0.14, 0.068, 0);
      playGlassDroplet(987.77, 0.15, 0.072, 0.065);
      playGlassDroplet(1318.51, 0.22, 0.076, 0.13);
      return;
    }
    if (isChiikawaAudioActive()) {
      // 3 nốt glockenspiel pastel cực ngắn (~0.25s) kiểu chuyển cảnh tập Chiikawa
      if (audioCtx) _stopActiveCkVoices(audioCtx);
      playCleanChime(1318.51, 0.12, 0.056, 0, 2.0);
      playCleanChime(1661.22, 0.13, 0.058, 0.075, 2.0);
      playCleanChime(1975.53, 0.22, 0.064, 0.15, 2.0);
      return;
    }
    if (isWizardAudioActive()) {
      playWizardCelesta(493.88, 0.18, 0.052, 0);
      playWizardCelesta(659.25, 0.20, 0.056, 0.055);
      playWizardCelesta(783.99, 0.22, 0.058, 0.11);
      playWizardCelesta(987.77, 0.34, 0.062, 0.17);
      return;
    }
    if (isLotrAudioActive()) {
      playLotrHarpPluck(392.0, 0.22, 0.07, 0);
      playLotrHarpPluck(523.25, 0.26, 0.076, 0.06);
      playLotrHornNote(261.63, 0.30, 0.066, 0.04);
      playLotrHarpPluck(783.99, 0.36, 0.072, 0.13);
      return;
    }
    playVoiceStrike(v, 0.96, 0, 0.95);
    playVoiceStrike(v, 1.26, 0.055, 0.88);
    playCleanChime(523.25, 0.12, 0.07, 0.045, 2.0);
    playCleanChime(659.25, 0.18, 0.085, 0.11, 2.0);
  },

  // 9. Xoá (2 nhịp rơi trầm dứt khoát)
  del() {
    const v = getSectionVoice("del");
    if (v === "off") return;
    markSfx();
    triggerHaptic("medium");
    if (isSciFiAudioActive()) {
      playSciFiSaberSwing(false, 0.88, 0.20, 0.085, 0);
      playSciFiHoloBeep(540, 0.08, 0.05, 0.05);
      return;
    }
    if (isChiikawaAudioActive()) {
      playCleanChime(659.25, 0.08, 0.044, 0, 2.0);
      playCleanChime(493.88, 0.11, 0.048, 0.06, 2.0);
      return;
    }
    if (isWizardAudioActive()) {
      playWizardWandSpark(false, 0.044, 0);
      return;
    }
    if (isLotrAudioActive()) {
      playLotrDrumThud(96, 0.14, 0.13, 0);
      playLotrDrumThud(68, 0.18, 0.14, 0.075);
      return;
    }
    playVoiceStrike(v, 0.95, 0, 1.0);
    playVoiceStrike(v, 0.68, 0.056, 1.05);
  },

  // Hoàn tác (2 nhịp kéo ngược đi lên)
  undo() {
    const v = getSectionVoice("del");
    if (v === "off") return;
    markSfx();
    if (isSciFiAudioActive()) {
      playSciFiHoloBeep(760, 0.065, 0.046, 0);
      playSciFiHoloBeep(1160, 0.08, 0.054, 0.048);
      return;
    }
    if (isGlassAudioActive()) {
      playGlassDroplet(659.25, 0.12, 0.058, 0);
      playGlassDroplet(987.77, 0.14, 0.066, 0.048);
      return;
    }
    if (isEmbossAudioActive()) {
      playEmbossPress(0.84, 0.115, 0);
      playEmbossPress(1.16, 0.125, 0.05);
      return;
    }
    if (isMangaAudioActive()) {
      playMangaInkSnap(0.86, 0.11, 0);
      playMangaInkSnap(1.18, 0.125, 0.048);
      return;
    }
    if (isChiikawaAudioActive()) {
      playCleanChime(587.33, 0.08, 0.044, 0, 2.0);
      playCleanChime(880.0, 0.11, 0.05, 0.05, 2.0);
      return;
    }
    if (isWizardAudioActive()) {
      playWizardCelesta(587.33, 0.15, 0.046, 0);
      playWizardCelesta(880.0, 0.21, 0.052, 0.05);
      return;
    }
    if (isLotrAudioActive()) {
      playLotrHarpPluck(392.0, 0.18, 0.066, 0);
      playLotrHarpPluck(587.33, 0.24, 0.072, 0.05);
      return;
    }
    playVoiceStrike(v, 0.76, 0, 0.9);
    playVoiceStrike(v, 1.18, 0.05, 0.95);
  },

  // 10. Chụp bìa AI (Màn trập máy ảnh cơ)
  shutter() {
    const v = getSectionVoice("camera");
    if (v === "off") return;
    markSfx();
    if (isSciFiAudioActive()) {
      playSciFiHoloBeep(1680, 0.048, 0.052, 0);
      playSciFiHoloBeep(1120, 0.055, 0.044, 0.048);
      return;
    }
    if (isGlassAudioActive()) {
      playGlassDroplet(1320, 0.085, 0.062, 0);
      playGlassDroplet(980, 0.095, 0.052, 0.048);
      return;
    }
    if (isEmbossAudioActive()) {
      playEmbossPress(1.22, 0.13, 0);
      playEmbossPress(0.96, 0.11, 0.05);
      return;
    }
    if (isMangaAudioActive()) {
      playMangaInkSnap(1.26, 0.13, 0);
      playMangaInkSnap(0.98, 0.11, 0.048);
      return;
    }
    if (isChiikawaAudioActive()) {
      playCleanChime(1318.51, 0.06, 0.048, 0, 2.0);
      playCleanChime(987.77, 0.07, 0.042, 0.048, 2.0);
      return;
    }
    if (isWizardAudioActive()) {
      playWizardCelesta(1174.66, 0.12, 0.048, 0);
      playWizardCelesta(880.0, 0.14, 0.042, 0.05);
      return;
    }
    if (isLotrAudioActive()) {
      playLotrStoneClick(1.26, 0, 0.12);
      playLotrStoneClick(0.98, 0.05, 0.10);
      return;
    }
    playVoiceStrike(v, 1.18, 0, 1.0);
    playVoiceStrike(v, 0.92, 0.052, 0.82);
  },

  // Công tắc đèn Đèn bàn / Giấy ấm
  lamp(toDark) {
    const v = getSectionVoice("filter");
    if (v === "off") return;
    markSfx();
    if (isSciFiAudioActive()) {
      playSciFiSaberSwing(!toDark, toDark ? 0.88 : 1.1, 0.16, 0.068, 0);
      playSciFiHoloBeep(toDark ? 820 : 1480, 0.065, 0.046, 0.02);
      return;
    }
    if (isGlassAudioActive()) {
      playGlassDroplet(toDark ? 720 : 1140, 0.13, 0.062, 0);
      return;
    }
    if (isEmbossAudioActive()) {
      playEmbossPress(toDark ? 0.86 : 1.22, 0.13, 0);
      return;
    }
    if (isMangaAudioActive()) {
      playMangaInkSnap(toDark ? 0.88 : 1.24, 0.125, 0);
      return;
    }
    if (isChiikawaAudioActive()) {
      playCleanChime(toDark ? 659.25 : 1046.5, 0.09, 0.048, 0, 2.0);
      return;
    }
    if (isWizardAudioActive()) {
      playWizardWandSpark(!toDark, 0.044, 0);
      return;
    }
    if (isLotrAudioActive()) {
      playLotrHarpPluck(toDark ? 392.0 : 587.33, 0.20, 0.07, 0);
      return;
    }
    playVoiceStrike(v, toDark ? 0.84 : 1.24, 0, 1.0);
  },

  // Báo lỗi
  error() {
    if (!isSoundOn()) return;
    markSfx();
    if (isSciFiAudioActive()) {
      playSciFiHoloBeep(540, 0.075, 0.056, 0);
      playSciFiHoloBeep(410, 0.11, 0.06, 0.085);
      return;
    }
    if (isGlassAudioActive()) {
      playGlassDroplet(520, 0.11, 0.062, 0);
      playGlassDroplet(390, 0.14, 0.062, 0.09);
      return;
    }
    if (isEmbossAudioActive()) {
      playEmbossPress(0.76, 0.14, 0);
      playEmbossPress(0.64, 0.14, 0.09);
      return;
    }
    if (isMangaAudioActive()) {
      playMangaInkSnap(0.78, 0.135, 0);
      playMangaInkSnap(0.64, 0.135, 0.09);
      return;
    }
    if (isChiikawaAudioActive()) {
      playCleanChime(587.33, 0.085, 0.048, 0, 2.0);
      playCleanChime(440.0, 0.12, 0.052, 0.09, 2.0);
      return;
    }
    if (isWizardAudioActive()) {
      playWizardCelesta(523.25, 0.14, 0.048, 0);
      playWizardCelesta(392.0, 0.18, 0.052, 0.09);
      return;
    }
    if (isLotrAudioActive()) {
      playLotrDrumThud(104, 0.12, 0.12, 0);
      playLotrDrumThud(76, 0.16, 0.13, 0.09);
      return;
    }
    playModalResonance({
      f1: 230, f2: 145, bodyDur: 0.038, gain: 0.15, wave: "triangle",
      noiseDur: 0.015, seed: 0x9901, modes: [{ freq: 720, q: 3.8, amp: 0.7 }],
    });
    playModalResonance({
      delay: 0.095, f1: 195, f2: 120, bodyDur: 0.048, gain: 0.15, wave: "triangle",
      noiseDur: 0.018, seed: 0x9902, modes: [{ freq: 600, q: 3.8, amp: 0.7 }],
    });
  },

  _catStepIdx: 0,
  _lastRunStepMs: 0,
  _catStepBufs: new Map(),
  _catStepWarmed: false,
  _warmCatStepBufs() {
    if (this._catStepWarmed || !audioCtx) return;
    this._catStepWarmed = true;
    try {
      for (let s = 0; s < 4; s++) {
        this._getCatStepBuf(audioCtx, false, s);
        this._getCatStepBuf(audioCtx, true, s);
      }
    } catch {}
  },
  _getCatStepBuf(ctx, isFast, step) {
    const sr = ctx.sampleRate || 44100;
    const key = `${sr}_${isFast ? 1 : 0}_${step}`;
    let buf = this._catStepBufs.get(key);
    if (buf) return buf;
    const bases = isFast ? [340, 405, 370, 445] : [295, 345, 315, 375];
    const f0 = bases[step];
    const ratio = 2.65;
    const dur = isFast ? 0.038 : 0.046;
    const peak = isFast ? 0.102 : 0.078;
    const len = Math.max(32, Math.ceil((dur + 0.004) * sr));
    buf = ctx.createBuffer(1, len, sr);
    const ch = buf.getChannelData(0);

    // 2nd-order RBJ lowpass (fc = 1950Hz, Q = 1.4)
    const w0 = (2 * Math.PI * 1950) / sr;
    const cosW = Math.cos(w0);
    const alpha = Math.sin(w0) / (2 * 1.4);
    const a0 = 1 + alpha;
    const b0 = ((1 - cosW) * 0.5) / a0;
    const b1 = (1 - cosW) / a0;
    const b2 = b0;
    const a1 = (-2 * cosW) / a0;
    const a2 = (1 - alpha) / a0;

    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    let ph1 = 0, ph2 = 0;
    const rampEnd = dur * 0.84;
    const holdEnd = dur * 0.62;
    const atkEnd = 0.002;
    const decayLen = Math.max(0.001, dur - holdEnd);

    for (let i = 0; i < len; i++) {
      const t = i / sr;
      if (t > dur) {
        ch[i] = 0;
        continue;
      }
      const pFreq = Math.min(1, t / rampEnd);
      const freq = f0 * Math.pow(ratio, pFreq);
      ph1 = (ph1 + freq / sr) % 1;
      ph2 = (ph2 + (freq * 1.5) / sr) % 1;
      const tri = 4 * Math.abs(ph1 - 0.5) - 1;
      const sq = ph2 < 0.5 ? 1 : -1;
      const raw = tri + 0.16 * sq;

      const y = b0 * raw + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
      x2 = x1; x1 = raw;
      y2 = y1; y1 = y;

      let env = 0;
      if (t < atkEnd) {
        env = peak * (t / atkEnd);
      } else if (t < holdEnd) {
        env = peak * (1 - 0.1 * ((t - atkEnd) / Math.max(0.0001, holdEnd - atkEnd)));
      } else {
        const dp = (t - holdEnd) / decayLen;
        env = peak * 0.9 * Math.pow(0.0001 / (peak * 0.9), dp);
      }
      ch[i] = y * env;
    }
    this._catStepBufs.set(key, buf);
    return buf;
  },
  // Tiếng Bubble Pop dựng sẵn trong AudioBuffer -> mỗi bước chỉ tạo đúng 1 BufferSourceNode duy nhất
  catRunStep(isFast = false) {
    if (!isCatSoundOn()) return;
    const nowMs = performance.now();
    if (isChiikawaAudioActive() && nowMs < _ckVoiceBusyUntilMs) return;
    const minGap = isFast ? 68 : 102;
    if (nowMs - this._lastRunStepMs < minGap) return;
    this._lastRunStepMs = nowMs;

    runWithAudioCtx((ctx) => {
      try {
        const step = this._catStepIdx++ % 4;
        const src = ctx.createBufferSource();
        src.buffer = this._getCatStepBuf(ctx, isFast, step);
        src.connect(getCatDest(ctx));
        src.start(ctx.currentTime);
      } catch {}
    });
  },
  catStep(isFast = false) {
    if (!isCatSoundOn()) return;
    markSfx();
    this.catRunStep(isFast);
  },
  _catMeowIdx: 0,
  _catTiredIdx: 0,
  catMeow(mood = "normal", charId = "") {
    if (!isCatSoundOn()) return;
    markSfx();
    if (isChiikawaAudioActive()) {
      playChiikawaCharSound(charId || "chiikawa", mood);
      return;
    }
    if (isSciFiAudioActive()) {
      playSciFiDroidChirp(mood);
      if (getSciFiAudioFaction() !== "vader") {
        playCatMeowVoice({ delay: 0.05, fStart: 700, fPeak: 1120, fEnd: 880, dur: 0.22, peakAt: 0.44, gain: 0.075 });
      }
      return;
    }
    if (isWizardAudioActive()) {
      playWizardCelesta(mood === "happy" || mood === "celebrate" ? 987.77 : 783.99, 0.16, 0.028, 0.02);
    }
    if (isLotrAudioActive()) {
      // Kích hoạt đầy đủ nhạc hiệu 9 nhân vật Trung Địa + tiếng mèo Nori ấm áp
      const resolvedLotr = resolveLotrAudioChar(charId);
      playLotrCharVoice(resolvedLotr, mood);
      playCatMeowVoice({ delay: 0.06, fStart: 680, fPeak: 1080, fEnd: 840, dur: 0.24, peakAt: 0.42, gain: 0.078 });
      return;
    }
    if (mood === "happy" || mood === "celebrate") {
      playCatMeowVoice({ fStart: 720, fPeak: 1160, fEnd: 920, dur: 0.24, peakAt: 0.45, gain: 0.12 });
      playCatMeowVoice({ delay: 0.22, fStart: 800, fPeak: 1280, fEnd: 1000, dur: 0.3, peakAt: 0.42, gain: 0.125 });
    } else if (mood === "sleepy") {
      // Tiếng ngáp / kêu buồn ngủ tụt tông dịu nhẹ (giữ dải mèo mềm, không bị đục thấp)
      playPaperBrush(760, 0.18, 0.04, 0, 0x7709);
      playCatMeowVoice({ delay: 0.03, fStart: 650, fPeak: 760, fEnd: 520, dur: 0.44, peakAt: 0.26, breathy: true, gain: 0.115 });
    } else if (mood === "pout" || mood === "sad") {
      playCatMeowVoice({ fStart: 760, fPeak: 880, fEnd: 580, dur: 0.42, peakAt: 0.25, vibDepth: 9, gain: 0.12 });
    } else if (mood === "question") {
      playCatMeowVoice({ fStart: 640, fPeak: 860, fEnd: 1200, dur: 0.3, peakAt: 0.52, gain: 0.12 });
    } else if (mood === "effort") {
      // Mèo quản gia gồng sức kéo cửa: thở nhẹ + tiếng ráng sức dải mèo
      playPaperBrush(680, 0.18, 0.048, 0, 0x7711);
      playCatMeowVoice({ delay: 0.04, fStart: 600, fPeak: 700, fEnd: 490, dur: 0.44, peakAt: 0.24, breathy: true, gain: 0.11 });
    } else if (mood === "proud") {
      playCatMeowVoice({ fStart: 700, fPeak: 1140, fEnd: 880, dur: 0.34, peakAt: 0.4, gain: 0.12 });
    } else {
      // 10 kiểu kêu mèo Nori trong trẻo xoay vòng (giữ riêng tiếng gr gr cho lúc xoa đầu!)
      const idx = this._catMeowIdx++ % 10;
      if (idx === 0) {
        // 1. "Mew~" mềm ngọt chuẩn chibi
        playCatMeowVoice({ fStart: 660, fPeak: 1100, fEnd: 800, dur: 0.34, peakAt: 0.42, gain: 0.12 });
      } else if (idx === 1) {
        // 2. "Mew~" ngắn dịu dàng
        playCatMeowVoice({ fStart: 700, fPeak: 1120, fEnd: 850, dur: 0.26, peakAt: 0.44, gain: 0.12 });
      } else if (idx === 2) {
        // 3. Nhí nhảnh 2 nhịp "mew-mew!"
        playCatMeowVoice({ fStart: 700, fPeak: 1180, fEnd: 880, dur: 0.2, peakAt: 0.46, gain: 0.115 });
        playCatMeowVoice({ delay: 0.2, fStart: 760, fPeak: 1260, fEnd: 940, dur: 0.26, peakAt: 0.4, gain: 0.12 });
      } else if (idx === 3) {
        // 4. Hỏi tò mò "mew?" lên tông cuối
        playCatMeowVoice({ fStart: 620, fPeak: 880, fEnd: 1200, dur: 0.28, peakAt: 0.52, gain: 0.12 });
      } else if (idx === 4) {
        // 5. Kéo dài làm nũng "meeeew~"
        playCatMeowVoice({ fStart: 680, fPeak: 1060, fEnd: 700, dur: 0.44, peakAt: 0.36, vibDepth: 10, gain: 0.12 });
      } else if (idx === 5) {
        // 6. Phấn khích 3 nốt "mi-mi-mew!"
        playCatMeowVoice({ fStart: 740, fPeak: 1080, fEnd: 900, dur: 0.13, peakAt: 0.45, gain: 0.11 });
        playCatMeowVoice({ delay: 0.13, fStart: 820, fPeak: 1180, fEnd: 980, dur: 0.13, peakAt: 0.45, gain: 0.11 });
        playCatMeowVoice({ delay: 0.26, fStart: 860, fPeak: 1320, fEnd: 1000, dur: 0.24, peakAt: 0.4, gain: 0.12 });
      } else if (idx === 6) {
        // 7. Ngắn gọn "mrrp!" vui tai
        playCatMeowVoice({ fStart: 720, fPeak: 1260, fEnd: 1120, dur: 0.16, peakAt: 0.55, vibHz: 22, vibDepth: 15, gain: 0.115 });
      } else if (idx === 7) {
        // 8. "Mew~ mew~" mềm nũng nịu
        playCatMeowVoice({ fStart: 660, fPeak: 1040, fEnd: 820, dur: 0.22, peakAt: 0.42, gain: 0.115 });
        playCatMeowVoice({ delay: 0.22, fStart: 700, fPeak: 1140, fEnd: 860, dur: 0.28, peakAt: 0.42, gain: 0.12 });
      } else if (idx === 8) {
        // 9. Dịu dàng êm tai "myaa~"
        playCatMeowVoice({ fStart: 620, fPeak: 920, fEnd: 640, dur: 0.38, peakAt: 0.36, vibDepth: 8, gain: 0.12 });
      } else {
        // 10. Cười khúc khích nảy "bop-mew!"
        this.catRunStep(true);
        playCatMeowVoice({ delay: 0.08, fStart: 780, fPeak: 1260, fEnd: 940, dur: 0.26, peakAt: 0.44, gain: 0.12 });
      }
    }
  },
  catPurr(duration = 0.6, charId = "") {
    if (!isCatSoundOn()) return;
    markSfx();
    if (isChiikawaAudioActive()) {
      playChiikawaCharPurr(charId || "chiikawa", duration);
      return;
    }
    if (isSciFiAudioActive()) {
      playCatPurrVoice(duration, 0);
      if (getSciFiAudioFaction() === "vader") playVaderBreath(Math.min(0.45, duration * 0.7), 0.042, 0.04);
      else playSciFiHoloBeep(760, 0.06, 0.024, 0.05, true);
      return;
    }
    if (isGlassAudioActive()) {
      playCatPurrVoice(duration, 0);
      playGlassDroplet(880, 0.14, 0.026, 0.06, true);
      return;
    }
    if (isEmbossAudioActive()) {
      playCatPurrVoice(duration, 0);
      playEmbossPress(0.92, 0.06, 0.05, true);
      return;
    }
    if (isMangaAudioActive()) {
      playCatPurrVoice(duration, 0);
      playPaperBrush(1350, 0.08, 0.022, 0.04, 0x4d4e21, true);
      return;
    }
    if (isWizardAudioActive()) {
      playCatPurrVoice(duration, 0);
      playWizardCelesta(659.25, 0.24, 0.026, 0.08, true);
      return;
    }
    if (isLotrAudioActive()) {
      playCatPurrVoice(duration, 0);
      const r = getLotrAudioRealm();
      const f = r === "mordor" ? 293.66 : r === "minas" ? 440.0 : r === "rivendell" ? 523.25 : 392.0;
      playLotrHarpPluck(f, 0.24, 0.032, 0.08, true);
      return;
    }
    playCatPurrVoice(duration, 0);
  },
  catWake(charId = "") {
    this.catMeow("normal", charId);
  },
  catTired(charId = "") {
    if (!isCatSoundOn()) return;
    markSfx();
    if (isChiikawaAudioActive()) {
      playChiikawaCharSound(charId || "chiikawa", "tired");
      return;
    }
    if (isSciFiAudioActive()) {
      playSciFiDroidChirp("tired");
      return;
    }

    const v = this._catTiredIdx++ % 2;
    playPaperBrush(720, 0.2, 0.045, 0, 0x7705 + v);
    if (v === 0) {
      playCatMeowVoice({ delay: 0.04, fStart: 640, fPeak: 740, fEnd: 500, dur: 0.46, peakAt: 0.24, breathy: true, gain: 0.11 });
    } else {
      playCatMeowVoice({ delay: 0.03, fStart: 680, fPeak: 760, fEnd: 540, dur: 0.28, peakAt: 0.25, breathy: true, gain: 0.105 });
      playCatMeowVoice({ delay: 0.3, fStart: 600, fPeak: 660, fEnd: 490, dur: 0.36, peakAt: 0.22, breathy: true, gain: 0.105 });
    }
  },
  catCoin(charId = "usagi") {
    if (!isCatSoundOn()) return;
    markSfx();
    if (isChiikawaAudioActive()) {
      playChiikawaCharSound(charId || "usagi", "happy");
      playCleanChime(1568.0, 0.14, 0.042, 0.30, 2.0, true);
      return;
    }
    if (isSciFiAudioActive()) {
      playSciFiDroidChirp("happy");
      playSciFiHoloBeep(1320, 0.07, 0.042, 0.12, true);
      playSciFiHoloBeep(1760, 0.10, 0.046, 0.19, true);
      return;
    }
    if (isGlassAudioActive()) {
      playCatMeowVoice({ fStart: 720, fPeak: 1180, fEnd: 900, dur: 0.28, peakAt: 0.42, gain: 0.115 });
      playGlassDroplet(1318.5, 0.13, 0.052, 0.12, true);
      playGlassDroplet(1760.0, 0.18, 0.056, 0.20, true);
      return;
    }
    if (isEmbossAudioActive()) {
      playEmbossPress(1.06, 0.09, 0.02, true);
      playCatMeowVoice({ fStart: 700, fPeak: 1140, fEnd: 860, dur: 0.3, peakAt: 0.42, gain: 0.12 });
      playCleanChime(1318.5, 0.12, 0.055, 0.14, 2.0, true);
      playCleanChime(1760.0, 0.18, 0.06, 0.21, 2.0, true);
      return;
    }
    if (isMangaAudioActive()) {
      playMangaInkSnap(1.12, 0.085, 0.02, true);
      playCatMeowVoice({ fStart: 700, fPeak: 1160, fEnd: 880, dur: 0.28, peakAt: 0.42, gain: 0.12 });
      playCleanChime(1318.5, 0.12, 0.055, 0.14, 2.0, true);
      playCleanChime(1760.0, 0.18, 0.06, 0.21, 2.0, true);
      return;
    }
    if (isWizardAudioActive()) {
      playCatMeowVoice({ fStart: 700, fPeak: 1140, fEnd: 860, dur: 0.28, peakAt: 0.42, gain: 0.115 });
      playWizardCelesta(1318.5, 0.18, 0.048, 0.12, true);
      playWizardCelesta(1760.0, 0.24, 0.052, 0.19, true);
      return;
    }
    if (isLotrAudioActive()) {
      playLotrPropAccent(charId || "usagi");
    }
    playCatMeowVoice({ fStart: 700, fPeak: 1140, fEnd: 860, dur: 0.3, peakAt: 0.42, gain: 0.12 });
    playCleanChime(1318.5, 0.12, 0.06, 0.14, 2.0, true);
    playCleanChime(1760.0, 0.18, 0.065, 0.21, 2.0, true);
  },
  catGlassOpen() {
    if (!isCatSoundOn()) return;
    markSfx();
    if (isChiikawaAudioActive()) {
      playChiikawaCharSound("momonga", "open");
      playCleanChime(1568.0, 0.15, 0.036, 0.32, 2.4);
      return;
    }
    if (isSciFiAudioActive()) {
      playSciFiSaberSwing(true, 1.12, 0.28, 0.09, 0);
      playSciFiDroidChirp("happy");
      return;
    }
    if (isWizardAudioActive()) {
      playWizardWandSpark(true, 0.048, 0);
    }
    if (isLotrAudioActive()) {
      playLotrStoneClick(0.92, 0, 0.11);
      playLotrPropAccent("momonga");
    }
    playCatMeowVoice({ fStart: 680, fPeak: 1140, fEnd: 880, dur: 0.3, peakAt: 0.44, gain: 0.12 });
    playCleanChime(1046.5, 0.16, 0.05, 0.1, 2.5);
    playCleanChime(1568.0, 0.2, 0.045, 0.17, 2.5);
  },
  catGlassClose() {
    if (!isCatSoundOn()) return;
    markSfx();
    if (isChiikawaAudioActive()) {
      playChiikawaCharSound("momonga", "snuggle");
      return;
    }
    if (isSciFiAudioActive()) {
      playSciFiSaberSwing(false, 0.85, 0.26, 0.088, 0);
      if (getSciFiAudioFaction() === "vader") playVaderBreath(0.36, 0.048, 0.06);
      return;
    }
    if (isWizardAudioActive()) {
      playWizardWandSpark(false, 0.042, 0);
      playCatMeowVoice({ delay: 0.09, fStart: 600, fPeak: 680, fEnd: 490, dur: 0.44, peakAt: 0.22, breathy: true, gain: 0.105 });
      return;
    }
    if (isLotrAudioActive()) {
      playLotrStoneClick(0.76, 0, 0.12);
      if (getLotrAudioRealm() === "mordor") playLotrDrumThud(86, 0.14, 0.09, 0.04);
      playPaperBrush(660, 0.20, 0.045, 0.05, 0x7719);
      playCatMeowVoice({ delay: 0.09, fStart: 600, fPeak: 680, fEnd: 490, dur: 0.44, peakAt: 0.22, breathy: true, gain: 0.105 });
      return;
    }
    playVoiceStrike("marble", 0.78, 0, 0.72);
    playPaperBrush(660, 0.22, 0.05, 0.05, 0x7719);
    playCatMeowVoice({ delay: 0.09, fStart: 600, fPeak: 680, fEnd: 490, dur: 0.44, peakAt: 0.22, breathy: true, gain: 0.105 });
  },
  catKeyTap() {
    if (!isCatSoundOn()) return;
    markSfx();
    if (isSciFiAudioActive()) {
      playSciFiHoloBeep(1380, 0.045, 0.036, 0, true);
      playSciFiHoloBeep(1540, 0.05, 0.036, 0.05, true);
      playSciFiDroidChirp("normal");
      return;
    }
    if (isGlassAudioActive()) {
      playGlassDroplet(1180, 0.085, 0.044, 0, true);
      playGlassDroplet(1360, 0.09, 0.042, 0.055, true);
      playCatMeowVoice({ delay: 0.09, fStart: 640, fPeak: 1040, fEnd: 780, dur: 0.26, peakAt: 0.42, gain: 0.115 });
      return;
    }
    if (isEmbossAudioActive()) {
      playEmbossPress(1.24, 0.082, 0, true);
      playEmbossPress(1.36, 0.078, 0.055, true);
      playCatMeowVoice({ delay: 0.09, fStart: 620, fPeak: 1000, fEnd: 760, dur: 0.28, peakAt: 0.42, gain: 0.115 });
      return;
    }
    if (isMangaAudioActive()) {
      playMangaInkSnap(1.28, 0.08, 0, true);
      playMangaInkSnap(1.42, 0.076, 0.055, true);
      playCatMeowVoice({ delay: 0.09, fStart: 620, fPeak: 1020, fEnd: 780, dur: 0.26, peakAt: 0.42, gain: 0.115 });
      return;
    }
    if (isWizardAudioActive()) {
      playWizardCelesta(987.77, 0.11, 0.036, 0, true);
      playWizardCelesta(1174.66, 0.12, 0.036, 0.055, true);
      playCatMeowVoice({ delay: 0.09, fStart: 640, fPeak: 1040, fEnd: 780, dur: 0.26, peakAt: 0.42, gain: 0.115 });
      return;
    }
    if (isLotrAudioActive()) {
      playLotrPropAccent("hachiware");
      playCatMeowVoice({ delay: 0.09, fStart: 620, fPeak: 1000, fEnd: 760, dur: 0.28, peakAt: 0.42, gain: 0.12 });
      return;
    }
    playVoiceStrike("tactile", 1.32, 0, 0.6, true);
    playVoiceStrike("tactile", 1.44, 0.055, 0.55, true);
    if (isChiikawaAudioActive()) {
      playChiikawaCharSound("hachiware", "normal");
      return;
    }
    playCatMeowVoice({ delay: 0.09, fStart: 620, fPeak: 1000, fEnd: 760, dur: 0.28, peakAt: 0.42, gain: 0.12 });
  },
  catGlassSqueak() {
    if (!isCatSoundOn()) return;
    markSfx();
    if (isSciFiAudioActive()) {
      playSciFiHoloBeep(1960, 0.045, 0.024, 0, true);
      playSciFiHoloBeep(2240, 0.04, 0.02, 0.03, true);
      return;
    }
    if (isGlassAudioActive()) {
      playGlassDroplet(1860, 0.075, 0.032, 0, true);
      playCleanChime(2320, 0.06, 0.02, 0.03, 1.5, true);
      return;
    }
    if (isEmbossAudioActive()) {
      playPaperBrush(1680, 0.06, 0.022, 0, 0x5532, true);
      playEmbossPress(1.38, 0.045, 0.025, true);
      return;
    }
    if (isMangaAudioActive()) {
      playPaperBrush(2550, 0.055, 0.024, 0, 0x5533, true);
      playMangaInkSnap(1.42, 0.048, 0.024, true);
      return;
    }
    if (isChiikawaAudioActive()) {
      playCleanChime(1980, 0.055, 0.026, 0, 1.5, true);
      playCleanChime(2340, 0.05, 0.022, 0.028, 1.5, true);
      return;
    }
    if (isWizardAudioActive()) {
      playWizardCelesta(1760, 0.09, 0.024, 0, true);
      playWizardCelesta(2093, 0.08, 0.02, 0.028, true);
      return;
    }
    if (isLotrAudioActive()) {
      playPaperBrush(1950, 0.06, 0.02, 0, 0x5534, true);
      playLotrHarpPluck(1318.51, 0.09, 0.028, 0.024, true);
      return;
    }
    playPaperBrush(2350, 0.065, 0.02, 0, 0x5531, true);
    playCleanChime(2180, 0.055, 0.016, 0.03, 1.5, true);
  },
  catKnock() {
    if (!isCatSoundOn()) return;
    markSfx();
    if (isChiikawaAudioActive()) {
      playChiikawaCharSound("momonga", "knock");
      return;
    }
    if (isSciFiAudioActive()) {
      playSciFiHoloBeep(960, 0.048, 0.038, 0, true);
      playSciFiHoloBeep(1120, 0.048, 0.036, 0.085, true);
      playSciFiDroidChirp("question");
      return;
    }
    if (isGlassAudioActive()) {
      playGlassDroplet(1120, 0.09, 0.048, 0, true);
      playGlassDroplet(1280, 0.09, 0.044, 0.085, true);
      playCatMeowVoice({ delay: 0.14, fStart: 640, fPeak: 1140, fEnd: 940, dur: 0.22, peakAt: 0.54, gain: 0.105 });
      return;
    }
    if (isEmbossAudioActive()) {
      playEmbossPress(1.18, 0.088, 0, true);
      playEmbossPress(1.32, 0.082, 0.085, true);
      playCatMeowVoice({ delay: 0.14, fStart: 640, fPeak: 1140, fEnd: 940, dur: 0.22, peakAt: 0.54, gain: 0.105 });
      return;
    }
    if (isMangaAudioActive()) {
      playMangaInkSnap(1.22, 0.088, 0, true);
      playMangaInkSnap(1.36, 0.082, 0.085, true);
      playCatMeowVoice({ delay: 0.14, fStart: 640, fPeak: 1140, fEnd: 940, dur: 0.22, peakAt: 0.54, gain: 0.105 });
      return;
    }
    if (isWizardAudioActive()) {
      playWizardCelesta(880, 0.11, 0.038, 0, true);
      playWizardCelesta(1046.5, 0.11, 0.036, 0.085, true);
      playCatMeowVoice({ delay: 0.14, fStart: 640, fPeak: 1140, fEnd: 940, dur: 0.22, peakAt: 0.54, gain: 0.105 });
      return;
    }
    if (isLotrAudioActive()) {
      playLotrStoneClick(1.28, 0, 0.11, true);
      playLotrStoneClick(1.40, 0.09, 0.09, true);
      playCatMeowVoice({ delay: 0.14, fStart: 640, fPeak: 1140, fEnd: 940, dur: 0.22, peakAt: 0.54, gain: 0.105 });
      return;
    }
    playVoiceStrike("marble", 1.55, 0, 0.44, true);
    playVoiceStrike("marble", 1.68, 0.085, 0.40, true);
    playCatMeowVoice({ delay: 0.14, fStart: 640, fPeak: 1140, fEnd: 940, dur: 0.22, peakAt: 0.54, gain: 0.105 });
  },
  catDizzy() {
    if (!isCatSoundOn()) return;
    markSfx();
    if (isChiikawaAudioActive()) {
      playChiikawaCharSound("momonga", "dizzy");
      return;
    }
    if (isSciFiAudioActive()) {
      playSciFiHoloBeep(980, 0.06, 0.036, 0, true);
      playSciFiHoloBeep(760, 0.065, 0.034, 0.08, true);
      playSciFiHoloBeep(580, 0.08, 0.032, 0.16, true);
      playSciFiDroidChirp("sad");
      return;
    }
    if (isGlassAudioActive()) {
      playGlassDroplet(987.77, 0.10, 0.042, 0, true);
      playGlassDroplet(783.99, 0.11, 0.04, 0.08, true);
      playGlassDroplet(587.33, 0.13, 0.038, 0.16, true);
      playCatMeowVoice({ delay: 0.04, fStart: 540, fPeak: 760, fEnd: 450, dur: 0.34, peakAt: 0.36, breathy: true, gain: 0.085 });
      return;
    }
    if (isEmbossAudioActive()) {
      playEmbossPress(1.04, 0.075, 0, true);
      playEmbossPress(0.84, 0.075, 0.09, true);
      playCatMeowVoice({ delay: 0.04, fStart: 540, fPeak: 760, fEnd: 450, dur: 0.34, peakAt: 0.36, breathy: true, gain: 0.085 });
      return;
    }
    if (isMangaAudioActive()) {
      playMangaInkSnap(1.08, 0.075, 0, true);
      playMangaInkSnap(0.82, 0.075, 0.09, true);
      playCatMeowVoice({ delay: 0.04, fStart: 540, fPeak: 760, fEnd: 450, dur: 0.34, peakAt: 0.36, breathy: true, gain: 0.085 });
      return;
    }
    if (isWizardAudioActive()) {
      playWizardCelesta(880.0, 0.13, 0.036, 0, true);
      playWizardCelesta(739.99, 0.14, 0.034, 0.08, true);
      playWizardCelesta(587.33, 0.18, 0.032, 0.16, true);
      playCatMeowVoice({ delay: 0.04, fStart: 540, fPeak: 760, fEnd: 450, dur: 0.34, peakAt: 0.36, breathy: true, gain: 0.085 });
      return;
    }
    if (isLotrAudioActive()) {
      if (getLotrAudioRealm() === "mordor") {
        playLotrDrumThud(84, 0.14, 0.08, 0, true);
        playLotrStoneClick(0.85, 0.08, 0.075, true);
      } else {
        playLotrHarpPluck(587.33, 0.14, 0.05, 0, true);
        playLotrHarpPluck(493.88, 0.15, 0.048, 0.08, true);
        playLotrHarpPluck(392.0, 0.20, 0.045, 0.16, true);
      }
    }
    playCatMeowVoice({ fStart: 540, fPeak: 760, fEnd: 450, dur: 0.36, peakAt: 0.36, breathy: true, gain: 0.09 });
  },
  catSquirrelFx(mood = "cuteBeg") {
    if (!isCatSoundOn() || !isChiikawaAudioActive()) return;
    markSfx();
    playChiikawaCharSound("momonga", mood);
  },

  // Tiếng cộp con dấu gỗ nện giấy (đóng dấu ĐÃ SĂN trên Bảng Ghim)
  stamp() {
    if (!isSoundOn()) return;
    markSfx();
    triggerHaptic("heavy");
    if (isSciFiAudioActive()) {
      playSciFiSaberSwing(false, 1.18, 0.18, 0.11, 0);
      playSciFiHoloBeep(1560, 0.09, 0.06, 0.04);
      return;
    }
    if (isMangaAudioActive()) {
      playMangaInkSnap(0.78, 0.18, 0);
      playMangaInkSnap(1.16, 0.13, 0.04);
      return;
    }
    playModalResonance({
      delay: 0,
      f1: 195,
      f2: 72,
      bodyDur: 0.056,
      gain: 0.20,
      wave: "sine",
      noiseDur: 0.026,
      decayPow: 2.2,
      seed: 0x53544d50,
      modes: [
        { freq: 620, q: 2.6, amp: 0.95 },
        { freq: 1480, q: 3.4, amp: 0.56 },
      ],
    });
    playPaperBrush(980, 0.044, 0.056, 0.008, 0x53544d51);
  },

  // Cho Nori ăn bánh / thưởng quà
  treat(charId = "") {
    if (!isSoundOn()) return;
    markSfx();
    triggerHaptic("celebrate");
    playPaperBrush(1650, 0.045, 0.04, 0, 0x54524554);
    playCleanChime(880.0, 0.11, 0.055, 0.02, 2.0);
    playCleanChime(1318.51, 0.16, 0.062, 0.085, 2.0);
    if (isCatSoundOn()) {
      setTimeout(() => this.catMeow("happy", charId), 90);
    }
  },

  // Bong bóng thoại mascot bật lên nhẹ nhàng
  bubble() {
    if (!isSoundOn()) return;
    markSfx();
    if (isSciFiAudioActive()) {
      playSciFiHoloBeep(1640, 0.05, 0.036, 0);
      return;
    }
    playGlassDroplet(1046.5, 0.085, 0.042, 0);
  },

  // Lật trang bìa 3D Ex Libris
  pageFlip() {
    if (!isSoundOn()) return;
    markSfx();
    triggerHaptic("light");
    playPaperBrush(1340, 0.088, 0.056, 0, 0x464c4950);
    if (isWizardAudioActive()) playWizardCelesta(783.99, 0.18, 0.042, 0.03);
    else if (isLotrAudioActive()) playLotrHarpPluck(523.25, 0.2, 0.055, 0.03);
    else if (isSciFiAudioActive()) playSciFiHoloBeep(1240, 0.06, 0.042, 0.03);
    else playVoiceStrike("paper", 1.08, 0.025, 0.72);
  },

  // Khấc trượt slider êm (zoom cắt ảnh, căn bìa, âm lượng)
  sliderTick() {
    if (!isSoundOn()) return;
    const now = performance.now();
    if (now - lastSliderTickAt < 58) return;
    lastSliderTickAt = now;
    playVoiceStrike("watch", 1.35, 0, 0.34);
  },

  // Cột mốc thành tựu (Full bộ, đọc xong cả bộ, đạt mốc tập)
  milestone() {
    if (!isSoundOn()) return;
    markSfx();
    triggerHaptic("celebrate");
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      if (isWizardAudioActive()) playWizardCelesta(f * 1.25, 0.26, 0.056, i * 0.055);
      else if (isLotrAudioActive()) playLotrHarpPluck(f, 0.28, 0.072, i * 0.06);
      else if (isSciFiAudioActive()) playSciFiHoloBeep(f * 1.5, 0.09, 0.054, i * 0.055);
      else playCleanChime(f, 0.18 + i * 0.04, 0.068, i * 0.055, 2.0);
    });
  },

  // Tiếng xúc xắc / vòng quay chọn ngẫu nhiên từng nấc (routed -> getSfxDest)
  diceRoll(stepIdx = 0) {
    if (!isSoundOn()) return;
    markSfx();
    const s = Math.abs(stepIdx | 0) % 12;
    const pitch = Math.pow(2, s / 16);
    if (isSciFiAudioActive()) {
      playSciFiHoloBeep(960 * pitch, 0.038, 0.044, 0);
      return;
    }
    if (isGlassAudioActive()) {
      playGlassDroplet(780 * pitch, 0.075, 0.052, 0);
      return;
    }
    if (isEmbossAudioActive()) {
      playEmbossPress(0.92 * pitch, 0.095, 0);
      return;
    }
    if (isMangaAudioActive()) {
      playMangaInkSnap(0.96 * pitch, 0.095, 0);
      return;
    }
    if (isChiikawaAudioActive()) {
      playCleanChime(783.99 * pitch, 0.058, 0.042, 0, 2.0);
      return;
    }
    if (isWizardAudioActive()) {
      playWizardCelesta(659.25 * pitch, 0.11, 0.044, 0);
      return;
    }
    if (isLotrAudioActive()) {
      playLotrStoneClick(0.95 * pitch, 0, 0.098);
      return;
    }
    runWithAudioCtx((ctx) => {
      try {
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(520 * pitch, now);
        osc.frequency.exponentialRampToValueAtTime(260 * pitch, now + 0.032);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.095, now + 0.002);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.036);
        osc.connect(g);
        g.connect(getSfxDest(ctx));
        osc.start(now);
        osc.stop(now + 0.045);

        const buf = getDetNoiseBuffer(ctx, 0.016, 3.0, "decay", 0x44494345 + s);
        const ns = ctx.createBufferSource();
        ns.buffer = buf;
        const bp = ctx.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.value = 1850 * pitch;
        bp.Q.value = 4.6;
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.0001, now);
        ng.gain.linearRampToValueAtTime(0.058, now + 0.0015);
        ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.016);
        ns.connect(bp);
        bp.connect(ng);
        ng.connect(getSfxDest(ctx));
        ns.start(now);
      } catch {}
    });
  },

  // Tiếng đồ chơi nảy đàn hồi mềm mại cho mascot (routed -> getCatDest)
  toyBounce(strength = 1) {
    if (!isCatSoundOn()) return;
    markSfx();
    const st = Math.max(0.45, Math.min(1.55, Number(strength) || 1));
    runWithAudioCtx((ctx) => {
      try {
        const now = ctx.currentTime;
        const dur = 0.14 + 0.04 * st;
        const base = 240 + 60 * st;
        const o1 = ctx.createOscillator();
        const o2 = ctx.createOscillator();
        o1.type = "sine";
        o2.type = "triangle";
        o1.frequency.setValueAtTime(base * 0.72, now);
        o1.frequency.exponentialRampToValueAtTime(base * 1.95, now + dur * 0.44);
        o1.frequency.exponentialRampToValueAtTime(base * 1.32, now + dur);
        o2.frequency.setValueAtTime(base * 1.44, now);
        o2.frequency.exponentialRampToValueAtTime(base * 3.1, now + dur * 0.44);
        o2.frequency.exponentialRampToValueAtTime(base * 2.1, now + dur);

        const g1 = ctx.createGain();
        const g2 = ctx.createGain();
        const pk = Math.min(0.11, 0.068 * st);
        g1.gain.setValueAtTime(0.0001, now);
        g1.gain.linearRampToValueAtTime(pk, now + 0.008);
        g1.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        g2.gain.setValueAtTime(0.0001, now);
        g2.gain.linearRampToValueAtTime(pk * 0.22, now + 0.006);
        g2.gain.exponentialRampToValueAtTime(0.0001, now + dur * 0.7);

        o1.connect(g1);
        o2.connect(g2);
        g1.connect(getCatDest(ctx));
        g2.connect(getCatDest(ctx));
        o1.start(now);
        o2.start(now);
        o1.stop(now + dur + 0.02);
        o2.stop(now + dur + 0.02);
      } catch {}
    });
    if (isChiikawaAudioActive()) {
      playCleanChime(987.77 * (0.9 + 0.1 * st), 0.09, 0.028, 0.03, 2.0, true);
    } else if (isWizardAudioActive()) {
      playWizardCelesta(880.0 * (0.9 + 0.1 * st), 0.14, 0.026, 0.025, true);
    } else if (isGlassAudioActive()) {
      playGlassDroplet(960 * (0.9 + 0.1 * st), 0.11, 0.034, 0.02, true);
    } else if (isSciFiAudioActive()) {
      playSciFiHoloBeep(1180 * (0.9 + 0.1 * st), 0.055, 0.024, 0.02, true);
    }
  },

  // Chuyển kênh nhạc nền không gian đọc sách
  ambientToggle(isOn = true) {
    if (!isSoundOn() && !isOn) return;
    markSfx();
    triggerHaptic("light");
    if (isOn) {
      playGlassDroplet(659.25, 0.16, 0.052, 0);
      playCleanChime(987.77, 0.22, 0.048, 0.06, 2.0);
    } else {
      playCleanChime(523.25, 0.14, 0.042, 0, 2.0);
    }
  },
};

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
