"use strict";

/* ===== ai-cover.js ===== */

// ============================
// TẠO BÌA AI CHUẨN XÁC & TIẾT KIỆM API
// - Ưu tiên model Flash đầy đủ + bật thinking vừa đủ để đọc kỹ chữ Việt, số tập, giá bìa & gáy sách
// - Tự gom 5 ảnh / 1 lượt gọi API ở chế độ Nhiều ảnh AI (tiết kiệm 5× lượt API)
// - Tự đổi model dự phòng khi chạm giới hạn 429 + cache kết quả theo mã ảnh (quét lại tốn 0 API)
// ============================
const GEMINI_FALLBACK_ACCURATE = [
  "gemini-2.5-flash",
  "gemini-flash-latest",
  "gemini-3-flash-preview",
  "gemini-3.0-flash",
  "gemini-2.5-flash-lite",
  "gemini-flash-lite-latest",
];
const GEMINI_FALLBACK_FAST = [
  "gemini-2.5-flash-lite",
  "gemini-flash-lite-latest",
  "gemini-2.5-flash",
  "gemini-flash-latest",
  "gemini-3-flash-preview",
];
const MULTI_AI_BATCH_SIZE = 5;

let discoveredGeminiModelsCache = { keyHash: "", accurate: [], fast: [], at: 0 };
const _geminiModelCooldowns = new Map(); // model -> timestamp hết phạt 429
const _geminiNoThinkingModels = new Set(); // model không hỗ trợ thinkingConfig.thinkingBudget
const _aiResultCache = new Map(); // cacheKey -> parsed result (0 API call nếu quét lại)
function setAiResultCache(key, val) {
  if (_aiResultCache.size >= 60) {
    const oldest = _aiResultCache.keys().next().value;
    if (oldest !== undefined) _aiResultCache.delete(oldest);
  }
  _aiResultCache.set(key, val);
}

function getAiPrecisionMode() {
  return state.aiPrecision === "fast" ? "fast" : "accurate";
}

function rankGeminiModelName(name, preferAccurate = true) {
  const low = name.toLowerCase();
  if (
    /embedding|aqa|imagen|veo|tts|audio|robotics|computer-use|deep-research|lyria|gemma|learnlm|vision-001|gemini-1\.|gemini-2\.0-flash(?:-001|-exp)?$/i.test(
      low
    )
  ) {
    return -1;
  }
  if (!low.startsWith("gemini-")) return -1;
  let score = 100;
  if (preferAccurate) {
    // Ưu tiên Full Flash (đọc ảnh cực nét, ít ảo giác) -> Flash-Lite làm dự phòng khi Flash hết quota -> Pro
    if (low.includes("flash") && !low.includes("lite")) score += 740;
    else if (low.includes("flash-lite")) score += 420;
    else if (low.includes("pro")) score += 360;
  } else {
    if (low.includes("flash-lite")) score += 720;
    else if (low.includes("flash")) score += 520;
    else if (low.includes("pro")) score += 120;
  }

  if (low.includes("latest")) score += 60;
  const verMatch = low.match(/gemini-(\d+)(?:\.(\d+))?/);
  if (verMatch) {
    const maj = Number(verMatch[1]) || 0;
    const min = Number(verMatch[2]) || 0;
    score += maj * 55 + min * 10;
  }
  if (low.includes("preview") || low.includes("exp")) score -= 35;
  if (low.includes("thinking")) score -= 180;
  return score;
}

async function discoverActiveGeminiModels(apiKey, forceRefresh = false, preferAccurate = true) {
  const key = String(apiKey || "").trim();
  const kHash = hashStringFast(key);
  const now = Date.now();
  const modeKey = preferAccurate ? "accurate" : "fast";

  if (
    !forceRefresh &&
    discoveredGeminiModelsCache.keyHash === kHash &&
    discoveredGeminiModelsCache[modeKey].length &&
    now - discoveredGeminiModelsCache.at < 1000 * 60 * 360
  ) {
    return discoveredGeminiModelsCache[modeKey];
  }

  const fallbacks = preferAccurate ? GEMINI_FALLBACK_ACCURATE : GEMINI_FALLBACK_FAST;
  const savedModel = String(state.geminiModel || "").trim();
  const savedMatchesMode =
    savedModel &&
    rankGeminiModelName(savedModel, preferAccurate) > 0 &&
    (!preferAccurate || !savedModel.toLowerCase().includes("lite"));

  if (!forceRefresh && savedMatchesMode) {
    const list = [savedModel, ...fallbacks.filter((m) => m !== savedModel)].slice(0, 6);
    discoveredGeminiModelsCache = {
      ...discoveredGeminiModelsCache,
      keyHash: kHash,
      [modeKey]: list,
      at: now,
    };
    return list;
  }

  const foundAcc = [];
  const foundFast = [];
  try {
    const res = await fetchWithTimeout(
      `https://generativelanguage.googleapis.com/v1beta/models?pageSize=100`,
      { cache: "no-store", headers: { "x-goog-api-key": key } },
      10000
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = data?.error?.message || `HTTP ${res.status}`;
      if (/API_KEY_INVALID|API key not valid|invalid api key/i.test(msg)) {
        throw new Error("API Key không hợp lệ — kiểm tra lại Key đã dán trong Cài đặt.");
      }
    } else if (Array.isArray(data.models)) {
      const scoredAcc = [];
      const scoredFast = [];
      for (const m of data.models) {
        const methods = Array.isArray(m.supportedGenerationMethods) ? m.supportedGenerationMethods : [];
        if (!methods.includes("generateContent")) continue;
        const shortName = String(m.name || "").replace(/^models\//, "").trim();
        const scA = rankGeminiModelName(shortName, true);
        const scF = rankGeminiModelName(shortName, false);
        if (scA > 0) scoredAcc.push({ name: shortName, score: scA });
        if (scF > 0) scoredFast.push({ name: shortName, score: scF });
      }
      scoredAcc.sort((a, b) => b.score - a.score);
      scoredFast.sort((a, b) => b.score - a.score);
      scoredAcc.forEach((x) => { if (!foundAcc.includes(x.name)) foundAcc.push(x.name); });
      scoredFast.forEach((x) => { if (!foundFast.includes(x.name)) foundFast.push(x.name); });
    }
  } catch (err) {
    if (/API Key không hợp lệ/i.test(err?.message || "")) throw err;
  }

  const buildList = (found, fb) => {
    const out = [];
    found.forEach((m) => { if (!out.includes(m)) out.push(m); });
    fb.forEach((m) => { if (!out.includes(m)) out.push(m); });
    return out.slice(0, 6);
  };

  const accList = buildList(foundAcc, GEMINI_FALLBACK_ACCURATE);
  const fastList = buildList(foundFast, GEMINI_FALLBACK_FAST);
  discoveredGeminiModelsCache = { keyHash: kHash, accurate: accList, fast: fastList, at: now };
  return preferAccurate ? accList : fastList;
}

function extractJsonFromText(rawText) {
  const cleaned = String(rawText || "")
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {}
  const firstBrace = cleaned.indexOf("{");
  const firstBracket = cleaned.indexOf("[");
  let start = -1;
  let end = -1;
  if (firstBracket !== -1 && (firstBrace === -1 || firstBracket < firstBrace)) {
    start = firstBracket;
    end = cleaned.lastIndexOf("]");
  } else if (firstBrace !== -1) {
    start = firstBrace;
    end = cleaned.lastIndexOf("}");
  }
  if (start !== -1 && end > start) {
    return JSON.parse(cleaned.slice(start, end + 1));
  }
  throw new Error("AI trả về sai định dạng JSON.");
}

// Nén ảnh nét cao cho AI đọc rõ chữ giá bìa, mã vạch NXB và gáy truyện
async function prepareImageForAI(file, maxDim = 1400, quality = 0.88) {
  const dataUrl = await compressImageFile(file, maxDim, maxDim, quality, true);
  const commaIdx = dataUrl.indexOf(",");
  const base64 = commaIdx !== -1 ? dataUrl.slice(commaIdx + 1) : dataUrl;
  return {
    dataUrl,
    base64,
    hash: hashStringFast(base64),
    mimeType: "image/jpeg",
  };
}

function getLibraryHintsForAI(limit = 150) {
  return (state.series || []).slice(0, limit).map((s) => {
    const al = (s.aliases || "").trim();
    return al ? `${s.title} (${al})` : s.title;
  });
}

// Gọi Gemini thông minh: bật thinking vừa đủ để đọc chuẩn xác + tự xoay vòng model dự phòng khi gặp 429
async function callGeminiFastJson(apiKey, parts, opts = {}) {
  const key = String(apiKey || "").trim();
  if (!key) throw new Error("Chưa nhập Gemini API Key.");

  const options = typeof opts === "number" ? { maxTokens: opts } : opts || {};
  const preferAccurate = options.accurate !== undefined ? options.accurate : getAiPrecisionMode() === "accurate";
  const thinkingBudget = preferAccurate ? (options.thinkingBudget ?? 512) : 0;
  const maxTokens = options.maxTokens || (preferAccurate ? 1600 : 700);
  const responseSchema = options.responseSchema || null;
  const timeoutMs = options.timeoutMs || 15000;

  const t0 = performance.now();
  let modelsToTry = await discoverActiveGeminiModels(key, false, preferAccurate);

  // Đẩy các model đang bị phạt 429 xuống cuối danh sách để ưu tiên model còn hạn mức
  const now = Date.now();
  const sortReadyFirst = (list) => [
    ...list.filter((m) => (_geminiModelCooldowns.get(m) || 0) <= now),
    ...list.filter((m) => (_geminiModelCooldowns.get(m) || 0) > now),
  ];
  modelsToTry = sortReadyFirst(modelsToTry);

  let firstMeaningfulErr = "";
  let lastErr = "Không kết nối được Gemini API.";
  let triedFreshDiscovery = false;
  let allRateLimited = true;

  for (let i = 0; i < modelsToTry.length; i++) {
    const model = modelsToTry[i];
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

    const genCfgs = [];
    const baseCfg = {
      temperature: 0.0,
      maxOutputTokens: maxTokens,
      responseMimeType: "application/json",
    };
    if (responseSchema) baseCfg.responseSchema = responseSchema;

    if (/gemini-(?:2\.5|3)/i.test(model) && !_geminiNoThinkingModels.has(model)) {
      genCfgs.push({ ...baseCfg, thinkingConfig: { thinkingBudget } });
    }
    genCfgs.push(baseCfg);

    let retriedWithoutSchema = false;
    for (let ci = 0; ci < genCfgs.length; ci++) {
      const gCfg = genCfgs[ci];
      try {
        const res = await fetchWithTimeout(url, {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": key },
          body: JSON.stringify({
            contents: [{ parts }],
            generationConfig: gCfg,
          }),
        }, timeoutMs);
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          const msg = data?.error?.message || `HTTP ${res.status}`;
          lastErr = `[${model}] ${msg}`;
          if (/API_KEY_INVALID|API key not valid|invalid api key/i.test(msg)) {
            throw new Error("API Key không hợp lệ — kiểm tra lại Key trong Cài đặt.");
          }
          if (res.status === 400 && /thinking|unknown name|responseSchema|schema/i.test(msg)) {
            if (/thinking/i.test(msg) && gCfg.thinkingConfig) {
              _geminiNoThinkingModels.add(model);
              continue;
            }
            if (gCfg.responseSchema && !retriedWithoutSchema) {
              retriedWithoutSchema = true;
              genCfgs.forEach((c) => { if (c.responseSchema) delete c.responseSchema; });
              ci--;
              continue;
            }
          }
          if (res.status === 429) {
            // Đánh dấu model này tạm nghỉ 65s và nhảy ngay sang model dự phòng tiếp theo!
            _geminiModelCooldowns.set(model, Date.now() + 65000);
            if (!firstMeaningfulErr) {
              firstMeaningfulErr = "API Key chạm giới hạn lượt/phút (429) — đợi ~25 giây thử lại.";
            }
            break;
          }
          allRateLimited = false;
          if (!firstMeaningfulErr && !/no longer available|not found|not supported/i.test(msg)) {
            firstMeaningfulErr = lastErr;
          }
          if (!triedFreshDiscovery && i === 0 && /no longer available|not found/i.test(msg)) {
            triedFreshDiscovery = true;
            state.geminiModel = "";
            modelsToTry = sortReadyFirst(await discoverActiveGeminiModels(key, true, preferAccurate));
            i = -1;
          }
          break;
        }

        allRateLimited = false;
        const respParts = data?.candidates?.[0]?.content?.parts || [];
        const textParts = respParts.filter((p) => !p.thought && typeof p.text === "string");
        const rawText = (textParts.length ? textParts : respParts)
          .map((p) => p.text || "")
          .join("\n")
          .trim();
        if (!rawText) {
          lastErr = `[${model}] AI không trả về dữ liệu.`;
          break;
        }
        const parsed = extractJsonFromText(rawText);
        // Chỉ lưu làm model mặc định nếu khớp đúng chế độ đang chọn
        if (preferAccurate && !model.toLowerCase().includes("lite") && state.geminiModel !== model) {
          state.geminiModel = model;
          saveState();
        }
        const elapsedSec = ((performance.now() - t0) / 1000).toFixed(1);
        return { data: parsed, model, elapsedSec };
      } catch (err) {
        allRateLimited = false;
        lastErr = err?.message || String(err);
        if (err?.isTimeout || /API Key không hợp lệ/i.test(lastErr)) throw err;
        break;
      }
    }
  }
  const finalErr = new Error(firstMeaningfulErr || lastErr);
  if (allRateLimited) finalErr.isRateLimit = true;
  throw finalErr;
}

function normalizeBookCategory(raw, fallback = null) {
  const cats = getBookCategories();
  const s = String(raw || "").trim();
  const low = normVN(s);
  if (low) {
    const exact = cats.find((c) => normVN(c) === low);
    if (exact) return exact;
    const partial = cats.find((c) => {
      const ck = normVN(c);
      return ck.length >= 3 && (low.includes(ck) || ck.includes(low));
    });
    if (partial) return partial;
    const pickByRe = (re) => cats.find((c) => re.test(normVN(c)));
    if (/manga|manhwa|manhua|comic|truyen|light novel|artbook/.test(low)) {
      const hit = pickByRe(/truyen|manga|comic|ln/);
      if (hit) return hit;
    }
    if (/kien thuc|ky nang|khoa hoc|tam ly|lich su|tai chinh|kinh te|self help|hoc thuat|non fiction|nonfiction/.test(low)) {
      const hit = pickByRe(/kien thuc|ky nang|non|hoc thuat|khoa hoc|tu duy/);
      if (hit) return hit;
    }
    if (/van hoc|tieu thuyet|fiction|sach|novel|truyen ngan|giai tri/.test(low)) {
      const hit = pickByRe(/van hoc|tieu thuyet|fiction|giai tri|sach/);
      if (hit) return hit;
    }
  }
  return findCanonicalBookCategory(fallback, cats[0]);
}

async function callGeminiReadCovers(apiKey, imagesList) {
  if (!imagesList || !imagesList.length) throw new Error("Chưa có ảnh bìa nào để đọc.");
  const precise = getAiPrecisionMode() === "accurate";
  const cacheKey = `single_${precise ? "acc" : "fast"}_${imagesList.map((x) => x.hash || "").join("_")}`;
  if (_aiResultCache.has(cacheKey)) {
    return { ..._aiResultCache.get(cacheKey), _elapsedSec: "0.0", _cached: true };
  }

  const libHints = getLibraryHintsForAI(150);
  const libHintBlock = libHints.length
    ? `\nDANH SÁCH BỘ TRUYỆN/SÁCH ĐANG CÓ TRONG TỦ NGƯỜI DÙNG (nếu bìa thuộc bộ nào dưới đây, BẮT BUỘC dùng ĐÚNG tên bộ đó trong trường seriesTitle):\n- ${libHints.join("\n- ")}`
    : "";

  const promptText = `Bạn là chuyên gia kiểm định truyện tranh (manga/manhwa/manhua/comic), light novel và sách phát hành tại Việt Nam. Hãy dành thời gian SUY LUẬN THẬT KỸ từng chi tiết chữ, logo, số tập và giá trên ảnh bìa trước (và bìa sau nếu có) trước khi chốt JSON cuối cùng.

QUY TRÌNH KIỂM TRA 5 BƯỚC (suy nghĩ kỹ trước khi xuất kết quả):
- Bước 1 (Tên bộ): Đọc tên chính trên bìa, loại bỏ số tập/chữ "Tập X"/"Bản đặc biệt"/"Tái bản". So sánh kỹ với danh sách tủ sẵn có bên dưới — nếu là cùng một bộ (kể cả tên Việt vs tên Anh/Nhật) thì BẮT BUỘC trả ĐÚNG Y HỆT tên trong tủ.
- Bước 2 (Số tập): Soi kỹ mọi góc bìa, vòng tròn, dưới tên truyện, trên gáy/obi để đọc đúng volumeNumber (đổi số La Mã I=1, II=2, III=3...; giữ .5 hoặc 0 nếu là ngoại truyện/tập 0). Kiểm tra chéo để KHÔNG nhầm số "Phần/Part", năm xuất bản hay độ tuổi (16+, 18+) thành số tập. Nếu sách 1 tập không đánh số thì trả 1.
- Bước 3 (Tác giả, NXB & Nhà phát hành): Đọc tên tác giả in trên bìa. Nhận diện Nhà xuất bản (publisher, ưu tiên khớp: ${getAllPublishers().map((p) => `"${p}"`).join(" | ")} hoặc tên NXB in trên bìa như NXB Hà Nội, NXB Dân Trí, NXB Thế Giới...) theo logo + chữ NXB + đầu mã vạch: Kim Đồng (logo KĐ, 8935244/8935251/978-604-2), Trẻ (logo mặt trời/chữ Trẻ, 8934974), IPM (logo IPM, 8935250), Nhã Nam (logo con cá/Nhã Nam, 8935235). Đồng thời nhận diện Nhà phát hành / công ty sách (distributor: VD IPM, Nhã Nam, Amak, Hikari, Tsuki, Skybooks, Wings Books, Uranix, AZ Việt Nam, Thái Hà, First News, Quảng Văn...); nếu NXB tự phát hành (như Kim Đồng, Trẻ) hoặc không rõ thì để distributor là "".
- Bước 4 (Giá bìa & Danh mục): Đọc chính xác từng chữ số ở dòng "Giá:" / "Giá bìa:" (VD: "45.000đ" -> 45000, "95.000 VNĐ" -> 95000, "35K" -> 35000). Nếu KHÔNG nhìn rõ chữ giá in trên ảnh thì trả 0, TUYỆT ĐỐI không tự đoán bừa. Chọn category khớp CHÍNH XÁC 1 trong các ngăn kệ của người dùng: ${getBookCategories().map((c) => `"${c}"`).join(" | ")}.
- Bước 5 (Phiên bản & Ghi chú): Xác định editionHint ("Bản thường" | "Light Novel" | "Artbook" | "Limited" | "Boxset" | "Tái bản" | "Bìa cứng") và note (quà kèm/obi nếu thấy, không có để "").
${libHintBlock}

Chỉ trả về JSON:
{"seriesTitle":"","volumeNumber":1,"author":"","publisher":"Kim Đồng","distributor":"","category":"${getBookCategories()[0]}","coverPrice":0,"editionHint":"Bản thường","note":""}`;

  const parts = [{ text: promptText }];
  imagesList.forEach((imgObj, idx) => {
    parts.push({ text: idx === 0 ? "[Ảnh bìa 1]" : "[Ảnh bìa 2 (bìa sau)]" });
    parts.push({ inline_data: { mime_type: imgObj.mimeType || "image/jpeg", data: imgObj.base64 } });
  });

  const res = await callGeminiFastJson(apiKey, parts, {
    accurate: precise,
    thinkingBudget: 512,
    maxTokens: precise ? 1400 : 700,
    timeoutMs: precise ? 35000 : 20000,
  });
  const out = { ...(res.data || {}), _model: res.model, _elapsedSec: res.elapsedSec };
  setAiResultCache(cacheKey, out);
  return out;
}

async function callGeminiReadShelfBatch(apiKey, imgObj) {
  const precise = getAiPrecisionMode() === "accurate";
  const cacheKey = `shelf_${precise ? "acc" : "fast"}_${imgObj.hash || ""}`;
  if (_aiResultCache.has(cacheKey)) {
    return { ..._aiResultCache.get(cacheKey), elapsedSec: "0.0", cached: true };
  }

  const libHints = getLibraryHintsForAI(150);
  const libHintBlock = libHints.length
    ? `\nCÁC BỘ ĐANG CÓ SẴN TRONG TỦ (ưu tiên khớp đúng tên nếu thấy trên gáy):\n- ${libHints.join("\n- ")}`
    : "";

  const promptText = `Bạn là chuyên gia kiểm kê kệ sách truyện tranh/light novel Việt Nam. Hãy dành thời gian SUY LUẬN SÂU, quét tuần tự TỪNG CUỐN MỘT từ trái sang phải (và từ tầng trên xuống tầng dưới nếu có nhiều tầng) để nhận diện chính xác 100%, không sót, không bịa.

QUY TRÌNH QUÉT TỪNG GÁY SÁCH:
1. Đếm và đọc từng gáy sách một theo đúng thứ tự vật lý trên kệ. Ghi nhận tên truyện in dọc/ngang trên gáy, số tập in ở trên/dưới gáy và logo NXB ở đầu/đáy gáy.
2. Gom các cuốn liền kề cùng một bộ thành 1 mục trong "items":
   - Xác định chuẩn xác fromVol (số tập nhỏ nhất nhìn thấy) và toVol (số tập lớn nhất nhìn thấy).
   - Nếu chữ số bị mờ nhưng đếm chắc chắn được N cuốn cùng bộ đứng cạnh nhau -> đặt fromVol=1, toVol=N.
   - Chú ý nhận diện hộp Boxset / bản dày (đọc số tập ghi trên hộp nếu có).
3. Khớp tên bộ với DANH SÁCH TỦ SẴN CÓ bên dưới: nếu cùng bộ thì BẮT BUỘC trả đúng tên trong tủ.
4. Nhận diện chuẩn publisher (ưu tiên: ${getAllPublishers().map((p) => `"${p}"`).join(" | ")}, hoặc tên NXB/đơn vị phát hành in trên gáy) và category khớp 1 trong các ngăn kệ: ${getBookCategories().map((c) => `"${c}"`).join(" | ")}.
5. Rà soát lại một lượt toàn ảnh từ trái qua phải xem còn sót cuốn lẻ nào không trước khi xuất JSON.
${libHintBlock}

Trả về JSON:
{"items":[{"seriesTitle":"Tên bộ","fromVol":1,"toVol":10,"publisher":"Kim Đồng","category":"${getBookCategories()[0]}","coverPrice":0}]}`;

  const parts = [
    { text: promptText },
    { inline_data: { mime_type: imgObj.mimeType || "image/jpeg", data: imgObj.base64 } },
  ];
  const res = await callGeminiFastJson(apiKey, parts, {
    accurate: precise,
    thinkingBudget: 1536,
    maxTokens: precise ? 4096 : 2500,
    timeoutMs: 45000,
  });
  const list = Array.isArray(res.data) ? res.data : Array.isArray(res.data?.items) ? res.data.items : [];
  const out = { items: list, model: res.model, elapsedSec: res.elapsedSec };
  setAiResultCache(cacheKey, out);
  return out;
}

async function testGeminiApiKey(apiKey) {
  const key = String(apiKey || "").trim();
  if (!key) throw new Error("Hãy dán API Key trước.");
  const preferAccurate = getAiPrecisionMode() === "accurate";
  const modelsToTry = await discoverActiveGeminiModels(key, true, preferAccurate);
  let firstMeaningfulErr = "";
  let lastErr = "Không kết nối được.";
  for (const model of modelsToTry) {
    try {
      const res = await fetchWithTimeout(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": key },
          body: JSON.stringify({
            contents: [{ parts: [{ text: "OK" }] }],
            generationConfig: { maxOutputTokens: 8 },
          }),
        },
        12000
      );
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        state.geminiModel = model;
        return { ok: true, model };
      }
      const msg = data?.error?.message || `HTTP ${res.status}`;
      lastErr = `[${model}] ${msg}`;
      if (/API_KEY_INVALID|API key not valid|invalid api key/i.test(msg)) {
        throw new Error("API Key không đúng.");
      }
      if (res.status === 429 && !firstMeaningfulErr) {
        firstMeaningfulErr = "Key đúng nhưng đang chạm giới hạn miễn phí (429) — chờ 30s thử lại.";
      }
    } catch (e) {
      lastErr = e?.message || String(e);
      if (e?.isTimeout || /API Key không đúng/i.test(lastErr)) throw e;
    }
  }
  throw new Error(firstMeaningfulErr || lastErr);
}

// Gom tối đa 5 ảnh bìa vào CÙNG 1 request API -> vừa chính xác cao vừa tiết kiệm 5× lượt API!
async function callGeminiIdentifyCoversBatch(apiKey, batchAiObjs, existingTitlesList) {
  const precise = getAiPrecisionMode() === "accurate";
  const listStr = existingTitlesList.length
    ? `\nDANH SÁCH BỘ TRUYỆN/SÁCH ĐANG CÓ TRONG TỦ (nếu ảnh khớp bộ nào dưới đây, BẮT BUỘC trả về ĐÚNG tên bộ trong tủ):\n- ${existingTitlesList.join("\n- ")}`
    : "";

  const promptText = `Bạn được gửi ${batchAiObjs.length} ảnh bìa truyện tranh/sách Việt Nam được đánh số từ Ảnh #1 đến Ảnh #${batchAiObjs.length}.
Hãy đọc thật chính xác TỪNG ẢNH theo đúng số thứ tự index (1..${batchAiObjs.length}) và trả về mảng JSON "items" gồm ĐÚNG ${batchAiObjs.length} phần tử:

QUY TẮC:
- index: đúng số thứ tự ảnh (1..${batchAiObjs.length}).
- seriesTitle: Tên bộ truyện/sách (bỏ số tập, bỏ "Bản đặc biệt/Tái bản"). Ưu tiên khớp đúng tên trong tủ bên dưới nếu cùng bộ.
- volumeNumber: Số tập chính xác nhìn thấy trên bìa (số Ả Rập hoặc đổi từ số La Mã I=1, II=2...; nếu không có số tập trả 1). Đừng nhầm năm phát hành hay số phần (Part) với số tập.
- publisher: ưu tiên ${getAllPublishers().map((p) => `"${p}"`).join(" | ")} (hoặc tên NXB ngắn gọn in trên bìa).
- category: khớp 1 trong các ngăn kệ ${getBookCategories().map((c) => `"${c}"`).join(" | ")}.
- coverPrice: Giá bìa số nguyên VNĐ nếu nhìn thấy trên bìa (không thấy trả 0, không bịa).
${listStr}

Trả về JSON:
{"items":[{"index":1,"seriesTitle":"","volumeNumber":1,"publisher":"Kim Đồng","category":"${getBookCategories()[0]}","coverPrice":0}]}`;

  const parts = [{ text: promptText }];
  batchAiObjs.forEach((imgObj, i) => {
    parts.push({ text: `[Ảnh #${i + 1}]` });
    parts.push({ inline_data: { mime_type: imgObj.mimeType || "image/jpeg", data: imgObj.base64 } });
  });

  const res = await callGeminiFastJson(apiKey, parts, {
    accurate: precise,
    thinkingBudget: Math.min(1536, 320 * batchAiObjs.length),
    maxTokens: precise ? 2800 : 1800,
    timeoutMs: 45000,
  });

  const items = Array.isArray(res.data)
    ? res.data
    : Array.isArray(res.data?.items)
    ? res.data.items
    : [];
  return { items, model: res.model, elapsedSec: res.elapsedSec };
}

function findMatchingSeriesByTitle(rawTitle) {
  const clean = normVN(rawTitle || "");
  if (!clean) return null;
  const cleanCompact = clean.replace(/\s+/g, "");

  // 1. Khớp chính xác có dấu cách hoặc bỏ dấu cách (VD: "Dragon Ball" === "Dragonball")
  let hit = state.series.find((s) => {
    const st = normVN(s.title);
    return st === clean || st.replace(/\s+/g, "") === cleanCompact;
  });
  if (hit) return hit;

  // 2. Khớp theo aliases
  hit = state.series.find((s) => {
    const aliases = (s.aliases || "").split(",").map((a) => normVN(a)).filter(Boolean);
    return aliases.some((a) => a === clean || a.replace(/\s+/g, "") === cleanCompact);
  });
  if (hit) return hit;

  // 3. Khớp gần đúng (chứa nhau hoặc bỏ 's' cuối như "Gravity Falls" <-> "GRAVITY FALL")
  if (cleanCompact.length >= 4) {
    hit = state.series.find((s) => {
      const st = normVN(s.title);
      const stCompact = st.replace(/\s+/g, "");
      if (stCompact.length >= 4 && (stCompact.includes(cleanCompact) || cleanCompact.includes(stCompact))) {
        return true;
      }
      const aliases = (s.aliases || "").split(",").map((a) => normVN(a).replace(/\s+/g, "")).filter(Boolean);
      return aliases.some((a) => a.length >= 4 && (a.includes(cleanCompact) || cleanCompact.includes(a)));
    });
    if (hit) return hit;
  }
  return null;
}

