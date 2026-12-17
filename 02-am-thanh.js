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
let lastSfxAt = 0;
const detBufferCache = new Map();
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
      outG.connect(ctx.destination);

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
      lfoDepth.gain.setValueAtTime(0.022, now);
      lfoDepth.gain.setValueAtTime(0.022, now + Math.max(0.14, dur - 0.14));
      lfoDepth.gain.linearRampToValueAtTime(0, tEnd);

      const amp = ctx.createGain();
      amp.gain.setValueAtTime(0.0001, now);
      amp.gain.linearRampToValueAtTime(0.042, now + 0.08);
      amp.gain.setValueAtTime(0.038, now + Math.max(0.14, dur - 0.14));
      amp.gain.exponentialRampToValueAtTime(0.0001, tEnd);

      lfo.connect(lfoDepth);
      lfoDepth.connect(amp.gain);

      osc.connect(lp);
      lp.connect(amp);
      amp.connect(ctx.destination);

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
  return typeof getUiSurfaceId === "function" && getUiSurfaceId() === "chiikawa";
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
      const isFuture = typeof v.startTime === "number" && v.startTime > now;
      if (v.gain && v.gain.gain) {
        v.gain.gain.cancelScheduledValues(0);
        if (isFuture) {
          v.gain.gain.setValueAtTime(0.0001, now);
          try { v.gain.disconnect(); } catch {}
        } else {
          v.gain.gain.setValueAtTime(Math.max(0.0001, v.gain.gain.value || 0.01), now);
          v.gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.012);
        }
      }
      if (v.osc) {
        const stopAt = isFuture ? v.startTime + 0.001 : now + 0.015;
        v.osc.forEach((o) => {
          try { o.stop(stopAt); } catch {}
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
      outG.connect(ctx.destination);

      const entry = { osc: oscList, gain: outG, startTime: now };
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
  return typeof getUiSurfaceId === "function" && getUiSurfaceId() === "wizard";
}
function getWizardAudioHouse() {
  const th = (typeof window !== "undefined" && window._cachedTheme) || state?.theme || "light";
  if (th === "emerald") return "slytherin";
  if (th === "midnight") return "ravenclaw";
  if (th === "dark") return "gryffindor";
  return "hufflepuff";
}
// Tiếng đàn Celesta pha lê đặc trưng Hogwarts (tầng 1 trong trẻo + bồi âm chuông thủy tinh)
function playWizardCelesta(freq = 659.25, dur = 0.28, gain = 0.068, delay = 0) {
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

      o1.connect(g1);
      o2.connect(g2);
      g1.connect(ctx.destination);
      g2.connect(ctx.destination);
      o1.start(now);
      o2.start(now);
      o1.stop(tEnd + 0.02);
      o2.stop(tEnd + 0.02);
    } catch {}
  });
}
// Tiếng vung đũa phép + tia sáng Lumos / Alohomora nhẹ nhàng
function playWizardWandSpark(up = true, gain = 0.052, delay = 0) {
  if (!isSoundOn()) return;
  const h = getWizardAudioHouse();
  const base = h === "slytherin" ? 587.33 : h === "ravenclaw" ? 659.25 : h === "hufflepuff" ? 523.25 : 622.25;
  const notes = up ? [base, base * 1.25, base * 1.5] : [base * 1.5, base * 1.18, base * 0.9];
  playPaperBrush(up ? 1950 : 1280, 0.065, 0.024, delay, 0x485001);
  notes.forEach((f, idx) => {
    playWizardCelesta(f, 0.16 + idx * 0.04, gain * (0.78 + idx * 0.10), delay + idx * 0.036);
  });
}
// =========================================================================
// ÂM THANH TRUNG ĐỊA (LORD OF THE RINGS — ĐÀN HẠC TIÊN · ĐÁ MORIA · TÙ VÀ GONDOR · GIỌNG NHÂN VẬT)
// =========================================================================
function isLotrAudioActive() {
  return typeof getUiSurfaceId === "function" && getUiSurfaceId() === "lotr";
}
function getLotrAudioRealm() {
  const th = (typeof window !== "undefined" && window._cachedTheme) || state?.theme || "light";
  if (th === "ice") return "minas";
  if (th === "midnight") return "rivendell";
  if (th === "dark") return "mordor";
  return "shire";
}
// Đàn hạc Tiên tộc (Elven Harp — Rivendell / Shire)
function playLotrHarpPluck(freq = 440, dur = 0.24, gain = 0.082, delay = 0) {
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

      o1.connect(lp);
      lp.connect(g1);
      o2.connect(g2);
      g1.connect(ctx.destination);
      g2.connect(ctx.destination);

      o1.start(now);
      o2.start(now);
      o1.stop(tEnd + 0.02);
      o2.stop(tEnd + 0.02);
    } catch {}
  });
}
// Đá cổ Moria / Khối đá Minas Tirith trầm chắc
function playLotrStoneClick(pitch = 1.0, delay = 0, gain = 0.13) {
  if (!isSoundOn()) return;
  playModalResonance({
    delay,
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
function playLotrHornNote(freq = 220, dur = 0.32, gain = 0.078, delay = 0) {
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
      g.connect(ctx.destination);

      o1.start(now);
      o2.start(now);
      o1.stop(tEnd + 0.025);
      o2.stop(tEnd + 0.025);
    } catch {}
  });
}
// Tiếng trống trận Moria / Mordor (Deep War Drum)
function playLotrDrumThud(freq = 92, dur = 0.16, gain = 0.14, delay = 0) {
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
      g.connect(ctx.destination);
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
      g.connect(ctx.destination);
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
    playModalResonance({ f1: 310, f2: 270, bodyDur: 0.08, gain: 0.075, wave: "triangle", noiseDur: 0.012, seed: 0x53414d02, modes: [{ freq: 940, q: 7.5, amp: 0.7 }] });
  } else if (cid === "aragorn") {
    playLotrHornNote(246.94, 0.22, 0.048, 0.06);
  } else if (cid === "legolas") {
    playLotrHarpPluck(659.25, 0.20, 0.052, 0.04);
  } else if (cid === "gandalf" || cid === "gandalfWhite") {
    playLotrStoneClick(cid === "gandalfWhite" ? 1.16 : 0.94, 0, 0.085);
    playCleanChime(cid === "gandalfWhite" ? 1174.66 : 880.0, 0.16, 0.036, 0.06, 2.0);
  } else if (cid === "gollum") {
    playCleanChime(1760.0, 0.18, 0.036, 0.07, 2.6);
  } else if (cid === "balrog" || cid === "witchking" || cid === "mordorFlame" || cid === "mordorMage") {
    playLotrDrumThud(cid === "balrog" ? 78 : 88, 0.14, 0.085, 0.02);
  } else {
    // Frodo / Bilbo: tiếng lấp lánh kiếm Sting / đồng vàng nhẹ
    playCleanChime(1174.66, 0.18, 0.036, 0.08, 2.0);
  }
}
function getSectionVoice(sectionKey) {
  return FIXED_SOUND_MAP[sectionKey] || "marble";
}
function ensureAudioCtx(force = false) {
  if (!force && !isSoundOn()) return null;
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    if (!audioCtx) {
      audioCtx = new Ctor();
      setTimeout(() => {
        if (typeof SFX !== "undefined" && typeof SFX._warmCatStepBufs === "function") {
          SFX._warmCatStepBufs();
        }
      }, 120);
    }
    if (audioCtx.state !== "running") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  } catch {
    return null;
  }
}
// Mở khoá AudioContext chắc chắn trên iOS Safari ngay khi chạm lần đầu và tự suspend() khi ẩn app để tiết kiệm pin
["touchstart", "touchend", "pointerdown", "click"].forEach((ev) => {
  document.addEventListener(ev, () => {
    if (audioCtx && audioCtx.state !== "running" && !document.hidden && isSoundOn()) {
      audioCtx.resume().catch(() => {});
    }
  }, { passive: true, capture: true });
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && audioCtx && audioCtx.state === "running") {
    audioCtx.suspend().catch(() => {});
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
  if (!isSoundOn()) return;
  runWithAudioCtx((ctx) => {
  try {
    const now = ctx.currentTime + (opts.delay || 0);
    const bodyDur = opts.bodyDur || 0.032;
    const gain = opts.gain || 0.15;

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
      g.connect(ctx.destination);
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
        mg.connect(ctx.destination);
        src.start(now);
      });
    }
  } catch {}
  });
}
function playCleanChime(freq, duration = 0.13, gain = 0.085, delay = 0, overtoneRatio = 2.0) {
  if (!isSoundOn()) return;
  runWithAudioCtx((ctx) => {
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
    o1.connect(g1);
    o2.connect(g2);
    g1.connect(ctx.destination);
    g2.connect(ctx.destination);
    o1.start(now);
    o2.start(now);
    o1.stop(now + duration + 0.015);
    o2.stop(now + 0.045);
  } catch {}
  });
}
function playPaperBrush(cutoff = 1250, duration = 0.052, gain = 0.048, delay = 0, seed = 0x11223344) {
  if (!isSoundOn()) return;
  runWithAudioCtx((ctx) => {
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
    g.connect(ctx.destination);
    src.start(now);
  } catch {}
  });
}
// Bộ phát chất liệu âm chuẩn cho từng giọng (pitchScale giúp mỗi mục có sắc thái riêng rõ rệt)
function playVoiceStrike(voice, pitchScale = 1.0, delay = 0, gainScale = 1.0) {
  if (voice === "off") return;
  const ps = pitchScale;
  const gs = gainScale;
  if (voice === "marble") {
    playModalResonance({
      delay, f1: 310 * ps, f2: 165 * ps, bodyDur: 0.032, gain: 0.15 * gs, wave: "sine",
      noiseDur: 0.017, decayPow: 2.8, seed: 0x202601,
      modes: [{ freq: 1180 * ps, q: 5.5, amp: 0.92 }, { freq: 2380 * ps, q: 6.2, amp: 0.48 }],
    });
  } else if (voice === "tactile") {
    playModalResonance({
      delay, f1: 500 * ps, f2: 330 * ps, bodyDur: 0.011, gain: 0.075 * gs, wave: "triangle",
      noiseDur: 0.008, seed: 0x202602, modes: [{ freq: 2450 * ps, q: 3.8, amp: 0.75 }],
    });
    playModalResonance({
      delay: delay + 0.012, f1: 365 * ps, f2: 185 * ps, bodyDur: 0.032, gain: 0.15 * gs, wave: "triangle",
      noiseDur: 0.015, seed: 0x202603, modes: [{ freq: 1560 * ps, q: 4.2, amp: 0.88 }],
    });
  } else if (voice === "console") {
    playModalResonance({
      delay, f1: 510 * ps, f2: 375 * ps, bodyDur: 0.024, gain: 0.12 * gs, wave: "sine",
      noiseDur: 0.01, seed: 0x202604, modes: [{ freq: 2150 * ps, q: 5.0, amp: 0.55 }],
    });
  } else if (voice === "watch") {
    playModalResonance({
      delay, f1: 280 * ps, f2: 175 * ps, bodyDur: 0.015, gain: 0.12 * gs, wave: "sine",
      noiseDur: 0.007, decayPow: 3.4, seed: 0x202605,
      modes: [{ freq: 2850 * ps, q: 6.2, amp: 1.0 }, { freq: 4350 * ps, q: 6.5, amp: 0.5 }],
    });
  } else {
    // "paper" — lật giấy + gõ bìa gỗ đặc ấm
    playPaperBrush(1050 * ps, 0.048, 0.046 * gs, delay, 0x202606);
    playModalResonance({
      delay: delay + 0.014, f1: 245 * ps, f2: 135 * ps, bodyDur: 0.036, gain: 0.14 * gs, wave: "sine",
      noiseDur: 0.015, decayPow: 2.5, seed: 0x202607, modes: [{ freq: 920 * ps, q: 3.2, amp: 0.72 }],
    });
  }
}
const SFX = {
  // 1. Nút bấm hành động chung
  tap() {
    if (!isSoundOn()) return;
    const v = getSectionVoice("book");
    if (v === "off") return;
    markSfx();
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
    const t = Math.max(2, Number(total) || 4);
    const ratio = Math.max(0, Math.min(1, idx / (t - 1)));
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
    if (!isSoundOn()) return;
    const v = getSectionVoice("filter");
    if (v === "off") return;
    markSfx();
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
    if (!isSoundOn()) return;
    const v = getSectionVoice("tabs");
    if (v === "off") return;
    markSfx();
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
    if (!isSoundOn()) return;
    const v = getSectionVoice("book");
    if (v === "off") return;
    markSfx();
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
    if (!isSoundOn()) return;
    const v = getSectionVoice("book");
    if (v === "off") return;
    markSfx();
    playVoiceStrike(v, 0.95, 0, 0.85);
    playVoiceStrike(v, 1.18, 0.045, 0.8);
  },

  // 5. Rút sách khỏi Kệ gỗ (tiếng trượt ma sát + khấc rút riêng biệt cho chế độ Kệ)
  shelfPull() {
    if (!isSoundOn()) return;
    const v = getSectionVoice("shelf");
    if (v === "off") return;
    markSfx();
    playPaperBrush(980, 0.072, 0.052, 0, 0x4101);
    playVoiceStrike(v, 0.94, 0.028, 0.92);
    playVoiceStrike(v, 1.22, 0.064, 0.82);
  },

  // 6. Đóng bảng / Huỷ / Quay lại (1 nhịp trầm gọn gập xuống)
  close() {
    if (!isSoundOn()) return;
    const v = getSectionVoice("close");
    if (v === "off") return;
    markSfx();
    playVoiceStrike(v, 0.78, 0, 0.9);
  },

  // 7. Thêm nhanh 1 tập / Gắn ảnh / Bật tiếng
  pop() {
    if (!isSoundOn()) return;
    const v = getSectionVoice("save");
    if (v === "off") return;
    markSfx();
    playVoiceStrike(v, 1.12, 0, 0.95);
    playCleanChime(587.33, 0.095, 0.065, 0.02, 2.0);
  },

  // Đổi trạng thái Quà (2 bậc rõ ràng: Đã có / Đang săn)
  status(idx = 0) {
    if (!isSoundOn()) return;
    const v = getSectionVoice("filter");
    if (v === "off") return;
    markSfx();
    const freqs = [392.0, 493.88, 587.33];
    playVoiceStrike(v, 1.05 + (idx % 3) * 0.14, 0, 0.82);
    playCleanChime(freqs[idx % freqs.length], 0.11, 0.075, 0.014, 2.0);
  },

  // 8. Lưu thành công / Nhập nhiều bộ / AI đọc xong
  success() {
    if (!isSoundOn()) return;
    const v = getSectionVoice("save");
    if (v === "off") return;
    markSfx();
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
    if (!isSoundOn()) return;
    const v = getSectionVoice("del");
    if (v === "off") return;
    markSfx();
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
    if (!isSoundOn()) return;
    const v = getSectionVoice("del");
    if (v === "off") return;
    markSfx();
    playVoiceStrike(v, 0.76, 0, 0.9);
    playVoiceStrike(v, 1.18, 0.05, 0.95);
  },

  // 10. Chụp bìa AI (Màn trập máy ảnh cơ)
  shutter() {
    if (!isSoundOn()) return;
    const v = getSectionVoice("camera");
    if (v === "off") return;
    markSfx();
    playVoiceStrike(v, 1.18, 0, 1.0);
    playVoiceStrike(v, 0.92, 0.052, 0.82);
  },

  // Công tắc đèn Đèn bàn / Giấy ấm
  lamp(toDark) {
    if (!isSoundOn()) return;
    const v = getSectionVoice("filter");
    if (v === "off") return;
    markSfx();
    playVoiceStrike(v, toDark ? 0.84 : 1.24, 0, 1.0);
  },

  // Báo lỗi
  error() {
    if (!isSoundOn()) return;
    markSfx();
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
        src.connect(ctx.destination);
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
    if (isWizardAudioActive()) {
      playWizardCelesta(mood === "happy" || mood === "celebrate" ? 987.77 : 783.99, 0.16, 0.028, 0.02);
    }
    if (isLotrAudioActive()) {
      // Giữ nguyên tiếng mèo Nori kêu, điểm thêm nhẹ âm đạo cụ Trung Địa theo đúng vùng đất & nhân vật
      playLotrPropAccent(charId);
      // Tiếp tục chạy tiếng mèo Nori bên dưới!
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
    if (isWizardAudioActive()) {
      playCatPurrVoice(duration, 0);
      playWizardCelesta(659.25, 0.24, 0.026, 0.08);
      return;
    }
    if (isLotrAudioActive()) {
      playCatPurrVoice(duration, 0);
      const r = getLotrAudioRealm();
      const f = r === "mordor" ? 293.66 : r === "minas" ? 440.0 : r === "rivendell" ? 523.25 : 392.0;
      playLotrHarpPluck(f, 0.24, 0.032, 0.08);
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
      playCleanChime(1568.0, 0.14, 0.042, 0.30, 2.0);
      return;
    }
    if (isLotrAudioActive()) {
      playLotrPropAccent(charId || "usagi");
    }
    playCatMeowVoice({ fStart: 700, fPeak: 1140, fEnd: 860, dur: 0.3, peakAt: 0.42, gain: 0.12 });
    playCleanChime(1318.5, 0.12, 0.06, 0.14, 2.0);
    playCleanChime(1760.0, 0.18, 0.065, 0.21, 2.0);
  },
  catGlassOpen() {
    if (!isCatSoundOn()) return;
    markSfx();
    if (isChiikawaAudioActive()) {
      playChiikawaCharSound("momonga", "open");
      playCleanChime(1568.0, 0.15, 0.036, 0.32, 2.4);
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
    if (isLotrAudioActive()) {
      playLotrPropAccent("hachiware");
      playCatMeowVoice({ delay: 0.09, fStart: 620, fPeak: 1000, fEnd: 760, dur: 0.28, peakAt: 0.42, gain: 0.12 });
      return;
    }
    playVoiceStrike("tactile", 1.32, 0, 0.6);
    playVoiceStrike("tactile", 1.44, 0.055, 0.55);
    if (isChiikawaAudioActive()) {
      playChiikawaCharSound("hachiware", "normal");
      return;
    }
    playCatMeowVoice({ delay: 0.09, fStart: 620, fPeak: 1000, fEnd: 760, dur: 0.28, peakAt: 0.42, gain: 0.12 });
  },
  catGlassSqueak() {
    if (!isCatSoundOn()) return;
    markSfx();
    playPaperBrush(2350, 0.065, 0.02, 0, 0x5531);
    playCleanChime(2180, 0.055, 0.016, 0.03, 1.5);
  },
  catKnock() {
    if (!isCatSoundOn()) return;
    markSfx();
    if (isChiikawaAudioActive()) {
      playChiikawaCharSound("momonga", "knock");
      return;
    }
    if (isLotrAudioActive()) {
      playLotrStoneClick(1.28, 0, 0.11);
      playLotrStoneClick(1.40, 0.09, 0.09);
      playCatMeowVoice({ delay: 0.14, fStart: 640, fPeak: 1140, fEnd: 940, dur: 0.22, peakAt: 0.54, gain: 0.105 });
      return;
    }
    playVoiceStrike("marble", 1.55, 0, 0.44);
    playVoiceStrike("marble", 1.68, 0.085, 0.40);
    playCatMeowVoice({ delay: 0.14, fStart: 640, fPeak: 1140, fEnd: 940, dur: 0.22, peakAt: 0.54, gain: 0.105 });
  },
  catDizzy() {
    if (!isCatSoundOn()) return;
    markSfx();
    if (isChiikawaAudioActive()) {
      playChiikawaCharSound("momonga", "dizzy");
      return;
    }
    if (isLotrAudioActive()) {
      if (getLotrAudioRealm() === "mordor") {
        playLotrDrumThud(84, 0.14, 0.08, 0);
        playLotrStoneClick(0.85, 0.08, 0.075);
      } else {
        playLotrHarpPluck(587.33, 0.14, 0.05, 0);
        playLotrHarpPluck(493.88, 0.15, 0.048, 0.08);
        playLotrHarpPluck(392.0, 0.20, 0.045, 0.16);
      }
    }
    playCatMeowVoice({ fStart: 540, fPeak: 760, fEnd: 450, dur: 0.36, peakAt: 0.36, breathy: true, gain: 0.09 });
  },
  catSquirrelFx(mood = "cuteBeg") {
    if (!isCatSoundOn() || !isChiikawaAudioActive()) return;
    markSfx();
    playChiikawaCharSound("momonga", mood);
  },
};