function openQuickCoverModal(initialTab = "single") {
  let mode = initialTab === "shelf" ? "shelf" : initialTab === "multi" ? "multi" : "single"; // "single" | "shelf" | "multi"
  let frontFile = null;
  let frontCoverData = "";
  let frontAiObj = null;
  let backAiObj = null;
  let backThumbData = "";
  let shelfAiObj = null;
  let shelfThumbData = "";
  let multiFiles = []; // [{ file, url }]
  let isReading = false;
  let cancelMultiScan = false;
  let cleanupProgTimers = null;

  const revokeMultiUrls = () => {
    multiFiles.forEach((x) => {
      try { URL.revokeObjectURL(x.url); } catch {}
    });
    multiFiles = [];
  };

  const hasKey = Boolean((state.geminiApiKey || "").trim());
  const curPrec = getAiPrecisionMode();

  const html = `
    <div class="form-grid">
      ${
        !hasKey
          ? `<div class="missing-strip" id="qcNoKeyBox">
               <strong>Cần 1 Gemini API Key miễn phí để AI đọc ảnh bìa</strong>
               <div class="small-muted" style="margin-top:4px;">
                 Lấy miễn phí trong 30 giây tại
                 <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer" style="text-decoration:underline; font-weight:600;">aistudio.google.com/apikey</a>
                 rồi dán vào đây:
               </div>
               <div style="display:flex; gap:6px; margin-top:7px;">
                 <input type="text" id="qcQuickKeyInput" placeholder="Dán AIzaSy..." style="flex:1; padding:6px 8px; border:1px solid var(--line-strong); border-radius:2px; background:var(--surface);" />
                 <button type="button" class="btn btn-sm btn-primary" id="qcQuickSaveKeyBtn">Lưu Key</button>
               </div>
             </div>`
          : ""
      }

      <div class="scope-switch-3" id="qcModeSwitch" style="margin-bottom:0;">
        <button type="button" class="${mode === "single" ? "active" : ""}" data-qcm="single">1 cuốn</button>
        <button type="button" class="${mode === "shelf" ? "active" : ""}" data-qcm="shelf">Cả kệ</button>
        <button type="button" class="${mode === "multi" ? "active" : ""}" data-qcm="multi">Nhiều ảnh AI</button>
      </div>

      <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; padding:6px 9px; border:1px solid var(--line); border-radius:2px; background:var(--surface);">
        <span class="small-muted" style="font-size:11.5px;">Chế độ đọc AI:</span>
        <div class="seg" id="qcPrecisionSeg">
          <button type="button" class="${curPrec === "accurate" ? "active" : ""}" data-qcp="accurate">Chuẩn xác (~4s)</button>
          <button type="button" class="${curPrec === "fast" ? "active" : ""}" data-qcp="fast">Nhanh (2s)</button>
        </div>
      </div>

      <!-- MODE 1: SINGLE BOOK -->
      <div id="qcSinglePane" class="form-grid" style="${mode === "single" ? "" : "display:none;"}">
        <div class="small-muted">
          Chụp <strong>Bìa trước</strong> (ảnh nét cao, tự khớp tên bộ trong tủ). Cần lấy đúng <strong>giá bìa & NXB</strong> thì chụp thêm <strong>Bìa sau</strong> (vẫn chỉ tốn đúng 1 lượt API).
        </div>
        <div class="qc-grid">
          <div class="qc-slot">
            <div class="qc-slot-label">
              <span>1. Bìa trước</span>
              <button type="button" class="small-muted" id="qcCropFrontBtn" style="display:none; text-decoration:underline;">Cắt lại</button>
            </div>
            <div class="qc-preview" id="qcFrontPrev">
              <span>Chưa có bìa trước</span>
              <span style="font-size:10px; margin-top:4px;">(Lưu làm ảnh bìa tủ)</span>
            </div>
            <div class="qc-slot-btns">
              <label class="btn btn-sm btn-primary" style="margin:0;">
                Chụp cam
                <input type="file" id="qcFrontCamIn" accept="image/*" capture="environment" style="display:none;" />
              </label>
              <label class="btn btn-sm" style="margin:0;">
                Chọn ảnh
                <input type="file" id="qcFrontLibIn" accept="image/*" style="display:none;" />
              </label>
            </div>
          </div>

          <div class="qc-slot">
            <div class="qc-slot-label">
              <span>2. Bìa sau</span>
              <span class="small-muted" style="font-weight:400; text-transform:none;">tuỳ chọn</span>
            </div>
            <div class="qc-preview" id="qcBackPrev">
              <span>Chưa có bìa sau</span>
              <span style="font-size:10px; margin-top:4px;">(Lấy giá bìa & NXB)</span>
            </div>
            <div class="qc-slot-btns">
              <label class="btn btn-sm" style="margin:0;">
                Chụp sau
                <input type="file" id="qcBackCamIn" accept="image/*" capture="environment" style="display:none;" />
              </label>
              <label class="btn btn-sm" style="margin:0;">
                Chọn ảnh
                <input type="file" id="qcBackLibIn" accept="image/*" style="display:none;" />
              </label>
            </div>
          </div>
        </div>
      </div>

      <!-- MODE 2: SHELF BATCH SCAN -->
      <div id="qcShelfPane" class="form-grid" style="${mode === "shelf" ? "" : "display:none;"}">
        <div class="small-muted">
          Chụp <strong>1 tấm cả tầng kệ</strong> (ảnh siêu nét 2048px + AI suy luận sâu ~20–30s) → quét kỹ từng gáy sách chỉ trong <strong>1 lượt gọi API</strong>.
        </div>
        <div class="qc-slot">
          <div class="qc-preview" id="qcShelfPrev" style="aspect-ratio:4/3;">
            <span>Chụp ngang 1 tầng kệ (rõ chữ gáy hoặc bìa)</span>
            <span style="font-size:10px; margin-top:4px;">Nên chụp mỗi lần 1 tầng ~10–20 cuốn đủ sáng để AI đọc chuẩn nhất</span>
          </div>
          <div class="qc-slot-btns">
            <label class="btn btn-sm btn-primary" style="margin:0;">
              Chụp tầng kệ
              <input type="file" id="qcShelfCamIn" accept="image/*" capture="environment" style="display:none;" />
            </label>
            <label class="btn btn-sm" style="margin:0;">
              Chọn ảnh kệ
              <input type="file" id="qcShelfLibIn" accept="image/*" style="display:none;" />
            </label>
          </div>
        </div>
      </div>

      <!-- MODE 3: MULTI COVERS AI AUTO-MATCH -->
      <div id="qcMultiPane" class="form-grid" style="${mode === "multi" ? "" : "display:none;"}">
        <div class="small-muted">
          Chọn nhiều ảnh bìa lộn xộn cùng lúc → app tự <strong>gom 5 ảnh / 1 lượt API</strong> (tiết kiệm 5× hạn mức, không sợ báo 429) rồi tự khớp vào đúng bộ & tập trong tủ!
        </div>
        <label class="bai-dropzone" style="display:block; margin:0;">
          <div style="font-weight:600; color:var(--ink); margin-bottom:2px;">Kéo & thả nhiều ảnh bìa vào đây</div>
          <div style="font-size:11px;">Hoặc chạm vào khung để chọn nhiều ảnh từ máy</div>
          <input type="file" id="qcMultiLibIn" accept="image/*" multiple style="display:none;" />
        </label>
        <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center; justify-content:space-between;">
          <span class="small-muted mono" id="qcMultiCountLbl">Chưa chọn ảnh nào</span>
          <button type="button" class="btn btn-sm btn-danger" id="qcMultiClearBtn" style="display:none;">Xoá danh sách</button>
        </div>
        <div class="bai-grid" id="qcMultiPreviewGrid" style="display:none; max-height:28dvh;"></div>
        <label class="check-inline">
          <input type="checkbox" id="qcMultiSetSeriesCoverChk" checked />
          <span>Tự đặt làm ảnh bìa đại diện bộ nếu bộ đó chưa có ảnh</span>
        </label>
        <label class="check-inline">
          <input type="checkbox" id="qcMultiCreateMissingChk" checked />
          <span>Tự tạo bộ / tập mới nếu chưa có trong tủ</span>
        </label>
        <div id="qcMultiProgWrap" class="qc-status-box is-progress" style="display:none;">
          <div class="qc-prog-head" style="margin-bottom:6px;">
            <span class="qc-prog-label" id="qcMultiProgText">Đang chuẩn bị...</span>
            <span class="qc-prog-pct mono" id="qcMultiProgPct">0%</span>
          </div>
          <div class="qc-prog-track">
            <div class="qc-prog-fill is-running" id="qcMultiProgBar" style="width:0%"></div>
          </div>
          <div style="display:flex; justify-content:space-between; align-items:center; margin-top:7px; gap:8px;">
            <span class="small-muted mono" id="qcMultiProgSub" style="font-size:11px;">0/0 ảnh</span>
            <button type="button" class="btn btn-sm btn-danger" id="qcMultiStopBtn" style="height:24px; font-size:11px;">Dừng & Xem kết quả</button>
          </div>
        </div>
      </div>

      <div class="qc-status-box" id="qcStatusBox" style="display:none;"></div>

      <div class="modal-actions" style="justify-content:space-between; flex-wrap:wrap; margin-top:4px;">
        <button type="button" class="btn btn-sm" id="qcOpenSettingsBtn">Cài đặt API Key</button>
        <div style="display:flex; gap:6px;">
          <button type="button" class="btn btn-sm" id="qcSkipAiBtn" style="display:none;">Tự điền</button>
          <button type="button" class="btn btn-sm btn-primary" id="qcAnalyzeBtn" disabled>Đọc bằng AI</button>
        </div>
      </div>
    </div>`;

  openModal(
    "Tạo bìa bằng AI",
    html,
    (body) => {
      const singlePane = body.querySelector("#qcSinglePane");
      const shelfPane = body.querySelector("#qcShelfPane");
      const multiPane = body.querySelector("#qcMultiPane");
      const frontPrev = body.querySelector("#qcFrontPrev");
      const backPrev = body.querySelector("#qcBackPrev");
      const shelfPrev = body.querySelector("#qcShelfPrev");
      const cropFrontBtn = body.querySelector("#qcCropFrontBtn");
      const statusBox = body.querySelector("#qcStatusBox");
      const analyzeBtn = body.querySelector("#qcAnalyzeBtn");
      const skipAiBtn = body.querySelector("#qcSkipAiBtn");

      const multiGrid = body.querySelector("#qcMultiPreviewGrid");
      const multiClearBtn = body.querySelector("#qcMultiClearBtn");
      const multiCountLbl = body.querySelector("#qcMultiCountLbl");
      const multiProgWrap = body.querySelector("#qcMultiProgWrap");
      const multiProgText = body.querySelector("#qcMultiProgText");
      const multiProgPct = body.querySelector("#qcMultiProgPct");
      const multiProgSub = body.querySelector("#qcMultiProgSub");
      const multiProgBar = body.querySelector("#qcMultiProgBar");
      const multiStopBtn = body.querySelector("#qcMultiStopBtn");

      let qcProgTimer = null;
      let qcCurPct = 0;

      const stopQcProgress = () => {
        if (qcProgTimer) {
          clearInterval(qcProgTimer);
          qcProgTimer = null;
        }
      };

      const renderQcProgress = (pct, label, isRunning = true) => {
        const clamped = Math.max(0, Math.min(100, Math.round(pct)));
        qcCurPct = clamped;
        const already = statusBox.classList.contains("is-progress") && statusBox.querySelector(".qc-prog-fill");
        if (!already) {
          statusBox.className = "qc-status-box is-progress";
          statusBox.innerHTML = `
            <div class="qc-prog-head">
              <span class="qc-prog-label"></span>
              <span class="qc-prog-pct mono"></span>
            </div>
            <div class="qc-prog-track">
              <div class="qc-prog-fill"></div>
            </div>`;
        }
        const lblEl = statusBox.querySelector(".qc-prog-label");
        const pctEl = statusBox.querySelector(".qc-prog-pct");
        const fillEl = statusBox.querySelector(".qc-prog-fill");
        if (lblEl) lblEl.textContent = label || "Đang xử lý...";
        if (pctEl) pctEl.textContent = `${clamped}%`;
        if (fillEl) {
          fillEl.style.width = `${clamped}%`;
          fillEl.classList.toggle("is-running", isRunning && clamped < 100);
          fillEl.classList.toggle("is-done", !isRunning && clamped >= 100);
        }
        statusBox.style.display = "block";
      };

      const startQcProgress = ({ expectedSec = 10, stages = [], startPct = 6, maxPct = 96 } = {}) => {
        stopQcProgress();
        const t0 = performance.now();
        const tau = Math.max(0.35, expectedSec * 0.48);
        const pickLabel = (p) => {
          for (let i = 0; i < stages.length; i++) {
            if (p <= stages[i].upTo) return stages[i].text;
          }
          return stages.length ? stages[stages.length - 1].text : "Đang phân tích bằng AI...";
        };
        renderQcProgress(startPct, pickLabel(startPct), true);
        qcProgTimer = setInterval(() => {
          if (!statusBox.isConnected) {
            stopQcProgress();
            return;
          }
          const elapsed = (performance.now() - t0) / 1000;
          const p = startPct + (maxPct - startPct) * (1 - Math.exp(-elapsed / tau));
          renderQcProgress(p, pickLabel(p), true);
        }, 80);
      };

      const finishQcProgress = async (label = "Hoàn tất!") => {
        stopQcProgress();
        renderQcProgress(100, label, false);
        await new Promise((r) => setTimeout(r, 180));
      };

      let multiSubTimer = null;
      const stopMultiSubProg = () => {
        if (multiSubTimer) {
          clearInterval(multiSubTimer);
          multiSubTimer = null;
        }
      };

      cleanupProgTimers = () => {
        stopQcProgress();
        stopMultiSubProg();
      };

      const setMultiProgress = (pct, label, subText = "", isRunning = true) => {
        const clamped = Math.max(0, Math.min(100, Math.round(pct)));
        if (multiProgText && label !== null) multiProgText.textContent = label;
        if (multiProgPct) multiProgPct.textContent = `${clamped}%`;
        if (multiProgSub && subText !== null) multiProgSub.textContent = subText;
        if (multiProgBar) {
          multiProgBar.style.width = `${clamped}%`;
          multiProgBar.classList.toggle("is-running", isRunning && clamped < 100);
          multiProgBar.classList.toggle("is-done", !isRunning && clamped >= 100);
        }
      };

      const startMultiSubProg = (fromPct, toPct, expectedSec, label, subText) => {
        stopMultiSubProg();
        const t0 = performance.now();
        const tau = Math.max(0.5, expectedSec * 0.5);
        setMultiProgress(fromPct, label, subText, true);
        multiSubTimer = setInterval(() => {
          if (!multiProgWrap.isConnected) {
            stopMultiSubProg();
            return;
          }
          const elapsed = (performance.now() - t0) / 1000;
          const p = fromPct + (toPct - fromPct) * (1 - Math.exp(-elapsed / tau));
          setMultiProgress(p, null, null, true);
        }, 90);
      };

      const setStatus = (msg, cls = "", loading = false) => {
        stopQcProgress();
        if (!msg) {
          statusBox.style.display = "none";
          return;
        }
        if (loading) {
          startQcProgress({
            expectedSec: 0.9,
            stages: [{ upTo: 100, text: String(msg).replace(/<[^>]+>/g, "") }],
            startPct: 14,
            maxPct: 92,
          });
          return;
        }
        statusBox.className = "qc-status-box" + (cls ? " " + cls : "");
        statusBox.innerHTML = msg;
        statusBox.style.display = "block";
      };

      body.querySelector("#qcPrecisionSeg").addEventListener("click", (e) => {
        if (isReading) return;
        const btn = e.target.closest("button[data-qcp]");
        if (!btn) return;
        SFX.filter();
        state.aiPrecision = btn.dataset.qcp;
        saveState();
        body.querySelectorAll("#qcPrecisionSeg button").forEach((b) => b.classList.toggle("active", b === btn));
        showToast(
          state.aiPrecision === "accurate"
            ? "Đã bật Suy luận sâu (1 cuốn ~10–15s · cả kệ ~20–30s, chuẩn tối đa)."
            : "Đã bật chế độ Nhanh (Flash-Lite ~2s)."
        );
      });

      const renderMultiPreview = () => {
        const n = multiFiles.length;
        const calls = n ? Math.ceil(n / MULTI_AI_BATCH_SIZE) : 0;
        multiCountLbl.textContent = n
          ? `${n} ảnh → gộp còn ${calls} lượt API`
          : "Chưa chọn ảnh nào";
        multiClearBtn.style.display = n && !isReading ? "" : "none";
        if (!n) {
          multiGrid.style.display = "none";
          multiGrid.innerHTML = "";
        } else {
          multiGrid.style.display = "grid";
          multiGrid.innerHTML = multiFiles
            .map(
              (it, idx) => `
              <div class="bai-item">
                <img class="bai-thumb" src="${esc(it.url)}" alt="" />
                ${!isReading ? `<button type="button" class="bai-rm" data-qcm-rm="${idx}">×</button>` : ""}
                <div class="bai-tag mono">#${idx + 1}</div>
              </div>`
            )
            .join("");
          multiGrid.querySelectorAll("[data-qcm-rm]").forEach((btn) => {
            btn.addEventListener("click", () => {
              const idx = Number(btn.dataset.qcmRm);
              const rm = multiFiles.splice(idx, 1);
              if (rm[0]) {
                try { URL.revokeObjectURL(rm[0].url); } catch {}
              }
              renderMultiPreview();
              updateButtons();
            });
          });
        }
      };

      const updateButtons = () => {
        if (mode === "shelf") {
          analyzeBtn.disabled = !shelfAiObj || isReading;
          analyzeBtn.textContent = "Quét kỹ cả kệ (1 API)";
          skipAiBtn.style.display = "none";
          return;
        }
        if (mode === "multi") {
          const calls = multiFiles.length ? Math.ceil(multiFiles.length / MULTI_AI_BATCH_SIZE) : 0;
          analyzeBtn.disabled = !multiFiles.length || isReading;
          analyzeBtn.textContent = multiFiles.length
            ? `Đọc ${multiFiles.length} ảnh (${calls} lượt API)`
            : "Đọc nhiều ảnh bằng AI";
          skipAiBtn.style.display = "none";
          return;
        }
        const hasAnyImg = Boolean(frontAiObj || backAiObj);
        analyzeBtn.disabled = !hasAnyImg || isReading;
        skipAiBtn.style.display = frontCoverData ? "" : "none";
        if (frontAiObj && backAiObj) analyzeBtn.textContent = "Đọc kỹ 2 bìa (1 API)";
        else if (frontAiObj) analyzeBtn.textContent = "Đọc kỹ bìa trước";
        else if (backAiObj) analyzeBtn.textContent = "Đọc kỹ bìa sau";
        else analyzeBtn.textContent = "Đọc bằng AI";
      };

      body.querySelector("#qcModeSwitch").addEventListener("click", (e) => {
        if (isReading) return;
        const btn = e.target.closest("button[data-qcm]");
        if (!btn) return;
        mode = btn.dataset.qcm;
        body.querySelectorAll("#qcModeSwitch button").forEach((b) => b.classList.toggle("active", b === btn));
        singlePane.style.display = mode === "single" ? "grid" : "none";
        shelfPane.style.display = mode === "shelf" ? "grid" : "none";
        multiPane.style.display = mode === "multi" ? "grid" : "none";
        setStatus("");
        updateButtons();
      });

      const saveKeyBtn = body.querySelector("#qcQuickSaveKeyBtn");
      if (saveKeyBtn) {
        saveKeyBtn.addEventListener("click", () => {
          const val = (body.querySelector("#qcQuickKeyInput")?.value || "").trim();
          if (!val) {
            SFX.error();
            showToast("Hãy dán API Key vào ô trống trước nhé.");
            return;
          }
          state.geminiApiKey = val;
          state.geminiModel = "";
          saveState();
          SFX.success();
          const noKeyBox = body.querySelector("#qcNoKeyBox");
          if (noKeyBox) noKeyBox.style.display = "none";
          showToast("Đã lưu Gemini API Key!");
        });
      }

      const hasAnyPickedQc = () => Boolean(frontAiObj || backAiObj || shelfAiObj || multiFiles.length);
      if (typeof setModalDirtyGuard === "function") {
        setModalDirtyGuard(() =>
          hasAnyPickedQc() ? "Đóng bảng sẽ bỏ các ảnh vừa nạp ở đây. Tiếp tục?" : ""
        );
      }
      body.querySelector("#qcOpenSettingsBtn").addEventListener("click", () => {
        if (hasAnyPickedQc() && !confirm("Mở Cài đặt sẽ mất các ảnh vừa nạp ở đây. Tiếp tục?")) return;
        openSettingsModal();
      });

      const onPickFront = async (e) => {
        const f = e.target.files?.[0];
        e.target.value = "";
        if (!f) return;
        SFX.shutter();
        frontFile = f;
        setStatus("Đang xử lý ảnh nét cao...", "", true);
        try {
          const [coverUrl, aiObj] = await Promise.all([
            compressImageFile(f, 760, 1140, 0.85),
            prepareImageForAI(f, 1400, 0.88),
          ]);
          frontCoverData = coverUrl;
          frontAiObj = aiObj;
          frontPrev.classList.add("has-img");
          frontPrev.innerHTML = `<img src="${esc(frontCoverData)}" alt="Bìa trước" />`;
          cropFrontBtn.style.display = "";
          setStatus("Đã nạp <strong>bìa trước nét cao</strong> — chụp thêm bìa sau (để lấy đúng giá) hoặc bấm <strong>Đọc kỹ</strong>!", "ok");
          updateButtons();
        } catch {
          SFX.error();
          setStatus("Không đọc được tệp ảnh này, thử chọn lại nhé.", "err");
        }
      };

      const onPickBack = async (e) => {
        const f = e.target.files?.[0];
        e.target.value = "";
        if (!f) return;
        SFX.shutter();
        setStatus("Đang xử lý ảnh bìa sau nét cao...", "", true);
        try {
          const [thumbUrl, aiObj] = await Promise.all([
            compressImageFile(f, 300, 450, 0.68),
            prepareImageForAI(f, 1400, 0.88),
          ]);
          backThumbData = thumbUrl;
          backAiObj = aiObj;
          backPrev.classList.add("has-img");
          backPrev.innerHTML = `<img src="${esc(backThumbData)}" alt="Bìa sau" />`;
          setStatus("Đã nạp <strong>bìa sau nét cao</strong> — bấm <strong>Đọc kỹ 2 bìa</strong> (chỉ tốn 1 lượt API)!", "ok");
          updateButtons();
        } catch {
          SFX.error();
          setStatus("Không đọc được tệp ảnh bìa sau.", "err");
        }
      };

      const onPickShelf = async (e) => {
        const f = e.target.files?.[0];
        e.target.value = "";
        if (!f) return;
        SFX.shutter();
        setStatus("Đang xử lý ảnh tầng kệ siêu nét (2048px)...", "", true);
        try {
          const [thumbUrl, aiObj] = await Promise.all([
            compressImageFile(f, 520, 400, 0.72),
            prepareImageForAI(f, 2048, 0.9),
          ]);
          shelfThumbData = thumbUrl;
          shelfAiObj = aiObj;
          shelfPrev.classList.add("has-img");
          shelfPrev.innerHTML = `<img src="${esc(shelfThumbData)}" alt="Ảnh tầng kệ" />`;
          setStatus("Đã nạp ảnh tầng kệ nét cao — bấm <strong>Quét kỹ cả kệ</strong>!", "ok");
          updateButtons();
        } catch {
          SFX.error();
          setStatus("Không đọc được tệp ảnh kệ.", "err");
        }
      };

      body.querySelector("#qcMultiLibIn").addEventListener("change", (e) => {
        const files = [...(e.target.files || [])];
        e.target.value = "";
        if (!files.length) return;
        files.forEach((f) => multiFiles.push({ file: f, url: URL.createObjectURL(f) }));
        SFX.pop();
        renderMultiPreview();
        updateButtons();
        const calls = Math.ceil(multiFiles.length / MULTI_AI_BATCH_SIZE);
        setStatus(
          `Đã chọn <strong>${multiFiles.length} ảnh</strong> → gộp còn <strong>${calls} lượt gọi API</strong> (tiết kiệm ${Math.min(MULTI_AI_BATCH_SIZE, multiFiles.length)}×)!`,
          "ok"
        );
      });

      multiClearBtn.addEventListener("click", () => {
        if (multiFiles.length && !confirm(`Xoá hết ${multiFiles.length} ảnh đã chọn?`)) return;
        revokeMultiUrls();
        renderMultiPreview();
        updateButtons();
        setStatus("");
      });

      multiStopBtn.addEventListener("click", () => {
        cancelMultiScan = true;
        multiStopBtn.disabled = true;
        multiStopBtn.textContent = "Đang dừng...";
      });

      body.querySelector("#qcFrontCamIn").addEventListener("change", onPickFront);
      body.querySelector("#qcFrontLibIn").addEventListener("change", onPickFront);
      body.querySelector("#qcBackCamIn").addEventListener("change", onPickBack);
      body.querySelector("#qcBackLibIn").addEventListener("change", onPickBack);
      body.querySelector("#qcShelfCamIn").addEventListener("change", onPickShelf);
      body.querySelector("#qcShelfLibIn").addEventListener("change", onPickShelf);

      cropFrontBtn.addEventListener("click", async () => {
        if (!frontFile) return;
        const cropped = await openImageCropper(frontFile, {
          ratio: 2 / 3, maxW: 760, maxH: 1140, quality: 0.85, title: "Cắt ảnh bìa lưu vào Tủ",
        });
        if (cropped) {
          frontCoverData = cropped;
          frontPrev.innerHTML = `<img src="${esc(frontCoverData)}" alt="Bìa trước" />`;
          SFX.pop();
        }
      });

      skipAiBtn.addEventListener("click", () => {
        openQuickCoverConfirmModal(
          {
            seriesTitle: "", volumeNumber: 1, author: "",
            publisher: getSafeDefaultPublisher(),
            category: normalizeBookCategory(state.lastEntry?.category, "Truyện"),
            coverPrice: state.lastEntry?.coverPrice || 35000,
            editionHint: "Bản thường", aliases: "", note: "", aiSuccess: false,
          },
          frontCoverData, frontFile
        );
      });

      analyzeBtn.addEventListener("click", async () => {
        if (isReading) return;
        const key = (state.geminiApiKey || "").trim();
        if (!key) {
          SFX.error();
          setStatus('Chưa có Gemini API Key. Dán Key miễn phí ở trên hoặc vào <strong>Cài đặt API Key</strong>.', "err");
          return;
        }
        isReading = true;
        updateButtons();

        if (mode === "multi") {
          cancelMultiScan = false;
          const total = multiFiles.length;
          const totalBatches = Math.ceil(total / MULTI_AI_BATCH_SIZE);
          const setSeriesCover = Boolean(body.querySelector("#qcMultiSetSeriesCoverChk")?.checked);
          const createMissing = Boolean(body.querySelector("#qcMultiCreateMissingChk")?.checked);
          const existingTitles = getLibraryHintsForAI(150);
          const precTag = getAiPrecisionMode();

          multiClearBtn.style.display = "none";
          multiProgWrap.style.display = "block";
          multiStopBtn.disabled = false;
          multiStopBtn.textContent = "Dừng & Xem kết quả";
          renderMultiPreview();

          const results = [];
          let matchedOk = 0;
          let apiCallsUsed = 0;

          const pushNormalizedResult = (coverData, info, errMsg = "") => {
            const seriesTitle = String(info?.seriesTitle || "").trim();
            const volNum = Number(info?.volumeNumber) > 0 ? Number(info.volumeNumber) : 1;
            const matchedS = findMatchingSeriesByTitle(seriesTitle);
            if (matchedS || seriesTitle) matchedOk++;
            results.push({
              coverData,
              seriesTitle: matchedS ? matchedS.title : seriesTitle,
              matchedSeriesId: matchedS ? matchedS.id : "",
              volumeNumber: volNum,
              publisher: info?.publisher || matchedS?.publisher || "Khác",
              category: normalizeBookCategory(info?.category, matchedS?.category || "Truyện"),
              coverPrice: Math.max(0, Math.round(Number(info?.coverPrice) || 0)),
              ok: Boolean(!errMsg && (matchedS || seriesTitle)),
              errMsg,
            });
          };

          for (let bStart = 0; bStart < total; bStart += MULTI_AI_BATCH_SIZE) {
            if (cancelMultiScan) break;
            const batchIdx = Math.floor(bStart / MULTI_AI_BATCH_SIZE) + 1;
            const slice = multiFiles.slice(bStart, bStart + MULTI_AI_BATCH_SIZE);

            const batchStartPct = (bStart / total) * 100;
            const batchEndPct = (Math.min(total, bStart + slice.length) / total) * 100;
            const batchSub = `Đợt ${batchIdx}/${totalBatches} · Ảnh ${bStart + 1}–${bStart + slice.length}/${total} · Khớp ${matchedOk}`;
            setStatus("");
            startMultiSubProg(batchStartPct, batchStartPct + (batchEndPct - batchStartPct) * 0.22, 1.0, `Đang nén nét cao (${slice.length} ảnh)...`, batchSub);

            const prepared = await Promise.all(
              slice.map(async (fObj) => {
                try {
                  const [coverData, aiObj] = await Promise.all([
                    compressImageFile(fObj.file, 760, 1140, 0.85),
                    prepareImageForAI(fObj.file, 1024, 0.84),
                  ]);
                  return { coverData, aiObj, err: "" };
                } catch {
                  return { coverData: "", aiObj: null, err: "Lỗi đọc tệp ảnh" };
                }
              })
            );

            // Tách ảnh đã có sẵn trong cache (0 API call) và ảnh cần gửi Gemini
            const needAi = [];
            const batchOutputs = new Array(slice.length).fill(null);

            prepared.forEach((p, localIdx) => {
              if (!p.aiObj) {
                batchOutputs[localIdx] = { info: null, err: p.err || "Lỗi ảnh" };
                return;
              }
              const cKey = `multi_${precTag}_${p.aiObj.hash}`;
              if (_aiResultCache.has(cKey)) {
                batchOutputs[localIdx] = { info: _aiResultCache.get(cKey), err: "" };
              } else {
                needAi.push({ localIdx, aiObj: p.aiObj, cKey });
              }
            });

            let stopAll = false;
            if (needAi.length > 0 && !cancelMultiScan) {
              const aiFromPct = batchStartPct + (batchEndPct - batchStartPct) * 0.22;
              const aiToPct = batchStartPct + (batchEndPct - batchStartPct) * 0.94;
              const estBatchSec = precTag === "accurate" ? 6 + needAi.length * 1.4 : 2.5 + needAi.length * 0.4;
              startMultiSubProg(aiFromPct, aiToPct, estBatchSec, `AI đang đọc ${needAi.length} ảnh (Đợt ${batchIdx}/${totalBatches})...`, batchSub);

              let batchRes = null;
              let batchErr = "";

              for (let attempt = 0; attempt < 2; attempt++) {
                try {
                  apiCallsUsed++;
                  batchRes = await callGeminiIdentifyCoversBatch(
                    key,
                    needAi.map((x) => x.aiObj),
                    existingTitles
                  );
                  batchErr = "";
                  break;
                } catch (err) {
                  batchErr = err?.message || "Lỗi đọc ảnh";
                  if (/API Key không hợp lệ/i.test(batchErr)) {
                    stopAll = true;
                    break;
                  }
                  if (attempt === 0 && (err?.isRateLimit || /429|giới hạn/i.test(batchErr))) {
                    stopMultiSubProg();
                    for (let sec = 18; sec > 0 && !cancelMultiScan; sec--) {
                      setMultiProgress(aiFromPct, `Chạm giới hạn 429 — tự đọc tiếp sau ${sec}s...`, batchSub, true);
                      await new Promise((r) => setTimeout(r, 1000));
                    }
                    if (!cancelMultiScan) {
                      startMultiSubProg(aiFromPct, aiToPct, estBatchSec, `AI đang đọc lại đợt ${batchIdx}/${totalBatches}...`, batchSub);
                      continue;
                    }
                  }
                  break;
                }
              }
              stopMultiSubProg();

              if (batchRes && Array.isArray(batchRes.items)) {
                const byIdx = new Map();
                batchRes.items.forEach((it, pos) => {
                  const idxNum = Math.round(Number(it?.index));
                  if (idxNum >= 1 && idxNum <= needAi.length && !byIdx.has(idxNum)) {
                    byIdx.set(idxNum, it);
                  } else if (!byIdx.has(pos + 1)) {
                    byIdx.set(pos + 1, it);
                  }
                });
                needAi.forEach((entry, pos) => {
                  const hit = byIdx.get(pos + 1) || null;
                  if (hit) {
                    setAiResultCache(entry.cKey, hit);
                    batchOutputs[entry.localIdx] = { info: hit, err: "" };
                  } else {
                    batchOutputs[entry.localIdx] = { info: null, err: "AI bỏ sót ảnh này" };
                  }
                });
              } else {
                needAi.forEach((entry) => {
                  batchOutputs[entry.localIdx] = { info: null, err: batchErr || "Lỗi đọc đợt ảnh" };
                });
              }
            }

            prepared.forEach((p, localIdx) => {
              const out = batchOutputs[localIdx] || { info: null, err: "Không có kết quả" };
              pushNormalizedResult(p.coverData, out.info, out.err);
            });

            stopMultiSubProg();
            setMultiProgress(batchEndPct, `Xong đợt ${batchIdx}/${totalBatches}`, `Đã đọc ${results.length}/${total} ảnh · Khớp ${matchedOk}`, true);
            if (stopAll) break;

            // Nghỉ 2.8s giữa các đợt để tôn trọng RPM free-tier & không bị 429
            if (bStart + MULTI_AI_BATCH_SIZE < total && needAi.length > 0 && !cancelMultiScan) {
              setMultiProgress(batchEndPct, `Đợi 3s tránh giới hạn trước đợt ${batchIdx + 1}...`, `Đã dùng ${apiCallsUsed} lượt API · Khớp ${matchedOk}`, true);
              await new Promise((r) => setTimeout(r, 2800));
            }
          }

          stopMultiSubProg();
          setMultiProgress(100, `Hoàn tất ${results.length} ảnh!`, `Đã dùng ${apiCallsUsed} lượt API · Khớp ${matchedOk}`, false);
          await new Promise((r) => setTimeout(r, 180));
          isReading = false;
          if (!results.length) {
            updateButtons();
            setStatus("Chưa đọc được ảnh nào.", "err");
            return;
          }
          SFX.success();
          showToast(`Đọc xong ${results.length} ảnh chỉ với ${apiCallsUsed} lượt gọi API!`);
          openMultiCoverConfirmModal(results, { setSeriesCover, createMissing });
          return;
        }

        if (mode === "shelf") {
          const isAcc = getAiPrecisionMode() === "accurate";
          startQcProgress({
            expectedSec: isAcc ? 20 : 6,
            startPct: 6,
            maxPct: 96,
            stages: isAcc
              ? [
                  { upTo: 22, text: "Đang gửi ảnh kệ lên AI..." },
                  { upTo: 54, text: "Đang quét từng gáy sách..." },
                  { upTo: 82, text: "Đang đếm tập & nhận diện NXB..." },
                  { upTo: 100, text: "Đang đối chiếu tủ sách..." },
                ]
              : [
                  { upTo: 35, text: "Đang gửi ảnh kệ..." },
                  { upTo: 80, text: "Đang quét nhanh các gáy sách..." },
                  { upTo: 100, text: "Đang tổng hợp kết quả..." },
                ],
          });
          try {
            const res = await callGeminiReadShelfBatch(key, shelfAiObj);
            isReading = false;
            if (!res.items.length) {
              SFX.error();
              updateButtons();
              setStatus("Chưa đọc rõ chữ trên gáy sách — thử chụp gần và đủ sáng hơn một chút nhé.", "err");
              return;
            }
            await finishQcProgress(`Đã quét xong ${res.items.length} bộ!`);
            SFX.success();
            openShelfBatchConfirmModal(res.items, res.model, res.elapsedSec);
          } catch (err) {
            isReading = false;
            updateButtons();
            SFX.error();
            setStatus(`Lỗi quét kệ: ${esc(err?.message || "Thử lại sau vài giây.")}`, "err");
          }
          return;
        }

        const imgs = [];
        if (frontAiObj) imgs.push(frontAiObj);
        if (backAiObj) imgs.push(backAiObj);
        if (!imgs.length) return;
        const isAccSingle = getAiPrecisionMode() === "accurate";
        startQcProgress({
          expectedSec: isAccSingle ? 10 : 3,
          startPct: 8,
          maxPct: 96,
          stages: isAccSingle
            ? [
                { upTo: 24, text: "Đang gửi ảnh bìa lên AI..." },
                { upTo: 58, text: "Đang đọc tên bộ, tác giả & số tập..." },
                { upTo: 84, text: "Đang soi NXB & giá bìa..." },
                { upTo: 100, text: "Đang khớp với tủ sách..." },
              ]
            : [
                { upTo: 40, text: "Đang gửi ảnh bìa..." },
                { upTo: 100, text: "Đang đọc nhanh thông tin bìa..." },
              ],
        });
        try {
          const info = await callGeminiReadCovers(key, imgs);
          isReading = false;
          await finishQcProgress("Đã đọc xong bìa!");
          SFX.success();
          openQuickCoverConfirmModal({ ...info, aiSuccess: true }, frontCoverData, frontFile);
        } catch (err) {
          isReading = false;
          updateButtons();
          SFX.error();
          setStatus(`Lỗi đọc ảnh: ${esc(err?.message || "Thử lại sau vài giây.")}`, "err");
        }
      });
    },
    () => {
      cancelMultiScan = true;
      if (typeof cleanupProgTimers === "function") cleanupProgTimers();
      revokeMultiUrls();
    }
  );
}

// Bảng duyệt & gắn hàng loạt kết quả từ chế độ Nhiều ảnh AI
function openMultiCoverConfirmModal(results, opts = {}) {
  const setSeriesCover = opts.setSeriesCover !== false;
  const createMissing = opts.createMissing !== false;
  const last = { ...DEFAULT_STATE.lastEntry, ...(state.lastEntry || {}) };
  const matchedCount = results.filter((r) => r.matchedSeriesId).length;
  const newCount = results.filter((r) => !r.matchedSeriesId && r.seriesTitle).length;

  const seriesOptsHtml = (selectedId) =>
    `<option value="__new__" ${!selectedId ? "selected" : ""}>+ Tạo bộ mới (theo tên bên dưới)</option>` +
    state.series
      .map((s) => `<option value="${s.id}" ${s.id === selectedId ? "selected" : ""}>${esc(s.title)}</option>`)
      .join("");

  const html = `
    <form id="multiCoverConfirmForm" class="form-grid">
      <div class="qc-status-box ok">
        Đọc xong <strong>${results.length} ảnh</strong> · Khớp sẵn <strong>${matchedCount}</strong> ảnh với tủ${newCount ? ` · Đề xuất tạo mới <strong>${newCount}</strong>` : ""}. Kiểm tra nhanh rồi bấm gắn 1 phát:
      </div>

      <div class="qc-batch-list">
        ${results
          .map((r, i) => {
            const shouldCheck = Boolean(r.coverData && (r.matchedSeriesId || (createMissing && r.seriesTitle)));
            const badge = r.matchedSeriesId
              ? `<span class="tag tag-forest">Khớp bộ sẵn</span>`
              : r.seriesTitle
              ? `<span class="tag tag-amber">Bộ mới</span>`
              : `<span class="tag">${esc(r.errMsg ? "Lỗi đọc" : "Chưa rõ")}</span>`;
            return `
              <div class="qc-multi-row">
                <input type="checkbox" name="mpick_${i}" ${shouldCheck ? "checked" : ""} />
                <img class="qc-multi-thumb" src="${esc(r.coverData)}" alt="" />
                <div style="min-width:0; display:flex; flex-direction:column; gap:4px;">
                  <div style="display:flex; gap:5px; align-items:center;">
                    <select name="mser_${i}" data-mser-idx="${i}" style="flex:1; min-width:0; padding:3px 5px; border:1px solid var(--line); border-radius:2px; background:var(--surface-2); font-size:12px;">
                      ${seriesOptsHtml(r.matchedSeriesId)}
                    </select>
                    ${badge}
                  </div>
                  <div style="display:flex; gap:5px; align-items:center;">
                    <input type="text" name="mtitle_${i}" id="mtitle_${i}" value="${esc(r.seriesTitle)}" placeholder="Tên bộ mới..." style="flex:1; min-width:0; padding:3px 5px; border:1px solid var(--line); border-radius:2px; background:var(--surface); font-size:12px; ${r.matchedSeriesId ? "display:none;" : ""}" />
                    <span class="small-muted" style="font-size:11px;">Tập</span>
                    <input type="number" step="0.5" name="mvol_${i}" value="${esc(r.volumeNumber)}" style="width:56px; padding:3px 5px; border:1px solid var(--line); border-radius:2px; font-size:12px;" class="mono" />
                  </div>
                </div>
              </div>`;
          })
          .join("")}
      </div>

      <div class="field">
        <label>Ngày mua (đồng bộ Kỷ niệm)</label>
        <input name="date" id="mcDateIn" type="date" value="${todayISO()}" />
      </div>

      <label class="check-inline">
        <input type="checkbox" id="mcLegacyChk" />
        <span>Mua từ trước (không trừ hạn mức tháng này — vẫn đồng bộ Kỷ niệm theo ngày mua)</span>
      </label>

      <label class="check-inline">
        <input type="checkbox" id="mcSetCoverChk" ${setSeriesCover ? "checked" : ""} />
        <span>Tự đặt làm ảnh bìa đại diện bộ nếu bộ đó chưa có bìa</span>
      </label>

      <div class="modal-actions" style="justify-content:space-between;">
        <button type="button" class="btn btn-sm" id="mcBackMultiBtn">Chọn thêm ảnh</button>
        <button type="submit" class="btn btn-sm btn-primary">Gắn tất cả vào Tủ</button>
      </div>
    </form>`;

  openModal(`Kết quả đọc ${results.length} ảnh bìa`, html, (body) => {
    body.querySelectorAll("[data-mser-idx]").forEach((sel) => {
      sel.addEventListener("change", () => {
        const idx = sel.dataset.mserIdx;
        const inp = body.querySelector(`#mtitle_${idx}`);
        if (inp) inp.style.display = sel.value === "__new__" ? "" : "none";
      });
    });

    if (typeof setModalDirtyGuard === "function") {
      setModalDirtyGuard(() => "Đóng bảng sẽ mất kết quả AI vừa đọc. Tiếp tục?");
    }
    body.querySelector("#mcBackMultiBtn").addEventListener("click", () => {
      if (!confirm("Chọn thêm ảnh sẽ bỏ kết quả AI vừa đọc hiện tại. Tiếp tục?")) return;
      openQuickCoverModal("multi");
    });

    const mcDateEl = body.querySelector("#mcDateIn");
    let mcDateTouched = false;
    if (mcDateEl) mcDateEl.addEventListener("change", () => { mcDateTouched = true; });

    body.querySelector("#multiCoverConfirmForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const doSetCover = Boolean(body.querySelector("#mcSetCoverChk")?.checked);
      const mcChosenDate = String(fd.get("date") || "").trim() || todayISO();
      const mcIsLegacy = Boolean(body.querySelector("#mcLegacyChk")?.checked);
      const mcDateCustom = Boolean(mcDateTouched || mcChosenDate !== todayISO() || !mcIsLegacy);

      const picked = [];
      for (let i = 0; i < results.length; i++) {
        if (!fd.get(`mpick_${i}`)) continue;
        const r = results[i];
        if (!r.coverData) continue;
        const serId = String(fd.get(`mser_${i}`) || "__new__");
        const title = String(fd.get(`mtitle_${i}`) || r.seriesTitle || "").trim();
        const volNum = Number(fd.get(`mvol_${i}`)) || 1;
        if (serId === "__new__" && !title) continue;
        picked.push({ r, serId, title, volNum });
      }

      if (!picked.length) {
        SFX.error();
        showToast("Chọn ít nhất 1 ảnh hợp lệ để gắn vào Tủ nhé.");
        return;
      }

      pushUndo(`gắn ${picked.length} ảnh bìa bằng AI`);
      let attached = 0;
      let createdSeries = 0;
      let createdVols = 0;

      picked.forEach(({ r, serId, title, volNum }) => {
        let s = serId !== "__new__" ? state.series.find((x) => x.id === serId) : findMatchingSeriesByTitle(title);
        if (!s) {
          s = {
            id: uid(),
            title,
            author: "",
            publisher: registerCustomPublisher(r.publisher || last.publisher || "Khác"),
            distributor: "",
            category: normalizeBookCategory(r.category, "Truyện"),
            status: "Đang theo",
            aliases: "",
            note: "",
            cover: r.coverData,
            createdAt: mcChosenDate,
            sections: [],
          };
          state.series.unshift(s);
          createdSeries++;
        } else if (doSetCover && !s.cover) {
          s.cover = r.coverData;
        }

        s.sections = s.sections || [];
        // Tìm tập trùng số trong bất kỳ mục nào của bộ này trước
        let foundVol = null;
        for (const sec of s.sections) {
          const hit = (sec.volumes || []).find((v) => Number(v.number) === volNum);
          if (hit) {
            foundVol = hit;
            break;
          }
        }

        if (foundVol) {
          foundVol.image = r.coverData;
        } else {
          let sec = s.sections[0];
          if (!sec) {
            sec = { id: uid(), name: "Bản thường", image: "", note: "", volumes: [] };
            s.sections.push(sec);
          }
          const cp = r.coverPrice > 0 ? r.coverPrice : last.coverPrice || 35000;
          const pp = Math.round(cp * (1 - (Number(last.discount) || 0) / 100));
          sec.volumes = sec.volumes || [];
          sec.volumes.push({
            id: uid(),
            number: volNum,
            title: "",
            coverPrice: cp,
            paidPrice: pp,
            date: mcChosenDate,
            dateCustom: mcDateCustom,
            isLegacy: mcIsLegacy,
            image: r.coverData,
            note: "",
            groupId: "",
            groupLabel: "",
          });
          createdVols++;
        }
        attached++;
      });

      saveState();
      renderBooks();
      renderNews();
      renderSpending();
      closeModal();
      SFX.success();
      spawnCelebration(undefined, undefined, 22);
      notifyNoriEvent("added");
      showToast(
        `Đã gắn ${attached} ảnh bìa` +
          (createdSeries ? ` (tạo ${createdSeries} bộ mới)` : "") +
          (createdVols ? ` (+${createdVols} tập mới)` : "") +
          "!",
        { undoable: true }
      );
    });
  });
}

// Xác nhận & nhập hàng loạt các bộ AI đọc được từ 1 tấm ảnh chụp cả tầng kệ
function openShelfBatchConfirmModal(rawItems, modelName = "", elapsedSec = "") {
  const last = { ...DEFAULT_STATE.lastEntry, ...(state.lastEntry || {}) };
  const validPubs = getAllPublishers();
  const items = rawItems.map((it, idx) => {
    const title = String(it.seriesTitle || it.title || "").trim();
    const fromV = Math.max(1, Math.round(Number(it.fromVol) || 1));
    const toV = Math.max(fromV, Math.round(Number(it.toVol) || fromV));
    const pub = findCanonicalPublisher(it.publisher || getSafeDefaultPublisher());
    if (pub && !validPubs.some((p) => normVN(p) === normVN(pub))) validPubs.splice(validPubs.length - 1, 0, pub);
    const cat = normalizeBookCategory(it.category, "Truyện");
    const cp = Math.max(0, Math.round(Number(it.coverPrice) || 0)) || last.coverPrice || 35000;
    const existing = findMatchingSeriesByTitle(title);
    return { idx, title, fromV, toV, pub, cat, cp, existing };
  }).filter((x) => x.title);

  const html = `
    <form id="shelfBatchForm" class="form-grid">
      <div class="qc-status-box ok">
        Quét xong <strong>${items.length} bộ</strong> trong <strong>${esc(elapsedSec || "?")}s</strong>${modelName ? ` (${esc(modelName)})` : ""}! Chỉnh nhanh số tập nếu cần rồi bấm nhập 1 phát:
      </div>

      <div class="qc-batch-list">
        ${items
          .map(
            (it, i) => `
            <div class="qc-batch-row">
              <input type="checkbox" name="pick_${i}" checked />
              <div style="min-width:0;">
                <input type="text" name="title_${i}" value="${esc(it.title)}" style="width:100%; padding:4px 6px; border:1px solid var(--line); border-radius:2px; background:var(--surface-2); font-size:13px; font-weight:600;" />
                <div style="display:flex; gap:5px; margin-top:4px; align-items:center; flex-wrap:wrap;">
                  <select name="pub_${i}" style="padding:2px 4px; border:1px solid var(--line); border-radius:2px; background:var(--surface); font-size:11.5px;">
                    ${validPubs.map((p) => `<option value="${p}" ${it.pub === p ? "selected" : ""}>${p}</option>`).join("")}
                  </select>
                  <span class="small-muted">Tập</span>
                  <input type="number" name="from_${i}" min="1" value="${it.fromV}" style="width:48px; padding:2px 4px; border:1px solid var(--line); border-radius:2px; font-size:12px;" />
                  <span class="small-muted">–</span>
                  <input type="number" name="to_${i}" min="1" value="${it.toV}" style="width:52px; padding:2px 4px; border:1px solid var(--line); border-radius:2px; font-size:12px;" />
                  ${it.existing ? `<span class="tag tag-forest">Đã có trong tủ</span>` : ""}
                </div>
              </div>
              <input type="number" name="price_${i}" min="0" value="${it.cp}" title="Giá bìa/tập" style="width:74px; padding:4px 5px; border:1px solid var(--line); border-radius:2px; font-size:12px; text-align:right;" class="mono" />
            </div>`
          )
          .join("")}
      </div>

      <div class="form-row-2">
        <div class="field">
          <label>Chiết khấu chung (%)</label>
          <input name="discount" type="number" min="0" max="100" value="${last.discount ?? 15}" />
        </div>
        <div class="field">
          <label>Mục mặc định</label>
          <input name="secName" value="Bản thường" />
        </div>
      </div>

      <div class="field">
        <label>Ngày mua (đồng bộ Kỷ niệm)</label>
        <input name="date" id="sbDateIn" type="date" value="${todayISO()}" />
      </div>

      <label class="check-inline">
        <input type="checkbox" id="shelfBatchLegacyChk" checked />
        <span>Mua từ trước (không trừ hạn mức tháng này — vẫn đồng bộ Kỷ niệm nếu đổi ngày)</span>
      </label>

      <div class="modal-actions" style="justify-content:space-between;">
        <button type="button" class="btn btn-sm" id="sbRetakeBtn">Chụp kệ khác</button>
        <button type="submit" class="btn btn-sm btn-primary">Nhập tất cả đã chọn</button>
      </div>
    </form>`;

  openModal(`Kết quả quét kệ (${items.length} bộ)`, html, (body) => {
    if (typeof setModalDirtyGuard === "function") {
      setModalDirtyGuard(() => "Đóng bảng sẽ mất kết quả quét kệ AI vừa đọc. Tiếp tục?");
    }
    body.querySelector("#sbRetakeBtn").addEventListener("click", () => {
      if (!confirm("Chụp kệ khác sẽ bỏ kết quả AI vừa quét. Tiếp tục?")) return;
      openQuickCoverModal("shelf");
    });
    const sbDateEl = body.querySelector("#sbDateIn");
    let sbDateTouched = false;
    if (sbDateEl) sbDateEl.addEventListener("change", () => { sbDateTouched = true; });

    body.querySelector("#shelfBatchForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const disc = Math.min(100, Math.max(0, Number(fd.get("discount")) || 0));
      const secName = (fd.get("secName") || "Bản thường").trim();
      const isLegacy = Boolean(body.querySelector("#shelfBatchLegacyChk")?.checked);
      const sbChosenDate = String(fd.get("date") || "").trim() || todayISO();
      const sbDateCustom = Boolean(sbDateTouched || sbChosenDate !== todayISO() || !isLegacy);

      const picked = [];
      for (let i = 0; i < items.length; i++) {
        if (!fd.get(`pick_${i}`)) continue;
        const title = String(fd.get(`title_${i}`) || "").trim();
        if (!title) continue;
        const from = Math.max(1, Math.round(Number(fd.get(`from_${i}`)) || 1));
        const to = Math.max(from, Math.min(from + 150, Math.round(Number(fd.get(`to_${i}`)) || from)));
        const pub = registerCustomPublisher(String(fd.get(`pub_${i}`) || "Khác"));
        const cp = Math.max(0, Math.round(Number(fd.get(`price_${i}`)) || 0));
        picked.push({ title, from, to, pub, cat: items[i].cat, cp });
      }
      if (!picked.length) {
        SFX.error();
        showToast("Chọn ít nhất 1 bộ để nhập nhé.");
        return;
      }
      pushUndo(`quét kệ nhập ${picked.length} bộ`);
      let totalVolsAdded = 0;
      picked.forEach((it) => {
        let s = findMatchingSeriesByTitle(it.title);
        if (!s) {
          s = {
            id: uid(),
            title: it.title,
            author: "",
            publisher: it.pub,
            distributor: "",
            category: it.cat,
            status: "Đang theo",
            aliases: "",
            note: "",
            cover: "",
            createdAt: sbChosenDate,
            sections: [],
          };
          state.series.unshift(s);
        }
        s.sections = s.sections || [];
        let sec = s.sections.find((x) => normVN(x.name) === normVN(secName));
        if (!sec) {
          sec = { id: uid(), name: secName, image: "", note: "", volumes: [] };
          s.sections.push(sec);
        }
        totalVolsAdded += addBatchVolumesToSection(sec, {
          from: it.from,
          to: it.to,
          priceMode: "unit",
          coverInput: it.cp,
          paidInput: 0,
          discount: disc,
          date: sbChosenDate,
          dateCustom: sbDateCustom,
          isLegacy,
          image: "",
          note: "",
        });
      });

      saveState();
      renderBooks();
      renderNews();
      renderSpending();
      closeModal();
      SFX.success();
      spawnCelebration(undefined, undefined, 22);
      notifyNoriEvent("added");
      showToast(`Đã nhập ${picked.length} bộ (${totalVolsAdded} tập) từ ảnh kệ!`, { undoable: true });
    });
  });
}

function openQuickCoverConfirmModal(info, initialCoverData = "", initialCoverFile = null) {
  const last = { ...DEFAULT_STATE.lastEntry, ...(state.lastEntry || {}) };
  const cleanTitle = String(info.seriesTitle || "").trim();
  const matchedExisting = cleanTitle ? findMatchingSeriesByTitle(cleanTitle) : null;

  let currentCoverData = initialCoverData || "";
  let currentFile = initialCoverFile || null;

  const defPub = findCanonicalPublisher(info.publisher || getSafeDefaultPublisher());
  const defDist = findCanonicalDistributor(info.distributor || matchedExisting?.distributor || "");
  const defCat = normalizeBookCategory(info.category, matchedExisting?.category || last.category);
  const defSec = (info.editionHint || "").trim() || last.sectionName || "Bản thường";
  const parsedPrice = Math.max(0, Math.round(Number(info.coverPrice) || 0));
  const defCoverPrice = parsedPrice > 0 ? parsedPrice : last.coverPrice || 35000;
  const defCk = last.discount ?? 15;
  const defPaid = Math.round(defCoverPrice * (1 - defCk / 100));
  const defVol = Number(info.volumeNumber) > 0 ? Number(info.volumeNumber) : 1;

  const bannerHtml = info.aiSuccess
    ? `<div class="qc-status-box ok">
         Đọc xong trong <strong>${esc(info._elapsedSec || "?")}s</strong>${info._cached ? " (từ cache · 0 API)" : info._model ? ` · <code>${esc(info._model)}</code>` : ""}${parsedPrice > 0 ? ` · Bắt được giá <strong>${fmtMoney(parsedPrice)}</strong>` : " · Kiểm tra lại giá bìa bên dưới nhé"}!
       </div>`
    : "";

  const existingMatchHtml = matchedExisting
    ? `<div class="quick-box" style="border-color:var(--forest); background:var(--forest-soft);">
         <div style="font-size:12.5px; font-weight:600; color:var(--forest);">
           Trùng với bộ đang có: "${esc(matchedExisting.title)}"
         </div>
         <div class="field" style="margin-top:7px;">
           <label>Thêm vào mục:</label>
           <select id="qcExistingSecSel">
             ${(matchedExisting.sections || [])
               .map((sec) => `<option value="${sec.id}">${esc(sec.name)} (${(sec.volumes || []).length} tập)</option>`)
               .join("")}
             <option value="__new__">+ Tạo mục mới ("${esc(defSec)}")</option>
           </select>
         </div>
       </div>`
    : "";

  const html = `
    <form id="qcConfirmForm" class="form-grid">
      ${bannerHtml}
      ${existingMatchHtml}

      <div style="display:flex; gap:12px; align-items:flex-start;">
        <div class="cover-preview" id="qcConfCoverBox" style="width:72px; height:108px;">
          ${currentCoverData ? `<img src="${esc(currentCoverData)}" alt="" />` : "Chưa có"}
        </div>
        <div style="flex:1; min-width:0; display:flex; flex-direction:column; gap:7px;">
          <div class="field">
            <label>Tên bộ truyện / sách *</label>
            <input name="seriesTitle" required value="${esc(cleanTitle)}" placeholder="Nhập tên bộ..." />
          </div>
          <div class="field">
            <label>Tác giả</label>
            <input name="author" value="${esc(info.author || "")}" placeholder="Tác giả..." />
          </div>
        </div>
      </div>

      <div style="display:flex; flex-wrap:wrap; gap:6px;">
        ${currentFile ? `<button type="button" class="btn btn-sm" id="qcConfCropBtn">Cắt lại bìa</button>` : ""}
        <label class="btn btn-sm" style="margin:0;">
          Đổi ảnh khác
          <input type="file" id="qcConfFileIn" accept="image/*" style="display:none;" />
        </label>
        <button type="button" class="btn btn-sm btn-danger" id="qcConfClearBtn" style="${currentCoverData ? "" : "display:none;"}">Bỏ ảnh</button>
        <button type="button" class="btn btn-sm" id="qcConfUndoImgBtn" style="display:none;">Hoàn tác ảnh</button>
      </div>

      <div class="form-row-2">
        <div class="field">
          <label>Từ tập</label>
          <input name="volFrom" type="number" step="0.5" value="${esc(defVol)}" />
        </div>
        <div class="field">
          <label>Đến tập (nhập nhiều tập luôn)</label>
          <input name="volTo" type="number" min="1" placeholder="1 tập thì để trống" />
        </div>
      </div>

      <div class="form-row-2">
        <div class="field">
          <label>Nhà xuất bản</label>
          ${renderPublisherSelectFieldHtml({ name: "publisher", id: "qcConfPubSel", selected: defPub })}
        </div>
        <div class="field">
          <label>Nhà phát hành (tuỳ chọn)</label>
          ${renderDistributorSelectFieldHtml({ name: "distributor", id: "qcConfDistSel", selected: defDist })}
        </div>
      </div>

      <div class="form-row-2">
        <div class="field">
          <label>Mục (Bản thường / ĐB...)</label>
          <input name="secName" value="${esc(defSec)}" />
        </div>
        <div class="field">
          <label>Danh mục / Ngăn kệ</label>
          ${renderBookCategorySelectFieldHtml({ name: "category", id: "qcConfCatSel", selected: defCat })}
        </div>
      </div>

      <div class="field">
        <label>Ngày mua</label>
        <input name="date" type="date" value="${todayISO()}" />
      </div>

      <div class="field">
        <div class="form-row-2">
          <div>
            <label>Giá bìa / tập (VNĐ)</label>
            <input name="coverPrice" id="qcConfCoverPrice" type="number" min="0" value="${defCoverPrice}" />
          </div>
          <div>
            <label>Thực chi / tập (VNĐ)</label>
            <input name="paidPrice" id="qcConfPaidPrice" type="number" min="0" value="${defPaid}" />
          </div>
        </div>
        <div class="ck-row" id="qcConfCkRow">
          ${CK_PRESETS.map((pct) => `<button type="button" class="ck-btn mono" data-qcck="${pct}">-${pct}%</button>`).join("")}
        </div>
      </div>

      <div class="field">
        <label>Ghi chú</label>
        <input name="note" value="${esc(info.note || "")}" placeholder="Quà kèm, obi, bản in..." />
      </div>

      <label class="check-inline">
        <input type="checkbox" id="qcConfLegacyChk" />
        <span>Mua từ trước (không tính vào hạn mức tháng này)</span>
      </label>

      <div class="modal-actions" style="justify-content:space-between; flex-wrap:wrap;">
        <button type="button" class="btn btn-sm" id="qcSaveAndNextBtn">Lưu & Chụp tiếp</button>
        <div style="display:flex; gap:6px;">
          <button type="button" class="btn btn-sm" id="qcRetakeBtn">Chụp lại</button>
          <button type="submit" class="btn btn-sm btn-primary">${
            matchedExisting ? "+ Thêm vào bộ này" : "Lưu vào Tủ"
          }</button>
        </div>
      </div>
    </form>`;

  openModal("Xác nhận thông tin từ bìa", html, (body) => {
    const form = body.querySelector("#qcConfirmForm");
    wirePublisherSelectField(form);
    wireDistributorSelectField(form);
    wireBookCategorySelectField(form);
    const coverBox = body.querySelector("#qcConfCoverBox");
    const clearBtn = body.querySelector("#qcConfClearBtn");
    const cpIn = body.querySelector("#qcConfCoverPrice");
    const ppIn = body.querySelector("#qcConfPaidPrice");
    const ckRow = body.querySelector("#qcConfCkRow");

    const syncCk = () => {
      const cp = Math.max(0, Number(cpIn.value) || 0);
      const pp = Math.max(0, Number(ppIn.value) || 0);
      ckRow.querySelectorAll(".ck-btn").forEach((b) => {
        const p = Number(b.dataset.qcck);
        b.classList.toggle("active", cp > 0 && pp === Math.round(cp * (1 - p / 100)));
      });
    };
    ckRow.querySelectorAll(".ck-btn").forEach((b) => {
      b.addEventListener("click", () => {
        const p = Number(b.dataset.qcck);
        const cp = Math.max(0, Number(cpIn.value) || 0);
        ppIn.value = Math.round(cp * (1 - p / 100));
        syncCk();
      });
    });
    cpIn.addEventListener("input", syncCk);
    ppIn.addEventListener("input", syncCk);
    syncCk();

    const cropBtn = body.querySelector("#qcConfCropBtn");
    if (cropBtn && currentFile) {
      cropBtn.addEventListener("click", async () => {
        const cropped = await openImageCropper(currentFile, {
          ratio: 2 / 3, maxW: 760, maxH: 1140, quality: 0.85, title: "Cắt ảnh bìa",
        });
        if (cropped) {
          currentCoverData = cropped;
          coverBox.innerHTML = `<img src="${esc(cropped)}" alt="" />`;
          clearBtn.style.display = "";
          SFX.pop();
        }
      });
    }

    if (typeof setModalDirtyGuard === "function") {
      setModalDirtyGuard(() =>
        info.aiSuccess
          ? "Đóng bảng sẽ mất kết quả AI vừa đọc. Tiếp tục?"
          : (typeof modalDirty !== "undefined" && modalDirty ? "Bạn đang nhập dở — đóng bảng sẽ mất thông tin chưa lưu. Tiếp tục?" : "")
      );
    }

    const qcConfUndoImgBtn = body.querySelector("#qcConfUndoImgBtn");
    let clearedQcCoverBackup = "";

    clearBtn.addEventListener("click", () => {
      if (currentCoverData) clearedQcCoverBackup = currentCoverData;
      currentCoverData = "";
      coverBox.innerHTML = "Chưa có";
      clearBtn.style.display = "none";
      if (qcConfUndoImgBtn && clearedQcCoverBackup) qcConfUndoImgBtn.style.display = "";
      showToast("Đã bỏ ảnh bìa — bấm 'Hoàn tác ảnh' nếu lỡ tay.");
    });

    if (qcConfUndoImgBtn) {
      qcConfUndoImgBtn.addEventListener("click", () => {
        if (!clearedQcCoverBackup) return;
        currentCoverData = clearedQcCoverBackup;
        clearedQcCoverBackup = "";
        coverBox.innerHTML = `<img src="${esc(currentCoverData)}" alt="" />`;
        clearBtn.style.display = "";
        qcConfUndoImgBtn.style.display = "none";
        SFX.pop();
        showToast("Đã khôi phục ảnh bìa.");
      });
    }

    body.querySelector("#qcConfFileIn").addEventListener("change", async (e) => {
      const f = e.target.files?.[0];
      e.target.value = "";
      if (!f) return;
      currentFile = f;
      const cropped = await openImageCropper(f, {
        ratio: 2 / 3, maxW: 760, maxH: 1140, quality: 0.85, title: "Cắt ảnh bìa",
      });
      if (cropped) {
        currentCoverData = cropped;
        coverBox.innerHTML = `<img src="${esc(cropped)}" alt="" />`;
        clearBtn.style.display = "";
        if (qcConfUndoImgBtn) qcConfUndoImgBtn.style.display = "none";
        SFX.pop();
      }
    });

    body.querySelector("#qcRetakeBtn").addEventListener("click", () => {
      if ((info.aiSuccess || currentCoverData) && !confirm("Chụp lại sẽ bỏ kết quả hiện tại. Tiếp tục?")) return;
      openQuickCoverModal("single");
    });

    const commitSave = (snapNext) => {
      if (!form.reportValidity()) return;
      const fd = new FormData(form);
      const title = fd.get("seriesTitle").trim();
      if (!title) return;
      const author = (fd.get("author") || "").trim();
      const publisher = resolvePublisherSelectValue(body.querySelector("#qcConfPubSel"), "Khác");
      const distributor = resolveDistributorSelectValue(body.querySelector("#qcConfDistSel"));
      const category = resolveBookCategorySelectValue(body.querySelector("#qcConfCatSel"));
      const secName = (fd.get("secName") || "Bản thường").trim();
      const volFrom = Number(fd.get("volFrom")) || 1;
      const rawTo = String(fd.get("volTo") || "").trim();
      const volTo = rawTo && Number(rawTo) > volFrom ? Math.min(volFrom + 150, Math.round(Number(rawTo))) : volFrom;
      const coverPrice = Math.max(0, Number(fd.get("coverPrice")) || 0);
      const paidPrice = Math.max(0, Number(fd.get("paidPrice")) || 0);
      const note = (fd.get("note") || "").trim();
      const isLegacy = Boolean(body.querySelector("#qcConfLegacyChk")?.checked);
      const chosenDate = String(fd.get("date") || "").trim() || todayISO();
      const dateCustomVal = Boolean(chosenDate !== todayISO() || !isLegacy);
      const disc = coverPrice > 0 ? Math.max(0, Math.min(100, Math.round((1 - paidPrice / coverPrice) * 100))) : 0;

      const volCount = volTo > volFrom ? volTo - Math.round(volFrom) + 1 : 1;
      pushUndo(`tạo nhanh "${title}" (${volCount} tập)`);

      let targetSeries = matchedExisting;
      if (!targetSeries) {
        targetSeries = {
          id: uid(),
          title,
          author,
          publisher,
          distributor,
          category,
          status: "Đang theo",
          aliases: "",
          note: "",
          cover: currentCoverData,
          createdAt: chosenDate,
          sections: [],
        };
        state.series.unshift(targetSeries);
      } else {
        if (author && !targetSeries.author) targetSeries.author = author;
        if (distributor && !targetSeries.distributor) targetSeries.distributor = distributor;
        if (currentCoverData && !targetSeries.cover) targetSeries.cover = currentCoverData;
      }

      const existingSecSel = body.querySelector("#qcExistingSecSel");
      const pickedSecId = existingSecSel ? existingSecSel.value : "__new__";
      targetSeries.sections = targetSeries.sections || [];
      let sec =
        pickedSecId !== "__new__"
          ? targetSeries.sections.find((x) => x.id === pickedSecId)
          : targetSeries.sections.find((x) => normVN(x.name) === normVN(secName));
      if (!sec) {
        sec = { id: uid(), name: secName, image: "", note: "", volumes: [] };
        targetSeries.sections.push(sec);
      }
      sec.volumes = sec.volumes || [];

      if (volTo > volFrom) {
        const added = addBatchVolumesToSection(sec, {
          from: Math.round(volFrom),
          to: volTo,
          priceMode: "unit",
          coverInput: coverPrice,
          paidInput: 0,
          discount: disc,
          date: chosenDate,
          dateCustom: dateCustomVal,
          isLegacy,
          image: "",
          note,
        });
        // Gắn ảnh bìa chụp cho tập đầu tiên trong loạt
        const firstAdded = sec.volumes[sec.volumes.length - added];
        if (firstAdded && currentCoverData) firstAdded.image = currentCoverData;
      } else {
        sec.volumes.push({
          id: uid(),
          number: volFrom,
          coverPrice,
          paidPrice,
          date: chosenDate,
          dateCustom: dateCustomVal,
          isLegacy,
          image: currentCoverData,
          note,
          groupId: "",
          groupLabel: "",
        });
      }

      state.lastEntry = {
        publisher,
        category,
        sectionName: secName,
        coverPrice,
        discount: coverPrice > 0 ? disc : last.discount,
      };

      saveState();
      renderBooks();
      renderNews();
      renderSpending();
      SFX.success();
      spawnCelebration(undefined, undefined, 16);

      if (snapNext) {
        showToast(`Đã lưu "${title}" (${volCount} tập) — chụp tiếp!`, { undoable: true });
        openQuickCoverModal("single");
      } else {
        openSeriesDetail(targetSeries.id);
        notifyNoriEvent("added");
        showToast(`Đã lưu "${title}" (${volCount} tập).`, { undoable: true });
      }
    };

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      commitSave(false);
    });

    body.querySelector("#qcSaveAndNextBtn").addEventListener("click", () => commitSave(true));
  });
}

/* ===== merch.js ===== */

// ============================
// TAB 2: QUÀ & ĐỒ (Truyện tranh/Sách có quà -> Thống kê số lượng quà -> Tên, ảnh, giá...)
// ============================
const MERCH_STATUSES = ["Đã có", "Đang săn"];

let cabinetAnimId = null;
let cabinetIsOpen = false;
let cabinetHoverTime = 0;
let cabinetRotY = 0.28;
let cabinetRotX = -0.14;
let cabinetVelY = 0;
let cabinetVelX = 0;
let cabinetDragging = false;
let cabinetActiveStage = null;
let cabinetActiveSpecs = [];

function isCabinetViewActive() {
  if (document.hidden) return false;
  if (typeof modalBackdrop !== "undefined" && modalBackdrop && modalBackdrop.classList.contains("open")) return false;
  const merchView = document.getElementById("view-merch");
  return Boolean(merchView && merchView.classList.contains("active"));
}

function stopCabinetOrbit() {
  if (cabinetAnimId !== null) {
    cancelAnimationFrame(cabinetAnimId);
    cabinetAnimId = null;
  }
}

let cabinetStageW = 320;
let cabinetStageH = 376;
let cabinetNeedsLayout = true;
let cabinetSelectedEl = null;
let cabinetLastSelKey = "";
let cabinetCurrentSelectedSpec = null;

function updateCabinetSelectedLine(bestSp) {
  const lineEl = cabinetSelectedEl || document.getElementById("cabinetSelectedLine");
  if (!lineEl || !lineEl.isConnected) return;
  cabinetSelectedEl = lineEl;
  if (!cabinetIsOpen || !bestSp) {
    lineEl.classList.add("is-hidden");
    lineEl.classList.remove("is-clickable");
    lineEl.innerHTML = "";
    lineEl.dataset.cabItem = "";
    cabinetLastSelKey = cabinetIsOpen ? "" : "__closed__";
    return;
  }
  const key = `${bestSp.cabKey || ""}|1`;
  if (cabinetLastSelKey === key) return;
  cabinetLastSelKey = key;
  lineEl.classList.remove("is-hidden");
  lineEl.classList.add("is-clickable");
  lineEl.dataset.cabItem = bestSp.cabKey || "";
  lineEl.innerHTML = `Đang chọn: <span class="cab-sel-name">${esc(bestSp.itemName || "")}</span>${
    bestSp.groupTitle ? ` — <span>${esc(bestSp.groupTitle)}</span>` : ""
  }`;
}

function layoutCabinetItems(stageEl, specs) {
  const sw = cabinetStageW || 320;
  const sh = cabinetStageH || 376;
  const cx = sw * 0.5;
  const cy = sh * 0.47;
  const isWide = sw >= 540;
  const radiusY = isWide
    ? Math.max(122, Math.min(sh * 0.35, 162))
    : Math.max(78, Math.min(sw * 0.34, sh * 0.32, 124));
  const radiusX = isWide
    ? Math.max(radiusY * 1.15, Math.min(sw * 0.34, 275))
    : radiusY;
  const radiusZ = isWide ? Math.min(185, radiusX * 0.72) : radiusY;
  const perspDist = isWide ? 680 : 460;
  const cosY = Math.cos(cabinetRotY);
  const sinY = Math.sin(cabinetRotY);
  const cosX = Math.cos(cabinetRotX);
  const sinX = Math.sin(cabinetRotX);

  let bestIdx = -1;
  let bestZ = -Infinity;

  for (let i = 0; i < specs.length; i++) {
    const sp = specs[i];
    const x1 = sp.ux * cosY + sp.uz * sinY;
    const z1 = -sp.ux * sinY + sp.uz * cosY;
    const y2 = sp.uy * cosX - z1 * sinX;
    const z2 = sp.uy * sinX + z1 * cosX;

    if (z2 > bestZ) {
      bestZ = z2;
      bestIdx = i;
    }

    const depth = (z2 + 1) * 0.5;
    const persp = perspDist / (perspDist - z2 * radiusZ);
    const px = cx + x1 * radiusX * persp;
    const py = cy + y2 * radiusY * persp;
    const scale = isWide ? 0.68 + depth * 0.54 : 0.62 + depth * 0.46;
    const alpha = (0.42 + depth * 0.58).toFixed(2);
    const zIdx = 10 + Math.round(depth * 90);

    sp.el.style.transform = `translate3d(${(px - 37).toFixed(1)}px, ${(py - 37).toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
    if (sp._lastZ !== zIdx) {
      sp._lastZ = zIdx;
      sp.el.style.zIndex = String(zIdx);
    }
    if (sp._lastA !== alpha) {
      sp._lastA = alpha;
      sp.el.style.opacity = alpha;
    }
    const isFront = depth > 0.76;
    if (sp._lastFront !== isFront) {
      sp._lastFront = isFront;
      sp.el.classList.toggle("is-front", isFront);
    }
  }

  for (let i = 0; i < specs.length; i++) {
    const isSel = i === bestIdx;
    if (specs[i]._lastSel !== isSel) {
      specs[i]._lastSel = isSel;
      specs[i].el.classList.toggle("is-selected", isSel);
    }
  }
  cabinetCurrentSelectedSpec = bestIdx >= 0 ? specs[bestIdx] : null;
  updateCabinetSelectedLine(cabinetCurrentSelectedSpec);
}

// Mèo Nori quản gia đi trên thanh gỗ đáy tủ kính
// - Mở tủ: chạy ra giữa, quay lưng vẫy đuôi đẩy 2 cánh cửa mở rồi quay về chỗ ngồi
// - Đóng tủ: chạy sang mép phải nắm lấy cánh cửa kính, rồi dùng 1 tay kéo lê dần về giữa (cánh cửa bám khít đúng tay mèo theo công thức arccos!)
const cabCat = {
  canvas: null,
  ctx: null,
  hitEl: null,
  frameEl: null,
  doorL: null,
  doorR: null,
  w: 0,
  h: 50,
  dpr: 1,
  x: 0,
  dir: -1,
  phase: "sit", // "sit" | "toCenter" | "openAct" | "toRightEdge" | "grabPause" | "pullClose" | "closeRest" | "return"
  timer: 0,
  gait: 0,
  clock: 0,
  blinkT: 2.4,
  blinkDur: 0,
  mood: "normal", // "normal" | "happy" | "curious" | "sparkle" | "sleepy" | "proud"
  moodTimer: 5.5,
  lookDir: 0,
  onActionCb: null,
  acted: false,
  isPetting: false,
  bellyTimer: 0,
  fxCD: 0,
  dustCD: 0,
  sweatCD: 0,
  dizzyTimer: 0,
  spinAccum: 0,
  watchDir: 0,
  watchY: 0,
  watchMix: 0,
  ptrActive: false,
  ptrNormX: 0,
  ptrNormY: 0,
  evalNod: 0,
  evalCD: 0,
  lastEvalKey: "",
  wipeCD: 8.0,
  wipeTargetX: 0,
  wipeSide: 1,
  wipeYOff: 0,
  wipeDuration: 1.95,
  wipeSqueakCount: 0,
  pounceCD: 2.6,
  pounceTargetX: 0,
  pounceMoteSide: -1,
  pounceBackView: false,
  pounceRunTime: 0,
  knockLookDir: 0,
  particles: [],
  _lastHitX: -1,
  _safetyTimer: null,
};

function spawnCabCatParticle(kind, x, y, extra = {}) {
  if (!Array.isArray(cabCat.particles)) cabCat.particles = [];
  if (cabCat.particles.length > 22) cabCat.particles.shift();
  cabCat.particles.push({
    kind,
    x,
    y,
    vx: extra.vx || 0,
    vy: extra.vy || 0,
    age: 0,
    life: extra.life || 0.88,
    size: extra.size || 4.2,
    text: extra.text || "",
    color: extra.color || "",
  });
}

function drawCabCatParticles(ctx, outlineCol, onlyDust = false) {
  const list = cabCat.particles || [];
  if (!list.length) return;
  const isDark = typeof isDarkTheme === "function" && isDarkTheme();
  for (let i = 0; i < list.length; i++) {
    const p = list[i];
    if (onlyDust ? p.kind !== "dust" : p.kind === "dust") continue;
    const a = Math.max(0, 1 - p.age / p.life);
    if (a <= 0.02) continue;
    if (p.kind === "dust") {
      ctx.fillStyle = isDark
        ? `rgba(225, 220, 212, ${(a * 0.34).toFixed(2)})`
        : `rgba(140, 130, 118, ${(a * 0.34).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.7 + (1 - a) * 0.7), 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === "heart") {
      if (typeof drawNoriHeart === "function") {
        drawNoriHeart(ctx, p.x, p.y, p.size * (0.85 + (1 - a) * 0.25), outlineCol, a);
      }
    } else if (p.kind === "star") {
      if (typeof drawNoriSparkle === "function") {
        drawNoriSparkle(ctx, p.x, p.y, p.size * (0.72 + Math.sin(p.age * 14) * 0.25), a);
      }
    } else if (p.kind === "sweat") {
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = "#9BE5FF";
      ctx.strokeStyle = outlineCol;
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - p.size * 1.3);
      ctx.quadraticCurveTo(p.x + p.size, p.y, p.x, p.y + p.size);
      ctx.quadraticCurveTo(p.x - p.size, p.y, p.x, p.y - p.size * 1.3);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else if (p.kind === "note" || p.kind === "exclaim") {
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color || "#FF7B89";
      ctx.font = p.kind === "exclaim" ? '700 11px "Be Vietnam Pro", sans-serif' : '700 10.5px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText(p.text || "♪", p.x, p.y);
      ctx.restore();
    } else if (p.kind === "glint") {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.globalAlpha = Math.sin(Math.min(1, p.age / p.life) * Math.PI) * 0.95;
      const gs = p.size * (0.7 + 0.5 * Math.sin((p.age / p.life) * Math.PI));
      ctx.strokeStyle = "#FFFDF4";
      ctx.lineWidth = 1.45;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(0, -gs);
      ctx.lineTo(0, gs);
      ctx.moveTo(-gs, 0);
      ctx.lineTo(gs, 0);
      ctx.stroke();
      ctx.restore();
    }
  }
}

function clearDoorPullInline() {
  if (cabCat.frameEl) cabCat.frameEl.classList.remove("is-pulling-close");
  if (cabCat.doorL) {
    cabCat.doorL.style.transform = "";
    cabCat.doorL.style.opacity = "";
  }
  if (cabCat.doorR) {
    cabCat.doorR.style.transform = "";
    cabCat.doorR.style.opacity = "";
  }
}

function setDoorAngleDeg(angDeg) {
  const ang = Math.max(0, Math.min(104, angDeg));
  const op = 0.35 + 0.65 * (1 - ang / 104);
  if (cabCat.frameEl) cabCat.frameEl.classList.add("is-pulling-close");
  if (cabCat.doorL) {
    cabCat.doorL.style.transform = `rotateY(${(-ang).toFixed(2)}deg)`;
    cabCat.doorL.style.opacity = op.toFixed(2);
  }
  if (cabCat.doorR) {
    cabCat.doorR.style.transform = `rotateY(${ang.toFixed(2)}deg)`;
    cabCat.doorR.style.opacity = op.toFixed(2);
  }
}

// Tính góc cửa khi mép cửa phải chạm chính xác mép phải tủ (W) có tính phối cảnh CSS perspective: 980px
function getCabinetEdgeAngleDeg(stageWOverride = 0) {
  const w = stageWOverride || cabCat.w || cabinetStageW || 320;
  const halfW = Math.max(1, w * 0.5);
  return (Math.atan2(980, halfW) * 180) / Math.PI;
}

// Khóa mép cánh cửa phải bám CHÍNH XÁC từng pixel theo tọa độ bàn tay (handX) trên cả Mobile lẫn PC rộng!
function setDoorAngleFromHand(handX, stageWOverride = 0) {
  const P = 980;
  const w = stageWOverride || cabCat.w || cabinetStageW || 320;
  const halfW = Math.max(1, w * 0.5);
  const u = Math.max(0, Math.min(1, (handX - halfW) / halfW));
  const A = P;
  const B = u * halfW;
  const C = P * (1 - u);
  const R = Math.hypot(A, B);
  const phi = Math.atan2(B, A);
  const th = Math.acos(Math.max(-1, Math.min(1, C / R))) - phi;
  const angDeg = Math.max(0, (th * 180) / Math.PI);
  setDoorAngleDeg(angDeg);
  return angDeg;
}

function fireCabCatCallbackOnce() {
  if (cabCat._safetyTimer) {
    clearTimeout(cabCat._safetyTimer);
    cabCat._safetyTimer = null;
  }
  if (cabCat.acted) return;
  cabCat.acted = true;
  clearDoorPullInline();
  if (typeof cabCat.onActionCb === "function") {
    const cb = cabCat.onActionCb;
    cabCat.onActionCb = null;
    cb();
  }
}

const _cabBgCache = new Map();

function getCabinetBgDims(stageW, stageH) {
  const defW = typeof window !== "undefined" && window.innerWidth >= 720 ? 900 : 368;
  const defH = typeof window !== "undefined" && window.innerWidth >= 720 ? 460 : 376;
  const rawW = Number(stageW) >= 120 ? Number(stageW) : defW;
  const rawH = Number(stageH) >= 120 ? Number(stageH) : defH;
  const w = Math.max(320, Math.min(960, Math.round(rawW / 16) * 16));
  const h = Math.max(340, Math.min(500, Math.round(rawH / 16) * 16));
  return { w, h };
}

function buildCabinetStaticBgUrl(themeId, stageW, stageH) {
  const key = themeId || "light";
  const { w, h } = getCabinetBgDims(stageW, stageH);
  const cacheKey = `${key}_${w}x${h}`;
  if (_cabBgCache.has(cacheKey)) return _cabBgCache.get(cacheKey);
  if (_cabBgCache.size > 12) _cabBgCache.clear();
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");

  const isDark = key === "dark";
  const isMid = key === "midnight";

  // 1. Nền gốc khoang tủ
  const baseGrad = ctx.createLinearGradient(0, 0, 0, h);
  if (isDark) {
    baseGrad.addColorStop(0, "#1F1E1D");
    baseGrad.addColorStop(0.58, "#181716");
    baseGrad.addColorStop(1, "#121110");
  } else if (isMid) {
    baseGrad.addColorStop(0, "#162235");
    baseGrad.addColorStop(0.58, "#111B2B");
    baseGrad.addColorStop(1, "#0C1421");
  } else {
    baseGrad.addColorStop(0, "#D9B67C");
    baseGrad.addColorStop(0.58, "#C7A063");
    baseGrad.addColorStop(1, "#B2894C");
  }
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, w, h);

  // 2. Vách gỗ sọc dọc tinh tế
  for (let x = 0; x < w; x += 16) {
    ctx.fillStyle = isDark
      ? "rgba(255,255,255,0.026)"
      : isMid
      ? "rgba(200,225,255,0.036)"
      : "rgba(255,248,230,0.08)";
    ctx.fillRect(x, 0, 2, h);
    ctx.fillStyle = isDark
      ? "rgba(0,0,0,0.18)"
      : isMid
      ? "rgba(4,10,20,0.22)"
      : "rgba(120,82,34,0.10)";
    ctx.fillRect(x + 2, 0, 4, h);
  }

  // 3. Vignette viền hốc tủ
  const vig = ctx.createRadialGradient(w * 0.5, h * 0.46, 30, w * 0.5, h * 0.46, Math.max(w * 0.58, h * 0.65));
  if (isDark) {
    vig.addColorStop(0, "rgba(255,250,242,0.06)");
    vig.addColorStop(0.58, "rgba(26,25,24,0.06)");
    vig.addColorStop(1, "rgba(0,0,0,0.58)");
  } else if (isMid) {
    vig.addColorStop(0, "rgba(255,255,255,0.08)");
    vig.addColorStop(0.58, "rgba(22,34,53,0.08)");
    vig.addColorStop(1, "rgba(4,10,20,0.56)");
  } else {
    vig.addColorStop(0, "rgba(255,250,240,0.22)");
    vig.addColorStop(0.58, "rgba(188,146,84,0.08)");
    vig.addColorStop(1, "rgba(102,68,26,0.34)");
  }
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

  // 4. Hốc vòm kính phía sau (để hở đáy, KHÔNG vẽ nét ngang phía dưới)
  ctx.save();
  const ax = Math.max(16, Math.round(w * 0.03)), ay = 16, aw = w - ax * 2, ah = h - 24;
  const ar = Math.min(165, Math.round(aw * 0.24), Math.round(ah * 0.42));
  ctx.beginPath();
  ctx.moveTo(ax, ay + ah);
  ctx.lineTo(ax, ay + ar);
  ctx.quadraticCurveTo(ax, ay, ax + ar, ay);
  ctx.lineTo(ax + aw - ar, ay);
  ctx.quadraticCurveTo(ax + aw, ay, ax + aw, ay + ar);
  ctx.lineTo(ax + aw, ay + ah);
  const archGrad = ctx.createRadialGradient(w * 0.5, h * 0.40, 20, w * 0.5, h * 0.42, aw * 0.64);
  if (isDark) {
    archGrad.addColorStop(0, "rgba(255,252,245,0.04)");
    archGrad.addColorStop(0.7, "rgba(26,25,24,0.22)");
    archGrad.addColorStop(1, "rgba(10,9,8,0.46)");
  } else if (isMid) {
    archGrad.addColorStop(0, "rgba(255,255,255,0.06)");
    archGrad.addColorStop(0.7, "rgba(22,34,53,0.24)");
    archGrad.addColorStop(1, "rgba(8,14,24,0.44)");
  } else {
    archGrad.addColorStop(0, "rgba(255,250,242,0.14)");
    archGrad.addColorStop(0.7, "rgba(154,114,58,0.16)");
    archGrad.addColorStop(1, "rgba(108,74,30,0.28)");
  }
  ctx.fillStyle = archGrad;
  ctx.fill();
  const archStrokeGrad = ctx.createLinearGradient(0, ay, 0, ay + ah);
  if (isDark) {
    archStrokeGrad.addColorStop(0, "rgba(255,252,244,0.015)");
    archStrokeGrad.addColorStop(0.28, "rgba(255,252,244,0.055)");
    archStrokeGrad.addColorStop(1, "rgba(255,252,244,0.03)");
  } else if (isMid) {
    archStrokeGrad.addColorStop(0, "rgba(180,210,250,0.02)");
    archStrokeGrad.addColorStop(0.28, "rgba(180,210,250,0.08)");
    archStrokeGrad.addColorStop(1, "rgba(180,210,250,0.04)");
  } else {
    archStrokeGrad.addColorStop(0, "rgba(255,248,230,0.06)");
    archStrokeGrad.addColorStop(0.28, "rgba(255,248,230,0.22)");
    archStrokeGrad.addColorStop(1, "rgba(255,248,230,0.12)");
  }
  ctx.strokeStyle = archStrokeGrad;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();

  // (Đã xoá hẳn vết vòng tròn hình cầu + đường xích đạo khỏi nền tủ kính)

  // 6. Ánh đèn tủ kính loang cực mịn (KHÔNG lộ viền thanh đèn & KHÔNG thấy ranh giới hình bầu dục!)
  // 6a. Lớp tán sáng rộng phủ mềm gần hết khoang tủ theo hàm suy giảm mũ mượt tuyệt đối
  ctx.save();
  ctx.scale(1.38, 1.02);
  const lx = (w * 0.5) / 1.38;
  const ly = -12 / 1.02;
  const lightOuter = ctx.createRadialGradient(lx, ly, 6, lx, ly, Math.max(w * 0.72, h * 0.92));
  if (isDark) {
    lightOuter.addColorStop(0, "rgba(255,238,186,0.44)");
    lightOuter.addColorStop(0.16, "rgba(250,214,136,0.29)");
    lightOuter.addColorStop(0.32, "rgba(238,190,104,0.17)");
    lightOuter.addColorStop(0.50, "rgba(218,168,84,0.088)");
    lightOuter.addColorStop(0.68, "rgba(196,148,70,0.038)");
    lightOuter.addColorStop(0.84, "rgba(176,130,60,0.012)");
    lightOuter.addColorStop(1, "rgba(176,130,60,0)");
  } else if (isMid) {
    lightOuter.addColorStop(0, "rgba(255,255,255,0.42)");
    lightOuter.addColorStop(0.16, "rgba(236,246,255,0.27)");
    lightOuter.addColorStop(0.32, "rgba(214,232,252,0.15)");
    lightOuter.addColorStop(0.50, "rgba(190,216,246,0.075)");
    lightOuter.addColorStop(0.68, "rgba(168,198,236,0.032)");
    lightOuter.addColorStop(0.84, "rgba(150,184,226,0.01)");
    lightOuter.addColorStop(1, "rgba(150,184,226,0)");
  } else {
    lightOuter.addColorStop(0, "rgba(255,244,204,0.48)");
    lightOuter.addColorStop(0.18, "rgba(252,222,150,0.30)");
    lightOuter.addColorStop(0.36, "rgba(242,198,116,0.16)");
    lightOuter.addColorStop(0.56, "rgba(228,180,98,0.075)");
    lightOuter.addColorStop(0.78, "rgba(214,166,88,0.022)");
    lightOuter.addColorStop(1, "rgba(214,166,88,0)");
  }
  ctx.fillStyle = lightOuter;
  ctx.fillRect(0, 0, w, h * 1.2);
  ctx.restore();

  // 6b. Quầng mềm trung gian nối mượt đỉnh đèn xuống luồng sáng (không tạo vệt cắt ngang)
  ctx.save();
  ctx.translate(w * 0.5, 4);
  ctx.scale(1.25, 0.34);
  const midGlowR = Math.min(w * 0.44, 340);
  const midGlow = ctx.createRadialGradient(0, 0, 2, 0, 0, midGlowR);
  if (isMid) {
    midGlow.addColorStop(0, "rgba(255,255,255,0.52)");
    midGlow.addColorStop(0.28, "rgba(238,248,255,0.28)");
    midGlow.addColorStop(0.62, "rgba(210,232,254,0.08)");
    midGlow.addColorStop(1, "rgba(210,232,254,0)");
  } else {
    midGlow.addColorStop(0, "rgba(255,248,220,0.56)");
    midGlow.addColorStop(0.28, "rgba(255,226,154,0.30)");
    midGlow.addColorStop(0.62, "rgba(242,194,104,0.09)");
    midGlow.addColorStop(1, "rgba(242,194,104,0)");
  }
  ctx.fillStyle = midGlow;
  ctx.beginPath();
  ctx.arc(0, 0, midGlowR, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 6c. Tâm đèn siêu mềm mờ viền hoà tan trực tiếp vào ánh sáng (dùng ellipse feather, 0 cạnh cứng!)
  ctx.save();
  ctx.translate(w * 0.5, 3);
  ctx.scale(1.0, 0.055);
  const coreGlowR = Math.min(w * 0.36, 260);
  const coreGlow = ctx.createRadialGradient(0, 0, 4, 0, 0, coreGlowR);
  if (isMid) {
    coreGlow.addColorStop(0, "rgba(255,255,255,0.92)");
    coreGlow.addColorStop(0.38, "rgba(244,250,255,0.68)");
    coreGlow.addColorStop(0.72, "rgba(222,238,255,0.22)");
    coreGlow.addColorStop(1, "rgba(222,238,255,0)");
  } else {
    coreGlow.addColorStop(0, "rgba(255,252,236,0.94)");
    coreGlow.addColorStop(0.38, "rgba(255,240,198,0.70)");
    coreGlow.addColorStop(0.72, "rgba(252,216,138,0.24)");
    coreGlow.addColorStop(1, "rgba(252,216,138,0)");
  }
  ctx.fillStyle = coreGlow;
  ctx.beginPath();
  ctx.arc(0, 0, coreGlowR, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 7. Đáy tủ kính kiểu SÀN BÓNG (gương sơn mài/kính bóng) + phản chiếu vách gỗ + phản quang đèn trần + đổ bóng mềm
  const fh = Math.round(Math.max(54, Math.min(64, h * 0.135)));
  const fy = h - fh;

  // 7a. Bóng tiếp giáp chân vách phía trên mép sàn bóng (tạo chiều sâu chân tường)
  const backAo = ctx.createLinearGradient(0, fy - 16, 0, fy);
  backAo.addColorStop(0, "rgba(0,0,0,0)");
  backAo.addColorStop(1, isDark ? "rgba(0,0,0,0.62)" : isMid ? "rgba(2,6,14,0.64)" : "rgba(68,42,14,0.38)");
  ctx.fillStyle = backAo;
  ctx.fillRect(0, fy - 16, w, 16);

  // 7b. Nền mặt sàn bóng (tông sâu giàu tương phản kiểu kính đen / gỗ phủ bóng gương)
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, fy, w, fh);
  ctx.clip();

  const fGrad = ctx.createLinearGradient(0, fy, 0, h);
  if (isDark) {
    fGrad.addColorStop(0, "#0C0B0A");
    fGrad.addColorStop(0.18, "#181614");
    fGrad.addColorStop(0.55, "#1E1B18");
    fGrad.addColorStop(0.88, "#141210");
    fGrad.addColorStop(1, "#0B0A09");
  } else if (isMid) {
    fGrad.addColorStop(0, "#070E1A");
    fGrad.addColorStop(0.18, "#111E32");
    fGrad.addColorStop(0.55, "#16263E");
    fGrad.addColorStop(0.88, "#0E1A2C");
    fGrad.addColorStop(1, "#060C16");
  } else {
    fGrad.addColorStop(0, "#7C5629");
    fGrad.addColorStop(0.18, "#A37840");
    fGrad.addColorStop(0.55, "#B5894F");
    fGrad.addColorStop(0.88, "#946A35");
    fGrad.addColorStop(1, "#724E22");
  }
  ctx.fillStyle = fGrad;
  ctx.fillRect(0, fy, w, fh);

  // 7c. Phản chiếu mờ các nan vách gỗ dọc xuống mặt sàn bóng (tạo hiệu ứng mặt gương rõ rệt)
  for (let x = 0; x < w; x += 16) {
    const slatRef = ctx.createLinearGradient(0, fy, 0, h);
    slatRef.addColorStop(
      0,
      isDark ? "rgba(255,244,220,0.065)" : isMid ? "rgba(210,232,255,0.08)" : "rgba(255,248,230,0.14)"
    );
    slatRef.addColorStop(0.65, "rgba(255,255,255,0.015)");
    slatRef.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = slatRef;
    ctx.fillRect(x, fy, 2, fh);
  }

  // 7d. Phản quang đèn trần chiếu xuống sàn bóng — 2 lớp (vầng sáng rộng + vệt bóng gương sắc hơn ở tâm)
  ctx.save();
  ctx.translate(w * 0.5, fy + fh * 0.44);
  ctx.scale(1.0, 0.28);
  const floorPool = ctx.createRadialGradient(0, 0, 8, 0, 0, w * 0.46);
  if (isDark) {
    floorPool.addColorStop(0, "rgba(255,238,184,0.36)");
    floorPool.addColorStop(0.38, "rgba(246,206,124,0.17)");
    floorPool.addColorStop(0.72, "rgba(218,168,84,0.04)");
    floorPool.addColorStop(1, "rgba(218,168,84,0)");
  } else if (isMid) {
    floorPool.addColorStop(0, "rgba(238,248,255,0.34)");
    floorPool.addColorStop(0.38, "rgba(200,226,255,0.16)");
    floorPool.addColorStop(0.72, "rgba(164,198,240,0.038)");
    floorPool.addColorStop(1, "rgba(164,198,240,0)");
  } else {
    floorPool.addColorStop(0, "rgba(255,250,226,0.52)");
    floorPool.addColorStop(0.38, "rgba(255,234,178,0.24)");
    floorPool.addColorStop(0.72, "rgba(244,204,126,0.055)");
    floorPool.addColorStop(1, "rgba(244,204,126,0)");
  }
  ctx.fillStyle = floorPool;
  ctx.beginPath();
  ctx.arc(0, 0, w * 0.46, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Vệt phản quang gương dài đổ dọc từ chân vách ra mép trước sàn bóng
  ctx.save();
  ctx.translate(w * 0.5, fy + fh * 0.34);
  ctx.scale(1.0, 0.38);
  const specStreak = ctx.createRadialGradient(0, 0, 4, 0, 0, w * 0.25);
  if (isDark) {
    specStreak.addColorStop(0, "rgba(255,248,224,0.34)");
    specStreak.addColorStop(0.45, "rgba(255,226,158,0.14)");
    specStreak.addColorStop(1, "rgba(255,226,158,0)");
  } else if (isMid) {
    specStreak.addColorStop(0, "rgba(255,255,255,0.34)");
    specStreak.addColorStop(0.45, "rgba(218,238,255,0.14)");
    specStreak.addColorStop(1, "rgba(218,238,255,0)");
  } else {
    specStreak.addColorStop(0, "rgba(255,254,244,0.46)");
    specStreak.addColorStop(0.45, "rgba(255,240,198,0.18)");
    specStreak.addColorStop(1, "rgba(255,240,198,0)");
  }
  ctx.fillStyle = specStreak;
  ctx.beginPath();
  ctx.arc(0, 0, w * 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 7e. Vệt bóng láng chéo tinh tế của lớp kính/sơn mài phủ bóng (gloss sheen sweep)
  const diagSheen = ctx.createLinearGradient(w * 0.14, fy, w * 0.72, h);
  diagSheen.addColorStop(0, "rgba(255,255,255,0)");
  diagSheen.addColorStop(0.36, "rgba(255,255,255,0)");
  diagSheen.addColorStop(0.48, isMid ? "rgba(235,246,255,0.11)" : isDark ? "rgba(255,246,220,0.095)" : "rgba(255,252,240,0.18)");
  diagSheen.addColorStop(0.56, isMid ? "rgba(235,246,255,0.04)" : isDark ? "rgba(255,246,220,0.035)" : "rgba(255,252,240,0.06)");
  diagSheen.addColorStop(0.68, "rgba(255,255,255,0)");
  diagSheen.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = diagSheen;
  ctx.fillRect(0, fy, w, fh);

  // 7f. Đổ bóng hai bên góc sàn (ngoài vùng nón sáng đèn trần)
  const sideFloorVig = ctx.createLinearGradient(0, 0, w, 0);
  const edgeCol = isDark ? "rgba(0,0,0,0.62)" : isMid ? "rgba(2,6,14,0.58)" : "rgba(62,38,12,0.36)";
  sideFloorVig.addColorStop(0, edgeCol);
  sideFloorVig.addColorStop(0.24, "rgba(0,0,0,0)");
  sideFloorVig.addColorStop(0.76, "rgba(0,0,0,0)");
  sideFloorVig.addColorStop(1, edgeCol);
  ctx.fillStyle = sideFloorVig;
  ctx.fillRect(0, fy, w, fh);

  // 7g. Đổ bóng mềm của cụm vật phẩm dưới ánh đèn trần in lên mặt sàn bóng (2 lớp umbra + penumbra)
  ctx.save();
  ctx.translate(w * 0.5, fy + fh * 0.52);
  ctx.scale(1.0, 0.145);
  const castPenumbra = ctx.createRadialGradient(0, 0, 10, 0, 0, 146);
  castPenumbra.addColorStop(0, isDark ? "rgba(0,0,0,0.62)" : isMid ? "rgba(2,5,12,0.64)" : "rgba(54,32,10,0.44)");
  castPenumbra.addColorStop(0.46, isDark ? "rgba(0,0,0,0.32)" : isMid ? "rgba(2,5,12,0.34)" : "rgba(54,32,10,0.20)");
  castPenumbra.addColorStop(0.78, isDark ? "rgba(0,0,0,0.08)" : isMid ? "rgba(2,5,12,0.09)" : "rgba(54,32,10,0.04)");
  castPenumbra.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = castPenumbra;
  ctx.beginPath();
  ctx.arc(0, 0, 146, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.restore();

  // 7h. Mép vát phản quang nhẹ chỉ bắt sáng đèn ở giữa sàn bóng (không lộ vạch cứng ở 2 mép)
  const rimGrad = ctx.createLinearGradient(0, 0, w, 0);
  rimGrad.addColorStop(0, "rgba(255,255,255,0)");
  rimGrad.addColorStop(0.22, isMid ? "rgba(210,234,255,0.12)" : isDark ? "rgba(255,238,194,0.12)" : "rgba(255,250,232,0.22)");
  rimGrad.addColorStop(0.5, isMid ? "rgba(246,252,255,0.34)" : isDark ? "rgba(255,246,210,0.32)" : "rgba(255,254,242,0.52)");
  rimGrad.addColorStop(0.78, isMid ? "rgba(210,234,255,0.12)" : isDark ? "rgba(255,238,194,0.12)" : "rgba(255,250,232,0.22)");
  rimGrad.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = rimGrad;
  ctx.fillRect(0, fy, w, 1.5);

  // Viền gờ tối sắc phía trước sát mép dưới tủ
  ctx.fillStyle = isDark ? "rgba(0,0,0,0.55)" : isMid ? "rgba(2,6,14,0.58)" : "rgba(62,38,12,0.28)";
  ctx.fillRect(0, h - 3, w, 3);

  const url = c.toDataURL("image/png");
  releaseCanvas(c);
  _cabBgCache.set(cacheKey, url);
  return url;
}

function refreshCabinetStaticBg() {
  const img = document.getElementById("cabinetStaticBg");
  if (!img) return;
  const stage = document.getElementById("giftCabinetStage");
  const sw = stage ? stage.clientWidth : 0;
  const sh = stage ? stage.clientHeight : 0;
  const themeId = document.documentElement.getAttribute("data-theme") || state.theme || "light";
  const { w, h } = getCabinetBgDims(sw, sh);
  const sig = `${themeId}_${w}x${h}`;
  if (img.dataset.bgSig === sig && img.getAttribute("src")) return;
  img.dataset.bgSig = sig;
  img.src = buildCabinetStaticBgUrl(themeId, sw, sh);
}

function syncCabinetCatSize(force = false) {
  if (!cabCat.canvas) return false;
  if (!force && cabCat.w >= 40) return true;
  const cw = Math.round(cabCat.canvas.clientWidth || 0);
  if (cw < 40) return false;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (cw === cabCat.w && cabCat.dpr === dpr && cabCat.canvas.width === Math.round(cw * dpr)) {
    return true;
  }
  const prevW = cabCat.w;
  const wasHome = cabCat.phase === "sit" || prevW < 40;
  cabCat.w = cw;
  cabCat.h = 50;
  cabCat.dpr = dpr;
  cabCat.canvas.width = Math.round(cw * dpr);
  cabCat.canvas.height = Math.round(50 * dpr);
  if (wasHome) {
    cabCat.x = cw - 44;
  } else {
    cabCat.x = Math.max(20, Math.min(cw - 16, (cabCat.x / prevW) * cw));
  }
  cabCat._lastHitX = -1;
  syncCabinetCatHit();
  return true;
}

function syncCabinetCatHit() {
  if (!cabCat.hitEl || cabCat.w < 40) return;
  const hx = Math.max(0, Math.min(cabCat.w - 72, Math.round(cabCat.x - 36)));
  if (cabCat._lastHitX !== hx) {
    cabCat._lastHitX = hx;
    cabCat.hitEl.style.transform = `translate3d(${hx}px, 0, 0)`;
  }
}

// Hạt bụi lấp lánh tối ưu GPU (pre-render sprite 1 lần, 0 createRadialGradient trong rAF, tự tắt khi tủ đóng!)
const cabDust = {
  canvas: null,
  ctx: null,
  w: 0,
  h: 0,
  dpr: 1,
  clock: 0,
  accum: 0,
  motes: [],
  sprites: {},
};

function getDustSprite(key, isStar = false) {
  const ck = key + (isStar ? "_s" : "");
  if (cabDust.sprites[ck]) return cabDust.sprites[ck];
  const sc = document.createElement("canvas");
  sc.width = 28;
  sc.height = 28;
  const sctx = sc.getContext("2d");
  const g = sctx.createRadialGradient(14, 14, 0, 14, 14, 13.5);
  const rgb = key === "mid" ? "238,248,255" : "255,238,186";
  // Hạt bụi mờ ảo kiểu bokeh mềm nhẹ (bỏ lõi trắng gắt)
  g.addColorStop(0, "rgba(255,255,255,0.72)");
  g.addColorStop(0.24, `rgba(${rgb},0.42)`);
  g.addColorStop(0.54, `rgba(${rgb},0.16)`);
  g.addColorStop(0.82, `rgba(${rgb},0.04)`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  sctx.fillStyle = g;
  sctx.fillRect(0, 0, 28, 28);
  if (isStar) {
    // Tia sáng dịu mềm thay vì vạch chữ thập sắc cứng
    const hg = sctx.createLinearGradient(4, 14, 24, 14);
    hg.addColorStop(0, `rgba(${rgb},0)`);
    hg.addColorStop(0.5, "rgba(255,255,255,0.48)");
    hg.addColorStop(1, `rgba(${rgb},0)`);
    sctx.fillStyle = hg;
    sctx.fillRect(4, 13.2, 20, 1.6);
    const vg = sctx.createLinearGradient(14, 4, 14, 24);
    vg.addColorStop(0, `rgba(${rgb},0)`);
    vg.addColorStop(0.5, "rgba(255,255,255,0.48)");
    vg.addColorStop(1, `rgba(${rgb},0)`);
    sctx.fillStyle = vg;
    sctx.fillRect(13.2, 4, 1.6, 20);
  }
  cabDust.sprites[ck] = sc;
  return sc;
}

function initCabinetDust(canvasEl) {
  cabDust.canvas = canvasEl || null;
  cabDust.ctx = canvasEl ? canvasEl.getContext("2d") : null;
  cabDust.w = 0;
  cabDust.h = 0;
  cabDust.clock = 0;
  cabDust.accum = 0;
  cabDust.motes = [];
  if (!canvasEl) return;

  const count = 96;
  for (let i = 0; i < count; i++) {
    cabDust.motes.push({
      t: Math.random(),
      spread: (Math.random() * 2 - 1) * 0.98,
      speed: 0.012 + Math.random() * 0.025,
      swayPhase: Math.random() * Math.PI * 2,
      swayFreq: 0.45 + Math.random() * 0.95,
      swayAmp: 4 + Math.random() * 9,
      twinklePhase: Math.random() * Math.PI * 2,
      twinkleFreq: 1.6 + Math.random() * 2.8,
      r: 0.72 + Math.random() * 1.15,
      isStar: i % 3 === 0,
    });
  }
  syncCabinetDustSize(true);
}

function syncCabinetDustSize(force = false) {
  if (!cabDust.canvas) return false;
  if (!force && cabDust.w >= 40 && cabDust.h >= 40) return true;
  const cw = Math.round(cabDust.canvas.clientWidth || 0);
  const ch = Math.round(cabDust.canvas.clientHeight || 0);
  if (cw < 40 || ch < 40) return false;
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  if (cw === cabDust.w && ch === cabDust.h && cabDust.dpr === dpr) return true;
  cabDust.w = cw;
  cabDust.h = ch;
  cabDust.dpr = dpr;
  cabDust.canvas.width = Math.round(cw * dpr);
  cabDust.canvas.height = Math.round(ch * dpr);
  return true;
}

function updateAndDrawCabinetDust(dt) {
  if (!cabinetIsOpen) return;
  const canvas = cabDust.canvas;
  const ctx = cabDust.ctx;
  if (!canvas || !ctx || !canvas.isConnected) return;
  if (typeof isRichFx === "function" && !isRichFx()) return;
  if (!syncCabinetDustSize(false)) return;

  cabDust.accum += dt;
  if (cabDust.accum < 0.024) return;
  const stepDt = cabDust.accum;
  cabDust.accum = 0;

  cabDust.clock += stepDt;
  ctx.setTransform(cabDust.dpr, 0, 0, cabDust.dpr, 0, 0);
  ctx.clearRect(0, 0, cabDust.w, cabDust.h);

  const curThemeAttr = document.documentElement.getAttribute("data-theme");
  const spriteKey = curThemeAttr === "midnight" ? "mid" : curThemeAttr === "dark" ? "dark" : "light";
  const spriteDot = getDustSprite(spriteKey, false);
  const spriteStar = getDustSprite(spriteKey, true);
  const w = cabDust.w;
  const h = cabDust.h;

  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < cabDust.motes.length; i++) {
    const m = cabDust.motes[i];
    m.t += m.speed * stepDt;
    if (m.t > 1) {
      m.t -= 1;
      m.spread = (Math.random() * 2 - 1) * 0.98;
    }

    // Vùng bụi mở rộng gần kín bề ngang và chiều sâu tủ
    const coneHalfW = w * (0.37 + m.t * 0.14);
    const sway = Math.sin(cabDust.clock * m.swayFreq + m.swayPhase) * m.swayAmp;
    const px = w * 0.5 + m.spread * coneHalfW + sway;
    const py = 6 + m.t * (h * 0.86);

    const vFade = Math.sin(Math.min(1, m.t) * Math.PI);
    const rawPulse = 0.5 + 0.5 * Math.sin(cabDust.clock * m.twinkleFreq + m.twinklePhase);
    const alpha = Math.min(0.68, vFade * (0.24 + 0.44 * rawPulse));
    if (alpha < 0.04) continue;

    const useStar = m.isStar && rawPulse > 0.62;
    const sz = m.r * (useStar ? 8.2 + rawPulse * 3.2 : 6.0 + rawPulse * 3.0);
    ctx.globalAlpha = alpha;
    ctx.drawImage(useStar ? spriteStar : spriteDot, px - sz * 0.5, py - sz * 0.5, sz, sz);
  }
  ctx.restore();
}

function initCabinetCat(canvasEl, hitEl, frameEl) {
  if (cabCat._safetyTimer) {
    clearTimeout(cabCat._safetyTimer);
    cabCat._safetyTimer = null;
  }
  cabCat.canvas = canvasEl || null;
  cabCat.ctx = canvasEl ? canvasEl.getContext("2d") : null;
  cabCat.hitEl = hitEl || null;
  cabCat.frameEl = frameEl || null;
  cabCat.doorL = frameEl ? frameEl.querySelector(".cabinet-door-left") : null;
  cabCat.doorR = frameEl ? frameEl.querySelector(".cabinet-door-right") : null;
  cabCat.phase = "sit";
  cabCat.timer = 0;
  cabCat.mood = "normal";
  cabCat.moodTimer = 5.5 + Math.random() * 3.0;
  cabCat.lookDir = 0;
  cabCat.acted = false;
  cabCat.onActionCb = null;
  cabCat._lastHitX = -1;
  cabCat.w = 0;
  cabCat.x = 0;
  cabCat.dir = -1;
  cabCat.fxCD = 0.25;
  cabCat.dustCD = 0;
  cabCat.sweatCD = 0;
  cabCat.dizzyTimer = 0;
  cabCat.spinAccum = 0;
  cabCat.watchDir = 0;
  cabCat.watchY = 0;
  cabCat.watchMix = 0;
  cabCat.ptrActive = false;
  cabCat.ptrNormX = 0;
  cabCat.ptrNormY = 0;
  cabCat.evalNod = 0;
  cabCat.evalCD = 0;
  cabCat.lastEvalKey = "";
  cabCat.wipeCD = 6.5 + Math.random() * 4.0;
  cabCat.wipeTargetX = 0;
  cabCat.wipeSide = 1;
  cabCat.wipeYOff = 0;
  cabCat.wipeSqueakCount = 0;
  cabCat.pounceCD = 2.2 + Math.random() * 2.3;
  cabCat.pounceTargetX = 0;
  cabCat.pounceMoteSide = -1;
  cabCat.pounceBackView = false;
  cabCat.pounceRunTime = 0;
  cabCat.knockLookDir = 0;
  cabCat.particles = [];
  clearDoorPullInline();
  if (canvasEl) syncCabinetCatSize(true);
}

function triggerCabinetCatAction(actionType, onAct, extra = {}) {
  if (!cabCat.canvas || state.catEnabled === false) {
    if (typeof onAct === "function") onAct();
    return;
  }
  syncCabinetCatSize(true);
  if (cabCat.w < 40) {
    if (typeof onAct === "function") onAct();
    return;
  }
  const interruptible =
    cabCat.phase === "sit" ||
    cabCat.phase === "return" ||
    cabCat.phase === "toWipe" ||
    cabCat.phase === "wiping" ||
    cabCat.phase === "toPounce" ||
    cabCat.phase === "pounceDust";
  if (!interruptible) {
    return;
  }
  cabCat.isPetting = false;
  cabCat.bellyTimer = 0;
  cabCat.dizzyTimer = 0;
  cabCat.spinAccum = 0;
  cabCat.timer = 0;
  cabCat.acted = false;
  cabCat.onActionCb = onAct;

  if (actionType === "close") {
    // Đóng tủ: chạy sang sát mép phải lấy cánh cửa trước rồi mới kéo về giữa!
    cabCat.phase = "toRightEdge";
    SFX.catStep(false);
  } else if (actionType === "knockOpen") {
    // Chạm mặt kính lúc tủ đóng -> giật mình quay phắt đầu rồi chạy ra mở tủ luôn!
    const knockX = typeof extra.knockX === "number" ? extra.knockX : cabCat.w * 0.5;
    cabCat.knockLookDir = knockX < cabCat.x - 4 ? -1 : knockX > cabCat.x + 4 ? 1 : -1;
    cabCat.phase = "knockStartle";
    spawnCabCatParticle("exclaim", cabCat.x, 11, { vx: 0, vy: -9, life: 0.65, text: "?!", color: "#FF6874" });
    if (typeof SFX.catKnock === "function") SFX.catKnock();
    else SFX.catMeow("question");
  } else {
    // Mở tủ: chạy ra giữa rồi quay lưng đẩy mở
    cabCat.phase = "toCenter";
    SFX.catStep(false);
  }

  resumeCabinetOrbitIfVisible();
  if (cabCat._safetyTimer) clearTimeout(cabCat._safetyTimer);
  cabCat._safetyTimer = setTimeout(() => {
    if (!cabCat.acted) {
      fireCabCatCallbackOnce();
      cabCat.phase = "sit";
      cabCat.x = cabCat.w - 44;
      syncCabinetCatHit();
    }
  }, 5400);
}

function updateAndDrawCabinetCat(dt) {
  const canvas = cabCat.canvas;
  const ctx = cabCat.ctx;
  if (!canvas || !ctx || !canvas.isConnected) return;
  if (!syncCabinetCatSize(false)) return;
  const hasCabParticles = Array.isArray(cabCat.particles) && cabCat.particles.length > 0;
  const isSpinActive = cabinetIsOpen && (cabinetDragging || Math.abs(cabinetVelY) > 0.08 || Math.abs(cabinetVelX) > 0.08);
  const isIdleSit =
    cabCat.phase === "sit" &&
    !cabCat.isPetting &&
    cabCat.bellyTimer <= 0 &&
    cabCat.dizzyTimer <= 0 &&
    cabCat.evalNod <= 0 &&
    !cabCat.ptrActive &&
    cabCat.watchMix < 0.02 &&
    !isSpinActive &&
    !hasCabParticles &&
    cabCat.mood === "normal";
  if (isIdleSit) {
    cabCat._idleAcc = (cabCat._idleAcc || 0) + dt;
    if (cabCat._idleAcc < 0.04) return;
    dt = cabCat._idleAcc;
    cabCat._idleAcc = 0;
  } else {
    cabCat._idleAcc = 0;
  }
  if (state.catEnabled === false) {
    ctx.setTransform(cabCat.dpr, 0, 0, cabCat.dpr, 0, 0);
    ctx.clearRect(0, 0, cabCat.w, cabCat.h);
    return;
  }

  cabCat.clock += dt;
  if (cabCat.bellyTimer > 0 && !cabCat.isPetting) {
    cabCat.bellyTimer = Math.max(0, cabCat.bellyTimer - dt);
  }
  cabCat.blinkT -= dt;
  if (cabCat.blinkT <= 0) {
    cabCat.blinkDur = 0.13;
    cabCat.blinkT = 2.4 + Math.random() * 2.6;
  }
  if (cabCat.blinkDur > 0) cabCat.blinkDur -= dt;

  // Cập nhật vật lý hạt sao / tim / nốt nhạc / bụi chạy / mồ hôi y hệt mèo kệ sách
  if (Array.isArray(cabCat.particles)) {
    for (let i = cabCat.particles.length - 1; i >= 0; i--) {
      const p = cabCat.particles[i];
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === "sweat") p.vy += 120 * dt;
      if (p.kind === "dust") {
        p.vx *= 0.91;
        p.vy *= 0.91;
      }
      if (p.age >= p.life) cabCat.particles.splice(i, 1);
    }
  }

  if (cabCat.evalNod > 0) cabCat.evalNod = Math.max(0, cabCat.evalNod - dt);
  if (cabCat.evalCD > 0) cabCat.evalCD = Math.max(0, cabCat.evalCD - dt);
  if (cabCat.dizzyTimer > 0) cabCat.dizzyTimer = Math.max(0, cabCat.dizzyTimer - dt);

  const smoothCab = (cur, tgt, spd) => cur + (tgt - cur) * (1 - Math.exp(-spd * dt));

  // Chu kỳ đổi biểu cảm dịu nhẹ, đồng bộ mắt theo tay lên/xuống/trái/phải, đánh giá món, lau kính random & vồ bụi sáng!
  const isNightCabSleep = cabCat.phase === "sit" && !cabCat.isPetting && cabCat.bellyTimer <= 0 && typeof isLateNightHour === "function" && isLateNightHour();
  if (cabCat.phase === "sit" && !cabCat.isPetting && cabCat.bellyTimer <= 0 && !isNightCabSleep) {
    // 1. Theo dõi chính xác vị trí tay/con trỏ (cả lên cao lẫn xuống thấp!) + chóng mặt @_@ nếu xoay quá nhanh!
    const spinSpeed = Math.abs(cabinetVelY) + Math.abs(cabinetVelX) * 0.45;
    if (cabCat.ptrActive) {
      cabCat.watchMix = smoothCab(cabCat.watchMix, 1, 14);
      cabCat.watchDir = smoothCab(cabCat.watchDir, cabCat.ptrNormX, 16);
      cabCat.watchY = smoothCab(cabCat.watchY, cabCat.ptrNormY, 16);
    } else if (cabinetIsOpen && spinSpeed > 0.35) {
      cabCat.watchMix = smoothCab(cabCat.watchMix, 1, 10);
      const tgtWatchDir = Math.abs(cabinetVelY) > 0.15 ? Math.max(-1, Math.min(1, cabinetVelY * 0.42)) : cabCat.watchDir * 0.92;
      const tgtWatchY = Math.abs(cabinetVelX) > 0.15 ? Math.max(-1, Math.min(1, -cabinetVelX * 0.48)) : cabCat.watchY * 0.92;
      cabCat.watchDir = smoothCab(cabCat.watchDir, tgtWatchDir, 10);
      cabCat.watchY = smoothCab(cabCat.watchY, tgtWatchY, 10);
    } else if (cabCat.evalNod > 0) {
      cabCat.watchMix = smoothCab(cabCat.watchMix, 0.72, 9);
      cabCat.watchDir = smoothCab(cabCat.watchDir, -0.45, 9);
      cabCat.watchY = smoothCab(cabCat.watchY, -0.62, 9);
    } else {
      cabCat.watchMix = smoothCab(cabCat.watchMix, 0, 7);
      cabCat.watchDir = smoothCab(cabCat.watchDir, 0, 7);
      cabCat.watchY = smoothCab(cabCat.watchY, 0, 7);
    }

    if (cabinetIsOpen && (cabinetDragging || spinSpeed > 0.35)) {
      if (spinSpeed > 3.6) {
        cabCat.spinAccum += (spinSpeed - 3.2) * dt;
      } else {
        cabCat.spinAccum = Math.max(0, cabCat.spinAccum - dt * 2.4);
      }
      if (cabCat.spinAccum >= 7.5 && cabCat.dizzyTimer <= 0) {
        cabCat.dizzyTimer = 2.15;
        cabCat.spinAccum = 0;
        cabCat.mood = "normal";
        cabCat.moodTimer = 5.5;
        if (typeof SFX.catDizzy === "function") SFX.catDizzy();
      }
    } else {
      cabCat.spinAccum = Math.max(0, cabCat.spinAccum - dt * 3.8);
    }

    // 2. Đánh giá món quà đang đứng trước mặt khi dừng xoay quả cầu 3D (có nhịp nghỉ để không spam)
    if (
      cabinetIsOpen &&
      cabCat.dizzyTimer <= 0 &&
      cabCat.evalCD <= 0 &&
      !cabinetDragging &&
      Math.abs(cabinetVelY) < 0.08 &&
      Math.abs(cabinetVelX) < 0.08 &&
      cabinetCurrentSelectedSpec &&
      cabinetCurrentSelectedSpec.cabKey &&
      cabinetCurrentSelectedSpec.cabKey !== cabCat.lastEvalKey
    ) {
      cabCat.lastEvalKey = cabinetCurrentSelectedSpec.cabKey;
      cabCat.evalCD = 2.4;
      const evPrice = Number(cabinetCurrentSelectedSpec.price) || 0;
      const evQty = Number(cabinetCurrentSelectedSpec.qty) || 1;
      const evStatus = cabinetCurrentSelectedSpec.status || "Đã có";
      cabCat.evalNod = 0.34;
      cabCat.fxCD = 0.5;
      if (evStatus === "Đang săn") {
        cabCat.mood = "curious";
        cabCat.lookDir = -1;
        cabCat.moodTimer = 2.4;
      } else if (evPrice >= 200000 || evQty >= 3) {
        cabCat.mood = "love";
        cabCat.lookDir = -1;
        cabCat.moodTimer = 2.7;
        spawnCabCatParticle("heart", cabCat.x, 13, { vx: 0, vy: -15, life: 0.95, size: 4.8 });
        spawnCabCatParticle("star", cabCat.x - 14, 15, { vx: -7, vy: -12, life: 0.85, size: 4.1 });
        spawnCabCatParticle("star", cabCat.x + 14, 15, { vx: 7, vy: -12, life: 0.85, size: 4.1 });
      } else if (evPrice >= 80000 || evQty >= 2) {
        cabCat.mood = "sparkle";
        cabCat.lookDir = -1;
        cabCat.moodTimer = 2.5;
        spawnCabCatParticle("star", cabCat.x - 15, 16, { vx: -6, vy: -12, life: 0.88, size: 4.2 });
        spawnCabCatParticle("star", cabCat.x + 15, 15, { vx: 6, vy: -13, life: 0.9, size: 4.4 });
      } else {
        cabCat.mood = "happy";
        cabCat.lookDir = -1;
        cabCat.moodTimer = 2.1;
        spawnCabCatParticle("note", cabCat.x - 13, 16, { vx: -6, vy: -12, life: 0.9, text: "♪", color: "#FF7B89" });
        spawnCabCatParticle("star", cabCat.x + 14, 16, { vx: 5, vy: -11, life: 0.82, size: 3.6 });
      }
    }

    // 3. Tự đi lau kính ở 1 vị trí NGẪU NHIÊN trong tầm với (khắp chiều ngang tủ, cao/thấp ngẫu nhiên)
    if (!cabinetIsOpen && !cabCat.ptrActive && cabCat.w >= 110) {
      cabCat.wipeCD -= dt;
      if (cabCat.wipeCD <= 0) {
        cabCat.wipeCD = 14 + Math.random() * 10;
        const minWX = 28;
        const maxWX = Math.max(minWX, cabCat.w - 28);
        let pickX = minWX + Math.random() * (maxWX - minWX);
        for (let tries = 0; tries < 6 && maxWX - minWX > 70; tries++) {
          if (Math.abs(pickX - cabCat.x) >= 34) break;
          pickX = minWX + Math.random() * (maxWX - minWX);
        }
        cabCat.wipeTargetX = pickX;
        cabCat.wipeSide = pickX < 54 ? 1 : pickX > cabCat.w - 54 ? -1 : (Math.random() < 0.5 ? -1 : 1);
        cabCat.wipeYOff = -3.2 + Math.random() * 5.2;
        cabCat.phase = "toWipe";
        cabCat.timer = 0;
        cabCat.mood = "normal";
      }
    }

    // 4. Đuổi bắt sao sáng ngẫu nhiên trong tầm với khi tủ đang mở (tần suất cao, random quay mặt/lưng, không nhìn theo tay!)
    if (cabinetIsOpen && cabCat.dizzyTimer <= 0 && !cabinetDragging && Math.abs(cabinetVelY) < 0.35 && Math.abs(cabinetVelX) < 0.35 && cabCat.evalNod <= 0) {
      cabCat.pounceCD -= dt;
      if (cabCat.pounceCD <= 0) {
        cabCat.pounceCD = 3.2 + Math.random() * 3.6;
        const minPX = 34;
        const maxPX = Math.max(minPX, cabCat.w - 34);
        let pickX = cabCat.x;
        if (maxPX - minPX > 24 && Math.random() < 0.82) {
          pickX = minPX + Math.random() * (maxPX - minPX);
          for (let tries = 0; tries < 6 && maxPX - minPX > 70; tries++) {
            if (Math.abs(pickX - cabCat.x) >= 32) break;
            pickX = minPX + Math.random() * (maxPX - minPX);
          }
        }
        cabCat.pounceTargetX = Math.max(minPX, Math.min(maxPX, pickX));
        cabCat.pounceMoteSide =
          cabCat.pounceTargetX < 56
            ? 1
            : cabCat.pounceTargetX > cabCat.w - 56
            ? -1
            : Math.random() < 0.5
            ? -1
            : 1;
        cabCat.pounceBackView = Math.random() < 0.5;
        cabCat.pounceRunTime = 0;
        cabCat.ptrActive = false;
        cabCat.watchMix = 0;
        cabCat.watchDir = 0;
        cabCat.watchY = 0;
        cabCat.timer = 0;
        cabCat.mood = "normal";
        cabCat.phase = Math.abs(cabCat.pounceTargetX - cabCat.x) > 10 ? "toPounce" : "pounceDust";
      }
    }

    // 5. Biểu cảm rảnh: giữ nghỉ "normal" lâu hơn giữa mỗi lần đổi biểu cảm, giữ nguyên số lượng hạt tim & sao!
    if (cabCat.phase === "sit" && cabCat.dizzyTimer <= 0 && !isSpinActive && !cabCat.ptrActive) {
      cabCat.moodTimer -= dt;
      if (cabCat.moodTimer <= 0) {
        if (cabCat.mood !== "normal") {
          cabCat.mood = "normal";
          cabCat.lookDir = 0;
          cabCat.moodTimer = 5.5 + Math.random() * 4.5;
        } else {
          const moods = cabinetIsOpen
            ? ["love", "sparkle", "happy", "curious", "blep"]
            : ["sparkle", "love", "happy", "curious", "blep", "sleepy"];
          const nextMood = moods[Math.floor(Math.random() * moods.length)];
          cabCat.mood = nextMood;
          cabCat.lookDir = nextMood === "curious" ? (Math.random() < 0.5 ? -1 : 1) : 0;
          cabCat.moodTimer = 2.5 + Math.random() * 1.9;
          cabCat.fxCD = 0.45;
          if (nextMood === "love") {
            spawnCabCatParticle("heart", cabCat.x, 14, { vx: 0, vy: -14, life: 0.92, size: 4.8 });
          } else if (nextMood === "sparkle") {
            spawnCabCatParticle("star", cabCat.x - 15, 16, { vx: -6, vy: -11, life: 0.85, size: 3.9 });
            spawnCabCatParticle("star", cabCat.x + 15, 15, { vx: 6, vy: -13, life: 0.9, size: 4.4 });
          } else if (nextMood === "happy") {
            spawnCabCatParticle("note", cabCat.x + 14, 17, { vx: 7, vy: -13, life: 0.95, text: "♪", color: "#FF7B89" });
            spawnCabCatParticle("star", cabCat.x - 14, 16, { vx: -5, vy: -11, life: 0.82, size: 3.7 });
          } else if (nextMood === "blep") {
            spawnCabCatParticle("star", cabCat.x + 14, 16, { vx: 5, vy: -10, life: 0.8, size: 3.6 });
          }
        }
      }
      cabCat.fxCD -= dt;
      if (cabCat.fxCD <= 0) {
        if (cabCat.mood === "love") {
          cabCat.fxCD = 0.55;
          spawnCabCatParticle("heart", cabCat.x + (Math.random() - 0.5) * 18, 15, { vx: (Math.random() - 0.5) * 9, vy: -14, life: 0.85, size: 4.3 });
        } else if (cabCat.mood === "sparkle") {
          cabCat.fxCD = 0.52;
          spawnCabCatParticle("star", cabCat.x + (Math.random() - 0.5) * 24, 17, { vx: (Math.random() - 0.5) * 8, vy: -11, life: 0.82, size: 3.9 });
        } else if (cabCat.mood === "happy") {
          cabCat.fxCD = 0.56;
          if (Math.random() < 0.62) {
            spawnCabCatParticle("note", cabCat.x + (Math.random() > 0.5 ? 14 : -14), 17, { vx: (Math.random() - 0.5) * 8, vy: -12, life: 0.88, text: "♪", color: "#FF7B89" });
          } else {
            spawnCabCatParticle("star", cabCat.x + (Math.random() - 0.5) * 22, 16, { vx: (Math.random() - 0.5) * 7, vy: -11, life: 0.82, size: 3.7 });
          }
        } else if (cabCat.mood === "proud") {
          cabCat.fxCD = 0.48;
          spawnCabCatParticle(Math.random() < 0.55 ? "star" : "heart", cabCat.x + (Math.random() - 0.5) * 20, 16, { vx: (Math.random() - 0.5) * 8, vy: -13, life: 0.85, size: 4.1 });
        } else {
          cabCat.fxCD = 0.4;
        }
      }
    }
  } else if (cabCat.phase === "sit" && (cabCat.isPetting || cabCat.bellyTimer > 0)) {
    cabCat.fxCD -= dt;
    if (cabCat.fxCD <= 0) {
      if (cabCat.isPetting) {
        cabCat.fxCD = 0.32;
        spawnCabCatParticle(Math.random() < 0.72 ? "heart" : "star", cabCat.x + (Math.random() - 0.5) * 20, 15, {
          vx: (Math.random() - 0.5) * 11,
          vy: -14,
          life: 0.86,
          size: 4.4,
        });
      } else {
        cabCat.fxCD = 0.46;
        if (Math.random() < 0.65) {
          spawnCabCatParticle("heart", cabCat.x + (Math.random() - 0.5) * 22, 16, { vx: (Math.random() - 0.5) * 10, vy: -14, life: 0.88, size: 4.3 });
        } else {
          spawnCabCatParticle("star", cabCat.x + (Math.random() - 0.5) * 24, 17, { vx: (Math.random() - 0.5) * 8, vy: -12, life: 0.82, size: 3.8 });
        }
      }
    }
  } else if (cabCat.phase === "closeRest") {
    cabCat.mood = "proud";
    cabCat.moodTimer = 2.6;
  } else if (cabCat.phase === "openAct") {
    cabCat.mood = "sparkle";
    cabCat.moodTimer = 3.0;
  }

  const homeX = cabCat.w - 44;
  const pawReachX = 19; // Khớp đúng đầu bàn tay phải khi nghiêng người kéo (-0.18 rad)
  const grabX = cabCat.w - pawReachX; // Đứng sát mép phải sao cho tay vừa chạm đúng mép cửa ở W
  const pullEndX = cabCat.w * 0.5 - pawReachX; // Kéo đến khi bàn tay phải (x + pawReachX) chạm đúng tâm W/2
  const midX = cabCat.w * 0.5;
  const runSpeed = Math.max(190, cabCat.w * 0.56);
  const pullSpeed = Math.max(112, cabCat.w * 0.30);

  const stepCabGait = (inc) => {
    const prev = Math.floor(cabCat.gait / 2.6);
    cabCat.gait += inc;
    if (Math.floor(cabCat.gait / 2.6) > prev) {
      SFX.catRunStep(false);
    }
  };

  if (cabCat.phase === "sit" && !cabCat.isPetting && cabCat.bellyTimer <= 0 && Math.abs(cabCat.x - homeX) > 6) {
    cabCat.phase = "return";
    cabCat.timer = 0;
  }

  if (cabCat.phase === "knockStartle") {
    cabCat.timer += dt;
    if (cabCat.timer >= 0.36) {
      cabCat.phase = "toCenter";
      cabCat.timer = 0;
      SFX.catStep(false);
    }
  } else if (cabCat.phase === "toWipe") {
    const dx = cabCat.wipeTargetX - cabCat.x;
    cabCat.dir = dx >= 0 ? 1 : -1;
    const step = runSpeed * 0.72 * dt;
    stepCabGait(dt * 14);
    if (Math.abs(dx) <= step) {
      cabCat.x = cabCat.wipeTargetX;
      cabCat.phase = "wiping";
      cabCat.timer = 0;
      cabCat.wipeDuration = 1.95;
      cabCat.wipeSqueakCount = 0;
    } else {
      cabCat.x += cabCat.dir * step;
    }
  } else if (cabCat.phase === "wiping") {
    cabCat.timer += dt;
    const ws = cabCat.wipeSide || 1;
    const wyOff = cabCat.wipeYOff || 0;
    if (cabCat.wipeSqueakCount === 0 && cabCat.timer >= 0.34) {
      cabCat.wipeSqueakCount = 1;
      if (typeof SFX.catGlassSqueak === "function") SFX.catGlassSqueak();
      spawnCabCatParticle("glint", cabCat.x + ws * 13, 25 + wyOff, { vx: 0, vy: -3, life: 0.55, size: 4.5 });
    } else if (cabCat.wipeSqueakCount === 1 && cabCat.timer >= 1.15) {
      cabCat.wipeSqueakCount = 2;
      if (typeof SFX.catGlassSqueak === "function") SFX.catGlassSqueak();
      spawnCabCatParticle("glint", cabCat.x + ws * 16, 29 + wyOff, { vx: 0, vy: -3, life: 0.55, size: 4.2 });
    }
    if (cabCat.timer >= cabCat.wipeDuration) {
      spawnCabCatParticle("star", cabCat.x - 13, 15, { vx: -7, vy: -12, life: 0.85, size: 4.0 });
      spawnCabCatParticle("star", cabCat.x + 15, 14, { vx: 7, vy: -13, life: 0.88, size: 4.3 });
      cabCat.mood = "proud";
      cabCat.moodTimer = 2.6;
      cabCat.phase = "return";
      cabCat.timer = 0;
    }
  } else if (cabCat.phase === "toPounce") {
    cabCat.watchMix = 0;
    cabCat.watchDir = 0;
    cabCat.watchY = 0;
    cabCat.pounceRunTime += dt;
    const dx = cabCat.pounceTargetX - cabCat.x;
    cabCat.dir = dx >= 0 ? 1 : -1;
    const step = runSpeed * 0.92 * dt;
    stepCabGait(dt * 17);
    if (Math.abs(dx) <= step) {
      cabCat.x = cabCat.pounceTargetX;
      cabCat.phase = "pounceDust";
      cabCat.timer = 0;
    } else {
      cabCat.x += cabCat.dir * step;
    }
  } else if (cabCat.phase === "pounceDust") {
    cabCat.watchMix = 0;
    cabCat.watchDir = 0;
    cabCat.watchY = 0;
    const prevT = cabCat.timer;
    cabCat.timer += dt;
    if (prevT < 0.44 && cabCat.timer >= 0.44) {
      SFX.catStep(false);
    }
    if (prevT < 0.62 && cabCat.timer >= 0.62) {
      const mSide = cabCat.pounceMoteSide || -1;
      spawnCabCatParticle("star", cabCat.x + mSide * 16, 14, { vx: mSide * 14, vy: -16, life: 0.72, size: 3.5 });
    }
    if (cabCat.timer >= 1.55) {
      cabCat.timer = 0;
      cabCat.mood = "blep";
      cabCat.moodTimer = 1.6;
      cabCat.phase = Math.abs(cabCat.x - homeX) > 10 ? "return" : "sit";
    }
  } else if (cabCat.phase === "toCenter") {
    const dx = midX - cabCat.x;
    cabCat.dir = dx >= 0 ? 1 : -1;
    const step = runSpeed * dt;
    stepCabGait(dt * 18);
    if (Math.abs(dx) <= step) {
      cabCat.x = midX;
      cabCat.phase = "openAct";
      cabCat.timer = 0;
    } else {
      cabCat.x += cabCat.dir * step;
    }
  } else if (cabCat.phase === "openAct") {
    cabCat.timer += dt;
    if (!cabCat.acted && cabCat.timer >= 0.16) {
      fireCabCatCallbackOnce();
      spawnCabCatParticle("star", cabCat.x - 16, 15, { vx: -12, vy: -14, life: 0.9, size: 4.5 });
      spawnCabCatParticle("star", cabCat.x + 16, 15, { vx: 12, vy: -14, life: 0.9, size: 4.5 });
      spawnCabCatParticle("heart", cabCat.x, 12, { vx: 0, vy: -16, life: 0.95, size: 4.8 });
    }
    if (cabCat.timer >= 0.46) {
      cabCat.phase = "return";
      cabCat.timer = 0;
    }
  } else if (cabCat.phase === "toRightEdge") {
    // BƯỚC 1: Đi sang bên phải để lấy cánh cửa kính
    const dx = grabX - cabCat.x;
    cabCat.dir = dx >= 0 ? 1 : -1;
    const step = runSpeed * dt;
    stepCabGait(dt * 18, true);
    if (Math.abs(dx) <= step) {
      cabCat.x = grabX;
      cabCat.dir = 1;
      cabCat.phase = "grabPause";
      cabCat.timer = 0;
    } else {
      cabCat.x += cabCat.dir * step;
    }
  } else if (cabCat.phase === "grabPause") {
    // BƯỚC 2: Vươn tay bám khít đúng mép cánh cửa kính ở vách phải rồi bắt đầu kéo
    cabCat.timer += dt;
    const p = Math.min(1, cabCat.timer / 0.18);
    const edgeAng = getCabinetEdgeAngleDeg();
    setDoorAngleDeg(edgeAng + 4 * (1 - p));
    if (cabCat.timer >= 0.18) {
      setDoorAngleDeg(edgeAng);
      cabCat.phase = "pullClose";
      cabCat.timer = 0;
      cabCat.sweatCD = 0.15;
      SFX.catMeow("effort");
    }
  } else if (cabCat.phase === "pullClose") {
    // BƯỚC 3: Kéo cánh tủ từ mép phải về giữa bằng 1 tay — cánh cửa bám chặt đúng tọa độ bàn tay!
    cabCat.timer += dt;
    cabCat.dir = -1;
    const tugFactor = 0.72 + Math.abs(Math.sin(cabCat.timer * 7.5)) * 0.56;
    const step = pullSpeed * tugFactor * dt;
    stepCabGait(dt * 12, false);
    cabCat.sweatCD -= dt;
    if (cabCat.sweatCD <= 0) {
      cabCat.sweatCD = 0.42;
      spawnCabCatParticle("sweat", cabCat.x - 12, 22, { vx: -16, vy: -24, life: 0.58, size: 2.5 });
    }

    if (cabCat.x - step <= pullEndX) {
      cabCat.x = pullEndX;
      setDoorAngleDeg(0);
      fireCabCatCallbackOnce();
      cabCat.phase = "closeRest";
      cabCat.timer = 0;
      spawnCabCatParticle("star", cabCat.x - 14, 15, { vx: -9, vy: -13, life: 0.88, size: 4.2 });
      spawnCabCatParticle("heart", cabCat.x + 12, 13, { vx: 8, vy: -15, life: 0.92, size: 4.5 });
    } else {
      cabCat.x -= step;
      setDoorAngleFromHand(cabCat.x + pawReachX);
    }
  } else if (cabCat.phase === "closeRest") {
    cabCat.timer += dt;
    if (cabCat.timer >= 0.22) {
      cabCat.phase = "return";
      cabCat.timer = 0;
    }
  } else if (cabCat.phase === "return") {
    const dx = homeX - cabCat.x;
    cabCat.dir = dx >= 0 ? 1 : -1;
    const step = runSpeed * 0.94 * dt;
    stepCabGait(dt * 16, true);
    if (Math.abs(dx) <= step) {
      cabCat.x = homeX;
      cabCat.dir = -1;
      cabCat.phase = "sit";
      cabCat.timer = 0;
    } else {
      cabCat.x += cabCat.dir * step;
    }
  }

  syncCabinetCatHit();

  ctx.setTransform(cabCat.dpr, 0, 0, cabCat.dpr, 0, 0);
  ctx.clearRect(0, 0, cabCat.w, cabCat.h);

  const palNow = (typeof CAT_COLORS !== "undefined" && typeof getNoriColorKey === "function" && CAT_COLORS[getNoriColorKey()]) || {
    body: "#59CBF0",
    belly: "#FFFFFF",
    ink: "#363740",
    eye: "#2C2D35",
    eyeShine: "#FFFFFF",
    mouthLine: "#2C2D35",
    pink: "#FF7B89",
    cheek: "#FF9AA6",
    isBlack: false,
  };
  const outlineNow = (typeof isDarkTheme === "function" && isDarkTheme() && palNow.inkDark) ? palNow.inkDark : palNow.ink;

  // Bụi chạy nhẹ phía sau khi Nori chạy mở/đóng tủ hoặc đi lau kính
  if (cabCat.phase === "toCenter" || cabCat.phase === "toRightEdge" || cabCat.phase === "return" || cabCat.phase === "toWipe" || cabCat.phase === "toPounce") {
    cabCat.dustCD -= dt;
    if (cabCat.dustCD <= 0) {
      cabCat.dustCD = 0.14;
      spawnCabCatParticle("dust", cabCat.x - cabCat.dir * 14, cabCat.h - 5, {
        vx: -cabCat.dir * (18 + Math.random() * 10),
        vy: -6 - Math.random() * 5,
        life: 0.34,
        size: 2.3 + Math.random() * 1.1,
      });
    }
  }

  drawCabCatParticles(ctx, outlineNow, true);

  // Đang xoa đầu -> bê nguyên nhịp lắc lư hưởng thụ + tim/sao viền nét y hệt con kệ sách
  if (cabCat.phase === "sit" && cabCat.isPetting && typeof drawExactNoriBase === "function") {
    const petSq = -0.1 + Math.sin(cabCat.clock * 3.0) * 0.022;
    const petTilt = Math.sin(cabCat.clock * 6.8) * 0.055;
    drawExactNoriBase(ctx, {
      x: cabCat.x,
      y: cabCat.h - 4,
      faceDir: 0,
      squash: petSq,
      tilt: petTilt,
      earDroop: 0.22,
      showShadow: true,
      faceDraw: drawPettingHappyFace,
    });
    drawCabCatParticles(ctx, outlineNow, false);
    return;
  }
  if (cabCat.phase === "sit" && cabCat.bellyTimer > 0 && typeof drawExactBellyUpNori === "function") {
    drawExactBellyUpNori(ctx, {
      x: cabCat.x,
      y: cabCat.h - 4,
      clock: cabCat.clock,
      isPetting: false,
    });
    drawCabCatParticles(ctx, outlineNow, false);
    return;
  }

  // Sau 23h: Bé mèo quản gia nằm ngủ dẹt đội mũ ngủ y hệt tab Tủ sách (chạm vào vẫn dậy mở/đóng tủ bình thường!)
  if (
    cabCat.phase === "sit" &&
    typeof isLateNightHour === "function" &&
    isLateNightHour() &&
    typeof drawExactSleepingNori === "function"
  ) {
    drawExactSleepingNori(ctx, {
      x: cabCat.x,
      y: cabCat.h - 4,
      clock: cabCat.clock,
      showShadow: true,
      zColor: "255, 245, 220",
    });
    return;
  }

  const pal = palNow;
  const outlineCol = outlineNow;
  const groundY = cabCat.h - 4;
  const isRunning = cabCat.phase === "toCenter" || cabCat.phase === "toRightEdge" || cabCat.phase === "return" || cabCat.phase === "toWipe" || cabCat.phase === "toPounce";
  const isOpening = cabCat.phase === "openAct";
  const isGrabbing = cabCat.phase === "grabPause";
  const isPulling = cabCat.phase === "pullClose";
  const isWiping = cabCat.phase === "wiping";
  const isPouncing = cabCat.phase === "pounceDust";
  const isPounceBack = isPouncing && Boolean(cabCat.pounceBackView);
  const isStartled = cabCat.phase === "knockStartle";
  const isDizzy = cabCat.phase === "sit" && cabCat.dizzyTimer > 0;
  const isDizzyShake = isDizzy && cabCat.dizzyTimer <= 0.36;

  // Nhịp vồ bụi sáng (0..0.44 thu mình, 0.44..0.92 nhảy vồ, 0.92..1.55 đáp xuống tỉnh bơ)
  const pT = isPouncing ? cabCat.timer : 0;
  const pCrouch = isPouncing && pT < 0.44 ? Math.min(1, pT / 0.22) : 0;
  const pJump = isPouncing && pT >= 0.44 && pT <= 0.92 ? Math.sin(((pT - 0.44) / 0.48) * Math.PI) : 0;
  const pLand = isPouncing && pT > 0.92 && pT < 1.18 ? Math.sin(((pT - 0.92) / 0.26) * Math.PI) : 0;
  const startleHop = isStartled ? Math.sin(Math.min(1, cabCat.timer / 0.30) * Math.PI) * 8.2 : 0;
  const evalNodHop = cabCat.phase === "sit" && cabCat.evalNod > 0 ? Math.sin((cabCat.evalNod / 0.34) * Math.PI) * 2.2 : 0;

  const pullShake = isPulling
    ? Math.sin(cabCat.timer * 44) * 0.65
    : isDizzyShake
    ? Math.sin(cabCat.dizzyTimer * 56) * 2.1
    : pCrouch > 0
    ? Math.sin(pT * 30) * 0.9 * pCrouch
    : 0;
  const bounce = isRunning
    ? Math.abs(Math.sin(cabCat.gait)) * 2.2
    : isOpening
    ? Math.sin(Math.min(1, cabCat.timer / 0.35) * Math.PI) * 2.2
    : isPulling
    ? Math.abs(Math.sin(cabCat.gait)) * 1.0
    : isStartled
    ? startleHop
    : isPouncing
    ? pJump * 12.2
    : isWiping
    ? Math.abs(Math.sin(cabCat.timer * 9.5)) * 0.7
    : evalNodHop + Math.sin(cabCat.clock * 2.8) * 0.4;
  const grabP = isGrabbing ? Math.min(1, cabCat.timer / 0.18) : 0;
  const tilt = isRunning
    ? cabCat.dir * 0.07
    : isPulling
    ? -0.18
    : isGrabbing
    ? -0.18 * grabP
    : isWiping
    ? Math.sin(cabCat.timer * 9.5) * 0.075
    : isPouncing
    ? (pJump > 0 ? (cabCat.pounceMoteSide || -1) * 0.14 * pJump : 0)
    : isDizzy && !isDizzyShake
    ? Math.sin(cabCat.clock * 12) * 0.12
    : cabCat.phase === "sit" && cabCat.watchMix > 0.05
    ? cabCat.watchDir * 0.09 * cabCat.watchMix
    : 0;
  const cabSquash = isPouncing
    ? -0.15 * pCrouch + 0.12 * pJump - 0.14 * pLand
    : isStartled
    ? Math.sin(Math.min(1, cabCat.timer / 0.30) * Math.PI) * 0.12
    : 0;

  // Đo chính xác vị trí mép cánh cửa kính phải đang hiển thị thực tế để khóa bàn tay Nori bám khít 100% (không lệch trên mọi màn hình!)
  let realDoorEdgeX = cabCat.x + pawReachX;
  if ((isGrabbing || isPulling) && cabCat.doorR && cabCat.canvas) {
    const cRect = cabCat.canvas.getBoundingClientRect();
    const dRect = cabCat.doorR.getBoundingClientRect();
    if (cRect.width > 40 && dRect.width > 0.5) {
      const measured = dRect.left - cRect.left;
      if (measured >= cabCat.w * 0.45 && measured <= cabCat.w + 4) {
        realDoorEdgeX = Math.max(cabCat.w * 0.5, Math.min(cabCat.w - 0.5, measured));
      }
    }
  }

  ctx.save();
  ctx.translate(cabCat.x + pullShake, groundY - bounce);
  ctx.rotate(tilt);
  if (cabSquash !== 0) {
    ctx.scale(1 - cabSquash * 0.72, 1 + cabSquash);
  }
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Bóng mờ dưới chân trên thanh gỗ
  ctx.fillStyle = "rgba(0,0,0,0.34)";
  ctx.beginPath();
  ctx.ellipse(0, 1.5 + bounce * 0.35, isRunning || isPulling ? 15.5 : 16.5, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // TỶ LỆ, TAI, VÒNG LÔNG BỤNG & MẮT BÊ NGUYÊN 100% TỪ CON MÈO BÊN TỦ SÁCH!
  const rx = isRunning || isPulling ? 17.6 : 16.6;
  const ry = isOpening ? 10.2 : isPulling ? 9.5 : 9.7;
  const watchEar = cabCat.phase === "sit" && !isDizzy && cabCat.watchMix > 0.05
    ? (cabCat.watchY > 0 ? cabCat.watchY * 0.14 : cabCat.watchY * 0.05) * cabCat.watchMix
    : 0;
  const earDroop = isPulling ? 0.35 : isDizzy ? 0.30 : isStartled ? -0.14 : isRunning ? 0.18 : watchEar;

  const traceBody = () => {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(rx * 0.9, 0, rx * 1.12, -ry * 0.24, rx * 1.02, -ry * 0.96);
    ctx.bezierCurveTo(rx * 0.92, -ry * 1.66, rx * 0.55, -ry * 1.92, 0, -ry * 1.92);
    ctx.bezierCurveTo(-rx * 0.55, -ry * 1.92, -rx * 0.92, -ry * 1.66, -rx * 1.02, -ry * 0.96);
    ctx.bezierCurveTo(-rx * 1.12, -ry * 0.24, -rx * 0.9, 0, 0, 0);
    ctx.closePath();
  };

  const traceEar = (side) => {
    const bx1 = side * rx * 0.2;
    const bx2 = side * rx * 0.86;
    const by1 = -ry * 1.64;
    const by2 = -ry * 1.16;
    const tx = side * rx * (0.64 + earDroop * 0.12);
    const ty = -ry * 2.38 + earDroop * 4.0;
    ctx.beginPath();
    ctx.moveTo(bx1, by1);
    ctx.quadraticCurveTo(side * rx * 0.42, ty - 0.5, tx, ty);
    ctx.quadraticCurveTo(side * rx * 0.92, ty + 1.3, bx2, by2);
    ctx.closePath();
  };

  const paintPass = (mode) => {
    const apply = () => {
      if (mode === "outline") {
        ctx.fillStyle = outlineCol;
        ctx.strokeStyle = outlineCol;
        ctx.lineWidth = 4.2;
        ctx.stroke();
        ctx.fill();
      } else {
        ctx.fillStyle = pal.body;
        ctx.fill();
      }
    };

    traceEar(-1);
    apply();
    traceEar(1);
    apply();

    if (isRunning) {
      const s1 = Math.sin(cabCat.gait) * 2.2;
      const s2 = Math.sin(cabCat.gait + Math.PI) * 2.2;
      [
        { x: -9.2 + s1 * 0.55, y: -0.9 - Math.max(0, s1) * 0.8 },
        { x: -4.4 + s2 * 0.55, y: -0.9 - Math.max(0, s2) * 0.8 },
        { x: 4.4 + s1 * 0.55, y: -0.9 - Math.max(0, s1) * 0.8 },
        { x: 9.2 + s2 * 0.55, y: -0.9 - Math.max(0, s2) * 0.8 },
      ].forEach((p) => {
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, 2.2, 2.7, 0, 0, Math.PI * 2);
        apply();
      });
    } else if (isOpening) {
      const reach = Math.sin(Math.min(1, cabCat.timer / 0.3) * Math.PI) * 3.8;
      [-1, 1].forEach((side) => {
        ctx.save();
        ctx.translate(side * (rx * 0.82 + reach * 0.55), -ry * 1.35 - reach * 0.45);
        ctx.rotate(side * 0.6);
        ctx.beginPath();
        ctx.ellipse(0, 0, 2.3, 3.8, 0, 0, Math.PI * 2);
        apply();
        ctx.restore();
      });
    } else if (isGrabbing || isPulling) {
      // Bàn tay phải khóa chặt đúng tọa độ mép cánh cửa kính thực tế (realDoorEdgeX), tự quy đổi qua góc nghiêng thân!
      const relWx = realDoorEdgeX - (cabCat.x + pullShake);
      const relWy = -12.4;
      const cosNT = Math.cos(-tilt);
      const sinNT = Math.sin(-tilt);
      const localTipX = Math.max(12.0, Math.min(26.5, relWx * cosNT - relWy * sinNT));
      const localTipY = relWx * sinNT + relWy * cosNT;
      const armBaseX = rx * 0.62;
      const armBaseY = -ry * 0.96;
      const armMidX = (armBaseX + localTipX) * 0.5;
      const armMidY = (armBaseY + localTipY) * 0.5;
      const armLen = Math.max(6.2, Math.hypot(localTipX - armBaseX, localTipY - armBaseY));
      const armAng = Math.atan2(localTipY - armBaseY, localTipX - armBaseX);
      ctx.save();
      ctx.translate(armMidX, armMidY);
      ctx.rotate(armAng);
      ctx.beginPath();
      ctx.ellipse(0, 0, Math.max(3.4, armLen * 0.5 - 1.5), 2.55, 0, 0, Math.PI * 2);
      apply();
      ctx.restore();
      // Đủ 4 chân bước ghì nặng y hệt con mèo gốc
      for (let k = 0; k < 4; k++) {
        const frac = (k / 3) * 2 - 1;
        const ph = cabCat.gait + k * 1.45;
        const sx = isPulling ? Math.sin(ph) * 1.8 : 0;
        ctx.beginPath();
        ctx.ellipse(frac * (rx * 0.62) + sx, 0.35, 2.25, 2.75, 0, 0, Math.PI * 2);
        apply();
      }
    } else {
      // ĐỨNG ĐỦ 4 CHÂN Y HỆT CON MÈO GỐC Ở TỦ SÁCH!
      for (let k = 0; k < 4; k++) {
        const frac = (k / 3) * 2 - 1;
        ctx.beginPath();
        ctx.ellipse(frac * (rx * 0.62), 0.35, 2.25, 2.75, 0, 0, Math.PI * 2);
        apply();
      }
      // Tay lau kính lúc tủ đóng (tự xoay trái/phải & tầm cao/thấp theo vị trí ngẫu nhiên)
      if (isWiping) {
        const ws = cabCat.wipeSide || 1;
        const wyOff = cabCat.wipeYOff || 0;
        const scrubX = ws * (rx * 0.76 + Math.cos(cabCat.timer * 10.5) * 4.2);
        const scrubY = -ry * 1.12 + wyOff + Math.sin(cabCat.timer * 10.5) * 2.9;
        ctx.save();
        ctx.translate(scrubX, scrubY);
        ctx.rotate(ws * (0.65 + Math.cos(cabCat.timer * 10.5) * 0.32));
        ctx.beginPath();
        ctx.ellipse(0, 0, 2.35, 4.3, 0, 0, Math.PI * 2);
        apply();
        ctx.restore();
      }
      // Hai tay giơ vồ hạt bụi sáng khi nhảy
      if (isPouncing && pJump > 0.12) {
        const mSide = cabCat.pounceMoteSide || -1;
        const swat = Math.sin(pT * 32) * 1.8;
        ctx.save();
        ctx.translate(mSide * (rx * 0.88), -ry * 1.38 - pJump * 2.5 + swat);
        ctx.rotate(mSide * 0.72);
        ctx.beginPath();
        ctx.ellipse(0, 0, 2.3, 4.4, 0, 0, Math.PI * 2);
        apply();
        ctx.restore();
        ctx.save();
        ctx.translate(-mSide * (rx * 0.72), -ry * 1.12 - pJump * 1.8 - swat);
        ctx.rotate(-mSide * 0.55);
        ctx.beginPath();
        ctx.ellipse(0, 0, 2.15, 3.8, 0, 0, Math.PI * 2);
        apply();
        ctx.restore();
      }
      // Giơ 2 tay vẫy vui vẻ / tung tim y hệt mèo kệ sách!
      if (cabCat.phase === "sit" && !isDizzy && cabCat.watchMix < 0.18 && (cabCat.mood === "love" || cabCat.mood === "happy")) {
        const armWave = Math.sin(cabCat.clock * 16) * 1.6;
        ctx.beginPath();
        ctx.moveTo(-rx * 0.76, -ry * 0.46);
        ctx.quadraticCurveTo(-rx * 1.24, -ry * 0.84 + armWave, -rx * 1.0, -ry * 1.12 + armWave);
        ctx.quadraticCurveTo(-rx * 0.8, -ry * 0.96 + armWave, -rx * 0.66, -ry * 0.6);
        ctx.closePath();
        apply();

        ctx.beginPath();
        ctx.moveTo(rx * 0.76, -ry * 0.46);
        ctx.quadraticCurveTo(rx * 1.24, -ry * 0.84 - armWave, rx * 1.0, -ry * 1.12 - armWave);
        ctx.quadraticCurveTo(rx * 0.8, -ry * 0.96 - armWave, rx * 0.66, -ry * 0.6);
        ctx.closePath();
        apply();
      }
    }

    traceBody();
    apply();
  };

  // Khăn lau kính nằm phía trước mặt Nori (áp sát mặt kính tủ) -> vẽ TRƯỚC thân để Nori quay lưng lại lau siêu tự nhiên!
  if (isWiping) {
    const ws = cabCat.wipeSide || 1;
    const wyOff = cabCat.wipeYOff || 0;
    const clothX = ws * (rx * 0.98 + Math.cos(cabCat.timer * 10.5) * 4.4);
    const clothY = -ry * 1.36 + wyOff + Math.sin(cabCat.timer * 10.5) * 3.0;
    ctx.save();
    ctx.translate(clothX, clothY);
    ctx.rotate(ws * Math.sin(cabCat.timer * 10.5) * 0.28);
    ctx.fillStyle = "#FFF8E4";
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.roundRect(-5.0, -3.6, 10.0, 7.2, 2.2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "#E6B87A";
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-2.7, -1.2);
    ctx.lineTo(2.7, -1.2);
    ctx.moveTo(-2.1, 1.2);
    ctx.lineTo(2.1, 1.2);
    ctx.stroke();
    ctx.restore();
  }

  paintPass("outline");
  paintPass("fill");

  // 2 trái tim nhỏ trên 2 tay khi tung tim ("love") y hệt mèo kệ sách!
  if (cabCat.phase === "sit" && !isDizzy && cabCat.watchMix < 0.18 && cabCat.mood === "love" && typeof drawNoriHeart === "function") {
    const armWave = Math.sin(cabCat.clock * 16) * 1.6;
    const ha = Math.min(1, cabCat.moodTimer * 1.5);
    drawNoriHeart(ctx, -rx * 1.15, -ry * 1.24 + armWave, 3.1, outlineCol, ha);
    drawNoriHeart(ctx, rx * 1.15, -ry * 1.24 - armWave, 3.1, outlineCol, ha);
  }

  if (isOpening || isWiping || isPounceBack) {
    // Quay lưng về phía màn hình (đối diện cửa kính / rình bắt sao) + đuôi nhỏ ngoe nguẩy nhịp nhàng!
    const wag = isOpening
      ? Math.sin(cabCat.timer * 24) * 0.38
      : isPounceBack
      ? (pCrouch > 0 ? Math.sin(pT * 28) * 0.48 : Math.sin(pT * 16) * 0.32)
      : Math.sin(cabCat.timer * 10.5) * 0.32;
    ctx.save();
    ctx.translate(0, -3.2);
    ctx.rotate(wag);
    ctx.fillStyle = pal.body;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.ellipse(0, 1.5, 2.4, 4.1, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    if (isOpening && cabCat.acted) {
      const a = Math.max(0, 1 - (cabCat.timer - 0.16) / 0.3);
      ctx.strokeStyle = "#FFE8A3";
      ctx.globalAlpha = a;
      ctx.lineWidth = 1.6;
      [-1, 1].forEach((side) => {
        const sx = side * 20;
        const sy = -ry * 1.75;
        ctx.beginPath();
        ctx.moveTo(sx, sy - 4);
        ctx.lineTo(sx, sy + 4);
        ctx.moveTo(sx - 4, sy);
        ctx.lineTo(sx + 4, sy);
        ctx.stroke();
      });
    }
  } else {
    const isSit = cabCat.phase === "sit";
    const mood = cabCat.mood || "normal";
    const isWatching = isSit && !isDizzy && cabCat.watchMix > 0.14;
    const lookX = isRunning
      ? cabCat.dir * 3.4
      : isGrabbing
      ? 3.0
      : isPulling
      ? -3.0
      : isStartled
      ? cabCat.knockLookDir * 3.2
      : isPouncing
      ? (pT < 0.95 ? (cabCat.pounceMoteSide || -1) * 2.8 : 0)
      : isSit && cabCat.watchMix > 0.05
      ? cabCat.watchDir * 3.5 * cabCat.watchMix
      : isSit && mood === "curious"
      ? cabCat.lookDir * 2.4
      : 0;
    const lookY = isPouncing && pT < 0.92
      ? -1.6 - pJump * 0.8
      : isSit && cabCat.watchMix > 0.05
      ? cabCat.watchY * 2.6 * cabCat.watchMix
      : 0;

    // VÒNG LÔNG BỤNG KHÁC MÀU Y HỆT BÊN TỦ SÁCH (vòng cung gọn dưới bụng, y = 1.5)
    ctx.save();
    traceBody();
    ctx.clip();
    ctx.fillStyle = pal.belly;
    ctx.beginPath();
    ctx.ellipse(lookX * 0.55, 1.5, rx * 0.46, ry * 0.68, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // KHUÔN MẶT Y HỆT BÊN TỦ SÁCH (faceY = -ry * 1.14)
    ctx.save();
    ctx.translate(lookX, -ry * 1.14 + lookY);

    // Má hồng ửng nhẹ
    ctx.fillStyle = pal.cheek;
    ctx.globalAlpha = isPulling ? 0.85 : 0.48;
    ctx.beginPath();
    ctx.ellipse(-8.4, 1.6, isPulling ? 2.4 : 2.0, 1.2, 0, 0, Math.PI * 2);
    ctx.ellipse(8.4, 1.6, isPulling ? 2.4 : 2.0, 1.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.strokeStyle = pal.mouthLine;
    ctx.fillStyle = pal.eye;
    ctx.lineWidth = 1.65;

    if (cabCat.isPetting) {
      drawPettingHappyFace(ctx, pal);
    } else if (isStartled) {
      // GIẬT MÌNH KHI NGƯỜI DÙNG GÕ KÍNH: mắt tròn mở to + miệng 'o' ngỡ ngàng!
      [-5.8, 5.8].forEach((ex) => {
        ctx.fillStyle = pal.isBlack ? "#FFFDF7" : pal.eye;
        ctx.beginPath();
        ctx.ellipse(ex, -0.4, 2.35, 2.65, 0, 0, Math.PI * 2);
        ctx.fill();
        if (pal.isBlack) {
          ctx.fillStyle = "#1D1F28";
          ctx.beginPath();
          ctx.ellipse(ex + cabCat.knockLookDir * 0.35, -0.4, 1.45, 1.65, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath();
        ctx.arc(ex - 0.75, -1.25, 0.9, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.fillStyle = pal.pink || "#FF7B89";
      ctx.strokeStyle = pal.mouthLine;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(0, 2.0, 2.1, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (isDizzy) {
      // CHÓNG MẶT KHI XOAY QUẢ CẦU 3D QUÁ NHANH: mắt xoáy @_@ rồi lắc đầu > < tỉnh lại!
      ctx.strokeStyle = pal.mouthLine;
      if (isDizzyShake) {
        ctx.lineWidth = 1.75;
        ctx.beginPath();
        ctx.moveTo(-7.4, -1.6); ctx.lineTo(-4.4, -0.1); ctx.lineTo(-7.4, 1.4);
        ctx.moveTo(7.4, -1.6); ctx.lineTo(4.4, -0.1); ctx.lineTo(7.4, 1.4);
        ctx.stroke();
      } else {
        const spinA = cabCat.clock * 12;
        [-5.8, 5.8].forEach((ex, idx) => {
          ctx.save();
          ctx.translate(ex, -0.2);
          ctx.rotate(idx === 0 ? spinA : -spinA);
          ctx.lineWidth = 1.35;
          ctx.beginPath();
          for (let a = 0; a <= Math.PI * 3.1; a += 0.35) {
            const rr = 0.28 + (a / (Math.PI * 3.1)) * 2.15;
            const px = Math.cos(a) * rr;
            const py = Math.sin(a) * rr;
            if (a === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
          ctx.restore();
        });
      }
      ctx.lineWidth = 1.45;
      ctx.beginPath();
      ctx.moveTo(-3.0, 2.1);
      ctx.quadraticCurveTo(-1.5, 1.0, 0, 2.0);
      ctx.quadraticCurveTo(1.5, 3.0, 3.0, 1.9);
      ctx.stroke();
    } else if (isPouncing && pT < 0.95) {
      // SĂN HẠT BỤI SÁNG: mắt mở to long lanh tập trung + miệng w nhỏ
      const mSide = cabCat.pounceMoteSide || -1;
      [-5.8, 5.8].forEach((ex) => {
        const ey = -0.35;
        if (pal.isBlack) {
          ctx.fillStyle = "#FFFDF7";
          ctx.beginPath();
          ctx.ellipse(ex, ey, 2.4, 2.65, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#1D1F28";
          ctx.beginPath();
          ctx.ellipse(ex + mSide * 0.45, ey - 0.3, 1.5, 1.68, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = pal.eye;
          ctx.beginPath();
          ctx.ellipse(ex, ey, 2.35, 2.6, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath();
        ctx.arc(ex - 0.7, ey - 0.9, 0.92, 0, Math.PI * 2);
        ctx.arc(ex + 0.65, ey + 0.7, 0.45, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.strokeStyle = pal.mouthLine;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-2.4, 0.8);
      ctx.quadraticCurveTo(-1.2, 2.4, 0, 1.1);
      ctx.quadraticCurveTo(1.2, 2.4, 2.4, 0.8);
      ctx.stroke();
    } else if (isPulling) {
      // BIỂU CẢM GỒNG KÉO NẶNG RÕ NÉT
      ctx.beginPath();
      ctx.moveTo(-7.6, -2.0);
      ctx.lineTo(-4.4, -0.3);
      ctx.lineTo(-7.6, 1.4);
      ctx.moveTo(7.6, -2.0);
      ctx.lineTo(4.4, -0.3);
      ctx.lineTo(7.6, 1.4);
      ctx.stroke();

      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-3.1, 2.2);
      ctx.quadraticCurveTo(-1.5, 0.8, 0, 2.0);
      ctx.quadraticCurveTo(1.5, 3.2, 3.1, 1.8);
      ctx.stroke();

      const swY = -5.8 + ((cabCat.timer * 9) % 4.5);
      ctx.fillStyle = "#6ED0FF";
      ctx.strokeStyle = "#266899";
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(-11.2, swY - 3.0);
      ctx.quadraticCurveTo(-13.6, swY + 1.2, -11.2, swY + 2.4);
      ctx.quadraticCurveTo(-8.8, swY + 1.2, -11.2, swY - 3.0);
      ctx.fill();
      ctx.stroke();
    } else if (cabCat.blinkDur > 0) {
      ctx.strokeStyle = pal.mouthLine;
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(-7.4, 0);
      ctx.lineTo(-4.2, 0);
      ctx.moveTo(4.2, 0);
      ctx.lineTo(7.4, 0);
      ctx.stroke();
      ctx.lineWidth = 1.55;
      ctx.beginPath();
      ctx.moveTo(-2.85, 0.6);
      ctx.quadraticCurveTo(-1.425, 2.7, 0, 1.0);
      ctx.quadraticCurveTo(1.425, 2.7, 2.85, 0.6);
      ctx.stroke();
    } else if (isSit && !isWatching && mood === "love") {
      // TUNG TIM: mắt > < cười tít + miệng cười hồng rạng rỡ y hệt mèo kệ sách!
      ctx.strokeStyle = pal.mouthLine;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-7.6, -1.8);
      ctx.lineTo(-4.8, -0.1);
      ctx.lineTo(-7.6, 1.6);
      ctx.moveTo(7.6, -1.8);
      ctx.lineTo(4.8, -0.1);
      ctx.lineTo(7.6, 1.6);
      ctx.stroke();

      ctx.fillStyle = pal.pink || "#FF7B89";
      ctx.strokeStyle = pal.mouthLine;
      ctx.lineWidth = 1.45;
      ctx.beginPath();
      ctx.moveTo(-3.0, 0.2);
      ctx.quadraticCurveTo(-1.5, 2.0, 0, 0.3);
      ctx.quadraticCurveTo(1.5, 2.0, 3.0, 0.2);
      ctx.bezierCurveTo(2.8, 4.6, -2.8, 4.6, -3.0, 0.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (isSit && !isWatching && mood === "blep") {
      // LÈ LƯỠI NHÁY MẮT (> o) y hệt mèo kệ sách!
      ctx.strokeStyle = pal.mouthLine;
      ctx.lineWidth = 1.75;
      ctx.beginPath();
      ctx.moveTo(-7.4, -1.4);
      ctx.lineTo(-4.7, -0.1);
      ctx.lineTo(-7.4, 1.2);
      ctx.stroke();

      if (pal.isBlack) {
        ctx.fillStyle = "#FFFDF7";
        ctx.beginPath();
        ctx.ellipse(5.8, -0.2, 2.15, 2.4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#1D1F28";
        ctx.beginPath();
        ctx.ellipse(5.8, -0.2, 1.33, 1.56, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath();
        ctx.arc(5.1, -0.98, 0.65, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = pal.eye;
        ctx.beginPath();
        ctx.ellipse(5.8, -0.2, 2.05, 2.3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = pal.eyeShine || "#FFFFFF";
        ctx.beginPath();
        ctx.arc(5.14, -0.98, 0.65, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.strokeStyle = pal.mouthLine;
      ctx.lineWidth = 1.55;
      ctx.beginPath();
      ctx.moveTo(-2.8, 0.45);
      ctx.quadraticCurveTo(-1.4, 2.55, 0, 0.85);
      ctx.quadraticCurveTo(1.4, 2.55, 2.8, 0.45);
      ctx.stroke();

      const lick = Math.sin(cabCat.clock * 14) * 0.4;
      ctx.fillStyle = pal.pink || "#FF7B89";
      ctx.strokeStyle = pal.mouthLine;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.ellipse(2.0 + lick, 2.5, 1.7, 2.0, 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (((isSit && !isWatching) || cabCat.phase === "closeRest") && (mood === "happy" || mood === "proud")) {
      // MẮT CƯỜI VUI VẺ / TỰ HÀO (^ ^) + MIỆNG CƯỜI HÁ NHẸ
      ctx.strokeStyle = pal.mouthLine;
      ctx.lineWidth = 1.85;
      ctx.beginPath();
      ctx.arc(-5.8, 0.6, 2.3, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(5.8, 0.6, 2.3, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();

      ctx.fillStyle = pal.pink || "#FF7B89";
      ctx.beginPath();
      ctx.arc(0, 1.5, 2.1, 0, Math.PI);
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-2.85, 0.8);
      ctx.quadraticCurveTo(-1.425, 2.8, 0, 1.1);
      ctx.quadraticCurveTo(1.425, 2.8, 2.85, 0.8);
      ctx.stroke();
    } else if (isSit && !isWatching && mood === "sleepy") {
      // MẮT LIM DIM + NGÁP NHẸ BUỒN NGỦ
      ctx.strokeStyle = pal.mouthLine;
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.arc(-5.8, -0.4, 2.1, Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(5.8, -0.4, 2.1, Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();

      const yawnR = 1.35 + Math.abs(Math.sin(cabCat.clock * 2.1)) * 0.85;
      ctx.fillStyle = pal.pink || "#FF7B89";
      ctx.beginPath();
      ctx.ellipse(0, 2.1, yawnR * 0.9, yawnR, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 1.3;
      ctx.stroke();
    } else {
      // MẮT TRÒN (đồng bộ di chuyển 2D lên/xuống/trái/phải theo tay người dùng!)
      const isSparkle = (isSit && !isWatching && mood === "sparkle") || isRunning;
      const rX = isSparkle ? 2.2 : 2.05;
      const rY = isSparkle ? 2.45 : 2.3;
      const fDir = isRunning
        ? cabCat.dir
        : isGrabbing
        ? 1
        : isWatching
        ? cabCat.watchDir * cabCat.watchMix
        : (isSit && mood === "curious" ? cabCat.lookDir : 0);
      const fDirY = isWatching ? cabCat.watchY * cabCat.watchMix : 0;
      [-5.8, 5.8].forEach((ex) => {
        const ey = -0.2;
        if (pal.isBlack) {
          ctx.fillStyle = "#FFFDF7";
          ctx.beginPath();
          ctx.ellipse(ex, ey, rX * 1.05, rY * 1.05, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#1D1F28";
          ctx.beginPath();
          ctx.ellipse(ex + fDir * 0.58, ey + fDirY * 0.68, rX * 0.65, rY * 0.68, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#FFFFFF";
          ctx.beginPath();
          ctx.arc(ex - rX * 0.28 + fDir * 0.42, ey - rY * 0.28 + fDirY * 0.52, isSparkle ? 0.85 : 0.65, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const eShiftX = fDir * 0.48;
          const eShiftY = fDirY * 0.65;
          ctx.fillStyle = pal.eye;
          ctx.beginPath();
          ctx.ellipse(ex + eShiftX, ey + eShiftY, rX, rY, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = pal.eyeShine || "#FFFFFF";
          ctx.beginPath();
          ctx.arc(ex + eShiftX - rX * 0.28 + fDir * 0.28, ey + eShiftY - rY * 0.28 + fDirY * 0.34, isSparkle ? 0.85 : 0.65, 0, Math.PI * 2);
          ctx.fill();
          if (isSparkle) {
            ctx.beginPath();
            ctx.arc(ex + eShiftX + rX * 0.28, ey + eShiftY + rY * 0.32, 0.45, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      });

      ctx.strokeStyle = pal.mouthLine;
      ctx.lineWidth = 1.55;
      if (isSit && !isWatching && mood === "curious") {
        // Miệng "o" nhỏ ngơ ngác + dấu ? nhỏ
        ctx.beginPath();
        ctx.arc(0, 1.8, 1.35, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = "#FFE8A3";
        ctx.font = "bold 9px sans-serif";
        ctx.fillText("?", cabCat.lookDir >= 0 ? 11 : -15, -7.5);
      } else {
        ctx.beginPath();
        ctx.moveTo(-2.85, 0.6);
        ctx.quadraticCurveTo(-1.425, 2.7, 0, 1.0);
        ctx.quadraticCurveTo(1.425, 2.7, 2.85, 0.6);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  ctx.restore();

  // 2 ngôi sao vàng xoay vòng trên đầu lúc Nori chóng mặt @_@
  if (isDizzy && !isDizzyShake && typeof drawNoriSparkle === "function") {
    for (let s = 0; s < 2; s++) {
      const ang = cabCat.clock * 7.5 + s * Math.PI;
      const sx = cabCat.x + Math.cos(ang) * 14.5;
      const sy = groundY - 29 + Math.sin(ang) * 3.4;
      drawNoriSparkle(ctx, sx, sy, 3.5 + Math.sin(ang) * 0.6, 0.92);
    }
  }

  // Hạt sao sáng vàng lơ lửng trêu Nori khi chạy tới (toPounce) & lúc vồ sao (pounceDust)
  const isToPounce = cabCat.phase === "toPounce";
  if (isToPounce || (isPouncing && pT < 0.86)) {
    const mSide = cabCat.pounceMoteSide || -1;
    const anchorX = isToPounce ? cabCat.pounceTargetX : cabCat.x;
    let mx = anchorX + mSide * 15 + Math.sin(cabCat.clock * 8) * 2.2;
    let my = isToPounce
      ? 7 + Math.min(1, cabCat.pounceRunTime / 0.55) * 6 + Math.cos(cabCat.clock * 6) * 1.4
      : 13 + Math.min(1, pT / 0.45) * 7 + Math.cos(cabCat.clock * 6) * 1.4;
    let mAlpha = isToPounce
      ? Math.min(0.95, 0.25 + cabCat.pounceRunTime * 2.4)
      : cabCat.pounceRunTime > 0
      ? 0.95
      : Math.min(0.95, 0.25 + pT * 5);
    if (isPouncing && pT > 0.56) {
      const escP = (pT - 0.56) / 0.30;
      mx += mSide * escP * 24;
      my -= escP * 18;
      mAlpha = Math.max(0, 1 - escP);
    }
    if (mAlpha > 0.04) {
      ctx.save();
      ctx.globalAlpha = mAlpha;
      const mg = ctx.createRadialGradient(mx, my, 0.5, mx, my, 7.5);
      mg.addColorStop(0, "rgba(255, 255, 245, 0.98)");
      mg.addColorStop(0.35, "rgba(255, 232, 145, 0.72)");
      mg.addColorStop(1, "rgba(255, 220, 120, 0)");
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.arc(mx, my, 7.5, 0, Math.PI * 2);
      ctx.fill();
      if (typeof drawNoriSparkle === "function") {
        drawNoriSparkle(ctx, mx, my, 3.0, mAlpha);
      }
      ctx.restore();
    }
  }

  drawCabCatParticles(ctx, outlineCol, false);
}

function resumeCabinetOrbitIfVisible() {
  if (cabinetAnimId !== null) return;
  if (!cabinetActiveStage || !cabinetActiveStage.isConnected || !cabinetActiveSpecs.length) return;
  if ((state.merchView || "list") !== "gallery") return;
  if (!isCabinetViewActive()) return;

  const stageEl = cabinetActiveStage;
  const specs = cabinetActiveSpecs;
  cabinetStageW = stageEl.clientWidth || 320;
  cabinetStageH = stageEl.clientHeight || 376;
  cabinetNeedsLayout = true;
  refreshCabinetStaticBg();
  syncCabinetCatSize();
  let lastTs = performance.now();

  const tick = (now) => {
    if (!stageEl.isConnected || !isCabinetViewActive()) {
      cabinetAnimId = null;
      return;
    }
    const isIdleClosed =
      !cabinetIsOpen &&
      !cabinetDragging &&
      !cabinetNeedsLayout &&
      Math.abs(cabinetVelY) < 0.001 &&
      Math.abs(cabinetVelX) < 0.001 &&
      cabCat.phase === "sit" &&
      !cabCat.isPetting &&
      cabCat.bellyTimer <= 0 &&
      cabCat.dizzyTimer <= 0 &&
      cabCat.evalNod <= 0 &&
      !cabCat.ptrActive &&
      cabCat.watchMix < 0.02 &&
      cabCat.mood === "normal" &&
      (!cabCat.particles || cabCat.particles.length === 0);
    if (isIdleClosed && now - lastTs < 48) {
      cabinetAnimId = requestAnimationFrame(tick);
      return;
    }
    const dt = Math.min(0.055, Math.max(0.004, (now - lastTs) / 1000));
    lastTs = now;

    // Chỉ cập nhật 17 thẻ 3D khi đang kéo hoặc có quán tính -> siêu mượt 60fps trên iPhone!
    if (!cabinetDragging && (Math.abs(cabinetVelY) > 0.001 || Math.abs(cabinetVelX) > 0.001)) {
      cabinetRotY += cabinetVelY * dt;
      cabinetRotX = Math.max(-1.18, Math.min(1.18, cabinetRotX + cabinetVelX * dt));
      const damp = Math.exp(-5.6 * dt);
      cabinetVelY *= damp;
      cabinetVelX *= damp;
      if (Math.abs(cabinetVelY) < 0.004) cabinetVelY = 0;
      if (Math.abs(cabinetVelX) < 0.004) cabinetVelX = 0;
      cabinetNeedsLayout = true;
    }

    if (cabinetNeedsLayout) {
      layoutCabinetItems(stageEl, specs);
      cabinetNeedsLayout = false;
    }

    updateAndDrawCabinetDust(dt);
    updateAndDrawCabinetCat(dt);
    cabinetAnimId = requestAnimationFrame(tick);
  };
  cabinetAnimId = requestAnimationFrame(tick);
}

function startCabinetOrbit(stageEl, itemEls) {
  stopCabinetOrbit();
  cabinetActiveStage = null;
  cabinetActiveSpecs = [];
  if (!stageEl || !itemEls.length) return;
  const n = itemEls.length;
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));

  // Xếp các món quà đều quanh mặt cầu 3D (Fibonacci Sphere)
  const specs = itemEls.map((el, i) => {
    let ux = 0;
    let uy = 0;
    let uz = 0.35;
    if (n === 1) {
      ux = 0; uy = 0; uz = 0.35;
    } else if (n === 2) {
      const side = i === 0 ? -1 : 1;
      ux = side * 0.78;
      uy = side * 0.1;
      uz = -side * 0.56;
    } else {
      const y = 1 - ((i + 0.5) * 2) / n;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * i;
      ux = Math.cos(theta) * r;
      uy = y * 0.92;
      uz = Math.sin(theta) * r;
    }
    return {
      el,
      cabKey: el.dataset.cabItem || "",
      itemName: el.dataset.cabName || "",
      groupTitle: el.dataset.cabGroup || "",
      price: Number(el.dataset.cabPrice) || 0,
      qty: Math.max(1, Number(el.dataset.cabQty) || 1),
      status: el.dataset.cabStatus || "Đã có",
      ux,
      uy,
      uz,
      phase: i * 1.15,
      bobFreq: 1.35 + (i % 3) * 0.22,
    };
  });

  cabinetActiveStage = stageEl;
  cabinetActiveSpecs = specs;
  cabinetStageW = stageEl.clientWidth || 320;
  cabinetStageH = stageEl.clientHeight || 376;
  refreshCabinetStaticBg();
  layoutCabinetItems(stageEl, specs);
  cabinetNeedsLayout = false;
  resumeCabinetOrbitIfVisible();
}

document.addEventListener("visibilitychange", () => {
  if (document.hidden) stopCabinetOrbit();
  else resumeCabinetOrbitIfVisible();
});

function findLinkedSeriesForGiftGroup(g) {
  if (!g || !g.title) return null;
  if (typeof findMatchingSeriesByTitle === "function") {
    return findMatchingSeriesByTitle(g.title);
  }
  const clean = normVN(g.title);
  const compact = clean.replace(/\s+/g, "");
  return (state.series || []).find((s) => {
    const st = normVN(s.title);
    return st === clean || st.replace(/\s+/g, "") === compact;
  }) || null;
}

function getGiftGroupCoverSrc(g) {
  if (!g) return "";
  if (g.customCover) {
    const custom = resolveImg(g.cover);
    if (custom) return custom;
  }
  const linked = findLinkedSeriesForGiftGroup(g);
  const seriesCover = linked ? resolveImg(linked.cover) : "";
  if (seriesCover) return seriesCover;
  const ownCover = resolveImg(g.cover);
  if (ownCover) return ownCover;
  const firstGiftImg = (g.gifts || []).find((x) => resolveImg(x.image))?.image || "";
  return resolveImg(firstGiftImg);
}

function getGiftGroupCoverPosY(g) {
  if (!g) return 25;
  if (g.customPosY) return getCoverPosY(g);
  const linked = findLinkedSeriesForGiftGroup(g);
  if (linked && resolveImg(linked.cover)) return getCoverPosY(linked);
  return getCoverPosY(g);
}

function getPinnedGiftHunts() {
  return (state.pinned || []).filter((p) => p && (p.type === "gift" || p.type === "fes"));
}

function getPinnedGiftHuntsForGroup(g) {
  if (!g) return [];
  const linked = findLinkedSeriesForGiftGroup(g);
  const gNorm = normVN(g.title);
  const gComp = gNorm.replace(/\s+/g, "");
  return getPinnedGiftHunts().filter((p) => {
    if (linked && p.linkedSeriesId && p.linkedSeriesId === linked.id) return true;
    const refTitle = p.linkedSeriesTitle || p.title || "";
    const pNorm = normVN(refTitle);
    const pComp = pNorm.replace(/\s+/g, "");
    if (!pComp || !gComp) return false;
    return pNorm === gNorm || pComp === gComp || (pComp.length >= 4 && gComp.length >= 4 && (pComp.includes(gComp) || gComp.includes(pComp)));
  });
}

function renderMerch() {
  const kpiEl = document.getElementById("giftSummaryKpis");
  const container = document.getElementById("merchContainer");
  const q = normVN(filters.merchSearch);

  // Thống kê tổng toàn bộ quà (đồng bộ cả quà đang săn từ tab Săn kèo)
  let totalQtyAll = 0;
  let totalTypesAll = 0;
  let totalSpentAll = 0;
  let totalOwnedAll = 0;
  let totalHuntAll = 0;

  state.giftGroups.forEach((g) => {
    const st = getGroupGiftStats(g);
    totalQtyAll += st.qty;
    totalTypesAll += st.itemCount;
    totalSpentAll += st.spent;
    totalOwnedAll += st.owned;
    totalHuntAll += st.hunting;
  });

  const pinnedGiftHunts = getPinnedGiftHunts();
  totalHuntAll += pinnedGiftHunts.length;

  kpiEl.innerHTML = `
    <div class="gift-kpi">
      <div class="gift-kpi-label">Tổng số quà</div>
      <div class="gift-kpi-val mono">${totalQtyAll}</div>
      <div class="small-muted" style="font-size:10.5px;">${totalTypesAll} loại món</div>
    </div>
    <div class="gift-kpi">
      <div class="gift-kpi-label">Bộ có quà</div>
      <div class="gift-kpi-val mono">${state.giftGroups.length}</div>
      <div class="small-muted" style="font-size:10.5px;">Truyện & sách</div>
    </div>
    <div class="gift-kpi">
      <div class="gift-kpi-label">Tiền quà</div>
      <div class="gift-kpi-val mono">${fmtMoney(totalSpentAll)}</div>
      <div class="small-muted" style="font-size:10.5px;">Tổng đã chi</div>
    </div>`;

  document.getElementById("merchStatusSummary").textContent =
    `Đã có ${totalOwnedAll} · Săn ${totalHuntAll}`;

  const list = state.giftGroups.filter((g) => {
    if (filters.merchPub !== "Tất cả" && !matchPublisherFilter(g.publisher, filters.merchPub)) {
      return false;
    }
    if (q) {
      const giftNames = (g.gifts || []).map((it) => `${it.name} ${it.note || ""}`).join(" ");
      const hay = normVN(`${g.title} ${g.publisher} ${g.note || ""} ${giftNames}`);
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const filteredQty = list.reduce((a, g) => a + getGroupGiftStats(g).qty, 0);
  document.getElementById("merchCountLabel").textContent = `${list.length} bộ có quà · ${filteredQty} quà`;

  if (!list.length) {
    container.innerHTML = `
      <div class="empty">
        ${state.giftGroups.length ? '<canvas class="search-cat-canvas" data-search-cat="1" aria-hidden="true"></canvas>' : ""}
        <div class="empty-title">${state.giftGroups.length ? "Không tìm thấy truyện/quà phù hợp" : "Chưa có truyện tranh hay sách có quà nào"}</div>
        <div class="empty-desc">Tạo từng đầu truyện tranh/sách có quà, rồi bấm vào để thêm tên quà, ảnh quà, số lượng và giá tiền.</div>
        ${state.giftGroups.length ? "" : `<button class="btn btn-primary" id="emptyAddGiftGroupBtn">+ Tạo truyện có quà đầu tiên</button>`}
      </div>`;
    const btn = document.getElementById("emptyAddGiftGroupBtn");
    if (btn) btn.addEventListener("click", () => openGiftGroupForm());
    if (typeof mountSearchMagnifierCat === "function") mountSearchMagnifierCat(container);
    return;
  }

  const merchMode = state.merchView || "list";
  document.querySelectorAll("#merchViewSeg button").forEach((b) =>
    b.classList.toggle("active", b.dataset.mmode === merchMode)
  );

  stopCabinetOrbit();
  cabinetActiveStage = null;
  cabinetActiveSpecs = [];
  if (merchMode === "gallery") {
    const allCards = [];
    list.forEach((g) => {
      (g.gifts || []).forEach((it) => {
        if (q) {
          const hay = normVN(`${g.title} ${g.publisher} ${it.name} ${it.note || ""} ${it.source || ""}`);
          if (!hay.includes(q)) return;
        }
        allCards.push({ g, it });
      });
    });

    if (!allCards.length) {
      container.innerHTML = `
        <div class="empty">
          <div class="empty-title">Tủ kính chưa có món quà nào</div>
          <div class="empty-desc">Bấm vào từng bộ ở chế độ Danh sách hoặc tạo mới để thêm ảnh standee, postcard, shikishi vào trưng bày nhé.</div>
          <button class="btn btn-sm btn-primary" id="switchBackMerchListBtn">Về Danh sách bộ</button>
        </div>`;
      const sb = container.querySelector("#switchBackMerchListBtn");
      if (sb) {
        sb.addEventListener("click", () => {
          state.merchView = "list";
          saveState();
          renderMerch();
        });
      }
      return;
    }

    const missingCabRefs = [];
    allCards.forEach(({ g, it }) => {
      if (it.image && typeof it.image === "string" && it.image.startsWith("img:") && !resolveImg(it.image)) {
        missingCabRefs.push(it.image);
      }
      if (g.cover && typeof g.cover === "string" && g.cover.startsWith("img:") && !resolveImg(g.cover)) {
        missingCabRefs.push(g.cover);
      }
    });
    if (missingCabRefs.length) {
      window._cabImgLoadGen = (window._cabImgLoadGen || 0) + 1;
      const myGen = window._cabImgLoadGen;
      ensureImgKeysLoaded(missingCabRefs).then((loaded) => {
        if (loaded > 0 && myGen === window._cabImgLoadGen && (state.merchView || "list") === "gallery") {
          renderMerch();
        }
      });
    }

    const itemsHtml = allCards
      .map(({ g, it }) => {
        const imgSrc = resolveImg(it.image) || getGiftGroupCoverSrc(g);
        const qty = Math.max(1, Number(it.quantity) || 1);
        return `
          <button type="button" class="cabinet-item" data-cab-item="${esc(g.id + "::" + it.id)}" data-cab-name="${esc(it.name)}" data-cab-group="${esc(g.title)}" data-cab-price="${Number(it.price) || 0}" data-cab-qty="${qty}" data-cab-status="${esc(it.status || "Đã có")}" title="${esc(it.name)} — ${esc(g.title)}">
            <span class="cabinet-item-media">
              ${
                imgSrc
                  ? `<img src="${esc(imgSrc)}" alt="${esc(it.name)}" loading="lazy" decoding="async" />`
                  : `<span class="cabinet-item-fallback">${esc(it.name)}</span>`
              }
              ${qty > 1 ? `<span class="cabinet-item-qty mono">x${qty}</span>` : ""}
            </span>
          </button>`;
      })
      .join("");

    const getCabinetHintText = () => {
      if (cabinetIsOpen) {
        return state.catEnabled === false
          ? "Vuốt giữa để xoay 3D · Kéo mép cửa vào trong để đóng"
          : "Vuốt để xoay quả cầu 3D · Chạm Nori để đóng";
      }
      return state.catEnabled === false
        ? "Tủ đang đóng · Kéo cửa ra hoặc chạm vào tủ để mở"
        : "Tủ đang đóng · Chạm kính hoặc Nori để mở";
    };

    container.innerHTML = `
      <div class="cabinet-wrap">
        <div class="cabinet-frame ${cabinetIsOpen ? "is-open" : ""} ${state.catEnabled === false ? "no-cat" : ""}" id="giftCabinetFrame">
          <div class="cabinet-stage" id="giftCabinetStage">
            <img class="cabinet-static-bg" id="cabinetStaticBg" src="${buildCabinetStaticBgUrl(document.documentElement.getAttribute("data-theme") || state.theme || "light")}" alt="" decoding="async" />
            <canvas class="cabinet-dust-canvas" id="cabinetDustCanvas" aria-hidden="true"></canvas>
            ${itemsHtml}
            <div class="cabinet-doors" id="giftCabinetDoors">
              <div class="cabinet-door cabinet-door-left"><span class="cabinet-handle"></span></div>
              <div class="cabinet-door cabinet-door-right"><span class="cabinet-handle"></span></div>
            </div>
            <div class="cabinet-edge-grip cabinet-edge-grip-left" data-edge-grip="left" aria-hidden="true"><span></span></div>
            <div class="cabinet-edge-grip cabinet-edge-grip-right" data-edge-grip="right" aria-hidden="true"><span></span></div>
          </div>
          <canvas class="cabinet-cat-canvas" id="cabinetCatCanvas" aria-hidden="true"></canvas>
          <button type="button" class="cabinet-cat-hit" id="cabinetCatHit" aria-label="Chạm Nori để mở hoặc đóng tủ kính" style="${state.catEnabled === false ? "display:none;" : ""}"></button>
        </div>
        <div class="cabinet-selected-line ${cabinetIsOpen ? "" : "is-hidden"}" id="cabinetSelectedLine"></div>
        <div class="cabinet-sub-tip small-muted" id="cabinetStateHint">${getCabinetHintText()}</div>
      </div>`;

    const frameEl = container.querySelector("#giftCabinetFrame");
    const stageEl = container.querySelector("#giftCabinetStage");
    const catHitEl = container.querySelector("#cabinetCatHit");
    const stateHint = container.querySelector("#cabinetStateHint");
    const selLineEl = container.querySelector("#cabinetSelectedLine");
    cabinetSelectedEl = selLineEl;
    cabinetLastSelKey = "";

    const syncDoorUI = () => {
      frameEl.classList.toggle("is-open", cabinetIsOpen);
      frameEl.classList.toggle("no-cat", state.catEnabled === false);
      if (!cabinetIsOpen) {
        cabinetDragging = false;
        cabinetVelY = 0;
        cabinetVelX = 0;
        stageEl.classList.remove("is-dragging");
      }
      stateHint.textContent = getCabinetHintText();
      cabinetLastSelKey = "";
      cabinetNeedsLayout = true;
      if (cabinetActiveSpecs.length) {
        const curSel = cabinetActiveSpecs.find((sp) => sp._lastSel) || cabinetActiveSpecs[0];
        updateCabinetSelectedLine(curSel);
      }
    };

    if (selLineEl) {
      selLineEl.addEventListener("click", () => {
        if (!cabinetIsOpen || !selLineEl.dataset.cabItem) return;
        const [gid, iid] = selLineEl.dataset.cabItem.split("::");
        const g = state.giftGroups.find((x) => x.id === gid);
        const it = g && (g.gifts || []).find((x) => x.id === iid);
        if (g && it) {
          SFX.openBook();
          openGiftItemForm(gid, iid);
        }
      });
    }

    initCabinetDust(container.querySelector("#cabinetDustCanvas"));
    initCabinetCat(container.querySelector("#cabinetCatCanvas"), catHitEl, frameEl);

    const setCabinetOpen = (openVal, opts = {}) => {
      if (cabinetIsOpen === openVal) return;
      if (openVal) {
        const act = opts.fromKnock ? "knockOpen" : "open";
        triggerCabinetCatAction(
          act,
          () => {
            cabinetIsOpen = true;
            cabCat.lastEvalKey = "";
            cabCat.pounceCD = 1.8 + Math.random() * 2.2;
            if (state.catEnabled !== false && isCatSoundOn()) SFX.catGlassOpen();
            else SFX.openBook();
            syncDoorUI();
          },
          opts
        );
      } else {
        triggerCabinetCatAction("close", () => {
          cabinetIsOpen = false;
          cabCat.lastEvalKey = "";
          cabCat.dizzyTimer = 0;
          cabCat.spinAccum = 0;
          cabCat.ptrActive = false;
          cabCat.wipeCD = 8.5 + Math.random() * 6.0;
          if (state.catEnabled !== false && isCatSoundOn()) SFX.catGlassClose();
          else SFX.close();
          syncDoorUI();
        });
      }
    };

    if (catHitEl) {
      let lastCatTapTs = 0;
      bindUniversalCatPetting(catHitEl, {
        stopProp: true,
        onTap: () => {
          const now = performance.now();
          if (now - lastCatTapTs < 260) return;
          lastCatTapTs = now;
          setCabinetOpen(!cabinetIsOpen);
        },
        onPetStart: () => {
          if (cabCat.phase === "toWipe" || cabCat.phase === "wiping" || cabCat.phase === "toPounce" || cabCat.phase === "pounceDust") {
            cabCat.phase = "sit";
            cabCat.timer = 0;
          }
          cabCat.dizzyTimer = 0;
          cabCat.isPetting = true;
          cabCat.bellyTimer = 0;
          cabCat.fxCD = 0.06;
          spawnCabCatParticle("heart", cabCat.x, 14, { vx: 0, vy: -15, life: 0.9, size: 4.8 });
          resumeCabinetOrbitIfVisible();
        },
        onPetEnd: () => {
          cabCat.isPetting = false;
          cabCat.bellyTimer = 3.4;
          cabCat.fxCD = 0.25;
          spawnCabCatParticle("heart", cabCat.x - 10, 16, { vx: -7, vy: -15, life: 0.95, size: 4.5 });
          spawnCabCatParticle("heart", cabCat.x + 10, 14, { vx: 7, vy: -17, life: 1.0, size: 4.8 });
          spawnCabCatParticle("star", cabCat.x, 12, { vx: 0, vy: -13, life: 0.88, size: 3.9 });
        },
      });
    }

    // Kéo tay xoay khối cầu 3D (có quán tính) + khi ẩn Nori cho phép kéo trực tiếp 2 cánh cửa kính đóng/mở bằng tay!
    let activePtrId = null;
    let startX = 0;
    let startY = 0;
    let lastX = 0;
    let lastY = 0;
    let lastMoveTs = 0;
    let didDrag = false;
    let downTarget = null;
    let doorDragMode = ""; // "" | "close" | "open"
    let doorDragSide = ""; // "left" | "right"
    let doorDragPendingSide = "";
    let doorStageRect = null;
    let doorCurAng = 0;
    let doorLastVelX = 0;

    const releaseManualDoor = (targetOpen) => {
      // Gỡ class is-pulling-close trước khi xoá inline transform để Safari tự chạy transition đóng/mở mượt từ góc tay đang cầm!
      if (cabCat.frameEl) {
        cabCat.frameEl.classList.remove("is-pulling-close");
        void cabCat.frameEl.offsetWidth;
      }
      if (cabCat.doorL) {
        cabCat.doorL.style.transform = "";
        cabCat.doorL.style.opacity = "";
      }
      if (cabCat.doorR) {
        cabCat.doorR.style.transform = "";
        cabCat.doorR.style.opacity = "";
      }
      const changed = cabinetIsOpen !== targetOpen;
      cabinetIsOpen = targetOpen;
      if (changed) {
        if (targetOpen) SFX.openBook();
        else SFX.close();
      }
      syncDoorUI();
    };

    let knockPtrId = null;
    let knockStartX = 0;
    let knockStartY = 0;
    let knockRelX = 0;
    let knockRelY = 0;

    const spawnGlassKnockRing = (rx, ry) => {
      const ring = document.createElement("span");
      ring.className = "cabinet-knock-ring";
      ring.style.left = `${Math.round(rx)}px`;
      ring.style.top = `${Math.round(ry)}px`;
      stageEl.appendChild(ring);
      setTimeout(() => { try { ring.remove(); } catch {} }, 540);
    };

    const syncCabCatPointer = (clientX, clientY, rectOverride = null) => {
      if (state.catEnabled === false) return;
      if (cabCat.phase === "toPounce" || cabCat.phase === "pounceDust") return;
      const rect = rectOverride || doorStageRect || stageEl.getBoundingClientRect();
      const sw = Math.max(1, rect.width);
      const sh = Math.max(1, rect.height);
      const relX = clientX - rect.left;
      const relY = clientY - rect.top;
      const catX = cabCat.w >= 40 ? cabCat.x : sw - 44;
      const midY = sh * 0.50;
      const rawY = relY < midY
        ? (relY - midY) / Math.max(60, midY)
        : (relY - midY) / Math.max(50, sh * 0.40);
      cabCat.ptrActive = true;
      cabCat.ptrNormX = Math.max(-1, Math.min(1, (relX - catX) / Math.max(85, sw * 0.35)));
      cabCat.ptrNormY = Math.max(-1, Math.min(1, rawY));
    };

    stageEl.addEventListener("pointerdown", (e) => {
      if (activePtrId !== null) return;
      const rect = stageEl.getBoundingClientRect();
      const relX = e.clientX - rect.left;
      const relY = e.clientY - rect.top;
      const sw = Math.max(1, rect.width);
      if (state.catEnabled !== false) {
        syncCabCatPointer(e.clientX, e.clientY, rect);
      }

      if (!cabinetIsOpen) {
        // Khi tủ đóng & có Nori: ghi nhận cú chạm nhẹ (gõ kính) mà vẫn giữ nguyên vuốt dọc cuộn trang!
        if (state.catEnabled !== false) {
          knockPtrId = e.pointerId;
          knockStartX = e.clientX;
          knockStartY = e.clientY;
          knockRelX = relX;
          knockRelY = relY;
          return;
        }
        activePtrId = e.pointerId;
        startX = lastX = e.clientX;
        startY = lastY = e.clientY;
        lastMoveTs = performance.now();
        didDrag = false;
        doorDragMode = "";
        doorDragSide = relX < sw * 0.5 ? "left" : "right";
        doorDragPendingSide = "";
        doorStageRect = rect;
        doorCurAng = 0;
        doorLastVelX = 0;
        return;
      }

      activePtrId = e.pointerId;
      startX = lastX = e.clientX;
      startY = lastY = e.clientY;
      lastMoveTs = performance.now();
      didDrag = false;
      downTarget = e.target;
      doorDragMode = "";
      doorDragSide = "";
      doorDragPendingSide = "";
      doorStageRect = rect;
      doorLastVelX = 0;
      cabinetVelY = 0;
      cabinetVelX = 0;

      // Khi ẩn Nori & tủ đang mở: chạm mép trái/phải hoặc tay nắm mép cửa để kéo đóng tủ kính!
      if (state.catEnabled === false) {
        const gripEl = e.target && e.target.closest ? e.target.closest("[data-edge-grip]") : null;
        if (gripEl) {
          doorDragMode = "close";
          doorDragSide = gripEl.dataset.edgeGrip === "left" ? "left" : "right";
          doorCurAng = getCabinetEdgeAngleDeg(sw);
          setDoorAngleDeg(doorCurAng);
        } else if (relX <= 36) {
          doorDragPendingSide = "left";
        } else if (relX >= sw - 36) {
          doorDragPendingSide = "right";
        }
      }
      stageEl.setPointerCapture?.(e.pointerId);
    });

    stageEl.addEventListener("pointermove", (e) => {
      if (state.catEnabled !== false) {
        if (e.pointerId === activePtrId || e.pointerId === knockPtrId || e.pointerType === "mouse") {
          syncCabCatPointer(e.clientX, e.clientY, e.pointerId === activePtrId ? doorStageRect : null);
        }
      }
      if (e.pointerId !== activePtrId) return;
      const now = performance.now();
      const dt = Math.max(0.008, (now - lastMoveTs) / 1000);
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      const totalDx = e.clientX - startX;
      const totalDy = e.clientY - startY;
      const totalDist = Math.hypot(totalDx, totalDy);

      if (!cabinetIsOpen) {
        if (!doorDragMode && totalDist > 8) {
          if (Math.abs(totalDx) > Math.abs(totalDy) * 1.15) {
            doorDragMode = "open";
            doorDragSide = totalDx < 0 ? "left" : "right";
            didDrag = true;
            stageEl.setPointerCapture?.(e.pointerId);
          } else {
            // Vuốt dọc để cuộn trang bình thường
            didDrag = true;
            return;
          }
        }
        if (doorDragMode === "open" && doorStageRect) {
          e.preventDefault();
          const sw = Math.max(1, doorStageRect.width);
          const relX = e.clientX - doorStageRect.left;
          const handX = doorDragSide === "right" ? relX : (sw - relX);
          doorCurAng = setDoorAngleFromHand(handX, sw);
          doorLastVelX = dx / dt;
          lastMoveTs = now;
          lastX = e.clientX;
          lastY = e.clientY;
        }
        return;
      }

      // Kiểm tra nếu người dùng bắt đầu kéo từ sát mép trái/phải vào giữa để đóng cửa (khi ẩn Nori)
      if (!didDrag && doorDragPendingSide && totalDist > 6) {
        const inward = (doorDragPendingSide === "right" && totalDx < -4) || (doorDragPendingSide === "left" && totalDx > 4);
        if (inward && Math.abs(totalDx) >= Math.abs(totalDy) * 0.85) {
          doorDragMode = "close";
          doorDragSide = doorDragPendingSide;
          didDrag = true;
        }
        doorDragPendingSide = "";
      }

      if (doorDragMode === "close" && doorStageRect) {
        e.preventDefault();
        didDrag = true;
        const sw = Math.max(1, doorStageRect.width);
        const relX = e.clientX - doorStageRect.left;
        const handX = doorDragSide === "right" ? relX : (sw - relX);
        doorCurAng = setDoorAngleFromHand(handX, sw);
        doorLastVelX = dx / dt;
        lastMoveTs = now;
        lastX = e.clientX;
        lastY = e.clientY;
        return;
      }

      if (!didDrag && totalDist > 6) {
        didDrag = true;
        cabinetDragging = true;
        stageEl.classList.add("is-dragging");
      }
      if (!didDrag) return;
      e.preventDefault();

      lastMoveTs = now;
      lastX = e.clientX;
      lastY = e.clientY;

      const dRotY = dx * 0.0092;
      const dRotX = -dy * 0.0082;
      cabinetRotY += dRotY;
      cabinetRotX = Math.max(-1.18, Math.min(1.18, cabinetRotX + dRotX));
      cabinetVelY = Math.max(-6, Math.min(6, dRotY / dt));
      cabinetVelX = Math.max(-5, Math.min(5, dRotX / dt));

      cabinetNeedsLayout = true;
    });

    const finishDrag = (e, isCancel) => {
      if (e.pointerId !== activePtrId) return;
      activePtrId = null;
      cabinetDragging = false;
      stageEl.classList.remove("is-dragging");
      if (performance.now() - lastMoveTs > 90) {
        cabinetVelY = 0;
        cabinetVelX = 0;
        doorLastVelX = 0;
      }

      if (doorDragMode === "close") {
        const sw = (doorStageRect && doorStageRect.width) || cabinetStageW || 320;
        const edgeAng = Math.max(20, getCabinetEdgeAngleDeg(sw));
        const closedRatio = 1 - doorCurAng / edgeAng;
        const inwardFlick = (doorDragSide === "right" && doorLastVelX < -240) || (doorDragSide === "left" && doorLastVelX > 240);
        const shouldClose = !isCancel && (closedRatio >= 0.3 || (closedRatio > 0.1 && inwardFlick));
        doorDragMode = "";
        doorDragSide = "";
        doorDragPendingSide = "";
        doorStageRect = null;
        downTarget = null;
        releaseManualDoor(!shouldClose);
        return;
      }

      if (doorDragMode === "open") {
        const sw = (doorStageRect && doorStageRect.width) || cabinetStageW || 320;
        const edgeAng = Math.max(20, getCabinetEdgeAngleDeg(sw));
        const openRatio = doorCurAng / edgeAng;
        const outwardFlick = (doorDragSide === "right" && doorLastVelX > 240) || (doorDragSide === "left" && doorLastVelX < -240);
        const shouldOpen = !isCancel && (openRatio >= 0.28 || (openRatio > 0.08 && outwardFlick));
        doorDragMode = "";
        doorDragSide = "";
        doorDragPendingSide = "";
        doorStageRect = null;
        downTarget = null;
        releaseManualDoor(shouldOpen);
        return;
      }

      doorDragPendingSide = "";
      doorStageRect = null;

      if (!didDrag && !isCancel) {
        if (!cabinetIsOpen) {
          if (state.catEnabled === false) setCabinetOpen(true);
        } else {
          const itemBtn = downTarget && downTarget.closest ? downTarget.closest(".cabinet-item") : null;
          if (itemBtn && itemBtn.dataset.cabItem) {
            const [gid, iid] = itemBtn.dataset.cabItem.split("::");
            const g = state.giftGroups.find((x) => x.id === gid);
            const it = g && (g.gifts || []).find((x) => x.id === iid);
            if (g && it) {
              SFX.openBook();
              openGiftItemForm(gid, iid);
            }
          }
        }
      }
      downTarget = null;
    };

    stageEl.addEventListener("pointerup", (e) => {
      if (e.pointerType !== "mouse") cabCat.ptrActive = false;
      if (knockPtrId !== null && e.pointerId === knockPtrId) {
        knockPtrId = null;
        if (!cabinetIsOpen && state.catEnabled !== false) {
          const moved = Math.hypot(e.clientX - knockStartX, e.clientY - knockStartY);
          if (moved < 10) {
            ensureAudioCtx();
            spawnGlassKnockRing(knockRelX, knockRelY);
            setCabinetOpen(true, { fromKnock: true, knockX: knockRelX });
          }
        }
        return;
      }
      finishDrag(e, false);
    });
    stageEl.addEventListener("pointercancel", (e) => {
      cabCat.ptrActive = false;
      if (knockPtrId !== null && e.pointerId === knockPtrId) {
        knockPtrId = null;
        return;
      }
      finishDrag(e, true);
    });
    stageEl.addEventListener("pointerleave", (e) => {
      if (activePtrId === null && knockPtrId === null) {
        cabCat.ptrActive = false;
      }
    });
    stageEl.addEventListener(
      "wheel",
      (e) => {
        if (!cabinetIsOpen) return;
        e.preventDefault();
        const dx = Math.abs(e.deltaX) > 0.5 ? e.deltaX : e.shiftKey ? e.deltaY : e.deltaY * 0.85;
        const dy = Math.abs(e.deltaX) > 0.5 ? e.deltaY * 0.55 : 0;
        cabinetVelY = Math.max(-5.5, Math.min(5.5, cabinetVelY + dx * 0.012));
        cabinetVelX = Math.max(-4.5, Math.min(4.5, cabinetVelX - dy * 0.01));
        cabinetNeedsLayout = true;
        resumeCabinetOrbitIfVisible();
      },
      { passive: false }
    );

    const itemEls = [...stageEl.querySelectorAll(".cabinet-item")];
    startCabinetOrbit(stageEl, itemEls);
    return;
  }

  const hasAnyGiftCover = list.some((g) => Boolean(getGiftGroupCoverSrc(g)));
  const editGiftPos = Boolean(window._merchListCropEditMode) && hasAnyGiftCover;
  const giftPosBarHtml = hasAnyGiftCover
    ? `<div class="list-pos-bar">
         <span>${editGiftPos ? "Kéo thanh trượt từng dòng để chỉnh góc ảnh" : `${list.length} bộ có quà`}</span>
         <button type="button" class="btn btn-pos-toggle ${editGiftPos ? "btn-primary" : ""}" id="toggleMerchPosEditBtn">${editGiftPos ? "✓ Xong" : "Chỉnh góc ảnh"}</button>
       </div>`
    : "";

  container.innerHTML = `${giftPosBarHtml}<div class="merch-list">${list
    .map((g, idx) => {
      const st = getGroupGiftStats(g);
      const groupPinnedHunts = getPinnedGiftHuntsForGroup(g);
      const groupHuntTotal = st.hunting + groupPinnedHunts.length;
      const thumbSrc = getGiftGroupCoverSrc(g);
      const posY = getGiftGroupCoverPosY(g);
      const cardHtml = `
        <div class="gift-group-card ${idx < 18 ? "fx-card-in" : ""} ${thumbSrc ? "has-bg-cover" : ""} ${editGiftPos && thumbSrc ? "is-pos-editing" : ""}" ${idx < 18 ? `style="--stagger:${idx}"` : ""} data-open-group="${esc(g.id)}">
          ${thumbSrc ? `<div class="row-bg-cover"><img src="${esc(thumbSrc)}" style="object-position:center ${posY}%;" alt="" loading="lazy" decoding="async" /></div>` : ""}
          <div style="flex:1; min-width:0;">
            <div class="row-text-scrim">
              <div style="font-size:13.5px; font-weight:600; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(g.title)}</div>
              <div class="small-muted" style="margin-top:2px;">${esc(g.publisher)} · ${st.qty} quà${groupHuntTotal ? ` · Đang săn ${groupHuntTotal}` : ""}</div>
            </div>
          </div>
          <div class="row-text-scrim is-right" style="text-align:right; align-items:flex-end; flex-shrink:0;">
            <div class="mono" style="font-size:13px; font-weight:600;">${fmtMoney(st.spent)}</div>
            <div class="small-muted" style="margin-top:2px;">Mở →</div>
          </div>
        </div>`;
      if (editGiftPos && thumbSrc) {
        return `
          <div class="row-pos-group">
            ${cardHtml}
            <div class="row-pos-ctrl" data-mpos-ctrl="1">
              <span class="row-pos-lbl mono" data-mpos-val="${esc(g.id)}">${posY}%</span>
              <input type="range" class="row-pos-slider" min="0" max="100" value="${posY}" data-mpos-group="${esc(g.id)}" aria-label="Chỉnh góc ảnh ${esc(g.title)}" />
              <button type="button" class="row-pos-reset" data-mpos-reset="${esc(g.id)}" title="Đồng bộ lại góc ảnh bộ truyện">↺</button>
            </div>
          </div>`;
      }
      return cardHtml;
    })
    .join("")}</div>`;

  const toggleMerchPosBtn = container.querySelector("#toggleMerchPosEditBtn");
  if (toggleMerchPosBtn) {
    toggleMerchPosBtn.addEventListener("click", () => {
      window._merchListCropEditMode = !window._merchListCropEditMode;
      SFX.filter();
      renderMerch();
    });
  }

  if (editGiftPos) {
    container.querySelectorAll("[data-mpos-ctrl]").forEach((ctrl) => {
      ctrl.addEventListener("click", (e) => e.stopPropagation());
      ctrl.addEventListener("pointerdown", (e) => e.stopPropagation());
    });
    container.querySelectorAll("[data-mpos-group]").forEach((slider) => {
      const gid = slider.dataset.mposGroup;
      const grp = slider.closest(".row-pos-group");
      const img = grp ? grp.querySelector(".row-bg-cover img") : null;
      const lbl = grp ? grp.querySelector(`[data-mpos-val="${gid}"]`) : null;
      slider.addEventListener("input", () => {
        const val = Math.max(0, Math.min(100, Math.round(Number(slider.value) || 0)));
        if (img) img.style.objectPosition = `center ${val}%`;
        if (lbl) lbl.textContent = `${val}%`;
      });
      slider.addEventListener("change", () => {
        const val = Math.max(0, Math.min(100, Math.round(Number(slider.value) || 0)));
        const item = state.giftGroups.find((x) => x.id === gid);
        if (item) {
          item.coverPosY = val;
          item.customPosY = true;
          saveState();
          SFX.filter();
        }
      });
    });
    container.querySelectorAll("[data-mpos-reset]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const gid = btn.dataset.mposReset;
        const item = state.giftGroups.find((x) => x.id === gid);
        if (item) {
          item.customPosY = false;
          const syncedPos = getGiftGroupCoverPosY(item);
          item.coverPosY = syncedPos;
          const grp = btn.closest(".row-pos-group");
          const img = grp ? grp.querySelector(".row-bg-cover img") : null;
          const lbl = grp ? grp.querySelector(`[data-mpos-val="${gid}"]`) : null;
          const slider = grp ? grp.querySelector(`[data-mpos-group="${gid}"]`) : null;
          if (img) img.style.objectPosition = `center ${syncedPos}%`;
          if (lbl) lbl.textContent = `${syncedPos}%`;
          if (slider) slider.value = String(syncedPos);
          saveState();
          SFX.filter();
        }
      });
    });
  }

  container.querySelectorAll("[data-open-group]").forEach((el) => {
    el.addEventListener("click", () => {
      if (window._merchListCropEditMode) return;
      SFX.openBook();
      openGiftGroupDetail(el.dataset.openGroup);
    });
  });
}

// Tạo / Sửa đầu Truyện tranh / Sách có quà
function openGiftGroupForm(groupId = null) {
  const g = groupId ? state.giftGroups.find((x) => x.id === groupId) : null;
  let currentCover = g ? getGiftGroupCoverSrc(g) : "";
  let currentCoverPosY = g ? getGiftGroupCoverPosY(g) : 25;
  let isCustomCover = Boolean(g?.customCover);
  let isCustomPosY = Boolean(g?.customPosY);

  // Chọn nhanh bằng ảnh bìa truyện giống bên Săn kèo (ưu tiên bộ chưa có bên tab Quà)
  const existingTitles = new Set(state.giftGroups.map((x) => normVN(x.title)));
  const shelfSuggestions = !g
    ? [...(state.series || [])]
        .filter((s) => !existingTitles.has(normVN(s.title)))
        .sort((a, b) => VI_COLLATOR.compare(a.title || "", b.title || ""))
    : [];

  const html = `
    <form id="giftGroupForm" class="form-grid">
      ${
        shelfSuggestions.length
          ? `<div class="field">
               <label>Chọn ảnh bộ truyện có sẵn (hoặc Bộ mới)</label>
               <div class="pin-cover-strip" id="ggCoverStrip">
                 <button type="button" class="pin-cov-item active" data-pick-shelf="__new__">
                   <span class="pin-cov-box">+</span>
                   <span class="pin-cov-lbl">Bộ mới</span>
                 </button>
                 ${shelfSuggestions
                   .map((s) => {
                     const cSrc = resolveImg(s.cover);
                     return `
                       <button type="button" class="pin-cov-item" data-pick-shelf="${esc(s.id)}" title="${esc(s.title)}">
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
             </div>`
          : ""
      }
      <div class="field">
        <label>Tên truyện tranh / sách có quà *</label>
        <input name="title" id="ggTitleInput" required value="${esc(g?.title || "")}" placeholder="VD: Dungeon Meshi, Chainsaw Man, Rừng Na Uy..." />
      </div>
      <div class="form-row-2">
        <div class="field">
          <label>Nhà xuất bản</label>
          ${renderPublisherSelectFieldHtml({ name: "publisher", id: "ggPubSelect", selected: g?.publisher || getSafeDefaultPublisher() })}
        </div>
        <div class="field">
          <label>Ngày mua / nhận</label>
          <input name="date" id="ggDateInput" type="date" value="${esc(g?.createdAt || todayISO())}" />
        </div>
      </div>
      <div class="field">
        <label>Ảnh đại diện bộ (tuỳ chọn)</label>
        <div class="cover-preview-wrap">
          <div class="cover-preview" id="ggCoverPreview">
            ${currentCover ? `<img src="${esc(currentCover)}" alt="" />` : "Chưa có"}
          </div>
          <div style="flex:1; min-width:0; display:flex; flex-direction:column; gap:6px;">
            <label class="bai-dropzone bai-dropzone-sm">
              <span class="dz-title">Kéo & thả ảnh vào đây</span>
              <span class="dz-sub">Hoặc chạm để chọn ảnh bìa</span>
              <input type="file" id="ggCoverInput" accept="image/*" style="display:none;" />
            </label>
            <div style="display:flex; flex-wrap:wrap; gap:6px;">
              <button type="button" class="btn btn-sm btn-danger" id="clearGgCoverBtn" style="${currentCover ? "" : "display:none;"}">Xoá ảnh</button>
              <button type="button" class="btn btn-sm" id="undoGgCoverBtn" style="display:none;">Hoàn tác ảnh</button>
            </div>
          </div>
        </div>
        <div class="row-pos-editor" id="ggCoverPosWrap" style="${currentCover ? "" : "display:none;"}">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:5px;">
            <span class="small-muted" style="font-size:11px; font-weight:600;">Góc ảnh khi xem dạng Danh sách (kéo hoặc trượt)</span>
            <span class="mono small-muted" id="ggCoverPosVal">${currentCoverPosY}%</span>
          </div>
          <div class="row-pos-preview has-bg-cover" id="ggCoverPosPreview">
            <div class="row-bg-cover"><img id="ggCoverPosImg" src="${esc(currentCover)}" style="object-position:center ${currentCoverPosY}%;" alt="" /></div>
            <div class="row-text-scrim" style="min-width:0;">
              <div id="ggCoverPosTitle" style="font-weight:600; font-size:13px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(g?.title || "Tên bộ có quà")}</div>
              <div class="small-muted" style="font-size:11px;">Kéo lên/xuống để chọn góc ảnh</div>
            </div>
          </div>
          <div class="row-pos-editor-bar">
            <span class="small-muted">Trên</span>
            <input type="range" id="ggCoverPosSlider" min="0" max="100" value="${currentCoverPosY}" />
            <span class="small-muted">Dưới</span>
            <button type="button" class="btn btn-sm" id="ggCoverPosReset" style="height:24px; font-size:11px; padding:0 7px;">Mặc định</button>
          </div>
        </div>
      </div>
      <div class="field">
        <label>Ghi chú</label>
        <input name="note" value="${esc(g?.note || "")}" placeholder="VD: Bộ săn nhiều standee & postcard Fes..." />
      </div>
      <div class="modal-actions">
        <button type="button" class="btn btn-sm" id="cancelGgBtn">Huỷ</button>
        <button type="submit" class="btn btn-sm btn-primary">${g ? "Lưu thay đổi" : "Tạo & thêm quà"}</button>
      </div>
    </form>`;

  openModal(g ? "Sửa truyện/sách có quà" : "Tạo truyện tranh / sách có quà", html, (body) => {
    const titleInput = body.querySelector("#ggTitleInput");
    const pubSel = body.querySelector("#ggPubSelect");
    wirePublisherSelectField(body);
    const previewEl = body.querySelector("#ggCoverPreview");
    const clearBtn = body.querySelector("#clearGgCoverBtn");

    const ggPosWrap = body.querySelector("#ggCoverPosWrap");
    const ggPosPreview = body.querySelector("#ggCoverPosPreview");
    const ggPosImg = body.querySelector("#ggCoverPosImg");
    const ggPosSlider = body.querySelector("#ggCoverPosSlider");
    const ggPosValEl = body.querySelector("#ggCoverPosVal");
    const ggPosTitleEl = body.querySelector("#ggCoverPosTitle");
    const ggPosResetBtn = body.querySelector("#ggCoverPosReset");

    const syncGgPosUI = (val) => {
      currentCoverPosY = Math.max(0, Math.min(100, Math.round(Number(val) || 0)));
      if (ggPosImg) ggPosImg.style.objectPosition = `center ${currentCoverPosY}%`;
      if (ggPosSlider) ggPosSlider.value = String(currentCoverPosY);
      if (ggPosValEl) ggPosValEl.textContent = `${currentCoverPosY}%`;
    };

    if (ggPosSlider) {
      ggPosSlider.addEventListener("input", () => {
        isCustomPosY = true;
        syncGgPosUI(ggPosSlider.value);
      });
    }
    if (ggPosResetBtn) {
      ggPosResetBtn.addEventListener("click", () => {
        isCustomPosY = false;
        const linked = g ? findLinkedSeriesForGiftGroup(g) : null;
        syncGgPosUI(linked && resolveImg(linked.cover) ? getCoverPosY(linked) : 25);
      });
    }
    if (titleInput && ggPosTitleEl) {
      titleInput.addEventListener("input", () => {
        ggPosTitleEl.textContent = titleInput.value.trim() || "Tên bộ có quà";
      });
    }
    if (ggPosPreview) {
      let dragStartY = 0;
      let dragStartPos = currentCoverPosY;
      let dragging = false;
      ggPosPreview.addEventListener("pointerdown", (e) => {
        dragging = true;
        dragStartY = e.clientY;
        dragStartPos = currentCoverPosY;
        ggPosPreview.setPointerCapture?.(e.pointerId);
      });
      ggPosPreview.addEventListener("pointermove", (e) => {
        if (!dragging) return;
        isCustomPosY = true;
        const dy = e.clientY - dragStartY;
        syncGgPosUI(dragStartPos - dy * 0.75);
      });
      const endDrag = () => { dragging = false; };
      ggPosPreview.addEventListener("pointerup", endDrag);
      ggPosPreview.addEventListener("pointercancel", endDrag);
    }

    const setGgPreview = (url) => {
      currentCover = url || "";
      previewEl.innerHTML = currentCover ? `<img src="${esc(currentCover)}" alt="" />` : "Chưa có";
      clearBtn.style.display = currentCover ? "" : "none";
      if (ggPosWrap) ggPosWrap.style.display = currentCover ? "" : "none";
      if (ggPosImg) ggPosImg.src = currentCover || "";
    };

    const ggCoverStrip = body.querySelector("#ggCoverStrip");
    if (titleInput) {
      titleInput.addEventListener("input", () => {
        delete titleInput.dataset.autoFilled;
      });
    }
    if (ggCoverStrip) {
      ggCoverStrip.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-pick-shelf]");
        if (!btn) return;
        SFX.filter();
        ggCoverStrip.querySelectorAll(".pin-cov-item").forEach((el) => el.classList.toggle("active", el === btn));
        const sid = btn.dataset.pickShelf;
        if (sid === "__new__") {
          if (titleInput.dataset.autoFilled === "1") {
            titleInput.value = "";
            delete titleInput.dataset.autoFilled;
            if (ggPosTitleEl) ggPosTitleEl.textContent = "Tên bộ có quà";
          }
          if (!isCustomCover) setGgPreview("");
          titleInput.focus();
          return;
        }
        const s = state.series.find((x) => x.id === sid);
        if (!s) return;
        titleInput.value = s.title;
        titleInput.dataset.autoFilled = "1";
        if (ggPosTitleEl) ggPosTitleEl.textContent = s.title;
        setPublisherSelectValue(pubSel, s.publisher || "Khác");
        isCustomCover = false;
        isCustomPosY = false;
        if (s.cover) {
          syncGgPosUI(getCoverPosY(s));
          setGgPreview(resolveImg(s.cover));
        } else {
          setGgPreview("");
        }
        showToast(`Đã chọn từ Tủ sách: ${s.title}`);
      });
    }

    const undoGgCoverBtn = body.querySelector("#undoGgCoverBtn");
    let clearedGgBackup = "";
    let clearedGgWasCustom = false;

    clearBtn.addEventListener("click", () => {
      if (currentCover) {
        clearedGgBackup = currentCover;
        clearedGgWasCustom = isCustomCover;
      }
      isCustomCover = false;
      setGgPreview("");
      if (undoGgCoverBtn && clearedGgBackup) undoGgCoverBtn.style.display = "";
      showToast("Đã xoá ảnh riêng — sẽ tự đồng bộ theo ảnh bộ truyện nếu có.");
    });

    if (undoGgCoverBtn) {
      undoGgCoverBtn.addEventListener("click", () => {
        if (!clearedGgBackup) return;
        isCustomCover = clearedGgWasCustom;
        setGgPreview(clearedGgBackup);
        clearedGgBackup = "";
        clearedGgWasCustom = false;
        undoGgCoverBtn.style.display = "none";
        showToast("Đã khôi phục ảnh.");
      });
    }

    body.querySelector("#ggCoverInput").addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (!file) return;
      const cropped = await openImageCropper(file, { ratio: 2 / 3, maxW: 760, maxH: 1140, quality: 0.85, title: "Cắt ảnh đại diện bộ quà" });
      if (cropped) {
        isCustomCover = true;
        setGgPreview(cropped);
        if (undoGgCoverBtn) undoGgCoverBtn.style.display = "none";
      }
    });

    body.querySelector("#cancelGgBtn").addEventListener("click", () => {
      if (typeof checkModalDiscardConfirmed === "function" && !checkModalDiscardConfirmed()) return;
      if (g) openGiftGroupDetail(g.id);
      else closeModal();
    });

    body.querySelector("#giftGroupForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const title = fd.get("title").trim();
      if (!title) return;
      const resolvedPub = resolvePublisherSelectValue(pubSel, "Khác");
      const chosenGgDate = String(fd.get("date") || "").trim() || todayISO();
      if (g) {
        pushUndo(`sửa bộ quà "${g.title}"`);
        g.title = title;
        g.publisher = resolvedPub;
        g.note = fd.get("note").trim();
        g.createdAt = chosenGgDate;
        g.cover = isCustomCover ? currentCover : "";
        g.customCover = isCustomCover && Boolean(currentCover);
        g.coverPosY = currentCoverPosY;
        g.customPosY = isCustomPosY;
        saveState();
        renderMerch();
        renderSpending();
        openGiftGroupDetail(g.id);
        showToast("Đã cập nhật.", { undoable: true });
      } else {
        pushUndo(`tạo bộ quà "${title}"`);
        const newG = {
          id: uid(),
          title,
          publisher: resolvedPub,
          cover: isCustomCover ? currentCover : "",
          customCover: isCustomCover && Boolean(currentCover),
          coverPosY: currentCoverPosY,
          customPosY: isCustomPosY,
          note: fd.get("note").trim(),
          createdAt: chosenGgDate,
          gifts: [],
        };
        state.giftGroups.unshift(newG);
        saveState();
        renderMerch();
        openGiftItemForm(newG.id);
        showToast(`Đã tạo "${title}" — nhập luôn món quà đầu tiên nhé.`, { undoable: true });
      }
    });
  });
}

// Chi tiết 1 Truyện tranh / Sách có quà: Thống kê số lượng quà + danh sách quà + thêm/sửa quà
async function openGiftGroupDetail(groupId, filterStatus = "Tất cả") {
  const g = state.giftGroups.find((x) => x.id === groupId);
  if (!g) return;
  const linkedPinnedHunts = getPinnedGiftHuntsForGroup(g);
  const linkedSeries = findLinkedSeriesForGiftGroup(g);
  await ensureImgKeysLoaded([
    g.cover,
    linkedSeries?.cover,
    ...(g.gifts || []).map((it) => it.image),
    ...linkedPinnedHunts.map((p) => p.image),
  ]);
  const st = getGroupGiftStats(g);
  const totalGroupHunt = st.hunting + linkedPinnedHunts.length;
  const shownGifts = (g.gifts || []).filter((it) => filterStatus === "Tất cả" || it.status === filterStatus);
  const showPinnedHunts = (filterStatus === "Tất cả" || filterStatus === "Đang săn") ? linkedPinnedHunts : [];
  const syncedCoverSrc = getGiftGroupCoverSrc(g);

  const pinnedHuntCardsHtml = showPinnedHunts
    .map((p) => {
      const pImg = resolveImg(p.image);
      return `
        <div class="merch-card" style="border-left:3px solid var(--accent);">
          ${
            pImg
              ? `<div class="merch-thumb" style="cursor:default;"><img src="${esc(pImg)}" alt="${esc(p.title)}" loading="lazy" decoding="async" /></div>`
              : ""
          }
          <div class="merch-main">
            <div class="merch-title">${esc(p.gift || p.title)}</div>
            ${p.gift && p.title && p.gift !== p.title ? `<div class="merch-sub">${esc(p.title)}</div>` : ""}
            <div class="merch-meta">
              <span class="tag tag-accent">Từ Săn kèo</span>
              ${p.releaseDate ? `<span class="small-muted mono">${esc(p.releaseDate)}</span>` : ""}
            </div>
          </div>
          <div class="merch-right">
            <button type="button" class="btn btn-sm btn-primary" style="height:24px; font-size:11px; padding:0 8px;" data-import-group-pin="${esc(p.id)}">Đã mua →</button>
            <div class="mono" style="font-size:12.5px; font-weight:600;">${fmtMoney(p.estPrice || 0)}</div>
          </div>
        </div>`;
    })
    .join("");

  const listHtml = shownGifts.length || showPinnedHunts.length
    ? `<div class="merch-list" style="margin-top:8px;">${shownGifts
        .map((it) => {
          const qty = Math.max(1, Number(it.quantity) || 1);
          return `
            <div class="merch-card">
              ${
                resolveImg(it.image)
                  ? `<button type="button" class="merch-thumb" data-zoom-gift="${esc(it.id)}" title="Xem ảnh lớn">
                       <img src="${esc(resolveImg(it.image))}" alt="${esc(it.name)}" loading="lazy" decoding="async" />
                     </button>`
                  : ""
              }
              <div class="merch-main" data-edit-gift="${esc(it.id)}" style="cursor:pointer;">
                <div class="merch-title">
                  ${esc(it.name)}
                  ${qty > 1 ? `<span class="tag tag-accent mono" style="margin-left:4px;">x${qty}</span>` : ""}
                </div>
                ${it.note ? `<div class="merch-sub">${esc(it.note)}</div>` : ""}
                <div class="merch-meta">
                  <span class="tag">${esc(it.source)}</span>
                  <span class="small-muted mono">${esc(it.date || "")}</span>
                </div>
              </div>
              <div class="merch-right">
                <button type="button" class="status-cycle" data-cycle-gift="${esc(it.id)}" data-status="${esc(it.status)}">${esc(it.status)}</button>
                <div class="mono" style="font-size:13px; font-weight:600;">${fmtMoney(it.price)}</div>
              </div>
            </div>`;
        })
        .join("")}${pinnedHuntCardsHtml}</div>`
    : `<div class="empty" style="padding:18px; margin-top:8px;">
         <div class="empty-title" style="font-size:13px;">${(g.gifts || []).length || linkedPinnedHunts.length ? "Không có quà ở trạng thái này" : "Chưa thêm món quà nào"}</div>
         <div class="empty-desc" style="margin-bottom:0;">Bấm <strong>+ Thêm quà</strong> để lưu tên quà, ảnh quà, số lượng và giá tiền.</div>
       </div>`;

  const html = `
    <div style="display:flex; gap:12px; align-items:flex-start;">
      <div class="cover-preview" style="width:56px; height:82px; border-left:3px solid ${pubColorVar(g.publisher)}">
        ${syncedCoverSrc ? `<img src="${esc(syncedCoverSrc)}" alt="" />` : `<span class="mono" style="text-align:center; padding:3px;">${esc(g.publisher)}</span>`}
      </div>
      <div style="flex:1; min-width:0;">
        <div style="font-size:15px; font-weight:700; line-height:1.3;">${esc(g.title)}</div>
        <div style="display:flex; flex-wrap:wrap; gap:5px; margin-top:5px;">
          <span class="tag">${esc(g.publisher)}</span>
          <span class="tag tag-accent mono">${st.qty} quà (${st.itemCount} loại)</span>
          ${linkedPinnedHunts.length ? `<span class="tag mono">Săn kèo +${linkedPinnedHunts.length}</span>` : ""}
        </div>
        <div class="mono small-muted" style="margin-top:6px;">
          Tổng tiền quà: <strong>${fmtMoney(st.spent)}</strong><br/>
          Đã có ${st.owned} · Đang săn ${totalGroupHunt}
        </div>
      </div>
    </div>
    ${g.note ? `<div class="small-muted" style="margin-top:8px; padding:7px 9px; background:var(--surface); border:1px solid var(--line);">${esc(g.note)}</div>` : ""}

    <div class="divider"></div>
    <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:8px;">
      <span class="panel-title">Danh sách quà</span>
      <button type="button" class="btn btn-sm btn-primary" id="addGiftItemBtn">+ Thêm quà</button>
    </div>

    <div class="chip-row" id="groupStatusChips">
      ${["Tất cả", "Đã có", "Đang săn"]
        .map((stLabel) => `<button type="button" class="chip ${filterStatus === stLabel ? "active" : ""}" data-gs="${stLabel}">${stLabel}</button>`)
        .join("")}
    </div>

    ${listHtml}

    <div class="modal-actions" style="justify-content:space-between;">
      <button type="button" class="btn btn-sm btn-danger" id="delGiftGroupBtn">Xoá bộ này</button>
      <button type="button" class="btn btn-sm" id="editGiftGroupBtn">Sửa thông tin bộ</button>
    </div>`;

  openModal(`Quà — ${g.title}`, html, (body) => {
    const ggAmbSrc = syncedCoverSrc;
    const ggFbRgb = pubFallbackRGB(g.publisher);
    body.classList.add("has-ambient");
    body.style.setProperty("--amb-rgb", ggFbRgb.join(","));
    if (ggAmbSrc) {
      extractDominantColor(ggAmbSrc, g.publisher).then((rgb) => {
        if (body.isConnected) body.style.setProperty("--amb-rgb", rgb.join(","));
      });
    }
    body.querySelector("#addGiftItemBtn").addEventListener("click", () => openGiftItemForm(groupId));
    body.querySelector("#editGiftGroupBtn").addEventListener("click", () => openGiftGroupForm(groupId));
    body.querySelector("#delGiftGroupBtn").addEventListener("click", () => {
      if (!confirm(`Xoá "${g.title}" cùng toàn bộ ${st.qty} quà bên trong?`)) return;
      pushUndo(`xoá bộ quà "${g.title}"`);
      state.giftGroups = state.giftGroups.filter((x) => x.id !== groupId);
      saveState();
      renderMerch();
      renderSpending();
      closeModal();
      SFX.del();
      showToast(`Đã xoá bộ quà "${g.title}".`, { undoable: true });
    });

    body.querySelectorAll("#groupStatusChips [data-gs]").forEach((chip) => {
      chip.addEventListener("click", () => openGiftGroupDetail(groupId, chip.dataset.gs));
    });

    body.querySelectorAll("[data-zoom-gift]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const it = (g.gifts || []).find((x) => x.id === btn.dataset.zoomGift);
        if (resolveImg(it?.image)) {
          openImageLightbox(resolveImg(it.image), `${it.name} (${g.title}) · ${fmtMoney(it.price)}`, () =>
            openGiftGroupDetail(groupId, filterStatus)
          );
        }
      });
    });

    body.querySelectorAll("[data-cycle-gift]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const it = (g.gifts || []).find((x) => x.id === btn.dataset.cycleGift);
        if (!it) return;
        const nextIdx = (MERCH_STATUSES.indexOf(it.status) + 1) % MERCH_STATUSES.length;
        it.status = MERCH_STATUSES[nextIdx];
        SFX.status(nextIdx);
        saveState();
        renderMerch();
        openGiftGroupDetail(groupId, filterStatus);
        showToast(`Đổi trạng thái -> ${it.status}`);
      });
    });

    body.querySelectorAll("[data-edit-gift]").forEach((el) => {
      el.addEventListener("click", () => openGiftItemForm(groupId, el.dataset.editGift));
    });
    body.querySelectorAll("[data-import-group-pin]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pinItem = (state.pinned || []).find((x) => x.id === btn.dataset.importGroupPin);
        if (pinItem && typeof openQuickImportFromNews === "function") {
          openQuickImportFromNews({ ...pinItem, price: pinItem.estPrice || 0, series: pinItem.title });
        }
      });
    });
  });
}

// Thêm / Sửa từng món quà trong Truyện tranh/Sách có quà
async function openGiftItemForm(groupId, giftId = null) {
  const g = state.giftGroups.find((x) => x.id === groupId);
  if (!g) return;
  const it = giftId ? (g.gifts || []).find((x) => x.id === giftId) : null;
  await ensureImgKeysLoaded([it?.image, g.cover]);
  let currentImage = resolveImg(it?.image || "");

  const html = `
    <form id="giftItemForm" class="form-grid">
      <div class="field">
        <label>Tên quà *</label>
        <input name="name" required value="${esc(it?.name || "")}" placeholder="VD: Standee Acrylic Laios, Shikishi Fes, Bookmark PVC..." />
      </div>

      <div class="field">
        <label>Ảnh quà (chọn từ ảnh iPhone — tự nén nhẹ)</label>
        <div class="cover-preview-wrap">
          <div class="merch-preview" id="giftImgPreview" style="cursor:${currentImage ? "zoom-in" : "default"};">
            ${currentImage ? `<img src="${esc(currentImage)}" alt="" />` : "Chưa có"}
          </div>
          <div style="flex:1; min-width:0; display:flex; flex-direction:column; gap:6px;">
            <label class="bai-dropzone bai-dropzone-sm">
              <span class="dz-title">Kéo & thả ảnh vào đây</span>
              <span class="dz-sub">Hoặc chạm để chọn ảnh quà</span>
              <input type="file" id="giftImgInput" accept="image/*" style="display:none;" />
            </label>
            <div style="display:flex; flex-wrap:wrap; gap:6px;">
              <button type="button" class="btn btn-sm btn-danger" id="clearGiftImgBtn" style="${currentImage ? "" : "display:none;"}">Xoá ảnh</button>
              <button type="button" class="btn btn-sm" id="undoGiftImgBtn" style="display:none;">Hoàn tác ảnh</button>
            </div>
          </div>
        </div>
      </div>

      <div class="form-row-2">
        <div class="field">
          <label>Số lượng *</label>
          <input name="quantity" type="number" min="1" required value="${it?.quantity ?? 1}" />
        </div>
        <div class="field">
          <label>Giá tiền (VNĐ, 0 nếu kèm sách)</label>
          <input name="price" type="number" min="0" value="${it?.price ?? 0}" />
        </div>
      </div>

      <div class="form-row-2">
        <div class="field">
          <label>Nguồn gốc</label>
          <select name="source">
            ${["Kèm bản ĐB", "Mua thêm / Pass", "Săn tại Fes"]
              .map((sc) => `<option value="${sc}" ${it?.source === sc ? "selected" : ""}>${sc}</option>`)
              .join("")}
          </select>
        </div>
        <div class="field">
          <label>Trạng thái</label>
          <select name="status">
            ${MERCH_STATUSES.map((st) => `<option value="${st}" ${it?.status === st ? "selected" : ""}>${st}</option>`).join("")}
          </select>
        </div>
      </div>

      <div class="field">
        <label>Ngày mua / nhận (đồng bộ Kỷ niệm)</label>
        <input name="date" id="giftDateInput" type="date" value="${esc(it?.date || (!(g.gifts || []).length && g.createdAt ? g.createdAt : todayISO()))}" />
      </div>
      <label class="check-inline">
        <input type="checkbox" id="giftLegacyChk" ${it?.isLegacy ? "checked" : ""} />
        <span>Mua / nhận từ trước (không trừ hạn mức tháng này — vẫn đồng bộ Kỷ niệm theo ngày mua)</span>
      </label>

      <div class="field">
        <label>Ghi chú</label>
        <input name="note" value="${esc(it?.note || "")}" placeholder="Tình trạng, shop mua, kèm tập mấy, sự kiện Fes..." />
      </div>

      <div class="modal-actions" style="justify-content:space-between;">
        <div>
          ${it ? `<button type="button" class="btn btn-sm btn-danger" id="delGiftItemBtn">Xoá quà</button>` : ""}
        </div>
        <div style="display:flex; gap:8px;">
          <button type="button" class="btn btn-sm" id="backGiftGroupBtn">Quay lại</button>
          <button type="submit" class="btn btn-sm btn-primary">${it ? "Lưu" : "Thêm quà"}</button>
        </div>
      </div>
    </form>`;

  openModal(`${g.title} — ${it ? "Sửa quà" : "Thêm quà mới"}`, html, (body) => {
    const previewEl = body.querySelector("#giftImgPreview");
    const clearBtn = body.querySelector("#clearGiftImgBtn");

    const applyGiftItemAmbient = (imgUrl) => {
      const fbRgb = pubFallbackRGB(g.publisher);
      body.classList.add("has-ambient");
      body.style.setProperty("--amb-rgb", fbRgb.join(","));
      const src = imgUrl || resolveImg(g.cover);
      if (src) {
        extractDominantColor(src, g.publisher).then((rgb) => {
          if (body.isConnected) body.style.setProperty("--amb-rgb", rgb.join(","));
        });
      }
    };
    applyGiftItemAmbient(currentImage);

    const setGiftPreview = (url) => {
      currentImage = url || "";
      previewEl.innerHTML = currentImage ? `<img src="${esc(currentImage)}" alt="" />` : "Chưa có";
      previewEl.style.cursor = currentImage ? "zoom-in" : "default";
      clearBtn.style.display = currentImage ? "" : "none";
      applyGiftItemAmbient(currentImage);
    };

    previewEl.addEventListener("click", () => {
      if (!currentImage) return;
      openFormImgOverlay(currentImage);
    });

    const undoGiftImgBtn = body.querySelector("#undoGiftImgBtn");
    const giftLegacyChk = body.querySelector("#giftLegacyChk");
    const giftDateInput = body.querySelector("#giftDateInput");
    let clearedGiftImgBackup = "";

    let giftDateTouched = false;
    if (giftDateInput) {
      giftDateInput.addEventListener("change", () => { giftDateTouched = true; });
    }

    clearBtn.addEventListener("click", () => {
      if (currentImage) clearedGiftImgBackup = currentImage;
      setGiftPreview("");
      if (undoGiftImgBtn && clearedGiftImgBackup) undoGiftImgBtn.style.display = "";
      showToast("Đã xoá ảnh quà — bấm 'Hoàn tác ảnh' nếu lỡ tay.");
    });

    if (undoGiftImgBtn) {
      undoGiftImgBtn.addEventListener("click", () => {
        if (!clearedGiftImgBackup) return;
        setGiftPreview(clearedGiftImgBackup);
        clearedGiftImgBackup = "";
        undoGiftImgBtn.style.display = "none";
        showToast("Đã khôi phục ảnh quà.");
      });
    }

    body.querySelector("#giftImgInput").addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (!file) return;
      const cropped = await openImageCropper(file, { ratio: 1, maxW: 760, maxH: 760, quality: 0.85, title: "Cắt ảnh quà" });
      if (cropped) {
        setGiftPreview(cropped);
        if (undoGiftImgBtn) undoGiftImgBtn.style.display = "none";
      }
    });

    body.querySelector("#backGiftGroupBtn").addEventListener("click", () => openGiftGroupDetail(groupId));

    const delBtn = body.querySelector("#delGiftItemBtn");
    if (delBtn) {
      delBtn.addEventListener("click", () => {
        if (!confirm(`Xoá quà "${it.name}"?`)) return;
        pushUndo(`xoá quà "${it.name}"`);
        g.gifts = (g.gifts || []).filter((x) => x.id !== giftId);
        saveState();
        renderMerch();
        renderSpending();
        openGiftGroupDetail(groupId);
        SFX.del();
      showToast(`Đã xoá "${it.name}".`, { undoable: true });
      });
    }

    body.querySelector("#giftItemForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const chosenGiftDate = fd.get("date") || todayISO();
      const baselineGiftDate = it ? (it.date || "") : todayISO();
      const giftIsLegacyVal = Boolean(giftLegacyChk && giftLegacyChk.checked);
      const rec = {
        id: it?.id || uid(),
        name: fd.get("name").trim(),
        quantity: Math.max(1, Math.round(Number(fd.get("quantity")) || 1)),
        price: Math.max(0, Number(fd.get("price")) || 0),
        source: fd.get("source"),
        status: fd.get("status"),
        date: chosenGiftDate,
        dateCustom: Boolean(giftDateTouched || it?.dateCustom || (chosenGiftDate !== baselineGiftDate) || !giftIsLegacyVal),
        isLegacy: giftIsLegacyVal,
        image: currentImage,
        note: fd.get("note").trim(),
      };
      if (!rec.name) return;
      g.gifts = g.gifts || [];
      if (it) {
        pushUndo(`sửa quà "${it.name}"`);
        const idx = g.gifts.findIndex((x) => x.id === giftId);
        g.gifts[idx] = rec;
      } else {
        pushUndo(`thêm quà "${rec.name}"`);
        g.gifts.unshift(rec);
      }
      saveState();
      renderMerch();
      renderSpending();
      openGiftGroupDetail(groupId);
      if (!it) { SFX.success(); spawnCelebration(undefined, undefined, 14); } else SFX.pop();
      showToast(it ? "Đã cập nhật quà." : `Đã thêm "${rec.name}".`);
    });
  });
}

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

  const filteredWish = allWishlist.filter((p) => {
    if (!matchPub(p.publisher || "Khác")) return false;
    if (q && !normVN(`${p.title} ${p.publisher} ${p.gift || ""} ${p.note || ""}`).includes(q)) return false;
    return true;
  });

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
                        it.url
                          ? `<a class="btn btn-sm" href="${esc(it.url)}" target="_blank" rel="noopener noreferrer" style="margin-left:auto;">Link</a>`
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
    btn.addEventListener("click", () => {
      const item = state.pinned.find((x) => x.id === btn.dataset.delWish);
      if (!item) return;
      if (!confirm(`Xoá kèo "${item.title}" khỏi Wishlist?`)) return;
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

function openManualPinForm(editId = null) {
  const existing = editId ? state.pinned.find((x) => x.id === editId) : null;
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
        <div class="pin-cover-strip" id="pinCoverStrip">
          <button type="button" class="pin-cov-item ${initSeriesId === "__new__" ? "active" : ""}" data-pinsid="__new__">
            <span class="pin-cov-box">+</span>
            <span class="pin-cov-lbl">Kèo mới</span>
          </button>
          ${allSeries
            .map((s) => {
              const cSrc = resolveImg(s.cover);
              const isAct = s.id === initSeriesId;
              return `
                <button type="button" class="pin-cov-item ${isAct ? "active" : ""}" data-pinsid="${esc(s.id)}" title="${esc(s.title)}">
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
          ${renderPublisherSelectFieldHtml({ name: "publisher", id: "pinPubSel", selected: existing?.publisher || matchedInit?.publisher || "Kim Đồng" })}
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
      if (undoPinImgBtn && clearedPinImgBackup) undoPinImgBtn.style.display = "";
      showToast("Đã xoá ảnh kèo săn — bấm 'Hoàn tác ảnh' nếu lỡ tay.");
    });

    undoPinImgBtn.addEventListener("click", () => {
      if (!clearedPinImgBackup) return;
      setPinPreview(clearedPinImgBackup);
      clearedPinImgBackup = "";
      undoPinImgBtn.style.display = "none";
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
        url: String(fd.get("url") || "").trim(),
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
      closeModal();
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
          ? `<div style="display:flex; align-items:center; gap:10px; padding:8px 10px; border:1px solid var(--line); border-radius:4px; background:var(--surface);">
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
        <div class="pin-cover-strip" id="qiCoverStrip">
          <button type="button" class="pin-cov-item ${!linkedSeries ? "active" : ""}" data-qisid="__custom__">
            <span class="pin-cov-box">+</span>
            <span class="pin-cov-lbl">Bộ mới</span>
          </button>
          ${allSeriesSorted
            .map((s) => {
              const cSrc = resolveImg(s.cover);
              const isAct = linkedSeries && s.id === linkedSeries.id;
              return `
                <button type="button" class="pin-cov-item ${isAct ? "active" : ""}" data-qisid="${esc(s.id)}" title="${esc(s.title)}">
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
        <span>Mua từ trước (không trừ hạn mức tháng này — vẫn đồng bộ Kỷ niệm)</span>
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
    body.querySelector("#quickImportForm").addEventListener("submit", (e) => {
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
            if (!confirm(`Mục "${preSecName}" đã có sẵn Tập ${dupTxt}. Vẫn muốn nhập thêm?`)) return;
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
            dateCustom: true,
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
            dateCustom: true,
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
              dateCustom: true,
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
          dateCustom: true,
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
      closeModal();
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
  const monthTotals = {};

  const now = new Date();
  const currentYM = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const last6Months = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    last6Months.push(ym);
    monthTotals[ym] = 0;
  }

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
        if (monthTotals.hasOwnProperty(ym)) monthTotals[ym] += p;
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
        if (monthTotals.hasOwnProperty(ym)) monthTotals[ym] += p;
      }
    });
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
  bar.classList.toggle("over", thisMonthSpent > limit);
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
  document.getElementById("budgetNote").textContent =
    (thisMonthSpent > limit
      ? `Đã vượt hạn mức tháng ${fmtMoney(thisMonthSpent - limit)}.`
      : `Còn dư ${fmtMoney(limit - thisMonthSpent)} trong tháng này (${pct}%).`) + legacySummary;

  // Helper for flat bar lists
  function renderBars(elId, entries) {
    const max = Math.max(...entries.map(([, v]) => v), 1);
    const wrapEl = document.getElementById(elId);
    wrapEl.innerHTML = entries
      .map(([label, val], idx) => {
        const targetPct = Math.round((val / max) * 100);
        const initPct = animateSpending && isRichFx() ? 0 : targetPct;
        return `
      <div class="bar-row">
        <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${esc(label)}</span>
        <div class="bar-track"><div class="bar-fill" data-target-w="${targetPct}" style="width:${initPct}%; transition-delay:${idx * 35}ms"></div></div>
        <span class="bar-val mono">${fmtMoney(val)}</span>
      </div>`;
      })
      .join("");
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
    last6Months.map((ym) => [`T${ym.slice(5)}/${ym.slice(2, 4)}`, monthTotals[ym]])
  );
  renderBars("chartPublishers", Object.entries(pubTotals));
  renderBars("chartCategories", Object.entries(catTotals));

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
      btn.addEventListener("click", () => {
        const p = state.pinned.find((x) => x.id === btn.dataset.editPinPrice);
        if (!p) return;
        const val = prompt(`Nhập số tiền dự chi (VNĐ) cho "${p.title}":`, String(p.estPrice || 0));
        if (val === null) return;
        pushUndo(`đổi dự chi "${p.title}"`);
        p.estPrice = Math.max(0, Number(val.replace(/[^\d]/g, "")) || 0);
        saveState();
        renderSpending();
        showToast("Đã cập nhật dự chi.", { undoable: true });
      });
    });
    pinContainer.querySelectorAll("[data-unpin]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const targetPin = state.pinned.find((x) => x.id === btn.dataset.unpin);
        if (!confirm(`Bỏ "${targetPin ? targetPin.title : "mục này"}" khỏi dự chi?`)) return;
        pushUndo(`bỏ ghim "${targetPin ? targetPin.title : "dự chi"}"`);
        state.pinned = state.pinned.filter((x) => x.id !== btn.dataset.unpin);
        saveState();
        renderNews();
        renderSpending();
        SFX.del();
        showToast("Đã bỏ khỏi dự chi.", { undoable: true });
      });
    });
  }
}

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
        Các món đánh dấu <strong>Mua từ trước</strong> vẫn được tính vào <strong>Tổng thực chi</strong>, <strong>Tổng giá bìa</strong> và <strong>Theo NXB</strong>, nhưng sẽ <strong>không cộng vào Hạn mức tháng này & Biểu đồ 6 tháng</strong> để bạn theo dõi chi tiêu mới từ hôm nay chuẩn hơn.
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
    const applyLegacy = (mode) => {
      const msg =
        mode === "month"
          ? `Chuyển ${thisMonthCount} mục tháng ${currentYM.slice(5)}/${currentYM.slice(0, 4)} sang "Mua từ trước"?`
          : mode === "all"
          ? `Chuyển toàn bộ ${allNonLegacyCount} mục trong tủ sang "Mua từ trước"?`
          : `Bỏ nhãn "Mua từ trước" của ${legacyCount} mục về lại theo ngày mua?`;
      if (!confirm(msg)) return;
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
            changed++;
          } else if (mode === "month" && !v.isLegacy && (v.date || "").slice(0, 7) === currentYM) {
            v.isLegacy = true;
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
            changed++;
          } else if (mode === "month" && !m.isLegacy && (m.date || "").slice(0, 7) === currentYM) {
            m.isLegacy = true;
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
function openSettingsModal() {
  const html = `
    <div class="form-grid">
      <div class="field">
        <label>Bảng màu giấy (giao diện)</label>
        <div class="cat-color-row" id="themePickerRow" style="margin-top:4px; grid-template-columns:repeat(3, minmax(0, 1fr));">
          ${THEME_LIST.map((t) => `
            <button type="button" class="cat-color-btn ${state.theme === t.id ? "active" : ""}" data-themeid="${t.id}">
              <span class="cat-swatch-dot" style="background:${t.bg}; border-color:${t.ink};"></span>
              <span>${t.label}</span>
            </button>`).join("")}
        </div>
      </div>

      <div class="field">
        <label>Hiệu ứng & Chuyển động</label>
        <div class="scope-switch" id="fxLevelSwitch" style="margin-bottom:0;">
          <button type="button" class="${isRichFx() ? "active" : ""}" data-fxval="rich">Phong phú (mượt)</button>
          <button type="button" class="${!isRichFx() ? "active" : ""}" data-fxval="minimal">Gọn nhẹ (tắt bớt)</button>
        </div>
      </div>

      <div class="field">
        <label>Âm thanh ứng dụng</label>
        <div class="scope-switch" id="soundSwitch" style="margin-bottom:0;">
          <button type="button" class="${isSoundOn() ? "active" : ""}" data-sndval="on">Bật âm thanh</button>
          <button type="button" class="${!isSoundOn() ? "active" : ""}" data-sndval="off">Tắt (im lặng)</button>
        </div>
      </div>

      <div class="field">
        <label>Mèo béo Nori (trên thanh ngăn kệ đầu trang)</label>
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
        <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-top:8px; padding:6px 9px; border:1px solid var(--line); border-radius:2px; background:var(--surface);">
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

      <div class="divider"></div>
      <div class="field">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:4px;">
          <label style="margin:0;">Ngăn kệ / Danh mục đầu trang (tự đặt tên)</label>
          <button type="button" class="btn btn-sm" id="setResetCatsBtn" style="height:24px; font-size:11px; padding:0 7px;">↺ Mặc định</button>
        </div>
        <div style="display:flex; gap:6px;">
          <input id="setCustomCatIn" type="text" placeholder="VD: Truyện, Fiction, Non-fiction, Light Novel..." style="flex:1;" />
          <button type="button" class="btn btn-sm btn-primary" id="setAddCustomCatBtn">+ Thêm ngăn</button>
        </div>
        <div class="cat-mgr-list" id="setCustomCatList"></div>
        <div class="small-muted" style="margin-top:5px; font-size:11px;">Gợi ý để 2–4 ngăn để thanh dưới chân Nori thoáng đẹp nhất trên điện thoại.</div>
      </div>

      <div class="divider"></div>
      <div class="field">
        <label>Nhà xuất bản tự thêm (chọn được ở mọi mục & thanh lọc)</label>
        <div style="display:flex; gap:6px;">
          <input id="setCustomPubIn" type="text" placeholder="VD: NXB Hà Nội, NXB Thế Giới, Dân Trí..." style="flex:1;" />
          <button type="button" class="btn btn-sm btn-primary" id="setAddCustomPubBtn">+ Thêm NXB</button>
        </div>
        <div class="preset-chips" id="setCustomPubList" style="margin-top:7px;"></div>
      </div>

      <div class="field">
        <label>Nhà phát hành tự thêm</label>
        <div style="display:flex; gap:6px;">
          <input id="setCustomDistIn" type="text" placeholder="VD: Mori, Tao Đàn, Nhã Nam..." style="flex:1;" />
          <button type="button" class="btn btn-sm btn-primary" id="setAddCustomDistBtn">+ Thêm NPH</button>
        </div>
        <div class="preset-chips" id="setCustomDistList" style="margin-top:7px;"></div>
      </div>

      <div class="divider"></div>
      <div class="field">
        <label>Gemini API Key (miễn phí — dùng cho tính năng Tạo bìa AI)</label>
        <input id="setGeminiKey" type="password" autocomplete="off" value="${esc(state.geminiApiKey || "")}" placeholder="AIzaSy..." />
        <div class="small-muted" style="margin-top:4px;">
          Lấy miễn phí tại <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer" style="text-decoration:underline;">aistudio.google.com/apikey</a>. Key chỉ lưu trên máy bạn để AI đọc ảnh bìa sách.
        </div>
      </div>
      <div style="display:flex; gap:8px; flex-wrap:wrap;">
        <button type="button" class="btn btn-sm btn-primary" id="saveGeminiKeyBtn">Lưu Key</button>
        <button type="button" class="btn btn-sm" id="testGeminiKeyBtn">Kiểm tra Key</button>
        <button type="button" class="btn btn-sm" id="toggleGeminiKeyBtn">Hiện Key</button>
      </div>

      <div class="divider"></div>
      <div class="panel-title">Bộ nhớ & Sao lưu iPhone</div>
      <div class="boxset-hint mono" id="storageHealthBox">Đang kiểm tra dung lượng...</div>
      <div class="small-muted">Dữ liệu đã được lưu trên <strong>IndexedDB</strong> (dung lượng lớn, chống tràn 5MB của Safari) và tự chống trùng lặp ảnh. Nên xuất 1 file sao lưu vào iCloud Drive mỗi tháng.</div>
      <div class="small-muted mono" id="lastBackupMeta"></div>
      <div style="display:flex; flex-wrap:wrap; gap:8px;">
        <button class="btn btn-sm btn-primary" id="exportJsonBtn">Lưu iCloud / Xuất .json</button>
        <button class="btn btn-sm" id="optimizeImgsBtn" title="Tối ưu ảnh về chuẩn 760×1140 WebP/JPEG 85% (nét căng, siêu nhẹ bộ nhớ)">Tối ưu ảnh</button>
        <button class="btn btn-sm" id="importJsonBtn">Nhập file sao lưu (.json)</button>
        <button class="btn btn-sm" id="recoverShadowBtn">Khôi phục bản chữ khẩn cấp</button>
      </div>

      <div class="divider"></div>
      <div class="panel-title">Thử nhanh & Dọn dẹp</div>
      <div style="display:flex; flex-wrap:wrap; gap:8px;">
        <button class="btn btn-sm" id="loadSampleBtn">Nạp 3 bộ mẫu test</button>
        ${undoStack.length ? `<button class="btn btn-sm" id="settingsUndoBtn">Hoàn tác bước gần nhất (${undoStack.length})</button>` : ""}
        <button class="btn btn-sm btn-danger" id="wipeAllBtn">Xoá toàn bộ dữ liệu</button>
      </div>
    </div>`;

  openModal("Cài đặt & Sao lưu", html, (body) => {
    const themePickerRow = body.querySelector("#themePickerRow");
    if (themePickerRow) {
      themePickerRow.addEventListener("click", (e) => {
        const btn = e.target.closest("button[data-themeid]");
        if (!btn) return;
        const info = getThemeInfo(btn.dataset.themeid);
        state.theme = info.id;
        SFX.lamp(info.dark);
        triggerThemeWash(btn, info.dark);
        applyTheme();
        saveState();
        themePickerRow.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b === btn));
        showToast(`Đã đổi bảng màu: ${info.label}`);
      });
    }

    const fxSwitch = body.querySelector("#fxLevelSwitch");
    if (fxSwitch) {
      fxSwitch.addEventListener("click", (e) => {
        const btn = e.target.closest("button[data-fxval]");
        if (!btn) return;
        state.fxLevel = btn.dataset.fxval;
        applyFxLevel();
        saveState();
        fxSwitch.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b === btn));
        if (state.fxLevel === "rich") spawnCelebrationFromEl(btn, 12);
        showToast(state.fxLevel === "rich" ? "Đã bật hiệu ứng phong phú." : "Đã chuyển sang chế độ gọn nhẹ.");
      });
    }

    const sndSwitch = body.querySelector("#soundSwitch");
    if (sndSwitch) {
      sndSwitch.addEventListener("click", (e) => {
        const btn = e.target.closest("button[data-sndval]");
        if (!btn) return;
        state.soundEnabled = btn.dataset.sndval === "on";
        saveState();
        sndSwitch.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b === btn));
        if (state.soundEnabled) SFX.pop();
        showToast(state.soundEnabled ? "Đã bật âm thanh ứng dụng." : "Đã tắt âm thanh.");
      });
    }

    const catEnSw = body.querySelector("#catEnableSwitch");
    if (catEnSw) {
      catEnSw.addEventListener("click", (e) => {
        const btn = e.target.closest("button[data-caten]");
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
        const btn = e.target.closest("button[data-catcolor]");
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
        const btn = e.target.closest("button[data-catsnd]");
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
        btn.addEventListener("click", () => {
          const oldName = btn.dataset.catRename;
          const nextName = prompt(`Đổi tên ngăn "${oldName}" thành:`, oldName);
          if (nextName === null) return;
          const clean = nextName.trim().replace(/\s+/g, " ");
          if (!clean || normVN(clean) === normVN(oldName)) return;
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
        btn.addEventListener("click", () => {
          const name = btn.dataset.catDel;
          const catsNow = getBookCategories();
          if (catsNow.length <= 1) return;
          const used = countBookCategoryUsage(name);
          const fallback = catsNow.find((c) => normVN(c) !== normVN(name)) || catsNow[0];
          if (used > 0 && !confirm(`Ngăn "${name}" đang có ${used} đầu sách. Xoá sẽ chuyển sang ngăn "${fallback}". Tiếp tục?`)) {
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
      setResetCatsBtn.addEventListener("click", () => {
        if (!confirm('Khôi phục 3 ngăn mặc định ("Truyện", "Văn học", "Kiến thức")? Các bộ đang có vẫn được giữ nguyên.')) return;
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
    const setCustomPubList = body.querySelector("#setCustomPubList");
    const renderSettingsCustomPubs = () => {
      if (!setCustomPubList) return;
      const customList = getCustomPublishers();
      if (!customList.length) {
        setCustomPubList.innerHTML = `<span class="small-muted">Chưa có NXB tự thêm (mặc định: Trẻ, Kim Đồng, IPM, Nhã Nam, Khác).</span>`;
        return;
      }
      setCustomPubList.innerHTML = customList
        .map((p) => {
          const used = countCustomPublisherUsage(p);
          return `<span class="tag" style="gap:5px; height:26px; padding:0 8px; font-size:11.5px;">
            <span>${esc(p)}${used > 0 ? ` <span class="mono" style="opacity:0.7;">(${used})</span>` : ""}</span>
            <button type="button" data-del-cpub="${esc(p)}" style="font-weight:700; color:var(--danger); line-height:1; padding:0 2px;" title="Xoá NXB này">×</button>
          </span>`;
        })
        .join("");
      setCustomPubList.querySelectorAll("[data-del-cpub]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const name = btn.dataset.delCpub;
          const used = countCustomPublisherUsage(name);
          if (used > 0 && !confirm(`NXB "${name}" đang gắn trên ${used} mục. Xoá sẽ chuyển các mục đó về "Khác". Tiếp tục?`)) {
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

    const setCustomDistIn = body.querySelector("#setCustomDistIn");
    const setAddCustomDistBtn = body.querySelector("#setAddCustomDistBtn");
    const setCustomDistList = body.querySelector("#setCustomDistList");
    const renderSettingsCustomDists = () => {
      if (!setCustomDistList) return;
      const customList = getCustomDistributors();
      if (!customList.length) {
        setCustomDistList.innerHTML = `<span class="small-muted">Chưa có nhà phát hành tự thêm.</span>`;
        return;
      }
      setCustomDistList.innerHTML = customList
        .map((d) => {
          const used = countCustomDistributorUsage(d);
          return `<span class="tag" style="gap:5px; height:26px; padding:0 8px; font-size:11.5px;">
            <span>${esc(d)}${used > 0 ? ` <span class="mono" style="opacity:0.7;">(${used})</span>` : ""}</span>
            <button type="button" data-del-cdist="${esc(d)}" style="font-weight:700; color:var(--danger); line-height:1; padding:0 2px;" title="Xoá nhà phát hành này">×</button>
          </span>`;
        })
        .join("");
      setCustomDistList.querySelectorAll("[data-del-cdist]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const name = btn.dataset.delCdist;
          const used = countCustomDistributorUsage(name);
          if (used > 0 && !confirm(`Nhà phát hành "${name}" đang gắn trên ${used} đầu sách. Xoá sẽ bỏ nhãn NPH ở các bộ đó. Tiếp tục?`)) {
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
      renderPublisherFilterChips();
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

    const keyIn = body.querySelector("#setGeminiKey");
    body.querySelector("#toggleGeminiKeyBtn").addEventListener("click", (e) => {
      const isHidden = keyIn.type === "password";
      keyIn.type = isHidden ? "text" : "password";
      e.currentTarget.textContent = isHidden ? "Ẩn Key" : "Hiện Key";
    });

    body.querySelector("#saveGeminiKeyBtn").addEventListener("click", () => {
      const val = keyIn.value.trim();
      state.geminiApiKey = val;
      state.geminiModel = "";
      saveState();
      SFX.success();
      showToast(val ? "Đã lưu Gemini API Key." : "Đã xoá Gemini API Key.");
    });

    body.querySelector("#testGeminiKeyBtn").addEventListener("click", async () => {
      const val = keyIn.value.trim();
      if (!val) {
        SFX.error();
        showToast("Hãy dán Gemini API Key trước nhé.");
        return;
      }
      showToast("Đang kiểm tra API Key...");
      try {
        const res = await testGeminiApiKey(val);
        state.geminiApiKey = val;
        saveState();
        SFX.success();
        showToast(`Key hoạt động ngon lành (${res.model})! Đã tự lưu.`);
      } catch (err) {
        SFX.error();
        showToast(`Lỗi Key: ${err?.message || "Không hợp lệ"}`);
      }
    });
    const refreshStorageHealthBox = async () => {
      const healthEl = body.querySelector("#storageHealthBox");
      if (!healthEl || !healthEl.isConnected) return;
      const imgCount = collectReferencedImgKeys(state).size;
      const bytes = await estimateStateBytesAsync(state);
      if (!healthEl.isConnected) return;
      const mb = (bytes / (1024 * 1024)).toFixed(2);
      healthEl.textContent = `Kho lưu: ${storageEngine} · Đang dùng ${mb} MB (${imgCount} ảnh riêng biệt · RAM cache ${imgBlobUrlCache.size})${_shadowWriteFailed ? " · ⚠ Bản chữ dự phòng bị đầy bộ nhớ đệm" : ""}`;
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
      parts.push(JSON.stringify({ __tusach_ndjson: 1, meta: { ...metaSnap, geminiApiKey: "", cloudUrl: "", cloudAnonKey: "" } }) + "\n");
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
      saveState();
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

    body.querySelector("#recoverShadowBtn").addEventListener("click", () => {
      const sh = readTextOnlyShadow();
      if (!sh || !Array.isArray(sh.series) || !sh.series.length) {
        showToast("Chưa có bản dự phòng khẩn cấp nào trên máy.");
        return;
      }
      const shCount = sh.series.length;
      const shVols = sh.series.reduce((acc, x) => acc + getAllSeriesVolumes(x).length, 0);
      if (!confirm(`Tìm thấy bản dự phòng chữ (${shCount} bộ · ${shVols} tập, không gồm ảnh). Khôi phục bản này?`)) {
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
      closeModal();
      SFX.success();
      showToast("Đã khôi phục bản dự phòng khẩn cấp.", { undoable: true });
    });
    body.querySelector("#optimizeImgsBtn")?.addEventListener("click", async (ev) => {
      const btn = ev.currentTarget;
      btn.disabled = true;
      const beforeMB = ((await estimateStateBytesAsync(state)) / (1024 * 1024)).toFixed(1);
      btn.textContent = "Đang nén...";
      try {
        const res = await optimizeAllImagesInState(state, (cur, tot) => {
          if (btn.isConnected) btn.textContent = `Nén ${cur}/${tot}...`;
        });
        saveState();
        renderAll();
        await refreshStorageHealthBox();
        const afterMB = ((await estimateStateBytesAsync(state)) / (1024 * 1024)).toFixed(1);
        SFX.success();
        showToast(`Đã nén ${res.optimizedCount}/${res.total} ảnh: ${beforeMB} MB → ${afterMB} MB!`, { duration: 4500 });
      } catch (err) {
        SFX.error();
        showToast("Lỗi tối ưu ảnh: " + (err?.message || "Thử lại sau."));
      } finally {
        if (btn.isConnected) {
          btn.disabled = false;
          btn.textContent = "Tối ưu ảnh";
        }
      }
    });
    body.querySelector("#importJsonBtn").addEventListener("click", () => {
      document.getElementById("importFileInput").click();
    });
    body.querySelector("#loadSampleBtn").addEventListener("click", () => {
      if (state.series.length && !confirm("Thêm 3 bộ mẫu vào tủ hiện tại?")) return;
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
          publisher: "Nhã Nam",
          distributor: "Nhã Nam",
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
      closeModal();
      SFX.success();
      showToast("Đã nạp 3 bộ mẫu + bộ quà mẫu.", { undoable: true });
    });
    body.querySelector("#wipeAllBtn").addEventListener("click", () => {
      if (!confirm("Xoá sạch toàn bộ sách, quà và mục đã ghim?")) return;
      pushUndo("xoá toàn bộ tủ sách");
      invalidateImgBlobCache();
      savedIdbImgKeys.clear();
      state = keepLocalSecrets(structuredClone(DEFAULT_STATE));
      saveState();
      applyTheme();
      applyFxLevel();
      applyCatVisibility();
      renderAll();
      closeModal();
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
      try {
        const ratio = Math.min(maxW / img.width, maxH / img.height, 1);
        const w = Math.max(1, Math.round(img.width * ratio));
        const h = Math.max(1, Math.round(img.height * ratio));
        const c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        const ctx = c.getContext("2d");
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        const out = encodeCanvasOptimal(c, quality);
        releaseCanvas(c);
        resolve(out.length < dataUrl.length ? out : dataUrl);
      } catch {
        resolve(dataUrl);
      }
    };
    img.src = dataUrl;
  });
}

async function optimizeAllImagesInState(targetState, onProgress = null) {
  compactImagesInState(targetState);
  const pool = targetState.images || (targetState.images = {});
  const keys = [...collectReferencedImgKeys(targetState)];
  const keyRemap = new Map();
  let optimizedCount = 0;
  const isLiveState = targetState === state;

  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    if (typeof onProgress === "function") onProgress(i + 1, keys.length);
    const orig = pool[k] || (isLiveState ? await getImageDataUrlAsync(k) : "");
    if (orig) imgByteSizeMap.set(k, orig.length);
    if (orig && orig.length >= 180000) {
      const nextUrl = await recompressDataUrl(orig, 760, 1140, 0.85);
      if (nextUrl.length < orig.length) {
        const newKey = hashStringFast(nextUrl);
        imgByteSizeMap.set(newKey, nextUrl.length);
        if (isLiveState) {
          try {
            await idbSaveImagesOnly([[newKey, nextUrl]]);
            savedIdbImgKeys.add(newKey);
            delete pool[k];
            delete pool[newKey];
          } catch {
            pool[newKey] = nextUrl;
            savedIdbImgKeys.delete(newKey);
          }
        } else {
          pool[newKey] = nextUrl;
          if (newKey !== k) delete pool[k];
          savedIdbImgKeys.delete(newKey);
        }
        if (newKey !== k) keyRemap.set(k, newKey);
        optimizedCount++;
        savedIdbImgKeys.delete(k);
        invalidateImgBlobCache(k);
        if (isLiveState && collectTopLevelImgKeys(targetState).has(k)) {
          cacheBlobUrlForKey(newKey, nextUrl);
        }
      }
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
    (targetState.pinned || []).forEach((p) => { p.image = remapRef(p.image); });
    compactImagesInState(targetState);
  }
  return { total: keys.length, optimizedCount };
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

document.getElementById("importFileInput").addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  e.target.value = "";
  if (!file) return;
  const sizeMB = file.size / (1024 * 1024);

  try {
    const headText = await file.slice(0, 96).text();
    const isNdjson = headText.trimStart().startsWith('{"__tusach_ndjson":');

    if (isNdjson) {
      showToast(`Đang nạp sao lưu từng dòng (${sizeMB.toFixed(1)} MB)...`, { duration: 15000 });
      const { parsed, imgCount, savedDirectToIdb } = await parseNdjsonBackupStream(file, (pct, cnt) => {
        showToast(`Đang nạp sao lưu ${pct}% (${cnt} ảnh)...`, { duration: 8000 });
      });
      pushUndo("nhập file sao lưu");
      const migrated = keepLocalSecrets(migrateStateData(parsed));
      compactImagesInState(migrated);
      invalidateImgBlobCache();
      if (!savedDirectToIdb) savedIdbImgKeys.clear();
      state = migrated;
      pruneUndoImageBank();
      await ensureImgKeysLoaded(collectTopLevelImgKeys(state));
      saveState();
      applyTheme();
      applyFxLevel();
      applyCatVisibility();
      renderAll();
      closeModal();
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
    pushUndo("nhập file sao lưu");
    const migrated = keepLocalSecrets(migrateStateData(parsed));
    compactImagesInState(migrated);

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
      saveState();
      applyTheme();
      applyFxLevel();
      applyCatVisibility();
      renderAll();
      closeModal();
      SFX.success();
      const newMB = (estimateStateBytes(state) / (1024 * 1024)).toFixed(1);
      showToast(`Đã khôi phục & tối ưu ${res.optimizedCount} ảnh (${sizeMB.toFixed(0)} MB → ${newMB} MB)!`, { duration: 5000 });
    } else {
      invalidateImgBlobCache();
      savedIdbImgKeys.clear();
      state = migrated;
      pruneUndoImageBank();
      saveState();
      applyTheme();
      applyFxLevel();
      applyCatVisibility();
      renderAll();
      closeModal();
      SFX.success();
      showToast("Đã khôi phục dữ liệu thành công.");
    }
  } catch (err) {
    SFX.error();
    showToast("File sao lưu không hợp lệ hoặc quá nặng với RAM trình duyệt.");
  }
});
